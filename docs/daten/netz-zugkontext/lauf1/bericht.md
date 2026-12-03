# netzZugKontext: Bericht

Vorabfestlegung: docs/netz-zugkontext-messung-vorabfestlegung.md. Commit `17ef4a5249d41e717bf0662d582e099d47d137cc`.

## KEIN URTEIL

Der Lauf ist ungültig (§7):

- Regel 1: GNU Go Arm D Partie 391: Seed undefined statt 24100391
- Regel 1: GNU Go Arm D Partie 391: Farbe passt nicht zur Nummer
- Regel 1: GNU Go Arm D Partie 391: kein Netzprotokoll
- Regel 1: GNU Go Arm Z0 Partie 391: Seed undefined statt 24100391
- Regel 1: GNU Go Arm Z0 Partie 391: Farbe passt nicht zur Nummer
- Regel 1: GNU Go Arm Z0 Partie 391: kein Netzprotokoll

Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.

## Hauptwert: gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner)

| Gegner | Paare | D gewinnt, Z0 verliert | Z0 gewinnt, D verliert | beide gewonnen | beide verloren | p | Anteil D (97,5 %-Intervall) |
|---|---:|---:|---:|---:|---:|---:|---|
| GNU Go | 479 | 2 | 1 | 15 | 461 | 1,0000 | 66,7 % [6,6 %; 99,6 %] |
| Fuego | 479 | 8 | 14 | 53 | 404 | 0,2863 | 36,4 % [15,2 %; 62,2 %] |

## Nebenwerte (beschreibend)

| Gegner | Endstand D − Z0 (Mittel, 97,5 %-t) | SD | Vorzeichentest (≠ 0: positiv/n, p) | KI Schwarz | KI Weiß | Siege D / Z0 | ausgefallen |
|---|---|---:|---|---|---|---|---:|
| GNU Go | -0,50 [-1,66; 0,66] | 11,3 | 8/24, p 0,1516 | -0,83 | -0,17 | 17 / 16 | 0 |
| Fuego | -1,53 [-4,15; 1,09] | 25,5 | 108/218, p 0,9460 | -3,38 | 0,31 | 61 / 67 | 1 |

## Erste Unterschiede je Paar

| Gegner | mit Gelegenheit | mit Eingabeunterschied | mit verschiedenem Zug | mit verschiedenem Endstand | mit verschiedenem Ergebnis | erste Eingabe (Median) | erster Zug (Median) | Gelegenheiten ohne Netzaufruf |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| GNU Go | 470 | 468 | 453 | 24 | 3 | 245 | 253 | 46 von 8148 |
| Fuego | 461 | 459 | 446 | 218 | 22 | 281 | 290 | 255 von 13238 |

## Selbstspiel Z0 gegen D (beschreibend)

360 Partien aus 12 Teilen: Z0 193, D 167, gleich 0; Siegrate Z0 53,6 % [48,3 %; 58,9 %] (95 %). Partien mit Eingabeunterschied: 359.

## Kontrolle (beschreibend)

Z0 gegen GNU Go, Seed 226, Partien 1 bis 20, gegen Arm D von muster-ohne-vorgabe Lauf 1: 20 von 20 Zug für Zug und im Endstand gleich.
