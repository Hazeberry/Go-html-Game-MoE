# Zählvorschau und Todeserkennung: Einstufung toter Steine und ihre Auswirkung

Vorabfestlegung: `docs/zaehlvorschau-todeserkennung-vorabfestlegung.md`. Wertung: Fläche, Komi 7.5.
Verwendete `index.html`: Commit `e6ba1c74d3d7a4419fd3667a864c8e7deb18706a`, SHA-256 `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede` (der ganze Lauf benutzt diesen Stand).

**Vorzeichen:** Δ = Schwarzvorsprung mit der Tot-Liste der App − Schwarzvorsprung mit der Vergleichs-Tot-Liste. Positiv: Mit der Liste der App steht Schwarz besser. Null Punkte werden ausgewiesen.

## Gültigkeit je Teil

| Teil | Zustand | Grund |
| --- | --- | --- |
| F1 Auswahl | gültig |  |
| F2 Vergleich | gültig |  |
| F3 Auswirkung | gültig |  |
| Zusatzeinheit 41|312 Anfang (A18) | gültig |  |
| Zusatzeinheit 212|337 Ende (S4, T4, S3, T2) | gültig |  |

Alle Teile gültig.

### Eingaben

| Eingabe | SHA-256 (ist) | gleich dem festgelegten |
| --- | --- | --- |
| Stufe-C-Rohdaten (bericht.zip) | `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08` | ja |
| zaehlung-punkte lauf1 ergebnis.json | `28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a` | ja |
| Fuego-Rohdaten (Regelurteil Lauf 1) | `ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2` | ja |
| KataGo-Rohdaten (Lauf 7) | `717fea7b8fe71918cf4e5e837f2ca63a5af2b6ae6b08abb1a6a41a8b42c5c07f` | ja |
| Kettenzahlen der Mechanismus-Untersuchung (mech.json) | `3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78` | ja |

Brettidentität der Programmdaten gegen die Stufe-C-Bretter: 28 geprüft, 0 ungleich.

## Reproduktion der früheren Kettenzahlen (§6 Nr. 2)

Frühere Untersuchung: `index.html` mit SHA-256 `d3bcb1cc54c56f0729cf80d36a462fd564a69ed4561fccbe2d42efba461fa69b`; hier `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`. Gleiche Summen allein belegen keine identischen Ketten; deshalb steht unten auch der Vergleich je Stellung (Zahl, Farbe, Größe und Eckpunkt jeder Kette).

| Kennzahl | hier | früher | gleich |
| --- | --- | --- | --- |
| Stellungen | 563 | 563 | ja |
| V-Stellungen | 18 | 18 | ja |
| Ketten Typ A | 98 | 98 | ja |
| Stellungen mit Typ A | 31 | 31 | ja |
| Ketten Typ A in V | 71 | 71 | ja |
| Ketten Typ B | 21 | 21 | ja |
| Stellungen mit Typ B | 13 | 13 | ja |
| Ketten Typ B in V | 10 | 10 | ja |

Alle 563 Stellungen haben dieselben Ketten Typ A und Typ B wie in `mech.json`.

## F1 Auswahl

18 V-Einheiten (Fläche), 81 Ketten: Typ A 71 (362 Steine), Typ B 10 (80 Steine).

### Zuordnung zu den früher berichteten Gruppen (getrennt für beide Mengen)

| Menge | Gruppen (hier) | Gruppen (früher) | Ketten | Differenz Gruppen − Ketten | deckungsgleich |
| --- | --- | --- | --- | --- | --- |
| GNU tot, Vorschau behält (Typ A) | 76 | 76 | 71 | 5 | 71 |
| umgekehrt (Typ B) | 8 | 8 | 10 | -2 | 8 |

Gruppen Typ A nach Zuordnung: {"deckungsgleich mit einer Kette Typ A":71,"Kette gehört nicht zu Typ A (Vorschau-Liste ≠ toteSteineAmEnde)":5}. Ketten Typ A nach Zahl der Gruppen: {"genau eine Gruppe":71}.

