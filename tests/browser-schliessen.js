// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* starteBrowser und schliesseBrowser: Jede Instanz kennt nur ihre eigenen Prozesse,
   und nur die werden notfalls beendet.

   Der erste Teil nimmt kontrollierte Ersatzprozesse statt Chromium. So starten
   zwei Instanzen und ein fremder Prozess sicher gleichzeitig, und der Teil läuft
   auch ohne Browser. Der zweite Teil prüft dasselbe am echten Chromium. Fehlen
   Playwright oder Chromium, überspringt er sich, außer REQUIRE_BROWSER=1.

   Aufruf:  node tests/browser-schliessen.js */
'use strict';
const crypto = require('crypto');
const {spawn, spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const {ladePlaywright, sucheChromium, starteBrowser, schliesseBrowser, browserPids, beendeInstanz} = require('./browser-rahmen');

const playwright = ladePlaywright();
const chromePfad = sucheChromium(playwright);

/* ── Ersatzprozesse ── */

const LAEUFT = 'setTimeout(() => {}, 30000)';   /* endet notfalls von selbst, wenn ein Test vor dem Aufräumen scheitert */
const MIT_KIND = `require('child_process').spawn(process.execPath, ['-e', '${LAEUFT}'], {stdio: 'ignore'}); ${LAEUFT}`;
const haengt = () => new Promise(() => {});
const scheitert = async () => { throw new Error('close kaputt'); };
const lebt = p => p.exitCode === null && p.signalCode === null;
/* Für Prozesse, die nicht direkt von hier stammen. Ein beendeter, noch nicht abgeräumter Prozess (Z) lebt nicht;
   process.kill(pid, 0) hielte ihn für lebendig. */
const pidLebt = pid => /^[^Z\s]/.test(spawnSync('ps', ['-o', 'stat=', '-p', String(pid)], {encoding: 'utf8'}).stdout.trim());
const zahlen = l => [...l].sort((a, b) => a - b).join(',');

async function bis(bedingung, ms = 3000) {
  for (const ende = Date.now() + ms; Date.now() < ende; await new Promise(r => setTimeout(r, 20))) if (bedingung()) return true;
  return bedingung();
}

/* Führt den Test mit einem Starter für Kindprozesse aus und räumt danach genau diese weg */
async function mitProzessen(arbeit) {
  const alle = [];
  const starte = (code = LAEUFT, args = []) => new Promise((ok, fehler) => {
    const p = spawn(process.execPath, ['-e', code, '--', ...args], {stdio: 'ignore'});
    alle.push(p);
    p.once('spawn', () => ok(p)); p.once('error', fehler);
  });
  try { return await arbeit(starte); }
  finally { for (const p of alle) if (lebt(p)) p.kill('SIGKILL'); }
}

/* Ein Playwright, dessen launch() statt Chromium einen Ersatzprozess mit denselben Schaltern startet */
function ersatz(starte, {code, vorRueckkehr = async () => {}, close = haengt} = {}) {
  return {chromium: {launch: async ({args = []}) => {
    const prozess = await starte(code, args);
    await vorRueckkehr();
    return {prozess, contexts: () => [], close};
  }}};
}

test('parallele Starts: jede Instanz kennt nur ihren Prozess, close hängt oder scheitert', () => mitProzessen(async starte => {
  for (const close of [haengt, scheitert]) {
    /* beide Browser und der fremde Prozess laufen, bevor einer der beiden Starts zurückkehrt */
    let da = 0, frei, fremd;
    const alleDa = new Promise(r => { frei = r; });
    const vorRueckkehr = async () => { if (++da === 2) { fremd = await starte(); frei(); } await alleDa; };
    const [eins, zwei] = await Promise.all([1, 2].map(() => starteBrowser(ersatz(starte, {vorRueckkehr, close}), 'x')));
    pruefeGleich(zahlen(browserPids(eins)), String(eins.prozess.pid), 'erste Instanz: genau ihr Prozess, weder der andere Browser noch der fremde Prozess noch ps');
    pruefeGleich(zahlen(browserPids(zwei)), String(zwei.prozess.pid), 'zweite Instanz: genau ihr Prozess');
    const t = Date.now();
    await schliesseBrowser(eins, 100);
    pruefe(Date.now() - t < 2000, 'kehrt nach der Frist zurück');
    pruefe(await bis(() => !lebt(eins.prozess)), 'die erste Instanz ist beendet');
    pruefe(lebt(zwei.prozess), 'die zweite Instanz läuft weiter');
    pruefe(lebt(fremd), 'der fremde Prozess läuft weiter');
    await schliesseBrowser(zwei, 100);
    pruefe(await bis(() => !lebt(zwei.prozess)), 'danach ist auch die zweite beendet');
    pruefe(lebt(fremd), 'der fremde Prozess läuft immer noch');
  }
}));

test('gelingt close, wird nichts beendet', () => mitProzessen(async starte => {
  const browser = await starteBrowser(ersatz(starte, {close: async () => {}}), 'x');
  await schliesseBrowser(browser, 100);
  pruefe(lebt(browser.prozess), 'ein erfolgreiches close() löst keine erzwungene Beendigung aus');
}));

test('Kindprozesse des Browsers gehören dazu, auch wenn der Browser selbst schon weg ist', () => mitProzessen(async starte => {
  const fremd = await starte();
  const browser = await starteBrowser(ersatz(starte, {code: MIT_KIND}), 'x');
  pruefe(await bis(() => browserPids(browser).length === 2), 'Browser und Kind: ' + browserPids(browser));
  const kind = browserPids(browser).find(p => p !== browser.prozess.pid);
  try {
    browser.prozess.kill('SIGKILL');
    pruefe(await bis(() => !lebt(browser.prozess)), 'der Browserprozess ist weg');
    pruefeGleich(zahlen(browserPids(browser)), String(kind), 'das verwaiste Kind bleibt zugeordnet');
    await schliesseBrowser(browser, 100);
    pruefeGleich(browserPids(browser).length, 0, 'das verwaiste Kind ist beendet');
    pruefe(lebt(fremd), 'der fremde Prozess läuft weiter');
  } finally { if (browserPids(browser).includes(kind)) process.kill(kind, 'SIGKILL'); }
}));

test('fehlender Browserprozess: der Start scheitert, ein gleichzeitig gestarteter Prozess bleibt unberührt', () => mitProzessen(async starte => {
  for (const close of [async () => {}, haengt, scheitert]) {
    let fremd, zu = 0, fehler = '';
    const ohne = {chromium: {launch: async () => { fremd = await starte(); return {contexts: () => [], close: () => { zu++; return close(); }}; }}};
    const t = Date.now();
    try { await starteBrowser(ohne, 'x', 200); } catch (e) { fehler = e.message; }
    pruefe(/Chromium-Prozess nach dem Start nicht gefunden/.test(fehler), 'nennt den Grund: ' + fehler);
    pruefeGleich(zu, 1, 'close() wird versucht');
    pruefe(Date.now() - t < 2000, 'ein hängendes close() hält den Fehler nicht auf');
    pruefe(lebt(fremd), 'der fremde Prozess läuft weiter');
  }
}));

test('Browserprozess schon weg: schliesseBrowser kehrt zurück und beendet nichts anderes', () => mitProzessen(async starte => {
  const fremd = await starte(), browser = await starteBrowser(ersatz(starte), 'x');
  browser.prozess.kill('SIGKILL');
  pruefe(await bis(() => !lebt(browser.prozess)), 'der Browserprozess ist weg');
  const t = Date.now();
  await schliesseBrowser(browser, 100);
  pruefe(Date.now() - t < 2000, 'kehrt nach der Frist zurück');
  pruefeGleich(browserPids(browser).length, 0, 'keine Prozesse mehr');
  pruefe(lebt(fremd), 'der fremde Prozess läuft weiter');
}));

test('neu vergebene PID: andere Startzeit, also kein Prozess dieser Instanz', () => mitProzessen(async starte => {
  const fremd = await starte();
  await beendeInstanz({kennung: '--go-test-instanz=' + crypto.randomUUID(), prozesse: new Map([[fremd.pid, 'andere Startzeit']])}, 300);
  pruefe(lebt(fremd), 'der Prozess mit der gemerkten PID, aber anderer Startzeit läuft weiter');
}));

/* macOS zeigt lstart nur sekundengenau. Die Zuordnung darf deshalb nicht an dieser
   sichtbaren Sekunde hängen. Die Prozessliste ist gestellt, jedes Signal wird abgefangen. */
test('neu vergebene PID in derselben sichtbaren Startsekunde bleibt unberührt', async () => {
  const vm = require('vm');
  const fs = require('fs');
  const path = require('path');
  const code = fs.readFileSync(path.join(__dirname, 'browser-rahmen.js'), 'utf8');
  const sekunde = 'Fri Jan  1 08:00:00 2027';
  const kennung = '--go-test-instanz=probe';

  async function lauf(zeilen, gemerkt, startzeiten) {
    const ziele = [];
    const mod = {exports: {}};
    const spawnSync = (bin, args) => {
      if (bin === 'ps') return {status: 0, stdout: ziele.length ? '' : zeilen.join('\n') + '\n'};
      if (bin === 'python3') {
        const aus = [];
        for (const pid of args.slice(3)) if (startzeiten[pid]) aus.push(pid + ' ' + startzeiten[pid]);
        return {status: 0, stdout: aus.join('\n') + (aus.length ? '\n' : '')};
      }
      return {status: 1, stdout: ''};
    };
    vm.runInNewContext(code, {
      module: mod,
      require: id => id === 'fs' ? {readFileSync() { throw new Error('kein /proc'); }}
        : id === 'child_process' ? {spawnSync}
        : require(id),
      setTimeout,
      process: {pid: 10, env: {}, kill: (pid, sig) => ziele.push([pid, sig])}
    });
    let fehler = '';
    try { await mod.exports.beendeInstanz({kennung, prozesse: new Map(gemerkt)}, 400); }
    catch (e) { fehler = e.message; }
    return {ziele: ziele.map(z => z[0]).sort((a, b) => a - b).join(','), fehler};
  }

  const fremd = [
    '42 1 S ' + sekunde + ' fremd',
    '43 42 S ' + sekunde + ' fremdes-kind'
  ];
  const gleichSekunde = await lauf(fremd, [[42, '100.1']], {42: '100 9', 43: '100 10'});
  pruefeGleich(gleichSekunde.ziele, '',
    'gleiche Sekunde, andere Mikrosekunde: weder der fremde Prozess noch sein Kind');
  pruefeGleich(gleichSekunde.fehler, '', 'die neu vergebene PID gilt nicht als übrig');
  const eineMikro = await lauf(fremd, [[42, '100.1']], {42: '100 2', 43: '100 3'});
  pruefeGleich(eineMikro.ziele, '', 'eine Mikrosekunde Unterschied reicht');
  pruefeGleich(eineMikro.fehler, '', 'auch die eine Mikrosekunde bleibt ohne Fehlalarm');
  const eigen = await lauf(['42 1 S ' + sekunde + ' helper'], [[42, '100.1']], {42: '100 1'});
  pruefeGleich(eigen.ziele, '42',
    'verwaister eigener Prozess mit unveränderter Startzeit wird beendet');
  pruefeGleich(eigen.fehler, '', 'nach dem Ende bleibt kein eigener Prozess');
  const ohneZeit = await lauf(['42 1 S ' + sekunde + ' helper'], [[42, '100.1']], {});
  pruefeGleich(ohneZeit.ziele, '', 'ohne lesbare Startzeit kein Signal an den gemerkten Prozess');
  pruefe(/noch da: 42/.test(ohneZeit.fehler), 'der weiterlebende gemerkte Prozess wird gemeldet: ' + ohneZeit.fehler);
});

test('gestellte Liste: abweichende Startzeit trotz Kennung, und übrig gebliebener Prozess', async () => {
  const vm = require('vm');
  const fs = require('fs');
  const path = require('path');
  const code = fs.readFileSync(path.join(__dirname, 'browser-rahmen.js'), 'utf8');
  const sekunde = 'Fri Jan  1 08:00:00 2027';
  const kennung = '--go-test-instanz=probe';

  async function lauf(zeilen, gemerkt, startzeiten, killWirkt) {
    const ziele = [];
    const mod = {exports: {}};
    const spawnSync = (bin, args) => {
      if (bin === 'ps') {
        const weg = killWirkt ? ziele : [];
        const rest = zeilen.filter(z => !weg.includes(+z.split(' ')[0]));
        return {status: 0, stdout: rest.join('\n') + (rest.length ? '\n' : '')};
      }
      if (bin === 'python3') {
        const aus = [];
        for (const pid of args.slice(3)) if (startzeiten[pid]) aus.push(pid + ' ' + startzeiten[pid]);
        return {status: 0, stdout: aus.join('\n') + (aus.length ? '\n' : '')};
      }
      return {status: 1, stdout: ''};
    };
    vm.runInNewContext(code, {
      module: mod,
      require: id => id === 'fs' ? {readFileSync() { throw new Error('kein /proc'); }}
        : id === 'child_process' ? {spawnSync}
        : require(id),
      setTimeout,
      process: {pid: 10, env: {}, kill: pid => ziele.push(pid)}
    });
    let fehler = '';
    try { await mod.exports.beendeInstanz({kennung, prozesse: new Map(gemerkt), gesehen: new Set(gemerkt.map(e => e[0]))}, 200); }
    catch (e) { fehler = e.message; }
    return {ziele: ziele.slice().sort((a, b) => a - b).join(','), fehler};
  }

  const kennungBleibt = await lauf(
    ['42 10 S ' + sekunde + ' chrome ' + kennung],
    [[42, '100.1']],
    {42: '100 9'},
    true
  );
  pruefeGleich(kennungBleibt.ziele, '', 'Kennung bei abweichender Startzeit: kein Signal');
  pruefeGleich(kennungBleibt.fehler, '', 'die neu vergebene PID gilt nicht als übrig');

  const haengt = await lauf(
    ['42 1 S ' + sekunde + ' helper'],
    [[42, '100.1']],
    {42: '100 1'},
    false
  );
  pruefe(haengt.ziele.split(',').includes('42'), 'das Signal wird versucht');
  pruefe(/noch da: 42/.test(haengt.fehler), 'der übrig gebliebene Prozess wird gemeldet: ' + haengt.fehler);
});

test('Kennung in einer Befehlszeile außerhalb des eigenen Prozessbaums zählt nicht', async () => {
  /* sh startet den Prozess im Hintergrund und endet; danach ist er kein Nachkomme dieses Tests mehr */
  const kennung = '--go-test-instanz=' + crypto.randomUUID();
  const r = spawnSync('/bin/sh', ['-c', '"$1" -e "$2" -- "$3" >/dev/null 2>&1 & echo $!', 'sh', process.execPath, LAEUFT, kennung], {encoding: 'utf8'});
  const pid = +r.stdout.trim();
  pruefe(pid > 0 && pidLebt(pid), 'der fremde Prozess läuft: ' + r.stderr);
  try {
    await beendeInstanz({kennung, prozesse: new Map()}, 300);
    pruefe(pidLebt(pid), 'er läuft weiter');
  } finally { process.kill(pid, 'SIGKILL'); }
});

/* ── Echtes Chromium ── */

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

test('zwei Chromium parallel gestartet, dazu ein fremder Prozess: keine gemeinsamen Prozesse', async () => {
  const skip = bereit();
  if (skip) return skip;
  return mitProzessen(async starte => {
    const [eins, zwei, fremd] = await Promise.all([starteBrowser(playwright, chromePfad), starteBrowser(playwright, chromePfad), starte()]);
    try {
      await eins.newPage();
      const seite = await zwei.newPage();
      const p1 = browserPids(eins), p2 = browserPids(zwei);
      pruefe(p1.length >= 2 && p2.length >= 2, `Browser mit Kindprozessen: ${p1.length} und ${p2.length}`);
      pruefeGleich(p1.filter(p => p2.includes(p)).length, 0, 'keine gemeinsamen Prozesse');
      pruefe(![...p1, ...p2].includes(fremd.pid), 'der fremde Prozess gehört zu keinem');
      eins.close = haengt;
      await schliesseBrowser(eins, 200);
      pruefe(await bis(() => !p1.some(pidLebt)), 'alle Prozesse des ersten Browsers sind beendet');
      pruefeGleich(await seite.evaluate(() => 6 * 7), 42, 'der zweite Browser arbeitet weiter');
      pruefe(lebt(fremd), 'der fremde Prozess läuft weiter');
    } finally {
      await schliesseBrowser(eins, 200);
      await schliesseBrowser(zwei);
    }
  });
});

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
