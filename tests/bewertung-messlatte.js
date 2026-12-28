// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung (docs/bewertung-messlatte-vorabfestlegung.md §7, §9 Schritt 1).

   Bewerter, Suche und Auswertung laufen nur an künstlichen Stellungen und an Partien der Auswahl. Das ganze Archiv kommt einmal vor: Welche Partien zur
   Auswahl gehören, folgt erst aus allen Gruppen. Dieser Test zählt und spielt nach, bewertet wird dabei nichts.

   Geprüft wird:
     1. Material: Zahlen, Aufteilung, Zuteilungen und der Plan jeder Stufe, fest über Prüfsummen der Kennungen.
     2. Statistik: Paare nur in der Schicht, Ziehungen über Gruppen, Nullpunkt, Dosis, Teiler, Urteil, Einsatzorte.
     3. Bericht: An vollständig gültigen künstlichen Daten stimmt jede Hauptzahl mit einer zweiten, einfachen Rechnung überein. Dann wird immer genau
        eine Sache verletzt: Es gibt kein Urteil, der Grund stimmt, und keine Ergebniszahl erscheint.
     4. Engine: Bewerter an einer gebauten Stellung, und der ganze Weg im Kleinen mit echter Suche, GNU-Go- und KataGo-Attrappe.

   Aufruf:  node tests/bewertung-messlatte.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const {spawnSync} = require('child_process'), {isDeepStrictEqual} = require('util');
const {test, pruefe, pruefeGleich, pruefeNah, laufeTests, braucht, engineDatei} = require('./rahmen');
const A = require('./bewertung-messlatte-attrappe.js');
const M = require('../auswertung/bewertung-messlatte/material.js'), X = require('../auswertung/bewertung-messlatte/engine.js'), K = require('../auswertung/bewertung-messlatte/katago.js');
const S = require('../auswertung/bewertung-messlatte/statistik.js'), L = require('../auswertung/bewertung-messlatte/lauf.js'), B = require('../auswertung/bewertung-messlatte/bericht.js');

const WURZEL = path.join(__dirname, '..'), ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'messlatte-'));
const kopie = x => structuredClone(x), wirft = (f, muster, was) => { let g = null; try { f(); } catch (e) { g = e.message; } pruefe(g !== null && muster.test(g), `${was}: ${g === null ? 'kein Fehler' : g}`); };
const digest = l => M.sha256(l.join('\n')).slice(0, 16);

/* ── 1. Material ────────────────────────────────────────────────────────── */
test('Regeln: Schlagen, Gefangene, Selbstmord, Ko, Pass', () => {
  const f = z => M.vonGtp(z), s = new M.Spiel(), setze = (z, c) => s.setze(z === 'pass' ? -1 : f(z), c);
  for (const [z, c] of [['D4', 1], ['E4', 2], ['C5', 1], ['F5', 2], ['D6', 1], ['E6', 2], ['E5', 1]]) pruefeGleich(setze(z, c), null, z);
  pruefeGleich(setze('D5', 2), null, 'schlägt E5');
  pruefe(s.gefangen[2] === 1 && s.gefangen[1] === 0 && s.brett[f('E5')] === 0, 'ein Gefangener für Weiß');
  pruefe(/wiederholt/.test(setze('E5', 1)), 'Ko sofort zurück verboten');
  const t = new M.Spiel(s.brett, s.gefangen, {geschichte: false}); t.brett[f('E5')] = 0; t.brett[f('D5')] = 2;
  pruefeGleich(t.setze(f('E5'), 1), null, 'ohne Geschichte kein Ko-Verbot');
  const u = new M.Spiel(); for (const [z, c] of [['A2', 2], ['B1', 2]]) u.setze(f(z), c);
  pruefe(/Selbstmord/.test(u.setze(f('A1'), 1)), 'Selbstmord'); pruefe(/besetzt/.test(u.setze(f('A2'), 1)), 'besetzt');
  pruefe(/Halbzug 3: .*besetzt/.test(M.nachspielen([f('A1'), -1, f('A1')]).fehler), 'Nachspielen nennt den Halbzug');
  const b = new Uint8Array(361); b[f('C4')] = 1; b[f('Q16')] = 2; const g = new Uint8Array(361); g[f('C16')] = 1; g[f('Q4')] = 2;
  pruefeGleich(M.normalform(b), M.normalform(g), 'gespiegelt gleich'); pruefe(M.normalform(b) !== M.normalform(b.map(c => c ? 3 - c : 0)), 'Farbe zählt');
});

test('Ganzes Archiv: Zahlen aus §4 kommen wieder, Auswahl und Prüfung teilen keine Gruppe, keine Partie, keine Stellung', () => {
  const {m} = A.echt();
  pruefeGleich(m.gruende.join(' | '), '', 'keine Abweichung');
  const von = menge => l => new Set(m.stellungen[menge].map(l));
  for (const was of ['gruppe', 'partie', 'id']) { const a = von('auswahl')(s => s[was]); pruefe(![...von('pruefung')(s => s[was])].some(x => a.has(x)), `${was} in beiden Mengen`); }
  for (const [n, menge] of m.mengeVon) pruefe(menge === m.mengeVon.get([...m.mengeVon.keys()].find(k => m.gruppeVon.get(k) === m.gruppeVon.get(n))), `${n}: Gruppe geteilt`);
  for (const b of M.STUFE_B) pruefeGleich(m.mengeVon.get(m.bloecke.get(b)[0]), 'auswahl', `Block ${b} aus Stufe B`);
  pruefe([...m.entscheidungen, ...m.lagen].every(s => s.menge === 'pruefung'), 'Prüfung 2 nur an der Prüfung');
  /* Eine geänderte Zahl macht den Lauf ungültig */
  const falsch = M.baue({...A.echt().q, katago: new Map([...A.echt().q.katago].slice(1))}, {...M.KONFIG, soll: {...M.KONFIG.soll, schwarzVorn: 1741}});
  pruefe(falsch.gruende.some(g => /Regel 2: KataGo-Urteil/.test(g)) && falsch.gruende.some(g => /schwarzVorn ist 1740 statt 1741/.test(g)), falsch.gruende.join(' | '));
});

test('Zuteilungen aus §5, unabhängig nachgerechnet', () => {
  const {m} = A.echt(), T = [80, 120, 160, 200], bloecke = M.pruefBloecke(m), nachHash = (l, text) => [...l].sort((a, b) => M.sha256(text + a) < M.sha256(text + b) ? -1 : 1);
  const soll = [];
  bloecke.forEach((b, i) => {
    const h = Math.floor(i / 2), g = i % 2 === 0 ? [2 * b - 1, 1] : [2 * b, 0], f = i % 2 === 0 ? [2 * b, 0] : [2 * b - 1, 1];
    soll.push(`g${g[0]}-${T[h % 4] + g[1]}`, `f${f[0]}-${T[(h + 2) % 4] + f[1]}`);
  });
  const gruppen = M.pruefGruppen(m);
  nachHash(gruppen, 'bewertung/paar/').slice(0, 318).forEach((s, i) => soll.push(`s${s}-${T[i % 4] + (Math.floor(i / 4) % 2 ? 1 : 0)}`));
  pruefeGleich(m.entscheidungen.map(s => s.id).join(), soll.join(), '636 Entscheidungen');
  pruefe(m.entscheidungen.every(s => s.quelle === 's' || s.ki === s.amZug), 'im Archiv ist die KI am Zug');
  const lagen = nachHash(gruppen, 'bewertung/lage/').slice(0, 1280).map((s, i) => `s${s}-${[120, 160, 200, 240, 280][i % 5] + s % 2}`);
  bloecke.forEach((b, i) => [`g${2 * b - 1}`, `g${2 * b}`, `f${2 * b - 1}`, `f${2 * b}`].forEach((n, j) => lagen.push(`${n}-${[80, 100, 120, 160, 200][(i + j) % 5]}`)));
  pruefeGleich(m.lagen.map(s => s.id).join(), lagen.join(), '1 916 Stellungen für C1');
});

/* Umfang und genaue Zusammensetzung jeder Stufe. Eine andere Zuteilung, Stichprobe oder Reihenfolge ändert die Prüfsumme. */
const PLAN = {
  auswahl: {teile: 4, zahl: '6620/0/0/401/100/0/200/200', digest: 'dec35b82adcb6d85'},
  pruefung1: {teile: 8, zahl: '15680/0/0/962/100/0/200/200', digest: '084094e488980115'},
  pruefung2: {teile: 20, zahl: '0/636/1916/0/0/128/200/200', digest: 'dcbf27df14bc9a77'}
};
test('Plan jeder Stufe: Umfang, Zusammensetzung und Verteilung auf die Teile', () => {
  const {m} = A.echt();
  for (const [stufe, soll] of Object.entries(PLAN)) {
    const p = L.plan(m, stufe), listen = [p.suchen, p.entscheidungen, p.lagen, p.gnu, p.gnuProbe, [...p.kontrollen], p.gegenprobe, [...p.farbtausch]], id = x => x.id || x;
    pruefeGleich(p.teile, soll.teile, `${stufe}: Teile`); pruefeGleich(listen.map(l => l.length).join('/'), soll.zahl, `${stufe}: Umfang`);
    pruefeGleich(digest(listen.map(l => l.map(id).join())), soll.digest, `${stufe}: Zusammensetzung`);
    const teile = Array.from({length: p.teile}, (_, t) => L.anteil(p, t));
    for (const [was, ganz] of [['suchen', p.suchen], ['entscheidungen', p.entscheidungen], ['lagen', p.lagen], ['gnu', [...p.gnu, ...p.gnuProbe]], ['gegenprobe', p.gegenprobe]])
      pruefeGleich(teile.flatMap(t => t[was].map(id)).sort().join(), ganz.map(id).sort().join(), `${stufe}: ${was} je einmal verteilt`);
    pruefe([...p.suchen, ...p.lagen, ...p.entscheidungen].every(s => s.menge === (stufe === 'auswahl' ? 'auswahl' : 'pruefung')), `${stufe}: richtige Menge`);
  }
  wirft(() => L.plan(m, 'haupt'), /unbekannt/, 'fremde Stufe'); wirft(() => L.anteil(L.plan(m, 'auswahl'), 4), /nicht in 0\.\.3/, 'fremder Teil');
});

/* ── 2. Statistik ───────────────────────────────────────────────────────── */
const alle = [{name: 'alle', hat: () => true}];
test('AUC: Paare nur innerhalb der Schicht, Gleichstand halb, Ziehung über Gruppen', () => {
  const e = (gruppe, schicht, vorn, w) => ({gruppe, schicht, merk: {}, vorn, w: {x: w}});
  /* In jeder Schicht perfekt, über die Schichten gemischt nicht */
  const zwei = [e('a', 1, 1, 2), e('b', 1, -1, 1), e('c', 2, 1, 12), e('d', 2, -1, 11), e('e', 2, -1, 11.5)];
  pruefeGleich(JSON.stringify(S.auc(zwei, 'x', alle).alle), JSON.stringify({auc: 1, doppelt: 6, paare: 3, ziehung: null}), 'drei Paare statt sechs');
  pruefeGleich(S.auc([e('a', 1, 1, 5), e('b', 1, -1, 5), e('c', 1, 0, 9)], 'x', alle).alle.auc, 0.5, 'Gleichstand halb, Unentschieden ohne Paar');
  pruefeGleich(S.auc([e('a', 1, 1, 1), e('b', 1, -1, 2)], 'x', alle).alle.auc, 0, 'falsch herum'); pruefeGleich(S.auc([e('a', 1, 1, 1)], 'x', alle).alle.auc, null, 'kein Paar');
  /* Zwei Gruppen mit je 50 gleichen Einheiten: Über Gruppen gezogen gibt es nur drei Möglichkeiten, über Stellungen viele */
  const klumpen = ['p', 'q'].flatMap((g, k) => Array.from({length: 50}, (_, i) => e(g, 1, i % 2 ? 1 : -1, k ? i % 2 : -(i % 2))));
  const Z = S.ziehungen([{name: 'probe', gruppen: S.gruppenVon(klumpen)}], 500); pruefeGleich(Z.breite, 2, 'zwei Gruppen');
  for (let z = 0; z < Z.n; z++) pruefeGleich(Z.zahl[2 * z] + Z.zahl[2 * z + 1], 2, 'je Ziehung zwei Gruppen');
  const werte = new Set([...S.auc(klumpen, 'x', alle, Z).alle.ziehung]);
  pruefeGleich([...werte].sort().join(), '0,0.5,1', 'nur ganze Gruppen'); pruefe(S.intervall(S.auc(klumpen, 'x', alle, Z).alle.ziehung, 0.05).join() === '0,1', 'volle Breite');
  wirft(() => S.auc([e('fremd', 1, 1, 1), e('p', 1, -1, 0)], 'x', alle, Z), /ohne gezogene Gruppe/, 'fremde Gruppe');
});

