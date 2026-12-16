# KataGo · Zerlegung der Zugbewertung

Commit `d5fefa82be859552e8f1435c9511da68cd4d5ea3`, Lauf 49738074111, Versuch 1, Python 3.12.3.

Gültig. Gemeinsame Priorität **offen**.

B ist der Zug auf Platz 16 vor dem Netz, K der Vorschlag von KataGo. Positive Beiträge begünstigen B. Das Hauptmaß teilt die Summe ab Rang 33 durch 240 Entscheidungen je Gegner. Abstände und Beiträge sind interne Bewertungseinheiten.

Gemeinsame Halbbreite 150,3663 aus 10000 Ziehungen über 24 Blöcke. Die 28 paarweisen Differenzen je Gegner stehen im JSON.

Δ ist der archivierte Punktevorteil von K gegenüber dem gespielten Zug. Die statische Listenrechnung erlaubt keine Aussage über einen Spielstärkegewinn. Ein Strich bezeichnet einen fehlenden Wert.

## GNU Go · Priorität offen

Bei Ersatz der 30 Kontrollen umfasst die Auswahl 115 Fälle (Eintritte 1, Austritte 0).

| Bestandteil | Hauptmaß | 95-%-Band | Mit Ersatz |
| --- | ---: | ---: | ---: |
| Fläche | 2,7500 | -147,6163 bis 153,1163 | 2,8750 |
| Endspieltaktik | 5,4167 | -144,9496 bis 155,7829 | 5,5000 |
| Gebiet | 216,7804 | 66,4142 bis 367,1467 | 221,1165 |
| Krisentaktik | 0,0000 | -150,3663 bis 150,3663 | 0,0000 |
| Muster | 85,3992 | -64,9671 bis 235,7654 | 84,7842 |
| Abstand | 36,0492 | -114,3171 bis 186,4154 | 35,3225 |
| Linie | 9,5883 | -140,7779 bis 159,9546 | 9,7267 |
| Zufall | -0,0082 | -150,3745 bis 150,3580 | -0,0076 |

### Ab Rang 33 · 114 Fälle, 43 Partien, 24 Blöcke

Abstand G im Mittel 749,4221, Median 620,1219.

| Bestandteil | Mittel B | Mittel K | Mittel d | Median d | d > 0 | d = 0 | d < 0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fläche | 37,6316 | 31,8421 | 5,7895 | 0,0000 | 1 | 109 | 4 |
| Endspieltaktik | -10,5263 | -21,9298 | 11,4035 | 0,0000 | 46 | 38 | 30 |
| Gebiet | 664,9311 | 208,5513 | 456,3798 | 160,1000 | 65 | 24 | 25 |
| Krisentaktik | 0,0000 | 0,0000 | 0,0000 | 0,0000 | 0 | 114 | 0 |
| Muster | -86,4789 | -266,2667 | 179,7877 | 252,4000 | 73 | 1 | 40 |
| Abstand | 9,8895 | -66,0035 | 75,8930 | 0,0000 | 45 | 50 | 19 |
| Linie | 25,6772 | 5,4912 | 20,1860 | 0,0000 | 42 | 34 | 38 |
| Zufall | 0,2466 | 0,2640 | -0,0174 | -0,0199 | 53 | 0 | 61 |

### Ränge 17–32 · 45 Fälle, 29 Partien, 21 Blöcke

Abstand G im Mittel 144,8758, Median 119,2269.

| Bestandteil | Mittel B | Mittel K | Mittel d | Median d | d > 0 | d = 0 | d < 0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fläche | 55,3333 | 30,1333 | 25,2000 | 0,0000 | 3 | 41 | 1 |
| Endspieltaktik | -6,2222 | -6,8148 | 0,5926 | 0,0000 | 7 | 27 | 11 |
| Gebiet | 519,4267 | 304,5458 | 214,8809 | 0,0000 | 22 | 6 | 17 |
| Krisentaktik | 0,0000 | 6,2756 | -6,2756 | 0,0000 | 0 | 44 | 1 |
| Muster | -58,3156 | 28,6000 | -86,9156 | 4,4000 | 23 | 0 | 22 |
| Abstand | -33,7111 | -57,9911 | 24,2800 | 0,0000 | 15 | 21 | 9 |
| Linie | 11,2978 | 38,1200 | -26,8222 | 0,0000 | 14 | 9 | 22 |
| Zufall | 0,2065 | 0,2709 | -0,0643 | -0,0467 | 19 | 0 | 26 |

