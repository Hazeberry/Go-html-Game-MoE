# K3-Wurzeldiagnose

Vorabfestlegung: docs/k3-wurzeldiagnose-vorabfestlegung.md. Beschreibend, kein Urteil. Engine `573c38831f42…` (98aa1ad), Fuego `1f207cc6fe6a…`. Harness-Commits: `5192a103486c745726df9d44cf47e87f412e0b26`.

## Lesart (vorab festgelegt)

Kein Hinweis: Die Auffälligkeit ist bei geteilten Siegen gleich häufig oder häufiger als bei Doppelniederlagen.

Bei 12 Stellungen je Schicht ist das ein Hinweis, kein Nachweis. Überlappende Intervalle stehen in der Tabelle.

## Je Schicht

| | D (beide verloren) | G (geteilt) | S (beide gewonnen) |
|---|---|---|---|
| Partien | 24 | 24 | 24 |
| Abzweigungen je Zug von 5200 | 402/3313 = 12,1 % [11,0 %; 13,3 %] | 345/3290 = 10,5 % [9,5 %; 11,6 %] | 391/3253 = 12,0 % [10,9 %; 13,2 %] |
| Fälle | 96 | 96 | 95 |
| Budgeteffekt reproduziert | 20 = 20,8 % [13,2 %; 30,3 %] | 28 = 29,2 % [20,3 %; 39,3 %] | 24 = 25,3 % [16,9 %; 35,2 %] |
| **Hauptgröße**: reproduziert und von Fuego schlechter bewertet | **4 = 4,2 %** [1,1 %; 10,3 %] | **5 = 5,2 %** [1,7 %; 11,7 %] | **8 = 8,4 %** [3,7 %; 15,9 %] |
| davon möglicher Bewertungsfehler | 4 | 4 | 5 |
| davon möglicher Auswahlfehler | 0 | 1 | 3 |
| davon Ursache anhand von Q nicht einzuordnen | 0 | 0 | 0 |
| nicht reproduziert | 76 | 68 | 71 |
| budgetbedingt, nicht als schlechter geprüft | 16 | 23 | 16 |
| Partien mit mindestens einem Fall der Hauptgröße | 4 von 24 | 4 von 24 | 6 von 24 |
| Fälle mit Gleichstandsregel für Y | 5 | 5 | 3 |

Partien in D ohne einen Fall der Hauptgröße: 20 von 24.

## Zugbereiche der Fälle der Hauptgröße

| Züge | D | G | S |
|---|---:|---:|---:|
| 101–150 | 1 | 1 | 3 |
| 151–200 | 1 | 4 | 2 |
| 201–300 | 2 | 0 | 3 |
| über 300 | 0 | 0 | 0 |

## Fälle der Hauptgröße

| Schicht | Partie | Zug | X | Y | Fuego X − Y (Mittel) | Q(X) | Q(Y) | Kategorie |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| D | 6 | 217 | 161 | 176 | −3,11 | −0,847 | −0,849 | möglicher Bewertungsfehler |
| D | 12 | 153 | 144 | 45 | −6,66 | −0,685 | −0,714 | möglicher Bewertungsfehler |
| D | 15 | 108 | 106 | 108 | −1,44 | 0,296 | 0,294 | möglicher Bewertungsfehler |
| D | 23 | 227 | 19 | 14 | −3,39 | 0,832 | 0,794 | möglicher Bewertungsfehler |
| G | 27 | 161 | 219 | 199 | −5,89 | 0,863 | 0,857 | möglicher Bewertungsfehler |
| G | 34 | 147 | 329 | 252 | −3,67 | −0,735 | −0,740 | möglicher Bewertungsfehler |
| G | 38 | 159 | 201 | 123 | −6,44 | −0,858 | −0,883 | möglicher Bewertungsfehler |
| G | 38 | 171 | 85 | 92 | −1,16 | −0,887 | −0,872 | möglicher Auswahlfehler |
| G | 45 | 166 | 249 | 195 | −9,02 | −0,793 | −0,809 | möglicher Bewertungsfehler |
| S | 56 | 199 | 236 | 194 | −5,18 | 0,962 | 0,950 | möglicher Bewertungsfehler |
| S | 59 | 143 | 24 | 67 | −1,03 | 0,950 | 0,950 | möglicher Auswahlfehler |
| S | 62 | 189 | 9 | 101 | −8,11 | −0,085 | −0,129 | möglicher Bewertungsfehler |
| S | 64 | 143 | 221 | 49 | −8,46 | 0,717 | 0,700 | möglicher Bewertungsfehler |
| S | 65 | 250 | 12 | 151 | −2,46 | −0,837 | −0,834 | möglicher Auswahlfehler |
| S | 65 | 254 | 165 | 245 | −3,14 | −0,891 | −0,866 | möglicher Auswahlfehler |
| S | 70 | 138 | 210 | 230 | −1,41 | −0,118 | −0,140 | möglicher Bewertungsfehler |
| S | 70 | 252 | 296 | 316 | −8,19 | −0,817 | −0,833 | möglicher Bewertungsfehler |

Dauer im Mittel 22,7 Minuten je Partie.

## Lauf

- 47411806665 (K3 Wurzeldiagnose · spielen)

