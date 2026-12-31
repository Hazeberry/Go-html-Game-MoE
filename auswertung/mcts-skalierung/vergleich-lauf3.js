// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Vergleich von Lauf 2 und Lauf 3 für die Stellung nach dem Gegnerpass.
   Liest nur die Rohdaten. Aufruf:
   node auswertung/mcts-skalierung/vergleich-lauf3.js */
'use strict';
const fs = require('fs');
const path = require('path');

const WURZEL = path.join(__dirname, '..', '..');
const ID = 's29900001-z361';

function lies(ordner) {
  return fs.readFileSync(path.join(ordner, 'suchen.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse)
    .filter(z => z.art === 'suche' && z.stellung === ID);
}

function qspan(kinder) {
  const qs = kinder.filter(k => k.N > 0 && k.Q != null).map(k => k.Q);
  if (!qs.length) return null;
  return Math.max(...qs) - Math.min(...qs);
}

function kind(suche, zug) {
  return suche.kinder.find(k => k.zug === zug) || null;
}

function vergleich() {
  const a = lies(path.join(WURZEL, 'docs/daten/mcts-skalierung/lauf2'));
  const b = lies(path.join(WURZEL, 'docs/daten/mcts-skalierung/lauf3'));
  const zeilen = [];
  zeilen.push('# Lauf 3 gegen Lauf 2, `s29900001-z361`');
  zeilen.push('');
  zeilen.push('Lauf 3 behält nach dem Pass `lastMove` 214. Lauf 2 setzte `lastMove` auf −1. Beide Läufe übergeben denselben Zugkontext: `gegnerPasste` wahr, `gegnerzug` −1, `eigenerVorzug` 214.');
  zeilen.push('');
  zeilen.push('## Kandidaten und Wurzelkinder, Budget 100');
  zeilen.push('');
  zeilen.push('| Seed | Kandidatenreihenfolge | Wurzelkinder Lauf 2 | Wurzelkinder Lauf 3 |');
  zeilen.push('|---:|---|---|---|');
  for (const seed of [1, 2, 3]) {
    const x = a.find(s => s.budget === 100 && s.seed === seed);
    const y = b.find(s => s.budget === 100 && s.seed === seed);
    const gleich = JSON.stringify(x.kandidaten) === JSON.stringify(y.kandidaten);
    zeilen.push('| ' + seed + ' | ' + (gleich ? 'gleich' : 'ab Rang ' + (x.kandidaten.findIndex((z, i) => z !== y.kandidaten[i]) + 1)) +
      ' | ' + x.kinderStart.map(k => k.zug).join(' ') + ' | ' + y.kinderStart.map(k => k.zug).join(' ') + ' |');
  }
  zeilen.push('');
  zeilen.push('## Prior, Seed 1, Budget 100');
  zeilen.push('');
  zeilen.push('| Zug | Prior Lauf 2 | Prior Lauf 3 |');
  zeilen.push('|---|---:|---:|');
  const s1a = a.find(s => s.budget === 100 && s.seed === 1);
  const s1b = b.find(s => s.budget === 100 && s.seed === 1);
  for (const zug of ['T18', 'H14', 'F13', 'B9', 'C16', 'H11']) {
    const pa = s1a.kinderStart.find(k => k.zug === zug);
    const pb = s1b.kinderStart.find(k => k.zug === zug);
    zeilen.push('| ' + zug + ' | ' + (pa ? pa.P : 'nicht unter den 16') + ' | ' + (pb ? pb.P : 'nicht unter den 16') + ' |');
  }
  zeilen.push('');
  zeilen.push('## Zugwahl, Besuche und ungerundetes Q');
  zeilen.push('');
  zeilen.push('| Budget | Seed | Zug Lauf 2 | Zug Lauf 3 | T18 N Lauf 2 | T18 N Lauf 3 | T18 Q Lauf 2 | T18 Q Lauf 3 | Q-Spanne Lauf 2 | Q-Spanne Lauf 3 |');
  zeilen.push('|---:|---:|---|---|---:|---:|---:|---:|---:|---:|');
  const budgets = [...new Set(b.map(s => s.budget))].sort((x, y) => x - y);
  for (const budget of budgets) {
    for (const seed of [1, 2, 3]) {
      const x = a.find(s => s.budget === budget && s.seed === seed);
      const y = b.find(s => s.budget === budget && s.seed === seed);
      const tx = kind(x, 'T18'), ty = kind(y, 'T18');
      zeilen.push('| ' + budget + ' | ' + seed + ' | ' + x.zug + ' | ' + y.zug + ' | ' +
        tx.N + ' | ' + ty.N + ' | ' + tx.Q + ' | ' + ty.Q + ' | ' + qspan(x.kinder) + ' | ' + qspan(y.kinder) + ' |');
    }
  }
  zeilen.push('');
  const anders = b.filter(y => {
    const x = a.find(s => s.budget === y.budget && s.seed === y.seed);
    return x.zug !== y.zug;
  }).length;
  zeilen.push('Zugwechsel zwischen Lauf 2 und Lauf 3: ' + anders + ' von ' + b.length + '.');
  zeilen.push('');
  return zeilen.join('\n');
}

module.exports = {vergleich};

if (require.main === module) {
  const text = vergleich();
  const ziel = path.join(WURZEL, 'docs/daten/mcts-skalierung/lauf3/vergleich.md');
  fs.writeFileSync(ziel, text);
  process.stdout.write(text);
}
