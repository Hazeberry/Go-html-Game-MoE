// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const {vorzeichenP} = require('./messung-zusatz');
const {clopperPearson, gepaart} = require('./kandidaten-orakel/haupt-bericht');

const ROOT = path.resolve(__dirname, '..');
const QUELLE = path.join(ROOT, 'docs/daten/k3-zug100/praefixe.jsonl.gz');
const ENGINE = '573c38831f42c3212dc094cbaaa180e9cb3de8e13787f451db5d0bfa4671c4e0';
const PRAEFIXE = '948130452c705c9697b7e02169c95c2c83031b3eafa1dc93eed432d2388be17e';
const ERSTER = 11260001, BLOECKE = 123, SIMS = 2600;
const hash = data => createHash('sha256').update(data).digest('hex');
function pruefe(ok, grund) { if (!ok) throw new Error(grund); }
function folgeSeed(p) { return 28110000 + (p.seed - ERSTER) * 10 + p.nr; }
function praefixe() {
  const daten = gunzipSync(fs.readFileSync(QUELLE));
  pruefe(hash(daten) === PRAEFIXE, 'Präfix-Prüfsumme');
  const alle = daten.toString().trimEnd().split('\n').map(s => JSON.parse(s));
  pruefe(alle.length === BLOECKE * 10, 'Umfang');
  alle.forEach((p, i) => pruefe(p.seed === ERSTER + Math.floor(i / 10) && p.nr === i % 10 + 1
    && p.armSchwarz === (i % 2 ? 'B' : 'A') && p.zuege.length === 100, 'Präfix-Zuordnung'));
  return alle;
}
function fortsetzung(p, html, tmp, sims, limit) {
  const cfg = 'mctsFixedSims=' + sims + ',resignEnabled=0';
  const start = path.join(tmp, 'start.json'), ende = path.join(tmp, 'ende.json');
  fs.writeFileSync(start, JSON.stringify(p));
  fs.rmSync(ende, {force: true});
  execFileSync(process.execPath, [path.join(ROOT, 'ab-harness.js'), '--html', html,
    '--k3-praefix', start, '--games', '1', '--A', cfg, '--B', cfg, '--komi', '7.5',
    '--maxmoves', String(limit), '--seed', String(folgeSeed(p)), '--json', ende],
    {stdio: ['ignore', 'ignore', 'inherit']});
  return JSON.parse(fs.readFileSync(ende));
}
function wert(p, r) {
  pruefe(r.seed === p.seed && r.nr === p.nr && r.armSchwarz === p.armSchwarz
    && r.brett === p.brett && r.folgeSeed === folgeSeed(p), 'Stellung oder Seed verwechselt');
  pruefe(r.sims === SIMS && r.komi === 7.5 && r.zuglimit === 600
    && Number.isInteger(r.zuege) && r.zuege > 100 && r.zuege <= 600, 'Messkonfiguration');
  pruefe(Number.isInteger(r.schwarz) && r.schwarz >= 0 && r.schwarz <= 361
    && Number.isInteger(r.weiss - 7.5) && r.weiss >= 7.5 && r.schwarz + r.weiss <= 368.5, 'Endstand');
  return (r.schwarz - r.weiss) * (p.armSchwarz === 'B' ? 1 : -1);
}
function auswerten(blockmittel) {
  const pos = blockmittel.filter(x => x > 0).length, neg = blockmittel.filter(x => x < 0).length;
  const p = vorzeichenP(pos, neg), mittel = gepaart(blockmittel, 0.05);
  const anteil95 = pos + neg ? clopperPearson(neg, pos + neg, 0.05) : null;
  let urteil = 'Früher Nachteil von B nicht nachgewiesen.';
  if (p < 0.05) {
    if (neg > pos && mittel.mittel < 0) urteil = 'Früher Nachteil von B unter dieser Fortsetzungspolitik.';
    else if (pos > neg && mittel.mittel > 0) urteil = 'Früher Vorteil von B unter dieser Fortsetzungspolitik.';
    else urteil = 'Vorzeichen und Mittelwert ergeben kein einheitliches Urteil.';
  }
  return {pos, neg, gleich: blockmittel.length - pos - neg, p, anteilNegativ95: anteil95,
    punkte: mittel.mittel, punkte95: [mittel.lo, mittel.hi], urteil};
}
function main() {
  const [modus, ordner, block, html, paar] = process.argv.slice(2);
  const alle = praefixe();
  if (modus === 'lauf') {
    const b = Number(block);
    pruefe(Number.isInteger(b) && b >= 0 && b < BLOECKE, 'Blocknummer');
    pruefe(hash(fs.readFileSync(html)) === ENGINE, 'Falsche Engine-Datei');
    const teil = paar === undefined ? null : Number(paar);
    pruefe(teil === null || /^[1-5]$/.test(paar), 'Paarnummer');
    const start = b * 10 + (teil === null ? 0 : 2 * (teil - 1));
    const datei = teil === null ? 'block-' + b : 'block-' + b + '-paar-' + teil;
    fs.mkdirSync(ordner, {recursive: true});
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-zug100-'));
    try {
      const spiele = alle.slice(start, start + (teil === null ? 10 : 2)).map(p => {
        const r = fortsetzung(p, html, tmp, SIMS, 600);
        wert(p, r);
        return r;
      });
      const ziel = path.join(ordner, datei + '.json');
      fs.writeFileSync(ziel + '.tmp', JSON.stringify(spiele) + '\n');
      fs.renameSync(ziel + '.tmp', ziel);
    } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
  } else if (modus === 'bericht') {
    const mittel = [];
    let amLimit = 0;
    for (let b = 0; b < BLOECKE; b++) {
      const basis = path.join(ordner, 'block-' + b);
      const spiele = fs.existsSync(basis + '.json')
        ? JSON.parse(fs.readFileSync(basis + '.json'))
        : Array.from({length: 5}, (_, i) => {
          const paar = JSON.parse(fs.readFileSync(basis + '-paar-' + (i + 1) + '.json'));
          pruefe(Array.isArray(paar) && paar.length === 2, 'Unvollständiges Paar');
          return paar;
        }).flat();
      pruefe(Array.isArray(spiele) && spiele.length === 10, 'Unvollständiger Block ' + b);
      let summe = 0;
      spiele.forEach((r, j) => {
        summe += wert(alle[b * 10 + j], r);
        if (r.zuege === 600) amLimit++;
      });
      mittel.push(summe / 10);
    }
    console.log(JSON.stringify({gueltig: true, partien: alle.length, amLimit, ...auswerten(mittel)}, null, 2));
  } else throw new Error('lauf ORDNER BLOCK HTML [PAAR] oder bericht ORDNER');
}
if (require.main === module) {
  try { main(); } catch (e) { console.error('KEIN URTEIL: ' + e.message); process.exitCode = 1; }
}
module.exports = {praefixe, folgeSeed, fortsetzung, wert, auswerten};
