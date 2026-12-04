// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3-Wurzeldiagnose (docs/k3-wurzeldiagnose-vorabfestlegung.md §7). */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {spawnSync} = require('node:child_process');
const {test, laufeTests, braucht, engineOderSkip, MESSSTAND} = require('./rahmen');
const K = require('../auswertung/k3-zug100');
const AB = require('../auswertung/k3-a-gegen-b');
const W = require('../auswertung/k3-wurzeldiagnose');
const S = require('../auswertung/k3-wurzeldiagnose-sonde');
const ROOT = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-wurzel-test-'));
const alle = K.praefixe();
const AUSWAHL = require('../docs/daten/k3-wurzeldiagnose/auswahl.json');
/* Stand vor der Umsetzung von --k3-sonde (Merge von #430) */
const HARNESS_VORHER = '91bd91f0caa86d67fe9aeba160b7d6f8e095d4ed';
const HARNESS = path.join(ROOT, 'ab-harness.js');

function harness(datei, html, p, extra, a, b, seed, limit = 130) {
  const start = path.join(tmp, 'start.json'), ende = path.join(tmp, 'ende.json');
  fs.writeFileSync(start, JSON.stringify(p));
  fs.rmSync(ende, {force: true});
  const r = spawnSync(process.execPath, [datei, '--html', html, '--k3-praefix', start, '--games', '1',
    '--A', a, '--B', b, '--komi', '7.5', '--maxmoves', String(limit), '--seed', String(seed), '--json', ende, ...extra],
  {encoding: 'utf8', maxBuffer: 1 << 26});
  return {status: r.status, stderr: r.stderr, json: fs.existsSync(ende) ? fs.readFileSync(ende, 'utf8') : null};
}
const cfg = n => 'mctsFixedSims=' + n + ',resignEnabled=0';

