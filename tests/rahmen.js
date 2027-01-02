// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Gemeinsamer Unterbau der Tests.

   Getestet wird derselbe Code, der im Browser läuft: die <script>-Blöcke
   werden zur Laufzeit aus index.html geschnitten und ausgewertet, genau wie
   ab-harness.js es macht. Kein Duplikat, keine Testkopie, die auseinander-
   laufen könnte — ein Test, der eine Datei prüft, die niemand ausliefert,
   prüft nichts.

   Keine Abhängigkeiten außer Node. Der Browser-Test braucht zusätzlich
   Playwright und überspringt sich selbst, wenn es fehlt. */
'use strict';
const fs   = require('fs');
const path = require('path');

const STANDARD_HTML = path.join(__dirname, '..', 'index.html');

function schneide(html, id) {
  const m = new RegExp(`<script id="${id}">([\\s\\S]*?)<\\/script>`).exec(html);
  if (!m) throw new Error(`<script id="${id}"> nicht gefunden`);
  return m[1];
}

/* Lädt die KI in den aktuellen Prozess und gibt zurück, was die Tests
   anfassen. Die Blöcke laufen im globalen Scope, deshalb reichen sie ihre
   internen Namen über die angehängte Exportzeile heraus — PARAMS und
   BOARD_SIZE sind sonst von außen unsichtbar.

   `mitNetz = false` lässt den policy-net-Block weg: die reinen MCTS-Tests
   brauchen ihn nicht und sollen nicht an localStorage hängen. */
function ladeKI({htmlPfad = STANDARD_HTML, mitNetz = true, speicher = null} = {}) {
  const html = fs.readFileSync(htmlPfad, 'utf8');

  /* Browser-Schalen. Der policy-net-Block fasst genau diese zwei Objekte an:
     localStorage (Gewichte laden/speichern) und document (dashUpdate holt
     Dashboard-Felder; das erste liefert null, die Methode kehrt sofort um). */
  const ablage = speicher instanceof Map ? speicher : new Map();
  globalThis.localStorage = {
    getItem:    k => (ablage.has(k) ? ablage.get(k) : null),
    setItem:    (k, v) => { ablage.set(k, String(v)); },
    removeItem: k => { ablage.delete(k); }
  };
  globalThis.document = { getElementById: () => null };

  let quelle = schneide(html, 'shared-go-logic') + '\n' + schneide(html, 'worker-ai');
  if (mitNetz) quelle += '\n' + schneide(html, 'policy-net');   /* MUSS nach worker-ai: der blendWeight-Getter liest PARAMS */
  /* Namen einzeln und TOLERANT herausreichen: ein älterer index.html kennt
     nicht jedes Symbol, und ein ReferenceError in dieser Zeile würde die
     ganze Datei killen — auch Tests, die das fehlende Symbol nie anfassen.
     Genau das ist beim Hinzufügen von gebietSagtVerloren einmal passiert.
     Fehlende Namen kommen jetzt als undefined an; der Test, der sie braucht,
     scheitert dann für sich allein und mit klarer Meldung. */
  const namen = ['_mctsKids', 'mctsPUCT', 'getAIMove', 'getLegalMoves',
                 'gebietSagtVerloren', 'estimateArea', 'evaluateBoard',
                 'evaluateMove', 'primeInfluenceCache', 'influenceZone', 'primeEndTieBreak', 'tbBilanzNach', 'bouzyBilanz', 'primeRaum', 'leseRaumWaechter', '_raumK3', 'gebietBilanz',
                 'primeAreaCache', 'bouzyKarte', 'buildCrisisMap', '_bnBornDead', 'koNachZug', 'aufgabeKomiAus', 'aufgabeVorschau', 'phaseWeights',
                 'aufgabeGebiet', 'setzeFfEpoche', 'fuelltEigenesAuge', 'findEyes', 'vergeblicherZug', 'gegnerzugUnabwendbar', 'leseAngriff', 'leseVerteidigung',
                 'leseTransferWaechter', 'removeDeadGroups', 'bensonClassify',
                 '_bnDead', '_bnAlive', 'floodFill', 'computeZobrist', 'getCrisisWeight', 'evalOpening', 'evalMidgame', 'evalEndgame', 'evalTsumego', 'leseWurzelWaechter', 'quickEval',
                 '_mctsKidsOrakel', '_kandSoftmax', '_kandAnheben', '_kandMax', 'leseKandidatenOrakel',
                 'musterWert', 'musterSchluessel', 'MUSTER_TABELLE', 'setzeLebensurteil', 'lsNach', 'lsOhneTote', 'countLiberties', 'toteSteineAmEnde', '_diagIsTrueEye', 'zaehlVorschau', 'punkteStand', 'punkteBewertung', 'PUNKTE_TEILER', 'passNachGegnerpassPruefung',
                 'PARAMS', 'PARAMS_DEFAULT', 'BOARD_SIZE', 'NEIGHBORS', 'idx', 'xOf', 'yOf',
                 'Stellungsgeschichte', '_wiederholt', 'packeBretter', 'endspielNetzProtokoll', 'endspielNetzMerke', '_enNachruecken', 'endspielNetzWurzel',
                 'musterAnkerProtokoll', 'bretterAlsText', 'bretterAusText', 'gleichesBrett', '_enPuffer'];
  quelle += `
    ;globalThis.__test = {};
    for (const _n of ${JSON.stringify(namen)}) {
      try { globalThis.__test[_n === '_mctsKids' ? 'mctsKids' : _n] = eval(_n); }
      catch (e) { globalThis.__test[_n === '_mctsKids' ? 'mctsKids' : _n] = undefined; }
    }
    globalThis.__test.neueSuchpartie = () => {
      _mctsSavedRoot = null;
      _hopelessStreak = 0;
      _allDeadStreak = 0;
      _lastMsPerSim = null;
      setzeKrisenDauer(null);
    };
    globalThis.__test.lesePunkteSims = () => _punkteSims;
    globalThis.__test.leseZeitmarken = () => ({..._zeit});
    globalThis.__test.leseSuchbaum = () => _mctsSavedRoot;`;
  (0, eval)(quelle);

  const api = globalThis.__test;
  api.netz    = mitNetz ? globalThis.policyNet : null;
  api.ablage  = ablage;
  return api;
}

