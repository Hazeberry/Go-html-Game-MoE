// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Passverhalten der unveränderten Engine. Keine Änderung der Passregel.
   Aufruf: node auswertung/mcts-mechanismus/pass.js --aus ORDNER */
'use strict';
const fs = require('fs');
const path = require('path');
const S = require('../mcts-skalierung/lauf.js');
const L = require('./lauf.js');

const WURZEL = path.join(__dirname, '..', '..');
const HAND = [
  'tests/stellungen/hand-364.sgf',
  'tests/stellungen/hand-392.sgf',
  'tests/stellungen/hand-427.sgf',
  'tests/stellungen/hand-455.sgf',
  'tests/stellungen/hand-478.sgf',
  'docs/daten/endspiel-abraeumen/mensch-412zuege.sgf',
  'docs/daten/endspiel-abraeumen/mensch-427zuege.sgf'
];

function sgfZuege(text) {
  const zuege = [];
  const re = /;([BW])\[([a-s]{0,2})\]/g;
  let m;
  while ((m = re.exec(text))) {
    const farbe = m[1] === 'B' ? 1 : 2;
    if (!m[2]) { zuege.push({farbe, idx: -1, gtp: 'PASS'}); continue; }
    const x = m[2].charCodeAt(0) - 97;
    const y = m[2].charCodeAt(1) - 97;
    zuege.push({farbe, idx: y * 19 + x, gtp: S.zuGtp(y * 19 + x)});
  }
  return zuege;
}

function rekonstruiere(E, zuege, bis) {
  const board = new Uint8Array(E.BOARD_SIZE);
  const caps = {1: 0, 2: 0};
  const hist = new Set([E.computeZobrist(board)]);
  let ko = null, last = -1;
  for (let i = 0; i < bis; i++) {
    const z = zuege[i];
    if (z.idx < 0) { ko = null; continue; }
    const legal = E.getLegalMoves(board, z.farbe, hist, ko);
    if (!legal.some(m => m.idx === z.idx)) throw new Error('Zug illegal bei Halbzug ' + (i + 1));
    board[z.idx] = z.farbe;
    const geschlagen = E.removeDeadGroups(board, 3 - z.farbe, z.idx);
    caps[z.farbe] += geschlagen;
    ko = E.koNachZug(board, z.idx, geschlagen);
    hist.add(E.computeZobrist(board));
    last = z.idx;
  }
  const farbe = zuege[bis] ? zuege[bis].farbe : (1 + (bis % 2));
  return {board, caps, hist, ko, last, farbe, mc: bis, zuegeBisher: zuege.slice(0, bis).map(z => z.gtp)};
}

function nachZug(E, st, idx) {
  const b = st.board.slice();
  b[idx] = st.farbe;
  const geschlagen = E.removeDeadGroups(b, 3 - st.farbe, idx);
  const caps = {1: st.caps[1], 2: st.caps[2]};
  caps[st.farbe] += geschlagen;
  return {geschlagen, wert: E.evaluateBoard(b, st.farbe, caps)};
}

function eigeneNachbarn(board, idx, farbe) {
  const x = idx % 19, y = Math.floor(idx / 19);
  const nachbarn = [];
  if (x > 0) nachbarn.push(idx - 1);
  if (x < 18) nachbarn.push(idx + 1);
  if (y > 0) nachbarn.push(idx - 19);
  if (y < 18) nachbarn.push(idx + 19);
  return nachbarn.length > 0 && nachbarn.every(n => board[n] === farbe);
}

