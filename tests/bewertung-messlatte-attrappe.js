#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Hilfen für tests/bewertung-messlatte.js und tests/bewertung-messlatte-gnugo.js (keine Suite).

   Als Programm: KataGo-Attrappe (Aufruf wie `katago analysis -config … -model …`). Sie baut jede Stellung selbst auf und antwortet mit einem Vorsprung, der nur
   von Brett und Seite am Zug abhängt.
   Als Modul: kleines Material aus Partien der AUSWAHL (docs/bewertung-messlatte-vorabfestlegung.md §9 Schritt 1) und künstliche, vollständig gültige Rohdaten.
   Die kleine Aufteilung nennt einen Teil dieser Partien „pruefung“; mit der Prüfung der Festlegung hat das nichts zu tun. */
'use strict';
const fs = require('fs'), path = require('path');
const ORDNER = path.join(__dirname, '..', 'auswertung', 'bewertung-messlatte');
const M = require(path.join(ORDNER, 'material.js'));
const {mulberry32} = require('../auswertung/endspiel/passregel-lib.js');

/* Künstlicher Vorsprung in Punkten: gewichtete Steindifferenz, dazu etwas für die Seite am Zug. Farbtausch ergibt das Negative. */
const GEWICHTE = [11, 12, 13, 14, 15].map(s => { const z = mulberry32(s); return Array.from({length: M.N}, () => 1 + Math.floor(z() * 9)); });
const gewichtet = (brett, g) => { let s = 0; for (let i = 0; i < M.N; i++) if (brett[i]) s += (brett[i] === 1 ? 1 : -1) * g[i]; return s; };
const vorsprung = (brett, amZug) => gewichtet(brett, GEWICHTE[4]) / 2 + (amZug === 1 ? 0.3 : -0.3);
/* Künstliche Bewerter in der Reihenfolge heute, zaehl, gebiet, ohne */
const RECHNER = {
  bewerte: (b, g) => [5 * gewichtet(b, GEWICHTE[0]) + 20 * (g[1] - g[2]), gewichtet(b, GEWICHTE[1]), gewichtet(b, GEWICHTE[2]), 5 * gewichtet(b, GEWICHTE[3]) + 20 * (g[1] - g[2])],
  farbtausch(b, g) { const w = this.bewerte(b, g), t = this.bewerte(b.map(c => c ? 3 - c : 0), {1: g[2], 2: g[1]}); return w.every((v, i) => v === -t[i]); }
};
function katagoAntwort(q, vorsprungVon = vorsprung) {
  const s = new M.Spiel(null, null, {geschichte: false});
  for (const [f, z] of q.initialStones || []) s.brett[M.vonGtp(z)] = f === 'B' ? 1 : 2;
  q.moves.forEach(([f, z]) => s.setze(M.vonGtp(z), f === 'B' ? 1 : 2));
  const amZug = q.initialPlayer ? (q.initialPlayer === 'B' ? 1 : 2) : 1 + q.moves.length % 2;
  return {id: q.id, turnNumber: q.analyzeTurns[0], currentPlayer: amZug === 1 ? 'B' : 'W', visits: q.maxVisits, scoreLead: vorsprungVon(s.brett, amZug)};
}

/* Die ersten nPartien Selbstspielpartien und nBloecke Archivblöcke der echten Auswahl, dazu ihre KataGo-Urteile aus Stufe A */
let _echt = null;
function echt() { if (!_echt) { const q = M.liesQuellen(); _echt = {q, m: M.baue(q)}; } return _echt; }
function quellenKlein(nPartien, nBloecke) {
  const {q, m} = echt(), auswahl = n => m.mengeVon.get(n) === 'auswahl';
  const partien = q.partien.filter(p => auswahl('s' + p.seed)).slice(0, nPartien);
  const bloecke = new Set([...m.bloecke].filter(([, n]) => auswahl(n[0])).map(([b]) => b).sort((a, b) => a - b).slice(0, nBloecke));
  const archiv = q.archiv.filter(p => bloecke.has(Math.ceil(p.nr / 2))), namen = new Set(archiv.map(p => p.quelle + p.nr));
  return {partien, archiv, katago: new Map([...q.katago].filter(([k]) => namen.has(k.split('-')[0])))};
}
const KLEIN = {seedStart: null, partien: null, archivPartien: null, auswahlPartien: 60, auswahlBloecke: 8, stufeB: [], paarSelbst: 24, lagenSelbst: 60,
  gegenprobe: 20, farbtausch: 20, gnuProbe: 10, kontrollen: 12, ohneWert: 0.05, mindestEntscheidungen: 20, gleicheSeite: 0.9, ziehungen: 200, teile: {auswahl: 2, pruefung1: 2, pruefung2: 2}, soll: null};

