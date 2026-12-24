// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Hilfsskript der Tests zu resignVorschau (tests/resign-vorschau.js), keine Suite. Künstliche Stellungen und kurze Partien.

   Als Modul: brett(), stand(), komiFuer(), mitZufall(), partie().
   Als Programm lädt es die index.html aus dem ersten Argument in DIESEM Prozess (ein Stand je Prozess, tests/rahmen.js) und schreibt
   Entscheidungen als JSON auf die Standardausgabe:
     node tests/resign-vorschau-szenarien.js folgen <index.html> [resignVorschau]       kurze Partien je Farbe und Komi, dazu PARAMS_DEFAULT
     node tests/resign-vorschau-szenarien.js strukturell <index.html> <resignVorschau>  Stellungen „alle legalen Züge todgeboren“ */
'use strict';
const N = 361, B = 19, idx = (x, y) => y * B + x;

/* Jede Suche gilt als hoffnungslos (Q ≤ 1), wenige feste Simulationen: Es geht um die Aufgabe, nicht um gute Züge. */
const GRUND = {adaptiveBudgetEnabled: 0, mctsFixedSims: 4, resignQ: -1, resignMinMoves: 0, resignStreak: 5};
const flaeche = komi => ({komi, wertung: 'flaeche', gegnerPasste: false});

/* Schwarz links, Weiß rechts, die Mitte offen. In den oberen Ecken ist je ein Feld abgeteilt (kleiner als OFFEN_GROSS), darin stehen
   verlorene Steine der anderen Farbe: drei schwarze rechts, ein weißer links. So unterscheiden sich der Stand mit Schätzung, der nur
   bewiesene Stand und die Rohfläche; der Test „Grenze“ prüft das. */
function brett() {
  const b = new Uint8Array(N);
  for (let y = 0; y < B; y++) { b[idx(7, y)] = 1; b[idx(11, y)] = 2; }
  for (let x = 0; x < 7; x++) b[idx(x, 5)] = 1;
  for (let x = 12; x < B; x++) b[idx(x, 5)] = 2;
  for (const [x, y] of [[13, 2], [15, 2], [17, 2]]) b[idx(x, y)] = 1;
  b[idx(3, 2)] = 2;
  return b;
}
/* Stand der Zählvorschau aus Sicht der Farbe, unabhängig von aufgabeVorschau */
const stand = (E, b, farbe, komi) => (farbe === 1 ? 1 : -1) * E.zaehlVorschau(b, komi, {modus: 'flaeche'}).mitSchaetzung.stand;
/* Komi, mit dem die Farbe in dieser Stellung nach der Zählvorschau genau `soll` Punkte vorn liegt */
const komiFuer = (E, b, farbe, soll) => { const d = E.zaehlVorschau(b, 0, {modus: 'flaeche'}).mitSchaetzung.stand; return farbe === 1 ? d - soll : d + soll; };

