// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zählvorschau und Todeserkennung (docs/zaehlvorschau-todeserkennung-vorabfestlegung.md), nur an künstlichen Stellungen,
   ohne Rohdaten, ohne GNU Go, ohne Rechenlauf:
     1. Kategorien (§4): K3 nur bei mindestens zwei belegten, abweichenden Urteilen; Fehlendes bleibt außer Betracht;
        K1/K2; eine Kette mit nur einem Urteil kann nicht K3 sein.
     2. Zuordnung der Urteile je Kette (§3): ein Urteil zählt nur bei gleicher Partie, gleichem Zeitpunkt, Stein für Stein
        gleicher Belegung und lesbarer Tot-Liste; der Bericht nennt je Kette die belegten Programme.
     3. Reichweite der vier Prüfungen (§6): Nr. 1 ganzer Lauf, Nr. 2 F1 bis F3, Nr. 3 nur F3, Nr. 4 nur die Zusatzeinheit.
     4. Maß (§5): Vorzeichen (App minus Vergleich), Null wird ausgewiesen, Δ je Kette und Wechselwirkung.
     5. Zuordnung zu den Gruppen, Reproduktion gegen mech.json, Zusatzeinheiten getrennt von den Hauptsummen.
     6. Aufruf: Exit 1 bei falscher Eingabe-Prüfsumme, Bericht entsteht trotzdem.

   Aufruf:  node tests/zaehlvorschau-todeserkennung.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI} = require('./rahmen');
const Z = require('../auswertung/zaehlvorschau-todeserkennung/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const E = ladeKI({mitNetz: false});
const N = 361, COMMIT = 'a'.repeat(40);

/* ── Bausteine ───────────────────────────────────────────────────── */
const gtp = (x, y) => L.zuGtp(y * 19 + x);
/* Schwarze Kette mit zwei Augen in der Ecke: Augen (0,0) und (2,0); Steine (1,0) (3,0) (0,1) (1,1) (2,1) (3,1) */
const KETTE = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
const KETTE_GTP = KETTE.map(([x, y]) => gtp(x, y));
const brettText = (steine, farbe = 'X') => { const a = Array(N).fill('.'); for (const [x, y] of steine) a[y * 19 + x] = farbe; return a.join(''); };
const BRETT = brettText(KETTE);
const mengeAus = steine => new Set(steine.map(([x, y]) => y * 19 + x));
const brett = t => Uint8Array.from(t, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));

/* Stufe-C-Zeile: GNU Go führt die Kette als tot, der Referenzstand ist die Zählung mit dieser Liste */
function zeile(schluessel = 'alte PWA|t.jsonl.gz|1|2', opt = {}) {
  const b = brett(opt.brett || BRETT), gnu = opt.gnuTote || KETTE_GTP, caps = {1: 0, 2: 0};
  const ref = Z.stand(E, b, caps, new Set(gnu.map(L.vonGtp))) + (opt.referenzFehler || 0);
  return {schluessel, gruppe: 'Test', datei: 't.jsonl.gz', nr: 1, index: 2, kiFarbe: 1,
          diagnose: {anfang: {brett: opt.brett || BRETT, gefangen: {1: 0, 2: 0}, tote: gnu, flaecheFinalScore: ref},
                     ende: {brett: opt.endeBrett || opt.brett || BRETT, gefangen: {1: 0, 2: 0}, tote: gnu, flaecheFinalScore: ref}}};
}
const quelle = (zeileObj, wo, tot, extra = {}) => ({schluessel: zeileObj.schluessel, wo, brett: zeileObj.diagnose[wo].brett, nr: 0, tot: tot === null ? null : new Set(tot), ...extra});
const EINGABEN_OK = [{name: 'x', soll: 'abc', ist: 'abc', ok: true}];
const ZU = [{id: 'Z1', schluessel: 'alte PWA|t.jsonl.gz|1|2', wo: 'anfang', steine: KETTE_GTP, farbe: 1}];
const ERW = {stellungen: 1, V: 1, typA: {ketten: 1, stellungen: 1, inV: 1}, typB: {ketten: 0, stellungen: 0, inV: 0}, gruppenA: 1, gruppenB: 0, D: 361};
function mechAus(z) {
  /* mech.json aus dem Werkzeug selbst: Ketten Typ A/B wie die Mechanismus-Untersuchung */
  const b = brett(z.diagnose.anfang.brett), app = new Set(), t = E.toteSteineAmEnde(b);
  for (let i = 0; i < N; i++) if (t[i]) app.add(i);
  const r = Z.typen(b, E.NEIGHBORS, app, new Set(z.diagnose.anfang.tote.map(L.vonGtp)));
  return {htmlSha256: 'alt', out: [{schluessel: z.schluessel, V: true, A: r.A, B: r.B}]};
}
function lauf(zeilen, quellen, mech, extra = {}) {
  return Z.auswerten(E, zeilen, quellen, mech, {commit: COMMIT, htmlSha256: 'h'.repeat(64), eingaben: EINGABEN_OK, erwartet: ERW, zusatz: ZU, ...extra});
}
const fuego = z => new Map([[z.schluessel + '||anfang', quelle(z, 'anfang', [])]]);
const kata = (z, tot) => new Map([[z.schluessel + '||anfang', quelle(z, 'anfang', tot)]]);
const gnuIdx = KETTE.map(([x, y]) => y * 19 + x);

