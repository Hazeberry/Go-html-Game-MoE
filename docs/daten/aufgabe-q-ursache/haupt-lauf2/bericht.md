# Ursache der Fehlaufgaben nach Q: Bericht

Vorabfestlegung: docs/aufgabe-q-ursache-vorabfestlegung.md. Modus: haupt, 125 Teile. Werkzeug-Commit `a47eeecc474c06da1ceb8a052460d960f0db9e54`, Messstand `ec417085a1f5f9ed5911099210384cfacdb950e5`.

## KEIN URTEIL

Der Lauf ist ungültig (§7):

- Regel 1: Kennung des Teils 4 fehlt
- Regel 1: Kennung des Teils 50 fehlt
- Regel 2: Seed 29600005: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600075: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600209: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600290: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600417: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600492: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600622: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600694: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600817: Datei fehlt (ab, roh oder prot)
- Regel 2: Seed 29600890: Datei fehlt (ab, roh oder prot)
- Regel 5: Wiederholung Seed 29600005 fehlt

Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.

## F1: KataGo an der Aufgabestellung (Komi 7,5, Gewinnwahrscheinlichkeit > 0,5)

| | Fehlaufgaben | berechtigte |
|---|---|---|
| Hauptwert: vorn | 60/90 = 66,7 % [55,9 %; 76,3 %] | 24/522 = 4,6 % [3,0 %; 6,8 %] |
| Nebenwert: scoreLead > 0 | 60/90 = 66,7 % [55,9 %; 76,3 %] | 25/522 = 4,8 % [3,1 %; 7,0 %] |
| beschreibend: vorn mit Komi 0 | 42/90 = 46,7 % [36,1 %; 57,5 %] | 22/522 = 4,2 % [2,7 %; 6,3 %] |
| Ausfälle (Grenze) | 1 (4) | 9 (26) |
| alle fehlenden vorn | 61/91 = 67,0 % [56,4 %; 76,5 %] | 33/531 = 6,2 % [4,3 %; 8,6 %] |
| alle fehlenden hinten | 60/91 = 65,9 % [55,3 %; 75,5 %] | 24/531 = 4,5 % [2,9 %; 6,7 %] |

Lesart je Annahme: ohne Ausfälle „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“, alle vorn „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“, alle hinten „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“.
Fisher (α 0,05): p 1,16e-40; 20 Verteilungen der Ausfälle, größter p 1,77e-36 (Fehlaufgaben vorn 0, berechtigte vorn 9).

scoreLead aus Sicht des Aufgebenden, Median [Quartile]:

| | Schwarz | Weiß | alle |
|---|---|---|---|
| Fehlaufgaben | 5,191 [-8,149; 13,326] (n 21) | 4,61 [-8,843; 17,785] (n 69) | 4,9 [-8,677; 17,444] (n 90) |
| berechtigte | -36,166 [-50,511; -24,264] (n 209) | -31,555 [-48,163; -17,297] (n 313) | -33,907 [-50,055; -19,32] (n 522) |

Mit Komi 7,5 vorn, mit Komi 0 hinten: Schwarz 0, Weiß 28. Berechtigte Aufgaben, die KataGo vorn sieht: 24.

Ausfälle: 29600005 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600075 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600209 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600290 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600417 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600492 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600622 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600694 (fehl): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600817 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung · 29600890 (ber): Komi 7,5: keine Bewertung; Komi 0: keine Bewertung

## F2: Gegenrechnung auf denselben Suchpfaden (Q′ > −0,95)

| Term | Fehlaufgaben | berechtigte | p (α 0,0125) | ΔQ Fehl. Median [Q] | ΔQ ber. Median [Q] | ΔQ alt/neu Fehl. | ΔQ alt/neu ber. |
|---|---|---|---|---|---|---|---|
| G1 ohne Gefangenensaldo | 87/90 = 96,7 % [90,6 %; 99,3 %] | 507/522 = 97,1 % [95,3 %; 98,4 %] | 0,7380 | 0,275 [0,181; 0,359] (n 90) | 0,256 [0,165; 0,381] (n 522) | 0,364 / 0,275 | 0,244 / 0,256 |
| G2 ohne deathTransfer | 30/90 = 33,3 % [23,7 %; 44,1 %] | 130/522 = 24,9 % [21,2 %; 28,8 %] | 0,1183 | 0,007 [0; 0,037] (n 90) | 0,004 [-0,001; 0,022] (n 522) | 0,009 / 0,007 | 0,008 / 0,004 |
| G3 Benson-Ausnahme | 13/90 = 14,4 % [7,9 %; 23,4 %] | 42/522 = 8,0 % [5,9 %; 10,7 %] | 0,0696 | 0 [0; 0,001] (n 90) | 0 [0; 0,001] (n 522) | 0 / 0 | 0 / 0 |
| G4 ohne Rollout | 10/90 = 11,1 % [5,5 %; 19,5 %] | 39/522 = 7,5 % [5,4 %; 10,1 %] | 0,2900 | 0,002 [-0,003; 0,006] (n 90) | 0 [-0,003; 0,006] (n 522) | -0,004 / 0,002 | -0,005 / 0 |

Je Farbe (hebt/n): G1 S 20/21·204/209, W 67/69·303/313; G2 S 8/21·49/209, W 22/69·81/313; G3 S 3/21·20/209, W 10/69·22/313; G4 S 3/21·14/209, W 7/69·25/313 (Fehlaufgaben·berechtigte).
ΔQ nach F1 (Median, KataGo vorn / Rest): G1 0,251 / 0,259; G2 0,005 / 0,004; G3 0 / 0; G4 0,001 / 0.
Kombinationen: Fehlaufgaben {"G1":56,"G1+G2+G3+G4":1,"G1+G2+G4":5,"G1+G4":3,"G1+G2+G3":10,"G1+G2":12,"G2+G3":1,"keiner":1,"G2+G3+G4":1}; berechtigte {"G1":361,"G1+G3":4,"G1+G2":77,"G1+G4":19,"G1+G2+G3":28,"G2+G3+G4":2,"G1+G2+G4":14,"keiner":7,"G2+G3":4,"G2":2,"G1+G2+G3+G4":3,"G1+G3+G4":1}.
Anteil übernommener Besuche am gewählten Kind: Fehlaufgaben 0 [0; 0] (n 90), berechtigte 0 [0; 0] (n 522).

## Gültigkeit und Umgebung

Wiederholung: 19 von 19 gleich.
CPU-Modelle: AMD EPYC 9V45 96-Core Processor · Intel(R) Xeon(R) 6975P-C · AMD EPYC 9V74 80-Core Processor · Intel(R) Xeon(R) 6973P-C · INTEL(R) XEON(R) PLATINUM 8573C · AMD EPYC 7763 64-Core Processor · Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz. Runner-Abbilder: ubuntu24 20261129.29.1. Die Teile liefen nicht alle auf derselben Umgebung (berichtet, kein Ungültigkeitsgrund).
Zeit: Nachspielen im Mittel 20,7 s je Partie (612), KataGo 226,1 s je Bewertung (1224). Hochrechnung für den Hauptlauf (Annahme): 84,3 Runner-Stunden, mindestens 85 Teile für höchstens 60 Minuten je Teil.
