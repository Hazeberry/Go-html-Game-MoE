// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Ausweitung der Untersuchung der Todeserkennung (docs/todeserkennung-ausweitung-vorabfestlegung.md), nur an künstlichen Stellungen, gegen die
   GTP-Attrappe tests/todeserkennung-attrappe.js, ohne Fuego, ohne KataGo, ohne Rohdaten, ohne Rechenlauf:
     1. Auswahl: nur Stellungen mit Typ A oder B, die kein V sind; Ausfallschwelle je Stellungszahl (13 bis 15: ab 4, 16 und 17: ab 5; vier von 16 zulässig).
     2. Ausgangsstellung (§3, §9 Nr. 2): KI-Farbe am Zug nach dem Gegnerpass; Zugrecht je Programm unabhängig: fehlt es oder ist es falsch, fehlt das Urteil
        dieses Programms für die Stellung (KataGo „Next player“, Fuego Nachweis über den Aufbau oder showboard), das andere Programm bleibt unberührt.
     3. Auswertung: Kategorien aus den verbleibenden Urteilen, Ausfall ab der Schwelle, „Δ_Kette gegenüber GNU Go“ neu gerechnet in ganzen Punkten,
        Wirkung als eigener Teil (scheitert allein die Punktrechnung, bleiben die Statusurteile gültig), Nr. 1 ganzer Lauf.
     4. Zusammenstellung neben den 81 Ketten mit eigenem Nenner, keine gemeinsame Quote.
     5. Aufruf der drei Befehle; Eingabe-Prüfsummen gegen die Dateien im Repository.

   Aufruf:  node tests/todeserkennung-ausweitung.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI} = require('./rahmen');
const A = require('../auswertung/todeserkennung-ausweitung/lauf.js');
const T = require('../auswertung/todeserkennung-untersuchung/lauf.js');
const V = require('../auswertung/zaehlvorschau-todeserkennung/lauf.js');
const G = require('../auswertung/zaehlung-mechanismus/gemeinsam.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const E = ladeKI({mitNetz: false});
const N = 361, COMMIT = 'c'.repeat(40), HSHA = 'h'.repeat(64);
const ATTRAPPE = path.join(__dirname, 'todeserkennung-attrappe.js');
const LAUF = path.join(__dirname, '..', 'auswertung', 'todeserkennung-ausweitung', 'lauf.js');
const gtp = (x, y) => L.zuGtp(y * 19 + x);
const KETTE = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
const KETTE_GTP = KETTE.map(([x, y]) => gtp(x, y));
const idx = KETTE.map(([x, y]) => y * 19 + x).sort((a, b) => a - b);
const text = (steine, f = 'X') => { const a = Array(N).fill('.'); for (const [x, y] of steine) a[y * 19 + x] = f; return a.join(''); };
const BRETT = text(KETTE);
const BRETT_MIT_WEISS = text(KETTE).split('').map((c, i) => (i === 18 * 19 + 18 ? 'O' : c)).join('');   /* ein weißer Stein in der Ecke unten rechts */
const brett = t => Uint8Array.from(t, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));

