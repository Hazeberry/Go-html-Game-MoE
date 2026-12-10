# Zählvorschau: Wirkung einer einzelnen Umstufung auf den angezeigten Flächenstand

Vorabfestlegung: `docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md`. U_K = Stand(nach der Umstufung) − Stand(vorher), Zeile „Mit Annahmen“, Sicht Schwarz, Fläche, Komi 7,5; U_K = −Δ_Kette. Beschreibend, ohne Schwelle. Das „KEIN URTEIL“ der Wirkung in der Ausweitung (Lauf 2) bleibt unberührt.

Commit `299f32b869384187aca335dba3a4b76380b0b1b7`, `index.html` SHA-256 `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`. 119 Ketten (Untersuchung 81, Ausweitung 38) in 35 Stellungen.

## Gültigkeit je Teil

| Teil | Zustand | Grund |
| --- | --- | --- |
| Eingaben und Bretter | gültig |  |
| Kettenreproduktion | gültig |  |
| Anzeigebindung | gültig |  |
| Zweitrechnung | gültig |  |
| Reproduktion Lauf 1 | gültig |  |
| Schiedsrichter | gültig |  |

Alle Teile gültig.

### Eingaben

| Eingabe | SHA-256 (ist) | gleich dem festgelegten |
| --- | --- | --- |
| Stufe-C-Rohdaten (bericht.zip) | `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08` | ja |
| Ergebnis der Untersuchung der Todeserkennung (ergebnis.json, 81 Ketten) | `6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012` | ja |
| Ergebnis der Ausweitung (Lauf 2, ergebnis.json, 38 Ketten) | `50e2739d55b743a5e536ee3a55f30046f7333f91f121789b7cab09cd5f232729` | ja |
| Ergebnis der Zählvorschau-Untersuchung (Lauf 1, Δ_Kette) | `f32c6c831be18dd778a451cb4cbde3b133e28093fa2ea67124325fbb2814f843` | ja |
| zaehlung-punkte lauf1 ergebnis.json (Klassen der Abweichungen) | `28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a` | ja |

## Verteilung von U_K je Teilmenge

| Teilmenge | Ketten | U_K gesamt | Typ A | Typ B | Vorzeichenwechsel der Anzeige |
| --- | --- | --- | --- | --- | --- |
| (a) alle Ketten mit gültigen Teilen | 119 | n = 119; Minimum -38, Median 0, Maximum 47; U_K = 0: 12, positiv 56, negativ 51; Summe 221 | n = 98; Minimum -38, Median 0, Maximum 40; U_K = 0: 10, positiv 45, negativ 43; Summe 22 | n = 21; Minimum -31, Median 14, Maximum 47; U_K = 0: 2, positiv 11, negativ 8; Summe 199 | 0 |
| (b) Stellungen 41|312 und 206|341 | 3 | n = 3; Minimum -8, Median 2, Maximum 15; U_K = 0: 0, positiv 2, negativ 1; Summe 9 | n = 3; Minimum -8, Median 2, Maximum 15; U_K = 0: 0, positiv 2, negativ 1; Summe 9 | n = 0 | 0 |
| (c) ohne die Stellungen 41|312 und 206|341 | 116 | n = 116; Minimum -38, Median 0, Maximum 47; U_K = 0: 12, positiv 54, negativ 50; Summe 212 | n = 95; Minimum -38, Median 0, Maximum 40; U_K = 0: 10, positiv 43, negativ 42; Summe 13 | n = 21; Minimum -31, Median 14, Maximum 47; U_K = 0: 2, positiv 11, negativ 8; Summe 199 | 0 |
| (d) gemischt berandete Region berührt | 104 | n = 104; Minimum -33, Median 2, Maximum 47; U_K = 0: 0, positiv 56, negativ 48; Summe 317 | n = 86; Minimum -33, Median 1.5, Maximum 40; U_K = 0: 0, positiv 45, negativ 41; Summe 88 | n = 18; Minimum -31, Median 23.5, Maximum 47; U_K = 0: 0, positiv 11, negativ 7; Summe 229 | 0 |
| (e) Beweiswiderspruch | 0 | n = 0 | n = 0 | n = 0 | 0 |
| (f) ohne Beweiswiderspruch | 119 | n = 119; Minimum -38, Median 0, Maximum 47; U_K = 0: 12, positiv 56, negativ 51; Summe 221 | n = 98; Minimum -38, Median 0, Maximum 40; U_K = 0: 10, positiv 45, negativ 43; Summe 22 | n = 21; Minimum -31, Median 14, Maximum 47; U_K = 0: 2, positiv 11, negativ 8; Summe 199 | 0 |

