// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {nachspielen} = require('../katago-zugdiagnose/replay');

// Ausdrücke einmal an der ursprünglichen Stelle auswerten. Nur die
// Wurzelkarte der KI öffnet einen Datensatz für term() und gruppe().
function erweitern(code) {
  function ersetzen(alt, neu) {
    if (code.split(alt).length !== 2) throw Error('Messstelle fehlt oder mehrfach: ' + alt);
    code = code.replace(alt, () => neu);
  }
  function danach(alt, neu) { ersetzen(alt, alt + '\n' + neu); }
  function gruppe(name, expr) {
    ersetzen(expr+';', `__stufeD.gruppe('${name}', ${expr});`);
  }

  const bewertung = 'evaluateMove(board, m.idx, aiColor, mc, empty)';
  const muster = 'musterWert(board, m.idx, aiColor)';
  ersetzen(`const scored = legal.map(m => ({m, score: ${bewertung}
    + (mg > 0 ? mg * ${muster} : 0)}));`,
    `const scored = legal.map((m, pos) => {
      __stufeD.start(m.idx, pos, mg, PARAMS, _lastMoveIdx);
      const score = __stufeD.term('mischung', ${bewertung})
        + (mg > 0 ? mg * __stufeD.term('muster', ${muster}) : 0);
      __stufeD.ende(score);
      return {m, score};
    });`);
  danach('const {wOpen, wMid, wEnd} = phaseWeights(mc, emptyFields);',
         "__stufeD.term('phase', [wOpen, wMid, wEnd]);");
  danach('const wCrisis = getCrisisWeight(i);',
         "__stufeD.term('karte', [_crisisOwn[i], _crisisOpp[i], wCrisis]);");
  danach('sPhase += gz;', "__stufeD.term('gz', gz);");
  danach('const v = evalEndgame(board, i, color, mc);', "__stufeD.term('ende', v);");
  danach('let s = (myGain + oppLoss) * PARAMS.endAreaGain;',
         "__stufeD.term('flaeche', [myGain, oppLoss, s]);");
  gruppe('schlag', 'cap * PARAMS.endCapBonus');
  gruppe('atari', 'PARAMS.endAtariPenalty * _atariGewicht(_evalScratch, i)');
  gruppe('druck', 'PARAMS.endLibPressure * n / lib');
  gruppe('gegnerAtari', 'PARAMS.endOppAtari');
  gruppe('tie', 'PARAMS.endTieBreak * Math.max(-1, Math.min(1, d / 20))');
  ersetzen('return s + Math.random() * 0.5;',
    "return s + __stufeD.term('uEnd', Math.random()) * 0.5;");

  // Kontaktzählung, Deckel und Sicherheitsfaktor des historischen Codes beibehalten.
  danach('const sCrisis = evalTsumego(board, i, color, mc);', "__stufeD.term('krise', sCrisis);");
  gruppe('fang', 'cap * PARAMS.tsumegoCapBonus');
  gruppe('angriff', 'PARAMS.tsumegoAtariSet');
  gruppe('angriff', 'PARAMS.tsumego2Lib');
  for (const suffix of ['3', '2', '1', '2to3']) {
    const v = 'PARAMS.tsumegoRescue' + suffix;
    ersetzen('s += '+v+';', "s += __stufeD.gruppe('rettung', "+v+");");
  }
  gruppe('frei', 'lib * PARAMS.tsumegoLibBonus');
  gruppe('zwei', 'PARAMS.tsumego2LibPenalty');
  gruppe('augen', 'Math.min(eyeBonus, PARAMS.tsumegoEyeMax)');
  gruppe('nakade', 'evalNakade(board, _tsumegoScratch, i, opp) * PARAMS.tsumegoNakade');
  gruppe('schwaeche', 'PARAMS.tsumegoWeaken');
  ersetzen('return s * safetyMul + Math.random() * 3;',
    "return s * __stufeD.term('safety', safetyMul) + __stufeD.term('uKrise', Math.random()) * 3;");

  for (const key of ["'m:' + musterSchluessel(board, i, color)", "'l:' + e", "'z:' + Math.min(lin, 5)"]) {
    ersetzen('T['+key+']', '__stufeD.tabelle(T, '+key+')');
  }
  danach('endspielNetzWurzel(board, aiColor, mc, scored, koPoint);',
         '__stufeD.netz(scored);');
  return code;
}

function beobachter(zeiten, kontrolle) {
  let liste, x, hash, zahl, pos;
  const messung = {}, zufallsfolge = {};
  const bytes = Buffer.alloc(8192);
  globalThis.__stufeD = {
    start(i, platz, mg, params, anker) {
      if (!liste) return;
      if (mg !== 200 || globalThis.policyNet?.blendWeight > 0) throw Error('Muster oder Policy');
      if (!platz) liste.params = {...params};
      x = {i, platz, mg, anker, musterwerte: [], roh: {}};
      liste.kandidaten.push(x);
    },
    term(k, v) {
      if (x) x[k] = v;
      return v;
    },
    gruppe(k, v) {
      if (x) x.roh[k] = (x.roh[k] ?? 0) + v;
      return v;
    },
    tabelle(T, key) {
      const v = T[key];
      if (x) x.musterwerte.push([key, Object.hasOwn(T, key), v ?? 0]);
      return v;
    },
    ende(score) {
      if (x) x.score = score;
      x = null;
    },
    netz(scored) {
      if (liste) liste.netz = scored.__pNetz
        ? liste.kandidaten.map(k => scored.__pNetz[k.i]) : null;
    }
  };
  return {
    messung, zufallsfolge,
    erweitern: kontrolle ? undefined : erweitern,
    zufall: generator => () => {
      const u = generator();
      if (hash) {
        bytes.writeDoubleLE(u, pos);
        zahl++;
        pos += 8;
        if (pos === bytes.length) { hash.update(bytes); pos = 0; }
      }
      return u;
    },
    vorher(t) {
      hash = createHash('sha256');
      zahl = pos = 0;
      liste = !kontrolle && zeiten.includes(t) ? messung[t] = {kandidaten: []} : null;
    },
    nachher(t) {
      zufallsfolge[t] = [zahl, hash.update(bytes.subarray(0, pos)).digest('hex')];
      hash = liste = null;
    }
  };
}

module.exports = {beobachter};
if (require.main === module) {
  const p = JSON.parse(fs.readFileSync(0, 'utf8'));
  const d = beobachter(p.zeiten, p.kontrolle);
  const replay = nachspielen(p, true, d);
  process.stdout.write(JSON.stringify({replay, messung: d.messung, zufallsfolge: d.zufallsfolge}));
}