test('Quantile, Mittel, Treffer, Paarquote', () => {
  pruefeGleich(S.quantil([0, 10, 20, 30], 0.5), 15, 'interpoliert'); pruefeGleich(S.quantil([1, 2, 3], 1), 3, 'Rand');
  pruefeGleich(S.intervall([1, NaN], 0.05), null, 'Ziehung ohne Wert');
  pruefeGleich([S.treffer(3, 2, 1), S.treffer(3, 2, -1), S.treffer(1, 2, -1), S.treffer(2, 2, 1)].join(), '1,0,1,0.5', 'Treffer');
  const k = (kg, w) => ({kg, w: {x: w}});
  pruefeGleich(S.paarquote([k(0, 0), k(1.99, 5)], 'x'), null, 'unter 2 Punkten kein Paar'); pruefeGleich(S.paarquote([k(0, 0), k(2, 5)], 'x'), 1, 'genau 2 Punkte sind ein Paar');
  pruefeGleich(S.paarquote([k(0, 0), k(3, 0), k(6, -1)], 'x'), 1 / 6, 'ein Gleichstand, zwei falsch');
  const Z = S.ziehungen([{name: 'probe', gruppen: ['a', 'b']}], 50), r = S.mittel([{gruppe: 'a', merk: {}, w: {x: 1}}, {gruppe: 'b', merk: {}, w: {x: 0}}, {gruppe: 'b', merk: {}, w: {x: 0}}], 'x', alle, Z).alle;
  pruefeNah(r.mittel, 1 / 3, 1e-15, 'Mittel'); pruefe([...r.ziehung].every(v => [0, 1 / 3, 1].some(w => Math.abs(v - w) < 1e-12)), 'gewichtet nach Umfang der Gruppe');
});

test('Nullpunkt, Dosis, Teiler', () => {
  pruefeGleich(S.nullpunkt([5, 1, 9, 3], [1, -1, 1, -1]), 4, 'Mitte zwischen dem 2. und 3. Wert von oben'); pruefeGleich(S.nullpunkt([5, 1, 9, 3], [-1, -1, 1, -1]), 7, 'einmal Schwarz vorn');
  wirft(() => S.nullpunkt([1, 2], [1, 1]), /nicht bestimmbar/, 'nur eine Seite');
  pruefeGleich(S.waehleDosis([{g: 2, doppelt: 5}, {g: 10, doppelt: 8}, {g: 5, doppelt: 8}, {g: 40, doppelt: 7}]), 5, 'Gleichstand: kleinere'); pruefeGleich(S.DOSEN.join(), '2,5,10,20,40', 'Dosen aus §3');
  const h = S.histogramm(S.histogramm(new Map(), [3, -3, 8]), [0]); pruefeGleich(JSON.stringify([...h]), '[[3,2],[8,1],[0,1]]', 'Betrag und Anzahl');
  pruefeNah(S.teiler(h, S.mittlererBetrag(h, 12.5)), 12.5, 1e-4, 'Teiler trifft den mittleren Betrag');
});

test('Urteil, Mehrfachtests, Kontrolle und Einsatzorte nach §6', () => {
  const u = (...a) => { const r = S.urteil(...a); return r.urteil + (r.gemischt.length ? `/${r.gemischt.join()}` : ''); };
  pruefeGleich(u(0.05, [0.01, 0.09]), 'bestanden', 'klar besser'); pruefeGleich(u(0.02, [0.001, 0.04]), 'bestanden', 'genau 2 Punkte'); pruefeGleich(u(0.019, [0.001, 0.04]), 'nicht bestanden', 'unter 2 Punkten');
  pruefeGleich(u(0.05, [0, 0.09]), 'nicht bestanden', 'Untergrenze genau 0'); pruefeGleich(u(-0.01, [-0.02, -0.001]), 'schlechter', 'Obergrenze unter 0');
  pruefeGleich(u(0.05, [0.01, 0.09], [-0.05, -0.01]), 'widersprüchlich', 'zweiter Maßstab dagegen'); pruefeGleich(u(0.05, [0.01, 0.09], [-0.05, 0.01]), 'bestanden', 'zweiter Maßstab offen');
  pruefeGleich(u(0.05, [0.01, 0.09], null, [{name: 'X', ci95: [-0.2, -0.1]}, {name: 'Y', ci95: null}, {name: 'Z', ci95: [-0.2, 0]}]), 'bestanden/X', 'gemischt');
  pruefeGleich(['A', 'B', 'C1', 'C2', 'C3'].map(t => (100 * (1 - S.ALPHA[t])).toFixed(2)).join(), '98.33,98.33,98.33,99.17,99.17', 'Breite der Intervalle');
  pruefeGleich([[0.01, 0.1], [-0.1, 0.1], [-0.1, -0.01]].map(S.kontrolle).join(), 'heute klar besser,nicht zu unterscheiden,ohne Übertragung klar besser', 'Kontrolle');
  const o = (a, b, c1, c2, c3, k = 'heute klar besser') => { const t = x => x && {urteil: x}, e = S.einsatzorte({A: t(a), B: t(b), C1: t(c1), C2: t(c2), C3: t(c3)}, k); return [e.aufgabe, e.zugbewertung, e.rolloutEnde].join(); };
  const j = 'bestanden', n = 'nicht bestanden', s = 'schlechter', w = 'widersprüchlich';
  pruefeGleich(o(j, n, n, j, n), 'true,false,true', 'C2 genügt'); pruefeGleich(o(w, j, n, n, j), 'false,true,true', 'C3 genügt'); pruefeGleich(o(n, n, j, n, n), 'false,false,false', 'C1 allein gibt nichts frei');
  pruefeGleich(o(j, j, s, j, j), 'true,true,false', 'C1 schließt aus'); pruefeGleich(o(j, j, n, w, j), 'true,true,false', 'Widerspruch schließt aus'); pruefeGleich(o(j, j, n, j, s), 'true,true,false', 'C3 schlechter schließt aus');
  pruefeGleich(o(j, null, n, j, null), 'true,,', 'fehlender Teil bleibt offen'); pruefeGleich(o(n, n, n, n, j, 'ohne Übertragung klar besser'), 'false,false,false', 'C3 widerspricht der Spielmessung');
});

/* ── KataGo-Anbindung ───────────────────────────────────────────────────── */
test('KataGo: Anfragen beschreiben die Stellung, jede Antwort wird zugeordnet, eine fremde fällt auf', () => {
  const brett = new Uint8Array(361); brett[M.vonGtp('D4')] = 1; brett[M.vonGtp('Q16')] = 2;
  const q = K.frageStellung('C1-ende-x', brett, 2, 512), z = K.frageZuege('B-x-5', [M.vonGtp('D4'), M.vonGtp('Q16'), -1]);
  pruefeGleich(JSON.stringify([q.initialStones, q.initialPlayer, q.moves, q.rules, q.komi, q.analyzeTurns, q.maxVisits]), '[[["W","Q16"],["B","D4"]],"W",[],"chinese",7.5,[0],512]', 'reine Stellung');
  pruefeGleich(JSON.stringify([z.moves, z.analyzeTurns, z.maxVisits]), '[[["B","D4"],["W","Q16"],["B","pass"]],[3],64]', 'Zugfolge');
  pruefe(q.id !== K.frageStellung('C1-ende-x', brett, 1, 512).id, 'Seite am Zug steckt in der Kennung');
  const programm = path.join(ordner, 'katago'), modell = path.join(ordner, 'netz'); fs.writeFileSync(programm, `#!/bin/sh\nexec "${process.execPath}" "${path.join(__dirname, 'bewertung-messlatte-attrappe.js')}" "$@"\n`, {mode: 0o755}); fs.writeFileSync(modell, 'x');
  const rechne = (env, je = 1) => { Object.assign(process.env, env); try { return K.rechne([q, z], {katago: programm, modell, cfg: modell, jeProzess: je}); } finally { for (const k of Object.keys(env)) delete process.env[k]; } };
  const a = rechne({}, 2), paar = f => ({frage: f, antwort: a.get(f.id)});
  pruefeNah(K.urteil(paar(q), q).vorsprung, A.vorsprung(brett, 2), 1e-12, 'Stellung'); pruefeNah(K.urteil(paar(z), z).vorsprung, A.vorsprung(brett, 2), 1e-12, 'Zugfolge ergibt dieselbe Stellung');
  wirft(() => rechne({ATTRAPPE_LUECKE: '1'}), /keine Antwort/, 'Lücke'); wirft(() => rechne({ATTRAPPE_ABSTURZ: '1'}), /Exit 9/, 'Absturz'); wirft(() => K.rechne([q, q], {}), /doppelte Anfrage/, 'doppelt');
  pruefe(/Illegal/.test(K.urteil({frage: q, antwort: rechne({ATTRAPPE_ABSAGE: '1'}).get(q.id)}, q).fehlt), 'Absage zählt als ohne Wert');
  pruefeGleich(JSON.stringify(rechne({ATTRAPPE_ABSAGE: '1'}).get(q.id)), JSON.stringify({id: q.id, fehler: 'Illegal position'}), 'Absage im Datensatz');
  /* Was KataGo schreibt, wird geprüft, bevor Felder wegfallen: Ergebnis und Ablehnung in einer Zeile, eine Ablehnung ohne Grund, eine Ablehnung und danach doch ein Ergebnis */
  const ausgabe = (name, x, mehr = {}) => () => rechne({[name]: JSON.stringify(x), ...mehr}), ergebnis = /widersprüchliche Ablehnung von \S+, dazu isDuringSearch, turnNumber, moveInfos, rootInfo$/, absage = {ATTRAPPE_ABSAGE: '1'};
  for (const error of ['Illegal move', ' ', '', null, 5]) wirft(ausgabe('ATTRAPPE_DAZU', {error}), ergebnis, `Ergebnis mit error ${JSON.stringify(error)}`); wirft(ausgabe('ATTRAPPE_DAZU', {error: 'x', isDuringSearch: true}), ergebnis, 'Zwischenstand mit error');
  for (const error of [' ', '', null, 5]) wirft(ausgabe('ATTRAPPE_DAZU', {error}, absage), /widersprüchliche Ablehnung von \S+, ohne Grund$/, `Ablehnung mit error ${JSON.stringify(error)}`);
  wirft(ausgabe('ATTRAPPE_DAZU', {turnNumber: 3}, absage), /, dazu turnNumber$/, 'Ablehnung mit Rest'); wirft(ausgabe('ATTRAPPE_DAVOR', {field: 'moves', error: 'x'}), /unerwartete oder doppelte Antwort/, 'Ablehnung, dann ein Ergebnis');
  /* Eine Warnung bricht ab: in der Form von KataGo als eigene Zeile vor dem Ergebnis, ebenso in der Zeile des Ergebnisses, einer Ablehnung oder eines Zwischenstands */
  const warnung = {field: 'rules', warning: 'Rules not supported by neural net'}, gewarnt = /KataGo warnt bei \S+: .*not supported/; wirft(ausgabe('ATTRAPPE_DAVOR', warnung), gewarnt, 'Warnung davor'); wirft(ausgabe('ATTRAPPE_DAZU', warnung), gewarnt, 'Warnung im Ergebnis');
  wirft(ausgabe('ATTRAPPE_DAZU', warnung, absage), gewarnt, 'Warnung in der Ablehnung'); wirft(ausgabe('ATTRAPPE_DAZU', {...warnung, isDuringSearch: true}), gewarnt, 'Warnung im Zwischenstand'); wirft(ausgabe('ATTRAPPE_DAZU', {warning: ''}), /KataGo warnt/, 'leere Warnung');
  const falsch = (p, e, muster) => pruefe(muster.test(K.urteil(p, e).falsch || ''), `${muster}: ${JSON.stringify(K.urteil(p, e))}`), mit = x => ({frage: q, antwort: {...a.get(q.id), ...x}});
  falsch(paar(z), q, /andere/); falsch({frage: q, antwort: a.get(z.id)}, q, /andere/); falsch(mit({visits: 511}), q, /511 Besuche/); for (const visits of ['512', 512.5, Infinity, null, undefined]) falsch(mit({visits}), q, /keine ganze Zahl/); falsch(mit({currentPlayer: 'B'}), q, /Seite am Zug/); falsch(mit({turnNumber: 1}), q, /Halbzug/);
  falsch(mit({scoreLead: null}), q, /nicht endlich/); falsch(mit({fehler: 'x'}), q, /^Ablehnung nennt auch turnNumber, currentPlayer, visits, scoreLead$/); for (const fehler of ['', ' ', null, 5, true]) falsch({frage: q, antwort: {id: q.id, fehler}}, q, /^Ablehnung ohne Grund$/); falsch(undefined, q, /fehlt/);
});

