#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung (docs/bewertung-messlatte-vorabfestlegung.md): Ablauf der drei Stufen aus §9.

     auswahl     Dosis der Mischung, Teiler und Nullpunkte, nur an den Partien der Auswahl
     pruefung1   A und C2, ohne neue KataGo-Rechnung
     pruefung2   B, C1 und C3, mit KataGo

   Gerechnet wird nur in GitHub Actions (.github/workflows/bewertung-messlatte.yml), jede Stufe nach einem eigenen Go. Beide Prüfungen brauchen die
   Festlegung aus der Auswahl: FESTLEGUNG muss im Repo liegen, und ihre Prüfsumme muss im Doc stehen.

   Aufruf:
     node auswertung/bewertung-messlatte/lauf.js vorbereiten --aus <dir> --commit <40 Hex>
     node auswertung/bewertung-messlatte/lauf.js teil --stufe <Stufe> --teil <i> --alt <dir> --aus <dir> [--gnugo <pfad>] [--katago <pfad> --katago-bild <pfad> --modell <pfad>]
     node auswertung/bewertung-messlatte/lauf.js gegenprobe --stufe <Stufe> --teil <i> --alt <dir> --aus <dir>      unveränderte Engine, eigener Prozess
     node auswertung/bewertung-messlatte/lauf.js bericht --stufe <Stufe> --alt <dir> --roh <dir> --commit <40 Hex> --aus <dir>
     node auswertung/bewertung-messlatte/lauf.js gesamt --aus <dir>                                                 Tabelle über alle fünf Teile
   Bericht: Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. Die Konsole nennt nur Dauer und technische Fehler, nie ein Ergebnis. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), os = require('os');
const {spawnSync} = require('child_process');
const M = require('./material.js'), X = require('./engine.js'), K = require('./katago.js');

const STUFEN = ['auswahl', 'pruefung1', 'pruefung2'];
const DOC = 'docs/bewertung-messlatte-vorabfestlegung.md', ERGEBNISSE = 'docs/daten/bewertung-messlatte', FESTLEGUNG = `${ERGEBNISSE}/festlegung.json`;
const GNU_GRENZE = 10 * 60000;

