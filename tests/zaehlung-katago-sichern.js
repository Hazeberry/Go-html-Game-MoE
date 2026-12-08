// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Sicherung eines Versuchs der KataGo-Messung (docs/zaehlung-katago-diagnose-vorabfestlegung.md §10), gegen eine
   nachgebildete Actions-API (keine Netzzugriffe, kein gh):
     1. Auswahl der Artefakte: vollständig und im Zeitfenster des Versuchs; fehlend, abgelaufen, außerhalb des Fensters (aus
        einem anderen Versuch), unerwartet, doppelt.
     2. Prüfung des Versuchs (Workflowdatei, Ereignis, Abschluss, Messlauf, Lauf-ID).
     3. Ganze Sicherung: Metadaten, Joblogs je Job mit Run-ID im Namen, Cloud und Region aus den Logs, Rohdaten mit geprüfter
        SHA-256, Bericht über lauf.js, Ergebnisbranch je Versuch (…-lauf<N>-v<n>); getrennt von anderen Versuchen.
     4. Unvollständig: Prüfsumme falsch, Artefakt fehlt, Joblog nicht lesbar → Exit-Grund, aber alles Vorhandene wird abgelegt.
     5. Workflow: Auftrag sichern mit Eingaben, Rechten und Branch aus ziel.json.

   Aufruf:  node tests/zaehlung-katago-sichern.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const S = require('../auswertung/zaehlung-katago/sichern.js');

const wurzel = path.join(__dirname, '..');
const sha = b => 'sha256:' + crypto.createHash('sha256').update(b).digest('hex');
const REPO = 'o/r', LAUF = 4711;
const VM = (extra = {}) => ({id: LAUF, run_number: 3, run_attempt: 2, head_sha: 'b'.repeat(40), event: 'workflow_dispatch', path: S.WORKFLOW, display_title: 'Zählung KataGo · lauf',
  status: 'completed', conclusion: 'failure', run_started_at: '2026-12-07T16:08:43Z', updated_at: '2026-12-07T16:35:30Z', triggering_actor: {login: 'Hazeberry'}, ...extra});
const art = (name, id, extra = {}) => ({id, name, created_at: '2026-12-07T16:20:00Z', expired: false, ...extra});
const zipVon = name => Buffer.from('ZIP:' + name);
const alle = () => S.ERWARTET.map((n, i) => art(n, 100 + i));
const alleNeu = () => S.ERWARTET_NEU.map((n, i) => art(n, 100 + i));
const LOG = (cloud, region) => `2026-12-07T16:15:32Z ##[group]Runner Image Provisioner\n2026-12-07T16:15:32Z Hosted Compute Agent\n2026-12-07T16:15:32Z Region: ${region}\n2026-12-07T16:15:32Z Cloud: ${cloud}\n2026-12-07T16:15:32Z ##[endgroup]\nrest`;

/* nachgebildete Actions-API */
function io(opt = {}) {
  const vm = opt.vm || VM(), artefakte = opt.artefakte || alle();
  const jobs = [{id: 1, name: 'stufe-b (4, 2, 1)', status: 'completed', conclusion: 'success', runner_name: 'GitHub Actions 7', runner_id: 7, run_attempt: 2, started_at: 'a', completed_at: 'b'},
    {id: 2, name: 'bericht', status: 'completed', conclusion: 'failure', runner_name: 'GitHub Actions 8', runner_id: 8, run_attempt: 2, started_at: 'a', completed_at: 'b'},
    {id: 3, name: 'vorbereiten', status: 'completed', conclusion: 'skipped', runner_name: null, runner_id: null, run_attempt: 2, started_at: 'a', completed_at: 'a'}];
  const aufrufe = {bericht: null, tar: null, entpackt: []};
  return {aufrufe,
    json: p => { if (p.endsWith(`/attempts/${vm.run_attempt}`) || p.includes('/attempts/')) return vm; throw new Error('unbekannt ' + p); },
    seiten: (p, feld) => (feld === 'jobs' ? jobs : artefakte),
    text: p => { const id = Number(/jobs\/(\d+)\/logs/.exec(p)[1]); if (id === 3) throw new Error('HTTP 404 (übersprungener Job hat kein Log)'); if (opt.logAusfall === id) throw new Error('Log abgelaufen'); return LOG(id === 1 ? 'AWS' : 'Azure', id === 1 ? 'us-east-1' : 'eastus'); },
    binaer: p => { const id = Number(/artifacts\/(\d+)\/zip/.exec(p)[1]); const a = artefakte.find(x => x.id === id); return zipVon(a.name); },
    entpacke: (zip, verz) => { const n = zip.toString().replace('ZIP:', ''); fs.writeFileSync(path.join(verz, n + '.json'), '{}'); aufrufe.entpackt.push(n); },
    bericht: (roh, aus, commit, netz, verfahren) => { aufrufe.bericht = {roh, commit, netz, verfahren, dateien: fs.readdirSync(roh).length}; fs.writeFileSync(path.join(aus, 'bericht.md'), 'Bericht\n'); return opt.berichtExit || 0; },
    tar: (verz, datei) => { aufrufe.tar = datei; fs.writeFileSync(datei, 'tar'); }};
}
const sichere = (o = {}, ioOpt = {}) => {
  const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'sichern-')), k = io(ioOpt);
  const r = S.sichere({repo: REPO, lauf: LAUF, versuch: 2, aus, netz: 'netz.bin.gz (abc)', ...o}, k);
  return {r, aus, k};
};
const mitDigest = l => l.map(a => ({...a, digest: sha(zipVon(a.name))}));

