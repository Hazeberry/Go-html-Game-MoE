// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Diagnose der ungleichen Doppelläufe (docs/zaehlung-katago-diagnose-vorabfestlegung.md), an künstlichen Daten:
     1. Maschine: Modell, FMA/AVX2/AVX-512 aus einer Beispiel-cpuinfo, DMI; Schlüssel je Variante (mit Cloud-Anbieter).
     2. Anbieter und Region aus dem Setup-Teil eines Joblogs („Hosted Compute Agent“), Zuordnung je Job, Ausfall eines Logs.
     3. Einordnung nach §5: Befund A, B1, B2, B3a, B3b mit den Formulierungen, die nur Belegtes behaupten, und der Jobzahl je
        Variante; die Tabelle je Variante zählt die Zugfolgen **beider** Durchläufe (Regression: derselbe Runner spielt
        zuerst die L19-, dann die Pass-Folge → 2 verschiedene Zugfolgen).
     4. Entscheidung am 11. Halbzug: erste zehn Halbzüge wie in Lauf 3, 11. Halbzug je Durchlauf, auch bei späterer Abweichung.
     5. Gültigkeit §4: falsche Jobzahl, fehlende Maschine, fehlender Durchlauf, technischer Ausfall, Zuggrenze, falsche Einheit.
     6. Bericht über Verzeichnisse (ladeJobs mit anbieter.json), Kommandozeile mit Exit 0 und 1.
     7. Workflow: 24 Jobs, beide Durchläufe nacheinander im selben Job, Anbieter aus den Joblogs, Ergebnisbranch je Versuch.

   Aufruf:  node tests/zaehlung-katago-diagnose.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const D = require('../auswertung/zaehlung-katago/diagnose.js');

const wurzel = path.join(__dirname, '..'), WERKZEUG = path.join(wurzel, 'auswertung/zaehlung-katago/diagnose.js');
const [F1, F2] = Object.values(D.REF), ANDERE = 'F1 E1 G1 E2 B18 PASS PASS';
const SPAET = 'F1 E1 G1 E2 B18 C19 A19 C18 A18 B19 L19 PASS PASS';   /* 11. Halbzug wie Durchlauf 1, später abweichend */
const cpu = (modell, extra = {}, anbieter = 'Azure') => ({modell, merkmale: {fma: true, avx2: true, avx512f: false, ...extra}, kerne: 4, glibc: '2.39', anbieter, region: 'eastus'});
const lauf = (d, zuege, extra = {}) => ({nr: D.NR, seed: D.SEED, durchlauf: d, schluessel: 'alte PWA|m1.jsonl.gz|41|312', zuege: zuege.split(' '), zuggrenze: false, ...extra});
const job = (name, c, z1, z2 = z1, extra = {}) => ({name: String(name), cpu: c, l1: lauf(1, z1, extra), l2: lauf(2, z2, extra)});
const AMD = cpu('AMD EPYC 7763 64-Core Processor'), INTEL = cpu('Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz', {avx512f: true}, 'AWS');
const viele = (n, f) => Array.from({length: n}, (_, i) => f(i + 1));
const zeile = (md, key) => md.split('\n').find(z => z.startsWith('| ' + key));

test('Maschine: Modell, Merkmale, DMI, Schlüssel mit Cloud', () => {
  const info = 'processor\t: 0\nmodel name\t: AMD EPYC 7763 64-Core Processor\nflags\t\t: fpu sse2 avx2 fma\nprocessor\t: 1\nmodel name\t: AMD EPYC 7763 64-Core Processor\n';
  const m = D.maschine(info, {RUNNER_NAME: 'GitHub Actions 7', ImageVersion: '20260101.1'}, {sys_vendor: 'Microsoft Corporation'});
  pruefeGleich(m.modell, 'AMD EPYC 7763 64-Core Processor', 'Modell');
  pruefeGleich(JSON.stringify(m.merkmale), JSON.stringify({fma: true, avx2: true, avx512f: false}), 'Merkmale');
  pruefeGleich(m.kerne, 2, 'Kerne'); pruefeGleich(m.runner, 'GitHub Actions 7', 'Runner'); pruefeGleich(m.dmi.sys_vendor, 'Microsoft Corporation', 'DMI');
  pruefe(D.schluessel(AMD) !== D.schluessel(INTEL), 'verschiedene Varianten verschiedene Schlüssel');
  pruefe(D.schluessel(cpu('X', {}, 'AWS')) !== D.schluessel(cpu('X', {}, 'Azure')), 'gleiche CPU, anderer Cloud-Anbieter: andere Variante');
  pruefe(/cloud=unbekannt/.test(D.schluessel(cpu('X', {}, null))), 'fehlender Anbieter: unbekannt');
});

