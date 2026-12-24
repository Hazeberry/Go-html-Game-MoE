// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung (docs/bewertung-messlatte-vorabfestlegung.md): Gültigkeit (§7), Auswertung (§5) und Urteil (§6) einer Stufe.

   auswerten() ist rein: Material, Rechner (Bewerter) und Rohdaten hinein, Ergebnis heraus. Der Bericht rechnet alles nach, was sich ohne Suche und KataGo
   nachrechnen lässt: Stellungen, Bewerterwerte auf dem Brett, Q aus den Endstellungen, Blatt und Ende aus den Zügen, die Anfragen an KataGo.
   Ein Grund unter „alle“ macht den ganzen Lauf ungültig, ein Grund unter einem Teil nur diesen. Ungültig heißt KEIN URTEIL, ohne Ergebniszahlen. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const M = require('./material.js'), X = require('./engine.js'), K = require('./katago.js'), S = require('./statistik.js'), L = require('./lauf.js');

const KANDIDATEN = ['zaehl', 'gebiet', 'misch'], ALLE = ['heute', ...KANDIDATEN, 'ohne'];
const NAME = {heute: 'heute', zaehl: 'Zählvorschau', gebiet: 'Gebiet', misch: 'Mischung', ohne: 'ohne Übertragung', start: 'Startgewicht'};
const TEILE = {auswahl: ['Festlegung'], pruefung1: ['A', 'C2'], pruefung2: ['B', 'C1', 'C3']};
const TOLERANZ_Q = 1e-12;
const vz = amZug => amZug === 1 ? 1 : -1, summe = l => l.reduce((a, b) => a + b, 0), mittel = l => l.length ? summe(l) / l.length : null;
const benenne = (w, g) => ({heute: w[0], zaehl: w[1], gebiet: w[2], misch: X.mischung(w, g), ohne: w[3]});
/* Werte einer Reihe von Endstellungen [[heute], [zaehl], [gebiet], [ohne]] an den Stellen i, gemittelt nach tanh, aus Sicht von seite */
function tanhMittel(ende, stellen, festlegung, seite = 1) {
  const aus = Object.fromEntries(ALLE.map(n => [n, 0]));
  for (const i of stellen) { const w = benenne(ende.map(e => e[i]), festlegung.dosis); for (const n of ALLE) aus[n] += Math.tanh(seite * w[n] / festlegung.teiler[n]); }
  for (const n of ALLE) aus[n] /= stellen.length;
  return aus;
}
const besuche = z => z.wurzelkind.map((k, i) => k === z.zug ? i : -1).filter(i => i >= 0);
const nullpunktSchluessel = s => s.quelle === 's' ? `s|${s.zeit}|${s.amZug}` : `archiv|${s.zeit}`;

/* ── Aufschlüsselung (§6) ───────────────────────────────────────────────── */
const alles = {name: 'alle', hat: () => true}, zeiten = l => l.map((t, i) => ({name: `Zeitpunkt ${t}`, hat: m => m.zeit === i}));
const zug = [{name: 'Schwarz am Zug', hat: m => m.amZug === 1}, {name: 'Weiß am Zug', hat: m => m.amZug === 2}];
const gegner = [{name: 'gegen GNU Go', hat: m => m.quelle === 'g'}, {name: 'gegen Fuego', hat: m => m.quelle === 'f'}];
const kiFarbe = [{name: 'KI Schwarz', hat: m => m.ki === 1}, {name: 'KI Weiß', hat: m => m.ki === 2}];
const TEILMENGEN = {
  selbst: [alles, ...zeiten(M.ZEIT_SELBST), ...zug],
  archiv: [alles, ...zeiten(M.ZEIT_ARCHIV), ...gegner, ...kiFarbe],
  zug: [alles, ...zeiten(M.ZEIT_ZUG), {name: 'Selbstspiel', hat: m => m.quelle === 's'}, ...gegner, ...kiFarbe, ...zug]
};
/* mess: {Bewerter: {Teilmenge: {wert, n, ziehung}}} → je Bewerter und Teilmenge Wert, Differenz zu heute, 95-%-Intervall und bei „alle“ das des Urteils */
function vergleiche(mess, alpha) {
  const aus = {};
  for (const [b, teile] of Object.entries(mess)) {
    aus[b] = {};
    for (const [t, r] of Object.entries(teile)) {
      const h = mess.heute[t], e = aus[b][t] = {wert: r.wert, n: r.n};
      if (b === 'heute' || r.wert === null || h.wert === null) continue;
      const d = S.differenz(r.ziehung, h.ziehung);
      e.diff = r.wert - h.wert; e.ci95 = S.intervall(d, S.ALPHA_95);
      if (t === 'alle') e.ci = S.intervall(d, alpha);
    }
  }
  return aus;
}
const ziehe = (einheiten, n) => S.ziehungen([['selbstspiel', 's'], ['archiv', 'a']].map(([name, a]) => ({name, gruppen: S.gruppenVon(einheiten.filter(e => e.gruppe[0] === a))})).filter(q => q.gruppen.length), n);
const messeAuc = (einheiten, namen, teile, Z) => Object.fromEntries(namen.map(b => [b, Object.fromEntries(Object.entries(S.auc(einheiten, b, teile, Z)).map(([t, r]) => [t, {wert: r.auc, n: r.paare, ziehung: r.ziehung}]))]));
const messeMittel = (einheiten, namen, teile, Z) => Object.fromEntries(namen.map(b => [b, Object.fromEntries(Object.entries(S.mittel(einheiten, b, teile, Z)).map(([t, r]) => [t, {wert: r.mittel, n: r.n, ziehung: r.ziehung}]))]));
/* Untergruppen eines Bewerters mit ihrem 95-%-Intervall, für den Zusatz „gemischt“; wo nennt die Quelle */
const untergruppen = (v, wo = '') => Object.entries(v).filter(([t]) => t !== 'alle').map(([name, e]) => ({name: wo ? `${wo}, ${name}` : name, ci95: e.ci95 || null}));

