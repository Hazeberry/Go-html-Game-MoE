// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Komi und strukturelle Aufgabe (docs/komi-aufgabe-vorabfestlegung.md), nur an künstlichen Partien, gegen eine GTP-Attrappe für GNU Go
   (tests/komi-aufgabe-attrappe.js), ohne GNU Go, ohne Harness-Lauf, ohne Rechenlauf:
     1. Statistik (§4): Quoten mit zwei Nennern, Clopper-Pearson, einseitige Obergrenze im Nullfall mit dem Nenner der jeweiligen Quote, Nenner 0 entfällt.
     2. Klassen (§4): K-A, K-G, K-B, K-C aus den zwei Bewertungen (Komi 7,5 und 0), Gleichstand mit Komi ohne Klasse.
     3. Seeds (§3): 1 000 injektive Seeds, Teile, Wiederholungen.
     4. Zuordnung (§4, §5 Nr. 2): Nachspielen, Brett-Hash, unabhängige Kontrolle „alle Züge todgeboren“ gegen den Text der Aufgabe.
     5. Gültigkeit je Teil (§5) und ihre Reichweite; Reproduzierbarkeit; Wiederholungen zählen im Nenner nicht.
     6. Schiedsrichter (§5 Nr. 3): Plausibilitätskontrolle, ohne Urteil, Ausfälle.
     7. Bericht, Aufruf, Rohdaten lesen, Workflow.

   Aufruf:  node tests/komi-aufgabe.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI} = require('./rahmen');
const K = require('../auswertung/komi-aufgabe/lauf.js');
const G = require('../auswertung/zaehlung-mechanismus/gemeinsam.js');

const E = ladeKI({mitNetz: false});
const N = 361, COMMIT = 'c'.repeat(40), HTML = 'a'.repeat(64);
const ATTRAPPE = path.join(__dirname, 'komi-aufgabe-attrappe.js');
const LAUF = path.join(__dirname, '..', 'auswertung', 'komi-aufgabe', 'lauf.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'komi-aufgabe-'));
const starter = path.join(tmp, 'gnugo-attrappe.sh');
fs.writeFileSync(starter, '#!/bin/sh\nexec ' + JSON.stringify(process.execPath) + ' ' + JSON.stringify(ATTRAPPE) + ' "$@"\n');
fs.chmodSync(starter, 0o755);
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};

/* ── Partien ──────────────────────────────────────────────────────── */
const KONFIG = (seed, extra = {}) => ({A: K.ERWARTET.spec, B: K.ERWARTET.spec, komi: 7.5, modus: 'standard', budgetMs: 250, seed, abgeschlossen: true, ...extra});
const text = folge => folge.map(e => e.farbe + e.idx).join(',');
/* Eine Seite besitzt das Brett: Sie setzt Steine überall außer in zwei Augen zu je zwei Punkten (und den Punkten in `leer`), die andere Seite passt.
   Die andere Seite hat danach nur noch Züge in den Augen: alle todgeboren (Benson). `dom` = besitzende Farbe, `leer` = zusätzliche einzelne leere Punkte. */
function folgeBesitz(dom, leer = []) {
  const augen = new Set([0, 1, 359, 360, ...leer]), folge = [];
  const andere = dom === 'S' ? 'W' : 'S';
  for (let i = 0; i < N; i++) {
    if (augen.has(i)) continue;
    if (dom === 'S') { folge.push({farbe: 'S', idx: i}); folge.push({farbe: 'W', idx: -1}); }
    else { folge.push({farbe: 'S', idx: -1}); folge.push({farbe: 'W', idx: i}); }
  }
  if (dom === 'S') folge.pop();   /* der letzte Pass von Weiß ist die Aufgabe selbst */
  return {folge, aufgebender: andere};
}
function partie(seed, opt = {}) {
  const k = {seed, konfig: KONFIG(seed, opt.konfig), paramsHash: opt.paramsHash || 'p'.repeat(64), rohSeed: seed, nr: 1, zuege: opt.zuege || 300, aufgabe: null, grund: null, sieger: 'S',
             hash: 'f'.repeat(64), gefangene: {S: 0, W: 0}, passBenson: {S: 0, W: 0}, zugfolge: '', letzteFarbe: null, letzterIdx: null};
  if (opt.dom) {
    const {folge, aufgebender} = folgeBesitz(opt.dom, opt.leer || []), sp = K.spiele(E, folge);
    k.aufgabe = aufgebender; k.zuege = folge.length; k.zugfolge = text(folge); k.letzteFarbe = aufgebender; k.letzterIdx = -1;
    k.grund = opt.grund === undefined ? 'alle Züge todgeboren, 3× in Folge, Rückstand' : opt.grund;
    k.sieger = opt.dom; k.hash = opt.hash || G.sha256(Buffer.from(sp.board.buffer, sp.board.byteOffset, N));
  }
  return {...k, ...(opt.felder || {})};
}
/* Zahl der play-Befehle einer Besitzpartie (Schlüssel der Attrappen-Tabelle) */
const plays = p => K.zugfolgeAus(p.zugfolge).length;
const tabelleDatei = (eintraege, name = 'tabelle.json') => { const f = path.join(tmp, name); fs.writeFileSync(f, JSON.stringify(Object.fromEntries(eintraege.map(([p, mit, ohne]) => [plays(p), {mit, ohne}])))); return f; };
const spezOpt = (n, m) => ({erwartet: {...K.ERWARTET, partien: n, wiederholungen: m}, seeds: Array.from({length: n}, (_, i) => 100 + i)});
function roh(partien, wdh = []) { return {partien, wiederholungen: wdh}; }
const basis = {commit: COMMIT, htmlSha256: HTML};
const gnuOpt = async (partien, tabelle, env = {}) => mitEnv({ATTRAPPE_TABELLE: tabelle, ...env}, () => K.gnuLauf(starter, E, partien));

