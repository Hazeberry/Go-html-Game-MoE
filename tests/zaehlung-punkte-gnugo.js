// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* Punktklassen mit dem echten GNU Go (docs/zaehlung-punkte-vorabfestlegung.md §5, §7): Eine der 16 Stellungen (206|341,
   Anfang) wird über die Belegung aufgebaut und zweimal gezählt. Geprüft werden Version, angenommene Befehle, gleiche
   Steine, identische Läufe und eine lesbare Auswertung. Ein Funktionstest, keine Rechnung: Die Werte werden nicht
   beurteilt.

   Gehört zur GNU-Go-Gruppe von tests/run.js (CI-Job „GNU Go“, REQUIRE_GNUGO=1). */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), {spawnSync} = require('node:child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const P = require('../auswertung/zaehlung-punkte/lauf.js');

const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad();
const ZIP = path.join(__dirname, '..', 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip');

test('Echtes GNU Go: Version wie festgelegt, eine Stellung über die Belegung, zwei identische Läufe, Auswertung lesbar', async () => {
  if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
  const v = spawnSync(ECHT, ['--version'], {encoding: 'utf8'});
  pruefeGleich((v.stdout || '').split('\n')[0].trim(), P.GNUGO_VERSION, 'GNU-Go-Version');
  const verz = fs.mkdtempSync(path.join(os.tmpdir(), 'zp-gnugo-'));
  pruefeGleich(spawnSync('unzip', ['-q', ZIP, '-d', verz]).status, 0, 'unzip');
  const a = P.auswahl(P.ladeZeilen(verz)).find(x => x.schluessel === 'alte PWA|m1.jsonl.gz|206|341' && x.wo === 'anfang');
  const w = await P.wegMessen(ECHT, a.r.seed, P.zuegeBelegung(a.x.brett), a.x.brett, a.dArchiv, a.x);
  pruefeGleich(w.gruende.length, 0, 'gültig: ' + w.gruende.join(' | '));
  pruefe(Number.isFinite(w.auswertung.dNeu) && Number.isFinite(w.auswertung.rest), 'd_neu und Rest lesbar');
});

laufeTests('Zählung: Punktklassen mit GNU Go').then(ok => process.exit(ok ? 0 : 1));
