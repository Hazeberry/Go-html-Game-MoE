<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Samsung A20S, 422 Züge, und Präzisierung der lokalen Untersuchung

Lokale Auswertung. Die Passregel und `index.html` sind unverändert. Die lokale Suche nutzt 500 feste Simulationen und Seed 1. Der Handy-Zug ist die beobachtete Entscheidung. Häufigere Zugwechsel belegen keinen Spielstärkegewinn.

## 1 · Alle 30 Entscheidungen nach einem schwarzen Pass

Die Passprüfung liest den höchsten Ranglistenwert, nicht den später gespielten Zug. Bei Krisengewicht 1 ist `evaluateMove` die Tsumego-Bewertung. Der Zufallsterm liegt dort zwischen 0 und 3.

| Zug | Handy | lokal | bester Kandidat | Ranglistenwert | Krisengewicht | evaluateMove | Musterbeitrag | gespielter Rang | Passprüfung |
|---:|---|---|---|---:|---:|---:|---:|---:|---|
| 310 | A2 | A2 | P8 | 9776.13 | 1.00 | 9942.93 | -166.8 | 4 | nicht gestartet |
| 312 | E1 | E1 | P8 | 9744.33 | 1.00 | 9942.93 | -198.6 | 3 | nicht gestartet |
| 314 | Q11 | Q11 | P8 | 9744.33 | 1.00 | 9942.93 | -198.6 | 3 | nicht gestartet |
| 316 | P12 | P12 | P8 | 9918.73 | 1.00 | 9942.93 | -24.2 | 3 | nicht gestartet |
| 318 | M17 | M17 | P8 | 9816.05 | 1.00 | 9982.85 | -166.8 | 4 | nicht gestartet |
| 320 | A17 | A17 | P8 | 9784.25 | 1.00 | 9982.85 | -198.6 | 6 | nicht gestartet |
| 322 | Q3 | Q3 | P8 | 9784.25 | 1.00 | 9982.85 | -198.6 | 2 | nicht gestartet |
| 324 | T5 | T5 | P8 | 9816.05 | 1.00 | 9982.85 | -166.8 | 8 | nicht gestartet |
| 376 | S17 | S17 | R12 | 5444.68 | 1.00 | 5062.28 | 382.4 | 18 | nicht gestartet |
| 378 | R17 | R17 | R17 | 5654.18 | 1.00 | 5032.98 | 621.2 | 1 | nicht gestartet |
| 380 | S19 | S19 | S19 | 10586.51 | 1.00 | 10522.91 | 63.6 | 1 | nicht gestartet |
| 382 | R12 | R12 | R12 | 5327.12 | 1.00 | 5300.72 | 26.4 | 1 | nicht gestartet |
| 388 | T12 | T12 | O18 | 4944.51 | 1.00 | 4862.91 | 81.6 | 4 | nicht gestartet |
| 390 | J8 | J8 | O18 | 4801.91 | 1.00 | 4862.91 | -61.0 | 41 | nicht gestartet |
| 392 | B2 | B2 | O18 | 4770.11 | 1.00 | 4862.91 | -92.8 | 3 | nicht gestartet |
| 394 | A1 | A1 | O18 | 4770.11 | 1.00 | 4862.91 | -92.8 | 10 | nicht gestartet |
| 396 | R14 | R14 | O18 | 4770.11 | 1.00 | 4862.91 | -92.8 | 2 | nicht gestartet |
| 398 | B19 | B19 | O18 | 4801.91 | 1.00 | 4862.91 | -61.0 | 18 | nicht gestartet |
| 400 | M19 | M19 | O18 | 4770.14 | 1.00 | 4862.94 | -92.8 | 4 | nicht gestartet |
| 402 | L16 | L16 | O18 | 5085.01 | 1.00 | 4860.01 | 225.0 | 10 | nicht gestartet |
| 404 | H17 | H17 | O18 | 5063.41 | 1.00 | 5020.01 | 43.4 | 4 | nicht gestartet |
| 406 | H16 | H16 | O18 | 4920.81 | 1.00 | 5020.01 | -99.2 | 4 | nicht gestartet |
| 408 | H15 | H15 | O18 | 4923.74 | 1.00 | 5022.94 | -99.2 | 5 | nicht gestartet |
| 410 | O18 | O18 | O18 | 4920.81 | 1.00 | 5020.01 | -99.2 | 1 | nicht gestartet |
| 412 | N15 | N15 | C17 | 2258.18 | 1.00 | 2341.58 | -83.4 | 53 | nicht gestartet |
| 414 | M14 | M14 | C17 | 2258.18 | 1.00 | 2341.58 | -83.4 | 4 | nicht gestartet |
| 416 | D15 | D15 | C17 | 2258.18 | 1.00 | 2341.58 | -83.4 | 30 | nicht gestartet |
| 418 | B16 | B16 | C17 | 3094.18 | 1.00 | 2821.58 | 272.6 | 2 | nicht gestartet |
| 420 | C17 | C17 | C17 | 3431.98 | 1.00 | 2821.58 | 610.4 | 1 | nicht gestartet |
| 422 | PASS | pass | R6 | -70.50 | 0.00 | 0.10 | -70.6 | — | gestartet |

