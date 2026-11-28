# Endspiel-Hypothese bei B, Stufe 1: Zerlegung des Endstands

**Gültig.** Festlegung: docs/endspiel-b-vorabfestlegung.md · 1230 Partien

## Urteil (primär: Abschnitt ab Zug 301)

**Ein Punktverlust von B ab Zug 301 gegenüber A ist nicht nachgewiesen. Das Intervall [−0,53; +0,66] sagt, wie groß er sein könnte.**

## Zerlegung aus Sicht von B

Punkte aus Sicht von B, GNU Go `estimate_score` (chinesische Regeln, Komi 7,5). Negativ: B verliert Punkte gegenüber A. Y100 + D1 + D2 + D3 = Endstand. Ergänzende p-Werte begründen kein weiteres Urteil.

| Abschnitt | n | Mittel | SD | 95 % (t) | zu Ungunsten / zu Gunsten / ohne | Anteil zu Ungunsten [CP 95 %] | Vorzeichentest p |
|---|---:|---:|---:|---|---|---|---:|
| Lage nach Zug 100 | 1230 | −2,08 | 31,3 | [−3,83; −0,33] | 660 / 568 / 2 | 53,7 % [50,9 %; 56,6 %] | 0,0094 |
| Veränderung 101–200 | 1230 | +0,90 | 41,0 | [−1,40; +3,19] | 606 / 624 / 0 | 49,3 % [46,4 %; 52,1 %] | 0,6279 |
| Veränderung 201–300 | 1226 | −1,43 | 34,7 | [−3,38; +0,51] | 619 / 606 / 1 | 50,5 % [47,7 %; 53,4 %] | 0,7317 |
| Veränderung ab Zug 301 (primär) | 1226 | +0,06 | 10,6 | [−0,53; +0,66] | 300 / 295 / 631 | 50,4 % [46,3 %; 54,5 %] | 0,8698 |
| **Endstand (Summe)** | 1230 | −2,51 | 35,4 | [−4,49; −0,53] | 653 / 577 / 0 | 53,1 % [50,3 %; 55,9 %] | 0,0324 |

## Getrennt nach der Farbe von B (beschreibend)

| Abschnitt | B als Schwarz: n · Mittel | B als Weiß: n · Mittel |
|---|---|---|
| Lage nach Zug 100 | 615 · −15,00 | 615 · +10,84 |
| Veränderung 101–200 | 615 · +1,69 | 615 · +0,11 |
| Veränderung 201–300 | 612 · +5,36 | 614 · −8,21 |
| Veränderung ab Zug 301 (primär) | 612 · +0,34 | 614 · −0,22 |
| Endstand (Summe) | 615 · −7,66 | 615 · +2,63 |

## Grenzen

- Gemessen wird gegen GNU Gos Schätzung, die vor Zug 300 grob ist; die Streuung der Abschnitte D1 und D2 enthält diesen Fehler. Er wirkt auf beide Arme gleich, weil jeder Arm in 615 von 1230 Partien Schwarz spielt.
- Die Zerlegung zeigt, in welchem Abschnitt sich der Endstand zu Ungunsten von B verschiebt. Sie zeigt nicht, warum, und nicht, ob B oder A in diesem Abschnitt anders spielt als bei gleicher Stellung. Das wäre Stufe 2 mit neuen Partien.

