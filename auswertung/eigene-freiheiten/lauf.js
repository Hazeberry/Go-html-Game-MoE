#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten (docs/eigene-freiheiten-vorabfestlegung.md §3 und Nachtrag 3): Ablauf der Messung.

   Gespielt und gerechnet wird nur im Workflow .github/workflows/eigene-freiheiten-messung.yml, einmal und erst nach Hazeberrys Go. Überall sonst endet jeder
   Befehl mit einem Aufruffehler, auch in den Tests der CI.

   Aufruf:
     node auswertung/eigene-freiheiten/lauf.js vorab --aus <dir> --commit <40 Hex>                            wie vorbereiten, dazu die Stellungen aus B und C1
     node auswertung/eigene-freiheiten/lauf.js vorbereiten --aus <dir> --commit <40 Hex>                      Prüfsummen, Werkzeug-Kopie der index.html
     node auswertung/eigene-freiheiten/lauf.js partien --teil <i> --alt <dir> --aus <dir>                     Partien spielen; GNUGO und FUEGO nennen die Programme
     node auswertung/eigene-freiheiten/lauf.js plan --alt <dir> --partien <dir> --aus <dir>                   Partien prüfen, Entscheidungen festlegen; Exit 1 bei einem Verstoß
     node auswertung/eigene-freiheiten/lauf.js teil --teil <i> --alt <dir> --plan <dir> --aus <dir> --katago <pfad> --katago-bild <pfad> --modell <pfad>
     node auswertung/eigene-freiheiten/lauf.js gegenprobe --teil <i> --alt <dir> --plan <dir> --aus <dir>     unveränderte Engine, eigener Prozess
     node auswertung/eigene-freiheiten/lauf.js bericht --alt <dir> --partien <dir> --roh <dir> --commit <40 Hex> --aus <dir>
   Bericht: Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. Die Konsole nennt nur Dauer, Umfang und technische Fehler, nie ein Ergebnis, auch nicht von Partien. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), zlib = require('zlib');
const {spawnSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js'), X = require('../bewertung-messlatte/engine.js'), K = require('../bewertung-messlatte/katago.js'), L = require('../bewertung-messlatte/lauf.js');
const {mulberry32} = require('../endspiel/passregel-lib.js');
const N = require('../zugpaare/engine.js'), F = require('../zugpaare/fragen.js'), P = require('./plan.js'), Q = require('./fragen.js');

const PARTIE_FRIST_MS = 30 * 60000, FREMDE = {g: 'GNU Go', f: 'Fuego'};
const sha = datei => M.sha256(fs.readFileSync(datei)), gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const leseZeilen = datei => zlib.gunzipSync(fs.readFileSync(datei)).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)), leseJson = datei => JSON.parse(fs.readFileSync(datei, 'utf8'));

/* ── Sperre ─────────────────────────────────────────────────────────────── */
/* MESSUNG_EIGENE_FREIHEITEN setzt nur der eigene Workflow, weder ein lokaler Aufruf noch ein Test in der CI */
function verlangeWorkflow() {
  if (process.env.GITHUB_ACTIONS !== 'true' || process.env.MESSUNG_EIGENE_FREIHEITEN !== 'ja') throw Object.assign(new Error('gemessen wird nur im Workflow eigene-freiheiten-messung.yml in GitHub Actions'), {aufruf: true});
}
/* An einer Partie aus §3 wird nur dort gespielt und gesucht. Es zählt allein der Seed, den das Programm bekommt oder aus dem gelost wird, nicht Name, Spielplan oder
   Einstellungen des Aufrufers. Was keine ganze Zahl ist, lässt sich nicht vergleichen und gilt deshalb als gesperrt. */
