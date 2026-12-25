// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md §4 bis §6).

   Die Daten für 1 bis 6 sind künstlich: Entscheidungen mit bekannter Antwort, zufällige regelgerechte Partien und dazu passende Rohdaten. Ob die echten Zahlen
   aus §3 und §4 zusammenkommen, prüft der Lauf selbst, bevor er etwas rechnet. Nur 8 liest ein Ergebnis aus dem Repo.

   Geprüft wird:
     1. Bootstrap-Regeln, jede Größe gegen eine einfache zweite Rechnung je Ziehung.
     2. Plan: Seite am Zug, Doppelte, Gruppen, jede Zahl aus §3 und §4.
     3. Engine: die sechs Teile an gebauten Brettern.
     4. Fragen 1 bis 5: jede Lesart, jede Grenze und die künstlichen Fälle aus §6.
     5. Bericht: Hauptzahlen gegen eine zweite Rechnung aus den Rohdaten, dann jede Gültigkeitsregel einzeln verletzt.
     6. Der ganze Weg im Kleinen mit echter Suche und KataGo-Attrappe.
     7. Aufruf, Workflow und Doc.
     8. Lauf 1 im Repo: Bericht und Nachtrag 3 (§13) gegen ergebnis.json, Lesarten aus den Intervallen, Zahl der Datensätze.

   Dass die Tests die Fehler aus §6 auch finden, prüft tests/zugpaare-gegenproben.js.

   Aufruf:  node tests/zugpaare.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const {spawn, spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, pruefeNah, laufeTests, braucht, engineDatei} = require('./rahmen');
const A = require('./zugpaare-attrappe.js'), {M} = A;
const X = require('../auswertung/bewertung-messlatte/engine.js'), K = require('../auswertung/bewertung-messlatte/katago.js'), L = require('../auswertung/bewertung-messlatte/lauf.js');
const T = A.werkzeug('statistik'), P = A.werkzeug('plan'), Z = A.werkzeug('engine'), F = A.werkzeug('fragen'), W = A.werkzeug('lauf'), B = A.werkzeug('bericht');

const WURZEL = path.join(__dirname, '..'), ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'zugpaare-'));
const mw = l => l.reduce((a, b) => a + b, 0) / l.length, je = (n, f) => Array.from({length: n}, (_, i) => f(i)), vz = f => f === 1 ? 1 : -1;
const wirft = (f, muster, was) => { let g = null; try { f(); } catch (e) { g = e; } pruefe(g !== null && muster.test(g.message), `${was}: ${g === null ? 'kein Fehler' : g.message}`); return g; };
const pruefeListe = (ist, soll, was) => pruefeGleich(JSON.stringify(ist), JSON.stringify(soll), was);
/* Zwei verschachtelte Werte Feld für Feld, Zahlen auf 1e-9. Die Meldung nennt den Pfad bis zum Feld. */
function pruefeFelder(ist, soll, wo) {
  if (soll === null || typeof soll !== 'object') { pruefe(typeof soll === 'number' ? typeof ist === 'number' && Math.abs(ist - soll) <= 1e-9 : ist === soll, `${wo}: erwartet ${soll}, bekommen ${ist}`); return; }
  pruefe(ist !== null && typeof ist === 'object', `${wo}: fehlt`); pruefeListe(Object.keys(ist).sort(), Object.keys(soll).sort(), `${wo}: Felder`); for (const k of Object.keys(soll)) pruefeFelder(ist[k], soll[k], `${wo}.${k}`);
}
/* Zwei Reihen von Ziehungen: NaN an denselben Stellen, sonst gleiche Werte */
function pruefeReihe(ist, soll, was) {
  const i = [...ist].findIndex((v, z) => Number.isNaN(v) !== Number.isNaN(soll[z]) || (!Number.isNaN(v) && !(Math.abs(v - soll[z]) <= 1e-9)));
  pruefe(ist.length === soll.length && i < 0, `${was}: Ziehung ${i}: erwartet ${soll[i]}, bekommen ${ist[i]}`);
}
/* Wie oft eine Gruppe in Ziehung z vorkommt */
const oft = (Zi, z, gruppe) => Zi.zahl[z * Zi.breite + Zi.spalte.get(gruppe)];
const ZIEHUNGEN = 400;

/* ── 1. Bootstrap-Regeln ────────────────────────────────────────────────── */
test('Intervall: 249 ungültige Ziehungen ergeben eines, 250 keines; keine wird weggelassen oder ersetzt', () => {
  /* Werte 0 bis 9999, die ersten u davon ungültig. Position 249,975 und 9749,025 der sortierten Liste, in der die Ungültigen außen liegen. */
  const mit = u => T.intervall(Float64Array.from({length: 10000}, (_, i) => i < u ? NaN : i));
  const nah = (ist, soll, was) => { pruefe(ist.ci !== null, `${was}: Intervall fehlt`); pruefeNah(ist.ci[0], soll[0], 1e-9, `${was}: Untergrenze`); pruefeNah(ist.ci[1], soll[1], 1e-9, `${was}: Obergrenze`); };
  nah(mit(0), [249.975, 9749.025], 'keine ungültige'); nah(mit(249), [249.975, 9998.025], '249 ungültige'); pruefeGleich(mit(249).ungueltig, 249, 'Zahl der ungültigen Ziehungen');
  pruefeGleich(mit(250).ci, null, '250 ungültige'); pruefeGleich(mit(250).ungueltig, 250, 'Zahl bleibt stehen');
  const unten = T.intervall(Float64Array.from({length: 10000}, (_, i) => i >= 9751 ? NaN : i)); nah(unten, [0.975, 9749.025], 'die ungültigen zählen auch unten');
  wirft(() => T.intervall(Float64Array.from([1, Infinity])), /^Regel 10/, 'unendlicher Wert');
});

test('Ziehungen: ganze Gruppen, Selbstspiel und Archiv getrennt, nicht einzelne Fälle', () => {
  const s = je(10, i => `s${i}`), a = je(5, i => `a${i}`), Zi = T.ziehe([...a, ...s, ...s], 300);
  for (let z = 0; z < 300; z++) { pruefeGleich(s.reduce((n, g) => n + oft(Zi, z, g), 0), 10, 'Gruppen Selbstspiel'); pruefeGleich(a.reduce((n, g) => n + oft(Zi, z, g), 0), 5, 'Gruppen Archiv'); }
  /* 100 gleiche Fälle je Gruppe: Jede Ziehung ist ein Vielfaches von einem Zehntel, einzeln gezogene Fälle ergäben fast nie eines */
  const m = T.mittel(Zi, s.flatMap((g, i) => je(100, () => ({gruppe: g, x: i < 5 ? 1 : 0}))));
  pruefe(m.ziehung.every(v => Math.abs(10 * v - Math.round(10 * v)) < 1e-9), 'Fälle einer Gruppe werden nicht zusammen gezogen'); pruefe(new Set(m.ziehung).size > 4, 'Ziehungen verschieden');
  wirft(() => T.mittel(Zi, [{gruppe: 's77', x: 1}]), /^Regel 10: Gruppe s77/, 'fremde Gruppe');
});

test('Quote, Paarmittel, Median und Verrechnung: jede Ziehung gleich einer einfachen zweiten Rechnung', () => {
  const R = A.zufall(5), gruppen = [...je(6, i => `s${i}`), ...je(4, i => `a${i}`)], Zi = T.ziehe(gruppen, 200), wahl = () => gruppen[R.ganz(4)], f = je(9, () => ({gruppe: wahl(), x: R.normal()})), nenner = je(9, () => 1 + R.ganz(4));
  const vielfach = (z, l) => l.flatMap(x => je(oft(Zi, z, x.gruppe), () => x)), zwei = g => je(200, z => { const l = g(z); return l.length ? mw(l) : NaN; });
  const m = T.mittel(Zi, f); pruefeNah(m.wert, mw(f.map(x => x.x)), 1e-12, 'Mittel'); pruefeReihe(m.ziehung, zwei(z => vielfach(z, f).map(x => x.x)), 'Mittel');
  const q = T.verhaeltnis(Zi, f.map((x, i) => ({gruppe: x.gruppe, zaehler: x.x, nenner: nenner[i]}))), l = f.map((x, i) => ({...x, n: nenner[i]})); pruefeReihe(q.ziehung, je(200, z => { const v = vielfach(z, l); return v.length ? v.reduce((a, x) => a + x.x, 0) / v.reduce((a, x) => a + x.n, 0) : NaN; }), 'Verhältnis');
  const p = je(12, i => ({a: gruppen[i % 5], b: gruppen[5 + i % 4], x: R.z()})); pruefeReihe(T.paarMittel(Zi, p).ziehung, zwei(z => p.flatMap(x => je(oft(Zi, z, x.a) * oft(Zi, z, x.b), () => x.x))), 'Paarmittel');
  const mitte = v => { const s = [...v].sort((a, b) => a - b), n = s.length; return n ? (s[Math.floor((n - 1) / 2)] + s[Math.floor(n / 2)]) / 2 : NaN; };
  const med = T.median(Zi, f); pruefeNah(med.wert, mitte(f.map(x => x.x)), 1e-12, 'Median'); pruefeReihe(med.ziehung, je(200, z => mitte(vielfach(z, f).map(x => x.x))), 'Median');
  const einer = T.mittel(Zi, [{gruppe: 's0', x: 3}]), d = T.differenz(m, einer); pruefe([...einer.ziehung].some(Number.isNaN), 'Vorbedingung: Gruppe fehlt in manchen Ziehungen'); pruefeReihe(d.ziehung, je(200, z => m.ziehung[z] - einer.ziehung[z]), 'Differenz: fehlt eine Seite, ist die Ziehung ungültig');
  const leer = T.fasse(T.mittel(Zi, [])); pruefe(leer.wert === null && leer.ci === null && leer.ungueltig === 200, 'ohne Fall kein Wert'); pruefeGleich(T.fasse(null), null, 'keine Größe');
  for (const v of [NaN, Infinity, undefined]) { const g = wirft(() => T.mittel(Zi, [{gruppe: 's0', x: v}]), /^Regel 10/, `Wert ${v}`); pruefe(g instanceof T.WerkzeugFehler, 'Fehler im Werkzeug'); }
});

test('Klassen: gleich groß, gleiche Werte immer in derselben', () => {
  pruefeListe([...T.klassen([5, 1, 4, 2, 3, 0], 3)], [2, 0, 2, 1, 1, 0], 'verschiedene Werte'); pruefeListe([...T.klassen([1, 1, 1, 1, 2, 3], 3)], [0, 0, 0, 0, 2, 2], 'gleiche Werte');
});

/* ── 2. Plan ────────────────────────────────────────────────────────────── */
let _klein = null;
function klein() {
  if (_klein) return _klein;
  const m = M.baue(A.quellen(), A.KLEIN); if (m.gruende.length) throw new Error(`künstliches Material: ${m.gruende.slice(0, 3).join('; ')}`);
  const r = A.rohsatz(m); return _klein = {m, ...r, plan: P.plane(m, r.pruefung2.zeilen, A.LAUF, {})};
}
test('Plan: im Archiv ist immer die KI am Zug, Verschobenes liegt genau einen Halbzug später', () => {
  const {m, plan} = klein(), inB = new Set(m.entscheidungen.map(s => s.id)), da = new Map(plan.zusatz.map(s => [s.id, s]));
  const gegner = [...plan.B, ...plan.zusatz].filter(s => s.quelle !== 's' && s.amZug !== m.spiel.get(s.partie).ki); pruefeGleich(gegner.length, 0, 'Archivstellungen mit dem Gegner am Zug'); pruefeListe(plan.gruende, [], 'Plan ohne Fehler');
  let verschoben = 0;
  for (const s of m.lagen.filter(x => x.quelle !== 's')) {
    const weiss = m.spiel.get(s.partie).ki === 2, id = `${s.partie}-${s.halbzug + (weiss ? 1 : 0)}`, z = da.get(id); if (inB.has(id)) continue;
    pruefe(!!z && z.halbzug === s.halbzug + (weiss ? 1 : 0) && z.t === M.ZEIT_ARCHIV[s.zeit] && !!z.verschoben === weiss, `${s.id} → ${id}`); if (!weiss) continue;
    verschoben++; const st = M.hole(m, z), nach = M.nachspielen(m.spiel.get(s.partie).zuege.slice(0, z.halbzug)); pruefe(st.amZug === 2 && M.brettText(st.brett) === M.brettText(nach.brett), `${id}: Brett nach dem Zug des Gegners`);
  }
  pruefe(verschoben > 5, 'Vorbedingung: verschobene Stellungen kommen vor'); pruefe(plan.zusatz.filter(s => s.quelle === 's').every(s => !s.verschoben), 'Selbstspiel bleibt');
});

test('Plan: keine Entscheidung doppelt, nichts aus B noch einmal in C1', () => {
  const {m, plan, ohneSuche} = klein(), b = new Set(plan.B.map(s => s.id)), ids = [...b, ...plan.zusatz.map(s => s.id)]; pruefeGleich(new Set(ids).size, ids.length, 'jede Entscheidung einmal');
  const doppelt = m.lagen.filter(s => b.has(`${s.partie}-${s.halbzug + (s.quelle !== 's' && s.ki === 2 ? 1 : 0)}`)).length; pruefe(doppelt > 0, 'Vorbedingung: Überschneidung kommt vor'); pruefeGleich(plan.zusatz.length, m.lagen.length - doppelt - 1, 'weggelassen sind nur die aus B und die eine ohne Suche'); pruefe(!ids.includes(ohneSuche.id), 'ohne Suche fällt weg');
});

test('Plan: Gruppen ohne verwertbare Stellung werden nicht gezogen', () => {
  const {m, plan, ohneSuche, pruefung2} = klein(), soll = new Set([...plan.B, ...m.lagen.filter(s => s.id !== ohneSuche.id)].map(s => s.gruppe));
  pruefe(!plan.gruppen.includes(ohneSuche.gruppe), `Gruppe ${ohneSuche.gruppe} hat keine verwertbare Stellung und wird trotzdem gezogen`); pruefeListe(plan.gruppen, [...soll].sort(), 'Gruppen');
  pruefe(P.plane(m, pruefung2.zeilen.filter(z => z.id !== ohneSuche.id), A.LAUF, {}).gruppen.includes(ohneSuche.gruppe), 'mit Suche gehört sie dazu');
});