/* Stufe-C-Zeile: GNU Go führt die Kette als tot; ki = 2 (Weiß) heißt: Referenz −7,5 ist für die KI positiv, also kein V; ki = 1 heißt V */
function zeile(schluessel, ki, opt = {}) {
  const b = brett(opt.brett || BRETT), gnu = opt.gnuTote === undefined ? KETTE_GTP : opt.gnuTote;
  const ref = V.stand(E, b, {1: 0, 2: 0}, new Set(gnu.map(L.vonGtp))) + (opt.referenzFehler || 0);
  return {schluessel, gruppe: 'Test', datei: 't.jsonl.gz', nr: 1, index: 2, kiFarbe: ki,
          diagnose: {anfang: {brett: opt.brett || BRETT, gefangen: {1: 0, 2: 0}, tote: gnu, flaecheFinalScore: ref}}};
}
const sch = i => `alte PWA|t.jsonl.gz|${i}|2`;
const mechAus = rows => ({htmlSha256: 'alt', out: rows.map(z => {
  const b = brett(z.diagnose.anfang.brett), app = new Set(), t = E.toteSteineAmEnde(b);
  for (let i = 0; i < N; i++) if (t[i]) app.add(i);
  const r = V.typen(b, E.NEIGHBORS, app, new Set(z.diagnose.anfang.tote.map(L.vonGtp)));
  return {schluessel: z.schluessel, V: G.istV(z), A: r.A, B: r.B};
})});
/* fünf Stellungen außerhalb von V mit je einer Typ-A-Kette (KI Weiß), eine V-Stellung, eine Stellung ohne Kette */
const ROWS = [zeile(sch(1), 2), zeile(sch(2), 1), zeile(sch(3), 2), zeile(sch(4), 2), zeile(sch(5), 2), zeile(sch(6), 2), zeile(sch(7), 1, {gnuTote: []})];
const MECH = mechAus(ROWS);
const NICHT_V = [0, 2, 3, 4, 5];   /* Zeilenindizes der Einheiten */
const ERW = {ketten: 5, typA: 5, typB: 0};
const EIN_OK = [{name: 'x', soll: 'a', ist: 'a', ok: true}];
const UNT = {ketten: [{einheit: 'u1', typ: 'A', kat: 'K2b'}, {einheit: 'u1', typ: 'A', kat: 'K2b'}, {einheit: 'u2', typ: 'B', kat: 'K2b'}]};

const rohE = (p, nr, extra = {}) => ({programm: p, nr, schluessel: ROWS[NICHT_V[nr]].schluessel, wo: 'anfang', brett: BRETT, amZug: 2, fehler: null, brettAbweichung: false, ungleich: false,
  zugrechtFehlt: false, tot: idx, seki: [], laeufe: [{durchlauf: 1, runner: 'r'}, {durchlauf: 2, runner: 'r'}], ...extra});
/* je Stellung: 'tot', 'lebend', 'zugrecht', 'ungleich', 'ausfall' */
function roh(fuego, katago) {
  const r = {fuego: {}, katago: {}, maschine: {}};
  for (const [p, z] of [['fuego', fuego], ['katago', katago]]) z.forEach((s, nr) => {
    r[p][nr] = rohE(p, nr, s === 'lebend' ? {tot: []} : s === 'zugrecht' ? {tot: null, zugrechtFehlt: true, zugrechtGrund: 'Lauf 1: Zugrecht Schwarz statt Weiß (showboard)'} : s === 'ungleich' ? {tot: null, ungleich: true} : s === 'ausfall' ? {tot: null, fehler: 'Attrappe'} : {});
  });
  return r;
}
const lauf = (r, extra = {}) => A.auswerten(E, ROWS, r, MECH, UNT, {commit: COMMIT, htmlSha256: HSHA, eingaben: EIN_OK, erwartet: ERW, ...extra});
const ALLE_TOT = ['tot', 'tot', 'tot', 'tot', 'tot'];

/* ── 1. Auswahl und Schwelle ─────────────────────────────────────── */
test('Auswahl: nur Stellungen mit Typ A oder B, die kein V sind; Reihenfolge und KI-Farbe bleiben', () => {
  const ein = A.einheiten(MECH, ROWS);
  pruefeGleich(ein.length, 5, 'fünf Stellungen');
  pruefeGleich(ein.map(e => e.schluessel).join(), [sch(1), sch(3), sch(4), sch(5), sch(6)].join(), 'V-Stellung und Stellung ohne Kette fehlen');
  pruefeGleich(ein.map(e => e.nr).join(), '0,1,2,3,4', 'Nummern fortlaufend');
  pruefe(ein.every(e => e.kiFarbe === 2 && e.brett === BRETT && e.gnugoTote.length === 6), 'Brett, Tot-Liste und KI-Farbe aus der Stufe-C-Zeile');
});

test('Ausfallschwelle: mehr als ein Viertel der Stellungen (13 bis 15: ab 4, 16 und 17: ab 5; vier von 16 sind zulässig)', () => {
  const s = n => A.schwelle(n);
  pruefeGleich([13, 14, 15, 16, 17].map(s).join(), '4,4,4,5,5', 'Schwellen');
  pruefe(4 < s(16), 'vier Ausfälle bei 16 Stellungen sind genau ein Viertel und zulässig');
  pruefe(4 >= s(15) && 3 < s(13), 'bei 13 bis 15 greift die Schwelle ab 4');
});

