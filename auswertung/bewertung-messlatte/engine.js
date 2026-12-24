// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung (docs/bewertung-messlatte-vorabfestlegung.md): alles, was die Engine rechnet (§3, §5).

   Die Werkzeug-Kopie der index.html bekommt fünf Haken in mctsPUCT und rollout. Sie halten je Simulation das Wurzelkind, das Blatt und die Endstellung samt
   Zügen und Gefangenen fest und rechnen nichts; ohne globalThis.__BM tun sie gar nichts. Bewertet wird erst nach der Suche. Ob die Suche dabei gleich bleibt,
   prüft §7 Nr. 5 gegen die unveränderte Datei in einem eigenen Prozess. Je Prozess wird nur ein Stand geladen. */
'use strict';
const fs = require('fs');
const M = require('./material.js');
const {mulberry32} = require('../endspiel/passregel-lib.js');

const SIMULATIONEN = 120, ROLLOUTS = 64, ROLLOUTS_KURZ = 8, KANDIDATEN = 8, KOMI = 7.5;
const BEWERTER = ['heute', 'zaehl', 'gebiet', 'ohne'];

/* ── Werkzeug-Kopie ─────────────────────────────────────────────────────── */
const SATZ = 'baum: path.map(s => [s.kid.idx, s.color]), blatt: new Uint8Array(_mctsScratch), blattCap: {...cap}, amZug: color, roll: []';
const ANKER = [
  ['Wurzelkinder', '  if (!root.kids.length) return null;\n',
    a => a + '  if (globalThis.__BM) { __BM.kinder = root.kids.map(k => [k.idx, k.P]); __BM.sims = []; }\n'],
  ['Blatt', '        v = Math.tanh(rollout(_mctsScratch, color, null, cap, PARAMS.mctsRolloutDepth, aiColor, ko, hardDeadline) / scale);\n',
    a => `        if (globalThis.__BM) { __BM.akt = {${SATZ}}; __BM.sims.push(__BM.akt); }\n${a}        if (globalThis.__BM) __BM.akt = null;\n`],
  ['ohne Rollout', '    if (v === null) v = Math.tanh(evaluateBoard(_mctsScratch, aiColor, cap) / scale);\n',
    a => `    if (v === null && globalThis.__BM) __BM.sims.push({${SATZ}, ende: new Uint8Array(_mctsScratch), endeCap: {...cap}, endeAmZug: color});\n${a}`],
  ['Rolloutzug', '    _rolloutScratch[ch.m.idx] = color;\n',
    a => `    if (globalThis.__BM && __BM.akt) __BM.akt.roll.push([ch.m.idx, color]);\n${a}`],
  ['Endstellung', '  return evaluateBoard(_rolloutScratch, rootColor, simCap);\n',
    a => `  if (globalThis.__BM && __BM.akt) Object.assign(__BM.akt, {ende: new Uint8Array(_rolloutScratch), endeCap: {...simCap}, endeAmZug: color});\n${a}`]
];
function block(html, id) {
  const m = new RegExp(`<script id="${id}">([\\s\\S]*?)<\\/script>`).exec(html);
  if (!m) throw new Error(`Skriptblock ${id} fehlt`);
  return m[1];
}
function werkzeugKopie(html) {
  const vorher = block(html, 'worker-ai');
  let w = vorher;
  for (const [name, anker, neu] of ANKER) {
    const n = w.split(anker).length - 1;
    if (n !== 1) throw new Error(`Haken „${name}“: Anker ${n}-mal statt genau einmal`);
    w = w.replace(anker, () => neu(anker));
  }
  return html.replace(vorher, () => w);
}

