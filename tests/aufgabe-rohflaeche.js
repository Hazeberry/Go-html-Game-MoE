// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Rohfläche als Aufgabebremse, Umsetzung (docs/aufgabe-rohflaeche-vorabfestlegung.md §9 Schritt 1). Kein Messlauf, nur Attrappen und kurze
   erzwungene Partien (70 Züge, 6 Simulationen) mit Seeds außerhalb von Messung und Probe.

   1. Regeln an Attrappen: Grenzwert der Rohfläche, Serie, Aufgabe des Gegners, Stelle S; ausgespielt gegen offen am Zuglimit.
   2. Fälle ohne Urteil: Haupt- und ungünstige Rechnungen, gegen alle denkbaren Ausgänge geprüft; Kosten als Mindestwert.
   3. Archivpartien: die vorab bekannten Zahlen aus §12. Alle sieben Urteile, die Grenzen (30 Halbzüge, ein Drittel, 2 Halbzüge über dem Abwarten), Stufe 2 nur nach Stufe 1.
   4. Messstand: Prüfsummen, sechs Anker, params_hash unabhängig nachgerechnet; Kopien ohne und mit Haken.
   5. Harness-Kopie: resignKomi 1 und Komi 7,5 bei jedem Aufruf der Engine, ausdrückliche 0 bricht ab. Stelle S: Weiß hinten, aber mit Komi
      vorn, ergibt keinen Eintrag, und die spätere Q-Aufgabe bleibt ein Fall; mit dem unveränderten Harness nicht.
   6. Die Regeln wirklich eingebaut enden genau dort, wo das Werkzeug es vorhersagt.
   7. Ein Lauf im Kleinen über `teil`: gültig, die Konsole nennt kein Ergebnis; jede Gültigkeitsregel aus §8 mit einer verfälschten Eingabe;
      ein ungültiger Bericht enthält keine Zahl zu den Regeln.
   8. Schiedsrichter: Nur eine gescheiterte Sitzung läuft erneut, höchstens einmal; Stand 0 bei Komi 7,5 gilt als gescheitert, bei Komi 0 nicht; hängende Sitzung endet. Workflow.

   Aufruf:  node tests/aufgabe-rohflaeche.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawn} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const L = require('../auswertung/aufgabe-rohflaeche/lauf.js');
const A = require('../auswertung/aufgabe-q/lauf.js');
const B = require('../auswertung/aufgabebremse/lauf.js');
const R = require('./resign-komi-stellungen');
const wurzel = path.join(__dirname, '..'), WERKZEUG = path.join(wurzel, 'auswertung', 'aufgabe-rohflaeche', 'lauf.js');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabe-rohflaeche-')), alt = path.join(ordner, 'alt');
const gleich = (ist, soll, was) => pruefeGleich(JSON.stringify(ist), JSON.stringify(soll), was);
const klon = x => JSON.parse(JSON.stringify(x));

/* ── Attrappen ── */
let nr = 0;
const e = (mc, serie, roh, mehr = {}) => ({mc, farbe: 'W', stelle: 'Q', serie, vorschau: roh, roh, ...mehr});
const fall = (gewinner, eintraege, mehr = {}) => ({seed: ++nr, farbe: 'W', gewinner, grund: gewinner ? null : 'GNU Go: kein Ergebnis', ende: 'regulaer', zuege: 400, nurDurchKomi: false, eintraege, ...mehr});
const kurz = x => `${x.art}/${x.farbe}/${x.mehr}`;
/* Sitzung von GNU Go */
const sitz = (stand, mehr = {}) => ({stand, brettOk: true, fehler: [], ...mehr}), KAPUTT = {stand: null, brettOk: false, fehler: ['Zeitüberschreitung']};
const viele = (n, f) => Array.from({length: n}, (_, i) => f(i));
/* Fehlaufgabe (Weiß gibt heute auf und gewinnt): welche Regeln sie ebenfalls falsch beenden */
const fehl = ({r = false, w11 = false, w12 = false} = {}) => fall('W', [e(100, 5, -1), ...(r ? [e(102, 6, -30)] : []), ...(w11 || w12 ? [e(110, 11, -1)] : []), ...(w12 ? [e(112, 12, -1)] : [])]);
/* berechtigte Aufgabe mit festem Aufwand je Regel */
const ber = (r, w11 = 20, w12 = 22) => {
  const an = new Map([[0, {serie: 5, roh: -1}]]), setze = (d, x) => an.set(d, {...(an.get(d) || {serie: d < w11 ? 5 : d < w12 ? 11 : 12, roh: -1}), ...x});
  setze(w11, {serie: 11}); setze(w12, {serie: 12}); setze(r, {roh: -30});
  return fall('S', [...an].sort((a, b) => a[0] - b[0]).map(([d, x]) => e(100 + d, x.serie, x.roh)));
};

test('Regeln: R(25) gibt bei genau −25 auf, −24,5 sperrt und wird neu geprüft; W(11) und W(12) nach Serie; Stelle S und der Gegner gelten für alle', () => {
  const p = fall('S', [e(201, 5, -24.5), e(203, 6, -24.5), e(205, 7, -25), e(213, 11, -40), e(215, 12, -40)]);
  gleich([L.HEUTE, L.R25, L.W11, L.W12].map(r => kurz(L.lage(p, r))), ['Q/W/0', 'Q/W/4', 'Q/W/12', 'Q/W/14'], 'Ende je Regel');
  gleich([L.HEUTE, L.R25, L.W11, L.W12, ...L.NEBEN].map(r => r.name), ['W(5)', 'R(25)', 'W(11)', 'W(12)', 'B(35)', 'B(0)', 'R(27)'], 'festgelegte Regeln');
  const s = fall('S', [e(201, 5, -1), {mc: 210, farbe: 'S', stelle: 'S', serie: 3, vorschau: -9, roh: -9}, e(213, 11, -40)]);
  for (const r of [L.R25, L.W11, L.W12]) gleich(kurz(L.lage(s, r)), 'S/S/9', `${r.name}: strukturelle Aufgabe des Gegners`);
  const u = L.vergleich([s], L.R25, L.HEUTE).haupt; gleich([u.a, u.b], [1, 0], 'falsche Aufgabe des Gegners zählt');
});
test('Dieselbe Partie ohne Aufgabe der Regel: mit zwei Pässen ausgespielt, am Zuglimit offen', () => {
  const eintraege = [e(201, 5, -1)];
  gleich(kurz(L.lage(fall(null, eintraege), L.R25)), 'ausgespielt/null/199', 'regulär beendet');
  gleich(kurz(L.lage(fall(null, eintraege, {ende: 'zuglimit', zuege: 600}), L.R25)), 'offen/null/399', 'abgeschnitten');
  gleich(kurz(L.lage(fall(null, eintraege, {ende: 'zuglimit', zuege: 600}), L.HEUTE)), 'Q/W/0', 'heute ist nie offen');
  const f = n => [...Array(n).fill({idx: 3}), {idx: -1}, {idx: -1}];
  gleich([L.endeArt(f(598), 600), L.endeArt(f(300), 600), L.endeArt(Array(600).fill({idx: 3}), 600), L.endeArt([...Array(599).fill({idx: 3}), {idx: -1}], 600), L.endeArt(Array(300).fill({idx: 3}), 600)],
    ['regulaer', 'regulaer', 'zuglimit', 'zuglimit', 'abgeschnitten'], 'zwei Pässe genau bei Zug 600 sind regulär');
});

