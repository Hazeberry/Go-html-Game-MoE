#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Bericht der netzTopSchutz-Messung, vorab festgelegt in docs/netz-top-schutz-vorabfestlegung.md §4 und §6.

   Liest aus <ordner> die Teile, wie sie der Workflow netz-top-schutz.yml ablegt:
     g-<Arm>-<von>.jsonl, f-<Arm>-<von>.jsonl   Partien von gnugo-duell.js mit --netz-protokoll (Arme D, TS)
     m2-TS-<teil>.json                           Selbstspiel TS gegen D (ab-harness.js --json --netz-protokoll)
     meta-<teil>.json                            Kennung je Teil (netz-zugkontext/meta.js): Commit und Engine-Blöcke

   Gültigkeit (§6), nur zwei Zustände; ungültig heißt KEIN URTEIL und Exit 1:
     1. Teile vollständig, je Nummer genau einmal, Seed, --ki, Vorgabe, Komi, Gegner und Commit wie festgelegt,
        Zugfolge und Protokoll (mit s) vorhanden, Endstand, Zugzahl und gewonnen stimmig; Selbstspiel ebenso;
     2. Probe: Zugfolgen von D und TS gleich bis zum ersten Schutzfall (s > 0), Paare ohne Schutzfall ganz gleich,
        Protokolle beider Arme bis einschließlich zum ersten Schutzfall gleich (samt s; Nachtrag 2: danach kann s
        abweichen, bevor ein Zug abweicht, weil die Bewertung Zufall enthält und die Suche ab dem Schutzfall verschieden
        viele Zufallszahlen verbraucht);
     3. höchstens 5 % der Paare eines Gegners abgebrochen oder am Zuglimit.
     kontrolle-g.jsonl                           Kontrolle: D gegen GNU Go, Seed 241, Partien 1 bis 20
   Kontrolle (beschreibend): gegen Arm D von netz-zugkontext Lauf 1 (--archiv, dort Teil g-D-1).

   Hauptwert (§4): gepaarte Siegbilanz je Gegner, exakter McNemar, alpha 0,025 je Gegner, Clopper-Pearson 97,5 %.

   Aufruf:  node auswertung/netz-top-schutz/bericht.js <ordner> --commit <40 Hex> [--archiv g-D-1.jsonl] [--aus ordner]
   Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const {gepaart, clopperPearson} = require('../kandidaten-orakel/haupt-bericht.js');

const SEED = 243, SEED_KONTROLLE = 241, N = 480, MAX_ZUEGE = 600, ALPHA = 0.025, AUSFALL_MAX = 0.05, KONTROLLE_BIS = 20;
const GEGNER = {g: {name: 'GNU Go', teile: 16, je: 30}, f: {name: 'Fuego', teile: 8, je: 60}};
const ARME = ['D', 'TS'];
const KI = {D: {mctsFixedSims: 120, resignEnabled: 0}, TS: {mctsFixedSims: 120, resignEnabled: 0, netzTopSchutz: 1}};
const SELBST_TEILE = 12, SELBST_JE = 30, SEED_M2 = 20263001;
/* Selbstspiel: A ist D, B ist TS (selbstspiel-spielen.sh mit arme-ts.sh, OHNE_AUFGABE=1); Vergleich als Menge k=v */
const SELBST_A = 'mctsFixedSims=120,resignEnabled=0', SELBST_B = 'mctsFixedSims=120,netzTopSchutz=1,resignEnabled=0';
const gleicheAngabe = (a, b) => String(a || '').split(',').filter(Boolean).sort().join() === String(b || '').split(',').filter(Boolean).sort().join();

const liesJsonl = d => {
  if (!fs.existsSync(d)) return null;
  const roh = fs.readFileSync(d);
  return (/\.gz$/.test(d) ? zlib.gunzipSync(roh) : roh).toString('utf8').split('\n').filter(z => z.trim()).map(z => JSON.parse(z));
};
const liesJson = d => fs.existsSync(d) ? JSON.parse(fs.readFileSync(d, 'utf8')) : null;
const vonListe = o => Array.from({length: GEGNER[o].teile}, (_, k) => 1 + k * GEGNER[o].je);
const gleichKi = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b || {}).sort());
const auswertbar = r => !!r && !r.abgebrochen && Number.isFinite(r.endstand) && r.zuegeAnzahl < MAX_ZUEGE;
const ersterZug = (a, b) => {
  const n = Math.min(a.zuege.length, b.zuege.length);
  for (let i = 0; i < n; i++) if (a.zuege[i] !== b.zuege[i]) return i;
  return a.zuege.length === b.zuege.length ? null : n;
};
const eintrag = e => `${e.mc}/${e.f}/${e.v}/${e.zk}/${e.s}`;
const sGueltig = e => Number.isInteger(e.s) && e.s >= 0;