test('Zustandsliste der Sonde ist vollständig: gleich den Top-Level-Bindungen der Engine von 98aa1ad', () => {
  const e = engineOderSkip(MESSSTAND.skalierung);
  if (e.skip) return e;
  const html = fs.readFileSync(e.datei, 'utf8');
  const namen = [];
  for (const id of ['shared-go-logic', 'worker-ai', 'policy-net'])
    namen.push(...S.topLevelNamen(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`).exec(html)[1]));
  assert.deepEqual(namen.filter(n => n.art === 'let').map(n => n.name), S.ZUSTAND.let);
  assert.deepEqual(namen.filter(n => n.art === 'const').map(n => n.name), S.ZUSTAND.const);
  assert.ok(S.ZUSTAND.let.includes('_mctsSavedRoot') && S.ZUSTAND.const.includes('_krisenDauer'));
});

test('topLevelNamen: mehrere Deklaratoren, Klammern, Strings, Kommentare, reguläre Ausdrücke, Innenleben', () => {
  const src = [
    'let a = 0, b = [1, 2], c = {x: 1, y: [3, 4]};',
    'const D = new Int32Array(3), E = (() => { let inner = 1; return inner; })();',
    'const F = "x, let g = 1", G = /a,b;/g, H = `t ${1, 2}`;   // let h = 1',
    '/* let k = 1; */',
    'function f() { let lokal = 2; return lokal; }',
    'var V = 1',
    'const MEHR = [',
    '  1, 2',
    '];'
  ].join('\n');
  assert.deepEqual(S.topLevelNamen(src), [
    {name: 'a', art: 'let'}, {name: 'b', art: 'let'}, {name: 'c', art: 'let'},
    {name: 'D', art: 'const'}, {name: 'E', art: 'const'},
    {name: 'F', art: 'const'}, {name: 'G', art: 'const'}, {name: 'H', art: 'const'},
    {name: 'V', art: 'let'}, {name: 'MEHR', art: 'const'}]);
});

test('Ohne --k3-sonde ist die Ausgabe Byte für Byte die des Harness vor der Änderung', () => {
  const r = spawnSync('git', ['show', HARNESS_VORHER + ':ab-harness.js'], {cwd: ROOT, maxBuffer: 64 << 20});
  if (!braucht('GIT_ENGINE', r.status === 0, 'Commit ' + HARNESS_VORHER.slice(0, 12) + ' fehlt (flacher Klon?)'))
    return {skip: 'Harness von ' + HARNESS_VORHER.slice(0, 12) + ' nicht verfügbar (Git-Objekt fehlt, flacher Klon)'};
  const alt = path.join(tmp, 'ab-harness-vorher.js');
  fs.writeFileSync(alt, r.stdout);
  const html = path.join(ROOT, 'index.html');
  for (const [extra, a, b] of [[[], cfg(8), cfg(8)], [['--k3-rollen'], cfg(10), cfg(5)]]) {
    const vorher = harness(alt, html, alle[2], extra, a, b, 4711, 104), jetzt = harness(HARNESS, html, alle[2], extra, a, b, 4711, 104);
    assert.equal(vorher.status, 0, vorher.stderr);
    assert.equal(jetzt.status, 0, jetzt.stderr);
    assert.equal(jetzt.json, vorher.json);
  }
});

test('--k3-sonde: Abweisungen (ohne Rollen, gleiche Budgets, andere Engine, Fälle ohne Seed und umgekehrt)', () => {
  const html = path.join(ROOT, 'index.html'), s = path.join(tmp, 's.json');
  const fehl = (extra, a, b, muster) => {
    const r = harness(HARNESS, html, alle[0], extra, a, b, 1, 104);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, muster);
  };
  fehl(['--k3-sonde', s], cfg(6), cfg(6), /braucht --k3-rollen/);
  fehl(['--k3-rollen', '--k3-sonde', s], cfg(6), cfg(6), /zwei verschiedenen Budgets/);
  fehl(['--k3-rollen', '--k3-sonde', s], cfg(12), cfg(6), /nur mit der Engine von 98aa1ad/);
  const e = engineOderSkip(MESSSTAND.skalierung);
  if (e.skip) return e;
  const fehl98 = (extra, muster) => {
    const r = harness(HARNESS, e.datei, alle[0], ['--k3-rollen', '--k3-sonde', s, ...extra], cfg(12), cfg(6), 1, 104);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, muster);
  };
  fehl98(['--k3-faelle', '101:0'], /braucht --k3-fall-seed0/);
  fehl98(['--k3-fall-seed0', '5'], /nur mit --k3-faelle/);
  fehl98(['--k3-faelle', '99:0', '--k3-fall-seed0', '5'], /Fall 99:0/);
  fehl98(['--k3-faelle', '101:0,101:1', '--k3-fall-seed0', '5'], /Zug doppelt/);
});

test('Echte Kurzläufe an 98aa1ad: Durchgang 1 und 2 lassen die Partie unverändert, Kontrolle gleich der echten Suche', () => {
  const e = engineOderSkip(MESSSTAND.skalierung);
  if (e.skip) return e;
  const p = alle[0], s1 = path.join(tmp, 's1.json'), s2 = path.join(tmp, 's2.json');
  const ohne = harness(HARNESS, e.datei, p, ['--k3-rollen'], cfg(12), cfg(6), 77);
  const mit = harness(HARNESS, e.datei, p, ['--k3-rollen', '--k3-sonde', s1], cfg(12), cfg(6), 77);
  assert.equal(ohne.status, 0, ohne.stderr);
  assert.equal(mit.status, 0, mit.stderr);
  assert.equal(mit.json, ohne.json, 'Durchgang 1 verändert die Partie');
  const d1 = JSON.parse(fs.readFileSync(s1, 'utf8')), r = JSON.parse(ohne.json);
  assert.equal(d1.durchgang, 1);
  assert.equal(d1.farbeHoch, 1);
  assert.equal(d1.zugliste.length, r.zuege - 100);
  assert.equal(d1.seed0, null);
  assert.equal(require('node:crypto').createHash('sha256').update(W.brettNach([...p.zuege, ...d1.zugliste])).digest('hex'),
    d1.endbrett, 'eigenes Nachspielen der Zugliste ergibt nicht das Endbrett der Engine');
  assert.deepEqual(d1.sonden.map(x => x.zug), d1.zugliste.map((_, k) => 101 + k).filter(z => z % 2 === 1));
  assert.ok(d1.sonden.every(x => x.x === d1.zugliste[x.zug - 101]));
  const abz = d1.sonden.filter(x => x.sonde !== x.x);
  assert.ok(abz.length >= 2, 'zu wenige Abzweigungen für den Test: ' + abz.length);
  const faelle = abz.slice(0, 2).map((x, k) => ({zug: x.zug, fall: k}));
  const zwei = harness(HARNESS, e.datei, p, ['--k3-rollen', '--k3-sonde', s2, '--k3-faelle',
    faelle.map(f => f.zug + ':' + f.fall).join(','), '--k3-fall-seed0', '29000000'], cfg(12), cfg(6), 77);
  assert.equal(zwei.status, 0, zwei.stderr);
  assert.equal(zwei.json, ohne.json, 'Durchgang 2 verändert die Partie');
  const d2 = JSON.parse(fs.readFileSync(s2, 'utf8'));
  assert.deepEqual(d2.zugliste, d1.zugliste);
  assert.equal(d2.endbrett, d1.endbrett);
  assert.equal(d2.faelle.length, 2);
  assert.equal(d2.seed0, 29000000);
  for (const f of d2.faelle) {
    assert.equal(f.x, d1.zugliste[f.zug - 101]);
    assert.equal(f.kontrolle.zug, f.echt.zug);
    assert.deepEqual(f.kontrolle.wurzel, f.echt.wurzel, 'Kontrollsuche weicht von der echten Suche ab');
    assert.equal(f.suchen.length, 16);
    assert.deepEqual(f.suchen.map(s => [s.r, s.sims]), Array.from({length: 16}, (_, k) => [k >> 1, k & 1 ? 6 : 12]));
    /* Die acht Zufallszustände sind verschieden: die Wurzeln unterscheiden sich */
    assert.ok(new Set(f.suchen.filter(s => s.sims === 12).map(s => JSON.stringify(s.wurzel))).size > 1);
  }
  /* Derselbe Fall noch einmal: dieselben Suchen (reproduzierbar) */
  const nochmal = path.join(tmp, 's3.json');
  harness(HARNESS, e.datei, p, ['--k3-rollen', '--k3-sonde', nochmal, '--k3-faelle',
    faelle.map(f => f.zug + ':' + f.fall).join(','), '--k3-fall-seed0', '29000000'], cfg(12), cfg(6), 77);
  assert.deepEqual(JSON.parse(fs.readFileSync(nochmal, 'utf8')).faelle, d2.faelle);
});

test('Auswahl (§2): aus den Rohdaten von Lauf 4 reproduzierbar, je Schicht 12 Stellungen, beide Fortsetzungen', () => {
  assert.equal(AUSWAHL.partien.length, 72);
  for (const s of W.SCHICHTEN) assert.equal(AUSWAHL.partien.filter(p => p.schicht === s).length, 24);
  for (const p of AUSWAHL.partien) {
    assert.equal(W.schicht(...AUSWAHL.partien.filter(q => q.stellung === p.stellung).sort((a, b) => a.t - b.t).map(q => q.lauf4.v)), p.schicht);
    assert.equal(p.folgeSeed, AB.seed(alle[p.stellung], p.t));
  }
  const r = spawnSync('git', ['show', W.QUELLE.commit + ':' + W.QUELLE.pfad], {cwd: ROOT, maxBuffer: 64 << 20});
  if (!braucht('GIT_ENGINE', r.status === 0, 'Rohdaten von Lauf 4 fehlen (Commit ' + W.QUELLE.commit.slice(0, 12) + ')'))
    return {skip: 'Rohdaten von Lauf 4 nicht verfügbar (Git-Objekt fehlt)'};
  const datei = path.join(tmp, 'lauf4.tgz');
  fs.writeFileSync(datei, r.stdout);
  assert.deepEqual(JSON.parse(JSON.stringify(W.auswahl(datei))), AUSWAHL);
});

test('Fälle (§3): Hash-Reihenfolge, höchstens vier, Fallnummer aus der Partie', () => {
  const e = AUSWAHL.partien[5];
  const sonden = Array.from({length: 20}, (_, k) => ({zug: 101 + 2 * k, x: k, sonde: k % 3 ? k : k + 100}));
  const {abzweigungen, faelle} = W.faelle(e, sonden);
  assert.deepEqual(abzweigungen, sonden.filter(s => s.sonde !== s.x).map(s => s.zug));
  assert.equal(faelle.length, 4);
  assert.deepEqual(faelle.map(f => f.fall), [20, 21, 22, 23]);
  assert.ok(faelle.every(f => abzweigungen.includes(f.zug)));
  assert.deepEqual(W.faelle(e, sonden.slice(0, 4)).faelle.map(f => f.zug).sort(), [101, 107]);
  assert.deepEqual(W.faelle(e, sonden).faelle, faelle);   /* deterministisch */
});

/* Ein Fall mit acht Suchen je Budget. hoch und niedrig: Liste der Züge je r; wurzel(sims, r) liefert die Wurzel. */
function fall(x, hoch, niedrig, wurzel = () => [], ausSuche = () => true) {
  const suchen = [];
  for (let r = 0; r < 8; r++) {
    suchen.push({r, sims: 5200, zug: hoch[r], ausSuche: ausSuche(r), wurzel: wurzel(5200, r)});
    suchen.push({r, sims: 2600, zug: niedrig[r], ausSuche: true, wurzel: wurzel(2600, r)});
  }
  return {x, suchen};
}
const fuego = (...d) => d.map((v, j) => ({seed: j, xWert: v, yWert: 0}));

test('Wahl von Y (§4): häufigster Zug außer X, Gleichstand über Besuche, dann Index, Pass zuletzt', () => {
  const f1 = fall(10, Array(8).fill(10), [11, 11, 11, 12, 12, 10, 13, 14]);
  assert.deepEqual(W.waehleY(f1.suchen, 10), {y: 11, gleichstand: false});
  const wurzel = (sims, r) => sims === 2600 ? [[12, 5, 0], [11, 3, 0]] : [];
  assert.deepEqual(W.waehleY(fall(10, Array(8).fill(10), [11, 11, 12, 12, 10, 10, 10, 10], wurzel).suchen, 10), {y: 12, gleichstand: true});
  assert.deepEqual(W.waehleY(fall(10, Array(8).fill(10), [13, 13, 12, 12, 10, 10, 10, 10]).suchen, 10), {y: 12, gleichstand: true});
  assert.deepEqual(W.waehleY(fall(10, Array(8).fill(10), [-1, -1, 12, 12, 10, 10, 10, 10]).suchen, 10), {y: 12, gleichstand: true});
  assert.deepEqual(W.waehleY(fall(10, Array(8).fill(10), Array(8).fill(10)).suchen, 10), {y: null, gleichstand: false});
});

test('Einstufung (§4): jede Kategorie, fehlendes Q, Stufe nach der Suche', () => {
  const wurzel = (qx, qy) => (sims) => sims === 5200 ? [[10, 100, 100 * qx], [11, 50, 50 * qy]] : [];
  const repro = (w, aus) => fall(10, [10, 10, 10, 10, 10, 10, 11, 11], [11, 11, 11, 11, 11, 11, 10, 10], w, aus);
  assert.equal(W.einstufen(fall(10, [10, 10, 10, 10, 10, 11, 11, 11], Array(8).fill(11)), null).kategorie, 'nicht reproduziert');
  assert.equal(W.einstufen(fall(10, Array(8).fill(10), [10, 10, 10, 11, 11, 11, 11, 11]), null).kategorie, 'nicht reproduziert');
  const nichtSchlechter = W.einstufen(repro(wurzel(0.6, 0.4)), fuego(-3, -3, -3, 5));
  assert.equal(nichtSchlechter.kategorie, 'budgetbedingt, nicht als schlechter geprüft');   /* Mittel 0,5 */
  assert.equal(W.einstufen(repro(wurzel(0.6, 0.4)), fuego(-2, -2, 1, 1)).kategorie, 'budgetbedingt, nicht als schlechter geprüft');   /* 2 von 4 */
  assert.equal(W.einstufen(repro(wurzel(0.6, 0.4)), fuego(-0.9, -0.9, -0.9, -0.9)).kategorie, 'budgetbedingt, nicht als schlechter geprüft');
  const bew = W.einstufen(repro(wurzel(0.6, 0.4)), fuego(-2, -2, -2, 1));
  assert.equal(bew.kategorie, 'möglicher Bewertungsfehler');
  assert.ok(bew.haupt && bew.y === 11 && Math.abs(bew.qX - 0.6) < 1e-12 && Math.abs(bew.fuegoMittel + 1.25) < 1e-12);
  assert.equal(W.einstufen(repro(wurzel(0.4, 0.4)), fuego(-2, -2, -2, -2)).kategorie, 'möglicher Auswahlfehler');
  assert.equal(W.einstufen(repro(wurzel(0.3, 0.4)), fuego(-2, -2, -2, -2)).kategorie, 'möglicher Auswahlfehler');
  const ohneY = (sims) => sims === 5200 ? [[10, 100, 60]] : [];
  assert.equal(W.einstufen(repro(ohneY), fuego(-2, -2, -2, -2)).kategorie, 'Ursache anhand von Q nicht einzuordnen');
  const nullBesuche = (sims) => sims === 5200 ? [[10, 100, 60], [11, 0, 0]] : [];
  assert.equal(W.einstufen(repro(nullBesuche), fuego(-2, -2, -2, -2)).kategorie, 'Ursache anhand von Q nicht einzuordnen');
  /* X stammt in 5 der 8 Suchen mit 5200 aus einer späteren Stufe: nicht einzuordnen; in 4: nach Q */
  assert.equal(W.einstufen(repro(wurzel(0.6, 0.4), r => r >= 5), fuego(-2, -2, -2, -2)).kategorie, 'Ursache anhand von Q nicht einzuordnen');
  assert.equal(W.einstufen(repro(wurzel(0.6, 0.4), r => r >= 4), fuego(-2, -2, -2, -2)).kategorie, 'möglicher Bewertungsfehler');
  /* Pass als X stammt nie aus der Suche */
  const pass = fall(-1, [-1, -1, -1, -1, -1, -1, 11, 11], Array(8).fill(11), (sims) => sims === 5200 ? [[11, 10, 5]] : []);
  assert.equal(W.einstufen(pass, fuego(-2, -2, -2, -2)).kategorie, 'Ursache anhand von Q nicht einzuordnen');
  /* Gepooltes Q */
  assert.equal(W.qGepoolt(repro((sims, r) => sims === 5200 ? [[10, r + 1, r + 1]] : []).suchen, 10), 1);
  assert.equal(W.qGepoolt(repro(() => []).suchen, 10), null);
});

test('Lesart (§5): Hinweis, kein Hinweis, gemischtes Muster, nicht bestimmbar', () => {
  assert.equal(W.lesart({D: 0.3, G: 0.1, S: 0.2}).art, 'Hinweis');
  assert.equal(W.lesart({D: 0.2, G: 0.2, S: 0.1}).art, 'kein Hinweis');
  assert.equal(W.lesart({D: 0.2, G: 0.3, S: 0.5}).art, 'kein Hinweis');
  assert.equal(W.lesart({D: 0.2, G: 0.1, S: 0.25}).art, 'gemischtes Muster');   /* Beispiel aus der Vorabfestlegung */
  assert.equal(W.lesart({D: 0.2, G: 0.1, S: 0.2}).art, 'gemischtes Muster');
  assert.match(W.lesart({D: 0.2, G: null, S: 0.1}).satz, /nicht bestimmbar: keine Fälle in Schicht G/);
});

test('Brett und Fuego: Schlagen, Pass, Befehlsfolge, Antworten einer Attrappe', () => {
  const b = Buffer.alloc(361);
  W.setze(b, 1, 1); W.setze(b, 0, 2); W.setze(b, 19, 1);   /* Weiß auf A19 geschlagen */
  assert.equal(b[0], 0);
  assert.throws(() => W.setze(b, 1, 2), /besetztes/);
  W.setze(b, -1, 2);
  const p = alle[0], zugliste = [60, 61, 62];
  assert.deepEqual(W.zuegeBis(p, zugliste, 103, 99), [...p.zuege, 60, 61, 99]);
  assert.throws(() => W.zuegeBis(p, zugliste, 105, 1), /außerhalb/);
  const bef = W.fuegoBefehle([0, -1, 360], 7);
  assert.deepEqual(bef.slice(0, 6), ['boardsize 19', 'clear_board', 'go_rules chinese', 'komi 7.5', 'deterministic_mode', 'set_random_seed 7']);
  assert.deepEqual(bef.slice(6, 9), ['play B A19', 'play W pass', 'play B T1']);
  assert.deepEqual(bef.slice(-5), ['list_stones black', 'list_stones white', 'final_score', 'uct_stat_territory', 'quit']);
  /* Attrappe im GTP-Format von Fuego: nummerierte Antworten, Steinlisten, Gebietsraster */
  const attrappe = path.join(tmp, 'fuego-attrappe.js');
  fs.writeFileSync(attrappe, [
    "const S='ABCDEFGHJKLMNOPQRST', b=new Uint8Array(361), raus=[];",
    "const W=require(" + JSON.stringify(path.join(ROOT, 'auswertung/k3-wurzeldiagnose.js')) + ");",
    "const zeilen=require('fs').readFileSync(0,'utf8').trim().split('\\n');",
    "for (const z of zeilen) { const [id, cmd, ...a] = z.split(' '); let r = '';",
    "  if (cmd === 'play' && a[1] !== 'pass') { const i=(19-Number(a[1].slice(1)))*19+S.indexOf(a[1][0]); W.setze(b, i, a[0]==='B'?1:2); }",
    "  if (cmd === 'list_stones') r = ' ' + [...b.keys()].filter(i => b[i] === (a[0]==='black'?1:2)).map(i => S[i%19]+(19-Math.floor(i/19))).join(' ');",
    "  if (cmd === 'final_score') { raus.push('?' + id + ' cannot score'); continue; }",
    "  if (cmd === 'uct_stat_territory') r = '\\n' + Array.from({length: 19}, (_, y) => Array.from({length: 19}, (_, x) => b[y*19+x]===1?'1':b[y*19+x]===2?'-1':'0.5').join(' ')).join('\\n');",
    "  raus.push('=' + id + r); }",
    "process.stdout.write(raus.join('\\n\\n') + '\\n\\n');"].join('\n'));
  fs.chmodSync(attrappe, 0o755);
  const starter = path.join(tmp, 'fuego-attrappe.sh');
  fs.writeFileSync(starter, '#!/bin/sh\nexec ' + JSON.stringify(process.execPath) + ' ' + JSON.stringify(attrappe) + '\n');
  fs.chmodSync(starter, 0o755);
  const frei = [...W.brettNach(alle[0].zuege).keys()].find(i => W.brettNach(alle[0].zuege)[i] === 0);
  const zuege = [...alle[0].zuege, frei];
  const brett = W.brettNach(zuege);
  let soll = -7.5;
  for (let i = 0; i < 361; i++) soll += brett[i] === 1 ? 1 : brett[i] === 2 ? -1 : 0.5;
  assert.ok(Math.abs(W.fuegoWert(starter, zuege, 3) - soll) < 1e-9);
});

/* Gültige Attrappe einer Partie zur Auswahl e: Durchgang 1 und 2 stimmig, spielbare Züge ab dem Präfix (je das erste
   freie Feld), Alternativzug Y ist das nächste freie Feld, Fuego je Fall */
const _attrappen = new Map();
function attrappe(e, commit) {
  if (_attrappen.has(e.partie)) return Object.assign(JSON.parse(_attrappen.get(e.partie)), {commit});
  const p = alle[e.stellung], zuege = e.lauf4.zuege, farbe = e.hochSchwarz ? 1 : 2;
  const b = W.brettNach(p.zuege), zugliste = [], alt = [];
  for (let k = 0; k < zuege - 100; k++) {
    const frei = [...b.keys()].filter(i => b[i] === 0);
    zugliste.push(frei[0]); alt.push(frei[1]);
    W.setze(b, frei[0], (100 + k) % 2 + 1);
  }
  const endbrett = require('node:crypto').createHash('sha256').update(b).digest('hex');
  const ergebnis = {seed: p.seed, nr: p.nr, armSchwarz: p.armSchwarz, brett: p.brett, folgeSeed: e.folgeSeed,
    simsSchwarz: e.hochSchwarz ? 5200 : 2600, simsWeiss: e.hochSchwarz ? 2600 : 5200, komi: 7.5,
    schwarz: e.lauf4.schwarz, weiss: e.lauf4.weiss, zuege, zuglimit: 600};
  const kopf = {seed: p.seed, nr: p.nr, brett: p.brett, folgeSeed: e.folgeSeed, hoch: 5200, niedrig: 2600, farbeHoch: farbe,
    schwarz: e.lauf4.schwarz, weiss: e.lauf4.weiss, zuege, zugliste, endbrett, ergebnis};
  const sonden = [];
  for (let z = 101; z <= zuege; z++) if ((z % 2 === 1 ? 1 : 2) === farbe) {
    const x = zugliste[z - 101];
    sonden.push({zug: z, x, sonde: sonden.length % 5 === 0 ? alt[z - 101] : x, sondeAusSuche: true});
  }
  const {faelle} = W.faelle(e, sonden);
  const d2faelle = faelle.map(f => {
    const x = zugliste[f.zug - 101], y = alt[f.zug - 101], suchen = [];
    for (let r = 0; r < 8; r++) for (const sims of [5200, 2600])
      suchen.push({r, sims, zug: sims === 5200 ? x : y, ausSuche: true, wurzel: sims === 5200 ? [[x, 10, 6], [y, 5, 1]] : [[y, 4, 2]]});
    const echt = {zug: x, ausSuche: true, wurzel: [[x, 3, 1], [y, 2, 0]]};
    return {zug: f.zug, fall: f.fall, kontrolle: JSON.parse(JSON.stringify(echt)), suchen, x, echt};
  });
  const fuegoWerte = d2faelle.map(f => ({fall: f.fall, zug: f.zug, x: f.x, y: alt[f.zug - 101],
    werte: Array.from({length: 4}, (_, j) => ({seed: W.FEST.fuegoSeed0 + f.fall * 4 + j, xWert: -2, yWert: 0}))}));
  const d = {partie: e.partie, stellung: e.stellung, t: e.t, schicht: e.schicht, engine: K.ENGINE, fuego: W.FUEGO_SHA, commit,
    dauerMs: 60000, d1: Object.assign({durchgang: 1, seed0: null, sonden}, kopf),
    d2: Object.assign({durchgang: 2, seed0: W.FEST.fallSeed0, faelle: d2faelle}, kopf), fuegoWerte};
  _attrappen.set(e.partie, JSON.stringify(d));
  return JSON.parse(_attrappen.get(e.partie));
}
function schreibeAlle(ordner, aendern = () => {}) {
  fs.rmSync(ordner, {recursive: true, force: true});
  fs.mkdirSync(ordner, {recursive: true});
  for (const e of AUSWAHL.partien) {
    const d = attrappe(e, 'c0ffee');
    aendern(d, e);
    if (d !== null && !d.weg) fs.writeFileSync(path.join(ordner, 'partie-' + e.partie + '.json'), JSON.stringify(d));
  }
}

test('Bericht an Attrappen: gültig, Hauptgröße je Schicht, Lesart, Markdown', () => {
  const ordner = path.join(tmp, 'gut');
  schreibeAlle(ordner);
  const erg = W.bericht(ordner, {commit: 'c0ffee'});
  assert.ok(erg.gueltig, erg.gruende.join('\n'));
  for (const s of W.SCHICHTEN) {
    assert.equal(erg.schichten[s].partien, 24);
    assert.ok(erg.schichten[s].faelle > 0);
    assert.equal(erg.schichten[s].haupt, erg.schichten[s].faelle);   /* jede Attrappe: reproduziert, Fuego −2, Q(X) 0,6 > Q(Y) 0,2 */
    assert.equal(erg.schichten[s].kategorien['möglicher Bewertungsfehler'], erg.schichten[s].faelle);
    assert.ok(erg.faelle.every(f => f.y >= 0 && f.y < 361));
  }
  assert.equal(erg.lesart.art, 'kein Hinweis');
  const md = W.berichtMd(erg);
  assert.match(md, /## Lesart \(vorab festgelegt\)/);
  assert.match(md, /Hauptgröße/);
});

test('Jede Ungültigkeitsregel (§6) führt zu KEIN URTEIL', () => {
  const ordner = path.join(tmp, 'schlecht');
  const fall = (aendern, muster, opt = {commit: 'c0ffee'}) => {
    schreibeAlle(ordner, (d, e) => { if (e.partie === 7) aendern(d); });
    const erg = W.bericht(ordner, opt);
    assert.equal(erg.gueltig, false, String(muster));
    assert.ok(erg.gruende.some(g => muster.test(g)), erg.gruende.join('\n'));
    assert.match(W.berichtMd(erg), /KEIN URTEIL/);
  };
  fall(d => { d.weg = true; }, /Partie 7 fehlt/);
  fall(d => { d.t = 1 - d.t; }, /Zuordnung/);
  fall(d => { d.engine = 'x'; }, /falsche Engine/);
  fall(d => { d.fuego = 'x'; }, /falsche Fuego/);
  fall(d => { d.commit = 'anders'; }, /Commit anders statt c0ffee/);
  fall(d => { d.d1.schwarz += 1; d.d1.ergebnis.schwarz += 1; d.d1.weiss -= 1; d.d1.ergebnis.weiss -= 1; }, /Pflichtprobe d1/);
  fall(d => { d.d2.ergebnis.zuege -= 1; }, /Pflichtprobe d2|Endstand/);
  fall(d => { d.d2.zugliste[3] = (d.d2.zugliste[3] + 1) % 361; }, /Durchgang 2 weicht/);
  fall(d => { d.d2.zugliste[3] = 999; }, /d2: Zugliste/);
  fall(d => { d.d2.endbrett = 'cd'.repeat(32); }, /Durchgang 2 weicht/);
  fall(d => { d.d1.sonden.pop(); }, /Sonden unvollständig/);
  fall(d => { d.d2.faelle.pop(); }, /Fälle stimmen nicht/);
  fall(d => { d.d2.faelle[0].kontrolle.wurzel[1][1] = 7; }, /Kontrollsuche weicht/);
  fall(d => { d.d2.faelle[0].kontrolle.zug = -1; }, /Kontrollsuche weicht/);
  fall(d => { d.d2.faelle[0].suchen.pop(); }, /Suchen unvollständig/);
  fall(d => { d.d2.faelle[0].suchen[1].sims = 5200; }, /Suchen unvollständig/);
  fall(d => { d.fuegoWerte[0].werte.pop(); }, /Fuego unvollständig/);
  fall(d => { d.fuegoWerte[0].werte[0].xWert = null; }, /Fuego unvollständig/);
  fall(d => { d.fuegoWerte[0].y = 5; }, /Fuego unvollständig/);
  fall(d => { d.fuegoWerte.push({fall: 9999, werte: []}); }, /Fuego-Wert ohne Fall/);
  /* Unmögliche Züge: außerhalb von 0…360 und −1, oder auf einem besetzten Feld */
  const plus1000 = d => {
    for (const f of d.d2.faelle) for (const s of f.suchen) if (s.sims === 2600) { s.zug = f.x + 1000; s.wurzel = [[f.x + 1000, 4, 2]]; }
    for (const v of d.fuegoWerte) v.y = v.x + 1000;
  };
  fall(plus1000, /nicht spielbar/);
  fall(d => { d.d2.faelle[0].suchen[1].zug = 361; }, /nicht spielbar/);
  fall(d => { d.d2.faelle[0].suchen[1].zug = d.d1.zugliste[0]; }, /nicht spielbar/);   /* besetzt */
  fall(d => { d.d2.faelle[0].suchen[0].wurzel[1][0] = -2; }, /nicht spielbar/);
  fall(d => { d.d2.faelle[0].suchen[0].wurzel[1][1] = 1.5; }, /nicht spielbar/);
  fall(d => { d.d2.faelle[0].echt.wurzel[0][2] = null; d.d2.faelle[0].kontrolle.wurzel[0][2] = null; }, /nicht spielbar/);
  fall(d => { d.d1.sonden[0].sonde = 400; }, /außerhalb des Bretts/);
  fall(d => { d.d1.zugliste[5] = 361; d.d2.zugliste[5] = 361; }, /Zugliste/);
  fall(d => { d.d1.zugliste[5] = d.d1.zugliste[4]; d.d2.zugliste[5] = d.d2.zugliste[4]; }, /nicht spielbar oder Endbrett/);
  fall(d => { d.d1.endbrett = d.d2.endbrett = 'ab'.repeat(32); }, /Endbrett weicht ab/);
  /* Startwert der acht Zufallszustände */
  fall(d => { delete d.d2.seed0; }, /seed0 undefined statt 29000000/);
  fall(d => { d.d2.seed0 = 29000001; }, /seed0 29000001 statt 29000000/);
  fall(d => { d.d1.seed0 = 29000000; }, /d1: Durchgang oder seed0/);
  fall(d => { d.d2.durchgang = 1; }, /d2: seed0|Durchgang/);
  schreibeAlle(ordner);
  fs.writeFileSync(path.join(ordner, 'doppelt.txt'), 'k3-wurzeldiagnose-partie-3\n');
  assert.ok(W.bericht(ordner, {commit: 'c0ffee'}).gruende.some(g => /partie-3 doppelt/.test(g)));
});

test('Gegenrichtung (Nachtrag): spiegelbildliche Schwelle und die Zahlen von Lauf 2', () => {
  const G = require('../auswertung/k3-wurzeldiagnose-gegenrichtung');
  const w = (...d) => d.map(v => ({xWert: v, yWert: 0}));
  assert.equal(G.richtung(w(2, 2, 2, -1)), 'besser');
  assert.equal(G.richtung(w(2, 2, -1, -1)), 'keine');      /* Mittel 0,5 */
  assert.equal(G.richtung(w(5, 5, -1, -1)), 'keine');      /* nur 2 von 4 positiv */
  assert.equal(G.richtung(w(1, 1, 1, 1)), 'keine');        /* Mittel genau 1,0 */
  assert.equal(G.richtung(w(-2, -2, -2, 1)), 'schlechter');
  assert.equal(G.richtung(w(-1, -1, -1, -1)), 'keine');    /* Mittel genau −1,0 */
  const erg = G.ausRohdaten(path.join(ROOT, 'docs/daten/k3-wurzeldiagnose/lauf2/rohdaten.tar.gz'));
  const kurz = s => [erg[s].nenner, erg[s].besser, erg[s].schlechter, erg[s].keine, erg[s].unvollstaendig];
  assert.deepEqual(kurz('D'), [20, 6, 4, 10, 0]);
  assert.deepEqual(kurz('G'), [28, 18, 5, 5, 0]);
  assert.deepEqual(kurz('S'), [24, 13, 8, 3, 0]);
  /* „schlechter“ ist die Hauptgröße des Berichts von Lauf 2 */
  const bericht = require('../docs/daten/k3-wurzeldiagnose/lauf2/ergebnis.json');
  for (const s of W.SCHICHTEN) {
    assert.equal(erg[s].schlechter, bericht.schichten[s].haupt);
    assert.equal(erg[s].reproduziert, bericht.schichten[s].reproduziert);
  }
  assert.match(G.tabelle(erg), /\| D \(Doppelniederlagen\) \| 20 \| 6 = 30,0 % \[11,9; 54,3\]/);
  /* „keine“ aufgeteilt: in allen Schichten liegt das Mittel innerhalb ±1 */
  for (const s of W.SCHICHTEN) {
    assert.equal(erg[s].keineFaelle.length, erg[s].keine);
    assert.ok(erg[s].keineFaelle.every(k => k.art === 'Mittel innerhalb ±1' && k.differenzen.length === 4));
  }
  assert.match(G.keineTabelle(erg), /\| D \| 7 \| 284 \| \+0,11 −0,36 −0,21 \+0,07 \| −0,10 \| 2 \| 2 \| Mittel innerhalb ±1 \|/);
});

test('Workflow: Matrix über 72 Partien, Bindungen, Bericht an einen Lauf und seinen Commit', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/k3-wurzeldiagnose.yml'), 'utf8');
  const matrix = /partie: \[([\s\S]*?)\]/.exec(yml)[1].split(',').map(s => Number(s.trim()));
  assert.deepEqual(matrix, Array.from({length: W.PARTIEN}, (_, k) => k));
  assert.match(yml, /ENGINE_COMMIT: 98aa1ad586c9de23f64ca76c26af1d7b199b7b3a/);
  assert.match(yml, new RegExp('FUEGO_SHA: ' + W.FUEGO_SHA));
  assert.match(yml, /runs-on: ubuntu-24\.04/);
  assert.match(yml, /node auswertung\/k3-wurzeldiagnose\.js lauf daten "\$PARTIE"/);
  assert.match(yml, /\[ "\$sha" = "\$GITHUB_SHA" \]/);
  assert.match(yml, /\[ "\$status" = "completed" \]/);
  assert.match(yml, /actions\/runs\/\$LAUF\/artifacts/);
  assert.match(yml, /--commit "\$GITHUB_SHA"/);
  assert.match(yml, /ergebnisse\/k3-wurzeldiagnose-lauf\$\{LAUF\}/);
  assert.doesNotMatch(yml, /k3-diagnose[^-]/, 'Namen der Aufbauprüfung');
  assert.doesNotMatch(yml, /actions\/workflows\/[^ ]*\/runs/, 'keine Liste aller Läufe des Workflows');
});

laufeTests('K3 – Wurzeldiagnose').then(ok => {
  fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1);
});
