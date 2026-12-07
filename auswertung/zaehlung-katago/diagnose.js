// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Diagnose der ungleichen Doppelläufe in Lauf 3 der KataGo-Messung (docs/zaehlung-katago-diagnose-vorabfestlegung.md).

   Fall: Stufe B, Stellung 4 (41|312), Seed 2. In Lauf 3 (Versuch 1) spielten die beiden Durchläufe (zwei Jobs, einer auf AWS,
   einer auf Azure) verschiedene Zugfolgen. Die Diagnose lässt den Fall in N Jobs je zweimal nacheinander laufen (derselbe
   Job, dieselbe Maschine), protokolliert je Job die Maschine, ordnet Cloud-Anbieter und Region aus den Joblogs zu und ordnet
   das Ergebnis mechanisch nach §5 der Vorabfestlegung ein.

   Aufruf (nur in GitHub Actions, nach Go):
     node auswertung/zaehlung-katago/diagnose.js maschine --aus <datei>
     node auswertung/zaehlung-katago/diagnose.js anbieter --repo <o/r> --lauf <id> --versuch <n> --aus <datei>
     node auswertung/zaehlung-katago/diagnose.js bericht --roh <verz mit einem Unterverz. je Job> --aus <verz> --commit <40-hex>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');

const NR = 4, SEED = 'zaehlung-katago-29300018', SOLL_JOBS = 24, MERKMALE = ['fma', 'avx2', 'avx512f'];
/* Zugfolgen aus Lauf 3, Versuch 1 (Actions-Lauf 47793883745, Ergebnisbranch ergebnisse/zaehlung-katago-lauf3):
   Durchlauf 1 lief auf AWS (us-east-1), Durchlauf 2 auf Azure (southcentralus) */
const REF = {
  'Lauf 3, Durchlauf 1': 'F1 E1 G1 E2 B18 C19 A19 C18 A18 B19 L19 D1 PASS PASS',
  'Lauf 3, Durchlauf 2': 'F1 E1 G1 E2 B18 C19 A19 C18 A18 B19 PASS PASS',
};
const PRAEFIX = REF['Lauf 3, Durchlauf 1'].split(' ').slice(0, 10);   /* die ersten zehn Halbzüge, in beiden gleich */
const DMI = ['sys_vendor', 'product_name', 'bios_vendor', 'chassis_asset_tag'];

/* ── Maschine ── */
function leseDmi() {
  const d = {};
  for (const k of DMI) { try { d[k] = fs.readFileSync('/sys/class/dmi/id/' + k, 'utf8').trim(); } catch (e) { d[k] = null; } }
  return d;
}
function maschine(cpuinfo = fs.readFileSync('/proc/cpuinfo', 'utf8'), umg = process.env, dmi = leseDmi()) {
  const modell = (/^model name\s*:\s*(.+)$/m.exec(cpuinfo) || [])[1] || null;
  const flags = new Set(((/^flags\s*:\s*(.+)$/m.exec(cpuinfo) || [])[1] || '').split(/\s+/));
  const merkmale = Object.fromEntries(MERKMALE.map(m => [m, flags.has(m)]));
  let glibc = null; try { glibc = process.report.getReport().header.glibcVersionRuntime || null; } catch (e) { /* ohne Bericht */ }
  return {modell, merkmale, kerne: (cpuinfo.match(/^processor\s*:/gm) || []).length, glibc, kernel: os.release(), node: process.version,
    runner: umg.RUNNER_NAME || null, abbild: umg.ImageVersion || null, dmi};
}
/* Anbieter und Region stehen im Setup-Teil des Joblogs („Runner Image Provisioner“ → „Hosted Compute Agent“ mit
   „Region:“ und „Cloud:“), nicht im Job selbst; sie werden im Berichtsjob aus den Logs gelesen. */
