// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Entwurf der Browserprüfungen für G08 und G09/G09b, nur zur Prüfung der Vorabfestlegung
   (docs/korrektur-t1-g08-g09-vorabfestlegung.md §6). Aufruf: NODE_PATH=<node_modules> node pruefe.js <index.html> */
'use strict';
const path = require('path'), {chromium} = require('playwright'); const url = 'file://' + path.resolve(process.argv[2]);
(async () => {
  const b = await chromium.launch(); const aus = [];
  const seite = async v => { const c = await b.newContext(), p = await c.newPage(); p.f = []; p.w = []; p.on('pageerror', e => p.f.push(e.message)); p.on('console', m => m.type() === 'warning' && p.w.push(m.text()));
    await p.addInitScript(v => { if (!sessionStorage.x) { sessionStorage.x = 1; if (v !== null) localStorage.setItem('go_params', v); } }, v === undefined ? null : v); await p.goto(url); await p.waitForFunction(() => typeof dashSave === 'function'); await p.waitForTimeout(150); return p; };
  const t = (n, ok, d) => aus.push(`${ok ? '✓' : '✗'} ${n}${d === undefined ? '' : '  ' + JSON.stringify(d)}`);
  /* T-G08-1 Eingabe: alle Felder */
  let p = await seite();
  let r = await p.evaluate(() => { const o = []; let n = 0; for (const k of Object.keys(PARAMS_DEFAULT)) { const f = document.getElementById('pd-' + k); if (!f) continue; n++; const mn = +f.min, mx = +f.max, vor = PARAMS[k];
    for (const [v, s] of [[mx * 10 + 500, mx], [mn - 5, mn], [mn - 1000, mn], [0, Math.min(mx, Math.max(mn, 0))]]) { f.value = v; f.dispatchEvent(new Event('input', {bubbles: true})); const tipp = f.value; f.dispatchEvent(new Event('change', {bubbles: true})); if (PARAMS[k] !== s || +f.value !== s || (tipp !== String(v) && !/^(rollout|score)Weight$/.test(k))) o.push([k, v, s, PARAMS[k], f.value]); }
    f.value = vor; f.dispatchEvent(new Event('input', {bubbles: true})); } return {n, falsch: [...new Set(o.map(x => x[0]))].length, bsp: o.slice(0, 2)}; });
  t('T-G08-1 Eingabe außerhalb wird auf min/max gesetzt', r.falsch === 0, r);
  /* T-G08-2 Laden außerhalb, je Seite alle Felder zu hoch bzw. zu tief */
  const gr = await p.evaluate(() => Object.fromEntries(Object.keys(PARAMS_DEFAULT).map(k => [k, document.getElementById('pd-' + k)]).filter(x => x[1]).map(([k, f]) => [k, [+f.min, +f.max]])));
  for (const [name, w, soll] of [['zu hoch', ([a, z]) => z * 10 + 500, x => x[1]], ['zu tief', ([a]) => a - 1000, x => x[0]]]) {
    p = await seite(JSON.stringify({version: 2, abweichungen: Object.fromEntries(Object.entries(gr).map(([k, g]) => [k, w(g)]))}));
    const g = await p.evaluate(ks => Object.fromEntries(ks.map(k => [k, [PARAMS[k], +document.getElementById('pd-' + k).value]])), Object.keys(gr)); const falsch = Object.keys(gr).filter(k => g[k][0] !== soll(gr[k]) || g[k][1] !== soll(gr[k]));
    t(`T-G08-2 Laden ${name}: begrenzt, Feld zeigt es, Konsole nennt es`, falsch.length === 0 && p.w.length === Object.keys(gr).length, {falsch: falsch.length, konsole: p.w.length, seitenfehler: p.f.length});
  }
  /* T-G08-3 Kontrolle: gültige Werte */
  p = await seite(); t('T-G08-3 ohne Speicher genau die Standardwerte', await p.evaluate(() => JSON.stringify(PARAMS) === JSON.stringify(PARAMS_DEFAULT)) && !p.w.length);
  for (const [name, w] of [['Minimum', g => g[0]], ['Maximum', g => g[1]]]) { const a = Object.fromEntries(Object.entries(gr).map(([k, g]) => [k, w(g)])); p = await seite(JSON.stringify({version: 2, abweichungen: a})); const g = await p.evaluate(ks => ks.map(k => PARAMS[k]), Object.keys(a)); t(`T-G08-3 gespeichertes ${name} bleibt`, JSON.stringify(g) === JSON.stringify(Object.values(a)) && !p.w.length); }
  r = []; for (const n of ['ausgeglichen', 'aggressiv', 'defensiv', 'standard']) { p = await seite(); const v = await p.evaluate(n => { dashApplyPreset(n); const a = {...PARAMS}; dashSave(); return a; }, n); await p.reload(); await p.waitForTimeout(150); if (JSON.stringify(v) !== JSON.stringify(await p.evaluate(() => ({...PARAMS})))) r.push(n); } t('T-G08-3 vier Spielstile: speichern, neu laden, gleiche Werte', !r.length, r);
  p = await seite('{"version":2,"abweichungen":{"candOpen":"4","rollOpen":null,"depthOpen":1e999,"keinSchluessel":7,"punkteBewertungAb":250,"candMid":4.7}}');
  r = await p.evaluate(() => [PARAMS.candOpen, PARAMS.rollOpen, PARAMS.depthOpen, 'keinSchluessel' in PARAMS, PARAMS.punkteBewertungAb, PARAMS.candMid]); t('T-G08-3 Text, null, unendlich, unbekannt ignoriert; ohne Feld und gebrochen wie bisher', JSON.stringify(r) === '[8,3,10,false,250,4.7]', r);
  /* T-G09-1 bis T-G09-3 */
  const z = p => p.evaluate(() => ({n: (document.getElementById('log').textContent.match(/alten Format/g) || []).length, zeilen: document.getElementById('log').children.length, zug: state.moveCount, meldung: /alten Format/.test(document.getElementById('message').textContent)}));
  const ALT = '{"openingMoves":30}'; p = await seite(ALT); await p.waitForTimeout(3000); r = await z(p); t('T-G09-1 altes Format: Hinweis nach dem Laden im Protokoll, genau einmal, und in der Meldungszeile', r.n === 1 && r.meldung, r);
  await p.click('#btn-pass'); r = await z(p); t('T-G09-1 nach einem Zug weiter genau einmal im Protokoll, Meldungszeile frei', r.n === 1 && !r.meldung, r);
  await p.click('#btn-undo').catch(() => {}); r = await z(p); t('T-G09-1 nach Rückgängig weiter genau einmal', r.n === 1, r);
  await p.click('#btn-pass'); await p.click('#btn-reset'); r = await z(p); t('T-G09-2 Kontrolle: nach einem Zug räumt Neues Spiel den Hinweis weg', r.n === 0, r);
  await p.click('#btn-reset'); r = await z(p); t('T-G09-2 Kontrolle: und er kommt nicht wieder', r.n === 0, r);
  p = await seite(ALT); await p.click('#btn-reset'); r = await z(p); t('T-G09-2 Neues Spiel vor dem ersten Zug: Hinweis bleibt', r.n === 1, r); await p.click('#btn-reset'); r = await z(p); t('T-G09-2 auch beim zweiten Mal', r.n === 1, r);
  p = await seite(); r = await z(p); t('T-G09-3 Kontrolle: ohne altes Format leeres Protokoll', r.zeilen === 0 && !r.meldung, r); await p.click('#btn-reset'); r = await z(p); t('T-G09-3 Kontrolle: auch nach Neues Spiel', r.zeilen === 0, r);
  console.log(aus.join('\n')); await b.close();
})().catch(e => { console.error(e.stack); process.exitCode = 1; });
