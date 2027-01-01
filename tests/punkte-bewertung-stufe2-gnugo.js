// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche, Stufe 2: ein ganzes Testpaar mit echtem GNU Go als Schiedsrichter (docs/punkte-bewertung-stufe2-vorabfestlegung.md §8).
   Fremder Startwert, 120 Simulationen bis Zug 200, danach ein kurzes Zeitbudget auf beiden Seiten, gespielt und geprüft mit dem Messwerkzeug, Spiel und Harness vom Messstand.
   Kein Messlauf: Sieger und Stand liest der Test nicht. Beide Partien laufen gleichzeitig, damit der Test kurz bleibt. Die Fairnessgrenze ist deshalb weit gestellt und
   die Regel „nacheinander“ ausgenommen; beides prüft tests/punkte-bewertung-stufe2-auswertung.js.

   Aufruf:  node tests/punkte-bewertung-stufe2-gnugo.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {execFile} = require('child_process');
const {ladeKI, test, pruefe, pruefeGleich, laufeTests, braucht, engineOderSkip} = require('./rahmen');
const R = '../auswertung/punkte-bewertung-stufe2/', P = require(`${R}plan.js`), S = require(`${R}partien.js`), V = require(`${R}pruefung.js`);
const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad(), T = 120, KONFIG = {...P.KONFIG, start: 944001, n: 1, teile: 1, kontrolle: 0, fair: [0.5, 2]}, PAAR = P.spielplan(KONFIG)[0];

if (process.argv[2] === '--partie') {
  const [nr, alt, aus] = process.argv.slice(3), r = S.partie(alt, PAAR, PAAR.partien[+nr], T, KONFIG);
  S.zaehlePaar([r], ECHT).then(([gnu]) => { fs.writeFileSync(path.join(aus, `fertig-${nr}.json`), JSON.stringify({r, gnu})); process.exit(0); });
} else {
  test('Ein ganzes Paar unter Zeitbudget mit echtem GNU Go erfüllt jede Bedingung aus §6', async () => {
    if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
    for (const s of [P.STAND, P.REFERENZ]) { const e = engineOderSkip(s); if (e.skip) return {skip: e.skip}; }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stufe2-gnugo-')), lauf = (programm, ...argv) => new Promise((ok, fehler) => execFile(programm, argv, {timeout: 400000, maxBuffer: 16 << 20}, (e, aus, err) => e ? fehler(new Error(`${e.message} ${String(err).slice(0, 300)}`)) : ok(aus)));
    try {
      pruefeGleich((await lauf(ECHT, '--version')).trim().split('\n')[0], P.GNUGO, 'Version des Schiedsrichters');
      const alt = path.join(dir, 'alt'); P.vorbereiten(alt, null);
      await Promise.all([0, 1].map(i => lauf(process.execPath, __filename, '--partie', String(i), alt, dir)));
      const l = [0, 1].map(i => JSON.parse(fs.readFileSync(path.join(dir, `fertig-${i}.json`), 'utf8'))), {PARAMS_DEFAULT: standard} = ladeKI({htmlPfad: path.join(alt, 'index.html'), mitNetz: false});
      const x = V.pruefe({gruende: [], paare: [{plan: PAAR, kal: {id: 'k', status: 'freigegeben', T}, partien: l.map(y => y.r), urteile: l.map(y => y.gnu)}]}, standard, KONFIG);
      pruefeGleich(JSON.stringify([x.gruende.filter(g => !/nicht nacheinander/.test(g)), x.ausfaelle, x.paare.length]), '[[],[],1]', 'Verstöße, Ausfälle, Paare');
      /* Vorbedingung: Beide Seiten haben nach dem Umschalten unter der Uhr gesucht, sonst wäre der Test zu leicht */
      for (const w of ['neu', 'heute']) pruefe(x.suchen.filter(s => s.wer === w && s.grund === 'zeit' && s.ms >= T).length > 10, `${w}: zu wenige Suchen nach dem Umschalten`);
    } finally { fs.rmSync(dir, {recursive: true, force: true}); }
  });
  laufeTests('Punkte zählen in der Suche, Stufe 2: ein ganzes Paar mit GNU Go').then(ok => process.exit(ok ? 0 : 1));
}
