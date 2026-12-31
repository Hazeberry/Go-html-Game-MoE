// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Umgebungsprobe: Taugt ein Rechner mit Apple Silicon in GitHub Actions für Messungen nach Zeit? (docs/apple-silicon-probe.md)

   Kein Messlauf: Es wird keine Partie gespielt. An festen Archivstellungen sucht jeder Bewerter einmal mit festem Zeitbudget, gemeldet wird nur, wie viele
   Simulationen er schafft und wie lange er brauchte. Gewählter Zug und Q werden nicht gelesen. GNU Go zählt drei Archivpartien nach, deren Stand bekannt ist.

   Aufruf:  node auswertung/apple-silicon/probe.js --aus bericht.json [--gnugo pfad] [--budget ms] [--stellungen n] [--gleichzeitig 1,3]
   Exit 1, wenn GNU Go fehlt oder anders zählt. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), {spawn, spawnSync} = require('child_process');
const WURZEL = path.join(__dirname, '..', '..'), M = require('../bewertung-messlatte/material.js'), L = require('../punkte-bewertung/lauf.js');
const ARCHIV = path.join(WURZEL, 'docs/daten/punkte-bewertung/lauf1/partien.jsonl.gz'), START = 32000001, ABSTAND = 100, ZUEGE = [210, 260, 310];
const STANDARD = {budget: 2232, stellungen: 12, ziel: 2559, zaehlpartien: 3};

const median = l => { const s = [...l].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const archiv = () => new Map(zlib.gunzipSync(fs.readFileSync(ARCHIV)).toString('utf8').split('\n').filter(Boolean).map(z => { const p = JSON.parse(z); return [p.name, p]; }));
/* Jeder hundertste Startwert, Partie S; reihum der erste Steinzug, vor dem mindestens 210, 260 oder 310 Züge gespielt sind */
function stellungen(partien, n) {
  return Array.from({length: n}, (_, k) => {
    const name = `${START + k * ABSTAND}-S`, zuege = partien.get(name).zuege.split(' ').map(M.vonGtp);
    let mc = ZUEGE[k % ZUEGE.length];
    while (mc < zuege.length && zuege[mc] < 0) mc++;
    if (mc >= zuege.length) throw new Error(`${name}: kein Steinzug nach Zug ${ZUEGE[k % ZUEGE.length]}`);
    return {name, mc, zuege: zuege.slice(0, mc)};
  });
}
/* Ein Prozess: aufwärmen, dann jede Stellung mit beiden Bewertern, abwechselnd beginnend */
function suchen(o) {
  const {ladeKI} = require('../../tests/rahmen.js'), E = ladeKI({mitNetz: false}), aus = [];
  const suche = (s, bewerter, budget) => {
    const {brett, gefangen, fehler} = M.nachspielen(s.zuege);
    if (fehler) throw new Error(`${s.name}: ${fehler}`);
    E.neueSuchpartie(); Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {adaptiveBudgetEnabled: 0, resignEnabled: 0, mctsFixedSims: 0, aiTimeBudget: budget, punkteBewertungAb: bewerter === 'punkte' ? 200 : 0});
    const b = Uint8Array.from(brett), h = new E.Stellungsgeschichte(), letzter = s.zuege[s.mc - 1]; h.add(E.computeZobrist(b), b);
    const t = performance.now(), r = E.getAIMove(b, 1 + s.mc % 2, h, {...gefangen}, s.mc, 'hard', 1, null, letzter >= 0 ? letzter : null, {gegnerPasste: letzter < 0}), ms = performance.now() - t;
    const sims = /^MCTS (\d+)/.exec(r.info || '');
    return {sims: sims ? +sims[1] : null, ms: Math.round(ms)};   /* null: kein Stein gesucht */
  };
  const liste = stellungen(archiv(), o.stellungen);
  for (const s of liste.slice(0, 2)) for (const w of ['heute', 'punkte']) suche(s, w, Math.min(o.budget, 1000));
  liste.forEach((s, k) => { const z = {name: s.name, zug: s.mc + 1}; for (const w of k % 2 ? ['punkte', 'heute'] : ['heute', 'punkte']) z[w] = suche(s, w, o.budget); aus.push(z); });
  return aus;
}
const kind = o => new Promise((ok, fehler) => {
  const k = spawn(process.execPath, [__filename, '--kind', JSON.stringify({budget: o.budget, stellungen: o.stellungen})]); let aus = '', err = '';
  k.stdout.on('data', d => { aus += d; }); k.stderr.on('data', d => { err += d; }); k.on('error', fehler);
  k.on('close', c => c === 0 ? ok(JSON.parse(aus)) : fehler(new Error(`Suchprozess Exit ${c}: ${err.slice(0, 400)}`)));
});
function fasse(prozesse, o) {
  const alle = prozesse.flat(), gut = alle.filter(z => z.heute.sims > 0 && z.punkte.sims > 0), w = {suchpaare: alle.length, ohneSuche: alle.length - gut.length};
  if (!gut.length) return w;
  for (const b of ['heute', 'punkte']) w[b] = {sims: median(gut.map(z => z[b].sims)), ms: median(gut.map(z => z[b].ms)), msMax: Math.max(...gut.map(z => z[b].ms))};
  w.verhaeltnis = median(gut.map(z => z.punkte.sims / z.heute.sims));
  w.budgetFuerZiel = Math.round(o.budget * o.ziel / w.heute.sims);   /* erste lineare Schätzung, keine Kalibrierung */
  return w;
}
async function gnugo(pfad, partien, n) {
  const v = spawnSync(pfad, ['--version'], {encoding: 'utf8', timeout: 60000}), version = v.stdout ? v.stdout.trim().split('\n')[0] : null;
  if (!version) return {version: null, gleich: 0, von: n};
  let gleich = 0;
  for (let k = 0; k < n; k++) { const p = partien.get(`${START + k * ABSTAND}-S`), g = await L.zaehlen(p, pfad); if (L.gnuOk(g) && g.stand === p.gnu.stand) gleich++; }
  return {version, gleich, von: n};
}
const befehl = (p, ...a) => { const r = spawnSync(p, a, {encoding: 'utf8'}); return r.status === 0 ? r.stdout.trim() : null; };
const rechner = () => ({system: `${os.platform()} ${os.release()}`, architektur: process.arch, cpu: (os.cpus()[0] || {}).model || null, kerne: os.cpus().length, speicherGB: Math.round(os.totalmem() / 2 ** 30),
  emuliert: os.platform() === 'darwin' ? befehl('sysctl', '-in', 'sysctl.proc_translated') === '1' : null, node: process.version});

