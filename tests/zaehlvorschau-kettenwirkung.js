// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Kettenwirkung (docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md), nur an künstlichen Stellungen, gegen eine GTP-Attrappe für GNU Go
   (tests/zaehlvorschau-kettenwirkung-attrappe.js), ohne GNU Go, ohne Rechenlauf auf den Archivdaten:
     1. Zweitrechnung (§5 P2): eigener Zähler, Besitzkarte, Kettenwirkung mit Zerlegung und Lokalität.
     2. Maß (§4): U_K = −Δ_Kette, Zerlegung in Steine und Gebiet, Anzeige „Mit Annahmen“ und „Nur Bewiesenes“, Spanne null ohne Verhältnis.
     3. Beweiswiderspruch (§4) und Teilmengen a bis f (§6) mit eindeutigen Nennern.
     4. Gültigkeit je Teil (§7): Eingaben, Kettenreproduktion, Anzeigebindung, Zweitrechnung, Reproduktion Lauf 1, Schiedsrichter; Reichweite der Ungültigkeit.
     5. Referenzabweichung (§6): kein Ausschluss, nur Befund.
     6. GNU Go als Schiedsrichter (§5 P3): bestätigt, abweichend, nicht prüfbar, Ausfall.
     7. Bericht, Aufruf, Workflow, Prüfsummen der Eingaben im Repository.

   Aufruf:  node tests/zaehlvorschau-kettenwirkung.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI} = require('./rahmen');
