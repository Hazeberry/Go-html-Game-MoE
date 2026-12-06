// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3 A gegen B auf dem heutigen Stand (docs/k3-wiederholung-vorabfestlegung.md §7). */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {spawnSync, execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {test, laufeTests, braucht, engineOderSkip, MESSSTAND} = require('./rahmen');
const K = require('../auswertung/k3-zug100');
const AB = require('../auswertung/k3-a-gegen-b');
const R = require('../auswertung/k3-wiederholung');
const ROOT = path.join(__dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-wiederholung-test-'));
const LAUF4 = path.join(ROOT, R.LAUF4.pfad);
const sha = d => createHash('sha256').update(d).digest('hex');

test('Engine: SHA-256 gleich der index.html von main am 05.12.2026 (9816b703)', () => {
  const r = spawnSync('git', ['show', '9816b703b641fd4e3d28b0a46e271235a2c6dbbd:index.html'], {cwd: ROOT, maxBuffer: 64 << 20});
  if (!braucht('GIT_ENGINE', r.status === 0, 'Commit 9816b703 fehlt (flacher Klon?)'))
    return {skip: 'Commit 9816b703 nicht verfügbar (Git-Objekt fehlt)'};
  assert.equal(sha(r.stdout), R.ENGINE);
  assert.notEqual(R.ENGINE, K.ENGINE);
});

test('lauf: andere Engine abgewiesen', () => {
  const e = engineOderSkip(MESSSTAND.skalierung);
  if (e.skip) return e;
  const r = spawnSync(process.execPath, [path.join(ROOT, 'auswertung/k3-wiederholung.js'), 'lauf', path.join(tmp, 'x'), '0', e.datei], {encoding: 'utf8'});
  assert.notEqual(r.exitCode ?? r.status, 0);
  assert.match(r.stderr, /Falsche Engine-Datei/);
});

test('Relevanz (§4.2): eine Regel an der Untergrenze, vier Lesarten, Grenzfall −1,8', () => {
  assert.deepEqual([R.relevanz(-1.4, -0.2).fall, R.relevanz(-1.4, -0.2).ausgeschlossen], [1, true]);
  assert.deepEqual([R.relevanz(-2.5, -0.3).fall, R.relevanz(-2.5, -0.3).ausgeschlossen], [2, false]);
  assert.deepEqual([R.relevanz(-1.0, 0.8).fall, R.relevanz(-1.0, 0.8).ausgeschlossen], [3, true]);
  assert.deepEqual([R.relevanz(-2.2, 0.4).fall, R.relevanz(-2.2, 0.4).ausgeschlossen], [4, false]);
  assert.equal(R.relevanz(-1.8, -0.1).ausgeschlossen, false);   /* u muss über −1,8 liegen */
  assert.equal(R.relevanz(0.2, 1.4).fall, 3);
  assert.match(R.relevanz(-1.4, -0.2).satz, /Rückstand von 1,8 Punkten oder mehr ist auf dem 95-%-Niveau ausgeschlossen/);
});

test('Veränderung (§4.3): Richtung, nicht nachgewiesen, Δ ausgeschlossen', () => {
  const um = (m, s) => Array.from({length: 123}, (_, i) => m + s * Math.sin(i));
  assert.match(R.veraenderung(um(1.5, 2)).urteil, /weniger negativ/);
  assert.match(R.veraenderung(um(-1.5, 2)).urteil, /stärker negativ/);
  const n = R.veraenderung(um(0.1, 3));
  assert.match(n.urteil, /nicht nachgewiesen/);
  assert.equal(n.kleinerAlsDelta, true);
  assert.equal(R.veraenderung(um(0.1, 12)).kleinerAlsDelta, false);
});

/* Teil-Lauf-Attrappe aus den Rohdaten von Lauf 4: je Partie verliert die Gegenseite von 5200 k(i) Punkte */
function schreibe(ordner, k, aendern = () => {}) {
  fs.rmSync(ordner, {recursive: true, force: true});
  const roh = path.join(tmp, 'roh');
  fs.rmSync(roh, {recursive: true, force: true});
  fs.mkdirSync(roh, {recursive: true});
  execFileSync('tar', ['-xzf', LAUF4, '-C', roh]);
  fs.mkdirSync(ordner, {recursive: true});
  const alle = K.praefixe();
  for (let g = 0; g < AB.GRUPPEN; g++) {
    const daten = JSON.parse(fs.readFileSync(path.join(roh, 'daten', 'gruppe-' + g + '.json'), 'utf8')).map(d => {
      const hochS = AB.rollen(alle[d.stellung], d.t).hochSchwarz, x = k(d.stellung);
      const e = {...d.ergebnis};
      if (hochS) e.weiss -= x; else e.schwarz -= x;
      return {...d, engine: R.ENGINE, commit: 'c0ffee', ergebnis: e};
    });
    aendern(daten, g);
    fs.writeFileSync(path.join(ordner, 'gruppe-' + g + '.json'), JSON.stringify(daten));
  }
}

test('Bericht an Attrappen: F1 und Relevanz, F2 gegen Lauf 4, Vergleich', () => {
  const ordner = path.join(tmp, 'gut');
  schreibe(ordner, i => i % 3);   /* e steigt je Stellung um 0, 1 oder 2 */
  const erg = R.bericht(ordner, {commit: 'c0ffee', lauf4: LAUF4});
  assert.ok(erg.gueltig, erg.gruende.join('; '));
  const l4 = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/daten/k3-a-gegen-b/lauf4/ergebnis.json'), 'utf8'));
  assert.ok(Math.abs(erg.f2.mittel - (erg.mittel - l4.mittel)) < 1e-9);
  assert.ok(erg.f2.gueltig && erg.f2.mittel > 0.9 && erg.f2.mittel < 1.1);
  assert.match(erg.f2.urteil, /weniger negativ/);
  assert.equal(erg.vergleich.partien, 2460);
  assert.equal(erg.vergleich.gleicherEndstandUndZugzahl, 2 * 410);   /* k = 0 bei jeder dritten Stellung */
  assert.ok(erg.relevanz && [1, 2, 3, 4].includes(erg.relevanz.fall));
  const md = R.berichtMd(erg);
  assert.match(md, /# K3 A gegen B auf dem heutigen Stand/);
  assert.match(md, /## Praktische Relevanz/);
  assert.match(md, /## F2: Veränderung gegenüber Lauf 4/);
  assert.doesNotMatch(md, /## Kontrolle|Anschluss an die Fortsetzung/);
});

test('Gültigkeit (§6): falsche Engine oder Commit → KEIN URTEIL; Lauf 4 fehlt oder falsch → nur F2 ohne Urteil', () => {
  const ordner = path.join(tmp, 'schlecht');
  schreibe(ordner, () => 0, (daten, g) => { if (g === 5) daten[0].engine = K.ENGINE; });
  let erg = R.bericht(ordner, {commit: 'c0ffee', lauf4: LAUF4});
  assert.equal(erg.gueltig, false);
  assert.ok(erg.gruende.some(x => /falsche Engine-Datei/.test(x)));
  schreibe(ordner, () => 0);
  assert.equal(R.bericht(ordner, {commit: 'anders', lauf4: LAUF4}).gueltig, false);
  schreibe(ordner, i => i % 2);
  erg = R.bericht(ordner, {commit: 'c0ffee'});
  assert.equal(erg.gueltig, true);
  assert.equal(erg.f2.gueltig, false);
  assert.match(erg.f2.gruende[0], /fehlen/);
  const falsch = path.join(tmp, 'falsch.tgz');
  fs.writeFileSync(falsch, 'x');
  erg = R.bericht(ordner, {commit: 'c0ffee', lauf4: falsch});
  assert.match(erg.f2.gruende[0], /falsche Prüfsumme/);
  assert.match(R.berichtMd(erg), /F2[\s\S]*KEIN URTEIL/);
});

test('Workflow: Engine aus dem eigenen Commit, drei Teile ohne Kontrolle, Bericht mit Lauf 4', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/k3-wiederholung.yml'), 'utf8');
  assert.match(yml, /git show "\$GITHUB_SHA:index\.html"/);
  assert.match(yml, /node auswertung\/k3-wiederholung\.js lauf daten "\$GRUPPE"/);
  assert.match(yml, /--commit "\$GITHUB_SHA" --lauf4 "\$LAUF4"/);
  assert.match(yml, /\[ "\$sha" = "\$GITHUB_SHA" \]/);
  assert.match(yml, /teil-1\) von=0;   bis=204/);
  assert.match(yml, /teil-3\) von=410; bis=614/);
  assert.match(yml, /ergebnisse\/k3-wiederholung-lauf\$\{LAUF\}/);
  assert.doesNotMatch(yml, /kontrolle|98aa1ad|k3-a-gegen-b\.js/);
  assert.match(yml, /runs-on: ubuntu-24\.04/);
  /* Commit C: vor dem ersten Spieljob und im Bericht gegen den Merge-Commit des Umsetzungs-PR geprüft */
  assert.match(yml, /UMSETZUNG_PR: '439'/);
  assert.equal((yml.match(/\[ "\$GITHUB_SHA" = "\$c" \]/g) || []).length, 2);
  assert.match(yml, /select\(\.merged == true\) \| \.merge_commit_sha/);
  const plan = yml.slice(yml.indexOf('  plan:'), yml.indexOf('  spielen:'));
  assert.ok(plan.indexOf('Läuft auf Commit C') < plan.indexOf('Gruppen des Teils'), 'Prüfung vor der Matrix');
  assert.match(yml.slice(yml.indexOf('  spielen:')), /needs: plan/);
  assert.equal((yml.match(/pull-requests: read/g) || []).length, 2);
});

laufeTests('K3 – Wiederholung auf dem heutigen Stand').then(ok => { fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
