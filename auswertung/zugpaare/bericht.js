// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md): Gültigkeit (§6), Aufbereitung der Rohdaten und Text.

   auswerten() ist rein: Material, Rechner (Bewerter), Gespeichertes und Rohdaten hinein, Ergebnis heraus. Ungültig heißt KEIN URTEIL mit Grund und ohne eine
   einzige Ergebniszahl. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const M = require('../bewertung-messlatte/material.js'), X = require('../bewertung-messlatte/engine.js'), K = require('../bewertung-messlatte/katago.js'), S = require('../bewertung-messlatte/statistik.js'), L = require('../bewertung-messlatte/lauf.js');
const P = require('./plan.js'), Z = require('./engine.js'), F = require('./fragen.js'), T = require('./statistik.js'), A = require('./lauf.js');

const TOLERANZ = 1e-12, SUMME_TOLERANZ = 1e-9, AUSWAHL = {mctsFPU: 0.45, puctC: 1.4}, vz = amZug => amZug === 1 ? 1 : -1, gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const alleEndlich = l => Array.isArray(l) && l.every(Number.isFinite);

/* ── Rohdaten prüfen (§6) ───────────────────────────────────────────────── */
function pruefeKopf(teile, metas, o, alle) {
  const soll = {commit: o.commit, stand: M.STAND, index: M.SHA_INDEX, werkzeug: o.werkzeug, katago: M.KATAGO_SHA, netz: M.NETZ_SHA};
  for (let t = 0; t < teile; t++) {
    const k = metas.filter(x => x.teil === t);
    if (k.length !== 1) { alle.push(`Vollständigkeit: Teil ${t} hat ${k.length} Kopfdateien`); continue; }
    for (const [f, w] of Object.entries(soll)) if (k[0][f] !== w) alle.push(`${['katago', 'netz'].includes(f) ? 'Regel 8' : 'Regel 1'}: Teil ${t}: ${f} ist ${String(k[0][f]).slice(0, 12)} statt ${String(w).slice(0, 12)}`);
  }
  if (metas.some(x => !(x.teil >= 0 && x.teil < teile))) alle.push('Vollständigkeit: Kopfdatei eines fremden Teils');
}
/* Genau die Datensätze des Plans, jeder einmal */
function ordne(soll, zeilen, alle, was) {
  const namen = new Set(soll), da = new Map();
  for (const z of zeilen) {
    const k = `${z.art} ${z.id}`;
    if (!namen.has(k)) alle.push(`Vollständigkeit: ${was} ${k} gehört nicht zum Plan`); else if (da.has(k)) alle.push(`Vollständigkeit: ${was} ${k} doppelt`); else da.set(k, z);
  }
  const fehlt = soll.filter(k => !da.has(k));
  if (fehlt.length) alle.push(`Vollständigkeit: ${was}: ${fehlt.length} Datensätze fehlen, zuerst ${fehlt[0]}`);
  return da;
}
/* Nr. 7, ergänzt in Nachtrag 2: Die Wurzelliste muss in sich stimmen. Startgewichte sind zu C1 nicht gespeichert, ein falscher Favorit fiele in 5a sonst nicht auf.
   Alle fünf Bedingungen gelten in der Suche immer: Jedes Feld steht einmal in der Liste, die Startgewichte sind auf Summe 1 gebracht, gespielt wird das erste Kind
   mit den meisten Besuchen, und die erste Simulation geht an das erste Kind mit dem größten Startgewicht, weil vor ihr alle Kinder denselben Wert haben (AUSWAHL:
   mctsFPU + puctC · Startgewicht, gerechnet wie in der Engine und deshalb ohne Toleranz). */