### Statische Listenvarianten

Mit allen acht neu summierten Beiträgen ändern sich vor dem Netz 0 Listen und 0 Ränge von K. Aufnahmewechsel nach dem Netz (rein / raus) 0 / 0.

| Ohne | Plätze (Median) | steigt / gleich / fällt | Top 16 vor / nach Netz | Mittel Δ | Summe Δ / 240 | rein / raus ggü. Original | rein / raus ggü. acht |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fläche | 0,0000 | 24 / 84 / 6 | 0 / 0 | – | 0,0000 | 1 / 0 | 1 / 0 |
| Endspieltaktik | -1,0000 | 20 / 30 / 64 | 0 / 0 | – | 0,0000 | 0 / 0 | 0 / 0 |
| Gebiet | 6,0000 | 72 / 2 / 40 | 4 / 3 | 12,1246 | 0,1516 | 19 / 14 | 19 / 14 |
| Krisentaktik | 0,0000 | 46 / 68 / 0 | 0 / 0 | – | 0,0000 | 3 / 4 | 3 / 4 |
| Muster | -4,0000 | 51 / 2 / 61 | 5 / 4 | 7,6232 | 0,1271 | 12 / 15 | 12 / 15 |
| Abstand | 4,0000 | 93 / 4 / 17 | 0 / 0 | – | 0,0000 | 7 / 6 | 7 / 6 |
| Linie | -2,0000 | 42 / 8 / 64 | 0 / 0 | – | 0,0000 | 3 / 1 | 3 / 1 |
| Zufall | 0,0000 | 12 / 99 / 3 | 0 / 0 | – | 0,0000 | 0 / 0 | 0 / 0 |

Rang und Top 16 beziehen sich auf die Auswahl ab Rang 33. Δ gilt für die nach dem Netz neu aufgenommenen Vorschläge daraus. Die letzten zwei Spalten umfassen alle 240 Entscheidungen.

**Fläche** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

**Endspieltaktik** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

**Abstand** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

**Linie** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

## Fuego · Priorität Gebiet

Bei Ersatz der 30 Kontrollen umfasst die Auswahl 120 Fälle (Eintritte 0, Austritte 1).

| Bestandteil | Hauptmaß | 95-%-Band | Mit Ersatz |
| --- | ---: | ---: | ---: |
| Fläche | 8,2125 | -142,1538 bis 158,5788 | 8,2125 |
| Endspieltaktik | -0,6667 | -151,0329 bis 149,6996 | -0,6667 |
| Gebiet | 284,3282 | 133,9620 bis 434,6945 | 285,6624 |
| Krisentaktik | 6,9062 | -143,4600 bis 157,2725 | 6,9062 |
| Muster | 21,1442 | -129,2221 bis 171,5104 | 21,2875 |
| Abstand | 44,5892 | -105,7771 bis 194,9554 | 42,1108 |
| Linie | -7,3150 | -157,6813 bis 143,0513 | -7,8117 |
| Zufall | 0,0172 | -150,3490 bis 150,3835 | 0,0170 |

### Ab Rang 33 · 121 Fälle, 44 Partien, 24 Blöcke

Abstand G im Mittel 708,5274, Median 622,8157.

