// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Explorative MCTS-Diagnose (auswertung/mcts-skalierung): Anker ändern die
   Zugwahl nicht, feste Seeds bleiben gleich, die Standardwerte bleiben. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const L = require('../auswertung/mcts-skalierung/lauf.js');

const wurzel = path.join(__dirname, '..');

test('Messanker stehen genau einmal im Worker', () => {
  const html = fs.readFileSync(path.join(wurzel, 'index.html'), 'utf8');
  const worker = html.split('<script id="worker-ai">')[1].split('</script>')[0];
  for (const [alt] of L.ANKER) pruefeGleich(worker.split(alt).length, 2, 'Anker einmal: ' + alt.slice(0, 40));
  L.mitAnkern(worker);
});

test('Standardwerte der Suche bleiben die des Spiels', () => {
  const E = L.ladeKI(true);
  pruefeGleich(E.PARAMS_DEFAULT.mctsRootChildren, 16, 'mctsRootChildren');
  pruefeGleich(E.PARAMS_DEFAULT.mctsChildren, 8, 'mctsChildren');
  pruefeGleich(E.PARAMS_DEFAULT.mctsRolloutDepth, 24, 'mctsRolloutDepth');
  pruefeGleich(E.PARAMS_DEFAULT.mctsMaxDepth, 60, 'mctsMaxDepth');
  pruefeGleich(E.PARAMS_DEFAULT.mctsPriorSharp, 3, 'mctsPriorSharp');
  pruefeGleich(E.PARAMS_DEFAULT.netMaxBlend, 0, 'netMaxBlend');
  pruefeGleich(E.PARAMS_DEFAULT.mctsFixedSims, 0, 'mctsFixedSims');
});

test('Anker ändern Zug und Q einer kurzen Suche nicht', () => {
  const skript = `
    const L = require(${JSON.stringify(path.join(wurzel, 'auswertung/mcts-skalierung/lauf.js'))});
    const anker = process.argv[1] === '1';
    const E = L.ladeKI(anker);
    const st = L.stellung(E, L.STELLUNGEN[0]);
    const s = L.suche(E, st, 16, 1);
    process.stdout.write(JSON.stringify({zug: s.zug, q: s.qGemeldet, sims: s.simsGemeldet}));
  `;
  const lauf = anker => {
    const r = spawnSync(process.execPath, ['-e', skript, anker ? '1' : '0'], {encoding: 'utf8'});
    pruefeGleich(r.status, 0, 'Kindprozess ' + (anker ? 'mit' : 'ohne') + ' Anker: ' + r.stderr);
    const zeile = r.stdout.trim().split('\n').pop();
    return JSON.parse(zeile);
  };
  const ohne = lauf(false);
  const mit = lauf(true);
  pruefeGleich(mit.sims, 16, 'feste Simulationen');
  pruefeGleich(mit.zug, ohne.zug, 'gleicher Zug');
  pruefeGleich(mit.q, ohne.q, 'gleiches Q');
});

test('gleicher Seed ergibt denselben Zug', () => {
  const E = L.ladeKI(true);
  const st = L.stellung(E, L.STELLUNGEN[0]);
  const a = L.suche(E, st, 20, 7);
  const b = L.suche(E, st, 20, 7);
  pruefeGleich(a.zug, b.zug, 'Zug');
  pruefeGleich(a.gewaehltQ, b.gewaehltQ, 'Q');
  pruefe(a.kinder.length > 0 && a.kinder.length <= 16, 'Wurzelkinder');
  pruefe(a.tiefe >= 1, 'Tiefe');
});

test('kurzer Lauf schreibt Rohdaten und lässt index.html unverändert', () => {
  const vorher = L.sha256(fs.readFileSync(path.join(wurzel, 'index.html')));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mcts-skal-'));
  const r = spawnSync(process.execPath, [
    path.join(wurzel, 'auswertung/mcts-skalierung/lauf.js'),
    '--aus', tmp, '--kurz', '--ohne-gnugo'
  ], {encoding: 'utf8'});
  pruefeGleich(r.status, 0, 'Kurzlauf: ' + r.stderr);
  const suchen = fs.readFileSync(path.join(tmp, 'suchen.jsonl'), 'utf8').trim().split('\n').map(JSON.parse)
    .filter(z => z.art === 'suche');
  pruefeGleich(suchen.length, 2, 'zwei Budgets');
  pruefeGleich(suchen[0].simsGemeldet, 12, 'erstes Budget');
  pruefeGleich(L.sha256(fs.readFileSync(path.join(wurzel, 'index.html'))), vorher, 'index.html unverändert');
  const bericht = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/mcts-skalierung/bericht.js'), tmp], {encoding: 'utf8'});
  pruefeGleich(bericht.status, 0, 'Bericht: ' + bericht.stderr);
  pruefe(bericht.stdout.includes('explorative Diagnose'), 'Berichtstitel');
});

laufeTests('MCTS-Skalierung');
