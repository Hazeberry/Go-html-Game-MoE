// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Regression aus PR #489 an der ganzen Zugfolge (2141 Halbzüge, docs/daten/benson-komi/), vorgesehen in
   docs/komi-aufgabe-schalter-vorabfestlegung.md §6 Nr. 3 und 8: Weiß entscheidet nach den Halbzügen 2137, 2139 und 2141,
   mit Komi 0 und 7,5, mit resignKomi 0 und 1 und ohne Angabe (Standard 1). Die künstlichen Stellungen dazu prüft tests/resign-komi.js.

   Aufruf:  node tests/benson-komi.js [pfad/zur/index.html] */
'use strict';
const path = require('path');
const {test, pruefe, pruefeGleich, laufeTests, STANDARD_HTML} = require('./rahmen');
const {FAELLE, entscheidungen} = require('../docs/daten/benson-komi/komi-regression.cjs');

const HTML = process.argv[2] ? path.resolve(process.argv[2]) : STANDARD_HTML;
const typen = e => e.map(x => x.typ).join(',');

test('Vier Fälle: Schalter 0 und 1, je Komi 0 und 7,5', () => {
  pruefeGleich(FAELLE.map(f => `${f.schalter}/${f.komi}`).join(' '), '0/0 0/7.5 1/0 1/7.5', 'die Tabelle ist vollständig');
});

for (const f of FAELLE) {
  test(`resignKomi ${f.schalter}, Komi ${f.komi}: ${f.erwartet}`, () => {
    const e = entscheidungen(HTML, f.komi, f.schalter);
    pruefeGleich(e.map(x => x.nach).join(), '2137,2139,2141', 'Prüfpunkte');
    pruefeGleich(e.map(x => x.kandidaten).join(), '6,5,4', 'legale Kandidaten, alle todgeboren');
    pruefe(e.every(x => x.stand === 5 - f.komi), `Stand ${5 - f.komi} aus Sicht von Schwarz an allen drei Punkten`);
    pruefeGleich(typen(e), f.erwartet, 'Entscheidungen');
    /* Der Zusatz steht nur dort, wo allein die Komiprüfung die Aufgabe verhindert. */
    pruefeGleich(e.map(x => /Rückstand nur ohne Komi/.test(x.info)).join(),
                 f.schalter === 1 && f.komi === 7.5 ? 'false,false,true' : 'false,false,false', 'Zusatz im Passgrund');
  });
}

test('Der Schalter ändert nur die letzte Entscheidung bei Komi 7,5', () => {
  const g = (komi, s) => JSON.stringify(entscheidungen(HTML, komi, s));
  pruefeGleich(g(0, 1), g(0, 0), 'Komi 0: Typ und Text gleich');
  const aus = entscheidungen(HTML, 7.5, 0), an = entscheidungen(HTML, 7.5, 1);
  pruefeGleich(JSON.stringify(an.slice(0, 2)), JSON.stringify(aus.slice(0, 2)), 'Komi 7,5: nach 2137 und 2139 gleich');
  pruefeGleich(`${aus[2].typ}/${an[2].typ}`, 'resign/pass', 'Komi 7,5 nach 2141: Aufgabe ohne, Pass mit Schalter');
});

test('Ohne Angabe gilt der Standard 1: Weiß passt bei Komi 7,5 und gibt bei Komi 0 auf', () => {
  pruefeGleich(typen(entscheidungen(HTML, 7.5)), 'pass,pass,pass', 'Komi 7,5');
  pruefeGleich(typen(entscheidungen(HTML, 0)), 'pass,pass,resign', 'Komi 0');
  for (const komi of [0, 7.5]) pruefeGleich(JSON.stringify(entscheidungen(HTML, komi)), JSON.stringify(entscheidungen(HTML, komi, 1)), `Komi ${komi}: Typ und Text wie mit ausdrücklicher 1`);
});

laufeTests('Aufgabe trotz Führung durch Komi (#489)').then(ok => process.exit(ok ? 0 : 1));
