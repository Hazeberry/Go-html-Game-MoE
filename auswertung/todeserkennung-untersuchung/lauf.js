// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Untersuchung der Todeserkennung der App (docs/todeserkennung-untersuchung-vorabfestlegung.md): Ausgangsurteile von Fuego
   und KataGo auf den gespeicherten Brettern der 18 V-Stellungen aus Lauf 1 der Zählvorschau-Untersuchung, Einstufung der
   81 Ketten (K1, K2a, K2b, K3), „Δ_Kette gegenüber GNU Go, Lauf 1“ je Kategorie, Schutzgründe je Kategorie und die
   Begleitfrage zu den 5 nicht deckungsgleichen Gruppen und den 2 Abweichungen von D.

   Läuft nur in GitHub Actions, nach Go (CLAUDE.md). Kein Spiel, keine Änderung an `index.html`.

   Aufruf:
     node auswertung/todeserkennung-untersuchung/lauf.js stellung --programm fuego|katago --nr N --daten <entpackte Stufe-C-Daten>
         --lauf1 <ergebnis.json> --pfad <Programm> [--modell <Netz>] --aus <Verzeichnis>
     node auswertung/todeserkennung-untersuchung/lauf.js bericht --roh <Verzeichnis> --aus <Verzeichnis> --commit <40 Hex> --html index.html
         --daten <entpackte Stufe-C-Daten> --zip <bericht.zip> --lauf1 <ergebnis.json> --mech <mech.json>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler. */
'use strict';
const G = require('../zaehlung-mechanismus/gemeinsam.js');
const Z = require('../endspiel/passregel-zaehldiagnose.js');
const P = require('../zaehlung-punkte/lauf.js');
const R = require('../zaehlung-regelurteil/lauf.js');
const K = require('../zaehlung-katago/lauf.js');
const V = require('../zaehlvorschau-todeserkennung/lauf.js');
const {fs, path, L, N, brettAus, sha256} = G;

const SEED0_FUEGO = 29400000, KOMI = 7.5, SCHWELLE = 5, EINHEITEN = 18;
const PROGRAMME = ['gnugo', 'fuego', 'katago'];
const NAME = {gnugo: 'GNU Go', fuego: 'Fuego', katago: 'KataGo', app: 'App'};
const EINGABEN = {
  zip: ['Stufe-C-Rohdaten (bericht.zip)', '0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08'],
  lauf1: ['Ergebnis Lauf 1 der Zählvorschau-Untersuchung (ergebnis.json)', 'f32c6c831be18dd778a451cb4cbde3b133e28093fa2ea67124325fbb2814f843'],
  mech: ['Schutzgründe der Mechanismus-Untersuchung (mech.json)', '3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78']
};
/* Was Lauf 1 festgestellt hat (docs/zaehlvorschau-todeserkennung-vorabfestlegung.md §12) */
const ERWARTET = {einheiten: 18, ketten: 81, typA: 71, typB: 10, gruppenNichtDeckung: 5, abweichungD: ['Fuego 50 Spiele|D.jsonl.gz|903|306', 'Fuego 50 Spiele|D.jsonl.gz|179|366']};

const sortiert = a => [...a].sort((x, y) => x - y);
const verteilung = V.verteilung;
const zuGtp = L.zuGtp;

/* ── Einheiten ──────────────────────────────────────────────────────── */
/* Die 18 Stellungen in der Reihenfolge von Lauf 1 (auswahl.liste); nr = Index (Matrix des Workflows) */
function einheiten(E1, zeilen) {
  const je = new Map(zeilen.map(r => [r.schluessel, r]));
  return E1.auswahl.liste.map((u, nr) => {
    const r = je.get(u.schluessel), da = r && r.diagnose && r.diagnose.anfang;
    return {nr, schluessel: u.schluessel, gruppe: u.gruppe, kiFarbe: r ? r.kiFarbe : null, zeile: r || null, brett: da ? da.brett : null,
            gnugoTote: da && Array.isArray(da.tote) ? da.tote : null, gefangen: da ? da.gefangen : null};
  });
}

/* ── Aufbau und Zugrecht (Ausweitung, docs/todeserkennung-ausweitung-vorabfestlegung.md §3) ───────── */
/* Aufbau über die Belegung (erst Schwarz, dann Weiß). Mit kiFarbe: Maßgeblich ist die KI-Farbe am Zug nach dem Gegnerpass; hinterlässt der Aufbau
   nicht die KI-Farbe am Zug, folgt ein Pass der Gegenfarbe. Ohne kiFarbe: nur die Belegung (Untersuchung der 81 Ketten, dort Schwarz am Zug). */
