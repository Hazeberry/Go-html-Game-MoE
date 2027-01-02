// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Aufruf: node skripte/faelle.js <G01..G09> <checkout>   (NODE_PATH auf Playwright)
'use strict';
const path = require('path'), fs = require('fs');
const [ID, REPO0] = process.argv.slice(2), REPO = path.resolve(REPO0), HTML = path.join(REPO, 'index.html');
const t0 = Date.now(); let fehler = 0, n = 0;
const log = (art, d) => console.log(JSON.stringify({ms: Date.now() - t0, art, d}));
const soll = (was, ist, erw) => { n++; const ok = JSON.stringify(ist) === JSON.stringify(erw); if (!ok) fehler++; log(ok ? 'ok' : 'ABWEICHUNG', {was, soll: erw, ist}); };

/* Unabhängiger Regelprüfer */
const nb = i => { const x = i % 19, y = (i - x) / 19, r = []; if (x) r.push(i - 1); if (x < 18) r.push(i + 1); if (y) r.push(i - 19); if (y < 18) r.push(i + 19); return r; };
function gruppe(b, i) { const g = new Set([i]), f = new Set(), q = [i]; while (q.length) for (const m of nb(q.pop())) { if (!b[m]) f.add(m); else if (b[m] === b[i] && !g.has(m)) { g.add(m); q.push(m); } } return {g, f}; }
function spiele(b0, i, c) { if (i < 0 || i > 360 || b0[i]) return null; const b = Array.from(b0); b[i] = c; let cap = 0; for (const m of nb(i)) if (b[m] === 3 - c) { const {g, f} = gruppe(b, m); if (!f.size) for (const s of g) { b[s] = 0; cap++; } } return gruppe(b, i).f.size ? {b, cap} : null; }
const KO = [[1,0],[2,0],[0,1],[3,1],[1,2],[2,2],[10,10],[1,1],[2,1]];
const ix = (x, y) => y * 19 + x;

function g05() {
  const E = require(path.join(REPO, 'tests/rahmen.js')).ladeKI({htmlPfad: HTML, mitNetz: false});
  let b = new Array(361).fill(0); const h = new E.Stellungsgeschichte(), cap = {1: 0, 2: 0};
  const add = a => { const u = Uint8Array.from(a); h.add(E.computeZobrist(u), u); }; add(b);
  KO.forEach(([x, y], k) => { const c = 1 + k % 2, r = spiele(b, ix(x, y), c); b = r.b; cap[c] += r.cap; add(b); });
  const params = {mctsFixedSims: 200, resignEnabled: 0}; Object.assign(E.PARAMS, params);
  let s = 42; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ein = Uint8Array.from(b), c2 = {...cap}, ko = ix(1, 1);
  log('eingabe', {brett: b.join(''), farbe: 2, cap, mc: 9, stufe: 'hard', ko, lastMove: ix(2, 1), params, seed: 42});
  const r = E.getAIMove(ein, 2, h, c2, 9, 'hard', 1, ko, ix(2, 1), {gegnerPasste: false, wertung: 'area', komi: 7.5, zugKontext: {gegnerzug: ix(2, 1), eigenerVorzug: ix(1, 1)}});
  log('antwort', r);
  soll('Suche lief', /^MCTS 200/.test(r.info || ''), true);
  soll('Brett unverändert', Array.from(ein).join('') === b.join(''), true);
  soll('Gefangene unverändert', c2, cap);
  soll('Historie unverändert', h.size, 10);
  soll('Steinzug', r.type, 'stone');
  const i = ix(r.x, r.y);
  soll('kein Ko-Rückschlag', i !== ko, true);
  soll('legal nach eigenem Prüfer', !!spiele(b, i, 2), true);
}

