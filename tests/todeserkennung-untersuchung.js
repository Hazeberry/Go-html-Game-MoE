// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Untersuchung der Todeserkennung der App (docs/todeserkennung-untersuchung-vorabfestlegung.md), nur an künstlichen Stellungen,
   gegen eine GTP-Attrappe (tests/todeserkennung-attrappe.js), ohne Fuego, ohne KataGo, ohne Rohdaten, ohne Rechenlauf:
     1. Kategorien (§4): K1, K2a, K2b, K3; K3 nur bei mindestens zwei belegten, abweichenden Urteilen; Fehlendes bleibt außer Betracht.
     2. Zuordnung der Einzelurteile je Kette (§9 Nr. 2) und Folgen der Ausfallschwelle (§9 Nr. 5, §6 Nr. 2): 1 bis 4 von 18 Stellungen
        ungleich: Urteil entfällt für diese Stellungen; ab 5 von 18 entfällt das Programm; nach Ausschluss wird jede Kette anhand der
        verbleibenden belegten Einzelurteile nach §4 eingestuft (Fällt Fuego aus und stimmen GNU Go und KataGo gegen die App überein,
        bleibt K2b; widersprechen sie sich, ist es K3).
     3. Wirkung (§9 Nr. 4): „Δ_Kette gegenüber GNU Go, Lauf 1“ aus Lauf 1 je Kategorie; Mechanismus: Schutzgrund × Kategorie.
     4. Gültigkeit je Teil (§6): Eingaben und Bretter ganzer Lauf, Programme einzeln, Begleitfrage eigener Teil.
     5. Begleitfrage (§9 Nr. 6): beide Fragen getrennt (Gruppen, Abweichung von D), gebunden an die `index.html` von Lauf 1.
     6. Ablauf je Stellung gegen die Attrappe: Doppellauf, ungleiche Läufe, Ausfall, abweichendes Brett, Seeds; Aufruf mit Exit 1.

   Aufruf:  node tests/todeserkennung-untersuchung.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI} = require('./rahmen');
const T = require('../auswertung/todeserkennung-untersuchung/lauf.js');
const V = require('../auswertung/zaehlvorschau-todeserkennung/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const E = ladeKI({mitNetz: false});
const N = 361, COMMIT = 'b'.repeat(40), HSHA = 'h'.repeat(64);
const ATTRAPPE = path.join(__dirname, 'todeserkennung-attrappe.js');
const gtp = (x, y) => L.zuGtp(y * 19 + x);
const KETTE = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];       /* schwarze Kette mit zwei Augen in der Ecke */
const KETTE_GTP = KETTE.map(([x, y]) => gtp(x, y));
const brettText = steine => { const a = Array(N).fill('.'); for (const [x, y] of steine) a[y * 19 + x] = 'X'; return a.join(''); };
const BRETT = brettText(KETTE);
const idx = KETTE.map(([x, y]) => y * 19 + x).sort((a, b) => a - b);
const brett = t => Uint8Array.from(t, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));

function zeile(schluessel) {
  const b = brett(BRETT), ref = V.stand(E, b, {1: 0, 2: 0}, new Set(KETTE_GTP.map(L.vonGtp)));
  return {schluessel, gruppe: 'Test', datei: 't.jsonl.gz', nr: 1, index: 2, kiFarbe: 1,
          diagnose: {anfang: {brett: BRETT, gefangen: {1: 0, 2: 0}, tote: KETTE_GTP, flaecheFinalScore: ref}, ende: {brett: BRETT, gefangen: {1: 0, 2: 0}, tote: KETTE_GTP, flaecheFinalScore: ref}}};
}
const SCH = ['alte PWA|t.jsonl.gz|1|2', 'alte PWA|t.jsonl.gz|2|2', 'alte PWA|t.jsonl.gz|3|2'];
const ROWS = SCH.map(zeile);
function mechAus(rows) {
  return {htmlSha256: 'alt', out: rows.map(z => {
    const b = brett(z.diagnose.anfang.brett), app = new Set(), t = E.toteSteineAmEnde(b);
    for (let i = 0; i < N; i++) if (t[i]) app.add(i);
    const r = V.typen(b, E.NEIGHBORS, app, new Set(z.diagnose.anfang.tote.map(L.vonGtp)));
    return {schluessel: z.schluessel, V: true, A: r.A, B: r.B};
  })};
}
const MECH = mechAus(ROWS);
const ERW1 = {stellungen: 3, V: 3, typA: {ketten: 3, stellungen: 3, inV: 3}, typB: {ketten: 0, stellungen: 0, inV: 0}, gruppenA: 3, gruppenB: 0, D: 0};
const E1 = V.auswerten(E, ROWS, {}, MECH, {commit: 'a'.repeat(40), htmlSha256: HSHA, eingaben: [{name: 'x', soll: 'a', ist: 'a', ok: true}], erwartet: ERW1, zusatz: []});
const ERW = {einheiten: 3, ketten: 3, typA: 3, typB: 0, gruppenNichtDeckung: 0, abweichungD: (E1.auswirkung.abweichungD || []).map(x => x.schluessel)};
const EIN_OK = [{name: 'x', soll: 'a', ist: 'a', ok: true}];

