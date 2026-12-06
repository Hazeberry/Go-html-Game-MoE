// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3-Wurzeldiagnose, nachträgliche beschreibende Ergänzung (docs/k3-wurzeldiagnose-vorabfestlegung.md, Nachtrag
   „Gegenrichtung“, auf Hazeberrys Wunsch vom 04.12.2026; nicht vorab festgelegt).

   Die Fuego-Schwelle aus §4 spiegelbildlich: Ein reproduzierter Fall gilt als „besser bewertet“, wenn die mittlere
   Differenz 5200er-Zug minus 2600er-Alternative (Sicht der ziehenden Seite) über +1,0 Punkten liegt und mindestens drei
   der vier gepaarten Seed-Differenzen positiv sind; „schlechter bewertet“ wie in §4; sonst „keine“. Nenner je Schicht:
   reproduzierte Fälle mit vollständigem Fuego-Vergleich.

   node auswertung/k3-wurzeldiagnose-gegenrichtung.js [ROHDATEN.TAR.GZ]   (Standard: Lauf 2) */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const W = require('./k3-wurzeldiagnose');
const {clopperPearson} = require('./kandidaten-orakel/haupt-bericht');

const ROOT = path.resolve(__dirname, '..');
const STANDARD = path.join(ROOT, 'docs/daten/k3-wurzeldiagnose/lauf2/rohdaten.tar.gz');
const AUSWAHL = path.join(ROOT, 'docs/daten/k3-wurzeldiagnose/auswahl.json');

/* werte: [{xWert, yWert}] aus Sicht von 5200; Rückgabe 'besser', 'schlechter' oder 'keine' */
function richtung(werte) {
  const d = werte.map(w => w.xWert - w.yWert), m = d.reduce((a, b) => a + b, 0) / d.length;
  if (m > -W.FEST.fuegoSchwelle && d.filter(v => v > 0).length >= W.FEST.fuegoMinNegativ) return 'besser';
  if (m < W.FEST.fuegoSchwelle && d.filter(v => v < 0).length >= W.FEST.fuegoMinNegativ) return 'schlechter';
  return 'keine';
}
const vollstaendig = fu => !!fu && Array.isArray(fu.werte) && fu.werte.length === W.FEST.fuegoSeeds
  && fu.werte.every(w => Number.isFinite(w.xWert) && Number.isFinite(w.yWert));

function auswerten(datenOrdner, auswahl) {
  const erg = {};
  for (const s of W.SCHICHTEN) {
    const z = {reproduziert: 0, unvollstaendig: 0, nenner: 0, besser: 0, schlechter: 0, keine: 0};
    for (const e of auswahl.partien.filter(p => p.schicht === s)) {
      const d = JSON.parse(fs.readFileSync(path.join(datenOrdner, 'partie-' + e.partie + '.json'), 'utf8'));
      for (const fall of d.d2.faelle) {
        const fu = (d.fuegoWerte || []).find(v => v.fall === fall.fall);
        if (!W.einstufen(fall, fu ? fu.werte : null).reproduziert) continue;
        z.reproduziert++;
        if (!vollstaendig(fu)) { z.unvollstaendig++; continue; }
        z.nenner++;
        const r = richtung(fu.werte);
        z[r]++;
        /* „keine“ aufgeteilt: Mittel innerhalb ±1 Punkt, oder außerhalb ohne drei gleichgerichtete Seeds */
        if (r === 'keine') {
          const d = fu.werte.map(w => w.xWert - w.yWert), m = d.reduce((x, y) => x + y, 0) / d.length;
          (z.keineFaelle || (z.keineFaelle = [])).push({partie: e.partie, zug: fall.zug, differenzen: d, mittel: m,
            positiv: d.filter(v => v > 0).length, negativ: d.filter(v => v < 0).length,
            art: Math.abs(m) <= -W.FEST.fuegoSchwelle ? 'Mittel innerhalb ±1' : 'Mittel außerhalb, Seeds uneinig'});
        }
      }
    }
    for (const k of ['besser', 'schlechter', 'keine'])
      z[k + '95'] = z.nenner ? clopperPearson(z[k], z.nenner, 0.05) : null;
    erg[s] = z;
  }
  return erg;
}

function tabelle(erg) {
  const f = x => (100 * x).toFixed(1).replace('.', ',');
  const zelle = (z, k) => z.nenner ? z[k] + ' = ' + f(z[k] / z.nenner) + ' % [' + f(z[k + '95'][0]) + '; ' + f(z[k + '95'][1]) + ']' : '–';
  const name = {D: 'D (Doppelniederlagen)', G: 'G (geteilte Siege)', S: 'S (Doppelsiege)'};
  return ['| Schicht | Nenner | besser bewertet | schlechter bewertet | keine Schwelle erreicht |',
    '|---|---:|---|---|---|',
    ...W.SCHICHTEN.map(s => '| ' + name[s] + ' | ' + erg[s].nenner + ' | ' + zelle(erg[s], 'besser') + ' | '
      + zelle(erg[s], 'schlechter') + ' | ' + zelle(erg[s], 'keine') + ' |')].join('\n') + '\n';
}

/* Die Fälle ohne Richtung je Schicht: vier Differenzen, Mittel, Zahl positiver und negativer Werte */
function keineTabelle(erg) {
  const f = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2).replace('.', ',');
  const z = ['| Schicht | Partie | Zug | Differenzen X − Y je Seed | Mittel | positiv | negativ | Art |',
    '|---|---:|---:|---|---:|---:|---:|---|'];
  for (const s of W.SCHICHTEN) for (const k of erg[s].keineFaelle || [])
    z.push('| ' + s + ' | ' + k.partie + ' | ' + k.zug + ' | ' + k.differenzen.map(f).join(' ') + ' | ' + f(k.mittel)
      + ' | ' + k.positiv + ' | ' + k.negativ + ' | ' + k.art + ' |');
  return z.join('\n') + '\n';
}

function ausRohdaten(tgz) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-gegenrichtung-'));
  try {
    execFileSync('tar', ['-xzf', tgz, '-C', tmp]);
    return auswerten(path.join(tmp, 'daten'), JSON.parse(fs.readFileSync(AUSWAHL, 'utf8')));
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
}

if (require.main === module) {
  const erg = ausRohdaten(process.argv[2] || STANDARD);
  process.stdout.write(tabelle(erg) + '\n' + keineTabelle(erg) + '\n' + JSON.stringify(erg, null, 1) + '\n');
}
module.exports = {richtung, auswerten, tabelle, keineTabelle, ausRohdaten};
