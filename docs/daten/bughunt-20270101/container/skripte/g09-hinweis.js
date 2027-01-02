// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* G09 und G09b im Browser: Wann steht der Hinweis auf verworfene Einstellungen im sichtbaren Protokoll (#log), wann nur in
   state.log? Aufruf: NODE_PATH=<node_modules> node g09-hinweis.js <index.html> */
'use strict';
const path = require('path'), {chromium} = require('playwright');
const url = 'file://' + path.resolve(process.argv[2]);
(async () => {
  const b = await chromium.launch(), aus = {chromium: b.version(), faelle: []};
  const faelle = {
    'nach dem Laden': async () => {}, '3 Sekunden später': p => p.waitForTimeout(3000), 'nach einem Neuzeichnen (updateUI)': p => p.evaluate(() => updateUI()),
    'nach einem Pass': p => p.click('#btn-pass'), 'nach „Neues Spiel“': p => p.click('#btn-reset'), 'nach „Neues Spiel“ und einem Pass': async p => { await p.click('#btn-reset'); await p.click('#btn-pass'); }, 'nach dem Neuladen': p => p.reload(),
  };
  for (const [fall, tu] of Object.entries(faelle)) {
    const c = await b.newContext(), p = await c.newPage();
    await p.addInitScript(() => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', '1'); localStorage.setItem('go_params', '{"openingMoves":30}'); } });
    await p.goto(url); await p.waitForTimeout(400); await tu(p); await p.waitForTimeout(200);
    aus.faelle.push({fall, ...await p.evaluate(() => ({sichtbar: document.getElementById('log').textContent.includes('alten Format'), stateLog: state.log.join().includes('alten Format'), speicher: localStorage.getItem('go_params')}))});
    await c.close();
  }
  console.log(JSON.stringify(aus, null, 1)); await b.close();
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