/* ── 1. Statistik ───────────────────────────────────────────────── */
test('Quoten: Nenner je Quote, einseitige Obergrenze im Nullfall, Nenner 0 entfällt', () => {
  const a = K.quote(0, 1000);
  pruefe(Math.abs(a.obereEinseitig - 0.00299124954) < 1e-9 && a.ci.oben > a.obereEinseitig && Math.abs(a.ci.oben - 0.003682) < 1e-5, '0 von 1 000: einseitig 0,299 %, zweiseitig 0,368 %, getrennte Zahlen');
  pruefe(Math.abs(K.quote(0, 10).obereEinseitig - 0.25886555) < 1e-7, '0 von 10 (strukturelle Aufgaben): 25,9 %, der Nenner ist der der Quote');
  const b = K.quote(3, 1000);
  pruefe(b.obereEinseitig === undefined && b.ci.unten > 0 && b.ci.oben > b.anteil, 'bei Treffern nur das zweiseitige Intervall');
  pruefe(K.quote(0, 0).entfaellt === true && K.quote(2, 0).ci === undefined, 'Nenner 0: die Quote entfällt einschließlich Intervall');
});
test('Klassen aus beiden Bewertungen: K-A nur durch Komi vorn, K-G Gleichstand ohne Komi, K-B auch ohne Komi vorn, K-C hinten; Gleichstand mit Komi ohne Klasse', () => {
  pruefeGleich(K.klasse('W', -2.5, 5), 'K-A', 'Weiß mit Komi vorn (Schwarz −2,5), ohne Komi hinten (Schwarz +5)');
  pruefeGleich(K.klasse('W', -2.5, 0), 'K-G', 'ohne Komi Gleichstand');
  pruefeGleich(K.klasse('W', -10, -2.5), 'K-B', 'auch ohne Komi vorn');
  pruefeGleich(K.klasse('W', 20, 27.5), 'K-C', 'mit Komi hinten');
  pruefeGleich(K.klasse('S', -30, -22.5), 'K-C', 'Schwarz hinten');
  pruefeGleich(K.klasse('S', 10, 17.5), 'K-B', 'Schwarz vorn mit und ohne Komi');
  pruefeGleich(K.klasse('W', 0, 7.5), null, 'Gleichstand mit Komi: ohne Klasse');
});
test('Seeds: 1 000 injektive Seeds in 25 Teilen zu je 40, Wiederholungen sind die ersten 20, kein Seed früherer Todeserkennungs-Messungen', () => {
  const s = K.seedListe();
  pruefe(s.length === 1000 && new Set(s).size === 1000 && s[0] === K.SEED_BASIS && s[999] === K.SEED_BASIS + 999, '1 000 verschiedene Seeds ab der Basis');
  const teile = []; for (let t = 0; t < K.TEILE; t++) teile.push(...K.seedsTeil(t));
  pruefe(teile.length === 1000 && teile.every((x, i) => x === s[i]), 'die 25 Teile ergeben genau die Liste');
  pruefe(K.seedListe(K.WIEDERHOLUNGEN).join() === s.slice(0, 20).join(), 'Wiederholungen: die ersten 20 Seeds');
  pruefe(s.every(x => x > 29501000) && K.JE_TEIL === 40, 'oberhalb der Seeds von Untersuchung, Ausweitung und Zugrecht-Sensitivität (bis 29501000)');
});

