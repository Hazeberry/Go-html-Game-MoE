// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* „Rückgängig“ setzt die Aufgabeserien zurück (docs/undo-aufgabeserie-vorabfestlegung.md §4), im echten Browser.

   Q-Serie (_hopelessStreak): PARAMS.resignQ = -1 macht jeden MCTS-Zug „hoffnungslos“ (wie der Test der Komi-Untersuchung),
   resignStreak = 2. Strukturelle Serie (_allDeadStreak): Stellung aus tests/resign-komi-stellungen.js, Weiß (KI) liegt 5 Punkte
   hinten und hat nur todgeborene Züge; Schwarz hat zusätzlich freie innere Punkte zum Ziehen; resignAllDeadStreak = 2.
   Je Serie, über den Worker und über die Rückfall-Berechnung im Hauptthread (state.workerDead):
     a) dreimal derselbe menschliche Zug, KI-Antwort, Rückgängig: keine Aufgabe (am Stand vor der Korrektur rot);
     b) ohne Rückgängig gibt die KI nach zwei Zügen der Serie auf wie bisher;
     c) nach einer Aufgabe und Rückgängig gibt die KI nicht beim nächsten Zug auf, sondern erst nach zwei weiteren.
   Dazu: Die Engine-Blöcke behalten ihre Prüfsummen gegenüber dem Stand vor der Korrektur (6ac7fd0).

   Aufruf:  node tests/browser-undo-aufgabe.js [pfad/zur/index.html] */
'use strict';
const path = require('path');
const {execFileSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML, engineOderSkip} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteServer} = require('./browser-rahmen');
const R = require('./resign-komi-stellungen');

const HTML_PFAD = process.argv[2] || STANDARD_HTML;
const VORHER = '6ac7fd010a420ecf998b2bc65ee8d3b0add385f7';   /* main vor der Korrektur (nach #537) */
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

/* Stellung der strukturellen Serie: Weiß 5 hinten, alle weißen Züge todgeboren; Schwarz bekommt freie Punkte in der linken Spalte
   (einzelne schwarze Augen, für Weiß Selbstmord), auf denen es ziehen kann, ohne an der Lage von Weiß etwas zu ändern. */
const FREI_SCHWARZ = [[0, 6], [0, 9], [0, 12]];
function stellungStrukturell() {
  const E = ladeKI({htmlPfad: HTML_PFAD, mitNetz: false});
  const b = R.weissHinten(E, 5);
  if (!b) throw new Error('Stellung „Weiß 5 hinten“ nicht herstellbar');
  for (const [x, y] of FREI_SCHWARZ) { if (b[R.idx(x, y)] !== 1) throw new Error('freier Punkt nicht schwarz'); b[R.idx(x, y)] = 0; }
  return Array.from(b);
}

