# Aufgabebremse: Bericht

Vorabfestlegung: docs/aufgabebremse-vorabfestlegung.md. Werkzeug-Commit `a39de389fb518bf5e90130fd9b25fa564fdc97cc`, Messstand der Partien `ec417085a1f5f9ed5911099210384cfacdb950e5`.

## Urteil (explorativ)

**Hinweis: Die Vorschau trennt besser als Abwarten.**

Das Urteil entscheidet nur, ob sich der nächste Schritt lohnt. Es ist kein Nachweis (§7), und es ändert nichts am Spiel.

| Kriterium | Ergebnis | Zahlen |
|---|---|---|
| Kosten (höchstens 30 Halbzüge im Mittel) | erfüllt | 27,39 |
| Wirkung (gegen heute) | erfüllt | 53 statt 91 falsche Enden; nur Bremse 0, nur heute 38; p = 7,3e-12 (explorativ) |
| Vorteil (gegen Abwarten) | erfüllt | 53 gegen 65 falsche Enden; nur Bremse 8, nur Abwarten 20; p = 0,0357 (explorativ); Aufwand 27,39 gegen 27,21 |

## Prüfergebnis

Jede Hälfte wird mit dem Wert geprüft, der in der anderen gewählt wurde. Aufwand, 90. Perzentil und lange Partien: zusätzliche Halbzüge der berechtigten Aufgaben.

| Verfahren | geprüft an | Wert | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als 60 Halbzüge | falsch durch Aufgabe des Gegners |
|---|---|---|---:|---:|---:|---:|---:|
| heute | allen | W(5) | 91 von 622 | 0,00 | 0 | 0 von 531 (0,0 %) | 0 |
| Bremse | allen | – | 53 von 622 | 27,39 | 92 | 108 von 531 (20,3 %) | 0 |
| Bremse | geraden Seeds | B(35) | 23 von 314 | 28,49 | 93 | 55 von 273 (20,1 %) | 0 |
| Bremse | ungeraden Seeds | B(35) | 30 von 308 | 26,24 | 91 | 53 von 258 (20,5 %) | 0 |
| Abwarten | allen | – | 65 von 622 | 27,21 | 62 | 56 von 531 (10,5 %) | 0 |
| Abwarten | geraden Seeds | W(12) | 30 von 314 | 26,32 | 59 | 26 von 273 (9,5 %) | 0 |
| Abwarten | ungeraden Seeds | W(12) | 35 von 308 | 28,16 | 70 | 30 von 258 (11,6 %) | 0 |

Gewählte Grenzen: 0 Punkte auseinander.

### Untergruppen im Prüfergebnis, falsche Enden (beschreibend)

| Gruppe | Partien | heute | Bremse | Abwarten |
|---|---:|---:|---:|---:|
| Schwarz | 234 | 21 | 12 | 15 |
| Weiß | 388 | 70 | 41 | 50 |
| nur durch Komi gewonnen | 37 | 37 | 19 | 28 |

## Alle 622 Partien je Wert (beschreibend, ohne Urteil)

Auswahl und Prüfung sind hier nicht getrennt.

| Bremse M | falsche Enden | Aufwand im Mittel | Median [Quartile] | 90. Perzentil | mehr als 60 | ausgespielt | falsch durch Gegner |
|---:|---:|---:|---|---:|---:|---:|---:|
| 0 | 71 | 1,67 | 0 [0; 0] | 0 | 5 von 531 (0,9 %) | 22 | 0 |
| 5 | 71 | 3,56 | 0 [0; 0] | 0 | 12 von 531 (2,3 %) | 30 | 0 |
| 10 | 68 | 5,96 | 0 [0; 0] | 4 | 22 von 531 (4,1 %) | 48 | 0 |
| 15 | 67 | 8,44 | 0 [0; 0] | 20 | 32 von 531 (6,0 %) | 62 | 0 |
| 20 | 66 | 11,93 | 0 [0; 0] | 52 | 44 von 531 (8,3 %) | 86 | 0 |
| 25 | 64 | 16,72 | 0 [0; 12] | 73 | 62 von 531 (11,7 %) | 108 | 0 |
| 30 | 59 | 22,01 | 0 [0; 26,5] | 81 | 82 von 531 (15,4 %) | 144 | 0 |
| 35 | 53 | 27,39 | 0 [0; 46] | 92 | 108 von 531 (20,3 %) | 178 | 0 |
| 40 | 47 | 35,01 | 8 [0; 65,5] | 101 | 138 von 531 (26,0 %) | 224 | 0 |
| 45 | 43 | 38,89 | 16 [0; 70] | 105 | 152 von 531 (28,6 %) | 250 | 0 |
| 50 | 33 | 44,66 | 27 [0; 78] | 117 | 178 von 531 (33,5 %) | 286 | 0 |