Bestandteile des höchsten Kandidaten. Bei Krisengewicht 1 zählen Schlag, Nakade, Augen und der Zufallsterm. Fläche und Gebiet stehen daneben, gehen bei Krisengewicht 1 aber nicht in den Ranglistenwert ein.

| Zug | bester | Schlagbonus | Nakade | Augen | Freiheit und Rest ohne Zufall | Zufall | Fläche | Gebiet | Musterbeitrag | verhindert die Passprüfung |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 310 | P8 | 8400 | 600 | 300 | 640.0 | 2.934 | 450 | 1200 | -166.8 | Tsumego-Bewertung |
| 312 | P8 | 8400 | 600 | 300 | 640.0 | 2.934 | 450 | 1200 | -198.6 | Tsumego-Bewertung |
| 314 | P8 | 8400 | 600 | 300 | 640.0 | 2.934 | 450 | 1200 | -198.6 | Tsumego-Bewertung |
| 316 | P8 | 8400 | 600 | 300 | 640.0 | 2.934 | 450 | 1200 | -24.2 | Tsumego-Bewertung |
| 318 | P8 | 8400 | 600 | 300 | 680.0 | 2.847 | 450 | 1200 | -166.8 | Tsumego-Bewertung |
| 320 | P8 | 8400 | 600 | 300 | 680.0 | 2.847 | 450 | 1200 | -198.6 | Tsumego-Bewertung |
| 322 | P8 | 8400 | 600 | 300 | 680.0 | 2.847 | 450 | 1200 | -198.6 | Tsumego-Bewertung |
| 324 | P8 | 8400 | 600 | 300 | 680.0 | 2.847 | 450 | 1200 | -166.8 | Tsumego-Bewertung |
| 376 | R12 | 2400 | 1200 | 300 | 1160.0 | 2.275 | 150 | 400 | 382.4 | Tsumego-Bewertung |
| 378 | R17 | 2400 | 950 | 200 | 1480.0 | 2.984 | 150 | 400 | 621.2 | Tsumego-Bewertung |
| 380 | S19 | 9600 | 600 | 200 | 120.0 | 2.905 | 540 | 1440 | 63.6 | Tsumego-Bewertung |
| 382 | R12 | 2400 | 1200 | 300 | 1400.0 | 0.718 | 150 | 400 | 26.4 | Tsumego-Bewertung |
| 388 | O18 | 2400 | 600 | 300 | 1560.0 | 2.905 | 150 | 400 | 81.6 | Tsumego-Bewertung |
| 390 | O18 | 2400 | 600 | 300 | 1560.0 | 2.905 | 150 | 400 | -61.0 | Tsumego-Bewertung |
| 392 | O18 | 2400 | 600 | 300 | 1560.0 | 2.905 | 150 | 400 | -92.8 | Tsumego-Bewertung |
| 394 | O18 | 2400 | 600 | 300 | 1560.0 | 2.905 | 150 | 400 | -92.8 | Tsumego-Bewertung |
| 396 | O18 | 2400 | 600 | 300 | 1560.0 | 2.905 | 150 | 400 | -92.8 | Tsumego-Bewertung |
| 398 | O18 | 2400 | 600 | 300 | 1560.0 | 2.905 | 150 | 400 | -61.0 | Tsumego-Bewertung |
| 400 | O18 | 2400 | 600 | 300 | 1560.0 | 2.943 | 150 | 400 | -92.8 | Tsumego-Bewertung |
| 402 | O18 | 2400 | 600 | 300 | 1560.0 | 0.008 | 150 | 400 | 225.0 | Tsumego-Bewertung |
| 404 | O18 | 2400 | 600 | 300 | 1720.0 | 0.008 | 150 | 400 | 43.4 | Tsumego-Bewertung |
| 406 | O18 | 2400 | 600 | 300 | 1720.0 | 0.008 | 150 | 400 | -99.2 | Tsumego-Bewertung |
| 408 | O18 | 2400 | 600 | 300 | 1720.0 | 2.943 | 150 | 400 | -99.2 | Tsumego-Bewertung |
| 410 | O18 | 2400 | 600 | 300 | 1720.0 | 0.008 | 150 | 400 | -99.2 | Tsumego-Bewertung |
| 412 | C17 | 1200 | 600 | 300 | 240.0 | 1.582 | 90 | 240 | -83.4 | Tsumego-Bewertung |
| 414 | C17 | 1200 | 600 | 300 | 240.0 | 1.582 | 90 | 240 | -83.4 | Tsumego-Bewertung |
| 416 | C17 | 1200 | 600 | 300 | 240.0 | 1.582 | 90 | 240 | -83.4 | Tsumego-Bewertung |
| 418 | C17 | 1200 | 600 | 300 | 720.0 | 1.582 | 90 | 240 | 272.6 | Tsumego-Bewertung |
| 420 | C17 | 1200 | 600 | 300 | 720.0 | 1.582 | 90 | 240 | 610.4 | Tsumego-Bewertung |
| 422 | R6 | — | — | — | — | 0.096 | 0 | 0 | -70.6 | nicht verhindert, Musterbeitrag |