## U_K je Kette

| Einheit | Quelle | Typ | Eckpunkt | Steine | Benson | Widerspruch | U_K | Δ_Kette | Steine / Gebiet | Stand mit → nach | Stand nur | Spanne | Verhältnis | Vorzeichen | gemischt berandet |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | Untersuchung | A | A7 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 29.5 → 27.5 | 29.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | Untersuchung | A | B6 | 12 | unbewiesen lebend | nein | -15 | 15 | -12 / -3 | 29.5 → 14.5 | 29.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | Untersuchung | A | R19 | 1 | unbewiesen lebend | nein | 0 | 0 | 1 / -1 | -66.5 → -66.5 | -66.5 | 0 | Verhältnis nicht definiert | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | Untersuchung | A | T19 | 1 | unbewiesen lebend | nein | 0 | 0 | 1 / -1 | -66.5 → -66.5 | -66.5 | 0 | Verhältnis nicht definiert | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | Untersuchung | A | S18 | 7 | unbewiesen lebend | nein | 0 | 0 | 7 / -7 | -66.5 → -66.5 | -66.5 | 0 | Verhältnis nicht definiert | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | Untersuchung | B | N19 | 6 | geschätzt tot | nein | 36 | -36 | 6 / 30 | -66.5 → -30.5 | -66.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | Untersuchung | B | Q18 | 17 | geschätzt tot | nein | 47 | -47 | 17 / 30 | -66.5 → -19.5 | -66.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Untersuchung | A | T10 | 9 | unbewiesen lebend | nein | 30 | -30 | 9 / 21 | -72.5 → -42.5 | -74.5 | 2 | 15,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Untersuchung | A | Q6 | 4 | unbewiesen lebend | nein | 24 | -24 | 4 / 20 | -72.5 → -48.5 | -74.5 | 2 | 12,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Untersuchung | A | T5 | 1 | unbewiesen lebend | nein | 0 | 0 | 1 / -1 | -72.5 → -72.5 | -74.5 | 2 | 0,00 | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Untersuchung | A | N4 | 4 | unbewiesen lebend | nein | 23 | -23 | 4 / 19 | -72.5 → -49.5 | -74.5 | 2 | 11,50 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Untersuchung | B | S5 | 3 | geschätzt tot | nein | 22 | -22 | 3 / 19 | -72.5 → -50.5 | -74.5 | 2 | 11,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Untersuchung | B | Q4 | 7 | geschätzt tot | nein | 26 | -26 | 7 / 19 | -72.5 → -46.5 | -74.5 | 2 | 13,00 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Untersuchung | A | B19 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -92.5 → -90.5 | -92.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Untersuchung | A | Q19 | 4 | unbewiesen lebend | nein | 6 | -6 | 4 / 2 | -92.5 → -86.5 | -92.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Untersuchung | A | A18 | 17 | unbewiesen lebend | nein | 19 | -19 | 17 / 2 | -92.5 → -73.5 | -92.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Untersuchung | A | T18 | 1 | unbewiesen lebend | nein | 3 | -3 | 1 / 2 | -92.5 → -89.5 | -92.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Untersuchung | A | S17 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -92.5 → -90.5 | -92.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Untersuchung | A | Q7 | 20 | unbewiesen lebend | nein | 23 | -23 | 20 / 3 | -92.5 → -69.5 | -92.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Untersuchung | A | S5 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -92.5 → -90.5 | -92.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Untersuchung | A | B19 | 5 | unbewiesen lebend | nein | 7 | -7 | 5 / 2 | -41.5 → -34.5 | -41.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Untersuchung | A | D19 | 1 | unbewiesen lebend | nein | 3 | -3 | 1 / 2 | -41.5 → -38.5 | -41.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Untersuchung | A | Q19 | 8 | unbewiesen lebend | nein | 10 | -10 | 8 / 2 | -41.5 → -31.5 | -41.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Untersuchung | A | E18 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -41.5 → -39.5 | -41.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Untersuchung | A | P18 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -41.5 → -39.5 | -41.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Untersuchung | A | Q17 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -41.5 → -39.5 | -41.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | Untersuchung | A | P19 | 5 | unbewiesen lebend | nein | -6 | 6 | -5 / -1 | 20.5 → 14.5 | 20.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | Untersuchung | A | S19 | 8 | unbewiesen lebend | nein | -10 | 10 | -8 / -2 | 20.5 → 10.5 | 20.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | Untersuchung | A | P19 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 89.5 → 87.5 | 89.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | Untersuchung | A | R19 | 8 | unbewiesen lebend | nein | -11 | 11 | -8 / -3 | 89.5 → 78.5 | 89.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | Untersuchung | A | T15 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 89.5 → 87.5 | 89.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | Untersuchung | A | S14 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 89.5 → 87.5 | 89.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | Untersuchung | A | T13 | 18 | unbewiesen lebend | nein | -20 | 20 | -18 / -2 | 89.5 → 69.5 | 89.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | Untersuchung | A | O4 | 22 | unbewiesen lebend | nein | -25 | 25 | -22 / -3 | 89.5 → 64.5 | 89.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | Untersuchung | A | T1 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 89.5 → 87.5 | 89.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | Untersuchung | A | C19 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -32.5 → -30.5 | -34.5 | 2 | 1,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | Untersuchung | A | E19 | 11 | unbewiesen lebend | nein | 13 | -13 | 11 / 2 | -32.5 → -19.5 | -34.5 | 2 | 6,50 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | Untersuchung | A | F16 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -32.5 → -30.5 | -34.5 | 2 | 1,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | Untersuchung | A | C19 | 5 | unbewiesen lebend | nein | 8 | -8 | 5 / 3 | -20.5 → -12.5 | -20.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | Untersuchung | A | E19 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -20.5 → -18.5 | -20.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | Untersuchung | A | Q3 | 8 | unbewiesen lebend | nein | 25 | -25 | 8 / 17 | -42.5 → -17.5 | -40.5 | 2 | 12,50 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | Untersuchung | A | T3 | 1 | unbewiesen lebend | nein | 0 | 0 | 1 / -1 | -42.5 → -42.5 | -40.5 | 2 | 0,00 | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | Untersuchung | A | P1 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -42.5 → -40.5 | -40.5 | 2 | 1,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | Untersuchung | B | Q7 | 11 | geschätzt tot | nein | 26 | -26 | 11 / 15 | -42.5 → -16.5 | -40.5 | 2 | 13,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | Untersuchung | A | B19 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 36.5 → 34.5 | 36.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | Untersuchung | A | D19 | 15 | unbewiesen lebend | nein | -20 | 20 | -15 / -5 | 36.5 → 16.5 | 36.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | Untersuchung | A | C18 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 36.5 → 34.5 | 36.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | Untersuchung | A | B3 | 6 | unbewiesen lebend | nein | -8 | 8 | -6 / -2 | 36.5 → 28.5 | 36.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | Untersuchung | A | D2 | 1 | unbewiesen lebend | nein | -3 | 3 | -1 / -2 | 36.5 → 33.5 | 36.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | Untersuchung | A | E1 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 36.5 → 34.5 | 36.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | Untersuchung | B | J19 | 2 | geschätzt tot | nein | -6 | 6 | -2 / -4 | 36.5 → 30.5 | 36.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | Untersuchung | A | N19 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 28.5 → 26.5 | 28.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | Untersuchung | A | P19 | 11 | unbewiesen lebend | nein | -13 | 13 | -11 / -2 | 28.5 → 15.5 | 28.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | Untersuchung | A | O18 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 28.5 → 26.5 | 28.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | Untersuchung | A | S5 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 28.5 → 26.5 | 28.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | Untersuchung | A | R4 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 28.5 → 26.5 | 28.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | Untersuchung | A | T4 | 6 | unbewiesen lebend | nein | -8 | 8 | -6 / -2 | 28.5 → 20.5 | 28.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | Untersuchung | A | D12 | 15 | unbewiesen lebend | nein | -28 | 28 | -15 / -13 | 34.5 → 6.5 | 36.5 | 2 | 14,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | Untersuchung | A | J7 | 18 | unbewiesen lebend | nein | -33 | 33 | -18 / -15 | 34.5 → 1.5 | 36.5 | 2 | 16,50 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | Untersuchung | B | F12 | 11 | geschätzt tot | nein | -24 | 24 | -11 / -13 | 34.5 → 10.5 | 36.5 | 2 | 12,00 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Untersuchung | A | S19 | 14 | unbewiesen lebend | nein | -17 | 17 | -14 / -3 | 39.5 → 22.5 | 41.5 | 2 | 8,50 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Untersuchung | A | Q15 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 39.5 → 37.5 | 41.5 | 2 | 1,00 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Untersuchung | A | A4 | 7 | unbewiesen lebend | nein | -12 | 12 | -7 / -5 | 39.5 → 27.5 | 41.5 | 2 | 6,00 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Untersuchung | A | G3 | 4 | unbewiesen lebend | nein | -5 | 5 | -4 / -1 | 39.5 → 34.5 | 41.5 | 2 | 2,50 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Untersuchung | A | E2 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 39.5 → 37.5 | 41.5 | 2 | 1,00 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Untersuchung | B | A2 | 1 | geschätzt tot | nein | -5 | 5 | -1 / -4 | 39.5 → 34.5 | 41.5 | 2 | 2,50 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Untersuchung | B | B1 | 1 | geschätzt tot | nein | -5 | 5 | -1 / -4 | 39.5 → 34.5 | 41.5 | 2 | 2,50 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | Untersuchung | A | T16 | 20 | unbewiesen lebend | nein | 22 | -22 | 20 / 2 | -55.5 → -33.5 | -56.5 | 1 | 22,00 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | Untersuchung | A | O7 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -55.5 → -53.5 | -56.5 | 1 | 2,00 | gleich | ja |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | Untersuchung | A | P6 | 4 | unbewiesen lebend | nein | 5 | -5 | 4 / 1 | -55.5 → -50.5 | -56.5 | 1 | 5,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | Untersuchung | A | B19 | 1 | unbewiesen lebend | nein | 0 | 0 | 1 / -1 | -46.5 → -46.5 | -44.5 | 2 | 0,00 | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | Untersuchung | A | D19 | 4 | unbewiesen lebend | nein | 0 | 0 | 4 / -4 | -46.5 → -46.5 | -44.5 | 2 | 0,00 | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | Untersuchung | A | F19 | 1 | unbewiesen lebend | nein | 0 | 0 | 1 / -1 | -46.5 → -46.5 | -44.5 | 2 | 0,00 | gleich | nein |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | Untersuchung | B | G19 | 21 | geschätzt tot | nein | 46 | -46 | 21 / 25 | -46.5 → -0.5 | -44.5 | 2 | 23,00 | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | Untersuchung | A | A14 | 12 | unbewiesen lebend | nein | 14 | -14 | 12 / 2 | -29.5 → -15.5 | -29.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | Untersuchung | A | A8 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -29.5 → -27.5 | -29.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | Untersuchung | A | N19 | 5 | unbewiesen lebend | nein | -6 | 6 | -5 / -1 | 25.5 → 19.5 | 25.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | Untersuchung | A | S19 | 5 | unbewiesen lebend | nein | -8 | 8 | -5 / -3 | 25.5 → 17.5 | 25.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | Untersuchung | A | R3 | 4 | unbewiesen lebend | nein | -6 | 6 | -4 / -2 | 25.5 → 19.5 | 25.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | Untersuchung | A | R1 | 1 | unbewiesen lebend | nein | -2 | 2 | -1 / -1 | 25.5 → 23.5 | 25.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | Untersuchung | A | T1 | 1 | unbewiesen lebend | nein | 0 | 0 | -1 / 1 | 25.5 → 25.5 | 25.5 | 0 | Verhältnis nicht definiert | gleich | nein |
| alte PWA\|m1.jsonl.gz\|214\|325 | Ausweitung | A | D17 | 16 | unbewiesen lebend | nein | 23 | -23 | 16 / 7 | 43.5 → 66.5 | 43.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|214\|325 | Ausweitung | A | A15 | 1 | unbewiesen lebend | nein | 8 | -8 | 1 / 7 | 43.5 → 51.5 | 43.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|296\|315 | Ausweitung | A | D19 | 8 | unbewiesen lebend | nein | 15 | -15 | 8 / 7 | 31.5 → 46.5 | 31.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|296\|315 | Ausweitung | A | A17 | 1 | unbewiesen lebend | nein | 8 | -8 | 1 / 7 | 31.5 → 39.5 | 31.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|41\|312 | Ausweitung | A | A18 | 1 | unbewiesen lebend | nein | -8 | 8 | -1 / -7 | -75.5 → -83.5 | -76.5 | 1 | 8,00 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|43\|292 | Ausweitung | B | S9 | 12 | geschätzt tot | nein | -30 | 30 | -12 / -18 | -58.5 → -88.5 | -60.5 | 2 | 15,00 | gleich | nein |
| alte PWA\|m1.jsonl.gz\|339\|314 | Ausweitung | A | A18 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | -86.5 → -84.5 | -86.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|339\|314 | Ausweitung | A | B17 | 14 | unbewiesen lebend | nein | 16 | -16 | 14 / 2 | -86.5 → -70.5 | -86.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | A | H3 | 14 | unbewiesen lebend | nein | 40 | -40 | 14 / 26 | -135.5 → -95.5 | -136.5 | 1 | 40,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | A | L2 | 1 | unbewiesen lebend | nein | 1 | -1 | 1 / 0 | -135.5 → -134.5 | -136.5 | 1 | 1,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | A | N2 | 1 | unbewiesen lebend | nein | 1 | -1 | 1 / 0 | -135.5 → -134.5 | -136.5 | 1 | 1,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | A | B1 | 1 | unbewiesen lebend | nein | 0 | 0 | 1 / -1 | -135.5 → -135.5 | -136.5 | 1 | 0,00 | gleich | nein |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | B | T9 | 11 | geschätzt tot | nein | -31 | 31 | -11 / -20 | -135.5 → -166.5 | -136.5 | 1 | 31,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | B | C7 | 6 | geschätzt tot | nein | 30 | -30 | 6 / 24 | -135.5 → -105.5 | -136.5 | 1 | 30,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | B | Q5 | 5 | geschätzt tot | nein | -25 | 25 | -5 / -20 | -135.5 → -160.5 | -136.5 | 1 | 25,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | B | B4 | 1 | geschätzt tot | nein | 25 | -25 | 1 / 24 | -135.5 → -110.5 | -136.5 | 1 | 25,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | B | D4 | 8 | geschätzt tot | nein | 32 | -32 | 8 / 24 | -135.5 → -103.5 | -136.5 | 1 | 32,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Ausweitung | B | B2 | 1 | geschätzt tot | nein | 25 | -25 | 1 / 24 | -135.5 → -110.5 | -136.5 | 1 | 25,00 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|223\|308 | Ausweitung | B | M1 | 1 | geschätzt tot | nein | 0 | 0 | 1 / -1 | -68.5 → -68.5 | -69.5 | 1 | 0,00 | gleich | nein |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | Ausweitung | A | M19 | 3 | unbewiesen lebend | nein | -4 | 4 | -3 / -1 | 74.5 → 70.5 | 73.5 | 1 | 4,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | Ausweitung | A | Q19 | 11 | unbewiesen lebend | nein | -15 | 15 | -11 / -4 | 74.5 → 59.5 | 73.5 | 1 | 15,00 | gleich | ja |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | Ausweitung | B | S19 | 1 | geschätzt tot | nein | -4 | 4 | -1 / -3 | 74.5 → 70.5 | 73.5 | 1 | 4,00 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|261\|332 | Ausweitung | A | R4 | 8 | unbewiesen lebend | nein | -28 | 28 | -8 / -20 | -94.5 → -122.5 | -94.5 | 0 | Verhältnis nicht definiert | gleich | nein |
| alte PWA\|m1.jsonl.gz\|262\|315 | Ausweitung | B | L18 | 4 | geschätzt tot | nein | 14 | -14 | 4 / 10 | 57.5 → 71.5 | 55.5 | 2 | 7,00 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|80\|293 | Ausweitung | B | B1 | 1 | geschätzt tot | nein | 0 | 0 | -1 / 1 | 27.5 → 27.5 | 27.5 | 0 | Verhältnis nicht definiert | gleich | nein |
| alte PWA\|m1.jsonl.gz\|264\|317 | Ausweitung | A | N16 | 6 | unbewiesen lebend | nein | 12 | -12 | 6 / 6 | 51.5 → 63.5 | 49.5 | 2 | 6,00 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|264\|317 | Ausweitung | A | P16 | 7 | unbewiesen lebend | nein | 13 | -13 | 7 / 6 | 51.5 → 64.5 | 49.5 | 2 | 6,50 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|264\|317 | Ausweitung | A | P13 | 5 | unbewiesen lebend | nein | 11 | -11 | 5 / 6 | 51.5 → 62.5 | 49.5 | 2 | 5,50 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|57\|304 | Ausweitung | A | N5 | 12 | unbewiesen lebend | nein | -19 | 19 | -12 / -7 | -70.5 → -89.5 | -70.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|57\|304 | Ausweitung | A | P1 | 1 | unbewiesen lebend | nein | -8 | 8 | -1 / -7 | -70.5 → -78.5 | -70.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|11\|336 | Ausweitung | A | A5 | 13 | unbewiesen lebend | nein | -38 | 38 | -13 / -25 | -40.5 → -78.5 | -40.5 | 0 | Verhältnis nicht definiert | gleich | nein |
| alte PWA\|m1.jsonl.gz\|27\|308 | Ausweitung | A | K5 | 7 | unbewiesen lebend | nein | -13 | 13 | -7 / -6 | -40.5 → -53.5 | -41.5 | 1 | 13,00 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|27\|308 | Ausweitung | A | H3 | 4 | unbewiesen lebend | nein | -10 | 10 | -4 / -6 | -40.5 → -50.5 | -41.5 | 1 | 10,00 | gleich | ja |
| alte PWA\|m1.jsonl.gz\|206\|341 | Ausweitung | A | Q12 | 13 | unbewiesen lebend | nein | 15 | -15 | 13 / 2 | 103.5 → 118.5 | 103.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|206\|341 | Ausweitung | A | T6 | 1 | unbewiesen lebend | nein | 2 | -2 | 1 / 1 | 103.5 → 105.5 | 103.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|324\|335 | Ausweitung | A | E5 | 11 | unbewiesen lebend | nein | 14 | -14 | 11 / 3 | 26.5 → 40.5 | 26.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|324\|335 | Ausweitung | A | B2 | 3 | unbewiesen lebend | nein | 4 | -4 | 3 / 1 | 26.5 → 30.5 | 26.5 | 0 | Verhältnis nicht definiert | gleich | ja |
| alte PWA\|m1.jsonl.gz\|324\|335 | Ausweitung | A | D1 | 1 | unbewiesen lebend | nein | 5 | -5 | 1 / 4 | 26.5 → 31.5 | 26.5 | 0 | Verhältnis nicht definiert | gleich | ja |

