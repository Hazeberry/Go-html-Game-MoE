// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Befunde Nr. 6, 7 und 9 vom 25.12.2026 an den Messwerkzeugen (docs/korrektur-werkzeuge.md). Die KI spielt dasselbe.

     6. Ein unbekannter Parametername oder ein Wert, der keine Zahl ist, beendet das Werkzeug mit Exit 2 und nennt den Namen:
        gnugo-duell.js, ab-harness.js, auswertung/weiterspielen.js, auswertung/wurzel-gleichstand.js (Exit 1: auswertung/lerner-pruefung.js).
     7. gnugo-duell.js zählt Züge unter 50 Simulationen in simsMittel mit (GNU Go ist hier tests/gtp-attrappe.js).
     9. gtp-ki.js: Das Ko-Verbot gilt nur für den Gegner dessen, der geschlagen hat.

   Aufruf:  node tests/korrektur-werkzeuge.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawn} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, STANDARD_HTML} = require('./rahmen');

const HTML = process.argv[2] || STANDARD_HTML, WURZEL = path.join(__dirname, '..');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'werkzeuge-'));
process.on('exit', () => fs.rmSync(ordner, {recursive: true, force: true}));

const lauf = (datei, argumente, eingabe = '') => new Promise(fertig => {
  const p = spawn(process.execPath, [path.join(WURZEL, datei), ...argumente], {cwd: WURZEL, timeout: 120000}); let aus = '', fehler = '';
  p.stdout.on('data', d => { aus += d; }); p.stderr.on('data', d => { fehler += d; });
  p.on('close', code => fertig({code, aus, fehler})); p.stdin.on('error', () => {}); p.stdin.end(eingabe);
});
const gnugo = path.join(ordner, 'gtp');
fs.writeFileSync(gnugo, `#!/bin/sh\nexec "${process.execPath}" "${path.join(__dirname, 'gtp-attrappe.js')}" "$@"\n`, {mode: 0o755});
const duell = (name, ki, ...mehr) => lauf('gnugo-duell.js', ['--gnugo', gnugo, '--partien', '1', '--seed', '3', '--maxzuege', '8', '--ki', ki, '--roh', path.join(ordner, name), ...mehr]);
const harness = (a, b = 'mctsFixedSims=2') => lauf('ab-harness.js', ['--html', HTML, '--games', '1', '--seed', '3', '--maxmoves', '4', '--opening', '0', '--A', a, '--B', b]);

test('Nr. 6: gnugo-duell.js bricht bei unbekannten Namen und Nicht-Zahlen vor der ersten Partie ab', async () => {
  const faelle = [['mctsfixedsims=4', /mctsfixedsims ist kein Parameter/], ['mctsFixedSims=2,resignenabled=0', /resignenabled ist kein Parameter/], ['muster@4=1,mctsFixedSims=2', /muster ist kein Parameter/],
    ['mctsFixedSims', /ungültige Angabe mctsFixedSims /], ['mctsFixedSims=', /ungültige Angabe mctsFixedSims= /], ['mctsFixedSims=vier', /ungültige Angabe mctsFixedSims=vier/]];
  const e = await Promise.all(faelle.map(([ki], i) => duell(`falsch${i}`, ki)));
  faelle.forEach(([ki, muster], i) => { pruefeGleich(e[i].code, 2, `--ki ${ki}: Exit`); pruefe(muster.test(e[i].fehler), `--ki ${ki}: ${e[i].fehler.slice(0, 200)}`); pruefe(!fs.existsSync(path.join(ordner, `falsch${i}`)), `--ki ${ki}: keine Partie`); });
});

test('Nr. 6: ab-harness.js ebenso, für beide Arme und für Phasenstufen', async () => {
  const faelle = [[['mctsfixedsims=2'], /--A: mctsfixedsims ist kein Parameter/], [['mctsFixedSims=2', 'mctsFixedSims=2,resignenabled=0'], /--B: resignenabled ist kein Parameter/], [['mctsFixedSims=2,muster@3=1'], /--A: muster ist kein Parameter/],
    [['mctsFixedSims'], /Ungültiger Wert: mctsFixedSims/], [['mctsFixedSims='], /Ungültiger Wert: mctsFixedSims=/]];
  const [gut, ...e] = await Promise.all([harness('mctsFixedSims=2,resignEnabled@3=0'), ...faelle.map(([a]) => harness(...a))]);
  pruefeGleich(gut.code, 0, `richtige Namen laufen: ${gut.fehler.slice(-200)}`);
  faelle.forEach(([a, muster], i) => { pruefeGleich(e[i].code, 2, `${a.join(' | ')}: Exit`); pruefe(muster.test(e[i].fehler), `${a.join(' | ')}: ${e[i].fehler.slice(0, 200)}`); });
});

