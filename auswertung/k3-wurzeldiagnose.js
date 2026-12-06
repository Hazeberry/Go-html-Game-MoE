// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3-Wurzeldiagnose (docs/k3-wurzeldiagnose-vorabfestlegung.md). Beschreibend, kein Urteil.

   auswahl ROHDATEN.TAR.GZ [AUSGABE]     §2: 12 Stellungen je Schicht aus Lauf 4 (Rohdaten von K3 A gegen B), Liste nach
                                         docs/daten/k3-wurzeldiagnose/auswahl.json
   lauf ORDNER PARTIE HTML FUEGO         §3, §4: eine der 72 Partien: Durchgang 1, Auswahl der Fälle, Durchgang 2, Fuego
   bericht ORDNER [--aus DIR] [--commit SHA]
                                         §5, §6: Gültigkeit, Einstufung, Auswertung je Schicht; Exit 1 bei KEIN URTEIL

   Die Engine (98aa1ad) und die Fuego-Binärdatei (r2038, C++14) sind über ihren SHA-256 gebunden. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const K = require('./k3-zug100');
const AB = require('./k3-a-gegen-b');
const {clopperPearson} = require('./kandidaten-orakel/haupt-bericht');

const ROOT = path.resolve(__dirname, '..');
const AUSWAHL = path.join(ROOT, 'docs/daten/k3-wurzeldiagnose/auswahl.json');
const KONFIG = AB.KONFIG;                         /* 5200 gegen 2600, Zuglimit 600, wie Lauf 4 */
/* Vorabfestlegung §2 bis §4, §10 wie vorgeschlagen (Go vom 04.12.2026) */
const FEST = Object.freeze({
  jeSchicht: 12, faelleJePartie: 4, zustaende: 8, reproHoch: 6, reproNiedrigMax: 2,
  fuegoSeeds: 4, fuegoSchwelle: -1.0, fuegoMinNegativ: 3,
  fallSeed0: 29000000, fuegoSeed0: 29100000, nichtAusSucheMin: 5
});
const SCHICHTEN = Object.freeze(['D', 'G', 'S']);
const SCHICHT_NAME = {D: 'beide verloren', G: 'geteilt', S: 'beide gewonnen'};
/* Lauf 4 (Bericht-Lauf 47367320339): Rohdaten auf ergebnisse/k3-a-gegen-b-lauf4 */
const QUELLE = Object.freeze({
  commit: 'a0631bfe49372e8f49cdeeb0f0730c136506fb0f',
  pfad: 'docs/daten/k3-a-gegen-b/lauf4/rohdaten.tar.gz',
  sha256: '2300763a32253ea4e0b2af4b5c1345b861f4bfd7a7394bfb14a2049b392a7534',
  schichten: {D: 298, G: 711, S: 221}
});
const FUEGO_SHA = '1f207cc6fe6a099b830d1788d25ead360018b266a5ceab0f1e32dfa69c38115e';
const PARTIEN = SCHICHTEN.length * FEST.jeSchicht * 2;

const sha = data => createHash('sha256').update(data).digest('hex');
let _praefixe = null;
const praefixe = () => _praefixe || (_praefixe = K.praefixe());
function pruefe(ok, grund) { if (!ok) throw new Error(grund); }
function lies(datei) { return JSON.parse(fs.readFileSync(datei, 'utf8')); }
function fmt(x, d = 2) { return Number.isFinite(x) ? x.toFixed(d).replace('.', ',').replace(/^-/, '−') : '–'; }
const pz = x => fmt(100 * x, 1) + ' %';

