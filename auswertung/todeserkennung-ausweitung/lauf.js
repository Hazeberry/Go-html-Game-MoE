// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Ausweitung der Untersuchung der Todeserkennung auf die Stellungen außerhalb von V (docs/todeserkennung-ausweitung-vorabfestlegung.md):
   38 Ketten (27 Typ A, 11 Typ B) in den Anfangsstellungen der Stufe-C-Stellungen, die Typ A oder Typ B haben und kein V sind.
   Ausgangsurteile von Fuego und KataGo in der festgelegten Ausgangsstellung (Brett und KI-Farbe am Zug nach dem Gegnerpass), Einstufung
   (K1, K2a, K2b, K3), „Δ_Kette gegenüber GNU Go“ neu gerechnet (ganze Punkte), Schutzgrund × Kategorie, Zusammenstellung neben den 81 Ketten
   der Untersuchung (jeweils eigener Nenner).

   Die Auswertung nutzt auswertung/todeserkennung-untersuchung/lauf.js (gleiche Kategorien, gleiche Gültigkeitsregeln); neu sind die Auswahl, das
   Zugrecht (fehlt es für ein Programm, fehlt dessen Urteil für die Stellung) und die neu gerechnete Wirkung als eigener Teil.
   Läuft nur in GitHub Actions, nach Go (CLAUDE.md). Kein Spiel, keine Änderung an `index.html`.

   Aufruf:
     node auswertung/todeserkennung-ausweitung/lauf.js einheiten --mech mech.json --daten <entpackte Stufe-C-Daten> --aus <Verzeichnis>
     node auswertung/todeserkennung-ausweitung/lauf.js stellung --programm fuego|katago --nr N --einheiten einheiten.json --pfad <Programm> [--modell <Netz>] --aus <Verzeichnis>
     node auswertung/todeserkennung-ausweitung/lauf.js bericht --roh <Verz> --aus <Verz> --commit <40 Hex> --html index.html --daten <Stufe-C> --zip bericht.zip
         --mech mech.json --untersuchung <ergebnis.json der Untersuchung>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler. */
'use strict';
const G = require('../zaehlung-mechanismus/gemeinsam.js');
const T = require('../todeserkennung-untersuchung/lauf.js');
const V = require('../zaehlvorschau-todeserkennung/lauf.js');
const {fs, path, L, N, brettAus, sha256} = G;

const SEED0_FUEGO = 29500000;
const seedKata = nr => `todeserkennung-katago-ausweitung-${nr}`;
const EINGABEN = {
  zip: ['Stufe-C-Rohdaten (bericht.zip)', '0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08'],
  mech: ['Ketten und Schutzgründe der Mechanismus-Untersuchung (mech.json)', '3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78'],
  untersuchung: ['Ergebnis der Untersuchung der Todeserkennung (ergebnis.json, 81 Ketten)', '6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012']
};
/* Ketten außerhalb von V (docs/todeserkennung-ausweitung-vorabfestlegung.md §1): 98 − 71 und 21 − 10 */
const ERWARTET = {ketten: 38, typA: 27, typB: 11};
const DOC = 'docs/todeserkennung-ausweitung-vorabfestlegung.md';
/* Ausfallschwelle (§6 Nr. 2): mehr als ein Viertel der unterschiedlichen Stellungen; 13 bis 15: ab 4, 16 und 17: ab 5 (vier von 16 sind zulässig) */
const schwelle = n => Math.floor(n / 4) + 1;

/* ── Einheiten: Stellungen mit Typ A oder Typ B, die kein V sind (nur mech.json und Stufe-C, keine Engine) ─────────── */
function einheiten(mech, zeilen) {
  const je = new Map(zeilen.map(r => [r.schluessel, r])), liste = [];
  for (const m of (mech.out || [])) {
    const r = je.get(m.schluessel);
    if (!r || !(m.A.length || m.B.length) || G.istV(r)) continue;
    const da = r.diagnose && r.diagnose.anfang;
    liste.push({nr: liste.length, schluessel: m.schluessel, gruppe: r.gruppe, kiFarbe: r.kiFarbe, brett: da ? da.brett : null,
                gnugoTote: da && Array.isArray(da.tote) ? da.tote : null, gefangen: da ? da.gefangen : null});
  }
  return liste;
}

