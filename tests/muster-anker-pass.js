// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Tests zur Vorabfestlegung des Musterankers. Alle Partien in dieser Datei sind Testdaten. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, pruefeNah, laufeTests, ladeKI, STANDARD_HTML, engineOderSkip} = require('./rahmen');
const {lesePartien, passStellungen, befrage, vergleiche, zusammenfassen} = require('../auswertung/muster-anker-pass');
const {vonGtp} = require('../auswertung/endspiel/passregel-lib');
const {GEGNER, KI, N, SEED} = require('../auswertung/netz-zugkontext/bericht');

const E = ladeKI({mitNetz: false});
const root = path.join(__dirname, '..');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'muster-anker-pass-'));
const basis = {...E.PARAMS_DEFAULT, mctsFixedSims: 4, endspielNetzAb: 0, resignEnabled: 0, vorgabeSteine: 0};
const identisch = (ist, soll, meldung) => pruefeGleich(JSON.stringify(ist), JSON.stringify(soll), meldung);
const partie = (zuege, wirFarbe = 'S', gefangen = {wir: 0, gegner: 0}) => ({zuege, zuegeAnzahl: zuege.length, wirFarbe, gefangen});

function erstePassStellung(p) {
  let stellung;
  passStellungen(E, p, s => {
    if (!stellung) stellung = {...s, board: Uint8Array.from(s.board), hist: s.hist.kopie(), caps: {...s.caps}};
  });
  return stellung;
}

test('Schalter 0 ist bitgleich, R5 und Gegnerpass setzen bei 1 unabhängig vom Endspiel-Netz l:keiner', () => {
  const s = erstePassStellung(partie(['R5', 'pass', 'Q5']));
  pruefeGleich(E.PARAMS_DEFAULT.musterAnkerPass, 0, 'Standard 0');
  for (const netzZugKontext of [0, 1]) {
    Object.assign(E.PARAMS, basis, {netzZugKontext});
    const alt = befrage(E, s, 91, 0, true), puffer = Uint8Array.from(E._enPuffer);
    pruefe(alt.diagnose.wurzel.length > 0 && puffer.some(Boolean), 'Vorbedingung: Wurzel und Netzeingabe vorhanden');
    let r = befrage(E, s, 91, 0, false);
    identisch(r.diagnose, alt.diagnose, 'Kandidatenscores und Wurzel bleiben bei 0 bitgleich');
    pruefeGleich(r.entscheidung, alt.entscheidung, 'gleiche Entscheidung');
    pruefe(puffer.every((v, i) => v === E._enPuffer[i]), 'Netzeingabe bleibt bitgleich');
    r = befrage(E, s, 91, 1, true);
    const score = (a, zug) => a.diagnose.rangliste.find(k => k.i === vonGtp(zug)).score;
    pruefeNah(score(alt, 'Q5') - score(r, 'Q5'), 200 * (2.492 - 0.318), 1e-10, 'Q5 verliert den Nachbarbonus');
    pruefeNah(score(r, 'D16') - score(alt, 'D16'), 200 * (0.318 + 0.482), 1e-10, 'Ferne erhält den Wert ohne Anker');
    pruefe(puffer.every((v, i) => v === E._enPuffer[i]), 'Endspiel-Netzeingabe bleibt auch bei 1 gleich');
    pruefeGleich(r.protokoll[0].v, 1, 'tatsächlicher Unterschied protokolliert');
    identisch(befrage(E, s, 91, 1, false), befrage(E, s, 91, 0, false), 'ohne echten Pass ist -1 kein Auslöser');
    identisch(befrage(E, s, 91, 0, true), alt, 'nach Aktivierung kein Zustand in den nächsten Zug übernommen');
  }
});