## 2 · H17, H16 und H15

| Zug | Punkt | vorher | nachher | Freiheiten danach | Gruppe danach | estimateArea Schwarz/Weiß vorher | danach | Zählvorschau Fläche danach | geschätzt tot danach |
|---:|---|---|---|---:|---:|---|---|---|---|
| 404 | H17 | leer | geschätzt tot | 3 | 1 | 88/270 | 81/271 | 84/277 | 1 |
| 406 | H16 | leer | geschätzt tot | 4 | 2 | 81/271 | 81/272 | 84/277 | 2 |
| 408 | H15 | leer | geschätzt tot | 3 | 3 | 81/272 | 81/273 | 84/277 | 3 |

Nach Zug 420, vor dem Pass:

- H17: geschätzt tot, 3 Freiheiten, Gruppe 3.
- H16: geschätzt tot, 3 Freiheiten, Gruppe 3.
- H15: geschätzt tot, 3 Freiheiten, Gruppe 3.

Zählvorschau nach Zug 420: Fläche 84 zu 277, Stand -200.5. Gebiet 38 zu 202, Stand -171.5. Bewiesen tot 0, geschätzt tot 3, bewiesen lebend 199, unbewiesen 57.

Nach der Partie nennt der Export als entfernt: H17, H16, H15. Gefangene danach: Schwarz 23, Weiß 112.

Eigene Bewertung der drei gespielten Züge, nicht des höchsten Kandidaten:

