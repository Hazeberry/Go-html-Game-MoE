// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zählvorschau und Todeserkennung (docs/zaehlvorschau-todeserkennung-vorabfestlegung.md): Welche Einstufungen der App
   (`toteSteineAmEnde`) weichen von den Engine-Urteilen ab, und was macht der Unterschied für den Punktestand (Fläche)?

   Reine Rechnung auf Archivdaten (Stufe-C-Rohdaten, Rohdaten des Regelurteils mit Fuego und der KataGo-Messung). Kein
   GNU Go, keine Partie, keine Änderung am Spiel. Läuft nur in GitHub Actions und nur nach ausdrücklichem Go.

   Teile:  F1 Auswahl (Ketten Typ A/B der V-Einheiten, Zuordnung zu den 76 und 8 Gruppen)
           F2 Vergleich (Status der App gegen die vorhandenen Engine-Urteile, Kategorien K1 bis K3)
           F3 Auswirkung (Δ in ganzen Punkten: Schwarzvorsprung mit App-Tot-Liste minus mit Vergleichs-Tot-Liste)
           dazu die Zusatzeinheiten (A18 in 41|312 Anfang; S4, T4, S3, T2 in 212|337 Ende), getrennt von den Hauptsummen.
   Gültigkeit (§6): je Teil nur „gültig“ oder „KEIN URTEIL“ mit Grund; ist ein Teil ungültig, endet der Lauf mit Exit 1.

   Aufruf:  node auswertung/zaehlvorschau-todeserkennung/lauf.js --html index.html --commit <40 Hex> --zip bericht.zip
              --daten <entpackte Stufe-C-Rohdaten> --fuego-tar rohdaten.tar.gz --fuego <entpackt> --katago-tar rohdaten.tar.gz
              --katago <entpackt> --punkte ergebnis.json --mech mech.json --aus <Verzeichnis> */
'use strict';
const G = require('../zaehlung-mechanismus/gemeinsam.js');
const {fs, path, L, N, brettAus, sha256} = G;

const KOMI = 7.5;
/* Eingaben (§3) mit ihren SHA-256 */
const EINGABEN = {
  zip: ['Stufe-C-Rohdaten (bericht.zip)', '0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08'],
  punkte: ['zaehlung-punkte lauf1 ergebnis.json', '28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a'],
  'fuego-tar': ['Fuego-Rohdaten (Regelurteil Lauf 1)', 'ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2'],
  'katago-tar': ['KataGo-Rohdaten (Lauf 7)', '717fea7b8fe71918cf4e5e837f2ca63a5af2b6ae6b08abb1a6a41a8b42c5c07f'],
  mech: ['Kettenzahlen der Mechanismus-Untersuchung (mech.json)', '3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78']
};
/* Früher berichtete Kettenzahlen (docs/daten/zaehlung-mechanismus/kennzahlen.txt) und Gruppenzahlen (passregel-vorsprung.md §9) */
const ERWARTET = {stellungen: 563, V: 18, typA: {ketten: 98, stellungen: 31, inV: 71}, typB: {ketten: 21, stellungen: 13, inV: 10},
                  gruppenA: 76, gruppenB: 8, D: 1135};
/* Zusatzeinheiten (§3): Stellung, Zeitpunkt, Steine */
const ZUSATZ = [
  {id: '41|312 Anfang (A18)', schluessel: 'alte PWA|m1.jsonl.gz|41|312', wo: 'anfang', steine: ['A18'], farbe: 1},
  {id: '212|337 Ende (S4, T4, S3, T2)', schluessel: 'Fuego 50 Spiele|D.jsonl.gz|212|337', wo: 'ende', steine: ['S4', 'T4', 'S3', 'T2'], farbe: 1}
];
const PROGRAMME = ['gnugo', 'fuego', 'katago'];
const NAME = {gnugo: 'GNU Go', fuego: 'Fuego', katago: 'KataGo', app: 'App'};

/* ── Hilfen ─────────────────────────────────────────────────────────── */
const sicht = ki => (ki === 1 ? 1 : -1);
const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const verteilung = a => (a.length ? {n: a.length, min: Math.min(...a), median: median(a), max: Math.max(...a), nullen: a.filter(x => x === 0).length,
                                      positiv: a.filter(x => x > 0).length, negativ: a.filter(x => x < 0).length, summe: a.reduce((s, x) => s + x, 0)}
                                   : {n: 0, min: null, median: null, max: null, nullen: 0, positiv: 0, negativ: 0, summe: 0});
const farbName = f => (f === 1 ? 'S' : 'W');
const gleichMenge = (a, b) => a.size === b.size && [...a].every(x => b.has(x));

/* Ketten (zusammenhängende Steine gleicher Farbe), in Indexreihenfolge; ecke = erster Stein */
function ketten(board, NB) {
  const von = new Int32Array(N).fill(-1), liste = [];
  for (let i = 0; i < N; i++) {
    if (!board[i] || von[i] >= 0) continue;
    const g = [i]; von[i] = liste.length;
    for (let k = 0; k < g.length; k++) for (const n of NB[g[k]]) if (board[n] === board[i] && von[n] < 0) { von[n] = liste.length; g.push(n); }
    liste.push(g);
  }
  return {von, liste};
}
/* Status einer Kette gegen eine Tot-Menge: tot (alle), lebend (keiner), gemischt (sonst) */
function artVon(g, tot) {
  const n = g.filter(p => tot.has(p)).length;
  return n === g.length ? 'tot' : n === 0 ? 'lebend' : 'gemischt';
}
/* Engine-Urteil nach §4: tot, wenn alle Steine in der Tot-Liste stehen, sonst lebend (Seki: lebend) */
const urteilVon = (g, tot) => (artVon(g, tot) === 'tot' ? 'tot' : 'lebend');