/* ── Auswahl: Ketten, Status der App, Urteil von GNU Go, „Δ_Kette gegenüber GNU Go“ neu gerechnet ──────────────────── */
function auswahl(E, ein, zeilen, mech, ERW = ERWARTET) {
  const NB = E.NEIGHBORS, je = new Map(zeilen.map(r => [r.schluessel, r])), mechJe = new Map((mech.out || []).map(x => [x.schluessel, x]));
  const ketten = [], nr1Extra = [], wirkung = {ok: true, gruende: []}, zahlen = {A: 0, B: 0, gemischt: 0};
  const schl = a => a.map(e => `${e.farbe}:${e.steine}:${e.ecke}`).sort().join(',');
  for (const e of ein) {
    if (!e.brett || !e.gnugoTote) continue;
    const r = je.get(e.schluessel), board = brettAus(e.brett), gnuTot = new Set(e.gnugoTote.map(L.vonGtp)), t = E.toteSteineAmEnde(board), appTot = new Set();
    for (let i = 0; i < N; i++) if (t[i]) appTot.add(i);
    const caps = {1: Number(e.gefangen && e.gefangen[1]) || 0, 2: Number(e.gefangen && e.gefangen[2]) || 0};
    const typen = V.typen(board, NB, appTot, gnuTot), m = mechJe.get(e.schluessel);
    /* Reproduktion gegen mech.json (Eckpunkt, Größe, Farbe je Kette; gemischte Ketten gibt es dort nicht) */
    if (!m || schl(typen.A) !== schl(m.A.filter(a => !a.gemischt)) || schl(typen.B) !== schl(m.B) || typen.gemischt.length !== m.A.filter(a => a.gemischt).length || !!m.V !== G.istV(r))
      nr1Extra.push(`${e.schluessel}: Ketten oder V weichen von mech.json ab`);
    zahlen.gemischt += typen.gemischt.length;
    const standApp = V.stand(E, board, caps, appTot), {von, liste} = V.ketten(board, NB);
    if (V.stand(E, board, caps, gnuTot) !== r.diagnose.anfang.flaecheFinalScore) {
      wirkung.ok = false; wirkung.gruende.push(`${e.schluessel}: Stand mit der Tot-Liste von GNU Go ${V.stand(E, board, caps, gnuTot)} ≠ Referenzstand ${r.diagnose.anfang.flaecheFinalScore}`);
    }
    for (const [typ, lst] of [['A', typen.A], ['B', typen.B]]) for (const c of lst) {
      const g = liste[von[c.ecke]], vgl = new Set(appTot);
      for (const p of g) { if (typ === 'A') vgl.add(p); else vgl.delete(p); }   /* Typ A: in der Vergleichsliste zusätzlich entfernt; Typ B: wieder auf dem Brett */
      zahlen[typ]++;
      ketten.push({einheit: e.schluessel, typ, farbe: c.farbe === 1 ? 'S' : 'W', steine: c.steine, ecke: L.zuGtp(c.ecke), app: V.artVon(g, appTot), gnugo: V.urteilVon(g, gnuTot),
                   deltaKette: standApp - V.stand(E, board, caps, vgl)});
    }
  }
  if (zahlen.A !== ERW.typA || zahlen.B !== ERW.typB) nr1Extra.push(`Typ A ${zahlen.A} und Typ B ${zahlen.B} außerhalb von V statt ${ERW.typA} und ${ERW.typB}`);
  if (zahlen.gemischt) nr1Extra.push(`${zahlen.gemischt} gemischte Ketten (in mech.json keine)`);
  const E1x = {gueltig: true, kopf: {}, auswahl: {liste: ein.map(e => ({schluessel: e.schluessel, gruppe: e.gruppe}))}, ketten};
  return {E1x, nr1Extra, wirkung, zahlen};
}

