// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Regressionstest zum NaN-Bug in mctsPUCT (PR #49).

   Der Fehler: ein divergiertes Policy-Netz lieferte nicht-finite Priors,
   ein einzelnes NaN vergiftete über die Softmax in _mctsKids die Priors
   ALLER Kinder eines Knotens, und weil `NaN > -Infinity` false ist, blieb
   die PUCT-Auswahl auf `best === null` stehen — TypeError auf best.idx,
   im Worker wie im synchronen Fallback, also bei jedem KI-Zug.

   Geprüft wird beides: dass kein NaN mehr in den Baum gelangt (Ebene 1)
   und dass gar keins mehr entsteht (Ebene 2).

   Aufruf:  node tests/nan-guards.js [pfad/zur/index.html] */
'use strict';
const {ladeKI, test, pruefe, pruefeGleich, pruefeNah, pruefeFinit, laufeTests}
  = require('./rahmen');

const KI = ladeKI({htmlPfad: process.argv[2] || undefined});
const {mctsKids, mctsPUCT, PARAMS, BOARD_SIZE, netz} = KI;

const summe = a => a.reduce((x, y) => x + y, 0);
function liste(scores) {
  return scores.map((s, r) => ({m: {idx: r, x: r % 19, y: (r / 19) | 0}, score: s}));
}

/* ══ Ebene 1: kein NaN gelangt in den Baum ══════════════════════════ */

test('_mctsKids: ein NaN unter finiten Scores vergiftet die anderen nicht', () => {
  PARAMS.mctsPriorSharp = 3;
  const scores = [100, 93, 86, NaN, 72, 65, 58, 51];
  const kids = mctsKids(liste(scores), 8);
  const P = kids.map(k => k.P);
  pruefeFinit(P, 'alle Priors finit');
  pruefeNah(summe(P), 1, 1e-9, 'Priors summieren zu 1');
  /* Der NaN-Kandidat wird auf den kleinsten finiten Score gezogen: er bleibt
     wählbar, bestimmt aber nichts. Der letzte Eintrag HAT diesen Score. */
  pruefeNah(P[3], P[7], 1e-12, 'NaN-Kandidat bekommt den Prior des schlechtesten finiten');
  pruefe(P[0] > P[3], 'der beste Kandidat führt weiterhin');
});

test('_mctsKids: auch Infinity und -Infinity werden abgefangen', () => {
  PARAMS.mctsPriorSharp = 3;
  const kids = mctsKids(liste([50, Infinity, 30, -Infinity, 10]), 5);
  const P = kids.map(k => k.P);
  pruefeFinit(P, 'alle Priors finit');
  pruefeNah(summe(P), 1, 1e-9, 'Priors summieren zu 1');
});

test('_mctsKids: sind ALLE Scores NaN, greift der Rang-Prior', () => {
  PARAMS.mctsPriorSharp = 3;
  const n = 6;
  const kids = mctsKids(liste(new Array(n).fill(NaN)), n);
  const P = kids.map(k => k.P);
  pruefeFinit(P, 'alle Priors finit');
  pruefeNah(summe(P), 1, 1e-9, 'Priors summieren zu 1');
  const sum = n * (n + 1) / 2;
  for (let r = 0; r < n; r++)
    pruefeNah(P[r], (n - r) / sum, 1e-12, `Rang-Prior an Stelle ${r}`);
});

test('_mctsKids: der Rang-Zweig (sharp = 0) blieb unverändert', () => {
  PARAMS.mctsPriorSharp = 0;
  const n = 7;
  const kids = mctsKids(liste([70, 60, 50, 40, 30, 20, 10]), n);
  const sum = n * (n + 1) / 2;
  for (let r = 0; r < n; r++)
    pruefeNah(kids[r].P, (n - r) / sum, 1e-12, `Rang-Prior an Stelle ${r}`);
  PARAMS.mctsPriorSharp = 3;
});

test('_mctsKids: gleiche Scores entarten die Softmax nicht', () => {
  PARAMS.mctsPriorSharp = 3;
  const kids = mctsKids(liste([42, 42, 42, 42]), 4);
  const P = kids.map(k => k.P);
  pruefeFinit(P, 'alle Priors finit');
  pruefeNah(summe(P), 1, 1e-9, 'Priors summieren zu 1');
});

