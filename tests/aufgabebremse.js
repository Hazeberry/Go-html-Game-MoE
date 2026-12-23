// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Aufgabebremse, Umsetzung (docs/aufgabebremse-vorabfestlegung.md §9 Schritt 1). Keine Auszählung über das Archiv.

   1. Regeln an Attrappen: Bremse, Abwarten, heute; Aufgabe des Gegners; Stelle S nach resignKomi 1.
   2. Maße: Aufwand nur über berechtigte Aufgaben, Budget ohne Rundung (genau 30 hält ein), 90. Perzentil, „mehr als 60“ (60 nein, 61 ja).
   3. Auswahl beider Verfahren unter demselben Budget, Gleichstand; Prüfung mit dem Wert der anderen Hälfte.
   4. Alle vier Urteile, ein Drittel genau, fehlendes M, Budget im Prüfergebnis, Zusatz beim Abwarten über dem Budget.
   5. Bericht: „explorativ“ an jedem p-Wert und am Urteil.
   6. Fünf echte Partien: Vorschau wie im Archiv; jede Gültigkeitsregel mit einer verfälschten Eingabe. Das Protokoll wird an den Q-Werten
      der Zugfolge nachgerechnet (Review zu #572), auch an drei Partien mit einem Pass in der Serie.
   7. Die Bremse wirklich eingebaut (Kopie von ec417085, kurze erzwungene Partien): endet genau dort, wo das Werkzeug es vorhersagt;
      ebenso resignStreak k gegen W(k) und die nachgerechnete Serie gegen die der Engine.

   Aufruf:  node tests/aufgabebremse.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, braucht} = require('./rahmen');
const B = require('../auswertung/aufgabebremse/lauf.js');
const wurzel = path.join(__dirname, '..');
const gleich = (ist, soll, was) => pruefeGleich(JSON.stringify(ist), JSON.stringify(soll), was);

/* ── Attrappen ── */
const e = (mc, farbe, serie, vorschau, mehr = {}) => ({mc, farbe, stelle: 'Q', serie, vorschau, roh: vorschau, ...mehr});
const S = (mc, farbe, roh) => ({mc, farbe, stelle: 'S', serie: 3, vorschau: roh, roh});
const partie = (seed, farbe, gewinner, eintraege, zuege = 400) => ({seed, farbe, gewinner, zuege, nurDurchKomi: false, eintraege});
const kurz = r => `${r.art}/${r.farbe}/${r.falsch}/${r.mehr}`;

test('Regeln: Bremse sperrt über −M und prüft beim nächsten Zug neu, Grenzwert gibt auf; Abwarten nach Serie; heute = W(5)', () => {
  const p = partie(1, 'W', 'S', [e(201, 'W', 5, -8), e(203, 'W', 6, -9.5), e(205, 'W', 7, -10), e(207, 'W', 8, -30)]);
  for (const [regel, soll] of [[B.HEUTE, 'Q/W/false/0'], [B.bremse(0), 'Q/W/false/0'], [B.bremse(5), 'Q/W/false/0'], [B.bremse(10), 'Q/W/false/4'], [B.bremse(15), 'Q/W/false/6'],
    [B.bremse(35), 'ausgespielt/null/false/199'], [B.warten(6), 'Q/W/false/2'], [B.warten(8), 'Q/W/false/6'], [B.warten(9), 'ausgespielt/null/false/199'], [B.warten(Infinity), 'ausgespielt/null/false/199']])
    pruefeGleich(kurz(B.ende(p, regel)), soll, regel.name);
  const r = partie(1, 'W', 'S', [e(201, 'W', 5, 3), e(203, 'W', 6, 0)]);
  pruefeGleich(kurz(B.ende(r, B.bremse(0))), 'Q/W/false/2', 'M = 0: vorn sperrt, Gleichstand nicht');
});
test('Regeln: gesperrte Aufgabe, dann gibt der Gegner zu Unrecht auf → falsches Ende', () => {
  const p = partie(1, 'W', 'S', [e(201, 'W', 5, -2), e(230, 'S', 5, -40), e(231, 'W', 6, -50)]);
  pruefeGleich(kurz(B.ende(p, B.HEUTE)), 'Q/W/false/0', 'heute richtig');
  pruefeGleich(kurz(B.ende(p, B.bremse(10))), 'Q/S/true/29', 'Bremse: der Gewinner gibt auf');
  pruefeGleich(B.masse(B.unter([p], B.bremse(10))).falschGegner, 1, 'als Fehler des Gegners gezählt');
  const f = partie(2, 'W', 'W', [e(201, 'W', 5, -2), e(230, 'S', 5, -40)]);
  pruefeGleich(kurz(B.ende(f, B.HEUTE)), 'Q/W/true/0', 'heute eine Fehlaufgabe');
  pruefeGleich(kurz(B.ende(f, B.bremse(10))), 'Q/S/false/29', 'danach gibt der Verlierer auf: richtig');
});
test('Stelle S: gilt für alle Regeln, aber nur bei Rückstand auch mit Komi (resignKomi 1)', () => {
  const p = (roh) => partie(1, 'W', 'S', [e(201, 'W', 5, -2), S(210, 'S', roh)]);
  for (const regel of [B.bremse(10), B.warten(7), B.warten(Infinity)]) {
    pruefeGleich(kurz(B.ende(p(-0.5), regel)), 'S/S/true/9', `${regel.name}: Rückstand`);
    pruefeGleich(kurz(B.ende(p(0), regel)), 'ausgespielt/null/false/199', `${regel.name}: Gleichstand passt`);
  }
  pruefeGleich(kurz(B.ende(p(-9), B.NIE)), 'ausgespielt/null/false/199', 'Kontrolle ohne jede Aufgabe');
});

