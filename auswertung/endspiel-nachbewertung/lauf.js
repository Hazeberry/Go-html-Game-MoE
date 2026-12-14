// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Endspiel-Nachbewertung der Kandidaten (docs/endspiel-nachbewertung-vorabfestlegung.md).

   Offline-Prüfung an archivierten Stellungen, keine Partie, keine Änderung am Spiel. Je Stellung wird am Messstand
   (Commit 8555d646…) die Baseline (die 16 Wurzelkinder nach Startgewicht) mit einer Variante verglichen: Kandidatenzug,
   die Engine-Antwort mit dem höchsten Startgewicht vor der ersten Simulation (ohne Suche), Flächenstand aus Sicht des
   ursprünglichen Spielers. Der Orakelzug (GNU Go Stufe 10) dient erst bei der Auswertung.

   Aufruf:
     node auswertung/endspiel-nachbewertung/lauf.js teilung
     node auswertung/endspiel-nachbewertung/lauf.js lauf --html index.html --commit <40 Hex> --teil entwicklung|pruefsatz|probe
          [--archiv NAME] [--von i --bis j] [--suche an|aus] --aus datei.jsonl [--fortsetzen]
     node auswertung/endspiel-nachbewertung/lauf.js wiederhole --html index.html --commit <40 Hex> --roh <Verzeichnis> --aus datei.jsonl
     node auswertung/endspiel-nachbewertung/lauf.js zeit --roh <datei.jsonl> --aus <Verzeichnis>
     node auswertung/endspiel-nachbewertung/lauf.js bericht --html index.html --commit <40 Hex> --roh <Verzeichnis>
          --wiederholung datei.jsonl --aus <Verzeichnis> */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const {spawnSync} = require('child_process');
const WURZEL = path.resolve(__dirname, '..', '..');
const L = require(path.join(WURZEL, 'auswertung', 'endspiel', 'passregel-lib.js'));

const MESSSTAND = '8555d646bfd98243e03d07f4ba0692199dbce328';
const KI_ERWARTET = {mctsFixedSims: 120, resignEnabled: 0};
const JE_TEIL = 20, WIEDERHOLUNGEN = 20, PROBE = 20, MIN_DRIN = 100, MIN_AUSGEWERTET = 0.95;
const ARCHIVE = {
  'leeres-brett-g-D':        'docs/daten/leeres-brett/lauf1/g-D.jsonl.gz',
  'muster-ohne-vorgabe-g-D': 'docs/daten/muster-ohne-vorgabe/lauf1/g-D.jsonl.gz',
  'muster-ohne-vorgabe-f-D': 'docs/daten/muster-ohne-vorgabe/lauf1/f-D.jsonl.gz',
  'fuego-siege-D':           'docs/daten/fuego-siege/lauf1/D.jsonl.gz'
};
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const seed32 = s => parseInt(sha(s).slice(0, 8), 16) >>> 0;
const daten = msg => Object.assign(new Error(msg), {daten: true});

/* ── Material ─────────────────────────────────────────────────────────── */
function liesGz(datei) {
  const roh = fs.readFileSync(datei);
  const txt = /\.gz$/.test(datei) ? zlib.gunzipSync(roh).toString('utf8') : roh.toString('utf8');
  return txt.split('\n').filter(Boolean).map(l => JSON.parse(l));
}
/* Partien eines Archivs: Zugfolge aus dem Archiv, Stellungen (mc, g, gespielt) aus den gesicherten P2-Daten */
function ladeArchiv(name, wurzel = WURZEL) {
  if (!ARCHIVE[name]) throw daten('Unbekanntes Archiv: ' + name);
  const arch = new Map(liesGz(path.join(wurzel, ARCHIVE[name])).map(p => [p.nr, p]));
  const p2 = liesGz(path.join(wurzel, 'docs', 'daten', 'diagnose-p1p2', 'rohdaten', name, 'p2.jsonl.gz'));
  return p2.map(d => {
    const a = arch.get(d.nr);
    if (!a) throw daten(`${name} Partie ${d.nr}: nicht im Archiv`);
    if (a.seed !== d.seed || a.wirFarbe !== d.wirFarbe) throw daten(`${name} Partie ${d.nr}: Seed oder Farbe weichen zwischen Archiv und P2-Daten ab`);
    return {archiv: name, nr: d.nr, seed: d.seed, wirFarbe: d.wirFarbe, vorgabe: a.vorgabe || 0, ki: a.ki, zuege: a.zuege,
            stellungen: d.stellungen.map(s => ({mc: s.mc, g: s.g, gespielt: s.gespielt}))};
  });
}
/* Teilung nach ganzen Partien (§3): je Archiv nach SHA-256 von archiv/nr/seed sortiert, die ersten 20 = Entwicklung, der Rest = Prüfsatz */
function teilung(partien) {
  const sortiert = [...partien].sort((a, b) => {
    const x = sha(`${a.archiv}/${a.nr}/${a.seed}`), y = sha(`${b.archiv}/${b.nr}/${b.seed}`);
    return x < y ? -1 : x > y ? 1 : 0;
  });
  return {entwicklung: sortiert.slice(0, JE_TEIL), pruefsatz: sortiert.slice(JE_TEIL)};
}
function alleTeilungen(wurzel = WURZEL) {
  const t = {entwicklung: [], pruefsatz: []};
  for (const name of Object.keys(ARCHIVE)) { const x = teilung(ladeArchiv(name, wurzel)); t.entwicklung.push(...x.entwicklung); t.pruefsatz.push(...x.pruefsatz); }
  return t;
}

