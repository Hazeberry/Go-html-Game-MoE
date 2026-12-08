// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Sicherung eines Versuchs eines Actions-Laufs der KataGo-Messung (docs/zaehlung-katago-diagnose-vorabfestlegung.md §10).

   Anlass: Versuch 2 von Lauf 3 (Actions-Lauf 47793883745) war gültig, sein Ergebnisbranch wurde aber abgelehnt (der Name
   enthielt nur die Laufnummer). Die Sicherung legt je Versuch getrennt ab: Metadaten (Lauf, Versuch, Jobs mit Runner, Cloud
   und Region), alle Joblogs, die Rohdaten aus den Artefakten dieses Versuchs (Prüfsumme gegen den Digest der Actions-API,
   Entstehungszeit im Zeitfenster des Versuchs) und den mit lauf.js bericht neu erzeugten Bericht.

   Aufruf (nur in GitHub Actions, nach Go):
     node auswertung/zaehlung-katago/sichern.js --repo <o/r> --lauf <id> --versuch <n> --aus <verz>
   Schreibt <verz>/ziel.json ({zweig, ziel}) für den Ergebnisbranch. Exit 0 vollständig, 1 unvollständig (alles Vorhandene wird
   trotzdem abgelegt), 2 Bedienfehler. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const {spawnSync} = require('child_process');
const Dg = require('./diagnose.js');
const {ghApi} = require('./gh.js');

const WORKFLOW = '.github/workflows/zaehlung-katago.yml';
/* altes Verfahren (Lauf 3): je Durchlauf ein Job, 16 Stufe-B-Artefakte; neues Verfahren (Nachtrag „Verfahren der Doppelläufe“):
   beide Durchläufe in einem Job, 8 Stufe-B-Artefakte */
const A_NAMEN = Array.from({length: 14}, (_, i) => `katago-a-${i}`);
const ERWARTET = [...A_NAMEN, ...[4, 5].flatMap(n => [0, 1, 2, 3].flatMap(s => [1, 2].map(d => `katago-b-${n}-${s}-${d}`)))];
const ERWARTET_NEU = [...A_NAMEN, ...[4, 5].flatMap(n => [0, 1, 2, 3].map(s => `katago-b-${n}-${s}`))];
const verfahrenVon = artefakte => (artefakte.some(a => /^katago-b-\d+-\d+-\d+$/.test(a.name)) ? 'alt' : 'neu');
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const dateiName = (name, id) => `${name.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^_+|_+$/g, '')}-${id}.log.txt`;

/* Fenster, in dem Artefakte dieses Versuchs entstanden sein müssen */
const fenster = vm => [Date.parse(vm.run_started_at), Date.parse(vm.updated_at) + 60000];
function pruefeVersuch(lauf, vm) {
  const p = [];
  if (vm.path !== WORKFLOW) p.push(`Lauf gehört zu ${vm.path}`);
  if (vm.event !== 'workflow_dispatch') p.push(`Ereignis ${vm.event}`);
  if (vm.status !== 'completed') p.push(`Versuch nicht abgeschlossen (${vm.status})`);
  if (!/· lauf$/.test(vm.display_title || '')) p.push(`kein Messlauf (${vm.display_title})`);
  if (String(vm.id) !== String(lauf)) p.push(`Lauf-ID ${vm.id} statt ${lauf}`);
  return p;
}
function waehleArtefakte(artefakte, vm) {
  const probleme = [], [von, bis] = fenster(vm), gewaehlt = [];
  const verfahren = verfahrenVon(artefakte.filter(a => /^katago-(a|b)-/.test(a.name) && !a.expired)), erwartet = verfahren === 'alt' ? ERWARTET : ERWARTET_NEU;
  const soll = new Set(erwartet);
  for (const a of artefakte.filter(x => /^katago-(a|b)-/.test(x.name))) {
    if (a.expired) { probleme.push(`${a.name}: abgelaufen`); continue; }
    const t = Date.parse(a.created_at);
    if (!(t >= von && t <= bis)) { probleme.push(`${a.name}: nicht in diesem Versuch entstanden (${a.created_at})`); continue; }
    if (!soll.has(a.name)) { probleme.push(`${a.name}: unerwartetes Artefakt`); continue; }
    if (gewaehlt.some(g => g.name === a.name)) { probleme.push(`${a.name}: doppelt`); continue; }
    gewaehlt.push(a);
  }
  for (const n of erwartet) if (!gewaehlt.some(g => g.name === n)) probleme.push(`${n}: fehlt für diesen Versuch`);
  return {gewaehlt, probleme, verfahren};
}