test('Anbieter und Region aus dem Setup-Teil der Joblogs', () => {
  const log = ['﻿2026-12-07T09:51:34.0521311Z Current runner version: \'2.338.2\'', '2026-12-07T09:51:34.0522Z ##[group]Runner Image Provisioner',
    '2026-12-07T09:51:34.0523Z Hosted Compute Agent', '2026-12-07T09:51:34.0524Z Version: 20261111.635', '2026-12-07T09:51:34.0525Z Region: us-east-1',
    '2026-12-07T09:51:34.0526Z Cloud: AWS', '2026-12-07T09:51:34.0527Z ##[endgroup]', '2026-12-07T09:51:34.0528Z ##[group]Operating System'].join('\n');
  pruefeGleich(JSON.stringify(D.parseSetupLog(log)), JSON.stringify({cloud: 'AWS', region: 'us-east-1'}), 'AWS us-east-1');
  pruefeGleich(D.parseSetupLog(log.replace('AWS', 'Azure').replace('us-east-1', 'southcentralus')).cloud, 'Azure', 'Azure');
  pruefeGleich(D.parseSetupLog('keine Angaben').cloud, null, 'ohne Angabe: null');
  const jobs = [{name: 'diagnose (1)', id: 11, runner_name: 'GitHub Actions 11'}, {name: 'diagnose (2)', id: 12, runner_name: 'GitHub Actions 12'}, {name: 'diagnose-bericht', id: 13}];
  const a = D.sammleAnbieter(jobs, id => { if (id === 12) throw new Error('Log abgelaufen'); return log; });
  pruefeGleich(Object.keys(a).join(','), '1,2', 'nur die Diagnose-Jobs');
  pruefe(a['1'].cloud === 'AWS' && a['1'].runner === 'GitHub Actions 11', 'Job 1 zugeordnet');
  pruefe(a['2'].cloud === null && /Log abgelaufen/.test(a['2'].fehler), 'Ausfall eines Logs: Anbieter null mit Grund, kein Abbruch');
});