test('Partiebeginn und frühes Passen liefern das passende Musterprotokoll', () => {
  Object.assign(E.PARAMS, basis);
  const s = erstePassStellung(partie(['pass', 'Q5'], 'W'));
  pruefeGleich(s.mc, 1, 'erste mögliche Antwort');
  const start = {...s, mc: 0};
  identisch(befrage(E, start, 71, 0, false), befrage(E, start, 71, 1, false), 'Partiebeginn bleibt gleich');
  const r = befrage(E, s, 71, 1, true);
  pruefeGleich(r.protokoll[0].v, 0, 'Pass am Anfang ohne früheren Stein ändert keinen Anker');
  const board = new Uint8Array(361).fill(2); board[0] = 0; board[360] = 0;
  const pass = befrage(E, {...s, board, hist: new E.Stellungsgeschichte(), mc: 200}, 71, 1, true);
  pruefeGleich(pass.entscheidung, -1, 'Augenschutz führt zum Pass');
  pruefeGleich(pass.protokoll.length, 0, 'vor der Musterwertung kein Eintrag');
});

/* Die Instrumentierung beobachtet die echten Aufrufstellen. Ein kurzer erzwungener Pass
   macht die Übergabe aus der Paareröffnung unabhängig von Suchdauer und Zugwahl prüfbar. */
const probeHtml = path.join(ordner, 'probe.html');
const html = fs.readFileSync(STANDARD_HTML, 'utf8');
const einstieg = 'function getAIMove(board, aiColor, histHashes, captures, mc, diff, reqId, koPoint, lastMove, extra) {';
if (!html.includes(einstieg)) throw new Error('getAIMove für die Aufrufprobe fehlt');
fs.writeFileSync(probeHtml, html.replace(einstieg, einstieg + `
  process.stderr.write('Musterprobe ' + JSON.stringify({mc, pass: extra?.gegnerPasste, davor: extra?.zugKontext?.gegnerzug}) + '\\n');
  if (process.env.MUSTER_TEST_PASS === '1' && mc === 1) return {type: 'pass', requestId: reqId};
`));
const aufrufe = r => r.stderr.split('\n').filter(l => l.startsWith('Musterprobe ')).map(l => JSON.parse(l.slice(12)));
const aufruf = (datei, argumente, opt = {}) => {
  const r = spawnSync(process.execPath, [path.join(root, datei), ...argumente], {encoding: 'utf8', ...opt});
  if (r.error || r.status !== 0) throw new Error(r.error?.message || r.stderr || r.stdout);
  return r;
};
const fest = 'mctsFixedSims=4,resignEnabled=0';
const harness = (htmlPfad, argumente, opt) => aufruf('ab-harness.js',
  ['--html', htmlPfad, '--seed', '79', '--A', fest, '--B', fest, ...argumente], opt);

test('GTP: expliziter Gegnerpass und fehlender Gegnerzug bleiben verschieden', () => {
  const r = aufruf('gtp-ki.js', ['--html', probeHtml, '--ki', fest + ',musterAnkerPass=1'], {
    input: 'play b R5\ngenmove b\nclear_board\nplay b R5\nplay w pass\ngenmove b\nquit\n',
  });
  identisch(aufrufe(r), [{mc: 1, pass: false, davor: -1}, {mc: 2, pass: true, davor: -1}], 'nur der echte Gegnerpass löst aus');
});

test('Duell: Musterprotokoll nennt den Gegnerpass bei beiden Schaltern und verändert keinen Zug', () => {
  const attrappe = path.join(ordner, 'gtp-attrappe');
  fs.writeFileSync(attrappe, `#!/bin/sh\nexec "${process.execPath}" "${path.join(__dirname, 'gtp-attrappe.js')}" "$@"\n`, {mode: 0o755});
  const duell = (schalter, protokoll) => {
    const roh = path.join(ordner, `duell-${schalter}-${protokoll}.jsonl`);
    aufruf('gnugo-duell.js', ['--gnugo', attrappe, '--partien', '1', '--von', '2', '--seed', '79',
      '--vorgabe', '0', '--maxzuege', '8', '--ki', fest + ',musterAnkerPass=' + schalter, '--roh', roh,
      ...(protokoll ? ['--muster-anker-protokoll'] : [])], {env: {...process.env, ATTRAPPE_PASS_AB: '1'}});
    return JSON.parse(fs.readFileSync(roh, 'utf8'));
  };
  const aus = duell(0, false), d = duell(0, true), a = duell(1, true);
  pruefe(!('musterAnkerProtokoll' in aus), 'ohne Option kein zusätzliches Feld');
  identisch(aus.zuege, d.zuege, 'Protokollierung ändert die Züge nicht');
  for (const p of [d, a]) {
    pruefeGleich(p.zuege[1], 'pass', 'Vorbedingung: Gegner passt');
    identisch(p.musterAnkerProtokoll.slice(0, 2), [{mc: 0, f: 1, v: 0}, {mc: 2, f: 1, v: 1}],
      'Ankerunterschied erst am nächsten KI-Zug');
  }
});

