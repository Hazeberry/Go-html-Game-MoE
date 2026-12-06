// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Archivrechnung zu docs/netz-zugkontext-messung-vorabfestlegung.md §3
   (auswertung/netz-zugkontext/gelegenheiten.js), an kleinen Attrappen:

     1. Eine Gelegenheit ist ein Zug ab 80, an dem die KI am Zug ist und der Gegner direkt vorher gepasst hat;
        ein eigener Pass davor zählt nicht, ein Gegnerpass vor Zug 80 auch nicht.
     2. Farbe aus beginnt und Index: KI Schwarz (gerade mc) und KI Weiß (ungerade mc).
     3. Zählung über Partien: Anteil, mehr als eine, Antwort Pass/Stein, erste Gelegenheit; doppelte Nummer ist ein Fehler.

   Aufruf:  node tests/netz-zugkontext-gelegenheiten.js */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const G = require('../auswertung/netz-zugkontext/gelegenheiten.js');

/* n Züge, Steine als Platzhalter, an den genannten Indizes ein Pass */
const zuege = (n, paesse) => Array.from({length: n}, (_, i) => paesse.includes(i) ? 'pass' : 'D' + (1 + i % 19));

test('Gelegenheit: Gegnerpass direkt vor einem Zug der KI ab 80', () => {
  /* KI Weiß, Schwarz beginnt: Weiß zieht bei ungeradem mc. Schwarz passt bei 80, Weiß zieht 81 → Gelegenheit 81. */
  const p = {nr: 1, beginnt: 'S', wirFarbe: 'W', zuege: zuege(84, [80])};
  pruefeGleich(JSON.stringify(G.gelegenheitenPartie(p)), JSON.stringify([{mc: 81, antwort: 'stein', inFolge: false}]), 'eine Gelegenheit bei 81');
  /* Ein eigener Pass der KI (Weiß bei 81) ist keine Gelegenheit: danach ist Schwarz am Zug, nicht die KI. */
  const q = {nr: 2, beginnt: 'S', wirFarbe: 'W', zuege: zuege(84, [81])};
  pruefeGleich(G.gelegenheitenPartie(q).length, 0, 'eigener Pass zählt nicht');
  /* Gegnerpass vor Zug 80 (Schwarz bei 78, Weiß zieht 79) zählt nicht. */
  const r = {nr: 3, beginnt: 'S', wirFarbe: 'W', zuege: zuege(84, [78])};
  pruefeGleich(G.gelegenheitenPartie(r).length, 0, 'vor Zug 80 keine Gelegenheit');
  /* Ende durch zwei Pässe: Schwarz passt 100, Weiß passt 101 → Gelegenheit 101 mit Antwort Pass. */
  const s = {nr: 4, beginnt: 'S', wirFarbe: 'W', zuege: zuege(102, [100, 101])};
  pruefeGleich(JSON.stringify(G.gelegenheitenPartie(s)), JSON.stringify([{mc: 101, antwort: 'pass', inFolge: false}]), 'Antwort Pass am Ende');
  /* Gegner passt als letzter Zug der Liste: die KI ist nicht mehr am Zug (Zuglimit), keine Gelegenheit. */
  const t = {nr: 5, beginnt: 'S', wirFarbe: 'W', zuege: zuege(101, [100])};
  pruefeGleich(G.gelegenheitenPartie(t).length, 0, 'ohne folgenden Zug der KI keine Gelegenheit');
});

test('Farbe aus beginnt und Index: KI Schwarz zieht bei geradem mc', () => {
  const p = {nr: 1, beginnt: 'S', wirFarbe: 'S', zuege: zuege(90, [81, 85])};
  pruefeGleich(G.gelegenheitenPartie(p).map(x => x.mc).join(), '82,86', 'Weiß passt bei 81 und 85');
  const q = {nr: 2, beginnt: 'W', wirFarbe: 'S', zuege: zuege(90, [82])};
  pruefeGleich(G.gelegenheitenPartie(q).map(x => x.mc).join(), '83', 'Weiß beginnt: Schwarz zieht bei ungeradem mc');
  let f = null; try { G.gelegenheitenPartie({nr: 3, beginnt: 'S', wirFarbe: 'X', zuege: []}); } catch (e) { f = e.message; }
  pruefe(f && /wirFarbe/.test(f), 'unlesbare Farbe wird abgelehnt');
});

test('Zählung über Partien', () => {
  const ps = [
    {nr: 1, beginnt: 'S', wirFarbe: 'W', zuege: zuege(102, [80, 100, 101])},   /* 81 Stein, 101 Pass */
    {nr: 2, beginnt: 'S', wirFarbe: 'S', zuege: zuege(120, [])},               /* keine */
    {nr: 3, beginnt: 'S', wirFarbe: 'S', zuege: zuege(96, [93, 94, 95])},      /* Weiß passt 93 → 94 (Pass); 95 ist Weiß */
  ];
  const r = G.auswerten(ps);
  pruefeGleich(r.partien, 3, 'drei Partien');
  pruefeGleich(r.mitGelegenheit, 2, 'zwei mit Gelegenheit');
  pruefeGleich(r.mehrAlsEine, 1, 'eine mit mehr als einer');
  pruefeGleich(r.gelegenheiten, 3, 'drei Gelegenheiten');
  pruefeGleich(r.antwortPass + ',' + r.antwortStein, '2,1', 'zweimal Pass, einmal Stein');
  pruefeGleich(r.ersteMin + ',' + r.ersteMedian + ',' + r.ersteMax, '81,87.5,94', 'erste Gelegenheit');
  pruefeGleich(r.jePartieMedian + ',' + r.jePartieMax, '1,2', 'je Partie Median und höchstens');
  pruefeGleich(r.inFolge, 0, 'keine Gelegenheit mit Gegnerpass auch zwei Züge davor');
  const folge = G.gelegenheitenPartie({nr: 9, beginnt: 'S', wirFarbe: 'W', zuege: zuege(86, [80, 82, 84])});
  pruefeGleich(folge.map(x => x.mc + (x.inFolge ? 'F' : '')).join(), '81,83F,85F', 'wiederholter Gegnerpass: Folge erkannt');
  let f = null; try { G.auswerten([ps[0], ps[0]]); } catch (e) { f = e.message; }
  pruefe(f && /doppelt/.test(f), 'doppelte Partienummer ist ein Fehler');
});

laufeTests('Archivrechnung Gelegenheiten (netzZugKontext)').then(ok => process.exit(ok ? 0 : 1));
