// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Wählt die erweiterte Stichprobe nach docs/mcts-mechanismus-auswahl.md.
   Keine Suche. Aufruf: node auswertung/mcts-mechanismus/auswahl.js --aus DATEI */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const S = require('../mcts-skalierung/lauf.js');
const L = require('./lauf.js');

const WURZEL = path.join(__dirname, '..', '..');
const ARCHIV = path.join(WURZEL, 'docs/daten/eigene-freiheiten/messung-lauf1/partien.jsonl.gz');
const PHASE = ['Eröffnung', 'Mittelspiel', 'Mittelspiel', 'Übergang', 'Endspiel'];
const HALB = [21, 81, 161, 241, 281];

function partien() {
  return zlib.gunzipSync(fs.readFileSync(ARCHIV)).toString('utf8').split('\n').filter(Boolean).map(JSON.parse)
    .sort((a, b) => a.seed - b.seed || a.nr - b.nr);
}

function auswahl() {
  const E = L.ladeKI(false);
  const genommen = [];
  const ausfall = [];
  for (const p of partien()) {
    if (p.seed === 29900000 && p.nr === 1) continue;
    if (p.seed === 29900001 && p.nr === 2) continue;
    if (!p.zuege || p.zuege.length < 280) continue;
    const rest = p.seed % 5;
    let halb = HALB[rest];
    let st = null, grund = null;
    for (let d = 0; d <= 8; d++) {
      const h = halb + d;
      if (h > p.zuege.length) { grund = 'Halbzug außerhalb'; break; }
      if (String(p.zuege[h - 1]).toUpperCase() === 'PASS') { grund = 'Pass'; continue; }
      try {
        st = S.stellung(E, {seed: p.seed, nr: p.nr, halbzug: h, phase: PHASE[rest]});
        halb = h;
        break;
      } catch (e) {
        grund = e.message;
        st = null;
      }
    }
    if (!st) { ausfall.push({seed: p.seed, nr: p.nr, grund}); continue; }
    const wert = E.evaluateBoard(st.board, st.farbe, st.caps);
    genommen.push({
      seed: p.seed, nr: p.nr, halbzug: halb, phase: PHASE[rest], id: st.id,
      farbe: st.farbeName, evaluateBoard: wert,
      lage: Math.abs(wert) < 40 ? 'ausgeglichen' : 'entschieden'
    });
    if (genommen.length === 40) break;
  }
  return {regel: 'docs/mcts-mechanismus-auswahl.md', zahl: genommen.length, stellungen: genommen, ausfall};
}

module.exports = {auswahl};

if (require.main === module) {
  const i = process.argv.indexOf('--aus');
  const aus = i >= 0 ? process.argv[i + 1] : null;
  if (!aus) { console.error('Aufruf: node auswertung/mcts-mechanismus/auswahl.js --aus DATEI'); process.exit(2); }
  const text = JSON.stringify(auswahl(), null, 2) + '\n';
  fs.writeFileSync(aus, text);
  process.stdout.write(text);
}
