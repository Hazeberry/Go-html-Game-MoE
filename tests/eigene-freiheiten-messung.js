// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messung zu den eigenen Freiheiten (auswertung/eigene-freiheiten, docs/eigene-freiheiten-vorabfestlegung.md §3 bis §5, §9 und Nachtrag 3).

   Kein Messlauf. Partien, Rollouts und Urteile sind erfunden (tests/eigene-freiheiten-attrappe.js). Keine Partie aus §3 wird gespielt, und docs/daten ist in dieser
   Datei gesperrt. Mit echter Engine laufen nur einzelne Stellungen und sehr kurze Partien unter fremden Seeds.

   Jede Prüfung ist eine Funktion des Werkzeugs W. Sie muss am echten Werkzeug grün sein und an einer Kopie mit genau einem eingebauten Fehler rot, und zwar mit der
   genannten Meldung (Gegenproben, unten). Eine Kopie ohne Fehler muss alle Prüfungen bestehen, sonst bewiese das Rot nichts.

   Aufruf:  node tests/eigene-freiheiten-messung.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const CP = require('child_process'), {spawn} = CP, starteEcht = CP.spawnSync;
/* Programme, die ein Modul in diesem Prozess startet: Nur git darf laufen, es holt den Messstand. Alles andere wird notiert und landet bei der Attrappe oder bricht
   ab, auch bei einem kaputten Werkzeug. So kann hier keine Partie aus §3 beginnen. Der Ersatz muss vor den Modulen da sein, sie merken sich die Funktion beim Laden. */
const starts = []; let programme = null;
CP.spawnSync = (programm, argumente, o) => { if (programm === 'git') return starteEcht(programm, argumente, o); starts.push([programm, ...argumente]); if (!programme) throw new Error('Programmstart im Test'); return programme(programm, argumente, o); };
const {test, pruefe, pruefeGleich, pruefeNah, laufeTests, braucht, engineDatei} = require('./rahmen');
const {mulberry32} = require('../auswertung/endspiel/passregel-lib.js');
const {FEHLER} = require('./eigene-freiheiten-fehler.js'), E = require('./eigene-freiheiten-attrappe.js'), {COMMIT, WERKZEUG, KLEIN, zufall, katagoAntwort, kettenNeben} = E;
const M = require('../auswertung/bewertung-messlatte/material.js'), X = require('../auswertung/bewertung-messlatte/engine.js'), L = require('../auswertung/bewertung-messlatte/lauf.js'), S = require('../auswertung/bewertung-messlatte/statistik.js');

const DUELL = 'gnugo-duell.js', WURZEL = path.join(__dirname, '..'), AUSWERTUNG = path.join(WURZEL, 'auswertung'), ORDNER = path.join(AUSWERTUNG, 'eigene-freiheiten'), DOC = fs.readFileSync(path.join(WURZEL, 'docs', 'eigene-freiheiten-vorabfestlegung.md'), 'utf8');
const MODULE = {Z: 'zugarten.js', R: 'bewerter.js', P: 'plan.js', Q: 'fragen.js', A: 'lauf.js', B: 'bericht.js'}, lade = dir => Object.defineProperty(Object.fromEntries(Object.entries(MODULE).map(([k, f]) => [k, require(path.join(dir, f))])), 'ordner', {value: dir}), ECHT = lade(ORDNER);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'freiheiten-messung-')), neuerOrdner = name => fs.mkdtempSync(path.join(tmp, `${name}-`));
const text = x => JSON.stringify(x), pruefeListe = (ist, soll, was) => pruefeGleich(text(ist), text(soll), was), summe = l => l.reduce((a, b) => a + b, 0), mittel = l => summe(l) / l.length, reihe = (n, f) => Array.from({length: n}, (_, i) => f(i));
const einmal = f => { const da = new Map(); return k => { if (!da.has(k)) da.set(k, f(k)); return da.get(k); }; };
/* Setzt o[k] nur für die Dauer von f */
const mit = (o, k, wert, f) => { const alt = o[k]; if (wert === undefined) delete o[k]; else o[k] = wert; try { return f(); } finally { if (alt === undefined) delete o[k]; else o[k] = alt; } };
/* Rückgabe [Ergebnis, Zeilen auf der Konsole, Zeilen auf der Fehlerausgabe] */
const stumm = f => { const aus = [], fehler = []; return [mit(console, 'log', x => aus.push(x), () => mit(console, 'error', x => fehler.push(x), f)), aus, fehler]; };
/* Führt f so aus, als liefe es in der genannten Umgebung. Gesperrt sind alle, bis auf den eigenen Workflow. */
const umgebung = (actions, erlaubt, f) => mit(process.env, 'GITHUB_ACTIONS', actions, () => mit(process.env, 'MESSUNG_EIGENE_FREIHEITEN', erlaubt, f)), WORKFLOW = ['true', 'ja'];
/* Ein Befehl so, wie der Workflow ihn aufruft. Rückgabe der Exit-Code. */
const befehl = (W, name, o) => umgebung(...WORKFLOW, () => W.A.main([name, ...Object.entries(o).flatMap(([k, v]) => [`--${k === 'katagoBild' ? 'katago-bild' : k}`, String(v)])]));
const GESPERRT = [['lokal', undefined, undefined], ['lokal mit Erlaubnis', undefined, 'ja'], ['in einem anderen Workflow', 'true', undefined], ['ohne ausdrückliches Ja', 'true', 'nein']];
/* Das echte Archiv ist in dieser Testdatei gesperrt, auch für ein kaputtes Werkzeug: Ein Lesezugriff auf docs/daten wird notiert und bricht ab */
const ARCHIV = path.join(WURZEL, 'docs', 'daten') + path.sep, zugriffe = [], echtLesen = fs.readFileSync;
fs.readFileSync = (datei, ...rest) => { const p = path.resolve(String(datei)); if (p.startsWith(ARCHIV)) { zugriffe.push(path.relative(WURZEL, p)); throw new Error('Archivzugriff im Test'); } return echtLesen(datei, ...rest); };
/* Zahlen auf 10⁻¹² gleich, alles andere genau, und auf beiden Seiten dieselben Felder */
function gleicht(ist, soll, wo) {
  if (typeof soll === 'number' && typeof ist === 'number') return pruefeNah(ist, soll, 1e-12, wo);
  if (soll === null || typeof soll !== 'object' || ist === null || typeof ist !== 'object') return pruefeGleich(ist, soll, wo);
  pruefeListe(Object.keys(ist).sort(), Object.keys(soll).sort(), `Felder von ${wo}`);
  for (const k of Object.keys(soll)) gleicht(ist[k], soll[k], `${wo}.${k}`);
}
/* Meldung, mit der f abbricht, oder null */
const wirft = f => { try { f(); return null; } catch (e) { return e; } };

/* ── Künstliche Daten ───────────────────────────────────────────────────── */
/* Grenzen aus Nachtrag 3. Die Prüfungen gehen je einmal knapp darüber und knapp darunter, der Doc-Test vergleicht sie mit dem Wortlaut. */
const GRENZE = {rundung: 1e-12, niveau: 1e-9, beitraege: 1e-12, startgewichte: 1e-9}, RESERVE = 10, ABSTUERZE = 2;
const ZEITEN = [80, 120, 160, 200], MINDESTENS = {spaet: 1000, frueher: 300, gemeinsam: 100}, roh = einmal(E.rohsatz), WELTEN = Object.keys(E.WELTEN);
const auswerten = (W, d, konfig = KLEIN) => W.B.auswerten(d, d.bekannt, {commit: COMMIT, werkzeug: WERKZEUG, konfig, lauf: '7'});
function gueltig(W, welt) { const a = auswerten(W, roh(welt)); pruefe(a.gueltig, `Welt ${welt} ist ungültig: ${a.gruende.slice(0, 3).join(' | ')}`); return a; }

/* ── Zweite Rechnung ────────────────────────────────────────────────────── */
/* Das ganze Ergebnis noch einmal aus den Rohdaten, so schlicht wie möglich und ohne ein Modul der Messung.
   Gruppen: Hier steht, was die Attrappe absichtlich gleich anfangen lässt. Alle anderen Partien sind allein oder mit ihrem Farbpaar eine Gruppe. */
const QUELLE = {s: 'selbstspiel', g: 'gnugo', f: 'fuego'}, NAME = {s: 'Selbstspiel', g: 'gegen GNU Go', f: 'gegen Fuego'};
const GRUPPE = {s5005: 's5004', g800003: 's5006', g800004: 's5006', g800009: 'g800007', g800010: 'g800007', f900005: 'f900001', f900006: 'f900001'};
const gruppeVon = p => GRUPPE[p.name] || (p.q === 's' || p.nr % 2 ? p.name : p.name.replace(/\d+/, n => n - 1)), gruppen = new Map(E.spiele(KLEIN).map(p => [p.name, gruppeVon(p)]));
const gruppenListe = Object.fromEntries(Object.entries(QUELLE).map(([q, name]) => [name, [...new Set(gruppen.values())].filter(g => g[0] === q)]));
/* Je Ziehung und Herkunft so viele Gruppen mit Zurücklegen, wie es gibt: Map Gruppe → wie oft */
const ziehungen = einmal(n => {
  const Z = reihe(n, () => new Map());
  for (const [name, l] of Object.entries(gruppenListe)) { const los = mulberry32(M.seed32(`bewertung/bootstrap/eigene-freiheiten/${name}`)); for (const z of Z) for (let i = 0; i < l.length; i++) { const g = l[Math.floor(los() * l.length)]; z.set(g, (z.get(g) || 0) + 1); } }
  return Z;
});
const quantil = (l, p) => { const h = (l.length - 1) * p, i = Math.floor(h); return i + 1 < l.length ? l[i] + (h - i) * (l[i + 1] - l[i]) : l[i]; };
/* m: {n, wert, ziehung}. Eine ungültige Ziehung (NaN) zählt unten als kleinster und oben als größter Wert, ab α/2 davon gibt es kein Intervall. */
function fertig(m, niveau = 95) {
  const rand = (100 - niveau) / 200, ungueltig = m.ziehung.filter(Number.isNaN).length, mitErsatz = x => m.ziehung.map(v => Number.isNaN(v) ? x : v).sort((a, b) => a - b);
  return {n: m.n, wert: m.wert, niveau, ci: ungueltig >= rand * m.ziehung.length ? null : [quantil(mitErsatz(-Infinity), rand), quantil(mitErsatz(Infinity), 1 - rand)], ungueltig};
}
/* Mittel über [{gruppe, x}], je Ziehung mit der Häufigkeit der Gruppe gewichtet */
const masse = Z => faelle => ({n: faelle.length, wert: faelle.length ? mittel(faelle.map(f => f.x)) : null, ziehung: Z.map(z => { let o = 0, u = 0; for (const f of faelle) { const g = z.get(f.gruppe) || 0; o += g * f.x; u += g; } return u ? o / u : NaN; })});
const verrechne = (f, n, ...l) => ({n, wert: f(...l.map(m => m.wert)), ziehung: l[0].ziehung.map((_, i) => f(...l.map(m => m.ziehung[i])))});
const BEWERTER = {heute: d => d.x, ersetzt: d => d.x - d.L + d.c, verschoben: d => d.x - d.c, weggelassen: d => d.x - d.L, einmal: d => d.x - d.L - d.G + 3 * (d.frei - d.freiGegner)};
const treffer = (w, p) => w[p.gut] > w[p.schlecht] ? 1 : w[p.gut] === w[p.schlecht] ? 0.5 : 0, art = ketten => ketten > 1 ? 'v' : ketten ? 'a' : 'l', V = p => /^(av|lv)$/.test(p.art), R = p => !V(p), GLEICH = p => p.art[0] === p.art[1];
/* Eine Entscheidung: Paare nach KataGo und je Messung und Bewerter eine Zahl je Kandidat (ordnung) und das mittlere Q */
function lies(r, e) {
  const z = r.zeilen.find(x => x.id === e.id); if (!z.kandidaten) return null;
  const k = z.kandidaten, brett = r.stelle(e).brett, kg = k.map(c => { const a = z.katago[c.feld]; return a.fehler ? NaN : (e.amZug === 1 ? 1 : -1) * a.scoreLead; }), ketten = k.map(c => kettenNeben(brett, c.feld, e.amZug)), paare = [];
  kg.forEach((a, i) => kg.forEach((b, j) => { if (a - b >= 2) paare.push({gut: i, schlecht: j, art: [art(ketten[i]), art(ketten[j])].sort().join(''), gutVerbindet: ketten[i] > 1}); }));
  const saetze = {C3: k.map(c => c.roll.heute.map((x, j) => ({x, L: c.roll.teile[2][j], G: c.roll.teile[3][j], frei: c.roll.einmal[0][j], freiGegner: c.roll.einmal[1][j]}))), B: k.map(c => [{x: c.nach.heute, L: c.nach.teile[2], G: c.nach.teile[3], frei: c.nach.einmal[0], freiGegner: c.nach.einmal[1]}])};
  const w = Object.fromEntries(Object.entries(saetze).map(([m, s]) => {
    const c = mittel(s.flat().map(d => d.L)), vorher = Object.fromEntries(Object.entries(BEWERTER).map(([b, f]) => [b, s.map(l => l.map(d => f({...d, c})))])), q = Object.fromEntries(Object.entries(vorher).map(([b, l]) => [b, l.map(v => mittel(v.map(x => Math.tanh(x / 200))))]));
    return [m, {q, ordnung: {...(m === 'B' ? Object.fromEntries(Object.entries(vorher).map(([b, l]) => [b, l.map(v => v[0])])) : q), teil: s.map(l => mittel(l.map(d => d.L)))}}];
  }));
  return {id: e.id, t: e.t, q: e.q, amZug: e.amZug, gruppe: gruppen.get(e.name), arten: ketten.map(art), paare, kg, w, abgelehnt: k.filter((_, i) => Number.isNaN(kg[i])).map(c => `${e.id} ${M.zuGtp(c.feld)}`)};
}
function groessenZweitens(liste, messung) {
  const mass = masse(ziehungen(KLEIN.ziehungen)), mitPaar = liste.filter(e => e.paare.length), spaet = mitPaar.filter(e => e.t === 200), w = e => e.w[messung].ordnung, bei = (l, f) => mass(l.map(e => ({gruppe: e.gruppe, x: f(e)})));
  const quote = (e, b, passt = () => true) => mittel(e.paare.filter(passt).map(p => treffer(w(e)[b], p))), D = (l, b, passt = () => true) => bei(l.filter(e => e.paare.some(passt)), e => quote(e, b, passt) - quote(e, 'heute', passt));
  const d = Object.fromEntries(ZEITEN.map(t => [t, D(mitPaar.filter(e => e.t === t), 'ersetzt')])), vier = ZEITEN.map(t => d[t]);
  const zeiten = ZEITEN.map(t => {
    const l = mitPaar.filter(e => e.t === t), [ersetzt, verschoben, weggelassen, einmalig] = ['ersetzt', 'verschoben', 'weggelassen', 'einmal'].map(b => D(l, b));
    return {t, entscheidungen: l.length, paare: summe(l.map(e => e.paare.length)), heute: fertig(bei(l, e => quote(e, 'heute'))), teil: fertig(bei(l, e => quote(e, 'teil'))), ersetzt: fertig(ersetzt), verschoben: fertig(verschoben), weggelassen: fertig(weggelassen), einmal: fertig(einmalig),
      rest: fertig(verrechne((a, b) => a - b, l.length, weggelassen, verschoben)), niveau: Object.fromEntries(Object.keys(BEWERTER).map(b => [b, mittel(l.map(e => mittel(e.w[messung].q[b])))]))};
  });
  const vergleich = (b, erste, gegen) => { const l = spaet.filter(e => e.paare.some(erste) && e.paare.some(gegen)), x = (e, passt) => quote(e, b, passt) - quote(e, 'heute', passt); return {K: fertig(bei(l, e => x(e, erste) - x(e, gegen)), 97.5), D: fertig(bei(l, e => x(e, erste)), 97.5)}; };
  const beitrag = (name, passt) => ({art: name, ...fertig(bei(spaet, e => summe(e.paare.filter(passt).map(p => treffer(w(e).ersetzt, p) - treffer(w(e).heute, p))) / e.paare.length))}), hat = a => p => p.art === a;
  return {zeiten, frage2: fertig(verrechne((a, b, c, x) => x - (a + b + c) / 3, Math.min(...vier.map(m => m.n)), ...vier), 97.5), gesamt: fertig(verrechne((...x) => summe(x) / 4, summe(vier.map(m => m.n)), ...vier)),
    vergleiche: {K: vergleich('ersetzt', V, R), K_verb: vergleich('ersetzt', hat('av'), GLEICH), K_lose: vergleich('ersetzt', hat('al'), GLEICH)}, einmal: vergleich('einmal', V, R),
    beitraege: [beitrag('verbindend gegen angeschlossen', hat('av')), beitrag('verbindend gegen lose', hat('lv')), beitrag('angeschlossen gegen lose', hat('al')), beitrag('gleiche Art', GLEICH)],
    teile: {V: fertig(D(spaet, 'ersetzt', V)), R: fertig(D(spaet, 'ersetzt', R)), 'V⁺': fertig(D(spaet, 'ersetzt', p => V(p) && p.gutVerbindet)), 'V⁻': fertig(D(spaet, 'ersetzt', p => V(p) && !p.gutVerbindet))},
    teilgruppen: ZEITEN.flatMap(t => [...Object.entries(NAME).map(([q, n]) => [n, e => e.q === q]), ['Schwarz am Zug', e => e.amZug === 1], ['Weiß am Zug', e => e.amZug === 2]].map(([name, passt]) => ({t, name, ...fertig(D(mitPaar.filter(e => e.t === t && passt(e)), 'ersetzt'))})))};
}
/* Die acht Folgen, wie sie in §5 stehen: [Ergebnis, Folge] */
const FOLGEN = DOC.split('### Was aus dem Ergebnis folgt')[1].split('\n## ')[0].split('\n').filter(z => /^\| /.test(z)).slice(1).map(z => z.split(' | ').map(x => x.replace(/^\| | \|$/g, '')));
/* Lesarten nach §5, ein zweites Mal aufgeschrieben. Rückgabe ohne die Gründe. */
const lesartZweitens = ci => { const [u, o] = ci.map(x => 100 * x); return u >= 2 ? 'trifft zu, mindestens 2 Prozentpunkte belegt' : u > 0 ? o >= 2 ? 'trifft zu, Größe offen' : 'trifft zu, aber kleiner als 2 Prozentpunkte' : o < 2 ? 'trifft nicht zu' : 'offen'; }, ja = l => /^trifft zu/.test(l || '');
function urteileZweitens(g, min) {
  const n = t => g.zeiten.find(z => z.t === t).entscheidungen, d = t => g.zeiten.find(z => z.t === t).ersetzt, viele = [80, 120, 160].every(t => n(t) >= min.frueher) && n(200) >= min.spaet, lies = (m, genug) => genug && m.ci ? lesartZweitens(m.ci) : 'offen', ueber = m => !!m.ci && m.ci[0] > 0;
  const frage1 = lies(d(200), n(200) >= min.spaet), {K, K_verb, K_lose} = g.vergleiche, belegt = x => x.K.n < min.gemeinsam || !x.K.ci || !x.D.ci ? null : ueber(x.K) && ueber(x.D), frage2 = ja(frage1) ? lies(g.frage2, viele) : null;
  let frage3 = ja(frage1) ? lies(K.K, K.K.n >= min.gemeinsam) : null; if (ja(frage3) && !ueber(K.D)) frage3 = 'offen';
  const zusaetze = !ja(frage3) ? [] : [...(belegt(K_verb) ? [] : ['Verbinden ist nicht von losen Steinen getrennt']), ...(belegt(K_lose) === null ? ['Ob auch lose Steine beitragen, ist nicht geprüft'] : belegt(K_lose) ? ['Auch lose Steine tragen bei'] : [])];
  const wache = [g.gesamt, d(80), d(120), d(160)], sicherheit = !viele ? 'offen' : wache.some(m => m.ci && m.ci[1] < 0) ? 'verletzt' : wache.every(m => m.ci) && 100 * g.gesamt.ci[0] > -2 ? 'erfüllt' : 'offen', getrennt = !zusaetze.includes('Verbinden ist nicht von losen Steinen getrennt');
  const gilt = [frage1 === 'trifft nicht zu', frage1 === 'offen', /kleiner/.test(frage1), ja(frage1) && !ja(frage3), ja(frage3) && !getrennt, ja(frage3) && getrennt, ja(frage1) && !ja(frage2), sicherheit !== 'erfüllt'];
  return {frage1, frage2, frage3, zusaetze, sicherheit, folgen: FOLGEN.filter((_, i) => gilt[i]).map(([ergebnis, folge]) => ({ergebnis, folge}))};
}
/* Urteile des Werkzeugs in derselben Form */
const ohneGruende = u => ({frage1: u.frage1.lesart, frage2: u.frage2 && u.frage2.lesart, frage3: u.frage3 && u.frage3.lesart, zusaetze: u.zusaetze, sicherheit: u.sicherheit.lesart, folgen: u.folgen});
function zweitens(r) {
  const alle = r.plan.uebrig.map(e => lies(r, e)), liste = alle.filter(Boolean), mitPaar = liste.filter(e => e.paare.length), spaet = liste.filter(e => e.t === 200), C3 = groessenZweitens(liste, 'C3'), B = groessenZweitens(liste, 'B');
  const kandidaten = a => summe(spaet.map(e => e.arten.filter(x => x === a).length)), paare = passt => spaet.flatMap(e => e.paare.filter(passt)), mitArt = (...l) => spaet.filter(e => l.every(passt => e.paare.some(passt))).length, hat = a => p => p.art === a;
  const maschinen = l => l.map(k => ({teil: k.teil, ...k.umgebung})), gesucht = l => ({gelost: l.length, mitSuche: l.filter(id => r.zeilen.find(z => z.id === id).kandidaten).length});
  return {commit: COMMIT, stand: M.STAND, lauf: '7', umgebung: {partien: maschinen(r.koepfe), rechnen: maschinen(r.metas)}, gueltig: true, gruende: [],
    umfang: {partien: KLEIN.partien, geplant: 96, benutzt: liste.length, mitPaar: mitPaar.length, urteile: summe(liste.map(e => e.kg.length)), ziehungen: KLEIN.ziehungen, gruppen: Object.fromEntries(Object.entries(gruppenListe).map(([n, l]) => [n, l.length])), geduldeteAbstuerze: ABSTUERZE, gegenprobe: gesucht(r.plan.gegenprobe), farbtausch: gesucht(r.plan.farbtausch)},
    ausfaelle: [...r.plan.ausfaelle, ...r.plan.uebrig.filter((_, i) => !alle[i]).map(e => ({id: e.id, grund: 'ohne Suche: Pass vor der Suche'}))],
    /* Jede Partie mit einem Absturz von GNU Go, Befehl und Ursache aus dem Wortlaut */
    abstuerze: r.partien.filter(p => p.laufProtokoll && p.laufProtokoll.abstuerze.length).map(p => { const {seed, zuege, meldung} = p.laufProtokoll.abstuerze[0], [befehl, rest] = meldung.slice('GNU Go: '.length).split(' → '); return {partie: p.partie, nr: p.nr, seed, zuege, befehl, ursache: rest.slice(rest.indexOf('(') + 1, rest.indexOf(')')), neustart: seed + 7919, wiederholt: p.abgebrochen !== undefined}; }),
    abgelehnt: liste.flatMap(e => e.abgelehnt), wiederholung: {n: KLEIN.wiederholung, betrag: 0.25}, C3, B,
    zugarten: {entscheidungen: spaet.length, kandidaten: {verbindend: kandidaten('v'), angeschlossen: kandidaten('a'), lose: kandidaten('l')}, paare: {'verbindend gegen angeschlossen': paare(hat('av')).length, 'verbindend gegen lose': paare(hat('lv')).length, 'angeschlossen gegen lose': paare(hat('al')).length, 'gleiche Art': paare(GLEICH).length},
      mit: {Paar: mitArt(() => true), V: mitArt(V), R: mitArt(R), 'V und R': mitArt(V, R), K_verb: mitArt(hat('av'), GLEICH), K_lose: mitArt(hat('al'), GLEICH)}, verbindenderBesser: {paare: paare(V).length, besser: paare(p => V(p) && p.gutVerbindet).length}},
    urteile: urteileZweitens(C3, KLEIN.mindestens)};
}
/* abgestuerzt: Zwei Partien fehlen, weil GNU Go darin zweimal an derselben Stelle abstürzt. Beide gehören zu Farbpaaren, an denen sonst nichts besonders ist. */
const zweite = einmal(welt => zweitens(roh(welt))), abgestuerzt = einmal(() => E.rohsatz('verbinden', KLEIN, undefined, ['g800012', 'f900012']));

