#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Bericht der netzZugKontext-Messung, vorab festgelegt in docs/netz-zugkontext-messung-vorabfestlegung.md §5 bis §7.

   Liest aus <ordner> die Teile, wie sie der Workflow netz-zugkontext.yml ablegt:
     g-<Arm>-<von>.jsonl, f-<Arm>-<von>.jsonl   Partien von gnugo-duell.js mit --netz-protokoll (Arme D, Z0)
     m2-Z0-<teil>.json                           Selbstspiel Z0 gegen D (ab-harness.js --json --netz-protokoll)
     kontrolle-g.jsonl                           Z0 gegen GNU Go, Seed 226, Partien 1 bis 20
     meta-<teil>.json                            Kennung je Teil (meta.js): Commit und Engine-Blöcke

   Gültigkeit (§7), nur zwei Zustände; ungültig heißt KEIN URTEIL und Exit 1:
     1. Teile vollständig, je Nummer genau einmal, Seed, --ki und Commit wie festgelegt, Protokoll vorhanden und
        mit zugKontext;
     2. Probe: Zugfolgen von D und Z0 gleich bis zum ersten tatsächlichen Eingabeunterschied, Paare ohne Unterschied
        ganz gleich, Protokolle beider Arme bis zum ersten verschiedenen Zug gleich;
     3. kein tatsächlicher Eingabeunterschied außerhalb einer Gelegenheit;
     4. höchstens 5 % der Paare eines Gegners abgebrochen oder am Zuglimit.

   Hauptwert (§5): gepaarte Siegbilanz je Gegner, exakter McNemar, alpha 0,025 je Gegner, Clopper-Pearson 97,5 %.

   Aufruf:  node auswertung/netz-zugkontext/bericht.js <ordner> --commit <40 Hex> [--archiv g-D.jsonl.gz] [--aus ordner] */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const {gepaart, clopperPearson} = require('../kandidaten-orakel/haupt-bericht.js');

const SEED = 241, SEED_KONTROLLE = 226, N = 480, NETZ_AB = 80, MAX_ZUEGE = 600, ALPHA = 0.025, AUSFALL_MAX = 0.05;
const GEGNER = {g: {name: 'GNU Go', teile: 16, je: 30}, f: {name: 'Fuego', teile: 8, je: 60}};
const ARME = ['D', 'Z0'];
const KI = {D: {mctsFixedSims: 120, resignEnabled: 0}, Z0: {mctsFixedSims: 120, resignEnabled: 0, netzZugKontext: 0}};
const SELBST_TEILE = 12, SELBST_JE = 30, SEED_M2 = 20262801;
/* Selbstspiel: A ist D, B ist Z0 (selbstspiel-spielen.sh mit arme-z.sh, OHNE_AUFGABE=1); Vergleich als Menge k=v */
const SELBST_A = 'mctsFixedSims=120,resignEnabled=0', SELBST_B = 'mctsFixedSims=120,netzZugKontext=0,resignEnabled=0';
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

