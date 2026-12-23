# Paartabelle B(0) gegen W(11) (Nachtrag 3)

Gültig. 2137 Fälle aus `docs/daten/aufgabe-rohflaeche/haupt-lauf2/faelle.json.gz` (SHA-256 `02572ccb5181f7087cf62f32ff6619929402c2aa867884294afe9e0179b96835`).
Gerechnet auf Commit `c3d736b1953b87594fd57f1ae5d7e09b294a582a`.

Die Gegenprobe an Nachtrag 2 ist vollständig aufgegangen: falsche Enden, Aufwand, 90. Perzentil, lange Fälle und alle vier
dort gedruckten Paarzahlen stimmen, ebenso die 74 nur durch Komi gewonnenen Fälle.

## Vier-Felder-Tafel B(0) gegen W(11)

| | W(11) falsch | W(11) richtig | Summe |
|---|---:|---:|---:|
| **B(0) falsch** | 136 | 55 | 191 |
| **B(0) richtig** | 27 | 1919 | 1946 |
| **Summe** | 163 | 1974 | 2137 |

Diskordant: nur B(0) falsch 55, nur W(11) falsch 27. Exakter McNemar-Test, zweiseitig: p = 0.0026.

## Überschneidung der verhinderten Fehlaufgaben

Von den 251 heute falschen Enden verhindern:

| | Anzahl | Anteil |
|---|---:|---:|
| beide Regeln | 33 | 13.1 % |
| nur B(0) | 27 | 10.8 % |
| nur W(11) | 55 | 21.9 % |
| keine von beiden | 136 | 54.2 % |

Neue falsche Enden: B(0) 0, W(11) 0. Keine Regel macht ein richtiges Ende falsch.

## Je Farbe des heute Aufgebenden

| | Fälle | heute falsch | B(0) falsch | W(11) falsch | nur B(0) falsch | nur W(11) falsch | p |
|---|---:|---:|---:|---:|---:|---:|---:|
| Schwarz gibt auf | 786 | 61 | 48 | 36 | 17 | 5 | 0.0169 |
| Weiß gibt auf | 1351 | 190 | 143 | 127 | 38 | 22 | 0.0519 |

| | berechtigte | Aufwand B(0) | Aufwand W(11) | > 60 Halbzüge B(0) | > 60 Halbzüge W(11) |
|---|---:|---:|---:|---:|---:|
| Schwarz gibt auf | 725 | 1.48 | 28.76 | 7 | 99 |
| Weiß gibt auf | 1161 | 1.51 | 25.33 | 9 | 116 |

| | verhindert beide | nur B(0) | nur W(11) | keine |
|---|---:|---:|---:|---:|
| Schwarz gibt auf | 8 | 5 | 17 | 31 |
| Weiß gibt auf | 25 | 22 | 38 | 105 |

## Grenzen

- Die Rechnung nimmt die archivierten Fälle, wie sie sind. Sie prüft die Serie nicht unabhängig nach (Nachtrag 2, „Nachgerechnet“)
  und die Zählvorschau hinter B(0) ebenso wenig: beide stammen aus demselben Lauf.
- Der Vergleich B(0) gegen W(11) war **nicht** vorab als Test festgelegt. Der p-Wert ist nachträglich und beschreibend.
- Die Aufteilung je Farbe war in §5 nur für die falschen Enden vorgesehen; Aufwand und lange Fälle je Farbe sind beschreibend.
- Nichts hieran sagt etwas über die Spielstärke oder darüber, wie ein Mensch längere Partien erlebt.