/* ── §2 Auswahl ─────────────────────────────────────────────────────────────────────────────── */
function schicht(v0, v1) {
  if (v0 < 0 && v1 < 0) return 'D';
  if (v0 > 0 && v1 > 0) return 'S';
  return 'G';
}
function auswahl(rohdatenTgz) {
  const roh = fs.readFileSync(rohdatenTgz);
  pruefe(sha(roh) === QUELLE.sha256, 'Rohdaten von Lauf 4: falsche Prüfsumme');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-wurzel-auswahl-'));
  try {
    execFileSync('tar', ['-xzf', rohdatenTgz, '-C', tmp]);
    const alle = praefixe(), werte = [];
    for (let g = 0; g < AB.GRUPPEN; g++) {
      const daten = lies(path.join(tmp, 'daten', 'gruppe-' + g + '.json'));
      for (const d of daten) {
        const w = werte[d.stellung] || (werte[d.stellung] = {});
        w[d.t] = {v: AB.wert(alle[d.stellung], d.t, d.ergebnis),
          schwarz: d.ergebnis.schwarz, weiss: d.ergebnis.weiss, zuege: d.ergebnis.zuege};
      }
    }
    pruefe(werte.length === alle.length && werte.every(w => w && w[0] && w[1]), 'Rohdaten von Lauf 4 unvollständig');
    const nach = {D: [], G: [], S: []};
    werte.forEach((w, i) => nach[schicht(w[0].v, w[1].v)].push(i));
    for (const s of SCHICHTEN) pruefe(nach[s].length === QUELLE.schichten[s], 'Schicht ' + s + ': ' + nach[s].length);
    const partien = [];
    for (const s of SCHICHTEN) {
      const gezogen = nach[s].map(i => ({i, h: sha('k3-wurzeldiagnose|' + alle[i].seed + '|' + alle[i].nr)}))
        .sort((a, b) => (a.h < b.h ? -1 : a.h > b.h ? 1 : 0)).slice(0, FEST.jeSchicht);
      for (const {i} of gezogen) for (const t of [0, 1]) {
        const p = alle[i];
        partien.push({partie: partien.length, stellung: i, seed: p.seed, nr: p.nr, t, schicht: s,
          folgeSeed: AB.seed(p, t), hochSchwarz: AB.rollen(p, t).hochSchwarz,
          lauf4: {schwarz: werte[i][t].schwarz, weiss: werte[i][t].weiss, zuege: werte[i][t].zuege, v: werte[i][t].v}});
      }
    }
    return {quelle: QUELLE, fest: FEST, partien};
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
}
function ladeAuswahl() {
  const a = lies(AUSWAHL);
  pruefe(a.partien.length === PARTIEN && a.partien.every((p, k) => p.partie === k), 'Auswahlliste');
  return a;
}

/* ── §3 Fälle ───────────────────────────────────────────────────────────────────────────────── */
/* Abzweigungen eines Durchgangs 1 und die bis zu vier ausgewählten Fälle (Hash-Reihenfolge), mit Fallnummer */
function faelle(eintrag, sonden) {
  const abz = sonden.filter(s => s.sonde !== s.x).map(s => s.zug);
  const h = z => sha('k3-wurzeldiagnose-fall|' + eintrag.seed + '|' + eintrag.nr + '|' + eintrag.t + '|' + z);
  return {abzweigungen: abz, faelle: abz.map(z => ({zug: z, h: h(z)})).sort((a, b) => (a.h < b.h ? -1 : a.h > b.h ? 1 : 0))
    .slice(0, FEST.faelleJePartie).map((f, k) => ({zug: f.zug, fall: eintrag.partie * FEST.faelleJePartie + k}))};
}

/* ── §4 Einstufung ──────────────────────────────────────────────────────────────────────────── */
/* Y: häufigster Zug von 2600 außer X; Gleichstand: Summe der Wurzelbesuche bei 2600, dann kleinerer Index, Pass zuletzt */
function waehleY(suchen, x, niedrig = KONFIG.niedrig) {
  const n = suchen.filter(s => s.sims === niedrig);
  const zaehl = new Map();
  for (const s of n) if (s.zug !== x) zaehl.set(s.zug, (zaehl.get(s.zug) || 0) + 1);
  if (!zaehl.size) return {y: null, gleichstand: false};
  const max = Math.max(...zaehl.values());
  const kandidaten = [...zaehl.keys()].filter(z => zaehl.get(z) === max);
  if (kandidaten.length === 1) return {y: kandidaten[0], gleichstand: false};
  const besuche = z => n.reduce((a, s) => a + ((s.wurzel || []).find(k => k[0] === z)?.[1] || 0), 0);
  kandidaten.sort((a, b) => besuche(b) - besuche(a) || (a === -1) - (b === -1) || a - b);
  return {y: kandidaten[0], gleichstand: true};
}
/* Q über die acht Suchen mit 5200 gepoolt: ΣW / ΣN; null, wenn der Zug nirgends ein Wurzelkind mit N ≥ 1 ist */
function qGepoolt(suchen, zug, hoch = KONFIG.hoch) {
  let N = 0, W = 0;
  for (const s of suchen) if (s.sims === hoch) for (const k of s.wurzel || []) if (k[0] === zug) { N += k[1]; W += k[2]; }
  return N > 0 ? W / N : null;
}
const KATEGORIEN = Object.freeze(['nicht reproduziert', 'budgetbedingt, nicht als schlechter geprüft',
  'möglicher Bewertungsfehler', 'möglicher Auswahlfehler', 'Ursache anhand von Q nicht einzuordnen']);
const HAUPT = new Set(KATEGORIEN.slice(2));
/* fall: {x, suchen}; fuego: [{xWert, yWert}] je Seed aus Sicht von 5200, oder null */
function einstufen(fall, fuego, konfig = KONFIG) {
  const x = fall.x;
  const hoch = fall.suchen.filter(s => s.sims === konfig.hoch), niedrig = fall.suchen.filter(s => s.sims === konfig.niedrig);
  const xHoch = hoch.filter(s => s.zug === x).length, xNiedrig = niedrig.filter(s => s.zug === x).length;
  const {y, gleichstand} = waehleY(fall.suchen, x, konfig.niedrig);
  const reproduziert = xHoch >= FEST.reproHoch && xNiedrig <= FEST.reproNiedrigMax;
  const e = {x, y, gleichstand, xHoch, xNiedrig, reproduziert, fuegoMittel: null, fuegoNegativ: null, fuegoSchlechter: null,
    qX: qGepoolt(fall.suchen, x, konfig.hoch), qY: y === null ? null : qGepoolt(fall.suchen, y, konfig.hoch),
    nichtAusSuche: hoch.filter(s => s.zug === x && !s.ausSuche).length};
  if (fuego && fuego.length) {
    const d = fuego.map(f => f.xWert - f.yWert);
    e.fuegoMittel = d.reduce((a, b) => a + b, 0) / d.length;
    e.fuegoNegativ = d.filter(v => v < 0).length;
    e.fuegoSchlechter = e.fuegoMittel < FEST.fuegoSchwelle && e.fuegoNegativ >= FEST.fuegoMinNegativ;
  }
  if (!reproduziert) e.kategorie = KATEGORIEN[0];
  else if (!e.fuegoSchlechter) e.kategorie = KATEGORIEN[1];
  else if (e.qX === null || e.qY === null || e.nichtAusSuche >= FEST.nichtAusSucheMin) e.kategorie = KATEGORIEN[4];
  else if (e.qX > e.qY) e.kategorie = KATEGORIEN[2];
  else e.kategorie = KATEGORIEN[3];
  e.haupt = HAUPT.has(e.kategorie);
  return e;
}

/* ── §5 Lesart ──────────────────────────────────────────────────────────────────────────────── */
function lesart(anteil) {   /* anteil: {D, G, S} oder null je Schicht ohne Fall */
  const leer = SCHICHTEN.filter(s => anteil[s] === null || anteil[s] === undefined);
  if (leer.length) return {art: 'nicht bestimmbar', satz: 'Lesart nicht bestimmbar: keine Fälle in Schicht ' + leer.join(', ') + '.'};
  const {D: d, G: g, S: s} = anteil;
  if (g >= d) return {art: 'kein Hinweis', satz: 'Kein Hinweis: Die Auffälligkeit ist bei geteilten Siegen gleich häufig oder häufiger als bei Doppelniederlagen.'};
  if (d > s) return {art: 'Hinweis', satz: 'Hinweis auf eine budgetspezifische Schwäche: Die Auffälligkeit ist bei Doppelniederlagen häufiger als bei geteilten Siegen und bei Doppelsiegen.'};
  return {art: 'gemischtes Muster', satz: 'Gemischtes Muster: Die Auffälligkeit ist bei eindeutigem Ausgang häufiger als bei geteiltem, aber nicht spezifisch für die Niederlagen von 5200.'};
}

/* ── Brett und Fuego ────────────────────────────────────────────────────────────────────────── */
function nachbarn(i) { const x = i % 19, y = (i - x) / 19, n = [];
  if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19); return n; }