/* ── 3. Bericht an künstlichen Daten ────────────────────────────────────── */
let _klein = null;
/* Kleines Material aus Auswahlpartien, dazu gültige Rohdaten je Stufe. Die Festlegung kommt aus der künstlichen Auswahl. */
function klein() {
  if (_klein) return _klein;
  const m = M.baue(A.quellenKlein(120, 16), A.KLEIN), auswahl = A.rohdaten(m, 'auswahl'), a = B.auswerten(m, A.RECHNER, auswahl, {stufe: 'auswahl', commit: A.COMMIT, werkzeug: A.WERKZEUG});
  if (!a.gueltig) throw new Error(`künstliche Auswahl ungültig: ${JSON.stringify(a.teile.Festlegung.gruende)}`);
  const festlegung = {...a.teile.Festlegung.festlegung, sha: 'c'.repeat(64)};
  return _klein = {m, festlegung, erg: {auswahl: a}, roh: {auswahl, pruefung1: A.rohdaten(m, 'pruefung1', {festlegung}), pruefung2: A.rohdaten(m, 'pruefung2', {festlegung})}};
}
const optionen = stufe => ({stufe, commit: A.COMMIT, werkzeug: A.WERKZEUG, festlegung: stufe === 'auswahl' ? null : klein().festlegung});
const werte = (stufe, aendere = null, extra = {}) => { const k = klein(), roh = aendere ? kopie(k.roh[stufe]) : k.roh[stufe]; if (aendere) aendere(roh); return B.auswerten(extra.m || k.m, extra.rechner || A.RECHNER, roh, {...optionen(stufe), ...extra.o}); };
const ergebnis = stufe => { const k = klein(); return k.erg[stufe] || (k.erg[stufe] = werte(stufe)); };

test('Kleines Material: nur Partien der Auswahl, in sich stimmig', () => {
  const {m} = klein(), e = A.echt().m;
  pruefe([...m.spiel.keys()].every(n => e.mengeVon.get(n) === 'auswahl'), 'keine Prüfpartie der Festlegung'); pruefeGleich(m.gruende.length, 0, 'Material');
  for (const s of ['auswahl', 'pruefung1', 'pruefung2']) { const a = ergebnis(s); pruefe(a.gueltig, `${s}: ${JSON.stringify(Object.values(a.teile).map(t => t.gruende))}`); }
});

/* Zweite Rechnung: AUC über alle Paare einzeln, Ziehung für Ziehung, mit eigenem Quantil */
const vergl = (a, b) => a > b ? 1 : a < b ? 0 : 0.5;
function einfacheAuc(l, name, gewicht) { let a = 0, n = 0; for (const s of l) if (s.vorn > 0) for (const w of l) if (w.vorn < 0 && w.schicht === s.schicht) { const g = gewicht(s) * gewicht(w); n += g; a += g * vergl(s.w[name], w.w[name]); } return a / n; }
const einfachesQuantil = (l, q) => { const s = [...l].sort((a, b) => a - b), h = (s.length - 1) * q, i = Math.floor(h); return s[i] + (h - i) * ((s[i + 1] === undefined ? s[i] : s[i + 1]) - s[i]); };
function zweiteRechnung(l, name, alpha, rechne) {
  /* dieselben Gruppen in derselben Reihenfolge, gezogen getrennt nach Quelle */
  const quellen = [['selbstspiel', 's'], ['archiv', 'a']].map(([n, x]) => ({name: n, gruppen: [...new Set(l.map(e => e.gruppe).filter(g => g[0] === x))].sort()})).filter(q => q.gruppen.length), Z = S.ziehungen(quellen, 200), d = [];
  for (let z = 0; z < 200; z++) { const g = e => Z.zahl[z * Z.breite + Z.spalte.get(e.gruppe)]; d.push(rechne(name, g) - rechne('heute', g)); }
  return {diff: rechne(name, () => 1) - rechne('heute', () => 1), ci: [einfachesQuantil(d, alpha / 2), einfachesQuantil(d, 1 - alpha / 2)]};
}
function gleich(e, soll, was) { pruefeNah(e.diff, soll.diff, 1e-12, `${was}: Differenz`); pruefeNah(e.ci[0], soll.ci[0], 1e-12, `${was}: Untergrenze`); pruefeNah(e.ci[1], soll.ci[1], 1e-12, `${was}: Obergrenze`); }
const gewichtet = (b, i) => A.gewichtet(b, A.GEWICHTE[i]);
/* Bewerter noch einmal ausgeschrieben, aus Sicht von Schwarz */
const fuenf = (w, g) => ({heute: w[0], zaehl: w[1], gebiet: w[2], misch: w[0] + g * w[2], ohne: w[3]});
const sieger = (m, roh, s) => { const z = roh.zeilen.find(x => x.art === 'gnu' && x.id === s.partie); return Math.sign(m.spiel.get(s.partie).gnu ? m.spiel.get(s.partie).gnu.stand : z.stand); };
function lageEinheiten(stufe, teil) {
  const {m, roh, festlegung: f} = klein(), menge = stufe === 'auswahl' ? 'auswahl' : 'pruefung', zeilen = new Map(roh[stufe].zeilen.filter(z => z.art === 'A').map(z => [z.id, z]));
  return m.stellungen[menge].map(s => {
    const st = M.hole(m, s), z = zeilen.get(s.id), g = f.dosis, t = f.teiler, namen = ['heute', 'zaehl', 'gebiet', 'misch', 'ohne'];
    let w = fuenf([5 * gewichtet(st.brett, 0) + 20 * (st.gefangen[1] - st.gefangen[2]), gewichtet(st.brett, 1), gewichtet(st.brett, 2), 5 * gewichtet(st.brett, 3) + 20 * (st.gefangen[1] - st.gefangen[2])], g);
    if (teil === 'C2') {
      const summe = Object.fromEntries(namen.map(n => [n, 0])); let n = 0;
      z.wurzelkind.forEach((kind, i) => { if (kind !== z.zug) return; n++; const e = fuenf(z.ende.map(x => x[i]), g); for (const b of namen) summe[b] += Math.tanh(e[b] / t[b]); });
      w = Object.fromEntries(namen.map(b => [b, summe[b] / n]));
    }
    return {s, gruppe: m.gruppeVon.get(s.partie), schicht: s.quelle === 's' ? `${s.zeit}/${s.amZug}` : `${s.quelle}/${s.zeit}/${s.ki}`, quelle: s.quelle, vorn: s.quelle === 's' ? sieger(m, roh[stufe], s) : Math.sign(m.katago.get(s.id)), w};
  });
}

test('A und C2 stimmen mit der zweiten Rechnung überein: AUC je Schicht, Ziehung über Gruppen, Breite der Intervalle', () => {
  const a = ergebnis('pruefung1');
  for (const [teil, alpha] of [['A', 0.05 / 3], ['C2', 0.05 / 6]]) {
    const l = lageEinheiten('pruefung1', teil), selbst = l.filter(e => e.quelle === 's'), archiv = l.filter(e => e.quelle !== 's');
    pruefeNah(a.teile[teil].selbst.heute.alle.wert, einfacheAuc(selbst, 'heute', () => 1), 1e-12, `${teil}: heute`);
    gleich(a.teile[teil].selbst.zaehl.alle, zweiteRechnung(l, 'zaehl', alpha, (n, g) => einfacheAuc(selbst, n, g)), `${teil} Zählvorschau`);
    gleich(a.teile[teil].selbst.misch.alle, zweiteRechnung(l, 'misch', alpha, (n, g) => einfacheAuc(selbst, n, g)), `${teil} Mischung`);
    gleich(a.teile[teil].archiv.gebiet.alle, zweiteRechnung(l, 'gebiet', alpha, (n, g) => einfacheAuc(archiv, n, g)), `${teil} Archiv`);
    const farbe = l.filter(e => e.quelle === 'f'); pruefeNah(a.teile[teil].archiv.ohne['gegen Fuego'].wert, einfacheAuc(farbe, 'ohne', () => 1), 1e-12, `${teil}: Untergruppe`);
  }
});

test('Festlegung kommt nur aus der Auswahl: Dosis, Teiler, Nullpunkte; in der Prüfung bleiben sie fest', () => {
  const f = klein().festlegung, l = lageEinheiten('auswahl', 'A'), selbst = l.filter(e => e.quelle === 's'), pruefPartien = new Set(klein().m.stellungen.pruefung.map(s => s.partie));
  pruefe(l.every(e => !pruefPartien.has(e.s.partie)), 'keine Prüfpartie');
  const roh = e => { const st = M.hole(klein().m, e.s); return [e.w.heute, gewichtet(st.brett, 2)]; }, paar = new Map(selbst.map(e => [e, roh(e)]));
  const nach = [2, 5, 10, 20, 40].map(g => ({g, auc: einfacheAuc(selbst.map(e => ({...e, w: {x: paar.get(e)[0] + g * paar.get(e)[1]}})), 'x', () => 1)})), beste = Math.max(...nach.map(x => x.auc));
  pruefeGleich(f.dosis, nach.find(x => Math.abs(x.auc - beste) < 1e-12).g, 'Dosis');
  const enden = klein().roh.auswahl.zeilen.filter(z => z.art === 'A').flatMap(z => z.ende[0].map((_, i) => fuenf(z.ende.map(x => x[i]), f.dosis))), betrag = (n, t) => enden.reduce((s, w) => s + Math.abs(Math.tanh(w[n] / t)), 0) / enden.length;
  for (const n of ['zaehl', 'gebiet', 'misch']) pruefeNah(betrag(n, f.teiler[n]), betrag('heute', 200), 1e-6, `Teiler ${n}`);
  pruefe(f.teiler.heute === 200 && f.teiler.ohne === 200, 'heute und Kontrolle bleiben bei 200');
  for (const teil of ['A', 'C2']) {
    const e = lageEinheiten('auswahl', teil), zelle = e.filter(x => x.quelle === 's' && x.s.zeit === 2 && x.s.amZug === 1), arch = e.filter(x => x.quelle !== 's' && x.s.zeit === 3);
    for (const [k, z] of [['s|2|1', zelle], ['archiv|3', arch]]) { const s = z.map(x => x.w.zaehl).sort((a, b) => b - a), n = z.filter(x => x.vorn > 0).length; pruefeNah(f.nullpunkte[teil].zaehl[k], (s[n - 1] + s[n]) / 2, 1e-12, `${teil} ${k}`); }
    pruefeGleich(Object.keys(f.nullpunkte[teil].zaehl).length, 15, 'zehn Zellen im Selbstspiel, fünf im Archiv');
    const p = lageEinheiten('pruefung1', teil).filter(x => x.quelle === 's'), quote = p.reduce((s, x) => s + S.treffer(x.w.misch, f.nullpunkte[teil].misch[`s|${x.s.zeit}|${x.s.amZug}`], x.vorn), 0) / p.length;
    pruefeNah(ergebnis('pruefung1').teile[teil].vorzeichen_selbst.misch.wert, quote, 1e-12, `${teil}: Vorzeichen-Trefferquote mit festen Nullpunkten`);
  }
});

