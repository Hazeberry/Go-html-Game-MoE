// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* CPU-Modell. Unter Linux kommt es aus /proc/cpuinfo, Zeile „model name“,
   unverändert. Fehlt die Datei, etwa unter macOS, gilt
   sysctl machdep.cpu.brand_string, sonst der Modellname von os.cpus(). */
'use strict';
const fs = require('fs');
const os = require('os');
const {execFileSync} = require('child_process');

function ausCpuinfo(text) {
  const m = /model name\s*:\s*(.+)/.exec(text);
  return m ? m[1].trim() : null;
}

function cpuModell() {
  try {
    const modell = ausCpuinfo(fs.readFileSync('/proc/cpuinfo', 'utf8'));
    if (modell) return modell;
  } catch (e) { /* kein /proc/cpuinfo */ }
  if (process.platform === 'darwin') {
    try {
      const modell = execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], {encoding: 'utf8'}).trim();
      if (modell) return modell;
    } catch (e) { /* sysctl fehlt */ }
  }
  const cpus = os.cpus();
  return cpus[0] && cpus[0].model ? cpus[0].model : null;
}

/* Dieselbe Form wie /proc/cpuinfo, damit maschine() Modell und Kernzahl weiter
   aus dem Text liest. Merkmale wie avx2 stehen dort nur unter Linux. */
function cpuinfoErsatz() {
  const modell = cpuModell() || 'unbekannt';
  const n = Math.max(1, os.cpus().length);
  let text = '';
  for (let i = 0; i < n; i++) text += `processor\t: ${i}\nmodel name\t: ${modell}\nflags\t\t:\n`;
  return text;
}

module.exports = {cpuModell, cpuinfoErsatz, ausCpuinfo};
