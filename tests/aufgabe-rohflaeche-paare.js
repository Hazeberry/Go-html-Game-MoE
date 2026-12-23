// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Paartabelle B(0) gegen W(11) (docs/aufgabe-rohflaeche-vorabfestlegung.md, Nachtrag 3). Keine Auszählung über das Archiv:
   Die Rechnung über die 2 137 Fälle läuft nur in GitHub Actions.

   1. Vier-Felder-Tafel an Attrappen: alle vier Felder, Randsummen, McNemar bei leerer Diskordanz.
   2. Überschneidung der verhinderten Fehlaufgaben, einschließlich eines neu entstehenden falschen Endes.
   3. Aufteilung je Farbe, mit ungleich vielen Fällen und ungleich vielen falschen Enden je Farbe: Ein Vertauschen der
      Farben lässt den Test fallen.
   4. Die Zusage aus §4, an der Sache geprüft, nicht an der Formulierung: Bei einer Abweichung fehlen masse, tafel,
      verhindert und farben im Ergebnisobjekt ganz; keine Prüfungsbezeichnung trägt eine Ziffer; jeder genannte Erwartungswert
      steht in SOLL; und zwei ungültige Eingaben mit verschiedenen gemessenen Werten ergeben denselben Bericht.
   5. Unlesbare Eingabe: fehlendes, nicht entpackbares und nicht als JSON lesbares Archiv ergeben je eine Ungültigkeit mit
      Bericht statt eines Programmabbruchs; der Lauf über die Befehlszeile hinterlässt auch dann beide Dateien.
   6. Die echte Eingabe wird nur auf Vorhandensein und Prüfsumme geprüft, nicht gerechnet.

   Aufruf:  node tests/aufgabe-rohflaeche-paare.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const P = require('../auswertung/aufgabe-rohflaeche/paare.js');
const B = require('../auswertung/aufgabebremse/lauf.js');
const wurzel = path.join(__dirname, '..');
const gleich = (ist, soll, was) => pruefeGleich(JSON.stringify(ist), JSON.stringify(soll), was);
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'paare-'));

/* ── Attrappen. vorschau steuert B(0), serie steuert W(11). ── */
const e = (mc, farbe, serie, vorschau, roh = vorschau) => ({mc, farbe, stelle: 'Q', serie, vorschau, roh});
const partie = (seed, farbe, gewinner, eintraege, zuege = 400) =>
  ({seed, farbe, gewinner, zuege, nurDurchKomi: false, eintraege});
/* Serie von 5 bis `bis` mit fester Vorschau; so lässt sich jedes Feld der Tafel stellen. */
const reihe = (farbe, vorschau, bis = 12) =>
  Array.from({length: bis - 4}, (_, i) => e(200 + 2 * i, farbe, 5 + i, vorschau));
const unter = faelle => Object.fromEntries(Object.entries(P.REGELN).map(([n, r]) => [n, B.unter(faelle, r)]));
const masse = paare => Object.fromEntries(Object.entries(paare).map(([n, p]) => [n, B.masse(p)]));

test('Vier-Felder-Tafel: alle vier Felder, Randsummen, p bei leerer Diskordanz', () => {
  /* W gibt auf und gewinnt → falsch, wenn die Regel aufgibt. vorschau −9 ≤ 0: B(0) gibt sofort auf.
     Serie bis 12: W(11) gibt bei Serie 11 auf. Serie nur bis 7: W(11) gibt nie auf. */
  const beide  = partie(1, 'W', 'W', reihe('W', -9));
  const nurW11 = partie(2, 'W', 'W', reihe('W', 3));        /* vorschau > 0: B(0) schweigt */
  const nurB0  = partie(3, 'W', 'W', reihe('W', -9, 7));
  const keine  = partie(4, 'W', 'S', reihe('W', -9));        /* S gewinnt: keine Regel liegt falsch */
  const faelle = [beide, nurW11, nurB0, keine], p = unter(faelle), m = masse(p);
  const t = P.tafel(p['B(0)'], p['W(11)']);
  gleich([t.beide, t.nurA, t.nurB, t.keine], [1, 1, 1, 1], 'alle vier Felder je einmal besetzt');
  pruefeGleich(t.nurA + t.beide, m['B(0)'].falsch, 'Randsumme B(0)');
  pruefeGleich(t.nurB + t.beide, m['W(11)'].falsch, 'Randsumme W(11)');
  pruefeGleich(t.beide + t.nurA + t.nurB + t.keine, faelle.length, 'Tafel summiert auf die Fallzahl');
  const zwei = [beide, keine], pz = unter(zwei);
  pruefeGleich(P.tafel(pz['B(0)'], pz['W(11)']).p, 1, 'p = 1 bei leerer Diskordanz');
  pruefe(t.p > 0 && t.p <= 1, 'p im Einheitsintervall');
});

