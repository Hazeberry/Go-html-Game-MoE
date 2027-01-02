// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Umsetzung von netzTopSchutz (docs/netz-top-schutz-vorabfestlegung.md §5):

   1. Bitgleich bei 0: an echten Stellungen ab Zug 80 (mit und ohne Schutzfall) gleiche Züge, Netzeingaben und
      Protokolle wie der Stand vor der Umsetzung (d414894, je Stand ein eigener Prozess); mit und ohne Protokoll
      gleiche Züge.
   2. _enNachruecken an gebauten Daten: Beispiel aus §1, f = 0, s = 1, 2 (top 4) und 3 (top 6), ohne Schutzfall
      dieselbe Liste, top = K und top > K, Rückgabe s.
   3. Garantie bei 1 über zufällige Listen; bei 0 gleich der bisherigen Regel; Abweichung genau bei s > 0.
   4. Protokoll: s bei Schalter 0 und 1 gleich, an den Schutzfällen > 0.
   5. lerner-pruefung.js: nachruecken ohne Schutz wie bisher, mit Schutz wie die Engine.
   6. Bericht an Attrappen der Rohdaten: jede Regel aus §6, Urteil nach §4.
   7. Arme und Workflow wie festgelegt.

   Aufruf:  node tests/netz-top-schutz.js
   Kindprozess (intern): node tests/netz-top-schutz.js --kind <index.html> <schutz> <protokoll 0|1> */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const {execFileSync, spawnSync} = require('child_process');
const wurzel = path.join(__dirname, '..');
const LD = require('../auswertung/lerner-daten.js');
const LP = require('../auswertung/lerner-pruefung.js');

/* Stellungen aus der ersten Prüfpartie (dort nur ungerade Zugzahlen); 105, 125 und 215 sind Schutzfälle (s = 1),
   111 und 151 nicht.
   Geprüft beim Schreiben am Stand dieser Umsetzung mit 30 Simulationen. */
const ZUEGE = [105, 111, 125, 151, 215];
const SCHUTZFAELLE = [105, 125, 215];

function kind(html, schutz, protokoll) {
  const {ladeKI} = require('./rahmen');
  const K = ladeKI({htmlPfad: html, mitNetz: false});
  const DEFAULT = JSON.parse(JSON.stringify(K.PARAMS));
  const P = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(wurzel, 'docs', 'daten', 'muster-endspiel-pruef.jsonl.gz'))).toString('utf8').split('\n')[0]);
  const aus = [];
  for (const s of LD.stellungen(K, P, 80, true).filter(x => ZUEGE.includes(x.k))) {
    Object.assign(K.PARAMS, DEFAULT, {mctsFixedSims: 30, adaptiveBudgetEnabled: 0, mctsTreeReuse: 0, resignEnabled: 0, netzTopSchutz: schutz});
    K.neuePartie && K.neuePartie();
    Math.random = LP.mulberry32((s.k * 977 + 13) >>> 0);
    if (protokoll) K.endspielNetzProtokoll(true);
    const r = K.getAIMove(Uint8Array.from(s.b), s.c, new Set(), {1: 0, 2: 0}, s.k, 'hard', 1, s.ko >= 0 ? s.ko : null, s.letzt,
                          {zugKontext: {gegnerzug: s.letzt, eigenerVorzug: s.vorletzt}});
    const prot = protokoll ? K.endspielNetzProtokoll(false) : null;
    aus.push({k: s.k, zug: r.type === 'stone' ? r.y * 19 + r.x : r.type,
              puffer: crypto.createHash('sha256').update(Uint8Array.from(K._enPuffer)).digest('hex'), prot});
  }
  return aus;
}
if (process.argv[2] === '--kind') {
  require('./rahmen').gibAusUndEnde(JSON.stringify(kind(process.argv[3], +process.argv[4], process.argv[5] === '1')));
  return;
}

const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML, engineOderSkip} = require('./rahmen');
const B = require('../auswertung/netz-top-schutz/bericht.js');
const VORHER = 'd41489482170dfca3e9570600369ad427d2022df';   /* main vor der Umsetzung (nach #531) */
const K = ladeKI({htmlPfad: STANDARD_HTML, mitNetz: false});
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'netz-top-schutz-'));
const imKind = (html, schutz, protokoll) => JSON.parse(execFileSync(process.execPath, [__filename, '--kind', html, String(schutz), protokoll ? '1' : '0'],
                                                                  {encoding: 'utf8', maxBuffer: 16 << 20, timeout: 600000}));
const ohneS = prot => (prot || []).map(({mc, f, v, zk}) => ({mc, f, v, zk}));