/* ── 1. Kategorien ───────────────────────────────────────────────── */
test('K3 nur bei mindestens zwei belegten, voneinander abweichenden Urteilen; Fehlendes bleibt außer Betracht', () => {
  pruefeGleich(Z.kategorie('lebend', {gnugo: 'tot', fuego: 'lebend', katago: null}).kat, 'K3', 'zwei belegte weichen ab');
  pruefeGleich(Z.kategorie('tot', {gnugo: 'tot', fuego: 'lebend', katago: 'tot'}).kat, 'K3', 'K3 unabhängig vom Status der App');
  pruefeGleich(Z.kategorie('lebend', {gnugo: 'tot', fuego: null, katago: null}).kat, 'K2', 'nur ein Urteil: nie K3, App weicht ab');
  pruefeGleich(Z.kategorie('lebend', {gnugo: 'tot', fuego: null, katago: null}).programme, 1, 'ein belegtes Programm');
  pruefeGleich(Z.kategorie('lebend', {gnugo: 'tot', fuego: 'tot', katago: 'tot'}).kat, 'K2', 'alle gleich, App weicht ab');
  pruefeGleich(Z.kategorie('tot', {gnugo: 'tot', fuego: 'tot', katago: null}).kat, 'K1', 'App gleich allen belegten');
  pruefeGleich(Z.kategorie('gemischt', {gnugo: 'tot', fuego: null, katago: null}).kat, 'App gemischt', 'gemischte Kette wird gemeldet');
  pruefeGleich(Z.kategorie('lebend', {gnugo: undefined, fuego: null, katago: null}).kat, 'kein Urteil', 'ohne belegtes Urteil');
});

/* ── 2. Zuordnung der Urteile je Kette ──────────────────────────── */
test('Ein Urteil zählt nur bei gleicher Partie, gleichem Zeitpunkt, gleicher Brettbelegung und lesbarer Tot-Liste', () => {
  const z = zeile(), q = quelle(z, 'anfang', []);
  pruefe(Z.passt(q, z.schluessel, 'anfang', BRETT).ok, 'alles gleich: zählt');
  pruefe(!Z.passt(q, 'andere Partie', 'anfang', BRETT).ok && Z.passt(q, 'andere Partie', 'anfang', BRETT).grund === 'andere Partie', 'andere Partie');
  pruefe(Z.passt(q, z.schluessel, 'ende', BRETT).grund === 'anderer Zeitpunkt', 'anderer Zeitpunkt');
  pruefe(Z.passt(q, z.schluessel, 'anfang', brettText([[5, 5]])).grund === 'Brettbelegung verschieden', 'Brett verschieden');
  const ein = BRETT.split(''); ein[200] = 'O';
  pruefe(Z.passt(q, z.schluessel, 'anfang', ein.join('')).grund === 'Brettbelegung verschieden', 'ein einziger Stein anders');
  pruefe(Z.passt(quelle(z, 'anfang', null), z.schluessel, 'anfang', BRETT).grund === 'kein Urteil gespeichert', 'Tot-Liste nicht lesbar');
  pruefe(!Z.passt(undefined, z.schluessel, 'anfang', BRETT).ok, 'kein Urteil vorhanden');
});