| Zug | Punkt | Rang | Ranglistenwert | evaluateMove | Musterbeitrag | Fläche | Gebiet |
|---:|---|---:|---:|---:|---:|---:|---:|
| 404 | H17 | 4 | 178.21 | 867.21 | -689.0 | 240 | 640 |
| 406 | H16 | 4 | 802.15 | 110.55 | 691.6 | 30 | 80 |
| 408 | H15 | 5 | 558.73 | 70.13 | 488.6 | 30 | 80 |

## 3 · Zug 420 und Zug 422

Zug 420: bester Kandidat C17, Ranglistenwert 3431.98, evaluateMove 2821.58, Musterbeitrag 610.4, Krisengewicht 1. Lokal und Handy spielen C17.

Zug 422: bester Kandidat R6, Ranglistenwert -70.50, evaluateMove 0.10, Musterbeitrag -70.6, Krisengewicht 0, Fläche 0, Gebiet 0. Lokal und Handy passen.

Differenz der besten Ranglistenwerte: 3502.49.

## 4 · Skala, Nenner und Sättigung

Ungesättigt heißt: der Anteil der transformierten Werte mit Betrag über 0,99 ist 0. Die Referenz ist 200 × 1,4. Bei Budget 2 500 hat die Referenz 30 Suchen. Davon sind 10 gesättigt und 20 ungesättigt. Der Nenner 20 ist diese ungesättigte Referenzmenge, nicht die 30 Suchen der Variante.

Gesättigte Referenzsuchen bei 2 500:

- s29900000-z241, Seed 1, Zug M17, Anteil 0.0256
- s29900000-z241, Seed 2, Zug M17, Anteil 0.0312
- s29900000-z241, Seed 3, Zug M17, Anteil 0.0296
- s29900000-z280, Seed 2, Zug E17, Anteil 0.0004
- s29900001-z201, Seed 1, Zug F16, Anteil 0.9960
- s29900001-z201, Seed 2, Zug F16, Anteil 0.9952
- s29900001-z201, Seed 3, Zug F16, Anteil 0.9956
- s29900001-z361, Seed 1, Zug T18, Anteil 1.0000
- s29900001-z361, Seed 2, Zug T18, Anteil 1.0000
- s29900001-z361, Seed 3, Zug T18, Anteil 1.0000

| Variante | Budget | Wechsel bei ungesättigter Referenz | Wechsel bei gesättigter Referenz | Wechsel bei ungesättigter Variante | Wechsel bei gesättigter Variante | Wechsel bei beiden ungesättigt |
|---|---:|---:|---:|---:|---:|---:|
| skala-1600-puct-0.7 | 2500 | 3/20 | 4/10 | 7/30 | 0/0 | 3/20 |
| skala-1600-puct-0.7 | 10000 | 0/18 | 6/12 | 6/30 | 0/0 | 0/18 |
| skala-1600-puct-1.4 | 2500 | 9/20 | 0/10 | 9/30 | 0/0 | 9/20 |
| skala-1600-puct-1.4 | 10000 | 3/18 | 4/12 | 7/30 | 0/0 | 3/18 |
| skala-1600-puct-2.8 | 2500 | 9/20 | 0/10 | 9/30 | 0/0 | 9/20 |
| skala-1600-puct-2.8 | 10000 | 9/18 | 0/12 | 9/30 | 0/0 | 9/18 |
| skala-200-puct-0.7 | 2500 | 0/20 | 1/10 | 0/21 | 1/9 | 0/20 |
| skala-200-puct-0.7 | 10000 | 1/18 | 3/12 | 1/19 | 3/11 | 1/18 |
| skala-200-puct-2.8 | 2500 | 3/20 | 0/10 | 3/19 | 0/11 | 3/18 |
| skala-200-puct-2.8 | 10000 | 0/18 | 0/12 | 0/18 | 0/12 | 0/18 |
| skala-800-puct-0.7 | 2500 | 0/20 | 6/10 | 6/30 | 0/0 | 0/20 |
| skala-800-puct-0.7 | 10000 | 0/18 | 6/12 | 6/30 | 0/0 | 0/18 |
| skala-800-puct-1.4 | 2500 | 3/20 | 3/10 | 6/30 | 0/0 | 3/20 |
| skala-800-puct-1.4 | 10000 | 0/18 | 6/12 | 6/30 | 0/0 | 0/18 |
| skala-800-puct-2.8 | 2500 | 9/20 | 0/10 | 9/30 | 0/0 | 9/20 |
| skala-800-puct-2.8 | 10000 | 3/18 | 3/12 | 6/30 | 0/0 | 3/18 |

