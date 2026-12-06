# Musteranker nach Gegnerpass · Stufe 2

Vorabfestlegung: docs/muster-anker-pass-vorabfestlegung.md (§5, Nachtrag „Festlegung von Stufe 2“). Commit `d0b5c3dea87b38e85b2cd3456665b992518bcbc2`.

## Urteil

Keine Wirkung nachgewiesen; die Intervalle nennen, welche Anteile ausgeschlossen sind. Kein „wirkungslos“.

## Hauptwert: gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner)

| Gegner | Paare | A1 gewinnt, D verliert | D gewinnt, A1 verliert | beide gewonnen | beide verloren | p | Anteil A1 (97,5 %-Intervall) |
|---|---:|---:|---:|---:|---:|---:|---|
| GNU Go | 480 | 0 | 1 | 18 | 461 | 1,0000 | 0,0 % [0,0 %; 98,8 %] |
| Fuego | 479 | 14 | 10 | 41 | 414 | 0,5413 | 58,3 % [34,0 %; 80,0 %] |

## Nebenwerte (beschreibend)

| Gegner | Endstand A1 − D (Mittel, 97,5 %-t) | SD | Vorzeichentest (≠ 0: positiv/n, p) | KI Schwarz | KI Weiß | Siege D / A1 | ausgefallen |
|---|---|---:|---|---|---|---|---:|
| GNU Go | 0,05 [-0,87; 0,97] | 9,0 | 6/13, p 1,0000 | -0,34 | 0,44 | 19 / 18 | 0 |
| Fuego | -0,03 [-2,86; 2,80] | 27,6 | 100/197, p 0,8867 | 0,35 | -0,41 | 51 / 55 | 1 |

## Erste Unterschiede je Paar

| Gegner | mit Gegnerpass | mit „verschieden“ | mit verschiedenem Zug | mit verschiedenem Endstand | mit verschiedenem Ergebnis | erster Gegnerpass (Median) | erstes „verschieden“ (Median) | erster Zug (Median) | Passstellen ohne Musterwertung |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| GNU Go | 473 | 473 | 455 | 13 | 1 | 246 | 246 | 253 | 9 von 8569 |
| Fuego | 469 | 469 | 447 | 197 | 24 | 281 | 281 | 295 | 6 von 12915 |

## Selbstspiel A1 gegen D (beschreibend)

360 Partien aus 12 Teilen: A1 176, D 184, gleich 0; Siegrate A1 48,9 % [43,6 %; 54,2 %] (95 %).

## Kontrolle (beschreibend)

D gegen GNU Go, Seed 241, Partien 1 bis 20, gegen Arm D aus Lauf 1 der netzZugKontext-Messung: 20 von 20 Zug für Zug und im Endstand gleich.