test('Artefakte: vollständig im Zeitfenster; fehlend, abgelaufen, fremder Versuch, unerwartet, doppelt', () => {
  const vm = VM();
  pruefeGleich(S.ERWARTET.length, 30, '14 Stufe-A- und 16 Stufe-B-Artefakte erwartet');
  let w = S.waehleArtefakte(alle(), vm);
  pruefeGleich(w.gewaehlt.length, 30, '30 gewählt'); pruefeGleich(w.probleme.length, 0, 'keine Probleme');
  w = S.waehleArtefakte(alle().slice(1), vm);
  pruefe(w.probleme.some(p => /katago-a-0: fehlt für diesen Versuch/.test(p)), 'fehlendes Artefakt');
  w = S.waehleArtefakte(alle().map((a, i) => (i === 3 ? {...a, expired: true} : a)), vm);
  pruefe(w.probleme.some(p => /abgelaufen/.test(p)), 'abgelaufenes Artefakt');
  w = S.waehleArtefakte(alle().map((a, i) => (i === 5 ? {...a, created_at: '2026-12-07T10:00:00Z'} : a)), vm);
  pruefe(w.probleme.some(p => /nicht in diesem Versuch entstanden/.test(p)) && w.probleme.some(p => /fehlt für diesen Versuch/.test(p)), 'Artefakt aus einem anderen Versuch');
  w = S.waehleArtefakte([...alle(), art('katago-a-99', 999)], vm);
  pruefe(w.probleme.some(p => /unerwartetes Artefakt/.test(p)), 'unerwartetes Artefakt');
  w = S.waehleArtefakte([...alle(), art('katago-a-0', 998)], vm);
  pruefe(w.probleme.some(p => /doppelt/.test(p)), 'doppeltes Artefakt');
  pruefe(S.waehleArtefakte([...alle(), art('vorbereitung-x', 997, {created_at: '2000-01-01T00:00:00Z'})], vm).probleme.length === 0, 'fremde Artefaktnamen werden ignoriert');
});

test('Verfahren aus den Artefaktnamen: alt (16 Stufe-B-Artefakte) und neu (8, beide Durchläufe im selben Job)', () => {
  const vm = VM();
  pruefeGleich(S.ERWARTET_NEU.length, 22, '14 Stufe-A- und 8 Stufe-B-Artefakte erwartet im neuen Verfahren');
  let w = S.waehleArtefakte(alle(), vm);
  pruefe(w.verfahren === 'alt' && w.gewaehlt.length === 30 && w.probleme.length === 0, 'altes Verfahren erkannt');
  w = S.waehleArtefakte(alleNeu(), vm);
  pruefe(w.verfahren === 'neu' && w.gewaehlt.length === 22 && w.probleme.length === 0, 'neues Verfahren erkannt');
  w = S.waehleArtefakte(alleNeu().slice(1), vm);
  pruefe(w.verfahren === 'neu' && w.probleme.some(p => /katago-a-0: fehlt/.test(p)), 'neues Verfahren: fehlendes Artefakt');
  const g = sichere({}, {artefakte: mitDigest(alleNeu())});
  pruefeGleich(g.r.probleme.join(' | '), '', 'neue Sicherung ohne Probleme');
  pruefe(g.k.aufrufe.bericht.verfahren === 'neu' && g.k.aufrufe.bericht.dateien === 22 && /\(aus den Artefaktnamen erkannt\): neu/.test(fs.readFileSync(path.join(g.aus, 'sicherung.md'), 'utf8')), 'Bericht mit --verfahren neu und 22 Rohdateien');
  const a = sichere({}, {artefakte: mitDigest(alle())});
  pruefeGleich(a.k.aufrufe.bericht.verfahren, 'alt', 'Lauf 3 wird mit --verfahren alt berichtet');
});

