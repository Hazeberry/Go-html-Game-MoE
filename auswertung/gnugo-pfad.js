// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Wo GNU Go liegt. GNUGO hat Vorrang. Sonst gilt /usr/games/gnugo, der Pfad
   der CI auf Ubuntu, sofern die Datei ausführbar ist. Sonst gnugo im PATH,
   etwa Homebrew unter macOS. Fehlt auch das, bleibt der Ubuntu-Pfad stehen,
   damit die Fehlermeldung denselben Ort nennt wie bisher. Dieselbe Regel
   steht in gnugo-pfad.sh. */
'use strict';
const fs = require('fs');
const path = require('path');

const STANDARD = '/usr/games/gnugo';

function ausfuehrbar(datei) {
  try {
    if (!fs.statSync(datei).isFile()) return false;
    fs.accessSync(datei, fs.constants.X_OK);
    return true;
  } catch (e) { return false; }
}

function aufPfad(name, pfad = process.env.PATH || '') {
  for (const dir of pfad.split(path.delimiter)) {
    if (!dir) continue;
    const datei = path.join(dir, name);
    if (ausfuehrbar(datei)) return datei;
  }
  return null;
}

function gnugoPfad(umg = process.env) {
  if (umg.GNUGO) return umg.GNUGO;
  if (ausfuehrbar(STANDARD)) return STANDARD;
  return aufPfad('gnugo', umg.PATH || '') || STANDARD;
}

module.exports = {STANDARD, gnugoPfad, aufPfad, ausfuehrbar};