const K = require('../auswertung/zaehlvorschau-kettenwirkung/lauf.js');
const W = require('../auswertung/zaehlvorschau-kettenwirkung/zaehler.js');
const T = require('../auswertung/zaehlvorschau-todeserkennung/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const E = ladeKI({mitNetz: false});
const N = 361, COMMIT = 'e'.repeat(40);
const ATTRAPPE = path.join(__dirname, 'zaehlvorschau-kettenwirkung-attrappe.js');
const LAUF = path.join(__dirname, '..', 'auswertung', 'zaehlvorschau-kettenwirkung', 'lauf.js');
const KETTE = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
const gtp = (x, y) => L.zuGtp(y * 19 + x);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kettenwirkung-'));

function sgf(datei) {
  const txt = fs.readFileSync(path.join(__dirname, 'stellungen', datei), 'utf8');
  const re = /;([BW])\[([a-s]{0,2})\]/g, b = new Uint8Array(N); let m;
  while ((m = re.exec(txt))) {
    if (!m[2]) continue;
    const f = m[1] === 'B' ? 1 : 2, i = (m[2].charCodeAt(1) - 97) * 19 + (m[2].charCodeAt(0) - 97);
    b[i] = f; E.removeDeadGroups(b, 3 - f, i);
  }
  return b;
}
const text = b => Array.from(b, c => '.XO'[c]).join('');
const brettKette = () => { const b = new Uint8Array(N); for (const [x, y] of KETTE) b[y * 19 + x] = 1; return b; };

/* Stufe-C-Zeile; die Referenz ist der Stand mit der Tot-Liste von GNU Go (nach der Zählregel der App), plus ein Versatz */
function zeile(schluessel, b, gnuTote, versatz = 0) {
  const stand = L.zaehlbestandteile(b, {1: 0, 2: 0}, new Set(gnuTote.map(L.vonGtp)), 7.5, E.NEIGHBORS).flaeche.stand;
  return {schluessel, gruppe: 'Test', datei: 't.jsonl.gz', nr: 1, index: 2, kiFarbe: 1,
          diagnose: {anfang: {brett: text(b), gefangen: {1: 0, 2: 0}, tote: gnuTote, flaecheFinalScore: stand + versatz}}};
}
const S1 = 'alte PWA|m1.jsonl.gz|41|312', S2 = 'alte PWA|t.jsonl.gz|2|2';
const KETTE_GTP = KETTE.map(([x, y]) => gtp(x, y));
const ZEILEN = (opt = {}) => [zeile(S1, brettKette(), KETTE_GTP, opt.versatz1 || 0), zeile(S2, sgf('zaehlung-358.sgf'), [], opt.versatz2 || 0)];
const appListe = b => { const t = E.toteSteineAmEnde(b), s = new Set(); for (let i = 0; i < N; i++) if (t[i]) s.add(i); return s; };
function archivAus(z) {
  const b = Uint8Array.from(z.diagnose.anfang.brett, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));
  const r = T.typen(b, E.NEIGHBORS, appListe(b), new Set(z.diagnose.anfang.tote.map(L.vonGtp)));
  const ks = [...r.A.map(e => ({...e, typ: 'A'})), ...r.B.map(e => ({...e, typ: 'B'}))];
  return ks.map(e => ({einheit: z.schluessel, typ: e.typ, farbe: e.farbe === 1 ? 'S' : 'W', steine: e.steine, ecke: L.zuGtp(e.ecke)}));
}
/* Δ_Kette je Kette (Vorzeichen wie Lauf 1), aus dem Kern berechnet */
function deltaVon(z, k) {
  const b = Uint8Array.from(z.diagnose.anfang.brett, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0)), tot = appListe(b), nach = new Set(tot);
  const {von, liste} = T.ketten(b, E.NEIGHBORS), kette = liste[von[L.vonGtp(k.ecke)]];
  for (const p of kette) { if (k.typ === 'A') nach.add(p); else nach.delete(p); }
  const st = t => L.zaehlbestandteile(b, {1: 0, 2: 0}, t, 7.5, E.NEIGHBORS).flaeche.stand;
  return st(tot) - st(nach);
}
function daten(zeilen = ZEILEN(), abw = {}) {
  const k1 = archivAus(zeilen[0]).map(k => ({...k, deltaKette: deltaVon(zeilen[0], k)})), k2 = archivAus(zeilen[1]).map(k => ({...k, deltaKette: deltaVon(zeilen[1], k)}));
  const lauf1 = {ketten: k1.map(k => ({einheit: k.einheit, ecke: k.ecke, deltaKette: k.deltaKette})), auswirkung: {abweichungD: []}};
  const d = {untersuchung: {ketten: k1}, ausweitung: {ketten: k2}, lauf1, punkte: {stellungen: []}};
  return Object.assign(d, abw);
}
const EIN_OK = [{name: 'x', soll: 'a', ist: 'a', ok: true}];
const ERW = (d) => ({untersuchung: d.untersuchung.ketten.length, ausweitung: d.ausweitung.ketten.length, ketten: d.untersuchung.ketten.length + d.ausweitung.ketten.length, stellungen: 2});
const gnuOk = o => ({jeKette: Object.fromEntries(o.ketten.map(k => [k.einheit + '#' + k.ecke, {zustand: 'bestätigt', uGnu: k.u}])), fehler: []});
function lauf(zeilen = ZEILEN(), d = daten(zeilen), extra = {}, EE = E) {
  const basis = {commit: COMMIT, htmlSha256: 'h'.repeat(64), eingaben: EIN_OK, erwartet: ERW(d), ...extra};
  const vorab = K.auswerten(EE, zeilen, d, basis);
  return K.auswerten(EE, zeilen, d, {...basis, gnu: extra.gnu === undefined ? gnuOk(vorab) : extra.gnu});
}
const teil = (o, n) => o.teile[n];