test('Überschneidung der verhinderten Fehlaufgaben, auch ein neu entstehendes falsches Ende', () => {
  const beide  = partie(1, 'W', 'W', reihe('W', 3, 7));      /* keine Regel gibt auf → beide verhindern */
  const nurB0  = partie(2, 'W', 'W', reihe('W', 3));          /* B(0) schweigt, W(11) gibt auf */
  const nurW11 = partie(3, 'W', 'W', reihe('W', -9, 7));      /* B(0) gibt auf, W(11) schweigt */
  const keine  = partie(4, 'W', 'W', reihe('W', -9));         /* beide geben auf */
  /* Heute richtig (S gewinnt), aber nach der Sperre gibt S zu Unrecht auf → neues falsches Ende bei B(0). */
  const neu = partie(5, 'W', 'S', [e(200, 'W', 5, 3), e(202, 'S', 5, -9)]);
  const faelle = [beide, nurB0, nurW11, keine, neu], p = unter(faelle);
  const v = P.verhindert(p['heute'], p['B(0)'], p['W(11)']);
  gleich([v.heuteFalsch, v.beide, v.nurA, v.nurB, v.keine], [4, 1, 1, 1, 1], 'Überschneidung je einmal besetzt');
  pruefeGleich(v.neuA, 1, 'ein neu entstandenes falsches Ende bei B(0)');
  pruefeGleich(v.neuB, 0, 'keines bei W(11)');
  /* Ein neues falsches Ende macht den Lauf ungültig, statt still in die Tafel zu wandern. */
  pruefe(P.neueZahlen(faelle, p, masse(p)).stimmt.some(s => /neu entstandenen/.test(s)),
         'neue falsche Enden machen den Lauf ungültig');
});

test('Je Farbe: ungleich viele Fälle und ungleich viele falsche Enden, Vertauschen fällt auf', () => {
  /* Schwarz: drei Fälle, zwei davon falsch. Weiß: ein Fall, falsch. Beide Kennzahlen unterscheiden sich,
     ein vertauschter Farbfilter kippt darum den Test. */
  const faelle = [partie(1, 'S', 'S', reihe('S', -9)), partie(2, 'S', 'S', reihe('S', -9)),
                  partie(3, 'S', 'W', reihe('S', -9)), partie(4, 'W', 'W', reihe('W', -9))];
  const p = unter(faelle), m = masse(p), neu = P.neueZahlen(faelle, p, m);
  gleich(neu.stimmt, [], 'Attrappen sind in sich stimmig');
  pruefeGleich(neu.farben.S.n, 3, 'drei Fälle bei Schwarz');
  pruefeGleich(neu.farben.W.n, 1, 'ein Fall bei Weiß');
  pruefeGleich(neu.farben.S.masse['heute'].falsch, 2, 'zwei falsche Enden bei Schwarz');
  pruefeGleich(neu.farben.W.masse['heute'].falsch, 1, 'eines bei Weiß');
  pruefeGleich(neu.farben.S.farbe, 'S', 'die Zeile nennt ihre Farbe');
  pruefeGleich(neu.farben.W.farbe, 'W', 'die Zeile nennt ihre Farbe');
  pruefeGleich(neu.farben.S.n + neu.farben.W.n, faelle.length, 'beide Farben zusammen ergeben die Fallzahl');
  pruefeGleich(neu.farben.S.masse['heute'].falsch + neu.farben.W.masse['heute'].falsch, m['heute'].falsch,
               'beide Farben zusammen ergeben die falschen Enden');
});