test('Harness: Passmerkmal in Partie, Paareröffnung und K3-Präfix', () => {
  const opt = {env: {...process.env, MUSTER_TEST_PASS: '1'}};
  const standard = aufrufe(harness(probeHtml, ['--games', '1', '--maxmoves', '3'], opt));
  identisch(standard.map(x => x.pass), [false, false, true], 'Pass in der regulären Partie');
  /* Ende der Paareröffnung nach dem Pass muss in beide Fortsetzungen übernommen werden. */
  const paar = aufrufe(harness(probeHtml, ['--paired', '1', '--opening', '2', '--budget', '1', '--maxmoves', '3'], opt));
  identisch(paar.map(x => [x.mc, x.pass]), [[0, false], [1, false], [2, true], [2, true]], 'Pass an der Grenze der Paareröffnung');
  const board = new Uint8Array(361), zuege = [];
  for (let i = 0; i < 50; i++) {
    board[i] = 1;
    zuege.push(i);
    if (i < 49) { board[360 - i] = 2; zuege.push(360 - i); }
  }
  zuege.push(-1);
  const k3 = path.join(ordner, 'k3.json');
  fs.writeFileSync(k3, JSON.stringify({zuege, brett: crypto.createHash('sha256').update(board).digest('hex')}));
  const nachK3 = aufrufe(harness(probeHtml, ['--k3-praefix', k3, '--games', '1', '--maxmoves', '101', '--json', path.join(ordner, 'k3-aus.json')]));
  identisch(nachK3, [{mc: 100, pass: true, davor: -1}], 'Pass am letzten Zug des K3-Präfixes');
});

test('Harness-Rohdump mit Schalter 0 bleibt gegenüber dem bisherigen Engine-Stand bytegleich', () => {
  const alt = engineOderSkip('ecd555f32c50bc042df33ec09e93dd9fbd5c3ae2');
  if (alt.skip) return alt;
  const roh0 = path.join(ordner, 'alt.jsonl'), roh1 = path.join(ordner, 'neu.jsonl');
  /* netzTopSchutz ist seit docs/netz-top-schutz-vorabfestlegung.md Nachtrag 4 standardmäßig 1; mit 0 (dem Verhalten von
     ecd555f) fällt er aus der Kennung, und der Vergleich prüft weiter nur musterAnkerPass 0 gegen den alten Stand. Der alte
     Stand kennt den Schalter nicht und bekommt ihn nicht mit; das Harness bräche sonst ab (docs/korrektur-werkzeuge.md §1). */
  const wieAlt = fest + ',netzTopSchutz=0';
  aufruf('ab-harness.js', ['--html', alt.datei, '--seed', '79', '--A', fest, '--B', fest, '--games', '1', '--maxmoves', '8', '--roh', roh0]);
  aufruf('ab-harness.js', ['--html', STANDARD_HTML, '--seed', '79', '--A', wieAlt, '--B', wieAlt, '--games', '1', '--maxmoves', '8', '--roh', roh1]);
  pruefe(fs.readFileSync(roh0).equals(fs.readFileSync(roh1)), 'Rohdumps einschließlich params_hash bytegleich');
});

test('Stufe 1: frühe Gegnerpässe und KI-Pass zählen, Wiederholung bleibt reproduzierbar', () => {
  Object.assign(E.PARAMS, basis);
  const zeilen = [];
  passStellungen(E, partie(['R5', 'pass', 'Q5', 'pass', 'pass']), s => zeilen.push(vergleiche(E, s, s.mc, true)));
  identisch(zeilen.map(z => [z.mc, z.archivZug]), [[2, vonGtp('Q5')], [4, -1]], 'auch der abschließende archivierte KI-Pass');
  pruefe(zeilen.every(z => z.D.musterwertung && z.A1.musterwertung && z.rangAlterBester > 0), 'Kandidatenvergleich ausgeführt');
  const s = zusammenfassen([{stellungen: [
    {archivZug: -1, rangAlterBester: 2, D: {entscheidung: -1, wurzel: [], musterwertung: true}, A1: {entscheidung: 1, wurzel: [1]}},
    {archivZug: 3, rangAlterBester: 1, D: {entscheidung: 2, wurzel: [2], musterwertung: true}, A1: {entscheidung: 3, wurzel: [3]}},
  ]}, {stellungen: []}], []);
  identisch([s.nenner, s.geaendertePartien, s.geaenderteEntscheidungen, s.passZuStein, s.andererStein, s.archivTreffer],
    [2, 1, 2, 1, 1, 1], 'zwei Änderungen in derselben Partie zählen einmal');
});