test('Plan: jede Zahl aus §3 und §4 wird geprüft und stimmt mit dem Doc überein', () => {
  const {m, plan, pruefung2} = klein(), mit = soll => P.plane(m, pruefung2.zeilen, A.LAUF, soll).gruende; pruefeListe(Object.keys(plan.zahlen).sort(), Object.keys(P.SOLL).sort(), 'gezählt wird, was verlangt ist'); pruefeListe(mit(plan.zahlen), [], 'richtige Zahlen');
  for (const k of Object.keys(P.SOLL)) { const g = mit({...plan.zahlen, [k]: 'x'}); pruefe(g.length === 1 && g[0].startsWith(`Regel 2: ${k}: `), `${k}: ${g}`); }
  /* zweite Zählung am künstlichen Material */
  const archiv = l => l.filter(s => s.quelle !== 's'), selbst = l => l.filter(s => s.quelle === 's'), farben = l => [1, 2].map(f => l.filter(s => s.amZug === f).length).join('/'), gr = l => new Set(l.map(s => s.gruppe)), gz = g => ['s', 'a'].map(x => [...g].filter(y => y[0] === x).length).join('/'), schnitt = (a, b) => [...a].filter(x => b.has(x));
  const z = plan.zusatz, v = m.lagen.filter(s => plan.lagen.some(l => l.id === s.id)), zeit = l => [[80, 80], [100, 100], [120, 200], [240, 280]].map(([a, b]) => l.filter(s => s.t >= a && s.t <= b).length).join('/');
  pruefeListe(plan.zahlen, {'B: Entscheidungen': m.entscheidungen.length, 'verwertbares C1: Stellungen': m.lagen.length - 1, 'zusätzliches C1: Entscheidungen': z.length, 'zusätzliches C1: verschoben': z.filter(s => s.quelle !== 's' && s.ki === 2).length, 'B: Farben im Archiv': farben(archiv(plan.B)), 'B: Farben im Selbstspiel': farben(selbst(plan.B)),
    'B: Zeitpunkte 80, 100, 120 bis 200, ab 240': zeit(plan.B), 'zusätzliches C1: Farben im Archiv': farben(archiv(z)), 'zusätzliches C1: Farben im Selbstspiel': farben(selbst(z)), 'zusätzliches C1: Zeitpunkte 80, 100, 120 bis 200, ab 240': zeit(z), 'B: Gruppen': gz(gr(plan.B)), 'verwertbares C1: Gruppen': gz(gr(v)), 'zusätzliches C1: Gruppen': gz(gr(z)),
    'B und verwertbares C1: Gruppen': gz(schnitt(gr(v), gr(plan.B))), 'B und zusätzliches C1: Gruppen': gz(schnitt(gr(z), gr(plan.B))), 'gezogene Gruppen': gz(new Set([...gr(plan.B), ...gr(v), ...gr(z)]))}, 'zweite Zählung');
  const doc = fs.readFileSync(path.join(WURZEL, P.DOC), 'utf8'), g = P.SOLL, t = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), reihe = (name, w) => { const [s, a] = w.split('/').map(Number); pruefe(doc.includes(`| ${name} | ${t(s)} | ${a} | ${t(s + a)} |`), `Doc: ${name} ${w}`); };
  reihe('B (636 Entscheidungen)', g['B: Gruppen']); reihe('verwertbares C1 (1 913 Stellungen, Frage 1b)', g['verwertbares C1: Gruppen']); reihe('zusätzliches C1 (1 825 Entscheidungen, Frage 5a)', g['zusätzliches C1: Gruppen']); reihe('gemeinsam: B und verwertbares C1', g['B und verwertbares C1: Gruppen']); reihe('gemeinsam: B und zusätzliches C1', g['B und zusätzliches C1: Gruppen']);
  const [s, a] = g['gezogene Gruppen'].split('/').map(Number); pruefe(doc.includes(`| **${t(s)}** | **${a}** | **${t(s + a)}** |`), 'Doc: gezogene Gruppen');
  const f = n => g[`${n}: Farben im Archiv`].replace('/', ' / '), h = n => g[`${n}: Farben im Selbstspiel`].replace('/', ' / '), [z80, z100, z120, z240] = g['zusätzliches C1: Zeitpunkte 80, 100, 120 bis 200, ab 240'].split('/').map(Number), [b80, , b120] = g['B: Zeitpunkte 80, 100, 120 bis 200, ab 240'].split('/').map(Number);
  for (const x of [`Schwarz / Weiß am Zug | ${f('B')} | ${f('zusätzliches C1')} |`, `Schwarz / Weiß am Zug | ${h('B')} | ${h('zusätzliches C1')} |`, `| Zeitpunkt 80 | ${b80} | ${z80}, nur Archiv |`, `| Zeitpunkt 100 | – | ${z100}, nur Archiv |`, `| Zeitpunkte 120, 160, 200 | ${b120} | ${t(z120)} |`, `| Zeitpunkte 240, 280 | – | ${z240}, nur Selbstspiel |`, `davon ${P.MIT_PAAR} mit Paar`]) pruefe(doc.includes(x), `Doc: ${x}`);
  pruefeGleich(g['zusätzliches C1: verschoben'], 286, 'verschoben'); pruefeListe(P.KONFIG, {teile: 12, ziehungen: 10000, farbtausch: 100, wiederholung: 20, ohneUrteil: 0.05, wiederholungPunkte: 1}, 'Umfang aus §4 und §6'); for (const [datei, sha] of Object.values(P.DATEIEN)) pruefe(doc.includes(`| \`${path.basename(datei)}\` | \`${sha}\` |`), `Doc: Prüfsumme ${datei}`);
});

test('Plan: jeder Teil bekommt seinen Anteil, zusammen alles genau einmal; Stichproben haben ihren Umfang', () => {
  const {plan} = klein(), t = je(A.LAUF.teile, i => P.anteil(plan, i)); for (const [k, l] of [['B', plan.B], ['zusatz', plan.zusatz], ['gegenprobe', plan.zusatz.filter(s => s.verschoben)]]) pruefeListe(t.flatMap(x => x[k].map(s => s.id)).sort(), l.map(s => s.id).sort(), k);
  pruefeListe([plan.farbtausch.size, plan.wiederholung.size], [A.LAUF.farbtausch, A.LAUF.wiederholung], 'Stichproben'); wirft(() => P.anteil(plan, 2), /nicht in 0\.\.1/, 'Teil gibt es nicht');
});

test('Favorit: größtes Startgewicht, erster bei Gleichstand; fehlende Urteile nur, wo die Suche abweicht', () => {
  const kinder = [[10, 0.1], [20, 0.4], [30, 0.4], [40, 0.1]], v = zug => P.vergleicheFavorit(kinder, zug); pruefeListe([v(20), v(30), v(40)], [{favorit: 20, abweichung: false}, {favorit: 20, abweichung: false}, {favorit: 20, abweichung: true}], 'Vergleich'); wirft(() => v(50), /nicht in der Wurzelliste/, 'fremder Zug');
  const f = (zug, felder) => P.fehlendeUrteile({zug, kinder, kandidaten: felder && felder.map(feld => ({feld}))}); pruefeListe([f(20), f(30), f(40), f(40, [40]), f(40, [20]), f(40, [20, 40]), f(20, [10]), P.fehlendeUrteile({ohneSuche: 'Pass'})], [[], [], [40, 20], [20], [40], [], [], []], 'fehlende Urteile');
});

/* ── 3. Engine ──────────────────────────────────────────────────────────── */
const alt = path.join(ordner, 'alt'); let meta = null; try { meta = L.vorbereiten(alt, A.COMMIT); } catch (e) { /* Grund unten */ }
const engineDa = () => braucht('GIT_ENGINE', !!meta && !!engineDatei(M.STAND), `Commit ${M.STAND.slice(0, 12)} fehlt im Git-Objektspeicher (flacher Klon?)`), OHNE = {skip: `Commit ${M.STAND.slice(0, 12)} nicht verfügbar (flacher Klon)`};
const engine = () => { const E = X.ladeEngine(path.join(alt, 'index-werkzeug.html')); X.setzeStandard(E); return E; };

test('Zerlegung: sechs Teile von Hand gerechnet, Summe gleich evaluateBoard, Farbtausch tauscht die Freiheiten', () => {
  if (!engineDa()) return OHNE;
  const E = engine(), leer = {1: 0, 2: 0}, teile = (b, g, s) => Z.zerlege(E, b, g, s).teile.map(x => x + 0), einer = new Uint8Array(361); einer[180] = 1;
  pruefeListe(teile(einer, leer, 1), [0, 5, 12, 0, 0, 0], 'ein schwarzer Stein, Schwarz'); pruefeListe(teile(einer, leer, 2), [0, -5, 0, -12, 0, 0], 'ein schwarzer Stein, Weiß'); pruefeListe(teile(einer, {1: 3, 2: 1}, 1), [40, 5, 12, 0, 0, 0], 'Gefangene');
  /* Acht weiße Steine in einer Reihe zwischen zwei schwarzen: zwei Freiheiten, die Übertragung gibt Schwarz 8 · 20 / 2 */
  const t = new Uint8Array(361); for (let x = 4; x < 12; x++) { t[9 * 19 + x] = 2; t[8 * 19 + x] = t[10 * 19 + x] = 1; } pruefeListe(teile(t, leer, 1), [0, 40, 60, -6, 80, 0], 'Übertragung, Schwarz'); pruefeListe(teile(t, leer, 2), [0, -40, 6, -60, -80, 0], 'Übertragung, Weiß');
  const {m} = klein(), stand = JSON.stringify(E.PARAMS), bretter = [[t, leer], ...m.lagen.slice(0, 40).map(s => { const st = M.hole(m, s); return [st.brett, st.gefangen]; })], voll = new Uint8Array(361); for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) { const auge = y % 3 === 1; if (x <= 10 && !(auge && (x === 2 || x === 6))) voll[y * 19 + x] = 1; if (x >= 12 && !(auge && x === 15)) voll[y * 19 + x] = 2; } bretter.push([voll, leer]);
  const da = [0, 0, 0, 0, 0, 0];
  for (const [b, g] of bretter) for (const s of [1, 2]) {
    const z = Z.zerlege(E, b, g, s), von = A.RECHNER.zerlege(b, g, s); pruefeGleich(z.heute, E.evaluateBoard(b, s, g), 'heute'); pruefe(Z.summeStimmt(z), 'Regel 5: Summe der Teile ist nicht der Wert von evaluateBoard'); pruefeListe(z.teile.slice(0, 4).map(x => x + 0), von.teile.slice(0, 4).map(x => x + 0), 'Gefangene, Steine und Freiheiten nach §4');
    pruefe(Z.farbtausch(E, b, g, s), 'Regel 6: Farbtausch ergibt nicht das Erwartete'); z.teile.forEach((x, i) => { if (x) da[i]++; });
  }
  pruefe(da.every(n => n > 0), `Vorbedingung: jeder Teil kommt vor: ${da}`); pruefeGleich(JSON.stringify(E.PARAMS), stand, 'Parameter zurückgestellt');
  const a = [20, -5, 12, -9, 80, 7], b = [-20, 5, 9, -12, -80, -7]; pruefe(Z.tauschStimmt(a, b), 'richtiger Tausch'); for (let i = 0; i < 6; i++) pruefe(!Z.tauschStimmt(a, b.map((x, j) => j === i ? x + 1 : x)), `falscher Teil ${F.TEILE[i]} fällt auf`); pruefe(!Z.tauschStimmt(a, a.map(x => -x)), 'alle Vorzeichen gedreht reicht nicht');
  pruefe(!Z.summeStimmt({heute: 1, teile: [0, 0, 0, 0, 0, 0]}), 'falsche Summe fällt auf');
});

test('Eine Entscheidung mit echter Engine: Rollouts des richtigen Kandidaten, aus Sicht der ziehenden Seite, Kennung aller vier Bewerter', () => {
  if (!engineDa()) return OHNE;
  const E = engine(), {m} = klein(), s = m.entscheidungen.find(x => x.amZug === 2), st = M.hole(m, s), z = W.entscheidungsZeile(E, s, st, true), los = X.waehleKandidaten(s.id, z.kinder);
  pruefeListe([z.art, z.id, z.stellung, z.wurzelkind.length], ['B', s.id, M.stellungsHash(st.brett, st.gefangen, 2), 120], 'Kopf'); pruefeListe(z.kandidaten.map(k => [k.feld, k.startgewicht]), los, 'geloste Kandidaten'); pruefeListe(z.farbtausch, {bretter: 65 * los.length, falsch: 0}, 'Farbtausch an jedem Brett');
  for (const k of [z.kandidaten[0], z.kandidaten[z.kandidaten.length - 1]]) {
    const w = X.rollouts(E, s.id, k.feld, X.nachKandidat(st, k.feld), 2).map(x => X.bewerte(E, x.ende, x.endeCap)); pruefeGleich(`${w.length} ${k.heute.length}`, '64 512', 'Umfang');
    pruefeListe(k.heute.slice(0, 64), w.map(x => -x[0] + 0), 'Regel 4: Rollouts gehören nicht zum Kandidaten');
    /* Die 448 Rollouts ab dem 65. sind nirgends gespeichert: jeden der 512 Werte an seiner eigenen Endstellung nachrechnen. Acht verschiedene Blöcke, sonst fiele eine Wiederholung nicht auf. */
    const lang = X.rollouts(E, s.id, k.feld, X.nachKandidat(st, k.feld), 2, 512); pruefeListe(k.heute, lang.map(x => E.evaluateBoard(x.ende, 2, x.endeCap)), 'Wert jedes der 512 Rollouts'); pruefeGleich(new Set(je(8, b => k.heute.slice(64 * b, 64 * b + 64).join())).size, 8, 'Vorbedingung: acht verschiedene Blöcke'); pruefeListe(w.map((_, i) => k.heute[i] - k.teile[4][i]), w.map(x => -x[3] + 0), 'ohne Übertragung');
    /* Steine und Gefangene an den Endstellungen selbst gezählt, Weiß ist am Zug */
    const enden = X.rollouts(E, s.id, k.feld, X.nachKandidat(st, k.feld), 2).slice(0, 64), steine = (b, f) => b.reduce((n, x) => n + (x === f), 0); pruefeListe(k.teile[1], enden.map(x => 5 * (steine(x.ende, 2) - steine(x.ende, 1)) + 0), 'Steine aus Sicht der ziehenden Seite'); pruefeListe(k.teile[0], enden.map(x => 20 * (x.endeCap[2] - x.endeCap[1]) + 0), 'Gefangene aus Sicht der ziehenden Seite');
    pruefeListe(enden.map((_, i) => k.teile.reduce((n, t) => n + t[i], 0)), k.heute.slice(0, 64), 'Summe der sechs Teile'); pruefe(k.teile[1].some(x => x !== 0), 'Vorbedingung: Steine sind nicht ausgeglichen'); pruefeGleich(k.fingerabdruck, M.sha256(JSON.stringify([0, 1, 2, 3].map(j => w.map(x => x[j])))), 'Kennung');
  }
});

test('Echte Suchen: Die Wurzelliste stimmt in sich, jedes Feld kommt unverändert an', () => {
  if (!engineDa()) return OHNE;
  /* Nachtrag 2: Verletzte eine richtige Suche eine dieser Bedingungen, würde ein richtiger Lauf ungültig */
  const E = engine(), {m, plan} = klein(), l = plan.zusatz.filter((_, i) => i % 5 === 0); let gesucht = 0; pruefe(l.some(s => s.verschoben) && l.some(s => s.quelle === 's') && [1, 2].every(f => l.some(s => s.amZug === f)), 'Vorbedingung: Auswahl');
  for (const s of l) { const st = M.hole(m, s), z = W.sucheZeile(E, 'C1', s, st), r = X.suche(E, s.id, st); if (r.ohneSuche) continue; gesucht++; pruefeListe([z.zug, z.q, z.wurzelkind], [r.zug, r.q, r.sims.map(x => x.baum[0][0])], `${s.id}: Zug, Q, Simulationen`); pruefeListe(z.kinder, r.kinder, `${s.id}: Startgewichte`); pruefeGleich(B.wurzelFehler(z), null, `${s.id}: Wurzelliste`); }
  pruefe(gesucht >= 8, `Vorbedingung: ${gesucht} Suchen`); pruefeListe(B.AUSWAHL, {mctsFPU: E.PARAMS.mctsFPU, puctC: E.PARAMS.puctC}, 'Regel 7 rechnet mit den Werten der Engine');
});

/* ── 4. Fragen ──────────────────────────────────────────────────────────── */
/* Entscheidung von Hand; was nicht genannt ist, ist null */
const bau = (id, kand, rest = {}) => ({id, gruppe: `s${id}`, quelle: 's', t: 120, amZug: 1, kandidaten: kand.map((k, i) => ({kg: 0, start: 0.1, rang: i + 1, besuche: 0, heute: 0, teile: [0, 0, 0, 0, 0, 0], roll: Array(512).fill(0), rollTeile: je(6, () => Array(64).fill(0)), ...k})), ...rest});
const bereit = l => l.map(F.bereite), mitKurve = l => l.map(e => { const b = F.bereite(e); return {...b, kurve: F.kurveVon(b)}; }), mitPaar = l => l.filter(e => F.paareVon(e.kandidaten).length);
const urteile = (f, praefix) => Object.fromEntries(Object.entries(f.aussagen).filter(([k]) => k.startsWith(praefix)).map(([k, a]) => [k, a.urteil]));

test('Paare: ab 2 Punkten nach KataGo, Gleichstand zählt halb, jede Entscheidung gleich viel', () => {
  const l = bereit([bau(1, [{kg: 0, heute: 1}, {kg: 2, heute: 1}, {kg: 1.9, heute: 5}, {kg: 10, heute: 0}]), bau(2, [{kg: 5, heute: 3}, {kg: 1, heute: 2}])]);
  pruefeListe(l[0].paare.map(p => [p.gut, p.schlecht]), [[1, 0], [3, 0], [3, 1], [3, 2]], 'Paare'); pruefeGleich(F.quote(l[0].paare, l[0].werte.B.heute), 0.125, 'Gleichstand zählt halb'); pruefeGleich(F.quote([], []), null, 'ohne Paar keine Quote');
  const Zi = T.ziehe(A.gruppenVon(l), 40), g = F.frage1(Zi, l, []).B[0]; pruefeGleich(g.paare, 2, 'Paare der Klasse 2 bis unter 5'); pruefeNah(g.heute.wert, 0.75, 1e-12, 'Mittel über Entscheidungen, nicht über Paare');
});

test('Frage 1: Klassen nach KataGos Unterschied, eine leere Klasse bleibt unbesetzt', () => {
  /* Der Bewerter sieht große Unterschiede, wo KataGo kleine sieht, und umgekehrt */
  const d = [2, 4.99, 5, 9.99, 10, 19.99, 20, 35], l = bereit(d.map((x, i) => bau(i, [{kg: x, heute: 100 - 13 * i}, {kg: 0, heute: 0}]))), Zi = T.ziehe(A.gruppenVon(l), 40), f = F.frage1(Zi, l, []);
  pruefeListe(f.B.map(k => [k.klasse, k.paare, k.entscheidungen]), [['2 bis unter 5', 2, 2], ['5 bis unter 10', 2, 2], ['10 bis unter 20', 2, 2], ['ab 20', 2, 2], ['ab 10', 4, 4]], 'Klassen nach KataGo'); pruefeListe(f.B.map(k => k.heute.wert), [1, 1, 1, 1, 1], 'Quoten');
  const e = F.frage1(Zi, l.slice(0, 3), []); pruefeListe(e.B.map(k => [k.entscheidungen, k.heute.wert, k.heute.ci]).slice(2), [[0, null, null], [0, null, null], [0, null, null]], 'unbesetzt ist weder 0 noch 50 %'); pruefeListe(e.B.map(k => k.heute.wert).slice(0, 2), [1, 1], 'nur Entscheidungen mit Paar in der Klasse'); pruefeGleich(e.aussagen['1a B'].urteil, 'offen', '1a ohne große Unterschiede');
});

