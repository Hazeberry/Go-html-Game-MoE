// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Alle Tests nacheinander. Jeder ist auch einzeln aufrufbar.

   Aufruf:  node tests/run.js [Schalter] [pfad/zur/index.html]
   Schalter:  --ohne-browser   alles außer den Suiten browser-*.js
              --nur-browser    nur diese Suiten
              --ohne-gnugo     alles außer den Suiten, die ein echtes GNU Go brauchen (GNUGO unten)
              --nur-gnugo      nur diese
   Die Schalter lassen sich verbinden (--ohne-browser --ohne-gnugo); dieselbe Gruppe mit --nur und --ohne
   ist ein Bedienfehler (Exit 2), ebenso eine unbekannte Gruppe.

   Die Liste der Suiten lebt NUR hier. Der CI-Workflow ruft nur diesen Runner mit Schaltern auf und nennt keine
   Datei. Das hat zwei Vorfälle als Grund: Beim Hinzufügen von resign-criterion.js wurde die Liste im Node-Job
   nicht mitgepflegt, der Job blieb grün und prüfte den neuen Test nicht. Und der Browser-Job führte seine sechs
   Suiten noch einmal einzeln auf; eine siebte nur im Runner hätte der Node-Job wegen --ohne-browser
   übersprungen, und der Browser-Job wäre trotzdem grün geblieben. tests/testlauf.js prüft beides: jede Suite
   steht in ALLE, und der Workflow nennt keine einzelne Datei.

   Übersprungenes wird nicht verschluckt: Jeder übersprungene Test meldet seinen Grund an den Runner
   (TESTS_UEBERSPRUNGEN, tests/rahmen.js), der Runner listet alle am Ende, schreibt sie in die Zusammenfassung
   des Jobs ($GITHUB_STEP_SUMMARY), gibt Anzahl und Liste als Ausgabe weiter ($GITHUB_OUTPUT) und setzt in
   GitHub Actions eine Warnung. Ob ein fehlendes Programm ein Fehler ist, entscheidet REQUIRE_<NAME>=1
   (REQUIRE_BROWSER, REQUIRE_GNUGO); ohne die Variable ist es ein sichtbares Überspringen mit Grund.

   Exit 0 allein genügt nicht: Jede Suite muss über TESTS_ABSCHLUSS melden, dass laufeTests bis zum Ende kam und bestanden
   hat (tests/rahmen.js). Ohne diese Meldung gilt sie als fehlgeschlagen, mit Grund in der Zusammenfassung. Lief in keiner
   Suite ein Test, weil TEST_FILTER nirgends passt, ist der ganze Lauf fehlgeschlagen. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawn} = require('child_process');