/* io: json(pfad) → Objekt, seiten(pfad, feld) → Liste, text(pfad) → Text, binaer(pfad) → Buffer,
   entpacke(buffer, verz), bericht(roh, aus, commit, netz) → Exit-Code, tar(roh, datei) */
function sichere(opt, io) {
  const {repo, lauf, versuch, aus} = opt, R = `repos/${repo}/actions`, probleme = [];
  fs.mkdirSync(path.join(aus, 'metadaten'), {recursive: true});
  const schreibe = (n, o) => fs.writeFileSync(path.join(aus, 'metadaten', n), JSON.stringify(o, null, 1) + '\n');
  const vm = io.json(`${R}/runs/${lauf}/attempts/${versuch}`);
  const meta = {run_id: vm.id, run_number: vm.run_number, run_attempt: vm.run_attempt, head_sha: vm.head_sha, event: vm.event, path: vm.path,
    display_title: vm.display_title, status: vm.status, conclusion: vm.conclusion, run_started_at: vm.run_started_at, updated_at: vm.updated_at,
    triggering_actor: vm.triggering_actor && vm.triggering_actor.login};
  schreibe('versuch.json', meta);
  /* blockierend = alles, was den Bericht aus den Rohdaten unzulässig macht; Joblog-Probleme blockieren ihn nicht (er braucht nur die Rohdaten) */
  const blockierend = [...pruefeVersuch(lauf, vm)];
  if (vm.run_attempt !== Number(versuch)) blockierend.push(`Versuch ${vm.run_attempt} statt ${versuch}`);
  probleme.push(...blockierend);

  /* Jobs und Joblogs */
  const jobs = io.seiten(`${R}/runs/${lauf}/attempts/${versuch}/jobs`, 'jobs');
  fs.mkdirSync(path.join(aus, 'joblogs'), {recursive: true});
  const uebersicht = [];
  for (const j of jobs) {
    let angaben = {cloud: null, region: null}, fehler = null, hinweis = null;
    if (j.conclusion === 'skipped') hinweis = 'übersprungen, kein Joblog vorhanden';   /* übersprungene Jobs haben nie ein Log */
    else {
      try {
        const log = io.text(`${R}/jobs/${j.id}/logs`);
        fs.writeFileSync(path.join(aus, 'joblogs', dateiName(j.name, j.id)), log);
        angaben = Dg.parseSetupLog(log);
      } catch (e) { fehler = String(e.message || e).slice(0, 160); probleme.push(`Joblog ${j.name} (${j.id}): ${fehler}`); }
    }
    uebersicht.push({id: j.id, name: j.name, status: j.status, conclusion: j.conclusion, runner_name: j.runner_name, runner_id: j.runner_id,
      run_attempt: j.run_attempt, started_at: j.started_at, completed_at: j.completed_at, cloud: angaben.cloud, region: angaben.region,
      joblog: fehler || hinweis ? null : dateiName(j.name, j.id), fehler, hinweis});
  }
  schreibe('jobs.json', uebersicht);
  if (!uebersicht.length) probleme.push('keine Jobs');

  /* Artefakte dieses Versuchs */
  const alle = io.seiten(`${R}/runs/${lauf}/artifacts`, 'artifacts');
  const {gewaehlt, probleme: ap, verfahren} = waehleArtefakte(alle, vm);
  probleme.push(...ap); blockierend.push(...ap);
  const roh = path.join(aus, 'roh'); fs.mkdirSync(roh, {recursive: true});
  const artefakte = [];
  for (const a of gewaehlt) {
    const zip = io.binaer(`${R}/artifacts/${a.id}/zip`), ist = 'sha256:' + sha256(zip);
    const ok = ist === a.digest;
    if (!ok) { probleme.push(`${a.name}: Prüfsumme ${ist} statt ${a.digest}`); blockierend.push('Prüfsumme'); }
    else io.entpacke(zip, roh);
    artefakte.push({id: a.id, name: a.name, created_at: a.created_at, digest: a.digest, geprueft: ok});
  }
  schreibe('artefakte.json', {alle_im_lauf: alle.map(a => ({id: a.id, name: a.name, created_at: a.created_at, expired: a.expired})), gesichert: artefakte});

  /* Bericht aus den gesicherten Rohdaten, mit der Prüfung des Messlaufs (lauf.js bericht) */
  let berichtExit = null;
  if (!blockierend.length) {
    berichtExit = io.bericht(roh, aus, vm.head_sha, opt.netz, verfahren);
    if (berichtExit !== 0) probleme.push(`lauf.js bericht: Exit ${berichtExit} (Bericht ungültig oder fehlgeschlagen; er wird trotzdem abgelegt)`);
  } else probleme.push('Bericht nicht erzeugt (Versuch oder Rohdaten nicht in Ordnung)');
  io.tar(roh, path.join(aus, 'rohdaten.tar.gz')); fs.rmSync(roh, {recursive: true, force: true});

  const zweig = `ergebnisse/zaehlung-katago-lauf${vm.run_number}-v${vm.run_attempt}`, ziel = `docs/daten/zaehlung-katago/lauf${vm.run_number}-v${vm.run_attempt}`;
  fs.writeFileSync(path.join(aus, 'ziel.json'), JSON.stringify({zweig, ziel}) + '\n');
  const md = ['# Sicherung eines Versuchs der KataGo-Messung', '',
    `Verfahren der Doppelläufe (aus den Artefaktnamen erkannt): ${verfahren === 'alt' ? 'alt (getrennte Jobs)' : 'neu (im selben Job)'}.`, '',
    `Actions-Lauf ${vm.id} (Lauf ${vm.run_number}), **Versuch ${vm.run_attempt}**, Commit ${vm.head_sha}. Gestartet ${vm.run_started_at} von ${meta.triggering_actor}; Ergebnis des Versuchs: ${vm.conclusion}.`, '',
    probleme.length ? `**UNVOLLSTÄNDIG.** ${probleme.join(' | ')}` : `**Vollständig.** ${uebersicht.length} Jobs mit Joblog, ${artefakte.length} Artefakte mit geprüfter SHA-256, Bericht neu erzeugt (Exit 0).`, '',
    '| Job | Runner | Cloud | Region | Ergebnis |', '|---|---|---|---|---|',
    ...uebersicht.map(j => `| ${j.name} | ${j.runner_name} | ${j.cloud || '–'} | ${j.region || '–'} | ${j.conclusion}${j.hinweis ? ' (' + j.hinweis + ')' : ''} |`), ''].join('\n');
  fs.writeFileSync(path.join(aus, 'sicherung.md'), md);
  return {probleme, meta, uebersicht, artefakte, zweig, ziel};
}