/* Hauptmaß eines Kandidaten; ohne Paar in einer Ziehung gibt es kein Intervall und damit kein Urteil */
function haupt(v, b) {
  const h = v[b].alle;
  if (h.diff === undefined || !h.ci || !h.ci95) throw Object.assign(new Error('Hauptmaß nicht bestimmbar: eine Ziehung hat kein Paar'), {ohneUrteil: true});
  return h;
}

/* ── Rohdaten prüfen (§7) ───────────────────────────────────────────────── */
function pruefeKopf(p, metas, o, alle) {
  const soll = {stufe: o.stufe, commit: o.commit, stand: M.STAND, index: M.SHA_INDEX, werkzeug: o.werkzeug, festlegung: o.festlegung ? o.festlegung.sha : null,
                ...(o.stufe === 'pruefung2' ? {katago: M.KATAGO_SHA, netz: M.NETZ_SHA} : {})};
  for (let t = 0; t < p.teile; t++) {
    const k = metas.filter(x => x.teil === t);
    if (k.length !== 1) { alle.push(`Vollständigkeit: Teil ${t} hat ${k.length} Kopfdateien`); continue; }
    for (const [f, w] of Object.entries(soll)) if (k[0][f] !== w) alle.push(`Regel 1: Teil ${t}: ${f} ist ${String(k[0][f]).slice(0, 12)} statt ${String(w).slice(0, 12)}`);
  }
  if (metas.some(x => !(x.teil >= 0 && x.teil < p.teile))) alle.push('Vollständigkeit: Kopfdatei eines fremden Teils');
}
/* Genau die Datensätze des Plans, jeder einmal. Rückgabe Map „art id“ → Zeile */
function ordne(p, zeilen, alle) {
  const soll = new Set([...p.suchen.map(s => `A ${s.id}`), ...p.lagen.map(s => `C1 ${s.id}`), ...p.entscheidungen.map(s => `B ${s.id}`), ...p.gnu.map(n => `gnu ${n}`), ...p.gnuProbe.map(n => `gnu ${n}`)]), da = new Map();
  for (const z of zeilen) {
    const k = `${z.art} ${z.id}`;
    if (!soll.has(k)) alle.push(`Vollständigkeit: ${k} gehört nicht zu dieser Stufe`);
    else if (da.has(k)) alle.push(`Vollständigkeit: ${k} doppelt`);
    else da.set(k, z);
  }
  const fehlt = [...soll].filter(k => !da.has(k));
  if (fehlt.length) alle.push(`${fehlt.every(k => k.startsWith('gnu ')) ? 'Regel 4' : 'Vollständigkeit'}: ${fehlt.length} Datensätze fehlen, zuerst ${fehlt[0]}`);
  return da;
}
/* Sieger der Selbstspielpartien der Stufe nach GNU Go: Archivurteil oder Nachwertung; dazu die Probe an 100 Archivurteilen */
function sieger(m, p, da, alle) {
  const aus = new Map(), gilt = (n, g) => M.gnuOk(g) && g.hash === m.spiel.get(n).hash;
  for (const n of new Set(p.suchen.filter(s => s.quelle === 's').map(s => s.partie))) {
    const neu = p.gnu.includes(n), g = neu ? da.get(`gnu ${n}`) : m.spiel.get(n).gnu;
    if (!g) continue;                     /* fehlende Zeile: schon gemeldet */
    if (!gilt(n, g)) alle.push(`Regel 4: Urteil von GNU Go zu ${n} fehlt oder gehört zu einem anderen Brett`); else aus.set(n, g.stand);
  }
  for (const n of p.gnuProbe) {
    const g = da.get(`gnu ${n}`);
    if (g && !(gilt(n, g) && g.stand === m.spiel.get(n).gnu.stand)) alle.push(`Regel 4: Nachrechnung von ${n} weicht vom Archivurteil ab`);
  }
  return aus;
}
/* Eine Suche: Umfang, endliche Werte, Q aus den Endstellungen (Nr. 5, 6) */
function pruefeSuche(z, s, st, voll, alle) {
  if (z.stellung !== M.stellungsHash(st.brett, st.gefangen, st.amZug)) { alle.push(`Vollständigkeit: ${z.art} ${s.id} rechnete auf einer anderen Stellung`); return; }
  if (z.ohneSuche) return;
  const n = X.SIMULATIONEN, reihen = voll ? 4 : 1;
  if (!Array.isArray(z.wurzelkind) || z.wurzelkind.length !== n || !Array.isArray(z.ende) || z.ende.length !== reihen || z.ende.some(e => e.length !== n)) { alle.push(`Vollständigkeit: ${z.art} ${s.id} hat nicht ${n} Simulationen`); return; }
  if (z.ende.some(e => e.some(v => !Number.isFinite(v)))) { alle.push(`Regel 6: ${z.art} ${s.id}: Wert einer Endstellung nicht endlich`); return; }
  const i = besuche(z), q = i.length ? mittel(i.map(k => Math.tanh(vz(s.amZug) * z.ende[0][k] / S.SKALA))) : NaN;
  if (!(Math.abs(q - z.q) <= TOLERANZ_Q)) alle.push(`Regel 5: ${z.art} ${s.id}: Q aus den Endstellungen weicht vom Q der Suche ab`);
}
function pruefeGegenprobe(p, da, original, alle) {
  const o = new Map(original.map(z => [z.id, z])), soll = new Set(p.gegenprobe.map(s => s.id)), zeile = id => da.get(`A ${id}`) || da.get(`C1 ${id}`) || da.get(`B ${id}`);
  if (o.size !== original.length || original.some(z => !soll.has(z.id))) alle.push('Regel 5: Gegenprobe enthält doppelte oder fremde Stellungen');
  for (const id of soll) {
    const a = o.get(id), b = zeile(id);
    if (!a) { alle.push(`Regel 5: Gegenprobe zu ${id} fehlt`); continue; }
    if (b && (a.zug !== b.zug || a.q !== b.q || a.ohneSuche !== b.ohneSuche)) alle.push(`Regel 5: ${id}: Zug oder Q der unveränderten Engine weicht ab`);
  }
}
/* C1: Ausgang → Blatt nur mit Baumzügen, Blatt → Ende nur mit höchstens 24 Rollout-Zügen (Nr. 9). Rückgabe Grund oder null */
function spieleNach(z, s, st) {
  const x = z.sim, gleich = (sp, text, gef) => M.brettText(sp.brett) === text && sp.gefangen[1] === gef[1] && sp.gefangen[2] === gef[2];
  if (z.wahl !== L.losSimulation(s.id)) return 'nicht die geloste Simulation';
  if (!x.baum.length || x.baum[0][0] !== z.wurzelkind[z.wahl]) return 'Baumzüge gehören zu einer anderen Simulation';
  const sp = new M.Spiel(st.brett, st.gefangen, {geschichte: false});
  for (let k = 0; k < x.baum.length; k++) { const [feld, farbe] = x.baum[k], f = farbe === (k % 2 ? 3 - s.amZug : s.amZug) ? sp.setze(feld, farbe) : 'Farbe im Baum falsch'; if (f) return `Baumzug ${k + 1}: ${f}`; }
  if (x.amZug !== (x.baum.length % 2 ? 3 - s.amZug : s.amZug) || !gleich(sp, x.blatt, x.blattGefangen)) return 'Blatt passt nicht zu den Baumzügen';
  if (x.roll.length > 24) return `${x.roll.length} Rollout-Züge`;
  for (let k = 0; k < x.roll.length; k++) { const [feld, farbe] = x.roll[k], f = sp.setze(feld, farbe); if (f) return `Rollout-Zug ${k + 1}: ${f}`; }
  if (x.roll.length && x.roll[0][1] !== x.amZug && x.roll.length === 24) return 'Rollout beginnt mit der falschen Seite';
  if (!gleich(sp, x.ende, x.endeGefangen)) return 'Endstellung passt nicht zu den Rollout-Zügen';
  if (![1, 2].includes(x.endeAmZug) || (x.roll.length === 24 && x.endeAmZug !== 3 - x.roll[23][1])) return 'Seite am Zug an der Endstellung falsch';
  return null;
}