/* ── Laden ──────────────────────────────────────────────────────────────── */
const NAMEN = ['PARAMS', 'getAIMove', 'rollout', 'evaluateBoard', 'zaehlVorschau', 'gebietBilanz', 'removeDeadGroups', 'koNachZug', 'computeZobrist', 'Stellungsgeschichte', 'endspielNetzMerke'];
let geladen = null;
function ladeEngine(htmlPfad) {
  const html = fs.readFileSync(htmlPfad, 'utf8'), sha = M.sha256(html);
  if (geladen) {
    if (geladen.sha !== sha) throw new Error('In diesem Prozess ist schon ein anderer Stand geladen (je Prozess nur einer)');
    return geladen.E;
  }
  globalThis.localStorage = {getItem: () => null, setItem() {}, removeItem() {}};
  globalThis.document = {getElementById: () => null};
  /* Der Zusatz steht hinter dem unveränderten Text. Er liest das volle Q der Suche mit, das getAIMove sonst nur gerundet im Zugtext nennt. */
  (0, eval)(`${block(html, 'shared-go-logic')}\n${block(html, 'worker-ai')}
    ;{ const suche = mctsPUCT; mctsPUCT = function (...a) { const r = suche(...a); globalThis.__BM_Q = r ? r.q : null; return r; }; }
    globalThis.__BM_E = {${NAMEN.join(', ')}, neueSuchpartie() { _mctsSavedRoot = null; _hopelessStreak = 0; _allDeadStreak = 0; _lastMsPerSim = null; setzeKrisenDauer(null); }};`);
  const E = globalThis.__BM_E;
  E.STANDARD = JSON.parse(JSON.stringify(E.PARAMS));
  geladen = {sha, E};
  return E;
}
/* Standard des Stands mit fester Simulationszahl. extra wird vollständig versorgt (zugKontext, gegnerPasste, Komi, Wertung). */
const setzeStandard = E => Object.assign(E.PARAMS, E.STANDARD, {mctsFixedSims: SIMULATIONEN, adaptiveBudgetEnabled: 0});

/* ── Bewerter (§3), immer aus Sicht von Schwarz ─────────────────────────── */
/* Reihenfolge wie BEWERTER. Die Mischung steht nicht darin: Sie ist heute + g · gebiet (mischung). */
function bewerte(E, brett, gefangen) {
  const heute = E.evaluateBoard(brett, 1, gefangen), alt = E.PARAMS.deathTransfer;
  let ohne;
  try { E.PARAMS.deathTransfer = 0; ohne = E.evaluateBoard(brett, 1, gefangen); } finally { E.PARAMS.deathTransfer = alt; }
  return [heute, E.zaehlVorschau(brett, 0).mitSchaetzung.stand, E.gebietBilanz(brett), ohne];
}
const mischung = (werte, g) => werte[0] + g * werte[2];
/* §7 Nr. 6: Mit vertauschten Farben muss jeder Bewerter genau das Negative liefern. */
function farbtausch(E, brett, gefangen) {
  const w = bewerte(E, brett, gefangen), t = bewerte(E, brett.map(c => c ? 3 - c : 0), {1: gefangen[2], 2: gefangen[1]});
  return w.every((v, i) => Number.isFinite(v) && v === -t[i]);
}

/* ── Suche (§5) ─────────────────────────────────────────────────────────── */
function mitZufall(text, f) {
  const alt = Math.random;
  Math.random = mulberry32(M.seed32(text));
  try { return f(); } finally { Math.random = alt; }
}
/* Vorgeschichte mit den Funktionen der Engine; Brett und Gefangene müssen zu den eigenen Regeln in material.js passen. */
function vorgeschichte(E, stellung) {
  const b = new Uint8Array(M.N), cap = {1: 0, 2: 0}, hist = new E.Stellungsgeschichte();
  let ko = null, letzter = -1;
  hist.add(E.computeZobrist(b), b);
  stellung.zuege.forEach((i, k) => {
    if (i < 0) { ko = null; return; }
    const farbe = 1 + k % 2;
    b[i] = farbe;
    const n = E.removeDeadGroups(b, 3 - farbe, i);
    cap[farbe] += n; ko = E.koNachZug(b, i, n); letzter = i;
    hist.add(E.computeZobrist(b), b);
  });
  if (!b.every((c, i) => c === stellung.brett[i]) || cap[1] !== stellung.gefangen[1] || cap[2] !== stellung.gefangen[2])
    throw new Error('Nachspiel mit der Engine ergibt eine andere Stellung');
  return {brett: b, gefangen: cap, hist, ko, letzter};
}
/* Sucht für die Seite am Zug, ohne übernommenen Baum. Mit der Werkzeug-Kopie kommen Wurzelkinder und Simulationen mit, mit der unveränderten Datei nur Zug und Q.
   Rückgabe {zug, q, kinder, sims} oder {ohneSuche: Grund}. */
