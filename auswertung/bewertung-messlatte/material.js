// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung (docs/bewertung-messlatte-vorabfestlegung.md): Material, Gruppen, Aufteilung und Zuteilungen (§4, §5).

   Hier steht kein Bewerter. Die Datei liest die drei Quellen, spielt jede Partie nach, bildet die Gruppen aus gleichen Stellungen, teilt sie in
   Auswahl und Prüfung und nennt die Stellungen je Teil. Alles Geloste hängt nur an SHA-256 über feste Zeichenketten (LOSE).

   Bezeichnungen: Brett = Uint8Array(361) mit 0 leer, 1 Schwarz, 2 Weiß. Stellung = {id, quelle s|g|f, nr, halbzug, amZug, ki, gruppe, menge, zeit,
   schicht}. id ist <quelle><Seed oder Partienummer>-<Halbzug>. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');

const WURZEL = path.join(__dirname, '..', '..');
const N = 361, SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const seed32 = s => parseInt(sha256(s).slice(0, 8), 16) >>> 0;
const zuGtp = i => i < 0 ? 'pass' : SPALTEN[i % 19] + (19 - Math.floor(i / 19));
function vonGtp(z) {
  if (/^pass$/i.test(z)) return -1;
  const m = /^([A-HJ-T])([1-9]|1[0-9])$/i.exec(z);
  if (!m) throw new Error(`Zug „${z}“ unlesbar`);
  return (19 - Number(m[2])) * 19 + SPALTEN.indexOf(m[1].toUpperCase());
}

/* ── Festgelegt (§3, §4, §7) ────────────────────────────────────────────── */
const STAND = '910135b3e7acdc0dfc7849c7929c75c5f6f1601a';
const DATEIEN = {
  selbst: ['docs/daten/aufgabe-rohflaeche/haupt-lauf2/partien.jsonl.gz', 'dc5ab00f65c114796d5455e7f14a06722c269aa8cffc092b0e42a112a292cca1'],
  g: ['docs/daten/muster-ohne-vorgabe/lauf1/g-D.jsonl.gz', '07513291511199d98b2574496c9ace176321cc5ff928b69545dcad8b4b19157b'],
  f: ['docs/daten/muster-ohne-vorgabe/lauf1/f-D.jsonl.gz', 'aa988bd338b792b805c8998439e2c204e60541a6557f1b1dad1b63ba214d44df'],
  katago: ['docs/daten/katago-gebiet/lauf1/rohdaten.tar', 'c1e280b4117a5ba8829d3503c6bc6109ca62f6db72d7b5db56b8df680f04fdcb'],
  cfg: ['auswertung/k3-katago.cfg', '9c7c925bec4314408ec924527a0554bea30509f1753a12c043542ce7cfb37b22']
};
const SHA_INDEX = 'a54ab5ce37b3520211a1b5e48f8ee314ad608cdc6c6b6fbece93c0b00e538c38';
const KATAGO_SHA = '05c3450274bb8008e57e3011a7c80eb6e370ea395d29ab49c400bda9473766b1';
const NETZ_SHA = '9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d';
const STUFE_B = [181, 155, 98, 130, 90, 30, 170, 224, 144, 133, 140, 39, 76, 105, 139, 157, 218, 199, 80, 63, 128, 78, 231, 230];
const ZEIT_SELBST = [120, 160, 200, 240, 280], ZEIT_ARCHIV = [80, 100, 120, 160, 200], ZEIT_ZUG = [80, 120, 160, 200];
const GRUPPEN_HALBZUG = 80;

