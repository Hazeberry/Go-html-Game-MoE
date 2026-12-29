# Gleich schwache Gruppen in der Zählung: Archivrechnung

Lauf 52455618177, Commit `1534285df90e6a3e08acb598922b9f40036505aa`. Gelesen: 186 Dateien, 43726 Partien, 39690 verschiedene. Festlegung: `docs/zaehlung-gleichstand-vorabfestlegung.md`.

**Gültig. Entscheidung nach §5: nicht übernehmen.**

## Wie oft hängt der Stand heute von der Lage ab?

| Schlussstellungen | Zahl | Anteil |
|---|---:|---:|
| alle | 39690 | |
| Tot-Menge hängt von der Lage ab | 75 | 0,19 % |
| Stand hängt von der Lage ab | 37 | 0,09 % |
| Sieger hängt von der Lage ab | 6 | 0,02 % |

Spanne zwischen den acht Lagen, wo der Stand abhängt: Median 26, größte 140 Punkte.

Nach Zug 200 (beschreibend): 436 von 38167 Stellungen.

## Neue Regel

| | heute (Mittel der acht Lagen) | neu |
|---|---:|---:|
| Stand genau wie GNU Go | 67,81 % | 67,79 % |
| Sieger wie GNU Go | 90,03 % | 90,03 % |
| Abweichung im Mittel | 15,945 | 15,943 |

| Bedingung | Ergebnis | erfüllt |
|---|---|---|
| Tot-Menge in allen 16 Varianten gleich | 0 Ausnahmen | ja |
| besser mindestens so oft wie schlechter | 11 besser, 23 schlechter, 9 gleich (43 betroffen) | nein |
| Summe der Verbesserungen nicht negativ | 92,6 Punkte | ja |
