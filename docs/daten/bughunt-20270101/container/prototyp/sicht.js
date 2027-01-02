// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Wo steht das Protokoll auf dem Bildschirm, wenn die Seite geladen ist? Aufruf: NODE_PATH=<node_modules> node sicht.js <index.html> */
'use strict';
const path = require('path'), {chromium, devices} = require('playwright'); const url = 'file://' + path.resolve(process.argv[2]);
(async () => {
  const b = await chromium.launch();
  for (const [name, o] of [['Rechner 1280×800', {viewport: {width: 1280, height: 800}}], ['Rechner 1920×1080', {viewport: {width: 1920, height: 1080}}], ['Handy 360×780 (Touch)', {viewport: {width: 360, height: 780}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}], ['Handy 412×915 (Touch)', {viewport: {width: 412, height: 915}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}]]) {
    const c = await b.newContext(o), p = await c.newPage(); await p.addInitScript(() => localStorage.setItem('go_params', '{"openingMoves":30}')); await p.goto(url); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const l = document.getElementById('log'), m = document.getElementById('message'), q = e => { const r = e.getBoundingClientRect(); return {oben: Math.round(r.top), hoehe: Math.round(r.height), sichtbar: e.checkVisibility()}; };
      return {fenster: innerHeight, log: q(l), logText: l.textContent.slice(0, 60), ersteZeile: l.firstElementChild ? q(l.firstElementChild) : null, meldung: {...q(m), text: m.textContent}, seite: document.documentElement.scrollHeight}; });
    console.log(name, JSON.stringify(r)); if (process.argv[3]) await p.screenshot({path: `${process.argv[3]}-${name.split(' ')[1].replace('×', 'x')}.png`, fullPage: true}); await c.close();
  }
  await b.close();
})();
