// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Paartabelle B(0) gegen W(11) (docs/aufgabe-rohflaeche-vorabfestlegung.md, Nachtrag 3). Keine Auszählung über das Archiv:
   Die Rechnung über die 2 137 Fälle läuft nur in GitHub Actions.

   1. Vier-Felder-Tafel und Überschneidung an Attrappen, jedes Feld mit einer anderen Zahl: Ein Vertauschen fällt auf. Dazu
      McNemar bei leerer Diskordanz und ein neu entstehendes falsches Ende.
   2. Aufteilung je Farbe, ungleich besetzt.
   3. Ein vollständig gültiger künstlicher Datensatz: 2 137 erfundene Fälle, die jede Gegenprobe an Nachtrag 2 erfüllen. Tafel,
      Überschneidung, Farben und Bericht gegen vorgerechnete Werte. Seine Paarzahlen sind frei gewählt und sagen nichts über
      das Archiv.
   4. Jede Gegenprobe einzeln verletzt, an diesem Datensatz: jeder Sollwert um eins verschoben, und die Daten so verändert, dass
      genau die genannten Prüfungen fallen. Verlangt wird jeweils die genaue Liste der Abweichungen.
   5. Die Zusage aus §4: Bei einer Abweichung fehlen masse, tafel, verhindert und farben im Ergebnisobjekt ganz; keine
      Prüfungsbezeichnung trägt eine Ziffer; jeder genannte Erwartungswert steht in SOLL; und zwei ungültige Eingaben mit
      verschiedenen gemessenen Werten ergeben denselben Bericht.
   6. Unlesbare Eingabe: je eine Ungültigkeit mit Bericht statt eines Programmabbruchs. Die Befehlszeile läuft an einer Kopie des
      Werkzeugs ohne das echte Archiv, damit dieser Test nie die Archivrechnung ausführt (Nachtrag 3 §7).
   7. Die echte Eingabe wird nur auf Lesbarkeit und Prüfsumme geprüft, nicht gerechnet.

   Aufruf:  node tests/aufgabe-rohflaeche-paare.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const P = require('../auswertung/aufgabe-rohflaeche/paare.js');
const B = require('../auswertung/aufgabebremse/lauf.js');
const wurzel = path.join(__dirname, '..');
const gleich = (ist, soll, was) => pruefeGleich(JSON.stringify(ist), JSON.stringify(soll), was);
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'paare-'));

/* ── Attrappen. vorschau steuert B(0), serie steuert W(11). ── */
const e = (mc, farbe, serie, vorschau, roh = vorschau) => ({mc, farbe, stelle: 'Q', serie, vorschau, roh});
const partie = (seed, farbe, gewinner, eintraege, zuege = 400) =>
  ({seed, farbe, gewinner, zuege, nurDurchKomi: false, eintraege});
/* Serie von 5 bis `bis` mit fester Vorschau; so lässt sich jedes Feld der Tafel stellen. */
const reihe = (farbe, vorschau, bis = 12) =>
  Array.from({length: bis - 4}, (_, i) => e(200 + 2 * i, farbe, 5 + i, vorschau));
const unter = faelle => Object.fromEntries(Object.entries(P.REGELN).map(([n, r]) => [n, B.unter(faelle, r)]));
const masse = paare => Object.fromEntries(Object.entries(paare).map(([n, p]) => [n, B.masse(p)]));

const mal = (n, f) => Array.from({length: n}, f);