/* ── Künstliche Rohdaten zu einem Material: ohne Engine, ohne KataGo, aber in sich stimmig ──────────────────────────── */
const COMMIT = 'a'.repeat(40), WERKZEUG = 'b'.repeat(64);
function rohdaten(m, stufe, o = {}) {
  const X = require(path.join(ORDNER, 'engine.js')), L = require(path.join(ORDNER, 'lauf.js')), S = require(path.join(ORDNER, 'statistik.js')), rechner = o.rechner || RECHNER;
  const p = L.plan(m, stufe), z = mulberry32(o.saat || 7), zahl = n => Math.floor(z() * n), frei = b => { const l = []; b.forEach((c, i) => { if (!c) l.push(i); }); return l; };
  const antwort = frage => ({frage, antwort: katagoAntwort(frage, o.vorsprung)});
  /* ein zufälliger regelgerechter Zug, oder null */
  const ziehe = (s, farbe) => { for (let k = 0; k < 60; k++) { const l = frei(s.brett), i = l[zahl(l.length)], t = new M.Spiel(s.brett, s.gefangen, {geschichte: false}); if (t.setze(i, farbe) === null) { s.setze(i, farbe); return [i, farbe]; } } return null; };
  const suche = (art, s, st, reihen, fest = null) => {
    const kinder = Array.from({length: 16}, (_, k) => { const l = frei(st.brett); return l[(k * 7 + 3) % l.length]; }).filter((x, i, a) => a.indexOf(x) === i);
    const wurzelkind = Array.from({length: X.SIMULATIONEN}, () => kinder[Math.min(kinder.length - 1, Math.floor(z() * z() * kinder.length))]), ende = Array.from({length: reihen}, () => Array.from({length: X.SIMULATIONEN}, () => zahl(601) - 300));
    if (fest) { wurzelkind[fest.wahl] = fest.kind; ende[0][fest.wahl] = fest.wert; }
    const zaehl = new Map(); wurzelkind.forEach(k => zaehl.set(k, (zaehl.get(k) || 0) + 1));
    const zug = [...zaehl].sort((a, b) => b[1] - a[1])[0][0], vz = s.amZug === 1 ? 1 : -1;
    let W = 0, N = 0; wurzelkind.forEach((k, i) => { if (k === zug) { W += Math.tanh(vz * ende[0][i] / S.SKALA); N++; } });
    return {art, id: s.id, stellung: M.stellungsHash(st.brett, st.gefangen, st.amZug), zug, q: W / N, wurzelkind, ende};
  };
  const zeilen = [];
  for (const s of p.suchen) zeilen.push(suche('A', s, M.hole(m, s), 4));
  for (const n of p.gnu) zeilen.push({art: 'gnu', id: n, hash: m.spiel.get(n).hash, stand: (o.nachwertung || (nr => nr % 3 ? 12.5 : -12.5))(m.spiel.get(n).nr), brettOk: true, fehler: []});
  for (const n of p.gnuProbe) zeilen.push({art: 'gnu', id: n, hash: m.spiel.get(n).hash, stand: m.spiel.get(n).gnu.stand, brettOk: true, fehler: []});
  for (const s of p.lagen) {
    const st = M.hole(m, s), wahl = L.losSimulation(s.id), sp = new M.Spiel(st.brett, st.gefangen, {geschichte: false}), baum = [], roll = [];
    let farbe = s.amZug;
    for (let k = 1 + zahl(3); k > 0; k--) { baum.push(ziehe(sp, farbe)); farbe = 3 - farbe; }
    const sim = {baum, blatt: M.brettText(sp.brett), blattGefangen: {...sp.gefangen}, amZug: farbe, roll};
    for (let k = 0; k < 24; k++) { roll.push(ziehe(sp, farbe)); farbe = 3 - farbe; }
    Object.assign(sim, {ende: M.brettText(sp.brett), endeGefangen: {...sp.gefangen}, endeAmZug: farbe});
    const zeile = suche('C1', s, st, 1, {wahl, kind: baum[0][0], wert: rechner.bewerte(sp.brett, sp.gefangen)[0]});
    zeilen.push({...zeile, wahl, sim, katago: Object.fromEntries(Object.entries(L.fragenLage(s.id, st, sim, p.kontrollen.has(s.id))).map(([n, f]) => [n, antwort(f)]))});
  }
  for (const s of p.entscheidungen) {
    const st = M.hole(m, s), felder = [];
    /* schlagende Züge zuerst, damit auch Kandidaten mit Gefangenen vorkommen */
    for (const i of frei(st.brett)) { const t = new M.Spiel(st.brett, st.gefangen); if (felder.length < 8 && t.setze(i, s.amZug) === null && t.gefangen[s.amZug] > st.gefangen[s.amZug]) felder.push(i); }
    while (felder.length < 16) { const i = zahl(M.N); if (felder.includes(i)) continue; const t = new M.Spiel(st.brett, st.gefangen); if (t.setze(i, s.amZug) === null) felder.push(i); }
    const kinder = felder.map((i, k) => [i, (16 - k) / 136]), kandidaten = X.waehleKandidaten(s.id, kinder);
    zeilen.push({...suche('B', s, st, 1), kinder, kandidaten: kandidaten.map(([feld, startgewicht]) => ({feld, startgewicht, ende: Array.from({length: 4}, () => Array.from({length: X.ROLLOUTS}, () => zahl(601) - 300))})),
      katago: Object.fromEntries(kandidaten.map(([feld]) => [feld, antwort(L.frageKandidat(s.id, st, feld))]))});
  }
  const nach = new Map(zeilen.map(x => [`${x.art} ${x.id}`, x])), festlegung = stufe === 'auswahl' ? null : o.festlegung;
  return {zeilen, original: p.gegenprobe.map(s => { const x = nach.get(`A ${s.id}`) || nach.get(`C1 ${s.id}`) || nach.get(`B ${s.id}`); return {art: 'original', id: s.id, zug: x.zug, q: x.q}; }),
    metas: Array.from({length: p.teile}, (_, teil) => ({stufe, teil, commit: COMMIT, stand: M.STAND, index: M.SHA_INDEX, werkzeug: WERKZEUG, festlegung: festlegung ? festlegung.sha : null, katago: stufe === 'pruefung2' ? M.KATAGO_SHA : null, netz: stufe === 'pruefung2' ? M.NETZ_SHA : null, umgebung: {cpu: 'Attrappe'}}))};
}