/* ── 1. Zweitrechnung ───────────────────────────────────────────── */
test('Zweitrechnung: Besitzkarte, Regionen mit zwei Randfarben sind neutral, tote Steine zählen als leer', () => {
  const leer = new Uint8Array(N);
  pruefeGleich(W.besitz(leer, new Set(), 7.5).stand, -7.5, 'leeres Brett: alles neutral, Stand −Komi');
  const eins = new Uint8Array(N); eins[180] = 1;
  const b1 = W.besitz(eins, new Set(), 7.5);
  pruefe(b1.stand === 361 - 7.5 && b1.schwarz === 361 && b1.erhalten, 'ein schwarzer Stein: das ganze Brett gehört Schwarz');
  const zwei = new Uint8Array(N); zwei[180] = 1; zwei[0] = 2;
  const b2 = W.besitz(zwei, new Set(), 7.5);
  pruefe(b2.stand === 1 - 1 - 7.5 && b2.neutral === 359, 'ein Stein je Farbe: der Rest grenzt an beide Farben, neutral');
  const b3 = W.besitz(zwei, new Set([0]), 7.5);
  pruefe(b3.schwarz === 361, 'der weiße Stein ist tot: er zählt als leer, Schwarz besitzt alles');
  const wk = W.kettenwirkung(brettKette(), new Set(), KETTE.map(([x, y]) => y * 19 + x), 'A', 7.5);
  pruefeGleich(wk.u, -361, 'Kette zusätzlich tot: alles neutral, U_K = −361');
  pruefe(wk.steine === -6 && wk.gebiet === -355 && wk.zerlegungGleichU && wk.lokal && wk.erhalten, 'Zerlegung −6 Steine, −355 Gebiet; lokal; Punkte gehen auf');
});

test('Zerlegung nach §4: Steinbeitrag aus den Steinen, Gebietsbeitrag aus den Gebietspunkten (Ein-Stein-Beispiel: −1 und −1, nicht −2 und 0)', () => {
  /* Ein schwarzer Stein auf (5,5), vier weiße Steine um ihn; der Rest des Bretts gehört Weiß. Wird der Stein als tot gezählt, entfällt sein Punkt für Schwarz (−1),
     und der freie Punkt zählt als weißes Gebiet (−1): U_K = −2. Eine Buchung nach Koordinate (Besitzwechsel auf dem Punkt des Steins) ergäbe −2 / 0. */
  const b = new Uint8Array(N); b[5 * 19 + 5] = 1;
  for (const [x, y] of [[4, 5], [6, 5], [5, 4], [5, 6]]) b[y * 19 + x] = 2;
  const stein = [5 * 19 + 5];
  const a = W.kettenwirkung(b, new Set(), stein, 'A', 7.5);
  pruefe(a.u === -2 && a.steine === -1 && a.gebiet === -1, `Typ A: U_K ${a.u}, Steine ${a.steine}, Gebiet ${a.gebiet} (erwartet −2, −1, −1)`);
  pruefe(a.steineAusKette === -1 && a.steineGleichKette && a.zerlegungGleichU, 'Gegenprobe aus Farbe, Größe und Richtung: −1; Steine + Gebiet = U_K');
  const r = W.kettenwirkung(b, new Set(stein), stein, 'B', 7.5);
  pruefe(r.u === 2 && r.steine === 1 && r.gebiet === 1 && r.steineAusKette === 1, `Typ B (Kette wieder lebend): U_K ${r.u}, Steine ${r.steine}, Gebiet ${r.gebiet} (erwartet +2, +1, +1)`);
  /* weiße Kette: das Vorzeichen folgt der Farbe */
  const w = new Uint8Array(N); w[5 * 19 + 5] = 2;
  for (const [x, y] of [[4, 5], [6, 5], [5, 4], [5, 6]]) w[y * 19 + x] = 1;
  const c = W.kettenwirkung(w, new Set(), stein, 'A', 7.5);
  pruefe(c.u === 2 && c.steine === 1 && c.gebiet === 1 && c.steineAusKette === 1, `weißer Stein tot: U_K ${c.u}, Steine ${c.steine}, Gebiet ${c.gebiet} (erwartet +2, +1, +1)`);
});
test('Zerlegung im Messkern: weicht sie von der Zweitrechnung ab, ist der Teil „Zweitrechnung“ ungültig', () => {
  const orig = L.zaehlbestandteile;
  L.zaehlbestandteile = (b, c, t, k, n) => { const r = orig(b, c, t, k, n); return t.size ? {...r, steine: {1: r.steine[1] + 1, 2: r.steine[2]}} : r; };
  let o;
  try { o = lauf(); } finally { L.zaehlbestandteile = orig; }
  pruefe(!teil(o, 'Zweitrechnung').gueltig && teil(o, 'Zweitrechnung').gruende.some(g => /Zerlegung verschieden/.test(g)), 'verschobene Steinzahl im Messkern wird erkannt');
});

