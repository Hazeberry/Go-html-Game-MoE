# Stufe E · Bouzy nach einer Antwort

Modus hauptlauf, Lauf 49767529483, Versuch 1, Commit `946c8e9809239fa885774598c832b49131a62798`.

**Gültig.**

Gemeinsame Richtung **offen**. Halbbreite 14,33 Prozentpunkte aus 10 000 Blockziehungen.

H umfasst Fälle, in denen der gewichtete Gebietsterm Rang 16 (B) gegenüber KataGos Vorschlag (K) begünstigte. A bezeichnet den Archivzug. D₁ und D₂ sind die ungewichteten Bouzy-Vorsprünge von B vor und nach der jeweiligen Antwort. E = D₁ − D₂. P₁ und P₂ vergleichen KataGos Punktevorsprung nach K mit dem nach B. Ein Treffer in H verlangt D₁ > 0, E > 0 und P₁ > 0.

KataGo wählte K schon in der früheren Untersuchung. Ein einzelner Gegenzug kann anderswo punkten. Die Auswertung zeigt weder langfristige Sicherheit noch die Wirkung einer Gewichtsänderung auf die Spielstärke.

Median, Vorzeichen, Ortskreuztabellen und Feldsummen stehen im [JSON](ergebnis.json), Einzelwerte in der [Falltabelle](faelle.csv).

## GNU Go · in der Minderheit

**23 von 65** (35,38 %), gemeinsames 95-%-Band [21,05 % bis 49,72 %]. Mit Ersatz 24 von 65 (36,92 %). Ziehungen ohne H-Fall 0.

| D₁ > 0 | E > 0 | P₁ > 0 | Fälle in H | Anteil an H |
| --- | --- | --- | ---: | ---: |
| nein | nein | nein | 0 | 0,00 % |
| nein | nein | ja | 0 | 0,00 % |
| nein | ja | nein | 0 | 0,00 % |
| nein | ja | ja | 0 | 0,00 % |
| ja | nein | nein | 1 | 1,54 % |
| ja | nein | ja | 41 | 63,08 % |
| ja | ja | nein | 0 | 0,00 % |
| ja | ja | ja | 23 | 35,38 % |

| Treffer mit Zusatzbedingung | Fälle | Anteil an H |
| --- | ---: | ---: |
| D₂ > 0 | 14 | 21,54 % |
| D₂ = 0 | 2 | 3,08 % |
| D₂ < 0 | 7 | 10,77 % |
| D₂ ≤ 0 | 9 | 13,85 % |
| P₁ ≥ 1 | 22 | 33,85 % |
| P₂ > 0 | 22 | 33,85 % |

### Mittel je Entscheidung

| Auswahl | Fälle | Partien | Blöcke | gB1 | gB2 | gK1 | gK2 | D1 | D2 | E | P1 | P2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| alle · gesamt | 114 | 43 | 24 | 8,31 | 4,32 | 2,61 | -0,64 | 5,70 | 4,96 | 0,75 | 11,20 | 10,65 |
| alle · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| alle · B≠A | 114 | 43 | 24 | 8,31 | 4,32 | 2,61 | -0,64 | 5,70 | 4,96 | 0,75 | 11,20 | 10,65 |
| H · gesamt | 65 | 36 | 24 | 13,31 | 9,40 | 2,40 | -0,89 | 10,91 | 10,29 | 0,62 | 11,02 | 10,31 |
| H · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| H · B≠A | 65 | 36 | 24 | 13,31 | 9,40 | 2,40 | -0,89 | 10,91 | 10,29 | 0,62 | 11,02 | 10,31 |
| gleich · gesamt | 24 | 17 | 14 | 1,79 | -1,17 | 1,79 | -1,33 | 0,00 | 0,17 | -0,17 | 14,40 | 14,07 |
| gleich · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| gleich · B≠A | 24 | 17 | 14 | 1,79 | -1,17 | 1,79 | -1,33 | 0,00 | 0,17 | -0,17 | 14,40 | 14,07 |
| Vorteil K · gesamt | 25 | 18 | 14 | 1,56 | -3,64 | 3,92 | 0,68 | -2,36 | -4,32 | 1,96 | 8,61 | 8,22 |
| Vorteil K · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| Vorteil K · B≠A | 25 | 18 | 14 | 1,56 | -3,64 | 3,92 | 0,68 | -2,36 | -4,32 | 1,96 | 8,61 | 8,22 |

### Gebiet und Sicherung