test('Maße: Aufwand nur über berechtigte Aufgaben; genau 30 hält das Budget, knapp darüber nicht; 60 zählt nicht, 61 zählt', () => {
  const m = (...mehr) => B.masse(mehr.map((x, i) => ({partie: partie(i, 'W', 'S', []), e: {art: 'Q', farbe: 'W', falsch: false, mehr: x}}))
    .concat({partie: partie(99, 'W', 'W', []), e: {art: 'Q', farbe: 'W', falsch: true, mehr: 500}}));
  const a = m(0, 60, 30); gleich([a.mittel, a.imBudget, a.lang, a.berechtigte, a.falsch], [30, true, 0, 3, 1], 'genau 30, die Fehlaufgabe zählt nicht zum Aufwand');
  const b = m(0, 61, 30); gleich([b.imBudget, b.lang], [false, 1], '91 auf 3 Partien ist zu viel, 61 ist lang');
  pruefeGleich(m(...Array(530).fill(30), 31).imBudget, false, '30,002 ist über dem Budget');
});
test('90. Perzentil: kleinster Wert, den 90 % nicht überschreiten (531 → der 478.)', () => {
  const reihe = n => Array.from({length: n}, (_, i) => n - i);
  gleich([B.perzentil90(reihe(10)), B.perzentil90(reihe(11)), B.perzentil90(reihe(531)), B.perzentil90([7]), B.perzentil90([])], [9, 10, 478, 7, null], 'bekannte Reihen');
  gleich([B.quantil([4, 1, 3, 2], 0.5), B.quantil([1, 2, 3, 4, 5], 0.25)], [2.5, 2], 'Median und Quartil');
});
test('McNemar: exakt, bekannte Werte', () => {
  const nah = (a, b) => Math.abs(a - b) < 1e-9;
  pruefe(nah(B.mcnemar(0, 0), 1) && nah(B.mcnemar(3, 3), 1), 'Gleichstand 1');
  pruefe(nah(B.mcnemar(1, 9), 22 / 1024) && nah(B.mcnemar(9, 1), 22 / 1024), '1 : 9');
  pruefe(B.mcnemar(5, 15) < 0.05 && B.mcnemar(6, 14) > 0.05 && B.mcnemar(9, 21) < 0.05 && B.mcnemar(10, 20) > 0.05 && B.mcnemar(13, 27) < 0.05 && B.mcnemar(14, 26) > 0.05, 'Grenzen aus §7');
  pruefe(B.mcnemar(0, 622) >= 0 && B.mcnemar(300, 322) <= 1, 'große Zahlen endlich');
});

/* Gruppen gleichartiger Partien. fehl: Fehlaufgabe, die die Bremse ab M sperrt; ber: berechtigte Aufgabe mit Aufwand `mehr` ab M */
const bau = liste => { const aus = []; let nr = [0, 1]; for (const [n, haelfte, f] of liste) for (let i = 0; i < n; i++) { const h = haelfte === 'beide' ? i % 2 : haelfte; const s = nr[h]; nr[h] += 2; aus.push(f(s)); } return aus; };
/* Fehlaufgabe: vor der Vorschau −v gesperrt bis zum Ende; die Serie wächst weiter bis `serie` */
const fehl = (v, serie = 5) => s => partie(s, 'W', 'W', Array.from({length: serie - 4}, (_, i) => e(200 + 2 * i, 'W', 5 + i, -v)), 400);
/* berechtigt: erste Aufgabestellung −v, nach `mehr` Halbzügen −99; dazwischen läuft die Serie */
const ber = (v, mehr) => s => partie(s, 'W', 'S', Array.from({length: mehr / 2 + 1}, (_, i) => e(200 + 2 * i, 'W', 5 + i, 2 * i >= mehr ? -99 : -v)), 400);

test('Auswahl: wenigste falsche Enden im Budget, Gleichstand der kleinere Wert; beide Verfahren dieselbe Regel', () => {
  const p = bau([[10, 0, fehl(12)], [10, 0, fehl(22)], [10, 0, ber(3, 0)], [10, 0, ber(27, 80)]]);
  const w = B.auswahl(p, B.GRENZEN.map(B.bremse));
  gleich([w.regel.wert, w.masse.falsch, w.masse.imBudget], [25, 0, true], 'M = 25 sperrt beide Sorten; 15 und 20 nur eine, 30 kostet 40 im Mittel');
  pruefeGleich(B.masse(B.unter(p, B.bremse(30))).imBudget, false, 'M = 30 über dem Budget');
  pruefeGleich(B.auswahl(bau([[4, 0, fehl(12)], [4, 0, ber(40, 0)]]), B.GRENZEN.map(B.bremse)).regel.wert, 15, 'Gleichstand 15 bis 40: der kleinere');
  const q = bau([[4, 0, fehl(12, 8)], [4, 0, ber(40, 200)]]), W = [5, 6, 7, 8, 9, 10, 30, Infinity].map(B.warten);
  gleich([B.auswahl(q, W).regel.wert, B.auswahl(q, W).masse.mittel], [9, 8], 'Abwarten: erst W(9) übersteht die Serie bis 8, W(10) bringt nichts mehr');
  pruefeGleich(B.auswahl(bau([[4, 0, ber(3, 200)]]), [B.bremse(10)]), null, 'nichts im Budget → null');
  pruefeGleich(B.auswahl(bau([[4, 0, ber(3, 200)]]), W).regel.wert, 5, 'W(5) ist immer zulässig');
});
test('Prüfung: jede Hälfte mit dem Wert der anderen, zusammen alle Partien', () => {
  const p = bau([[10, 0, fehl(12)], [10, 1, fehl(22)], [4, 'beide', ber(99, 0)]]), k = B.kreuz(p, B.GRENZEN.map(B.bremse));
  gleich([k.wahl.gerade.regel.wert, k.wahl.ungerade.regel.wert], [15, 25], 'gewählt');
  gleich([k.haelften.gerade.falsch, k.haelften.ungerade.falsch, k.gesamt.falsch, k.gesamt.n], [0, 10, 10, 24], 'gerade mit 25 geprüft (0 falsch), ungerade mit 15 (alle 10 falsch)');
});

