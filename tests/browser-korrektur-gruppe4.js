// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Korrektur Gruppe 4 (docs/korrektur-gruppe4-vorabfestlegung.md) im echten Browser, über die Knöpfe der Oberfläche.

     Nr. 3  Aufgabeserie: resignQ = -1 macht jeden Zug auf Schwer „hoffnungslos“, resignStreak = 2 (wie browser-undo-aufgabe.js).
            a) Wechsel von Stufe, KI an/aus oder KI-Farbe zwischen zwei KI-Zügen: danach keine Aufgabe beim nächsten Zug;
            b) verworfene Rechnung (KI aus, Worker rechnet zu Ende, KI an) zählt nicht mit;
            c) ohne Wechsel und beim Klick auf die schon aktive Wahl Aufgabe nach zwei Zügen wie bisher.
            a) und c) auch über die Rückfall-Berechnung im Hauptthread.
     Nr. 4  Tippen, Passen, dasselbe Feld tippen: nur eine neue Vorschau, kein Stein. Ohne Passen setzt der zweite Tipp wie bisher.
     Nr. 8  Wechsel auf Leicht oder Neues Spiel während der Rechnung: nachrichtMs des Zuges auf Leicht ist null; auf Schwer bleibt es eine Zahl.

   Aufruf:  node tests/browser-korrektur-gruppe4.js [pfad/zur/index.html] */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests, STANDARD_HTML} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteServer, schliesseBrowser} = require('./browser-rahmen');

const HTML_PFAD = process.argv[2] || STANDARD_HTML;
const playwright = ladePlaywright(), chromePfad = sucheChromium(playwright);
const PFLICHT = process.env.REQUIRE_BROWSER === '1', FEHLT = {skip: 'Playwright oder Chromium nicht verfügbar'};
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

async function seite(optionen = {}) {
  const ctx = await browser.newContext(optionen), s = await ctx.newPage(), fehler = [];
  s.on('pageerror', e => fehler.push(e.message));
  await s.goto(`http://127.0.0.1:${port}/spiel.html`, {waitUntil: 'load'});
  await s.waitForFunction(() => typeof state !== 'undefined' && typeof triggerAIMove === 'function');
  const klick = wahl => s.evaluate(w => document.querySelector(w).click(), wahl);
  const ruhe = async () => { await s.waitForTimeout(30); await s.waitForFunction(() => !state.aiThinking, null, {timeout: 60000}); };
  return {ctx, s, fehler, klick, ruhe};
}
const STUFE = d => `.diff-btn[data-diff="${d}"]`, FARBE = f => `.color-btn[data-color="${f}"]`, KI = '#btn-ai-toggle';

/* ── Nr. 3 ── KI Weiß auf Schwer, Schwarz ist am Zug, Zug 100 */
async function partie({rueckfall = false, serie = 2, sims = 8} = {}) {
  const p = await seite();
  await p.s.evaluate(({rueckfall, serie, sims}) => {
    Object.assign(PARAMS, {resignQ: -1, resignStreak: serie, resignMinMoves: 0, mctsFixedSims: sims});
    state.workerDead = rueckfall; state.moveCount = 100;
  }, {rueckfall, serie, sims});
  if (!(await p.s.evaluate(() => state.aiEnabled))) await p.klick(KI);
  await p.klick(STUFE('hard')); await p.klick(FARBE(2)); await p.ruhe();
  /* Stein der Farbe am Zug; danach antwortet die KI, wenn sie am Zug ist */
  p.setze = async (x, y) => pruefe(await p.s.evaluate(([x, y]) => { const v = state.moveCount; commitMove(x, y); return state.moveCount > v; }, [x, y]), `Zug ${x},${y} möglich`);
  p.art = () => p.s.evaluate(() => (state.resignedBy ? 'aufgabe' : ({stone: 'stein', pass: 'pass', resign: 'aufgabe'})[state.aiDiag.at(-1).typ]));
  p.zug = async (x, y) => { await p.setze(x, y); await p.ruhe(); return p.art(); };
  p.ende = async () => { pruefeGleich(p.fehler.length, 0, `keine Seitenfehler ${p.fehler[0] || ''}`); await p.ctx.close(); };
  return p;
}

for (const rueckfall of [false, true]) {
  const wo = rueckfall ? 'Rückfall im Hauptthread' : 'Worker';
  for (const [name, wechsel] of [['Stufe', [STUFE('easy'), STUFE('hard')]], ['KI aus und an', [KI, KI]]]) {
    test(`Nr. 3a, ${wo}: ${name} gewechselt, die Serie beginnt neu`, async () => {
      if (!(await vorbereiten())) return FEHLT;
      const p = await partie({rueckfall});
      pruefeGleich(await p.zug(3, 3), 'stein', 'erster Zug der Serie');
      for (const w of wechsel) await p.klick(w);
      pruefeGleich(await p.zug(15, 15), 'stein', 'nach dem Wechsel keine Aufgabe');
      pruefeGleich(await p.zug(3, 15), 'aufgabe', 'nach zwei Zügen der neuen Serie Aufgabe');
      await p.ende();
    });
  }
  test(`Nr. 3a, ${wo}: KI-Farbe gewechselt, die neue Farbe erbt die Serie nicht`, async () => {
    if (!(await vorbereiten())) return FEHLT;
    const p = await partie({rueckfall});
    pruefeGleich(await p.zug(3, 3), 'stein', 'erster Zug der Serie, KI Weiß');
    await p.klick(FARBE(1)); await p.ruhe();   /* Schwarz ist am Zug, die KI zieht sofort */
    pruefeGleich(await p.art(), 'stein', 'erster Zug der KI mit Schwarz: keine Aufgabe');
    pruefeGleich(await p.zug(15, 15), 'aufgabe', 'zweiter Zug mit Schwarz: Aufgabe');
    await p.ende();
  });
  test(`Nr. 3c, ${wo}: Klick auf die schon aktive Stufe und Farbe ändert nichts`, async () => {
    if (!(await vorbereiten())) return FEHLT;
    const p = await partie({rueckfall});
    pruefeGleich(await p.zug(3, 3), 'stein', 'erster Zug der Serie');
    await p.klick(STUFE('hard')); await p.klick(FARBE(2));
    pruefeGleich(await p.zug(15, 15), 'aufgabe', 'zweiter Zug: Aufgabe wie bisher');
    await p.ende();
  });
}

