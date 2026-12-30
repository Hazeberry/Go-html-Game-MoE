// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Korrektur Gruppe 2 im echten Browser (docs/korrektur-gruppe2-vorabfestlegung.md §4):

     1. Befund 1 im Hauptthread: B16, Q5, E18, M5, N19, dann S7 von Weiß über placeStone — angenommen,
        obwohl der Hash 0 ist wie beim leeren Brett. Nach Rückgängig sind Brett- und Hash-Liste gleich lang,
        und S7 ist wieder legal.
     2. Befund 1 im Worker: Die Anfrage trägt die Hashes in Zugfolge und die Bretter gepackt. Der Puffer
        ist nach dem Versand nicht übertragen (gleiche Länge), sodass der erneute Versand beim Wechsel
        data: → blob: dieselben Bretter trägt; ein zweiter Versand derselben Anfrage wird beantwortet.
        Aus der Anfrage entsteht dieselbe Stellungsgeschichte wie im Hauptthread.
     3. Befund 3 (R5): Schwarz setzt R5, Weiß passt. passExtra().zugKontext ist {gegnerzug: -1,
        eigenerVorzug: R5}, lastMove bleibt R5, und die Worker-Anfrage für Schwarz trägt den Kontext.
     4. Fehlerbericht (Review zu #409): Nach den fünf Vorzügen rechnet die KI für Weiß im Worker. Aus
        reproduktion des exportierten Berichts (histHashes, histBretter) entsteht dieselbe Liste legaler
        Züge wie aus der echten Worker-Anfrage, mit S7; aus den Hashes allein (alter Bericht) fehlt S7.

   Aufruf:  node tests/browser-korrektur-gruppe2.js [pfad/zur/index.html] */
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
  await s.waitForFunction(() => typeof state !== 'undefined' && typeof placeStone === 'function');
  return {ctx, s, fehler};
}

/* Fünf Vorzüge, Schwarz beginnt; die KI bleibt aus. */
const VORZUEGE = () => {
  state.aiEnabled = false;
  const L = 'ABCDEFGHJKLMNOPQRST', p = s => ({x: L.indexOf(s[0]), y: 19 - parseInt(s.slice(1), 10)});
  globalThis.__p = p;
  for (const m of ['B16', 'Q5', 'E18', 'M5', 'N19']) { const {x, y} = p(m); const r = placeStone(x, y); if (!r || r.ok === false) throw new Error('Vorzug ' + m + ' abgelehnt'); }
  return state.currentPlayer;
};

test('Befund 1 im Hauptthread: S7 von Weiß angenommen; Rückgängig hält Brett- und Hash-Liste gleich lang', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await seite();
  pruefeGleich(await s.evaluate(VORZUEGE), 2, 'Weiß am Zug');
  const r = await s.evaluate(() => {
    const {x, y} = __p('S7');
    const res = placeStone(x, y);
    const nachS7 = {ok: !(res && res.ok === false), grund: res && res.reason, hash: state.currentHash,
                    bretter: state.brettListe.length, hashes: state.hashListe.length, groesse: state.stellungen.size};
    undo();
    const nachUndo = {bretter: state.brettListe.length, hashes: state.hashListe.length, groesse: state.stellungen.size,
                      s7legal: !_wiederholt(state.stellungen, (() => { const b = cloneBoard(state.board); b[y * 19 + x] = 2; return b; })())};
    return {nachS7, nachUndo};
  });
  pruefe(r.nachS7.ok, 'S7 angenommen: ' + (r.nachS7.grund || ''));
  pruefeGleich(r.nachS7.hash, 0, 'Hash nach S7 ist 0 wie beim leeren Brett');
  pruefeGleich(r.nachS7.bretter, r.nachS7.hashes, 'Brett- und Hash-Liste gleich lang (7)');
  pruefeGleich(r.nachS7.groesse, 7, 'sieben verschiedene Stellungen trotz gleichem Hash');
  pruefeGleich(r.nachUndo.bretter, r.nachUndo.hashes, 'nach Rückgängig gleich lang (6)');
  pruefeGleich(r.nachUndo.groesse, 6, 'nach Rückgängig sechs Stellungen');
  pruefe(r.nachUndo.s7legal, 'S7 ist nach Rückgängig wieder legal');
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
  await ctx.close();
});

