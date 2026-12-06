// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Korrektur Gruppe 2 (docs/korrektur-gruppe2-vorabfestlegung.md §4), im Prozess und im GTP-Adapter:

   Befund 1, Superko über die Brettbelegung
     1. B16, Q5, E18, M5, N19 auf leerem Brett, Schwarz beginnt: S7 ist der sechste Zug und von Weiß.
        Der Hash ist danach 0 wie beim leeren Brett (die Tabelle ist unverändert). Mit
        Stellungsgeschichte ist S7 legal, mit reiner Hash-Menge (alter Weg) nicht.
     2. Die Geschichte erreicht getLegalMoves an der Wurzel von getAIMove: der Vergleich der Bretter
        wird dort aufgerufen, und S7 steht unter den legalen Zügen.
     3. Eine echte Wiederholung (Ko ohne Ko-Punkt) bleibt verboten.
     4. Ohne Kollision gleich: an allen Stellungen einer archivierten Partie ist die Liste legaler
        Züge mit Stellungsgeschichte gleich der mit Hash-Menge.
     5. Gepackte Bretter: Hin und zurück, zwei Bretter mit demselben Hash bleiben zwei Stellungen.
     6. gtp-ki.js: `play w S7` nach den fünf Vorzügen wird angenommen (am alten Adapter abgelehnt).
     6a. Text der Brettgeschichte für den Fehlerbericht (bretterAlsText / bretterAusText): hin und
        zurück exakt, und eine daraus gebaute Stellungsgeschichte lässt S7 zu (Review zu #409).

   Befund 3, Ebene 11 und 12 des Endspiel-Netzes nach einem Pass wie in den Lehrdaten
     7. Echte Stellungen ab Zug 80, Gegner hat gepasst: Mit zugKontext ist die ganze Netzeingabe gleich
        der von auswertung/lerner-merkmale.js mit letzt = -1 und vorletzt = eigener Vorzug (Ebene 11
        leer, Ebene 12 der eigene Stein), auch wenn die Engine den Vorzug nicht selbst gespielt hat.
     8. Ohne Pass: gleich dem Exporter mit letzt und vorletzt aus der Zugfolge.
     9. netzZugKontext = 0: Netzeingabe und gewählter Zug bitgleich zum Aufruf ohne zugKontext; dort
        steht wie bisher der eigene Stein in Ebene 11 und Ebene 12 ist leer (Hazeberrys Befund).
    10. gtp-ki.js mit frei gewählten Farben: Die Zugmerkmale beziehen sich auf die Farbe von genmove
        (play b R5, play b Q5, genmove w: Ebene 11 Q5, Ebene 12 leer; am alten Adapter R5 in Ebene 12).

   Aufruf:  node tests/korrektur-gruppe2.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML} = require('./rahmen');
const M = require('../auswertung/lerner-merkmale.js');
const LD = require('../auswertung/lerner-daten.js');
const LP = require('../auswertung/lerner-pruefung.js');

const HTML = process.argv[2] || STANDARD_HTML;
const wurzel = path.join(__dirname, '..');
const K = ladeKI({htmlPfad: HTML, mitNetz: false});
const DEFAULT = JSON.parse(JSON.stringify(K.PARAMS));
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const punkt = s => (19 - parseInt(s.slice(1), 10)) * 19 + SPALTEN.indexOf(s[0]);
const FOLGE = ['B16', 'Q5', 'E18', 'M5', 'N19'];

/* Brett nach den fünf Vorzügen, mit Stellungsgeschichte und Hash-Menge */
function vorS7() {
  const b = new Uint8Array(361);
  const g = new K.Stellungsgeschichte().add(K.computeZobrist(b), b), menge = new Set([K.computeZobrist(b)]);
  FOLGE.forEach((m, n) => { b[punkt(m)] = n % 2 ? 2 : 1; g.add(K.computeZobrist(b), b); menge.add(K.computeZobrist(b)); });
  return {b, g, menge};
}