const ALLE = ['regeln.js', 'nan-guards.js', 'resign-criterion.js', 'transfer-telemetry.js',
              'benson-transfer.js', 'benson-lebend-treppe.js', 'endspiel-netz.js', 'feste-sims.js', 'roh-dump.js',
              'influence.js', 'endspiel-gleichstand.js', 'eval-streuung.js', 'eval-streuung-bericht.js', 'eval-streuung-vielfalt.js', 'skalierung-bericht.js', 'k3-uebergabe.js', 'k3-diagnose.js', 'k3-diagnose-gnugo.js', 'endspiel-zerlegung.js', 'k3-zug100.js', 'k3-a-gegen-b.js', 'k3-wurzeldiagnose.js', 'k3-wiederholung.js', 'k3-punktverlauf.js', 'k3-punktverlauf-gnugo.js', 'korrektur-gruppe1.js', 'korrektur-gruppe2.js', 'gtp-genmove-legal.js', 'netz-zugkontext-gelegenheiten.js', 'netz-zugkontext.js', 'netz-top-schutz.js', 'muster-anker-pass.js', 'muster-anker-stufe2.js', 'testlauf.js', 'arbeitspunkt.js', 'epochen.js', 'raumrisiko.js', 'gebiet.js', 'endspiel-augen.js', 'gegnerwert.js', 'lesen.js', 'wurzel.js', 'quick-rettung.js', 'atari-verzicht.js', 'muster.js', 'gebiet-sicher.js', 'zaehlung.js', 'zaehlung-gleichstand.js', 'zaehlvorschau-spaet.js', 'extern.js', 'lizenz.js', 'ko-suche.js', 'muster-endspiel.js', 'dagger.js', 'gnugo-bruecke.js', 'gnugo-superko.js', 'fuego-gegner.js', 'komponenten.js', 'pwa.js', 'komi.js', 'endspiel-abraeumen.js', 'zaehlvorschau.js', 'zeit-zerlegung.js', 'passregel-versuch.js', 'passregel-vergleich.js', 'passregel-zaehldiagnose.js', 'passregel-vorsprung.js', 'zaehlung-mechanismus.js', 'zaehlung-punkte.js', 'zaehlung-punkte-gnugo.js', 'zaehlung-regelurteil.js', 'zaehlung-regelurteil-nachrechnung.js', 'zaehlung-katago.js', 'zaehlung-katago-diagnose.js', 'zaehlung-katago-sichern.js', 'zaehlung-katago-gh.js', 'zaehlvorschau-todeserkennung.js', 'todeserkennung-untersuchung.js', 'todeserkennung-ausweitung.js', 'zugrecht-sensitivitaet.js', 'zaehlvorschau-kettenwirkung.js', 'katago-gebiet.js', 'katago-zugdiagnose.js', 'katago-rangdiagnose.js', 'katago-gruppenstaerke.js', 'aufgabe-q.js', 'aufgabe-q-gnugo.js', 'aufgabe-q-ursache.js', 'aufgabebremse.js', 'aufgabe-rohflaeche.js', 'aufgabe-rohflaeche-gnugo.js', 'aufgabe-rohflaeche-paare.js', 'bewertung-messlatte.js', 'bewertung-messlatte-gnugo.js', 'zugpaare.js', 'zugpaare-gegenproben.js', 'eigene-freiheiten-vorzaehlung.js', 'eigene-freiheiten-messung.js', 'eigene-freiheiten-gnugo.js', 'punkte-bewertung.js', 'punkte-bewertung-messung.js', 'punkte-bewertung-gnugo.js', 'punkte-bewertung-stufe2.js', 'punkte-bewertung-stufe2-auswertung.js', 'punkte-bewertung-stufe2-gnugo.js', 'apple-silicon-probe.js', 'katago-zugzerlegung.js', 'katago-bouzy.js', 'komi-aufgabe.js', 'resign-komi.js', 'resign-vorschau.js', 'benson-komi.js', 'endspiel-nachbewertung.js', 'netz-symmetrie.js', 'browser-resign-komi.js', 'browser-resign-vorschau.js', 'browser-undo-aufgabe.js', 'komi-aufgabe-harness.js', 'diagonalauge.js', 'diagonal-pruefung.js', 'diagonal-pruefung-stufe2.js', 'diagonal-pruefung-stufe3.js', 'diagnose-p1p2.js', 'diagnose-p2-rang.js', 'kandidaten-orakel.js', 'kandidaten-orakel-spiel.js', 'kandidaten-orakel-haupt.js', 'engine-vergleich.js', 'engine-bloecke.js', 'kandidaten-orakel-vierarm.js',
              'training-stability.js', 'harness-smoke.js', 'korrektur-werkzeuge.js', 'm5-umgebung.js', 'browser-schliessen.js', 'browser-nan.js', 'browser-ui.js', 'browser-zaehlvorschau.js', 'browser-passregel.js', 'browser-diagonalauge.js', 'browser-zeiten.js', 'browser-undo-farbwechsel.js', 'browser-korrektur-gruppe2.js', 'browser-korrektur-gruppe4.js'];

/* Gruppen, die ein eigener CI-Job übernimmt, weil sie ein Programm brauchen oder lange laufen. */
const BROWSER = f => f.startsWith('browser-');
const GNUGO_SUITEN = new Set(['gnugo-bruecke.js', 'k3-diagnose-gnugo.js', 'k3-punktverlauf-gnugo.js', 'zaehlung-punkte-gnugo.js', 'komi-aufgabe-harness.js', 'aufgabe-q-gnugo.js', 'aufgabe-rohflaeche-gnugo.js', 'bewertung-messlatte-gnugo.js', 'eigene-freiheiten-gnugo.js', 'punkte-bewertung-gnugo.js', 'punkte-bewertung-stufe2-gnugo.js']);
const GRUPPEN = {browser: BROWSER, gnugo: f => GNUGO_SUITEN.has(f)};
/* Hinter der Liste, damit ein Eintrag am Ende von ALLE nicht dieselbe Zeile ändert. */
ALLE.push('mcts-skalierung.js', 'mcts-mechanismus.js', 'mcts-nach-623.js', 'mcts-vertiefung-4.js');

class Bedienfehler extends Error {}

