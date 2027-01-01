// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, Gültigkeit des Hauptlaufs (docs/punkte-bewertung-stufe2-vorabfestlegung.md §6, Nr. 1 bis 5). Gründe nennen Teil, Startwert und Zug, aber nie ein Ergebnis. */
'use strict';
const M = require('../bewertung-messlatte/material.js'), P = require('./plan.js'), K = require('./kalibrierung.js'), Z = require('./zustand.js'), S = require('./partien.js'), Zeit = require('./zeit.js');
const {Protokoll} = require('./protokoll.js');
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b), teilName = t => `teil-${String(t).padStart(3, '0')}`;

/* ── Laden ──────────────────────────────────────────────────────────────── */
/* Liest das Protokoll aller Teile. Rückgabe {gruende, offen, teile, paare: [{plan, kal, partien, urteile}], kalibrierungen}. offen: Es fehlt noch Arbeit, die ein
   Wiederanlauf erledigen kann; dann gibt es keinen Bericht, nur den technischen Stand (§6). */
async function lade(speicher, k, planSumme) {
  const gruende = [], offen = [], teile = [], paare = [], kalibrierungen = [], plan = P.spielplan(k), g = (t, x) => gruende.push(`Nr. 1: Teil ${t}: ${x}`);
  for (let t = 0; t < k.teile; t++) {
    const p = new Protokoll(speicher, teilName(t)), liste = plan.filter(x => x.teil === t); let z;
    try { const {bruch} = await p.lade(); if (bruch) { g(t, bruch); continue; } z = Z.spieleNach(p.ereignisse, {plan: liste, k, planSumme}); } catch (e) { g(t, `Protokoll nicht lesbar (${e.message})`); continue; }
    for (const v of z.verstoesse) g(t, v);
    const n = Z.naechstes(z, Infinity);
    if (!z.verstoesse.length && (z.offen || n.tun !== 'fertig')) offen.push({teil: t, fertig: [...z.paare.values()].filter(x => x.fertig).length, paare: liste.length, offen: z.offen ? z.offen.id : null, nummer: z.nummer, fehlstarts: z.fehlstarts, angehalten: n.tun === 'angehalten' || (p.ereignisse.at(-1) || {}).art === 'angehalten'});
    teile.push({teil: t, zustand: z, ereignisse: p.ereignisse});
    for (const y of z.kalibrierungen) { kalibrierungen.push({teil: t, ...y}); if (y.daten) for (const x of pruefeKalibrierung(() => p.datensatz(y), y, k.stellungen, k)) g(t, x); }
    for (const x of z.paare.values()) {
      if (!x.fertig) continue;
      try { paare.push({plan: x.plan, kal: z.kalibrierungen.find(y => y.id === x.fertig.kalId) || null, partien: p.datensatz(x.fertig), urteile: x.gezaehlt ? p.datensatz(x.gezaehlt) : null}); } catch (e) { g(t, `${x.plan.id}: ${e.message}`); }
    }
  }
  return {gruende, offen, teile, paare, kalibrierungen};
}
/* M, T und M₂ aus den Einzelmessungen nachrechnen */
function pruefeKalibrierung(liesRoh, y, n, k) {
  try { const r = K.rechne(liesRoh(), n, k); return ['M', 'T', 'M2'].filter(f => r[f] !== y[f]).map(f => `${y.id}: ${f} ${y[f]}, aus den Einzelmessungen ${r[f]}`); } catch (e) { return [`${y.id}: ${e.message}`]; }
}

