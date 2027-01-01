// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche, Stufe 2 (docs/punkte-bewertung-stufe2-vorabfestlegung.md): alles, was vor den Läufen feststeht.
   Versionen, Umfang, Grenzen, Spielplan (§3, §4), die 120 Suchstellungen und die Testbretter der Vorprüfung (§2). Hier wird nichts gemessen. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), {spawnSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js'), {mulberry32} = require('../endspiel/passregel-lib.js');

/* STAND: Spiel und Harness beider Seiten. REFERENZ: das Spiel vor der schnelleren Zählung, nur für Variante B und den Vergleich der Zählung. */
const STAND = '640d80f4edefe5974ae33dfdc227f6ccafc0e947', REFERENZ = '261884be53f901dfe4de25016cf4b7a6e6b792a6';
const SHA = {index: '490729d13428a7ca38205ee7fe8402f1d60be5df8bb23e79d2760f5c997bd7dc', harness: '1d71e8a7a2783b73d533d842d0c157e2c76038ac6c9a252d1ab807b658dea51f',
  referenz: '8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee', archiv: '74cb3ce1f693cb06e70f87420a41e65c4b2eac1948f25e0e351b71ab714b5eeb'};
const KOMI = 7.5, GNUGO = 'GNU Go 3.8';
/* ab: so viele Züge sind gespielt, bevor Zeitbudget und Zählvorschau gelten. Grenzen in ganzen Prozent, beide einschließlich. */
const KONFIG = {start: 33000001, n: 1500, teile: 150, kontrollStart: 33100001, kontrolle: 20, ab: 200, sims: 120, maxZuege: 600, gruppenZug: 80, ziehungen: 10000, ausfall: 15,
  startbudget: 2232, ziel: 2559, zielProzent: 10, oberProzent: 20, versuche: 5, strengBis: 2, abbrueche: 2, fehlstarts: 3, paarversuche: 3, fair: [0.99, 1.01], fenster: 90, limit: 20000, stellungen: 120};
/* Vorprüfung (§2). suchStart: Startwert der Suche an Stellung i ist suchStart + i. aufwaermen: so viele Stellungen vom Anfang des Satzes, vor jeder Messung. */
const VOR = {jobs: 10, vergleich: 3, neustarts: 2, verfehlt: 1, suchStart: 33200001, brettStart: 33210001, aufwaermen: 12, durchgaenge: 10};
const PARTIE_GRENZE = 90 * 60000, GNU_GRENZE = 10 * 60000;   /* technische Zeitgrenzen je Partie und je GNU-Go-Sitzung */

/* ── Sperre ─────────────────────────────────────────────────────────────── */
/* MESSUNG_PUNKTE_STUFE2 setzen nur die eigenen Workflows, jeder mit seiner Phase */
const WORKFLOWS = {vorpruefung: 'punkte-bewertung-stufe2-vorpruefung.yml', hauptlauf: 'punkte-bewertung-stufe2-hauptlauf.yml', technik: 'punkte-bewertung-stufe2-technik.yml'};
function verlangeWorkflow(...phasen) {
  if (process.env.GITHUB_ACTIONS !== 'true' || !phasen.includes(process.env.MESSUNG_PUNKTE_STUFE2)) throw Object.assign(new Error(`das läuft nur in GitHub Actions, im Workflow ${phasen.map(p => WORKFLOWS[p]).join(' oder ')}`), {aufruf: true});
}
/* Tests spielen mit fremden Startwerten. An den festgelegten führt kein Weg an der Sperre vorbei. */
const in_ = (s, ab, n) => s >= ab && s < ab + n;
const gemessen = s => !Number.isInteger(s) || in_(s, KONFIG.start, KONFIG.n) || in_(s, KONFIG.kontrollStart, KONFIG.kontrolle);
/* Der Hauptlauf bleibt gesperrt, bis der datierte Nachtrag nach der Vorprüfung in festlegung.json steht (§2, §8). Die Kalibriergrenzen dürfen dort nur enger werden. */
function hauptfestlegung(datei = path.join(__dirname, 'festlegung.json')) {
  const h = JSON.parse(fs.readFileSync(datei, 'utf8')).hauptlauf, falsch = t => { throw Object.assign(new Error(`Hauptlauf gesperrt: ${t}`), {aufruf: true}); };
  if (!h) falsch('der Nachtrag nach der Vorprüfung fehlt in festlegung.json');
  if (!/^\d{4}-\d\d-\d\d$/.test(h.datum) || !Number.isInteger(h.vorpruefungLauf) || !/^[0-9a-f]{40}$/.test(h.vorpruefungCommit) || typeof h.nachtrag !== 'string' || !h.nachtrag) falsch('Datum, Lauf-ID und Commit der Vorprüfung und der Verweis auf den Nachtrag müssen vollständig sein');
  if (h.stand !== STAND || h.index !== SHA.index || h.harness !== SHA.harness) falsch('die Vorprüfung galt einem anderen Stand');
  if (!(h.zielProzent > 0 && h.zielProzent <= KONFIG.zielProzent && h.oberProzent >= h.zielProzent && h.oberProzent <= KONFIG.oberProzent)) falsch('Kalibriergrenzen fehlen oder sind weiter als festgelegt');
  if (!(Array.isArray(h.fair) && h.fair.length === 2 && h.fair[0] > 0 && h.fair[0] < 1 && h.fair[1] > 1 && h.fair.every(Number.isFinite))) falsch('Fairnessgrenze fehlt');
  return {...KONFIG, zielProzent: h.zielProzent, oberProzent: h.oberProzent, fair: h.fair};
}

/* ── Spielplan (§3, §4) ─────────────────────────────────────────────────── */
/* Ein Eintrag je Paar: {id, art, seed, teil, partien: [neu, neu]}. neu: Welche Farbe zählt ab Zug 201 Punkte? Die Reihenfolge der Partien steht fest.
   Das Kontrollpaar kommt in seinem Teil zuletzt: Ist nur noch es offen, entfällt die Kalibrierung (§2). */
function spielplan(k = KONFIG) {
  const je = k.n / k.teile, plan = [];
  if (!Number.isInteger(je)) throw new Error('die Startwerte gehen nicht in den Teilen auf');
  for (let t = 0; t < k.teile; t++) {
    for (let i = 0; i < je; i++) { const seed = k.start + t * je + i; plan.push({id: `H${seed}`, art: 'haupt', seed, teil: t, partien: seed % 2 ? ['S', 'W'] : ['W', 'S']}); }
    if (t < k.kontrolle) { const neu = t < k.kontrolle / 2 ? 'keine' : 'beide', seed = k.kontrollStart + t; plan.push({id: `K${seed}`, art: 'kontrolle', seed, teil: t, partien: [neu, neu]}); }
  }
  return plan;
}
const zaehltPunkte = (neu, farbe) => neu === farbe || neu === 'beide';
/* Arm A des Harness spielt in der einzigen Partie Schwarz. Beide Seiten unterscheiden sich nur in punkteBewertungAb. Kontrollen bleiben bei fester Simulationszahl. */
const spec = (k, art, neu, farbe) => `mctsFixedSims=${k.sims}${art === 'haupt' ? `,mctsFixedSims@${k.ab}=0` : ''},resignEnabled=0,punkteBewertungAb=${zaehltPunkte(neu, farbe) ? k.ab : 0}`;
const KONTROLLBUDGET = 250;   /* wirkt nicht, die Simulationszahl ist fest */
const kanonisch = o => o === null || typeof o !== 'object' ? JSON.stringify(o) : Array.isArray(o) ? `[${o.map(kanonisch).join(',')}]` : `{${Object.keys(o).sort().map(s => `${JSON.stringify(s)}:${kanonisch(o[s])}`).join(',')}}`;
const planSumme = (k = KONFIG) => M.sha256(kanonisch({STAND, REFERENZ, SHA, KOMI, GNUGO, k, VOR, plan: spielplan(k), satz: SATZ_SHA}));

/* ── Dateien aus Git ────────────────────────────────────────────────────── */
function gitShow(commit, datei) {
  const r = spawnSync('git', ['show', `${commit}:${datei}`], {cwd: M.WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) throw new Error(`git show ${commit.slice(0, 8)}:${datei} fehlgeschlagen: ${String(r.stderr).slice(0, 200)}`);
  return r.stdout;
}
/* Legt index.html, ab-harness.js, referenz.html und meta.json in aus ab, jede mit geprüfter Prüfsumme */
function vorbereiten(aus, commit) {
  fs.mkdirSync(aus, {recursive: true});
  const meta = {commit, stand: STAND, referenz: REFERENZ, plan: planSumme()};
  for (const [was, von, datei, ziel] of [['index', STAND, 'index.html', 'index.html'], ['harness', STAND, 'ab-harness.js', 'ab-harness.js'], ['referenz', REFERENZ, 'index.html', 'referenz.html']]) {
    const inhalt = gitShow(von, datei);
    if (M.sha256(inhalt) !== SHA[was]) throw new Error(`${datei} bei ${von.slice(0, 8)}: Prüfsumme weicht ab`);
    fs.writeFileSync(path.join(aus, ziel), inhalt);
  }
  fs.writeFileSync(path.join(aus, 'meta.json'), JSON.stringify(meta) + '\n');
  return meta;
}

/* ── Die 120 Suchstellungen (§2) ────────────────────────────────────────── */
/* Aus den Hauptpartien der Stufe 1, je Startwert höchstens eine: 40 aus Zug 201 bis 250, 40 aus Zug 251 bis 300, 40 ab Zug 301, je Abschnitt 20 je Farbe am Zug.
   Das Los hängt nur an SHA-256 über Abschnitt, Farbe, Partie und Zugnummer, nicht an Laufzeit, Zug oder Q. Pässe bleiben außen vor. Auch die Reihenfolge ist gelost. */
const ABSCHNITTE = [[201, 250], [251, 300], [301, 600]], JE_ZELLE = 20;
const ARCHIV = 'docs/daten/punkte-bewertung/lauf1/partien.jsonl.gz', SATZ_SHA = '9f921bcdbd8cd2c46be7513e9100374d5bec669f1c794347ec56ffc286ce3cb9', BRETTER_SHA = 'e217435f23085ada57321874585adf5cbe2df209885a061abee68868856faf9a';
function bildeSatz() {
  const roh = fs.readFileSync(path.join(M.WURZEL, ARCHIV));
  if (M.sha256(roh) !== SHA.archiv) throw new Error(`${ARCHIV}: Prüfsumme weicht ab`);
  const partien = zlib.gunzipSync(roh).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)).filter(p => /-[SW]$/.test(p.name)), benutzt = new Set(), satz = [];
  for (const [a, [von, bis]] of ABSCHNITTE.entries()) for (const farbe of ['S', 'W']) {
    const faelle = [];
    for (const p of partien) for (let zug = von; zug <= Math.min(bis, p.sims.length); zug++) if (p.farben[zug - 1] === farbe && p.sims[zug - 1] !== null) faelle.push({partie: p, zug});
    let n = 0;
    for (const {partie, zug} of M.gelost(faelle, f => `punkte-bewertung-stufe2/satz/${a}/${farbe}/${f.partie.name}/${f.zug}`)) {
      const startwert = partie.name.split('-')[0];
      if (benutzt.has(startwert)) continue;
      benutzt.add(startwert); satz.push({partie: partie.name, zug, farbe, abschnitt: a, zuege: partie.zuege.split(' ').slice(0, zug - 1).map(M.vonGtp)});
      if (++n === JE_ZELLE) break;
    }
  }
  return M.gelost(satz, s => `punkte-bewertung-stufe2/reihenfolge/${s.partie}/${s.zug}`).map((s, i) => ({nr: i, ...s, seed: VOR.suchStart + i}));
}
function geprueft(was, soll, summe, wert) { if (summe !== soll) throw new Error(`${was}: Prüfsumme ${summe.slice(0, 12)} statt ${soll.slice(0, 12)}`); return wert; }
const satz = () => { const s = bildeSatz(); return geprueft('Suchstellungen', SATZ_SHA, M.sha256(kanonisch(s)), s); };

