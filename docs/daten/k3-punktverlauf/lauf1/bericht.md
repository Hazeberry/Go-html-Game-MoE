# K3: Punktverlauf der 72 Partien

Vorabfestlegung: docs/k3-punktverlauf-vorabfestlegung.md. Beschreibend, kein Test. Bewerter: GNU Go 3.8, `gnugo --mode gtp --chinese-rules`, Komi 7,5. Werte aus Sicht der Seite mit 5200; Einheit Stellung, 95-%-t-Intervall über die Stellungen.

Die Schichten sind nach dem späteren Ergebnis gebildet: Die Kurven zeigen, wann GNU Go den späteren Ausgang sieht, nicht, wann oder warum er entsteht.

## D (beide verloren)

- Wert: Erstmals war der Rückstand bei Zug 200 erkennbar; auch bei Zug 250, 300. Ab Zug 200 war er an jedem verbleibenden Messpunkt bis Zug 300 erkennbar.
- Änderung seit Zug 100: Erstmals war die Verschlechterung bei Zug 200 erkennbar; auch bei Zug 250, 300. Ab Zug 200 war sie an jedem verbleibenden Messpunkt bis Zug 300 erkennbar.

| Zug | Partien | Stellungen | Wert (Mittel [95 %]) | Median, Spannweite je Partie | Änderung seit Zug 100 | Median der Änderung |
|---:|---:|---:|---|---|---|---|
| 100 | 24 | 12 | +0,00 [+0,00; +0,00] | +0,00 (−96,80 bis +96,80) | – | – |
| 150 | 24 | 12 | −7,39 [−17,66; +2,88] | −11,50 (−108,00 bis +78,80) | −7,39 [−17,66; +2,88] | −7,05 |
| 200 | 24 | 12 | −19,80 [−34,80; −4,80] | −23,65 (−104,90 bis +40,70) | −19,80 [−34,80; −4,80] | −12,60 |
| 250 | 24 | 12 | −14,49 [−26,60; −2,38] | −12,60 (−87,50 bis +32,60) | −14,49 [−26,60; −2,38] | −10,55 |
| 300 | 24 | 12 | −25,66 [−35,38; −15,95] | −21,80 (−93,50 bis +2,80) | −25,66 [−35,38; −15,95] | −15,80 |
| Ende | 24 | | Schätzung −25,42 [−34,87; −15,97]; Harness-Endstand −25,58 [−35,30; −15,87]; Differenz +0,17 [−0,20; +0,53] | | | |

## G (geteilt)

- Wert: Erstmals war der Rückstand bei Zug 150 erkennbar; auch bei Zug 200. Ein bis Zug 300 durchgängiger Rückstand ist nicht erkennbar (Unterbrechung bei Zug 250, 300).
- Änderung seit Zug 100: Erstmals war die Verschlechterung bei Zug 150 erkennbar; auch bei Zug 200. Ein bis Zug 300 durchgängiger Verlauf ist nicht erkennbar (Unterbrechung bei Zug 250, 300).

| Zug | Partien | Stellungen | Wert (Mittel [95 %]) | Median, Spannweite je Partie | Änderung seit Zug 100 | Median der Änderung |
|---:|---:|---:|---|---|---|---|
| 100 | 24 | 12 | +0,00 [+0,00; +0,00] | +0,00 (−48,00 bis +48,00) | – | – |
| 150 | 24 | 12 | −13,44 [−22,39; −4,49] | −23,20 (−84,90 bis +39,40) | −13,44 [−22,39; −4,49] | −13,60 |
| 200 | 24 | 12 | −13,45 [−25,53; −1,37] | −3,45 (−69,80 bis +55,30) | −13,45 [−25,53; −1,37] | −13,20 |
| 250 | 24 | 12 | +2,15 [−10,46; +14,75] | −4,95 (−49,10 bis +100,50) | +2,15 [−10,46; +14,75] | −4,10 |
| 300 | 24 | 12 | +5,23 [−6,43; +16,89] | −3,50 (−48,50 bis +98,50) | +5,23 [−6,43; +16,89] | +3,25 |
| Ende | 24 | | Schätzung +7,08 [−3,84; +18,01]; Harness-Endstand +6,50 [−4,36; +17,36]; Differenz +0,58 [−0,70; +1,87] | | | |

## S (beide gewonnen)

- Wert: An keinem Messpunkt bis Zug 300 sah GNU Go im Mittel einen Rückstand. Intervall ganz über 0 bei Zug 250, 300.
- Änderung seit Zug 100: An keinem Messpunkt bis Zug 300 sah GNU Go im Mittel eine Verschlechterung. Intervall ganz über 0 bei Zug 250, 300.

| Zug | Partien | Stellungen | Wert (Mittel [95 %]) | Median, Spannweite je Partie | Änderung seit Zug 100 | Median der Änderung |
|---:|---:|---:|---|---|---|---|
| 100 | 24 | 12 | +0,00 [+0,00; +0,00] | +0,00 (−52,40 bis +52,40) | – | – |
| 150 | 24 | 12 | −0,87 [−8,31; +6,57] | +1,05 (−53,10 bis +53,00) | −0,87 [−8,31; +6,57] | −3,00 |
| 200 | 24 | 12 | +0,67 [−12,17; +13,52] | +3,35 (−108,60 bis +67,00) | +0,67 [−12,17; +13,52] | +0,45 |
| 250 | 24 | 12 | +20,51 [+8,61; +32,42] | +19,75 (−36,10 bis +72,20) | +20,51 [+8,61; +32,42] | +20,55 |
| 300 | 24 | 12 | +21,42 [+9,65; +33,18] | +14,45 (−32,50 bis +119,40) | +21,42 [+9,65; +33,18] | +14,35 |
| Ende | 24 | | Schätzung +23,21 [+11,59; +34,83]; Harness-Endstand +23,63 [+13,02; +34,23]; Differenz −0,41 [−3,78; +2,95] | | | |