test('mctsPUCT: eine Wurzelliste aus lauter NaN liefert einen Zug statt eines Crashs', () => {
  /* Genau der gemeldete Fall. Vor dem Fix:
     TypeError: Cannot read properties of null (reading 'idx') */
  PARAMS.useMCTS = 1;
  PARAMS.aiTimeBudget = 150;
  const brett = new Uint8Array(BOARD_SIZE);
  brett[180] = 1; brett[181] = 2;
  const legal = KI.getLegalMoves(brett, 1, new Set(), null).slice(0, 12);
  const wurzel = legal.map(m => ({m, score: NaN}));

  const r = mctsPUCT(brett, 1, {1: 0, 2: 0}, wurzel, null);
  pruefe(r !== null, 'mctsPUCT liefert ein Ergebnis');
  pruefe(r.m && Number.isInteger(r.m.idx), 'das Ergebnis nennt einen Zug');
  pruefe(brett[r.m.idx] === 0, 'der Zug liegt auf einem freien Punkt');
  pruefe(r.sims > 0, 'es wurde wirklich gesucht');
});

/* ══ Ebene 2: es entsteht gar kein NaN mehr ═════════════════════════ */

test('forward(): divergierte Gewichte legen das Netz still statt NaN zu liefern', () => {
  netz.W1.fill(1e20); netz.W2.fill(1e20);
  netz.gamesPlayed = 12; netz._healthy = true;
  PARAMS.netMaxBlend = 0.09;

  const brett = new Uint8Array(361);
  const stille = console.error; console.error = () => {};   /* die Diagnose ist beabsichtigt */
  const r = netz.forward(netz.boardToInput(brett, 1, null, null));
  console.error = stille;

  pruefeFinit(r.probs, 'Wahrscheinlichkeiten finit');
  pruefeGleich(r.hidden, null, 'hidden ist null (Stichprobe untrainierbar)');
  pruefeGleich(netz._healthy, false, 'das Netz meldet sich als krank');
  pruefeGleich(netz.blendWeight, 0, 'blendWeight fällt auf 0 — das Netz steuert nicht mehr');
});

test('save(): nicht-finite Gewichte werden nicht persistiert', () => {
  netz.reset();
  netz.ablage = KI.ablage;
  KI.ablage.delete('go_pnet');
  netz.W1[0] = NaN;
  const stille = console.error; console.error = () => {};
  const ok = netz.save();
  console.error = stille;
  pruefeGleich(ok, false, 'save() lehnt ab');
  pruefeGleich(KI.ablage.get('go_pnet'), undefined, 'nichts in localStorage geschrieben');
});

test('load(): ein vergifteter localStorage-Stand wird verworfen (Selbstheilung)', () => {
  netz.reset();                       /* schreibt einen gültigen Stand */
  const gut = KI.ablage.get('go_pnet');
  pruefe(typeof gut === 'string' && gut.length > 0, 'gültiger Stand liegt vor');

  /* Denselben Stand mit NaN-Gewichten nachbauen */
  const d = JSON.parse(gut);
  const kaputt = new Float32Array(netz.HID * netz.IN).fill(NaN);
  const enc = a => {
    const u = new Uint8Array(a.buffer); let s = '';
    for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return Buffer.from(s, 'binary').toString('base64');
  };
  d.W1 = enc(kaputt); d.games = 12; d.wins = 6;
  KI.ablage.set('go_pnet', JSON.stringify(d));

  const stille = console.warn; console.warn = () => {};
  const geladen = netz.load();
  console.warn = stille;
  pruefeGleich(geladen, false, 'load() verwirft den Stand');
});

test('_backward(): kaputte Stichproben werden übersprungen, nicht eingerechnet', () => {
  netz.reset();
  const inp    = netz.boardToInput(new Uint8Array(361), 1, null, null);
  const hidden = new Float32Array(netz.HID).fill(0.5);
  const probs  = new Float32Array(netz.OUT).fill(1 / netz.OUT);

  pruefeGleich(netz._backward(inp, null,   probs, 5,  1), false, 'hidden = null → übersprungen');
  pruefeGleich(netz._backward(inp, hidden, probs, 5, NaN), false, 'Reward NaN → übersprungen');
  const kaputt = new Float32Array(netz.OUT).fill(1 / netz.OUT); kaputt[7] = NaN;
  pruefeGleich(netz._backward(inp, hidden, kaputt, 5, 1), false, 'probs mit NaN → übersprungen');
  const kaputtH = new Float32Array(netz.HID).fill(0.5); kaputtH[3] = Infinity;
  pruefeGleich(netz._backward(inp, kaputtH, probs, 5, 1), false, 'hidden mit Infinity → übersprungen');
  pruefeGleich(netz._backward(inp, hidden, probs, 5, 1),  true,  'gesunde Stichprobe wird gelernt');
  pruefeFinit(netz.W2, 'W2 nach dem Schritt finit');
});