/* ── Zusammenstellung neben den 81 Ketten: jeweils eigener Nenner, keine gemeinsame Quote ─────────────────────────── */
function zaehlungJe(ketten) {
  const m = {A: {gesamt: 0, stellungen: new Set(), kat: {}}, B: {gesamt: 0, stellungen: new Set(), kat: {}}};
  for (const k of ketten) {
    const t = m[k.typ]; t.gesamt++; t.stellungen.add(k.einheit);
    t.kat[k.kat] = t.kat[k.kat] || {ketten: 0, stellungen: new Set()};
    t.kat[k.kat].ketten++; t.kat[k.kat].stellungen.add(k.einheit);
  }
  const aus = {};
  for (const typ of ['A', 'B']) aus[typ] = {ketten: m[typ].gesamt, stellungen: m[typ].stellungen.size, kat: Object.fromEntries(Object.entries(m[typ].kat).map(([k, v]) => [k, {ketten: v.ketten, stellungen: v.stellungen.size}]))};
  return aus;
}
function zusammenstellung(ausweitung, untersuchung) {
  return {ausweitung: zaehlungJe(ausweitung.ketten), untersuchung: zaehlungJe(untersuchung.ketten || [])};
}
function zusammenstellungMd(z) {
  const zl = (s, typ, kat) => { const d = z[s][typ]; const v = d.kat[kat]; return v ? `${v.ketten} von ${d.ketten} (${v.stellungen} von ${d.stellungen} Stellungen)` : `0 von ${d.ketten}`; };
  const t = ['## Zusammenstellung mit den 81 Ketten der Untersuchung (nur Darstellung)', '',
    'Auswahl und Herkunft unterscheiden sich (V gegen nicht V); jede Spalte hat ihren eigenen Nenner (Ketten, Stellungen). **Es gibt keine gemeinsame Quote über beide Auswahlen.**', ''];
  const kopf = ['Kategorie', `Untersuchung (V), Typ A`, `Untersuchung (V), Typ B`, `Ausweitung (nicht V), Typ A`, `Ausweitung (nicht V), Typ B`];
  const zeilen = T.KATEGORIEN.map(k => [k, zl('untersuchung', 'A', k), zl('untersuchung', 'B', k), zl('ausweitung', 'A', k), zl('ausweitung', 'B', k)]);
  t.push('| ' + kopf.join(' | ') + ' |', '| ' + kopf.map(() => '---').join(' | ') + ' |', ...zeilen.map(r => '| ' + r.join(' | ') + ' |'), '');
  return t.join('\n');
}

/* ── Auswertung ──────────────────────────────────────────────────────── */
function auswerten(E, zeilen, roh, mech, untersuchung, opt = {}) {
  const ERW = opt.erwartet || ERWARTET, ein = einheiten(mech, zeilen), a = auswahl(E, ein, zeilen, mech, ERW), n = ein.length;
  const out = T.auswerten(E, a.E1x, zeilen, roh, mech, {commit: opt.commit, htmlSha256: opt.htmlSha256, eingaben: opt.eingaben, schwelle: schwelle(n),
    erwartet: {einheiten: n, ketten: ERW.ketten, typA: ERW.typA, typB: ERW.typB}, ohneBegleitfrage: true, wirkungPruefung: a.wirkung, nr1Extra: a.nr1Extra,
    wirkungQuelle: 'neu gerechnet mit der index.html von main, Methode wie in Lauf 1 der Zählvorschau-Untersuchung', titel: 'Todeserkennung der App: Ausweitung der Auswahl auf die Stellungen außerhalb von V',
    doc: DOC, htmlText: 'Kettenreproduktion und Wirkung'});
  out.auswahl = {stellungen: n, schwelle: schwelle(n), typA: a.zahlen.A, typB: a.zahlen.B, ketten: out.ketten.length, einheiten: ein.map(e => ({nr: e.nr, schluessel: e.schluessel, kiFarbe: e.kiFarbe === 1 ? 'S' : 'W'}))};
  out.zusammenstellung = zusammenstellung(out, untersuchung || {});
  return out;
}
function bericht(o) {
  const md = T.bericht(o);
  const kopf = `## Auswahl\n\n${o.auswahl.stellungen} Stellungen außerhalb von V mit Typ A oder Typ B, ${o.auswahl.ketten} Ketten: Typ A ${o.auswahl.typA}, Typ B ${o.auswahl.typB}. Ausfallschwelle je Programm: ab ${o.auswahl.schwelle} Stellungen ohne belegtes Urteil (mehr als ein Viertel von ${o.auswahl.stellungen}). KI am Zug: Schwarz in ${o.auswahl.einheiten.filter(e => e.kiFarbe === 'S').length}, Weiß in ${o.auswahl.einheiten.filter(e => e.kiFarbe === 'W').length} Stellungen.\n\n`;
  return md.replace('## Urteile', kopf + '## Urteile').replace('## Lesart', zusammenstellungMd(o.zusammenstellung) + '\n## Lesart');
}