function pruefe(E, st, name) {
  Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {mctsFixedSims: 500, adaptiveBudgetEnabled: 0, resignEnabled: 0});
  E.neueSuchpartie();
  Math.random = (() => { let s = 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
  globalThis.__MCTS = {};
  globalThis.__PASS = {};
  globalThis.__MECH = {roh: [], rolloutN: 0, rolloutSumme: 0, rolloutMax: 0, rolloutKurz: 0, rolloutAbbruch: {}, schnappschuesse: [], schnappBei: new Set(), schnapp: false, wahl: null};
  const extra = {
    gegnerPasste: st.zuegeBisher.length > 0 && String(st.zuegeBisher[st.zuegeBisher.length - 1]).toUpperCase() === 'PASS',
    wertung: 'area', komi: 7.5,
    zugKontext: {
      gegnerzug: st.zuegeBisher.length ? (String(st.zuegeBisher[st.zuegeBisher.length - 1]).toUpperCase() === 'PASS' ? -1 : S.vonGtp(st.zuegeBisher[st.zuegeBisher.length - 1])) : -1,
      eigenerVorzug: st.zuegeBisher.length > 1 ? (String(st.zuegeBisher[st.zuegeBisher.length - 2]).toUpperCase() === 'PASS' ? -1 : S.vonGtp(st.zuegeBisher[st.zuegeBisher.length - 2])) : -1
    }
  };
  const vorher = E.evaluateBoard(st.board, st.farbe, st.caps);
  const area = E.zaehlVorschau(st.board, 7.5, {modus: 'flaeche', gefangen: st.caps});
  const territory = E.zaehlVorschau(st.board, 7.5, {modus: 'territory', gefangen: st.caps});
  const r = E.getAIMove(st.board, st.farbe, st.hist, {...st.caps}, st.mc, 'hard', 1, st.ko, st.last, extra);
  const pass = globalThis.__PASS || {};
  const spur = globalThis.__MCTS || {};
  const idx = r && r.type === 'stone' ? r.y * 19 + r.x : -1;
  const folge = idx >= 0 ? nachZug(E, st, idx) : null;
  const kinder = (spur.start || []).map(([i]) => i);
  return {
    name, farbe: st.farbe, mc: st.mc, lastMove: st.last, extra,
    typ: r && r.type, zug: idx >= 0 ? S.zuGtp(idx) : (r && r.type), info: r && r.info || null,
    pass,
    passAlsWurzelkind: kinder.some(i => i < 0),
    wurzelKinder: kinder.length,
    evaluateBoardVorher: vorher,
    evaluateBoardNachZug: folge ? folge.wert : null,
    punktgewinn: folge ? folge.wert - vorher : null,
    geschlagen: folge ? folge.geschlagen : null,
    eigeneNachbarn: idx >= 0 ? eigeneNachbarn(st.board, idx, st.farbe) : null,
    areaStand: area.mitSchaetzung.stand,
    territoryStand: territory.mitSchaetzung.stand,
    areaTerritoryDifferenz: area.mitSchaetzung.stand - territory.mitSchaetzung.stand
  };
}

function handFaelle(E) {
  const faelle = [];
  const fehlend = [];
  for (const rel of HAND) {
    const text = fs.readFileSync(path.join(WURZEL, rel), 'utf8');
    const zuege = sgfZuege(text);
    const kiWeiss = /PW\[KI/.test(text);
    let gefunden = null;
    for (let i = 1; i < zuege.length; i++) {
      if (zuege[i - 1].idx >= 0) continue;
      const amZug = zuege[i].farbe;
      if (kiWeiss && amZug !== 2) continue;
      if (!kiWeiss && amZug !== 1) continue;
      try {
        const st = rekonstruiere(E, zuege, i);
        gefunden = {rel, halbzug: i + 1, st};
        break;
      } catch (e) {
        fehlend.push({datei: rel, halbzug: i + 1, grund: e.message});
      }
    }
    if (gefunden) faelle.push(gefunden);
    else fehlend.push({datei: rel, grund: 'kein rekonstruierbarer KI-Zug unmittelbar nach einem Pass'});
  }
  return {faelle, fehlend};
}

function lauf(aus) {
  const E = L.ladeKI(true);
  const zeilen = [];
  for (const plan of [S.STELLUNGEN[5], S.STELLUNGEN[9]]) {
    const st = S.stellung(E, plan);
    zeilen.push(pruefe(E, st, st.id));
  }
  const hand = handFaelle(E);
  for (const f of hand.faelle) zeilen.push(pruefe(E, f.st, f.rel + '#' + f.halbzug));
  const bericht = {
    hinweis: 'Passregel unverändert. Die Partien mit 398 und 422 Zügen liegen in diesem Bestand nicht als reproduzierbare Partiedatei vor. Eine Gerätezuordnung wird nicht ergänzt.',
    fehlend: hand.fehlend,
    faelle: zeilen
  };
  fs.mkdirSync(aus, {recursive: true});
  fs.writeFileSync(path.join(aus, 'pass.json'), JSON.stringify(bericht, null, 2) + '\n');
  return bericht;
}

module.exports = {lauf, sgfZuege};

if (require.main === module) {
  const i = process.argv.indexOf('--aus');
  const aus = i >= 0 ? process.argv[i + 1] : null;
  if (!aus) { console.error('Aufruf: node auswertung/mcts-mechanismus/pass.js --aus ORDNER'); process.exit(2); }
  const b = lauf(aus);
  console.log(JSON.stringify({faelle: b.faelle.length, fehlend: b.fehlend.length}));
}