/* ── 2. Maß und Anzeige ─────────────────────────────────────────── */
test('U_K = −Δ_Kette, Zerlegung, Stände vorher und nachher, „Nur Bewiesenes“ unverändert', () => {
  const o = lauf();
  pruefe(o.gueltig && o.wirkungErlaubt && o.gnuErlaubt, 'alle Teile gültig');
  const z = ZEILEN();
  pruefe(o.ketten.length >= 2 && o.ketten.every(k => k.u === -deltaVon(z[k.einheit === S1 ? 0 : 1], k)), 'U_K gleich −Δ_Kette für jede Kette');
  const k1 = o.ketten.find(k => k.einheit === S1);
  pruefeGleich(k1.u, -361, 'Stellung 1: U_K −361');
  pruefe(k1.steinbeitrag === -6 && k1.gebietsbeitrag === -355, 'Zerlegung −6 / −355');
  pruefe(k1.standMit === 353.5 && k1.standMitNach === -7.5 && k1.vorzeichenwechsel, 'Stand Schwarz 353,5 → −7,5, das Vorzeichen der Anzeige wechselt');
  pruefe(o.ketten.every(k => k.standNur === E.zaehlVorschau(Uint8Array.from(z[k.einheit === S1 ? 0 : 1].diagnose.anfang.brett, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0)), 7.5, {modus: 'flaeche'}).nurBewiesen.stand),
    '„Nur Bewiesenes“ bleibt der angezeigte Stand (unverändert in jeder Rechnung)');
});
test('Spanne null: Verhältnis nicht definiert; Spanne ungleich null: Verhältnis |U_K| / Spanne', () => {
  const o = lauf(), k1 = o.ketten.find(k => k.einheit === S1), k2 = o.ketten.find(k => k.einheit === S2);
  pruefe(k1.spanne === 0 && k1.verhaeltnis === null, 'Stellung 1: beide Zeilen zeigen denselben Stand, Verhältnis null (nicht definiert)');
  pruefe(k2.spanne === 20 && Math.abs(k2.verhaeltnis - Math.abs(k2.u) / 20) < 1e-12, 'Stellung 2 (zaehlung-358): Spanne 20, Verhältnis |U_K| / 20');
  const b = K.bericht(o);
  pruefe(/Verhältnis nicht definiert/.test(b), 'der Bericht schreibt „Verhältnis nicht definiert“');
  const nullFall = lauf(ZEILEN(), daten(ZEILEN()), {});
  pruefe(nullFall.ketten.every(k => (k.spanne === 0) === (k.verhaeltnis === null)), 'Verhältnis nur null, wenn die Spanne null ist');
});

/* ── 3. Beweiswiderspruch und Teilmengen ────────────────────────── */
test('Beweiswiderspruch wird gekennzeichnet und getrennt ausgewiesen; die Nenner der Teilmengen sind eindeutig', () => {
  const o = lauf(), k1 = o.ketten.find(k => k.einheit === S1);
  pruefe(k1.typ === 'A' && k1.benson === 'bewiesen lebend' && k1.beweiswiderspruch, 'Typ A mit Benson-lebend: Beweiswiderspruch');
  pruefe(o.ketten.filter(k => k.einheit === S2).every(k => !k.beweiswiderspruch), 'die geschätzt toten Steine der Partie widersprechen keinem Beweis');
  pruefeGleich(o.ketten.filter(k => k.einheit === S2 && k.typ === 'B').every(k => k.benson === 'geschätzt tot'), true, 'Typ B in Stellung 2: geschätzt tot');
  const m = o.teilmengen;
  pruefe(m.a.n === o.ketten.length && m.e.n === 1 && m.f.n === m.a.n - 1, 'a = alle, e = 1, f = a − e');
  pruefe(m.b.n === o.ketten.filter(k => k.einheit === S1).length && m.c.n === m.a.n - m.b.n, 'b (41|312) und c (ohne): Summe ist a');
  pruefeGleich(m.e.alle.n, 1, 'die Verteilung der Widerspruchs-Ketten steht getrennt');
  pruefe(m.a.alle.n === m.a.n && m.a.typA.n + m.a.typB.n === m.a.n, 'Typ A und Typ B zusammen = alle');
});

