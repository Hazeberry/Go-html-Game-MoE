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

test('extra trägt den Zugkontext der Handyversion', () => {
  const E = L.ladeKI(true);
  const frueh = L.stellung(E, L.STELLUNGEN[0]);
  const extraFrueh = L.extraAus(frueh);
  pruefeGleich(extraFrueh.wertung, 'area', 'Wertung');
  pruefeGleich(extraFrueh.komi, 7.5, 'Komi');
  pruefeGleich(extraFrueh.gegnerPasste, false, 'kein Gegnerpass vor Zug 12');
  pruefe(extraFrueh.zugKontext.gegnerzug >= 0 && extraFrueh.zugKontext.eigenerVorzug >= 0, 'Zugkontext vor Zug 12');
  const spaet = L.stellung(E, L.STELLUNGEN[9]);
  const extraSpaet = L.extraAus(spaet);
  pruefeGleich(spaet.id, 's29900001-z361', 'Endspielstellung');
  pruefeGleich(extraSpaet.gegnerPasste, true, 'Gegner hat vor Zug 361 gepasst');
  pruefeGleich(extraSpaet.zugKontext.gegnerzug, -1, 'Pass ist im Zugkontext leer');
  pruefeGleich(extraSpaet.zugKontext.eigenerVorzug, 214, 'eigener Vorzug vor dem Pass ist F8');
  pruefeGleich(spaet.last, 214, 'lastMove bleibt der letzte Stein F8');
  pruefeGleich(E.PARAMS_DEFAULT.musterGewicht, 200, 'musterGewicht');
  pruefeGleich(E.PARAMS_DEFAULT.musterAnkerPass, 0, 'musterAnkerPass');
  const ohneLast = (() => {
    Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {mctsFixedSims: 16, adaptiveBudgetEnabled: 0, resignEnabled: 0});
    E.neueSuchpartie();
    let s = 1;
    Math.random = () => {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    globalThis.__MCTS = {};
    E.getAIMove(spaet.board, spaet.farbe, spaet.hist, {...spaet.caps}, spaet.mc, 'hard', 1, spaet.ko, -1, extraSpaet);
    return (globalThis.__MCTS.kandidaten || []).map(L.zuGtp);
  })();
  const mitLast = L.suche(E, spaet, 16, 1);
  pruefeGleich(mitLast.lastMove, 214, 'Suche übergibt lastMove 214');
  pruefe(JSON.stringify(ohneLast) !== JSON.stringify(mitLast.kandidaten),
    'nach dem Pass ändert der behaltene letzte Stein die Kandidatenreihenfolge');
  const st = L.stellung(E, L.STELLUNGEN[2]);
  const ohne = (() => {
    Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {mctsFixedSims: 16, adaptiveBudgetEnabled: 0, resignEnabled: 0});
    E.neueSuchpartie();
    let s = 1;
    Math.random = () => {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    globalThis.__MCTS = {};
    E.getAIMove(st.board, st.farbe, st.hist, {...st.caps}, st.mc, 'hard', 1, st.ko, st.last);
    return (globalThis.__MCTS.start || []).map(([idx]) => L.zuGtp(idx));
  })();
  const mit = L.suche(E, st, 16, 1);
  pruefe(mit.extra && mit.extra.zugKontext, 'Suche gibt extra weiter');
  pruefe(JSON.stringify(ohne) !== JSON.stringify(mit.kinderStart.map(k => k.zug)),
    'ab Zug 80 ändert der Zugkontext die Wurzelkinder');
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
  pruefe(suchen[0].extra && suchen[0].extra.zugKontext, 'Rohdaten nennen den Zugkontext');
  pruefe(Number.isInteger(suchen[0].lastMove), 'Rohdaten nennen lastMove');
  pruefeGleich(L.sha256(fs.readFileSync(path.join(wurzel, 'index.html'))), vorher, 'index.html unverändert');
  const bericht = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/mcts-skalierung/bericht.js'), tmp], {encoding: 'utf8'});
  pruefeGleich(bericht.status, 0, 'Bericht: ' + bericht.stderr);
  pruefe(bericht.stdout.includes('explorative Diagnose'), 'Berichtstitel');
});

laufeTests('MCTS-Skalierung');
