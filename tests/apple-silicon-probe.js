// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Umgebungsprobe für Apple Silicon (docs/apple-silicon-probe.md): Stellungen, Zusammenfassung, Bericht und Workflow. GNU Go ist hier eine Attrappe.

   Aufruf:  node tests/apple-silicon-probe.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const P = require('../auswertung/apple-silicon/probe.js'), SKRIPT = path.join(__dirname, '../auswertung/apple-silicon/probe.js');

test('Stellungen: zwölf feste, je vier ab Zug 211, 261 und 311, überall steht ein Stein als Nächstes', () => {
  const a = P.archiv(), l = P.stellungen(a, 12);
  pruefeGleich(new Set(l.map(s => s.name)).size, 12, 'verschiedene Partien');
  l.forEach((s, k) => { pruefe(s.mc >= P.ZUEGE[k % 3] && s.zuege.length === s.mc, `${s.name}: Zug ${s.mc}`); pruefe(a.get(s.name).zuege.split(' ')[s.mc] !== 'pass', `${s.name}: Stein`); });
});

test('Zusammenfassung: Mediane, Verhältnis je Stellung, geschätztes Budget; Stellungen ohne Suche zählen nicht mit', () => {
  const z = (h, p) => ({heute: {sims: h, ms: 2240}, punkte: {sims: p, ms: 2250}}), o = {budget: 2232, ziel: 2559};
  const w = P.fasse([[z(4000, 2000), z(null, 1)], [z(5118, 1000), z(6000, 3000)]], o);
  pruefeGleich([w.suchpaare, w.ohneSuche, w.heute.sims, w.punkte.sims, w.verhaeltnis, w.budgetFuerZiel, w.punkte.msMax].join(), '4,1,5118,2000,0.5,1116,2250', 'Werte');
  pruefeGleich(P.fasse([[z(null, null)]], o).ohneSuche, 1, 'gar keine Suche');
});

test('Ganzer Aufruf mit kurzem Budget: Bericht entsteht, ohne GNU Go Exit 1; Bericht nennt weder Zug noch Q', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apple-silicon-probe-')), aus = path.join(dir, 'b.json');
  try {
    const r = spawnSync(process.execPath, [SKRIPT, '--aus', aus, '--gnugo', path.join(dir, 'fehlt'), '--budget', '60', '--stellungen', '3', '--gleichzeitig', '1,2'], {encoding: 'utf8', timeout: 120000});
    pruefeGleich(r.status, 1, `Exit ohne GNU Go ${r.stderr}`);
    const e = JSON.parse(fs.readFileSync(aus, 'utf8'));
    pruefeGleich(e.suche.map(s => [s.gleichzeitig, s.suchpaare, s.ohneSuche].join('/')).join(), '1/3/0,2/6/0', 'Umfang');
    for (const s of e.suche) for (const z of s.einzeln.flat()) { pruefeGleich(Object.keys(z).sort().join(), 'heute,name,punkte,zug', 'Felder'); for (const b of ['heute', 'punkte']) { pruefeGleich(Object.keys(z[b]).join(), 'sims,ms', 'Felder je Suche'); pruefe(z[b].ms >= 59, `Budget genutzt: ${z[b].ms}`); } }
    pruefe(r.stdout.includes('GNU Go: fehlt') && r.stdout.includes('| 2 | '), 'Text');
    e.gnugo = {version: 'GNU Go 3.8', gleich: 3, von: 3}; pruefe(P.gnuGut(e), 'drei von drei'); e.gnugo.gleich = 2; pruefe(!P.gnuGut(e), 'zwei von drei');
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
});

test('Bedienfehler: Exit 2', () => {
  for (const a of [[], ['--aus'], ['--aus', 'x', '--budget', '0'], ['--aus', 'x', '--stellungen', '16'], ['--foo', '1']]) pruefeGleich(spawnSync(process.execPath, [SKRIPT, ...a]).status, 2, a.join(' '));
});

test('Workflow: nur von Hand, nur auf main, drei Jobs auf macos-15, kein Schreibzugriff', () => {
  const y = fs.readFileSync(path.join(__dirname, '../.github/workflows/apple-silicon-probe.yml'), 'utf8').replace(/^\s*#.*$/gm, '');
  pruefe(/\non:\n  workflow_dispatch:\n\n/.test(y), 'nur workflow_dispatch'); pruefe(y.includes("if: github.ref == 'refs/heads/main'"), 'nur main');
  pruefe(y.includes('runs-on: macos-15\n') && y.includes('nr: [1, 2, 3]'), 'drei Jobs'); pruefe(/permissions:\n  contents: read\n/.test(y) && !/: write/.test(y), 'nur lesen');
});

laufeTests('Umgebungsprobe Apple Silicon').then(ok => process.exit(ok ? 0 : 1));
