# K3 A gegen B auf dem heutigen Stand

Vorabfestlegung: docs/k3-wiederholung-vorabfestlegung.md. Engine `05a04a9a4041…` (Commit C). Harness-Commits: `913d504b873772e242802234b9c0580528cfb427`.

## Urteil

Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel weniger Punkte als die mit 2600, um 1,83 Punkte je Partie [−3,03; −0,63] (unter dieser Fortsetzung).

## Hauptwert: Mittel der Blockmittel (95-%-t-Intervall, zweiseitig)

| Blöcke | Mittel (Punkte je Partie, Sicht 5200) | 95-%-Intervall | SD der Blockmittel | t | p |
|---:|---:|---|---:|---:|---:|
| 123 | −1,83 | [−3,03; −0,63] | 6,74 | −3,01 | 0,0032 |

## Beschreibend

**Vorzeichen der Blöcke:** 75 negativ, 48 positiv, 0 null; exakter Vorzeichentest p 0,0187, Anteil negativ 61,0 % [51,8 %; 69,6 %] (95 %). In einer signifikanten Mehrheit der nichtneutralen Seedblöcke erzielte die Suche mit 5200 Simulationen weniger Punkte. Kein Urteil über das Mittel.

| Siege von 5200 | Siege | Partien | Anteil (95 %) |
|---|---:|---:|---|
| gesamt | 1152 | 2460 | 46,8 % [44,8 %; 48,8 %] |
| 5200 Schwarz | 457 | 1230 | 37,2 % [34,4 %; 39,9 %] |
| 5200 Weiß | 695 | 1230 | 56,5 % [53,7 %; 59,3 %] |
| t = 0 (Seite von B mit 5200) | 575 | 1230 | 46,7 % [43,9 %; 49,6 %] |
| t = 1 (Seite von A mit 5200) | 577 | 1230 | 46,9 % [44,1 %; 49,7 %] |

**Paare je Stellung:** 5200 gewinnt beide 227, 2600 gewinnt beide 305, geteilt 698; exakter McNemar p 0,0008 (nur beschreibend, Stellungen eines Blocks gelten nicht als unabhängig).

**Punkte je Farbe (Sicht 5200):** als Schwarz −8,51, als Weiß 4,86.

**Länge und Dauer:** im Mittel 369,6 Züge, 0 Partien in 0 Stellungen am Zuglimit, 7,20 Minuten je Partie.

## Praktische Relevanz (§4.2, Δ = 1,8)

Ein Rückstand von 1,8 Punkten oder mehr ist nicht ausgeschlossen. Lesart 2: Rückstand nachgewiesen, Δ nicht ausgeschlossen.

## F2: Veränderung gegenüber Lauf 4 (sekundär)

Eine Veränderung des Budgeteffekts gegenüber 98aa1ad ist nicht nachgewiesen. Eine Veränderung von 1,8 Punkten oder mehr ist ausgeschlossen.

| Blöcke | Mittel (heute − Lauf 4) | 95-%-Intervall | SD | p |
|---:|---:|---|---:|---:|
| 123 | −0,07 | [−0,24; 0,09] | 0,92 | 0,3819 |

**Beschreibend:** 296 von 2460 Partien mit gleichem Endstand und gleicher Zugzahl wie in Lauf 4 (Züge sind für Lauf 4 nicht gespeichert); Korrelation der Blockmittel 0,99.

## Läufe

- 47466140229 (K3 Wiederholung · teil-1)
- 47466147641 (K3 Wiederholung · teil-2)
- 47466155468 (K3 Wiederholung · teil-3)