test('Versuch prüfen: Workflowdatei, Ereignis, Abschluss, Messlauf, Lauf-ID', () => {
  pruefeGleich(S.pruefeVersuch(LAUF, VM()).length, 0, 'gültig');
  pruefe(S.pruefeVersuch(LAUF, VM({path: '.github/workflows/anders.yml'})).some(p => /gehört zu/.test(p)), 'falsche Workflowdatei');
  pruefe(S.pruefeVersuch(LAUF, VM({event: 'push'})).some(p => /Ereignis/.test(p)), 'falsches Ereignis');
  pruefe(S.pruefeVersuch(LAUF, VM({status: 'in_progress'})).some(p => /nicht abgeschlossen/.test(p)), 'nicht abgeschlossen');
  pruefe(S.pruefeVersuch(LAUF, VM({display_title: 'Zählung KataGo · vorbereiten'})).some(p => /kein Messlauf/.test(p)), 'kein Messlauf');
  pruefe(S.pruefeVersuch(999, VM()).some(p => /Lauf-ID/.test(p)), 'falsche Lauf-ID');
  pruefeGleich(S.dateiName('stufe-b (4, 2, 1)', 146780929700), 'stufe-b_4_2_1-146780929700.log.txt', 'Dateiname mit Job-ID');
});

test('Sicherung vollständig: Metadaten, Joblogs mit Run-ID, Rohdaten, Bericht, Ergebnisbranch je Versuch', () => {
  const {r, aus, k} = sichere({}, {artefakte: mitDigest(alle())});
  pruefeGleich(r.probleme.join(' | '), '', 'keine Probleme');
  const meta = JSON.parse(fs.readFileSync(path.join(aus, 'metadaten/versuch.json'), 'utf8'));
  pruefe(meta.run_id === LAUF && meta.run_attempt === 2 && meta.head_sha === 'b'.repeat(40) && meta.triggering_actor === 'Hazeberry', 'versuch.json mit Run-ID, Versuch, Commit');
  const jobs = JSON.parse(fs.readFileSync(path.join(aus, 'metadaten/jobs.json'), 'utf8'));
  pruefe(jobs[0].cloud === 'AWS' && jobs[0].region === 'us-east-1' && jobs[0].runner_name === 'GitHub Actions 7' && jobs[1].cloud === 'Azure', 'Jobs mit Runner, Cloud und Region');
  pruefeGleich(fs.readdirSync(path.join(aus, 'joblogs')).sort().join(','), 'bericht-2.log.txt,stufe-b_4_2_1-1.log.txt', 'Joblogs je Job mit Job-ID, kein Log für den übersprungenen Job');
  pruefe(jobs[2].hinweis === 'übersprungen, kein Joblog vorhanden' && jobs[2].joblog === null && /übersprungen, kein Joblog/.test(fs.readFileSync(path.join(aus, 'sicherung.md'), 'utf8')), 'übersprungener Job: Hinweis statt Fehler');
  const a = JSON.parse(fs.readFileSync(path.join(aus, 'metadaten/artefakte.json'), 'utf8'));
  pruefe(a.gesichert.length === 30 && a.gesichert.every(x => x.geprueft && /^sha256:/.test(x.digest)), '30 Artefakte mit geprüfter SHA-256');
  pruefeGleich(k.aufrufe.entpackt.length, 30, '30 Artefakte entpackt');
  pruefe(k.aufrufe.bericht && k.aufrufe.bericht.commit === 'b'.repeat(40) && k.aufrufe.bericht.netz === 'netz.bin.gz (abc)' && k.aufrufe.bericht.dateien === 30, 'Bericht über lauf.js mit Commit des Versuchs, Netz und 30 Rohdateien');
  pruefe(fs.existsSync(path.join(aus, 'rohdaten.tar.gz')) && !fs.existsSync(path.join(aus, 'roh')), 'Rohdaten als tar.gz, kein loses Verzeichnis');
  pruefeGleich(fs.readFileSync(path.join(aus, 'ziel.json'), 'utf8').trim(), JSON.stringify({zweig: 'ergebnisse/zaehlung-katago-lauf3-v2', ziel: 'docs/daten/zaehlung-katago/lauf3-v2'}), 'Branch und Ziel je Versuch');
  pruefe(/\*\*Vollständig\.\*\*/.test(fs.readFileSync(path.join(aus, 'sicherung.md'), 'utf8')), 'sicherung.md vollständig');
  const v1 = sichere({versuch: 1}, {artefakte: mitDigest(alle()), vm: VM({run_attempt: 1})});
  pruefe(JSON.parse(fs.readFileSync(path.join(v1.aus, 'ziel.json'), 'utf8')).zweig === 'ergebnisse/zaehlung-katago-lauf3-v1', 'Versuch 1 bekommt einen eigenen Branch');
});

