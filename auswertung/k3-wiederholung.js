// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3 A gegen B auf dem heutigen Stand (docs/k3-wiederholung-vorabfestlegung.md). Stellungen, Rollen, Seeds und
   Konfiguration wie Lauf 4 (auswertung/k3-a-gegen-b.js); die Engine ist die index.html von Commit C, über ihren SHA-256
   gebunden.

   lauf ORDNER GRUPPE HTML      Gruppe 0…614: Stellungen 2·GRUPPE und 2·GRUPPE+1, je t = 0 und 1
   bericht ORDNER [--aus DIR] [--commit SHA] [--lauf4 ROHDATEN.TAR.GZ]
                                F1 (§4.1) mit Relevanzaussage (§4.2), F2 gegen Lauf 4 (§4.3), beschreibend (§4.4),
                                Gültigkeit (§6); Exit 1 bei KEIN URTEIL in F1 oder F2 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const K = require('./k3-zug100');
const AB = require('./k3-a-gegen-b');
const {gepaart} = require('./kandidaten-orakel/haupt-bericht');

const ROOT = path.resolve(__dirname, '..');
/* SHA-256 der index.html von main am 05.12.2026 (9816b703); Commit C muss diese Engine tragen (Nachtrag zur Umsetzung) */
const ENGINE = '05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede';
const DELTA = 1.8;
const LAUF4 = Object.freeze({pfad: 'docs/daten/k3-a-gegen-b/lauf4/rohdaten.tar.gz',
  sha256: '2300763a32253ea4e0b2af4b5c1345b861f4bfd7a7394bfb14a2049b392a7534'});
const hash = d => createHash('sha256').update(d).digest('hex');
function pruefe(ok, grund) { if (!ok) throw new Error(grund); }
const fmt = (x, d = 2) => Number.isFinite(x) ? x.toFixed(d).replace('.', ',').replace(/^-/, '−') : '–';

/* e je Stellung aus einem Ordner gruppe-*.json (Format von k3-a-gegen-b) */
function werteJeStellung(ordner) {
  const alle = K.praefixe(), e = new Array(alle.length), roh = new Array(alle.length);
  for (let g = 0; g < AB.GRUPPEN; g++) for (const d of JSON.parse(fs.readFileSync(path.join(ordner, 'gruppe-' + g + '.json'), 'utf8'))) {
    const v = AB.wert(alle[d.stellung], d.t, d.ergebnis);
    (roh[d.stellung] || (roh[d.stellung] = []))[d.t] = {v, schwarz: d.ergebnis.schwarz, weiss: d.ergebnis.weiss, zuege: d.ergebnis.zuege};
  }
  roh.forEach((r, i) => { pruefe(r && r[0] && r[1], 'Stellung ' + i + ' unvollständig'); e[i] = (r[0].v + r[1].v) / 2; });
  return {e, roh};
}
const blockmittel = e => Array.from({length: K.BLOECKE}, (_, b) => e.slice(b * 10, b * 10 + 10).reduce((x, y) => x + y, 0) / 10);

