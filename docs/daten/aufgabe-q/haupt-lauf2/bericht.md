# Aufgabe nach Q: Bericht

Vorabfestlegung: docs/aufgabe-q-vorabfestlegung.md. Modus: haupt. Werkzeug-Commit `b5277ee38d3f4a167396b0f3b785c5390b1010e4`, Messstand `ec417085a1f5f9ed5911099210384cfacdb950e5`.

## Urteil

**Fehlaufgaben sind nicht selten.** Die Lesart ist in beiden Sensitivitätsrechnungen dieselbe.

## Hauptwert: Aufgebender gewinnt nach GNU Go mit Komi 7,5

| | Anteil [Clopper-Pearson 95 %] |
|---|---|
| insgesamt | 91/622 = 14,6 % [11,9 %; 17,7 %] |
| Schwarz | 21/234 = 9,0 % [5,6 %; 13,4 %] |
| Weiß | 70/388 = 18,0 % [14,3 %; 22,2 %] |
| fehlende als Sieg | 91/622 = 14,6 % [11,9 %; 17,7 %] (Fehlaufgaben sind nicht selten) |
| fehlende als Niederlage | 91/622 = 14,6 % [11,9 %; 17,7 %] (Fehlaufgaben sind nicht selten) |

Ohne Urteil: 0 (höchstens 31); je Grund {}.

## Beschreibend (§5), ohne Urteil

| | gewinnt mit Komi | gewinnt ohne Komi | nur durch Komi | Fehlaufgaben: Q / Gefangene / Rohfläche / Vorschau mit/ohne (Median) | berechtigt: Q / Gefangene / Rohfläche / Vorschau mit/ohne (Median) |
|---|---:|---:|---:|---|---|
| Schwarz | 21 | 27 | 0 | -0,97 / -11 / -19 / -30,5·-23 (n 21) | -0,98 / -13 / -22 / -39,5·-32 (n 213) |
| Weiß | 70 | 33 | 37 | -0,97 / -11 / -21 / -19,5·-27 (n 70) | -0,98 / -12 / -25 / -31,5·-39 (n 318) |
| alle | 91 | 60 | 37 | -0,97 / -11 / -21 / -20,5·-26 (n 91) | -0,98 / -12 / -24 / -35,5·-36 (n 531) |

Gefangene und Rohfläche aus Sicht des Aufgebenden (eigen − fremd); Gefangenenterm = 20 × Gefangenenunterschied. Spearman Gefangenenunterschied gegen Q: 0,33.
Q-Aufgaben mit eigenem Pass in der Serie: 37 von 622. Weitere unterdrückte Aufgaben: 20033. Zugzahl am Ende (Median): 377.
Gegenprobe Harness: 613 von 622 gleich mit GNU Go; abweichend: 29600046, 29600104, 29600257, 29600259, 29600393, 29600559, 29600629, 29600875, 29600888.
Wiederholung: 20 von 20 gleich.