function gruppe(b, i) {
  const f = b[i], g = [i], seen = new Set(g); let frei = 0;
  for (let k = 0; k < g.length; k++) for (const n of nachbarn(g[k])) {
    if (b[n] === 0) frei++;
    else if (b[n] === f && !seen.has(n)) { seen.add(n); g.push(n); }
  }
  return {g, frei};
}
/* Zug anwenden (Legalität hat die Engine geprüft); -1 ist Pass */
function setze(b, i, farbe) {
  if (i === -1) return;
  pruefe(Number.isInteger(i) && i >= 0 && i < 361 && b[i] === 0, 'Zug ' + i + ' auf besetztes oder ungültiges Feld');
  b[i] = farbe;
  for (const n of nachbarn(i)) if (b[n] === 3 - farbe) { const r = gruppe(b, n); if (r.frei === 0) for (const k of r.g) b[k] = 0; }
}
/* Alle Züge der Partie bis vor Zug zug (1-basiert), dann alt für die ziehende Farbe */
function zuegeBis(p, zugliste, zug, alt) {
  pruefe(zug >= 101 && zug - 101 <= zugliste.length, 'Fall außerhalb der Partie');
  return [...p.zuege, ...zugliste.slice(0, zug - 101), alt];
}
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const feldGtp = m => m === -1 ? 'pass' : SPALTEN[m % 19] + (19 - Math.floor(m / 19));
function brettNach(zuege) {
  const b = Buffer.alloc(361);
  zuege.forEach((m, k) => setze(b, m, k % 2 + 1));
  return b;
}
function fuegoBefehle(zuege, seed) {
  return ['boardsize 19', 'clear_board', 'go_rules chinese', 'komi 7.5', 'deterministic_mode', 'set_random_seed ' + seed,
    ...zuege.map((m, k) => 'play ' + (k % 2 ? 'W' : 'B') + ' ' + feldGtp(m)),
    'list_stones black', 'list_stones white', 'final_score', 'uct_stat_territory', 'quit'];
}
/* Messwert wie docs/k3-fuego.md (final_score löst Fuegos Gebietssuche mit 10 000 Simulationen aus): Summe von
   uct_stat_territory minus Komi, aus Sicht von Schwarz */
