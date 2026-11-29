// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
const fs = require('node:fs');
const {praefixe} = require('./k3-zug100');
const {gepaart} = require('./kandidaten-orakel/haupt-bericht');

const archive = praefixe();
const id = p => p.seed + '/' + p.nr;
const visits = 16;
function moves(p) {
  return p.zuege.map((m, i) => [i % 2 ? 'W' : 'B',
    m === -1 ? 'pass' : 'ABCDEFGHJKLMNOPQRST'[m % 19] + (19 - Math.floor(m / 19))]);
}
function main() {
  const [mode, half, input] = process.argv.slice(2);
  if (mode === 'bericht') {
    const rows = fs.readFileSync(half, 'utf8').trimEnd().split('\n').concat(
      fs.readFileSync(input, 'utf8').trimEnd().split('\n')).map(JSON.parse);
    if (rows.length !== archive.length) throw Error('Unvollständiges Archiv');
    const blocks = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i], p = archive[i];
      if (row.id !== id(p) || row.brett !== p.brett || row.visits !== visits ||
          !Number.isFinite(row.blackLead)) throw Error('Ungültiger Einzelwert ' + id(p));
      if (i % 10 === 0) blocks.push(0);
      blocks[blocks.length - 1] += row.blackLead * (p.armSchwarz === 'B' ? 1 : -1) / 10;
    }
    console.log(JSON.stringify({stellungen: rows.length, seedbloecke: blocks.length,
      punkteAusSichtB: gepaart(blocks, 0.05)}, null, 2));
    return;
  }
  if (!['1','2'].includes(half)) throw Error('Hälfte 1 oder 2 angeben');
  const positions = half === '1' ? archive.slice(0, 620) : archive.slice(620);
  if (mode === 'anfragen') {
    for (const p of positions) console.log(JSON.stringify({id: id(p), boardXSize: 19, boardYSize: 19,
      rules: 'chinese', komi: 7.5, moves: moves(p), analyzeTurns: [100], maxVisits: visits}));
  } else if (mode === 'sichern') {
    const lines = fs.readFileSync(input, 'utf8').trimEnd().split('\n').map(JSON.parse);
    const answers = new Map(lines.map(r => [r.id, r]));
    if (lines.length !== positions.length || answers.size !== positions.length) throw Error('Anzahl Antworten');
    for (const p of positions) {
      const r = answers.get(id(p)), root = r?.rootInfo;
      if (r?.turnNumber !== 100 || r.isDuringSearch !== false || root?.currentPlayer !== 'B' ||
          root.visits !== visits || !Number.isFinite(root.scoreLead)) throw Error('Ungültige Antwort ' + id(p));
      console.log(JSON.stringify({id: id(p), brett: p.brett, visits, blackLead: root.scoreLead}));
    }
  } else throw Error('anfragen, sichern oder bericht erwartet');
}
main();