/* ── Auswahl (§9 Schritt 2) ─────────────────────────────────────────────── */
function werteAuswahl(m, daten, o) {
  const {einheiten, umfang} = daten, selbst = einheiten.filter(e => e.s.quelle === 's'), aus = {umfang};
  aus.dosen = S.DOSEN.map(g => { const r = S.auc(selbst.map(e => ({...e, w: {x: X.mischung(e.a, g)}})), 'x', [alles]).alle; return {g, doppelt: r.doppelt, paare: r.paare, auc: r.auc}; });
  const dosis = S.waehleDosis(aus.dosen), h = Object.fromEntries(ALLE.map(n => [n, new Map()]));
  for (const {z} of einheiten) if (!z.ohneSuche) for (let i = 0; i < X.SIMULATIONEN; i++) { const w = benenne(z.ende.map(e => e[i]), dosis); for (const n of ['heute', ...KANDIDATEN]) S.histogramm(h[n], [w[n]]); }
  aus.ziel = S.mittlererBetrag(h.heute, S.SKALA);
  const teiler = {heute: S.SKALA, ...Object.fromEntries(KANDIDATEN.map(n => [n, S.teiler(h[n], aus.ziel)])), ohne: S.SKALA}, f = {dosis, teiler}, nullpunkte = {A: {}, C2: {}};
  const lage = {A: einheiten.map(e => ({...e, w: benenne(e.a, dosis)})), C2: einheiten.filter(e => !e.z.ohneSuche).map(e => ({...e, w: tanhMittel(e.z.ende, besuche(e.z), f)}))};
  for (const [t, l] of Object.entries(lage)) {
    const nach = new Map();
    for (const e of l) { const k = nullpunktSchluessel(e.s); if (!nach.has(k)) nach.set(k, []); nach.get(k).push(e); }
    for (const b of ALLE) nullpunkte[t][b] = Object.fromEntries([...nach].sort().map(([k, x]) => [k, S.nullpunkt(x.map(e => e.w[b]), x.map(e => e.vorn))]));
  }
  aus.festlegung = {stufe: 'auswahl', stand: M.STAND, commit: o.commit, lauf: o.lauf || null, dosis, teiler, nullpunkte, umfang};
  return aus;
}
/* ── Prüfung 1: A und C2 ────────────────────────────────────────────────── */
function werteLage(einheiten, teil, festlegung, konfig) {
  const Z = ziehe(einheiten, konfig.ziehungen), aus = {};
  for (const [q, namen] of [['selbst', TEILMENGEN.selbst], ['archiv', TEILMENGEN.archiv]]) {
    const l = einheiten.filter(e => (e.s.quelle === 's') === (q === 'selbst'));
    aus[q] = vergleiche(messeAuc(l, ALLE, namen, Z), S.ALPHA[teil]);
    const t = l.filter(e => e.vorn !== 0).map(e => ({gruppe: e.gruppe, merk: e.merk, w: Object.fromEntries(ALLE.map(b => [b, S.treffer(e.w[b], festlegung.nullpunkte[teil][b][nullpunktSchluessel(e.s)], e.vorn)]))}));
    const v = messeMittel(t, ALLE, [alles], Z);
    aus[`vorzeichen_${q}`] = Object.fromEntries(ALLE.map(b => [b, {wert: v[b].alle.wert, n: v[b].alle.n, ci95: S.intervall(v[b].alle.ziehung, S.ALPHA_95)}]));
  }
  aus.urteile = Object.fromEntries(KANDIDATEN.map(b => { const h = haupt(aus.selbst, b); return [b, S.urteil(h.diff, h.ci, haupt(aus.archiv, b).ci95, [...untergruppen(aus.selbst[b], 'Selbstspiel'), ...untergruppen(aus.archiv[b], 'Archiv')])]; }));
  return aus;
}
/* ── Prüfung 2: C1 ──────────────────────────────────────────────────────── */
function werteEndstellung(faelle, festlegung, konfig, m) {
  const einheit = (f, punkt) => ({gruppe: f.s.gruppe, schicht: f.s.schicht, merk: f.s, vorn: Math.sign(f.kg[punkt]), w: benenne(f.w[punkt], festlegung.dosis)});
  const Z = ziehe(faelle.map(f => ({gruppe: f.s.gruppe})), konfig.ziehungen), aus = {punkte: {}, schritte: {}};
  for (const punkt of ['ausgang', 'blatt', 'ende']) aus.punkte[punkt] = Object.fromEntries([['selbst', TEILMENGEN.selbst], ['archiv', TEILMENGEN.archiv]].map(([q, t]) =>
    [q, vergleiche(messeAuc(faelle.filter(f => (f.s.quelle === 's') === (q === 'selbst')).map(f => einheit(f, punkt)), ALLE, t, Z), S.ALPHA.C1)]));
  for (const [q, l] of [['selbst', faelle.filter(f => f.s.quelle === 's')], ['archiv', faelle.filter(f => f.s.quelle !== 's')]]) aus.schritte[q] = Object.fromEntries([['Baumsuche', 'ausgang', 'blatt'], ['Rollout', 'blatt', 'ende']].map(([name, a, b]) => {
    const d = l.map(f => vz(f.s.amZug) * (f.kg[b] - f.kg[a]));
    return [name, {n: l.length, seitenwechsel: mittel(l.map(f => Math.sign(f.kg[a]) === Math.sign(f.kg[b]) ? 0 : 1)), aenderung: mittel(d), betrag: mittel(d.map(Math.abs))}];
  }));
  const k = faelle.filter(f => f.kg.ende512 !== undefined), a = faelle.filter(f => f.s.quelle !== 's' && m.katago.has(f.s.id));
  aus.besuche = {n: k.length, gleicheSeite: mittel(k.map(f => Math.sign(f.kg.ende) === Math.sign(f.kg.ende512) ? 1 : 0))};
  aus.stufeA = {n: a.length, gleicheSeite: mittel(a.map(f => Math.sign(f.kg.ausgang) === Math.sign(m.katago.get(f.s.id)) ? 1 : 0)), betrag: mittel(a.map(f => Math.abs(f.kg.ausgang - m.katago.get(f.s.id))))};
  const e = aus.punkte.ende;
  aus.urteile = Object.fromEntries(KANDIDATEN.map(b => [b, S.urteil(haupt(e.selbst, b).diff, haupt(e.selbst, b).ci, null, [...untergruppen(e.selbst[b], 'Selbstspiel'), {name: 'Archiv', ci95: e.archiv[b].alle.ci95 || null}, ...untergruppen(e.archiv[b], 'Archiv')])]));
  return aus;
}
/* ── Prüfung 2: B und C3. faelle: [{s, kandidaten: [{kg, w}]}] mit mindestens einem Paar ─────────────────────────────────────────── */
function werteZugpaar(faelle, teil, konfig) {
  const namen = [...ALLE, 'start'], einheiten = feld => faelle.map(f => ({gruppe: f.s.gruppe, merk: f.s, w: Object.fromEntries(namen.map(b => [b, S.paarquote(f.kandidaten.map(k => ({kg: k.kg, w: k[feld]})), b)]))}));
  const Z = ziehe(faelle.map(f => ({gruppe: f.s.gruppe})), konfig.ziehungen), aus = {entscheidungen: faelle.length, zug: vergleiche(messeMittel(einheiten('w'), namen, TEILMENGEN.zug, Z), S.ALPHA[teil])};
  aus.urteile = Object.fromEntries(KANDIDATEN.map(b => [b, S.urteil(haupt(aus.zug, b).diff, haupt(aus.zug, b).ci, null, untergruppen(aus.zug[b]))]));
  if (teil === 'C3') {
    aus.kurz = vergleiche(messeMittel(einheiten('kurz'), namen, [alles], Z), S.ALPHA.C3);
    const d = haupt(aus.zug, 'ohne').ci95; aus.kontrolle = {diff: -aus.zug.ohne.alle.diff, ci95: [-d[1], -d[0]]}; aus.kontrolle.ergebnis = S.kontrolle(aus.kontrolle.ci95);
  }
  return aus;
}

