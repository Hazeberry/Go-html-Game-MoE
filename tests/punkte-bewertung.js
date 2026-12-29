// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche ab Zug 200 (docs/punkte-bewertung-vorabfestlegung.md §7): Schalter punkteBewertungAb und das Messwerkzeug der Stufe 1.

     Engine:    aus bitgleich mit a5d1cb05 (je Stand ein eigener Prozess), schlanke Zählung = Zählvorschau, Farbtausch, Umschalten mit leerem Baum.
     Harness:   Rohdump und Kennung ohne den Schalter unverändert.
     Werkzeug:  Spielplan, kleine echte Partien, Schiedsrichter, jede Regel aus §6 mit eingebautem Fehler, Auswertung und Lesarten aus §5, Sperre, Workflow.
   Kein Messlauf: Alle Startwerte sind fremd, die Partien der Auswertung erfunden.

   Aufruf:  node tests/punkte-bewertung.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), {spawnSync, spawn} = require('child_process');
const {ladeKI, test, pruefe, pruefeGleich, laufeTests, engineOderSkip} = require('./rahmen');
const M = require('../auswertung/bewertung-messlatte/material.js'), {mulberry32} = require('../auswertung/endspiel/passregel-lib.js');
const L = require('../auswertung/punkte-bewertung/lauf.js'), B = require('../auswertung/punkte-bewertung/bericht.js');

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
  const r1 = sp.suche(f, mc), p1 = E.lesePunkteSims ? merke(E) : null; sp.setze(r1.i, f);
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
const still = async f => { const log = console.log, zeilen = []; console.log = (...a) => zeilen.push(a.join(' ')); try { return {wert: await f(), text: zeilen.join('\n')}; } finally { console.log = log; } };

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

/* ── Werkzeug: Plan und Partien ─────────────────────────────────────────── */
test('Spielplan: 1 500 Startwerte mit je zwei Partien, 20 Kontrollpaare, 20 gleich große Teile', () => {
  const plan = L.spielplan(), zahl = f => plan.filter(f).length;
  pruefeGleich([plan.length, new Set(plan.map(p => p.name)).size, zahl(p => p.art === 'haupt'), zahl(p => p.art === 'kontrolle')].join(), '3040,3040,3000,40', 'Partien');
  pruefeGleich([plan[0].seed, plan[plan.length - 1].seed, new Set(plan.map(p => p.seed)).size].join(), '32000001,32001500,1500', 'Startwerte aus §4');
  pruefe(Array.from({length: 20}, (_, t) => zahl(p => p.teil === t)).every(n => n === 152), 'je Teil 152 Partien');
  pruefeGleich(['S', 'W', 'keine', 'beide'].map(n => zahl(p => p.neu === n)).join(), '1500,1500,20,20', 'wer Punkte zählt');
  pruefeGleich([L.spec(L.KONFIG, 'S', 'S'), L.spec(L.KONFIG, 'S', 'W')].join(' | '), 'mctsFixedSims=120,resignEnabled=0,punkteBewertungAb=200 | mctsFixedSims=120,resignEnabled=0,punkteBewertungAb=0', 'Einstellungen');
  /* Ohne den Schalter ist es die Kennung, die das Harness in der Freiheiten-Messung für dieselben Einstellungen geschrieben hat */
  pruefeGleich(B.kennung(E.PARAMS_DEFAULT, L.KONFIG, 'keine'), ARCHIV[0].paramsHash, 'Kennung der Parameter');
  pruefeGleich(new Set(['S', 'W', 'keine', 'beide'].map(n => B.kennung(E.PARAMS_DEFAULT, L.KONFIG, n))).size, 4, 'vier verschiedene Kennungen');
});