test('Vier-Felder-Tafel: jedes Feld mit einer anderen Zahl, Randsummen, p bei leerer Diskordanz', () => {
  /* W gibt auf und gewinnt → falsch, wenn die Regel aufgibt. vorschau −9 ≤ 0: B(0) gibt sofort auf.
     Serie bis 12: W(11) gibt bei Serie 11 auf. Serie nur bis 7: W(11) gibt nie auf. */
  const beide  = () => partie(1, 'W', 'W', reihe('W', -9));
  const nurB0  = () => partie(2, 'W', 'W', reihe('W', -9, 7));
  const nurW11 = () => partie(3, 'W', 'W', reihe('W', 3));     /* vorschau > 0: B(0) schweigt */
  const keine  = () => partie(4, 'W', 'S', reihe('W', -9));     /* S gewinnt: keine Regel liegt falsch */
  const faelle = [...mal(5, beide), ...mal(3, nurB0), ...mal(1, nurW11), ...mal(2, keine)], p = unter(faelle), m = masse(p);
  const t = P.tafel(p['B(0)'], p['W(11)']);
  gleich([t.beide, t.nurA, t.nurB, t.keine], [5, 3, 1, 2], 'beide, nur B(0), nur W(11), keine');
  gleich([m['B(0)'].falsch, m['W(11)'].falsch], [8, 6], 'Randsummen B(0) und W(11)');
  pruefeGleich(t.p, 0.625, 'exakter McNemar-Test bei 3 zu 1');
  const pz = unter([beide(), keine()]);
  pruefeGleich(P.tafel(pz['B(0)'], pz['W(11)']).p, 1, 'p = 1 bei leerer Diskordanz');
});

test('Überschneidung der verhinderten Fehlaufgaben: jedes Feld mit einer anderen Zahl, vertauschte Regeln fallen auf', () => {
  const beide  = () => partie(1, 'W', 'W', reihe('W', 3, 7));   /* keine Regel gibt auf → beide verhindern */
  const nurB0  = () => partie(2, 'W', 'W', reihe('W', 3));       /* B(0) schweigt, W(11) gibt auf */
  const nurW11 = () => partie(3, 'W', 'W', reihe('W', -9, 7));   /* B(0) gibt auf, W(11) schweigt */
  const keine  = () => partie(4, 'W', 'W', reihe('W', -9));      /* beide geben auf */
  /* Heute richtig (S gewinnt), aber nach der Sperre gibt S zu Unrecht auf → neues falsches Ende. Beim ersten nur unter B(0),
     beim zweiten unter beiden Regeln. */
  const neuB0 = () => partie(5, 'W', 'S', [e(200, 'W', 5, 3), e(202, 'S', 5, -9)]);
  const neuBeide = () => partie(6, 'W', 'S', [e(200, 'W', 5, 3), e(202, 'S', 11, -9)]);
  const faelle = [...mal(1, beide), ...mal(4, nurB0), ...mal(2, nurW11), ...mal(3, keine), ...mal(2, neuB0), neuBeide()], p = unter(faelle);
  const v = P.verhindert(p['heute'], p['B(0)'], p['W(11)']);
  gleich([v.heuteFalsch, v.beide, v.nurA, v.nurB, v.keine], [10, 1, 4, 2, 3], 'heute falsch, beide, nur B(0), nur W(11), keine');
  gleich([v.neuA, v.neuB], [3, 1], 'neue falsche Enden bei B(0) und W(11)');
  const u = P.verhindert(p['heute'], p['W(11)'], p['B(0)']);
  gleich([u.beide, u.nurA, u.nurB, u.keine, u.neuA, u.neuB], [1, 2, 4, 3, 1, 3], 'vertauschte Regeln ergeben andere Zahlen');
  pruefe(P.neueZahlen(faelle, p, masse(p)).stimmt.includes('keine neu entstandenen falschen Enden'),
         'neue falsche Enden machen den Lauf ungültig');
});

test('Je Farbe: ungleich viele Fälle und ungleich viele falsche Enden, Vertauschen fällt auf', () => {
  /* Schwarz: drei Fälle, zwei davon falsch. Weiß: ein Fall, falsch. Beide Kennzahlen unterscheiden sich,
     ein vertauschter Farbfilter kippt darum den Test. */
  const faelle = [partie(1, 'S', 'S', reihe('S', -9)), partie(2, 'S', 'S', reihe('S', -9)),
                  partie(3, 'S', 'W', reihe('S', -9)), partie(4, 'W', 'W', reihe('W', -9))];
  const p = unter(faelle), m = masse(p), neu = P.neueZahlen(faelle, p, m);
  gleich(neu.stimmt, [], 'Attrappen sind in sich stimmig');
  pruefeGleich(neu.farben.S.n, 3, 'drei Fälle bei Schwarz');
  pruefeGleich(neu.farben.W.n, 1, 'ein Fall bei Weiß');
  pruefeGleich(neu.farben.S.masse['heute'].falsch, 2, 'zwei falsche Enden bei Schwarz');
  pruefeGleich(neu.farben.W.masse['heute'].falsch, 1, 'eines bei Weiß');
  pruefeGleich(neu.farben.S.farbe, 'S', 'die Zeile nennt ihre Farbe');
  pruefeGleich(neu.farben.W.farbe, 'W', 'die Zeile nennt ihre Farbe');
  pruefeGleich(neu.farben.S.n + neu.farben.W.n, faelle.length, 'beide Farben zusammen ergeben die Fallzahl');
  pruefeGleich(neu.farben.S.masse['heute'].falsch + neu.farben.W.masse['heute'].falsch, m['heute'].falsch,
               'beide Farben zusammen ergeben die falschen Enden');
});

