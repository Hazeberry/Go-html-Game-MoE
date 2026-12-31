# MCTS-Mechanismusdiagnose, Zählung aus den Rohdaten

Kein formaler Messlauf. Seeds zählen nicht als zusätzliche Stellungen. Eine Mehrheit liegt nur vor, wenn ein Zug mindestens zwei der drei Seeds gewinnt. Drei verschiedene Züge ergeben keine Mehrheit. Ein Mehrheitswechsel zählt nur, wenn beide Vergleichsarme eine eindeutige Mehrheit haben. Bei Prior und Q zählt ein Stellung-Budget-Paar, wenn mindestens zwei der drei Seeds dasselbe zeigen.

## Reproduzierbarkeit des Referenzarms

Vergleich mit Lauf 2 der Skalierungsdiagnose, für `s29900001-z361` mit Lauf 3. Budgets 500, 2 500 und 10 000. Stellungen der erweiterten Stichprobe haben dort keine Vergleichszeile.

Keine der Suchen dieses Ordners hat eine Vergleichszeile in Lauf 2 oder Lauf 3.

## Arme

| Arm | gültige Suchen | anderer Zug als Referenz, Suchen | mindestens zwei Seeds anders | andere Mehrheitszugwahl | gleiche Zugwahl über die Seeds | Median Anteil | Median Tiefe | Median ms/Sim | Summe Sekunden | Median Q-Spanne |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| referenz | 120 | 0/120 | 0/40 | 0/38 | 34/40 | 0.475 | 11.0 | 0.219 | 67.4 | 0.180728 |
| prior-9 | 120 | 28/120 | 8/40 | 6/37 | 29/40 | 0.634 | 18.0 | 0.214 | 65.7 | 0.207163 |
| wurzel-64 | 120 | 31/120 | 10/40 | 5/36 | 30/40 | 0.427 | 10.0 | 0.217 | 66.8 | 0.424974 |
| skala-1600 | 120 | 36/120 | 12/40 | 10/37 | 36/40 | 0.370 | 10.0 | 0.209 | 63.8 | 0.041406 |
| rollout-96 | 120 | 34/120 | 13/40 | 5/33 | 29/40 | 0.473 | 11.0 | 0.961 | 289.7 | 0.346941 |

## Prior, höchster Prior, höchstes Q, fast unbesuchte Kinder

Fast unbesucht heißt höchstens 1 Prozent der Wurzelbesuche. Die Korrelation ist der Median der Pearson-Korrelation zwischen Prior und Besuchsanteil der Wurzelkinder.

| Arm | Budget | höchster Prior gewinnt | höchstes Q gewinnt | höheres Q und kleinerer Prior gewinnt | Median fast unbesucht | Median Korrelation |
|---|---:|---:|---:|---:|---:|---:|
| referenz | 2500 | 22/40 | 21/40 | 15/40 | 6.0 | 0.820 |
| prior-9 | 2500 | 20/40 | 18/40 | 12/40 | 11.0 | 0.788 |

## Endspiel-Netz an der Wurzel

| Stellung | Suchen mit Netzbeimischung | Median Lambda |
|---|---:|---:|
| s24400001-z81 | 3/3 | 0.80 |
| s24400002-z161 | 3/3 | 0.80 |
| s24400004-z281 | 3/3 | 0.80 |
| s24400005-z21 | 0/3 | 0.00 |
| s24400007-z161 | 3/3 | 0.80 |
| s24400008-z241 | 3/3 | 0.80 |
| s24400009-z281 | 3/3 | 0.80 |
| s24400010-z21 | 0/3 | 0.00 |
| s24400011-z81 | 3/3 | 0.80 |
| s24400012-z161 | 3/3 | 0.80 |
| s24400013-z241 | 3/3 | 0.80 |
| s24400014-z281 | 3/3 | 0.80 |
| s24400015-z21 | 0/3 | 0.00 |
| s24400016-z81 | 3/3 | 0.80 |
| s24400017-z161 | 3/3 | 0.80 |
| s24400018-z241 | 3/3 | 0.80 |
| s24400019-z281 | 3/3 | 0.80 |
| s24400021-z81 | 3/3 | 0.80 |
| s24400022-z161 | 3/3 | 0.80 |
| s24400023-z241 | 3/3 | 0.80 |
| s24400024-z281 | 3/3 | 0.80 |
| s24400026-z81 | 3/3 | 0.80 |
| s24400027-z161 | 3/3 | 0.80 |
| s24400028-z241 | 3/3 | 0.80 |
| s24400029-z282 | 3/3 | 0.80 |
| s24400030-z21 | 0/3 | 0.00 |
| s24400032-z161 | 3/3 | 0.80 |
| s24400036-z81 | 3/3 | 0.80 |
| s24400037-z161 | 3/3 | 0.80 |
| s24400038-z241 | 3/3 | 0.80 |
| s24400041-z81 | 3/3 | 0.80 |
| s24400043-z241 | 3/3 | 0.80 |
| s24400044-z281 | 3/3 | 0.80 |
| s24400045-z21 | 0/3 | 0.00 |
| s24400047-z161 | 3/3 | 0.80 |
| s24400048-z241 | 3/3 | 0.80 |
| s24400049-z281 | 3/3 | 0.80 |
| s24400050-z21 | 0/3 | 0.00 |
| s24400051-z81 | 3/3 | 0.80 |
| s24400052-z161 | 3/3 | 0.80 |

## Prior und Besuche, Referenz, `s29900000-z241`