/* ── Fälle ohne Urteil ── */
test('Fälle ohne Urteil: Hauptrechnung ohne sie, ungünstige Rechnungen je Lage und Sieger', () => {
  const nurR = [e(100, 5, -1), e(102, 6, -30)], beide = [e(100, 5, -1), e(102, 6, -30), e(110, 11, -1), e(112, 12, -1)], keine = [e(100, 5, -1)], nurW = [e(100, 5, -1), e(110, 11, -1), e(112, 12, -1)];
  const z = x => [x.a, x.b, x.nurA, x.nurB], limit = {ende: 'zuglimit', zuege: 600};
  for (const [name, p, soll] of [
    ['Urteil fehlt, nur R gibt auf', fall(null, nurR), [[1, 0, 1, 0], [0, 0, 0, 0]]],
    ['Urteil fehlt, beide geben auf', fall(null, beide), [[0, 0, 0, 0], [0, 0, 0, 0]]],
    ['Urteil fehlt, keine gibt auf (ausgespielt)', fall(null, keine), [[0, 0, 0, 0], [0, 0, 0, 0]]],
    ['Zuglimit, keine gibt auf (beide offen)', fall(null, keine, limit), [[1, 0, 1, 0], [0, 1, 0, 1]]],
    ['Zuglimit, nur das Abwarten gibt auf', fall(null, nurW, limit), [[1, 0, 1, 0], [0, 1, 0, 1]]],
    ['Zuglimit, nur R gibt auf', fall(null, nurR, limit), [[1, 0, 1, 0], [0, 1, 0, 1]]]
  ]) {
    const v = L.vergleich([p], L.R25, L.W11);
    gleich(z(v.haupt), [0, 0, 0, 0], `${name}: fehlt in der Hauptrechnung`);
    gleich([z(v.gegenA), z(v.gegenB)], soll, `${name}: ungünstig für R(25), ungünstig für W(11)`);
  }
  const w = L.vergleich([fall(null, nurR)], L.R25, L.HEUTE, (x, y) => 3 * x - 2 * y).gegenA;
  gleich(z(w), [1, 1, 0, 0], 'Wirkung: beide falsch ist ungünstiger als beide richtig');
});
test('Ungünstige Rechnungen: kein denkbarer Ausgang der fehlenden Fälle ist schlechter (alle Ausgänge durchgezählt)', () => {
  let zufall = 7; const w = n => { zufall = (zufall * 1103515245 + 12345) % 2147483648; return Math.floor(zufall / 2147483648 * n); };
  for (let lauf = 0; lauf < 60; lauf++) {
    const faelle = viele(9, i => {
      const ein = [e(100, 5, -1)]; if (w(2)) ein.push(e(102, 6, -30)); if (w(2)) ein.push(e(105, 5, -30, {farbe: 'S'})); if (w(2)) ein.push(e(110, 11, -1));
      return fall(i < 5 ? 'SW'[w(2)] : null, ein, w(2) && i >= 5 ? {ende: 'zuglimit', zuege: 600} : {});
    });
    const v = L.vergleich(faelle, L.R25, L.W11), offen = faelle.filter(p => !p.gewinner);
    /* je fehlendem Fall: Sieger S oder W, dazu frei, wie eine offene Regel geendet hätte */
    const moeglich = offen.map(p => { const aus = []; for (const s of ['S', 'W']) for (const oa of [0, 1]) for (const ob of [0, 1]) {
      const f = (r, o) => { const l = L.lage(p, r); return l.art === 'offen' ? o : l.farbe === s ? 1 : 0; }; aus.push(f(L.R25, oa) - f(L.W11, ob)); } return aus; });
    const basis = v.haupt.a - v.haupt.b, max = moeglich.reduce((s, m) => s + Math.max(...m), basis), min = moeglich.reduce((s, m) => s + Math.min(...m), basis);
    gleich([v.gegenA.a - v.gegenA.b, v.gegenB.a - v.gegenB.b], [max, min], `Lauf ${lauf}`);
  }
});
test('Kosten: genau 30 hält ein, knapp darüber nicht; fehlende Fälle nur über 30; offene Fälle sind ein Mindestwert mit Spielraum', () => {
  let k = L.kosten([ber(10), ber(50), ber(30), fehl({r: true})], L.R25);
  gleich([k.haupt, k.gegen, k.mittel, k.offen, k.reserve], [true, true, 30, 0, null], 'genau 30, Fehlaufgabe zählt nicht');
  pruefeGleich(L.kosten([ber(10), ber(50), ber(31)], L.R25).haupt, false, '30,33 ist zu viel');
  k = L.kosten([ber(10), ber(20), {...ber(20), gewinner: null}, {...ber(60), gewinner: null}], L.R25);
  gleich([k.haupt, k.gegen, k.mittelGegen], [true, true, 30], 'fehlender Fall mit 20 bleibt weg, mit 60 zählt er');
  pruefeGleich(L.kosten([ber(10), ber(20), {...ber(61), gewinner: null}], L.R25).gegen, false, 'die ungünstige Rechnung kann allein scheitern');
  k = L.kosten([...viele(99, () => ber(20)), fall(null, [e(200, 5, -1)], {ende: 'zuglimit', zuege: 600})], L.R25);
  gleich([k.gegen, k.offen, k.reserve], [true, 1, 30 * 100 - 99 * 20 - 400], 'offen: mindestens 400, Spielraum bis zur Grenze');
  /* Review zu #575: Offen ist ein Fall unabhängig davon, wie lange er bis Zug 600 schon lief */
  for (const bisher of [32, 30, 20]) {
    k = L.kosten([...viele(9, () => ber(20)), fall(null, [e(600 - bisher, 5, -1)], {ende: 'zuglimit', zuege: 600})], L.R25);
    gleich([k.offen, k.reserve, k.gegen], [1, 300 - 180 - bisher, true], `offen nach ${bisher} Halbzügen: gemeldet, mit Spielraum`);
    pruefeGleich(k.mittelGegen, bisher > 30 ? (180 + bisher) / 10 : 20, `${bisher}: unter der Grenze senkt er das Mittel nicht`);
  }
  k = L.kosten([ber(40), fall(null, [e(580, 5, -1)], {ende: 'zuglimit', zuege: 600})], L.R25); gleich([k.gegen, k.offen, k.reserve], [false, 1, null], 'Grenze schon überschritten: kein Spielraum');
});

/* ── Urteile ── */
const berechtigte = (n = 100, r = 20, w11 = 20, w12 = 22) => viele(n, () => ber(r, w11, w12));
const F = {
  teuer: () => [...viele(20, () => fehl({w11: true, w12: true})), ...berechtigte(100, 31)],
  wirkungslos: () => [...viele(20, () => fehl({r: true, w11: true, w12: true})), ...berechtigte()],
  w11Besser: () => [...viele(10, () => fehl({r: true})), ...viele(20, () => fehl()), ...berechtigte()],
  keinVorteil: () => [...viele(10, () => fehl({r: true})), ...viele(9, () => fehl({w11: true, w12: true})), ...viele(20, () => fehl()), ...berechtigte()],
  w12Besser: () => [...viele(10, () => fehl({r: true, w11: true})), ...viele(20, () => fehl({w11: true})), ...viele(5, () => fehl()), ...berechtigte()],
  w12Offen: () => [...viele(20, () => fehl({w11: true})), ...viele(3, () => fehl({w11: true, w12: true})), ...berechtigte()],
  beide: () => [...viele(20, () => fehl({w11: true, w12: true})), ...berechtigte()]
};
test('Alle sieben Urteile, jeweils mit ihrer Folge; Stufe 2 wird nur nach den Kriterien 1 bis 3 gewertet', () => {
  for (const [name, text, gewertet] of [['teuer', 'Zu teuer', false], ['wirkungslos', 'Keine ausreichende Wirkung', false], ['w11Besser', 'Abwarten W(11) ist besser', false],
    ['keinVorteil', 'Kein belegter Vorteil gegenüber Abwarten', false], ['w12Besser', 'Besser als W(11), aber schlechter als W(12)', true], ['w12Offen', 'Besser als W(11), gegenüber W(12) offen', true], ['beide', 'Besser als W(11) und W(12)', true]]) {
    const u = L.urteil(F[name]());
    gleich([u.text, u.gewertet, u.folge, u.zusaetze], [text, gewertet, L.FOLGEN[text], []], name);
    pruefe(gewertet ? Number.isFinite(u.stufe2.haupt.p) && u.kriterien.stufe2 : u.stufe2.haupt.p === null && u.stufe2.gegenA === undefined && u.kriterien.stufe2 === null, `${name}: Stufe 2 ${gewertet ? 'gewertet' : 'ohne p-Wert'}`);
  }
  pruefeGleich(Object.keys(L.FOLGEN).length, 7, 'sieben Urteile');
  /* W(12) klar schlechter, W(11) gleich gut (dort gibt bei Serie 11 der Gegner zu Recht auf): ohne Stufe 1 kein Urteil zu W(12) */
  const nurW12 = () => fall('W', [e(100, 5, -1), e(105, 11, -1, {farbe: 'S'}), e(112, 12, -1)]), u = L.urteil([...viele(20, nurW12), ...berechtigte()]);
  gleich([u.stufe1.haupt.nurB, u.stufe2.haupt.nurB, u.stufe2.haupt.p, u.text], [0, 20, null, 'Kein belegter Vorteil gegenüber Abwarten'], 'Reihenfolge bleibt verbindlich');
});
test('Wirkung: genau ein Drittel weniger reicht, eine mehr nicht; p muss unter 0,05 liegen', () => {
  const w = (n, r) => L.urteil([...viele(r, () => fehl({r: true, w11: true, w12: true})), ...viele(n - r, () => fehl({w11: true, w12: true})), ...berechtigte()]).kriterien.wirkung.erfuellt;
  gleich([w(90, 60), w(91, 61), w(90, 61)], [true, false, false], '60 von 90 ja, 61 von 91 und 61 von 90 nein');
  gleich([w(6, 0), w(5, 0)], [true, false], '0 : 6 ist p = 0,031, 0 : 5 ist p = 0,0625');
});
test('Aufwand im Vergleich: genau 2 Halbzüge über dem Abwarten kein Zusatz, knapp darüber Zusatz und andere Folge, das Urteil bleibt', () => {
  const u = (mehr, w12 = 24) => L.urteil([...viele(20, () => fehl({w11: true, w12: true})), ...berechtigte(99, 22, 20, w12), ber(22 + mehr, 20, w12)]);
  gleich([u(0).zusaetze, u(0).folge], [[], L.FOLGEN['Besser als W(11) und W(12)']], 'genau 2 Halbzüge');
  gleich([u(1).text, u(1).zusaetze], ['Besser als W(11) und W(12)', ['mit höherem Aufwand als W(11)']], '2,01 Halbzüge');
  pruefe(/Hazeberry entscheidet/.test(u(1).folge), 'nicht von selbst Grundlage für einen Schalter');
  gleich(L.urteil([...viele(20, () => fehl({w11: true, w12: true})), ...berechtigte(100, 26, 20, 22)]).zusaetze, ['mit höherem Aufwand als W(11)', 'mit höherem Aufwand als W(12)'], 'auch gegen W(12)');
  gleich(L.urteil([...F.w12Offen().filter(p => p.gewinner === 'W'), ...berechtigte(100, 26, 20, 22)]).zusaetze, ['mit höherem Aufwand als W(11)'], 'ohne bestandene Stufe 2 kein Zusatz zu W(12)');
  gleich(L.urteil([...F.keinVorteil().filter(p => p.gewinner === 'W'), ...berechtigte(100, 26, 20, 22)]).zusaetze, [], 'kein Zusatz ohne positives Urteil');
});
test('Fehlende Urteile entscheiden mit: ein Kriterium, das nur an der ungünstigen Rechnung scheitert, ist nicht erfüllt; für das Abwarten spiegelbildlich', () => {
  const ohne = (n, x) => viele(n, () => ({...fehl(x), gewinner: null}));
  const knapp = [...viele(6, () => fehl({w11: true, w12: true})), ...viele(30, () => fehl()), ...berechtigte()];
  gleich([L.urteil(knapp).text, L.urteil([...knapp, ...ohne(1, {r: true})]).text], ['Besser als W(11) und W(12)', 'Kein belegter Vorteil gegenüber Abwarten'], 'ein fehlendes Urteil kippt 0 : 6');
  const k = L.urteil([...knapp, ...ohne(1, {r: true})]).kriterien.stufe1; gleich([k.haupt, k.gegen, k.erfuellt, k.haengt], [true, false, false, true], 'als „hängt“ gekennzeichnet');
  const umgekehrt = [...viele(6, () => fehl({r: true})), ...viele(30, () => fehl()), ...berechtigte()];
  gleich([L.urteil(umgekehrt).text, L.urteil([...umgekehrt, ...ohne(1, {w11: true, w12: true})]).text], ['Abwarten W(11) ist besser', 'Kein belegter Vorteil gegenüber Abwarten'], 'auch „Abwarten ist besser“ braucht beide Rechnungen');
});

