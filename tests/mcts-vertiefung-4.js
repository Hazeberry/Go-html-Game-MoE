// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Gesicherte MCTS-Vertiefung Teil 4: Prior gegen Suche, Grenzfälle, RAVE.
   Keine neue Suche. */
'use strict';
const fs = require('fs');
const crypto = require('crypto');
const {test, pruefe, pruefeGleich, laufeTests, MESSSTAND, engineOderSkip} = require('./rahmen');
const P = require('../auswertung/mcts-vertiefung-4/pruefung');

test('Engine des Messstands und 59 Stellungen', () => {
  const e = engineOderSkip(MESSSTAND.mctsDiagnose);
  if (e.skip) return e;
  pruefeGleich(crypto.createHash('sha256').update(fs.readFileSync(e.datei)).digest('hex'),
    '8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee', 'Engine des Messstands');
  const st = P.csv('stellungen.csv');
  pruefeGleich(st.length, 59, '59 Stellungen');
  pruefeGleich(new Set(st.map(s => s.partie)).size, 43, '43 Partien');
  pruefeGleich(P.suchen().length, 1500, '1500 gültige Suchen');
});

test('P0 trifft bei 2500 114 und bei 10000 104 von 177 Entscheidungen', () => {
  for (const [budget, gleich] of [[100, 140], [500, 125], [2500, 114], [10000, 104]]) {
    const v = P.vergleich(budget);
    pruefeGleich(v.n, 177, 'Nenner ' + budget);
    pruefeGleich(v.gleich, gleich, 'gleich mit P0 bei ' + budget);
    pruefeGleich(v.priorGleich, 177, 'gleiche Startpriors bei ' + budget);
    pruefeGleich(v.vor, 0, 'keine Vorentscheidung bei ' + budget);
  }
});

test('Samsung-Endspiel, Grenzfall 406 und RAVE', () => {
  const spaet = P.csv('prior-gegen-mcts.csv').filter(z => z.id.startsWith('a20s-') && +z.budget === 2500);
  pruefeGleich(spaet.length, 27, '27 Samsung-Suchen bei 2500');
  pruefe(spaet.every(z => z.gleich === 'true'), 'Samsung stimmt bei 2500 mit P0');
  const ref = P.suche('a20s-406', 500, 1, 1600);
  pruefeGleich(ref.gewaehlt, 'H16', 'Referenz 406');
  const h = ref.kinder.find(k => k.zug === 'H16');
  const o = ref.kinder.find(k => k.zug === 'O18');
  pruefeGleich(h.N, 243, 'H16 Besuche');
  pruefeGleich(o.N, 57, 'O18 Besuche');
  pruefe(Math.abs(h.Q - 0.9478633751204424) < 1e-12, 'H16 Q');
  pruefe(Math.abs(o.Q - 0.9488113146624175) < 1e-12, 'O18 Q');
  const d = P.csv('puct-mit-nachruecken.csv');
  pruefeGleich(d.length, 240, '240 PUCT-Suchen');
  pruefe(d.every(z => z.priorGewinnt === 'true'), 'Prior gewinnt mit Nachrücken');
  pruefe(d.filter(z => z.id === 'a20s-406').every(z => z.gewaehlt !== 'O18'), 'O18 gewinnt bei 406 nicht');
  const r = P.rave();
  pruefeGleich(r.n, 354, 'RAVE-Paare');
  pruefeGleich(r.wechsel, 32, 'RAVE-Zugwechsel');
  pruefeGleich(r.besuch, 296, 'RAVE ändert Besuche');
  const s200 = P.suche('a20s-416', 2500, 1, 200);
  const s1600 = P.suche('a20s-416', 2500, 1, 1600);
  pruefeGleich(s200.gewaehlt, 'D15', '416 bei Skala 200');
  pruefeGleich(s1600.gewaehlt, 'B16', '416 bei Skala 1600');
});

laufeTests('MCTS-Vertiefung Teil 4');
