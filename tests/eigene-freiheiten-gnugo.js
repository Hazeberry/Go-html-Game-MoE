// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten: ganze Partien gegen echtes GNU Go (docs/eigene-freiheiten-vorabfestlegung.md §9 Nr. 2 und Nachtrag 3).
   Zwei Partien unter fremden Seeds, einmal mit Weiß und einmal mit Schwarz, gespielt mit demselben Aufruf wie in der Messung (spielen.sh, 120 Simulationen, bis zum
   Ende) und geprüft mit denselben Regeln. In tests/eigene-freiheiten-messung.js antwortet statt GNU Go eine Attrappe. Kein Messlauf: Sieger und Stand liest der Test nicht.

   Aufruf:  node tests/eigene-freiheiten-gnugo.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {execFile} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const {KLEIN} = require('./eigene-freiheiten-attrappe.js'), P = require('../auswertung/eigene-freiheiten/plan.js');
const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad();

test('Zwei ganze Partien gegen echtes GNU Go erfüllen jede Bedingung der Messung', async () => {
  if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
  const konfig = {...KLEIN, partien: {s: 0, g: 2, f: 0}}, plan = P.spielplan(konfig), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eigene-freiheiten-gnugo-'));
  pruefeGleich(plan.map(p => p.partie).join(), 'g800001,g800002', 'fremde Seeds');
  try {
    const partien = await Promise.all(plan.map(async ({partie, nr}) => {
      const aus = path.join(dir, partie), auftrag = path.join(dir, `${partie}.json`); fs.mkdirSync(aus); fs.writeFileSync(auftrag, JSON.stringify({konfig, partien: aus}));
      const text = await new Promise((ok, fehler) => execFile(process.execPath, [path.join(__dirname, 'eigene-freiheiten-attrappe.js'), auftrag, 'fremde', `g${nr}`], {env: {...process.env, GNUGO: ECHT}, maxBuffer: 64 << 20, timeout: 400000}, (e, stdout, stderr) => e ? fehler(new Error(`${partie}: ${e.message}\n${stderr}`)) : ok(stdout)));
      return JSON.parse(text)[0];
    }));
    pruefeGleich(JSON.stringify(P.plane(partien, new Set(), konfig).gruende), '[]', 'Verstöße gegen Regel 2');
    /* Vorbedingung: Es kommt vor, was in zwölf Zügen fehlt. Sonst wäre der Test zu leicht. */
    for (const p of partien) pruefe(p.zuege.length > 201 && p.zuege.includes('pass') && p.gefangen.wir + p.gefangen.gegner > 0 && Object.keys(p.schaetzung).length === 4, `${p.partie}: ${p.zuege.length} Züge, Gefangene ${JSON.stringify(p.gefangen)}, Schätzungen nach ${Object.keys(p.schaetzung)}`);
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
});

laufeTests('Eigene Freiheiten: ganze Partien gegen GNU Go').then(ok => process.exit(ok ? 0 : 1));
