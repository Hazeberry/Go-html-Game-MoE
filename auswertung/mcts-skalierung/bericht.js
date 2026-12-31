// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Bericht zur explorativen MCTS-Diagnose. Liest nur die Rohdaten des Laufs.
   Aufruf: node auswertung/mcts-skalierung/bericht.js ORDNER */
'use strict';
const fs = require('fs');
const path = require('path');

function lies(ordner) {
  const zeilen = fs.readFileSync(path.join(ordner, 'suchen.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
  return {
    manifest: JSON.parse(fs.readFileSync(path.join(ordner, 'manifest.json'), 'utf8')),
    stellungen: zeilen.filter(z => z.art === 'stellung'),
    suchen: zeilen.filter(z => z.art === 'suche')
  };
}

function median(xs) {
  const a = xs.filter(Number.isFinite).slice().sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function mehrheit(xs) {
  const z = new Map();
  for (const x of xs) z.set(x, (z.get(x) || 0) + 1);
  return [...z.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))[0];
}

function bericht(ordner) {
  const d = lies(ordner);
  const budgets = d.manifest.budgets;
  const zeilen = [];
  zeilen.push('# MCTS-Skalierung, explorative Diagnose');
  zeilen.push('');
  zeilen.push('Kein formaler Messlauf und kein Urteil über eine Spieländerung. Engine unverändert, `index.html` SHA-256 `' + d.manifest.htmlSha256 + '`.');
  zeilen.push('');
  zeilen.push('Maschine: ' + (d.manifest.maschine.cpu || 'unbekannt') + ', Node ' + d.manifest.maschine.node + '.');
  zeilen.push('');
  zeilen.push('## Kandidaten und unabhängige Bewertung');
  zeilen.push('');
  zeilen.push('| Stellung | Phase | Farbe | GNU Go | Rang in der Kandidatenliste | in den 16 Wurzelkindern | Spearman Engine/GNU Go |');
  zeilen.push('|---|---|---|---|---:|---|---:|');
  for (const s of d.stellungen) {
    const g = s.gnugo || {};
    const best = g.besterLegal ? g.besterLegal.zug : 'kein Steinzug';
    const suche = d.suchen.find(x => x.stellung === s.id && x.seed === d.manifest.seeds[0] && x.budget === d.manifest.budgets[0]);
    const rang = best !== 'kein Steinzug' && suche ? suche.kandidaten.indexOf(best) + 1 : 0;
    const rho = g.spearmanEngineGnugo;
    zeilen.push('| ' + s.id + ' | ' + s.phase + ' | ' + s.farbe + ' | ' + best + ' | ' +
      (rang ? rang + ' von ' + suche.kandidaten.length : '—') + ' | ' +
      (g.besterInKindern == null ? '—' : (g.besterInKindern ? 'ja' : 'nein')) + ' | ' +
      (rho == null ? '—' : rho.toFixed(2)) + ' |');
  }
  zeilen.push('');
  zeilen.push('## Suche je Budget');
  zeilen.push('');
  zeilen.push('| Budget | Suchen | gleiche Zugwahl über die Seeds | Median Anteil des gewählten Zugs | Median Tiefe | Median ms/Sim | Median Q | Median GNU-Go-Stand nach dem Zug |');
  zeilen.push('|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const b of budgets) {
    const rows = d.suchen.filter(s => s.budget === b);
    let stabil = 0, gruppen = 0;
    for (const st of d.stellungen) {
      const zuege = rows.filter(s => s.stellung === st.id).map(s => s.zug);
      if (!zuege.length) continue;
      gruppen++;
      if (new Set(zuege).size === 1) stabil++;
    }
    zeilen.push('| ' + b + ' | ' + rows.length + ' | ' + stabil + '/' + gruppen + ' | ' +
      fmt(median(rows.map(s => s.anteil)), 2) + ' | ' +
      fmt(median(rows.map(s => s.tiefe)), 1) + ' | ' +
      fmt(median(rows.map(s => s.msJeSim)), 3) + ' | ' +
      fmt(median(rows.map(s => s.gewaehltQ)), 3) + ' | ' +
      fmt(median(rows.map(s => s.gnugoNachZug)), 1) + ' |');
  }
  zeilen.push('');
  zeilen.push('## Zugwechsel gegenüber dem nächstkleineren Budget');
  zeilen.push('');
  zeilen.push('Je Stellung und Seed: anderer Zug als beim vorherigen Budget. Dazu der Median des GNU-Go-Stands nach dem gewählten Zug, nur wo der Zug unter den 16 Wurzelkindern bewertet wurde.');
  zeilen.push('');
  zeilen.push('| von | nach | andere Züge |');
  zeilen.push('|---:|---:|---:|');
  for (let i = 1; i < budgets.length; i++) {
    const a = budgets[i - 1], b = budgets[i];
    let anders = 0, n = 0;
    for (const s of d.suchen.filter(x => x.budget === b)) {
      const vor = d.suchen.find(x => x.stellung === s.stellung && x.seed === s.seed && x.budget === a);
      if (!vor) continue;
      n++;
      if (vor.zug !== s.zug) anders++;
    }
    zeilen.push('| ' + a + ' | ' + b + ' | ' + anders + '/' + n + ' |');
  }
  zeilen.push('');
  zeilen.push('## Je Stellung, Seed 1');
  zeilen.push('');
  zeilen.push('| Stellung | ' + budgets.join(' | ') + ' |');
  zeilen.push('|---|' + budgets.map(() => '---').join('|') + '|');
  for (const st of d.stellungen) {
    const zellen = budgets.map(b => {
      const s = d.suchen.find(x => x.stellung === st.id && x.seed === 1 && x.budget === b);
      return s ? s.zug + ' Q ' + fmt(s.gewaehltQ, 2) : '—';
    });
    zeilen.push('| ' + st.id + ' | ' + zellen.join(' | ') + ' |');
  }
  zeilen.push('');
  const text = zeilen.join('\n') + '\n';
  fs.writeFileSync(path.join(ordner, 'bericht.md'), text);
  return text;
}

function fmt(v, n) {
  return v == null || !Number.isFinite(v) ? '—' : v.toFixed(n);
}

module.exports = {bericht, lies, median, mehrheit};

if (require.main === module) {
  const ordner = process.argv[2];
  if (!ordner) { console.error('Aufruf: node auswertung/mcts-skalierung/bericht.js ORDNER'); process.exit(2); }
  process.stdout.write(bericht(ordner));
}