/* ── Vollständig gültiger künstlicher Datensatz ──────────────────────────────
   Erfundene Fälle, so gewählt, dass sie jede in Nachtrag 2 gedruckte Zahl treffen. Die Paare B(0) gegen W(11) bindet keine
   Gegenprobe; hier sind sie frei gewählt und kein Hinweis auf das Archiv.
   Ein Fall nennt je Regel die zusätzlichen Halbzüge bis zur Aufgabe; fehlt eine Regel, gibt sie nie auf. */
const ZEILEN = [   /* heute falsche Enden: [Name R/W/B, Anzahl, davon Schwarz, davon nur durch Komi gewonnen] */
  ['R/12/B', 95, 40, 30], ['R/12/-', 12, 3, 0], ['R/11/B', 10, 4, 0], ['R/11/-', 1, 0, 0], ['R/-/B', 30, 10, 6], ['R/-/-', 5, 1, 0],
  ['-/12/B', 18, 5, 16], ['-/12/-', 23, 9, 0], ['-/11/B', 2, 1, 2], ['-/11/-', 2, 0, 0], ['-/-/B', 36, 12, 20], ['-/-/-', 17, 6, 0]];
const stufen = (...bl) => bl.flatMap(([n, v]) => mal(n, () => v));
const KOSTEN = {   /* Aufwand der 1 886 berechtigten Aufgaben, aufsteigend */
  B: stufen([1870, 0], [15, 176], [1, 188]), W11: stufen([1490, 0], [1, 26], [180, 60], [27, 68], [188, 200]),
  W12: stufen([1393, 0], [1, 38], [246, 60], [58, 76], [188, 200]), R: stufen([1539, 0], [54, 60], [105, 82], [188, 200])};
function plan() {
  const falsch = ZEILEN.flatMap(([zeile, n, schwarz, komi]) => mal(n, (_, i) => {
    const [r, w, b] = zeile.split('/'), farbe = i < schwarz ? 'S' : 'W', ab = {};
    if (r !== '-') ab.R = 0;
    if (w !== '-') ab.W11 = 0;
    if (w === '12') ab.W12 = 0;
    if (b !== '-') ab.B = 0;
    return {zeile, farbe, gewinner: farbe, ab, komi: i < komi};
  }));
  const berechtigt = mal(1886, (_, i) => ({zeile: 'berechtigt', farbe: i % 3 ? 'W' : 'S', gewinner: i % 3 ? 'S' : 'W', komi: false,
    ab: {B: KOSTEN.B[i], W11: KOSTEN.W11[i], W12: KOSTEN.W12[i], R: KOSTEN.R[i]}}));
  return {falsch, berechtigt};
}
function alsFall(x, i) {
  const ab = k => x.ab[k] === undefined ? Infinity : x.ab[k];
  const zeiten = [...new Set([0, ...Object.values(x.ab)])].sort((a, b) => a - b);
  const eintraege = zeiten.map(z => e(200 + z, x.farbe, z >= ab('W12') ? 12 : z >= ab('W11') ? 11 : 5, z >= ab('B') ? -9 : 9, z >= ab('R') ? -30 : -10));
  return {...partie(i, x.farbe, x.gewinner, [...eintraege, ...(x.danach || [])]), nurDurchKomi: x.komi};
}
/* aendere bekommt den Plan und verändert ihn; rechne liefert die Abweichungen als [Regel, Prüfung]. */
const kuenstlich = (aendere = () => {}) => { const p = plan(); aendere(p); return [...p.falsch, ...p.berechtigt].map(alsFall); };
const eingabe = faelle => ({faelle, sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null});
const GUELTIG = kuenstlich();
const liste = a => a.abweichungen.map(x => [x.regel, x.pruefung]);