function parseSetupLog(text) {
  const kopf = String(text).split('\n').slice(0, 80).join('\n');
  const cloud = (/Cloud: ([A-Za-z][A-Za-z0-9 ._-]*)/.exec(kopf) || [])[1] || null;
  const region = (/Region: ([A-Za-z0-9._-]+)/.exec(kopf) || [])[1] || null;
  return {cloud: cloud && cloud.trim(), region};
}
/* jobs: Antwort der Jobs-API; logFn(jobId) liefert den Logtext (oder wirft) */
function sammleAnbieter(jobs, logFn) {
  const aus = {};
  for (const j of jobs) {
    const m = /^diagnose \((\d+)\)$/.exec(j.name); if (!m) continue;
    try { aus[m[1]] = {...parseSetupLog(logFn(j.id)), runner: j.runner_name || null}; }
    catch (e) { aus[m[1]] = {cloud: null, region: null, runner: j.runner_name || null, fehler: String(e.message || e).slice(0, 120)}; }
  }
  return aus;
}
function anbieterAusGh(repo, lauf, versuch) {
  const gh = a => { const r = spawnSync('gh', ['api', ...a], {encoding: 'utf8', maxBuffer: 256 * 1024 * 1024}); if (r.status !== 0) throw new Error((r.stderr || 'gh api fehlgeschlagen').slice(0, 200)); return r.stdout; };
  const jobs = [];
  for (let seite = 1; seite <= 5; seite++) {
    const s = JSON.parse(gh([`repos/${repo}/actions/runs/${lauf}/attempts/${versuch}/jobs?per_page=100&page=${seite}`])).jobs;
    jobs.push(...s); if (s.length < 100) break;
  }
  return sammleAnbieter(jobs, id => gh([`repos/${repo}/actions/jobs/${id}/logs`]));
}
const schluessel = m => `${m.modell}|${MERKMALE.map(k => k + '=' + (m.merkmale[k] ? 1 : 0)).join(',')}|glibc=${m.glibc}|cloud=${m.anbieter || 'unbekannt'}`;