test('Einordnung: Befund A, B1, B2, B3a, B3b mit belegbaren Formulierungen', () => {
  let B = D.bewerte(viele(24, i => job(i, AMD, F1, i === 5 ? F2 : F1)));
  pruefe(B.gueltig && B.befund === 'A' && /Die Zugwahl variierte auf demselben Runner/.test(B.text) && /begünstigen, zeigt dieser Befund nicht/.test(B.text), 'A: nur das Belegte');
  pruefe(!/nicht\*\* an die Maschine/.test(B.text), 'A: kein „nicht an die Maschine gebunden“');
  B = D.bewerte(viele(24, i => (i <= 12 ? job(i, AMD, F1) : job(i, INTEL, F2))));
  pruefeGleich(B.befund, 'B1', 'B1: jede Variante genau eine Zugfolge, zwei Zugfolgen insgesamt');
  pruefe(/Beobachteter Zusammenhang/.test(B.text) && /: 12 Jobs/.test(B.text) && /kein Nachweis der Ursache/.test(B.text), 'B1: beobachteter Zusammenhang mit Jobzahl je Variante');
  B = D.bewerte([...viele(23, i => job(i, AMD, F1)), job(24, INTEL, F2)]);
  pruefeGleich(B.befund, 'B1', 'B1 auch mit einer Variante aus einem Job'); pruefe(/: 1 Job;|: 1 Job\b/.test(B.text) && /schwach belegt/.test(B.text), 'B1: ein Job je Variante ausdrücklich genannt');
  B = D.bewerte(viele(24, i => (i % 2 ? job(i, AMD, F1) : job(i, AMD, F2))));
  pruefeGleich(B.befund, 'B2', 'B2: eine Variante, zwei Zugfolgen'); pruefeGleich(B.proKey[B.keys[0]].length, 2, 'B2: 2 Zugfolgen in der Variante');
  B = D.bewerte(viele(24, i => job(i, AMD, F2)));
  pruefeGleich(B.befund, 'B3a', 'B3a'); pruefe(/nicht prüfbar/.test(B.text) && /Durchlauf 2/.test(B.text), 'B3a: Maschinenhypothese nicht prüfbar, wie Lauf 3 Durchlauf 2');
  B = D.bewerte(viele(24, i => job(i, i <= 12 ? AMD : INTEL, ANDERE)));
  pruefeGleich(B.befund, 'B3b', 'B3b'); pruefe(/Alle beobachteten Varianten \(2;/.test(B.text) && /anders als in Lauf 3/.test(B.text), 'B3b: „alle beobachteten Varianten“');
});

test('Tabelle je Variante zählt beide Durchläufe (Regression: L19-Folge und Pass-Folge auf demselben Runner)', () => {
  const jobs = [job(1, AMD, F1, F2), ...viele(23, i => job(i + 1, INTEL, F2))];
  const B = D.bewerte(jobs);
  pruefeGleich(B.befund, 'A', 'Befund A');
  const key = D.schluessel(AMD);
  pruefeGleich(B.proKey[key].length, 2, 'die Variante des ungleichen Jobs spielte 2 verschiedene Zugfolgen');
  pruefeGleich(B.jobsJeKey[key], 1, 'ein Job in dieser Variante');
  const md = D.berichtMd(B, {commit: 'c'.repeat(40)});
  const z = zeile(md, 'AMD EPYC');
  pruefe(z && z.split('|').length === 6, 'Tabellenzeile hat vier Spalten (Schlüssel enthält kein „|“): ' + z);
  pruefe(z && z.split('|')[2].trim() === '1' && z.split('|')[3].trim() === '2', 'Tabellenzeile: 1 Job, 2 verschiedene Zugfolgen: ' + z);
  pruefeGleich(B.proKey[D.schluessel(INTEL)].length, 1, 'die andere Variante: 1 Zugfolge');
});

test('Entscheidung am 11. Halbzug: erste zehn wie Lauf 3, 11. Halbzug je Durchlauf', () => {
  const B = D.bewerte([job(1, AMD, F1, F2), job(2, AMD, ANDERE, SPAET), ...viele(22, i => job(i + 2, INTEL, F2))]);
  const j1 = B.jobs[0], j2 = B.jobs[1];
  pruefe(j1.d1.praefix && j1.d2.praefix && j1.d1.h11 === 'L19' && j1.d2.h11 === 'PASS', 'Lauf-3-Folgen: Präfix gleich, 11. Halbzug L19 und PASS');
  pruefe(!j2.d1.praefix && j2.d1.h11 === '–', 'Abweichung vor dem 11. Halbzug: Präfix nein, 11. Halbzug –');
  pruefe(j2.d2.praefix && j2.d2.h11 === 'L19' && D.berichtMd({...B, gueltig: true}, {commit: 'd'.repeat(40)}).includes('andere'), 'später abweichend: Präfix ja, 11. Halbzug L19, Zugfolge „andere“');
  pruefeGleich(B.ohnePraefix, 1, 'ein Lauf ohne gleiches Präfix');
  const md = D.berichtMd(B, {commit: 'e'.repeat(40)});
  pruefe(/## Entscheidung am 11\. Halbzug/.test(md) && /L19 ×2/.test(md) && /PASS ×45/.test(md), 'Zusammenfassung zählt 11. Halbzüge: ' + md.split('\n').find(l => /Läufe mit denselben/.test(l)));
  pruefe(/\| L19 \/ PASS \|/.test(md), 'Jobzeile zeigt L19 / PASS');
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
  j = ok(); j[3].cpu = {...AMD, anbieter: null, region: null}; pruefe(D.bewerte(j).gueltig, 'fehlender Anbieter macht den Lauf nicht ungültig (steht als „unbekannt“ im Bericht)');
});

test('Bericht und Kommandozeile: Verzeichnis je Job, anbieter.json, Exit 0 und 1', () => {
  const schreibe = (jobs, ohne = []) => {
    const verz = fs.mkdtempSync(path.join(os.tmpdir(), 'diag-')), anbieter = {};
    for (const j of jobs) {
      const d = path.join(verz, 'katago-diag-' + j.name); fs.mkdirSync(d);
      fs.writeFileSync(path.join(d, 'cpu.json'), JSON.stringify({...j.cpu, anbieter: undefined, region: undefined}));
      fs.writeFileSync(path.join(d, 'stufe-b-4-2-1.json'), JSON.stringify(j.l1));
      if (!ohne.includes(j.name)) fs.writeFileSync(path.join(d, 'stufe-b-4-2-2.json'), JSON.stringify(j.l2));
      anbieter[j.name] = {cloud: j.cpu.anbieter, region: j.cpu.region, runner: 'GitHub Actions ' + j.name};
    }
    fs.writeFileSync(path.join(verz, 'anbieter.json'), JSON.stringify(anbieter));
    return verz;
  };
  const jobs = viele(24, i => (i <= 12 ? job(i, AMD, F1) : job(i, INTEL, F2)));
  const lauf4 = verz => { const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'diag-aus-')); const r = spawnSync(process.execPath, [WERKZEUG, 'bericht', '--roh', verz, '--aus', aus, '--commit', 'a'.repeat(40)], {encoding: 'utf8'}); return {status: r.status, md: fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8'), j: JSON.parse(fs.readFileSync(path.join(aus, 'diagnose.json'), 'utf8'))}; };
  let r = lauf4(schreibe(jobs));
  pruefeGleich(r.status, 0, 'gültig'); pruefeGleich(r.j.befund, 'B1', 'Befund B1');
  pruefe(/\*\*Befund B1\.\*\*/.test(r.md) && /Lauf 3, Durchlauf 1/.test(r.md) && /## Je Maschinenvariante/.test(r.md), 'Bericht mit Befund, Verweis auf Lauf 3 und Tabelle je Variante');
  pruefe(/\| 1 \| Azure \| eastus \| AMD/.test(r.md) && /\| 13 \| AWS \| eastus \| Intel/.test(r.md), 'Cloud und Region aus anbieter.json je Job im Bericht');
  r = lauf4(schreibe(jobs, ['7']));
  pruefe(r.status === 1 && /KEIN URTEIL/.test(r.md) && r.j.gruende.some(g => /Job 7: Durchlauf fehlt/.test(g)), 'fehlender Durchlauf: KEIN URTEIL, Exit 1');
  const m = spawnSync(process.execPath, [WERKZEUG, 'maschine', '--aus', path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'diag-m-')), 'cpu.json')], {encoding: 'utf8'});
  pruefeGleich(m.status, 0, 'maschine läuft');
  pruefe(spawnSync(process.execPath, [WERKZEUG, 'bericht'], {encoding: 'utf8'}).status === 2, 'Bedienfehler → Exit 2');
  pruefe(spawnSync(process.execPath, [WERKZEUG, 'anbieter', '--repo', 'x/y'], {encoding: 'utf8'}).status === 2, 'anbieter ohne Lauf → Exit 2');
});