test('Gültiger künstlicher Datensatz: Tafel, Überschneidung und Farben wie vorgerechnet', () => {
  const a = P.auswerten(eingabe(GUELTIG), {commit: 'b'.repeat(40)});
  gleich(liste(a), [], 'keine Abweichung');
  pruefeGleich(a.gueltig, true, 'gültig');
  const t = x => [x.beide, x.nurA, x.nurB, x.keine], nah = (ist, soll, was) => pruefe(Math.abs(ist - soll) < 1e-9, `${was}: ${ist}`);
  gleich(t(a.tafel), [125, 66, 38, 1908], 'Tafel');
  gleich([...t(a.verhindert), a.verhindert.heuteFalsch, a.verhindert.neuA, a.verhindert.neuB], [22, 38, 66, 125, 251, 0, 0], 'Überschneidung');
  gleich([a.farben.S.n, ...t(a.farben.S.tafel), ...t(a.farben.S.verhindert)], [720, 50, 22, 12, 636, 7, 12, 22, 50], 'Schwarz');
  gleich([a.farben.W.n, ...t(a.farben.W.tafel), ...t(a.farben.W.verhindert)], [1417, 75, 44, 26, 1272, 15, 26, 44, 75], 'Weiß');
  nah(a.tafel.p, 0.007799616184889367, 'p gesamt'); nah(a.farben.S.tafel.p, 0.12144948495551944, 'p Schwarz'); nah(a.farben.W.tafel.p, 0.04139142867391546, 'p Weiß');
});

test('Gültiger Bericht: jede Zahl steht in der richtigen Zeile und Spalte', () => {
  const md = P.bericht(P.auswerten(eingabe(GUELTIG), {commit: 'b'.repeat(40)}));
  for (const z of ['| **B(0) falsch** | 125 | 66 | 191 |', '| **B(0) richtig** | 38 | 1908 | 1946 |', '| **Summe** | 163 | 1974 | 2137 |',
    'nur B(0) falsch 66, nur W(11) falsch 38. Exakter McNemar-Test, zweiseitig: p = 0.0078.', 'Von den 251 heute falschen Enden verhindern:',
    '| beide Regeln | 22 | 8.8 % |', '| nur B(0) | 38 | 15.1 % |', '| nur W(11) | 66 | 26.3 % |', '| keine von beiden | 125 | 49.8 % |',
    '| Schwarz gibt auf | 720 | 91 | 72 | 62 | 22 | 12 | 0.1214 |', '| Weiß gibt auf | 1417 | 160 | 119 | 101 | 44 | 26 | 0.0414 |',
    '| Schwarz gibt auf | 629 | 1.4 | 26.73 | 5 | 72 |', '| Weiß gibt auf | 1257 | 1.55 | 26.61 | 11 | 143 |',
    '| Schwarz gibt auf | 7 | 12 | 22 | 50 |', '| Weiß gibt auf | 15 | 26 | 44 | 75 |'])
    pruefeGleich(md.split(z).length - 1, 1, `genau einmal: ${z}`);
  pruefe(!md.includes('KEIN URTEIL'), 'kein KEIN URTEIL');
});