| Budget | Seed | Zug | M17 N | H11 N | M17 Q | H11 Q | M17 Prior | H11 Prior |
|---:|---:|---|---:|---:|---:|---:|---:|---:|

## Auswahlrechnung, Referenz, `s29900000-z241`, Seed 1

Der Schnappschuss hält die Auswahl vor der genannten Wurzelbesuchszahl fest. Gewählt ist der Zug dieser einen Simulation, nicht die spätere Zugwahl.

| Budget | bei | gewählt | Zug | N | direktes Q | AMAF-Q | Beta | gemischtes Q | Exploration | PUCT | Prior |
|---:|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|

## Breite der Wurzel

GNU-Go-Züge stammen aus Lauf 2 der Skalierungsdiagnose und gelten nicht als bewiesene beste Züge. Die beiden Endspielstellungen hatten dort keinen Steinzug.

| Arm | Median Wurzelkinder | Median neu gegenüber 16 | Median davon besucht | gewählter Zug war nicht unter den bisherigen 16 | GNU-Go-Zug unter den Wurzelkindern | Median Tiefe | Median ms/Sim |
|---|---:|---:|---:|---:|---:|---:|---:|
| referenz | 16.0 | 0.0 | 0.0 | 0/120 | 0/0 | 11.0 | 0.219 |
| wurzel-64 | 64.0 | 48.0 | 48.0 | 19/120 | 0/0 | 10.0 | 0.217 |

Prior der bisherigen 16 Kinder, Median der absoluten Änderung gegenüber dem Referenzarm derselben Suche:

| Arm | Median absolute Prioränderung |
|---|---:|
| wurzel-64 | 0.007954 |

## Breite unterhalb der Wurzel

Die Rohdaten halten die ausgeschlossenen Folgezüge nicht einzeln fest. Sichtbar sind Zugwahl, Tiefe, Besuchsanteil und Kosten.

| Arm | anderer Zug als Referenz | Median Tiefe | Median Anteil | Median ms/Sim |
|---|---:|---:|---:|---:|
| referenz | 0/120 | 11.0 | 0.475 | 0.219 |

## Q-Kompression

Rohwerte sind die Bewertungen vor `tanh`. Die Schwellen gelten für den Betrag nach der Transformation.

| Arm | Median Roh-Median | Median verschiedene Rohwerte | Median Anteil abs tanh über 0,95 | über 0,99 | über 0,999 | Median Q-Spanne | anderer Zug |
|---|---:|---:|---:|---:|---:|---:|---:|
| referenz | 12.00 | 283.0 | 0.000 | 0.000 | 0.000 | 0.180728 | 0/120 |
| skala-1600 | 14.50 | 348.5 | 0.000 | 0.000 | 0.000 | 0.041406 | 36/120 |

Von den 36 Suchen, in denen Skala 1600 einen anderen Zug als die Referenz spielte, hatte die Referenz in 22 Suchen keinen transformierten Bewertungswert mit Betrag über 0,99.

Referenz, getrennt nach Stellung, Budget 10 000, Median über die Seeds:

| Stellung | Rohspanne p90−p10 | verschiedene Rohwerte | Anteil tanh über 0,99 | Q-Spanne |
|---|---:|---:|---:|---:|
| s24400001-z81 | — | — | — | — |
| s24400002-z161 | — | — | — | — |
| s24400004-z281 | — | — | — | — |
| s24400005-z21 | — | — | — | — |
| s24400007-z161 | — | — | — | — |
| s24400008-z241 | — | — | — | — |
| s24400009-z281 | — | — | — | — |
| s24400010-z21 | — | — | — | — |
| s24400011-z81 | — | — | — | — |
| s24400012-z161 | — | — | — | — |
| s24400013-z241 | — | — | — | — |
| s24400014-z281 | — | — | — | — |
| s24400015-z21 | — | — | — | — |
| s24400016-z81 | — | — | — | — |
| s24400017-z161 | — | — | — | — |
| s24400018-z241 | — | — | — | — |
| s24400019-z281 | — | — | — | — |
| s24400021-z81 | — | — | — | — |
| s24400022-z161 | — | — | — | — |
| s24400023-z241 | — | — | — | — |
| s24400024-z281 | — | — | — | — |
| s24400026-z81 | — | — | — | — |
| s24400027-z161 | — | — | — | — |
| s24400028-z241 | — | — | — | — |
| s24400029-z282 | — | — | — | — |
| s24400030-z21 | — | — | — | — |
| s24400032-z161 | — | — | — | — |
| s24400036-z81 | — | — | — | — |
| s24400037-z161 | — | — | — | — |
| s24400038-z241 | — | — | — | — |
| s24400041-z81 | — | — | — | — |
| s24400043-z241 | — | — | — | — |
| s24400044-z281 | — | — | — | — |
| s24400045-z21 | — | — | — | — |
| s24400047-z161 | — | — | — | — |
| s24400048-z241 | — | — | — | — |
| s24400049-z281 | — | — | — | — |
| s24400050-z21 | — | — | — | — |
| s24400051-z81 | — | — | — | — |
| s24400052-z161 | — | — | — | — |

## Rollout-Tiefe und Baumtiefe

| Arm | Median erreichte Rolloutlänge | Median Anteil kurzer Rollouts | Median Baumtiefe | Median ms/Sim | anderer Zug |
|---|---:|---:|---:|---:|---:|
| referenz | 24.00 | 0.000 | 11.0 | 0.219 | 0/120 |
| rollout-96 | 96.00 | 0.000 | 11.0 | 0.961 | 34/120 |

