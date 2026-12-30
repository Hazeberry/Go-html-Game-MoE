// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Schalter resignKomi im echten Browser (docs/komi-aufgabe-schalter-vorabfestlegung.md §5 Nr. 5): Das eingestellte Komi gelangt aus dem Hauptskript
   (passExtra) bis in den Worker und die Entscheidung.
     1. Schalter AN, Weiß (KI) liegt ohne Komi 5 Punkte hinten, Komi 7,5: Weiß passt statt aufzugeben, das Protokoll nennt „Rückstand nur ohne Komi“.
     2. Schalter AUS, dieselbe Stellung: Weiß gibt auf.
   Standard 1 (docs/resign-komi-aktivierung-vorabfestlegung.md §7), der Schalter wird nicht angefasst:
     3. Dieselbe Stellung auf Leicht, Mittel und Schwer: Weiß passt. Passt auch Schwarz, entfernt die Schlusszählung die hier toten weißen
        Steine, und Schwarz gewinnt (die Rohfläche zählte sie als lebend, §4).
     4. Territory: Weiß gibt weiter auf (Grenze der Regel, §3).
     5. Die ganze Zugfolge aus #489 bis zum Partieende: Weiß passt dreimal und gewinnt 185,5 zu 183.
     6. Eine im Dashboard gespeicherte 0 gilt nach dem Neuladen weiter.
   Aufruf:  node tests/browser-resign-komi.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), path = require('path');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteServer, schliesseBrowser} = require('./browser-rahmen');
const R = require('./resign-komi-stellungen');

const HTML_PFAD = process.argv[2] || STANDARD_HTML;
const playwright = ladePlaywright();
const chromePfad = sucheChromium(playwright);
const PFLICHT = process.env.REQUIRE_BROWSER === '1';
let browser = null, server = null, port = 0;

async function vorbereiten() {
  if (browser) return true;
  if (!playwright || !chromePfad) {
    if (PFLICHT) throw new Error(`REQUIRE_BROWSER=1, aber ${!playwright ? 'Playwright' : 'Chromium'} ist nicht auffindbar.`);
    return false;
  }
  browser = await playwright.chromium.launch({executablePath: chromePfad});
  ({server, port} = await starteServer(HTML_PFAD));
  return true;
}

async function lauf(schalter) {
  const E = ladeKI({htmlPfad: HTML_PFAD, mitNetz: false});
  const w5 = R.weissHinten(E, 5);
  if (!w5) throw new Error('Stellung „Weiß 5 hinten“ nicht herstellbar');
  const ctx = await browser.newContext(), s = await ctx.newPage(), fehler = [];
  s.on('pageerror', e => fehler.push(e.message));
  await s.goto(`http://127.0.0.1:${port}/spiel.html`, {waitUntil: 'load'});
  await s.waitForFunction(() => typeof state !== 'undefined' && typeof triggerAIMove === 'function' && typeof passExtra === 'function');
  const komi = await s.evaluate(() => passExtra().komi);
  await s.evaluate(({brett, schalter}) => {
    PARAMS.resignKomi = schalter; PARAMS.resignAllDeadStreak = 1; PARAMS.resignMinMoves = 60;
    state.aiEnabled = true; state.aiColor = 2; state.aiDifficulty = 'hard';
    for (let i = 0; i < brett.length; i++) state.board[i] = brett[i];
    state.currentPlayer = 2; state.moveCount = 100; state.consecutivePasses = 0; state.gameOver = false;
    drawStateToCache(); render(); updateUI();
    triggerAIMove();
  }, {brett: Array.from(w5), schalter});
  await s.waitForFunction(() => state.gameOver || !state.aiThinking, null, {timeout: 30000});
  await s.waitForTimeout(300);
  const aus = await s.evaluate(() => ({log: state.log.join('\n'), gameOver: state.gameOver, resignedBy: state.resignedBy, worker: !!state.aiWorker}));
  await ctx.close();
  return {...aus, komi, fehler};
}