/* ── 2. Ausgangsstellung und Zugrecht ───────────────────────────── */
test('Aufbau: KI-Farbe am Zug nach dem Gegnerpass; ohne KI-Farbe nur die Belegung (Untersuchung)', () => {
  const ohne = T.aufbauBefehle(BRETT_MIT_WEISS, null);
  pruefe(ohne.soll === null && !ohne.befehle.some(b => /pass/.test(b)), 'ohne KI-Farbe kein Pass');
  const schwarz = T.aufbauBefehle(BRETT_MIT_WEISS, 1);
  pruefeGleich(schwarz.pass, false, 'Weiß setzte zuletzt, Schwarz ist am Zug: kein Pass nötig');
  const weiss = T.aufbauBefehle(BRETT_MIT_WEISS, 2);
  pruefeGleich(weiss.pass, true, 'KI Weiß: Schwarz (Gegner) passt');
  pruefeGleich(weiss.befehle[weiss.befehle.length - 1], 'play black pass', 'der Pass des Gegners ist der letzte Befehl');
  const gemischt = 'OX'.padEnd(361, '.');
  pruefeGleich(T.aufbauBefehle(gemischt, 1).befehle.join(','), 'play black B19,play white A19', 'auch bei letztem schwarzen Brettpunkt setzt Weiß zuletzt');
  pruefeGleich(T.aufbauBefehle(gemischt, 2).befehle.at(-1), 'play black pass', 'nach dem weißen Stein stellt der schwarze Pass Weiß ans Spiel');
  pruefeGleich(T.aufbauBefehle(gemischt).befehle[0], 'play white A19', 'frühere Untersuchung behält ihre Brettreihenfolge');
  const nurSchwarz = T.aufbauBefehle(BRETT, 1);
  pruefeGleich(nurSchwarz.befehle[nurSchwarz.befehle.length - 1], 'play white pass', 'nur Schwarz auf dem Brett, KI Schwarz: Weiß (Gegner) passt');
  pruefeGleich(T.aufbauBefehle(BRETT, 2).pass, false, 'nur Schwarz auf dem Brett, KI Weiß: Weiß ist schon am Zug');
});

test('Zugrecht lesen: showboard, Nachweis über den Aufbau', () => {
  pruefeGleich(T.naechsterSpielerAus('= MoveNum: 0\nNext player: White'), 2, 'Weiß');
  pruefeGleich(T.naechsterSpielerAus('Next player: Black'), 1, 'Schwarz');
  pruefeGleich(T.naechsterSpielerAus('= ohne Angabe'), null, 'nicht lesbar');
  const log = [{befehl: 'play black A1', antwort: '='}, {befehl: 'play white B2', antwort: '='}];
  pruefeGleich(T.zugrechtAusLog(log), 1, 'nach Weiß ist Schwarz am Zug');
  pruefeGleich(T.zugrechtAusLog([...log, {befehl: 'play black pass', antwort: '='}]), 2, 'nach dem Pass von Schwarz ist Weiß am Zug');
  pruefeGleich(T.zugrechtAusLog([{befehl: 'play black A1', antwort: '? illegal'}]), null, 'eine abgelehnte Antwort belegt nichts');
  pruefeGleich(T.zugrechtAusLog([]), null, 'ohne play-Befehle nichts belegt');
});

const einheitenJson = () => A.einheiten(MECH, ROWS).map(e => ({nr: e.nr, schluessel: e.schluessel, kiFarbe: 2, brett: e.brett}));
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};
const stellung = (programm, env, nr = 0) => mitEnv({ATTRAPPE_TOT: KETTE_GTP.join(' '), ...env}, () => T.stellung({programm, nr, einheiten: einheitenJson(), pfad: ATTRAPPE, modell: 'netz', konfig: 'konfig',
  zugrecht: true, seedFuego0: A.SEED0_FUEGO, seedKata: A.seedKata}));