const KONFIG = {
  seedStart: 29800000, partien: 3500, archivPartien: 480,
  auswahlPartien: 1000, auswahlBloecke: 80, stufeB: STUFE_B,
  paarSelbst: 318, lagenSelbst: 1280,
  /* Stichproben, Grenzen und Umfang (§5, §7) */
  gegenprobe: 200, farbtausch: 200, gnuProbe: 100, kontrollen: 128, ohneWert: 0.05, mindestEntscheidungen: 400, gleicheSeite: 0.9, ziehungen: 10000,
  teile: {auswahl: 4, pruefung1: 8, pruefung2: 20},
  /* Zahlen aus §4, die genau wiederkommen müssen (§7 Nr. 2) */
  soll: {
    selbstPartien: 3500, schwarzVorn: 1740, weissVorn: 1760, gnuVorhanden: 2137, selbstGruppen: 2503, groessteGruppe: 60,
    archivBloecke: 240, archivGruppen: 215, groessteArchivGruppe: 5, katagoUrteile: 4800, kiHinten: 4243,
    auswahlSelbst: '735/1000', pruefungSelbst: '1768/2500', auswahlArchiv: '69/81/1620', pruefungArchiv: '146/159/3180',
    stellungenAuswahl: 6620, stellungenPruefung: 15680, entscheidungen: 636, lagen: 1916
  }
};
/* Die Zeichenketten hinter allem Gelosten (§5) */
const LOSE = {
  selbstspiel: s => `bewertung/selbstspiel/${s}`, gruppe: b => `bewertung/gruppe/${b}`, paar: s => `bewertung/paar/${s}`, lage: s => `bewertung/lage/${s}`,
  suche: id => `bewertung/suche/${id}`, simulation: id => `bewertung/simulation/${id}`, kandidat: (id, feld) => `bewertung/kandidat/${id}/${feld}`,
  rollout: (id, feld) => `bewertung/rollout/${id}/${feld}`, gegenprobe: id => `bewertung/gegenprobe/${id}`, farbtausch: id => `bewertung/farbtausch/${id}`,
  besuche: id => `bewertung/besuche/${id}`, gnugo: seed => `bewertung/gnugo/${seed}`, bootstrap: quelle => `bewertung/bootstrap/${quelle}`
};
/* Sortiert nach SHA-256 der Zeichenkette; bei gleichem Hash (praktisch nie) nach der Eingabereihenfolge */
function gelost(liste, text) { return liste.map((x, i) => [sha256(text(x)), i, x]).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]).map(e => e[2]); }