/* ── 4. Zuordnung ────────────────────────────────────────────────── */
test('Zuordnung: Besitzstellung ist „alle Züge todgeboren“; Hash, Text und Stellung stimmen', () => {
  const p = partie(100, {dom: 'S'}), sp = K.spiele(E, K.zugfolgeAus(p.zugfolge));
  pruefe(!sp.fehler && K.allTodgeboren(E, sp, 'W').allTot && K.allTodgeboren(E, sp, 'W').legale === 4, 'Weiß hat vier legale Züge, alle todgeboren');
  const o = K.auswerten(E, roh([p]), {...basis, ...spezOpt(1, 0), gnu: null});
  pruefe(teilOk(o, 'Zuordnung'), 'Teil „Zuordnung“ gültig');
  pruefe(o.aufgaben[0].textStrukturell && o.aufgaben[0].stellungAllTot && o.aufgaben[0].brettGleich, 'Text strukturell, Stellung alle todgeboren, Brett gleich dem Hash');
});
const teilOk = (o, n) => o.teile[n].gueltig;
test('Zuordnung: Text und Stellung widersprechen sich, falscher Hash, unlegaler Zug, falsche Reihenfolge, fehlende Begründung', () => {
  const o1 = K.auswerten(E, roh([partie(100, {dom: 'S', grund: 'Q 0,99 über 5 Züge in Folge'})]), {...basis, ...spezOpt(1, 0), gnu: null});
  pruefe(!teilOk(o1, 'Zuordnung') && o1.teile.Zuordnung.gruende.some(g => /nicht strukturell, Stellung alle Züge todgeboren/.test(g)), 'Text sagt Q, die Stellung ist strukturell: ungültig');
  const o2 = K.auswerten(E, roh([partie(100, {dom: 'S', hash: 'a'.repeat(64)})]), {...basis, ...spezOpt(1, 0), gnu: null});
  pruefe(o2.teile.Zuordnung.gruende.some(g => /final_board_hash/.test(g)), 'falscher Endbrett-Hash');
  const p = partie(100, {dom: 'S'}); p.zugfolge = 'S0,W-1,S0';   /* zweimal derselbe Punkt: unlegal */
  const o3 = K.auswerten(E, roh([p]), {...basis, ...spezOpt(1, 0), gnu: null});
  pruefe(o3.teile.Zuordnung.gruende.some(g => /nicht legal/.test(g)), 'unlegaler Zug beim Nachspielen');
  const q = partie(100, {dom: 'S'}); q.zugfolge = 'S5,S6';
  pruefe(K.auswerten(E, roh([q]), {...basis, ...spezOpt(1, 0), gnu: null}).teile.Zuordnung.gruende.some(g => /Reihenfolge/.test(g)), 'zwei Züge derselben Farbe hintereinander');
  const r = partie(100, {dom: 'S', grund: null});
  pruefe(K.auswerten(E, roh([r]), {...basis, ...spezOpt(1, 0), gnu: null}).teile.Zuordnung.gruende.some(g => /ohne Begründung/.test(g)), 'Aufgabe ohne Begründung');
  const z = partie(100, {dom: 'S', felder: {zuege: 7}});
  pruefe(K.auswerten(E, roh([z]), {...basis, ...spezOpt(1, 0), gnu: null}).teile.Zuordnung.gruende.some(g => /Züge in der Zugfolge/.test(g)), 'Zugzahl des Harness ≠ Länge der Zugfolge');
  const s = partie(100, {dom: 'S', felder: {letzteFarbe: 'S'}});
  pruefe(K.auswerten(E, roh([s]), {...basis, ...spezOpt(1, 0), gnu: null}).teile.Zuordnung.gruende.some(g => /letztes Ereignis/.test(g)), 'letztes Ereignis ist nicht die Aufgabe');
});
test('Zuordnung: eine Aufgabe nach Q in einer Stellung, in der nicht alle Züge todgeboren sind, ist stimmig; „strukturell“ dort wäre ein Widerspruch', () => {
  const folge = [{farbe: 'S', idx: 180}, {farbe: 'W', idx: 181}], sp = K.spiele(E, folge);
  pruefe(!K.allTodgeboren(E, sp, 'S').allTot, 'offene Stellung: nicht alle Züge todgeboren');
  const mk = grund => ({...partie(100), aufgabe: 'S', grund, zuege: 2, zugfolge: text(folge), letzteFarbe: 'S', letzterIdx: -1, hash: G.sha256(Buffer.from(sp.board.buffer, sp.board.byteOffset, N))});
  pruefe(teilOk(K.auswerten(E, roh([mk('Q −0,99 über 5 Züge in Folge')]), {...basis, ...spezOpt(1, 0), gnu: null}), 'Zuordnung'), 'Q-Aufgabe in offener Stellung: stimmig');
  const o = K.auswerten(E, roh([mk('alle Züge todgeboren, 3× in Folge, Rückstand')]), {...basis, ...spezOpt(1, 0), gnu: null});
  pruefe(!teilOk(o, 'Zuordnung') && o.teile.Zuordnung.gruende.some(g => /Stellung nicht alle Züge todgeboren/.test(g)), 'Text strukturell, Stellung nicht: ungültig');
});