/* ── Prüfungen: Plan ────────────────────────────────────────────────────── */
/* Bild um ein leeres Feld +: X eigene, O gegnerische Steine; + liegt auf K10 */
function stellung(bild) {
  const brett = new Uint8Array(361), zeilen = bild.split('/'), oben = zeilen.findIndex(z => z.includes('+')), links = zeilen[oben].indexOf('+');
  zeilen.forEach((z, j) => [...z].forEach((c, i) => { if ('XO'.includes(c)) brett[19 * (9 + j - oben) + 9 + i - links] = c === 'X' ? 1 : 2; }));
  return {brett, feld: 19 * 9 + 9};
}
/* Künstliche Partie der Attrappe und ihr Eintrag im Spielplan */
const spiel = name => E.spiele(KLEIN).find(p => p.name === name), eintrag = (W, name) => W.P.spielplan(KLEIN).find(p => p.partie === name), partieVon = name => structuredClone(roh('zufall').partien.find(p => p.partie === name));
const PLAN = {
spielplan: ['Spielplan: 1 200 Partien mit den Seeds aus §3, je zwei Entscheidungen, Farben und Zeitpunkte gleich verteilt', W => {
  for (const k of [KLEIN, W.P.KONFIG]) {
    const soll = E.spiele(k), plan = W.P.spielplan(k); pruefeListe(plan.map(p => [p.partie, p.quelle, p.nr, p.seed, p.ki]), soll.map(p => [p.name, p.q, p.nr, p.seed, p.weiss ? 2 : 1]), 'Spielplan');
    pruefeListe(plan.flatMap(W.P.entscheidungenVon).map(e => [e.id, e.partie, e.quelle, e.t, e.halbzug, e.amZug]), E.entscheidungen(k).map(e => [e.id, e.name, e.q, e.t, e.halbzug, e.amZug]), 'Entscheidungen');
  }
  /* §3 im Wortlaut: Zahl der Partien und Seeds */
  const {partien, seeds} = W.P.KONFIG, ende = String(seeds.s + partien.s - 1); for (const z of [`| Selbstspiel | ${partien.s} | ${seeds.s} bis ${ende} |`, `| gegen GNU Go Stufe 1 | ${partien.g}, Farben wechseln | ${seeds.g} |`, `| gegen Fuego mit 100 Spielen je Zug | ${partien.f}, Farben wechseln | ${seeds.f} |`]) pruefe(DOC.includes(z), `§3: ${z}`);
  const {mindestens, ziehungen: n, ohneUrteil, wiederholungPunkte, farbtausch, gegenprobe, wiederholung, reserve, simulationen, maxZuege, abstuerze} = W.P.KONFIG; pruefeListe([simulationen, maxZuege, mindestens, n, ohneUrteil, wiederholungPunkte, farbtausch, gegenprobe, wiederholung, reserve, abstuerze], [120, 600, MINDESTENS, 10000, 0.05, 1, 100, 100, 20, RESERVE, ABSTUERZE], 'Umfang nach §3, §5 und §9');
  const ids = W.P.spielplan().flatMap(W.P.entscheidungenVon); pruefeListe([80, 120, 160, 200].map(t => [1, 2].map(f => ids.filter(e => e.t === t && e.amZug === f).length)), [[200, 200], [200, 200], [200, 200], [600, 600]], 'je zur Hälfte Schwarz und Weiß');
}],
teile: ['Jobs: jede Partie genau einmal, je Herkunft ein Block, je Job 30, 15 und 15', W => {
  const plan = W.P.spielplan(), t = reihe(W.P.KONFIG.teile, i => W.P.partienTeil(i)); for (const q of ['s', 'g', 'f']) { pruefeListe(t.flatMap(x => x[q].map(p => p.partie)), plan.filter(p => p.quelle === q).map(p => p.partie), `Herkunft ${q}`); pruefeListe([...new Set(t.map(x => x[q].length))], [q === 's' ? 30 : 15], `je Job, ${q}`); }
  pruefeListe(reihe(KLEIN.teile, i => W.P.partienTeil(i, KLEIN)).map(x => [x.s.length, x.g[0].nr, x.f[2].nr]), [[6, 1, 3], [6, 4, 6], [6, 7, 9], [6, 10, 12]], 'kleiner Plan');
}],
zahlen: ['Regel 3: Farben und Zeitpunkte, getrennt aus den Kennungen gezählt', W => {
  const ids = E.entscheidungen(W.P.KONFIG).map(e => e.id), ohne = f => { const l = [...ids]; f(l); return W.P.pruefeZahlen(l); }; pruefeListe([W.P.pruefeZahlen(ids), W.P.pruefeZahlen(E.entscheidungen(KLEIN).map(e => e.id), KLEIN)], [[], []], 'vollständig');
  pruefeListe(ids.slice(0, 2), ['s29900000-81', 's29900000-201'], 'erste Partie');
  pruefeListe(ohne(l => l.splice(1, 1)), ['Regel 3: 299 statt 300 Entscheidungen, s bei 200, Weiß am Zug'], 'eine fehlt'); pruefeListe(ohne(l => { l[0] = 's29900000-80'; }), ['Regel 3: 101 statt 100 Entscheidungen, s bei 80, Schwarz am Zug', 'Regel 3: 99 statt 100 Entscheidungen, s bei 80, Weiß am Zug'], 'falsche Farbe');
  pruefeListe(ohne(l => { l[0] = 's29900000-121'; }), ['Regel 3: 99 statt 100 Entscheidungen, s bei 80, Weiß am Zug', 'Regel 3: 101 statt 100 Entscheidungen, s bei 120, Weiß am Zug'], 'anderer Zeitpunkt'); pruefeListe(ohne(l => { l[0] = 'g24400301-81'; }), ['Regel 3: 99 statt 100 Entscheidungen, s bei 80, Weiß am Zug', 'Regel 3: 51 statt 50 Entscheidungen, g bei 80, Weiß am Zug'], 'andere Herkunft'); pruefeListe(ohne(l => { l[0] = 's29900000-101'; }).at(-1), 'Regel 3: 1 statt 0 Entscheidungen, s bei 100, Weiß am Zug', 'fremder Zeitpunkt');
  const leer = W.P.pruefeZahlen([], KLEIN); pruefeListe([leer.length, leer[0]], [24, 'Regel 3: 0 statt 4 Entscheidungen, s bei 80, Schwarz am Zug'], 'gar keine');
  /* Die siebte Partie hat Farbe und Zeitpunkt der ersten: Die Zahlen stimmen, nur die Kennung ist doppelt */
  pruefeListe(ohne(l => { l[0] = l[12]; }), ['Regel 3: eine Entscheidung steht doppelt im Plan'], 'doppelt');
}],
partie: ['Regel 2: Jede Bedingung aus §3 einzeln verletzt, je Herkunft, dazu Zugfolge und Ende der Partie', W => {
  const r = roh('zufall'), fehlerVon = (name, f = () => {}) => { const p = partieVon(name); f(p); return W.P.pruefePartie(p, eintrag(W, name), KLEIN).fehler; };
  for (const p of r.partien) pruefeListe(W.P.pruefePartie(p, eintrag(W, p.partie), KLEIN).fehler, [], `${p.partie} unverändert`);
  /* Simulationen: eine Angabe je Zug der KI, im Selbstspiel für beide Farben. Jede dieser Partien endet mit einem Pass je Seite. */
  const simulationen = (q, wo, passe) => [['eine Suche mit 119', l => { l[7] = 119; }], ['eine Suche mit 121', l => { l[7] = 121; }], ['eine Suche mit 0', l => { l[7] = 0; }], ['erster Stein ohne Suche', l => { l[0] = null; }], ['ein Stein ohne Suche', l => { l[7] = null; }], ['letzter Stein ohne Suche', l => { l[l.length - passe - 1] = null; }],
    ['keine einzige Suche', l => { l.fill(null); }], ['Pass mit Simulationen', l => { l[l.length - 1] = 120; }], ['eine Angabe fehlt', l => { l.pop(); }], ['eine Angabe zu viel', l => { l.push(null); }], ['Zahlen als Text', l => { l[7] = '120'; }]].map(([was, f]) => [q, was, p => f(wo(p).sims)]).concat([[q, 'Simulationen fehlen', p => { delete wo(p).sims; }]]).map(x => [...x, /^nicht jeder Stein der KI hat 120 Simulationen und jeder Pass keine$/]);
  /* Ein Absturz von GNU Go in einer fertigen Partie: genau einer je Neustart, er gehört zu dieser Partie und passt zu ihrer Zugfolge */
  const stuerze = q => {
    const einer = (p, a) => { p.neustarts = 1; p.laufProtokoll.abstuerze = [E.absturz(spiel(q), 0, a)]; return p.laufProtokoll.abstuerze[0]; };
    return [...[['Neustart ohne Absturz', p => { p.neustarts = 1; }], ['Zahl der Neustarts fehlt', p => { delete p.neustarts; }], ['Absturz ohne Neustart', p => { p.laufProtokoll.abstuerze = [E.absturz(spiel(q))]; }], ['unlesbarer Absturz ohne Neustart', p => { p.laufProtokoll.abstuerze = [{}]; }], ['Abstürze fehlen', p => { delete p.laufProtokoll.abstuerze; }], ['zwei Neustarts', p => { p.neustarts = 2; p.laufProtokoll.abstuerze = [0, 1].map(i => E.absturz(spiel(q), i)); }],
      ['Absturz mit fremdem Seed', p => { einer(p).seed++; }], ['Absturz ohne Zahl der Züge', p => { delete einer(p).zuege; }], ['Absturz ohne Wortlaut', p => { delete einer(p).meldung; }], ['Absturz ohne Ursache', p => { einer(p).meldung = 'GNU Go: genmove B → ? illegal move'; }]].map(x => [q, ...x, /^Abstürze und Neustarts von GNU Go passen nicht zusammen$/]),
    ...[['zwei Züge später', p => [9, `play W ${p.zuege[7]}`]], ['mit einem anderen Zug', p => [7, `play W ${p.zuege[9]}`]]].map(([was, f]) => [q, `Absturz ${was}`, p => { const [zuege, befehl] = f(p); einer(p, {zuege, befehl}); }, /^Absturz von GNU Go passt nicht zur Zugfolge$/])];
  };
  /* [Partie, Name, verändere, Muster]; genau ein Grund */
  const beide = q => [['Herkunft', p => { p.quelle = 'x'; }, /^quelle ist "x" statt "[sgf]"$/], ['Nummer', p => { p.nr++; }, /^nr ist/], ['Seed', p => { p.seed++; }, /^seed ist/], ['Aufgabe', p => { p.aufgabe = 'S'; }, /^aufgabe ist/]].map(x => [q, ...x]), wieFremd = q => [...beide(q), ...[['Stufe', p => { p.stufe = 2; }, /^stufe ist 2 statt 1$/], ['Simulationen', p => { p.ki.mctsFixedSims = 240; }, /^ki ist/], ['Aufgabe an', p => { p.ki.resignEnabled = 1; }, /^ki ist/], ['weiterer Schalter', p => { p.ki.resignKomi = 1; }, /^ki ist/], ['Farbe', p => { p.wirFarbe = p.wirFarbe === 'S' ? 'W' : 'S'; }, /^wirFarbe ist/],
    /* Mit jedem dieser Zusätze zieht nicht mehr allein die KI mit festen Einstellungen */
    ...['kiStufen', 'orakel', 'orakelZug', 'kandidatenOrakel'].map(x => [`Zusatz ${x}`, p => { p[x] = {}; }, new RegExp(`^${x} ist \\{\\} statt undefined$`)]), ['Vorgabesteine', p => { p.vorgabeSteine = ['D4', 'Q16']; }, /^vorgabeSteine ist \["D4","Q16"\] statt \[\]$/],
    ['Vorgabe', p => { p.vorgabe = 2; }, /^vorgabe ist/], ['Komi', p => { p.komi = 6.5; }, /^komi ist 6.5 statt 7.5$/], ['Beginn', p => { p.beginnt = 'W'; }, /^beginnt ist/], ['Gegner darf aufgeben', p => { p.gnugoDarfAufgeben = true; }, /^gnugoDarfAufgeben ist/], ['Mittel der Simulationen', p => { p.simsMittel = 119.9; }, /^simsMittel ist/], ['Mittel fehlt', p => { p.simsMittel = null; }, /^simsMittel ist null/],
    ['Zahl der Züge', p => { p.zuegeAnzahl--; }, /^\d+ Züge statt \d+$/], ['Zug auf ein besetztes Feld', p => { p.zuege[4] = p.zuege[3]; }, /^Halbzug 5: \w+ ist besetzt$/], ['eigene Gefangene', p => { p.gefangen.wir++; }, /^Gefangene am Ende/], ['gegnerische Gefangene', p => { p.gefangen.gegner++; }, /^Gefangene am Ende/], ['Gefangene vertauscht', p => { p.gefangen = {wir: p.gefangen.gegner, gegner: p.gefangen.wir}; }, /^Gefangene am Ende/], ['Gefangene fehlen', p => { delete p.gefangen; }, /^Gefangene am Ende/]].map(x => [q, ...x]), ...simulationen(q, p => p.laufProtokoll, 1), ...stuerze(q)];
  const faelle = [...simulationen('s5000', p => p, 2), ...beide('s5000'), ...[['Parameter', p => { p.paramsHash = 'd'.repeat(64); }, /^paramsHash ist/], ['Schalter A', p => { p.konfig.A = 'mctsFixedSims=120'; }, /^konfig ist/], ['Schalter B', p => { p.konfig.B += ',resignKomi=1'; }, /^konfig ist/], ['Budget', p => { p.konfig.budgetMs = 300; }, /^konfig ist/], ['Komi', p => { p.konfig.komi = 6.5; }, /^konfig ist/], ['Modus', p => { p.konfig.modus = 'schnell'; }, /^konfig ist/], ['nicht abgeschlossen', p => { p.konfig.abgeschlossen = false; }, /^konfig ist/],
      ['Endbrett', p => { p.brett = 'x'; }, /^Endbrett passt nicht/], ['Gefangene Schwarz', p => { p.gefangen.S++; }, /^Gefangene am Ende/], ['Gefangene Weiß', p => { p.gefangen.W--; }, /^Gefangene am Ende/], ['Gefangene fehlen', p => { delete p.gefangen; }, /^Gefangene am Ende/],
      ['Zugfolge fehlt', p => { delete p.zuege; }, /^Zugfolge fehlt$/], ['Zug unlesbar', p => { p.zuege[4] = 'Z99'; }, /^Zug „Z99“ unlesbar$/], ['Zug auf ein besetztes Feld', p => { p.zuege[4] = p.zuege[3]; }, /^Halbzug 5: \w+ ist besetzt$/], ['abgebrochen', p => { p.abgebrochen = 'GNU Go antwortet nicht'; }, /^abgebrochen \(GNU Go antwortet nicht\), kein nachgewiesen wiederholter Absturz von GNU Go$/]].map(x => ['s5000', ...x]),
    ...wieFremd('g800001'), ['g800001', 'fremder Gegner', p => { p.gegner = {name: 'fuego'}; }, /^gegner ist/], ...wieFremd('f900002'), ['f900002', 'Fuego mit 200 Spielen', p => { p.gegner.spiele = 200; }, /^gegner ist/], ['f900002', 'Gegner fehlt', p => { delete p.gegner; }, /^gegner ist undefined/], ['f900002', 'anderer Schiedsrichter', p => { p.gegner.schiedsrichterStufe = 10; }, /^gegner ist/]];
  for (const [name, was, f, muster] of faelle) { const l = fehlerVon(name, f); pruefe(l.length === 1 && muster.test(l[0]), `${name}, ${was}: ${l.join(' | ') || 'kein Fehler'}`); }
  for (const name of ['g800001', 'f900002']) {
    pruefeListe(fehlerVon(name, p => { delete p.laufProtokoll; }), ['Abstürze und Neustarts von GNU Go passen nicht zusammen', 'nicht jeder Stein der KI hat 120 Simulationen und jeder Pass keine'], `${name}, Protokoll fehlt`);
    /* Nach einem einzelnen Absturz spielt GNU Go weiter, gleich aus welcher Ursache. Die Partie ist vollständig und zählt. */
    const p = partieVon(name), n = 7, befehl = E.befehle(spiel(name), p.zuege.map(M.vonGtp)).find(x => x[0] === n)[1]; p.neustarts = 1; p.laufProtokoll.abstuerze = [E.absturz(spiel(name), 0, {zuege: n, befehl, ursache: 'code 1, signal null'})]; const {fehler, absturz} = W.P.pruefePartie(p, eintrag(W, name), KLEIN); pruefeListe([fehler, absturz], [[], {seed: spiel(name).seed, zuege: n, befehl, ursache: 'code 1, signal null'}], `${name}, ein Neustart`);
  }
  /* Eine Stellung kehrt wieder: Der Gegner darf das, weil gnugo-duell.js seine Züge so annimmt. Die KI hält Superko ein, im Selbstspiel also beide Farben. */
  const wieder = (name, vorweg, felder = E.WIEDERHOLT) => W.P.pruefePartie(E.partie(E.spiele(KLEIN).find(p => p.name === name), [...vorweg, ...felder, -1, -1]), eintrag(W, name), KLEIN).fehler, S_ = [], W_ = [202], verstoss = n => [`Halbzug ${n}: B19 wiederholt eine Stellung`];
  pruefeListe([wieder('g800001', S_), wieder('g800002', W_), wieder('f900001', S_), wieder('f900002', W_)], [[], [], [], []], 'der Gegner stellt eine Stellung wieder her');
  pruefeListe([wieder('g800001', W_), wieder('g800002', S_), wieder('f900001', W_), wieder('f900002', S_), wieder('s5000', S_), wieder('s5000', W_)], [10, 9, 10, 9, 9, 10].map(verstoss), 'die KI stellt eine Stellung wieder her');
  /* Das einfache Ko bleibt allen verboten, jeder Herkunft und jeder Farbe. Nach einer Drohung darf zurückgeschlagen werden, dann steht das Brett anders. */
  const alle5 = ['s5000', 'g800001', 'g800002', 'f900001', 'f900002'], beideFarben = felder => alle5.flatMap(name => [S_, W_].map(vorweg => wieder(name, vorweg, felder))), sofort = (n, feld) => [`Halbzug ${n}: ${feld} schlägt im Ko sofort zurück`];
  pruefeListe(beideFarben(E.KO), alle5.flatMap(() => [sofort(9, 'C18'), sofort(10, 'C18')]), 'im Ko sofort zurückgeschlagen'); pruefeListe(beideFarben([...E.KO.slice(0, 8), 300, 301, 21]), reihe(10, () => []), 'im Ko nach einer Drohung zurückgeschlagen');
  /* Hier stellt der Gegner die Stellung vor dem Ko schon vorher einmal wieder her. Es zählt, wann sie zuletzt stand. Das Ko liegt zehn Reihen tiefer. */
  const tiefer = E.KO.map(f => f + 190), spaeter = [...tiefer.slice(0, 7), 300, ...E.WIEDERHOLT, ...tiefer.slice(7)]; pruefeListe([wieder('g800001', S_, spaeter), wieder('g800002', W_, spaeter), wieder('f900001', S_, spaeter), wieder('f900002', W_, spaeter)], [19, 20, 19, 20].map(n => sofort(n, 'C8')), 'im Ko zurückgeschlagen, Stellung schon früher wiedergekehrt');
  /* Ende: zwei Pässe schließen ab, danach darf nichts kommen. Ohne sie zählt nur das Zuglimit. */
  const folge = zuege => { const felder = zuege.map(M.vonGtp), p = E.partie(E.spiele(KLEIN)[0], felder); return W.P.pruefePartie(p, eintrag(W, 's5000'), KLEIN).fehler; }, kurz = (n, l) => W.P.pruefePartie(E.partie(E.spiele(KLEIN)[0], l), eintrag(W, 's5000'), {...KLEIN, maxZuege: n}).fehler, z = partieVon('s5000').zuege, felder = z.map(M.vonGtp), ohnePass = felder.slice(0, -2), ende = /^endet nach \d+ Zügen weder/;
  pruefeListe([folge(z), kurz(ohnePass.length, ohnePass), kurz(ohnePass.length + 2, felder)], [[], [], []], 'zwei Pässe oder Zuglimit'); pruefeListe(folge([...z.slice(0, -4), 'pass', ...z.slice(-3)]), [], 'ein einzelner Pass mitten in der Partie');
  /* Weiß passt mit dem zweiten Zug, Schwarz mit dem fünften: einmal die KI, einmal der Gegner. Nur zu den Zügen der KI gehören Simulationen. */
  pruefeListe(alle5.map(name => wieder(name, [60, -1, 62, 63, -1, 65], [])), reihe(5, () => []), 'beide Seiten passen je einmal mitten in der Partie');
  for (const [was, l] of [['noch ein Zug nach zwei Pässen', folge([...z, 'pass'])], ['zwei Pässe gleich am Anfang', folge(['pass', 'pass', ...z])], ['nur ein Pass', folge(z.slice(0, -1))], ['kein Pass', folge(z.slice(0, -2))], ['über dem Limit', kurz(100, felder)]]) pruefe(l.length === 1 && ende.test(l[0]), `${was}: ${l.join(' | ') || 'kein Fehler'}`);
}],
absturz: ['Regel 2: Ein Abbruch ist nur geduldet, wenn GNU Go nachgewiesen zweimal an derselben Stelle mit einem Speicherfehler abstürzt und bis dahin alles stimmt', W => {
  /* a und b: Angaben zum ersten und zum zweiten Absturz, f verändert den fertigen Datensatz, felder ist die Zugfolge */
  const ruf = (name, a = {}, b = a, f = () => {}, felder = undefined, konfig = KLEIN) => { const p = spiel(name), x = E.abbruch(p, [E.absturz(p, 0, a), E.absturz(p, 1, b)], KLEIN, felder); f(x, p); return [W.P.pruefePartie(x, eintrag(W, name), konfig), x]; }, stelle = (zuege, befehl) => ({zuege, befehl});
  /* GNU Go nimmt den Zug nach n Zügen nicht mehr an */
  const legt = (name, n) => stelle(n, `play ${'BW'[n % 2]} ${M.zuGtp(E.anfang(spiel(name))[n])}`), nimmt = (was, name, n) => [`beim Annehmen eines Zuges ${was}`, name, legt(name, n), legt(name, n)];
  for (const [was, name, soll, ...l] of [['mit Weiß am Zug', 'g800002', stelle(81, 'genmove W')], ['mit Schwarz am Zug', 'g800001', stelle(80, 'genmove B')], ['als Schiedsrichter', 'f900001', stelle(80, 'estimate_score')], nimmt('der KI', 'g800002', 12), nimmt('der KI mit Weiß', 'g800001', 13), nimmt('der KI gegen Fuego', 'f900002', 12), nimmt('von Fuego', 'f900002', 13), ['vor dem ersten Zug', 'g800001', stelle(0, 'genmove B'), {zuege: 0}], ['mit langem Text dahinter, jedes Mal ein anderer', 'g800002', stelle(81, 'genmove W'), {rest: 'x'.repeat(300)}, {rest: 'y'.repeat(300)}]])
    pruefeListe(ruf(name, ...l)[0], {fehler: [], absturz: {seed: spiel(name).seed, ...soll, ursache: 'code null, signal SIGSEGV'}}, `geduldet, ${was}`);
  /* Alles andere bleibt ein Verstoß, jede Bedingung einzeln verletzt */
  const ende = ursache => ({ursache}), kill = ende('code null, signal SIGKILL'), jeder = f => x => { x.laufProtokoll.abstuerze.forEach(f); }, abgelehnt = 'GNU Go: play B D4 → ? illegal move';
  for (const [was, f, a, b] of [['nur ein Absturz', x => { x.laufProtokoll.abstuerze.pop(); }], ['drei Abstürze', (x, p) => { x.laufProtokoll.abstuerze.push(E.absturz(p, 2)); }], ['nach einem Zug mehr', undefined, {zuege: 80}, {zuege: 81}], ['bei einem anderen Befehl', undefined, {befehl: 'genmove W'}, {befehl: 'final_score'}], ['der zweite mit SIGKILL', undefined, {}, kill], ['der erste mit SIGKILL', undefined, kill, {}], ['beide mit SIGKILL', undefined, kill], ['beide mit SIGABRT', undefined, ende('code null, signal SIGABRT')], ['beide mit Exit 1', undefined, ende('code 1, signal null')],
    ['abgelehnter Befehl', x => { x.abgebrochen = abgelehnt; x.laufProtokoll.abstuerze = []; }], ['abgelehnter Befehl nach einem Absturz', x => { x.abgebrochen = abgelehnt; x.laufProtokoll.abstuerze.pop(); }], ['Abbruch aus einem anderen Grund', x => { x.abgebrochen = abgelehnt; }], ['Fuego abgestürzt', x => { jeder(a_ => { a_.meldung = a_.meldung.replaceAll('GNU Go', 'Fuego'); })(x); x.abgebrochen = x.laufProtokoll.abstuerze[1].meldung; }], ['Seed einer anderen Partie', jeder(a_ => { a_.seed++; })], ['zweimal derselbe Seed', x => { x.laufProtokoll.abstuerze[1].seed -= 7919; }], ['Zahl der Züge fehlt', jeder(a_ => { delete a_.zuege; })],
    ['Abstürze fehlen', x => { delete x.laufProtokoll.abstuerze; }], ['Protokoll fehlt', x => { delete x.laufProtokoll; }]])
    for (const name of ['g800002', 'f900001']) { const [r, x] = ruf(name, a, b, f); pruefeListe(r, {fehler: [`abgebrochen (${x.abgebrochen}), kein nachgewiesen wiederholter Absturz von GNU Go`]}, `${name}, ${was}`); }
  const [s, x] = ruf('s5000'); pruefeListe(s, {fehler: [`abgebrochen (${x.abgebrochen}), kein nachgewiesen wiederholter Absturz von GNU Go`]}, 'im Selbstspiel');
  /* Auch nach einem wiederholten Absturz muss bis dahin alles stimmen: Herkunft, Einstellungen, jeder Zug und jede Suche. a: Angaben zu beiden Abstürzen */
  const mit = (name, f, a = {}, felder = undefined, konfig = KLEIN) => ruf(name, a, a, f, felder, konfig)[0], letzter = y => y.laufProtokoll.sims.length - 1, sims = 'nicht jeder Stein der KI hat 120 Simulationen und jeder Pass keine', passt = 'Absturz von GNU Go passt nicht zur Zugfolge';
  for (const [was, f, ...fehler] of [['Herkunft', y => { y.quelle = 'x'; }, /^quelle ist "x" statt "[gf]"$/], ['Nummer', y => { y.nr = 7; }, /^nr ist 7 statt [12]$/], ['Stufe 2', y => { y.stufe = 2; }, 'stufe ist 2 statt 1'], ['Aufgabe an', y => { y.ki.resignEnabled = 1; }, 'ki ist {"mctsFixedSims":120,"resignEnabled":1} statt {"mctsFixedSims":120,"resignEnabled":0}'],
    ['240 Simulationen', y => { y.ki.mctsFixedSims = 240; y.laufProtokoll.sims.fill(240); }, 'ki ist {"mctsFixedSims":240,"resignEnabled":0} statt {"mctsFixedSims":120,"resignEnabled":0}', sims], ['eine Suche mit 119', y => { y.laufProtokoll.sims[7] = 119; }, sims], ['ein Stein ohne Suche', y => { y.laufProtokoll.sims[7] = null; }, sims], ['letzter Stein ohne Suche', y => { y.laufProtokoll.sims[letzter(y)] = null; }, sims],
    ['eine Angabe fehlt', y => { y.laufProtokoll.sims.pop(); }, sims], ['eine Angabe zu viel', y => { y.laufProtokoll.sims.push(120); }, sims], ['keine einzige Angabe', y => { y.laufProtokoll.sims = []; }, sims], ['Simulationen fehlen', y => { delete y.laufProtokoll.sims; }, sims],
    ['Zugfolge fehlt', y => { delete y.zuege; }, 'Zugfolge fehlt'], ['ein Zug zu viel', y => { y.zuege.push('pass'); }, passt], ['ein Zug fehlt', y => { y.zuege.pop(); }, passt], ['Zug auf ein besetztes Feld', y => { y.zuege[4] = y.zuege[3]; }, /^Halbzug 5: \w+ ist besetzt$/], ['Zug unlesbar', y => { y.zuege[4] = 'Z99'; }, 'Zug „Z99“ unlesbar'],
    ['Zug in einer Liste', y => { y.zuege[4] = [y.zuege[4]]; }, 'Zugfolge fehlt'], ['Stufe 2 und Zugfolge fehlt', y => { y.stufe = 2; delete y.zuege; }, 'stufe ist 2 statt 1', 'Zugfolge fehlt'], ['Stufe 2 und ein Zug zu viel', y => { y.stufe = 2; y.zuege.push('pass'); }, 'stufe ist 2 statt 1', passt]])
    for (const name of ['g800002', 'f900001']) { const {fehler: l, ...rest} = mit(name, f); pruefe(l.length === fehler.length && l.every((x, i) => fehler[i] instanceof RegExp ? fehler[i].test(x) : x === fehler[i]), `${name}, ${was}: ${l.join(' | ') || 'kein Fehler'}`); pruefeListe(rest, {}, `${name}, ${was}: gilt trotzdem als geduldet`); }
  /* Auch der Zug, den GNU Go nicht mehr annahm, muss regelgerecht sein */
  const besetzt = M.zuGtp(E.anfang(spiel('f900002'))[0]); pruefeListe(mit('f900002', undefined, stelle(12, `play B ${besetzt}`)), {fehler: [`Halbzug 13: ${besetzt} ist besetzt`]}, 'nicht angenommener Zug auf ein besetztes Feld');
  /* Wiederholen darf auch hier nur der Gegner, sofort zurückschlagen niemand */
  const beim40 = (name, vorweg) => mit(name, undefined, stelle(40, 'estimate_score'), E.zugfolge(zufall(5), 40, vorweg)); pruefe(beim40('f900001', E.WIEDERHOLT).absturz, 'geduldet, mit einer Wiederholung durch den Gegner'); pruefeListe([beim40('f900002', E.WIEDERHOLT), beim40('f900001', E.KO)], [{fehler: [`Halbzug 9: ${M.zuGtp(E.WIEDERHOLT[8])} wiederholt eine Stellung`]}, {fehler: [`Halbzug 9: ${M.zuGtp(E.KO[8])} schlägt im Ko sofort zurück`]}], 'Wiederholung durch die KI und Ko');
}],
stelle: ['Regel 2: Abstürzen kann GNU Go nur bei einem Befehl, den es nach so vielen Zügen bekommt, und bis dahin gibt es zu jedem Zug der KI genau einen Eintrag', W => {
  const passt = 'Absturz von GNU Go passt nicht zur Zugfolge', sims = 'nicht jeder Stein der KI hat 120 Simulationen und jeder Pass keine', alle5 = E.ohneEnde(zufall(11), 602), wo = (n, befehl) => `nach ${n} Zügen bei ${befehl}`;
  /* Drei Partien, in denen beide Seiten auch einmal passen: Die erste endet nach 40 Zügen mit zwei Pässen, genau dort wird auch geschätzt, die zweite nach 42 am Zuglimit und die dritte am
     echten Limit. In den Datensätzen darf es weitergehen, erlaubt ist es nicht. Rundherum jeder Befehl, auch solche, die GNU Go nur beim Start bekommt oder nie. */
  const paar = [...alle5.slice(0, 38), -1, -1, ...alle5.slice(40, 90)], rand = [-2, -1, 0, 1, 2, 10, 11, 21, 22, 37, 38, 39, 40, 41, 42, 43, 44, 80], andere = ['estimate_score', 'list_stones black', 'list_stones white', 'final_score', 'boardsize 19', 'clear_board', 'komi 7.5', 'reg_genmove B', 'quit'];
  for (const [felder, ende, maxZuege, stellen, namen] of [[paar, 40, 600, rand, ['g800001', 'g800002', 'f900001', 'f900002']], [alle5.slice(0, 90), 42, 42, rand, ['g800001', 'g800002', 'f900001', 'f900002']], [alle5, 600, 600, [-1, 598, 599, 600, 601, 602], ['g800001', 'f900002']]]) for (const name of namen) {
    const konfig = {...KLEIN, maxZuege}, p = spiel(name), fertig = E.partie(p, felder.slice(0, ende), konfig), echt = new Set(E.befehle(p, felder.slice(0, ende)).map(x => wo(...x))), pruefung = x => W.P.pruefePartie(x, eintrag(W, name), konfig);
    for (const n of stellen) for (const befehl of [...['B', 'W'].flatMap(f => [`genmove ${f}`, `play ${f} ${M.zuGtp(felder[n] === undefined ? -1 : felder[n])}`]), ...andere]) {
      const wann = `${name}, Ende nach ${ende}, ${wo(n, befehl)}`, soll = echt.has(wo(n, befehl)) ? [] : [passt], a = [0, 1].map(v => E.absturz(p, v, {zuege: n, befehl}));
      pruefeListe(pruefung({...fertig, neustarts: 1, laufProtokoll: {...fertig.laufProtokoll, abstuerze: [a[0]]}}).fehler, soll, `fertige Partie ${wann}`); const x = E.abbruch(p, a, konfig, felder), l = x.laufProtokoll.sims; pruefeListe(pruefung(x).fehler, soll, `abgebrochene Partie ${wann}`);
      /* Zahl der Einträge: aus der Zahl der Züge, der Farbe der KI und dem laufenden Befehl. Jede andere Zahl fällt auf, die leere Liste ist nur vor dem ersten Zug der KI richtig. */
      if (soll.length) continue; const zahl = E.eintraege(p, n, befehl), mit_ = l_ => pruefung({...x, laufProtokoll: {sims: l_, abstuerze: a}}).fehler; pruefeGleich(l.length, zahl, `Einträge, ${wann}`);
      for (const [was, l_] of [['ein Eintrag fehlt vorn', l.slice(1)], ['ein Eintrag fehlt hinten', l.slice(0, -1)], ['kein einziger Eintrag', []], ['ein Eintrag zu viel', [...l, 120]], ['ein leerer Eintrag zu viel', [...l, null]]]) pruefeListe(mit_(l_), l_.length === zahl ? [] : [sims], `${was}, ${wann}`);
      for (const i of [l.indexOf(null), l.length - 1]) if (i >= 0) pruefeListe(mit_(l.with(i, l[i] === null ? 120 : null)), [sims], `Eintrag ${i + 1} vertauscht ${l[i] === null ? 'Pass' : 'Stein'}, ${wann}`);
    }
  }
}],
plane: ['Plan: Ausfälle vor der Suche, Teile und Lose wie in der zweiten Fassung, fehlende, doppelte und abgestürzte Partien', W => {
  const r = roh('zufall'), p = W.P.plane(r.partien, r.bekannt, KLEIN); pruefeListe(p.gruende, [], 'keine Verstöße');
  pruefeListe(p.ausfaelle, [{id: 's5001-200', grund: 'Partie endet vorher'}, {id: 's5003-200', grund: 'Partie endet vorher'}, {id: 's5008-201', grund: 'Stellung kam schon in B oder C1 vor'}], 'Ausfälle, auch in gedrehter Lage'); pruefeListe(p.ausfaelle, r.plan.ausfaelle, 'Ausfälle der zweiten Fassung');
  const nummer = new Map(E.spiele(KLEIN).map((x, i) => [x.name, i])); pruefeListe(p.entscheidungen.map(e => [e.id, e.teil]), r.plan.uebrig.map(e => [e.id, nummer.get(e.name) % KLEIN.teile]), 'Entscheidungen und Teile'); for (const zweck of ['farbtausch', 'gegenprobe', 'wiederholung']) pruefeListe(p[zweck], r.plan[zweck], `Los ${zweck}`);
  pruefeListe([p.farbtausch.length, p.gegenprobe.length, p.wiederholung.length], [10, 10, 10], 'Zahl der Lose, Wiederholung mit Reserve');
  const mitPartien = f => { const l = [...r.partien]; f(l); return W.P.plane(l, r.bekannt, KLEIN).gruende; };
  pruefeListe(mitPartien(l => l.shift()), ['Regel 2: Partie s5000 fehlt'], 'fehlt'); pruefeListe(mitPartien(l => l.push(l[3])), ['Regel 2: Partie s5003 ist doppelt'], 'doppelt'); pruefeListe(mitPartien(l => l.push({...l[0], partie: 's4999'})), ['Regel 2: Partie s4999 gehört nicht zum Spielplan'], 'fremd');
  pruefeListe(mitPartien(l => { l[24] = {...l[24], komi: 0}; }), ['Regel 2: Partie g800001: komi ist 0 statt 7.5'], 'Bedingung');
  /* GNU Go stürzt zweimal an derselben Stelle ab: höchstens in zwei Partien, gezählt über beide Gegner. Ein Absturz mit gelungenem Neustart zählt nicht mit. */
  const stuerzt = (namen, konfig = KLEIN) => W.P.plane(r.partien.map(x => namen.includes(x.partie) ? E.abbruch(spiel(x.partie)) : x), r.bekannt, konfig), zwei = stuerzt(['g800012', 'f900012']), zuViele = (n, hoechstens, namen) => [`Regel 2: GNU Go stürzt zweimal an derselben Stelle ab, in ${n} Partien statt höchstens ${hoechstens}: ${namen}`];
  pruefeListe([zwei.gruende, zwei.abstuerze.map(x => [x.partie, x.wiederholt]), zwei.spiel.size], [[], [['g800003', false], ['g800012', true], ['f900003', false], ['f900012', true]], 46], 'zwei geduldet'); pruefeListe(zwei.ausfaelle.slice(3), ['g800012-160', 'g800012-200', 'f900012-160', 'f900012-200'].map(id => ({id, grund: 'GNU Go stürzt zweimal an derselben Stelle ab'})), 'beide Entscheidungen fallen weg');
  pruefeListe([stuerzt(['g800011', 'g800012', 'f900012']).gruende, stuerzt(['f900001', 'f900002', 'f900003', 'f900004']).gruende, stuerzt(['g800001', 'f900001'], {...KLEIN, abstuerze: 1}).gruende], [zuViele(3, 2, 'g800011, g800012, f900012'), zuViele(4, 2, 'f900001, f900002, f900003, f900004'), zuViele(2, 1, 'g800001, f900001')], 'mehr als geduldet');
  /* Eine Partie darf auch vor Zug 80 enden: Beide Entscheidungen fallen aus, und nach 80 Zügen gibt es keine Stellung */
  const frueh = W.P.plane([E.partie(E.spiele(KLEIN)[0], [...r.folge.get('s5000').slice(0, 40), -1, -1]), ...r.partien.slice(1)], r.bekannt, KLEIN); pruefeListe([frueh.gruende, frueh.spiel.get('s5000').nach80, frueh.ausfaelle.slice(0, 2)], [[], null, ['s5000-81', 's5000-201'].map(id => ({id, grund: 'Partie endet vorher'}))], 'Ende vor Zug 80');
}],
gruppen: ['Gruppen: gleiche Stellung nach 80 Halbzügen oder in einer benutzten Entscheidung, gedreht, über Herkünfte und über Ketten', W => {
  const r = roh('zufall'), p = W.P.plane(r.partien, r.bekannt, KLEIN), benutzt = r.plan.uebrig.map(e => ({partie: e.name, brett: M.normalform(r.stelle(e).brett)})), {gruppe, quellen} = W.P.gruppiere(p.spiel, benutzt, KLEIN);
  pruefeListe([...gruppe], [...gruppen], 'Gruppe je Partie'); pruefeListe(quellen, Object.entries(gruppenListe).map(([n, l]) => ({name: `eigene-freiheiten/${n}`, gruppen: l})), 'Gruppen je Herkunft');
  pruefeListe(W.P.gruppiere(p.spiel, [], KLEIN).quellen.map(q => q.gruppen.length), [23, 5, 5], 'ohne die benutzten Entscheidungen bleiben g7/g8 und g9/g10 getrennt');
  /* Kette: s3 – g5 über Halbzug 80, g6 – f1 und f2 – s1 über Entscheidungen. Alles wird eine Gruppe, sie heißt nach s1. Eine Partie ohne Stellung nach 80 bleibt allein. */
  const k = {...KLEIN, partien: {s: 4, g: 6, f: 2}}, namen = W.P.spielplan(k).map(x => x.partie), brett = new Map(namen.map(n => [n, {nach80: `brett ${n}`}])); brett.set('g800005', {nach80: 'brett s5002'}); brett.set('s5003', {nach80: null}); brett.set('s5001', {nach80: null});
  const kette = W.P.gruppiere(brett, [{partie: 'g800006', brett: 'A'}, {partie: 'f900001', brett: 'A'}, {partie: 'f900002', brett: 'B'}, {partie: 's5000', brett: 'B'}], k); pruefeListe([...kette.gruppe.values()], ['s5000', 's5001', 's5000', 's5003', 'g800001', 'g800001', 'g800003', 'g800003', 's5000', 's5000', 's5000', 's5000'], 'Kette über drei Herkünfte');
  pruefeListe(kette.quellen.map(q => [q.name, q.gruppen]), [['eigene-freiheiten/selbstspiel', ['s5000', 's5001', 's5003']], ['eigene-freiheiten/gnugo', ['g800001', 'g800003']]], 'eine Herkunft ohne eigene Gruppe fehlt');
}]};