/* ── 4. Gültigkeit je Teil ──────────────────────────────────────── */
test('Eingaben ungültig: alle Teile ohne Urteil, kein U_K', () => {
  const o = lauf(ZEILEN(), daten(), {eingaben: [{name: 'x', soll: 'a', ist: 'b', ok: false}]});
  pruefe(!o.gueltig && TEILE_ALLE(o).every(t => !teil(o, t).gueltig), 'alle sechs Teile ungültig');
  pruefe(!o.wirkungErlaubt && o.teilmengen.a.kein === 'KEIN URTEIL', 'die Verteilungen tragen KEIN URTEIL');
});
const TEILE_ALLE = o => Object.keys(o.teile);
test('Kettenreproduktion: andere Ecke, doppelte Kette und falsche Zahlen machen den Teil ungültig; ohne ihn kein U_K', () => {
  const d = daten(); d.untersuchung.ketten[0].ecke = 'T19';
  const o = lauf(ZEILEN(), d);
  pruefe(!teil(o, 'Kettenreproduktion').gueltig && !o.wirkungErlaubt && teil(o, 'Eingaben und Bretter').gueltig, 'Kettenreproduktion ungültig, Eingaben gültig, kein U_K');
  const d2 = daten(); d2.ausweitung.ketten.push({...d2.untersuchung.ketten[0]});
  const o2 = lauf(ZEILEN(), d2, {erwartet: ERW(d2)});
  pruefe(teil(o2, 'Kettenreproduktion').gruende.some(g => /doppelt/.test(g)), 'doppelte Kette wird gemeldet');
  const o3 = lauf(ZEILEN(), daten(), {erwartet: {untersuchung: 81, ausweitung: 38, ketten: 119, stellungen: 35}});
  pruefe(!teil(o3, 'Kettenreproduktion').gueltig && teil(o3, 'Kettenreproduktion').gruende.length >= 3, 'falsche Gesamtzahlen (nicht 81 + 38 in 35 Stellungen)');
});
test('Anzeigebindung: weicht die Anzeige vom Messkern ab, ist der Teil ungültig und es gibt kein U_K', () => {
  const E2 = {...E, zaehlVorschau: (b, k, o) => { const v = E.zaehlVorschau(b, k, o); return {...v, mitSchaetzung: {...v.mitSchaetzung, stand: v.mitSchaetzung.stand + 1}}; }};
  const o = lauf(ZEILEN(), daten(), {}, E2);
  pruefe(!teil(o, 'Anzeigebindung').gueltig && teil(o, 'Zweitrechnung').gueltig && !o.wirkungErlaubt, 'Anzeigebindung ungültig, Zweitrechnung gültig, kein U_K');
  pruefe(teil(o, 'Anzeigebindung').gruende.some(g => /Mit Annahmen/.test(g)), 'Grund nennt die Zeile');
  const E3 = {...E, zaehlVorschau: (b, k, o) => { const v = E.zaehlVorschau(b, k, o); return {...v, nurBewiesen: {...v.nurBewiesen, stand: v.nurBewiesen.stand - 1}}; }};
  pruefe(lauf(ZEILEN(), daten(), {}, E3).teile['Anzeigebindung'].gruende.some(g => /Nur Bewiesenes/.test(g)), 'auch die zweite Zeile wird geprüft');
});
test('Zweitrechnung: weicht der Messkern von ihr ab, ist der Teil ungültig; Ketten mit Beweiswiderspruch gehören dazu', () => {
  const orig = L.zaehlbestandteile;
  L.zaehlbestandteile = (b, c, t, k, n) => { const r = orig(b, c, t, k, n); return t.size ? {...r, flaeche: {...r.flaeche, stand: r.flaeche.stand + 1}} : r; };
  let o;
  try { o = lauf(); } finally { L.zaehlbestandteile = orig; }
  pruefe(!teil(o, 'Zweitrechnung').gueltig && !o.wirkungErlaubt, 'Zweitrechnung ungültig, kein U_K');
  pruefe(teil(o, 'Zweitrechnung').gruende.some(g => g.includes(S1) && /U_K/.test(g)), 'die Kette mit Beweiswiderspruch (Stellung 1) wird ebenfalls geprüft und genannt');
});
test('Reproduktion Lauf 1: Abweichung macht nur diesen Teil ungültig; die Ausweitung ist nur Befund', () => {
  const d = daten(); d.lauf1.ketten[0].deltaKette += 1;
  const o = lauf(ZEILEN(), d);
  pruefe(!teil(o, 'Reproduktion Lauf 1').gueltig && o.wirkungErlaubt && !o.gueltig, 'Teil ungültig, U_K bleibt erlaubt, Lauf nicht gültig');
  const d2 = daten(); d2.ausweitung.ketten[0].deltaKette += 7;
  const o2 = lauf(ZEILEN(), d2);
  pruefe(o2.gueltig && o2.reproduktionLauf1.ausweitungAbweichend.length === 1, 'Abweichung zur Ausweitung (Lauf 2) steht nur im Befund');
});