function fuegoWert(fuego, zuege, seed) {
  const befehle = fuegoBefehle(zuege, seed);
  const roh = execFileSync(fuego, ['--nobook', '--quiet'], {input: befehle.map((b, i) => (i + 1) + ' ' + b).join('\n') + '\n',
    encoding: 'utf8', timeout: 300000});
  const antworten = roh.trim().split(/\n\s*\n/);
  pruefe(antworten.length === befehle.length, 'Fuego: ' + antworten.length + ' Antworten statt ' + befehle.length);
  const werte = antworten.map((a, i) => {
    if (befehle[i] === 'final_score' && a.trim() === '?' + (i + 1) + ' cannot score') return '';
    const m = /^=(\d+)(?:\s+([\s\S]*))?$/.exec(a.trim());
    pruefe(m && Number(m[1]) === i + 1, 'Fuego: ' + befehle[i] + ': ' + a);
    return m[2] ?? '';
  });
  const [schwarz, weiss, , gebiet] = werte.slice(-5);
  const brett = Buffer.alloc(361);
  for (const [farbe, steine] of [[1, schwarz], [2, weiss]]) for (const st of steine.split(/\s+/).filter(Boolean))
    brett[(19 - Number(st.slice(1))) * 19 + SPALTEN.indexOf(st[0])] = farbe;
  pruefe(sha(brett) === sha(brettNach(zuege)), 'Fuego: Brett weicht ab');
  const felder = gebiet.trim().split(/\s+/).map(Number);
  pruefe(felder.length === 361 && felder.every(v => Number.isFinite(v) && Math.abs(v) <= 1), 'Fuego: Gebietsraster');
  return felder.reduce((a, v) => a + v, 0) - 7.5;
}

