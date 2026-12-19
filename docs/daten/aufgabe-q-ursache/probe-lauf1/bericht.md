# Ursache der Fehlaufgaben nach Q: Bericht

Vorabfestlegung: docs/aufgabe-q-ursache-vorabfestlegung.md. Modus: probe, 5 Teile. Werkzeug-Commit `a47eeecc474c06da1ceb8a052460d960f0db9e54`, Messstand `ec417085a1f5f9ed5911099210384cfacdb950e5`.

## Probe gültig

20 Fälle reproduziert, G0 exakt, Wiederholungen gleich; kein Urteil über die Hauptwerte.

## F1: KataGo an der Aufgabestellung (Komi 7,5, Gewinnwahrscheinlichkeit > 0,5)

| | Fehlaufgaben | berechtigte |
|---|---|---|
| Hauptwert: vorn | 5/5 = 100,0 % [47,8 %; 100,0 %] | 0/15 = 0,0 % [0,0 %; 21,8 %] |
| Nebenwert: scoreLead > 0 | 5/5 = 100,0 % [47,8 %; 100,0 %] | 0/15 = 0,0 % [0,0 %; 21,8 %] |
| beschreibend: vorn mit Komi 0 | 2/5 = 40,0 % [5,3 %; 85,3 %] | 0/15 = 0,0 % [0,0 %; 21,8 %] |
| Ausfälle (Grenze) | 0 (0) | 0 (0) |
| alle fehlenden vorn | 5/5 = 100,0 % [47,8 %; 100,0 %] | 0/15 = 0,0 % [0,0 %; 21,8 %] |
| alle fehlenden hinten | 5/5 = 100,0 % [47,8 %; 100,0 %] | 0/15 = 0,0 % [0,0 %; 21,8 %] |

Lesart je Annahme: ohne Ausfälle „nicht eingegrenzt“, alle vorn „nicht eingegrenzt“, alle hinten „nicht eingegrenzt“.
Fisher (α 0,05): p 6,45e-5.

scoreLead aus Sicht des Aufgebenden, Median [Quartile]:

| | Schwarz | Weiß | alle |
|---|---|---|---|
| Fehlaufgaben | – | 6,692 [4,626; 17,785] (n 5) | 6,692 [4,626; 17,785] (n 5) |
| berechtigte | -48,616 [-62,422; -37,883] (n 4) | -29,711 [-47,887; -20,312] (n 11) | -37,484 [-58,394; -24,485] (n 15) |

Mit Komi 7,5 vorn, mit Komi 0 hinten: Schwarz 0, Weiß 3. Berechtigte Aufgaben, die KataGo vorn sieht: 0.

## F2: Gegenrechnung auf denselben Suchpfaden (Q′ > −0,95)

| Term | Fehlaufgaben | berechtigte | p (α 0,0125) | ΔQ Fehl. Median [Q] | ΔQ ber. Median [Q] | ΔQ alt/neu Fehl. | ΔQ alt/neu ber. |
|---|---|---|---|---|---|---|---|
| G1 ohne Gefangenensaldo | 5/5 = 100,0 % [47,8 %; 100,0 %] | 14/15 = 93,3 % [68,1 %; 99,8 %] | 1,0000 | 0,178 [0,098; 0,217] (n 5) | 0,254 [0,121; 0,329] (n 15) | – / 0,178 | – / 0,254 |
| G2 ohne deathTransfer | 2/5 = 40,0 % [5,3 %; 85,3 %] | 6/15 = 40,0 % [16,3 %; 67,7 %] | 1,0000 | 0,032 [0,005; 0,053] (n 5) | 0,016 [0,001; 0,039] (n 15) | – / 0,032 | – / 0,016 |
| G3 Benson-Ausnahme | 1/5 = 20,0 % [0,5 %; 71,6 %] | 4/15 = 26,7 % [7,8 %; 55,1 %] | 1,0000 | 0,004 [0; 0,022] (n 5) | 0 [0; 0,018] (n 15) | – / 0,004 | – / 0 |
| G4 ohne Rollout | 2/5 = 40,0 % [5,3 %; 85,3 %] | 3/15 = 20,0 % [4,3 %; 48,1 %] | 0,5598 | 0,002 [0,001; 0,071] (n 5) | 0 [-0,002; 0,007] (n 15) | – / 0,002 | – / 0 |

Je Farbe (hebt/n): G1 S 0/0·4/4, W 5/5·10/11; G2 S 0/0·1/4, W 2/5·5/11; G3 S 0/0·1/4, W 1/5·3/11; G4 S 0/0·0/4, W 2/5·3/11 (Fehlaufgaben·berechtigte).
ΔQ nach F1 (Median, KataGo vorn / Rest): G1 0,178 / 0,254; G2 0,032 / 0,016; G3 0,004 / 0; G4 0,002 / 0.
Kombinationen: Fehlaufgaben {"G1":3,"G1+G2+G3+G4":1,"G1+G2+G4":1}; berechtigte {"G1":7,"G1+G3":1,"G1+G2":2,"G1+G4":1,"G1+G2+G3":2,"G2+G3+G4":1,"G1+G2+G4":1}.
Anteil übernommener Besuche am gewählten Kind: Fehlaufgaben 0 [0; 0] (n 5), berechtigte 0 [0; 0] (n 15).

## Gültigkeit und Umgebung

Wiederholung: 20 von 20 gleich.
CPU-Modelle: AMD EPYC 9V74 80-Core Processor · AMD EPYC 9V45 96-Core Processor · AMD EPYC 7763 64-Core Processor · Intel(R) Xeon(R) 6975P-C. Runner-Abbilder: ubuntu24 20261129.29.1. Die Teile liefen nicht alle auf derselben Umgebung (berichtet, kein Ungültigkeitsgrund).
Zeit: Nachspielen im Mittel 21,7 s je Partie (20), KataGo 221,7 s je Bewertung (40). Hochrechnung für den Hauptlauf (Annahme): 83 Runner-Stunden, mindestens 83 Teile für höchstens 60 Minuten je Teil.