/* ───── 1. und 4.: echte Stellungen ───── */
let neu0 = null;
test('Bitgleich bei 0: Züge, Netzeingaben und Protokoll wie der Stand vor der Umsetzung', () => {
  const e = engineOderSkip(VORHER);
  if (e.skip) return e;
  const alt = imKind(e.datei, 0, true);
  neu0 = imKind(STANDARD_HTML, 0, true);
  pruefeGleich(alt.map(x => x.k).join(), ZUEGE.join(), 'alle Stellungen gefunden');
  for (let i = 0; i < alt.length; i++) {
    pruefeGleich(neu0[i].zug, alt[i].zug, `Zug ${alt[i].k}: gleicher Zug`);
    pruefeGleich(neu0[i].puffer, alt[i].puffer, `Zug ${alt[i].k}: gleiche Netzeingabe`);
    pruefeGleich(JSON.stringify(ohneS(neu0[i].prot)), JSON.stringify(alt[i].prot), `Zug ${alt[i].k}: gleiches Protokoll (ohne s)`);
    pruefe(alt[i].prot.every(x => !('s' in x)), 'der alte Stand kennt s nicht');
  }
});

test('Protokoll: s bei 0 und 1 gleich, an den Schutzfällen > 0; mit und ohne Protokoll gleiche Züge', () => {
  const n0 = neu0 || imKind(STANDARD_HTML, 0, true), n1 = imKind(STANDARD_HTML, 1, true);
  const o0 = imKind(STANDARD_HTML, 0, false), o1 = imKind(STANDARD_HTML, 1, false);
  for (let i = 0; i < n0.length; i++) {
    const k = n0[i].k, s0 = n0[i].prot.map(x => x.s), s1 = n1[i].prot.map(x => x.s);
    pruefeGleich(n0[i].prot.length, 1, `Zug ${k}: ein Netzaufruf`);
    pruefeGleich(s1.join(), s0.join(), `Zug ${k}: s unabhängig vom Schalter`);
    pruefeGleich(s0[0] > 0, SCHUTZFAELLE.includes(k), `Zug ${k}: Schutzfall ${SCHUTZFAELLE.includes(k)}`);
    pruefeGleich(o0[i].zug, n0[i].zug, `Zug ${k}, Schalter 0: Protokoll ändert den Zug nicht`);
    pruefeGleich(o1[i].zug, n1[i].zug, `Zug ${k}, Schalter 1: Protokoll ändert den Zug nicht`);
    pruefeGleich(n1[i].puffer, n0[i].puffer, `Zug ${k}: der Schalter ändert die Netzeingabe nicht`);
    if (!SCHUTZFAELLE.includes(k)) pruefeGleich(n1[i].zug, n0[i].zug, `Zug ${k}: ohne Schutzfall gleicher Zug`);
  }
});

/* ───── 2. und 3.: _enNachruecken an gebauten Daten ───── */
const liste = n => Array.from({length: n}, (_, i) => ({m: {idx: i}, score: 1000 - i}));
const pMit = (n, favoriten) => { const p = new Float64Array(361).fill(0.0001); favoriten.forEach((f, i) => { p[f] = 0.9 - 0.01 * i; }); return p; };
const kopfIdx = (l, K = 16) => l.slice(0, K).map(x => x.m.idx);
/* Die bisherige Regel, wörtlich aus index.html vor der Umsetzung (d414894), als Vergleich */
function bisher(scored, p, K, top) {
  if (top > 0 && scored.length > K) {
    const kopf = scored.slice(0, K), drin = new Set(kopf.map(s => s.m.idx));
    const rest = scored.slice(K).sort((a, b) => p[b.m.idx] - p[a.m.idx]);
    const beste = [...scored].sort((a, b) => p[b.m.idx] - p[a.m.idx]).slice(0, top);
    const fehlt = beste.filter(s => !drin.has(s.m.idx));
    if (fehlt.length) {
      const weg = new Set(fehlt.map(s => s.m.idx));
      const neu = [...kopf.slice(0, K - fehlt.length), ...fehlt, ...kopf.slice(K - fehlt.length), ...rest.filter(s => !weg.has(s.m.idx))];
      scored.splice(0, scored.length, ...neu);
    }
  }
}