const COMMIT = 'c'.repeat(40), HEAD = process.env.GITHUB_SHA || null, META = {commit: COMMIT, stand: L.STAND, index: L.SHA.index, harness: L.SHA.harness};
const ordnerMitEngine = () => { const alt = neuerOrdner('alt'); fs.copyFileSync(HTML, path.join(alt, 'index.html')); fs.copyFileSync(path.join(WURZEL, 'ab-harness.js'), path.join(alt, 'ab-harness.js')); fs.writeFileSync(path.join(alt, 'meta.json'), JSON.stringify(META)); return alt; };
test('Echte kleine Partien über das Werkzeug erfüllen jede Bedingung; Konsole ohne Ergebnis', async () => {
  const k = {...L.KONFIG, start: 900001, n: 2, teile: 1, kontrolle: 2, ab: 6, sims: 4, maxZuege: 12, gruppenZug: 4, ausfall: 2}, aus = neuerOrdner('klein'), gefragt = [];
  const sitzung = async (g, folge, komi, text) => { gefragt.push([g, folge.length, komi, text.length].join()); return {stand: 0.5, brettOk: true, fehler: []}; };
  const {wert, text} = await still(() => L.teil({teil: 0, alt: ordnerMitEngine(), aus, gnugo: 'attrappe', sitzung}, k));
  pruefe(wert === 0 && /^Teil 0: 8 von 8 Partien in \d+ s, 0 gescheitert$/.test(text), `Konsole: ${text}`);
  pruefeGleich(gefragt.join(' '), Array(4).fill('attrappe,12,7.5,361').join(' '), 'GNU Go bekommt die ganze Zugfolge der vier Partien, nicht die Kontrolle');
  pruefeGleich(fs.readdirSync(aus).sort().join(), 'kopf-0.json,partien-0.jsonl.gz', 'nichts sonst bleibt liegen');
  const daten = B.lade(aus, k); daten.koepfe[0].gnugo = L.GNUGO;
  for (const p of daten.partien) { pruefeGleich(p.konfig.commit, HEAD, 'Commit des Laufs'); p.konfig.commit = COMMIT; }
  const e = B.pruefe(daten, {commit: COMMIT, standard: E.PARAMS_DEFAULT}, k);
  pruefeGleich(JSON.stringify([e.gruende, e.ausfaelle.map(a => a.grund)]), '[[],["Partie erreicht das Zuglimit","Partie erreicht das Zuglimit"]]', 'Verstöße und Ausfälle');
  const [s, w] = daten.partien; pruefeGleich([s.punkte.join(''), w.punkte.join('')].join(), '000000404040,000000040404', 'wer ab dem siebten Zug Punkte zählt');
});

test('Schiedsrichter: genau eine Wiederholung, nur nach einem Fehler; Stand 0 zählt als Fehler', async () => {
  const r = {zuege: ARCHIV[0].zuege.join(' ')}, gut = {stand: -3.5, brettOk: true, fehler: []}, los = async (...antworten) => { const g = await L.zaehlen(r, 'x', async () => { const a = antworten.shift(); if (a instanceof Error) throw a; return a; }); return [g.versuche, g.stand, L.gnuOk(g), antworten.length, g.hash === ARCHIV[0].brett].join(); };
  pruefeGleich(await los(gut, null), '1,-3.5,true,1,true', 'sofort gültig');
  for (const [name, a] of Object.entries({Fehler: {stand: null, brettOk: false, fehler: ['x']}, 'falsches Brett': {...gut, brettOk: false}, 'Stand 0': {...gut, stand: 0}, Absturz: new Error('weg')})) {
    pruefeGleich(await los(a, gut, null), '2,-3.5,true,1,true', `${name}, danach gültig`);
    pruefeGleich((await los(a, a, gut)).split(',').filter((_, i) => i !== 1).join(), '2,false,1,true', `${name} zweimal`);
  }
});