/* §4.2: Lage des Intervalls gegenüber 0 und −Δ */
function relevanz(lo, hi, delta = DELTA) {
  const ausgeschlossen = lo > -delta;
  const fall = hi < 0 ? (ausgeschlossen ? 1 : 2) : (ausgeschlossen ? 3 : 4);
  const satz = ausgeschlossen
    ? 'Ein Rückstand von ' + fmt(delta, 1) + ' Punkten oder mehr ist auf dem 95-%-Niveau ausgeschlossen.'
    : 'Ein Rückstand von ' + fmt(delta, 1) + ' Punkten oder mehr ist nicht ausgeschlossen.';
  const lesart = {1: 'Rückstand nachgewiesen, ein Rückstand von Δ oder mehr ausgeschlossen',
    2: 'Rückstand nachgewiesen, Δ nicht ausgeschlossen',
    3: 'Kein Rückstand nachgewiesen, ein Rückstand von Δ oder mehr ausgeschlossen', 4: 'offen'}[fall];
  return {delta, ausgeschlossen, fall, lesart, satz};
}
/* §4.3: Veränderung gegenüber Lauf 4 */
function veraenderung(diffBlock, delta = DELTA) {
  const g = gepaart(diffBlock, 0.05);
  const b = fmt(Math.abs(g.mittel)) + ' Punkte je Partie [' + fmt(g.lo) + '; ' + fmt(g.hi) + ']';
  let urteil = 'Eine Veränderung des Budgeteffekts gegenüber 98aa1ad ist nicht nachgewiesen.';
  if (g.lo > 0) urteil = 'Der Budgeteffekt ist heute weniger negativ als an 98aa1ad, um ' + b + '.';
  else if (g.hi < 0) urteil = 'Der Budgeteffekt ist heute stärker negativ als an 98aa1ad, um ' + b + '.';
  const klein = g.lo > -delta && g.hi < delta;
  return {mittel: g.mittel, ci95: [g.lo, g.hi], p: g.p, sd: g.sd, urteil,
    kleinerAlsDelta: klein, satzDelta: klein ? 'Eine Veränderung von ' + fmt(delta, 1) + ' Punkten oder mehr ist ausgeschlossen.' : null};
}
function korrelation(a, b) {
  const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return sab / Math.sqrt(saa * sbb);
}

function bericht(ordner, opt = {}) {
  const erg = AB.bericht(ordner, {commit: opt.commit, engine: ENGINE});
  erg.vorabfestlegung = 'docs/k3-wiederholung-vorabfestlegung.md';
  if (!erg.gueltig) { erg.f2 = {gueltig: false, gruende: ['F1 ungültig']}; return erg; }
  erg.relevanz = relevanz(erg.ci95[0], erg.ci95[1]);
  const neu = werteJeStellung(ordner);
  /* F2 und Vergleich mit Lauf 4 */
  try {
    pruefe(opt.lauf4 && fs.existsSync(opt.lauf4), 'Rohdaten von Lauf 4 fehlen');
    pruefe(hash(fs.readFileSync(opt.lauf4)) === LAUF4.sha256, 'Rohdaten von Lauf 4: falsche Prüfsumme');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-wiederholung-'));
    let alt;
    try { execFileSync('tar', ['-xzf', opt.lauf4, '-C', tmp]); alt = werteJeStellung(path.join(tmp, 'daten')); }
    finally { fs.rmSync(tmp, {recursive: true, force: true}); }
    const bNeu = blockmittel(neu.e), bAlt = blockmittel(alt.e);
    erg.f2 = Object.assign({gueltig: true}, veraenderung(blockmittel(neu.e.map((x, i) => x - alt.e[i]))));
    let gleich = 0;
    neu.roh.forEach((r, i) => [0, 1].forEach(t => {
      const a = alt.roh[i][t];
      if (r[t].schwarz === a.schwarz && r[t].weiss === a.weiss && r[t].zuege === a.zuege) gleich++;
    }));
    erg.vergleich = {gleicherEndstandUndZugzahl: gleich, partien: 2 * neu.e.length, korrelationBlockmittel: korrelation(bNeu, bAlt)};
  } catch (err) { erg.f2 = {gueltig: false, gruende: [err.message]}; }
  return erg;
}

