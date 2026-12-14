# Endspiel-Nachbewertung, Prüfsatz-Lauf

**Gültigkeit: gültig**

Messstand `8555d646bfd98243e03d07f4ba0692199dbce328` (index.html SHA-256 `89c81af83ef91f1d8f0c9cfd410c00bbf5c5d61173f939db6662dbf6fd2d6378`). Stellungen erwartet 2400, Zeilen 2400, ausgewertet 2400, Fehler 0, keine Wurzel 0.

Orakelzug: drin 963, fehlt 1415, GNU Go passt 22.

## Primär (Partieebene)

Partien mit Aufstiegen > Abstiegen: 16, mit Abstiegen > Aufstiegen: 53, ohne Differenz: 10. Exakter Vorzeichentest p = 0.0000; Anteil positiv 0.232 [0.139; 0.349]. **Lesart: negativ.**

Ohne `fuego-siege-D`: positiv 11, negativ 39, p = 0.0001, Lesart: negativ.

## Beschreibend (Stellungsebene, kein Signifikanzurteil)

Aufstieg 153, gleich 481, Abstieg 329; Vorzeichentest p = 0.0000; mittlere Rangänderung -1.060 (positiv = Aufstieg).

| nach | Aufstieg | gleich | Abstieg |
|---|---|---|---|
| Ausgangsrang 1 | 0 | 162 | 148 |
| Ausgangsrang 2–8 | 102 | 249 | 167 |
| Ausgangsrang 9–16 | 51 | 70 | 14 |
| fuego-siege-D | 36 | 131 | 76 |
| leeres-brett-g-D | 31 | 112 | 108 |
| muster-ohne-vorgabe-f-D | 21 | 110 | 59 |
| muster-ohne-vorgabe-g-D | 65 | 128 | 86 |
| Zug 121–160 | 50 | 170 | 105 |
| Zug 161–200 | 59 | 134 | 156 |
| Zug 81–120 | 44 | 177 | 68 |

## Verdrängung

Baseline-Spitzenzug nicht mehr Rang 1: 1067 von 2400; davon ist der Orakelzug die neue Spitze: 40; Orakelzug von Rang 1 verdrängt: 148. Gespielter Zug war Baseline-Rang 1 in 1848, davon nicht mehr Rang 1: 778.

## Nachwert

Alle Nachwerte einer Stellung gleich (die Variante ändert dort nichts): 637 von 2400; mittlere Zahl verschiedener Werte 2.53. Pass-Antworten nach Grund: {}.

## Rechenzeit (Actions-Runner, ms je Stellung)

Baseline: Median 51, p90 61, Max 148. Nachbewertung: Median 831, p90 997, Max 1349. Volle Suche (120 Sim.): Median 91, p90 107, Max 149. Faktor Nachbewertung / volle Suche (Median): 9.132.


Eine Rangverbesserung des Orakelzugs ist kein Spielstärkegewinn (docs/endspiel-nachbewertung-vorabfestlegung.md §1, §10).
