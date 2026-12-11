// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stellungen der Tests zu resignKomi (tests/resign-komi.js und tests/resign-komi-szenarien.js), keine Suite.
   Jede Stellung ist so gebaut, dass im Zweig „alle legalen Züge todgeboren“ der Benson-Filter ALLE legalen Züge der ziehenden Farbe verwirft:
   Die besitzende Seite hat eine große Kette mit zwei Augen zu je zwei Punkten, die andere Seite füllt ihren Teil mit Steinen und lässt ein einzelnes
   Auge (dort ist ein Zug Selbstmord, also nicht legal). Die Grenze zwischen beiden Seiten ist eine Spalte; wo sie liegt, bestimmt die Rohfläche
   (estimateArea), `k` Punkte der Grenzspalte feinen den Rückstand auf 2 Punkte genau. `rueckstand(E, board, farbe)` gibt Rohfläche fremd − eigen aus Sicht der Farbe zurück (positiv: die Farbe liegt hinten). */
'use strict';
const N = 361, B = 19;
const idx = (x, y) => y * B + x;
/* Schwarz links (Spalten 0 bis gx−1), Weiß rechts (Spalten gx bis 18). Augen: Schwarz zwei Punkte oben links (0,0)-(1,0) und zwei unten links
   (0,18)-(1,18); Weiß ein einzelnes Auge (18,0) (ein zweites wäre ein legaler Zug für Weiß). `extraWeiss` verschiebt zusätzlich einzelne Punkte der Grenzspalte nach Weiß. */
function schwarzLinks(gx, k = 0) {
  const b = new Uint8Array(N);
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) b[idx(x, y)] = x < gx ? 1 : 2;
  for (let y = 1; y <= k; y++) b[idx(gx, y)] = 1;   /* k Punkte der Grenzspalte gehen an Schwarz: je Punkt 2 Punkte Unterschied */
  for (const p of [idx(0, 0), idx(1, 0), idx(0, 18), idx(1, 18), idx(18, 0)]) b[p] = 0;
  return b;
}
const tausche = b => Uint8Array.from(b, c => (c === 1 ? 2 : c === 2 ? 1 : 0));
/* Rohfläche fremd − eigen aus Sicht von `farbe`: positiv heißt, die Farbe liegt hinten */
const rueckstand = (E, b, farbe) => E.estimateArea(b, 3 - farbe) - E.estimateArea(b, farbe);
/* Stellung, in der Weiß (rechts, zieht) um `d` Punkte hinten liegt (d ungerade); null, wenn es keine gibt */
function weissHinten(E, d) {
  for (let gx = 1; gx < B - 1; gx++) for (let k = 0; k < 17; k++) { const b = schwarzLinks(gx, k); if (rueckstand(E, b, 2) === d) return b; }
  return null;
}
function stellungen(E) {
  const w5 = weissHinten(E, 5), w1 = weissHinten(E, 1), v5 = weissHinten(E, -5);   /* v5: Weiß führt ohne Komi um 5 */
  const aus = [];
  if (w5) aus.push({name: 'Weiß 5 hinten', board: w5, farbe: 2});
  if (w1) aus.push({name: 'Weiß 1 hinten', board: w1, farbe: 2});
  if (w5) aus.push({name: 'Schwarz 5 hinten (farbvertauscht)', board: tausche(w5), farbe: 1});
  if (w1) aus.push({name: 'Schwarz 1 hinten (farbvertauscht)', board: tausche(w1), farbe: 1});
  /* Führung ohne Komi (zurueck ist falsch): die Grenze des Eingriffs. Schwarz führt um 5 und liegt mit Komi 7,5 hinten, gibt aber nicht auf. */
  if (v5) aus.push({name: 'Weiß 5 vorn', board: v5, farbe: 2});
  if (v5) aus.push({name: 'Schwarz 5 vorn (farbvertauscht)', board: tausche(v5), farbe: 1});
  return aus;
}
module.exports = {schwarzLinks, tausche, rueckstand, weissHinten, stellungen, idx, N};
