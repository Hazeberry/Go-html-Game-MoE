// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Nachrechnung des Regelurteils nach Ebenen (docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md), nur an
   künstlichen Stellungen; die Rohdaten von Lauf 1 rechnet erst der Workflow nach Go.

   Stellung (Ecke oben links, sonst Schwarz):   19  . . . O O X …
                                                18  X X . O O X …
                                                17  X X X O O X …
     Leere Fläche A19 B19 C19 C18 grenzt an beide Farben; die weiße Kette (6 Steine) hat nur C19 und C18 als Freiheiten.
   1. Nachspielen: Schlagen mit Halbzug, besetztes Feld und Selbstmord werfen.
   2. Merkmale einzeln und zugleich: M-D (nur Füllen), M-G und M-D (Grenze), M-S mit M-G und M-D (Schlagen und Grenze
      zugleich), M-W (Statuswechsel ohne Zug); Hauptkategorien N-D, N-G, N-T, N-X.
   3. rechne: gültig mit F1/F2/F3; Hauptkategorie „uneinig“ bei gleichem Zj; KEIN URTEIL bei nicht reproduziertem wertEnde,
      falscher Kategorie, Zug auf besetztes Feld, uneinigem Z0, fehlender Stellung.

   Aufruf:  node tests/zaehlung-regelurteil-nachrechnung.js */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const N = require('../auswertung/zaehlung-regelurteil/nachrechnung.js');
