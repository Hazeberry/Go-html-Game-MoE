// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Hilfen für tests/zugpaare.js und tests/zugpaare-gegenproben.js (keine Suite). Alles hier ist erfunden: Entscheidungen mit bekannter Antwort, zufällige regelgerechte
   Partien und dazu passende Rohdaten. Das Archiv des Projekts und die Rohdaten aus Prüfung 2 werden nicht gelesen.

   werkzeug(name) lädt ein Modul des geprüften Werkzeugs. Die Gegenproben zeigen damit auf eine Kopie mit einem eingebauten Fehler (ZUGPAARE_WERKZEUG). */
'use strict';
const fs = require('fs'), path = require('path');
const {mulberry32} = require('../auswertung/endspiel/passregel-lib.js');
const ORDNER = process.env.ZUGPAARE_WERKZEUG || path.join(__dirname, '..', 'auswertung', 'zugpaare');
const werkzeug = name => require(path.join(ORDNER, `${name}.js`));
const M = require('../auswertung/bewertung-messlatte/material.js');

const ZEITEN = [80, 120, 160, 200], TEILE = 6;
function zufall(saat) { const z = mulberry32(saat); return {z, ganz: n => Math.floor(z() * n), normal: () => Math.sqrt(-2 * Math.log(1 - z())) * Math.cos(2 * Math.PI * z())}; }

/* ── Entscheidungen mit bekannter Antwort ───────────────────────────────── */
/* kg(k): KataGos Vorsprung. wert(k): Bewerter direkt nach dem Zug. roll(k): Wert eines Rollouts. besuche(k, alle): Besuche. teile(k, w): sechs Teile mit Summe w.
   k = {start, rang, lp (Logarithmus des Startgewichts), kg, e (Entscheidung), R (Zufall)}. Archivgruppen haben mehrere Entscheidungen, Selbstspielgruppen eine. */
const zerteile = R => w => { const t = [20 * (R.ganz(5) - 2), 5 * (R.ganz(9) - 4), 3 * R.ganz(60), -3 * R.ganz(60), 10 * (R.ganz(7) - 3)]; return [...t, w - t.reduce((a, b) => a + b, 0)]; };
function welt({n = 640, saat = 1, archivGruppen = 146, streuung = 0.5, kg = k => 2 * k.lp + 6 * k.R.normal(), wert = k => 5 * Math.round(8 * k.R.normal()), roll = null, besuche = null, teile = null, rollTeile = null, rollouts = 512} = {}) {
  const R = zufall(saat), zerlege = zerteile(R), aus = [];
  for (let i = 0; i < n; i++) {
    const selbst = i % 2 === 0, j = i >> 1, e = {id: `e${i}`, gruppe: selbst ? `s${i}` : `a${j % archivGruppen}`, quelle: selbst ? 's' : (j >> 2) % 2 ? 'f' : 'g', t: ZEITEN[j % 4], amZug: 1 + (j >> 3) % 2};
    const breite = Math.exp(streuung * R.normal()), lo = Array.from({length: 16}, () => breite * R.normal()).sort((a, b) => b - a), summe = lo.reduce((s, x) => s + Math.exp(x), 0);
    const kinder = lo.map((x, r) => ({start: Math.exp(x) / summe, lp: x - Math.log(summe), rang: r + 1, los: R.z(), e, R})).sort((a, b) => a.los - b.los).slice(0, 8);
    for (const k of kinder) k.kg = kg(k);
    e.kandidaten = kinder.map(k => {
      const w = wert(k), rolls = Array.from({length: rollouts}, () => (roll || (() => w + 60 * k.R.normal()))(k, w)).map(Math.round), rt = rolls.slice(0, 64).map(x => (rollTeile || (r => zerlege(r)))(x, k));
      return {start: k.start, rang: k.rang, kg: k.kg, besuche: besuche ? besuche(k, kinder) : R.ganz(12), heute: w, teile: teile ? teile(k, w) : zerlege(w), roll: rolls, rollTeile: Array.from({length: TEILE}, (_, t) => rt.map(x => x[t]))};
    });
    aus.push(e);
  }
  return aus;
}
/* Ausgangsstellungen für 1b: je Schicht mehrere, wert(l) ist der Bewerter aus Sicht von Schwarz */
function lagen({n = 900, saat = 2, archivGruppen = 146, wert = l => 5 * Math.round(8 * l.R.normal())} = {}) {
  const R = zufall(saat);
  return Array.from({length: n}, (_, i) => {
    const selbst = i % 3 !== 0, j = Math.floor(i / 3), q = selbst ? 's' : j % 2 ? 'g' : 'f', t = (selbst ? [120, 160, 200, 240, 280] : [80, 100, 120, 160, 200])[i % 5], l = {id: `l${i}`, gruppe: selbst ? `s${i}` : `a${j % archivGruppen}`, quelle: q, t, schicht: `${q}|${t}|${1 + (i >> 2) % 2}`, kg: 15 * R.normal(), R};
    l.heute = wert(l); delete l.R;
    return l;
  });
}
/* Vergleiche Zug gegen Favorit für 5a, für B (nur 80 bis 200) und zusätzliches C1. art(f, R) liefert 'gleich' (keine Abweichung) oder den Unterschied in Punkten oder null. */
function vergleiche({saat = 3, nB = 636, nC1 = 1800, archivGruppen = 146, art = (f, R) => R.z() < 0.75 ? 'gleich' : 8 * R.normal()} = {}) {
  const R = zufall(saat), aus = [];
  for (const [menge, n] of [['B', nB], ['C1', nC1]]) for (let i = 0; i < n; i++) {
    const selbst = i % 2 === 0, j = i >> 1, t = (menge === 'B' ? ZEITEN : selbst ? [120, 160, 200, 240, 280] : [80, 100, 120, 160, 200])[j % (menge === 'B' ? 4 : 5)];
    const f = {id: `${menge}${i}`, gruppe: selbst ? `s${menge === 'B' ? i : i + 400}` : `a${j % archivGruppen}`, quelle: selbst ? 's' : (j >> 2) % 2 ? 'f' : 'g', t, amZug: 1 + (j >> 3) % 2, menge}, a = art(f, R);
    aus.push({...f, abweichung: a !== 'gleich', unterschied: a === 'gleich' ? null : a});
  }
  return aus;
}
const gruppenVon = (...listen) => [...new Set(listen.flat().map(x => x.gruppe))];