/* ── Prüfungen: Fragen ──────────────────────────────────────────────────── */
/* Eine Entscheidung bei Zug 200 mit nur einem Rollout. zuege: [[Ketten, KataGo, x, L], …] */
const kurz = (i, zuege, {t = 200, quelle = 's'} = {}) => ({id: `e${i}`, partie: `p${i}`, gruppe: `g${i}`, quelle, t, amZug: 1, kandidaten: zuege.map(([ketten, kg, x, l]) => ({kg, ketten: t === 200 ? ketten : null, nach: {heute: x, teile: [0, 0, l, 0, 0, x - l], einmal: [l / 3, 0]}, roll: {heute: [x], teile: [[0], [0], [l], [0], [0], [x - l]], einmal: [[l / 3], [0]]}}))});
const messe = (W, liste, m = 'C3') => W.Q.groessen(liste.map(W.Q.bereite), m, S.ziehungen([{name: 'Test', gruppen: liste.map(e => e.gruppe)}], 200));
/* Größe mit Intervall in Prozentpunkten; ohne Grenzen gibt es keines */
const g = (unten, oben, n = 1200) => ({n, wert: unten === null ? 0 : (unten + oben) / 200, ci: unten === null ? null : [unten / 100, oben / 100], ungueltig: 0});
/* Größen in C3, an denen alles zutrifft und nichts verletzt ist */
const grund = () => ({zeiten: [[80, 300, g(-1, 3)], [120, 300, g(-1, 3)], [160, 300, g(-1, 3)], [200, 1000, g(3, 6)]].map(([t, entscheidungen, ersetzt]) => ({t, entscheidungen, ersetzt})), frage2: g(1, 5), gesamt: g(0.5, 2), vergleiche: {K: {K: g(1, 8), D: g(2, 9)}, K_verb: {K: g(1, 8), D: g(1, 8)}, K_lose: {K: g(-1, 5), D: g(-1, 5)}}});
const L_ = {belegt: 'trifft zu, mindestens 2 Prozentpunkte belegt', groesse: 'trifft zu, Größe offen', klein: 'trifft zu, aber kleiner als 2 Prozentpunkte', nicht: 'trifft nicht zu', offen: 'offen'}, VERB = 'Verbinden ist nicht von losen Steinen getrennt', LOSE = 'Auch lose Steine tragen bei', LOSE_UNGEPRUEFT = 'Ob auch lose Steine beitragen, ist nicht geprüft';
/* [Name, verändere(g), Lesart 1, 2, 3, Zusätze, Sicherheitskriterium, zutreffende Zeilen der Folgentabelle] */
const URTEILE = [
  ['alles trifft zu', () => {}, 'belegt', 'groesse', 'groesse', [], 'erfüllt', [5]],
  ['1 trifft nicht zu', x => { x.zeiten[3].ersetzt = g(-1, 1.5); }, 'nicht', null, null, [], 'erfüllt', [0]],
  ['1 offen', x => { x.zeiten[3].ersetzt = g(-1, 2); }, 'offen', null, null, [], 'erfüllt', [1]],
  ['1 ganz unter null', x => { x.zeiten[3].ersetzt = g(-6, -2); }, 'nicht', null, null, [], 'erfüllt', [0]],
  ['1 ohne Intervall', x => { x.zeiten[3].ersetzt = g(null); }, 'offen', null, null, [], 'erfüllt', [1]],
  ['1 trifft zu, aber klein', x => { x.zeiten[3].ersetzt = g(0.5, 1.9); }, 'klein', 'groesse', 'groesse', [], 'erfüllt', [2, 5]],
  ['1 trifft zu, Größe offen', x => { x.zeiten[3].ersetzt = g(0.5, 2); }, 'groesse', 'groesse', 'groesse', [], 'erfüllt', [5]],
  ['999 Entscheidungen bei Zug 200', x => { x.zeiten[3].entscheidungen = 999; }, 'offen', null, null, [], 'offen', [1, 7]],
  ['299 Entscheidungen bei Zug 120', x => { x.zeiten[1].entscheidungen = 299; }, 'belegt', 'offen', 'groesse', [], 'offen', [5, 6, 7]],
  ['2 trifft nicht zu', x => { x.frage2 = g(-3, 1); }, 'belegt', 'nicht', 'groesse', [], 'erfüllt', [5, 6]],
  ['2 offen', x => { x.frage2 = g(-1, 4); }, 'belegt', 'offen', 'groesse', [], 'erfüllt', [5, 6]],
  ['2 ohne Intervall', x => { x.frage2 = g(null); }, 'belegt', 'offen', 'groesse', [], 'erfüllt', [5, 6]],
  ['3 trifft nicht zu', x => { x.vergleiche.K.K = g(-3, 1); }, 'belegt', 'groesse', 'nicht', [], 'erfüllt', [3]],
  ['3 offen', x => { x.vergleiche.K.K = g(-3, 5); }, 'belegt', 'groesse', 'offen', [], 'erfüllt', [3]],
  ['3 klein und 1 klein', x => { x.zeiten[3].ersetzt = g(0.5, 1.9); x.vergleiche.K.K = g(-3, 5); }, 'klein', 'groesse', 'offen', [], 'erfüllt', [2, 3]],
  ['K ohne Intervall', x => { x.vergleiche.K.K = g(null); }, 'belegt', 'groesse', 'offen', [], 'erfüllt', [3]],
  ['99 gemeinsame Entscheidungen', x => { x.vergleiche.K.K.n = 99; }, 'belegt', 'groesse', 'offen', [], 'erfüllt', [3]],
  ['100 gemeinsame Entscheidungen', x => { x.vergleiche.K.K.n = 100; }, 'belegt', 'groesse', 'groesse', [], 'erfüllt', [5]],
  ['3 trifft nicht zu, D_V auch nicht über null', x => { x.vergleiche.K = {K: g(-3, 1), D: g(-1, 2)}; }, 'belegt', 'groesse', 'nicht', [], 'erfüllt', [3]],
  ['D_V nicht über null', x => { x.vergleiche.K.D = g(-0.1, 9); }, 'belegt', 'groesse', 'offen', [], 'erfüllt', [3]],
  ['D_V genau null', x => { x.vergleiche.K.D = g(0, 9); }, 'belegt', 'groesse', 'offen', [], 'erfüllt', [3]],
  ['D_V ohne Intervall', x => { x.vergleiche.K.D = g(null); }, 'belegt', 'groesse', 'offen', [], 'erfüllt', [3]],
  ['K_verb nicht belegt', x => { x.vergleiche.K_verb.K = g(-1, 8); }, 'belegt', 'groesse', 'groesse', [VERB], 'erfüllt', [4], ['nicht belegt', 'nicht belegt']],
  ['D zu K_verb nicht belegt', x => { x.vergleiche.K_verb.D = g(-1, 8); }, 'belegt', 'groesse', 'groesse', [VERB], 'erfüllt', [4], ['nicht belegt', 'nicht belegt']],
  ['K_verb mit 99 nicht geprüft', x => { x.vergleiche.K_verb.K.n = 99; }, 'belegt', 'groesse', 'groesse', [VERB], 'erfüllt', [4], ['nicht geprüft', 'nicht belegt']],
  ['K_verb ohne Intervall nicht geprüft', x => { x.vergleiche.K_verb.K = g(null); }, 'belegt', 'groesse', 'groesse', [VERB], 'erfüllt', [4], ['nicht geprüft', 'nicht belegt']],
  ['K_lose belegt', x => { x.vergleiche.K_lose = {K: g(1, 5), D: g(1, 5)}; }, 'belegt', 'groesse', 'groesse', [LOSE], 'erfüllt', [5], ['belegt', 'belegt']],
  ['K_lose nur mit K belegt', x => { x.vergleiche.K_lose.K = g(1, 5); }, 'belegt', 'groesse', 'groesse', [], 'erfüllt', [5], ['belegt', 'nicht belegt']],
  ['K_lose mit 99 nicht geprüft', x => { x.vergleiche.K_lose = {K: g(1, 5, 99), D: g(1, 5, 99)}; }, 'belegt', 'groesse', 'groesse', [LOSE_UNGEPRUEFT], 'erfüllt', [5], ['belegt', 'nicht geprüft']],
  ['K_verb und K_lose mit genau 100', x => { x.vergleiche.K_verb.K.n = 100; x.vergleiche.K_lose = {K: g(1, 5, 100), D: g(1, 5, 100)}; }, 'belegt', 'groesse', 'groesse', [LOSE], 'erfüllt', [5], ['belegt', 'belegt']],
  ['D zu K_lose ohne Intervall', x => { x.vergleiche.K_lose = {K: g(1, 5), D: g(null)}; }, 'belegt', 'groesse', 'groesse', [LOSE_UNGEPRUEFT], 'erfüllt', [5], ['belegt', 'nicht geprüft']],
  ['K_verb nicht, K_lose belegt', x => { x.vergleiche.K_verb.K = g(-1, 8); x.vergleiche.K_lose = {K: g(1, 5), D: g(1, 5)}; }, 'belegt', 'groesse', 'groesse', [VERB, LOSE], 'erfüllt', [4], ['nicht belegt', 'belegt']],
  ['D_ges ganz unter null', x => { x.gesamt = g(-1.5, -0.1); }, 'belegt', 'groesse', 'groesse', [], 'verletzt', [5, 7]],
  ...[0, 1, 2].map(i => [`D bei Zug ${ZEITEN[i]} ganz unter null`, x => { x.zeiten[i].ersetzt = g(-4, -0.1); }, 'belegt', 'groesse', 'groesse', [], 'verletzt', [5, 7]]),
  ['D_ges genau −2', x => { x.gesamt = g(-2, 1); }, 'belegt', 'groesse', 'groesse', [], 'offen', [5, 7]],
  ['D_ges knapp über −2', x => { x.gesamt = g(-1.9, 1); }, 'belegt', 'groesse', 'groesse', [], 'erfüllt', [5]],
  ['ein früherer Zeitpunkt ohne Intervall', x => { x.zeiten[0].ersetzt = g(null); }, 'belegt', 'groesse', 'groesse', [], 'offen', [5, 7]],
  ['ein anderer dann ganz unter null', x => { x.zeiten[0].ersetzt = g(null); x.zeiten[1].ersetzt = g(-4, -1); }, 'belegt', 'groesse', 'groesse', [], 'verletzt', [5, 7]],
  ['D_ges unter null, aber zu wenige Fälle', x => { x.gesamt = g(-3, -1); x.zeiten[0].entscheidungen = 299; }, 'belegt', 'offen', 'groesse', [], 'offen', [5, 6, 7]]
];
const FRAGEN = {
einmal: ['Einmal gezählt: die Zahlen aus §6 an gebauten Stellungen, Symmetrie', W => {
  const heute = b => E.zaehle(b, 1).freiheiten, ein = b => W.Q.einmal(b, 1), nach = (bild, d) => { const {brett, feld} = stellung(bild), danach = Uint8Array.from(brett); danach[feld] = 1; pruefeListe([heute(danach) - heute(brett), ein(danach)[0] - ein(brett)[0]], d, bild); };
  for (const [zug, bild, d] of [['verbindet zwei diagonal stehende Steine', '.X/X+', [-1, 1]], ['verbindet drei einzelne Steine', '.X./X+X', [-4, 0]], ['loser Stein mitten im eigenen, umschlossenen Gebiet', '.XXXX./X....X/X.+..X/X....X/X....X/.XXXX.', [4, 2]], ['loser Stein in freier Umgebung', '+', [4, 4]]]) { nach(bild, d); const v = x => x > 0 ? `+${x}` : x < 0 ? `−${-x}` : '0'; pruefe(DOC.includes(`| ${zug} | ${v(d[0])} | ${v(d[1])} |`), `§6: ${zug}`); }
  /* Weiß neben Schwarz: Ein Punkt neben beiden Farben zählt für beide, die zweite Zahl gehört der Gegenseite */
  const {brett} = stellung('X+O'); pruefeListe([W.Q.einmal(brett, 1), W.Q.einmal(brett, 2), W.Q.freiePunkte(brett, 1), W.Q.einmal(stellung('XX+OOO').brett, 1)], [[4, 4], [4, 4], 4, [6, 8]], 'beide Farben');
  /* Die Tabelle zur Symmetrie: heute 55 und −55, eigene Freiheiten 42 und 27 Punkte, je Farbe gleich viele freie Punkte */
  pruefeListe([W.Q.einmalWert(55, 42, -27, 8, 8), W.Q.einmalWert(-55, 27, -42, 8, 8), 55 - 42, -55 - 27], [40, -40, 13, -82], 'Symmetrie'); pruefeListe(W.Q.einmalWert(100, 30, -60, 9, 14), 100 - 30 + 60 + 3 * (9 - 14), 'ungleich viele freie Punkte');
  const R = zufall(3); for (let i = 0; i < 20; i++) { const b = Uint8Array.from({length: 361}, () => R.ganz(3)); pruefeListe(W.Q.einmal(b, 1), [E.zaehle(b, 1).einmal, E.zaehle(b, 2).einmal], `Zufallsbrett ${i}`); }
}],
werte: ['Bewerter an zwei Kandidaten von Hand, C3 und B: Der Teil geht vor dem tanh ab, c ist das Mittel über alle', W => {
  const th = x => Math.tanh(x / 200), satz = (heute, eigene, gegner, frei, freiGegner) => ({heute, teile: [heute.map(() => 0), heute.map(() => 0), eigene, gegner, heute.map(() => 0), heute.map((x, i) => x - eigene[i] - gegner[i])], einmal: [frei, freiGegner]});
  /* Mittel von L: 30, 60, 90, 20 → c = 50 */
  const c3 = W.Q.werte([satz([100, 20], [30, 60], [-90, -30], [8, 15], [20, 9]), satz([50, 30], [90, 20], [-60, -15], [21, 6], [14, 5])], 'C3'), soll = {heute: [[100, 20], [50, 30]], ersetzt: [[120, 10], [10, 60]], verschoben: [[50, -30], [0, -20]], weggelassen: [[70, -40], [-40, 10]], einmal: [[100 - 30 + 90 - 36, 20 - 60 + 30 + 18], [50 - 90 + 60 + 21, 30 - 20 + 15 + 3]]};
  pruefeListe(Object.keys(c3.q), Object.keys(soll), 'Bewerter'); for (const [b, l] of Object.entries(soll)) l.forEach((v, i) => pruefeNah(c3.q[b][i], mittel(v.map(th)), 1e-15, `C3, ${b}, Kandidat ${i + 1}`)); pruefeListe([c3.ordnung.teil, c3.ordnung.ersetzt, c3.vorher.heute, c3.vorher.ersetzt], [[45, 55], c3.q.ersetzt, 50, 50], 'C3: Teil allein, Ordnung, Mittel vor dem tanh');
  /* B: ein Wert je Kandidat, geordnet nach dem Wert selbst. Bei 5000 und 5010 ist der tanh gerundet gleich. */
  const b = W.Q.werte([satz([5000], [30], [-90], [8], [20]), satz([5010], [90], [-60], [21], [14])], 'B'); pruefe(b.q.heute[0] === b.q.heute[1], 'Vorbedingung: tanh gleich'); pruefeListe(b.ordnung, {heute: [5000, 5010], ersetzt: [5030, 4980], verschoben: [4940, 4950], weggelassen: [4970, 4920], einmal: [5000 - 30 + 90 - 36, 5010 - 90 + 60 + 21], teil: [30, 90]}, 'B, Ordnung mit c = 60');
}],
gleich: ['Bekannte Antwort 1: Ist L überall gleich, ist D genau 0, während „verschoben“ im Beispiel aus §2 die Reihenfolge dreht', W => {
  /* Zug A endet einmal bei 0 und einmal bei 200, Zug B zweimal bei 90, der Teil ist überall 180. KataGo sieht B vorn, der heutige Bewerter auch. */
  const zug = (kg, x) => ({kg, ketten: 1, nach: {heute: x[0], teile: [0, 0, 180, 0, 0, x[0] - 180], einmal: [0, 0]}, roll: {heute: x, teile: [[0, 0], [0, 0], [180, 180], [0, 0], [0, 0], x.map(v => v - 180)], einmal: [[0, 0], [0, 0]]}}), liste = reihe(20, i => ({id: `e${i}`, partie: `p${i}`, gruppe: `g${i}`, quelle: 's', t: 200, amZug: 1, kandidaten: [zug(0, [0, 200]), zug(5, [90, 90])]})), m = messe(W, liste), z = m.zeiten[3];
  pruefeListe([z.heute.wert, z.ersetzt.wert, z.ersetzt.ci, z.verschoben.wert, z.weggelassen.wert, z.rest.wert, z.rest.ci], [1, 0, [0, 0], -1, -1, 0, [0, 0]], 'Beispiel aus §2'); const welt = gueltig(W, 'gleich').C3; for (const x of [...welt.zeiten.map(y => y.ersetzt), ...welt.zeiten.map(y => y.rest), welt.frage2, welt.gesamt, welt.vergleiche.K.K, ...welt.beitraege]) pruefeListe([x.wert, x.ci], [0, [0, 0]], 'Welt mit gleichem L'); pruefe(welt.zeiten.some(y => Math.abs(y.verschoben.wert) > 0.01), '„verschoben“ ändert dort etwas');
}],
innerhalb: ['Bekannte Antwort 2: 600 und 600 Entscheidungen aus §4, K ist genau 0, D_V minus D_R über alle +5', W => {
  /* Zwei verbindende und fünf angeschlossene Züge, zehn Paare je Art. Heute steht je Art ein Paar falsch, mit „ersetzt“ keines: überall +10. */
  const beide = [[2, 0, 30, 30], [2, 1, 50, 45], [1, 4, 40, 30], [1, 7, 60, 30], [1, 10, 70, 30], [1, 13, 90, 40], [1, 16, 80, 20]], nurR = [[1, 0, 10, 30], [1, 5, 20, 30], [1, 10, 30, 30]], nurV = [[2, 0, 50, 90], [1, 5, 40, 30]], m = messe(W, [...reihe(600, i => kurz(i, beide)), ...reihe(600, i => kurz(600 + i, nurR))]), {K, D} = m.vergleiche.K;
  pruefeListe([K.n, K.wert, K.ci], [600, 0, [0, 0]], 'K'); for (const [was, x, soll] of [['D_V an gemeinsamen Entscheidungen', D.wert, 0.1], ['D_V', m.teile.V.wert, 0.1], ['D_R', m.teile.R.wert, 0.05], ['D_V − D_R', m.teile.V.wert - m.teile.R.wert, 0.05], ['D₂₀₀', m.zeiten[3].ersetzt.wert, 0.05]]) pruefeNah(x, soll, 1e-12, was); pruefeListe([m.teile.V.n, m.teile.R.n, m.zeiten[3].paare], [600, 1200, 600 * 20 + 600 * 3], 'Fallzahlen'); pruefe(m.zeiten.slice(0, 3).every(x => x.entscheidungen === 0 && x.ersetzt.wert === null && x.ersetzt.ci === null && Object.values(x.niveau).every(y => y === null)), 'ein Zeitpunkt ohne Entscheidung hat keine Werte');
  /* Dazu 300 Entscheidungen, die nur ein Verbindungspaar haben, mit +100: D_V steigt überall, an den gemeinsamen Entscheidungen nicht */
  const n = messe(W, [...reihe(600, i => kurz(i, beide)), ...reihe(300, i => kurz(600 + i, nurV))]); pruefeListe([n.vergleiche.K.K.n, n.vergleiche.K.D.n, n.teile.V.n], [600, 600, 900], 'Fallzahlen mit reinen Verbindungspaaren'); pruefeNah(n.vergleiche.K.D.wert, 0.1, 1e-12, 'D_V nur an gemeinsamen Entscheidungen'); pruefeNah(n.teile.V.wert, 0.4, 1e-12, 'D_V über alle');
}],
haelften: ['V⁺ und V⁻, Beiträge und Zeitpunkte an wenigen Entscheidungen von Hand', W => {
  /* Vier Entscheidungen mit einem Verbindungspaar: Der verbindende Zug ist zweimal der bessere. L zieht ihm heute zu viel ab, „ersetzt“ hebt ihn über den anderen. */
  const v = kg => [[2, kg, 40, 30], [1, 0, 50, 90]], m = messe(W, [kurz(0, v(5)), kurz(1, v(5)), kurz(2, v(-5)), kurz(3, v(-5))]); pruefeListe([m.teile['V⁺'].wert, m.teile['V⁻'].wert, m.teile.V.wert, m.teile['V⁺'].n, m.teile.R.n, m.teile.R.wert], [1, -1, 0, 2, 0, null], 'Hälften');
  const z = W.Q.zugarten([kurz(0, v(5)), kurz(1, v(5)), kurz(2, v(5)), kurz(3, v(-5))].map(W.Q.bereite)); pruefeListe(z.verbindenderBesser, {paare: 4, besser: 3}, 'wie oft der verbindende Zug besser ist');
  /* Verbindend, angeschlossen, lose, lose: fünf Paare (die losen liegen 1 Punkt auseinander), heute alle falsch, mit „ersetzt“ alle richtig. Jeder Beitrag ist Paare seiner Art durch fünf. */
  const b = messe(W, [kurz(0, [[2, 20, 10, 10], [1, 10, 20, 40], [0, 1, 30, 70], [0, 0, 40, 90]])]).beitraege; pruefeListe(b.map(x => x.art), ['verbindend gegen angeschlossen', 'verbindend gegen lose', 'angeschlossen gegen lose', 'gleiche Art'], 'Arten'); [0.2, 0.4, 0.4, 0].forEach((x, i) => pruefeNah(b[i].wert, x, 1e-15, b[i].art));
  /* Je Zeitpunkt verschieden viele Fälle und ein anderes D: 80 mit +1 (einmal), 120 mit 0 (zweimal), 160 mit −1 (dreimal), 200 mit +1 und 0 (je dreimal). Jeder Zeitpunkt zählt gleich viel. */
  const plus = [[2, 5, 40, 30], [1, 0, 50, 90]], null0 = [[1, 5, 60, 30], [1, 0, 50, 30]], minus = [[2, -5, 40, 30], [1, 0, 50, 90]], l = [[80, plus, 1], [120, null0, 2], [160, minus, 3], [200, plus, 3], [200, null0, 3]].flatMap(([t, k, n], nr) => reihe(n, i => kurz(1000 * nr + i, k, {t}))), e = messe(W, l);
  pruefeListe(e.zeiten.map(x => [x.t, x.entscheidungen, x.ersetzt.wert]), [[80, 1, 1], [120, 2, 0], [160, 3, -1], [200, 6, 0.5]], 'Zeitpunkte'); pruefeNah(e.frage2.wert, 0.5, 1e-15, 'Frage 2, gleiches Gewicht'); pruefeNah(e.gesamt.wert, 0.125, 1e-15, 'D_ges, gleiches Gewicht');
}],
rechnung: ['Zweite Rechnung aus den Rohdaten: in allen fünf Welten jede Zahl, jedes Intervall und jedes Feld', W => { for (const welt of WELTEN) { const a = gueltig(W, welt); gleicht({...a, urteile: ohneGruende(a.urteile)}, zweite(welt), `Welt ${welt}`); } }],
intervall: ['Intervalle: 95 und 97,5 %, ungültige Ziehungen zählen gegen jede Aussage, ab 250 und ab 125 gibt es keines', W => {
  /* Werte 0 bis 9999 in zufälliger Reihenfolge, davon die ersten n ungültig */
  const R = zufall(9), werte = reihe(10000, i => i).map(x => [R.z(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), z = n => Float64Array.from(werte, (x, i) => i < n ? NaN : x);
  for (const [niveau, grenze] of [[95, 250], [97.5, 125]]) for (const n of [0, 1, grenze - 1, grenze, 10000]) { const ist = W.Q.intervall(z(n), niveau), soll = fertig({n: 1, wert: 0, ziehung: [...z(n)]}, niveau); pruefeListe([ist.ungueltig, ist.ci === null], [n, n >= grenze], `${niveau} %, ${n} ungültige`); gleicht(ist.ci, soll.ci, `${niveau} %, ${n} ungültige`); }
  pruefeListe(W.Q.intervall(z(0), 95).ci.map(x => Math.round(1000 * x)), [249975, 9749025], '95 %'); pruefeListe(W.Q.intervall(z(0), 97.5).ci.map(x => Math.round(1000 * x)), [124988, 9874013], '97,5 %');
  pruefe(/Regel 10: Ziehung ist nicht endlich/.test((wirft(() => W.Q.intervall(Float64Array.of(1, Infinity, 2), 95)) || {}).message), 'ein anderer nicht endlicher Wert ist ein Fehler');
  /* Welche Größe welches Niveau trägt */
  const c = gueltig(W, 'verbinden').C3; pruefeListe([c.zeiten[3].ersetzt, c.gesamt, c.frage2, ...Object.values(c.vergleiche).flatMap(x => [x.K, x.D]), c.einmal.K].map(x => x.niveau), [95, 95, 97.5, ...reihe(7, () => 97.5)], 'Niveaus');
}],
lesart: ['Lesarten: jede Zeile der Tabelle in §5, jede Grenze knapp darüber und knapp darunter', W => {
  const e = GRENZE.rundung, zeilen = [[2, 5, 'belegt'], [5, 9, 'belegt'], [1.99, 5, 'groesse'], [0.01, 2, 'groesse'], [0.01, 1.99, 'klein'], [0, 1.99, 'nicht'], [-1, 1.99, 'nicht'], [-5, -1, 'nicht'], [0, 2, 'offen'], [-1, 2, 'offen'], [-1, 9, 'offen']]; for (const [u, o, soll] of zeilen) { pruefeGleich(W.Q.lesart([u / 100, o / 100]), L_[soll], `[${u}; ${o}]`); pruefeGleich(lesartZweitens([u / 100, o / 100]), L_[soll], `[${u}; ${o}], zweite Fassung`); }
  for (const [u, o, soll] of [[0.02 - e / 2, 0.05, 'belegt'], [0.02 - 2 * e, 0.05, 'groesse'], [e / 2, 0.05, 'offen'], [2 * e, 0.05, 'groesse'], [0.01, 0.02 - e / 2, 'groesse'], [0.01, 0.02 - 2 * e, 'klein'], [-0.01, 0.02 - e / 2, 'offen'], [-0.01, 0.02 - 2 * e, 'nicht']]) pruefeGleich(W.Q.lesart([u, o]), L_[soll], `Rundung, [${u}; ${o}]`);
  /* Dieselbe Rundung beim Sicherheitskriterium: unter null, und die Grenze −2 */
  for (const [u, o, soll] of [[-0.03, -2 * e, 'verletzt'], [-0.03, -e / 2, 'offen'], [-0.02 + e / 2, 0.01, 'offen'], [-0.02 + 2 * e, 0.01, 'erfüllt']]) { const x = grund(); x.gesamt = {n: 1, wert: 0, ci: [u, o], ungueltig: 0}; pruefeGleich(W.Q.urteile(x, MINDESTENS).sicherheit.lesart, soll, `Rundung, D_ges [${u}; ${o}]`); }
  pruefeListe(Object.values(W.Q.LESART), Object.values(L_), 'Wortlaut'); const tabelle = DOC.split('## 5. Lesarten')[1].split('**Mindestzahlen:**')[0]; for (const [bedingung, l] of [['Untergrenze mindestens 2', 'belegt'], ['Untergrenze über 0, Obergrenze mindestens 2', 'groesse'], ['Untergrenze über 0, Obergrenze unter 2', 'klein'], ['Untergrenze höchstens 0, Obergrenze unter 2', 'nicht'], ['Untergrenze höchstens 0, Obergrenze mindestens 2', 'offen']]) pruefe(tabelle.includes(`| ${bedingung} | ${L_[l]} |`), `§5: ${bedingung}`);
}],
urteile: ['Urteile: 41 Fälle, je eine Abweichung vom Fall, in dem alles zutrifft', W => {
  pruefeGleich(URTEILE.length, 41, 'Zahl der Fälle'); for (const [name, f, l1, l2, l3, zusaetze, sicherheit, zeilen, proben] of URTEILE) {
    const x = grund(); f(x); const u = W.Q.urteile(x, MINDESTENS), wort = l => l && L_[l]; pruefeListe(ohneGruende(u), {frage1: wort(l1), frage2: wort(l2), frage3: wort(l3), zusaetze, sicherheit, folgen: zeilen.map(i => ({ergebnis: FOLGEN[i][0], folge: FOLGEN[i][1]}))}, name); pruefeListe(urteileZweitens(x, MINDESTENS), ohneGruende(u), `${name}, zweite Fassung`);
    pruefeListe(u.gegenprobe && Object.values(u.gegenprobe), proben || (l3 === 'groesse' ? ['belegt', 'nicht belegt'] : undefined), `${name}: Gegenproben`);
    /* „offen“ nennt einen Grund, wenn nicht das Intervall selbst offen ist; sonst steht keiner da */
    for (const [was, a, m] of [['Frage 1', u.frage1, x.zeiten[3].ersetzt], ['Frage 2', u.frage2, x.frage2], ['Frage 3', u.frage3, x.vergleiche.K.K]]) if (a) pruefeGleich(a.gruende.length > 0, a.lesart === L_.offen && !(m.ci && lesartZweitens(m.ci) === L_.offen), `${name}: Grund bei ${was}`); pruefeGleich(u.sicherheit.gruende.length > 0, sicherheit !== 'erfüllt', `${name}: Grund beim Sicherheitskriterium`);
  }
  const grundVon = (f, wo) => { const x = grund(); f(x); return wo(W.Q.urteile(x, MINDESTENS)).gruende; }; pruefeListe(grundVon(x => { x.zeiten[3].entscheidungen = 999; }, u => u.frage1), ['nur 999 statt mindestens 1000 Entscheidungen mit Paar bei Zug 200'], 'Grund: Mindestzahl'); pruefeListe(grundVon(x => { x.vergleiche.K.K.n = 99; }, u => u.frage3), ['nur 99 statt mindestens 100 gemeinsame Entscheidungen'], 'Grund: gemeinsame'); pruefeListe(grundVon(x => { x.zeiten[2].ersetzt = g(-3, -1); }, u => u.sicherheit), ['D bei Zug 160 liegt mit dem ganzen Intervall unter null'], 'Grund: verletzt');
  pruefeListe(W.Q.FOLGEN.map(([ergebnis, , folge]) => [ergebnis, folge]), FOLGEN, 'Folgen im Wortlaut von §5'); pruefe(FOLGEN.length === 8 && DOC.includes(`\n${W.Q.IMMER}\n`), 'der Satz unter der Tabelle'); for (const z of Object.values(W.Q.ZUSATZ).slice(0, 2)) pruefe(DOC.includes(`- **„${z}“**`), `§4: ${z}`);
}]};

/* ── Prüfungen: Gültigkeit (§9) ─────────────────────────────────────────── */
/* Abschrift der Rohdaten, in der sich einzelne Datensätze verändern lassen: zeile, gegen und partie geben eine eigene Kopie an derselben Stelle heraus */
function satz() {
  const r = roh('zufall'), d = {...r, partien: [...r.partien], koepfe: structuredClone(r.koepfe), metas: structuredClone(r.metas), zeilen: [...r.zeilen], original: [...r.original]}, eigene = (l, k) => wert => { const i = l.findIndex(x => x[k] === wert); return l[i] = structuredClone(l[i]); };
  return Object.assign(d, {zeile: eigene(d.zeilen, 'id'), gegen: eigene(d.original, 'id'), partie: eigene(d.partien, 'partie')});
}
/* faelle: [Name, verändere(d), Muster aller Gründe]. Jede Verletzung für sich macht den Lauf ungültig, mit Grund und ohne eine einzige Zahl. */
function verletzt(W, faelle) {
  for (const [name, veraendere, muster] of faelle) {
    const d = satz(); veraendere(d); const a = auswerten(W, d); pruefe(!a.gueltig, `${name}: trotzdem gültig`); pruefe(a.gruende.length > 0 && a.gruende.every(x => muster.test(x)), `${name}: anderer Grund: ${a.gruende.slice(0, 3).join(' | ')}`);
    pruefeListe(Object.keys(a), ['commit', 'stand', 'lauf', 'umgebung', 'gueltig', 'gruende', 'gelesenePartien', 'abstuerze'], `${name}: keine Ergebniszahl`); const b = W.B.bericht(a); pruefe(b.includes('- **KEIN URTEIL**') && b.includes(`- ${a.gruende[0]}`) && !/\*\*Gültig|##|\| /.test(b), `${name}: Bericht`);
  }
}
/* Das Gegenstück: Knapp unter der Grenze bleibt der Lauf gültig */
const erlaubt = (W, name, veraendere) => { const d = satz(); veraendere(d); const a = auswerten(W, d); pruefe(a.gueltig, `${name}: ungültig: ${a.gruende.slice(0, 2).join(' | ')}`); return a; };
/* Erste Entscheidung mit Suche und ohne Absage von KataGo, bei Zug 200 oder früher, die in genau den genannten Losen steht */
const LOS = ['farbtausch', 'gegenprobe', 'wiederholung'], datensatz = id => roh('zufall').zeilen.find(z => z.id === id);
const waehle = (spaet, ...lose) => roh('zufall').plan.uebrig.find(e => (e.t === 200) === spaet && LOS.every(l => roh('zufall').plan[l].includes(e.id) === lose.includes(l)) && datensatz(e.id).kandidaten && !Object.values(datensatz(e.id).katago).some(a => a.fehler)).id;
const k0 = z => z.kandidaten[0], antwort0 = z => z.katago[k0(z).feld], gtp0 = id => M.zuGtp(k0(datensatz(id)).feld), /* erste Endstellung, in der die Freiheiten einer Farbe (i: 0 eigene) durch vier teilbar sind und mindestens so viele */
  frei = (k, i, mindestens) => k.roll.teile[2 + i].findIndex(x => Math.abs(x) / 3 >= mindestens && Math.abs(x) / 3 % 4 === 0), ohneSuche = (z, grund = 'Pass vor der Suche') => { for (const k of ['zug', 'q', 'kinder', 'kandidaten', 'katago', 'roll', 'wiederholt']) delete z[k]; z.ohneSuche = grund; if (z.farbtausch) z.farbtausch.bretter = 1; };

/* Feldprobe. Eingebaute Fehler zeigen, ob eine Kontrolle getestet ist, nicht ob eine fehlt. Deshalb wird jedes Feld eines gültigen Datensatzes einzeln verfälscht. Was danach
   noch gültig ist, muss genau hier stehen: nicht mehr, sonst fehlt eine Kontrolle, und nicht weniger, sonst stimmt die Liste nicht. */
const UNGEPRUEFT = {
  /* Wer gewann, geht nirgends ein. Gewertet werden Stellungen. */
  selbstspiel: {sieger: 'alles'}, fremd: {gewonnen: 'alles', sieger: 'alles'},
  /* Diese Angaben schreibt nur das echte gnugo-duell.js, sie gehen auch nirgends ein */
  echt: {endstand: 'alles', gnugoStand: 'alles', schaetzung: 'alles', unsereZaehlung: 'alles', wurzel: 'alles'},
  /* Hinter der Ursache steht im Wortlaut, was GNU Go noch ausgab. Der Grund eines Abbruchs nennt davon die ersten 120 Zeichen. */
  absturz: {'laufProtokoll.abstuerze.0.meldung': 'länger'}, zweiter: {'laufProtokoll.abstuerze.1.meldung': 'länger'},
  /* Rechner und Versionen nennt der Bericht. Geprüft sind die Prüfsummen von Engine, KataGo, Netz und Konfiguration. */
  kopf: {umgebung: 'alles'},
  /* Die Bretter der Endstellungen sind nicht gespeichert, für ihre freien Punkte bleibt die Schranke. Was KataGo sagt, ist der Maßstab: Nachprüfen lässt es sich nur durch
     Wiederholen, und mehr Besuche als verlangt sind erlaubt. */
  stellung: {'kandidaten.*.roll.einmal.0.*': 'größer, kleiner', 'kandidaten.*.roll.einmal.1.*': 'größer, kleiner', 'katago.*.fehler': 'länger', 'katago.*.scoreLead': 'größer, kleiner, etwas größer', 'katago.*.visits': 'größer, etwas größer, als Text', 'wiederholt.*.scoreLead': 'kleiner, etwas größer', 'wiederholt.*.visits': 'größer, etwas größer, als Text'},
  /* Q und die Züge der Wurzelliste, die nicht gelost wurden, sieht nur die Gegenprobe. Ein dritter Eintrag zu einem Zug wird nicht gelesen. */
  ohneGegenprobe: {'kinder.*': 'letztes doppelt', 'kinder.*.0': 'größer, kleiner', q: 'größer, kleiner, etwas größer'}, ohneSuche: {ohneSuche: 'länger'}
};
const FEHLT = Symbol('fehlt'), ZIFFERN = /^\d+$/, hole = (x, weg) => weg.reduce((o, k) => o[k], x), nachNamen = o => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1));
const verfaelschungen = w => [['fehlt', FEHLT], ...(w === null ? [['0', 0], ['Text', 'S']] : [['null', null]]), ...(typeof w === 'number' ? [['größer', w + 1], ['kleiner', w - 1], ['etwas größer', w + 1e-6 * Math.max(1, Math.abs(w))], ['als Text', String(w)]] : []), ...(typeof w === 'string' ? [['länger', `${w}x`], ['leer', '']] : []), ...(typeof w === 'boolean' ? [['umgekehrt', !w]] : []),
  ...(Array.isArray(w) ? w.length ? [['leer', []], ['kürzer', w.slice(0, -1)], ['letztes doppelt', [...w, w.at(-1)]]] : [['nicht leer', ['D4']]] : w && typeof w === 'object' && Object.keys(w).length ? [['leer', {}]] : [])];
/* Alle Stellen in x: Weg und Name. Aus Listen und aus Angaben je Feld nur die erste und die letzte, aus der Wurzelliste alle; in langen steht „*“ statt der Nummer. */
function* wege(x, weg = [], name = []) {
  if (x === null || typeof x !== 'object') return;
  const alle = Object.keys(x), liste = alle.length > 0 && alle.every(k => ZIFFERN.test(k)), stern = liste && (alle.length > 6 || !Array.isArray(x)) ? '*' : null;
  for (const k of liste && name.at(-1) !== 'kinder' ? new Set([alle[0], alle.at(-1)]) : alle) { const l = [[...weg, k], [...name, stern || k]]; yield l; yield* wege(x[k], ...l); }
}
/* Vergleicht mit ungeprueft, was an x niemand bemerkt: {Stelle: Verfälschungen}, „alles“, wenn es jede ist. Stürzt die Prüfung ab, gilt das als bemerkt, dann gibt es kein Urteil. */
function feldprobe(was, x, gueltig, ...ungeprueft) {
  pruefe(gueltig(structuredClone(x)), `${was}: unverfälscht ungültig`); const versucht = new Map();
  for (const [weg, name] of wege(x)) for (const [art, wert] of verfaelschungen(hole(x, weg))) {
    const y = structuredClone(x), o = hole(y, weg.slice(0, -1)), k = weg.at(-1), n = name.join('.'); if (wert !== FEHLT) o[k] = wert; else if (Array.isArray(o)) o.splice(k, 1); else delete o[k];
    let durch; try { durch = gueltig(y); } catch (e) { durch = false; } if (!versucht.has(n)) versucht.set(n, new Map()); versucht.get(n).set(art, versucht.get(n).get(art) || durch);
  }
  const alles = [...versucht].filter(([, v]) => [...v.values()].every(Boolean)).map(([n]) => n), ist = [...versucht].filter(([n, v]) => [...v.values()].some(Boolean) && !alles.some(a => n.startsWith(`${a}.`))).map(([n, v]) => [n, alles.includes(n) ? 'alles' : [...v].filter(z => z[1]).map(z => z[0]).join(', ')]);
  pruefeListe(nachNamen(Object.fromEntries(ist)), nachNamen(Object.assign({}, ...ungeprueft)), `${was}, unbemerkt`);
}
const REGELN = {
felder: ['Feldprobe: Jedes Feld eines Datensatzes einzeln verfälscht macht den Lauf ungültig, bis auf die genannten', W => {
  const U = UNGEPRUEFT, r = roh('zufall'), meta = {commit: COMMIT, werkzeug: WERKZEUG};
  /* Sechs kurze Partien durch den Plan: vier zu Ende gespielt, davon eine nach einem Neustart, zwei abgebrochen, als GNU Go ziehen sollte und als es einen Zug der KI annehmen sollte */
  const k = {...KLEIN, partien: {s: 1, g: 3, f: 2}}, zuege = E.zugfolge(zufall(3), 20), abbruch = (p, befehl) => E.abbruch(p, [0, 1].map(v => E.absturz(p, v, {zuege: 9, befehl})), k, zuege), einAbsturz = {...U.fremd, ...U.absturz};
  const partien = E.spiele(k).map(p => p.name === 'g800002' ? abbruch(p, 'genmove W') : p.name === 'f900001' ? abbruch(p, `play W ${M.zuGtp(zuege[9])}`) : E.partie(p, zuege, k)); partien[3].laufProtokoll.abstuerze = [E.absturz(spiel('g800003'), 0, {zuege: 8, befehl: 'genmove B'})];
  [U.selbstspiel, U.fremd, U.absturz, einAbsturz, U.absturz, U.fremd].forEach((ungeprueft, i) => feldprobe(partien[i].partie, partien[i], y => !W.P.plane(partien.with(i, y), new Set(), k).gruende.length, ungeprueft));
  /* Eine Kopfdatei: Auch ohne Partien nennt der Plan dieselben Gründe, solange sie stimmt */
  const gruende = koepfe => text(W.A.pruefePlan({partien: [], koepfe, partienDateien: []}, new Set(), meta, KLEIN).gruende), vorher = gruende(r.koepfe); feldprobe('Kopf der Partien', r.koepfe[1], y => gruende(r.koepfe.with(1, y)) === vorher, U.kopf);
  /* Eine Stellung durch die ganze Prüfung, nur ohne Gruppen und Statistik. Im zweiten Kandidaten lehnt KataGo ab. gelost: Stellungen in Farbtausch und Gegenprobe */
  const plan = W.P.plane(r.partien, r.bekannt, KLEIN), id = waehle(true, 'wiederholung'), z = structuredClone(datensatz(id)), antwort = z.katago[z.kandidaten[1].feld]; z.katago[z.kandidaten[1].feld] = {id: antwort.id, fehler: 'Illegal move'};
  const gueltig_ = (gelost, zeilen, original = [], metas = r.metas) => mit(W.A, 'pruefePlan', () => ({...plan, gruende: [], ausfaelle: [], entscheidungen: plan.entscheidungen.filter(e => zeilen.some(x => x.id === e.id) || e.id === gelost[0]), farbtausch: gelost, gegenprobe: gelost, wiederholung: [id]}), () => mit(W.P, 'gruppiere', () => ({gruppe: new Map(), quellen: []}), () => mit(W.Q, 'ergebnis', () => ({}), () => auswerten(W, {...r, zeilen, original, metas}, {...KLEIN, wiederholung: 1, ohneUrteil: 0.5})))).gueltig;
  feldprobe('Stellung', z, y => gueltig_([], [y]), U.stellung, U.ohneGegenprobe); feldprobe('Kopf der Rechnung', r.metas[1], y => gueltig_([], [z], [], r.metas.with(1, y)), U.kopf);
  const voll = {...z, farbtausch: {bretter: 65 * z.kandidaten.length, falsch: 0}}, gegen = {id, stellung: z.stellung, zug: z.zug, q: z.q, kinder: z.kinder, roll: Object.fromEntries(z.kandidaten.map(x => [x.feld, x.roll.heute]))};
  feldprobe('Stellung in jedem Los', voll, y => gueltig_([id], [y], [gegen]), U.stellung); feldprobe('Gegenprobe', gegen, y => gueltig_([id], [voll], [y]));
  /* Ohne Suche braucht es eine zweite Stellung, sonst wäre kein Urteil wiederholt */
  const ohne = {id: waehle(false, 'wiederholung')}; Object.assign(ohne, {stellung: datensatz(ohne.id).stellung, ohneSuche: 'Pass vor der Suche'}); const ohneVoll = {...ohne, farbtausch: {bretter: 1, falsch: 0}};
  feldprobe('Stellung ohne Suche', ohne, y => gueltig_([], [y, z]), U.ohneSuche); feldprobe('Stellung ohne Suche in jedem Los', ohneVoll, y => gueltig_([ohne.id], [y, z], [ohne])); feldprobe('Gegenprobe ohne Suche', ohne, y => gueltig_([ohne.id], [ohneVoll, z], [y]));
}],
regel1: ['Regel 1: Jeder Teil nennt die verlangten Prüfsummen, genau einmal', W => verletzt(W, [['Partien', 'koepfe', ['commit', 'stand', 'index', 'werkzeug', 'duell']], ['Rechnung', 'metas', ['commit', 'stand', 'index', 'werkzeug', 'katago', 'netz', 'konfiguration']]].flatMap(([was, l, felder]) => [
  ...felder.map(f => [`${was}, ${f}`, d => { d[l][2][f] = 'f'.repeat(64); }, new RegExp(`^Regel 1: ${was}, Teil 2: ${f} ist f{12} statt [0-9a-f]{12}$`)]), [`${was}, eine Angabe fehlt`, d => { delete d[l][0].index; }, new RegExp(`^Regel 1: ${was}, Teil 0: index ist undefined statt [0-9a-f]{12}$`)],
  [`${was}, ein Teil fehlt`, d => { d[l].splice(1, 1); }, new RegExp(`^Vollständigkeit: ${was}, Teil 1: 0 Kopfdateien statt einer$`)], [`${was}, ein Teil doppelt`, d => { d[l].push(d[l][3]); }, new RegExp(`^Vollständigkeit: ${was}, Teil 3: 2 Kopfdateien statt einer$`)],
  ...[4, -1, 0.5, '0'].map(teil => [`${was}, fremder Teil ${text(teil)}`, d => { d[l].push({...d[l][0], teil}); }, new RegExp(`^Vollständigkeit: ${was}: Kopfdatei eines fremden Teils$`)])]))],
regel2: ['Regel 2: Eine fehlende, doppelte, fremde, abgebrochene oder falsch gespielte Partie macht den ganzen Lauf ungültig', W => verletzt(W, [
  ['fehlt', d => { d.partien.splice(30, 1); }, /^Regel 2: Partie g800007 fehlt$/], ['doppelt', d => { d.partien.push(d.partien[5]); }, /^Regel 2: Partie s5005 ist doppelt$/], ['fremd', d => { d.partien.push({...d.partien[5], partie: 's5024'}); }, /^Regel 2: Partie s5024 gehört nicht zum Spielplan$/],
  ['abgebrochen', d => { d.partie('g800002').abgebrochen = 'GNU Go antwortet nicht'; }, /^Regel 2: Partie g800002: abgebrochen \(GNU Go antwortet nicht\), kein nachgewiesen wiederholter Absturz von GNU Go$/], ['Bedingung', d => { d.partie('f900012').vorgabe = 6; }, /^Regel 2: Partie f900012: vorgabe ist 6 statt 0$/], ['mehrere auf einmal', d => { d.partien.shift(); d.partie('s5003').komi = 0; d.partie('s5003').seed = 1; }, /^Regel 2: Partie (s5000 fehlt|s5003: seed ist 1 statt 5003)$/]])],
abstuerze: ['Regel 2: Fehlen zwei Partien, weil GNU Go zweimal an derselben Stelle abstürzt, stimmt das Ergebnis mit der zweiten Rechnung überein, und der Bericht nennt jeden Absturz. Bei einer dritten gibt es kein Urteil', W => {
  const r = abgestuerzt(), a = auswerten(W, r); pruefe(a.gueltig, `trotzdem ungültig: ${a.gruende.slice(0, 3).join(' | ')}`); gleicht({...a, urteile: ohneGruende(a.urteile)}, zweitens(r), 'Ergebnis'); pruefeListe([a.umfang.geplant, a.umfang.benutzt, a.ausfaelle.length], [96, 88, 8], 'Umfang');
  const b = W.B.bericht(a); pruefeGleich(unlesbar(b), null, 'unlesbar'); for (const x of ['GNU Go wurde 4-mal nach einem Absturz neu gestartet und stürzte 2-mal an derselben Stelle wieder ab, geduldet sind höchstens 2.\n- Absturz in Partie g800003 (Nr. 3,', '- Absturz in Partie g800012 (Nr. 12, Seed 800012): nach 81 Zügen bei `genmove W`, Signal SIGSEGV. Neustart mit Seed 807931: Absturz an derselben Stelle, die Partie fällt weg.\n', '- Absturz in Partie f900012 (Nr. 12, Seed 900012): nach 80 Zügen bei `estimate_score`, Signal SIGSEGV. Neustart mit Seed 907931: Absturz an derselben Stelle, die Partie fällt weg.\n',
    '- 96 Entscheidungen geplant, 8 ausgefallen, 88 benutzt,', '- Ausgefallen, GNU Go stürzt zweimal an derselben Stelle ab: 4 (g800012-160, g800012-200, f900012-160, f900012-200)\n']) pruefe(b.includes(x), `im Bericht fehlt „${x}“`);
  verletzt(W, [['dritte Partie', d => { for (const name of ['g800011', 'g800012', 'f900012']) d.partien[d.partien.findIndex(p => p.partie === name)] = E.abbruch(spiel(name)); }, /^Regel 2: GNU Go stürzt zweimal an derselben Stelle ab, in 3 Partien statt höchstens 2: g800011, g800012, f900012$/]]);
  /* Auch ohne Urteil stehen alle Abstürze da: die drei wiederholten und die beiden, nach denen die Partie weiterging */
  const d = satz(), namen = ['g800003', 'g800011', 'g800012', 'f900003', 'f900012']; for (const name of [namen[1], namen[2], namen[4]]) d.partien[d.partien.findIndex(p => p.partie === name)] = E.abbruch(spiel(name)); const drei = auswerten(W, d), text_ = W.B.bericht(drei);
  pruefeListe([drei.gueltig, drei.gelesenePartien, drei.abstuerze], [false, 48, namen.map(name => { const p = spiel(name), {zuege, befehl, ursache} = {zuege: 80, befehl: 'genmove B', ursache: 'code null, signal SIGSEGV', ...(p.q === 'f' ? {befehl: 'estimate_score'} : name === 'g800012' ? {zuege: 81, befehl: 'genmove W'} : {})}, wiederholt = !/3$/.test(name); return {partie: name, nr: p.nr, seed: p.seed, zuege, befehl, ursache, neustart: p.seed + 7919, wiederholt, abgebrochen: wiederholt, weitere: []}; })], 'Abstürze ohne Urteil');
  pruefe(text_.endsWith('g800011, g800012, f900012\n\nAbstürze von GNU Go, wie aufgezeichnet und nicht geprüft: in 5 von 48 gelesenen Partien.\n\n' + namen.map((name, i) => `- Absturz in Partie ${name} (Nr. ${spiel(name).nr}, Seed ${spiel(name).seed}): nach ${i === 2 ? 81 : 80} Zügen bei \`${['genmove B', 'genmove B', 'genmove W', 'estimate_score', 'estimate_score'][i]}\`, Signal SIGSEGV. Neustart mit Seed ${spiel(name).seed + 7919}: ${[1, 2, 4].includes(i) ? 'Absturz an derselben Stelle, Partie abgebrochen' : 'Partie zu Ende gespielt'}.\n`).join('')), `Bericht ohne Urteil: ${text_.slice(-900)}`);
}],
absturzliste: ['Abstürze ohne Prüfung: auch aus Partien, die gegen eine Regel verstoßen, mit jeder Angabe, die aufgezeichnet ist, und ohne ein Ergebnis', W => {
  const r = abgestuerzt(), liste = l => W.P.abstuerzeUngeprueft(l, KLEIN), segv = 'code null, signal SIGSEGV', ohneZusatz = ({abgebrochen, weitere, ...x}) => { pruefeListe([abgebrochen, weitere], [x.wiederholt, []], x.partie); return x; }; pruefeListe(liste([...r.partien].reverse()).map(ohneZusatz), W.P.plane(r.partien, r.bekannt, KLEIN).abstuerze, 'in gültigen Partien dieselben, auch bei anderer Reihenfolge der Dateien');
  const p = spiel('g800011'), basis = {partie: 'g800011', nr: 11, seed: 800011, zuege: 80, befehl: 'genmove B', ursache: segv, neustart: 807930, wiederholt: false, abgebrochen: true, weitere: []}, zweiter = {seed: 807930, zuege: 80, befehl: 'genmove B', ursache: segv}, anfang = 'Absturz in Partie g800011 (Nr. 11, Seed 800011): nach 80 Zügen bei `genmove B`, Signal SIGSEGV. ', a = (n, x) => E.absturz(p, n, x), mitAbstuerzen = l => { const x = E.abbruch(p); x.laufProtokoll.abstuerze = l; return x; }, fertig_ = partieVon('g800011'), bericht = l => W.B.bericht({commit: COMMIT, stand: M.STAND, gueltig: false, gruende: ['x'], gelesenePartien: 1234, abstuerze: l});
  for (const [was, x, soll, zeile] of [['an derselben Stelle', E.abbruch(p), {...basis, wiederholt: true}, `${anfang}Neustart mit Seed 807930: Absturz an derselben Stelle, Partie abgebrochen.`],
    ['an anderer Stelle', mitAbstuerzen([a(0), a(1, {zuege: 78, befehl: 'play W D4'})]), {...basis, weitere: [{...zweiter, zuege: 78, befehl: 'play W D4'}]}, `${anfang}Neustart mit Seed 807930: erneuter Absturz nach 78 Zügen bei \`play W D4\`, Signal SIGSEGV, Partie abgebrochen.`],
    ['mit anderer Ursache', mitAbstuerzen([a(0), a(1, {ursache: 'code 1, signal null'})]), {...basis, weitere: [{...zweiter, ursache: 'code 1, signal null'}]}, `${anfang}Neustart mit Seed 807930: erneuter Absturz nach 80 Zügen bei \`genmove B\`, Exit 1, Partie abgebrochen.`],
    ['drei Abstürze', mitAbstuerzen([a(0), a(1), a(2)]), {...basis, weitere: [zweiter, {...zweiter, seed: 815849}]}, `${anfang}Neustart mit Seed 807930: erneuter Absturz nach 80 Zügen bei \`genmove B\`, Signal SIGSEGV, erneuter Absturz nach 80 Zügen bei \`genmove B\`, Signal SIGSEGV, Partie abgebrochen.`],
    ['nur einer, trotzdem abgebrochen', mitAbstuerzen([a(0)]), {...basis, neustart: null}, `${anfang}Seed des Neustarts unbekannt: Partie abgebrochen.`],
    ['weitergespielt, aber gegen eine Regel', {...fertig_, komi: 0, neustarts: 1, laufProtokoll: {abstuerze: [a(0)]}}, {...basis, abgebrochen: false}, `${anfang}Neustart mit Seed 807930: Partie zu Ende gespielt.`],
    ['unlesbar', {...E.abbruch(p), laufProtokoll: {abstuerze: [null, {zuege: 'x', meldung: 7}]}}, {...basis, seed: null, zuege: null, befehl: null, ursache: null, neustart: null, weitere: [{seed: null, zuege: null, befehl: null, ursache: null}]}, 'Absturz in Partie g800011 (Nr. 11, Seed unbekannt): nach unbekannt Zügen bei unbekanntem Befehl, Ursache unbekannt. Seed des Neustarts unbekannt: erneuter Absturz nach unbekannt Zügen bei unbekanntem Befehl, Ursache unbekannt, Partie abgebrochen.']]) {
    const l = liste([x]); pruefeListe(l, [soll], was); const b = bericht(l); pruefe(b.endsWith(`in 1 von 1 234 gelesenen Partien.\n\n- ${zeile}\n`), `${was}, im Bericht: ${b.split('\n').at(-2)}`);
  }
  pruefeListe(liste([{...E.abbruch(p), partie: 'x1'}, partieVon('s5000'), {...fertig_, laufProtokoll: undefined}, {...fertig_, laufProtokoll: {abstuerze: 'x'}}, E.abbruch(spiel('g800002'))]).map(x => x.partie), ['g800002', 'x1'], 'fremde Partie zuletzt, ohne Aufzeichnung keine'); pruefe(bericht([]).endsWith('in 0 von 1 234 gelesenen Partien.\n'), 'ohne Absturz');
}],
regel3: ['Regel 3: Jede Entscheidung ist da oder mit Grund ausgefallen, Farben und Zeitpunkte werden gezählt', W => {
  const a = waehle(true), b = waehle(false); verletzt(W, [
    ['fehlt', d => { d.zeilen.splice(d.zeilen.findIndex(z => z.id === b), 1); }, new RegExp(`^Regel 3: Rohdaten: ${b} fehlt ohne Grund$`)], ['doppelt', d => { d.zeilen.push(d.zeile(a)); }, new RegExp(`^Vollständigkeit: Rohdaten: ${a} ist doppelt$`)], ['ausgefallene ist doch da', d => { d.zeilen.push({...d.zeile(a), id: 's5001-200'}); }, /^Vollständigkeit: Rohdaten: s5001-200 gehört nicht zum Plan$/],
    ...[['leerer Grund', ''], ['Grund ist keine Schrift', 5], ['Grund ist null', null]].map(([n, x]) => [n, d => { ohneSuche(d.zeile(a), x); }, new RegExp(`^Regel 3: ${a}: Ausfall ohne Grund$`)]), ['Grund, aber doch Kandidaten', d => { d.zeile(a).ohneSuche = 'Pass vor der Suche'; }, new RegExp(`^Regel 3: ${a}: Ausfall ohne Grund$`)]]);
  pruefeListe(erlaubt(W, 'ohne Suche mit Grund', d => { ohneSuche(d.zeile(a), 'Aufgabe'); }).ausfaelle.filter(x => x.id === a), [{id: a, grund: 'ohne Suche: Aufgabe'}], 'der Grund steht im Ergebnis'); let gezaehlt = null;
  mit(W.P, 'pruefeZahlen', (ids, konfig) => { gezaehlt = [ids.length, new Set(ids).size, konfig === KLEIN]; return ['Regel 3: Probe']; }, () => verletzt(W, [['Zahlen passen nicht', () => {}, /^Regel 3: Probe$/]])); pruefeListe(gezaehlt, [96, 96, true], 'gezählt werden alle geplanten Entscheidungen, auch ausgefallene');
}],
vollstaendig: ['Vollständigkeit: Stellung, Wurzelliste und Kandidaten gehören zur Entscheidung', W => {
  const a = waehle(true), st = roh('zufall').stelle(roh('zufall').plan.uebrig.find(e => e.id === a)), kein = z => z.kinder.findIndex(([f]) => !z.kandidaten.some(k => k.feld === f)), fall = (name, f, was) => [name, d => { f(d.zeile(a)); }, new RegExp(`^Vollständigkeit: ${a}: ${was}$`)], wurzel = 'Wurzelliste oder Q fehlt oder ist nicht endlich';
  verletzt(W, [fall('andere Stellung', z => { z.stellung = 'x'; }, 'gerechnet auf einer anderen Stellung'), fall('keine Wurzelliste', z => { delete z.kinder; }, wurzel), fall('leere Wurzelliste', z => { z.kinder = []; }, wurzel), fall('besetztes Feld', z => { z.kinder[kein(z)][0] = st.brett.findIndex(c => c); }, wurzel), fall('Feld außerhalb', z => { z.kinder[kein(z)][0] = 361; }, wurzel),
    fall('negatives Startgewicht', z => { z.kinder[kein(z)][1] = -0.1; }, wurzel), fall('Startgewicht fehlt', z => { z.kinder[kein(z)][1] = null; }, wurzel), fall('Q fehlt', z => { z.q = null; }, wurzel), fall('Kind doppelt', z => { z.kinder.push([...z.kinder[0]]); }, 'ein Wurzelkind steht doppelt'), fall('Kind doppelt, anderes Startgewicht', z => { z.kinder.push([z.kinder[0][0], 0.01]); }, 'ein Wurzelkind steht doppelt'),
    fall('Startgewichte ergeben zu viel', z => { z.kinder[kein(z)][1] += 2 * GRENZE.startgewichte; }, 'die Startgewichte ergeben nicht 1'), fall('Startgewichte ergeben zu wenig', z => { z.kinder[kein(z)][1] -= 2 * GRENZE.startgewichte; }, 'die Startgewichte ergeben nicht 1'), fall('fremder Zug gespielt', z => { z.zug = st.brett.findIndex((c, i) => !c && !z.kinder.some(k => k[0] === i)); }, 'der gespielte Zug steht nicht in der Wurzelliste'),
    fall('Kandidaten in anderer Folge', z => { z.kandidaten.reverse(); }, 'nicht die gelosten Kandidaten'), fall('ein Kandidat fehlt', z => { z.kandidaten.pop(); }, 'nicht die gelosten Kandidaten'), fall('ein Kandidat doppelt', z => { z.kandidaten.push(z.kandidaten[0]); }, 'nicht die gelosten Kandidaten'), fall('anderes Startgewicht', z => { k0(z).startgewicht += 1e-15; }, 'nicht die gelosten Kandidaten'), fall('Kandidaten fehlen', z => { delete z.kandidaten; }, 'nicht die gelosten Kandidaten')]);
  erlaubt(W, 'Startgewichte innerhalb der Grenze', d => { const z = d.zeile(a); z.kinder[kein(z)][1] += GRENZE.startgewichte / 2; }); erlaubt(W, 'ein Startgewicht genau 0', d => { const z = d.zeile(a), i = kein(z), j = z.kinder.findIndex(([f], n) => n > i && !z.kandidaten.some(k => k.feld === f)); z.kinder[j][1] += z.kinder[i][1]; z.kinder[i][1] = 0; });
}],
regel4: ['Regel 4: Die sechs Teile ergeben überall den Wert, was sich zählen lässt, stimmt mit dem Brett, und der Farbtausch ist an den gelosten geprüft', W => {
  const a = waehle(true), t = waehle(false, 'farbtausch'), fall = (name, f, was) => [name, d => { f(k0(d.zeile(a))); }, new RegExp(`^Regel 4: ${a}: ${gtp0(a)}: ${was}$`)], zaehlen = 'Steine, Gefangene oder Freiheiten nach dem Zug kommen beim Nachzählen anders heraus', tausch = (name, f, id = t) => [name, d => { f(d.zeile(id)); }, new RegExp(`^Regel 4: ${id}: der Farbtausch fehlt oder ergibt nicht das Erwartete$`)];
  verletzt(W, [fall('nach dem Zug', k => { k.nach.teile[4] += 10; }, 'die sechs Teile ergeben nicht den Wert des Bretts nach dem Zug'), fall('Wert nach dem Zug', k => { k.nach.heute++; }, 'die sechs Teile ergeben nicht den Wert des Bretts nach dem Zug'), fall('letzte Endstellung', k => { k.roll.teile[4][63] += 10; }, 'die sechs Teile ergeben nicht den Wert einer Endstellung'), fall('Wert der ersten Endstellung', k => { k.roll.heute[0]--; }, 'die sechs Teile ergeben nicht den Wert einer Endstellung'),
    ...['Gefangene', 'Steine', 'eigene Freiheiten', 'gegnerische Freiheiten'].map((n, i) => fall(`${n}, Summe bleibt gleich`, k => { k.nach.teile[i] += 5; k.nach.teile[5] -= 5; }, zaehlen)), ...[0, 1].map(i => fall(`freie Punkte, ${i ? 'gegnerische' : 'eigene'}`, k => { k.nach.einmal[i]++; }, zaehlen)),
    /* An einer Endstellung bleibt nur die Schranke: Ein freier Punkt grenzt an eine bis vier Ketten derselben Farbe */
    ...[0, 1].flatMap(i => [['mehr als Freiheiten', (s, l, j) => s + 1], ['weniger als ein Viertel der Freiheiten', s => Math.ceil(s / 4) - 1], ['keine ganze Zahl', (s, l, j) => l[j] - 0.5], ['negativ', () => -1000]].map(([was, f]) => fall(`Endstellung, ${i ? 'gegnerische' : 'eigene'} freie Punkte ${was}`, k => { const j = frei(k, i, 9); k.roll.einmal[i][j] = f(Math.abs(k.roll.teile[2 + i][j]) / 3, k.roll.einmal[i], j); }, 'freie Punkte und Freiheiten einer Endstellung passen nicht zusammen'))),
    tausch('Farbtausch fehlt', z => { delete z.farbtausch; }), tausch('ein Brett falsch', z => { z.farbtausch.falsch = 1; }), tausch('ein Brett zu wenig', z => { z.farbtausch.bretter--; }), tausch('nur die Bretter nach dem Zug', z => { z.farbtausch.bretter = 8; }), tausch('ohne Suche, aber viele Bretter', z => { ohneSuche(z); z.farbtausch.bretter = 520; }), tausch('ohne Suche, Farbtausch fehlt', z => { ohneSuche(z); delete z.farbtausch; })]);
  for (const i of [0, 1]) for (const [was, teiler] of [['jeder freie Punkt an einer Kette', 1], ['jeder an vier Ketten', 4]]) erlaubt(W, `Endstellung, ${was}`, d => { const k = k0(d.zeile(a)), j = frei(k, i, 4); k.roll.einmal[i][j] = Math.abs(k.roll.teile[2 + i][j]) / 3 / teiler; });
  const ohne = erlaubt(W, 'ohne Suche, nur das Ausgangsbrett', d => { ohneSuche(d.zeile(t)); }); pruefeListe([ohne.umfang.gegenprobe, ohne.umfang.farbtausch], [{gelost: 10, mitSuche: 10}, {gelost: 10, mitSuche: 9}], 'Farbtausch an allen Brettern');
  pruefe(W.B.bericht(ohne).includes(' Farbtausch: an 9 von 10 gelosten Stellungen alle Bretter geprüft, an 1 ohne Suche nur das Ausgangsbrett.'), 'im Bericht');
}],
regel5: ['Regel 5: Eine zweite Kettenzählung muss an jedem Kandidaten bei Zug 200 dasselbe ergeben', W => {
  const a = waehle(true), e = roh('zufall').plan.uebrig.find(x => x.id === a), brett = roh('zufall').stelle(e).brett, feld = datensatz(a).kandidaten[7].feld, echt = W.Z.angrenzendeKettenZweitens;
  mit(W.Z, 'angrenzendeKettenZweitens', (b, f, c) => echt(b, f, c) + (f === feld && c === e.amZug && text([...b]) === text([...brett]) ? 1 : 0), () => verletzt(W, [['eine Abweichung', () => {}, new RegExp(`^Regel 5: ${a}: ${M.zuGtp(feld)}: die zweite Zählung ergibt eine andere Zahl angrenzender Ketten$`)]]));
}],
regel6: ['Regel 6: Die unveränderte Engine hat an den gelosten Stellungen dieselbe Suche und dieselben Rollouts', W => {
  const g0 = waehle(true, 'gegenprobe'), suche = new RegExp(`^Regel 6: ${g0}: Zug, Q oder Wurzelliste der unveränderten Engine weicht ab$`), rollout = new RegExp(`^Regel 6: ${g0}: ein wiederholter Rollout hat einen anderen Wert$`), fall = (name, f, muster) => [name, d => { f(d.gegen(g0), d); }, muster], letzte = o => Object.values(o.roll).at(-1);
  verletzt(W, [['Gegenprobe fehlt', d => { d.original.splice(d.original.findIndex(x => x.id === g0), 1); }, new RegExp(`^Regel 6: Gegenprobe: ${g0} fehlt ohne Grund$`)], ['Gegenprobe doppelt', d => { d.original.push(d.gegen(g0)); }, new RegExp(`^Vollständigkeit: Gegenprobe: ${g0} ist doppelt$`)], ['Gegenprobe einer anderen', d => { d.original.push({...d.gegen(g0), id: waehle(true)}); }, new RegExp(`^Vollständigkeit: Gegenprobe: ${waehle(true)} gehört nicht zum Plan$`)],
    fall('andere Stellung', o => { o.stellung = 'x'; }, new RegExp(`^Regel 6: ${g0}: Gegenprobe auf einer anderen Stellung$`)), fall('anderer Zug', o => { o.zug = o.kinder.find(k => k[0] !== o.zug)[0]; }, suche), fall('Q in der letzten Stelle', o => { o.q += 2 ** -52; }, suche), fall('Startgewicht in der letzten Stelle', o => { o.kinder[3][1] += 2 ** -52; }, suche), fall('andere Folge der Kinder', o => { o.kinder.reverse(); }, suche), fall('ein Kind fehlt', o => { o.kinder.pop(); }, suche),
    fall('ein Rollout anders', o => { letzte(o)[63]++; }, rollout), fall('ein Rollout fehlt', o => { letzte(o).pop(); }, rollout), fall('ein Kandidat fehlt', o => { delete o.roll[Object.keys(o.roll)[0]]; }, rollout), fall('Rollouts fehlen in den Rohdaten', (o, d) => { delete k0(d.zeile(g0)).roll; }, new RegExp(`${rollout.source}|^Regel 9: ${g0}: `)), fall('nur die Gegenprobe ohne Suche', o => { ohneSuche(o); }, new RegExp(`${suche.source}|${rollout.source}`)), fall('nur die Gegenprobe mit Suche', (o, d) => { ohneSuche(d.zeile(g0)); }, new RegExp(`^Regel 6: ${g0}: die unveränderte Engine sucht hier$`)),
    fall('beide ohne Suche, anderer Grund', (o, d) => { ohneSuche(d.zeile(g0)); ohneSuche(o, 'Aufgabe'); }, new RegExp(`^Regel 6: ${g0}: die unveränderte Engine sucht hier$`))]);
  /* Ohne Suche gibt es nur den Grund zu vergleichen. Der Bericht nennt, an wie vielen Stellungen es mehr war. */
  const ohne = erlaubt(W, 'beide ohne Suche', d => { ohneSuche(d.zeile(g0)); ohneSuche(d.gegen(g0)); }); pruefeListe([ohne.umfang.gegenprobe, ohne.umfang.farbtausch], [{gelost: 10, mitSuche: 9}, {gelost: 10, mitSuche: 10}], 'verglichene Gegenproben');
  pruefe(W.B.bericht(ohne).includes('- Gegenprobe mit der unveränderten Engine: an 9 von 10 gelosten Stellungen Zug, Q, Wurzelliste und alle Rollouts gleich, an 1 ohne Suche nur der Grund gleich. Farbtausch: an 10 von 10 gelosten Stellungen alle Bretter geprüft.'), 'im Bericht');
}],
regel7: ['Regel 7: Jede Antwort gehört zu ihrer Anfrage, höchstens 5 % Absagen, sechs wiederholte Urteile im Mittel höchstens 1 Punkt daneben', W => {
  const a = waehle(true), w = waehle(true, 'wiederholung'), {plan} = roh('zufall'), fall = (name, f, was, id = a) => [name, d => { const z = d.zeile(id); f(z, antwort0(z)); }, new RegExp(`^Regel 7: ${id}: (${was})$`)], hier = gtp0(a);
  verletzt(W, [fall('Antwort fehlt', z => { delete z.katago[k0(z).feld]; }, `nicht zu jedem Kandidaten genau eine Antwort von KataGo|${hier}: Urteil fehlt`), fall('eine Antwort zu viel', (z, x) => { z.katago[z.kinder.find(([f]) => !z.katago[f])[0]] = x; }, 'nicht zu jedem Kandidaten genau eine Antwort von KataGo'), fall('gar keine Antworten', z => { delete z.katago; }, 'nicht zu jedem Kandidaten genau eine Antwort von KataGo|[A-T]\\d+: Urteil fehlt'),
    fall('andere Anfrage', (z, x) => { x.id = z.katago[z.kandidaten[1].feld].id; }, `${hier}: Antwort gehört zu einer anderen Anfrage`), fall('anderer Halbzug', (z, x) => { x.turnNumber--; }, `${hier}: Halbzug oder Seite am Zug der Antwort weicht ab`), fall('andere Seite', (z, x) => { x.currentPlayer = x.currentPlayer === 'B' ? 'W' : 'B'; }, `${hier}: Halbzug oder Seite am Zug der Antwort weicht ab`), fall('zu wenige Besuche', (z, x) => { x.visits = 63; }, `${hier}: 63 Besuche statt 64`), fall('Vorsprung nicht endlich', (z, x) => { x.scoreLead = null; }, `${hier}: Vorsprung nicht endlich`),
    fall('Wiederholung fehlt', z => { delete z.wiederholt; }, `${gtp0(w)}: Urteil fehlt`, w), fall('Wiederholung zu wenige Besuche', z => { z.wiederholt[k0(z).feld].visits = 63; }, `${gtp0(w)}: 63 Besuche statt 64`, w), fall('Wiederholung eines anderen Kandidaten', z => { z.wiederholt = {[z.kandidaten[1].feld]: z.katago[z.kandidaten[1].feld]}; }, `${gtp0(w)}: Urteil fehlt`, w)]);
  /* 736 Urteile, 5 % davon sind 36,8. Eines ist schon abgelehnt. Bei der gelosten Wiederholung bleibt genug übrig. */
  const absagen = n => d => { for (const {id} of d.plan.uebrig) { const z = d.zeilen.find(y => y.id === id); if (!z.kandidaten || d.plan.wiederholung.includes(id) || Object.values(z.katago).some(x => x.fehler)) continue; for (const [f, x] of Object.entries(d.zeile(id).katago)) { if (!n--) return; d.zeilen.find(y => y.id === id).katago[f] = {id: x.id, fehler: 'Illegal move'}; } } };
  verletzt(W, [['37 Absagen', absagen(36), /^Regel 7: KataGo lehnt 37 von 736 Urteilen ab$/]]); pruefeListe(erlaubt(W, '36 Absagen', absagen(35)).abgelehnt.length, 36, 'abgelehnt');
  /* Zwei Entscheidungen weniger, dann sind 36 genau 5 % */
  const zwei = f => d => { for (const x of [true, false]) ohneSuche(d.zeile(waehle(x))); f(d); }; pruefeListe(erlaubt(W, 'genau 5 %', zwei(absagen(35))).umfang.urteile, 720, 'Urteile'); verletzt(W, [['eine mehr als 5 %', zwei(absagen(36)), /^Regel 7: KataGo lehnt 37 von 720 Urteilen ab$/]]);
  /* Von zehn gelosten zählen die ersten sechs mit zwei Urteilen. folge: Vorsprung und Wiederholung je Los, der Betrag ist genau die Differenz. */
  const brauchbar = plan.wiederholung.filter(id => { const z = datensatz(id); return z.kandidaten && !antwort0(z).fehler; }), setze = l => d => l.forEach((x, i) => { const z = d.zeile(brauchbar[i]), f = k0(z).feld; if (x === null) z.wiederholt[f] = {id: z.wiederholt[f].id, fehler: 'x'}; else { z.katago[f].scoreLead = 8; z.wiederholt[f].scoreLead = 8 + x; } }); pruefe(brauchbar.length >= 8, 'genug Lose für die Reserve');
  verletzt(W, [['im Mittel über 1', setze([1, -1, 1, 1, 1, 1 + 2 ** -20]), /^Regel 7: 6 wiederholte Urteile weichen im Mittel um mehr als 1 Punkt ab$/], ['nur fünf übrig', setze(brauchbar.map((_, i) => i < 5 ? 0 : null)), /^Regel 7: nur 5 statt 6 wiederholte Urteile$/], ['Abweichungen heben sich nicht auf', setze([7, -7, 0, 0, 0, 0]), /^Regel 7: 6 wiederholte Urteile weichen/]]);
  for (const [name, l, betrag] of [['genau 1', [1, -1, 1, -1, 1, 1], 1], ['eine Wiederholung abgelehnt, die nächste rückt nach', [null, 0.5, 0.5, 0.5, 0.5, 0.5, 2], 0.75], ['die Reserve zählt nicht', [0, 0, 0, 0, 0, 0, 500, 500], 0]]) pruefeListe(erlaubt(W, name, setze(l)).wiederholung, {n: 6, betrag}, name);
}],
regel8: ['Regel 8: „ersetzt“ lässt in beiden Messungen das Mittel vor dem tanh stehen', W => {
  const verschoben = (um, f) => mit(W.R.BEWERTER, 'ersetzt', (x, l, c) => x - l + c + um, f), d = satz(); for (const vz of [1, -1]) { verschoben(vz * 2 * GRENZE.niveau, () => verletzt(W, [['Niveau verschoben', () => {}, /^Regel 8: \S+: „ersetzt“ verschiebt in (C3|B) das Mittel vor dem tanh$/]])); verschoben(vz * GRENZE.niveau / 2, () => erlaubt(W, 'Niveau innerhalb der Grenze', () => {})); }
  pruefeListe(verschoben(1, () => auswerten(W, d)).gruende.length, 2 * 92, 'jede Entscheidung, C3 und B');
}],
regel9: ['Regel 9: Alle Werte sind da und endlich, die vier Beiträge ergeben D₂₀₀', W => {
  const a = waehle(true), fall = (name, f) => [name, d => { f(k0(d.zeile(a))); }, new RegExp(`^Regel 9: ${a}: ${gtp0(a)}: Werte fehlen oder sind nicht endlich$`)];
  verletzt(W, [fall('nach fehlt', k => { delete k.nach; }), fall('Wert nach dem Zug', k => { k.nach.heute = null; }), fall('fünf Teile nach dem Zug', k => { k.nach.teile.pop(); }), fall('ein Teil nach dem Zug', k => { k.nach.teile[2] = null; }), fall('freie Punkte nach dem Zug', k => { delete k.nach.einmal; }), fall('nur eigene freie Punkte', k => { k.nach.einmal.pop(); }), fall('Rollouts fehlen', k => { delete k.roll; }), fall('63 Rollouts', k => { k.roll.heute.pop(); }), fall('65 Rollouts', k => { k.roll.heute.push(0); }), fall('ein Rollout nicht endlich', k => { k.roll.heute[63] = null; }),
    fall('fünf Teile', k => { k.roll.teile.pop(); }), fall('sieben Teile', k => { k.roll.teile.push(k.roll.teile[0].map(() => 0)); }), fall('ein Teil zu kurz', k => { k.roll.teile[2].pop(); }), fall('ein Teil nicht endlich', k => { k.roll.teile[5][0] = null; }), fall('freie Punkte fehlen', k => { delete k.roll.einmal; }), fall('eine Reihe freier Punkte', k => { k.roll.einmal.pop(); }), fall('freie Punkte zu kurz', k => { k.roll.einmal[1].pop(); }), fall('freie Punkte nicht endlich', k => { k.roll.einmal[0][5] = null; })]);
  mit(W.Z.PAARARTEN, 3, 'vergessen', () => verletzt(W, [['eine Paarart fehlt', () => {}, /^Regel 9: die vier Beiträge ergeben in C3 nicht D bei Zug 200$/]]));
  /* Jedes Mittel um d zu groß: Die vier Beiträge zusammen liegen dann um 3d neben D₂₀₀ */
  const T = require('../auswertung/zugpaare/statistik.js'), echt = T.mittel, daneben = (d, f) => mit(T, 'mittel', (...x) => { const m = echt(...x); return {...m, wert: m.wert === null ? null : m.wert + d}; }, f); daneben(GRENZE.beitraege / 2, () => verletzt(W, [['Beiträge knapp daneben', () => {}, /^Regel 9: die vier Beiträge ergeben in C3 nicht D bei Zug 200$/]])); daneben(GRENZE.beitraege / 5, () => erlaubt(W, 'Beiträge innerhalb der Grenze', () => {}));
  /* Ein nicht endlicher Wert in der Rechnung heißt auch Regel 9; ein anderer Fehler bricht ab, statt als Grund zu erscheinen */
  mit(T, 'mittel', (Z, l) => echt(Z, l.map(x => ({...x, x: x.x / 0}))), () => verletzt(W, [['nicht endlich', () => {}, /^Regel 9: Zähler ist nicht endlich$/]])); pruefeGleich((wirft(() => mit(T, 'mittel', () => { throw new Error('Absturz'); }, () => auswerten(W, satz()))) || {}).message, 'Absturz', 'anderer Fehler');
}]};

/* ── Prüfungen: Bericht und Dateien ─────────────────────────────────────── */
/* Alle Tabellen eines Berichts als Zeilen von Zellen: Zeile 0 ist der Kopf, Zeile 1 der Strich darunter */
const tabellen = md => { const aus = []; let offen = null; for (const z of md.split('\n')) { if (!/^\| /.test(z)) offen = null; else { if (!offen) aus.push(offen = []); offen.push(z.slice(2, -2).split(' | ')); } } return aus; };
const zahl = n => n > 999 ? `${Math.floor(n / 1000)} ${String(n % 1000).padStart(3, '0')}` : String(n), punkte = (x, n = 1) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(n)}`.replace('.', ','), prozent = x => x.toFixed(1).replace('.', ',');
const groesse = (m, f = punkte) => m.wert === null ? '–' : `${f(100 * m.wert)} ${m.ci ? `[${m.ci.map(x => f(100 * x)).join('; ')}]` : 'kein Intervall'}${m.ungueltig ? ` (ungültige Ziehungen: ${zahl(m.ungueltig)})` : ''}`, von = (n, alle) => alle ? `${prozent(100 * n / alle)} %` : '–';
/* Die Tabellen, wie sie nach §4 und §5 aussehen müssen. a: Ergebnis, u: Lesarten samt Gründen */
function sollTabellen(a) {
  const {C3: g, urteile: u} = a, {K} = g.vergleiche, d200 = g.zeiten[3], faelle = g.zeiten.map(z => zahl(z.entscheidungen)).join(' / '), liest = x => x ? `**${x.lesart}**${x.gruende.length ? ` (${x.gruende.join('; ')})` : ''}` : 'nicht beurteilt, weil Frage 1 nicht zutrifft', h = a.zugarten, kandidaten = summe(Object.values(h.kandidaten)), paare = summe(Object.values(h.paare));
  const messung = m => { const zeile = (name, f) => [name, ...m.zeiten.map(f)], vergleich = (name, x) => [name, zahl(x.K.n), groesse(x.K), groesse(x.D)]; return [
    [['Zeitpunkt', '80', '120', '160', '200'], zeile('Entscheidungen mit Paar', z => zahl(z.entscheidungen)), zeile('Paare', z => zahl(z.paare)), zeile('Trefferquote heute, in %', z => groesse(z.heute, prozent)), zeile('**D: ersetzt − heute**', z => `**${groesse(z.ersetzt)}**`), zeile('verschoben − heute', z => groesse(z.verschoben)), zeile('weggelassen − heute', z => groesse(z.weggelassen)),
      zeile('weggelassen − verschoben', z => groesse(z.rest)), zeile('einmal gezählt − heute', z => groesse(z.einmal)), zeile('eigene Freiheiten allein, in %', z => groesse(z.teil, prozent))],
    [['Zeitpunkt', '80', '120', '160', '200'], ...[['heute', 'heute'], ['ersetzt', 'ersetzt'], ['verschoben', 'verschoben'], ['weggelassen', 'weggelassen'], ['einmal gezählt', 'einmal']].map(([name, b]) => zeile(name, z => z.niveau[b] === null ? '–' : punkte(z.niveau[b], 3)))],
    [['Vergleich', 'gemeinsame Entscheidungen', 'Unterschied', 'D der ersten Gruppe'], vergleich('K: verbindend (V) gegen Rest (R)', m.vergleiche.K), vergleich('K_verb: verbindend gegen angeschlossen, Gegenstück gleiche Art', m.vergleiche.K_verb), vergleich('K_lose: angeschlossen gegen lose, Gegenstück gleiche Art', m.vergleiche.K_lose), vergleich('K mit „einmal gezählt“', m.einmal)],
    [['Art des Paars', 'Beitrag'], ...m.beitraege.map(b => [b.art, groesse(b)])],
    [['Paare', 'Entscheidungen', 'D'], ...[['V: genau ein Zug verbindet', 'V'], ['R: alle anderen', 'R'], ['V⁺: der verbindende Zug ist nach KataGo der bessere', 'V⁺'], ['V⁻: er ist der schlechtere', 'V⁻']].map(([name, k]) => [name, zahl(m.teile[k].n), groesse(m.teile[k])])],
    [['', '80', '120', '160', '200'], ...[...Object.values(NAME), 'Schwarz am Zug', 'Weiß am Zug'].map(name => [name, ...ZEITEN.map(t => { const x = m.teilgruppen.find(y => y.t === t && y.name === name); return `${groesse(x)}, ${zahl(x.n)} Fälle`; })])]]; };
  return [[['Frage', 'Größe', 'Entscheidungen', 'Wert und Intervall', 'Lesart'], ['1: Ordnet der Bewerter bei Zug 200 besser, wenn eigene Freiheiten nichts mehr unterscheiden?', 'D₂₀₀', zahl(d200.entscheidungen), `${groesse(d200.ersetzt)}, 95 %`, liest(u.frage1)], ['2: Ist das bei Zug 200 anders als früher?', 'D₂₀₀ minus Mittel aus D₈₀, D₁₂₀, D₁₆₀', faelle, `${groesse(g.frage2)}, 97,5 %`, liest(u.frage2)],
      ['3: Liegt es an Verbindungszügen?', 'K', zahl(K.K.n), `${groesse(K.K)}, 97,5 %`, liest(u.frage3)], ['3, Zusatzbedingung', 'D_V an denselben Entscheidungen', zahl(K.D.n), `${groesse(K.D)}, 97,5 %`, 'muss für „trifft zu“ über null liegen'], ['Sicherheitskriterium', 'D_ges', faelle, `${groesse(g.gesamt)}, 95 %`, liest(u.sicherheit)]],
    [['Ergebnis', 'Folge'], ...u.folgen.map(f => [f.ergebnis.replace('ohne diesen Zusatz', `ohne den Zusatz „${VERB}“`), f.folge])], ...messung(a.C3), ...messung(a.B),
    [['Art des Zugs', 'Kandidaten', 'Anteil'], ...['verbindend', 'angeschlossen', 'lose'].map(x => [x, zahl(h.kandidaten[x]), von(h.kandidaten[x], kandidaten)])], [['Art des Paars', 'Paare', 'Anteil'], ...Object.keys(h.paare).map(x => [x, zahl(h.paare[x]), von(h.paare[x], paare)])],
    [['Entscheidungen mit mindestens einem Paar', 'Zahl', `Anteil an ${zahl(h.entscheidungen)}`], ...[['aus V', 'V'], ['aus R', 'R'], ['aus V und aus R, für Frage 3', 'V und R'], ['aus beiden Gruppen für K_verb', 'K_verb'], ['aus beiden Gruppen für K_lose', 'K_lose']].map(([name, k]) => [name, zahl(h.mit[k]), von(h.mit[k], h.entscheidungen)])]];
}
const unlesbar = md => (/.{0,40}(NaN|undefined|null|Infinity|\[object).{0,20}/.exec(md.replace(/(über|unter) null/g, '')) || [null])[0];
/* Legt Rohdaten so ab, wie die Jobs es tun */
function ablegen(d, k = KLEIN) {
  const o = {alt: neuerOrdner('alt'), partien: neuerOrdner('partien'), roh: neuerOrdner('roh')}, teil = new Map(E.spiele(k).map((p, i) => [p.name, i % k.teile])), json = (dir, name, x) => fs.writeFileSync(path.join(o[dir], name), text(x)), von = l => t => l.filter(z => teil.get(z.partie || z.id.split('-')[0]) === t);
  json('alt', 'meta.json', {commit: COMMIT, stand: M.STAND, index: M.SHA_INDEX, werkzeug: WERKZEUG});
  for (let t = 0; t < k.teile; t++) { for (const [dir, name, l] of [['partien', 'partien', d.partien], ['roh', 'roh', d.zeilen], ['roh', 'original', d.original]]) L.schreibeZeilen(path.join(o[dir], `${name}-${t}.jsonl.gz`), von(l)(t)); json('partien', `kopf-${t}.json`, d.koepfe[t]); json('roh', `meta-${t}.json`, d.metas[t]); fs.writeFileSync(path.join(o.roh, `x-${t}.log.txt`), 'Sieger Schwarz'); }
  return {...o, konfig: k, bekannt: d.bekannt, commit: COMMIT};
}
const sortiert = l => [...l].map(text).sort(), entpackt = datei => zlib.gunzipSync(echtLesen(datei)).toString('utf8').trimEnd().split('\n').filter(Boolean).map(z => JSON.parse(z)), liesJson = datei => JSON.parse(echtLesen(datei, 'utf8'));
const DATEI = {
bericht: ['Bericht: 17 Tabellen, jede Zahl aus ergebnis.json an ihrer Stelle, dazu Lesarten, Folgen und Ausfälle', W => {
  /* Die Zahlen selbst deckt die zweite Rechnung. Hier kommen sie aus dem Ergebnis, sonst entschiede bei −6,25 die letzte Stelle über die Rundung. */
  for (const welt of WELTEN) {
    const a = gueltig(W, welt), b = W.B.bericht(a), soll = sollTabellen(a).map(([kopf, ...rest], i) => [kopf, kopf.map((_, j) => i < 2 || !j ? '---' : '---:'), ...rest]), ist = tabellen(b), {C3, B: B_, zugarten: h} = a; pruefeGleich(ist.length, 17, `${welt}: Zahl der Tabellen`); ist.forEach((t, i) => t.forEach((z, j) => pruefeListe(z, soll[i][j], `${welt}, Tabelle ${i + 1}, Zeile ${j}`))); pruefeListe(ist.map(t => t.length), soll.map(t => t.length), `${welt}: Zeilen je Tabelle`);
    const teile = b.split(/\n(?=## )/), da = (t, x) => pruefe(t.includes(x), `${welt}: im Bericht fehlt „${x}“`); pruefeListe(teile.map(t => t.split('\n')[0]).slice(1), ['## Ergebnis', '## C3: nach 64 Rollouts', '## B: direkt nach dem Zug, nur beschreibend', '## Zugarten bei Zug 200', '## Umfang und Ausfälle'], `${welt}: Überschriften`); pruefeGleich(unlesbar(b), null, `${welt}: unlesbar`);
    for (const x of [`- Vorabfestlegung: \`docs/eigene-freiheiten-vorabfestlegung.md\``, `- Commit \`${COMMIT}\`, Engine vom Stand \`${M.STAND}\``, '- **Gültig**']) da(teile[0], x); da(teile[1], '**In keinem Fall** folgt daraus, die eigenen Freiheiten im Spiel abzuschalten.'); for (const [t, g_] of [[teile[2], C3], [teile[3], B_]]) da(t, `D₂₀₀ minus Mittel der drei früheren: ${groesse(g_.frage2)} (97,5 %). D_ges: ${groesse(g_.gesamt)} (95 %).`);
    pruefeListe(teile.map(t => t.includes('Hier ordnen „ersetzt“ und „weggelassen“ gleich, ebenso „verschoben“ und „heute“.')), [false, false, false, true, false, false], `${welt}: nur in B ordnen je zwei Bewerter gleich`);
    const {paare, besser} = h.verbindenderBesser; da(teile[4], `In ${besser} von ${paare} Paaren aus V ist der verbindende Zug nach KataGo der bessere (${von(besser, paare)}).`);
    for (const x of ['- 24 Partien Selbstspiel, 12 Partien gegen GNU Go, 12 Partien gegen Fuego. GNU Go wurde 2-mal nach einem Absturz neu gestartet und stürzte 0-mal an derselben Stelle wieder ab, geduldet sind höchstens 2.\n- Absturz in Partie g800003 (Nr. 3, Seed 800003): nach 80 Zügen bei `genmove B`, Signal SIGSEGV. Neustart mit Seed 807922: Partie zu Ende gespielt.\n- Absturz in Partie f900003 (Nr. 3, Seed 900003): nach 80 Zügen bei `estimate_score`, Signal SIGSEGV. Neustart mit Seed 907922: Partie zu Ende gespielt.\n', '- 96 Entscheidungen geplant, 4 ausgefallen, 92 benutzt, davon 91 mit mindestens einem Paar.', '- Ausgefallen, Partie endet vorher: 2 (s5001-200, s5003-200)', '- Ausgefallen, Stellung kam schon in B oder C1 vor: 1 (s5008-201)', '- Ausgefallen, ohne Suche: Pass vor der Suche: 1 (s5004-201)',
      `- 736 Urteile von KataGo, 1 abgelehnt (${a.abgelehnt[0]}). 6 wiederholte Urteile weichen im Mittel um 0,25 Punkte ab.`, '- Gegenprobe mit der unveränderten Engine: an 10 von 10 gelosten Stellungen Zug, Q, Wurzelliste und alle Rollouts gleich. Farbtausch: an 10 von 10 gelosten Stellungen alle Bretter geprüft.', '- 400 Ziehungen über ganze Gruppen: 23 Selbstspiel, 4 GNU Go, 5 Fuego.']) da(teile[5], x);
    pruefeListe(['Gegenproben zu Frage 3', ...[VERB, LOSE, LOSE_UNGEPRUEFT].map(x => `- **„${x}“**`)].map(x => teile[1].includes(x)), [!!a.urteile.gegenprobe, ...[VERB, LOSE, LOSE_UNGEPRUEFT].map(x => a.urteile.zusaetze.includes(x))], `${welt}: Zusätze`);
  }
}],
sonderfaelle: ['Bericht: Zusätze, fehlende Werte, große Zahlen und lange Listen', W => {
  const a = structuredClone(gueltig(W, 'verbinden')), u = a.urteile, ohne = {n: 0, wert: null, niveau: 95, ci: null, ungueltig: 400}, text_ = f => { const b = structuredClone(a); f(b); return W.B.bericht(b); }, da = (b, ...l) => { for (const x of l) pruefe(b.includes(x), `im Bericht fehlt „${x}“`); };
  da(text_(b => { b.urteile.gegenprobe = {verbinden: 'nicht geprüft', lose: 'belegt'}; b.urteile.zusaetze = [VERB, LOSE]; b.urteile.folgen = [{ergebnis: FOLGEN[4][0], folge: FOLGEN[4][1]}]; }), 'Gegenproben zu Frage 3: K_verb ist nicht geprüft, K_lose ist belegt.', `- **„${VERB}“**\n- **„${LOSE}“**`, `| ${FOLGEN[4][0]} | ${FOLGEN[4][1]} |`);
  da(text_(b => { b.urteile.folgen = [{ergebnis: FOLGEN[5][0], folge: FOLGEN[5][1]}]; }), `| 1 und 3 treffen zu, ohne den Zusatz „${VERB}“ | ${FOLGEN[5][1]} |`); const b = text_(x => { x.C3.teile['V⁺'] = ohne; x.C3.zeiten[0] = {...x.C3.zeiten[0], entscheidungen: 0, paare: 1234567, ersetzt: ohne, niveau: {...x.C3.zeiten[0].niveau, heute: null}}; x.C3.gesamt = {...x.C3.gesamt, ci: null, ungueltig: 1300}; x.urteile.sicherheit = {lesart: 'offen', gruende: ['a', 'b']}; x.zugarten.verbindenderBesser = {paare: 0, besser: 0}; });
  da(b, '| V⁺: der verbindende Zug ist nach KataGo der bessere | 0 | – |', '| Paare | 1 234 567 |', '| **D: ersetzt − heute** | **–** |', 'kein Intervall (ungültige Ziehungen: 1 300)', '**offen** (a; b)', '| heute | – |', 'In 0 von 0 Paaren aus V ist der verbindende Zug nach KataGo der bessere (–).'); pruefeGleich(unlesbar(b), null, 'unlesbar bei fehlenden Werten');
  da(text_(x => { x.abgelehnt = reihe(31, i => `s${i}`); x.ausfaelle = reihe(1200, i => ({id: `x${i}`, grund: 'Partie endet vorher'})); }), '1 200 ausgefallen', `Partie endet vorher: 1200 (${reihe(30, i => `x${i}`).join(', ')} und 1170 weitere)`, `31 abgelehnt (${reihe(30, i => `s${i}`).join(', ')} und 1 weitere)`); da(text_(x => { x.abgelehnt = reihe(30, i => `s${i}`); }), `30 abgelehnt (${reihe(30, i => `s${i}`).join(', ')}). `); da(text_(x => { x.abgelehnt = []; }), '736 Urteile von KataGo, 0 abgelehnt. 6 wiederholte'); pruefe(u.frage1, 'Vorbedingung');
  da(text_(x => { x.abstuerze = [{...x.abstuerze[0], ursache: 'code 1, signal null'}]; }), 'GNU Go wurde 1-mal nach', 'nach 80 Zügen bei `genmove B`, Exit 1. Neustart'); da(text_(x => { x.abstuerze = []; x.umfang.geduldeteAbstuerze = 5; }), 'gegen Fuego. GNU Go wurde 0-mal nach einem Absturz neu gestartet und stürzte 0-mal an derselben Stelle wieder ab, geduldet sind höchstens 5.\n- 96 Entscheidungen');
  const punkte_ = n => W.B.bericht({commit: COMMIT, stand: M.STAND, gueltig: false, gruende: reihe(n, i => `Grund ${i + 1}`), gelesenePartien: 0, abstuerze: []}).split('\n').filter(z => /^- /.test(z)), lang = punkte_(31), genau = punkte_(30); pruefeListe([lang.length, lang[2], lang[3], lang[32], lang[33]], [34, '- **KEIN URTEIL**', '- Grund 1', '- Grund 30', '- und 1 weitere'], 'höchstens 30 Gründe'); pruefeListe([genau.length, genau.at(-1)], [33, '- Grund 30'], 'genau 30 Gründe');
}],
schreibe: ['Dateien: gültig mit Partien und Rohdaten, ungültig nur Bericht und Gründe, die Konsole nennt kein Ergebnis', W => {
  const ruf = o => { const aus = path.join(neuerOrdner('aus'), 'neu'), [code, konsole, fehler] = stumm(() => W.B.schreibe({...o, aus})); return {kurz: [code, konsole, fs.readdirSync(aus).sort()], fehler, aus, e: liesJson(path.join(aus, 'ergebnis.json')), md: echtLesen(path.join(aus, 'bericht.md'), 'utf8')}; }, r = roh('zufall'), mitLauf = (nr, o) => mit(process.env, 'GITHUB_RUN_ID', nr, () => ruf(o)), gut = mitLauf('4711', ablegen(r));
  pruefeListe([gut.kurz, gut.fehler], [[0, ['Bericht gültig'], ['bericht.md', 'ergebnis.json', 'gegenprobe.jsonl.gz', 'partien.jsonl.gz', 'rohdaten.jsonl.gz']], []], 'gültig'); gleicht({...gut.e, urteile: ohneGruende(gut.e.urteile)}, {...zweite('zufall'), lauf: '4711'}, 'ergebnis.json'); pruefeGleich(gut.md, W.B.bericht(gut.e), 'bericht.md');
  for (const [f, l] of [['partien', r.partien], ['rohdaten', r.zeilen], ['gegenprobe', r.original]]) pruefeListe(sortiert(entpackt(path.join(gut.aus, `${f}.jsonl.gz`))), sortiert(l), f);
  /* Jede fehlende oder unlesbare Datei ist ein Grund, kein Absturz. Auch ein gescheiterter Plan ergibt so einen Bericht. */
  const kaputt = f => { const o = ablegen(r); f(o); return mitLauf(undefined, o); }, weg = (...l) => o => l.forEach(([d, n]) => fs.rmSync(path.join(o[d], n))), statt = (o, d, a, b) => fs.renameSync(path.join(o[d], a), path.join(o[d], b)), fehlt = (was, ...l) => new RegExp(`^Vollständigkeit: ${was}: es fehlt ${l.join(', ')}`), stuerze = zweite('zufall').abstuerze.map(x => ({...x, abgebrochen: false, weitere: []}));
  /* [Name, Eingriff, erster Grund, Zahl der gelesenen Partien, wenn es nicht alle 48 sind]. original-2 ist leer: Dort fehlt mit der Datei kein einziger Datensatz. */
  pruefeListe([entpackt(path.join(ablegen(r).roh, 'original-2.jsonl.gz')), stuerze.map(x => x.partie)], [[], ['g800003', 'f900003']], 'Vorbedingung');
  for (const [name, f, muster, gelesen = 48] of [['ein Teil fehlt', weg(['roh', 'roh-2.jsonl.gz']), fehlt('Rechnung', 'roh-2.jsonl.gz$')], ['leere Gegenprobe fehlt', weg(['roh', 'original-2.jsonl.gz']), fehlt('Rechnung', 'original-2.jsonl.gz$')], ['Gegenprobe unter fremder Nummer', o => statt(o, 'roh', 'original-0.jsonl.gz', 'original-99.jsonl.gz'), fehlt('Rechnung', 'original-0.jsonl.gz$')],
    ['Rohdaten unlesbar', o => fs.writeFileSync(path.join(o.roh, 'roh-2.jsonl.gz'), 'x'), /^Vollständigkeit: Rechnung: roh-2\.jsonl\.gz ist nicht lesbar \(/], ['abgeschnittene Datei', o => { const p = path.join(o.roh, 'roh-2.jsonl.gz'); fs.writeFileSync(p, echtLesen(p).subarray(0, 2000)); }, /^Vollständigkeit: Rechnung: roh-2\.jsonl\.gz ist nicht lesbar \(/], ['Partien unlesbar', o => fs.writeFileSync(path.join(o.partien, 'partien-1.jsonl.gz'), 'x'), /^Vollständigkeit: Partien: partien-1\.jsonl\.gz ist nicht lesbar \(/, 36],
    ['nichts gerechnet', o => fs.rmSync(o.roh, {recursive: true}), fehlt('Rechnung', 'roh-0.jsonl.gz', 'roh-1.jsonl.gz')], ['nichts gespielt', o => { for (const d of ['partien', 'roh']) fs.rmSync(o[d], {recursive: true}); }, fehlt('Partien', 'partien-0.jsonl.gz', 'partien-1.jsonl.gz'), 0],
    ['nicht vorbereitet', o => fs.rmSync(o.alt, {recursive: true}), /^Abbruch: ENOENT/], ['anderer Commit', o => { o.commit = 'c'.repeat(40); }, /^Regel 1: Partien, Teil 0: commit ist a{12} statt c{12}$/]]) { const x = kaputt(f); pruefeListe([x.kurz, Object.keys(x.e).filter(k => ['umfang', 'C3', 'B', 'zugarten', 'urteile', 'abgelehnt', 'ausfaelle', 'wiederholung'].includes(k))], [[1, ['KEIN URTEIL, Gründe in bericht.md'], ['bericht.md', 'ergebnis.json']], []], name); pruefe(muster.test(x.e.gruende[0]) && x.md.includes('**KEIN URTEIL**'), `${name}: ${x.e.gruende[0]}`);
    pruefeListe([x.e.gelesenePartien, x.e.abstuerze], [gelesen, gelesen ? stuerze : []], `${name}: Abstürze`); pruefe(x.md.includes(`in ${gelesen ? 2 : 0} von ${gelesen} gelesenen Partien.\n`), `${name}: Abstürze im Bericht`);
    /* Ein Abbruch steht mit seiner Herkunft im Protokoll des Laufs, ein Verstoß nicht. Ohne GitHub gibt es keine Laufnummer. */
    const [, abbruch] = /^Abbruch: (.*)$/s.exec(x.e.gruende[0]) || []; pruefeListe([x.fehler.length, x.fehler.every(z => z.includes(abbruch) && /\n +at /.test(z)), x.e.lauf], [abbruch ? 1 : 0, true, null], `${name}: Fehlerausgabe und Laufnummer`); }
  pruefeListe(kaputt(o => { fs.rmSync(o.alt, {recursive: true}); weg(['partien', 'kopf-3.json'], ['roh', 'meta-0.json'])(o); }).e.gruende.map(x => x.replace(/^(Abbruch: ENOENT).*/, '$1')), ['Abbruch: ENOENT', 'Vollständigkeit: Partien: es fehlt kopf-3.json', 'Vollständigkeit: Rechnung: es fehlt meta-0.json'], 'nicht vorbereitet, dazu fehlen Dateien');
}],
dateien: ['Dateien: Jeder Teil hat genau seine Dateien, auch eine leere, mit genau seinen Datensätzen, und was lesbar ist, wird trotzdem gelesen', W => {
  const r = roh('zufall'), o = ablegen(r), ARTEN = {partien: ['Partien', ['partien', 'jsonl.gz', 'partien'], ['kopf', 'json', 'koepfe']], roh: ['Rechnung', ['roh', 'jsonl.gz', 'zeilen'], ['original', 'jsonl.gz', 'original'], ['meta', 'json', 'metas']]};
  const lies = d => { const {partienDateien, rohDateien, ...daten} = d === 'partien' ? W.A.ladePartien(o.partien, KLEIN) : W.B.ladeRoh(o.roh, KLEIN); return [partienDateien || rohDateien, daten]; }, alles = {partien: lies('partien')[1], roh: lies('roh')[1]};
  for (const [d, [was, ...arten]] of Object.entries(ARTEN)) {
    pruefeListe([lies(d)[0], ...arten.map(([, , feld]) => sortiert(alles[d][feld]))], [[], ...arten.map(([, , feld]) => sortiert({zeilen: r.zeilen, original: r.original, metas: r.metas, partien: r.partien, koepfe: r.koepfe}[feld]))], `${was}, vollständig`);
    for (const [name, endung, feld] of arten) for (const t of [0, 1, 2, 3]) {
      const datei = `${name}-${t}.${endung}`, p = path.join(o[d], datei), inhalt = echtLesen(p), zahl_ = Object.fromEntries(arten.map(a => [a[2], alles[d][a[2]].length])), eigene = endung === 'json' ? 1 : entpackt(p).length, probe = (wie, f, gruende, weg = eigene) => { f(); const [ist, daten] = lies(d); pruefeListe([ist, Object.fromEntries(Object.entries(daten).map(([k, l]) => [k, l.length]))], [gruende, {...zahl_, [feld]: zahl_[feld] - weg}], `${datei} ${wie}`); }, fehlt = `Vollständigkeit: ${was}: es fehlt ${datei}`;
      probe('fehlt', () => fs.rmSync(p), [fehlt]); for (const fremd of [`${name}-4.${endung}`, `${name}-0${t}.${endung}`, `${name}.${endung}`]) { const q = path.join(o[d], fremd); probe(`heißt ${fremd}`, () => fs.writeFileSync(q, inhalt), [fehlt, `Vollständigkeit: ${was}: nicht vorgesehen ist ${fremd}`]); fs.rmSync(q); }
      const [ist, daten] = (fs.writeFileSync(p, 'x'), lies(d)); pruefe(ist.length === 1 && ist[0].startsWith(`Vollständigkeit: ${was}: ${datei} ist nicht lesbar (`), `${datei} unlesbar: ${ist}`); pruefeGleich(daten[feld].length, zahl_[feld] - eigene, `${datei} unlesbar, übrige Datensätze`); fs.writeFileSync(p, inhalt);
    }
    /* Vertauschte Teile: Kein Datensatz fehlt, aber die Kopfdatei daneben gehört zu einem anderen Rechner */
    for (const [name, endung] of arten) { const [a, b] = [0, 1].map(t => path.join(o[d], `${name}-${t}.${endung}`)), [x, y] = [a, b].map(p => echtLesen(p)), n = p => endung === 'json' ? 1 : entpackt(p).length, [na, nb] = [n(a), n(b)]; fs.writeFileSync(a, y); fs.writeFileSync(b, x); pruefeListe(lies(d)[0], [[0, nb], [1, na]].map(([t, z]) => `Vollständigkeit: ${was}: ${name}-${t}.${endung} enthält Datensätze, die nicht zu Teil ${t} gehören (${z})`), `${name}, Teile vertauscht`); fs.writeFileSync(a, x); fs.writeFileSync(b, y); }
    fs.writeFileSync(path.join(o[d], 's5000.log.txt'), 'x'); pruefeListe(lies(d)[0], [], `${was}: Protokolle dürfen daneben liegen`);
  }
}],
planen: ['Plan: schreibt Entscheidungen mit Zugfolge und Losen, bei einem Verstoß Exit 1 und keine Datei', W => {
  const r = roh('zufall'), o = ablegen(r), aus = path.join(neuerOrdner('plan'), 'neu'), ruf = x => stumm(() => W.A.planen({...x, aus})), nummer = new Map(E.spiele(KLEIN).map((x, i) => [x.name, i])); pruefeListe(ruf(o), [0, ['93 Entscheidungen, 3 schon vor der Suche ausgefallen'], []], 'gültig'); const plan = liesJson(path.join(aus, 'plan.json')), lose = Object.fromEntries(LOS.map(l => [l, r.plan[l]]));
  pruefeListe(plan, {entscheidungen: r.plan.uebrig.map(e => ({id: e.id, partie: e.name, quelle: e.q, t: e.t, halbzug: e.halbzug, amZug: e.amZug, teil: nummer.get(e.name) % KLEIN.teile, zuege: r.folge.get(e.name).slice(0, e.halbzug)})), ...lose}, 'plan.json');
  for (const s of plan.entscheidungen.filter((e, i) => i === 0 || i === 60 || ['g800005', 'f900004'].includes(e.partie))) { const st = W.P.stellungVon(s.zuege, s), soll = r.stelle(r.plan.uebrig.find(e => e.id === s.id)); pruefeListe([[...st.brett], st.gefangen, st.amZug, st.zuege], [[...soll.brett], soll.gefangen, soll.amZug, soll.zuege], `Stellung ${s.id}`); }
  const e = plan.entscheidungen[0]; pruefeGleich((wirft(() => W.P.stellungVon([0, 0, ...e.zuege], e)) || {}).message, `${e.id}: Halbzug 2: A19 ist besetzt`, 'unerlaubter Zug');
  fs.rmSync(aus, {recursive: true}); fs.rmSync(path.join(o.partien, 'partien-1.jsonl.gz')); const [code, konsole, fehler] = ruf(o); pruefeListe([code, konsole, fehler[0].split('\n').slice(0, 2), fs.existsSync(aus)], [1, [], ['KEIN URTEIL, 13 Verstöße, zuerst:', 'Vollständigkeit: Partien: es fehlt partien-1.jsonl.gz'], false], 'Verstoß');
}],
quellen: ['Quellen: Schon bekannte Stellungen kommen aus B und C1 der Messlatte, gedreht wie ungedreht', W => {
  const r = roh('zufall'), e = r.plan.uebrig[0], f = r.plan.uebrig[70], m = {gruende: [], entscheidungen: [{partie: e.name, halbzug: e.halbzug, amZug: e.amZug, id: e.id}], lagen: [{partie: f.name, halbzug: f.halbzug, amZug: f.amZug, id: f.id}], spiel: new Map([e, f].map(x => [x.name, {zuege: r.folge.get(x.name)}]))}, ruf = m_ => umgebung(...WORKFLOW, () => mit(M, 'liesQuellen', () => 'Quellen', () => mit(M, 'baue', q => q === 'Quellen' ? m_ : null, () => W.A.ausArchiv())));
  const da = ruf(m), dreh = b => { const g_ = new Uint8Array(361); b.forEach((c, i) => { g_[E.drehe(i)] = c; }); return g_; }; pruefeListe([...da], [e, f].map(x => M.normalform(dreh(r.stelle(x).brett))), 'beide Quellen'); pruefeGleich((wirft(() => ruf({...m, gruende: ['Prüfsumme', 'x']})) || {}).message, 'Stellungen aus B und C1: Prüfsumme; x', 'Verstoß im Material');
}]};

/* ── Prüfungen: Programme und Engine ────────────────────────────────────── */
/* Attrappe für ab-harness.js und spielen.sh: legt die künstlichen Partien so ab, wie die beiden es tun, und nennt auf der Konsole Sieger */
function spieler(programm, argv) {
  const wert = name => argv[argv.indexOf(name) + 1], fertig_ = {status: 0, stdout: 'Sieger: Schwarz\n', stderr: ''}; if (argv[0] === '--version') return {status: 0, stdout: '\nGNU Go 3.8\nmehr\n'};
  if (programm === 'bash') { const [, q, , ab, n, seed, ziel] = argv; fs.writeFileSync(ziel, reihe(Number(n), i => { const {partie, quelle, ...z} = partieVon(`${q}${Number(seed) * 100000 + Number(ab) + i}`); return text(z) + '\n'; }).join('')); return fertig_; }
  const p = partieVon(`s${wert('--seed')}`); fs.writeFileSync(wert('--json'), text({konfig: {...p.konfig, spiele: 1}, siege: 1})); fs.appendFileSync(wert('--roh'), text({seed: p.seed, params_hash: p.paramsHash, aufgabe: p.aufgabe, sieger: p.sieger, final_board_hash: p.brett, gefangene: p.gefangen, ereignisse: p.zuege.map((z, i) => ({idx: M.vonGtp(z), sims: p.sims[i], ms: 3})), mehr: 1}) + '\n'); return fertig_;
}
const mitProgrammen = (f, ersatz = spieler) => { starts.length = 0; programme = ersatz; try { return f(); } finally { programme = null; } };
/* Engine am Messstand: die Werkzeug-Kopie, je Prozess nur eine. Eine Suche und 512 Rollouts kosten rund eine halbe Sekunde, deshalb rechnet die Engine dieselbe
   Anfrage hier nur einmal. Was das Werkzeug fragt und was es daraus macht, bleibt geprüft. Die Gegenprobe (ohne Mitschrift) sucht jedes Mal neu. */
const engine = einmal(() => { const dir = neuerOrdner('engine'), meta = L.vorbereiten(dir, COMMIT); return {dir, meta, E: X.ladeEngine(path.join(dir, 'index-werkzeug.html'))}; }), engineDa = () => braucht('GIT_ENGINE', !!engineDatei(M.STAND), `Commit ${M.STAND.slice(0, 8)} fehlt im Git-Objektspeicher (flacher Klon?)`), OHNE = {skip: `Commit ${M.STAND.slice(0, 8)} nicht verfügbar (flacher Klon)`};
const suche = X.suche, rollouts = X.rollouts, gemerkt = new Map(), merke = (k, f) => { if (!gemerkt.has(k)) gemerkt.set(k, f()); return gemerkt.get(k); };
X.suche = (E_, id, st, o = {}) => o.mitschreiben === false ? suche(E_, id, st, o) : merke(`suche ${id} ${M.stellungsHash(st.brett, st.gefangen, st.amZug)}`, () => suche(E_, id, st, o)); X.rollouts = (E_, id, feld, nach, ...x) => merke(`rollouts ${id} ${feld} ${M.stellungsHash(nach.brett, nach.gefangen, 1)} ${nach.geschlagen} ${x}`, () => rollouts(E_, id, feld, nach, ...x));
/* Zwei Stellungen, eine mit Weiß bei Zug 200, eine mit Schwarz bei Zug 120, so wie sie im Plan stehen */
const stellen = einmal(() => { const r = roh('zufall'); return ['s5000-201', 's5001-120'].map(id => { const e = r.plan.uebrig.find(x => x.id === id); return {id, partie: e.name, quelle: e.q, t: e.t, halbzug: e.halbzug, amZug: e.amZug, teil: 1, zuege: r.folge.get(e.name).slice(0, e.halbzug)}; }); });
/* Ein Brett in Zahlen, getrennt gezählt: Wert der Engine, sechs Teile, freie Punkte */
function zahlenVon(E_, brett, gefangen, seite) {
  const mitSchaltern = (o, f) => { const alt = {...E_.PARAMS}; Object.assign(E_.PARAMS, o); try { return f(); } finally { Object.assign(E_.PARAMS, alt); } }, wert = () => E_.evaluateBoard(brett, seite, gefangen), heute = wert(), ohneTod = mitSchaltern({deathTransfer: 0}, wert), ohneBeides = mitSchaltern({deathTransfer: 0, bensonEval: 0}, wert), a = E.zaehle(brett, seite), b = E.zaehle(brett, 3 - seite);
  return {heute, teile: [20 * (gefangen[seite] - gefangen[3 - seite]), 5 * (a.steine - b.steine), 3 * a.freiheiten, -3 * b.freiheiten, heute - ohneTod, ohneTod - ohneBeides], einmal: [a.einmal, b.einmal]};
}
/* Kennung, die ab-harness.js in jede Partie schreibt: Prüfsumme über die Parameter beider Seiten und die Bedingungen, Schlüssel sortiert. Vier Schalter fehlen darin,
   solange sie aus sind. */
const kanonisch = o => o === null || typeof o !== 'object' ? text(o) : Array.isArray(o) ? `[${o.map(kanonisch)}]` : `{${Object.keys(o).sort().map(k => `${text(k)}:${kanonisch(o[k])}`)}}`;
function kennung(simulationen, zuege) {
  const p = {...engine().E.STANDARD, aiTimeBudget: 250, adaptiveBudgetEnabled: 0, resignKomi: 0, mctsFixedSims: simulationen, resignEnabled: 0}; for (const k of ['musterAnkerPass', 'resignKomi', 'resignVorschau', 'netzTopSchutz']) if (p[k] === 0) delete p[k];
  return M.sha256(kanonisch({A: p, B: p, budget: 250, maxMoves: zuege, komi: 7.5, modus: 'standard', opening: 20}));
}
const PROGRAMM = {
partien: ['Partien: ein Aufruf je Selbstspielpartie, ein Block je Gegner, richtige Bedingungen, kein Sieger auf der Konsole', W => {
  /* Das Arbeitsverzeichnis ist ein leerer Ordner mit einer anderen index.html: Die Kopfdatei muss die nennen, die gnugo-duell.js lädt */
  const alt = neuerOrdner('alt'), aus = path.join(neuerOrdner('partien'), 'neu'), wurzel = neuerOrdner('wurzel'), r = roh('zufall'), umgebungen = [], ruf = (f, ersatz) => mitProgrammen(() => mit(M, 'WURZEL', wurzel, () => stumm(f)), ersatz); fs.writeFileSync(path.join(wurzel, 'index.html'), 'andere'); fs.writeFileSync(path.join(alt, 'meta.json'), text({commit: COMMIT, stand: 'x', index: 'y', werkzeug: 'z'})); fs.mkdirSync(aus); fs.writeFileSync(path.join(aus, 's5006.roh.jsonl'), '{"alt":1}\n');
  /* Am üblichen Ort liegt ein Fuego. Nennt die Umgebung ein anderes, gilt das, hier eines, das es nicht gibt. */
  fs.mkdirSync(path.join(wurzel, 'fuego-bin')); fs.writeFileSync(path.join(wurzel, 'fuego-bin', 'fuego'), 'Fuego');
  const [, konsole, fehler] = mit(process.env, 'GNUGO', '/gnugo', () => mit(process.env, 'FUEGO', '/nirgends', () => ruf(() => W.A.partien({konfig: KLEIN, teil: 1, alt, aus}), (p, a, o) => { umgebungen.push(o); return spieler(p, a, o); }))), namen = [...reihe(6, i => `s${5006 + i}`), ...reihe(3, i => `g80000${4 + i}`), ...reihe(3, i => `f90000${4 + i}`)], w = (...x) => path.join(wurzel, ...x), schalter = 'mctsFixedSims=120,resignEnabled=0';
  pruefeListe(starts, [...namen.slice(0, 6).map(n => [process.execPath, w('ab-harness.js'), '--html', path.join(alt, 'index-original.html'), '--games', '1', '--seed', n.slice(1), '--budget', '250', '--maxmoves', '600', '--komi', '7.5', '--A', schalter, '--B', schalter, '--json', path.join(aus, `${n}.json`), '--roh', path.join(aus, `${n}.roh.jsonl`)]),
    ...[['g', '8'], ['f', '9']].map(([q, seed]) => ['bash', w('auswertung', 'komponenten', 'spielen.sh'), q, 'D', '4', '3', seed, path.join(aus, `${q}-1.roh.jsonl`)]), ['/gnugo', '--version']], 'Aufrufe'); pruefeListe(umgebungen.slice(6, 8).map(o => [o.env.ARME, o.env.VORGABE, o.env.SIMS, o.env.SCHAETZUNG, o.env.DUELL_ZUSATZ, o.cwd]), reihe(2, () => [w('auswertung', 'komponenten', 'arme-o.sh'), '0', '120', '40,80,120,200', '--lauf-protokoll', wurzel]), 'Umgebung'); pruefeListe(umgebungen.slice(0, 8).map(o => o.timeout / 60000), [...reihe(6, () => 30), 90, 90], 'Frist in Minuten, 30 je Partie');
  pruefeListe(entpackt(path.join(aus, 'partien-1.jsonl.gz')), namen.map(n => r.partien.find(p => p.partie === n)), 'Datensätze'); const kopf = liesJson(path.join(aus, 'kopf-1.json')); pruefeListe([Object.keys(kopf), kopf.teil, kopf.commit, kopf.stand, kopf.index, kopf.werkzeug, kopf.duell, kopf.umgebung.gnugo, kopf.umgebung.fuego, kopf.umgebung.node], [['teil', 'commit', 'stand', 'index', 'werkzeug', 'duell', 'umgebung'], 1, COMMIT, 'x', 'y', 'z', M.sha256('andere'), 'GNU Go 3.8', null, process.version], 'Kopfdatei');
  pruefeListe(fs.readdirSync(aus).sort(), ['f-1.log.txt', 'g-1.log.txt', 'kopf-1.json', 'partien-1.jsonl.gz', ...namen.slice(0, 6).map(n => `${n}.log.txt`)], 'Dateien'); pruefeListe([konsole.length, /^Partien Teil 1: 12 Partien in \d{1,3} s$/.test(konsole[0]), fehler], [1, true, []], 'Konsole'); pruefeGleich(echtLesen(path.join(aus, 'g-1.log.txt'), 'utf8'), 'Sieger: Schwarz\n', 'die Ausgabe steht im Protokoll');
  const p0 = W.P.spielplan(KLEIN)[0], versuch = ersatz => { const e = wirft(() => ruf(() => W.A.selbstspiel({alt, aus}, p0, KLEIN), ersatz)); return [e && e.message, echtLesen(path.join(aus, 's5000.log.txt'), 'utf8')]; }; pruefeListe([versuch(() => ({status: 1, stdout: 'Sieger: Weiß\n', stderr: 'kaputt'})), versuch(() => ({status: null, error: new Error('Frist')})), versuch((...x) => { spieler(...x); return spieler(...x); })], [['ab-harness.js: Exit 1, siehe s5000.log.txt', 'Sieger: Weiß\nkaputt'], ['ab-harness.js: Frist, siehe s5000.log.txt', '\nFrist\n'], ['s5000: 2 Partien im Rohdump statt einer', 'Sieger: Schwarz\n']], 'Abbrüche');
  pruefeListe(ruf(() => W.A.fremde({teil: 0, aus}, 'g', [], KLEIN))[0], [], 'ohne Partien kein Aufruf'); pruefeListe(starts, [], 'kein Start');
  /* Als Befehl gilt der Spielplan aus §3. Gespielt wird auch hier nichts: Jeder Programmstart landet bei einem Ersatz, der leere Datensätze schreibt. Die Umgebung nennt kein Programm, den Ausgabeordner gibt es noch nicht. */
  const leer = (p, argv) => { const wert = name => argv[argv.indexOf(name) + 1]; if (p === 'bash') fs.writeFileSync(argv[6], ''); else if (argv[0] !== '--version') { fs.writeFileSync(wert('--json'), '{"konfig":{}}'); fs.writeFileSync(wert('--roh'), `{"seed":${wert('--seed')},"ereignisse":[]}\n`); } return {status: 0, stdout: ''}; }, neu = path.join(neuerOrdner('partien'), 'neu');
  const [code] = mit(process.env, 'GNUGO', undefined, () => mit(process.env, 'FUEGO', undefined, () => ruf(() => befehl(W, 'partien', {teil: 3, alt, aus: neu}), leer))); pruefeListe([code, starts.length, starts.slice(0, 30).map(x => x[x.indexOf('--seed') + 1]), starts.slice(30, 32).map(x => x.slice(2, 7)), starts[32], entpackt(path.join(neu, 'partien-3.jsonl.gz')).map(z => z.seed)], [0, 33, reihe(30, i => String(29900090 + i)), [['g', 'D', '46', '15', '244'], ['f', 'D', '46', '15', '245']], ['/usr/games/gnugo', '--version'], reihe(30, i => 29900090 + i)], 'Befehl, Teil 3 des Spielplans'); const u = liesJson(path.join(neu, 'kopf-3.json')).umgebung; pruefeListe([u.gnugo, u.fuego], [null, M.sha256('Fuego')], 'Befehl, Programme');
}],
kennung: ['Kennung aller Parameter einer Selbstspielpartie: getrennt aus den Standardwerten der Engine gerechnet', W => { pruefeGleich(W.P.KONFIG.paramsHash, kennung(120, 600), 'Kennung der Messung'); }],
vorbereiten: ['Vorbereiten: Die index.html im Arbeitsverzeichnis muss der Messstand sein, gnugo-duell.js lädt sie. Vorab wird auch das Archiv geöffnet.', W => {
  const w = neuerOrdner('wurzel'), ruf = (html, was = 'vorbereiten') => { fs.writeFileSync(path.join(w, 'index.html'), html); let da = null, code = null; const e = wirft(() => mit(M, 'WURZEL', w, () => mit(L, 'vorbereiten', (...x) => { da = x; }, () => { code = befehl(W, was, {aus: 'x', commit: COMMIT}); }))); return [e ? e.message : code, da]; };
  const stand = echtLesen(path.join(engine().dir, 'index-original.html')), andere = Buffer.concat([stand, Buffer.from(' ')]), abweichung = 'index.html im Arbeitsverzeichnis: Prüfsumme weicht vom Messstand ab'; pruefeListe(ruf(stand), [0, ['x', COMMIT]], 'Messstand'); pruefeListe(mit(M, 'liesDatei', was => { throw new Error(`Prüfsumme von ${was}`); }, () => ruf(stand)), ['Prüfsumme von cfg', null], 'Konfiguration von KataGo'); for (const was of ['vorbereiten', 'vorab']) pruefeListe(ruf(andere, was), [abweichung, null], `andere Datei, ${was}`);
  const r = roh('zufall'), e = r.plan.uebrig[0], stelle = {partie: e.name, halbzug: e.halbzug, amZug: e.amZug, id: e.id}, oeffne = gruende => umgebung(...WORKFLOW, () => mit(M, 'liesQuellen', () => 0, () => mit(M, 'baue', () => ({gruende, entscheidungen: [stelle, stelle], lagen: [], spiel: new Map([[e.name, {zuege: r.folge.get(e.name)}]])}), () => stumm(() => ruf(stand, 'vorab')))));
  pruefeListe(oeffne([]), [[0, ['x', COMMIT]], ['Prüfsummen stimmen, 1 verschiedene Stellungen aus B und C1'], []], 'vorab'); pruefeListe(oeffne(['Datei fehlt'])[0][0], 'Stellungen aus B und C1: Datei fehlt', 'vorab mit einem Fehler im Archiv');
}],
zeile: ['Rohdaten einer Entscheidung: Kandidaten, 64 Rollouts, sechs Teile und freie Punkte wie getrennt gezählt, beide Farben', W => {
  const {E: E_} = engine(); for (const s of stellen()) {
    const st = W.P.stellungVon(s.zuege, s), z = W.A.entscheidungsZeile(E_, s, st, true), r = X.suche(E_, s.id, st), wahl = X.waehleKandidaten(s.id, r.kinder); pruefeListe([z.id, z.stellung, z.zug, z.q, z.kinder, z.kandidaten.length], [s.id, M.stellungsHash(st.brett, st.gefangen, st.amZug), r.zug, r.q, r.kinder, 8], `${s.id}: Suche`);
    z.kandidaten.forEach((k, i) => { const [feld, startgewicht] = wahl[i], nach = X.nachKandidat(st, feld), ende = X.rollouts(E_, s.id, feld, nach, s.amZug, 64), zahlen = ende.map(x => zahlenVon(E_, x.ende, x.endeCap, s.amZug)); pruefeListe(k, {feld, startgewicht, nach: zahlenVon(E_, nach.brett, nach.gefangen, s.amZug), roll: {heute: ende.map(x => x.wert), teile: reihe(6, t => zahlen.map(x => x.teile[t])), einmal: reihe(2, t => zahlen.map(x => x.einmal[t]))}}, `${s.id}, ${M.zuGtp(feld)}`); });
    pruefeListe([z.farbtausch, 'farbtausch' in W.A.entscheidungsZeile(E_, s, st, false)], [{bretter: 520, falsch: 0}, false], `${s.id}: Farbtausch an allen Brettern`);
  }
  /* Der Wert eines Rollouts kommt von der Engine selbst, nicht aus der Nachrechnung: Weicht er ab, fällt es in Regel 4 auf */
  const [s] = stellen(), st = W.P.stellungVon(s.zuege, s), gemerkte = X.rollouts, z = mit(X, 'rollouts', (...x) => gemerkte(...x).map((y, i) => i ? y : {...y, wert: y.wert + 1}), () => W.A.entscheidungsZeile(E_, s, st, false)), k = z.kandidaten[0]; pruefeGleich(k.roll.heute[0] - summe(k.roll.teile.map(t => t[0])), 1, 'Wert des Rollouts');
}],
farbtausch: ['Farbtausch: zählt jedes Brett, an dem ein Teil oder „einmal gezählt“ nicht tauscht, ohne Suche das Ausgangsbrett', W => {
  const N = require('../auswertung/zugpaare/engine.js'), {E: E_} = engine(), [s] = stellen(), st = W.P.stellungVon(s.zuege, s), ruf = f => f(() => W.A.entscheidungsZeile(E_, s, st, true).farbtausch), echt = N.farbtausch, einmal_ = W.Q.einmal; let nr = 0; pruefeListe(ruf(f => mit(N, 'farbtausch', (...x) => echt(...x) && nr++ % 100 !== 7, f)), {bretter: 520, falsch: 6}, 'sechs Teile');
  /* Schwarz bekommt immer einen freien Punkt zu viel, das ist je Brett unsymmetrisch */
  pruefeListe(ruf(f => mit(W.Q, 'einmal', (b, x) => { const l = einmal_(b, x); l[x === 1 ? 0 : 1]++; return l; }, f)), {bretter: 520, falsch: 520}, 'freie Punkte'); const gesehen = [], z = mit(X, 'suche', () => ({ohneSuche: 'Aufgabe'}), () => mit(N, 'farbtausch', (_, b, g_, x) => { gesehen.push([[...b], g_, x]); return true; }, () => W.A.entscheidungsZeile(E_, s, st, true)));
  pruefeListe([z, gesehen], [{id: s.id, stellung: M.stellungsHash(st.brett, st.gefangen, st.amZug), ohneSuche: 'Aufgabe', farbtausch: {bretter: 1, falsch: 0}}, [[[...st.brett], st.gefangen, s.amZug]]], 'ohne Suche');
}],
original: ['Gegenprobe einer Stellung: dieselbe Suche, dieselben Rollouts, die Mitschrift räumt hinter sich auf', W => {
  const {E: E_} = engine(), [s] = stellen(), st = W.P.stellungVon(s.zuege, s), z = W.A.entscheidungsZeile(E_, s, st, false), vorher = globalThis._mctsWurzelKinder, zufall_ = Math.random, o = W.A.originalZeile(E_, s, st); pruefeListe(o, {id: z.id, stellung: z.stellung, zug: z.zug, q: z.q, kinder: z.kinder, roll: Object.fromEntries(z.kandidaten.map(k => [k.feld, k.roll.heute]))}, 'Datensatz'); pruefeGleich(globalThis._mctsWurzelKinder, vorher, 'Funktion der Engine ist wieder da'); pruefeGleich(Math.random, zufall_, 'Zufall ist wieder der echte');
  const e = wirft(() => W.A.mitWurzelliste(() => { throw new Error('x'); })); pruefeListe([e && e.message, globalThis._mctsWurzelKinder === vorher], ['x', true], 'auch nach einem Fehler'); pruefeGleich((wirft(() => mit(globalThis, '_mctsWurzelKinder', undefined, () => W.A.mitWurzelliste(() => 1))) || {}).message, 'Gegenprobe: _mctsWurzelKinder gibt es in dieser Engine nicht', 'fehlende Funktion');
  const mitSuche = f => mit(X, 'suche', f, () => W.A.originalZeile(E_, s, st)); pruefeListe(mitSuche(() => ({ohneSuche: 'Aufgabe'})), {id: s.id, stellung: z.stellung, ohneSuche: 'Aufgabe'}, 'ohne Suche'); pruefeGleich((wirft(() => mitSuche(() => ({zug: 1, q: 0}))) || {}).message, `${s.id}: 0 Wurzellisten in einer Suche`, 'ohne Wurzelliste');
}],
teil: ['Rechenjob: eigener Teil, Farbtausch und Wiederholung an den gelosten, jede Anfrage an KataGo einmal, die Wiederholung in einem zweiten Durchgang', W => {
  const K = require('../auswertung/bewertung-messlatte/katago.js'), {dir, E: E_} = engine(), [a, b] = stellen(), o = {teil: 1, alt: dir, plan: neuerOrdner('plan'), aus: path.join(neuerOrdner('roh'), 'neu'), katago: '/katago', katagoBild: path.join(dir, 'bild'), modell: path.join(dir, 'netz')}, anfragen = [], geladen = []; fs.writeFileSync(o.katagoBild, 'Bild'); fs.writeFileSync(o.modell, 'Netz');
  fs.writeFileSync(path.join(o.plan, 'plan.json'), text({entscheidungen: [a, {...a, id: 'fremd', teil: 0}, b], farbtausch: [b.id], gegenprobe: [], wiederholung: [a.id, 'fremd']})); const antwort = f => ({...katagoAntwort(f), nr: anfragen.length});
  const [code, konsole] = mitProgrammen(() => mit(X, 'ladeEngine', p => { geladen.push(p); return E_; }, () => mit(K, 'rechne', (fragen, x) => { anfragen.push([fragen, x]); return new Map(fragen.map(f => [f.id, antwort(f)])); }, () => stumm(() => befehl(W, 'teil', o)))), (p, x) => ({stdout: `KataGo v1 ${p} ${x}\nmehr`})), zeilen = entpackt(path.join(o.aus, 'roh-1.jsonl.gz'));
  const soll = [[a, false, true], [b, true, false]].map(([s, tausch, nochmal]) => { const st = W.P.stellungVon(s.zuege, s), z = W.A.entscheidungsZeile(E_, s, st, tausch), frage = k => L.frageKandidat(s.id, st, k.feld); return {z: {...z, katago: Object.fromEntries(z.kandidaten.map(k => [k.feld, {...katagoAntwort(frage(k)), nr: 1}])), ...(nochmal ? {wiederholt: {[z.kandidaten[0].feld]: {...katagoAntwort(frage(z.kandidaten[0])), nr: 2}}} : {})}, fragen: z.kandidaten.map(frage)}; });
  pruefeListe(zeilen.map(z => z.id), [a.id, b.id], 'eigener Teil'); zeilen.forEach((z, i) => pruefeListe(Object.fromEntries(Object.keys(soll[i].z).map(k => [k, z[k]])), soll[i].z, `Datensatz ${z.id}`)); pruefeListe(zeilen.map(z => Object.keys(z).sort()), soll.map(x => Object.keys(x.z).sort()), 'Felder'); pruefeListe(anfragen.map(x => x[0]), [soll.flatMap(x => x.fragen), [soll[0].fragen[0]]], 'Anfragen in zwei Durchgängen'); pruefeListe(anfragen.map(x => x[1]), reihe(2, () => ({katago: '/katago', modell: o.modell, cfg: path.join(WURZEL, M.DATEIEN.cfg[0])})), 'Programm, Netz, Konfiguration'); pruefeListe(geladen, [path.join(dir, 'index-werkzeug.html')], 'Engine');
  const meta = liesJson(path.join(o.aus, 'meta-1.json')), {umgebung: u, ...rest} = meta; pruefeListe([rest, u.katago, u.node], [{teil: 1, ...engine().meta, katago: M.sha256('Bild'), netz: M.sha256('Netz'), konfiguration: M.DATEIEN.cfg[1]}, 'KataGo v1 /katago version', process.version], 'meta-1.json'); pruefeListe([code, konsole.length, /^Teil 1: 2 Entscheidungen in \d{1,3} s, davon Suchen und Rollouts \d{1,3} s$/.test(konsole[0])], [0, 1, true], 'Konsole');
  /* Ohne Suche gibt es nichts zu fragen. Dazu eine andere Konfiguration im Arbeitsverzeichnis: Ihre Prüfsumme muss gemessen sein, nicht abgeschrieben. */
  const leer = neuerOrdner('leer'), wurzel = neuerOrdner('wurzel'), cfg = path.join(wurzel, M.DATEIEN.cfg[0]); fs.mkdirSync(path.dirname(cfg), {recursive: true}); fs.writeFileSync(cfg, 'andere'); anfragen.length = 0;
  mitProgrammen(() => mit(X, 'ladeEngine', () => E_, () => mit(X, 'suche', () => ({ohneSuche: 'Aufgabe'}), () => mit(K, 'rechne', x => { anfragen.push(x); return new Map(); }, () => mit(M, 'WURZEL', wurzel, () => stumm(() => befehl(W, 'teil', {...o, aus: leer})))))), () => ({stdout: null, error: new Error('gibt es nicht')}));
  pruefeListe(anfragen, [], 'ohne Suche keine Anfrage'); const ohne = liesJson(path.join(leer, 'meta-1.json')); pruefeGleich(ohne.konfiguration, M.sha256('andere'), 'Prüfsumme der Konfiguration'); pruefeGleich(ohne.umgebung.katago, null, 'Fassung eines Programms, das nichts ausgibt');
}],
gegenprobe: ['Gegenprobe-Job: nur die gelosten des eigenen Teils, mit der unveränderten Datei', W => {
  const {dir, E: E_} = engine(), [a, b] = stellen(), o = {teil: 1, alt: dir, plan: neuerOrdner('plan'), aus: path.join(neuerOrdner('roh'), 'neu')}, geladen = [], gesucht = []; fs.writeFileSync(path.join(o.plan, 'plan.json'), text({entscheidungen: [a, {...b, id: 'fremd', teil: 0}, b], farbtausch: [a.id], gegenprobe: ['fremd', b.id], wiederholung: [a.id]}));
  const [code, konsole] = mit(X, 'ladeEngine', p => { geladen.push(p); return E_; }, () => mit(X, 'suche', (_, id) => { gesucht.push(id); return {ohneSuche: 'Aufgabe'}; }, () => stumm(() => befehl(W, 'gegenprobe', o)))); pruefeListe([code, geladen, gesucht, entpackt(path.join(o.aus, 'original-1.jsonl.gz')).map(z => z.id), fs.readdirSync(o.aus), konsole], [0, [path.join(dir, 'index-original.html')], [b.id], [b.id], ['original-1.jsonl.gz'], ['Gegenprobe Teil 1: 1 Stellungen mit der unveränderten Engine']], 'Ablauf');
  /* Im Workflow hat der Schritt davor den Ordner schon angelegt */
  pruefeGleich(mit(X, 'ladeEngine', () => E_, () => mit(X, 'suche', () => ({ohneSuche: 'Aufgabe'}), () => stumm(() => befehl(W, 'gegenprobe', o))))[0], 0, 'Ordner schon da');
}]};

/* ── Prüfungen: Aufruf und Sperre ───────────────────────────────────────── */
const AUFRUFE = {vorab: ['aus', 'commit'], vorbereiten: ['aus', 'commit'], partien: ['teil', 'alt', 'aus'], plan: ['alt', 'partien', 'aus'], teil: ['teil', 'alt', 'plan', 'aus', 'katago', 'katago-bild', 'modell'], gegenprobe: ['teil', 'alt', 'plan', 'aus'], bericht: ['alt', 'partien', 'roh', 'commit', 'aus']};
const angaben = (befehl, o = {}) => AUFRUFE[befehl].flatMap(k => k in o && o[k] === null ? [] : [`--${k}`, String(k in o ? o[k] : k === 'commit' ? COMMIT : k === 'teil' ? 3 : `/nirgends/${k}`)]);
const WEG = {
aufruf: ['Aufruf: jeder Befehl mit genau seinen Angaben, Teil 0 bis 19, ganzer Commit', W => {
  /* Statt der Arbeit bekommt main hier immer einen Ersatz, die verlangten Angaben sind die echten */
  const ruf = (befehl, argv) => { let da = null; const ersatz = Object.fromEntries(Object.entries(W.A.BEFEHLE).map(([k, [braucht_]]) => [k, [braucht_, o => { da = o; return 7; }]])); return umgebung(...WORKFLOW, () => { try { return [W.A.main([befehl, ...argv], ersatz), da]; } catch (e) { return [e.aufruf ? 'Bedienfehler' : 'Absturz', e.message]; } }); };
  pruefeListe(Object.keys(W.A.BEFEHLE), Object.keys(AUFRUFE), 'Befehle'); const kopf = echtLesen(path.join(ORDNER, 'lauf.js'), 'utf8').split('*/')[0]; for (const [befehl, liste] of Object.entries(AUFRUFE)) {
    const [code, o] = ruf(befehl, angaben(befehl)); pruefeListe([code, o], [7, Object.fromEntries(liste.map(k => [k === 'katago-bild' ? 'katagoBild' : k, k === 'commit' ? COMMIT : k === 'teil' ? 3 : `/nirgends/${k}`]))], `${befehl} vollständig`); pruefeListe((new RegExp(`lauf\\.js ${befehl} (.*)`).exec(kopf)[1].match(/--[a-z-]+/g) || []).map(x => x.slice(2)), liste, `${befehl}: Beschreibung im Kopf der Datei`);
    for (const k of liste) pruefeListe(ruf(befehl, angaben(befehl, {[k]: null})), ['Bedienfehler', `--${k} fehlt`], `${befehl} ohne --${k}`); pruefeListe(ruf(befehl, [...angaben(befehl), '--stufe', 'x']), ['Bedienfehler', `--stufe gibt es bei ${befehl} nicht`], `${befehl} mit fremder Angabe`);
  }
  for (const teil of ['20', '-1', '1.5', 'x']) pruefeListe(ruf('partien', angaben('partien', {teil})), ['Bedienfehler', '--teil verlangt eine Zahl von 0 bis 19'], `Teil ${teil}`); pruefeListe(['0', '19'].map(teil => ruf('teil', angaben('teil', {teil}))[1].teil), [0, 19], 'erster und letzter Teil'); for (const commit of [COMMIT.slice(1), `${COMMIT}a`, 'HEAD']) pruefeListe(ruf('bericht', angaben('bericht', {commit})), ['Bedienfehler', '--commit verlangt 40 Hex-Zeichen'], `Commit ${commit.length}`);
  for (const argv of [[], ['messen'], ['toString']]) { const [art, meldung] = ruf(...[argv[0], []]); pruefeListe([art, meldung], ['Bedienfehler', 'Befehl: vorab | vorbereiten | partien | plan | teil | gegenprobe | bericht'], `Befehl ${argv[0]}`); }
  /* Der Exit-Code kommt vom Befehl. Der Plan ist hier ungültig, weil zu den Partien aus §3 nur künstliche da sind. */
  const o = ablegen(roh('zufall')), code = (befehl, x, f) => umgebung(...WORKFLOW, () => stumm(() => f(() => W.A.main([befehl, ...angaben(befehl, x)])))[0]), ohneArchiv = f => mit(M, 'liesQuellen', () => 0, () => mit(M, 'baue', () => ({gruende: [], entscheidungen: [], lagen: [], spiel: new Map()}), f));
  pruefeListe([code('plan', {alt: o.alt, partien: o.partien, aus: path.join(neuerOrdner('plan'), 'neu')}, ohneArchiv), ...[0, 1].map(n => code('bericht', {}, f => mit(W.B, 'schreibe', () => n, f))), code('gegenprobe', {plan: 'x'}, f => { const e = wirft(f); return e && /ENOENT/.test(e.message); })], [1, 0, 1, true], 'Exit-Codes');
}],
sperre: ['Sperre: Außerhalb des eigenen Workflows spielt, sucht und liest keine Funktion etwas aus §3 oder dem Archiv, auch nicht direkt aufgerufen', W => {
  const gesperrt = /^gemessen wird nur im Workflow eigene-freiheiten-messung\.yml in GitHub Actions$/, neu = () => path.join(neuerOrdner('sperre'), 'aus'); pruefeGleich(umgebung(...WORKFLOW, () => W.A.konfigVon({})), W.P.KONFIG, 'im Workflow gilt der Spielplan aus §3'); pruefeGleich(W.A.konfigVon({konfig: KLEIN}), KLEIN, 'Tests geben ihren eigenen herein');
  const o = ablegen(roh('zufall')); for (const [wo, ...u] of GESPERRT) {
    const ruf = f => { zugriffe.length = 0; starts.length = 0; const aus = neu(); let e = null, code = null; umgebung(...u, () => stumm(() => { try { code = f(aus); } catch (x) { e = x; } })); return {aus, e, code, spuren: [[...zugriffe], starts.map(x => x.slice(0, 2)), fs.existsSync(aus)]}; }, sauber = [[], [], false];
    for (const [name, f] of [...Object.keys(AUFRUFE).map(b => [`main ${b}`, aus => W.A.main([b, ...angaben(b, {aus, alt: o.alt, partien: o.partien, roh: o.roh})])]), ['konfigVon', () => W.A.konfigVon({})], ['ausArchiv', () => W.A.ausArchiv()], ['partien', aus => W.A.partien({teil: 0, alt: o.alt, aus})], ['planen', aus => W.A.planen({alt: o.alt, partien: o.partien, bekannt: new Set(), aus})], ['schreibe', aus => W.B.schreibe({alt: o.alt, partien: o.partien, roh: o.roh, bekannt: new Set(), commit: COMMIT, aus})]]) { const {e, spuren} = ruf(f); pruefeListe([spuren, !!e && e.aufruf === true && gesperrt.test(e.message)], [sauber, true], `${name}, ${wo}`); }
    /* Auch wer den Spielplan aus §3 selbst hereingibt, spielt damit nicht: Es hängt an der Partie, nicht am Weg */
    const echte = W.P.spielplan(), der = q => echte.filter(p => p.quelle === q).slice(0, 15); for (const [name, f] of [['selbstspiel, erste', aus => W.A.selbstspiel({alt: o.alt, aus}, echte[0], W.P.KONFIG)], ['selbstspiel, letzte', aus => W.A.selbstspiel({alt: o.alt, aus}, echte[599], KLEIN)], ...['g', 'f'].map(q => [`fremde ${q}`, aus => W.A.fremde({teil: 0, aus}, q, der(q), W.P.KONFIG)])]) { const {e, spuren} = ruf(f); pruefeListe([spuren, !!e && e.aufruf === true && gesperrt.test(e.message)], [sauber, true], `${name}, ${wo}`); }
    /* Es zählt der Seed, den das Programm bekäme, nicht der Name, nicht die Angaben im Eintrag und nicht, woher die Einstellungen kommen */
    const erfunden = (nr, seed) => ({partie: `erfunden-${nr}`, quelle: 'x', nr, seed, ki: 1}), allein = seed => aus => W.A.selbstspiel({alt: o.alt, aus}, erfunden(1, seed), KLEIN), block = (q, seed, ...nummern) => aus => W.A.fremde({teil: 0, aus}, q, nummern.map(nr => erfunden(nr, 1)), {...KLEIN, seeds: {...KLEIN.seeds, [q]: seed}});
    for (const [name, f] of [['Selbstspiel, erster Seed', allein(29900000)], ['Selbstspiel, letzter Seed', allein(29900599)], ['Selbstspiel, Seed als Text', allein('29900000')], ['Selbstspiel ohne Seed', allein(undefined)], ['GNU Go, Nr. 1', block('g', 244, 1)], ['Fuego, Nr. 300', block('f', 245, 300)], ['anderer Seed, große Nummer', block('g', 243, 100001)], ['Block läuft in §3 hinein', block('g', 244, 0, 900)]]) {
      const {e, spuren} = ruf(f); pruefeListe([spuren, !!e && e.aufruf === true && gesperrt.test(e.message)], [sauber, true], `Seed aus §3 unter anderem Namen, ${name}, ${wo}`); }
    for (const [name, f] of [['29899999', allein(29899999)], ['29900600', allein(29900600)], ['244, Nr. 0', block('g', 244, 0)], ['245, Nr. 301', block('f', 245, 301)], ['Name aus §3, Seed 8', aus => W.A.fremde({teil: 0, aus}, 'g', der('g'), KLEIN)]]) { const {e, spuren} = ruf(f); pruefeListe([spuren[1].length, e && e.message], [1, 'Programmstart im Test'], `ein Seed außerhalb von §3 ist frei, ${name}, ${wo}`); }
    /* Suche und Rollouts lost die Kennung der Entscheidung, darin steht der Seed der Partie. Gesperrt wird, bevor eine Engine geladen ist. */
    for (const job of ['teil', 'gegenprobe']) for (const id of ['s29900000-81', 'g24400300-200', 'ohne Seed', 's5001-200']) {
      const ordner = neuerOrdner('plan'); let geladen = 0; fs.writeFileSync(path.join(ordner, 'plan.json'), text({entscheidungen: [{id: 's5000-81', teil: 0}, {id, teil: 0}], farbtausch: [], gegenprobe: [], wiederholung: []})); const {e, spuren} = ruf(aus => mit(X, 'ladeEngine', () => { geladen++; throw new Error('Engine'); }, () => W.A[job]({teil: 0, alt: o.alt, plan: ordner, aus})));
      pruefeListe([spuren, geladen, !!e && (id === 's5001-200' ? e.message === 'Engine' : e.aufruf === true && gesperrt.test(e.message))], [sauber, id === 's5001-200' ? 1 : 0, true], `${job} mit ${id}, ${wo}`); }
    /* Mit künstlichem Spielplan, aber ohne bekannte Stellungen: Das Archiv bleibt zu */
    const plan = ruf(aus => W.A.planen({...o, bekannt: undefined, aus})); pruefeListe([plan.spuren, gesperrt.test((plan.e || {}).message)], [sauber, true], `planen ohne bekannte Stellungen, ${wo}`); const b = ruf(aus => W.B.schreibe({...o, bekannt: undefined, aus})); pruefeListe([b.spuren.slice(0, 2), b.code, liesJson(path.join(b.aus, 'ergebnis.json')).gruende], [[[], []], 1, ['Abbruch: gemessen wird nur im Workflow eigene-freiheiten-messung.yml in GitHub Actions']], `schreibe ohne bekannte Stellungen, ${wo}`);
    /* Ohne Angaben darf jede Funktion scheitern, aber keine liest oder startet etwas */
    for (const [name, f] of Object.values(W).flatMap(m => Object.entries(m))) if (typeof f === 'function') pruefeListe(ruf(() => f()).spuren, sauber, `${name} ohne Angaben, ${wo}`);
  }
}]};

/* Der Exit-Code entscheidet, ob ein Job rot wird, und den gibt es nur in einem eigenen Prozess. Weil die Sperre dafür offen sein muss, ist das Archiv dort eigens gesperrt, und kein Programm kann starten. */
WEG.prozess = ['Exit-Code im eigenen Prozess: 0 nach getaner Arbeit, 1 bei KEIN URTEIL, 2 bei einem Aufruffehler', W => {
  const dir = neuerOrdner('prozess'), wache = path.join(dir, 'wache.js'), plan = path.join(dir, 'plan'), kaputt = ablegen(roh('zufall')); fs.mkdirSync(plan); fs.writeFileSync(path.join(plan, 'plan.json'), text({entscheidungen: [], farbtausch: [], gegenprobe: [], wiederholung: []})); fs.writeFileSync(path.join(kaputt.partien, 'partien-0.jsonl.gz'), 'kein gzip');
  fs.writeFileSync(wache, `const fs = require('fs'), path = require('path'), lesen = fs.readFileSync; fs.readFileSync = (d, ...x) => { if (path.resolve(String(d)).startsWith(${text(ARCHIV)})) throw new Error('Archivzugriff im Test'); return lesen(d, ...x); }; require('child_process').spawnSync = () => { throw new Error('Programmstart im Test'); };\n`);
  const ruf = (name, o) => { const r = starteEcht(process.execPath, ['-r', wache, path.join(W.ordner, 'lauf.js'), name, ...angaben(name, o)], {cwd: WURZEL, encoding: 'utf8', env: {...process.env, GITHUB_ACTIONS: 'true', MESSUNG_EIGENE_FREIHEITEN: 'ja'}}); return [r.status, r.stdout, r.stderr.split('\n')[0]]; }, neu = () => path.join(neuerOrdner('exit'), 'neu');
  pruefeListe(ruf('gegenprobe', {teil: 0, alt: engine().dir, plan, aus: neu()}), [0, 'Gegenprobe Teil 0: 0 Stellungen mit der unveränderten Engine\n', ''], 'getan'); pruefeListe(ruf('bericht', {alt: kaputt.alt, partien: kaputt.partien, roh: kaputt.roh, aus: neu()}), [1, 'KEIN URTEIL, Gründe in bericht.md\n', 'Error: Archivzugriff im Test'], 'KEIN URTEIL'); pruefeListe(ruf('bericht', {roh: null}), [2, '', 'Bedienfehler: --roh fehlt'], 'Aufruffehler');
}];

/* ── Prüfungen: Workflow ────────────────────────────────────────────────── */
const WORKFLOWS = path.join(WURZEL, '.github', 'workflows'), YML = 'eigene-freiheiten-messung.yml', yml = datei => fs.readFileSync(path.join(WORKFLOWS, datei), 'utf8');
/* Liest nur, was in den Workflows dieses Projekts vorkommt: Felder, Listen, einfache Werte und Textblöcke. Alles andere bricht ab. */
function liesYaml(inhalt) {
  const zeilen = inhalt.split('\n').filter(z => z.trim() && !/^\s*#/.test(z)), einzug = z => z.length - z.trimStart().length, wert = v => /^\[.*\]$/.test(v) ? v.slice(1, -1).split(',').map(x => wert(x.trim())) : /^\d+$/.test(v) ? Number(v) : v === 'true' ? true : v === 'false' ? false : v.replace(/^'(.*)'$/, '$1'); let i = 0;
  const lies_ = tiefe => {
    if (zeilen[i].trimStart().startsWith('- ')) { const l = []; while (i < zeilen.length && einzug(zeilen[i]) === tiefe && zeilen[i].trimStart().startsWith('- ')) { zeilen[i] = zeilen[i].replace('- ', '  '); l.push(lies_(tiefe + 2)); } return l; }
    const o = {}; while (i < zeilen.length && einzug(zeilen[i]) === tiefe) {
      const m = /^ *([\w-]+):(?: (.+))?$/.exec(zeilen[i]); if (!m || m[1] in o) throw new Error(`Workflow, Zeile unlesbar oder Feld doppelt: ${zeilen[i]}`); i++; const tiefer = i < zeilen.length && einzug(zeilen[i]) > tiefe;
      if (m[2] === '|') { const l = []; while (i < zeilen.length && einzug(zeilen[i]) > tiefe) l.push(zeilen[i++].trim()); o[m[1]] = l.join('\n'); } else o[m[1]] = m[2] !== undefined ? wert(m[2]) : tiefer ? lies_(einzug(zeilen[i])) : null;
    }
    return o;
  };
  const o = lies_(0); if (i < zeilen.length) throw new Error(`Workflow, Rest unlesbar: ${zeilen[i]}`); return o;
}
/* Führt den Text eines Schritts mit der echten Shell aus. git und node sind Attrappen, sie notieren ihren Aufruf; node gibt die Exit-Codes aus codes zurück. */
function shell(skript, env = {}, codes = []) {
  const dir = neuerOrdner('shell'), bin = path.join(dir, 'bin'), log = path.join(dir, 'log'); fs.mkdirSync(bin); fs.writeFileSync(log, ''); fs.mkdirSync(path.join(dir, 'ergebnisse')); fs.writeFileSync(path.join(dir, 'ergebnisse', 'bericht.md'), 'Bericht\n');
  for (const p of ['git', 'node']) fs.writeFileSync(path.join(bin, p), `#!/bin/bash\necho "${p} $*" >> "${log}"\n${p === 'node' ? `n=$(grep -c '^node' "${log}"); codes=(${codes.join(' ')}); exit "\${codes[$((n - 1))]:-0}"` : 'exit 0'}\n`, {mode: 0o755});
  const r = starteEcht('bash', ['-e', '-c', skript], {cwd: dir, encoding: 'utf8', env: {PATH: `${bin}:${process.env.PATH}`, GITHUB_OUTPUT: path.join(dir, 'output'), GITHUB_STEP_SUMMARY: path.join(dir, 'summary'), GITHUB_SHA: COMMIT, GITHUB_SERVER_URL: 'https://github.com', GITHUB_REPOSITORY: 'x/y', ...env}});
  const lies_ = f => fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8').trimEnd() : null; return {code: r.status, aus: r.stdout + r.stderr, log: lies_('log').split('\n').filter(Boolean), output: lies_('output'), summary: lies_('summary'), dir};
}
const HAUPT = "github.ref == 'refs/heads/main'", BEFEHLE_JE_JOB = {vorab: ['vorab'], 'fuego-bauen': [], partien: ['vorbereiten', 'partien'], plan: ['vorbereiten', 'plan'], rechnen: ['vorbereiten', 'teil', 'gegenprobe'], ergebnis: ['vorbereiten', 'bericht']};
/* inhalt: Text der Datei, in den Gegenproben verfälscht */
function pruefeWorkflow(W, inhalt = yml(YML)) {
  const w = liesYaml(inhalt), jobs = Object.entries(w.jobs), andere = fs.readdirSync(WORKFLOWS).filter(f => f !== YML), schritte = j => j.steps, runs = j => schritte(j).map(s => s.run).filter(Boolean);
  pruefeListe(w.on, {workflow_dispatch: null}, 'einziger Auslöser: von Hand'); pruefeListe(jobs.map(([n]) => n), Object.keys(BEFEHLE_JE_JOB), 'Jobs'); pruefeListe([w.permissions, ...jobs.map(([, j]) => j.permissions || null)], [{contents: 'read'}, null, null, null, null, null, {contents: 'write'}], 'Rechte: nur der letzte Job schreibt');
  pruefeListe([w.env.MESSUNG_EIGENE_FREIHEITEN, inhalt.split('MESSUNG_EIGENE_FREIHEITEN').length - 1, andere.filter(f => yml(f).includes('MESSUNG_EIGENE_FREIHEITEN'))], ['ja', 1, []], 'die Freigabe steht genau einmal und nur hier'); const {MESSUNG_EIGENE_FREIHEITEN: _, ...katago} = w.env; pruefeListe(katago, liesYaml(yml('zugpaare.yml')).env, 'KataGo und Netz wie in der Zugpaar-Diagnose');
  for (const [name, j] of jobs) { pruefeListe([j['runs-on'], Number.isInteger(j['timeout-minutes'])], ['ubuntu-24.04', true], `${name}: Rechner und Frist`); pruefeGleich(j.if, name === 'ergebnis' ? `always() && ${HAUPT} && needs.vorab.result == 'success'` : HAUPT, `${name}: Bedingung`); }
  pruefeListe(jobs.map(([, j]) => j.needs), [undefined, 'vorab', 'fuego-bauen', 'partien', 'plan', ['vorab', 'partien', 'plan', 'rechnen']], 'Reihenfolge der Jobs'); pruefeListe(jobs.map(([, j]) => j.strategy || null), jobs.map(([n]) => ['partien', 'rechnen'].includes(n) ? {'fail-fast': false, matrix: {teil: reihe(W.P.KONFIG.teile, i => i)}} : null), 'Teile');
  /* Ordner: Was ein Befehl liest, hat vorher ein Befehl oder ein Artefakt angelegt, und jedes Artefakt kommt aus einem früheren Job */
  const gesichert = []; for (const [name, j] of jobs) {
    const da = new Set(), rufe = []; for (const s of schritte(j)) {
      const art = (s.uses || '').split('@')[0], x = s.with || {}; if (s.uses) pruefe(yml('zugpaare.yml').includes(`uses: ${s.uses}`), `${name}: ${s.uses} wie in der Zugpaar-Diagnose`);
      if (art === 'actions/checkout') pruefeGleich(x['fetch-depth'], BEFEHLE_JE_JOB[name].length ? 0 : undefined, `${name}: Der Messstand kommt aus der Historie, fetch-depth`);
      if (art === 'actions/download-artifact') { const passt = gesichert.filter(a => x.name ? a === x.name : a.startsWith(x.pattern.replace('*', ''))); pruefe(passt.length === 1 && (x.name || x['merge-multiple'] === true), `${name}: Artefakt ${x.name || x.pattern}`); pruefeGleich(s['continue-on-error'] === true, name === 'ergebnis', `${name}: ein fehlendes Artefakt`); da.add(x.path); }
      if (art === 'actions/upload-artifact') { pruefe(da.has(x.path.replace(/\/$/, '')), `${name}: ${x.path} gibt es nicht`); pruefeGleich(x.overwrite, true, `${name}: Wiederholung eines Jobs, overwrite`); pruefeGleich(s.if, j.strategy ? 'always()' : undefined, `${name}: sichern auch nach einem Abbruch`); gesichert.push(x.name); }
      if (/ fuego-bin$/.test(s.run || '')) da.add('fuego-bin'); if (!s.run) continue; pruefeGleich(starteEcht('bash', ['-n', '-c', s.run]).status, 0, `${name}, ${s.name}: Shell`);
      for (const zeile of s.run.replace(/ \\\n/g, ' ').split('\n').filter(z => z.includes('lauf.js'))) {
        const [, befehl, rest] = /^node auswertung\/eigene-freiheiten\/lauf\.js ([a-z]+) (.*?)(?: \|\| status=\$\?)?$/.exec(zeile) || []; pruefe(befehl, `${name}: Zeile unlesbar: ${zeile}`); let o = null; const argv = rest.split(' ').map(z => z.replace(/^"(.*)"$/, '$1').replace('$GITHUB_SHA', COMMIT).replace('$TEIL', '7'));
        const e = wirft(() => umgebung(...WORKFLOW, () => W.A.main([befehl, ...argv], Object.fromEntries(Object.entries(W.A.BEFEHLE).map(([k, [braucht_]]) => [k, [braucht_, x_ => { o = x_; return 0; }]]))))); pruefe(!e, `${name}, ${befehl}: ${e && e.message}`); rufe.push(befehl);
        if (/\$TEIL/.test(rest)) pruefeGleich(s.env && s.env.TEIL, '${{ matrix.teil }}', `${name}, ${befehl}: Teil`); for (const k of ['alt', 'partien', 'plan', 'roh']) if (o[k]) pruefe(da.has(o[k]), `${name}, ${befehl}: --${k} ${o[k]} ist noch nicht da`); da.add(o.aus);
      }
    }
    pruefeListe(rufe, BEFEHLE_JE_JOB[name], `${name}: Befehle`);
  }
  pruefeListe(gesichert, ['fuego-bin', 'partien-${{ matrix.teil }}', 'plan', 'roh-${{ matrix.teil }}'], 'Artefakte'); pruefeListe(runs(w.jobs.rechnen).filter(r => r.includes('--katago ')).map(r => /--katago (.*)$/s.exec(r)[0]), ['--katago "$RUNNER_TEMP/katago/squashfs-root/AppRun" --katago-bild "$RUNNER_TEMP/katago/katago" --modell "$RUNNER_TEMP/netz/$NETZ_DATEI"'], 'Programm und Netz aus einrichten.sh');
  /* Der letzte Job, mit der echten Shell: Jeder Fehlschlag kommt im Status an, der Status macht rot, geschoben wird nur ein neuer Ergebnisbranch */
  const s = Object.fromEntries(schritte(w.jobs.ergebnis).filter(x => x.run).map(x => [x.name, x.run])); pruefeListe(Object.keys(s), ['Bericht', 'Ergebnisbranch', 'Gültigkeit'], 'Schritte des letzten Jobs'); pruefeGleich(schritte(w.jobs.ergebnis).at(-1).env.STATUS, '${{ steps.bericht.outputs.status }}', 'Status'); pruefeGleich(schritte(w.jobs.ergebnis).find(x => x.name === 'Bericht').id, 'bericht', 'Kennung des Schritts');
  for (const [codes, soll] of [[[0, 0], 0], [[0, 1], 1], [[2, 1], 1], [[2, 0], 2]]) { const r = shell(s.Bericht, {}, codes); pruefeListe([r.code, r.output, r.log.length], [0, `status=${soll}`, 2], `Bericht, Exit ${codes.join(' und ')}`); } for (const [STATUS, soll] of [['0', 0], ['1', 1], ['2', 1], ['', 1]]) pruefeGleich(shell(s.Gültigkeit, {STATUS}).code, soll, `Gültigkeit bei Status „${STATUS}“, Exit`);
  for (const [VERSUCH, name] of [['1', 'messung-lauf3'], ['2', 'messung-lauf3-versuch2']]) { const r = shell(s.Ergebnisbranch, {LAUF: '3', LAUF_ID: '99', VERSUCH}), zweig = `ergebnisse/eigene-freiheiten-${name}`, ziel = `docs/daten/eigene-freiheiten/${name}`; pruefeListe([r.code, r.log.filter(z => !/^git config/.test(z)).map(z => z.replace(/ -m .*/, '')), fs.readdirSync(path.join(r.dir, ziel)), r.summary.split('\n').at(-1)], [0, [`git checkout -b ${zweig}`, `git add ${ziel}`, 'git commit -q', `git push origin ${zweig}`], ['bericht.md'], 'Bericht'], `Ergebnisbranch, Versuch ${VERSUCH}`); }
}
WEG.workflow = ['Workflow: nur von Hand und nur auf main, die Freigabe steht nur hier, jeder Aufruf ist vollständig, ein ungültiger Lauf wird rot', pruefeWorkflow];

/* ── Prüfungen mit eigenen Prozessen ────────────────────────────────────── */
/* Jeder Prozess lädt höchstens einen Stand der Engine. Die Seeds sind fremd, KataGo, GNU Go und Fuego sind Attrappen. */
const kind = (argumente, env = {}) => new Promise(ok => { const k = spawn(process.execPath, argumente, {cwd: WURZEL, env: {...process.env, TESTS_ABSCHLUSS: '', TESTS_UEBERSPRUNGEN: '', ...env}}); let aus = '', fehler = ''; k.stdout.on('data', d => { aus += d; }); k.stderr.on('data', d => { fehler += d; }); k.on('close', code => ok({code, aus, fehler})); });
const huelle = (dir, name, skript) => { const p = path.join(dir, name); fs.writeFileSync(p, `#!/bin/sh\nexec "${process.execPath}" "${path.join(__dirname, skript)}" "$@"\n`, {mode: 0o755}); return p; };
const auftrag = o => { const p = path.join(neuerOrdner('auftrag'), 'auftrag.json'); fs.writeFileSync(p, text(o)); return (...befehl) => kind([path.join(__dirname, 'eigene-freiheiten-attrappe.js'), p, ...befehl], o.env); };
/* Partie 2 mit Seed 3 über zwölf Züge gegen die Attrappe, mit dem gnugo-duell.js unter duell. GNU Go bekommt den Seed 300002, nach einem Neustart 307921. Die KI hat Schwarz.
   Rückgabe: ein Aufruf (Name, Schalter der KI, Umgebung, weitere Optionen) → Datensatz */
function duelliere(duell) {
  const dir = neuerOrdner('duelliere'), gtp = huelle(dir, 'gtp', 'gtp-attrappe.js');
  return async (name, ki, env, ...mehr) => { const ziel = path.join(dir, `${name}.jsonl`), r = await kind([duell, '--partien', '1', '--von', '2', '--seed', '3', '--stufe', '1', '--maxzuege', '12', '--schaetzung', '6', '--gnugo', gtp, '--fuego', gtp, '--ki', ki, '--roh', ziel, ...mehr], env); pruefeListe([r.code, r.fehler], [0, ''], `Kindprozess ${name}`); return liesJson(ziel); };
}
const KINDER = {
kette: ['Durchlauf mit echter Engine: Plan, zwei Rechenjobs und die Gegenprobe der unveränderten Engine in eigenen Prozessen, der Bericht ist gültig', async W => {
  /* In jeder der sechs Partien stellt der Gegner eine Stellung wieder her. So laufen auch Suche und Rollouts der echten Engine mit einer solchen Vorgeschichte. */
  const k = {...KLEIN, partien: {s: 0, g: 6, f: 0}, teile: 2, farbtausch: 4, gegenprobe: 4, wiederholung: 2, reserve: 2, ziehungen: 50, mindestens: {spaet: 1, frueher: 1, gemeinsam: 1}}, {dir, meta} = engine(), R = zufall(11), programme_ = neuerOrdner('programme'), o = {konfig: k, alt: dir, partien: neuerOrdner('partien'), plan: neuerOrdner('plan'), roh: neuerOrdner('roh'), katago: huelle(programme_, 'katago', 'bewertung-messlatte-attrappe.js'), modell: path.join(programme_, 'netz')};
  o.katagoBild = o.katago; fs.writeFileSync(o.modell, 'Netz'); const partien = E.spiele(k).map(p => E.partie(p, E.zugfolge(R, 205, [...(p.weiss ? [] : [202]), ...E.WIEDERHOLT]), k)), ruf = auftrag(o); for (const t of [0, 1]) { L.schreibeZeilen(path.join(o.partien, `partien-${t}.jsonl.gz`), partien.filter((_, i) => i % 2 === t)); fs.writeFileSync(path.join(o.partien, `kopf-${t}.json`), text({teil: t, ...meta, duell: M.SHA_INDEX, umgebung: {}})); }
  const gut = r => pruefeListe([r.code, r.fehler], [0, ''], `Kindprozess: ${r.aus}`); gut(await ruf('planen')); (await Promise.all([ruf('teil', '0'), ruf('teil', '1'), ruf('gegenprobe', '0'), ruf('gegenprobe', '1')])).forEach(gut);
  /* Die Attrappen haben andere Prüfsummen als KataGo und das Netz: Genau das fällt auf, sonst nichts */
  const schreibe = () => { const aus = path.join(neuerOrdner('aus'), 'neu'), [code] = stumm(() => W.B.schreibe({...o, bekannt: new Set(), commit: COMMIT, aus})); return [code, liesJson(path.join(aus, 'ergebnis.json'))]; }, [code, e] = schreibe(); pruefeListe([code, e.gruende.map(x => x.replace(/ ist .*/, ''))], [1, ['Regel 1: Rechnung, Teil 0: katago', 'Regel 1: Rechnung, Teil 0: netz', 'Regel 1: Rechnung, Teil 1: katago', 'Regel 1: Rechnung, Teil 1: netz']], 'Attrappen statt KataGo');
  for (const t of [0, 1]) { const p = path.join(o.roh, `meta-${t}.json`); fs.writeFileSync(p, text({...liesJson(p), katago: M.KATAGO_SHA, netz: M.NETZ_SHA})); } const [gueltig_, a] = schreibe(); pruefeListe([gueltig_, a.gruende, a.umfang && a.umfang.geplant, a.ausfaelle, a.umfang && a.umfang.urteile, a.wiederholung], [0, [], 12, [], 96, {n: 2, betrag: 0}], 'gültig');
}],
selbstspiel: ['Selbstspiel mit dem echten ab-harness.js: zwölf Züge erfüllen jede Bedingung, die Kennung der Parameter ist die getrennt gerechnete', async W => {
  const {dir} = engine(), konfig = {...KLEIN, maxZuege: 12, paramsHash: kennung(120, 12)}, r = await auftrag({konfig, alt: dir, partien: neuerOrdner('partien')})('selbstspiel'); pruefeListe([r.code, r.fehler], [0, ''], 'Kindprozess'); const p = JSON.parse(r.aus);
  pruefeListe([W.P.pruefePartie(p, W.P.spielplan(konfig)[0], konfig).fehler, p.partie, p.zuege.length, p.sims.length], [[], 's5000', 12, 12], 'Datensatz'); pruefeListe(Object.keys(p), Object.keys(partieVon('s5000')), 'Felder wie in den künstlichen Partien');
  const k = {...konfig, partien: {s: 1, g: 0, f: 0}}; feldprobe('echter Datensatz', p, y => !W.P.plane([y], new Set(), k).gruende.length, UNGEPRUEFT.selbstspiel);
}],
fremde: ['Gegen fremde Gegner mit dem echten spielen.sh und gnugo-duell.js: je eine Partie mit Weiß und mit Schwarz erfüllt jede Bedingung, GNU Go bekommt genau die Befehle der zweiten Fassung, und zwei gleiche Abstürze werden als solche erkannt', async W => {
  const gtp = huelle(neuerOrdner('programme'), 'gtp', 'gtp-attrappe.js'), konfig = {...KLEIN, simulationen: 50}, pruefung = p => W.P.pruefePartie(p, W.P.spielplan(konfig).find(x => x.partie === p.partie), konfig);
  /* Rückgabe [Datensatz, [Zahl der Züge davor, Befehl] an den ersten Prozess von GNU Go, ohne Start und quit] */
  const spiele = async (name, env) => {
    const log = path.join(neuerOrdner('log'), 'log'), r = await auftrag({konfig, partien: neuerOrdner('partien'), env: {GNUGO: gtp, FUEGO: gtp, ATTRAPPE_LOG: log, ...env}})('fremde', name[0] + Number(name.slice(-5))); pruefeListe([r.code, r.fehler], [0, ''], `Kindprozess ${name}`);
    const l = JSON.parse(r.aus), zeilen = echtLesen(`${log}.gnugo`, 'utf8').trim().split('\n').map(z => z.split(/ (.*)/)), befehle = zeilen.filter(z => z[0] === zeilen[0][0] && z[1] !== 'quit').map(z => z[1]); let n = 0;
    pruefeListe([l.map(p => p.partie), befehle.slice(0, 3)], [[name], ['boardsize 19', 'clear_board', 'komi 7.5']], `${name}, Start`); return [l[0], befehle.slice(3).map(b => [/^(play|genmove) /.test(b) ? n++ : n, b])];
  };
  /* GNU Go stürzt vor und nach dem Neustart beim selben Befehl ab: am Zug als Gegner, beim Annehmen eines Zuges von Fuego, beim ersten und einem späteren Zug der KI und beim Auszählen */
  const passt = {ATTRAPPE_PASS_AB: '1'}, stuerzt = (name, befehl, n, env = {}) => spiele(name, {ATTRAPPE_ABSTURZ: [0, 7919].map(x => `${spiel(name).seed + x}:${befehl}:${n}`).join(), ...env});
  const [g, f, ...stuerze] = await Promise.all([spiele('g800001', passt), spiele('f900002', passt), stuerzt('g800001', 'genmove', 4), stuerzt('f900002', 'play', 3), stuerzt('f900002', 'play', 0), stuerzt('g800001', 'play', 5), stuerzt('f900002', 'final_score', '*', passt)]);
  for (const [[p, befehle], farbe] of [[g, 'W'], [f, 'S']]) {
    pruefeListe([pruefung(p).fehler, p.wirFarbe, Object.keys(partieVon(p.partie)).filter(x => !(x in p))], [[], farbe, []], `${p.partie}, dazu die Felder der künstlichen Partien`); pruefeListe(befehle, E.befehle(spiel(p.partie), p.zuege.map(M.vonGtp)), `${p.partie}, Befehle an GNU Go`);
    /* Die KI sucht vom ersten Zug an und passt am Ende ohne Suche. Geschätzt wird auch in den Partien der zweiten Fassung nach 80 und 120 Zügen. */
    pruefeListe(p.laufProtokoll.sims, [...reihe(p.laufProtokoll.sims.length - 1, () => 50), null], `${p.partie}, Einträge`); const geschaetzt = befehle.filter(b => b[1] === 'estimate_score'); pruefe(geschaetzt.length > 2, `${p.partie}: ${geschaetzt.length} Schätzungen`);
    for (const [zuege, befehl] of geschaetzt) pruefeListe(pruefung({...p, neustarts: 1, laufProtokoll: {...p.laufProtokoll, abstuerze: [E.absturz(spiel(p.partie), 0, {zuege, befehl})]}}).fehler, [], `${p.partie}, abgestürzt nach ${zuege} Zügen beim Schätzen`);
  }
  for (const [i, [muster, sims]] of [[/^genmove B$/, [50, 50]], [/^play W [A-T]\d+$/, [50, 50]], [/^play B [A-T]\d+$/, [50]], [/^play W [A-T]\d+$/, [50, 50, 50]], [/^final_score$/, f[0].laufProtokoll.sims]].entries()) {
    const [p, befehle] = stuerze[i], {fehler, felder, absturz} = pruefung(p), [n, befehl] = befehle.at(-1), was = `${p.partie}, zweimal abgestürzt nach ${n} Zügen bei ${befehl}`; pruefe(muster.test(befehl), was);
    pruefeListe([fehler, felder === undefined, absturz && [absturz.zuege, absturz.befehl, absturz.ursache], p.laufProtokoll.sims, sims.length], [[], true, [n, befehl, 'code null, signal SIGSEGV'], sims, E.eintraege(spiel(p.partie), n, befehl)], was);
  }
  /* Feldprobe an vier dieser Datensätze, die Partie f900001 dazwischen ist erfunden */
  const k = {...konfig, partien: {s: 0, g: 1, f: 2}}, U = UNGEPRUEFT; for (const [l, ...ungeprueft] of [[[g, f], U.fremd, U.echt], [stuerze.slice(0, 2), U.absturz, U.zweiter]]) { const [[a], [b]] = l, partien = [a, E.partie(spiel('f900001'), E.zugfolge(zufall(3), 20), k), b]; for (const i of [0, 2]) feldprobe(`echter Datensatz ${partien[i].partie}`, partien[i], y => !W.P.plane(partien.with(i, y), new Set(), k).gruende.length, ...ungeprueft); }
}],
protokoll: ['gnugo-duell.js: --lauf-protokoll nennt zu jedem Zug der KI die Simulationen, auch wo keine waren, und ändert sonst nichts am Datensatz', async (W, duell = path.join(WURZEL, DUELL)) => {
  const spiele = duelliere(duell), [ohne, mit_, gemischt] = await Promise.all([spiele('ohne', 'mctsFixedSims=20', {}), spiele('mit', 'mctsFixedSims=20', {}, '--lauf-protokoll'), spiele('gemischt', 'mctsFixedSims=60,useMCTS@4=0', {}, '--lauf-protokoll')]), {laufProtokoll, ...rest} = mit_;
  pruefeListe(Object.keys(ohne), ['nr', 'stufe', 'ki', 'seed', 'wirFarbe', 'gewonnen', 'sieger', 'vorgabe', 'komi', 'vorgabeSteine', 'beginnt', 'aufgabe', 'gnugoDarfAufgeben', 'gnugoStand', 'endstand', 'unsereZaehlung', 'gefangen', 'zuegeAnzahl', 'simsMittel', 'neustarts', 'schaetzung', 'wurzel', 'zuege'], 'ohne die Option die Felder von vorher');
  pruefeListe(rest, ohne, 'mit der Option ist alles andere gleich'); pruefeListe(laufProtokoll, {sims: reihe(6, () => 20), abstuerze: []}, 'auch unter 50 Simulationen');
  /* Ab dem dritten eigenen Zug sucht die KI hier nicht mehr. Der Mittelwert verrät das nicht, das Protokoll schon. */
  pruefeListe([gemischt.simsMittel, gemischt.laufProtokoll], [60, {sims: [60, 60, null, null, null, null], abstuerze: []}], 'Steine ohne Suche');
}],
protokollAbsturz: ['gnugo-duell.js: --lauf-protokoll nennt jeden Absturz von GNU Go mit Seed, Zahl der Züge und Wortlaut, auch in einer abgebrochenen Partie', async (W, duell = path.join(WURZEL, DUELL)) => {
  /* GNU Go zieht nach 1, 3, 5, … Zügen */
  const spiele = duelliere(duell), ki = 'mctsFixedSims=20', p = '--lauf-protokoll', stuerzt = (name, wo, ...mehr) => spiele(name, ki, {ATTRAPPE_ABSTURZ: wo}, ...mehr), [zweimal, ohne, einmal_, nachspielen, start, kill, vorgabe, abgelehnt, ganz] = await Promise.all([
    stuerzt('zweimal', '300002:genmove:5,307921:genmove:5', p), stuerzt('ohne', '300002:genmove:5,307921:genmove:5'), stuerzt('einmal', '300002:genmove:5', p), stuerzt('nachspielen', '300002:genmove:5,307921:play:3', p), stuerzt('start', '300002:komi:0', p), stuerzt('kill', '300002:estimate_score:6:SIGKILL,307921:estimate_score:6:SIGKILL', p), stuerzt('vorgabe', '300002:genmove:4,307921:genmove:4', p, '--vorgabe', '2'), spiele('abgelehnt', ki, {ATTRAPPE_SCHLECHT: '2'}, p, '--gegner', 'fuego'), spiele('ganz', ki, {}, p)]);
  /* Der Wortlaut endet mit dem, was der Prozess auf stderr geschrieben hat. Abgebrochen wird mit dem des letzten Absturzes, auf 120 Zeichen gekürzt. Die Züge bis zum
     ersten Absturz sind die der Partie ohne Absturz. */
  const sturz = (seed, zuege, befehl, signal = 'SIGSEGV') => ({seed, zuege, meldung: `GNU Go: ${befehl} → ? GNU Go beendet (code null, signal ${signal}) Attrappe mit Seed ${seed}: ${'.'.repeat(200)}\n`}), abbruch = (sims, ...abstuerze) => ({nr: 2, stufe: 1, ki: {mctsFixedSims: 20}, abgebrochen: abstuerze.at(-1).meldung.slice(0, 120), laufProtokoll: {sims: reihe(sims, () => 20), abstuerze}, zuege: ganz.zuege.slice(0, abstuerze[0].zuege)}), erster = sturz(300002, 5, 'genmove W');
  pruefeListe(zweimal, abbruch(3, erster, sturz(307921, 5, 'genmove W')), 'zweimal an derselben Stelle, mit den fünf Zügen bis dahin'); const {laufProtokoll, zuege, ...rest} = zweimal; pruefeListe(ohne, rest, 'ohne die Option');
  pruefeListe([einmal_.neustarts, einmal_.zuegeAnzahl, einmal_.laufProtokoll], [1, 12, {sims: reihe(6, () => 20), abstuerze: [erster]}], 'nach dem Neustart zu Ende gespielt');
  /* Bis zum ersten Absturz sind die Partien gleich: Beim Nachspielen stürzt GNU Go hier am vierten Zug ab */
  const vierter = `play W ${einmal_.zuege[3]}`; pruefeListe(nachspielen, abbruch(3, erster, sturz(307921, 3, vierter)), 'Absturz beim Nachspielen'); pruefeListe(start, abbruch(0, sturz(300002, 0, 'komi 7.5')), 'Absturz beim Start, ohne Neustart');
  pruefeListe(kill, abbruch(3, ...[300002, 307921].map(s => sturz(s, 6, 'estimate_score', 'SIGKILL'))), 'von außen beendet'); pruefeListe({...vorgabe, zuege: vorgabe.zuege.length}, {...abbruch(2, ...[300002, 307921].map(s => sturz(s, 4, 'genmove W'))), zuege: 4}, 'Vorgabesteine sind keine Züge'); pruefe(/^GNU Go: play W [A-T]\d+ → \? illegal move$/.test(abgelehnt.abgebrochen), `abgelehnter Zug: ${abgelehnt.abgebrochen}`); pruefeListe([abgelehnt.laufProtokoll, abgelehnt.zuege.length], [{sims: [20, 20], abstuerze: []}, 3], 'abgelehnter Zug');
}],
aufruffehler: ['Aufruf außerhalb des Workflows: Exit 2, kein Ergebnis auf der Konsole, keine Datei', async () => {
  const lauf = path.join(ORDNER, 'lauf.js'), ruf = async (argv, env) => { const {code, aus, fehler} = await kind([lauf, ...argv], {GITHUB_ACTIONS: '', MESSUNG_EIGENE_FREIHEITEN: '', ...env}); return [code, aus, fehler.trimEnd()]; }, gesperrt = 'Bedienfehler: gemessen wird nur im Workflow eigene-freiheiten-messung.yml in GitHub Actions';
  const l = await Promise.all(Object.keys(AUFRUFE).flatMap(b => [{}, {GITHUB_ACTIONS: 'true'}].map(async env => { const aus = path.join(neuerOrdner('exit'), 'neu'); return [b, await ruf([b, ...angaben(b, {aus})], env), fs.existsSync(aus)]; }))); for (const [b, r, da] of l) pruefeListe([r, da], [[2, '', gesperrt], false], b);
  pruefeListe([await ruf([]), await ruf(['plan'])], [[2, '', 'Bedienfehler: Befehl: vorab | vorbereiten | partien | plan | teil | gegenprobe | bericht'], [2, '', 'Bedienfehler: --alt fehlt']], 'falscher Aufruf');
}]};

/* ── Doc ────────────────────────────────────────────────────────────────── */
/* Nur am echten Werkzeug: Nachtrag 3 und tests/README.md nennen die Zahlen, Kennungen und Dateien, die gelten */
const TEXT = {doc: ['Nachtrag 3 und tests/README.md: Grenzen, Reserve, Kennungen, Überschläge, Dateien und die Zahl der eingebauten Fehler', W => {
  const {P, Q} = W, k = P.KONFIG, abschnitt = DOC.split('\n## 16. '); pruefeGleich(abschnitt.length, 2, '§16'); const p16 = abschnitt[1].split('\n## ')[0].replace(/\s+/g, ' '), da = x => pruefe(p16.includes(x), `in §16 fehlt: ${x}`), hoch = x => `10⁻${[...String(-Math.round(Math.log10(x)))].map(z => '⁰¹²³⁴⁵⁶⁷⁸⁹'[z]).join('')}`;
  pruefe(/^\*\*Stand: .*mit Nachtrag 3 \(§16\)\..* Es gibt kein Go für einen Messlauf/m.test(DOC), 'Statuszeile');
  pruefeListe([Q.RUNDUNG, k.reserve], [GRENZE.rundung, RESERVE], 'Grenzen im Werkzeug'); da(`Ein Abstand bis ${hoch(GRENZE.rundung)} zu 0 oder ±${100 * Q.WIRKUNG} Prozentpunkten zählt als gleich`); da(`um mehr als ${hoch(GRENZE.startgewichte)} von 1 abweichen`);
  for (const x of [`um mehr als ${hoch(GRENZE.niveau)} von „heute“ abweicht`, `die vier Beiträge zusammen nicht auf ${hoch(GRENZE.beitraege)} D₂₀₀ ergeben`]) pruefe(DOC.split('\n## 9. ')[1].split('\n## ')[0].includes(x), `in §9 fehlt: ${x}`);
  da(`Gelost werden ${k.wiederholung + k.reserve} Entscheidungen, ${k.reserve} davon als Reserve für Ausfälle. Es zählen die ersten ${k.wiederholung} mit zwei Urteilen.`); da(`am Zuglimit von ${k.maxZuege}`); da(`Jeder Stein der KI muss aus ${k.simulationen} Simulationen kommen, jeder Pass der KI ohne Suche.`); da('Mit der neuen Option `--lauf-protokoll`'); da(`an wie vielen der ${k.gegenprobe} wirklich gesucht wurde`); da(`\`partien\` spielt in ${k.teile} Teilen`); da(`urteilt in ${k.teile} Teilen`);
  const [s, g, f] = ['s', 'g', 'f'].map(q => P.spielplan().find(p => p.quelle === q)); da(`etwa \`${s.partie}\`, \`${g.partie}\` oder \`${f.partie}\``); da(`etwa \`${P.entscheidungenVon(g)[1].id}\`.`);
  /* Mehr als m Fälle unter n in Prozent, wenn ein Fall bisher in x von y vorkam (Binomialverteilung) */
  const kommtVor = (x, y, n, m = 0) => { let glied = (1 - x / y) ** n, rest = 1; for (let i = 0; i <= m; i++) { rest -= glied; glied *= (n - i) / (i + 1) * (x / y) / (1 - x / y); } return 100 * rest; }, {g: fremd, f: auch} = k.partien; da('brachen 9 von 10 080 Partien ab, in den Armen mit der jeweils unveränderten KI 2 von 3 360'); da(`in rund ${Math.round(kommtVor(2, 3360, fremd))} bis ${Math.round(kommtVor(9, 10080, fremd))} % der Fälle, mehr als ${['eine', 'zwei', 'drei'][k.abstuerze - 1]} fehlen in rund ${[[2, 3360], [9, 10080]].map(([x, y]) => kommtVor(x, y, fremd, k.abstuerze).toFixed(2).replace('.', ',')).join(' bis ')} %.`);
  da(`**Höchstens ${['eine', 'zwei', 'drei'][k.abstuerze - 1]} Partien im ganzen Lauf** dürfen fehlen`); da(`höchstens ${2 * k.abstuerze} von ${String(2 * summe(Object.values(k.partien))).replace(/(\d{3})$/, ' $1')} Entscheidungen`); da('Zu jedem Neustart von GNU Go gehört genau ein Absturz');
  da(`mindestens 4 von 1 920 Partien vor`); da(`Bei ${fremd + auch} Partien gegen fremde Gegner wäre der Lauf deshalb in rund ${10 * Math.round(kommtVor(4, 1920, fremd + auch) / 10)} % der Fälle ungültig geworden`);
  const dateien = [...new Set([...p16.matchAll(/`([\w./-]+\.(?:js|yml|md|html))`/g)].map(m => m[1]))]; pruefe(dateien.length > 9, 'Dateien genannt'); pruefeListe(dateien.filter(d => ![WURZEL, ORDNER].some(o => fs.existsSync(path.join(o, d)))), [], 'Dateien, die es nicht gibt'); for (const d of ['plan.js', 'lauf.js', 'fragen.js', 'bericht.js', `.github/workflows/${YML}`, ...['messung', 'attrappe', 'fehler'].map(x => `tests/eigene-freiheiten-${x}.js`)]) da(`\`${d}\``);
  for (const job of ['vorab', 'fuego-bauen', 'partien', 'plan', 'rechnen', 'ergebnis']) { da(`\`${job}\``); pruefe(yml(YML).includes(`\n  ${job}:\n`), `Job ${job}`); }
  da(`**${['Vier', 'Fünf', 'Sechs'][WELTEN.length - 4]} künstliche Fälle** mit je ${summe(Object.values(KLEIN.partien))} Partien und ${E.entscheidungen(KLEIN).length} Entscheidungen`); da(`**${FEHLER.length} Fehler**, jeder einzeln in eine Kopie des Werkzeugs eingebaut`);
  const zeile = echtLesen(path.join(__dirname, 'README.md'), 'utf8').split('\n').find(z => z.startsWith('| `eigene-freiheiten-messung.js` |')); pruefe(!!zeile && zeile.includes(`baut ${FEHLER.length} Fehler einzeln in eine Kopie des Werkzeugs ein`), 'Zeile in tests/README.md');
}]};

/* ── Gegenproben: Findet jede Prüfung die Fehler, die sie finden soll? ──── */
const PRUEFUNGEN = {...PLAN, ...FRAGEN, ...REGELN, ...DATEI, ...PROGRAMM, ...WEG}, MIT_ENGINE = new Set([...Object.keys(PROGRAMM).filter(k => k !== 'partien'), 'prozess', 'kette', 'selbstspiel']);
/* Kopie des Werkzeugs, höchstens mit einem Fehler. Alles andere ist verlinkt: Messlatte, Zugpaar-Diagnose und gemeinsame Bausteine sind dieselben wie im Original. */
for (const d of ['bewertung-messlatte', 'zugpaare', 'endspiel']) fs.symlinkSync(path.join(AUSWERTUNG, d), path.join(tmp, d));
const verfaelsche = (inhalt, aenderungen) => aenderungen.reduce((s, [alt, neu]) => { const n = s.split(alt).length - 1; if (n !== 1) throw new Error(`Stelle ${n}-mal statt genau einmal: ${alt.slice(0, 80)}`); return s.replace(alt, () => neu); }, inhalt);
function kopie(datei = null, aenderungen = []) { const dir = neuerOrdner('kopie'); for (const f of Object.values(MODULE)) fs.writeFileSync(path.join(dir, f), verfaelsche(echtLesen(path.join(ORDNER, f), 'utf8'), f === datei ? aenderungen : [])); return lade(dir); }
/* Meldung, mit der eine Prüfung rot wird, oder null. Was ein kaputtes Werkzeug an der Engine liegen lässt, stört den nächsten Fall nicht. */
function roteMeldung(k, ...werkzeug) { if (MIT_ENGINE.has(k)) engine(); const z = Math.random, w = globalThis._mctsWurzelKinder; try { const e = wirft(() => PRUEFUNGEN[k][1](...werkzeug)); return e && String(e.message); } finally { Math.random = z; if (w) globalThis._mctsWurzelKinder = w; } }
/* gnugo-duell.js lädt index.html, gtp-ki.js und auswertung neben sich. Es läuft in eigenen Prozessen, seine Prüfungen stehen deshalb in KINDER. */
function duellKopie(aenderungen = []) { const dir = neuerOrdner('duell'); for (const f of ['index.html', 'gtp-ki.js', 'auswertung']) fs.symlinkSync(path.join(WURZEL, f), path.join(dir, f)); fs.writeFileSync(path.join(dir, DUELL), verfaelsche(echtLesen(path.join(WURZEL, DUELL), 'utf8'), aenderungen)); return path.join(dir, DUELL); }
async function gefunden([, datei, aenderungen, k, muster]) {
  const meldung = datei === DUELL ? await KINDER[k][1](ECHT, duellKopie(aenderungen)).then(() => null, e => String(e.message)) : datei === YML ? roteMeldung('workflow', ECHT, verfaelsche(yml(YML), aenderungen)) : roteMeldung(k, kopie(datei, aenderungen));
  pruefe(meldung !== null, `bleibt grün: „${(PRUEFUNGEN[k] || KINDER[k])[0]}“`); pruefe(muster.test(meldung), `rot aus dem falschen Grund: ${meldung.slice(0, 600)}`);
}

/* ── Ablauf ─────────────────────────────────────────────────────────────── */
/* [Name, Schlüssel, Prüfung] */
const FAELLE = [...Object.entries({...PRUEFUNGEN, ...KINDER, ...TEXT}).map(([k, [titel, f]]) => [titel, k, () => f(ECHT)]), ...Object.entries(PRUEFUNGEN).filter(([k]) => k !== 'workflow').map(([k, [titel, f]]) => [`Kontrolle an einer Kopie ohne Fehler: ${titel}`, k, () => f(kopie())]), ...[...new Set(FEHLER.filter(f => f[1] === DUELL).map(f => f[3]))].map(k => [`Kontrolle an einer Kopie ohne Fehler: ${KINDER[k][0]}`, k, () => KINDER[k][1](ECHT, duellKopie())]), ...FEHLER.map(f => [`Fehler gefunden: ${f[0]}`, f[3], () => gefunden(f)])];
const ende = ok => { fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1); }, [schalter, anteil = '0/1'] = process.argv.slice(2);
if (schalter === '--anteil') {
  /* Ein Prozess mit jedem n-ten Fall. Er meldet jedes Ergebnis einzeln, was ausbleibt, zählt im Hauptprozess als Fehlschlag. */
  const [i, n] = anteil.split('/').map(Number), melde = x => { if (process.send) process.send(x); };
  FAELLE.forEach(([titel, k, f], nr) => { if (nr % n === i) test(titel, async () => { try { const r = MIT_ENGINE.has(k) && !engineDa() ? OHNE : await f(); melde({nr, skip: (r && r.skip) || null}); return r; } catch (e) { melde({nr, fehler: String((e && e.message) || e)}); throw e; } }); });
  laufeTests(`Eigene Freiheiten: Messung, Anteil ${anteil}`).then(ende);
} else {
  const n = Math.max(1, os.cpus().length), offen = FAELLE.map(() => { let fertig_; const p = new Promise(ok => { fertig_ = ok; }); return {p, fertig: fertig_}; });
  for (let i = 0; i < n; i++) {
    const k = CP.fork(__filename, ['--anteil', `${i}/${n}`], {silent: true, env: {...process.env, TESTS_ABSCHLUSS: '', TESTS_UEBERSPRUNGEN: ''}}); let aus = ''; for (const s of [k.stdout, k.stderr]) s.on('data', d => { aus = (aus + d).slice(-2000); });
    k.on('message', x => offen[x.nr].fertig(x)); k.on('close', code => { offen.forEach((x, nr) => { if (nr % n === i) x.fertig({fehler: `Prozess ${i} endete mit Exit ${code}, ohne diesen Fall zu melden: ${aus.slice(-600)}`}); }); });
  }
  FAELLE.forEach(([titel], nr) => test(titel, async () => { const r = await offen[nr].p; if (r.skip) return {skip: r.skip}; pruefe(!r.fehler, r.fehler); }));
  laufeTests('Eigene Freiheiten: Messung').then(ende);
}
