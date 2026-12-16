# netzTopSchutz: Bericht

Vorabfestlegung: docs/netz-top-schutz-vorabfestlegung.md. Commit `dcaac2ededfe4db37e71f9f38b4b7a76582104ea`.

## KEIN URTEIL

Der Lauf ist ungültig (§6):

- Regel 2: GNU Go Partie 52: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 64: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 77: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 140: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 143: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 182: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 184: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 227: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 234: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 241: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 277: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 383: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: GNU Go Partie 404: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: Fuego Partie 34: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: Fuego Partie 57: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: Fuego Partie 94: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: Fuego Partie 259: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: Fuego Partie 307: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: Fuego Partie 319: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug
- Regel 2: Fuego Partie 469: Protokolle von D und TS unterscheiden sich vor dem ersten verschiedenen Zug

Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.

## Hauptwert: gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner)

| Gegner | Paare | TS gewinnt, D verliert | D gewinnt, TS verliert | beide gewonnen | beide verloren | p | Anteil TS (97,5 %-Intervall) |
|---|---:|---:|---:|---:|---:|---:|---|
| GNU Go | 480 | 3 | 8 | 1 | 468 | 0,2266 | 27,3 % [4,6 %; 64,9 %] |
| Fuego | 480 | 36 | 33 | 13 | 398 | 0,8099 | 52,2 % [38,2 %; 65,9 %] |

## Nebenwerte (beschreibend)

| Gegner | Endstand TS − D (Mittel, 97,5 %-t) | SD | Vorzeichentest (≠ 0: positiv/n, p) | KI Schwarz | KI Weiß | Siege D / TS | ausgefallen |
|---|---|---:|---|---|---|---|---:|
| GNU Go | -4,70 [-8,61; -0,78] | 38,2 | 204/455, p 0,0309 | -1,70 | -7,69 | 9 / 4 | 0 |
| Fuego | 2,07 [-3,05; 7,19] | 49,9 | 238/466, p 0,6768 | 0,83 | 3,31 | 46 / 49 | 0 |

## Häufigkeit des Schutzfalls

| Gegner | Netzaufrufe D / TS | Schutzfälle D / TS | Anteil D | s in D | Paare mit Schutzfall | mit verschiedenem Zug | mit verschiedenem Endstand | mit verschiedenem Ergebnis | erster Schutzfall (Median) | erster Zug (Median) |
|---|---|---|---:|---|---:|---:|---:|---:|---:|---:|
| GNU Go | 56030 / 56574 | 5912 / 5714 | 10,6 % | s=1: 5814, s=2: 98 | 480 | 480 | 455 | 11 | 98 | 108 |
| Fuego | 67363 / 67909 | 6611 / 6412 | 9,8 % | s=1: 6485, s=2: 126 | 480 | 479 | 466 | 69 | 105 | 114 |

## Selbstspiel TS gegen D (beschreibend)

360 Partien aus 12 Teilen: TS 180, D 180, gleich 0; Siegrate TS 50,0 % [44,7 %; 55,3 %] (95 %). Partien mit Schutzfall: 360.

## Kontrolle (beschreibend)

D gegen GNU Go, Seed 241, Partien 1 bis 20, gegen Arm D von netz-zugkontext Lauf 1: 20 von 20 Zug für Zug und im Endstand gleich.
