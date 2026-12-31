// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Liest die gesicherten Daten der MCTS-Vertiefung Teil 4.
   Keine neue Suche. index.html wird nur gehasht. */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const REPO = path.join(__dirname, '..', '..');
const DATEN = path.join(REPO, 'docs/daten/mcts-vertiefung-4');

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function htmlSha() {
  return sha256(fs.readFileSync(path.join(REPO, 'index.html')));
}
function csv(name) {
  const zeilen = fs.readFileSync(path.join(DATEN, name), 'utf8').trim().split('\n');
  const kopf = zeilen[0].split(',');
  return zeilen.slice(1).filter(Boolean).map(z => {
    const teile = z.split(',');
    const o = {};
    kopf.forEach((h, i) => { o[h] = teile[i]; });
    return o;
  });
}
function suchen() {
  return zlib.gunzipSync(fs.readFileSync(path.join(DATEN, 'suchen.jsonl.gz'))).toString('utf8').split('\n').filter(Boolean).map(JSON.parse);
}

function vergleich(budget) {
  const zeilen = csv('prior-gegen-mcts.csv').filter(z => +z.budget === budget);
  return {
    n: zeilen.length,
    gleich: zeilen.filter(z => z.gleich === 'true').length,
    priorGleich: zeilen.filter(z => z.priorGleich === 'true').length,
    vor: zeilen.filter(z => z.vorentscheidung === 'true').length
  };
}

function rave() {
  const zeilen = csv('rave-vergleich.csv');
  return {
    n: zeilen.length,
    wechsel: zeilen.filter(z => z.wechsel === 'true').length,
    besuch: zeilen.filter(z => +z.tvBesuch > 1e-12).length
  };
}

function suche(id, budget, seed, skala) {
  return suchen().find(s => s.id === id && s.budget === budget && s.seed === seed && s.mctsValueScale === skala && s.puctC === 1.4 && s.raveEnabled === 1 && s.endspielNetzTop === (id === 'a20s-404' && skala === 1600 ? 0 : 4));
}

module.exports = {htmlSha, csv, suchen, vergleich, rave, suche, DATEN};