/* ── Werkzeug: erfundene Partien ────────────────────────────────────────── */
const K = {...L.KONFIG, start: 910001, n: 12, teile: 3, kontrolle: 2, ab: 12, sims: 5, maxZuege: 60, gruppenZug: 6, ausfall: 2, ziehungen: 500};
const zufallsPartie = (anfang, laenge, seed) => {
  const r = mulberry32(seed), s = new M.Spiel(), zuege = []; for (const z of anfang) { s.setze(z, 1 + zuege.length % 2); zuege.push(z); }
  while (zuege.length < laenge) { const z = Math.floor(r() * N); if (!s.setze(z, 1 + zuege.length % 2)) zuege.push(z); }
  return zuege;
};
/* staende[i]: Endstände [Zählvorschau auf Schwarz, auf Weiß] aus Sicht von Schwarz; gleich: i → j spielt bis zum Umschalten die gespiegelte Partie von j */
function erfinde({staende = i => [i + 0.5, -(i % 3) - 0.5], spiegel = {}, k = K} = {}) {
  const partien = L.spielplan(k).map(p => {
    const i = p.seed - k.start, j = spiegel[i], anfang = zufallsPartie([], k.ab, j ?? i).map(z => j === undefined ? z : Math.floor(z / 19) * 19 + 18 - z % 19), eigen = p.art === 'haupt' ? p.neu === 'S' ? 1 : 2 : 3;
    const zuege = [...zufallsPartie(anfang, k.ab + 8 + eigen, 1000 * eigen + i), -1, -1], s = M.nachspielen(zuege), farben = zuege.map((_, n) => 'SW'[n % 2]), zeit = L.zeiten(zuege.map((idx, n) => ({idx, farbe: farben[n], ms: n < k.ab ? 100 : L.zaehltPunkte(p.neu, farben[n]) ? 250 : 120})), k.ab);
    return {name: p.name, teil: p.teil, konfig: L.konfigSoll(k, p, COMMIT), paramsHash: B.kennung(E.PARAMS_DEFAULT, k, p.neu), aufgabe: null, brett: M.brettHash(s.brett), gefangen: {S: s.gefangen[1], W: s.gefangen[2]}, zuege: zuege.map(M.zuGtp).join(' '), farben: farben.join(''),
            sims: zuege.map(z => z < 0 ? null : k.sims), punkte: zuege.map((z, n) => z >= 0 && n >= k.ab && L.zaehltPunkte(p.neu, farben[n]) ? k.sims : 0), q: zuege.map((z, n) => z < 0 ? null : n / 100), zeit,
            ...(p.art === 'haupt' ? {gnu: {hash: M.brettHash(s.brett), versuche: 1, stand: staende(i)[eigen - 1], brettOk: true, fehler: []}} : {})};
  });
  return {partien, koepfe: Array.from({length: k.teile}, (_, teil) => ({teil, ...META, gnugo: L.GNUGO, node: 'v22', kerne: 4, cpu: 'x'})), dateien: []};
}
const SOLL = {commit: COMMIT, standard: E.PARAMS_DEFAULT}, zaehle = b => E.zaehlVorschau(b, 0).mitSchaetzung.stand, werteAus = d => B.werteAus(d, SOLL, zaehle, K);

