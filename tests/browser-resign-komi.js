// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Schalter resignKomi im echten Browser (docs/komi-aufgabe-schalter-vorabfestlegung.md §5 Nr. 5): Das eingestellte Komi gelangt aus dem Hauptskript
   (passExtra) bis in den Worker und die Entscheidung.
     1. Schalter AN, Weiß (KI) liegt ohne Komi 5 Punkte hinten, Komi 7,5: Weiß passt statt aufzugeben, das Protokoll nennt „Rückstand nur ohne Komi“.
     2. Schalter AUS, dieselbe Stellung: Weiß gibt auf.
   Aufruf:  node tests/browser-resign-komi.js [pfad/zur/index.html] */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteServer} = require('./browser-rahmen');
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

laufeTests('Schalter resignKomi im Browser').then(async ok => {
  if (browser) await browser.close();
  if (server) server.close();
  process.exit(ok ? 0 : 1);
});