/* ── 5. Referenzabweichung ──────────────────────────────────────── */
test('Referenzabweichung ist ein Befund, kein Ausschluss: U_K wird gerechnet und gekennzeichnet', () => {
  const o = lauf(ZEILEN({versatz1: -29}));
  pruefe(o.gueltig && o.wirkungErlaubt, 'Lauf gültig trotz Abweichung vom Referenzstand');
  const s1 = o.stellungen.find(s => s.schluessel === S1);
  pruefe(s1.differenz === 29 && s1.bekannt && o.p4.abweichend.length === 1 && o.p4.abweichend[0].schluessel === S1, 'P4: Differenz 29 in der bekannten Stellung, die andere stimmt');
  pruefe(o.teilmengen.b.n === 1 && o.ketten.find(k => k.einheit === S1).u === -361, 'U_K der Kette dieser Stellung wird gerechnet; Teilmenge b enthält sie');
  const b = K.bericht(o);
  pruefe(/bekannte Abweichung/.test(b) && /unberührt/.test(b), 'der Bericht weist die bekannte Abweichung aus und nennt Lauf 2 unberührt');
});

/* ── 6. GNU Go als Schiedsrichter ───────────────────────────────── */
const starter = path.join(tmp, 'gnugo-attrappe.sh');
fs.writeFileSync(starter, '#!/bin/sh\nexec ' + JSON.stringify(process.execPath) + ' ' + JSON.stringify(ATTRAPPE) + ' "$@"\n');
fs.chmodSync(starter, 0o755);
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};
const gnuErgebnis = async env => { const z = ZEILEN(), vorab = lauf(z, daten(z), {gnu: null}); return {vorab, g: await mitEnv(env, () => K.gnuLauf(starter, E, z, vorab))}; };
test('GNU Go (Attrappe): gleicher Stand → bestätigt; abweichende Zählweise → abweichend mit Differenz; keine Steine tot und gleicher Weg vorausgesetzt', async () => {
  const {g, vorab} = await gnuErgebnis({});
  pruefe(g.fehler.length === 0 && vorab.ketten.every(k => g.jeKette[k.einheit + '#' + k.ecke].zustand === 'bestätigt'), 'alle Ketten bestätigt (U_GNU = U_K)');
  const a = await gnuErgebnis({ATTRAPPE_ABW: '3'});
  const k1 = a.g.jeKette[S1 + '#' + a.vorab.ketten.find(k => k.einheit === S1).ecke];
  pruefe(k1.zustand === 'abweichend' && k1.differenz === -3, 'GNU Go zählt das Brett mit Steinen um 3 anders: abweichend, Differenz −3');
  const z = ZEILEN(), o = lauf(z, daten(z), {gnu: a.g});
  pruefe(o.gueltig && o.gnuZahlen.abweichend >= 1, 'abweichend lässt den Lauf gültig (Befund, kein Fehler von U_K)');
});
test('GNU Go (Attrappe): tote Steine und Wegabhängigkeit machen eine Kette nur „nicht prüfbar“, Ausfälle den Teil ungültig', async () => {
  const t = await gnuErgebnis({ATTRAPPE_TOT: '1'});
  pruefe(Object.values(t.g.jeKette).some(x => x.zustand === 'nicht prüfbar' && /tot/.test(x.grund)), 'GNU Go erklärt Steine für tot: nicht prüfbar');
  const weg = await mitEnv({ATTRAPPE_WEG: '1'}, () => K.gnuBeide(starter, '.'.repeat(N).replace(/^\./, 'O').replace(/\.$/, 'X')));
  pruefe(weg.nichtPruefbar && /Aufbaureihenfolgen/.test(weg.nichtPruefbar), 'zwei Reihenfolgen, zwei Punktzahlen: nicht prüfbar');
  const bad = await gnuErgebnis({ATTRAPPE_BRETT: '1'});
  const z = ZEILEN(), o = lauf(z, daten(z), {gnu: bad.g});
  pruefe(!teil(o, 'Schiedsrichter').gueltig && o.wirkungErlaubt && !o.gnuErlaubt && !o.gueltig, 'falsches Brett in GNU Go: nur der Teil „Schiedsrichter“ ungültig, U_K bleibt');
  const f = await gnuErgebnis({ATTRAPPE_FEHLER: '1'});
  pruefe(f.g.fehler.some(x => /final_score/.test(x)), 'eine Fehlerantwort wird gemeldet');
  pruefe(/keine Aussage/.test(K.bericht(o)), 'der Bericht macht dann keine P3-Aussage');
  const ohne = lauf(z, daten(z), {gnu: null});
  pruefe(!teil(ohne, 'Schiedsrichter').gueltig && /nicht ausgeführt/.test(teil(ohne, 'Schiedsrichter').gruende[0]), 'ohne GNU-Go-Lauf ist der Teil ungültig');
});