test('Nr. 3b, Worker: eine verworfene Rechnung zählt nicht mit', async () => {
  if (!(await vorbereiten())) return FEHLT;
  const p = await partie();
  await p.s.evaluate(ki => { commitMove(3, 3); document.querySelector(ki).click(); }, KI);   /* in einem Schritt: KI aus, während der Worker rechnet */
  await p.s.waitForFunction(() => state.aiWorkerCtx && state.aiWorkerCtx.laeuft === null && state.aiWorkerCtx.antwort, null, {timeout: 60000});
  pruefeGleich(await p.s.evaluate(() => [state.moveCount, state.aiThinking].join(' ')), '101 false', 'die Antwort wurde verworfen');
  await p.klick(KI); await p.ruhe();
  pruefeGleich(await p.art(), 'stein', 'erster wirklicher Zug der KI: keine Aufgabe');
  await p.ende();
});

/* ── Nr. 4 ── zwei Menschen an einem Handy */
test('Nr. 4: Der Vorschau-Stein verschwindet beim Passen', async () => {
  if (!(await vorbereiten())) return FEHLT;
  const p = await seite({hasTouch: true, viewport: {width: 412, height: 900}});
  if (await p.s.evaluate(() => state.aiEnabled)) await p.klick(KI);
  const tippe = async (x, y) => {
    const o = await p.s.evaluate(([x, y]) => { canvas.scrollIntoView({block: 'center'}); const r = canvas.getBoundingClientRect(), k = r.width / canvas.width; return [r.left + (layout.MARGIN + x * layout.CELL) * k, r.top + (layout.MARGIN + y * layout.CELL) * k]; }, [x, y]);
    await p.s.touchscreen.tap(...o);
  };
  const stand = () => p.s.evaluate(() => [state.board[3 * 19 + 3], pendingTouch ? 'vorschau' : 'keine', state.currentPlayer].join(' '));
  await tippe(3, 3); pruefeGleich(await stand(), '0 vorschau 1', 'erster Tipp von Schwarz: Vorschau');
  await p.klick('#btn-pass'); pruefeGleich(await stand(), '0 keine 2', 'Schwarz passt: Vorschau weg, Weiß am Zug');
  await tippe(3, 3); pruefeGleich(await stand(), '0 vorschau 2', 'erster Tipp von Weiß auf dasselbe Feld: nur Vorschau');
  await tippe(3, 3); pruefeGleich(await stand(), '2 keine 1', 'zweiter Tipp setzt wie bisher');
  pruefeGleich(p.fehler.length, 0, `keine Seitenfehler ${p.fehler[0] || ''}`);
  await p.ctx.close();
});

/* ── Nr. 8 ── */
for (const [name, unterbrich] of [['Wechsel auf Leicht', async p => { await p.klick(STUFE('easy')); }],
  ['Neues Spiel, dann Leicht', async p => { await p.klick('#btn-reset'); await p.klick(STUFE('easy')); await p.setze(3, 3); }]]) {
  test(`Nr. 8: nachrichtMs nach „${name}“ während der Rechnung`, async () => {
    if (!(await vorbereiten())) return FEHLT;
    const p = await partie({serie: 20, sims: 4000});
    await p.setze(15, 3); await p.s.waitForTimeout(400);
    pruefe(await p.s.evaluate(() => state.aiThinking), 'die KI rechnet noch');
    await unterbrich(p); await p.ruhe();
    const d = () => p.s.evaluate(() => state.aiDiag.at(-1));
    pruefeGleich((await d()).nachrichtMs, null, 'Zug auf Leicht: kein Nachrichtenweg');
    await p.s.evaluate(() => { PARAMS.mctsFixedSims = 8; }); await p.klick(STUFE('hard'));
    await p.zug(9, 9); const e = await d();
    pruefe(typeof e.nachrichtMs === 'number' && e.nachrichtMs >= 0 && e.nachrichtMs <= e.dauerMs, `Schwer: nachrichtMs ${e.nachrichtMs} von ${e.dauerMs} ms`);
    await p.ende();
  });
}

laufeTests('Korrektur Gruppe 4 (Browser)').then(async ok => {
  if (browser) await schliesseBrowser(browser);
  if (server) server.close();
  process.exit(ok ? 0 : 1);
});
