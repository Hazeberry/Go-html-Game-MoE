// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche ab Zug 200 (docs/punkte-bewertung-vorabfestlegung.md §2 und §7): der Schalter punkteBewertungAb im heutigen Spiel.

     Engine:    aus bitgleich mit a5d1cb05 (je Stand ein eigener Prozess), schlanke Zählung = Zählvorschau, Farbtausch, Umschalten mit leerem Baum.
                Schnellere Zählung: an über 2 000 Brettern und in Suchen mit eingeschaltetem Schalter genau wie 261884be.
     Harness:   Rohdump und Kennung ohne den Schalter unverändert.
     Ausgabe:   Der Kindprozess --punkte liefert über eine Shell-Pipe dieselben Byte wie in eine Datei (T-1).
   Das Messwerkzeug prüft tests/punkte-bewertung-messung.js, an der Engine des Messstands und deshalb in einem eigenen Prozess.

   Aufruf:  node tests/punkte-bewertung.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto'), {spawnSync, spawn} = require('child_process');
const {ladeKI, test, pruefe, pruefeGleich, laufeTests, engineOderSkip, gibAusUndEnde} = require('./rahmen');
const M = require('../auswertung/bewertung-messlatte/material.js'), {mulberry32} = require('../auswertung/endspiel/passregel-lib.js');

const WURZEL = path.join(__dirname, '..'), VORHER = 'a5d1cb055ba1132ae93470c41b67453cbb42932b', N = 361;
/* Stand vor der schnelleren Zählung: Referenz der Stufe 2 (docs/punkte-bewertung-stufe2-vorabfestlegung.md §2) */
const REFERENZ = '261884be53f901dfe4de25016cf4b7a6e6b792a6';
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

/* Bretter für den Vergleich mit der Referenz: Zufall von dünn bis dicht, zusammenhängende Ketten, Partiestellungen, Gleichstände.
   Dazu jedes Brett gedreht oder gespiegelt. Nur aus Startwerten und Archiv, also in beiden Prozessen gleich. */
function vergleichsbretter(E) {
  const r = mulberry32(61884), aus = [];
  for (let k = 0; k < 900; k++) {
    const b = new Uint8Array(N), d = 0.05 + 0.94 * r(), haften = k % 2 ? 0.6 : 0;
    for (let i = 0; i < N; i++) if (r() < d) {
      b[i] = r() < 0.5 ? 1 : 2;
      if (i % 19 && b[i - 1] && r() < haften) b[i] = b[i - 1];
      if (i > 18 && b[i - 19] && r() < haften) b[i] = b[i - 19];
    }
    if (k % 5) for (let i = 0; i < N; i++) if (b[i] && !E.floodFill(b, i).liberties.length) b[i] = 0;
    if (k % 9 === 0) for (let i = 0; i < 180; i++) b[360 - i] = b[i] ? 3 - b[i] : 0;   /* punktsymmetrisch mit getauschten Farben: viele Gleichstände */
    aus.push(b);
  }
  /* Ein Auge, dessen Randketten nur über das Auge zusammengehören: ohne diese Regel käme ein anderer Stand heraus. In den Zufallsbrettern fehlt der Fall. */
  aus.push(Uint8Array.from('1200210011111101111000121011011101111100222111111101011102021011111101111110221001111101111110122022111101110110110000011101111110111022201101111110011120222101111010111112202011111110111111111111111010011111011101111110111111010100111010011110011101111110111111011101111100111111010111011110110111011111111110111110011111101110111111011111101110101111011111001', Number));
  for (const p of ARCHIV) { const z = zuegeVon(p); for (const n of [150, 201, 230, 260, 290, z.length]) aus.push(M.nachspielen(z.slice(0, n)).brett); }
  return aus.flatMap((b, k) => {
    const g = new Uint8Array(N), t = 1 + k % 7;
    for (let i = 0; i < N; i++) { let x = i % 19, y = (i - x) / 19; if (t & 1) x = 18 - x; if (t & 2) y = 18 - y; if (t & 4) [x, y] = [y, x]; g[y * 19 + x] = b[i]; }
    return [b, g];
  });
}
/* Die Wurzel der Suche unmittelbar vor der Zugwahl. leseSuchbaum() reicht dafür nicht: Es liefert das gewählte Kind, und nach einer
   Entscheidung ohne Suche noch das der vorigen. Deshalb liest eine Kopie des Stands mit, bei beiden Ständen an derselben Stelle. */