| Abwarten k | falsche Enden | Aufwand im Mittel | Median [Quartile] | 90. Perzentil | mehr als 60 | ausgespielt | falsch durch Gegner |
|---:|---:|---:|---|---:|---:|---:|---:|
| 5 | 91 | 0,00 | 0 [0; 0] | 0 | 0 von 531 (0,0 %) | 0 | 0 |
| 6 | 87 | 4,49 | 2 [2; 2] | 2 | 6 von 531 (1,1 %) | 14 | 0 |
| 7 | 84 | 7,90 | 4 [4; 4] | 14 | 9 von 531 (1,7 %) | 26 | 0 |
| 8 | 81 | 12,58 | 6 [6; 6] | 22 | 18 von 531 (3,4 %) | 45 | 0 |
| 9 | 77 | 16,88 | 8 [8; 8] | 37 | 28 von 531 (5,3 %) | 66 | 0 |
| 10 | 73 | 20,36 | 10 [10; 11] | 44 | 38 von 531 (7,2 %) | 79 | 0 |
| 11 | 68 | 23,82 | 12 [12; 18] | 57 | 48 von 531 (9,0 %) | 90 | 0 |
| 12 | 65 | 27,21 | 14 [14; 26] | 62 | 56 von 531 (10,5 %) | 101 | 0 |
| 13 | 64 | 30,94 | 16 [16; 30] | 70 | 65 von 531 (12,2 %) | 113 | 0 |
| 14 | 62 | 33,79 | 18 [18; 35,5] | 77 | 70 von 531 (13,2 %) | 126 | 0 |
| 15 | 60 | 36,48 | 20 [20; 40] | 80 | 75 von 531 (14,1 %) | 133 | 0 |
| 16 | 57 | 39,29 | 22 [22; 44] | 86 | 84 von 531 (15,8 %) | 144 | 0 |
| 17 | 54 | 41,61 | 24 [24; 46] | 91 | 91 von 531 (17,1 %) | 154 | 0 |
| 18 | 53 | 44,69 | 26 [26; 51] | 95 | 104 von 531 (19,6 %) | 166 | 0 |
| 19 | 50 | 47,25 | 28 [28; 54] | 97 | 112 von 531 (21,1 %) | 178 | 0 |
| 20 | 48 | 50,43 | 30 [30; 59] | 101 | 126 von 531 (23,7 %) | 191 | 0 |
| 30 | 19 | 74,02 | 52 [50; 91] | 137 | 231 von 531 (43,5 %) | 317 | 0 |
| 40 | 10 | 90,12 | 74 [70; 109] | 148 | 448 von 531 (84,4 %) | 420 | 0 |
| 50 | 4 | 100,20 | 90 [76,5; 122,5] | 160 | 448 von 531 (84,4 %) | 476 | 0 |
| 60 | 4 | 107,45 | 110 [76,5; 134] | 168 | 448 von 531 (84,4 %) | 527 | 0 |
| 70 | 3 | 113,26 | 115 [76,5; 143,5] | 178 | 448 von 531 (84,4 %) | 566 | 0 |
| 80 | 1 | 116,22 | 115 [76,5; 150] | 185 | 448 von 531 (84,4 %) | 595 | 0 |
| 90 | 1 | 117,79 | 115 [76,5; 157,5] | 190 | 448 von 531 (84,4 %) | 608 | 0 |
| 100 | 1 | 118,48 | 115 [76,5; 157,5] | 192 | 448 von 531 (84,4 %) | 615 | 0 |
| 110 | 0 | 118,73 | 115 [76,5; 157,5] | 196 | 448 von 531 (84,4 %) | 618 | 0 |
| 120 | 0 | 118,94 | 115 [76,5; 157,5] | 196 | 448 von 531 (84,4 %) | 619 | 0 |
| 130 | 0 | 119,07 | 115 [76,5; 157,5] | 196 | 448 von 531 (84,4 %) | 621 | 0 |
| ∞ | 0 | 119,09 | 115 [76,5; 157,5] | 196 | 448 von 531 (84,4 %) | 622 | 0 |

Alle k stehen in `ergebnis.json`.

## Nur die erste Aufgabestellung (beschreibend)

| Bremse M | verhinderte Fehlaufgaben (von 91) | gesperrte berechtigte (von 531) |
|---:|---:|---:|
| 0 | 32 | 30 |
| 5 | 34 | 43 |
| 10 | 34 | 62 |
| 15 | 39 | 94 |
| 20 | 45 | 132 |
| 25 | 52 | 164 |
| 30 | 53 | 218 |
| 35 | 59 | 255 |
| 40 | 64 | 301 |
| 45 | 68 | 336 |
| 50 | 76 | 356 |
| KataGo sieht den Aufgebenden vorn | 60 | 24 |

## Rohfläche mit Komi statt der Vorschau (beschreibend)

Gewählte Grenzen: 25 (gerade Seeds) und 25 (ungerade). Im Prüfergebnis 54 falsche Enden, Aufwand im Mittel 22,21, 90. Perzentil 62, mehr als 60 Halbzüge: 54 von 531 (10,2 %).

## Material

622 Partien, 20655 fällige Aufgaben, davon 0 an Stelle S. Block `shared-go-logic` (mit der Zählvorschau) auf dem Messstand und in der `index.html` des Werkzeug-Commits: gleich.
