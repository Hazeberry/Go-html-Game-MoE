// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Befund aus PR #489: Weiß gibt nach Halbzug 2141 auf, obwohl es mit Komi 7,5 führt. Spielt komi-superko.sgf (neben diesem
   Skript) nach und fragt die Engine nach den Halbzügen 2137, 2139 und 2141, je Komi 0 und 7,5 und je Schalterstellung
   resignKomi 0 (der Befund) und 1 (Standard seit dem 22.12.2026, docs/resign-komi-aktivierung-vorabfestlegung.md).

   Aufruf:  node docs/daten/benson-komi/komi-regression.cjs [pfad/zur/index.html] [0|1]
            ohne zweite Angabe beide Schalterstellungen; Exit 1, wenn eine Entscheidung von FAELLE abweicht.
   Als Regressionstest: tests/benson-komi.js */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

/* Erwartete Entscheidungen nach 2137, 2139 und 2141 */
const FAELLE = [
  {schalter: 0, komi: 0, erwartet: 'pass,pass,resign'},     /* Schwarz führt um 5: Aufgabe richtig */
  {schalter: 0, komi: 7.5, erwartet: 'pass,pass,resign'},   /* Weiß führt um 2,5: der Befund */
  {schalter: 1, komi: 0, erwartet: 'pass,pass,resign'},
  {schalter: 1, komi: 7.5, erwartet: 'pass,pass,pass'}      /* behoben, wenn der Schalter an ist */
];
const sgf = fs.readFileSync(path.join(__dirname, 'komi-superko.sgf'), 'utf8');
const moves = Array.from(sgf.matchAll(/;([BW])\[([a-s]{2})?\]/g), ([, color, p]) => ({
  color: color === 'B' ? 1 : 2,
  idx: p ? p.charCodeAt(0) - 97 + 19 * (p.charCodeAt(1) - 97) : -1
}));
assert.equal(moves.length, 2141);
/* Läuft im Kontext der Engine; moves, assert, komi und schalter kommen von außen. */
function checkReplay() {
  if (schalter !== null) PARAMS.resignKomi = schalter;
  const board = new Uint8Array(361);
  const history = new Stellungsgeschichte();
  const captures = {1: 0, 2: 0};
  let ko = null, last = -1, passed = false;
  history.add(computeZobrist(board), board);
  const results = [];
  for (let mc = 0; mc <= moves.length; mc++) {
    const color = 1 + mc % 2;
    if (mc === 2137 || mc === 2139 || mc === 2141) {
      const legal = getLegalMoves(board, color, history, ko);
      const epoch = bensonClassify(board);
      assert.equal(color, 2);
      assert.equal(passed, false);
      assert.equal(legal.length, 6 - (mc - 2137) / 2);
      assert.ok(legal.every(m => _bnBornDead[2][m.idx] === epoch));
      const score = zaehlVorschau(board, komi);
      assert.equal(score.nurBewiesen.stand, 5 - komi);
      assert.equal(score.mitSchaetzung.stand, 5 - komi);
      const decision = getAIMove(board, 2, history, captures, mc, 'hard', mc, ko, last,
        {komi, wertung: 'area', gegnerPasste: false});
      results.push({nach: mc, kandidaten: legal.length, stand: score.mitSchaetzung.stand,
        typ: decision.type, info: decision.info || ''});
    }
    if (mc === moves.length) break;
    const move = moves[mc];
    assert.equal(move.color, color);
    if (move.idx < 0) {
      assert.equal(passed, false, 'Zwei Paesse beenden die Partie');
      ko = null;
      passed = true;
      continue;
    }
    assert.ok(getLegalMoves(board, color, history, ko).some(m => m.idx === move.idx),
      'Illegaler Halbzug ' + (mc + 1));
    board[move.idx] = color;
    const n = removeDeadGroups(board, 3 - color, move.idx);
    captures[color] += n;
    ko = koNachZug(board, move.idx, n);
    last = move.idx;
    passed = false;
    history.add(computeZobrist(board), board);
  }
  return JSON.stringify(results);
}

/* Je Aufruf eine eigene Engine-Instanz. schalter null lässt den Standardwert der index.html stehen.
   Rückgabe: drei Einträge {nach, kandidaten, stand (Schwarz-Sicht), typ, info}. */
function entscheidungen(htmlPfad, komi, schalter = null) {
  const html = fs.readFileSync(htmlPfad, 'utf8');
  const engine = ['shared-go-logic', 'worker-ai'].map(id =>
    html.split('<script id="' + id + '">')[1].split('</script>')[0]).join('\n');
  return JSON.parse(vm.runInNewContext(engine + '\n(' + checkReplay.toString() + ')()',
    {moves, assert, console, komi, schalter}));
}

function main() {
  const [pfad = 'index.html', wahl] = process.argv.slice(2);
  if (wahl !== undefined && wahl !== '0' && wahl !== '1') {
    console.error('Bedienfehler: resignKomi ist 0 oder 1'); process.exit(2);
  }
  let abweichungen = 0;
  for (const f of FAELLE.filter(f => wahl === undefined || f.schalter === Number(wahl))) {
    const e = entscheidungen(pfad, f.komi, f.schalter), ist = e.map(x => x.typ).join(',');
    if (ist !== f.erwartet) abweichungen++;
    console.log(`resignKomi ${f.schalter}, Komi ${f.komi}: ${ist}` + (ist === f.erwartet ? '' : ` (erwartet ${f.erwartet})`));
    for (const x of e) console.log(`  nach ${x.nach}: ${x.kandidaten} Kandidaten, Stand ${x.stand} für Schwarz, ${x.typ}`);
  }
  process.exit(abweichungen ? 1 : 0);
}

module.exports = {FAELLE, entscheidungen};
if (require.main === module) main();