/* ── Künstliches Material: zufällige regelgerechte Partien ──────────────── */
/* zuege Halbzüge ab Schwarz; anfang gibt die ersten vor (gleicher Anfang = gleiche Gruppe) */
function partie(R, zuege, anfang = []) {
  const s = new M.Spiel(), aus = [];
  for (const i of anfang) { const f = s.setze(i, 1 + aus.length % 2); if (f) throw new Error(f); aus.push(i); }
  while (aus.length < zuege) {
    const farbe = 1 + aus.length % 2, vorher = {brett: s.brett, gefangen: {...s.gefangen}};
    let gesetzt = false;
    for (let k = 0; k < 400 && !gesetzt; k++) {
      const i = R.ganz(M.N), t = new M.Spiel(vorher.brett, vorher.gefangen, {geschichte: false});
      if (vorher.brett[i] || t.setze(i, farbe) || s.gesehen.has(t.text())) continue;
      s.setze(i, farbe); aus.push(i); gesetzt = true;
    }
    if (!gesetzt) aus.push(-1);
  }
  return {zuege: aus, brett: s.brett, gefangen: s.gefangen};
}
/* nSelbst Selbstspielpartien, je zwei der letzten Hälfte mit gleichem Anfang; nBloecke Archivblöcke zu vier Partien */
function quellen({nSelbst = 40, nBloecke = 10, saat = 11} = {}) {
  const R = zufall(saat), partien = [], archiv = [];
  for (let i = 0; i < nSelbst; i++) {
    const p = partie(R, 290, i > nSelbst / 2 && i % 2 ? partien[i - 1].zuege.slice(0, 80) : []);
    partien.push({seed: 1000 + i, zuege: p.zuege, hash: M.brettHash(p.brett), standHarness: 1, gnu: null});
  }
  for (const q of ['g', 'f']) for (let nr = 1; nr <= 2 * nBloecke; nr++) { const p = partie(R, 210); archiv.push({quelle: q, nr, ki: nr % 2 ? 2 : 1, zuege: p.zuege, gefangen: p.gefangen}); }
  return {partien, archiv, katago: new Map()};
}
/* Größen für das Material der Messlatte und für die Zugpaar-Diagnose, klein genug für Sekunden */
const KLEIN = {seedStart: null, partien: null, archivPartien: null, auswahlPartien: 6, auswahlBloecke: 2, stufeB: [], paarSelbst: 12, lagenSelbst: 26, gegenprobe: 0, farbtausch: 0, gnuProbe: 0, kontrollen: 2, ohneWert: 0.5, mindestEntscheidungen: 1, gleicheSeite: 0,
  ziehungen: 20, teile: {auswahl: 1, pruefung1: 1, pruefung2: 1}, soll: null};
