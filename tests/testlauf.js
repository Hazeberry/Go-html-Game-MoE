// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Der Test-Runner und der CI-Workflow (tests/run.js, tests/rahmen.js, .github/workflows/tests.yml).

   Zwei Fehler sind schon passiert oder wären möglich gewesen, beide mit grünem Lauf:
     a) Die Liste der Suiten stand im Workflow ein zweites Mal. Eine Suite nur im Runner wäre vom Node-Job
        (--ohne-browser) übersprungen und vom Browser-Job nie gestartet worden.
     b) Ein Test, der sich ohne Programm (GNU Go, Chromium) übersprang, hinterließ nur eine Zeile im Log;
        der Runner meldete „Alle Testdateien bestanden“, die Übersicht zeigte success.

   Geprüft wird:
     1. Die Auswahl der Suiten (--nur-/--ohne-browser, --nur-/--ohne-gnugo): die drei CI-Auswahlen teilen ALLE
        ohne Rest und ohne Überschneidung; Bedienfehler (gleiche Gruppe nur und ohne, unbekannte Gruppe,
        unbekannter Schalter) ergeben Exit 2.
     2. Die Liste ALLE: jede Datei darin gibt es, keine doppelt, und jede Datei in tests/, die laufeTests aufruft oder
        einen Test anmeldet, steht darin (außer rahmen.js) und ruft laufeTests auf.
     3. Der Workflow nennt keine einzelne Testdatei, ruft je Job den Runner mit dem richtigen Schalter auf,
        installiert GNU Go nur im GNU-Go-Job und setzt dort REQUIRE_GNUGO, im Browser-Job REQUIRE_BROWSER, gibt
        Anzahl und Liste des Übersprungenen als Job-Ausgabe weiter und wertet sie in der Zusammenfassung aus.
     4. Übersprungenes wird gemeldet: 'skip' und {skip: 'Grund'} kommen mit Test und Grund beim Runner an; ein
        Browser-Skip ohne Text bekommt den Grund „Playwright oder Chromium nicht auffindbar“; gleiche Gründe
        derselben Datei werden zusammengefasst; der Schlusssatz nennt sie.
     5. braucht(): Programm da → true; fehlt es → false, mit REQUIRE_<NAME>=1 ein Fehler.
     6. Der echte Runner meldet ein übersprungenes Programm am Ende und bricht bei REQUIRE_GNUGO=1 mit Exit 1 ab.
     7. Exit 0 ohne bestandene Tests gilt nicht als bestanden, weder im Runner noch beim Einzelaufruf: Ergebnis nicht
        weitergegeben, Abbruch mitten im Test, Warten ohne Ende, kein Test, laufeTests vergessen, Ende vor dem ersten Test,
        ein Test oder ein zweiter Lauf nach dem ersten guten Abschluss.
        Passt TEST_FILTER in keiner einzigen Suite, ist der ganze Lauf fehlgeschlagen.
     8. gibAusUndEnde: Ein Kindprozess endet erst, wenn seine Ausgabe übergeben ist (1 MB über spawn und Shell-Pipe); schließt
        der Leser vorher, endet er mit Exit 1 statt mit Erfolg.

   Aufruf:  node tests/testlauf.js */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const R = require('./run.js');