const rohEintrag = (p, nr, extra = {}) => ({programm: p, nr, schluessel: SCH[nr], wo: 'anfang', brett: BRETT, amZug: 1, fehler: null, brettAbweichung: false, ungleich: false,
  tot: idx, seki: [], laeufe: [{durchlauf: 1, runner: 'r1'}, {durchlauf: 2, runner: 'r1'}], ...extra});
/* gnu: GNU Go führt die Kette als tot (ROWS); fuego/katago wählbar je Stellung: 'tot', 'lebend', 'ungleich', 'ausfall', 'fehlt' */
function roh(fuego, katago) {
  const r = {fuego: {}, katago: {}, maschine: {}};
  for (const [p, z] of [['fuego', fuego], ['katago', katago]]) z.forEach((s, nr) => {
    if (s === 'fehlt') return;
    r[p][nr] = rohEintrag(p, nr, s === 'lebend' ? {tot: []} : s === 'ungleich' ? {tot: null, ungleich: true} : s === 'ausfall' ? {tot: null, fehler: 'Attrappe: Ausfall'} : {});
  });
  return r;
}
const lauf = (r, extra = {}) => T.auswerten(E, E1, ROWS, r, MECH, {commit: COMMIT, htmlSha256: HSHA, eingaben: EIN_OK, erwartet: ERW, schwelle: 2, ...extra});
const zust = o => Object.fromEntries(Object.entries(o.teile).map(([k, v]) => [k, v.gueltig]));

/* ── 1. Kategorien ───────────────────────────────────────────────── */
test('Kategorien: K1, K2a (ein Urteil), K2b (mindestens zwei, einig gegen die App), K3 (mindestens zwei, uneinig)', () => {
  pruefeGleich(T.kategorie('tot', {gnugo: 'tot', fuego: 'tot', katago: 'tot'}).kat, 'K1', 'App gleich allen');
  pruefeGleich(T.kategorie('lebend', {gnugo: 'tot', fuego: null, katago: null}).kat, 'K2a', 'nur GNU Go gegen die App');
  pruefeGleich(T.kategorie('lebend', {gnugo: 'tot', fuego: 'tot', katago: null}).kat, 'K2b', 'zwei einig gegen die App');
  pruefeGleich(T.kategorie('lebend', {gnugo: 'tot', fuego: 'tot', katago: 'tot'}).kat, 'K2b', 'drei einig gegen die App');
  pruefeGleich(T.kategorie('lebend', {gnugo: 'tot', fuego: 'lebend', katago: null}).kat, 'K3', 'zwei uneinig');
  pruefeGleich(T.kategorie('tot', {gnugo: 'tot', fuego: 'lebend', katago: 'tot'}).kat, 'K3', 'K3 unabhängig vom Status der App');
  pruefeGleich(T.kategorie('gemischt', {gnugo: 'tot', fuego: null, katago: null}).kat, 'App gemischt', 'gemischte Kette');
  pruefeGleich(T.kategorie('lebend', {gnugo: undefined, fuego: null, katago: null}).kat, 'kein Urteil', 'ohne belegtes Urteil');
  pruefeGleich(T.kategorie('lebend', {gnugo: 'tot', fuego: 'tot', katago: null}).belegt.join(), 'gnugo,fuego', 'Fehlendes bleibt außer Betracht');
});

