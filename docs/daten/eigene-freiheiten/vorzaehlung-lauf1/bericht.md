<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Vorzählung zu den eigenen Freiheiten

- Vorabfestlegung: `docs/eigene-freiheiten-vorabfestlegung.md`, §8 und Nachtrag 1
- Commit `7b1a1244bd842601c6d7e6d051698cf38514f3e9`, gespeicherte Werte vom Stand `910135b3e7acdc0dfc7849c7929c75c5f6f1601a`
- **Gültig**

Archivrechnung ohne neue Rollouts und ohne KataGo. Sie klärt, ob und in welchem Umfang gemessen wird. Die drei Fragen der Messung beantwortet sie nicht, und ein Go ist sie auch nicht.

- **Anlass (Nachtrag 1):** D₂₀₀ mit „ersetzt“ ist +4,4 [+1,3; +7,3] Prozentpunkte. Der Schätzwert liegt über null, der Anlass für die Messung bleibt.
- **Umfang (§8), falls gemessen wird:** 73 von 158 Entscheidungen bei Zeitpunkt 200 enthalten beide Paararten. Bei 1 200 Partien sind rund 554 zu erwarten. Der Umfang bleibt bei 1 200.

## 1. Zugarten bei Zeitpunkt 200

158 Entscheidungen, davon 146 mit mindestens einem Paar. Wie oft der verbindende Zug nach KataGo der bessere ist, wurde absichtlich nicht gezählt.

| Art des Zugs | Kandidaten | Anteil |
| --- | ---: | ---: |
| verbindend | 145 | 11,5 % |
| angeschlossen | 366 | 29,0 % |
| lose | 753 | 59,6 % |

| Art des Paars | Paare | Anteil |
| --- | ---: | ---: |
| verbindend gegen angeschlossen | 150 | 6,4 % |
| verbindend gegen lose | 289 | 12,3 % |
| angeschlossen gegen lose | 832 | 35,5 % |
| gleiche Art | 1 075 | 45,8 % |

| Entscheidungen mit mindestens einem Paar | Zahl | Anteil an 158 | erwartet bei 1 200 Partien |
| --- | ---: | ---: | ---: |
| aus V: genau ein Zug verbindet | 77 | 48,7 % | – |
| aus R: alle anderen | 142 | 89,9 % | – |
| **aus V und aus R, für Frage 3** | 73 | 46,2 % | 554 |
| verbindend gegen angeschlossen und gleiche Art, für K_verb | 51 | 32,3 % | 387 |
| angeschlossen gegen lose und gleiche Art, für K_lose | 119 | 75,3 % | 904 |

Für K_verb und K_lose gibt es keine eigene Grenze. In der Messung gelten sie ab 100 gemeinsamen Entscheidungen als geprüft (§4).

## 2. Zeile C3 aus §1, neu gerechnet

**Keine Bestätigung:** Dieselben Daten haben die Frage aufgeworfen. Differenzen in Prozentpunkten, mit 95-%-Intervall aus 10 000 Ziehungen über 1 509 Gruppen.

|  | Entscheidungen | heute, in % | **D: ersetzt − heute** | verschoben − heute | weggelassen − heute, wie in §1 | weggelassen − verschoben |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| gesamt | 618 | 52,6 [50,8; 54,4] | **−0,0 [−1,8; +1,7]** | −0,2 [−0,7; +0,4] | −0,2 [−1,8; +1,5] | −0,0 [−1,7; +1,6] |
| Zeitpunkt 80 | 159 | 56,2 [52,6; 59,8] | **−2,9 [−7,1; +1,2]** | −0,2 [−1,1; +0,6] | −3,5 [−7,7; +0,7] | −3,2 [−7,4; +0,9] |
| Zeitpunkt 120 | 158 | 50,2 [46,7; 53,7] | **−0,6 [−4,0; +2,8]** | −0,5 [−1,5; +0,4] | −0,0 [−3,4; +3,4] | +0,5 [−2,9; +3,9] |
| Zeitpunkt 160 | 155 | 53,2 [50,2; 56,2] | **−0,7 [−3,5; +2,1]** | −0,3 [−1,6; +0,9] | −1,1 [−4,0; +1,8] | −0,8 [−3,3; +1,8] |
| Zeitpunkt 200 | 146 | 50,6 [46,3; 54,8] | **+4,4 [+1,3; +7,3]** | +0,4 [−1,1; +2,0] | +4,2 [+0,9; +7,2] | +3,7 [+0,5; +6,7] |

Mittleres Q als Maß für das Niveau:

|  | heute | ersetzt | verschoben | weggelassen |
| --- | ---: | ---: | ---: | ---: |
| gesamt | +0,07 | +0,07 | −0,85 | −0,85 |
| Zeitpunkt 80 | +0,05 | +0,05 | −0,87 | −0,87 |
| Zeitpunkt 120 | +0,08 | +0,08 | −0,87 | −0,87 |
| Zeitpunkt 160 | +0,11 | +0,11 | −0,88 | −0,88 |
| Zeitpunkt 200 | +0,02 | +0,02 | −0,78 | −0,79 |

## 3. Genauigkeit der geplanten Messung

|  | gesamt | Zeitpunkt 80 | Zeitpunkt 120 | Zeitpunkt 160 | Zeitpunkt 200 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Streuung von D je Entscheidung, Prozentpunkte | 21,5 | 26,7 | 21,9 | 17,5 | 17,6 |

| halbes Intervall, Prozentpunkte | in §7 angenommen | mit dieser Streuung |
| --- | ---: | ---: |
| Frage 1 | 1,1 | 1,0 |
| Frage 2, 97,5 % | 2,0 | 1,9 |
| Sicherheitskriterium | 1,0 | 1,0 |

Gerechnet wie in §7, ohne Abhängigkeiten innerhalb der neuen Gruppen. Die Streuung für Frage 3 bleibt eine Annahme, weil K hier absichtlich nicht gerechnet wurde.
