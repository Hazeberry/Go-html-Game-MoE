# Zählung: Punktklassen der 16 Stellungen

Vorabfestlegung: docs/zaehlung-punkte-vorabfestlegung.md. Beschreibend, kein Test.
GNU Go: GNU Go 3.8; Paket gnugo 3.8-11build2; Argumente --mode gtp --level 1 --chinese-rules --komi 7.5 --seed <seed> --never-resign; Commit 1ab1c6340479a265ee9c1ce4c2618058ab1bc77c.

**Gültig.**

## Je Stellung (Weg Belegung)

- **Rest der Punktbilanz** r = d_neu − Σ(a−g): wie viel der neu gemessenen Zähldifferenz nach der Zuordnung der einzelnen Brettpunkte offenbleibt.
- **Abweichung vom Archiv** d_neu − d_archiv: ob die frühere Zähldifferenz wiederkehrt. Zusätzlich sind `final_score` und Tot-Liste einzeln mit dem Archiv verglichen; so bleibt sichtbar, wenn dieselbe Differenz trotz veränderter Einzelwerte entsteht.

| Einheit | Lage | final_score neu | final_score wie Archiv | Fläche App | d_neu | Σ(a−g) | Rest r | d_archiv | d_neu − d_archiv | Tot-Liste wie Archiv | G-N | G-F | S-B | D-B | T | U | Gegenprobe Zugfolge |
|---|---|---|---|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---|
| alte PWA\|m1.jsonl.gz\|26\|335 | anfang | B+82.5 | ja | 73.5 | -9 | -8 | -1 | -9 | 0 | ja | 0 | 0 | 0 | 8 | 0 | 0 | gleich |
| alte PWA\|m1.jsonl.gz\|26\|335 | ende | B+82.5 | ja | 81.5 | -1 | 0 | -1 | -1 | 0 | ja | 0 | 0 | 0 | 0 | 0 | 0 | – |
| alte PWA\|m1.jsonl.gz\|286\|311 | anfang | B+9.5 | nein | 21.5 | +12 | +12 | 0 | +10 | +2 | ja | 12 | 0 | 0 | 0 | 4 | 0 | verschieden |
| alte PWA\|m1.jsonl.gz\|132\|301 | anfang | B+43.5 | ja | 44.5 | +1 | +1 | 0 | +1 | 0 | ja | 7 | 0 | 0 | 0 | 0 | 0 | gleich |
| alte PWA\|m1.jsonl.gz\|73\|298 | anfang | W+40.5 | ja | -39.5 | +1 | +1 | 0 | +1 | 0 | ja | 0 | 0 | 0 | 1 | 0 | 0 | gleich |
| alte PWA\|m1.jsonl.gz\|41\|312 | anfang | W+50.5 | nein | -75.5 | -25 | -24 | -1 | -29 | +4 | nein | 18 | 0 | 0 | 1 | 7 | 0 | verschieden |
| alte PWA\|m1.jsonl.gz\|49\|318 | anfang | W+22.5 | nein | -23.5 | -1 | 0 | -1 | +1 | -2 | ja | 0 | 0 | 0 | 0 | 0 | 0 | verschieden |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | ende | W+14.5 | ja | -13.5 | +1 | +1 | 0 | +1 | 0 | ja | 0 | 0 | 0 | 1 | 0 | 0 | – |
| alte PWA\|m1.jsonl.gz\|142\|337 | anfang | B+41.5 | nein | 42.5 | +1 | 0 | +1 | -1 | +2 | ja | 0 | 0 | 0 | 2 | 0 | 0 | verschieden |
| alte PWA\|m1.jsonl.gz\|226\|329 | anfang | B+63.5 | nein | 68.5 | +5 | +5 | 0 | +3 | +2 | ja | 4 | 0 | 0 | 1 | 0 | 0 | verschieden |
| alte PWA\|m1.jsonl.gz\|144\|321 | anfang | B+33.5 | nein | 36.5 | +3 | +2 | +1 | +1 | +2 | ja | 1 | 0 | 0 | 1 | 0 | 0 | verschieden |
| alte PWA\|m1.jsonl.gz\|197\|294 | anfang | W+72.5 | ja | -71.5 | +1 | +1 | 0 | +1 | 0 | ja | 0 | 0 | 0 | 1 | 0 | 0 | gleich |
| alte PWA\|m1.jsonl.gz\|243\|300 | anfang | W+54.5 | ja | -51.5 | +3 | +2 | +1 | +3 | 0 | ja | 2 | 0 | 0 | 0 | 0 | 0 | gleich |
| alte PWA\|m1.jsonl.gz\|245\|318 | anfang | W+88.5 | nein | -91.5 | -3 | -2 | -1 | -1 | -2 | ja | 2 | 0 | 0 | 0 | 0 | 0 | verschieden |
| alte PWA\|m1.jsonl.gz\|206\|341 | anfang | B+137.5 | nein | 136.5 | -1 | -2 | +1 | -3 | +2 | ja | 2 | 0 | 0 | 0 | 0 | 0 | verschieden |
| alte PWA\|m1.jsonl.gz\|360\|335 | anfang | B+97.5 | nein | 97.5 | 0 | -1 | +1 | -8 | +8 | ja | 0 | 0 | 0 | 1 | 0 | 0 | verschieden |