test('B, C3 und C1 stimmen mit der zweiten Rechnung überein', () => {
  const {m, roh, festlegung: f} = klein(), a = ergebnis('pruefung2'), zeile = (art, id) => roh.pruefung2.zeilen.find(z => z.art === art && z.id === id), namen = ['heute', 'zaehl', 'gebiet', 'misch', 'ohne'];
  const faelle = m.entscheidungen.map(s => {
    const z = zeile('B', s.id), st = M.hole(m, s), v = s.amZug === 1 ? 1 : -1;
    return {gruppe: m.gruppeVon.get(s.partie), k: z.kandidaten.map(c => {
      const nach = new M.Spiel(st.brett, st.gefangen, {geschichte: false}); nach.setze(c.feld, s.amZug); const w = fuenf(A.RECHNER.bewerte(nach.brett, nach.gefangen), f.dosis), tief = n => Object.fromEntries(namen.map(b => [b, c.ende[0].slice(0, n).reduce((x, _, i) => x + Math.tanh(v * fuenf(c.ende.map(e => e[i]), f.dosis)[b] / f.teiler[b]), 0) / n]));
      return {schlaegt: nach.gefangen[s.amZug] > st.gefangen[s.amZug], kg: v * A.vorsprung(nach.brett, 3 - s.amZug), B: Object.fromEntries(namen.map(b => [b, v * w[b]])), C3: tief(64), kurz: tief(8)};
    })};
  });
  pruefe(faelle.some(x => x.k.some(c => c.schlaegt)), 'Vorbedingung: ein Kandidat schlägt');
  const quote = (fall, feld, n) => { let t = 0, r = 0; fall.k.forEach((x, i) => fall.k.slice(i + 1).forEach(y => { if (Math.abs(x.kg - y.kg) >= 2) { t++; r += vergl((x[feld][n] - y[feld][n]) * Math.sign(x.kg - y.kg), 0); } })); return t ? r / t : null; };
  const mit = faelle.filter(x => quote(x, 'B', 'heute') !== null), rechne = feld => (n, g) => { let s = 0, t = 0; for (const x of mit) { s += g(x) * quote(x, feld, n); t += g(x); } return s / t; };
  gleich(a.teile.B.zug.zaehl.alle, zweiteRechnung(mit, 'zaehl', 0.05 / 3, rechne('B')), 'B'); gleich(a.teile.C3.zug.gebiet.alle, zweiteRechnung(mit, 'gebiet', 0.05 / 6, rechne('C3')), 'C3');
  pruefeNah(a.teile.C3.kurz.misch.alle.diff, rechne('kurz')('misch', () => 1) - rechne('kurz')('heute', () => 1), 1e-12, 'erste acht Rollouts');
  const kontrolle = zweiteRechnung(mit, 'ohne', 0.05, rechne('C3')); pruefeNah(a.teile.C3.kontrolle.ci95[0], -kontrolle.ci[1], 1e-12, 'Kontrolle: heute minus ohne'); pruefeNah(a.teile.C3.kontrolle.diff, -kontrolle.diff, 1e-12, 'Kontrolle');
  const lagen = m.lagen.map(s => {
    const z = zeile('C1', s.id), st = M.hole(m, s), punkt = (t, g, amZug) => { const b = t instanceof Uint8Array ? t : M.ausText(t); return {w: fuenf(A.RECHNER.bewerte(b, g), f.dosis), kg: A.vorsprung(b, amZug)}; };
    return {gruppe: m.gruppeVon.get(s.partie), quelle: s.quelle, amZug: s.amZug, schicht: s.quelle === 's' ? `${s.zeit}/${s.amZug}` : `${s.quelle}/${s.zeit}/${s.ki}`, ausgang: punkt(st.brett, st.gefangen, s.amZug), blatt: punkt(z.sim.blatt, z.sim.blattGefangen, z.sim.amZug), ende: punkt(z.sim.ende, z.sim.endeGefangen, z.sim.endeAmZug)};
  });
  for (const p of ['ausgang', 'blatt', 'ende']) {
    const l = lagen.map(x => ({...x, vorn: Math.sign(x[p].kg), w: x[p].w})), selbst = l.filter(x => x.quelle === 's');
    pruefeNah(a.teile.C1.punkte[p].selbst.heute.alle.wert, einfacheAuc(selbst, 'heute', () => 1), 1e-12, `C1 ${p}`);
    if (p === 'ende') gleich(a.teile.C1.punkte.ende.selbst.zaehl.alle, zweiteRechnung(l, 'zaehl', 0.05 / 3, (n, g) => einfacheAuc(selbst, n, g)), 'C1 am Ende');
  }
  const selbst = lagen.filter(x => x.quelle === 's'), v = x => x.amZug === 1 ? 1 : -1, schritt = a.teile.C1.schritte.selbst.Rollout;
  pruefeNah(schritt.aenderung, selbst.reduce((s, x) => s + v(x) * (x.ende.kg - x.blatt.kg), 0) / selbst.length, 1e-9, 'Änderung aus Sicht der suchenden Seite'); pruefeNah(schritt.betrag, selbst.reduce((s, x) => s + Math.abs(x.ende.kg - x.blatt.kg), 0) / selbst.length, 1e-9, 'Betrag');
  pruefeNah(schritt.seitenwechsel, selbst.filter(x => x.ende.kg * x.blatt.kg < 0).length / selbst.length, 1e-12, 'Seitenwechsel'); pruefeGleich(a.teile.C1.besuche.n, 12, 'zwölf Kontrollen');
});

test('Ein Bewerter, der nur die KI-Farbe kennt, kommt in A am Archiv auf genau 50 %', () => {
  const {m} = klein(), ki = new Map();
  for (const s of [...m.stellungen.auswahl, ...m.stellungen.pruefung]) if (s.quelle !== 's') { const st = M.hole(m, s), k = M.stellungsHash(st.brett, st.gefangen, 1); pruefe(!ki.has(k) || ki.get(k) === s.ki, 'Vorbedingung: Stellung verrät die KI-Farbe'); ki.set(k, s.ki); }
  const blind = {...A.RECHNER, bewerte(b, g) { const w = A.RECHNER.bewerte(b, g), k = ki.get(M.stellungsHash(b, g, 1)); return k ? [w[0], k === 1 ? -9 : 9, w[2], w[3]] : w; }, farbtausch: () => true};
  const r = werte('pruefung1', null, {rechner: blind}).teile.A.archiv.zaehl; pruefeGleich(r.alle.wert, 0.5, 'alle Archivstellungen'); pruefeGleich(r['KI Weiß'].wert, 0.5, 'Untergruppe');
  const l = m.stellungen.pruefung.filter(s => s.quelle !== 's').map(s => ({gruppe: s.gruppe, schicht: 1, merk: s, vorn: Math.sign(m.katago.get(s.id)), w: {x: s.ki === 1 ? -9 : 9}}));
  pruefe(S.auc(l, 'x', alle).alle.auc > 0.6, 'ohne Schichten läge er weit über 50 %');
});