/* ── Engine am Messstand mit Messankern ───────────────────────────────── */
/* Beide Anker lesen nur. A1 hält die Wurzelkinder und ihre Startgewichte fest und beendet den Aufruf, bevor die erste Simulation
   läuft (nur wenn globalThis.__NW gesetzt ist). A2 hält fest, welchen letzten und vorletzten Zug der Netzpfad bekommt. */
const ANKER = [
  ['  if (!root.kids.length) return null;',
   '  if (!root.kids.length) return null;\n  if (globalThis.__NW) { globalThis.__NW.kids = root.kids.map(k => [k.idx, k.P]); throw globalThis.__NW_STOP; }'],
  ['  const vorletzt = zk ? _zkPunkt(zk.eigenerVorzug) : (e.mc === mc - 2 ? e.idx : -1);',
   '  const vorletzt = zk ? _zkPunkt(zk.eigenerVorzug) : (e.mc === mc - 2 ? e.idx : -1);\n  if (globalThis.__NW) globalThis.__NW.netz = {letzt, vorletzt, mitKontext: !!zk};']
];
const STOP = {nwStop: true};
/* Ein Prozess lädt genau einen Stand (ladeEngine nutzt ein globales eval, ein zweiter Stand würde den ersten überschreiben): dieselbe Datei
   liefert dieselbe Engine, eine andere bricht ab. */
