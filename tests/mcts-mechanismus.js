// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Explorative Mechanismusdiagnose: Anker ändern die Suche nicht, Defaults bleiben,
   Wurzelbreite 64 wirkt, Rollout-Tiefe 0 spielt keinen Rolloutzug. */
'use strict';
const fs = require('fs');
const path = require('path');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const L = require('../auswertung/mcts-mechanismus/lauf.js');
const B = require('../auswertung/mcts-mechanismus/bericht.js');
const S = require('../auswertung/mcts-skalierung/lauf.js');

const wurzel = path.join(__dirname, '..');

test('Mehrheit verlangt zwei gleiche Seeds und keine drei verschiedenen Züge', () => {
  pruefeGleich(B.mehrheit(['A', 'A', 'B']), 'A', 'zwei gleiche Seeds');
  pruefeGleich(B.mehrheit(['A', 'B', 'C']), null, 'drei verschiedene Züge');
  pruefeGleich(B.mehrheit(['A', 'B', 'A']), 'A', 'Mehrheit unabhängig von der Reihenfolge');
  const suchen = [];
  for (const seed of [1, 2, 3]) {
    suchen.push({arm: 'referenz', stellung: 's', budget: 2500, seed, zug: 'R' + seed});
    suchen.push({arm: 'variante', stellung: 's', budget: 2500, seed, zug: 'V' + seed});
  }
  const p = B.paar(suchen, 'variante');
  pruefeGleich(p.zweiAnders, 1, 'mindestens zwei Seeds anders');
  pruefeGleich(p.mehrheitVergleichbar, 0, 'ohne Mehrheit kein Vergleich');
  pruefeGleich(p.mehrheitAnders, 0, 'ohne Mehrheit kein Mehrheitswechsel');
});

test('Messanker stehen genau einmal im Worker', () => {
  const html = fs.readFileSync(path.join(wurzel, 'index.html'), 'utf8');
  const worker = html.split('<script id="worker-ai">')[1].split('</script>')[0];
  for (const [alt] of L.ANKER) pruefeGleich(worker.split(alt).length, 2, 'Anker einmal: ' + alt.slice(0, 40));
  L.mitAnkern(worker);
});

test('Standardwerte der Referenz bleiben die des Spiels', () => {
  const E = L.ladeKI(true);
  pruefeGleich(E.PARAMS_DEFAULT.mctsPriorSharp, 3, 'mctsPriorSharp');
  pruefeGleich(E.PARAMS_DEFAULT.mctsRootChildren, 16, 'mctsRootChildren');
  pruefeGleich(E.PARAMS_DEFAULT.mctsChildren, 8, 'mctsChildren');
  pruefeGleich(E.PARAMS_DEFAULT.mctsRolloutDepth, 24, 'mctsRolloutDepth');
  pruefeGleich(E.PARAMS_DEFAULT.mctsValueScale, 200, 'mctsValueScale');
  pruefeGleich(E.PARAMS_DEFAULT.raveEnabled, 1, 'raveEnabled');
  pruefeGleich(E.PARAMS_DEFAULT.raveK, 300, 'raveK');
  pruefeGleich(E.PARAMS_DEFAULT.puctC, 1.4, 'puctC');
});

test('Anker ändern Zug und Suchinfo einer kurzen Suche nicht', () => {
  function direkt(anker) {
    const E = L.ladeKI(anker);
    const st = S.stellung(E, S.STELLUNGEN[4]);
    Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {mctsFixedSims: 40, adaptiveBudgetEnabled: 0, resignEnabled: 0});
    E.neueSuchpartie();
    let s = 1;
    Math.random = () => {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    globalThis.__MCTS = {};
    globalThis.__MECH = null;
    globalThis.__PASS = {};
    const r = E.getAIMove(st.board, st.farbe, st.hist, {...st.caps}, st.mc, 'hard', 1, st.ko, st.last, S.extraAus(st));
    return r.info;
  }
  pruefeGleich(direkt(true), direkt(false), 'Suchinfo mit und ohne Anker');
});

test('Wurzelbreite 64 und Rollout ohne Züge sind wirksam', () => {
  const E = L.ladeKI(true);
  const st = S.stellung(E, S.STELLUNGEN[4]);
  const breit = L.suche(E, st, 24, 1, L.armVon('wurzel-64'));
  pruefeGleich(breit.wurzelSoll, 64, '64 Wurzelkinder');
  pruefeGleich(breit.kinder.length, 64, '64 Kinder im Baum');
  const ohne = L.suche(E, st, 24, 1, L.armVon('rollout-0'));
  pruefeGleich(ohne.rollout.mittel, 0, 'kein Rolloutzug');
  const ref = L.suche(E, st, 24, 1, L.armVon('referenz'));
  pruefe(ref.rollout.mittel > 0, 'Referenz spielt Rolloutzüge');
  pruefe(ref.schnappschuesse.length >= 1, 'Auswahlanker');
  const kind = ref.schnappschuesse[0].kinder[0];
  pruefe(Math.abs((kind.blended + kind.explore) - kind.s) < 1e-12, 'PUCT-Summe');
  pruefe(ref.roh.n > 0, 'Rohbewertungen');
});

laufeTests('MCTS-Mechanismus');
