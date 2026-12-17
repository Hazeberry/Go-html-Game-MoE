// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Vorladeskript der Q-Aufgabe-Untersuchung (docs/aufgabe-q-vorabfestlegung.md §4 Nr. 5). Wird mit `node --require` vor dem alten
   ab-harness.js geladen; das Harness bleibt unverändert.
     AUFGABE_HAKEN=1        setzt den Haken: die Werkzeug-Kopie der Engine protokolliert jede Aufgabe und gibt statt `resign` den
                            Zug zurück, den sie ohne Aufgabe gäbe (Stelle Q: den bereits berechneten MCTS-Zug, Stelle S: den Pass)
     AUFGABE_PROTOKOLL=...  Datei, in die das Protokoll am Prozessende geschrieben wird (JSON-Liste)
   Ohne AUFGABE_HAKEN verhält sich die Kopie wie das Original; das Protokoll bleibt dann leer. */
'use strict';
const fs = require('fs');
globalThis.__aufgabeUnterdruecken = process.env.AUFGABE_HAKEN === '1';
globalThis.__aufgabeProtokoll = [];
const ziel = process.env.AUFGABE_PROTOKOLL;
if (ziel) process.on('exit', () => fs.writeFileSync(ziel, JSON.stringify(globalThis.__aufgabeProtokoll) + '\n'));
