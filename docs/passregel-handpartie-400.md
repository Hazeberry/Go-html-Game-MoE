<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Gebietswertung – Weiß verliert nach dem Pass von Schwarz 49 Punkte Vorsprung

In der Handpartie vom 29.12.2026 spielte die KI Weiß auf **Schwer** mit Gebietswertung und 7,5 Komi auf 19 × 19. Ab Zug 301 passte Schwarz bei allen 50 eigenen Zügen. Weiß setzte noch 49 Steine und passte in Zug 400. Ein Gegenpass in Zug 302 hätte nach der Schlusszählung der App **Weiß +152,5** ergeben. Die Partie endete mit **Weiß +103,5**.

## Wo die 49 Punkte verloren gingen

Für jeden der 50 schwarzen Pässe wurde die Stellung so gezählt, als hätte Weiß sofort zurückgepasst. Die ersten beiden Punktspalten zeigen die Gebietswertung. Die Flächenwertung dient zum Vergleich auf denselben Brettern.

| Pass von Schwarz | Gespielte Antwort von Weiß | Schwarz | Weiß mit Komi | Vorsprung Weiß nach Gebiet | Vorsprung Weiß nach Fläche |
| ---: | :--- | ---: | ---: | ---: | ---: |
| 301 | 302 H4 | 31 | 183,5 | +152,5 | +154,5 |
| 353 | 354 H2 | 31 | 157,5 | +126,5 | +154,5 |
| 389 | 390 M18 | 31 | 139,5 | +108,5 | +154,5 |
| 399 | 400 Pass | 36 | 139,5 | +103,5 | +154,5 |

- **Züge 302 bis 388.** Weiß besetzte 44 Punkte, die ihm die App bereits als Gebiet anrechnete. Die 15 bis Zug 352 geschlagenen schwarzen Steine hatte die App bereits nach Zug 301 als tot gewertet. Jeder weiße Zug kostete einen Gebietspunkt.
- **Züge 390 bis 398.** Weiß spielte M18, L18, L17, N18 und N19 in schwarzes Gebiet. Die Schlusszählung entfernte alle fünf weißen Steine. Dadurch stieg die Zahl der Gefangenen von Schwarz von 11 vor der Zählung (`reproduktion.captures[1]`) auf 16 danach (`meta.gefangene[1]`). Weiß blieb bei 61.

**Beispiel M18.** Die unmittelbare [Flächenschätzung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L3466-L3500) ohne Komi gibt Weiß vor diesem Zug 254 und Schwarz 107 Punkte, danach Weiß 255 und Schwarz 98. Der Stein besetzt einen von neun schwarzen Gebietspunkten. Die Schätzung zählt die übrigen acht nun als neutral. So steigt der geschätzte Vorsprung um zehn Punkte, während die [Schlusszählung der App](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L6133-L6210) nach Gebiet einen Punkt weniger ergibt. Aus dieser Momentaufnahme lässt sich der Grund für die Zugwahl der Baumsuche nicht ableiten.

## Wann die Versuchsregel gegriffen hätte

In der Partie war `passNachGegnerpass = 0`. Bei der Nachrechnung mit aktivierter [Versuchsregel](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L5473-L5486) wäre **Zug 354** die erste positive [Passentscheidung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L5513-L5525) im untersuchten Abschnitt gewesen. Damit hätte Weiß **23 Punkte** Vorsprung gegenüber dem tatsächlichen Ende bewahrt.

Nach Zug 301 ergeben die beiden [Zählvorschauen](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L845-L894) +152,5 mit geschätzt toten Steinen und +89,5 bei Entfernung allein der bewiesen toten Steine. Die Differenz von 63 Punkten überschreitet die Grenze von 2. Der Anteil freier Punkte in Gebieten, die an beide Farben grenzen, liegt mit 35,7 % über der Grenze von 25 %. Nach Zug 353 ergeben beide Vorschauen +126,5 bei 0 % gemischten Punkten. Der Mindestvorsprung von 20 Punkten ist damit ebenfalls erreicht.