/* Gelegenheit (§2): Zug ab 80, KI am Zug, Gegner hat unmittelbar vorher gepasst */
const gelegenheit = (r, mc) => mc >= NETZ_AB && mc < r.zuege.length && farbeAmZug(r, mc) === r.wirFarbe && istPass(r.zuege[mc - 1]);
const gelegenheiten = r => { const s = []; for (let mc = NETZ_AB; mc < r.zuege.length; mc++) if (gelegenheit(r, mc)) s.push(mc); return s; };
const auswertbar = r => !!r && !r.abgebrochen && Number.isFinite(r.endstand) && r.zuegeAnzahl < MAX_ZUEGE;
const ersterZug = (a, b) => {
  const n = Math.min(a.zuege.length, b.zuege.length);
  for (let i = 0; i < n; i++) if (a.zuege[i] !== b.zuege[i]) return i;
  return a.zuege.length === b.zuege.length ? null : n;
};
const eintrag = e => `${e.mc}/${e.f}/${e.v}/${e.zk}`;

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

  /* 1. Teile, Nummern, Seed, --ki, Protokoll */
  for (const o of Object.keys(GEGNER)) for (const a of ARME) {
    const alle = [];
    for (const von of vonListe(o)) {
      const d = liesJsonl(path.join(ordner, `${o}-${a}-${von}.jsonl`));
      if (!d) { gruende.push(`Regel 1: Teil ${o}-${a}-${von} fehlt`); continue; }
      alle.push(...d);
    }
    const m = new Map();
    for (const r of alle) {
      if (m.has(r.nr)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a}: Partie ${r.nr} doppelt`);
      m.set(r.nr, r);
      /* Abgebrochene Partie (gnugo-duell.js schreibt dann nur {nr, stufe, ki, abgebrochen}): Sie zählt unter Regel 4
         als ausgefallen, samt Partner. Geprüft werden hier nur Nummer und Arm (--ki). */
      if (r.abgebrochen) {
        if (!gleichKi(r.ki, KI[a])) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI[a])}`);
        continue;
      }
      if (r.seed !== SEED * 100000 + r.nr) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: Seed ${r.seed} statt ${SEED * 100000 + r.nr}`);
      if (!gleichKi(r.ki, KI[a])) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI[a])}`);
      if (r.wirFarbe !== (r.nr % 2 === 0 ? 'S' : 'W')) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: Farbe passt nicht zur Nummer`);
      if (!Array.isArray(r.netzProtokoll)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: kein Netzprotokoll`);
      if (!Array.isArray(r.zuege)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: keine Zugfolge`);
      else if (r.netzProtokoll.some(e => e.zk !== 1)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a} Partie ${r.nr}: Netzprotokoll ohne zugKontext`);
    }
    const fehlt = []; for (let nr = 1; nr <= N; nr++) if (!m.has(nr)) fehlt.push(nr);
    if (fehlt.length) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a}: ${fehlt.length} von ${N} Partien fehlen`);
    for (const nr of m.keys()) if (!(nr >= 1 && nr <= N)) gruende.push(`Regel 1: ${GEGNER[o].name} Arm ${a}: Partie ${nr} außerhalb 1 bis ${N}`);
    daten[o + a] = m;
  }

  /* 1. Kennung je Teil: Commit und Engine-Blöcke */
  const teile = [];
  for (const o of Object.keys(GEGNER)) for (const a of ARME) for (const von of vonListe(o)) teile.push(`${o}-${a}-${von}`);
  for (let t = 1; t <= SELBST_TEILE; t++) teile.push(`m2-Z0-${t}`);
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

  /* 2. bis 4. je Gegner und Paar */
  const je = {};
  for (const o of Object.keys(GEGNER)) {
    const D = daten[o + 'D'], Z = daten[o + 'Z0'];
    const e = {paare: 0, ausgefallen: 0, abgebrochen: 0, ungeprueft: 0, d1: 0, d0: 0, beideGewonnen: 0, beideVerloren: 0, diffs: [], diffsS: [], diffsW: [],
               siegeD: 0, siegeZ0: 0, mitGelegenheit: 0, mitEingabe: 0, mitZug: 0, mitEndstand: 0, mitErgebnis: 0,
               gelegenheiten: 0, gelegenheitenOhneNetz: 0, ersteEingabe: [], ersterZug: []};
    for (let nr = 1; nr <= N; nr++) {
      const a = D.get(nr), b = Z.get(nr);
      if (!a || !b) continue;                                     /* fehlt: Regel 1 */
      if (a.abgebrochen || b.abgebrochen) { e.ausgefallen++; e.abgebrochen++; continue; }   /* Regel 4, samt Partner */
      /* Unvollständiger Datensatz: schon unter Regel 1 gemeldet; hier nicht still übergehen, sondern als nicht geprüft zählen */
      if (!Array.isArray(a.zuege) || !Array.isArray(b.zuege) || !Array.isArray(a.netzProtokoll) || !Array.isArray(b.netzProtokoll)) { e.ungeprueft++; continue; }
      const kz = ersterZug(a, b);
      const eD = a.netzProtokoll.find(x => x.v === 1), eZ = b.netzProtokoll.find(x => x.v === 1);
      /* Probe (Regel 2) */
      const bis = kz === null ? Infinity : kz;
      const pa = a.netzProtokoll.filter(x => x.mc <= bis).map(eintrag).join(), pb = b.netzProtokoll.filter(x => x.mc <= bis).map(eintrag).join();
      if (pa !== pb) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: Protokolle von D und Z0 unterscheiden sich vor dem ersten verschiedenen Zug`);
      if (kz !== null && !(eD && eD.mc <= kz)) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: Zugfolgen unterscheiden sich ab Zug ${kz} ohne vorherigen Eingabeunterschied`);
      if (kz === null && a.endstand !== b.endstand) gruende.push(`Regel 2: ${GEGNER[o].name} Partie ${nr}: gleiche Zugfolge, verschiedener Endstand`);
      /* Regel 3: Unterschied nur an Gelegenheiten */
      for (const [r, arm] of [[a, 'D'], [b, 'Z0']]) for (const x of r.netzProtokoll) {
        if (x.v === 1 && !(gelegenheit(r, x.mc) && x.f === (r.wirFarbe === 'S' ? 1 : 2)))
          gruende.push(`Regel 3: ${GEGNER[o].name} Partie ${nr} Arm ${arm}: Eingabeunterschied bei Zug ${x.mc} ohne Gelegenheit`);
      }
      /* Protokoll der ersten Unterschiede (beschreibend) */
      const gel = gelegenheiten(a), mitNetz = new Set(a.netzProtokoll.map(x => x.mc));
      e.gelegenheiten += gel.length;
      e.gelegenheitenOhneNetz += gel.filter(mc => !mitNetz.has(mc)).length;
      if (gel.length) e.mitGelegenheit++;
      if (eD) { e.mitEingabe++; e.ersteEingabe.push(eD.mc); }
      if (kz !== null) { e.mitZug++; e.ersterZug.push(kz); }
      /* Endpunkt nur über auswertbare Paare (Regel 4) */
      if (!auswertbar(a) || !auswertbar(b)) { e.ausgefallen++; continue; }
      e.paare++;
      if (a.endstand !== b.endstand) e.mitEndstand++;
      if (a.gewonnen !== b.gewonnen) e.mitErgebnis++;
      if (a.gewonnen) e.siegeD++;
      if (b.gewonnen) e.siegeZ0++;
      if (a.gewonnen && !b.gewonnen) e.d1++;
      else if (!a.gewonnen && b.gewonnen) e.d0++;
      else if (a.gewonnen) e.beideGewonnen++;
      else e.beideVerloren++;
      const d = a.endstand - b.endstand;
      e.diffs.push(d); (a.wirFarbe === 'S' ? e.diffsS : e.diffsW).push(d);
    }
    if (e.ausgefallen > AUSFALL_MAX * N) gruende.push(`Regel 4: ${GEGNER[o].name}: ${e.ausgefallen} von ${N} Paaren abgebrochen oder am Zuglimit (höchstens ${Math.floor(AUSFALL_MAX * N)})`);
    /* Jedes Paar ist ausgewertet, ausgefallen oder fehlt (Regel 1); nichts fällt still heraus. */
    const vorhanden = Array.from({length: N}, (_, i) => i + 1).filter(nr => D.get(nr) && Z.get(nr)).length;
    if (e.paare + e.ausgefallen + e.ungeprueft !== vorhanden || e.ungeprueft > 0)
      gruende.push(`Regel 1: ${GEGNER[o].name}: ${e.ungeprueft} Paare ohne Zugfolge oder Protokoll nicht geprüft (${e.paare} ausgewertet, ${e.ausgefallen} ausgefallen, ${vorhanden} vorhanden)`);
    e.abbrueche = [];
    for (let nr = 1; nr <= N; nr++) for (const [arm, m] of [['D', D], ['Z0', Z]]) { const r = m.get(nr); if (r && r.abgebrochen) e.abbrueche.push({nr, arm, grund: String(r.abgebrochen).slice(0, 120)}); }
    const nd = e.d1 + e.d0;
    e.mcnemar = {nd, p: binomZweiseitig(e.d1, nd), anteilD: nd ? e.d1 / nd : NaN, ci: clopperPearson(e.d1, nd, ALPHA)};
    e.sigD = e.mcnemar.p < ALPHA && e.d1 > e.d0;
    e.sigZ0 = e.mcnemar.p < ALPHA && e.d0 > e.d1;
    e.endstand = gepaart(e.diffs, ALPHA);
    e.endstandS = gepaart(e.diffsS, ALPHA);
    e.endstandW = gepaart(e.diffsW, ALPHA);
    const nz = e.diffs.filter(x => x !== 0), pos = nz.filter(x => x > 0).length;
    e.vorzeichen = {n: nz.length, positiv: pos, p: binomZweiseitig(pos, nz.length)};
    je[o] = e;
  }

  /* Selbstspiel, beschreibend */
  let selbst = null;
  {
    let a = 0, b = 0, gleich = 0, partien = 0, mitV = 0, teileDa = 0;
    for (let t = 1; t <= SELBST_TEILE; t++) {
      const j = liesJson(path.join(ordner, `m2-Z0-${t}.json`));
      if (!j) { gruende.push(`Regel 1: Selbstspiel Teil ${t} fehlt`); continue; }
      teileDa++;
      /* Regel 1 auch für das Selbstspiel: Seed, Arme, Komi, Modus, Commit, abgeschlossen, Partien 1 bis 30 */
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
        if (Array.isArray(p.netzProtokoll) && p.netzProtokoll.some(x => x.v === 1)) mitV++;
      }
    }
    selbst = {teile: teileDa, partien, siegeD: a, siegeZ0: b, gleich, mitEingabe: mitV, anteilZ0: (a + b) ? b / (a + b) : NaN,
              ci: clopperPearson(b, a + b, 0.05)};
    if (teileDa === SELBST_TEILE && partien !== SELBST_TEILE * SELBST_JE) gruende.push(`Regel 1: Selbstspiel mit ${partien} statt ${SELBST_TEILE * SELBST_JE} Partien`);
  }

  /* Kontrolle, beschreibend */
  let kontrolle = null;
  {
    const k = liesJsonl(path.join(ordner, 'kontrolle-g.jsonl'));
    if (!k) gruende.push('Regel 1: Teil kontrolle-g fehlt');
    const arch = archivPfad ? liesJsonl(archivPfad) : null;
    if (k) {
      /* Regel 1 auch für die Kontrolle: Seed 226 je Partie, Arm Z0, Partien 1 bis 20 */
      const nummern = k.map(r => r.nr).sort((x, y) => x - y).join();
      if (nummern !== Array.from({length: 20}, (_, i) => i + 1).join()) gruende.push('Regel 1: Kontrolle: Partien nicht genau 1 bis 20');
      for (const r of k) {
        if (!gleichKi(r.ki, KI.Z0)) gruende.push(`Regel 1: Kontrolle Partie ${r.nr}: --ki ${JSON.stringify(r.ki)} statt ${JSON.stringify(KI.Z0)}`);
        if (!r.abgebrochen && r.seed !== SEED_KONTROLLE * 100000 + r.nr) gruende.push(`Regel 1: Kontrolle Partie ${r.nr}: Seed ${r.seed} statt ${SEED_KONTROLLE * 100000 + r.nr}`);
      }
    }
    if (k && arch) {
      const am = new Map(arch.map(r => [r.nr, r]));
      const vergleich = k.filter(r => r.nr >= 1 && r.nr <= 20).map(r => {
        const x = am.get(r.nr);
        /* Abbruch oder fehlende Zugfolge (in der Kontrolle oder im Archiv): nicht gleich, ohne ersten Zug */
        const lesbar = !!x && !r.abgebrochen && Array.isArray(r.zuege) && Array.isArray(x.zuege);
        return {nr: r.nr, gleich: lesbar && JSON.stringify(x.zuege) === JSON.stringify(r.zuege) && x.endstand === r.endstand,
                ersterZug: lesbar ? ersterZug(x, r) : null,
                grund: !x ? 'nicht im Archiv' : r.abgebrochen ? 'abgebrochen: ' + String(r.abgebrochen).slice(0, 80) : !lesbar ? 'ohne Zugfolge' : null};
      });
      kontrolle = {partien: vergleich.length, gleich: vergleich.filter(v => v.gleich).length,
                   abweichend: vergleich.filter(v => !v.gleich).map(v => ({nr: v.nr, ersterZug: v.ersterZug, grund: v.grund}))};
    } else kontrolle = {fehlt: !k ? 'kontrolle-g.jsonl' : 'Archiv'};
  }

  /* Entscheidung (§5) */
  let urteil = null;
  if (!gruende.length) {
    const os = Object.keys(GEGNER), sD = os.filter(o => je[o].sigD), sZ = os.filter(o => je[o].sigZ0);
    if (sZ.length) urteil = `Befund „1 kostet Spielstärke“ (gegen ${sZ.map(o => GEGNER[o].name).join(' und ')}). Default bleibt 1 bis zu Hazeberrys Entscheidung.`;
    else if (sD.length === 2) urteil = '„1 ist stärker“ gegen beide Gegner belegt. Default bleibt 1.';
    else if (sD.length === 1) urteil = `„1 ist stärker“ gegen ${GEGNER[sD[0]].name} belegt. Default bleibt 1.`;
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
  L.push('# netzZugKontext: Bericht', '');
  L.push(`Vorabfestlegung: docs/netz-zugkontext-messung-vorabfestlegung.md. Commit \`${e.commit}\`.`, '');
  if (!e.gueltig) {
    L.push('## KEIN URTEIL', '', 'Der Lauf ist ungültig (§7):', '');
    for (const g of e.gruende.slice(0, 60)) L.push('- ' + g);
    if (e.gruende.length > 60) L.push(`- … und ${e.gruende.length - 60} weitere`);
    L.push('', 'Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.', '');
  } else L.push('## Urteil', '', e.urteil, '');
  L.push('## Hauptwert: gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner)', '');
  L.push('| Gegner | Paare | D gewinnt, Z0 verliert | Z0 gewinnt, D verliert | beide gewonnen | beide verloren | p | Anteil D (97,5 %-Intervall) |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${x.paare} | ${x.d1} | ${x.d0} | ${x.beideGewonnen} | ${x.beideVerloren} | ${pw(x.mcnemar.p)} | ${pz(x.mcnemar.anteilD)} [${pz(x.mcnemar.ci[0])}; ${pz(x.mcnemar.ci[1])}] |`);
  L.push('', '## Nebenwerte (beschreibend)', '');
  L.push('| Gegner | Endstand D − Z0 (Mittel, 97,5 %-t) | SD | Vorzeichentest (≠ 0: positiv/n, p) | KI Schwarz | KI Weiß | Siege D / Z0 | ausgefallen |');
  L.push('|---|---|---:|---|---|---|---|---:|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${z(x.endstand.mittel, 2)} [${z(x.endstand.lo, 2)}; ${z(x.endstand.hi, 2)}] | ${z(x.endstand.sd, 1)} | ${x.vorzeichen.positiv}/${x.vorzeichen.n}, p ${pw(x.vorzeichen.p)} | ${z(x.endstandS.mittel, 2)} | ${z(x.endstandW.mittel, 2)} | ${x.siegeD} / ${x.siegeZ0} | ${x.ausgefallen} |`);
  for (const [o, x] of Object.entries(e.je)) if (x.abbrueche && x.abbrueche.length)
    L.push('', `Abgebrochen gegen ${GEGNER[o].name} (fallen samt Partner heraus, Regel 4): ` + x.abbrueche.map(v => `Nr. ${v.nr} ${v.arm}: ${v.grund}`).join('; '));
  L.push('', '## Erste Unterschiede je Paar', '');
  L.push('| Gegner | mit Gelegenheit | mit Eingabeunterschied | mit verschiedenem Zug | mit verschiedenem Endstand | mit verschiedenem Ergebnis | erste Eingabe (Median) | erster Zug (Median) | Gelegenheiten ohne Netzaufruf |');
  L.push('|---|---:|---:|---:|---:|---:|---:|---:|---|');
  for (const [o, x] of Object.entries(e.je))
    L.push(`| ${GEGNER[o].name} | ${x.mitGelegenheit} | ${x.mitEingabe} | ${x.mitZug} | ${x.mitEndstand} | ${x.mitErgebnis} | ${z(median(x.ersteEingabe), 0)} | ${z(median(x.ersterZug), 0)} | ${x.gelegenheitenOhneNetz} von ${x.gelegenheiten} |`);
  const s = e.selbst;
  L.push('', '## Selbstspiel Z0 gegen D (beschreibend)', '');
  L.push(`${s.partien} Partien aus ${s.teile} Teilen: Z0 ${s.siegeZ0}, D ${s.siegeD}, gleich ${s.gleich}; Siegrate Z0 ${pz(s.anteilZ0)} [${pz(s.ci[0])}; ${pz(s.ci[1])}] (95 %). Partien mit Eingabeunterschied: ${s.mitEingabe}.`);
  L.push('', '## Kontrolle (beschreibend)', '');
  const k = e.kontrolle;
  L.push(k.fehlt ? `Fehlt: ${k.fehlt}.` : `Z0 gegen GNU Go, Seed ${SEED_KONTROLLE}, Partien 1 bis 20, gegen Arm D von muster-ohne-vorgabe Lauf 1: ${k.gleich} von ${k.partien} Zug für Zug und im Endstand gleich.`
    + (k.abweichend && k.abweichend.length ? ' Abweichend: ' + k.abweichend.map(v => v.grund ? `Nr. ${v.nr} (${v.grund})` : `Nr. ${v.nr} ab Zug ${v.ersterZug}`).join(', ') + '.' : ''));
  return L.join('\n') + '\n';
}

module.exports = {bewerte, bericht, binomZweiseitig, gelegenheit, ersterZug, SEED, N, GEGNER, ARME, KI, SEED_M2};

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