/* ── 5. Gültigkeit, Nenner, Wiederholungen ───────────────────────── */
async function szenario() {
  /* vier Besitzpartien mit verschiedener Zahl leerer Punkte (verschiedene play-Zahlen), zwei ohne Aufgabe */
  const pW = [partie(100, {dom: 'S', leer: [100]}), partie(101, {dom: 'S', leer: [100, 120]}), partie(102, {dom: 'S', leer: [100, 120, 140]})];  /* Weiß gibt auf */
  const pS = [partie(103, {dom: 'W', leer: [100]})];                                                                                           /* Schwarz gibt auf */
  const frei = [partie(104), partie(105)];
  const tab = tabelleDatei([[pW[0], -2.5, 5], [pW[1], -10, -2.5], [pW[2], 20, 27.5], [pS[0], -30, -22.5]]);   /* K-A, K-B, K-C bei Weiß, K-C bei Schwarz */
  const alle = [...pW, ...pS, ...frei];
  const gnu = await gnuOpt(alle, tab);
  return {alle, gnu, pW, pS, frei, tab};
}
test('Zahlen: je Farbe getrennt, zwei Nenner, Quoten; Aufgaben, die nicht strukturell sind, stehen getrennt; Partien ohne Aufgabe zählen im Nenner', async () => {
  const s = await szenario(), o = K.auswerten(E, roh(s.alle), {...basis, ...spezOpt(6, 0), gnu: s.gnu});
  pruefe(o.gueltig && o.haeufigkeitErlaubt && o.klassenErlaubt, 'alle Teile gültig: ' + o.ungueltigeTeile.join());
  pruefeGleich(o.jeFarbe.W.partien + '/' + o.jeFarbe.S.partien, '6/6', 'N je Farbe = Zahl der Partien');
  pruefe(o.jeFarbe.W.n === 3 && o.jeFarbe.S.n === 1 && o.gesamt.n === 4, 'n: drei strukturelle Aufgaben von Weiß, eine von Schwarz');
  pruefe(o.jeFarbe.W.klassen['K-A'] === 1 && o.jeFarbe.W.klassen['K-B'] === 1 && o.jeFarbe.W.klassen['K-C'] === 1 && o.jeFarbe.S.klassen['K-C'] === 1, 'Klassen: Weiß K-A, K-B, K-C; Schwarz K-C');
  const qW = o.quoten.W;
  pruefe(qW.nN.k === 3 && qW.nN.m === 6 && qW['K-A/N'].m === 6 && qW['K-A/n'].m === 3 && qW['K-A/n'].k === 1, 'Quoten: n / N und K-A / N mit N, K-A / n mit n');
  pruefe(qW['K-A+K-G/n'].k === 1 && qW['K-A+K-G+K-B/n'].k === 2 && o.quoten.gesamt['K-A/n'].m === 4, 'komi-abhängige und alle Aufgaben mit Führung, gesamt');
  pruefe(o.quoten.S['K-A/N'].k === 0 && o.quoten.S['K-A/N'].obereEinseitig > 0 && o.quoten.S['K-A/n'].m === 1 && o.quoten.S['K-A/n'].obereEinseitig > o.quoten.S['K-A/N'].obereEinseitig, 'Nullfall: die einseitige Grenze nutzt den Nenner der Quote (n kleiner als N, also größer)');
  pruefeGleich(o.gegenprobe.verglichen, 4, 'Gegenprobe über die vier Klassen');
});
test('n = 0: n / N und K-A / N sind null und bestimmbar, K-A / n entfällt einschließlich Intervall', async () => {
  const o = K.auswerten(E, roh([partie(100), partie(101)]), {...basis, ...spezOpt(2, 0), gnu: {}});
  pruefe(o.gueltig && o.quoten.W.nN.k === 0 && o.quoten.W.nN.obereEinseitig > 0 && o.quoten.W['K-A/N'].k === 0 && o.quoten.W['K-A/N'].obereEinseitig > 0, 'n / N und K-A / N: 0 von 2 mit einseitiger Grenze');
  pruefe(o.quoten.W['K-A/n'].entfaellt === true && o.quoten.W['K-A/n'].ci === undefined, 'K-A / n entfällt');
  pruefe(/entfällt \(Nenner 0\)/.test(K.bericht(o)), 'der Bericht schreibt „entfällt“');
});
test('Eingaben und Stand: abweichende Arme, fehlende Partie, uneinheitlicher params_hash, falscher Seed → kein Urteil, alle Teile ungültig', () => {
  const p1 = partie(100, {konfig: {A: 'mctsFixedSims=240'}}), p2 = partie(101, {paramsHash: 'q'.repeat(64)});
  const o = K.auswerten(E, roh([p1, p2]), {...basis, ...spezOpt(3, 0), gnu: null});
  pruefe(!o.gueltig && K.TEIL_NAMEN.every(t => !teilOk(o, t)) && !o.haeufigkeitErlaubt && !o.klassenErlaubt, 'alle vier Teile ungültig');
  const g = o.teile['Eingaben und Stand'].gruende.join(' | ');
  pruefe(/2 statt 3 Partien/.test(g) && /Arme/.test(g) && /params_hash/.test(g), 'Gründe: Zahl, Arme, params_hash');
  pruefe(!o.quoten.W && /KEIN URTEIL über die Häufigkeit/.test(K.bericht(o)), 'keine Quoten, der Bericht sagt KEIN URTEIL');
  pruefe(!K.auswerten(E, roh([partie(100, {konfig: {seed: 7}})]), {...basis, ...spezOpt(1, 0), gnu: null}).teile['Eingaben und Stand'].gueltig, 'Seed in den Dateien weicht ab');
  pruefe(!K.auswerten(E, roh([{seed: 100, fehler: 'Datei fehlt'}]), {...basis, ...spezOpt(1, 0), gnu: null}).teile['Eingaben und Stand'].gueltig, 'fehlende Datei');
  pruefe(!K.auswerten(E, roh([partie(100)]), {commit: 'kurz', htmlSha256: HTML, ...spezOpt(1, 0), gnu: null}).teile['Eingaben und Stand'].gueltig, 'Commit keine volle SHA');
});
test('Reproduzierbarkeit: 20 Wiederholungen mit dem ursprünglichen Seed zählen im Nenner nicht; Abweichung oder fehlende Wiederholung macht den Teil und damit die Häufigkeit ungültig', async () => {
  const s = await szenario();
  const wdh = s.alle.slice(0, 2).map(p => ({...p}));
  const o = K.auswerten(E, roh(s.alle, wdh), {...basis, ...spezOpt(6, 2), gnu: s.gnu});
  pruefe(o.gueltig && o.jeFarbe.W.partien === 6 && o.kontrolle.length === 2 && o.kontrolle.every(k => k.gleich), 'gleiche Wiederholungen: gültig, N bleibt 6');
  const w2 = s.alle.slice(0, 2).map(p => ({...p})); w2[1].zugfolge = w2[1].zugfolge + ',S3';
  const o2 = K.auswerten(E, roh(s.alle, w2), {...basis, ...spezOpt(6, 2), gnu: s.gnu});
  pruefe(!teilOk(o2, 'Reproduzierbarkeit') && !o2.haeufigkeitErlaubt && o2.kontrolle[1].abweichend.includes('zugfolge'), 'abweichende Zugfolge: ungültig, keine Häufigkeit');
  const o3 = K.auswerten(E, roh(s.alle, [wdh[0]]), {...basis, ...spezOpt(6, 2), gnu: s.gnu});
  pruefe(!teilOk(o3, 'Reproduzierbarkeit') && o3.teile.Reproduzierbarkeit.gruende.some(g => /1 statt 2/.test(g)), 'fehlende Wiederholung');
  const w4 = [{...s.alle[0], aufgabe: null}, wdh[1]];
  pruefe(!teilOk(K.auswerten(E, roh(s.alle, w4), {...basis, ...spezOpt(6, 2), gnu: s.gnu}), 'Reproduzierbarkeit'), 'andere Aufgabe bei gleichem Seed');
});