test('Gültigkeit: Jede Regel aus §6 fällt mit einem eingebauten Fehler auf, der Bericht nennt dann keine Ergebniszahl', () => {
  pruefeGleich(JSON.stringify(werteAus(erfinde()).gruende), '[]', 'ohne Fehler gültig');
  const p = (d, name) => d.partien.find(x => x.name === name), S = '910003-S', W = '910003-W', K1 = '910001-K1', beide = (d, f) => { f(p(d, S)); f(p(d, W)); };
  const FEHLER = [
    [1, 'anderer Commit im Kopf', d => { d.koepfe[1].commit = 'd'.repeat(40); }], [1, 'andere Engine', d => { d.koepfe[0].index = 'x'; }], [1, 'anderes Harness', d => { d.koepfe[0].harness = 'x'; }], [1, 'anderer Messstand', d => { d.koepfe[0].stand = 'x'; }], [1, 'anderes GNU Go', d => { d.koepfe[2].gnugo = 'GNU Go 3.6'; }],
    [1, 'Kopf fehlt', d => { d.koepfe.pop(); }], [1, 'Kopf doppelt', d => { d.koepfe.push(d.koepfe[0]); }], [1, 'andere Seite zählt', d => { const x = p(d, S).konfig; [x.A, x.B] = [x.B, x.A]; }], [1, 'anderes Komi', d => { p(d, S).konfig.komi = 6.5; }], [1, 'anderer Startwert', d => { p(d, S).konfig.seed = 910004; }],
    [1, 'nicht abgeschlossen', d => { p(d, S).konfig.abgeschlossen = false; }], [1, 'andere Kennung', d => { p(d, S).paramsHash = p(d, W).paramsHash; }], [1, 'Aufgabe', d => { p(d, S).aufgabe = 'S'; }],
    [2, 'Partie fehlt', d => { d.partien.splice(3, 1); }], [2, 'Kontrolle fehlt', d => { d.partien = d.partien.filter(x => x.name !== K1); }], [2, 'Partie doppelt', d => { d.partien.push(d.partien[3]); }], [2, 'fremde Partie', d => { d.partien.push({...d.partien[3], name: '1-S'}); }], [2, 'falscher Teil', d => { p(d, S).teil = 0; }], [2, 'Datei fehlt', d => { d.dateien.push('Nr. 2: partien-1.jsonl.gz fehlt'); }],
    [2, 'Endstellung', d => { p(d, S).brett = p(d, W).brett; }], [2, 'Gefangene', d => { p(d, S).gefangen.S++; }], [2, 'besetzter Punkt', d => { const x = p(d, S), z = x.zuege.split(' '); z[15] = z[14]; x.zuege = z.join(' '); }], [2, 'unlesbarer Zug', d => { p(d, S).zuege = p(d, S).zuege.replace(/^\S+/, 'Z99'); }], [2, 'Farbe doppelt', d => { p(d, S).farben = p(d, S).farben.replace('SW', 'SS'); }],
    [2, 'abgeschnitten', d => { const x = p(d, S); x.zuege = x.zuege.replace(/ \S+$/, ''); for (const f of ['sims', 'punkte', 'q']) x[f].pop(); x.farben = x.farben.slice(0, -1); }], [2, 'Paar vor dem Umschalten verschieden', d => { p(d, S).q[5] = 0.99; }], [2, 'Angabe je Zug fehlt', d => { p(d, S).sims.pop(); }],
    [3, 'zu wenige Simulationen', d => { beide(d, x => { x.sims[4]--; }); }], [3, 'Pass mit Simulationen', d => { const x = p(d, S); x.sims[x.sims.length - 1] = K.sims; }],
    [4, 'Schalter wirkungslos', d => { const x = p(d, S); x.punkte = x.punkte.map(() => 0); }], [4, 'zu früh', d => { beide(d, x => { x.punkte[K.ab - 2] = K.sims; }); }], [4, 'ein Zug zu spät', d => { p(d, S).punkte[K.ab] = 0; }], [4, 'nur ein Teil der Suche', d => { p(d, S).punkte[K.ab] = K.sims - 1; }], [4, 'auch die andere Seite', d => { p(d, S).punkte[K.ab + 1] = K.sims; }],
    [5, 'Kontrolle verschieden', d => { p(d, K1).q[15] = 0.77; }],
    [6, 'Urteil fehlt', d => { delete p(d, S).gnu; }], [6, 'andere Stellung', d => { p(d, S).gnu.hash = p(d, W).gnu.hash; }], [6, 'ohne Neustart', d => { p(d, S).gnu = {...p(d, S).gnu, stand: null, fehler: ['x']}; }],
    [7, 'zu viele Ausfälle', d => { for (const n of [910003, 910004, 910005]) p(d, `${n}-W`).gnu = {...p(d, `${n}-W`).gnu, versuche: 2, stand: null, brettOk: false, fehler: ['x']}; }]
  ];
  for (const [nr, name, baue] of FEHLER) {
    const d = erfinde(); baue(d); const e = werteAus(d), t = B.bericht(e, 'Kopf');
    pruefe(!e.gueltig && e.gruende.some(g => g.startsWith(`Nr. ${nr}: `)), `${name}: Nr. ${nr} erwartet, bekommen ${JSON.stringify(e.gruende.slice(0, 3))}`);
    pruefe(Object.keys(e).join() === 'gueltig,gruende' && /\*\*KEIN URTEIL\.\*\*/.test(t) && !/Gültig|Lesart|Siegquote|je Partie|Folge/.test(t), `${name}: Bericht nennt ein Ergebnis`);
  }
  pruefeGleich([...new Set(FEHLER.map(f => f[0]))].join(), '1,2,3,4,5,6,7', 'jede Regel ist dabei');
});