/* ── Nachspielen ────────────────────────────────────────────────────────── */
const NACHBARN = Array.from({length: N}, (_, i) => [i - 19, i + 19, i % 19 ? i - 1 : -1, i % 19 < 18 ? i + 1 : -1].filter(n => n >= 0 && n < N));
/* Eigene Regeln, unabhängig von der Engine: Schlagen, Selbstmordverbot, Superko nach der Belegung. */
class Spiel {
  constructor(brett = null, gefangen = null, {geschichte = true} = {}) {
    this.brett = brett ? Uint8Array.from(brett) : new Uint8Array(N);
    this.gefangen = gefangen ? {1: gefangen[1], 2: gefangen[2]} : {1: 0, 2: 0};
    this.gesehen = geschichte ? new Set([this.text()]) : null;
  }
  text() { return Buffer.from(this.brett.buffer, this.brett.byteOffset, N).toString('latin1'); }
  /* Steine der Kette an i, wenn sie keine Freiheit hat, sonst null */
  tot(i) {
    const b = this.brett, f = b[i], kette = [i], drin = new Set(kette);
    for (let k = 0; k < kette.length; k++) for (const n of NACHBARN[kette[k]]) {
      if (!b[n]) return null;
      if (b[n] === f && !drin.has(n)) { drin.add(n); kette.push(n); }
    }
    return kette;
  }
  /* Setzt farbe auf i (−1 = Pass). Rückgabe null oder der Grund, warum der Zug nicht geht. */
  setze(i, farbe) {
    if (i === -1) return null;
    if (!(Number.isInteger(i) && i >= 0 && i < N)) return `Feld ${i} gibt es nicht`;
    if (this.brett[i]) return `${zuGtp(i)} ist besetzt`;
    this.brett[i] = farbe;
    for (const n of NACHBARN[i]) if (this.brett[n] === 3 - farbe) {
      const k = this.tot(n);
      if (k) { for (const s of k) this.brett[s] = 0; this.gefangen[farbe] += k.length; }
    }
    if (this.tot(i)) return `${zuGtp(i)} ist Selbstmord`;
    if (this.gesehen) {
      const t = this.text();
      if (this.gesehen.has(t)) return `${zuGtp(i)} wiederholt eine Stellung`;
      this.gesehen.add(t);
    }
    return null;
  }
}
/* Spielt zuege (Felder, abwechselnd ab Schwarz) und hält die Stellungen nach den Halbzügen in punkte fest: Map Halbzug → {brett, gefangen}. */
function nachspielen(zuege, punkte = []) {
  const s = new Spiel(), aus = new Map(), will = new Set(punkte);
  for (let k = 0; k < zuege.length; k++) {
    const f = s.setze(zuege[k], 1 + k % 2);
    if (f) return {fehler: `Halbzug ${k + 1}: ${f}`};
    if (will.has(k + 1)) aus.set(k + 1, {brett: Uint8Array.from(s.brett), gefangen: {...s.gefangen}});
  }
  return {brett: s.brett, gefangen: s.gefangen, punkte: aus};
}
const brettHash = b => sha256(Buffer.from(b.buffer, b.byteOffset, N));
const brettText = b => Array.from(b, c => '.XO'[c]).join('');
function ausText(t) {
  if (typeof t !== 'string' || t.length !== N || /[^.XO]/.test(t)) throw new Error('Brett unlesbar');
  return Uint8Array.from(t, c => '.XO'.indexOf(c));
}
/* Kennung einer Stellung für Zuordnungen: Brett, Gefangene und Seite am Zug */
const stellungsHash = (brett, gefangen, amZug) => sha256(`${brettText(brett)}|${gefangen[1]}|${gefangen[2]}|${amZug}`);

/* Kleinste der acht Lagen eines Bretts: gedreht oder gespiegelt gleiche Stellungen haben dieselbe */
const LAGEN = Array.from({length: 8}, (_, k) => Array.from({length: N}, (_, i) => {
  let x = i % 19, y = Math.floor(i / 19);
  if (k & 1) x = 18 - x;
  if (k & 2) y = 18 - y;
  return k & 4 ? x * 19 + y : y * 19 + x;
}));
function normalform(brett) {
  let kleinste = null;
  const b = Buffer.alloc(N);
  for (const l of LAGEN) { for (let i = 0; i < N; i++) b[i] = brett[l[i]]; const t = b.toString('latin1'); if (kleinste === null || t < kleinste) kleinste = t; }
  return kleinste;
}

/* ── Dateien lesen ──────────────────────────────────────────────────────── */
function liesDatei(was, wurzel = WURZEL) {
  const [datei, sha] = DATEIEN[was], b = fs.readFileSync(path.join(wurzel, datei)), ist = sha256(b);
  if (ist !== sha) throw new Error(`Prüfsumme ${datei}: ${ist.slice(0, 12)} statt ${sha.slice(0, 12)}`);
  return b;
}
const zeilen = b => zlib.gunzipSync(b).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
/* Kleiner Leser für tar (ustar, nur gewöhnliche Dateien) */
function* tarDateien(b) {
  for (let p = 0; p + 512 <= b.length;) {
    const name = b.toString('latin1', p, p + 100).replace(/\0.*$/s, '');
    if (!name) return;
    const groesse = parseInt(b.toString('latin1', p + 124, p + 136).replace(/[\0 ]+$/, ''), 8), typ = b[p + 156];
    if (!Number.isFinite(groesse)) throw new Error(`tar: Größe von ${name} unlesbar`);
    if (typ === 0 || typ === 48) yield {name, daten: b.subarray(p + 512, p + 512 + groesse)};
    p += 512 + Math.ceil(groesse / 512) * 512;
  }
}
function flaeche(stand) {
  const m = /^B (\d+(?:\.\d+)?) : W (\d+(?:\.\d+)?)$/.exec(stand);
  if (!m) throw new Error(`Stand „${stand}“ unlesbar`);
  return Number(m[1]) - Number(m[2]);
}
/* Gilt ein Urteil von GNU Go? Dieselben Bedingungen wie in der Rohflächen-Messung, dazu nie Gleichstand (Komi 7,5). */
const gnuOk = g => !!g && Array.isArray(g.fehler) && !g.fehler.length && g.brettOk === true && Number.isFinite(g.stand) && g.stand !== 0;

