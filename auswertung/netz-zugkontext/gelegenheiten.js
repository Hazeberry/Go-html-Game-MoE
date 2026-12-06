#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Archivrechnung zu docs/netz-zugkontext-messung-vorabfestlegung.md §3: Wie oft gibt es eine
   Gelegenheit für einen Unterschied zwischen netzZugKontext 0 und 1? Eine Gelegenheit ist ein Zug
   mc >= 80 (endspielNetzAb), an dem die KI am Zug ist und der Gegner unmittelbar vorher gepasst hat.
   Nur das Lesen der Zugfolgen, keine Suchpartien. Ob das Netz dort rechnete, steht nicht im Archiv
   (die KI kann vorher passen, §2); gezählt werden Gelegenheiten, keine Eingabeunterschiede.

   mc ist der Index des Zugs in `zuege` (gnugo-duell.js zählt jeden Zug, Pässe eingeschlossen, ab 0).
   Die Farbe am Zug folgt aus `beginnt` und dem Index.

   Aufruf:  node auswertung/netz-zugkontext/gelegenheiten.js [--ab 80] [--json aus.json] name=datei.jsonl.gz ... */
'use strict';
const fs = require('fs'), zlib = require('zlib');

function lies(datei) {
  const roh = fs.readFileSync(datei);
  const text = datei.endsWith('.gz') ? zlib.gunzipSync(roh).toString('utf8') : roh.toString('utf8');
  return text.split('\n').filter(z => z.trim()).map(z => JSON.parse(z));
}

/* Gelegenheiten einer Partie: Liste der mc mit Antwort der KI ('pass' oder Stein). */
function gelegenheitenPartie(p, ab = 80) {
  if (!Array.isArray(p.zuege)) throw new Error(`Partie ${p.nr}: keine Zugfolge`);
  if (p.wirFarbe !== 'S' && p.wirFarbe !== 'W') throw new Error(`Partie ${p.nr}: wirFarbe unlesbar`);
  if (p.beginnt !== 'S' && p.beginnt !== 'W') throw new Error(`Partie ${p.nr}: beginnt unlesbar`);
  const aus = [];
  for (let mc = Math.max(1, ab); mc < p.zuege.length; mc++) {
    const amZug = (mc % 2 === 0) ? p.beginnt : (p.beginnt === 'S' ? 'W' : 'S');
    if (amZug !== p.wirFarbe) continue;
    if (String(p.zuege[mc - 1]).toLowerCase() !== 'pass') continue;
    aus.push({mc, antwort: String(p.zuege[mc]).toLowerCase() === 'pass' ? 'pass' : 'stein',
              /* der Gegner passte auch zwei Züge davor: die KI spielt weiter, während der Gegner wiederholt passt */
              inFolge: mc >= 3 && String(p.zuege[mc - 3]).toLowerCase() === 'pass'});
  }
  return aus;
}

function auswerten(partien, ab = 80) {
  let mitGel = 0, gel = 0, antwortPass = 0, antwortStein = 0, mehrAlsEine = 0, inFolge = 0;
  const erste = [], jePartie = [];
  const nummern = new Set();
  for (const p of partien) {
    if (nummern.has(p.nr)) throw new Error(`Partie ${p.nr} doppelt`);
    nummern.add(p.nr);
    const g = gelegenheitenPartie(p, ab);
    gel += g.length; jePartie.push(g.length);
    inFolge += g.filter(x => x.inFolge).length;
    if (g.length) { mitGel++; erste.push(g[0].mc); }
    if (g.length > 1) mehrAlsEine++;
    for (const x of g) { if (x.antwort === 'pass') antwortPass++; else antwortStein++; }
  }
  const mitte = l => l.length ? (l.length % 2 ? l[(l.length - 1) / 2] : (l[l.length / 2 - 1] + l[l.length / 2]) / 2) : null;
  erste.sort((a, b) => a - b); jePartie.sort((a, b) => a - b);
  const median = mitte(erste);
  return {partien: partien.length, mitGelegenheit: mitGel, anteil: partien.length ? mitGel / partien.length : null,
          mehrAlsEine, gelegenheiten: gel, antwortPass, antwortStein, inFolge,
          jePartieMedian: mitte(jePartie), jePartieMax: jePartie.length ? jePartie[jePartie.length - 1] : null,
          ersteMin: erste.length ? erste[0] : null, ersteMedian: median, ersteMax: erste.length ? erste[erste.length - 1] : null};
}

module.exports = {gelegenheitenPartie, auswerten, lies};

if (require.main === module) {
  const a = process.argv.slice(2);
  let ab = 80, json = null;
  const quellen = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--ab') { ab = +a[++i]; if (!Number.isInteger(ab) || ab < 1) { console.error('--ab: ganze Zahl ≥ 1'); process.exit(2); } }
    else if (a[i] === '--json') json = a[++i];
    else if (/^[^=]+=.+$/.test(a[i])) { const k = a[i].indexOf('='); quellen.push([a[i].slice(0, k), a[i].slice(k + 1)]); }
    else { console.error('Unbekannte Angabe ' + a[i]); process.exit(2); }
  }
  if (!quellen.length) { console.error('Aufruf: gelegenheiten.js [--ab 80] [--json aus.json] name=datei.jsonl.gz ...'); process.exit(2); }
  const crypto = require('crypto');
  const ergebnis = {ab, quellen: {}};
  for (const [name, datei] of quellen) {
    const r = auswerten(lies(datei), ab);
    r.datei = datei; r.sha256 = crypto.createHash('sha256').update(fs.readFileSync(datei)).digest('hex');
    ergebnis.quellen[name] = r;
    const pz = x => (100 * x).toFixed(1).replace('.', ',') + ' %';
    console.log(`${name}: ${r.mitGelegenheit} von ${r.partien} Partien mit Gelegenheit (${pz(r.anteil)}), ${r.mehrAlsEine} mit mehr als einer; ` +
      `${r.gelegenheiten} Gelegenheiten, KI antwortete ${r.antwortPass}× mit Pass, ${r.antwortStein}× mit Stein; ` +
      `erste Gelegenheit Zug ${r.ersteMin} / Median ${r.ersteMedian} / ${r.ersteMax}; je Partie Median ${r.jePartieMedian}, höchstens ${r.jePartieMax}; ` +
      `${r.inFolge} Gelegenheiten, bei denen der Gegner auch zwei Züge davor passte`);
  }
  if (json) fs.writeFileSync(json, JSON.stringify(ergebnis, null, 2) + '\n');
}