function berichtMd(erg) {
  let md = AB.berichtMd(erg).replace('# K3: A gegen B ab Zug 100', '# K3 A gegen B auf dem heutigen Stand')
    .replace('Vorabfestlegung: docs/k3-a-gegen-b-vorabfestlegung.md. Engine `' + erg.engine.slice(0, 12) + '…` (98aa1ad).',
      'Vorabfestlegung: docs/k3-wiederholung-vorabfestlegung.md. Engine `' + erg.engine.slice(0, 12) + '…` (Commit C).');
  /* Kontrolle und Anschluss gibt es hier nicht */
  md = md.replace(/\n## Kontrolle \(beschreibend\)[\s\S]*$/, '\n').replace(/\*\*Anschluss an die Fortsetzung mit gleichem Budget:\*\*[^\n]*\n\n/, '');
  const z = [];
  if (erg.gueltig) {
    z.push('## Praktische Relevanz (§4.2, Δ = ' + fmt(erg.relevanz.delta, 1) + ')', '', erg.relevanz.satz + ' Lesart ' + erg.relevanz.fall
      + ': ' + erg.relevanz.lesart + '.', '');
  }
  z.push('## F2: Veränderung gegenüber Lauf 4 (sekundär)', '');
  if (!erg.f2 || !erg.f2.gueltig) z.push('**KEIN URTEIL:** ' + ((erg.f2 && erg.f2.gruende) || []).join('; '), '');
  else {
    z.push(erg.f2.urteil + (erg.f2.satzDelta ? ' ' + erg.f2.satzDelta : ''), '',
      '| Blöcke | Mittel (heute − Lauf 4) | 95-%-Intervall | SD | p |', '|---:|---:|---|---:|---:|',
      '| 123 | ' + fmt(erg.f2.mittel) + ' | [' + fmt(erg.f2.ci95[0]) + '; ' + fmt(erg.f2.ci95[1]) + '] | ' + fmt(erg.f2.sd) + ' | ' + fmt(erg.f2.p, 4) + ' |', '',
      '**Beschreibend:** ' + erg.vergleich.gleicherEndstandUndZugzahl + ' von ' + erg.vergleich.partien
      + ' Partien mit gleichem Endstand und gleicher Zugzahl wie in Lauf 4 (Züge sind für Lauf 4 nicht gespeichert); Korrelation der Blockmittel '
      + fmt(erg.vergleich.korrelationBlockmittel) + '.', '');
  }
  const block = '\n' + z.join('\n');
  return md.includes('\n## Läufe') ? md.replace('\n## Läufe', block + '\n## Läufe') : md.trimEnd() + '\n' + block + '\n';
}

function main() {
  const [modus, ordner, ...rest] = process.argv.slice(2);
  if (modus === 'lauf') {
    const [gruppe, html] = rest;
    pruefe(hash(fs.readFileSync(html)) === ENGINE, 'Falsche Engine-Datei (nicht die von Commit C)');
    const g = Number(gruppe);
    pruefe(/^(0|[1-9][0-9]*)$/.test(gruppe) && g < AB.GRUPPEN, 'Gruppennummer');
    const alle = K.praefixe(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-wiederholung-'));
    const commit = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8'}).trim();
    fs.mkdirSync(ordner, {recursive: true});
    try {
      const daten = [];
      for (const i of [2 * g, 2 * g + 1]) for (const t of [0, 1]) {
        const d = AB.spiele(alle[i], t, html, tmp);
        AB.wert(alle[i], t, d.ergebnis);
        daten.push({stellung: i, t, engine: ENGINE, commit, dauerMs: d.dauerMs, ergebnis: d.ergebnis});
      }
      fs.writeFileSync(path.join(ordner, 'gruppe-' + g + '.json'), JSON.stringify(daten) + '\n');
    } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
  } else if (modus === 'bericht') {
    const opt = {};
    for (let i = 0; i < rest.length; i += 2) {
      if (rest[i] === '--aus') opt.aus = rest[i + 1];
      else if (rest[i] === '--commit') opt.commit = rest[i + 1];
      else if (rest[i] === '--lauf4') opt.lauf4 = rest[i + 1];
      else throw new Error('Unbekannte Option ' + rest[i]);
    }
    const erg = bericht(ordner, opt), aus = opt.aus || ordner;
    fs.mkdirSync(aus, {recursive: true});
    fs.writeFileSync(path.join(aus, 'ergebnis.json'), JSON.stringify(erg, null, 1) + '\n');
    const md = berichtMd(erg);
    fs.writeFileSync(path.join(aus, 'bericht.md'), md);
    process.stdout.write(md);
    if (!erg.gueltig || !erg.f2 || !erg.f2.gueltig) process.exitCode = 1;
  } else throw new Error('lauf ORDNER GRUPPE HTML · bericht ORDNER [--aus DIR] [--commit SHA] [--lauf4 DATEI]');
}
if (require.main === module) {
  try { main(); } catch (e) { console.error('KEIN URTEIL: ' + e.message); process.exitCode = 1; }
}
module.exports = {ENGINE, DELTA, LAUF4, relevanz, veraenderung, korrelation, werteJeStellung, bericht, berichtMd};
