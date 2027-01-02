// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* G08 im Browser: Welche Zahlenfelder des Dashboards setzen ihre Grenzen durch, liegen Standardwerte und Spielstile darin,
   und was übernimmt das Laden? Aufruf: NODE_PATH=<node_modules> node g08-felder-laden.js <checkout> */
'use strict';
const path = require('path'), {chromium} = require('playwright');
const url = 'file://' + path.resolve(process.argv[2], 'index.html');
(async () => {
  const b = await chromium.launch(), aus = {chromium: b.version()};
  const seite = async speicher => {
    const c = await b.newContext(), p = await c.newPage(); p.fehler = []; p.on('pageerror', e => p.fehler.push(e.message));
    if (speicher !== undefined) await p.addInitScript(v => localStorage.setItem('go_params', v), speicher);
    await p.goto(url); await p.waitForFunction(() => typeof state !== 'undefined' && typeof dashSave === 'function'); return p;
  };
  let p = await seite();
  aus.eingabe = await p.evaluate(() => {
    const feld = k => document.getElementById('pd-' + k), tippe = (f, v) => { f.value = v; for (const t of ['input', 'change']) f.dispatchEvent(new Event(t, {bubbles: true})); };
    const zahl = Object.keys(PARAMS_DEFAULT).filter(k => typeof PARAMS_DEFAULT[k] === 'number'), mit = zahl.filter(feld), o = {felder: mit.length, ohneFeld: zahl.filter(k => !feld(k)), ohneWirksameGrenzen: []};
    for (const k of mit) {
      const f = feld(k), mn = +f.min, mx = +f.max, vor = PARAMS[k];
      tippe(f, mx * 10 + 500); const hoch = PARAMS[k]; tippe(f, mn > 1 ? 1 : mn - 5); const tief = PARAMS[k]; tippe(f, vor);
      if (hoch > mx || tief < mn) o.ohneWirksameGrenzen.push({k, min: mn, max: mx, standard: vor, zuHoch: [mx * 10 + 500, hoch], zuTief: [mn > 1 ? 1 : mn - 5, tief]});
    }
    return o;
  });
  p = await seite();
  aus.ausserhalb = await p.evaluate(() => {
    const raus = () => Object.keys(PARAMS_DEFAULT).filter(k => { const f = document.getElementById('pd-' + k); return f && (PARAMS[k] < +f.min || PARAMS[k] > +f.max); });
    const o = {ohneSpielstil: raus()}; for (const n of ['ausgeglichen', 'aggressiv', 'defensiv', 'standard']) { dashApplyPreset(n); o[n] = raus(); } return o;
  });
  aus.laden = [];
  const v2 = a => `{"version":2,"abweichungen":${a}}`;
  for (const [fall, a] of [['gültig', '{"candOpen":4}'], ['über dem Maximum', '{"candOpen":999}'], ['anderes Feld über dem Maximum', '{"aiTimeBudget":99999999}'], ['null', '{"candOpen":0}'], ['negativ', '{"candOpen":-5}'],
    ['gebrochen', '{"candOpen":4.7}'], ['Text', '{"candOpen":"4"}'], ['JSON-null', '{"candOpen":null}'], ['unendlich', '{"candOpen":1e999}'], ['unbekannter Name', '{"keinSchluessel":7,"candOpen":4}'], ['Parameter ohne Feld', '{"punkteBewertungAb":-3}']]) {
    p = await seite(v2(a));
    aus.laden.push({fall, gespeichert: a, geladen: await p.evaluate(k => ({wert: PARAMS[k], feld: (document.getElementById('pd-' + k) || {}).value, standard: PARAMS_DEFAULT[k], fremd: 'keinSchluessel' in PARAMS}), Object.keys(JSON.parse(a)).pop()), seitenfehler: p.fehler.length});
  }
  console.log(JSON.stringify(aus, null, 1)); await b.close();
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