| Bestandteil | Mittel B | Mittel K | Mittel d | Median d | d > 0 | d = 0 | d < 0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fläche | 47,5289 | 31,2397 | 16,2893 | 0,0000 | 4 | 111 | 6 |
| Endspieltaktik | -6,7769 | -5,4545 | -1,3223 | 0,0000 | 26 | 54 | 41 |
| Gebiet | 802,7795 | 238,8227 | 563,9568 | 560,3500 | 90 | 6 | 25 |
| Krisentaktik | 13,6983 | 0,0000 | 13,6983 | 0,0000 | 3 | 118 | 0 |
| Muster | -219,6579 | -261,5967 | 41,9388 | 68,2000 | 63 | 9 | 49 |
| Abstand | 9,1504 | -79,2909 | 88,4413 | 0,0000 | 45 | 57 | 19 |
| Linie | 21,7025 | 36,2116 | -14,5091 | 0,0000 | 37 | 29 | 55 |
| Zufall | 0,2777 | 0,2435 | 0,0342 | 0,0285 | 68 | 0 | 53 |

### Ränge 17–32 · 36 Fälle, 24 Partien, 19 Blöcke

Abstand G im Mittel 198,3330, Median 152,4401.

| Bestandteil | Mittel B | Mittel K | Mittel d | Median d | d > 0 | d = 0 | d < 0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fläche | 54,1667 | 30,0000 | 24,1667 | 0,0000 | 2 | 31 | 3 |
| Endspieltaktik | -4,4444 | -7,9630 | 3,5185 | 0,0000 | 11 | 14 | 11 |
| Gebiet | 664,8542 | 335,7653 | 329,0889 | 240,1500 | 27 | 0 | 9 |
| Krisentaktik | 49,4444 | 0,0000 | 49,4444 | 0,0000 | 2 | 34 | 0 |
| Muster | -214,2278 | 56,7722 | -271,0000 | -284,6000 | 8 | 2 | 26 |
| Abstand | 19,3667 | -56,5333 | 75,9000 | 0,0000 | 13 | 13 | 10 |
| Linie | 17,7611 | 30,6611 | -12,9000 | 0,0000 | 10 | 13 | 13 |
| Zufall | 0,3232 | 0,2088 | 0,1144 | 0,0602 | 24 | 0 | 12 |

### Statische Listenvarianten

Mit allen acht neu summierten Beiträgen ändern sich vor dem Netz 0 Listen und 0 Ränge von K. Aufnahmewechsel nach dem Netz (rein / raus) 0 / 0.

| Ohne | Plätze (Median) | steigt / gleich / fällt | Top 16 vor / nach Netz | Mittel Δ | Summe Δ / 240 | rein / raus ggü. Original | rein / raus ggü. acht |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fläche | 0,0000 | 32 / 78 / 11 | 0 / 0 | – | 0,0000 | 1 / 2 | 1 / 2 |
| Endspieltaktik | -1,0000 | 20 / 33 / 68 | 0 / 0 | – | 0,0000 | 0 / 2 | 0 / 2 |
| Gebiet | 13,0000 | 77 / 1 / 43 | 7 / 6 | 11,3501 | 0,2838 | 25 / 4 | 25 / 4 |
| Krisentaktik | 0,0000 | 40 / 81 / 0 | 0 / 0 | – | 0,0000 | 3 / 4 | 3 / 4 |
| Muster | -5,0000 | 52 / 2 / 67 | 0 / 0 | – | 0,0000 | 3 / 21 | 3 / 21 |
| Abstand | 4,0000 | 101 / 9 / 11 | 0 / 0 | – | 0,0000 | 7 / 4 | 7 / 4 |
| Linie | -3,0000 | 33 / 8 / 80 | 0 / 0 | – | 0,0000 | 2 / 6 | 2 / 6 |
| Zufall | 0,0000 | 8 / 101 / 12 | 0 / 0 | – | 0,0000 | 0 / 0 | 0 / 0 |

Rang und Top 16 beziehen sich auf die Auswahl ab Rang 33. Δ gilt für die nach dem Netz neu aufgenommenen Vorschläge daraus. Die letzten zwei Spalten umfassen alle 240 Entscheidungen.

**Fläche** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

**Krisentaktik** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

**Muster** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

**Abstand** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.

**Zufall** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl.
