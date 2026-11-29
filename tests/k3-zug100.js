// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {spawnSync} = require('node:child_process');
const {test, laufeTests} = require('./rahmen');
const K = require('../auswertung/k3-zug100');
const alle = K.praefixe(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-test-'));
const html = path.join(__dirname, '..', 'index.html');
test('Echtes Archiv: reproduzierbarer Neustart und beide Folgefarben', () => {
  const p = alle[0], run = () => K.fortsetzung(p, html, tmp, 8, 102);
  const r = run();
  assert.equal(r.zuege, 102);
  assert.deepEqual(run(), r);
  assert.throws(() => K.fortsetzung({...p, brett: 'falsch'}, html, tmp, 8, 102));
  const doppelt = [...p.zuege];
  doppelt[1] = doppelt[0];
  assert.throws(() => K.fortsetzung({...p, zuege: doppelt}, html, tmp, 8, 102));
});
function ergebnis(p) {
  return {...p, folgeSeed: K.folgeSeed(p), schwarz: 180, weiss: 181.5, sims: 2600, komi: 7.5,
    zuglimit: 600, zuege: 375};
}
test('Punkte für die ursprüngliche Farbe von B, Abweisung vertauschter Daten', () => {
  assert.equal(K.wert(alle[0], ergebnis(alle[0])), 1.5);
  assert.equal(K.wert(alle[1], ergebnis(alle[1])), -1.5);
  assert.throws(() => K.wert(alle[0], ergebnis(alle[1])));
  assert.throws(() => K.wert(alle[0], {...ergebnis(alle[0]), sims: 5200}));
});
test('Exakte zweiseitige Grenze bei 123 Blöcken, Gleichstände und Vorzeichenkonflikt', () => {
  const werte = k => Array.from({length: 123}, (_, i) => i < k ? -1 : 1);
  assert.match(K.auswerten(werte(73)).urteil, /^Früher Nachteil von B unter/);
  assert.match(K.auswerten(werte(72)).urteil, /nicht nachgewiesen/);
  assert.match(K.auswerten(werte(0)).urteil, /^Früher Vorteil/);
  const w = werte(73); w[122] = 500;
  assert.match(K.auswerten(w).urteil, /kein einheitliches/);
  assert.equal(K.auswerten(Array(123).fill(0)).p, 1);
});
test('Alle 123 synthetischen Blöcke erforderlich, keine still übergangene Partie', () => {
  const aufruf = () => spawnSync(process.execPath, [require.resolve('../auswertung/k3-zug100'),
    'bericht', tmp], {encoding: 'utf8'});
  assert.equal(aufruf().status, 1);
  for (let i = 0; i < 123; i++) {
    const spiele = alle.slice(i * 10, i * 10 + 10).map(ergebnis);
    fs.writeFileSync(path.join(tmp, 'block-' + i + '.json'), JSON.stringify(spiele));
  }
  const r = aufruf();
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).gleich, 123);
  const block = path.join(tmp, 'block-122.json');
  const spiele = JSON.parse(fs.readFileSync(block));
  fs.unlinkSync(block);
  for (let i = 0; i < 5; i++) {
    fs.writeFileSync(path.join(tmp, 'block-122-paar-' + (i + 1) + '.json'),
      JSON.stringify(spiele.slice(2 * i, 2 * i + 2)));
  }
  assert.equal(aufruf().stdout, r.stdout);
  fs.unlinkSync(path.join(tmp, 'block-122-paar-3.json'));
  assert.equal(aufruf().status, 1);
  fs.writeFileSync(block, '[]');
  assert.equal(aufruf().status, 1);
});
laufeTests('K3 – gleiche Fortsetzung nach Zug 100').then(ok => {
  fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1);
});
