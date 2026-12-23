// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Paartabelle B(0) gegen W(11) (docs/aufgabe-rohflaeche-vorabfestlegung.md, Nachtrag 3). Keine Auszählung über das Archiv:
   Die Rechnung über die 2 137 Fälle läuft nur in GitHub Actions.

   1. Vier-Felder-Tafel an Attrappen: alle vier Felder, Randsummen, McNemar bei leerer Diskordanz.
   2. Überschneidung der verhinderten Fehlaufgaben, einschließlich eines neu entstehenden falschen Endes.
   3. Gültigkeit: jede Gegenprobe an Nachtrag 2 wird mit einer verfälschten Eingabe rot, und der Bericht sagt „KEIN URTEIL“.
   4. Aufteilung je Farbe; die Fälle einer Farbe gehen nur in ihre Zeile ein.
   5. Die echte Eingabe wird nur auf Vorhandensein und Prüfsumme geprüft, nicht gerechnet.

   Aufruf:  node tests/aufgabe-rohflaeche-paare.js */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const P = require('../auswertung/aufgabe-rohflaeche/paare.js');
const B = require('../auswertung/aufgabebremse/lauf.js');
const wurzel = path.join(__dirname, '..');
const gleich = (ist, soll, was) => pruefeGleich(JSON.stringify(ist), JSON.stringify(soll), was);

/* ── Attrappen. vorschau steuert B(0), serie steuert W(11). ── */
const e = (mc, farbe, serie, vorschau, roh = vorschau) => ({mc, farbe, stelle: 'Q', serie, vorschau, roh});
const partie = (seed, farbe, gewinner, eintraege, zuege = 400) =>
  ({seed, farbe, gewinner, zuege, nurDurchKomi: false, eintraege});

/* Eine Serie von Serie 5 bis 12 mit fester Vorschau; so lässt sich jedes Feld der Tafel stellen. */
const reihe = (farbe, vorschau, bis = 12) =>
  Array.from({length: bis - 4}, (_, i) => e(200 + 2 * i, farbe, 5 + i, vorschau));

test('Vier-Felder-Tafel: alle vier Felder, Randsummen, p bei leerer Diskordanz', () => {
  /* W gibt auf und gewinnt → falsch, wenn die Regel aufgibt.
     vorschau −9 ≤ 0: B(0) gibt sofort auf. Serie reicht bis 12: W(11) gibt bei Serie 11 auf. */
  const beide    = partie(1, 'W', 'W', reihe('W', -9));
  /* vorschau +3 > 0: B(0) gibt nie auf → ausgespielt, nicht falsch. W(11) gibt auf → nur W(11) falsch. */
  const nurW11   = partie(2, 'W', 'W', reihe('W', 3));
  /* Serie nur bis 7: W(11) gibt nie auf. vorschau −9: B(0) gibt auf → nur B(0) falsch. */
  const nurB0    = partie(3, 'W', 'W', reihe('W', -9, 7));
  /* S gewinnt, W gibt auf → keine Regel liegt falsch. */
  const keine    = partie(4, 'W', 'S', reihe('W', -9));
  const faelle = [beide, nurW11, nurB0, keine];
  const t = P.tafel(B.unter(faelle, P.B0), B.unter(faelle, P.W11));
  gleich([t.beide, t.nurA, t.nurB, t.keine], [1, 1, 1, 1], 'alle vier Felder je einmal besetzt');
  pruefeGleich(t.nurA + t.beide, B.masse(B.unter(faelle, P.B0)).falsch, 'Randsumme B(0)');
  pruefeGleich(t.nurB + t.beide, B.masse(B.unter(faelle, P.W11)).falsch, 'Randsumme W(11)');
  pruefeGleich(t.beide + t.nurA + t.nurB + t.keine, faelle.length, 'Tafel summiert auf die Fallzahl');
  const ohne = P.tafel(B.unter([beide, keine], P.B0), B.unter([beide, keine], P.W11));
  pruefeGleich(ohne.p, 1, 'p = 1 bei leerer Diskordanz');
  pruefe(t.p > 0 && t.p <= 1, 'p im Einheitsintervall');
});

