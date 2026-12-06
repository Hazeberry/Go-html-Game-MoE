#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Kennung eines Teillaufs der netzZugKontext-Messung (docs/netz-zugkontext-messung-vorabfestlegung.md §4 und §7):
   Name des Teils, Commit und SHA-256 der drei Engine-Blöcke der index.html, mit der gespielt wurde. Der Bericht
   verlangt für jeden Teil dieselbe Kennung.

   Aufruf:  node auswertung/netz-zugkontext/meta.js <teil> <commit> [index.html]  > meta-<teil>.json */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

function bloecke(html) {
  const aus = {};
  for (const id of ['shared-go-logic', 'worker-ai', 'policy-net']) {
    const m = new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`).exec(html);
    aus[id] = m ? crypto.createHash('sha256').update(m[1]).digest('hex') : null;
  }
  return aus;
}
module.exports = {bloecke};

if (require.main === module) {
  const [teil, commit, datei] = process.argv.slice(2);
  if (!teil || !/^[0-9a-f]{40}$/.test(commit || '')) { console.error('Aufruf: meta.js <teil> <commit (40 Hex)> [index.html]'); process.exit(2); }
  const html = fs.readFileSync(datei || path.join(__dirname, '..', '..', 'index.html'), 'utf8');
  process.stdout.write(JSON.stringify({teil, commit, bloecke: bloecke(html)}) + '\n');
}