/* ── 2. Einzelurteile, Ausfallschwelle ──────────────────────────── */
test('Je Kette stehen die Einzelurteile; die App folgt oder steht gegen Programme', () => {
  const o = lauf(roh(['lebend', 'lebend', 'lebend'], ['tot', 'tot', 'tot'])), k = o.ketten[0];
  pruefe(k.gnugo === 'tot' && k.fuego === 'lebend' && k.katago === 'tot' && k.app === 'lebend', 'Einzelurteile gelesen');
  pruefeGleich(k.kat, 'K3', 'Fuego gegen GNU Go und KataGo');
  pruefeGleich(k.appFolgt.join(), 'fuego', 'die App folgt Fuego');
  pruefeGleich(k.appGegen.join(), 'gnugo,katago', 'und steht gegen GNU Go und KataGo');
  pruefeGleich(o.vergleich.A.K3.ketten, 3, 'drei Ketten K3');
  pruefeGleich(o.vergleich.folgt[1], 3, 'jede folgt einem Programm');
  pruefeGleich(o.gueltig, true, 'alles gültig');
});

test('Ausfallschwelle: 1 Stellung ungleich: Urteil entfällt nur dort; ab der Schwelle entfällt das Programm', () => {
  const eins = lauf(roh(['ungleich', 'lebend', 'lebend'], ['tot', 'tot', 'tot']));
  pruefe(eins.ketten[0].fuego === null && /Doppelläufe/.test(eins.ketten[0].fehlt.fuego), 'Urteil dieser Stellung entfällt, mit Grund');
  pruefe(eins.ketten[1].fuego === 'lebend', 'andere Stellungen behalten das Urteil');
  pruefeGleich(eins.ketten[0].kat, 'K2b', 'ohne Fuego: GNU Go und KataGo einig gegen die App');
  pruefeGleich(eins.ketten[1].kat, 'K3', 'mit Fuego: uneinig');
  pruefeGleich(eins.teile['Urteile Fuego'].gueltig, true, 'unterhalb der Schwelle bleibt das Programm gültig');
  pruefeGleich(eins.urteile.fuego.fehlend.length, 1, 'fehlendes Urteil wird ausgewiesen');
  const zwei = lauf(roh(['ungleich', 'ungleich', 'lebend'], ['tot', 'tot', 'tot']));
  pruefeGleich(zwei.urteile.fuego.ausgefallen, true, 'ab der Schwelle entfällt das Programm');
  pruefe(zwei.ketten.every(k => k.fuego === null && /entfällt/.test(k.fehlt.fuego)), 'für alle Ketten, auch für die mit gültigem Urteil');
  pruefeGleich(zwei.teile['Urteile Fuego'].gueltig, false, 'Teil „Urteile Fuego“ ungültig');
  pruefe(zwei.teile['Urteile KataGo'].gueltig && zwei.teile['Kategorien und Wirkung'].gueltig && zwei.teile.Mechanismus.gueltig, 'die übrigen Teile bleiben gültig');
  pruefeGleich(zwei.gueltig, false, 'der Lauf wird rot');
});

test('Nach Ausschluss eines Programms: jede Kette nach §4 aus den verbleibenden Einzelurteilen (K2b bleibt möglich)', () => {
  const einig = lauf(roh(['ungleich', 'ungleich', 'ungleich'], ['tot', 'tot', 'tot']));
  pruefe(einig.ketten.every(k => k.kat === 'K2b'), 'Fuego fällt aus, GNU Go und KataGo stimmen gegen die App überein: K2b');
  pruefeGleich(einig.vergleich.A.K2b.ketten, 3, 'K2b gezählt');
  const uneinig = lauf(roh(['ungleich', 'ungleich', 'ungleich'], ['lebend', 'lebend', 'lebend']));
  pruefe(uneinig.ketten.every(k => k.kat === 'K3'), 'GNU Go und KataGo widersprechen sich: K3');
  const nurGnu = lauf(roh(['ungleich', 'ungleich', 'ungleich'], ['ausfall', 'ausfall', 'fehlt']));
  pruefe(nurGnu.ketten.every(k => k.kat === 'K2a'), 'bleibt nur GNU Go: K2a, K3 gibt es nicht');
  pruefe(/technischer Ausfall/.test(nurGnu.ketten[0].fehlt.katago) || /entfällt/.test(nurGnu.ketten[0].fehlt.katago), 'der Grund steht bei der Kette');
  pruefeGleich(nurGnu.urteile.fuego.ausgefallen && nurGnu.urteile.katago.ausgefallen, true, 'beide Programme ausgefallen');
  pruefe(Z_bericht(nurGnu).includes('das Programm entfällt für die gesamte Hauptauswertung'), 'der Bericht weist das fehlende Programm mit Grund aus');
});
const Z_bericht = o => T.bericht(o);

