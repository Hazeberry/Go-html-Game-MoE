// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3: A gegen B ab Zug 100 (docs/k3-a-gegen-b-vorabfestlegung.md §7). */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {spawnSync} = require('node:child_process');
const {test, laufeTests, braucht, engineOderSkip, MESSSTAND} = require('./rahmen');
const K = require('../auswertung/k3-zug100');
const AB = require('../auswertung/k3-a-gegen-b');
const ROOT = path.join(__dirname, '..');
const alle = K.praefixe(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-ab-test-'));
const html = path.join(ROOT, 'index.html');
/* Stand vor der Umsetzung von --k3-rollen (Merge von #427) */
const HARNESS_VORHER = '4ffbfa6798c8e224d0a419b7d5b23c19037c4e88';
const KLEIN = {hoch: 12, niedrig: 6, limit: 102};

function harness(datei, p, extra, a, b, seed) {
  const start = path.join(tmp, 'h-start.json'), ende = path.join(tmp, 'h-ende.json');
  fs.writeFileSync(start, JSON.stringify(p));
  fs.rmSync(ende, {force: true});
  const r = spawnSync(process.execPath, [datei, '--html', html, '--k3-praefix', start, ...extra, '--games', '1',
    '--A', a, '--B', b, '--komi', '7.5', '--maxmoves', '102', '--seed', String(seed), '--json', ende],
  {encoding: 'utf8'});
  return {status: r.status, stderr: r.stderr, json: fs.existsSync(ende) ? fs.readFileSync(ende, 'utf8') : null};
}

test('Ohne --k3-rollen ist die Ausgabe Byte für Byte die des Harness vor der Änderung', () => {
  const r = spawnSync('git', ['show', HARNESS_VORHER + ':ab-harness.js'], {cwd: ROOT, maxBuffer: 64 << 20});
  if (!braucht('GIT_ENGINE', r.status === 0, 'Commit ' + HARNESS_VORHER.slice(0, 12) + ' fehlt (flacher Klon?)'))
    return {skip: 'Harness von ' + HARNESS_VORHER.slice(0, 12) + ' nicht verfügbar (Git-Objekt fehlt, flacher Klon)'};
  const alt = path.join(tmp, 'ab-harness-vorher.js');
  fs.writeFileSync(alt, r.stdout);
  const cfg = 'mctsFixedSims=8,resignEnabled=0';
  for (const p of [alle[0], alle[1]]) {
    const vorher = harness(alt, p, [], cfg, cfg, 4711), jetzt = harness(path.join(ROOT, 'ab-harness.js'), p, [], cfg, cfg, 4711);
    assert.equal(vorher.status, 0, vorher.stderr);
    assert.equal(jetzt.status, 0, jetzt.stderr);
    assert.equal(jetzt.json, vorher.json);
  }
});

test('Mit --k3-rollen: Budget je Farbe, Abweisung ohne Präfix und mit Aufgabe', () => {
  const neu = path.join(ROOT, 'ab-harness.js');
  const r = harness(neu, alle[0], ['--k3-rollen'], 'mctsFixedSims=12,resignEnabled=0', 'mctsFixedSims=6,resignEnabled=0', 1);
  assert.equal(r.status, 0, r.stderr);
  const j = JSON.parse(r.json);
  assert.equal(j.simsSchwarz, 12);
  assert.equal(j.simsWeiss, 6);
  assert.ok(!('sims' in j));
  /* Ohne den Schalter bleiben verschiedene Budgets verboten */
  assert.notEqual(harness(neu, alle[0], [], 'mctsFixedSims=12,resignEnabled=0', 'mctsFixedSims=6,resignEnabled=0', 1).status, 0);
  assert.notEqual(harness(neu, alle[0], ['--k3-rollen'], 'mctsFixedSims=12,resignEnabled=1', 'mctsFixedSims=6,resignEnabled=0', 1).status, 0);
  const ohne = spawnSync(process.execPath, [neu, '--html', html, '--k3-rollen', '--games', '1'], {encoding: 'utf8'});
  assert.notEqual(ohne.status, 0);
  assert.match(ohne.stderr, /--k3-rollen nur mit --k3-praefix/);
});

test('Rollen und Seeds: t = 0 gibt der Seite von B das hohe Budget; Seeds injektiv in 28120000…28122459', () => {
  assert.equal(alle[0].armSchwarz, 'A');
  assert.equal(alle[1].armSchwarz, 'B');
  assert.deepEqual(AB.rollen(alle[0], 0), {simsSchwarz: 2600, simsWeiss: 5200, hochSchwarz: false});
  assert.deepEqual(AB.rollen(alle[0], 1), {simsSchwarz: 5200, simsWeiss: 2600, hochSchwarz: true});
  assert.deepEqual(AB.rollen(alle[1], 0), {simsSchwarz: 5200, simsWeiss: 2600, hochSchwarz: true});
  assert.deepEqual(AB.rollen(alle[1], 1), {simsSchwarz: 2600, simsWeiss: 5200, hochSchwarz: false});
  const seeds = alle.flatMap(p => [AB.seed(p, 0), AB.seed(p, 1)]);
  assert.equal(new Set(seeds).size, 2460);
  assert.equal(Math.min(...seeds), 28120000);
  assert.equal(Math.max(...seeds), 28122459);
  const alt = new Set(alle.map(K.folgeSeed));
  assert.ok(seeds.every(s => !alt.has(s)));
});

test('Echter Lauf mit kleinem Budget an der Engine von 98aa1ad: Zuordnung geprüft, Vertauschung abgewiesen', () => {
  const e = engineOderSkip(MESSSTAND.skalierung);
  if (e.skip) return e;
  for (const p of [alle[0], alle[1]]) {
    const d0 = AB.spiele(p, 0, e.datei, tmp, KLEIN), d1 = AB.spiele(p, 1, e.datei, tmp, KLEIN);
    assert.equal(d0.ergebnis.zuege, 102);
    const soll0 = AB.rollen(p, 0, KLEIN);
    assert.equal(d0.ergebnis.simsSchwarz, soll0.simsSchwarz);
    assert.equal(d0.ergebnis.simsWeiss, soll0.simsWeiss);
    assert.ok(Number.isFinite(AB.wert(p, 0, d0.ergebnis, KLEIN)));
    assert.ok(Number.isFinite(AB.wert(p, 1, d1.ergebnis, KLEIN)));
    assert.throws(() => AB.wert(p, 1, d0.ergebnis, KLEIN), /verwechselt/);
    assert.throws(() => AB.wert(p, 0, d0.ergebnis), /Budgetzuordnung/);   /* Messbudgets 5200/2600 erwartet */
    assert.deepEqual(AB.spiele(p, 0, e.datei, tmp, KLEIN).ergebnis, d0.ergebnis);   /* reproduzierbar */
  }
});

/* Synthetische Ergebnisse: Endstand so gewählt, dass v (Sicht 5200) = d ist */
function synth(p, t, d, zuege = 300) {
  const r = AB.rollen(p, t);
  const diff = r.hochSchwarz ? d : -d;   /* Schwarz − Weiß */
  const weiss = 180.5, schwarz = weiss + diff;
  return {seed: p.seed, nr: p.nr, armSchwarz: p.armSchwarz, brett: p.brett, folgeSeed: AB.seed(p, t),
    simsSchwarz: r.simsSchwarz, simsWeiss: r.simsWeiss, komi: 7.5, schwarz, weiss, zuege, zuglimit: 600};
}
function schreibe(ordner, wertFn, zuegeFn = () => 300) {
  fs.rmSync(ordner, {recursive: true, force: true});
  fs.mkdirSync(ordner, {recursive: true});
  for (let g = 0; g < AB.GRUPPEN; g++) {
    const daten = [];
    for (const i of [2 * g, 2 * g + 1]) for (const t of [0, 1])
      daten.push({stellung: i, t, engine: K.ENGINE, commit: 'abc', dauerMs: 60000,
        ergebnis: synth(alle[i], t, wertFn(i, t), zuegeFn(i, t))});
    fs.writeFileSync(path.join(ordner, 'gruppe-' + g + '.json'), JSON.stringify(daten));
  }
}
const ganz = d => Math.round(d - 0.5) + 0.5;   /* Differenzen mit Komi 7,5 sind halbzahlig */

test('Urteil über das Mittel, Vorzeichentest nur beschreibend, auch gegenläufig', () => {
  const r = (n, f) => Array.from({length: n}, (_, i) => f(i));
  assert.match(AB.auswerten(r(123, i => -2 + (i % 3) * 0.5)).urteil, /^Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel weniger/);
  assert.match(AB.auswerten(r(123, i => 2 + (i % 3) * 0.5)).urteil, /im Mittel mehr/);
  assert.match(AB.auswerten(r(123, i => (i % 2 ? 1 : -1) * (1 + i % 5))).urteil, /nicht nachgewiesen/);
  /* 73 kleine negative und 50 große positive Blöcke: Mehrheit negativ (p < 0,05), Mittel positiv */
  const g = AB.auswerten(r(123, i => i < 73 ? -0.5 : 30));
  assert.equal(g.vorzeichen.neg, 73);
  assert.ok(g.vorzeichen.p < 0.05);
  assert.match(g.vorzeichen.satz, /signifikanten Mehrheit .* weniger Punkte/);
  assert.match(g.urteil, /im Mittel mehr/);
  const h = AB.auswerten(r(123, i => i < 72 ? -0.5 : 30));
  assert.equal(h.vorzeichen.satz, null);
});

test('Bericht: Anteil negativ mit Punktwert und Intervall (an ergebnis.json von Lauf 4)', () => {
  const erg = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/daten/k3-a-gegen-b/lauf4/ergebnis.json'), 'utf8'));
  const md = AB.berichtMd(erg);
  assert.match(md, /77 negativ, 45 positiv, 1 null; exakter Vorzeichentest p 0,0048, Anteil negativ 63,1 % \[53,9 %; 71,7 %\] \(95 %\)\./);
  assert.doesNotMatch(md, /Anteil negativ 95 %/);
});

test('Farbzerlegung (Nachtrag, nachträglich): Lauf 4 gegen die Fortsetzung mit gleichem Budget', () => {
  const F = require('../auswertung/k3-farbzerlegung');
  const z = F.aus();
  const nah = (w, m, lo, hi) => {
    assert.ok(Math.abs(w.mittel - m) < 0.005 && Math.abs(w.ci95[0] - lo) < 0.005 && Math.abs(w.ci95[1] - hi) < 0.005,
      JSON.stringify(w));
  };
  nah(z.grundwertSchwarz, -5.99, -7.88, -4.10);
  nah(z.wirkungAlsSchwarz, -2.55, -5.22, 0.11);
  nah(z.wirkungAlsWeiss, -0.96, -3.36, 1.45);
  /* Farbunterschied: gepaart innerhalb der Seedblöcke, nicht aus den beiden Einzelintervallen */
  nah(z.unterschiedFarben, -1.60, -6.07, 2.88);
  /* Das Mittel beider Wirkungen ist der Hauptwert von Lauf 4 */
  const l4 = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/daten/k3-a-gegen-b/lauf4/ergebnis.json'), 'utf8'));
  assert.ok(Math.abs(z.hauptwert.mittel - l4.mittel) < 1e-9);
  assert.ok(Math.abs(z.schwarzMit5200.mittel - l4.punkteJeFarbe.hochSchwarz) < 1e-9);
  assert.ok(Math.abs(-z.schwarzGegen5200.mittel - l4.punkteJeFarbe.hochWeiss) < 1e-9);
  assert.match(F.tabelle(z), /\*\*Wirkung von 5200 als Schwarz\*\* \(Sicht 5200\) \| −2,55 \| \[−5,22; \+0,11\]/);
});

test('Bericht an Attrappen: gültig, Werte, Kontrolle und Anschluss', () => {
  const ordner = path.join(tmp, 'gueltig');
  schreibe(ordner, (i, t) => ganz(t === 0 ? -3 : -1));
  const kontrolle = [alle[0], alle[1]].map(p => ({...p, zuege: undefined, folgeSeed: K.folgeSeed(p), sims: 2600,
    komi: 7.5, schwarz: 180, weiss: 181.5, zuglimit: 600}));
  fs.writeFileSync(path.join(ordner, 'kontrolle.json'), JSON.stringify(kontrolle));
  fs.writeFileSync(path.join(tmp, 'alt-k.json'), JSON.stringify(kontrolle));
  const altDir = path.join(tmp, 'alt');
  fs.mkdirSync(altDir, {recursive: true});
  for (let b = 0; b < 123; b++)
    fs.writeFileSync(path.join(altDir, 'block-' + b + '.json'), JSON.stringify(alle.slice(b * 10, b * 10 + 10).map(p =>
      ({...p, zuege: 375, folgeSeed: K.folgeSeed(p), sims: 2600, komi: 7.5, zuglimit: 600,
        schwarz: 180, weiss: p.armSchwarz === 'B' ? 181.5 : 178.5}))));   /* alter Wert für B: −1,5 */
  const erg = AB.bericht(ordner, {kontrolleAlt: path.join(tmp, 'alt-k.json'), fortsetzungAlt: altDir});
  assert.equal(erg.gueltig, true, erg.gruende.join('; '));
  assert.ok(Math.abs(erg.mittel - (-2.5 + -0.5) / 2) < 1e-9);   /* e = (−2,5 + −0,5) / 2 */
  assert.match(erg.urteil, /weniger/);
  assert.equal(erg.siege.gesamt.siege, 0);
  assert.equal(erg.siege.paare.keine, 1230);
  assert.deepEqual(erg.kontrolle, {partien: 2, gleich: 2, abweichend: []});
  assert.ok(Math.abs(erg.anschluss.mittel - (-2.5 - -1.5)) < 1e-9);
  assert.match(AB.berichtMd(erg), /## Urteil/);
  kontrolle[1].schwarz = 181;
  fs.writeFileSync(path.join(ordner, 'kontrolle.json'), JSON.stringify(kontrolle));
  assert.equal(AB.bericht(ordner, {kontrolleAlt: path.join(tmp, 'alt-k.json')}).kontrolle.gleich, 1);
});

test('Jede Ungültigkeitsregel einzeln: KEIN URTEIL und Exit 1', () => {
  const ordner = path.join(tmp, 'regeln');
  const lies = g => JSON.parse(fs.readFileSync(path.join(ordner, 'gruppe-' + g + '.json')));
  const setze = (g, d) => fs.writeFileSync(path.join(ordner, 'gruppe-' + g + '.json'), JSON.stringify(d));
  const fall = (name, aendern, muster) => {
    schreibe(ordner, () => 0.5);
    aendern();
    const erg = AB.bericht(ordner);
    assert.equal(erg.gueltig, false, name);
    assert.ok(erg.gruende.some(g => muster.test(g)), name + ': ' + erg.gruende.join('; '));
  };
  fall('fehlt', () => fs.unlinkSync(path.join(ordner, 'gruppe-7.json')), /Gruppe 7 fehlt/);
  fall('drei Partien', () => setze(3, lies(3).slice(0, 3)), /nicht genau vier/);
  fall('Reihenfolge', () => { const d = lies(3); [d[0], d[1]] = [d[1], d[0]]; setze(3, d); }, /Reihenfolge/);
  fall('Seed', () => { const d = lies(3); d[0].ergebnis.folgeSeed++; setze(3, d); }, /verwechselt/);
  fall('Budgets', () => { const d = lies(3); d[2].ergebnis.simsSchwarz = d[2].ergebnis.simsWeiss; setze(3, d); }, /Budgetzuordnung/);
  fall('Engine', () => { const d = lies(3); d[1].engine = 'x'; setze(3, d); }, /Engine/);
  fall('Endstand', () => { const d = lies(3); d[1].ergebnis.weiss = 180; setze(3, d); }, /Endstand/);
  fall('Zugzahl', () => { const d = lies(3); d[1].ergebnis.zuege = 601; setze(3, d); }, /Zugzahl/);
  schreibe(ordner, () => 0.5);
  assert.equal(AB.bericht(ordner, {commit: 'abc'}).gueltig, true);
  {
    const d = lies(5); d[3].commit = 'alt'; setze(5, d);
    const erg = AB.bericht(ordner, {commit: 'abc'});
    assert.equal(erg.gueltig, false);
    assert.match(erg.gruende.join(), /Gruppe 5: Commit alt statt abc/);
  }
  fall('doppelt', () => fs.writeFileSync(path.join(ordner, 'doppelt.txt'), 'k3-a-gegen-b-gruppe-9\n'), /gruppe-9 doppelt/);
  /* Zuglimit: 61 Stellungen erlaubt, 62 nicht */
  schreibe(ordner, () => 0.5, (i, t) => i < 61 && t === 1 ? 600 : 300);
  assert.equal(AB.bericht(ordner).gueltig, true);
  assert.equal(AB.bericht(ordner).laenge.amLimitStellungen, 61);
  schreibe(ordner, () => 0.5, (i, t) => i < 62 && t === 1 ? 600 : 300);
  const erg = AB.bericht(ordner);
  assert.equal(erg.gueltig, false);
  assert.match(erg.gruende.join(), /62 Stellungen .* höchstens 61/);
  const r = spawnSync(process.execPath, [require.resolve('../auswertung/k3-a-gegen-b'), 'bericht', ordner,
    '--aus', path.join(tmp, 'aus')], {encoding: 'utf8'});
  assert.equal(r.status, 1);
  assert.match(fs.readFileSync(path.join(tmp, 'aus', 'bericht.md'), 'utf8'), /## KEIN URTEIL/);
});

test('Workflow: Teile decken die Gruppen 0 bis 614 genau einmal, Engine gebunden, Bericht prüft Prüfsummen', () => {
  const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/k3-a-gegen-b.yml'), 'utf8');
  const teile = [...wf.matchAll(/teil-[123]\) von=(\d+); *bis=(\d+)/g)].map(m => [+m[1], +m[2]]);
  assert.equal(teile.length, 3);
  const gedeckt = teile.flatMap(([v, b]) => { assert.ok(b - v + 1 <= 256); return Array.from({length: b - v + 1}, (_, i) => v + i); });
  assert.deepEqual(gedeckt, Array.from({length: AB.GRUPPEN}, (_, i) => i));
  assert.match(wf, /ENGINE_COMMIT: 98aa1ad586c9de23f64ca76c26af1d7b199b7b3a/);
  assert.match(wf, /runs-on: ubuntu-24\.04/);
  assert.match(wf, /timeout-minutes: 90/);
  assert.match(wf, /sha256sum "\$RUNNER_TEMP\/a\.zip"/);
  assert.match(wf, /doppelt\.txt/);
  assert.match(wf, /ergebnisse\/k3-a-gegen-b-lauf\$\{LAUF\}/);
  assert.match(wf, /node auswertung\/k3-a-gegen-b\.js kontrolle/);
  /* Bericht an drei genannte Läufe gebunden (Hinweis von Hazeberry): je einmal teil-1 bis teil-3, derselbe Commit */
  assert.match(wf, /laeufe:\n\s+description:/);
  assert.match(wf, /\^\[0-9\]\+,\[0-9\]\+,\[0-9\]\+\$/);
  assert.match(wf, /\[ "\$sha" = "\$GITHUB_SHA" \]/);
  assert.match(wf, /\[ "\$teile" = "teil-1,teil-2,teil-3" \]/);
  assert.match(wf, /--commit "\$GITHUB_SHA"/);
  assert.doesNotMatch(wf, /actions\/workflows\/k3-a-gegen-b\.yml\/runs/);   /* kein Einsammeln aller Läufe des Branches */
});

laufeTests('K3 – A gegen B ab Zug 100').then(ok => {
  fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1);
});