/* Rückgabe {partien: [{seed, zuege, hash, standHarness, gnu}], archiv: [{quelle, nr, ki, zuege, gefangen}], katago: Map id → Vorsprung Schwarz} */
function liesQuellen(wurzel = WURZEL) {
  liesDatei('cfg', wurzel);
  const partien = zeilen(liesDatei('selbst', wurzel)).map(p => ({seed: p.seed, zuege: p.zuege.map(z => z[0]), hash: p.hash, standHarness: flaeche(p.stand),
    gnu: p.gnu && p.gnu.mit ? {...p.gnu.mit, hash: p.gnu.hash} : null}));
  const archiv = [];
  for (const q of ['g', 'f']) for (const p of zeilen(liesDatei(q, wurzel))) {
    if (p.komi !== 7.5 || p.vorgabe !== 0 || p.beginnt !== 'S') throw new Error(`Archiv ${q}${p.nr}: Komi, Vorgabe oder Beginn weichen ab`);
    const ki = p.wirFarbe === 'S' ? 1 : 2;
    archiv.push({quelle: q, nr: p.nr, ki, zuege: p.zuege.map(vonGtp), gefangen: {[ki]: p.gefangen.wir, [3 - ki]: p.gefangen.gegner}});
  }
  const katago = new Map();
  for (const {name, daten} of tarDateien(liesDatei('katago', wurzel))) {
    if (!/-h\.json\.gz$/.test(name)) continue;       /* w = Wiederholungen der Stufe A */
    for (const a of JSON.parse(zlib.gunzipSync(daten)).antworten) {
      const m = /^h-([gf]\d+-\d+)$/.exec(a.id), v = a.rootInfo && a.rootInfo.scoreLead;
      if (!m || katago.has(m[1]) || a.rootInfo.currentPlayer !== 'B' || !Number.isFinite(v)) throw new Error(`KataGo-Urteil ${a.id} unbrauchbar`);
      katago.set(m[1], v);
    }
  }
  return {partien, archiv, katago};
}

/* ── Gruppen, Aufteilung, Stellungen ────────────────────────────────────── */
const groesser = (a, b) => a - b;
/* Füllt in gegebener Reihenfolge, bis mindestens ziel Einheiten drin sind */
function fuelle(reihenfolge, gruppen, ziel, vorweg = []) {
  const drin = new Set(vorweg);
  let n = vorweg.reduce((s, g) => s + gruppen.get(g).length, 0);
  for (const g of reihenfolge) { if (n >= ziel) break; if (!drin.has(g)) { drin.add(g); n += gruppen.get(g).length; } }
  return drin;
}