## Zusammenfassung

- Stellungen ausgewertet: 16 von 16; Bilanz geht auf (r = 0): 6; wiedergegeben (d_neu = d_archiv): 7.
- Punkte je Klasse über alle: G-N 48, G-F 0, S-B 0, D-B 17, T 11, U 0; Stellungen mit der Klasse: G-N 8, G-F 0, S-B 0, D-B 9, T 2, U 0.
- Lesart (§6): H1 (G-N), H2 (S-B), H3 (D-B) gelten als gestützt, wenn die Klasse in mindestens einer Stellung zur Differenz beiträgt; das ist keine Ursache und keine Aussage, welches Verfahren richtig zählt.

## Abweichende Punkte und Regionen

### alte PWA|m1.jsonl.gz|26|335 (anfang)

- S19: GNU Go dame, App W, Klasse D-B, Beitrag -1
- T19: GNU Go dame, App W, Klasse D-B, Beitrag -1
- S18: GNU Go dame, App W, Klasse D-B, Beitrag -1
- T18: GNU Go dame, App W, Klasse D-B, Beitrag -1
- S17: GNU Go dame, App W, Klasse D-B, Beitrag -1
- T17: GNU Go dame, App W, Klasse D-B, Beitrag -1
- S16: GNU Go dame, App W, Klasse D-B, Beitrag -1
- T16: GNU Go dame, App W, Klasse D-B, Beitrag -1

- Region 8 Punkte, Rand W, Klassen D-B: S19 T19 S18 T18 S17 T17 S16 T16

### alte PWA|m1.jsonl.gz|26|335 (ende)

- keine


### alte PWA|m1.jsonl.gz|286|311 (anfang)

- H19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- J19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- K19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- L19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- M19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- N19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- O19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- P19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- J18: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- L18: GNU Go tot, App neutral, Klasse T, Beitrag +1
- M18: GNU Go tot, App neutral, Klasse T, Beitrag +1
- N18: GNU Go tot, App neutral, Klasse T, Beitrag +1
- J17: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- M17: GNU Go tot, App neutral, Klasse T, Beitrag +1
- E5: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- E4: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1

- Region 17 Punkte, Rand SW, Klassen G-N/T: F19 G19 H19 G18 J19 K19 J18 L19 J17 M19 L18 N19 M18 O19 N18 M17 P19
- Region 3 Punkte, Rand SW, Klassen G-N: E6 E5 E4

### alte PWA|m1.jsonl.gz|132|301 (anfang)

- A12: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- M9: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- N9: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- Q9: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- A8: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- Q8: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- A7: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1

- Region 6 Punkte, Rand SW, Klassen G-N: A12 A11 A10 A9 A8 A7
- Region 9 Punkte, Rand SW, Klassen G-N: M9 N9 O9 P9 Q9 P8 Q8 P7 P6

### alte PWA|m1.jsonl.gz|73|298 (anfang)

- A8: GNU Go dame, App S, Klasse D-B, Beitrag +1