const zufall = seed => { let z = seed >>> 0; return () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* Führt fn mit PARAMS = Standard + params und festem Zufall aus und stellt beides wieder her */
function mitZufall(E, params, seed, fn) {
  const alt = {...E.PARAMS}, echt = Math.random;
  Object.assign(E.PARAMS, E.PARAMS_DEFAULT, GRUND, params); Math.random = zufall(seed); E.neueSuchpartie();
  try { return fn(); } finally { Math.random = echt; for (const k of Object.keys(E.PARAMS)) if (!(k in alt)) delete E.PARAMS[k]; Object.assign(E.PARAMS, alt); E.neueSuchpartie(); }
}
/* Kurze Partie: Die KI spielt `farbe`, die andere Seite nimmt aus acht zufälligen legalen Zügen den besten nach der Zählvorschau. So fällt der
   Stand der KI in manchen Partien erst nach und nach, und eine Aufgabe kommt später als bei der ersten fälligen Suche. Der Gegner hat einen
   eigenen Zufallsstrom, damit sein Zug nicht davon abhängt, wie die KI entscheidet; die Partien sind bis zur Aufgabe gleich. mc zählt Halbzüge
   ab 100.
   Rückgabe: je KI-Entscheidung {mc, typ, zug, info, brett} mit der Stellung vor dem Zug. */
function partie(E, {farbe, extra, params, seed, zuege}) {
  return mitZufall(E, params, seed, () => {
    const b = brett(), hist = new E.Stellungsgeschichte(), caps = {1: 0, 2: 0}, gegner = zufall(seed + 1000), aus = [];
    hist.add(E.computeZobrist(b), b);
    let ko = null, letzter = -1;
    const setze = (i, f) => { b[i] = f; const n = E.removeDeadGroups(b, 3 - f, i); caps[f] += n;
      ko = E.koNachZug(b, i, n); hist.add(E.computeZobrist(b), b); letzter = i; };
    const gegnerzug = f => {
      const l = E.getLegalMoves(b, f, hist, ko).map(m => m.idx).filter(i => !E.fuelltEigenesAuge(b, i, f));
      let bester = -1, wert = -Infinity;
      for (let v = 0; v < 8 && l.length; v++) {
        const i = l.splice(Math.floor(gegner() * l.length), 1)[0], c = Uint8Array.from(b);
        c[i] = f; E.removeDeadGroups(c, 3 - f, i);
        const w = stand(E, c, f, 0); if (w > wert) { wert = w; bester = i; }
      }
      return bester;
    };
    for (let k = 0; k < zuege; k++) {
      const f = 1 + k % 2;
      if (f !== farbe) { const i = gegnerzug(f); if (i >= 0) setze(i, f); else ko = null; continue; }
      const r = E.getAIMove(b, f, hist, {...caps}, 100 + k, 'hard', 1, ko, letzter, extra);
      aus.push({mc: 100 + k, typ: r.type, zug: r.type === 'stone' ? idx(r.x, r.y) : null, info: r.info || null, brett: Uint8Array.from(b)});
      if (r.type === 'resign') break;
      if (r.type === 'stone') setze(idx(r.x, r.y), f); else ko = null;
    }
    return aus;
  });
}
module.exports = {GRUND, flaeche, brett, stand, komiFuer, mitZufall, partie, idx};

/* ── Programm ─────────────────────────────────────────────────────────── */
/* Aufgaben zählen erst ab Zug 106: Jede Partie hat damit mehr als fünf Suchen, auch wenn die KI bei der ersten fälligen Aufgabe endet. */
function folgen(E, schalter) {
  const aus = [], params = {resignMinMoves: 106};
  if (schalter !== null) params.resignVorschau = schalter;
  for (const farbe of [1, 2]) for (const komi of [null, 7.5, farbe === 1 ? -7.5 : 0.5]) for (const seed of [1, 2])
    aus.push({farbe, komi, seed, zuege: partie(E, {farbe, extra: komi === null ? undefined : flaeche(komi), params, seed, zuege: 24}).map(({mc, typ, zug, info}) => ({mc, typ, zug, info}))});
  return aus;
}
/* „Alle legalen Züge todgeboren“ über vier Aufrufe je Stellung und Komi (resignAllDeadStreak 3). Die Zählvorschau meldet hier immer Führung für
   beide Farben: An dieser Stelle darf sie niemand fragen; die gezählten Aufrufe kommen mit heraus. */
function strukturell(E, schalter) {
  const R = require('./resign-komi-stellungen');
  let farbe = 0, rufe = 0;
  globalThis.zaehlVorschau = () => { rufe++; const s = {stand: farbe === 1 ? 50 : -50}; return {mitSchaetzung: s, nurBewiesen: s}; };
  const aus = [];
  for (const st of R.stellungen(E)) for (const komi of [null, 0, 4.5, 7.5]) mitZufall(E, {resignVorschau: schalter}, 1, () => {
    farbe = st.farbe;
    for (let i = 0; i < 4; i++) {
      const r = E.getAIMove(st.board, st.farbe, new Set(), {1: 0, 2: 0}, 100, 'hard', 1, null, -1, komi === null ? undefined : flaeche(komi));
      aus.push({stellung: st.name, komi, typ: r.type, info: r.info || null});
    }
  });
  return {rufe, entscheidungen: aus};
}
if (require.main === module) {
  const [art, html, wert] = process.argv.slice(2), schalter = wert === undefined ? null : Number(wert);
  const E = require('./rahmen').ladeKI({htmlPfad: html, mitNetz: false});
  console.log(JSON.stringify(art === 'strukturell' ? strukturell(E, schalter) : {paramsDefault: {...E.PARAMS_DEFAULT}, folgen: folgen(E, schalter)}));
}
