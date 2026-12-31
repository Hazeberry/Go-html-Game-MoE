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
const crypto = require('crypto');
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

/* Welche Prozesse zu welcher Browserinstanz gehören. chromium.launch() verrät es
   nicht. Ein Vergleich der Prozessliste vor und nach dem Start reicht nicht: Bei
   parallelen Starts sieht jeder auch den anderen Browser, dazu unabhängige
   Kindprozesse und das eigene ps.

   Deshalb bekommt jeder Start eine zufällige Kennung als Schalter. Chromium
   ignoriert ihn, er steht aber in der Befehlszeile des Browserprozesses. Zur
   Instanz gehören dieser Prozess und seine Nachkommen. Gemerkt wird zu jeder PID
   die Startzeit: Eine PID allein kann inzwischen einem fremden Prozess gehören. */
const SCHALTER = '--go-test-instanz=';
const instanzen = new WeakMap();

/* Startzeit in Ticks seit dem Rechnerstart. lstart aus ps ist unter Linux aus der
   Uhrzeit zurückgerechnet und kann um eine Sekunde springen. macOS hat kein /proc
   und speichert die Startzeit fest, dort gilt lstart. */
function startzeit(pid, lstart) {
  try {
    const t = fs.readFileSync(`/proc/${pid}/stat`, 'utf8');
    return t.slice(t.lastIndexOf(')') + 2).split(' ')[19];
  } catch (e) { return lstart; }
}

/* Alle laufenden Prozesse, ohne schon beendete, die nur noch auf ihren Elternprozess
   warten (Z). -ww: sonst kürzt ps unter macOS die Befehlszeile, und die Kennung fehlt. */
function prozessListe() {
  const r = spawnSync('ps', ['-ax', '-ww', '-o', 'pid=', '-o', 'ppid=', '-o', 'stat=', '-o', 'lstart=', '-o', 'command='],
    {encoding: 'utf8', env: {...process.env, LC_ALL: 'C'}, maxBuffer: 64 * 1024 * 1024});
  if (r.error || r.status !== 0 || r.stdout == null)
    throw new Error('Prozessliste nicht lesbar: ' + (r.error ? r.error.message : 'ps Exit ' + r.status));
  const aus = [];
  for (const zeile of r.stdout.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(\S+\s+\S+\s+\S+\s+\S+\s+\S+)\s+(.*)$/.exec(zeile);
    if (m && m[3][0] !== 'Z') aus.push({pid: +m[1], ppid: +m[2], lstart: m[4], command: m[5]});
  }
  return aus;
}

/* Die PIDs, die jetzt nachweislich zur Instanz gehören: Nachkommen dieses Testprozesses
   mit ihrer Kennung, gemerkte Prozesse mit unveränderter Startzeit und die Nachkommen von
   beiden. Außerhalb des eigenen Baums zählt die Kennung nicht: Sie könnte dort zufällig in
   einer Befehlszeile stehen, etwa in der Shell, die den Test gestartet hat. Gemerkte bleiben
   dabei, auch wenn der Browserprozess selbst schon weg ist. */
function instanzPids(instanz) {
  const liste = prozessListe(), kinder = new Map();
  for (const p of liste) {
    if (!kinder.has(p.ppid)) kinder.set(p.ppid, []);
    kinder.get(p.ppid).push(p);
  }
  const mitNachkommen = start => {
    const drin = new Map(), offen = [...start];
    while (offen.length) {
      const p = offen.pop();
      if (drin.has(p.pid)) continue;
      drin.set(p.pid, p);
      offen.push(...(kinder.get(p.pid) || []));
    }
    return [...drin.values()];
  };
  const gekennzeichnet = mitNachkommen(kinder.get(process.pid) || []).filter(p => p.command.includes(instanz.kennung));
  const gemerkt = liste.filter(p => instanz.prozesse.has(p.pid) && instanz.prozesse.get(p.pid) === startzeit(p.pid, p.lstart));
  const eigene = mitNachkommen([...gekennzeichnet, ...gemerkt]);
  for (const p of eigene) instanz.prozesse.set(p.pid, startzeit(p.pid, p.lstart));
  return eigene.map(p => p.pid);
}

function browserPids(browser) {
  const instanz = instanzen.get(browser);
  return instanz ? instanzPids(instanz) : [];
}

const warte = ms => new Promise(r => setTimeout(r, ms));

/* Beendet nur, was instanzPids unmittelbar vorher bestätigt. Jede Runde prüft neu,
   auch wegen Prozessen, die der Browser gerade noch gestartet hat. */
async function beendeInstanz(instanz, fristMs = 2000) {
  const bis = Date.now() + fristMs;
  for (let pids = instanzPids(instanz); pids.length && Date.now() < bis; pids = instanzPids(instanz)) {
    for (const pid of pids) {
      try { process.kill(pid, 'SIGKILL'); } catch (e) { /* schon beendet */ }
    }
    await warte(25);
  }
}

/* true, wenn close() innerhalb der Frist gelingt */
async function schliesst(ding, fristMs) {
  return Promise.race([Promise.resolve().then(() => ding.close()).then(() => true, () => false), warte(fristMs).then(() => false)]);
}

/* Startet Chromium mit einer eigenen Kennung und merkt die Prozesse dieser Instanz. */
async function starteBrowser(playwright, executablePath, fristMs = 2000) {
  const instanz = {kennung: SCHALTER + crypto.randomUUID(), prozesse: new Map()};
  const browser = await playwright.chromium.launch({executablePath, args: [instanz.kennung]});
  const bis = Date.now() + fristMs;
  while (!instanzPids(instanz).length) {
    if (Date.now() >= bis) {
      await schliesst(browser, fristMs);   /* ohne Prozess gibt es nichts zu beenden */
      throw new Error('Chromium-Prozess nach dem Start nicht gefunden');
    }
    await warte(25);
  }
  instanzen.set(browser, instanz);
  return browser;
}

/* browser.close() kehrt unter macOS nach bestandenen Suiten nicht immer zurück:
   Chromium ist schon weg, Playwright wartet weiter. Nach der Frist werden die
   Prozesse dieser Instanz beendet, damit die Suite mit ihrem Ergebnis endet.
   Scheitert close(), gilt der Browser nicht als zu: dann wird ebenfalls beendet. */
async function schliesseBrowser(browser, fristMs = 8000) {
  if (!browser) return;
  const instanz = instanzen.get(browser);
  if (instanz) instanzPids(instanz);   /* Seitenprozesse kamen erst nach dem Start dazu */
  for (const ctx of browser.contexts()) await schliesst(ctx, 2000);
  if (!await schliesst(browser, fristMs) && instanz) await beendeInstanz(instanz);
}

module.exports = {ladePlaywright, sucheChromium, starteServer, starteBrowser, schliesseBrowser, browserPids, beendeInstanz};
