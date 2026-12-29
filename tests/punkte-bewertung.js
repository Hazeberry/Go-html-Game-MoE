// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche ab Zug 200 (docs/punkte-bewertung-vorabfestlegung.md §2 und §7): der Schalter punkteBewertungAb im heutigen Spiel.

     Engine:    aus bitgleich mit a5d1cb05 (je Stand ein eigener Prozess), schlanke Zählung = Zählvorschau, Farbtausch, Umschalten mit leerem Baum.
     Harness:   Rohdump und Kennung ohne den Schalter unverändert.
   Das Messwerkzeug prüft tests/punkte-bewertung-messung.js, an der Engine des Messstands und deshalb in einem eigenen Prozess.

   Aufruf:  node tests/punkte-bewertung.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), {spawnSync, spawn} = require('child_process');
const {ladeKI, test, pruefe, pruefeGleich, laufeTests, engineOderSkip} = require('./rahmen');
const M = require('../auswertung/bewertung-messlatte/material.js'), {mulberry32} = require('../auswertung/endspiel/passregel-lib.js');

const WURZEL = path.join(__dirname, '..'), VORHER = 'a5d1cb055ba1132ae93470c41b67453cbb42932b', N = 361;
const ARCHIV = zlib.gunzipSync(fs.readFileSync(path.join(WURZEL, 'docs/daten/eigene-freiheiten/messung-lauf1/partien.jsonl.gz'))).toString('utf8').split('\n').slice(0, 40).map(z => JSON.parse(z));
const zuegeVon = p => p.zuege.map(M.vonGtp);
/* Die KI als Spieler auf einem Brett, das sie selbst weiterführt */
function sitz(E, brett, gefangen, werte) {
  E.neueSuchpartie(); Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {adaptiveBudgetEnabled: 0, resignEnabled: 0}, werte);
  const b = Uint8Array.from(brett), h = new E.Stellungsgeschichte(), c = {...gefangen}; h.add(E.computeZobrist(b), b);
  let ko = null, letzter = null, zwei = [-1, -1];
  const setze = (i, f) => { if (i >= 0) { b[i] = f; const n = E.removeDeadGroups(b, 3 - f, i); c[f] += n; ko = E.koNachZug(b, i, n); h.add(E.computeZobrist(b), b); letzter = i; } else ko = null; zwei = [zwei[1], i]; };
  const suche = (f, mc) => { const r = E.getAIMove(b.slice(), f, h, {...c}, mc, 'hard', 1, ko, letzter, {zugKontext: {gegnerzug: zwei[1], eigenerVorzug: zwei[0]}, gegnerPasste: false}); return {i: r.type === 'stone' ? r.y * 19 + r.x : -1, info: r.info || r.type}; };
  return {b, setze, suche};
}
/* Drei Strecken Selbstspiel: Anfang, Mitte, Ende; dazu eine Suche mit übernommenem Baum. Ausgabe: jeder Zug mit seinem Text. */
function strecken(E) {
  const aus = [];
  for (const [nr, ab] of [[0, 0], [1, 110], [2, 205], [3, 290]]) {
    const z = zuegeVon(ARCHIV[nr]), s = M.nachspielen(z.slice(0, ab)), sp = sitz(E, s.brett, s.gefangen, {mctsFixedSims: 12});
    Math.random = mulberry32(100 + nr);
    for (let mc = ab; mc < ab + 24; mc++) { const r = sp.suche(1 + mc % 2, mc); sp.setze(r.i, 1 + mc % 2); aus.push([r.i, r.info]); }
  }
  for (const nr of [4, 5]) { const {r1, r2} = zweiZuege(E, nr, 198, {mctsFixedSims: 40}); aus.push(r1.i, r1.info, r2.i, r2.info); }
  return aus;
}
/* Zug der KI, die von ihr am meisten erwartete Antwort und noch ein Zug: So wird der Baum weitergeführt */
function zweiZuege(E, nr, mc, werte) {
  const s = M.nachspielen(zuegeVon(ARCHIV[nr]).slice(0, mc)), f = 1 + mc % 2, sp = sitz(E, s.brett, s.gefangen, werte), wert = Math.random;
  Math.random = mulberry32(7); E.leseWurzelWaechter(true);
  const r1 = sp.suche(f, mc), p1 = merke(E); sp.setze(r1.i, f);
  const kinder = E.leseSuchbaum().node.kids; sp.setze(kinder.slice().sort((x, y) => y.N - x.N)[0].idx, 3 - f);
  const r2 = sp.suche(f, mc + 2), p2 = merke(E); Math.random = wert;
  return {r1, r2, p1, p2, wieder: E.leseWurzelWaechter(true).wieder};
}
const merke = E => { let punkte = null; try { punkte = E.lesePunkteSims(); } catch (e) { /* vor dem Schalter gibt es den Zähler nicht */ } return punkte; };
const hash = x => crypto.createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x)).digest('hex');

