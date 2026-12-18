// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Aufgabe nach Q, Umsetzung (docs/aufgabe-q-vorabfestlegung.md §9 Schritt 1). Kein Messlauf, nur kurze erzwungene Partien und Stellungen.

   1. Anker: beide Stellen genau einmal; fehlend oder doppelt bricht ab.
   2. Ohne Haken ist die Kopie gleich dem Original: kurze Partie des alten Harness mit erzwungener Q-Aufgabe, je Stand ein Prozess,
      Rohdump bytegleich.
   3. Mit Haken: erster Protokolleintrag ist die ursprüngliche Aufgabe (Zug, Farbe, Text), Züge bis dahin gleich, die Partie läuft
      ohne Aufgabe weiter; und sie ist Zug für Zug gleich einer Partie, in der die Aufgabe von Anfang an aus ist (kein Verwerfen des
      Baums, kein zusätzlicher Zufall über die ganze Fortsetzung).
   4. Stelle Q an einer Stellung: gespielt wird der Zug der Suche, gleich viele Math.random-Aufrufe mit und ohne Haken, der Baum
      wird an einer passenden Stellung im nächsten Zug wiederverwendet (Wächter `wieder`).
   5. Stelle S an einer gebauten Stellung (alle Züge todgeboren, Rückstand): ohne Haken Aufgabe, mit Haken Protokoll und Pass.
   6. Bericht an Attrappen: Regeln 1 bis 4 aus §7, gemeinsame Ausfallschwelle (31 gültig, 32 ungültig, zwei Gründe zählen einmal),
      Lesart aus §5, Sensitivität mit gekippter Lesart; Seeds der Teile.

   Aufruf:  node tests/aufgabe-q.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, braucht} = require('./rahmen');
const A = require('../auswertung/aufgabe-q/lauf.js');
const R = require('./resign-komi-stellungen');

const wurzel = path.join(__dirname, '..');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabe-q-'));
const alt = path.join(ordner, 'alt');
let bereit = null;
function vorbereitet() {
  if (bereit !== null) return bereit;
  const r = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/aufgabe-q/lauf.js'), 'vorbereiten', '--aus', alt], {encoding: 'utf8'});
  bereit = r.status === 0 ? JSON.parse(r.stdout) : null;
  if (!braucht('GIT_ENGINE', bereit !== null, `ec417085 fehlt im Git-Objektspeicher: ${String(r.stderr).slice(0, 200)}`)) return null;
  return bereit;
}
const SKIP = {skip: 'Commit ec417085 nicht verfügbar (flacher Klon)'};

/* Kurze Partie des alten Harness: erzwungene Q-Aufgabe ab Zug 6 (resignQ −1 macht jeden MCTS-Zug hoffnungslos) */
const ERZWUNGEN = 'mctsFixedSims=6,resignMinMoves=6,resignStreak=1,resignQ=-1';
function harness(html, ki, name, haken) {
  const roh = path.join(ordner, name + '.jsonl'), json = path.join(ordner, name + '.json'), prot = path.join(ordner, name + '-prot.json');
  const args = [...(haken !== undefined ? ['--require', path.join(wurzel, 'auswertung/aufgabe-q/vorlade.js')] : []), path.join(alt, 'ab-harness.js'),
    '--html', html, '--games', '1', '--seed', '7', '--budget', '250', '--maxmoves', '40', '--A', ki, '--B', ki, '--json', json, '--roh', roh];
  const r = spawnSync(process.execPath, args, {encoding: 'utf8', env: {...process.env, AUFGABE_HAKEN: haken ? '1' : '0', AUFGABE_PROTOKOLL: prot}, timeout: 300000});
  if (r.status !== 0) throw new Error(`Harness ${name}: ${String(r.stderr).slice(0, 300)}`);
  return {rohText: fs.readFileSync(roh, 'utf8'), roh: JSON.parse(fs.readFileSync(roh, 'utf8').trim()), json: JSON.parse(fs.readFileSync(json, 'utf8')),
          prot: fs.existsSync(prot) ? JSON.parse(fs.readFileSync(prot, 'utf8')) : null};
}