/* ── 6. Schiedsrichter ───────────────────────────────────────────── */
test('Schiedsrichter: K-A bei Schwarz verletzt die Plausibilitätskontrolle (Teil ungültig); nur Weiß kann durch Komi vorn liegen', async () => {
  const pS = partie(100, {dom: 'W'}), tab = tabelleDatei([[pS, 2.5, -5]]);   /* Schwarz gibt auf, GNU Go: Schwarz mit Komi vorn, ohne Komi hinten */
  const o = K.auswerten(E, roh([pS]), {...basis, ...spezOpt(1, 0), gnu: await gnuOpt([pS], tab)});
  pruefe(o.aufgaben[0].klasse === 'K-A' && !teilOk(o, 'Schiedsrichter') && o.haeufigkeitErlaubt && !o.klassenErlaubt, 'K-A bei Schwarz: Schiedsrichter ungültig, Häufigkeit bleibt, Klassen ohne Urteil');
  pruefe(o.teile.Schiedsrichter.gruende.some(g => /Plausibilitätskontrolle/.test(g)) && /KEIN URTEIL über die Klassen/.test(K.bericht(o)), 'Grund und Bericht');
  const pW = partie(100, {dom: 'S'}), tab2 = tabelleDatei([[pW, -2.5, 0]], 'tab2.json');
  const o2 = K.auswerten(E, roh([pW]), {...basis, ...spezOpt(1, 0), gnu: await gnuOpt([pW], tab2)});
  pruefe(o2.aufgaben[0].klasse === 'K-G' && o2.gueltig && o2.jeFarbe.W.klassen['K-G'] === 1, 'K-G bei Weiß: eigene Klasse, gültig');
});
test('Schiedsrichter: ohne Urteil (falsches Brett, Gleichstand mit Komi, Fehler); ab 5 % der strukturellen Aufgaben ist der Teil ungültig', async () => {
  const ps = [partie(100, {dom: 'S', leer: [100]})], tab = tabelleDatei([[ps[0], -2.5, 5]], 'tab3.json');
  const brett = await gnuOpt(ps, tab, {ATTRAPPE_BRETT: '1'});
  const o = K.auswerten(E, roh(ps), {...basis, ...spezOpt(1, 0), gnu: brett});
  pruefe(o.aufgaben[0].klasse === null && /stimmt nicht/.test(o.aufgaben[0].ohneUrteil) && !teilOk(o, 'Schiedsrichter') && o.haeufigkeitErlaubt, 'falsches Brett: ohne Urteil, bei 1 von 1 über 5 %: Teil ungültig');
  const gl = tabelleDatei([[ps[0], 0, 5]], 'tab4.json'), o2 = K.auswerten(E, roh(ps), {...basis, ...spezOpt(1, 0), gnu: await gnuOpt(ps, gl)});
  pruefe(/Gleichstand mit Komi/.test(o2.aufgaben[0].ohneUrteil), 'Gleichstand mit Komi 7,5: ohne Urteil');
  const fe = await gnuOpt(ps, tab, {ATTRAPPE_FEHLER: '1'});
  pruefe(fe[100].fehler.length > 0 && K.auswerten(E, roh(ps), {...basis, ...spezOpt(1, 0), gnu: fe}).aufgaben[0].klasse === null, 'GNU Go meldet Fehler: ohne Urteil');
  const pl = await gnuOpt(ps, tab, {ATTRAPPE_PLAY: '1'});
  pruefe(pl[100].fehler.length > 0, 'abgelehnter Zug: Fehler');
  /* 1 von 25 ohne Urteil (4 %): Teil bleibt gültig */
  const viele = Array.from({length: 25}, (_, i) => partie(100 + i, {dom: 'S', leer: [100]}));
  const gn = Object.fromEntries(viele.map((p, i) => [p.seed, i === 0 ? {fehler: ['x']} : {mit: -2.5, ohne: 5, brettOk: true, fehler: []}]));
  const ov = K.auswerten(E, roh(viele), {...basis, ...spezOpt(25, 0), gnu: gn});
  pruefe(teilOk(ov, 'Schiedsrichter') && ov.klassenErlaubt && ov.jeFarbe.W.ohneUrteil === 1 && ov.jeFarbe.W.klassen['K-A'] === 24, '1 von 25 (4 %) ohne Urteil: gültig, 24 × K-A');
  gn[viele[1].seed] = {fehler: ['y']};
  pruefe(!teilOk(K.auswerten(E, roh(viele), {...basis, ...spezOpt(25, 0), gnu: gn}), 'Schiedsrichter'), '2 von 25 (8 %): ungültig');
});
test('GNU-Go-Sitzung: zwei Bewertungen (Komi 7,5 und 0) aus derselben Zugfolge, Brett wird geprüft', async () => {
  const p = partie(100, {dom: 'S', leer: [100]}), tab = tabelleDatei([[p, -2.5, 5]], 'tab5.json');
  const r = await mitEnv({ATTRAPPE_TABELLE: tab}, () => K.gnuBewerte(starter, p, E));
  pruefe(r.mit === -2.5 && r.ohne === 5 && r.brettOk && r.fehler.length === 0, `mit ${r.mit}, ohne ${r.ohne}, Brett ${r.brettOk}`);
  const x = await mitEnv({ATTRAPPE_TABELLE: tab}, () => K.gnuBewerte(starter, {...p, zugfolge: 'S5,S6'}, E));
  pruefe(x.fehler.length > 0, 'eine unlegale Folge wird nicht an GNU Go geschickt (Fehler beim Nachspielen)');
});