if (process.argv[2] === '--strecken') { console.log(JSON.stringify(strecken(ladeKI({htmlPfad: process.argv[3], mitNetz: false})))); process.exit(0); }

const HTML = process.argv[2] || path.join(WURZEL, 'index.html'), E = ladeKI({htmlPfad: HTML, mitNetz: false});
const ordner = []; process.on('exit', () => { for (const d of ordner) fs.rmSync(d, {recursive: true, force: true}); });
const neuerOrdner = name => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `punkte-bewertung-${name}-`)); ordner.push(d); return d; };

/* ── Engine ─────────────────────────────────────────────────────────────── */
test('aus: Zug für Zug bitgleich mit a5d1cb05, vom ersten Zug bis ins Endspiel (je Stand ein eigener Prozess)', async () => {
  const e = engineOderSkip(VORHER);
  if (e.skip) return {skip: e.skip};
  const [alt, neu] = await Promise.all([e.datei, HTML].map(html => new Promise((ok, fehler) => {
    const k = spawn(process.execPath, [__filename, '--strecken', html]); let aus = '', err = '';
    k.stdout.on('data', d => { aus += d; }); k.stderr.on('data', d => { err += d; }); k.on('close', c => c === 0 ? ok(JSON.parse(aus)) : fehler(new Error(err.slice(0, 400))));
  })));
  pruefeGleich(alt.length, 4 * 24 + 8, 'verglichene Einträge');
  pruefeGleich(JSON.stringify(neu), JSON.stringify(alt), 'Züge und Texte samt Q');
});

function zufallsbretter(n) {
  const r = mulberry32(5), aus = [];
  for (let k = 0; k < n; k++) {
    const b = new Uint8Array(N), d = 0.2 + 0.75 * r();
    for (let i = 0; i < N; i++) if (r() < d) b[i] = r() < 0.5 ? 1 : 2;
    for (let i = 0; i < N; i++) if (b[i] && !E.floodFill(b, i).liberties.length) b[i] = 0;
    aus.push(b);
  }
  return aus;
}
const BRETTER = [new Uint8Array(N), ...zufallsbretter(150), ...ARCHIV.flatMap(p => { const z = zuegeVon(p), wann = [60, 200, 260, z.length]; return wann.map(n => M.nachspielen(z.slice(0, n)).brett); })];
test('Schlanke Zählung: an allen Stellungen genau der Stand der Zählvorschau, mit getauschten Farben genau das Negative', () => {
  let anders = 0, tausch = 0, seite = 0, werte = new Set();
  for (const b of BRETTER) {
    const s = E.punkteStand(b), g = Uint8Array.from(b, c => c ? 3 - c : 0), vorher = hash(M.brettText(b));
    if (s !== E.zaehlVorschau(b, 0).mitSchaetzung.stand) anders++;
    if (E.punkteStand(g) !== -s) tausch++;
    if (E.punkteBewertung(b, 1) !== s || E.punkteBewertung(b, 2) !== -s || hash(M.brettText(b)) !== vorher) seite++;
    werte.add(s);
  }
  pruefeGleich([BRETTER.length, anders, tausch, seite].join(), '311,0,0,0', 'Bretter, Abweichung von der Vorschau, vom Negativen, von der Sicht der Seite');
  pruefe(werte.size > 100, `${werte.size} verschiedene Stände`);
  const leer = new Uint8Array(N), ein = Uint8Array.from(leer); ein[180] = 1;
  pruefeGleich([E.punkteStand(leer), E.punkteStand(ein)].join(), '0,361', 'leeres Brett und ein Stein');
});