## 5 · Netz nach Budget und Stellung

| Stellung | Budget | halbe Mischung anders | volle Mischung anders | Nachrücken ändert den Zug | Liste geändert |
|---|---:|---:|---:|---:|---:|
| s29900000-z81 | 2500 | 0/3 | 0/3 | 0/3 | 0/3 |
| s29900000-z160 | 2500 | 0/3 | 0/3 | 0/3 | 3/3 |
| s29900000-z241 | 2500 | 0/3 | 0/3 | 3/3 | 3/3 |
| s29900000-z280 | 2500 | 3/3 | 3/3 | 0/3 | 3/3 |
| s29900001-z120 | 2500 | 3/3 | 3/3 | 3/3 | 3/3 |
| s29900001-z201 | 2500 | 0/3 | 3/3 | 0/3 | 3/3 |
| s29900001-z361 | 2500 | 0/3 | 3/3 | 0/3 | 3/3 |
| s29900000-z81 | 10000 | 0/3 | 0/3 | 0/3 | 0/3 |
| s29900000-z160 | 10000 | 0/3 | 0/3 | 0/3 | 3/3 |
| s29900000-z241 | 10000 | 0/3 | 0/3 | 3/3 | 3/3 |
| s29900000-z280 | 10000 | 3/3 | 3/3 | 0/3 | 3/3 |
| s29900001-z120 | 10000 | 3/3 | 3/3 | 3/3 | 3/3 |
| s29900001-z201 | 10000 | 0/3 | 3/3 | 0/3 | 3/3 |
| s29900001-z361 | 10000 | 0/3 | 3/3 | 0/3 | 3/3 |

Die zwölf Züge, die ein nachgerückter Kandidat gewonnen hat:

| Stellung | Budget | Seed | ohne Nachrücken | gewonnener nachgerückter Zug | nachgerückt | verdrängt |
|---|---:|---:|---|---|---|---|
| s29900000-z241 | 2500 | 1 | K15 | M17 | M17 N19 H11 N16 | S6 T15 T16 S17 |
| s29900000-z241 | 2500 | 2 | K15 | M17 | M17 N19 H11 N16 | S6 T15 T16 S17 |
| s29900000-z241 | 2500 | 3 | K15 | M17 | M17 N19 H11 N16 | S6 T15 T16 S17 |
| s29900000-z241 | 10000 | 1 | K15 | M17 | M17 N19 H11 N16 | S6 T15 T16 S17 |
| s29900000-z241 | 10000 | 2 | K15 | M17 | M17 N19 H11 N16 | S6 T15 T16 S17 |
| s29900000-z241 | 10000 | 3 | K15 | M17 | M17 N19 H11 N16 | S6 T15 T16 S17 |
| s29900001-z120 | 2500 | 1 | C14 | E14 | E14 D2 J15 | D16 B15 B12 |
| s29900001-z120 | 2500 | 2 | C14 | E14 | E14 D2 J15 | D16 B15 B12 |
| s29900001-z120 | 2500 | 3 | C14 | E14 | E14 D2 J15 | D16 B15 B12 |
| s29900001-z120 | 10000 | 1 | C14 | E14 | E14 D2 J15 | D16 B15 B12 |
| s29900001-z120 | 10000 | 2 | C14 | E14 | E14 D2 J15 | D16 B15 B12 |
| s29900001-z120 | 10000 | 3 | C14 | E14 | E14 D2 J15 | D16 B15 B12 |

