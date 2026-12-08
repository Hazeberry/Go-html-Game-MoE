# Todeserkennung der App: Einstufungen an der Auswahl (Fuego, KataGo, GNU Go)

Vorabfestlegung: `docs/todeserkennung-untersuchung-vorabfestlegung.md`. Urteile von Programmen (Ausgangsurteil auf dem gespeicherten Brett), kein menschliches Regelurteil.
Commit `e0f9640124211cc81b68b5decfd1c144d5be0a63`; verwendete `index.html` (nur Begleitfrage): SHA-256 `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`.

## Gültigkeit je Teil

| Teil | Zustand | Grund |
| --- | --- | --- |
| Eingaben und Bretter | gültig |  |
| Urteile Fuego | gültig |  |
| Urteile KataGo | gültig |  |
| Kategorien und Wirkung | gültig |  |
| Mechanismus | gültig |  |
| Begleitfrage | gültig |  |

Alle Teile gültig.

### Eingaben

| Eingabe | SHA-256 (ist) | gleich dem festgelegten |
| --- | --- | --- |
| Stufe-C-Rohdaten (bericht.zip) | `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08` | ja |
| Ergebnis Lauf 1 der Zählvorschau-Untersuchung (ergebnis.json) | `f32c6c831be18dd778a451cb4cbde3b133e28093fa2ea67124325fbb2814f843` | ja |
| Schutzgründe der Mechanismus-Untersuchung (mech.json) | `3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78` | ja |

## Urteile

- Fuego: 18 von 18 Stellungen mit belegtem Urteil; 0 ohne (Schwelle: ab 5 entfällt das Programm).
- KataGo: 18 von 18 Stellungen mit belegtem Urteil; 0 ohne (Schwelle: ab 5 entfällt das Programm).

KataGo-Jobs mit Maschinenprotokoll: 18; CPU-Modelle: AMD EPYC 9V74 80-Core Processor; Intel(R) Xeon(R) 6975P-C; INTEL(R) XEON(R) PLATINUM 8573C; Intel(R) Xeon(R) 6973P-C; AMD EPYC 7763 64-Core Processor.

### Einzelurteile je Kette (tot = alle Steine in der Tot-Liste, sonst lebend)

