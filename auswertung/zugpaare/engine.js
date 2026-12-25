// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md): evaluateBoard in sechs Teilen (§4 Frage 3) und ihre Gegenproben (§6 Nr. 5 und 6).

   Suche und Rollouts kommen unverändert aus auswertung/bewertung-messlatte/engine.js. */
'use strict';
const M = require('../bewertung-messlatte/material.js');

/* Steine und Summe der Freiheiten aller Ketten je Farbe, unabhängig von der Engine gezählt */
function zaehleKetten(brett) {
  const gesehen = new Uint8Array(M.N), steine = {1: 0, 2: 0}, freiheiten = {1: 0, 2: 0};
  for (let i = 0; i < M.N; i++) {
    const c = brett[i];
    if (!c || gesehen[i]) continue;
    const kette = [i], frei = new Set(); gesehen[i] = 1;
    for (let k = 0; k < kette.length; k++) for (const n of M.NACHBARN[kette[k]]) {
      if (!brett[n]) frei.add(n); else if (brett[n] === c && !gesehen[n]) { gesehen[n] = 1; kette.push(n); }
    }
    steine[c] += kette.length; freiheiten[c] += frei.size;
  }
  return {steine, freiheiten};
}
/* Wert und Teile aus Sicht von seite, Reihenfolge wie TEILE in fragen.js: Gefangene, Steine, eigene Freiheiten, gegnerische Freiheiten, Übertragung, Benson */
function zerlege(E, brett, gefangen, seite) {
  const P = E.PARAMS, alt = {deathTransfer: P.deathTransfer, bensonEval: P.bensonEval}, wert = () => E.evaluateBoard(brett, seite, gefangen), heute = wert(), g = 3 - seite;
  let ohneUebertragung, ohneBeides;
  try { P.deathTransfer = 0; ohneUebertragung = wert(); P.bensonEval = 0; ohneBeides = wert(); } finally { Object.assign(P, alt); }
  const {steine, freiheiten} = zaehleKetten(brett);
  return {heute, teile: [20 * (gefangen[seite] - gefangen[g]), 5 * (steine[seite] - steine[g]), 3 * freiheiten[seite], -3 * freiheiten[g], heute - ohneUebertragung, ohneUebertragung - ohneBeides]};
}
const summeStimmt = ({heute, teile}) => teile.reduce((a, b) => a + b, 0) === heute;
/* §6 Nr. 6: Farben getauscht, Seite festgehalten. Gefangene, Steine, Übertragung und Benson wechseln das Vorzeichen, die beiden Freiheitsteile tauschen dabei die Rollen. */
const tauschStimmt = (a, b) => [0, 1, 4, 5].every(i => a[i] === -b[i]) && a[2] === -b[3] && a[3] === -b[2] && [...a, ...b].every(Number.isFinite);
const farbtausch = (E, brett, gefangen, seite) => tauschStimmt(zerlege(E, brett, gefangen, seite).teile, zerlege(E, brett.map(c => c ? 3 - c : 0), {1: gefangen[2], 2: gefangen[1]}, seite).teile);

module.exports = {zaehleKetten, zerlege, summeStimmt, tauschStimmt, farbtausch};