test('Fehlende Dateien, Ausfälle und ungleiche Läufe zählen gleich zur Schwelle; der Zustand steht je Stellung', () => {
  const o = lauf(roh(['fehlt', 'ausfall', 'lebend'], ['tot', 'tot', 'tot']));
  pruefeGleich(o.urteile.fuego.fehlend.map(x => x.zustand).join(), 'fehlt,ausfall', 'Zustand je Stellung');
  pruefeGleich(o.urteile.fuego.ausgefallen, true, 'zwei fehlende Urteile erreichen die Schwelle 2');
});

/* ── 3. Wirkung und Mechanismus ─────────────────────────────────── */
test('Wirkung: „Δ_Kette gegenüber GNU Go, Lauf 1“ je Kategorie, aus Lauf 1 übernommen; K2b getrennt nach Null', () => {
  const o = lauf(roh(['ungleich', 'ungleich', 'ungleich'], ['tot', 'tot', 'tot']));
  pruefeGleich(o.wirkung.spalte, 'Δ_Kette gegenüber GNU Go, Lauf 1', 'Spaltenname');
  pruefeGleich(o.wirkung.jeKategorie.K2b.n, 3, 'drei Ketten in K2b');
  pruefe(o.ketten.every(k => k.deltaKette === E1.ketten.find(x => x.einheit === k.einheit).deltaKette), 'Werte aus Lauf 1');
  pruefeGleich(o.wirkung.k2bNull + o.wirkung.k2bNichtNull, 3, 'K2b nach Null und Nicht-Null');
  const b = T.bericht(o);
  pruefe(b.includes('Δ_Kette gegenüber GNU Go, Lauf 1') && b.includes('wenn allein diese Kette von der App-Einstufung auf die GNU-Go-Einstufung umgestellt wird'), 'Bericht erklärt die Spalte');
});

test('Mechanismus: Schutzgrund aus mech.json, Kreuztabelle Schutzgrund × Kategorie', () => {
  pruefeGleich(T.schutzgrund('A', {schutz: {benson: true, augen: 2, gross: true, offen: false}}), 'Benson + zwei Augen + großes Auge', 'mehrere Gründe');
  pruefeGleich(T.schutzgrund('A', {schutz: {benson: false, augen: 2, gross: false, offen: false}}), 'zwei Augen', 'zwei Augen');
  pruefeGleich(T.schutzgrund('A', null), 'kein Verband', 'ohne Verband');
  pruefeGleich(T.schutzgrund('B', null), 'Typ B (App tot, kein Verband)', 'Typ B');
  const o = lauf(roh(['lebend', 'lebend', 'lebend'], ['tot', 'tot', 'tot']));
  pruefeGleich(o.mechanismus.kreuztabelle['kein Verband'].K3, 3, 'Kreuztabelle');
});

/* ── 4. Gültigkeit je Teil ──────────────────────────────────────── */
test('Nr. 1 (Eingaben, Bretter, Lauf 1): der ganze Lauf erhält kein Urteil', () => {
  const r0 = roh(['lebend', 'lebend', 'lebend'], ['tot', 'tot', 'tot']);
  const falsch = lauf(r0, {eingaben: [{name: 'Rohdaten', soll: 'a', ist: 'b', ok: false}]});
  pruefe(Object.values(zust(falsch)).every(x => !x), 'Prüfsumme: alle Teile ungültig');
  pruefe(/Rohdaten/.test(falsch.teile['Kategorien und Wirkung'].gruende.join()), 'Grund nennt die Eingabe');
  const anders = roh(['lebend', 'lebend', 'lebend'], ['tot', 'tot', 'tot']); anders.fuego[0].brett = BRETT.replace('X', '.');
  pruefe(Object.values(zust(lauf(anders))).every(x => !x), 'Brett ungleich der Stufe-C-Belegung: alles ungültig');
  const abw = roh(['lebend', 'lebend', 'lebend'], ['tot', 'tot', 'tot']); abw.katago[1].brettAbweichung = true;
  pruefe(Object.values(zust(lauf(abw))).every(x => !x), 'Brettabweichung im Programm: alles ungültig');
  const kurz = lauf(r0, {commit: 'abc'});
  pruefe(!kurz.teile['Eingaben und Bretter'].gueltig, 'verkürzter Commit');
  const ohne = JSON.parse(JSON.stringify(E1)); ohne.ketten[0].steine = 99;
  const o = T.auswerten(E, ohne, ROWS, r0, MECH, {commit: COMMIT, htmlSha256: HSHA, eingaben: EIN_OK, erwartet: ERW, schwelle: 2});
  pruefe(!o.teile['Eingaben und Bretter'].gueltig && /nicht gefunden/.test(o.teile['Eingaben und Bretter'].gruende.join()), 'Kette aus Lauf 1 nicht gefunden');
  const zahl = lauf(r0, {erwartet: {...ERW, ketten: 81}});
  pruefe(!zahl.teile['Eingaben und Bretter'].gueltig, 'andere Kettenzahl als in Lauf 1');
});

