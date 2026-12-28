<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Messung zu den eigenen Freiheiten

- Vorabfestlegung: `docs/eigene-freiheiten-vorabfestlegung.md`
- Commit `60678b1553a6706e83d7ab4a9babfd3f9babf66d`, Engine vom Stand `910135b3e7acdc0dfc7849c7929c75c5f6f1601a`
- **Gültig**

## Ergebnis

D ist die Trefferquote mit „ersetzt“ minus die mit „heute“, in Prozentpunkten und in C3 (64 Rollouts).

| Frage | Größe | Entscheidungen | Wert und Intervall | Lesart |
| --- | --- | --- | --- | --- |
| 1: Ordnet der Bewerter bei Zug 200 besser, wenn eigene Freiheiten nichts mehr unterscheiden? | D₂₀₀ | 1 084 | +2,5 [+1,4; +3,6], 95 % | **trifft zu, Größe offen** |
| 2: Ist das bei Zug 200 anders als früher? | D₂₀₀ minus Mittel aus D₈₀, D₁₂₀, D₁₆₀ | 395 / 399 / 391 / 1 084 | +2,6 [+0,7; +4,5], 97,5 % | **trifft zu, Größe offen** |
| 3: Liegt es an Verbindungszügen? | K | 662 | −6,1 [−9,0; −3,3], 97,5 % | **trifft nicht zu** |
| 3, Zusatzbedingung | D_V an denselben Entscheidungen | 662 | −3,3 [−6,0; −0,6], 97,5 % | muss für „trifft zu“ über null liegen |
| Sicherheitskriterium | D_ges | 395 / 399 / 391 / 1 084 | +0,6 [−0,4; +1,5], 95 % | **erfüllt** |

**Was daraus folgt (§5):**

| Ergebnis | Folge |
| --- | --- |
| 1 trifft zu, 3 nicht oder offen | Es gibt eine Wirkung bei Zug 200, aber die Erklärung über Verbindungen ist nicht belegt. Eine Korrektur wird damit nicht begründet. |

**In keinem Fall** folgt daraus, die eigenen Freiheiten im Spiel abzuschalten.

## C3: nach 64 Rollouts

| Zeitpunkt | 80 | 120 | 160 | 200 |
| --- | ---: | ---: | ---: | ---: |
| Entscheidungen mit Paar | 395 | 399 | 391 | 1 084 |
| Paare | 6 363 | 7 472 | 7 587 | 17 139 |
| Trefferquote heute, in % | 56,7 [54,3; 59,2] | 54,6 [52,5; 56,7] | 52,0 [50,0; 54,1] | 50,2 [48,7; 51,7] |
| **D: ersetzt − heute** | **−1,3 [−3,8; +1,2]** | **−0,4 [−2,5; +1,6]** | **+1,4 [−0,3; +3,1]** | **+2,5 [+1,4; +3,6]** |
| verschoben − heute | +0,3 [−0,3; +0,9] | −0,1 [−0,7; +0,4] | −0,1 [−0,9; +0,7] | +0,6 [+0,0; +1,2] |
| weggelassen − heute | −1,2 [−3,8; +1,3] | −0,2 [−2,3; +1,9] | +1,3 [−0,5; +3,1] | +2,8 [+1,6; +4,0] |
| weggelassen − verschoben | −1,5 [−4,1; +1,0] | −0,1 [−2,1; +1,9] | +1,4 [−0,3; +3,1] | +2,2 [+1,1; +3,3] |
| einmal gezählt − heute | −1,3 [−2,9; +0,4] | −4,4 [−6,0; −2,8] | −2,9 [−4,1; −1,6] | −1,2 [−2,0; −0,3] |
| eigene Freiheiten allein, in % | 49,7 [47,2; 52,2] | 48,9 [46,7; 51,1] | 47,1 [45,0; 49,2] | 45,3 [43,7; 46,8] |

Mittleres Q als Maß für das Niveau:

| Zeitpunkt | 80 | 120 | 160 | 200 |
| --- | ---: | ---: | ---: | ---: |
| heute | +0,007 | +0,061 | +0,096 | +0,043 |
| ersetzt | +0,007 | +0,061 | +0,097 | +0,044 |
| verschoben | −0,866 | −0,896 | −0,860 | −0,794 |
| weggelassen | −0,866 | −0,897 | −0,862 | −0,796 |
| einmal gezählt | +0,002 | +0,041 | +0,075 | +0,023 |

D₂₀₀ minus Mittel der drei früheren: +2,6 [+0,7; +4,5] (97,5 %). D_ges: +0,6 [−0,4; +1,5] (95 %).

**Innerhalb derselben Entscheidung, Zug 200** (97,5 %)

| Vergleich | gemeinsame Entscheidungen | Unterschied | D der ersten Gruppe |
| --- | ---: | ---: | ---: |
| K: verbindend (V) gegen Rest (R) | 662 | −6,1 [−9,0; −3,3] | −3,3 [−6,0; −0,6] |
| K_verb: verbindend gegen angeschlossen, Gegenstück gleiche Art | 476 | −3,6 [−7,3; +0,0] | −3,1 [−6,5; +0,3] |
| K_lose: angeschlossen gegen lose, Gegenstück gleiche Art | 872 | +2,0 [−0,4; +4,5] | +3,0 [+0,8; +5,1] |
| K mit „einmal gezählt“ | 662 | −2,7 [−5,0; −0,4] | −3,1 [−5,0; −1,2] |

**Woraus D₂₀₀ besteht:** Beiträge über alle Paare der Entscheidung, sie ergeben zusammen D₂₀₀

| Art des Paars | Beitrag |
| --- | ---: |
| verbindend gegen angeschlossen | −0,1 [−0,4; +0,1] |
| verbindend gegen lose | +0,3 [−0,3; +0,9] |
| angeschlossen gegen lose | +1,6 [+0,9; +2,2] |
| gleiche Art | +0,8 [+0,3; +1,3] |

**D über alle Entscheidungen mit einem solchen Paar, Zug 200**

| Paare | Entscheidungen | D |
| --- | ---: | ---: |
| V: genau ein Zug verbindet | 685 | −2,5 [−4,8; −0,1] |
| R: alle anderen | 1 061 | +3,0 [+1,9; +4,1] |
| V⁺: der verbindende Zug ist nach KataGo der bessere | 376 | +22,1 [+19,0; +25,3] |
| V⁻: er ist der schlechtere | 569 | −17,2 [−19,6; −14,9] |

Ein Plus bei V⁺ ist kein Beleg: „ersetzt“ hebt verbindende Züge meist an, die guten wie die schlechten (§4).

**D nach Herkunft und Farbe**

|  | 80 | 120 | 160 | 200 |
| --- | ---: | ---: | ---: | ---: |
| Selbstspiel | −0,4 [−3,9; +3,3], 197 Fälle | +1,0 [−2,1; +4,1], 200 Fälle | +1,1 [−1,3; +3,6], 197 Fälle | +2,6 [+1,1; +4,1], 569 Fälle |
| gegen GNU Go | −1,8 [−6,9; +3,0], 99 Fälle | −0,4 [−4,3; +3,6], 99 Fälle | +3,0 [−0,6; +6,7], 95 Fälle | +5,0 [+2,5; +7,7], 229 Fälle |
| gegen Fuego | −2,5 [−7,7; +2,5], 99 Fälle | −3,3 [−7,0; +0,3], 100 Fälle | +0,4 [−2,7; +3,5], 99 Fälle | +0,4 [−1,8; +2,5], 286 Fälle |
| Schwarz am Zug | −3,6 [−7,0; −0,2], 196 Fälle | −0,5 [−3,3; +2,5], 199 Fälle | +1,0 [−1,6; +3,7], 192 Fälle | +3,0 [+1,4; +4,6], 527 Fälle |
| Weiß am Zug | +1,0 [−2,6; +4,6], 199 Fälle | −0,4 [−3,3; +2,5], 200 Fälle | +1,8 [−0,5; +4,1], 199 Fälle | +2,0 [+0,6; +3,5], 557 Fälle |

## B: direkt nach dem Zug, nur beschreibend

Hier ordnen „ersetzt“ und „weggelassen“ gleich, ebenso „verschoben“ und „heute“.

