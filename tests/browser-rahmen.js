// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Gemeinsamer Unterbau der Browser-Tests (browser-nan.js, browser-ui.js):
   Playwright und Chromium finden, und ein winziger Datei-Server.

   Braucht Playwright und Chromium. Fehlt eines von beidem, überspringen sich
   die Tests, statt fehlzuschlagen — das Repo hat bewusst keine
   node_modules. In CI erzwingt REQUIRE_BROWSER=1 einen Fehlschlag. */
'use strict';
const fs   = require('fs');
const os   = require('os');
const path = require('path');
const http = require('http');
const {spawnSync} = require('child_process');

/* Erst lokal, dann global installiert. Das Repo hat keine package.json, also
   liegt Playwright bei den meisten eher global — ohne den zweiten Versuch
   würde sich der Test dort grundlos überspringen. */
function ladePlaywright() {
  try { return require('playwright'); } catch (e) { /* weiter */ }
  try {
    const global = require('child_process')
      .execSync('npm root -g', {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
    return require(path.join(global, 'playwright'));
  } catch (e) { return null; }
}

/* Playwright weiß selbst, wohin es Chromium gelegt hat — danach fragen,
   statt es zu suchen. Die vorherige Fassung durchsuchte
   PLAYWRIGHT_BROWSERS_PATH mit Rückfall auf /opt/pw-browsers; auf einem
   GitHub-Runner ist die Variable nicht gesetzt und Playwright installiert
   nach ~/.cache/ms-playwright. Der Test hätte sich dort still übersprungen
   — CI wäre grün gewesen, ohne irgendetwas zu prüfen. Der Verzeichnis-Scan
   bleibt als Rückfall für den Fall, dass die Installation älter ist als das
   installierte Paket. */
function sucheChromium(playwright) {
  if (playwright) {
    try {
      const p = playwright.chromium.executablePath();
      if (p && fs.existsSync(p)) return p;
    } catch (e) { /* Rückfall unten */ }
  }
  for (const wurzel of [process.env.PLAYWRIGHT_BROWSERS_PATH,
                        path.join(os.homedir(), '.cache', 'ms-playwright'),
                        '/opt/pw-browsers']) {
    if (!wurzel || !fs.existsSync(wurzel)) continue;
    for (const e of fs.readdirSync(wurzel)) {
      if (!/^chromium-/.test(e)) continue;
      const p = path.join(wurzel, e, 'chrome-linux', 'chrome');
      if (fs.existsSync(p)) return p;
    }
  }
  return null;
}

/* Winziger Datei-Server. file:// reicht nicht: der Worker wird aus einer
   data:- bzw. blob:-URL gebaut, und die braucht einen echten Origin. */
function starteServer(datei) {
  const inhalt = fs.readFileSync(datei);
  return new Promise(fertig => {
    const s = http.createServer((req, res) => {
      if (req.url.startsWith('/spiel.html')) {
        res.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
        res.end(inhalt);
      } else { res.writeHead(404); res.end(); }
    });
    s.listen(0, '127.0.0.1', () => fertig({server: s, port: s.address().port}));
  });
}

/* Die beim Start gemerkten PIDs dieser Browserinstanz. Nicht jeder Kindprozess
   mit demselben Programmpfad: zwei Browser dürfen sich nicht gegenseitig treffen. */
const gestartet = new WeakMap();

function kindProzesse() {
  const r = spawnSync('ps', ['-ax', '-o', 'pid=,ppid=,command='], {encoding: 'utf8'});
  if (r.error || r.status !== 0 || r.stdout == null)
    throw new Error('Prozessliste nicht lesbar: ' + (r.error ? r.error.message : 'ps Exit ' + r.status));
  const kinder = new Map(), befehl = new Map();
  for (const zeile of r.stdout.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(.*)$/.exec(zeile);
    if (!m) continue;
    const pid = +m[1], ppid = +m[2];
    if (!kinder.has(ppid)) kinder.set(ppid, []);
    kinder.get(ppid).push(pid);
    befehl.set(pid, m[3]);
  }
  const aus = [], stapel = [...(kinder.get(process.pid) || [])];
  while (stapel.length) {
    const pid = stapel.pop();
    aus.push({pid, command: befehl.get(pid) || ''});
    for (const k of kinder.get(pid) || []) stapel.push(k);
  }
  return aus;
}

function lebt(pid) {
  try { process.kill(pid, 0); return true; } catch (e) { return false; }
}

function browserPids(browser) {
  return (gestartet.get(browser) || []).filter(lebt);
}

function beendePids(pids) {
  for (const pid of pids) {
    try { process.kill(pid, 'SIGKILL'); } catch (e) { /* schon beendet */ }
  }
}

/* Startet Chromium und merkt nur die Prozesse, die dieser Start neu erzeugt hat. */
async function starteBrowser(playwright, executablePath) {
  const vorher = new Set(kindProzesse().map(p => p.pid));
  const browser = await playwright.chromium.launch({executablePath});
  let neu = [];
  const bis = Date.now() + 2000;
  while (Date.now() < bis) {
    neu = kindProzesse().filter(p => !vorher.has(p.pid)).map(p => p.pid);
    if (neu.length) break;
    await new Promise(r => setTimeout(r, 25));
  }
  if (!neu.length) {
    try { await browser.close(); } catch (e) { /* der Start bleibt der Fehler */ }
    throw new Error('Chromium-Prozess nach dem Start nicht gefunden');
  }
  gestartet.set(browser, neu);
  return browser;
}

/* browser.close() kehrt unter macOS nach bestandenen Suiten nicht immer zurück:
   Chromium ist schon weg, Playwright wartet weiter. Nach der Frist wird der
   gemerkte Browserprozess beendet, damit die Suite mit ihrem Ergebnis endet.
   Scheitert close(), gilt der Browser nicht als zu: dann wird ebenfalls beendet. */
async function schliesseBrowser(browser, fristMs = 8000) {
  if (!browser) return;
  const pids = gestartet.get(browser) || [];
  for (const ctx of browser.contexts()) {
    try { await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 2000))]); }
    catch (e) { /* der Kontext ist schon zu */ }
  }
  let zu = false;
  const fertig = Promise.resolve().then(() => browser.close()).then(() => { zu = true; }, () => {});
  await Promise.race([fertig, new Promise(r => setTimeout(r, fristMs))]);
  if (!zu) {
    beendePids(pids);
    const bis = Date.now() + 2000;
    while (Date.now() < bis && pids.some(lebt)) await new Promise(r => setTimeout(r, 25));
  }
}

module.exports = {ladePlaywright, sucheChromium, starteServer, starteBrowser, schliesseBrowser, browserPids};
