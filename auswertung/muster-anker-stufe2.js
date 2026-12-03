#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Bericht von Stufe 2 der Musteranker-Messung, vorab festgelegt in docs/muster-anker-pass-vorabfestlegung.md (§5 und
   Nachtrag „Festlegung von Stufe 2“). Aufbau wie auswertung/netz-zugkontext/bericht.js.

   Liest aus <ordner> die Teile, wie sie der Workflow muster-anker-stufe2.yml ablegt:
     g-<Arm>-<von>.jsonl, f-<Arm>-<von>.jsonl   Partien von gnugo-duell.js mit --muster-anker-protokoll (Arme D, A1)
     m2-A1-<teil>.json                           Selbstspiel A1 gegen D (ab-harness.js --json)
     kontrolle-g.jsonl                           D gegen GNU Go, Seed 241, Partien 1 bis 20
     meta-<teil>.json                            Kennung je Teil (netz-zugkontext/meta.js): Commit und Engine-Blöcke

   Gültigkeit, nur zwei Zustände; ungültig heißt KEIN URTEIL und Exit 1:
     1. Teile vollständig, je Teil genau die erwarteten Partienummern, Seed, --ki und Commit wie festgelegt,
        Musterprotokoll vorhanden, Zugzahl, Endstand und gewonnen vorhanden und stimmig;
     2. Probe: Zugfolgen von D und A1 gleich bis zur ersten Musterwertung mit verschiedenen Ankern („verschieden“),
        Paare ohne solchen Eintrag ganz gleich, Musterprotokolle beider Arme bis zum ersten verschiedenen Zug gleich,
        kein „verschieden“ ohne echten Gegnerpass unmittelbar vorher;
     3. höchstens 5 % der Paare eines Gegners abgebrochen oder am Zuglimit.

   Hauptwert: gepaarte Siegbilanz je Gegner (d1: A1 gewinnt, D verliert), exakter McNemar, alpha 0,025 je Gegner,
   Clopper-Pearson 97,5 %.

   Aufruf:  node auswertung/muster-anker-stufe2.js <ordner> --commit <40 Hex> [--archiv g-D-1.jsonl] [--aus ordner] */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const {gepaart, clopperPearson} = require('./kandidaten-orakel/haupt-bericht.js');
const {binomZweiseitig, ersterZug} = require('./netz-zugkontext/bericht.js');

const SEED = 242, SEED_KONTROLLE = 241, N = 480, MAX_ZUEGE = 600, ALPHA = 0.025, AUSFALL_MAX = 0.05;
const GEGNER = {g: {name: 'GNU Go', teile: 16, je: 30}, f: {name: 'Fuego', teile: 8, je: 60}};
const ARME = ['D', 'A1'];
const KI = {D: {mctsFixedSims: 120, resignEnabled: 0}, A1: {mctsFixedSims: 120, resignEnabled: 0, musterAnkerPass: 1}};
const SELBST_TEILE = 12, SELBST_JE = 30, SEED_M2 = 20262901;
/* Selbstspiel: A ist D, B ist A1 (selbstspiel-spielen.sh mit arme-ma.sh, OHNE_AUFGABE=1); Vergleich als Menge k=v */
const SELBST_A = 'mctsFixedSims=120,resignEnabled=0', SELBST_B = 'mctsFixedSims=120,musterAnkerPass=1,resignEnabled=0';
const KONTROLLE_N = 20;
const gleicheAngabe = (a, b) => String(a || '').split(',').filter(Boolean).sort().join() === String(b || '').split(',').filter(Boolean).sort().join();

const liesJsonl = d => {
  if (!fs.existsSync(d)) return null;
  const roh = fs.readFileSync(d);
  return (/\.gz$/.test(d) ? zlib.gunzipSync(roh) : roh).toString('utf8').split('\n').filter(z => z.trim()).map(z => JSON.parse(z));
};
const liesJson = d => fs.existsSync(d) ? JSON.parse(fs.readFileSync(d, 'utf8')) : null;
const vonListe = o => Array.from({length: GEGNER[o].teile}, (_, k) => 1 + k * GEGNER[o].je);
const gleichKi = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b || {}).sort());
const farbeAmZug = (r, mc) => (mc % 2 === 0) ? r.beginnt : (r.beginnt === 'S' ? 'W' : 'S');
const istPass = z => String(z).toLowerCase() === 'pass';