/* ── Eine Partie (Nr. 1 bis 3) ──────────────────────────────────────────── */
/* Rückgabe {gruende, felder, ende, brett, hash, stellungen, suchen}; suchen nur ab dem Umschalten in Hauptpartien */
function pruefePartie(r, p, nr, T, k, hashSoll) {
  const gruende = [], wo = `Teil ${p.teil}, ${p.id}, Partie ${nr + 1}`, g = (n, t) => gruende.push(`Nr. ${n}: ${wo}: ${t}`), haupt = p.art === 'haupt', neu = p.partien[nr], budget = haupt ? T : P.KONTROLLBUDGET;
  if (r.neu !== neu) g(1, `Zählvorschau auf ${r.neu} statt ${neu}`);
  if (!gleich(r.konfig, S.konfigSoll(k, p, neu, T))) g(1, `Einstellungen weichen ab: ${JSON.stringify(r.konfig)}`);
  if (r.paramsHash !== hashSoll) g(1, `Kennung der Parameter ${String(r.paramsHash).slice(0, 12)} statt ${hashSoll.slice(0, 12)}`);
  if (r.aufgabe !== null) g(1, 'Aufgabe, obwohl sie aus ist');
  let felder; try { felder = String(r.zuege).split(' ').map(M.vonGtp); } catch (e) { g(2, `Zugfolge unlesbar (${e.message})`); return {gruende}; }
  const n = felder.length, doppelpass = felder.findIndex((z, i) => i > 0 && z < 0 && felder[i - 1] < 0), z = r.zeit || {};
  if (n > k.maxZuege || [r.sims, r.punkte, r.q, r.ms, ...S.ZEITFELDER.map(f => z[f])].some(l => !Array.isArray(l) || l.length !== n) || r.farben !== 'SW'.repeat(n).slice(0, n)) { g(2, 'Zugfolge, Farben und Angaben je Zug passen nicht zusammen'); return {gruende}; }
  const ende = doppelpass === n - 1 ? 'regulaer' : doppelpass >= 0 ? 'abgeschnitten' : n === k.maxZuege ? 'zuglimit' : 'abgeschnitten';
  if (ende === 'abgeschnitten') g(2, `endet nach ${n} Zügen weder mit zwei Pässen noch am Zuglimit`);
  const s = M.nachspielen(felder, [k.gruppenZug, k.ab]);
  if (s.fehler) { g(2, s.fehler); return {gruende}; }
  const hash = M.brettHash(s.brett), suchen = [];
  if (hash !== r.brett || !r.gefangen || r.gefangen.S !== s.gefangen[1] || r.gefangen.W !== s.gefangen[2]) g(2, 'Endstellung passt nicht zur Zugfolge');
  /* Nr. 3: je Zug der erste Verstoß. Zug i + 1 wird gesucht, wenn i Züge gespielt sind. */
  for (let i = 0; i < n; i++) {
    const f = [], spaet = haupt && i >= k.ab, zaehlt = P.zaehltPunkte(neu, r.farben[i]), stein = felder[i] >= 0, [a, e, sa, se] = [z.start[i], z.ende[i], z.simStart[i], z.simEnd[i]];
    if (z.budget[i] !== budget) f.push(`Budget ${z.budget[i]} statt ${budget} ms`);
    if (z.fest[i] !== (spaet ? 0 : k.sims)) f.push(`feste Simulationszahl ${z.fest[i]}`);
    if (z.ab[i] !== (zaehlt ? k.ab : 0)) f.push(`punkteBewertungAb ${z.ab[i]} auf der falschen Seite`);
    if (z.wechsel[i] !== (haupt && (i === k.ab || i === k.ab + 1))) f.push('Phasenwechsel an der falschen Stelle');
    if (z.wechsel[i] && z.baum[i]) f.push('Baum über den Phasenwechsel übernommen');
    if (!(Number.isFinite(a) && Number.isFinite(e) && a > 0 && e >= a) || r.ms[i] !== e - a || (i && a < z.ende[i - 1])) f.push('Zugzeiten fehlen oder sind unplausibel');
    if (!stein) { if (r.sims[i] !== null || r.q[i] !== null || r.punkte[i] !== 0 || sa !== null || se !== null || z.baum[i] !== null || z.abbruch[i] !== null) f.push('Pass mit Suche'); }
    else {
      if (!Number.isFinite(r.q[i])) f.push('Q fehlt');
      if (typeof z.baum[i] !== 'boolean') f.push('Angabe zur Baumübernahme fehlt');
      if (Number.isFinite(sa) && Number.isFinite(se) && (sa < a || se > e)) f.push('Suche liegt nicht im Zug');
      if (spaet) { f.push(...K.pruefeSuche([r.sims[i], r.punkte[i], sa, se, z.abbruch[i]], T, zaehlt, k.limit)); suchen.push({wer: zaehlt ? 'neu' : 'heute', ms: se - sa, T, sims: r.sims[i], grund: z.abbruch[i], zug: r.ms[i]}); }
      else {
        if (r.sims[i] !== k.sims || z.abbruch[i] !== 'fest') f.push(`${r.sims[i]} statt ${k.sims} Simulationen`);
        if (!(Number.isFinite(sa) && Number.isFinite(se) && se >= sa && sa > 0)) f.push('Zeitmarken fehlen oder sind unplausibel');
        if (r.punkte[i] !== (i >= k.ab && zaehlt ? k.sims : 0)) f.push(`${r.punkte[i]} Punktebewertungen`);
      }
    }
    if (f.length) { g(3, `Zug ${i + 1}: ${f.join(', ')}`); break; }
  }
  return {gruende, felder, ende, brett: s.brett, hash, stellungen: s.punkte, suchen};
}