/* Eine Seite mit KI Weiß (Schwer), Schwarz am Zug, Zug 100. art 'q' oder 's'; rueckfall: Hauptthread statt Worker. */
async function seite({art, rueckfall}) {
  const ctx = await browser.newContext(), s = await ctx.newPage(), fehler = [];
  s.on('pageerror', e => fehler.push(e.message));
  await s.goto(`http://127.0.0.1:${port}/spiel.html`, {waitUntil: 'load'});
  await s.waitForFunction(() => typeof state !== 'undefined' && typeof triggerAIMove === 'function' && typeof undo === 'function');
  const brett = art === 's' ? stellungStrukturell() : new Array(361).fill(0);
  await s.evaluate(({brett, art, rueckfall}) => {
    if (art === 'q') Object.assign(PARAMS, {resignQ: -1, resignStreak: 2, resignMinMoves: 0, mctsFixedSims: 8});
    else Object.assign(PARAMS, {resignAllDeadStreak: 2, resignMinMoves: 0, resignKomi: 0});
    state.aiEnabled = true; state.aiColor = 2; state.aiDifficulty = 'hard';
    if (rueckfall) state.workerDead = true;
    for (let i = 0; i < 361; i++) state.board[i] = brett[i];
    state.currentPlayer = 1; state.moveCount = 100; state.consecutivePasses = 0; state.gameOver = false;
    drawStateToCache(); render(); updateUI();
  }, {brett, art, rueckfall});
  const warte = async () => { await s.waitForTimeout(50); await s.waitForFunction(() => !state.aiThinking, null, {timeout: 60000}); };
  return {
    fehler, ctx,
    /* Mensch (Schwarz) zieht, die KI antwortet; Rückgabe: Art der KI-Antwort */
    async zug(x, y) {
      const ok = await s.evaluate(({x, y}) => { const r = placeStone(x, y); render(); updateUI(); if (r.ok) triggerAIMove(); return r.ok; }, {x, y});
      if (!ok) throw new Error(`Zug ${x},${y} nicht möglich`);
      await warte();
      /* Art der letzten KI-Antwort aus aiDiag (state.lastMove behält bei einem Pass den vorherigen Stein; Review zu #538) */
      return s.evaluate(() => state.resignedBy === 2 ? 'aufgabe' : ({stone: 'stein', pass: 'pass', resign: 'aufgabe'})[state.aiDiag.at(-1).typ]);
    },
    /* Knopf „Rückgängig“ (bei KI zweimal undo, danach KI, falls am Zug); Rückgabe wie zug, oder 'mensch' */
    async zurueck() {
      const kiAmZug = await s.evaluate(() => { document.getElementById('btn-undo').click(); return state.aiThinking; });
      if (!kiAmZug) return 'mensch';
      await warte();
      return s.evaluate(() => state.resignedBy === 2 ? 'aufgabe' : ({stone: 'stein', pass: 'pass', resign: 'aufgabe'})[state.aiDiag.at(-1).typ]);
    },
    stand: () => s.evaluate(() => ({worker: !!state.aiWorker, log: state.log.slice(-6).join(' | ')}))
  };
}

/* Stellung der Q-Serie: leeres Brett mit dem schwarzen Stein auf D16 (Zug 101) */
const stellungQ = () => { const b = new Array(361).fill(0); b[3 * 19 + 3] = 1; return b; };
const ZUEGE = {q: [[3, 3], [15, 15]], s: [FREI_SCHWARZ[0], FREI_SCHWARZ[1]]};
const NAME = {q: 'Q-Serie (_hopelessStreak)', s: 'strukturelle Serie (_allDeadStreak)'};
/* Erwartete Antwort ohne Aufgabe: in der Q-Serie ein Stein (MCTS-Zweig), in der strukturellen ein Pass („alle Züge todgeboren“) */
const ANTWORT = {q: 'stein', s: 'pass'};