| Zeitpunkt | 80 | 120 | 160 | 200 |
| --- | ---: | ---: | ---: | ---: |
| Entscheidungen mit Paar | 395 | 399 | 391 | 1 084 |
| Paare | 6 363 | 7 472 | 7 587 | 17 139 |
| Trefferquote heute, in % | 53,4 [51,4; 55,4] | 51,3 [49,5; 53,1] | 48,1 [46,2; 50,1] | 46,7 [45,3; 48,2] |
| **D: ersetzt − heute** | **+1,7 [−1,7; +4,9]** | **+2,5 [−0,2; +5,2]** | **+6,6 [+3,8; +9,2]** | **+8,2 [+6,3; +10,1]** |
| verschoben − heute | +0,0 [+0,0; +0,0] | +0,0 [+0,0; +0,0] | +0,0 [+0,0; +0,0] | +0,0 [+0,0; +0,0] |
| weggelassen − heute | +1,7 [−1,7; +4,9] | +2,5 [−0,2; +5,2] | +6,6 [+3,8; +9,2] | +8,2 [+6,3; +10,1] |
| weggelassen − verschoben | +1,7 [−1,7; +4,9] | +2,5 [−0,2; +5,2] | +6,6 [+3,8; +9,2] | +8,2 [+6,3; +10,1] |
| einmal gezählt − heute | −0,6 [−2,0; +0,9] | −3,4 [−4,8; −2,1] | −1,7 [−3,0; −0,5] | −3,0 [−3,8; −2,3] |
| eigene Freiheiten allein, in % | 49,8 [47,4; 52,2] | 48,3 [46,3; 50,4] | 47,2 [45,1; 49,3] | 45,6 [44,0; 47,1] |

Mittleres Q als Maß für das Niveau:

| Zeitpunkt | 80 | 120 | 160 | 200 |
| --- | ---: | ---: | ---: | ---: |
| heute | +0,043 | +0,104 | +0,153 | +0,111 |
| ersetzt | +0,043 | +0,104 | +0,153 | +0,111 |
| verschoben | −0,634 | −0,745 | −0,732 | −0,686 |
| weggelassen | −0,635 | −0,746 | −0,732 | −0,686 |
| einmal gezählt | +0,039 | +0,092 | +0,137 | +0,095 |

D₂₀₀ minus Mittel der drei früheren: +4,6 [+1,9; +7,5] (97,5 %). D_ges: +4,7 [+3,3; +6,2] (95 %).

**Innerhalb derselben Entscheidung, Zug 200** (97,5 %)

| Vergleich | gemeinsame Entscheidungen | Unterschied | D der ersten Gruppe |
| --- | ---: | ---: | ---: |
| K: verbindend (V) gegen Rest (R) | 662 | −11,0 [−14,9; −7,0] | −3,4 [−6,8; +0,2] |
| K_verb: verbindend gegen angeschlossen, Gegenstück gleiche Art | 476 | −6,1 [−10,7; −1,7] | −1,7 [−5,6; +2,2] |
| K_lose: angeschlossen gegen lose, Gegenstück gleiche Art | 872 | −0,7 [−4,7; +3,2] | +5,5 [+1,7; +9,3] |
| K mit „einmal gezählt“ | 662 | +2,6 [+0,8; +4,4] | −0,8 [−1,8; +0,2] |

**Woraus D₂₀₀ besteht:** Beiträge über alle Paare der Entscheidung, sie ergeben zusammen D₂₀₀

| Art des Paars | Beitrag |
| --- | ---: |
| verbindend gegen angeschlossen | −0,0 [−0,3; +0,3] |
| verbindend gegen lose | +0,9 [+0,2; +1,7] |
| angeschlossen gegen lose | +4,2 [+2,9; +5,5] |
| gleiche Art | +3,1 [+2,2; +4,0] |

**D über alle Entscheidungen mit einem solchen Paar, Zug 200**