/* Vier Urteile. Die Fehlaufgaben mit langer Serie übersteht das Abwarten nur teuer. */
const LANGE = 40;
const berLang = s => partie(s, 'W', 'S', Array.from({length: 101}, (_, i) => e(200 + 2 * i, 'W', 5 + i, -99)), 402);
test('Urteil: Hinweis (Bremse trennt besser als Abwarten)', () => {
  const u = B.urteil(bau([[30, 'beide', fehl(12, LANGE)], [40, 'beide', berLang]]));
  gleich([u.urteil, u.kriterien, u.zusatz], ['Hinweis: Die Vorschau trennt besser als Abwarten', {kosten: true, wirkung: true, vorteil: true}, false], 'alle drei');
  gleich([u.heute.falsch, u.bremse.gesamt.falsch, u.warten.gesamt.falsch], [30, 0, 30], 'falsche Enden');
});
test('Urteil: kein Vorteil, wenn Abwarten dasselbe leistet', () => {
  const u = B.urteil(bau([[30, 'beide', fehl(12, 6)], [40, 'beide', berLang]]));
  gleich([u.urteil, u.kriterien, u.warten.gesamt.falsch], ['Kein Vorteil gegenüber Abwarten', {kosten: true, wirkung: true, vorteil: false}, 0], 'Vorteil fehlt');
});
test('Urteil: Wirkung braucht p < 0,05 und genau ein Drittel weniger (60 von 90 reicht, 61 von 91 nicht)', () => {
  const lage = (sperrbar, rest) => B.urteil(bau([[sperrbar, 'beide', fehl(12, LANGE)], [rest, 'beide', fehl(99, LANGE)], [200, 'beide', berLang]]));
  const a = lage(30, 60), b = lage(30, 61), c = lage(31, 60), d = lage(4, 2);
  gleich([a.kriterien.wirkung, a.heute.falsch, a.bremse.gesamt.falsch], [true, 90, 60], '60 von 90');
  gleich([b.kriterien.wirkung, b.urteil, b.heute.falsch, b.bremse.gesamt.falsch], [false, 'Keine ausreichende Wirkung', 91, 61], '61 von 91');
  gleich([c.kriterien.wirkung, c.heute.falsch, c.bremse.gesamt.falsch], [true, 91, 60], '60 von 91');
  gleich([d.kriterien.wirkung, d.urteil, d.kriterien.vorteil], [false, 'Keine ausreichende Wirkung', false], 'zwei Drittel weniger, aber p ≥ 0,05; Vorteil trotzdem berichtet');
});
test('Urteil: Budget im Prüfergebnis: genau 30 hält ein, knapp darüber ist „Zu teuer“, obwohl beide Auswahlen im Budget liegen', () => {
  /* gerade wählt 25 (kostet dort nichts), ungerade wählt 15; mit 25 kosten die ungeraden, mit 15 die geraden nichts */
  const lage = teuer => B.urteil(bau([[30, 0, fehl(22, LANGE)], [30, 1, fehl(12, LANGE)], [10, 0, berLang], [10 - teuer.length, 1, berLang], ...teuer.map(m => [1, 1, ber(17, m)])]));
  const genau = lage([120, 120, 120, 120, 120]), drueber = lage([120, 120, 120, 120, 122]);   /* je 20 berechtigte: 600 und 602 Halbzüge */
  gleich([genau.bremse.wahl.gerade.regel.wert, genau.bremse.wahl.ungerade.regel.wert, genau.bremse.gesamt.mittel, genau.kriterien.kosten], [25, 15, 30, true], 'genau 30');
  gleich([drueber.bremse.wahl.gerade.masse.imBudget, drueber.bremse.wahl.ungerade.masse.imBudget, drueber.kriterien.kosten, drueber.urteil], [true, true, false, 'Zu teuer'], '30,1');
  pruefe(drueber.tests && drueber.kriterien.wirkung !== null && drueber.kriterien.vorteil !== null, 'Wirkung und Vorteil werden trotzdem berichtet');
});
const ohneM = () => bau([[10, 'beide', fehl(12)], [6, 0, ber(99, 0)], [6, 1, s => partie(s, 'W', 'S', [e(200, 'W', 5, 9)], 400)]]);
test('Urteil: kein zulässiges M in einer Hälfte → „Zu teuer“, Wirkung und Vorteil nicht bestimmbar, kein p-Wert', () => {
  const u = B.urteil(ohneM());
  gleich([u.urteil, u.kriterien, u.tests, u.bremse.gesamt, u.zusatz], ['Zu teuer', {kosten: false, wirkung: null, vorteil: null}, null, null, false], 'Urteil');
  pruefe(/ungerade$/.test(u.grund) && u.warten.gesamt.n === 22, `Grund nennt die Hälfte, Abwarten bleibt berichtet: ${u.grund}`);
});
test('Urteil: Abwarten im Prüfergebnis über 30 → Zusatz, Urteil sonst unverändert; bei genau 30 kein Zusatz', () => {
  /* gerade wählt W(41), weil die Serien der Fehlaufgaben bis 40 laufen; ungerade wählt W(6). Eine lange berechtigte Partie der ungeraden kostet
     mit W(6) 2 und mit W(41) 72 Halbzüge, jede andere 2: bei 8 langen sind es 600 auf 20 Partien, also genau 30. */
  const kurzeP = s => partie(s, 'W', 'S', [e(200, 'W', 5, -99)], 202), lage = lang =>
    B.urteil(bau([[30, 0, fehl(12, LANGE)], [10, 1, fehl(12, 5)], [10, 0, kurzeP], [lang, 1, berLang], [10 - lang, 1, kurzeP]]));
  const genau = lage(8), drueber = lage(9);
  gleich([genau.warten.wahl.gerade.regel.wert, genau.warten.wahl.ungerade.regel.wert, genau.warten.gesamt.mittel, genau.zusatz], [41, 6, 30, false], 'genau 30: kein Zusatz');
  gleich([drueber.warten.wahl.gerade.masse.imBudget, drueber.warten.wahl.ungerade.masse.imBudget, drueber.warten.gesamt.imBudget, drueber.zusatz], [true, true, false, true], `Abwarten ${drueber.warten.gesamt.mittel} über dem Budget`);
  gleich([drueber.kriterien.kosten, genau.kriterien.kosten], [true, true], 'die Bremse selbst ist im Budget');
  const a = {gueltig: true, commit: 'x', stand: 'y', partien: 1, sharedGleich: true, u: drueber, beschreibend: B.beschreibe(alle(drueber), kgZu(alle(drueber)))};
  const t = B.bericht(a), n = t.split(B.ZUSATZ).length - 1;
  pruefe(t.includes(`**${drueber.urteil} (${B.ZUSATZ}).**`) && n === 2, `Zusatz am Urteil und am Kriterium Vorteil (${n}-mal)`);
});
const alle = u => u.warten.paare.map(x => x.partie);
const kgZu = p => new Map(p.map(x => [x.seed, {kg: {vorn: x.farbe === x.gewinner}}]));