test('Je Kette stehen die belegten Programme; GNU Go allein kann nicht K3 sein, drei uneinige Urteile sind K3', () => {
  const z = zeile(), m = mechAus(z);
  const nurGnu = lauf([z], {}, m);
  pruefeGleich(nurGnu.ketten.length, 1, 'eine Kette');
  const k = nurGnu.ketten[0];
  pruefe(k.typ === 'A' && k.app === 'lebend' && k.gnugo === 'tot' && k.fuego === null && k.katago === null, 'Typ A: App lebend, GNU Go tot, sonst kein Urteil');
  pruefeGleich(k.kat, 'K2', 'gegen ein Programm');
  pruefeGleich(nurGnu.vergleich.programmzahl[1], 1, 'eine Kette mit einem Urteil');
  pruefeGleich(nurGnu.vergleich.k3.length, 0, 'kein K3');
  /* Fuego sagt lebend (leere Tot-Liste), KataGo tot: zwei belegte weichen von GNU Go ab bzw. voneinander */
  const drei = lauf([z], {fuego: fuego(z), katago: kata(z, gnuIdx)}, m).ketten[0];
  pruefe(drei.gnugo === 'tot' && drei.fuego === 'lebend' && drei.katago === 'tot', 'alle drei Urteile gelesen');
  pruefeGleich(drei.kat, 'K3', 'uneinig');
  pruefeGleich(drei.programmeBelegt, 3, 'drei Programme');
  const o = lauf([z], {fuego: fuego(z), katago: kata(z, gnuIdx)}, m);
  pruefeGleich(o.vergleich.A.K3.ketten, 1, 'K3 gezählt');
  pruefeGleich(o.vergleich.k3[0].fuego, 'lebend', 'K3 mit den Urteilen der Programme');
});

test('Ein Urteil eines anderen Zeitpunkts oder mit ungleichen Doppelläufen zählt für die Kette nicht', () => {
  const z = zeile(), m = mechAus(z);
  const anderer = new Map([[z.schluessel + '||ende', quelle(z, 'ende', [])]]);
  pruefe(lauf([z], {fuego: anderer}, m).ketten[0].fuego === null, 'Fuego nur für das Ende: kein Urteil für den Anfang');
  const ungleich = new Map([[z.schluessel + '||anfang', quelle(z, 'anfang', null, {ungleich: true})]]);
  const o = lauf([z], {katago: ungleich}, m);
  pruefe(o.ketten[0].katago === null && o.ketten[0].kat === 'K2', 'ungleiche Doppelläufe: kein Urteil');
});

/* ── 3. Reichweite der vier Prüfungen ──────────────────────────── */
const zust = o => ({F1: o.teile.F1.gueltig, F2: o.teile.F2.gueltig, F3: o.teile.F3.gueltig, Z: o.teile.zusatz.Z1.gueltig, gesamt: o.gueltig});
const mitZusatzQuellen = z => ({fuego: fuego(z), katago: kata(z, gnuIdx)});

test('Ohne Beanstandung sind alle Teile gültig', () => {
  const z = zeile(), o = lauf([z], mitZusatzQuellen(z), mechAus(z));
  pruefeGleich(JSON.stringify(zust(o)), JSON.stringify({F1: true, F2: true, F3: true, Z: true, gesamt: true}), 'alles gültig');
});