/* Typ A: GNU Go ganz tot, App lebend; Typ B: umgekehrt; gemischt: Kette teils/teils verschieden (wie mechanismus.js) */
function typen(board, NB, appTot, gnuTot) {
  const {liste} = ketten(board, NB), A = [], B = [], gemischt = [];
  for (const g of liste) {
    const gt = g.filter(p => gnuTot.has(p)).length, at = g.filter(p => appTot.has(p)).length, e = {farbe: board[g[0]], steine: g.length, ecke: g[0]};
    if (gt === g.length && at === 0) A.push(e);
    else if (gt === 0 && at === g.length) B.push(e);
    else if (gt !== at && (gt === g.length || at === g.length || (gt > 0 && at > 0))) gemischt.push({...e, gnuTot: gt, appTot: at});
  }
  return {A, B, gemischt};
}

/* Kategorie je Kette (§4): K3, wenn mindestens zwei belegte Programmurteile voneinander abweichen (Fehlendes bleibt außer
   Betracht); sonst K1 (App gleich allen belegten Urteilen) oder K2 (App weicht ab, alle belegten Urteile gleich). */
function kategorie(app, urteile) {
  const belegt = PROGRAMME.filter(p => urteile[p] === 'tot' || urteile[p] === 'lebend'), werte = new Set(belegt.map(p => urteile[p]));
  if (werte.size >= 2) return {kat: 'K3', programme: belegt.length};
  if (app === 'gemischt') return {kat: 'App gemischt', programme: belegt.length};
  if (!belegt.length) return {kat: 'kein Urteil', programme: 0};
  return {kat: app === [...werte][0] ? 'K1' : 'K2', programme: belegt.length};
}

/* Passt ein Programmurteil zur Stellung? Gleiche Partie (schluessel), gleicher Zeitpunkt (wo) und Stein für Stein
   gleiche Brettbelegung; der Status der Kette muss aus der gespeicherten Tot-Liste ablesbar sein (Menge vorhanden). */
function passt(quelle, schluessel, wo, brettText) {
  if (!quelle || !quelle.tot) return {ok: false, grund: 'kein Urteil gespeichert'};
  if (quelle.schluessel !== schluessel) return {ok: false, grund: 'andere Partie'};
  if (quelle.wo !== wo) return {ok: false, grund: 'anderer Zeitpunkt'};
  if (typeof quelle.brett !== 'string' || quelle.brett.length !== N || quelle.brett !== brettText) return {ok: false, grund: 'Brettbelegung verschieden'};
  return {ok: true};
}

