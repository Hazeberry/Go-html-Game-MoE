// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Lizenzhinweis in jeder Quelldatei (PolyForm Noncommercial 1.0.0).

   Die Lizenz verlangt, dass jeder, der einen Teil der Software bekommt, auch
   die Zeilen bekommt, die mit „Required Notice:“ beginnen. Geprüft wird:
   jede versionierte Quelldatei (.html, .js, .cjs, .mjs, .py, .sh) trägt genau die Zeile
   aus LICENSE und die SPDX-Kennung, Dateien unter vergleich/ (unverändert
   übernommene Fassungen aus anderen Repos von Hazeberry) die Zeile ihres
   Herkunftsrepos; index.html dazu die Lizenz-URL,
   <link rel="license">, <meta name="author"> und die Kennung (Kommentar
   und Konstante PROJEKT_KENNUNG gleich).

   Aufruf:  node tests/lizenz.js */
'use strict';
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const {test, pruefe, laufeTests} = require('./rahmen');

const wurzel = path.join(__dirname, '..');
const notiz = fs.readFileSync(path.join(wurzel, 'LICENSE'), 'utf8').split('\n')
  .find(z => z.startsWith('Required Notice:'));

/* .cjs fehlte bis zum 22.12.2026, zwei Skripte ohne Hinweis blieben deshalb unbemerkt; .mjs steht vorsorglich hier. */
const istQuelldatei = f => /\.(html|js|cjs|mjs|py|sh)$/.test(f);

test('LICENSE enthält die Zeile „Required Notice:“', () => {
  pruefe(!!notiz, 'Zeile in LICENSE gefunden');
});

test('Auswahl der Quelldateien: auch .cjs und .mjs, keine Daten', () => {
  for (const f of ['index.html', 'a/b.js', 'a/b.cjs', 'a/b.mjs', 'a/b.py', 'a/b.sh']) pruefe(istQuelldatei(f), `${f} wird geprüft`);
  for (const f of ['a/b.json', 'a/b.jsonl', 'a/b.js.txt', 'a/bcjs', 'a/b.md', 'a/b.csv']) pruefe(!istQuelldatei(f), `${f} wird nicht geprüft`);
});

test('jede Quelldatei trägt Required Notice und SPDX-Kennung', () => {
  let dateien;
  try { dateien = execFileSync('git', ['ls-files'], {cwd: wurzel, encoding: 'utf8'}).split('\n'); }
  catch { return {skip: 'git ls-files nicht ausführbar (kein Git-Verzeichnis)'}; }
  dateien = dateien.filter(istQuelldatei);
  pruefe(dateien.length > 0, 'Quelldateien gefunden');
  for (const f of dateien) {
    const t = fs.readFileSync(path.join(wurzel, f), 'utf8');
    if (f.startsWith('vergleich/')) pruefe(/Required Notice: Copyright \(c\) 2026 Hazeberry \(https:\/\/github\.com\/Hazeberry\/[\w.-]+\)/.test(t), `${f}: Required Notice des Herkunftsrepos fehlt`);
    else pruefe(t.includes(notiz), `${f}: Required Notice fehlt`);
    pruefe(t.includes('SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0'), `${f}: SPDX-Kennung fehlt`);
  }
});

test('index.html: Lizenz-URL, Herkunftsangaben, Kennung', () => {
  const t = fs.readFileSync(path.join(wurzel, 'index.html'), 'utf8');
  pruefe(t.includes('https://polyformproject.org/licenses/noncommercial/1.0.0'), 'URL vorhanden');
  pruefe(/<link rel="license" href="https:\/\/polyformproject\.org\/licenses\/noncommercial\/1\.0\.0">/.test(t), '<link rel="license">');
  pruefe(/<meta name="author" content="Hazeberry">/.test(t), '<meta name="author">');
  const kennung = (t.match(/Kennung: (hzb-go-[0-9a-f]{8})/) || [])[1];
  pruefe(!!kennung, 'Kennung im Kopfkommentar');
  pruefe(t.includes(`const PROJEKT_KENNUNG = '${kennung}';`), 'dieselbe Kennung als Konstante im Code');
});

laufeTests('Lizenzhinweis').then(ok => process.exit(ok ? 0 : 1));