| Paare | Entscheidungen | D |
| --- | ---: | ---: |
| V: genau ein Zug verbindet | 685 | −2,0 [−5,1; +1,1] |
| R: alle anderen | 1 061 | +9,1 [+7,0; +11,1] |
| V⁺: der verbindende Zug ist nach KataGo der bessere | 376 | +47,1 [+43,7; +50,6] |
| V⁻: er ist der schlechtere | 569 | −31,4 [−33,9; −28,8] |

Ein Plus bei V⁺ ist kein Beleg: „ersetzt“ hebt verbindende Züge meist an, die guten wie die schlechten (§4).

**D nach Herkunft und Farbe**

|  | 80 | 120 | 160 | 200 |
| --- | ---: | ---: | ---: | ---: |
| Selbstspiel | +1,2 [−3,5; +6,0], 197 Fälle | +3,3 [−0,5; +7,1], 200 Fälle | +7,2 [+3,7; +10,6], 197 Fälle | +7,8 [+5,3; +10,5], 569 Fälle |
| gegen GNU Go | +4,4 [−2,3; +10,8], 99 Fälle | +3,4 [−2,3; +9,3], 99 Fälle | +11,5 [+5,0; +18,0], 95 Fälle | +15,4 [+11,5; +19,4], 229 Fälle |
| gegen Fuego | −0,1 [−6,8; +6,2], 99 Fälle | +0,0 [−4,9; +4,8], 100 Fälle | +0,7 [−4,6; +5,8], 99 Fälle | +3,2 [−0,9; +7,3], 286 Fälle |
| Schwarz am Zug | +0,8 [−3,5; +5,2], 196 Fälle | +1,5 [−2,2; +5,2], 199 Fälle | +5,6 [+1,6; +9,7], 192 Fälle | +8,3 [+5,6; +11,1], 527 Fälle |
| Weiß am Zug | +2,5 [−2,2; +7,1], 199 Fälle | +3,6 [−0,3; +7,4], 200 Fälle | +7,5 [+3,9; +11,1], 199 Fälle | +8,1 [+5,5; +10,8], 557 Fälle |

## Zugarten bei Zug 200

| Art des Zugs | Kandidaten | Anteil |
| --- | ---: | ---: |
| verbindend | 1 251 | 13,0 % |
| angeschlossen | 2 679 | 27,9 % |
| lose | 5 670 | 59,1 % |

| Art des Paars | Paare | Anteil |
| --- | ---: | ---: |
| verbindend gegen angeschlossen | 1 383 | 8,1 % |
| verbindend gegen lose | 2 544 | 14,8 % |
| angeschlossen gegen lose | 5 618 | 32,8 % |
| gleiche Art | 7 594 | 44,3 % |

| Entscheidungen mit mindestens einem Paar | Zahl | Anteil an 1 200 |
| --- | ---: | ---: |
| aus V | 685 | 57,1 % |
| aus R | 1 061 | 88,4 % |
| aus V und aus R, für Frage 3 | 662 | 55,2 % |
| aus beiden Gruppen für K_verb | 476 | 39,7 % |
| aus beiden Gruppen für K_lose | 872 | 72,7 % |

In 1 551 von 3 927 Paaren aus V ist der verbindende Zug nach KataGo der bessere (39,5 %).

## Umfang und Ausfälle

- 600 Partien Selbstspiel, 300 Partien gegen GNU Go, 300 Partien gegen Fuego. GNU Go wurde 0-mal nach einem Absturz neu gestartet und stürzte 0-mal an derselben Stelle wieder ab, geduldet sind höchstens 2.
- 2 400 Entscheidungen geplant, 2 ausgefallen, 2 398 benutzt, davon 2 269 mit mindestens einem Paar.
- Ausgefallen, Stellung kam schon in B oder C1 vor: 2 (s29900309-80, g24400034-80)
- 19 184 Urteile von KataGo, 0 abgelehnt. 20 wiederholte Urteile weichen im Mittel um 0,09 Punkte ab.
- Gegenprobe mit der unveränderten Engine: an 100 von 100 gelosten Stellungen Zug, Q, Wurzelliste und alle Rollouts gleich. Farbtausch: an 100 von 100 gelosten Stellungen alle Bretter geprüft.
- 10 000 Ziehungen über ganze Gruppen: 511 Selbstspiel, 142 GNU Go, 149 Fuego.