test('Stufe 1: CLI übernimmt beide Nenner und lehnt doppelte Partien und falsche Gefangene ab', () => {
  const stand = path.join(ordner, 'stand'), aus = path.join(ordner, 'aus');
  fs.mkdirSync(stand);
  for (const [g, {je}] of Object.entries(GEGNER)) for (let von = 1; von <= N; von += je) {
    const zeilen = Array.from({length: je}, (_, i) => {
      const nr = von + i, wirFarbe = nr % 2 ? 'W' : 'S';
      if (g === 'g' && nr === 391) return {nr, stufe: 1, ki: KI.D, abgebrochen: 'Testabbruch'};
      return {...partie(['D4'], wirFarbe), nr, ki: KI.D, seed: SEED * 100000 + nr, beginnt: 'S', stufe: 1,
        vorgabe: 0, komi: 7.5, ...(g === 'f' ? {gegner: {name: 'fuego', spiele: 100}} : {})};
    });
    fs.writeFileSync(path.join(stand, `${g}-D-${von}.jsonl`), zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
  }
  const cmd = ['auswertung/muster-anker-pass.js', stand, '--aus', aus];
  aufruf(cmd[0], cmd.slice(1));
  const e = JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json')));
  identisch([e.gueltig, e.gegner.g.summe.nenner, e.gegner.f.summe.nenner, e.schwelleErreicht], [true, 479, 480, false],
    'Nenner, Gültigkeit und Tor');
  const datei = path.join(stand, 'g-D-1.jsonl'), roh = fs.readFileSync(datei, 'utf8');
  fs.writeFileSync(datei, roh + roh.split('\n')[0] + '\n');
  let grund = '';
  try { lesePartien(stand, 'g'); } catch (e) { grund = e.message; }
  pruefe(/fehlen oder sind doppelt/.test(grund), 'Doppelung erkannt');
  fs.writeFileSync(datei, roh.replace('"wir":0', '"wir":1'));
  const fehler = spawnSync(process.execPath, [path.join(root, cmd[0]), ...cmd.slice(1)], {encoding: 'utf8'});
  pruefeGleich(fehler.status, 1, 'ungültiger Lauf Exit 1');
  pruefe(/KEIN URTEIL[\s\S]*Gefangene/.test(fehler.stdout), 'ungültiger Lauf mit Grund');
});

test('Stufe 1: Gegnerzug mit Stellungswiederholung wird wie im Duell übernommen, KI-Selbstmord nicht', () => {
  /* Die vier Partien aus Lauf 1 von Stufe 1 (KEIN URTEIL): Der Gegner stellt eine frühere Stellung wieder her. */
  const roh = path.join(ordner, 'lauf1');
  fs.mkdirSync(roh);
  const t = spawnSync('tar', ['-xzf', path.join(root, 'docs/daten/netz-zugkontext/lauf1/rohdaten.tar.gz'), '-C', roh]);
  pruefeGleich(t.status, 0, 'Rohdaten entpackt');
  for (const [g, von, nr] of [['f', 301, 301], ['f', 361, 407], ['f', 421, 425], ['g', 181, 186]]) {
    const p = fs.readFileSync(path.join(roh, 'stand', `${g}-D-${von}.jsonl`), 'utf8').trim().split('\n')
      .map(z => JSON.parse(z)).find(z => z.nr === nr);
    let fehler = null, stellungen = 0;
    try { passStellungen(E, p, () => { stellungen++; }); } catch (e) { fehler = e.message; }
    pruefeGleich(fehler, null, `${GEGNER[g].name}, Partie ${nr} lässt sich nachspielen (${stellungen} Passstellungen)`);
  }
  /* Die KI (Weiß) setzt in A1 zwischen A2 und B1 Selbstmord: weiterhin ein Fehler */
  let grund = '';
  try { passStellungen(E, partie(['A2', 'pass', 'B1', 'A1'], 'W'), () => {}); } catch (e) { grund = e.message; }
  pruefe(/Zug 3 der KI verletzt Selbstmord/.test(grund), `KI-Selbstmord abgelehnt: ${grund}`);
});

/* Workflow muster-anker-stufe1.yml: Teilläufe und Zusammenführung */
function teststand(name) {
  const stand = path.join(ordner, name);
  fs.mkdirSync(stand);
  for (const [g, {je}] of Object.entries(GEGNER)) for (let von = 1; von <= N; von += je) {
    const zeilen = Array.from({length: je}, (_, i) => {
      const nr = von + i, wirFarbe = nr % 2 ? 'W' : 'S';
      if (g === 'g' && nr === 391) return {nr, stufe: 1, ki: KI.D, abgebrochen: 'Testabbruch'};
      /* zwei Partien je Gegner mit Gegnerpässen (KI Schwarz: Passstellungen bei Zug 2 und 4), sonst ein Zug */
      const zuege = (nr === 2 || nr === 64) ? ['R5', 'pass', 'Q5', 'pass', 'pass'] : ['D4'];
      return {...partie(zuege, wirFarbe), nr, ki: KI.D, seed: SEED * 100000 + nr, beginnt: 'S', stufe: 1,
        vorgabe: 0, komi: 7.5, ...(g === 'f' ? {gegner: {name: 'fuego', spiele: 100}} : {})};
    });
    fs.writeFileSync(path.join(stand, `${g}-D-${von}.jsonl`), zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
  }
  return stand;
}
const COMMIT = 'c'.repeat(40);
const lauf = args => spawnSync(process.execPath, [path.join(root, 'auswertung/muster-anker-pass.js'), ...args], {encoding: 'utf8', timeout: 600000});

test('Stufe 1 aufgeteilt: 24 Teile zusammengeführt ergeben dasselbe wie ein Lauf', () => {
  const stand = teststand('stand-teile'), ganz = path.join(ordner, 'ganz'), teile = path.join(ordner, 'teile'), zus = path.join(ordner, 'zus');
  pruefeGleich(lauf([stand, '--aus', ganz]).status, 0, 'ein Lauf: Exit 0');
  for (const t of require('../auswertung/muster-anker-pass').TEILE) {
    const r = lauf([stand, '--teil', t, '--commit', COMMIT, '--aus', teile]);
    if (r.status !== 0) { pruefeGleich(r.status, 0, `Teil ${t}: ${r.stdout}${r.stderr}`); return; }
  }
  pruefeGleich(fs.readdirSync(teile).length, 24, '24 Teil-Dateien');
  const z = lauf(['--zusammen', teile, '--commit', COMMIT, '--aus', zus]);
  pruefeGleich(z.status, 0, 'Zusammenführung: Exit 0');
  const a = JSON.parse(fs.readFileSync(path.join(ganz, 'ergebnis.json'))), b = JSON.parse(fs.readFileSync(path.join(zus, 'ergebnis.json')));
  identisch(b.gegner, a.gegner, 'gleiche Summen und Stellungen je Gegner');
  identisch([b.gueltig, b.schwelleErreicht, b.commit], [true, a.schwelleErreicht, COMMIT], 'gültig, gleiches Tor, Commit');
  pruefeGleich(b.gegner.g.summe.stellungen, 4, 'vier Passstellungen gegen GNU Go (zwei Partien)');
  pruefe(/Commit `c{40}`/.test(fs.readFileSync(path.join(zus, 'bericht.md'), 'utf8')), 'Bericht nennt den Commit');

  /* KEIN URTEIL: fehlender Teil, anderer Commit, ungültiger Teil, andere Engine-Blöcke */
  const kaputt = (name, aendern, muster) => {
    const d = path.join(ordner, name); fs.cpSync(teile, d, {recursive: true}); aendern(d);
    const r = lauf(['--zusammen', d, '--commit', COMMIT, '--aus', path.join(ordner, name + '-aus')]);
    pruefe(r.status === 1 && /KEIN URTEIL/.test(r.stdout) && muster.test(r.stdout), `${name}: ${r.stdout.split('\n').slice(-3).join(' ')}`);
  };
  const setze = (d, t, f) => { const p = path.join(d, `teil-${t}.json`); const j = JSON.parse(fs.readFileSync(p)); f(j); fs.writeFileSync(p, JSON.stringify(j)); };
  kaputt('z-fehlt', d => fs.unlinkSync(path.join(d, 'teil-f-421.json')), /1 fehlen \(f-421\)/);
  kaputt('z-commit', d => setze(d, 'g-31', j => { j.commit = 'd'.repeat(40); }), /Teil g-31 trägt einen anderen Commit/);
  kaputt('z-ungueltig', d => setze(d, 'g-61', j => { j.gueltig = false; j.grund = 'Gefangene stimmen nicht'; delete j.ergebnis; }), /Teil g-61: Gefangene/);
  /* Gegenprobe Hazeberry: zweite Kopie von Partie 1 ersetzt Partie 2, Nenner bleibt 479 */
  kaputt('z-kopie', d => setze(d, 'g-1', j => { const i = j.ergebnis.partien.findIndex(p => p.nr === 2);
    j.ergebnis.partien[i] = JSON.parse(JSON.stringify(j.ergebnis.partien.find(p => p.nr === 1))); }),
    /Teil g-1: Partien 1 bis 30 fehlen oder sind doppelt/);
  kaputt('z-abbruch', d => setze(d, 'g-391', j => { const a = j.ergebnis.abbrueche.pop();
    j.ergebnis.partien.push({nr: a.nr, stellungen: []}); }), /Teil g-391: Abbrüche weichen vom Archiv ab/);
  kaputt('z-name', d => setze(d, 'f-61', j => { j.ergebnis.von = 121; }), /Teil f-61: Name und Inhalt/);
  kaputt('z-bloecke', d => setze(d, 'f-1', j => { j.bloecke['worker-ai'] = 'x'; }), /verschiedenen Engine-Blöcken/);

  /* Aufruffehler */
  pruefeGleich(lauf([stand, '--teil', 'g-2', '--commit', COMMIT, '--aus', teile]).status, 2, 'unbekannter Teil: Exit 2');
  pruefeGleich(lauf([stand, '--teil', 'g-1', '--aus', teile]).status, 2, 'Teil ohne Commit: Exit 2');
  pruefeGleich(lauf(['--zusammen', teile, '--commit', 'kurz', '--aus', zus]).status, 2, 'kurzer Commit: Exit 2');
});

test('Workflow muster-anker-stufe1.yml: alle Teile, Rohdaten über SHA-256, Commit des Laufs', () => {
  const w = fs.readFileSync(path.join(root, '.github/workflows/muster-anker-stufe1.yml'), 'utf8');
  const matrix = (/teil: \[([^\]]+)\]/.exec(w) || [])[1] || '';
  identisch(matrix.split(',').map(x => x.trim()).filter(Boolean), require('../auswertung/muster-anker-pass').TEILE, 'Matrix = alle 24 Teile');
  const roh = path.join(root, 'docs/daten/netz-zugkontext/lauf1/rohdaten.tar.gz');
  const sha = (/ROHDATEN_SHA256: ([0-9a-f]{64})/.exec(w) || [])[1];
  pruefeGleich(sha, crypto.createHash('sha256').update(fs.readFileSync(roh)).digest('hex'), 'SHA-256 der Rohdaten im Workflow stimmt');
  pruefe(/--teil "\$TEIL" --commit "\$GITHUB_SHA"/.test(w) && /--zusammen teile --commit "\$GITHUB_SHA"/.test(w), 'beide Schritte mit dem Commit des Laufs');
  pruefe(/\|\| status=\$\?/.test(w) && /workflow_dispatch:/.test(w) && !/ubuntu-latest/.test(w), 'Exit abgefangen, nur manuell, Runner gepinnt');
});

laufeTests('Musteranker nach Gegnerpass').then(ok => process.exit(ok ? 0 : 1));