const lage = (id, gruppe, schicht, kg, heute, quelle = 's', t = 120) => ({id, gruppe, schicht, kg, heute, quelle, t});
test('Frage 1b: Stellungspaare nur in derselben Schicht und nur aus verschiedenen Gruppen', () => {
  const l = [lage('a', 's1', 'x', 0, 0), lage('b', 's2', 'x', 5, 1), lage('c', 's2', 'x', 12, 2), lage('d', 's3', 'y', 30, 3), lage('e', 's4', 'y', 31.9, 9), lage('f', 's5', 'y', 0, 3)], p = F.stellungspaare(l);
  pruefeListe(p.map(x => x.ids.join('')), ['ab', 'ac', 'df', 'ef'], 'Paare'); pruefeListe(p.map(x => [x.d, x.x]), [[5, 1], [12, 1], [30, 0.5], [31.9, 1]], 'Unterschied und Treffer');
});

test('Frage 1b: sechs Teilwerte zählen gleich, 20 Entscheidungen und 20 Stellungen je Teilwert, sonst kein Gesamtwert', () => {
  /* Je Zelle 24 Entscheidungen mit einem Paar von 15 Punkten und 24 Stellungen, je zwei bilden ein Paar. Selbstspiel hat doppelt so viele Entscheidungen. */
  const entsch = [], stell = [], zellen = ['s', 'g'].flatMap(q => [120, 160, 200].map(t => [q, t]));
  zellen.forEach(([q, t], c) => { for (let i = 0; i < (q === 's' ? 240 : 120); i++) entsch.push(bau(`${c}x${i}`, [{kg: 15, heute: i % 6 <= c ? 1 : -1}, {kg: 0}], {gruppe: q === 's' ? `s${c}x${i}` : `a${i % 40}`, quelle: q, t})); for (let i = 0; i < 48; i++) stell.push(lage(`${c}l${i}`, `${q === 's' ? 's' : 'a'}${q === 's' ? `${c}y` : ''}${i}`, `${c}|${i >> 1}`, i % 2 ? 15 : 0, i % 2 ? 1 : 0, q, t)); });
  const l = bereit(entsch), Zi = T.ziehe(A.gruppenVon(l, stell), ZIEHUNGEN), f = s => F.frage1(Zi, l, s), k = f(stell), g = k.stellungen[2]; pruefeListe([g.klasse, g.genug, g.entscheidungen], ['10 bis unter 20', true, 1080], 'Klasse'); pruefeNah(g.zug.wert, 3.5 / 6, 1e-9, 'Teilwerte zählen gleich, nicht nach Zahl der Entscheidungen'); pruefeGleich(g.stellung.wert, 1, 'Stellungen'); pruefeListe([g.abstandZug, g.abstandStellung], [15, 15], 'mittlerer Unterschied');
  pruefeListe(k.aussagen['1b B'], {urteil: 'trifft zu', zusatz: [], entscheidbar: 1080}, 'Züge schlechter als Stellungen'); pruefe(k.stellungen[0].genug === false && k.stellungen[0].zug === null, 'unbesetzte Klasse ohne Gesamtwert');
  const dreh = f(stell.map(x => ({...x, heute: -x.heute}))); pruefeGleich(dreh.aussagen['1b B'].urteil, 'trifft nicht zu', 'Züge besser als Stellungen');
  const mit = n => stell.filter((x, i) => i >= n); pruefe(f(mit(28)).stellungen[2].genug, '20 Stellungen reichen'); const duenn = f(mit(30)); pruefeListe([duenn.stellungen[2].zellen[0].stellungen, duenn.stellungen[2].genug, duenn.stellungen[2].zug], [18, false, null], '18 reichen nicht'); pruefeListe(duenn.aussagen['1b B'], {urteil: 'offen', zusatz: ['kein Intervall', 'ein Teilwert ist zu dünn besetzt'], entscheidbar: 1080}, 'zu dünn');
  const wenig = n => F.frage1(Zi, l.filter(e => !e.id.startsWith('3x') || Number(e.id.slice(2)) < n), stell).stellungen[2].genug; pruefeListe([wenig(20), wenig(19)], [true, false], '20 Entscheidungen');
});

test('Frage 2: getrennte Blöcke, alle Stufen aus denselben 512 Rollouts', () => {
  for (const n of F.STUFEN) for (const i of [0, 1, 63, 64, 200, 511]) { const r = Array(512).fill(0); r[i] = 200; const b = F.bloecke(r, n); pruefeGleich(b.length, 512 / n, 'Zahl der Blöcke'); pruefeListe(b.flatMap((v, j) => v ? [j] : []), [Math.floor(i / n)], `Rollout ${i} steckt bei ${n} in genau einem Block`); pruefeNah(b[Math.floor(i / n)], Math.tanh(1) / n, 1e-12, 'Mittel nach tanh'); }
  const [e] = A.welt({n: 1, saat: 9, kg: k => 4 * k.R.normal() + 3 * k.rang}), b = F.bereite(e), k = F.kurveVon(b), quote = (von, bis) => { let s = 0; const w = e.kandidaten.map(c => mw(c.roll.slice(von, bis).map(x => Math.tanh(x / 200)))); for (const p of b.paare) s += w[p.gut] > w[p.schlecht] ? 1 : w[p.gut] === w[p.schlecht] ? 0.5 : 0; return s / b.paare.length; };
  for (const n of F.STUFEN) pruefeNah(k[n], mw(je(512 / n, i => quote(i * n, (i + 1) * n))), 1e-9, `Stufe ${n}`);
  const hin = [{kg: 9, roll: je(512, i => i < 256 ? 5 : 6)}, {kg: 6}, {kg: 3, roll: je(512, i => i < 256 ? 3 : 7)}, {kg: 0}]; pruefeNah(F.kurveVon(F.bereite(bau(1, hin))).gleich, 4.5 / 6, 1e-12, 'Gleichheit zweier Hälften, Gleichstand halb');
});

const grobKg = k => 10 * Math.round(1.5 * k.R.normal());
test('Frage 2: 2a ist der Bereich von 16 auf 64, 2b der von 128 auf 512', () => {
  /* Rauschen, das ab rund 100 Rollouts keine Rolle mehr spielt */
  const l = mitKurve(mitPaar(A.welt({n: 300, kg: grobKg, wert: k => 5 * k.kg, roll: k => 5 * k.kg + 120 * k.R.normal()}))), f = F.frage2(T.ziehe(A.gruppenVon(l), ZIEHUNGEN), l);
  pruefeListe(f.kurve.map(k => k.rollouts), [1, 2, 4, 8, 16, 32, 64, 128, 256, 512], 'Stufen der Kurve'); pruefeListe(Object.entries(f.zuwachs).map(([n, d]) => [n, d.von, d.bis]), [['2a', 16, 64], ['2b', 128, 512]], 'Bereiche'); pruefeListe(urteile(f, '2'), {'2a C3': 'trifft zu', '2b C3': 'trifft nicht zu'}, 'Lesarten');
});

test('Frage 2: Rauschen wird gefunden, fester Fehler und das Gegenbeispiel aus dem ersten Review nicht', () => {
  const lauf = o => { const l = mitKurve(mitPaar(A.welt({n: 300, ...o}))); return F.frage2(T.ziehe(A.gruppenVon(l), ZIEHUNGEN), l); };
  pruefeListe(urteile(lauf({kg: grobKg, wert: k => 5 * k.kg, roll: k => 5 * k.kg + 600 * k.R.normal()}), '2'), {'2a C3': 'trifft zu', '2b C3': 'trifft zu'}, 'starkes Rauschen');
  const fest = lauf({wert: k => 5 * k.kg + 60 * k.R.normal(), roll: (k, w) => w + 4 * k.R.normal()}); pruefeListe(urteile(fest, '2'), {'2a C3': 'trifft nicht zu', '2b C3': 'trifft nicht zu'}, 'fester Fehler'); pruefe(fest.kurve[9].wert > 0.55 && fest.kurve[9].wert < 0.95, `Vorbedingung: der Fehler wirkt: ${fest.kurve[9].wert}`);
  /* 4 % der Entscheidungen ordnet er immer richtig, die übrigen würfelt er bei jedem Rollout neu */
  const gegen = lauf({roll: k => Number(k.e.id.slice(1)) % 25 === 0 ? 20 * k.kg : 100 * k.R.normal()}); pruefe(Object.values(urteile(gegen, '2')).every(u => u !== 'trifft zu'), `Gegenbeispiel: ${JSON.stringify(gegen.aussagen)}`); pruefeNah(gegen.kurve[9].wert, 0.52, 0.03, 'Vorbedingung: rund 52 %');
});

test('Mindestwirkung: jede Zeile der Tabelle aus §5, es zählt das Intervall und nicht der Schätzwert', () => {
  const r = (u, o, n = 100) => { const a = F.leseWirkung(n, [u, o]); return [a.urteil, ...a.zusatz].join('; '); };
  for (const [u, o, soll] of [[0.02, 0.05, 'trifft zu; Mindestwirkung belegt'], [0.001, 0.09, 'offen; Zuwachs belegt, Mindestwirkung nicht'], [-0.01, 0.03, 'offen; weder Zuwachs noch Mindestwirkung belegt'], [0, 0.02, 'offen; weder Zuwachs noch Mindestwirkung belegt'], [0.005, 0.019, 'trifft nicht zu; Zuwachs belegt, aber kleiner als die Mindestwirkung'], [-0.01, 0.01, 'trifft nicht zu; kein Zuwachs belegt, Mindestwirkung ausgeschlossen'], [-0.03, -0.01, 'trifft nicht zu; Quote sinkt']]) pruefeGleich(r(u, o), soll, `[${u}; ${o}]`);
  pruefeGleich(r(0.03, 0.05, 99), 'offen; nur 99 entscheidbare Fälle; Mindestwirkung belegt', 'unter der Mindestfallzahl'); pruefeListe(F.leseWirkung(100, null), {urteil: 'offen', zusatz: ['kein Intervall'], entscheidbar: 100}, 'ohne Intervall');
});

test('Frage 3: ein absichtlich umgedrehter Teil wird gefunden, in B und in C3, und nur er', () => {
  /* Steine tragen das Wissen, die Übertragung zieht mit einem festen Fehler je Kandidat dagegen, Freiheiten rauschen, Gefangene sind überall gleich, Benson ist null */
  const teile = k => { if (k.f === undefined) k.f = -5 * Math.round(2 * k.kg + 8 * k.R.normal()); return [40, 5 * Math.round(3 * k.kg), 3 * k.R.ganz(6), -3 * k.R.ganz(6), k.f, 0]; }, summe = t => t.reduce((a, b) => a + b, 0);
  const l = bereit(mitPaar(A.welt({n: 400, rollouts: 64, wert: k => { k.r = []; return summe(k.t = teile(k)); }, teile: k => k.t, roll: k => { const t = teile(k); k.r.push(t); return summe(t); }, rollTeile: (x, k) => k.r.shift()}))), Zi = T.ziehe(A.gruppenVon(l), ZIEHUNGEN), f = F.frage3(Zi, l);
  for (const m of ['B', 'C3']) {
    const u = urteile(f, `3 ${m}`), [gef, steine, , , ueber] = f[m]; pruefeListe(Object.entries(u).filter(([, x]) => x === 'trifft zu').map(([k]) => k), [`3 ${m} Übertragung`], `umgedrehter Teil in ${m}`); pruefeGleich(u[`3 ${m} Steine`], 'trifft nicht zu', 'Steine helfen'); pruefeListe([gef.paare, gef.entscheidbar, gef.allein.wert], [0, 0, 0.5], 'überall gleicher Teil');
    /* In C3 geht der Abzug durch den tanh, einzelne knappe Paare können dabei auch bei einem überall gleichen Teil kippen */
    pruefeNah(gef.differenz.wert, 0, m === 'B' ? 0 : 0.002, 'Differenz bei überall gleichem Teil'); pruefeGleich(u[`3 ${m} Gefangene`], 'offen', 'ohne entscheidbaren Fall');
    pruefe(steine.allein.wert > 0.9 && ueber.allein.wert < 0.3 && ueber.differenz.wert > 0.05, 'Vorbedingung: Größen');
  }
});

test('Frage 3: allein und ohne ihn, unabhängig nachgerechnet; in C3 vor dem tanh abgezogen', () => {
  const l = bereit(mitPaar(A.welt({n: 60, saat: 4, rollouts: 64}))), Zi = T.ziehe(A.gruppenVon(l), 40), f = F.frage3(Zi, l), q = w => mw(l.map(e => mw(e.paare.map(p => { const [a, b] = [w(e.kandidaten[p.gut]), w(e.kandidaten[p.schlecht])]; return a > b ? 1 : a < b ? 0 : 0.5; })))), roll = (k, t) => mw(je(64, i => Math.tanh((k.roll[i] - (t === null ? 0 : k.rollTeile[t][i])) / 200)));
  F.TEILE.forEach((_, t) => { const b = f.B[t], c = f.C3[t]; pruefeNah(b.allein.wert, q(k => k.teile[t]), 1e-9, 'B allein'); pruefeNah(b.ohne.wert, q(k => k.heute - k.teile[t]), 1e-9, 'B ohne ihn'); pruefeNah(b.differenz.wert, q(k => k.heute - k.teile[t]) - q(k => k.heute), 1e-9, 'B Differenz'); pruefeNah(c.allein.wert, q(k => mw(k.rollTeile[t])), 1e-9, 'C3 allein'); pruefeNah(c.ohne.wert, q(k => roll(k, t)), 1e-9, 'C3 ohne ihn'); pruefeNah(c.differenz.wert, q(k => roll(k, t)) - q(k => roll(k, null)), 1e-9, 'C3 Differenz');
    pruefeGleich(b.paare, l.reduce((s, e) => s + e.paare.filter(p => e.kandidaten[p.gut].teile[t] !== e.kandidaten[p.schlecht].teile[t]).length, 0), 'Paare mit Unterschied'); });
});

const frage4 = o => { const l = bereit(mitPaar(A.welt({rollouts: 64, ...o}))); return F.frage4(T.ziehe(A.gruppenVon(l), ZIEHUNGEN), l); };
test('Frage 4: Münzwurf hat J um null und bleibt offen', () => {
  const f = frage4({saat: 31, kg: k => 3 * k.lp + 5 * k.R.normal(), wert: k => 40 * k.R.normal()}); for (const m of ['B', 'C3']) { pruefeNah(f[m].J.wert, 0, 0.04, `J in ${m}`); pruefeGleich(f.aussagen[`4 ${m}`].urteil, 'offen', m); pruefe(f[m].genug && f[m].klassen >= 72, 'Vorbedingung: genug Klassen'); }
});
/* In beiden Welten liegt J gesichert über null, obwohl der Bewerter nur das Startgewicht kennt. Der passende Nachahmer erklärt es, die Aussage bleibt offen. */
const nurNachgeahmt = (f, welcher) => { for (const m of ['B', 'C3']) { const n = f[m].nachahmer.map(x => x.wert); pruefeGleich(f.aussagen[`4 ${m}`].urteil, 'offen', m); pruefe(f[m].J.ci[0] > 0.02 && Math.max(...n) === n[welcher] && n[welcher] > 0.02, `Vorbedingung in ${m}: J ${f[m].J.ci}, Nachahmer ${n}`); } };
test('Frage 4: wer dem Startgewicht nur nach Betrag folgt, bleibt offen', () => { nurNachgeahmt(frage4({saat: 33, streuung: 0.8, kg: k => 60 * k.start + 5 * k.R.normal(), wert: k => 400 * k.start + 30 * k.R.normal()}), 1); });
test('Frage 4: wer dem Startgewicht nur nach Rang folgt, bleibt offen', () => { nurNachgeahmt(frage4({saat: 33, kg: k => (k.rang <= 4 ? 9 : 0) + 5 * k.R.normal(), wert: k => (k.rang <= 4 ? 45 : 0) + 30 * k.R.normal()}), 2); });
test('Frage 4: eigenes Wissen trifft zu, gleichgerichtet; umgedrehtes Wissen trifft zu, umgekehrt', () => {
  const o = {saat: 34, kg: k => 3 * k.lp + 6 * k.R.normal()}, plus = frage4({...o, wert: k => 5 * k.kg + 25 * k.R.normal()}), minus = frage4({...o, wert: k => -5 * k.kg + 25 * k.R.normal()});
  for (const m of ['B', 'C3']) { pruefeListe(plus.aussagen[`4 ${m}`], {urteil: 'trifft zu', zusatz: ['gleichgerichtet']}, `eigenes Wissen in ${m}`); pruefeListe(minus.aussagen[`4 ${m}`], {urteil: 'trifft zu', zusatz: ['umgekehrt']}, `umgedrehtes Wissen in ${m}`); }
});