test('Befund 1 im Worker: Bretter in der Anfrage, nicht übertragen, erneuter Versand beantwortet', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await seite();
  await s.evaluate(VORZUEGE);
  const r = await s.evaluate(async () => {
    PARAMS.mctsFixedSims = 30;
    state.aiEnabled = true; state.aiColor = 2; state.aiDifficulty = 'hard';
    triggerAIMove();
    const a = state.aiWorkerCtx && state.aiWorkerCtx.letzteAnfrage;
    const sofort = a ? {hashes: a.histHashes.length, bytes: a.histBretter ? a.histBretter.byteLength : -1} : null;
    await new Promise(res => { const iv = setInterval(() => { if (!state.aiThinking) { clearInterval(iv); res(); } }, 20); });
    const g = Stellungsgeschichte.aus(a.histHashes, a.histBretter);
    const {x, y} = __p('S7');
    const leer = createBoard(), s7 = cloneBoard(state.brettListe[5]); s7[y * 19 + x] = 2;
    /* Erneuter Versand derselben Anfrage, wie beim Wechsel data: → blob: (onerror) */
    const zweite = await new Promise(res => {
      const w = state.aiWorker, alt = w.onmessage;
      const t = setTimeout(() => { w.onmessage = alt; res({fehler: 'keine Antwort'}); }, 20000);
      w.onmessage = e => { clearTimeout(t); w.onmessage = alt; res({typ: e.data && e.data.type}); };
      w.postMessage(a);
    });
    return {sofort, danachBytes: a.histBretter.byteLength, groesse: g.size,
            leerDrin: g.enthaelt(leer), s7Drin: g.enthaelt(s7), zweite, wiederholt: _wiederholt(g, s7)};
  });
  pruefe(r.sofort, 'die Anfrage ist gemerkt (letzteAnfrage)');
  pruefeGleich(r.sofort.hashes, 6, 'sechs Hashes in Zugfolge (leeres Brett und fünf Züge)');
  pruefeGleich(r.sofort.bytes, 6 * 361, 'sechs Bretter gepackt');
  pruefeGleich(r.danachBytes, 6 * 361, 'nach dem Versand unverändert: kein Transfer');
  pruefeGleich(r.groesse, 6, 'die Anfrage ergibt sechs Stellungen');
  pruefe(r.leerDrin, 'das leere Brett ist in der Geschichte');
  pruefe(!r.s7Drin && !r.wiederholt, 'S7 ist keine Wiederholung, obwohl der Hash 0 ist');
  pruefe(r.zweite && (r.zweite.typ === 'stone' || r.zweite.typ === 'pass'), 'zweiter Versand beantwortet: ' + JSON.stringify(r.zweite));
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
  await ctx.close();
});

