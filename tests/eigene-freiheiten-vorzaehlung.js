// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Vorzählung zu den eigenen Freiheiten (auswertung/eigene-freiheiten, docs/eigene-freiheiten-vorabfestlegung.md §8 und Nachtrag 1).

   Kein Lauf am Archiv. Partien, Rollouts und Urteile sind erfunden (tests/zugpaare-attrappe.js), von den echten Rohdaten wird nur die Prüfsumme gebildet. Der letzte
   Test liest die Ergebnisdateien von Lauf 1 und vergleicht sie mit Nachtrag 2.

   Jede Prüfung ist eine Funktion des Werkzeugs W. Sie muss am echten Werkzeug grün sein und an einer Kopie mit genau einem eingebauten Fehler rot, und zwar mit der
   genannten Meldung (Gegenproben, unten). Eine Kopie ohne Fehler muss alle Prüfungen bestehen, sonst bewiese das Rot nichts.

   Aufruf:  node tests/eigene-freiheiten-vorzaehlung.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, pruefeNah, laufeTests} = require('./rahmen');
const A = require('./zugpaare-attrappe.js'), {M, zufall} = A, {katagoAntwort} = require('./bewertung-messlatte-attrappe.js');
const L = require('../auswertung/bewertung-messlatte/lauf.js'), S = require('../auswertung/bewertung-messlatte/statistik.js'), P = require('../auswertung/zugpaare/plan.js'), T = require('../auswertung/zugpaare/statistik.js'), DIAGNOSE = require('../auswertung/zugpaare/bericht.js');

const WURZEL = path.join(__dirname, '..'), AUSWERTUNG = path.join(WURZEL, 'auswertung'), ORDNER = path.join(AUSWERTUNG, 'eigene-freiheiten'), MODULE = {Z: 'zugarten.js', R: 'bewerter.js', V: 'vorzaehlung.js'};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eigene-freiheiten-')), lade = dir => Object.fromEntries(Object.entries(MODULE).map(([k, f]) => [k, require(path.join(dir, f))])), ECHT = lade(ORDNER);
const text = x => JSON.stringify(x), pruefeListe = (ist, soll, was) => pruefeGleich(text(ist), text(soll), was), summe = l => l.reduce((a, b) => a + b, 0), mittel = l => summe(l) / l.length;
const einmal = f => { const da = new Map(); return k => { if (!da.has(k)) da.set(k, f(k)); return da.get(k); }; };
/* Setzt o[k] nur für die Dauer von f */
const mit = (o, k, wert, f) => { const alt = o[k]; if (wert === undefined) delete o[k]; else o[k] = wert; try { return f(); } finally { if (alt === undefined) delete o[k]; else o[k] = alt; } };
const stumm = f => { const zeilen = []; return [mit(console, 'log', x => zeilen.push(x), () => mit(console, 'error', () => {}, f)), zeilen]; };
/* Das echte Archiv ist in dieser Testdatei gesperrt, auch für ein kaputtes Werkzeug: Ein Lesezugriff auf docs/daten wird notiert und bricht ab. Daran vorbei liest nur
   echtLesen, und zwar für die beiden Prüfsummen in Regel 1 und für die Ergebnisdateien im letzten Test. */
const ARCHIV = path.join(WURZEL, 'docs', 'daten') + path.sep, zugriffe = [], echtLesen = fs.readFileSync;
fs.readFileSync = (datei, ...rest) => { const p = path.resolve(String(datei)); if (p.startsWith(ARCHIV)) { zugriffe.push(path.relative(WURZEL, p)); throw new Error('Archivzugriff im Test'); } return echtLesen(datei, ...rest); };
/* Führt f so aus, als liefe es in der genannten Umgebung. Gesperrt sind alle, bis auf den eigenen Workflow. */
const umgebung = (actions, erlaubt, f) => mit(process.env, 'GITHUB_ACTIONS', actions, () => mit(process.env, 'VORZAEHLUNG_AM_ARCHIV', erlaubt, f)), WORKFLOW = ['true', 'ja'];
const GESPERRT = [['lokal', undefined, undefined], ['lokal mit Erlaubnis', undefined, 'ja'], ['in einem anderen Workflow', 'true', undefined], ['ohne ausdrückliches Ja', 'true', 'nein']];
/* Grenzen aus Nachtrag 1. Die Prüfungen gehen je einmal knapp darüber und knapp darunter, der Doc-Test vergleicht sie mit dem Wortlaut. */
const GRENZE = {ueberNull: 1e-12, teile: 1e-9, bekannt: 1e-12, niveau: 1e-9};
/* Zahlen auf 10⁻¹² gleich, alles andere genau, und auf beiden Seiten dieselben Felder */
function gleicht(ist, soll, wo) {
  if (typeof soll === 'number' && typeof ist === 'number') return pruefeNah(ist, soll, 1e-12, wo);
  if (soll === null || typeof soll !== 'object' || ist === null || typeof ist !== 'object') return pruefeGleich(ist, soll, wo);
  pruefeListe(Object.keys(ist).sort(), Object.keys(soll).sort(), `Felder von ${wo}`);
  for (const k of Object.keys(soll)) gleicht(ist[k], soll[k], `${wo}.${k}`);
}

/* ── Künstliche Daten ───────────────────────────────────────────────────── */
const ZEITEN = [80, 120, 160, 200], ZIEHUNGEN = 400, zeit = s => M.ZEIT_ZUG[s.zeit], seite = s => s.amZug === 1 ? 1 : -1;
/* 100 Entscheidungen aus zufälligen Partien, 25 je Zeitpunkt. Bei dieser Saat hat eine bei Zeitpunkt 200 kein Paar. */
const basis = einmal(() => {
  const m = M.baue(A.quellen({nSelbst: 100, nBloecke: 30, saat: 22}), {...A.KLEIN, paarSelbst: 44, lagenSelbst: 26}), r = A.rohsatz(m), gespeichert = new Map(r.pruefung2.zeilen.filter(z => z.art === 'B').map(z => [z.id, z]));
  const kg = s => { const z = gespeichert.get(s.id); return z.kandidaten.map(k => seite(s) * z.katago[k.feld].antwort.scoreLead); }, spaetMitPaar = m.entscheidungen.filter(s => zeit(s) === 200 && Math.max(...kg(s)) - Math.min(...kg(s)) >= 2);
  return {m, r, kg, spaetMitPaar, nachId: new Map(m.entscheidungen.map(s => [s.id, s]))};
});
/* Vier Fälle mit denselben Partien, Rollouts und Urteilen, verschieden ist nur der eigene Freiheitsteil. Benson gleicht aus, der Wert eines Rollouts bleibt. rang
   ist 0 beim nach KataGo schlechtesten Kandidaten. „ordnet“: Ohne den Teil steht die Reihenfolge wie bei KataGo, „dreht“: genau umgekehrt. „konstant“ ist 180 bis auf
   einen Rest unter 10⁻¹¹, der keine Reihenfolge ändert: Ganz ohne Unterschied ließe die Diagnose den Zeitpunkt als zu dünn besetzt weg. */
const ordnet = (x, rang) => x - 5 * rang, dreht = (x, rang) => x + 5 * rang, konstant = (x, rang) => 180 + rang * 2 ** -40;
const FAELLE = {
  zufall: null,
  gleich: () => konstant,
  kennt: s => zeit(s) === 200 ? ordnet : konstant,
  gemischt: s => basis().spaetMitPaar.slice(0, 15).includes(s) ? ordnet : dreht
};
/* Das veröffentlichte Ergebnis zu jedem Fall rechnet das Werkzeug der Zugpaar-Diagnose */
const fall = einmal(name => {
  const {m, r, kg, spaetMitPaar, nachId} = basis(), waehle = FAELLE[name], zeilen = !waehle ? r.lauf.zeilen : r.lauf.zeilen.map(z => {
    if (z.art !== 'B') return z;
    const s = nachId.get(z.id), f = waehle(s), w = kg(s);
    return {...z, kandidaten: z.kandidaten.map((k, i) => { const rang = w.filter(x => x < w[i]).length, teile = k.teile.map(l => [...l]); for (let j = 0; j < 64; j++) { const neu = f(k.heute[j], rang); teile[5][j] += teile[2][j] - neu; teile[2][j] = neu; } return {...k, teile}; })};
  });
  const ergebnis = DIAGNOSE.auswerten(m, A.RECHNER, r.pruefung2, {...r.lauf, zeilen}, {commit: A.COMMIT, werkzeug: A.WERKZEUG, konfig: {...A.LAUF, ziehungen: ZIEHUNGEN}, soll: {}, mitPaar: r.mitPaar});
  if (!ergebnis.gueltig || spaetMitPaar.length !== 24) throw new Error(`Vorbedingung, Fall ${name}: ${ergebnis.gruende.slice(0, 3).join(' | ')}`);
  const soll = Object.fromEntries(ZEITEN.map(t => { const l = m.entscheidungen.filter(s => zeit(s) === t); return [t, [l.length, l.filter(s => Math.max(...kg(s)) - Math.min(...kg(s)) >= 2).length]]; }));
  return {m, pruefung2: r.pruefung2, lauf1: {zeilen, ergebnis}, o: {commit: A.COMMIT, lauf: '7', ziehungen: ZIEHUNGEN, soll, sollPlan: {}}};
});
const rechne = (W, d) => W.V.auswerten(d.m, d.pruefung2, d.lauf1, d.o);
function gueltig(W, name) { const a = rechne(W, fall(name)); pruefe(a.gueltig, `Fall ${name} ist ungültig: ${a.gruende.slice(0, 3).join(' | ')}`); return a; }

/* ── Zweite Rechnung ────────────────────────────────────────────────────── */
/* Verschiedene Ketten einer Farbe neben einem Feld: Jede bekommt ihr kleinstes Feld als Namen */
const neben = i => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [i % 19 + dx, Math.floor(i / 19) + dy]).filter(([x, y]) => x >= 0 && x < 19 && y >= 0 && y < 19).map(([x, y]) => 19 * y + x);
const kette = (brett, i) => { const da = new Set([i]); for (const f of da) for (const n of neben(f)) if (brett[n] === brett[i]) da.add(n); return Math.min(...da); };
const kettenNeben = (brett, feld, farbe) => new Set(neben(feld).filter(n => brett[n] === farbe).map(n => kette(brett, n))).size;
const folgeZweitens = d200 => d200 > GRENZE.ueberNull ? 'bleibt' : 'nicht';
/* Das ganze Ergebnis noch einmal aus den Rohdaten, so schlicht wie möglich und ohne ein Modul der Vorzählung */
const zweite = einmal(name => {
  const {m, pruefung2, lauf1} = fall(name), {kg, nachId} = basis(), gruppen = P.plane(m, pruefung2.zeilen, P.KONFIG, {}).gruppen, Z = T.ziehe(gruppen, ZIEHUNGEN);
  const liste = lauf1.zeilen.filter(z => z.art === 'B').map(z => {
    const s = nachId.get(z.id), {brett} = M.hole(m, s), w = kg(s), c = mittel(z.kandidaten.flatMap(k => k.teile[2])), paare = [];
    w.forEach((a, i) => w.forEach((b, j) => { if (a - b >= 2) paare.push([i, j]); }));
    const je = f => { const q = z.kandidaten.map(k => mittel(k.teile[2].map((l, i) => Math.tanh(f(k.heute[i], l) / 200)))); return {niveau: mittel(q), quote: paare.length ? mittel(paare.map(([i, j]) => q[i] > q[j] ? 1 : q[i] === q[j] ? 0.5 : 0)) : null}; };
    return {id: z.id, t: zeit(s), gruppe: s.gruppe, felder: z.kandidaten.map(k => k.feld), ketten: z.kandidaten.map(k => kettenNeben(brett, k.feld, s.amZug)), paare, heute: je(x => x), ersetzt: je((x, l) => x - l + c), verschoben: je(x => x - c), weggelassen: je((x, l) => x - l)};
  });
  const zeile = (titel, l) => {
    const d = (a, b) => { const f = l.map(e => e[a].quote - (b ? e[b].quote : 0)), ziehung = Array.from({length: ZIEHUNGEN}, (_, z) => { let o = 0, u = 0; l.forEach((e, i) => { const g = Z.zahl[z * Z.breite + Z.spalte.get(e.gruppe)]; o += g * f[i]; u += g; }); return o / u; }).sort((x, y) => x - y); return {n: l.length, wert: mittel(f), ci: [S.quantil(ziehung, 0.025), S.quantil(ziehung, 0.975)], ungueltig: 0}; };
    const D = l.map(e => e.ersetzt.quote - e.heute.quote), bewerter = ['heute', 'ersetzt', 'verschoben', 'weggelassen'];
    return {name: titel, n: l.length, heute: d('heute'), ersetzt: d('ersetzt', 'heute'), verschoben: d('verschoben', 'heute'), weggelassen: d('weggelassen', 'heute'), rest: d('weggelassen', 'verschoben'),
            niveau: Object.fromEntries(bewerter.map(b => [b, mittel(l.map(e => e[b].niveau))])), streuung: Math.sqrt((summe(D.map(x => x * x)) - summe(D) ** 2 / D.length) / (D.length - 1))};
  };
  const da = liste.filter(e => e.paare.length), reihen = [zeile('gesamt', da), ...ZEITEN.map(t => zeile(`Zeitpunkt ${t}`, da.filter(e => e.t === t)))];
  /* Zugarten: 2 verbindend, 1 angeschlossen, 0 lose */
  const spaet = liste.filter(e => e.t === 200), art = k => Math.min(k, 2), stufen = spaet.map(e => ({k: e.ketten.map(art), p: e.paare.map(([i, j]) => [art(e.ketten[i]), art(e.ketten[j])].sort().join(''))}));
  const zahl = a => summe(stufen.map(e => e.k.filter(x => x === a).length)), paare = (...a) => summe(stufen.map(e => e.p.filter(x => a.includes(x)).length)), entscheidungen = f => stufen.filter(e => f(k => e.p.includes(k))).length;
  const v = hat => hat('12') || hat('02'), r = hat => hat('01') || g(hat), g = hat => hat('00') || hat('11') || hat('22'), zugartenMit = {Paar: entscheidungen(h => v(h) || r(h)), V: entscheidungen(v), R: entscheidungen(r), 'V und R': entscheidungen(h => v(h) && r(h)), K_verb: entscheidungen(h => h('12') && g(h)), K_lose: entscheidungen(h => h('01') && g(h))};
  const erwartet = k => 1200 * zugartenMit[k] / 25, d200 = reihen[4].ersetzt.wert, varianz = reihen.slice(1).map((x, i) => x.streuung ** 2 / ([400, 400, 400, 1200][i] * x.n / 25));
  return {commit: A.COMMIT, stand: M.STAND, lauf: '7', node: process.version, gueltig: true, gruende: [], umfang: {ziehungen: ZIEHUNGEN, gruppen: gruppen.length},
    zugarten: {entscheidungen: 25, kandidaten: {verbindend: zahl(2), angeschlossen: zahl(1), lose: zahl(0)}, paare: {'verbindend gegen angeschlossen': paare('12'), 'verbindend gegen lose': paare('02'), 'angeschlossen gegen lose': paare('01'), 'gleiche Art': paare('00', '11', '22')},
      mit: zugartenMit, erwartet: {'V und R': erwartet('V und R'), K_verb: erwartet('K_verb'), K_lose: erwartet('K_lose')}, folge: erwartet('V und R') >= 400 ? 'bleibt' : erwartet('V und R') >= 100 ? 'neu' : 'beschreibend'},
    c3: {reihen, folge: folgeZweitens(d200)}, genauigkeit: {frage1: 1.959964 * Math.sqrt(varianz[3]), frage2: 2.241403 * Math.sqrt(varianz[3] + (varianz[0] + varianz[1] + varianz[2]) / 9), sicherheit: 1.959964 * Math.sqrt(summe(varianz) / 16)},
    ketten: spaet.map(e => ({id: e.id, kandidaten: Object.fromEntries(e.felder.map((f, i) => [M.zuGtp(f), e.ketten[i]]))}))};
});

