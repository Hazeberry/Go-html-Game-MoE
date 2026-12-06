# K3: A gegen B ab Zug 100

Vorabfestlegung: docs/k3-a-gegen-b-vorabfestlegung.md. Engine `573c38831f42…` (98aa1ad). Harness-Commits: `f15348ca17a8eb90c69c4423da49e8e590b5a30a`.

## Urteil

Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel weniger Punkte als die mit 2600, um 1,76 Punkte je Partie [−2,95; −0,56] (unter dieser Fortsetzung).

## Hauptwert: Mittel der Blockmittel (95-%-t-Intervall, zweiseitig)

| Blöcke | Mittel (Punkte je Partie, Sicht 5200) | 95-%-Intervall | SD der Blockmittel | t | p |
|---:|---:|---|---:|---:|---:|
| 123 | −1,76 | [−2,95; −0,56] | 6,69 | −2,91 | 0,0043 |

## Beschreibend

**Vorzeichen der Blöcke:** 77 negativ, 45 positiv, 1 null; exakter Vorzeichentest p 0,0048, Anteil negativ 95 % [53,9 %; 71,7 %]. In einer signifikanten Mehrheit der nichtneutralen Seedblöcke erzielte die Suche mit 5200 Simulationen weniger Punkte. Kein Urteil über das Mittel.

| Siege von 5200 | Siege | Partien | Anteil (95 %) |
|---|---:|---:|---|
| gesamt | 1153 | 2460 | 46,9 % [44,9 %; 48,9 %] |
| 5200 Schwarz | 455 | 1230 | 37,0 % [34,3 %; 39,8 %] |
| 5200 Weiß | 698 | 1230 | 56,7 % [53,9 %; 59,5 %] |
| t = 0 (Seite von B mit 5200) | 579 | 1230 | 47,1 % [44,3 %; 49,9 %] |
| t = 1 (Seite von A mit 5200) | 574 | 1230 | 46,7 % [43,8 %; 49,5 %] |

**Paare je Stellung:** 5200 gewinnt beide 221, 2600 gewinnt beide 298, geteilt 711; exakter McNemar p 0,0008 (nur beschreibend, Stellungen eines Blocks gelten nicht als unabhängig).

**Punkte je Farbe (Sicht 5200):** als Schwarz −8,54, als Weiß 5,03.

**Länge und Dauer:** im Mittel 372,1 Züge, 0 Partien in 0 Stellungen am Zuglimit, 7,15 Minuten je Partie.

**Anschluss an die Fortsetzung mit gleichem Budget:** Seite von B mit 5200 statt 2600 (t = 0 gegen docs/daten/k3-fortsetzung), Mittel der Blockmittel −2,13 Punkte [−4,67; 0,42] (95 %, t), andere Seeds und anderer Harness-Stand.

## Läufe

- 47237006524 (K3 A gegen B · teil-1)
- 47237009677 (K3 A gegen B · teil-2)
- 47237012705 (K3 A gegen B · teil-3)

## Kontrolle (beschreibend)

Block 0, Paar 1 mit 2600 gegen 2600 und den alten Seeds: 2 von 2 Fortsetzungen gleich mit `docs/daten/k3-fortsetzung` (`daten/block-0-paar-1.json`).
