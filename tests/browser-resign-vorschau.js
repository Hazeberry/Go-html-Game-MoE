// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Schalter resignVorschau im echten Browser (docs/resign-vorschau-vorabfestlegung.md §6 Nr. 9): Komi (passExtra) und Schalter kommen in der
   Entscheidung an, über den Worker und über die Rückfall-Berechnung im Hauptthread.
   Stellung aus tests/resign-vorschau-szenarien.js: ohne Komi steht es nach der Zählvorschau 0 zu 0, mit 7,5 Komi liegt Weiß vorn. resignQ −1 macht
   jede Suche „hoffnungslos“, resignStreak 2: Die zweite Antwort der KI ist die erste fällige Aufgabe.
     1. Schalter 1, KI Weiß: Aufgabe zurückgehalten, der Zusatz steht im Protokoll und in den Zugdaten des Fehlerberichts.
     2. Schalter 0, dieselbe Stellung: Weiß gibt auf, der Text nennt keine Zählvorschau.
     3. Schalter 1, KI Schwarz: hinten, Aufgabe mit Zählvorschau im Protokoll.
     4. Schalter 1, Territory: Weiß gibt auf wie bei 0.
     5. „Rückgängig“ beginnt die Serie neu.
     6. Dashboard: Die Zeile zeigt 0; eine gespeicherte 1 gilt nach dem Neuladen bis in die Entscheidung.
   Aufruf:  node tests/browser-resign-vorschau.js [pfad/zur/index.html] */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteServer, schliesseBrowser} = require('./browser-rahmen');
const S = require('./resign-vorschau-szenarien');

const HTML_PFAD = process.argv[2] || STANDARD_HTML;
const playwright = ladePlaywright();
const chromePfad = sucheChromium(playwright);
const PFLICHT = process.env.REQUIRE_BROWSER === '1';
let browser = null, server = null, port = 0;
const OHNE = {skip: 'Playwright oder Chromium nicht verfügbar'};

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
async function laden(s) {
  await s.goto(`http://127.0.0.1:${port}/spiel.html`, {waitUntil: 'load'});
  await s.waitForFunction(() => typeof state !== 'undefined' && typeof triggerAIMove === 'function' && typeof undo === 'function');
}
/* Seite mit der Teststellung, der Mensch ist am Zug. schalter null: PARAMS.resignVorschau bleibt, wie die Seite es geladen hat. */
async function aufbauen(s, {ki = 2, schalter = 1, rueckfall = false, wertung = 'area'} = {}) {
  await s.evaluate(({brett, ki, schalter, rueckfall, wertung}) => {
    Object.assign(PARAMS, {resignQ: -1, resignStreak: 2, resignMinMoves: 0, mctsFixedSims: 8});
    if (schalter !== null) PARAMS.resignVorschau = schalter;
    state.scoringMode = wertung; state.aiEnabled = true; state.aiColor = ki; state.aiDifficulty = 'hard';
    if (rueckfall) state.workerDead = true;
    for (let i = 0; i < 361; i++) state.board[i] = brett[i];
    state.currentPlayer = 3 - ki; state.moveCount = 100; state.consecutivePasses = 0; state.gameOver = false;
    drawStateToCache(); render(); updateUI();
  }, {brett: Array.from(S.brett()), ki, schalter, rueckfall, wertung});
}
/* Der Mensch zieht, die KI antwortet: {art, info, log} der KI-Antwort */
async function zug(s, [x, y]) {
  const ok = await s.evaluate(({x, y}) => { const r = placeStone(x, y); render(); updateUI(); if (r.ok) triggerAIMove(); return r.ok; }, {x, y});
  if (!ok) throw new Error(`Zug ${x},${y} nicht möglich`);
  await s.waitForTimeout(50);
  await s.waitForFunction(() => !state.aiThinking, null, {timeout: 60000});
  return s.evaluate(() => ({art: state.resignedBy === state.aiColor ? 'aufgabe' : state.aiDiag.at(-1).typ, info: state.aiDiag.at(-1).info, log: state.log.slice(-3).join(' | '), worker: !!state.aiWorker}));
}
async function mitSeite(fn) {
  if (!(await vorbereiten())) return OHNE;
  const ctx = await browser.newContext(), s = await ctx.newPage(), fehler = [];
  s.on('pageerror', e => fehler.push(e.message));
  try { await laden(s); await fn(s); } finally { await ctx.close(); }
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
}
/* Züge des Menschen in der eigenen Hälfte. Setzt die KI einen Stein in ein großes offenes Feld des Gegners, zählt es nicht mehr als dessen Gebiet, und
   der Stand springt um rund 90 Punkte. Für die Tests zählt nur, auf welcher Seite der 0 die KI liegt. */
const ZUEGE = {1: [[14, 12], [15, 14], [13, 10]], 2: [[4, 12], [3, 14], [5, 10]]};   /* nach Farbe der KI: Schwarz bekommt weiße Züge rechts, Weiß schwarze links */
const GEHALTEN = /Aufgabe zurückgehalten \(Zählvorschau \+\d+\.\d\)/;

test('Die Teststellung: nach der Zählvorschau ohne Komi 0, mit dem Komi der Oberfläche liegt Weiß 7,5 vorn', () => mitSeite(async s => {
  const E = ladeKI({htmlPfad: HTML_PFAD, mitNetz: false}), komi = await s.evaluate(() => passExtra().komi);
  pruefeGleich(komi, 7.5, 'passExtra() liefert das Komi der Oberfläche');
  pruefeGleich(S.stand(E, S.brett(), 1, 0), 0, 'ohne Komi 0');
  pruefeGleich(S.stand(E, S.brett(), 2, komi), 7.5, 'mit Komi Weiß +7,5');
}));

