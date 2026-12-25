// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten (docs/eigene-freiheiten-vorabfestlegung.md §4): Zugarten, Paararten und ihre Häufigkeiten. Reine Rechnung.

   Die Art eines Zugs hängt an den verschiedenen eigenen Ketten, die VOR dem Zug waagrecht oder senkrecht an das Feld grenzen: ab zwei verbindet er, bei einer
   ist er angeschlossen, ohne ist er lose. Brett wie in der Messlatte: Uint8Array(361) mit 0 leer, 1 Schwarz, 2 Weiß. */
'use strict';
const M = require('../bewertung-messlatte/material.js');

const ZUGARTEN = ['verbindend', 'angeschlossen', 'lose'];
const PAARARTEN = ['verbindend gegen angeschlossen', 'verbindend gegen lose', 'angeschlossen gegen lose', 'gleiche Art'];

/* ── Angrenzende eigene Ketten ──────────────────────────────────────────── */
/* Läuft von jedem eigenen Nachbarstein aus die ganze Kette ab. Ein Nachbar, der schon dazugehört, zählt nicht noch einmal. */
function angrenzendeKetten(brett, feld, farbe) {
  const gesehen = new Set();
  let ketten = 0;
  for (const nachbar of M.NACHBARN[feld]) {
    if (brett[nachbar] !== farbe || gesehen.has(nachbar)) continue;
    ketten++;
    const offen = [nachbar];
    gesehen.add(nachbar);
    while (offen.length) for (const n of M.NACHBARN[offen.pop()]) if (brett[n] === farbe && !gesehen.has(n)) { gesehen.add(n); offen.push(n); }
  }
  return ketten;
}
/* Zweite Zählung für die Gültigkeit, absichtlich anders gebaut: Sie zerlegt das ganze Brett zeilenweise in Ketten und zählt die verschiedenen Kettennamen
   neben dem Feld. Die Nachbarn kommen aus Reihe und Spalte, nicht aus der Tabelle der ersten Zählung. */
function angrenzendeKettenZweitens(brett, feld, farbe) {
  const eltern = Array.from({length: 361}, (_, i) => i), name = i => { while (eltern[i] !== i) i = eltern[i]; return i; };
  const eigen = (x, y) => x >= 0 && x < 19 && y >= 0 && y < 19 && brett[19 * y + x] === farbe;
  for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) {
    if (!eigen(x, y)) continue;
    if (eigen(x - 1, y)) eltern[name(19 * y + x)] = name(19 * y + x - 1);
    if (eigen(x, y - 1)) eltern[name(19 * y + x)] = name(19 * (y - 1) + x);
  }
  const x = feld % 19, y = Math.floor(feld / 19);
  return new Set([[x, y - 1], [x + 1, y], [x, y + 1], [x - 1, y]].filter(([a, b]) => eigen(a, b)).map(([a, b]) => name(19 * b + a))).size;
}
const zugart = ketten => ketten >= 2 ? 'verbindend' : ketten === 1 ? 'angeschlossen' : 'lose';

/* ── Paararten ──────────────────────────────────────────────────────────── */
const paarart = (a, b) => a === b ? 'gleiche Art' : ZUGARTEN.filter(x => x === a || x === b).join(' gegen ');
/* V: genau ein Zug verbindet. Alles andere ist der Rest R, auch ein Paar aus zwei verbindenden Zügen. */
const istV = art => art === 'verbindend gegen angeschlossen' || art === 'verbindend gegen lose';

/* Häufigkeiten über Entscheidungen [{arten, paare}]: arten je Kandidat, paare als [i, j]. Welcher Zug eines Paars nach KataGo der bessere ist, kommt hier
   absichtlich nicht an, die Vorzählung soll es nicht zeigen (§8). */
function zaehle(entscheidungen) {
  const kandidaten = Object.fromEntries(ZUGARTEN.map(a => [a, 0])), paare = Object.fromEntries(PAARARTEN.map(a => [a, 0])), mit = {Paar: 0, V: 0, R: 0, 'V und R': 0, K_verb: 0, K_lose: 0};
  for (const e of entscheidungen) {
    const da = new Set();
    for (const a of e.arten) kandidaten[a]++;
    for (const [i, j] of e.paare) { const a = paarart(e.arten[i], e.arten[j]); paare[a]++; da.add(a); }
    const v = [...da].some(istV), r = [...da].some(a => !istV(a)), gleich = da.has('gleiche Art');
    if (da.size) mit.Paar++;
    if (v) mit.V++;
    if (r) mit.R++;
    if (v && r) mit['V und R']++;
    if (da.has('verbindend gegen angeschlossen') && gleich) mit.K_verb++;
    if (da.has('angeschlossen gegen lose') && gleich) mit.K_lose++;
  }
  return {entscheidungen: entscheidungen.length, kandidaten, paare, mit};
}

module.exports = {ZUGARTEN, PAARARTEN, angrenzendeKetten, angrenzendeKettenZweitens, zugart, paarart, istV, zaehle};
