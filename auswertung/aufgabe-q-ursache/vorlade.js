// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Vorladeskript der Ursachen-Untersuchung (docs/aufgabe-q-ursache-vorabfestlegung.md §5). Wird mit `node --require` vor dem alten
   ab-harness.js geladen; das Harness bleibt unverändert.
     AQU_FARBE=1|2     schaltet das Messmittel für die Suchen dieser Farbe ein (Schattensummen W_0 bis W_4 an jedem Knoten)
     AQU_ALLE=1        hält zusätzlich die Zusammenfassung jeder Suche dieser Farbe fest (nur für Tests)
     AQU_ZUFALL=1      zählt die Aufrufe von Math.random, auch nach einem Austausch der Funktion durch das Harness
     AQU_PROTOKOLL=... Datei, in die am Prozessende {protokoll, suchen, zufall, zaehler} geschrieben wird
   Ohne AQU_FARBE verhält sich die Werkzeug-Kopie wie das Original. */
'use strict';
const fs = require('fs');
const farbe = Number(process.env.AQU_FARBE || 0);
if (farbe === 1 || farbe === 2)
  globalThis.__aqu = {farbe, alle: process.env.AQU_ALLE === '1', protokoll: [], suchen: [], letzte: null, zaehler: {rollout: 0, ohneRollout: 0}};
let zufall = null;
if (process.env.AQU_ZUFALL === '1') {
  zufall = 0;
  let innen = Math.random;
  const zaehlend = function () { zufall++; return innen(); };
  Object.defineProperty(Math, 'random', {configurable: true, get: () => zaehlend, set: f => { innen = f; }});
}
const ziel = process.env.AQU_PROTOKOLL;
if (ziel) process.on('exit', () => {
  const a = globalThis.__aqu || {protokoll: [], suchen: [], zaehler: null};
  fs.writeFileSync(ziel, JSON.stringify({protokoll: a.protokoll, suchen: a.suchen, zufall, zaehler: a.zaehler}) + '\n');
});
