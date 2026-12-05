// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3 A gegen B, Lauf 4: Farbzerlegung (nachträglich, beschreibend; docs/k3-a-gegen-b-vorabfestlegung.md, Nachtrag
   „Farbzerlegung“). Nicht vorab festgelegt.

   Je Stellung p: s0 = Schwarz − Weiß in der Fortsetzung mit gleichem Budget (2600 gegen 2600,
   docs/daten/k3-fortsetzung), xS = Schwarz − Weiß in der Partie von Lauf 4, in der 5200 Schwarz spielt, xW in der, in
   der 5200 Weiß spielt. Wirkung von 5200 aus Sicht von 5200:
     als Schwarz  aS = xS − s0
     als Weiß     aW = s0 − xW
   Ihr Mittel ist (xS − xW) / 2, der Hauptwert von Lauf 4 je Stellung. Mittel je Seedblock (10 Stellungen), 95-%-t-
   Intervall über die 123 Blöcke. Die Fortsetzung lief mit anderen Seeds und einem älteren Harness-Stand.

   node auswertung/k3-farbzerlegung.js [LAUF4.TAR.GZ] [FORTSETZUNG.ZIP] */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const K = require('./k3-zug100');
const AB = require('./k3-a-gegen-b');
const {gepaart} = require('./kandidaten-orakel/haupt-bericht');

const ROOT = path.resolve(__dirname, '..');
const LAUF4 = path.join(ROOT, 'docs/daten/k3-a-gegen-b/lauf4/rohdaten.tar.gz');
const FORTSETZUNG = path.join(ROOT, 'docs/daten/k3-fortsetzung/k3-fortsetzung.zip');
const lies = d => JSON.parse(fs.readFileSync(d, 'utf8'));
const differenz = r => r.schwarz - r.weiss;

function zerlegen(lauf4Ordner, fortsetzungOrdner) {
  const alle = K.praefixe(), n = alle.length;
  const s0 = new Array(n), xS = new Array(n), xW = new Array(n);
  for (let b = 0; b < K.BLOECKE; b++) for (let k = 1; k <= 5; k++) {
    const spiele = lies(path.join(fortsetzungOrdner, 'block-' + b + '-paar-' + k + '.json'));
    for (let j = 0; j < 2; j++) {
      const i = b * 10 + (k - 1) * 2 + j;
      K.wert(alle[i], spiele[j]);   /* prüft Zuordnung, Seed und Konfiguration */
      s0[i] = differenz(spiele[j]);
    }
  }
  for (let g = 0; g < AB.GRUPPEN; g++) for (const d of lies(path.join(lauf4Ordner, 'gruppe-' + g + '.json'))) {
    AB.wert(alle[d.stellung], d.t, d.ergebnis);
    if (AB.rollen(alle[d.stellung], d.t).hochSchwarz) xS[d.stellung] = differenz(d.ergebnis);
    else xW[d.stellung] = differenz(d.ergebnis);
  }
  for (let i = 0; i < n; i++)
    if (![s0[i], xS[i], xW[i]].every(Number.isFinite)) throw new Error('Stellung ' + i + ' unvollständig');
  const block = f => Array.from({length: K.BLOECKE}, (_, b) => {
    let s = 0; for (let i = b * 10; i < b * 10 + 10; i++) s += f(i); return s / 10; });
  const zus = arr => { const g = gepaart(arr, 0.05); return {mittel: g.mittel, ci95: [g.lo, g.hi], p: g.p}; };
  return {
    stellungen: n, bloecke: K.BLOECKE,
    grundwertSchwarz: zus(block(i => s0[i])),          /* Schwarz − Weiß bei 2600 gegen 2600 */
    schwarzMit5200: zus(block(i => xS[i])),            /* Schwarz − Weiß, wenn 5200 Schwarz spielt */
    schwarzGegen5200: zus(block(i => xW[i])),          /* Schwarz − Weiß, wenn 5200 Weiß spielt */
    wirkungAlsSchwarz: zus(block(i => xS[i] - s0[i])),
    wirkungAlsWeiss: zus(block(i => s0[i] - xW[i])),
    hauptwert: zus(block(i => (xS[i] - xW[i]) / 2)),
    unterschiedFarben: zus(block(i => (xS[i] - s0[i]) - (s0[i] - xW[i])))
  };
}

function aus(lauf4Tgz = LAUF4, fortsetzungZip = FORTSETZUNG) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-farben-'));
  try {
    execFileSync('tar', ['-xzf', lauf4Tgz, '-C', tmp]);
    fs.mkdirSync(path.join(tmp, 'alt'));
    execFileSync('unzip', ['-q', fortsetzungZip, 'daten/*', '-d', path.join(tmp, 'alt')]);
    return zerlegen(path.join(tmp, 'daten'), path.join(tmp, 'alt', 'daten'));
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
}

function tabelle(z) {
  const f = x => (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(2).replace('.', ',');
  const zeile = (name, w) => '| ' + name + ' | ' + f(w.mittel) + ' | [' + f(w.ci95[0]) + '; ' + f(w.ci95[1]) + '] |';
  return ['| Größe (Mittel der 123 Blockmittel, Punkte je Partie) | Mittel | 95-%-Intervall |', '|---|---:|---|',
    zeile('Schwarz − Weiß bei 2600 gegen 2600 (Grundwert)', z.grundwertSchwarz),
    zeile('Schwarz − Weiß, 5200 spielt Schwarz', z.schwarzMit5200),
    zeile('Schwarz − Weiß, 5200 spielt Weiß', z.schwarzGegen5200),
    zeile('**Wirkung von 5200 als Schwarz** (Sicht 5200)', z.wirkungAlsSchwarz),
    zeile('**Wirkung von 5200 als Weiß** (Sicht 5200)', z.wirkungAlsWeiss),
    zeile('Mittel beider (Hauptwert von Lauf 4)', z.hauptwert),
    zeile('Unterschied als Schwarz minus als Weiß', z.unterschiedFarben)].join('\n') + '\n';
}

if (require.main === module) {
  const z = aus(process.argv[2], process.argv[3]);
  process.stdout.write(tabelle(z) + '\n' + JSON.stringify(z, null, 1) + '\n');
}
module.exports = {zerlegen, aus, tabelle};
