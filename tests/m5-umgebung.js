// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Umgebung außerhalb der Ubuntu-CI: GNU-Go-Pfad, CPU-Modell ohne /proc/cpuinfo,
   und Bash 4 für die Arm-Skripte. browser.close() prüft browser-schliessen.js
   am echten Chromium.

   Aufruf:  node tests/m5-umgebung.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const {STANDARD, gnugoPfad, aufPfad, ausfuehrbar} = require('../auswertung/gnugo-pfad.js');
const {cpuModell, cpuinfoErsatz} = require('../auswertung/cpu-modell.js');
const D = require('../auswertung/zaehlung-katago/diagnose.js');
const {bashFassung, mitBash4, brauchtBash4, waehle} = require('./run.js');

const wurzel = path.join(__dirname, '..');

test('GNU Go: GNUGO hat Vorrang, sonst der Ubuntu-Pfad, sonst gnugo im PATH', () => {
  pruefeGleich(gnugoPfad({GNUGO: '/eigen/gnugo', PATH: ''}), '/eigen/gnugo', 'GNUGO');
  if (ausfuehrbar(STANDARD)) pruefeGleich(gnugoPfad({PATH: ''}), STANDARD, 'Ubuntu-Pfad bleibt, wenn die Datei ausführbar ist');
  else {
    const gefunden = gnugoPfad({PATH: process.env.PATH || ''});
    pruefe(gefunden === STANDARD || ausfuehrbar(gefunden), 'ohne Ubuntu-Pfad ein ausführbares gnugo oder wieder der Ubuntu-Pfad: ' + gefunden);
  }
  const leer = fs.mkdtempSync(path.join(os.tmpdir(), 'gnugo-pfad-'));
  try {
    pruefeGleich(gnugoPfad({PATH: leer}), STANDARD, 'weder Datei noch PATH: Ubuntu-Pfad als Fehlstelle');
    const falsch = path.join(leer, 'gnugo');
    fs.writeFileSync(falsch, '#!/bin/sh\n');
    fs.chmodSync(falsch, 0o644);
    pruefeGleich(aufPfad('gnugo', leer), null, 'nicht ausführbares gnugo im PATH zählt nicht');
    const bashBin = ['/opt/homebrew/bin/bash', '/usr/local/bin/bash', '/bin/bash'].find(p => fs.existsSync(p));
    const skript = path.join(wurzel, 'auswertung/gnugo-pfad.sh');
    const shFalsch = spawnSync(bashBin, ['-c', 'source "$1"; PATH="$2" gnugo_im_pfad || true', 'bash', skript, leer], {encoding: 'utf8', env: {...process.env, GNUGO: ''}});
    pruefeGleich(shFalsch.status, 0, 'Shell-Suche bei 0644 lesbar: ' + shFalsch.stderr);
    pruefeGleich(shFalsch.stdout, '', 'Shell verwirft nicht ausführbares gnugo im PATH');
    fs.chmodSync(falsch, 0o755);
    pruefeGleich(aufPfad('gnugo', leer), falsch, 'ausführbares gnugo im PATH');
    const sh = spawnSync(bashBin, ['-c', 'source "$1"; printf %s "$GNUGO_PFAD"', 'bash', skript], {encoding: 'utf8', env: {...process.env, GNUGO: '', PATH: leer}});
    pruefeGleich(sh.status, 0, 'Shell-Pfad lesbar: ' + sh.stderr);
    pruefeGleich(sh.stdout, gnugoPfad({GNUGO: '', PATH: leer}), 'Shell und JavaScript nennen denselben Pfad');
    const shGut = spawnSync(bashBin, ['-c', 'source "$1"; PATH="$2" gnugo_im_pfad', 'bash', skript, leer], {encoding: 'utf8', env: {...process.env, GNUGO: ''}});
    pruefeGleich(shGut.stdout, falsch, 'Shell findet ausführbares gnugo im PATH');
  } finally { fs.rmSync(leer, {recursive: true, force: true}); }
});

test('CPU-Modell ist lesbar, auch ohne /proc/cpuinfo', () => {
  const modell = cpuModell();
  pruefe(typeof modell === 'string' && modell.length > 0, 'Modell: ' + modell);
  const m = D.maschine();
  pruefe(typeof m.modell === 'string' && m.modell.length > 0, 'maschine() nennt das Modell: ' + m.modell);
  pruefe(m.kerne >= 1, 'Kernzahl ' + m.kerne);
  if (!fs.existsSync('/proc/cpuinfo')) {
    pruefe(/model name\t: /.test(cpuinfoErsatz()), 'Ersatztext trägt model name');
    pruefeGleich(m.merkmale.avx2, false, 'ohne cpuinfo keine erfundenen x86-Merkmale');
  }
});

test('Arm-Skript unter Bash 3.2 bricht mit dem Grund ab, unter Bash 4 nicht', () => {
  const arme = path.join(wurzel, 'auswertung/komponenten/arme.sh');
  const alt = '/bin/bash';
  if (bashFassung(alt) > 0 && bashFassung(alt) < 4) {
    const r = spawnSync(alt, ['-c', `source "${arme}"`], {encoding: 'utf8'});
    pruefeGleich(r.status, 2, 'Bash 3.2: Exit 2');
    pruefe(/Bash 4 oder neuer nötig/.test(r.stderr), 'Bash 3.2 nennt die Abhängigkeit: ' + r.stderr);
  } else pruefe(true, 'kein Bash 3.2 auf diesem Rechner');
  const env = mitBash4(process.env);
  pruefe(bashFassung('bash', env) >= 4, 'eine Bash 4 oder neuer ist erreichbar');
  const r = spawnSync('bash', ['-c', 'source "$1"; echo ${#ARM_REIHE[@]}', 'bash', arme], {encoding: 'utf8', env});
  pruefeGleich(r.status, 0, 'Bash 4 liest die Arme: ' + r.stderr);
  pruefe(+r.stdout.trim() >= 1, 'ARM_REIHE ist gefüllt');
  if (fs.existsSync('/opt/homebrew/bin/bash') && bashFassung('/bin/bash') > 0 && bashFassung('/bin/bash') < 4) {
    const hinter = mitBash4({...process.env, PATH: '/usr/bin:/bin:/opt/homebrew/bin'});
    pruefe(bashFassung('bash', hinter) >= 4, 'Homebrew-Bash kommt vor /bin/bash, auch wenn /bin zuerst im PATH steht');
  }
  pruefeGleich(brauchtBash4(waehle(['--nur-browser']).suiten), false, 'Browser-Suiten brauchen kein Bash 4');
  pruefeGleich(brauchtBash4(waehle(['--nur-gnugo']).suiten), false, 'GNU-Go-Suiten brauchen kein Bash 4');
  pruefeGleich(brauchtBash4(waehle(['--ohne-browser', '--ohne-gnugo']).suiten), true, 'Node-Suiten brauchen Bash 4');
});

laufeTests('Umgebung außerhalb der Ubuntu-CI').then(ok => process.exit(ok ? 0 : 1));