test('Begleitfrage ist ein eigener Teil, gebunden an die index.html von Lauf 1; beide Fragen getrennt', () => {
  const r0 = roh(['lebend', 'lebend', 'lebend'], ['tot', 'tot', 'tot']), o = lauf(r0);
  pruefeGleich(o.teile.Begleitfrage.gueltig, true, 'gültig mit den erwarteten Zahlen (hier keine Gruppe außerhalb von Typ A)');
  pruefeGleich(o.begleitfrage.gruppen.length, 0, 'Frage (a): keine Gruppen in Ketten, die nicht Typ A sind');
  pruefeGleich(o.begleitfrage.einheiten.length, 3, 'Stein- und Punktunterschied je Einheit');
  const falsch = lauf(r0, {erwartet: {...ERW, gruppenNichtDeckung: 5}});
  pruefeGleich(falsch.teile.Begleitfrage.gueltig, false, 'andere Gruppenzahl als in Lauf 1: Begleitfrage ungültig');
  pruefe(falsch.teile['Kategorien und Wirkung'].gueltig && falsch.teile.Mechanismus.gueltig && falsch.teile['Urteile Fuego'].gueltig, 'die Hauptteile bleiben gültig');
  const html = lauf(r0, {htmlSha256: 'x'.repeat(64)});
  pruefeGleich(html.teile.Begleitfrage.gueltig, false, 'andere index.html als in Lauf 1: nur die Begleitfrage ungültig');
  pruefe(/an den Stand von Lauf 1 gebunden/.test(html.teile.Begleitfrage.gruende.join()), 'mit Grund');
  pruefe(html.teile['Kategorien und Wirkung'].gueltig, 'Kategorien unberührt');
  const E1b = JSON.parse(JSON.stringify(E1)); E1b.auswirkung.abweichungD = [{schluessel: SCH[0], deltaGesKI: 54, D: 52}];
  const abw = T.auswerten(E, E1b, ROWS, r0, MECH, {commit: COMMIT, htmlSha256: HSHA, eingaben: EIN_OK, erwartet: {...ERW, abweichungD: [SCH[0]]}, schwelle: 2});
  pruefeGleich(abw.begleitfrage.abweichungD.length, 1, 'Frage (b): die Einheit mit Abweichung von D wird untersucht');
  pruefe(typeof abw.begleitfrage.abweichungD[0].erklaert === 'boolean' && abw.begleitfrage.abweichungD[0].luecke === -2, 'Lücke D − Δ_ges und „erklärt“ stehen da');
  const b = T.bericht(abw);
  pruefe(b.includes('### (a)') && b.includes('### (b)'), 'der Bericht trennt (a) und (b)');
});

/* ── 6. Ablauf je Stellung ──────────────────────────────────────── */
function datenVerz() {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'todeserkennung-u-'));
  fs.mkdirSync(path.join(t, 'daten', 'teile'), {recursive: true});
  fs.writeFileSync(path.join(t, 'daten', 'teile', 'teil-1.jsonl'), ROWS.map(r => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(path.join(t, 'lauf1.json'), JSON.stringify(E1));
  return t;
}
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};
const stellung = (t, programm, nr, env) => mitEnv(env, () => T.stellung({programm, nr, daten: path.join(t, 'daten'), lauf1: path.join(t, 'lauf1.json'), pfad: ATTRAPPE, modell: 'netz', konfig: 'konfig'}));

test('Stellung gegen die Attrappe: zwei Läufe in frischen Prozessen, gleiche Tot-Listen, feste Seeds', async () => {
  const t = datenVerz();
  const f = await stellung(t, 'fuego', 1, {ATTRAPPE_TOT: KETTE_GTP.join(' ')});
  pruefeGleich(f.ungleich, false, 'Doppellauf gleich'); pruefeGleich(f.tot.join(), idx.join(), 'Tot-Liste gelesen'); pruefeGleich(f.laeufe.length, 2, 'zwei Läufe');
  pruefeGleich(f.seed, 29400001, 'Seed von Fuego: 29400000 + Stellungsnummer'); pruefeGleich(f.schluessel, SCH[1], 'Einheit'); pruefeGleich(f.wo, 'anfang', 'Anfangsstellung');
  const k = await stellung(t, 'katago', 2, {ATTRAPPE_TOT: KETTE_GTP.join(' '), ATTRAPPE_SEKI: ''});
  pruefeGleich(k.seed, 'todeserkennung-katago-2', 'Seed von KataGo'); pruefeGleich(k.ungleich, false, 'gleich'); pruefeGleich(k.tot.join(), idx.join(), 'Tot-Liste'); pruefe(Array.isArray(k.seki), 'Seki-Liste gelesen');
  pruefe(f.brett === BRETT && f.amZug === 1, 'Brett und Seite am Zug (KI-Farbe) stehen im Ergebnis');
});