test('Ausfälle: erlaubte Startwerte fallen ganz weg, mit Grund', () => {
  const d = erfinde(), p = n => d.partien.find(x => x.name === n); p('910003-W').gnu = {...p('910003-W').gnu, versuche: 2, stand: null, brettOk: false, fehler: ['x']};
  const e = werteAus(d); pruefeGleich(JSON.stringify([e.gueltig, e.startwerte, e.ausfaelle]), '[true,11,[{"seed":910003,"grund":"GNU Go nennt auch nach einem Neustart keinen Endstand"}]]', 'GNU Go');
  pruefe(!e.einheiten.some(x => x.seed === 910003), 'der ganze Startwert fehlt in der Auswertung');
  /* Ende vor dem Umschalten: beide Partien des Paars sind dann gleich */
  const f = erfinde(); for (const n of ['910004-S', '910004-W']) { const x = f.partien.find(y => y.name === n), z = [...x.zuege.split(' ').slice(0, 10), 'pass', 'pass'], s = M.nachspielen(z.map(M.vonGtp)); Object.assign(x, {zuege: z.join(' '), farben: x.farben.slice(0, 12), sims: z.map(y => y === 'pass' ? null : K.sims), punkte: z.map(() => 0), q: z.map(() => null), brett: M.brettHash(s.brett), gefangen: {S: s.gefangen[1], W: s.gefangen[2]}}); x.gnu.hash = x.brett; }
  const g = werteAus(f); pruefeGleich(JSON.stringify([g.gruende, g.ausfaelle]), '[[],[{"seed":910004,"grund":"Partie endet vor Zug 13"}]]', 'zu früh zu Ende');
});