test('Jeder Sollwert einzeln verschoben: genau die zugehörige Prüfung fällt', () => {
  const NAMEN = {falsch: 'falsche Enden', mittel: 'Aufwand im Mittel', p90: 'neunzigstes Perzentil des Aufwands', lang: 'lange Fälle'};
  const REGELN = ['heute', 'B(0)', 'W(11)', 'R(25)', 'W(12)'];
  const faelle = [   /* [Objekt, Schlüssel, erwartete Abweichungen] */
    [P.SOLL, 'faelle', [[null, 'Fallzahl']]],
    [P.SOLL, 'berechtigte', REGELN.map(r => [r, 'berechtigte Aufgaben'])],
    [P.SOLL, 'falschGegner', REGELN.map(r => [r, 'falsche Enden durch Aufgabe des Gegners'])],
    ...REGELN.flatMap(r => Object.entries(NAMEN).map(([k, name]) => [P.SOLL.regeln[r], k, [[r, name]]])),
    ...['R(25)/heute', 'R(25)/W(11)', 'R(25)/W(12)', 'B(0)/R(25)'].flatMap(k => [
      [P.SOLL.paare[k], 0, [[k, 'diskordante Paare, nur die erste Regel falsch']]], [P.SOLL.paare[k], 1, [[k, 'diskordante Paare, nur die zweite Regel falsch']]]]),
    [P.SOLL.komi, 'n', [[null, 'nur durch Komi gewonnene Fälle']]],
    ...['R(25)', 'W(11)', 'W(12)'].map(r => [P.SOLL.komi, r, [[r, 'nur durch Komi gewonnene Fälle, falsche Enden']]])];
  const zaehle = x => typeof x === 'number' ? 1 : Object.values(x).reduce((n, y) => n + zaehle(y), 0);
  pruefeGleich(faelle.length, zaehle(P.SOLL), 'jeder Sollwert kommt genau einmal dran');
  for (const [o, k, soll] of faelle) {
    const vorher = o[k];
    let a;
    try { o[k] = vorher + 1; a = P.auswerten(eingabe(GUELTIG)); } finally { o[k] = vorher; }
    gleich(liste(a), soll, `${soll[0][0] || 'gesamt'}, ${soll[0][1]}`);
    pruefe(!a.gueltig && a.masse === undefined && a.tafel === undefined, 'ungültig und ohne Zahlen');
  }
  gleich(liste(P.auswerten(eingabe(GUELTIG))), [], 'danach wieder gültig');
});