Die 49 Steinzüge summieren sich laut Protokoll auf 166,853 s Suchzeit und 172,475 s Gesamtdauer. Auf die 23 Steinzüge ab Zug 354 entfallen davon 83,165 s und 85,749 s. Die Dauer eines hypothetischen Gegenpasses ist unbekannt.

## Warum das protokollierte Budget kleiner ist als die Suchzeit

Die [Oberfläche](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L6531-L6575) berechnet [`budgetMs`](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L6316-L6320) aus der Zahl freier Punkte. Die [Baumsuche](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L4812-L4814) verwendet die Zahl der [verbliebenen Kandidaten](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L5544-L5604). Mit den Parametern der Partie entspricht das [Zeitbudget](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L3135-L3173) für diese 49 Züge jeweils `max(1800, 4500 − 18 × Anzahl)` in Millisekunden. Die Mindestzeit für 80 Simulationen lag durchgehend unter 1.800 ms.

Vor M18 gab es 91 freie Punkte, 90 legale Züge und 38 Kandidaten nach den Filtern. Daraus ergeben sich 2.862 ms im Bericht und 3.816 ms für die Suche. Gemessen wurden 3.817 ms. Über alle 49 Züge entspricht die Suchzeit 38-mal genau dem rekonstruierten Suchbudget und liegt elfmal eine Millisekunde darüber.

## Aussagegrenze und Nachrechnung