const GEMESSEN = new Set(P.spielplan().map(p => p.seed)), vorDemStart = seeds => { if (seeds.some(s => !Number.isInteger(s) || GEMESSEN.has(s))) verlangeWorkflow(); };
/* Der Spielplan aus §3. Tests geben eigene Angaben mit fremden Seeds herein, ohne sie führt kein Weg an der Sperre vorbei. */
function konfigVon(o) { if (o.konfig) return o.konfig; verlangeWorkflow(); return P.KONFIG; }
/* Normalformen der Stellungen aus B und C1, aus dem Archiv. In diesem Werkzeug führt kein anderer Weg dorthin, deshalb sitzt die Sperre auch hier. */
function ausArchiv() {
  verlangeWorkflow();
  const m = M.baue(M.liesQuellen());
  if (m.gruende.length) throw new Error(`Stellungen aus B und C1: ${m.gruende.slice(0, 5).join('; ')}`);
  return new Set([...m.entscheidungen, ...m.lagen].map(s => M.normalform(M.hole(m, s).brett)));
}

/* ── Vorbereiten ────────────────────────────────────────────────────────── */
function vorbereiten(o) {
  M.liesDatei('cfg');
  /* gnugo-duell.js lädt die index.html neben sich, nicht die aus dem Messstand: Beide müssen dieselbe sein */
  if (sha(path.join(M.WURZEL, 'index.html')) !== M.SHA_INDEX) throw new Error('index.html im Arbeitsverzeichnis: Prüfsumme weicht vom Messstand ab');
  return L.vorbereiten(o.aus, o.commit);
}
/* Einmal vor allem anderen: Was erst nach den Partien gebraucht wird, soll nicht erst dann fehlen */
function vorab(o) {
  vorbereiten(o);
  console.log(`Prüfsummen stimmen, ${ausArchiv().size} verschiedene Stellungen aus B und C1`);
}
function maschine() {
  const cpu = (() => { try { return /model name\s*:\s*(.+)/.exec(fs.readFileSync('/proc/cpuinfo', 'utf8'))[1].trim(); } catch (e) { if (process.platform !== 'darwin') return null; try { return require('child_process').execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], {encoding: 'utf8'}).trim() || null; } catch (e2) { return null; } } })();
  return {cpu, kerne: os.cpus().length, node: process.version};
}
const ersteZeile = (programm, ...argumente) => { const r = spawnSync(programm, argumente, {encoding: 'utf8', timeout: 60000}); return r.stdout ? r.stdout.trim().split('\n')[0] : null; };