test('Stellung gegen die Attrappe: KI Weiß am Zug nach dem Gegnerpass, beide Programme, feste Seeds der Ausweitung', async () => {
  const f = await stellung('fuego', {}), k = await stellung('katago', {});
  pruefe(f.zugrecht && f.zugrecht.ok === true && f.laeufe.length === 2 && f.laeufe.every(l => l.zugrecht && l.zugrecht.ok), 'Zugrecht steht im Ergebnis und je Lauf');
  pruefeGleich(f.laeufe[0].zugrecht.ok, true, 'Fuego: Zugrecht belegt'); pruefeGleich(f.laeufe[0].zugrecht.beleg, 'showboard', 'direkte Abfrage, wenn Fuego sie liefert');
  pruefeGleich(f.laeufe[0].zugrecht.ist, 2, 'Weiß am Zug'); pruefeGleich(f.laeufe[0].zugrecht.pass, false, 'nur Schwarz auf dem Brett: Weiß ist nach dem Aufbau schon am Zug, kein Pass nötig');
  /* mit einem weißen Stein setzt Weiß zuletzt: Schwarz (Gegner) muss passen, damit die KI (Weiß) am Zug ist */
  const mitWeiss = await mitEnv({ATTRAPPE_TOT: KETTE_GTP.join(' ')}, () => T.stellung({programm: 'katago', nr: 0, einheiten: [{nr: 0, schluessel: 'x', kiFarbe: 2, brett: BRETT_MIT_WEISS}],
    pfad: ATTRAPPE, modell: 'netz', konfig: 'konfig', zugrecht: true, seedFuego0: A.SEED0_FUEGO, seedKata: A.seedKata}));
  pruefe(mitWeiss.laeufe[0].zugrecht.pass === true && mitWeiss.laeufe[0].zugrecht.ok === true && mitWeiss.laeufe[0].zugrecht.ist === 2, 'mit weißem Stein: der Gegnerpass wurde angehängt, Weiß am Zug belegt');
  pruefeGleich(k.laeufe[0].zugrecht.ok, true, 'KataGo: Zugrecht belegt'); pruefeGleich(k.zugrechtFehlt, false, 'kein Fehlen');
  pruefeGleich(f.tot.join(), idx.join(), 'Urteil gelesen'); pruefeGleich(f.seed, 29500000, 'Seed von Fuego: 29500000 + Stellungsnummer');
  pruefeGleich(k.seed, 'todeserkennung-katago-ausweitung-0', 'Seed von KataGo');
});

test('Fuego ohne Abfrage: Nachweis über den Aufbau; falsche Farbe oder falsches Zugrecht: das Urteil fehlt', async () => {
  const ohne = await stellung('fuego', {ATTRAPPE_NEXT: 'aus'});
  pruefeGleich(ohne.laeufe[0].zugrecht.beleg, 'Aufbau', 'Nachweis über den Aufbau'); pruefeGleich(ohne.zugrechtFehlt, false, 'verlässlich belegt'); pruefe(ohne.tot !== null, 'Urteil vorhanden');
  const falsch = await stellung('fuego', {ATTRAPPE_NEXT: 'falsch'});
  pruefe(falsch.zugrechtFehlt === true && falsch.tot === null && !falsch.ungleich && !falsch.fehler, 'abgefragte falsche Farbe: Urteil fehlt, kein Ausfall');
  pruefe(/Zugrecht Schwarz statt Weiß/.test(falsch.zugrechtGrund), 'mit Grund');
  const kata = await stellung('katago', {ATTRAPPE_NEXT: 'falsch'});
  pruefe(kata.zugrechtFehlt === true && kata.tot === null, 'KataGo: „Next player“ weicht ab: Urteil fehlt');
});

test('Die beiden Programme werden unabhängig beurteilt: fehlt Fuegos Urteil in einer Stellung, bleibt das von KataGo', async () => {
  const f = await stellung('fuego', {ATTRAPPE_NEXT: 'falsch'}), k = await stellung('katago', {});
  pruefe(f.zugrechtFehlt && !k.zugrechtFehlt && k.tot !== null, 'Fuego fehlt, KataGo da');
  const r = roh(['zugrecht', 'tot', 'tot', 'tot', 'tot'], ALLE_TOT), o = lauf(r);
  pruefe(o.ketten[0].fuego === null && /Zugrecht/.test(o.ketten[0].fehlt.fuego), 'Fuegos Urteil fehlt mit Grund');
  pruefe(o.ketten[0].katago === 'tot' && o.ketten[0].gnugo === 'tot', 'die anderen Urteile bleiben');
  pruefeGleich(o.ketten[0].kat, 'K2b', 'ohne Fuego: GNU Go und KataGo einig gegen die App');
  pruefeGleich(o.urteile.fuego.fehlend[0].zustand, 'zugrecht', 'Zustand „zugrecht“');
  pruefeGleich(o.teile['Urteile Fuego'].gueltig, true, 'eine fehlende Stellung bleibt unter der Schwelle');
});