/* Jede Verletzung einzeln: [Stufe, Name, Änderung an den Rohdaten, betroffene Teile („alle“ oder Liste), Grund, Extra] */
const zeilen = (roh, art) => roh.zeilen.filter(z => z.art === art), tausche = (a, b, feld) => { [a[feld], b[feld]] = [b[feld], a[feld]]; };
const mitGewinner = z => z.wurzelkind.findIndex(k => k !== z.zug);
const FAELLE = [
  ['pruefung1', 'fremder Commit', r => { r.metas[1].commit = 'd'.repeat(40); }, 'alle', /Regel 1: Teil 1: commit/],
  ['pruefung1', 'andere Werkzeug-Kopie', r => { r.metas[0].werkzeug = 'd'.repeat(64); }, 'alle', /Regel 1: Teil 0: werkzeug/],
  ['pruefung1', 'andere Festlegung', r => { r.metas[0].festlegung = 'd'.repeat(64); }, 'alle', /Regel 1: Teil 0: festlegung/],
  ['pruefung1', 'Teil fehlt', r => { r.metas.pop(); }, 'alle', /Teil 1 hat 0 Kopfdateien/],
  ['pruefung1', 'andere Stufe', r => { r.metas[0].stufe = 'auswahl'; }, 'alle', /stufe ist auswahl/],
  ['pruefung2', 'anderes Netz', r => { r.metas[0].netz = 'd'.repeat(64); }, 'alle', /Regel 1: Teil 0: netz/],
  ['pruefung2', 'anderes KataGo', r => { r.metas[0].katago = null; }, 'alle', /Regel 1: Teil 0: katago/],
  ['pruefung1', 'Partie nicht nachspielbar', () => {}, 'alle', /Regel 3: künstlich/, {gruende: ['Regel 3: künstlich']}],
  ['pruefung1', 'Datensatz fehlt', r => { r.zeilen.splice(r.zeilen.findIndex(z => z.art === 'A'), 1); }, 'alle', /1 Datensätze fehlen/],
  ['pruefung1', 'Datensatz durch Duplikat ersetzt', r => { r.zeilen[0] = r.zeilen[1]; }, 'alle', /doppelt/],
  ['auswahl', 'Prüfpartie in der Auswahl', r => { r.zeilen.push(kopie(zeilen(klein().roh.pruefung1, 'A')[0])); }, 'alle', /gehört nicht zu dieser Stufe/],
  ['auswahl', 'Prüfpartie statt Auswahlpartie', r => { r.zeilen[0] = kopie(zeilen(klein().roh.pruefung1, 'A')[0]); }, 'alle', /gehört nicht zu dieser Stufe/],
  ['pruefung1', 'Suche auf anderer Stellung', r => { const [a, b] = zeilen(r, 'A'); tausche(a, b, 'stellung'); }, 'alle', /anderen Stellung/],
  ['pruefung1', 'Simulation fehlt', r => { zeilen(r, 'A')[0].ende[2].pop(); }, 'alle', /nicht 120 Simulationen/],
  ['pruefung1', 'Urteil von GNU Go fehlt', r => { zeilen(r, 'gnu')[0].stand = null; }, 'alle', /Regel 4: Urteil von GNU Go/],
  ['pruefung1', 'GNU Go mit Fehlermeldung', r => { zeilen(r, 'gnu')[0].fehler = ['x']; }, 'alle', /Regel 4: Urteil von GNU Go/],
  ['pruefung1', 'GNU Go an anderem Brett', r => { const [a, b] = zeilen(r, 'gnu'); tausche(a, b, 'hash'); }, 'alle', /Regel 4: Urteil von GNU Go/],
  ['pruefung1', 'Zeile von GNU Go fehlt', r => { r.zeilen.splice(r.zeilen.findIndex(z => z.art === 'gnu'), 1); }, 'alle', /Regel 4: 1 Datensätze fehlen/],
  ['pruefung1', 'Archivurteil nicht reproduziert', r => { zeilen(r, 'gnu').at(-1).stand += 1; }, 'alle', /Regel 4: Nachrechnung/],
  ['pruefung1', 'Gegenprobe: anderer Zug', r => { r.original[3].zug ^= 1; }, 'alle', /Regel 5: .*unveränderten Engine/],
  ['pruefung1', 'Gegenprobe: Q um das kleinste Bit anders', r => { r.original[3].q += Number.EPSILON; }, 'alle', /Regel 5: .*unveränderten Engine/],
  ['pruefung1', 'Gegenprobe fehlt', r => { r.original.pop(); }, 'alle', /Regel 5: Gegenprobe zu .* fehlt/],
  ['pruefung1', 'Gegenprobe durch Duplikat ersetzt', r => { r.original[0] = r.original[1]; }, 'alle', /Regel 5: Gegenprobe enthält doppelte/],
  ['pruefung1', 'Endstellungen eines anderen Wurzelkinds', r => { const z = zeilen(r, 'A')[0]; z.wurzelkind[mitGewinner(z)] = z.zug; }, 'alle', /Regel 5: .*Q aus den Endstellungen/],
  ['pruefung1', 'Q der Suche weicht ab', r => { const z = zeilen(r, 'A')[5], o = r.original.find(x => x.id === z.id); z.q += 1e-11; if (o) o.q = z.q; }, 'alle', /Regel 5: .*Q aus den Endstellungen/],
  ['pruefung1', 'Endstellung mit vertauschter Farbe', r => { const z = zeilen(r, 'A')[0]; z.ende[0] = z.ende[0].map(v => -v); }, 'alle', /Regel 5: .*Q aus den Endstellungen/],
  ['pruefung1', 'Wert einer Endstellung nicht endlich', r => { zeilen(r, 'A')[0].ende[3][7] = null; }, 'alle', /Regel 6: .*nicht endlich/],
  ['pruefung1', 'Farbtausch: ein Bewerter mit Schlagseite', () => {}, 'alle', /Regel 6: .*Farbtausch/, {rechner: {...A.RECHNER, farbtausch(b, g) { return A.RECHNER.farbtausch.call({bewerte: (x, y) => { const w = A.RECHNER.bewerte(x, y); w[1] += 0.5; return w; }}, b, g); }}}],
  ['pruefung1', 'Bewerter liefert auf dem Brett keinen Wert', () => {}, 'alle', /Regel 6: .*nicht endlich/, {rechner: {...A.RECHNER, bewerte: (b, g) => { const w = A.RECHNER.bewerte(b, g); return b[60] === 1 && b[61] === 2 ? [w[0], NaN, w[2], w[3]] : w; }, farbtausch: () => true}}],
  ['pruefung1', 'mehr als 5 % ohne Suche', r => ohneSuche(r, 'A', 24), ['C2'], /Regel 7: 24 von 460 ohne Wert/],
  ['auswahl', 'mehr als 5 % ohne Suche', r => ohneSuche(r, 'A', 24), ['Festlegung'], /Regel 7: 24 von 460 ohne Wert/],
  ['pruefung2', 'KataGo lehnt zu viele Stellungen ab', r => { zeilen(r, 'C1').slice(0, 5).forEach(z => absage(z.katago.blatt)); }, ['C1'], /Regel 7: 5 von 87 ohne Wert/],
  ['pruefung2', 'KataGo lehnt zu viele Kandidaten ab', r => { zeilen(r, 'B').slice(0, 3).forEach(z => absage(Object.values(z.katago)[7])); }, ['B', 'C3'], /Regel 7: 3 von 40 ohne Wert/],
  ['pruefung2', 'zu wenige Entscheidungen mit Paar', () => {}, ['B', 'C3'], /Regel 8: nur 39 Entscheidungen/, {konfig: {mindestEntscheidungen: 40}}],
  ['pruefung2', 'Blatt aus einer anderen Simulation', r => { const [a, b] = zeilen(r, 'C1').filter(z => z.sim.baum.length % 2 === 0); a.sim.blatt = b.sim.blatt; }, ['C1'], /Regel 9: .*Blatt passt nicht/, 'katago'],
  ['pruefung2', 'Blatt samt Baumzügen aus einer anderen Simulation', r => { const z = zeilen(r, 'C1')[0]; z.wahl = (z.wahl + 1) % 120; }, ['C1'], /Regel 9: .*nicht die geloste Simulation/],
  ['pruefung2', 'Baum eines anderen Wurzelkinds', r => { const z = zeilen(r, 'C1')[0]; const k = z.wurzelkind[z.wahl]; z.wurzelkind = z.wurzelkind.map((x, i) => i === z.wahl ? (k === z.zug ? z.wurzelkind[mitGewinner(z)] : k + 1) : x); neuesQ(r, z); }, ['C1'], /Regel 9: .*anderen Simulation/],
  ['pruefung2', 'Gefangene vom Stand vor dem Rollout', r => { const z = zeilen(r, 'C1').find(x => x.sim.blattGefangen[1] !== x.sim.endeGefangen[1]); z.sim.endeGefangen = {...z.sim.blattGefangen}; }, ['C1'], /Regel 9: .*Endstellung passt nicht/],
  ['pruefung2', 'Gefangene am Blatt vom Ausgang', r => { zeilen(r, 'C1')[0].sim.blattGefangen[2]++; }, ['C1'], /Regel 9: .*Blatt passt nicht/],
  ['pruefung2', 'Rollout-Zug fehlt', r => { zeilen(r, 'C1')[0].sim.roll.splice(4, 1); }, ['C1'], /Regel 9: .*Endstellung passt nicht/],
  ['pruefung2', '25 Rollout-Züge', r => { const z = zeilen(r, 'C1')[0].sim; z.roll.push([[...z.ende].indexOf('.'), 1]); }, ['C1'], /Regel 9: .*25 Rollout-Züge/],
  ['pruefung2', 'Wert der Endstellung aus einer anderen Simulation', r => { const z = zeilen(r, 'C1').find(x => x.wurzelkind[x.wahl] !== x.zug); z.ende[0][z.wahl] += 1; }, ['C1'], /Regel 9: .*nicht zur gelosten Simulation/],
  ['pruefung2', 'KataGo-Urteil von einer anderen Stellung', r => { const [a, b] = zeilen(r, 'C1'); tausche(a.katago, b.katago, 'ende'); }, 'alle', /ende: Urteil gehört zu einer anderen Stellung/],
  ['pruefung2', 'Urteil über das Blatt an der Endstellung', r => { const z = zeilen(r, 'C1')[0]; z.katago.ende = z.katago.blatt; }, 'alle', /ende: Urteil gehört zu einer anderen Stellung/],
  ['pruefung2', 'KataGo-Urteile zweier Kandidaten vertauscht', r => { const k = zeilen(r, 'B')[0].katago, [a, b] = Object.keys(k); [k[a], k[b]] = [k[b], k[a]]; }, 'alle', /B .*: Urteil gehört zu einer anderen Stellung/],
  ['pruefung2', 'Antwort ohne Anfrage vertauscht', r => { const [a, b] = zeilen(r, 'C1'); tausche(a.katago.ende, b.katago.ende, 'antwort'); }, 'alle', /anderen Anfrage/],
  ['pruefung2', 'andere Kandidaten als gelost', r => { const z = zeilen(r, 'B')[0]; z.kandidaten.reverse(); }, 'alle', /nicht die gelosten Kandidaten/],
  ['pruefung2', 'Rollout-Wert fehlt', r => { zeilen(r, 'B')[0].kandidaten[2].ende[1].pop(); }, 'alle', /Regel 6: B .*Rollout-Werte/],
  ['pruefung2', 'KataGo mit mehr Besuchen uneins', r => { zeilen(r, 'C1').filter(z => z.katago.ende512).slice(0, 2).forEach(z => { z.katago.ende512.antwort.scoreLead *= -1; }); }, ['C1'], /Regel 10: .*andere Seite/],
  ['pruefung2', 'Kontrolle ohne Antwort', r => { absage(zeilen(r, 'C1').find(z => z.katago.ende512).katago.ende512); }, ['C1'], /Regel 10: nur 11 von 12/]
];
function ohneSuche(r, art, n) { for (const z of zeilen(r, art).slice(0, n)) { delete z.wurzelkind; delete z.ende; delete z.zug; delete z.q; z.ohneSuche = 'Pass vor der Suche'; const o = r.original.find(x => x.id === z.id); if (o) { delete o.zug; delete o.q; o.ohneSuche = z.ohneSuche; } } }
function absage(paar) { paar.antwort = {id: paar.frage.id, fehler: 'Illegal position'}; }
/* Q und Gegenprobe zu geänderten Wurzelkindern nachziehen, damit nur die gewollte Prüfung anschlägt */
function neuesQ(r, z) { const s = klein().m.lagen.find(x => x.id === z.id), v = s.amZug === 1 ? 1 : -1, i = z.wurzelkind.map((k, j) => k === z.zug ? j : -1).filter(j => j >= 0); z.q = i.reduce((a, j) => a + Math.tanh(v * z.ende[0][j] / 200), 0) / i.length; const o = r.original.find(x => x.id === z.id); if (o) o.q = z.q; }

test('Jede verletzte Bedingung einzeln: KEIN URTEIL mit Grund, nur im betroffenen Teil, ohne Ergebniszahlen', () => {
  const {m} = klein();
  for (const [stufe, name, aendere, teile, grund, extra = {}] of FAELLE) {
    const mm = extra.gruende ? {...m, gruende: extra.gruende} : extra.konfig ? {...m, konfig: {...m.konfig, ...extra.konfig}} : m;
    const a = werte(stufe, r => { aendere(r); if (extra === 'katago') fuegeFragenAn(r); }, {m: mm, rechner: extra.rechner}), wo = `${stufe}, ${name}`;
    pruefe(!a.gueltig, `${wo}: gilt als gültig`);
    for (const [t, r] of Object.entries(a.teile)) {
      const soll = teile === 'alle' || teile.includes(t);
      pruefe(r.gueltig === !soll, `${wo}: Teil ${t} ${r.gueltig ? 'gültig' : `ungültig: ${r.gruende.slice(0, 3).join(' | ')}`}`);
      if (soll) { pruefe(r.gruende.some(g => grund.test(g)), `${wo}: ${r.gruende.slice(0, 3).join(' | ')}`); pruefeGleich(Object.keys(r).join(), 'gueltig,gruende', `${wo}: nur Gründe`); }
    }
    pruefeGleich(a.gruende.length > 0, teile === 'alle', `${wo}: ganzer Lauf`); pruefe(!a.stellungen || teile !== 'alle', `${wo}: keine Werte je Stellung`);
    const text = B.bericht(a), stuecke = text.split('\n## ').slice(1);
    pruefe(/^- \*\*KEIN URTEIL\*\*/m.test(text), `${wo}: Kopf`);
    for (const s of stuecke) if (/KEIN URTEIL/.test(s)) pruefe(!/\d[.,]\d|\|/.test(s), `${wo}: Zahl im ungültigen Teil: ${s.slice(0, 200)}`);
  }
});
/* Nach einer Änderung am Blatt die Anfragen neu stellen: So bleibt nur der Fehler, dass die Züge nicht dazu passen */
function fuegeFragenAn(r) {
  const {m} = klein(), p = L.plan(m, 'pruefung2');
  for (const s of p.lagen) { const z = r.zeilen.find(x => x.art === 'C1' && x.id === s.id); z.katago = Object.fromEntries(Object.entries(L.fragenLage(s.id, M.hole(m, s), z.sim, p.kontrollen.has(s.id))).map(([n, f]) => [n, {frage: f, antwort: A.katagoAntwort(f)}])); }
}
test('An der Grenze gültig: genau 5 % ohne Wert, genau 90 % gleiche Seite, genau so viele Entscheidungen wie verlangt', () => {
  const {m} = klein(), gut = (a, wo) => pruefe(a.gueltig, `${wo}: ${JSON.stringify(Object.values(a.teile).map(t => t.gruende))}`);
  const a = werte('pruefung1', r => ohneSuche(r, 'A', 23)); gut(a, '23 von 460'); pruefe(a.teile.C2.umfang.ohneSuche === 23 && a.teile.C2.umfang.n === 437 && a.teile.A.umfang.n === 460, 'Zahl steht im Bericht'); pruefe(/437 Stellungen, 23 ohne Suche/.test(B.bericht(a)), 'Text');
  const b = werte('pruefung2', r => { zeilen(r, 'C1').filter(z => z.katago.ende512).slice(0, 1).forEach(z => { z.katago.ende512.antwort.scoreLead *= -1; }); absage(Object.values(zeilen(r, 'B')[0].katago)[0]); }, {m: {...m, konfig: {...m.konfig, mindestEntscheidungen: 38}}});
  gut(b, '11 von 12 Kontrollen, 38 Entscheidungen'); pruefeGleich(b.teile.B.umfang.ohneWert, 1, 'eine Absage: alle Bewerter ohne diese Entscheidung'); pruefe(/38 Entscheidungen mit mindestens einem Paar, 1 ohne Paar, 1 ohne Wert/.test(B.bericht(b)), 'Umfang im Text');
  /* Liegt KataGo überall auf derselben Seite, gibt es in C1 kein Paar und kein Urteil, B und C3 bleiben */
  const c = B.auswerten(m, A.RECHNER, A.rohdaten(m, 'pruefung2', {festlegung: klein().festlegung, vorsprung: (x, y) => Math.abs(A.vorsprung(x, y)) + 1}), optionen('pruefung2'));
  pruefe(!c.teile.C1.gueltig && /Hauptmaß nicht bestimmbar/.test(c.teile.C1.gruende.join()) && c.teile.B.gueltig && c.teile.C3.gueltig, JSON.stringify(c.teile.C1.gruende));
  const d = B.auswerten(m, A.RECHNER, klein().roh.pruefung1, {...optionen('pruefung1'), festlegung: null}); pruefe(!d.gueltig && d.gruende.some(g => /Festlegung aus der Auswahl fehlt/.test(g)), 'ohne Festlegung keine Prüfung');
});