test('§4: bei einer Abweichung fehlen die gerechneten Felder ganz, in Bericht wie ergebnis.json', () => {
  const ein = {faelle: [partie(1, 'W', 'W', reihe('W', -9))], sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null};
  const a = P.auswerten(ein);
  pruefe(!a.gueltig, 'Attrappen erfüllen das Soll aus Nachtrag 2 nicht');
  gleich(Object.keys(a).sort(), ['abweichungen', 'commit', 'eingabe', 'gueltig'], 'nur die vier erlaubten Felder');
  for (const k of ['masse', 'tafel', 'verhindert', 'farben', 'n'])
    pruefeGleich(a[k], undefined, `${k} fehlt im Ergebnisobjekt`);
  const roh = JSON.stringify(a);
  for (const k of ['masse', 'tafel', 'verhindert', 'farben', 'nurA', 'nurB', 'beide', 'heuteFalsch'])
    pruefe(!roh.includes(k), `${k} steht nirgends in ergebnis.json`);
  const md = P.bericht(a);
  pruefe(md.includes('KEIN URTEIL'), 'Bericht nennt KEIN URTEIL');
  for (const s of ['## Vier-Felder-Tafel', '## Überschneidung', '## Je Farbe', 'p = ', '| **B(0)'])
    pruefe(!md.includes(s), `der ungültige Bericht enthält „${s}“ nicht`);
});

test('§4: keine Prüfungsbezeichnung trägt eine Ziffer, jeder Erwartungswert steht in SOLL', () => {
  const zahlen = new Set();
  (function sammle(x) {
    if (typeof x === 'number') zahlen.add(x);
    else if (x && typeof x === 'object') Object.values(x).forEach(sammle);
  })(P.SOLL);
  const faelle = [partie(1, 'W', 'W', reihe('W', -9)), partie(2, 'S', 'S', reihe('S', 3))];
  const a = P.auswerten({faelle, sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null});
  pruefe(a.abweichungen.length > 0, 'es gibt Abweichungen zu prüfen');
  for (const x of a.abweichungen) {
    pruefe(!/[0-9]/.test(x.pruefung), `Prüfung ohne Ziffer: „${x.pruefung}“`);
    if (x.erwartet !== null) pruefe(zahlen.has(x.erwartet), `Erwartungswert aus SOLL: ${x.pruefung}`);
  }
});

test('§4: zwei ungültige Eingaben mit verschiedenen gemessenen Werten ergeben denselben Bericht', () => {
  const eins  = [partie(1, 'W', 'W', reihe('W', -9))];
  const zwei  = [partie(1, 'W', 'W', reihe('W', -9)), partie(2, 'W', 'W', reihe('W', -9))];
  const mach = f => P.bericht(P.auswerten({faelle: f, sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null}));
  pruefeGleich(masse(unter(eins))['heute'].falsch !== masse(unter(zwei))['heute'].falsch, true,
               'die gemessenen Werte unterscheiden sich wirklich');
  pruefeGleich(mach(eins), mach(zwei), 'die Berichte sind gleich, also ist keine gemessene Zahl durchgesickert');
});

test('Unlesbare Eingabe: Ungültigkeit mit Bericht statt Programmabbruch', () => {
  const fehlt = path.join(ordner, 'gibtesnicht.json.gz');
  pruefeGleich(P.liesFaelle(fehlt).fehler, 'Eingabe nicht lesbar', 'fehlende Datei');
  const kaputt = path.join(ordner, 'kaputt.json.gz');
  fs.writeFileSync(kaputt, Buffer.from('keine gzip-Daten'));
  pruefeGleich(P.liesFaelle(kaputt).fehler, 'Eingabe nicht entpackbar', 'beschädigtes gzip');
  const kleber = path.join(ordner, 'kleber.json.gz');
  fs.writeFileSync(kleber, zlib.gzipSync(Buffer.from('{kein json')));
  pruefeGleich(P.liesFaelle(kleber).fehler, 'Eingabe kein gültiges JSON', 'kein gültiges JSON');
  for (const pfad of [fehlt, kaputt, kleber]) {
    const a = P.auswerten(P.liesFaelle(pfad));
    pruefe(!a.gueltig, 'ungültig');
    pruefe(P.bericht(a).includes('KEIN URTEIL'), 'Bericht statt Abbruch');
    pruefe(a.abweichungen.every(x => !/[0-9]/.test(x.pruefung)), 'auch hier keine Ziffer in der Prüfung');
  }
  /* Eine Liste mit einem unbrauchbaren Fall wirft in ende(); auch das ist eine Ungültigkeit. */
  const murks = P.auswerten({faelle: [{seed: 1, farbe: 'W', gewinner: 'W', zuege: 9}], sha: P.EINGABE[1], sollSha: P.EINGABE[1], fehler: null});
  pruefe(!murks.gueltig, 'Fall ohne eintraege: ungültig');
  pruefe(murks.abweichungen.some(x => /auswertbar/.test(x.pruefung)), 'und benannt');
});