Grundlage sind das Zugprotokoll und die KI-Diagnose einer einzelnen Handpartie. Die Nachrechnung verwendet [Stand 261884be](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html). Der Bericht enthält keine Versionskennung des gespielten Builds. Alle Vergleiche gelten für die aufgezeichnete Zugfolge und die Totsteinentscheidung der App. Der Fall ergänzt den [Passregel-Vergleich, Abschnitt 15](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/docs/passregel-vergleich.md#L511) und erlaubt allein keine Aussage über die Häufigkeit des Problems oder eine Änderung des Standards.

<details>
<summary>Stellung nach Zug 301, Protokollauszug und ausführbare Nachrechnung</summary>

Den JavaScript-Block am angegebenen Stand im Projektstamm als temporäre Datei mit Endung `.cjs` speichern und mit Node.js ausführen. Er spielt ausschließlich die protokollierten Züge nach und summiert die vorhandenen Zeiten. Er startet keine Baumsuche. Der Schalter gilt nur im Prüfprozess.

Die Brettzeilen laufen von 19 bis 1, die Spalten von A bis T ohne I. `X` steht für Schwarz, `O` für Weiß. Vor jeder weißen Antwort hat Schwarz gepasst. Der kurze Ausschnitt verwendet eine leere Vorgeschichte. Beim separaten Abgleich mit der vollständigen Partie waren die legalen Züge vor allen 49 Steinzügen identisch.

Die Ausgabe zeigt den Zug von Schwarz, den weißen Vorsprung mit Schätzung und nur mit bewiesenen Totsteinen sowie die Entscheidung der Versuchsregel.

```js
const assert = require('node:assert/strict');
const ki = require('./tests/rahmen').ladeKI({mitNetz: false});
const brett = Uint8Array.from([
  '..O.O...OX...XXXXO.', 'O.OO.O..OX...XXOXOO', '.OOXOOOOOX...XOOOOX',
  '..OXXXOXXXXXXXXO.O.', '.O.OXXXXXX....XXOOO', 'OOOOOXOXOXX...XXXO.',
  'X....OOOOOXXXXXOOOO', '...OO.O.OOOOX.XXO.O', '...O...OOX.OXXXXXO.',
  '..OOO.O.OXOOOXXXXOO', 'OO....O.OX.OOOOXO.O', '..OO...OXX.O.OXXOOX',
  'O.OOOOOOOOO.OXXXO..', 'O.O.OX..XO.OXXXXO..', '.O.O.OX.XXOOXXXOO..',
  'O.O..O..OOOXXXXXO..', 'XO.OOO....OX.XXOOO.', 'XOO......OOX.XOOXOO',
  '.........OXX.XXXXXX'
].join(''), c => '.XO'.indexOf(c));
const gefangen = {1: 11, 2: 46};
const extra = {gegnerPasste: true, wertung: 'territory', komi: 7.5};
const zuege = [
  // Zug, Punkt, budgetMs, zeiten.sucheMs, dauerMs
  [302, 'H4',  2340, 2988, 3116],
  [304, 'G6',  2358, 3006, 3142],
  [306, 'H5',  2358, 3024, 3148],
  [308, 'A1',  2376, 3042, 3164],
  [310, 'B13', 2358, 3024, 3149],
  [312, 'A12', 2376, 3042, 3163],
  [314, 'T7',  2376, 3061, 3184],
  [316, 'L8',  2376, 3097, 3220],
  [318, 'L11', 2394, 3114, 3238],
  [320, 'G19', 2412, 3132, 3243],
  [322, 'H19', 2430, 3169, 3278],
  [324, 'E13', 2448, 3186, 3298],
  [326, 'A19', 2466, 3204, 3315],
  [328, 'A17', 2484, 3222, 3332],
  [330, 'A16', 2502, 3240, 3349],
  [332, 'T5',  2520, 3294, 3406],
  [334, 'T3',  2538, 3313, 3430],
  [336, 'A2',  2556, 3330, 3444],
  [338, 'T16', 2574, 3366, 3484],
  [340, 'A11', 2574, 3384, 3500],
  [342, 'J1',  2592, 3402, 3513],
  [344, 'G1',  2610, 3420, 3536],
  [346, 'E1',  2628, 3439, 3549],
  [348, 'L9',  2646, 3457, 3568],
  [350, 'H6',  2574, 3384, 3497],
  [352, 'G4',  2538, 3348, 3460],
  [354, 'H2',  2538, 3367, 3479],
  [356, 'T6',  2556, 3402, 3511],
  [358, 'B19', 2574, 3421, 3532],
  [360, 'F1',  2592, 3456, 3572],
  [362, 'D1',  2610, 3474, 3597],
  [364, 'C1',  2628, 3492, 3602],
  [366, 'A8',  2646, 3528, 3641],
  [368, 'A10', 2664, 3546, 3657],
  [370, 'T4',  2682, 3564, 3674],
  [372, 'S5',  2700, 3582, 3689],
  [374, 'S7',  2718, 3618, 3730],
  [376, 'C12', 2736, 3654, 3766],
  [378, 'F12', 2754, 3673, 3780],
  [380, 'F10', 2772, 3690, 3797],
  [382, 'E9',  2790, 3708, 3829],
  [384, 'E5',  2808, 3726, 3835],
  [386, 'D4',  2826, 3744, 3867],
  [388, 'G18', 2844, 3780, 3902],
  [390, 'M18', 2862, 3817, 3926],
  [392, 'L18', 2880, 3690, 3798],
  [394, 'L17', 2898, 3708, 3817],
  [396, 'N18', 2916, 3780, 3891],
  [398, 'N19', 2934, 3745, 3857]
];
assert.equal(brett.length, 361);
assert.equal(zuege.length, 49);
assert.equal(ki.PARAMS.passNachGegnerpass, 0);
ki.PARAMS.passNachGegnerpass = 1; // nur im lokalen Prüfprozess

function kandidaten() {
  const legal = ki.getLegalMoves(brett, 2, new Set(), null);
  const ep = ki.bensonClassify(brett);
  const offen = legal.filter(m => ki._bnBornDead[2][m.idx] !== ep)
    .filter(m => !ki.fuelltEigenesAuge(brett, m.idx, 2));
  const rest = offen.filter(m => !ki.vergeblicherZug(brett, m.idx, 2));
  return [legal.length, rest.length || offen.length];
}

const budget = n => Math.max(1800, 4500 - 18*n);
let exakt = 0;
for (let k = 0; k <= zuege.length; k++) {
  const v = ki.passNachGegnerpassPruefung(brett, 2, gefangen, extra);
  const t = ki.zaehlVorschau(brett, 7.5, {modus: 'territory', gefangen});
  assert.equal(t.mitSchaetzung.schwarz, 31 + Math.max(0, k - 44));
  assert.equal(t.mitSchaetzung.weiss, 176 - Math.min(44, k));
  if (k === 0) {
    assert.equal(v.nur, 89.5);
    assert.equal(Math.round(v.gemischt * 1000), 357);
    assert.equal(t.anzahl.bewiesenTot + t.anzahl.geschaetztTot, 15);
  }
  if (k === 26) {
    assert.equal(gefangen[2], 61);
    assert.equal(v.gemischt, 0);
    assert.equal(v.nur, v.mit);
  }
  if (k === 49) {
    const tot = Array.from(brett.keys()).filter(i => t.bewiesenTot[i] || t.geschaetztTot[i]);
    assert.deepEqual(tot, [12, 29, 30, 31, 48]);
    assert.ok(tot.every(i => brett[i] === 2));
  }
  const a = ki.zaehlVorschau(brett, 7.5, {modus: 'area'}).mitSchaetzung;
  assert.equal(v.mit, 152.5 - k);
  assert.equal(-a.stand, 154.5);
  assert.equal(v.pass, k >= 26 && k <= 44);
  if ([0, 26, 44, 49].includes(k)) console.log(301 + 2*k, v.mit, v.nur, v.pass);
  if (k === 44 || k === 45) {
    const roh = [1, 2].map(f => ki.estimateArea(brett, f));
    assert.deepEqual(roh, k === 44 ? [107, 254] : [98, 255]);
  }
  if (k === zuege.length) break;
  const [zug, punkt, gemeldet, suche] = zuege[k];
  assert.equal(zug, 302 + 2*k);
  const leer = brett.filter(x => !x).length;
  const [legal, anzahl] = kandidaten();
  assert.equal(gemeldet, budget(leer));
  assert.notEqual(gemeldet, budget(anzahl));
  if (suche === budget(anzahl)) exakt++;
  assert.ok([0, 1].includes(suche - budget(anzahl)));
  if (zug === 390) assert.deepEqual([leer, legal, anzahl], [91, 90, 38]);
  const i = 19 * (19 - Number(punkt.slice(1))) + 'ABCDEFGHJKLMNOPQRST'.indexOf(punkt[0]);
  assert.equal(brett[i], 0);
  brett[i] = 2;
  gefangen[2] += ki.removeDeadGroups(brett, 1, i);
}
assert.equal(exakt, 38);
assert.equal(gefangen[2], 61);
for (const ab of [302, 354]) {
  const summen = [3, 4].map(i => zuege.filter(z => z[0] >= ab).reduce((s, z) => s + z[i], 0));
  assert.deepEqual(summen, ab === 302 ? [166853, 172475] : [83165, 85749]);
}
```

</details>

## Ergänzender Befund vom 30.12.2026 – Flächenwertung über 422 Züge

Die Partie mit 422 Zügen lief laut Hazeberry auf einem **Samsung Galaxy A20s**. Die KI spielte wieder Weiß auf **Schwer** mit 7,5 Komi auf 19 × 19, diesmal mit Flächenwertung. Ab Zug 387 passte Schwarz durchgehend. Weiß setzte noch **17 Steine**, bevor es in Zug 422 passte. Nach jedem der 18 schwarzen Pässe in diesem Abschnitt ergab die Schlusszählung der App denselben Stand wie am Ende. Schwarz erhielt 84 Punkte und Weiß 277 plus 7,5 Komi. **Der Vorsprung blieb bei Weiß +200,5.** In der ersten Partie kostete das Weiterspielen unter Gebietswertung dagegen 49 Punkte Vorsprung.

### Gegenpass und tatsächlicher Verlauf

Für jeden der 30 schwarzen Pässe wurde die Stellung vor der weißen Antwort gezählt. Die Tabelle fasst gleiche Ergebnisse zusammen. Die letzte Spalte zeigt, wann die oben beschriebene Versuchsregel auf den aufgezeichneten Stellungen gegriffen hätte. In der Partie war `passNachGegnerpass = 0`.

| Schwarze Pässe (jeweils jeder zweite Zug) | Vorsprung Weiß bei sofortigem Gegenpass | Versuchsregel |
| --- | ---: | --- |
| 309–323 | +200,5 | nein |
| 375 und 377 | +174,5 | nein |
| 379 und 381 | +200,5 | nein |
| 387 | +200,5 | nein |
| 389–403 | +200,5 | ja |
| 405–421 | +200,5 | nein |

Schon ein Gegenpass in Zug 310 hätte den späteren Endstand ergeben. Schwarz setzte aber ab Zug 325 und erneut in den Zügen 383 und 385 wieder Steine. Die Zwischenstände zeigen, warum sich die gesamte Fortsetzung ab dem ersten Pass nicht pauschal als wirkungslos einstufen lässt.

**Die Versuchsregel hätte erstmals in Zug 390 zum Gegenpass geführt.** Nach Zug 387 lagen die Vorschauen mit geschätzten und mit ausschließlich bewiesenen Totsteinen bei +200,5 und +195,5. Die Differenz von 5 überschritt die Grenze von 2. Nachdem Weiß mit T12 einen Stein geschlagen und Schwarz erneut gepasst hatte, ergaben beide +200,5 bei 0 % gemischten Punkten. Nach H17 in Zug 404 stieg die Differenz auf 8 Punkte. Damit war die Bedingung für den Gegenpass wieder verfehlt. Bei der Schlusszählung entfernte die App H17, H16 und H15 (Züge 404, 406 und 408). Die Zahl der Gefangenen von Schwarz stieg dadurch von 20 auf 23.

| Protokollierte weiße Steinzüge | Anzahl | MCTS-Simulationen | Suchzeit | Gesamtdauer der KI-Züge |
| --- | ---: | ---: | ---: | ---: |
| 388–420 | 17 | 9.365 | 58,402 s | 68,233 s |
| davon 390–420 | 16 | 8.821 | 55,085 s | 64,341 s |

Die Zeiten sind Summen aus `kiDiagnose` ohne den abschließenden Pass. Die Dauer eines früheren Gegenpasses ist unbekannt. Für alle 17 Steinzüge verzeichnet das Protokoll `Q 1.00`. Dieser [gerundete Wert des gewählten Zugs](https://github.com/Hazeberry/Go-html-Game-MoE/blob/261884be53f901dfe4de25016cf4b7a6e6b792a6/index.html#L5886) gibt weder die Punktedifferenz noch die Bewertungen der übrigen Kandidaten an. Der Befund belegt für diesen Abschnitt Zeitaufwand ohne zusätzlichen Flächengewinn. Er erklärt weder die Zugwahl der MCTS noch die Wirkung eines größeren Suchbudgets auf die Spielstärke.

<details>
<summary>Nachrechnung der zweiten Partie ab dem ersten schwarzen Pass</summary>

Grundlage ist der Diagnoseexport vom 30.12.2026 um 12:36:49 UTC. Die Nachrechnung verwendet ebenfalls `261884be`. Der gespielte Build ist im Export nicht ausgewiesen. Diesen Block separat wie den ersten ausführen. Die Zugfolge beginnt mit der weißen Antwort in Zug 310. Ein Bindestrich bedeutet Pass. Die Nachrechnung übernimmt die gespielten Züge und prüft die Schlussstände und die Versuchsregel, ohne die KI einen Zug suchen zu lassen.

```js
const assert = require('node:assert/strict');
const ki = require('./tests/rahmen').ladeKI({mitNetz: false});
const brett = Uint8Array.from([
  '..OOOXXXXOO..O.....', '.O.OXX..XO.OO.O....', '.O.OOX..XOO.XXO.O..',
  'X.OOXX..XO..OOO....', 'OOO.OXX.XXOO..O....', 'XOO.OOXXXXO...O..O.',
  'XO.OOOOXXXOO.O.....', 'XXOO.OOOXO.O.O...O.', 'XOO.O.OOO.O..OX....',
  'XXOOXOOO.OO...O..O.', 'XXOXXXOOO..OO.OOO.O', '.XXXXXXO....OO.XXOO',
  'XXXX.XXXO.O..OOOXO.', 'OXOX...XOO.OO.OXXXO', 'OXOX...XO.O..O.OXO.',
  'OOOXXXXXO.O.O..OO.O', 'XOOOXOXXOO.O.OO.XO.', '..OOOOXXO.O.O.OXXO.',
  '..OX.OXXXO.O..OXOOO'
].join(''), c => '.XO'.indexOf(c));
const folge = [
  'A2 - E1 - Q11 - P12 - M17 - A17 - Q3 - T5 R18',
  'S18 R19 S19 R16 S17 S16 T16 T15 S15 T17 R15 Q17 T14 T18 T16 T19',
  'P8 T15 Q16 P19 Q19 N19 T16 Q18 P19 T15 A19 T13 T16 Q14 Q15 T15',
  'S13 A1 T16 B1 S17 T15 R17 S18 T16 C18 T15 R11 S11 Q12 Q13 Q10',
  'R10 - S17 - R17 - S19 - R12 S18 T18 R19 R18 - T12 -',
  'J8 - B2 - A1 - R14 - B19 - M19 - L16 - H17 -',
  'H16 - H15 - O18 - N15 - M14 - D15 - B16 - C17 -',
  '-'
].join(' ').split(' ');
const extra = {gegnerPasste: true, wertung: 'area', komi: 7.5};
assert.equal(brett.length, 361);
assert.equal(folge.length, 113);
assert.equal(ki.PARAMS.passNachGegnerpass, 0);
ki.PARAMS.passNachGegnerpass = 1; // nur im lokalen Prüfprozess
const index = p => 19 * (19 - Number(p.slice(1))) + 'ABCDEFGHJKLMNOPQRST'.indexOf(p[0]);
let paesse = 0;
for (let zug = 310; zug <= 422; zug++) {
  if (zug === 310 || (zug % 2 === 0 && folge[zug - 311] === '-')) {
    paesse++;
    // Die Flächenwertung benötigt keine Gefangenenzahlen.
    const v = ki.passNachGegnerpassPruefung(brett, 2, {}, extra);
    assert.equal(v.mit, zug === 376 || zug === 378 ? 174.5 : 200.5);
    assert.equal(v.pass, zug >= 390 && zug <= 404);
    if (zug === 388) assert.equal(v.nur, 195.5);
    if (zug === 390) assert.deepEqual([v.nur, v.gemischt], [200.5, 0]);
    if (zug === 406) assert.equal(v.spanne, 8);
  }
  const p = folge[zug - 310];
  if (p === '-') continue;
  const i = index(p), farbe = zug % 2 === 0 ? 2 : 1;
  assert.equal(brett[i], 0);
  brett[i] = farbe;
  ki.removeDeadGroups(brett, 3 - farbe, i);
}
assert.equal(paesse, 30);
const t = ki.zaehlVorschau(brett, 7.5);
const tot = Array.from(brett.keys()).filter(i => t.bewiesenTot[i] || t.geschaetztTot[i]);
assert.deepEqual(tot, ['H17', 'H16', 'H15'].map(index));
assert.ok(tot.every(i => brett[i] === 2));
assert.deepEqual([t.mitSchaetzung.schwarz, t.mitSchaetzung.weiss], [84, 277]);

// Weiße Steinzüge 388, 390, …, 420 in Reihenfolge, je Sims, zeiten.sucheMs, dauerMs
const daten = [
  [544, 3317, 3892], [560, 3334, 3920], [555, 3350, 3937], [566, 3330, 3915],
  [571, 3368, 3947], [557, 3402, 3977], [545, 3424, 3999], [558, 3439, 4034],
  [567, 3478, 4051], [533, 3462, 4039], [535, 3408, 3986], [554, 3492, 4072],
  [548, 3475, 4052], [543, 3498, 4070], [544, 3511, 4083], [548, 3549, 4123],
  [537, 3565, 4136]
];
assert.equal(daten.length, 17);
const summen = ab => [0, 1, 2].map(i => daten.slice(ab).reduce((s, z) => s + z[i], 0));
assert.deepEqual(summen(0), [9365, 58402, 68233]);
assert.deepEqual(summen(1), [8821, 55085, 64341]);
```

</details>
