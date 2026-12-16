# KataGo-Zugdiagnose

Commit `f471a6053599c79bd36e3f2f1982b8d045fff2f4`, Lauf 49513404365

Gültig. Positive Δ begünstigen KataGos Vorschlag K gegenüber dem Archivzug A.
Die Beiträge gelten pro ausgewählter Entscheidung der historischen KI.
Eine Priorität bezeichnet eine weitere Prüffrage. Ein Stärkegewinn ist damit nicht belegt.
Alle Einzelfälle und Untergruppen stehen in ergebnis.json.

## GNU Go – Priorität Kandidatenaufnahme

| Beitrag | Punkte | 95-%-Intervall | Mit Ersatz |
|---|---:|---|---:|
| Fehlt | 5,6964 | 3,9451 bis 7,8673 | 5,6793 |
| Vorhanden | 1,8375 | 0,9274 bis 2,9762 | 1,8505 |
| Differenz | 3,8589 | 1,7588 bis 6,1833 | 3,8288 |

Kontrolle in 30 Fällen mit 7 Zug- und 4 Klassenwechseln.
Beiderseits bewertbar 30, absolute Δ-Abweichung im Mittel 0,2440, maximal 1,1863. Instabil nach §7 nein.

| Klasse | n | Anteil | Δ vorhanden | Mittel Δ | Median Δ |
|---|---:|---:|---:|---:|---:|
| Gleich | 15 | 0,0625 | 15 | 0,0000 | 0,0000 |
| Partieende | 0 | 0,0000 | 0 | – | – |
| Pass | 0 | 0,0000 | 0 | – | – |
| Ohne Suche | 0 | 0,0000 | 0 | – | – |
| Fehlt | 170 | 0,7083 | 170 | 8,0420 | 4,4479 |
| Vorhanden | 55 | 0,2292 | 55 | 8,0183 | 3,9456 |

Wurzeln mit übernommenen Besuchen 24. Fehlende Vorschläge nach Grund nicht gelistet 8, außerhalb 159, durch Netz heraus 3.

| Rang K | n | Mittel Δ | Median neue Besuche K | Anteil ohne neue | Übernahme |
|---|---:|---:|---:|---:|---:|
| 1 | 3 | 14,1368 | 24,0000 | 0,0000 | 0 |
| 2–4 | 22 | 8,1033 | 15,5000 | 0,0455 | 2 |
| 5–8 | 17 | 10,2853 | 4,0000 | 0,0588 | 2 |
| 9–16 | 13 | 3,4978 | 2,0000 | 0,1538 | 1 |

| Teilgruppe | n | Fehlt | Vorhanden |
|---|---:|---:|---:|
| Farbe S | 120 | 5,5492 | 1,6988 |
| Farbe W | 120 | 5,8437 | 1,9763 |
| Phase 101–120 | 48 | 5,1327 | 0,7090 |
| Phase 121–160 | 96 | 6,5173 | 1,9874 |
| Phase 161–200 | 96 | 5,1574 | 2,2519 |
| K Rand | 136 | 7,1195 | 1,2219 |
| K Innenraum | 104 | 3,8355 | 2,6425 |
| K Pass | 0 | – | – |

| Lage A / K | Rand | Innenraum | Pass |
|---|---:|---:|---:|
| Rand | 59 | 43 | 0 |
| Innenraum | 77 | 61 | 0 |
| Pass | 0 | 0 | 0 |

### Größte positive Differenzen

Je Kind P / Rang / N₀ / neue Besuche / N₁ / Q. Ein Strich steht für einen fehlenden Wert.

| Nr. | Zug | KI | K | A | Wert K | Wert A | Δ | Kind K | Kind A |
|---|---|---|---|---|---:|---:|---:|---|---|
| 160 | 175 | S | A18 | O11 | -24,2858 | -71,3602 | 47,0743 | – | 0,4938 / 1 / 0 / 50 / 50 / 0,1628 |
| 398 | 195 | S | R10 | H12 | -10,2131 | -56,7193 | 46,5062 | – | 0,3273 / 1 / 0 / 44 / 44 / 0,9746 |
| 287 | 184 | W | P3 | Q19 | -23,1664 | -67,6118 | 44,4454 | – | 0,5371 / 1 / 0 / 57 / 57 / 0,1429 |
| 210 | 197 | S | Q15 | O13 | -37,4537 | -80,6310 | 43,1772 | 0,0425 / 8 / 0 / 6 / 6 / 0,8955 | 0,4348 / 1 / 0 / 73 / 73 / 0,9151 |
| 160 | 145 | S | M19 | H10 | -5,5328 | -48,3383 | 42,8056 | – | 0,2257 / 1 / 0 / 28 / 28 / 0,4519 |
| 160 | 139 | S | M19 | G8 | 4,1447 | -37,5756 | 41,7203 | – | 0,3793 / 1 / 0 / 52 / 52 / 0,4940 |
| 397 | 132 | W | B5 | E4 | -21,1122 | -61,5194 | 40,4072 | 0,2666 / 1 / 0 / 24 / 24 / 0,4420 | 0,1835 / 2 / 0 / 27 / 27 / 0,5233 |
| 279 | 196 | W | K16 | R15 | -38,1052 | -77,1075 | 39,0022 | 0,1651 / 3 / 0 / 28 / 28 / 0,8761 | 0,2218 / 1 / 0 / 37 / 37 / 0,8869 |
| 279 | 168 | W | S1 | F10 | -36,5194 | -71,8154 | 35,2960 | – | 0,3973 / 1 / 0 / 58 / 58 / 0,9058 |
| 459 | 150 | W | B11 | L14 | -16,8586 | -51,2642 | 34,4057 | – | 0,5810 / 1 / 0 / 51 / 51 / 0,0985 |

