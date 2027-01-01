// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3-Punktverlauf mit dem echten GNU Go (docs/k3-punktverlauf-vorabfestlegung.md §5, §6): Eine der 72 Partien wird
   nachgespielt; geprüft werden Version, angenommene Züge, Brettgleichheit an jedem Messpunkt und lesbare Schätzungen.
   Ein Funktionstest, keine Rechnung: Die Werte selbst werden nicht ausgewertet.

   Gehört zur GNU-Go-Gruppe von tests/run.js (CI-Job „GNU Go“, REQUIRE_GNUGO=1). */
const fs = require('node:fs');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const P = require('../auswertung/k3-punktverlauf');

const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad();

test('Echtes GNU Go: Version wie festgelegt, eine Partie nachgespielt, Brett und Schätzung an jedem Messpunkt', async () => {
  if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
  const M = await P.messen(ECHT, undefined, 1, [3]);
  pruefeGleich(M.version, P.GNUGO_VERSION, 'GNU-Go-Version');
  pruefeGleich(M.partien.length, 1, 'eine Partie');
  const p = M.partien[0];
  pruefe(p.abgelehnt === null, 'GNU Go lehnt ab: ' + JSON.stringify(p.abgelehnt));
  pruefe(p.werte.length >= 2, 'Messpunkte: ' + p.werte.length);
  for (const w of p.werte) {
    pruefe(w.brettOk, 'Brett nach Zug ' + w.zug + ' weicht ab');
    pruefe(Number.isFinite(w.schwarz), 'Schätzung nach Zug ' + w.zug + ' fehlt');
  }
});

laufeTests('K3 – Punktverlauf mit GNU Go').then(ok => process.exit(ok ? 0 : 1));
