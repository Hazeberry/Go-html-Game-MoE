// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* schliesseBrowser am echten Chromium. chromium.launch() liefert ein
   Browser-Objekt ohne process(); der Start merkt die Prozesse dieser Instanz.

   Braucht Playwright und Chromium. Fehlt eines von beidem, überspringt sich
   der Test, außer REQUIRE_BROWSER=1.

   Aufruf:  node tests/browser-schliessen.js */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteBrowser, schliesseBrowser, browserPids} = require('./browser-rahmen');

const playwright = ladePlaywright();
const chromePfad = sucheChromium(playwright);

function bereit() {
  return braucht('BROWSER', !!(playwright && chromePfad), `${!playwright ? 'Playwright' : 'Chromium'} nicht gefunden`)
    ? null : {skip: `${!playwright ? 'Playwright' : 'Chromium'} nicht gefunden`};
}

async function mitBrowser(arbeit) {
  const skip = bereit();
  if (skip) return skip;
  const browser = await starteBrowser(playwright, chromePfad);
  try { return await arbeit(browser); }
  finally { await schliesseBrowser(browser, 200); }
}

test('chromium.launch liefert kein process, der Start merkt den neuen Prozess', async () => mitBrowser(async browser => {
  pruefe(typeof browser.process !== 'function', 'launch() liefert kein BrowserServer');
  const pids = browserPids(browser);
  pruefe(pids.length >= 1, 'Chromium läuft als gemerkter Prozess: ' + pids.join(','));
}));

test('hängendes close beendet nur diese Chromium-Instanz', async () => {
  const skip = bereit();
  if (skip) return skip;
  const eins = await starteBrowser(playwright, chromePfad);
  const zwei = await starteBrowser(playwright, chromePfad);
  try {
    const p1 = browserPids(eins), p2 = browserPids(zwei);
    pruefe(p1.length >= 1 && p2.length >= 1, 'beide Browser laufen');
    pruefe(p1.every(pid => !p2.includes(pid)), 'die gemerkten Prozesse sind verschieden');
    eins.close = () => new Promise(() => {});
    const t = Date.now();
    await schliesseBrowser(eins, 200);
    pruefe(Date.now() - t < 4000, 'kehrt nach der Frist zurück');
    pruefeGleich(browserPids(eins).length, 0, 'der erste Browser ist beendet');
    pruefe(browserPids(zwei).length >= 1, 'der zweite Browser läuft weiter');
  } finally {
    await schliesseBrowser(eins, 200);
    await schliesseBrowser(zwei, 200);
  }
});

test('fehlschlagendes close beendet den echten Chromium-Prozess', async () => mitBrowser(async browser => {
  pruefe(browserPids(browser).length >= 1, 'Chromium läuft vor dem Schließen');
  browser.close = async () => { throw new Error('close kaputt'); };
  await schliesseBrowser(browser, 200);
  pruefeGleich(browserPids(browser).length, 0, 'Chromium ist nach dem Fehlschlag beendet');
}));

laufeTests('Browser schließen').then(ok => process.exit(ok ? 0 : 1));