/* exakter zweiseitiger Binomialtest gegen 1/2 (McNemar über die diskordanten Paare, Vorzeichentest) */
function binomZweiseitig(k, n) {
  if (!n) return 1;
  const m = Math.min(k, n - k);
  let lnC = 0, s = 0;
  for (let i = 0; i <= m; i++) { if (i > 0) lnC += Math.log((n - i + 1) / i); s += Math.exp(lnC - n * Math.LN2); }
  return Math.min(1, 2 * s);
}

function bewerte(ordner, commit, archivPfad) {
  const gruende = [], daten = {};

  /* 1. Teile, Nummern, Seed, --ki, Vorgabe, Komi, Gegner, Protokoll, Ergebnisfelder */
  for (const o of Object.keys(GEGNER)) for (const a of ARME) {
    const wer = `${GEGNER[o].name} Arm ${a}`, alle = [];
    for (const von of vonListe(o)) {
      const d = liesJsonl(path.join(ordner, `${o}-${a}-${von}.jsonl`));
      if (!d) { gruende.push(`Regel 1: Teil ${o}-${a}-${von} fehlt`); continue; }
      alle.push(...d);
    }
    const m = new Map();
    for (const r of alle) {
      if (m.has(r.nr)) gruende.push(`Regel 1: ${wer}: Partie ${r.nr} doppelt`);
      m.set(r.nr, r);
      /* Abgebrochen (gnugo-duell.js schreibt dann nur {nr, stufe, ki, abgebrochen}): zählt unter Regel 3 als
         ausgefallen, samt Partner. Geprüft werden nur Nummer und Arm. */
      if (r.abgebrochen) {
        if (!gleichKi(r.ki, KI[a])) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI[a])}`);
        continue;
      }
      if (r.seed !== SEED * 100000 + r.nr) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: Seed ${r.seed} statt ${SEED * 100000 + r.nr}`);
      if (!gleichKi(r.ki, KI[a])) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI[a])}`);
      if (r.wirFarbe !== (r.nr % 2 === 0 ? 'S' : 'W')) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: Farbe passt nicht zur Nummer`);
      if (r.vorgabe !== 0 || r.komi !== 7.5) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: Vorgabe ${r.vorgabe}, Komi ${r.komi} statt 0 und 7,5`);
      if (o === 'f' ? !(r.gegner && r.gegner.name === 'fuego' && r.gegner.spiele === 100) : !!r.gegner)
        gruende.push(`Regel 1: ${wer} Partie ${r.nr}: falscher Gegner`);
      if (!Array.isArray(r.netzProtokoll)) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: kein Netzprotokoll`);
      else if (!r.netzProtokoll.every(sGueltig)) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: Netzprotokoll ohne gültiges s`);
      if (!Array.isArray(r.zuege)) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: keine Zugfolge`);
      else if (r.zuegeAnzahl !== r.zuege.length) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: zuegeAnzahl ${r.zuegeAnzahl} passt nicht zur Zugfolge (${r.zuege.length})`);
      /* Ergebnisfelder wie auswertung/muster-anker-stufe2.js: ohne Aufgabe und mit Komi 7,5 gilt unter dem Zuglimit
         gewonnen === (endstand > 0); am Zuglimit ist gewonnen null. */
      if (!Number.isFinite(r.endstand)) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: kein Endstand`);
      else if (r.aufgabe != null) gruende.push(`Regel 1: ${wer} Partie ${r.nr}: Aufgabe ${r.aufgabe}, obwohl beide Seiten nicht aufgeben`);
      else if (r.zuegeAnzahl < MAX_ZUEGE ? r.gewonnen !== (r.endstand > 0) : r.gewonnen !== null)
        gruende.push(`Regel 1: ${wer} Partie ${r.nr}: gewonnen ${JSON.stringify(r.gewonnen)} passt nicht zu Endstand ${r.endstand} und ${r.zuegeAnzahl} Zügen`);
    }
    const fehlt = []; for (let nr = 1; nr <= N; nr++) if (!m.has(nr)) fehlt.push(nr);
    if (fehlt.length) gruende.push(`Regel 1: ${wer}: ${fehlt.length} von ${N} Partien fehlen`);
    for (const nr of m.keys()) if (!(nr >= 1 && nr <= N)) gruende.push(`Regel 1: ${wer}: Partie ${nr} außerhalb 1 bis ${N}`);
    daten[o + a] = m;
  }

  /* 1. Kennung je Teil: Commit und Engine-Blöcke */
  const teile = [];
  for (const o of Object.keys(GEGNER)) for (const a of ARME) for (const von of vonListe(o)) teile.push(`${o}-${a}-${von}`);
  for (let t = 1; t <= SELBST_TEILE; t++) teile.push(`m2-TS-${t}`);
  teile.push('kontrolle-g');
  let bloecke = null;
  for (const t of teile) {
    const k = liesJson(path.join(ordner, `meta-${t}.json`));
    if (!k) { gruende.push(`Regel 1: Kennung meta-${t}.json fehlt`); continue; }
    if (k.commit !== commit) gruende.push(`Regel 1: Teil ${t} trägt Commit ${k.commit}, verlangt ${commit}`);
    const b = JSON.stringify(k.bloecke);
    if (bloecke === null) bloecke = b;
    else if (b !== bloecke) gruende.push(`Regel 1: Teil ${t}: andere Engine-Blöcke als die übrigen Teile`);
  }

  /* 2. und 3. je Gegner und Paar */
  const je = {};
  for (const o of Object.keys(GEGNER)) {
    const D = daten[o + 'D'], T = daten[o + 'TS'];
    const e = {paare: 0, ausgefallen: 0, abgebrochen: 0, ungeprueft: 0, d1: 0, d0: 0, beideGewonnen: 0, beideVerloren: 0, diffs: [], diffsS: [], diffsW: [],
               siegeD: 0, siegeTS: 0, mitSchutzfall: 0, mitZug: 0, mitEndstand: 0, mitErgebnis: 0, ersterSchutzfall: [], ersterZug: [],
               aufrufe: {D: 0, TS: 0}, schutzfaelle: {D: 0, TS: 0}, sVerteilung: {D: {}, TS: {}}};
    for (let nr = 1; nr <= N; nr++) {
      const a = D.get(nr), b = T.get(nr);
      if (!a || !b) continue;                                     /* fehlt: Regel 1 */
      if (a.abgebrochen || b.abgebrochen) { e.ausgefallen++; e.abgebrochen++; continue; }   /* Regel 3, samt Partner */
      if (!Array.isArray(a.zuege) || !Array.isArray(b.zuege) || !Array.isArray(a.netzProtokoll) || !Array.isArray(b.netzProtokoll)) { e.ungeprueft++; continue; }
      const kz = ersterZug(a, b);
      const sD = a.netzProtokoll.find(x => x.s > 0);
      /* Probe (Regel 2) */
      const bis = kz === null ? Infinity : kz;
      /* Protokolle gleich bis einschließlich zum ersten Schutzfall (Nachtrag 2), höchstens bis zum ersten verschiedenen Zug.
         Vorher sind beide Arme in jedem Zustand gleich (Brett, Zufallsstrom, Baum); ein früherer Schutzfall nur in TS fällt
         hier auf, weil sein Eintrag dann vor der Grenze liegt. */
      const grenze = sD ? Math.min(sD.mc, bis) : bis;
      const pa = a.netzProtokoll.filter(x => x.mc <= grenze).map(eintrag).join(), pb = b.netzProtokoll.filter(x => x.mc <= grenze).map(eintrag).join();
      if (pa !== pb) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: Protokolle von D und TS unterscheiden sich bis zum ersten Schutzfall`);
      if (kz !== null && !(sD && sD.mc <= kz)) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: Zugfolgen unterscheiden sich ab Zug ${kz} ohne vorherigen Schutzfall`);
      if (kz === null && a.endstand !== b.endstand) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: gleiche Zugfolge, verschiedener Endstand`);
      /* Häufigkeit (beschreibend) */
      for (const [r, arm] of [[a, 'D'], [b, 'TS']]) for (const x of r.netzProtokoll) {
        e.aufrufe[arm]++;
        if (x.s > 0) { e.schutzfaelle[arm]++; e.sVerteilung[arm][x.s] = (e.sVerteilung[arm][x.s] || 0) + 1; }
      }
      if (sD) { e.mitSchutzfall++; e.ersterSchutzfall.push(sD.mc); }
      if (kz !== null) { e.mitZug++; e.ersterZug.push(kz); }
      /* Endpunkt nur über auswertbare Paare (Regel 3) */
      if (!auswertbar(a) || !auswertbar(b)) { e.ausgefallen++; continue; }
      e.paare++;
      if (a.endstand !== b.endstand) e.mitEndstand++;
      if (a.gewonnen !== b.gewonnen) e.mitErgebnis++;
      if (a.gewonnen) e.siegeD++;
      if (b.gewonnen) e.siegeTS++;
      if (b.gewonnen && !a.gewonnen) e.d1++;
      else if (a.gewonnen && !b.gewonnen) e.d0++;
      else if (a.gewonnen) e.beideGewonnen++;
      else e.beideVerloren++;
      const d = b.endstand - a.endstand;
      e.diffs.push(d); (a.wirFarbe === 'S' ? e.diffsS : e.diffsW).push(d);
    }
    if (e.ausgefallen > AUSFALL_MAX * N) gruende.push(`Regel 3: ${GEGNER[o].name}: ${e.ausgefallen} von ${N} Paaren abgebrochen oder am Zuglimit (höchstens ${Math.floor(AUSFALL_MAX * N)})`);
    const vorhanden = Array.from({length: N}, (_, i) => i + 1).filter(nr => D.get(nr) && T.get(nr)).length;
    if (e.paare + e.ausgefallen + e.ungeprueft !== vorhanden || e.ungeprueft > 0)
      gruende.push(`Regel 1: ${GEGNER[o].name}: ${e.ungeprueft} Paare ohne Zugfolge oder Protokoll nicht geprüft (${e.paare} ausgewertet, ${e.ausgefallen} ausgefallen, ${vorhanden} vorhanden)`);
    e.abbrueche = [];
    for (let nr = 1; nr <= N; nr++) for (const [arm, m] of [['D', D], ['TS', T]]) { const r = m.get(nr); if (r && r.abgebrochen) e.abbrueche.push({nr, arm, grund: String(r.abgebrochen).slice(0, 120)}); }
    const nd = e.d1 + e.d0;
    e.mcnemar = {nd, p: binomZweiseitig(e.d1, nd), anteilTS: nd ? e.d1 / nd : NaN, ci: clopperPearson(e.d1, nd, ALPHA)};
    e.sigTS = e.mcnemar.p < ALPHA && e.d1 > e.d0;
    e.sigD = e.mcnemar.p < ALPHA && e.d0 > e.d1;
    e.endstand = gepaart(e.diffs, ALPHA);
    e.endstandS = gepaart(e.diffsS, ALPHA);
    e.endstandW = gepaart(e.diffsW, ALPHA);
    const nz = e.diffs.filter(x => x !== 0), pos = nz.filter(x => x > 0).length;
    e.vorzeichen = {n: nz.length, positiv: pos, p: binomZweiseitig(pos, nz.length)};
    je[o] = e;
  }

  /* Selbstspiel, beschreibend (Regel 1 gilt auch hier) */
  let selbst;
  {
    let a = 0, b = 0, gleich = 0, partien = 0, mitS = 0, teileDa = 0;
    for (let t = 1; t <= SELBST_TEILE; t++) {
      const j = liesJson(path.join(ordner, `m2-TS-${t}.json`));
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
        if (!Array.isArray(p.netzProtokoll)) gruende.push(`Regel 1: Selbstspiel Teil ${t} Partie ${p.partie}: kein Netzprotokoll`);
        else if (p.netzProtokoll.some(x => x.s > 0)) mitS++;
      }
    }
    selbst = {teile: teileDa, partien, siegeD: a, siegeTS: b, gleich, mitSchutzfall: mitS, anteilTS: (a + b) ? b / (a + b) : NaN,
              ci: clopperPearson(b, a + b, 0.05)};
    if (teileDa === SELBST_TEILE && partien !== SELBST_TEILE * SELBST_JE) gruende.push(`Regel 1: Selbstspiel mit ${partien} statt ${SELBST_TEILE * SELBST_JE} Partien`);
  }

  /* Kontrolle, beschreibend; ihr Fehlen und falscher Seed oder Arm fallen unter Regel 1 */
  let kontrolle;
  {
    const arch = archivPfad ? liesJsonl(archivPfad) : null;
    const eigen = liesJsonl(path.join(ordner, 'kontrolle-g.jsonl'));
    if (!eigen) { gruende.push('Regel 1: Teil kontrolle-g fehlt'); kontrolle = {fehlt: 'kontrolle-g.jsonl'}; }
    else {
      const nummern = eigen.map(r => r.nr).sort((x, y) => x - y).join();
      if (nummern !== Array.from({length: KONTROLLE_BIS}, (_, i) => i + 1).join()) gruende.push(`Regel 1: Kontrolle: Partien nicht genau 1 bis ${KONTROLLE_BIS}`);
      for (const r of eigen) {
        if (!gleichKi(r.ki, KI.D)) gruende.push(`Regel 1: Kontrolle Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI.D)}`);
        if (!r.abgebrochen && r.seed !== SEED_KONTROLLE * 100000 + r.nr) gruende.push(`Regel 1: Kontrolle Partie ${r.nr}: Seed ${r.seed} statt ${SEED_KONTROLLE * 100000 + r.nr}`);
      }
      if (!arch) kontrolle = {fehlt: 'Archiv'};
      else {
        const am = new Map(arch.map(r => [r.nr, r]));
        const vergleich = eigen.filter(r => r.nr >= 1 && r.nr <= KONTROLLE_BIS).map(r => {
          const x = am.get(r.nr);
          const lesbar = !!x && !r.abgebrochen && !x.abgebrochen && Array.isArray(r.zuege) && Array.isArray(x.zuege);
          return {nr: r.nr, gleich: lesbar && JSON.stringify(x.zuege) === JSON.stringify(r.zuege) && x.endstand === r.endstand,
                  ersterZug: lesbar ? ersterZug(x, r) : null,
                  grund: !x ? 'nicht im Archiv' : (r.abgebrochen || x.abgebrochen) ? 'abgebrochen' : !lesbar ? 'ohne Zugfolge' : null};
        });
        kontrolle = {partien: vergleich.length, gleich: vergleich.filter(v => v.gleich).length,
                     abweichend: vergleich.filter(v => !v.gleich).map(v => ({nr: v.nr, ersterZug: v.ersterZug, grund: v.grund}))};
      }
    }
  }

  /* Entscheidung (§4) */
  let urteil = null;
  if (!gruende.length) {
    const os = Object.keys(GEGNER), sT = os.filter(o => je[o].sigTS), sD = os.filter(o => je[o].sigD);
    if (sD.length) urteil = `„Schutz kostet Spielstärke“ (gegen ${sD.map(o => GEGNER[o].name).join(' und ')}). Default bleibt 0; die Zusage in Code-Kommentar und docs/endspiel-netz.md wird richtiggestellt.`;
    else if (sT.length) urteil = `„Schutz ist stärker“ belegt (gegen ${sT.map(o => GEGNER[o].name).join(' und ')}). Vorschlag: Default 1 (eigener PR, Hazeberry entscheidet).`;
    else urteil = 'Keine Wirkung nachgewiesen; die Intervalle nennen, welche Anteile ausgeschlossen sind. Kein „wirkungslos“. Default nach §9 Punkt 1.';
  }
  return {gueltig: gruende.length === 0, gruende: [...new Set(gruende)], urteil, je, selbst, kontrolle, commit, bloecke: bloecke ? JSON.parse(bloecke) : null};
}

const z = (x, n = 1) => Number.isFinite(x) ? x.toFixed(n).replace('.', ',') : '–';
const pz = x => Number.isFinite(x) ? (100 * x).toFixed(1).replace('.', ',') + ' %' : '–';
const pw = p => !Number.isFinite(p) ? '–' : p < 0.0001 ? '< 0,0001' : p.toFixed(4).replace('.', ',');
const median = l => { const s = [...l].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const vert = v => Object.keys(v).sort((a, b) => a - b).map(k => `s=${k}: ${v[k]}`).join(', ') || '–';

function bericht(e) {
  const L = [];
  L.push('# netzTopSchutz: Bericht', '');
  L.push(`Vorabfestlegung: docs/netz-top-schutz-vorabfestlegung.md. Commit \`${e.commit}\`.`, '');
  if (!e.gueltig) {
    L.push('## KEIN URTEIL', '', 'Der Lauf ist ungültig (§6):', '');
    for (const g of e.gruende.slice(0, 60)) L.push('- ' + g);
    if (e.gruende.length > 60) L.push(`- … und ${e.gruende.length - 60} weitere`);
    L.push('', 'Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.', '');
  } else L.push('## Urteil', '', e.urteil, '');
  L.push('## Hauptwert: gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner)', '');
  L.push('| Gegner | Paare | TS gewinnt, D verliert | D gewinnt, TS verliert | beide gewonnen | beide verloren | p | Anteil TS (97,5 %-Intervall) |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${x.paare} | ${x.d1} | ${x.d0} | ${x.beideGewonnen} | ${x.beideVerloren} | ${pw(x.mcnemar.p)} | ${pz(x.mcnemar.anteilTS)} [${pz(x.mcnemar.ci[0])}; ${pz(x.mcnemar.ci[1])}] |`);
  L.push('', '## Nebenwerte (beschreibend)', '');
  L.push('| Gegner | Endstand TS − D (Mittel, 97,5 %-t) | SD | Vorzeichentest (≠ 0: positiv/n, p) | KI Schwarz | KI Weiß | Siege D / TS | ausgefallen |');
  L.push('|---|---|---:|---|---|---|---|---:|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${z(x.endstand.mittel, 2)} [${z(x.endstand.lo, 2)}; ${z(x.endstand.hi, 2)}] | ${z(x.endstand.sd, 1)} | ${x.vorzeichen.positiv}/${x.vorzeichen.n}, p ${pw(x.vorzeichen.p)} | ${z(x.endstandS.mittel, 2)} | ${z(x.endstandW.mittel, 2)} | ${x.siegeD} / ${x.siegeTS} | ${x.ausgefallen} |`);
  for (const [o, x] of Object.entries(e.je)) if (x.abbrueche && x.abbrueche.length)
    L.push('', `Abgebrochen gegen ${GEGNER[o].name} (fallen samt Partner heraus, Regel 3): ` + x.abbrueche.map(v => `Nr. ${v.nr} ${v.arm}: ${v.grund}`).join('; '));
  L.push('', '## Häufigkeit des Schutzfalls', '');
  L.push('| Gegner | Netzaufrufe D / TS | Schutzfälle D / TS | Anteil D | s in D | Paare mit Schutzfall | mit verschiedenem Zug | mit verschiedenem Endstand | mit verschiedenem Ergebnis | erster Schutzfall (Median) | erster Zug (Median) |');
  L.push('|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${x.aufrufe.D} / ${x.aufrufe.TS} | ${x.schutzfaelle.D} / ${x.schutzfaelle.TS} | ${pz(x.aufrufe.D ? x.schutzfaelle.D / x.aufrufe.D : NaN)} | ${vert(x.sVerteilung.D)} | ${x.mitSchutzfall} | ${x.mitZug} | ${x.mitEndstand} | ${x.mitErgebnis} | ${z(median(x.ersterSchutzfall), 0)} | ${z(median(x.ersterZug), 0)} |`);
  const s = e.selbst;
  L.push('', '## Selbstspiel TS gegen D (beschreibend)', '');
  L.push(`${s.partien} Partien aus ${s.teile} Teilen: TS ${s.siegeTS}, D ${s.siegeD}, gleich ${s.gleich}; Siegrate TS ${pz(s.anteilTS)} [${pz(s.ci[0])}; ${pz(s.ci[1])}] (95 %). Partien mit Schutzfall: ${s.mitSchutzfall}.`);
  L.push('', '## Kontrolle (beschreibend)', '');
  const k = e.kontrolle;
  L.push(k.fehlt ? `Fehlt: ${k.fehlt}.` : `D gegen GNU Go, Seed ${SEED_KONTROLLE}, Partien 1 bis ${KONTROLLE_BIS}, gegen Arm D von netz-zugkontext Lauf 1: ${k.gleich} von ${k.partien} Zug für Zug und im Endstand gleich.`
    + (k.abweichend && k.abweichend.length ? ' Abweichend: ' + k.abweichend.map(v => v.grund ? `Nr. ${v.nr} (${v.grund})` : `Nr. ${v.nr} ab Zug ${v.ersterZug}`).join(', ') + '.' : ''));
  return L.join('\n') + '\n';
}

module.exports = {bewerte, bericht, binomZweiseitig, ersterZug, SEED, SEED_KONTROLLE, N, GEGNER, ARME, KI, SEED_M2, SELBST_A, SELBST_B};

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
  if (!ordner || !/^[0-9a-f]{40}$/.test(commit || '')) { console.error('Aufruf: bericht.js <ordner> --commit <40 Hex> [--archiv datei] [--aus ordner]'); process.exit(2); }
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
