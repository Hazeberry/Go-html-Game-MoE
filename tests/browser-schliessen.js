// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* schliesseBrowser am echten Chromium. chromium.launch() liefert ein
   Browser-Objekt ohne process(); der Abbruch muss den Kindprozess finden.

   Braucht Playwright und Chromium. Fehlt eines von beidem, überspringt sich
   der Test, außer REQUIRE_BROWSER=1.

   Aufruf:  node tests/browser-schliessen.js */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const {ladePlaywright, sucheChromium, schliesseBrowser, browserPids} = require('./browser-rahmen');

const playwright = ladePlaywright();
const chromePfad = sucheChromium(playwright);

async function mitBrowser(arbeit) {
  if (!braucht('BROWSER', !!(playwright && chromePfad), `${!playwright ? 'Playwright' : 'Chromium'} nicht gefunden`))
    return {skip: `${!playwright ? 'Playwright' : 'Chromium'} nicht gefunden`};
  const browser = await playwright.chromium.launch({executablePath: chromePfad});
  try { return await arbeit(browser); }
  finally {
    for (const pid of browserPids(browser)) {
      try { process.kill(pid, 'SIGKILL'); } catch (e) { /* schon beendet */ }
    }
  }
}

test('chromium.launch liefert kein process, der Kindprozess ist trotzdem sichtbar', async () => mitBrowser(async browser => {
  pruefe(typeof browser.process !== 'function', 'launch() liefert kein BrowserServer');
  const pids = browserPids(browser);
  pruefe(pids.length >= 1, 'Chromium läuft als Kindprozess: ' + pids.join(','));
}));

test('hängendes close beendet den echten Chromium-Prozess', async () => mitBrowser(async browser => {
  pruefe(browserPids(browser).length >= 1, 'Chromium läuft vor dem Schließen');
  browser.close = () => new Promise(() => {});
  const t = Date.now();
  await schliesseBrowser(browser, 200);
  pruefe(Date.now() - t < 4000, 'kehrt nach der Frist zurück');
  pruefeGleich(browserPids(browser).length, 0, 'Chromium ist nach der Frist beendet');
}));

test('fehlschlagendes close beendet den echten Chromium-Prozess', async () => mitBrowser(async browser => {
  pruefe(browserPids(browser).length >= 1, 'Chromium läuft vor dem Schließen');
  browser.close = async () => { throw new Error('close kaputt'); };
  await schliesseBrowser(browser, 200);
  pruefeGleich(browserPids(browser).length, 0, 'Chromium ist nach dem Fehlschlag beendet');
}));

laufeTests('Browser schließen').then(ok => process.exit(ok ? 0 : 1));
