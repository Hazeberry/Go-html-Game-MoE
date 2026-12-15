# Gebietsdiagnose mit KataGo

Commit `1de7e7453ab1229e4f16a6cf067199e04a8adb2f`, Lauf 49472614935

Gültig. Je Gegner 480 Partien, davon 240 je KI-Farbe. 64 Besuche.
Alle Vorzeichen aus KI-Sicht. d misst die Änderung des Vorsprungs von 100 bis 200.
Kontrast = d gegen GNU Go minus d gegen Fuego. P1 verwendet GNU Gos Zählung.
Die Verläufe enthalten die Züge beider Seiten. Eine Ursache folgt daraus nicht.

| Vergleich | Punkte | 95-%-Intervall | Richtung |
|---|---:|---|---|
| GNU Go alle d | -36,7691 | [-39,4204, -34,1839] | negativ |
| GNU Go alle P1 | -36,7979 | [-40,4334, -33,1374] | negativ |
| GNU Go alle d − P1 | 0,0288 | [-2,6473, 2,6673] | enthält 0 |
| GNU Go alle 80–100 je 10 | -1,6125 | [-2,2641, -0,9437] | negativ |
| GNU Go alle 100–120 je 10 | -3,2639 | [-3,9599, -2,5864] | negativ |
| GNU Go alle 120–160 je 10 | -3,5036 | [-4,0023, -3,0058] | negativ |
| GNU Go alle 160–200 je 10 | -4,0567 | [-4,5230, -3,5925] | negativ |
| GNU Go S d | -34,2941 | [-38,0987, -30,5209] | negativ |
| GNU Go S P1 | -33,2917 | [-37,5795, -28,9706] | negativ |
| GNU Go S d − P1 | -1,0024 | [-4,1033, 2,1147] | enthält 0 |
| GNU Go W d | -39,2442 | [-43,0912, -35,4236] | negativ |
| GNU Go W P1 | -40,3042 | [-46,0673, -34,6706] | negativ |
| GNU Go W d − P1 | 1,0600 | [-3,1551, 5,3091] | enthält 0 |
| Fuego alle d | -8,0767 | [-11,4224, -4,5926] | negativ |
| Fuego alle P1 | -5,6667 | [-10,0625, -1,1354] | negativ |
| Fuego alle d − P1 | -2,4100 | [-5,3878, 0,5798] | enthält 0 |
| Fuego alle 80–100 je 10 | -1,0533 | [-1,7982, -0,2992] | negativ |
| Fuego alle 100–120 je 10 | -0,6028 | [-1,3942, 0,1971] | enthält 0 |
| Fuego alle 120–160 je 10 | -0,4460 | [-1,0684, 0,2094] | enthält 0 |
| Fuego alle 160–200 je 10 | -1,2717 | [-1,9290, -0,6327] | negativ |
| Fuego S d | -8,0693 | [-12,8393, -3,3715] | negativ |
| Fuego S P1 | -7,0000 | [-13,0125, -0,9373] | negativ |
| Fuego S d − P1 | -1,0693 | [-5,0715, 2,8988] | enthält 0 |
| Fuego W d | -8,0841 | [-13,1397, -2,7927] | negativ |
| Fuego W P1 | -4,3333 | [-10,5335, 1,9917] | enthält 0 |
| Fuego W d − P1 | -3,7508 | [-7,9015, 0,5150] | enthält 0 |
| Kontrast | -28,6924 | [-33,3102, -24,2186] | negativ |

## Besitzänderung 100 bis 200

Besitzwerte sind keine Punkte. Die Klasse richtet sich nach dem Wert bei 100.

| Gegner | Klasse und Lage | Felder gesamt | Summe | Je Partie |
|---|---|---:|---:|---:|
| GNU Go | gegnerisch Rand | 50260 | -4653,7661 | -9,6953 |
| GNU Go | gegnerisch Innenraum | 29783 | -1838,0338 | -3,8292 |
| GNU Go | unsicher Rand | 11774 | -3820,7469 | -7,9599 |
| GNU Go | unsicher Innenraum | 25078 | -2831,3640 | -5,8987 |
| GNU Go | eigen Rand | 30126 | -3037,6260 | -6,3284 |
| GNU Go | eigen Innenraum | 26259 | -960,5267 | -2,0011 |
| Fuego | gegnerisch Rand | 44552 | -4617,4075 | -9,6196 |
| Fuego | gegnerisch Innenraum | 25577 | 483,6479 | 1,0076 |
| Fuego | unsicher Rand | 24678 | -3109,2263 | -6,4776 |
| Fuego | unsicher Innenraum | 30115 | 4303,2709 | 8,9651 |
| Fuego | eigen Rand | 22930 | -397,4835 | -0,8281 |
| Fuego | eigen Innenraum | 25428 | 214,6341 | 0,4472 |

## Kontrolle

Differenzen als Wiederholung minus Erstwert.

### GNU Go, 48 wiederholte Partien

Δd im Mittel -0,0159, absolut im Mittel 0,1229, absolutes Maximum 0,7234.

Mittlere absolute Abweichung je Feld nach Halbzug 80 (0,0059), 100 (0,0054), 120 (0,0055), 160 (0,0040), 200 (0,0023)

### Fuego, 48 wiederholte Partien

Δd im Mittel 0,0725, absolut im Mittel 0,2325, absolutes Maximum 4,1119.

Mittlere absolute Abweichung je Feld nach Halbzug 80 (0,0052), 100 (0,0063), 120 (0,0057), 160 (0,0043), 200 (0,0047)

### Ersatz durch Wiederholungen

| Vergleich | Erstwert | Mit Ersatz | Änderung | Richtung gewechselt |
|---|---:|---:|---:|---|
| GNU Go alle | -36,7691 | -36,7707 | -0,0016 | nein |
| GNU Go S | -34,2941 | -34,3003 | -0,0062 | nein |
| GNU Go W | -39,2442 | -39,2412 | 0,0030 | nein |
| Fuego alle | -8,0767 | -8,0695 | 0,0072 | nein |
| Fuego S | -8,0693 | -8,0698 | -0,0006 | nein |
| Fuego W | -8,0841 | -8,0691 | 0,0151 | nein |
| Kontrast | -28,6924 | -28,7013 | -0,0088 | nein |
