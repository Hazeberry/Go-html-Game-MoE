# Rohfläche als Aufgabebremse: Bericht

Vorabfestlegung: docs/aufgabe-rohflaeche-vorabfestlegung.md. Modus: haupt. Werkzeug-Commit `9dd66cce73c0de11b0ad49467dc54840ed8a1df8`, Messstand `67744ad14cb65f7bc2a3b97e934103af16e5d23b`.

## Urteil

**Kein belegter Vorteil gegenüber Abwarten.** Keine Rohflächenbremse. Ob resignStreak geändert wird, wäre eine eigene Frage.

| | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als 60 Halbzüge |
|---|---:|---:|---:|---:|
| heute, W(5) | 251 von 2137 | 0,00 | 0 | 0 von 1886 (0,0 %) |
| **R(25)** | 153 von 2137 | 26,22 | 82 | 293 von 1886 (15,5 %) |
| W(11) | 163 von 2137 | 26,65 | 68 | 215 von 1886 (11,4 %) |
| W(12) | 148 von 2137 | 30,12 | 76 | 246 von 1886 (13,0 %) |

Aufwand R(25) minus W(11): −0,43 Halbzüge im Mittel. R(25) minus W(12): −3,90.

R(25) erzeugt mehr lange Partien als W(11) (293 gegen 215) und mehr als W(12) (293 gegen 246).

## Kriterien

Ein Kriterium ist nur erfüllt, wenn es in der Hauptrechnung und in der ungünstigen Rechnung gilt (§8). Test: exakter McNemar-Test, zweiseitig, α = 0,05.

| Kriterium | Ergebnis | Hauptrechnung | ungünstige Rechnung |
|---|---|---|---|
| 1. Kosten: höchstens 30 Halbzüge im Mittel | erfüllt | 26,22 | 26,22 |
| 2. Wirkung: mindestens ein Drittel weniger als heute | erfüllt | 153 gegen 251 falsche Enden; nur R(25) 0, nur heute 98; p = 6,3 · 10^−30 | 153 gegen 251 falsche Enden; nur R(25) 0, nur heute 98; p = 6,3 · 10^−30 |
| 3. Stufe 1: besser als W(11) | nicht erfüllt | 153 gegen 163 falsche Enden; nur R(25) 35, nur W(11) 45; p = 0,3143 | 153 gegen 163 falsche Enden; nur R(25) 35, nur W(11) 45; p = 0,3143 |
| 4. Stufe 2: besser als W(12) | nicht gewertet | 153 gegen 148 falsche Enden; nur R(25) 46, nur W(12) 41; nicht gewertet | – |

Stufe 2 ist nicht gewertet, weil die Kriterien 1 bis 3 nicht alle erfüllt sind.

Ein nicht erfülltes Kriterium heißt nicht „wirkungslos“.

## Fälle ohne Urteil

0 von 2137 Fällen (höchstens 42): fehlendes Urteil 0, Zuglimit 0.
Fälle mit Sieger, aber ohne Stand mit Komi 0: 0. Wiederholte Sitzungen von GNU Go (ohne Kontrollpartien): 0.
Am Zuglimit offen je Regel: W(5) 0, R(25) 0, W(11) 0, W(12) 0, B(35) 0, B(0) 0, R(27) 0.
Partien am Zuglimit ohne Q-Aufgabe: 0.

## Beschreibend, ohne Einfluss auf das Urteil

| Regel | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als 60 Halbzüge | nur sie falsch | nur R(25) falsch |
|---|---:|---:|---:|---:|---:|---:|
| B(35) | 147 von 2137 | 32,64 | 103 | 476 von 1886 (25,2 %) | 34 | 40 |
| B(0) | 191 von 2137 | 1,50 | 0 | 16 von 1886 (0,8 %) | 56 | 18 |
| R(27) | 140 von 2137 | 29,65 | 89 | 337 von 1886 (17,9 %) | 0 | 13 |

| Gruppe, falsche Enden | Fälle | W(5) | R(25) | W(11) | W(12) | B(35) | B(0) | R(27) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Schwarz gibt heute auf | 786 | 61 | 52 | 36 | 34 | 38 | 48 | 46 |
| Weiß gibt heute auf | 1351 | 190 | 101 | 127 | 114 | 109 | 143 | 94 |
| nur durch Komi gewonnen | 74 | 74 | 36 | 48 | 46 | 45 | 52 | 34 |
| falsch erst durch eine Aufgabe des Gegners | 2137 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

- 3500 Partien, 2137 Fälle (610,6 je 1 000 Partien), 69323 fällige Aufgaben.
- Heute falsch: 251 von 2137 = 11,7 % [10,4; 13,2] (Clopper-Pearson, 95 %).
- Stelle S: 0 Einträge, in 0 Partien als erster Eintrag.
- Harness und GNU Go im Vorzeichen gleich, mit und ohne Komi: 2111 von 2137.

## Material

- Kopie der Engine: SHA-256 `63939c3ed92b2328b654fd5d4903fc1828adf30fa0d0f20738c700eb4c64708b`. Kopie des Harness: `632eccd9c1ff00ffee7d584818a9659f09817889c2741a90eb7a351e3f14b501`.
- `params_hash` aller Partien: `cffe22456b9f7e8e1e26f4144315a1f2ebfe6f9d9e4bf5da94bcfb34d4c77162`.
- `index.html` des Werkzeug-Commits und des Messstands: gleich.
- Wiederholte Jobs (Teil: Versuch): keine.