/* ── Eine Stufe auswerten ───────────────────────────────────────────────── */
/* rechner: {bewerte(brett, gefangen), farbtausch(brett, gefangen)}. lauf: {zeilen, original, metas}. o: {stufe, commit, werkzeug, festlegung, lauf} */
function auswerten(m, rechner, lauf, o) {
  const k = m.konfig, p = L.plan(m, o.stufe), alle = [...m.gruende], jeTeil = Object.fromEntries(TEILE[o.stufe].map(t => [t, []]));
  const kopf = {stufe: o.stufe, commit: o.commit, stand: M.STAND, festlegung: o.festlegung ? o.festlegung.sha : null, umgebung: lauf.metas.map(x => ({teil: x.teil, ...x.umgebung}))};
  const ende = (teile = {}, extra = {}) => {
    const uniq = l => [...new Set(l)];
    const t = Object.fromEntries(TEILE[o.stufe].map(n => [n, alle.length || jeTeil[n].length ? {gueltig: false, gruende: uniq([...alle, ...jeTeil[n]])} : {gueltig: true, ...teile[n]}]));
    return {...kopf, gueltig: Object.values(t).every(x => x.gueltig), gruende: uniq(alle), teile: t, ...(alle.length ? {} : extra)};
  };
  pruefeKopf(p, lauf.metas, o, alle);
  if (o.stufe !== 'auswahl' && !o.festlegung) alle.push('Regel 1: Festlegung aus der Auswahl fehlt');
  const da = ordne(p, lauf.zeilen, alle);
  if (alle.length) return ende();
  const stand = sieger(m, p, da, alle), geholt = new Map(), hole = s => { if (!geholt.has(s.id)) geholt.set(s.id, M.hole(m, s)); return geholt.get(s.id); };
  for (const [art, liste] of [['A', p.suchen], ['C1', p.lagen], ['B', p.entscheidungen]]) for (const s of liste) pruefeSuche(da.get(`${art} ${s.id}`), s, hole(s), art === 'A', alle);
  pruefeGegenprobe(p, da, lauf.original, alle);
  for (const s of [...p.suchen, ...p.lagen, ...p.entscheidungen]) if (p.farbtausch.has(s.id)) {
    const st = hole(s), z = da.get(`C1 ${s.id}`), l = [[st.brett, st.gefangen], ...(z && z.sim ? [[M.ausText(z.sim.ende), z.sim.endeGefangen]] : [])];
    if (l.some(([b, g]) => !rechner.farbtausch(b, g))) alle.push(`Regel 6: ${s.id}: Farbtausch ergibt nicht das Negative`);
  }
  if (alle.length) return ende();
  const teile = {}, werte = (t, f) => { if (jeTeil[t].length) return; try { teile[t] = f(); } catch (e) { if (!e.ohneUrteil) throw e; jeTeil[t].push(e.message); } };
  const wert = (brett, gef, wo) => { const w = rechner.bewerte(brett, gef); if (!w.every(Number.isFinite)) alle.push(`Regel 6: ${wo}: Wert nicht endlich`); return w; };
  const zuViele = (t, fehlt, von) => { if (fehlt > k.ohneWert * von) jeTeil[t].push(`Regel 7: ${fehlt} von ${von} ohne Wert`); };

  if (o.stufe !== 'pruefung2') {
    const einheiten = p.suchen.map(s => {
      const st = hole(s), z = da.get(`A ${s.id}`), v = s.quelle === 's' ? stand.get(s.partie) : m.katago.get(s.id);
      return {s, z, a: wert(st.brett, st.gefangen, s.id), gruppe: s.gruppe, schicht: s.schicht, merk: s, vorn: Math.sign(v)};
    });
    if (alle.length) return ende();
    const ohneSuche = einheiten.filter(e => e.z.ohneSuche).length, umfang = {A: einheiten.length, C2: einheiten.length - ohneSuche, ohneSuche};
    zuViele(o.stufe === 'auswahl' ? 'Festlegung' : 'C2', ohneSuche, einheiten.length);
    if (o.stufe === 'auswahl') return jeTeil.Festlegung.length ? ende() : ende({Festlegung: werteAuswahl(m, {einheiten, umfang}, o)});
    const f = o.festlegung, fuer = {A: einheiten.map(e => ({...e, w: benenne(e.a, f.dosis)})), C2: einheiten.filter(e => !e.z.ohneSuche).map(e => ({...e, w: tanhMittel(e.z.ende, besuche(e.z), f)}))};
    for (const t of ['A', 'C2']) werte(t, () => ({umfang: {n: fuer[t].length, ohneSuche: t === 'C2' ? ohneSuche : 0}, ...werteLage(fuer[t], t, f, k)}));
    const c2 = new Map(jeTeil.C2.length ? [] : fuer.C2.map(e => [e.s.id, e.w]));
    return ende(teile, {stellungen: fuer.A.map(e => ({id: e.s.id, gruppe: e.gruppe, schicht: e.schicht, massstab: e.s.quelle === 's' ? stand.get(e.s.partie) : m.katago.get(e.s.id), A: jeTeil.A.length ? null : e.w, C2: c2.get(e.s.id) || null}))});
  }

  /* Prüfung 2. Ein Urteil von einer anderen Stellung macht den Lauf ungültig, eine Absage von KataGo nimmt nur den Fall heraus. */
  const f = o.festlegung, lese = (z, was, erwartet) => { const u = K.urteil((z.katago || {})[was], erwartet); if (u.falsch) alle.push(`Vollständigkeit: ${z.art} ${z.id} ${was}: ${u.falsch}`); return u.vorsprung; };
  const lagen = [], c1Ohne = [];
  for (const s of p.lagen) {
    const z = da.get(`C1 ${s.id}`), st = hole(s);
    if (z.ohneSuche) { c1Ohne.push(s.id); continue; }
    const fehler = spieleNach(z, s, st);
    if (fehler) { jeTeil.C1.push(`Regel 9: ${s.id}: ${fehler}`); continue; }
    const punkte = {ausgang: [st.brett, st.gefangen], blatt: [M.ausText(z.sim.blatt), z.sim.blattGefangen], ende: [M.ausText(z.sim.ende), z.sim.endeGefangen]};
    const w = Object.fromEntries(Object.entries(punkte).map(([n, [b, g]]) => [n, wert(b, g, `${s.id} ${n}`)]));
    if (w.ende[0] !== z.ende[0][z.wahl]) { jeTeil.C1.push(`Regel 9: ${s.id}: Endstellung gehört nicht zur gelosten Simulation`); continue; }
    const kg = Object.fromEntries(Object.entries(L.fragenLage(s.id, st, z.sim, p.kontrollen.has(s.id))).map(([n, q]) => [n, lese(z, n, q)]));
    if (['ausgang', 'blatt', 'ende'].some(n => kg[n] === undefined)) c1Ohne.push(s.id); else lagen.push({s, w, kg});
  }
  const zuege = [], bOhne = [];
  for (const s of p.entscheidungen) {
    const z = da.get(`B ${s.id}`), st = hole(s), seite = vz(s.amZug);
    if (z.ohneSuche) { bOhne.push(s.id); continue; }
    const soll = X.waehleKandidaten(s.id, z.kinder);
    if (JSON.stringify(z.kandidaten.map(c => [c.feld, c.startgewicht])) !== JSON.stringify(soll)) { alle.push(`Vollständigkeit: B ${s.id}: nicht die gelosten Kandidaten`); continue; }
    if (z.kandidaten.some(c => c.ende.length !== 4 || c.ende.some(e => e.length !== X.ROLLOUTS || !e.every(Number.isFinite)))) { alle.push(`Regel 6: B ${s.id}: Rollout-Werte fehlen oder sind nicht endlich`); continue; }
    const kandidaten = z.kandidaten.map(c => {
      const nach = X.nachKandidat(st, c.feld), v = lese(z, String(c.feld), L.frageKandidat(s.id, st, c.feld)), b = benenne(wert(nach.brett, nach.gefangen, `${s.id} nach ${c.feld}`), f.dosis);
      const reihe = n => ({...tanhMittel(c.ende, Array.from({length: n}, (_, i) => i), f, seite), start: c.startgewicht});
      return {kg: v === undefined ? undefined : seite * v, B: {...Object.fromEntries(ALLE.map(n => [n, seite * b[n]])), start: c.startgewicht}, C3: reihe(X.ROLLOUTS), kurz: reihe(X.ROLLOUTS_KURZ)};
    });
    if (kandidaten.some(c => c.kg === undefined)) bOhne.push(s.id); else zuege.push({s, kandidaten});
  }
  if (alle.length) return ende();
  zuViele('C1', c1Ohne.length, p.lagen.length);
  const mitPaar = zuege.filter(e => S.paarquote(e.kandidaten.map(c => ({kg: c.kg, w: c.B})), 'heute') !== null), k512 = lagen.filter(l => l.kg.ende512 !== undefined);
  for (const t of ['B', 'C3']) {
    zuViele(t, bOhne.length, p.entscheidungen.length);
    if (mitPaar.length < k.mindestEntscheidungen) jeTeil[t].push(`Regel 8: nur ${mitPaar.length} Entscheidungen mit einem Paar`);
  }
  if (p.kontrollen.size - k512.length > k.ohneWert * p.kontrollen.size) jeTeil.C1.push(`Regel 10: nur ${k512.length} von ${p.kontrollen.size} Kontrollen mit ${K.BESUCHE_KONTROLLE} Besuchen`);
  const gleich = k512.filter(l => Math.sign(l.kg.ende) === Math.sign(l.kg.ende512)).length;
  if (!k512.length || gleich < k.gleicheSeite * k512.length) jeTeil.C1.push('Regel 10: KataGo sieht mit mehr Besuchen zu oft die andere Seite vorn');
  const anzahl = {n: zuege.length, ohneWert: bOhne.length, mitPaar: mitPaar.length};
  werte('C1', () => ({umfang: {n: lagen.length, ohneWert: c1Ohne.length}, ...werteEndstellung(lagen, f, k, m)}));
  werte('B', () => ({umfang: anzahl, ...werteZugpaar(mitPaar.map(e => ({s: e.s, kandidaten: e.kandidaten.map(c => ({kg: c.kg, w: c.B}))})), 'B', k)}));
  werte('C3', () => ({umfang: anzahl, ...werteZugpaar(mitPaar.map(e => ({s: e.s, kandidaten: e.kandidaten.map(c => ({kg: c.kg, w: c.C3, kurz: c.kurz}))})), 'C3', k)}));
  return ende(teile);
}