## Prüfungen

**P1 Anzeigebindung:** 35 von 35 Stellungen: `zaehlVorschau` aus der index.html gleich dem Messkern (beide Zeilen).

**P2 Zweitrechnung:** 119 von 119 Ketten: U_K, Besitzwechselpunkte, Besitzkarten, Erhaltung, Zerlegung (Steine und Gebiet getrennt, Steinbeitrag auch aus Farbe, Größe und Richtung) und Lokalität gleich.

**P3 GNU Go (Befund):** bestätigt 12, abweichend 9, nicht prüfbar 98. „Abweichend“ widerlegt U_K nicht (Zählweisen unterscheiden sich in gemischt berandeten Regionen; `final_score` kann vom Weg der Belegung abhängen).

| Einheit | Eckpunkt | U_K | GNU Go | Zustand |
| --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | A7 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | B6 | -15 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | N19 | 36 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | Q18 | 47 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | T10 | 30 | 16 | abweichend (Differenz -14) |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Q6 | 24 | 8 | abweichend (Differenz -16) |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | N4 | 23 | 16 | abweichend (Differenz -7) |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | S5 | 22 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | Q4 | 26 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | B19 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Q19 | 6 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | A18 | 19 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | T18 | 3 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | S17 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | Q7 | 23 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | S5 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | B19 | 7 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | D19 | 3 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Q19 | 10 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | E18 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | P18 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | Q17 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | P19 | -6 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | S19 | -10 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | P19 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | R19 | -11 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | T15 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | S14 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | T13 | -20 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | O4 | -25 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | T1 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | C19 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | E19 | 13 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | F16 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | C19 | 8 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | E19 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | Q3 | 25 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | T3 | 0 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | P1 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | Q7 | 26 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | B19 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | D19 | -20 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | C18 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | B3 | -8 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | D2 | -3 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | E1 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | J19 | -6 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | N19 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | P19 | -13 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | O18 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | S5 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | R4 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | T4 | -8 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | J7 | -33 | -40 | abweichend (Differenz -7) |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | F12 | -24 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | S19 | -17 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | Q15 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | A4 | -12 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | G3 | -5 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | E2 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | A2 | -5 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | B1 | -5 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | T16 | 22 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | O7 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | P6 | 5 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | G19 | 46 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | A14 | 14 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | A8 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | N19 | -6 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | S19 | -8 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | R3 | -6 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | R1 | -2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | T1 | 0 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|214\|325 | D17 | 23 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|214\|325 | A15 | 8 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|296\|315 | D19 | 15 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|296\|315 | A17 | 8 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|41\|312 | A18 | -8 | -2 | abweichend (Differenz 6) |
| alte PWA\|m1.jsonl.gz\|43\|292 | S9 | -30 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|339\|314 | A18 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|339\|314 | B17 | 16 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | H3 | 40 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | L2 | 1 | 6 | abweichend (Differenz 5) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | N2 | 1 | 6 | abweichend (Differenz 5) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | T9 | -31 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | C7 | 30 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | Q5 | -25 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B4 | 25 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | D4 | 32 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | B2 | 25 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | M19 | -4 | -6 | abweichend (Differenz -2) |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | Q19 | -15 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | S19 | -4 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|261\|332 | R4 | -28 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|262\|315 | L18 | 14 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|264\|317 | N16 | 12 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|264\|317 | P16 | 13 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|264\|317 | P13 | 11 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|57\|304 | N5 | -19 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|57\|304 | P1 | -8 | -6 | abweichend (Differenz 2) |
| alte PWA\|m1.jsonl.gz\|27\|308 | K5 | -13 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|27\|308 | H3 | -10 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|206\|341 | Q12 | 15 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|206\|341 | T6 | 2 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|324\|335 | E5 | 14 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|324\|335 | B2 | 4 | – | nicht prüfbar: GNU Go erklärt Steine für tot |
| alte PWA\|m1.jsonl.gz\|324\|335 | D1 | 5 | – | nicht prüfbar: GNU Go erklärt Steine für tot |