const ZUGWAHL = '  let bm = root.kids[0], bn = -1;';
function ladeMitWurzel(datei) {
  const html = fs.readFileSync(datei, 'utf8');
  if (html.split(ZUGWAHL).length !== 2) throw new Error('die Stelle vor der Zugwahl kommt nicht genau einmal vor');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'punkte-bewertung-wurzel-')), kopie = path.join(dir, 'index.html');
  try { fs.writeFileSync(kopie, html.replace(ZUGWAHL, () => `  globalThis.__pbWurzel = globalThis.__pbBaum(root);\n${ZUGWAHL}`)); return ladeKI({htmlPfad: kopie, mitNetz: false}); }
  finally { fs.rmSync(dir, {recursive: true, force: true}); }
}
/* Knoten mit allen Nachkommen: Zug, Besuche, Summe, Kinder */
const baum = k => [k.idx ?? -1, k.N, k.W, (k.kids || []).map(baum)];
/* Entscheidungen mit eingeschaltetem Schalter. art: 'punkte' Suche mit Punktebewertung, 'vorher' Suche vor der Umschaltung, 'ohne' keine Suche.
   wurzel: der ganze Baum vor der Zugwahl. folge: der für die nächste Suche gespeicherte Teilbaum. Ohne Suche sind beide null. */
function mitPunkten(E) {
  const aus = []; globalThis.__pbBaum = baum;
  for (const [nr, ab] of [[6, 196], [7, 230], [8, 260], [9, 300]]) {
    const z = zuegeVon(ARCHIV[nr]), s = M.nachspielen(z.slice(0, ab)), sp = sitz(E, s.brett, s.gefangen, {mctsFixedSims: 30, punkteBewertungAb: 200});
    Math.random = mulberry32(200 + nr);
    for (let mc = ab; mc < ab + 14; mc++) {
      globalThis.__pbWurzel = null;
      const r = sp.suche(1 + mc % 2, mc), wurzel = globalThis.__pbWurzel, sims = wurzel ? E.lesePunkteSims() : 0; sp.setze(r.i, 1 + mc % 2);
      aus.push({mc, zug: r.i, text: r.info, art: !wurzel ? 'ohne' : sims ? 'punkte' : 'vorher', sims, wurzel, folge: wurzel ? baum(E.leseSuchbaum().node) : null});
    }
  }
  return aus;
}
const TEILE = {'--strecken': strecken, '--punkte': mitPunkten, '--staende': E => vergleichsbretter(E).map(b => E.punkteStand(b))};
if (TEILE[process.argv[2]]) { gibAusUndEnde(JSON.stringify(TEILE[process.argv[2]](process.argv[2] === '--punkte' ? ladeMitWurzel(process.argv[3]) : ladeKI({htmlPfad: process.argv[3], mitNetz: false}))) + '\n'); return; }
/* Dasselbe an mehreren Ständen, je Stand ein eigener Prozess */
const jeStand = (teil, dateien) => Promise.all(dateien.map(html => new Promise((ok, fehler) => {
  const k = spawn(process.execPath, [__filename, teil, html]); let aus = '', err = '';
  k.stdout.on('data', d => { aus += d; }); k.stderr.on('data', d => { err += d; }); k.on('close', c => c === 0 ? ok(JSON.parse(aus)) : fehler(new Error(err.slice(0, 400))));
})));

const HTML = process.argv[2] || path.join(WURZEL, 'index.html'), E = ladeKI({htmlPfad: HTML, mitNetz: false});
const ordner = []; process.on('exit', () => { for (const d of ordner) fs.rmSync(d, {recursive: true, force: true}); });
const neuerOrdner = name => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `punkte-bewertung-${name}-`)); ordner.push(d); return d; };