/* ── Werkzeug: Auswertung ───────────────────────────────────────────────── */
test('Auswertung: Punkte und Siege aus Sicht der Seite mit Zählvorschau, gleiche Stellungen als eine Gruppe', () => {
  /* Zählvorschau auf Schwarz +10,5, auf Weiß +4,5 für Schwarz: Gewinn (10,5 − 4,5) / 2 = 3, Siege 1 und 0 */
  const fest = werteAus(erfinde({staende: () => [10.5, 4.5]}));
  pruefeGleich(JSON.stringify([fest.punkte, fest.siege, fest.streuung]), '[{"wert":3,"n":12,"ci":[3,3]},{"wert":0.5,"n":12,"ci":[0.5,0.5]},0]', 'immer dasselbe Paar');
  pruefeGleich(JSON.stringify([fest.farben.map(f => [f.name, f.punkte.wert, f.siege.wert]), fest.urteil.frage1, fest.urteil.sicherheit]), '[[["Schwarz",10.5,1],["Weiß",-4.5,0]],"hilft","erfüllt"]', 'je Farbe');
  /* Neun Startwerte mit 0, drei mit +4 (beide Partien gewonnen): Mittel 1, Siege (9 · 0,5 + 3) / 12 */
  const e = werteAus(erfinde({staende: i => i < 9 ? [2.5, 2.5] : [4.5, -3.5], spiegel: {5: 4}}));
  pruefeGleich([e.punkte.wert, e.siege.wert, e.startwerte, e.gruppen, JSON.stringify(e.vorzeichen)].join(), '1,0.625,12,11,{"besser":3,"schlechter":0,"gleich":9}', 'Mittel, Siege, Gruppen');
  pruefeGleich([e.einheiten[4].gruppe, e.einheiten[5].gruppe].join(), 'g910005,g910005', 'gespiegelte Partie in derselben Gruppe');
  pruefe(e.punkte.ci[0] < 1 && e.punkte.ci[1] > 1 && e.punkte.ci[0] >= 0 && e.punkte.ci[1] <= 4, `Intervall ${e.punkte.ci}`);
  pruefeGleich(JSON.stringify(werteAus(erfinde({staende: i => i < 9 ? [2.5, 2.5] : [4.5, -3.5], spiegel: {5: 4}})).punkte), JSON.stringify(e.punkte), 'zweimal gerechnet, dasselbe Intervall');
  pruefeGleich([e.msJeZug.neu, e.msJeZug.heute].join(), '250,120', 'Rechenzeit nur ab dem Umschalten');
  pruefeGleich(e.abstaende.reduce((s, a) => s + a.punkte.n, 0), 12, 'jeder Startwert in genau einem Abstand');
  const eigen = e.einheiten[0], [bS, bW] = ['S', 'W'].map(n => zaehle(M.nachspielen(erfinde().partien.find(p => p.name === `910001-${n}`).zuege.split(' ').map(M.vonGtp)).brett));
  pruefeGleich(eigen.w.eigen, (bS - bW) / 2, 'Schlusszählung des Spiels, Komi fällt heraus');
  const t = B.bericht(e, 'Kopf'); pruefe(t.includes('**Gültig.** 12 Startwerte mit je zwei Partien in 11 Gruppen, weggefallen 0.') && t.includes('| 1: Punkte je Partie | +1,00 [') && t.includes('| 2: Siegquote in Prozent (Sicherheit) | 62,5 [') && t.includes(e.urteil.folge), t.slice(0, 900));
});

test('Lesarten und Folgen aus §5, auch genau auf der Grenze', () => {
  for (const [ci, soll] of [[[0.01, 3], 'hilft'], [[0, 3], 'offen'], [[-1, 2], 'offen'], [[-1, 1.99], 'hilft nicht nennenswert'], [[-2, 0], 'hilft nicht nennenswert'], [[-2, -0.01], 'schadet']]) pruefeGleich(B.lesart(ci), soll, JSON.stringify(ci));
  const u = (p, s) => { const x = B.urteil(p, s); return [x.sicherheit, Object.keys(B.FOLGEN).find(k => B.FOLGEN[k] === x.folge)].join(); };
  pruefeGleich([u([1, 3], [0.4801, 0.6]), u([1, 3], [0.48, 0.6]), u([-1, 1], [0.49, 0.6]), u([-3, -1], [0.3, 0.4]), u([-1, 3], [0.49, 0.6])].join(' '), 'erfüllt,weiter nicht erfüllt,unsicher erfüllt,ende nicht erfüllt,ende erfüllt,ende', 'Folgen');
  pruefeGleich([B.NENNENSWERT, B.SICHER, L.KONFIG.n, L.KONFIG.sims, L.KONFIG.ab, L.KONFIG.ausfall, L.KONFIG.ziehungen, L.KONFIG.maxZuege, L.KOMI].join(), '2,0.48,1500,120,200,15,10000,600,7.5', 'Zahlen der Festlegung');
});