function suche(E, id, stellung, {mitschreiben = true} = {}) {
  setzeStandard(E);
  E.neueSuchpartie();
  const v = vorgeschichte(E, stellung), n = stellung.zuege.length, zug = k => k >= 0 ? stellung.zuege[k] : -1;
  for (const k of [n - 2, n - 1]) if (k >= 0) E.endspielNetzMerke(1 + k % 2, stellung.zuege[k], k);
  globalThis.__BM = mitschreiben ? {kinder: null, sims: null, akt: null} : null;
  globalThis.__BM_Q = undefined;
  let r, m;
  try {
    r = mitZufall(M.LOSE.suche(id), () => E.getAIMove(v.brett, stellung.amZug, v.hist, v.gefangen, n, 'hard', 1, v.ko, v.letzter < 0 ? null : v.letzter,
      {zugKontext: {gegnerzug: zug(n - 1), eigenerVorzug: zug(n - 2)}, gegnerPasste: zug(n - 1) < 0, komi: KOMI, wertung: 'flaeche'}));
  } finally { m = globalThis.__BM; globalThis.__BM = null; }
  if (r.type === 'pass') return {ohneSuche: r.info || 'Pass vor der Suche'};
  if (r.type !== 'stone' || !Number.isFinite(globalThis.__BM_Q)) throw new Error(`${id}: Antwort ${r.type} ohne Q der Suche`);
  const aus = {zug: r.y * 19 + r.x, q: globalThis.__BM_Q};
  if (mitschreiben) {
    if (!m.sims || m.sims.length !== SIMULATIONEN) throw new Error(`${id}: ${m.sims ? m.sims.length : 'keine'} Simulationen mitgeschrieben statt ${SIMULATIONEN}`);
    aus.kinder = m.kinder; aus.sims = m.sims;
  }
  return aus;
}

/* ── Kandidaten und Rollouts für B und C3 (§5) ──────────────────────────── */
/* 8 der Wurzelkinder, gelost ohne Rücksicht auf Rang und Startgewicht */
const waehleKandidaten = (id, kinder) => M.gelost([...kinder].sort((a, b) => a[0] - b[0]), k => M.LOSE.kandidat(id, k[0])).slice(0, KANDIDATEN);
function nachKandidat(stellung, feld) {
  const s = new M.Spiel(stellung.brett, stellung.gefangen), f = s.setze(feld, stellung.amZug);
  if (f) throw new Error(`Kandidat ${f}`);
  return {brett: s.brett, gefangen: s.gefangen, geschlagen: s.gefangen[stellung.amZug] - stellung.gefangen[stellung.amZug]};
}
/* n Rollouts mit der Funktion der Engine; Rückgabe je Rollout der Satz aus Zügen und Endstellung und der Wert, den die Engine selbst nahm */
function rollouts(E, id, feld, nach, amZug, n = ROLLOUTS) {
  setzeStandard(E);
  const ko = E.koNachZug(nach.brett, feld, nach.geschlagen), aus = [];
  mitZufall(M.LOSE.rollout(id, feld), () => {
    for (let k = 0; k < n; k++) {
      globalThis.__BM = {akt: {roll: []}};
      try {
        const wert = E.rollout(nach.brett, 3 - amZug, null, nach.gefangen, E.PARAMS.mctsRolloutDepth, amZug, ko, Infinity), satz = globalThis.__BM.akt;
        if (!satz.ende) throw new Error('Rollout ohne Endstellung (Werkzeug-Kopie geladen?)');
        aus.push({...satz, wert});
      } finally { globalThis.__BM = null; }
    }
  });
  return aus;
}

module.exports = {SIMULATIONEN, ROLLOUTS, ROLLOUTS_KURZ, KANDIDATEN, KOMI, BEWERTER, ANKER, werkzeugKopie, ladeEngine, setzeStandard, bewerte, mischung, farbtausch, vorgeschichte, suche,
                 waehleKandidaten, nachKandidat, rollouts};