test('Berichtstext: Breiten der Intervalle, Urteile, Kontrolle; Tabelle über alle fünf Teile', () => {
  const p1 = ergebnis('pruefung1'), p2 = ergebnis('pruefung2'), t1 = B.bericht(p1), t2 = B.bericht(p2), teil = (t, n) => t.split('\n## ').find(x => x.startsWith(n));
  for (const [t, n, breite] of [[t1, 'A,', '98,33 %'], [t1, 'C2,', '99,17 %'], [t2, 'B,', '98,33 %'], [t2, 'C1,', '98,33 %'], [t2, 'C3,', '99,17 %']]) { pruefe(teil(t, n).includes(`| ${breite} |`), `${n} ${breite}`); pruefe(!teil(t, n).includes(breite === '98,33 %' ? '99,17 %' : '98,33 %'), `${n} nur ${breite}`); }
  pruefe(/\*\*Kontrolle mit bekanntem Ausgang:\*\*/.test(t2) && /erste[n]? 8 Rollouts/.test(t2) && /Zwischen 64 und 512 Besuchen/.test(t2) && /Vorzeichen-Trefferquote/.test(t1), 'Pflichtangaben');
  for (const n of ['Zeitpunkt 280', 'Weiß am Zug', 'gegen Fuego', 'KI Weiß']) pruefe(t1.includes(`| ${n} |`), n); for (const n of ['Zeitpunkt 160', 'Selbstspiel', 'gegen GNU Go', 'KI Schwarz', 'Schwarz am Zug']) pruefe(teil(t2, 'B,').includes(`| ${n} |`), `B: ${n}`);
  const g = B.gesamtText(p1, p2); pruefeGleich(g.split('\n').filter(z => /^\| (Zählvorschau|Gebiet|Mischung) \|/.test(z)).length, 6, 'je Kandidat eine Zeile in beiden Tabellen'); pruefe(/^\| Kandidat \| A \| B \| C1 \| C2 \| C3 \|$/m.test(g), 'fünf Teile');
  wirft(() => B.gesamtText(p1, {...p2, festlegung: 'd'.repeat(64)}), /verschiedenen Festlegungen/, 'zwei Festlegungen');
  const halb = B.gesamtText(p1, {...p2, teile: {...p2.teile, C3: {gueltig: false, gruende: ['x']}}}); pruefe(/Kontrolle in C3: KEIN URTEIL/.test(halb), 'ungültiger Teil');
  /* gesamt() legt nur etwas an, wenn es Prüfung 1 und 2 je genau einmal gibt; ein als Ganzes ungültiger Lauf zählt nicht */
  const w = path.join(ordner, 'gesamt'), aus = path.join(w, 'neu'), alt = path.join(w, L.ERGEBNISSE, 'pruefung1-lauf1'); for (const d of [aus, alt]) fs.mkdirSync(d, {recursive: true});
  fs.writeFileSync(path.join(aus, 'ergebnis.json'), JSON.stringify(p2)); const log = console.log, zeilen = []; console.log = x => zeilen.push(x);
  try { B.gesamt({aus, wurzel: w}); pruefe(!fs.existsSync(path.join(aus, 'gesamt.md')), 'eine Prüfung allein genügt nicht'); fs.writeFileSync(path.join(alt, 'ergebnis.json'), JSON.stringify({...p1, gruende: ['x']})); B.gesamt({aus, wurzel: w}); pruefe(!fs.existsSync(path.join(aus, 'gesamt.md')), 'ungültiger Lauf zählt nicht'); zeilen.pop(); fs.writeFileSync(path.join(alt, 'ergebnis.json'), JSON.stringify(p1)); B.gesamt({aus, wurzel: w}); } finally { console.log = log; }
  pruefeGleich(fs.readFileSync(path.join(aus, 'gesamt.md'), 'utf8'), g, 'gleicher Text'); pruefeGleich(zeilen.join(), 'Gesamttabelle entfällt: 0-mal Prüfung 1, 1-mal Prüfung 2 (verlangt: je einmal)', 'Hinweis');
});

test('Die Festlegung gilt erst, wenn ihre Prüfsumme im Doc steht', () => {
  const w = path.join(ordner, 'festlegung'), datei = path.join(w, L.FESTLEGUNG), doc = path.join(w, L.DOC), {sha, ...f} = klein().festlegung, text = JSON.stringify(f, null, 1) + '\n';
  for (const d of [datei, doc]) fs.mkdirSync(path.dirname(d), {recursive: true}); fs.writeFileSync(doc, 'noch nichts');
  wirft(() => L.ladeFestlegung(w), /fehlt: erst die Auswahl/, 'ohne Datei'); fs.writeFileSync(datei, text); wirft(() => L.ladeFestlegung(w), /steht nicht in/, 'ohne Prüfsumme im Doc');
  fs.writeFileSync(doc, `Prüfsumme \`${M.sha256(text)}\``); pruefeGleich(L.ladeFestlegung(w).dosis, f.dosis, 'gilt'); fs.appendFileSync(datei, ' '); wirft(() => L.ladeFestlegung(w), /steht nicht in/, 'nachträglich geändert');
  const fremd = JSON.stringify({...f, stand: 'x'}); fs.writeFileSync(datei, fremd); fs.writeFileSync(doc, M.sha256(fremd)); wirft(() => L.ladeFestlegung(w), /anderen Stand/, 'anderer Stand');
});

test('Festlegung im Repo: Prüfsumme steht im Doc, Datei gleicht dem Ergebnis der Auswahl, Dosis und Teiler wie in Nachtrag 3', () => {
  const f = L.ladeFestlegung(), lauf = path.join(WURZEL, L.ERGEBNISSE, 'auswahl-lauf1'), e = JSON.parse(fs.readFileSync(path.join(lauf, 'ergebnis.json'), 'utf8')), doc = fs.readFileSync(path.join(WURZEL, L.DOC), 'utf8').split('## Nachtrag 3')[1].split('## Nachtrag 4')[0];
  pruefe(fs.readFileSync(path.join(WURZEL, L.FESTLEGUNG)).equals(fs.readFileSync(path.join(lauf, 'festlegung.json'))), 'dieselbe Datei'); pruefe(e.gueltig && e.stufe === 'auswahl' && e.commit === f.commit, 'aus einem gültigen Lauf der Auswahl');
  const {sha, ...inhalt} = f; pruefe(isDeepStrictEqual(inhalt, e.teile.Festlegung.festlegung), 'jeder Wert wie in ergebnis.json, auch jeder Nullpunkt');
  const dosen = e.teile.Festlegung.dosen; pruefeGleich(dosen.map(d => d.g).join(), S.DOSEN.join(), 'alle Dosen'); pruefeGleich(S.waehleDosis(dosen), f.dosis, 'Dosis nach der Regel'); pruefe(doc.includes(`g = ${f.dosis}.`), 'Dosis im Doc');
  for (const n of ['zaehl', 'gebiet', 'misch']) pruefe(doc.includes(`| ${String(f.teiler[n]).replace('.', ',')} |`), `Teiler ${n} im Doc`); pruefe(f.teiler.heute === 200 && f.teiler.ohne === 200, 'heute und Kontrolle 200');
  for (const t of ['A', 'C2']) for (const b of B.ALLE) pruefe(Object.keys(f.nullpunkte[t][b]).length === 15 && Object.values(f.nullpunkte[t][b]).every(Number.isFinite), `Nullpunkte ${t} ${b}`);
});

test('Prüfung 1 im Repo: Bericht und Nachtrag 4 gleichen ergebnis.json, die Urteile folgen aus den Intervallen', () => {
  const lauf = path.join(WURZEL, L.ERGEBNISSE, 'pruefung1-lauf2'), e = JSON.parse(fs.readFileSync(path.join(lauf, 'ergebnis.json'), 'utf8'));
  pruefe(e.gueltig && !e.gruende.length && e.stufe === 'pruefung1' && e.teile.A.gueltig && e.teile.C2.gueltig, 'gültiger Lauf'); pruefeGleich(e.festlegung, L.ladeFestlegung().sha, 'an der Festlegung aus Nachtrag 3');
  pruefeGleich(B.bericht(e), fs.readFileSync(path.join(lauf, 'bericht.md'), 'utf8'), 'Bericht');
  const zeilen = zlib.gunzipSync(fs.readFileSync(path.join(lauf, 'stellungen.jsonl.gz'))).toString('utf8').trimEnd().split('\n').map(z => JSON.parse(z));
  pruefe(zeilen.length === e.teile.A.umfang.n && new Set(zeilen.map(z => z.id)).size === zeilen.length && zeilen.filter(z => z.C2).length === e.teile.C2.umfang.n, 'je Stellung eine Zeile, in C2 ohne die ohne Suche');
  const archiv = zeilen.filter(z => !z.schicht.startsWith('s|')), hinten = archiv.filter(z => z.schicht.endsWith('|1') ? z.massstab < 0 : z.massstab > 0).length, tausend = x => String(x).replace(/(\d)(\d{3})$/, '$1 $2');
  const doc = fs.readFileSync(path.join(WURZEL, L.DOC), 'utf8').split('## Nachtrag 4')[1].split('## Nachtrag 5')[0], tabelle = doc.split('\n').filter(z => /^\| (A|C2) \|/.test(z)).map(z => z.split('|').slice(1, -1).map(x => x.trim()));
  const zahl = x => (x < 0 ? '−' : '+') + Math.abs(100 * x).toFixed(2).replace('.', ','), namen = ['zaehl', 'gebiet', 'misch'], soll = [];
  for (const t of ['A', 'C2']) soll.push([t, ...namen.map(n => { const s = e.teile[t].selbst[n].alle, a = e.teile[t].archiv[n].alle; return s.ci[1] < 0 ? 'schlechter' : s.ci[0] > 0 && s.diff >= 0.02 ? (a.ci95[1] < 0 ? 'widersprüchlich' : 'bestanden') : 'nicht bestanden'; })]);
  for (const z of soll) pruefeGleich(namen.map(n => e.teile[z[0]].urteile[n].urteil).join(), z.slice(1).join(), `Urteile ${z[0]} aus den Intervallen`);
  for (const [t, breite] of [['A', '98,33 %'], ['C2', '99,17 %']]) for (const [m, name, ci, b] of [['selbst', 'Selbstspiel', 'ci', breite], ['archiv', 'KataGo', 'ci95', '95 %']]) {
    const x = e.teile[t][m]; soll.push([t, name, b, zahl(x.heute.alle.wert).slice(1) + ' %', ...namen.map(n => `${zahl(x[n].alle.diff)} [${x[n].alle[ci].map(zahl).join('; ')}]`)]);
  }
  pruefeGleich(tabelle.map(z => z.join(' | ')).join('\n'), soll.map(z => z.join(' | ')).join('\n'), 'beide Tabellen in Nachtrag 4');
  pruefe(doc.replace(/\s+/g, ' ').includes(`an diesen ${tausend(archiv.length)} Prüfstellungen ${(100 * hinten / archiv.length).toFixed(1).replace('.', ',')} % (${tausend(hinten)})`), `KI hinten: ${hinten} von ${archiv.length}`);
});