function aufbauBefehle(brettText, kiFarbe = null) {
  const befehle = P.zuegeBelegung(brettText);
  if (!kiFarbe) return {befehle, soll: null, pass: false};
  // §3 legt für die Ausweitung erst alle schwarzen, dann alle weißen Steine fest.
  const geordnet = befehle.filter(b => b.startsWith('play black ')).concat(befehle.filter(b => b.startsWith('play white ')));
  const zug = geordnet.at(-1)?.startsWith('play black ') ? 2 : 1;
  if (zug !== kiFarbe) geordnet.push(`play ${zug === 1 ? 'black' : 'white'} pass`);
  return {befehle: geordnet, soll: kiFarbe, pass: zug !== kiFarbe};
}
/* „Next player: Black“ (KataGo, showboard) oder ähnliche Angaben; 1 Schwarz, 2 Weiß, sonst null */
function naechsterSpielerAus(roh) {
  const m = /(?:next player|next to play|to play)\s*[:=]?\s*(black|white|b|w)\b/i.exec(String(roh));
  return m ? (/^b/i.test(m[1]) ? 1 : 2) : null;
}
/* Nachweis über den Aufbau: Farbe des letzten gesendeten play-Befehls (alle Befehle wurden mit „=“ beantwortet), der nächste Spieler ist die Gegenfarbe */
function zugrechtAusLog(log) {
  const pl = log.filter(l => /^play (black|white) /.test(l.befehl));
  if (!pl.length || pl.some(l => !/^=/.test(l.antwort))) return null;
  return /^play black /.test(pl[pl.length - 1].befehl) ? 2 : 1;
}

/* ── Programme: ein Ausgangsurteil je Stellung, Doppellauf ──────────── */
async function fuegoLauf(pfad, seed, brettText, kiFarbe = null, vorgabe = null) {
  const prog = Z.gtpRoh(pfad, ['--nobook', '--quiet']), log = [], erg = {};
  const q = async b => { const a = await prog.frage(b); log.push({befehl: b, antwort: a.roh}); if (!a.ok) throw new Error(`„${b}“: ${String(a.roh).slice(0, 120)}`); return a.roh; };
  try {
    const aufbau = vorgabe || aufbauBefehle(brettText, kiFarbe);   /* vorgabe: Aufbau mit eigener Setzreihenfolge und Zugrecht (zugrecht-sensitivitaet) */
    for (const b of [...R.KOPF(seed), ...aufbau.befehle]) await q(b);
    const b = brettAus(brettText);
    for (const [farbe, f] of [['black', 1], ['white', 2]]) {
      const bei = Z.punkte(await q('list_stones ' + farbe));
      for (let i = 0; i < N; i++) if ((b[i] === f) !== bei.has(i)) { erg.brettAbweichung = true; throw new Error(`Brett nach dem Aufbau weicht bei ${zuGtp(i)} ab`); }
    }
    if (aufbau.soll) {
      /* Zugrecht: direkte Abfrage, wenn Fuego sie liefert (showboard), sonst Nachweis über den Aufbau */
      const sb = await prog.frage('showboard'); log.push({befehl: 'showboard', antwort: sb.roh});
      const direkt = sb.ok ? naechsterSpielerAus(sb.roh) : null, ist = direkt || zugrechtAusLog(log.filter(l => l.befehl !== 'showboard'));
      erg.zugrecht = {soll: aufbau.soll, beleg: direkt ? 'showboard' : 'Aufbau', ist, pass: aufbau.pass, ok: ist === aufbau.soll};
      if (!erg.zugrecht.ok) erg.zugrechtFehlt = true;
    }
    erg.tot = sortiert(Z.punkte(await q('final_status_list dead')));
  } catch (e) { erg.fehler = String(e.message).slice(0, 200); } finally { prog.ende(); }
  erg.log = log;
  return erg;
}
async function kataLauf(pfad, modell, konfig, seed, brettText, kiFarbe = null, vorgabe = null) {
  const prog = Z.gtpRoh(pfad, ['gtp', '-model', modell, '-config', konfig, '-override-config', `nnRandSeed=${seed},searchRandSeed=${seed}`]), log = [], erg = {};
  const q = async b => { const a = await prog.frage(b); log.push({befehl: b, antwort: a.roh}); if (!a.ok) throw new Error(`„${b}“: ${String(a.roh).slice(0, 120)}`); return a.roh; };
  try {
    const aufbau = vorgabe || aufbauBefehle(brettText, kiFarbe);
    for (const b of ['boardsize 19', 'clear_board', 'komi ' + KOMI, ...aufbau.befehle]) await q(b);
    const soll = brettAus(brettText), sbRoh = await q('showboard'), ist = K.brettAusShowboard(sbRoh);
    for (let i = 0; i < N; i++) if (ist[i] !== soll[i]) { erg.brettAbweichung = true; throw new Error(`Brett nach dem Aufbau weicht bei ${zuGtp(i)} ab`); }
    if (aufbau.soll) {
      const ns = naechsterSpielerAus(sbRoh);
      erg.zugrecht = {soll: aufbau.soll, beleg: 'showboard', ist: ns, pass: aufbau.pass, ok: ns === aufbau.soll};
      if (!erg.zugrecht.ok) erg.zugrechtFehlt = true;
    }
    erg.tot = sortiert(Z.punkte(await q('final_status_list dead')));
    erg.seki = sortiert(Z.punkte(await q('final_status_list seki')));
  } catch (e) { erg.fehler = String(e.message).slice(0, 200); } finally { prog.ende(); }
  erg.log = log;
  return erg;
}
/* Eine Stellung, ein Programm: zwei Läufe in frischen Prozessen, nacheinander im selben Job */
async function stellung(opt) {
  /* Untersuchung: Stellungen aus Lauf 1; Ausweitung: opt.einheiten (aus einheiten.json), mit KI-Farbe am Zug (opt.zugrecht) */
  const e = opt.einheiten ? opt.einheiten[opt.nr] : einheiten(JSON.parse(fs.readFileSync(opt.lauf1, 'utf8')), G.ladeZeilen(opt.daten))[opt.nr];
  if (!e || !e.brett) throw new Error('Stellung ' + opt.nr + ' gibt es nicht');
  const seed = opt.programm === 'fuego' ? (opt.seedFuego0 || SEED0_FUEGO) + opt.nr : (opt.seedKata ? opt.seedKata(opt.nr) : `todeserkennung-katago-${opt.nr}`), ki = opt.zugrecht ? e.kiFarbe : null;
  const laeufe = [];
  for (let d = 1; d <= 2; d++) {
    const l = opt.programm === 'fuego' ? await fuegoLauf(opt.pfad, seed, e.brett, ki) : await kataLauf(opt.pfad, opt.modell, opt.konfig || K.KONFIG, seed, e.brett, ki);
    laeufe.push({durchlauf: d, runner: process.env.RUNNER_NAME || null, ...l});
  }
  const [a, b] = laeufe, fehler = a.fehler || b.fehler || null;
  /* Zugrecht nicht verlässlich hergestellt oder belegt (in einem der Läufe): das Urteil dieses Programms fehlt für die Stellung */
  const zugrechtFehlt = !fehler && laeufe.some(l => l.zugrechtFehlt), zg = a.zugrecht || null;
  const zugrechtGrund = zugrechtFehlt ? laeufe.filter(l => l.zugrechtFehlt).map(l => `Lauf ${l.durchlauf}: Zugrecht ${l.zugrecht.ist === null ? 'nicht belegt' : l.zugrecht.ist === 1 ? 'Schwarz' : 'Weiß'} statt ${l.zugrecht.soll === 1 ? 'Schwarz' : 'Weiß'} (${l.zugrecht.beleg})`).join('; ') : null;
  const gleich = !fehler && !zugrechtFehlt && a.tot.join() === b.tot.join() && (opt.programm !== 'katago' || a.seki.join() === b.seki.join());
  return {programm: opt.programm, nr: opt.nr, schluessel: e.schluessel, wo: 'anfang', brett: e.brett, amZug: e.kiFarbe, seed,
          fehler, brettAbweichung: !!(a.brettAbweichung || b.brettAbweichung), zugrechtFehlt, zugrechtGrund, zugrecht: zg,
          ungleich: !fehler && !zugrechtFehlt && !gleich, tot: gleich ? a.tot : null, seki: gleich && a.seki ? a.seki : null,
          laeufe: laeufe.map(l => ({durchlauf: l.durchlauf, runner: l.runner, tot: l.tot || null, seki: l.seki || null, fehler: l.fehler || null, zugrecht: l.zugrecht || null})), log1: a.log};
}