/* ── 3. Auswertung ──────────────────────────────────────────────── */
test('Schwelle und Ausfall: bei 5 Stellungen ab 2 fehlenden Urteilen entfällt das Programm, danach Einstufung aus den verbleibenden Urteilen', () => {
  const o = lauf(roh(['zugrecht', 'ungleich', 'tot', 'tot', 'tot'], ALLE_TOT));
  pruefeGleich(o.auswahl.schwelle, 2, 'Schwelle bei 5 Stellungen');
  pruefeGleich(o.urteile.fuego.ausgefallen, true, 'Fuego entfällt');
  pruefeGleich(o.teile['Urteile Fuego'].gueltig, false, 'Teil ungültig'); pruefeGleich(o.gueltig, false, 'Lauf rot');
  pruefe(o.ketten.every(k => k.fuego === null && k.kat === 'K2b'), 'GNU Go und KataGo einig gegen die App: K2b bleibt');
  const uneinig = lauf(roh(['ausfall', 'ausfall', 'ausfall', 'ausfall', 'ausfall'], ['lebend', 'lebend', 'lebend', 'lebend', 'lebend']));
  pruefe(uneinig.ketten.every(k => k.kat === 'K3'), 'GNU Go und KataGo uneinig: K3');
  const eins = lauf(roh(['zugrecht', 'tot', 'tot', 'tot', 'tot'], ALLE_TOT));
  pruefeGleich(eins.urteile.fuego.ausgefallen, false, '1 von 5 liegt unter der Schwelle');
});

test('Wirkung: „Δ_Kette gegenüber GNU Go“ neu gerechnet in ganzen Punkten, gültige Teile, Kategorien aus Typ A', () => {
  const o = lauf(roh(ALLE_TOT, ALLE_TOT));
  pruefeGleich(o.gueltig, true, 'alles gültig');
  pruefe(o.ketten.every(k => k.deltaKette === 361 && Number.isInteger(k.deltaKette)), 'Δ_Kette 361: Kette (Typ A) in der Vergleichsliste zusätzlich entfernt, Schwarz verliert das Brett');
  pruefe(o.ketten.every(k => k.typ === 'A' && k.kat === 'K2b' && k.app === 'lebend' && k.gnugo === 'tot'), 'K2b, App lebend');
  pruefeGleich(o.wirkung.jeKategorie.K2b.summe, 5 * 361, 'Summe');
  pruefe(Object.keys(o.teile).includes('Wirkung') && Object.keys(o.teile).includes('Kategorien') && !('Begleitfrage' in o.teile) && !('Kategorien und Wirkung' in o.teile), 'Teile: Kategorien und Wirkung getrennt, keine Begleitfrage');
  const b = A.bericht(o);
  pruefe(b.includes('neu gerechnet mit der index.html von main') && b.includes('in ganzen Punkten'), 'der Bericht sagt, dass neu gerechnet wurde');
  pruefe(b.includes('## Auswahl') && /Ausfallschwelle je Programm: ab 2 Stellungen/.test(b) && /Weiß in 5 Stellungen/.test(b), 'Auswahl, Schwelle und KI-Farbe stehen im Bericht');
});

