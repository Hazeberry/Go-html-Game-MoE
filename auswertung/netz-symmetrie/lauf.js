// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Endspiel-Netz und Brettsymmetrie (docs/netz-symmetrie-vorabfestlegung.md).

   Reine Archivdiagnose, keine Partie, keine Änderung am Spiel. Je Archivstellung (4 800, Zug 81 bis 200) wird die ganze Zugfolge in den acht
   Ausrichtungen des Bretts (Drehungen, Spiegelungen) neu aufgebaut und die Engine des Messstands bis zur Wurzelbildung aufgerufen, in vier Armen:
     N  endspielNetz 0,8, evalStreuung 0      K  endspielNetz 0, evalStreuung 0
     N2 endspielNetz 0,8, evalStreuung 1,00   K2 endspielNetz 0, evalStreuung 1,00   (N′, K′: Robustheitsprüfung)
   Alle Ergebnisse werden in die Koordinaten der Identität zurückgerechnet. Primär (§5): Ist die Spitze (Menge der Züge mit dem höchsten Startgewicht,
   relative Toleranz 1e-12) in allen acht Ausrichtungen dieselbe? Test auf Partieebene N gegen K.

   Aufruf:
     node auswertung/netz-symmetrie/lauf.js lauf --html index.html --commit <40 Hex> --archiv NAME [--von i --bis j] --aus datei.jsonl [--fortsetzen]
     node auswertung/netz-symmetrie/lauf.js wiederhole --html index.html --commit <40 Hex> --roh <Verzeichnis> --aus datei.jsonl
     node auswertung/netz-symmetrie/lauf.js bericht --html index.html --commit <40 Hex> --roh <Verzeichnis> --wiederholung datei.jsonl --aus <Verzeichnis> */
'use strict';
const fs = require('fs'), path = require('path');
const {spawnSync} = require('child_process');
const WURZEL = path.resolve(__dirname, '..', '..');
const L = require(path.join(WURZEL, 'auswertung', 'endspiel', 'passregel-lib.js'));
/* Nur reine Hilfen der Nachbewertung (Material, Aufbau aus der Zugfolge); deren Engine-Lader wird hier nicht benutzt (ein Stand je Prozess). */
const NB = require(path.join(WURZEL, 'auswertung', 'endspiel-nachbewertung', 'lauf.js'));
const {MESSSTAND, ARCHIVE, ladeArchiv, rekonstruiere, sha, seed32} = NB;

const KI_ERWARTET = {mctsFixedSims: 120, resignEnabled: 0};
const ARME = {N: {endspielNetz: 0.8, evalStreuung: 0}, K: {endspielNetz: 0, evalStreuung: 0}, N2: {endspielNetz: 0.8, evalStreuung: 1}, K2: {endspielNetz: 0, evalStreuung: 1}};
const TOL = 1e-12, WIEDERHOLUNGEN = 20, MIN_AUSGEWERTET = 0.95;
const daten = msg => Object.assign(new Error(msg), {daten: true});

/* ── Symmetrien ───────────────────────────────────────────────────────── */
/* g: (x, y) -> (x', y'); Index = y · 19 + x. 0 Identität, 1–3 Drehungen um 90°, 180°, 270°, 4 Spiegelung an der Senkrechten, 5 an der Waagerechten,
   6 an der Hauptdiagonalen, 7 an der Nebendiagonalen. */
const ABB = [
  (x, y) => [x, y], (x, y) => [18 - y, x], (x, y) => [18 - x, 18 - y], (x, y) => [y, 18 - x],
  (x, y) => [18 - x, y], (x, y) => [x, 18 - y], (x, y) => [y, x], (x, y) => [18 - y, 18 - x]
];
const TAB = ABB.map(f => { const t = new Int16Array(361); for (let i = 0; i < 361; i++) { const [x, y] = f(i % 19, Math.floor(i / 19)); t[i] = y * 19 + x; } return t; });
const INV = TAB.map(t => { const u = new Int16Array(361); for (let i = 0; i < 361; i++) u[t[i]] = i; return u; });
const bild = (g, i) => (i === null || i === undefined || i < 0) ? i : TAB[g][i];       /* Pass (−1) und null bleiben */
const zurueck = (g, i) => (i === null || i === undefined || i < 0) ? i : INV[g][i];
/* Partie in Ausrichtung g: Zugfolge und Stellungsangaben abgebildet */
function partieIn(p, g) {
  if (g === 0) return p;
  const z = s => { const i = L.vonGtp(s); return i < 0 ? s : L.zuGtp(bild(g, i)); };
  return {...p, zuege: p.zuege.map(z), stellungen: p.stellungen.map(s => ({mc: s.mc, g: bild(g, s.g), gespielt: bild(g, s.gespielt)}))};
}
/* §6 „Abbildung richtig“: Brett, Gefangene, Ko-Punkt, letzter Stein und Zugkontext der Ausrichtung g sind die abgebildeten der Identität */
function pruefeAbbildung(st0, stg, g) {
  for (let i = 0; i < 361; i++) if (stg.board[bild(g, i)] !== st0.board[i]) return `Brett an ${L.zuGtp(i)}`;
  if (stg.caps[1] !== st0.caps[1] || stg.caps[2] !== st0.caps[2]) return 'Gefangene';
  if ((st0.ko === null ? null : bild(g, st0.ko)) !== stg.ko) return 'Ko-Punkt';
  if ((st0.last === null ? null : bild(g, st0.last)) !== stg.last) return 'letzter Stein';
  if (bild(g, st0.zk.gegnerzug) !== stg.zk.gegnerzug || bild(g, st0.zk.eigenerVorzug) !== stg.zk.eigenerVorzug) return 'Zugkontext';
  if (stg.hist.size !== st0.hist.size) return 'Positionsgeschichte';
  return null;
}