test('trainGame(): ein divergierter Stand wird zurückgerollt statt gespeichert', () => {
  netz.reset();                       /* gültiger Stand liegt in localStorage */
  const vorher = KI.ablage.get('go_pnet');
  netz.gamesPlayed = 5; netz.wins = 3;

  const inp    = netz.boardToInput(new Uint8Array(361), 1, null, null);
  const hidden = new Float32Array(netz.HID).fill(0.5);
  const probs  = new Float32Array(netz.OUT).fill(1 / netz.OUT);
  netz._gameBuffer = [{inp, probs, hidden, moveIdx: 5}];
  netz.W1[0] = NaN;                   /* Divergenz simulieren */

  const sE = console.error, sW = console.warn, sL = console.log;
  console.error = console.warn = console.log = () => {};
  netz.trainGame(1);
  console.error = sE; console.warn = sW; console.log = sL;

  pruefeFinit(netz.W1, 'W1 nach dem Rollback finit');
  pruefeGleich(KI.ablage.get('go_pnet'), vorher, 'localStorage blieb auf dem letzten gültigen Stand');
  pruefeGleich(netz._gameBuffer.length, 0, 'der Buffer wurde geleert');
});

/* ══ NET-1: gesperrtes localStorage bricht den Aufrufer nicht ab ════
   docs/korrektur-net1-vorabfestlegung.md. reset() begann mit einem
   ungeschuetzten localStorage.removeItem; weil das die erste Anweisung ist,
   passierte bei gesperrtem Storage NICHTS danach — keine neuen Gewichte,
   keine Zaehler auf 0 — und der Wurf brach den Aufrufer ab. trainGame ruft
   reset() im Divergenzpfad, und das steckt mitten im Spielende. */
function mitGesperrtemRemoveItem(fn) {
  const echt = globalThis.localStorage.removeItem;
  globalThis.localStorage.removeItem = () => { throw new Error('gesperrt'); };
  const sE = console.error, sW = console.warn, sL = console.log;
  console.error = console.warn = console.log = () => {};
  try { return fn(); }
  finally {
    globalThis.localStorage.removeItem = echt;
    console.error = sE; console.warn = sW; console.log = sL;
  }
}

test('T-N1: reset() bei gesperrtem localStorage wirft nicht und setzt trotzdem zurück', () => {
  netz.reset();
  netz.gamesPlayed = 17; netz.wins = 9; netz._trained = true; netz.W1[0] = NaN;

  let wurf = null;
  mitGesperrtemRemoveItem(() => { try { netz.reset(); } catch (e) { wurf = e; } });

  pruefeGleich(wurf, null, 'reset() wirft nicht');
  pruefeFinit(netz.W1, 'W1 nach dem Reset finit');
  pruefeGleich(netz.gamesPlayed, 0, 'gamesPlayed zurückgesetzt');
  pruefeGleich(netz.wins, 0, 'wins zurückgesetzt');
  pruefeGleich(netz._trained, true, '_trained bleibt erhalten (B-1: es gehört zur Partie, nicht zum Netz)');
  pruefeGleich(netz._healthy, true, 'das Netz gilt wieder als gesund');
});

test('T-N2: Divergenzpfad bei gesperrtem localStorage wirft nicht', () => {
  netz.reset();
  KI.ablage.delete('go_pnet');          /* ohne gespeicherten Stand nimmt trainGame den reset()-Zweig */
  netz.gamesPlayed = 5; netz.wins = 3; netz._divergences = 0;

  const inp    = netz.boardToInput(new Uint8Array(361), 1, null, null);
  const hidden = new Float32Array(netz.HID).fill(0.5);
  const probs  = new Float32Array(netz.OUT).fill(1 / netz.OUT);
  netz._gameBuffer = [{inp, probs, hidden, moveIdx: 5}];
  netz.W1[0] = NaN;                     /* Divergenz erzwingen */

  let wurf = null;
  mitGesperrtemRemoveItem(() => { try { netz.trainGame(1); } catch (e) { wurf = e; } });

  pruefeGleich(wurf, null, 'trainGame() wirft nicht');
  pruefeFinit(netz.W1, 'W1 nach dem Rollback finit');
  pruefeGleich(netz._gameBuffer.length, 0, 'der Buffer wurde geleert');
  pruefeGleich(netz.gamesPlayed, 0, 'der Reset hat gegriffen');
});