Gruppen Typ B nach Zuordnung: {"deckungsgleich mit einer Kette Typ B":8}. Ketten Typ B nach Zahl der Gruppen: {"genau eine Gruppe":8,"ohne Gruppe":2}.

Die Gruppenzahlen 76 und 8 werden reproduziert. Was in der Tabelle nicht als „deckungsgleich“ erklärt ist, bleibt als „nicht abgeglichen“ stehen.

## F2 Vergleich: Status der App gegen die Engine-Urteile

| Typ | K1 | K2 | K3 | App gemischt | kein Urteil |
| --- | --- | --- | --- | --- | --- |
| A | 0 Ketten / 0 Steine | 71 Ketten / 362 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine |
| B | 0 Ketten / 0 Steine | 10 Ketten / 80 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine | 0 Ketten / 0 Steine |

Ketten nach Zahl der belegten Programmurteile: {"1":81}. Eine Kette mit nur einem Urteil (GNU Go) kann nicht K3 sein; K2 heißt dort „gegen ein Programm“.

Keine Kette ist K3.

## F3 Auswirkung auf den Punktestand

| Einheit | KI | Stand App | Stand GNU Go | Δ_ges | Σ Δ_Kette | Wechselwirkung | Vorzeichenwechsel | Stand GNU = Referenz | Δ_ges (KI-Sicht) = D |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | S | 29.5 | -2.5 | 32 | 17 | 15 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | W | -66.5 | 17.5 | -84 | -83 | -1 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | W | -72.5 | 13.5 | -86 | -125 | 39 | ja | ja | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | W | -92.5 | 11.5 | -104 | -57 | -47 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | W | -41.5 | 5.5 | -47 | -26 | -21 | ja | ja | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | S | 20.5 | -16.5 | 37 | 16 | 21 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | S | 89.5 | -32.5 | 122 | 64 | 58 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | W | -32.5 | 19.5 | -52 | -17 | -35 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | W | -20.5 | 3.5 | -24 | -10 | -14 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | W | -42.5 | 11.5 | -54 | -53 | -1 | ja | ja | nein (54 gegen 52) |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | S | 36.5 | -30.5 | 67 | 43 | 24 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | S | 28.5 | -28.5 | 57 | 29 | 28 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | S | 34.5 | -62.5 | 97 | 85 | 12 | ja | ja | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | S | 39.5 | -32.5 | 72 | 48 | 24 | ja | ja | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | W | -55.5 | 9.5 | -65 | -29 | -36 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | W | -46.5 | 17.5 | -64 | -46 | -18 | ja | ja | nein (64 gegen 62) |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | W | -29.5 | 1.5 | -31 | -16 | -15 | ja | ja | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | S | 25.5 | -18.5 | 44 | 22 | 22 | ja | ja | ja |

- Δ_ges über die Einheiten: n=18, Minimum -104, Median -27.5, Maximum 122, Null: 0, positiv: 8, negativ: 10, Summe -83.
- Δ_Kette über alle Ketten: n=81, Minimum -47, Median 0, Maximum 33, Null: 9, positiv: 38, negativ: 34, Summe -138.
  - Typ A (Kette in der Vergleichsliste zusätzlich entfernt): n=71, Minimum -30, Median 0, Maximum 33, Null: 9, positiv: 34, negativ: 28, Summe 25.
  - Typ B (Kette in der Vergleichsliste wieder auf dem Brett): n=10, Minimum -47, Median -24, Maximum 24, Null: 0, positiv: 4, negativ: 6, Summe -163.