let browser, url, ctx, p;
const spion = () => {
  const W = window.Worker; window.__w = []; let nr = 0;
  const m = (art, d) => window.__w.push({t: Date.now(), art, ...d}); window.__m = m;
  window.Worker = class extends W {
    constructor(...a) { super(...a); this.nr = ++nr; m('erzeugt', {nr: this.nr}); this.addEventListener('message', e => m('antwort', {nr: this.nr, reqId: e.data.reqId, type: e.data.type, info: e.data.info})); }
    postMessage(d, ...r) { m('anfrage', {nr: this.nr, reqId: d.reqId, mc: d.mc}); return super.postMessage(d, ...r); }
    terminate() { m('beendet', {nr: this.nr}); return super.terminate(); }
  };
  addEventListener('click', e => { if (e.target.id === 'btn-reset') m('reset-klick', {denkt: state.aiThinking, reqId: state.aiRequestId, laeuft: state.aiWorkerCtx && state.aiWorkerCtx.laeuft}); }, true);
};
async function seite() {
  if (ctx) await ctx.close();
  ctx = await browser.newContext({viewport: {width: 1280, height: 1000}});
  await ctx.addInitScript(spion);
  p = await ctx.newPage(); p.fehler = [];
  p.on('pageerror', e => { p.fehler.push(e.message); log('seitenfehler', e.message); });
  p.on('console', c => { if (['error', 'warning'].includes(c.type())) log('konsole', c.text()); });
  await p.goto(url); await bereit(); log('aktion', 'frische Seite in isoliertem Profil');
}
const bereit = () => p.waitForFunction(() => typeof state !== 'undefined' && typeof dashSave === 'function');
async function zug(x, y) {
  const pt = await p.evaluate(([x, y]) => { const r = canvas.getBoundingClientRect(); return [r.left + (layout.MARGIN + x * layout.CELL) * r.width / canvas.width, r.top + (layout.MARGIN + y * layout.CELL) * r.height / canvas.height]; }, [x, y]);
  log('klick-brett', [x, y]); await p.mouse.click(pt[0], pt[1]);
}
const folge = async l => { for (const [x, y] of l) await zug(x, y); };
const knopf = async s => { log('klick', s); await p.click(s); };
const Z = () => p.evaluate(() => ({brett: Array.from(state.board).join(''), amZug: state.currentPlayer, cap: {...state.captures}, mc: state.moveCount, paesse: state.consecutivePasses, ende: state.gameOver, ko: state.koPoint, hash: state.currentHash, hashes: state.hashListe.slice(), bretter: state.brettListe.length, stellungen: state.stellungen.size, sgf: state.sgfMoves.length, undo: state.undoStack.length}));
async function stand(was) { const z = await Z(), ui = await p.evaluate(() => ({msg: document.getElementById('message').textContent, endstand: document.getElementById('final-score').textContent, panel: document.getElementById('territory-panel').style.display, log: state.log.slice(-4), sgf: buildSGF()})); log('zustand:' + was, {...z, hashes: z.hashes.length, ...ui}); return Object.assign(z, {ui}); }
const leer = '0'.repeat(361);

