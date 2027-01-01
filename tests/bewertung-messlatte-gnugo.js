// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung: Nachwertung mit echtem GNU Go (docs/bewertung-messlatte-vorabfestlegung.md §4, §7 Nr. 4).
   Zwei Selbstspielpartien der Auswahl werden wie im Lauf bewertet und müssen das Urteil aus dem Archiv ergeben. Bewerter kommen hier nicht vor.

   Aufruf:  node tests/bewertung-messlatte-gnugo.js */
'use strict';
const fs = require('fs');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const A = require('./bewertung-messlatte-attrappe.js');
const M = require('../auswertung/bewertung-messlatte/material.js'), L = require('../auswertung/bewertung-messlatte/lauf.js');
const {gnuSitzung} = require('../auswertung/aufgabe-q/lauf.js');
const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad();

test('GNU Go wertet zwei Partien der Auswahl wie im Archiv, eine gescheiterte Sitzung läuft genau einmal neu', async () => {
  if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
  const m = M.baue(A.quellenKlein(12, 1), A.KLEIN), namen = [...m.spiel].filter(([, p]) => p.quelle === 's' && M.gnuOk(p.gnu)).map(([n]) => n).slice(0, 2); pruefeGleich(namen.length, 2, 'Vorbedingung: zwei Archivurteile');
  let rufe = 0; const einmalKaputt = (...a) => { if (rufe++ === 0) throw new Error('Absturz'); return gnuSitzung(...a); };
  for (const [i, sitzung] of [gnuSitzung, einmalKaputt].entries()) {
    const p = m.spiel.get(namen[i]), g = await L.gnuZeile(m, namen[i], ECHT, sitzung);
    pruefe(M.gnuOk(g) && g.hash === p.hash && g.stand === p.gnu.stand, `${namen[i]}: ${JSON.stringify(g).slice(0, 300)}`); pruefeGleich(!!g.ersterVersuch, i === 1, 'erster Versuch steht dabei');
  }
  pruefeGleich(rufe, 2, 'genau eine Wiederholung');
  const tot = await L.gnuZeile(m, namen[0], ECHT, () => { throw new Error('immer kaputt'); }); pruefe(!M.gnuOk(tot) && /immer kaputt/.test(tot.fehler[0]), 'zweimal gescheitert: kein Urteil');
});

laufeTests('Messlatte für die Stellungsbewertung: Nachwertung mit GNU Go').then(ok => process.exit(ok ? 0 : 1));