/* Echter Gegnerpass vor einem Zug der KI (ab Zug 1, die Musterwertung wirkt ab Zug 0) */
const nachGegnerpass = (r, mc) => mc >= 1 && mc < r.zuege.length && farbeAmZug(r, mc) === r.wirFarbe && istPass(r.zuege[mc - 1]);
const passStellen = r => { const s = []; for (let mc = 1; mc < r.zuege.length; mc++) if (nachGegnerpass(r, mc)) s.push(mc); return s; };
const auswertbar = r => !!r && !r.abgebrochen && Number.isFinite(r.endstand) && r.zuegeAnzahl < MAX_ZUEGE;
const eintrag = e => `${e.mc}/${e.f}/${e.v}`;

function bewerte(ordner, commit, archivPfad) {
  const gruende = [], daten = {};

  /* 1. Teile, Nummern je Teil, Seed, --ki, Protokoll */
  for (const o of Object.keys(GEGNER)) for (const a of ARME) {
    const m = new Map();
    for (const von of vonListe(o)) {
      const d = liesJsonl(path.join(ordner, `${o}-${a}-${von}.jsonl`));
      if (!d) { gruende.push(`Regel 1: Teil ${o}-${a}-${von} fehlt`); continue; }
      /* Je Teil genau die erwarteten Nummern, jede einmal (Lehre aus Stufe 1: der Nenner allein reicht nicht) */
      const nummern = d.map(r => r.nr).sort((x, y) => x - y).join(), soll = Array.from({length: GEGNER[o].je}, (_, i) => von + i).join();
      if (nummern !== soll) gruende.push(`Regel 1: Teil ${o}-${a}-${von}: Partien nicht genau ${von} bis ${von + GEGNER[o].je - 1}, je einmal`);
      for (const r of d) {
        if (m.has(r.nr)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a}: Partie ${r.nr} doppelt`);
        m.set(r.nr, r);
        if (!gleichKi(r.ki, KI[a])) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI[a])}`);
        /* Abgebrochen: zählt unter Regel 3 als ausgefallen, samt Partner; geprüft werden nur Nummer und --ki */
        if (r.abgebrochen) continue;
        if (r.seed !== SEED * 100000 + r.nr) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: Seed ${r.seed} statt ${SEED * 100000 + r.nr}`);
        if (r.wirFarbe !== (r.nr % 2 === 0 ? 'S' : 'W')) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: Farbe passt nicht zur Nummer`);
        if (r.vorgabe !== 0 || r.komi !== 7.5) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: Vorgabe ${r.vorgabe}, Komi ${r.komi} statt 0 und 7,5`);
        if (o === 'f' ? !(r.gegner && r.gegner.name === 'fuego' && r.gegner.spiele === 100) : !!r.gegner)
          gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: falscher Gegner`);
        if (!Array.isArray(r.musterAnkerProtokoll)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: kein Musterprotokoll`);
        if (!Array.isArray(r.zuege)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: keine Zugfolge`);
        else if (r.zuegeAnzahl !== r.zuege.length) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: zuegeAnzahl ${r.zuegeAnzahl} passt nicht zur Zugfolge (${r.zuege.length})`);
        /* Ergebnisfelder (Hinweis von Hazeberry): Ohne Aufgabe und mit Komi 7,5 gilt unter dem Zuglimit
           gewonnen === (endstand > 0); am Zuglimit ist gewonnen null (gnugo-duell.js). Ein fehlendes oder
           widersprüchliches Feld darf weder als Niederlage zählen noch das Paar still ausfallen lassen. */
        if (!Number.isFinite(r.endstand)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: kein Endstand`);
        else if (r.aufgabe != null) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: Aufgabe ${r.aufgabe}, obwohl beide Seiten nicht aufgeben`);
        else if (r.zuegeAnzahl < MAX_ZUEGE ? r.gewonnen !== (r.endstand > 0) : r.gewonnen !== null)
          gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: gewonnen ${JSON.stringify(r.gewonnen)} passt nicht zu Endstand ${r.endstand} und ${r.zuegeAnzahl} Zügen`);
      }
    }
    const fehlt = []; for (let nr = 1; nr <= N; nr++) if (!m.has(nr)) fehlt.push(nr);
    if (fehlt.length) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a}: ${fehlt.length} von ${N} Partien fehlen`);
    for (const nr of m.keys()) if (!(nr >= 1 && nr <= N)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a}: Partie ${nr} außerhalb 1 bis ${N}`);
    daten[o + a] = m;
  }

  /* 1. Kennung je Teil: Commit und Engine-Blöcke */
  const teile = [];
  for (const o of Object.keys(GEGNER)) for (const a of ARME) for (const von of vonListe(o)) teile.push(`${o}-${a}-${von}`);
  for (let t = 1; t <= SELBST_TEILE; t++) teile.push(`m2-A1-${t}`);
  teile.push('kontrolle-g');
  let bloecke = null;
  for (const t of teile) {
    const k = liesJson(path.join(ordner, `meta-${t}.json`));
    if (!k) { gruende.push(`Regel 1: Kennung meta-${t}.json fehlt`); continue; }
    if (k.teil !== t) gruende.push(`Regel 1: Kennung meta-${t}.json nennt Teil ${k.teil}`);
    if (k.commit !== commit) gruende.push(`Regel 1: Teil ${t} trägt Commit ${k.commit}, verlangt ${commit}`);
    const b = JSON.stringify(k.bloecke);
    if (bloecke === null) bloecke = b;
    else if (b !== bloecke) gruende.push(`Regel 1: Teil ${t}: andere Engine-Blöcke als die übrigen Teile`);
  }

  /* 2. und 3. je Gegner und Paar */
  const je = {};
  for (const o of Object.keys(GEGNER)) {
    const D = daten[o + 'D'], A = daten[o + 'A1'];
    const e = {paare: 0, ausgefallen: 0, abgebrochen: 0, ungeprueft: 0, d1: 0, d0: 0, beideGewonnen: 0, beideVerloren: 0,
               diffs: [], diffsS: [], diffsW: [], siegeD: 0, siegeA1: 0,
               mitGegnerpass: 0, mitVerschieden: 0, mitZug: 0, mitEndstand: 0, mitErgebnis: 0,
               passStellen: 0, passStellenOhneMuster: 0, ersterGegnerpass: [], ersteVerschieden: [], ersterZug: []};
    for (let nr = 1; nr <= N; nr++) {
      const a = D.get(nr), b = A.get(nr);
      if (!a || !b) continue;                                      /* fehlt: Regel 1 */
      if (a.abgebrochen || b.abgebrochen) { e.ausgefallen++; e.abgebrochen++; continue; }   /* Regel 3, samt Partner */
      /* Unvollständiger Datensatz: schon unter Regel 1 gemeldet; nicht still übergehen, sondern als nicht geprüft zählen */
      if (!Array.isArray(a.zuege) || !Array.isArray(b.zuege) || !Array.isArray(a.musterAnkerProtokoll) || !Array.isArray(b.musterAnkerProtokoll)) { e.ungeprueft++; continue; }
      const kz = ersterZug(a, b);
      const vD = a.musterAnkerProtokoll.find(x => x.v === 1);
      /* Probe (Regel 2) */
      const bis = kz === null ? Infinity : kz;
      const pa = a.musterAnkerProtokoll.filter(x => x.mc <= bis).map(eintrag).join(), pb = b.musterAnkerProtokoll.filter(x => x.mc <= bis).map(eintrag).join();
      if (pa !== pb) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: Musterprotokolle von D und A1 unterscheiden sich vor dem ersten verschiedenen Zug`);
      if (kz !== null && !(vD && vD.mc <= kz)) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: Zugfolgen unterscheiden sich ab Zug ${kz} ohne vorherige Musterwertung mit verschiedenen Ankern`);
      if (kz === null && a.endstand !== b.endstand) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: gleiche Zugfolge, verschiedener Endstand`);
      for (const [r, arm] of [[a, 'D'], [b, 'A1']]) for (const x of r.musterAnkerProtokoll) {
        if (x.v === 1 && !(nachGegnerpass(r, x.mc) && x.f === (r.wirFarbe === 'S' ? 1 : 2)))
          gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr} Arm ${arm}: „verschieden“ bei Zug ${x.mc} ohne echten Gegnerpass`);
      }
      /* Erste Unterschiede (beschreibend), aus Arm D */
      const ps = passStellen(a), mitMuster = new Set(a.musterAnkerProtokoll.map(x => x.mc));
      e.passStellen += ps.length;
      e.passStellenOhneMuster += ps.filter(mc => !mitMuster.has(mc)).length;
      if (ps.length) { e.mitGegnerpass++; e.ersterGegnerpass.push(ps[0]); }
      if (vD) { e.mitVerschieden++; e.ersteVerschieden.push(vD.mc); }
      if (kz !== null) { e.mitZug++; e.ersterZug.push(kz); }
      /* Endpunkt nur über auswertbare Paare (Regel 3) */
      if (!auswertbar(a) || !auswertbar(b)) { e.ausgefallen++; continue; }
      e.paare++;
      if (a.endstand !== b.endstand) e.mitEndstand++;
      if (a.gewonnen !== b.gewonnen) e.mitErgebnis++;
      if (a.gewonnen) e.siegeD++;
      if (b.gewonnen) e.siegeA1++;
      if (b.gewonnen && !a.gewonnen) e.d1++;
      else if (a.gewonnen && !b.gewonnen) e.d0++;
      else if (a.gewonnen) e.beideGewonnen++;
      else e.beideVerloren++;
      const d = b.endstand - a.endstand;
      e.diffs.push(d); (a.wirFarbe === 'S' ? e.diffsS : e.diffsW).push(d);
    }
    if (e.ausgefallen > AUSFALL_MAX * N) gruende.push(`Regel 3: ${GEGNER[o].name}: ${e.ausgefallen} von ${N} Paaren abgebrochen oder am Zuglimit (höchstens ${Math.floor(AUSFALL_MAX * N)})`);
    const vorhanden = Array.from({length: N}, (_, i) => i + 1).filter(nr => D.get(nr) && A.get(nr)).length;
    if (e.paare + e.ausgefallen + e.ungeprueft !== vorhanden || e.ungeprueft > 0)
      gruende.push(`Regel 1: ${GEGNER[o].name}: ${e.ungeprueft} Paare ohne Zugfolge oder Protokoll nicht geprüft (${e.paare} ausgewertet, ${e.ausgefallen} ausgefallen, ${vorhanden} vorhanden)`);
    e.abbrueche = [];
    for (let nr = 1; nr <= N; nr++) for (const [arm, m] of [['D', D], ['A1', A]]) { const r = m.get(nr); if (r && r.abgebrochen) e.abbrueche.push({nr, arm, grund: String(r.abgebrochen).slice(0, 120)}); }
    const nd = e.d1 + e.d0;
    e.mcnemar = {nd, p: binomZweiseitig(e.d1, nd), anteilA1: nd ? e.d1 / nd : NaN, ci: clopperPearson(e.d1, nd, ALPHA)};
    e.sigA1 = e.mcnemar.p < ALPHA && e.d1 > e.d0;
    e.sigD = e.mcnemar.p < ALPHA && e.d0 > e.d1;
    e.endstand = gepaart(e.diffs, ALPHA);
    e.endstandS = gepaart(e.diffsS, ALPHA);
    e.endstandW = gepaart(e.diffsW, ALPHA);
    const nz = e.diffs.filter(x => x !== 0), pos = nz.filter(x => x > 0).length;
    e.vorzeichen = {n: nz.length, positiv: pos, p: binomZweiseitig(pos, nz.length)};
    je[o] = e;
  }

  /* Selbstspiel, beschreibend; Regel 1 gilt für jeden Teil */
  let selbst;
  {
    let a = 0, b = 0, gleich = 0, partien = 0, teileDa = 0;
    for (let t = 1; t <= SELBST_TEILE; t++) {
      const j = liesJson(path.join(ordner, `m2-A1-${t}.json`));
      if (!j) { gruende.push(`Regel 1: Selbstspiel Teil ${t} fehlt`); continue; }
      teileDa++;
      const k = j.konfig || {}, soll = SEED_M2 + t - 1;
      if (k.seed !== soll) gruende.push(`Regel 1: Selbstspiel Teil ${t}: Seed ${k.seed} statt ${soll}`);
      if (!gleicheAngabe(k.A, SELBST_A)) gruende.push(`Regel 1: Selbstspiel Teil ${t}: A ${k.A} statt ${SELBST_A}`);
      if (!gleicheAngabe(k.B, SELBST_B)) gruende.push(`Regel 1: Selbstspiel Teil ${t}: B ${k.B} statt ${SELBST_B}`);
      if (k.komi !== 7.5 || k.modus !== 'standard') gruende.push(`Regel 1: Selbstspiel Teil ${t}: Komi ${k.komi}, Modus ${k.modus} statt 7,5 und standard`);
      if (k.commit !== commit) gruende.push(`Regel 1: Selbstspiel Teil ${t} trägt Commit ${k.commit}, verlangt ${commit}`);
      if (k.abgeschlossen !== true) gruende.push(`Regel 1: Selbstspiel Teil ${t}: nicht abgeschlossen`);
      const nummern = (j.partien || []).map(p => p.partie).sort((x, y) => x - y).join();
      if (nummern !== Array.from({length: SELBST_JE}, (_, i) => i + 1).join()) gruende.push(`Regel 1: Selbstspiel Teil ${t}: Partien nicht genau 1 bis ${SELBST_JE}`);
      for (const p of j.partien || []) {
        partien++;
        if (p.sieger === 'A') a++; else if (p.sieger === 'B') b++; else gleich++;
      }
    }
    selbst = {teile: teileDa, partien, siegeD: a, siegeA1: b, gleich, anteilA1: (a + b) ? b / (a + b) : NaN, ci: clopperPearson(b, a + b, 0.05)};
    if (teileDa === SELBST_TEILE && partien !== SELBST_TEILE * SELBST_JE) gruende.push(`Regel 1: Selbstspiel mit ${partien} statt ${SELBST_TEILE * SELBST_JE} Partien`);
  }

  /* Kontrolle, beschreibend: D mit Seed 241 gegen Arm D aus Lauf 1 der netzZugKontext-Messung */
  let kontrolle;
  {
    const k = liesJsonl(path.join(ordner, 'kontrolle-g.jsonl'));
    if (!k) gruende.push('Regel 1: Teil kontrolle-g fehlt');
    const arch = archivPfad ? liesJsonl(archivPfad) : null;
    if (k) {
      const nummern = k.map(r => r.nr).sort((x, y) => x - y).join();
      if (nummern !== Array.from({length: KONTROLLE_N}, (_, i) => i + 1).join()) gruende.push(`Regel 1: Kontrolle: Partien nicht genau 1 bis ${KONTROLLE_N}`);
      for (const r of k) {
        if (!gleichKi(r.ki, KI.D)) gruende.push(`Regel 1: Kontrolle Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI.D)}`);
        if (!r.abgebrochen && r.seed !== SEED_KONTROLLE * 100000 + r.nr) gruende.push(`Regel 1: Kontrolle Partie ${r.nr}: Seed ${r.seed} statt ${SEED_KONTROLLE * 100000 + r.nr}`);
      }
    }
    if (k && arch) {
      const am = new Map(arch.map(r => [r.nr, r]));
      const vergleich = k.filter(r => r.nr >= 1 && r.nr <= KONTROLLE_N).map(r => {
        const x = am.get(r.nr);
        const lesbar = !!x && !r.abgebrochen && !x.abgebrochen && Array.isArray(r.zuege) && Array.isArray(x.zuege);
        return {nr: r.nr, gleich: lesbar && JSON.stringify(x.zuege) === JSON.stringify(r.zuege) && x.endstand === r.endstand,
                ersterZug: lesbar ? ersterZug(x, r) : null,
                grund: !x ? 'nicht im Archiv' : r.abgebrochen ? 'abgebrochen: ' + String(r.abgebrochen).slice(0, 80) : !lesbar ? 'ohne Zugfolge' : null};
      });
      kontrolle = {partien: vergleich.length, gleich: vergleich.filter(v => v.gleich).length,
                   abweichend: vergleich.filter(v => !v.gleich).map(v => ({nr: v.nr, ersterZug: v.ersterZug, grund: v.grund}))};
    } else kontrolle = {fehlt: !k ? 'kontrolle-g.jsonl' : 'Archiv'};
  }

  /* Entscheidung (Nachtrag „Festlegung von Stufe 2“) */
  let urteil = null;
  if (!gruende.length) {
    const os = Object.keys(GEGNER), sA = os.filter(o => je[o].sigA1), sD = os.filter(o => je[o].sigD);
    if (sD.length) urteil = `Befund „Schalter 1 kostet Spielstärke“ (gegen ${sD.map(o => GEGNER[o].name).join(' und ')}). Der Default bleibt 0.`;
    else if (sA.length === 2) urteil = '„Schalter 1 ist stärker“ gegen beide Gegner belegt. Vorschlag: Default 1, eigene Festlegung, Hazeberry entscheidet.';
    else if (sA.length === 1) urteil = `„Schalter 1 ist stärker“ gegen ${GEGNER[sA[0]].name} belegt, gegen den anderen Gegner nicht signifikant schlechter. Vorschlag wie oben, mit dieser Einschränkung.`;
    else urteil = 'Keine Wirkung nachgewiesen; die Intervalle nennen, welche Anteile ausgeschlossen sind. Kein „wirkungslos“.';
  }
  return {gueltig: gruende.length === 0, gruende: [...new Set(gruende)], urteil, je, selbst, kontrolle, commit, bloecke: bloecke ? JSON.parse(bloecke) : null};
}

