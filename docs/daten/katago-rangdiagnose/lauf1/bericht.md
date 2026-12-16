# KataGo-Rangdiagnose

Commit `c8e637119f2bad7d221fa6fa38bb62758fa9ebde`, Lauf 49537407061, Versuch 1, Python 3.12.3.
Quelle ist Stufe B, Lauf 49513404365. Prüfsummen stehen in ergebnis.json.

Gültig. Gemeinsame Priorität für die weitere Untersuchung **ab 33**.

17–32 bezeichnet die Auswahl an der Grenze, ab 33 die Bewertung weiter hinten.
D ist der Beitrag von 17–32 minus dem ab 33, jeweils in Punkten je Entscheidung über alle 240 Fälle je Gegner. Positive Δ begünstigen KataGos Vorschlag. Die Intervalle beruhen auf 10 000 Ziehungen über die 24 vollständigen Blöcke.

Anteile beziehen sich auf die Auswahl des jeweiligen Gegners und liegen zwischen 0 und 1. Die Zeilen „bis“ sind kumulativ. r ist der Rang vor dem Netz, L die Listenlänge, relativ steht für (r − 16) / (L − 16). Ein Strich bezeichnet fehlende Werte.

Die statische Aufnahme bei Breite 24 oder 32 sagt nichts über Besuche, Zugwahl oder Spielstärke aus. Die Punktbeiträge sind keine Partieverluste.

## GNU Go · 159 Vorschläge · Priorität ab 33

| Vergleich | Punkte | 95-%-Intervall | Mit Ersatz |
| --- | ---: | --- | ---: |
| 17–32 | 1,1491 | 0,6643 bis 1,7360 | 1,0459 |
| ab 33 | 4,0106 | 2,5149 bis 6,0486 | 4,0704 |
| D | -2,8615 | -5,0738 bis -1,1701 | -3,0245 |

Kontrolle in 30 Fällen mit 1 Eintritten, 2 Austritten und 1 Wechseln zwischen den beiden Ranggruppen. Mit Ersatz bleiben 158 Fälle in der Auswahl. Richtung bestätigt ja.

| Rang | n | Anteil | Partien | Blöcke | Δ > 0 | Δ = 0 | Δ < 0 | Mittel Δ | Median Δ | Beitrag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17–24 | 24 | 0,1509 | 19 | 16 | 23 | 0 | 1 | 5,1045 | 4,3801 | 0,5105 |
| 25–32 | 21 | 0,1321 | 17 | 14 | 20 | 0 | 1 | 7,2989 | 3,4879 | 0,6387 |
| 33–64 | 45 | 0,2830 | 29 | 20 | 45 | 0 | 0 | 7,5456 | 3,9590 | 1,4148 |
| 65–128 | 59 | 0,3711 | 37 | 23 | 53 | 0 | 6 | 8,6183 | 5,7406 | 2,1187 |
| ab 129 | 10 | 0,0629 | 8 | 7 | 10 | 0 | 0 | 11,4514 | 5,4141 | 0,4771 |
| bis 24 | 24 | 0,1509 | 19 | 16 | 23 | 0 | 1 | 5,1045 | 4,3801 | 0,5105 |
| bis 32 | 45 | 0,2830 | 29 | 21 | 43 | 0 | 2 | 6,1286 | 3,6338 | 1,1491 |
| bis 64 | 90 | 0,5660 | 42 | 24 | 88 | 0 | 2 | 6,8371 | 3,7736 | 2,5639 |

| Kennzahl | Q1 | Median | Q3 |
| --- | ---: | ---: | ---: |
| r | 30,0000 | 56,0000 | 85,5000 |
| L | 165,5000 | 196,0000 | 221,5000 |
| relativ | 0,0707 | 0,2244 | 0,4110 |

| Breite | Aufgenommen | Anteil | Beitrag | Trotz passendem Rang draußen |
| --- | ---: | ---: | ---: |
| 24 | 17 | 0,1069 | 0,3589 | 7 |
| 32 | 43 | 0,2704 | 0,9317 | 2 |

## Fuego · 157 Vorschläge · Priorität ab 33

| Vergleich | Punkte | 95-%-Intervall | Mit Ersatz |
| --- | ---: | --- | ---: |
| 17–32 | 1,9258 | 0,9762 bis 3,2712 | 1,9280 |
| ab 33 | 6,1730 | 4,6614 bis 7,8730 | 6,1228 |
| D | -4,2472 | -6,2576 bis -2,2465 | -4,1947 |

Kontrolle in 30 Fällen mit 0 Eintritten, 1 Austritten und 0 Wechseln zwischen den beiden Ranggruppen. Mit Ersatz bleiben 156 Fälle in der Auswahl. Richtung bestätigt ja.

| Rang | n | Anteil | Partien | Blöcke | Δ > 0 | Δ = 0 | Δ < 0 | Mittel Δ | Median Δ | Beitrag |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17–24 | 16 | 0,1019 | 12 | 10 | 16 | 0 | 0 | 15,4350 | 8,5388 | 1,0290 |
| 25–32 | 20 | 0,1274 | 18 | 17 | 20 | 0 | 0 | 10,7610 | 6,8564 | 0,8968 |
| 33–64 | 46 | 0,2930 | 33 | 20 | 45 | 0 | 1 | 11,7139 | 9,6821 | 2,2452 |
| 65–128 | 65 | 0,4140 | 33 | 21 | 65 | 0 | 0 | 12,5930 | 9,6467 | 3,4106 |
| ab 129 | 10 | 0,0637 | 10 | 8 | 10 | 0 | 0 | 12,4133 | 10,5046 | 0,5172 |
| bis 24 | 16 | 0,1019 | 12 | 10 | 16 | 0 | 0 | 15,4350 | 8,5388 | 1,0290 |
| bis 32 | 36 | 0,2293 | 24 | 19 | 36 | 0 | 0 | 12,8383 | 7,9372 | 1,9258 |
| bis 64 | 82 | 0,5223 | 39 | 23 | 81 | 0 | 1 | 12,2076 | 8,5388 | 4,1709 |

| Kennzahl | Q1 | Median | Q3 |
| --- | ---: | ---: | ---: |
| r | 35,0000 | 61,0000 | 88,0000 |
| L | 176,0000 | 198,0000 | 221,0000 |
| relativ | 0,1084 | 0,2653 | 0,3925 |

| Breite | Aufgenommen | Anteil | Beitrag | Trotz passendem Rang draußen |
| --- | ---: | ---: | ---: |
| 24 | 15 | 0,0955 | 0,8331 | 1 |
| 32 | 32 | 0,2038 | 1,7234 | 4 |
