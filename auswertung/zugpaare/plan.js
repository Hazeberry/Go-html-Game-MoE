// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md): Material, zusätzliche Entscheidungen, Gruppen und Stichproben (§3, §4, §6).

   Partien, Gruppen und Stellungen kommen unverändert aus der Messlatte (auswertung/bewertung-messlatte/material.js), die gespeicherten Werte aus Prüfung 2. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const M = require('../bewertung-messlatte/material.js');

const DOC = 'docs/zugpaare-diagnose-vorabfestlegung.md', PRUEFUNG2 = 'docs/daten/bewertung-messlatte/pruefung2-lauf3';
const DATEIEN = {
  rohdaten: [`${PRUEFUNG2}/rohdaten.jsonl.gz`, '269fb7ed11277fe6bcd221792714222473ab722c70c8ab587a7b9a0a7b5529b5'],
  ergebnis: [`${PRUEFUNG2}/ergebnis.json`, '973787d8be3e117a057caf0c20552b58157f06722745ab330c14e02eff19270d']
};
/* Teile des Laufs, Ziehungen und Stichproben aus §4 und §6 */
const KONFIG = {teile: 12, ziehungen: 10000, farbtausch: 100, wiederholung: 20, ohneUrteil: 0.05, wiederholungPunkte: 1};
/* Zahlen aus §3 und §4, die genau wiederkommen müssen (§6 Nr. 2). Reihenfolge der Paare: Schwarz/Weiß am Zug und Selbstspiel/Archiv. */
const SOLL = {
  'B: Entscheidungen': 636, 'verwertbares C1: Stellungen': 1913, 'zusätzliches C1: Entscheidungen': 1825, 'zusätzliches C1: verschoben': 286,
  'B: Farben im Archiv': '159/159', 'zusätzliches C1: Farben im Archiv': '286/286', 'B: Farben im Selbstspiel': '160/158', 'zusätzliches C1: Farben im Selbstspiel': '619/634',
  'B: Zeitpunkte 80, 100, 120 bis 200, ab 240': '160/0/476/0', 'zusätzliches C1: Zeitpunkte 80, 100, 120 bis 200, ab 240': '111/127/1078/509',
  'B: Gruppen': '318/146', 'verwertbares C1: Gruppen': '1277/146', 'zusätzliches C1: Gruppen': '1253/146', 'B und verwertbares C1: Gruppen': '232/146', 'B und zusätzliches C1: Gruppen': '208/146',
  'gezogene Gruppen': '1363/146'
};
const MIT_PAAR = 618;
const LOSE = {farbtausch: id => `zugpaare/farbtausch/${id}`, wiederholung: id => `zugpaare/wiederholung/${id}`, kandidat: (id, feld) => `zugpaare/wiederholung/${id}/${feld}`};

/* ── Gespeichertes aus Prüfung 2 ────────────────────────────────────────── */
function liesPruefung2(wurzel = M.WURZEL) {
  const lies = ([datei, sha]) => { const b = fs.readFileSync(path.join(wurzel, datei)), ist = M.sha256(b); if (ist !== sha) throw new Error(`Regel 1: Prüfsumme ${datei}: ${ist.slice(0, 12)} statt ${sha.slice(0, 12)}`); return b; };
  return {zeilen: zlib.gunzipSync(lies(DATEIEN.rohdaten)).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)), ergebnis: JSON.parse(lies(DATEIEN.ergebnis).toString('utf8'))};
}