test('T-N5: ohne Sperre setzt reset() wie bisher zurück (Kontrolle)', () => {
  netz.reset();
  netz.gamesPlayed = 7; netz.wins = 4; netz.W1[0] = NaN;
  KI.ablage.set('go_pnet', 'alter Stand');

  const sL = console.log; console.log = () => {};
  netz.reset();
  console.log = sL;

  pruefeFinit(netz.W1, 'W1 finit');
  pruefeGleich(netz.gamesPlayed, 0, 'gamesPlayed zurückgesetzt');
  pruefe(KI.ablage.get('go_pnet') !== 'alter Stand', 'der alte Eintrag ist weg (save() schreibt den neuen)');
});

/* ══ NET-1, Folgeprüfung: vollständig blockierter Storage ═══════════
   docs/korrektur-net1-vorabfestlegung.md §10. T-N1 und T-N2 oben sperren nur
   removeItem, die Browser-Tests T-N3/T-N4 lassen getItem null liefern. Ein
   Browser mit blockierten Site-Daten wirft dagegen bei getItem, setItem UND
   removeItem. Zwei Dinge sind dort anders:

   1. Der Fix trägt trotzdem, weil save() und load() schon vorher abgesichert
      waren — das zeigt T-N6, und nichts im Repo zeigte es bisher.
   2. Der Rollback-Zweig in trainGame ist strukturell unerreichbar: load() kann
      nie gelingen, also greift immer reset(), und weil reset() _divergences auf
      0 setzt, wird die Dreier-Schwelle nie erreicht. Jede Divergenz ist ein
      Vollreset auf Zufallsgewichte (T-N7). */
function still(fn) {
  const sE = console.error, sW = console.warn, sL = console.log;
  console.error = console.warn = console.log = () => {};
  try { return fn(); }
  finally { console.error = sE; console.warn = sW; console.log = sL; }
}

function mitBlockiertemStorage(fn) {
  const ls = globalThis.localStorage;
  const echt = {getItem: ls.getItem, setItem: ls.setItem, removeItem: ls.removeItem};
  const wirf = () => { const e = new Error('storage blocked'); e.name = 'SecurityError'; throw e; };
  ls.getItem = wirf; ls.setItem = wirf; ls.removeItem = wirf;
  try { return still(fn); }
  finally { ls.getItem = echt.getItem; ls.setItem = echt.setItem; ls.removeItem = echt.removeItem; }
}

/* Eine Divergenz erzwingen und melden, welcher Zweig gegriffen hat:
   _divergences bleibt 1, wenn der Rollback griff — reset() setzt es auf 0. */
function divergenzLauf(blockiert) {
  netz.reset();
  netz.gamesPlayed = 5; netz.wins = 3;
  netz.save();                          /* ein gültiger Stand liegt in der Ablage */
  netz._divergences = 0;
  const inp    = netz.boardToInput(new Uint8Array(361), 1, null, null);
  const hidden = new Float32Array(netz.HID).fill(0.5);
  const probs  = new Float32Array(netz.OUT).fill(1 / netz.OUT);
  netz._gameBuffer = [{inp, probs, hidden, moveIdx: 5}];
  netz.W1[0] = NaN;                     /* Divergenz erzwingen */
  let wurf = null;
  const lauf = () => { try { netz.trainGame(1); } catch (e) { wurf = e; } };
  if (blockiert) mitBlockiertemStorage(lauf); else still(lauf);
  return {wurf, divergenzen: netz._divergences, spiele: netz.gamesPlayed};
}

test('T-N6: vollständig blockierter Storage — reset() wirft nicht, load() liefert nichts', () => {
  netz.reset();
  netz.gamesPlayed = 17; netz.wins = 9; netz._trained = true; netz.W1[0] = NaN;

  let wurf = null;
  mitBlockiertemStorage(() => { try { netz.reset(); } catch (e) { wurf = e; } });

  pruefeGleich(wurf, null, 'reset() wirft nicht (save() und load() waren schon abgesichert)');
  pruefeFinit(netz.W1, 'W1 nach dem Reset finit');
  pruefeGleich(netz.gamesPlayed, 0, 'gamesPlayed zurückgesetzt');
  pruefeGleich(netz.wins, 0, 'wins zurückgesetzt');
  pruefeGleich(netz._healthy, true, 'das Netz gilt wieder als gesund');

  /* Berichtigt §3: bei blockierten Site-Daten kommt KEIN alter Stand zurück. */
  netz.reset(); netz.gamesPlayed = 11; netz.save();
  let geladen = null;
  mitBlockiertemStorage(() => { geladen = netz.load(); });
  pruefeGleich(geladen, false, 'load() gibt false — kein alter Stand kommt zurück');
});