/* ── Rohdaten laden ─────────────────────────────────────────────────── */
function leseJsonVerz(verz, muster) {
  if (!fs.existsSync(verz)) return [];
  return fs.readdirSync(verz).filter(f => muster.test(f)).sort().map(f => ({datei: f, d: JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8'))}));
}
/* Fuego: roh/stellung-<nr>.json, Ausgangsurteil Z0 des ersten Seeds (seeds[0].tot0) */
function ladeFuego(verz) {
  const m = new Map();
  for (const {d} of leseJsonVerz(path.join(verz, 'roh'), /^stellung-\d+\.json$/)) {
    const s = d.seeds && d.seeds[0];
    m.set(d.schluessel + '||' + d.wo, {schluessel: d.schluessel, wo: d.wo, brett: d.brett, nr: d.nr, tot: s && Array.isArray(s.tot0) ? new Set(s.tot0) : null, seed: s && s.seed});
  }
  return m;
}
/* KataGo: roh/stufe-a-<nr>-<durchlauf>.json; beide Durchläufe müssen dasselbe Urteil haben, sonst ist es nicht belegt */
function ladeKata(verz) {
  const je = new Map();
  for (const {d} of leseJsonVerz(path.join(verz, 'roh'), /^stufe-a-\d+-\d+\.json$/)) {
    const k = d.schluessel + '||' + d.wo;
    if (!je.has(k)) je.set(k, []);
    je.get(k).push(d);
  }
  const m = new Map();
  for (const [k, laeufe] of je) {
    const a = laeufe[0];
    const gleich = laeufe.every(x => JSON.stringify(x.tot) === JSON.stringify(a.tot) && JSON.stringify(x.seki) === JSON.stringify(a.seki) && x.brett === a.brett);
    m.set(k, {schluessel: a.schluessel, wo: a.wo, brett: a.brett, nr: a.nr, laeufe: laeufe.length,
              tot: gleich && laeufe.length >= 1 && Array.isArray(a.tot) ? new Set(a.tot) : null, ungleich: !gleich});
  }
  return m;
}
function ladeZeilenVerz(daten) { return G.ladeZeilen(daten); }

/* ── Eingaben prüfen (§6 Nr. 1) ─────────────────────────────────────── */
function pruefeEingaben(opt) {
  const liste = [];
  for (const [k, [name, soll]] of Object.entries(EINGABEN)) {
    const p = opt[k];
    if (!p || !fs.existsSync(p)) { liste.push({name, soll, ist: null, ok: false}); continue; }
    const ist = sha256(fs.readFileSync(p));
    liste.push({name, soll, ist, ok: ist === soll});
  }
  return liste;
}

/* ── Zerlegung in Gruppen wie passregel-vorsprung.js (zerlege), Vorschau gegen Tot-Liste ───────────── */
function gruppenNachVorschau(E, board, caps, totT, s) {
  const v = E.zaehlVorschau(board, KOMI, {modus: 'flaeche', gefangen: caps});
  const mitKI = s * v.mitSchaetzung.stand, nurKI = s * v.nurBewiesen.stand, variante = mitKI <= nurKI ? 'mit' : 'nur';
  const totV = new Set();
  for (let i = 0; i < N; i++) if (v.bewiesenTot[i] || (variante === 'mit' && v.geschaetztTot[i])) totV.add(i);
  const status = p => (board[p] ? (totV.has(p) ? 1 : 0) - (totT.has(p) ? 1 : 0) : 0);
  const gesehen = new Uint8Array(N), gruppen = [];
  for (let p = 0; p < N; p++) {
    if (!status(p) || gesehen[p]) continue;
    const q = [p]; gesehen[p] = 1;
    for (let k = 0; k < q.length; k++) for (const nb of E.NEIGHBORS[q[k]]) if (!gesehen[nb] && board[nb] === board[p] && status(nb) === status(p)) { gesehen[nb] = 1; q.push(nb); }
    gruppen.push({farbe: board[p], steine: q.length, richtung: status(p) > 0 ? 'nur Vorschau tot' : 'nur Tot-Liste tot', punkte: q});
  }
  return {gruppen, variante, vorschauKI: Math.min(mitKI, nurKI), totV};
}

/* ── Auswertung ──────────────────────────────────────────────────────── */
function stand(E, board, caps, tot) { return L.zaehlbestandteile(board, caps, tot, KOMI, E.NEIGHBORS).flaeche.stand; }
const totMenge = (liste) => new Set(liste.map(L.vonGtp));
const appListe = (E, board) => { const t = E.toteSteineAmEnde(board), s = new Set(); for (let i = 0; i < N; i++) if (t[i]) s.add(i); return s; };
const gueltigesBrett = t => typeof t === 'string' && t.length === N && !/[^.XO]/.test(t);

function auswerten(E, zeilen, quellen, mech, opt = {}) {
  const ERW = opt.erwartet || ERWARTET, ZU = opt.zusatz || ZUSATZ;
  const NB = E.NEIGHBORS, fuego = quellen.fuego || new Map(), kata = quellen.katago || new Map();
  const out = {kopf: {commit: opt.commit, htmlSha256: opt.htmlSha256, komi: KOMI, wertung: 'flaeche', eingaben: opt.eingaben || []}};
  const pr = {nr1: {ok: true, gruende: []}, nr2: {ok: true, gruende: []}, nr3: {ok: true, gruende: []}, nr4: {}};
  const nr1 = t => { pr.nr1.ok = false; pr.nr1.gruende.push(t); };
  for (const e of (opt.eingaben || [])) if (!e.ok) nr1(`Eingabe ${e.name}: SHA-256 ${e.ist || 'fehlt'} ≠ ${e.soll}`);
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) nr1('Commit ist keine volle 40-stellige SHA');
  const jeKey = new Map();
  for (const r of zeilen) jeKey.set(r.schluessel, r);

  /* Bretter der Stufe-C-Daten */
  for (const r of zeilen) {
    for (const wo of ['anfang', 'ende']) {
      const d = r.diagnose && r.diagnose[wo];
      if (!d || !gueltigesBrett(d.brett)) { if (wo === 'anfang') nr1(`${r.schluessel}: Brett (anfang) fehlt oder unlesbar`); continue; }
      if (!Array.isArray(d.tote)) { if (wo === 'anfang') nr1(`${r.schluessel}: Tot-Liste von GNU Go (anfang) fehlt`); }
    }
  }
  /* Brettidentität der Programmdaten gegen Stufe-C (§6 Nr. 1) */
  const identitaet = [];
  for (const [name, m] of [['fuego', fuego], ['katago', kata]]) {
    for (const q of m.values()) {
      const r = jeKey.get(q.schluessel), d = r && r.diagnose && r.diagnose[q.wo];
      if (!d) { nr1(`${NAME[name]} ${q.schluessel} ${q.wo}: keine Stufe-C-Zeile mit diesem Zeitpunkt`); identitaet.push({programm: name, schluessel: q.schluessel, wo: q.wo, gleich: null}); continue; }
      const gleich = d.brett === q.brett;
      identitaet.push({programm: name, schluessel: q.schluessel, wo: q.wo, gleich});
      if (!gleich) nr1(`${NAME[name]} ${q.schluessel} ${q.wo}: Brett ungleich der Stufe-C-Belegung`);
    }
  }
  out.brettidentitaet = {geprueft: identitaet.length, ungleich: identitaet.filter(x => x.gleich === false).length};

  /* Ketten Typ A/B aller Stellungen (Reproduktion, §6 Nr. 2) */
  const alle = [];
  const proStellung = new Map();
  let nVstell = 0;
  for (const r of zeilen) {
    const da = r.diagnose && r.diagnose.anfang;
    if (!da || !gueltigesBrett(da.brett) || !Array.isArray(da.tote)) continue;
    const board = brettAus(da.brett), gnuTot = totMenge(da.tote), appTot = appListe(E, board);
    const t = typen(board, NB, appTot, gnuTot), V = G.istV(r);
    if (V) nVstell++;
    const rec = {r, board, gnuTot, appTot, t, V};
    proStellung.set(r.schluessel, rec);
    alle.push(rec);
  }
  const zaehle = (art, nurV) => alle.filter(x => !nurV || x.V).reduce((s, x) => s + x.t[art].length, 0);
  const stell = art => alle.filter(x => x.t[art].length).length;
  const rep = {stellungen: alle.length, V: nVstell,
               typA: {ketten: zaehle('A'), stellungen: stell('A'), inV: zaehle('A', true), gemischt: alle.reduce((s, x) => s + x.t.gemischt.length, 0)},
               typB: {ketten: zaehle('B'), stellungen: stell('B'), inV: zaehle('B', true)}, abweichend: [], erwartet: ERW, mechHtmlSha256: mech && mech.htmlSha256};
  const schl = a => a.map(e => `${e.farbe}:${e.steine}:${e.ecke}`).sort().join(',');
  const mechJe = new Map(((mech && mech.out) || []).map(x => [x.schluessel, x]));
  for (const x of alle) {
    const m = mechJe.get(x.r.schluessel);
    if (!m) { rep.abweichend.push({schluessel: x.r.schluessel, grund: 'Stellung fehlt in mech.json'}); continue; }
    const mA = schl(m.A.filter(a => !a.gemischt)), mB = schl(m.B), mG = m.A.filter(a => a.gemischt).length;
    const neuA = schl(x.t.A), neuB = schl(x.t.B);
    if (mA !== neuA || mB !== neuB || mG !== x.t.gemischt.length || !!m.V !== x.V)
      rep.abweichend.push({schluessel: x.r.schluessel, grund: 'Ketten oder V verschieden', mech: {A: mA, B: mB, gemischt: mG, V: !!m.V}, neu: {A: neuA, B: neuB, gemischt: x.t.gemischt.length, V: x.V}});
  }
  for (const [k, v] of mechJe) if (!proStellung.has(k)) rep.abweichend.push({schluessel: k, grund: 'Stellung fehlt in den Stufe-C-Zeilen'});
  const zahlen = [['Stellungen', rep.stellungen, ERW.stellungen], ['V-Stellungen', rep.V, ERW.V],
    ['Ketten Typ A', rep.typA.ketten, ERW.typA.ketten], ['Stellungen mit Typ A', rep.typA.stellungen, ERW.typA.stellungen], ['Ketten Typ A in V', rep.typA.inV, ERW.typA.inV],
    ['Ketten Typ B', rep.typB.ketten, ERW.typB.ketten], ['Stellungen mit Typ B', rep.typB.stellungen, ERW.typB.stellungen], ['Ketten Typ B in V', rep.typB.inV, ERW.typB.inV]];
  rep.zahlen = zahlen.map(([n, ist, soll]) => ({name: n, ist, soll, gleich: ist === soll}));
  for (const z of rep.zahlen) if (!z.gleich) { pr.nr2.ok = false; pr.nr2.gruende.push(`${z.name}: ${z.ist} statt ${z.soll}`); }
  for (const a of rep.abweichend) { pr.nr2.ok = false; pr.nr2.gruende.push(`${a.schluessel}: ${a.grund}`); }
  if (rep.typA.gemischt) { pr.nr2.ok = false; pr.nr2.gruende.push(`${rep.typA.gemischt} gemischte Ketten (in mech.json keine)`); }
  out.reproduktion = rep;

  /* Hauptauswahl: Ketten der V-Einheiten, je Kette Urteile, Kategorie, Δ */
  const ketteListe = [], einheiten = [];
  for (const x of alle.filter(y => y.V)) {
    const {r, board, gnuTot, appTot, t} = x, s = sicht(r.kiFarbe), caps = {1: Number(r.diagnose.anfang.gefangen && r.diagnose.anfang.gefangen[1]) || 0, 2: Number(r.diagnose.anfang.gefangen && r.diagnose.anfang.gefangen[2]) || 0};
    const qF = fuego.get(r.schluessel + '||anfang'), qK = kata.get(r.schluessel + '||anfang');
    const pF = passt(qF, r.schluessel, 'anfang', r.diagnose.anfang.brett), pK = passt(qK, r.schluessel, 'anfang', r.diagnose.anfang.brett);
    const standApp = stand(E, board, caps, appTot), standGnu = stand(E, board, caps, gnuTot);
    const refSchwarz = r.diagnose.anfang.flaecheFinalScore;
    const id = {gnuGleichReferenz: standGnu === refSchwarz, standGnu, refSchwarz};
    const vo = gruppenNachVorschau(E, board, caps, gnuTot, s);
    const D = vo.vorschauKI - s * refSchwarz;
    const eh = {schluessel: r.schluessel, gruppe: r.gruppe, kiFarbe: farbName(r.kiFarbe), standApp, standGnu, deltaGes: standApp - standGnu, vorzeichenwechsel: (standApp < 0) !== (standGnu < 0),
                referenz: id, vorschau: {variante: vo.variante, standKI: vo.vorschauKI, D, deltaGesKI: s * (standApp - standGnu), gleichD: s * (standApp - standGnu) === D},
                programme: {gnugo: true, fuego: pF.ok, katago: pK.ok}, gruppen: vo.gruppen, ketten: []};
    if (!id.gnuGleichReferenz) { pr.nr3.ok = false; pr.nr3.gruende.push(`${r.schluessel}: Stand mit Tot-Liste von GNU Go ${standGnu} ≠ Referenzstand ${refSchwarz}`); }
    const alleKetten = [...t.A.map(e => ({...e, typ: 'A'})), ...t.B.map(e => ({...e, typ: 'B'}))];
    const {von, liste} = ketten(board, NB);
    for (const e of alleKetten) {
      const g = liste[von[e.ecke]];
      const urteile = {gnugo: urteilVon(g, gnuTot), fuego: pF.ok && qF.tot ? urteilVon(g, qF.tot) : null, katago: pK.ok && qK.tot ? urteilVon(g, qK.tot) : null};
      const app = artVon(g, appTot), kat = kategorie(app, urteile);
      const vgl = new Set(appTot);
      for (const p of g) { if (e.typ === 'A') vgl.add(p); else vgl.delete(p); }
      const dK = standApp - stand(E, board, caps, vgl);
      const k = {einheit: r.schluessel, typ: e.typ, farbe: farbName(e.farbe), steine: e.steine, ecke: L.zuGtp(e.ecke), app, ...urteile, kat: kat.kat, programmeBelegt: kat.programme, deltaKette: dK};
      eh.ketten.push(k); ketteListe.push(k);
    }
    eh.summeKetten = eh.ketten.reduce((a, k) => a + k.deltaKette, 0);
    eh.wechselwirkung = eh.deltaGes - eh.summeKetten;
    einheiten.push(eh);
  }
  out.auswahl = {einheiten: einheiten.length, ketten: ketteListe.length, typA: ketteListe.filter(k => k.typ === 'A').length, typB: ketteListe.filter(k => k.typ === 'B').length,
                 steineA: ketteListe.filter(k => k.typ === 'A').reduce((a, k) => a + k.steine, 0), steineB: ketteListe.filter(k => k.typ === 'B').reduce((a, k) => a + k.steine, 0),
                 liste: einheiten.map(e => ({schluessel: e.schluessel, gruppe: e.gruppe, kiFarbe: e.kiFarbe, ketten: e.ketten.length}))};

  /* Zuordnung zu den Gruppen (76 und 8), je Richtung getrennt */
  const zu = {gruppenA: 0, gruppenB: 0, ketten: {A: {}, B: {}}, gruppenJe: {A: {}, B: {}}, nichtAbgeglichen: []};
  const zaehleIn = (m, k) => { m[k] = (m[k] || 0) + 1; };
  for (const eh of einheiten) {
    const x = proStellung.get(eh.schluessel), {von, liste} = ketten(x.board, NB);
    for (const g of eh.gruppen) {
      const typ = g.richtung === 'nur Tot-Liste tot' ? 'A' : 'B', ch = liste[von[g.punkte[0]]];
      typ === 'A' ? zu.gruppenA++ : zu.gruppenB++;
      const k = eh.ketten.find(c => c.typ === typ && x.board[L.vonGtp(c.ecke)] && von[L.vonGtp(c.ecke)] === von[g.punkte[0]]);
      let grund;
      if (k) grund = k.steine === g.steine ? 'deckungsgleich mit einer Kette Typ ' + typ : 'Gruppe kleiner als die Kette Typ ' + typ;
      else {
        const appArt = artVon(ch, x.appTot), gnuArt = artVon(ch, x.gnuTot);
        grund = appArt === 'gemischt' || gnuArt === 'gemischt' ? 'Teil einer Kette, die nur teilweise abweicht' : 'Kette gehört nicht zu Typ ' + typ + ' (Vorschau-Liste ≠ toteSteineAmEnde)';
      }
      zaehleIn(zu.gruppenJe[typ], grund);
    }
    for (const c of eh.ketten) {
      const e0 = L.vonGtp(c.ecke), n = eh.gruppen.filter(g => (g.richtung === 'nur Tot-Liste tot' ? 'A' : 'B') === c.typ && von[g.punkte[0]] === von[e0]).length;
      zaehleIn(zu.ketten[c.typ], n === 0 ? 'ohne Gruppe' : n === 1 ? 'genau eine Gruppe' : 'mehrere Gruppen');
    }
  }
  zu.erwartet = {A: ERW.gruppenA, B: ERW.gruppenB};
  zu.gleichGruppenzahl = zu.gruppenA === ERW.gruppenA && zu.gruppenB === ERW.gruppenB;
  zu.differenz = {A: zu.gruppenA - out.auswahl.typA, B: zu.gruppenB - out.auswahl.typB};
  const erklaert = {A: 0, B: 0};
  for (const t of ['A', 'B']) for (const [g, n] of Object.entries(zu.gruppenJe[t])) if (g.startsWith('deckungsgleich')) erklaert[t] += n;
  zu.erklaertDeckungsgleich = erklaert;
  out.zuordnung = zu;

  /* F2: Vergleich */
  const verg = {A: {}, B: {}, programmzahl: {}};
  for (const typ of ['A', 'B']) {
    const ks = ketteListe.filter(k => k.typ === typ);
    for (const kat of ['K1', 'K2', 'K3', 'App gemischt', 'kein Urteil']) { const m = ks.filter(k => k.kat === kat); verg[typ][kat] = {ketten: m.length, steine: m.reduce((a, k) => a + k.steine, 0)}; }
  }
  for (const k of ketteListe) { const n = PROGRAMME.filter(p => k[p] === 'tot' || k[p] === 'lebend').length; verg.programmzahl[n] = (verg.programmzahl[n] || 0) + 1; }
  verg.k3 = ketteListe.filter(k => k.kat === 'K3').map(k => ({einheit: k.einheit, ecke: k.ecke, gnugo: k.gnugo, fuego: k.fuego, katago: k.katago, app: k.app}));
  out.vergleich = verg;

  /* F3: Auswirkung */
  out.auswirkung = {
    einheiten: einheiten.map(e => ({schluessel: e.schluessel, kiFarbe: e.kiFarbe, standApp: e.standApp, standGnu: e.standGnu, deltaGes: e.deltaGes, summeKetten: e.summeKetten,
                                     wechselwirkung: e.wechselwirkung, vorzeichenwechsel: e.vorzeichenwechsel, referenz: e.referenz, vorschau: e.vorschau})),
    verteilungDeltaGes: verteilung(einheiten.map(e => e.deltaGes)), verteilungDeltaKette: verteilung(ketteListe.map(k => k.deltaKette)),
    verteilungDeltaKetteA: verteilung(ketteListe.filter(k => k.typ === 'A').map(k => k.deltaKette)), verteilungDeltaKetteB: verteilung(ketteListe.filter(k => k.typ === 'B').map(k => k.deltaKette)),
    verteilungWechselwirkung: verteilung(einheiten.map(e => e.wechselwirkung)),
    vorzeichenwechsel: einheiten.filter(e => e.vorzeichenwechsel).map(e => e.schluessel),
    summeD: einheiten.reduce((a, e) => a + e.vorschau.D, 0), erwartetD: ERW.D,
    abweichungD: einheiten.filter(e => !e.vorschau.gleichD).map(e => ({schluessel: e.schluessel, deltaGesKI: e.vorschau.deltaGesKI, D: e.vorschau.D})),
    groessteKetten: [...ketteListe].sort((a, b) => Math.abs(b.deltaKette) - Math.abs(a.deltaKette)).slice(0, 10).map(k => ({einheit: k.einheit, typ: k.typ, ecke: k.ecke, steine: k.steine, deltaKette: k.deltaKette}))
  };
  out.ketten = ketteListe;

  /* Zusatzeinheiten (getrennt von den Hauptsummen) */
  out.zusatz = [];
  for (const z of ZU) {
    const g = {ok: true, gruende: []}, bad = t => { g.ok = false; g.gruende.push(t); };
    const r = jeKey.get(z.schluessel), d = r && r.diagnose && r.diagnose[z.wo];
    const eintrag = {id: z.id, schluessel: z.schluessel, wo: z.wo, steine: z.steine};
    if (!d || !gueltigesBrett(d.brett)) { bad('Stufe-C-Brett fehlt'); pr.nr4[z.id] = g; out.zusatz.push({...eintrag, gueltig: false}); continue; }
    const board = brettAus(d.brett), caps = {1: Number(d.gefangen && d.gefangen[1]) || 0, 2: Number(d.gefangen && d.gefangen[2]) || 0};
    const idx = z.steine.map(L.vonGtp), fehlend = z.steine.filter((s, i) => board[idx[i]] !== z.farbe);
    if (fehlend.length) bad(`Stein steht nicht (in der erwarteten Farbe) auf dem Brett: ${fehlend.join(', ')}`);
    if (!Array.isArray(d.tote)) bad('Tot-Liste von GNU Go nicht lesbar');
    if (!g.ok) { pr.nr4[z.id] = g; out.zusatz.push({...eintrag, gueltig: false, gruende: g.gruende}); continue; }
    const {von, liste} = ketten(board, NB), kette = liste[von[idx[0]]];
    const gleichKette = idx.every(i => von[i] === von[idx[0]]) && kette.length === idx.length;
    const lesbar = (name, q) => {
      const p = passt(q, z.schluessel, z.wo, d.brett);
      if (!p.ok) return {liste: null, grund: p.grund};
      return {liste: q.tot, grund: null};
    };
    const listen = {gnugo: {liste: totMenge(d.tote), grund: null}, fuego: lesbar('fuego', fuego.get(z.schluessel + '||' + z.wo)), katago: lesbar('katago', kata.get(z.schluessel + '||' + z.wo))};
    for (const p of ['fuego', 'katago']) if (!listen[p].liste && listen[p].grund === 'kein Urteil gespeichert') bad(`Tot-Liste von ${NAME[p]} nicht lesbar`);
    const app = appListe(E, board), standApp = stand(E, board, caps, app);
    const je = {};
    for (const p of PROGRAMME) {
      const l = listen[p].liste;
      je[p] = l ? {urteil: urteilVon(kette, l), stand: stand(E, board, caps, l), delta: standApp - stand(E, board, caps, l)} : {urteil: null, grund: listen[p].grund};
    }
    pr.nr4[z.id] = g;
    const abgleichFehlt = rep.abweichend.some(a => a.schluessel === z.schluessel);
    const inAuswahl = z.wo !== 'anfang' ? 'nein: Endstellung, die Auswahl enthält nur Anfangsstellungen'
      : abgleichFehlt ? 'nicht bestimmbar – Kettenreproduktion fehlgeschlagen'
      : !proStellung.get(z.schluessel).V ? 'nein: Stellung ist keine V-Einheit'
      : ketteListe.some(k => k.einheit === z.schluessel && von[L.vonGtp(k.ecke)] === von[idx[0]]) ? 'ja: gehört zur Hauptauswahl (Ergebniszeile dort)' : 'nein: Kette ist weder Typ A noch Typ B';
    out.zusatz.push({...eintrag, gueltig: g.ok, gruende: g.gruende, kette: {steine: kette.length, ecke: L.zuGtp(kette[0]), gleichGegebeneSteine: gleichKette},
                     inAuswahl, app: {urteil: urteilVon(kette, app), art: artVon(kette, app), stand: standApp}, programme: je,
                     kat: kategorie(artVon(kette, app), {gnugo: je.gnugo.urteil, fuego: je.fuego.urteil, katago: je.katago.urteil}).kat});
  }

  /* Gültigkeit je Teil (§6) */
  const teil = (ok, gruende) => ({gueltig: ok, gruende: ok ? [] : gruende});
  const lauf1 = pr.nr1.ok ? null : pr.nr1.gruende;
  const nr2 = pr.nr2.ok ? null : pr.nr2.gruende, nr3 = pr.nr3.ok ? null : pr.nr3.gruende;
  const teilKette = (extra) => teil(!lauf1 && !nr2 && !(extra && nr3), [...(lauf1 ? ['Nr. 1: ' + lauf1.join('; ')] : []), ...(nr2 ? ['Nr. 2: ' + nr2.join('; ')] : []), ...(extra && nr3 ? ['Nr. 3: ' + nr3.join('; ')] : [])]);
  out.pruefungen = pr;
  out.teile = {F1: teilKette(false), F2: teilKette(false), F3: teilKette(true), zusatz: {}};
  for (const z of ZU) {
    const g = pr.nr4[z.id] || {ok: false, gruende: ['nicht geprüft']};
    out.teile.zusatz[z.id] = teil(!lauf1 && g.ok, [...(lauf1 ? ['Nr. 1: ' + lauf1.join('; ')] : []), ...(g.ok ? [] : ['Nr. 4: ' + g.gruende.join('; ')])]);
  }
  const ungueltig = [];
  for (const k of ['F1', 'F2', 'F3']) if (!out.teile[k].gueltig) ungueltig.push(k);
  for (const [k, v] of Object.entries(out.teile.zusatz)) if (!v.gueltig) ungueltig.push('Zusatzeinheit ' + k);
  out.gueltig = ungueltig.length === 0;
  out.ungueltigeTeile = ungueltig;
  return out;
}

/* ── Bericht ──────────────────────────────────────────────────────────── */
const zeile = a => '| ' + a.join(' | ') + ' |';
const tab = (kopf, zeilen) => [zeile(kopf), zeile(kopf.map(() => '---')), ...zeilen.map(zeile)].join('\n');
const vtext = v => `n=${v.n}, Minimum ${v.min}, Median ${v.median}, Maximum ${v.max}, Null: ${v.nullen}, positiv: ${v.positiv}, negativ: ${v.negativ}, Summe ${v.summe}`;
const esc = s => String(s).replace(/\|/g, '\\|');

function bericht(o) {
  const t = [];
  t.push('# Zählvorschau und Todeserkennung: Einstufung toter Steine und ihre Auswirkung');
  t.push('');
  t.push(`Vorabfestlegung: \`docs/zaehlvorschau-todeserkennung-vorabfestlegung.md\`. Wertung: Fläche, Komi ${o.kopf.komi}.`);
  t.push(`Verwendete \`index.html\`: Commit \`${o.kopf.commit}\`, SHA-256 \`${o.kopf.htmlSha256}\` (der ganze Lauf benutzt diesen Stand).`);
  t.push('');
  t.push('**Vorzeichen:** Δ = Schwarzvorsprung mit der Tot-Liste der App − Schwarzvorsprung mit der Vergleichs-Tot-Liste. Positiv: Mit der Liste der App steht Schwarz besser. Null Punkte werden ausgewiesen.');
  t.push('');
  t.push('## Gültigkeit je Teil');
  t.push('');
  t.push(tab(['Teil', 'Zustand', 'Grund'], [['F1 Auswahl', o.teile.F1], ['F2 Vergleich', o.teile.F2], ['F3 Auswirkung', o.teile.F3],
    ...Object.entries(o.teile.zusatz).map(([k, v]) => ['Zusatzeinheit ' + k, v])].map(([n, v]) => [n, v.gueltig ? 'gültig' : 'KEIN URTEIL', v.gueltig ? '' : esc(v.gruende.join(' | '))])));
  t.push('');
  t.push(o.gueltig ? 'Alle Teile gültig.' : `**KEIN URTEIL für:** ${o.ungueltigeTeile.join(', ')}. Der Lauf endet mit Exit 1.`);
  t.push('');
  t.push('### Eingaben');
  t.push('');
  t.push(tab(['Eingabe', 'SHA-256 (ist)', 'gleich dem festgelegten'], (o.kopf.eingaben || []).map(e => [e.name, '`' + (e.ist || 'fehlt') + '`', e.ok ? 'ja' : 'NEIN'])));
  t.push('');
  t.push(`Brettidentität der Programmdaten gegen die Stufe-C-Bretter: ${o.brettidentitaet.geprueft} geprüft, ${o.brettidentitaet.ungleich} ungleich.`);
  t.push('');
  t.push('## Reproduktion der früheren Kettenzahlen (§6 Nr. 2)');
  t.push('');
  t.push(`Frühere Untersuchung: \`index.html\` mit SHA-256 \`${o.reproduktion.mechHtmlSha256}\`; hier \`${o.kopf.htmlSha256}\`. Gleiche Summen allein belegen keine identischen Ketten; deshalb steht unten auch der Vergleich je Stellung (Zahl, Farbe, Größe und Eckpunkt jeder Kette).`);
  t.push('');
  t.push(tab(['Kennzahl', 'hier', 'früher', 'gleich'], o.reproduktion.zahlen.map(z => [z.name, z.ist, z.soll, z.gleich ? 'ja' : 'NEIN'])));
  t.push('');
  t.push(o.reproduktion.abweichend.length ? `Abweichende Stellungen (${o.reproduktion.abweichend.length}):\n\n` + o.reproduktion.abweichend.map(a => `- ${a.schluessel}: ${a.grund}${a.mech ? ' (früher ' + JSON.stringify(a.mech) + ', jetzt ' + JSON.stringify(a.neu) + ')' : ''}`).join('\n')
    : `Alle ${o.reproduktion.stellungen} Stellungen haben dieselben Ketten Typ A und Typ B wie in \`mech.json\`.`);
  t.push('');
  t.push('## F1 Auswahl');
  t.push('');
  t.push(`${o.auswahl.einheiten} V-Einheiten (Fläche), ${o.auswahl.ketten} Ketten: Typ A ${o.auswahl.typA} (${o.auswahl.steineA} Steine), Typ B ${o.auswahl.typB} (${o.auswahl.steineB} Steine).`);
  t.push('');
  const zu = o.zuordnung;
  t.push('### Zuordnung zu den früher berichteten Gruppen (getrennt für beide Mengen)');
  t.push('');
  t.push(tab(['Menge', 'Gruppen (hier)', 'Gruppen (früher)', 'Ketten', 'Differenz Gruppen − Ketten', 'deckungsgleich'],
    [['GNU tot, Vorschau behält (Typ A)', zu.gruppenA, zu.erwartet.A, o.auswahl.typA, zu.differenz.A, zu.erklaertDeckungsgleich.A],
     ['umgekehrt (Typ B)', zu.gruppenB, zu.erwartet.B, o.auswahl.typB, zu.differenz.B, zu.erklaertDeckungsgleich.B]]));
  t.push('');
  for (const typ of ['A', 'B']) {
    t.push(`Gruppen Typ ${typ} nach Zuordnung: ${JSON.stringify(zu.gruppenJe[typ])}. Ketten Typ ${typ} nach Zahl der Gruppen: ${JSON.stringify(zu.ketten[typ])}.`);
    t.push('');
  }
  t.push(zu.gleichGruppenzahl ? 'Die Gruppenzahlen 76 und 8 werden reproduziert. Was in der Tabelle nicht als „deckungsgleich“ erklärt ist, bleibt als „nicht abgeglichen“ stehen.' : '**Die Gruppenzahlen 76 und 8 werden nicht reproduziert.** Die Differenz wird oben nach Zuordnung aufgeschlüsselt; was sich nicht erklären lässt, bleibt „nicht abgeglichen“.');
  t.push('');
  t.push('## F2 Vergleich: Status der App gegen die Engine-Urteile');
  t.push('');
  t.push(tab(['Typ', 'K1', 'K2', 'K3', 'App gemischt', 'kein Urteil'], ['A', 'B'].map(ty => [ty, ...['K1', 'K2', 'K3', 'App gemischt', 'kein Urteil'].map(k => `${o.vergleich[ty][k].ketten} Ketten / ${o.vergleich[ty][k].steine} Steine`)])));
  t.push('');
  t.push(`Ketten nach Zahl der belegten Programmurteile: ${JSON.stringify(o.vergleich.programmzahl)}. Eine Kette mit nur einem Urteil (GNU Go) kann nicht K3 sein; K2 heißt dort „gegen ein Programm“.`);
  t.push('');
  if (o.vergleich.k3.length) t.push('K3 (Programme uneinig, Regelurteil offen):\n\n' + o.vergleich.k3.map(k => `- ${k.einheit} ${k.ecke}: GNU Go ${k.gnugo}, Fuego ${k.fuego}, KataGo ${k.katago}, App ${k.app}`).join('\n'));
  else t.push('Keine Kette ist K3.');
  t.push('');
  t.push('## F3 Auswirkung auf den Punktestand');
  t.push('');
  const a = o.auswirkung;
  t.push(tab(['Einheit', 'KI', 'Stand App', 'Stand GNU Go', 'Δ_ges', 'Σ Δ_Kette', 'Wechselwirkung', 'Vorzeichenwechsel', 'Stand GNU = Referenz', 'Δ_ges (KI-Sicht) = D'],
    a.einheiten.map(e => [esc(e.schluessel), e.kiFarbe, e.standApp, e.standGnu, e.deltaGes, e.summeKetten, e.wechselwirkung, e.vorzeichenwechsel ? 'ja' : 'nein', e.referenz.gnuGleichReferenz ? 'ja' : 'NEIN', e.vorschau.gleichD ? 'ja' : `nein (${e.vorschau.deltaGesKI} gegen ${e.vorschau.D})`])));
  t.push('');
  t.push(`- Δ_ges über die Einheiten: ${vtext(a.verteilungDeltaGes)}.`);
  t.push(`- Δ_Kette über alle Ketten: ${vtext(a.verteilungDeltaKette)}.`);
  t.push(`  - Typ A (Kette in der Vergleichsliste zusätzlich entfernt): ${vtext(a.verteilungDeltaKetteA)}.`);
  t.push(`  - Typ B (Kette in der Vergleichsliste wieder auf dem Brett): ${vtext(a.verteilungDeltaKetteB)}.`);
  t.push(`- Wechselwirkung (Δ_ges − Σ Δ_Kette), nicht verteilt: ${vtext(a.verteilungWechselwirkung)}.`);
  t.push(`- Vorzeichenwechsel des Stands (Schwarzvorsprung < 0 gegen ≥ 0): ${a.vorzeichenwechsel.length} Einheit(en)${a.vorzeichenwechsel.length ? ': ' + a.vorzeichenwechsel.join(', ') : ''}.`);
  t.push(`- Kontrolle gegen D aus passregel-vorsprung §9: Summe D hier ${a.summeD}, früher ${a.erwartetD}; Einheiten mit Δ_ges (KI-Sicht) ≠ D: ${a.abweichungD.length}${a.abweichungD.length ? ' (' + a.abweichungD.map(x => `${x.schluessel}: ${x.deltaGesKI} gegen ${x.D}`).join('; ') + ')' : ''}. Abweichungen werden gemeldet, sie machen den Lauf nicht ungültig.`);
  t.push('- Größte Ketten nach |Δ_Kette|:');
  t.push('');
  t.push(tab(['Einheit', 'Typ', 'Eckpunkt', 'Steine', 'Δ_Kette'], a.groessteKetten.map(k => [esc(k.einheit), k.typ, k.ecke, k.steine, k.deltaKette])));
  t.push('');
  t.push('## Zusatzeinheiten (nicht in den Hauptsummen)');
  t.push('');
  for (const z of o.zusatz) {
    t.push(`### ${z.id}`);
    t.push('');
    if (!z.gueltig) { t.push(`KEIN URTEIL: ${(z.gruende || []).join(' | ')}`); t.push(''); continue; }
    t.push(`Stellung \`${z.schluessel}\`, ${z.wo}. In der Auswahl: ${z.inAuswahl}. Kette: ${z.kette.steine} Stein(e), Eckpunkt ${z.kette.ecke}${z.kette.gleichGegebeneSteine ? '' : ' (weicht von den genannten Steinen ab)'}. Kategorie: ${z.kat}.`);
    t.push('');
    t.push(tab(['Tot-Liste', 'Urteil der Kette', 'Schwarzvorsprung', 'Δ (App gegen Programm)'], [['App', z.app.urteil + (z.app.art === 'gemischt' ? ' (gemischt)' : ''), z.app.stand, '–'],
      ...PROGRAMME.map(p => [NAME[p], z.programme[p].urteil === null ? 'kein Urteil dieses Programms (' + z.programme[p].grund + ')' : z.programme[p].urteil, z.programme[p].stand === undefined ? '–' : z.programme[p].stand, z.programme[p].delta === undefined ? '–' : z.programme[p].delta])]));
    t.push('');
  }
  t.push('## Lesart');
  t.push('');
  t.push('Δ beschreibt, wie sich die **Anzeige** der Zählvorschau ändern würde, wenn nur die Tot-Liste gewechselt wird, nicht, welche Einstufung richtig ist. Wo die Programme uneinig sind (K3), bleibt das Regelurteil offen. Archivstellungen (Auslösestellungen aus Fortsetzungen von Fuego, alter PWA und GNU Go), Suchstärken der Messungen. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go.');
  t.push('');
  return t.join('\n');
}

/* ── Aufruf ───────────────────────────────────────────────────────────── */
function main() {
  const opt = G.optionen(process.argv.slice(2), ['html', 'commit', 'zip', 'daten', 'fuego-tar', 'fuego', 'katago-tar', 'katago', 'punkte', 'mech', 'aus']);
  fs.mkdirSync(opt.aus, {recursive: true});
  const eingaben = pruefeEingaben({zip: opt.zip, punkte: opt.punkte, 'fuego-tar': opt['fuego-tar'], 'katago-tar': opt['katago-tar'], mech: opt.mech});
  const html = fs.readFileSync(opt.html), htmlSha256 = sha256(html);
  const E = G.ladeKI({htmlPfad: opt.html, mitNetz: false});
  const mech = JSON.parse(fs.readFileSync(opt.mech, 'utf8'));
  const o = auswerten(E, ladeZeilenVerz(opt.daten), {fuego: ladeFuego(opt.fuego), katago: ladeKata(opt.katago)}, mech, {commit: opt.commit, htmlSha256, eingaben});
  fs.writeFileSync(path.join(opt.aus, 'ergebnis.json'), JSON.stringify(o, null, 1));
  const md = bericht(o);
  fs.writeFileSync(path.join(opt.aus, 'bericht.md'), md);
  console.log(md);
  if (!o.gueltig) { console.error('KEIN URTEIL: ' + o.ungueltigeTeile.join(', ')); process.exit(1); }
}
if (require.main === module) main();
module.exports = {verteilung, ketten, artVon, urteilVon, typen, kategorie, passt, gruppenNachVorschau, pruefeEingaben, auswerten, bericht, ladeFuego, ladeKata, stand, EINGABEN, ERWARTET, ZUSATZ, KOMI};