/* Wählt die Suiten. Rückgabe {suiten, pfad}; wirft Bedienfehler. */
function waehle(argv, alle = ALLE) {
  const nur = [], ohne = [];
  let pfad = null;
  for (const a of argv) {
    const m = /^--(nur|ohne)-([a-z]+)$/.exec(a);
    if (m) {
      if (!GRUPPEN[m[2]]) throw new Bedienfehler(`unbekannte Gruppe in ${a} (bekannt: ${Object.keys(GRUPPEN).join(', ')})`);
      (m[1] === 'nur' ? nur : ohne).push(m[2]);
    } else if (a.startsWith('--')) throw new Bedienfehler(`unbekannter Schalter ${a}`);
    else if (pfad === null) pfad = a;
    else throw new Bedienfehler(`zweiter Pfad ${a}`);
  }
  for (const g of nur) if (ohne.includes(g)) throw new Bedienfehler(`--nur-${g} und --ohne-${g} widersprechen sich`);
  let suiten = nur.length ? alle.filter(f => nur.some(g => GRUPPEN[g](f))) : alle.slice();
  suiten = suiten.filter(f => !ohne.some(g => GRUPPEN[g](f)));
  if (!suiten.length) throw new Bedienfehler('die Auswahl enthält keine Suite');
  return {suiten, pfad: pfad ? path.resolve(pfad) : null};
}

/* Führt die Suiten nacheinander aus. Rückgabe {kaputt: [Dateien], gruende: {Datei: Grund}, tests: Anzahl,
   uebersprungen: [{datei, test, grund}]}. Einen Grund bekommt nur, wer sich mit Exit 0 beendet und trotzdem nicht bestanden hat. */
async function fuehreAus(suiten, verzeichnis, html = null, env = process.env, {stumm = false} = {}) {
  const kanal = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'tests-uebersprungen-')), 'uebersprungen.jsonl');
  const abschluss = path.join(path.dirname(kanal), 'abschluss.jsonl');
  fs.writeFileSync(kanal, '');
  /* training-stability nimmt Partien/Züge VOR dem Pfad — deshalb die Defaults mitgeben, wenn ein Pfad
     durchgereicht wird. */
  const argumente = s => !html ? [] : (s === 'training-stability.js' ? ['30', '400', html] : [html]);
  const kaputt = [], gruende = {};
  let tests = 0;
  for (const s of suiten) {
    fs.writeFileSync(abschluss, '');
    const [code, pid] = await new Promise(fertig => {
      const p = spawn(process.execPath, [path.join(verzeichnis, s), ...argumente(s)],
                      {stdio: stumm ? 'ignore' : 'inherit', env: {...env, TESTS_UEBERSPRUNGEN: kanal, TESTS_ABSCHLUSS: abschluss}});
      p.on('close', code => fertig([code, p.pid]));
    });
    /* Nur die Meldung der Suite selbst zählt, nicht die eines Kindprozesses. */
    const gemeldet = fs.readFileSync(abschluss, 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)).filter(m => m.pid === pid);
    for (const m of gemeldet) tests += m.tests || 0;
    if (code !== 0) kaputt.push(s);
    else if (!gemeldet.length || gemeldet.some(m => !m.ok)) {
      kaputt.push(s);
      gruende[s] = `Exit 0, aber ${gemeldet.length ? gemeldet.find(m => !m.ok).grund : 'die Tests kamen nicht bis zum Ende'}`;
    }
  }
  const uebersprungen = fs.readFileSync(kanal, 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)).map(u =>
    /* Die Browser-Suiten melden 'skip' ohne Text; vorbereiten() liefert dort nur dann false, wenn Playwright oder
       Chromium fehlt (mit REQUIRE_BROWSER=1 wirft es stattdessen). */
    (u.grund === 'Grund nicht angegeben' && BROWSER(u.datei)) ? {...u, grund: 'Playwright oder Chromium nicht auffindbar'} : u);
  fs.rmSync(path.dirname(kanal), {recursive: true, force: true});
  return {kaputt, gruende, tests, uebersprungen};
}

const eineZeile = s => String(s).replace(/[\r\n]+/g, ' ');
/* Gleicher Grund in derselben Datei wird zusammengefasst: Fehlt Playwright, überspringen über hundert Tests. */
function gruppiere(uebersprungen) {
  const g = new Map();
  for (const u of uebersprungen) {
    const k = `${u.datei}\u0000${u.grund}`;
    if (!g.has(k)) g.set(k, {datei: u.datei, grund: u.grund, namen: []});
    g.get(k).namen.push(u.test);
  }
  return [...g.values()];
}
const listenzeile = g => g.namen.length === 1 ? `${g.datei}: ${g.namen[0]} — ${g.grund}` : `${g.datei}: ${g.namen.length} Tests — ${g.grund}`;