/* ───── Befund 1 ───── */
test('S7 (Weiß, sechster Zug): Hash 0 wie das leere Brett, legal mit Stellungsgeschichte, nicht mit Hash-Menge', () => {
  const {b, g, menge} = vorS7();
  const nach = Uint8Array.from(b); nach[punkt('S7')] = 2;
  pruefeGleich(K.computeZobrist(nach), 0, 'Hash nach S7 ist 0 (Schlüsseltabelle unverändert)');
  pruefeGleich(K._wiederholt(g, nach), false, 'keine Wiederholung nach der Belegung');
  pruefeGleich(K._wiederholt(menge, nach), true, 'Hash-Menge hält es für eine Wiederholung (alter Weg)');
  pruefe(K.getLegalMoves(b, 2, g, null).some(m => m.idx === punkt('S7')), 'S7 legal mit Stellungsgeschichte');
  pruefe(!K.getLegalMoves(b, 2, menge, null).some(m => m.idx === punkt('S7')), 'S7 fehlt mit Hash-Menge');
});

test('Die Stellungsgeschichte erreicht getLegalMoves an der Wurzel von getAIMove', () => {
  const {b, g} = vorS7();
  let vergleiche = 0, s7Gesehen = false;
  const orig = g.enthaelt;
  g.enthaelt = function (brett, hash) {
    vergleiche++;
    if (brett[punkt('S7')] === 2) s7Gesehen = true;
    return orig.call(this, brett, hash);
  };
  Object.assign(K.PARAMS, DEFAULT, {mctsFixedSims: 20, adaptiveBudgetEnabled: 0, mctsTreeReuse: 0, resignEnabled: 0});
  Math.random = LP.mulberry32(7);
  const r = K.getAIMove(Uint8Array.from(b), 2, g, {1: 0, 2: 0}, 5, 'hard', 1, null, punkt('N19'));
  Object.assign(K.PARAMS, DEFAULT);
  pruefe(vergleiche > 0, `Brettvergleich in der Suche aufgerufen (${vergleiche}×)`);
  pruefe(s7Gesehen, 'der Kandidat S7 wurde über die Belegung geprüft, nicht über den Hash allein');
  pruefe(r && (r.type === 'stone' || r.type === 'pass'), 'getAIMove liefert einen Zug');
});

test('Eine echte Wiederholung bleibt verboten (Ko ohne Ko-Punkt), mit Geschichte wie mit Hash-Menge', () => {
  /*   x: 0 1 2 3          S0: Schwarz (1,0) (0,1) (2,1) (1,2), Weiß (2,0) (3,1) (2,2).
     y0: . B W .          Weiß schlägt mit (1,1) den schwarzen Stein (2,1): S1.
     y1: B . B W          Schwarz auf (2,1) schlüge zurück und stellte S0 wieder her.
     y2: . B W .   */
  const i = (x, y) => y * 19 + x;
  const s0 = new Uint8Array(361);
  for (const [x, y] of [[1, 0], [0, 1], [2, 1], [1, 2]]) s0[i(x, y)] = 1;
  for (const [x, y] of [[2, 0], [3, 1], [2, 2]]) s0[i(x, y)] = 2;
  const s1 = Uint8Array.from(s0); s1[i(1, 1)] = 2;
  pruefeGleich(K.removeDeadGroups(s1, 1, i(1, 1)), 1, 'Weiß schlägt einen Stein');
  const g = new K.Stellungsgeschichte().add(K.computeZobrist(s0), s0).add(K.computeZobrist(s1), s1);
  const menge = new Set([K.computeZobrist(s0), K.computeZobrist(s1)]);
  pruefe(!K.getLegalMoves(s1, 1, g, null).some(m => m.idx === i(2, 1)), 'Rückschlag verboten (Stellungsgeschichte)');
  pruefe(!K.getLegalMoves(s1, 1, menge, null).some(m => m.idx === i(2, 1)), 'Rückschlag verboten (Hash-Menge)');
});