function wurzelFehler(z) {
  const besuche = new Map(z.kinder.map(k => [k[0], 0]));
  if (besuche.size !== z.kinder.length) return 'ein Wurzelkind steht doppelt';
  if (z.kinder.some(k => k[1] < 0)) return 'negatives Startgewicht';
  if (!(Math.abs(z.kinder.reduce((s, k) => s + k[1], 0) - 1) <= SUMME_TOLERANZ)) return 'die Startgewichte ergeben nicht 1';
  for (const k of z.wurzelkind) besuche.set(k, besuche.get(k) + 1);
  const meiste = Math.max(...besuche.values());
  if (z.kinder.find(k => besuche.get(k[0]) === meiste)[0] !== z.zug) return 'gespielt ist nicht das erste Wurzelkind mit den meisten Besuchen';
  let erstes = null, hoch = -Infinity;
  for (const [feld, g] of z.kinder) { const w = AUSWAHL.mctsFPU + AUSWAHL.puctC * g; if (w > hoch) { hoch = w; erstes = feld; } }
  if (z.wurzelkind[0] !== erstes) return 'die erste Simulation ging nicht an das erste Wurzelkind mit dem größten Startgewicht';
  return null;
}
/* Nr. 7: eine wiederholte Suche gegen das Gespeicherte (alt) oder gegen die unveränderte Engine (original) */
function pruefeSuche(z, s, st, alt, original, alle) {
  const wo = `${z.art} ${s.id}`, vorher = alle.length, hash = M.stellungsHash(st.brett, st.gefangen, st.amZug);
  if (z.stellung !== hash || (alt && alt.stellung !== hash)) { alle.push(`Vollständigkeit: ${wo} rechnete auf einer anderen Stellung`); return; }
  const soll = alt || original;
  if (z.ohneSuche || soll.ohneSuche) { if (!s.verschoben || z.ohneSuche !== soll.ohneSuche) alle.push(`Regel 7: ${wo}: Suche fehlt`); return; }
  if (!Array.isArray(z.wurzelkind) || z.wurzelkind.length !== X.SIMULATIONEN || !Array.isArray(z.kinder) || !z.kinder.length) { alle.push(`Vollständigkeit: ${wo} hat nicht ${X.SIMULATIONEN} Simulationen`); return; }
  if (!z.kinder.every(k => Number.isInteger(k[0]) && Number.isFinite(k[1])) || !Number.isFinite(z.q)) { alle.push(`Regel 10: ${wo}: Startgewicht oder Q nicht endlich`); return; }
  const felder = new Set(z.kinder.map(k => k[0]));
  if (!felder.has(z.zug) || !z.wurzelkind.every(k => felder.has(k))) { alle.push(`Regel 7: ${wo}: Zug oder Simulation außerhalb der Wurzelliste`); return; }
  if (z.zug !== soll.zug || z.q !== soll.q) alle.push(`Regel 7: ${wo}: Zug oder Q weicht ab`);
  if (alt && !gleich(z.wurzelkind, alt.wurzelkind)) alle.push(`Regel 7: ${wo}: Folge der Simulationen weicht ab`);
  if (alt && z.art === 'B' && !gleich(z.kinder, alt.kinder)) alle.push(`Regel 7: ${wo}: Wurzelkinder oder Startgewichte weichen ab`);
  if (alle.length > vorher) return;
  const f = wurzelFehler(z);
  if (f) alle.push(`Regel 7: ${wo}: ${f}`);
}
/* Nr. 4 und 5: Rollouts eines Kandidaten gegen das Gespeicherte, Teile gegen den Wert */
function pruefeRollouts(k, alt, seite, wo, alle) {
  if (!alleEndlich(k.heute) || k.heute.length !== F.LANG || !Array.isArray(k.teile) || k.teile.length !== F.TEILE.length || !k.teile.every(t => alleEndlich(t) && t.length === F.KURZ)) { alle.push(`Regel 10: ${wo}: Rollout-Werte fehlen oder sind nicht endlich`); return; }
  const anders = Array.from({length: F.KURZ}, (_, i) => i).some(i => k.heute[i] !== seite * alt.ende[0][i] || k.heute[i] - k.teile[4][i] !== seite * alt.ende[3][i]);
  if (anders || k.fingerabdruck !== A.fingerabdruck(alt.ende)) alle.push(`Regel 4: ${wo}: ein wiederholter Rollout hat einen anderen Wert`);
  if (!Array.from({length: F.KURZ}, (_, i) => i).every(i => Z.summeStimmt({heute: k.heute[i], teile: k.teile.map(t => t[i])}))) alle.push(`Regel 5: ${wo}: die Teile ergeben nicht den Wert einer Endstellung`);
}