test('_enNachruecken: Beispiel aus §1, f = 0, s = 1, 2 und 3, ohne Schutzfall, top = K und top > K', () => {
  const N = K._enNachruecken;
  pruefe(typeof N === 'function', '_enNachruecken herausgereicht');
  const lauf = (fav, schutz, top = 4, n = 50, KK = 16) => { const l = liste(n); const s = N(l, pMit(n, fav), KK, top, schutz); return {l, s, kopf: kopfIdx(l, KK)}; };
  /* §1: Netz-Top-4 auf den Rängen 13, 46, 33, 45 */
  let a = lauf([13, 46, 33, 45], 0), b = lauf([13, 46, 33, 45], 1);
  pruefeGleich(a.kopf.join(), '0,1,2,3,4,5,6,7,8,9,10,11,12,46,33,45', 'Schalter 0: Rang 13 fehlt');
  pruefeGleich(b.kopf.join(), '0,1,2,3,4,5,6,7,8,9,10,11,13,46,33,45', 'Schalter 1: alle vier dabei, 15, 14, 12 verdrängt');
  pruefeGleich(b.l.slice(16, 19).map(x => x.m.idx).join(), '12,14,15', 'die Verdrängten folgen in ursprünglicher Reihenfolge');
  pruefeGleich(`${a.s}/${b.s}`, '1/1', 's = 1');
  /* f = 0: alle Favoriten schon im Kopf, nichts ändert sich */
  a = lauf([3, 7, 1, 15], 1);
  pruefeGleich(`${a.kopf.join()}/${a.s}`, '0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15/0', 'f = 0');
  /* s = 2: Favoriten 14, 15, 40, 41 */
  a = lauf([14, 15, 40, 41], 0); b = lauf([14, 15, 40, 41], 1);
  pruefeGleich(`${a.kopf.join()}/${a.s}`, '0,1,2,3,4,5,6,7,8,9,10,11,12,13,40,41/2', 's = 2, Schalter 0: 14 und 15 fallen heraus');
  pruefeGleich(`${b.kopf.join()}/${b.s}`, '0,1,2,3,4,5,6,7,8,9,10,11,14,15,40,41/2', 's = 2, Schalter 1');
  /* s = 3 geht erst ab top 6 (bei top 4 ist s höchstens 2): Favoriten 13, 14, 15, 30, 31, 32 */
  a = lauf([13, 14, 15, 30, 31, 32], 0, 6); b = lauf([13, 14, 15, 30, 31, 32], 1, 6);
  pruefeGleich(`${a.s}/${b.s}`, '3/3', 's = 3 bei top 6');
  pruefeGleich(b.kopf.join(), '0,1,2,3,4,5,6,7,8,9,13,14,15,30,31,32', 's = 3, Schalter 1: alle sechs dabei');
  /* Fehlende ohne Schutzfall: 0 und 1 gleich */
  a = lauf([2, 30, 31, 32], 0); b = lauf([2, 30, 31, 32], 1);
  pruefeGleich(`${b.l.map(x => x.m.idx).join()}/${b.s}`, `${a.l.map(x => x.m.idx).join()}/0`, 'ohne Schutzfall dieselbe Liste');
  /* top = K: Favoriten 8 bis 15 und 20 bis 27 */
  const fav16 = [8, 9, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23, 24, 25, 26, 27];
  b = lauf(fav16, 1, 16);
  pruefeGleich([...b.kopf].sort((x, y) => x - y).join(), [...fav16].sort((x, y) => x - y).join(), 'top = K: genau die Favoriten');
  /* top > K (K = 4, top 6): Schalter ohne Wirkung, s = 0 */
  a = lauf([2, 3, 10, 11, 12, 13], 0, 6, 20, 4); b = lauf([2, 3, 10, 11, 12, 13], 1, 6, 20, 4);
  pruefeGleich(`${b.l.map(x => x.m.idx).join()}/${b.s}`, `${a.l.map(x => x.m.idx).join()}/0`, 'top > K: wie 0, s = 0');
  /* zu kurze Liste: nichts */
  a = lauf([1, 2, 3, 4], 1, 4, 16);
  pruefeGleich(`${a.kopf.join()}/${a.s}`, '0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15/0', 'Liste nicht länger als K');
});

test('Zufällige Listen: Garantie bei 1, bei 0 die bisherige Regel, Abweichung genau bei s > 0; lerner-pruefung gleich', () => {
  const rnd = LP.mulberry32(20261216);
  let faelle = 0, schutzfaelle = 0;
  for (let t = 0; t < 3000; t++) {
    const n = 17 + Math.floor(rnd() * 60), top = 1 + Math.floor(rnd() * 16), KK = 16;
    const p = new Float64Array(361); for (let i = 0; i < 361; i++) p[i] = rnd();
    const basis = liste(n).sort(() => rnd() - 0.5);
    const l0 = basis.slice(), l1 = basis.slice(), lb = basis.slice(), lp0 = basis.slice(), lp1 = basis.slice();
    const s0 = K._enNachruecken(l0, p, KK, top, 0), s1 = K._enNachruecken(l1, p, KK, top, 1);
    bisher(lb, p, KK, top);
    LP.nachruecken(lp0, p, KK, top, 0); LP.nachruecken(lp1, p, KK, top, 1);
    const ids = l => l.map(x => x.m.idx).join();
    if (ids(l0) !== ids(lb)) pruefe(false, `Fall ${t}: Schalter 0 weicht von der bisherigen Regel ab`);
    if (s0 !== s1) pruefe(false, `Fall ${t}: s hängt vom Schalter ab`);
    const beste = [...basis].sort((a, b) => p[b.m.idx] - p[a.m.idx]).slice(0, top).map(x => x.m.idx);
    const kopf1 = new Set(kopfIdx(l1, KK));
    if (!beste.every(i => kopf1.has(i))) pruefe(false, `Fall ${t}: Garantie bei 1 verletzt`);
    if ([...ids(l1).split(',')].sort().join() !== [...ids(basis).split(',')].sort().join()) pruefe(false, `Fall ${t}: Einträge verloren oder doppelt`);
    if ((ids(l1) !== ids(l0)) !== (s0 > 0)) pruefe(false, `Fall ${t}: Abweichung ${ids(l1) !== ids(l0)}, s ${s0}`);
    const verdraengtBei0 = beste.filter(i => !new Set(kopfIdx(l0, KK)).has(i)).length;
    if (verdraengtBei0 !== s0) pruefe(false, `Fall ${t}: s ${s0}, bei 0 fehlen ${verdraengtBei0}`);
    if (ids(lp0) !== ids(lb) || ids(lp1) !== ids(l1)) pruefe(false, `Fall ${t}: lerner-pruefung weicht ab`);
    faelle++; if (s0 > 0) schutzfaelle++;
  }
  pruefe(schutzfaelle > 100 && schutzfaelle < faelle, `${schutzfaelle} Schutzfälle unter ${faelle} Fällen`);
});