- Region 11 Punkte, Rand S, Klassen D-B: A13 A12 B12 A11 B11 A10 B10 A9 B9 A8 C9

### alte PWA|m1.jsonl.gz|41|312 (anfang)

- B18: GNU Go dame, App S, Klasse D-B, Beitrag +1
- B10: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- A9: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B9: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- A8: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B8: GNU Go tot, App neutral, Klasse T, Beitrag -1
- A7: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B7: GNU Go tot, App neutral, Klasse T, Beitrag -1
- C7: GNU Go tot, App neutral, Klasse T, Beitrag -1
- A6: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B6: GNU Go tot, App neutral, Klasse T, Beitrag -1
- A5: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- A4: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B4: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- D4: GNU Go tot, App neutral, Klasse T, Beitrag -1
- A3: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B3: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- D3: GNU Go tot, App neutral, Klasse T, Beitrag -1
- E3: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- A2: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B2: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- D2: GNU Go tot, App neutral, Klasse T, Beitrag -1
- E2: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- A1: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- B1: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- C1: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1

- Region 7 Punkte, Rand S, Klassen D-B: A19 B19 C19 B18 D19 C18 E19
- Region 29 Punkte, Rand SW, Klassen G-N/T: B10 B9 A9 B8 A8 B7 A7 C7 B6 A6 A5 A4 B4 A3 B3 A2 B2 A1 B1 C1 D1 E1 D2 F1 E2 D3 G1 E3 D4

### alte PWA|m1.jsonl.gz|49|318 (anfang)

- keine


### Fuego 50 Spiele|D.jsonl.gz|212|337 (ende)

- T3: GNU Go dame, App S, Klasse D-B, Beitrag +1

- Region 1 Punkte, Rand S, Klassen D-B: T3

### alte PWA|m1.jsonl.gz|142|337 (anfang)

- R19: GNU Go dame, App W, Klasse D-B, Beitrag -1
- T16: GNU Go dame, App S, Klasse D-B, Beitrag +1

- Region 2 Punkte, Rand W, Klassen D-B: Q19 R19
- Region 1 Punkte, Rand S, Klassen D-B: T16

### alte PWA|m1.jsonl.gz|226|329 (anfang)

- H19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- M19: GNU Go dame, App S, Klasse D-B, Beitrag +1
- H18: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- F2: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- F1: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1

- Region 5 Punkte, Rand SW, Klassen G-N: H19 J19 H18 K19 J18
- Region 1 Punkte, Rand S, Klassen D-B: M19
- Region 4 Punkte, Rand SW, Klassen G-N: F2 F1 G1 H1

### alte PWA|m1.jsonl.gz|144|321 (anfang)

- A11: GNU Go dame, App S, Klasse D-B, Beitrag +1
- B9: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1

- Region 1 Punkte, Rand S, Klassen D-B: A11
- Region 2 Punkte, Rand SW, Klassen G-N: B10 B9

### alte PWA|m1.jsonl.gz|197|294 (anfang)

- A15: GNU Go dame, App S, Klasse D-B, Beitrag +1

- Region 1 Punkte, Rand S, Klassen D-B: A15

### alte PWA|m1.jsonl.gz|243|300 (anfang)

- T19: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1
- T18: GNU Go gebiet-W, App neutral, Klasse G-N, Beitrag +1

- Region 5 Punkte, Rand SW, Klassen G-N: Q19 R19 S19 T19 T18

### alte PWA|m1.jsonl.gz|245|318 (anfang)

- K2: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- K1: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1

- Region 3 Punkte, Rand SW, Klassen G-N: K2 K1 L1

### alte PWA|m1.jsonl.gz|206|341 (anfang)

- H19: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1
- J19: GNU Go gebiet-S, App neutral, Klasse G-N, Beitrag -1

- Region 5 Punkte, Rand SW, Klassen G-N: E19 F19 G19 H19 J19

### alte PWA|m1.jsonl.gz|360|335 (anfang)

- G2: GNU Go dame, App W, Klasse D-B, Beitrag -1

- Region 8 Punkte, Rand W, Klassen D-B: G3 G2 F2 H2 G1 F1 H1 J1

