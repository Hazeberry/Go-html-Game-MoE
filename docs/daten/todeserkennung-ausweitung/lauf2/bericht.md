# Todeserkennung der App: Ausweitung der Auswahl auf die Stellungen außerhalb von V

Vorabfestlegung: `docs/todeserkennung-ausweitung-vorabfestlegung.md`. Urteile von Programmen (Ausgangsurteil auf dem gespeicherten Brett), kein menschliches Regelurteil.
Commit `fb9908f8290d2c1a0086d93a1f7887c996696e27`; verwendete `index.html` (Kettenreproduktion und Wirkung): SHA-256 `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`.

## Gültigkeit je Teil

| Teil | Zustand | Grund |
| --- | --- | --- |
| Eingaben und Bretter | gültig |  |
| Urteile Fuego | gültig |  |
| Urteile KataGo | gültig |  |
| Mechanismus | gültig |  |
| Kategorien | gültig |  |
| Wirkung | KEIN URTEIL | alte PWA\|m1.jsonl.gz\|41\|312: Stand mit der Tot-Liste von GNU Go -83.5 ≠ Referenzstand -54.5 \| alte PWA\|m1.jsonl.gz\|206\|341: Stand mit der Tot-Liste von GNU Go 136.5 ≠ Referenzstand 139.5 |

**KEIN URTEIL für:** Wirkung. Der Lauf endet mit Exit 1.

### Eingaben

| Eingabe | SHA-256 (ist) | gleich dem festgelegten |
| --- | --- | --- |
| Stufe-C-Rohdaten (bericht.zip) | `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08` | ja |
| Ketten und Schutzgründe der Mechanismus-Untersuchung (mech.json) | `3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78` | ja |
| Ergebnis der Untersuchung der Todeserkennung (ergebnis.json, 81 Ketten) | `6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012` | ja |

## Auswahl

17 Stellungen außerhalb von V mit Typ A oder Typ B, 38 Ketten: Typ A 27, Typ B 11. Ausfallschwelle je Programm: ab 5 Stellungen ohne belegtes Urteil (mehr als ein Viertel von 17). KI am Zug: Schwarz in 8, Weiß in 9 Stellungen.

## Urteile

- Fuego: 16 von 17 Stellungen mit belegtem Urteil; 1 ohne (Schwelle: ab 5 entfällt das Programm).
  - Stellung 16 (alte PWA|m1.jsonl.gz|324|335): fehlt, keine Ergebnisdatei
- KataGo: 17 von 17 Stellungen mit belegtem Urteil; 0 ohne (Schwelle: ab 5 entfällt das Programm).

KataGo-Jobs mit Maschinenprotokoll: 17; CPU-Modelle: AMD EPYC 7763 64-Core Processor; Intel(R) Xeon(R) 6975P-C; AMD EPYC 9V74 80-Core Processor; INTEL(R) XEON(R) PLATINUM 8573C; AMD EPYC 9V45 96-Core Processor.

### Einzelurteile je Kette (tot = alle Steine in der Tot-Liste, sonst lebend)

| Einheit | Typ | Eckpunkt | Steine | App | GNU Go | Fuego | KataGo | Kategorie | App folgt | Δ_Kette (kein Urteil) | Schutzgrund |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| alte PWA\|m1.jsonl.gz\|214\|325 | A | D17 | 16 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|214\|325 | A | A15 | 1 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|296\|315 | A | D19 | 8 | lebend | tot | tot | tot | K2b | keinem | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|296\|315 | A | A17 | 1 | lebend | tot | tot | tot | K2b | keinem | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|41\|312 | A | A18 | 1 | lebend | tot | lebend | tot | K3 | Fuego | – | Benson + zwei Augen + großes Auge |
| alte PWA\|m1.jsonl.gz\|43\|292 | B | S9 | 12 | tot | lebend | tot | lebend | K3 | Fuego | – | Typ B (App tot, kein Verband) |
| alte PWA\|m1.jsonl.gz\|339\|314 | A | A18 | 1 | lebend | tot | tot | tot | K2b | keinem | – | zwei Augen |
| alte PWA\|m1.jsonl.gz\|339\|314 | A | B17 | 14 | lebend | tot | tot | tot | K2b | keinem | – | zwei Augen |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | A | H3 | 14 | lebend | tot | lebend | tot | K3 | Fuego | – | zwei Augen + großes Auge |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | A | L2 | 1 | lebend | tot | lebend | tot | K3 | Fuego | – | zwei Augen + großes Auge |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | A | N2 | 1 | lebend | tot | lebend | tot | K3 | Fuego | – | zwei Augen + großes Auge |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | A | B1 | 1 | lebend | tot | lebend | tot | K3 | Fuego | – | zwei Augen + großes Auge |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B | T9 | 11 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B | C7 | 6 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B | Q5 | 5 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B | B4 | 1 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B | D4 | 8 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B | B2 | 1 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| alte PWA\|m1.jsonl.gz\|223\|308 | B | M1 | 1 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | A | M19 | 3 | lebend | tot | tot | tot | K2b | keinem | – | zwei Augen |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | A | Q19 | 11 | lebend | tot | tot | tot | K2b | keinem | – | zwei Augen |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | B | S19 | 1 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| alte PWA\|m1.jsonl.gz\|261\|332 | A | R4 | 8 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|262\|315 | B | L18 | 4 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| alte PWA\|m1.jsonl.gz\|80\|293 | B | B1 | 1 | tot | lebend | lebend | lebend | K2b | keinem | – | Typ B (App tot, kein Verband) |
| alte PWA\|m1.jsonl.gz\|264\|317 | A | N16 | 6 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|264\|317 | A | P16 | 7 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|264\|317 | A | P13 | 5 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|57\|304 | A | N5 | 12 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|57\|304 | A | P1 | 1 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|11\|336 | A | A5 | 13 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|27\|308 | A | K5 | 7 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|27\|308 | A | H3 | 4 | lebend | tot | lebend | tot | K3 | Fuego | – | großes Auge |
| alte PWA\|m1.jsonl.gz\|206\|341 | A | Q12 | 13 | lebend | tot | tot | tot | K2b | keinem | – | zwei Augen |
| alte PWA\|m1.jsonl.gz\|206\|341 | A | T6 | 1 | lebend | tot | tot | tot | K2b | keinem | – | zwei Augen |
| alte PWA\|m1.jsonl.gz\|324\|335 | A | E5 | 11 | lebend | tot | kein Urteil (keine Ergebnisdatei) | tot | K2b | keinem | – | zwei Augen |
| alte PWA\|m1.jsonl.gz\|324\|335 | A | B2 | 3 | lebend | tot | kein Urteil (keine Ergebnisdatei) | tot | K2b | keinem | – | zwei Augen |
| alte PWA\|m1.jsonl.gz\|324\|335 | A | D1 | 1 | lebend | tot | kein Urteil (keine Ergebnisdatei) | tot | K2b | keinem | – | zwei Augen |