test('Frage 4: 80 Klassen aus Zeitpunkt, Herkunft und Verhältnis, Felder der Nachahmer ohne Blick auf KataGo, unabhängig nachgerechnet', () => {
  const l = bereit(mitPaar(A.welt({n: 160, saat: 12, rollouts: 64}))); l[0].kandidaten[1].start = l[0].start[1] = l[0].start[0]; const {paare, gleich} = F.paareMitStart(l, e => e.werte.B.heute); F.ordneEin(paare);
  pruefeGleich(gleich + paare.length, l.reduce((s, e) => s + e.paare.length, 0), 'jedes Paar gezählt'); pruefeGleich(gleich, l[0].paare.filter(p => p.gut + p.schlecht === 1).length, 'gleiches Startgewicht fällt weg');
  const zelle = p => 2 * [80, 120, 160, 200].indexOf(p.e.t) + (p.e.quelle === 's' ? 0 : 1), kleiner = (l2, f, p, k) => Math.floor(k * l2.filter(q => f(q) < f(p)).length / l2.length), v = p => p.hoch / p.tief;
  pruefe(paare.every(p => Math.floor(p.klasse / 10) === zelle(p)), 'Klassen trennen Zeitpunkt und Herkunft'); const jeZelle = je(8, z => paare.filter(p => zelle(p) === z)); pruefe(jeZelle.every(x => x.length > 100), 'Vorbedingung: alle acht Zellen');
  pruefe(paare.every(p => p.klasse % 10 === kleiner(jeZelle[zelle(p)], v, p, 10)), 'zehn gleich große Klassen je Zelle nach dem Verhältnis');
  const werte = f => paare.map(f).sort((a, b) => a - b), unter = (s, x) => { let a = 0, b = s.length; while (a < b) { const m = (a + b) >> 1; if (s[m] < x) a = m + 1; else b = m; } return a; }, klasse = (f, k) => { const s = werte(f); return p => Math.floor(k * unter(s, f(p)) / s.length); };
  const hoch = klasse(p => p.hoch, 10), tief = klasse(p => p.tief, 10), feld = [klasse(v, 100), p => `${hoch(p)}|${tief(p)}`, p => `${p.raenge}`];
  feld.forEach((f, i) => { const s = new Map(); for (const p of paare) { const x = s.get(f(p)) || [0, 0]; x[0] += p.folgt / l.find(e => e.id === p.e.id).paare.filter(q => l.find(e => e.id === p.e.id).start[q.gut] !== l.find(e => e.id === p.e.id).start[q.schlecht]).length; x[1] += p.gewicht; s.set(f(p), x); } pruefe(paare.every(p => Math.abs(p.nachahmer[i] - s.get(f(p))[0] / s.get(f(p))[1]) < 1e-9), `Folgequote des Nachahmers ${F.NACHAHMER[i]} hängt nur am Feld`); });
  for (const p of paare.filter(x => x.e.id !== l[0].id).slice(0, 200)) { const r = [p.hoch, p.tief].map(x => p.e.kandidaten.find(k => k.start === x).rang); pruefeGleich(p.raenge, r.join('/'), 'Ränge'); }
});

/* Paare direkt gebaut: je Klasse n Entscheidungen, abwechselnd richtig und falsch geordnet */
function klassenPaare(R, n = 24, gruppe = (k, i) => `s${(7 * k + i) % 60}`) { return je(80, k => je(n, i => ({e: {id: `${k}-${i}`}, gruppe: gruppe(k, i), richtig: i % 2 === 0, folgt: [0, 0.5, 1][R.ganz(3)], gewicht: 1 / (1 + R.ganz(5)), klasse: k, nachahmer: [R.z(), R.z(), R.z()]}))).flat(); }
/* Zweite Rechnung: J einer Ziehung, Klasse für Klasse */
function jotEinfach(paare, besetzt, gewicht, welcher) {
  const js = [];
  for (const k of besetzt) { const s = [[0, 0], [0, 0]]; for (const p of paare) if (p.klasse === k) { const g = p.gewicht * gewicht(p.gruppe), x = s[p.richtig ? 0 : 1]; x[0] += g * (welcher === 0 ? p.folgt : p.nachahmer[welcher - 1]); x[1] += g; } if (s[0][1] > 0 && s[1][1] > 0) js.push([k, s[0][0] / s[0][1] - s[1][0] / s[1][1]]); }
  return js;
}
test('Frage 4: J je Ziehung gleich einer einfachen zweiten Rechnung, leere Klassen fallen für Bewerter und Nachahmer weg', () => {
  const R = A.zufall(41), alle = klassenPaare(R);
  /* Klasse 5 hat nur 4 falsch geordnete Entscheidungen und ist unbesetzt. In 17 und 33 stammen die falschen aus einer einzigen Gruppe und fehlen in manchen Ziehungen. */
  const paare = alle.filter(p => p.klasse !== 5 || p.richtig || Number(p.e.id.slice(2)) < 8).map(p => [17, 33].includes(p.klasse) && !p.richtig ? {...p, gruppe: 's3'} : p), Zi = T.ziehe(A.gruppenVon(paare), 120), zellen = je(8, i => i), j = F.jotInKlassen(Zi, paare, zellen), besetzt = je(80, i => i).filter(k => k !== 5);
  pruefeListe(j.besetzt, besetzt, 'besetzte Klassen'); pruefeListe([j.unbesetzt, j.genug, j.masse.length], [[5], true, 4], 'unbesetzt');
  let leer = 0;
  j.masse.forEach((m, w) => { const o = jotEinfach(paare, besetzt, () => 1, w); pruefeGleich(o.length, 79, 'Vorbedingung'); pruefeNah(m.wert, mw(o.map(x => x[1])), 1e-9, `J ${w ? F.NACHAHMER[w - 1] : 'Bewerter'}: Mittel der besetzten Klassen`);
    pruefeReihe(m.ziehung, je(120, z => { const l = jotEinfach(paare, besetzt, g => oft(Zi, z, g), w); if (l.length < 79) leer++; return l.length >= 72 && zellen.every(c => l.filter(x => Math.floor(x[0] / 10) === c).length >= 8) ? mw(l.map(x => x[1])) : NaN; }), `J ${w ? F.NACHAHMER[w - 1] : 'Bewerter'} je Ziehung`); });
  pruefe(leer > 40, 'Vorbedingung: Ziehungen mit leeren Klassen kommen vor');
});

test('Frage 4: 72 besetzte Klassen und 8 je Zeitpunkt und Herkunft reichen, weniger nicht', () => {
  const alle = klassenPaare(A.zufall(42), 10), Zi = T.ziehe(A.gruppenVon(alle), 40), genug = (weg, zellen = je(8, i => i)) => F.jotInKlassen(Zi, alle.filter(p => !weg.includes(p.klasse)), zellen).genug;
  pruefeListe([genug([]), genug(je(8, i => 10 * i)), genug(je(9, i => i < 8 ? 10 * i : 1)), genug([0, 1]), genug([0, 1, 2])], [true, true, false, true, false], 'alle Zellen'); pruefeListe([genug([0], [0]), genug([0, 1], [0]), genug([0, 1, 10], [0, 1, 2]), genug([0, 1, 10, 20], [0, 1, 2])], [true, false, true, false], 'Teilgruppen: neun von zehn Klassen und je Zelle acht');
  pruefeListe(F.lese4(false, [0.1, 0.2], [0.1, 0.2]), {urteil: 'offen', zusatz: ['zu viele Klassen unbesetzt']}, 'Aussage 4'); pruefeListe(F.lese4(true, null, [0, 1]), {urteil: 'offen', zusatz: ['kein Intervall']}, 'ohne Intervall');
  const wenig = je(80, k => alle.filter(p => p.klasse === k && Number(p.e.id.split('-')[1]) < (k === 7 ? 9 : 10))).flat(); pruefeListe(F.besetzteKlassen(wenig), je(80, i => i).filter(k => k !== 7), 'fünf Entscheidungen je Seite'); const doppelt = wenig.concat(wenig.filter(p => p.klasse === 7 && !p.richtig).slice(0, 1).map(p => ({...p}))); pruefeGleich(F.besetzteKlassen(doppelt).includes(7), false, 'gezählt werden Entscheidungen, nicht Paare');
});

test('Frage 4: der größte Nachahmer wird in jeder Ziehung neu bestimmt', () => {
  const l = bereit(mitPaar(A.welt({saat: 36, rollouts: 64, kg: k => 3 * k.lp + 6 * k.R.normal(), wert: k => 20 * k.lp + 25 * k.R.normal()}))), Zi = T.ziehe(A.gruppenVon(l), ZIEHUNGEN), f = F.frage4(Zi, l).B, {paare} = F.paareMitStart(l, e => e.werte.B.heute); F.ordneEin(paare);
  const w = F.jotInKlassen(Zi, paare, je(8, i => i)).masse.map(m => m.ziehung), einmal = m => T.intervall(Float64Array.from(w[0], (x, z) => x - m(w.slice(1).map(n => n[z])))).ci, groesster = new Set(je(ZIEHUNGEN, z => { const n = [0, w[1][z], w[2][z], w[3][z]]; return n.indexOf(Math.max(...n)); })); pruefe(groesster.size > 1, 'Vorbedingung: der größte wechselt');
  pruefeListe(f.plus.ci, einmal(n => Math.max(0, ...n)), 'D⁺ je Ziehung'); pruefeListe(f.minus.ci, einmal(n => Math.min(0, ...n)), 'D⁻ je Ziehung'); for (const i of [0, 1, 2]) pruefe(einmal(n => Math.max(0, n[i]))[0] !== f.plus.ci[0], 'Vorbedingung: ein fester Nachahmer ergäbe etwas anderes');
});

/* Suche an künstlichen Entscheidungen: Zug und Favorit unter den Kandidaten, wie der Bericht sie vergleicht */
const vergleichAus = zugVon => e => { const k = e.kandidaten, zug = zugVon(k), {favorit, abweichung} = P.vergleicheFavorit(k.map((c, i) => [i, c.start]), zug); return {gruppe: e.gruppe, quelle: e.quelle, t: e.t, amZug: e.amZug, menge: Number(e.id.slice(1)) % 3 ? 'C1' : 'B', abweichung, unterschied: abweichung ? k[zug].kg - k[favorit].kg : null}; };
const bester = k => k.reduce((b, c, i) => c.kg > k[b].kg ? i : b, 0), schlechtester = k => k.reduce((b, c, i) => c.kg < k[b].kg ? i : b, 0);
test('Frage 5: folgt die Suche KataGo, treffen 5a und 5b zu; widerspricht sie, beide nicht; bessert sie nur den Zug, dann 5a allein', () => {
  const rang = dreh => (k, alle) => dreh * alle.filter(x => x.kg < k.kg).length, lauf = (besuche, zug) => { const e = A.welt({saat: 51, rollouts: 64, besuche}), l = bereit(mitPaar(e)), v = e.map(vergleichAus(zug)), Zi = T.ziehe(A.gruppenVon(e), ZIEHUNGEN); return [F.frage5a(Zi, v).aussagen['5a'].urteil, F.frage5b(Zi, l).aussagen['5b'].urteil]; };
  pruefeListe(lauf(rang(1), bester), ['trifft zu', 'trifft zu'], 'folgt KataGo'); pruefeListe(lauf(rang(-1), schlechtester), ['trifft nicht zu', 'trifft nicht zu'], 'widerspricht KataGo'); pruefeListe(lauf(rang(-1), bester), ['trifft zu', 'trifft nicht zu'], 'verbessert nur den Zug');
});

test('Frage 5b: umgedreht heißt mehr Besuche bei kleinerem Startgewicht, Gleichstände zählen nicht, jede Entscheidung gleich viel', () => {
  const l = bereit([bau(1, [{start: 0.4, besuche: 1, kg: 10}, {start: 0.3, besuche: 5, kg: 20}, {start: 0.2, besuche: 5, kg: 15}, {start: 0.1, besuche: 9, kg: 0}, {start: 0.1, besuche: 2, kg: 30}]), bau(2, [{start: 0.4, besuche: 1, kg: 10}, {start: 0.3, besuche: 5, kg: 0}]), bau(3, [{start: 0.4, besuche: 9, kg: 10}, {start: 0.3, besuche: 5, kg: 0}])]);
  /* Entscheidung 1: 0–1, 0–2 und 0–4 zu Recht umgedreht, 0–3, 1–3 und 2–3 zu Unrecht; 1–2 hat gleiche Besuche, 3–4 gleiches Startgewicht */
  pruefeListe(l.map(e => F.umgedreht(e).length), [6, 1, 0], 'umgedrehte Paare'); const f = F.frage5b(T.ziehe(A.gruppenVon(l), 40), l); pruefeListe([f.paare, f.entscheidungen, f.anteil.wert], [7, 2, 0.25], 'KataGo gibt den Besuchen recht');
  const m = bereit([bau(4, [{start: 0.4, besuche: 1, kg: 0}, {start: 0.3, besuche: 5, kg: 9}])]); pruefeGleich(F.frage5b(T.ziehe(['s4'], 40), m).anteil.wert, 1, 'mehr Besuche beim besseren Kandidaten');
});

/* Vergleiche für 5a: je Eintrag n Fälle mit festem Unterschied, reihum auf Mengen, Herkunft, Farben und Zeitpunkte verteilt */
let _nr = 0; const fall = (rest, unterschied) => ({gruppe: `s${_nr++}`, quelle: 's', t: 120, amZug: 1, menge: 'B', abweichung: unterschied !== undefined, unterschied: unterschied === undefined ? null : unterschied, ...rest});
const MISCHUNG = je(16, i => ({menge: i & 1 ? 'B' : 'C1', quelle: i & 2 ? 's' : 'g', amZug: i & 4 ? 1 : 2, t: i & 8 ? 160 : 240})), gemischt = (n, u, passt = () => true) => { const m = MISCHUNG.filter(passt); return je(n, i => fall({...m[i % m.length], ...(m[i % m.length].quelle === 's' ? {} : {gruppe: `a${i % 60}`})}, u(i))); };
const frage5a = (l, n = ZIEHUNGEN) => F.frage5a(T.ziehe(A.gruppenVon(l), n), l);
test('Frage 5a: 99 entscheidbare Fälle bleiben offen, 100 ergeben ein Urteil; ähnliche zählen nicht dazu', () => {
  const rest = [...gemischt(200, i => i % 2 ? 1.99 : -1.99), ...gemischt(40, () => undefined)], a = frage5a([...gemischt(99, () => 2), ...rest]), b = frage5a([...gemischt(100, () => 2), ...rest]); pruefeGleich(a.auswertungen.gesamt.entscheidbar, 99, 'entscheidbar sind nur besser und schlechter');
  pruefeListe([a.aussagen['5a'].urteil, a.aussagen['5a'].zusatz[0], b.aussagen['5a'].urteil], ['offen', 'nur 99 entscheidbare Fälle', 'trifft zu'], 'Grenze'); const g = b.auswertungen.gesamt; pruefeListe([g.entscheidungen, g.abweichungen, g.besser, g.aehnlich, g.schlechter, g.anteil.wert], [340, 300, 100, 200, 0, 1], 'Zählung'); pruefeGleich(frage5a(gemischt(100, () => -2)).aussagen['5a'].urteil, 'trifft nicht zu', 'ab −2 schlechter');
});

/* Die acht Teile aus §4, hier eigenständig aufgeschrieben: Aus dem Werkzeug übernommen, fiele ein falscher Teil nicht auf */
const ACHT = [['B', x => x.menge === 'B', 'zusätzliches C1', x => x.menge === 'C1'], ['Selbstspiel', x => x.quelle === 's', 'Archiv', x => x.quelle !== 's'], ['Schwarz am Zug', x => x.amZug === 1, 'Weiß am Zug', x => x.amZug === 2], ['bis Zeitpunkt 200', x => x.t <= 200, 'ab Zeitpunkt 240', x => x.t >= 240]];
test('Frage 5a: jeder der acht Teile kann ein Veto einlegen, 19 Fälle reichen dafür nicht', () => {
  pruefeListe(frage5a(gemischt(160, () => 5)).teile.map(x => [x.name, x.entscheidbar]), ACHT.flatMap(([a, , b]) => [[a, 80], [b, 80]]), 'acht Teile');
  for (const [i, [a, inA, b, inB]] of ACHT.entries()) for (const [name, drin] of [[a, inA], [b, inB]]) {
    const f = frage5a([...gemischt(240, () => 5), ...gemischt(24, () => -5, drin)].concat(gemischt(0, () => 5))), l = [...gemischt(320, () => 5, x => !drin(x)), ...gemischt(32, () => -5, drin)], v = frage5a(l); pruefeListe(v.aussagen['5a'].zusatz, [`uneinheitlich: ${name}`], `Veto von ${name}`); pruefeGleich(v.aussagen['5a'].urteil, 'offen', name); pruefeGleich(f.aussagen['5a'].urteil, 'trifft zu', `ohne Veto (Aufteilung ${i + 1})`);
  }
  /* Hilft bis Zeitpunkt 200, schadet ab 240 */
  const spaet = n => frage5a([...gemischt(300, () => 5, x => x.t <= 200), ...gemischt(n, () => -5, x => x.t >= 240)]).aussagen['5a']; pruefeListe(spaet(20), {urteil: 'offen', zusatz: ['uneinheitlich: ab Zeitpunkt 240'], entscheidbar: 320}, '20 Fälle'); pruefeListe(spaet(19), {urteil: 'trifft zu', zusatz: ['nicht geprüft: ab Zeitpunkt 240 (19)'], entscheidbar: 319}, '19 Fälle');
  const dreh = frage5a([...gemischt(300, () => -5, x => x.t <= 200), ...gemischt(40, () => 5, x => x.t >= 240)]).aussagen['5a']; pruefeListe([dreh.urteil, dreh.zusatz], ['offen', ['uneinheitlich: ab Zeitpunkt 240']], 'auch gegen „trifft nicht zu“');
});