test('Nr. 1 (Prüfsumme, Brettidentität): der gesamte Lauf erhält kein Urteil', () => {
  const z = zeile(), q = mitZusatzQuellen(z), m = mechAus(z);
  const falsch = lauf([z], q, m, {eingaben: [{name: 'Rohdaten', soll: 'abc', ist: 'xyz', ok: false}]});
  pruefeGleich(JSON.stringify(zust(falsch)), JSON.stringify({F1: false, F2: false, F3: false, Z: false, gesamt: false}), 'Prüfsumme: alles ungültig');
  pruefe(/Rohdaten/.test(falsch.teile.F1.gruende.join()), 'Grund nennt die Eingabe');
  const kurz = lauf([z], q, m, {commit: 'abc'});
  pruefe(!kurz.teile.F1.gueltig && !kurz.teile.zusatz.Z1.gueltig, 'verkürzter Commit: ungültig');
  const ein = BRETT.split(''); ein[300] = 'O';
  const anders = new Map([[z.schluessel + '||anfang', quelle(z, 'anfang', [], {brett: ein.join('')})]]);
  const bi = lauf([z], {...q, fuego: anders}, m);
  pruefeGleich(JSON.stringify(zust(bi)), JSON.stringify({F1: false, F2: false, F3: false, Z: false, gesamt: false}), 'Brett ungleich der Stufe-C-Belegung: alles ungültig');
  pruefeGleich(bi.brettidentitaet.ungleich, 1, 'eine ungleiche Belegung gezählt');
});

test('Nr. 2 (Kettenreproduktion): Auswahl, Vergleich und Auswirkung ohne Urteil, die Zusatzeinheit hängt an Nr. 4', () => {
  const z = zeile(), q = mitZusatzQuellen(z), m = mechAus(z);
  m.out[0].A[0].ecke += 1;   /* andere Eckpunkte als früher: gleiche Summen, nicht identische Ketten */
  const o = lauf([z], q, m);
  pruefeGleich(JSON.stringify(zust(o)), JSON.stringify({F1: false, F2: false, F3: false, Z: true, gesamt: false}), 'F1 bis F3 ungültig, Zusatz gültig');
  pruefe(o.reproduktion.zahlen.every(x => x.gleich), 'die Summen sind gleich');
  pruefe(o.reproduktion.abweichend.length === 1 && o.reproduktion.abweichend[0].schluessel === z.schluessel, 'der Bericht nennt die abweichende Stellung');
  pruefe(/Ketten oder V verschieden/.test(Z.bericht(o)), 'und den Grund');
  pruefeGleich(o.zusatz[0].inAuswahl, 'nicht bestimmbar – Kettenreproduktion fehlgeschlagen', 'Auswahlspalte: weder Ja noch Nein, wenn der Kettenabgleich dieser Stellung scheitert');
  pruefe(o.zusatz[0].programme.gnugo.stand !== undefined && o.zusatz[0].programme.katago.delta === 361, 'Statusurteile und Punktedifferenzen der Zusatzeinheit bleiben gültig');
  pruefe(Z.bericht(o).includes('nicht bestimmbar – Kettenreproduktion fehlgeschlagen'), 'und der Bericht nennt es');
  const sonst = lauf([z], q, mechAus(z), {erwartet: {...ERW, typA: {ketten: 2, stellungen: 1, inV: 2}}});
  pruefe(sonst.zusatz[0].inAuswahl.startsWith('ja'), 'scheitert nur eine Summe, nicht die Ketten dieser Stellung: Antwort bleibt bestimmbar');
  const ende = lauf([z], {fuego: new Map([[z.schluessel + '||ende', quelle(z, 'ende', [])]]), katago: new Map([[z.schluessel + '||ende', quelle(z, 'ende', gnuIdx)]])}, m,
                    {zusatz: [{id: 'Z1', schluessel: z.schluessel, wo: 'ende', steine: KETTE_GTP, farbe: 1}]});
  pruefe(ende.zusatz[0].inAuswahl.startsWith('nein: Endstellung'), 'Endstellung: auch bei fehlgeschlagenem Abgleich eindeutig Nein');
  const falscheZahl = lauf([z], q, mechAus(z), {erwartet: {...ERW, typA: {ketten: 2, stellungen: 1, inV: 2}}});
  pruefe(!falscheZahl.teile.F1.gueltig, 'abweichende Summe: ebenfalls ungültig');
});