/* ── Kategorien (§4 der Vorabfestlegung) ────────────────────────────── */
/* K3: mindestens zwei belegte, abweichende Programmurteile; sonst K1 (App gleich allen belegten), K2a (App weicht ab, ein belegtes
   Urteil), K2b (App weicht ab, mindestens zwei belegte, alle gleich). Fehlendes bleibt außer Betracht. */
function kategorie(app, urteile) {
  const belegt = PROGRAMME.filter(p => urteile[p] === 'tot' || urteile[p] === 'lebend'), werte = new Set(belegt.map(p => urteile[p]));
  if (werte.size >= 2) return {kat: 'K3', belegt};
  if (app === 'gemischt') return {kat: 'App gemischt', belegt};
  if (!belegt.length) return {kat: 'kein Urteil', belegt};
  if (app === [...werte][0]) return {kat: 'K1', belegt};
  return {kat: belegt.length === 1 ? 'K2a' : 'K2b', belegt};
}
const KATEGORIEN = ['K1', 'K2a', 'K2b', 'K3', 'App gemischt', 'kein Urteil'];

/* Schutzgrund aus mech.json (nur Typ A hat einen Verband; Typ B ist eine Kette, die die App für tot hält) */
function schutzgrund(typ, a) {
  if (typ === 'B') return 'Typ B (App tot, kein Verband)';
  if (!a || !a.schutz) return 'kein Verband';
  const s = a.schutz;
  return [s.benson && 'Benson', s.augen >= 2 && 'zwei Augen', s.gross && 'großes Auge', s.offen && 'offene Grenze'].filter(Boolean).join(' + ') || 'ohne genannten Schutzgrund';
}

