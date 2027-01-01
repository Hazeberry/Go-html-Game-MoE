// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche, Stufe 2 (docs/punkte-bewertung-stufe2-vorabfestlegung.md): Befehle der drei Workflows. Jeder verlangt die Sperrvariable seines Workflows.

   node lauf.js vorbereiten --aus <ordner>                     Spiel, Harness und Referenz aus den festen Commits, mit Prüfsummen
   node lauf.js einmalig --phase vorpruefung|hauptlauf         verweigert einen zweiten Lauf derselben Phase, beim Hauptlauf auch ohne Nachtrag in festlegung.json
   node lauf.js vorpruefung-zaehlung --alt <ordner>            Zeitbedarf der Zählfunktion
   node lauf.js vorpruefung --job 1..10 --alt <ordner>         Kalibrierung, auf den Jobs 1 bis 3 auch der Vergleich
   node lauf.js teil --teil 0..149 --alt <ordner>              Kalibrierung und Paare eines Teils
   node lauf.js bericht --phase … --alt <ordner> --aus <ordner>
   node lauf.js technik --aktion status|freigabe|beleg --phase … --lauf <ID> --ordner <Teil oder Job> [--versuch N --grund … --quelle …] */
'use strict';
const os = require('os'), {spawnSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js'), P = require('./plan.js'), V = require('./pruefung.js'), W = require('./vorpruefung.js'), S = require('./partien.js'), Z = require('./zustand.js');
const {Speicher, Ordnerspeicher, Protokoll} = require('./protokoll.js'), Beleg = require('./beleg.js'), {arbeite} = require('./job.js');

const falsch = t => Object.assign(new Error(t), {aufruf: true}), zweig = (phase, lauf) => `protokoll/punkte-bewertung-stufe2-${phase}-${lauf}`;
const konfig = phase => phase === 'hauptlauf' ? P.hauptfestlegung() : P.KONFIG, speicher = (phase, lauf) => new Speicher({repo: M.WURZEL, zweig: zweig(phase, lauf)});
const umgebung = n => { const v = process.env[n]; if (!v) throw falsch(`${n} fehlt`); return v; };
/* Anzeigename des Jobs in Actions, zugleich der Schlüssel, unter dem frühere Starts gefunden werden. Die Workflows benutzen genau diese Namen. */
const NAMEN = {vorpruefung: j => `Vorprüfung, Job ${j}`, hauptlauf: t => `Teil ${t}`}, ORDNER = {vorpruefung: W.jobName, hauptlauf: V.teilName};
const planVon = (phase, nr, k) => phase === 'hauptlauf' ? P.spielplan(k).filter(p => p.teil === nr) : null;

/* Ein Job der Vorprüfung oder ein Teil des Hauptlaufs */
async function job(phase, nr, alt) {
  const k = konfig(phase), versuch = +umgebung('GITHUB_RUN_ATTEMPT'), name = NAMEN[phase](nr), api = new Beleg.Actions(), eigener = await api.eigener(name, versuch);
  if (!eigener) throw new Error(`der laufende Job „${name}“ ist in Actions nicht zu finden`);
  const gnugo = '/usr/games/gnugo';
  if (phase === 'hauptlauf') { const r = spawnSync(gnugo, ['--version'], {encoding: 'utf8', timeout: 60000}), v = (r.stdout || '').trim().split('\n')[0]; if (v !== P.GNUGO) throw new Error(`Schiedsrichter ist „${v}“ statt ${P.GNUGO}`); }
  return arbeite({protokoll: new Protokoll(speicher(phase, umgebung('GITHUB_RUN_ID')), ORDNER[phase](nr)), versuch, name, ordnung: ORDNER[phase](nr), plan: planVon(phase, nr, k), job: phase === 'vorpruefung' ? nr : null, k, planSumme: P.planSumme(k),
    rechner: {lauf: umgebung('GITHUB_RUN_ID'), jobId: eigener.id, runner: umgebung('RUNNER_NAME'), cpu: (os.cpus()[0] || {}).model || 'unbekannt', kerne: os.cpus().length, node: process.version},
    starts: () => api.starts(name, versuch - 1), pruefe: async (j, fehlstart) => Beleg.pruefe(j, await api.meldungen(j), fehlstart), sag: t => console.log(t),
    tu: {kalibriere: () => W.kalibriere(alt, k), vergleiche: T => W.vergleiche(alt, T), paar: async (p, T) => S.paar(alt, p, T, k), zaehle: partien => S.zaehlePaar(partien, gnugo)}});
}
/* Die Zählfunktion wird einmal gemessen. Eine gesicherte Messung wird nie ersetzt. */
async function zaehlung(alt) {
  const p = new Protokoll(speicher('vorpruefung', umgebung('GITHUB_RUN_ID')), 'zaehlung'), {bruch} = await p.lade(), versuch = +umgebung('GITHUB_RUN_ATTEMPT');
  if (bruch) throw new Error(bruch);
  if (p.ereignisse.some(x => x.art === 'zaehlung-gesichert')) { console.log('Zählfunktion: schon gesichert'); return 0; }
  const wert = await W.zaehlfunktion(alt);
  await p.schreibe('zaehlung-gesichert', {versuch, plan: P.planSumme(), runner: umgebung('RUNNER_NAME'), cpu: (os.cpus()[0] || {}).model || 'unbekannt', node: process.version}, {name: 'zaehlung.json.gz', wert});
  const {gruende} = W.werteZaehlungAus(wert);
  for (const g of gruende) console.log(`::error::${g}`);
  return gruende.length ? 1 : 0;
}
/* Vor dem ersten Job: Diese Startwerte sind nur für einen einzigen Lauf da */
function einmalig(phase) {
  konfig(phase);
  const r = spawnSync('git', ['ls-remote', '--heads', 'origin', `refs/heads/${zweig(phase, '')}*`], {cwd: M.WURZEL, encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`git ls-remote: ${r.stderr}`);
  const andere = r.stdout.split('\n').filter(Boolean).map(z => z.split('\t')[1].replace('refs/heads/', '')).filter(z => z !== zweig(phase, umgebung('GITHUB_RUN_ID')));
  if (andere.length) throw falsch(`${phase} ist schon einmal gelaufen (${andere.join(', ')}). Ein zweiter Lauf mit denselben Startwerten ist nicht vorgesehen.`);
  return 0;
}
/* Freigabe nach drei Fehlstarts und Beleg von Hand (§2, §6), nur im Technik-Workflow und nur im Namen dessen, der ihn startet. Zeigt nie ein Ergebnis. */
async function technik(o, {protokoll, api, k, person, sag = console.log}) {
  const lauf = await api.api(`actions/runs/${o.lauf}`), name = NAMEN[o.phase](o.nr), plan = planVon(o.phase, o.nr, k), lies = () => Z.spieleNach(protokoll.ereignisse, {plan, k, job: o.phase === 'vorpruefung' ? o.nr : null, planSumme: P.planSumme(k)});
  if (lauf.status !== 'completed') throw falsch('der Lauf ist noch nicht beendet');
  const {bruch} = await protokoll.lade();
  if (bruch) throw new Error(bruch);
  const ab = async () => Z.gleicheAb(lies(), await api.starts(name, lauf.run_attempt), async (j, f) => Beleg.pruefe(j, await api.meldungen(j), f));
  if (o.aktion === 'beleg') {
    if (!/^[1-9]\d*$/.test(o.versuch || '') || !o.grund || !/^https:\/\//.test(o.quelle || '')) throw falsch('beleg braucht --versuch, --grund und --quelle (https)');
    const s = (await api.starts(name, lauf.run_attempt)).find(x => x.versuch === +o.versuch);
    if (!s) throw falsch(`Versuch ${o.versuch} von „${name}“ gibt es nicht`);
    if (!(await ab()).unklar.some(u => u.versuch === +o.versuch)) throw falsch(`das Ende von Versuch ${o.versuch} ist nicht ungeklärt`);
    await protokoll.schreibe('beleg', {person, fuer: +o.versuch, beleg: {infra: true, grund: o.grund, quelle: o.quelle, zeit: s.job.completed_at}});
  }
  if (o.aktion === 'freigabe') {
    const {nachtragen, unklar} = await ab();
    if (unklar.length) throw falsch(`zuerst klären: ${unklar.map(u => `Versuch ${u.versuch} (${u.grund})`).join(', ')}`);
    if (lies().fehlstarts + nachtragen.filter(x => x.art === 'fehlstart').length < k.fehlstarts) throw falsch(`keine ${k.fehlstarts} Fehlstarts in Folge, es gibt nichts freizugeben`);
    for (const x of nachtragen) await protokoll.schreibe(x.art, {person, fuer: x.fuer, beleg: x.beleg});
    await protokoll.schreibe('freigabe', {person, grund: o.grund || null});
  }
  const z = lies(), {nachtragen, unklar} = await ab();
  sag(`${name}: Kalibrierung Nr. ${z.nummer}, fertige Paare ${[...z.paare.values()].filter(p => p.fertig).length} von ${z.paare.size}, Fehlstarts in Folge ${z.fehlstarts}, Abbrüche ${z.abbruecheGesamt}`);
  for (const x of nachtragen) sag(`Versuch ${x.fuer}: ${x.art}, belegt: ${x.beleg.grund}`);
  for (const u of unklar) sag(`Versuch ${u.versuch}: nicht belegt: ${u.grund}`);
  for (const v of z.verstoesse) sag(`Verstoß: ${v}`);
  return 0;
}
async function bericht(o) {
  const k = konfig(o.phase), lauf = umgebung('GITHUB_RUN_ID'), ordner = `${o.aus}-protokoll`; await speicher(o.phase, lauf).allesNach(ordner);
  const s = new Ordnerspeicher(ordner), jobStunden = await new Beleg.Actions().stunden(+umgebung('GITHUB_RUN_ATTEMPT')).catch(() => null), rest = {aus: o.aus, alt: o.alt, commit: umgebung('GITHUB_SHA'), lauf, speicher: s, jobStunden};
  return o.phase === 'hauptlauf' ? require('./bericht.js').schreibe(rest, k) : W.schreibe(rest, k);
}

/* ── Aufruf ─────────────────────────────────────────────────────────────── */
const PHASE = ['vorpruefung', 'hauptlauf'];
const BEFEHLE = {
  vorbereiten: [['aus'], [], PHASE, o => { P.vorbereiten(o.aus, process.env.GITHUB_SHA || null); return 0; }],
  einmalig: [['phase'], [], PHASE, o => einmalig(o.phase)],
  'vorpruefung-zaehlung': [['alt'], [], ['vorpruefung'], o => zaehlung(o.alt)],
  vorpruefung: [['job', 'alt'], [], ['vorpruefung'], o => job('vorpruefung', o.job, o.alt)],
  teil: [['teil', 'alt'], [], ['hauptlauf'], o => job('hauptlauf', o.teil, o.alt)],
  bericht: [['phase', 'alt', 'aus'], [], PHASE, bericht],
  technik: [['aktion', 'phase', 'lauf', 'ordner'], ['versuch', 'grund', 'quelle'], ['technik'], o => {
    if (!['status', 'freigabe', 'beleg'].includes(o.aktion)) throw falsch('--aktion ist status, freigabe oder beleg');
    o.nr = ganz('ordner', o.ordner, ...(o.phase === 'hauptlauf' ? [0, P.KONFIG.teile - 1] : [1, P.VOR.jobs]));
    return technik(o, {protokoll: new Protokoll(speicher(o.phase, o.lauf), ORDNER[o.phase](o.nr)), api: new Beleg.Actions({lauf: o.lauf}), k: konfig(o.phase), person: umgebung('GITHUB_ACTOR')});
  }]
};
function ganz(name, t, von, bis) { if (!/^\d+$/.test(t) || +t < von || +t > bis) throw falsch(`--${name} verlangt eine Zahl von ${von} bis ${bis}`); return +t; }
async function main(argv, befehle = BEFEHLE) {
  const [name, ...rest] = argv, o = {};
  if (!Object.hasOwn(befehle, name)) throw falsch(`Befehl: ${Object.keys(befehle).join(' | ')}`);
  const [braucht, darf, phasen, los] = befehle[name];
  for (let i = 0; i < rest.length; i += 2) {
    const wort = String(rest[i]).replace(/^--/, '');
    if (!rest[i].startsWith('--') || ![...braucht, ...darf].includes(wort) || rest[i + 1] === undefined || o[wort] !== undefined) throw falsch(`${rest[i]} gibt es bei ${name} nicht, steht doppelt oder hat keinen Wert`);
    o[wort] = rest[i + 1];
  }
  for (const w of braucht) if (o[w] === undefined) throw falsch(`--${w} fehlt`);
  if (o.phase !== undefined && !PHASE.includes(o.phase)) throw falsch('--phase ist vorpruefung oder hauptlauf');
  if (o.lauf !== undefined && !/^[1-9]\d*$/.test(o.lauf)) throw falsch('--lauf verlangt die Lauf-ID');
  if (o.teil !== undefined) o.teil = ganz('teil', o.teil, 0, P.KONFIG.teile - 1);
  if (o.job !== undefined) o.job = ganz('job', o.job, 1, P.VOR.jobs);
  P.verlangeWorkflow(...(o.phase && name !== 'technik' ? [o.phase] : phasen));   /* schon hier, damit ein gesperrter Aufruf auch nichts schreibt */
  return los(o);
}

module.exports = {NAMEN, ORDNER, BEFEHLE, zweig, planVon, technik, main};
if (require.main === module) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e.aufruf ? `Bedienfehler: ${e.message}` : e.stack || String(e)); process.exitCode = 2; });