/* ── Prüfungen ──────────────────────────────────────────────────────────── */
/* Bild um ein leeres Feld +: X eigene, O gegnerische Steine; x und y sagen, wo + auf dem Brett liegt */
function stellung(bild, x = 9, y = 9) {
  const brett = new Uint8Array(361), zeilen = bild.split('/'), oben = zeilen.findIndex(z => z.includes('+')), links = zeilen[oben].indexOf('+');
  zeilen.forEach((z, j) => [...z].forEach((c, i) => { const a = x + i - links, b = y + j - oben; if ('XO'.includes(c)) { if (a < 0 || a > 18 || b < 0 || b > 18) throw new Error(`Bild ragt hinaus: ${bild}`); brett[19 * b + a] = c === 'X' ? 1 : 2; } }));
  return {brett, feld: 19 * y + x};
}
const EINS = {ketten: ['Angrenzende eigene Ketten: gebaute Stellungen und Zufallsbretter, beide Zählungen', W => {
  const beide = (brett, feld, farbe) => [W.Z.angrenzendeKetten(brett, feld, farbe), W.Z.angrenzendeKettenZweitens(brett, feld, farbe)], tausche = brett => brett.map(c => c && 3 - c), kippe = brett => brett.map((_, i) => brett[19 * (i % 19) + Math.floor(i / 19)]);
  for (const [was, bild, soll, x, y] of [['leer', '+', 0], ['ein Stein', 'X+', 1], ['zwei getrennte Steine', 'X+X', 2], ['vier einzelne Steine', '.X./X+X/.X.', 4], ['nur diagonal', 'X.X/.+./X.X', 0], ['eine Kette von drei Seiten', '.XX/.+X/.XX', 1], ['verbunden über die Ecke', 'XX/X+', 1], ['zwei Seiten, Ecke leer', '.X/X+', 2],
    ['nur Gegner', '.O./O+O/.O.', 0], ['Gegner dazwischen', 'OX/X+', 2], ['außen herum verbunden', 'XXX/X.X/X.X/X+X', 1], ['Ring mit Lücke', 'XXX/X.X/O.X/X+X', 2], ['Ecke', '+X/X.', 2, 0, 0], ['rechter Rand', 'X+', 1, 18, 5]]) {
    const {brett, feld} = stellung(bild, x, y); for (const [b, f, farbe] of [[brett, feld, 1], [tausche(brett), feld, 2], [kippe(brett), 19 * (feld % 19) + Math.floor(feld / 19), 1]]) pruefeListe(beide(b, f, farbe), [soll, soll], `${was}, eigene Farbe ${farbe}`);
  }
  /* Rechter und linker Rand sind im Feld der Zahlen benachbart, auf dem Brett nicht */
  const rand = new Uint8Array(361); rand[19 * 6] = rand[19 * 4 + 18] = 1; pruefeListe([...beide(rand, 19 * 5 + 18, 1), ...beide(rand, 19 * 5, 1)], [1, 1, 1, 1], 'über den Rand zählt nicht'); rand.fill(0); for (let x = 0; x < 18; x++) rand[19 * 6 + x] = 1; rand[19 * 5 + 18] = 1; pruefeListe(beide(rand, 19 * 5 + 17, 1), [2, 2], 'über den Rand verbindet nicht');
  const R = zufall(4), gesehen = new Set();
  for (let n = 0; n < 40; n++) { const dicht = 1 + n % 5, brett = Uint8Array.from({length: 361}, () => R.ganz(6) < dicht ? 1 + R.ganz(2) : 0); for (let f = 0; f < 361; f++) if (!brett[f]) for (const farbe of [1, 2]) { const soll = kettenNeben(brett, f, farbe), ist = beide(brett, f, farbe); gesehen.add(soll); if (ist[0] !== soll || ist[1] !== soll) pruefeListe(ist, [soll, soll], `Zufallsbrett ${n}, ${M.zuGtp(f)}`); } }
  pruefeListe([...gesehen].sort(), [0, 1, 2, 3, 4], 'Zufallsbretter mit jeder Anzahl');
}],
arten: ['Zugarten und Paararten: ab zwei Ketten verbindend, V ist genau ein verbindender Zug', W => {
  pruefeListe([0, 1, 2, 3, 4].map(W.Z.zugart), ['lose', 'angeschlossen', 'verbindend', 'verbindend', 'verbindend'], 'Art nach Zahl der Ketten');
  const [v, a, l] = ['verbindend', 'angeschlossen', 'lose']; for (const [x, y, art, inV] of [[v, a, 'verbindend gegen angeschlossen', true], [v, l, 'verbindend gegen lose', true], [a, l, 'angeschlossen gegen lose', false], [v, v, 'gleiche Art', false], [a, a, 'gleiche Art', false], [l, l, 'gleiche Art', false]]) for (const p of [[x, y], [y, x]]) { const ist = W.Z.paarart(...p); pruefeListe([ist, W.Z.istV(ist)], [art, inV], `Paar ${p.join(' und ')}`); }
}],
zaehlen: ['Häufigkeiten: neun Entscheidungen mit bekannter Antwort', W => {
  const [v, a, l] = ['verbindend', 'angeschlossen', 'lose'], e = (arten, ...paare) => ({arten, paare});
  gleicht(W.Z.zaehle([e([v, a, l, l], [0, 1], [2, 3]), e([v, v], [0, 1]), e([v, l], [0, 1]), e([a, l, l], [0, 1], [0, 2], [1, 2]), e([l, a]), e([v, a, l], [0, 1], [1, 2]), e([a, l], [0, 1]), e([v, l, l], [0, 1], [1, 2]), e([v, v, l], [0, 1], [1, 2])]),
    {entscheidungen: 9, kandidaten: {verbindend: 8, angeschlossen: 5, lose: 11}, paare: {'verbindend gegen angeschlossen': 2, 'verbindend gegen lose': 3, 'angeschlossen gegen lose': 4, 'gleiche Art': 5}, mit: {Paar: 8, V: 5, R: 7, 'V und R': 4, K_verb: 1, K_lose: 1}}, 'Häufigkeiten');
}],
umfang: ['Umfang: Grenzen bei 53 und 14 von 158, gemessen an allen Entscheidungen', W => {
  for (const [n, von, soll] of [[158, 158, 'bleibt'], [53, 158, 'bleibt'], [52, 158, 'neu'], [14, 158, 'neu'], [13, 158, 'beschreibend'], [0, 158, 'beschreibend'], [1, 3, 'bleibt'], [1, 12, 'neu']]) { const u = W.V.umfang(n, von); pruefeGleich(u.folge, soll, `${n} von ${von}`); pruefeNah(u.erwartet, 1200 * n / von, 1e-9, `erwartet bei ${n} von ${von}`); }
  /* 146 von 158 mit Paar, je Kandidat die Zahl der Ketten: beide Paararten, nur gleiche Art, ohne Paar */
  const k = (...ketten) => ketten.map(x => ({ketten: x})), p = (gut, schlecht) => ({gut, schlecht}), viele = (n, x) => Array.from({length: n}, () => x), h = n => W.V.haeufigkeiten([...viele(n, {kandidaten: k(0, 3, 1), paare: [p(0, 1), p(2, 0)]}), ...viele(146 - n, {kandidaten: k(1, 1), paare: [p(1, 0)]}), ...viele(12, {kandidaten: k(2, 0), paare: []})]);
  for (const [n, soll] of [[53, 'bleibt'], [52, 'neu'], [14, 'neu'], [13, 'beschreibend']]) { const x = h(n); pruefeListe([x.folge, x.entscheidungen, x.mit.Paar, x.mit['V und R'], x.paare['verbindend gegen lose']], [soll, 158, 146, n, n], `${n} gemeinsame von 158, 146 mit Paar`); pruefeNah(x.erwartet['V und R'], 1200 * n / 158, 1e-9, `erwartete Zahl bei ${n} gemeinsamen`); }
  pruefeListe([W.V.SOLL, W.V.PARTIEN, W.V.ZIEHUNGEN], [{80: [160, 159], 120: [159, 158], 160: [159, 155], 200: [158, 146]}, 1200, 10000], 'Umfang am Archiv');
}],
bewerter: ['Bewerter: Hazeberrys Beispiel, ungleiche Freiheiten, Gleichstand trotz Rundung', W => {
  const th = x => Math.tanh(x / 200), q = (kandidaten, soll, was) => { const b = W.R.bewerte(kandidaten); pruefeListe(Object.keys(b.q), Object.keys(soll), `${was}: Bewerter`); for (const [n, l] of Object.entries(soll)) l.forEach((x, i) => pruefeNah(b.q[n][i], x, 1e-15, `${was}: ${n}, Kandidat ${i + 1}`)); return b; };
  /* Ein Zug mit den Endwerten 0 und 200, einer mit zweimal 90, der Teil überall 180: Er darf an der Reihenfolge nichts ändern, das bloße Abziehen dreht sie */
  const heute = [(th(0) + th(200)) / 2, th(90)], unten = [(th(-180) + th(20)) / 2, th(-90)], b = q([{x: [0, 200], L: [180, 180]}, {x: [90, 90], L: [180, 180]}], {heute, ersetzt: heute, verschoben: unten, weggelassen: unten}, 'überall gleich');
  pruefe(b.q.ersetzt.every((x, i) => x === b.q.heute[i]) && heute[0] < heute[1] && unten[0] > unten[1], 'überall gleich: „ersetzt“ gleicht „heute“ genau, „weggelassen“ dreht die Reihenfolge');
  q([{x: [100, 20], L: [30, 60]}, {x: [50, 30], L: [90, 20]}], {heute: [(th(100) + th(20)) / 2, (th(50) + th(30)) / 2], ersetzt: [(th(120) + th(10)) / 2, (th(10) + th(60)) / 2], verschoben: [(th(50) + th(-30)) / 2, (th(0) + th(-20)) / 2], weggelassen: [(th(70) + th(-40)) / 2, (th(-40) + th(10)) / 2]}, 'ungleich, c = 50');
  /* Zwei Kandidaten mit demselben x − L bleiben gleichauf, auch wenn c nicht genau darstellbar ist */
  const R = zufall(6); for (let i = 0; i < 300; i++) { const [l1, l2, l3, rest] = Array.from({length: 4}, () => 3 * R.ganz(80) + R.ganz(2) / 10), x = W.R.bewerte([{x: [rest + l1], L: [l1]}, {x: [rest + l2], L: [l2]}, {x: [5], L: [l3]}]).q; if (rest + l1 - l1 === rest + l2 - l2) pruefeGleich(x.ersetzt[0], x.ersetzt[1], 'Gleichstand trotz Rundung'); }
}],
rechnung: ['Zweite Rechnung aus den Rohdaten: in allen vier Fällen jede Zahl und jedes Feld, sonst nichts', W => { for (const name of Object.keys(FAELLE)) gleicht(gueltig(W, name), zweite(name), `Fall ${name}`); }],
bekannt: ['Bekannte Antworten: ein Teil, der überall gleich ist, ergibt D genau null; einer, der KataGos Reihenfolge verdeckt, das Größtmögliche', W => {
  const genau = (m, soll, wo) => { pruefeNah(m.wert, soll, 1e-12, wo); if (!soll) pruefe(m.ci.every(x => Math.abs(x) < 1e-12), `${wo}: Intervall ${m.ci}`); }, [gleich, kennt, gemischt] = ['gleich', 'kennt', 'gemischt'].map(n => gueltig(W, n).c3);
  for (const r of gleich.reihen) { genau(r.ersetzt, 0, `gleich, ${r.name}: D`); genau(r.rest, 0, `gleich, ${r.name}: weggelassen − verschoben`); pruefeListe([r.streuung < 1e-12, Math.abs(r.weggelassen.wert) > 1e-3], [true, true], `gleich, ${r.name}: nur das Niveau verschiebt etwas`); }
  for (const [name, c3, frueher] of [['kennt', kennt, () => 0], ['gemischt', gemischt, r => -r.heute.wert]]) for (const r of c3.reihen.slice(1)) genau(r.ersetzt, r.name === 'Zeitpunkt 200' ? (name === 'kennt' ? 1 : 15 / 24) - r.heute.wert : frueher(r), `${name}, ${r.name}: D`);
}],
folge: ['Regel zu D₂₀₀: Es zählt der Schätzwert bei Zeitpunkt 200, und null ist nicht über null', W => {
  const g = GRENZE.ueberNull, ueber = [1, 1e-8, 1e-10, 2 * g], nicht = [g / 2, 0, -g / 2, -1e-10, -1], soll = [...ueber.map(() => 'bleibt'), ...nicht.map(() => 'nicht')];
  for (const [wer, f] of [['Werkzeug', W.V.folgeC3], ['zweite Rechnung', folgeZweitens]]) pruefeListe([...ueber, ...nicht].map(f), soll, `Grenze, ${wer}`);
  for (const [name, soll, vor] of [['kennt', 'bleibt', d => d.ci[0] > 0], ['gleich', 'nicht', d => Math.abs(d.wert) < 1e-12], ['zufall', 'nicht', d => d.wert < 0 && d.ci[1] > 0], ['gemischt', 'bleibt', (d, ges) => d.wert > 0 && d.ci[0] < 0 && ges.wert < 0]]) { const {reihen, folge} = gueltig(W, name).c3; pruefe(vor(zweite(name).c3.reihen[4].ersetzt, zweite(name).c3.reihen[0].ersetzt) && reihen.length === 5, `Vorbedingung: ${name}`); pruefeGleich(folge, soll, `Fall ${name}`); }
}],
genauigkeit: ['Genauigkeit der Messung an runden Zahlen', W => {
  /* Zeitpunkt 200: 1 200 · 0,75 = 900 Entscheidungen, Varianz 0,09 / 900 = 10⁻⁴. Früher: 400 · 0,9 = 360, 0,06² / 360 = 10⁻⁵ */
  const g = W.V.genauigkeit([['Zeitpunkt 80', 0.06, 90], ['Zeitpunkt 120', 0.06, 90], ['Zeitpunkt 160', 0.06, 90], ['Zeitpunkt 200', 0.3, 75]].map(([name, streuung, n]) => ({name, streuung, n})), {80: 100, 120: 100, 160: 100, 200: 100});
  gleicht(g, {frage1: 1.959964 * 0.01, frage2: 2.241403 * Math.sqrt(1.0333333333333333e-4), sicherheit: 1.959964 * Math.sqrt(1.3e-4) / 4}, 'halbe Intervalle');
}],
text: ['Berichtstext: jede Zahl aus dem Ergebnis, die Folgen im Wortlaut der Vorabfestlegung', W => {
  const de = (x, n = 1) => Math.abs(x).toFixed(n).replace('.', ','), plus = x => (x < 0 ? '−' : '+') + de(x), hundert = (m, f) => `${f(100 * m.wert)} [${f(100 * m.ci[0])}; ${f(100 * m.ci[1])}]`, reihe = (...z) => `| ${z.join(' | ')} |`, tausend = n => n < 1000 ? String(n) : `${Math.floor(n / 1000)} ${String(n % 1000).padStart(3, '0')}`;
  const UMFANG = {bleibt: 'Der Umfang bleibt bei 1 200.', neu: 'Hazeberry entscheidet neu: mehr Partien, oder Frage 3 nur beschreibend.', beschreibend: 'Frage 3 ist so nicht zu beantworten und wird nur beschreibend geführt. Ob sich die Messung dann noch lohnt, entscheidet Hazeberry.'};
  const ANLASS = {bleibt: 'Der Schätzwert liegt über null, der Anlass für die Messung bleibt.', nicht: 'Der Schätzwert liegt nicht über null. Es wird nicht gemessen, es sei denn, Hazeberry entscheidet anders.'};
  for (const [name, folge] of [['zufall', 'bleibt'], ['kennt', 'neu'], ['gemischt', 'beschreibend']]) {
    const a = structuredClone(zweite(name)); a.zugarten.folge = folge;
    const zeilen = W.V.bericht(a).split('\n'), h = a.zugarten, r = a.c3.reihen, v = h.mit['V und R'], da = (z, was) => pruefe(zeilen.includes(z), `Fall ${name}, ${was} fehlt: ${z}`), block = (kopf, ...l) => { const i = zeilen.indexOf(kopf); pruefe(i > 0, `Fall ${name}, Tabelle fehlt: ${kopf}`); pruefeListe(zeilen.slice(i + 2, i + 3 + l.length), [...l, ''], `Fall ${name}, Tabelle ${kopf.slice(0, 40)}`); };
    da('- **Gültig**', 'Kopf'); da(`- Commit \`${A.COMMIT}\`, gespeicherte Werte vom Stand \`${M.STAND}\``, 'Kopf'); da(`25 Entscheidungen, davon 24 mit mindestens einem Paar. Wie oft der verbindende Zug nach KataGo der bessere ist, wurde absichtlich nicht gezählt.`, 'Satz zu Teil 1');
    da(`**Keine Bestätigung:** Dieselben Daten haben die Frage aufgeworfen. Differenzen in Prozentpunkten, mit 95-%-Intervall aus 400 Ziehungen über ${a.umfang.gruppen} Gruppen.`, 'Satz zu Teil 2'); da(`- **Umfang (§8), falls gemessen wird:** ${v} von 25 Entscheidungen bei Zeitpunkt 200 enthalten beide Paararten. Bei 1 200 Partien sind rund ${tausend(Math.round(48 * v))} zu erwarten. ${UMFANG[folge]}`, 'Folge für den Umfang');
    da(`- **Anlass (Nachtrag 1):** D₂₀₀ mit „ersetzt“ ist ${hundert(r[4].ersetzt, plus)} Prozentpunkte. ${ANLASS[a.c3.folge]}`, 'Folge für den Anlass');
    const anteil = o => Object.entries(o).map(([k, n]) => reihe(k, tausend(n), `${de(100 * n / summe(Object.values(o)))} %`)), mitPaar = (titel, k, x = '–') => reihe(titel, h.mit[k], `${de(4 * h.mit[k])} %`, x), erw = k => tausend(Math.round(48 * h.mit[k]));
    block('| Art des Zugs | Kandidaten | Anteil |', ...anteil(h.kandidaten)); block('| Art des Paars | Paare | Anteil |', ...anteil(h.paare));
    block('| Entscheidungen mit mindestens einem Paar | Zahl | Anteil an 25 | erwartet bei 1 200 Partien |', mitPaar('aus V: genau ein Zug verbindet', 'V'), mitPaar('aus R: alle anderen', 'R'), mitPaar('**aus V und aus R, für Frage 3**', 'V und R', erw('V und R')), mitPaar('verbindend gegen angeschlossen und gleiche Art, für K_verb', 'K_verb', erw('K_verb')), mitPaar('angeschlossen gegen lose und gleiche Art, für K_lose', 'K_lose', erw('K_lose')));
    block('|  | Entscheidungen | heute, in % | **D: ersetzt − heute** | verschoben − heute | weggelassen − heute, wie in §1 | weggelassen − verschoben |', ...r.map(x => reihe(x.name, x.n, hundert(x.heute, de), `**${hundert(x.ersetzt, plus)}**`, hundert(x.verschoben, plus), hundert(x.weggelassen, plus), hundert(x.rest, plus))));
    block('|  | heute | ersetzt | verschoben | weggelassen |', ...r.map(x => reihe(x.name, ...['heute', 'ersetzt', 'verschoben', 'weggelassen'].map(b => (x.niveau[b] < 0 ? '−' : '+') + de(x.niveau[b], 2)))));
    block('|  | gesamt | Zeitpunkt 80 | Zeitpunkt 120 | Zeitpunkt 160 | Zeitpunkt 200 |', reihe('Streuung von D je Entscheidung, Prozentpunkte', ...r.map(x => de(100 * x.streuung)))); block('| halbes Intervall, Prozentpunkte | in §7 angenommen | mit dieser Streuung |', reihe('Frage 1', '1,1', de(100 * a.genauigkeit.frage1)), reihe('Frage 2, 97,5 %', '2,0', de(100 * a.genauigkeit.frage2)), reihe('Sicherheitskriterium', '1,0', de(100 * a.genauigkeit.sicherheit)));
    pruefeGleich(zeilen.filter(z => /^\| -/.test(z)).length, 7, 'Zahl der Tabellen'); const unlesbar = /.{0,40}(NaN|undefined|null|Infinity|\[object).{0,20}/.exec(zeilen.join('\n').replaceAll('über null', '')); pruefe(!unlesbar, `unlesbar: ${unlesbar && unlesbar[0]}`);
  }
  const lang = W.V.bericht({commit: A.COMMIT, stand: M.STAND, gueltig: false, gruende: Array.from({length: 100}, (_, i) => `Grund ${i + 1}`)}).split('\n').filter(z => /^- /.test(z)); pruefeListe([lang.length, lang[3], lang[32], lang[33]], [34, '- Grund 1', '- Grund 30', '- und 70 weitere'], 'höchstens 30 Gründe');
}]};

/* Ein gültiger Satz, dessen Datensätze zu einer Entscheidung (alt aus Prüfung 2, neu aus Lauf 1) sich verändern lassen */
function satz(t = 80) {
  const d = fall('zufall'), s = d.m.entscheidungen.find(x => zeit(x) === t && x.amZug === 2), kopie = l => l.map(z => z.art === 'B' && z.id === s.id ? structuredClone(z) : z), pruefung2 = {zeilen: kopie(d.pruefung2.zeilen)}, zeilen = kopie(d.lauf1.zeilen), finde = l => l.find(z => z.art === 'B' && z.id === s.id);
  return {s, st: M.hole(d.m, s), m: {...d.m}, pruefung2, lauf1: {zeilen, ergebnis: d.lauf1.ergebnis}, o: structuredClone(d.o), alt: finde(pruefung2.zeilen), neu: finde(zeilen)};
}
/* faelle: [Name, verändere(d), Muster aller Gründe, Zeitpunkt]. Jede Verletzung für sich macht den Lauf ungültig, mit Grund und ohne eine einzige Zahl. */
function verletzt(W, faelle) {
  for (const [name, veraendere, muster, t] of faelle) {
    const d = satz(t); veraendere(d); const a = rechne(W, d);
    pruefe(!a.gueltig, `${name}: trotzdem gültig`); pruefe(a.gruende.length > 0 && a.gruende.every(g => muster.test(g)), `${name}: anderer Grund: ${a.gruende.slice(0, 3).join(' | ')}`);
    pruefeListe(Object.keys(a), ['commit', 'stand', 'lauf', 'node', 'gueltig', 'gruende'], `${name}: keine Ergebniszahl`); const b = W.V.bericht(a); pruefe(b.includes('- **KEIN URTEIL**') && b.includes(`- ${a.gruende[0]}`) && !/\*\*Gültig|##|\| /.test(b), `${name}: Bericht`);
  }
}
/* Das Gegenstück: Knapp unter der Grenze bleibt der Lauf gültig */
function erlaubt(W, name, veraendere) { const d = satz(); veraendere(d); const a = rechne(W, d); pruefe(a.gueltig, `${name}: ungültig: ${a.gruende.slice(0, 2).join(' | ')}`); }
const weg = (l, z) => l.splice(l.indexOf(z), 1), k0 = d => d.neu.kandidaten[0], feld0 = d => k0(d).feld;
/* Setzt den ersten Kandidaten auf ein besetztes Feld, mit passendem Urteil: Nur die Prüfung des Felds kann das merken */
function besetze(d) {
  const feld = d.st.brett.findIndex(c => c), frage = L.frageKandidat(d.s.id, d.st, feld); d.alt.katago[feld] = {frage, antwort: katagoAntwort(frage)};
  for (const z of [d.alt, d.neu]) z.kandidaten[0].feld = feld;
}
/* Führt f so aus, als liefe es im eigenen Workflow, alle drei Quellen sind durch künstliche ersetzt. Das echte Archiv bleibt oben gesperrt.
   inhalt: {rohdaten, ergebnis} zu Lauf 1, ihre Prüfsummen gelten für die Dauer von f. f bekommt schreibe(name, bytes) zum Verändern. */
function mitErsatz(W, inhalt, f) {
  const d = fall('zufall'), w = fs.mkdtempSync(path.join(tmp, 'wurzel-')), {DATEIEN: D} = W.V, schreibe = (k, b) => { const ziel = path.join(w, D[k][0]); fs.mkdirSync(path.dirname(ziel), {recursive: true}); fs.writeFileSync(ziel, b); };
  const ersatz = [[M, 'WURZEL', w], [M, 'liesQuellen', () => 'Partien'], [M, 'baue', q => q === 'Partien' ? d.m : null], [P, 'liesPruefung2', () => d.pruefung2]];
  for (const [k, b] of Object.entries(inhalt)) { schreibe(k, b); ersatz.push([D[k], 1, M.sha256(b)]); }
  return ersatz.reduce((g, [o, k, wert]) => () => mit(o, k, wert, g), () => umgebung(...WORKFLOW, () => f(schreibe)))();
}
const REGELN = {
regel1: ['Regel 1: Lauf 1 wird nur mit den festen Prüfsummen gelesen', W => {
  const {DATEIEN: D} = W.V, inhalt = {rohdaten: zlib.gzipSync('{"id":"a"}\n{"id":"b"}\n'), ergebnis: Buffer.from('{"x":1}\n')};
  mitErsatz(W, inhalt, schreibe => {
    pruefeListe(W.V.ausArchiv().lauf1, {zeilen: [{id: 'a'}, {id: 'b'}], ergebnis: {x: 1}}, 'richtige Prüfsummen');
    for (const [k, b] of [['rohdaten', zlib.gzipSync('{"id":"a"}\n{"id":"c"}\n')], ['ergebnis', Buffer.from('{"x":2}\n')]]) { schreibe(k, b); let e = null; try { W.V.ausArchiv(); } catch (x) { e = x; } pruefe(e && e.message.startsWith(`Regel 1: Prüfsumme ${D[k][0]}: `), `${k} verändert: ${e ? e.message : 'trotzdem gelesen'}`); schreibe(k, inhalt[k]); }
  });
  for (const [k, [datei, sha]] of Object.entries(D)) pruefeGleich(M.sha256(echtLesen(path.join(WURZEL, datei))), sha, `feste Prüfsumme, ${k}`);
}],
regel2: ['Regel 2: Plan, Entscheidungen und Entscheidungen mit Paar je Zeitpunkt', W => verletzt(W, [
  ['Material', d => { d.m.gruende = ['Regel 1: Partie 7 fehlt']; }, /^Regel 2: Partie 7 fehlt$/], ['Zahl aus der Diagnose', d => { d.o.sollPlan = {'B: Entscheidungen': 636}; }, /^Regel 2: B: Entscheidungen: 100 statt 636$/],
  ...ZEITEN.flatMap(t => [[`Entscheidungen bei ${t}`, d => { d.o.soll[t][0]++; }, new RegExp(`^Regel 2: 25 statt 26 Entscheidungen bei Zeitpunkt ${t}$`)], [`mit Paar bei ${t}`, d => { d.o.soll[t][1]--; }, new RegExp(`^Regel 2: ${t === 200 ? '24 statt 23' : '25 statt 24'} Entscheidungen mit Paar bei Zeitpunkt ${t}$`)]])])],
regel3: ['Regel 3: jede Entscheidung genau einmal, dieselbe Stellung, dieselben Kandidaten, ein passendes Urteil', W => verletzt(W, [
  ...[['Prüfung 2', 'pruefung2', 'alt'], ['Lauf 1', 'lauf1', 'neu']].flatMap(([n, l, z]) => [[`fehlt in ${n}`, d => { weg(d[l].zeilen, d[z]); }, new RegExp(`^Regel 3: \\S+ fehlt in ${n}$`)], [`doppelt in ${n}`, d => { d[l].zeilen.push(d[z]); }, new RegExp(`^Regel 3: \\S+ steht doppelt in ${n}$`)],
    [`fremd in ${n}`, d => { d[l].zeilen.push({...d[z], id: 's9-1'}); }, new RegExp(`^Regel 3: s9-1 in ${n} gehört nicht zum Plan$`)], [`andere Stellung in ${n}`, d => { d[z].stellung = 'x'; }, /^Regel 3: \S+: andere Stellung als in der Partie$/]]),
  ['andere Reihenfolge', d => { d.neu.kandidaten.reverse(); }, /^Regel 3: \S+: die Kandidaten beider Rohdaten weichen ab$/], ['ein Kandidat fehlt', d => { d.neu.kandidaten.pop(); }, /^Regel 3: \S+: die Kandidaten beider Rohdaten weichen ab$/], ['besetztes Feld', besetze, /^Regel 3: \S+ nach \S+: das Feld ist schon besetzt$/],
  ['Urteil fehlt', d => { delete d.alt.katago[feld0(d)]; }, /^Regel 3: \S+ nach \S+: Urteil fehlt$/], ['Urteil abgelehnt', d => { const u = d.alt.katago[feld0(d)]; u.antwort = {id: u.antwort.id, fehler: 'x'}; }, /^Regel 3: \S+ nach \S+: KataGo: x$/], ['Urteil zu einem anderen Zug', d => { d.alt.katago[feld0(d)] = d.alt.katago[d.neu.kandidaten[1].feld]; }, /^Regel 3: \S+ nach \S+: Urteil gehört zu einer anderen Stellung$/]])],
regel4: ['Regel 4: 64 endliche Rollouts und Teile, Werte wie in Prüfung 2, Teile ergeben den Wert', W => { verletzt(W, [
  ['Wert fehlt', d => { k0(d).heute[63] = null; }, /^Regel 4: \S+ nach \S+: Rollout-Werte fehlen oder sind nicht endlich$/], ['zu wenige Rollouts', d => { k0(d).heute.length = 63; }, /^Regel 4: \S+ nach \S+: Rollout-Werte fehlen/], ['Teil zu kurz', d => { k0(d).teile[2].pop(); }, /^Regel 4: \S+ nach \S+: Rollout-Werte fehlen/], ['Teil nicht endlich', d => { k0(d).teile[0][5] = null; }, /^Regel 4: \S+ nach \S+: Rollout-Werte fehlen/], ['nur fünf Teile', d => { k0(d).teile.pop(); }, /^Regel 4: \S+ nach \S+: Rollout-Werte fehlen/],
  ['Teil zu lang', d => { k0(d).teile[0].push(0); }, /^Regel 4: \S+ nach \S+: Rollout-Werte fehlen/], ['sieben Teile', d => { k0(d).teile.push(k0(d).teile[0].map(() => 0)); }, /^Regel 4: \S+ nach \S+: Rollout-Werte fehlen/],
  ['anderer Wert als in Prüfung 2', d => { k0(d).heute[63]++; k0(d).teile[5][63]++; }, /^Regel 4: \S+ nach \S+: der Wert eines Rollouts weicht von Prüfung 2 ab$/], ['Rollouts zweier Kandidaten vertauscht', d => { const [a, b] = d.neu.kandidaten; for (const f of ['heute', 'teile']) [a[f], b[f]] = [b[f], a[f]]; }, /^Regel 4: \S+ nach \S+: der Wert eines Rollouts weicht von Prüfung 2 ab$/], ['ein Teil verfälscht', d => { k0(d).teile[2][63] += 3; }, /^Regel 4: \S+ nach \S+: die sechs Teile ergeben nicht den Wert$/],
  ['Teile knapp daneben', d => { k0(d).teile[2][63] += 2 * GRENZE.teile; }, /^Regel 4: \S+ nach \S+: die sechs Teile ergeben nicht den Wert$/]]); erlaubt(W, 'Teile innerhalb der Grenze', d => { k0(d).teile[2][63] += GRENZE.teile / 2; }); }],
regel5: ['Regel 5: Die zweite Kettenzählung muss bei Zeitpunkt 200 überall dasselbe ergeben', W => {
  const d0 = satz(200), echt = W.Z.angrenzendeKettenZweitens, feld = d0.neu.kandidaten[7].feld; mit(W.Z, 'angrenzendeKettenZweitens', (b, f, c) => echt(b, f, c) + (f === feld && text([...b]) === text([...d0.st.brett]) ? 1 : 0), () => verletzt(W, [['eine Abweichung', () => {}, new RegExp(`^Regel 5: ${d0.s.id} nach ${M.zuGtp(feld)}: die zweite Zählung ergibt eine andere Zahl angrenzender Ketten$`)]]));
}],
regel6: ['Regel 6: Die veröffentlichten Werte zu „heute“ und „weggelassen“ kommen samt Fallzahl und Intervall wieder', W => {
  const {reihen} = gueltig(W, 'zufall').c3, e = fall('zufall').lauf1.ergebnis, stellen = [['gesamt', 'heute', x => x.gesamt.heute.C3], ['gesamt', 'weggelassen', x => x.frage3.C3[2].differenz], ...ZEITEN.flatMap((t, i) => [[`Zeitpunkt ${t}`, 'heute', x => x.aufschluesselung.paare[i].C3], [`Zeitpunkt ${t}`, 'weggelassen', x => x.aufschluesselung.teile[i].C3[2]]])];
  const g = GRENZE.bekannt, nachher = veraendere => { const x = structuredClone(e), gruende = []; veraendere(x); W.V.pruefeBekannte(reihen, x, gruende); return gruende; };
  for (const [zeile, was, finde] of stellen) {
    for (const [feld, veraendere] of [['Fallzahl', m => { m.n--; }], ['Schätzwert', m => { m.wert += 2 * g; }], ['Untergrenze', m => { m.ci[0] += 2 * g; }], ['Obergrenze', m => { m.ci[1] -= 2 * g; }], ['Intervall', m => { m.ci = null; }]]) pruefeListe(nachher(x => veraendere(finde(x))), [`Regel 6: ${zeile}: der veröffentlichte Wert zu „${was}“ kommt nicht wieder`], `${zeile}, ${was}, ${feld}`);
    pruefeListe(nachher(x => { const m = finde(x); m.wert += g / 2; m.ci[0] -= g / 2; m.ci[1] += g / 2; }), [], `${zeile}, ${was}, innerhalb der Grenze`);
  }
  verletzt(W, [['ganzer Weg', d => { d.lauf1.ergebnis = structuredClone(e); d.lauf1.ergebnis.aufschluesselung.teile[3].C3[2].ci[1] += 1e-6; }, /^Regel 6: Zeitpunkt 200: der veröffentlichte Wert zu „weggelassen“ kommt nicht wieder$/]]);
}],
regel7: ['Regel 7: „ersetzt“ lässt das Mittel vor dem tanh stehen', W => {
  const verschoben = (um, f) => mit(W.R.BEWERTER, 'ersetzt', (x, l, c) => x - l + c + um, f);
  verschoben(2 * GRENZE.niveau, () => verletzt(W, [['Niveau verschoben', () => {}, /^Regel 7: \S+: „ersetzt“ verschiebt das Mittel vor dem tanh$/]])); verschoben(GRENZE.niveau / 2, () => erlaubt(W, 'Niveau innerhalb der Grenze', () => {}));
}]
};

const WEG = {
dateien: ['Dateien: gültig mit Ketten je Kandidat, ungültig ohne eine Zahl, die Konsole nennt kein Ergebnis', W => {
  const d = fall('zufall'), ruf = (o = {}, q = {}) => { const aus = fs.mkdtempSync(path.join(tmp, 'aus-')), [code, konsole] = stumm(() => W.V.schreibe({...d.o, ...o, aus}, () => ({material: d.m, pruefung2: d.pruefung2, lauf1: d.lauf1, ...q}))), lies = f => fs.readFileSync(path.join(aus, f), 'utf8'); return {kurz: [code, konsole, fs.readdirSync(aus).sort()], lies}; };
  const gut = ruf(), {ketten, ...soll} = {...zweite('zufall'), lauf: process.env.GITHUB_RUN_ID || null}; pruefeListe(gut.kurz, [0, ['Bericht gültig'], ['bericht.md', 'ergebnis.json', 'ketten.jsonl']], 'gültig'); gleicht(JSON.parse(gut.lies('ergebnis.json')), soll, 'ergebnis.json');
  pruefeGleich(gut.lies('bericht.md'), W.V.bericht(JSON.parse(gut.lies('ergebnis.json'))), 'bericht.md'); gleicht(gut.lies('ketten.jsonl').trimEnd().split('\n').map(z => JSON.parse(z)), ketten, 'ketten.jsonl');
  for (const [name, o, q, grund] of [['ungültig', {soll: {...d.o.soll, 80: [1, 25]}}, {}, /^Regel 2: 25 statt 1 /], ['Abbruch', {}, {lauf1: {...d.lauf1, ergebnis: {}}}, /^Abbruch: /]]) { const x = ruf(o, q), e = JSON.parse(x.lies('ergebnis.json')); pruefeListe(x.kurz, [1, ['KEIN URTEIL, Gründe in bericht.md'], ['bericht.md', 'ergebnis.json']], name); pruefe(e.gueltig === false && grund.test(e.gruende[0]) && !['umfang', 'zugarten', 'c3', 'genauigkeit'].some(k => k in e) && x.lies('bericht.md').includes('**KEIN URTEIL**'), `${name}: ${e.gruende[0]}`); }
}],
quellen: ['Quellen: Partien, Prüfung 2 und Lauf 1 kommen jede an ihre Stelle, und ohne Angabe wird nichts gelesen', W => {
  const d = fall('zufall'), aus = path.join(fs.mkdtempSync(path.join(tmp, 'quellen-')), 'aus'), inhalt = {rohdaten: zlib.gzipSync(d.lauf1.zeilen.map(z => text(z) + '\n').join('')), ergebnis: Buffer.from(text(d.lauf1.ergebnis))}, {soll, sollPlan} = d.o;
  const [code] = stumm(() => mitErsatz(W, inhalt, () => W.V.schreibe({commit: A.COMMIT, aus, ziehungen: ZIEHUNGEN, soll, sollPlan}, W.V.ausArchiv))), e = JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8')); pruefeListe([code, e.gruende], [0, []], 'ganzer Weg'); gleicht(e.zugarten, zweite('zufall').zugarten, 'zugarten');
  let gelesen = 0; const [ohne] = mit(M, 'liesQuellen', () => { gelesen++; throw new Error('Archiv gelesen'); }, () => umgebung(...WORKFLOW, () => stumm(() => W.V.schreibe({commit: A.COMMIT, aus})))); pruefeListe([ohne, gelesen], [1, 0], 'ohne Angabe');
}],
aufruf: ['Aufruf: nur mit ganzem Commit und Ziel', W => {
  /* Statt der Rechnung bekommt main hier immer einen Ersatz */
  const ruf = argv => umgebung(...WORKFLOW, () => { let da = null; try { return [W.V.main(argv, (...x) => { da = x; return 7; }), da]; } catch (e) { return [e.aufruf ? 'Bedienfehler' : 'Absturz', e.message]; } }), voll = 'a1'.repeat(20), ganz = ['--commit', voll, '--aus', 'x'];
  const [code, [o, quellen]] = ruf(ganz); pruefeListe([code, o, quellen === W.V.ausArchiv], [7, {commit: voll, aus: 'x'}, true], 'vollständig');
  for (const [argv, muster] of [[['--commit', voll.slice(1), '--aus', 'x'], /40 Hex/], [['--aus', 'x'], /--commit fehlt/], [['--commit', voll], /--aus fehlt/], [[...ganz, '--soll', 'x'], /--soll unbekannt/], [['los'], /unbekannt oder ohne Wert/]]) { const [art, meldung] = ruf(argv); pruefe(art === 'Bedienfehler' && muster.test(meldung), `${argv.join(' ')}: ${art} ${text(meldung)}`); }
}],
sperre: ['Sperre: Außerhalb des eigenen Workflows kommt keine Funktion an das Archiv, auch nicht direkt aufgerufen', W => {
  const neu = () => path.join(fs.mkdtempSync(path.join(tmp, 'sperre-')), 'aus'), gesperrt = /nur in ihrem Workflow in GitHub Actions/;
  for (const [wo, ...u] of GESPERRT) {
    const ruf = f => { zugriffe.length = 0; let e = null, code = null; umgebung(...u, () => stumm(() => { try { code = f(); } catch (x) { e = x; } })); return {e, code}; };
    for (const [name, f] of [['ausArchiv', () => W.V.ausArchiv()], ['main', aus => W.V.main(['--commit', A.COMMIT, '--aus', aus])]]) { const aus = neu(), {e} = ruf(() => f(aus)); pruefeListe([zugriffe, !!e && e.aufruf === true && gesperrt.test(e.message), fs.existsSync(aus)], [[], true, false], `${name}, ${wo}`); }
    const aus = neu(), {code} = ruf(() => W.V.schreibe({commit: A.COMMIT, aus}, W.V.ausArchiv)); pruefeListe([zugriffe, code, gesperrt.test(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8'))], [[], 1, true], `schreibe, ${wo}`);
    /* Ohne Angaben darf jede Funktion scheitern, aber keine liest */
    for (const [name, f] of Object.values(W).flatMap(m => Object.entries(m))) if (typeof f === 'function') { ruf(() => f()); pruefeListe(zugriffe, [], `${name} ohne Angaben, ${wo}`); }
  }
}]
};
const PRUEFUNGEN = {...EINS, ...REGELN, ...WEG};
for (const [titel, f] of Object.values(PRUEFUNGEN)) test(titel, () => f(ECHT));

/* ── Gegenproben ────────────────────────────────────────────────────────── */
/* [Fehler, Datei, [[alt, neu], …], Prüfung, Muster der Meldung]. Jedes alt muss genau einmal vorkommen. */
const Z = 'zugarten.js', B = 'bewerter.js', V = 'vorzaehlung.js', FEHLER = [
  /* Zugarten und Häufigkeiten */
  ['Ketten nach dem Zug gezählt', V, [['Z.angrenzendeKetten(st.brett,', 'Z.angrenzendeKetten(st.brett.map((f, j) => j === k.feld ? s.amZug : f),'], ['Z.angrenzendeKettenZweitens(st.brett,', 'Z.angrenzendeKettenZweitens(st.brett.map((f, j) => j === k.feld ? s.amZug : f),']], 'rechnung', /zugarten\.kandidaten\.verbindend: erwartet \d+ .*bekommen 0$/],
  ['Ketten der Gegenseite gezählt', V, [['Z.angrenzendeKetten(st.brett, k.feld, s.amZug)', 'Z.angrenzendeKetten(st.brett, k.feld, 3 - s.amZug)'], ['Z.angrenzendeKettenZweitens(st.brett, k.feld, s.amZug)', 'Z.angrenzendeKettenZweitens(st.brett, k.feld, 3 - s.amZug)']], 'rechnung', /zugarten\.kandidaten\./],
  ['Diagonale als Verbindung gezählt', Z, [['for (const nachbar of M.NACHBARN[feld]) {', 'for (const nachbar of [...M.NACHBARN[feld], ...M.NACHBARN[feld].flatMap(n => M.NACHBARN[n]).filter((n, i, l) => n !== feld && l.indexOf(n) !== i)]) {']], 'ketten', /^nur diagonal/],
  ['Steine statt Ketten gezählt', Z, [['if (brett[nachbar] !== farbe || gesehen.has(nachbar)) continue;', 'if (brett[nachbar] !== farbe) continue;']], 'ketten', /^eine Kette von drei Seiten.*bekommen \[3,1\]/],
  ['zweite Zählung: Steine statt Ketten', Z, [['.map(([a, b]) => name(19 * b + a))', '.map(([a, b]) => 19 * b + a)']], 'ketten', /^eine Kette von drei Seiten.*bekommen \[1,3\]/],
  ['zweite Zählung: am Brettrand geht es in der nächsten Reihe weiter', Z, [['x >= 0 && x < 19 && y >= 0 && y < 19 && brett[19 * y + x] === farbe', 'brett[19 * y + x] === farbe']], 'ketten', /^über den Rand zählt nicht/],
  ['zweite Zählung: senkrecht nicht verbunden', Z, [['if (eigen(x, y - 1)) eltern[name(19 * y + x)] = name(19 * (y - 1) + x);', '']], 'ketten', /^eine Kette von drei Seiten.*bekommen \[1,/],
  ['verbindend erst ab drei Ketten', Z, [['ketten >= 2', 'ketten >= 3']], 'arten', /^Art nach Zahl der Ketten/],
  ['Paare aus zwei Verbindungszügen in V', Z, [["a === b ? 'gleiche Art'", "a === b ? a === 'verbindend' ? 'verbindend gegen angeschlossen' : 'gleiche Art'"]], 'arten', /^Paar verbindend und verbindend/],
  ['verbindend gegen lose fehlt in V', Z, [[" || art === 'verbindend gegen lose'", '']], 'arten', /^Paar verbindend und lose/],
  ['V oder R statt V und R', Z, [["if (v && r) mit['V und R']++;", "if (v || r) mit['V und R']++;"]], 'zaehlen', /mit\.V und R: erwartet 4 .*bekommen 8$/],
  ['K_verb mit falschem Gegenstück', Z, [["if (da.has('verbindend gegen angeschlossen') && gleich)", "if (da.has('verbindend gegen angeschlossen') && r)"]], 'zaehlen', /mit\.K_verb: erwartet 1 .*bekommen 2$/],
  ['K_lose mit falschem Gegenstück', Z, [["if (da.has('angeschlossen gegen lose') && gleich)", "if (da.has('angeschlossen gegen lose') && r)"]], 'zaehlen', /mit\.K_lose: erwartet 1 .*bekommen 3$/],
  ['K_lose mit falscher erster Gruppe', Z, [["if (da.has('angeschlossen gegen lose') && gleich)", "if (da.has('verbindend gegen lose') && gleich)"]], 'zaehlen', /mit\.K_lose: erwartet 1 .*bekommen 2$/],
  ['Entscheidungen ohne Paar als solche mit Paar gezählt', Z, [['if (da.size) mit.Paar++;', 'mit.Paar++;']], 'zaehlen', /mit\.Paar: erwartet 8 .*bekommen 9$/],
  ['alle vier Zeitpunkte gezählt', V, [['zugarten: haeufigkeiten(spaet)', 'zugarten: haeufigkeiten(liste)']], 'rechnung', /zugarten\.entscheidungen: erwartet 25 .*bekommen 100$/],
  ['nur Entscheidungen mit Paar gezählt', V, [['const spaet = je(liste, SPAET)', 'const spaet = je(mitPaar, SPAET)']], 'rechnung', /zugarten\.entscheidungen: erwartet 25 .*bekommen 24$/],
  /* Umfang */
  ['Anteil an den 146 mit Paar statt an allen 158', V, [['n = h.entscheidungen;\n  return', 'n = h.mit.Paar;\n  return']], 'umfang', /^erwartete Zahl bei 53 gemeinsamen/],
  ['genau 400 zählt zur kleineren Stufe', V, [['PARTIEN * n >= grenze * von', 'PARTIEN * n > grenze * von']], 'umfang', /^1 von 3: erwartet bleibt, bekommen neu/],
  ['Grenze bei 390 statt 400', V, [["mindestens(400) ? 'bleibt'", "mindestens(390) ? 'bleibt'"]], 'umfang', /^52 von 158: erwartet neu, bekommen bleibt/],
  ['Grenze bei 98 statt 100', V, [["mindestens(100) ? 'neu'", "mindestens(98) ? 'neu'"]], 'umfang', /^13 von 158: erwartet beschreibend, bekommen neu/],
  ['Umfang nach V statt nach beiden Paararten', V, [["folge: umfang(h.mit['V und R'], n).folge", "folge: umfang(h.mit.R, n).folge"]], 'umfang', /^52 gemeinsame von 158/],
  /* Bewerter und c */
  ['eigene und gegnerische Freiheiten vertauscht', V, [["F.TEILE.indexOf('eigene Freiheiten')", "F.TEILE.indexOf('gegnerische Freiheiten')"]], 'rechnung', /^Fall zufall ist ungültig: Regel 6: .*„weggelassen“/],
  ['Teil nach statt vor dem tanh abgezogen', B, [['aus.q[name] = werte.map(w => F.tanhMittel(w, 0, w.length));', "aus.q[name] = name === 'ersetzt' ? kandidaten.map(k => F.tanhMittel(k.x, 0, k.x.length) - F.tanhMittel(k.L, 0, k.L.length) + Math.tanh(c / 200)) : werte.map(w => F.tanhMittel(w, 0, w.length));"]], 'bewerter', /ersetzt, Kandidat/],
  ['Teil dazugezählt statt abgezogen', B, [['ersetzt: (x, L, c) => (x - L) + c', 'ersetzt: (x, L, c) => (x + L) - c']], 'bewerter', /^ungleich, c = 50: ersetzt/],
  ['c nicht wieder addiert', B, [['ersetzt: (x, L, c) => (x - L) + c', 'ersetzt: (x, L, c) => x - L']], 'rechnung', /^Fall zufall ist ungültig: Regel 7: /],
  ['c je Kandidat statt je Entscheidung', B, [['f(x, k.L[i], c)', 'f(x, k.L[i], mittelwert(k.L))']], 'bewerter', /^ungleich, c = 50: ersetzt/],
  ['c über alle Entscheidungen zusammen', B, [['const c = mittelwert(kandidaten.flatMap(k => k.L))', 'const c = mittelwert(bewerte.alle = [...(bewerte.alle || []), ...kandidaten.flatMap(k => k.L)])']], 'rechnung', /^Fall zufall ist ungültig: Regel 7: /],
  ['c aus den ersten 16 Rollouts', B, [['const c = mittelwert(kandidaten.flatMap(k => k.L))', 'const c = mittelwert(kandidaten.flatMap(k => k.L.slice(0, 16)))']], 'rechnung', /^Fall zufall ist ungültig: Regel 7: /],
  ['„verschoben“ und „weggelassen“ vertauscht', B, [['verschoben: (x, L, c) => x - c,\n  weggelassen: (x, L) => x - L', 'verschoben: (x, L) => x - L,\n  weggelassen: (x, L, c) => x - c']], 'bewerter', /^ungleich, c = 50: verschoben/],
  ['Gleichstand geht durch Rundung verloren', B, [['ersetzt: (x, L, c) => (x - L) + c', 'ersetzt: (x, L, c) => x - (L - c)']], 'bewerter', /^Gleichstand trotz Rundung/],
  /* Zeile C3 */
  ['Urteile nicht aus Sicht der ziehenden Seite', V, [['kg: v * u.vorsprung', 'kg: u.vorsprung']], 'rechnung', /^Fall zufall ist ungültig: Regel 6: /],
  ['Vorzeichen von D umgekehrt', V, [["ersetzt: minus('ersetzt', 'heute')", "ersetzt: minus('heute', 'ersetzt')"]], 'rechnung', /reihen\.0\.ersetzt\.wert/],
  ['D mit „weggelassen“ statt „ersetzt“', V, [["ersetzt: minus('ersetzt', 'heute')", "ersetzt: minus('weggelassen', 'heute')"]], 'bekannt', /^gleich, gesamt: D/],
  ['Zeitpunkte vertauscht', V, [['reihe(ziehungen, `Zeitpunkt ${t}`, je(mitPaar, t))', 'reihe(ziehungen, `Zeitpunkt ${t}`, je(mitPaar, 280 - t))']], 'rechnung', /^Fall zufall ist ungültig: Regel 6: Zeitpunkt 80/],
  ['Bootstrap über Entscheidungen statt über Gruppen', V, [['({gruppe: liste[i].gruppe, x})', '({gruppe: [...ziehungen.spalte.keys()][i % ziehungen.spalte.size], x})']], 'rechnung', /^Fall zufall ist ungültig: Regel 6: gesamt/],
  ['nur Gruppen gezogen, aus denen eine Entscheidung stammt', V, [['T.ziehe(plan.gruppen,', 'T.ziehe(mitPaar.map(e => e.gruppe),']], 'rechnung', /^Fall zufall ist ungültig: Regel 6: gesamt/],
  ['weniger Ziehungen als festgelegt', V, [['ZIEHUNGEN = P.KONFIG.ziehungen', 'ZIEHUNGEN = 1000']], 'umfang', /^Umfang am Archiv/],
  ['Entscheidungen ohne Paar zählen mit', V, [['const mitPaar = liste.filter(e => e.paare.length)', 'const mitPaar = liste.filter(e => e.kandidaten.length)']], 'rechnung', /^Fall zufall ist ungültig: Regel 2: 25 statt 24 Entscheidungen mit Paar/],
  ['Niveau aus „heute“ für alle Bewerter', V, [['R.mittelwert(e.q[b])', 'R.mittelwert(e.q.heute)']], 'rechnung', /reihen\.0\.niveau\.ersetzt/],
  ['Streuung von „weggelassen“ statt „ersetzt“', V, [['streuung(quoten.ersetzt.map(', 'streuung(quoten.weggelassen.map(']], 'rechnung', /reihen\.0\.streuung/],
  ['Streuung mit Teiler n', V, [['/ (l.length - 1)', '/ l.length']], 'rechnung', /reihen\.0\.streuung/],
  ['Regel zu D₂₀₀ umgedreht', V, [['d200 > UEBER_NULL', 'd200 < -UEBER_NULL']], 'folge', /^Grenze, Werkzeug/],
  ['D₂₀₀ genau null zählt als über null', V, [['d200 > UEBER_NULL', 'd200 >= 0']], 'folge', /^Grenze, Werkzeug/],
  ['Grenze für D₂₀₀ bei 10⁻⁹ statt 10⁻¹²', V, [['UEBER_NULL = 1e-12', 'UEBER_NULL = 1e-9']], 'folge', /^Grenze, Werkzeug/],
  ['Regel zu D₂₀₀ am Gesamtwert', V, [['r.name === `Zeitpunkt ${SPAET}`).ersetzt.wert', "r.name === 'gesamt').ersetzt.wert"]], 'folge', /^Fall gemischt: erwartet bleibt, bekommen nicht/],
  ['Regel zu D₂₀₀ an der Untergrenze', V, [['.ersetzt.wert;', '.ersetzt.ci[0];']], 'folge', /^Fall gemischt: erwartet bleibt, bekommen nicht/],
  ['Regel zu D₂₀₀ mit „weggelassen“', V, [['.ersetzt.wert;', '.weggelassen.wert;']], 'folge', /^Fall zufall: erwartet nicht, bekommen bleibt/],
  ['Genauigkeit: überall 1 200 Entscheidungen', V, [['(t === SPAET ? 1 : 1 / 3)', '1']], 'genauigkeit', /frage2/],
  ['Genauigkeit: Entscheidungen ohne Paar nicht abgezogen', V, [[' * r.n / alleEntscheidungen[t]', '']], 'genauigkeit', /frage1/],
  ['Genauigkeit: Mittel der drei früheren mit 3 statt 9', V, [['frueher / 9', 'frueher / 3']], 'genauigkeit', /frage2/],
  ['Genauigkeit: 95 statt 97,5 % bei Frage 2', V, [['frage2: Z975 *', 'frage2: Z95 *']], 'genauigkeit', /frage2/],
  /* Was das Ergebnis nicht enthalten darf, und der Text */
  ['Trefferquote je Zugart im Ergebnis', V, [['return {...h, erwartet:', 'return {...h, verbindendBesser: 0, erwartet:']], 'rechnung', /^Felder von Fall zufall\.zugarten/],
  ['Urteile bei den Ketten je Kandidat', V, [['[M.zuGtp(k.feld), k.ketten]', '[M.zuGtp(k.feld), [k.ketten, k.kg]]']], 'dateien', /^ketten\.jsonl/],
  ['Bericht: Spalten vertauscht', V, [['zelle(x.verschoben), zelle(x.weggelassen)', 'zelle(x.weggelassen), zelle(x.verschoben)']], 'text', /Tabelle \|  \| Entscheidungen \| heute/],
  ['Bericht: Folgen für den Umfang vertauscht', V, [["bleibt: 'Der Umfang bleibt bei 1 200.',\n  neu:", "neu: 'Der Umfang bleibt bei 1 200.',\n  bleibt:"]], 'text', /Folge für den Umfang fehlt/],
  ['Bericht: Folge für den Anlass fehlt', V, [[' Prozentpunkte. ${FOLGE_C3[a.c3.folge]}`', ' Prozentpunkte.`']], 'text', /Folge für den Anlass fehlt/],
  ['Konsole nennt das Ergebnis', V, [["console.log(a.gueltig ? 'Bericht gültig'", "console.log(a.gueltig ? `Bericht gültig, ${a.c3.folge}`"]], 'dateien', /^gültig: /],
  /* Gültigkeit: jede Regel einmal ausgebaut */
  ['Zahlen trotz KEIN URTEIL', V, [['gueltig: false, gruende: [...new Set(alle)]})', 'gueltig: false, gruende: [...new Set(alle)], gruppen: plan.gruppen.length})']], 'regel2', /keine Ergebniszahl/],
  ['Exit 0 trotz KEIN URTEIL', V, [['return a.gueltig ? 0 : 1;', 'return 0;']], 'dateien', /^ungültig: /],
  ['Regel 1 ausgebaut', V, [['if (ist !== soll) throw', 'if (!ist) throw']], 'regel1', /verändert: trotzdem gelesen/],
  ['Regel 2 ausgebaut: Plan', V, [['alle = plan.gruende.map(', 'alle = plan.gruende.slice(0, 0).map(']], 'regel2', /^Material: trotzdem gültig/],
  ['Regel 2 ausgebaut: Zahl der Entscheidungen', V, [["['Entscheidungen', liste, soll[t][0]], ", '']], 'regel2', /^Entscheidungen bei 80: trotzdem gültig/],
  ['Regel 2 ausgebaut: Zahl mit Paar', V, [[", ['Entscheidungen mit Paar', mitPaar, soll[t][1]]", '']], 'regel2', /^mit Paar bei 80: trotzdem gültig/],
  ['Regel 2 nur bei Zeitpunkt 200', V, [['for (const t of F.ZEITEN) for (const [was, l, n]', 'for (const t of [SPAET]) for (const [was, l, n]']], 'regel2', /^Entscheidungen bei 80: trotzdem gültig/],
  ['Regel 3 ausgebaut: fehlt', V, [['if (!da.has(id)) alle.push', 'if (!id) alle.push']], 'regel3', /^Cannot read properties of undefined/],
  ['Regel 3 ausgebaut: doppelt', V, [['if (da.has(z.id)) alle.push', 'if (!z.id) alle.push']], 'regel3', /^doppelt in Prüfung 2: trotzdem gültig/],
  ['Regel 3 ausgebaut: fremd', V, [['if (!ids.has(z.id)) alle.push', 'if (!z.id) alle.push']], 'regel3', /^fremd in Prüfung 2: trotzdem gültig/],
  ['Regel 3 ausgebaut: Stellung in Prüfung 2', V, [['if (alt.stellung !== hash || neu.stellung !== hash)', 'if (neu.stellung !== hash)']], 'regel3', /^andere Stellung in Prüfung 2: trotzdem gültig/],
  ['Regel 3 ausgebaut: Stellung in Lauf 1', V, [['if (alt.stellung !== hash || neu.stellung !== hash)', 'if (alt.stellung !== hash)']], 'regel3', /^andere Stellung in Lauf 1: trotzdem gültig/],
  ['Regel 3 ausgebaut: nur die Zahl der Kandidaten', V, [['if (JSON.stringify(alt.kandidaten.map(k => k.feld)) !== JSON.stringify(neu.kandidaten.map(k => k.feld)))', 'if (alt.kandidaten.length !== neu.kandidaten.length)']], 'regel3', /^andere Reihenfolge: anderer Grund: Regel 4/],
  ['Regel 3 ausgebaut: besetztes Feld', V, [['if (st.brett[k.feld]) alle.push', 'if (st.brett[k.feld] === 3) alle.push']], 'regel3', /^besetztes Feld: anderer Grund: Regel 6/],
  ['Regel 3 ausgebaut: fremdes Urteil', V, [['if (u.vorsprung === undefined) alle.push', 'if (u.fehlt) alle.push']], 'regel3', /^Urteil fehlt: anderer Grund: Regel 6/],
  ['Regel 4 ausgebaut: endlich', V, [["if (!endlich(x) || k.teile.length !== F.TEILE.length || !k.teile.every(endlich)) alle.push(`Regel 4: ${wo}: Rollout-Werte fehlen oder sind nicht endlich`);\n    else {", '{']], 'regel4', /^Wert fehlt: /],
  ['Regel 4 mit mindestens statt genau 64', V, [['l.length === F.KURZ', 'l.length >= F.KURZ']], 'regel4', /^Teil zu lang: trotzdem gültig/],
  ['Regel 4 mit mindestens statt genau sechs Teilen', V, [['k.teile.length !== F.TEILE.length', 'k.teile.length < F.TEILE.length']], 'regel4', /^sieben Teile: trotzdem gültig/],
  ['Regel 4 ausgebaut: Werte aus Prüfung 2', V, [['if (x.some((w, j) => w !== v * ende[j])) alle.push', 'if (x.some((w, j) => ende[j] === undefined)) alle.push']], 'regel4', /^anderer Wert als in Prüfung 2: trotzdem gültig/],
  ['Regel 4 ausgebaut: Summe der Teile', V, [['- w) <= NIVEAU))) alle.push', '- w) <= Infinity))) alle.push']], 'regel4', /^ein Teil verfälscht: trotzdem gültig/],
  ['Regel 4 mit zu weiter Grenze', V, [['NIVEAU = 1e-9', 'NIVEAU = 1e-6']], 'regel4', /^Teile knapp daneben: trotzdem gültig/],
  ['Regel 4 mit zu enger Grenze', V, [['NIVEAU = 1e-9', 'NIVEAU = 1e-10']], 'regel4', /^Teile innerhalb der Grenze: ungültig: Regel 4/],
  ['Regel 5 ausgebaut', V, [['Z.angrenzendeKettenZweitens(st.brett, k.feld, s.amZug) !== ketten', 'ketten > 4']], 'regel5', /^eine Abweichung: trotzdem gültig/],
  ['Regel 6 ausgebaut: „heute“', V, [["for (const b of ['heute', 'weggelassen']) if", "for (const b of ['weggelassen']) if"]], 'regel6', /^gesamt, heute, /],
  ['Regel 6 ausgebaut: „weggelassen“', V, [["for (const b of ['heute', 'weggelassen']) if", "for (const b of ['heute']) if"]], 'regel6', /^gesamt, weggelassen, /],
  ['Regel 6 ausgebaut: Fallzahl', V, [['!!b && a.n === b.n &&', '!!b &&']], 'regel6', /^gesamt, heute, Fallzahl/],
  ['Regel 6 ausgebaut: Intervalle', V, [['[[a.wert, b.wert], [a.ci[0], b.ci[0]], [a.ci[1], b.ci[1]]]', '[[a.wert, b.wert]]']], 'regel6', /^gesamt, heute, Untergrenze/],
  ['Regel 6 ausgebaut: Aufruf', V, [['pruefeBekannte(reihen, lauf1.ergebnis, alle);', '']], 'regel6', /^ganzer Weg: trotzdem gültig/],
  ['Regel 6 mit zu weiter Grenze', V, [['BEKANNT = 1e-12', 'BEKANNT = 1e-9']], 'regel6', /^gesamt, heute, Schätzwert: .*bekommen \[\]$/],
  ['Regel 6 mit zu enger Grenze', V, [['BEKANNT = 1e-12', 'BEKANNT = 0']], 'regel6', /^gesamt, heute, innerhalb der Grenze/],
  ['Regel 7 mit zu weiter Grenze', V, [['NIVEAU = 1e-9', 'NIVEAU = 1e-6']], 'regel7', /^Niveau verschoben: trotzdem gültig/],
  ['Regel 7 mit zu enger Grenze', V, [['NIVEAU = 1e-9', 'NIVEAU = 1e-10']], 'regel7', /^Niveau innerhalb der Grenze: ungültig: Regel 7/],
  ['Regel 7 ausgebaut', V, [['if (!(Math.abs(w.vorher.ersetzt - w.vorher.heute) <= NIVEAU)) alle.push', 'if (!w.vorher) alle.push']], 'regel7', /^Niveau verschoben: trotzdem gültig/],
  /* Aufruf */
  ['Prüfung 2 und Lauf 1 verwechselt', V, [['pruefung2: P.liesPruefung2(), lauf1: liesLauf1()', 'pruefung2: liesLauf1(), lauf1: P.liesPruefung2()']], 'quellen', /^ganzer Weg: erwartet \[0,\[\]\]/],
  ['ohne Angabe wird doch das Archiv gelesen', V, [['function schreibe(o, quellen)', 'function schreibe(o, quellen = ausArchiv)']], 'quellen', /^ohne Angabe: erwartet \[1,0\]/],
  ['Sperre nur in main, nicht beim Lesen', V, [['function ausArchiv() {\n  verlangeWorkflow();', 'function ausArchiv() {']], 'sperre', /^ausArchiv, lokal: .*bekommen \[\["docs\/daten\//],
  ['Sperre nur beim Lesen, main schreibt trotzdem', V, [['  verlangeWorkflow();\n  return los', '  return los']], 'sperre', /^main, lokal: .*bekommen \[\[\],false,true\]$/],
  ['Lauf 1 ist an der Sperre vorbei zu lesen', V, [['FOLGE_C3, umfang,', 'FOLGE_C3, liesLauf1, umfang,']], 'sperre', /^liesLauf1 ohne Angaben, lokal: .*bekommen \["docs\/daten\/zugpaare\//],
  ['rechnet auch außerhalb von GitHub Actions', V, [["process.env.GITHUB_ACTIONS !== 'true' || ", '']], 'sperre', /^ausArchiv, lokal mit Erlaubnis: .*bekommen \[\["docs\/daten\//],
  ['rechnet auch in den Tests der CI', V, [[" || process.env.VORZAEHLUNG_AM_ARCHIV !== 'ja'", '']], 'sperre', /^ausArchiv, in einem anderen Workflow: .*bekommen \[\["docs\/daten\//],
  ['gekürzter Commit erlaubt', V, [['/^[0-9a-f]{40}$/', '/^[0-9a-f]+$/']], 'aufruf', /^--commit [0-9a-f]{39} --aus x: 7/]
];
for (const d of ['bewertung-messlatte', 'zugpaare', 'endspiel']) fs.symlinkSync(path.join(AUSWERTUNG, d), path.join(tmp, d));
/* Eigene Kopie des Werkzeugs. Die Module der Messlatte und der Diagnose bleiben die echten, sie werden nur gelesen. */
function kopie(datei, aenderungen = []) {
  const ziel = fs.mkdtempSync(path.join(tmp, 'kopie-')); for (const f of Object.values(MODULE)) fs.copyFileSync(path.join(ORDNER, f), path.join(ziel, f));
  for (const [alt, neu] of aenderungen) { const f = path.join(ziel, datei), s = fs.readFileSync(f, 'utf8'), n = s.split(alt).length - 1; pruefeGleich(n, 1, `Vorkommen von „${alt.slice(0, 70)}“`); fs.writeFileSync(f, s.replace(alt, () => neu)); }
  return lade(ziel);
}
test('Gegenproben, Kontrolle: Eine Kopie ohne Fehler besteht alle Prüfungen', () => { const W = kopie(); for (const [, f] of Object.values(PRUEFUNGEN)) f(W); });
for (const [fehler, datei, aenderungen, name, muster] of FEHLER) test(`Fehler gefunden: ${fehler}`, () => {
  const W = kopie(datei, aenderungen); let meldung = null;
  try { PRUEFUNGEN[name][1](W); } catch (e) { meldung = e.message; }
  pruefe(meldung !== null, `Die Prüfung „${PRUEFUNGEN[name][0]}“ bleibt grün`); pruefe(muster.test(meldung), `rot aus dem falschen Grund: ${meldung.slice(0, 400)}`);
});

/* ── Aufruf, Workflow, Doc ──────────────────────────────────────────────── */
test('Aufruffehler enden mit Exit 2, ohne Ausgabe und ohne Ziel', () => {
  /* Nur unvollständige Aufrufe und ohne die Erlaubnis: Ein Versehen hier darf nie am Archiv rechnen */
  const env = {...process.env}, aus = path.join(tmp, 'nie'); delete env.GITHUB_ACTIONS; delete env.VORZAEHLUNG_AM_ARCHIV;
  for (const [argv, muster] of [[[], /--commit fehlt/], [['--commit', 'abc', '--aus', aus], /40 Hex/], [['--aus', aus, '--teil', '1'], /--teil unbekannt/]]) { const r = spawnSync(process.execPath, [path.join(ORDNER, MODULE.V), ...argv], {encoding: 'utf8', env}); pruefeListe([r.status, r.stdout, muster.test(r.stderr), fs.existsSync(aus)], [2, '', true, false], `${argv.join(' ') || 'ohne Angaben'}: ${r.stderr.slice(0, 200)}`); }
});
test('Workflow: nur von Hand und von main, eine Rechnung, eigener Ergebnisbranch, ungültig wird rot', () => {
  const ordner = path.join(WURZEL, '.github', 'workflows'), datei = 'eigene-freiheiten-vorzaehlung.yml', w = fs.readFileSync(path.join(ordner, datei), 'utf8').replace(/^\s*#.*$/gm, ''), [oben, unten] = w.split('\njobs:\n'), schritte = unten.split(/\n {6}- /).slice(1), zahl = r => (w.match(r) || []).length;
  pruefeListe(/\non:\n([\s\S]*?)\n\S/.exec(oben)[1].match(/^ {2}\w+/gm), ['  workflow_dispatch'], 'einziger Auslöser'); pruefeListe([zahl(/runs-on: ubuntu-24\.04\n/g), zahl(/\n {4}if: github\.ref == 'refs\/heads\/main'\n/g)], [1, 1], 'ein Job, nur auf main'); pruefeListe([/permissions:\n {2}contents: read\n/.test(oben), zahl(/contents: write/g)], [true, 1], 'Rechte');
  pruefeListe(schritte.map(s => /^(?:name|uses): (.*)/.exec(s)[1]), ['actions/checkout@v7', 'actions/setup-node@v7', 'Rechnung', 'Ergebnisbranch', 'Gültigkeit'], 'Schritte'); pruefe(schritte[2].includes('node auswertung/eigene-freiheiten/vorzaehlung.js --commit "$GITHUB_SHA" --aus ergebnisse || status=$?') && zahl(/\bnode /g) === 1, 'genau eine Rechnung');
  pruefe(schritte[2].includes('\n          VORZAEHLUNG_AM_ARCHIV: ja\n'), 'Erlaubnis im Schritt Rechnung'); pruefeListe(fs.readdirSync(ordner).filter(f => fs.readFileSync(path.join(ordner, f), 'utf8').includes('VORZAEHLUNG_AM_ARCHIV')), [datei], 'Erlaubnis nur hier');
  pruefe(schritte[3].includes('zweig="ergebnisse/eigene-freiheiten-${name}"') && schritte[3].includes('ziel="docs/daten/eigene-freiheiten/${name}"') && schritte[3].includes('name="vorzaehlung-lauf${LAUF}"'), 'Ziel'); pruefe(/if \[ "\$STATUS" != 0 \]; then .*exit 1; fi/.test(schritte[4]) && schritte[4].includes('steps.rechnung.outputs.status'), 'ungültig wird rot'); pruefe(!/katago|gnugo|fuego|index\.html/i.test(w), 'keine Engine und kein Gegner');
});

test('Vorabfestlegung: Grenzen, Folgen, Fallzahlen, Annahmen und Umfang der Gegenproben stehen so im Doc', () => {
  const {V} = ECHT, doc = fs.readFileSync(path.join(WURZEL, V.DOC), 'utf8'), abschnitt = n => { const t = doc.split(`\n## ${n}. `)[1]; pruefe(t, `§${n} fehlt`); return t.split('\n## ')[0]; }, de = x => x.toFixed(1).replace('.', ','), [p7, p8, p13, p14] = [7, 8, 13, 14].map(abschnitt), da = (t, x) => pruefe(t.includes(x), `fehlt: ${x}`);
  /* Die drei Folgen im Wortlaut von §8, die Zahlen in Klammern sind genau die Grenzen des Werkzeugs */
  for (const [text8, folge, n, daneben] of [['mindestens 400 (53 der 158)', 'bleibt', 53, 52], ['100 bis unter 400', 'neu', 52, 53], ['unter 100 (höchstens 13 der 158)', 'beschreibend', 13, 14]]) { da(p8, `| ${text8} | ${V.FOLGE_UMFANG[folge]} |`); pruefeListe([V.umfang(n, 158).folge, V.umfang(daneben, 158).folge === folge], [folge, false], text8); }
  da(p13, 'nicht über null, wird nicht gemessen, es sei denn, Hazeberry entscheidet anders'); da(p14, 'nicht über null, wird nicht gemessen, es sei denn, Hazeberry entscheidet anders'); pruefe(V.FOLGE_C3.nicht.endsWith('Es wird nicht gemessen, es sei denn, Hazeberry entscheidet anders.'), 'Folge im Bericht');
  const hoch = x => `10${[...String(Math.round(Math.log10(x)))].map(c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')}`; for (const x of [`„Über null“ heißt mehr als ${hoch(GRENZE.ueberNull)}`, `die Teile ihn nicht auf ${hoch(GRENZE.teile)} ergeben`, `samt Fallzahl und Intervall auf ${hoch(GRENZE.bekannt)}`, `um mehr als ${hoch(GRENZE.niveau)} von „heute“ abweicht`]) da(p14, x);
  for (const [name, x] of [['Frage 1', V.ANGENOMMEN.frage1], ['Frage 2, 97,5 %', V.ANGENOMMEN.frage2], ['Sicherheitskriterium', V.ANGENOMMEN.sicherheit]]) da(p7, `| ${name} | rund ${de(x)} |`);
  const soll = Object.values(V.SOLL), spalte = i => soll.map(x => x[i]); da(p14, `| Zeitpunkt | ${Object.keys(V.SOLL).join(' | ')} |`); da(p14, `| Entscheidungen | ${spalte(0).join(' | ')} |`); da(p14, `| davon mit Paar | ${spalte(1).join(' | ')} |`); da(p14, `| ${summe(spalte(1))} Entscheidungen mit Paar, zusammen und je Zeitpunkt |`); da(p14, `| ${V.SOLL[200][0]} Entscheidungen bei Zeitpunkt 200 |`); da(p14, `Die ${String(V.ZIEHUNGEN).replace(/(\d+)(\d{3})/, '$1 $2')} Ziehungen`);
  pruefeListe((p14.split('### Gültigkeit der Vorzählung')[1].match(/^\d+\. /gm) || []).map(Number), Object.keys(REGELN).map((_, i) => i + 1), 'sieben Regeln'); da(p14, `**${FEHLER.length} Fehler**`); da(fs.readFileSync(path.join(__dirname, 'README.md'), 'utf8'), `baut ${FEHLER.length} Fehler einzeln in eine Kopie des Werkzeugs ein`);
  for (const f of ['.github/workflows/eigene-freiheiten-vorzaehlung.yml', 'tests/eigene-freiheiten-vorzaehlung.js', ...Object.values(MODULE).map(f => `auswertung/eigene-freiheiten/${f}`)]) { da(p14, `\`${f.startsWith('auswertung') ? path.basename(f) : f}\``); pruefe(fs.existsSync(path.join(WURZEL, f)), `${f} fehlt`); }
});

/* ── Lauf 1 im Repo ─────────────────────────────────────────────────────── */
test('Lauf 1 im Repo: Bericht, Ketten und jede Zahl in Nachtrag 2 gleichen ergebnis.json, die Folgen stimmen mit den Regeln', () => {
  const {V, Z} = ECHT, lies = (...d) => echtLesen(path.join(WURZEL, 'docs', 'daten', ...d), 'utf8'), lauf = f => lies('eigene-freiheiten', 'vorzaehlung-lauf1', f), e = JSON.parse(lauf('ergebnis.json')), zugpaare = JSON.parse(lies('zugpaare', 'lauf1', 'ergebnis.json')), h = e.zugarten, r = e.c3.reihen, d200 = r[4].ersetzt, n200 = h.entscheidungen;
  pruefeListe([e.gueltig, e.gruende, e.lauf, e.umfang.ziehungen, r.flatMap(x => [x.heute, x.ersetzt, x.verschoben, x.weggelassen, x.rest]).filter(x => x.ungueltig).length], [true, [], '51844398875', V.ZIEHUNGEN, 0], 'gültiger Lauf ohne ungültige Ziehung'); pruefeGleich(V.bericht(e), lauf('bericht.md'), 'Bericht');
  /* ketten.jsonl trägt dieselben Zugarten, 8 Kandidaten je Entscheidung */
  const ketten = lauf('ketten.jsonl').trimEnd().split('\n').map(z => JSON.parse(z)), zahlen = ketten.flatMap(x => Object.values(x.kandidaten)), wieOft = art => zahlen.filter(k => Z.zugart(k) === art).length;
  pruefeListe([new Set(ketten.map(x => x.id)).size, [...new Set(ketten.map(x => Object.keys(x.kandidaten).length))], ...Object.keys(h.kandidaten).map(wieOft)], [n200, [8], ...Object.values(h.kandidaten)], 'ketten.jsonl');
  /* „ohne jede Abweichung“: Fallzahl, Wert und Intervall genau wie veröffentlicht */
  const teil = zugpaare.frage3.C3.findIndex(t => t.teil === 'eigene Freiheiten'), unter = (l, name) => l.find(x => x.name === name).C3, kurz = m => [m.n, m.wert, m.ci];
  for (const x of r) pruefeListe([x.heute, x.weggelassen].map(kurz), (x.name === 'gesamt' ? [zugpaare.gesamt.heute.C3, zugpaare.frage3.C3[teil].differenz] : [unter(zugpaare.aufschluesselung.paare, x.name), unter(zugpaare.aufschluesselung.teile, x.name)[teil]]).map(kurz), `veröffentlicht, ${x.name}`);
  pruefeListe([r.slice(1).map(x => x.n), n200, summe(Object.values(h.paare))], [Object.values(V.SOLL).map(x => x[1]), V.SOLL[200][0], zugpaare.aufschluesselung.paare.find(x => x.name === 'Zeitpunkt 200')['J C3'].n], 'Fallzahlen');

  const doc = fs.readFileSync(path.join(WURZEL, V.DOC), 'utf8'), p15 = doc.split('\n## 15. ')[1].split('\n## ')[0], fliess = p15.replace(/\s+/g, ' '), reihe = (...z) => `| ${z.join(' | ')} |`, da = (was, x) => pruefe(fliess.includes(x), `${was} fehlt: ${x}`);
  const de = (x, n = 1) => Math.abs(x).toFixed(n).replace('.', ','), plus = (x, n = 1) => (x < 0 ? '−' : '+') + de(x, n), mitCi = m => `${plus(100 * m.wert)} [${m.ci.map(x => plus(100 * x)).join('; ')}]`, tausend = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), rund = x => tausend(Math.round(x));
  const tabelle = (kopf, ...soll) => { const l = p15.split('\n'), i = l.indexOf(kopf); pruefe(i >= 0, `Tabelle fehlt: ${kopf}`); let k = i + 2; while (l[k].startsWith('|')) k++; pruefeListe(l.slice(i + 2, k), soll, `Tabelle ${kopf.slice(0, 40)}`); };
  /* Folgen: hier noch einmal aus den Regeln in §8 und §14 */
  const beide = h.mit['V und R']; pruefeListe([d200.wert > 1e-12, 1200 * beide >= 400 * n200, e.c3.folge, h.folge], [true, true, 'bleibt', 'bleibt'], 'Folgen');
  tabelle('| Regel | Ergebnis | Folge |', reihe('Anlass (§14): Der Schätzwert von D₂₀₀ liegt über null', mitCi(d200), 'Der Anlass für die Messung bleibt.'), reihe('Umfang (§8): mindestens 400 gemeinsame Entscheidungen erwartet', `${beide} von ${n200}, erwartet rund ${rund(1200 * beide / n200)}`, V.FOLGE_UMFANG.bleibt));
  tabelle('| | gesamt | 80 | 120 | 160 | 200 |', ...[['**D: ersetzt − heute**', 'ersetzt'], ['weggelassen − heute, wie in §1', 'weggelassen'], ['davon Verschiebung: verschoben − heute', 'verschoben'], ['davon Rest: weggelassen − verschoben', 'rest']].map(([titel, k]) => reihe(titel, ...r.map((x, i) => k === 'ersetzt' && i === 4 ? `**${mitCi(x[k])}**` : mitCi(x[k])))));
  const anteil = (n, von) => `${de(100 * n / von)} %`; tabelle('| Art des Zugs | Kandidaten | Anteil |', ...Object.entries(h.kandidaten).map(([k, n]) => reihe(k, n, anteil(n, zahlen.length))));
  const erw = k => rund(1200 * h.mit[k] / n200); tabelle('| Entscheidungen mit mindestens einem Paar | von 158 | erwartet bei 1 200 Partien |', reihe('aus V: genau ein Zug verbindet', h.mit.V, '–'), reihe('aus R: alle anderen', h.mit.R, '–'), reihe('**aus V und aus R, für Frage 3**', `**${beide}**`, `**${erw('V und R')}**`), reihe('aus beiden Gruppen für K_verb', h.mit.K_verb, erw('K_verb')), reihe('aus beiden Gruppen für K_lose', h.mit.K_lose, erw('K_lose')));

  /* Genauigkeit und Aussicht: Standardfehler aus der Streuung, dann die Normalverteilung */
  const phi = x => { let t = x, a = x; for (let i = 1; i < 200; i++) { t *= -x * x / (2 * i); a += t / (2 * i + 1); } return 0.5 + a / Math.sqrt(2 * Math.PI); }, Z95 = 1.959964, Z975 = 2.241403, Z80 = 0.841621, prozent = x => `${Math.round(100 * x)} %`; pruefeNah(phi(Z95), 0.975, 1e-6, 'Normalverteilung');
  const fehler = r.slice(1).map((x, i) => 100 * x.streuung / Math.sqrt([400, 400, 400, 1200][i] * x.n / V.SOLL[[80, 120, 160, 200][i]][0])), se1 = fehler[3], frueher = Math.hypot(...fehler.slice(0, 3)), se2 = Math.hypot(se1, frueher / 3), k = (n, s) => s / Math.sqrt(1200 * n / n200), k80 = (n, s) => de((Z975 + Z80) * k(n, s));
  tabelle('| Größe | halbes Intervall in §7 | jetzt | Aussicht dieser Prüfung allein |', reihe('Frage 1', 'rund 1,1', `rund ${de(Z95 * se1)}`, `Ein wahrer Effekt von 2 Punkten wird in ${prozent(phi(2 / se1 - Z95))} der Fälle erkannt, einer von 1,5 in ${prozent(phi(1.5 / se1 - Z95))}.`), reihe('Frage 2, 97,5 %', 'rund 2,0', `rund ${de(Z975 * se2)}`, `Ein wahrer Unterschied von 3 Punkten wird in ${prozent(phi(3 / se2 - Z975))} erkannt, einer von 2 in ${prozent(phi(2 / se2 - Z975))}.`),
    reihe(`Frage 3, 97,5 %, ${erw('V und R')} gemeinsame Entscheidungen`, 'rund 3,9 bei 400', `rund ${de(Z975 * k(beide, 35))}`, `Ein wahrer Unterschied von ${k80(beide, 35)} Punkten wird in 80 % erkannt.`), reihe('Sicherheitskriterium', 'rund 1,0', `rund ${de(Z95 * Math.hypot(se1, frueher) / 4)}`, 'wie in §7'));
  pruefe(doc.split('\n## 7. ')[1].split('\n## ')[0].includes('gerechnet ist mit 35. Bei K_verb und K_lose sind es 29 bis 39,'), 'Annahme zur Streuung in §7');
  const niveau = r[4].niveau, v = h.paare['verbindend gegen angeschlossen'] + h.paare['verbindend gegen lose'], alle = summe(Object.values(h.paare)), nurV = h.mit.V - beide, nurR = h.mit.R - beide;
  /* Gegenbeispiel zum Anteil der Verbindungspaare, ausgeführt: +100 nur in Entscheidungen, die ausschließlich Verbindungspaare haben */
  const beispiel = [...Array(nurV).fill({V: 1}), ...Array(nurR).fill({R: 0}), ...Array(beide).fill({V: 0, R: 0})], schnitt = l => summe(l) / l.length, dBeispiel = schnitt(beispiel.map(x => x.R === undefined ? x.V : 0)), kBeispiel = schnitt(beispiel.filter(x => 'V' in x && 'R' in x).map(x => x.V - x.R)); pruefeListe([beispiel.length, kBeispiel], [r[4].n, 0], 'Gegenbeispiel');
  for (const [was, x] of [['Lauf', `actions/runs/${e.lauf}) auf \`${e.commit}\`, 21:35 Uhr MEZ, ein Job von 17 Sekunden`], ['Niveau', `ohne den Teil zwar von ${plus(niveau.heute, 2)} auf ${plus(niveau.weggelassen, 2)}.`], ['Verschiebung', `durch die Verschiebung aber nur um ${mitCi(r[4].verschoben)}.`], ['Zeitpunkt 80', `bei Zeitpunkt 80 wirklich ${plus(100 * r[1].ersetzt.wert)}, gälte das Sicherheitskriterium in der Messung schon deshalb in rund ${prozent(phi(-100 * r[1].ersetzt.wert / fehler[0] - Z95))} der Fälle als verletzt`],
    ['Verbindungspaare', `Von den ${tausend(alle)} Paaren sind ${v} Verbindungspaare, das sind ${anteil(v, alle)}.`], ['Anteil', `Die ${anteil(v, alle)} zählen jedes Paar gleich, D₂₀₀ zählt jede Entscheidung gleich, und K beruht nur auf den ${beide} Entscheidungen mit beiden Paararten.`], ['Gegenbeispiel', `${nurV} Entscheidungen haben ausschließlich Verbindungspaare (${h.mit.V} − ${beide}). Steigt die Trefferquote nur dort, und zwar um je 100 Prozentpunkte, ist D₂₀₀ ${plus(100 * dBeispiel)} und K null.`],
    ['Grenze', 'Die Grenze von 400 war vorab festgelegt und bleibt.'], ['Obergrenze', `Ist K in Wahrheit ${k80(beide, 35)} Punkte groß, D₂₀₀ aber nur 1, trifft Frage 1 nur in rund ${prozent(phi(1 / se1 - Z95))} der Fälle zu, Frage 3 also höchstens so oft.`], ['Annahme', 'Frage 3 weiter mit der Annahme aus §7 (35 Punkte je Entscheidung).'], ['K_verb', `Mit 35 bis 39 Punkten Streuung wird erst ein Unterschied von ${k80(h.mit.K_verb, 35)} bis ${k80(h.mit.K_verb, 39)} Punkten in 80 % der Fälle erkannt.`]]) da(was, x);
  /* Aussagen ohne Zahl: D und Rest bei 200 über null, vorher D überall unter null und nirgends nachgewiesen, K_verb mit den wenigsten Entscheidungen */
  pruefeListe([d200.ci[0] > 0, r[4].rest.ci[0] > 0, r[4].verschoben.ci[0] < 0, r.slice(1, 4).map(x => x.ersetzt.wert < 0 && x.ersetzt.ci[1] > 0), h.mit.K_verb < Math.min(beide, h.mit.K_lose)], [true, true, true, [true, true, true], true], 'Aussagen im Text');
});

laufeTests('Eigene Freiheiten: Vorzählung').then(ok => { fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