test('Ungleiche Doppelläufe, technischer Ausfall und abweichendes Brett werden als eigene Zustände festgehalten', async () => {
  const t = datenVerz(), zaehler = path.join(t, 'zaehler');
  /* die Attrappe nennt im zweiten Lauf zusätzlich den ersten besetzten Punkt (B19) als tot; er steht hier nicht in der Liste */
  const u = await stellung(t, 'fuego', 0, {ATTRAPPE_TOT: KETTE_GTP.slice(1).join(' '), ATTRAPPE_UNRUHIG: zaehler});
  pruefe(u.ungleich === true && u.tot === null && !u.fehler, 'ungleiche Läufe: kein Urteil, kein Ausfall');
  const f = await stellung(t, 'katago', 0, {ATTRAPPE_FEHLER: '1'});
  pruefe(f.fehler && /Fehler/.test(f.fehler) && f.tot === null, 'technischer Ausfall');
  const b = await stellung(t, 'fuego', 0, {ATTRAPPE_BRETT_FALSCH: '1'});
  pruefe(b.brettAbweichung === true && /weicht bei/.test(b.fehler), 'abweichendes Brett nach dem Aufbau');
  pruefe(!(await stellung(t, 'katago', 0, {ATTRAPPE_TOT: KETTE_GTP.slice(1).join(' '), ATTRAPPE_UNRUHIG: path.join(t, 'z2')})).fehler, 'unruhige Läufe sind kein Ausfall');
});

test('Aufruf: bericht mit falscher Eingabe-Prüfsumme endet mit Exit 1 und schreibt den Bericht; stellung mit Bedienfehler Exit 2', () => {
  const t = datenVerz(), aus = path.join(t, 'aus'), rohV = path.join(t, 'roh');
  fs.mkdirSync(rohV); fs.writeFileSync(path.join(t, 'zip'), 'unecht'); fs.writeFileSync(path.join(t, 'mech.json'), JSON.stringify(MECH));
  const lauf1 = path.join(__dirname, '..', 'auswertung', 'todeserkennung-untersuchung', 'lauf.js');
  const r = spawnSync(process.execPath, [lauf1, 'bericht', '--roh', rohV, '--aus', aus, '--commit', COMMIT, '--html', path.join(__dirname, '..', 'index.html'),
    '--daten', path.join(t, 'daten'), '--zip', path.join(t, 'zip'), '--lauf1', path.join(t, 'lauf1.json'), '--mech', path.join(t, 'mech.json')], {encoding: 'utf8'});
  pruefeGleich(r.status, 1, 'Exit 1');
  const b = fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8');
  pruefe(b.includes('KEIN URTEIL für:') && b.includes('Eingaben und Bretter'), 'der Bericht nennt die ungültigen Teile');
  pruefe(fs.existsSync(path.join(aus, 'ergebnis.json')), 'ergebnis.json entsteht trotzdem');
  pruefeGleich(spawnSync(process.execPath, [lauf1, 'stellung', '--programm', 'fuego'], {encoding: 'utf8'}).status, 2, 'Bedienfehler: Exit 2');
});

test('Die festgelegten Eingabe-Prüfsummen stimmen mit den Dateien im Repository überein', () => {
  const w = path.join(__dirname, '..');
  const r = T.pruefeEingaben({zip: path.join(w, 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip'),
    lauf1: path.join(w, 'docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json'), mech: path.join(w, 'docs/daten/zaehlung-mechanismus/mech.json')});
  pruefeGleich(r.length, 3, 'drei Eingaben');
  for (const e of r) pruefe(e.ok, `${e.name}: ${e.ist} ≠ ${e.soll}`);
});

laufeTests('Todeserkennung: Untersuchung der Einstufungen an der Auswahl').then(ok => process.exit(ok ? 0 : 1));