test('Schalter an, Weiß 5 Punkte ohne Komi hinten, Komi 7,5 aus der Oberfläche: Weiß passt, das Protokoll nennt „Rückstand nur ohne Komi“', async () => {
  if (!(await vorbereiten())) return 'skip';
  const r = await lauf(1);
  pruefeGleich(r.komi, 7.5, 'passExtra() liefert das eingestellte Komi');
  pruefe(r.worker, 'die Entscheidung kam über den Worker (state.aiWorker vorhanden), nicht über den Hauptthread');
  pruefe(!r.gameOver && r.resignedBy === null, 'keine Aufgabe: ' + r.log.slice(-200));
  pruefe(/Rückstand nur ohne Komi/.test(r.log), 'das Protokoll nennt den Grund: ' + r.log.slice(-200));
  pruefeGleich(r.fehler.length, 0, `keine Seitenfehler ${r.fehler[0] || ''}`);
});
test('Schalter aus, dieselbe Stellung: Weiß gibt auf, wie bisher', async () => {
  if (!(await vorbereiten())) return 'skip';
  const r = await lauf(0);
  pruefe(r.gameOver && r.resignedBy === 2, 'Weiß gibt auf: ' + r.log.slice(-200));
  pruefe(/todgeboren/.test(r.log) && !/Rückstand nur ohne Komi/.test(r.log), 'Begründung ohne Komi-Zusatz');
  pruefeGleich(r.fehler.length, 0, `keine Seitenfehler ${r.fehler[0] || ''}`);
});

async function neueSeite() {
  const ctx = await browser.newContext(), s = await ctx.newPage(), fehler = [];
  s.on('pageerror', e => fehler.push(e.message));
  await laden(s);
  return {ctx, s, fehler};
}
async function laden(s) {
  await s.goto(`http://127.0.0.1:${port}/spiel.html`, {waitUntil: 'load'});
  await s.waitForFunction(() => typeof state !== 'undefined' && typeof triggerAIMove === 'function' && typeof passExtra === 'function');
}
/* „Weiß 5 hinten“ aufbauen und die KI (Weiß) ziehen lassen; resignKomi bleibt, wie die Seite es geladen hat. */
async function teststellung(s, stufe, wertung) {
  const w5 = Array.from(R.weissHinten(ladeKI({htmlPfad: HTML_PFAD, mitNetz: false}), 5));
  await s.evaluate(({brett, stufe, wertung}) => {
    PARAMS.resignAllDeadStreak = 1;
    state.scoringMode = wertung; state.aiEnabled = true; state.aiColor = 2; state.aiDifficulty = stufe;
    for (let i = 0; i < brett.length; i++) state.board[i] = brett[i];
    state.currentHash = computeZobrist(state.board); state.hashListe = [state.currentHash]; state.brettListe = [cloneBoard(state.board)];
    state.stellungen = Stellungsgeschichte.aus(state.hashListe, state.brettListe);
    state.currentPlayer = 2; state.moveCount = 100; state.consecutivePasses = 0; state.gameOver = false;
    drawStateToCache(); render(); updateUI();
    triggerAIMove();
  }, {brett: w5, stufe, wertung});
  await s.waitForFunction(() => state.gameOver || state.currentPlayer === 1 && !state.aiThinking, null, {timeout: 30000});
  return s.evaluate(() => ({log: state.log.slice(-2).join('\n'), aufgabe: state.resignedBy, ende: state.gameOver, schalter: PARAMS.resignKomi}));
}
/* Schwarz passt über den Knopf; danach der angezeigte und der gezählte Endstand */
async function schwarzPasst(s) {
  await s.click('#btn-pass');
  await s.waitForFunction(() => state.gameOver, null, {timeout: 10000});
  return s.evaluate(() => { const a = finalAreaScore(); return {S: a[1], W: a[2] + KOMI, anzeige: document.getElementById('final-score').textContent, aufgabe: state.resignedBy}; });
}

for (const stufe of ['easy', 'medium', 'hard']) {
  test(`Standard, Stufe ${stufe}: Weiß 5 ohne Komi hinten passt; nach dem Pass von Schwarz zählt der Schluss die toten Steine nicht, Schwarz gewinnt`, async () => {
    if (!(await vorbereiten())) return 'skip';
    const {ctx, s, fehler} = await neueSeite();
    const r = await teststellung(s, stufe, 'area');
    pruefe(!r.ende && r.aufgabe === null && /Rückstand nur ohne Komi/.test(r.log), 'Weiß passt: ' + r.log);
    pruefeGleich(r.schalter, 1, 'die Seite lädt mit resignKomi 1');
    const e = await schwarzPasst(s);
    await ctx.close();
    pruefeGleich(`${e.S}/${e.W}`, '361/7.5', 'die weißen Steine sind tot, das Ergebnis stimmt');
    pruefeGleich(e.anzeige, 'Schwarz +353.5', 'Anzeige');
    pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
  });
}

