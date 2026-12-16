// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
// Ein Prozess je Partie. Das Netzgedächtnis und die übernommenen Teilbäume
// bleiben zwischen Zügen erhalten. Keine Änderung der archivierten Dateien.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {mulberry32, vonGtp, zuGtp} = require('../diagnose/wurzel-replay');
const stand = 'e40d82eb140099701d7fc4f275be275e06c374d6';
const sha = {
  'index.html': '790872377c9107d151d67ba496397599be44c76220de2477a085c9efabaf2cc5',
  'gnugo-duell.js': '51645f9ff2d7571b4bdb14c3afea31bd1771858e863e3d95f3ef08509c3865aa'
};

function original(datei) {
  const b = execFileSync('git', ['show', stand + ':' + datei], {maxBuffer: 8 << 20});
  if (createHash('sha256').update(b).digest('hex') !== sha[datei])
    throw Error('Prüfsumme ' + datei);
  return b.toString();
}

function mitAnkern(code) {
  function anker(alt, davor, danach = '') {
    if (code.split(alt).length !== 2) throw Error('Messanker fehlt oder mehrfach: ' + alt);
    code = code.replace(alt, () => davor + alt + danach);
  }
  anker('  let legal = getLegalMoves(board, aiColor, hs, koPoint);', '',
    '\n  globalThis.__spur.legal = legal.map(m => m.idx);');
  anker('      endspielNetzWurzel(board, aiColor, mc, scored, koPoint);',
    '      globalThis.__spur.vor = scored.map(s => s.m.idx);\n',
    '\n      globalThis.__spur.nach = scored.map(s => s.m.idx); globalThis.__spur.netz = !!scored.__pNetz;');
  anker('  if (!root.kids.length) return null;', '',
    '\n  globalThis.__spur.start = root.kids.map(k => [k.idx,k.P,k.N,k.W]);');
  anker('  let bm = root.kids[0], bn = -1;',
    '  globalThis.__spur.ende = root.kids.map(k => [k.idx,k.N,k.W]);\n');
  anker('      return unabwendbar\n', "      globalThis.__spur.grund = 'Passprüfung';\n");
  return code;
}

function laden(anker, erweitern = code => code) {
  const html = original('index.html');
  const duell = original('gnugo-duell.js');
  const script = id => html.split('<script id="' + id + '">')[1].split('</script>')[0];
  const worker = script('worker-ai');
  // Unveränderter Export und Reset des geprüften Duell-Skripts.
  const exportCode = duell.slice(duell.indexOf('globalThis.localStorage ='), duell.indexOf('const E = globalThis.__D;'));
  const ex = id => id === 'worker-ai' && anker ? erweitern(mitAnkern(worker)) : script(id);
  eval(exportCode);
  return globalThis.__D;
}

function nachspielen(p, anker, beobachter = {}) {
  const E = laden(anker, beobachter.erweitern);
  const params = {...E.PARAMS, adaptiveBudgetEnabled: 0, vorgabeSteine: 0, ...p.ki};
  // Am historischen Stand gibt es den Schalter noch nicht. Der Aufruf
  // verwendet wie das damalige Duell keinen zusätzlichen Zugkontext.
  const {passNachGegnerpass = 0} = params;
  if (passNachGegnerpass !== 0)
    throw Error('passNachGegnerpass muss beim historischen Nachspiel aus sein');
  E.setzeLebensurteil(null);
  const generator = mulberry32(p.seed);
  Math.random = beobachter.zufall ? beobachter.zufall(generator) : generator;
  E.neuePartie();
  E.setzeKrisenDauer(null);
  E.wurzel(true);
  const board = new Uint8Array(361), caps = {1: 0, 2: 0};
  const hist = new Set([E.computeZobrist(board)]);
  let ko = null, last = null;
  const zuege = [], messung = {};
  for (let mc = 0; mc < p.zuege.length; mc++) {
    const t = mc + 1, f = 1 + mc % 2, z = p.zuege[mc], i = vonGtp(z);
    if (p.wirFarbe === (f === 1 ? 'S' : 'W')) {
      Object.assign(E.PARAMS, params);
      const spur = globalThis.__spur = {};
      beobachter.vorher?.(t);
      const r = E.getAIMove(board, f, Array.from(hist), {...caps}, mc, 'hard', 1, ko, last);
      beobachter.nachher?.(t);
      const a = r.type === 'stone' ? zuGtp(r.y * 19 + r.x) : r.type;
      if (a !== z) throw Error(p.nr + ' Halbzug ' + t + ': ' + a + ' statt ' + z);
      zuege.push([t, a]);
      if (anker && p.zeiten.includes(t)) {
        if (!spur.start) {
          if (!spur.legal.length) spur.grund = 'Kein legaler Zug';
          else if (r.info?.includes('todgeboren')) spur.grund = 'Benson';
          else if (r.info?.includes('eigene Augen')) spur.grund = 'Augenschutz';
          if (a !== 'pass' || !spur.grund || spur.vor) throw Error('Wurzel fehlt bei ' + t);
        }
        messung[t] = {...spur, brett: Array.from(board)};
      }
    }
    if (i < 0) { ko = null; continue; }
    board[i] = f;
    const cap = E.removeDeadGroups(board, 3 - f, i);
    caps[f] += cap;
    ko = null;
    if (cap === 1) {
      const ff = E.floodFill(board, i);
      if (ff.group.length === 1 && ff.liberties.length === 1) ko = ff.liberties[0];
    }
    hist.add(E.computeZobrist(board));
    last = i;
  }
  return {stand, sha, zuege, messung};
}

module.exports = {laden, nachspielen};

if (require.main === module) {
  const p = JSON.parse(fs.readFileSync(0, 'utf8'));
  process.stdout.write(JSON.stringify(nachspielen(p, !p.ohne)));
}