/* ── Engine mit Messankern ────────────────────────────────────────────── */
/* Alle Anker lesen nur. A1: Wurzelkinder mit Startgewichten und die Kandidatenliste mit Scores, dann Ende vor der ersten Simulation. A2: die
   Netz-Verteilung q. A3: die zwei unerreichbaren Zufallszweige (evalEndgame, evalTsumego) zählen, ihr Rückgabewert bleibt unverändert. */
const STOP = {nsStop: true};
const ZWEIG = '  if (lib === 0 && cap === 0) return -10000 + Math.random();';
const ANKER = [
  ['  if (!root.kids.length) return null;', 1,
   () => '  if (!root.kids.length) return null;\n  if (globalThis.__NS) { globalThis.__NS.kids = root.kids.map(k => [k.idx, k.P]); globalThis.__NS.liste = rootScored.map(s => [s.m.idx, s.score]); throw globalThis.__NS_STOP; }'],
  ['  const p = endspielNetzWahrscheinlichkeiten(_enPuffer);', 1,
   () => '  const p = endspielNetzWahrscheinlichkeiten(_enPuffer);\n  if (globalThis.__NS) globalThis.__NS.q = Array.from(p);'],
  [ZWEIG, 2, (k) => `  if (lib === 0 && cap === 0) { globalThis.__NS_ZWEIG[${k}]++; return -10000 + Math.random(); }`]
];
let _geladen = null;
function ladeEngine(htmlPfad) {
  const html = fs.readFileSync(htmlPfad, 'utf8'), htmlSha = sha(html);
  const ex = id => { const m = new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`).exec(html); if (!m) throw daten('Skriptblock fehlt: ' + id); return m[1]; };
  let w = ex('worker-ai');
  for (const [alt, soll, neu] of ANKER) {
    const n = w.split(alt).length - 1;
    if (n !== soll) throw daten(`Messanker ${n}× statt ${soll}× gefunden: ${alt.trim().slice(0, 70)}`);
    let k = 0;
    w = w.split(alt).reduce((a, b) => a + neu(k++) + b);
  }
  if (_geladen) {
    if (_geladen.sha !== htmlSha) throw daten('In diesem Prozess ist schon ein anderer Stand geladen (ein Stand je Prozess)');
    return _geladen.E;
  }
  globalThis.localStorage = {getItem: () => null, setItem() {}, removeItem() {}};
  globalThis.document = {getElementById: () => null};
  globalThis.__NS_STOP = STOP; globalThis.__NS = null; globalThis.__NS_ZWEIG = [0, 0];
  (0, eval)(ex('shared-go-logic') + '\n' + w
    + ';globalThis.__NSD={PARAMS,getAIMove,computeZobrist,removeDeadGroups,floodFill,getLegalMoves,setzeKrisenDauer,evalEndgame,evalTsumego,'
    + 'neuePartie(){_mctsSavedRoot=null;_hopelessStreak=0;_allDeadStreak=0;_lastMsPerSim=null;}};');
  const E = globalThis.__NSD;
  E.STANDARD = JSON.parse(JSON.stringify(E.PARAMS));
  E.zweig = () => globalThis.__NS_ZWEIG.slice();
  _geladen = {sha: htmlSha, E};
  return E;
}

/* Standardwerte, Arm und Wächter (tests/passregel-versuch.js, T-PR1, Klasse waechter: extra trägt nur zugKontext) */
function setzeArm(E, ki, arm) {
  if (JSON.stringify(ki) !== JSON.stringify(KI_ERWARTET)) throw daten('ki der Partie weicht von ' + JSON.stringify(KI_ERWARTET) + ' ab: ' + JSON.stringify(ki));
  if (!ARME[arm]) throw new Error('Unbekannter Arm: ' + arm);
  Object.assign(E.PARAMS, E.STANDARD, {adaptiveBudgetEnabled: 0, vorgabeSteine: 0}, ki, ARME[arm]);
  if (E.PARAMS.passNachGegnerpass !== 0) throw daten(`passNachGegnerpass ist ${E.PARAMS.passNachGegnerpass} statt 0: dieses Werkzeug versorgt extra nur mit zugKontext`);
  for (const k of ['musterAnkerPass', 'resignKomi'])
    if (E.PARAMS[k] !== 0) throw daten(`${k} ist ${E.PARAMS[k]} statt 0: dieses Werkzeug versorgt extra nur mit zugKontext`);
}
/* Ein Aufruf bis zur Wurzel in Ausrichtung g; Ergebnis in Koordinaten der Ausrichtung */
function aufruf(E, st, arm, seedText) {
  setzeArm(E, st.ki, arm);
  E.neuePartie(); E.setzeKrisenDauer(null);
  Math.random = L.mulberry32(seed32(seedText));
  globalThis.__NS = {};
  let r;
  try {
    r = E.getAIMove(st.board.slice(), st.farbe, new Set(st.hist), {...st.caps}, st.mc, 'hard', 1, st.ko, st.last === undefined ? null : st.last,
                    {zugKontext: {gegnerzug: st.zk.gegnerzug, eigenerVorzug: st.zk.eigenerVorzug}});
  } catch (e) {
    const ns = globalThis.__NS; globalThis.__NS = null;
    if (e === STOP) return {art: 'wurzel', kids: ns.kids, liste: ns.liste, q: ns.q || null};
    return {art: 'fehler', grund: 'Ausnahme: ' + String(e && e.message || e)};
  }
  globalThis.__NS = null;
  if (r.type === 'pass') return {art: 'pass', grund: r.info || 'ohne Text'};
  return {art: 'fehler', grund: `${r.type} vor der Wurzel: ${r.info || 'ohne Text'}`};
}

/* ── Größen je Stellung ───────────────────────────────────────────────── */
const gleich = (a, b) => Math.abs(a - b) <= TOL * Math.max(Math.abs(a), Math.abs(b));
/* Spitze: Menge der Züge mit dem höchsten Startgewicht (relative Toleranz), sortiert */
function spitze(kids) {
  let m = -Infinity; for (const [, P] of kids) if (P > m) m = P;
  return kids.filter(([, P]) => gleich(P, m)).map(([i]) => i).sort((a, b) => a - b);
}
function pruefeGewichte(werte, was) {
  let s = 0;
  for (const v of werte) { if (!Number.isFinite(v)) return `${was} nicht endlich`; s += v; }
  return Math.abs(s - 1) <= 1e-9 ? null : `${was}: Summe ${s}`;
}
const gleicheMenge = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
/* Je Arm über die acht Ausrichtungen (Ergebnisse schon zurückgerechnet) */
function armGroessen(res, arm) {
  const arten = res.map(r => r.art);
  if (arten.some(a => a === 'fehler')) return {fehler: res.find(r => r.art === 'fehler').grund};
  const mitWurzel = res.filter(r => r.art === 'wurzel');
  const o = {arm, wurzeln: mitWurzel.length};
  if (!mitWurzel.length) { o.stabil = null; o.keineWurzel = 'alle'; return o; }
  if (mitWurzel.length < 8) { o.stabil = false; o.keineWurzel = 'teil'; return o; }
  const sp = res.map(r => spitze(r.kids));
  o.spitze0 = sp[0];
  o.stabil = sp.every(s => gleicheMenge(s, sp[0]));
  const mengen = res.map(r => r.kids.map(([i]) => i).sort((a, b) => a - b));
  o.kinderGleich = mengen.every(m => gleicheMenge(m, mengen[0]));
  /* Gleichstand der Scores an der Grenze zu Rang 16 (dann entscheidet die Listenposition) */
  o.grenzGleich = res.some(r => r.liste.length > r.kids.length && r.kids.length > 0 && r.liste[r.kids.length - 1][1] === r.liste[r.kids.length][1]);
  /* Startgewicht des ersten Spitzenzugs der Identität über die acht Ausrichtungen */
  const z = sp[0][0], pw = res.map(r => { const k = r.kids.find(([i]) => i === z); return k ? k[1] : 0; });
  o.verhSpitze = Math.min(...pw) > 0 ? Math.max(...pw) / Math.min(...pw) : null;
  if (arm === 'N' || arm === 'N2') {
    const qs = res.map(r => r.q);
    if (qs.some(q => !q)) { o.fehlerQ = 'Netz hat nicht gerechnet'; return o; }
    const legal = qs[0].map(v => v > 0);
    o.tvMax = Math.max(...qs.slice(1).map(q => 0.5 * q.reduce((s, v, i) => s + (legal[i] ? Math.abs(v - qs[0][i]) : 0), 0)));
    const argmax = q => { let b = 0; for (let i = 1; i < 361; i++) if (q[i] > q[b]) b = i; return b; };
    o.qArgmaxStabil = qs.every(q => argmax(q) === argmax(qs[0]));
    const top4 = q => [...q.keys()].sort((a, b) => (q[b] - q[a]) || (a - b)).slice(0, 4).sort((a, b) => a - b);
    o.top4Stabil = qs.every(q => gleicheMenge(top4(q), top4(qs[0])));
  }
  if (arm === 'K') {
    /* Symmetrie der Heuristik: Scores der Kandidatenliste nach Zurückrechnen in allen Ausrichtungen gleich */
    const m0 = new Map(res[0].liste);
    const abw = new Set();
    for (const r of res.slice(1)) {
      if (r.liste.length !== res[0].liste.length) abw.add('Listenlänge');
      for (const [i, s] of r.liste) if (!m0.has(i) || !gleich(m0.get(i), s)) abw.add(i);
    }
    o.heurSymmetrisch = abw.size === 0;
    if (abw.size) o.heurAbweichung = [...abw].slice(0, 10).map(x => typeof x === 'number' ? L.zuGtp(x) : x);
  }
  return o;
}

/* Eine Stellung: acht Ausrichtungen × vier Arme */
function bewerte(E, partie, mc, st0Vorgabe) {
  const key = `${partie.archiv}/${partie.nr}/${mc}`;
  const out = {archiv: partie.archiv, nr: partie.nr, mc, art: null, grund: null, abbildung: null, arme: {}, zweig: null, kern: null};
  const z0 = E.zweig();
  const sts = [];
  for (let g = 0; g < 8; g++) {
    let st;
    try { st = g === 0 && st0Vorgabe ? st0Vorgabe : rekonstruiere(E, partieIn(partie, g), new Set([mc])).get(mc); }
    catch (e) { out.art = 'fehler'; out.grund = `Aufbau g${g}: ${e.message}`; return out; }
    if (st.datenfehler) { out.art = 'fehler'; out.grund = `Aufbau g${g}: ${st.datenfehler}`; return out; }
    sts.push(st);
  }
  for (let g = 1; g < 8; g++) {
    const f = pruefeAbbildung(sts[0], sts[g], g);
    if (f) { out.art = 'fehler'; out.abbildung = `g${g}: ${f}`; out.grund = 'Abbildung: ' + out.abbildung; return out; }
  }
  out.abbildung = 'ok';
  const roh = {};
  for (const arm of Object.keys(ARME)) {
    const res = [];
    for (let g = 0; g < 8; g++) {
      const r = aufruf(E, sts[g], arm, `${key}/${g}`);
      if (r.art === 'wurzel') {
        const gw = pruefeGewichte(r.kids.map(k => k[1]), 'Startgewichte') || (r.q ? pruefeGewichte(r.q, 'Netz-Verteilung') : null);
        if (gw) { out.art = 'fehler'; out.grund = `${arm} g${g}: ${gw}`; return out; }
        r.kids = r.kids.map(([i, P]) => [zurueck(g, i), P]);
        r.liste = r.liste.map(([i, s]) => [zurueck(g, i), s]);
        if (r.q) { const q = new Array(361); for (let i = 0; i < 361; i++) q[i] = r.q[bild(g, i)]; r.q = q; }
      }
      res.push(r);
    }
    roh[arm] = res.map(r => r.art === 'wurzel' ? {k: r.kids, l: r.liste, q: r.q ? sha(JSON.stringify(r.q)) : null} : r);
    const a = armGroessen(res, arm);
    if (a.fehler) { out.art = 'fehler'; out.grund = `${arm}: ${a.fehler}`; return out; }
    out.arme[arm] = a;
  }
  const z1 = E.zweig();
  out.zweig = [z1[0] - z0[0], z1[1] - z0[1]];
  out.kern = sha(JSON.stringify(roh));
  out.art = (out.arme.N.stabil === null && out.arme.K.stabil === null) ? 'keine-wurzel' : 'ok';
  if (out.zweig[0] || out.zweig[1]) out.grund = `unerreichbarer Zweig erreicht: evalEndgame ${out.zweig[0]}, evalTsumego ${out.zweig[1]}`;
  return out;
}

/* ── Auswertung ───────────────────────────────────────────────────────── */
/* Partieebene (§5): D = „nur in A instabil“ − „nur in B instabil“; Partien mit D = 0 außerhalb des Tests, getrennt gezählt */
function partieTest(zeilen, A = 'N', B = 'K') {
  const je = new Map(), alle = new Set();
  for (const z of zeilen) {
    alle.add(z.archiv + '/' + z.nr);
    if (z.art !== 'ok') continue;
    const a = z.arme[A] && z.arme[A].stabil, b = z.arme[B] && z.arme[B].stabil;
    if (a === null || b === null || a === undefined || b === undefined) continue;
    const k = z.archiv + '/' + z.nr;
    je.set(k, (je.get(k) || 0) + ((b && !a) ? 1 : 0) - ((a && !b) ? 1 : 0));
  }
  let pos = 0, neg = 0, nul = 0;
  for (const D of je.values()) { if (D > 0) pos++; else if (D < 0) neg++; else nul++; }
  const t = L.vorzeichenTestExakt(pos, neg);
  const urteil = t.p < 0.05 ? (pos > neg ? `${A} instabiler (Netz macht die Spitze abhängig von der Ausrichtung)` : `${A} stabiler`) : 'kein nachgewiesener Unterschied';
  return {partien: alle.size, mitStellung: je.size, ohneStellung: alle.size - je.size, positiv: pos, negativ: neg, null: nul, p: t.p, urteil,
          ci: t.n > 0 ? L.cpIntervall(pos, t.n) : null};
}
function stellungsebene(zeilen, A = 'N', B = 'K') {
  let nurA = 0, nurB = 0, beide = 0, keine = 0;
  for (const z of zeilen) {
    if (z.art !== 'ok') continue;
    const a = z.arme[A].stabil, b = z.arme[B].stabil;
    if (a === null || b === null) continue;
    if (!a && b) nurA++; else if (a && !b) nurB++; else if (!a && !b) beide++; else keine++;
  }
  const n = nurA + nurB + beide + keine, t = L.vorzeichenTestExakt(nurA, nurB);
  const anteil = k => n ? L.cpIntervall(k, n) : null;
  return {nurAinstabil: nurA, nurBinstabil: nurB, beideInstabil: beide, beideStabil: keine, n, p: t.p,
          instabilA: anteil(nurA + beide), instabilB: anteil(nurB + beide)};
}
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const perz = (a, q) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.ceil(q * s.length) - 1)]; };
const verteilung = a => ({n: a.length, median: median(a), p90: perz(a, 0.9), max: a.length ? Math.max(...a) : null});
const phase = mc => mc < 120 ? '81–120' : mc < 160 ? '121–160' : '161–200';
function auswerte(zeilen) {
  const ok = zeilen.filter(z => z.art === 'ok');
  const ohneFuego = zeilen.filter(z => z.archiv !== 'fuego-siege-D');
  const zaehle = (arr, f) => arr.filter(f).length;
  const nInst = ok.filter(z => z.arme.N.stabil === false);
  const gruppe = f => { const m = {}; for (const z of ok) { const k = f(z); (m[k] = m[k] || []).push(z); } return Object.fromEntries(Object.entries(m).map(([k, g]) => [k, stellungsebene(g)])); };
  return {
    stellungen: zeilen.length, ok: ok.length, keineWurzel: zaehle(zeilen, z => z.art === 'keine-wurzel'), fehler: zaehle(zeilen, z => z.art === 'fehler'),
    keineWurzelTeil: {N: zaehle(ok, z => z.arme.N.keineWurzel === 'teil'), K: zaehle(ok, z => z.arme.K.keineWurzel === 'teil')},
    zweig: zeilen.reduce((s, z) => [s[0] + (z.zweig ? z.zweig[0] : 0), s[1] + (z.zweig ? z.zweig[1] : 0)], [0, 0]),
    primaer: partieTest(zeilen), sensitivitaet: partieTest(ohneFuego),
    stellungsebene: stellungsebene(zeilen),
    robust: {primaer: partieTest(zeilen, 'N2', 'K2'), sensitivitaet: partieTest(ohneFuego, 'N2', 'K2'), stellungsebene: stellungsebene(zeilen, 'N2', 'K2')},
    netz: {tvMax: verteilung(ok.map(z => z.arme.N.tvMax).filter(Number.isFinite)), qArgmaxInstabil: zaehle(ok, z => z.arme.N.qArgmaxStabil === false),
           top4Instabil: zaehle(ok, z => z.arme.N.top4Stabil === false)},
    wurzel: {kinderUngleich: {N: zaehle(ok, z => z.arme.N.kinderGleich === false), K: zaehle(ok, z => z.arme.K.kinderGleich === false)},
             kinderUngleichMitGrenzGleich: {N: zaehle(ok, z => z.arme.N.kinderGleich === false && z.arme.N.grenzGleich), K: zaehle(ok, z => z.arme.K.kinderGleich === false && z.arme.K.grenzGleich)},
             verhSpitze: {N: verteilung(ok.map(z => z.arme.N.verhSpitze).filter(Number.isFinite)), K: verteilung(ok.map(z => z.arme.K.verhSpitze).filter(Number.isFinite))}},
    heuristik: {nichtSymmetrisch: zaehle(ok, z => z.arme.K.heurSymmetrisch === false)},
    zuordnung: {nInstabil: nInst.length, qArgmaxWechselt: zaehle(nInst, z => z.arme.N.qArgmaxStabil === false), kinderWechseln: zaehle(nInst, z => z.arme.N.kinderGleich === false)},
    nachArchiv: gruppe(z => z.archiv), nachPhase: gruppe(z => phase(z.mc))
  };
}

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
const schreibe = (datei, zeile) => fs.appendFileSync(datei, JSON.stringify(zeile) + '\n');
const lesen = datei => fs.existsSync(datei) ? fs.readFileSync(datei, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const rohDateien = verz => fs.readdirSync(verz).filter(x => /^symmetrie-.*\.jsonl$/.test(x)).sort();

function cmdLauf(argv) {
  const o = optionen(argv, ['html', 'commit', 'archiv', 'von', 'bis', 'aus', 'fortsetzen'], ['html', 'commit', 'archiv', 'aus']);
  const htmlSha = pruefeMessstand(o.html, o.commit);
  const E = ladeEngine(o.html);
  const partien = ladeArchiv(o.archiv).sort((a, b) => a.nr - b.nr).slice(+(o.von || 0), o.bis === undefined ? undefined : +o.bis);
  const fertig = new Set(o.fortsetzen ? lesen(o.aus).map(z => `${z.archiv}/${z.nr}/${z.mc}`) : []);
  if (!o.fortsetzen && fs.existsSync(o.aus)) throw new Error(o.aus + ' existiert; --fortsetzen oder andere Datei');
  fs.mkdirSync(path.dirname(path.resolve(o.aus)), {recursive: true});
  let n = 0;
  for (const p of partien) for (const s of p.stellungen) {
    if (fertig.has(`${p.archiv}/${p.nr}/${s.mc}`)) continue;
    schreibe(o.aus, {...bewerte(E, p, s.mc), commit: o.commit, htmlSha}); n++;
  }
  console.log(`${n} Stellungen geschrieben nach ${o.aus}`);
}
function waehleWiederholung(roh) {
  return roh.filter(z => z.art === 'ok').map(z => ({z, h: sha(`wdh/${z.archiv}/${z.nr}/${z.mc}`)})).sort((a, b) => a.h < b.h ? -1 : 1).slice(0, WIEDERHOLUNGEN).map(x => x.z);
}
function cmdWiederhole(argv) {
  const o = optionen(argv, ['html', 'commit', 'roh', 'aus'], ['html', 'commit', 'roh', 'aus']);
  const htmlSha = pruefeMessstand(o.html, o.commit);
  const E = ladeEngine(o.html);
  const roh = rohDateien(o.roh).flatMap(f => lesen(path.join(o.roh, f)));
  const wahl = waehleWiederholung(roh);
  if (fs.existsSync(o.aus)) throw new Error(o.aus + ' existiert');
  const partien = new Map();
  for (const name of new Set(wahl.map(z => z.archiv))) for (const p of ladeArchiv(name)) partien.set(name + '/' + p.nr, p);
  for (const z of wahl) schreibe(o.aus, {...bewerte(E, partien.get(z.archiv + '/' + z.nr), z.mc), commit: o.commit, htmlSha});
  console.log(`${wahl.length} Stellungen wiederholt`);
}
/* Zahlen mit Dezimalkomma; p-Werte unter 0,0001 wissenschaftlich, nie als 0 */
const HOCH = {'-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹'};
function pr(x, d = 3) { return x === null || x === undefined ? '–' : (typeof x === 'number' ? (Number.isInteger(x) ? String(x) : String(+x.toFixed(d)).replace('.', ',')) : String(x)); }
function prP(p) {
  if (p === null || p === undefined || !Number.isFinite(p)) return '–';
  if (p === 0 || p >= 1e-4) return pr(p, 4);
  const [m, e] = p.toExponential(1).split('e');
  return m.replace('.', ',') + ' · 10' + String(+e).split('').map(c => HOCH[c]).join('');
}
const ci = c => c ? `${pr(c.anteil)} [${pr(c.unten)}; ${pr(c.oben)}]` : 'entfällt';
function testZeile(t) {
  return `Partien ${t.partien} (ohne auswertbare Stellung ${t.ohneStellung}); D > 0: ${t.positiv}, D < 0: ${t.negativ}, D = 0 (außerhalb des Tests): ${t.null}. ` +
         `Exakter Vorzeichentest p = ${prP(t.p)}; Anteil D > 0 unter D ≠ 0: ${ci(t.ci)}. Lesart: ${t.urteil}.`;
}
function cmdBericht(argv) {
  const o = optionen(argv, ['html', 'commit', 'roh', 'wiederholung', 'aus'], ['html', 'commit', 'roh', 'wiederholung', 'aus']);
  const htmlSha = pruefeMessstand(o.html, o.commit);
  const erwartet = new Set();
  for (const name of Object.keys(ARCHIVE)) for (const p of ladeArchiv(name)) for (const s of p.stellungen) erwartet.add(`${name}/${p.nr}/${s.mc}`);
  const zeilen = rohDateien(o.roh).flatMap(f => lesen(path.join(o.roh, f)));
  const grund = [], ok = (b, t) => { if (!b) grund.push(t); };
  const keys = zeilen.map(z => `${z.archiv}/${z.nr}/${z.mc}`);
  ok(zeilen.length > 0, 'keine Rohzeilen');
  ok(zeilen.every(z => z.commit === MESSSTAND && z.htmlSha === htmlSha), 'Messstand (Commit oder Prüfsumme) nicht in allen Zeilen gleich ' + MESSSTAND.slice(0, 8));
  ok(keys.every(k => erwartet.has(k)), 'Zeile, die nicht zum Material gehört');
  ok(new Set(keys).size === keys.length, 'doppelte Stellungen');
  const abb = zeilen.filter(z => z.abbildung && z.abbildung !== 'ok');
  ok(abb.length === 0, `${abb.length} Stellungen mit falscher Abbildung`);
  const a = auswerte(zeilen);
  ok(a.zweig[0] === 0 && a.zweig[1] === 0, `unerreichbare Zweige erreicht: evalEndgame ${a.zweig[0]}, evalTsumego ${a.zweig[1]} (erwartet 0)`);
  const anteil = erwartet.size ? (a.ok + a.keineWurzel) / erwartet.size : 0;
  ok(anteil >= MIN_AUSGEWERTET, `nur ${(anteil * 100).toFixed(1)} % der ${erwartet.size} Stellungen ausgewertet (verlangt ≥ ${MIN_AUSGEWERTET * 100} %)`);
  const wdh = lesen(o.wiederholung), byKey = new Map(zeilen.map(z => [`${z.archiv}/${z.nr}/${z.mc}`, z]));
  ok(wdh.length === WIEDERHOLUNGEN, `${wdh.length} Wiederholungen statt ${WIEDERHOLUNGEN}`);
  const abw = wdh.filter(w => { const z = byKey.get(`${w.archiv}/${w.nr}/${w.mc}`); return !z || z.kern !== w.kern; });
  ok(abw.length === 0, `${abw.length} Wiederholungen nicht bitgleich`);
  const gueltig = grund.length === 0, S = a.stellungsebene, R = a.robust;
  const tab = (titel, g) => ['', `| ${titel} | nur N instabil | nur K instabil | beide instabil | beide stabil |`, '|---|---:|---:|---:|---:|',
    ...Object.entries(g).map(([k, s]) => `| ${k} | ${s.nurAinstabil} | ${s.nurBinstabil} | ${s.beideInstabil} | ${s.beideStabil} |`)];
  const md = [
    '# Endspiel-Netz und Brettsymmetrie, Lauf', '',
    `**Gültigkeit: ${gueltig ? 'gültig' : 'UNGÜLTIG, kein Urteil'}**` + (gueltig ? '' : '\n\nGründe:\n' + grund.map(g => '- ' + g).join('\n')), '',
    `Messstand \`${MESSSTAND}\` (index.html SHA-256 \`${htmlSha}\`). Stellungen erwartet ${erwartet.size}, Zeilen ${zeilen.length}, ausgewertet ${a.ok}, keine Wurzel ${a.keineWurzel}, Fehler ${a.fehler}. ` +
      `Keine Wurzel nur in einem Teil der Ausrichtungen: N ${a.keineWurzelTeil.N}, K ${a.keineWurzelTeil.K}. Unerreichbare Zweige erreicht: ${a.zweig[0]} und ${a.zweig[1]} (erwartet 0).`, '',
    '## Primär: Spitze stabil, Partieebene (N gegen K, evalStreuung 0)', '', testZeile(a.primaer), '',
    '**Sensitivitätsanalyse ohne `fuego-siege-D`:** ' + testZeile(a.sensitivitaet), '',
    `Stellungsebene, beschreibend: nur N instabil ${S.nurAinstabil}, nur K instabil ${S.nurBinstabil}, beide instabil ${S.beideInstabil}, beide stabil ${S.beideStabil}; ` +
      `McNemar p = ${prP(S.p)} (ohne Urteil). Anteil Spitze nicht stabil: N ${ci(S.instabilA)}, K ${ci(S.instabilB)}.`,
    ...tab('Archiv', a.nachArchiv), ...tab('Phase (Zug)', a.nachPhase), '',
    '## Sekundär (beschreibend)', '',
    `**Netz direkt (N):** größte Gesamtvariationsdistanz von q gegenüber der Identität: Median ${pr(a.netz.tvMax.median, 4)}, p90 ${pr(a.netz.tvMax.p90, 4)}, Max ${pr(a.netz.tvMax.max, 4)} (n = ${a.netz.tvMax.n}). ` +
      `Netz-Spitzenpunkt nicht in allen Ausrichtungen gleich: ${a.netz.qArgmaxInstabil}; vier beste Netzpunkte nicht gleich: ${a.netz.top4Instabil}.`, '',
    `**Wurzel:** Menge der 16 Kinder nicht gleich: N ${a.wurzel.kinderUngleich.N} (davon mit Gleichstand an Rang 16: ${a.wurzel.kinderUngleichMitGrenzGleich.N}), K ${a.wurzel.kinderUngleich.K} (davon mit Gleichstand: ${a.wurzel.kinderUngleichMitGrenzGleich.K}). ` +
      `Verhältnis größtes/kleinstes Startgewicht des Spitzenzugs der Identität: N Median ${pr(a.wurzel.verhSpitze.N.median)}, p90 ${pr(a.wurzel.verhSpitze.N.p90)}, Max ${pr(a.wurzel.verhSpitze.N.max)}; ` +
      `K Median ${pr(a.wurzel.verhSpitze.K.median)}, p90 ${pr(a.wurzel.verhSpitze.K.p90)}, Max ${pr(a.wurzel.verhSpitze.K.max)}.`, '',
    `**Zuordnung der ${a.zuordnung.nInstabil} instabilen Spitzen in N:** Netz-Spitzenpunkt wechselt ${a.zuordnung.qArgmaxWechselt}; Menge der Kinder wechselt ${a.zuordnung.kinderWechseln}.`, '',
    `**Symmetrie der Heuristik (K):** Scores nicht in allen Ausrichtungen gleich in ${a.heuristik.nichtSymmetrisch} Stellungen.`, '',
    '## Robustheit (N′ gegen K′, evalStreuung 1,00, beschreibend)', '', testZeile(R.primaer), '', 'Ohne `fuego-siege-D`: ' + testZeile(R.sensitivitaet), '',
    `Stellungsebene: nur N′ instabil ${R.stellungsebene.nurAinstabil}, nur K′ instabil ${R.stellungsebene.nurBinstabil}, beide ${R.stellungsebene.beideInstabil}, keine ${R.stellungsebene.beideStabil}.`, '',
    zeilen.some(z => z.art === 'fehler') ? '## Fehler\n\n' + zeilen.filter(z => z.art === 'fehler').slice(0, 200).map(z => `- ${z.archiv} ${z.nr} mc ${z.mc}: ${z.grund}`).join('\n') + '\n' : '',
    'Gemessen ist eine Abhängigkeit von der Ausrichtung, keine Spielstärke (docs/netz-symmetrie-vorabfestlegung.md §1, §8).'
  ].join('\n');
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), md + '\n');
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify({gueltig, gruende: grund, auswertung: a, wiederholungAbweichungen: abw.length}, null, 2) + '\n');
  console.log(md);
  process.exit(gueltig ? 0 : 1);
}

module.exports = {TAB, INV, bild, zurueck, partieIn, pruefeAbbildung, ladeEngine, setzeArm, aufruf, spitze, armGroessen, bewerte, partieTest, stellungsebene,
                  auswerte, waehleWiederholung, prP, ARME, WIEDERHOLUNGEN, ZWEIG};

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2);
  try {
    if (cmd === 'lauf') cmdLauf(rest);
    else if (cmd === 'wiederhole') cmdWiederhole(rest);
    else if (cmd === 'bericht') cmdBericht(rest);
    else { console.error('Aufruf: lauf | wiederhole | bericht (siehe Kopf der Datei)'); process.exit(2); }
  } catch (e) { console.error((e.daten ? 'Datenfehler: ' : '') + e.message); process.exit(e.daten ? 1 : 2); }
}