B und K zeigen die Zahl der nach der Antwort verlorenen neu beanspruchten Felder jeweils über der Zahl aller neu beanspruchten Felder. Sicherung zählt ursprünglich eigene Felder nur bei K minus nur bei B nach der Antwort, im Mittel je Entscheidung. Besitz ist die mittlere Summe der Besitzdifferenzen K minus B nach der Antwort.

| Auswahl | Felder | Region | B | K | Sicherung | D₁ | D₂ | E | Besitz |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| alle | alle | Brett | 2/165 | 53/208 | 1,06 | 5,70 | 4,96 | 0,75 | 9,77 |
| alle | alle | Ecke | 2/14 | 32/66 | 0,00 | 0,81 | 1,04 | -0,23 | 1,17 |
| alle | alle | Rand | 0/70 | 14/73 | 0,26 | 3,69 | 3,44 | 0,25 | 5,35 |
| alle | alle | Innenraum | 0/81 | 7/69 | 0,80 | 1,20 | 0,48 | 0,72 | 3,25 |
| alle | leer | Brett | 2/51 | 46/92 | 1,03 | 5,52 | 4,81 | 0,71 | 4,49 |
| alle | leer | Ecke | 2/5 | 28/35 | 0,01 | 0,99 | 1,17 | -0,18 | 0,75 |
| alle | leer | Rand | 0/16 | 13/30 | 0,25 | 3,46 | 3,21 | 0,25 | 2,32 |
| alle | leer | Innenraum | 0/30 | 5/27 | 0,76 | 1,06 | 0,43 | 0,63 | 1,42 |
| H | alle | Brett | 2/103 | 20/97 | 0,94 | 10,91 | 10,29 | 0,62 | 9,30 |
| H | alle | Ecke | 2/13 | 14/29 | -0,02 | 2,06 | 2,26 | -0,20 | 1,44 |
| H | alle | Rand | 0/47 | 2/32 | 0,09 | 6,77 | 6,66 | 0,11 | 4,19 |
| H | alle | Innenraum | 0/43 | 4/36 | 0,86 | 2,08 | 1,37 | 0,71 | 3,67 |
| H | leer | Brett | 2/38 | 17/32 | 0,92 | 10,51 | 9,91 | 0,60 | 4,03 |
| H | leer | Ecke | 2/5 | 11/13 | 0,00 | 2,12 | 2,28 | -0,15 | 0,95 |
| H | leer | Rand | 0/11 | 2/7 | 0,11 | 6,37 | 6,20 | 0,17 | 1,63 |
| H | leer | Innenraum | 0/22 | 4/12 | 0,82 | 2,02 | 1,43 | 0,58 | 1,45 |

### Wiederholung und Beispiele

Bei 13 Wiederholungen wechselte die Antwort nach B in 0 und nach K in 3 Fällen. Der Trefferstatus wechselte 1-mal.