test('Frage 5a: ein Teil mit 20 Fällen ohne Intervall ist ein Veto, nicht prüfbar', () => {
  /* Alle späten Fälle stammen aus einer Gruppe, sie fehlt in über einem Drittel der Ziehungen */
  const l = n => [...gemischt(300, () => 5, x => x.t <= 200), ...je(n, () => fall({gruppe: 's-spät', t: 240, menge: 'C1', amZug: 2}, 5))], a = frage5a(l(20)), t = a.teile[7]; pruefeListe([t.name, t.entscheidbar, t.anteil.wert, t.anteil.ci], ['ab Zeitpunkt 240', 20, 1, null], 'Teil ohne Intervall'); pruefeListe(a.aussagen['5a'], {urteil: 'offen', zusatz: [`nicht prüfbar: ab Zeitpunkt 240 (${t.anteil.ungueltig} ungültige Ziehungen)`], entscheidbar: 320}, 'ein fehlendes Intervall ist keine Zustimmung'); pruefe(t.anteil.ungueltig > 100, 'Vorbedingung');
  pruefeListe(frage5a(l(19)).aussagen['5a'].urteil, 'trifft zu', '19 Fälle'); pruefeListe([F.einwand(19, null, [0.6, 0.8]), F.einwand(20, null, [0.6, 0.8]), F.einwand(20, [0.1, 0.49], [0.6, 0.8]), F.einwand(20, [0.1, 0.5], [0.6, 0.8]), F.einwand(20, [0.1, 0.3], [0.4, 0.6]), F.einwand(20, [0.6, 0.7], [0.2, 0.4])], ['nicht geprüft', 'nicht prüfbar', 'uneinheitlich', 'kein Einwand', 'kein Einwand', 'uneinheitlich'], 'Tabelle aus §4');
  const beide = frage5a([...gemischt(600, () => 5, x => x.t <= 200 && x.quelle === 's'), ...l(20).slice(300), ...gemischt(80, () => -5, x => x.t <= 200 && x.quelle !== 's')]).aussagen['5a']; pruefe(beide.zusatz.length === 2 && beide.zusatz[0] === 'uneinheitlich: Archiv' && beide.zusatz[1].startsWith('nicht prüfbar: ab Zeitpunkt 240'), `alle Vetos genannt: ${beide.zusatz}`);
});

test('Frage 5a: der Unterschied zweier Teile ist nur beschreibend, weder Veto noch eigene Aussage', () => {
  const f = frage5a([...gemischt(300, i => i % 20 ? 5 : -5, x => x.t <= 200), ...gemischt(200, i => i % 10 < 7 ? 5 : -5, x => x.t >= 240)]), d = f.unterschiede[3]; pruefe(d.name === 'bis Zeitpunkt 200 − ab Zeitpunkt 240' && d.differenz.ci[0] > 0, `Vorbedingung: gesicherter Unterschied: ${JSON.stringify(d)}`); pruefeNah(d.differenz.wert, 0.25, 1e-9, 'Unterschied');
  pruefeListe(f.aussagen, {'5a': {urteil: 'trifft zu', zusatz: [], entscheidbar: 500}}, 'kein Veto und keine weitere Aussage'); const w = frage5a([...gemischt(300, () => 5, x => x.t <= 200), ...gemischt(19, () => 5, x => x.t >= 240)]).unterschiede[3]; pruefeListe([w.n, w.differenz], [[300, 19], null], 'unter 20 Fällen nur die Anzahl');
});

test('Frage 5a: B und C1 benutzen dieselben Ziehungen', () => {
  /* Jede Gruppe steckt in B und C1 mit gleich vielen und gleichen Fällen: In jeder gemeinsamen Ziehung ist der Unterschied genau null */
  const l = je(120, g => ['B', 'C1'].flatMap(menge => je(1 + g % 3, i => ({gruppe: g % 2 ? `s${g}` : `a${g}`, quelle: g % 2 ? 's' : 'g', t: [120, 160, 200][g % 3], amZug: 1 + g % 2, menge, abweichung: true, unterschied: (g * 7 + i) % 5 < 3 ? 4 : -4})))).flat(), f = frage5a(l);
  pruefeListe(f.unterschiede[0].differenz.ci, [0, 0], 'Unterschied B − C1'); pruefeListe([f.gemeinsam.differenz.wert, ...f.gemeinsam.differenz.ci], [0, 0, 0], 'an den gemeinsamen Zeitpunkten'); pruefe(f.unterschiede[1].differenz.ci[1] - f.unterschiede[1].differenz.ci[0] > 0.1, 'Vorbedingung: die Ziehungen streuen');
});

test('Frage 5a: drei Auswertungen mit Anteil, Mittel und Median, gegenläufig wird gemeldet; gemeinsame Zeitpunkte gleich gewichtet', () => {
  const v = A.vergleiche({saat: 8, art: (f, R) => R.z() < 0.7 ? 'gleich' : R.z() < 0.05 ? null : R.z() < 0.7 ? 2 + 2 * R.z() : -25 * R.z()}), f = F.frage5a(T.ziehe(A.gruppenVon(v), 100), v), a = f.auswertungen; pruefeListe(Object.keys(a), ['B', 'zusätzliches C1', 'gesamt'], 'Auswertungen');
  for (const [name, passt] of [['B', x => x.menge === 'B'], ['zusätzliches C1', x => x.menge === 'C1'], ['gesamt', () => true]]) {
    const l = v.filter(passt), u = l.filter(x => x.abweichung && x.unterschied !== null).map(x => x.unterschied).sort((x, y) => x - y), b = u.filter(x => x >= 2).length, s = u.filter(x => x <= -2).length, g = a[name]; pruefeListe([g.entscheidungen, g.abweichungen, g.ohneUrteil, g.besser, g.aehnlich, g.schlechter, g.entscheidbar], [l.length, l.filter(x => x.abweichung).length, l.filter(x => x.abweichung && x.unterschied === null).length, b, u.length - b - s, s, b + s], name);
    pruefeNah(g.anteil.wert, b / (b + s), 1e-12, 'Anteil'); pruefeNah(g.mittel.wert, mw(u), 1e-9, 'Mittel über alle Abweichungen'); pruefeNah(g.median.wert, (u[Math.floor((u.length - 1) / 2)] + u[Math.floor(u.length / 2)]) / 2, 1e-12, 'Median'); pruefeGleich(g.gegenlaeufig, (b / (b + s) > 0.5) !== (mw(u) > 0), 'gegenläufig'); pruefe(g.ohneUrteil > 0, 'Vorbedingung');
  }
  pruefe(a.gesamt.gegenlaeufig, 'Vorbedingung: viele kleine Gewinne, wenige große Verluste'); const q = l => { const u = l.filter(x => x.abweichung && x.unterschied !== null && Math.abs(x.unterschied) >= 2); return u.filter(x => x.unterschied > 0).length / u.length; }, gem = m => (q(v.filter(x => x.menge === m && x.quelle === 's' && [120, 160, 200].includes(x.t))) + q(v.filter(x => x.menge === m && x.quelle !== 's' && [80, 120, 160, 200].includes(x.t)))) / 2;
  pruefeNah(f.gemeinsam.differenz.wert, gem('B') - gem('C1'), 1e-12, 'gemeinsame Zeitpunkte');
});

test('Ein Bewerter gleich KataGo trifft überall 100 %, und es gibt genau 21 Aussagen', () => {
  const e = A.welt({n: 400, saat: 61, wert: k => k.kg, roll: k => 10 * k.kg, besuche: (k, alle) => alle.filter(x => x.kg < k.kg).length}), l = mitPaar(e), s = A.lagen({n: 1500, wert: () => 0}).map(x => ({...x, heute: x.kg})), v = e.map(vergleichAus(bester)), a = F.werteAus({entscheidungen: l, lagen: s, vergleiche: v, gruppen: A.gruppenVon(e, s)}, 60);
  for (const m of ['B', 'C3']) { pruefeGleich(a.gesamt.heute[m].wert, 1, `Grundmaß ${m}`); for (const k of a.frage1[m]) if (k.heute.wert !== null) pruefeGleich(k.heute.wert, 1, k.klasse); pruefeListe([a.frage4[m].r.wert, a.frage4[m].w.wert], [1, 1], 'r und w'); pruefeNah(a.frage4[m].J.wert, 1, 1e-9, 'J'); pruefeListe(a.aussagen[`4 ${m}`], {urteil: 'trifft zu', zusatz: ['gleichgerichtet']}, `4 ${m}`); }
  pruefe(a.frage2.kurve.every(k => k.wert === 1) && a.frage2.gleichheit.wert === 1, 'Kurve und Gleichheit'); const k = a.frage1.stellungen.filter(x => x.genug); pruefe(k.length >= 3 && k.every(x => x.zug.wert === 1 && x.stellung.wert === 1), 'Zug- und Stellungspaare'); pruefeListe([a.frage5a.auswertungen.gesamt.anteil.wert, a.frage5b.anteil.wert], [1, 1], '5a und 5b'); pruefe(a.gesamt.start.wert > 0.5 && a.gesamt.start.wert < 0.9, 'Startgewicht nicht');
  pruefeListe(Object.keys(a.aussagen), Object.keys(B.AUSSAGEN), 'Aussagen, wie der Bericht sie nennt'); pruefeGleich(Object.keys(a.aussagen).length, 21, 'Zahl der Aussagen'); pruefeListe(a.aufschluesselung.paare.map(x => x.name), ['Zeitpunkt 80', 'Zeitpunkt 120', 'Zeitpunkt 160', 'Zeitpunkt 200', 'Selbstspiel', 'gegen GNU Go', 'gegen Fuego'], 'Aufschlüsselung'); pruefeListe(a.aufschluesselung.fuenfA.map(x => x.name).slice(0, 7), [80, 100, 120, 160, 200, 240, 280].map(t => `Zeitpunkt ${t}`), 'Aufschlüsselung 5a');
  const wenig = F.werteAus({entscheidungen: l.filter((x, i) => x.quelle !== 'f' || i < 60), lagen: s, vergleiche: v, gruppen: A.gruppenVon(e, s)}, 40).aufschluesselung.paare[6]; pruefe(wenig.B.zuWenige === true && wenig.B.wert === undefined && wenig.B.n < 20 && wenig.B.n > 0, `unter 20 Fällen nur die Anzahl: ${JSON.stringify(wenig.B)}`);
});

/* ── 5. Bericht ─────────────────────────────────────────────────────────── */
const optionen = o => ({commit: A.COMMIT, werkzeug: A.WERKZEUG, konfig: A.LAUF, soll: {}, mitPaar: klein().mitPaar, ...o});
/* aendere(lauf, pruefung2) verändert eine Kopie der gültigen künstlichen Daten */
function werte(aendere = null, extra = {}) { const k = klein(), lauf = structuredClone(k.lauf), p2 = structuredClone(k.pruefung2); if (aendere) aendere(lauf, p2); return B.auswerten(k.m, extra.rechner || A.RECHNER, p2, lauf, optionen(extra.o)); }
let _gueltig = null; const gueltig = () => _gueltig || (_gueltig = werte());

test('Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten', () => {
  const {m, lauf, pruefung2} = klein(), a = gueltig(); pruefeListe([a.gueltig, a.gruende], [true, []], 'gültig'); const stelle = new Map([...m.entscheidungen, ...klein().plan.zusatz].map(s => [s.id, s])), alt2 = new Map(pruefung2.zeilen.map(z => [`${z.art} ${z.id}`, z]));
  /* KataGos Vorsprung nach einem Zug aus Sicht der ziehenden Seite, direkt aus Brett und Attrappe */
  const kg = (z, feld) => { const s = stelle.get(z.id), st = M.hole(m, s), sp = new M.Spiel(st.brett, st.gefangen); sp.setze(feld, s.amZug); return vz(s.amZug) * require('./bewertung-messlatte-attrappe.js').vorsprung(sp.brett, 3 - s.amZug); };
  const b = lauf.zeilen.filter(z => z.art === 'B').map(z => { const s = stelle.get(z.id), st = M.hole(m, s); return {z, kand: z.kandidaten.map(k => { const sp = new M.Spiel(st.brett, st.gefangen); sp.setze(k.feld, s.amZug); return {feld: k.feld, kg: kg(z, k.feld), start: k.startgewicht, B: A.RECHNER.zerlege(sp.brett, sp.gefangen, s.amZug).heute, C3: mw(k.heute.slice(0, 64).map(x => Math.tanh(x / 200))), n: z.wurzelkind.filter(x => x === k.feld).length}; })}; });
  const paare = l => l.flatMap((x, i) => l.slice(i + 1).map(y => [x, y])).filter(([x, y]) => Math.abs(x.kg - y.kg) >= 2).map(([x, y]) => x.kg > y.kg ? [x, y] : [y, x]), quote = (l, f) => mw(l.map(([x, y]) => f(x) > f(y) ? 1 : f(x) === f(y) ? 0.5 : 0)), mit = b.filter(e => paare(e.kand).length);
  for (const [name, ist, f] of [['B', a.gesamt.heute.B, k => k.B], ['C3', a.gesamt.heute.C3, k => k.C3], ['Startgewicht', a.gesamt.start, k => k.start]]) pruefeNah(ist.wert, mw(mit.map(e => quote(paare(e.kand), f))), 1e-9, `Grundmaß ${name}`);
  for (const [name, art] of [['B', 'B'], ['zusätzliches C1', 'C1']]) {
    const l = lauf.zeilen.filter(z => z.art === art), u = l.flatMap(z => { const g = Math.max(...z.kinder.map(k => k[1])); return z.kinder.find(k => k[0] === z.zug)[1] === g ? [] : [kg(z, z.zug) - kg(z, z.kinder.find(k => k[1] === g)[0])]; }), x = a.frage5a.auswertungen[name];
    pruefeListe([x.entscheidungen, x.abweichungen, x.besser, x.schlechter], [l.length, u.length, u.filter(d => d >= 2).length, u.filter(d => d <= -2).length], `5a ${name}`); pruefeNah(x.mittel.wert, mw(u), 1e-9, `5a ${name}, Mittel`);
  }
  const um = mit.map(e => paare(e.kand).filter(([x, y]) => (x.start - y.start) * (x.n - y.n) < 0)).filter(l => l.length); pruefeListe([a.frage5b.paare, a.frage5b.entscheidungen], [um.flat().length, um.length], '5b nur aus den gelosten Kandidaten'); pruefeNah(a.frage5b.anteil.wert, mw(um.map(l => mw(l.map(([x, y]) => x.n > y.n ? 1 : 0)))), 1e-9, '5b Anteil');
  /* Ausgangsstellungen für 1b, beide Größen aus Sicht von Schwarz */
  const s = m.lagen.filter(x => !alt2.get(`C1 ${x.id}`).ohneSuche).map(x => { const st = M.hole(m, x); return {...x, t: (x.quelle === 's' ? M.ZEIT_SELBST : M.ZEIT_ARCHIV)[x.zeit], kg: require('./bewertung-messlatte-attrappe.js').vorsprung(st.brett, st.amZug), w: A.RECHNER.zerlege(st.brett, st.gefangen, 1).heute}; }); let gezaehlt = 0;
  a.frage1.stellungen[4].zellen.concat(a.frage1.stellungen[0].zellen).forEach((c, i) => { const selbst = i % 6 < 3, t = [120, 160, 200][i % 3], l = s.filter(x => (x.quelle === 's') === selbst && x.t === t), p = l.flatMap((x, j) => l.slice(j + 1).map(y => [x, y])).filter(([x, y]) => x.schicht === y.schicht && x.gruppe !== y.gruppe && (i < 6 ? Math.abs(x.kg - y.kg) >= 10 : Math.abs(x.kg - y.kg) >= 2 && Math.abs(x.kg - y.kg) < 5)); gezaehlt += p.length;
    pruefeListe([c.stellung.n, c.stellungen], [p.length, new Set(p.flat().map(x => x.id)).size], `1b ${c.name}`); if (p.length) pruefeNah(c.stellung.wert, mw(p.map(([x, y]) => (x.kg - y.kg) * (x.w - y.w) > 0 ? 1 : x.w === y.w ? 0.5 : 0)), 1e-9, `1b ${c.name}`); }); pruefe(gezaehlt > 10, 'Vorbedingung: Stellungspaare kommen vor');
});