/* Baut das Material aus den Quellen. konfig nennt die Größen (Tests nehmen kleinere). Alles, was nicht wiederkommt, steht in gruende. */
function baue(quellen, konfig = KONFIG) {
  const gruende = [], {partien, archiv, katago} = quellen;
  /* Selbstspiel: nachspielen, Endbrett, Gruppen aus gleicher Stellung nach 80 Halbzügen */
  const nachForm = new Map(), spiel = new Map();
  for (const p of partien) {
    if (spiel.has('s' + p.seed)) { gruende.push(`Regel 2: Seed ${p.seed} doppelt`); continue; }
    const letzter = Math.max(...ZEIT_SELBST) + p.seed % 2, r = nachspielen(p.zuege, [GRUPPEN_HALBZUG]);
    if (r.fehler) { gruende.push(`Regel 3: Seed ${p.seed}: ${r.fehler}`); continue; }
    if (brettHash(r.brett) !== p.hash) gruende.push(`Regel 3: Seed ${p.seed}: Endbrett weicht ab`);
    if (p.zuege.length < letzter) { gruende.push(`Regel 3: Seed ${p.seed}: nur ${p.zuege.length} Halbzüge`); continue; }
    const form = normalform(r.punkte.get(GRUPPEN_HALBZUG).brett);
    if (!nachForm.has(form)) nachForm.set(form, []);
    nachForm.get(form).push(p.seed);
    spiel.set('s' + p.seed, {quelle: 's', nr: p.seed, ki: null, zuege: p.zuege, gnu: p.gnu, hash: p.hash});
  }
  const selbstGruppen = new Map([...nachForm.values()].map(v => [Math.min(...v), v.sort(groesser)]));
  /* Archiv: Blöcke aus je vier Partien, verbunden über gleiche Stellungen zum selben Zeitpunkt */
  const eltern = new Map(), finde = x => { while (eltern.get(x) !== x) x = eltern.get(x); return x; };
  const ersterBlock = new Map(), bloecke = new Map();
  for (const p of archiv) {
    const name = p.quelle + p.nr, b = Math.ceil(p.nr / 2), r = nachspielen(p.zuege, ZEIT_ARCHIV);
    if (spiel.has(name)) { gruende.push(`Regel 2: Partie ${name} doppelt`); continue; }
    if (r.fehler) { gruende.push(`Regel 3: Partie ${name}: ${r.fehler}`); continue; }
    if (p.ki !== (p.nr % 2 ? 2 : 1)) gruende.push(`Regel 2: Partie ${name}: KI-Farbe passt nicht zur Nummer`);
    if (r.gefangen[1] !== p.gefangen[1] || r.gefangen[2] !== p.gefangen[2]) gruende.push(`Regel 3: Partie ${name}: Gefangene weichen ab`);
    if (r.punkte.size !== ZEIT_ARCHIV.length) { gruende.push(`Regel 3: Partie ${name}: nur ${p.zuege.length} Halbzüge`); continue; }
    spiel.set(name, {quelle: p.quelle, nr: p.nr, ki: p.ki, zuege: p.zuege});
    if (!eltern.has(b)) { eltern.set(b, b); bloecke.set(b, []); }
    bloecke.get(b).push(name);
    for (const t of ZEIT_ARCHIV) {
      const k = t + '|' + normalform(r.punkte.get(t).brett);
      if (!ersterBlock.has(k)) ersterBlock.set(k, b);
      const x = finde(ersterBlock.get(k)), y = finde(b);
      if (x !== y) eltern.set(Math.max(x, y), Math.min(x, y));
    }
  }
  const archivGruppen = new Map();
  for (const b of [...bloecke.keys()].sort(groesser)) { const g = finde(b); if (!archivGruppen.has(g)) archivGruppen.set(g, []); archivGruppen.get(g).push(b); }
  for (const [b, namen] of bloecke) if (namen.length !== 4) gruende.push(`Regel 2: Block ${b} hat ${namen.length} statt 4 Partien`);

  /* Aufteilung (§4) */
  const auswahlS = fuelle(gelost([...selbstGruppen.keys()].sort(groesser), LOSE.selbstspiel), selbstGruppen, konfig.auswahlPartien);
  const vorweg = [...new Set(konfig.stufeB.filter(b => eltern.has(b)).map(finde))];
  const auswahlA = fuelle(gelost([...archivGruppen.keys()].sort(groesser), LOSE.gruppe), archivGruppen, konfig.auswahlBloecke, vorweg);
  const gruppeVon = new Map(), mengeVon = new Map();
  for (const [g, seeds] of selbstGruppen) for (const s of seeds) { gruppeVon.set('s' + s, 's' + g); mengeVon.set('s' + s, auswahlS.has(g) ? 'auswahl' : 'pruefung'); }
  for (const [g, bs] of archivGruppen) for (const b of bs) for (const n of bloecke.get(b)) { gruppeVon.set(n, 'a' + g); mengeVon.set(n, auswahlA.has(g) ? 'auswahl' : 'pruefung'); }

  const m = {konfig, spiel, katago, selbstGruppen, archivGruppen, bloecke, gruppeVon, mengeVon, gruende};
  m.stellungen = {auswahl: stellungenA(m, 'auswahl'), pruefung: stellungenA(m, 'pruefung')};
  m.entscheidungen = entscheidungen(m);
  m.lagen = lagen(m);
  if (konfig.soll) pruefeSoll(m, quellen);
  return m;
}

