// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Engine-Blöcke fester Commit-Paare (docs/korrektur-b1-vorabfestlegung.md §4).

   Eine Korrektur, die die Engine nicht berühren sollte, hält das hier fest: die SHA-256 von shared-go-logic,
   worker-ai und policy-net vor und nach ihr, jeweils an festen Commits per git show. Die Arbeitskopie wird nicht
   verglichen, sonst würde der Test durch jede spätere, gewollte Änderung rot.

   Läuft im Node-Job mit voller Historie; dort macht REQUIRE_GIT_ENGINE=1 ein fehlendes Git-Objekt zum Fehlschlag.
   Vorher stand der erste Vergleich in tests/browser-undo-aufgabe.js und wurde im flachen Browser-Job immer
   übersprungen.

   Aufruf:  node tests/engine-bloecke.js */
'use strict';
const fs = require('fs');
const {test, pruefeGleich, laufeTests, engineOderSkip} = require('./rahmen');
const {bloecke} = require('../auswertung/netz-zugkontext/meta.js');

const PAARE = [
  {name: 'Undo-Korrektur (#538)', vorher: '6ac7fd010a420ecf998b2bc65ee8d3b0add385f7',
   nachher: '8341d48a0fefda172c2fa1814062ce8ac4e115e0', gleich: ['shared-go-logic', 'worker-ai', 'policy-net']},
];

for (const p of PAARE) {
  test(`${p.name}: ${p.gleich.join(', ')} gleich (${p.vorher.slice(0, 8)} gegen ${p.nachher.slice(0, 8)})`, () => {
    const a = engineOderSkip(p.vorher); if (a.skip) return a;
    const b = engineOderSkip(p.nachher); if (b.skip) return b;
    const va = bloecke(fs.readFileSync(a.datei, 'utf8')), vb = bloecke(fs.readFileSync(b.datei, 'utf8'));
    for (const id of p.gleich) {
      pruefeGleich(typeof va[id] === 'string' && va[id].length, 64, `${id} am Vorher-Stand vorhanden`);
      pruefeGleich(vb[id], va[id], `${id} gleich`);
    }
  });
}

laufeTests('Engine-Blöcke fester Commit-Paare').then(ok => process.exit(ok ? 0 : 1));