const LAUF = {teile: 2, ziehungen: 40, farbtausch: 5, wiederholung: 4, ohneUrteil: 0.05, wiederholungPunkte: 1};

/* ── Künstliche Rohdaten: Gespeichertes und wiederholter Lauf, in sich stimmig ─ */
/* „Gespeichert“ ist, was die künstlichen Rohdaten der Messlatte zu diesem Material hergeben, und ihr eigener Bericht rechnet das ergebnis.json dazu. So prüfen
   die Tests gegen das echte Format von Prüfung 2, ohne ihre Daten anzufassen. */
const MA = require('./bewertung-messlatte-attrappe.js'), {COMMIT, WERKZEUG, katagoAntwort} = MA;
/* Bewerter ohne Engine: Steine, Freiheiten und Gefangene nach §4, Übertragung und Benson erfunden. Bei getauschten Farben wechseln beide das Vorzeichen. */
const RECHNER = {zerlege(brett, gefangen, seite) {
  const g = 3 - seite, s = {1: 0, 2: 0}, frei = {1: 0, 2: 0}, fertig = new Set(), saldo = f => { let a = 0; brett.forEach((c, i) => { if (c) a += (c === seite ? 1 : -1) * ((i * f) % 7); }); return a; };
  brett.forEach((c, i) => { if (!c) return; s[c]++; if (fertig.has(i)) return; const kette = [i], luft = new Set(); fertig.add(i); for (const k of kette) for (const n of M.NACHBARN[k]) { if (!brett[n]) luft.add(n); else if (brett[n] === c && !fertig.has(n)) { fertig.add(n); kette.push(n); } } frei[c] += luft.size; });
  const teile = [20 * (gefangen[seite] - gefangen[g]), 5 * (s[seite] - s[g]), 3 * frei[seite], -3 * frei[g], 10 * saldo(3), saldo(5)];
  return {heute: teile.reduce((a, b) => a + b, 0), teile};
}};
const MESSRECHNER = {bewerte(b, g) { const z = RECHNER.zerlege(b, g, 1); return [z.heute, 0, 0, z.heute - z.teile[4]]; }, farbtausch: () => true};
const vz = f => f === 1 ? 1 : -1;
const FESTLEGUNG = {dosis: 0, teiler: {heute: 200, zaehl: 1, gebiet: 1, misch: 200, ohne: 200}, nullpunkte: {}, sha: 'c'.repeat(64)};
/* Rückgabe {pruefung2: {zeilen, ergebnis}, lauf: {zeilen, original, metas}, mitPaar, ohneSuche} */
function rohsatz(m, {saat = 21} = {}) {
  const X = require('../auswertung/bewertung-messlatte/engine.js'), L = require('../auswertung/bewertung-messlatte/lauf.js'), B = require('../auswertung/bewertung-messlatte/bericht.js'), P = werkzeug('plan');
  const R = zufall(saat), hole = s => M.hole(m, s), antwort = frage => ({frage, antwort: katagoAntwort(frage)}), roh = MA.rohdaten(m, 'pruefung2', {rechner: MESSRECHNER, saat, festlegung: FESTLEGUNG});
  /* Wurzelliste, wie die Suche sie hinterlässt: Gespielt ist das erste Kind mit den meisten Besuchen, die erste Simulation ging an das erste mit dem größten
     Startgewicht, die Summe ist 1. gleich: Ein späteres Kind teilt sich den ersten Platz. */
  const wurzelliste = (felder, zug, wurzelkind, gleich) => {
    const l = [...felder], n = f => wurzelkind.filter(x => x === f).length, i = l.findIndex(f => n(f) === n(zug)), j = l.indexOf(zug); [l[i], l[j]] = [l[j], l[i]];
    const g = l.map((_, k) => Math.exp(-k / 6 + 0.6 * R.normal())), a = l.indexOf(wurzelkind[0]), b = g.indexOf(Math.max(...g)); [g[a], g[b]] = [g[b], g[a]]; if (gleich && a < l.length - 1) g[a + 1 + R.ganz(l.length - 1 - a)] = g[a];
    const s = g.reduce((x, y) => x + y, 0); return l.map((f, k) => [f, g[k] / s]);
  };
  const alt = roh.zeilen, B0 = alt.filter(z => z.art === 'B');
  /* Die Messlatte sah sich die Wurzelliste nicht an, ihre künstlichen Simulationen passen deshalb nicht dazu: Felder eins zu eins auf die Liste umschreiben */
  for (const z of B0) { const l = [...new Set(z.wurzelkind)], auf = f => z.kinder[l.indexOf(f)][0]; z.zug = auf(z.zug); z.wurzelkind = z.wurzelkind.map(auf); }
  B0.forEach((z, i) => { z.kinder = wurzelliste(z.kinder.map(k => k[0]), z.zug, z.wurzelkind, i % 4 === 0); const p = new Map(z.kinder); for (const k of z.kandidaten) k.startgewicht = p.get(k.feld); });
  /* Eine Ausgangsstellung ohne Suche. Aus ihrer Gruppe stammt sonst nichts, sie darf deshalb nicht gezogen werden. */
  const zahl = new Map(); for (const s of [...m.entscheidungen, ...m.lagen]) zahl.set(s.gruppe, (zahl.get(s.gruppe) || 0) + 1);
  const allein = m.lagen.find(s => s.quelle === 's' && zahl.get(s.gruppe) === 1), k = alt.findIndex(z => z.art === 'C1' && z.id === allein.id);
  alt[k] = {art: 'C1', id: allein.id, stellung: alt[k].stellung, ohneSuche: 'Pass vor der Suche'};
  const a = B.auswerten(m, MESSRECHNER, roh, {stufe: 'pruefung2', commit: COMMIT, werkzeug: WERKZEUG, festlegung: FESTLEGUNG});
  if (!a.teile.B.gueltig || !a.teile.C3.gueltig) throw new Error(`künstliche Prüfung 2 ungültig: ${JSON.stringify([a.gruende, a.teile.B.gruende, a.teile.C3.gruende])}`);

  /* Der wiederholte Lauf: dieselben Werte noch einmal, dazu neue Rollouts, Teile, Urteile und die verschobenen Stellungen */
  const plan = P.plane(m, alt, LAUF, {}), nachId = new Map(alt.map(z => [`${z.art} ${z.id}`, z])), neu = [], original = [];
  const fragen = (z, s, st) => { const l = P.fehlendeUrteile(z); if (l.length) z.neu = Object.fromEntries(l.map(f => [f, antwort(L.frageKandidat(s.id, st, f))])); return z; };
  for (const s of plan.B) {
    const st = hole(s), v = vz(s.amZug), {katago, ende, kandidaten, ...z} = nachId.get(`B ${s.id}`);
    z.kandidaten = kandidaten.map(c => {
      const heute = Array.from({length: 512}, (_, i) => i < 64 ? v * c.ende[0][i] : R.ganz(601) - 300), t = heute.slice(0, 64).map((h, i) => { const u = v * (c.ende[0][i] - c.ende[3][i]), r = [20 * (R.ganz(5) - 2), 5 * (R.ganz(9) - 4), 3 * R.ganz(60), -3 * R.ganz(60), u]; return [...r, h - r.reduce((x, y) => x + y, 0)]; });
      return {feld: c.feld, startgewicht: c.startgewicht, heute, teile: Array.from({length: TEILE}, (_, j) => t.map(x => x[j])), fingerabdruck: M.sha256(JSON.stringify(c.ende))};
    });
    if (plan.farbtausch.has(s.id)) z.farbtausch = {bretter: 65 * kandidaten.length, falsch: 0};
    fragen(z, s, st);
    if (plan.wiederholung.has(s.id)) { const f = P.wiederholtesFeld(z), w = antwort(L.frageKandidat(s.id, st, f)); w.antwort.scoreLead += 0.25; z.wiederholt = {[f]: w}; }
    neu.push(z);
  }
  for (const s of plan.zusatz) {
    const st = hole(s), a0 = nachId.get(`C1 ${s.id}`), felder = [];
    if (a0) felder.push(...new Set([a0.zug, ...a0.wurzelkind]));
    while (felder.length < 16) { const i = R.ganz(M.N); if (!felder.includes(i) && new M.Spiel(st.brett, st.gefangen).setze(i, s.amZug) === null) felder.push(i); }
    let {zug, q, wurzelkind} = a0 || {};
    if (!a0) { wurzelkind = Array.from({length: X.SIMULATIONEN}, () => felder[R.ganz(16)]); const n = felder.map(f => wurzelkind.filter(x => x === f).length); zug = felder[n.indexOf(Math.max(...n))]; q = 2 * R.z() - 1; original.push({art: 'original', id: s.id, zug, q}); }
    neu.push(fragen({art: 'C1', id: s.id, stellung: M.stellungsHash(st.brett, st.gefangen, s.amZug), zug, q, wurzelkind, kinder: wurzelliste(felder, zug, wurzelkind, R.z() < 0.2)}, s, st));
  }
  const metas = Array.from({length: LAUF.teile}, (_, teil) => ({teil, commit: COMMIT, stand: M.STAND, index: M.SHA_INDEX, werkzeug: WERKZEUG, katago: M.KATAGO_SHA, netz: M.NETZ_SHA, umgebung: {cpu: 'Attrappe'}}));
  return structuredClone({pruefung2: {zeilen: alt, ergebnis: a}, lauf: {zeilen: neu, original, metas}, mitPaar: a.teile.B.umfang.mitPaar, ohneSuche: allein});
}

