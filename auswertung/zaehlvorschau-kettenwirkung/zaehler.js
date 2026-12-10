// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zweitrechnung der Flächenzählung (docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md §5, Prüfung P2).

   Absichtlich OHNE Code aus passregel-lib.js und ohne Aufruf aus index.html: eigene Nachbarschaft aus Zeile und Spalte, Union-Find über die
   leeren Punkte statt Flächenfüllung, eigene Besitzerregel. Die Regel selbst ist die der App (Fläche): Ein Punkt gehört dem Besitzer des Steins,
   der auf ihm steht; ein leerer Punkt gehört einer Farbe, wenn seine zusammenhängende leere Region nur an Steine dieser Farbe grenzt, sonst
   niemandem (neutral). Tote Steine werden vor der Zählung entfernt, ihre Punkte zählen als leer. Stand = Schwarz − Weiß − Komi. */
'use strict';

const BREITE = 19, N = BREITE * BREITE;

/* Nachbarn eines Punkts aus Zeile und Spalte, unabhängig von NEIGHBORS der Engine */
function nachbarn(p) {
  const z = Math.floor(p / BREITE), s = p % BREITE, r = [];
  if (z > 0) r.push(p - BREITE);
  if (z < BREITE - 1) r.push(p + BREITE);
  if (s > 0) r.push(p - 1);
  if (s < BREITE - 1) r.push(p + 1);
  return r;
}
const NACH = Array.from({length: N}, (_, p) => nachbarn(p));

/* Besitzkarte: 1 Schwarz, 2 Weiß, 0 neutral. brett: 361 Werte (0 leer, 1 Schwarz, 2 Weiß); tot: Menge von Punkten */
function besitz(brett, tot, komi) {
  const b = Uint8Array.from(brett);
  for (const p of tot) b[p] = 0;
  const eltern = Int32Array.from({length: N}, (_, i) => i);
  const wurzel = x => { while (eltern[x] !== x) { eltern[x] = eltern[eltern[x]]; x = eltern[x]; } return x; };
  for (let p = 0; p < N; p++) if (!b[p]) for (const q of NACH[p]) if (!b[q]) eltern[wurzel(p)] = wurzel(q);
  const rand = new Map();   /* Wurzel → Bitmaske der angrenzenden Steinfarben (1 Schwarz, 2 Weiß) */
  for (let p = 0; p < N; p++) {
    if (b[p]) continue;
    const w = wurzel(p);
    let m = rand.get(w) || 0;
    for (const q of NACH[p]) if (b[q]) m |= b[q];
    rand.set(w, m);
  }
  const karte = new Int8Array(N);
  let schwarz = 0, weiss = 0, neutral = 0;
  for (let p = 0; p < N; p++) {
    karte[p] = b[p] ? b[p] : (rand.get(wurzel(p)) === 1 ? 1 : rand.get(wurzel(p)) === 2 ? 2 : 0);
    if (karte[p] === 1) schwarz++; else if (karte[p] === 2) weiss++; else neutral++;
  }
  return {karte, schwarz, weiss, neutral, stand: schwarz - weiss - komi, erhalten: schwarz + weiss + neutral === N, region: p => (b[p] ? null : wurzel(p)), brett: b};
}
const wert = f => (f === 1 ? 1 : f === 2 ? -1 : 0);

/* Umstufung einer Kette: Typ A (App lebend) → zusätzlich tot; Typ B (App tot) → wieder lebend. Rückgabe: Stände, Wechselpunkte, Zerlegung, Lokalität */
function kettenwirkung(brett, totApp, kette, typ, komi) {
  const k = new Set(kette), nach = new Set(totApp);
  for (const p of kette) { if (typ === 'A') nach.add(p); else nach.delete(p); }
  const vor = besitz(brett, totApp, komi), nachher = besitz(brett, nach, komi);
  const wechsel = [];
  let steine = 0, gebiet = 0;
  for (let p = 0; p < N; p++) {
    if (vor.karte[p] === nachher.karte[p]) continue;
    const d = wert(nachher.karte[p]) - wert(vor.karte[p]);
    wechsel.push(p);
    if (k.has(p)) steine += d; else gebiet += d;
  }
  /* Lokalität: Wechsel nur auf Punkten der Kette oder in der leeren Region (im Brett mit entfernter Kette), die die Kette enthält */
  const ohneK = typ === 'A' ? nachher : vor;
  const regionK = ohneK.region(kette[0]);
  const lokal = wechsel.every(p => k.has(p) || ohneK.region(p) === regionK);
  return {vor: vor.stand, nach: nachher.stand, u: nachher.stand - vor.stand, wechsel, steine, gebiet, zerlegungGleichU: steine + gebiet === nachher.stand - vor.stand,
          erhalten: vor.erhalten && nachher.erhalten, lokal, karteVor: vor.karte, karteNach: nachher.karte};
}

module.exports = {besitz, kettenwirkung, N};