test('Nr. 6: die drei Auswertungswerkzeuge mit demselben Muster', async () => {
  const leer = path.join(ordner, 'leer.jsonl'); fs.writeFileSync(leer, JSON.stringify({nr: 1, abgebrochen: 'Test', zuege: [], partie: 1}) + '\n');
  const [w, g, l] = await Promise.all([lauf('auswertung/weiterspielen.js', [leer, '--A', 'mctsfixedsims=4', '--B', 'mctsFixedSims=4']), lauf('auswertung/wurzel-gleichstand.js', [leer, '--A', 'mctsfixedsims=4', '--B', 'mctsFixedSims=4']), lauf('auswertung/lerner-pruefung.js', [leer, '--ki', 'mctsfixedsims=4'])]);
  for (const [name, r, code] of [['weiterspielen.js', w, 2], ['wurzel-gleichstand.js', g, 2], ['lerner-pruefung.js', l, 1]]) { pruefeGleich(r.code, code, `${name}: Exit`); pruefe(/mctsfixedsims(=4)? ist kein Parameter/.test(r.fehler), `${name}: ${r.fehler.slice(0, 200)}`); }
});

test('Nr. 7: simsMittel zählt Züge unter 50 Simulationen mit', async () => {
  const lies = n => JSON.parse(fs.readFileSync(path.join(ordner, n), 'utf8').trim().split('\n')[0]);
  const e = await Promise.all([duell('wenig', 'mctsFixedSims=20,resignEnabled=0', '--lauf-protokoll'), duell('gemischt', 'mctsFixedSims=60,mctsFixedSims@4=20,resignEnabled=0', '--lauf-protokoll')]);
  for (const r of e) pruefeGleich(r.code, 0, r.fehler.slice(-200));
  const wenig = lies('wenig'), gemischt = lies('gemischt');
  pruefeGleich([wenig.simsMittel, wenig.laufProtokoll.sims.join(' ')].join(' | '), '20 | 20 20 20 20', 'nur Züge unter 50 (vorher null)');
  pruefeGleich([gemischt.simsMittel, gemischt.laufProtokoll.sims.join(' ')].join(' | '), '40 | 60 60 20 20', 'gemischt (vorher 60)');
  pruefe(/MCTS \(\\d\+\)\(\?: ⚠\)\? Sims/.test(fs.readFileSync(path.join(WURZEL, 'auswertung', 'netz-zeit.js'), 'utf8')), 'netz-zeit.js liest das Zeichen ⚠ mit');
});

test('Nr. 9: Das Ko-Verbot trifft nur den Gegner', async () => {
  const gtp = async (...b) => (await lauf('gtp-ki.js', ['--html', HTML, '--ki', 'mctsFixedSims=2,resignEnabled=0'], [...b, 'quit'].join('\n') + '\n')).aus.split('\n\n').filter(Boolean).map(z => z.trim());
  /* Weiß D4 steht mit der einzigen Freiheit E4 im Atari. Schwarz schlägt mit E4; der Stein E4 hat danach nur die Freiheit D4. */
  const ko = ['play b D5', 'play w E5', 'play b C4', 'play w F4', 'play b D3', 'play w E3', 'play b pass', 'play w D4', 'play b E4'], n = ko.length;
  const [weiss, schwarz, danach] = await Promise.all([gtp(...ko, 'play w D4'), gtp(...ko, 'play b D4', 'list_stones b', 'list_stones w'), gtp(...ko, 'play w Q16', 'play b Q4', 'play w D4', 'list_stones b')]);
  pruefe(weiss.slice(0, n).every(a => a === '='), `Aufbau: ${weiss.join(' ')}`);
  pruefe(/^\? Ko verboten: D4$/.test(weiss[n]), `Weiß darf nicht zurückschlagen: ${weiss[n]}`);
  pruefeGleich(schwarz[n], '=', 'Schwarz füllt sein eigenes Ko (vorher: Ko verboten)');
  pruefe(schwarz[n + 1].includes('D4') && schwarz[n + 1].includes('E4') && !schwarz[n + 2].includes('D4'), `Brett danach: ${schwarz.slice(n + 1).join(' | ')}`);
  pruefe(danach.slice(0, n + 3).every(a => a === '=') && !danach[n + 3].split(' ').includes('E4'), `nach einer Drohung darf Weiß wieder schlagen: ${danach.slice(n).join(' | ')}`);
});

laufeTests('Korrektur der Werkzeuge (Nr. 6, 7, 9)').then(ok => process.exit(ok ? 0 : 1));