/* ── Testbretter der Zählung (§2) ───────────────────────────────────────── */
/* 1 000 künstliche: von dünn bis dicht, mit und ohne zusammenhängende Ketten, jedes dritte punktsymmetrisch mit getauschten Farben (Gleichstände),
   jedes zweite gedreht oder gespiegelt. Dazu kommen Rollout-Enden aus echten Suchen (suche.js, rolloutEnden). */
function kuenstliche(n = 1000) {
  const r = mulberry32(VOR.brettStart), aus = [];
  while (aus.length < n) {
    const k = aus.length / 2, b = new Uint8Array(M.N), d = 0.05 + 0.94 * r(), haften = k % 2 ? 0.6 : 0;
    for (let i = 0; i < M.N; i++) if (r() < d) {
      b[i] = r() < 0.5 ? 1 : 2;
      if (i % 19 && b[i - 1] && r() < haften) b[i] = b[i - 1];
      if (i > 18 && b[i - 19] && r() < haften) b[i] = b[i - 19];
    }
    if (k % 3 === 0) for (let i = 0; i < 180; i++) b[360 - i] = b[i] ? 3 - b[i] : 0;
    const s = new M.Spiel(b, null, {geschichte: false});
    for (let i = 0; i < M.N; i++) if (b[i] && s.tot(i)) b[i] = 0;
    aus.push(b, drehe(b, 1 + k % 7));
  }
  return aus;
}
/* t von 0 bis 7: eine der acht Drehungen und Spiegelungen */
function drehe(b, t) {
  const g = new Uint8Array(M.N);
  for (let i = 0; i < M.N; i++) { let x = i % 19, y = (i - x) / 19; if (t & 1) x = 18 - x; if (t & 2) y = 18 - y; if (t & 4) [x, y] = [y, x]; g[y * 19 + x] = b[i]; }
  return g;
}
const brettSumme = l => M.sha256(Buffer.concat(l.map(b => Buffer.from(b))));

module.exports = {STAND, REFERENZ, SHA, KOMI, GNUGO, KONFIG, VOR, PARTIE_GRENZE, GNU_GRENZE, WORKFLOWS, ABSCHNITTE, SATZ_SHA, BRETTER_SHA, KONTROLLBUDGET, verlangeWorkflow, gemessen, hauptfestlegung, spielplan, zaehltPunkte, spec,
  kanonisch, planSumme, vorbereiten, bildeSatz, satz, geprueft, kuenstliche, drehe, brettSumme};