for (const art of ['q', 's']) for (const rueckfall of [false, true]) {
  const wo = rueckfall ? 'Rückfall im Hauptthread' : 'Worker';
  test(`${NAME[art]}, ${wo}: a) dreimal derselbe Zug mit Rückgängig, keine Aufgabe`, async () => {
    if (!(await vorbereiten())) return {skip: 'Playwright oder Chromium nicht verfügbar'};
    const p = await seite({art, rueckfall});
    for (let i = 1; i <= 3; i++) {
      const r = await p.zug(...ZUEGE[art][0]);
      pruefeGleich(r, ANTWORT[art], `Versuch ${i}: keine Aufgabe, sondern ${ANTWORT[art]}; ${(await p.stand()).log}`);
      pruefeGleich(await p.zurueck(), 'mensch', `Versuch ${i}: nach Rückgängig ist der Mensch am Zug`);
    }
    pruefeGleich((await p.stand()).worker, !rueckfall, rueckfall ? 'ohne Worker gerechnet' : 'über den Worker gerechnet');
    pruefeGleich(p.fehler.length, 0, `keine Seitenfehler ${p.fehler[0] || ''}`);
    await p.ctx.close();
  });
  test(`${NAME[art]}, ${wo}: b) ohne Rückgängig Aufgabe nach zwei Zügen; c) nach Aufgabe und Rückgängig erst nach zwei weiteren`, async () => {
    if (!(await vorbereiten())) return {skip: 'Playwright oder Chromium nicht verfügbar'};
    const [z1, z2] = ZUEGE[art];
    const p = await seite({art, rueckfall});
    pruefeGleich(await p.zug(...z1), ANTWORT[art], `b) erster Zug der Serie: ${ANTWORT[art]}, keine Aufgabe`);
    pruefeGleich(await p.zug(...z2), 'aufgabe', `b) zweiter Zug der Serie: Aufgabe wie bisher; ${(await p.stand()).log}`);
    pruefeGleich(await p.zurueck(), ANTWORT[art], `c) nach Aufgabe und Rückgängig antwortet die KI ohne Aufgabe (${ANTWORT[art]}); ${(await p.stand()).log}`);
    pruefeGleich(await p.zug(...z2), 'aufgabe', 'c) nach zwei Zügen der neuen Serie wieder Aufgabe');
    pruefeGleich((await p.stand()).worker, !rueckfall, rueckfall ? 'ohne Worker gerechnet' : 'über den Worker gerechnet');
    pruefeGleich(p.fehler.length, 0, `keine Seitenfehler ${p.fehler[0] || ''}`);
    await p.ctx.close();
  });
}

/* §4 Nr. 3: Nach Rückgängig und demselben Zug rechnet die KI dieselbe Stellung noch einmal, mit dem Baum ihrer ersten Antwort
   im Speicher. Mit gleichem Zufall und frischen Zählern muss sie denselben Zug liefern wie in einer neuen Partie. */
test('Suchbaum, an einer Stellung (D16, Zug 101): nach Rückgängig derselbe Zug wie in einer neuen Partie', () => {
  const E = ladeKI({htmlPfad: HTML_PFAD, mitNetz: false});
  const D = JSON.parse(JSON.stringify(E.PARAMS));
  const P = Uint8Array.from(stellungQ());
  const zug = (frisch) => {
    Object.assign(E.PARAMS, D, {mctsFixedSims: 40, adaptiveBudgetEnabled: 0, resignEnabled: 0});
    if (frisch) E.neueSuchpartie();
    let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const r = E.getAIMove(Uint8Array.from(P), 2, new Set(), {1: 0, 2: 0}, 101, 'hard', 1, null, 3 * 19 + 3);
    return JSON.stringify({type: r.type, x: r.x, y: r.y, info: r.info});
  };
  const ersteAntwort = zug(true);          /* erste Antwort: Baum dieser Antwort bleibt gespeichert */
  const nachRueckgaengig = zug(false);     /* Rückgängig, derselbe Zug: dieselbe Stellung mit dem alten Baum im Speicher */
  const neuePartie = zug(true);
  pruefeGleich(nachRueckgaengig, neuePartie, 'gleicher Zug und gleiche Begründung wie in einer neuen Partie');
  pruefeGleich(ersteAntwort, neuePartie, 'und wie bei der ersten Antwort');
});

test('Engine-Blöcke unverändert gegenüber dem Stand vor der Korrektur', () => {
  if (HTML_PFAD !== STANDARD_HTML) return {skip: 'nur für die index.html des Arbeitsstands'};
  const e = engineOderSkip(VORHER);
  if (e.skip) return e;
  const meta = datei => JSON.parse(execFileSync(process.execPath, [path.join(__dirname, '..', 'auswertung', 'netz-zugkontext', 'meta.js'), 'x', VORHER, datei], {encoding: 'utf8'})).bloecke;
  pruefeGleich(JSON.stringify(meta(STANDARD_HTML)), JSON.stringify(meta(e.datei)), 'shared-go-logic, worker-ai und policy-net gleich');
});

laufeTests('Rückgängig setzt die Aufgabeserien zurück (Browser)').then(async ok => {
  if (browser) await browser.close();
  if (server) server.close();
  process.exit(ok ? 0 : 1);
});