test('Überschneidung der verhinderten Fehlaufgaben, auch ein neu entstehendes falsches Ende', () => {
  const beide  = partie(1, 'W', 'W', reihe('W', 3, 7));      /* keine Regel gibt auf → beide verhindern */
  const nurB0  = partie(2, 'W', 'W', reihe('W', 3));          /* B(0) schweigt, W(11) gibt auf */
  const nurW11 = partie(3, 'W', 'W', reihe('W', -9, 7));      /* B(0) gibt auf, W(11) schweigt */
  const keine  = partie(4, 'W', 'W', reihe('W', -9));         /* beide geben auf */
  /* Heute richtig (S gewinnt, W gibt auf), aber B(0) lässt später S aufgeben → neues falsches Ende. */
  const neu = partie(5, 'W', 'S', [e(200, 'W', 5, 3), e(202, 'S', 5, -9)]);
  const faelle = [beide, nurB0, nurW11, keine, neu];
  const v = P.verhindert(B.unter(faelle, P.HEUTE), B.unter(faelle, P.B0), B.unter(faelle, P.W11));
  gleich([v.heuteFalsch, v.beide, v.nurA, v.nurB, v.keine], [4, 1, 1, 1, 1], 'Überschneidung je einmal besetzt');
  pruefeGleich(v.neuA, 1, 'ein neu entstandenes falsches Ende bei B(0)');
  pruefeGleich(v.neuB, 0, 'keines bei W(11)');
});

test('Je Farbe: ein Fall geht nur in die Zeile seiner Farbe ein', () => {
  const schwarz = partie(1, 'S', 'S', reihe('S', -9));
  const weiss   = partie(2, 'W', 'W', reihe('W', -9));
  const ein = {faelle: [schwarz, weiss], sha: P.EINGABE[1], sollSha: P.EINGABE[1]};
  const a = P.auswerten(ein);
  pruefeGleich(a.farben.S.n, 1, 'ein Fall bei Schwarz');
  pruefeGleich(a.farben.W.n, 1, 'ein Fall bei Weiß');
  pruefeGleich(a.farben.S.masse['heute'].falsch, 1, 'Schwarz heute falsch');
  pruefeGleich(a.farben.W.masse['heute'].falsch, 1, 'Weiß heute falsch');
  pruefeGleich(a.farben.S.n + a.farben.W.n, a.n, 'beide Farben zusammen ergeben die Fallzahl');
});

test('Gültigkeit: jede Gegenprobe wird mit einer verfälschten Eingabe rot, der Bericht sagt KEIN URTEIL', () => {
  const ein = {faelle: [partie(1, 'W', 'W', reihe('W', -9))], sha: P.EINGABE[1], sollSha: P.EINGABE[1]};
  const a = P.auswerten(ein);
  pruefe(!a.gueltig, 'Attrappen erfüllen das Soll aus Nachtrag 2 nicht');
  pruefe(a.abweichungen.some(s => /Fälle statt 2137/.test(s)), 'Fallzahl wird gemeldet');
  const md = P.bericht(a);
  pruefe(md.includes('KEIN URTEIL'), 'Bericht nennt KEIN URTEIL');
  pruefe(!md.includes('Vier-Felder-Tafel B(0)'), 'kein ungültiger Bericht mit Zahlen');
  const falschSha = P.auswerten({...ein, sha: 'a'.repeat(64)});
  pruefe(falschSha.abweichungen.some(s => /Prüfsumme/.test(s)), 'falsche Prüfsumme wird gemeldet');
});

test('Die echte Eingabe liegt vor und trägt die Prüfsumme aus Nachtrag 2', () => {
  const pfad = path.join(wurzel, P.EINGABE[0]);
  pruefe(fs.existsSync(pfad), `${P.EINGABE[0]} vorhanden`);
  const sha = crypto.createHash('sha256').update(fs.readFileSync(pfad)).digest('hex');
  pruefeGleich(sha, P.EINGABE[1], 'Prüfsumme der Eingabe');
});

test('Das Werkzeug nennt keine neue Grenze: nur die in §3 festgelegten Regeln', () => {
  const namen = [P.HEUTE, P.B0, P.W11, P.R25, P.W12].map(r => r.name);
  gleich(namen, ['W(5)', 'B(0)', 'W(11)', 'R(25)', 'W(12)'], 'Regelnamen');
});

laufeTests('Paartabelle B(0) gegen W(11) (Werkzeug)').then(ok => process.exit(ok ? 0 : 1));