| Einheit | Typ | Eckpunkt | Steine | App | GNU Go | Fuego | KataGo | Kategorie | App folgt | Δ_Kette gegenüber GNU Go, Lauf 1 | Schutzgrund |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | A | A7 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | A | B6 | 12 | lebend | tot | tot | tot | K2b | keinem | 15 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | A | R19 | 1 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | A | T19 | 1 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | A | S18 | 7 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | B | N19 | 6 | tot | lebend | lebend | lebend | K2b | keinem | -36 | Typ B (App tot, kein Verband) |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | B | Q18 | 17 | tot | lebend | lebend | lebend | K2b | keinem | -47 | Typ B (App tot, kein Verband) |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | A | T10 | 9 | lebend | tot | tot | tot | K2b | keinem | -30 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | A | Q6 | 4 | lebend | tot | tot | tot | K2b | keinem | -24 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | A | T5 | 1 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | A | N4 | 4 | lebend | tot | tot | tot | K2b | keinem | -23 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | B | S5 | 3 | tot | lebend | lebend | lebend | K2b | keinem | -22 | Typ B (App tot, kein Verband) |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | B | Q4 | 7 | tot | lebend | lebend | lebend | K2b | keinem | -26 | Typ B (App tot, kein Verband) |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A | B19 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A | Q19 | 4 | lebend | tot | tot | tot | K2b | keinem | -6 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A | A18 | 17 | lebend | tot | tot | tot | K2b | keinem | -19 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A | T18 | 1 | lebend | tot | tot | tot | K2b | keinem | -3 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A | S17 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A | Q7 | 20 | lebend | tot | tot | tot | K2b | keinem | -23 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A | S5 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | A | B19 | 5 | lebend | tot | tot | tot | K2b | keinem | -7 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | A | D19 | 1 | lebend | tot | tot | tot | K2b | keinem | -3 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | A | Q19 | 8 | lebend | tot | tot | tot | K2b | keinem | -10 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | A | E18 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | A | P18 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | A | Q17 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | A | P19 | 5 | lebend | tot | tot | tot | K2b | keinem | 6 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | A | S19 | 8 | lebend | tot | tot | tot | K2b | keinem | 10 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | P19 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | R19 | 8 | lebend | tot | tot | tot | K2b | keinem | 11 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | T15 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | S14 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | T13 | 18 | lebend | tot | tot | tot | K2b | keinem | 20 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | O4 | 22 | lebend | tot | tot | tot | K2b | keinem | 25 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | T1 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | A | C19 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | A | E19 | 11 | lebend | tot | tot | tot | K2b | keinem | -13 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | A | F16 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | A | C19 | 5 | lebend | tot | tot | tot | K2b | keinem | -8 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | A | E19 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | A | Q3 | 8 | lebend | tot | tot | tot | K2b | keinem | -25 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | A | T3 | 1 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | A | P1 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | B | Q7 | 11 | tot | lebend | lebend | lebend | K2b | keinem | -26 | Typ B (App tot, kein Verband) |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | A | B19 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | A | D19 | 15 | lebend | tot | tot | tot | K2b | keinem | 20 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | A | C18 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | A | B3 | 6 | lebend | tot | tot | tot | K2b | keinem | 8 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | A | D2 | 1 | lebend | tot | tot | tot | K2b | keinem | 3 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | A | E1 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | B | J19 | 2 | tot | lebend | lebend | lebend | K2b | keinem | 6 | Typ B (App tot, kein Verband) |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | A | N19 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | A | P19 | 11 | lebend | tot | tot | tot | K2b | keinem | 13 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | A | O18 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | A | S5 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | A | R4 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | A | T4 | 6 | lebend | tot | tot | tot | K2b | keinem | 8 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | A | D12 | 15 | lebend | tot | tot | tot | K2b | keinem | 28 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | A | J7 | 18 | lebend | tot | tot | tot | K2b | keinem | 33 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | B | F12 | 11 | tot | lebend | lebend | lebend | K2b | keinem | 24 | Typ B (App tot, kein Verband) |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | A | S19 | 14 | lebend | tot | tot | tot | K2b | keinem | 17 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | A | Q15 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | A | A4 | 7 | lebend | tot | tot | tot | K2b | keinem | 12 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | A | G3 | 4 | lebend | tot | tot | tot | K2b | keinem | 5 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | A | E2 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | B | A2 | 1 | tot | lebend | lebend | lebend | K2b | keinem | 5 | Typ B (App tot, kein Verband) |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | B | B1 | 1 | tot | lebend | lebend | lebend | K2b | keinem | 5 | Typ B (App tot, kein Verband) |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | A | T16 | 20 | lebend | tot | tot | tot | K2b | keinem | -22 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | A | O7 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | A | P6 | 4 | lebend | tot | tot | tot | K2b | keinem | -5 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | A | B19 | 1 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | A | D19 | 4 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | A | F19 | 1 | lebend | tot | tot | tot | K2b | keinem | 0 | Benson + zwei Augen + großes Auge |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | B | G19 | 21 | tot | lebend | lebend | lebend | K2b | keinem | -46 | Typ B (App tot, kein Verband) |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | A | A14 | 12 | lebend | tot | tot | tot | K2b | keinem | -14 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | A | A8 | 1 | lebend | tot | tot | tot | K2b | keinem | -2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | A | N19 | 5 | lebend | tot | tot | tot | K2b | keinem | 6 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | A | S19 | 5 | lebend | tot | tot | tot | K2b | keinem | 8 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | A | R3 | 4 | lebend | tot | tot | tot | K2b | keinem | 6 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | A | R1 | 1 | lebend | tot | tot | tot | K2b | keinem | 2 | zwei Augen |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | A | T1 | 1 | lebend | tot | tot | tot | K2b | keinem | 0 | zwei Augen |

## Vergleich

| Typ | K1 | K2a | K2b | K3 | App gemischt | kein Urteil |
| --- | --- | --- | --- | --- | --- | --- |
| A | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 71 Ketten / 362 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine |
| B | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 10 Ketten / 80 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine |

Ketten nach Zahl der belegten Programmurteile: {"3":81}. Ketten nach Zahl der Programme, denen die App folgt: {"0":81}.

## Wirkung

Spalte „Δ_Kette gegenüber GNU Go, Lauf 1“: Änderung des Schwarzvorsprungs, wenn allein diese Kette von der App-Einstufung auf die GNU-Go-Einstufung umgestellt wird (aus Lauf 1 übernommen, nicht neu gerechnet).