test('Bericht aus Dateien: gültig Exit 0, mit Fehler Exit 1 und ohne Startwert-Tabelle', async () => {
  const lege = d => { const roh = neuerOrdner('roh'); for (let t = 0; t < K.teile; t++) { fs.writeFileSync(path.join(roh, `partien-${t}.jsonl.gz`), zlib.gzipSync(d.partien.filter(p => p.teil === t).map(({teil, ...p}) => JSON.stringify(p) + '\n').join(''))); fs.writeFileSync(path.join(roh, `kopf-${t}.json`), JSON.stringify(d.koepfe[t])); } return roh; };
  const alt = ordnerMitEngine(), los = async roh => { const aus = path.join(neuerOrdner('aus'), 'x'), {wert, text} = await still(() => B.schreibe({alt, roh, commit: COMMIT, aus}, K)); return {wert, text, da: fs.readdirSync(aus).sort().join(), ergebnis: JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8')), aus}; };
  const gut = await los(lege(erfinde())); pruefeGleich([gut.wert, gut.da, gut.ergebnis.gueltig, gut.ergebnis.stand].join(), `0,bericht.md,ergebnis.json,partien.jsonl.gz,startwerte.csv,true,${L.STAND}`, 'gültig');
  pruefeGleich(fs.readFileSync(path.join(gut.aus, 'startwerte.csv'), 'utf8').trim().split('\n').length, 13, 'eine Zeile je Startwert');
  const roh = lege(erfinde()); fs.rmSync(path.join(roh, 'partien-1.jsonl.gz')); fs.writeFileSync(path.join(roh, 'kopf-2.json'), '{');
  const kaputt = await los(roh); pruefeGleich([kaputt.wert, kaputt.da, kaputt.ergebnis.gueltig, 'punkte' in kaputt.ergebnis].join(), '1,bericht.md,ergebnis.json,partien.jsonl.gz,false,false', 'KEIN URTEIL');
  pruefe(kaputt.text.includes('partien-1.jsonl.gz fehlt') && kaputt.text.includes('kopf-2.json ist nicht lesbar'), kaputt.text);
});

/* ── Sperre, Messstand, Workflow ────────────────────────────────────────── */
test('Sperre: Außerhalb des eigenen Workflows endet jeder Befehl mit Exit 2 und schreibt nichts; die Startwerte aus §4 spielt niemand sonst', () => {
  const aus = path.join(neuerOrdner('sperre'), 'aus'), ruf = (env, ...argv) => { const e = {...process.env, ...env}; for (const n of Object.keys(e)) if (e[n] === undefined) delete e[n]; const r = spawnSync(process.execPath, [path.join(WURZEL, 'auswertung/punkte-bewertung/lauf.js'), ...argv], {encoding: 'utf8', env: e}); return `${r.status}|${r.stderr.trim()}|${fs.existsSync(aus)}`; };
  const zu = '2|Bedienfehler: gemessen wird nur im Workflow punkte-bewertung.yml in GitHub Actions|false', AUFRUFE = [['vorbereiten', '--aus', aus, '--commit', COMMIT], ['teil', '--teil', '0', '--alt', aus, '--aus', aus], ['bericht', '--alt', aus, '--roh', aus, '--commit', COMMIT, '--aus', aus]];
  for (const env of [{GITHUB_ACTIONS: undefined, MESSUNG_PUNKTE_BEWERTUNG: 'ja'}, {GITHUB_ACTIONS: 'true', MESSUNG_PUNKTE_BEWERTUNG: undefined}]) for (const a of AUFRUFE) pruefeGleich(ruf(env, ...a), zu, `${a[0]} ${JSON.stringify(env)}`);
  for (const a of [[], ['toString'], ['teil', '--teil', '20', '--alt', aus, '--aus', aus], ['teil', '--teil', '0'], ['bericht', '--sitzung', 'x'], ['vorbereiten', '--aus', aus, '--commit', 'abc']]) pruefe(/^2\|Bedienfehler: (?!gemessen)/.test(ruf({}, ...a)), `falscher Aufruf: ${a.join(' ')}`);
  const alt = process.env.MESSUNG_PUNKTE_BEWERTUNG; delete process.env.MESSUNG_PUNKTE_BEWERTUNG;
  try {
    for (const seed of [32000001, 32001500, '32000001', undefined]) { let e = null; try { L.partie({alt: aus, aus}, {name: 'x', seed, neu: 'S'}, K); } catch (x) { e = x; } pruefe(!!e && e.aufruf === true && !fs.existsSync(aus), `Startwert ${seed} ist gesperrt`); }
    pruefeGleich([32000000, 32000001, 32001500, 32001501].map(L.gemessen).join(), 'false,true,true,false', 'gesperrter Bereich');
  } finally { if (alt !== undefined) process.env.MESSUNG_PUNKTE_BEWERTUNG = alt; }
});

test('Messstand: Engine und Harness kommen aus dem festgelegten Commit, mit Prüfsumme', () => {
  const e = engineOderSkip(L.STAND);
  if (e.skip) return {skip: e.skip};
  const aus = neuerOrdner('stand'), m = L.vorbereiten({aus, commit: COMMIT});
  pruefeGleich(['index.html', 'ab-harness.js'].map(d => hash(fs.readFileSync(path.join(aus, d), 'utf8'))).join(), [L.SHA.index, L.SHA.harness].join(), 'Prüfsummen');
  pruefeGleich(JSON.stringify(JSON.parse(fs.readFileSync(path.join(aus, 'meta.json'), 'utf8'))), JSON.stringify(META), 'Angaben für den Kopf'); pruefeGleich(m.stand, L.STAND, 'Stand');
  pruefe(/\n {2}punkteBewertungAb: 0,\n/.test(fs.readFileSync(path.join(aus, 'index.html'), 'utf8')), 'der Stand kennt den Schalter');
});

test('Workflow: nur von Hand, nur auf main, 20 Teile, Sperre offen, KEIN URTEIL macht den Lauf rot', () => {
  const dir = path.join(WURZEL, '.github', 'workflows'), y = fs.readFileSync(path.join(dir, 'punkte-bewertung.yml'), 'utf8'), zeilen = y.split('\n').filter(z => !/^\s*#/.test(z)).join('\n'), zahl = r => (zeilen.match(r) || []).length;
  pruefe(/\non:\n {2}workflow_dispatch:\n\nconcurrency:/.test(zeilen), 'einziger Auslöser');
  pruefeGleich([zahl(/\n {2}\w+:\n {4}name:/g), zahl(/github\.ref == 'refs\/heads\/main'/g), zahl(/fetch-depth: 0/g), zahl(/actions\/checkout@/g)].join(), '2,2,2,2', 'beide Jobs nur auf main, mit voller Historie');
  pruefeGleich(/teil: \[([\d, ]+)\]/.exec(zeilen)[1], Array.from({length: L.KONFIG.teile}, (_, i) => i).join(', '), 'Teile');
  pruefeGleich(zahl(/contents: write/g), 1, 'nur der Ergebnis-Job schreibt');
  pruefe(/if: always\(\) && github\.ref/.test(zeilen) && /if \[ "\$STATUS" != 0 \]; then .*exit 1; fi/.test(zeilen), 'Bericht auch nach einem Fehler, Status entscheidet');
  for (const b of Object.keys(L.BEFEHLE)) pruefe(zeilen.includes(`auswertung/punkte-bewertung/lauf.js ${b} --`), `Befehl ${b}`);
  /* Jeder Aufruf besteht die Prüfung der Angaben */
  for (const m of zeilen.matchAll(/punkte-bewertung\/lauf\.js (\w+) ([^\n|]+)/g)) { const [braucht, darf] = L.BEFEHLE[m[1]], da = [...m[2].matchAll(/--(\w+)/g)].map(x => x[1]); pruefe(braucht.every(b => da.includes(b)) && da.every(b => [...braucht, ...darf].includes(b)), `${m[1]}: ${da}`); }
  pruefeGleich(fs.readdirSync(dir).filter(f => fs.readFileSync(path.join(dir, f), 'utf8').includes('MESSUNG_PUNKTE_BEWERTUNG')).join(), 'punkte-bewertung.yml', 'nur dieser Workflow öffnet die Sperre');
});

laufeTests('Punkte zählen in der Suche ab Zug 200').then(ok => process.exit(ok ? 0 : 1));