test('Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten', () => {
  const {m, lauf, pruefung2} = klein(), echt = F.werteAus, vorsprung = require('./bewertung-messlatte-attrappe.js').vorsprung; let ist = null; F.werteAus = (x, n) => { ist = structuredClone(x); return echt(x, n); }; try { pruefe(werte().gueltig, 'gültig'); } finally { F.werteAus = echt; }
  const zeile = new Map(lauf.zeilen.map(z => [`${z.art} ${z.id}`, z])), ohne = new Set(pruefung2.zeilen.filter(z => z.ohneSuche).map(z => z.id)), inB = new Set(m.entscheidungen.map(s => s.id)), soll = {entscheidungen: [], lagen: [], vergleiche: [], gruppen: []};
  const nach = (st, feld) => { const sp = new M.Spiel(st.brett, st.gefangen); sp.setze(feld, st.amZug); return sp; }, kg = (st, feld) => vz(st.amZug) * vorsprung(nach(st, feld).brett, 3 - st.amZug);
  const vergleich = (s, id, t, st, z, menge) => { const g = f => z.kinder.find(k => k[0] === f)[1], hoch = Math.max(...z.kinder.map(k => k[1])), ab = g(z.zug) < hoch; soll.vergleiche.push({id, gruppe: s.gruppe, quelle: s.quelle, t, amZug: st.amZug, menge, abweichung: ab, unterschied: ab ? kg(st, z.zug) - kg(st, z.kinder.find(k => k[1] === hoch)[0]) : null}); };
  for (const s of m.entscheidungen) {
    const st = M.hole(m, s), z = zeile.get(`B ${s.id}`), t = M.ZEIT_ZUG[s.zeit]; vergleich(s, s.id, t, st, z, 'B');
    const kandidaten = z.kandidaten.map(k => { const j = z.kinder.findIndex(x => x[0] === k.feld), g = z.kinder[j][1], sp = nach(st, k.feld), w = A.RECHNER.zerlege(sp.brett, sp.gefangen, st.amZug); return {kg: kg(st, k.feld), start: g, rang: 1 + z.kinder.filter((x, i) => x[1] > g || x[1] === g && i < j).length, besuche: z.wurzelkind.filter(x => x === k.feld).length, heute: w.heute, teile: w.teile, roll: k.heute, rollTeile: k.teile}; });
    if (kandidaten.some(a => kandidaten.some(b => Math.abs(a.kg - b.kg) >= 2))) soll.entscheidungen.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle, t, amZug: st.amZug, kandidaten});
  }
  for (const s of m.lagen) {
    if (ohne.has(s.id)) continue;
    const st = M.hole(m, s), t = (s.quelle === 's' ? M.ZEIT_SELBST : M.ZEIT_ARCHIV)[s.zeit], id = `${s.partie}-${s.halbzug + (s.quelle !== 's' && s.ki === 2 ? 1 : 0)}`; soll.lagen.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle, t, schicht: s.schicht, kg: vorsprung(st.brett, st.amZug), heute: A.RECHNER.zerlege(st.brett, st.gefangen, 1).heute});
    if (!inB.has(id)) vergleich(s, id, t, M.hole(m, {...s, id, halbzug: Number(id.slice(s.partie.length + 1)), amZug: s.quelle === 's' ? s.amZug : s.ki}), zeile.get(`C1 ${id}`), 'C1');
  }
  soll.gruppen = [...new Set([...soll.vergleiche, ...soll.lagen].map(x => x.gruppe))].sort(); pruefeListe(ist.gruppen, soll.gruppen, 'gruppen'); pruefeListe(Object.keys(ist).sort(), Object.keys(soll).sort(), 'Eingaben');
  const nachId = l => Object.fromEntries(l.map(x => [x.id, x])); for (const k of ['entscheidungen', 'lagen', 'vergleiche']) { pruefeGleich(ist[k].length, soll[k].length, `${k}: Zahl`); pruefeFelder(nachId(ist[k]), nachId(soll[k]), k); }
  const viele = f => new Set(soll.vergleiche.map(f)).size > 1; pruefe(['quelle', 't', 'amZug', 'menge', 'abweichung', 'gruppe'].every(f => viele(x => x[f])) && new Set(soll.entscheidungen.map(x => x.t)).size === 4 && new Set(soll.entscheidungen.map(x => x.quelle)).size === 3, 'Vorbedingung: jedes Feld kommt verschieden vor');
});