/* ── Auswertung ──────────────────────────────────────────────────────── */
function auswerten(E, E1, zeilen, roh, mech, opt = {}) {
  const ERW = opt.erwartet || ERWARTET, SCHW = opt.schwelle || SCHWELLE;
  const NB = E.NEIGHBORS, out = {kopf: {commit: opt.commit, htmlSha256: opt.htmlSha256, eingaben: opt.eingaben || [], titel: opt.titel || null, doc: opt.doc || null, htmlText: opt.htmlText || null}};
  const pr = {nr1: {ok: true, gruende: []}, programm: {fuego: {ok: true, gruende: []}, katago: {ok: true, gruende: []}}, mech: {ok: true, gruende: []}, begleit: {ok: true, gruende: []}};
  const nr1 = t => { pr.nr1.ok = false; pr.nr1.gruende.push(t); };

  /* §6 Nr. 1: Eingaben, Lauf 1, Bretter */
  for (const e of (opt.eingaben || [])) if (!e.ok) nr1(`Eingabe ${e.name}: SHA-256 ${e.ist || 'fehlt'} ≠ ${e.soll}`);
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) nr1('Commit ist keine volle 40-stellige SHA');
  for (const g of (opt.nr1Extra || [])) nr1(g);
  if (!E1 || !E1.gueltig) nr1('Lauf 1 ist nicht gültig');
  const ketten1 = (E1 && E1.ketten) || [];
  const ein = einheiten(E1 || {auswahl: {liste: []}}, zeilen);
  if (ein.length !== ERW.einheiten) nr1(`${ein.length} Stellungen aus Lauf 1 statt ${ERW.einheiten}`);
  if (ketten1.length !== ERW.ketten) nr1(`${ketten1.length} Ketten aus Lauf 1 statt ${ERW.ketten}`);
  const nA = ketten1.filter(k => k.typ === 'A').length, nB = ketten1.filter(k => k.typ === 'B').length;
  if (nA !== ERW.typA || nB !== ERW.typB) nr1(`Typ A ${nA} und Typ B ${nB} statt ${ERW.typA} und ${ERW.typB}`);
  for (const e of ein) if (!e.brett || !e.gnugoTote) nr1(`${e.schluessel}: Stufe-C-Zeile mit Brett und Tot-Liste von GNU Go fehlt`);
  const gueltig = ein.filter(e => e.brett && e.gnugoTote);
  for (const p of ['fuego', 'katago']) for (const r of Object.values(roh[p] || {})) {
    const e = ein[r.nr];
    if (!e || e.schluessel !== r.schluessel) { nr1(`${NAME[p]} Stellung ${r.nr}: falsche Einheit`); continue; }
    if (r.brett !== e.brett || r.brettAbweichung) nr1(`${NAME[p]} ${r.schluessel}: Brett ungleich der Stufe-C-Belegung`);
  }

  /* Urteile je Programm und Stellung; Ausfallschwelle (§6 Nr. 2, §9 Nr. 5) */
  const prog = {};
  for (const p of ['fuego', 'katago']) {
    const je = [];
    for (const e of ein) {
      const r = (roh[p] || {})[e.nr];
      let zustand = 'ok', grund = null;
      if (!r) { zustand = 'fehlt'; grund = 'keine Ergebnisdatei'; }
      else if (r.fehler) { zustand = 'ausfall'; grund = 'technischer Ausfall: ' + r.fehler; }
      else if (r.zugrechtFehlt) { zustand = 'zugrecht'; grund = 'Zugrecht nicht verlässlich hergestellt oder belegt: ' + (r.zugrechtGrund || 'ohne Angabe'); }
      else if (r.ungleich) { zustand = 'ungleich'; grund = 'Doppelläufe liefern nicht dieselbe Tot-Liste'; }
      je.push({nr: e.nr, schluessel: e.schluessel, zustand, grund, tot: zustand === 'ok' ? new Set(r.tot) : null, runner: r ? r.laeufe.map(l => l.runner) : null});
    }
    const fehlend = je.filter(x => x.zustand !== 'ok'), aus = fehlend.length >= SCHW;
    prog[p] = {je, fehlend, aus};
    if (aus) { pr.programm[p].ok = false; pr.programm[p].gruende.push(`${fehlend.length} von ${ein.length} Stellungen ohne belegtes Urteil (Schwelle ${SCHW}): das Programm entfällt für die gesamte Hauptauswertung`); }
  }
  out.urteile = {};
  for (const p of ['fuego', 'katago']) out.urteile[p] = {schwelle: SCHW, ausgefallen: prog[p].aus, belegt: prog[p].je.filter(x => x.zustand === 'ok').length, stellungen: ein.length,
    fehlend: prog[p].fehlend.map(x => ({nr: x.nr, schluessel: x.schluessel, zustand: x.zustand, grund: x.grund}))};

  /* Ketten: Einzelurteile, Kategorie, Δ_Kette aus Lauf 1, Schutzgrund */
  const mechJe = new Map(((mech && mech.out) || []).map(x => [x.schluessel, x]));
  const ketteListe = [];
  for (const k of ketten1) {
    const e = ein.find(x => x.schluessel === k.einheit);
    if (!e || !e.brett || !e.gnugoTote) continue;
    const board = brettAus(e.brett), idx = L.vonGtp(k.ecke), {von, liste} = V.ketten(board, NB), g = liste[von[idx]];
    if (!g || board[idx] !== (k.farbe === 'S' ? 1 : 2) || g.length !== k.steine) { nr1(`${k.einheit} ${k.ecke}: Kette aus Lauf 1 nicht gefunden (Größe ${g ? g.length : '–'} statt ${k.steine})`); continue; }
    const gnuTot = new Set(e.gnugoTote.map(L.vonGtp));
    if (V.urteilVon(g, gnuTot) !== k.gnugo) nr1(`${k.einheit} ${k.ecke}: Urteil von GNU Go ${V.urteilVon(g, gnuTot)} statt ${k.gnugo} wie in Lauf 1`);
    const u = {gnugo: V.urteilVon(g, gnuTot)}, art = {gnugo: V.artVon(g, gnuTot)}, fehlt = {};
    for (const p of ['fuego', 'katago']) {
      const x = prog[p].je[e.nr];
      if (prog[p].aus) { u[p] = null; fehlt[p] = 'Programm entfällt (Ausfallschwelle)'; }
      else if (x.zustand !== 'ok') { u[p] = null; fehlt[p] = x.grund; }
      else { u[p] = V.urteilVon(g, x.tot); art[p] = V.artVon(g, x.tot); }
    }
    const kat = kategorie(k.app, u);
    const m = mechJe.get(k.einheit), a = m && (k.typ === 'A' ? m.A : m.B).find(q => q.ecke === idx);
    ketteListe.push({einheit: k.einheit, nr: e.nr, typ: k.typ, farbe: k.farbe, steine: k.steine, ecke: k.ecke, app: k.app, ...u, art, fehlt, kat: kat.kat, belegt: kat.belegt,
      appFolgt: kat.belegt.filter(p => u[p] === k.app), appGegen: kat.belegt.filter(p => u[p] !== k.app), deltaKette: k.deltaKette, schutz: schutzgrund(k.typ, a)});
  }
  out.ketten = ketteListe;

  /* Vergleich */
  const verg = {A: {}, B: {}, folgt: {}};
  for (const typ of ['A', 'B']) for (const kat of KATEGORIEN) {
    const m = ketteListe.filter(k => k.typ === typ && k.kat === kat);
    verg[typ][kat] = {ketten: m.length, steine: m.reduce((s, k) => s + k.steine, 0)};
  }
  for (const k of ketteListe) { const n = k.appFolgt.length; verg.folgt[n] = (verg.folgt[n] || 0) + 1; }
  verg.programmzahl = {};
  for (const k of ketteListe) verg.programmzahl[k.belegt.length] = (verg.programmzahl[k.belegt.length] || 0) + 1;
  out.vergleich = verg;

  /* Wirkung: Δ_Kette gegenüber GNU Go, Lauf 1, je Kategorie */
  const wirk = {};
  for (const kat of KATEGORIEN) wirk[kat] = verteilung(ketteListe.filter(k => k.kat === kat).map(k => k.deltaKette));
  out.wirkung = {spalte: 'Δ_Kette gegenüber GNU Go, Lauf 1', quelle: opt.wirkungQuelle || null, jeKategorie: wirk, alle: verteilung(ketteListe.map(k => k.deltaKette)),
    k2bNull: ketteListe.filter(k => k.kat === 'K2b' && k.deltaKette === 0).length, k2bNichtNull: ketteListe.filter(k => k.kat === 'K2b' && k.deltaKette !== 0).length};

  /* Mechanismus: Schutzgrund × Kategorie */
  const kreuz = {};
  for (const k of ketteListe) { kreuz[k.schutz] = kreuz[k.schutz] || {}; kreuz[k.schutz][k.kat] = (kreuz[k.schutz][k.kat] || 0) + 1; }
  out.mechanismus = {kreuztabelle: kreuz};
  if (!mech || !mechJe.size) { pr.mech.ok = false; pr.mech.gruende.push('mech.json nicht lesbar oder leer'); }
  const ohneMech = ketteListe.filter(k => k.typ === 'A' && k.schutz === 'kein Verband').length;
  out.mechanismus.ohneVerband = ohneMech;

  /* Begleitfrage: 5 Gruppen (a), 2 Abweichungen von D (b), getrennt */
  const bf = {gruppen: [], einheiten: [], abweichungD: []};
  if (!opt.ohneBegleitfrage) try {
    if (opt.htmlSha256 && E1 && E1.kopf && E1.kopf.htmlSha256 && opt.htmlSha256 !== E1.kopf.htmlSha256) {
      pr.begleit.ok = false; pr.begleit.gruende.push(`index.html ${opt.htmlSha256} ≠ ${E1.kopf.htmlSha256} (Lauf 1): die Begleitfrage ist an den Stand von Lauf 1 gebunden`);
    } else {
      for (const e of gueltig) {
        const board = brettAus(e.brett), s = e.kiFarbe === 1 ? 1 : -1, caps = {1: Number(e.gefangen && e.gefangen[1]) || 0, 2: Number(e.gefangen && e.gefangen[2]) || 0};
        const gnuTot = new Set(e.gnugoTote.map(L.vonGtp)), app = new Set(), t = E.toteSteineAmEnde(board);
        for (let i = 0; i < N; i++) if (t[i]) app.add(i);
        const vo = V.gruppenNachVorschau(E, board, caps, gnuTot, s), {von, liste} = V.ketten(board, NB);
        const diff = sortiert([...vo.totV].filter(i => !app.has(i)).concat([...app].filter(i => !vo.totV.has(i))));
        const standV = V.stand(E, board, caps, vo.totV), standApp = V.stand(E, board, caps, app);
        bf.einheiten.push({nr: e.nr, schluessel: e.schluessel, variante: vo.variante, steineVerschieden: diff.length, steine: diff.map(zuGtp), standVorschau: standV, standApp, unterschied: standV - standApp});
        for (const gr of vo.gruppen.filter(x => x.richtung === 'nur Tot-Liste tot')) {
          const ch = liste[von[gr.punkte[0]]], typA = ketteListe.some(k => k.einheit === e.schluessel && k.typ === 'A' && von[L.vonGtp(k.ecke)] === von[gr.punkte[0]]);
          if (typA) continue;
          bf.gruppen.push({einheit: e.schluessel, steine: gr.punkte.map(zuGtp), kette: ch.length, appKette: V.artVon(ch, app), gnuKette: V.artVon(ch, gnuTot), vorschauKette: V.artVon(ch, vo.totV), variante: vo.variante,
            steineVorschauUngleichApp: gr.punkte.filter(p => vo.totV.has(p) !== app.has(p)).map(zuGtp)});
        }
      }
      if (bf.gruppen.length !== ERW.gruppenNichtDeckung) { pr.begleit.ok = false; pr.begleit.gruende.push(`${bf.gruppen.length} Gruppen in Ketten, die nicht Typ A sind, statt ${ERW.gruppenNichtDeckung} wie in Lauf 1`); }
      const abw = ((E1 && E1.auswirkung && E1.auswirkung.abweichungD) || []);
      if (abw.map(x => x.schluessel).sort().join('|') !== [...ERW.abweichungD].sort().join('|')) { pr.begleit.ok = false; pr.begleit.gruende.push('Einheiten mit Abweichung von D weichen von Lauf 1 ab'); }
      for (const a of abw) {
        const e = bf.einheiten.find(x => x.schluessel === a.schluessel), eh = ein.find(x => x.schluessel === a.schluessel), s = eh && eh.kiFarbe === 1 ? 1 : -1;
        if (!e) continue;
        const luecke = a.D - a.deltaGesKI;   /* D − Δ_ges (KI-Sicht), in Lauf 1 festgestellt */
        bf.abweichungD.push({schluessel: a.schluessel, deltaGesKI: a.deltaGesKI, D: a.D, luecke, steine: e.steine, standVorschau: e.standVorschau, standApp: e.standApp, unterschiedKI: s * e.unterschied, erklaert: s * e.unterschied === luecke});
      }
    }
  } catch (err) { pr.begleit.ok = false; pr.begleit.gruende.push('Fehler: ' + String(err.message).slice(0, 200)); }
  if (!opt.ohneBegleitfrage) out.begleitfrage = bf;

  /* Maschinen (KataGo), nur zur Dokumentation */
  out.maschinen = Object.entries(roh.maschine || {}).map(([nr, m]) => ({nr: +nr, modell: m.modell, abbild: m.abbild, runner: m.runner}));

  /* Gültigkeit je Teil */
  const teil = (ok, gruende) => ({gueltig: ok, gruende: ok ? [] : gruende});
  const n1 = pr.nr1.ok ? null : ['Nr. 1: ' + pr.nr1.gruende.join('; ')];
  const mitNr1 = (x, extra) => teil(!n1 && x.ok, [...(n1 || []), ...(x.ok ? [] : x.gruende)]);
  out.pruefungen = pr;
  out.teile = {
    'Eingaben und Bretter': teil(pr.nr1.ok, pr.nr1.gruende),
    'Urteile Fuego': mitNr1(pr.programm.fuego), 'Urteile KataGo': mitNr1(pr.programm.katago),
    'Kategorien und Wirkung': teil(!n1, n1 || []),
    'Mechanismus': mitNr1(pr.mech), 'Begleitfrage': mitNr1(pr.begleit)
  };
  if (opt.ohneBegleitfrage) delete out.teile.Begleitfrage;
  /* Ausweitung (§6 Nr. 3): Die Punktrechnung ist ein eigener Teil; scheitert sie allein, bleiben die gültigen Statusurteile auswertbar */
  if (opt.wirkungPruefung) {
    delete out.teile['Kategorien und Wirkung'];
    out.teile['Kategorien'] = teil(!n1, n1 || []);
    out.teile['Wirkung'] = mitNr1(opt.wirkungPruefung);
  }
  out.ungueltigeTeile = Object.entries(out.teile).filter(([, v]) => !v.gueltig).map(([k]) => k);
  out.gueltig = out.ungueltigeTeile.length === 0;
  return out;
}