/* ── 7. Bericht, Aufruf, Workflow, Eingaben ─────────────────────── */
test('Bericht: Gültigkeit je Teil, Teilmengen a bis f, keine Hauptzahl, Lesart', () => {
  const b = K.bericht(lauf());
  pruefe(/## Gültigkeit je Teil/.test(b) && K.TEILE.every(t => b.includes(t)), 'Gültigkeit je Teil mit allen sechs Teilen');
  pruefe(/\(a\) alle Ketten/.test(b) && /\(e\) Beweiswiderspruch/.test(b) && /\(f\) ohne Beweiswiderspruch/.test(b), 'Teilmengen a bis f');
  pruefe(/Keine Hauptzahl/.test(b) && /Zeile „Nur Bewiesenes“ bleibt/.test(b), 'Lesart: keine Hauptzahl, Zeile „Nur Bewiesenes“ bleibt gleich');
  pruefe(/Lauf 2\) bleibt unberührt/.test(b) || /Ausweitung \(Lauf 2\) bleibt unberührt/.test(b), 'Hinweis, dass Lauf 2 unberührt bleibt');
});
test('Aufruf: falsche Eingaben → Exit 1 und der Bericht entsteht trotzdem; fehlende Option → Exit 2', () => {
  const z = ZEILEN(), d = daten(z), verz = path.join(tmp, 'aufruf');
  fs.mkdirSync(path.join(verz, 'daten', 'teile'), {recursive: true});
  fs.writeFileSync(path.join(verz, 'daten', 'teile', 'teil-1.jsonl'), z.map(r => JSON.stringify(r)).join('\n') + '\n');
  for (const n of ['untersuchung', 'ausweitung', 'lauf1', 'punkte']) fs.writeFileSync(path.join(verz, n + '.json'), JSON.stringify(d[n]));
  fs.writeFileSync(path.join(verz, 'bericht.zip'), 'x');
  const aus = path.join(verz, 'aus');
  const r = spawnSync(process.execPath, [LAUF, '--html', path.join(__dirname, '..', 'index.html'), '--commit', COMMIT, '--zip', path.join(verz, 'bericht.zip'), '--daten', path.join(verz, 'daten'),
    '--untersuchung', path.join(verz, 'untersuchung.json'), '--ausweitung', path.join(verz, 'ausweitung.json'), '--lauf1', path.join(verz, 'lauf1.json'), '--punkte', path.join(verz, 'punkte.json'),
    '--gnugo', starter, '--aus', aus], {encoding: 'utf8'});
  pruefeGleich(r.status, 1, 'falsche Prüfsummen: Exit 1');
  pruefe(fs.existsSync(path.join(aus, 'bericht.md')) && fs.existsSync(path.join(aus, 'ergebnis.json')), 'Bericht und ergebnis.json sind geschrieben');
  pruefe(/KEIN URTEIL/.test(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8')), 'der Bericht nennt KEIN URTEIL');
  const r2 = spawnSync(process.execPath, [LAUF, '--html', 'x'], {encoding: 'utf8'});
  pruefeGleich(r2.status, 2, 'fehlende Option: Exit 2');
});
test('Die festgelegten Eingabe-Prüfsummen stimmen mit den Dateien im Repository überein; das Archiv hat 81 + 38 Ketten in 35 Stellungen', () => {
  const w = p => path.join(__dirname, '..', p), sha = p => crypto.createHash('sha256').update(fs.readFileSync(w(p))).digest('hex');
  pruefeGleich(sha('docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip'), K.EINGABEN.zip[1], 'Stufe-C-Rohdaten');
  pruefeGleich(sha('docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json'), K.EINGABEN.untersuchung[1], 'Untersuchung');
  pruefeGleich(sha('docs/daten/todeserkennung-ausweitung/lauf2/ergebnis.json'), K.EINGABEN.ausweitung[1], 'Ausweitung (Lauf 2)');
  pruefeGleich(sha('docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json'), K.EINGABEN.lauf1[1], 'Zählvorschau-Untersuchung Lauf 1');
  pruefeGleich(sha('docs/daten/zaehlung-punkte/lauf1/ergebnis.json'), K.EINGABEN.punkte[1], 'zaehlung-punkte Lauf 1');
  const u = JSON.parse(fs.readFileSync(w('docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json'), 'utf8')), a = JSON.parse(fs.readFileSync(w('docs/daten/todeserkennung-ausweitung/lauf2/ergebnis.json'), 'utf8'));
  const arch = K.archivKetten(u, a);
  pruefe(arch.liste.length === 119 && arch.doppelt.length === 0 && arch.einheiten.length === 35, `Archiv: ${arch.liste.length} Ketten, ${arch.doppelt.length} doppelt, ${arch.einheiten.length} Stellungen`);
  pruefe(K.BEKANNT.every(s => arch.einheiten.includes(s)), 'die beiden bekannten Referenzstellungen sind in der Auswahl');
});
test('Workflow: nur von main, GNU Go aus dem Paket, Ergebnisbranch, Stand der index.html festgehalten und am Ende geprüft', () => {
  const w = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'zaehlvorschau-kettenwirkung.yml'), 'utf8');
  pruefe(/workflow_dispatch/.test(w) && /github\.ref == 'refs\/heads\/main'/.test(w) && /runs-on: ubuntu-24\.04/.test(w), 'manuell, nur von main, ubuntu-24.04');
  pruefe(/apt-get install -y -qq gnugo/.test(w) && /--gnugo \/usr\/games\/gnugo/.test(w), 'GNU Go aus dem Paket');
  pruefe(/ergebnisse\/zaehlvorschau-kettenwirkung-lauf/.test(w) && /docs\/daten\/zaehlvorschau-kettenwirkung\/lauf/.test(w), 'Ergebnisbranch und Zielordner');
  pruefe(/index\.html hat sich im Lauf verändert/.test(w) && /kopf\.htmlSha256/.test(w), 'Stand der index.html zu Beginn und am Ende');
  pruefe(/KEIN URTEIL/.test(w) && /\|\| status=\$\?/.test(w), 'Exit-Status wird abgefangen, KEIN URTEIL macht den Lauf rot');
  pruefe(!/tests\/zaehlvorschau-kettenwirkung/.test(w), 'der Workflow nennt keine einzelne Testdatei');
});

laufeTests('Zählvorschau: Kettenwirkung').then(ok => { fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