/* ── Text ───────────────────────────────────────────────────────────────── */
const komma = s => s.replace('.', ','), pz = x => x === null || x === undefined ? '–' : komma((100 * x).toFixed(1)) + ' %';
const pp = x => (x < 0 ? '−' : '+') + komma(Math.abs(100 * x).toFixed(1)), ci = c => c ? `[${pp(c[0])}; ${pp(c[1])}]` : '–';
const punkte = x => x === null ? '–' : (x < 0 ? '−' : '') + komma(Math.abs(x).toFixed(1));
const niveau = t => komma((100 * (1 - S.ALPHA[t])).toFixed(2)) + ' %';
const zeile = l => `| ${l.join(' | ')} |`, tabelle = (kopf, reihen) => [zeile(kopf), zeile(kopf.map((_, i) => i ? '---:' : '---')), ...reihen.map(zeile), ''];
const urteilText = u => !u ? 'KEIN URTEIL' : u.urteil + (u.gemischt.length ? ` (gemischt: ${u.gemischt.join(', ')})` : '');
const reihe = (v, b) => { const e = v[b].alle; return [NAME[b], pz(e.wert), e.diff === undefined ? 'Bezug' : pp(e.diff), e.ci ? ci(e.ci) : '–', e.ci95 ? ci(e.ci95) : '–']; };
function aufschluesselung(titel, v) {
  return ['', `<details><summary>${titel}, aufgeschlüsselt (Differenz zu heute in Prozentpunkten, 95 %)</summary>`, '',
    ...tabelle(['Untergruppe', 'heute', ...KANDIDATEN.map(b => NAME[b])], Object.keys(v.heute).filter(t => t !== 'alle').map(t => [t, pz(v.heute[t].wert), ...KANDIDATEN.map(b => v[b][t].diff === undefined ? '–' : `${pp(v[b][t].diff)} ${ci(v[b][t].ci95)}`)])), '</details>', ''];
}
const TITEL = {A: 'A, Lage auf dem Brett', B: 'B, Zugpaar auf dem Brett', C1: 'C1, Endstellung selbst', C2: 'C2, Lage wie in Q', C3: 'C3, Zugpaar nach Rollouts', Festlegung: 'Festlegungen aus der Auswahl'};
function bericht(a) {
  const z = ['<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->', `# Messlatte für die Stellungsbewertung: ${a.stufe}`, '',
    `- Festlegung: \`${L.DOC}\``, `- Commit \`${a.commit}\`, Bewerter und Suche am Stand \`${a.stand}\``, ...(a.festlegung ? [`- Dosis, Teiler und Nullpunkte: \`${L.FESTLEGUNG}\`, SHA-256 \`${a.festlegung}\``] : []),
    `- **${a.gueltig ? 'Gültig' : 'KEIN URTEIL'}**${a.gueltig ? '' : a.gruende.length ? ' (ganzer Lauf)' : ' für mindestens einen Teil'}`, ''];
  for (const [t, r] of Object.entries(a.teile)) {
    z.push(`## ${TITEL[t]}`, '');
    if (!r.gueltig) { z.push('**KEIN URTEIL.** Gründe:', '', ...r.gruende.slice(0, 20).map(g => `- ${g}`), ...(r.gruende.length > 20 ? [`- und ${r.gruende.length - 20} weitere`] : []), ''); continue; }
    if (t === 'Festlegung') {
      const f = r.festlegung;
      z.push(`${r.umfang.A} Stellungen, davon ${r.umfang.ohneSuche} ohne Suche.`, '', ...tabelle(['Dosis g', 'AUC im Selbstspiel'], r.dosen.map(d => [d.g === f.dosis ? `**${d.g}**` : String(d.g), komma((100 * d.auc).toFixed(3)) + ' %'])),
        `Mittlerer Betrag des tanh-Werts beim heutigen Bewerter: ${komma(r.ziel.toFixed(4))}.`, '', ...tabelle(['Bewerter', 'Teiler'], ALLE.map(b => [NAME[b], komma(String(f.teiler[b]))])), 'Die Nullpunkte stehen in `festlegung.json`.', '');
      continue;
    }
    const alpha = niveau(t), hauptkopf = m => ['Bewerter', m, 'Differenz', alpha, '95 %'];
    z.push(...tabelle(['Kandidat', 'Urteil'], KANDIDATEN.map(b => [NAME[b], urteilText(r.urteile[b])])));
    if (t === 'A' || t === 'C2') {
      z.push(`${r.umfang.n} Stellungen${r.umfang.ohneSuche ? `, ${r.umfang.ohneSuche} ohne Suche` : ''}. AUC; Differenz und Intervalle in Prozentpunkten gegen heute.`, '');
      for (const [q, n] of [['selbst', 'Selbstspiel, Maßstab Sieger nach GNU Go (Hauptmaß)'], ['archiv', 'Archiv, Maßstab KataGo']]) z.push(`**${n}**`, '', ...tabelle(hauptkopf('AUC'), ALLE.map(b => reihe(r[q], b))), ...aufschluesselung(n, r[q]));
      z.push('**Vorzeichen-Trefferquote** (beschreibend, Nullpunkte aus der Auswahl)', '', ...tabelle(['Bewerter', 'Selbstspiel', '95 %', 'Archiv', '95 %'], ALLE.map(b => [NAME[b], ...['selbst', 'archiv'].flatMap(q => { const e = r[`vorzeichen_${q}`][b]; return [pz(e.wert), e.ci95 ? `[${pz(e.ci95[0])}; ${pz(e.ci95[1])}]` : '–']; })])));
    } else if (t === 'C1') {
      z.push(`${r.umfang.n} Stellungen, ${r.umfang.ohneWert} ohne Wert. Geurteilt wird an der Endstellung im Selbstspiel.`, '');
      for (const [q, n] of [['selbst', 'Selbstspiel'], ['archiv', 'Archiv']]) {
        z.push(`**${n}, AUC an drei Punkten** (Maßstab KataGo an derselben Stellung)`, '', ...tabelle(['Bewerter', 'Ausgang', 'Blatt', 'Ende', 'Differenz am Ende', alpha, '95 %'], ALLE.map(b => [NAME[b], ...['ausgang', 'blatt', 'ende'].map(p => pz(r.punkte[p][q][b].alle.wert)), ...reihe(r.punkte.ende[q], b).slice(2)])),
          ...aufschluesselung(`${n}, Endstellung`, r.punkte.ende[q]));
      }
      z.push('**Was die beiden Schritte verändern** (KataGo, Punkte aus Sicht der suchenden Seite)', '', ...tabelle(['Schritt', 'Seite wechselt', 'Änderung im Mittel', 'Betrag im Mittel'], ['selbst', 'archiv'].flatMap(q => Object.entries(r.schritte[q]).map(([n, s]) => [`${n}, ${q === 'selbst' ? 'Selbstspiel' : 'Archiv'}`, pz(s.seitenwechsel), punkte(s.aenderung), punkte(s.betrag)]))),
        `Zwischen ${K.BESUCHE} und ${K.BESUCHE_KONTROLLE} Besuchen derselben Endstellung wechselt die Seite in ${pz(1 - r.besuche.gleicheSeite)} von ${r.besuche.n} Fällen.`, '',
        `Gegenprobe zur reinen Stellung: An ${r.stufeA.n} Archivstellungen sieht KataGo in ${pz(r.stufeA.gleicheSeite)} dieselbe Seite vorn wie in Stufe A, mittlere Abweichung ${punkte(r.stufeA.betrag)} Punkte.`, '');
    } else {
      z.push(`${r.umfang.mitPaar} Entscheidungen mit mindestens einem Paar, ${r.umfang.n - r.umfang.mitPaar} ohne Paar, ${r.umfang.ohneWert} ohne Wert.`, '', ...tabelle(hauptkopf('Paar-Trefferquote'), [...ALLE, 'start'].map(b => reihe(r.zug, b))), ...aufschluesselung('Alle Entscheidungen', r.zug));
      if (t === 'C3') z.push(`**Kontrolle mit bekanntem Ausgang:** heute minus ohne Übertragung ${pp(r.kontrolle.diff)} ${ci(r.kontrolle.ci95)}, also **${r.kontrolle.ergebnis}**.`, '', KONTROLLE[r.kontrolle.ergebnis], '',
        `**Nur die ersten ${X.ROLLOUTS_KURZ} Rollouts**, ohne Urteil`, '', ...tabelle(['Bewerter', 'Paar-Trefferquote', 'Differenz', '95 %'], ALLE.map(b => { const e = reihe(r.kurz, b); return [e[0], e[1], e[2], e[4]]; })));
    }
  }
  return z.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}