/* ── Bericht ──────────────────────────────────────────────────────────── */
const zeile = a => '| ' + a.join(' | ') + ' |';
const tab = (kopf, zeilen) => [zeile(kopf), zeile(kopf.map(() => '---')), ...zeilen.map(zeile)].join('\n');
const esc = s => String(s).replace(/\|/g, '\\|');
const vtext = v => `n=${v.n}, Minimum ${v.min}, Median ${v.median}, Maximum ${v.max}, Null: ${v.nullen}, positiv: ${v.positiv}, negativ: ${v.negativ}, Summe ${v.summe}`;

function bericht(o) {
  const t = [];
  t.push('# ' + (o.kopf.titel || 'Todeserkennung der App: Einstufungen an der Auswahl (Fuego, KataGo, GNU Go)'), '');
  t.push(`Vorabfestlegung: \`${o.kopf.doc || 'docs/todeserkennung-untersuchung-vorabfestlegung.md'}\`. Urteile von Programmen (Ausgangsurteil auf dem gespeicherten Brett), kein menschliches Regelurteil.`);
  t.push(`Commit \`${o.kopf.commit}\`; verwendete \`index.html\` (${o.kopf.htmlText || 'nur Begleitfrage'}): SHA-256 \`${o.kopf.htmlSha256}\`.`, '');
  t.push('## Gültigkeit je Teil', '');
  t.push(tab(['Teil', 'Zustand', 'Grund'], Object.entries(o.teile).map(([k, v]) => [k, v.gueltig ? 'gültig' : 'KEIN URTEIL', v.gueltig ? '' : esc(v.gruende.join(' | '))])), '');
  t.push(o.gueltig ? 'Alle Teile gültig.' : `**KEIN URTEIL für:** ${o.ungueltigeTeile.join(', ')}. Der Lauf endet mit Exit 1.`, '');
  t.push('### Eingaben', '');
  t.push(tab(['Eingabe', 'SHA-256 (ist)', 'gleich dem festgelegten'], (o.kopf.eingaben || []).map(e => [e.name, '`' + (e.ist || 'fehlt') + '`', e.ok ? 'ja' : 'NEIN'])), '');
  t.push('## Urteile', '');
  for (const p of ['fuego', 'katago']) {
    const u = o.urteile[p];
    t.push(`- ${NAME[p]}: ${u.belegt} von ${u.stellungen} Stellungen mit belegtem Urteil; ${u.fehlend.length} ohne (Schwelle: ab ${u.schwelle} entfällt das Programm)${u.ausgefallen ? ' — **das Programm entfällt für die gesamte Hauptauswertung**' : ''}.`);
    for (const f of u.fehlend) t.push(`  - Stellung ${f.nr} (${f.schluessel}): ${f.zustand}, ${f.grund}`);
  }
  if (o.maschinen.length) t.push('', `KataGo-Jobs mit Maschinenprotokoll: ${o.maschinen.length}; CPU-Modelle: ${[...new Set(o.maschinen.map(m => m.modell))].join('; ')}.`);
  const wirkungOk = !(o.teile.Wirkung && !o.teile.Wirkung.gueltig);
  t.push('', '### Einzelurteile je Kette (tot = alle Steine in der Tot-Liste, sonst lebend)', '');
  t.push(tab(['Einheit', 'Typ', 'Eckpunkt', 'Steine', 'App', 'GNU Go', 'Fuego', 'KataGo', 'Kategorie', 'App folgt', wirkungOk ? 'Δ_Kette gegenüber GNU Go' + (o.wirkung.quelle ? '' : ', Lauf 1') : 'Δ_Kette (kein Urteil)', 'Schutzgrund'],
    o.ketten.map(k => [esc(k.einheit), k.typ, k.ecke, k.steine, k.app, k.gnugo, k.fuego || ('kein Urteil (' + esc(k.fehlt.fuego || '–') + ')'), k.katago || ('kein Urteil (' + esc(k.fehlt.katago || '–') + ')'),
      k.kat, k.appFolgt.map(p => NAME[p]).join(', ') || 'keinem', wirkungOk ? k.deltaKette : '–', esc(k.schutz)])), '');
  t.push('## Vergleich', '');
  t.push(tab(['Typ', ...KATEGORIEN], ['A', 'B'].map(ty => [ty, ...KATEGORIEN.map(k => `${o.vergleich[ty][k].ketten} Ketten / ${o.vergleich[ty][k].steine} Steine`)])), '');
  t.push(`Ketten nach Zahl der belegten Programmurteile: ${JSON.stringify(o.vergleich.programmzahl)}. Ketten nach Zahl der Programme, denen die App folgt: ${JSON.stringify(o.vergleich.folgt)}.`, '');
  t.push('## Wirkung', '');
  if (!wirkungOk) t.push('**KEIN URTEIL für die Wirkung** (Gründe in der Gültigkeitstabelle); die Statusurteile oben bleiben auswertbar.', '');
  else {
    t.push(`Spalte „${o.wirkung.spalte}“: Änderung des Schwarzvorsprungs${o.wirkung.quelle ? ' in ganzen Punkten' : ''}, wenn allein diese Kette von der App-Einstufung auf die GNU-Go-Einstufung umgestellt wird (${o.wirkung.quelle || 'aus Lauf 1 übernommen, nicht neu gerechnet'}).`, '');
    t.push(tab(['Kategorie', 'Ketten', 'Δ = 0', 'positiv', 'negativ', 'Minimum', 'Median', 'Maximum', 'Summe'],
      KATEGORIEN.map(k => { const v = o.wirkung.jeKategorie[k]; return [k, v.n, v.nullen, v.positiv, v.negativ, v.min, v.median, v.max, v.summe]; })), '');
    t.push(`Alle Ketten: ${vtext(o.wirkung.alle)}. K2b: ${o.wirkung.k2bNull} Ketten mit Δ = 0, ${o.wirkung.k2bNichtNull} mit Δ ≠ 0.`, '');
  }
  t.push('## Mechanismus (Schutzgrund × Kategorie, beschreibend)', '');
  t.push(tab(['Schutzgrund', ...KATEGORIEN], Object.entries(o.mechanismus.kreuztabelle).map(([g, m]) => [esc(g), ...KATEGORIEN.map(k => m[k] || 0)])), '');
  if (o.begleitfrage) {
  t.push('## Begleitfrage (getrennt berichtet)', '');
  t.push('### (a) Die Gruppen in Ketten, die nicht Typ A sind', '');
  t.push(o.begleitfrage.gruppen.length ? tab(['Einheit', 'Steine der Gruppe', 'Kette (Steine)', 'App', 'GNU Go', 'Vorschau', 'Variante', 'Steine, die Vorschau und App verschieden einstufen'],
    o.begleitfrage.gruppen.map(g => [esc(g.einheit), g.steine.join(' '), g.kette, g.appKette, g.gnuKette, g.vorschauKette, g.variante, g.steineVorschauUngleichApp.join(' ') || '–'])) : 'Keine.', '');
  t.push('### (b) Die Einheiten mit Abweichung von D', '');
  t.push(o.begleitfrage.abweichungD.length ? tab(['Einheit', 'Δ_ges (KI-Sicht)', 'D', 'D − Δ_ges', 'Steine, die Vorschau-Liste und App verschieden einstufen', 'Stand Vorschau', 'Stand App', 'Unterschied (KI-Sicht)', 'erklärt die Lücke'],
    o.begleitfrage.abweichungD.map(a => [esc(a.schluessel), a.deltaGesKI, a.D, a.luecke, a.steine.join(' ') || '–', a.standVorschau, a.standApp, a.unterschiedKI, a.erklaert ? 'ja' : 'NEIN'])) : 'Keine.', '');
  t.push('Je Einheit (Stein- und Punktunterschied zwischen der Liste der Vorschau und `toteSteineAmEnde`):', '');
  t.push(tab(['Einheit', 'Variante', 'Steine verschieden', 'Stand Vorschau', 'Stand App', 'Unterschied'], o.begleitfrage.einheiten.map(e => [esc(e.schluessel), e.variante, e.steineVerschieden, e.standVorschau, e.standApp, e.unterschied])), '');
  }
  t.push('## Lesart', '');
  t.push('Eine Aussage der Form „die Programme sind einig gegen die App“ beschreibt Übereinstimmung der Programme, nicht Richtigkeit. Fuego läuft mit schwacher Suche, KataGo mit 1000 Visits; die Stellungen sind Archivstellungen. Wo die Programme uneinig sind (K3), bleibt das Regelurteil offen. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go.', '');
  return t.join('\n');
}