test('Scheitert allein die Punktrechnung, bleiben die gültigen Statusurteile auswertbar (§6 Nr. 3)', () => {
  const rows = ROWS.map((z, i) => (i === 3 ? zeile(z.schluessel, 2, {referenzFehler: 1}) : z)), mech = mechAus(rows);
  const o = A.auswerten(E, rows, roh(ALLE_TOT, ALLE_TOT), mech, UNT, {commit: COMMIT, htmlSha256: HSHA, eingaben: EIN_OK, erwartet: ERW});
  pruefeGleich(o.teile.Wirkung.gueltig, false, 'nur die Wirkung ist ungültig'); pruefe(/Referenzstand/.test(o.teile.Wirkung.gruende.join()), 'Grund nennt den Referenzstand');
  pruefe(o.teile.Kategorien.gueltig && o.teile['Urteile Fuego'].gueltig && o.teile['Urteile KataGo'].gueltig && o.teile.Mechanismus.gueltig, 'Kategorien, Urteile und Mechanismus bleiben gültig');
  pruefeGleich(o.ketten.every(k => k.kat === 'K2b'), true, 'Einstufungen unverändert');
  const b = A.bericht(o);
  pruefe(b.includes('**KEIN URTEIL für die Wirkung**') && b.includes('KEIN URTEIL für:** Wirkung'), 'der Bericht nennt genau die Wirkung');
  pruefe(!/\| 361 \|/.test(b.split('## Vergleich')[0].split('### Einzelurteile')[1] || ''), 'die Δ-Spalte zeigt keine ungültigen Werte');
});

test('Nr. 1 (ganzer Lauf): falsche Prüfsumme, andere Kettenzahlen oder Abweichung von mech.json', () => {
  const r0 = roh(ALLE_TOT, ALLE_TOT);
  pruefe(Object.values(lauf(r0, {eingaben: [{name: 'x', soll: 'a', ist: 'b', ok: false}]}).teile).every(t => !t.gueltig), 'Prüfsumme: alle Teile ungültig');
  const zahl = lauf(r0, {erwartet: {...ERW, typA: 27, typB: 11, ketten: 38}});
  pruefe(!zahl.teile['Eingaben und Bretter'].gueltig && /statt 27 und 11/.test(zahl.teile['Eingaben und Bretter'].gruende.join()), 'nicht 27 und 11 Ketten: Nr. 1');
  const mech = JSON.parse(JSON.stringify(MECH)); mech.out[0].A[0].ecke += 1;
  const abw = A.auswerten(E, ROWS, r0, mech, UNT, {commit: COMMIT, htmlSha256: HSHA, eingaben: EIN_OK, erwartet: ERW});
  pruefe(!abw.teile['Eingaben und Bretter'].gueltig && /weichen von mech.json ab/.test(abw.teile['Eingaben und Bretter'].gruende.join()), 'Ketten weichen von mech.json ab');
  const anders = roh(ALLE_TOT, ALLE_TOT); anders.katago[2].brett = BRETT.replace('X', '.');
  pruefe(!lauf(anders).teile['Eingaben und Bretter'].gueltig, 'Brett ungleich der Stufe-C-Belegung');
});

/* ── 4. Zusammenstellung ────────────────────────────────────────── */
test('Zusammenstellung: 38 und 81 Ketten nebeneinander, jeweils eigener Nenner, keine gemeinsame Quote', () => {
  const z = A.zusammenstellung({ketten: [{einheit: 'e1', typ: 'A', kat: 'K2b'}, {einheit: 'e2', typ: 'A', kat: 'K3'}, {einheit: 'e2', typ: 'B', kat: 'K1'}]}, UNT);
  pruefeGleich(z.untersuchung.A.ketten, 2, 'Nenner Untersuchung Typ A'); pruefeGleich(z.untersuchung.B.ketten, 1, 'Nenner Untersuchung Typ B');
  pruefeGleich(z.ausweitung.A.ketten, 2, 'Nenner Ausweitung Typ A'); pruefeGleich(z.ausweitung.A.kat.K3.ketten, 1, 'K3 gezählt');
  pruefeGleich(z.ausweitung.A.stellungen, 2, 'Stellungen je Typ gezählt');
  const md = A.zusammenstellungMd(z);
  pruefe(md.includes('keine gemeinsame Quote') && !/119/.test(md) && /1 von 2 \(1 von 2 Stellungen\)/.test(md), 'Tabelle mit eigenem Nenner, ohne gemeinsame Quote');
  const o = lauf(roh(ALLE_TOT, ALLE_TOT));
  pruefe(A.bericht(o).includes('## Zusammenstellung mit den 81 Ketten der Untersuchung'), 'im Bericht');
  pruefe(!/119/.test(A.bericht(o)), 'keine Summe über beide Auswahlen im Bericht');
});