const z = (x, n = 1) => Number.isFinite(x) ? x.toFixed(n).replace('.', ',') : '–';
const pz = x => Number.isFinite(x) ? (100 * x).toFixed(1).replace('.', ',') + ' %' : '–';
const pw = p => !Number.isFinite(p) ? '–' : p < 0.0001 ? '< 0,0001' : p.toFixed(4).replace('.', ',');
const median = l => { const s = [...l].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };

function bericht(e) {
  const L = [];
  L.push('# Musteranker nach Gegnerpass · Stufe 2', '');
  L.push(`Vorabfestlegung: docs/muster-anker-pass-vorabfestlegung.md (§5, Nachtrag „Festlegung von Stufe 2“). Commit \`${e.commit}\`.`, '');
  if (!e.gueltig) {
    L.push('## KEIN URTEIL', '', 'Der Lauf ist ungültig:', '');
    for (const g of e.gruende.slice(0, 60)) L.push('- ' + g);
    if (e.gruende.length > 60) L.push(`- … und ${e.gruende.length - 60} weitere`);
    L.push('', 'Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.', '');
  } else L.push('## Urteil', '', e.urteil, '');
  L.push('## Hauptwert: gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner)', '');
  L.push('| Gegner | Paare | A1 gewinnt, D verliert | D gewinnt, A1 verliert | beide gewonnen | beide verloren | p | Anteil A1 (97,5 %-Intervall) |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${x.paare} | ${x.d1} | ${x.d0} | ${x.beideGewonnen} | ${x.beideVerloren} | ${pw(x.mcnemar.p)} | ${pz(x.mcnemar.anteilA1)} [${pz(x.mcnemar.ci[0])}; ${pz(x.mcnemar.ci[1])}] |`);
  L.push('', '## Nebenwerte (beschreibend)', '');
  L.push('| Gegner | Endstand A1 − D (Mittel, 97,5 %-t) | SD | Vorzeichentest (≠ 0: positiv/n, p) | KI Schwarz | KI Weiß | Siege D / A1 | ausgefallen |');
  L.push('|---|---|---:|---|---|---|---|---:|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${z(x.endstand.mittel, 2)} [${z(x.endstand.lo, 2)}; ${z(x.endstand.hi, 2)}] | ${z(x.endstand.sd, 1)} | ${x.vorzeichen.positiv}/${x.vorzeichen.n}, p ${pw(x.vorzeichen.p)} | ${z(x.endstandS.mittel, 2)} | ${z(x.endstandW.mittel, 2)} | ${x.siegeD} / ${x.siegeA1} | ${x.ausgefallen} |`);
  for (const [o, x] of Object.entries(e.je)) if (x.abbrueche && x.abbrueche.length)
    L.push('', `Abgebrochen gegen ${GEGNER[o].name} (fallen samt Partner heraus, Regel 3): ` + x.abbrueche.map(v => `Nr. ${v.nr} ${v.arm}: ${v.grund}`).join('; '));
  L.push('', '## Erste Unterschiede je Paar', '');
  L.push('| Gegner | mit Gegnerpass | mit „verschieden“ | mit verschiedenem Zug | mit verschiedenem Endstand | mit verschiedenem Ergebnis | erster Gegnerpass (Median) | erstes „verschieden“ (Median) | erster Zug (Median) | Passstellen ohne Musterwertung |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${x.mitGegnerpass} | ${x.mitVerschieden} | ${x.mitZug} | ${x.mitEndstand} | ${x.mitErgebnis} | ${z(median(x.ersterGegnerpass), 0)} | ${z(median(x.ersteVerschieden), 0)} | ${z(median(x.ersterZug), 0)} | ${x.passStellenOhneMuster} von ${x.passStellen} |`);
  const s = e.selbst;
  L.push('', '## Selbstspiel A1 gegen D (beschreibend)', '');
  L.push(`${s.partien} Partien aus ${s.teile} Teilen: A1 ${s.siegeA1}, D ${s.siegeD}, gleich ${s.gleich}; Siegrate A1 ${pz(s.anteilA1)} [${pz(s.ci[0])}; ${pz(s.ci[1])}] (95 %).`);
  L.push('', '## Kontrolle (beschreibend)', '');
  const k = e.kontrolle;
  L.push(k.fehlt ? `Fehlt: ${k.fehlt}.` : `D gegen GNU Go, Seed ${SEED_KONTROLLE}, Partien 1 bis ${KONTROLLE_N}, gegen Arm D aus Lauf 1 der netzZugKontext-Messung: ${k.gleich} von ${k.partien} Zug für Zug und im Endstand gleich.`
    + (k.abweichend && k.abweichend.length ? ' Abweichend: ' + k.abweichend.map(v => v.grund ? `Nr. ${v.nr} (${v.grund})` : `Nr. ${v.nr} ab Zug ${v.ersterZug}`).join(', ') + '.' : ''));
  return L.join('\n') + '\n';
}

module.exports = {bewerte, bericht, nachGegnerpass, SEED, SEED_KONTROLLE, N, GEGNER, ARME, KI, SEED_M2, SELBST_A, SELBST_B};

if (require.main === module) {
  const a = process.argv.slice(2);
  let ordner = null, commit = null, archiv = null, aus = null;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--commit') commit = a[++i];
    else if (a[i] === '--archiv') archiv = a[++i];
    else if (a[i] === '--aus') aus = a[++i];
    else if (!ordner) ordner = a[i];
    else { console.error('Unbekannte Angabe ' + a[i]); process.exit(2); }
  }
  if (!ordner || !/^[0-9a-f]{40}$/.test(commit || '')) { console.error('Aufruf: muster-anker-stufe2.js <ordner> --commit <40 Hex> [--archiv datei] [--aus ordner]'); process.exit(2); }
  const e = bewerte(ordner, commit, archiv);
  const md = bericht(e);
  if (aus) {
    fs.mkdirSync(aus, {recursive: true});
    fs.writeFileSync(path.join(aus, 'bericht.md'), md);
    fs.writeFileSync(path.join(aus, 'ergebnis.json'), JSON.stringify(e, null, 1) + '\n');
  }
  process.stdout.write(md);
  process.exit(e.gueltig ? 0 : 1);
}