test('Prüfung 2 im Repo: Bericht, Gesamttabelle und Nachtrag 5 gleichen ergebnis.json, die Urteile folgen aus den Intervallen', () => {
  const lies = (o, d) => fs.readFileSync(path.join(WURZEL, L.ERGEBNISSE, o, d)), e = JSON.parse(lies('pruefung2-lauf3', 'ergebnis.json')), e1 = JSON.parse(lies('pruefung1-lauf2', 'ergebnis.json')), t = {...e1.teile, ...e.teile};
  pruefe(e.gueltig && !e.gruende.length && e.stufe === 'pruefung2' && ['B', 'C1', 'C3'].every(x => e.teile[x].gueltig), 'gültiger Lauf'); pruefeGleich(e.festlegung, L.ladeFestlegung().sha, 'an der Festlegung aus Nachtrag 3');
  pruefeGleich(B.bericht(e), lies('pruefung2-lauf3', 'bericht.md').toString('utf8'), 'Bericht'); pruefeGleich(B.gesamtText(e1, e), lies('pruefung2-lauf3', 'gesamt.md').toString('utf8'), 'Gesamttabelle');
  const roh = zlib.gunzipSync(lies('pruefung2-lauf3', 'rohdaten.jsonl.gz')).toString('utf8').trimEnd().split('\n').map(z => JSON.parse(z)), je = (art, f = () => true) => roh.filter(z => z.art === art && f(z)).length;
  pruefe(je('B') === e.teile.B.umfang.n && je('C1', z => !z.ohneSuche) === e.teile.C1.umfang.n && je('C1', z => z.ohneSuche) === e.teile.C1.umfang.ohneWert && new Set(roh.map(z => z.art + z.id)).size === roh.length, 'Rohdaten: je Stellung ein Datensatz');
  const doc = fs.readFileSync(path.join(WURZEL, L.DOC), 'utf8').split('## Nachtrag 5')[1], zellen = m => doc.split('\n').filter(z => m.test(z)).map(z => z.split('|').slice(1, -1).map(x => x.trim()).join(' | '));
  const namen = ['zaehl', 'gebiet', 'misch'], mass = {A: t.A.selbst, B: t.B.zug, C1: t.C1.punkte.ende.selbst, C2: t.C2.selbst, C3: t.C3.zug}, zahl = (x, n = 2) => (x < 0 ? '−' : '+') + Math.abs(100 * x).toFixed(n).replace('.', ','), zelle = (v, ci, n) => `${zahl(v.diff, n)} [${v[ci].map(x => zahl(x, n)).join('; ')}]`;
  const urteil = {}; for (const n of namen) urteil[n] = Object.keys(mass).map(x => { const s = mass[x][n].alle, u = s.ci[1] < 0 ? 'schlechter' : s.ci[0] > 0 && s.diff >= 0.02 ? 'bestanden' : 'nicht bestanden'; pruefeGleich(t[x].urteile[n].urteil, u, `${x} ${n} aus dem Intervall`); return u; });
  pruefe(!Object.values(urteil).flat().includes('bestanden'), 'nichts bestanden, also kein Einsatzort'); pruefeGleich(zellen(/^\| (Zählvorschau|Gebiet|Mischung) \|/).join('\n'), namen.map(n => [B.NAME[n], ...urteil[n]].join(' | ')).join('\n'), 'Urteile in Nachtrag 5');
  pruefeGleich(zellen(/^\| (B|C1|C3) \|/).join('\n'), [['B', '98,33 %'], ['C1', '98,33 %'], ['C3', '99,17 %']].map(([x, b]) => [x, b, zahl(mass[x].heute.alle.wert).slice(1) + ' %', ...namen.map(n => zelle(mass[x][n].alle, 'ci'))].join(' | ')).join('\n'), 'Zahlen in Nachtrag 5');
  /* Zahlen im Fließtext, Zeilenumbrüche egal */
  const text = doc.replace(/\s+/g, ' '), P = t.C1.punkte, S1 = t.C1.schritte, k1 = x => x.toFixed(1).replace('.', ','), quote = x => k1(100 * x);
  for (const [was, x] of [['Mischung Ausgang', zelle(P.ausgang.selbst.misch.alle, 'ci95', 1)], ['Mischung Blatt', zelle(P.blatt.selbst.misch.alle, 'ci95', 1)], ['Mischung Ende', zelle(P.ende.selbst.misch.alle, 'ci95', 1)], ['Zählvorschau 280 Ausgang', zelle(P.ausgang.selbst.zaehl['Zeitpunkt 280'], 'ci95', 1)],
    ['Zählvorschau 280 Ende', zelle(P.ende.selbst.zaehl['Zeitpunkt 280'], 'ci95', 1)], ['Zählvorschau 200 in B', zelle(t.B.zug.zaehl['Zeitpunkt 200'], 'ci95', 1)], ['Zählvorschau 200 in C3', zelle(t.C3.zug.zaehl['Zeitpunkt 200'], 'ci95', 1)], ['Mischung Ausgang im Archiv', zelle(P.ausgang.archiv.misch.alle, 'ci95', 1)], ['Zeitpunkt 200 in B', `mit ${quote(t.B.zug.heute['Zeitpunkt 200'].wert)} % unter der Ratequote bleibt, die Zählvorschau kommt auf ${quote(t.B.zug.zaehl['Zeitpunkt 200'].wert)} %`], ['Kontrolle', zelle(t.C3.kontrolle, 'ci95', 1)], ['ohne Übertragung in B', zelle(t.B.zug.ohne.alle, 'ci95', 1)],
    ['heute in B und C3', `in ${quote(mass.B.heute.alle.wert)} % und nach 64 Rollouts in ${quote(mass.C3.heute.alle.wert)} %`], ['Startgewicht', `kommt auf ${quote(t.B.zug.start.alle.wert)} %`],
    ['Rollout', `in ${quote(S1.selbst.Rollout.seitenwechsel)} % (Selbstspiel) und ${quote(S1.archiv.Rollout.seitenwechsel)} % (Archiv)`], ['Rollout, Punkte', `um ${k1(S1.selbst.Rollout.betrag)} und ${k1(S1.archiv.Rollout.betrag)} Punkte`],
    ['Baumsuche', `${quote(S1.selbst.Baumsuche.seitenwechsel)} und ${quote(S1.archiv.Baumsuche.seitenwechsel)} % sowie ${k1(S1.selbst.Baumsuche.betrag)} und ${k1(S1.archiv.Baumsuche.betrag)} Punkte`]]) pruefe(text.includes(x), `${was}: ${x}`);
});

/* ── 4. Engine und ganzer Weg ───────────────────────────────────────────── */
const alt = path.join(ordner, 'alt');
let meta = null; try { meta = L.vorbereiten(alt, A.COMMIT); } catch (e) { /* Grund unten */ }
const engineDa = () => braucht('GIT_ENGINE', !!meta && !!engineDatei(M.STAND), `Commit ${M.STAND.slice(0, 12)} fehlt im Git-Objektspeicher (flacher Klon?)`), OHNE = {skip: `Commit ${M.STAND.slice(0, 12)} nicht verfügbar (flacher Klon)`};

test('Bewerter an gebauten Stellungen: Vorzeichen, Farbe, Gefangene, Kontrolle ohne Übertragung', () => {
  if (!engineDa()) return OHNE;
  const E = X.ladeEngine(path.join(alt, 'index-werkzeug.html')); X.setzeStandard(E);
  /* Schwarz füllt elf Spalten, Weiß sieben, beide mit einzelnen Augen; dazwischen liegt eine leere Spalte */
  const b = new Uint8Array(361), leer = {1: 0, 2: 0}; for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) { const auge = y % 3 === 1; if (x <= 10 && !(auge && (x === 2 || x === 6))) b[y * 19 + x] = 1; if (x >= 12 && !(auge && x === 15)) b[y * 19 + x] = 2; }
  const w = X.bewerte(E, b, leer); pruefe(w.every(v => v > 0), `alle sehen Schwarz vorn: ${w}`); pruefeGleich(w[1], 76, 'Zählvorschau: 209 gegen 133 Punkte'); pruefeGleich(w[0], E.evaluateBoard(b, 1, leer), 'heute'); pruefeGleich(w[2], E.gebietBilanz(b), 'Gebiet');
  pruefe(X.farbtausch(E, b, {1: 3, 2: 1}), 'Farbtausch ergibt das Negative'); pruefe(X.bewerte(E, b.map(c => c ? 3 - c : 0), leer).every(v => v < 0), 'getauscht liegt Weiß vorn');
  pruefeGleich(X.mischung(w, 10), w[0] + 10 * w[2], 'Mischung'); E.PARAMS.gebietGewicht = 10; pruefeNah(X.mischung(w, 10), E.evaluateBoard(b, 1, leer), 1e-9, 'Mischung ist der Schalter gebietGewicht'); X.setzeStandard(E);
  const c = X.bewerte(E, b, {1: 5, 2: 0}); pruefe(c[0] > w[0] && c[3] > w[3], 'Gefangene von Schwarz zählen für Schwarz'); pruefeGleich([c[1], c[2]].join(), [w[1], w[2]].join(), 'Flächenzählung kennt keine Gefangenen');
  /* Acht weiße Steine in einer Reihe, oben und unten Schwarz, zwei Freiheiten: Übertragung gibt die Hälfte schon als Gefangene, 8 · 20 / 2 */
  const t = new Uint8Array(361); for (let x = 4; x < 12; x++) { t[9 * 19 + x] = 2; t[8 * 19 + x] = t[10 * 19 + x] = 1; } const d = X.bewerte(E, t, leer); pruefeGleich(d[0] - d[3], 80, 'Kontrolle liegt unter heute'); pruefeGleich(E.PARAMS.deathTransfer, E.STANDARD.deathTransfer, 'Parameter zurückgestellt');
  E.PARAMS.deathTransfer = 0; pruefeGleich(E.evaluateBoard(t, 1, leer), d[3], 'Kontrolle ist deathTransfer 0'); X.setzeStandard(E);
});

test('Lose und Rollouts: Kandidaten ohne Blick auf Rang und Startgewicht, 64 nachspielbare Rollouts der Gegenseite, gleicher Zufall gleiches Ergebnis', () => {
  const los = t => M.sha256(t), kinder = Array.from({length: 16}, (_, i) => [i * 7, 1 / (i + 1)]), soll = kinder.map(k => k[0]).sort((a, b) => los(`bewertung/kandidat/x/${a}`) < los(`bewertung/kandidat/x/${b}`) ? -1 : 1).slice(0, 8);
  pruefeGleich(X.waehleKandidaten('x', kinder).map(k => k[0]).join(), soll.join(), 'nach SHA-256'); pruefeGleich(X.waehleKandidaten('x', kinder.map(([f, p]) => [f, 1 - p]).reverse()).map(k => k[0]).join(), soll.join(), 'Rang und Gewicht egal'); pruefeGleich(X.waehleKandidaten('x', kinder.slice(0, 5)).length, 5, 'weniger als acht Kinder');
  pruefeGleich(L.losSimulation('g15-100'), parseInt(los('bewertung/simulation/g15-100').slice(0, 8), 16) % 120, 'geloste Simulation'); pruefeGleich([X.SIMULATIONEN, X.ROLLOUTS, X.ROLLOUTS_KURZ, X.KANDIDATEN, X.KOMI, K.BESUCHE, K.BESUCHE_KONTROLLE].join(), '120,64,8,8,7.5,64,512', 'Umfang aus §5');
  if (!engineDa()) return OHNE;
  const E = X.ladeEngine(path.join(alt, 'index-werkzeug.html')), {m} = klein();
  for (const amZug of [1, 2]) {
    const s = m.stellungen.auswahl.find(x => x.quelle === 's' && x.zeit === 2 && x.amZug === amZug), st = M.hole(m, s), feld = [...st.brett.keys()].find(i => !st.brett[i] && new M.Spiel(st.brett, st.gefangen).setze(i, amZug) === null), nach = X.nachKandidat(st, feld), l = X.rollouts(E, s.id, feld, nach, amZug);
    pruefeGleich(l.length, 64, '64 Rollouts'); pruefe(l.every(x => !x.roll.length || x.roll[0][1] === 3 - amZug || x.roll.length < 24), 'die Gegenseite beginnt'); pruefe(new Set(l.map(x => M.brettText(x.ende))).size > 32, 'verschiedene Endstellungen');
    for (const x of l) { const sp = new M.Spiel(nach.brett, nach.gefangen, {geschichte: false}); pruefe(x.roll.length <= 24 && x.roll.every(([i, f]) => sp.setze(i, f) === null) && M.brettText(sp.brett) === M.brettText(x.ende) && sp.gefangen[1] === x.endeCap[1] && sp.gefangen[2] === x.endeCap[2], 'Rollout nachspielbar, Gefangene von der Endstellung'); }
    pruefeGleich(X.rollouts(E, s.id, feld, nach, amZug).map(x => M.brettText(x.ende)).join(), l.map(x => M.brettText(x.ende)).join(), 'wiederholbar'); pruefe(X.rollouts(E, s.id + 'x', feld, nach, amZug).some((x, i) => M.brettText(x.ende) !== M.brettText(l[i].ende)), 'anderer Zufall je Stellung');
  }
});

