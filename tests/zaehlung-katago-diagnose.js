// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Diagnose der ungleichen Doppelläufe (docs/zaehlung-katago-diagnose-vorabfestlegung.md), an künstlichen Daten:
     1. Maschine: Modell, FMA/AVX2/AVX-512 aus einer Beispiel-cpuinfo, Schlüssel je Variante.
     2. Einordnung nach §5: Befund A (Durchläufe im selben Job ungleich), B1 (jede Variante eine Zugfolge, mehrere insgesamt),
        B2 (eine Variante mehrere Zugfolgen), B3a (nur eine Zugfolge, nur eine Variante), B3b (nur eine Zugfolge, mehrere
        Varianten); Verweis auf die Zugfolgen aus Lauf 3.
     3. Gültigkeit §4: falsche Jobzahl, fehlende Maschine, fehlender Durchlauf, technischer Ausfall, Zuggrenze, falsche Einheit.
     4. Bericht über Verzeichnisse (ladeJobs), Kommandozeile mit Exit 0 und 1.
     5. Workflow: 24 Jobs, beide Durchläufe nacheinander im selben Job, Maschinenprotokoll.

   Aufruf:  node tests/zaehlung-katago-diagnose.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const D = require('../auswertung/zaehlung-katago/diagnose.js');

const wurzel = path.join(__dirname, '..'), WERKZEUG = path.join(wurzel, 'auswertung/zaehlung-katago/diagnose.js');
const [F1, F2] = Object.values(D.REF), ANDERE = 'F1 E1 G1 E2 B18 PASS PASS';
const cpu = (modell, extra = {}) => ({modell, merkmale: {fma: true, avx2: true, avx512f: false, ...extra}, kerne: 4, glibc: '2.39'});
const lauf = (d, zuege, extra = {}) => ({nr: D.NR, seed: D.SEED, durchlauf: d, schluessel: 'alte PWA|m1.jsonl.gz|41|312', zuege: zuege.split(' '), zuggrenze: false, ...extra});
const job = (name, c, z1, z2 = z1, extra = {}) => ({name: String(name), cpu: c, l1: lauf(1, z1, extra), l2: lauf(2, z2, extra)});
const AMD = cpu('AMD EPYC 7763 64-Core Processor'), INTEL = cpu('Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz', {avx512f: true});
const viele = (n, f) => Array.from({length: n}, (_, i) => f(i + 1));

test('Maschine: Modell, Merkmale, Schlüssel', () => {
  const info = 'processor\t: 0\nmodel name\t: AMD EPYC 7763 64-Core Processor\nflags\t\t: fpu sse2 avx2 fma\nprocessor\t: 1\nmodel name\t: AMD EPYC 7763 64-Core Processor\n';
  const m = D.maschine(info, {RUNNER_NAME: 'GitHub Actions 7', ImageVersion: '20260101.1'});
  pruefeGleich(m.modell, 'AMD EPYC 7763 64-Core Processor', 'Modell');
  pruefeGleich(JSON.stringify(m.merkmale), JSON.stringify({fma: true, avx2: true, avx512f: false}), 'Merkmale');
  pruefeGleich(m.kerne, 2, 'Kerne'); pruefeGleich(m.runner, 'GitHub Actions 7', 'Runner');
  pruefe(D.schluessel(AMD) !== D.schluessel(INTEL), 'verschiedene Varianten verschiedene Schlüssel');
});

test('Einordnung: Befund A, B1, B2, B3a, B3b', () => {
  let B = D.bewerte(viele(24, i => job(i, AMD, F1, i === 5 ? F2 : F1)));
  pruefe(B.gueltig && B.befund === 'A' && /nicht\*\* an die Maschine/.test(B.text), 'A: Durchläufe im selben Job ungleich: ' + B.befund);
  B = D.bewerte(viele(24, i => (i <= 12 ? job(i, AMD, F1) : job(i, INTEL, F2))));
  pruefeGleich(B.befund, 'B1', 'B1: jede Variante genau eine Zugfolge, zwei Zugfolgen insgesamt');
  B = D.bewerte(viele(24, i => (i % 2 ? job(i, AMD, F1) : job(i, AMD, F2))));
  pruefeGleich(B.befund, 'B2', 'B2: eine Variante, zwei Zugfolgen');
  B = D.bewerte(viele(24, i => job(i, AMD, F2)));
  pruefeGleich(B.befund, 'B3a', 'B3a: eine Zugfolge, eine Variante'); pruefe(/nicht prüfbar/.test(B.text) && /Durchlauf 2/.test(B.text), 'B3a: Maschinenhypothese nicht prüfbar, wie Lauf 3 Durchlauf 2');
  B = D.bewerte(viele(24, i => job(i, i <= 12 ? AMD : INTEL, ANDERE)));
  pruefeGleich(B.befund, 'B3b', 'B3b: eine Zugfolge, zwei Varianten'); pruefe(/anders als in Lauf 3/.test(B.text), 'andere Zugfolge benannt');
});