/* ───── 1. Anker ───── */
test('Anker: beide Stellen genau einmal; fehlend oder doppelt bricht ab', () => {
  if (!vorbereitet()) return SKIP;
  const html = fs.readFileSync(path.join(alt, 'index-original.html'), 'utf8'), k = fs.readFileSync(path.join(alt, 'index-haken.html'), 'utf8');
  pruefeGleich(`${A.zaehle(html, A.ANKER_Q)}/${A.zaehle(html, A.ANKER_S)}`, '1/1', 'je ein Anker im Original');
  pruefeGleich(`${A.zaehle(k, A.ANKER_Q)}/${A.zaehle(k, A.ANKER_S)}`, '0/0', 'in der Kopie ersetzt');
  pruefe(k.includes("globalThis.__aufgabeProtokoll.push({stelle: 'Q'") && k.includes("globalThis.__aufgabeProtokoll.push({stelle: 'S'"), 'beide Haken eingesetzt');
  pruefeGleich(bereit.sha256.index, '05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede', 'index.html von ec417085 wie in der Komi-Untersuchung');
  for (const [name, text, muster] of [
    ['Q fehlt', html.replace(A.ANKER_Q, ''), /Stelle Q: Anker 0-mal/],
    ['S doppelt', html + A.ANKER_S, /Stelle S: Anker 2-mal/]]) {
    let f = null; try { A.kopie(text); } catch (e) { f = e.message; }
    pruefe(f && muster.test(f), `${name}: ${f}`);
  }
});

/* ───── 2. und 3. Harness ───── */
let H = null;
function partien() {
  if (H) return H;
  const orig = path.join(alt, 'index-original.html'), haken = path.join(alt, 'index-haken.html');
  H = {original: harness(orig, ERZWUNGEN, 'original'), kopie: harness(haken, ERZWUNGEN, 'kopie', false),
       mitHaken: harness(haken, ERZWUNGEN, 'mit-haken', true), ohneAufgabe: harness(haken, ERZWUNGEN + ',resignEnabled=0', 'ohne-aufgabe', false)};
  return H;
}
test('Ohne Haken: Kopie gleich Original (Rohdump bytegleich, auch die Aufgabe)', () => {
  if (!vorbereitet()) return SKIP;
  const p = partien();
  pruefe(p.original.roh.aufgabe && /^Q /.test(p.original.json.partien[0].aufgabeGrund || ''), 'Vorbedingung: das Original gibt nach Q auf: ' + p.original.json.partien[0].aufgabeGrund);
  pruefeGleich(p.kopie.rohText, p.original.rohText, 'Rohdump bytegleich');
  pruefeGleich(JSON.stringify(p.kopie.prot), '[]', 'kein Protokolleintrag ohne Haken');
});
test('Mit Haken: erste Aufgabe protokolliert, Züge bis dahin gleich, Partie läuft ohne Aufgabe weiter und gleicht einer Partie mit Aufgabe aus', () => {
  if (!vorbereitet()) return SKIP;
  const p = partien(), o = p.original, h = p.mitHaken, n = o.roh.zuege, p0 = h.prot[0];
  pruefe(p0, 'Protokolleintrag vorhanden');
  pruefeGleich(JSON.stringify({stelle: p0.stelle, mc: p0.mc, farbe: p0.farbe === 1 ? 'S' : 'W', info: p0.info}),
    JSON.stringify({stelle: 'Q', mc: n, farbe: o.roh.aufgabe, info: o.json.partien[0].aufgabeGrund}), 'erster Eintrag ist die ursprüngliche Aufgabe');
  pruefeGleich(JSON.stringify(h.roh.ereignisse.slice(0, n).map(e => [e.farbe, e.idx])), JSON.stringify(o.roh.ereignisse.slice(0, n).map(e => [e.farbe, e.idx])), 'Züge bis zur Aufgabe gleich');
  pruefe(h.roh.aufgabe === null && h.roh.zuege > n, `keine Aufgabe, die Partie läuft weiter (${h.roh.zuege} Züge)`);
  pruefe(h.prot.length > 1, `weitere unterdrückte Aufgaben protokolliert (${h.prot.length})`);
  pruefeGleich(JSON.stringify(h.roh.ereignisse.map(e => [e.farbe, e.idx])), JSON.stringify(p.ohneAufgabe.roh.ereignisse.map(e => [e.farbe, e.idx])),
    'Zug für Zug gleich der Partie mit resignEnabled 0: kein verworfener Baum, kein zusätzlicher Zufall');
  pruefeGleich(h.roh.final_board_hash, p.ohneAufgabe.roh.final_board_hash, 'gleiches Endbrett');
});