/* Eine Stellung nach halbzug Halbzügen der Partie name. feld benennt die Zeitpunkte (Index zeit). */
function stelle(m, name, halbzug, zeit, art) {
  const p = m.spiel.get(name), amZug = 1 + halbzug % 2;
  if (halbzug > p.zuege.length) throw new Error(`${name}: Halbzug ${halbzug} liegt hinter dem Partieende`);
  const schicht = p.quelle === 's' ? `s|${zeit}|${amZug}` : `${p.quelle}|${zeit}|${p.ki}`;
  return {id: `${name}-${halbzug}`, partie: name, quelle: p.quelle, nr: p.nr, ki: p.ki, halbzug, amZug, zeit, schicht, gruppe: m.gruppeVon.get(name), menge: m.mengeVon.get(name), art};
}
/* A und C2: alle Partien der Menge zu je fünf Zeitpunkten */
function stellungenA(m, menge) {
  const aus = [];
  for (const [name, p] of m.spiel) {
    if (m.mengeVon.get(name) !== menge) continue;
    (p.quelle === 's' ? ZEIT_SELBST.map(t => t + p.nr % 2) : ZEIT_ARCHIV).forEach((t, zeit) => aus.push(stelle(m, name, t, zeit, 'A')));
  }
  return aus;
}
const pruefBloecke = m => [...m.archivGruppen.values()].flat().filter(b => m.mengeVon.get(m.bloecke.get(b)[0]) === 'pruefung').sort(groesser);
const pruefGruppen = m => [...m.selbstGruppen.keys()].filter(g => m.mengeVon.get('s' + g) === 'pruefung').sort(groesser);
/* B und C3 (§5, Zuteilung der 636 Entscheidungen) */
function entscheidungen(m) {
  const aus = [];
  pruefBloecke(m).forEach((b, i) => {
    for (const q of ['g', 'f']) {
      const zeit = (Math.floor(i / 2) + (q === 'f' ? 2 : 0)) % 4, kiWeiss = (i % 2 === 0) === (q === 'g');
      aus.push(stelle(m, q + (kiWeiss ? 2 * b - 1 : 2 * b), ZEIT_ZUG[zeit] + (kiWeiss ? 1 : 0), zeit, 'B'));
    }
  });
  gelost(pruefGruppen(m), LOSE.paar).slice(0, m.konfig.paarSelbst).forEach((g, i) => {
    const zeit = i % 4;
    aus.push(stelle(m, 's' + g, ZEIT_ZUG[zeit] + Math.floor(i / 4) % 2, zeit, 'B'));
  });
  return aus;
}
/* C1 (§5, Zuteilung der 1 916 Stellungen) */
function lagen(m) {
  const aus = [];
  gelost(pruefGruppen(m), LOSE.lage).slice(0, m.konfig.lagenSelbst).forEach((g, i) => aus.push(stelle(m, 's' + g, ZEIT_SELBST[i % 5] + g % 2, i % 5, 'C1')));
  pruefBloecke(m).forEach((b, i) => ['g' + (2 * b - 1), 'g' + 2 * b, 'f' + (2 * b - 1), 'f' + 2 * b].forEach((name, j) => {
    const zeit = (i + j) % 5;
    aus.push(stelle(m, name, ZEIT_ARCHIV[zeit], zeit, 'C1'));
  }));
  return aus;
}