/* ── echte Ein-/Ausgabe über gh, unzip, tar, lauf.js ── */
const gh = (a, enc) => ghApi(a, enc);
const echt = {
  json: p => JSON.parse(gh([p], 'utf8')),
  text: p => gh([p], 'utf8'),
  binaer: p => gh([p]),
  seiten: (p, feld) => { const l = []; for (let s = 1; s <= 20; s++) { const r = JSON.parse(gh([`${p}?per_page=100&page=${s}`], 'utf8'))[feld]; l.push(...r); if (r.length < 100) break; } return l; },
  entpacke: (zip, verz) => { const t = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sichern-')), 'a.zip'); fs.writeFileSync(t, zip); const r = spawnSync('unzip', ['-q', '-o', t, '-d', verz]); if (r.status !== 0) throw new Error('unzip fehlgeschlagen'); },
  tar: (verz, datei) => { const r = spawnSync('tar', ['-czf', datei, '-C', path.dirname(verz), path.basename(verz)]); if (r.status !== 0) throw new Error('tar fehlgeschlagen'); },
  bericht: (roh, aus, commit, netz, verfahren) => spawnSync(process.execPath, [path.join(__dirname, 'lauf.js'), 'bericht', '--roh', roh, '--aus', aus, '--commit', commit, '--verfahren', verfahren || 'neu', ...(netz ? ['--netz', netz] : [])], {stdio: 'inherit'}).status,
};

function main() {
  const a = process.argv.slice(2), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(repo|lauf|versuch|aus)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (!/^[\w.-]+\/[\w.-]+$/.test(o.repo || '') || !/^\d+$/.test(o.lauf || '') || !/^\d+$/.test(o.versuch || '') || !o.aus) { console.error('Aufruf: --repo o/r --lauf id --versuch n --aus verz'); process.exit(2); }
  const netz = process.env.NETZ_DATEI && process.env.NETZ_SHA ? `${process.env.NETZ_DATEI} (${process.env.NETZ_SHA})` : null;
  const r = sichere({...o, netz}, echt);
  console.log(fs.readFileSync(path.join(o.aus, 'sicherung.md'), 'utf8'));
  process.exit(r.probleme.length ? 1 : 0);
}

if (require.main === module) main();
module.exports = {sichere, waehleArtefakte, pruefeVersuch, dateiName, fenster, verfahrenVon, ERWARTET, ERWARTET_NEU, WORKFLOW};
