<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Lokale MCTS-Untersuchung nach PR #623

Explorative Stellungssuchen auf dem Apple M5 Pro. Kein formaler Messlauf, keine Partie, keine Änderung der Spielstandardwerte. Häufigere Zugwechsel belegen keinen Spielstärkegewinn.

## 1 · Bewertungsskala und Exploration

Zuerst der Wechsel innerhalb derselben Variante von 2 500 auf 10 000 Simulationen. Danach die Abweichung von der Referenz 200 × 1,4 beim gleichen Budget.

| Variante | Zugwechsel 2 500 auf 10 000 | Mehrheitswechsel | mindestens zwei Seeds wechseln |
|---|---:|---:|---:|
| skala-1600-puct-0.7 | 5/30 | 2/10 | 2/10 |
| skala-1600-puct-1.4 | 10/30 | 3/10 | 3/10 |
| skala-1600-puct-2.8 | 0/30 | 0/10 | 0/10 |
| skala-200-puct-0.7 | 4/30 | 1/10 | 1/10 |
| skala-200-puct-1.4 | 0/30 | 0/10 | 0/10 |
| skala-200-puct-2.8 | 3/30 | 1/10 | 1/10 |
| skala-800-puct-0.7 | 0/30 | 0/10 | 0/10 |
| skala-800-puct-1.4 | 6/30 | 2/10 | 2/10 |
| skala-800-puct-2.8 | 9/30 | 3/10 | 3/10 |

| Variante | Budget | anderer Zug als Referenz | Mehrheitswechsel | mindestens zwei Seeds anders |
|---|---:|---:|---:|---:|
| skala-1600-puct-0.7 | 2500 | 7/30 | 2/10 | 2/10 |
| skala-1600-puct-0.7 | 10000 | 6/30 | 2/10 | 2/10 |
| skala-1600-puct-1.4 | 2500 | 9/30 | 3/10 | 3/10 |
| skala-1600-puct-1.4 | 10000 | 7/30 | 2/10 | 2/10 |
| skala-1600-puct-2.8 | 2500 | 9/30 | 3/10 | 3/10 |
| skala-1600-puct-2.8 | 10000 | 9/30 | 3/10 | 3/10 |
| skala-200-puct-0.7 | 2500 | 1/30 | 0/10 | 0/10 |
| skala-200-puct-0.7 | 10000 | 4/30 | 1/10 | 1/10 |
| skala-200-puct-2.8 | 2500 | 3/30 | 1/10 | 1/10 |
| skala-200-puct-2.8 | 10000 | 0/30 | 0/10 | 0/10 |
| skala-800-puct-0.7 | 2500 | 6/30 | 2/10 | 2/10 |
| skala-800-puct-0.7 | 10000 | 6/30 | 2/10 | 2/10 |
| skala-800-puct-1.4 | 2500 | 6/30 | 2/10 | 2/10 |
| skala-800-puct-1.4 | 10000 | 6/30 | 2/10 | 2/10 |
| skala-800-puct-2.8 | 2500 | 9/30 | 3/10 | 3/10 |
| skala-800-puct-2.8 | 10000 | 6/30 | 2/10 | 2/10 |

Budgetwechsel, getrennt danach, ob die Suche bei 2 500 schon einen transformierten Wert mit Betrag über 0,99 hatte.

| Variante | Wechsel mit Anteil über 0,99 | Wechsel ohne solchen Wert |
|---|---:|---:|
| skala-1600-puct-0.7 | 0/0 | 5/30 |
| skala-1600-puct-1.4 | 0/0 | 10/30 |
| skala-1600-puct-2.8 | 0/0 | 0/30 |
| skala-200-puct-0.7 | 3/9 | 1/21 |
| skala-200-puct-1.4 | 0/10 | 0/20 |
| skala-200-puct-2.8 | 0/11 | 3/19 |
| skala-800-puct-0.7 | 0/0 | 0/30 |
| skala-800-puct-1.4 | 0/0 | 6/30 |
| skala-800-puct-2.8 | 0/0 | 9/30 |

Referenz 200 × 1,4, Budget 10 000, Median über die Seeds: Rohspanne, Spanne nach `tanh`, Q-Spanne und Anteil über 0,99.