/* ── Auswerten ──────────────────────────────────────────────────────────── */
/* rechner: {zerlege(brett, gefangen, seite) → {heute, teile}}. lauf: {zeilen, original, metas}. o: {commit, werkzeug, konfig, soll, mitPaar, lauf} */
function auswerten(m, rechner, pruefung2, lauf, o) {
  const konfig = o.konfig || P.KONFIG, p = P.plane(m, pruefung2.zeilen, konfig, o.soll), alle = [...p.gruende];
  const kopf = {commit: o.commit, stand: M.STAND, lauf: o.lauf || null, umgebung: lauf.metas.map(x => ({teil: x.teil, ...x.umgebung}))}, ende = (rest = {}) => ({...kopf, gueltig: !alle.length, gruende: [...new Set(alle)], ...(alle.length ? {} : rest)});
  pruefeKopf(konfig.teile, lauf.metas, o, alle);
  const alt = new Map(pruefung2.zeilen.map(z => [`${z.art} ${z.id}`, z])), da = ordne([...p.B.map(s => `B ${s.id}`), ...p.zusatz.map(s => `C1 ${s.id}`)], lauf.zeilen, alle, 'Rohdaten');
  const original = ordne(p.zusatz.filter(s => s.verschoben).map(s => `original ${s.id}`), lauf.original, alle, 'Gegenprobe');
  for (const s of [...p.B.map(x => `B ${x.id}`), ...p.lagen.map(x => `C1 ${x.id}`)]) if (!alt.has(s)) alle.push(`Regel 2: ${s} fehlt in den Rohdaten aus Prüfung 2`);
  if (alle.length) return ende();

  /* KataGos Vorsprung aus Sicht von Schwarz; eine Absage ergibt null, ein Urteil zu einer anderen Anfrage macht den Lauf ungültig */
  const urteil = (paar, frage, wo) => { const u = K.urteil(paar, frage); if (u.falsch) alle.push(`Regel 8: ${wo}: ${u.falsch}`); return u.vorsprung === undefined ? null : u.vorsprung; };
  const stellungen = new Map(), hole = s => { if (!stellungen.has(s.id)) stellungen.set(s.id, M.hole(m, s)); return stellungen.get(s.id); };
  const zerlege = (brett, gefangen, seite, wo) => { const z = rechner.zerlege(brett, gefangen, seite); if (!Number.isFinite(z.heute) || !alleEndlich(z.teile)) alle.push(`Regel 10: ${wo}: Wert nicht endlich`); else if (!Z.summeStimmt(z)) alle.push(`Regel 5: ${wo}: die Teile ergeben nicht den Wert des Bretts`); return z; };

  /* 5a: gespielter Zug gegen Favorit; bekannt nennt die gespeicherten Urteile aus Sicht der ziehenden Seite */
  const vergleiche = [], ohneSuche = [], abgelehnt = [];
  const vergleich = (s, menge, z, st, bekannt) => {
    const {favorit, abweichung} = P.vergleicheFavorit(z.kinder, z.zug), noetig = P.fehlendeUrteile(z), neu = z.neu || {}, wert = f => bekannt.has(f) ? bekannt.get(f) : (v => v === null ? null : vz(s.amZug) * v)(urteil(neu[f], L.frageKandidat(s.id, st, f), `${menge} ${s.id} ${f}`));
    if (!gleich(Object.keys(neu).map(Number).sort((a, b) => a - b), [...noetig].sort((a, b) => a - b))) alle.push(`Regel 8: ${menge} ${s.id}: nicht genau die fehlenden Urteile gefragt`);
    let unterschied = null;
    if (abweichung) { const [a, b] = [wert(z.zug), wert(favorit)]; if (a !== null && b !== null) unterschied = a - b; else abgelehnt.push(s.id); }
    vergleiche.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle, t: s.t, amZug: s.amZug, menge, abweichung, unterschied});
  };

  const entscheidungen = [], wiederholt = [];
  for (const s of p.B) {
    const z = da.get(`B ${s.id}`), a = alt.get(`B ${s.id}`), st = hole(s), seite = vz(s.amZug), vorher = alle.length;
    pruefeSuche(z, s, st, a, null, alle);
    if (alle.length > vorher) continue;
    if (!Array.isArray(z.kandidaten) || !gleich(z.kandidaten.map(k => [k.feld, k.startgewicht]), X.waehleKandidaten(s.id, z.kinder)) || !gleich(z.kandidaten.map(k => k.feld), a.kandidaten.map(k => k.feld))) { alle.push(`Regel 4: B ${s.id}: nicht die gelosten Kandidaten`); continue; }
    const besuche = new Map(), rang = new Map([...z.kinder].sort((x, y) => y[1] - x[1]).map((k, i) => [k[0], i + 1])), bekannt = new Map();
    for (const k of z.wurzelkind) besuche.set(k, (besuche.get(k) || 0) + 1);
    const kandidaten = z.kandidaten.map((k, i) => {
      const wo = `B ${s.id} nach ${M.zuGtp(k.feld)}`, nach = X.nachKandidat(st, k.feld), v = urteil((a.katago || {})[k.feld], L.frageKandidat(s.id, st, k.feld), wo);
      pruefeRollouts(k, a.kandidaten[i], seite, wo, alle);
      const b = zerlege(nach.brett, nach.gefangen, s.amZug, wo);
      if (v === null) alle.push(`Regel 2: ${wo}: gespeichertes Urteil fehlt`);
      bekannt.set(k.feld, seite * v);
      return {kg: seite * v, start: k.startgewicht, rang: rang.get(k.feld), besuche: besuche.get(k.feld) || 0, heute: b.heute, teile: b.teile, roll: k.heute, rollTeile: k.teile};
    });
    if (alle.length > vorher) continue;
    if (p.farbtausch.has(s.id) && !gleich(z.farbtausch, {bretter: kandidaten.length * (1 + F.KURZ), falsch: 0})) alle.push(`Regel 6: B ${s.id}: Farbtausch fehlt oder ergibt nicht das Erwartete`);
    if (p.wiederholung.has(s.id)) {
      const f = P.wiederholtesFeld(z), v = urteil((z.wiederholt || {})[f], L.frageKandidat(s.id, st, f), `B ${s.id} wiederholt`);
      if (v === null) alle.push(`Regel 9: B ${s.id}: wiederholtes Urteil fehlt`); else wiederholt.push(Math.abs(seite * v - bekannt.get(f)));
    }
    vergleich(s, 'B', z, st, bekannt);
    entscheidungen.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle, t: s.t, amZug: s.amZug, kandidaten});
  }
  for (const s of p.zusatz) {
    const z = da.get(`C1 ${s.id}`), st = hole(s), vorher = alle.length;
    pruefeSuche(z, s, st, s.verschoben ? null : alt.get(`C1 ${s.id}`), original.get(`original ${s.id}`), alle);
    if (alle.length > vorher) continue;
    if (z.ohneSuche) { ohneSuche.push(s.id); continue; }
    vergleich(s, 'C1', z, st, new Map());
  }
  const lagen = p.lagen.map(s => {
    const st = hole(s), wo = `C1 ${s.id}`, kg = urteil((alt.get(wo).katago || {}).ausgang, K.frageStellung(`C1-ausgang-${s.id}`, st.brett, st.amZug), wo);
    if (kg === null) alle.push(`Regel 2: ${wo}: gespeichertes Urteil fehlt`);
    return {id: s.id, gruppe: s.gruppe, quelle: s.quelle, t: s.t, schicht: s.schicht, kg, heute: zerlege(st.brett, st.gefangen, 1, wo).heute};
  });
  if (alle.length) return ende();

  const mitPaar = entscheidungen.filter(e => F.paareVon(e.kandidaten).length), sollPaar = o.mitPaar === undefined ? P.MIT_PAAR : o.mitPaar;
  if (mitPaar.length !== sollPaar) alle.push(`Regel 2: ${mitPaar.length} statt ${sollPaar} Entscheidungen mit Paar`);
  pruefeBekannte(mitPaar, pruefung2.ergebnis, alle);
  const abweichungen = vergleiche.filter(f => f.abweichung).length, betrag = wiederholt.length ? wiederholt.reduce((a, b) => a + b, 0) / wiederholt.length : null;
  if (abgelehnt.length > konfig.ohneUrteil * abweichungen) alle.push(`Regel 8: KataGo urteilt bei zu vielen Abweichungen nicht (${abgelehnt.length})`);
  if (wiederholt.length !== p.wiederholung.size || !(betrag <= konfig.wiederholungPunkte)) alle.push('Regel 9: KataGo weicht bei der Wiederholung zu weit von sich selbst ab');
  if (alle.length) return ende();
  let werte;
  try { werte = F.werteAus({entscheidungen: mitPaar, lagen, vergleiche, gruppen: p.gruppen}, konfig.ziehungen); }
  catch (e) { if (!(e instanceof T.WerkzeugFehler)) throw e; alle.push(e.message); return ende(); }
  return ende({umfang: {entscheidungen: entscheidungen.length, mitPaar: mitPaar.length, lagen: lagen.length, zusatz: p.zusatz.length, vergleiche: vergleiche.length, ohneSuche, abgelehnt, ziehungen: konfig.ziehungen, gruppen: p.gruppen.length}, wiederholung: {n: wiederholt.length, betrag}, ...werte});
}
/* Nr. 3: neun bekannte Trefferquoten aus Prüfung 2, mit deren eigener Funktion nachgerechnet */
function pruefeBekannte(liste, ergebnis, alle) {
  const roll = (k, n, ohne) => { let s = 0; for (let i = 0; i < n; i++) s += Math.tanh((k.roll[i] - (ohne ? k.rollTeile[4][i] : 0)) / S.SKALA); return s / n; };
  const mess = {B: k => ({heute: k.heute, ohne: k.heute - k.teile[4], start: k.start}), C3: k => ({heute: roll(k, X.ROLLOUTS), ohne: roll(k, X.ROLLOUTS, true), start: k.start}), kurz: k => ({heute: roll(k, X.ROLLOUTS_KURZ), ohne: roll(k, X.ROLLOUTS_KURZ, true), start: k.start})};
  const soll = {B: ergebnis.teile.B.zug, C3: ergebnis.teile.C3.zug, kurz: ergebnis.teile.C3.kurz};
  for (const [name, f] of Object.entries(mess)) for (const b of ['heute', 'ohne', 'start']) {
    const q = liste.map(e => S.paarquote(e.kandidaten.map(k => ({kg: k.kg, w: f(k)})), b)), ist = q.reduce((x, y) => x + y, 0) / q.length;
    if (!(Math.abs(ist - soll[name][b].alle.wert) <= TOLERANZ)) alle.push(`Regel 3: bekannte Trefferquote ${name} ${b} kommt nicht wieder`);
  }
}

