// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche ab Zug 200: ein ganzes Paar unter den Bedingungen der Messung mit echtem GNU Go als Schiedsrichter
   (docs/punkte-bewertung-vorabfestlegung.md §4 und §6). Fremder Startwert, 120 Simulationen, Umschalten nach 200 Zügen, gespielt und geprüft mit dem Messwerkzeug, Engine und
   Harness vom Messstand. In tests/punkte-bewertung-messung.js antwortet statt GNU Go eine Attrappe. Kein Messlauf: Sieger und Stand liest der Test nicht.

   Aufruf:  node tests/punkte-bewertung-gnugo.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {execFile} = require('child_process');
const {ladeKI, test, pruefe, pruefeGleich, laufeTests, braucht, engineOderSkip} = require('./rahmen');
const L = require('../auswertung/punkte-bewertung/lauf.js'), B = require('../auswertung/punkte-bewertung/bericht.js');
const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad(), KONFIG = {...L.KONFIG, start: 920001, n: 1, teile: 1, kontrolle: 0};

/* Je Partie ein eigener Prozess, damit beide gleichzeitig laufen */
if (process.argv[2] === '--partie') {
  const [nr, alt, aus] = process.argv.slice(3), r = L.partie({alt, aus}, L.spielplan(KONFIG)[+nr], KONFIG);
  L.zaehlen(r, ECHT).then(gnu => { fs.writeFileSync(path.join(aus, `fertig-${nr}.json`), JSON.stringify({...r, gnu, teil: 0})); process.exit(0); });
} else {
  test('Ein ganzes Paar mit echtem GNU Go erfüllt jede Bedingung aus §6', async () => {
    if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
    const e = engineOderSkip(L.STAND);
    if (e.skip) return {skip: e.skip};
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'punkte-bewertung-gnugo-')), lauf = (programm, ...argv) => new Promise((ok, fehler) => execFile(programm, argv, {timeout: 400000, maxBuffer: 16 << 20}, (e, aus, err) => e ? fehler(new Error(`${e.message} ${String(err).slice(0, 300)}`)) : ok(aus)));
    try {
      pruefeGleich((await lauf(ECHT, '--version')).trim().split('\n')[0], L.GNUGO, 'Version des Schiedsrichters');
      const alt = path.join(dir, 'alt'), commit = process.env.GITHUB_SHA || null, meta = L.vorbereiten({aus: alt, commit});
      await Promise.all([0, 1].map(i => lauf(process.execPath, __filename, '--partie', String(i), alt, dir)));
      const partien = [0, 1].map(i => JSON.parse(fs.readFileSync(path.join(dir, `fertig-${i}.json`), 'utf8'))), {PARAMS_DEFAULT: standard} = ladeKI({htmlPfad: path.join(alt, 'index.html'), mitNetz: false});
      const x = B.pruefe({partien, dateien: [], koepfe: [{teil: 0, ...meta, gnugo: L.GNUGO}]}, {commit, standard}, KONFIG);
      pruefeGleich(JSON.stringify([x.gruende, x.ausfaelle, x.paare.length]), '[[],[],1]', 'Verstöße, Ausfälle, Paare');
      /* Vorbedingung: Beide Seiten haben nach dem Umschalten wirklich gesucht, sonst wäre der Test zu leicht */
      for (const p of partien) pruefe(p.zuege.split(' ').length > 220 && p.punkte.filter(x => x === 120).length > 5 && p.sims.slice(200).filter(x => x === 120).length > p.punkte.filter(x => x === 120).length, `${p.name}: zu wenig nach dem Umschalten`);
    } finally { fs.rmSync(dir, {recursive: true, force: true}); }
  });
  laufeTests('Punkte zählen in der Suche: ein ganzes Paar mit GNU Go').then(ok => process.exit(ok ? 0 : 1));
}