let _geladen = null;
function ladeEngine(htmlPfad) {
  const html = fs.readFileSync(htmlPfad, 'utf8'), htmlSha = sha(html);
  const ex = id => { const m = new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`).exec(html); if (!m) throw daten('Skriptblock fehlt: ' + id); return m[1]; };
  let w = ex('worker-ai');
  for (const [alt, neu] of ANKER) {
    const n = w.split(alt).length - 1;
    if (n !== 1) throw daten(`Messanker ${n}× statt 1× gefunden: ${alt.trim().slice(0, 70)}`);
    w = w.replace(alt, () => neu);
  }
  if (_geladen) {
    if (_geladen.sha !== htmlSha) throw daten('In diesem Prozess ist schon ein anderer Stand geladen (ein Stand je Prozess)');
    return _geladen.E;
  }
  globalThis.localStorage = {getItem: () => null, setItem() {}, removeItem() {}};
  globalThis.document = {getElementById: () => null};
  globalThis.__NW_STOP = STOP; globalThis.__NW = null;
  (0, eval)(ex('shared-go-logic') + '\n' + w
    + ';globalThis.__D={PARAMS,getAIMove,computeZobrist,removeDeadGroups,floodFill,estimateArea,getLegalMoves,setzeKrisenDauer,'
    + 'neuePartie(){_mctsSavedRoot=null;_hopelessStreak=0;_allDeadStreak=0;_lastMsPerSim=null;}};');
  const E = globalThis.__D;
  E.STANDARD = JSON.parse(JSON.stringify(E.PARAMS));
  _geladen = {sha: htmlSha, E};
  return E;
}

/* ── Stellungen aus der Zugfolge ──────────────────────────────────────── */
function setze(E, board, i, f) {
  board[i] = f;
  const cap = E.removeDeadGroups(board, 3 - f, i);
  let ko = null;
  if (cap === 1) { const ff = E.floodFill(board, i); if (ff.group.length === 1 && ff.liberties.length === 1) ko = ff.liberties[0]; }
  return {cap, ko};
}
const idxVon = z => (z === undefined || z === null) ? -1 : L.vonGtp(z);   /* Pass = −1 */
/* Spielt die Zugfolge nach den Regeln und hält vor jedem Zug aus `mcs` die Stellung fest. Legalität: bis zum jeweiligen
   Zug leer, nicht der Ko-Punkt, kein Selbstmord; an den festgehaltenen Stellungen zusätzlich getLegalMoves (mit Superko)
   für den gespielten Zug und den Orakelzug. Verstöße in der Zugfolge sind Datenfehler der ganzen Partie (danach stimmt das Brett nicht
   mehr); ein nicht legaler Orakelzug betrifft nur seine Stellung (`datenfehler`, im Lauf als Fehler dieser Stellung geschrieben). */
function rekonstruiere(E, p, mcs) {
  if (p.vorgabe >= 2) throw daten(`${p.archiv} ${p.nr}: Partie mit Vorgabe`);
  const wollen = new Map(p.stellungen.filter(s => mcs.has(s.mc)).map(s => [s.mc, s]));
  const bis = Math.max(...wollen.keys(), -1);
  const board = new Uint8Array(361), caps = {1: 0, 2: 0}, hist = new Set([E.computeZobrist(board)]);
  let ko = null, last = null;
  const aus = new Map();
  for (let mc = 0; mc <= bis; mc++) {
    const f = mc % 2 === 0 ? 1 : 2, i = idxVon(p.zuege[mc]);
    if (wollen.has(mc)) {
      const s = wollen.get(mc);
      const legal = new Set(E.getLegalMoves(board, f, hist, ko).map(m => m.idx));
      if (i !== s.gespielt) throw daten(`${p.archiv} ${p.nr} mc ${mc}: Zugfolge (${i}) und gespielt (${s.gespielt}) weichen ab`);
      if (i >= 0 && !legal.has(i)) throw daten(`${p.archiv} ${p.nr} mc ${mc}: gespielter Zug ${i} nicht legal`);
      const datenfehler = s.g >= 0 && !legal.has(s.g) ? `Orakelzug ${s.g} nicht legal` : null;
      aus.set(mc, {datenfehler, archiv: p.archiv, nr: p.nr, mc, farbe: f, g: s.g, gespielt: s.gespielt, ki: p.ki, board: board.slice(), caps: {...caps}, ko, hist: new Set(hist),
                   last, zk: {gegnerzug: mc >= 1 ? idxVon(p.zuege[mc - 1]) : -1, eigenerVorzug: mc >= 2 ? idxVon(p.zuege[mc - 2]) : -1}});
    }
    if (i < 0) { ko = null; continue; }
    if (board[i] !== 0) throw daten(`${p.archiv} ${p.nr} mc ${mc}: Punkt ${i} besetzt`);
    if (ko !== null && i === ko) throw daten(`${p.archiv} ${p.nr} mc ${mc}: Zug auf den Ko-Punkt`);
    const s = setze(E, board, i, f);
    const ff = E.floodFill(board, i);
    if (!ff.liberties.length) throw daten(`${p.archiv} ${p.nr} mc ${mc}: Selbstmord`);
    caps[f] += s.cap; ko = s.ko; last = i; hist.add(E.computeZobrist(board));
  }
  return aus;
}

/* ── Ein Aufruf bis zur Wurzelbildung ─────────────────────────────────── */
function pruefeStandard(E, ki) {
  if (JSON.stringify(ki) !== JSON.stringify(KI_ERWARTET)) throw daten('ki der Partie weicht von ' + JSON.stringify(KI_ERWARTET) + ' ab: ' + JSON.stringify(ki));
  Object.assign(E.PARAMS, E.STANDARD, {adaptiveBudgetEnabled: 0, vorgabeSteine: 0}, ki);
  /* Wächter (tests/passregel-versuch.js, T-PR1, Klasse waechter): extra trägt nur zugKontext, die Versuchsregel fiele still aus */
  if (E.PARAMS.passNachGegnerpass !== 0) throw daten(`passNachGegnerpass ist ${E.PARAMS.passNachGegnerpass} statt 0: dieses Werkzeug versorgt extra nur mit zugKontext`);
  for (const k of ['musterAnkerPass', 'resignKomi'])
    if (E.PARAMS[k] !== 0) throw daten(`${k} ist ${E.PARAMS[k]} statt 0: dieses Werkzeug versorgt extra nur mit zugKontext`);
}
/* st: {board, caps, ko, hist, last, mc, farbe, zk}. Liefert {art: 'wurzel', kids, netz} | {art: 'pass', grund} | {art: 'fehler', typ, grund}.
   `extra` enthält nur zugKontext (Komi, wertung, gegnerPasste und der Orakelzug werden nie übergeben). */
function aufruf(E, st, seedText, opt = {}) {
  const t0 = Date.now();
  pruefeStandard(E, st.ki);
  E.neuePartie(); E.setzeKrisenDauer(null);
  Math.random = L.mulberry32(seed32(seedText));
  const extra = opt.ohneKontext ? undefined : {zugKontext: {gegnerzug: st.zk.gegnerzug, eigenerVorzug: st.zk.eigenerVorzug}};
  globalThis.__NW = opt.voll ? null : {};
  let r;
  try {
    r = E.getAIMove(st.board.slice(), st.farbe, new Set(st.hist), {...st.caps}, st.mc, 'hard', 1, st.ko, st.last === undefined ? null : st.last, extra);
  } catch (e) {
    if (e === STOP) { const nw = globalThis.__NW; globalThis.__NW = null; return {art: 'wurzel', kids: nw.kids, netz: nw.netz || null, ms: Date.now() - t0}; }
    globalThis.__NW = null;
    return {art: 'fehler', typ: 'ausnahme', grund: String(e && e.message || e), ms: Date.now() - t0};
  }
  globalThis.__NW = null;
  if (opt.voll) return {art: 'voll', typ: r.type, ms: Date.now() - t0};
  if (r.type === 'pass') return {art: 'pass', grund: r.info || (r.versuch ? 'Versuchsregel' : 'ohne Text'), ms: Date.now() - t0};
  return {art: 'fehler', typ: r.type, grund: r.info || 'ohne Text', ms: Date.now() - t0};
}
function waehleAntwort(kids) {   /* höchstes Startgewicht, bei exakter Gleichheit die frühere Listenposition */
  let b = 0;
  for (let i = 1; i < kids.length; i++) if (kids[i][1] > kids[b][1]) b = i;
  return kids[b][0];
}
function pruefeGewichte(kids) {
  if (!kids.length) return 'keine Kinder';
  let s = 0;
  for (const [, P] of kids) { if (!Number.isFinite(P)) return 'Startgewicht nicht endlich'; s += P; }
  return Math.abs(s - 1) <= 1e-9 ? null : 'Summe der Startgewichte ' + s;
}

/* ── Eine Stellung: Baseline, Variante, Zeiten ────────────────────────── */
function bewerte(E, st, opt = {}) {
  const f = st.farbe, key = `${st.archiv}/${st.nr}/${st.mc}`;
  const out = {archiv: st.archiv, nr: st.nr, mc: st.mc, farbe: f, g: st.g, gespielt: st.gespielt, art: null, grund: null, kids: null, netz: null,
               basis: null, antworten: null, d: null, neu: null, orakel: null, rangAlt: null, rangNeu: null, zeitMs: {basis: 0, nach: 0, suche: null}};
  if (st.datenfehler) { out.art = 'fehler'; out.grund = 'Aufbau: ' + st.datenfehler; return out; }
  const a1 = aufruf(E, st, key);
  out.zeitMs.basis = a1.ms; out.netz = a1.netz || null;
  if (a1.art === 'pass') { out.art = 'keine-wurzel'; out.grund = a1.grund; out.orakel = 'keineWurzel'; return out; }
  if (a1.art !== 'wurzel') { out.art = 'fehler'; out.grund = `Baseline: ${a1.typ || ''} ${a1.grund || ''}`.trim(); return out; }
  const gw = pruefeGewichte(a1.kids);
  if (gw) { out.art = 'fehler'; out.grund = 'Baseline: ' + gw; return out; }
  out.art = 'wurzel'; out.kids = a1.kids;
  const rang = a1.kids.map((k, i) => i).sort((a, b) => (a1.kids[b][1] - a1.kids[a][1]) || (a - b));
  out.basis = rang.map(i => a1.kids[i][0]);
  const t0 = Date.now();
  out.antworten = {}; out.d = {};
  const gegner = 3 - f;
  for (const [c] of a1.kids) {
    const b2 = st.board.slice(), h2 = new Set(st.hist), caps2 = {...st.caps};
    if (b2[c] !== 0) { out.art = 'fehler'; out.grund = `Kandidat ${c}: Punkt besetzt`; return out; }
    const s1 = setze(E, b2, c, f); caps2[f] += s1.cap; h2.add(E.computeZobrist(b2));
    const st2 = {ki: st.ki, board: b2, caps: caps2, ko: s1.ko, hist: h2, last: c, mc: st.mc + 1, farbe: gegner, zk: {gegnerzug: c, eigenerVorzug: st.zk.gegnerzug}};   /* Vorzug der Gegenseite = der letzte Zug vor c (zuege[mc − 1]) */
    const a2 = aufruf(E, st2, `${key}/${c}`);
    if (a2.art === 'pass') { out.antworten[c] = {art: 'pass', grund: a2.grund}; }
    else if (a2.art === 'wurzel') {
      const gw2 = pruefeGewichte(a2.kids);
      if (gw2) { out.art = 'fehler'; out.grund = `Antwort auf ${c}: ${gw2}`; return out; }
      const a = waehleAntwort(a2.kids);
      if (b2[a] !== 0) { out.art = 'fehler'; out.grund = `Antwort ${a} auf ${c}: Punkt besetzt`; return out; }
      setze(E, b2, a, gegner);
      out.antworten[c] = {art: 'zug', idx: a, netz: a2.netz || null};
    } else { out.art = 'fehler'; out.grund = `Antwort auf ${c}: ${a2.typ || ''} ${a2.grund || ''}`.trim(); out.fehlerKandidat = c; return out; }
    out.d[c] = E.estimateArea(b2, f) - E.estimateArea(b2, gegner);
  }
  out.zeitMs.nach = Date.now() - t0;
  const baseRang = new Map(out.basis.map((c, i) => [c, i]));
  out.neu = [...out.basis].sort((a, b) => (out.d[b] - out.d[a]) || (baseRang.get(a) - baseRang.get(b)));
  if (opt.suche) out.zeitMs.suche = aufruf(E, st, key, {voll: true}).ms;
  /* Orakel erst hier */
  if (st.g < 0) out.orakel = 'gnugoPasst';
  else if (!baseRang.has(st.g)) out.orakel = 'fehlt';
  else { out.orakel = 'drin'; out.rangAlt = baseRang.get(st.g) + 1; out.rangNeu = out.neu.indexOf(st.g) + 1; }
  return out;
}

/* ── Auswertung ───────────────────────────────────────────────────────── */
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const perzentil = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]; };
const richtung = z => z.rangNeu < z.rangAlt ? 'auf' : z.rangNeu > z.rangAlt ? 'ab' : 'gleich';
function zaehlung(zeilen) {
  const c = {auf: 0, gleich: 0, ab: 0};
  for (const z of zeilen) c[richtung(z)]++;
  return c;
}
/* Primärtest auf Partieebene: je Partie D = Aufstiege − Abstiege; Vorzeichentest über Partien mit D ≠ 0 */
function partieTest(drin) {
  const je = new Map();
  for (const z of drin) { const k = z.archiv + '/' + z.nr; je.set(k, (je.get(k) || 0) + (richtung(z) === 'auf' ? 1 : richtung(z) === 'ab' ? -1 : 0)); }
  let pos = 0, neg = 0, nul = 0;
  for (const D of je.values()) { if (D > 0) pos++; else if (D < 0) neg++; else nul++; }
  const t = L.vorzeichenTestExakt(pos, neg);
  const urteil = t.p < 0.05 ? (pos > neg ? 'positiv' : 'negativ') : 'kein nachgewiesener Unterschied';
  return {partien: je.size, positiv: pos, negativ: neg, null: nul, p: t.p, urteil, ci: t.n > 0 ? L.cpIntervall(pos, t.n) : null};
}
function stellungsTest(drin) {
  const c = zaehlung(drin), t = L.vorzeichenTestExakt(c.auf, c.ab);
  return {...c, p: t.p, ci: t.n > 0 ? L.cpIntervall(c.auf, t.n) : null, mittlereRangaenderung: drin.length ? drin.reduce((s, z) => s + (z.rangAlt - z.rangNeu), 0) / drin.length : null};
}
const phase = mc => mc < 120 ? '81–120' : mc < 160 ? '121–160' : '161–200';
function auswerte(zeilen) {
  const wurzel = zeilen.filter(z => z.art === 'wurzel');
  const drin = wurzel.filter(z => z.orakel === 'drin');
  const gruppe = (arr, f) => { const m = {}; for (const z of arr) { const k = f(z); (m[k] = m[k] || []).push(z); } return m; };
  const nachAusgang = {};
  for (const [k, g] of Object.entries(gruppe(drin, z => z.rangAlt === 1 ? '1' : z.rangAlt <= 8 ? '2–8' : '9–16'))) nachAusgang[k] = zaehlung(g);
  const verdraengt = wurzel.filter(z => z.neu[0] !== z.basis[0]);
  const gleichAlle = wurzel.filter(z => new Set(Object.values(z.d)).size === 1);
  const passGrund = {};
  for (const z of wurzel) for (const a of Object.values(z.antworten)) if (a.art === 'pass') passGrund[a.grund] = (passGrund[a.grund] || 0) + 1;
  const zt = k => wurzel.map(z => z.zeitMs[k]).filter(x => x !== null);
  return {
    stellungen: zeilen.length, ausgewertet: wurzel.length + zeilen.filter(z => z.art === 'keine-wurzel').length,
    fehler: zeilen.filter(z => z.art === 'fehler').length, keineWurzel: zeilen.filter(z => z.art === 'keine-wurzel').length,
    orakel: {drin: drin.length, fehlt: wurzel.filter(z => z.orakel === 'fehlt').length, gnugoPasst: wurzel.filter(z => z.orakel === 'gnugoPasst').length},
    primaer: partieTest(drin),
    primaerOhneFuego: partieTest(drin.filter(z => z.archiv !== 'fuego-siege-D')),
    stellungsebene: stellungsTest(drin),
    nachArchiv: Object.fromEntries(Object.entries(gruppe(drin, z => z.archiv)).map(([k, g]) => [k, zaehlung(g)])),
    nachPhase: Object.fromEntries(Object.entries(gruppe(drin, z => phase(z.mc))).map(([k, g]) => [k, zaehlung(g)])),
    nachAusgangsrang: nachAusgang,
    verdraengung: {spitzeVerdraengt: verdraengt.length, davonOrakelNeueSpitze: verdraengt.filter(z => z.neu[0] === z.g).length,
                   orakelVonRang1Verdraengt: drin.filter(z => z.rangAlt === 1 && z.rangNeu > 1).length,
                   gespieltNichtMehrRang1: wurzel.filter(z => z.neu[0] !== z.gespielt && z.basis[0] === z.gespielt).length,
                   gespieltWarRang1: wurzel.filter(z => z.basis[0] === z.gespielt).length, von: wurzel.length},
    nachwert: {alleGleich: gleichAlle.length, von: wurzel.length, mittlereZahlVerschiedener: wurzel.length ? wurzel.reduce((s, z) => s + new Set(Object.values(z.d)).size, 0) / wurzel.length : null, passAntworten: passGrund},
    zeit: {basis: {median: median(zt('basis')), p90: perzentil(zt('basis'), 0.9), max: Math.max(...zt('basis'), 0)},
           nach: {median: median(zt('nach')), p90: perzentil(zt('nach'), 0.9), max: Math.max(...zt('nach'), 0)},
           suche: {median: median(zt('suche')), p90: perzentil(zt('suche'), 0.9), max: Math.max(...zt('suche'), 0)},
           faktorMedian: median(zt('suche')) ? median(zt('nach')) / median(zt('suche')) : null}
  };
}
/* Felder, die bei der Wiederholung bitgleich sein müssen */
const kern = z => JSON.stringify({a: z.art, k: z.kids, n: z.netz, b: z.basis, an: z.antworten, d: z.d, ne: z.neu});

/* ── Befehle ──────────────────────────────────────────────────────────── */
function optionen(argv, erlaubt, pflicht) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const n = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--') || !erlaubt.includes(n)) throw new Error('Unbekannte Option: ' + argv[i]);
    if (n === 'fortsetzen') { o[n] = true; continue; }
    if (argv[i + 1] === undefined) throw new Error('Wert fehlt: ' + argv[i]);
    o[n] = argv[++i];
  }
  for (const n of pflicht) if (o[n] === undefined) throw new Error('Option fehlt: --' + n);
  return o;
}
function pruefeMessstand(htmlPfad, commit) {
  if (!/^[0-9a-f]{40}$/.test(commit || '')) throw daten('--commit verlangt die volle 40-stellige SHA');
  if (commit !== MESSSTAND) throw daten(`Messstand ist ${MESSSTAND}, übergeben wurde ${commit}`);
  const r = spawnSync('git', ['show', commit + ':index.html'], {cwd: WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) throw daten('git show ' + commit.slice(0, 12) + ':index.html fehlgeschlagen (flacher Klon?)');
  const html = fs.readFileSync(htmlPfad);
  if (sha(html) !== sha(r.stdout)) throw daten(`${htmlPfad} ist nicht index.html von ${commit.slice(0, 12)}`);
  return sha(html);
}
function schreibe(datei, zeile) { fs.appendFileSync(datei, JSON.stringify(zeile) + '\n'); }
function lesen(datei) { return fs.existsSync(datei) ? fs.readFileSync(datei, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []; }

function cmdLauf(argv) {
  const o = optionen(argv, ['html', 'commit', 'teil', 'archiv', 'von', 'bis', 'suche', 'aus', 'fortsetzen', 'probe'], ['html', 'commit', 'teil', 'aus']);
  const htmlSha = pruefeMessstand(o.html, o.commit);
  const E = ladeEngine(o.html);
  const suche = (o.suche || 'an') === 'an';
  let aufgaben;   /* [{partie, mcs}] */
  if (o.teil === 'probe') {
    const t = alleTeilungen(), alle = [];
    for (const p of t.entwicklung) for (const s of p.stellungen) alle.push({p, mc: s.mc, h: sha(`probe/${p.archiv}/${p.nr}/${s.mc}`)});
    alle.sort((a, b) => a.h < b.h ? -1 : 1);
    const gewaehlt = alle.slice(0, +(o.probe || PROBE)), je = new Map();
    for (const x of gewaehlt) { const k = x.p.archiv + '/' + x.p.nr; if (!je.has(k)) je.set(k, {partie: x.p, mcs: new Set()}); je.get(k).mcs.add(x.mc); }
    aufgaben = [...je.values()];
  } else {
    if (!['entwicklung', 'pruefsatz'].includes(o.teil)) throw new Error('--teil: entwicklung, pruefsatz oder probe');
    if (!o.archiv) throw new Error('Option fehlt: --archiv');
    const partien = teilung(ladeArchiv(o.archiv))[o.teil].slice(+(o.von || 0), o.bis === undefined ? undefined : +o.bis);
    aufgaben = partien.map(p => ({partie: p, mcs: new Set(p.stellungen.map(s => s.mc))}));
  }
  const fertig = new Set(o.fortsetzen ? lesen(o.aus).map(z => `${z.archiv}/${z.nr}/${z.mc}`) : []);
  if (!o.fortsetzen && fs.existsSync(o.aus)) throw new Error(o.aus + ' existiert; --fortsetzen oder andere Datei');
  fs.mkdirSync(path.dirname(path.resolve(o.aus)), {recursive: true});
  let n = 0;
  for (const {partie, mcs} of aufgaben) {
    let sts;
    try { sts = rekonstruiere(E, partie, new Set([...mcs].filter(mc => !fertig.has(`${partie.archiv}/${partie.nr}/${mc}`)))); }
    catch (e) {
      if (!e.daten) throw e;
      for (const mc of mcs) if (!fertig.has(`${partie.archiv}/${partie.nr}/${mc}`))
        schreibe(o.aus, {archiv: partie.archiv, nr: partie.nr, mc, art: 'fehler', grund: 'Aufbau: ' + e.message, commit: o.commit, htmlSha, teil: o.teil});
      continue;
    }
    for (const [mc, st] of [...sts.entries()].sort((a, b) => a[0] - b[0])) {
      const z = bewerte(E, st, {suche});
      schreibe(o.aus, {...z, commit: o.commit, htmlSha, teil: o.teil}); n++;
    }
  }
  console.log(`${n} Stellungen geschrieben nach ${o.aus}`);
}

/* Die 20 Stellungen mit Wurzel mit den kleinsten SHA-256-Werten von wdh/archiv/nr/mc (§8) */
function waehleWiederholung(roh) {
  return roh.filter(z => z.art === 'wurzel').map(z => ({z, h: sha(`wdh/${z.archiv}/${z.nr}/${z.mc}`)})).sort((a, b) => a.h < b.h ? -1 : 1).slice(0, WIEDERHOLUNGEN).map(x => x.z);
}
function cmdWiederhole(argv) {
  const o = optionen(argv, ['html', 'commit', 'roh', 'aus'], ['html', 'commit', 'roh', 'aus']);
  const htmlSha = pruefeMessstand(o.html, o.commit);
  const E = ladeEngine(o.html);
  const roh = [];
  for (const f of fs.readdirSync(o.roh).filter(x => /^pruefsatz-.*\.jsonl$/.test(x))) roh.push(...lesen(path.join(o.roh, f)));
  const kand = waehleWiederholung(roh).map(z => ({z}));
  const partien = new Map();
  for (const name of new Set(kand.map(k => k.z.archiv))) for (const p of ladeArchiv(name)) partien.set(name + '/' + p.nr, p);
  if (fs.existsSync(o.aus)) throw new Error(o.aus + ' existiert');
  for (const {z} of kand) {
    const sts = rekonstruiere(E, partien.get(z.archiv + '/' + z.nr), new Set([z.mc]));
    const st = sts.get(z.mc);
    schreibe(o.aus, {...bewerte(E, st, {suche: false}), commit: o.commit, htmlSha, teil: 'wiederholung'});
  }
  console.log(`${kand.length} Stellungen wiederholt`);
}

/* Zeitprobe: Zeiten je Stellung und Hochrechnung auf den Prüfsatz (2 400 Stellungen), ohne Urteil */
function cmdZeit(argv) {
  const o = optionen(argv, ['roh', 'aus'], ['roh', 'aus']);
  const zeilen = lesen(o.roh), z = auswerte(zeilen), wurzel = zeilen.filter(x => x.art === 'wurzel');
  const je = x => x.zeitMs.basis + x.zeitMs.nach + (x.zeitMs.suche || 0);
  const mittel = wurzel.length ? wurzel.reduce((a, x) => a + je(x), 0) / wurzel.length : null;
  const h = ms => (ms / 3.6e6).toFixed(2).replace('.', ',');
  const t = ['## Zeitprobe Endspiel-Nachbewertung', '',
    `${zeilen.length} Stellungen (Entwicklungsteil), ${wurzel.length} mit Wurzel, ${z.fehler} Fehler, ${z.keineWurzel} ohne Wurzel.`, '',
    '| ms je Stellung | Median | p90 | Max |', '|---|---:|---:|---:|',
    ...['basis', 'nach', 'suche'].map(k => `| ${{basis: 'Baseline (ein Aufruf bis zur Wurzel)', nach: 'Nachbewertung (16 Antworten, Flächen)', suche: 'volle Suche, 120 Simulationen'}[k]} | ${pr(z.zeit[k].median)} | ${pr(z.zeit[k].p90)} | ${pr(z.zeit[k].max)} |`), '',
    `Faktor Nachbewertung / volle Suche (Median): ${pr(z.zeit.faktorMedian)}.`, '',
    mittel === null ? 'Keine Hochrechnung (keine Stellung mit Wurzel).' :
      `Hochrechnung: im Mittel ${pr(mittel, 0)} ms je Stellung mit allen drei Teilen, für 2 400 Prüfstellungen rund ${h(2400 * mittel)} Stunden seriell (Stichprobe von ${wurzel.length} Stellungen, nicht ausgemessen).`, '',
    'Zeiten eines Actions-Runners, keine Handyzeiten (docs/zeitbudget.md). Keine Aussage über das Ergebnis der Nachbewertung.'].join('\n');
  fs.mkdirSync(o.aus, {recursive: true}); fs.writeFileSync(path.join(o.aus, 'zeitprobe.md'), t + '\n'); console.log(t);
}

/* Zahlen im Bericht mit Dezimalkomma (die Zeitprobe zeigte „56.500“ für 56,5 ms) */
function pr(x, d = 3) { return x === null || x === undefined ? '–' : (typeof x === 'number' ? (Number.isInteger(x) ? String(x) : String(+x.toFixed(d)).replace('.', ',')) : String(x)); }
/* p-Werte: unter 0,0001 wissenschaftlich (9,1 · 10⁻⁶), nie als 0 gerundet (der Prüfsatz-Bericht zeigte „0.0000“) */
const HOCH = {'-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'};
function prP(p) {
  if (p === null || p === undefined || !Number.isFinite(p)) return '–';
  if (p === 0 || p >= 1e-4) return pr(p, 4);
  const [m, e] = p.toExponential(1).split('e');
  return m.replace('.', ',') + ' · 10' + String(+e).split('').map(c => HOCH[c]).join('');
}
function cmdBericht(argv) {
  const o = optionen(argv, ['html', 'commit', 'roh', 'wiederholung', 'aus'], ['html', 'commit', 'roh', 'wiederholung', 'aus']);
  const htmlSha = pruefeMessstand(o.html, o.commit);
  const t = alleTeilungen(), erwartet = new Map();
  for (const p of t.pruefsatz) for (const s of p.stellungen) erwartet.set(`${p.archiv}/${p.nr}/${s.mc}`, p);
  const entw = new Set(t.entwicklung.map(p => p.archiv + '/' + p.nr));
  const zeilen = [];
  for (const f of fs.readdirSync(o.roh).filter(x => /^pruefsatz-.*\.jsonl$/.test(x))) zeilen.push(...lesen(path.join(o.roh, f)));
  const grund = [];
  const ok = (bed, text) => { if (!bed) grund.push(text); };
  ok(zeilen.length > 0, 'keine Rohzeilen');
  ok(zeilen.every(z => z.commit === MESSSTAND && z.htmlSha === htmlSha), 'Messstand (Commit oder Prüfsumme) nicht in allen Zeilen gleich ' + MESSSTAND.slice(0, 8));
  ok(zeilen.every(z => !entw.has(z.archiv + '/' + z.nr)), 'Partie aus dem Entwicklungsteil im Prüfsatz');
  ok(zeilen.every(z => erwartet.has(`${z.archiv}/${z.nr}/${z.mc}`)), 'Zeile nicht im Prüfsatz');
  const keys = zeilen.map(z => `${z.archiv}/${z.nr}/${z.mc}`);
  ok(new Set(keys).size === keys.length, 'doppelte Stellungen');
  const z = auswerte(zeilen);
  const anteil = erwartet.size ? z.ausgewertet / erwartet.size : 0;
  ok(anteil >= MIN_AUSGEWERTET, `nur ${(anteil * 100).toFixed(1)} % der ${erwartet.size} Stellungen ausgewertet (verlangt ≥ ${MIN_AUSGEWERTET * 100} %)`);
  ok(z.orakel.drin >= MIN_DRIN, `nur ${z.orakel.drin} Stellungen mit Orakelzug unter den 16 (verlangt ≥ ${MIN_DRIN})`);
  const wdh = lesen(o.wiederholung);
  ok(wdh.length === WIEDERHOLUNGEN, `${wdh.length} Wiederholungen statt ${WIEDERHOLUNGEN}`);
  const byKey = new Map(zeilen.map(x => [`${x.archiv}/${x.nr}/${x.mc}`, x]));
  const abw = wdh.filter(w => { const x = byKey.get(`${w.archiv}/${w.nr}/${w.mc}`); return !x || kern(x) !== kern(w); });
  ok(abw.length === 0, `${abw.length} Wiederholungen nicht bitgleich`);
  const fehlerListe = zeilen.filter(x => x.art === 'fehler').map(x => `${x.archiv} ${x.nr} mc ${x.mc}: ${x.grund}`);
  const gueltig = grund.length === 0;
  const E = z.stellungsebene, P = z.primaer;
  const md = [
    '# Endspiel-Nachbewertung, Prüfsatz-Lauf', '',
    `**Gültigkeit: ${gueltig ? 'gültig' : 'UNGÜLTIG, kein Urteil'}**` + (gueltig ? '' : '\n\nGründe:\n' + grund.map(g => '- ' + g).join('\n')), '',
    `Messstand \`${MESSSTAND}\` (index.html SHA-256 \`${htmlSha}\`). Stellungen erwartet ${erwartet.size}, Zeilen ${zeilen.length}, ausgewertet ${z.ausgewertet}, Fehler ${z.fehler}, keine Wurzel ${z.keineWurzel}.`, '',
    `Orakelzug: drin ${z.orakel.drin}, fehlt ${z.orakel.fehlt}, GNU Go passt ${z.orakel.gnugoPasst}.`, '',
    '## Primär (Partieebene)', '',
    `Partien mit Aufstiegen > Abstiegen: ${P.positiv}, mit Abstiegen > Aufstiegen: ${P.negativ}, ohne Differenz: ${P.null}. Exakter Vorzeichentest p = ${prP(P.p)}; ` +
      (P.ci ? `Anteil positiv ${pr(P.ci.anteil)} [${pr(P.ci.unten)}; ${pr(P.ci.oben)}]` : 'Anteil entfällt') + `. **Lesart: ${P.urteil}.**`, '',
    `Ohne \`fuego-siege-D\`: positiv ${z.primaerOhneFuego.positiv}, negativ ${z.primaerOhneFuego.negativ}, p = ${prP(z.primaerOhneFuego.p)}, Lesart: ${z.primaerOhneFuego.urteil}.`, '',
    '## Beschreibend (Stellungsebene, kein Signifikanzurteil)', '',
    `Aufstieg ${E.auf}, gleich ${E.gleich}, Abstieg ${E.ab}; Vorzeichentest p = ${prP(E.p)}; mittlere Rangänderung ${pr(E.mittlereRangaenderung)} (positiv = Aufstieg).`, '',
    '| nach | Aufstieg | gleich | Abstieg |', '|---|---|---|---|',
    ...Object.entries(z.nachAusgangsrang).map(([k, c]) => `| Ausgangsrang ${k} | ${c.auf} | ${c.gleich} | ${c.ab} |`),
    ...Object.entries(z.nachArchiv).map(([k, c]) => `| ${k} | ${c.auf} | ${c.gleich} | ${c.ab} |`),
    ...Object.entries(z.nachPhase).map(([k, c]) => `| Zug ${k} | ${c.auf} | ${c.gleich} | ${c.ab} |`), '',
    '## Verdrängung', '',
    `Baseline-Spitzenzug nicht mehr Rang 1: ${z.verdraengung.spitzeVerdraengt} von ${z.verdraengung.von}; davon ist der Orakelzug die neue Spitze: ${z.verdraengung.davonOrakelNeueSpitze}; Orakelzug von Rang 1 verdrängt: ${z.verdraengung.orakelVonRang1Verdraengt}. Gespielter Zug war Baseline-Rang 1 in ${z.verdraengung.gespieltWarRang1}, davon nicht mehr Rang 1: ${z.verdraengung.gespieltNichtMehrRang1}.`, '',
    '## Nachwert', '',
    `Alle Nachwerte einer Stellung gleich (die Variante ändert dort nichts): ${z.nachwert.alleGleich} von ${z.nachwert.von}; mittlere Zahl verschiedener Werte ${pr(z.nachwert.mittlereZahlVerschiedener, 2)}. Pass-Antworten nach Grund: ${JSON.stringify(z.nachwert.passAntworten)}.`, '',
    '## Rechenzeit (Actions-Runner, ms je Stellung)', '',
    `Baseline: Median ${pr(z.zeit.basis.median)}, p90 ${pr(z.zeit.basis.p90)}, Max ${pr(z.zeit.basis.max)}. Nachbewertung: Median ${pr(z.zeit.nach.median)}, p90 ${pr(z.zeit.nach.p90)}, Max ${pr(z.zeit.nach.max)}. ` +
      `Volle Suche (120 Sim.): Median ${pr(z.zeit.suche.median)}, p90 ${pr(z.zeit.suche.p90)}, Max ${pr(z.zeit.suche.max)}. Faktor Nachbewertung / volle Suche (Median): ${pr(z.zeit.faktorMedian)}.`, '',
    fehlerListe.length ? '## Fehler\n\n' + fehlerListe.slice(0, 200).map(x => '- ' + x).join('\n') + '\n' : '',
    'Eine Rangverbesserung des Orakelzugs ist kein Spielstärkegewinn (docs/endspiel-nachbewertung-vorabfestlegung.md §1, §10).'
  ].join('\n');
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), md + '\n');
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify({gueltig, gruende: grund, auswertung: z, wiederholungAbweichungen: abw.length}, null, 2) + '\n');
  console.log(md.split('\n').slice(0, 6).join('\n'));
  process.exit(gueltig ? 0 : 1);
}

module.exports = {MESSSTAND, ARCHIVE, JE_TEIL, ladeArchiv, teilung, alleTeilungen, ladeEngine, rekonstruiere, aufruf, bewerte, waehleAntwort, auswerte, partieTest,
                  stellungsTest, richtung, kern, setze, prP, pruefeStandard, pruefeGewichte, seed32, sha, waehleWiederholung, WIEDERHOLUNGEN};

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2);
  try {
    if (cmd === 'teilung') {
      const t = alleTeilungen();
      for (const k of ['entwicklung', 'pruefsatz']) console.log(k, t[k].length, 'Partien', t[k].reduce((s, p) => s + p.stellungen.length, 0), 'Stellungen');
    } else if (cmd === 'lauf') cmdLauf(rest);
    else if (cmd === 'wiederhole') cmdWiederhole(rest);
    else if (cmd === 'bericht') cmdBericht(rest);
    else if (cmd === 'zeit') cmdZeit(rest);
    else { console.error('Aufruf: teilung | lauf | wiederhole | bericht (siehe Kopf der Datei)'); process.exit(2); }
  } catch (e) { console.error((e.daten ? 'Datenfehler: ' : '') + e.message); process.exit(e.daten ? 1 : 2); }
}