/* ── Winziger Testrahmen ──────────────────────────────────────────────
   Kein Framework: die Tests sollen ohne npm install laufen, weil das
   Repo bewusst keine node_modules hat. */
const _faelle = [];
let   _aktuell = null;

/* TEST_FILTER=teilstring grenzt auf einzelne Fälle ein — nützlich beim
   Nachmessen eines stochastischen Tests. */
function test(name, fn) {
  const f = process.env.TEST_FILTER;
  if (f && !name.toLowerCase().includes(f.toLowerCase())) return;
  _faelle.push({name, fn});
}

function pruefe(bedingung, was) {
  if (!_aktuell) throw new Error('pruefe() außerhalb eines Tests');
  _aktuell.pruefungen++;
  if (!bedingung) throw new Error(was);
}

function pruefeGleich(ist, soll, was) {
  pruefe(Object.is(ist, soll), `${was}: erwartet ${soll}, bekommen ${ist}`);
}

function pruefeNah(ist, soll, toleranz, was) {
  pruefe(Number.isFinite(ist) && Math.abs(ist - soll) <= toleranz,
    `${was}: erwartet ${soll} ± ${toleranz}, bekommen ${ist}`);
}

function pruefeFinit(feld, was) {
  for (let i = 0; i < feld.length; i++)
    if (!Number.isFinite(feld[i]))
      pruefe(false, `${was}: ${feld === undefined ? '?' : ''}[${i}] = ${feld[i]} ist nicht finit`);
  pruefe(true, was);
}

/* Ein Test, der ein Programm braucht (GNU Go, Chromium). Fehlt es, hängt das Ergebnis an der Pflicht-Variable
   REQUIRE_<NAME>=1, die der CI-Job setzt: dann ist das ein Fehlschlag, sonst ein sichtbares Überspringen mit
   Grund. Ohne diese Trennung bliebe ein Lauf ohne das Programm grün, ohne etwas geprüft zu haben. */
function braucht(name, vorhanden, grund) {
  if (vorhanden) return true;
  if (process.env[`REQUIRE_${name}`] === '1') throw new Error(`REQUIRE_${name}=1, aber ${grund}`);
  return false;
}

/* Ein übersprungener Test meldet 'skip' oder {skip: 'Grund'}. Der Grund gehört dazu: ohne ihn ist in der
   Zusammenfassung nicht zu sehen, warum etwas nicht geprüft wurde. Läuft der Test unter tests/run.js, steht
   TESTS_UEBERSPRUNGEN auf eine Datei; jede Übersprungene kommt als JSON-Zeile hinein und landet am Ende
   in der Zusammenfassung des Runners. */