/* §7 Nr. 2: Die Zahlen aus §4 kommen genau wieder */
function pruefeSoll(m, {partien, katago}) {
  const zaehl = (menge, q) => m.stellungen[menge].filter(s => q === 's' ? s.quelle === 's' : s.quelle !== 's');
  const gruppen = l => new Set(l.map(s => s.gruppe)).size, spiele = l => new Set(l.map(s => s.partie)).size;
  const selbst = l => `${gruppen(l)}/${spiele(l)}`, arch = l => `${gruppen(l)}/${new Set(l.map(s => Math.ceil(s.nr / 2))).size}/${l.length}`;
  const groesste = g => Math.max(0, ...[...g.values()].map(v => v.length));
  let kiHinten = 0;
  for (const s of [...m.stellungen.auswahl, ...m.stellungen.pruefung]) if (s.quelle !== 's') {
    const v = katago.get(s.id);
    if (v === undefined) m.gruende.push(`Regel 2: KataGo-Urteil zu ${s.id} fehlt`);
    else if (v * (s.ki === 1 ? 1 : -1) < 0) kiHinten++;
  }
  const k = m.konfig, seeds = partien.map(p => p.seed).sort(groesser);
  if (seeds.some((s, i) => s !== k.seedStart + i)) m.gruende.push('Regel 2: Seeds der Selbstspielpartien nicht lückenlos');
  const ist = {
    selbstPartien: partien.length, schwarzVorn: partien.filter(p => p.standHarness > 0).length, weissVorn: partien.filter(p => p.standHarness < 0).length,
    gnuVorhanden: partien.filter(p => gnuOk(p.gnu) && p.gnu.hash === p.hash).length, selbstGruppen: m.selbstGruppen.size, groessteGruppe: groesste(m.selbstGruppen),
    archivBloecke: m.bloecke.size, archivGruppen: m.archivGruppen.size, groessteArchivGruppe: groesste(m.archivGruppen), katagoUrteile: katago.size, kiHinten,
    auswahlSelbst: selbst(zaehl('auswahl', 's')), pruefungSelbst: selbst(zaehl('pruefung', 's')), auswahlArchiv: arch(zaehl('auswahl', 'a')), pruefungArchiv: arch(zaehl('pruefung', 'a')),
    stellungenAuswahl: m.stellungen.auswahl.length, stellungenPruefung: m.stellungen.pruefung.length, entscheidungen: m.entscheidungen.length, lagen: m.lagen.length
  };
  for (const [name, wert] of Object.entries(k.soll)) if (ist[name] !== wert) m.gruende.push(`Regel 2: ${name} ist ${ist[name]} statt ${wert}`);
  m.zahlen = ist;
}

/* Die Stellung selbst: Brett, Gefangene und alles, was die Suche aus der Partie braucht */
function hole(m, s) {
  const p = m.spiel.get(s.partie), zuege = p.zuege.slice(0, s.halbzug), r = nachspielen(zuege);
  if (r.fehler) throw new Error(`${s.id}: ${r.fehler}`);
  return {brett: Uint8Array.from(r.brett), gefangen: {...r.gefangen}, zuege, amZug: s.amZug};
}

module.exports = {WURZEL, N, STAND, DATEIEN, SHA_INDEX, KATAGO_SHA, NETZ_SHA, STUFE_B, KONFIG, LOSE, ZEIT_SELBST, ZEIT_ARCHIV, ZEIT_ZUG, NACHBARN, Spiel, sha256, seed32, zuGtp, vonGtp, gelost,
                 nachspielen, brettHash, brettText, ausText, stellungsHash, normalform, liesDatei, tarDateien, gnuOk, liesQuellen, baue, stelle, hole, pruefBloecke, pruefGruppen};