/* ───── 4. und 5. Stellungen mit der Kopie ───── */
let E = null;
const kopieEngine = () => E || (E = ladeKI({htmlPfad: path.join(alt, 'index-haken.html'), mitNetz: false}));
function entscheide(G, b, farbe, mc, extraParams, haken, seed = 11) {
  Object.assign(G.PARAMS, G.PARAMS_DEFAULT, {adaptiveBudgetEnabled: 0, mctsFixedSims: 30}, extraParams);
  globalThis.__aufgabeUnterdruecken = !!haken; globalThis.__aufgabeProtokoll = [];
  let s = seed, aufrufe = 0;
  Math.random = () => { aufrufe++; s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const r = G.getAIMove(Uint8Array.from(b), farbe, new Set(), {1: 0, 2: 0}, mc, 'hard', 1, null, null);
  return {r, aufrufe, prot: globalThis.__aufgabeProtokoll.slice()};
}
const D16 = () => { const b = new Uint8Array(361); b[3 * 19 + 3] = 1; return b; };
const QERZW = {resignQ: -1, resignStreak: 1, resignMinMoves: 0};
test('Stelle Q: Zug der Suche, gleich viele Zufallszahlen mit und ohne Haken, Baum an passender Stellung wiederverwendet', () => {
  if (!vorbereitet()) return SKIP;
  const G = kopieEngine();
  G.neueSuchpartie(); const mit = entscheide(G, D16(), 2, 101, QERZW, true);
  G.neueSuchpartie(); const ohne = entscheide(G, D16(), 2, 101, QERZW, false);
  G.neueSuchpartie(); const aus = entscheide(G, D16(), 2, 101, {...QERZW, resignEnabled: 0}, false);
  pruefeGleich(ohne.r.type, 'resign', 'ohne Haken: Aufgabe');
  pruefeGleich(mit.r.type, 'stone', 'mit Haken: Stein');
  pruefeGleich(JSON.stringify([mit.r.x, mit.r.y, mit.r.info]), JSON.stringify([aus.r.x, aus.r.y, aus.r.info]), 'derselbe Zug und dieselbe Begründung wie ohne Aufgabeprüfung');
  pruefeGleich(mit.prot.length === 1 && mit.prot[0].info, ohne.r.info, 'Protokoll mit unverändertem Text der Begründung');
  pruefeGleich(mit.aufrufe, ohne.aufrufe, 'gleich viele Math.random-Aufrufe mit und ohne Haken');
  /* Wiederverwendung: Die Engine übernimmt den Baum nur, wenn der Gegenzug als Kind unter dem gespielten Zug liegt und selbst schon
     Kinder hat (zwei Ebenen expandiert). Dafür 200 Simulationen; gesucht wird ein solcher Gegenzug nahe am gespielten Zug. */
  const VIEL = {mctsFixedSims: 200};
  const paar = (c, haken) => {
    const P = haken ? {...QERZW, ...VIEL} : {...QERZW, ...VIEL, resignEnabled: 0};
    G.neueSuchpartie();
    const z1 = entscheide(G, D16(), 2, 101, P, haken);
    const b2 = Uint8Array.from(D16()); b2[z1.r.y * 19 + z1.r.x] = 2; b2[c] = 1;
    G.leseWurzelWaechter(true);
    const z2 = entscheide(G, b2, 2, 103, P, haken, 23);
    return {z1, z2, w: G.leseWurzelWaechter(true)};
  };
  const erster = paar(0, true).z1.r, zx = erster.x, zy = erster.y;
  const kandidaten = [];
  for (let i = 0; i < 361; i++) if (i !== 3 * 19 + 3 && i !== zy * 19 + zx) kandidaten.push(i);
  kandidaten.sort((a, b) => Math.hypot(a % 19 - zx, Math.floor(a / 19) - zy) - Math.hypot(b % 19 - zx, Math.floor(b / 19) - zy));
  let treffer = null;
  for (const c of kandidaten.slice(0, 60)) { const m = paar(c, true); if (m.w.wieder > 0) { treffer = {c, mit: m}; break; } }
  pruefe(treffer, 'eine passende Stellung gefunden: der Gegenzug liegt zwei Ebenen tief im gespeicherten Baum');
  const ohneA = paar(treffer.c, false);
  pruefe(treffer.mit.w.wieder > 0, `mit vorherigem Eingriff wiederverwendet (wieder ${treffer.mit.w.wieder}, Gegenzug ${treffer.c})`);
  pruefeGleich(`${treffer.mit.w.wieder}/${treffer.mit.z2.r.x},${treffer.mit.z2.r.y}/${treffer.mit.z2.aufrufe}`,
    `${ohneA.w.wieder}/${ohneA.z2.r.x},${ohneA.z2.r.y}/${ohneA.z2.aufrufe}`, 'gleich wie ohne Aufgabeprüfung: Wiederverwendung, Zug und Zufallsverbrauch im nächsten Zug');
});
test('Stelle S: alle Züge todgeboren und Rückstand; ohne Haken Aufgabe, mit Haken Protokoll und Pass', () => {
  if (!vorbereitet()) return SKIP;
  const G = kopieEngine(), b = R.weissHinten(G, 5);
  pruefe(b, 'Stellung „Weiß 5 hinten“');
  const P = {resignAllDeadStreak: 1, resignMinMoves: 0};
  G.neueSuchpartie(); const ohne = entscheide(G, b, 2, 101, P, false);
  G.neueSuchpartie(); const mit = entscheide(G, b, 2, 101, P, true);
  pruefeGleich(`${ohne.r.type}: ${ohne.r.info}`, 'resign: alle Züge todgeboren, 1× in Folge, Rückstand', 'ohne Haken: strukturelle Aufgabe wie im Original');
  pruefeGleich(mit.r.type, 'pass', 'mit Haken: Pass dieses Zweigs');
  pruefe(/alle \d+ legalen Züge wären todgeboren/.test(mit.r.info || ''), 'Begründung des Passes: ' + mit.r.info);
  pruefeGleich(JSON.stringify(mit.prot.map(p => [p.stelle, p.info])), JSON.stringify([['S', ohne.r.info]]), 'Protokoll Stelle S mit unverändertem Text');
});

/* ───── 6. Bericht an Attrappen ───── */
/* 622 Fälle (234 Schwarz, 388 Weiß), je eine kurze, legale Archivfolge; Lauf mit Haken passend dazu */
/* Endbrett-Hash der Attrappe im Format SHA-256 */
const ENDHASH = i => require('crypto').createHash('sha256').update('endbrett-' + i).digest('hex');
function attrappe(gewinne = 0, aendern = () => {}) {
  const G = kopieEngine(), faelle = [], laeufe = {}, wdh = {};
  for (let i = 0; i < 622; i++) {
    const farbe = i < 234 ? 'S' : 'W', seed = 29600000 + i, x = i % 19, y = 1 + Math.floor(i / 19) % 17;
    const folge = farbe === 'S' ? [{farbe: 'S', idx: y * 19 + x}, {farbe: 'W', idx: (y + 1) % 19 * 19 + (x + 5) % 19}]
                                : [{farbe: 'S', idx: y * 19 + x}];
    const sp = A.spiele(G, folge), grund = `Q -0.97 über 5 Züge in Folge · Fläche 1:2 (roh 1:2)`;
    const f = {seed, zuege: folge.length, farbe, grund, hash: A.brettHash(sp.board), gefangene: {S: 0, W: 0}, folge};
    faelle.push(f);
    const zug = {farbe, idx: farbe === 'S' ? 0 : 18}, s = farbe === 'S' ? 1 : -1, gewinnt = i < gewinne;
    const ende = s * (gewinnt ? 3.5 : -3.5);
    const lauf = {seed, konfig: {seed, A: A.SPEC, B: A.SPEC, komi: 7.5, modus: 'standard', budgetMs: 250, abgeschlossen: true, commit: COMMIT},
      roh: {ereignisse: [...folge.map(e => ({...e})), zug, {farbe: farbe === 'S' ? 'W' : 'S', idx: -1}, {farbe, idx: -1}], zuege: folge.length + 3, aufgabe: null, final_board_hash: ENDHASH(i)},
      json: {stand: ende > 0 ? 'B 10 : W 6.5' : 'B 3 : W 6.5', standKomi0: ende > 0 ? 'B 10 : W 6' : 'B 3 : W 6'},
      prot: [{stelle: 'Q', mc: folge.length, farbe: farbe === 'S' ? 1 : 2, info: grund, q: -0.97, serie: 5}],
      gnu: {seed, hash: ENDHASH(i), mit: ende, ohne: ende + 7.5 * (s > 0 ? 1 : -1) * 0, brettOk: true, fehler: []}};
    laeufe[seed] = lauf;
    if (i < 20) wdh[seed] = JSON.parse(JSON.stringify(lauf));
  }
  const archiv = {faelle, sha: {archiv: 'x', ergebnis: 'y'}, ergebnis: {gueltig: true, kopf: {commit: A.STAND}}};
  const t = {faelle, laeufe, wdh, archiv};
  aendern(t);
  return {archiv, laeufe, wdh, teileMeta: t.teileMeta};
}
const COMMIT = 'a'.repeat(40), META = {commit: COMMIT, stand: A.STAND, sha256: {index: 'i', haken: 'h', harness: 's'}};
const teileMeta = modus => Object.fromEntries((modus === 'probe' ? ['probe'] : [...Array.from({length: 25}, (_, t) => String(t)), 'wdh']).map(t => [t, JSON.parse(JSON.stringify(META))]));
const werte = (t, modus = 'haupt') => A.auswerten(kopieEngine(), t.archiv, t.laeufe,
  {modus, commit: COMMIT, ohneShaPruefung: true, wiederholungen: t.wdh, meta: META, teileMeta: t.teileMeta || teileMeta(modus)});
/* Fortsetzung bis zum Zuglimit: 600 Züge, ohne zwei abschließende Pässe */
function zuglimit(l) {
  const ev = l.roh.ereignisse.slice(0, -2);
  while (ev.length < 600) ev.push({farbe: ev.length % 2 ? 'W' : 'S', idx: 200});
  l.roh.ereignisse = ev; l.roh.zuege = 600;
}
test('Bericht: gültig, Lesart nach §5 und Sensitivität', () => {
  if (!vorbereitet()) return SKIP;
  let a = werte(attrappe(0));
  pruefeGleich(a.gruende.join(' | '), '', 'keine Gründe');
  pruefeGleich(`${a.haupt.k}/${a.haupt.n}`, '0/622', 'Hauptwert');
  pruefeGleich(a.lesart, 'Fehlaufgaben sind selten (unter 5 %)', 'Lesart bei 0 von 622');
  a = werte(attrappe(100));
  pruefeGleich(a.lesart, 'Fehlaufgaben sind nicht selten', 'Lesart bei 100 von 622');
  pruefeGleich(`${a.jeFarbe.S.k}/${a.jeFarbe.S.n}`, '100/234', 'je Farbe');
  /* Sensitivität kippt: 10 Siege unter 591 mit Urteil, 31 ohne Urteil */
  a = werte(attrappe(10, t => { for (let i = 600; i < 622; i++) t.laeufe[29600000 + i].gnu = null; for (let i = 300; i < 309; i++) zuglimit(t.laeufe[29600000 + i]); }));
  pruefe(a.gueltig, 'gültig mit 31 ohne Urteil: ' + (a.gruende[0] || ''));
  pruefeGleich(`${a.haupt.k}/${a.haupt.n}`, '10/591', 'Hauptwert ohne die fehlenden');
  pruefeGleich(a.lesart, 'Fehlaufgaben sind selten (unter 5 %)', 'Lesart der Hauptrechnung');
  pruefe(a.sensitivitaet.kippt && a.sensitivitaet.lesartSieg !== a.lesart, `Sensitivität kippt (${a.sensitivitaet.lesartSieg})`);
  pruefe(/Lesart hängt an den fehlenden Fällen/.test(A.bericht(a)), 'der Bericht sagt es');
});
test('Bericht: gemeinsame Ausfallschwelle, Reproduktion, Wiederholung und Eingaben', () => {
  if (!vorbereitet()) return SKIP;
  const ohne = (n, zwei = false) => t => { for (let i = 0; i < n; i++) { const l = t.laeufe[29600000 + 100 + i]; l.gnu = null; if (zwei && i === 0) zuglimit(l); } };
  let a = werte(attrappe(0, ohne(31, true)));
  pruefe(a.gueltig && a.ohneUrteil.length === 31, `31 ohne Urteil gültig, eine davon mit zwei Gründen (${a.ohneUrteil.length}); ${a.gruende[0] || ''}`);
  a = werte(attrappe(0, ohne(32)));
  pruefe(!a.gueltig && a.gruende.some(g => /Regel 3: 32 Partien ohne Urteil, höchstens 31/.test(g)), '32 ungültig');
  a = werte(attrappe(0, t => { for (let i = 0; i < 16; i++) t.laeufe[29600000 + i].gnu = null; for (let i = 0; i < 16; i++) zuglimit(t.laeufe[29600000 + 50 + i]); }));
  pruefe(!a.gueltig && a.gruende.some(g => /Regel 3: 32/.test(g)), 'Gründe zusammen: 16 GNU Go + 16 Zuglimit = 32 ungültig');
  for (const [name, f, muster] of [
    ['Zugfolge', t => { t.laeufe[29600005].roh.ereignisse[0].idx = 360; }, /Regel 2: Seed 29600005: Zugfolge weicht bei Zug 1/],
    ['Protokoll', t => { t.laeufe[29600006].prot[0].info = 'Q -0.50 anders'; }, /Regel 2: Seed 29600006: erster Protokolleintrag/],
    ['kein Protokoll', t => { t.laeufe[29600007].prot = []; }, /Regel 2: Seed 29600007: kein Protokolleintrag/],
    ['Aufgabe trotz Haken', t => { t.laeufe[29600008].roh.aufgabe = 'S'; }, /Regel 2: Seed 29600008: Aufgabe trotz Haken/],
    ['Hash', t => { t.archiv.faelle[9].hash = 'falsch'; }, /Regel 2: Seed 29600009: Brett-Hash/],
    ['Wiederholung', t => { t.wdh[29600003].json.stand = 'B 1 : W 2'; }, /Regel 4: Seed 29600003: Wiederholung weicht ab/],
    ['Wiederholung fehlt', t => { delete t.wdh[29600004]; }, /Regel 4: Seed 29600004: Wiederholung fehlt/],
    ['Teil fehlt', t => { delete t.laeufe[29600400]; }, /Regel 1: Seed 29600400: Teil fehlt/],
    ['Konfiguration', t => { t.laeufe[29600401].konfig.A = 'mctsFixedSims=60'; }, /Regel 1: Seed 29600401: Konfiguration/],
    ['Zahl der Fälle', t => { t.archiv.faelle.pop(); }, /Regel 1: 621 Q-Aufgaben/],
    ['Stand', t => { t.archiv.ergebnis.kopf.commit = 'b'.repeat(40); }, /Regel 1: ergebnis.json/],
    /* Review zu #539 */
    ['Wiederholung: GNU Go anders', t => { t.wdh[29600002].gnu.mit = -t.wdh[29600002].gnu.mit; }, /Regel 4: Seed 29600002: Wiederholung weicht ab/],
    ['Wiederholung: GNU Go fehlt', t => { t.wdh[29600001].gnu = null; }, /Regel 4: Seed 29600001: Wiederholung weicht ab/],
    ['Werkzeug-Commit eines Teils', t => { t.teileMeta = teileMeta('haupt'); t.teileMeta['7'].commit = 'c'.repeat(40); }, /Regel 1: Teil 7 trägt Werkzeug-Commit c{40}, verlangt a{40}/],
    ['Kennung fehlt', t => { t.teileMeta = teileMeta('haupt'); delete t.teileMeta.wdh; }, /Regel 1: Kennung des Teils wdh fehlt/],
    ['andere Kopie in einem Teil', t => { t.teileMeta = teileMeta('haupt'); t.teileMeta['3'].sha256.haken = 'anders'; }, /Regel 1: Teil 3: andere Dateien/],
    ['abgeschnitten', t => { const l = t.laeufe[29600011]; l.roh.ereignisse = l.roh.ereignisse.slice(0, -2); l.roh.zuege -= 2; }, /Regel 2: Seed 29600011: Fortsetzung endet bei Zug \d+ ohne zwei Pässe/],
    /* zweites Review zu #539 */
    ['gleicher GNU-Go-Fehler in Original und Wiederholung', t => { for (const l of [t.laeufe[29600015], t.wdh[29600015]]) l.gnu = {fehler: ['Zeitüberschreitung'], brettOk: false, mit: null, ohne: null}; },
     /Regel 4: Seed 29600015: Wiederholung ohne Urteil des Schiedsrichters/],
    ['Commit einer einzelnen Partie', t => { t.laeufe[29600402].konfig.commit = 'd'.repeat(40); }, /Regel 1: Seed 29600402: Partie trägt Commit d{40}, verlangt a{40}/],
    /* drittes Review zu #539 */
    ['Commit einer einzelnen Wiederholung', t => { t.wdh[29600016].konfig.commit = 'e'.repeat(40); }, /Regel 4: Wiederholung Seed 29600016: Partie trägt Commit e{40}, verlangt a{40}/],
    ['Seed einer einzelnen Wiederholung', t => { t.wdh[29600017].konfig.seed = 29600999; }, /Regel 4: Wiederholung Seed 29600017: Konfiguration weicht ab/],
    /* Review vor Lauf 3: vertauschte Urteile zweier Partien außerhalb der ersten 20 */
    ['vertauschte Urteile', t => { const a = t.laeufe[29600024], b = t.laeufe[29600300]; [a.gnu, b.gnu] = [b.gnu, a.gnu]; },
     /Regel 1: Seed 29600024: Urteil von GNU Go trägt Seed 29600300/],
    ['Urteil zu anderer Endstellung', t => { t.laeufe[29600301].gnu.hash = ENDHASH(0); }, /Regel 1: Seed 29600301: Urteil von GNU Go gehört zu einer anderen Endstellung/],
    ['Urteil ohne Seed', t => { delete t.laeufe[29600302].gnu.seed; }, /Regel 1: Seed 29600302: Urteil von GNU Go trägt Seed undefined/],
    /* Review zu #541: fehlende oder leere Hashes */
    ['beide Hashes fehlen', t => { delete t.laeufe[29600303].gnu.hash; delete t.laeufe[29600303].roh.final_board_hash; }, /Regel 1: Seed 29600303: Endbrett-Hash des Harness fehlt/],
    ['beide Hashes leer', t => { t.laeufe[29600304].gnu.hash = ''; t.laeufe[29600304].roh.final_board_hash = ''; }, /Regel 1: Seed 29600304: Urteil von GNU Go ohne gültigen Hash/],
    ['Hash kein SHA-256', t => { t.laeufe[29600305].gnu.hash = t.laeufe[29600305].roh.final_board_hash = 'x'.repeat(64); }, /Regel 1: Seed 29600305: Endbrett-Hash des Harness fehlt oder ist kein SHA-256/],
    ['zuege passt nicht', t => { t.laeufe[29600012].roh.zuege = 7; }, /Regel 1: Seed 29600012: zuege 7 passt nicht/],
  ]) { a = werte(attrappe(0, f)); pruefe(!a.gueltig && a.gruende.some(g => muster.test(g)), `${name}: ${a.gruende[0] || 'gültig'}`); }
  a = A.auswerten(kopieEngine(), attrappe(0).archiv, attrappe(0).laeufe, {modus: 'haupt', commit: COMMIT, meta: {stand: A.STAND, sha256: {index: 'x', harness: 'y'}}, wiederholungen: attrappe(0).wdh, teileMeta: teileMeta('haupt')});
  pruefe(!a.gueltig && a.gruende.some(g => /Regel 1: Archiv SHA-256/.test(g)) && a.gruende.some(g => /index.html von ec417085/.test(g)), 'SHA-256 von Archiv und index.html geprüft');
  pruefe(a.gruende.some(g => /ab-harness.js von ec417085 fehlt oder seine SHA-256 weicht ab/.test(g)), 'SHA-256 des alten Harness gegen den Sollwert geprüft');
  a = A.auswerten(kopieEngine(), attrappe(0).archiv, attrappe(0).laeufe, {modus: 'haupt', commit: COMMIT, meta: {stand: A.STAND, sha256: {index: A.SHA_INDEX, harness: A.SHA_HARNESS}},
    wiederholungen: attrappe(0).wdh, teileMeta: Object.fromEntries(Object.keys(teileMeta('haupt')).map(t => [t, {commit: COMMIT, stand: A.STAND, sha256: {index: A.SHA_INDEX, harness: A.SHA_HARNESS}}]))});
  pruefe(!a.gruende.some(g => /SHA-256 weicht ab/.test(g) && /index|Harness|harness/.test(g)), 'mit den Sollwerten keine Meldung zu index.html und Harness: ' + a.gruende.filter(g => /ec417085/.test(g)).join(' | '));
  /* reguläres Ende genau bei Zug 600: zwei Pässe als Züge 599 und 600 (Review zu #539) */
  a = werte(attrappe(0, t => { const l = t.laeufe[29600030]; const ev = l.roh.ereignisse.slice(0, -2);
    while (ev.length < 598) ev.push({farbe: ev.length % 2 ? 'W' : 'S', idx: 200});
    ev.push({farbe: 'S', idx: -1}, {farbe: 'W', idx: -1}); l.roh.ereignisse = ev; l.roh.zuege = 600; }));
  pruefe(a.gueltig && !a.ohneUrteil.some(e => e.seed === 29600030), 'Ende mit zwei Pässen bei Zug 600 ist regulär, mit Urteil: ' + (a.gruende[0] || ''));
  /* Gegenprobe: Vorzeichen vollständig, auch Gleichstand ohne Komi */
  a = werte(attrappe(0, t => { t.laeufe[29600031].gnu.ohne = 0; }));
  pruefe(a.harnessUebereinstimmung.abweichend.includes(29600031), 'Gleichstand bei GNU Go, Niederlage im Harness: keine Übereinstimmung');
  pruefeGleich(a.harnessUebereinstimmung.gleich, 621, 'die übrigen 621 stimmen überein');
  a = werte(attrappe(0), 'probe');
  pruefe(a.gueltig && a.faelle === 20, 'Probe: die ersten 20 Fälle, ohne Wiederholung');
  pruefe(/Reproduktionsprobe gültig/.test(A.bericht(a)), 'Probe-Bericht');
});
test('Seeds: 25 Teile decken alle 622 Q-Aufgaben genau einmal; Archiv wie festgelegt', () => {
  const arch = A.liesArchiv();
  pruefeGleich(`${arch.faelle.length}/${arch.faelle.filter(f => f.farbe === 'S').length}`, '622/234', '622 Fälle, 234 Schwarz');
  pruefeGleich(arch.sha.archiv, '7c84e890ef4b33c79a56c807e8657832b97ab052cdc904d3ccb1bd516d65f039', 'SHA-256 des Archivs');
  const alle = [];
  for (let t = 0; t < A.TEILE; t++) alle.push(...A.seedsTeil(arch.faelle, t));
  pruefeGleich(alle.sort((a, b) => a - b).join(), arch.faelle.map(f => f.seed).join(), 'jede Q-Aufgabe genau einmal');
});
test('Workflow wie festgelegt', () => {
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/aufgabe-q.yml'), 'utf8');
  pruefe(/workflow_dispatch:/.test(w) && /modus:/.test(w) && /- probe/.test(w) && /- haupt/.test(w), 'nur manuell, Modi probe und haupt');
  pruefe(/fetch-depth: 0/.test(w) && /lauf\.js vorbereiten/.test(w) && /lauf\.js partie/.test(w) && /lauf\.js schiedsrichter/.test(w), 'alte Dateien, Partie und Schiedsrichter');
  pruefe(/lauf\.js bericht/.test(w) && /\|\| status=\$\?/.test(w) && /ergebnisse\/aufgabe-q-/.test(w), 'Bericht mit abgefangenem Exit, Ergebnisbranch');
  pruefe(!/ubuntu-latest/.test(w) && /ubuntu-24\.04/.test(w), 'Runner gepinnt');
});

laufeTests('Aufgabe nach Q: Werkzeug, Eingriff, Bericht').then(ok => process.exit(ok ? 0 : 1));