const KONTROLLE = {'heute klar besser': 'Das Maß erkennt eine Änderung, die im Spiel geholfen hat.', 'nicht zu unterscheiden': '„Nicht bestanden“ in C3 sagt damit auch über die Kandidaten nichts aus.', 'ohne Übertragung klar besser': 'C3 widerspricht der Spielmessung. Aus C3 folgt kein Vorschlag.'};

/* ── Alle fünf Teile in einer Zeile (§6) ────────────────────────────────── */
function gesamtText(p1, p2) {
  if (p1.festlegung !== p2.festlegung || p1.stand !== p2.stand) throw new Error('Die beiden Prüfungen beruhen auf verschiedenen Festlegungen oder Ständen');
  const teile = {...p1.teile, ...p2.teile}, u = (t, b) => teile[t] && teile[t].gueltig ? teile[t].urteile[b] : null, kontrolle = teile.C3 && teile.C3.gueltig ? teile.C3.kontrolle.ergebnis : null, ja = x => x === null ? 'offen' : x ? 'ja' : 'nein';
  return ['<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->', '# Messlatte für die Stellungsbewertung: alle fünf Teile', '',
    ...tabelle(['Kandidat', 'A', 'B', 'C1', 'C2', 'C3'], KANDIDATEN.map(b => [NAME[b], ...['A', 'B', 'C1', 'C2', 'C3'].map(t => urteilText(u(t, b)))])),
    `Kontrolle in C3: ${kontrolle || 'KEIN URTEIL'}.`, '', '**Voraussetzung für den nächsten Schritt erfüllt?** Jeder braucht eine eigene Vorabfestlegung und ein eigenes Go.', '',
    ...tabelle(['Kandidat', 'Aufgabeprüfung auf dem Brett', 'Zugbewertung an der Wurzel', 'am Ende der Rollouts'], KANDIDATEN.map(b => { const e = S.einsatzorte(Object.fromEntries(['A', 'B', 'C1', 'C2', 'C3'].map(t => [t, u(t, b)])), kontrolle); return [NAME[b], ja(e.aufgabe), ja(e.zugbewertung), ja(e.rolloutEnde)]; }))].join('\n').trimEnd() + '\n';
}
/* Sucht je Prüfung genau ein Ergebnis im Repo, das nicht als ganzer Lauf ungültig ist; dazu das gerade entstandene in o.aus. Ein einzelner ungültiger Teil
   steht in der Tabelle als KEIN URTEIL. */