test('Bericht: „explorativ“ am Urteil und an jedem p-Wert, nie „nachgewiesen“; fehlendes M; lange Partien und 90. Perzentil', () => {
  for (const [name, p, urteil, tests] of [['Hinweis', bau([[30, 'beide', fehl(12, LANGE)], [40, 'beide', berLang]]), 'Hinweis: Die Vorschau trennt besser als Abwarten', 2], ['ohne M', ohneM(), 'Zu teuer', 0]]) {
    const u = B.urteil(p), t = B.bericht({gueltig: true, commit: 'x', stand: 'y', partien: p.length, sharedGleich: true, u, beschreibend: B.beschreibe(p, kgZu(p))});
    const pWerte = t.match(/p = [^ ]+ ?[^ ;|]*/g) || [];
    pruefeGleich(pWerte.length, tests, `${name}: Zahl der p-Werte`);
    pruefe(pWerte.every(x => x.endsWith('(explorativ)')), `${name}: ${pWerte.join(' | ')}`);
    pruefe(t.includes('## Urteil (explorativ)') && t.includes(`**${urteil}.**`) && !/nachgewiesen/i.test(t), `${name}: Urteil`);
    pruefe(/\| 90\. Perzentil \| mehr als 60 Halbzüge \|/.test(t) && !/undefined|NaN|\[object/.test(t), `${name}: Spalten, nichts Undefiniertes`);
    if (!tests) pruefe((t.match(/\| nicht bestimmbar \|/g) || []).length >= 3 && t.includes('kein zulässiges M'), 'nicht bestimmbar');
    pruefe(JSON.stringify(B.schlank({u, daten: p})).includes('"explorativ":true'), `${name}: ergebnis.json`);
  }
});

/* ── Echte Partien: fünf aus dem Archiv, Engine von ec417085 ── */
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabebremse-test-'));
let E, ein, datei;
function echt() {
  if (E === undefined) {
    datei = B.engineDatei(path.join(ordner, 'index.html'));
    E = datei ? ladeKI({htmlPfad: datei.pfad, mitNetz: false}) : null;
  }
  if (!braucht('GIT_ENGINE', E !== null, 'ec417085 fehlt im Git-Objektspeicher')) return null;
  if (!ein) ein = B.liesEingaben();
  return E;
}
const SKIP = {skip: 'Commit ec417085 nicht verfügbar (flacher Klon)'};
/* drei Fehlaufgaben und je Hälfte die erste berechtigte Aufgabe */
const SEEDS = [29600000, 29600017, 29600587], C = 'a'.repeat(40);
let auswahl5 = null;
const seeds5 = () => auswahl5 || (auswahl5 = [...SEEDS, ...[0, 1].map(h => ein.ergebnis.ergebnisse.find(z => !z.gewinntMit && z.seed % 2 === h).seed)]);
/* kleines Archiv aus fünf Partien; aendern verfälscht die Kopie */
function klein(aendern = () => {}) {
  const k = x => JSON.parse(JSON.stringify(x));
  const x = {gruende: [...ein.gruende], sha: ein.sha, laeufe: Object.fromEntries(seeds5().map(s => [s, k(ein.laeufe[s])])),
    ergebnis: {gueltig: true, ergebnisse: ein.ergebnis.ergebnisse.filter(z => seeds5().includes(z.seed)).map(k)}, ursache: {ergebnisse: ein.ursache.ergebnisse.filter(z => seeds5().includes(z.seed)).map(k)}};
  const opt = {commit: C, indexSha: datei.sha, sharedGleich: true, soll: {faelle: 5, falsch: 3}};
  aendern(x, opt);
  return B.auswerten(E, x, opt);
}
test('Echte Eingaben: Prüfsummen stimmen, 622 Partien mit 91 Fehlaufgaben, alle Rohdaten lesbar', () => {
  if (!echt()) return SKIP;
  gleich(ein.gruende, [], 'keine Gründe');
  gleich([ein.ergebnis.ergebnisse.length, Object.values(ein.laeufe).filter(l => l.roh && l.prot).length], [622, 622], 'vollständig');
  pruefeGleich(datei.sha, B.SHA_INDEX, 'index.html von ec417085');
});
test('Echte Partien: gültig, erste Vorschau wie im Archiv, W(5) gleich der archivierten Aufgabe', () => {
  if (!echt()) return SKIP;
  const a = klein(); gleich(a.gruende, [], 'keine Gründe'); pruefeGleich(a.daten.length, 5, 'fünf Partien');
  const p = a.daten.find(x => x.seed === 29600000);
  gleich([p.farbe, p.gewinner, p.zuege, p.eintraege[0].mc, p.eintraege[0].vorschau, p.eintraege[0].roh], ['W', 'W', 392, 255, -36.5, 124 - 151 + 7.5], 'Seed 29600000: Vorschau und Rohfläche mit Komi aus dem Archiv');
  gleich(p.eintraege.map(x => x.mc), ein.laeufe[29600000].prot.map(x => x.mc), 'jeder Protokolleintrag');
  pruefeGleich(kurz(B.ende(p, B.HEUTE)), 'Q/W/true/0', 'heute eine Fehlaufgabe');
  pruefe(B.bericht(a).includes('## Urteil (explorativ)'), 'Bericht entsteht');
});
test('Serienprüfung: Q bis −0,95 ab Zug 60 verlängert, Pass lässt stehen, besseres Q setzt zurück; gerundetes −0,95 bleibt offen', () => {
  const lauf = (zuege, regel = B.ENGINE) => { const s = B.serienPruefer(regel); for (const [zug, q, serie, exakt] of zuege) { const g = s(zug, q, serie ? {q: exakt === undefined ? q : exakt, serie} : null); if (g) return `${zug}: ${g}`; } return null; };
  const vier = [[60, -0.96], [62, -0.99], [64, -0.97], [66, -0.96]];
  pruefeGleich(lauf([...vier, [68, -0.98, 5], [70, -0.97, 6], [72, 0.1], [74, -0.99]]), null, 'fünf in Folge, dann zurückgesetzt');
  pruefe(/68: fällige Aufgabe fehlt/.test(lauf([...vier, [68, -0.98]])), 'fünfte ohne Eintrag');
  pruefe(/68: Serie 6, nach der Zugfolge 5/.test(lauf([...vier, [68, -0.98, 6]])), 'falsche Serie');
  pruefe(/66: Serie 5, nach der Zugfolge 4/.test(lauf([...vier.slice(0, 3), [66, -0.98, 5]])), 'zu früh');
  pruefe(/72: Serie 7, nach der Zugfolge 1/.test(lauf([...vier, [68, -0.98, 5], [70, 0.2], [72, -0.98, 7]])), 'Unterbrechung übersehen');
  pruefeGleich(lauf([[52, -0.99], [54, -0.99], [56, -0.99], [58, -0.99], [60, -0.99], [62, -0.99], [64, -0.99], [66, -0.99], [68, -0.99, 5]]), null, 'vor Zug 60 zählt nichts');
  pruefe(/58: Q -0\.99 passt nicht/.test(lauf([[58, -0.99, 5]])), 'keine Aufgabe vor Zug 60');
  /* −0,95 gerundet: exakt −0,952 erreicht die Schwelle, −0,948 nicht; beides ist möglich, bis ein Eintrag es klärt */
  const offen = [[60, -0.96], [62, -0.95], [64, -0.97], [66, -0.96]];
  pruefeGleich(lauf([...offen, [68, -0.98, 5]]), null, 'offen, mitgezählt');
  pruefeGleich(lauf([...offen, [68, -0.98], [70, -0.98], [72, -0.98, 5]]), null, 'offen, zurückgesetzt');
  pruefe(/70: Serie 5, nach der Zugfolge/.test(lauf([...offen, [68, -0.98], [70, -0.98, 5]])), 'keine der beiden Möglichkeiten');
  pruefe(/68: Q -0\.948 passt nicht/.test(lauf([...vier, [68, -0.95, 5, -0.948]])) && lauf([...vier, [68, -0.95, 5, -0.952]]) === null, 'exaktes Q im Eintrag entscheidet');
});
test('Echte Partien mit einem Pass in der Aufgabeserie: Protokoll gleich der nachgerechneten Serie', () => {
  if (!echt()) return SKIP;
  for (const s of [29600015, 29600043, 29600047]) {
    const z = ein.ergebnis.ergebnisse.find(x => x.seed === s);
    pruefeGleich(z.passInSerie, true, `Seed ${s}: Pass in der Serie`);
    gleich(B.pruefePartie(E, z, ein.laeufe[s]).gruende, [], `Seed ${s}`);
  }
});
test('Stelle S: fällige Aufgaben müssen im Protokoll stehen (Attrappe: jeder Pass gilt als „alle Züge todgeboren“)', () => {
  if (!echt()) return SKIP;
  const s = SEEDS[0], z = ein.ergebnis.ergebnisse.find(x => x.seed === s), l = JSON.parse(JSON.stringify(ein.laeufe[s]));
  const tot = new Uint8Array(361).fill(1), attrappe = {...E, bensonClassify: () => 1, _bnBornDead: {1: tot, 2: tot}};
  const offen = () => B.pruefePartie(attrappe, z, l).gruende.filter(g => /Stelle S/.test(g)), erste = offen();
  pruefe(erste.length > 0 && erste.every(g => /fällige Aufgabe an Stelle S \(Serie \d+\) fehlt/.test(g)), `${erste.length} fehlende gemeldet`);
  for (const g of erste) { const [, mc, serie] = /Zug (\d+), .*Serie (\d+)/.exec(g); l.prot.push({stelle: 'S', mc: +mc, farbe: 1 + mc % 2, serie: +serie}); }
  l.prot.sort((a, b) => a.mc - b.mc);
  gleich(offen(), [], 'mit den Einträgen vollständig');
  l.prot.find(x => x.stelle === 'S').serie++;
  pruefeGleich(offen().length, 1, 'falsche Serie an Stelle S');
});
test('Stelle S ohne legalen Zug: die Engine passt sofort, keine fällige Aufgabe, die Serie bleibt stehen', () => {
  if (!echt()) return SKIP;
  const s = SEEDS[0], z = ein.ergebnis.ergebnisse.find(x => x.seed === s), tot = new Uint8Array(361).fill(1);
  /* wie oben gilt jeder Pass als „alle Züge todgeboren“; bei Zug `leer` gibt es zusätzlich keinen legalen Zug */
  const faellig = (leer, prot = ein.laeufe[s].prot) => {
    let k = -1;
    const attrappe = {...E, bensonClassify: () => 1, _bnBornDead: {1: tot, 2: tot}, getLegalMoves: (...a) => ++k === leer ? [] : E.getLegalMoves(...a)};
    return B.pruefePartie(attrappe, z, {...ein.laeufe[s], prot}).gruende.filter(g => /Stelle S/.test(g));
  };
  const lies = l => l.map(g => { const m = /Zug (\d+), (.): .*Serie (\d+)/.exec(g); return {mc: +m[1], farbe: m[2], serie: +m[3]}; });
  const vorher = lies(faellig(-1)), x = vorher.find((v, i) => v.serie > B.ENGINE.resignAllDeadStreak && vorher.slice(i + 1).some(w => w.farbe === v.farbe && w.serie === v.serie + 1));
  /* Die Serie muss auch ohne diesen Zug schon lang genug sein, sonst wäre dort ohnehin nichts fällig und der Test fände den Fehler nicht */
  pruefe(!!x, 'eine fällige Aufgabe mit Serie über 3, auf die in derselben Serie noch eine folgt');
  /* ohne x; danach zählt dieselbe Serie eins weniger, bis sie abbricht */
  const soll = []; let inSerie = true, letzte = x.serie;
  for (const v of vorher) {
    if (v.mc === x.mc) continue;
    if (v.mc < x.mc || v.farbe !== x.farbe || !inSerie) { soll.push(v); continue; }
    if (v.serie !== letzte + 1) { inSerie = false; soll.push(v); continue; }
    letzte = v.serie; soll.push({...v, serie: v.serie - 1});
  }
  gleich(lies(faellig(x.mc)), soll, `Zug ${x.mc} ohne legalen Zug`);
  const prot = [...ein.laeufe[s].prot, {stelle: 'S', mc: x.mc, farbe: 1 + x.mc % 2, serie: x.serie}].sort((a, b) => a.mc - b.mc);
  pruefe(faellig(x.mc, prot).some(g => g.includes(`Zug ${x.mc}, `) && /war nicht fällig/.test(g)), 'ein Eintrag an diesem Zug wäre falsch');
});
test('Gültigkeit: jede Regel aus §8 mit einer verfälschten Eingabe', () => {
  if (!echt()) return SKIP;
  const s = SEEDS[0], lauf = x => x.laeufe[s], erg = x => x.ergebnis.ergebnisse[0];
  /* allein: Nur diese Prüfung kann den Fall finden, Endbrett und Zugzahl passen */
  for (const [name, muster, aendern, allein] of [
    ['Commit', /Regel 1: Commit/, (x, o) => { o.commit = 'abc'; }],
    ['index.html', /Regel 1: index\.html/, (x, o) => { o.indexSha = '0'; }],
    ['Zahl der Partien', /Regel 1: 5 Partien/, (x, o) => { o.soll = {faelle: 622, falsch: 91}; }],
    ['ergebnis.json ungültig', /Regel 1: ergebnis\.json/, x => { x.ergebnis.gueltig = false; }],
    ['Partie fehlt', /Regel 1: Seed 29600000: Rohdaten/, x => { delete x.laeufe[s]; }],
    ['KataGo-Eintrag fehlt', /Regel 1: Seed 29600000: Eintrag der Ursachen/, x => { x.ursache.ergebnisse.shift(); }],
    ['Endbrett-Hash', /Regel 2: .*Endbrett-Hash/, x => { lauf(x).roh.final_board_hash = '0'.repeat(64); }],
    ['nicht legaler Zug', /Regel 2: .*nicht legal/, x => { lauf(x).roh.ereignisse[1].idx = lauf(x).roh.ereignisse[0].idx; }],
    ['ohne zwei Pässe', /Regel 2: .*zwei Pässen/, x => { lauf(x).roh.ereignisse.pop(); }],
    ['anderes Q', /Regel 3: .*ursprüngliche Aufgabe/, x => { lauf(x).prot[0].q += 1e-9; }],
    ['erste Serie nicht 5', /Regel 3: .*ursprüngliche Aufgabe/, x => { lauf(x).prot[0].serie = 6; }],
    ['falsche Farbe', /Regel 3: .*nicht am Zug/, x => { lauf(x).prot[1].farbe = 1; }],
    ['Reihenfolge', /Regel 3: .*Eintrag 3 .*Reihenfolge/, x => { const p = lauf(x).prot; [p[1], p[2]] = [p[2], p[1]]; }],
    /* Review zu #572: in sich stimmige, aber falsche Protokolle; nachgerechnet wird an den Q-Werten der Zugfolge */
    ['alle Serien auf 5', /Regel 3: .*Zug 257, W: Serie 5, nach der Zugfolge 6/, x => { for (const p of lauf(x).prot) p.serie = 5; }],
    ['Protokoll nach dem ersten Eintrag abgeschnitten', /Regel 3: .*Zug 257, W: fällige Aufgabe fehlt im Protokoll/, x => { lauf(x).prot.length = 1; }],
    ['Eintrag fehlt in der Serie', /Regel 3: .*Zug 257, W: fällige Aufgabe fehlt im Protokoll/, x => { lauf(x).prot.splice(1, 1); }],
    ['letzter Eintrag fehlt', /Regel 3: .*fällige Aufgabe fehlt im Protokoll/, x => { lauf(x).prot.pop(); }],
    ['späterer Eintrag mit Q +0,9', /Regel 3: .*Q 0\.9 passt nicht/, x => { lauf(x).prot[1].q = 0.9; }],
    ['Q +0,9 in Protokoll und Zugfolge', /Regel 3: .*Q 0\.9 passt nicht/, x => { lauf(x).prot[1].q = 0.9; lauf(x).roh.ereignisse[257].q = 0.9; }],
    ['anderes Q in der Zugfolge', /Regel 3: .*passt nicht zur Zugfolge \(Q -0\.5\)/, x => { lauf(x).roh.ereignisse[257].q = -0.5; }],
    ['erfundene Aufgabe des Gegners', /Regel 3: .*Zug 256, S: Q -0\.99 passt nicht/, x => { lauf(x).prot.splice(1, 0, {stelle: 'Q', mc: 256, farbe: 1, q: -0.99, serie: 5}); }],
    ['erfundene Aufgabe an Stelle S', /Regel 3: .*Stelle S war nicht fällig/, x => { const f = lauf(x).roh.ereignisse, mc = f.findIndex((z, i) => i > 255 && z.idx === -1 && !lauf(x).prot.some(p => p.mc === i));
      lauf(x).prot.push({stelle: 'S', mc, farbe: 1 + mc % 2, serie: 3}); lauf(x).prot.sort((a, b) => a.mc - b.mc); }],
    ['Pass mit idx −2', /Regel 2: .*ungültiger Punkt -2/, x => { const f = lauf(x).roh.ereignisse; f[f.findIndex(z => z.idx === -1)].idx = -2; }, true],
    ['idx keine ganze Zahl', /Regel 2: .*ungültiger Punkt 1\.5/, x => { lauf(x).roh.ereignisse[3].idx = 1.5; }],
    ['idx neben dem Brett', /Regel 2: .*ungültiger Punkt 361/, x => { lauf(x).roh.ereignisse[3].idx = 361; }],
    ['zwei Pässe, dann geht es weiter', /Regel 2: .*Zug 393: Partie geht nach zwei Pässen weiter/, x => { const r = lauf(x).roh; for (const z of r.ereignisse.slice(-2)) r.ereignisse.push({...z, zug: z.zug + 2});
      r.zuege += 2; erg(x).zuege += 2; }, true],
    ['Stein ohne Q', /Regel 2: .*Zug 21: Stein ohne Q/, x => { lauf(x).roh.ereignisse[20].q = null; }],
    ['Zugnummer', /Regel 2: .*Zugnummer passt nicht/, x => { lauf(x).roh.ereignisse[20].zug = 22; }],
    ['Stelle passt nicht', /Regel 3: .*Stelle S passt nicht/, x => { lauf(x).prot[1].stelle = 'S'; }],
    ['Vorschau', /Regel 4: .*Vorschau -36\.5 statt -35\.5/, x => { erg(x).vorschau.mit = -35.5; }]
  ]) {
    const a = klein(aendern);
    pruefe(!a.gueltig && a.gruende.some(g => muster.test(g)), `${name}: ${a.gruende.slice(0, 2).join(' | ')}`);
    if (allein) pruefeGleich(a.gruende.length, 1, `${name}: einziger Grund (${a.gruende.join(' | ')})`);
    pruefe(B.bericht(a).includes('## KEIN URTEIL') && a.u === null, `${name}: kein Urteil`);
  }
  /* Regel 5 an fertigen Partien, Regel 6 mit einer Vorschau ohne endlichen Wert */
  const gut = klein().daten;
  gleich(B.kontrollen(gut, SEEDS), [], 'Regel 5 besteht');
  pruefe(B.kontrollen(gut, SEEDS.slice(1)).some(g => /Regel 5: W\(5\)/.test(g)), 'Regel 5: andere Fehlaufgaben als im Archiv');
  pruefe(B.kontrollen(gut.map(p => ({...p, eintraege: p.eintraege.map((x, i) => i ? x : {...x, serie: 4})})), SEEDS).some(g => /Aufwand/.test(g)), 'Regel 5: Aufwand über 0');
  const kaputt = {...E, zaehlVorschau: () => ({mitSchaetzung: {stand: NaN}})};
  pruefe(B.pruefePartie(kaputt, ein.ergebnis.ergebnisse.find(z => z.seed === s), ein.laeufe[s]).gruende.some(g => /Regel 6/.test(g)), 'Regel 6');
  /* Eingabedateien: fehlend und verändert */
  const falsch = path.join(ordner, 'falsch.json'); fs.writeFileSync(falsch, '{}');
  const g = B.liesEingaben({rohdaten: path.join(ordner, 'fehlt.tar.gz'), ergebnis: falsch, ursache: falsch}).gruende;
  pruefe(g.some(x => /rohdaten fehlt/.test(x)) && g.some(x => /ergebnis: SHA-256/.test(x)) && g.some(x => /ursache: SHA-256/.test(x)), `Regel 1, Dateien: ${g.length} Gründe`);
});

/* ── Die Bremse wirklich eingebaut (§3: „exakt nachstellen“) ── */
const {spawn} = require('child_process');
function harness(alt, html, ki, seed, name, haken) {
  const roh = path.join(ordner, name + '.jsonl'), prot = path.join(ordner, name + '-prot.json');
  return new Promise((ok, fehler) => {
    let err = '';
    const k = spawn(process.execPath, ['--require', path.join(wurzel, 'auswertung/aufgabe-q/vorlade.js'), path.join(alt, 'ab-harness.js'), '--html', html, '--games', '1', '--seed', String(seed),
      '--budget', '250', '--maxmoves', '70', '--A', ki, '--B', ki, '--json', path.join(ordner, name + '.json'), '--roh', roh],
    {env: {...process.env, AUFGABE_HAKEN: haken ? '1' : '0', AUFGABE_PROTOKOLL: prot}, stdio: ['ignore', 'ignore', 'pipe'], timeout: 300000});
    k.stderr.on('data', d => { err += d; });
    k.on('error', fehler);
    k.on('close', status => { if (status !== 0) fehler(new Error(`Harness ${name}: ${err.slice(0, 300)}`)); else ok({roh: JSON.parse(fs.readFileSync(roh, 'utf8').trim()), prot: JSON.parse(fs.readFileSync(prot, 'utf8'))}); });
  });
}
/* höchstens vier Partien zugleich, jede in ihrem eigenen Prozess */
async function zuViert(aufgaben) { const aus = Array(aufgaben.length); let n = 0; await Promise.all(Array.from({length: 4}, async () => { while (n < aufgaben.length) { const i = n++; aus[i] = await aufgaben[i](); } })); return aus; }

test('Eingebaute Bremse und resignStreak k enden genau dort, wo das Werkzeug es aus dem Protokoll vorhersagt', async () => {
  if (!echt()) return SKIP;
  const alt = path.join(ordner, 'alt'), v = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/aufgabe-q/lauf.js'), 'vorbereiten', '--aus', alt], {encoding: 'utf8'});
  pruefeGleich(v.status, 0, 'Kopie von ec417085 mit Haken');
  const haken = path.join(alt, 'index-haken.html'), html = fs.readFileSync(haken, 'utf8');
  const anker = '            if (!globalThis.__aufgabeUnterdruecken) return __aufgabe;\n';
  pruefeGleich(html.split(anker).length - 1, 1, 'Anker der Stelle Q genau einmal');
  const ki = k => `mctsFixedSims=6,resignMinMoves=6,resignStreak=${k},resignQ=-1`;   /* jeder MCTS-Zug gilt als hoffnungslos */
  /* Nachrechnung der Serie gegen die echte Engine: Schwelle 0,15 und Serie 3, damit es in kurzen Partien Abbrüche gibt */
  const NACH = {resignQ: -0.15, resignMinMoves: 6, resignStreak: 3, resignAllDeadStreak: 3}, nachSpec = 'mctsFixedSims=6,resignMinMoves=6,resignStreak=3,resignQ=-0.15';
  const SEED = [7, 13], M = [5, 8, 10, 15], bremsHtml = m => path.join(alt, `bremse-${m}.html`);
  for (const m of M) fs.writeFileSync(bremsHtml(m), html.replace(anker, () => `            if ((aiColor === 1 ? 1 : -1) * zaehlVorschau(board, 7.5, {modus: 'flaeche', gefangen: captures}).mitSchaetzung.stand <= -${m}) return __aufgabe;\n`));
  const spiele = {}, liste = SEED.flatMap(s => [['voll', haken, ki(1), true, null], ...M.map(m => [`B(${m})`, bremsHtml(m), ki(1), false, B.bremse(m)]), ['resignStreak 9', path.join(alt, 'index-original.html'), ki(9), false, B.warten(9)]]
    .map(([name, datei, spec, h, regel], i) => ({s, name, regel, lauf: async () => { spiele[`${s} ${name}`] = await harness(alt, datei, spec, s, `spiel-${s}-${i}`, h); }})));
  const nach = {};
  await zuViert([...liste.map(x => x.lauf), ...SEED.map(s => async () => { nach[s] = await harness(alt, haken, nachSpec, s, `nach-${s}`, true); })]);
  const text = l => l.map(x => x.farbe + x.idx).join(',');
  let verzoegert = 0;
  for (const s of SEED) {
    const voll = spiele[`${s} voll`], ereignisse = voll.roh.ereignisse;
    const {eintraege} = B.pruefePartie(E, {seed: s, farbe: 'S', gnu: {mit: 1}, gewinntMit: true, zuege: voll.roh.zuege}, voll);
    pruefeGleich(eintraege.length, voll.prot.length, `Seed ${s}: alle Einträge`);
    const p = {seed: s, farbe: eintraege[0].farbe, gewinner: 'S', zuege: voll.roh.zuege, eintraege};
    for (const x of liste.filter(y => y.s === s && y.regel)) {
      const spiel = spiele[`${s} ${x.name}`], soll = B.ende(p, x.regel), n = soll.mehr + eintraege[0].mc, wo = `Seed ${s}, ${x.name}`;
      if (soll.mehr > 0 && soll.art === 'Q') verzoegert++;
      pruefeGleich(spiel.roh.aufgabe || null, soll.farbe, `${wo}: wer aufgibt`);
      /* Das Harness schreibt die Aufgabe selbst als letztes Ereignis (idx −1), zählt sie aber nicht als Zug */
      pruefeGleich(spiel.roh.zuege, n, `${wo}: Zahl der Züge`);
      pruefe(text(spiel.roh.ereignisse.slice(0, n)) === text(ereignisse.slice(0, n)), `${wo}: gleiche Züge bis dahin`);
    }
  }
  let neustarts = 0;
  for (const s of SEED) {
    const l = nach[s], pruef = x => B.pruefePartie(E, {seed: s, farbe: 'S', gnu: {mit: 1}, gewinntMit: true, zuege: 70}, x, NACH).gruende.filter(g => /Regel 3/.test(g) && !/erster Eintrag/.test(g));
    gleich(pruef(l), [], `Seed ${s}: Serie der Engine gleich der nachgerechneten`);
    neustarts += l.prot.filter((x, i) => x.serie === 3 && l.prot.slice(0, i).some(y => y.farbe === x.farbe)).length;
    pruefe(pruef({...l, prot: l.prot.map(x => ({...x, serie: 3}))}).length > 0, `Seed ${s}: gleichgesetzte Serien fallen auf`);
  }
  pruefe(neustarts >= 1, 'mindestens eine Serie beginnt nach einem Abbruch neu');
  pruefe(verzoegert >= 4, `nur ${verzoegert} Fälle mit verzögerter Aufgabe, der Test prüfte wenig`);
});

laufeTests('Aufgabebremse (Werkzeug)').then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
