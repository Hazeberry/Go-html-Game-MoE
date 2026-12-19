# Ursache der Fehlaufgaben nach Q: Bericht

Vorabfestlegung: docs/aufgabe-q-ursache-vorabfestlegung.md. Modus: haupt, 125 Teile. Werkzeug-Commit `a47eeecc474c06da1ceb8a052460d960f0db9e54`, Messstand `ec417085a1f5f9ed5911099210384cfacdb950e5`.

## Urteil

- **F1 (Fehlaufgaben):** Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht.
- **F1 (Vergleich):** KataGo sieht den Aufgebenden bei Fehlaufgaben häufiger vorn.
- **F2 G1 ohne Gefangenensaldo:** kein Unterschied nachgewiesen.
- **F2 G2 ohne deathTransfer:** kein Unterschied nachgewiesen.
- **F2 G3 Benson-Ausnahme:** kein Unterschied nachgewiesen.
- **F2 G4 ohne Rollout:** kein Unterschied nachgewiesen.

## F1: KataGo an der Aufgabestellung (Komi 7,5, Gewinnwahrscheinlichkeit > 0,5)

| | Fehlaufgaben | berechtigte |
|---|---|---|
| Hauptwert: vorn | 60/91 = 65,9 % [55,3 %; 75,5 %] | 24/531 = 4,5 % [2,9 %; 6,7 %] |
| Nebenwert: scoreLead > 0 | 60/91 = 65,9 % [55,3 %; 75,5 %] | 25/531 = 4,7 % [3,1 %; 6,9 %] |
| beschreibend: vorn mit Komi 0 | 42/91 = 46,2 % [35,6 %; 56,9 %] | 22/531 = 4,1 % [2,6 %; 6,2 %] |
| Ausfälle (Grenze) | 0 (4) | 0 (26) |
| alle fehlenden vorn | 60/91 = 65,9 % [55,3 %; 75,5 %] | 24/531 = 4,5 % [2,9 %; 6,7 %] |
| alle fehlenden hinten | 60/91 = 65,9 % [55,3 %; 75,5 %] | 24/531 = 4,5 % [2,9 %; 6,7 %] |

Lesart je Annahme: ohne Ausfälle „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“, alle vorn „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“, alle hinten „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“.
Fisher (α 0,05): p 1,20e-40.

scoreLead aus Sicht des Aufgebenden, Median [Quartile]:

| | Schwarz | Weiß | alle |
|---|---|---|---|
| Fehlaufgaben | 5,191 [-8,149; 13,326] (n 21) | 4,477 [-10,357; 17,784] (n 70) | 4,626 [-9,852; 17,107] (n 91) |
| berechtigte | -36,166 [-50,511; -24,029] (n 213) | -31,493 [-48,148; -17,336] (n 318) | -33,903 [-49,998; -19,559] (n 531) |

Mit Komi 7,5 vorn, mit Komi 0 hinten: Schwarz 0, Weiß 28. Berechtigte Aufgaben, die KataGo vorn sieht: 24.

## F2: Gegenrechnung auf denselben Suchpfaden (Q′ > −0,95)

| Term | Fehlaufgaben | berechtigte | p (α 0,0125) | ΔQ Fehl. Median [Q] | ΔQ ber. Median [Q] | ΔQ alt/neu Fehl. | ΔQ alt/neu ber. |
|---|---|---|---|---|---|---|---|
| G1 ohne Gefangenensaldo | 88/91 = 96,7 % [90,7 %; 99,3 %] | 516/531 = 97,2 % [95,4 %; 98,4 %] | 0,7370 | 0,267 [0,182; 0,358] (n 91) | 0,255 [0,163; 0,381] (n 531) | 0,364 / 0,267 | 0,244 / 0,256 |
| G2 ohne deathTransfer | 30/91 = 33,0 % [23,5 %; 43,6 %] | 134/531 = 25,2 % [21,6 %; 29,2 %] | 0,1242 | 0,008 [0; 0,035] (n 91) | 0,004 [-0,001; 0,022] (n 531) | 0,009 / 0,008 | 0,008 / 0,004 |
| G3 Benson-Ausnahme | 13/91 = 14,3 % [7,8 %; 23,2 %] | 42/531 = 7,9 % [5,8 %; 10,5 %] | 0,0690 | 0 [0; 0,001] (n 91) | 0 [0; 0,001] (n 531) | 0 / 0 | 0 / 0 |
| G4 ohne Rollout | 10/91 = 11,0 % [5,4 %; 19,3 %] | 39/531 = 7,3 % [5,3 %; 9,9 %] | 0,2893 | 0,002 [-0,002; 0,006] (n 91) | 0 [-0,003; 0,006] (n 531) | -0,004 / 0,002 | -0,005 / 0 |

Je Farbe (hebt/n): G1 S 20/21·208/213, W 68/70·308/318; G2 S 8/21·50/213, W 22/70·84/318; G3 S 3/21·20/213, W 10/70·22/318; G4 S 3/21·14/213, W 7/70·25/318 (Fehlaufgaben·berechtigte).
ΔQ nach F1 (Median, KataGo vorn / Rest): G1 0,251 / 0,258; G2 0,005 / 0,004; G3 0 / 0; G4 0,001 / 0.
Kombinationen: Fehlaufgaben {"G1":57,"G1+G2+G3+G4":1,"G1+G2+G4":5,"G1+G4":3,"G1+G2+G3":10,"G1+G2":12,"G2+G3":1,"keiner":1,"G2+G3+G4":1}; berechtigte {"G1":366,"G1+G3":4,"G1+G2":81,"G1+G4":19,"G1+G2+G3":28,"G2+G3+G4":2,"G1+G2+G4":14,"keiner":7,"G2+G3":4,"G2":2,"G1+G2+G3+G4":3,"G1+G3+G4":1}.
Anteil übernommener Besuche am gewählten Kind: Fehlaufgaben 0 [0; 0] (n 91), berechtigte 0 [0; 0] (n 531).

## Gültigkeit und Umgebung

Wiederholung: 20 von 20 gleich.
CPU-Modelle: AMD EPYC 9V45 96-Core Processor · Intel(R) Xeon(R) 6975P-C · AMD EPYC 9V74 80-Core Processor · AMD EPYC 7763 64-Core Processor · Intel(R) Xeon(R) 6973P-C · INTEL(R) XEON(R) PLATINUM 8573C · Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz. Runner-Abbilder: ubuntu24 20261129.29.1. Die Teile liefen nicht alle auf derselben Umgebung (berichtet, kein Ungültigkeitsgrund).
Zeit: Nachspielen im Mittel 20,8 s je Partie (622), KataGo 226,7 s je Bewertung (1244). Hochrechnung für den Hauptlauf (Annahme): 84,6 Runner-Stunden, mindestens 85 Teile für höchstens 60 Minuten je Teil.