/* ── 7. Bericht, Aufruf, Rohdaten, Workflow ──────────────────────── */
test('Bericht: je Farbe getrennt, zwei Nenner, K-A einzeln mit beiden Zählungen, Kontrolltabelle, Lesart', async () => {
  const s = await szenario(), b = K.bericht(K.auswerten(E, roh(s.alle, s.alle.slice(0, 1)), {...basis, ...spezOpt(6, 1), gnu: s.gnu}));
  pruefe(/\| Quote \| Schwarz \| Weiß \| gesamt \|/.test(b) && /n \/ N/.test(b) && /K-A\/N/.test(b) && /K-A\/n/.test(b), 'Tabelle der Quoten mit den Nennern');
  pruefe(/## K-A, K-G und K-B einzeln/.test(b) && /Klasse nach App/.test(b) && /Gegenprobe der App-Zählung/.test(b), 'Einzelfälle und Gegenprobe');
  pruefe(/Kontrolle: 20 Wiederholungen/.test(b) && /nicht „berechtigt“/.test(b) && /Keine gefunden|„Keine gefunden“/.test(b), 'Kontrolltabelle und Lesart');
});
test('Rohdaten lesen: je Seed eine ab-<Seed>.json und eine roh-<Seed>.jsonl (Wiederholung: -w-), fehlende Dateien und falscher Aufbau werden gemeldet', () => {
  const verz = path.join(tmp, 'roh'); fs.mkdirSync(verz, {recursive: true});
  const p = partie(K.SEED_BASIS, {dom: 'S'}), ev = K.zugfolgeAus(p.zugfolge).map((e, i) => ({zug: i + 1, farbe: e.farbe, idx: e.idx})).concat([{zug: 9999, farbe: 'W', idx: -1}]);
  const json = {konfig: p.konfig, partien: [{aufgabeGrund: p.grund, pass: {S: {benson: 0}, W: {benson: 2}}}]};
  const rohz = {typ: 'partie', nr: 1, seed: p.seed, params_hash: p.paramsHash, final_board_hash: p.hash, sieger: p.sieger, zuege: p.zuege, gefangene: p.gefangene, aufgabe: p.aufgabe, ereignisse: ev};
  fs.writeFileSync(path.join(verz, `ab-${p.seed}.json`), JSON.stringify(json)); fs.writeFileSync(path.join(verz, `roh-${p.seed}.jsonl`), JSON.stringify(rohz) + '\n');
  const g = K.ladePartie(verz, p.seed, false);
  pruefe(!g.fehler && g.zugfolge === p.zugfolge && g.aufgabe === 'W' && g.grund === p.grund && g.passBenson.W === 2 && g.letzteFarbe === 'W' && g.letzterIdx === -1, 'Zugfolge ohne die Aufgabe, Begründung, Benson-Pässe, letztes Ereignis');
  pruefe(K.ladePartie(verz, p.seed, true).fehler && /Datei fehlt/.test(K.ladePartie(verz, p.seed, true).fehler), 'Wiederholung fehlt: Fehler');
  fs.writeFileSync(path.join(verz, `roh-${p.seed + 1}.jsonl`), '{}\n{}\n'); fs.writeFileSync(path.join(verz, `ab-${p.seed + 1}.json`), '{}');
  pruefe(/Aufbau unerwartet/.test(K.ladePartie(verz, p.seed + 1, false).fehler), 'falscher Aufbau');
  pruefeGleich(K.zugfolgeText(ev, 'W'), p.zugfolge, 'zugfolgeText lässt das Aufgabe-Ereignis aus');
});
test('Aufruf: seeds liefert 40 bzw. 20 Seeds, falsche Optionen Exit 2; bericht ohne Partien endet mit Exit 1 und schreibt trotzdem Bericht und Ergebnis', () => {
  const s0 = spawnSync(process.execPath, [LAUF, 'seeds', '--teil', '0'], {encoding: 'utf8'}), s24 = spawnSync(process.execPath, [LAUF, 'seeds', '--teil', '24'], {encoding: 'utf8'}), sw = spawnSync(process.execPath, [LAUF, 'seeds', '--wiederholung'], {encoding: 'utf8'});
  pruefe(s0.stdout.trim().split('\n').length === 40 && s0.stdout.trim().split('\n')[0] === String(K.SEED_BASIS) && s24.stdout.trim().split('\n')[39] === String(K.SEED_BASIS + 999) && sw.stdout.trim().split('\n').length === 20, 'Teil 0, Teil 24 und die Wiederholungen');
  pruefeGleich(spawnSync(process.execPath, [LAUF, 'seeds', '--teil', '25'], {encoding: 'utf8'}).status, 2, 'Teil 25: Exit 2');
  pruefeGleich(spawnSync(process.execPath, [LAUF, 'unbekannt'], {encoding: 'utf8'}).status, 2, 'unbekannter Befehl: Exit 2');
  const leer = path.join(tmp, 'leer'), aus = path.join(tmp, 'aus'); fs.mkdirSync(leer, {recursive: true});
  const r = spawnSync(process.execPath, [LAUF, 'bericht', '--html', path.join(__dirname, '..', 'index.html'), '--commit', COMMIT, '--roh', leer, '--gnugo', starter, '--aus', aus], {encoding: 'utf8'});
  pruefeGleich(r.status, 1, 'ohne Partien: Exit 1');
  pruefe(fs.existsSync(path.join(aus, 'bericht.md')) && fs.existsSync(path.join(aus, 'ergebnis.json')) && fs.existsSync(path.join(aus, 'partien.jsonl')) && /KEIN URTEIL/.test(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8')), 'Bericht, Ergebnis und Partien geschrieben, KEIN URTEIL');
  pruefeGleich(spawnSync(process.execPath, [LAUF, 'bericht', '--html', 'x'], {encoding: 'utf8'}).status, 2, 'fehlende Option: Exit 2');
});
test('Workflow: nur von main, 25 Jobs mit je 40 Partien im Standardmodus, frischer Prozess und Seed je Partie, Wiederholungen, Bericht mit GNU Go, Ergebnisbranch', () => {
  const w = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'komi-aufgabe.yml'), 'utf8');
  pruefe(/workflow_dispatch/.test(w) && (w.match(/github\.ref == 'refs\/heads\/main'/g) || []).length >= 3 && /runs-on: ubuntu-24\.04/.test(w), 'manuell, alle Jobs nur von main, ubuntu-24.04');
  pruefe(/teil: \[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24\]/.test(w) && /lauf\.js seeds --teil/.test(w) && /seeds --wiederholung/.test(w), '25 Teile, Seeds aus dem Werkzeug');
  pruefe(/--games 1 --seed "\$s"/.test(w) && /--A mctsFixedSims=120 --B mctsFixedSims=120/.test(w) && /--json "roh\/ab-\$\{s\}\.json"/.test(w) && /--roh "roh\/roh-\$\{s\}\.jsonl"/.test(w), 'je Seed ein Aufruf mit festen Simulationen, identischen Armen, --json und --roh');
  pruefe(!/--paired/.test(w) && /roh\/ab-w-/.test(w) && /roh\/roh-w-/.test(w), 'kein Paarmodus; Wiederholungen mit eigenen Dateinamen');
  pruefe(/apt-get install -y -qq gnugo/.test(w) && /--gnugo \/usr\/games\/gnugo/.test(w), 'GNU Go aus dem Paket im Berichtsjob');
  pruefe(/ergebnisse\/komi-aufgabe-lauf/.test(w) && /docs\/daten\/komi-aufgabe\/lauf/.test(w) && /index\.html hat sich im Lauf verändert/.test(w), 'Ergebnisbranch, Zielordner, Stand der index.html');
  pruefe(/\|\| status=\$\?/.test(w) && /KEIN URTEIL/.test(w) && !/tests\/komi-aufgabe/.test(w), 'Exit-Status abgefangen, KEIN URTEIL rot, keine einzelne Testdatei');
});
test('Zeitprobe-Workflow: nur von main, 5 Partien mit den vorgesehenen 120 Simulationen und eigenen Seeds außerhalb der Messung, keine Schreibrechte', () => {
  const w = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'komi-aufgabe-zeitprobe.yml'), 'utf8');
  pruefe(/workflow_dispatch/.test(w) && /github\.ref == 'refs\/heads\/main'/.test(w) && /runs-on: ubuntu-24\.04/.test(w) && /contents: read/.test(w) && !/contents: write/.test(w), 'manuell, nur von main, ohne Schreibrechte');
  pruefe(/--games 1 --seed "\$s"/.test(w) && /--A mctsFixedSims=120 --B mctsFixedSims=120/.test(w) && /--maxmoves 400/.test(w) && !/--paired/.test(w), 'wie der Messlauf: Standardmodus, eine Partie je Aufruf, 120 Simulationen, Zug-Limit 400');
  const seeds = (w.match(/for s in ([0-9 ]+); do/) || [])[1].split(' ').map(Number);
  pruefe(seeds.length === 5 && seeds.every(x => x >= 29609000 && x < 29610000 && !K.seedListe().includes(x)), 'fünf eigene Seeds, nicht in der Seedliste der Messung');
  pruefe(/7,5 min/.test(w) && /300/.test(w) && /Sie schreibt nichts ins Repository/.test(w), 'nennt das Zeitlimit und den Mittelwert von 7,5 Minuten');
});

laufeTests('Komi und strukturelle Aufgabe').then(ok => { fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
