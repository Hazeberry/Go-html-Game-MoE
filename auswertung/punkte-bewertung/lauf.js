#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche ab Zug 200, Stufe 1 (docs/punkte-bewertung-vorabfestlegung.md §4 bis §6): Partien spielen und zählen lassen.

   Gespielt wird nur im Workflow .github/workflows/punkte-bewertung.yml, einmal und erst nach Hazeberrys Go. Überall sonst endet jeder Befehl mit einem
   Aufruffehler, auch in den Tests der CI. Engine und Harness kommen per git show aus dem festgelegten Stand, nicht aus der Arbeitskopie.

   Aufruf:
     node auswertung/punkte-bewertung/lauf.js vorbereiten --aus <dir> --commit <40 Hex>
     node auswertung/punkte-bewertung/lauf.js teil --teil <0..19> --alt <dir> --aus <dir> [--gnugo <pfad>]      Exit 1, wenn eine Partie technisch scheitert
     node auswertung/punkte-bewertung/lauf.js bericht --alt <dir> --roh <dir> --commit <40 Hex> --aus <dir>     Exit 0 gültig, 1 KEIN URTEIL
   Aufruffehler: Exit 2. teil nennt auf der Konsole nur Dauer, Umfang und technische Fehler, nie ein Ergebnis. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib');