/* ── Der ganze Lauf ─────────────────────────────────────────────────────── */
function ausfallGrund(teile, k) {
  if (teile.some(x => x.felder.length <= k.ab)) return `Partie endet vor Zug ${k.ab + 1}`;
  if (teile.some(x => x.ende === 'zuglimit')) return 'Partie erreicht das Zuglimit';
  return teile.some(x => !S.gnuOk(x.r.gnu)) ? 'GNU Go nennt auch nach einem Neustart keinen Endstand' : null;
}
/* standard: PARAMS_DEFAULT des Stands. Rückgabe {gruende, paare: [{seed, S, W}], ausfaelle, suchen, fairness} */
function pruefe({gruende: vorher, paare: liste, teile = []}, standard, k) {
  const gruende = [...vorher], paare = [], ausfaelle = [], suchen = [], plan = P.spielplan(k), da = new Map(), hashes = new Map();
  const hash = (art, neu, T) => { const s = `${art}|${neu}|${T}`; if (!hashes.has(s)) hashes.set(s, S.kennung(standard, k, art, neu, T)); return hashes.get(s); };
  for (const x of liste) { if (da.has(x.plan.id)) gruende.push(`Nr. 1: Teil ${x.plan.teil}, ${x.plan.id}: doppelt abgeschlossen`); da.set(x.plan.id, x); }
  const fehlt = plan.filter(p => !da.has(p.id));
  if (fehlt.length) gruende.push(`Nr. 1: ${fehlt.length} Paare fehlen, zuerst ${fehlt.slice(0, 5).map(p => p.id).join(', ')}`);
  const bis = (r, n) => [r.zuege.split(' ').slice(0, n), r.sims.slice(0, n), r.punkte.slice(0, n), r.q.slice(0, n)];
  for (const p of plan) {
    const x = da.get(p.id), wo = `Teil ${p.teil}, ${p.id}`;
    if (!x) continue;
    if (!Array.isArray(x.partien) || x.partien.length !== 2) { gruende.push(`Nr. 1: ${wo}: nicht genau zwei Partien`); continue; }
    if (p.art === 'haupt' && !(x.kal && x.kal.status === 'freigegeben')) { gruende.push(`Nr. 1: ${wo}: ohne freigegebene Kalibrierung`); continue; }
    const T = p.art === 'haupt' ? x.kal.T : null, teile = x.partien.map((r, i) => ({...pruefePartie(r, p, i, T, k, hash(p.art, p.partien[i], T)), r: {...r, gnu: x.urteile && x.urteile[i]}}));
    for (const t of teile) gruende.push(...t.gruende);
    if (p.art === 'haupt') for (const t of teile) for (const s of t.suchen || []) suchen.push({...s, job: x.kal.id});
    if (teile.some(t => !t.felder || !t.brett)) continue;
    const [r1, r2] = x.partien;
    if (!(r2.zeit.start[0] >= r1.zeit.ende.at(-1))) gruende.push(`Nr. 1: ${wo}: die Partien liefen nicht nacheinander`);
    if (p.art === 'kontrolle') { if (!(gleich(bis(r1), bis(r2)) && r1.brett === r2.brett)) gruende.push(`Nr. 2: ${wo}: die beiden Kontrollpartien unterscheiden sich`); continue; }
    if (!gleich(bis(r1, k.ab), bis(r2, k.ab))) { gruende.push(`Nr. 2: ${wo}: die Partien sind bis Zug ${k.ab} nicht gleich`); continue; }
    for (const [i, t] of teile.entries()) {
      const u = t.r.gnu;
      if (!u) gruende.push(`Nr. 4: ${wo}, Partie ${i + 1}: Urteil von GNU Go fehlt`);
      else if (u.hash !== t.hash) gruende.push(`Nr. 4: ${wo}, Partie ${i + 1}: GNU Go bewertete eine andere Endstellung`);
      else if (!S.gnuOk(u) && u.versuche !== 2) gruende.push(`Nr. 4: ${wo}, Partie ${i + 1}: gescheitert ohne Neustart`);
    }
    const grund = ausfallGrund(teile, k), nach = n => teile[p.partien.indexOf(n)];
    if (grund) ausfaelle.push({seed: p.seed, grund}); else paare.push({seed: p.seed, S: nach('S'), W: nach('W')});
  }
  if (ausfaelle.length > k.ausfall) gruende.push(`Nr. 4: ${ausfaelle.length} Startwerte fallen weg, erlaubt sind ${k.ausfall}`);
  const fairness = Zeit.fairness(suchen, 'neu', 'heute', k.fair);
  if (fairness.wert === null) gruende.push('Nr. 3: Fairnessquotient nicht berechenbar'); else if (!fairness.ok) gruende.push(`Nr. 3: Fairnessquotient ${fairness.wert.toFixed(5)} außerhalb von ${k.fair.join(' bis ')}`);
  return {gruende, paare: paare.sort((a, b) => a.seed - b.seed), ausfaelle, suchen, fairness, teile};
}

module.exports = {teilName, lade, pruefeKalibrierung, pruefePartie, ausfallGrund, pruefe};