function meldeUebersprungen(name, grund) {
  const ziel = process.env.TESTS_UEBERSPRUNGEN;
  if (!ziel) return;
  const datei = require.main && require.main.filename ? path.basename(require.main.filename) : '?';
  try { fs.appendFileSync(ziel, JSON.stringify({datei, test: name, grund: grund || 'Grund nicht angegeben'}) + '\n'); }
  catch (e) { console.log(`  (Übersprungenes nicht gemeldet: ${e.message})`); }
}
const istSkip = r => r === 'skip' || (r !== null && typeof r === 'object' && typeof r.skip === 'string');

/* Eine Suite gilt nur als bestanden, wenn laufeTests bis zum Ende kam, mindestens ein Test lief und keiner fehlschlug.
   Zwei Suiten gaben das Ergebnis von laufeTests nicht weiter: Mit einem Fehlschlag endeten sie trotzdem mit Exit 0. Ebenso
   grün war eine Suite, die mittendrin process.exit(0) aufrief, auf etwas wartete, das nie kam, oder laufeTests vergaß.
   Deshalb setzt der Rahmen den Exit-Code am Ende selbst, wenn sonst eine 0 herauskäme. Ein Prozess, der rahmen.js nur
   lädt und keinen Test anmeldet (Werkzeuge, Attrappen), ist nicht gemeint.
   Läuft die Suite unter tests/run.js, steht TESTS_ABSCHLUSS auf eine Datei. Dort meldet laufeTests den Abschluss mit der
   Prozessnummer, und der Runner verlangt diese Meldung von jeder Suite. So fällt auch auf, wer endet, bevor er einen Test
   anmeldet. Die Prozessnummer trennt die Suite von Kindprozessen, die denselben Rahmen benutzen.
   Ein guter Abschluss gilt nur für die Tests, die er erfasst hat. Wird danach noch ein Test angemeldet oder laufeTests ein
   zweites Mal gestartet und nicht beendet, ist die Suite nicht bestanden. Deshalb zählt der Rahmen offene Läufe und
   erfasste Tests, statt sich nur einen guten Abschluss zu merken. */
let _offen = 0, _erfasst = 0, _abschluss = null;
function maengel() {
  if (_abschluss && !_abschluss.ok) return _abschluss.grund;
  if (_offen) return 'vor dem Ende der Tests beendet';
  const rest = _faelle.length - _erfasst, zahl = `${rest} ${rest === 1 ? 'Test' : 'Tests'}`;
  if (!rest) return null;
  return _abschluss ? `${zahl} erst nach dem Ende von laufeTests angemeldet und nie gelaufen` : `${zahl} angemeldet, aber laufeTests nie aufgerufen`;
}
process.on('exit', code => {
  const grund = maengel();
  if (code !== 0 || !grund) return;
  console.log(`\n  ✗  Exit 0 verhindert: ${grund}`);
  melde(false, grund, 0);
  process.exitCode = 1;
});
function melde(ok, grund, tests) {
  if (process.env.TESTS_ABSCHLUSS) fs.appendFileSync(process.env.TESTS_ABSCHLUSS, JSON.stringify({pid: process.pid, ok, grund, tests}) + '\n');
}
function schliesseAb(ok, grund) {
  _offen--; _erfasst = _faelle.length;
  if (!_abschluss || _abschluss.ok) _abschluss = {ok, grund};   /* ein früherer Fehlschlag bleibt stehen */
  melde(ok, grund, _faelle.length);
  return ok;
}

async function laufeTests(titel) {
  _offen++;
  console.log(`\n${titel}`);
  console.log('─'.repeat(titel.length));
  let ok = 0, kaputt = 0, uebersprungen = 0;
  for (const f of _faelle) {
    _aktuell = {pruefungen: 0};
    const t0 = Date.now();
    try {
      const r = await f.fn();
      const ms = Date.now() - t0;
      if (istSkip(r)) {
        uebersprungen++;
        const grund = r === 'skip' ? '' : r.skip;
        console.log(`  ○  ${f.name} — übersprungen${grund ? `: ${grund}` : ''}`);
        meldeUebersprungen(f.name, grund);
      }
      else { ok++; console.log(`  ✓  ${f.name} (${_aktuell.pruefungen} Prüfungen, ${ms} ms)`); }
    } catch (e) {
      kaputt++;
      console.log(`  ✗  ${f.name}`);
      console.log(`     ${e && e.message ? e.message : e}`);
      if (e && e.stack && !/^Error: /.test(String(e.message))) console.log(`     ${e.stack.split('\n')[1] || ''}`);
    }
  }
  console.log(`\n  ${ok} bestanden · ${kaputt} fehlgeschlagen`
    + (uebersprungen ? ` · ${uebersprungen} übersprungen` : ''));
  if (_faelle.length) return schliesseAb(kaputt === 0, kaputt ? `${kaputt} ${kaputt === 1 ? 'Test' : 'Tests'} fehlgeschlagen` : null);
  /* Mit TEST_FILTER über alle Suiten passt in den meisten keiner, das ist kein Fehler. Passt er nirgends, meldet es der Runner. */
  if (process.env.TEST_FILTER) { console.log(`  Kein Test passt zu TEST_FILTER=${process.env.TEST_FILTER}`); return schliesseAb(true, null); }
  console.log('  ✗  Die Suite enthält keinen Test');
  return schliesseAb(false, 'kein Test');
}

