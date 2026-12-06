# Nachrechnung des Regelurteils nach Ebenen (Lauf 1)

Vorabfestlegung: docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md. Rechnung auf den Rohdaten von Lauf 1, kein Fuego.
Commit 953977571d686093d7db2f87b2445bdf89a4b433.

**Gültig.**

## F1 Gebietserkennung und F3 Tot-Status

| Einheit | Lage | Punkte | Rand | Lauf 1 | App = Z0 | GNU Go = Z0 | abweichend App / GNU Go | Tot-Status verschieden (Fuego / GNU Go) |
|---|---|---:|---|---|---|---|---|---|
| 26\|335 | anfang | 8 | W | A | ja | nein | 0 / 8 | – |
| 286\|311 | anfang | 17 | SW | N | ja | nein | 0 / 13 | – |
| 286\|311 | anfang | 3 | SW | N | ja | nein | 0 / 2 | – |
| 132\|301 | anfang | 6 | SW | N | ja | nein | 0 / 3 | – |
| 132\|301 | anfang | 9 | SW | U | ja | nein | 0 / 4 | – |
| 73\|298 | anfang | 11 | S | A | ja | nein | 0 / 1 | – |
| 41\|312 | anfang | 8 | SW | K | nein | nein | 8 / 6 | A18 lebend/tot |
| 41\|312 | anfang | 29 | SW | N | ja | nein | 0 / 27 | – |
| 212\|337 | ende | 1 | S | K | nein | nein | 1 / 1 | S4 tot/lebend, T4 tot/lebend, S3 tot/lebend, T2 tot/lebend |
| 142\|337 | anfang | 2 | W | A | ja | nein | 0 / 1 | – |
| 142\|337 | anfang | 1 | S | A | ja | nein | 0 / 1 | – |
| 226\|329 | anfang | 1 | S | A | ja | nein | 0 / 1 | – |
| 226\|329 | anfang | 4 | SW | N | ja | nein | 0 / 2 | – |
| 144\|321 | anfang | 1 | S | A | ja | nein | 0 / 1 | – |
| 197\|294 | anfang | 1 | S | A | ja | nein | 0 / 1 | – |
| 243\|300 | anfang | 5 | SW | N | ja | nein | 0 / 2 | – |
| 245\|318 | anfang | 3 | SW | N | ja | nein | 0 / 1 | – |
| 206\|341 | anfang | 5 | SW | N | ja | nein | 0 / 3 | – |
| 360\|335 | anfang | 8 | W | A | ja | nein | 0 / 8 | – |

## F2 Merkmale der Klärung (N-Regionen und U-Region)

| Einheit | Punkte | Lauf 1 | M-S | M-W | M-G | M-D | Hauptkategorie je Seed | Hauptkategorie |
|---|---:|---|---:|---:|---:|---:|---|---|
| 286\|311 | 17 | N | 4/4 | 0/4 | 4/4 | 4/4 | N-T, N-T, N-T, N-T | N-T |
| 286\|311 | 3 | N | 0/4 | 0/4 | 4/4 | 4/4 | N-G, N-G, N-G, N-G | N-G |
| 132\|301 | 6 | N | 0/4 | 0/4 | 4/4 | 4/4 | N-G, N-G, N-G, N-G | N-G |
| 132\|301 | 9 | U | 3/4 | 0/4 | 4/4 | 4/4 | N-T, N-T, N-T, N-G | – (U, beschreibend) |
| 41\|312 | 29 | N | 4/4 | 0/4 | 4/4 | 4/4 | N-T, N-T, N-T, N-T | N-T |
| 226\|329 | 4 | N | 0/4 | 0/4 | 4/4 | 4/4 | N-G, N-G, N-G, N-G | N-G |
| 243\|300 | 5 | N | 0/4 | 0/4 | 4/4 | 4/4 | N-G, N-G, N-G, N-G | N-G |
| 245\|318 | 3 | N | 0/4 | 0/4 | 4/4 | 4/4 | N-G, N-G, N-G, N-G | N-G |
| 206\|341 | 5 | N | 0/4 | 0/4 | 4/4 | 4/4 | N-G, N-G, N-G, N-G | N-G |

## Zusammenfassung je Gruppe

- beide Randfarben: 10 Regionen; App = Z0 in 9, GNU Go = Z0 in 0; Tot-Status an der Region verschieden in 1
  - N-Regionen 8; Hauptkategorie: N-T 2, N-G 6, N-D 0, N-X 0, uneinig 0
  - je Merkmal (mindestens ein Seed / alle vier): M-S 2/2, M-W 0/0, M-G 8/8, M-D 8/8
- eine Randfarbe: 9 Regionen; App = Z0 in 8, GNU Go = Z0 in 0; Tot-Status an der Region verschieden in 1

M-S Schlagen, M-W Statuswechsel, M-G Grenze geschlossen, M-D neutraler Punkt gefüllt; Zahlen = Seeds, in denen das Merkmal zutrifft.