test('Ohne Kollision gleich: legale Züge einer ganzen archivierten Partie mit Geschichte wie mit Hash-Menge', () => {
  const partie = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(wurzel, 'docs', 'daten', 'muster-endspiel-pruef.jsonl.gz'))).toString('utf8').split('\n')[0]);
  const vonGtp = s => (!s || /^pass$/i.test(s)) ? -1 : punkt(s.toUpperCase());
  const b = new Uint8Array(361), zuerst = partie.beginnt === 'S' ? 1 : 2;
  for (const s of partie.vorgabeSteine || []) b[vonGtp(s)] = 1;
  const g = new K.Stellungsgeschichte().add(K.computeZobrist(b), b), menge = new Set([K.computeZobrist(b)]);
  let geprueft = 0, abweichend = 0;
  for (let k = 0; k < partie.zuege.length; k++) {
    const c = k % 2 === 0 ? zuerst : 3 - zuerst;
    const a = K.getLegalMoves(b, c, g, null).map(m => m.idx).join(), z = K.getLegalMoves(b, c, menge, null).map(m => m.idx).join();
    geprueft++; if (a !== z) abweichend++;
    const p = vonGtp(partie.zuege[k]);
    if (p < 0) continue;
    b[p] = c; K.removeDeadGroups(b, 3 - c, p);
    g.add(K.computeZobrist(b), b); menge.add(K.computeZobrist(b));
  }
  pruefe(geprueft > 100, `${geprueft} Stellungen geprüft`);
  pruefeGleich(abweichend, 0, 'keine Stellung mit verschiedener Zugliste');
});

test('Gepackte Bretter: hin und zurück, gleicher Hash bei verschiedenen Brettern bleibt zwei Stellungen', () => {
  const {b} = vorS7();
  const leer = new Uint8Array(361), s7 = Uint8Array.from(b); s7[punkt('S7')] = 2;
  const hashes = [K.computeZobrist(leer), K.computeZobrist(s7)];
  pruefeGleich(hashes[0], hashes[1], 'beide Hash 0');
  const gepackt = K.packeBretter([leer, s7]);
  pruefeGleich(gepackt.length, 2 * 361, 'Länge');
  const g = K.Stellungsgeschichte.aus(hashes, gepackt);
  pruefeGleich(g.size, 2, 'zwei Stellungen');
  pruefe(g.enthaelt(leer) && g.enthaelt(s7), 'beide enthalten');
  const ohne = Uint8Array.from(s7); ohne[punkt('B16')] = 0;
  pruefe(!g.enthaelt(ohne), 'ein drittes Brett nicht');
  pruefeGleich(K.Stellungsgeschichte.aus(hashes, [leer, s7]).size, 2, 'auch aus einem Array von Brettern');
  const k = g.kopie(); k.add(K.computeZobrist(ohne), ohne);
  pruefe(g.size === 2 && k.size === 3, 'Kopie ist unabhängig');
});

test('gtp-ki.js: play w S7 nach den fünf Vorzügen wird angenommen', () => {
  const p = spawnSync(process.execPath, [path.join(wurzel, 'gtp-ki.js'), '--html', HTML, '--ki', 'mctsFixedSims=2,resignEnabled=0'],
    {input: ['play b B16', 'play w Q5', 'play b E18', 'play w M5', 'play b N19', 'play w S7', 'list_stones white', 'quit'].join('\n') + '\n',
     encoding: 'utf8', timeout: 120000});
  const a = p.stdout.split('\n\n').filter(Boolean).map(x => x.trim());
  pruefeGleich(a[5], '=', 'play w S7 angenommen: ' + a[5]);
  pruefeGleich(a[6], '= S7 M5 Q5', 'Weiß hat S7, M5, Q5');
});