test('Befund 3 (R5): nach Weiß-Pass trägt die Anfrage für Schwarz den Zugkontext, lastMove bleibt R5', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await seite();
  const r = await s.evaluate(async () => {
    state.aiEnabled = false;
    const L = 'ABCDEFGHJKLMNOPQRST', x = L.indexOf('R'), y = 19 - 5;
    placeStone(x, y);                 /* Schwarz R5 */
    pass();                           /* Weiß passt */
    const kontext = passExtra().zugKontext, lastMove = state.lastMove, r5 = y * 19 + x;
    PARAMS.mctsFixedSims = 20;
    state.aiEnabled = true; state.aiColor = 1; state.aiDifficulty = 'hard';
    triggerAIMove();
    const a = state.aiWorkerCtx && state.aiWorkerCtx.letzteAnfrage;
    const anfrage = a && a.extra ? a.extra.zugKontext : null;
    await new Promise(res => { const iv = setInterval(() => { if (!state.aiThinking) { clearInterval(iv); res(); } }, 20); });
    return {kontext, lastMove, r5, anfrage, param: PARAMS.netzZugKontext};
  });
  pruefeGleich(r.r5, 282, 'R5 ist Punkt 282');
  pruefeGleich(JSON.stringify(r.kontext), JSON.stringify({gegnerzug: -1, eigenerVorzug: 282}), 'passExtra: Ebene 11 leer, Ebene 12 R5');
  pruefeGleich(r.lastMove, 282, 'lastMove bleibt R5 (Anzeige, Lokalitätsterm)');
  pruefeGleich(JSON.stringify(r.anfrage), JSON.stringify({gegnerzug: -1, eigenerVorzug: 282}), 'die Worker-Anfrage trägt den Kontext');
  pruefeGleich(r.param, 1, 'netzZugKontext steht auf 1');
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
  await ctx.close();
});

test('Fehlerbericht: aus dem Export dieselben legalen Züge wie aus der Worker-Anfrage, S7 eingeschlossen', async () => {
  if (!(await vorbereiten())) return 'skip';
  const {ctx, s, fehler} = await seite();
  await s.evaluate(VORZUEGE);
  const r = await s.evaluate(async () => {
    PARAMS.mctsFixedSims = 30;
    state.aiEnabled = true; state.aiColor = 2; state.aiDifficulty = 'hard';
    triggerAIMove();
    const a = state.aiWorkerCtx && state.aiWorkerCtx.letzteAnfrage;
    await new Promise(res => { const iv = setInterval(() => { if (!state.aiThinking) { clearInterval(iv); res(); } }, 20); });
    const rep = JSON.parse(buildBugReport()).reproduktion;
    const brett = Uint8Array.from(rep.board), farbe = rep.aiColor, s7 = __p('S7');
    const liste = g => getLegalMoves(brett, farbe, g, rep.koPoint).map(m => m.idx).sort((x, y) => x - y).join();
    const ausAnfrage = liste(Stellungsgeschichte.aus(a.histHashes, a.histBretter));
    const ausBericht = liste(Stellungsgeschichte.aus(rep.histHashes, rep.histBretter));
    const nurHashes = liste(new Set(rep.histHashes));
    const hatS7 = l => l.split(',').includes(String(s7.y * 19 + s7.x));
    return {typ: typeof rep.histBretter, hashes: rep.histHashes.length, gleich: ausAnfrage === ausBericht,
            s7Anfrage: hatS7(ausAnfrage), s7Bericht: hatS7(ausBericht), s7Hashes: hatS7(nurHashes),
            gleichBrett: rep.board.join() === Array.from(a.board).join()};
  });
  pruefeGleich(r.typ, 'string', 'histBretter steht als Text im Bericht');
  pruefeGleich(r.hashes, 6, 'sechs Hashes in Zugfolge');
  pruefe(r.gleichBrett, 'der Bericht trägt das Brett der Anfrage');
  pruefe(r.s7Anfrage, 'S7 legal aus der echten Worker-Anfrage');
  pruefe(r.gleich, 'legale Züge aus dem Bericht gleich denen aus der Anfrage');
  pruefe(r.s7Bericht, 'S7 legal aus dem exportierten Bericht');
  pruefe(!r.s7Hashes, 'aus den Hashes allein wäre S7 Superko (alter Bericht)');
  pruefeGleich(fehler.length, 0, `keine Seitenfehler ${fehler[0] || ''}`);
  await ctx.close();
});

laufeTests('Korrektur Gruppe 2 im Browser').then(async ok => {
  if (browser) await schliesseBrowser(browser);
  if (server) server.close();
  process.exit(ok ? 0 : 1);
});
