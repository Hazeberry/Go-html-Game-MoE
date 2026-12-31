// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Explorative Mechanismusdiagnose der unveränderten MCTS-Suche.

   index.html bleibt unverändert. Messanker schreiben nur mit. Je Suche wird
   genau ein Parameter gegenüber dem Referenzarm verändert. Feste
   Simulationszahlen, adaptives Zeitbudget und Aufgabe gelten nur zur Laufzeit.

   Aufruf:
     node auswertung/mcts-mechanismus/lauf.js --probe
     node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --arm referenz
     node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --alle
     node auswertung/mcts-mechanismus/lauf.js --pass ORDNER
*/
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const {execFileSync} = require('child_process');
const S = require('../mcts-skalierung/lauf.js');

const WURZEL = path.join(__dirname, '..', '..');
const HTML = path.join(WURZEL, 'index.html');
const BUDGETS = [500, 2500, 10000];
const SEEDS = [1, 2, 3];
const SCHNAPP = [0, 49, 199, 499, 999, 2499, 4999, 9999];

const ARME = [
  {id: 'referenz', gruppe: 'referenz'},
  {id: 'prior-0', gruppe: 'prior', mctsPriorSharp: 0},
  {id: 'prior-1', gruppe: 'prior', mctsPriorSharp: 1},
  {id: 'prior-2', gruppe: 'prior', mctsPriorSharp: 2},
  {id: 'prior-4', gruppe: 'prior', mctsPriorSharp: 4},
  {id: 'prior-6', gruppe: 'prior', mctsPriorSharp: 6},
  {id: 'prior-9', gruppe: 'prior', mctsPriorSharp: 9},
  {id: 'wurzel-8', gruppe: 'wurzel', mctsRootChildren: 8},
  {id: 'wurzel-24', gruppe: 'wurzel', mctsRootChildren: 24},
  {id: 'wurzel-32', gruppe: 'wurzel', mctsRootChildren: 32},
  {id: 'wurzel-48', gruppe: 'wurzel', mctsRootChildren: 48, ueberUi: true},
  {id: 'wurzel-64', gruppe: 'wurzel', mctsRootChildren: 64, ueberUi: true},
  {id: 'kinder-4', gruppe: 'kinder', mctsChildren: 4},
  {id: 'kinder-12', gruppe: 'kinder', mctsChildren: 12},
  {id: 'kinder-16', gruppe: 'kinder', mctsChildren: 16},
  {id: 'kinder-24', gruppe: 'kinder', mctsChildren: 24, ueberUi: true},
  {id: 'rave-0', gruppe: 'rave', raveEnabled: 0},
  {id: 'ravek-50', gruppe: 'rave', raveK: 50},
  {id: 'ravek-150', gruppe: 'rave', raveK: 150},
  {id: 'ravek-600', gruppe: 'rave', raveK: 600},
  {id: 'puct-0.7', gruppe: 'puct', puctC: 0.7},
  {id: 'puct-1', gruppe: 'puct', puctC: 1.0},
  {id: 'puct-2', gruppe: 'puct', puctC: 2.0},
  {id: 'puct-3', gruppe: 'puct', puctC: 3.0},
  {id: 'skala-100', gruppe: 'skala', mctsValueScale: 100},
  {id: 'skala-400', gruppe: 'skala', mctsValueScale: 400},
  {id: 'skala-800', gruppe: 'skala', mctsValueScale: 800},
  {id: 'skala-1600', gruppe: 'skala', mctsValueScale: 1600},
  {id: 'rollout-0', gruppe: 'rollout', mctsRolloutDepth: 0, kontrolle: 'ohne Rollout: die Schleife in rollout() läuft bei Tiefe 0 nicht'},
  {id: 'rollout-8', gruppe: 'rollout', mctsRolloutDepth: 8},
  {id: 'rollout-16', gruppe: 'rollout', mctsRolloutDepth: 16},
  {id: 'rollout-48', gruppe: 'rollout', mctsRolloutDepth: 48},
  {id: 'rollout-96', gruppe: 'rollout', mctsRolloutDepth: 96, ueberUi: true}
];