test('Daten einzeln verletzt: genau die genannten Prüfungen fallen', () => {
  const PAAR = ['diskordante Paare, nur die erste Regel falsch', 'diskordante Paare, nur die zweite Regel falsch'];
  const KOMI = 'nur durch Komi gewonnene Fälle';
  const nimm = (p, zeile, komi = false) => p.falsch.find(x => x.zeile === zeile && x.komi === komi && !x.benutzt && (x.benutzt = true));
  const tausche = (feld, a, b) => p => { const x = nimm(p, a), y = nimm(p, b), h = x.ab[feld]; x.ab[feld] = y.ab[feld]; y.ab[feld] = h;
    for (const q of [x, y]) if (q.ab[feld] === undefined) delete q.ab[feld]; };
  const flagge = (von, nach) => p => { nimm(p, von, true).komi = false; nimm(p, nach).komi = true; };
  for (const [name, aendere, soll] of [
    ['Aufwand allein', p => { p.berechtigt[1490].ab.W11 = 60; }, [['W(11)', 'Aufwand im Mittel']]],
    ['90. Perzentil allein, Mittel ausgeglichen', p => { for (let i = 1671; i < 1698; i++) p.berechtigt[i].ab.W11 = 66; p.berechtigt[1489].ab.W11 = 54; }, [['W(11)', 'neunzigstes Perzentil des Aufwands']]],
    ['lange Fälle allein: 62 statt 60', p => { p.berechtigt[1670].ab.W11 = 62; }, [['W(11)', 'lange Fälle']]],
    ['falsches Ende durch den Gegner, Gesamtzahl ausgeglichen', p => { const x = p.berechtigt[0]; delete x.ab.B; x.danach = [e(201, x.gewinner, 5, -9)]; delete nimm(p, '-/-/B').ab.B; },
      [['B(0)', 'falsche Enden durch Aufgabe des Gegners']]],
    ['Paare R(25) gegen W(11)', tausche('R', 'R/11/B', '-/-/B'), PAAR.map(x => ['R(25)/W(11)', x])],
    ['Paare R(25) gegen W(12)', tausche('R', 'R/12/-', '-/11/-'), PAAR.map(x => ['R(25)/W(12)', x])],
    ['Paare B(0) gegen R(25)', tausche('B', 'R/12/B', '-/12/-'), PAAR.map(x => ['B(0)/R(25)', x])],
    ['ein Fall zu viel nur durch Komi', p => { nimm(p, '-/-/-').komi = true; }, [[null, KOMI]]],
    ['ein Komi-Fall war heute richtig', p => { nimm(p, '-/-/B', true).komi = false; p.berechtigt[0].komi = true; }, [[null, KOMI + ', heute alle falsch']]],
    ['Komi-Fälle unter R(25)', flagge('-/-/B', 'R/-/B'), [['R(25)', KOMI + ', falsche Enden']]],
    ['Komi-Fälle unter W(11)', flagge('-/11/B', '-/-/-'), [['W(11)', KOMI + ', falsche Enden']]],
    ['Komi-Fälle unter W(12)', flagge('-/12/B', '-/11/-'), [['W(12)', KOMI + ', falsche Enden']]],
    ['ein Fall fehlt', p => { p.falsch.splice(p.falsch.findIndex(x => x.zeile === '-/-/-'), 1); }, [[null, 'Fallzahl'], ['heute', 'falsche Enden'], ['R(25)/heute', PAAR[1]]]],
    ['unbekannte Farbe bei berechtigter Aufgabe', p => { p.berechtigt[0].farbe = 'X'; }, [[null, 'Summe beider Farben']]],
    ['unbekannte Farbe bei falschem Ende', p => { const x = nimm(p, '-/-/-'); x.farbe = x.gewinner = 'X'; }, [[null, 'Summe beider Farben'], [null, 'Summe der falschen Enden über beide Farben']]]]) {
    const a = P.auswerten(eingabe(kuenstlich(aendere)));
    gleich(liste(a), soll, name);
    gleich(Object.keys(a).sort(), ['abweichungen', 'commit', 'eingabe', 'gueltig'], `${name}: keine Zahlen`);
  }
  gleich(liste(P.auswerten({...eingabe(GUELTIG), sha: 'a'.repeat(64)})), [[null, 'Prüfsumme der Eingabe']], 'falsche Prüfsumme allein genügt');
  /* Zwei Stimmigkeitsprüfungen kann keine Eingabe verletzen, weil Tafel und Randsummen aus denselben Paaren kommen; darum direkt. */
  const p = unter(GUELTIG), m = masse(p), stimmt = (f, mm) => P.neueZahlen(f, p, mm).stimmt;
  gleich(stimmt(GUELTIG, {...m, 'B(0)': {...m['B(0)'], falsch: 190}}), ['Randsummen der neuen Tafel'], 'Randsumme B(0)');
  gleich(stimmt(GUELTIG, {...m, 'W(11)': {...m['W(11)'], falsch: 162}}), ['Randsummen der neuen Tafel'], 'Randsumme W(11)');
  gleich(stimmt([...GUELTIG, kuenstlich()[2136]], m), ['Summe über alle Felder der neuen Tafel'], 'Summe über alle Felder');
});

test('§4: bei einer Abweichung fehlen die gerechneten Felder ganz, in Bericht wie ergebnis.json', () => {
  const ein = {faelle: [partie(1, 'W', 'W', reihe('W', -9))], sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null};
  const a = P.auswerten(ein);
  pruefe(!a.gueltig, 'Attrappen erfüllen das Soll aus Nachtrag 2 nicht');
  gleich(Object.keys(a).sort(), ['abweichungen', 'commit', 'eingabe', 'gueltig'], 'nur die vier erlaubten Felder');
  for (const k of ['masse', 'tafel', 'verhindert', 'farben', 'n'])
    pruefeGleich(a[k], undefined, `${k} fehlt im Ergebnisobjekt`);
  const roh = JSON.stringify(a);
  for (const k of ['masse', 'tafel', 'verhindert', 'farben', 'nurA', 'nurB', 'beide', 'heuteFalsch'])
    pruefe(!roh.includes(k), `${k} steht nirgends in ergebnis.json`);
  const md = P.bericht(a);
  pruefe(md.includes('KEIN URTEIL'), 'Bericht nennt KEIN URTEIL');
  for (const s of ['## Vier-Felder-Tafel', '## Überschneidung', '## Je Farbe', 'p = ', '| **B(0)'])
    pruefe(!md.includes(s), `der ungültige Bericht enthält „${s}“ nicht`);
});

