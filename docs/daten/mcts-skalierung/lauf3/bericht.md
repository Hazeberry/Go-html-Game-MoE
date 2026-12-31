# MCTS-Skalierung, explorative Diagnose

Kein formaler Messlauf und kein Urteil über eine Spieländerung. Engine unverändert, `index.html` SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`.

Maschine: Apple M5 Pro (Virtual), Node v24.22.1.

## Kandidaten und unabhängige Bewertung

Rang und Wurzelkinder: Seed 1, 2, 3, Budget 100. Wo die Seeds denselben Rang haben, steht eine Zahl.

| Stellung | Phase | Farbe | GNU Go | Rang in der Kandidatenliste | in den 16 Wurzelkindern | Spearman Engine/GNU Go |
|---|---|---|---|---|---|---:|
| s29900001-z361 | Endspiel | S | kein Steinzug | — | — | — |

Spearman und die 16 Wurzelkinder der GNU-Go-Kopfzeile stammen aus der ersten Suche, Seed 1, Budget 100.

## Suche je Budget

| Budget | Suchen | gleiche Zugwahl über die Seeds | Median Anteil des gewählten Zugs | Median Tiefe | Median ms/Sim | Median Q | Median GNU-Go-Stand nach dem Zug |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 3 | 1/1 | 0.17 | 4.0 | 0.566 | 1.000 | 41.5 |
| 500 | 3 | 1/1 | 0.13 | 5.0 | 0.356 | 1.000 | 41.5 |
| 1000 | 3 | 1/1 | 0.13 | 6.0 | 0.322 | 1.000 | 41.5 |
| 2500 | 3 | 1/1 | 0.13 | 6.0 | 0.312 | 1.000 | 41.5 |
| 5000 | 3 | 1/1 | 0.13 | 7.0 | 0.303 | 1.000 | 41.5 |
| 10000 | 3 | 1/1 | 0.13 | 8.0 | 0.296 | 1.000 | 41.5 |
| 25000 | 3 | 1/1 | 0.13 | 10.0 | 0.308 | 1.000 | 41.5 |

## Zugwechsel gegenüber dem nächstkleineren Budget

Je Stellung und Seed: anderer Zug als beim vorherigen Budget. Dazu der Median des GNU-Go-Stands nach dem gewählten Zug, nur wo der Zug unter den 16 Wurzelkindern bewertet wurde.

| von | nach | andere Züge |
|---:|---:|---:|
| 100 | 500 | 0/3 |
| 500 | 1000 | 0/3 |
| 1000 | 2500 | 0/3 |
| 2500 | 5000 | 0/3 |
| 5000 | 10000 | 0/3 |
| 10000 | 25000 | 0/3 |

## Q-Spanne der besuchten Wurzelkinder, Seed 1

Spanne aus ungerundetem Q = W/N. Gerundet auf drei Nachkommastellen kann dieselbe Spanne als 0 erscheinen.

| Stellung | 100 | 500 | 1000 | 2500 | 5000 | 10000 | 25000 |
|---|---:|---:|---:|---:|---:|---:|---:|
| s29900001-z361 | 0.000199 | 0.000112 | 0.000074 | 0.000060 | 0.000060 | 0.000059 | 0.000058 |

## Je Stellung, Seed 1

| Stellung | 100 | 500 | 1000 | 2500 | 5000 | 10000 | 25000 |
|---|---|---|---|---|---|---|---|
| s29900001-z361 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 |

Die Tabelle gilt für Seed 1. Q ist auf zwei Nachkommastellen gerundet.