const ANKER = [
  ['      endspielNetzWurzel(board, aiColor, mc, scored, koPoint);',
    '      endspielNetzWurzel(board, aiColor, mc, scored, koPoint);\n' +
    '      globalThis.__MCTS.kandidaten = scored.map(s => s.m.idx);\n' +
    '      globalThis.__MCTS.besterWert = scored.length ? scored[0].score : null;\n' +
    '      globalThis.__MCTS.netzLambda = scored.__lambda || 0;\n'],
  ['  if (!root.kids.length) return null;',
    '  if (!root.kids.length) return null;\n' +
    '  globalThis.__MCTS.start = root.kids.map(k => [k.idx, k.P]);\n' +
    '  globalThis.__MCTS.wurzelSoll = root.kids.length;\n'],
  ['  for (let d = 0; d < depth; d++) {',
    '  let __gespielt = 0, __abbruch = null;\n' +
    '  for (let d = 0; d < depth; d++) {'],
  ['    if (hardDeadline !== undefined && Date.now() > hardDeadline) break;',
    '    if (hardDeadline !== undefined && Date.now() > hardDeadline) { __abbruch = "zeit"; break; }'],
  ['    if (!legal.length) { if (++passes >= 2) break; color = opp; currentKo = null; continue; }',
    '    if (!legal.length) { if (++passes >= 2) { __abbruch = "zwei-paesse"; break; } color = opp; currentKo = null; continue; }'],
  ['    color = opp;\n  }\n  if (punkte) return punkteBewertung(_rolloutScratch, rootColor);',
    '    color = opp;\n    __gespielt++;\n  }\n' +
    '  if (globalThis.__MECH) {\n' +
    '    const m = globalThis.__MECH;\n' +
    '    m.rolloutN++; m.rolloutSumme += __gespielt;\n' +
    '    if (__gespielt > m.rolloutMax) m.rolloutMax = __gespielt;\n' +
    '    if (__gespielt < depth) m.rolloutKurz++;\n' +
    '    if (__abbruch) m.rolloutAbbruch[__abbruch] = (m.rolloutAbbruch[__abbruch] || 0) + 1;\n' +
    '  }\n' +
    '  if (punkte) return punkteBewertung(_rolloutScratch, rootColor);'],
  ['        const s = blended + c * k.P * sq / (1 + k.N);',
    '        const s = blended + c * k.P * sq / (1 + k.N);\n' +
    '        if (globalThis.__MECH && node === root && globalThis.__MECH.schnapp) {\n' +
    '          globalThis.__MECH.wahl = globalThis.__MECH.wahl || [];\n' +
    '          globalThis.__MECH.wahl.push({\n' +
    '            idx: k.idx, N: k.N, q, amafN: k.amafN || 0,\n' +
    '            amafQ: k.amafN ? (k.amafW / k.amafN) * persp : null,\n' +
    '            beta: (rave && k.amafN) ? Math.sqrt(raveK / (3 * node.N + raveK)) : 0,\n' +
    '            blended, explore: c * k.P * sq / (1 + k.N), s, P: k.P\n' +
    '          });\n' +
    '        }'],
  ['      const persp = color === aiColor ? 1 : -1;\n      let best = null, bs = -Infinity;',
    '      const persp = color === aiColor ? 1 : -1;\n' +
    '      if (globalThis.__MECH && node === root) {\n' +
    '        globalThis.__MECH.schnapp = globalThis.__MECH.schnappBei.has(root.N);\n' +
    '        globalThis.__MECH.wahl = globalThis.__MECH.schnapp ? [] : null;\n' +
    '      }\n' +
    '      let best = null, bs = -Infinity;'],
  ['      if (!best) {',
    '      if (globalThis.__MECH && node === root && globalThis.__MECH.schnapp && globalThis.__MECH.wahl) {\n' +
    '        globalThis.__MECH.schnappschuesse.push({bei: root.N, gewaehlt: best ? best.idx : null, kinder: globalThis.__MECH.wahl});\n' +
    '        globalThis.__MECH.schnapp = false;\n' +
    '      }\n' +
    '      if (!best) {'],
  ['        v = Math.tanh(rollout(_mctsScratch, color, null, cap, PARAMS.mctsRolloutDepth, aiColor, ko, hardDeadline, punkte) / scale);',
    '        const __roh = rollout(_mctsScratch, color, null, cap, PARAMS.mctsRolloutDepth, aiColor, ko, hardDeadline, punkte);\n' +
    '        v = Math.tanh(__roh / scale);\n' +
    '        if (globalThis.__MECH) globalThis.__MECH.roh.push(__roh);'],
  ['    if (v === null) v = Math.tanh((punkte ? punkteBewertung(_mctsScratch, aiColor) : evaluateBoard(_mctsScratch, aiColor, cap)) / scale);',
    '    if (v === null) {\n' +
    '      const __roh = (punkte ? punkteBewertung(_mctsScratch, aiColor) : evaluateBoard(_mctsScratch, aiColor, cap));\n' +
    '      v = Math.tanh(__roh / scale);\n' +
    '      if (globalThis.__MECH) globalThis.__MECH.roh.push(__roh);\n' +
    '    }'],
  ['  let bm = root.kids[0], bn = -1;',
    '  globalThis.__MCTS.wurzel = {N: root.N, kids: root.kids.map(k => ({idx: k.idx, P: k.P, N: k.N, W: k.W, amafN: k.amafN || 0, amafW: k.amafW || 0}))};\n' +
    '  globalThis.__MCTS.tiefe = (function tiefe(n, d) {\n' +
    '    let m = d;\n' +
    '    if (n.kids) for (const k of n.kids) if (k.N > 0) m = Math.max(m, tiefe(k, d + 1));\n' +
    '    return m;\n' +
    '  })(root, 0);\n' +
    '  let bm = root.kids[0], bn = -1;'],
  ['  const wantsToPass =\n    (mc > 40  && best < PARAMS.passMinMc40) ||\n    (mc > 80  && best < PARAMS.passMinMc80)  ||\n    (mc > 120 && best < PARAMS.passMinMc120)  ||\n    (best < PARAMS.passMinMc150 && mc > 150);',
    '  const wantsToPass =\n    (mc > 40  && best < PARAMS.passMinMc40) ||\n    (mc > 80  && best < PARAMS.passMinMc80)  ||\n    (mc > 120 && best < PARAMS.passMinMc120)  ||\n    (best < PARAMS.passMinMc150 && mc > 150);\n' +
    '  globalThis.__PASS = globalThis.__PASS || {};\n' +
    '  globalThis.__PASS.besterWert = best;\n' +
    '  globalThis.__PASS.wantsToPass = wantsToPass;\n' +
    '  globalThis.__PASS.klauseln = {\n' +
    '    mc40: mc > 40 && best < PARAMS.passMinMc40,\n' +
    '    mc80: mc > 80 && best < PARAMS.passMinMc80,\n' +
    '    mc120: mc > 120 && best < PARAMS.passMinMc120,\n' +
    '    mc150: best < PARAMS.passMinMc150 && mc > 150\n' +
    '  };'],
  ['    const opponentGainsAlot = oppBest > PASS_GAIN_THRESHOLD;',
    '    const opponentGainsAlot = oppBest > PASS_GAIN_THRESHOLD;\n' +
    '    globalThis.__PASS = globalThis.__PASS || {};\n' +
    '    globalThis.__PASS.ownInAtari = ownInAtari;\n' +
    '    globalThis.__PASS.oppBest = oppBest;\n' +
    '    globalThis.__PASS.opponentGainsAlot = opponentGainsAlot;'],
  ['    if ((!ownInAtari && !opponentGainsAlot) || unabwendbar) {',
    '    globalThis.__PASS = globalThis.__PASS || {};\n' +
    '    globalThis.__PASS.unabwendbar = unabwendbar;\n' +
    '    globalThis.__PASS.passErlaubt = (!ownInAtari && !opponentGainsAlot) || unabwendbar;\n' +
    '    if ((!ownInAtari && !opponentGainsAlot) || unabwendbar) {']
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function schneide(html, id) {
  const m = new RegExp(`<script id="${id}">([\\s\\S]*?)<\\/script>`).exec(html);
  if (!m) throw new Error(`<script id="${id}"> nicht gefunden`);
  return m[1];
}

function mitAnkern(quelle) {
  let code = quelle;
  for (const [alt, neu] of ANKER) {
    if (code.split(alt).length !== 2) throw new Error('Messanker fehlt oder mehrfach: ' + alt.slice(0, 60));
    code = code.replace(alt, neu);
  }
  return code;
}

function ladeKI(mitAnker) {
  const html = fs.readFileSync(HTML, 'utf8');
  const ablage = new Map();
  globalThis.localStorage = {
    getItem: k => (ablage.has(k) ? ablage.get(k) : null),
    setItem: (k, v) => { ablage.set(k, String(v)); },
    removeItem: k => { ablage.delete(k); }
  };
  globalThis.document = {getElementById: () => null};
  let worker = schneide(html, 'worker-ai');
  if (mitAnker) worker = mitAnkern(worker);
  const quelle = schneide(html, 'shared-go-logic') + '\n' + worker + '\n' + schneide(html, 'policy-net');
  const namen = ['getAIMove', 'getLegalMoves', 'evaluateBoard', 'removeDeadGroups', 'koNachZug',
    'computeZobrist', 'PARAMS', 'PARAMS_DEFAULT', 'BOARD_SIZE', 'estimateArea', 'zaehlVorschau'];
  const exportZeile = `
    ;globalThis.__test = {};
    for (const _n of ${JSON.stringify(namen)}) {
      try { globalThis.__test[_n] = eval(_n); } catch (e) { globalThis.__test[_n] = undefined; }
    }
    globalThis.__test.neueSuchpartie = () => {
      _mctsSavedRoot = null; _hopelessStreak = 0; _allDeadStreak = 0; _lastMsPerSim = null;
      setzeKrisenDauer(null);
    };`;
  (0, eval)(quelle + exportZeile);
  return globalThis.__test;
}

function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function armVon(id) {
  const arm = ARME.find(a => a.id === id);
  if (!arm) throw new Error('Unbekannter Arm: ' + id);
  return arm;
}

function rohStat(werte, scale) {
  const n = werte.length;
  if (!n) return {n: 0};
  const sort = werte.slice().sort((a, b) => a - b);
  const q = p => sort[Math.min(n - 1, Math.floor(p * (n - 1)))];
  let ueber = {0.95: 0, 0.99: 0, 0.999: 0};
  let tanhMin = Infinity, tanhMax = -Infinity;
  const verschieden = new Set();
  for (const roh of werte) {
    verschieden.add(roh);
    const t = Math.tanh(roh / scale);
    if (t < tanhMin) tanhMin = t;
    if (t > tanhMax) tanhMax = t;
    const a = Math.abs(t);
    if (a > 0.95) ueber[0.95]++;
    if (a > 0.99) ueber[0.99]++;
    if (a > 0.999) ueber[0.999]++;
  }
  return {
    n, min: sort[0], p10: q(0.1), p50: q(0.5), p90: q(0.9), max: sort[n - 1],
    verschieden: verschieden.size,
    tanhMin, tanhMax,
    anteilTanh: {0.95: ueber[0.95] / n, 0.99: ueber[0.99] / n, 0.999: ueber[0.999] / n}
  };
}

function suche(E, st, budget, seed, arm) {
  const laufzeit = {
    mctsFixedSims: budget,
    adaptiveBudgetEnabled: 0,
    resignEnabled: 0
  };
  for (const k of ['mctsPriorSharp', 'mctsRootChildren', 'mctsChildren', 'raveEnabled', 'raveK', 'puctC', 'mctsValueScale', 'mctsRolloutDepth'])
    if (arm[k] != null) laufzeit[k] = arm[k];
  Object.assign(E.PARAMS, E.PARAMS_DEFAULT, laufzeit);
  E.neueSuchpartie();
  Math.random = mulberry32(seed);
  globalThis.__MCTS = {};
  globalThis.__PASS = {};
  globalThis.__MECH = {
    roh: [], rolloutN: 0, rolloutSumme: 0, rolloutMax: 0, rolloutKurz: 0, rolloutAbbruch: {},
    schnappschuesse: [], schnappBei: new Set(SCHNAPP.filter(n => n < budget)), schnapp: true, wahl: null
  };
  const extra = S.extraAus(st);
  if (typeof extra.gegnerPasste !== 'boolean') throw new Error('extra ohne gegnerPasste');
  const t0 = process.hrtime.bigint();
  const r = E.getAIMove(st.board, st.farbe, st.hist, {...st.caps}, st.mc, 'hard', 1, st.ko, st.last, extra);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const spur = globalThis.__MCTS || {};
  const mech = globalThis.__MECH || {roh: []};
  const zug = r && r.type === 'stone' ? S.zuGtp(r.y * 19 + r.x) : (r && r.type) || null;
  const sims = r && r.info ? +(String(r.info).match(/MCTS (\d+)/) || [])[1] : null;
  const kinder = (spur.wurzel && spur.wurzel.kids || []).map(k => ({
    idx: k.idx, zug: S.zuGtp(k.idx), P: k.P, N: k.N, W: k.W,
    Q: k.N ? k.W / k.N : null,
    amafN: k.amafN, amafQ: k.amafN ? k.amafW / k.amafN : null
  }));
  const gewaehlt = kinder.find(k => k.zug === zug) || null;
  const scale = E.PARAMS.mctsValueScale;
  return {
    art: 'suche', arm: arm.id, stellung: st.id, budget, seed, zug, typ: r && r.type,
    info: r && r.info || null, extra, lastMove: st.last,
    simsGemeldet: sims, ms, msJeSim: sims ? ms / sims : null,
    wurzelN: spur.wurzel ? spur.wurzel.N : null,
    wurzelSoll: spur.wurzelSoll == null ? null : spur.wurzelSoll,
    tiefe: spur.tiefe == null ? null : spur.tiefe,
    netzLambda: spur.netzLambda || 0,
    besterWert: spur.besterWert == null ? null : spur.besterWert,
    kandidatenZahl: (spur.kandidaten || []).length,
    kinderStart: (spur.start || []).map(([idx, P]) => ({zug: S.zuGtp(idx), P})),
    kinder,
    gewaehltN: gewaehlt ? gewaehlt.N : null,
    gewaehltQ: gewaehlt ? gewaehlt.Q : null,
    anteil: spur.wurzel && spur.wurzel.N && gewaehlt ? gewaehlt.N / spur.wurzel.N : null,
    pass: globalThis.__PASS || {},
    roh: rohStat(mech.roh || [], scale),
    rohWerte: mech.roh || [],
    rollout: {
      n: mech.rolloutN || 0,
      mittel: mech.rolloutN ? mech.rolloutSumme / mech.rolloutN : null,
      max: mech.rolloutMax || 0,
      kurz: mech.rolloutKurz || 0,
      abbruch: mech.rolloutAbbruch || {}
    },
    schnappschuesse: (mech.schnappschuesse || []).map(s => ({
      bei: s.bei, gewaehlt: s.gewaehlt == null ? null : S.zuGtp(s.gewaehlt),
      kinder: s.kinder.map(k => ({
        zug: S.zuGtp(k.idx), N: k.N, q: k.q, amafQ: k.amafQ, beta: k.beta,
        blended: k.blended, explore: k.explore, s: k.s, P: k.P
      }))
    }))
  };
}

function maschine() {
  const cpu = (() => {
    try { return execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], {encoding: 'utf8'}).trim(); }
    catch (e) { return null; }
  })();
  return {cpu, arch: process.arch, node: process.version, ncpu: require('os').cpus().length};
}