test('Ganzer Weg im Kleinen: echte Suche und Rollouts, Gegenprobe in eigenem Prozess, Bericht, Konsole ohne Ergebnis', async () => {
  if (!engineDa()) return OHNE;
  const q = A.quellenKlein(10, 2), quellen = path.join(ordner, 'quellen.json'), festlegung = klein().festlegung, roh = s => path.join(ordner, 'roh', s), programm = path.join(ordner, 'katago'), modell = path.join(ordner, 'netz');
  fs.writeFileSync(quellen, JSON.stringify({...q, katago: [...q.katago], festlegung}));
  const kind = (befehl, stufe) => new Promise(ok => {
    const k = require('child_process').spawn(process.execPath, [path.join(__dirname, 'bewertung-messlatte-attrappe.js'), befehl, stufe, quellen, alt, roh(stufe), programm, modell], {stdio: ['ignore', 'pipe', 'pipe']}); let aus = '', err = '';
    k.stdout.on('data', d => { aus += d; }); k.stderr.on('data', d => { err += d; }); k.on('close', c => ok({c, aus, err}));
  });
  const laeufe = await Promise.all(['pruefung1', 'pruefung2'].flatMap(s => ['teil', 'gegenprobe'].map(b => kind(b, s))));
  laeufe.forEach(l => pruefeGleich(`${l.c} ${l.err}`, '0 ', 'Kindprozess'));
  for (const l of laeufe) pruefe(/^(Teil 0 \(pruefung[12]\): \d+ s, davon Engine \d+ s, GNU Go \d+ s, KataGo \d+ s; \d+ Datensätze, \d+ Anfragen an KataGo|Gegenprobe Teil 0: 3 Stellungen mit der unveränderten Engine)\n$/.test(l.aus), `Konsole: ${l.aus}`);
  const material = A.winzig(q), a = {};
  for (const stufe of ['pruefung1', 'pruefung2']) {
    const aus = path.join(ordner, 'bericht', stufe), log = console.log, zeilen = []; console.log = x => zeilen.push(x);
    const pruefsummen = f => fs.writeFileSync(path.join(roh(stufe), 'meta-0.json'), JSON.stringify(f(JSON.parse(fs.readFileSync(path.join(roh(stufe), 'meta-0.json'), 'utf8')))));
    if (stufe === 'pruefung2') pruefsummen(x => { pruefe(x.katago === M.sha256(fs.readFileSync(programm)) && x.netz === M.sha256('x'), 'Prüfsummen von Programm und Netz im Kopf'); return {...x, katago: M.KATAGO_SHA, netz: M.NETZ_SHA}; });
    let status; try { status = B.schreibe({stufe, alt, roh: roh(stufe), commit: A.COMMIT, aus, material, festlegung}); } finally { console.log = log; }
    const e = a[stufe] = JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8'));
    /* So wenige Stellungen geben für A, C1 und C2 nicht in jeder Ziehung ein Paar her. Das ist der einzige Grund, alle Prüfungen aus §7 bestehen. */
    const ohnePaar = ['Hauptmaß nicht bestimmbar: eine Ziehung hat kein Paar'];
    pruefeGleich(`${status} ${JSON.stringify(Object.values(e.teile).map(t => t.gruende || 'gültig'))}`, `1 ${JSON.stringify(stufe === 'pruefung1' ? [ohnePaar, ohnePaar] : ['gültig', ohnePaar, 'gültig'])}`, stufe);
    pruefeGleich(zeilen.join(), 'KEIN URTEIL, Gründe in bericht.md', 'Konsole'); pruefeGleich(fs.readdirSync(aus).sort().join(), `bericht.md,ergebnis.json${stufe === 'pruefung2' ? ',rohdaten.jsonl.gz' : ''}`, 'Daten nur für gültige Teile');
    if (stufe === 'pruefung2') pruefeGleich([...new Set(zlib.gunzipSync(fs.readFileSync(path.join(aus, 'rohdaten.jsonl.gz'))).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z).art))].join(), 'B', 'ohne C1');
  }
  const l = B.ladeLauf(roh('pruefung2')), c1 = l.zeilen.filter(z => z.art === 'C1'); pruefe(c1.some(z => z.sim.baum.length > 1) && c1.every(z => z.sim.roll.length <= 24) && c1.some(z => z.sim.blattGefangen[1] + z.sim.blattGefangen[2] < z.sim.endeGefangen[1] + z.sim.endeGefangen[2]), 'Vorbedingung: Baumzüge und Schläge im Rollout kommen vor');
  /* Künstliche Bewerter und künstliche Werte: gültige Berichte mit allen Dateien */
  for (const [stufe, dateien] of [['auswahl', 'bericht.md,ergebnis.json,festlegung.json'], ['pruefung1', 'bericht.md,ergebnis.json,stellungen.jsonl.gz'], ['pruefung2', 'bericht.md,ergebnis.json,rohdaten.jsonl.gz']]) {
    const k = klein(), r = k.roh[stufe], ein = path.join(ordner, 'roh', `k-${stufe}`), aus = path.join(ordner, 'bericht', `k-${stufe}`), log = console.log, werkzeug = meta.werkzeug; fs.mkdirSync(ein, {recursive: true});
    for (const t of [0, 1]) { L.schreibeZeilen(path.join(ein, `roh-${t}.jsonl.gz`), r.zeilen.filter((_, i) => i % 2 === t)); L.schreibeZeilen(path.join(ein, `original-${t}.jsonl.gz`), r.original.filter((_, i) => i % 2 === t)); fs.writeFileSync(path.join(ein, `meta-${t}.json`), JSON.stringify({...r.metas[t], werkzeug})); }
    const aussage = [], nummer = process.env.GITHUB_RUN_ID; console.log = x => aussage.push(x); process.env.GITHUB_RUN_ID = '4711';
    let status; try { status = B.schreibe({stufe, alt, roh: ein, commit: A.COMMIT, aus, material: k.m, festlegung: k.festlegung, rechner: A.RECHNER}); } finally { console.log = log; if (nummer === undefined) delete process.env.GITHUB_RUN_ID; else process.env.GITHUB_RUN_ID = nummer; }
    pruefeGleich(`${status} ${fs.readdirSync(aus).sort().join()} ${aussage.join()}`, `0 ${dateien} Bericht gültig`, stufe);
    if (stufe === 'auswahl') { const {sha, ...f} = k.festlegung; pruefeGleich(fs.readFileSync(path.join(aus, 'festlegung.json'), 'utf8'), JSON.stringify({...f, lauf: '4711'}, null, 1) + '\n', 'Festlegung als Datei, mit der Nummer des Laufs'); }
  }
  /* Fehlt eine Datei, gibt es kein Urteil und keine Daten */
  const aus = path.join(ordner, 'bericht', 'leer'), log = console.log, err = console.error; console.log = console.error = () => {}; let status; try { status = B.schreibe({stufe: 'pruefung1', alt, roh: path.join(ordner, 'nichts'), commit: A.COMMIT, aus, material, festlegung}); } finally { console.log = log; console.error = err; }
  pruefeGleich(`${status} ${fs.readdirSync(aus).sort().join()}`, '1 bericht.md,ergebnis.json', 'leerer Lauf');
});

test('Werkzeug-Kopie: fünf Haken, sonst unverändert; je Prozess ein Stand', () => {
  if (!engineDa()) return OHNE;
  const vorher = fs.readFileSync(path.join(alt, 'index-original.html'), 'utf8'), nachher = fs.readFileSync(path.join(alt, 'index-werkzeug.html'), 'utf8');
  pruefeGleich(M.sha256(vorher), M.SHA_INDEX, 'Messstand'); pruefeGleich(nachher.split('\n').filter(z => !/^\s*if \((v === null && )?globalThis\.__BM( && __BM\.akt)?\) /.test(z)).join('\n'), vorher, 'ohne die Haken wieder das Original');
  wirft(() => X.werkzeugKopie(vorher.replace('return evaluateBoard(_rolloutScratch, rootColor, simCap);', '')), /Anker 0-mal/, 'fehlender Anker'); X.ladeEngine(path.join(alt, 'index-werkzeug.html')); wirft(() => X.ladeEngine(path.join(alt, 'index-original.html')), /schon ein anderer Stand/, 'zweiter Stand');
});

/* ── 5. Aufruf, Workflow, Doc ───────────────────────────────────────────── */
test('Aufruffehler enden mit Exit 2', () => {
  const ruf = (...a) => spawnSync(process.execPath, [path.join(A.ORDNER, 'lauf.js'), ...a], {encoding: 'utf8'});
  for (const [a, muster] of [[[], /Befehl:/], [['teil', '--stufe', 'haupt'], /--stufe auswahl/], [['bericht', '--stufe', 'auswahl', '--alt', 'x', '--roh', 'x', '--aus', 'x'], /--commit fehlt/], [['vorbereiten', '--aus', 'x', '--commit', 'abc'], /40 Hex/], [['teil', '--stufe', 'pruefung2', '--teil', '0', '--alt', 'x', '--aus', 'x'], /--katago fehlt/], [['teil', 'x'], /unbekannt/]]) {
    const r = ruf(...a); pruefe(r.status === 2 && muster.test(r.stderr) && r.stdout === '', `${a.join(' ')}: ${r.status} ${r.stderr}`);
  }
});

test('Workflow: nur von Hand, nur main, Teile und Prüfsummen wie im Werkzeug; das Doc nennt dieselben Prüfsummen', () => {
  const w = fs.readFileSync(path.join(WURZEL, '.github', 'workflows', 'bewertung-messlatte.yml'), 'utf8'), doc = fs.readFileSync(path.join(WURZEL, L.DOC), 'utf8'), ohne = w.replace(/^\s*#.*$/gm, '');
  pruefeGleich(/\non:\n([\s\S]*?)\n\S/.exec(ohne)[1].match(/^ {2}\w+/gm).join(), '  workflow_dispatch', 'einziger Auslöser'); pruefeGleich(/options:\n((?: {10}- \w+\n)+)/.exec(ohne)[1].match(/\w+/g).join(), L.STUFEN.join(), 'Stufen');
  pruefeGleich((ohne.match(/github\.ref == 'refs\/heads\/main'/g) || []).length, (ohne.match(/runs-on:/g) || []).length, 'jeder Job nur auf main');
  const listen = ohne.match(/\[0(,\d+)*\]/g).map(x => JSON.parse(x)); pruefeGleich(listen.map(l => l.length).join(), [4, 8, 20].join(), 'Teile'); pruefeGleich(Object.values(M.KONFIG.teile).join(), '4,8,20', 'Teile im Werkzeug'); for (const l of listen) pruefe(l.every((x, i) => x === i), 'lückenlos');
  pruefe(ohne.includes(`KATAGO_SHA: ${M.KATAGO_SHA}`) && ohne.includes(M.NETZ_SHA), 'KataGo und Netz');
  for (const x of [M.SHA_INDEX, M.KATAGO_SHA, M.NETZ_SHA, M.STAND, ...Object.values(M.DATEIEN).flat()]) pruefe(doc.includes(x), `${x} fehlt im Doc`);
  pruefeGleich((ohne.match(/contents: write/g) || []).length, 1, 'nur der Berichtsjob schreibt');
});

laufeTests('Messlatte für die Stellungsbewertung').then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