### P4 Referenzstand je Stellung (Befund)

| Stellung | Stand mit Tot-Liste von GNU Go (Zählregel der App) | Referenzstand (final_score) | Differenz | bekannte Abweichung | Klassen (zaehlung-punkte) |
| --- | --- | --- | --- | --- | --- |
| Fuego 50 Spiele\|D.jsonl.gz\|390\|357 | -2.5 | -2.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|523\|354 | 17.5 | 17.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|889\|372 | 13.5 | 13.5 | 0 | nein | – |
| Fuego 100 Spiele\|f-D.jsonl.gz\|21\|428 | 11.5 | 11.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|401\|346 | 5.5 | 5.5 | 0 | nein | – |
| Fuego 100 Spiele\|f-D.jsonl.gz\|480\|319 | -16.5 | -16.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|270\|449 | -32.5 | -32.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|599\|330 | 19.5 | 19.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|533\|354 | 3.5 | 3.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|903\|306 | 11.5 | 11.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|212\|337 | -30.5 | -30.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|808\|403 | -28.5 | -28.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|622\|307 | -62.5 | -62.5 | 0 | nein | – |
| Fuego 100 Spiele\|f-D.jsonl.gz\|172\|333 | -32.5 | -32.5 | 0 | nein | – |
| Fuego 100 Spiele\|f-D.jsonl.gz\|175\|344 | 9.5 | 9.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|179\|366 | 17.5 | 17.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|23\|340 | 1.5 | 1.5 | 0 | nein | – |
| Fuego 50 Spiele\|D.jsonl.gz\|566\|379 | -18.5 | -18.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|214\|325 | 91.5 | 91.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|296\|315 | 63.5 | 63.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|41\|312 | -83.5 | -54.5 | -29 | ja | {"G-N":22,"G-F":0,"S-B":0,"D-B":0,"T":8,"U":0} |
| alte PWA\|m1.jsonl.gz\|43\|292 | -88.5 | -88.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|339\|314 | -40.5 | -40.5 | 0 | nein | – |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|155\|224 | -66.5 | -66.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|223\|308 | -68.5 | -68.5 | 0 | nein | – |
| GNU Go ohne Vorgabe\|g-D.jsonl.gz\|416\|259 | 37.5 | 37.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|261\|332 | -122.5 | -122.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|262\|315 | 71.5 | 71.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|80\|293 | 27.5 | 27.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|264\|317 | 99.5 | 99.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|57\|304 | -110.5 | -110.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|11\|336 | -78.5 | -78.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|27\|308 | -74.5 | -74.5 | 0 | nein | – |
| alte PWA\|m1.jsonl.gz\|206\|341 | 136.5 | 139.5 | -3 | ja | {"G-N":3,"G-F":0,"S-B":0,"D-B":0,"T":0,"U":0} |
| alte PWA\|m1.jsonl.gz\|324\|335 | 65.5 | 65.5 | 0 | nein | – |

Aus Lauf 1 der Zählvorschau-Untersuchung bekannt (Δ_ges Sicht KI ≠ D): Fuego 50 Spiele\|D.jsonl.gz\|903\|306 (54 gegen 52); Fuego 50 Spiele\|D.jsonl.gz\|179\|366 (64 gegen 62). Ursache nicht untersucht.

### Reproduktion

Untersuchung (81 Ketten) gegen Lauf 1: 0 Abweichung(en). Ausweitung gegen Lauf 2 (damals KEIN URTEIL, nur Befund): 0 Abweichung(en).

## Lesart

U_K beschreibt, wie sich die **Anzeige** (Zeile „Mit Annahmen“) änderte, wenn nur diese Kette anders eingestuft wäre. Es sagt nicht, welche Einstufung richtig ist, nichts über die Spielstärke und nichts über das Spielgefühl (Hypothese, bis gemessen), und es ersetzt keine Aussage über Seki oder Ko. Die Zeile „Nur Bewiesenes“ bleibt bei festem Brett in jeder Rechnung gleich. Ketten mit Beweiswiderspruch sind hypothetische Änderungen und stehen zusätzlich getrennt. Keine Hauptzahl: Jede Teilmenge hat ihre eigene Lesart.
