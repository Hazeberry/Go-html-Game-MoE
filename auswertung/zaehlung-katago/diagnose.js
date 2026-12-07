// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Diagnose der ungleichen Doppelläufe in Lauf 3 der KataGo-Messung (docs/zaehlung-katago-diagnose-vorabfestlegung.md).

   Fall: Stufe B, Stellung 4 (41|312), Seed 2. In Lauf 3 spielten die beiden Durchläufe (zwei Jobs, vermutlich zwei Maschinen)
   verschiedene Zugfolgen. Die Diagnose lässt den Fall in N Jobs je zweimal nacheinander laufen (derselbe Job, dieselbe
   Maschine), protokolliert je Job die Maschine und ordnet das Ergebnis mechanisch nach §5 der Vorabfestlegung ein.

   Aufruf (nur in GitHub Actions, nach Go):
     node auswertung/zaehlung-katago/diagnose.js maschine --aus <datei>
     node auswertung/zaehlung-katago/diagnose.js bericht --roh <verz mit einem Unterverz. je Job> --aus <verz> --commit <40-hex>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');

const NR = 4, SEED = 'zaehlung-katago-29300018', SOLL_JOBS = 24, MERKMALE = ['fma', 'avx2', 'avx512f'];
/* Zugfolgen aus Lauf 3 (Actions-Lauf 47793883745, Artefakte katago-b-4-2-1 und katago-b-4-2-2) */
const REF = {
  'Lauf 3, Durchlauf 1': 'F1 E1 G1 E2 B18 C19 A19 C18 A18 B19 L19 D1 PASS PASS',
  'Lauf 3, Durchlauf 2': 'F1 E1 G1 E2 B18 C19 A19 C18 A18 B19 PASS PASS',
};

/* ── Maschine ── */
function maschine(cpuinfo = fs.readFileSync('/proc/cpuinfo', 'utf8'), umg = process.env) {
  const modell = (/^model name\s*:\s*(.+)$/m.exec(cpuinfo) || [])[1] || null;
  const flags = new Set(((/^flags\s*:\s*(.+)$/m.exec(cpuinfo) || [])[1] || '').split(/\s+/));
  const merkmale = Object.fromEntries(MERKMALE.map(m => [m, flags.has(m)]));
  let glibc = null; try { glibc = process.report.getReport().header.glibcVersionRuntime || null; } catch (e) { /* ohne Bericht */ }
  return {modell, merkmale, kerne: (cpuinfo.match(/^processor\s*:/gm) || []).length, glibc, kernel: os.release(), node: process.version,
    runner: umg.RUNNER_NAME || null, abbild: umg.ImageVersion || null};
}
const schluessel = m => `${m.modell}|${MERKMALE.map(k => k + '=' + (m.merkmale[k] ? 1 : 0)).join(',')}|glibc=${m.glibc}`;