/* ── Vorbereiten ────────────────────────────────────────────────────────── */
function vorbereiten(aus, commit) {
  const r = spawnSync('git', ['show', `${M.STAND}:index.html`], {cwd: M.WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) throw new Error(`git show ${M.STAND.slice(0, 8)}: ${String(r.stderr).trim()}`);
  if (M.sha256(r.stdout) !== M.SHA_INDEX) throw new Error('index.html am Messstand: Prüfsumme weicht ab');
  const kopie = X.werkzeugKopie(r.stdout.toString('utf8'));
  fs.mkdirSync(aus, {recursive: true});
  fs.writeFileSync(path.join(aus, 'index-original.html'), r.stdout);
  fs.writeFileSync(path.join(aus, 'index-werkzeug.html'), kopie);
  const meta = {commit, stand: M.STAND, index: M.SHA_INDEX, werkzeug: M.sha256(kopie)};
  fs.writeFileSync(path.join(aus, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  return meta;
}
/* Festlegung aus der Auswahl. Sie gilt erst, wenn ihre Prüfsumme im Doc steht: So liegt sie vor der Prüfung offen. */
function ladeFestlegung(wurzel = M.WURZEL) {
  const datei = path.join(wurzel, FESTLEGUNG);
  if (!fs.existsSync(datei)) throw new Error(`${FESTLEGUNG} fehlt: erst die Auswahl (§9 Schritt 2)`);
  const b = fs.readFileSync(datei), sha = M.sha256(b), f = JSON.parse(b.toString('utf8'));
  if (!fs.readFileSync(path.join(wurzel, DOC), 'utf8').includes(sha)) throw new Error(`Prüfsumme ${sha} von ${FESTLEGUNG} steht nicht in ${DOC}`);
  if (f.stand !== M.STAND) throw new Error('Festlegung stammt von einem anderen Stand');
  return {...f, sha};
}

/* ── Plan einer Stufe: gleich für Teile und Bericht ─────────────────────── */
function plan(m, stufe) {
  if (!STUFEN.includes(stufe)) throw new Error(`Stufe ${stufe} unbekannt`);
  const k = m.konfig, menge = stufe === 'auswahl' ? 'auswahl' : 'pruefung', p = {stufe, menge, teile: k.teile[stufe], suchen: [], entscheidungen: [], lagen: [], gnu: [], gnuProbe: [], kontrollen: new Set()};
  if (stufe === 'pruefung2') {
    p.entscheidungen = m.entscheidungen; p.lagen = m.lagen;
    p.kontrollen = new Set(M.gelost(m.lagen, s => M.LOSE.besuche(s.id)).slice(0, k.kontrollen).map(s => s.id));
  } else {
    p.suchen = m.stellungen[menge];
    const spiele = [...new Set(p.suchen.filter(s => s.quelle === 's').map(s => s.partie))], da = n => { const g = m.spiel.get(n); return M.gnuOk(g.gnu) && g.gnu.hash === g.hash; };
    p.gnu = spiele.filter(n => !da(n));
    p.gnuProbe = M.gelost(spiele.filter(da), n => M.LOSE.gnugo(m.spiel.get(n).nr)).slice(0, k.gnuProbe);
  }
  const alle = [...p.suchen, ...p.entscheidungen, ...p.lagen], ohneDoppelte = [...new Map(alle.map(s => [s.id, s])).values()];
  p.gegenprobe = M.gelost(ohneDoppelte, s => M.LOSE.gegenprobe(s.id)).slice(0, k.gegenprobe);
  p.farbtausch = new Set(M.gelost(ohneDoppelte, s => M.LOSE.farbtausch(s.id)).slice(0, k.farbtausch).map(s => s.id));
  return p;
}
/* Arbeit eines Teils: Partien bleiben bei den Suchen zusammen, sonst reihum */
function anteil(p, teil) {
  if (!(Number.isInteger(teil) && teil >= 0 && teil < p.teile)) throw new Error(`Teil ${teil} nicht in 0..${p.teile - 1}`);
  const reihum = l => l.filter((_, i) => i % p.teile === teil), namen = new Set(reihum([...new Set(p.suchen.map(s => s.partie))]));
  return {suchen: p.suchen.filter(s => namen.has(s.partie)), entscheidungen: reihum(p.entscheidungen), lagen: reihum(p.lagen), gnu: reihum([...p.gnu, ...p.gnuProbe]), gegenprobe: reihum(p.gegenprobe)};
}

/* ── Arbeit eines Teils ─────────────────────────────────────────────────── */
/* Suche einer Stellung als Datenzeile: gewählter Zug, Q, je Simulation das Wurzelkind und die Werte der Endstellung. voll = false: nur der heutige Bewerter. */
function sucheZeile(E, art, s, st, voll) {
  const kopf = {art, id: s.id, stellung: M.stellungsHash(st.brett, st.gefangen, st.amZug)}, r = X.suche(E, s.id, st);
  if (r.ohneSuche) return {zeile: {...kopf, ohneSuche: r.ohneSuche}, r: null};
  const w = r.sims.map(x => voll ? X.bewerte(E, x.ende, x.endeCap) : [E.evaluateBoard(x.ende, 1, x.endeCap)]);
  return {zeile: {...kopf, zug: r.zug, q: r.q, wurzelkind: r.sims.map(x => x.baum[0][0]), ende: w[0].map((_, i) => w.map(z => z[i]))}, r};
}
/* C1: eine geloste Simulation der Suche, Blatt und Endstellung aus demselben Satz */
const losSimulation = id => M.seed32(M.LOSE.simulation(id)) % X.SIMULATIONEN;
const fragenLage = (id, st, sim, kontrolle) => {
  const blatt = M.ausText(sim.blatt), ende = M.ausText(sim.ende);
  return {ausgang: K.frageStellung(`C1-ausgang-${id}`, st.brett, st.amZug), blatt: K.frageStellung(`C1-blatt-${id}`, blatt, sim.amZug), ende: K.frageStellung(`C1-ende-${id}`, ende, sim.endeAmZug),
          ...(kontrolle ? {ende512: K.frageStellung(`C1-ende512-${id}`, ende, sim.endeAmZug, K.BESUCHE_KONTROLLE)} : {})};
};
function lageZeile(E, s, st, kontrolle) {
  const {zeile, r} = sucheZeile(E, 'C1', s, st, false);
  if (!r) return {zeile, fragen: {}};
  const wahl = losSimulation(s.id), x = r.sims[wahl];
  zeile.wahl = wahl;
  zeile.sim = {baum: x.baum, blatt: M.brettText(x.blatt), blattGefangen: x.blattCap, amZug: x.amZug, roll: x.roll, ende: M.brettText(x.ende), endeGefangen: x.endeCap, endeAmZug: x.endeAmZug};
  return {zeile, fragen: fragenLage(s.id, st, zeile.sim, kontrolle)};
}
/* B und C3: geloste Kandidaten, je Kandidat die Werte von 64 Rollout-Enden */
const frageKandidat = (id, st, feld) => K.frageZuege(`B-${id}-${feld}`, [...st.zuege, feld]);
function entscheidungsZeile(E, s, st) {
  const {zeile, r} = sucheZeile(E, 'B', s, st, false), fragen = {};
  if (!r) return {zeile, fragen};
  zeile.kinder = r.kinder;
  zeile.kandidaten = X.waehleKandidaten(s.id, r.kinder).map(([feld, startgewicht]) => {
    const nach = X.nachKandidat(st, feld), roll = X.rollouts(E, s.id, feld, nach, st.amZug), w = roll.map(x => X.bewerte(E, x.ende, x.endeCap)), vz = st.amZug === 1 ? 1 : -1;
    if (roll.some((x, i) => x.wert !== vz * w[i][0])) throw new Error(`${s.id}: Rollout-Wert der Engine weicht vom nachgerechneten ab`);
    fragen[feld] = frageKandidat(s.id, st, feld);
    return {feld, startgewicht, ende: X.BEWERTER.map((_, i) => w.map(z => z[i]))};
  });
  return {zeile, fragen};
}
/* GNU Go Stufe 1, final_score mit Komi 7,5. Nur eine gescheiterte Sitzung läuft einmal neu. */
async function gnuZeile(m, name, gnugo, sitzung) {
  const p = m.spiel.get(name), r = M.nachspielen(p.zuege), folge = p.zuege.map((idx, k) => ({farbe: k % 2 ? 'W' : 'S', idx})), erwartet = M.brettText(r.brett);
  const einmal = async () => { try { return await sitzung(gnugo, folge, X.KOMI, erwartet, GNU_GRENZE); } catch (e) { return {stand: null, brettOk: false, fehler: [String(e.message || e)]}; } };
  let g = await einmal();
  if (!M.gnuOk(g)) g = {...await einmal(), ersterVersuch: g};
  return {art: 'gnu', id: name, hash: M.brettHash(r.brett), ...g};
}
function umgebung(o) {
  const cpu = (() => { try { return /model name\s*:\s*(.+)/.exec(fs.readFileSync('/proc/cpuinfo', 'utf8'))[1].trim(); } catch (e) { if (process.platform !== 'darwin') return null; try { return require('child_process').execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], {encoding: 'utf8'}).trim() || null; } catch (e2) { return null; } } })();
  const version = (p, a) => { const r = p ? spawnSync(p, a, {encoding: 'utf8', timeout: 60000}) : null; return r && r.stdout ? r.stdout.trim().split('\n')[0] : null; };
  return {cpu, kerne: os.cpus().length, node: process.version, gnugo: version(o.gnugo, ['--version']), katago: version(o.katago, ['version'])};
}
const kopfDatei = (o, rest) => ({stufe: o.stufe, teil: o.teil, ...JSON.parse(fs.readFileSync(path.join(o.alt, 'meta.json'), 'utf8')), ...rest});
const schreibeZeilen = (datei, zeilen) => fs.writeFileSync(datei, zlib.gzipSync(zeilen.map(z => JSON.stringify(z) + '\n').join('')));

async function teil(o) {
  const t0 = Date.now(), m = o.material || M.baue(M.liesQuellen()), p = plan(m, o.stufe), a = anteil(p, o.teil), festlegung = o.stufe === 'auswahl' ? null : (o.festlegung || ladeFestlegung()).sha;
  if (m.gruende.length) throw new Error(`Material: ${m.gruende.slice(0, 3).join('; ')}`);
  const E = X.ladeEngine(path.join(o.alt, 'index-werkzeug.html')), zeilen = [], offen = [], hole = s => M.hole(m, s);
  fs.mkdirSync(o.aus, {recursive: true});
  for (const s of a.suchen) zeilen.push(sucheZeile(E, 'A', s, hole(s), true).zeile);
  for (const [liste, f] of [[a.lagen, s => lageZeile(E, s, hole(s), p.kontrollen.has(s.id))], [a.entscheidungen, s => entscheidungsZeile(E, s, hole(s))]])
    for (const s of liste) { const {zeile, fragen} = f(s); zeilen.push(zeile); for (const [was, frage] of Object.entries(fragen)) offen.push({zeile, was, frage}); }
  const t1 = Date.now();
  for (const n of a.gnu) zeilen.push(await gnuZeile(m, n, o.gnugo, o.sitzung || require('../aufgabe-q/lauf.js').gnuSitzung));
  const t2 = Date.now(), sha = f => f ? M.sha256(fs.readFileSync(f)) : null;
  if (offen.length) {
    const antworten = K.rechne(offen.map(x => x.frage), {katago: o.katago, modell: o.modell, cfg: path.join(M.WURZEL, M.DATEIEN.cfg[0])});
    for (const {zeile, was, frage} of offen) (zeile.katago = zeile.katago || {})[was] = {frage, antwort: antworten.get(frage.id)};
  }
  schreibeZeilen(path.join(o.aus, `roh-${o.teil}.jsonl.gz`), zeilen);
  const kopf = kopfDatei(o, {festlegung, katago: sha(o.katagoBild), netz: sha(o.modell), umgebung: umgebung(o)});
  fs.writeFileSync(path.join(o.aus, `meta-${o.teil}.json`), JSON.stringify(kopf) + '\n');
  const s = x => Math.round(x / 1000), text = `Teil ${o.teil} (${o.stufe}): ${s(Date.now() - t0)} s, davon Engine ${s(t1 - t0)} s, GNU Go ${s(t2 - t1)} s, KataGo ${s(Date.now() - t2)} s; ${zeilen.length} Datensätze, ${offen.length} Anfragen an KataGo`;
  fs.writeFileSync(path.join(o.aus, `zeit-${o.teil}.txt`), text + '\n');
  console.log(text);
}
/* §7 Nr. 5: dieselben Suchen mit der unveränderten Datei, in einem eigenen Prozess */
function gegenprobe(o) {
  const m = o.material || M.baue(M.liesQuellen()), p = plan(m, o.stufe), a = anteil(p, o.teil), E = X.ladeEngine(path.join(o.alt, 'index-original.html')), aus = [];
  for (const s of a.gegenprobe) {
    const r = X.suche(E, s.id, M.hole(m, s), {mitschreiben: false});
    aus.push({art: 'original', id: s.id, ...(r.ohneSuche ? {ohneSuche: r.ohneSuche} : {zug: r.zug, q: r.q})});
  }
  fs.mkdirSync(o.aus, {recursive: true});
  schreibeZeilen(path.join(o.aus, `original-${o.teil}.jsonl.gz`), aus);
  console.log(`Gegenprobe Teil ${o.teil}: ${aus.length} Stellungen mit der unveränderten Engine`);
}

/* ── Aufruf ─────────────────────────────────────────────────────────────── */
function optionen(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i += 2) {
    const m = /^--([a-z]+(?:-[a-z]+)*)$/.exec(argv[i]);
    if (!m || argv[i + 1] === undefined) throw Object.assign(new Error(`Aufruf: ${argv[i]} unbekannt oder ohne Wert`), {aufruf: true});
    o[m[1].replace(/-(.)/g, (_, c) => c.toUpperCase())] = argv[i + 1];
  }
  if (o.teil !== undefined) o.teil = Number(o.teil);
  return o;
}
async function main(argv) {
  const [befehl, ...rest] = argv, o = optionen(rest);
  const braucht = (...namen) => { for (const n of namen) if (o[n] === undefined) throw Object.assign(new Error(`--${n} fehlt`), {aufruf: true}); };
  const commit = () => { braucht('commit'); if (!/^[0-9a-f]{40}$/.test(o.commit)) throw Object.assign(new Error('--commit verlangt 40 Hex-Zeichen'), {aufruf: true}); };
  if (o.stufe !== undefined && !STUFEN.includes(o.stufe)) throw Object.assign(new Error(`--stufe ${STUFEN.join('|')}`), {aufruf: true});
  if (befehl === 'vorbereiten') { braucht('aus'); commit(); vorbereiten(o.aus, o.commit); return 0; }
  if (befehl === 'teil') { braucht('stufe', 'teil', 'alt', 'aus', ...(o.stufe === 'pruefung2' ? ['katago', 'katagoBild', 'modell'] : ['gnugo'])); await teil(o); return 0; }
  if (befehl === 'gegenprobe') { braucht('stufe', 'teil', 'alt', 'aus'); gegenprobe(o); return 0; }
  if (befehl === 'bericht') { braucht('stufe', 'alt', 'roh', 'aus'); commit(); return require('./bericht.js').schreibe(o); }
  if (befehl === 'gesamt') { braucht('aus'); return require('./bericht.js').gesamt(o); }
  throw Object.assign(new Error('Befehl: vorbereiten | teil | gegenprobe | bericht | gesamt'), {aufruf: true});
}
module.exports = {STUFEN, DOC, ERGEBNISSE, FESTLEGUNG, vorbereiten, ladeFestlegung, plan, anteil, sucheZeile, losSimulation, fragenLage, lageZeile, frageKandidat, entscheidungsZeile, gnuZeile, teil, gegenprobe,
                 schreibeZeilen, optionen, main};
if (require.main === module) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e.aufruf ? `Bedienfehler: ${e.message}` : e.stack || String(e)); process.exitCode = 2; });