/* ── Ganzer Weg im Kleinen mit echter Engine ────────────────────────────── */
const WINZIG = {...KLEIN, auswahlPartien: 2, auswahlBloecke: 1, paarSelbst: 2, lagenSelbst: 4, kontrollen: 0, teile: {auswahl: 1, pruefung1: 1, pruefung2: 1}};
const WINZIG_LAUF = {...LAUF, farbtausch: 2, wiederholung: 2, ziehungen: 20, ohneUrteil: 0};
const winzig = q => M.baue({...q, katago: new Map()}, WINZIG);
const gespeichertesLesen = dir => JSON.parse(fs.readFileSync(path.join(dir, 'pruefung2.json'), 'utf8'));
/* Als Kindprozess von tests/zugpaare.js: <auftrag.json> messlatte | teil <i> | gegenprobe <i>. „messlatte“ stellt mit dem Werkzeug der Messlatte das her, was sonst
   aus Prüfung 2 gespeichert ist. */
async function kind([datei, befehl, nr]) {
  const a = JSON.parse(fs.readFileSync(datei, 'utf8')), material = winzig(a.quellen);
  if (befehl !== 'messlatte') return werkzeug('lauf')[befehl]({teil: Number(nr), alt: a.alt, aus: a.roh, katago: a.katago, katagoBild: a.katago, modell: a.modell, material, pruefung2: gespeichertesLesen(a.gespeichert), konfig: WINZIG_LAUF, soll: {}});
  const L = require('../auswertung/bewertung-messlatte/lauf.js'), B = require('../auswertung/bewertung-messlatte/bericht.js'), X = require('../auswertung/bewertung-messlatte/engine.js'), log = console.log;
  console.log = () => {}; await L.teil({stufe: 'pruefung2', teil: 0, alt: a.alt, aus: a.gespeichert, material, festlegung: FESTLEGUNG, katago: a.katago, katagoBild: a.katago, modell: a.modell}); console.log = log;
  const E = X.ladeEngine(path.join(a.alt, 'index-werkzeug.html')), lauf = B.ladeLauf(a.gespeichert); X.setzeStandard(E);
  const e = B.auswerten(material, {bewerte: (b, g) => X.bewerte(E, b, g), farbtausch: () => true}, {...lauf, metas: lauf.metas.map(x => ({...x, katago: M.KATAGO_SHA, netz: M.NETZ_SHA}))}, {stufe: 'pruefung2', commit: lauf.metas[0].commit, werkzeug: lauf.metas[0].werkzeug, festlegung: FESTLEGUNG});
  if (!e.teile.B.gueltig || !e.teile.C3.gueltig) throw new Error(`Messlatte im Kleinen ungültig: ${JSON.stringify([e.gruende, e.teile.B.gruende])}`);
  fs.writeFileSync(path.join(a.gespeichert, 'pruefung2.json'), JSON.stringify({zeilen: lauf.zeilen, ergebnis: e}));
}

module.exports = {ORDNER, werkzeug, M, ZEITEN, zufall, zerteile, welt, lagen, vergleiche, gruppenVon, quellen, KLEIN, LAUF, COMMIT, WERKZEUG, RECHNER, rohsatz, WINZIG_LAUF, winzig, gespeichertesLesen};
if (require.main === module) kind(process.argv.slice(2)).catch(e => { console.error(e.stack); process.exitCode = 1; });
