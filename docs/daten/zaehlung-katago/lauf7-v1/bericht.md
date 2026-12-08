# KataGo als dritte Engine an den strittigen Regionen

Vorabfestlegung: docs/zaehlung-katago-vorabfestlegung.md. Drei Programmurteile nebeneinander, keine Mehrheitsentscheidung.
Commit 31065fb7b2eda36d480da0b43d90190c5c308344. Netz kata1-b18c384nbt-s9996604416-d4316597426.bin.gz (9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d). Verfahren der Doppelläufe: beide Läufe eines Seeds nacheinander im selben Job (je frischer Prozess), Maschine je Job protokolliert.

**Gültig.**

## F1 Status der strittigen Steine

| Einheit | Stein | Farbe | GNU Go | Fuego | KataGo | Besitz (Schwarz +) | Vermerk |
|---|---|---|---|---|---|---:|---|
| 41\|312 | A18 | S | tot | lebend | tot | -0.9247 | wie GNU Go |
| 212\|337 | S4 | S | lebend | tot | tot | -0.9734 | wie Fuego |
| 212\|337 | T4 | S | lebend | tot | tot | -0.9853 | wie Fuego |
| 212\|337 | S3 | S | lebend | tot | tot | -0.987 | wie Fuego |
| 212\|337 | T2 | S | lebend | tot | tot | -0.9892 | wie Fuego |

## F2 Zählung nach §4 mit KataGos Tot-Liste

| Einheit | Lage | Punkte | Rand | KataGo = App | KataGo = Fuego | Tot-Status anders als GNU Go | anders als Fuego |
|---|---|---:|---|---|---|---|---|
| 26\|335 | anfang | 8 | W | ja | ja | – | – |
| 286\|311 | anfang | 17 | SW | ja | ja | – | – |
| 286\|311 | anfang | 3 | SW | ja | ja | – | – |
| 132\|301 | anfang | 6 | SW | ja | ja | – | – |
| 132\|301 | anfang | 9 | SW | ja | ja | – | – |
| 73\|298 | anfang | 11 | S | ja | ja | – | – |
| 41\|312 | anfang | 8 | SW | ja | nein | – | A18 |
| 41\|312 | anfang | 29 | SW | ja | ja | – | – |
| 212\|337 | ende | 1 | S | nein | ja | S3 S4 T4 T2 | – |
| 142\|337 | anfang | 2 | W | ja | ja | – | – |
| 142\|337 | anfang | 1 | S | ja | ja | – | – |
| 226\|329 | anfang | 1 | S | ja | ja | – | – |
| 226\|329 | anfang | 4 | SW | ja | ja | – | – |
| 144\|321 | anfang | 1 | S | ja | ja | – | – |
| 197\|294 | anfang | 1 | S | ja | ja | – | – |
| 243\|300 | anfang | 5 | SW | ja | ja | – | – |
| 245\|318 | anfang | 3 | SW | ja | ja | – | – |
| 206\|341 | anfang | 5 | SW | ja | ja | – | – |
| 360\|335 | anfang | 8 | W | ja | ja | – | – |

- beide Randfarben: 10 Regionen; KataGo = App in 10, KataGo = Fuego in 9

- eine Randfarbe: 9 Regionen; KataGo = App in 8, KataGo = Fuego in 9

## F3 Fortsetzung (Stufe B)

| Einheit | Punkte | Kategorie | Grund / Vermerk | wie Fuego | Halbzüge je Seed |
|---|---:|---|---|---|---|
| 41\|312 | 8 | N | App ungleich, GNU Go ungleich | nein | 14, 12, 12, 14 |
| 41\|312 | 29 | N | App ungleich, GNU Go ungleich | ja | 14, 12, 12, 14 |
| 212\|337 | 1 | K |  | ja | 2, 2, 2, 2 |

„!“ = Zuggrenze erreicht. Seki zählt in F1 gegenüber den Tot-Listen von GNU Go und Fuego als lebend.

## Maschinen (je Job)

Die Reproduzierbarkeit der Doppelläufe gilt für die hier protokollierte Maschine. Bei 41|312, Seed 2, trat je beobachteter Runner-Variante genau eine Zugfolge auf. Welches Merkmal der Variante den Unterschied verursachte, bleibt offen. Ergebnisse von Jobs mit verschiedenen CPU-Modellen sind nicht gleichzusetzen.

| Job | CPU | FMA | AVX2 | AVX-512 | glibc | Abbild | Runner |
|---|---|---|---|---|---|---|---|
| Stufe A, Stellung 0 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010749 |
| Stufe A, Stellung 1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010746 |
| Stufe A, Stellung 2 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010751 |
| Stufe A, Stellung 3 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010747 |
| Stufe A, Stellung 4 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010750 |
| Stufe B, Stellung 4, Seed 0 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010745 |
| Stufe B, Stellung 4, Seed 1 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010757 |
| Stufe B, Stellung 4, Seed 2 | AMD EPYC 7763 64-Core Processor | ja | ja | nein | 2.39 | 20261129.29.1 | GitHub Actions 1000010740 |
| Stufe B, Stellung 4, Seed 3 | AMD EPYC 7763 64-Core Processor | ja | ja | nein | 2.39 | 20261129.29.1 | GitHub Actions 1000010742 |
| Stufe A, Stellung 5 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010748 |
| Stufe B, Stellung 5, Seed 0 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010741 |
| Stufe B, Stellung 5, Seed 1 | INTEL(R) XEON(R) PLATINUM 8573C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010739 |
| Stufe B, Stellung 5, Seed 2 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010753 |
| Stufe B, Stellung 5, Seed 3 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010744 |
| Stufe A, Stellung 6 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010760 |
| Stufe A, Stellung 7 | AMD EPYC 9V74 80-Core Processor | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010752 |
| Stufe A, Stellung 8 | AMD EPYC 9V74 80-Core Processor | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010755 |
| Stufe A, Stellung 9 | AMD EPYC 9V74 80-Core Processor | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010759 |
| Stufe A, Stellung 10 | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010743 |
| Stufe A, Stellung 11 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010756 |
| Stufe A, Stellung 12 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010754 |
| Stufe A, Stellung 13 | Intel(R) Xeon(R) 6975P-C | ja | ja | ja | 2.39 | 20261129.29.1 | GitHub Actions 1000010763 |

CPU-Modelle in Stufe B (F3): Intel(R) Xeon(R) 6975P-C; AMD EPYC 7763 64-Core Processor; INTEL(R) XEON(R) PLATINUM 8573C.