/* ── Plan ───────────────────────────────────────────────────────────────── */
const istSelbst = s => s.quelle === 's';
/* Zeitpunkt als Zahl, wie ihn die Messlatte zugeteilt hat; eine Verschiebung um einen Halbzug ändert ihn nicht */
const zeitpunkt = s => (s.art === 'B' ? M.ZEIT_ZUG : istSelbst(s) ? M.ZEIT_SELBST : M.ZEIT_ARCHIV)[s.zeit];
/* §3: Spielt im Archiv die andere Seite als die KI, gilt die Stellung einen Halbzug später. Dann ist immer die KI am Zug. */
function anKi(s) {
  if (istSelbst(s) || s.amZug === s.ki) return s;
  return {...s, halbzug: s.halbzug + 1, amZug: 3 - s.amZug, id: `${s.partie}-${s.halbzug + 1}`, verschoben: true};
}
/* m: Material der Messlatte. zeilen: Rohdaten aus Prüfung 2, hier zählt nur, wo die Engine nicht gesucht hat. */
function plane(m, zeilen, konfig = KONFIG, soll = SOLL) {
  const gruende = [...m.gruende], ohneSuche = new Set(zeilen.filter(z => z.art === 'C1' && z.ohneSuche).map(z => z.id));
  const mitZeit = s => ({...s, t: zeitpunkt(s)}), B = m.entscheidungen.map(mitZeit), inB = new Set(B.map(s => s.id));
  const lagen = m.lagen.filter(s => !ohneSuche.has(s.id)).map(mitZeit), zusatz = lagen.map(anKi).filter(s => !inB.has(s.id));
  for (const s of zusatz) if (s.halbzug > m.spiel.get(s.partie).zuege.length) gruende.push(`Regel 2: ${s.id} liegt hinter dem Partieende`);
  for (const s of [...B, ...zusatz]) if (!istSelbst(s) && s.amZug !== s.ki) gruende.push(`Regel 2: ${s.id}: nicht die KI ist am Zug`);
  if (new Set([...B, ...zusatz].map(s => s.id)).size !== B.length + zusatz.length) gruende.push('Regel 2: eine Entscheidung steht doppelt im Plan');
  /* Gezogen werden nur Gruppen, aus denen mindestens eine verwertbare Stellung stammt */
  const gruppen = [...new Set([...B, ...lagen, ...zusatz].map(s => s.gruppe))].sort();
  const p = {konfig, B, lagen, zusatz, gruppen, gruende};
  p.farbtausch = new Set(M.gelost(B, s => LOSE.farbtausch(s.id)).slice(0, konfig.farbtausch).map(s => s.id));
  p.wiederholung = new Set(M.gelost(B, s => LOSE.wiederholung(s.id)).slice(0, konfig.wiederholung).map(s => s.id));
  p.zahlen = zaehle(p);
  for (const [name, wert] of Object.entries(soll)) if (p.zahlen[name] !== wert) gruende.push(`Regel 2: ${name}: ${p.zahlen[name]} statt ${wert}`);
  return p;
}
function zaehle({B, lagen, zusatz, gruppen}) {
  const paar = (l, a, b) => `${l.filter(a).length}/${l.filter(b).length}`, archiv = l => l.filter(s => !istSelbst(s)), selbst = l => l.filter(istSelbst);
  const farben = l => paar(l, s => s.amZug === 1, s => s.amZug === 2), menge = l => new Set(l.map(s => s.gruppe)), je = g => paar([...g], x => x[0] === 's', x => x[0] === 'a');
  const zeiten = l => [t => t === 80, t => t === 100, t => t >= 120 && t <= 200, t => t >= 240].map(f => l.filter(s => f(s.t)).length).join('/'), beide = (a, b) => new Set([...menge(a)].filter(g => menge(b).has(g)));
  const aus = {'B: Entscheidungen': B.length, 'verwertbares C1: Stellungen': lagen.length, 'zusätzliches C1: Entscheidungen': zusatz.length, 'zusätzliches C1: verschoben': zusatz.filter(s => s.verschoben).length};
  for (const [n, l] of [['B', B], ['zusätzliches C1', zusatz]]) Object.assign(aus, {[`${n}: Farben im Archiv`]: farben(archiv(l)), [`${n}: Farben im Selbstspiel`]: farben(selbst(l)), [`${n}: Zeitpunkte 80, 100, 120 bis 200, ab 240`]: zeiten(l)});
  for (const [n, l] of [['B', B], ['verwertbares C1', lagen], ['zusätzliches C1', zusatz]]) aus[`${n}: Gruppen`] = je(menge(l));
  aus['B und verwertbares C1: Gruppen'] = je(beide(lagen, B)); aus['B und zusätzliches C1: Gruppen'] = je(beide(zusatz, B)); aus['gezogene Gruppen'] = je(new Set(gruppen));
  return aus;
}
/* Arbeit eines Teils, reihum verteilt */
function anteil(p, teil) {
  if (!(Number.isInteger(teil) && teil >= 0 && teil < p.konfig.teile)) throw new Error(`Teil ${teil} nicht in 0..${p.konfig.teile - 1}`);
  const reihum = l => l.filter((_, i) => i % p.konfig.teile === teil), zusatz = reihum(p.zusatz);
  return {B: reihum(p.B), zusatz, gegenprobe: zusatz.filter(s => s.verschoben)};
}

/* ── Suche gegen Startgewicht (§4 Frage 5a), gemeinsam für Lauf und Bericht ─ */
/* kinder: [[feld, startgewicht]] in der Reihenfolge der Wurzelliste. Teilt der Zug das größte Startgewicht, ist er keine Abweichung. */
function vergleicheFavorit(kinder, zug) {
  let favorit = kinder[0];
  for (const k of kinder) if (k[1] > favorit[1]) favorit = k;
  const eigenes = kinder.find(k => k[0] === zug);
  if (!eigenes) throw new Error(`Zug ${zug} steht nicht in der Wurzelliste`);
  return {favorit: favorit[0], abweichung: eigenes[1] < favorit[1]};
}
/* Felder, zu denen 5a ein Urteil von KataGo braucht und noch keines gespeichert ist */
function fehlendeUrteile(zeile) {
  if (zeile.ohneSuche) return [];
  const {favorit, abweichung} = vergleicheFavorit(zeile.kinder, zeile.zug), da = new Set((zeile.kandidaten || []).map(k => k.feld));
  return abweichung ? [zeile.zug, favorit].filter(f => !da.has(f)) : [];
}
const wiederholtesFeld = zeile => M.gelost(zeile.kandidaten.map(k => k.feld), f => LOSE.kandidat(zeile.id, f))[0];

module.exports = {DOC, PRUEFUNG2, DATEIEN, KONFIG, SOLL, MIT_PAAR, LOSE, liesPruefung2, istSelbst, zeitpunkt, anKi, plane, zaehle, anteil, vergleicheFavorit, fehlendeUrteile, wiederholtesFeld};