/* ── Bewertung (§5) ── */
const folge = l => l.zuege.join(' ');
function bewerte(jobs, soll = SOLL_JOBS) {
  const gruende = [];
  if (jobs.length !== soll) gruende.push(`${jobs.length} Jobs statt ${soll}`);
  const je = [];
  for (const j of jobs) {
    const wo = `Job ${j.name}`;
    if (!j.cpu || !j.cpu.modell) { gruende.push(`${wo}: Maschine nicht protokolliert`); continue; }
    if (!j.l1 || !j.l2) { gruende.push(`${wo}: Durchlauf fehlt`); continue; }
    let ok = true;
    for (const [d, l] of [[1, j.l1], [2, j.l2]]) {
      if (l.nr !== NR || l.seed !== SEED || l.durchlauf !== d || !/\|41\|312$/.test(l.schluessel)) { gruende.push(`${wo}, Durchlauf ${d}: falsche Einheit`); ok = false; }
      if (l.fehler) { gruende.push(`${wo}, Durchlauf ${d}: technischer Ausfall: ${l.fehler}`); ok = false; }
      else if (l.zuggrenze) { gruende.push(`${wo}, Durchlauf ${d}: Zuggrenze`); ok = false; }
    }
    if (!ok) continue;
    je.push({name: j.name, cpu: j.cpu, key: schluessel(j.cpu), f1: folge(j.l1), f2: folge(j.l2), gleich: folge(j.l1) === folge(j.l2)});
  }
  if (gruende.length) return {gueltig: false, gruende, jobs: je, befund: null};
  const ungleich = je.filter(j => !j.gleich);
  const folgen = [...new Set(je.flatMap(j => [j.f1, j.f2]))];
  const keys = [...new Set(je.map(j => j.key))];
  const proKey = Object.fromEntries(keys.map(k => [k, [...new Set(je.filter(j => j.key === k).map(j => j.f1))]]));
  let befund, text;
  if (ungleich.length) {
    befund = 'A';
    text = `In ${ungleich.length} von ${je.length} Jobs unterscheiden sich die beiden Durchläufe, obwohl sie nacheinander auf derselben Maschine liefen: Der Unterschied ist **nicht** an die Maschine gebunden (Jobs ${ungleich.map(j => j.name).join(', ')}).`;
  } else if (folgen.length === 1) {
    befund = keys.length >= 2 ? 'B3b' : 'B3a';
    text = `Alle ${je.length} Jobs spielten dieselbe Zugfolge (${folgen[0] === REF['Lauf 3, Durchlauf 1'] ? 'wie Lauf 3, Durchlauf 1' : folgen[0] === REF['Lauf 3, Durchlauf 2'] ? 'wie Lauf 3, Durchlauf 2' : 'anders als in Lauf 3'}). Der Unterschied aus Lauf 3 ließ sich **nicht** reproduzieren. ` +
      (keys.length >= 2 ? `Es kamen ${keys.length} Maschinenvarianten vor; das CPU-Modell wirkte in diesem Fall nicht.` : 'Es kam nur eine Maschinenvariante vor; die Maschinenhypothese ist damit **nicht prüfbar**.');
  } else if (keys.length >= 2 && keys.every(k => proKey[k].length === 1)) {
    befund = 'B1';
    text = `Innerhalb jedes Jobs gleich, aber ${folgen.length} verschiedene Zugfolgen insgesamt, und jede der ${keys.length} Maschinenvarianten spielte genau eine: Das Ergebnis hängt von der Maschinenvariante ab.`;
  } else {
    befund = 'B2';
    text = `Innerhalb jedes Jobs gleich, aber ${folgen.length} verschiedene Zugfolgen insgesamt, und mindestens eine Maschinenvariante spielte mehr als eine: Die Maschinenvariante allein erklärt es nicht.`;
  }
  return {gueltig: true, gruende, jobs: je, befund, text, folgen, keys, proKey};
}
const marke = f => Object.entries(REF).find(([, v]) => v === f)?.[0] || 'andere';
function berichtMd(B, kopf) {
  const z = ['# Diagnose der ungleichen Doppelläufe (KataGo, 41|312, Seed 2)', '',
    'Vorabfestlegung: docs/zaehlung-katago-diagnose-vorabfestlegung.md. Gilt nur für diesen Fall, dieses Netz und den Pool der Actions-Runner zum Zeitpunkt des Laufs.',
    `Commit ${kopf.commit}.`, '', B.gueltig ? '**Gültig.**' : `**KEIN URTEIL.** ${B.gruende.join(' | ')}`, ''];
  if (B.gueltig) z.push(`**Befund ${B.befund}.** ${B.text}`, '');
  z.push('| Job | CPU | FMA | AVX2 | AVX-512 | glibc | beide Durchläufe gleich | Zugfolge Durchlauf 1 | Zugfolge Durchlauf 2 |', '|---|---|---|---|---|---|---|---|---|');
  for (const j of B.jobs) z.push(`| ${j.name} | ${j.cpu.modell} | ${j.cpu.merkmale.fma ? 'ja' : 'nein'} | ${j.cpu.merkmale.avx2 ? 'ja' : 'nein'} | ${j.cpu.merkmale.avx512f ? 'ja' : 'nein'} | ${j.cpu.glibc} | ${j.gleich ? 'ja' : '**nein**'} | ${marke(j.f1)} | ${marke(j.f2)} |`);
  if (B.keys) {
    z.push('', '## Je Maschinenvariante', '', '| Variante | Jobs | verschiedene Zugfolgen |', '|---|---:|---:|');
    for (const k of B.keys) z.push(`| ${k} | ${B.jobs.filter(j => j.key === k).length} | ${B.proKey[k].length} |`);
    z.push('', 'Verschiedene Zugfolgen insgesamt:', ...B.folgen.map(f => `- ${marke(f)}: ${f}`));
  }
  return z.join('\n') + '\n';
}
function ladeJobs(verz) {
  const lies = p => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null);
  return fs.readdirSync(verz).filter(d => fs.statSync(path.join(verz, d)).isDirectory()).sort((a, b) => a.localeCompare(b, 'en', {numeric: true}))
    .map(d => ({name: d.replace(/^katago-diag-/, ''), cpu: lies(path.join(verz, d, 'cpu.json')),
      l1: lies(path.join(verz, d, `stufe-b-${NR}-2-1.json`)), l2: lies(path.join(verz, d, `stufe-b-${NR}-2-2.json`))}));
}

function main() {
  const a = process.argv.slice(2), befehl = a.shift(), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(aus|roh|commit)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (befehl === 'maschine') {
    if (!o.aus) { console.error('Aufruf: maschine --aus datei'); process.exit(2); }
    fs.mkdirSync(path.dirname(o.aus), {recursive: true});
    fs.writeFileSync(o.aus, JSON.stringify(maschine()) + '\n'); console.log(fs.readFileSync(o.aus, 'utf8')); return;
  }
  if (befehl === 'bericht') {
    if (!o.roh || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf: bericht --roh verz --aus verz --commit <40-hex>'); process.exit(2); }
    const B = bewerte(ladeJobs(o.roh));
    fs.mkdirSync(o.aus, {recursive: true});
    fs.writeFileSync(path.join(o.aus, 'diagnose.json'), JSON.stringify({commit: o.commit, ...B}, null, 1) + '\n');
    const md = berichtMd(B, {commit: o.commit});
    fs.writeFileSync(path.join(o.aus, 'bericht.md'), md); console.log(md);
    process.exit(B.gueltig ? 0 : 1);
  }
  console.error('Befehl: maschine oder bericht'); process.exit(2);
}

if (require.main === module) main();
module.exports = {maschine, schluessel, bewerte, berichtMd, ladeJobs, REF, NR, SEED, SOLL_JOBS};
