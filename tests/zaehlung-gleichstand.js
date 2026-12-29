// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Gleich schwache Gruppen in toteSteineAmEnde (docs/zaehlung-gleichstand-vorabfestlegung.md) und das Werkzeug der Archivrechnung.

     1. gleichstand aus: bitgleich mit dem Stand vor der Änderung (ac843760), an 300 Zufallsbrettern mit festem Seed.
     2. gleichstand an: in allen acht Lagen und mit vertauschten Farben dieselbe Tot-Menge, an gezeichneten Stellungen und Zufallsbrettern.
     3. Ist der schwächste Verband eindeutig, ändert die neue Regel nichts.
     4. Werkzeug: Auswahl der Partien, Stand, Gültigkeit und Entscheidung nach §5.

   Aufruf:  node tests/zaehlung-gleichstand.js [pfad/zur/index.html] */
'use strict';
const crypto = require('crypto');
const {ladeKI, test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const W = require('../auswertung/zaehlung-gleichstand/lauf.js');

const E = ladeKI({htmlPfad: process.argv[2] || undefined, mitNetz: false}), N = 361, L = 'ABCDEFGHJKLMNOPQRST';
const alt = b => E.toteSteineAmEnde(b), neu = b => E.toteSteineAmEnde(b, undefined, undefined, false, true);
const name = i => L[i % 19] + (19 - Math.floor(i / 19)), liste = t => [...t].flatMap((x, i) => (x ? [name(i)] : [])).join(' ');
/* x Schwarz, o Weiß, . leer; oben links = A19. Die letzte Zeile füllt nach unten auf. */
const zeichne = (zeilen, unten = '') => { const b = new Uint8Array(N); for (let y = 0; y < 19; y++) [...(zeilen[y] ?? unten)].forEach((c, x) => { b[y * 19 + x] = c === 'x' ? 1 : c === 'o' ? 2 : 0; }); return b; };

/* Zwei Gruppen mit je vier Steinen und denselben zwei Freiheiten D19 und C18, außen lebende Steine beider Farben */
const SEKI = zeichne(['oxx.ox', 'ox.oox', 'oxoxxx', 'oox'], '.ox');
/* Dasselbe Seki, dazu ein toter schwarzer Stein B11 im weißen Gebiet daneben. Er ist stärker als die Seki-Gruppen (drei Freiheiten). */
const SEKI_TOT = zeichne(['ooxx.ox', 'oox.oox', 'ooxoxxx', 'ooox', '..ox', '..ox', '..ox', '..ox', '.xox'], '..ox');
const EINZELN = zeichne(['.......xo', '..x....xo', '.....o.xo', '.......xo', 'xxxxxxxxo', 'ooooooooo']);
const ZWEI = zeichne(['.......xo', '..o....xo', '.....o.xo', '.......xo', 'xxxxxxxxo', 'ooooooooo']);

let zufall;
const zieh = () => ((zufall = (zufall * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
function zufallsbrett() {
  const b = new Uint8Array(N), p = 0.35 + 0.5 * zieh();
  for (let j = 0; j < N; j++) {
    const i = Math.floor(zieh() * N);
    if (b[i] || zieh() > p) continue;
    const c = 1 + (j & 1); b[i] = c; E.removeDeadGroups(b, 3 - c, i);
    if (!E.floodFill(b, i).liberties.length) b[i] = 0;
  }
  return b;
}
const varianten = (b, regel) => { const m = new Set(); for (let k = 0; k < 8; k++) for (const f of [false, true]) m.add(W.zurueck(regel(W.drehe(b, k, f)), k).join('')); return m.size; };

test('aus: bitgleich mit ac843760 an 300 Zufallsbrettern', () => {
  zufall = 12345; const h = crypto.createHash('sha256');
  for (let r = 0; r < 300; r++) h.update(Buffer.from(alt(zufallsbrett())));
  pruefeGleich(h.digest('hex'), 'bdb172a4870d8c43c275ea45dd6144607d6d28e97d5846d23b88e0a9bb8c82f0', 'Tot-Mengen');
});

test('Seki mit gleich starken Gruppen: heute entscheidet die Lage, neu bleibt beides stehen', () => {
  pruefeGleich(varianten(SEKI, alt), 2, 'heute zwei verschiedene Tot-Mengen');
  const staende = regel => [...new Set(W.LAGE.map((_, k) => W.flaeche(E, W.drehe(SEKI, k), regel(W.drehe(SEKI, k)))))].sort((x, y) => x - y).join(' ');
  pruefeGleich(staende(alt), '271 291', 'heute zwei Stände');
  pruefeGleich(varianten(SEKI, neu), 1, 'neu eine Tot-Menge');
  pruefeGleich(liste(neu(SEKI)), '', 'neu nichts tot');
  pruefeGleich(staende(neu), '281', 'neu ein Stand');
});

test('Seki neben einem toten Stein: nur der tote Stein stirbt', () => {
  pruefeGleich([varianten(SEKI_TOT, neu), liste(neu(SEKI_TOT))].join('|'), '1|B11', 'neu');
});

test('Gleichstand ohne Kampf: der fremde Einzelstein stirbt, der eigene bleibt; zwei tote Steine sterben beide', () => {
  pruefeGleich(varianten(EINZELN, alt), 2, 'heute hängt der eigene Stein von der Lage ab');
  pruefeGleich([varianten(EINZELN, neu), liste(neu(EINZELN))].join('|'), '1|F17', 'nur der weiße Stein F17');
  pruefeGleich([varianten(ZWEI, neu), liste(neu(ZWEI)), liste(alt(ZWEI))].join('|'), '1|C18 F17|C18 F17', 'beide weißen Steine, wie heute');
});

test('an: 60 Zufallsbretter in 16 Varianten gleich, heute nicht; Tot-Mengen an 300 Brettern wie festgelegt', () => {
  zufall = 777; let abhaengig = 0; const h = crypto.createHash('sha256');
  for (let r = 0; r < 300; r++) {
    const b = zufallsbrett(); h.update(Buffer.from(neu(b)));
    if (r < 60) { pruefeGleich(varianten(b, neu), 1, `Brett ${r}`); abhaengig += varianten(b, alt) > 1; }
  }
  pruefeGleich(h.digest('hex'), 'f39dc3f2a08eff627ed608ed1b31ca33476ca150d9541aeccc2f0a22e8538d4a', 'Tot-Mengen');
  pruefe(abhaengig >= 5, `Die Bretter prüfen etwas: nur ${abhaengig} hängen heute von der Lage ab`);
});

test('eindeutig schwächster Verband: neu wie heute', () => {
  const bretter = [
    zeichne(['..o..x', '.x.o.x', '...o.x', 'oooo.x', 'xxxxxx']), zeichne(['o.o.ox', 'ooooox', 'xxxxxx']), zeichne(['o..oox', 'ooooox', 'xxxxxx']), zeichne(['......ox', 'ooooooox', 'xxxxxxxx'])];
  bretter.forEach((b, i) => pruefeGleich(liste(neu(b)), liste(alt(b)), `Brett ${i}`));
  const leben = zeichne(['oxx.oxx', 'ox.ooox', 'oxoxxxx', 'oox'], '.ox');
  pruefe(liste(neu(leben)) !== '' && liste(neu(leben)) === liste(alt(leben)), `ein Stein mehr: die schwächere Gruppe stirbt (${liste(neu(leben))})`);
});

test('Werkzeug: Auswahl, Stellung und Stand', () => {
  const p = {zuege: ['D4', 'Q16', 'pass', 'pass'], endstand: 3.5, aufgabe: null, beginnt: 'S', komi: 7.5, vorgabe: 0, wirFarbe: 'W', nr: 1};
  pruefe(W.brauchbar(p), 'ausgespielt');
  for (const [k, v] of [['aufgabe', 'KI'], ['abgebrochen', true], ['endstand', null], ['endstand', undefined], ['zuege', ['D4', 'pass']], ['zuege', 'D4 pass pass']]) pruefe(!W.brauchbar({...p, [k]: v}), `${k} = ${JSON.stringify(v)} fällt weg`);
  const b = W.stellung(E, p), an = (v) => b[(19 - +v.slice(1)) * 19 + L.indexOf(v[0])];
  pruefeGleich([an('D4'), an('Q16'), b.reduce((x, y) => x + y)].join(' '), '1 2 3', 'Schwarz beginnt');
  let fehler = ''; try { W.stellung(E, {...p, zuege: ['D4', 'D4', 'pass', 'pass']}); } catch (e) { fehler = e.message; }
  pruefe(/Zug 2 \(D4\) passt nicht/.test(fehler), 'besetzter Punkt');
  pruefeGleich(W.rechne(E, p).gnu, -3.5, 'GNU Gos Stand aus Sicht von Schwarz');
  pruefeGleich(W.rechne(E, {...p, vorgabe: 2, vorgabeSteine: ['D16', 'Q4'], beginnt: 'W', zuege: ['D4', 'Q16', 'pass', 'pass']}).neu, 3 - 1 - 7.5 - 2, 'Ausgleich je Vorgabestein');
  const r = W.beurteile(E, SEKI, 7.5, 273.5);
  pruefeGleich([r.neu, [...new Set(r.alt)].sort().join('/'), r.neuFest, r.totAbhaengig].join(' '), '273.5 263.5/283.5 true true', 'Seki');
});

test('Werkzeug: Gültigkeit und Entscheidung nach §5', () => {
  const z = (gnu, a, n, x = {}) => ({gnu, alt: Array.isArray(a) ? a : Array(8).fill(a), neu: n, neuFest: true, totAbhaengig: false, totAnders: false, ...x});
  const gut = [z(5, 5, 5), z(5, 5, 5), z(-3, -3, -3), z(10, [0, 20, 0, 20, 0, 20, 0, 20], 10)];
  const zahl = n => ({dateien: 1, partien: n, verschieden: n}), aus = (zeilen, x = {}) => W.werteAus(zeilen, {...zahl(zeilen.length), ...x.zahl}, x.fehler, zahl(zeilen.length));
  const e = aus(gut);
  pruefeGleich([e.gueltig, e.entscheidung, e.betroffen.besser, e.betroffen.schlechter, e.betroffen.summe, e.heute.standLageabhaengig, e.heute.siegerLageabhaengig].join(' '), 'true übernehmen 1 0 10 1 1', 'Regelfall');
  pruefeGleich(aus([...gut, z(5, 5, 9), z(5, 5, 9)]).entscheidung, 'nicht übernehmen', 'häufiger schlechter');
  pruefeGleich(aus([...gut, z(5, 5, 25)]).entscheidung, 'nicht übernehmen', 'Summe negativ');
  pruefeGleich(aus([...gut, z(5, 5, 5, {neuFest: false})]).entscheidung, 'nicht übernehmen', 'neue Regel hängt von der Lage ab');
  for (const [was, w] of [['Datei fehlt', aus(gut, {zahl: {dateien: 0}})], ['Fehler im Teil', aus(gut, {fehler: ['Teil 0']})], ['Partie fehlt', aus(gut, {zahl: {verschieden: 5}})],
    ['kein Stand', aus([...gut, z(5, 5, NaN)])], ['falsch gelesen', aus([z(1, 2, 2), z(1, 2, 2), z(1, 1, 1)])]]) {
    pruefeGleich([w.gueltig, w.entscheidung].join(' '), 'false KEIN URTEIL', was);
    pruefe(w.betroffen === undefined && /KEIN URTEIL/.test(W.bericht(w, 'k')) && !/übernehmen/.test(W.bericht(w, 'k')), `${was}: Bericht ohne Zahlen`);
  }
  pruefe(/Entscheidung nach §5: übernehmen/.test(W.bericht(e, 'k')), 'Bericht nennt die Entscheidung');
  let f = ''; try { W.optionen(['--aus', 'x', '--teile', '4']); } catch (x) { f = x.message; }
  pruefe(/--teile/.test(f), 'unbekannte Option');
});

laufeTests('Gleich schwache Gruppen in der Zählung').then(ok => process.exit(ok ? 0 : 1));