/* ── lauf ───────────────────────────────────────────────────────────────────────────────────── */
function harness(p, e, html, tmp, extra) {
  const r = AB.rollen(p, e.t), start = path.join(tmp, 'start.json'), ende = path.join(tmp, 'ende.json');
  fs.writeFileSync(start, JSON.stringify(p));
  fs.rmSync(ende, {force: true});
  execFileSync(process.execPath, [path.join(ROOT, 'ab-harness.js'), '--html', html,
    '--k3-praefix', start, '--k3-rollen', '--games', '1',
    '--A', 'mctsFixedSims=' + r.simsSchwarz + ',resignEnabled=0', '--B', 'mctsFixedSims=' + r.simsWeiss + ',resignEnabled=0',
    '--komi', '7.5', '--maxmoves', String(KONFIG.limit), '--seed', String(e.folgeSeed), '--json', ende, ...extra],
  {stdio: ['ignore', 'ignore', 'inherit'], maxBuffer: 1 << 26});
  return lies(ende);
}
const gleichesErgebnis = (a, l4) => a.schwarz === l4.schwarz && a.weiss === l4.weiss && a.zuege === l4.zuege;
function lauf(ordner, nr, html, fuego, commit) {
  pruefe(sha(fs.readFileSync(html)) === K.ENGINE, 'Falsche Engine-Datei');
  pruefe(sha(fs.readFileSync(fuego)) === FUEGO_SHA, 'Falsche Fuego-Binärdatei');
  const e = ladeAuswahl().partien[nr];
  pruefe(e, 'Partie ' + nr);
  const p = praefixe()[e.stellung];
  pruefe(p.seed === e.seed && p.nr === e.nr, 'Stellung der Auswahl');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-wurzel-'));
  const t0 = Date.now();
  const aus = {partie: nr, stellung: e.stellung, t: e.t, schicht: e.schicht, engine: K.ENGINE, fuego: FUEGO_SHA, commit};
  try {
    const s1 = path.join(tmp, 's1.json'), s2 = path.join(tmp, 's2.json');
    const r1 = harness(p, e, html, tmp, ['--k3-sonde', s1]);
    aus.d1 = Object.assign(lies(s1), {ergebnis: r1});
    const {faelle: f} = faelle(e, aus.d1.sonden);
    const r2 = harness(p, e, html, tmp, ['--k3-sonde', s2, '--k3-faelle', f.map(x => x.zug + ':' + x.fall).join(','),
      '--k3-fall-seed0', String(FEST.fallSeed0)]);
    aus.d2 = Object.assign(lies(s2), {ergebnis: r2});
    aus.fuegoWerte = [];
    for (const fall of aus.d2.faelle) {
      const {y} = waehleY(fall.suchen, fall.x);
      if (y === null) continue;
      const vorzeichen = e.hochSchwarz ? 1 : -1, werte = [];
      for (let j = 0; j < FEST.fuegoSeeds; j++) {
        const seed = FEST.fuegoSeed0 + fall.fall * FEST.fuegoSeeds + j;
        werte.push({seed, xWert: vorzeichen * fuegoWert(fuego, zuegeBis(p, aus.d1.zugliste, fall.zug, fall.x), seed),
          yWert: vorzeichen * fuegoWert(fuego, zuegeBis(p, aus.d1.zugliste, fall.zug, y), seed)});
      }
      aus.fuegoWerte.push({fall: fall.fall, zug: fall.zug, x: fall.x, y, werte});
    }
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
  aus.dauerMs = Date.now() - t0;
  fs.mkdirSync(ordner, {recursive: true});
  fs.writeFileSync(path.join(ordner, 'partie-' + nr + '.json'), JSON.stringify(aus) + '\n');
  return aus;
}

/* ── §6 Gültigkeit je Partie ───────────────────────────────────────────────────────────────── */
/* Ein Zug auf dem 19×19-Brett: 0…360, oder −1 für Pass */
const zugOk = m => m === -1 || (Number.isInteger(m) && m >= 0 && m < 361);
/* Ein Zug, der auf dem Brett b gespielt werden kann: Pass oder ein freies Feld */
const spielbar = (b, m) => m === -1 || (zugOk(m) && b[m] === 0);
/* Wurzelkinder: [idx, N, W] mit spielbarem idx, N ganzzahlig ≥ 0, W endlich */
const wurzelOk = (b, w) => w === null || (Array.isArray(w) && w.every(k => Array.isArray(k) && k.length === 3
  && spielbar(b, k[0]) && Number.isInteger(k[1]) && k[1] >= 0 && Number.isFinite(k[2])));
function pruefePartie(d, e, opt = {}) {
  const wo = 'Partie ' + e.partie + ': ';
  pruefe(d.partie === e.partie && d.stellung === e.stellung && d.t === e.t && d.schicht === e.schicht, wo + 'Zuordnung');
  pruefe(d.engine === K.ENGINE, wo + 'falsche Engine');
  pruefe(d.fuego === FUEGO_SHA, wo + 'falsche Fuego-Binärdatei');
  pruefe(!opt.commit || d.commit === opt.commit, wo + 'Commit ' + d.commit + ' statt ' + opt.commit);
  for (const [n, s] of [['d1', d.d1], ['d2', d.d2]]) {
    pruefe(s && s.ergebnis && s.seed === e.seed && s.nr === e.nr && s.folgeSeed === e.folgeSeed
      && s.hoch === KONFIG.hoch && s.niedrig === KONFIG.niedrig && s.farbeHoch === (e.hochSchwarz ? 1 : 2), wo + n + ': Kennung');
    AB.wert(praefixe()[e.stellung], e.t, s.ergebnis);
    pruefe(gleichesErgebnis(s, e.lauf4) && gleichesErgebnis(s.ergebnis, e.lauf4),
      wo + 'Pflichtprobe ' + n + ': Endstand oder Zugzahl weicht von Lauf 4 ab');
    pruefe(Array.isArray(s.zugliste) && s.zugliste.length === s.zuege - 100 && s.zugliste.every(zugOk)
      && /^[0-9a-f]{64}$/.test(s.endbrett), wo + n + ': Zugliste');
  }
  /* Durchgang und Startwert der acht Zufallszustände (§3) */
  pruefe(d.d1.durchgang === 1 && d.d1.seed0 === null, wo + 'd1: Durchgang oder seed0');
  pruefe(d.d2.durchgang === 2 && d.d2.seed0 === FEST.fallSeed0,
    wo + 'd2: seed0 ' + d.d2.seed0 + ' statt ' + FEST.fallSeed0);
  /* Die Zugliste ist eine spielbare Folge ab dem Präfix und endet im gemeldeten Endbrett */
  const p = praefixe()[e.stellung];
  let endbrett;
  try { endbrett = sha(brettNach([...p.zuege, ...d.d1.zugliste])); } catch (err) { endbrett = null; }
  pruefe(endbrett === d.d1.endbrett, wo + 'Zugliste nicht spielbar oder Endbrett weicht ab');
  pruefe(JSON.stringify(d.d2.zugliste) === JSON.stringify(d.d1.zugliste) && d.d2.endbrett === d.d1.endbrett,
    wo + 'Pflichtprobe: Durchgang 2 weicht von Durchgang 1 ab');
  /* Sonden: an jedem Zug des hohen Budgets, x ist der gespielte Zug */
  const farbe = e.hochSchwarz ? 1 : 2, soll = [];
  for (let z = 101; z <= d.d1.zuege; z++) if ((z % 2 === 1 ? 1 : 2) === farbe) soll.push(z);
  pruefe(d.d1.sonden.length === soll.length && d.d1.sonden.every((s, k) => s.zug === soll[k]
    && s.x === d.d1.zugliste[s.zug - 101] && zugOk(s.sonde)), wo + 'Sonden unvollständig oder Zug außerhalb des Bretts');
  const {faelle: f} = faelle(e, d.d1.sonden);
  const ist = d.d2.faelle.map(x => x.zug + ':' + x.fall).sort(), sollF = f.map(x => x.zug + ':' + x.fall).sort();
  pruefe(JSON.stringify(ist) === JSON.stringify(sollF), wo + 'Fälle stimmen nicht mit Durchgang 1');
  for (const fall of d.d2.faelle) {
    const fw = wo + 'Fall ' + fall.fall + ': ';
    pruefe(fall.x === d.d1.zugliste[fall.zug - 101] && fall.echt && fall.echt.zug === fall.x, fw + 'gespielter Zug');
    /* Brett vor dem Zug des Falls: jeder Zug der Suchen und jedes Wurzelkind muss dort spielbar sein */
    const vor = brettNach(zuegeBis(p, d.d1.zugliste, fall.zug, -1).slice(0, -1));
    pruefe(Array.isArray(fall.suchen) && fall.suchen.every(s => spielbar(vor, s.zug) && wurzelOk(vor, s.wurzel))
      && wurzelOk(vor, fall.kontrolle.wurzel) && wurzelOk(vor, fall.echt.wurzel) && spielbar(vor, fall.kontrolle.zug),
    fw + 'Zug oder Wurzelkind nicht spielbar (außerhalb des Bretts oder besetzt)');
    pruefe(fall.kontrolle.zug === fall.echt.zug && JSON.stringify(fall.kontrolle.wurzel) === JSON.stringify(fall.echt.wurzel),
      fw + 'Pflichtprobe: Kontrollsuche weicht von der echten Suche ab');
    pruefe(fall.suchen.length === 2 * FEST.zustaende && fall.suchen.every((s, k) => s.r === k >> 1
      && s.sims === (k & 1 ? KONFIG.niedrig : KONFIG.hoch) && Number.isInteger(s.zug)), fw + 'Suchen unvollständig');
    const {y} = waehleY(fall.suchen, fall.x);
    const fu = (d.fuegoWerte || []).filter(v => v.fall === fall.fall);
    if (y === null) pruefe(fu.length === 0, fw + 'Fuego ohne Y');
    else pruefe(fu.length === 1 && fu[0].y === y && spielbar(vor, y) && fu[0].x === fall.x && fu[0].werte.length === FEST.fuegoSeeds
      && fu[0].werte.every((w, j) => w.seed === FEST.fuegoSeed0 + fall.fall * FEST.fuegoSeeds + j
        && Number.isFinite(w.xWert) && Number.isFinite(w.yWert)), fw + 'Fuego unvollständig');
  }
  pruefe((d.fuegoWerte || []).every(v => d.d2.faelle.some(f2 => f2.fall === v.fall)), wo + 'Fuego-Wert ohne Fall');
}

/* ── §5 Bericht ─────────────────────────────────────────────────────────────────────────────── */
function bericht(ordner, opt = {}) {
  const A = opt.auswahl || ladeAuswahl();
  const gruende = [], daten = [], commits = new Set();
  for (const e of A.partien) {
    const datei = path.join(ordner, 'partie-' + e.partie + '.json');
    try {
      pruefe(fs.existsSync(datei), 'Partie ' + e.partie + ' fehlt');
      const d = lies(datei);
      commits.add(String(d.commit));
      pruefePartie(d, e, opt);
      daten[e.partie] = d;
    } catch (err) { gruende.push(err.message); }
  }
  const doppelt = path.join(ordner, 'doppelt.txt');
  if (fs.existsSync(doppelt))
    fs.readFileSync(doppelt, 'utf8').split('\n').filter(Boolean).forEach(n => gruende.push(n + ' doppelt'));
  const laeufeDatei = path.join(ordner, 'laeufe.tsv');
  const laeufe = fs.existsSync(laeufeDatei) ? fs.readFileSync(laeufeDatei, 'utf8').split('\n').filter(Boolean)
    .map(z => { const [id, versuch, titel] = z.split('\t'); return {id, versuch: Number(versuch), titel}; }) : [];
  const erg = {gueltig: gruende.length === 0, gruende, partien: A.partien.length, commits: [...commits].sort(),
    engine: K.ENGINE, fuego: FUEGO_SHA, laeufe, fest: FEST};
  if (!erg.gueltig) return erg;

  const faelleAlle = [];
  erg.schichten = {};
  for (const s of SCHICHTEN) {
    const ps = A.partien.filter(e => e.schicht === s);
    let sonden = 0, abz = 0;
    const fs_ = [], partienMitHaupt = new Set();
    for (const e of ps) {
      const d = daten[e.partie];
      sonden += d.d1.sonden.length;
      abz += d.d1.sonden.filter(x => x.sonde !== x.x).length;
      for (const fall of d.d2.faelle) {
        const fu = (d.fuegoWerte || []).find(v => v.fall === fall.fall);
        const st = einstufen(fall, fu ? fu.werte : null);
        const eintrag = Object.assign({partie: e.partie, stellung: e.stellung, t: e.t, schicht: s, zug: fall.zug, fall: fall.fall}, st);
        fs_.push(eintrag); faelleAlle.push(eintrag);
        if (st.haupt) partienMitHaupt.add(e.partie);
      }
    }
    const n = fs_.length, rep = fs_.filter(f => f.reproduziert).length, haupt = fs_.filter(f => f.haupt).length;
    const cp = k => n ? clopperPearson(k, n, 0.05) : null;
    const kat = {};
    for (const k of KATEGORIEN) kat[k] = fs_.filter(f => f.kategorie === k).length;
    erg.schichten[s] = {stellungen: ps.length / 2, partien: ps.length, sonden, abzweigungen: abz,
      abzweigAnteil: sonden ? abz / sonden : null, abzweig95: sonden ? clopperPearson(abz, sonden, 0.05) : null,
      faelle: n, reproduziert: rep, reproAnteil: n ? rep / n : null, repro95: cp(rep),
      haupt, hauptAnteil: n ? haupt / n : null, haupt95: cp(haupt), kategorien: kat,
      partienMitHaupt: partienMitHaupt.size, gleichstandY: fs_.filter(f => f.gleichstand).length,
      ohneHaupt: s === 'D' ? ps.filter(e => !partienMitHaupt.has(e.partie)).length : undefined};
  }
  erg.lesart = lesart(Object.fromEntries(SCHICHTEN.map(s => [s, erg.schichten[s].hauptAnteil])));
  const bereich = z => z <= 150 ? '101–150' : z <= 200 ? '151–200' : z <= 300 ? '201–300' : 'über 300';
  erg.zugbereiche = {};
  for (const f of faelleAlle.filter(x => x.haupt)) {
    const b = erg.zugbereiche[bereich(f.zug)] || (erg.zugbereiche[bereich(f.zug)] = {D: 0, G: 0, S: 0});
    b[f.schicht]++;
  }
  erg.faelle = faelleAlle;
  erg.dauerMinuten = daten.reduce((a, d) => a + d.dauerMs, 0) / daten.length / 60000;
  return erg;
}

function berichtMd(erg) {
  const z = ['# K3-Wurzeldiagnose', '',
    'Vorabfestlegung: docs/k3-wurzeldiagnose-vorabfestlegung.md. Beschreibend, kein Urteil. Engine `' + erg.engine.slice(0, 12)
    + '…` (98aa1ad), Fuego `' + erg.fuego.slice(0, 12) + '…`. Harness-Commits: ' + erg.commits.map(c => '`' + c + '`').join(', ') + '.', ''];
  if (!erg.gueltig) {
    z.push('## KEIN URTEIL', '', ...erg.gruende.slice(0, 50).map(g => '- ' + g));
    if (erg.gruende.length > 50) z.push('- … und ' + (erg.gruende.length - 50) + ' weitere');
  } else {
    const ci = c => c ? '[' + pz(c[0]) + '; ' + pz(c[1]) + ']' : '–';
    const S = erg.schichten;
    z.push('## Lesart (vorab festgelegt)', '', erg.lesart.satz, '',
      'Bei 12 Stellungen je Schicht ist das ein Hinweis, kein Nachweis. Überlappende Intervalle stehen in der Tabelle.', '',
      '## Je Schicht', '',
      '| | ' + SCHICHTEN.map(s => s + ' (' + SCHICHT_NAME[s] + ')').join(' | ') + ' |', '|---|' + SCHICHTEN.map(() => '---').join('|') + '|',
      '| Partien | ' + SCHICHTEN.map(s => S[s].partien).join(' | ') + ' |',
      '| Abzweigungen je Zug von 5200 | ' + SCHICHTEN.map(s => S[s].abzweigungen + '/' + S[s].sonden + ' = ' + pz(S[s].abzweigAnteil) + ' ' + ci(S[s].abzweig95)).join(' | ') + ' |',
      '| Fälle | ' + SCHICHTEN.map(s => S[s].faelle).join(' | ') + ' |',
      '| Budgeteffekt reproduziert | ' + SCHICHTEN.map(s => S[s].reproduziert + ' = ' + pz(S[s].reproAnteil) + ' ' + ci(S[s].repro95)).join(' | ') + ' |',
      '| **Hauptgröße**: reproduziert und von Fuego schlechter bewertet | ' + SCHICHTEN.map(s => '**' + S[s].haupt + ' = ' + pz(S[s].hauptAnteil) + '** ' + ci(S[s].haupt95)).join(' | ') + ' |');
    for (const k of KATEGORIEN.slice(2)) z.push('| davon ' + k + ' | ' + SCHICHTEN.map(s => S[s].kategorien[k]).join(' | ') + ' |');
    for (const k of KATEGORIEN.slice(0, 2)) z.push('| ' + k + ' | ' + SCHICHTEN.map(s => S[s].kategorien[k]).join(' | ') + ' |');
    z.push('| Partien mit mindestens einem Fall der Hauptgröße | ' + SCHICHTEN.map(s => S[s].partienMitHaupt + ' von ' + S[s].partien).join(' | ') + ' |',
      '| Fälle mit Gleichstandsregel für Y | ' + SCHICHTEN.map(s => S[s].gleichstandY).join(' | ') + ' |', '',
      'Partien in D ohne einen Fall der Hauptgröße: ' + S.D.ohneHaupt + ' von ' + S.D.partien + '.', '',
      '## Zugbereiche der Fälle der Hauptgröße', '', '| Züge | D | G | S |', '|---|---:|---:|---:|');
    for (const b of ['101–150', '151–200', '201–300', 'über 300']) {
      const w = erg.zugbereiche[b] || {D: 0, G: 0, S: 0};
      z.push('| ' + b + ' | ' + w.D + ' | ' + w.G + ' | ' + w.S + ' |');
    }
    z.push('', '## Fälle der Hauptgröße', '', '| Schicht | Partie | Zug | X | Y | Fuego X − Y (Mittel) | Q(X) | Q(Y) | Kategorie |',
      '|---|---:|---:|---:|---:|---:|---:|---:|---|');
    for (const f of erg.faelle.filter(x => x.haupt))
      z.push('| ' + f.schicht + ' | ' + f.partie + ' | ' + f.zug + ' | ' + f.x + ' | ' + f.y + ' | ' + fmt(f.fuegoMittel) + ' | '
        + fmt(f.qX, 3) + ' | ' + fmt(f.qY, 3) + ' | ' + f.kategorie + ' |');
    z.push('', 'Dauer im Mittel ' + fmt(erg.dauerMinuten, 1) + ' Minuten je Partie.', '');
  }
  if (erg.laeufe && erg.laeufe.length)
    z.push('## Lauf', '', ...erg.laeufe.map(l => '- ' + l.id + (l.titel ? ' (' + l.titel + ')' : '')
      + (l.versuch > 1 ? ', Versuch ' + l.versuch + ' (wiederholt)' : '')), '');
  return z.join('\n') + '\n';
}

function main() {
  const [modus, ...rest] = process.argv.slice(2);
  if (modus === 'auswahl') {
    const a = auswahl(rest[0]), aus = rest[1] || AUSWAHL;
    fs.mkdirSync(path.dirname(aus), {recursive: true});
    fs.writeFileSync(aus, JSON.stringify(a, null, 1) + '\n');
  } else if (modus === 'lauf') {
    const [ordner, nr, html, fuego] = rest;
    pruefe(/^(0|[1-9][0-9]*)$/.test(nr) && Number(nr) < PARTIEN, 'Partienummer');
    const commit = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8'}).trim();
    lauf(ordner, Number(nr), html, fuego, commit);
  } else if (modus === 'bericht') {
    const [ordner, ...o] = rest, opt = {};
    for (let i = 0; i < o.length; i += 2) {
      if (o[i] === '--aus') opt.aus = o[i + 1];
      else if (o[i] === '--commit') opt.commit = o[i + 1];
      else throw new Error('Unbekannte Option ' + o[i]);
    }
    const erg = bericht(ordner, opt), aus = opt.aus || ordner;
    fs.mkdirSync(aus, {recursive: true});
    fs.writeFileSync(path.join(aus, 'ergebnis.json'), JSON.stringify(erg, null, 1) + '\n');
    const md = berichtMd(erg);
    fs.writeFileSync(path.join(aus, 'bericht.md'), md);
    process.stdout.write(md);
    if (!erg.gueltig) process.exitCode = 1;
  } else throw new Error('auswahl ROHDATEN [AUSGABE] · lauf ORDNER PARTIE HTML FUEGO · bericht ORDNER [--aus DIR] [--commit SHA]');
}
if (require.main === module) {
  try { main(); } catch (e) { console.error('KEIN URTEIL: ' + e.message); process.exitCode = 1; }
}
module.exports = {FEST, QUELLE, FUEGO_SHA, PARTIEN, KATEGORIEN, SCHICHTEN, schicht, auswahl, faelle, waehleY, qGepoolt,
  einstufen, lesart, setze, brettNach, zuegeBis, fuegoBefehle, fuegoWert, pruefePartie, bericht, berichtMd};