## Vergleich

| Typ | K1 | K2a | K2b | K3 | App gemischt | kein Urteil |
| --- | --- | --- | --- | --- | --- | --- |
| A | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 11 Ketten / 67 Steine | 16 Ketten / 98 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine |
| B | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 10 Ketten / 39 Steine | 1 Ketten / 12 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine |

Ketten nach Zahl der belegten Programmurteile: {"2":3,"3":35}. Ketten nach Zahl der Programme, denen die App folgt: {"0":21,"1":17}.

## Wirkung

**KEIN URTEIL für die Wirkung** (Gründe in der Gültigkeitstabelle); die Statusurteile oben bleiben auswertbar.

## Mechanismus (Schutzgrund × Kategorie, beschreibend)

| Schutzgrund | K1 | K2a | K2b | K3 | App gemischt | kein Urteil |
| --- | --- | --- | --- | --- | --- | --- |
| großes Auge | 0 | 0 | 2 | 11 | 0 | 0 |
| Benson + zwei Augen + großes Auge | 0 | 0 | 0 | 1 | 0 | 0 |
| Typ B (App tot, kein Verband) | 0 | 0 | 10 | 1 | 0 | 0 |
| zwei Augen | 0 | 0 | 9 | 0 | 0 | 0 |
| zwei Augen + großes Auge | 0 | 0 | 0 | 4 | 0 | 0 |

## Zusammenstellung mit den 81 Ketten der Untersuchung (nur Darstellung)

Auswahl und Herkunft unterscheiden sich (V gegen nicht V); jede Spalte hat ihren eigenen Nenner (Ketten, Stellungen). **Es gibt keine gemeinsame Quote über beide Auswahlen.**

| Kategorie | Untersuchung (V), Typ A | Untersuchung (V), Typ B | Ausweitung (nicht V), Typ A | Ausweitung (nicht V), Typ B |
| --- | --- | --- | --- | --- |
| K1 | 0 von 71 | 0 von 10 | 0 von 27 | 0 von 11 |
| K2a | 0 von 71 | 0 von 10 | 0 von 27 | 0 von 11 |
| K2b | 71 von 71 (18 von 18 Stellungen) | 10 von 10 (7 von 7 Stellungen) | 11 von 27 (5 von 13 Stellungen) | 10 von 11 (5 von 6 Stellungen) |
| K3 | 0 von 71 | 0 von 10 | 16 von 27 (8 von 13 Stellungen) | 1 von 11 (1 von 6 Stellungen) |
| App gemischt | 0 von 71 | 0 von 10 | 0 von 27 | 0 von 11 |
| kein Urteil | 0 von 71 | 0 von 10 | 0 von 27 | 0 von 11 |

## Lesart

Eine Aussage der Form „die Programme sind einig gegen die App“ beschreibt Übereinstimmung der Programme, nicht Richtigkeit. Fuego läuft mit schwacher Suche, KataGo mit 1000 Visits; die Stellungen sind Archivstellungen. Wo die Programme uneinig sind (K3), bleibt das Regelurteil offen. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go.