for (const rueckfall of [false, true]) {
  const wo = rueckfall ? 'Rückfall im Hauptthread' : 'Worker';
  test(`Schalter 1, KI Weiß, ${wo}: die fällige Aufgabe wird zurückgehalten und steht im Protokoll`, () => mitSeite(async s => {
    await aufbauen(s, {rueckfall});
    const a = await zug(s, ZUEGE[2][0]), b = await zug(s, ZUEGE[2][1]);
    pruefe(a.art === 'stone' && !GEHALTEN.test(a.info), 'Serie 1: Zug ohne Zusatz: ' + a.log);
    pruefeGleich(b.art, 'stone', 'Serie 2: Zug statt Aufgabe: ' + b.log);
    pruefe(GEHALTEN.test(b.log), 'das Protokoll nennt die zurückgehaltene Aufgabe: ' + b.log);
    pruefe(GEHALTEN.test(b.info), 'die Zugdaten des Fehlerberichts auch: ' + b.info);
    pruefeGleich(b.worker, !rueckfall, wo);
  }));
  test(`Schalter 0, dieselbe Stellung, ${wo}: Weiß gibt auf, ohne Zählvorschau im Text`, () => mitSeite(async s => {
    await aufbauen(s, {rueckfall, schalter: 0});
    pruefeGleich((await zug(s, ZUEGE[2][0])).art, 'stone', 'Serie 1: Zug');
    const b = await zug(s, ZUEGE[2][1]);
    pruefe(b.art === 'aufgabe' && !/Zählvorschau/.test(b.log), 'Serie 2: Aufgabe wie bisher: ' + b.log);
    pruefeGleich(b.worker, !rueckfall, wo);
  }));
}
test('Schalter 1, KI Schwarz (mit Komi hinten): Aufgabe, das Protokoll nennt die Zählvorschau', () => mitSeite(async s => {
  await aufbauen(s, {ki: 1});
  pruefeGleich((await zug(s, ZUEGE[1][0])).art, 'stone', 'Serie 1: Zug');
  const b = await zug(s, ZUEGE[1][1]);
  pruefe(b.art === 'aufgabe' && /gibt auf/.test(b.log) && / · Zählvorschau -\d+\.\d/.test(b.log), 'Serie 2: ' + b.log);
}));
test('Schalter 1, Territory: Weiß gibt auf wie bei 0', () => mitSeite(async s => {
  await aufbauen(s, {wertung: 'territory'});
  await zug(s, ZUEGE[2][0]);
  const b = await zug(s, ZUEGE[2][1]);
  pruefe(b.art === 'aufgabe' && !/Zählvorschau/.test(b.log), 'Serie 2: ' + b.log);
}));
test('„Rückgängig“ nach einer zurückgehaltenen Aufgabe beginnt die Serie neu', () => mitSeite(async s => {
  await aufbauen(s);
  await zug(s, ZUEGE[2][0]);
  pruefe(GEHALTEN.test((await zug(s, ZUEGE[2][1])).info), 'Serie 2: zurückgehalten');
  const kiAmZug = await s.evaluate(() => { document.getElementById('btn-undo').click(); return state.aiThinking; });
  pruefe(!kiAmZug, 'nach Rückgängig ist der Mensch am Zug');
  const c = await zug(s, ZUEGE[2][1]), d = await zug(s, ZUEGE[2][2]);
  pruefe(c.art === 'stone' && !GEHALTEN.test(c.info), 'derselbe Zug noch einmal: Serie 1, keine fällige Aufgabe: ' + c.info);
  pruefe(d.art === 'stone' && GEHALTEN.test(d.info), 'danach Serie 2, wieder zurückgehalten: ' + d.info);
}));
test('Dashboard: Die Zeile zeigt 0; eine dort gesetzte und gespeicherte 1 gilt nach dem Neuladen bis in die Entscheidung', () => mitSeite(async s => {
  const zeile = () => s.evaluate(() => { const e = document.getElementById('pd-resignVorschau'); return e && {wert: e.value, min: e.min, max: e.max, param: PARAMS.resignVorschau}; });
  pruefeGleich(JSON.stringify(await zeile()), JSON.stringify({wert: '0', min: '0', max: '1', param: 0}), 'Zeile und Standard');
  await s.evaluate(() => { const e = document.getElementById('pd-resignVorschau'); e.value = '1'; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); dashSave(); });
  pruefeGleich(await s.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('go_params')).abweichungen)), '{"resignVorschau":1}', 'gespeichert ist nur diese Abweichung');
  await laden(s);
  pruefeGleich(JSON.stringify(await zeile()), JSON.stringify({wert: '1', min: '0', max: '1', param: 1}), 'nach dem Neuladen');
  await aufbauen(s, {schalter: null});
  await zug(s, ZUEGE[2][0]);
  pruefe(GEHALTEN.test((await zug(s, ZUEGE[2][1])).info), 'die gespeicherte 1 hält die Aufgabe zurück');
}));

laufeTests('Schalter resignVorschau im Browser').then(async ok => {
  if (browser) await schliesseBrowser(browser);
  if (server) server.close();
  process.exit(ok ? 0 : 1);
});