test('Brettgeschichte als Text (Fehlerbericht): hin und zurück exakt, S7 bleibt legal', () => {
  const b = new Uint8Array(361), bretter = [Uint8Array.from(b)], hashes = [K.computeZobrist(b)];
  for (const [n, m] of [...FOLGE, 'S7'].entries()) { b[punkt(m)] = n % 2 ? 2 : 1; bretter.push(Uint8Array.from(b)); hashes.push(K.computeZobrist(b)); }
  /* ein Schlag dazu, damit auch ein Punkt wieder leer wird */
  const mitSchlag = Uint8Array.from(b); mitSchlag[punkt('S7')] = 0; mitSchlag[punkt('T7')] = 1;
  bretter.push(mitSchlag); hashes.push(K.computeZobrist(mitSchlag));
  const text = K.bretterAlsText(bretter);
  pruefe(/^B1;[012]{361}(;[0-9=,]*)+$/.test(text), 'Format B1, erstes Brett ganz, danach Änderungen');
  pruefe(text.length < 500, `kurz (${text.length} Zeichen für ${bretter.length} Stellungen)`);
  const zurueck = K.bretterAusText(text);
  pruefeGleich(zurueck.length, bretter.length, 'gleich viele Bretter');
  pruefe(zurueck.every((x, k) => gleichesB(x, bretter[k])), 'jedes Brett exakt');
  pruefeGleich(K.bretterAusText(K.bretterAlsText([])).length, 0, 'leere Geschichte');
  /* Die Nachstellung aus dem Text: vor S7 (sechs Stellungen) ist S7 legal, aus den Hashes allein nicht. */
  const g = K.Stellungsgeschichte.aus(hashes.slice(0, 6), K.bretterAlsText(bretter.slice(0, 6)));
  pruefe(K.getLegalMoves(bretter[5], 2, g, null).some(m => m.idx === punkt('S7')), 'S7 legal aus dem Text');
  pruefe(!K.getLegalMoves(bretter[5], 2, new Set(hashes.slice(0, 6)), null).some(m => m.idx === punkt('S7')), 'aus den Hashes allein nicht (alter Bericht)');
  let fehler = null; try { K.bretterAusText('B2;0'); } catch (e) { fehler = e.message; }
  pruefe(fehler && /Format/.test(fehler), 'ein unbekanntes Format wird abgelehnt');
});
function gleichesB(a, b) { for (let i = 0; i < 361; i++) if (a[i] !== b[i]) return false; return true; }

/* ───── Befund 3 ───── */
const PARTIE = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(wurzel, 'docs', 'daten', 'muster-endspiel-pruef.jsonl.gz'))).toString('utf8').split('\n')[0]);
const STELLUNGEN = LD.stellungen(K, PARTIE, 80, true).filter((_, i) => i % 7 === 0).filter(s => s.vorletzt >= 0).slice(0, 5);

/* Ein KI-Zug mit festem Zufall; die Netzeingabe steht danach in _enPuffer. */
function kiZug(s, {lastMove, extra, netzZugKontext = 1}) {
  Object.assign(K.PARAMS, DEFAULT, {mctsFixedSims: 40, adaptiveBudgetEnabled: 0, mctsTreeReuse: 0, resignEnabled: 0, netzZugKontext});
  K.neuePartie && K.neuePartie();
  globalThis.endspielNetzMerke(1, -1, -10); globalThis.endspielNetzMerke(2, -1, -10);   /* Engine kennt keinen eigenen Vorzug */
  Math.random = LP.mulberry32((s.k * 977 + 13) >>> 0);
  const r = K.getAIMove(Uint8Array.from(s.b), s.c, new Set(), {1: 0, 2: 0}, s.k, 'hard', 1, s.ko >= 0 ? s.ko : null, lastMove, extra);
  Object.assign(K.PARAMS, DEFAULT);
  return {zug: r.type === 'stone' ? r.y * 19 + r.x : r.type, puffer: Uint8Array.from(K._enPuffer)};
}
const gleich = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const ebene = (p, e) => { const o = []; for (let i = 0; i < 361; i++) if (p[e * 361 + i]) o.push(i); return o; };

test('Nach einem Pass des Gegners: Netzeingabe gleich den Lehrdaten (Ebene 11 leer, Ebene 12 eigener Vorzug)', () => {
  pruefe(STELLUNGEN.length >= 3, `${STELLUNGEN.length} Stellungen ab Zug 80`);
  for (const s of STELLUNGEN) {
    /* Der Gegner hat gepasst; letzter gesetzter Stein ist der eigene Vorzug (wie R5 in Hazeberrys Befund). */
    const r = kiZug(s, {lastMove: s.vorletzt, extra: {gegnerPasste: true, wertung: 'flaeche', komi: 7.5, zugKontext: {gegnerzug: -1, eigenerVorzug: s.vorletzt}}});
    const soll = M.ebenen(K, s.b, s.c, -1, s.vorletzt, s.ko, s.k, new Uint8Array(M.EBENEN * 361));
    pruefe(gleich(r.puffer, soll), `Zug ${s.k}: ganze Netzeingabe gleich dem Exporter`);
    pruefeGleich(ebene(r.puffer, 11).length, 0, `Zug ${s.k}: Ebene 11 leer`);
    pruefeGleich(ebene(r.puffer, 12).join(), String(s.vorletzt), `Zug ${s.k}: Ebene 12 der eigene Vorzug`);
  }
});