const R = require('../auswertung/zaehlung-regelurteil/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const WEISS = ['D19', 'E19', 'D18', 'E18', 'D17', 'E17'];
const brett = (extra = {}) => {
  const b = new Uint8Array(361).fill(1);
  for (const p of ['A19', 'B19', 'C19', 'C18']) b[L.vonGtp(p)] = 0;
  for (const p of WEISS) b[L.vonGtp(p)] = 2;
  for (const [p, f] of Object.entries(extra)) b[L.vonGtp(p)] = f;
  return b;
};
const str = b => Array.from(b, f => '.XO'[f]).join('');
const idx = l => l.map(L.vonGtp);
const seed = (b0, zuege, nr = 1, tot0 = [], totEnde = []) => {
  const {b} = N.nachspielen(b0, zuege, 1);
  return {seed: nr, tot0, totEnde, zuege, zuggrenze: false, wert0: Array.from(R.zaehle(b0, tot0)), wertEnde: Array.from(R.zaehle(b, totEnde))};
};
const REGION = ['A19', 'B19', 'C19'];

test('Nachspielen: Schlagen mit Halbzug; besetztes Feld und Selbstmord werfen', () => {
  const r = N.nachspielen(brett(), ['C19', 'PASS', 'C18'], 1);
  pruefeGleich(r.geschlagen.length, 6, 'sechs weiße Steine geschlagen');
  pruefe(r.geschlagen.every(g => g.farbe === 'W' && g.halbzug === 3), 'Farbe und Halbzug');
  pruefeGleich(r.b[L.vonGtp('D19')], 0, 'D19 leer');
  let f = null; try { N.nachspielen(brett(), ['D19'], 1); } catch (e) { f = e.message; }
  pruefe(/besetzt/.test(f || ''), 'besetztes Feld');
  f = null; try { N.nachspielen(brett({B19: 1}), ['PASS', 'A19'], 1); } catch (e) { f = e.message; }
  pruefe(/Selbstmord/.test(f || ''), 'Selbstmord');
});

test('Merkmale: N-D nur Füllen, N-G Grenze, N-T Schlagen und Grenze zugleich, N-T Statuswechsel, N-X', () => {
  const b0 = brett();
  let m = N.merkmale(b0, REGION, seed(b0, ['PASS', 'C19', 'PASS', 'PASS']), 1);
  pruefeGleich(JSON.stringify(m.merkmale), JSON.stringify({'M-S': false, 'M-W': false, 'M-G': false, 'M-D': true}), 'Füllen: nur M-D');
  pruefeGleich(m.haupt, 'N-D', 'Hauptkategorie N-D');
  m = N.merkmale(b0, REGION, seed(b0, ['C19', 'PASS', 'PASS']), 1);
  pruefe(m.merkmale['M-G'] && m.merkmale['M-D'] && !m.merkmale['M-S'], 'Grenze: M-G und M-D');
  pruefeGleich(m.belege['M-G'].join(' '), 'A19 B19', 'Belege M-G');
  pruefeGleich(m.haupt, 'N-G', 'Hauptkategorie N-G');
  m = N.merkmale(b0, REGION, seed(b0, ['C19', 'PASS', 'C18', 'PASS', 'PASS']), 1);
  pruefe(m.merkmale['M-S'] && m.merkmale['M-G'] && m.merkmale['M-D'], 'Schlagen und Grenze zugleich: alle drei Merkmale gespeichert');
  pruefeGleich(m.belege['M-S'].length, 6, 'Belege M-S');
  pruefeGleich(m.haupt, 'N-T', 'Hauptkategorie N-T');
  m = N.merkmale(b0, REGION, seed(b0, ['PASS', 'PASS'], 1, idx(WEISS), []), 1);
  pruefe(m.merkmale['M-W'] && !m.merkmale['M-S'], 'Statuswechsel ohne Zug: M-W');
  pruefeGleich(m.belege['M-W'][0].richtung, 'tot → lebend', 'Richtung');
  pruefeGleich(m.haupt, 'N-T', 'Statuswechsel: N-T');
  const bx = brett({C19: 1});
  m = N.merkmale(bx, ['A19', 'B19'], seed(bx, ['PASS', 'B19', 'PASS', 'PASS']), 1);
  pruefe(!N.MERKMALE.some(k => m.merkmale[k]), 'Schwarzes Gebiet wird gemischt: kein Merkmal');
  pruefeGleich(m.haupt, 'N-X', 'Hauptkategorie N-X');
  /* Lücke aus der Durchsicht (Hazeberry): B19 gehört in Z0 Schwarz, Weiß setzt dorthin, kein Schlagen. Jeder geänderte Punkt
     trägt am Ende einen Stein, war aber nicht neutral → nicht N-D, sondern N-X */
  m = N.merkmale(bx, ['B19'], seed(bx, ['PASS', 'B19', 'PASS', 'PASS']), 1);
  pruefe(!m.merkmale['M-D'], 'kein M-D: B19 war nicht neutral');
  pruefeGleich(m.haupt, 'N-X', 'geänderter Punkt mit Stein, aber Z0 ≠ 0: N-X, nicht N-D');
  /* Randfall aus der Durchsicht (Hazeberry): kein Punkt ändert seinen Wert, kein Merkmal → nicht N-D (leere Liste), sondern
     „unverändert“ (möglich bei einem Seed der U-Region) */
  m = N.merkmale(b0, REGION, seed(b0, ['PASS', 'PASS']), 1);
  pruefeGleich(m.geaendert.length, 0, 'kein Punkt geändert');
  pruefeGleich(m.haupt, 'unverändert', 'leere Änderungsliste: unverändert, nicht N-D');
});

/* Künstliche Eingabe mit einer Stellung und einer Region */
function eingabe(seeds, {gnugoTote = [], kat} = {}) {
  const b0 = brett(), schluessel = 'test|t.jsonl.gz|1|2';
  const E = {stellungen: [{schluessel, wo: 'anfang', wege: {zugfolge: {tote: gnugoTote, stellen: [], regionen: [{punkte: REGION, rand: 'SW', klassen: ['G-N']}]}}}]};
  const st = {nr: 0, schluessel, wo: 'anfang', brett: str(b0), amZug: 1, gnugoTote, stellen: [], seeds};
  const zu = R.zuordnungen(st.brett, gnugoTote, []);
  const k = kat || R.kategorie({punkte: REGION, app: zu.app, gnu: zu.gnu}, seeds).kat;
  return {E, stellungen: [st], urteile: [{schluessel, wo: 'anfang', punkte: REGION, kat: k}]};
}
const SOLL = {stellungen: 1, regionen: 1, seeds: 4};

test('rechne: gültig mit F1, F2, F3; Hauptkategorie uneinig bei gleichem Zj', () => {
  const b0 = brett();
  const g = [1, 2, 3, 4].map(n => seed(b0, ['C19', 'PASS', 'PASS'], n));
  let B = N.rechne(eingabe(g, {gnugoTote: ['D19']}), SOLL);
  pruefe(B.gueltig, 'gültig: ' + B.gruende.join(' | '));
  const r = B.regionen[0];
  pruefeGleich(r.kat, 'N', 'Lauf 1: N');
  pruefeGleich(r.f2.haupt, 'N-G', 'Hauptkategorie der Region');
  pruefeGleich(r.f2.anzahl['M-G'], 4, 'M-G in vier Seeds');
  pruefe(r.f1.appGleichZ0 === false || r.f1.appGleichZ0 === true, 'F1 vorhanden');
  pruefe(r.f3.some(x => x.punkt === 'D19' && x.fuego === 'lebend' && x.gnugo === 'tot'), 'F3: D19 verschieden eingestuft');
  const gemischt = [seed(b0, ['C19', 'PASS', 'PASS'], 1), seed(b0, ['C19', 'PASS', 'C18', 'PASS', 'PASS'], 2), seed(b0, ['C19', 'PASS', 'PASS'], 3), seed(b0, ['C19', 'PASS', 'PASS'], 4)];
  B = N.rechne(eingabe(gemischt), SOLL);
  pruefe(B.gueltig, 'gültig trotz gemischter Hauptkategorien: ' + B.gruende.join(' | '));
  pruefeGleich(B.regionen[0].kat, 'N', 'Zj gleich, also N');
  pruefeGleich(B.regionen[0].f2.haupt, 'uneinig', 'Hauptkategorie uneinig');
  pruefeGleich(B.regionen[0].f2.hauptJeSeed.join(','), 'N-G,N-T,N-G,N-G', 'je Seed');
  pruefeGleich(B.regionen[0].f2.anzahl['M-S'], 1, 'M-S in einem Seed');
  pruefe(/N-T 0, N-G 0, N-D 0, N-X 0, uneinig 1/.test(N.berichtMd(B, {commit: 'c'.repeat(40)})), 'Zusammenfassung zählt uneinig');
});

test('rechne: KEIN URTEIL bei nicht reproduziertem Wert, falscher Kategorie, besetztem Feld, uneinigem Z0, fehlender Stellung', () => {
  const b0 = brett(), gut = () => [1, 2, 3, 4].map(n => seed(b0, ['C19', 'PASS', 'PASS'], n));
  let s = gut(); s[2].wertEnde = s[2].wertEnde.slice(); s[2].wertEnde[0] = 9;
  let B = N.rechne(eingabe(s, {kat: 'N'}), SOLL);
  pruefe(!B.gueltig && B.gruende.some(g => /wertEnde nicht reproduziert/.test(g)), 'wertEnde');
  B = N.rechne(eingabe(gut(), {kat: 'A'}), SOLL);
  pruefe(!B.gueltig && B.gruende.some(g => /Kategorie N statt A/.test(g)), 'Kategorie');
  s = gut(); s[1].zuege = ['D19', 'PASS', 'PASS'];
  B = N.rechne(eingabe(s, {kat: 'N'}), SOLL);
  pruefe(!B.gueltig && B.gruende.some(g => /besetztem Feld/.test(g)), 'besetztes Feld');
  s = gut(); s[3] = seed(b0, ['C19', 'PASS', 'PASS'], 4, idx(WEISS), []);
  B = N.rechne(eingabe(s), SOLL);
  pruefe(!B.gueltig && B.gruende.some(g => /Z0 über die Seeds uneinig/.test(g)), 'Z0 uneinig');
  const e = eingabe(gut()); e.stellungen = [];
  B = N.rechne(e, SOLL);
  pruefe(!B.gueltig && B.gruende.some(g => /Stellung 0 fehlt/.test(g)), 'fehlende Stellung');
  B = N.rechne(eingabe(gut()));
  pruefe(!B.gueltig && B.gruende.some(g => /statt 14/.test(g)), 'Standardumfang 14/19 verlangt');
});

test('Eingaben: drei Dateien mit festen SHA-256 wie in §3', () => {
  pruefeGleich(Object.keys(N.EINGABEN).length, 3, 'drei Eingaben');
  pruefeGleich(N.EINGABEN.roh[1], 'ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2', 'Rohdaten');
  pruefeGleich(N.EINGABEN.urteile[1], 'f7d3564eab5412f6612decd3ee4da005f5485dac613682d52c6bb6b70d8e871b', 'urteile.json');
  pruefeGleich(N.EINGABEN.ergebnis[1], '28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a', 'ergebnis.json');
});

laufeTests('Zählung: Nachrechnung des Regelurteils').then(ok => process.exit(ok ? 0 : 1));