test('Nr. 3 (Referenzstand): nur F3 erhält kein Urteil, F1 und F2 bleiben auswertbar', () => {
  const z = zeile('alte PWA|t.jsonl.gz|1|2', {referenzFehler: 1}), q = mitZusatzQuellen(z), m = mechAus(z);
  const o = lauf([z], q, m);
  pruefeGleich(JSON.stringify(zust(o)), JSON.stringify({F1: true, F2: true, F3: false, Z: true, gesamt: false}), 'nur F3 ungültig');
  pruefe(/Referenzstand/.test(o.teile.F3.gruende.join()), 'Grund nennt den Referenzstand');
  pruefeGleich(o.vergleich.A.K3.ketten, 1, 'der Vergleich ist trotzdem ausgewertet (hier mit drei uneinigen Urteilen: K3)');
  pruefe(Z.bericht(o).includes('**KEIN URTEIL für:** F3'), 'der Bericht nennt genau F3');
});

test('Nr. 4 (Zusatzeinheit): nur die betroffene Zusatzeinheit erhält kein Urteil', () => {
  const z = zeile(), q = mitZusatzQuellen(z), m = mechAus(z);
  const zwei = [...ZU, {id: 'Z2', schluessel: z.schluessel, wo: 'anfang', steine: ['T1'], farbe: 1}];
  const o = lauf([z], q, m, {zusatz: zwei});
  pruefe(o.teile.F1.gueltig && o.teile.F2.gueltig && o.teile.F3.gueltig, 'Hauptteile gültig');
  pruefe(o.teile.zusatz.Z1.gueltig && !o.teile.zusatz.Z2.gueltig, 'nur Z2 ungültig');
  pruefe(/nicht \(in der erwarteten Farbe\) auf dem Brett/.test(o.teile.zusatz.Z2.gruende.join()), 'Grund: Stein nicht auf dem Brett');
  pruefeGleich(o.gueltig, false, 'der Lauf wird insgesamt rot');
  const ohneKata = lauf([z], {fuego: fuego(z)}, m);
  pruefe(!ohneKata.teile.zusatz.Z1.gueltig && /nicht lesbar/.test(ohneKata.teile.zusatz.Z1.gruende.join()), 'nicht lesbare Tot-Liste: Zusatzeinheit ungültig');
  pruefe(ohneKata.teile.F1.gueltig && ohneKata.teile.F3.gueltig, 'Hauptteile bleiben gültig');
});

/* ── 4. Maß ──────────────────────────────────────────────────────── */
test('Δ = Schwarzvorsprung mit App-Liste minus mit Vergleichsliste; Δ je Kette und Wechselwirkung', () => {
  const z = zeile(), o = lauf([z], {}, mechAus(z));
  const e = o.auswirkung.einheiten[0];
  pruefeGleich(e.standGnu, -7.5, 'Schwarzvorsprung mit der Liste von GNU Go (alles tot, nichts auf dem Brett)');
  pruefeGleich(e.standApp, 353.5, 'Schwarzvorsprung mit der Liste der App (Kette lebt, ganzes Brett Schwarz)');
  pruefeGleich(e.deltaGes, 361, 'Δ_ges positiv: mit der App-Liste steht Schwarz besser');
  pruefeGleich(o.ketten[0].deltaKette, 361, 'Δ_Kette gleiches Vorzeichen');
  pruefeGleich(e.wechselwirkung, 0, 'keine Wechselwirkung bei einer Kette');
  pruefeGleich(e.vorzeichenwechsel, true, 'Schwarzvorsprung < 0 gegen ≥ 0');
  pruefeGleich(e.referenz.gnuGleichReferenz, true, 'Rechenidentität: Stand mit GNU-Liste = Referenzstand');
});

test('Null Punkte werden ausgewiesen und gezählt, die Verteilung nennt Minimum, Median, Maximum', () => {
  const v = Z.verteilung([0, 3, -2, 0]);
  pruefeGleich(v.nullen, 2, 'zwei Nullen');
  pruefeGleich(v.positiv, 1, 'ein positiver Wert');
  pruefeGleich(v.negativ, 1, 'ein negativer Wert');
  pruefeGleich(v.min, -2, 'Minimum'); pruefeGleich(v.max, 3, 'Maximum'); pruefeGleich(v.median, 0, 'Median');
  pruefeGleich(v.summe, 1, 'Summe');
  pruefeGleich(Z.verteilung([]).n, 0, 'leere Liste ohne Fehler');
});