test('lerner-pruefung.js: --top-schutz im Kopf beschrieben, ohne die Option wie bisher', () => {
  const q = fs.readFileSync(path.join(wurzel, 'auswertung/lerner-pruefung.js'), 'utf8');
  pruefe(/\[--top-schutz\]/.test(q) && /opt\.topSchutz = true/.test(q), 'Option vorhanden');
  pruefe(/topSchutz: false/.test(q), 'Standard aus');
  pruefe(/nachruecken\(scored, p, E\.PARAMS\.mctsRootChildren, opt\.top, opt\.topSchutz \? 1 : 0\)/.test(q), 'haken reicht den Schalter weiter');
});

/* ───── 6.: Bericht an Attrappen der Rohdaten ───── */
const COMMIT = 'a'.repeat(40), BLOECKE = {'shared-go-logic': 'x', 'worker-ai': 'y', 'policy-net': 'z'};
/* Eine Partie: 100 Züge, Netzaufrufe ab 80 an den eigenen Zügen; Schutzfall bei 90 (s = 1), wenn schutz. TS weicht
   bei abweichungAb (am nächsten eigenen Zug) ab. */
function partie(arm, nr, o, {gewonnen = false, endstand = -5, abweichungAb = null, schutz = true, seed = B.SEED} = {}) {
  const wir = nr % 2 === 0 ? 'S' : 'W', zuege = [];
  for (let mc = 0; mc < 100; mc++) zuege.push(`P${mc}`);
  if (abweichungAb !== null && arm === 'TS') { let k = abweichungAb; if ((k % 2 === 0 ? 'S' : 'W') !== wir) k++; zuege[k] = 'X' + k; }
  const f = wir === 'S' ? 1 : 2, prot = [];
  for (let mc = 80; mc < 100; mc++) if ((mc % 2 === 0 ? 'S' : 'W') === wir) prot.push({mc, f, v: 0, zk: 1, s: schutz && (mc === 90 || mc === 91) ? 1 : 0});
  return {nr, seed: seed * 100000 + nr, ki: B.KI[arm], wirFarbe: wir, beginnt: 'S', gewonnen, endstand, zuegeAnzahl: 100, vorgabe: 0, komi: 7.5,
          aufgabe: null, ...(o === 'f' ? {gegner: {name: 'fuego', spiele: 100}} : {}), netzProtokoll: prot, zuege};
}
/* d1 Paare, in denen TS gewinnt und D verliert, d0 umgekehrt, gegen GNU Go; sonst gleiche Partien. */
function lauf(name, {d1 = 0, d0 = 0, aendern = () => {}} = {}) {
  const d = path.join(ordner, name); fs.mkdirSync(d);
  const meta = t => fs.writeFileSync(path.join(d, `meta-${t}.json`), JSON.stringify({teil: t, commit: COMMIT, bloecke: BLOECKE}));
  for (const o of Object.keys(B.GEGNER)) for (const arm of B.ARME) {
    const {teile, je} = B.GEGNER[o];
    for (let k = 0; k < teile; k++) {
      const von = 1 + k * je, zeilen = [];
      for (let nr = von; nr < von + je; nr++) {
        let opt = {};
        if (o === 'g' && nr <= d1) opt = {gewonnen: arm === 'TS', endstand: arm === 'TS' ? 3 : -3, abweichungAb: 90};
        else if (o === 'g' && nr <= d1 + d0) opt = {gewonnen: arm === 'D', endstand: arm === 'D' ? 3 : -3, abweichungAb: 90};
        zeilen.push(partie(arm, nr, o, opt));
      }
      aendern(o, arm, zeilen);
      fs.writeFileSync(path.join(d, `${o}-${arm}-${von}.jsonl`), zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
      meta(`${o}-${arm}-${von}`);
    }
  }
  for (let t = 1; t <= 12; t++) {
    const partien = Array.from({length: 30}, (_, i) => ({partie: i + 1, sieger: i % 2 ? 'A' : 'B', netzProtokoll: [{mc: 90, f: 'S', v: 0, zk: 1, s: i % 3 ? 0 : 1}]}));
    const konfig = {A: 'mctsFixedSims=120,resignEnabled=0', B: 'mctsFixedSims=120,netzTopSchutz=1,resignEnabled=0', komi: 7.5,
                    seed: B.SEED_M2 + t - 1, modus: 'standard', commit: COMMIT, abgeschlossen: true};
    fs.writeFileSync(path.join(d, `m2-TS-${t}.json`), JSON.stringify({partien, konfig}));
    meta(`m2-TS-${t}`);
  }
  const kontrolle = Array.from({length: 20}, (_, i) => partie('D', i + 1, 'g', {seed: B.SEED_KONTROLLE}));
  fs.writeFileSync(path.join(d, 'kontrolle-g.jsonl'), kontrolle.map(z => JSON.stringify(z)).join('\n') + '\n');
  meta('kontrolle-g');
  return d;
}
const ungueltig = (e, muster, name) => pruefe(!e.gueltig && e.urteil === null && e.gruende.some(g => muster.test(g)), `${name}: ${e.gruende[0] || 'gültig'}`);

test('Bericht, gültig: 16 zu 4 ergibt „Schutz ist stärker“, 10 zu 10 keine Wirkung, 4 zu 16 „Schutz kostet“', () => {
  let e = B.bewerte(lauf('gueltig', {d1: 16, d0: 4}), COMMIT, null);
  pruefeGleich(e.gruende.join(' | '), '', 'keine Gründe');
  pruefeGleich(`${e.je.g.d1}/${e.je.g.d0}/${e.je.g.paare}`, '16/4/480', 'diskordante Paare gegen GNU Go');
  pruefe(Math.abs(e.je.g.mcnemar.p - 0.011818) < 1e-5, `p ${e.je.g.mcnemar.p}`);
  pruefe(/„Schutz ist stärker“ belegt \(gegen GNU Go\)/.test(e.urteil), 'Urteil: ' + e.urteil);
  pruefeGleich(`${e.je.g.mitSchutzfall}/${e.je.g.mitZug}/${e.je.g.schutzfaelle.D}/${e.je.g.aufrufe.D}`, '480/20/480/4800', 'Häufigkeit');
  pruefeGleich(JSON.stringify(e.je.g.sVerteilung.D), '{"1":480}', 'Verteilung von s');
  pruefeGleich(e.selbst.mitSchutzfall, 120, 'Selbstspiel: Partien mit Schutzfall');
  pruefe(e.kontrolle.fehlt === 'Archiv', 'ohne Archiv: Kontrolle nennt das');
  const s = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/netz-top-schutz/bericht.js'), path.join(ordner, 'gueltig'), '--commit', COMMIT], {encoding: 'utf8'});
  pruefeGleich(s.status, 0, 'Exit 0');
  pruefe(/## Urteil/.test(s.stdout) && /## Häufigkeit des Schutzfalls/.test(s.stdout), 'Bericht mit Urteil und Häufigkeit');
  e = B.bewerte(lauf('neutral', {d1: 10, d0: 10}), COMMIT, null);
  pruefe(e.gueltig && /Keine Wirkung nachgewiesen/.test(e.urteil), 'Urteil: ' + e.urteil);
  e = B.bewerte(lauf('kostet', {d1: 4, d0: 16}), COMMIT, null);
  pruefe(e.gueltig && /„Schutz kostet Spielstärke“ \(gegen GNU Go\)/.test(e.urteil), 'Urteil: ' + e.urteil);
});

test('Bericht, ungültig: Teile, Commit, Kennung, Probe, Protokoll, Ergebnisfelder, Ausfall, Selbstspiel, Kontrolle', () => {
  for (const [name, kaputt, muster] of [
    ['fehlt', d => fs.unlinkSync(path.join(d, 'g-TS-31.jsonl')), /Regel 1: Teil g-TS-31 fehlt/],
    ['commit', d => fs.writeFileSync(path.join(d, 'meta-f-D-1.json'), JSON.stringify({teil: 'f-D-1', commit: 'b'.repeat(40), bloecke: BLOECKE})), /Regel 1: Teil f-D-1 trägt Commit/],
    ['bloecke', d => fs.writeFileSync(path.join(d, 'meta-f-D-61.json'), JSON.stringify({teil: 'f-D-61', commit: COMMIT, bloecke: {...BLOECKE, 'worker-ai': 'q'}})), /andere Engine-Blöcke/],
    ['kontrolle-fehlt', d => fs.unlinkSync(path.join(d, 'kontrolle-g.jsonl')), /Regel 1: Teil kontrolle-g fehlt/],
    ['kontrolle-meta', d => fs.unlinkSync(path.join(d, 'meta-kontrolle-g.json')), /Kennung meta-kontrolle-g.json fehlt/],
  ]) { const d = lauf('u-' + name); kaputt(d); ungueltig(B.bewerte(d, COMMIT, null), muster, name); }
  const mit = (name, f) => B.bewerte(lauf(name, {aendern: f}), COMMIT, null);
  let e0;
  /* Regel 1 je Partie */
  ungueltig(mit('u-seed', (o, a, z) => { if (o === 'g' && a === 'D' && z[0].nr === 1) z[0].seed = 24100001; }), /Partie 1: Seed 24100001 statt 24300001/, 'Seed');
  ungueltig(mit('u-ki', (o, a, z) => { if (o === 'f' && a === 'TS' && z[0].nr === 1) z[3].ki = B.KI.D; }), /Fuego Arm TS Partie 4: --ki/, '--ki');
  ungueltig(mit('u-vorgabe', (o, a, z) => { if (o === 'g' && a === 'TS' && z[0].nr === 1) z[0].vorgabe = 6; }), /Vorgabe 6, Komi 7.5 statt 0/, 'Vorgabe');
  ungueltig(mit('u-gegner', (o, a, z) => { if (o === 'f' && a === 'D' && z[0].nr === 1) z[0].gegner.spiele = 50; }), /Fuego Arm D Partie 1: falscher Gegner/, 'Gegner');
  ungueltig(mit('u-s', (o, a, z) => { if (o === 'g' && a === 'D' && z[0].nr === 1) delete z[0].netzProtokoll[0].s; }), /Netzprotokoll ohne gültiges s/, 's fehlt');
  ungueltig(mit('u-prot', (o, a, z) => { if (o === 'g' && a === 'D' && z[0].nr === 1) delete z[0].netzProtokoll; }), /kein Netzprotokoll/, 'Protokoll fehlt');
  ungueltig(mit('u-zuege', (o, a, z) => { if (o === 'g' && a === 'D' && z[0].nr === 1) delete z[0].zuege; }), /GNU Go Arm D Partie 1: keine Zugfolge/, 'Zugfolge fehlt');
  ungueltig(mit('u-anzahl', (o, a, z) => { if (o === 'g' && a === 'D' && z[0].nr === 1) z[0].zuegeAnzahl = 99; }), /zuegeAnzahl 99 passt nicht/, 'Zugzahl');
  ungueltig(mit('u-gewonnen', (o, a, z) => { if (o === 'g' && a === 'TS' && z[0].nr === 1) z[1].gewonnen = true; }), /Partie 2: gewonnen true passt nicht zu Endstand -5/, 'gewonnen');
  ungueltig(mit('u-gewonnen-fehlt', (o, a, z) => { if (o === 'f' && a === 'D' && z[0].nr === 1) delete z[1].gewonnen; }), /Partie 2: gewonnen undefined passt nicht/, 'gewonnen fehlt');
  ungueltig(mit('u-aufgabe', (o, a, z) => { if (o === 'g' && a === 'D' && z[0].nr === 1) z[0].aufgabe = 'W'; }), /Aufgabe W, obwohl/, 'Aufgabe');
  /* Regel 2: Probe */
  ungueltig(mit('u-frueh', (o, a, z) => { if (o === 'g' && a === 'TS' && z[0].nr === 1) z[2].zuege[85] = 'X85'; }), /Regel 2: GNU Go Partie 3: Zugfolgen unterscheiden sich ab Zug 85 ohne vorherigen Schutzfall/, 'Probe: früher Unterschied');
  ungueltig(mit('u-ohne-schutz', (o, a, z) => { if (o === 'g' && z[0].nr === 1) z[0] = partie(a, 1, o, {abweichungAb: 90, schutz: false}); }), /Regel 2: GNU Go Partie 1: Zugfolgen unterscheiden sich ab Zug 91 ohne vorherigen Schutzfall/, 'Probe: Unterschied ohne Schutzfall');
  ungueltig(mit('u-endstand', (o, a, z) => { if (o === 'f' && a === 'TS' && z[0].nr === 61) { z[0].endstand = 7; z[0].gewonnen = true; } }), /Regel 2: Fuego Partie 61: gleiche Zugfolge, verschiedener Endstand/, 'Probe: Endstand');
  ungueltig(mit('u-prot-s', (o, a, z) => { if (o === 'g' && a === 'TS' && z[0].nr === 1) z[4].netzProtokoll[0].s = 2; }), /Regel 2: GNU Go Partie 5: Protokolle/, 'Probe: s verschieden vor dem ersten Schutzfall');
  ungueltig(mit('u-prot-frueh-ts', (o, a, z) => { if (o === 'f' && a === 'TS' && z[0].nr === 61) z[0].netzProtokoll[2].s = 1; }), /Regel 2: Fuego Partie 61: Protokolle/, 'Probe: früherer Schutzfall nur in TS');
  /* Nachtrag 2 (Lauf 1, 20 Paare): nach dem gemeinsamen ersten Schutzfall weicht nur s ab, der Zug noch nicht. Das ist
     erlaubt: ab dem Schutzfall verbrauchen die Arme verschieden viele Zufallszahlen, und die Bewertung enthält Rauschen. */
  e0 = mit('nach-schutz', (o, a, z) => { if (o === 'g' && a === 'TS' && z[0].nr === 1) { const x = z[5].netzProtokoll.find(q => q.mc >= 94); x.s = 2; } });
  pruefe(e0.gueltig, 'nach dem ersten Schutzfall darf s abweichen, ohne dass ein Zug abweicht: ' + (e0.gruende[0] || 'gültig'));
  /* ein Schutzfall ohne verschiedenen Zug ist erlaubt (gleiche Paare sind die Regel der Attrappe) */
  /* Regel 3: Ausfall */
  ungueltig(mit('u-limit', (o, a, z) => { if (o === 'g' && a === 'D') for (const r of z) if (r.nr <= 25) { r.zuegeAnzahl = 600; r.zuege = Array(600).fill('P'); r.gewonnen = null; } }), /Regel 3: GNU Go: 25 von 480/, 'Regel 3: 25 am Zuglimit');
  let e = mit('u-limit24', (o, a, z) => { if (o === 'g' && a === 'D') for (const r of z) if (r.nr <= 24) { r.zuegeAnzahl = 600; r.zuege = Array(600).fill('P'); r.gewonnen = null; } });
  pruefe(!e.gruende.some(g => /Regel 3/.test(g)), '24 am Zuglimit: keine Regel 3');
  const ab = (arm, nr) => ({nr, stufe: 1, ki: B.KI[arm], abgebrochen: 'GNU Go: genmove B → GNU Go beendet (code null, signal SIGSEGV)'});
  e = mit('abbruch', (o, a, z) => { if (o === 'g' && z[0].nr === 391) z[0] = ab(a, 391); });
  pruefe(e.gueltig && e.je.g.ausgefallen === 1 && e.je.g.paare === 479 && /Abgebrochen gegen GNU Go/.test(B.bericht(e)), 'Abbruch: Paar fällt samt Partner heraus, Bericht nennt ihn; ' + (e.gruende[0] || ''));
  ungueltig(mit('abbruch25', (o, a, z) => { if (o === 'g' && a === 'D') z.forEach((r, i) => { if (r.nr <= 25) z[i] = ab(a, r.nr); }); }), /Regel 3: GNU Go: 25 von 480/, '25 Abbrüche');
  /* Selbstspiel und Kontrolle unter Regel 1 */
  const selbst = (name, aendern) => { const d = lauf(name); const f = path.join(d, 'm2-TS-5.json'); const j = JSON.parse(fs.readFileSync(f, 'utf8')); aendern(j); fs.writeFileSync(f, JSON.stringify(j)); return B.bewerte(d, COMMIT, null); };
  for (const [name, aendern, muster] of [
    ['s-seed', j => { j.konfig.seed = 20263001; }, /Regel 1: Selbstspiel Teil 5: Seed 20263001 statt 20263005/],
    ['s-arm', j => { j.konfig.B = 'mctsFixedSims=120,resignEnabled=0'; }, /Regel 1: Selbstspiel Teil 5: B /],
    ['s-commit', j => { j.konfig.commit = 'c'.repeat(40); }, /Regel 1: Selbstspiel Teil 5 trägt Commit/],
    ['s-offen', j => { j.konfig.abgeschlossen = false; }, /Regel 1: Selbstspiel Teil 5: nicht abgeschlossen/],
    ['s-partien', j => { j.partien.pop(); }, /Regel 1: Selbstspiel Teil 5: Partien nicht genau/],
    ['s-prot', j => { delete j.partien[0].netzProtokoll; }, /Regel 1: Selbstspiel Teil 5 Partie 1: kein Netzprotokoll/],
  ]) ungueltig(selbst(name, aendern), muster, name);
  const dk = lauf('k-seed'), fk = path.join(dk, 'kontrolle-g.jsonl');
  fs.writeFileSync(fk, fs.readFileSync(fk, 'utf8').replace('"seed":24100003', '"seed":24300003'));
  ungueltig(B.bewerte(dk, COMMIT, null), /Regel 1: Kontrolle Partie 3: Seed 24300003 statt 24100003/, 'Kontrolle: Seed');
  const s = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/netz-top-schutz/bericht.js'), path.join(ordner, 'u-fehlt'), '--commit', COMMIT], {encoding: 'utf8'});
  pruefeGleich(s.status, 1, 'Exit 1 bei KEIN URTEIL');
  pruefe(/## KEIN URTEIL/.test(s.stdout), 'Bericht sagt KEIN URTEIL');
  const ohne = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/netz-top-schutz/bericht.js'), path.join(ordner, 'gueltig')], {encoding: 'utf8'});
  pruefeGleich(ohne.status, 2, 'ohne --commit: Aufruffehler');
});

test('Kontrolle: Vergleich mit dem Archiv, Abweichung mit Grund', () => {
  const d = lauf('kontrolle'), fk = path.join(d, 'kontrolle-g.jsonl');
  const zeilen = fs.readFileSync(fk, 'utf8').trim().split('\n').map(z => JSON.parse(z));
  const archiv = path.join(ordner, 'archiv.jsonl');
  fs.writeFileSync(archiv, zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
  let e = B.bewerte(d, COMMIT, archiv);
  pruefe(e.gueltig && e.kontrolle.gleich === 20, `20 von 20 gleich: ${e.kontrolle.gleich}`);
  zeilen[4].zuege[120 % 100] = 'Y'; zeilen[6] = {nr: 7, stufe: 1, ki: B.KI.D, abgebrochen: 'Absturz'};
  fs.writeFileSync(fk, zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
  e = B.bewerte(d, COMMIT, archiv);
  pruefe(e.gueltig, 'die Kontrolle ist beschreibend: gültig, ' + (e.gruende[0] || ''));
  pruefeGleich(`${e.kontrolle.gleich}/${e.kontrolle.partien}`, '18/20', '18 von 20 gleich');
  pruefe(/Nr\. 5 ab Zug 20/.test(B.bericht(e)) && /Nr\. 7 \(abgebrochen\)/.test(B.bericht(e)), 'Abweichungen genannt');
});

/* ───── 7.: Arme und Workflow ───── */
test('Arme und Workflow wie festgelegt', () => {
  const arme = fs.readFileSync(path.join(wurzel, 'auswertung/komponenten/arme-ts.sh'), 'utf8');
  pruefe(/ARM_REIHE=\(D TS\)/.test(arme) && /\[D\]=""/.test(arme) && /\[TS\]="netzTopSchutz=1"/.test(arme), 'arme-ts.sh: D und TS');
  const ki = arm => execFileSync('bash', [path.join(wurzel, 'auswertung/komponenten/spielen.sh'), '--ki', arm], {env: {...process.env, ARME: path.join(wurzel, 'auswertung/komponenten/arme-ts.sh')}, encoding: 'utf8'}).trim();
  pruefeGleich(ki('TS'), 'mctsFixedSims=120,resignEnabled=0,netzTopSchutz=1', 'spielen.sh --ki TS');
  pruefeGleich(ki('D'), 'mctsFixedSims=120,resignEnabled=0', 'spielen.sh --ki D');
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/netz-top-schutz.yml'), 'utf8');
  pruefe(/SEED: '243'/.test(w) && /SEED_KONTROLLE: '241'/.test(w) && /SEED_M2: '20263001'/.test(w) && /VORGABE: '0'/.test(w), 'Seeds und Vorgabe');
  pruefe(/ARME: auswertung\/komponenten\/arme-ts\.sh/.test(w) && /ARME_DATEI: auswertung\/komponenten\/arme-ts\.sh/.test(w), 'Arme im Duell und im Selbstspiel');
  pruefe(/DUELL_ZUSATZ: '--netz-protokoll'/.test(w) && /HARNESS_ZUSATZ: '--netz-protokoll'/.test(w) && /OHNE_AUFGABE: '1'/.test(w), 'Protokoll an, Selbstspiel ohne Aufgabe');
  pruefe(/arm: \[D, TS\]/.test(w) && /von: \[1, 31, 61, 91, 121, 151, 181, 211, 241, 271, 301, 331, 361, 391, 421, 451\]/.test(w) && /von: \[1, 61, 121, 181, 241, 301, 361, 421\]/.test(w), 'Teile je Gegner');
  pruefe(/selbstspiel-spielen\.sh TS "\$TEIL" "\$SEED_M2"/.test(w) && /teil: \[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12\]/.test(w), 'Selbstspiel TS gegen D, 12 Teile');
  pruefe(/spielen\.sh g D 1 20 "\$SEED_KONTROLLE"/.test(w), 'Kontrolle: D, Seed 241, Partien 1 bis 20');
  pruefe(/rohdaten\.tar\.gz -O stand\/g-D-1\.jsonl/.test(w) && /docs\/daten\/netz-zugkontext\/lauf1\//.test(w), 'Archiv der Kontrolle');
  pruefe(/netz-top-schutz\/bericht\.js stand --commit "\$GITHUB_SHA"/.test(w) && /\|\| status=\$\?/.test(w), 'Bericht mit Commit, Exit abgefangen');
  pruefe(/ergebnisse\/netz-top-schutz-lauf\$\{LAUF\}/.test(w), 'Ergebnisbranch');
  pruefe(!/ubuntu-latest/.test(w) && !/Z0/.test(w), 'Runner gepinnt, keine Reste von Z0');
  pruefeGleich((w.match(/node auswertung\/netz-zugkontext\/meta\.js/g) || []).length, 4, 'Kennung in allen vier Spieljobs');
  pruefe(fs.existsSync(path.join(wurzel, 'docs/daten/netz-zugkontext/lauf1/rohdaten.tar.gz')), 'Archiv vorhanden');
});

laufeTests('netzTopSchutz: Nachrücken, Protokoll, Bericht').then(ok => process.exit(ok ? 0 : 1));