- Wechselwirkung (Δ_ges − Σ Δ_Kette), nicht verteilt: n=18, Minimum -47, Median 5.5, Maximum 58, Null: 0, positiv: 9, negativ: 9, Summe 55.
- Vorzeichenwechsel des Stands (Schwarzvorsprung < 0 gegen ≥ 0): 18 Einheit(en): Fuego 50 Spiele|D.jsonl.gz|390|357, Fuego 50 Spiele|D.jsonl.gz|523|354, Fuego 50 Spiele|D.jsonl.gz|889|372, Fuego 100 Spiele|f-D.jsonl.gz|21|428, Fuego 50 Spiele|D.jsonl.gz|401|346, Fuego 100 Spiele|f-D.jsonl.gz|480|319, Fuego 50 Spiele|D.jsonl.gz|270|449, Fuego 50 Spiele|D.jsonl.gz|599|330, Fuego 50 Spiele|D.jsonl.gz|533|354, Fuego 50 Spiele|D.jsonl.gz|903|306, Fuego 50 Spiele|D.jsonl.gz|212|337, Fuego 50 Spiele|D.jsonl.gz|808|403, Fuego 50 Spiele|D.jsonl.gz|622|307, Fuego 100 Spiele|f-D.jsonl.gz|172|333, Fuego 100 Spiele|f-D.jsonl.gz|175|344, Fuego 50 Spiele|D.jsonl.gz|179|366, Fuego 50 Spiele|D.jsonl.gz|23|340, Fuego 50 Spiele|D.jsonl.gz|566|379.
- Kontrolle gegen D aus passregel-vorsprung §9: Summe D hier 1135, früher 1135; Einheiten mit Δ_ges (KI-Sicht) ≠ D: 2 (Fuego 50 Spiele|D.jsonl.gz|903|306: 54 gegen 52; Fuego 50 Spiele|D.jsonl.gz|179|366: 64 gegen 62). Abweichungen werden gemeldet, sie machen den Lauf nicht ungültig.
- Größte Ketten nach |Δ_Kette|:

| Einheit | Typ | Eckpunkt | Steine | Δ_Kette |
| --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | B | Q18 | 17 | -47 |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | B | G19 | 21 | -46 |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | B | N19 | 6 | -36 |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | A | J7 | 18 | 33 |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | A | T10 | 9 | -30 |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | A | D12 | 15 | 28 |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | B | Q4 | 7 | -26 |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | B | Q7 | 11 | -26 |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | A | O4 | 22 | 25 |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | A | Q3 | 8 | -25 |

## Zusatzeinheiten (nicht in den Hauptsummen)

### 41|312 Anfang (A18)

Stellung `alte PWA|m1.jsonl.gz|41|312`, anfang. In der Auswahl: nein: Stellung ist keine V-Einheit. Kette: 1 Stein(e), Eckpunkt A18. Kategorie: K3.

| Tot-Liste | Urteil der Kette | Schwarzvorsprung | Δ (App gegen Programm) |
| --- | --- | --- | --- |
| App | lebend | -75.5 | – |
| GNU Go | tot | -83.5 | 8 |
| Fuego | lebend | -75.5 | 0 |
| KataGo | tot | -83.5 | 8 |

### 212|337 Ende (S4, T4, S3, T2)

Stellung `Fuego 50 Spiele|D.jsonl.gz|212|337`, ende. In der Auswahl: nein: Endstellung, die Auswahl enthält nur Anfangsstellungen. Kette: 3 Stein(e), Eckpunkt S4 (weicht von den genannten Steinen ab). Kategorie: K3.

| Tot-Liste | Urteil der Kette | Schwarzvorsprung | Δ (App gegen Programm) |
| --- | --- | --- | --- |
| App | tot | 16.5 | – |
| GNU Go | lebend | -13.5 | 30 |
| Fuego | tot | -30.5 | 47 |
| KataGo | tot | -30.5 | 47 |

## Lesart

Δ beschreibt, wie sich die **Anzeige** der Zählvorschau ändern würde, wenn nur die Tot-Liste gewechselt wird, nicht, welche Einstufung richtig ist. Wo die Programme uneinig sind (K3), bleibt das Regelurteil offen. Archivstellungen (Auslösestellungen aus Fortsetzungen von Fuego, alter PWA und GNU Go), Suchstärken der Messungen. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go.