/* ── Partien ────────────────────────────────────────────────────────────── */
/* Die Ausgabe der Programme nennt Sieger. Sie geht in eine Datei, nie auf die Konsole. */
function starte(programm, argumente, {env, log, frist}) {
  const r = spawnSync(programm, argumente, {cwd: M.WURZEL, env: {...process.env, ...env}, encoding: 'utf8', maxBuffer: 64 << 20, timeout: frist});
  fs.writeFileSync(log, `${r.stdout || ''}${r.stderr || ''}${r.error ? `\n${r.error.message}\n` : ''}`);
  if (r.error || r.status !== 0) throw new Error(`${path.basename(argumente[0])}: ${r.error ? r.error.message : `Exit ${r.status}`}, siehe ${path.basename(log)}`);
}
/* Selbstspiel: je Partie ein Prozess. Vom Rohdump bleibt, was Bedingungen und Zugfolge belegt. */
function selbstspiel(o, p, konfig) {
  vorDemStart([p.seed]);
  const f = endung => path.join(o.aus, `${p.partie}.${endung}`), spec = P.spec(konfig);
  for (const e of ['json', 'roh.jsonl']) fs.rmSync(f(e), {force: true});   /* der Rohdump wird sonst angehängt */
  starte(process.execPath, [path.join(M.WURZEL, 'ab-harness.js'), '--html', path.join(o.alt, 'index-original.html'), '--games', '1', '--seed', String(p.seed), '--budget', '250', '--maxmoves', String(konfig.maxZuege),
    '--komi', String(X.KOMI), '--A', spec, '--B', spec, '--json', f('json'), '--roh', f('roh.jsonl')], {log: f('log.txt'), frist: PARTIE_FRIST_MS});
  const {konfig: k} = leseJson(f('json')), zeilen = fs.readFileSync(f('roh.jsonl'), 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
  if (zeilen.length !== 1) throw new Error(`${p.partie}: ${zeilen.length} Partien im Rohdump statt einer`);
  const [r] = zeilen;
  for (const e of ['json', 'roh.jsonl']) fs.rmSync(f(e));
  return {partie: p.partie, quelle: 's', nr: p.nr, seed: r.seed, paramsHash: r.params_hash, konfig: {A: k.A, B: k.B, budgetMs: k.budgetMs, komi: k.komi, modus: k.modus, abgeschlossen: k.abgeschlossen}, aufgabe: r.aufgabe, sieger: r.sieger,
          brett: r.final_board_hash, gefangen: r.gefangene, sims: r.ereignisse.map(e => e.sims), zuege: r.ereignisse.map(e => M.zuGtp(e.idx))};
}
/* Gegen GNU Go und Fuego: ein Block aufeinanderfolgender Nummern mit spielen.sh, Arm D (heutiger Standard) ohne Vorgabe wie im Archiv der Messlatte */
function fremde(o, quelle, liste, konfig) {
  if (!liste.length) return [];
  /* Gespielt werden so viele Partien, wie die Liste lang ist, ab der ersten Nummer. gnugo-duell.js macht aus Seed und Nummer den Seed der Partie. */
  const roh = path.join(o.aus, `${quelle}-${o.teil}.roh.jsonl`), seed = konfig.seeds[quelle], ab = liste[0].nr;
  vorDemStart(liste.map((_, i) => seed * 100000 + ab + i));
  starte('bash', [path.join(M.WURZEL, 'auswertung', 'komponenten', 'spielen.sh'), quelle, 'D', String(ab), String(liste.length), String(seed), roh],
    {env: {ARME: path.join(M.WURZEL, 'auswertung', 'komponenten', 'arme-o.sh'), VORGABE: '0', SIMS: String(konfig.simulationen), SCHAETZUNG: P.SCHAETZUNG.join(','), DUELL_ZUSATZ: '--lauf-protokoll'}, log: path.join(o.aus, `${quelle}-${o.teil}.log.txt`), frist: liste.length * PARTIE_FRIST_MS});
  const zeilen = fs.readFileSync(roh, 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
  fs.rmSync(roh);
  return zeilen.map(z => ({partie: `${quelle}${seed * 100000 + z.nr}`, quelle, ...z}));
}
function partien(o) {
  const konfig = konfigVon(o), t0 = Date.now(), meine = P.partienTeil(o.teil, konfig), gnugo = process.env.GNUGO || '/usr/games/gnugo', fuego = process.env.FUEGO || path.join(M.WURZEL, 'fuego-bin', 'fuego');
  fs.mkdirSync(o.aus, {recursive: true});
  const zeilen = meine.s.map(p => selbstspiel(o, p, konfig));
  for (const q of Object.keys(FREMDE)) zeilen.push(...fremde(o, q, meine[q], konfig));
  L.schreibeZeilen(path.join(o.aus, `partien-${o.teil}.jsonl.gz`), zeilen);
  /* duell: Prüfsumme der index.html, die gnugo-duell.js geladen hat */
  const kopf = {teil: o.teil, ...leseJson(path.join(o.alt, 'meta.json')), duell: sha(path.join(M.WURZEL, 'index.html')), umgebung: {...maschine(), gnugo: ersteZeile(gnugo, '--version'), fuego: fs.existsSync(fuego) ? sha(fuego) : null}};
  fs.writeFileSync(path.join(o.aus, `kopf-${o.teil}.json`), JSON.stringify(kopf) + '\n');
  console.log(`Partien Teil ${o.teil}: ${zeilen.length} Partien in ${Math.round((Date.now() - t0) / 1000)} s`);
}
/* Liest aus einem Ordner die Dateien aller Teile. arten: {Feld: [Name, Endung, lies, zuTeil]}, die Datei zu Teil 3 heißt <Name>-3.<Endung>, auch wenn sie leer ist.
   zuTeil(Datensatz) ist der Teil, zu dem er gehört. Bei Partien und Entscheidungen sagt das allein die Kennung, nicht ein Feld, das jemand dazuschreibt.
   Rückgabe {daten: {Feld: [Datensätze]}, gruende}: Jede fehlende, unlesbare oder überzählige Datei ist ein Grund, ebenso eine mit Datensätzen eines anderen Teils. Was
   lesbar ist, wird trotzdem gelesen. Nur die Protokolle der Programme (.log.txt) dürfen außerdem dort liegen. */
function ladeTeile(dir, was, konfig, arten) {
  const da = new Set(fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => !n.endsWith('.log.txt')) : []), daten = {}, gruende = [], fehlt = [];
  for (const [feld, [name, endung, lies, zuTeil]] of Object.entries(arten)) {
    daten[feld] = [];
    for (let t = 0; t < konfig.teile; t++) {
      const datei = `${name}-${t}.${endung}`;
      if (!da.delete(datei)) { fehlt.push(datei); continue; }
      try {
        const zeilen = lies(path.join(dir, datei)), fremd = zeilen.filter(z => zuTeil(z) !== t).length;
        if (fremd) gruende.push(`Vollständigkeit: ${was}: ${datei} enthält Datensätze, die nicht zu Teil ${t} gehören (${fremd})`);
        daten[feld].push(...zeilen);
      } catch (e) { gruende.push(`Vollständigkeit: ${was}: ${datei} ist nicht lesbar (${e.message})`); }
    }
  }
  if (fehlt.length) gruende.unshift(`Vollständigkeit: ${was}: es fehlt ${fehlt.join(', ')}`);
  if (da.size) gruende.push(`Vollständigkeit: ${was}: nicht vorgesehen ist ${[...da].sort().join(', ')}`);
  return {daten, gruende};
}
/* Eine Kopfdatei nennt ihren Teil selbst */
const kopfdatei = name => [name, 'json', f => [leseJson(f)], z => z.teil];
/* partienDateien: Verstöße an den Dateien, pruefePlan nennt sie zuerst */
function ladePartien(dir, konfig) {
  const teile = P.spielTeile(konfig), {daten, gruende} = ladeTeile(dir, 'Partien', konfig, {partien: ['partien', 'jsonl.gz', leseZeilen, z => teile.get(z.partie)], koepfe: kopfdatei('kopf')});
  return {...daten, partienDateien: gruende};
}
/* Regel 1: Jeder Teil hat genau eine Kopfdatei, und sie nennt die erwarteten Werte */
function pruefeKoepfe(was, koepfe, teile, soll) {
  const gruende = [];
  for (let t = 0; t < teile; t++) {
    const k = koepfe.filter(x => x.teil === t);
    if (k.length !== 1) { gruende.push(`Vollständigkeit: ${was}, Teil ${t}: ${k.length} Kopfdateien statt einer`); continue; }
    for (const [f, w] of Object.entries(soll)) if (k[0][f] !== w) gruende.push(`Regel 1: ${was}, Teil ${t}: ${f} ist ${String(k[0][f]).slice(0, 12)} statt ${String(w).slice(0, 12)}`);
  }
  if (koepfe.some(x => !(Number.isInteger(x.teil) && x.teil >= 0 && x.teil < teile))) gruende.push(`Vollständigkeit: ${was}: Kopfdatei eines fremden Teils`);
  return gruende;
}
const kopfSoll = meta => ({commit: meta.commit, stand: M.STAND, index: M.SHA_INDEX, werkzeug: meta.werkzeug});

/* ── Plan ───────────────────────────────────────────────────────────────── */
/* Gleich für den Job „plan“ und den Bericht. Ein Verstoß zeigt sich so schon vor den Stunden mit KataGo. */
function pruefePlan({partien, koepfe, partienDateien}, bekannt, meta, konfig) {
  const plan = P.plane(partien, bekannt, konfig);
  plan.gruende.unshift(...partienDateien, ...pruefeKoepfe('Partien', koepfe, konfig.teile, {...kopfSoll(meta), duell: M.SHA_INDEX}));
  /* gezählt wird erst, wenn alle Partien stimmen: Sonst fehlten hier nur noch einmal dieselben */
  if (!plan.gruende.length) plan.gruende.push(...P.pruefeZahlen([...plan.entscheidungen, ...plan.ausfaelle].map(e => e.id), konfig));
  return plan;
}
function planen(o) {
  const konfig = konfigVon(o), plan = pruefePlan(ladePartien(o.partien, konfig), o.bekannt || ausArchiv(), leseJson(path.join(o.alt, 'meta.json')), konfig);
  if (plan.gruende.length) {
    console.error(`KEIN URTEIL, ${plan.gruende.length} Verstöße, zuerst:\n${plan.gruende.slice(0, 20).join('\n')}`);
    return 1;
  }
  fs.mkdirSync(o.aus, {recursive: true});
  const {farbtausch, gegenprobe, wiederholung} = plan;
  fs.writeFileSync(path.join(o.aus, 'plan.json'), JSON.stringify({entscheidungen: plan.entscheidungen.map(e => ({...e, zuege: plan.spiel.get(e.partie).zuege.slice(0, e.halbzug)})), farbtausch, gegenprobe, wiederholung}) + '\n');
  console.log(`${plan.entscheidungen.length} Entscheidungen, ${plan.ausfaelle.length} schon vor der Suche ausgefallen`);
  return 0;
}
/* Suche und Rollouts lost die Kennung der Entscheidung, darin steht der Seed der Partie */
function liesPlan(dir) {
  const plan = leseJson(path.join(dir, 'plan.json'));
  vorDemStart(plan.entscheidungen.map(e => Number((/^[sgf](\d+)-\d+$/.exec(e.id) || [])[1])));
  return plan;
}
const kennung = (s, st) => ({id: s.id, stellung: M.stellungsHash(st.brett, st.gefangen, st.amZug)});

/* ── Suche und Rollouts ─────────────────────────────────────────────────── */
/* Ein Brett in den Zahlen, die der Bericht braucht, aus Sicht der ziehenden Seite */
const zerlege = (E, brett, gefangen, seite) => ({...N.zerlege(E, brett, gefangen, seite), einmal: Q.einmal(brett, seite)});
/* Farbtausch (§9 Nr. 4): die sechs Teile wie in der Zugpaar-Diagnose, dazu tauschen die beiden Zahlen freier Punkte ihre Rollen */
const farbtauschStimmt = (E, brett, gefangen, seite) => N.farbtausch(E, brett, gefangen, seite) && gleich(Q.einmal(brett.map(c => c ? 3 - c : 0), seite), Q.einmal(brett, seite).reverse());
function entscheidungsZeile(E, s, st, mitFarbtausch) {
  const r = X.suche(E, s.id, st), seite = st.amZug, bretter = [], zeile = kennung(s, st);
  if (r.ohneSuche) { zeile.ohneSuche = r.ohneSuche; bretter.push([st.brett, st.gefangen]); }
  else {
    Object.assign(zeile, {zug: r.zug, q: r.q, kinder: r.kinder});
    zeile.kandidaten = X.waehleKandidaten(s.id, r.kinder).map(([feld, startgewicht]) => {
      const nach = X.nachKandidat(st, feld), roll = X.rollouts(E, s.id, feld, nach, seite, F.KURZ), ende = roll.map(x => zerlege(E, x.ende, x.endeCap, seite));
      bretter.push([nach.brett, nach.gefangen], ...roll.map(x => [x.ende, x.endeCap]));
      /* heute ist bei Rollouts der Wert, den die Engine selbst nahm; ihn müssen die Teile ergeben */
      return {feld, startgewicht, nach: zerlege(E, nach.brett, nach.gefangen, seite), roll: {heute: roll.map(x => x.wert), teile: F.TEILE.map((_, t) => ende.map(x => x.teile[t])), einmal: [0, 1].map(j => ende.map(x => x.einmal[j]))}};
    });
  }
  if (mitFarbtausch) zeile.farbtausch = {bretter: bretter.length, falsch: bretter.filter(([b, g]) => !farbtauschStimmt(E, b, g, seite)).length};
  return zeile;
}
function teil(o) {
  const t0 = Date.now(), plan = liesPlan(o.plan), E = X.ladeEngine(path.join(o.alt, 'index-werkzeug.html')), [farbtausch, wiederholung] = [plan.farbtausch, plan.wiederholung].map(l => new Set(l)), zeilen = [], fragen = [], nochmal = [];
  fs.mkdirSync(o.aus, {recursive: true});
  for (const s of plan.entscheidungen.filter(e => e.teil === o.teil)) {
    const st = P.stellungVon(s.zuege, s), zeile = entscheidungsZeile(E, s, st, farbtausch.has(s.id)), frage = (feld, wo) => ({zeile, wo, feld, frage: L.frageKandidat(s.id, st, feld)});
    zeilen.push(zeile);
    if (zeile.ohneSuche) continue;
    fragen.push(...zeile.kandidaten.map(k => frage(k.feld, 'katago')));
    /* wiederholt wird das Urteil zum ersten gelosten Kandidaten, in einem zweiten Durchgang und damit in einem neuen Prozess von KataGo */
    if (wiederholung.has(s.id)) nochmal.push(frage(zeile.kandidaten[0].feld, 'wiederholt'));
  }
  const t1 = Date.now();
  for (const liste of [fragen, nochmal]) {
    if (!liste.length) continue;
    const antworten = K.rechne(liste.map(x => x.frage), {katago: o.katago, modell: o.modell, cfg: path.join(M.WURZEL, M.DATEIEN.cfg[0])});
    /* gespeichert wird nur die Antwort: Ihre Kennung enthält den Hash der Zugfolge, der Bericht baut die Anfrage selbst neu */
    for (const {zeile, wo, feld, frage} of liste) (zeile[wo] = zeile[wo] || {})[feld] = antworten.get(frage.id);
  }
  L.schreibeZeilen(path.join(o.aus, `roh-${o.teil}.jsonl.gz`), zeilen);
  const meta = {teil: o.teil, ...leseJson(path.join(o.alt, 'meta.json')), katago: sha(o.katagoBild), netz: sha(o.modell), konfiguration: sha(path.join(M.WURZEL, M.DATEIEN.cfg[0])), umgebung: {...maschine(), katago: ersteZeile(o.katago, 'version')}};
  fs.writeFileSync(path.join(o.aus, `meta-${o.teil}.json`), JSON.stringify(meta) + '\n');
  const s = x => Math.round(x / 1000);
  console.log(`Teil ${o.teil}: ${zeilen.length} Entscheidungen in ${s(Date.now() - t0)} s, davon Suchen und Rollouts ${s(t1 - t0)} s`);
}

/* ── Gegenprobe (§9 Nr. 6) ──────────────────────────────────────────────── */
/* Die Wurzelliste liest eine Hülle um _mctsWurzelKinder mit, der Text der Datei bleibt unverändert. Jede Suche baut die Liste genau einmal. */
function mitWurzelliste(f) {
  const echt = globalThis._mctsWurzelKinder, gesehen = [];
  if (typeof echt !== 'function') throw new Error('Gegenprobe: _mctsWurzelKinder gibt es in dieser Engine nicht');
  globalThis._mctsWurzelKinder = liste => { const kinder = echt(liste); gesehen.push(kinder.map(k => [k.idx, k.P])); return kinder; };
  try { return {r: f(), gesehen}; } finally { globalThis._mctsWurzelKinder = echt; }
}
/* 64 Rollouts mit der Funktion der unveränderten Engine, nur die Werte */
function rolloutWerte(E, id, feld, nach, amZug) {
  X.setzeStandard(E);
  const ko = E.koNachZug(nach.brett, feld, nach.geschlagen), alt = Math.random;
  Math.random = mulberry32(M.seed32(M.LOSE.rollout(id, feld)));
  try { return Array.from({length: F.KURZ}, () => E.rollout(nach.brett, 3 - amZug, null, nach.gefangen, E.PARAMS.mctsRolloutDepth, amZug, ko, Infinity)); } finally { Math.random = alt; }
}
function originalZeile(E, s, st) {
  const {r, gesehen} = mitWurzelliste(() => X.suche(E, s.id, st, {mitschreiben: false}));
  if (r.ohneSuche) return {...kennung(s, st), ohneSuche: r.ohneSuche};
  if (gesehen.length !== 1) throw new Error(`${s.id}: ${gesehen.length} Wurzellisten in einer Suche`);
  const [kinder] = gesehen;
  return {...kennung(s, st), zug: r.zug, q: r.q, kinder, roll: Object.fromEntries(X.waehleKandidaten(s.id, kinder).map(([feld]) => [feld, rolloutWerte(E, s.id, feld, X.nachKandidat(st, feld), st.amZug)]))};
}
function gegenprobe(o) {
  const plan = liesPlan(o.plan), gelost = new Set(plan.gegenprobe), E = X.ladeEngine(path.join(o.alt, 'index-original.html'));
  const zeilen = plan.entscheidungen.filter(e => e.teil === o.teil && gelost.has(e.id)).map(s => originalZeile(E, s, P.stellungVon(s.zuege, s)));
  fs.mkdirSync(o.aus, {recursive: true});
  L.schreibeZeilen(path.join(o.aus, `original-${o.teil}.jsonl.gz`), zeilen);
  console.log(`Gegenprobe Teil ${o.teil}: ${zeilen.length} Stellungen mit der unveränderten Engine`);
}

/* ── Aufruf ─────────────────────────────────────────────────────────────── */
const BEFEHLE = {
  vorab: [['aus', 'commit'], o => { vorab(o); return 0; }],
  vorbereiten: [['aus', 'commit'], o => { vorbereiten(o); return 0; }],
  partien: [['teil', 'alt', 'aus'], o => { partien(o); return 0; }],
  plan: [['alt', 'partien', 'aus'], planen],
  teil: [['teil', 'alt', 'plan', 'aus', 'katago', 'katagoBild', 'modell'], o => { teil(o); return 0; }],
  gegenprobe: [['teil', 'alt', 'plan', 'aus'], o => { gegenprobe(o); return 0; }],
  bericht: [['alt', 'partien', 'roh', 'commit', 'aus'], o => require('./bericht.js').schreibe(o)]
};
/* befehle ist in den Tests ein Ersatz */
function main(argv, befehle = BEFEHLE) {
  const [name, ...rest] = argv, falsch = text => Object.assign(new Error(text), {aufruf: true}), wort = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  if (!Object.hasOwn(befehle, name)) throw falsch(`Befehl: ${Object.keys(befehle).join(' | ')}`);
  const [braucht, los] = befehle[name], o = L.optionen(rest);
  for (const k of Object.keys(o)) if (!braucht.includes(k)) throw falsch(`--${wort(k)} gibt es bei ${name} nicht`);
  for (const k of braucht) if (o[k] === undefined) throw falsch(`--${wort(k)} fehlt`);
  if (o.commit !== undefined && !/^[0-9a-f]{40}$/.test(o.commit)) throw falsch('--commit verlangt 40 Hex-Zeichen');
  if (o.teil !== undefined && !(Number.isInteger(o.teil) && o.teil >= 0 && o.teil < P.KONFIG.teile)) throw falsch(`--teil verlangt eine Zahl von 0 bis ${P.KONFIG.teile - 1}`);
  /* schon hier, damit ein gesperrter Aufruf auch nichts schreibt */
  verlangeWorkflow();
  return los(o);
}

module.exports = {BEFEHLE, konfigVon, ausArchiv, vorbereiten, vorab, selbstspiel, fremde, partien, ladeTeile, kopfdatei, ladePartien, leseZeilen, leseJson, pruefeKoepfe, kopfSoll, pruefePlan, planen, entscheidungsZeile, teil, mitWurzelliste, originalZeile, gegenprobe, main};
if (require.main === module) { try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.aufruf ? `Bedienfehler: ${e.message}` : e.stack || String(e)); process.exitCode = 2; } }