/* ── Bewertung (§5) ── */
const folge = l => l.zuege.join(' ');
const durchlauf = l => ({folge: folge(l), praefix: PRAEFIX.every((z, i) => l.zuege[i] === z), h11: l.zuege[10] === undefined ? '–' : l.zuege[10]});
const zaehle = a => { const z = {}; for (const x of a) z[x] = (z[x] || 0) + 1; return Object.entries(z).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} ×${n}`).join(', ') || '–'; };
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
    const d1 = durchlauf(j.l1), d2 = durchlauf(j.l2);
    je.push({name: j.name, cpu: j.cpu, key: schluessel(j.cpu), f1: d1.folge, f2: d2.folge, d1, d2, gleich: d1.folge === d2.folge});
  }
  if (gruende.length) return {gueltig: false, gruende, jobs: je, befund: null};
  const ungleich = je.filter(j => !j.gleich);
  const folgen = [...new Set(je.flatMap(j => [j.f1, j.f2]))];
  const keys = [...new Set(je.map(j => j.key))];
  /* je Maschinenvariante: Jobs und alle gespielten Zugfolgen (beider Durchläufe) */
  const proKey = Object.fromEntries(keys.map(k => [k, [...new Set(je.filter(j => j.key === k).flatMap(j => [j.f1, j.f2]))]]));
  const jobsJeKey = Object.fromEntries(keys.map(k => [k, je.filter(j => j.key === k).length]));
  const h11 = Object.fromEntries(keys.map(k => [k, zaehle(je.filter(j => j.key === k).flatMap(j => [j.d1, j.d2]).filter(d => d.praefix).map(d => d.h11))]));
  const h11Gesamt = zaehle(je.flatMap(j => [j.d1, j.d2]).filter(d => d.praefix).map(d => d.h11));
  const ohnePraefix = je.flatMap(j => [j.d1, j.d2]).filter(d => !d.praefix).length;
  const name = k => k.split('|').filter(x => /^cloud=|glibc=/.test(x) === false)[0] + ' (' + (/cloud=([^|]+)/.exec(k) || [])[1] + ')';
  const liste = ks => ks.map(k => `${name(k)}: ${jobsJeKey[k]} Job${jobsJeKey[k] === 1 ? '' : 's'}`).join('; ');
  let befund, text;
  if (ungleich.length) {
    befund = 'A';
    text = `In ${ungleich.length} von ${je.length} Jobs unterscheiden sich die beiden Durchläufe, die nacheinander auf demselben Runner liefen (Jobs ${ungleich.map(j => j.name).join(', ')}): Die Zugwahl variierte auf demselben Runner. Ob bestimmte Umgebungen solche Abweichungen begünstigen, zeigt dieser Befund nicht.`;
  } else if (folgen.length === 1) {
    befund = keys.length >= 2 ? 'B3b' : 'B3a';
    const wie = folgen[0] === REF['Lauf 3, Durchlauf 1'] ? 'wie Lauf 3, Durchlauf 1' : folgen[0] === REF['Lauf 3, Durchlauf 2'] ? 'wie Lauf 3, Durchlauf 2' : 'anders als in Lauf 3';
    text = keys.length >= 2
      ? `Alle beobachteten Varianten (${keys.length}; ${liste(keys)}) spielten dieselbe Zugfolge (${wie}). Der Unterschied aus Lauf 3 ließ sich nicht reproduzieren; das schließt eine Wirkung nicht beobachteter Varianten oder ein seltenes Ereignis nicht aus.`
      : `Alle ${je.length} Jobs (eine beobachtete Variante: ${liste(keys)}) spielten dieselbe Zugfolge (${wie}). Der Unterschied aus Lauf 3 ließ sich nicht reproduzieren; ob die Variante eine Rolle spielt, ist mit nur einer Variante nicht prüfbar.`;
  } else if (keys.length >= 2 && keys.every(k => proKey[k].length === 1)) {
    befund = 'B1';
    text = `Beobachteter Zusammenhang: Innerhalb jedes Jobs gleich, ${folgen.length} verschiedene Zugfolgen insgesamt, und jede der ${keys.length} beobachteten Varianten spielte genau eine (${liste(keys)}). Das ist ein Zusammenhang in diesen Daten, kein Nachweis der Ursache; bei einer Variante mit nur einem Job ist „genau eine Zugfolge“ schwach belegt.`;
  } else {
    befund = 'B2';
    text = `Innerhalb jedes Jobs gleich, aber ${folgen.length} verschiedene Zugfolgen insgesamt, und mindestens eine beobachtete Variante spielte mehrere (${liste(keys)}): Die Variante allein erklärt die Unterschiede nicht.`;
  }
  return {gueltig: true, gruende, jobs: je, befund, text, folgen, keys, proKey, jobsJeKey, h11, h11Gesamt, ohnePraefix};
}
const marke = f => Object.entries(REF).find(([, v]) => v === f)?.[0] || 'andere';
/* der Schlüssel enthält „|“ und würde die Markdown-Tabelle teilen */
const kurz = k => k.replace(/\|glibc=[^|]*/, '').replace(/\|/g, ' · ');
function berichtMd(B, kopf) {
  const z = ['# Diagnose der ungleichen Doppelläufe (KataGo, 41|312, Seed 2)', '',
    'Vorabfestlegung: docs/zaehlung-katago-diagnose-vorabfestlegung.md. Gilt nur für diesen Fall, dieses Netz und den Pool der Actions-Runner zum Zeitpunkt des Laufs.',
    `Commit ${kopf.commit}.`, '', B.gueltig ? '**Gültig.**' : `**KEIN URTEIL.** ${B.gruende.join(' | ')}`, ''];
  if (B.gueltig) z.push(`**Befund ${B.befund}.** ${B.text}`, '');
  z.push('| Job | Cloud | Region | CPU | FMA | AVX2 | AVX-512 | glibc | beide Durchläufe gleich | Zugfolge D1 | Zugfolge D2 | erste 10 wie Lauf 3 (D1/D2) | 11. Halbzug (D1/D2) |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const j of B.jobs) z.push(`| ${j.name} | ${j.cpu.anbieter || 'unbekannt'} | ${j.cpu.region || '–'} | ${j.cpu.modell} | ${j.cpu.merkmale.fma ? 'ja' : 'nein'} | ${j.cpu.merkmale.avx2 ? 'ja' : 'nein'} | ${j.cpu.merkmale.avx512f ? 'ja' : 'nein'} | ${j.cpu.glibc} | ${j.gleich ? 'ja' : '**nein**'} | ${marke(j.f1)} | ${marke(j.f2)} | ${j.d1.praefix ? 'ja' : 'nein'} / ${j.d2.praefix ? 'ja' : 'nein'} | ${j.d1.h11} / ${j.d2.h11} |`);
  if (B.keys) {
    z.push('', '## Je Maschinenvariante', '', 'Gezählt werden die Zugfolgen beider Durchläufe aller Jobs der Variante.', '',
      '| Variante (CPU, Merkmale, Cloud) | Jobs | verschiedene Zugfolgen | 11. Halbzug (nur Läufe mit gleichen ersten zehn) |', '|---|---:|---:|---|');
    for (const k of B.keys) z.push(`| ${kurz(k)} | ${B.jobsJeKey[k]} | ${B.proKey[k].length} | ${B.h11[k]} |`);
    z.push('', '## Entscheidung am 11. Halbzug', '',
      `Läufe mit denselben ersten zehn Halbzügen wie in Lauf 3: ${B.jobs.length * 2 - B.ohnePraefix} von ${B.jobs.length * 2}; 11. Halbzug dort: ${B.h11Gesamt}. In Lauf 3 spielte Durchlauf 1 L19, Durchlauf 2 Pass.`,
      '', 'Verschiedene Zugfolgen insgesamt:', ...B.folgen.map(f => `- ${marke(f)}: ${f}`));
  }
  return z.join('\n') + '\n';
}
function ladeJobs(verz) {
  const lies = p => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null);
  const anbieter = lies(path.join(verz, 'anbieter.json')) || {};
  return fs.readdirSync(verz).filter(d => fs.statSync(path.join(verz, d)).isDirectory()).sort((a, b) => a.localeCompare(b, 'en', {numeric: true}))
    .map(d => {
      const name = d.replace(/^katago-diag-/, ''), cpu = lies(path.join(verz, d, 'cpu.json')), a = anbieter[name] || {};
      if (cpu) { cpu.anbieter = a.cloud || null; cpu.region = a.region || null; }
      return {name, cpu, l1: lies(path.join(verz, d, `stufe-b-${NR}-2-1.json`)), l2: lies(path.join(verz, d, `stufe-b-${NR}-2-2.json`))};
    });
}

function main() {
  const a = process.argv.slice(2), befehl = a.shift(), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(aus|roh|commit|repo|lauf|versuch)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (befehl === 'maschine') {
    if (!o.aus) { console.error('Aufruf: maschine --aus datei'); process.exit(2); }
    fs.mkdirSync(path.dirname(o.aus), {recursive: true});
    fs.writeFileSync(o.aus, JSON.stringify(maschine()) + '\n'); console.log(fs.readFileSync(o.aus, 'utf8')); return;
  }
  if (befehl === 'anbieter') {
    if (!o.repo || !/^\d+$/.test(o.lauf || '') || !/^\d+$/.test(o.versuch || '') || !o.aus) { console.error('Aufruf: anbieter --repo o/r --lauf id --versuch n --aus datei'); process.exit(2); }
    let aus; try { aus = anbieterAusGh(o.repo, o.lauf, o.versuch); } catch (e) { console.error('Anbieter nicht lesbar: ' + e.message); aus = {}; }
    fs.mkdirSync(path.dirname(o.aus), {recursive: true});
    fs.writeFileSync(o.aus, JSON.stringify(aus, null, 1) + '\n'); console.log(`${Object.keys(aus).length} Jobs mit Anbieter und Region`); return;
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
  console.error('Befehl: maschine, anbieter oder bericht'); process.exit(2);
}

if (require.main === module) main();
module.exports = {maschine, parseSetupLog, sammleAnbieter, schluessel, bewerte, berichtMd, ladeJobs, REF, PRAEFIX, NR, SEED, SOLL_JOBS};