/* ── Rohdaten lesen ───────────────────────────────────────────────────── */
function ladeRoh(verz) {
  const roh = {fuego: {}, katago: {}, maschine: {}};
  if (!fs.existsSync(verz)) return roh;
  for (const f of fs.readdirSync(verz)) {
    let m;
    if ((m = /^(fuego|katago)-(\d+)\.json$/.exec(f))) { const r = JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8')); roh[m[1]][+m[2]] = r; }
    else if ((m = /^maschine-(\d+)\.json$/.exec(f))) roh.maschine[+m[1]] = JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8'));
  }
  return roh;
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
    if (!/^--(programm|nr|daten|lauf1|pfad|modell|konfig|aus|roh|commit|html|zip|mech)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (befehl === 'stellung') {
    if (!/^(fuego|katago)$/.test(o.programm || '') || !/^\d+$/.test(o.nr || '') || !o.daten || !o.lauf1 || !o.pfad || !o.aus || (o.programm === 'katago' && !o.modell)) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const r = await stellung({programm: o.programm, nr: +o.nr, daten: o.daten, lauf1: o.lauf1, pfad: o.pfad, modell: o.modell, konfig: o.konfig});
    fs.writeFileSync(path.join(o.aus, `${o.programm}-${o.nr}.json`), JSON.stringify(r) + '\n');
    console.log(`${o.programm}-${o.nr}.json: ${r.fehler ? 'Fehler ' + r.fehler : r.ungleich ? 'Doppelläufe ungleich' : `ok, ${r.tot.length} tote Steine`}`);
    return;
  }
  if (befehl === 'bericht') {
    if (!o.roh || !o.aus || !o.html || !o.daten || !o.zip || !o.lauf1 || !o.mech || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const eingaben = pruefeEingaben({zip: o.zip, lauf1: o.lauf1, mech: o.mech});
    const E1 = fs.existsSync(o.lauf1) ? JSON.parse(fs.readFileSync(o.lauf1, 'utf8')) : null;
    const mech = fs.existsSync(o.mech) ? JSON.parse(fs.readFileSync(o.mech, 'utf8')) : null;
    const E = G.ladeKI({htmlPfad: o.html, mitNetz: false});
    const out = auswerten(E, E1, G.ladeZeilen(o.daten), ladeRoh(o.roh), mech, {commit: o.commit, htmlSha256: sha256(fs.readFileSync(o.html)), eingaben});
    fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(out, null, 1) + '\n');
    const md = bericht(out);
    fs.writeFileSync(path.join(o.aus, 'bericht.md'), md); console.log(md);
    process.exit(out.gueltig ? 0 : 1);
  }
  console.error('Befehl: stellung oder bericht'); process.exit(2);
}
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
module.exports = {aufbauBefehle, naechsterSpielerAus, zugrechtAusLog, einheiten, fuegoLauf, kataLauf, stellung, kategorie, schutzgrund, auswerten, bericht, ladeRoh, pruefeEingaben, KATEGORIEN, EINGABEN, ERWARTET, SCHWELLE, SEED0_FUEGO};
