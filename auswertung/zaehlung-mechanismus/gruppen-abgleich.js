// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Warum 71 und 10 Ketten, aber 76 und 8 Gruppen? (docs/zaehlung-mechanismus.md §6.7)
   Stellt je Stellung die gespeicherten Gruppen aus docs/daten/passregel-vorsprung/lauf-42340940626/vorsprung.zip neben die gespeicherten Ketten aus
   docs/daten/zaehlung-mechanismus/mech.json. Rechnet nichts neu.
   Aufruf: node auswertung/zaehlung-mechanismus/gruppen-abgleich.js <entpackte vorsprung.json> */
'use strict';
const fs = require('fs'), path = require('path');
const lies = d => JSON.parse(fs.readFileSync(d, 'utf8'));
const einheiten = lies(process.argv[2]).schritt2.flaeche.zerlegt;
const ketten = new Map(lies(path.join(__dirname, '..', '..', 'docs', 'daten', 'zaehlung-mechanismus', 'mech.json')).out.filter(r => r.V).map(r => [r.schluessel, r]));
const zahl = l => `${l.length} (${l.reduce((s, x) => s + x.steine, 0)} Steine)`, summe = {}, gleich = {mit: 0, nur: 0}, verschieden = {mit: 0, nur: 0};
if (einheiten.length !== ketten.size || einheiten.some(e => !ketten.has(e.schluessel))) throw new Error('Die Stellungen beider Dateien stimmen nicht überein');
for (const e of einheiten) {
  const r = ketten.get(e.schluessel), a = e.gruppen.filter(g => g.richtung === 'nur Tot-Liste tot'), b = e.gruppen.filter(g => g.richtung === 'nur Vorschau tot');
  for (const [k, l] of [['Gruppen A', a], ['Gruppen B', b], ['Ketten A', r.A], ['Ketten B', r.B]]) summe[k] = (summe[k] || 0) + l.length;
  if (zahl(a) === zahl(r.A) && zahl(b) === zahl(r.B)) { gleich[e.variante]++; continue; }
  verschieden[e.variante]++;
  console.log(`${e.schluessel}, Variante „${e.variante}“: Gruppen A ${zahl(a)}, B ${zahl(b)}; Ketten A ${zahl(r.A)}, B ${zahl(r.B)}`);
}
console.log('Gleich je Variante:', JSON.stringify(gleich), 'verschieden:', JSON.stringify(verschieden), 'Summen:', JSON.stringify(summe));