test('Der Bericht definiert das Vorzeichen, nennt Commit und SHA-256 der index.html und die Gültigkeit je Teil', () => {
  const z = zeile(), o = lauf([z], mitZusatzQuellen(z), mechAus(z)), b = Z.bericht(o);
  pruefe(b.includes('Schwarzvorsprung mit der Tot-Liste der App − Schwarzvorsprung mit der Vergleichs-Tot-Liste'), 'Vorzeichen definiert');
  pruefe(b.includes(COMMIT) && b.includes('h'.repeat(64)), 'Commit und SHA-256');
  pruefe(/F1 Auswahl \| gültig/.test(b) && /F3 Auswirkung \| gültig/.test(b) && /Zusatzeinheit Z1 \| gültig/.test(b), 'Gültigkeit je Teil');
  pruefe(b.includes('Alle Teile gültig.'), 'Schlusssatz');
  pruefe(b.includes('Null Punkte werden ausgewiesen'), 'Null wird ausgewiesen');
});

/* ── 5. Gruppen, Reproduktion, Zusatzeinheiten ──────────────────── */
test('Die Zuordnung zu den Gruppen steht je Richtung getrennt, Differenzen werden aufgeschlüsselt', () => {
  const z = zeile(), o = lauf([z], {}, mechAus(z));
  pruefeGleich(o.zuordnung.gruppenA, 1, 'eine Gruppe „GNU tot, Vorschau behält“');
  pruefeGleich(o.zuordnung.gruppenB, 0, 'keine Gruppe in Gegenrichtung');
  pruefeGleich(o.zuordnung.erklaertDeckungsgleich.A, 1, 'deckungsgleich mit der Kette');
  pruefeGleich(o.zuordnung.differenz.A, 0, 'Differenz Gruppen − Ketten');
  pruefeGleich(o.zuordnung.gleichGruppenzahl, true, 'Gruppenzahl wie erwartet (hier 1 und 0)');
  const falsch = lauf([z], {}, mechAus(z), {erwartet: {...ERW, gruppenA: 76, gruppenB: 8}});
  pruefeGleich(falsch.zuordnung.gleichGruppenzahl, false, 'andere Gruppenzahl wird gemeldet');
  pruefe(/nicht reproduziert/.test(Z.bericht(falsch)), 'der Bericht sagt es');
  pruefeGleich(falsch.teile.F1.gueltig, true, 'die Gruppenzahl macht den Lauf nicht ungültig');
});

test('Zusatzeinheiten stehen getrennt von den Hauptsummen, mit allen Tot-Listen und Δ gegen die App', () => {
  const z = zeile(), o = lauf([z], mitZusatzQuellen(z), mechAus(z)), zu = o.zusatz[0];
  pruefeGleich(o.auswahl.ketten, 1, 'die Hauptsumme enthält nur die Kette der Auswahl');
  pruefe(zu.inAuswahl.startsWith('ja'), 'die Kette gehört bereits zur Hauptauswahl: dort die Ergebniszeile');
  pruefe(zu.kette.gleichGegebeneSteine, 'die genannten Steine bilden die Kette');
  pruefeGleich(zu.programme.fuego.urteil, 'lebend', 'Fuego: leere Liste');
  pruefeGleich(zu.programme.katago.urteil, 'tot', 'KataGo: Kette tot');
  pruefeGleich(zu.programme.gnugo.stand, -7.5, 'Schwarzvorsprung mit der Liste von GNU Go');
  pruefeGleich(zu.programme.fuego.delta, 0, 'Δ App gegen Fuego: 0 (beide lassen die Kette stehen)');
  pruefeGleich(zu.programme.gnugo.delta, 361, 'Δ App gegen GNU Go');
  const ende = lauf([z], {fuego: new Map([[z.schluessel + '||ende', quelle(z, 'ende', [])]]), katago: new Map([[z.schluessel + '||ende', quelle(z, 'ende', gnuIdx)]])}, mechAus(z),
                    {zusatz: [{id: 'Z1', schluessel: z.schluessel, wo: 'ende', steine: KETTE_GTP, farbe: 1}]});
  pruefe(ende.zusatz[0].inAuswahl.startsWith('nein: Endstellung'), 'eine Endstellung ist nie in der Auswahl (nur Anfangsstellungen)');
});