test('Standard, Territory: Weiß gibt in derselben Stellung weiter auf (die Regel gilt nur für die Flächenwertung)', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await neueSeite();
  const r = await teststellung(s, 'hard', 'territory');
  await ctx.close();
  pruefe(r.ende && r.aufgabe === 2, 'Aufgabe: ' + r.log);
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
});

test('Standard, #489: Weiß (KI, Schwer) passt nach 2137, 2139 und 2141; Schwarz passt, Weiß gewinnt 185,5 zu 183', async () => {
  if (!(await vorbereiten())) return 'skip';
  const sgf = fs.readFileSync(path.join(__dirname, '..', 'docs', 'daten', 'benson-komi', 'komi-superko.sgf'), 'utf8');
  const zuege = [...sgf.matchAll(/;([BW])\[([a-s]{2})?\]/g)].map(([, f, p]) => [f === 'B' ? 1 : 2, p ? p.charCodeAt(0) - 97 + 19 * (p.charCodeAt(1) - 97) : -1]);
  const {ctx, s, fehler} = await neueSeite();
  const r = await s.evaluate(async zuege => {
    state.aiEnabled = false; state.aiColor = 2; state.aiDifficulty = 'hard';
    const antworten = [];
    const ki = async () => {
      const vorher = state.moveCount;
      state.aiEnabled = true; triggerAIMove();
      for (let i = 0; i < 1000 && !state.gameOver && state.moveCount === vorher; i++) await new Promise(f => setTimeout(f, 20));
      state.aiEnabled = false;
      antworten.push(state.resignedBy ? 'aufgabe' : /passt/.test(state.log.slice(-2)[0]) ? 'pass' : state.log.slice(-2).join(' '));
    };
    for (let i = 0; i < zuege.length && !state.gameOver; i++) {
      const [f, p] = zuege[i];
      if (state.currentPlayer !== f) return {fehler: `Halbzug ${i + 1}: falsche Farbe am Zug`};
      if (i === 2137 || i === 2139) await ki();   /* hier passt Weiß in der Vorlage */
      else if (p < 0) pass();
      else { placeStone(p % 19, p / 19 | 0); if (state.board[p] !== f) return {fehler: `Halbzug ${i + 1} nicht angenommen`}; }
    }
    if (!state.gameOver) await ki();
    render(); updateUI();
    return {antworten: antworten.join(), zuege: state.moveCount, ende: state.gameOver, schalter: PARAMS.resignKomi};
  }, zuege);
  pruefe(!r.fehler, 'die Zugfolge läuft über die Spielfunktionen: ' + r.fehler);
  pruefeGleich(r.antworten, 'pass,pass,pass', 'Entscheidungen von Weiß');
  pruefeGleich(r.schalter, 1, 'Standard 1, nicht angefasst');
  pruefe(!r.ende && r.zuege === 2142, `die Partie läuft weiter (${r.zuege})`);
  const e = await schwarzPasst(s);
  await ctx.close();
  pruefeGleich(`${e.W}/${e.S}`, '185.5/183', 'Schlusszählung Weiß/Schwarz');
  pruefeGleich(e.anzeige, 'Weiß +2.5', 'Anzeige');
  pruefeGleich(e.aufgabe, null, 'ohne Aufgabe');
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
});

test('Dashboard: eine gespeicherte 0 gilt nach dem Neuladen weiter, Weiß gibt dann auf; ohne Gespeichertes gilt 1', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await neueSeite();
  const gespeichert = await s.evaluate(() => { PARAMS.resignKomi = 0; dashSave(); return JSON.parse(localStorage.getItem('go_params')).abweichungen.resignKomi; });
  pruefeGleich(gespeichert, 0, 'die Abweichung 0 ist gespeichert');
  await laden(s);
  const r = await teststellung(s, 'hard', 'area');
  pruefeGleich(r.schalter, 0, 'nach dem Neuladen 0');
  pruefeGleich(r.aufgabe, 2, 'Weiß gibt auf: ' + r.log);
  await s.evaluate(() => localStorage.removeItem('go_params'));
  await laden(s);
  pruefeGleich(await s.evaluate(() => PARAMS.resignKomi), 1, 'ohne Gespeichertes 1');
  await ctx.close();
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
});

laufeTests('Schalter resignKomi im Browser').then(async ok => {
  if (browser) await schliesseBrowser(browser);
  if (server) server.close();
  process.exit(ok ? 0 : 1);
});