test('T-N7: blockierter Storage — jede Divergenz ist ein Vollreset, der Rollback ist unerreichbar', () => {
  const frei = divergenzLauf(false);
  pruefeGleich(frei.wurf, null, 'Kontrolle bei freiem Storage: trainGame wirft nicht');
  pruefeGleich(frei.divergenzen, 1, 'Kontrolle: _divergences zählt auf 1 — der Rollback-Zweig griff');
  pruefeGleich(frei.spiele, 5, 'Kontrolle: die 5 Spiele bleiben erhalten');
  pruefeFinit(netz.W1, 'Kontrolle: W1 finit');

  for (let i = 1; i <= 3; i++) {
    const e = divergenzLauf(true);
    pruefeGleich(e.wurf, null, `Lauf ${i}: trainGame wirft nicht`);
    pruefeGleich(e.divergenzen, 0, `Lauf ${i}: _divergences steht wieder auf 0 — der reset()-Zweig griff`);
    pruefeGleich(e.spiele, 0, `Lauf ${i}: die 5 Spiele sind weg`);
    pruefeFinit(netz.W1, `Lauf ${i}: W1 finit`);
  }
});

/* ══ Korrektur B-1 (docs/korrektur-b1-vorabfestlegung.md §4) ══════════
   reset() lässt _trained unverändert. Vorher setzte der Divergenzpfad von
   trainGame über reset() _trained auf false, schon bei der ersten Divergenz
   ohne gespeicherten Stand, sonst bei der dritten in Folge. */
function b1Divergenz() {
  const inp = netz.boardToInput(new Uint8Array(361), 1, null, null);
  netz._gameBuffer = [{inp, probs: new Float32Array(netz.OUT).fill(1 / netz.OUT),
    hidden: new Float32Array(netz.HID).fill(0.5), moveIdx: 5}];
  netz.W1[0] = NaN;                     /* Divergenz erzwingen wie in T-N2 */
  netz._trained = true;                 /* wie nach showFinalScore */
  still(() => netz.trainGame(1));
}

test('T-B1-1: erste Divergenz ohne gespeicherten Stand — Netz zurückgesetzt, _trained bleibt', () => {
  still(() => netz.reset());
  KI.ablage.delete('go_pnet'); netz.gamesPlayed = 5; netz._divergences = 0;
  b1Divergenz();
  pruefeGleich(netz.gamesPlayed, 0, 'der reset()-Zweig hat gegriffen');
  pruefeFinit(netz.W1, 'W1 finit');
  pruefeGleich(netz._trained, true, '_trained bleibt true');
  pruefeGleich(netz._gameBuffer.length, 0, 'Puffer leer');
});

test('T-B1-2: mit gespeichertem Stand drei Divergenzen in Folge — _trained bleibt nach jeder', () => {
  still(() => netz.reset());
  netz.gamesPlayed = 4; still(() => netz.save()); netz._divergences = 0;
  const r = [];
  for (let i = 0; i < 3; i++) { b1Divergenz(); r.push({trained: netz._trained, spiele: netz.gamesPlayed}); }
  pruefeGleich(JSON.stringify(r.map(x => x.spiele)), JSON.stringify([4, 4, 0]), 'zweimal Rollback, beim dritten Mal reset()');
  pruefeGleich(JSON.stringify(r.map(x => x.trained)), JSON.stringify([true, true, true]), '_trained bleibt jedes Mal true');
});

test('T-B1-3: reset() direkt (wie der Dashboard-Knopf) lässt _trained unverändert', () => {
  for (const w of [true, false]) {
    netz._trained = w;
    still(() => netz.reset());
    pruefeGleich(netz._trained, w, `_trained ${w} bleibt ${w}`);
  }
  pruefeGleich(netz.gamesPlayed, 0, 'das Netz selbst ist zurückgesetzt');
});

laufeTests('NaN-Schutz in MCTS/PUCT und Policy-Netz')
  .then(ok => process.exit(ok ? 0 : 1));
