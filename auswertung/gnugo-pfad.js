// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Wo GNU Go liegt. GNUGO hat Vorrang. Sonst gilt /usr/games/gnugo, der Pfad
   der CI auf Ubuntu. Fehlt die Datei, wird gnugo im PATH gesucht, etwa
   Homebrew unter macOS. Fehlt auch das, bleibt der Ubuntu-Pfad stehen, damit
   die Fehlermeldung denselben Ort nennt wie bisher. */
'use strict';
const fs = require('fs');
const path = require('path');

const STANDARD = '/usr/games/gnugo';

function aufPfad(name, pfad = process.env.PATH || '') {
  for (const dir of pfad.split(path.delimiter)) {
    if (!dir) continue;
    const datei = path.join(dir, name);
    try { if (fs.statSync(datei).isFile()) return datei; } catch (e) { /* nächster Eintrag */ }
  }
  return null;
}

function gnugoPfad(umg = process.env) {
  if (umg.GNUGO) return umg.GNUGO;
  try { if (fs.existsSync(STANDARD)) return STANDARD; } catch (e) { /* PATH */ }
  return aufPfad('gnugo', umg.PATH || '') || STANDARD;
}

module.exports = {STANDARD, gnugoPfad, aufPfad};