function schluessel(z) {
  return [z.arm, z.stellung, z.budget, z.seed].join('|');
}

function vorhandene(datei) {
  if (!fs.existsSync(datei)) return new Set();
  return new Set(fs.readFileSync(datei, 'utf8').split('\n').filter(Boolean).map(z => schluessel(JSON.parse(z))));
}

async function lauf(opt) {
  const E = ladeKI(true);
  const arme = opt.arm ? [armVon(opt.arm)] : ARME;
  const plaene = opt.stellungen || S.STELLUNGEN;
  const budgets = opt.kurz ? [40] : (opt.budgets || BUDGETS);
  const seeds = opt.kurz ? [1] : SEEDS;
  fs.mkdirSync(opt.aus, {recursive: true});
  const datei = path.join(opt.aus, 'suchen.jsonl');
  const rohDatei = path.join(opt.aus, 'roh.jsonl');
  const schon = vorhandene(datei);
  const manifestPfad = path.join(opt.aus, 'manifest.json');
  const manifest = fs.existsSync(manifestPfad) ? JSON.parse(fs.readFileSync(manifestPfad, 'utf8')) : {
    art: 'explorative MCTS-Mechanismusdiagnose, kein formaler Messlauf',
    start: new Date().toISOString(),
    maschine: maschine(),
    htmlSha256: sha256(fs.readFileSync(HTML)),
    defaults: {
      mctsPriorSharp: E.PARAMS_DEFAULT.mctsPriorSharp,
      mctsRootChildren: E.PARAMS_DEFAULT.mctsRootChildren,
      mctsChildren: E.PARAMS_DEFAULT.mctsChildren,
      mctsRolloutDepth: E.PARAMS_DEFAULT.mctsRolloutDepth,
      mctsValueScale: E.PARAMS_DEFAULT.mctsValueScale,
      raveEnabled: E.PARAMS_DEFAULT.raveEnabled,
      raveK: E.PARAMS_DEFAULT.raveK,
      puctC: E.PARAMS_DEFAULT.puctC,
      endspielNetz: E.PARAMS_DEFAULT.endspielNetz,
      endspielNetzAb: E.PARAMS_DEFAULT.endspielNetzAb,
      mctsFixedSims: E.PARAMS_DEFAULT.mctsFixedSims,
      adaptiveBudgetEnabled: E.PARAMS_DEFAULT.adaptiveBudgetEnabled,
      resignEnabled: E.PARAMS_DEFAULT.resignEnabled
    },
    budgets, seeds, arme: ARME.map(a => a.id),
    hinweis: 'PARAMS nur zur Laufzeit. index.html unverändert. Keine GitHub Action. Je Arm genau ein Parameter.'
  };
  fs.writeFileSync(manifestPfad, JSON.stringify(manifest, null, 2) + '\n');
  let neu = 0;
  for (const arm of arme) {
    for (const plan of plaene) {
      const st = plan.board ? plan : S.stellung(E, plan);
      for (const budget of budgets) {
        for (const seed of seeds) {
          const key = schluessel({arm: arm.id, stellung: st.id, budget, seed});
          if (schon.has(key)) continue;
          const zeile = suche(E, st, budget, seed, arm);
          fs.appendFileSync(rohDatei, JSON.stringify({arm: arm.id, stellung: st.id, budget, seed, werte: zeile.rohWerte}) + '\n');
          delete zeile.rohWerte;
          fs.appendFileSync(datei, JSON.stringify(zeile) + '\n');
          neu++;
          if (neu % 10 === 0) console.log(arm.id, st.id, budget, seed, zeile.zug, Math.round(zeile.ms) + ' ms');
        }
      }
    }
  }
  manifest.ende = new Date().toISOString();
  manifest.neueSuchen = neu;
  fs.writeFileSync(manifestPfad, JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

function probe() {
  const E = ladeKI(true);
  const zeilen = [];
  for (const plan of [S.STELLUNGEN[0], S.STELLUNGEN[4], S.STELLUNGEN[9]]) {
    const st = S.stellung(E, plan);
    for (const budget of BUDGETS) {
      const s = suche(E, st, budget, 1, armVon('referenz'));
      zeilen.push({stellung: st.id, budget, ms: Math.round(s.ms), zug: s.zug, sims: s.simsGemeldet, kinder: s.kinder.length, rollout: s.rollout.mittel});
      console.log(JSON.stringify(zeilen[zeilen.length - 1]));
    }
  }
  const summe = zeilen.reduce((a, z) => a + z.ms, 0);
  const mittel = summe / zeilen.length;
  const suchen = ARME.length * S.STELLUNGEN.length * BUDGETS.length * SEEDS.length;
  console.log(JSON.stringify({probeSuchen: zeilen.length, mittelMs: Math.round(mittel), geplant: suchen, schaetzungMin: Math.round(suchen * mittel / 60000)}));
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

module.exports = {ARME, BUDGETS, SEEDS, ANKER, ladeKI, suche, mitAnkern, armVon, rohStat, sha256};

if (require.main === module) {
  if (process.argv.includes('--probe')) probe();
  else {
    const aus = arg('--aus');
    if (!aus) { console.error('Aufruf: node auswertung/mcts-mechanismus/lauf.js --aus ORDNER [--arm ID|--alle] [--kurz] [--stellungen DATEI] [--budgets 2500]'); process.exit(2); }
    const arm = process.argv.includes('--alle') ? null : (arg('--arm') || 'referenz');
    const datei = arg('--stellungen');
    const stellungen = datei ? JSON.parse(fs.readFileSync(datei, 'utf8')).stellungen : null;
    const budgetText = arg('--budgets');
    const budgets = budgetText ? budgetText.split(',').map(Number) : null;
    lauf({aus, arm, kurz: process.argv.includes('--kurz'), stellungen, budgets}).catch(e => { console.error(e); process.exit(1); });
  }
}