function pruefeEingaben(opt) {
  return Object.entries(EINGABEN).map(([k, [name, soll]]) => {
    const p = opt[k];
    if (!p || !fs.existsSync(p)) return {name, soll, ist: null, ok: false};
    const ist = sha256(fs.readFileSync(p));
    return {name, soll, ist, ok: ist === soll};
  });
}

async function main() {
  const a = process.argv.slice(2), befehl = a.shift(), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(programm|nr|einheiten|pfad|modell|konfig|aus|roh|commit|html|daten|zip|mech|untersuchung)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (befehl === 'einheiten') {
    if (!o.mech || !o.daten || !o.aus) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const mech = JSON.parse(fs.readFileSync(o.mech, 'utf8')), ein = einheiten(mech, G.ladeZeilen(o.daten));
    fs.writeFileSync(path.join(o.aus, 'einheiten.json'), JSON.stringify({n: ein.length, schwelle: schwelle(ein.length), einheiten: ein}) + '\n');
    console.log(`${ein.length} Stellungen außerhalb von V mit Typ A oder Typ B; Ausfallschwelle ab ${schwelle(ein.length)}`);
    return;
  }
  if (befehl === 'stellung') {
    if (!/^(fuego|katago)$/.test(o.programm || '') || !/^\d+$/.test(o.nr || '') || !o.einheiten || !o.pfad || !o.aus || (o.programm === 'katago' && !o.modell)) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const j = JSON.parse(fs.readFileSync(o.einheiten, 'utf8'));
    const r = await T.stellung({programm: o.programm, nr: +o.nr, einheiten: j.einheiten, pfad: o.pfad, modell: o.modell, konfig: o.konfig, zugrecht: true, seedFuego0: SEED0_FUEGO, seedKata});
    fs.writeFileSync(path.join(o.aus, `${o.programm}-${o.nr}.json`), JSON.stringify(r) + '\n');
    console.log(`${o.programm}-${o.nr}.json: ${r.fehler ? 'Fehler ' + r.fehler : r.zugrechtFehlt ? 'Zugrecht fehlt: ' + r.zugrechtGrund : r.ungleich ? 'Doppelläufe ungleich' : `ok, ${r.tot.length} tote Steine`}`);
    return;
  }
  if (befehl === 'bericht') {
    if (!o.roh || !o.aus || !o.html || !o.daten || !o.zip || !o.mech || !o.untersuchung || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const eingaben = pruefeEingaben({zip: o.zip, mech: o.mech, untersuchung: o.untersuchung});
    const mech = fs.existsSync(o.mech) ? JSON.parse(fs.readFileSync(o.mech, 'utf8')) : {out: []};
    const unt = fs.existsSync(o.untersuchung) ? JSON.parse(fs.readFileSync(o.untersuchung, 'utf8')) : {ketten: []};
    const E = G.ladeKI({htmlPfad: o.html, mitNetz: false});
    const out = auswerten(E, G.ladeZeilen(o.daten), T.ladeRoh(o.roh), mech, unt, {commit: o.commit, htmlSha256: sha256(fs.readFileSync(o.html)), eingaben});
    fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(out, null, 1) + '\n');
    const md = bericht(out);
    fs.writeFileSync(path.join(o.aus, 'bericht.md'), md); console.log(md);
    process.exit(out.gueltig ? 0 : 1);
  }
  console.error('Befehl: einheiten, stellung oder bericht'); process.exit(2);
}
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
module.exports = {einheiten, auswahl, zusammenstellung, zusammenstellungMd, auswerten, bericht, pruefeEingaben, schwelle, EINGABEN, ERWARTET, SEED0_FUEGO, seedKata};