test('Die Reproduktion legt jede Stellung gegen mech.json: fehlende und zusätzliche Stellungen werden genannt', () => {
  const z = zeile(), m = mechAus(z);
  const ohne = lauf([z], {}, {...m, out: []});
  pruefe(ohne.reproduktion.abweichend.some(a => /fehlt in mech.json/.test(a.grund)), 'Stellung fehlt in mech.json');
  const extra = lauf([z], {}, {...m, out: [...m.out, {schluessel: 'x|y|9|9', V: false, A: [], B: []}]});
  pruefe(extra.reproduktion.abweichend.some(a => a.schluessel === 'x|y|9|9'), 'Stellung fehlt in den Stufe-C-Zeilen');
  pruefe(!extra.teile.F1.gueltig, 'ungültig');
});

/* ── 6. Aufruf ───────────────────────────────────────────────────── */
test('Aufruf: Bei falscher Eingabe-Prüfsumme Exit 1, der Bericht entsteht trotzdem und nennt KEIN URTEIL', () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'todeserkennung-'));
  const z = zeile();
  fs.mkdirSync(path.join(t, 'daten', 'teile'), {recursive: true});
  fs.writeFileSync(path.join(t, 'daten', 'teile', 'teil-1.jsonl'), JSON.stringify(z) + '\n');
  for (const d of ['fuego/roh', 'katago/roh']) fs.mkdirSync(path.join(t, d), {recursive: true});
  for (const f of ['zip', 'punkte', 'fuego-tar', 'katago-tar']) fs.writeFileSync(path.join(t, f), 'unecht ' + f);
  fs.writeFileSync(path.join(t, 'mech.json'), JSON.stringify(mechAus(z)));
  const aus = path.join(t, 'aus');
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'auswertung', 'zaehlvorschau-todeserkennung', 'lauf.js'),
    '--html', path.join(__dirname, '..', 'index.html'), '--commit', COMMIT, '--zip', path.join(t, 'zip'), '--daten', path.join(t, 'daten'),
    '--fuego-tar', path.join(t, 'fuego-tar'), '--fuego', path.join(t, 'fuego'), '--katago-tar', path.join(t, 'katago-tar'), '--katago', path.join(t, 'katago'),
    '--punkte', path.join(t, 'punkte'), '--mech', path.join(t, 'mech.json'), '--aus', aus], {encoding: 'utf8'});
  pruefeGleich(r.status, 1, 'Exit 1');
  pruefe(fs.existsSync(path.join(aus, 'bericht.md')) && fs.existsSync(path.join(aus, 'ergebnis.json')), 'Bericht und ergebnis.json entstehen trotzdem');
  const b = fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8');
  pruefe(b.includes('KEIN URTEIL') && /SHA-256/.test(b), 'der Bericht nennt KEIN URTEIL und die SHA-256');
  pruefe(/NEIN/.test(b), 'mit Zeilen „gleich dem festgelegten: NEIN“');
});

test('Die festgelegten Eingabe-Prüfsummen stimmen mit den Dateien im Repository überein', () => {
  const w = path.join(__dirname, '..');
  const wo = {zip: 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip', punkte: 'docs/daten/zaehlung-punkte/lauf1/ergebnis.json',
              'fuego-tar': 'docs/daten/zaehlung-regelurteil/lauf1/rohdaten.tar.gz', 'katago-tar': 'docs/daten/zaehlung-katago/lauf7/rohdaten.tar.gz', mech: 'docs/daten/zaehlung-mechanismus/mech.json'};
  const opt = {}; for (const [k, p] of Object.entries(wo)) opt[k] = path.join(w, p);
  const r = Z.pruefeEingaben(opt);
  pruefeGleich(r.length, 5, 'fünf Eingaben');
  for (const e of r) pruefe(e.ok, `${e.name}: ${e.ist} ≠ ${e.soll}`);
});

laufeTests('Zählvorschau und Todeserkennung (Einstufung toter Steine und ihre Auswirkung)').then(ok => process.exit(ok ? 0 : 1));