| Stellung | Rohspanne p90−p10 | tanh-Spanne | Q-Spanne | Anteil über 0,99 |
|---|---:|---:|---:|---:|
| s29900000-z12 | 35.00 | 0.8010 | 0.322238 | 0.000 |
| s29900000-z40 | 50.00 | 1.1633 | 0.462442 | 0.000 |
| s29900000-z81 | 47.00 | 1.2359 | 0.117844 | 0.000 |
| s29900000-z160 | 77.00 | 0.7648 | 0.186619 | 0.000 |
| s29900000-z241 | 137.00 | 0.2154 | 0.013824 | 0.051 |
| s29900000-z280 | 86.00 | 0.3657 | 0.043541 | 0.000 |
| s29900001-z41 | 45.00 | 0.7886 | 0.088743 | 0.000 |
| s29900001-z120 | 52.00 | 0.1291 | 0.005780 | 0.000 |
| s29900001-z201 | 132.00 | 0.0222 | 0.001536 | 0.996 |
| s29900001-z361 | 220.00 | 0.0018 | 0.000070 | 1.000 |

`s29900000-z241`, Seed 1. Die Spalte Auswahl ist der festgehaltene Auswahlschritt, nicht die endgültige Zugwahl.

| Variante | Budget | Zug | M17 N | H11 N | M17 Q | H11 Q | M17 Prior | H11 Prior | bei | M17 gemischt | H11 gemischt | M17 Exploration | H11 Exploration |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| skala-1600-puct-0.7 | 2500 | H11 | 421 | 1377 | 0.2589 | 0.2870 | 0.3595 | 0.0706 | 2499 | 0.2589 | 0.2869 | 0.0298 | 0.0018 |
| skala-1600-puct-0.7 | 10000 | H11 | 861 | 7679 | 0.2601 | 0.2887 | 0.3595 | 0.0706 | 9999 | 0.2601 | 0.2887 | 0.0292 | 0.0006 |
| skala-1600-puct-1.4 | 2500 | M17 | 757 | 478 | 0.2604 | 0.2834 | 0.3595 | 0.0706 | 2499 | 0.2604 | 0.2834 | 0.0332 | 0.0103 |
| skala-1600-puct-1.4 | 10000 | H11 | 1767 | 5105 | 0.2617 | 0.2883 | 0.3595 | 0.0706 | 9999 | 0.2617 | 0.2883 | 0.0285 | 0.0019 |
| skala-1600-puct-2.8 | 2500 | M17 | 838 | 281 | 0.2609 | 0.2857 | 0.3595 | 0.0706 | 2499 | 0.2609 | 0.2857 | 0.0600 | 0.0350 |
| skala-1600-puct-2.8 | 10000 | M17 | 2915 | 2306 | 0.2625 | 0.2885 | 0.3595 | 0.0706 | 9999 | 0.2625 | 0.2885 | 0.0345 | 0.0086 |
| skala-200-puct-0.7 | 2500 | N19 | 726 | 566 | 0.9676 | 0.9805 | 0.3595 | 0.0706 | 2499 | 0.9676 | 0.9805 | 0.0173 | 0.0044 |
| skala-200-puct-0.7 | 10000 | H11 | 1942 | 4368 | 0.9690 | 0.9808 | 0.3595 | 0.0706 | 9999 | 0.9690 | 0.9808 | 0.0130 | 0.0011 |
| skala-200-puct-1.4 | 2500 | M17 | 812 | 276 | 0.9665 | 0.9796 | 0.3595 | 0.0706 | 2499 | 0.9665 | 0.9796 | 0.0310 | 0.0178 |
| skala-200-puct-1.4 | 10000 | M17 | 2886 | 1969 | 0.9684 | 0.9808 | 0.3595 | 0.0706 | 9999 | 0.9684 | 0.9808 | 0.0174 | 0.0050 |
| skala-200-puct-2.8 | 2500 | M17 | 884 | 208 | 0.9690 | 0.9785 | 0.3595 | 0.0706 | 2499 | 0.9690 | 0.9785 | 0.0569 | 0.0473 |
| skala-200-puct-2.8 | 10000 | M17 | 3398 | 1009 | 0.9691 | 0.9792 | 0.3595 | 0.0706 | 9999 | 0.9691 | 0.9792 | 0.0296 | 0.0196 |
| skala-800-puct-0.7 | 2500 | H11 | 268 | 1832 | 0.4879 | 0.5339 | 0.3595 | 0.0706 | 2499 | 0.4879 | 0.5339 | 0.0468 | 0.0013 |
| skala-800-puct-0.7 | 10000 | H11 | 554 | 8498 | 0.4849 | 0.5297 | 0.3595 | 0.0706 | 9999 | 0.4849 | 0.5297 | 0.0453 | 0.0006 |
| skala-800-puct-1.4 | 2500 | H11 | 527 | 1113 | 0.4877 | 0.5310 | 0.3595 | 0.0706 | 2499 | 0.4877 | 0.5311 | 0.0477 | 0.0044 |
| skala-800-puct-1.4 | 10000 | H11 | 1146 | 6986 | 0.4887 | 0.5312 | 0.3595 | 0.0706 | 9999 | 0.4887 | 0.5312 | 0.0439 | 0.0014 |
| skala-800-puct-2.8 | 2500 | M17 | 784 | 437 | 0.4887 | 0.5302 | 0.3595 | 0.0706 | 2499 | 0.4887 | 0.5302 | 0.0641 | 0.0226 |
| skala-800-puct-2.8 | 10000 | H11 | 2113 | 4231 | 0.4893 | 0.5323 | 0.3595 | 0.0706 | 9999 | 0.4893 | 0.5322 | 0.0476 | 0.0047 |