/* Winziges Material für den ganzen Weg mit echter Suche */
const WINZIG = {...KLEIN, auswahlPartien: 2, auswahlBloecke: 1, paarSelbst: 4, lagenSelbst: 8, gegenprobe: 3, farbtausch: 3, gnuProbe: 1, kontrollen: 2, mindestEntscheidungen: 2, ziehungen: 20, teile: {auswahl: 1, pruefung1: 1, pruefung2: 1}};
const winzig = quellen => M.baue(quellen, WINZIG);
/* GNU-Go-Attrappe: Archivurteil, wo es eines gibt, sonst abwechselnd Schwarz und Weiß vorn */
function gnuAttrappe(m) {
  const nach = new Map([...m.spiel.values()].filter(p => p.quelle === 's').map(p => [M.brettText(M.nachspielen(p.zuege).brett), p.gnu ? p.gnu.stand : p.nr % 2 ? 4.5 : -4.5]));
  return async (_p, folge, komi, erwartet) => { if (komi !== 7.5 || !folge.length) throw new Error('Aufruf'); return {stand: nach.get(erwartet), brettOk: true, fehler: []}; };
}

module.exports = {ORDNER, GEWICHTE, gewichtet, vorsprung, RECHNER, katagoAntwort, echt, quellenKlein, KLEIN, winzig, gnuAttrappe, COMMIT, WERKZEUG, rohdaten};

/* Als Kindprozess von tests/bewertung-messlatte.js: <teil|gegenprobe> <Stufe> <Quellen> <alt> <aus> <katago> <modell> */
function kind([befehl, stufe, datei, alt, aus, katago, modell]) {
  const q = JSON.parse(fs.readFileSync(datei, 'utf8')), material = winzig({...q, katago: new Map(q.katago)}), L = require(path.join(ORDNER, 'lauf.js'));
  const o = {stufe, teil: 0, alt, aus, material, festlegung: q.festlegung, sitzung: gnuAttrappe(material), katago, katagoBild: katago, modell};
  return befehl === 'teil' ? L.teil(o) : L.gegenprobe(o);
}
if (require.main === module && ['teil', 'gegenprobe'].includes(process.argv[2])) Promise.resolve().then(() => kind(process.argv.slice(2))).catch(e => { console.error(e.stack); process.exitCode = 1; });
else if (require.main === module) {
  if (process.argv[2] === 'version') { console.log('KataGo-Attrappe'); process.exit(0); }
  if (process.argv[2] !== 'analysis' || !process.argv.includes('-config') || !process.argv.includes('-model')) process.exit(3);
  if (process.env.ATTRAPPE_ABSTURZ) process.exit(9);
  const zeilen = fs.readFileSync(0, 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
  zeilen.reverse().forEach((q, k) => {            /* andere Reihenfolge als gefragt, wie bei mehreren Threads */
    if (process.env.ATTRAPPE_LUECKE && k === 0) return;
    const {id, turnNumber, currentPlayer, visits, scoreLead} = katagoAntwort(q);
    /* Zur ersten Antwort: ATTRAPPE_DAVOR eine eigene Zeile davor, ATTRAPPE_DAZU weitere Felder in derselben Zeile, beides als JSON. ATTRAPPE_HOECHSTENS: nur in einem Prozess mit so wenigen Anfragen. */
    const hier = k === 0 && zeilen.length <= Number(process.env.ATTRAPPE_HOECHSTENS || Infinity), json = name => hier && process.env[name] ? JSON.parse(process.env[name]) : null, davor = json('ATTRAPPE_DAVOR');
    if (davor) console.log(JSON.stringify({id, ...davor}));
    console.log(JSON.stringify({...(process.env.ATTRAPPE_ABSAGE && k === 0 ? {id, field: 'moves', error: 'Illegal position'} : {id, isDuringSearch: false, turnNumber, moveInfos: [], rootInfo: {currentPlayer, visits, scoreLead, winrate: 0.5}}), ...json('ATTRAPPE_DAZU')}));
  });
}