/* Festgelegte Engine-Dateien der Messstände (docs/korrektur-gruppe2-vorabfestlegung.md §5). Die Berichtstests
   prüfen die Werkzeuge an der index.html des Commits, auf dem gemessen wurde, nicht an der des Arbeitsstands:
   sonst würde jede Änderung der Engine-Blöcke diese Tests rot werden oder übersprungen. Die Datei kommt aus Git
   (`git show <Commit>:index.html`), einmal je Prozess. Fehlt das Objekt (flacher Klon), meldet engineDatei null;
   der Test überspringt dann mit Grund, mit REQUIRE_GIT_ENGINE=1 (in CI gesetzt) ist es ein Fehlschlag. */
const MESSSTAND = {
  skalierung:   '98aa1ad586c9de23f64ca76c26af1d7b199b7b3a',   /* Skalierung heute, K3 (skalierung-heute-vorabfestlegung.md §6) */
  evalStreuung: 'c75676396bc1841ad452cdf3840e71b2a057afd0',   /* Rauschterm S1/S2 (eval-streuung-vorabfestlegung.md) */
  vielfalt:     '6b1332d8954735a4ec5db925abe8f3b378e5c25d',   /* Vielfalt (eval-streuung-vielfalt-vorabfestlegung.md) */
  endspielNachbewertung: '8555d646bfd98243e03d07f4ba0692199dbce328',  /* main nach #494, resignKomi 0 (endspiel-nachbewertung-vorabfestlegung.md §2) */
  netzSymmetrie: '8555d646bfd98243e03d07f4ba0692199dbce328',          /* derselbe Stand (netz-symmetrie-vorabfestlegung.md §2) */
  mctsDiagnose: 'a0807d1edcff9345ee79ce1575914d3aa36d8d77'            /* main, Engine der MCTS-Diagnosen vom 31.12.2026, SHA-256 8ea3486d */
};
const _engineDateien = new Map();
function engineDatei(commit) {
  if (_engineDateien.has(commit)) return _engineDateien.get(commit);
  const {spawnSync} = require('child_process');
  const r = spawnSync('git', ['show', commit + ':index.html'], {cwd: path.join(__dirname, '..'), maxBuffer: 64 << 20});
  let datei = null;
  if (r.status === 0 && r.stdout && r.stdout.length) {
    const os = require('os');
    datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'engine-')), 'index-' + commit.slice(0, 12) + '.html');
    fs.writeFileSync(datei, r.stdout);
  }
  _engineDateien.set(commit, datei);
  return datei;
}
/* Für Tests: die Engine-Datei oder ein Grund zum Überspringen ({skip}); mit REQUIRE_GIT_ENGINE=1 ein Fehler. */
function engineOderSkip(commit) {
  const datei = engineDatei(commit);
  if (braucht('GIT_ENGINE', datei !== null, `Commit ${commit.slice(0, 12)} fehlt im Git-Objektspeicher (flacher Klon?)`))
    return {datei};
  return {skip: `Engine-Datei von ${commit.slice(0, 12)} nicht verfügbar (Git-Objekt fehlt, flacher Klon)`};
}

/* Ausgabe eines Kindprozesses: erst beenden, wenn alles übergeben ist (T-1, docs/korrektur-t1-g08-g09-vorabfestlegung.md §3).
   process.exit() direkt nach dem Schreiben verwirft, was die Pipe noch nicht angenommen hat, und meldet trotzdem Erfolg.
   Hat der Leser die Pipe geschlossen, ist die Ausgabe unvollständig: Exit 1. Nach dem Aufruf mit return aufhören, er kehrt
   sofort zurück und der Prozess endet erst danach. */
const gibAusUndEnde = text => process.stdout.write(text, fehler => process.exit(fehler ? 1 : 0));

module.exports = {gibAusUndEnde, ladeKI, schneide, STANDARD_HTML, MESSSTAND, engineDatei, engineOderSkip,
                 test, pruefe, pruefeGleich, pruefeNah, pruefeFinit, laufeTests, braucht, meldeUebersprungen, istSkip};