const TESTS = __dirname;
const RAHMEN = path.join(TESTS, 'rahmen.js');
const WORKFLOW = path.join(TESTS, '..', '.github', 'workflows', 'tests.yml');
let TMP;
const tmpdir = () => TMP || (TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'testlauf-')));
const ohneKommentar = t => t.replace(/^\s*#.*$/gm, '');
/* Umgebung für die gebauten Suiten: ohne das, was der äußere Lauf mitgibt. Ein TEST_FILTER von außen träfe sonst auch ihre
   Tests, und Meldungen landeten beim äußeren Runner. */
const umgebung = (mehr = {}) => {
  const e = {...process.env};
  for (const v of ['TEST_FILTER', 'TESTS_ABSCHLUSS', 'TESTS_UEBERSPRUNGEN', 'GITHUB_OUTPUT', 'GITHUB_STEP_SUMMARY', 'REQUIRE_PROGRAMMZ']) delete e[v];
  return {...e, ...mehr};
};

/* ── 1. Auswahl ────────────────────────────────────────────────── */

test('Die drei CI-Auswahlen teilen ALLE ohne Rest und ohne Überschneidung', () => {
  const node = R.waehle(['--ohne-browser', '--ohne-gnugo']).suiten;
  const browser = R.waehle(['--nur-browser']).suiten;
  const gnugo = R.waehle(['--nur-gnugo']).suiten;
  pruefe(node.length > 0 && browser.length > 0 && gnugo.length > 0, 'keine Auswahl leer');
  pruefeGleich(node.length + browser.length + gnugo.length, R.ALLE.length, 'Summe gleich ALLE');
  const alle = [...node, ...browser, ...gnugo];
  pruefeGleich(new Set(alle).size, alle.length, 'keine Suite doppelt');
  for (const f of R.ALLE) pruefe(alle.includes(f), `${f} läuft in keinem Job`);
  pruefe(browser.every(f => f.startsWith('browser-')), 'Browser-Auswahl nur browser-*.js');
  pruefeGleich(R.waehle(['--ohne-browser']).suiten.length, R.ALLE.length - browser.length, '--ohne-browser');
  pruefeGleich(R.waehle([]).suiten.length, R.ALLE.length, 'ohne Schalter alles');
  pruefeGleich(R.waehle(['--nur-browser', '--nur-gnugo']).suiten.length, browser.length + gnugo.length, 'zwei nur-Schalter: Vereinigung');
});

test('Pfad zur index.html wird durchgereicht, Schalter und Pfad lassen sich mischen', () => {
  const w = R.waehle(['--ohne-browser', 'irgendwo/index.html', '--ohne-gnugo']);
  pruefeGleich(w.pfad, path.resolve('irgendwo/index.html'), 'Pfad');
  pruefe(!w.suiten.some(f => f.startsWith('browser-')), 'ohne Browser');
});

test('Bedienfehler: nur und ohne derselben Gruppe, unbekannte Gruppe, unbekannter Schalter, zweiter Pfad', () => {
  for (const argv of [['--nur-browser', '--ohne-browser'], ['--ohne-gnugo', '--nur-gnugo'], ['--nur-fuego'], ['--ohne-xyz'], ['--foo'], ['a.html', 'b.html']]) {
    let fehler = null;
    try { R.waehle(argv); } catch (e) { fehler = e; }
    pruefe(fehler instanceof R.Bedienfehler, `Bedienfehler für ${argv.join(' ')}`);
  }
  const r = spawnSync(process.execPath, [path.join(TESTS, 'run.js'), '--nur-browser', '--ohne-browser'], {encoding: 'utf8'});
  pruefeGleich(r.status, 2, 'Exit 2 über die Befehlszeile');
  pruefe(/Bedienfehler/.test(r.stderr), 'Meldung');
});

/* ── 2. Die Liste ALLE ─────────────────────────────────────────── */

test('ALLE: jede Datei gibt es, keine doppelt, jede Suite in tests/ steht darin', () => {
  pruefeGleich(new Set(R.ALLE).size, R.ALLE.length, 'keine doppelt');
  for (const f of R.ALLE) pruefe(fs.existsSync(path.join(TESTS, f)), `${f} fehlt`);
  const suiten = fs.readdirSync(TESTS).filter(f => f.endsWith('.js') && f !== 'rahmen.js'
    && fs.readFileSync(path.join(TESTS, f), 'utf8').includes('laufeTests('));
  for (const f of suiten) pruefe(R.ALLE.includes(f), `${f} ruft laufeTests auf, steht aber nicht in ALLE (tests/run.js)`);
  const mitTest = fs.readdirSync(TESTS).filter(f => f.endsWith('.js') && f !== 'rahmen.js' && /^test\(/m.test(fs.readFileSync(path.join(TESTS, f), 'utf8')));
  pruefe(mitTest.length > 100, `nur ${mitTest.length} Dateien mit Tests gefunden`);
  for (const f of mitTest) pruefe(suiten.includes(f), `${f} meldet Tests an, ruft laufeTests aber nie auf`);
  for (const f of R.GNUGO_SUITEN) pruefe(R.ALLE.includes(f), `GNU-Go-Suite ${f} steht nicht in ALLE`);
});

test('tests/README.md: Die Tabelle nennt jede Suite aus ALLE genau einmal und keine andere', () => {
  const tabelle = fs.readFileSync(path.join(TESTS, 'README.md'), 'utf8').split('## Was geprüft wird')[1].split('\n## ')[0];
  const zeilen = [...tabelle.matchAll(/^\| `([^`]+\.js)` \|/gm)].map(m => m[1]);
  pruefeGleich(R.ALLE.filter(f => !zeilen.includes(f)).join(' '), '', 'ohne Zeile');
  pruefeGleich(zeilen.filter((f, i) => zeilen.indexOf(f) !== i).join(' '), '', 'doppelt');
  pruefeGleich(zeilen.filter(f => !R.ALLE.includes(f)).join(' '), '', 'Zeile ohne Suite');
});

/* ── 3. Der Workflow ───────────────────────────────────────────── */

test('Workflow: keine einzelne Testdatei, je Job der Runner mit dem richtigen Schalter', () => {
  const y = ohneKommentar(fs.readFileSync(WORKFLOW, 'utf8'));
  const einzeln = [...y.matchAll(/tests\/([\w-]+\.js)/g)].map(m => m[1]).filter(f => f !== 'run.js');
  pruefeGleich(einzeln.length, 0, `der Workflow nennt einzelne Testdateien: ${einzeln.join(', ')}`);
  const job = name => {
    const m = new RegExp(`\\n  ${name}:\\n([\\s\\S]*?)(?=\\n  [a-z]+:\\n|$)`).exec(y);
    pruefe(!!m, `Job ${name} fehlt`);
    return m[1];
  };
  pruefe(/node tests\/run\.js --ohne-browser --ohne-gnugo\b/.test(job('node')), 'node: --ohne-browser --ohne-gnugo');
  pruefe(/node tests\/run\.js --nur-gnugo\b/.test(job('gnugo')), 'gnugo: --nur-gnugo');
  pruefe(/node tests\/run\.js --nur-browser\b/.test(job('browser')), 'browser: --nur-browser');
  pruefe(/REQUIRE_GNUGO: '1'/.test(job('gnugo')), 'gnugo: REQUIRE_GNUGO');
  /* Beide Jobs prüfen gegen alte Commits; im flachen Klon ohne die Variable überspringen die Tests nur. */
  for (const j of ['node', 'gnugo']) {
    pruefe(/fetch-depth: 0\b/.test(job(j)), `${j}: volle Historie`);
    pruefe(/REQUIRE_GIT_ENGINE: '1'/.test(job(j)), `${j}: REQUIRE_GIT_ENGINE`);
  }
  pruefe(/REQUIRE_BROWSER: '1'/.test(job('browser')), 'browser: REQUIRE_BROWSER');
  pruefe(/apt-get install[^\n]*gnugo/.test(job('gnugo')), 'gnugo: GNU Go wird installiert');
  pruefe(!/gnugo/i.test(job('node').replace(/--ohne-gnugo/g, '')), 'node: kein GNU Go');
  pruefe(!/gnugo/i.test(job('browser')), 'browser: kein GNU Go');
  for (const j of ['node', 'gnugo', 'browser']) {
    pruefe(/id: tests/.test(job(j)), `${j}: Schritt mit id tests`);
    pruefe(/uebersprungen: \$\{\{ steps\.tests\.outputs\.uebersprungen \}\}/.test(job(j)), `${j}: Ausgabe uebersprungen`);
    pruefe(/liste: \$\{\{ steps\.tests\.outputs\.liste \}\}/.test(job(j)), `${j}: Ausgabe liste`);
  }
});

test('Workflow: die Zusammenfassung wartet auf alle drei Jobs und weist Übersprungenes aus', () => {
  const y = ohneKommentar(fs.readFileSync(WORKFLOW, 'utf8'));
  const e = /\n  ergebnis:\n([\s\S]*)$/.exec(y)[1];
  pruefe(/needs: \[node, gnugo, browser\]/.test(e), 'needs alle drei');
  for (const n of ['NODE', 'GNUGO', 'BROWSER']) {
    pruefe(new RegExp(`${n}_UEB: \\$\\{\\{ needs\\.${n.toLowerCase()}\\.outputs\\.uebersprungen \\}\\}`).test(e), `${n}_UEB`);
    pruefe(new RegExp(`${n}_LISTE: \\$\\{\\{ needs\\.${n.toLowerCase()}\\.outputs\\.liste \\}\\}`).test(e), `${n}_LISTE`);
  }
  pruefe(/\| Ebene \| Ergebnis \| Übersprungen \|/.test(e), 'Spalte Übersprungen');
  pruefe(/Übersprungen, nicht geprüft/.test(e), 'Liste mit Grund');
  pruefe(/\[ "\$NODE_ERGEBNIS" = success \] && \[ "\$GNUGO_ERGEBNIS" = success \] && \[ "\$BROWSER_ERGEBNIS" = success \]/.test(e), 'alle drei müssen success sein');
});

/* ── 4. Übersprungenes wird gemeldet ───────────────────────────── */

/* Eine kleine Suite-Datei im Temp-Verzeichnis, die rahmen.js benutzt. */
function suite(name, rumpf) {
  const p = path.join(tmpdir(), name);
  fs.writeFileSync(p, `'use strict';\nconst {test, pruefe, laufeTests, braucht} = require(${JSON.stringify(RAHMEN)});\n${rumpf}\n`
    + `laufeTests(${JSON.stringify(name)}).then(ok => process.exit(ok ? 0 : 1));\n`);
  return path.basename(p);
}

test('fuehreAus: skip mit Grund, skip ohne Grund, Browser-Standardgrund, Fehlschlag, bestanden', async () => {
  const dir = path.join(tmpdir(), 'fuehre');
  fs.mkdirSync(dir, {recursive: true});
  const mach = (name, rumpf) => {
    fs.writeFileSync(path.join(dir, name), `'use strict';\nconst {test, pruefe, laufeTests} = require(${JSON.stringify(RAHMEN)});\n${rumpf}\n`
      + `laufeTests(${JSON.stringify(name)}).then(ok => process.exit(ok ? 0 : 1));\n`);
  };
  mach('a-gut.js', "test('gut', () => { pruefe(true, 'x'); });");
  mach('b-grund.js', "test('braucht Programm', () => ({skip: 'Programm X nicht installiert'}));\ntest('noch eins', () => ({skip: 'Programm X nicht installiert'}));\ntest('anderer Grund', () => ({skip: 'Daten fehlen'}));");
  mach('c-ohne.js', "test('ohne Angabe', () => 'skip');");
  mach('browser-d.js', "test('b1', () => 'skip');\ntest('b2', () => 'skip');\ntest('b3', () => 'skip');");
  mach('e-kaputt.js', "test('schlecht', () => { pruefe(false, 'kaputt'); });");
  const erg = await R.fuehreAus(['a-gut.js', 'b-grund.js', 'c-ohne.js', 'browser-d.js', 'e-kaputt.js'], dir, null, umgebung(), {stumm: true});
  pruefeGleich(erg.kaputt.join(), 'e-kaputt.js', 'kaputte Datei');
  pruefeGleich(erg.uebersprungen.length, 3 + 1 + 3 + 1 - 1, 'Zahl der Übersprungenen');
  const g = R.gruppiere(erg.uebersprungen);
  const zeilen = g.map(R.listenzeile);
  pruefe(zeilen.includes('b-grund.js: 2 Tests — Programm X nicht installiert'), `zusammengefasst: ${zeilen}`);
  pruefe(zeilen.includes('b-grund.js: anderer Grund — Daten fehlen'), 'einzelner Test mit Namen');
  pruefe(zeilen.includes('c-ohne.js: ohne Angabe — Grund nicht angegeben'), 'ohne Text: Grund nicht angegeben');
  pruefe(zeilen.includes('browser-d.js: 3 Tests — Playwright oder Chromium nicht auffindbar'), 'Browser-Standardgrund');
  const text = R.fasseZusammen(5, erg);
  pruefe(text.startsWith('1 von 5 Testdateien fehlgeschlagen: e-kaputt.js.'), text);
  const ok = R.fasseZusammen(2, {kaputt: [], uebersprungen: erg.uebersprungen.slice(0, 2)});
  pruefe(ok.startsWith('Alle 2 Testdateien bestanden, aber 2 Tests übersprungen.') && ok.includes('○ b-grund.js: 2 Tests — Programm X nicht installiert'), ok);
  pruefeGleich(R.fasseZusammen(2, {kaputt: [], uebersprungen: []}), 'Alle 2 Testdateien bestanden.', 'ohne Übersprungenes unverändert');
});

/* ── 5. braucht() ──────────────────────────────────────────────── */

test('braucht(): da → true; fehlt → false; fehlt mit REQUIRE_<NAME>=1 → Fehler', () => {
  pruefeGleich(braucht('TESTPROGRAMM', true, 'egal'), true, 'vorhanden');
  delete process.env.REQUIRE_TESTPROGRAMM;
  pruefeGleich(braucht('TESTPROGRAMM', false, 'Programm fehlt'), false, 'fehlt, nicht Pflicht');
  process.env.REQUIRE_TESTPROGRAMM = '1';
  let fehler = null;
  try { braucht('TESTPROGRAMM', false, 'Programm fehlt'); } catch (e) { fehler = e; }
  delete process.env.REQUIRE_TESTPROGRAMM;
  pruefe(fehler && /REQUIRE_TESTPROGRAMM=1, aber Programm fehlt/.test(fehler.message), `Fehler: ${fehler && fehler.message}`);
  process.env.REQUIRE_TESTPROGRAMM = '0';
  pruefeGleich(braucht('TESTPROGRAMM', false, 'x'), false, 'REQUIRE=0 ist nicht Pflicht');
  delete process.env.REQUIRE_TESTPROGRAMM;
});

/* ── 6. Der echte Runner ───────────────────────────────────────── */

/* Ein Programm, das es nicht gibt, durch den Pfad der echten GNU-Go-Brücke ersetzen geht nicht, ohne den Test zu
   ändern; deshalb ein eigenes Wurzelverzeichnis mit einer Suite, die ein fehlendes Programm meldet, und ein
   Lauf von run.js' fuehreAus mit dem Pflicht-Schalter. */
test('fuehreAus: fehlendes Programm → übersprungen mit Grund; mit REQUIRE_…=1 → Datei kaputt', async () => {
  const dir = path.join(tmpdir(), 'pflicht');
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(path.join(dir, 'x.js'), `'use strict';\nconst {test, laufeTests, braucht} = require(${JSON.stringify(RAHMEN)});\n`
    + "test('Programm Z', () => { if (!braucht('PROGRAMMZ', false, 'Programm Z fehlt')) return {skip: 'Programm Z nicht installiert'}; });\n"
    + "laufeTests('x').then(ok => process.exit(ok ? 0 : 1));\n");
  const a = await R.fuehreAus(['x.js'], dir, null, umgebung(), {stumm: true});
  const b = await R.fuehreAus(['x.js'], dir, null, umgebung({REQUIRE_PROGRAMMZ: '1'}), {stumm: true});
  pruefeGleich(a.kaputt.length, 0, 'ohne Pflicht nicht kaputt');
  pruefeGleich(a.uebersprungen.length, 1, 'aber sichtbar übersprungen');
  pruefeGleich(a.uebersprungen[0].grund, 'Programm Z nicht installiert', 'Grund');
  pruefeGleich(b.kaputt.join(), 'x.js', 'mit Pflicht: Datei schlägt fehl');
  pruefeGleich(b.uebersprungen.length, 0, 'und nichts wird übersprungen');
});

/* ── 7. Exit 0 ohne bestandene Tests ───────────────────────────── */

const GUT = "test('gut', () => { pruefe(true, 'x'); });", SCHLECHT = "test('schlecht', () => { pruefe(false, 'kaputt'); });", ENDE = "laufeTests('x').then(ok => process.exit(ok ? 0 : 1));";
/* [Datei, Inhalt, Grund im Runner, Exit-Code beim Einzelaufruf]. Grund null: der Runner sieht schon am Exit-Code, dass etwas fehlt. */
const BLIND = [
  ['ergebnis-verloren.js', `${SCHLECHT}\nlaufeTests('x');`, null, 1],
  ['ergebnis-ueberschrieben.js', `${SCHLECHT}\nlaufeTests('x').then(() => process.exit(0));`, null, 1],
  ['abbruch.js', `test('bricht ab', () => { process.exit(0); });\n${SCHLECHT}\n${ENDE}`, null, 1],
  ['wartet-ewig.js', `test('wartet', () => new Promise(() => {}));\n${SCHLECHT}\n${ENDE}`, null, 1],
  ['kein-test.js', ENDE, null, 1],
  ['kein-test-ohne-exit.js', "laufeTests('x');", null, 1],
  ['laufetests-vergessen.js', SCHLECHT, null, 1],
  /* Hier war der erste Lauf gut. Er steht nicht für das ein, was danach kommt. */
  ['spaet-angemeldet.js', `${GUT}\nlaufeTests('x').then(() => { ${SCHLECHT} });`, null, 1],
  ['zweiter-lauf-abgebrochen.js', `let n = 0; test('beim zweiten Mal Abbruch', () => { pruefe(true, 'x'); if (++n === 2) process.exit(0); });\nlaufeTests('x').then(() => laufeTests('x'));`, null, 1],
  ['zweiter-lauf-ohne-ende.js', `let n = 0; test('beim zweiten Mal ohne Ende', () => { pruefe(true, 'x'); return ++n === 2 ? new Promise(() => {}) : null; });\nlaufeTests('x').then(() => laufeTests('x'));`, null, 1],
  ['exitcode-zurueckgesetzt.js', `${GUT}\nlaufeTests('x').then(() => { ${SCHLECHT} process.on('exit', () => { process.exitCode = 0; }); });`, 'Exit 0, aber 1 Test erst nach dem Ende von laufeTests angemeldet und nie gelaufen', 0],
  /* Hier weiß der Rahmen nichts von Tests, nur der Runner kann es merken. */
  ['ende-vor-dem-test.js', `process.exit(0);\n${SCHLECHT}\n${ENDE}`, 'Exit 0, aber die Tests kamen nicht bis zum Ende', 0],
  ['ohne-rahmen.js', '', 'Exit 0, aber die Tests kamen nicht bis zum Ende', 0],
  ['nur-das-kind.js', `if (process.argv[2] !== 'kind') { require('child_process').spawnSync(process.execPath, [__filename, 'kind']); process.exit(0); }\n${GUT}\n${ENDE}`, 'Exit 0, aber die Tests kamen nicht bis zum Ende', 0]
];
test('Exit 0 ohne bestandene Tests: im Runner kaputt mit Grund, beim Einzelaufruf Exit 1, soweit der Rahmen es sehen kann', async () => {
  const dir = path.join(tmpdir(), 'blind'); fs.mkdirSync(dir, {recursive: true});
  const kopf = `'use strict';\nconst {test, pruefe, laufeTests} = require(${JSON.stringify(RAHMEN)});\n`, lege = (name, rumpf) => fs.writeFileSync(path.join(dir, name), rumpf ? `${kopf}${rumpf}\n` : '');
  for (const [name, rumpf] of BLIND) lege(name, rumpf);
  /* Kontrolle: Diese vier sind in Ordnung, die dritte trotz eines Kindes mit Fehlschlag, die vierte mit einem zweiten Lauf, der alles erfasst */
  lege('gut.js', `${GUT}\n${ENDE}`); lege('gut-ohne-exit.js', `${GUT}\nlaufeTests('x');`);
  lege('gut-zwei-laeufe.js', `${GUT}\nlaufeTests('x').then(() => { test('kommt dazu', () => { pruefe(true, 'y'); }); return laufeTests('x'); }).then(ok => process.exit(ok ? 0 : 1));`);
  lege('gut-mit-kind.js', `if (process.argv[2] === 'kind') { ${SCHLECHT} } else { test('Kind schlägt fehl', () => { pruefe(require('child_process').spawnSync(process.execPath, [__filename, 'kind']).status === 1, 'Kind'); }); }\n${ENDE}`);
  const namen = [...BLIND.map(b => b[0]), 'gut.js', 'gut-ohne-exit.js', 'gut-mit-kind.js', 'gut-zwei-laeufe.js'], basis = umgebung();
  const erg = await R.fuehreAus(namen, dir, null, basis, {stumm: true});
  for (const [name, , grund] of BLIND) { pruefe(erg.kaputt.includes(name), `${name} gilt als bestanden`); pruefeGleich(erg.gruende[name] || null, grund, `${name}: Grund im Runner`); }
  pruefeGleich(erg.kaputt.length, BLIND.length, `nur die blinden Suiten sind kaputt: ${erg.kaputt}`);
  for (const name of namen) { const b = BLIND.find(x => x[0] === name), r = spawnSync(process.execPath, [path.join(dir, name)], {encoding: 'utf8', env: basis}); pruefeGleich(r.status, b ? b[3] : 0, `${name}: Exit beim Einzelaufruf`); }
  const text = R.fasseZusammen(namen.length, erg); pruefe(text.includes('\n  ✗ ohne-rahmen.js: Exit 0, aber die Tests kamen nicht bis zum Ende'), text);
});

test('Der Runner verlässt sich nicht auf den Exit-Code: Meldet der Rahmen einen Fehlschlag, zählt die Suite trotz Exit 0 als kaputt', async () => {
  const dir = path.join(tmpdir(), 'zweite'); fs.mkdirSync(dir, {recursive: true});
  const melde = (ok, grund) => `require('fs').appendFileSync(process.env.TESTS_ABSCHLUSS, JSON.stringify({pid: process.pid, ok: ${ok}, grund: ${JSON.stringify(grund)}}) + '\\n');\n`;
  fs.writeFileSync(path.join(dir, 'a.js'), melde(false, '3 Tests fehlgeschlagen')); fs.writeFileSync(path.join(dir, 'b.js'), melde(true, null)); fs.writeFileSync(path.join(dir, 'c.js'), melde(true, null) + melde(false, 'kein Test'));
  const erg = await R.fuehreAus(['a.js', 'b.js', 'c.js'], dir, null, umgebung(), {stumm: true});
  pruefeGleich(erg.kaputt.join(), 'a.js,c.js', 'kaputt'); pruefeGleich(erg.gruende['a.js'], 'Exit 0, aber 3 Tests fehlgeschlagen', 'Grund'); pruefeGleich(erg.gruende['c.js'], 'Exit 0, aber kein Test', 'ein Fehlschlag unter mehreren Meldungen');
});

test('TEST_FILTER: kein Treffer in einer Suite ist erlaubt, in keiner einzigen ein Fehlschlag, eine leere Auswahl ein Bedienfehler', async () => {
  const dir = path.join(tmpdir(), 'filter'); fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'f.js'), `'use strict';\nconst {test, pruefe, laufeTests} = require(${JSON.stringify(RAHMEN)});\n${SCHLECHT}\n${ENDE}\n`);
  fs.writeFileSync(path.join(dir, 'g.js'), `'use strict';\nconst {test, pruefe, laufeTests} = require(${JSON.stringify(RAHMEN)});\n${GUT}\n${ENDE}\n`);
  const lauf = f => R.fuehreAus(['f.js', 'g.js'], dir, null, umgebung({TEST_FILTER: f}), {stumm: true}), nirgends = await lauf('gibt es nicht'), eine = await lauf('gut'), rot = await lauf('schlecht');
  pruefeGleich(eine.kaputt.join(), '', 'Treffer nur in g.js'); pruefeGleich(eine.tests, 1, 'ein Test gelaufen'); pruefeGleich(R.fasseZusammen(2, eine), 'Alle 2 Testdateien bestanden.', 'Text bei Treffer in einer Suite');
  pruefeGleich(rot.kaputt.join(), 'f.js', 'Treffer schlägt fehl');
  pruefeGleich(nirgends.tests, 0, 'kein Test gelaufen'); pruefe(R.fasseZusammen(2, nirgends).startsWith('Kein einziger Test gelaufen'), R.fasseZusammen(2, nirgends));
  /* Der echte Runner an der kleinsten Gruppe: Ein Tippfehler im Filter darf nicht grün aussehen. */
  const r = spawnSync(process.execPath, [path.join(TESTS, 'run.js'), '--nur-gnugo'], {encoding: 'utf8', env: umgebung({TEST_FILTER: 'gibt es nirgends'})});
  pruefeGleich(r.status, 1, 'echter Runner, Filter ohne jeden Treffer'); pruefe(/Kein einziger Test gelaufen: TEST_FILTER passt nirgends/.test(r.stdout), r.stdout.slice(-300));
  let fehler = null; try { R.waehle(['--nur-browser'], ['regeln.js']); } catch (e) { fehler = e; } pruefe(fehler instanceof R.Bedienfehler, 'leere Auswahl ist ein Bedienfehler');
});

test('Ein Filter von außen trifft nur die eigenen Tests, nicht die der gebauten Suiten', () => {
  /* Diese Datei selbst, gefiltert auf die zwei Tests mit „fuehreAus“ im Namen. Der Name dieses Tests passt nicht dazu, sonst riefe er sich endlos auf. */
  const r = spawnSync(process.execPath, [__filename], {encoding: 'utf8', env: umgebung({TEST_FILTER: 'fuehreAus:'})});
  pruefe(/\n {2}2 bestanden · 0 fehlgeschlagen/.test(r.stdout), r.stdout.slice(-600)); pruefeGleich(r.status, 0, 'Exit');
});

/* ── 8. Ausgabe eines Kindprozesses (docs/korrektur-t1-g08-g09-vorabfestlegung.md, T-T1-2) ── */
test('gibAusUndEnde: 1 MB kommt vollständig an, über spawn und über eine Shell-Pipe; schließt der Leser vorher, ist es Exit 1', () => {
  const N = 1 << 20, kind = path.join(tmpdir(), 'ausgabe.js'), env = umgebung();
  fs.writeFileSync(kind, `require(${JSON.stringify(RAHMEN)}).gibAusUndEnde('x'.repeat(${N}));\n`);
  /* stderr trägt den Exit-Code des Kindprozesses, denn die Shell selbst meldete nur den des Lesers. */
  const pipe = leser => { const r = spawnSync('sh', ['-c', `{ "$1" "$2"; echo "Exit $?" >&2; } | ${leser}`, 'sh', process.execPath, kind], {encoding: 'utf8', env}); return [r.stdout.trim(), r.stderr.trim()]; };
  for (let i = 1; i <= 3; i++) {
    const r = spawnSync(process.execPath, [kind], {encoding: 'utf8', env, maxBuffer: 1 << 24});
    pruefeGleich(r.stdout.length, N, `spawn, Lauf ${i}: Byte`); pruefeGleich(r.status, 0, `spawn, Lauf ${i}: Exit`);
    const [byte, exit] = pipe('wc -c'); pruefeGleich(+byte, N, `Shell-Pipe, Lauf ${i}: Byte`); pruefeGleich(exit, 'Exit 0', `Shell-Pipe, Lauf ${i}`);
  }
  pruefeGleich(pipe('head -c 1').join(), 'x,Exit 1', 'Leser schließt nach einem Byte');
});

laufeTests('Test-Runner und CI-Workflow').then(ok => process.exit(ok ? 0 : 1));