const {spawnSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js'), A = require('../aufgabe-q/lauf.js');

const STAND = '3e68728b6a4eb286ac310798990bf25c7bb29d47';
const SHA = {index: '8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee', harness: '14335c59a19c98ca785499b5fccd5cc61339b4218f20782d53ddf4d6ff751c8c'};
const KOMI = 7.5, GNUGO = 'GNU Go 3.8';
/* §4 und §6. ab: so viele Züge sind gespielt, bevor die neue Bewertung gilt. ausfall: höchstens so viele Startwerte fallen weg. */
const KONFIG = {start: 32000001, n: 1500, teile: 20, kontrolle: 20, ab: 200, sims: 120, maxZuege: 600, budget: 250, gruppenZug: 80, ziehungen: 10000, ausfall: 15};
const PARTIE_GRENZE = 30 * 60000, GNU_GRENZE = 10 * 60000;   /* technische Zeitgrenzen je Partie und je GNU-Go-Sitzung */

/* ── Sperre ─────────────────────────────────────────────────────────────── */
/* MESSUNG_PUNKTE_BEWERTUNG setzt nur der eigene Workflow */
function verlangeWorkflow() {
  if (process.env.GITHUB_ACTIONS !== 'true' || process.env.MESSUNG_PUNKTE_BEWERTUNG !== 'ja') throw Object.assign(new Error('gemessen wird nur im Workflow punkte-bewertung.yml in GitHub Actions'), {aufruf: true});
}
/* Tests spielen mit fremden Startwerten. An den festgelegten führt kein Weg an der Sperre vorbei, auch nicht mit eigener Konfiguration. */
const gemessen = seed => !Number.isInteger(seed) || (seed >= KONFIG.start && seed < KONFIG.start + KONFIG.n);

/* ── Spielplan (§4, §6 Nr. 5) ───────────────────────────────────────────── */
/* neu: Welche Farbe zählt ab Zug 200 Punkte? S und W sind das Paar. Die Kontrolle spielt ein Paar ohne Unterschied zwischen den Seiten,
   abwechselnd mit der heutigen Bewertung (keine) und mit der neuen (beide) auf beiden Seiten. */
function spielplan(k = KONFIG) {
  const plan = [];
  for (let i = 0; i < k.n; i++) {
    const seed = k.start + i, teil = i % k.teile;
    for (const neu of ['S', 'W']) plan.push({name: `${seed}-${neu}`, seed, teil, art: 'haupt', neu});
    if (i < k.kontrolle) for (const lauf of [1, 2]) plan.push({name: `${seed}-K${lauf}`, seed, teil, art: 'kontrolle', neu: i % 2 ? 'beide' : 'keine'});
  }
  return plan;
}
const zaehltPunkte = (neu, farbe) => neu === farbe || neu === 'beide';
/* Arm A des Harness spielt in der einzigen Partie Schwarz. Beide Seiten unterscheiden sich nur in punkteBewertungAb (§6 Nr. 1). */
const spec = (k, neu, farbe) => `mctsFixedSims=${k.sims},resignEnabled=0,punkteBewertungAb=${zaehltPunkte(neu, farbe) ? k.ab : 0}`;
const konfigSoll = (k, p, commit) => ({A: spec(k, p.neu, 'S'), B: spec(k, p.neu, 'W'), budgetMs: k.budget, komi: KOMI, seed: p.seed, modus: 'standard', abgeschlossen: true, commit});

/* ── Vorbereiten ────────────────────────────────────────────────────────── */
function gitShow(datei) {
  const r = spawnSync('git', ['show', `${STAND}:${datei}`], {cwd: M.WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) throw new Error(`git show ${STAND.slice(0, 8)}:${datei} fehlgeschlagen: ${String(r.stderr).slice(0, 200)}`);
  return r.stdout;
}
function vorbereiten(o) {
  fs.mkdirSync(o.aus, {recursive: true});
  const meta = {commit: o.commit, stand: STAND};
  for (const [was, datei] of [['index', 'index.html'], ['harness', 'ab-harness.js']]) {
    const inhalt = gitShow(datei);
    meta[was] = M.sha256(inhalt);
    if (meta[was] !== SHA[was]) throw new Error(`${datei} bei ${STAND.slice(0, 8)}: Prüfsumme weicht ab`);
    fs.writeFileSync(path.join(o.aus, datei), inhalt);
  }
  fs.writeFileSync(path.join(o.aus, 'meta.json'), JSON.stringify(meta) + '\n');
  return meta;
}

/* ── Eine Partie ────────────────────────────────────────────────────────── */
const leseJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
/* Zugzeit je Farbe vor und nach dem Umschalten: [ms, Steine]. Pässe suchen nicht. */
function zeiten(ereignisse, ab) {
  const z = {S: {vor: [0, 0], nach: [0, 0]}, W: {vor: [0, 0], nach: [0, 0]}};
  ereignisse.forEach((e, i) => { if (e.idx >= 0) { const x = z[e.farbe][i < ab ? 'vor' : 'nach']; x[0] += e.ms; x[1]++; } });
  return z;
}
/* Je Partie ein Prozess. Die Ausgabe des Harness nennt den Sieger: Sie geht in eine Datei und bleibt nur nach einem Fehler liegen. */
function partie(o, p, k) {
  if (gemessen(p.seed)) verlangeWorkflow();
  const f = e => path.join(o.aus, `${p.name}.${e}`), weg = () => { for (const e of ['json', 'roh.jsonl', 'log.txt']) fs.rmSync(f(e), {force: true}); };
  weg();   /* der Rohdump wird sonst angehängt */
  const r = spawnSync(process.execPath, [path.join(o.alt, 'ab-harness.js'), '--html', path.join(o.alt, 'index.html'), '--games', '1', '--seed', String(p.seed), '--budget', String(k.budget), '--maxmoves', String(k.maxZuege),
    '--komi', String(KOMI), '--A', spec(k, p.neu, 'S'), '--B', spec(k, p.neu, 'W'), '--json', f('json'), '--roh', f('roh.jsonl')], {encoding: 'utf8', maxBuffer: 64 << 20, timeout: PARTIE_GRENZE});
  fs.writeFileSync(f('log.txt'), `${r.stdout || ''}${r.stderr || ''}${r.error ? `\n${r.error.message}\n` : ''}`);
  if (r.error || r.status !== 0) throw new Error(`Harness: ${r.error ? r.error.message : `Exit ${r.status}`}, siehe ${path.basename(f('log.txt'))}`);
  const {konfig: c} = leseJson(f('json')), zeilen = fs.readFileSync(f('roh.jsonl'), 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
  if (zeilen.length !== 1) throw new Error(`${zeilen.length} Partien im Rohdump statt einer`);
  const [z] = zeilen, e = z.ereignisse;
  weg();
  return {name: p.name, konfig: {A: c.A, B: c.B, budgetMs: c.budgetMs, komi: c.komi, seed: c.seed, modus: c.modus, abgeschlossen: c.abgeschlossen, commit: c.commit}, paramsHash: z.params_hash, aufgabe: z.aufgabe, brett: z.final_board_hash, gefangen: z.gefangene,
          zuege: e.map(x => M.zuGtp(x.idx)).join(' '), farben: e.map(x => x.farbe).join(''), sims: e.map(x => x.sims), punkte: e.map(x => x.punkte), q: e.map(x => x.q), zeit: zeiten(e, k.ab)};
}

/* ── Schiedsrichter (§4, §6 Nr. 6) ──────────────────────────────────────── */
/* Bei Komi 7,5 gibt es keinen Stand 0. Meldet GNU Go trotzdem 0, gilt die Sitzung als gescheitert (PEBBLE_KICK.md Nr. 53). */
const gnuOk = g => !!g && Array.isArray(g.fehler) && !g.fehler.length && g.brettOk === true && Number.isFinite(g.stand) && g.stand !== 0;
/* GNU Go bekommt die ganze Zugfolge. Scheitert die Sitzung, läuft sie genau einmal neu; ein gültiger Stand wird nie ersetzt. */
async function zaehlen(r, gnugo, sitzung = A.gnuSitzung) {
  const felder = r.zuege.split(' ').map(M.vonGtp), s = M.nachspielen(felder);
  if (s.fehler) return {versuche: 0, stand: null, brettOk: false, fehler: [s.fehler]};
  const folge = felder.map((idx, i) => ({farbe: i % 2 ? 'W' : 'S', idx})), text = M.brettText(s.brett);
  const einmal = async () => { try { return await sitzung(gnugo, folge, KOMI, text, GNU_GRENZE); } catch (e) { return {stand: null, brettOk: false, fehler: [String(e.message || e)]}; } };
  let g = await einmal(), versuche = 1, erster;
  if (!gnuOk(g)) { erster = g.fehler; g = await einmal(); versuche = 2; }
  return {hash: M.brettHash(s.brett), versuche, ...(erster ? {erster} : {}), stand: g.stand, brettOk: g.brettOk, fehler: g.fehler};
}

/* ── Ein Teil ───────────────────────────────────────────────────────────── */
const ersteZeile = (programm, ...argumente) => { const r = spawnSync(programm, argumente, {encoding: 'utf8', timeout: 60000}); return r.stdout ? r.stdout.trim().split('\n')[0] : null; };
async function teil(o, k = KONFIG) {
  const t0 = Date.now(), gnugo = o.gnugo || '/usr/games/gnugo', zeilen = [], liste = spielplan(k).filter(p => p.teil === o.teil);
  if (liste.some(p => gemessen(p.seed))) verlangeWorkflow();
  fs.mkdirSync(o.aus, {recursive: true});
  let gescheitert = 0;
  for (const p of liste) {
    try {
      const r = partie(o, p, k);
      /* Die Kontrolle vergleicht nur Züge, ihr Endstand wird nicht gebraucht */
      if (p.art === 'haupt') r.gnu = await zaehlen(r, gnugo, o.sitzung);
      zeilen.push(r);
    } catch (e) { gescheitert++; console.log(`::warning::${p.name}: ${e.message}`); }
  }
  fs.writeFileSync(path.join(o.aus, `partien-${o.teil}.jsonl.gz`), zlib.gzipSync(zeilen.map(z => JSON.stringify(z) + '\n').join('')));
  const kopf = {teil: o.teil, ...leseJson(path.join(o.alt, 'meta.json')), gnugo: ersteZeile(gnugo, '--version'), node: process.version, kerne: os.cpus().length, cpu: (os.cpus()[0] || {}).model || null};
  fs.writeFileSync(path.join(o.aus, `kopf-${o.teil}.json`), JSON.stringify(kopf) + '\n');
  console.log(`Teil ${o.teil}: ${zeilen.length} von ${liste.length} Partien in ${Math.round((Date.now() - t0) / 1000)} s, ${gescheitert} gescheitert`);
  return gescheitert ? 1 : 0;
}

/* ── Aufruf ─────────────────────────────────────────────────────────────── */
const BEFEHLE = {
  vorbereiten: [['aus', 'commit'], [], o => { vorbereiten(o); return 0; }],
  teil: [['teil', 'alt', 'aus'], ['gnugo'], o => teil(o)],
  bericht: [['alt', 'roh', 'commit', 'aus'], [], o => require('./bericht.js').schreibe(o)]
};
async function main(argv, befehle = BEFEHLE) {
  const falsch = text => Object.assign(new Error(text), {aufruf: true}), [name, ...rest] = argv, o = {};
  if (!Object.hasOwn(befehle, name)) throw falsch(`Befehl: ${Object.keys(befehle).join(' | ')}`);
  const [braucht, darf, los] = befehle[name];
  for (let i = 0; i < rest.length; i += 2) {
    const wort = String(rest[i]).replace(/^--/, '');
    if (!rest[i].startsWith('--') || ![...braucht, ...darf].includes(wort) || rest[i + 1] === undefined || o[wort] !== undefined) throw falsch(`${rest[i]} gibt es bei ${name} nicht, steht doppelt oder hat keinen Wert`);
    o[wort] = rest[i + 1];
  }
  for (const w of braucht) if (o[w] === undefined) throw falsch(`--${w} fehlt`);
  if (o.commit !== undefined && !/^[0-9a-f]{40}$/.test(o.commit)) throw falsch('--commit verlangt 40 Hex-Zeichen');
  if (o.teil !== undefined) { if (!/^\d+$/.test(o.teil) || +o.teil >= KONFIG.teile) throw falsch(`--teil verlangt eine Zahl von 0 bis ${KONFIG.teile - 1}`); o.teil = +o.teil; }
  verlangeWorkflow();   /* schon hier, damit ein gesperrter Aufruf auch nichts schreibt */
  return los(o);
}

module.exports = {STAND, SHA, KOMI, GNUGO, KONFIG, BEFEHLE, gemessen, spielplan, zaehltPunkte, spec, konfigSoll, vorbereiten, zeiten, partie, gnuOk, zaehlen, teil, main};
if (require.main === module) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e.aufruf ? `Bedienfehler: ${e.message}` : e.stack || String(e)); process.exitCode = 2; });