/* ── Engine ─────────────────────────────────────────────────────────────── */
test('aus: Zug für Zug bitgleich mit a5d1cb05, vom ersten Zug bis ins Endspiel (je Stand ein eigener Prozess)', async () => {
  const e = engineOderSkip(VORHER);
  if (e.skip) return {skip: e.skip};
  const [alt, neu] = await jeStand('--strecken', [e.datei, HTML]);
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

test('Schnellere Zählung: an künstlichen Brettern und Partiestellungen genau punkteStand aus 261884be, das Brett bleibt unverändert', async () => {
  const e = engineOderSkip(REFERENZ);
  if (e.skip) return {skip: e.skip};
  const [alt, neu] = await jeStand('--staende', [e.datei, HTML]), bretter = vergleichsbretter(E);
  pruefeGleich([alt.length, neu.length].join(), '2282,2282', 'Bretter je Stand');
  pruefeGleich(alt.filter((s, k) => s !== neu[k]).length, 0, 'abweichende Stände');
  pruefe(new Set(alt).size > 200, `${new Set(alt).size} verschiedene Stände`);
  /* Der Vergleich muss die heiklen Fälle enthalten: entfernte Gruppen und Gleichstände, bei denen die Reihenfolge entscheidet */
  let tote = 0, gleichstand = 0, veraendert = 0;
  for (const b of bretter) {
    const kopie = b.slice(), t = E.toteSteineAmEnde(b); E.punkteStand(b);
    if (t.some(x => x)) tote++;
    if (E.toteSteineAmEnde(b, undefined, undefined, false, true).some((x, i) => x !== t[i])) gleichstand++;
    if (b.some((x, i) => x !== kopie[i])) veraendert++;
  }
  pruefeGleich(veraendert, 0, 'veränderte Bretter');
  pruefe(tote > 1000 && gleichstand > 100, `${tote} Bretter mit toten Steinen, ${gleichstand} mit entscheidendem Gleichstand`);
});

test('Schnellere Zählung: 47 Suchen mit Punktebewertung bitgleich mit 261884be, alle Kandidaten der Wurzel und der Folgebaum', async () => {
  const e = engineOderSkip(REFERENZ);
  if (e.skip) return {skip: e.skip};
  const [alt, neu] = await jeStand('--punkte', [e.datei, HTML]), ab = (x, art) => x.filter(z => z.art === art);
  /* Was wirklich verglichen wird, an beiden Ständen genau gezählt */
  for (const [name, x] of [['Referenz', alt], ['neu', neu]])
    pruefeGleich(['punkte', 'vorher', 'ohne'].map(a => ab(x, a).length).join(), '47,4,5', `${name}: Suchen mit Punktebewertung, Suchen vor der Umschaltung, Entscheidungen ohne Suche`);
  const P = ab(alt, 'punkte');
  pruefeGleich(P.filter(z => z.sims === 30 && z.mc >= 200 && z.text.includes('(Punkte)')).length, 47, 'jede mit 30 Punktebewertungen und ab Zug 200');
  pruefeGleich(ab(alt, 'vorher').map(z => z.mc).join(), '196,197,198,199', 'Suchen vor der Umschaltung');
  pruefeGleich(ab(alt, 'ohne').filter(z => z.zug === -1 && z.text.includes('nicht abwendbar')).length, 5, 'ohne Suche: Pass auf einen nicht abwendbaren Zug');
  /* Die Wurzel muss die ganze Suche zeigen: mehrere besuchte Kandidaten, und der Folgebaum ist einer davon */
  pruefeGleich(P.filter(z => z.wurzel[1] >= 30 && z.wurzel[3].some(k => JSON.stringify(k) === JSON.stringify(z.folge))).length, 47, 'Wurzel mit mindestens 30 Besuchen, Folgebaum darin');
  pruefe(P.filter(z => z.wurzel[3].filter(k => k[1]).length > 1).length > 30, 'meist mehrere besuchte Kandidaten');
  const anders = f => alt.filter((z, k) => JSON.stringify(f(z)) !== JSON.stringify(f(neu[k]))).length;
  pruefeGleich(anders(z => [z.mc, z.art, z.zug, z.text, z.sims]), 0, 'abweichende Züge und Texte samt Q');
  pruefeGleich(anders(z => z.wurzel && z.wurzel[3].map(k => k.slice(0, 3))), 0, 'abweichende Wurzeln: Zug, Besuche und Summe je Kandidat');
  pruefeGleich(anders(z => z.wurzel), 0, 'abweichende Bäume unter der Wurzel');
  pruefeGleich(anders(z => z.folge), 0, 'abweichende Folgebäume');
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

/* ── Ausgabe der Kindprozesse (docs/korrektur-t1-g08-g09-vorabfestlegung.md, T-T1-1) ── */
test('Kindprozess: Die Ausgabe von --punkte kommt über eine Shell-Pipe vollständig an, Byte für Byte wie in einer Datei', async () => {
  const dir = neuerOrdner('ausgabe'), ziel = name => path.join(dir, name);
  /* Der Leser holt ein Byte, wartet eine Sekunde und liest erst dann den Rest. Ein Leser, der sofort alles abholt, ist manchmal
     schnell genug und verdeckt den Fehler. stderr trägt den Exit-Code des Kindprozesses, denn die Shell meldete nur den von cat. */
  const lauf = (befehl, name) => new Promise((ok, fehler) => {
    const k = spawn('sh', ['-c', befehl, 'sh', process.execPath, __filename, HTML, ziel(name)], {stdio: ['ignore', 'ignore', 'pipe']}); let err = '';
    k.stderr.on('data', d => { err += d; }); k.on('error', fehler); k.on('close', () => ok(err.trim()));
  });
  const [exitDatei, exitPipe] = await Promise.all([lauf('"$1" "$2" --punkte "$3" > "$4"; echo "Exit $?" >&2', 'datei'), lauf('{ "$1" "$2" --punkte "$3"; echo "Exit $?" >&2; } | { dd bs=1 count=1 2>/dev/null; sleep 1; cat; } > "$4"', 'pipe')]);
  pruefeGleich(exitDatei, 'Exit 0', 'Kindprozess in die Datei'); pruefeGleich(exitPipe, 'Exit 0', 'Kindprozess über die Pipe');
  const datei = fs.readFileSync(ziel('datei')), pipe = fs.readFileSync(ziel('pipe'));
  pruefe(datei.length > 65536, `Die Ausgabe passt in einen Pipe-Puffer (${datei.length} Byte), der Vergleich bewiese nichts`);
  pruefeGleich(pipe.length, datei.length, 'Byte über die Pipe'); pruefe(pipe.equals(datei), 'gleiche Länge, aber anderer Inhalt');
});

laufeTests('Punkte zählen in der Suche: Schalter').then(ok => process.exit(ok ? 0 : 1));