## Fuego – Priorität Kandidatenaufnahme

| Beitrag | Punkte | 95-%-Intervall | Mit Ersatz |
|---|---:|---|---:|
| Fehlt | 8,6028 | 6,6107 bis 10,7018 | 8,5547 |
| Vorhanden | 2,1087 | 1,2472 bis 3,0868 | 2,1540 |
| Differenz | 6,4941 | 3,9149 bis 9,0788 | 6,4007 |

Kontrolle in 30 Fällen mit 1 Zug- und 1 Klassenwechseln.
Beiderseits bewertbar 30, absolute Δ-Abweichung im Mittel 0,1201, maximal 0,7127. Instabil nach §7 nein.

| Klasse | n | Anteil | Δ vorhanden | Mittel Δ | Median Δ |
|---|---:|---:|---:|---:|---:|
| Gleich | 25 | 0,1042 | 25 | 0,0000 | 0,0000 |
| Partieende | 0 | 0,0000 | 0 | – | – |
| Pass | 0 | 0,0000 | 0 | – | – |
| Ohne Suche | 0 | 0,0000 | 0 | – | – |
| Fehlt | 167 | 0,6958 | 167 | 12,3633 | 8,6979 |
| Vorhanden | 48 | 0,2000 | 48 | 10,5436 | 7,3848 |

Wurzeln mit übernommenen Besuchen 28. Fehlende Vorschläge nach Grund nicht gelistet 6, außerhalb 157, durch Netz heraus 4.

| Rang K | n | Mittel Δ | Median neue Besuche K | Anteil ohne neue | Übernahme |
|---|---:|---:|---:|---:|---:|
| 1 | 3 | 11,9998 | 25,0000 | 0,0000 | 0 |
| 2–4 | 17 | 8,2962 | 19,0000 | 0,0000 | 2 |
| 5–8 | 19 | 13,1450 | 6,0000 | 0,0526 | 5 |
| 9–16 | 9 | 8,8115 | 1,0000 | 0,2222 | 0 |

| Teilgruppe | n | Fehlt | Vorhanden |
|---|---:|---:|---:|
| Farbe S | 120 | 8,1434 | 2,9781 |
| Farbe W | 120 | 9,0622 | 1,2393 |
| Phase 101–120 | 48 | 6,3570 | 1,4906 |
| Phase 121–160 | 96 | 8,7357 | 2,4341 |
| Phase 161–200 | 96 | 9,5928 | 2,0924 |
| K Rand | 140 | 7,1704 | 2,3472 |
| K Innenraum | 100 | 10,6082 | 1,7748 |
| K Pass | 0 | – | – |

| Lage A / K | Rand | Innenraum | Pass |
|---|---:|---:|---:|
| Rand | 59 | 34 | 0 |
| Innenraum | 81 | 66 | 0 |
| Pass | 0 | 0 | 0 |

### Größte positive Differenzen

Je Kind P / Rang / N₀ / neue Besuche / N₁ / Q. Ein Strich steht für einen fehlenden Wert.

| Nr. | Zug | KI | K | A | Wert K | Wert A | Δ | Kind K | Kind A |
|---|---|---|---|---|---:|---:|---:|---|---|
| 277 | 164 | W | F11 | P2 | 129,6243 | 66,6675 | 62,9568 | – | 0,1385 / 2 / 0 / 46 / 46 / 0,7956 |
| 277 | 146 | W | F11 | T4 | 127,9889 | 75,2274 | 52,7616 | – | 0,6025 / 1 / 0 / 108 / 108 / 0,8038 |
| 256 | 173 | S | K8 | M15 | -106,7317 | -155,1074 | 48,3758 | – | 0,6365 / 1 / 0 / 57 / 57 / -0,7199 |
| 256 | 139 | S | K8 | N16 | -123,7222 | -170,7349 | 47,0127 | – | 0,2433 / 2 / 0 / 29 / 29 / -0,6638 |
| 462 | 149 | S | J5 | D9 | -59,9146 | -98,2692 | 38,3545 | – | 0,2986 / 2 / 0 / 36 / 36 / -0,8025 |
| 256 | 155 | S | K8 | B15 | -105,6188 | -141,6747 | 36,0559 | – | 0,3566 / 1 / 0 / 79 / 79 / -0,2669 |
| 313 | 112 | W | K12 | R3 | -69,4662 | -105,2303 | 35,7641 | – | 0,3197 / 1 / 0 / 33 / 33 / -0,2772 |
| 60 | 199 | S | E5 | B18 | -51,7487 | -86,0879 | 34,3392 | – | 0,7401 / 1 / 0 / 106 / 106 / 0,6890 |
| 313 | 192 | W | P13 | G7 | -69,1448 | -103,2244 | 34,0796 | – | 0,2980 / 1 / 0 / 28 / 28 / -0,7877 |
| 362 | 157 | S | N6 | S19 | -98,4799 | -132,2927 | 33,8128 | 0,1365 / 2 / 0 / 19 / 19 / -0,6309 | 0,2203 / 1 / 0 / 26 / 26 / -0,6463 |