/* ── 5. Aufruf ───────────────────────────────────────────────────── */
function dateien() {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'todeserkennung-a-'));
  fs.mkdirSync(path.join(t, 'daten', 'teile'), {recursive: true});
  fs.writeFileSync(path.join(t, 'daten', 'teile', 'teil-1.jsonl'), ROWS.map(r => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(path.join(t, 'mech.json'), JSON.stringify(MECH));
  fs.writeFileSync(path.join(t, 'untersuchung.json'), JSON.stringify(UNT));
  fs.writeFileSync(path.join(t, 'zip'), 'unecht');
  return t;
}
test('Aufruf: einheiten schreibt einheiten.json, stellung schreibt je Programm eine Datei, bericht mit falscher Prüfsumme endet mit Exit 1', () => {
  const t = dateien(), aus = path.join(t, 'aus'), roh1 = path.join(t, 'roh');
  const e = spawnSync(process.execPath, [LAUF, 'einheiten', '--mech', path.join(t, 'mech.json'), '--daten', path.join(t, 'daten'), '--aus', aus], {encoding: 'utf8'});
  pruefeGleich(e.status, 0, 'einheiten Exit 0');
  const j = JSON.parse(fs.readFileSync(path.join(aus, 'einheiten.json'), 'utf8'));
  pruefe(j.n === 5 && j.schwelle === 2 && j.einheiten.length === 5, 'fünf Stellungen, Schwelle 2');
  const env = {...process.env, ATTRAPPE_TOT: KETTE_GTP.join(' ')};
  const s = spawnSync(process.execPath, [LAUF, 'stellung', '--programm', 'fuego', '--nr', '1', '--einheiten', path.join(aus, 'einheiten.json'), '--pfad', ATTRAPPE, '--aus', roh1], {encoding: 'utf8', env});
  pruefeGleich(s.status, 0, 'stellung Exit 0');
  const r = JSON.parse(fs.readFileSync(path.join(roh1, 'fuego-1.json'), 'utf8'));
  pruefe(r.seed === 29500001 && r.laeufe[0].zugrecht.ok === true && r.tot.length === 6, 'Seed, Zugrecht und Urteil in der Datei');
  const f = spawnSync(process.execPath, [LAUF, 'stellung', '--programm', 'fuego', '--nr', '1', '--einheiten', path.join(aus, 'einheiten.json'), '--pfad', ATTRAPPE, '--aus', roh1],
    {encoding: 'utf8', env: {...env, ATTRAPPE_NEXT: 'falsch'}});
  pruefe(f.status === 0 && /Zugrecht fehlt/.test(f.stdout), 'fehlendes Zugrecht ist ein Zustand, kein Abbruch');
  const b = spawnSync(process.execPath, [LAUF, 'bericht', '--roh', roh1, '--aus', path.join(t, 'bericht'), '--commit', COMMIT, '--html', path.join(__dirname, '..', 'index.html'),
    '--daten', path.join(t, 'daten'), '--zip', path.join(t, 'zip'), '--mech', path.join(t, 'mech.json'), '--untersuchung', path.join(t, 'untersuchung.json')], {encoding: 'utf8'});
  pruefeGleich(b.status, 1, 'bericht Exit 1'); pruefe(fs.existsSync(path.join(t, 'bericht', 'bericht.md')) && fs.existsSync(path.join(t, 'bericht', 'ergebnis.json')), 'Bericht und ergebnis.json entstehen trotzdem');
  pruefeGleich(spawnSync(process.execPath, [LAUF, 'stellung', '--programm', 'fuego'], {encoding: 'utf8'}).status, 2, 'Bedienfehler: Exit 2');
});

test('Die festgelegten Eingabe-Prüfsummen stimmen mit den Dateien im Repository überein', () => {
  const w = path.join(__dirname, '..');
  const r = A.pruefeEingaben({zip: path.join(w, 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip'), mech: path.join(w, 'docs/daten/zaehlung-mechanismus/mech.json'),
    untersuchung: path.join(w, 'docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json')});
  pruefeGleich(r.length, 3, 'drei Eingaben');
  for (const e of r) pruefe(e.ok, `${e.name}: ${e.ist} ≠ ${e.soll}`);
});

laufeTests('Todeserkennung: Ausweitung der Auswahl auf die Stellungen außerhalb von V').then(ok => process.exit(ok ? 0 : 1));