const F = {
  async G01() {
    await seite(); await folge([[2,0],[1,0],[1,1],[0,1],[9,9],[15,15],[0,0]]);
    let z = await stand('A');
    soll('A Ecke schwarz', z.brett[0], '1'); soll('A W geschlagen', z.brett[1], '0'); soll('A Gefangene', z.cap[1], 1); soll('A Weiß am Zug', z.amZug, 2);
    await seite(); await folge([[10,10],[1,0],[1,1],[0,1],[9,9],[15,15]]);
    const v = await Z(); await zug(0, 0); z = await stand('B');
    soll('B Zustand unverändert', await Z(), v); soll('B Schwarz am Zug', z.amZug, 1); soll('B Meldung', z.ui.msg, 'Suizid verboten.');
  },
  async G02() {
    await seite(); await folge(KO); const v = await Z(); await stand('Ko');
    soll('Ko-Punkt', v.ko, 20); soll('geschlagen', v.cap[1], 1);
    await zug(1, 1); await stand('Rückschlag');
    soll('Historie unverändert', await Z(), v);
    await folge([[15,15],[15,16],[1,1]]); const z = await stand('später Rückschlag');
    soll('später erlaubt', [z.brett[20], z.brett[21], z.cap[2], z.amZug], ['2', '0', 1, 1]);
  },
  async G03() {
    await seite(); await zug(3, 3); await knopf('#btn-pass'); await knopf('#btn-pass');
    const v = await Z(); let z = await stand('A');
    soll('A beendet', [z.ende, z.mc], [true, 3]); soll('A RE', /RE\[/.test(z.ui.sgf), true);
    await zug(5, 5); await knopf('#btn-pass'); await stand('A nach Eingaben');
    soll('A Eingaben wirkungslos', await Z(), v);
    await seite(); await zug(3, 3); await knopf('#btn-pass'); await zug(5, 5); await knopf('#btn-pass'); z = await stand('B');
    soll('B läuft', [z.ende, z.mc, z.paesse, z.amZug], [false, 4, 1, 1]); soll('B kein RE', /RE\[/.test(z.ui.sgf), false);
  },
  async G04() {
    for (const spiegel of [false, true]) {
      await seite();
      const b = new Array(361).fill(0); for (let y = 0; y < 19; y++) { b[ix(spiegel ? 10 : 8, y)] = 1; b[ix(spiegel ? 7 : 11, y)] = 2; }
      log('stellung', {spiegel, brett: b.join(''), cap: {1: 3, 2: 1}});
      await p.evaluate(a => { const b = Uint8Array.from(a), h = computeZobrist(b); state.board = b; state.currentHash = h; state.hashListe = [h]; state.brettListe = [b.slice()]; state.stellungen = new Stellungsgeschichte().add(h, b); state.captures = {1: 3, 2: 1}; drawStateToCache(); render(); updateUI(); }, b);
      const txt = s => p.textContent(s), tag = spiegel ? 'gespiegelt ' : '';
      await knopf('#btn-zaehlvorschau'); soll(tag + 'Vorschau Area', await txt('#zv-mit'), 'Mit Annahmen: Schwarz +11.5');
      await knopf('[data-scoring=territory]'); await knopf('#btn-zaehlvorschau'); soll(tag + 'Vorschau Territory', await txt('#zv-mit'), 'Mit Annahmen: Schwarz +13.5');
      await knopf('[data-scoring=area]'); await knopf('#btn-pass'); await knopf('#btn-pass');
      const z = await stand(tag + 'Ende');
      soll(tag + 'keine Toten', z.brett, b.join(''));
      soll(tag + 'Area', z.ui.endstand, 'Schwarz +11.5');
      await knopf('[data-scoring=territory]'); soll(tag + 'Territory', (await stand(tag + 'Territory')).ui.endstand, 'Schwarz +13.5');
    }
  },
  async G06() {
    await seite(); await p.evaluate(() => { PARAMS.mctsFixedSims = 1500; });
    await knopf('[data-diff=hard]'); await knopf('#btn-ai-toggle'); await zug(3, 3);
    await p.waitForFunction(() => __w.some(e => e.art === 'anfrage'));
    await knopf('#btn-reset');
    await p.waitForTimeout(6000);
    let w = await p.evaluate(() => __w); log('worker', w);
    const r = w.find(e => e.art === 'reset-klick');
    soll('Reset während laufender Anfrage', [r.denkt, r.laeuft === r.reqId, w.findIndex(e => e.art === 'anfrage') < w.indexOf(r)], [true, true, true]);
    soll('alte Antwort nicht eingetroffen', w.some(e => e.art === 'antwort'), false);
    let z = await stand('nach Wartezeit');
    soll('neue Partie leer', [z.brett === leer, z.mc, z.amZug, z.ui.log.length], [true, 0, 1, 0]);
    await p.evaluate(() => { PARAMS.mctsFixedSims = 50; });
    await zug(15, 15); await p.waitForFunction(() => state.moveCount >= 2 && !state.aiThinking, null, {timeout: 30000});
    await p.waitForTimeout(500); w = await p.evaluate(() => __w); log('worker', w);
    z = await stand('nächster Zug'); soll('genau ein KI-Zug', [z.mc, z.amZug, w.filter(e => e.art === 'antwort').length], [2, 1, 1]);
  },
  async G07() {
    await seite();
    const lies = () => p.evaluate(() => ({wert: PARAMS.openingMoves, std: PARAMS_DEFAULT.openingMoves, feld: document.getElementById('pd-openingMoves').value, fremd: 'fremd' in PARAMS, speicher: localStorage.getItem('go_params'), schluessel: Object.keys(localStorage)}));
    const a = await lies(); log('start', a);
    await knopf('#pdash .panel-title'); await knopf('.pd-sec-title');
    await p.fill('#pd-openingMoves', '33'); await p.press('#pd-openingMoves', 'Tab'); log('eingabe', 'openingMoves=33');
    await knopf('#pd-btn-speichern'); await p.reload(); await bereit();
    let z = await lies(); log('nach Neuladen', z); soll('geladen', [z.wert, z.feld], [33, '33']);
    for (const [k, v] of [['go_params', '{kaputt'], ['go_params', 'null'], ['go_params', '{"version":2,"abweichungen":{"openingMoves":"x","fremd":1}}'], ['go_pnet', '{kaputt']]) {
      log('beschädigt', [k, v]); await p.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [k, v]);
      await p.reload(); await bereit(); z = await lies(); log('danach', z);
      soll(v + ' Standard', [z.wert, z.feld, z.fremd], [a.std, String(a.std), false]);
      await zug(3, 3); soll(v + ' spielbar', (await Z()).mc, 1);
    }
    soll('keine Seitenfehler', p.fehler, []);
  },
  async G08() {
    const eingabe = async (key, v) => {
      await seite(); await knopf('#pdash .panel-title');
      const sec = await p.evaluate(k => document.getElementById('pd-' + k).closest('.pd-rows').id.slice(6), key);
      await knopf(`[onclick="dashSecToggle('${sec}')"]`);
      await p.fill('#pd-' + key, String(v)); await p.press('#pd-' + key, 'Tab'); log('eingabe', [key, v]);
      const r = await p.evaluate(k => { const e = document.getElementById('pd-' + k); return {key: k, min: +e.min, max: +e.max, std: PARAMS_DEFAULT[k], wert: PARAMS[k], feld: e.value}; }, key);
      log('ergebnis', r); return r;
    };
    for (const lauf of ['erst', 'wiederholung']) {
      soll(lauf + ' candOpen 500 → 30', (await eingabe('candOpen', 500)).wert, 30);
      soll(lauf + ' depthOpen 1 → 2', (await eingabe('depthOpen', 1)).wert, 2);
    }
    log('gegenprobe', 'gewöhnliches Feld'); soll('Gegenprobe openingMoves 500 → 60', (await eingabe('openingMoves', 500)).wert, 60);
    log('gegenprobe', 'gültiger CRD-Wert'); soll('Gegenprobe candOpen 12', (await eingabe('candOpen', 12)).wert, 12);
    const aus = await p.evaluate(() => [...document.querySelectorAll('#pdash input[id^=pd-]')].map(e => ({k: e.id.slice(3), min: +e.min, max: +e.max, std: PARAMS_DEFAULT[e.id.slice(3)]})).filter(o => o.std < o.min || o.std > o.max));
    log('info: Standardwerte außerhalb der Feldgrenzen', aus);
  },
  /* Nachtrag nach dem ersten Lauf: Folge, wenn vor dem ersten Zug „Neues Spiel“ geklickt wird */
  async G09b() {
    await seite(); await p.evaluate(() => localStorage.setItem('go_params', '{"openingMoves":30}'));
    await p.reload(); await bereit(); await knopf('#btn-reset'); await zug(3, 3);
    const z = await p.evaluate(() => ({intern: state.log.slice(), sichtbar: document.getElementById('log').textContent}));
    log('nach Neues Spiel und Zug', z);
    soll('Hinweis noch erreichbar', z.sichtbar.includes('alten Format'), true);
  },
  async G09() {
    const lies = () => p.evaluate(() => ({speicher: localStorage.getItem('go_params'), intern: state.log.slice(), sichtbar: document.getElementById('log').textContent}));
    for (const lauf of ['erst', 'wiederholung']) {
      await seite(); await p.evaluate(() => localStorage.setItem('go_params', '{"openingMoves":30}')); log('eingabe', 'go_params={"openingMoves":30}, Neuladen');
      await p.reload(); await bereit(); await p.waitForTimeout(300);
      const z = await lies(); log(lauf, z);
      soll(lauf + ' Eintrag gelöscht', z.speicher, null);
      soll(lauf + ' Hinweis im sichtbaren Protokoll', z.sichtbar.includes('alten Format'), true);
      await zug(3, 3); const g = await lies(); log('gegenprobe nach Zug', g);
      soll(lauf + ' Gegenprobe: nach einem Zug sichtbar', g.sichtbar.includes('alten Format'), true);
    }
  }
};

(async () => {
  let B;
  try {
    if (ID === 'G05') g05();
    else {
      B = require(path.join(REPO, 'tests/browser-rahmen.js'));
      const pw = B.ladePlaywright(); browser = await B.starteBrowser(pw, B.sucheChromium(pw));
      const s = await B.starteServer(HTML); url = `http://127.0.0.1:${s.port}/spiel.html`; B.s = s.server;
      log('browser', browser.version());
      await F[ID]();
    }
  } catch (e) { log('abbruch', String(e.stack || e)); process.exitCode = 2; }
  finally { if (B) { await B.schliesseBrowser(browser); if (B.s) B.s.close(); } }
  log('summe', {ID, pruefungen: n, abweichungen: fehler});
  if (!process.exitCode) process.exitCode = fehler ? 1 : 0;
})();