test('Berichtstext: jede Aussage, jede Stufe, Intervalle mit Zahl der ungültigen Ziehungen, nichts Unlesbares', () => {
  const a = gueltig(), t = B.bericht(a), abschnitt = n => t.split('\n## ').find(x => x.startsWith(n)); pruefe(!/NaN|undefined|null|Infinity|\[object/.test(t), `unlesbar: ${(/.{0,60}(NaN|undefined|null|Infinity|\[object).{0,30}/.exec(t) || [])[0]}`); pruefe(t.includes('**Gültig**') && t.includes('**Explorativ.**') && t.includes('21 Einzelaussagen'), 'Kopf');
  for (const [k, x] of Object.entries(B.AUSSAGEN)) pruefe(abschnitt('Aussagen').includes(`| ${k} | ${x} | ${a.aussagen[k].urteil} |`), `Aussage ${k}`); for (const n of F.STUFEN) pruefe(abschnitt('Frage 2').includes(`\n| ${n} | `), `Stufe ${n}`); for (const x of F.TEILE) pruefeGleich(abschnitt('Frage 3').split(`\n| ${x} | `).length, 3, x);
  for (const [n, w] of [['B − zusätzliches C1 |', 'Frage 5a'], ['an den gemeinsamen Zeitpunkten', 'Frage 5a'], ['nicht geprüft', 'Frage 5a'], ['Eigenes Wissen beweist es nicht', 'Frage 4'], ['J des Nachahmers „Kandidatenrang“', 'Frage 4'], ['Quoten in Prozent', 'Zugpaar']]) pruefe((w === 'Zugpaar' ? t : abschnitt(w)).includes(n), n); for (const [n, x] of Object.entries(a.frage5a.auswertungen)) pruefeGleich(t.includes(`**Achtung, ${n}:** Anteil und Mittel zeigen in verschiedene Richtungen`), x.gegenlaeufig, `gegenläufig nur, wenn es so ist: ${n}`);
  pruefe((t.match(/ungültig \d+/g) || []).length > 60, 'Zahl der ungültigen Ziehungen'); pruefe(JSON.parse(JSON.stringify(a)).frage2.kurve.every((k, i) => k.rollouts === F.STUFEN[i]), 'Stufen im Ergebnis');
});

/* Jede Zeile verletzt genau eine Bedingung aus §6 (oder die Vollständigkeit) an sonst gültigen Daten */
const b0 = l => l.zeilen.find(z => z.art === 'B'), roll = (l, i = 0) => b0(l).kandidaten[i], neuB = (l, art) => l.zeilen.find(z => z.art === art && z.neu), erstes = o => Object.values(o)[0], versch = l => l.zeilen.find(z => z.id === l.original[0].id), unv = l => l.zeilen.find(z => z.art === 'C1' && !l.original.some(o => o.id === z.id)), fremd = (l, feld) => { const w = l.kinder.find(k => k[0] !== l[feld])[0]; return w; };
/* Verfälschungen der Wurzelliste, die für sich genommen glaubwürdig aussehen: Die Summe bleibt 1, Zug und unveränderte Engine stimmen überein */
const erste = z => z.kinder.find(k => k[0] === z.wurzelkind[0]), andere = z => z.kinder.find(k => k[0] !== z.wurzelkind[0] && k[1] < erste(z)[1]), tausche = (a, b) => { [a[1], b[1]] = [b[1], a[1]]; };
const spaeter = z => { const s = z.kinder[z.kinder.length - 1][0], zug = z.kinder.find(k => k[0] !== s && k[0] !== z.wurzelkind[0])[0], rest = s === z.wurzelkind[0] ? null : z.wurzelkind[0]; if (rest === null) throw new Error('Vorbedingung: letztes Kind ist das erste besuchte'); z.wurzelkind = [rest, rest, ...je(59, () => zug), ...je(59, () => s)]; return [zug, s]; };
const beide = (l, zug) => { versch(l).zug = l.original[0].zug = zug; };
/* Wie im Lauf: KataGo wird erst nach der Suche gefragt, also zur verfälschten Zeile. Sonst schlüge Regel 8 an und verdeckte, ob Regel 7 es tut. */
function frageNeu(z) {
  const {m, plan} = klein(), s = [...plan.B, ...plan.zusatz].find(x => x.id === z.id), st = M.hole(m, s), l = P.fehlendeUrteile(z); delete z.neu;
  if (l.length) z.neu = Object.fromEntries(l.map(f => { const frage = L.frageKandidat(s.id, st, f); return [f, {frage, antwort: require('./bewertung-messlatte-attrappe.js').katagoAntwort(frage)}]; }));
}
const VERLETZT = [
  ['Regel 1: Stand', l => { l.metas[1].stand = 'f'.repeat(40); }, /^Regel 1: Teil 1: stand ist/], ['Regel 1: Werkzeug-Kopie', l => { l.metas[0].werkzeug = 'x'; }, /^Regel 1: Teil 0: werkzeug ist/], ['Regel 1: index.html', l => { l.metas[0].index = 'x'; }, /^Regel 1: Teil 0: index ist/], ['Regel 1: Commit', l => { l.metas[0].commit = 'x'; }, /^Regel 1: Teil 0: commit ist/],
  ['Regel 2: eine Zahl aus §3', null, /^Regel 2: B: Entscheidungen: 28 statt 29$/, {o: {soll: {'B: Entscheidungen': 29}}}], ['Regel 2: Entscheidungen mit Paar', null, /^Regel 2: 28 statt 27 Entscheidungen mit Paar$/, {o: {mitPaar: 27}}], ['Regel 2: gespeicherte Entscheidung fehlt', (l, p) => { p.zeilen.splice(p.zeilen.findIndex(z => z.art === 'B'), 1); }, /^Regel 2: B \S+ fehlt in den Rohdaten aus Prüfung 2$/],
  ['Regel 2: gespeichertes Urteil fehlt', (l, p) => { const z = p.zeilen.find(x => x.art === 'B'), k = Object.values(z.katago)[0]; k.antwort = {id: k.antwort.id, fehler: 'x'}; }, /^Regel 2: B \S+ nach \S+: gespeichertes Urteil fehlt$/],
  ...[['B', 'zug', 'B heute'], ['B', 'zug', 'B ohne', 'ohne'], ['B', 'zug', 'B start', 'start'], ['C3', 'zug', 'C3 heute'], ['C3', 'kurz', 'kurz ohne', 'ohne']].map(([t, w, name, b = 'heute']) => [`Regel 3: ${name}`, (l, p) => { p.ergebnis.teile[t][w][b].alle.wert += 2e-12; }, new RegExp(`^Regel 3: bekannte Trefferquote ${name} kommt nicht wieder$`)]),
  ['Regel 4: Wert eines Rollouts', l => { const k = roll(l); k.heute[63]++; k.teile[5][63]++; }, /^Regel 4: B \S+ nach \S+: ein wiederholter Rollout hat einen anderen Wert$/], ['Regel 4: Übertragung eines Rollouts', l => { const k = roll(l, 7); k.teile[4][9]++; k.teile[5][9]--; }, /^Regel 4: B \S+ nach \S+: ein wiederholter Rollout/],
  ['Regel 4: Zählvorschau eines Rollouts', (l, p) => { p.zeilen.find(z => z.id === b0(l).id && z.art === 'B').kandidaten[2].ende[1][5]++; }, /^Regel 4: B \S+ nach \S+: ein wiederholter Rollout/], ['Regel 4: Rollouts zweier Kandidaten vertauscht', l => { const [a, b] = b0(l).kandidaten; for (const f of ['heute', 'teile', 'fingerabdruck']) [a[f], b[f]] = [b[f], a[f]]; }, /^Regel 4: B \S+ nach \S+: ein wiederholter Rollout/], ['Regel 4: fremder Kandidat', l => { b0(l).kandidaten.reverse(); }, /^Regel 4: B \S+: nicht die gelosten Kandidaten$/],
  ['Regel 5: Teil an einem Rollout-Ende', l => { roll(l).teile[1][3] += 5; }, /^Regel 5: B \S+ nach \S+: die Teile ergeben nicht den Wert einer Endstellung$/], ['Regel 5: Teil an einem Brett', null, /^Regel 5: (B|C1) \S+.*: die Teile ergeben nicht den Wert des Bretts$/, {rechner: {zerlege: (...a) => { const z = A.RECHNER.zerlege(...a); z.teile[2] *= 2; return z; }}}],
  ['Regel 6: ein falsches Brett', l => { l.zeilen.find(z => z.farbtausch).farbtausch.falsch = 1; }, /^Regel 6: B \S+: Farbtausch/], ['Regel 6: nicht geprüft', l => { delete l.zeilen.find(z => z.farbtausch).farbtausch; }, /^Regel 6: B \S+: Farbtausch/], ['Regel 6: zu wenige Bretter', l => { l.zeilen.find(z => z.farbtausch).farbtausch.bretter--; }, /^Regel 6: B \S+: Farbtausch/],
  ['Regel 7: Zug in B', l => { const z = b0(l); z.zug = fremd(z, 'zug'); }, /^Regel 7: B \S+: Zug oder Q weicht ab$/], ['Regel 7: Q in B', l => { b0(l).q += 1e-15; b0(l).q *= 1.0001; }, /^Regel 7: B \S+: Zug oder Q weicht ab$/], ['Regel 7: Startgewicht in B', l => { const z = b0(l), [a, b] = z.kinder.filter(x => x[0] !== z.wurzelkind[0] && !z.kandidaten.some(y => y.feld === x[0])); tausche(a, b); }, /^Regel 7: B \S+: Wurzelkinder oder Startgewichte weichen ab$/],
  ['Regel 7: Simulationen in B', l => { const z = b0(l), i = z.wurzelkind.findIndex((x, k) => k > 1 && x !== z.wurzelkind[1]); [z.wurzelkind[1], z.wurzelkind[i]] = [z.wurzelkind[i], z.wurzelkind[1]]; }, /^Regel 7: B \S+: Folge der Simulationen weicht ab$/], ['Regel 7: Simulationen in C1', l => { const z = unv(l), i = z.wurzelkind.findIndex((x, k) => k > 1 && x !== z.wurzelkind[1]); [z.wurzelkind[1], z.wurzelkind[i]] = [z.wurzelkind[i], z.wurzelkind[1]]; }, /^Regel 7: C1 \S+: Folge der Simulationen weicht ab$/], ['Regel 7: Q in C1', l => { unv(l).q *= 1.0001; }, /^Regel 7: C1 \S+: Zug oder Q weicht ab$/],
  ['Regel 7: verschoben, Q der unveränderten Engine', l => { l.original[0].q *= 1.0001; }, /^Regel 7: C1 \S+: Zug oder Q weicht ab$/], ['Regel 7: verschoben, Zug der unveränderten Engine', l => { l.original[0].zug = fremd(versch(l), 'zug'); }, /^Regel 7: C1 \S+: Zug oder Q weicht ab$/], ['Regel 7: Suche fehlt an unverschobener Stellung', l => { const z = unv(l); for (const k of ['zug', 'q', 'wurzelkind', 'kinder', 'neu']) delete z[k]; z.ohneSuche = 'x'; }, /^Regel 7: C1 \S+: Suche fehlt$/], ['Regel 7: nur eine Engine sucht nicht', l => { const o = l.original[0]; delete o.zug; delete o.q; o.ohneSuche = 'x'; }, /^Regel 7: C1 \S+: Suche fehlt$/],
  ['Regel 7: alle Startgewichte in C1 null', l => { for (const z of l.zeilen) if (z.art === 'C1') { for (const k of z.kinder) k[1] = 0; frageNeu(z); } }, /^Regel 7: C1 \S+: die Startgewichte ergeben nicht 1$/], ['Regel 7: Startgewichte knapp neben 1', l => { erste(unv(l))[1] += 2e-9; }, /^Regel 7: C1 \S+: die Startgewichte ergeben nicht 1$/],
  ['Regel 7: negatives Startgewicht bei Summe 1', l => { const z = unv(l), k = andere(z); erste(z)[1] += 2 * k[1]; k[1] = -k[1]; }, /^Regel 7: C1 \S+: negatives Startgewicht$/], ['Regel 7: Wurzelkind doppelt bei Summe 1', l => { const z = versch(l), k = andere(z); k[1] /= 2; z.kinder.push([...k]); }, /^Regel 7: C1 \S+: ein Wurzelkind steht doppelt$/],
  ['Regel 7: gespielter Zug ohne Besuch', l => { const [, s] = spaeter(versch(l)); versch(l).wurzelkind = versch(l).wurzelkind.map(x => x === s ? versch(l).wurzelkind[0] : x); beide(l, s); frageNeu(versch(l)); }, /^Regel 7: C1 \S+: gespielt ist nicht das erste Wurzelkind mit den meisten Besuchen$/], ['Regel 7: bei Gleichstand das spätere Kind gespielt', l => { beide(l, spaeter(versch(l))[1]); frageNeu(versch(l)); }, /^Regel 7: C1 \S+: gespielt ist nicht das erste Wurzelkind/],
  ['Regel 7: alle Startgewichte in C1 gleich', l => { for (const z of l.zeilen) if (z.art === 'C1') { for (const k of z.kinder) k[1] = 1 / z.kinder.length; frageNeu(z); } }, /^Regel 7: C1 \S+: die erste Simulation ging nicht an das erste Wurzelkind mit dem größten Startgewicht$/],
  ['Regel 7: Startgewichte vertauscht, anderer Favorit', l => { tausche(erste(unv(l)), andere(unv(l))); frageNeu(unv(l)); }, /^Regel 7: C1 \S+: die erste Simulation ging nicht an das erste Wurzelkind mit dem größten Startgewicht$/], ['Regel 7: verschoben, Startgewichte vertauscht', l => { tausche(erste(versch(l)), andere(versch(l))); frageNeu(versch(l)); }, /^Regel 7: C1 \S+: die erste Simulation ging nicht an das erste Wurzelkind mit dem größten Startgewicht$/],
  ['Regel 8: KataGo', l => { l.metas[1].katago = 'x'; }, /^Regel 8: Teil 1: katago ist/], ['Regel 8: Netz', l => { l.metas[1].netz = 'x'; }, /^Regel 8: Teil 1: netz ist/], ['Regel 8: Antwort zu anderer Anfrage', l => { const u = erstes(neuB(l, 'C1').neu); u.antwort.id = 'x'; }, /^Regel 8: C1 \S+ \d+: Antwort gehört zu einer anderen Anfrage$/], ['Regel 8: Urteil einer anderen Stellung', l => { const [a, b] = l.zeilen.filter(z => z.art === 'C1' && z.neu); a.neu[Object.keys(a.neu)[0]] = erstes(b.neu); }, /^Regel 8: C1 \S+ \d+: Urteil gehört zu einer anderen Stellung$/],
  ['Regel 8: Urteil fehlt', l => { const z = neuB(l, 'B'); delete z.neu[Object.keys(z.neu)[0]]; }, /^Regel 8: B \S+( \d+)?: (nicht genau die fehlenden Urteile gefragt|Urteil fehlt)$/], ['Regel 8: Urteil zu viel', l => { const z = l.zeilen.find(x => x.art === 'C1' && !x.neu), f = z.kinder[3][0], {m, plan} = klein(), s = plan.zusatz.find(x => x.id === z.id), q = L.frageKandidat(z.id, M.hole(m, s), f); z.neu = {[f]: {frage: q, antwort: {}}}; }, /^Regel 8: C1 \S+: nicht genau die fehlenden Urteile gefragt$/],
  ['Regel 8: zu viele Absagen', l => { for (const z of l.zeilen.filter(x => x.neu).slice(0, 4)) { const u = erstes(z.neu); u.antwort = {id: u.antwort.id, fehler: 'Illegal position'}; } }, /^Regel 8: KataGo urteilt bei zu vielen Abweichungen nicht \(4\)$/], ['Regel 9: zu weit weg', l => { for (const z of l.zeilen) if (z.wiederholt) erstes(z.wiederholt).antwort.scoreLead += 0.76; }, /^Regel 9: KataGo weicht bei der Wiederholung zu weit von sich selbst ab$/],
  ['Regel 9: abgelehnt', l => { const u = erstes(l.zeilen.find(z => z.wiederholt).wiederholt); u.antwort = {id: u.antwort.id, fehler: 'x'}; }, /^Regel 9: B \S+: wiederholtes Urteil fehlt$/], ['Regel 9: nicht wiederholt', l => { delete l.zeilen.find(z => z.wiederholt).wiederholt; }, /^Regel (8: B \S+ wiederholt: Urteil fehlt|9: B \S+: wiederholtes Urteil fehlt)$/],
  ['Regel 10: Rollout-Wert', l => { roll(l).heute[400] = null; }, /^Regel 10: B \S+ nach \S+: Rollout-Werte fehlen oder sind nicht endlich$/], ['Regel 10: zu wenige Rollouts', l => { roll(l).heute.pop(); }, /^Regel 10: B \S+ nach \S+: Rollout-Werte fehlen/], ['Regel 10: Startgewicht', l => { versch(l).kinder[4][1] = null; }, /^Regel 10: C1 \S+: Startgewicht oder Q nicht endlich$/], ['Regel 10: Bewerter', null, /^Regel 10: (B|C1) \S+.*: Wert nicht endlich$/, {rechner: {zerlege: () => ({heute: NaN, teile: [NaN, 0, 0, 0, 0, 0]})}}],
  ['Vollständigkeit: Datensatz fehlt', l => { l.zeilen.pop(); }, /^Vollständigkeit: Rohdaten: 1 Datensätze fehlen/], ['Vollständigkeit: Datensatz doppelt', l => { l.zeilen.push(l.zeilen[3]); }, /^Vollständigkeit: Rohdaten \S+ \S+ doppelt$/], ['Vollständigkeit: fremder Datensatz', l => { l.zeilen.push({...l.zeilen[3], id: 's9-1'}); }, /^Vollständigkeit: Rohdaten \S+ s9-1 gehört nicht zum Plan$/], ['Vollständigkeit: Gegenprobe fehlt', l => { l.original.pop(); }, /^Vollständigkeit: Gegenprobe: 1 Datensätze fehlen/], ['Vollständigkeit: Kopfdatei fehlt', l => { l.metas.pop(); }, /^Vollständigkeit: Teil 1 hat 0 Kopfdateien$/], ['Vollständigkeit: Kopfdatei eines fremden Teils', l => { l.metas.push({...l.metas[0], teil: 7}); }, /^Vollständigkeit: Kopfdatei eines fremden Teils$/],
  ['Vollständigkeit: andere Stellung', l => { b0(l).stellung = 'x'; }, /^Vollständigkeit: B \S+ rechnete auf einer anderen Stellung$/], ['Vollständigkeit: 119 Simulationen', l => { versch(l).wurzelkind.pop(); }, /^Vollständigkeit: C1 \S+ hat nicht 120 Simulationen$/]
];
for (let r = 0; r <= 10; r++) {
  const praefix = r ? `Regel ${r}:` : 'Vollständigkeit:';
  test(`${praefix} einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl`, () => {
    const l = VERLETZT.filter(([n]) => n.startsWith(praefix)); pruefe(l.length > 1, 'Fälle');
    for (const [name, aendere, muster, extra] of l) {
      const a = werte(aendere, extra); pruefe(!a.gueltig, `${name}: trotzdem gültig`); pruefe(a.gruende.length > 0 && a.gruende.every(g => muster.test(g)), `${name}: ${a.gruende.slice(0, 3).join(' | ')}`); pruefeListe(Object.keys(a), ['commit', 'stand', 'lauf', 'umgebung', 'gueltig', 'gruende'], `${name}: keine Ergebniszahl`); const t = B.bericht(a); pruefe(t.includes('**KEIN URTEIL**') && t.includes(a.gruende[0]) && !/trifft|##/.test(t), `${name}: Bericht`);
    }
  });
}

test('Regel 1: falsche Prüfsumme der Dateien aus Prüfung 2 bricht ab', () => {
  const w = path.join(ordner, 'wurzel'); fs.mkdirSync(path.join(w, P.PRUEFUNG2), {recursive: true}); for (const [d] of Object.values(P.DATEIEN)) fs.writeFileSync(path.join(w, d), 'x'); wirft(() => P.liesPruefung2(w), /^Regel 1: Prüfsumme \S+rohdaten\.jsonl\.gz: /, 'Prüfsumme');
});

test('Erlaubt sind einzelne Absagen von KataGo und verschobene Stellungen ohne Suche, beide werden genannt', () => {
  pruefeListe(werte(l => { beide(l, spaeter(versch(l))[0]); frageNeu(versch(l)); }).gruende, [], 'bei Gleichstand der Besuche das erste Kind ist richtig');
  const nie = {o: {konfig: {...A.LAUF, ohneUrteil: 0.05}}}, zahl = gueltig().frage5a.auswertungen.gesamt.abweichungen, absage = l => { const z = neuB(l, 'C1'), u = erstes(z.neu); u.antwort = {id: u.antwort.id, fehler: 'Illegal position'}; }, a = werte(absage, nie), g = a.frage5a.auswertungen.gesamt; pruefe(zahl >= 20, 'Vorbedingung: eine Absage liegt unter 5 %');
  pruefeListe([a.gueltig, a.umfang.abgelehnt.length, g.ohneUrteil, g.abweichungen, g.besser + g.aehnlich + g.schlechter], [true, 1, 1, zahl, zahl - 1], 'eine Absage'); pruefe(B.bericht(a).includes(`ohne Urteil von KataGo: ${a.umfang.abgelehnt[0]}`), 'genannt');
  const o = werte(l => { const id = l.original[0].id, z = versch(l); l.original[0] = {art: 'original', id, ohneSuche: 'Pass'}; for (const k of ['zug', 'q', 'wurzelkind', 'kinder', 'neu']) delete z[k]; z.ohneSuche = 'Pass'; }); pruefeListe([o.gueltig, o.umfang.ohneSuche.length, o.umfang.vergleiche, o.umfang.gruppen], [true, 1, gueltig().umfang.vergleiche - 1, gueltig().umfang.gruppen], 'verschoben ohne Suche: Stellung fällt weg, Gruppen bleiben'); pruefe(B.bericht(o).includes(`weggefallen ohne Suche: ${o.umfang.ohneSuche[0]}`), 'genannt');
  pruefe(werte(l => { for (const z of l.zeilen) if (z.wiederholt) erstes(z.wiederholt).antwort.scoreLead += 0.75; }).gueltig, 'genau 1 Punkt Abweichung im Mittel ist erlaubt');
});

/* ── 6. Ganzer Weg ──────────────────────────────────────────────────────── */
const stumm = async f => { const log = console.log, err = console.error, zeilen = []; console.log = x => zeilen.push(x); console.error = () => {}; try { return [await f(), zeilen]; } finally { console.log = log; console.error = err; } };
test('Dateien: ein gültiger Lauf schreibt Rohdaten, ein ungültiger weder Zahlen noch Rohdaten', async () => {
  const {m, lauf, pruefung2, mitPaar: n} = klein(), roh = path.join(ordner, 'k-roh'), altK = path.join(ordner, 'k-alt'); fs.mkdirSync(roh, {recursive: true}); fs.mkdirSync(altK); fs.writeFileSync(path.join(altK, 'meta.json'), JSON.stringify({werkzeug: A.WERKZEUG}));
  for (const t of [0, 1]) { L.schreibeZeilen(path.join(roh, `roh-${t}.jsonl.gz`), lauf.zeilen.filter((_, i) => i % 2 === t)); L.schreibeZeilen(path.join(roh, `original-${t}.jsonl.gz`), lauf.original.filter((_, i) => i % 2 === t)); fs.writeFileSync(path.join(roh, `meta-${t}.json`), JSON.stringify(lauf.metas[t])); }
  const schreibe = (name, extra = {}) => stumm(() => B.schreibe({alt: altK, roh, commit: A.COMMIT, aus: path.join(ordner, name), material: m, pruefung2, rechner: A.RECHNER, konfig: A.LAUF, soll: {}, mitPaar: n, ...extra})), da = name => fs.readdirSync(path.join(ordner, name)).sort().join();
  const [c, k] = await schreibe('k-gut'); pruefeListe([c, k, da('k-gut')], [0, ['Bericht gültig'], 'bericht.md,ergebnis.json,rohdaten.jsonl.gz'], 'gültig'); pruefeGleich(zlib.gunzipSync(fs.readFileSync(path.join(ordner, 'k-gut', 'rohdaten.jsonl.gz'))).toString('utf8').split('\n').length - 1, lauf.zeilen.length + lauf.original.length, 'alle Datensätze');
  for (const [name, extra, grund] of [['k-commit', {commit: 'c'.repeat(40)}, /^Regel 1: Teil 0: commit/], ['k-leer', {roh: path.join(ordner, 'nichts')}, /^Vollständigkeit: Teil 0 hat 0 Kopfdateien/], ['k-alt-fehlt', {alt: path.join(ordner, 'nichts')}, /^Abbruch: /]]) { const [c2, k2] = await schreibe(name, extra), e = JSON.parse(fs.readFileSync(path.join(ordner, name, 'ergebnis.json'), 'utf8')); pruefeListe([c2, k2, da(name)], [1, ['KEIN URTEIL, Gründe in bericht.md'], 'bericht.md,ergebnis.json'], name); pruefe(grund.test(e.gruende[0]) && !Object.keys(e).some(x => /frage|aussagen|gesamt|umfang/.test(x)), `${name}: ${e.gruende[0]}`); }
});

test('Ganzer Weg im Kleinen: echte Suche und Rollouts, KataGo-Attrappe, Gegenprobe in eigenem Prozess, Konsole ohne Ergebnis', async () => {
  if (!engineDa()) return OHNE;
  const q = A.quellen({nSelbst: 6, nBloecke: 2, saat: 71}), programm = path.join(ordner, 'katago'), modell = path.join(ordner, 'netz'), auftrag = path.join(ordner, 'auftrag.json'), gespeichert = path.join(ordner, 'w-p2'), roh = path.join(ordner, 'w-roh'), aus = path.join(ordner, 'w-aus');
  fs.writeFileSync(programm, `#!/bin/sh\nexec "${process.execPath}" "${path.join(__dirname, 'bewertung-messlatte-attrappe.js')}" "$@"\n`, {mode: 0o755}); fs.writeFileSync(modell, 'x'); fs.writeFileSync(auftrag, JSON.stringify({quellen: {...q, katago: []}, alt, gespeichert, roh, katago: programm, modell}));
  const kind = (...a) => new Promise(ok => { const k = spawn(process.execPath, [path.join(__dirname, 'zugpaare-attrappe.js'), auftrag, ...a], {stdio: ['ignore', 'pipe', 'pipe']}); let o = '', err = ''; k.stdout.on('data', d => { o += d; }); k.stderr.on('data', d => { err += d; }); k.on('close', c => ok({c, o, err})); });
  /* Zuerst „Prüfung 2“ mit dem Werkzeug der Messlatte und echter Engine, dann die Wiederholung */
  const erst = await kind('messlatte'); pruefeGleich(`${erst.c} ${erst.err}`, '0 ', 'Messlatte'); const laeufe = await Promise.all([0, 1].flatMap(t => ['teil', 'gegenprobe'].map(b => kind(b, String(t))))); laeufe.forEach(x => pruefeGleich(`${x.c} ${x.err}`, '0 ', 'Kindprozess'));
  for (const x of laeufe) pruefe(/^(Teil [01]: \d+ s, davon Suchen und Rollouts \d+ s; \d+ Datensätze|Gegenprobe Teil [01]: \d+ Stellungen mit der unveränderten Engine)\n$/.test(x.o), `Konsole: ${x.o}`);
  const m = A.winzig(q), p2 = A.gespeichertesLesen(gespeichert); for (const t of [0, 1]) { const f = path.join(roh, `meta-${t}.json`), x = JSON.parse(fs.readFileSync(f, 'utf8')); pruefeListe([x.katago, x.netz], [M.sha256(fs.readFileSync(programm)), M.sha256('x')], 'Prüfsummen von Programm und Netz im Kopf'); fs.writeFileSync(f, JSON.stringify({...x, katago: M.KATAGO_SHA, netz: M.NETZ_SHA})); }
  const o = {alt, roh, commit: A.COMMIT, aus, material: m, pruefung2: p2, konfig: A.WINZIG_LAUF, soll: {}, mitPaar: p2.ergebnis.teile.B.umfang.mitPaar}, [status, konsole] = await stumm(() => B.schreibe(o)), e = JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8')); pruefeListe([status, konsole, e.gruende], [0, ['Bericht gültig'], []], 'Bericht'); pruefe(e.umfang.entscheidungen >= 4 && B.ladeLauf(roh).original.length > 0, 'Vorbedingung: Entscheidungen und verschobene Stellungen');
});

/* ── 7. Aufruf, Workflow, Doc ───────────────────────────────────────────── */
test('Aufruffehler enden mit Exit 2', () => {
  const ruf = (...a) => spawnSync(process.execPath, [path.join(A.ORDNER, 'lauf.js'), ...a], {encoding: 'utf8'});
  for (const [a, muster] of [[[], /Befehl:/], [['teil', '--teil', '0', '--alt', 'x', '--aus', 'x'], /--katago fehlt/], [['teil', '--teil', '0', '--alt', 'x', '--aus', 'x', '--katago', 'x'], /--katago-bild fehlt/], [['gegenprobe', '--alt', 'x'], /--teil fehlt/], [['bericht', '--alt', 'x', '--roh', 'x', '--aus', 'x'], /--commit fehlt/], [['vorbereiten', '--aus', 'x', '--commit', 'abc'], /40 Hex/], [['teil', 'x'], /unbekannt/]]) { const r = ruf(...a); pruefe(r.status === 2 && muster.test(r.stderr) && r.stdout === '', `${a.join(' ')}: ${r.status} ${r.stderr}`); }
});

test('Workflow: nur von Hand, nur main, erst die Vorabprüfung, dann zwölf Teile, Prüfsummen wie im Werkzeug', () => {
  const w = fs.readFileSync(path.join(WURZEL, '.github', 'workflows', 'zugpaare.yml'), 'utf8'), ohne = w.replace(/^\s*#.*$/gm, ''), job = n => new RegExp(`\\n  ${n}:\\n([\\s\\S]*?)(?=\\n  \\w+:\\n|$)`).exec(ohne)[1];
  pruefeGleich(/\non:\n([\s\S]*?)\n\S/.exec(ohne)[1].match(/^ {2}\w+/gm).join(), '  workflow_dispatch', 'einziger Auslöser'); pruefeGleich((ohne.match(/github\.ref == 'refs\/heads\/main'/g) || []).length, (ohne.match(/runs-on:/g) || []).length, 'jeder Job nur auf main'); pruefeListe(JSON.parse(/teil: (\[[\d, ]+\])/.exec(ohne)[1]), je(P.KONFIG.teile, i => i), 'Teile');
  pruefe(/needs: vorab\b/.test(job('rechnen')) && /lauf\.js vorbereiten /.test(job('vorab')), 'ohne bestandene Vorabprüfung rechnet kein Teil'); pruefe(ohne.includes(`KATAGO_SHA: ${M.KATAGO_SHA}`) && ohne.includes(M.NETZ_SHA), 'KataGo und Netz'); pruefeGleich((ohne.match(/contents: write/g) || []).length, 1, 'nur der Berichtsjob schreibt'); pruefe(/contents: write/.test(job('ergebnis')) && /docs\/daten\/zugpaare\//.test(job('ergebnis')), 'Ziel der Ergebnisse');
  const messlatte = fs.readFileSync(path.join(WURZEL, '.github', 'workflows', 'bewertung-messlatte.yml'), 'utf8'), umgebung = t => /\nenv:\n((?: {2}.*\n)+)/.exec(t)[1]; pruefeGleich(umgebung(w), umgebung(messlatte), 'dieselben Quellen für KataGo und Netz wie in Prüfung 2');
});

test('Die Messlatte bleibt unverändert: das Werkzeug überschreibt nichts an ihr', () => {
  const quelltext = fs.readdirSync(A.ORDNER).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(A.ORDNER, f), 'utf8')).join('\n'); pruefe(!/\b[MXKLS]\.\w+\s*=[^=>]/.test(quelltext), 'Zuweisung an ein Modul der Messlatte'); pruefe(!/index\.html['"]/.test(quelltext.replace(/index-(werkzeug|original)\.html/g, '')), 'die index.html der Arbeitskopie kommt nicht vor');
});

/* ── 8. Lauf 1 im Repo ──────────────────────────────────────────────────── */
test('Lauf 1 im Repo: Bericht und Nachtrag 3 gleichen ergebnis.json, alle 21 Lesarten folgen aus den Intervallen', () => {
  const lies = d => fs.readFileSync(path.join(WURZEL, 'docs', 'daten', 'zugpaare', 'lauf1', d)), e = JSON.parse(lies('ergebnis.json')), f1 = e.frage1, f4 = e.frage4, A5 = e.frage5a.auswertungen, g = A5.gesamt;
  pruefe(e.gueltig === true && !e.gruende.length && e.lauf === '51800349886', 'gültiger Lauf'); pruefeGleich(B.bericht(e), lies('bericht.md').toString('utf8'), 'Bericht');
  /* Rohdaten: je Entscheidung ein Datensatz; in C1 hat genau jede Abweichung zwei neue Urteile */
  const roh = zlib.gunzipSync(lies('rohdaten.jsonl.gz')).toString('utf8').trimEnd().split('\n').map(z => JSON.parse(z)), zahl = f => roh.filter(f).length;
  pruefeListe([zahl(z => z.art === 'B'), zahl(z => z.art === 'C1'), new Set(roh.map(z => `${z.art} ${z.id}`)).size, zahl(z => z.wiederholt)], [e.umfang.entscheidungen, e.umfang.zusatz, roh.length, e.wiederholung.n], 'Datensätze');
  pruefeGleich(zahl(z => z.art === 'original'), P.SOLL['zusätzliches C1: verschoben'], 'je verschobener Stellung eine Gegenprobe der unveränderten Engine');
  pruefeListe([zahl(z => z.art === 'C1' && z.neu), zahl(z => z.art === 'C1' && z.neu && Object.keys(z.neu).length === 2)], je(2, () => A5['zusätzliches C1'].abweichungen), 'neue Urteile in C1');

  /* Lesarten nach der Tabelle in §5, hier ein zweites Mal aufgeschrieben */
  const klasse = (l, k) => l.find(x => x.klasse === k), zug = klasse(f1.stellungen, '10 bis unter 20'), ab10 = klasse(f1.stellungen, 'ab 10'), lies3 = (n, ja, nein) => n < 100 ? 'offen' : ja ? 'trifft zu' : nein ? 'trifft nicht zu' : 'offen', soll = {};
  for (const m of ['B', 'C3']) {
    const d = f1[`${m} Differenz`], q = klasse(f1[m], 'ab 10').heute.ci, j = f4[m]; soll[`1a ${m}`] = lies3(d.n, q[0] > 0.5 && d.ci[0] > 0, d.ci[1] < 0 || q[1] < 0.5);
    for (const t of e.frage3[m]) soll[`3 ${m} ${t.teil}`] = lies3(t.entscheidbar, t.differenz.ci[0] > 0 && t.allein.ci[1] < 0.5, t.differenz.ci[1] < 0);
    soll[`4 ${m}`] = j.J.ci[0] > 0 && j.plus.ci[0] > 0 ? 'trifft zu, gleichgerichtet' : j.J.ci[1] < 0 && j.minus.ci[1] < 0 ? 'trifft zu, umgekehrt' : 'offen';
  }
  soll['1b B'] = lies3(zug.differenz.n, zug.differenz.ci[1] < 0, zug.differenz.ci[0] > 0);
  for (const k of ['2a', '2b']) { const z = e.frage2.zuwachs[k]; soll[`${k} C3`] = lies3(z.n, z.ci[0] >= 0.02, z.ci[1] < 0.02); }
  const ohneVeto = e.frage5a.teile.every(t => t.einwand === 'kein Einwand'); pruefe(ohneVeto && e.frage5a.teile.length === 8, 'kein Teil legt ein Veto ein');
  soll['5a'] = lies3(g.entscheidbar, g.anteil.ci[0] > 0.5, g.anteil.ci[1] < 0.5); soll['5b'] = lies3(e.frage5b.entscheidungen, e.frage5b.anteil.ci[0] > 0.5, e.frage5b.anteil.ci[1] < 0.5);
  const gedruckt = Object.fromEntries(Object.entries(e.aussagen).map(([k, a]) => [k, a.urteil + (k[0] === '4' && a.zusatz.length ? `, ${a.zusatz[0]}` : '')]));
  pruefeGleich(Object.keys(soll).length, 21, 'Zahl der Aussagen'); pruefeListe(Object.entries(gedruckt).sort(), Object.entries(soll).sort(), 'Lesarten aus den Intervallen');

  /* Beide Tabellen in Nachtrag 3, Zelle für Zelle */
  const doc = fs.readFileSync(path.join(WURZEL, P.DOC), 'utf8').split('\n## 13. ')[1].split('\n## ')[0], komma = (x, n = 1) => Math.abs(x).toFixed(n).replace('.', ','), q = x => komma(100 * x), v = x => (x < 0 ? '−' : '+') + q(x), mit = (o, f) => `${f(o.wert)} [${o.ci.map(x => f(x)).join('; ')}]`;
  const zellen = kopf => { const l = doc.split('\n'), i = l.indexOf(kopf); pruefe(i >= 0, `Tabelle fehlt: ${kopf}`); const aus = []; for (let k = i + 2; l[k].startsWith('|'); k++) aus.push(l[k]); return aus; }, reihe = (...z) => `| ${z.join(' | ')} |`;
  pruefeListe(zellen('| Aussage | Größe | Wert | Lesart |'), [
    reihe('1a, B', 'Trefferquote ab 10 Punkten minus 2 bis unter 5', mit(f1['B Differenz'], v), soll['1a B']), reihe('1a, C3', 'dasselbe', mit(f1['C3 Differenz'], v), soll['1a C3']),
    reihe('1b, B', 'Zugpaare minus Stellungspaare, 10 bis unter 20 Punkte', mit(zug.differenz, v), soll['1b B']), reihe('2a, C3', 'Zuwachs von 16 auf 64 Rollouts', mit(e.frage2.zuwachs['2a'], v), soll['2a C3']), reihe('2b, C3', 'Zuwachs von 128 auf 512 Rollouts', mit(e.frage2.zuwachs['2b'], v), soll['2b C3']),
    reihe('4, B', 'J minus größter Nachahmer oder 0', mit(f4.B.plus, v), soll['4 B']), reihe('4, C3', 'dasselbe', mit(f4.C3.plus, v), soll['4 C3']),
    reihe('**5a**', '**Anteil „besser“ unter den entscheidbaren Abweichungen**', `**${mit(g.anteil, q)}**`, `**${soll['5a']}**`), reihe('5b', 'Anteil richtig umgedrehter Paare', mit(e.frage5b.anteil, q), soll['5b'])], 'Tabelle der Lesarten');
  pruefeListe(zellen('| Teil | B: allein | B: ohne ihn, Differenz | Lesart B | C3: allein | C3: ohne ihn, Differenz | Lesart C3 |'),
    e.frage3.B.map((b, i) => { const c = e.frage3.C3[i]; pruefeGleich(c.teil, b.teil, 'Reihenfolge der Teile'); return reihe(b.teil, mit(b.allein, q), mit(b.differenz, v), soll[`3 B ${b.teil}`], mit(c.allein, q), mit(c.differenz, v), soll[`3 C3 ${b.teil}`]); }), 'Tabelle zu Frage 3');
  for (const o of [f1['B Differenz'], f1['C3 Differenz'], zug.differenz, ...Object.values(e.frage2.zuwachs), f4.B.plus, f4.C3.plus, g.anteil, e.frage5b.anteil, ...['B', 'C3'].flatMap(m => e.frage3[m].flatMap(t => [t.allein, t.differenz]))]) pruefeGleich(o.ungueltig, 0, 'ungültige Ziehungen in den Tabellen');

  /* Zahlen im Fließtext, Zeilenumbrüche egal */
  const text = doc.replace(/\s+/g, ' '), t = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), unter = (l, n) => l.find(x => x.name === n), auf = e.aufschluesselung, frei = m => e.frage3[m].find(x => x.teil === 'eigene Freiheiten'), gef = m => e.frage3[m].find(x => x.teil === 'Gefangene'), benson = m => e.frage3[m].find(x => x.teil === 'Benson');
  const kurve = n => q(e.frage2.kurve.find(x => x.rollouts === n).wert), spaet = unter(e.frage5a.teile, 'ab Zeitpunkt 240'), nr = e.frage3.B.findIndex(x => x.teil === 'eigene Freiheiten'), z200 = unter(auf.teile, 'Zeitpunkt 200'), gnugo = unter(auf.paare, 'gegen GNU Go'), selbst = unter(auf.paare, 'Selbstspiel');
  pruefeGleich(benson('B').entscheidbar, 0, 'Benson in B'); pruefeGleich(gef('B').entscheidbar, e.frage3.B.find(x => x.teil === 'Steine').entscheidbar, 'Gefangene und Steine in B'); pruefe(!e.umfang.abgelehnt.length && !e.umfang.ohneSuche.length, 'keine Absage, keine Stellung ohne Suche');
  for (const [was, x] of [['Commit', `actions/runs/${e.lauf}) auf \`${e.commit}\``], ['Umfang', `${t(e.umfang.entscheidungen)} Entscheidungen in B, davon ${e.umfang.mitPaar} mit Paar, ${t(e.umfang.lagen)} Ausgangsstellungen und ${t(e.umfang.vergleiche)} Entscheidungen in 5a`], ['Wiederholung', `An ${e.wiederholung.n} wiederholten Urteilen weicht es im Mittel um ${komma(e.wiederholung.betrag, 2)} Punkte`],
    ['zu wenige Fälle', `nur ${gef('B').entscheidbar} entscheidbare Fälle zu „Gefangene“ und „Steine“ und keinen zu „Benson“, in C3 nur ${benson('C3').entscheidbar} zu „Benson“`], ['5a gezählt', `in ${g.abweichungen} von ${t(g.entscheidungen)} Entscheidungen vom Favoriten ab. ${g.besser}-mal wird der Zug nach KataGo besser, ${g.schlechter}-mal schlechter, ${g.aehnlich}-mal`],
    ['5a Spanne', `zwischen ${g.anteil.ci.map(q).join(' und ')} %`], ['Bereiche in 2a und 2b', `von ${e.frage2.zuwachs['2a'].von} auf ${e.frage2.zuwachs['2a'].bis} ebenso wie von ${e.frage2.zuwachs['2b'].von} auf ${e.frage2.zuwachs['2b'].bis}.`], ['Kurve bei 512', `Mit allen 512 sind es ${kurve(512)} %`], ['1b Obergrenze', `Die Obergrenze liegt bei ${v(zug.differenz.ci[1])}.`], ['1b Abstände', `im Mittel ${komma(zug.abstandStellung)} Punkte auseinander, die Zugpaare nur ${komma(zug.abstandZug)}.`],
    ['1b ab 10', `„ab 10“ (${v(ab10.differenz.wert)}) zählt nicht als Beleg: Dort stehen ${komma(ab10.abstandZug)} Punkte gegen ${komma(ab10.abstandStellung)}.`], ['Freiheiten in B', `ohne sie besser (${v(frei('B').differenz.wert)})`], ['Freiheiten in C3', `ganz darunter (${mit(frei('C3').allein, q)}), ein Vorteil durch Weglassen ist aber nicht nachgewiesen (${mit(frei('C3').differenz, v)})`],
    ['Freiheiten bei 200', `bei Zeitpunkt 200, in B mit ${mit(z200.B[nr], v)} und in C3 mit ${mit(z200.C3[nr], v)}.`], ['Gefangene', `(${gef('B').entscheidbar} statt 100). In C3, wo dieser Teil an ${gef('C3').entscheidbar} Entscheidungen einen Unterschied macht, ist weder das eine noch das andere nachgewiesen (ohne ihn ${mit(gef('C3').differenz, v)}, allein ${mit(gef('C3').allein, q)}).`],
    ['J nach Herkunft', `Gegen GNU Go sind es ${mit(gnugo['J B'], v)} in B und ${mit(gnugo['J C3'], v)} in C3, im Selbstspiel nur ${mit(selbst['J B'], v)} und ${mit(selbst['J C3'], v)}.`], ['5a spät', `in 5a ${mit(spaet.anteil, q)}, bei nur ${spaet.entscheidbar} Fällen`], ['5b bei 200', `Zeitpunkt 200 mit ${mit(unter(auf.paare, 'Zeitpunkt 200')['5b'], q)} auf`],
    ['Kurve bei 8', `Mit 8 Rollouts nennt §9 eine Quote von ${/Mit den ersten 8 Rollouts waren es (\d+,\d) %/.exec(fs.readFileSync(path.join(WURZEL, P.DOC), 'utf8'))[1]} %, die Kurve hier ${kurve(8)} %`], ['Kurve bei 64', `${q(e.gesamt.heute.C3.wert)} % für die ersten, ${kurve(64)} % im Mittel über acht Blöcke`]]) pruefe(text.includes(x), `${was}: ${x}`);
  pruefe(gef('B').differenz.ci[0] > 0 && gef('B').allein.ci[1] < 0.5, 'Gefangene in B: nur die Fallzahl fehlt'); pruefe(!(gef('C3').differenz.ci[0] > 0) && !(gef('C3').allein.ci[1] < 0.5), 'Gefangene in C3: nichts davon');
});

laufeTests('Zugpaar-Diagnose').then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