/* ── Bekannte Zahlen ── */
test('Archivpartien: das Werkzeug ergibt die vorab bekannten Zahlen aus §12', () => {
  const faelle = JSON.parse(require('zlib').gunzipSync(fs.readFileSync(path.join(wurzel, 'docs/daten/aufgabebremse/lauf1/eintraege.json.gz')))).map(p => ({...p, ende: 'regulaer'}));
  const u = L.urteil(faelle), zeile = m => [m.falsch, +(m.mittel).toFixed(2), m.p90, m.lang], paar = t => [t.nurA, t.nurB, +t.p.toFixed(4)];
  gleich([u.masse.heute, u.masse.R25, u.masse.W11, u.masse.W12].map(zeile), [[91, 0, 0, 0], [54, 22.21, 62, 54], [68, 23.82, 57, 48], [65, 27.21, 62, 56]], 'heute, R(25), W(11), W(12)');
  gleich([u.stufe1.haupt, u.stufe2.haupt].map(paar), [[12, 26, 0.0336], [13, 24, 0.0989]], 'Paarvergleiche');
  const b = L.beschreibe(faelle, 1000, {}); gleich(b.neben.map(m => [m.name, ...zeile(m)]), [['B(35)', 53, 27.39, 92, 108], ['B(0)', 71, 1.67, 0, 5], ['R(27)', 49, 26.11, 72, 73]], 'beschreibende Regeln');
  gleich([b.neben[0].nurSie, b.neben[0].nurR25], [14, 15], 'B(35) gegen R(25)');
  gleich([b.falschGegner['R(25)'], b.gruppen[2].n, b.gruppen[2].falsch['W(5)']], [0, 37, 37], 'Gruppen wie im Bericht der Aufgabebremse');
});

/* ── Messstand und Kopien ── */
const COMMIT = 'a'.repeat(40);
let bereit = null, E = null;
function vorbereitet() {
  if (bereit === null) { try { bereit = L.vorbereiten(alt, COMMIT); E = L.ladeEngine(alt); } catch (x) { bereit = false; console.log('  ' + x.message); } }
  return braucht('GIT_ENGINE', !!bereit, `${L.STAND.slice(0, 8)} fehlt im Git-Objektspeicher`);
}
const SKIP = {skip: `Commit ${L.STAND.slice(0, 8)} nicht verfügbar (flacher Klon)`};
const lies = n => fs.readFileSync(path.join(alt, n), 'utf8');
/* Harness in einem eigenen Prozess; höchstens vier zugleich */
function harness(name, {html = 'index-haken.html', werkzeug = 'ab-harness-kopie.js', spec, seed, haken = true, zuege = 70}) {
  const roh = path.join(ordner, name + '.jsonl'), prot = path.join(ordner, name + '-prot.json'), ab = path.join(ordner, name + '.json');
  return new Promise(ok => {
    let err = '';
    const k = spawn(process.execPath, ['--require', path.join(wurzel, 'auswertung/aufgabe-q/vorlade.js'), path.join(alt, werkzeug), '--html', path.join(alt, html), '--games', '1', '--seed', String(seed), '--budget', '250',
      '--maxmoves', String(zuege), '--komi', '7.5', '--A', spec, '--B', spec, '--json', ab, '--roh', roh], {env: {...process.env, AUFGABE_HAKEN: haken ? '1' : '0', AUFGABE_PROTOKOLL: prot, TEST_AUFRUFE: path.join(ordner, name + '-aufrufe.txt')}, stdio: ['ignore', 'ignore', 'pipe'], timeout: 300000});
    k.stderr.on('data', d => { err += d; });
    k.on('close', status => ok(status !== 0 ? {status, err} : {status, rohText: fs.readFileSync(roh, 'utf8'), roh: JSON.parse(fs.readFileSync(roh, 'utf8').trim()), ab: JSON.parse(fs.readFileSync(ab, 'utf8')).partien[0], prot: JSON.parse(fs.readFileSync(prot, 'utf8'))}));
  });
}
async function zuViert(aufgaben) { const aus = {}, liste = Object.entries(aufgaben); let n = 0; await Promise.all(viele(4, async () => { while (n < liste.length) { const [k, f] = liste[n++]; aus[k] = await f(); } })); return aus; }
const zuege = r => r.ereignisse.map(x => x.farbe + x.idx + ':' + x.q).join(',');

test('Messstand: Prüfsummen, beide Anker der Engine und alle vier des Harness genau einmal; fehlend oder doppelt bricht ab', () => {
  if (!vorbereitet()) return SKIP;
  gleich([bereit.sha256.index, bereit.sha256.harness], [L.SHA_INDEX, L.SHA_HARNESS], 'SHA-256 aus §4');
  const html = lies('index-original.html'), h = lies('ab-harness.js'), k = lies('ab-harness-kopie.js');
  gleich([A.zaehle(html, A.ANKER_Q), A.zaehle(html, A.ANKER_S)], [1, 1], 'Engine');
  pruefeGleich(L.HARNESS_ANKER.length, 4, 'vier Stellen im Harness');
  for (const [name, anker, neu] of L.HARNESS_ANKER) {
    gleich([A.zaehle(h, anker), A.zaehle(k, anker), A.zaehle(k, neu)], [1, 0, 1], name);
    for (const [was, text] of [['fehlt', h.replace(anker, '')], ['doppelt', h + anker]]) { let f = ''; try { L.harnessKopie(text); } catch (x) { f = x.message; } pruefe(f.includes(name) && /-mal statt genau einmal/.test(f), `${name} ${was}: ${f}`); }
  }
  const andere = (a, b) => a.split('\n').filter((z, i) => z !== b.split('\n')[i]).length;
  gleich([h.split('\n').length === k.split('\n').length, andere(h, k)], [true, 6], 'sonst ist das Harness unverändert (sechs Zeilen: drei Einzeiler, der Wächter mit drei)');
});
test('params_hash: der festgelegte Wert folgt aus PARAMS_DEFAULT des Messstands, resignKomi 1 und den Einstellungen', () => {
  if (!vorbereitet()) return SKIP;
  pruefeGleich(L.kennung(E), L.PARAMS_HASH, 'unabhängig vom Harness berechnet');
  const p = L.parameter(E); gleich([p.resignKomi, p.mctsFixedSims, p.resignStreak, p.resignQ, p.resignMinMoves, p.resignAllDeadStreak, p.passNachGegnerpass, p.resignEnabled], [1, 120, 5, 0.95, 60, 3, 0, 1], 'effektive Parameter');
  pruefe(L.kennung(E, {...L.KONFIG, spec: 'mctsFixedSims=120,resignKomi=0'}).startsWith('f0deaa76'), 'mit resignKomi 0 ergibt sich die Kennung des unveränderten Harness aus §4');
});

