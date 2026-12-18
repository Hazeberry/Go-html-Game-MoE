// Aufruf: node komi-regression.cjs /pfad/zur/index.html
// komi-superko.sgf neben diesem Skript ablegen. Erwartung: drei Paesse.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(process.argv[2] || 'index.html', 'utf8');
const engine = ['shared-go-logic', 'worker-ai'].map(id =>
  html.split('<script id="' + id + '">')[1].split('</script>')[0]).join('\n');
const sgf = fs.readFileSync(path.join(__dirname, 'komi-superko.sgf'), 'utf8');
const moves = Array.from(sgf.matchAll(/;([BW])\[([a-s]{2})?\]/g), ([, color, p]) => ({
  color: color === 'B' ? 1 : 2,
  idx: p ? p.charCodeAt(0) - 97 + 19 * (p.charCodeAt(1) - 97) : -1
}));
assert.equal(moves.length, 2141);
function checkReplay() {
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
      results.push(decision.type);
      console.log(mc, legal.length, score.mitSchaetzung.stand, decision.type);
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
  assert.equal(results.join(','), expected);
}
const scenario = "(" + checkReplay.toString() + ")()";
for (const [komi, expected] of [[0, 'pass,pass,resign'], [7.5, 'pass,pass,pass']]) {
  console.log('Komi', komi);
  vm.runInNewContext(engine + '\n' + scenario, {moves, assert, console, komi, expected});
}