test('Workflow: 24 Jobs, beide Durchläufe nacheinander im selben Job, Anbieter aus Joblogs, Ergebnisbranch je Versuch', () => {
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/zaehlung-katago.yml'), 'utf8');
  pruefe(/options: \[vorbereiten, lauf, diagnose(, sichern)?\]/.test(w), 'Auftrag diagnose wählbar');
  pruefe(w.includes(`i: [${Array.from({length: D.SOLL_JOBS}, (_, i) => i + 1).join(', ')}]`), '24 Jobs');
  pruefe(/for d in 1 2; do\s+node auswertung\/zaehlung-katago\/lauf\.js stufe-b --nr 4 --seed 2 --durchlauf "\$d"/.test(w), 'beide Durchläufe nacheinander in einer Schleife, Stellung 4, Seed 2');
  pruefe(w.includes('diagnose.js maschine --aus roh/cpu.json'), 'Maschine wird protokolliert');
  pruefe(/diagnose-bericht:\s+needs: diagnose\s+if: always\(\) && inputs\.auftrag == 'diagnose'/.test(w), 'Berichtsjob nur für diagnose');
  pruefe(/diagnose-bericht:[\s\S]*?permissions:\s+contents: write\s+actions: read/.test(w), 'Berichtsjob darf Joblogs lesen');
  pruefe(w.includes('diagnose.js anbieter --repo "$GITHUB_REPOSITORY" --lauf "$GITHUB_RUN_ID" --versuch "$GITHUB_RUN_ATTEMPT" --aus dia/anbieter.json'), 'Anbieter und Region aus den Joblogs');
  pruefe(w.includes('name: katago-diag-${{ matrix.i }}'), 'Artefakt je Job');
  pruefeGleich((w.match(/ATTEMPT: \$\{\{ github\.run_attempt \}\}/g) || []).length, 3, 'drei Ergebnisbranch-Schritte kennen die Versuchsnummer');
  pruefe(!/zweig="ergebnisse\/zaehlung-katago-[a-z-]*\$\{LAUF\}"/.test(w), 'kein Ergebnisbranch ohne Versuchssuffix (ein Neustart überschreibt oder verwirft nichts)');
});

laufeTests('Zählung: KataGo, Diagnose der ungleichen Doppelläufe').then(ok => process.exit(ok ? 0 : 1));