async function probe(o) {
  const partien = archiv(), e = {rechner: rechner(), budget: o.budget, stellungen: o.stellungen, ziel: o.ziel, gnugo: await gnugo(o.gnugo, partien, o.zaehlpartien), suche: []};
  for (const n of o.gleichzeitig) { const einzeln = await Promise.all(Array.from({length: n}, () => kind(o))); e.suche.push({gleichzeitig: n, ...fasse(einzeln, o), einzeln}); }
  return e;
}
const gnuGut = e => e.gnugo.version === L.GNUGO && e.gnugo.gleich === e.gnugo.von;
function text(e) {
  const r = e.rechner, zahl = (x, n = 0) => x.toFixed(n).replace('.', ',');
  return [`**${r.cpu}**, ${r.kerne} Kerne, ${r.speicherGB} GB, ${r.system}, ${r.architektur}${r.emuliert ? ' (emuliert)' : ''}, Node ${r.node}`, '',
    `GNU Go: ${e.gnugo.version || 'fehlt'}, gleicher Stand wie im Archiv bei ${e.gnugo.gleich} von ${e.gnugo.von} Partien`, '',
    `| Prozesse gleichzeitig | Simulationen heute | Simulationen Punkte | Punkte/heute | längster Zug (ms) | Budget für ${e.ziel} Simulationen (ms, geschätzt) | ohne Suche |`, '|---:|---:|---:|---:|---:|---:|---:|',
    ...e.suche.map(s => s.heute ? `| ${s.gleichzeitig} | ${zahl(s.heute.sims)} | ${zahl(s.punkte.sims)} | ${zahl(s.verhaeltnis, 2)} | ${Math.max(s.heute.msMax, s.punkte.msMax)} | ${s.budgetFuerZiel} | ${s.ohneSuche} von ${s.suchpaare} |`
      : `| ${s.gleichzeitig} | – | – | – | – | – | ${s.ohneSuche} von ${s.suchpaare} |`), '',
    `Mediane über ${e.stellungen} Stellungen je Prozess bei ${e.budget} ms je Suche. Kein Ergebnis zur Spielstärke.`, ''].join('\n');
}
function lies(argv) {
  const o = {...STANDARD, gnugo: 'gnugo', gleichzeitig: [...new Set([1, os.cpus().length])]}, zahl = (w, v) => { if (!/^[1-9]\d*$/.test(v)) throw new Error(`${w} verlangt eine ganze Zahl ab 1`); return +v; };
  for (let i = 0; i < argv.length; i += 2) {
    const w = argv[i], v = argv[i + 1];
    if (v === undefined) throw new Error(`${w} hat keinen Wert`);
    if (w === '--aus') o.aus = v; else if (w === '--gnugo') o.gnugo = v; else if (w === '--budget') o.budget = zahl(w, v);
    else if (w === '--stellungen') { o.stellungen = zahl(w, v); if (o.stellungen > 15) throw new Error('--stellungen höchstens 15'); }
    else if (w === '--gleichzeitig') o.gleichzeitig = v.split(',').map(x => zahl(w, x)); else throw new Error(`${w} gibt es nicht`);
  }
  if (!o.aus) throw new Error('--aus fehlt');
  return o;
}

module.exports = {STANDARD, ZUEGE, median, archiv, stellungen, fasse, gnugo, gnuGut, probe, text, lies};
if (require.main === module) {
  if (process.argv[2] === '--kind') process.stdout.write(JSON.stringify(suchen(JSON.parse(process.argv[3]))));
  else (async () => {
    let o; try { o = lies(process.argv.slice(2)); } catch (f) { console.error(`Bedienfehler: ${f.message}`); process.exitCode = 2; return; }
    const e = await probe(o); fs.writeFileSync(o.aus, JSON.stringify(e, null, 1) + '\n'); console.log(text(e));
    if (!gnuGut(e)) { console.log('::error::GNU Go fehlt, hat eine andere Version oder zählt anders als im Archiv'); process.exitCode = 1; }
  })().catch(f => { console.error(f.stack || String(f)); process.exitCode = 1; });
}