/* ── Text ───────────────────────────────────────────────────────────────── */
const komma = s => s.replace('.', ','), tausend = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' ');
const pz = x => x === null || x === undefined ? 'unbesetzt' : komma((100 * x).toFixed(1)) + ' %', vorz = (x, n = 1) => (x < 0 ? '−' : '+') + komma(Math.abs(x).toFixed(n)), pp = x => vorz(100 * x);
const zeile = l => `| ${l.join(' | ')} |`, tabelle = (kopf, reihen, zahlen = true) => [zeile(kopf), zeile(kopf.map((_, i) => i && zahlen ? '---:' : '---')), ...reihen.map(zeile), ''];
const grenzen = (m, f) => m.ci ? `[${f(m.ci[0])}; ${f(m.ci[1])}]` : 'kein Intervall';
/* Wert, Intervall und Zahl der ungültigen Ziehungen in einer Zelle */
const zelle = (m, f) => !m ? '–' : m.zuWenige ? `nur ${m.n} Fälle` : m.zuDuenn ? 'zu wenige Klassen besetzt' : m.wert === null ? 'unbesetzt' : `${f(m.wert)} ${grenzen(m, f)}, ungültig ${m.ungueltig}`;
const quoteZelle = m => zelle(m, x => komma((100 * x).toFixed(1))), diffZelle = m => zelle(m, pp), punktZelle = m => zelle(m, x => vorz(x));
const klappe = (titel, zeilen) => ['', `<details><summary>${titel}</summary>`, '', ...zeilen, '</details>', ''];
const AUSSAGEN = {
  '1a B': 'Der Bewerter erkennt große Unterschiede besser als kleine (B)', '1a C3': 'Der Bewerter erkennt große Unterschiede besser als kleine (C3)', '1b B': 'Er ordnet Züge schlechter als Stellungen mit gleich großem Unterschied',
  '2a C3': 'Von 16 auf 64 Rollouts wächst die Trefferquote um mindestens 2 Prozentpunkte', '2b C3': 'Von 128 auf 512 Rollouts wächst sie um mindestens 2 Prozentpunkte',
  ...Object.fromEntries(F.MESSUNGEN.flatMap(m => F.TEILE.map(t => [`3 ${m} ${t}`, `Der Teil „${t}“ zieht in die falsche Richtung (${m})`]))),
  '4 B': 'Der Bewerter ordnet anders, als es die drei geprüften Nachahmer erklären (B)', '4 C3': 'Der Bewerter ordnet anders, als es die drei geprüften Nachahmer erklären (C3)',
  '5a': '**Hauptfrage:** Weicht die Suche vom Favoriten ab, wird der Zug besser', '5b': 'Dreht die Suche ein Paar um, wird die Reihenfolge besser'
};
function bericht(a) {
  const z = ['<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->', '# Zugpaar-Diagnose', '', `- Vorabfestlegung: \`${P.DOC}\``, `- Commit \`${a.commit}\`, Bewerter und Suche am Stand \`${a.stand}\``, `- **${a.gueltig ? 'Gültig' : 'KEIN URTEIL'}**`, ''];
  if (!a.gueltig) return [...z, 'Gründe:', '', ...a.gruende.slice(0, 30).map(g => `- ${g}`), ...(a.gruende.length > 30 ? [`- und ${a.gruende.length - 30} weitere`] : [])].join('\n') + '\n';
  const u = a.umfang, f1 = a.frage1, f2 = a.frage2, f4 = a.frage4, f5 = a.frage5a;
  z.push('**Explorativ.** Dieselben Daten haben die Frage aufgeworfen. „Trifft zu“ ist keine Bestätigung, „offen“ heißt nicht „kein Effekt“. Bei 21 Einzelaussagen ohne Korrektur ist mit einem Zufallstreffer zu rechnen.', '',
    `${u.entscheidungen} Entscheidungen aus B, davon ${u.mitPaar} mit Paar; ${tausend(u.lagen)} Ausgangsstellungen; ${tausend(u.vergleiche)} Entscheidungen in 5a${u.ohneSuche.length ? `, weggefallen ohne Suche: ${u.ohneSuche.join(', ')}` : ''}${u.abgelehnt.length ? `; ohne Urteil von KataGo: ${u.abgelehnt.join(', ')}` : ''}. ${tausend(u.ziehungen)} Ziehungen aus ${tausend(u.gruppen)} Gruppen. An ${a.wiederholung.n} wiederholten Urteilen weicht KataGo im Mittel um ${komma(a.wiederholung.betrag.toFixed(2))} Punkte von sich selbst ab.`, '',
    'In den Tabellen steht hinter jedem Wert das 95-%-Intervall und die Zahl der ungültigen Ziehungen. Quoten in Prozent, Differenzen in Prozentpunkten.', '',
    '## Aussagen', '', ...tabelle(['Nr.', 'Aussage', 'Lesart', 'Zusatz'], Object.entries(AUSSAGEN).map(([k, t]) => [k, t, a.aussagen[k].urteil, a.aussagen[k].zusatz.join('; ') || '–']), false),
    '**Grundmaß:** ' + F.MESSUNGEN.map(m => `heute in ${m} ${quoteZelle(a.gesamt.heute[m])}`).join('; ') + `; Startgewicht ${quoteZelle(a.gesamt.start)}.`, '');
  z.push('## Frage 1: Größe des Unterschieds', '');
  for (const m of F.MESSUNGEN) z.push(...tabelle([`Punkte, ${m}`, 'Paare', 'Entscheidungen', 'heute', 'Startgewicht'], f1[m].map(k => [k.klasse, k.paare, k.entscheidungen, quoteZelle(k.heute), quoteZelle(k.start)])), `Differenz „ab 10“ minus „2 bis unter 5“ in ${m}: ${diffZelle(f1[`${m} Differenz`])}.`, '');
  z.push('**Zugpaare gegen Stellungspaare** (B, Zeitpunkte 120, 160 und 200, sechs Teilwerte gleich gewichtet)', '', ...tabelle(['Punkte', 'Zugpaare', 'Stellungspaare', 'Differenz', 'mittlerer Unterschied Züge / Stellungen'], f1.stellungen.map(k => [k.klasse, ...(k.genug ? [quoteZelle(k.zug), quoteZelle(k.stellung), diffZelle(k.differenz), `${komma(k.abstandZug.toFixed(1))} / ${komma(k.abstandStellung.toFixed(1))}`] : ['ein Teilwert zu dünn', '–', '–', '–'])])),
    ...klappe('Die sechs Teilwerte', tabelle(['Punkte', 'Teilwert', 'Entscheidungen', 'Zugpaare', 'Stellungen', 'Stellungspaare'], f1.stellungen.flatMap(k => k.zellen.map(c => [k.klasse, c.name, c.entscheidungen, quoteZelle(c.zug), c.stellungen, quoteZelle(c.stellung)])))));
  z.push('## Frage 2: Zahl der Rollouts (C3)', '', ...tabelle(['Rollouts', 'Trefferquote'], f2.kurve.map(k => [k.rollouts, quoteZelle(k)])), ...tabelle(['Bereich', 'Zuwachs'], Object.entries(f2.zuwachs).map(([n, d]) => [`${n}, ${d.von} auf ${d.bis}`, diffZelle(d)])), `Zwei getrennte Blöcke zu 256 Rollouts ordnen ein Paar gleich: ${quoteZelle(f2.gleichheit)}.`, '');
  z.push('## Frage 3: Die sechs Teile', '');
  for (const m of F.MESSUNGEN) z.push(...tabelle([`Teil, ${m}`, 'Paare mit Unterschied', 'Entscheidungen', 'allein', 'heute ohne ihn', 'Differenz zu heute'], a.frage3[m].map(t => [t.teil, t.paare, t.entscheidbar, quoteZelle(t.allein), quoteZelle(t.ohne), diffZelle(t.differenz)])));
  z.push('## Frage 4: Wissen über das Startgewicht hinaus?', '');
  for (const m of F.MESSUNGEN) { const x = f4[m]; z.push(...tabelle([`Größe, ${m}`, 'Wert'], [['r, richtig bei richtigem Startgewicht', quoteZelle(x.r)], ['w, richtig bei falschem Startgewicht', quoteZelle(x.w)], ['J ohne Klassen', diffZelle(x.ohneKlassen)], ['**J in Klassen**', diffZelle(x.J)], ...x.nachahmer.map(n => [`J des Nachahmers „${n.name}“`, diffZelle(n)]), ['J minus größter Nachahmer oder 0', diffZelle(x.plus)], ['J minus kleinster Nachahmer oder 0', diffZelle(x.minus)]]),
    `${x.paare} Paare, ${x.gleichesStartgewicht} weggelassen wegen gleichen Startgewichts; ${x.klassen} von 80 Klassen besetzt${x.unbesetzt.length ? `, unbesetzt: ${x.unbesetzt.join('; ')}` : ''}.`, ''); }
  z.push('„Trifft zu“ schließt nur aus, dass einer der drei Nachahmer für sich das J erklärt. Eigenes Wissen beweist es nicht.', '', '## Frage 5a: Der gespielte Zug (Hauptfrage)', '',
    ...tabelle(['', ...Object.keys(f5.auswertungen)], [['Entscheidungen', x => x.entscheidungen], ['Abweichungen', x => x.abweichungen], ['besser / ähnlich / schlechter', x => `${x.besser} / ${x.aehnlich} / ${x.schlechter}`], ['ohne Urteil', x => x.ohneUrteil], ['**Anteil „besser“**', x => quoteZelle(x.anteil)], ['Unterschied im Mittel, Punkte', x => punktZelle(x.mittel)], ['Unterschied im Median, Punkte', x => punktZelle(x.median)]].map(([n, f]) => [n, ...Object.values(f5.auswertungen).map(f)])),
    ...Object.entries(f5.auswertungen).filter(([, x]) => x.gegenlaeufig).map(([n, x]) => `**Achtung, ${n}:** Anteil und Mittel zeigen in verschiedene Richtungen (${pz(x.anteil.wert)} besser, im Mittel ${vorz(x.mittel.wert)} Punkte).`), '',
    '**Teile mit Vetorecht.** Das Veto ist eine vorsichtige Entscheidungsregel, kein Nachweis verschiedener Wirkungen.', '', ...tabelle(['Teil', 'entscheidbar', 'Anteil „besser“', 'Wirkung auf 5a'], f5.teile.map(t => [t.name, t.entscheidbar, t.entscheidbar < F.DUENN ? '–' : quoteZelle(t.anteil), t.einwand])),
    '**Unterschiede der Teile**, nur beschreibend, ohne Einfluss auf 5a', '', ...tabelle(['Vergleich', 'Fälle', 'Unterschied'], [...f5.unterschiede.map(d => [d.name, d.n.join(' / '), d.differenz ? diffZelle(d.differenz) : 'zu wenige Fälle']), ['B − zusätzliches C1 an den gemeinsamen Zeitpunkten', f5.gemeinsam.n.map(n => n.join('+')).join(' / '), f5.gemeinsam.differenz ? diffZelle(f5.gemeinsam.differenz) : 'zu wenige Fälle']]));
  z.push('## Frage 5b: Umgedrehte Paare', '', `${a.frage5b.paare} umgedrehte Paare in ${a.frage5b.entscheidungen} Entscheidungen. KataGo gibt den Besuchen recht in ${quoteZelle(a.frage5b.anteil)}.`, '', '5a und 5b werden getrennt beurteilt und dürfen einander widersprechen.', '');
  const auf = a.aufschluesselung;
  z.push('## Aufschlüsselung, nur beschreibend', ...klappe('Grundmaß, J, Gleichheit und 5b', tabelle(['Teilgruppe', 'heute B', 'heute C3', 'Startgewicht', 'J B', 'J C3', 'Gleichheit', '5b'], auf.paare.map(x => [x.name, quoteZelle(x.B), quoteZelle(x.C3), quoteZelle(x.start), diffZelle(x['J B']), diffZelle(x['J C3']), quoteZelle(x.gleichheit), quoteZelle(x['5b'])]))),
    ...F.MESSUNGEN.flatMap(m => klappe(`Frage 3 in ${m}: Differenz zu heute ohne den Teil`, tabelle(['Teilgruppe', ...F.TEILE], auf.teile.map(x => [x.name, ...x[m].map(diffZelle)])))),
    ...klappe('5a', tabelle(['Teilgruppe', 'Entscheidungen', 'Abweichungen', 'entscheidbar', 'Anteil „besser“'], auf.fuenfA.map(x => [x.name, x.entscheidungen, x.abweichungen, x.n, quoteZelle(x)]))));
  return z.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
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
    const m = o.material || M.baue(M.liesQuellen()), pruefung2 = o.pruefung2 || P.liesPruefung2(), meta = JSON.parse(fs.readFileSync(path.join(o.alt, 'meta.json'), 'utf8'));
    let rechner = o.rechner;
    if (!rechner) { const E = X.ladeEngine(path.join(o.alt, 'index-werkzeug.html')); X.setzeStandard(E); rechner = {zerlege: (b, g, s) => Z.zerlege(E, b, g, s)}; }
    lauf = ladeLauf(o.roh);
    a = auswerten(m, rechner, pruefung2, lauf, {commit: o.commit, werkzeug: meta.werkzeug, konfig: o.konfig, soll: o.soll, mitPaar: o.mitPaar, lauf: process.env.GITHUB_RUN_ID});
  } catch (e) {
    /* Prüfsummen, unlesbare oder fehlende Dateien: kein Urteil, der Grund steht im Bericht */
    console.error(e.stack || String(e));
    a = {commit: o.commit, stand: M.STAND, gueltig: false, gruende: [`Abbruch: ${e.message}`]};
  }
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(a, null, 1) + '\n');
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), bericht(a));
  /* Rohdaten nur zu einem gültigen Lauf: Auch aus ihnen ließe sich ein Ergebnis ablesen */
  if (a.gueltig) L.schreibeZeilen(path.join(o.aus, 'rohdaten.jsonl.gz'), [...lauf.zeilen, ...lauf.original]);
  console.log(a.gueltig ? 'Bericht gültig' : 'KEIN URTEIL, Gründe in bericht.md');
  return a.gueltig ? 0 : 1;
}

module.exports = {AUSSAGEN, AUSWAHL, wurzelFehler, auswerten, bericht, ladeLauf, schreibe};