const ERZWUNGEN = 'mctsFixedSims=6,resignMinMoves=6,resignStreak=1,resignQ=-1';   /* jeder MCTS-Zug gilt als hoffnungslos */
const ABBRUECHE = 'mctsFixedSims=6,resignMinMoves=6,resignQ=-0.15';   /* Serie 5 wie im Spiel, mit Abbrüchen */
/* Stelle S im Harness: Bei Zug 21 (Weiß) sieht die Engine die Stellung „Weiß 5 hinten“; mit Komi liegt Weiß vorn. Ab Zug 22 sind Q-Aufgaben fällig. */
const SPEC_S = 'mctsFixedSims=6,resignMinMoves=20,resignStreak=2,resignQ=-1,resignAllDeadStreak=1';
let H = null;
async function harnessLaeufe() {
  if (H) return H;
  const h = lies('index-haken.html'), kern = 'r = _getAIMoveKern(board, aiColor,';
  pruefeGleich(h.split(kern).length - 1, 1, 'Aufruf des Kerns genau einmal');
  const mitBrett = b => h.replace(kern, () => `r = _getAIMoveKern(mc === 21 ? Uint8Array.from([${Array.from(b)}]) : board, aiColor,`);
  fs.writeFileSync(path.join(alt, 'weiss.html'), mitBrett(R.weissHinten(E, 5)));
  fs.writeFileSync(path.join(alt, 'weiss9.html'), mitBrett(R.weissHinten(E, 9)));
  fs.writeFileSync(path.join(alt, 'aufrufe.html'), h.replace(kern, () => `require('fs').appendFileSync(process.env.TEST_AUFRUFE, [PARAMS.resignKomi, extra && extra.komi, extra && extra.wertung, Object.keys(extra || {}).sort()].join(' ') + '\\n'); ` + kern));
  const s = {seed: 7, spec: ERZWUNGEN, zuege: 40};
  H = await zuViert({
    original: () => harness('original', {...s, html: 'index-original.html', haken: false}), ohne: () => harness('ohne', {...s, haken: false}), mit: () => harness('mit', s),
    aufrufe: () => harness('aufrufe', {...s, html: 'aufrufe.html'}), aus: () => harness('aus', {...s, spec: ERZWUNGEN + ',resignEnabled=0'}), null0: () => harness('null0', {...s, spec: ERZWUNGEN + ',resignKomi=0'}),
    sKopie: () => harness('sKopie', {seed: 7, spec: SPEC_S, zuege: 30, html: 'weiss.html'}), sAlt: () => harness('sAlt', {seed: 7, spec: SPEC_S, zuege: 30, html: 'weiss.html', werkzeug: 'ab-harness.js'}),
    s9: () => harness('s9', {seed: 7, spec: SPEC_S, zuege: 30, html: 'weiss9.html'})
  });
  return H;
}
test('Kopie der Engine: ohne Haken gleich dem Original (Rohdump bytegleich); mit Haken erste Aufgabe protokolliert, danach wie ohne Aufgabe', async () => {
  if (!vorbereitet()) return SKIP;
  const h = await harnessLaeufe(), o = h.original, p0 = h.mit.prot[0];
  pruefe(o.roh.aufgabe && /^Q /.test(o.ab.aufgabeGrund), `Vorbedingung: das Original gibt nach Q auf (${o.ab.aufgabeGrund})`);
  pruefeGleich(h.ohne.rohText, o.rohText, 'ohne Haken bytegleich'); gleich(h.ohne.prot, [], 'ohne Haken kein Eintrag');
  gleich([p0.stelle, p0.mc, p0.farbe === 1 ? 'S' : 'W', p0.info], ['Q', o.roh.zuege, o.roh.aufgabe, o.ab.aufgabeGrund], 'erster Eintrag ist die Aufgabe des Originals');
  pruefe(h.mit.roh.aufgabe === null && h.mit.roh.zuege === 40, 'mit Haken spielt sie weiter');
  pruefeGleich(zuege(h.mit.roh), zuege(h.aus.roh), 'Zug für Zug gleich einer Partie mit Aufgabe aus');
});
test('Kopie des Harness: resignKomi 1, Komi 7,5 und dieselben vier Angaben wie passExtra bei jedem Aufruf; params_hash wie nachgerechnet; ausdrückliche 0 bricht ab', async () => {
  if (!vorbereitet()) return SKIP;
  const h = await harnessLaeufe(), z = fs.readFileSync(path.join(ordner, 'aufrufe-aufrufe.txt'), 'utf8').trim().split('\n');
  pruefeGleich(z.length, 40, 'ein Aufruf je Zug'); gleich([...new Set(z)], ['1 7.5 flaeche gegnerPasste,komi,wertung,zugKontext'], 'immer dieselben Werte');
  const spiel = /function passExtra\(\) \{\s*return \{([\s\S]*?)\};/.exec(lies('index-original.html'))[1];
  gleich([...spiel.matchAll(/(\w+):/g)].map(m => m[1]).sort(), ['gegnerPasste', 'komi', 'wertung', 'zugKontext'], 'passExtra() im Spiel gibt dieselben vier');
  pruefeGleich(h.mit.roh.params_hash, L.kennung(E, {...L.KONFIG, spec: ERZWUNGEN, maxZuege: 40}), 'Kennung einer echten Partie gleich der unabhängigen Rechnung');
  pruefe(h.null0.status !== 0 && /spielt nur mit 1/.test(h.null0.err), 'resignKomi=0 bricht mit eigener Meldung ab');
});
test('Stelle S im Harness: Weiß hinten, aber mit Komi vorn, ergibt keinen Eintrag, die spätere Q-Aufgabe bleibt ein Fall; mit dem unveränderten Harness nicht', async () => {
  if (!vorbereitet()) return SKIP;
  const h = await harnessLaeufe(), erste = l => { const p = l.prot[0]; return [p.stelle, p.mc]; };
  gleich([erste(h.sKopie), L.istFall(h.sKopie.prot)], [['Q', 22], true], 'Harness-Kopie: erster Eintrag ist die Q-Aufgabe');
  gleich([erste(h.sAlt), L.istFall(h.sAlt.prot)], [['S', 21], false], 'unverändertes Harness: erfundene strukturelle Aufgabe, die Partie fiele heraus (der Fehler aus dem Review)');
  gleich(erste(h.s9), ['S', 21], 'Weiß 9 hinten, also auch mit Komi: Eintrag wie im Spiel');
  gleich([h.sKopie, h.sAlt, h.s9].map(l => l.roh.ereignisse[21].idx), [-1, -1, -1], 'gespielt wird in allen drei Fällen der Pass');
});

/* ── Die Regeln wirklich eingebaut (§4: „Bis zu ihrer Aufgabe hätte jede Regel genau diese Partie gespielt“) ── */
test('Eingebaute Rohflächenregel und resignStreak k enden genau dort, wo das Werkzeug es vorhersagt', async () => {
  if (!vorbereitet()) return SKIP;
  const anker = '            if (!globalThis.__aufgabeUnterdruecken) return __aufgabe;\n', html = lies('index-haken.html'), M = [2, 8];
  pruefeGleich(html.split(anker).length - 1, 1, 'Anker der Stelle Q');
  for (const m of M) fs.writeFileSync(path.join(alt, `roh-${m}.html`), html.replace(anker, () => `            if (estimateArea(board, aiColor) - estimateArea(board, 3 - aiColor) + (aiColor === 2 ? 7.5 : -7.5) <= -${m}) return __aufgabe;\n`));
  const SEED = [7, 13], liste = {};
  for (const s of SEED) {
    liste[`${s} voll`] = () => harness(`voll-${s}`, {spec: ERZWUNGEN, seed: s});
    for (const m of M) liste[`${s} R(${m})`] = () => harness(`roh${m}-${s}`, {spec: ERZWUNGEN, seed: s, html: `roh-${m}.html`, haken: false});
    liste[`${s} W(9)`] = () => harness(`w9-${s}`, {spec: ERZWUNGEN.replace('resignStreak=1', 'resignStreak=9'), seed: s, html: 'index-original.html', haken: false});
  }
  const l = await zuViert(liste), konfig = {...L.KONFIG, spec: ERZWUNGEN, maxZuege: 70}; let verzoegert = 0;
  for (const s of SEED) {
    const voll = l[`${s} voll`], p = L.pruefePartie(E, L.parameter(E, konfig), voll, s, konfig);
    gleich(p.gruende, [], `Seed ${s}: Nachprüfung ohne Beanstandung`);
    const f = fall('S', p.eintraege, {farbe: p.eintraege[0].farbe, ende: p.ende, zuege: voll.roh.zuege});
    for (const [name, regel] of [...M.map(m => [`R(${m})`, B.bremseRoh(m)]), ['W(9)', B.warten(9)]]) {
      const x = L.lage(f, regel), n = x.mehr + p.eintraege[0].mc, echt = l[`${s} ${name}`];
      if (x.mehr > 0 && x.art === 'Q') verzoegert++;
      gleich([echt.roh.aufgabe, echt.roh.zuege], [x.farbe, n], `Seed ${s}, ${name}: wer aufgibt und wann`);
      pruefeGleich(echt.roh.ereignisse.slice(0, n).map(z => z.idx).join(), voll.roh.ereignisse.slice(0, n).map(z => z.idx).join(), `Seed ${s}, ${name}: gleiche Züge bis dahin`);
    }
  }
  pruefe(verzoegert >= 4, `nur ${verzoegert} Fälle mit verzögerter Aufgabe, der Test prüfte wenig`);
});

/* ── Ein Lauf im Kleinen ── */
/* Vier Partien in zwei Teilen und die Kontrollen, über `teil` in eigenen Prozessen. Sie enden nach 70 Zügen; für die Auswertung kommen zwei Pässe und
   ein erfundenes Urteil dazu, damit es regulär beendete Fälle sind. */
const PLAN = {start: 41, n: 4, teile: 2, wdh: 2, spiel: 3}, KURZ = {...L.KONFIG, spec: ABBRUECHE, maxZuege: 70, hash: null};
let K = null;
async function klein() {
  if (K) return K;
  const stand = path.join(ordner, 'stand'); KURZ.hash = L.kennung(E, KURZ);
  const laeufe = await zuViert(Object.fromEntries([0, 1, 'kontrolle'].map(t => [t, () => new Promise(ok => {
    let aus = '';
    const k = spawn(process.execPath, ['-e', `require(${JSON.stringify(WERKZEUG)}).teil(${JSON.stringify({plan: PLAN, konfig: KURZ, teil: t, alt, aus: stand, gnugo: '/fehlt'})}).then(n => process.exit(n ? 1 : 0))`],
      {env: {...process.env, GITHUB_SHA: COMMIT}, stdio: ['ignore', 'pipe', 'pipe'], timeout: 300000});
    k.stdout.on('data', d => { aus += d; }); k.stderr.on('data', d => { aus += d; }); k.on('close', status => ok({status, aus}));
  })])));
  const lang = {...KURZ, maxZuege: 600}; lang.hash = L.kennung(E, lang);
  const lade = (seed, art) => {
    const l = L.ladeLauf(stand, seed, art); if (l.fehler) return l;
    l.roh.params_hash = lang.hash;
    if (art !== 'spiel') { l.roh.ereignisse.push({farbe: 'S', idx: -1, zug: 71}, {farbe: 'W', idx: -1, zug: 72}); l.roh.zuege = 72; l.gnu = {seed, hash: l.roh.final_board_hash, mit: sitz(seed % 2 ? 3.5 : -4.5), ohne: sitz(seed % 2 ? 11 : 3)}; }
    return l;
  };
  const daten = {haupt: {}, wdh: {}, spiel: {}}, seeds = viele(4, i => 41 + i);
  for (const s of seeds) { daten.haupt[s] = lade(s, 'haupt'); if (s < 43) daten.wdh[s] = lade(s, 'wdh'); if (s < 44) daten.spiel[s] = lade(s, 'spiel'); }
  const teileMeta = Object.fromEntries([0, 1, 'kontrolle'].map(t => [t, JSON.parse(fs.readFileSync(path.join(stand, `meta-${t}.json`), 'utf8'))]));
  K = {laeufe, stand, daten, opt: {modus: 'haupt', plan: PLAN, konfig: lang, commit: COMMIT, meta: bereit, teileMeta, dateien: fs.readdirSync(stand), indexGleich: true}};
  return K;
}
async function werte(aendern = () => {}) { const k = await klein(), x = {daten: klon(k.daten), opt: klon(k.opt)}; aendern(x.daten, x.opt); return L.auswerten(E, (seed, art) => x.daten[art][seed], x.opt); }
test('Kleiner Lauf: jeder Teil Exit 0, die Konsole nennt nur Dauer und Fehler; Fälle am Zuglimit werden nicht bewertet; ein Teil mit gescheiterter Partie ist Exit 1', async () => {
  if (!vorbereitet()) return SKIP;
  const k = await klein();
  for (const [t, l] of Object.entries(k.laeufe)) { pruefeGleich(l.status, 0, `Teil ${t}: ${l.aus.slice(0, 200)}`); pruefe(/^Teil \w+: \d+ s für \d Partien \(Spielen \d+ s, GNU Go \d+ s\), 0 fehlgeschlagen\n$/.test(l.aus), `Teil ${t}: „${l.aus}“`); }
  gleich(JSON.parse(fs.readFileSync(path.join(k.stand, 'gnu-41.json'), 'utf8')), {seed: 41, entfaellt: 'zuglimit'}, 'am Zuglimit kein Aufruf von GNU Go');
  const mitOriginal = fs.readdirSync(k.stand).filter(d => /^roh-o-/.test(d)); gleich(mitOriginal.sort(), ['roh-o-41.jsonl', 'roh-o-42.jsonl', 'roh-o-43.jsonl'], 'Partien ohne Eingriff');
  let zeilen = []; const log = console.log; console.log = x => zeilen.push(x);
  let n; try { n = await L.teil({plan: {start: 51, n: 1, teile: 1, wdh: 0, spiel: 0}, konfig: {...KURZ, spec: KURZ.spec + ',resignKomi=0'}, teil: 0, alt, aus: path.join(ordner, 'stand2'), gnugo: '/fehlt'}); } finally { console.log = log; }
  pruefe(n === 1 && zeilen.some(z => /Seed 51 \(haupt\): Partie fehlgeschlagen/.test(z)), 'eine gescheiterte Partie wird gemeldet');
});
test('Kleiner Lauf: gültig; Bericht mit Urteil, Vergleichstabelle, Differenzen und dem Satz zu langen Partien; Probe ohne Regeln', async () => {
  if (!vorbereitet()) return SKIP;
  const a = await werte(); gleich(a.gruende, [], 'keine Gründe');
  pruefe(a.gueltig && a.faelle === 4 && a.partienListe.length === 4 && a.daten.every(p => p.gewinner), 'vier Fälle mit Urteil');
  gleich(a.daten.map(p => p.nurDurchKomi), a.daten.map(p => p.farbe === 'W' && p.seed % 2 === 0), 'nur durch Komi: Weiß gewinnt mit 7,5, aber nicht mit 0');
  const md = L.bericht(a);
  for (const t of [`**${a.u.text}.**`, '| **R(25)** |', '| W(11) |', '| W(12) |', '| heute, W(5) |', 'Aufwand R(25) minus W(11)', 'R(25) minus W(12)', 'lange Partien', '4. Stufe 2', 'nicht gewertet', '| B(35) |', '| B(0) |', '| R(27) |', a.meta.sha256.haken, a.meta.sha256.harnessKopie]) pruefe(md.includes(t), `im Bericht: ${t}`);
  pruefe(!/undefined|NaN|\[object/.test(md), 'keine Lücken im Bericht');
  const s = L.schlank(a); pruefe(s.urteil.text === a.u.text && !s.daten && !s.partienListe, 'ergebnis.json');
  const p = await werte((d, o) => { o.modus = 'probe'; }), mp = L.bericht(p);
  pruefe(p.gueltig && !p.u && !p.daten && /Probe gültig/.test(mp) && /4 Fälle/.test(mp) && !/falsche Enden|R\(25\)|W\(11\)/.test(mp), 'Probe: Zahl der Fälle, keine Regel');
});
test('Bericht: Vermerke zu ungünstiger Rechnung, offenen Fällen, Zusatz und wiederholten Jobs; Satz zu langen Partien in alle Richtungen', async () => {
  if (!vorbereitet()) return SKIP;
  const a = await werte(), mit = faelle => L.bericht({...a, faelle: faelle.length, versuche: ['7: 2'], u: L.urteil(faelle), beschreibend: {...a.beschreibend, ...L.beschreibe(faelle, 3500, {})}});
  const offen = fall(null, [e(200, 5, -1)], {ende: 'zuglimit', zuege: 600, grund: 'Zuglimit'});
  let md = mit([...viele(6, () => fehl({w11: true, w12: true})), ...viele(30, () => fehl()), ...berechtigte(), offen]);
  pruefe(/nicht erfüllt, hängt an den fehlenden Urteilen/.test(md) && /\| mindestens \d/.test(md) && /1 Fälle sind bei R\(25\) am Zuglimit offen/.test(md) && /noch \d+(,\d)? Halbzüge dauern/.test(md) && /R\(25\) 1, W\(11\) 1/.test(md), 'offener Fall');
  pruefe(/Teil: Versuch\): 7: 2/.test(md), 'wiederholter Job');
  md = mit([...viele(20, () => fehl({w11: true, w12: true})), ...berechtigte(90, 20), ...berechtigte(10, 100, 20, 70)]);
  pruefe(/\*\*Besser als W\(11\) und W\(12\), mit höherem Aufwand als W\(11\)( und mit höherem Aufwand als W\(12\))?\.\*\*/.test(md), 'Zusatz am Urteil');
  pruefe(md.includes('R(25) erzeugt mehr lange Partien als W(11) (10 gegen 0) und gleich viele wie W(12) (10 gegen 10).'), 'mehr und gleich viele');
  pruefe(mit([...F.beide(), ...berechtigte(10, 20, 30, 70)]).includes('gleich viele lange Partien wie W(11) (0 gegen 0) und weniger als W(12) (0 gegen 10).'), 'weniger');
});
test('Gültigkeit: jede Regel aus §8 mit einer verfälschten Eingabe; ein ungültiger Bericht nennt keine Zahl zu den Regeln', async () => {
  if (!vorbereitet()) return SKIP;
  const S = 44, qNach = (d, s = S) => d.haupt[s].prot.filter(x => x.stelle === 'Q'), wdhBeide = (d, f) => { f(d.haupt[41]); f(d.wdh[41]); };
  /* allein: Nur diese Prüfung findet den Fall */
  for (const [name, muster, aendern, allein] of [
    ['Commit', /Regel 1: Commit des Werkzeugs/, (d, o) => { o.commit = 'abc'; }],
    ['Prüfsumme des Messstands', /Regel 1: Dateien des Messstands/, (d, o) => { o.meta.sha256.index = '0'; for (const m of Object.values(o.teileMeta)) m.sha256.index = '0'; }],
    ['Teil fehlt', /Regel 1: Kennung des Teils kontrolle fehlt/, (d, o) => { delete o.teileMeta.kontrolle; }],
    ['Teil mit anderem Commit', /Regel 1: Teil 1 trägt Werkzeug-Commit b{40}/, (d, o) => { o.teileMeta[1].commit = 'b'.repeat(40); }],
    ['Teil mit anderer Harness-Kopie', /Regel 1: Teil 0: andere Dateien oder Kopien/, (d, o) => { o.teileMeta[0].sha256.harnessKopie = '0'; }],
    ['unerwarteter Teil', /Regel 1: unerwarteter Teil 9/, (d, o) => { o.teileMeta[9] = o.teileMeta[0]; }],
    ['Seed der Konfiguration', /Regel 1: Seed 44: Konfiguration/, d => { d.haupt[S].konfig.seed = 45; }],
    ['Seed im Rohdump', /Regel 1: Seed 44: Konfiguration/, d => { d.haupt[S].roh.seed = 45; }],
    ['Komi', /Regel 1: Seed 44: Konfiguration/, d => { d.haupt[S].konfig.komi = 0; }],
    ['Commit einer Partie', /Regel 1: Seed 44: Partie trägt Commit c{40}/, d => { d.haupt[S].konfig.commit = 'c'.repeat(40); }],
    ['params_hash (anderes Harness)', /Regel 1: Seed 44: params_hash/, d => { d.haupt[S].roh.params_hash = 'f'.repeat(64); }],
    ['params_hash einer Kontrollpartie', /Regel 1: ohne Eingriff, Seed 43: params_hash/, d => { d.spiel[43].roh.params_hash = 'f'.repeat(64); }],
    ['festgelegter params_hash', /Regel 1: params_hash nachgerechnet/, (d, o) => { o.konfig.hash = 'f'.repeat(64); }],
    ['Partie fehlt', /Regel 2: Seed 44: Partie fehlt/, d => { delete d.haupt[S]; }],
    ['Partie unvollständig', /Regel 2: Seed 44: .*unlesbar/, d => { d.haupt[S] = {fehler: 'unlesbar: Ende'}; }],
    ['überzählige Partie', /Regel 2: unerwartete Partie roh-99\.jsonl/, (d, o) => { o.dateien.push('roh-99.jsonl'); }],
    ['doppelte Partie', /Regel 2: Seed 44: dieselbe Partie wie Seed 43/, d => { const x = klon(d.haupt[43]); x.konfig.seed = x.roh.seed = x.gnu.seed = 44; d.haupt[S] = x; }],
    ['doppelte Partie mit einem anderen Q', /Regel 2: Seed 44: dieselbe Partie wie Seed 43/, d => { const x = klon(d.haupt[43]), z = x.roh.ereignisse.find(v => v.idx >= 0 && v.q > 0.2); x.konfig.seed = x.roh.seed = x.gnu.seed = 44; z.q = +(z.q - 0.01).toFixed(2); d.haupt[S] = x; }, true],
    ['zu viele Fälle ohne Urteil', /Regel 2: 1 Fälle ohne Urteil, höchstens 0/, d => { d.haupt[S].gnu = null; }],
    ['nicht legaler Zug', /Regel 3: Seed 44: Zug 5 ist nicht legal/, d => { const f = d.haupt[S].roh.ereignisse; f[4].idx = f[0].idx; }],
    ['ungültiger Punkt', /Regel 3: Seed 44: Zug 5: ungültiger Punkt 361/, d => { d.haupt[S].roh.ereignisse[4].idx = 361; }],
    ['Endbrett-Hash', /Regel 3: Seed 44: Endbrett-Hash weicht ab/, d => { d.haupt[S].roh.final_board_hash = d.haupt[S].gnu.hash = '0'.repeat(64); }],
    ['Endbrett-Hash fehlt', /Regel 3: Seed 44: Endbrett-Hash fehlt/, d => { delete d.haupt[S].roh.final_board_hash; }],
    ['abgeschnitten vor dem Zuglimit', /Regel 3: Seed 44: endet bei Zug 71 ohne zwei Pässe/, d => { d.haupt[S].roh.ereignisse.pop(); d.haupt[S].roh.zuege = 71; }],
    ['Fortsetzung nach zwei Pässen', /Regel 3: Seed 44: Zug 73: Partie geht nach zwei Pässen weiter/, d => { d.haupt[S].roh.ereignisse.push({farbe: 'S', idx: -1, zug: 73}, {farbe: 'W', idx: -1, zug: 74}); d.haupt[S].roh.zuege = 74; }],
    ['Aufgabe trotz Haken', /Regel 3: Seed 44: Aufgabe trotz Haken/, d => { d.haupt[S].roh.aufgabe = 'S'; }],
    ['Zugzahl', /Regel 3: Seed 44: Zugzahl/, d => { d.haupt[S].roh.zuege = 7; }],
    ['Eintrag fehlt', /Regel 4: Seed 44: .*fällige Aufgabe fehlt im Protokoll/, d => { d.haupt[S].prot.splice(1, 1); }],
    ['Protokoll leer', /Regel 4: Seed 44: .*fällige Aufgabe fehlt im Protokoll/, d => { d.haupt[S].prot = []; }],
    ['Protokoll fehlt', /Regel 4: Seed 44: Protokoll fehlt/, d => { d.haupt[S].prot = null; }],
    ['erste Serie', /Regel 4: Seed 44: erster Eintrag hat Serie 4/, d => { d.haupt[S].prot[0].serie = 4; }],
    ['erfundene Aufgabe an Stelle S', /Regel 4: Seed 44: .*Stelle S war nicht fällig/, d => { d.haupt[S].prot.push({stelle: 'S', mc: 70, farbe: 1, serie: 3, info: ''}); }],
    ['Rohfläche in der Begründung', /Regel 5: Seed 44: .*Rohfläche/, d => { const x = qNach(d)[1]; x.info = x.info.replace(/roh \d+/, 'roh 999'); }],
    ['Urteil einer anderen Partie', /Regel 6: Seed 44: Urteil von GNU Go trägt Seed 43/, d => { d.haupt[S].gnu.seed = 43; }],
    ['Urteil zu anderer Endstellung', /Regel 6: Seed 44: Urteil von GNU Go gehört zu einer anderen Endstellung/, d => { d.haupt[S].gnu.hash = '1'.repeat(64); }],
    ['regulärer Fall nicht bewertet', /Regel 6: Seed 44: regulär beendeter Fall ohne Bewertung/, d => { d.haupt[S].gnu = {seed: S, entfaellt: 'zuglimit'}; }],
    ['Wiederholung fehlt', /Regel 7: Seed 42: Wiederholung fehlt/, d => { delete d.wdh[42]; }],
    ['Wiederholung: andere Zugfolge', /Regel 7: Seed 42: Wiederholung weicht ab/, d => { d.wdh[42].roh.ereignisse[3].idx = 0; }],
    ['Wiederholung: anderes Protokoll', /Regel 7: Seed 42: Wiederholung weicht ab/, d => { d.wdh[42].prot[0].q -= 1e-9; }],
    ['Wiederholung: anderes Urteil', /Regel 7: Seed 42: Urteil der Wiederholung weicht ab/, d => { d.wdh[42].gnu.mit.stand = 9.5; }],
    ['Wiederholung: anderes Urteil mit Komi 0', /Regel 7: Seed 42: Urteil der Wiederholung weicht ab/, d => { d.wdh[42].gnu.ohne.stand = 9.5; }],
    ['Wiederholung: Urteil trägt anderen Seed', /Regel 6: Wiederholung Seed 42: Urteil von GNU Go trägt Seed 41/, d => { d.wdh[42].gnu.seed = 41; }, true],
    ['Wiederholung: Urteil zu anderer Endstellung', /Regel 6: Wiederholung Seed 42: Urteil von GNU Go gehört zu einer anderen Endstellung/, d => { d.wdh[42].gnu.hash = '1'.repeat(64); }],
    ['Wiederholung: Fall nicht bewertet', /Regel 6: Wiederholung Seed 42: regulär beendeter Fall ohne Bewertung/, d => { d.wdh[42].gnu = {seed: 42, entfaellt: 'zuglimit'}; }],
    ['Wiederholung: anderer Stand des Harness', /Regel 7: Seed 42: Wiederholung weicht ab/, d => { d.wdh[42].ab.stand = 'B 1 : W 2'; }, true],
    ['Wiederholung: Komi 0 fehlt auf beiden Seiten', /Regel 7: Seed 41: Wiederholung ohne gültiges Urteil auf beiden Seiten/, d => wdhBeide(d, l => { l.gnu.ohne = klon(KAPUTT); }), true],
    ['Wiederholung: Urteil fehlt auf einer Seite', /Regel 7: Seed 41: Wiederholung ohne gültiges Urteil auf beiden Seiten/, d => { d.wdh[41].gnu = null; }],
    ['Wiederholung: zwei gleiche technische Fehler', /Regel 7: Seed 41: Wiederholung ohne gültiges Urteil auf beiden Seiten/, d => wdhBeide(d, l => { l.gnu = {seed: 41, hash: l.roh.final_board_hash, mit: klon(KAPUTT), ohne: klon(KAPUTT)}; })],
    ['ohne Eingriff fehlt', /Regel 8: Seed 43: Partie ohne Eingriff fehlt/, d => { delete d.spiel[43]; }],
    ['ohne Eingriff: andere Zugfolge', /Regel 8: Seed 43: Zugfolge ohne Eingriff weicht ab/, d => { d.spiel[43].roh.ereignisse[2].idx = 0; }],
    ['ohne Eingriff: gibt später auf', /Regel 8: Seed 43: Zugfolge ohne Eingriff weicht ab/, d => { d.spiel[43].roh.zuege += 2; }],
    ['ohne Eingriff: andere Begründung', /Regel 8: Seed 43: Aufgabe ohne Eingriff/, d => { d.spiel[43].ab.aufgabeGrund = 'Q -0.50'; }],
    ['ohne Eingriff: andere Farbe', /Regel 8: Seed 43: Aufgabe ohne Eingriff/, d => { d.spiel[43].roh.aufgabe = d.spiel[43].roh.aufgabe === 'S' ? 'W' : 'S'; }]
  ]) {
    const a = await werte(aendern), md = L.bericht(a), json = JSON.stringify(L.schlank(a));
    pruefe(!a.gueltig && a.gruende.some(g => muster.test(g)), `${name}: ${a.gruende.slice(0, 2).join(' | ') || 'gültig'}`);
    if (allein) pruefeGleich(a.gruende.length, 1, `${name}: einziger Grund (${a.gruende.join(' | ')})`);
    pruefe(md.includes('## KEIN URTEIL') && !/falsche Enden|Halbzüge|R\(25\)|W\(1[12]\)|p = /.test(md) && !/"(urteil|beschreibend|faelle|masse)"/.test(json) && !a.daten && !a.partienListe, `${name}: keine Zahl zu den Regeln`);
  }
  const f = [fehl(), ber(10)]; gleich(L.kontrollen(f), [], 'Regel 9 besteht');
  pruefe(L.kontrollen([{...f[0], eintraege: [e(100, 4, -1), e(102, 5, -1)]}]).some(g => /Regel 9: W\(5\)/.test(g)), 'Regel 9: Aufwand von W(5)');
});
test('Fehlt nur der Stand mit Komi 0, bleibt der Sieger bestehen: Fall im Vergleich, kein fehlendes Urteil, nur „nur durch Komi“ bleibt offen', async () => {
  if (!vorbereitet()) return SKIP;
  const voll = await werte(), a = await werte(d => { d.haupt[44].gnu.ohne = {...klon(KAPUTT), ersterVersuch: klon(KAPUTT)}; }), f = x => x.daten.find(p => p.seed === 44);
  gleich([a.gruende, a.beschreibend.ohneUrteil, a.beschreibend.ohneKomi0, a.beschreibend.sitzungenWiederholt], [[], [], [44], 1], 'gültig, vermerkt');
  gleich([f(a).gewinner, f(a).nurDurchKomi, typeof f(voll).nurDurchKomi], [f(voll).gewinner, null, 'boolean'], 'derselbe Sieger');
  gleich(a.u, voll.u, 'Urteil und alle Zahlen dazu unverändert'); gleich([a.beschreibend.harness.geprueft, voll.beschreibend.harness.geprueft], [3, 4], 'Gegenprobe nur mit beiden Ständen');
  pruefe(/ohne Stand mit Komi 0: 1 \(44\)/.test(L.bericht(a)) && /Wiederholte Sitzungen von GNU Go \(ohne Kontrollpartien\): 1\./.test(L.bericht(a)), 'im Bericht');
});
test('Wiederholung: Fälle am Zuglimit und Partien ohne Q-Fall brauchen kein Urteil, regulär beendete Fälle auf beiden Seiten', async () => {
  if (!vorbereitet()) return SKIP;
  /* Am Zuglimit: dieselben Partien ohne die angehängten Pässe, Grenze 70. Alle vier Fälle sind dann ohne Urteil, Regel 7 bleibt aber still. */
  const limit = await werte((d, o) => { o.konfig = {...KURZ}; for (const a of ['haupt', 'wdh', 'spiel']) for (const l of Object.values(d[a])) { l.roh.params_hash = KURZ.hash; if (a !== 'spiel') { l.roh.ereignisse.length = 70; l.roh.zuege = 70; l.gnu = {seed: l.roh.seed, entfaellt: 'zuglimit'}; } } });
  gleich(limit.gruende, ['Regel 2: 4 Fälle ohne Urteil, höchstens 0'], 'nur die Schwelle, keine Regel 6 oder 7');
  /* Ohne Q-Fall: resignQ so tief, dass keine Aufgabe fällig ist; Protokoll leer, die Partie ohne Eingriff ist die ganze Partie */
  const spec = ABBRUECHE.replace('resignQ=-0.15', 'resignQ=5');
  const leer = await werte((d, o) => { o.konfig = {...o.konfig, spec}; o.konfig.hash = L.kennung(E, o.konfig);
    for (const a of ['haupt', 'wdh', 'spiel']) for (const [s, l] of Object.entries(d[a])) { if (a === 'spiel') { const h = klon(d.haupt[s]); Object.assign(l, {roh: h.roh}); l.ab.aufgabeGrund = null; } l.prot = a === 'spiel' ? null : []; l.gnu = null; l.konfig.A = l.konfig.B = spec; l.roh.params_hash = o.konfig.hash; } });
  gleich([leer.gruende, leer.faelle, leer.partien], [[], 0, 4], 'gültig ohne ein einziges Urteil');
  pruefe(/0 Fälle \(0,0 je 1 000/.test(L.bericht(leer)), 'Bericht ohne Fälle bleibt lesbar');
});
test('Stelle S nachgerechnet: fällig nur bei Rückstand ohne und mit Komi, nur mit legalem Zug; fehlend und überzählig fallen auf', async () => {
  if (!vorbereitet()) return SKIP;
  const k = await klein(), l = klon(k.daten.haupt[44]), tot = new Uint8Array(361).fill(1), par = {...L.parameter(E, k.opt.konfig), resignAllDeadStreak: 1};
  /* Attrappe: Jeder Pass gilt als „alle Züge todgeboren“; Zug 70 passt Schwarz, Zug 71 Weiß. Die Flächen sind frei gesetzt. */
  const s = (schwarz, weiss, prot = [], mehr = {}) => L.pruefePartie({...E, bensonClassify: () => 1, _bnBornDead: {1: tot, 2: tot}, estimateArea: (b, f) => f === 1 ? schwarz : weiss, ...mehr}, par, {...l, prot: [...l.prot, ...prot]}, 44, k.opt.konfig).gruende.filter(g => /Stelle S/.test(g)).map(g => /Zug (\d+), .*(fehlt|war nicht fällig)/.exec(g).slice(1).join(' '));
  const S = mc => ({stelle: 'S', mc, farbe: 1 + mc % 2, serie: 1, info: ''});
  gleich(s(105, 100), [], 'Weiß 5 hinten, mit Komi vorn: nichts fällig'); gleich(s(105, 100, [S(71)]), ['71 war nicht fällig'], 'ein Eintrag wäre falsch');
  gleich(s(120, 100), ['71 fehlt'], 'Weiß 20 hinten: fällig'); gleich(s(120, 100, [S(71)]), [], 'mit Eintrag vollständig');
  gleich(s(100, 105), ['70 fehlt'], 'Schwarz 5 hinten: fällig'); gleich(s(105, 100, [S(70)]), ['70 war nicht fällig'], 'Schwarz ohne Komi vorn, mit Komi hinten: nicht fällig (nur wer ohne und mit Komi hinten liegt)');
  let n = -1; gleich(s(120, 100, [], {getLegalMoves: (...a) => ++n === 71 ? [] : E.getLegalMoves(...a)}), [], 'ohne legalen Zug passt die Engine sofort');
});

/* ── Schiedsrichter und Workflow ── */
test('Schiedsrichter: nur die gescheiterte Sitzung läuft ein zweites Mal, ein gültiger Stand bleibt; Stand 0 bei Komi 7,5 läuft erneut; der erste Versuch bleibt vermerkt; hängende Sitzung endet', async () => {
  if (!vorbereitet()) return SKIP;
  const k = await klein(), dir = path.join(ordner, 'richter'); fs.mkdirSync(dir, {recursive: true});
  const l = k.daten.haupt[44]; fs.writeFileSync(L.datei(dir, 'roh', 'haupt', 44), JSON.stringify(l.roh)); fs.writeFileSync(L.datei(dir, 'prot', 'haupt', 44), JSON.stringify(l.prot));
  const lauf = async (mit, ohne) => { const rufe = [], q = {7.5: mit.slice(), 0: ohne.slice()}; const g = await L.schiedsrichter(E, 44, dir, 'haupt', 'x', k.opt.konfig, async (p, f, komi) => { rufe.push(komi); const s = q[komi].shift(); if (s instanceof Error) throw s; return s; }); return {g, rufe}; };
  let r = await lauf([sitz(3.5), sitz(-9.5)], [sitz(11), sitz(-2)]);
  gleich([r.rufe, r.g.mit, r.g.ohne, r.g.hash], [[7.5, 0], sitz(3.5), sitz(11), l.roh.final_board_hash], 'beide gültig: kein zweiter Versuch');
  /* Review zu #575: Komi 7,5 ergibt Schwarz +2,5, Komi 0 scheitert. Ein zweiter Versuch mit Komi 7,5 hätte Weiß +3,5 ergeben. */
  r = await lauf([sitz(2.5), sitz(-3.5)], [KAPUTT, sitz(4)]);
  gleich([r.rufe, r.g.mit, r.g.ohne.stand, r.g.ohne.ersterVersuch], [[7.5, 0, 0], sitz(2.5), 4, KAPUTT], 'nur die gescheiterte Sitzung läuft erneut, der Sieger bleibt');
  r = await lauf([KAPUTT, sitz(3.5)], [sitz(11), sitz(-2)]); gleich([r.rufe, r.g.mit.stand, r.g.ohne], [[7.5, 7.5, 0], 3.5, sitz(11)], 'ebenso umgekehrt');
  r = await lauf([sitz(2.5, {brettOk: false}), sitz(2.5)], [sitz(10)]); gleich([r.rufe, L.vollesUrteil(r.g)], [[7.5, 7.5, 0], true], 'falsches Brett ist kein gültiger Stand');
  r = await lauf([KAPUTT, KAPUTT, sitz(3.5)], [sitz(11)]); gleich([r.rufe, L.gueltigesUrteil(r.g)], [[7.5, 7.5, 0], false], 'zweimal gescheitert: kein Urteil, kein dritter Versuch');
  r = await lauf([sitz(2.5)], [new Error('abgestürzt'), new Error('abgestürzt')]); gleich([r.rufe, r.g.mit, L.gueltigesUrteil(r.g), L.vollesUrteil(r.g)], [[7.5, 0, 0], sitz(2.5), true, false], 'eine Ausnahme verwirft das vorhandene Urteil nicht');
  /* PEBBLE_KICK Nr. 53: Stand 0 bei Komi 7,5 ist technisch heil, aber kein Urteil. Die Wiederholung muss laufen. */
  r = await lauf([sitz(0), sitz(3.5)], [sitz(11)]); gleich([r.rufe, r.g.mit.stand, r.g.mit.ersterVersuch, L.gueltigesUrteil(r.g)], [[7.5, 7.5, 0], 3.5, sitz(0), true], 'Stand 0 bei Komi 7,5 läuft einmal erneut');
  r = await lauf([sitz(0), sitz(0), sitz(3.5)], [sitz(11)]); gleich([r.rufe, L.gueltigesUrteil(r.g)], [[7.5, 7.5, 0], false], 'zweimal Stand 0: kein Urteil, kein dritter Versuch');
  r = await lauf([sitz(2.5)], [sitz(0), sitz(4)]); gleich([r.rufe, r.g.ohne, L.vollesUrteil(r.g)], [[7.5, 0], sitz(0), true], 'Stand 0 bei Komi 0 bleibt ein gültiger Stand');
  const haengt = path.join(ordner, 'haengt.sh'); fs.writeFileSync(haengt, '#!/bin/sh\nexec sleep 60\n', {mode: 0o755});
  const t = Date.now(), h = await A.gnuSitzung(haengt, [], 7.5, '', 300); pruefe(h.stand === null && h.fehler.length > 0 && Date.now() - t < 20000, `hängende Sitzung nach ${Date.now() - t} ms beendet: ${h.fehler[0]}`);
});
test('Aufteilung: 3 500 Partien ab 29800000 in 50 Teilen zu 70, 60 Kontrollpartien, Probe mit eigenen Seeds; Workflow nur manuell und nur von main', () => {
  const m = L.MODI.haupt, teile = viele(m.teile, t => L.seedsVon(m, t)), alle = teile.flat().map(x => x.seed).sort((a, b) => a - b);
  gleich([alle.length, alle[0], alle[3499], new Set(alle).size, Math.max(...teile.map(t => t.length)), Math.min(...teile.map(t => t.length))], [3500, 29800000, 29803499, 3500, 70, 70], 'Hauptlauf');
  const k = L.seedsVon(m, 'kontrolle'); gleich([k.filter(x => x.art === 'wdh').length, k.filter(x => x.art === 'spiel').length, k[0].seed, k[59].seed], [20, 40, 29800000, 29800039], 'Kontrollen: die ersten Seeds');
  gleich([49, 50, 2177, 2200].map(L.ausfallGrenze), [0, 1, 43, 44], 'höchstens 2 % ohne Urteil, abgerundet');
  const p = L.MODI.probe; gleich([p.start, p.n, p.start > alle[3499]], [29809000, 20, true], 'Probe außerhalb der Messung');
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/aufgabe-rohflaeche.yml'), 'utf8'), liste = /'(\[0,1,[^']*\])'/.exec(w);
  gleich(JSON.parse(liste[1]), [...viele(50, i => i), 'kontrolle'], 'Teile des Hauptlaufs'); pruefe(w.includes(`'[0,"kontrolle"]'`), 'Teile der Probe');
  pruefe(/on:\n  workflow_dispatch:/.test(w) && !/\n  (push|schedule|pull_request):/.test(w), 'nur manuell');
  pruefeGleich((w.match(/github\.ref == 'refs\/heads\/main'/g) || []).length, 2, 'beide Jobs nur von main');
  pruefe(/overwrite: true/.test(w), 'die Wiederholung eines Jobs ersetzt sein Artefakt');
  for (const zeile of w.split('\n').filter(z => /node auswertung|run:/.test(z))) pruefe(!/\$\{\{/.test(zeile), `kein Ausdruck in der Shell: ${zeile.trim()}`);
});

laufeTests('Rohfläche als Aufgabebremse (Werkzeug)').then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