test('Unvollständig: falsche Prüfsumme, fehlendes Artefakt, Joblog nicht lesbar, ungültiger Bericht', () => {
  let l = mitDigest(alle()); l[2] = {...l[2], digest: 'sha256:' + '0'.repeat(64)};
  let s = sichere({}, {artefakte: l});
  pruefe(s.r.probleme.some(p => /Prüfsumme/.test(p)) && s.r.probleme.some(p => /Bericht nicht erzeugt/.test(p)) && s.k.aufrufe.bericht === null, 'falsche Prüfsumme: kein Bericht, Gründe');
  pruefe(fs.existsSync(path.join(s.aus, 'metadaten/jobs.json')) && fs.readdirSync(path.join(s.aus, 'joblogs')).length === 2, 'Vorhandenes wird trotzdem abgelegt');
  pruefe(/\*\*UNVOLLSTÄNDIG\.\*\*/.test(fs.readFileSync(path.join(s.aus, 'sicherung.md'), 'utf8')), 'sicherung.md unvollständig');
  s = sichere({}, {artefakte: mitDigest(alle().slice(1))});
  pruefe(s.r.probleme.some(p => /katago-a-0: fehlt/.test(p)), 'fehlendes Artefakt');
  s = sichere({}, {artefakte: mitDigest(alle()), logAusfall: 2});
  pruefe(s.r.probleme.some(p => /Joblog bericht \(2\): Log abgelaufen/.test(p)) && fs.readdirSync(path.join(s.aus, 'joblogs')).length === 1, 'Joblog nicht lesbar: Grund, übrige Logs abgelegt');
  pruefe(s.k.aufrufe.bericht !== null && s.k.aufrufe.bericht.dateien === 30 && /\*\*UNVOLLSTÄNDIG\.\*\*/.test(fs.readFileSync(path.join(s.aus, 'sicherung.md'), 'utf8')), 'Joblog-Problem blockiert den Bericht nicht, die Sicherung bleibt unvollständig');
  s = sichere({}, {artefakte: mitDigest(alle()), berichtExit: 1});
  pruefe(s.r.probleme.some(p => /lauf\.js bericht: Exit 1/.test(p)) && fs.existsSync(path.join(s.aus, 'bericht.md')), 'ungültiger Bericht: Grund, Bericht trotzdem abgelegt');
  s = sichere({versuch: 1}, {artefakte: mitDigest(alle()), vm: VM({run_attempt: 2})});
  pruefe(s.r.probleme.some(p => /Versuch 2 statt 1/.test(p)), 'Versuchsnummer passt nicht');
});

test('Workflow: Auftrag sichern mit Eingaben, Rechten, Branch aus ziel.json', () => {
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/zaehlung-katago.yml'), 'utf8');
  pruefe(w.includes('options: [vorbereiten, lauf, diagnose, sichern]'), 'Auftrag sichern wählbar');
  pruefe(/lauf_id:[\s\S]*?versuch:/.test(w), 'Eingaben lauf_id und versuch');
  pruefe(/\n  sichern:\n    if: inputs\.auftrag == 'sichern'[\s\S]*?permissions:\s+contents: write\s+actions: read/.test(w), 'Job nur für sichern, mit contents: write und actions: read');
  pruefe(w.includes('sichern.js --repo "$GITHUB_REPOSITORY" --lauf "$LAUF_ID" --versuch "$VERSUCH" --aus ergebnisse'), 'ruft sichern.js mit Lauf und Versuch auf');
  pruefe(w.includes("zweig=$(node -p \"require('./ergebnisse/ziel.json').zweig\")"), 'Branchname aus ziel.json (je Versuch)');
  pruefe(/Sicherung unvollständig/.test(w), 'rot bei unvollständiger Sicherung, nach dem Ablegen');
  pruefe(/git ls-remote --exit-code --heads origin "\$zweig"[\s\S]*?git checkout -q -B "\$zweig" "origin\/\$zweig"/.test(w), 'ein bestehender Ergebnisbranch wird fortgeschrieben, nicht abgelehnt');
});

laufeTests('Zählung: KataGo, Sicherung eines Versuchs').then(ok => process.exit(ok ? 0 : 1));