/* Text für Konsole und Zusammenfassung. */
function fasseZusammen(anzahlSuiten, ergebnis) {
  const {kaputt, uebersprungen, gruende = {}, tests} = ergebnis;
  if (!kaputt.length && tests === 0) return 'Kein einziger Test gelaufen: TEST_FILTER passt nirgends. Das gilt nicht als bestanden.';
  const z = [];
  z.push(kaputt.length === 0
    ? `Alle ${anzahlSuiten} Testdateien bestanden${uebersprungen.length ? `, aber ${uebersprungen.length} ${uebersprungen.length === 1 ? 'Test' : 'Tests'} übersprungen` : ''}.`
    : `${kaputt.length} von ${anzahlSuiten} Testdateien fehlgeschlagen: ${kaputt.join(', ')}.`);
  for (const [datei, grund] of Object.entries(gruende)) z.push(`  ✗ ${datei}: ${grund}`);
  if (uebersprungen.length) {
    z.push('', 'Übersprungen (nicht geprüft):');
    for (const g of gruppiere(uebersprungen)) z.push(`  ○ ${listenzeile(g)}`);
  }
  return z.join('\n');
}

/* Die Arm-Skripte brauchen Bash 4. Unter macOS ist /bin/bash 3.2; liegt eine
   neuere Bash im PATH oder unter Homebrew, stellt der Runner sie den Suiten voran. */
function bashFassung(bin, env = process.env) {
  const r = require('child_process').spawnSync(bin, ['-c', 'printf %s "${BASH_VERSINFO[0]:-0}"'], {encoding: 'utf8', env});
  return r.status === 0 ? +r.stdout : 0;
}
/* Der Ort der gefundenen Bash, nicht der von `bash` im alten PATH. Sonst
   bleibt unter macOS /bin/bash 3.2 vorn, obwohl Homebrew-Bash 4 da ist. */
function bashOrt(bin, env = process.env) {
  if (bin.startsWith('/')) return bin;
  const r = require('child_process').spawnSync('/bin/sh', ['-c', 'command -v -- "$1"', 'sh', bin], {encoding: 'utf8', env});
  const pfad = String(r.stdout || '').trim();
  return pfad.startsWith('/') ? pfad : null;
}
function mitBash4(env = process.env) {
  const kandidaten = [env.BASH_MINDEST, 'bash', '/opt/homebrew/bin/bash', '/usr/local/bin/bash'].filter(Boolean);
  for (const bin of kandidaten) {
    if (bashFassung(bin, env) < 4) continue;
    const pfad = bashOrt(bin, env);
    if (!pfad) continue;
    const dir = path.dirname(pfad);
    const teile = String(env.PATH || '').split(path.delimiter).filter(t => t && t !== dir);
    return {...env, PATH: [dir, ...teile].join(path.delimiter)};
  }
  return env;
}
/* Bash 4 brauchen die Arm-Skripte der Node-Suiten. Browser- und GNU-Go-Suiten
   rufen sie nicht auf. */
function brauchtBash4(suiten) {
  return suiten.some(f => !BROWSER(f) && !GNUGO_SUITEN.has(f));
}

async function main() {
  let wahl;
  try { wahl = waehle(process.argv.slice(2)); }
  catch (e) {
    if (e instanceof Bedienfehler) { console.error(`Bedienfehler: ${e.message}`); process.exit(2); }
    throw e;
  }
  let env = process.env;
  if (brauchtBash4(wahl.suiten)) {
    env = mitBash4(process.env);
    if (bashFassung('bash', env) < 4) {
      console.error('Bash 4 oder neuer nötig. Gefunden: ' + (env.BASH_VERSION || 'bash im PATH ist älter oder fehlt') + '. Unter macOS Homebrew-Bash vor /bin/bash in PATH legen.');
      process.exit(1);
    }
  }
  const ergebnis = await fuehreAus(wahl.suiten, __dirname, wahl.pfad, env);
  const text = fasseZusammen(wahl.suiten.length, ergebnis);
  console.log(`\n${'═'.repeat(52)}\n${text}`);
  const u = ergebnis.uebersprungen;
  if (process.env.GITHUB_STEP_SUMMARY && u.length) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
      `\n### Übersprungen (nicht geprüft): ${u.length}\n\n${gruppiere(u).map(x => `- ${listenzeile(x)}`).join('\n')}\n`);
  }
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, `uebersprungen=${u.length}\nliste=${eineZeile(gruppiere(u).map(listenzeile).join(' | '))}\n`);
  }
  if (process.env.GITHUB_ACTIONS && u.length)
    console.log(`::warning title=Tests übersprungen::${eineZeile(u.length + ' Tests nicht geprüft: ' + gruppiere(u).map(listenzeile).join(' | '))}`);
  process.exit(ergebnis.kaputt.length === 0 && ergebnis.tests > 0 ? 0 : 1);
}

if (require.main === module) main();
module.exports = {ALLE, GRUPPEN, GNUGO_SUITEN, Bedienfehler, waehle, fuehreAus, fasseZusammen, gruppiere, listenzeile, bashFassung, bashOrt, mitBash4, brauchtBash4};