Größte P₁ unter den Treffern — [g160-175](beispiele.md#g160-175), [g209-146](beispiele.md#g209-146), [g77-156](beispiele.md#g77-156), [g260-125](beispiele.md#g260-125), [g265-132](beispiele.md#g265-132)

Kleinste P₁ in H — [g288-123](beispiele.md#g288-123), [g459-118](beispiele.md#g459-118), [g259-164](beispiele.md#g259-164), [g196-135](beispiele.md#g196-135), [g288-115](beispiele.md#g288-115)

## Fuego · offen

**37 von 90** (41,11 %), gemeinsames 95-%-Band [26,78 % bis 55,44 %]. Mit Ersatz 38 von 90 (42,22 %). Ziehungen ohne H-Fall 0.

| D₁ > 0 | E > 0 | P₁ > 0 | Fälle in H | Anteil an H |
| --- | --- | --- | ---: | ---: |
| nein | nein | nein | 0 | 0,00 % |
| nein | nein | ja | 0 | 0,00 % |
| nein | ja | nein | 0 | 0,00 % |
| nein | ja | ja | 0 | 0,00 % |
| ja | nein | nein | 0 | 0,00 % |
| ja | nein | ja | 52 | 57,78 % |
| ja | ja | nein | 1 | 1,11 % |
| ja | ja | ja | 37 | 41,11 % |

| Treffer mit Zusatzbedingung | Fälle | Anteil an H |
| --- | ---: | ---: |
| D₂ > 0 | 27 | 30,00 % |
| D₂ = 0 | 2 | 2,22 % |
| D₂ < 0 | 8 | 8,89 % |
| D₂ ≤ 0 | 10 | 11,11 % |
| P₁ ≥ 1 | 37 | 41,11 % |
| P₂ > 0 | 37 | 41,11 % |

### Mittel je Entscheidung

| Auswahl | Fälle | Partien | Blöcke | gB1 | gB2 | gK1 | gK2 | D1 | D2 | E | P1 | P2 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| alle · gesamt | 121 | 44 | 24 | 10,03 | 5,36 | 2,98 | -1,41 | 7,05 | 6,77 | 0,28 | 14,30 | 13,92 |
| alle · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| alle · B≠A | 121 | 44 | 24 | 10,03 | 5,36 | 2,98 | -1,41 | 7,05 | 6,77 | 0,28 | 14,30 | 13,92 |
| H · gesamt | 90 | 36 | 24 | 12,87 | 7,76 | 2,63 | -1,97 | 10,23 | 9,72 | 0,51 | 14,47 | 14,33 |
| H · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| H · B≠A | 90 | 36 | 24 | 12,87 | 7,76 | 2,63 | -1,97 | 10,23 | 9,72 | 0,51 | 14,47 | 14,33 |
| gleich · gesamt | 6 | 4 | 4 | 2,00 | -0,17 | 2,00 | -1,17 | 0,00 | 1,00 | -1,00 | 16,02 | 15,27 |
| gleich · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| gleich · B≠A | 6 | 4 | 4 | 2,00 | -0,17 | 2,00 | -1,17 | 0,00 | 1,00 | -1,00 | 16,02 | 15,27 |
| Vorteil K · gesamt | 25 | 19 | 14 | 1,76 | -1,96 | 4,48 | 0,52 | -2,72 | -2,48 | -0,24 | 13,30 | 12,15 |
| Vorteil K · B=A | 0 | 0 | 0 | – | – | – | – | – | – | – | – | – |
| Vorteil K · B≠A | 25 | 19 | 14 | 1,76 | -1,96 | 4,48 | 0,52 | -2,72 | -2,48 | -0,24 | 13,30 | 12,15 |

### Gebiet und Sicherung

B und K zeigen die Zahl der nach der Antwort verlorenen neu beanspruchten Felder jeweils über der Zahl aller neu beanspruchten Felder. Sicherung zählt ursprünglich eigene Felder nur bei K minus nur bei B nach der Antwort, im Mittel je Entscheidung. Besitz ist die mittlere Summe der Besitzdifferenzen K minus B nach der Antwort.

| Auswahl | Felder | Region | B | K | Sicherung | D₁ | D₂ | E | Besitz |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| alle | alle | Brett | 24/282 | 38/214 | 0,25 | 7,05 | 6,77 | 0,28 | 12,81 |
| alle | alle | Ecke | 0/14 | 1/25 | 0,17 | 1,27 | 1,08 | 0,19 | 0,45 |
| alle | alle | Rand | 0/96 | 23/106 | 0,07 | 4,17 | 4,13 | 0,04 | 5,25 |
| alle | alle | Innenraum | 24/172 | 14/83 | 0,02 | 1,60 | 1,55 | 0,05 | 7,11 |
| alle | leer | Brett | 22/163 | 36/100 | 0,16 | 6,77 | 6,63 | 0,14 | 6,63 |
| alle | leer | Ecke | 0/3 | 1/18 | 0,13 | 1,21 | 1,12 | 0,09 | 0,16 |
| alle | leer | Rand | 0/34 | 21/45 | 0,07 | 3,96 | 3,87 | 0,09 | 2,76 |
| alle | leer | Innenraum | 22/126 | 14/37 | -0,05 | 1,60 | 1,64 | -0,04 | 3,71 |
| H | alle | Brett | 24/243 | 23/138 | 0,13 | 10,23 | 9,72 | 0,51 | 13,23 |
| H | alle | Ecke | 0/13 | 1/8 | 0,14 | 1,87 | 1,67 | 0,20 | -0,23 |
| H | alle | Rand | 0/83 | 12/64 | 0,01 | 6,32 | 6,08 | 0,24 | 4,79 |
| H | alle | Innenraum | 24/147 | 10/66 | -0,02 | 2,04 | 1,98 | 0,07 | 8,67 |
| H | leer | Brett | 22/151 | 22/56 | 0,07 | 9,79 | 9,40 | 0,39 | 6,25 |
| H | leer | Ecke | 0/3 | 1/2 | 0,12 | 1,78 | 1,67 | 0,11 | -0,48 |
| H | leer | Rand | 0/29 | 11/26 | 0,03 | 5,86 | 5,54 | 0,31 | 2,34 |
| H | leer | Innenraum | 22/119 | 10/28 | -0,09 | 2,16 | 2,19 | -0,03 | 4,39 |

### Wiederholung und Beispiele

Bei 15 Wiederholungen wechselte die Antwort nach B in 3 und nach K in 2 Fällen. Der Trefferstatus wechselte 3-mal.

Größte P₁ unter den Treffern — [f277-146](beispiele.md#f277-146), [f339-184](beispiele.md#f339-184), [f151-150](beispiele.md#f151-150), [f179-178](beispiele.md#f179-178), [f60-161](beispiele.md#f60-161)

Kleinste P₁ in H — [f447-186](beispiele.md#f447-186), [f397-118](beispiele.md#f397-118), [f77-156](beispiele.md#f77-156), [f259-164](beispiele.md#f259-164), [f196-113](beispiele.md#f196-113)

## Zeit und Umfang

Für den Hauptlauf sind 940 Anfragen und 112 Kontrollanfragen vorgesehen. Kontrollblöcke 181, 155, 98.

### Laufzeiten in Sekunden

| Block und Durchgang | Fälle | Einrichtung¹ | Eingaben¹ | Karten | B₁ | K₁ | B₂ | K₂ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 181-h | 8 | 1,00 | 0,24 | 0,17 | 47,94 | 47,93 | 48,05 | 47,31 |
| 181-w | 8 | – | – | 0,16 | 47,47 | 48,26 | 47,70 | 47,58 |
| 155-h | 10 | 4,00 | 0,23 | 0,17 | 63,39 | 61,30 | 61,71 | 61,60 |
| 155-w | 10 | – | – | 0,18 | 63,68 | 61,28 | 61,37 | 62,29 |
| 98-h | 10 | 3,00 | 0,23 | 0,17 | 63,14 | 60,38 | 61,58 | 62,25 |
| 98-w | 10 | – | – | 0,17 | 62,08 | 60,54 | 61,74 | 61,66 |
| 130-h | 13 | 4,00 | 0,22 | 0,18 | 66,66 | 67,97 | 67,62 | 68,68 |
| 90-h | 5 | 2,00 | 0,23 | 0,15 | 40,76 | 39,99 | 40,05 | 38,72 |
| 30-h | 9 | 2,00 | 0,24 | 0,17 | 63,32 | 62,44 | 61,35 | 59,03 |
| 170-h | 12 | 3,00 | 0,24 | 0,19 | 77,26 | 72,82 | 72,42 | 70,33 |
| 224-h | 14 | 4,00 | 0,31 | 0,27 | 99,50 | 97,87 | 97,94 | 98,32 |
| 144-h | 7 | 2,00 | 0,23 | 0,16 | 44,30 | 43,43 | 44,52 | 44,19 |
| 133-h | 12 | 2,00 | 0,24 | 0,20 | 70,37 | 67,54 | 68,18 | 67,55 |
| 140-h | 11 | 3,00 | 0,24 | 0,19 | 69,03 | 66,68 | 67,45 | 66,80 |
| 39-h | 10 | 1,00 | 0,25 | 0,18 | 63,04 | 63,95 | 62,36 | 60,30 |
| 76-h | 15 | 4,00 | 0,27 | 0,26 | 90,98 | 91,27 | 92,35 | 91,20 |
| 105-h | 3 | 3,00 | 0,29 | 0,19 | 29,34 | 29,21 | 29,35 | 29,66 |
| 139-h | 13 | 3,00 | 0,30 | 0,31 | 109,30 | 108,68 | 108,50 | 106,61 |
| 157-h | 11 | 4,00 | 0,31 | 0,27 | 79,71 | 77,66 | 77,68 | 77,94 |
| 218-h | 10 | 4,00 | 0,31 | 0,25 | 73,71 | 73,19 | 73,19 | 72,56 |
| 199-h | 11 | 3,00 | 0,25 | 0,19 | 70,50 | 68,42 | 69,57 | 67,35 |
| 80-h | 15 | 2,00 | 0,23 | 0,21 | 91,00 | 87,33 | 90,57 | 88,00 |
| 63-h | 7 | 2,00 | 0,24 | 0,15 | 36,68 | 36,24 | 36,50 | 35,79 |
| 128-h | 7 | 2,00 | 0,24 | 0,16 | 45,71 | 44,34 | 45,02 | 44,37 |
| 78-h | 4 | 2,00 | 0,24 | 0,15 | 26,23 | 25,07 | 24,86 | 24,98 |
| 231-h | 8 | 3,00 | 0,24 | 0,17 | 49,19 | 48,12 | 47,69 | 48,14 |
| 230-h | 10 | 3,00 | 0,23 | 0,18 | 52,50 | 51,28 | 51,84 | 52,63 |

¹ Einrichtung von KataGo und Eingabeprüfung je Job einmal. Die vier Anfragezeiten enthalten die Prozessstarts. h bezeichnet den ersten Durchgang, w die Wiederholung.