test('Befehlszeile: bei fehlender und bei beschädigter Eingabe entstehen bericht.md und ergebnis.json, Exit 1', () => {
  /* Das Werkzeug sucht das Archiv relativ zu seinem eigenen Ort. Es läuft darum als Kopie in einem Wegwerfordner ohne das
     echte Archiv; im Repo gestartet, würde dieser Test die Archivrechnung ausführen, und die gehört nur in den Workflow. */
  const kopie = path.join(ordner, 'kopie'), werkzeug = path.join(kopie, 'auswertung', 'aufgabe-rohflaeche', 'paare.js');
  for (const d of [['aufgabe-rohflaeche', 'paare.js'], ['aufgabebremse', 'lauf.js']]) {
    fs.mkdirSync(path.join(kopie, 'auswertung', d[0]), {recursive: true});
    fs.copyFileSync(path.join(wurzel, 'auswertung', ...d), path.join(kopie, 'auswertung', ...d));
  }
  const archiv = path.join(kopie, P.EINGABE[0]);
  const starte = (...arg) => spawnSync(process.execPath, [werkzeug, ...arg], {encoding: 'utf8'});
  for (const [name, grund, stelle] of [
    ['fehlt', 'Eingabe nicht lesbar', () => {}],
    ['kaputt', 'Eingabe nicht entpackbar', () => { fs.mkdirSync(path.dirname(archiv), {recursive: true}); fs.writeFileSync(archiv, 'keine gzip-Daten'); }]]) {
    stelle();
    const aus = path.join(ordner, 'lauf-' + name), r = starte('bericht', '--commit', 'a'.repeat(40), '--aus', aus);
    pruefeGleich(r.status, 1, `${name}: Exit 1`);
    pruefeGleich(r.stderr, '', `${name}: kein Programmabbruch`);
    const md = fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8'), j = JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8'));
    pruefe(md.includes('KEIN URTEIL') && md.includes(grund), `${name}: bericht.md nennt den Grund`);
    gleich(Object.keys(j).sort(), ['abweichungen', 'commit', 'eingabe', 'gueltig'], `${name}: ergebnis.json trägt nur die vier erlaubten Felder`);
    pruefeGleich(j.gueltig, false, `${name}: ungültig`);
  }
  pruefeGleich(starte('bericht').status, 2, 'Aufruffehler ergibt Exit 2');
});

test('Der gültige Bericht nennt Tafel, Überschneidung und Farben', () => {
  /* Gültiger Aufbau von Hand, ohne das Archiv: prüft, dass die Schranke nicht auch den gültigen Weg abschneidet. */
  const faelle = [partie(1, 'S', 'S', reihe('S', -9)), partie(2, 'W', 'W', reihe('W', -9)),
                  partie(3, 'S', 'W', reihe('S', -9))];
  const p = unter(faelle), m = masse(p), neu = P.neueZahlen(faelle, p, m);
  const md = P.bericht({commit: 'b'.repeat(40), eingabe: {datei: P.EINGABE[0], sha: P.EINGABE[1]}, n: faelle.length,
                        masse: m, tafel: neu.tafel, verhindert: neu.verhindert, farben: neu.farben,
                        abweichungen: [], gueltig: true});
  for (const s of ['Vier-Felder-Tafel B(0) gegen W(11)', 'Überschneidung der verhinderten Fehlaufgaben',
                   'Je Farbe des heute Aufgebenden', 'Schwarz gibt auf', 'Weiß gibt auf', 'p = ', 'Grenzen'])
    pruefe(md.includes(s), `gültiger Bericht enthält „${s}“`);
  pruefe(!md.includes('KEIN URTEIL'), 'und kein KEIN URTEIL');
});

test('Die echte Eingabe liegt vor und trägt die Prüfsumme aus Nachtrag 2', () => {
  const ein = P.liesFaelle();
  pruefeGleich(ein.fehler, null, `${P.EINGABE[0]} lesbar`);
  pruefeGleich(ein.sha, P.EINGABE[1], 'Prüfsumme der Eingabe');
});

test('Das Werkzeug nennt keine neue Grenze: nur die in §3 festgelegten Regeln', () => {
  gleich(Object.values(P.REGELN).map(r => r.name), ['W(5)', 'B(0)', 'W(11)', 'R(25)', 'W(12)'], 'Regelnamen');
});

laufeTests('Paartabelle B(0) gegen W(11) (Werkzeug)')
  .then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
