// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Liest die gesicherten Rohdaten der Untersuchung nach PR #623.
   Keine neue Suche. index.html wird nur gehasht. */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const REPO = path.join(__dirname, '..', '..');
const DATEN = path.join(REPO, 'docs/daten/mcts-nach-623');
const WIEDER = {
  referenz: 'skala-200-puct-1.4',
  'skala-800': 'skala-800-puct-1.4',
  'skala-1600': 'skala-1600-puct-1.4',
  'puct-0.7': 'skala-200-puct-0.7'
};

function sha256(buf) { return crypto.createHash('sha256').update(buf).digest('hex'); }
function liesGz(datei) {
  return zlib.gunzipSync(fs.readFileSync(datei)).toString('utf8').split('\n').filter(Boolean).map(JSON.parse);
}
function anteil(s) {
  const t = s && s.roh && s.roh.anteilTanh;
  if (!t) return 0;
  const v = t['0.99'] != null ? t['0.99'] : t[0.99];
  return Number.isFinite(v) ? v : 0;
}
function gesaettigt(s) { return anteil(s) > 0; }
function mehrheit(zuege) {
  const n = new Map();
  for (const z of zuege) n.set(z, (n.get(z) || 0) + 1);
  for (const [zug, k] of n) if (k >= 2) return zug;
  return null;
}

function ladeKreuz() {
  const alt = liesGz(path.join(REPO, 'docs/daten/mcts-mechanismus/lauf1/suchen.jsonl.gz'));
  const neu = liesGz(path.join(DATEN, 'suchen.jsonl.gz'));
  const kreuz = [];
  for (const z of alt) {
    if (!WIEDER[z.arm] || (z.budget !== 2500 && z.budget !== 10000)) continue;
    kreuz.push(Object.assign({}, z, {arm: WIEDER[z.arm]}));
  }
  for (const z of neu) if (String(z.arm).startsWith('skala-')) kreuz.push(z);
  return kreuz;
}

function skala() {
  const kreuz = ladeKreuz();
  const arme = [...new Set(kreuz.map(z => z.arm))].sort();
  const zeilen = [];
  for (const arm of arme) {
    if (arm === 'skala-200-puct-1.4') continue;
    for (const budget of [2500, 10000]) {
      const z = {
        arm, budget, n: 0,
        refUngesaettigt: 0, refGesaettigt: 0,
        varUngesaettigt: 0, varGesaettigt: 0,
        wechselRefUngesaettigt: 0, wechselRefGesaettigt: 0,
        wechselVarUngesaettigt: 0, wechselVarGesaettigt: 0,
        beideUngesaettigt: 0, wechselBeideUngesaettigt: 0
      };
      for (const s of kreuz.filter(x => x.arm === arm && x.budget === budget)) {
        const r = kreuz.find(x => x.arm === 'skala-200-puct-1.4' && x.stellung === s.stellung && x.budget === budget && x.seed === s.seed);
        if (!r) continue;
        z.n++;
        const anders = s.zug !== r.zug;
        if (gesaettigt(r)) { z.refGesaettigt++; if (anders) z.wechselRefGesaettigt++; }
        else { z.refUngesaettigt++; if (anders) z.wechselRefUngesaettigt++; }
        if (gesaettigt(s)) { z.varGesaettigt++; if (anders) z.wechselVarGesaettigt++; }
        else { z.varUngesaettigt++; if (anders) z.wechselVarUngesaettigt++; }
        if (!gesaettigt(r) && !gesaettigt(s)) { z.beideUngesaettigt++; if (anders) z.wechselBeideUngesaettigt++; }
      }
      zeilen.push(z);
    }
  }
  const ref2500 = kreuz.filter(z => z.arm === 'skala-200-puct-1.4' && z.budget === 2500);
  const gesaettigteReferenz = ref2500.filter(gesaettigt).map(z => ({stellung: z.stellung, seed: z.seed, zug: z.zug, anteil: anteil(z)}));
  return {zeilen, gesaettigteReferenz2500: gesaettigteReferenz, referenz2500: ref2500.length};
}

function budgetwechsel() {
  const kreuz = ladeKreuz();
  const arme = [...new Set(kreuz.map(z => z.arm))].sort();
  return arme.map(arm => {
    let suchwechsel = 0, n = 0;
    const stellungen = [...new Set(kreuz.filter(z => z.arm === arm).map(z => z.stellung))];
    let mehrheitAnders = 0, mehrheitVergleichbar = 0;
    for (const st of stellungen) {
      const a = [1, 2, 3].map(seed => kreuz.find(z => z.arm === arm && z.stellung === st && z.budget === 2500 && z.seed === seed));
      const b = [1, 2, 3].map(seed => kreuz.find(z => z.arm === arm && z.stellung === st && z.budget === 10000 && z.seed === seed));
      for (let i = 0; i < 3; i++) {
        if (!a[i] || !b[i]) continue;
        n++;
        if (a[i].zug !== b[i].zug) suchwechsel++;
      }
      const ma = mehrheit(a.filter(Boolean).map(z => z.zug));
      const mb = mehrheit(b.filter(Boolean).map(z => z.zug));
      if (ma && mb) {
        mehrheitVergleichbar++;
        if (ma !== mb) mehrheitAnders++;
      }
    }
    return {arm, n, suchwechsel, mehrheitAnders, mehrheitVergleichbar};
  });
}

function netz() {
  const erg = JSON.parse(fs.readFileSync(path.join(DATEN, 'fortsetzung-ergebnis.json'), 'utf8'));
  const nachBudget = [];
  for (const budget of [2500, 10000]) {
    for (const st of [...new Set(erg.spaet.map(z => z.stellung))]) {
      const rows = erg.spaet.filter(z => z.budget === budget && z.stellung === st);
      nachBudget.push({
        stellung: st, budget, n: rows.length,
        halbAnders: rows.filter(z => z.zuege.halb !== z.zuege.aus).length,
        ohneAnders: rows.filter(z => z.zuege.ohne !== z.zuege.aus).length,
        nachrueckenAnders: rows.filter(z => z.zuege.standard !== z.zuege.ohne).length,
        listeAnders: rows.filter(z => z.rein.length || z.raus.length).length
      });
    }
  }
  const zwoelf = [];
  for (const z of erg.spaet) {
    if (z.zuege.standard === z.zuege.ohne) continue;
    zwoelf.push({
      stellung: z.stellung, budget: z.budget, seed: z.seed,
      ohneNachruecken: z.zuege.ohne,
      gewonnen: z.zuege.standard,
      nachgerueckt: z.rein,
      verdraengt: z.raus
    });
  }
  return {nachBudget, zwoelf, spaet: erg.spaet.length};
}

function pass422() {
  return JSON.parse(fs.readFileSync(path.join(DATEN, 'pass-422.json'), 'utf8'));
}

function htmlSha() {
  return sha256(fs.readFileSync(path.join(REPO, 'index.html')));
}

module.exports = {skala, budgetwechsel, netz, pass422, htmlSha, gesaettigt, anteil, mehrheit, DATEN};
