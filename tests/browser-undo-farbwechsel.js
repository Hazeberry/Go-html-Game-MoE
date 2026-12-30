// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Befund 5 aus der Prüfung von main (685357d): Wechselt man die KI-Farbe von Weiß auf
   Schwarz, während die KI über ihren weißen Zug nachdenkt, ist man danach selbst am Zug.
   Wenn die Antwort eintrifft, wurde „Rückgängig“ nicht wieder freigegeben, obwohl ein
   Undo-Eintrag da ist (aiThinking war true, die Schaltfläche stand deshalb auf gesperrt).

     1. Während die KI denkt, ist „Rückgängig“ gesperrt.
     2. Nach dem Farbwechsel und dem Eintreffen der (nun nicht mehr passenden) Antwort ist
        aiThinking aus, „Rückgängig“ frei und kein Stein von der Antwort gesetzt.
     3. Kontrolle: eine passende Antwort setzt ihren Stein und gibt „Rückgängig“ ebenfalls frei.
        Tests 1 und 3 rufen applyAIResult direkt auf; sie erreichen damit nur den Weg von Schwer.
     4. Leicht und Mittel über den echten Weg (Gruppe 3, docs/korrektur-gruppe3-vorabfestlegung.md §2):
        triggerAIMove, Farbwechsel per Klick, der 50-ms-Timer kehrt vor der Rechnung zurück. Danach ist
        aiThinking aus, „Rückgängig“ frei, kein Stein gesetzt. Am Stand vor Gruppe 3 blieb der Knopf gesperrt.

   Aufruf:  node tests/browser-undo-farbwechsel.js [pfad/zur/index.html] */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests, STANDARD_HTML} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteServer, schliesseBrowser} = require('./browser-rahmen');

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

async function seite() {
  const ctx = await browser.newContext(), s = await ctx.newPage(), fehler = [];
  s.on('pageerror', e => fehler.push(e.message));
  await s.goto(`http://127.0.0.1:${port}/spiel.html`, {waitUntil: 'load'});
  await s.waitForFunction(() => typeof state !== 'undefined' && typeof applyAIResult === 'function');
  return {ctx, s, fehler};
}

/* Mensch (Schwarz) hat D4 gesetzt, die KI (Weiß) denkt über ihren Zug nach. */
const AUFBAU = () => {
  state.aiEnabled = true; state.aiColor = 2; state.aiDifficulty = 'easy';
  placeStone(3, 15);                       /* Schwarz; legt den Undo-Eintrag an */
  state.aiThinking = true; state.aiRequestId = 7;
  updateUndoButton();
  return {undo: state.undoStack.length, gesperrt: document.getElementById('btn-undo').disabled, aktuell: state.currentPlayer};
};

test('Farbwechsel während der KI-Rechnung: „Rückgängig“ wird nach der Antwort wieder frei (Befund 5)', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await seite();
  const vor = await s.evaluate(AUFBAU);
  pruefeGleich(vor.undo, 1, 'ein Undo-Eintrag');
  pruefeGleich(vor.aktuell, 2, 'Weiß (KI) ist am Zug');
  pruefeGleich(vor.gesperrt, true, 'während die KI denkt, ist Rückgängig gesperrt');
  const nach = await s.evaluate(() => {
    document.querySelector('.color-btn[data-color="1"]').click();            /* KI wird Schwarz, man ist selbst Weiß am Zug */
    const steine = state.board.filter(Boolean).length;
    applyAIResult({type: 'stone', x: 15, y: 3, info: ''}, state.aiRequestId); /* die Antwort der alten KI-Farbe */
    return {aiColor: state.aiColor, denkt: state.aiThinking, undo: state.undoStack.length,
            gesperrt: document.getElementById('btn-undo').disabled, steine, steineDanach: state.board.filter(Boolean).length};
  });
  pruefeGleich(nach.aiColor, 1, 'KI ist jetzt Schwarz');
  pruefeGleich(nach.denkt, false, 'aiThinking ist aus');
  pruefeGleich(nach.steineDanach, nach.steine, 'die veraltete Antwort setzt keinen Stein');
  pruefeGleich(nach.undo, 1, 'der Undo-Eintrag ist noch da');
  pruefeGleich(nach.gesperrt, false, 'Rückgängig ist wieder frei');
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
  await ctx.close();
});

test('Kontrolle: eine passende Antwort setzt den Stein und gibt „Rückgängig“ frei', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await seite();
  await s.evaluate(AUFBAU);
  const nach = await s.evaluate(() => {
    const steine = state.board.filter(Boolean).length;
    applyAIResult({type: 'stone', x: 15, y: 3, info: ''}, state.aiRequestId);
    return {denkt: state.aiThinking, gesperrt: document.getElementById('btn-undo').disabled, undo: state.undoStack.length,
            steine, steineDanach: state.board.filter(Boolean).length};
  });
  pruefeGleich(nach.steineDanach, nach.steine + 1, 'Weiß hat gesetzt');
  pruefeGleich(nach.denkt, false, 'aiThinking ist aus');
  pruefeGleich(nach.gesperrt, false, 'Rückgängig ist frei');
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
  await ctx.close();
});

for (const stufe of ['easy', 'medium']) {
  test(`Farbwechsel während der KI-Rechnung auf ${stufe === 'easy' ? 'Leicht' : 'Mittel'}: echter Timer-Weg, „Rückgängig“ wird frei (Gruppe 3)`, async () => {
    if (!(await vorbereiten())) return 'skip';
    const {ctx, s, fehler} = await seite();
    const r = await s.evaluate(async st => {
      state.aiEnabled = true; state.aiColor = 2; state.aiDifficulty = st;
      placeStone(3, 15);                                   /* Mensch Schwarz D4; legt den Undo-Eintrag an */
      if (!state.aiThinking) triggerAIMove();              /* KI (Weiß) beginnt zu rechnen */
      const vor = {denkt: state.aiThinking, gesperrt: document.getElementById('btn-undo').disabled, steine: state.board.filter(Boolean).length};
      document.querySelector('.color-btn[data-color="1"]').click();   /* KI wird Schwarz, man ist selbst Weiß am Zug */
      await new Promise(res => setTimeout(res, 300));      /* der 50-ms-Timer ist abgelaufen */
      return {vor, aiColor: state.aiColor, amZug: state.currentPlayer, denkt: state.aiThinking, undo: state.undoStack.length,
              gesperrt: document.getElementById('btn-undo').disabled, steine: state.board.filter(Boolean).length};
    }, stufe);
    pruefeGleich(r.vor.denkt, true, 'die KI rechnet');
    pruefeGleich(r.vor.gesperrt, true, 'währenddessen ist Rückgängig gesperrt');
    pruefeGleich(r.aiColor, 1, 'KI ist jetzt Schwarz');
    pruefeGleich(r.amZug, 2, 'der Mensch (Weiß) ist am Zug');
    pruefeGleich(r.denkt, false, 'aiThinking ist aus');
    pruefeGleich(r.steine, r.vor.steine, 'kein Stein von der abgebrochenen Rechnung');
    pruefeGleich(r.undo, 1, 'der Undo-Eintrag ist da');
    pruefeGleich(r.gesperrt, false, 'Rückgängig ist wieder frei');
    pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
    await ctx.close();
  });
}

laufeTests('Rückgängig nach Farbwechsel im Browser').then(async ok => {
  if (browser) await schliesseBrowser(browser);
  if (server) server.close();
  process.exit(ok ? 0 : 1);
});