test('Gültigkeit: Jobzahl, Maschine, Durchlauf, Ausfall, Zuggrenze, Einheit', () => {
  const ok = () => viele(24, i => job(i, AMD, F1));
  const grund = (jobs, re) => { const B = D.bewerte(jobs); return !B.gueltig && B.befund === null && B.gruende.some(g => re.test(g)); };
  pruefe(D.bewerte(ok()).gueltig, 'Ausgangslage gültig');
  pruefe(grund(ok().slice(1), /23 Jobs statt 24/), 'ein Job fehlt');
  let j = ok(); j[3].cpu = null; pruefe(grund(j, /Maschine nicht protokolliert/), 'Maschine fehlt');
  j = ok(); j[3].l2 = null; pruefe(grund(j, /Durchlauf fehlt/), 'Durchlauf fehlt');
  j = ok(); j[3].l1.fehler = 'Befehl abgelehnt'; pruefe(grund(j, /technischer Ausfall/), 'technischer Ausfall');
  j = ok(); j[3].l2.zuggrenze = true; pruefe(grund(j, /Zuggrenze/), 'Zuggrenze');
  j = ok(); j[3].l1.seed = 'zaehlung-katago-29300016'; pruefe(grund(j, /falsche Einheit/), 'falscher Seed');
  j = ok(); j[3].l2.durchlauf = 1; pruefe(grund(j, /falsche Einheit/), 'Durchlauf falsch nummeriert');
});

test('Bericht und Kommandozeile: Verzeichnis je Job, Exit 0 und 1', () => {
  const schreibe = (jobs, ohne = []) => {
    const verz = fs.mkdtempSync(path.join(os.tmpdir(), 'diag-'));
    for (const j of jobs) {
      const d = path.join(verz, 'katago-diag-' + j.name); fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, 'cpu.json'), JSON.stringify(j.cpu));
      fs.writeFileSync(path.join(d, 'stufe-b-4-2-1.json'), JSON.stringify(j.l1));
      if (!ohne.includes(j.name)) fs.writeFileSync(path.join(d, 'stufe-b-4-2-2.json'), JSON.stringify(j.l2));
    }
    return verz;
  };
  const jobs = viele(24, i => (i <= 12 ? job(i, AMD, F1) : job(i, INTEL, F2)));
  const lauf4 = (verz) => { const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'diag-aus-')); const r = spawnSync(process.execPath, [WERKZEUG, 'bericht', '--roh', verz, '--aus', aus, '--commit', 'a'.repeat(40)], {encoding: 'utf8'}); return {status: r.status, md: fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8'), j: JSON.parse(fs.readFileSync(path.join(aus, 'diagnose.json'), 'utf8'))}; };
  let r = lauf4(schreibe(jobs));
  pruefeGleich(r.status, 0, 'gültig'); pruefeGleich(r.j.befund, 'B1', 'Befund B1');
  pruefe(/\*\*Befund B1\.\*\*/.test(r.md) && /Lauf 3, Durchlauf 1/.test(r.md) && /## Je Maschinenvariante/.test(r.md), 'Bericht mit Befund, Verweis auf Lauf 3 und Tabelle je Variante');
  r = lauf4(schreibe(jobs, ['7']));
  pruefe(r.status === 1 && /KEIN URTEIL/.test(r.md) && r.j.gruende.some(g => /Job 7: Durchlauf fehlt/.test(g)), 'fehlender Durchlauf: KEIN URTEIL, Exit 1');
  const m = spawnSync(process.execPath, [WERKZEUG, 'maschine', '--aus', path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'diag-m-')), 'cpu.json')], {encoding: 'utf8'});
  pruefeGleich(m.status, 0, 'maschine läuft');
  pruefe(spawnSync(process.execPath, [WERKZEUG, 'bericht'], {encoding: 'utf8'}).status === 2, 'Bedienfehler → Exit 2');
});

test('Workflow: 24 Jobs, beide Durchläufe nacheinander im selben Job, Maschinenprotokoll, eigener Berichtsjob', () => {
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/zaehlung-katago.yml'), 'utf8');
  pruefe(w.includes('options: [vorbereiten, lauf, diagnose]'), 'Auftrag diagnose wählbar');
  pruefe(w.includes(`i: [${Array.from({length: D.SOLL_JOBS}, (_, i) => i + 1).join(', ')}]`), '24 Jobs');
  pruefe(/for d in 1 2; do\s+node auswertung\/zaehlung-katago\/lauf\.js stufe-b --nr 4 --seed 2 --durchlauf "\$d"/.test(w), 'beide Durchläufe nacheinander in einer Schleife, Stellung 4, Seed 2');
  pruefe(w.includes('diagnose.js maschine --aus roh/cpu.json'), 'Maschine wird protokolliert');
  pruefe(/diagnose-bericht:\s+needs: diagnose\s+if: always\(\) && inputs\.auftrag == 'diagnose'/.test(w), 'Berichtsjob nur für diagnose');
  pruefe(w.includes('name: katago-diag-${{ matrix.i }}'), 'Artefakt je Job');
});

laufeTests('Zählung: KataGo, Diagnose der ungleichen Doppelläufe').then(ok => process.exit(ok ? 0 : 1));