test('Umschalten: nach 199 gespielten Zügen gilt der heutige Bewerter, nach 200 zählt jede Simulation Punkte, mit leerem Baum', () => {
  pruefeGleich([E.PARAMS_DEFAULT.punkteBewertungAb, E.PUNKTE_TEILER].join(), `0,${JSON.parse(fs.readFileSync(path.join(WURZEL, 'docs/daten/bewertung-messlatte/festlegung.json'), 'utf8')).teiler.zaehl}`, 'Standard und Teiler der Messlatte');
  const los = (mc, ab, nr = 0, werte = {}) => { const {r1, r2, p1, p2, wieder} = zweiZuege(E, nr, mc, {mctsFixedSims: 40, punkteBewertungAb: ab, ...werte}); return {kurz: [p1, r1.info.includes('(Punkte)'), p2, r2.info.includes('(Punkte)'), wieder].join(), r1, r2}; };
  pruefeGleich(los(198, 0).kurz, '0,false,0,false,1', 'aus: Baum übernommen');
  pruefeGleich(los(198, 200).kurz, '0,false,40,true,0', 'Schwarz: Umschalten zwischen 198 und 200, Baum nicht übernommen');
  pruefeGleich(los(199, 200).kurz, '0,false,40,true,0', 'Weiß: 199 heute, 201 neu');
  pruefeGleich(los(200, 200).kurz, '40,true,40,true,1', 'danach wird der Baum weitergeführt');
  pruefeGleich(JSON.stringify(los(198, 200).r1), JSON.stringify(los(198, 0).r1), 'vor dem Umschalten derselbe Zug mit demselben Q');
});

test('Wert im Baum: an beiden Bewertungsstellen genau tanh(Stand / Teiler) aus Sicht der KI, für beide Farben', () => {
  /* Ohne Rolloutzüge und mit Baumtiefe 1 ist jede bewertete Stellung die nach dem Zug des Kindes: beim ersten Besuch am Ende des (leeren) Rollouts,
     bei jedem weiteren an der zweiten Stelle ohne Rollout. */
  const vorzeichen = new Set(), wert = Math.random; let geprueft = 0;
  for (let nr = 0; nr < 8; nr++) for (const mc of [220, 221]) {
    const s = M.nachspielen(zuegeVon(ARCHIV[nr]).slice(0, mc)), f = 1 + mc % 2, sp = sitz(E, s.brett, s.gefangen, {mctsFixedSims: 40, punkteBewertungAb: 200, mctsRolloutDepth: 0, mctsMaxDepth: 1});
    Math.random = mulberry32(3); sp.suche(f, mc); Math.random = wert;
    pruefeGleich(E.lesePunkteSims(), 40, 'jede Simulation zählt Punkte');
    const {node, board} = E.leseSuchbaum(), stand = E.zaehlVorschau(board, 0).mitSchaetzung.stand * (f === 1 ? 1 : -1);
    pruefe(node.N >= 2 && Math.abs(node.W - node.N * Math.tanh(stand / 21.1485)) < 1e-9, `Partie ${nr}, Zug ${mc}: ${node.N} Besuche, Summe ${node.W}, Stand ${stand}`);
    geprueft++; vorzeichen.add(`${f}${Math.sign(stand)}`);
  }
  pruefeGleich([geprueft, [...vorzeichen].sort().join(' ')].join(), '16,1-1 11 2-1 21', 'beide Farben, vorn und hinten');
});

/* ── Harness ────────────────────────────────────────────────────────────── */
test('Harness: ohne den Schalter Rohdump wie bisher, mit Wert 0 dieselbe Partie und dieselbe Kennung', () => {
  const dir = neuerOrdner('harness'), lauf = (name, zusatz) => {
    const roh = path.join(dir, `${name}.jsonl`), spec = `mctsFixedSims=4,resignEnabled=0${zusatz}`;
    const r = spawnSync(process.execPath, [path.join(WURZEL, 'ab-harness.js'), '--html', HTML, '--games', '1', '--seed', '900000', '--budget', '250', '--maxmoves', '6', '--komi', '7.5', '--A', spec, '--B', spec, '--roh', roh], {encoding: 'utf8'});
    if (r.status !== 0) throw new Error(r.stderr.slice(0, 300));
    return JSON.parse(fs.readFileSync(roh, 'utf8').trim());
  };
  const ohne = lauf('ohne', ''), null_ = lauf('null', ',punkteBewertungAb=0');
  pruefe(ohne.ereignisse.length === 6 && ohne.ereignisse.every(e => !('punkte' in e) && !('ms' in e)), 'ohne Nennung keine neuen Felder');
  pruefe(null_.ereignisse.every(e => e.punkte === 0 && Number.isFinite(e.ms)), 'mit Nennung beide Felder');
  pruefeGleich(null_.params_hash, ohne.params_hash, 'Kennung');
  pruefeGleich(JSON.stringify(null_.ereignisse.map(({punkte, ms, ...e}) => e)), JSON.stringify(ohne.ereignisse), 'alles andere gleich');
});

laufeTests('Punkte zählen in der Suche: Schalter').then(ok => process.exit(ok ? 0 : 1));
