# MCTS-Skalierung, explorative Diagnose

Kein formaler Messlauf und kein Urteil über eine Spieländerung. Engine unverändert, `index.html` SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`.

Maschine: Apple M5 Pro (Virtual), Node v24.22.1.

## Kandidaten und unabhängige Bewertung

Rang und Wurzelkinder: Seed 1, 2, 3, Budget 100. Wo die Seeds denselben Rang haben, steht eine Zahl.

| Stellung | Phase | Farbe | GNU Go | Rang in der Kandidatenliste | in den 16 Wurzelkindern | Spearman Engine/GNU Go |
|---|---|---|---|---|---|---:|
| s29900000-z12 | Eröffnung | W | P4 | 1 von 339 | ja | 0.23 |
| s29900000-z40 | Eröffnung | W | K7 | 6 von 309 | ja | 0.13 |
| s29900000-z81 | Mittelspiel | S | T3 | Seed 1: 257, Seed 2: 263, Seed 3: 269 von 273 | nein | 0.09 |
| s29900000-z160 | Mittelspiel | W | S2 | 20 von 181 | nein | 0.13 |
| s29900000-z241 | Übergang | S | M17 | 13 von 103 | ja | -0.67 |
| s29900000-z280 | Endspiel | W | kein Steinzug | — | — | — |
| s29900001-z41 | Eröffnung | S | C1 | Seed 1: 280, Seed 2: 287, Seed 3: 282 von 316 | nein | 0.12 |
| s29900001-z120 | Mittelspiel | W | M18 | 43 von 223 | nein | 0.36 |
| s29900001-z201 | Mittelspiel | S | F15 | 20 von 145 | nein | 0.08 |
| s29900001-z361 | Endspiel | S | kein Steinzug | — | — | — |

Spearman und die 16 Wurzelkinder der GNU-Go-Kopfzeile stammen aus der ersten Suche, Seed 1, Budget 100.

## Suche je Budget

| Budget | Suchen | gleiche Zugwahl über die Seeds | Median Anteil des gewählten Zugs | Median Tiefe | Median ms/Sim | Median Q | Median GNU-Go-Stand nach dem Zug |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 30 | 10/10 | 0.42 | 6.0 | 0.509 | 0.021 | 1.6 |
| 500 | 30 | 10/10 | 0.53 | 8.5 | 0.262 | 0.085 | 1.8 |
| 1000 | 30 | 10/10 | 0.57 | 10.0 | 0.230 | 0.083 | 1.8 |
| 2500 | 30 | 10/10 | 0.60 | 10.0 | 0.208 | 0.076 | 1.8 |
| 5000 | 30 | 10/10 | 0.69 | 11.0 | 0.208 | 0.073 | 1.8 |
| 10000 | 30 | 10/10 | 0.62 | 12.0 | 0.202 | 0.075 | 1.8 |
| 25000 | 30 | 10/10 | 0.67 | 13.0 | 0.210 | 0.071 | 2.2 |

## Zugwechsel gegenüber dem nächstkleineren Budget

Je Stellung und Seed: anderer Zug als beim vorherigen Budget. Dazu der Median des GNU-Go-Stands nach dem gewählten Zug, nur wo der Zug unter den 16 Wurzelkindern bewertet wurde.

| von | nach | andere Züge |
|---:|---:|---:|
| 100 | 500 | 6/30 |
| 500 | 1000 | 0/30 |
| 1000 | 2500 | 3/30 |
| 2500 | 5000 | 0/30 |
| 5000 | 10000 | 0/30 |
| 10000 | 25000 | 3/30 |

## Q-Spanne der besuchten Wurzelkinder, Seed 1

Spanne aus ungerundetem Q = W/N. Gerundet auf drei Nachkommastellen kann dieselbe Spanne als 0 erscheinen.

| Stellung | 100 | 500 | 1000 | 2500 | 5000 | 10000 | 25000 |
|---|---:|---:|---:|---:|---:|---:|---:|
| s29900000-z12 | 0.295286 | 0.327855 | 0.316081 | 0.324781 | 0.322642 | 0.334100 | 0.319435 |
| s29900000-z40 | 0.803835 | 0.809056 | 0.814806 | 0.842137 | 0.592652 | 0.452735 | 0.399846 |
| s29900000-z81 | 0.183221 | 0.205641 | 0.167277 | 0.150973 | 0.132249 | 0.121699 | 0.106044 |
| s29900000-z160 | 0.192409 | 0.176081 | 0.160561 | 0.206326 | 0.192125 | 0.186619 | 0.194941 |
| s29900000-z241 | 0.023971 | 0.021842 | 0.025243 | 0.015023 | 0.015855 | 0.014698 | 0.013542 |
| s29900000-z280 | 0.078029 | 0.062268 | 0.051943 | 0.048748 | 0.047522 | 0.043938 | 0.044054 |
| s29900001-z41 | 0.099279 | 0.169900 | 0.143995 | 0.127030 | 0.082832 | 0.088811 | 0.084777 |
| s29900001-z120 | 0.032065 | 0.012198 | 0.007433 | 0.006397 | 0.006418 | 0.005069 | 0.003847 |
| s29900001-z201 | 0.001722 | 0.000988 | 0.001048 | 0.001628 | 0.001680 | 0.001536 | 0.001452 |
| s29900001-z361 | 0.000187 | 0.000167 | 0.000101 | 0.000096 | 0.000093 | 0.000077 | 0.000070 |

## Je Stellung, Seed 1

| Stellung | 100 | 500 | 1000 | 2500 | 5000 | 10000 | 25000 |
|---|---|---|---|---|---|---|---|
| s29900000-z12 | P4 Q -0.05 | P4 Q -0.03 | P4 Q -0.03 | P4 Q -0.03 | P4 Q -0.03 | P4 Q -0.02 | P4 Q -0.02 |
| s29900000-z40 | Q6 Q 0.35 | Q6 Q 0.35 | Q6 Q 0.36 | Q6 Q 0.37 | Q6 Q 0.38 | Q6 Q 0.38 | Q6 Q 0.39 |
| s29900000-z81 | H2 Q -0.58 | F6 Q -0.46 | F6 Q -0.47 | F6 Q -0.48 | F6 Q -0.49 | F6 Q -0.50 | F6 Q -0.51 |
| s29900000-z160 | G10 Q -0.65 | G10 Q -0.67 | G10 Q -0.67 | E10 Q -0.64 | E10 Q -0.63 | E10 Q -0.63 | E10 Q -0.63 |
| s29900000-z241 | M17 Q 0.96 | M17 Q 0.96 | M17 Q 0.96 | M17 Q 0.97 | M17 Q 0.97 | M17 Q 0.97 | H11 Q 0.98 |
| s29900000-z280 | E17 Q -0.93 | E17 Q -0.93 | E17 Q -0.93 | E17 Q -0.93 | E17 Q -0.93 | E17 Q -0.92 | E17 Q -0.92 |
| s29900001-z41 | G9 Q 0.09 | G6 Q 0.20 | G6 Q 0.20 | G6 Q 0.18 | G6 Q 0.17 | G6 Q 0.17 | G6 Q 0.16 |
| s29900001-z120 | E14 Q -0.93 | E14 Q -0.93 | E14 Q -0.93 | E14 Q -0.94 | E14 Q -0.94 | E14 Q -0.94 | E14 Q -0.94 |
| s29900001-z201 | F16 Q 1.00 | F16 Q 1.00 | F16 Q 1.00 | F16 Q 1.00 | F16 Q 1.00 | F16 Q 1.00 | F16 Q 1.00 |
| s29900001-z361 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 | T18 Q 1.00 |

Die Tabelle gilt für Seed 1. Q ist auf zwei Nachkommastellen gerundet.