test('Ohne Pass: Netzeingabe gleich den Lehrdaten mit letztem Zug und Zug davor', () => {
  for (const s of STELLUNGEN) {
    const r = kiZug(s, {lastMove: s.letzt >= 0 ? s.letzt : null, extra: {zugKontext: {gegnerzug: s.letzt, eigenerVorzug: s.vorletzt}}});
    const soll = M.ebenen(K, s.b, s.c, s.letzt, s.vorletzt, s.ko, s.k, new Uint8Array(M.EBENEN * 361));
    pruefe(gleich(r.puffer, soll), `Zug ${s.k}: ganze Netzeingabe gleich dem Exporter`);
  }
});

test('netzZugKontext = 0: Netzeingabe und Zug bitgleich zum alten Weg (Ebene 11 eigener Stein, Ebene 12 leer)', () => {
  for (const s of STELLUNGEN) {
    const zk = {gegnerPasste: true, wertung: 'flaeche', komi: 7.5, zugKontext: {gegnerzug: -1, eigenerVorzug: s.vorletzt}};
    const aus = kiZug(s, {lastMove: s.vorletzt, extra: zk, netzZugKontext: 0});
    const alt = kiZug(s, {lastMove: s.vorletzt, extra: {gegnerPasste: true, wertung: 'flaeche', komi: 7.5}, netzZugKontext: 0});
    pruefe(gleich(aus.puffer, alt.puffer), `Zug ${s.k}: Netzeingabe bitgleich`);
    pruefeGleich(aus.zug, alt.zug, `Zug ${s.k}: gleicher Zug`);
    pruefeGleich(ebene(aus.puffer, 11).join(), String(s.vorletzt), `Zug ${s.k}: Ebene 11 eigener Stein (alter Weg)`);
    pruefeGleich(ebene(aus.puffer, 12).length, 0, `Zug ${s.k}: Ebene 12 leer (alter Weg)`);
  }
});

test('gtp-ki.js: Zugmerkmale relativ zur Farbe von genmove, auch bei frei gewählten Farben', () => {
  const lauf = befehle => {
    const p = spawnSync(process.execPath, [path.join(wurzel, 'gtp-ki.js'), '--html', HTML, '--ki', 'mctsFixedSims=2,resignEnabled=0'],
      {input: [...befehle, 'quit'].join('\n') + '\n', encoding: 'utf8', timeout: 120000, env: {...process.env, GTP_KI_DIAG: '1'}});
    const z = /zugKontext (\{.*\})/.exec(p.stderr || '');
    return z ? JSON.parse(z[1]) : {fehlt: p.stderr};
  };
  const R5 = punkt('R5'), Q5 = punkt('Q5');
  const faelle = [
    [['play b R5', 'play b Q5', 'genmove w'], {gegnerzug: Q5, eigenerVorzug: -1}, 'zweimal Schwarz, dann Weiß (Review)'],
    [['play b R5', 'genmove b'], {gegnerzug: -1, eigenerVorzug: R5}, 'Schwarz zweimal: wie ein Pass von Weiß'],
    [['play b R5', 'play w pass', 'genmove b'], {gegnerzug: -1, eigenerVorzug: R5}, 'R5-Fall mit echtem Pass'],
    [['play b R5', 'play w Q5', 'genmove b'], {gegnerzug: Q5, eigenerVorzug: R5}, 'abwechselnd: letzter Zug und Zug davor'],
    [['genmove w'], {gegnerzug: -1, eigenerVorzug: -1}, 'leere Partie'],
  ];
  for (const [befehle, soll, name] of faelle)
    pruefeGleich(JSON.stringify(lauf(befehle)), JSON.stringify(soll), name);
});

test('netzZugKontext ist ein Parameter mit Standard 1', () => {
  pruefeGleich(K.PARAMS_DEFAULT.netzZugKontext, 1, 'Standard 1');
});

laufeTests('Korrektur Gruppe 2: Superko über die Belegung, Zugmerkmale nach Pass').then(ok => process.exit(ok ? 0 : 1));
