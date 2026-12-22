// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Hilfsskript der Tests zu resignKomi (tests/resign-komi.js), keine Suite. Lädt die index.html aus dem ersten Argument in DIESEM Prozess, spielt die
   Stellungen der Tests durch und schreibt die Entscheidungen als JSON auf die Standardausgabe. Ein Stand je Prozess: Der Test startet es einmal für den
   Stand vor der Änderung (aus Git) und einmal für die Arbeitskopie und vergleicht die Ausgaben (docs/komi-aufgabe-schalter-vorabfestlegung.md §6 Nr. 1).
   Aufruf: node tests/resign-komi-szenarien.js <index.html> [resignKomi] */
'use strict';
const {ladeKI} = require('./rahmen');
const R = require('./resign-komi-stellungen');

const E = ladeKI({htmlPfad: process.argv[2], mitNetz: false});
const schalter = process.argv[3] === undefined ? null : Number(process.argv[3]);
if (schalter !== null) E.PARAMS.resignKomi = schalter;
const aus = {paramsDefault: {...E.PARAMS_DEFAULT}, entscheidungen: []};
for (const st of R.stellungen(E)) {
  for (const komi of [undefined, 0, 3, 4.5, 5, 5.5, 7.5]) {
    const extra = komi === undefined ? undefined : {komi, wertung: 'flaeche', gegnerPasste: false};
    E.PARAMS.resignAllDeadStreak = 1;
    const r = E.getAIMove(st.board, st.farbe, new Set(), {1: 0, 2: 0}, 100, 'easy', 1, null, -1, extra);
    aus.entscheidungen.push({stellung: st.name, komi: komi === undefined ? null : komi, typ: r.type, info: r.info || null});
  }
}
console.log(JSON.stringify(aus));