function gesamt(o) {
  const wurzel = path.join(o.wurzel || M.WURZEL, L.ERGEBNISSE), dateien = fs.existsSync(wurzel) ? fs.readdirSync(wurzel).map(n => path.join(wurzel, n, 'ergebnis.json')) : [];
  const da = [path.join(o.aus, 'ergebnis.json'), ...dateien].filter(f => fs.existsSync(f)).map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), such = st => da.filter(e => e.stufe === st && !e.gruende.length);
  const [p1, p2] = [such('pruefung1'), such('pruefung2')];
  if (p1.length !== 1 || p2.length !== 1) { console.log(`Gesamttabelle entfällt: ${p1.length}-mal Prüfung 1, ${p2.length}-mal Prüfung 2 (verlangt: je einmal)`); return 0; }
  fs.writeFileSync(path.join(o.aus, 'gesamt.md'), gesamtText(p1[0], p2[0]));
  return 0;
}

/* ── Bericht schreiben ──────────────────────────────────────────────────── */
const leseZeilen = datei => zlib.gunzipSync(fs.readFileSync(datei)).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
function ladeLauf(dir) {
  const namen = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [], lies = (muster, f) => namen.filter(n => muster.test(n)).flatMap(n => f(path.join(dir, n)));
  return {zeilen: lies(/^roh-\d+\.jsonl\.gz$/, leseZeilen), original: lies(/^original-\d+\.jsonl\.gz$/, leseZeilen), metas: lies(/^meta-\d+\.json$/, f => [JSON.parse(fs.readFileSync(f, 'utf8'))])};
}
function schreibe(o) {
  let a, lauf = null;
  try {
    const m = o.material || M.baue(M.liesQuellen()), meta = JSON.parse(fs.readFileSync(path.join(o.alt, 'meta.json'), 'utf8')), E = X.ladeEngine(path.join(o.alt, 'index-werkzeug.html'));
    X.setzeStandard(E);
    lauf = ladeLauf(o.roh);
    a = auswerten(m, o.rechner || {bewerte: (b, g) => X.bewerte(E, b, g), farbtausch: (b, g) => X.farbtausch(E, b, g)}, lauf,
      {stufe: o.stufe, commit: o.commit, werkzeug: meta.werkzeug, festlegung: o.stufe === 'auswahl' ? null : o.festlegung || L.ladeFestlegung(), lauf: process.env.GITHUB_RUN_ID});
  } catch (e) {
    /* Prüfsummen, unlesbare oder fehlende Dateien: kein Urteil, der Grund steht im Bericht */
    console.error(e.stack || String(e));
    a = {stufe: o.stufe, commit: o.commit, stand: M.STAND, festlegung: null, gueltig: false, gruende: [`Abbruch: ${e.message}`], teile: Object.fromEntries(TEILE[o.stufe].map(t => [t, {gueltig: false, gruende: [`Abbruch: ${e.message}`]}]))};
  }
  fs.mkdirSync(o.aus, {recursive: true});
  const {stellungen, ...rest} = a;
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(rest, null, 1) + '\n');
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), bericht(a));
  /* Daten zum Nachrechnen, nur für gültige Teile */
  const gilt = t => a.teile[t].gueltig;
  if (o.stufe === 'auswahl' && a.gueltig) fs.writeFileSync(path.join(o.aus, 'festlegung.json'), JSON.stringify(a.teile.Festlegung.festlegung, null, 1) + '\n');
  if (o.stufe === 'pruefung1' && (gilt('A') || gilt('C2'))) L.schreibeZeilen(path.join(o.aus, 'stellungen.jsonl.gz'), stellungen);
  const zeilen = o.stufe === 'pruefung2' && lauf ? lauf.zeilen.filter(z => z.art === 'C1' ? gilt('C1') : gilt('B') || gilt('C3')) : [];
  if (zeilen.length) L.schreibeZeilen(path.join(o.aus, 'rohdaten.jsonl.gz'), zeilen);
  console.log(a.gueltig ? 'Bericht gültig' : 'KEIN URTEIL, Gründe in bericht.md');
  return a.gueltig ? 0 : 1;
}

module.exports = {KANDIDATEN, ALLE, NAME, TEILE, TEILMENGEN, benenne, tanhMittel, besuche, nullpunktSchluessel, vergleiche, spieleNach, auswerten, bericht, gesamtText, gesamt, ladeLauf, schreibe};