test('§4: keine Prüfungsbezeichnung trägt eine Ziffer, jeder Erwartungswert steht in SOLL', () => {
  const zahlen = new Set();
  (function sammle(x) {
    if (typeof x === 'number') zahlen.add(x);
    else if (x && typeof x === 'object') Object.values(x).forEach(sammle);
  })(P.SOLL);
  const faelle = [partie(1, 'W', 'W', reihe('W', -9)), partie(2, 'S', 'S', reihe('S', 3))];
  const a = P.auswerten({faelle, sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null});
  pruefe(a.abweichungen.length > 0, 'es gibt Abweichungen zu prüfen');
  for (const x of a.abweichungen) {
    pruefe(!/[0-9]/.test(x.pruefung), `Prüfung ohne Ziffer: „${x.pruefung}“`);
    if (x.erwartet !== null) pruefe(zahlen.has(x.erwartet), `Erwartungswert aus SOLL: ${x.pruefung}`);
  }
});

test('§4: zwei ungültige Eingaben mit verschiedenen gemessenen Werten ergeben denselben Bericht', () => {
  const eins  = [partie(1, 'W', 'W', reihe('W', -9))];
  const zwei  = [partie(1, 'W', 'W', reihe('W', -9)), partie(2, 'W', 'W', reihe('W', -9))];
  const mach = f => P.bericht(P.auswerten({faelle: f, sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null}));
  pruefeGleich(masse(unter(eins))['heute'].falsch !== masse(unter(zwei))['heute'].falsch, true,
               'die gemessenen Werte unterscheiden sich wirklich');
  pruefeGleich(mach(eins), mach(zwei), 'die Berichte sind gleich, also ist keine gemessene Zahl durchgesickert');
});

test('Unlesbare Eingabe: Ungültigkeit mit Bericht statt Programmabbruch', () => {
  const fehlt = path.join(ordner, 'gibtesnicht.json.gz');
  pruefeGleich(P.liesFaelle(fehlt).fehler, 'Eingabe nicht lesbar', 'fehlende Datei');
  const kaputt = path.join(ordner, 'kaputt.json.gz');
  fs.writeFileSync(kaputt, Buffer.from('keine gzip-Daten'));
  pruefeGleich(P.liesFaelle(kaputt).fehler, 'Eingabe nicht entpackbar', 'beschädigtes gzip');
  const kleber = path.join(ordner, 'kleber.json.gz');
  fs.writeFileSync(kleber, zlib.gzipSync(Buffer.from('{kein json')));
  pruefeGleich(P.liesFaelle(kleber).fehler, 'Eingabe kein gültiges JSON', 'kein gültiges JSON');
  for (const pfad of [fehlt, kaputt, kleber]) {
    const a = P.auswerten(P.liesFaelle(pfad));
    pruefe(!a.gueltig, 'ungültig');
    pruefe(P.bericht(a).includes('KEIN URTEIL'), 'Bericht statt Abbruch');
    pruefe(a.abweichungen.every(x => !/[0-9]/.test(x.pruefung)), 'auch hier keine Ziffer in der Prüfung');
  }
  for (const [name, faelle] of [['leere Liste', []], ['Objekt statt Liste', {}], ['null', null]])
    gleich(liste(P.auswerten(eingabe(faelle))), [[null, 'Eingabe ist keine nichtleere Liste von Fällen']], name);
  /* Eine Liste mit einem unbrauchbaren Fall wirft in ende(); auch das ist eine Ungültigkeit. */
  const murks = P.auswerten({faelle: [{seed: 1, farbe: 'W', gewinner: 'W', zuege: 9}], sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null});
  pruefe(!murks.gueltig, 'Fall ohne eintraege: ungültig');
  pruefe(murks.abweichungen.some(x => /auswertbar/.test(x.pruefung)), 'und benannt');
});

