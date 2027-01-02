// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* G08 in der Engine: Wer liest die 17 Werte der Tabelle CAND/R/D, und was bewirken Werte außerhalb der Grenzen?
   Der Zufall hat einen festen Startwert. Aufruf: node g08-wirkung.js <checkout> */
'use strict';
const path = require('path'), R = path.resolve(process.argv[2]), E = require(path.join(R, 'tests/rahmen.js')).ladeKI({htmlPfad: path.join(R, 'index.html'), mitNetz: false});
const KEYS = ['candOpen', 'rollOpen', 'depthOpen', 'candMid', 'rollMid', 'depthMid', 'candMidMax', 'rollMidMin', 'depthMidMax', 'candEnd', 'rollEnd', 'depthEnd', 'rollEndMin', 'depthEndMax', 'crisisCand', 'crisisRoll', 'crisisDepth'];
const MAX = k => /^cand(Open|Mid|End)$|^crisisCand$/.test(k) ? 30 : /^roll(Open|Mid|End)$|^crisisRoll$/.test(k) ? 20 : 100;
const P = E.PARAMS, std = {...P}; let gelesen = {}; const werte = {};
for (const k of KEYS) { werte[k] = P[k]; Object.defineProperty(P, k, {enumerable: true, configurable: true, get() { gelesen[k] = (gelesen[k] || 0) + 1; return werte[k]; }, set(v) { werte[k] = v; }}); }
let rollouts = 0; const echt = globalThis.rollout; globalThis.rollout = function () { rollouts++; return echt.apply(this, arguments); };
const brett = steine => { const b = new Uint8Array(361); for (const [i, c] of steine) b[i] = c; return b; };
/* Jede zweite Reihe voll, darin abwechselnd Dreiergruppen: viele Steine, kein Atari */
const voll = brett([...Array(361).keys()].filter(i => (i / 19 | 0) % 2 && i % 19 % 4 !== 3).map(i => [i, 1 + ((i % 19 >> 2) + (i / 19 >> 1)) % 2]));
const LAGEN = {eroeffnung: [brett([[60, 1], [72, 2], [288, 1], [300, 2]]), 4, 72], mitte: [brett([[60, 1], [72, 2], [288, 1], [300, 2], [61, 1], [80, 2], [180, 1], [200, 2]]), 70, 80], spaet: [voll, 230, null], krise: [brett([[60, 1], [61, 2], [41, 2], [59, 2], [288, 1], [300, 2]]), 70, 59]};
function zug(stufe, mcts, lage, satz) {
  const [b, mc, letzt] = LAGEN[lage]; E.neueSuchpartie(); Object.assign(P, std, {useMCTS: mcts, mctsFixedSims: 30, resignEnabled: 0}, satz);
  let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
  const h = new E.Stellungsgeschichte(); h.add(E.computeZobrist(b), b); gelesen = {}; rollouts = 0;
  const t = process.hrtime.bigint(), r = E.getAIMove(Uint8Array.from(b), 1, h, {1: 0, 2: 0}, mc, stufe, 1, null, letzt), ms = Math.round(Number(process.hrtime.bigint() - t) / 1e6);
  return {zug: r.type === 'stone' ? `${r.x},${r.y}` : r.type, rollouts, ms, gelesen: Object.keys(gelesen)};
}
const alle = w => Object.fromEntries(KEYS.map(k => [k, typeof w === 'function' ? w(k) : w])), aus = {node: process.version, lesen: [], candOpen: [], zeit: []};
for (const stufe of ['easy', 'medium', 'hard']) for (const mcts of [1, 0]) for (const lage of Object.keys(LAGEN)) { const r = zug(stufe, mcts, lage, {}); aus.lesen.push({stufe, useMCTS: mcts, lage, gelesen: r.gelesen, rollouts: r.rollouts}); }
for (const mcts of [0, 1]) for (const candOpen of [8, 1, 4.7, 30, 999, 0, -5, -1000]) { const r = zug('hard', mcts, 'eroeffnung', {candOpen}); aus.candOpen.push({useMCTS: mcts, candOpen, zug: r.zug, rollouts: r.rollouts, ms: r.ms}); }
for (const [name, satz] of [['Standard', {}], ['alle 17 auf 30', alle(30)], ['alle 17 auf ihrem Maximum', alle(MAX)], ['alle 17 auf 100', alle(100)], ['alle 17 auf 500', alle(500)], ['nur candMid 500', {candMid: 500}]]) aus.zeit.push({name, ms: [1, 2, 3].map(() => zug('hard', 0, 'mitte', satz).ms)});
aus.aiTimeBudget = std.aiTimeBudget; console.log(JSON.stringify(aus, null, 1));