## 2 · Netzprior und Kandidatenauswahl

| Variante | Lambda Median, Zug ab 80 | Kandidaten vor und nach dem Netz verschieden | anderer Zug als Standard |
|---|---:|---:|---:|
| netz-aus | 0.00 | 0/60 | 30/60 |
| netz-halb | 0.40 | 0/60 | 24/60 |
| netz-ohne-nachruecken | 0.80 | 0/60 | 12/60 |
| netz-standard | 0.80 | 36/60 | 0/60 |

Negativkontrolle: Stellungen vor Halbzug 80.

| Variante | Suchen vor Zug 80 | davon Lambda 0 |
|---|---:|---:|
| netz-aus | 18 | 18 |
| netz-halb | 18 | 18 |
| netz-ohne-nachruecken | 18 | 18 |
| netz-standard | 18 | 18 |

`s29900000-z241`, Seed 1, Budget 10 000.

| Variante | Zug | M17 N | H11 N | M17 Prior | H11 Prior | neu in den ersten 16 | nicht mehr in den ersten 16 |
|---|---|---:|---:|---:|---:|---|---|
| netz-aus | K15 | — | — | — | — | — | — |
| netz-halb | K15 | — | — | — | — | — | — |
| netz-ohne-nachruecken | K15 | — | — | — | — | — | — |
| netz-standard | M17 | 2886 | 1969 | 0.3595 | 0.0706 | M17 N19 H11 N16 | S6 T15 T16 S17 |

## 4 · Rollouttiefe

Vorhandene Suchen aus #623, dieselben zehn Stellungen, Seeds und Budgets 2 500 und 10 000.

| Arm | Budget | Median ms/Sim | Median Rolloutlänge | Median Baumtiefe | anderer Zug als Tiefe 24 |
|---|---:|---:|---:|---:|---:|
| referenz | 2500 | 0.220 | 24.00 | 10.0 | 0/30 |
| referenz | 10000 | 0.208 | 24.00 | 12.0 | 0/30 |
| rollout-48 | 2500 | 0.413 | 48.00 | 11.0 | 0/30 |
| rollout-48 | 10000 | 0.406 | 48.00 | 12.0 | 2/30 |
| rollout-96 | 2500 | 0.854 | 96.00 | 10.0 | 10/30 |
| rollout-96 | 10000 | 0.895 | 96.00 | 12.0 | 10/30 |

Budgets für ungefähr gleiche Rechenzeit, festgelegt vor der Auswertung: Tiefe 48 mit 1331 Simulationen, Tiefe 96 mit 644. Sollzeit ist die Medianzeit der Referenz bei 2 500 Simulationen, 550.1 ms.

| Arm | Budget | Median ms | Abweichung zur Sollzeit | Median Rolloutlänge | anderer Zug als Referenz 2 500 |
|---|---:|---:|---:|---:|---:|
| zeit-48 | 1331 | 503.3 | -46.9 | 48.00 | 2/30 |
| zeit-96 | 644 | 532.3 | -17.9 | 96.00 | 7/30 |

## 5 · Erweiterte Stichprobe aus #623

Nur Budget 2 500. Ein Budgetvergleich ist hier nicht möglich.

| Arm | anderer Zug | mindestens zwei Seeds anders | Mehrheitswechsel |
|---|---:|---:|---:|
| prior-9 | 28/120 | 8/40 | 6/37 |
| wurzel-64 | 31/120 | 10/40 | 5/36 |
| skala-1600 | 36/120 | 12/40 | 10/37 |
| rollout-96 | 34/120 | 13/40 | 5/33 |

Gemeinsame Menge mit Mehrheit in allen fünf Armen: 30 Stellungen.

| Arm | Mehrheitswechsel in der gemeinsamen Menge |
|---|---:|
| prior-9 | 4/30 |
| wurzel-64 | 2/30 |
| skala-1600 | 5/30 |
| rollout-96 | 5/30 |