test('Befehlszeile: Exit 1 mit beiden Dateien bei fehlender, beschädigter und fremder Eingabe, Exit 0 bei gültiger, Exit 2 beim Aufruffehler', () => {
  /* Das Werkzeug sucht das Archiv relativ zu seinem eigenen Ort. Es läuft darum als Kopie in einem Wegwerfordner ohne das
     echte Archiv; im Repo gestartet, würde dieser Test die Archivrechnung ausführen, und die gehört nur in den Workflow. */
  const kopie = path.join(ordner, 'kopie'), werkzeug = path.join(kopie, 'auswertung', 'aufgabe-rohflaeche', 'paare.js');
  for (const d of [['aufgabe-rohflaeche', 'paare.js'], ['aufgabebremse', 'lauf.js']]) {
    fs.mkdirSync(path.join(kopie, 'auswertung', d[0]), {recursive: true});
    fs.copyFileSync(path.join(wurzel, 'auswertung', ...d), path.join(kopie, 'auswertung', ...d));
  }
  const archiv = path.join(kopie, P.EINGABE[0]), daten = zlib.gzipSync(JSON.stringify(GUELTIG));
  const starte = (...arg) => spawnSync(process.execPath, [werkzeug, ...arg], {encoding: 'utf8'});
  for (const [name, grund, stelle] of [
    ['fehlt', 'Eingabe nicht lesbar', () => {}],
    ['kaputt', 'Eingabe nicht entpackbar', () => { fs.mkdirSync(path.dirname(archiv), {recursive: true}); fs.writeFileSync(archiv, 'keine gzip-Daten'); }],
    ['fremd', 'Prüfsumme der Eingabe', () => fs.writeFileSync(archiv, daten)]]) {
    stelle();
    const aus = path.join(ordner, 'lauf-' + name), r = starte('bericht', '--commit', 'a'.repeat(40), '--aus', aus);
    pruefeGleich(r.status, 1, `${name}: Exit 1`);
    pruefeGleich(r.stderr, '', `${name}: kein Programmabbruch`);
    const md = fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8'), j = JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8'));
    pruefe(md.includes('KEIN URTEIL') && md.includes(grund), `${name}: bericht.md nennt den Grund`);
    gleich(Object.keys(j).sort(), ['abweichungen', 'commit', 'eingabe', 'gueltig'], `${name}: ergebnis.json trägt nur die vier erlaubten Felder`);
    pruefeGleich(j.gueltig, false, `${name}: ungültig`);
  }
  /* Gültiger Weg: dieselbe Kopie, nur mit der Prüfsumme des künstlichen Datensatzes. */
  const quelle = fs.readFileSync(werkzeug, 'utf8');
  pruefeGleich(quelle.split(P.EINGABE[1]).length, 2, 'die Prüfsumme steht genau einmal im Werkzeug');
  fs.writeFileSync(werkzeug, quelle.replace(P.EINGABE[1], crypto.createHash('sha256').update(daten).digest('hex')));
  const aus = path.join(ordner, 'lauf-gueltig'), r = starte('bericht', '--commit', 'a'.repeat(40), '--aus', aus);
  pruefeGleich(r.status, 0, 'gültig: Exit 0');
  pruefeGleich(JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8')).tafel.nurA, 66, 'gültig: ergebnis.json trägt die Tafel');
  pruefe(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8').includes('| **B(0) falsch** | 125 | 66 | 191 |'), 'gültig: bericht.md trägt die Tafel');
  pruefeGleich(starte('bericht').status, 2, 'Aufruffehler ergibt Exit 2');
});

test('Die echte Eingabe liegt vor und trägt die Prüfsumme aus Nachtrag 2', () => {
  const ein = P.liesFaelle();
  pruefeGleich(ein.fehler, null, `${P.EINGABE[0]} lesbar`);
  pruefeGleich(ein.sha, P.EINGABE[1], 'Prüfsumme der Eingabe');
});

test('Das Werkzeug nennt keine neue Grenze: nur die in §3 festgelegten Regeln', () => {
  gleich(Object.values(P.REGELN).map(r => r.name), ['W(5)', 'B(0)', 'W(11)', 'R(25)', 'W(12)'], 'Regelnamen');
});

laufeTests('Paartabelle B(0) gegen W(11) (Werkzeug)')
  .then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