| Kategorie | Ketten | Δ = 0 | positiv | negativ | Minimum | Median | Maximum | Summe |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| K1 | 0 | 0 | 0 | 0 |  |  |  | 0 |
| K2a | 0 | 0 | 0 | 0 |  |  |  | 0 |
| K2b | 81 | 9 | 38 | 34 | -47 | 0 | 33 | -138 |
| K3 | 0 | 0 | 0 | 0 |  |  |  | 0 |
| App gemischt | 0 | 0 | 0 | 0 |  |  |  | 0 |
| kein Urteil | 0 | 0 | 0 | 0 |  |  |  | 0 |

Alle Ketten: n=81, Minimum -47, Median 0, Maximum 33, Null: 9, positiv: 38, negativ: 34, Summe -138. K2b: 9 Ketten mit Δ = 0, 72 mit Δ ≠ 0.

## Mechanismus (Schutzgrund × Kategorie, beschreibend)

| Schutzgrund | K1 | K2a | K2b | K3 | App gemischt | kein Urteil |
| --- | --- | --- | --- | --- | --- | --- |
| zwei Augen | 0 | 0 | 56 | 0 | 0 | 0 |
| Benson + zwei Augen + großes Auge | 0 | 0 | 15 | 0 | 0 | 0 |
| Typ B (App tot, kein Verband) | 0 | 0 | 10 | 0 | 0 | 0 |

## Begleitfrage (getrennt berichtet)

### (a) Die Gruppen in Ketten, die nicht Typ A sind

| Einheit | Steine der Gruppe | Kette (Steine) | App | GNU Go | Vorschau | Variante | Steine, die Vorschau und App verschieden einstufen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | J9 J8 | 2 | tot | tot | lebend | nur | J9 J8 |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | N9 O9 | 2 | tot | tot | lebend | nur | N9 O9 |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | P19 Q19 R19 R18 S18 R17 T18 Q17 T19 P17 | 10 | tot | tot | lebend | nur | P19 Q19 R19 R18 S18 R17 T18 Q17 T19 P17 |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | R15 S15 T15 T14 | 4 | tot | tot | lebend | nur | R15 S15 T15 T14 |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | Q14 Q13 R13 S13 | 4 | tot | tot | lebend | nur | Q14 Q13 R13 S13 |

### (b) Die Einheiten mit Abweichung von D

| Einheit | Δ_ges (KI-Sicht) | D | D − Δ_ges | Steine, die Vorschau-Liste und App verschieden einstufen | Stand Vorschau | Stand App | Unterschied (KI-Sicht) | erklärt die Lücke |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | 54 | 52 | -2 | J9 N9 O9 J8 Q7 Q6 R6 S6 T6 P5 Q5 Q4 R4 S4 S3 | -40.5 | -42.5 | -2 | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | 64 | 62 | -2 | G19 H19 J19 P19 Q19 R19 T19 A18 B18 F18 H18 R18 S18 T18 A17 B17 D17 E17 F17 G17 H17 J17 P17 Q17 R17 B16 C16 D16 H16 J16 H15 R15 S15 T15 Q14 T14 Q13 R13 S13 | -44.5 | -46.5 | -2 | ja |

Je Einheit (Stein- und Punktunterschied zwischen der Liste der Vorschau und `toteSteineAmEnde`):

| Einheit | Variante | Steine verschieden | Stand Vorschau | Stand App | Unterschied |
| --- | --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | mit | 0 | 29.5 | 29.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | mit | 0 | -66.5 | -66.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | mit | 0 | -72.5 | -72.5 | 0 |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | mit | 0 | -92.5 | -92.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | mit | 0 | -41.5 | -41.5 | 0 |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | mit | 0 | 20.5 | 20.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | mit | 0 | 89.5 | 89.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | mit | 0 | -32.5 | -32.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | mit | 0 | -20.5 | -20.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | nur | 15 | -40.5 | -42.5 | 2 |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | mit | 0 | 36.5 | 36.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | mit | 0 | 28.5 | 28.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | mit | 0 | 34.5 | 34.5 | 0 |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | mit | 0 | 39.5 | 39.5 | 0 |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | mit | 0 | -55.5 | -55.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | nur | 39 | -44.5 | -46.5 | 2 |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | mit | 0 | -29.5 | -29.5 | 0 |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | mit | 0 | 25.5 | 25.5 | 0 |

## Lesart

Eine Aussage der Form „die Programme sind einig gegen die App“ beschreibt Übereinstimmung der Programme, nicht Richtigkeit. Fuego läuft mit schwacher Suche, KataGo mit 1000 Visits; die Stellungen sind Archivstellungen. Wo die Programme uneinig sind (K3), bleibt das Regelurteil offen. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go.
