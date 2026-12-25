<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zugpaar-Diagnose

- Vorabfestlegung: `docs/zugpaare-diagnose-vorabfestlegung.md`
- Commit `41e8576d98be26a42159fe7ee13778400d246441`, Bewerter und Suche am Stand `910135b3e7acdc0dfc7849c7929c75c5f6f1601a`
- **Gültig**

**Explorativ.** Dieselben Daten haben die Frage aufgeworfen. „Trifft zu“ ist keine Bestätigung, „offen“ heißt nicht „kein Effekt“. Bei 21 Einzelaussagen ohne Korrektur ist mit einem Zufallstreffer zu rechnen.

636 Entscheidungen aus B, davon 618 mit Paar; 1 913 Ausgangsstellungen; 2 461 Entscheidungen in 5a. 10 000 Ziehungen aus 1 509 Gruppen. An 20 wiederholten Urteilen weicht KataGo im Mittel um 0,05 Punkte von sich selbst ab.

In den Tabellen steht hinter jedem Wert das 95-%-Intervall und die Zahl der ungültigen Ziehungen. Quoten in Prozent, Differenzen in Prozentpunkten.

## Aussagen

| Nr. | Aussage | Lesart | Zusatz |
| --- | --- | --- | --- |
| 1a B | Der Bewerter erkennt große Unterschiede besser als kleine (B) | offen | – |
| 1a C3 | Der Bewerter erkennt große Unterschiede besser als kleine (C3) | offen | – |
| 1b B | Er ordnet Züge schlechter als Stellungen mit gleich großem Unterschied | trifft zu | – |
| 2a C3 | Von 16 auf 64 Rollouts wächst die Trefferquote um mindestens 2 Prozentpunkte | trifft nicht zu | Zuwachs belegt, aber kleiner als die Mindestwirkung |
| 2b C3 | Von 128 auf 512 Rollouts wächst sie um mindestens 2 Prozentpunkte | trifft nicht zu | kein Zuwachs belegt, Mindestwirkung ausgeschlossen |
| 3 B Gefangene | Der Teil „Gefangene“ zieht in die falsche Richtung (B) | offen | nur 93 entscheidbare Fälle |
| 3 B Steine | Der Teil „Steine“ zieht in die falsche Richtung (B) | offen | nur 93 entscheidbare Fälle |
| 3 B eigene Freiheiten | Der Teil „eigene Freiheiten“ zieht in die falsche Richtung (B) | offen | – |
| 3 B gegnerische Freiheiten | Der Teil „gegnerische Freiheiten“ zieht in die falsche Richtung (B) | trifft nicht zu | – |
| 3 B Übertragung | Der Teil „Übertragung“ zieht in die falsche Richtung (B) | offen | – |
| 3 B Benson | Der Teil „Benson“ zieht in die falsche Richtung (B) | offen | nur 0 entscheidbare Fälle |
| 3 C3 Gefangene | Der Teil „Gefangene“ zieht in die falsche Richtung (C3) | offen | – |
| 3 C3 Steine | Der Teil „Steine“ zieht in die falsche Richtung (C3) | trifft nicht zu | – |
| 3 C3 eigene Freiheiten | Der Teil „eigene Freiheiten“ zieht in die falsche Richtung (C3) | offen | – |
| 3 C3 gegnerische Freiheiten | Der Teil „gegnerische Freiheiten“ zieht in die falsche Richtung (C3) | trifft nicht zu | – |
| 3 C3 Übertragung | Der Teil „Übertragung“ zieht in die falsche Richtung (C3) | offen | – |
| 3 C3 Benson | Der Teil „Benson“ zieht in die falsche Richtung (C3) | offen | nur 36 entscheidbare Fälle |
| 4 B | Der Bewerter ordnet anders, als es die drei geprüften Nachahmer erklären (B) | trifft zu | gleichgerichtet |
| 4 C3 | Der Bewerter ordnet anders, als es die drei geprüften Nachahmer erklären (C3) | trifft zu | gleichgerichtet |
| 5a | **Hauptfrage:** Weicht die Suche vom Favoriten ab, wird der Zug besser | offen | – |
| 5b | Dreht die Suche ein Paar um, wird die Reihenfolge besser | offen | – |

**Grundmaß:** heute in B 50,5 [48,9; 52,1], ungültig 0; heute in C3 52,6 [50,8; 54,4], ungültig 0; Startgewicht 62,3 [60,3; 64,2], ungültig 0.

## Frage 1: Größe des Unterschieds

| Punkte, B | Paare | Entscheidungen | heute | Startgewicht |
| --- | ---: | ---: | ---: | ---: |
| 2 bis unter 5 | 5128 | 599 | 50,4 [48,6; 52,1], ungültig 0 | 58,4 [56,1; 60,6], ungültig 0 |
| 5 bis unter 10 | 3374 | 500 | 50,8 [48,5; 53,1], ungültig 0 | 61,8 [59,1; 64,4], ungültig 0 |
| 10 bis unter 20 | 1737 | 302 | 50,3 [46,7; 54,0], ungültig 0 | 65,0 [61,0; 68,9], ungültig 0 |
| ab 20 | 418 | 83 | 54,5 [47,6; 61,4], ungültig 0 | 74,7 [67,1; 81,7], ungültig 0 |
| ab 10 | 2155 | 313 | 50,9 [47,4; 54,4], ungültig 0 | 66,5 [62,6; 70,3], ungültig 0 |

Differenz „ab 10“ minus „2 bis unter 5“ in B: +0,6 [−3,2; +4,4], ungültig 0.

| Punkte, C3 | Paare | Entscheidungen | heute | Startgewicht |
| --- | ---: | ---: | ---: | ---: |
| 2 bis unter 5 | 5128 | 599 | 53,0 [51,0; 55,1], ungültig 0 | 58,4 [56,1; 60,6], ungültig 0 |
| 5 bis unter 10 | 3374 | 500 | 51,7 [49,0; 54,3], ungültig 0 | 61,8 [59,1; 64,4], ungültig 0 |
| 10 bis unter 20 | 1737 | 302 | 48,3 [44,4; 52,3], ungültig 0 | 65,0 [61,0; 68,9], ungültig 0 |
| ab 20 | 418 | 83 | 55,4 [47,2; 63,4], ungültig 0 | 74,7 [67,1; 81,7], ungültig 0 |
| ab 10 | 2155 | 313 | 49,4 [45,6; 53,2], ungültig 0 | 66,5 [62,6; 70,3], ungültig 0 |

Differenz „ab 10“ minus „2 bis unter 5“ in C3: −3,7 [−7,7; +0,5], ungültig 0.

**Zugpaare gegen Stellungspaare** (B, Zeitpunkte 120, 160 und 200, sechs Teilwerte gleich gewichtet)

| Punkte | Zugpaare | Stellungspaare | Differenz | mittlerer Unterschied Züge / Stellungen |
| --- | ---: | ---: | ---: | ---: |
| 2 bis unter 5 | 50,3 [48,3; 52,4], ungültig 0 | 52,3 [47,1; 57,7], ungültig 0 | −2,0 [−7,7; +3,5], ungültig 0 | 3,3 / 3,5 |
| 5 bis unter 10 | 48,6 [46,0; 51,2], ungültig 0 | 51,7 [47,6; 55,9], ungültig 0 | −3,1 [−8,0; +1,6], ungültig 0 | 7,0 / 7,5 |
| 10 bis unter 20 | 48,9 [44,8; 53,1], ungültig 0 | 54,7 [51,5; 57,9], ungültig 0 | −5,8 [−11,0; −0,5], ungültig 0 | 13,0 / 14,9 |
| ab 20 | ein Teilwert zu dünn | – | – | – |
| ab 10 | 49,8 [45,8; 53,8], ungültig 0 | 68,9 [66,6; 71,0], ungültig 0 | −19,1 [−23,6; −14,6], ungültig 0 | 15,0 / 49,8 |

<details><summary>Die sechs Teilwerte</summary>

| Punkte | Teilwert | Entscheidungen | Zugpaare | Stellungen | Stellungspaare |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2 bis unter 5 | Selbstspiel 120 | 79 | 53,0 [49,2; 56,9], ungültig 0 | 243 | 49,7 [44,1; 55,2], ungültig 0 |
| 2 bis unter 5 | Selbstspiel 160 | 74 | 52,1 [47,5; 56,8], ungültig 0 | 246 | 51,6 [45,1; 57,9], ungültig 0 |
| 2 bis unter 5 | Selbstspiel 200 | 74 | 40,8 [35,8; 45,9], ungültig 0 | 244 | 49,9 [43,8; 56,0], ungültig 0 |
| 2 bis unter 5 | Archiv 120 | 75 | 52,6 [48,0; 57,1], ungültig 0 | 95 | 48,0 [31,1; 65,0], ungültig 0 |
| 2 bis unter 5 | Archiv 160 | 72 | 54,7 [50,0; 59,3], ungültig 0 | 89 | 59,8 [40,7; 78,3], ungültig 0 |
| 2 bis unter 5 | Archiv 200 | 68 | 48,5 [42,3; 54,6], ungültig 0 | 80 | 55,1 [35,6; 75,0], ungültig 0 |
| 5 bis unter 10 | Selbstspiel 120 | 68 | 48,6 [43,0; 54,3], ungültig 0 | 249 | 51,8 [46,9; 56,4], ungültig 0 |
| 5 bis unter 10 | Selbstspiel 160 | 71 | 47,8 [42,1; 53,4], ungültig 0 | 253 | 52,6 [47,7; 57,5], ungültig 0 |
| 5 bis unter 10 | Selbstspiel 200 | 52 | 46,7 [38,9; 54,6], ungültig 0 | 251 | 52,0 [46,8; 57,1], ungültig 0 |
| 5 bis unter 10 | Archiv 120 | 72 | 51,4 [44,7; 57,9], ungültig 0 | 107 | 47,1 [33,8; 60,1], ungültig 0 |
| 5 bis unter 10 | Archiv 160 | 64 | 51,4 [45,0; 57,8], ungültig 0 | 109 | 52,0 [37,9; 65,8], ungültig 0 |
| 5 bis unter 10 | Archiv 200 | 45 | 45,6 [38,1; 53,2], ungültig 0 | 105 | 54,8 [38,9; 70,2], ungültig 0 |
| 10 bis unter 20 | Selbstspiel 120 | 43 | 37,1 [27,8; 46,6], ungültig 0 | 254 | 59,6 [55,7; 63,6], ungültig 0 |
| 10 bis unter 20 | Selbstspiel 160 | 47 | 51,6 [43,8; 59,4], ungültig 0 | 255 | 54,6 [51,0; 58,2], ungültig 0 |
| 10 bis unter 20 | Selbstspiel 200 | 29 | 47,1 [36,9; 57,0], ungültig 0 | 250 | 52,9 [48,6; 57,1], ungültig 0 |
| 10 bis unter 20 | Archiv 120 | 46 | 56,3 [46,9; 66,0], ungültig 0 | 120 | 56,2 [46,3; 65,9], ungültig 0 |
| 10 bis unter 20 | Archiv 160 | 47 | 49,8 [40,8; 58,6], ungültig 0 | 122 | 52,6 [41,5; 63,5], ungültig 0 |
| 10 bis unter 20 | Archiv 200 | 27 | 51,5 [38,3; 64,7], ungültig 0 | 120 | 52,3 [41,5; 63,0], ungültig 0 |
| ab 20 | Selbstspiel 120 | 7 | 41,7 [15,0; 66,7], ungültig 5 | 256 | 73,7 [68,6; 78,3], ungültig 0 |
| ab 20 | Selbstspiel 160 | 24 | 59,0 [47,2; 70,2], ungültig 0 | 256 | 64,6 [59,3; 69,8], ungültig 0 |
| ab 20 | Selbstspiel 200 | 14 | 60,1 [46,5; 73,8], ungültig 0 | 256 | 67,8 [62,2; 73,0], ungültig 0 |
| ab 20 | Archiv 120 | 9 | 51,0 [18,7; 80,0], ungültig 1 | 127 | 76,0 [68,8; 82,3], ungültig 0 |
| ab 20 | Archiv 160 | 17 | 50,8 [35,6; 66,1], ungültig 0 | 128 | 71,8 [63,8; 79,1], ungültig 0 |
| ab 20 | Archiv 200 | 8 | 66,7 [40,0; 90,3], ungültig 4 | 127 | 76,1 [69,3; 82,4], ungültig 0 |
| ab 10 | Selbstspiel 120 | 44 | 37,8 [28,6; 47,1], ungültig 0 | 256 | 70,9 [66,4; 75,1], ungültig 0 |
| ab 10 | Selbstspiel 160 | 50 | 53,9 [46,6; 61,2], ungültig 0 | 256 | 62,8 [58,2; 67,5], ungültig 0 |
| ab 10 | Selbstspiel 200 | 33 | 47,9 [38,4; 57,4], ungültig 0 | 256 | 65,3 [60,3; 70,0], ungültig 0 |
| ab 10 | Archiv 120 | 46 | 56,1 [46,6; 65,9], ungültig 0 | 127 | 72,4 [65,8; 78,2], ungültig 0 |
| ab 10 | Archiv 160 | 48 | 51,0 [42,4; 59,3], ungültig 0 | 128 | 68,8 [61,3; 75,7], ungültig 0 |
| ab 10 | Archiv 200 | 28 | 52,1 [39,2; 64,9], ungültig 0 | 127 | 73,1 [66,8; 79,1], ungültig 0 |

</details>

## Frage 2: Zahl der Rollouts (C3)

| Rollouts | Trefferquote |
| --- | ---: |
| 1 | 50,8 [50,4; 51,3], ungültig 0 |
| 2 | 51,1 [50,6; 51,6], ungültig 0 |
| 4 | 51,5 [50,8; 52,1], ungültig 0 |
| 8 | 51,8 [50,9; 52,6], ungültig 0 |
| 16 | 52,2 [51,2; 53,3], ungültig 0 |
| 32 | 52,6 [51,4; 53,8], ungültig 0 |
| 64 | 52,9 [51,5; 54,2], ungültig 0 |
| 128 | 53,2 [51,7; 54,7], ungültig 0 |
| 256 | 53,3 [51,6; 55,0], ungültig 0 |
| 512 | 53,6 [51,8; 55,4], ungültig 0 |

| Bereich | Zuwachs |
| --- | ---: |
| 2a, 16 auf 64 | +0,6 [+0,1; +1,1], ungültig 0 |
| 2b, 128 auf 512 | +0,4 [−0,2; +1,1], ungültig 0 |

Zwei getrennte Blöcke zu 256 Rollouts ordnen ein Paar gleich: 77,7 [76,3; 78,9], ungültig 0.

## Frage 3: Die sechs Teile

| Teil, B | Paare mit Unterschied | Entscheidungen | allein | heute ohne ihn | Differenz zu heute |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gefangene | 497 | 93 | 49,3 [48,8; 49,7], ungültig 0 | 51,2 [49,5; 52,8], ungültig 0 | +0,6 [+0,3; +1,0], ungültig 0 |
| Steine | 497 | 93 | 49,3 [48,8; 49,7], ungültig 0 | 50,6 [49,0; 52,2], ungültig 0 | +0,1 [+0,0; +0,2], ungültig 0 |
| eigene Freiheiten | 8236 | 608 | 48,4 [46,5; 50,3], ungültig 0 | 53,9 [52,3; 55,4], ungültig 0 | +3,4 [+1,0; +5,7], ungültig 0 |
| gegnerische Freiheiten | 6095 | 599 | 54,9 [53,4; 56,4], ungültig 0 | 47,9 [46,1; 49,8], ungültig 0 | −2,6 [−3,5; −1,7], ungültig 0 |
| Übertragung | 606 | 111 | 50,2 [49,7; 50,8], ungültig 0 | 50,4 [48,8; 51,9], ungültig 0 | −0,2 [−0,7; +0,4], ungültig 0 |
| Benson | 0 | 0 | 50,0 [50,0; 50,0], ungültig 0 | 50,5 [48,9; 52,1], ungültig 0 | +0,0 [+0,0; +0,0], ungültig 0 |

| Teil, C3 | Paare mit Unterschied | Entscheidungen | allein | heute ohne ihn | Differenz zu heute |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gefangene | 8101 | 549 | 49,7 [48,1; 51,3], ungültig 0 | 52,4 [50,6; 54,2], ungültig 0 | −0,2 [−1,3; +0,9], ungültig 0 |
| Steine | 8101 | 549 | 49,7 [48,1; 51,3], ungültig 0 | 52,1 [50,3; 53,9], ungültig 0 | −0,5 [−0,8; −0,2], ungültig 0 |
| eigene Freiheiten | 10622 | 618 | 47,5 [45,5; 49,4], ungültig 0 | 52,4 [50,7; 54,2], ungültig 0 | −0,2 [−1,8; +1,5], ungültig 0 |
| gegnerische Freiheiten | 10603 | 618 | 54,6 [52,7; 56,4], ungültig 0 | 50,2 [48,4; 52,0], ungültig 0 | −2,4 [−3,8; −1,0], ungültig 0 |
| Übertragung | 7862 | 510 | 51,0 [49,5; 52,4], ungültig 0 | 52,6 [50,8; 54,4], ungültig 0 | −0,0 [−1,1; +1,1], ungültig 0 |
| Benson | 361 | 36 | 49,9 [49,6; 50,2], ungültig 0 | 52,6 [50,8; 54,4], ungültig 0 | +0,0 [−0,0; +0,0], ungültig 0 |

## Frage 4: Wissen über das Startgewicht hinaus?

| Größe, B | Wert |
| --- | ---: |
| r, richtig bei richtigem Startgewicht | 45,4 [43,5; 47,2], ungültig 0 |
| w, richtig bei falschem Startgewicht | 59,1 [56,8; 61,3], ungültig 0 |
| J ohne Klassen | +4,4 [+1,3; +7,6], ungültig 0 |
| **J in Klassen** | +6,3 [+3,3; +9,2], ungültig 0 |
| J des Nachahmers „Abstand“ | −0,1 [−0,3; +0,1], ungültig 0 |
| J des Nachahmers „absolutes Startgewicht“ | −0,1 [−0,4; +0,2], ungültig 0 |
| J des Nachahmers „Kandidatenrang“ | +0,5 [+0,1; +0,8], ungültig 0 |
| J minus größter Nachahmer oder 0 | +5,8 [+2,9; +8,7], ungültig 0 |
| J minus kleinster Nachahmer oder 0 | +6,4 [+3,5; +9,3], ungültig 0 |

10657 Paare, 0 weggelassen wegen gleichen Startgewichts; 80 von 80 Klassen besetzt.

| Größe, C3 | Wert |
| --- | ---: |
| r, richtig bei richtigem Startgewicht | 53,0 [50,8; 55,2], ungültig 0 |
| w, richtig bei falschem Startgewicht | 51,9 [49,2; 54,6], ungültig 0 |
| J ohne Klassen | +4,9 [+1,3; +8,7], ungültig 0 |
| **J in Klassen** | +4,5 [+0,9; +8,1], ungültig 0 |
| J des Nachahmers „Abstand“ | +0,1 [−0,1; +0,4], ungültig 0 |
| J des Nachahmers „absolutes Startgewicht“ | −0,2 [−0,5; +0,1], ungültig 0 |
| J des Nachahmers „Kandidatenrang“ | +0,1 [−0,2; +0,5], ungültig 0 |
| J minus größter Nachahmer oder 0 | +4,4 [+0,7; +7,9], ungültig 0 |
| J minus kleinster Nachahmer oder 0 | +4,7 [+1,1; +8,2], ungültig 0 |

10657 Paare, 0 weggelassen wegen gleichen Startgewichts; 80 von 80 Klassen besetzt.

„Trifft zu“ schließt nur aus, dass einer der drei Nachahmer für sich das J erklärt. Eigenes Wissen beweist es nicht.

## Frage 5a: Der gespielte Zug (Hauptfrage)

|  | B | zusätzliches C1 | gesamt |
| --- | ---: | ---: | ---: |
| Entscheidungen | 636 | 1825 | 2461 |
| Abweichungen | 135 | 393 | 528 |
| besser / ähnlich / schlechter | 42 / 46 / 47 | 106 / 177 / 110 | 148 / 223 / 157 |
| ohne Urteil | 0 | 0 | 0 |
| **Anteil „besser“** | 47,2 [37,6; 57,1], ungültig 0 | 49,1 [42,5; 55,8], ungültig 0 | 48,5 [43,0; 54,2], ungültig 0 |
| Unterschied im Mittel, Punkte | −0,4 [−1,8; +1,1], ungültig 0 | +0,3 [−0,6; +1,3], ungültig 0 | +0,2 [−0,6; +1,0], ungültig 0 |
| Unterschied im Median, Punkte | −0,2 [−1,0; +0,3], ungültig 0 | +0,0 [−0,1; +0,1], ungültig 0 | −0,0 [−0,2; +0,1], ungültig 0 |

**Achtung, zusätzliches C1:** Anteil und Mittel zeigen in verschiedene Richtungen (49,1 % besser, im Mittel +0,3 Punkte).
**Achtung, gesamt:** Anteil und Mittel zeigen in verschiedene Richtungen (48,5 % besser, im Mittel +0,2 Punkte).

**Teile mit Vetorecht.** Das Veto ist eine vorsichtige Entscheidungsregel, kein Nachweis verschiedener Wirkungen.

| Teil | entscheidbar | Anteil „besser“ | Wirkung auf 5a |
| --- | ---: | ---: | ---: |
| B | 89 | 47,2 [37,6; 57,1], ungültig 0 | kein Einwand |
| zusätzliches C1 | 216 | 49,1 [42,5; 55,8], ungültig 0 | kein Einwand |
| Selbstspiel | 180 | 45,0 [37,6; 52,4], ungültig 0 | kein Einwand |
| Archiv | 125 | 53,6 [45,2; 62,2], ungültig 0 | kein Einwand |
| Schwarz am Zug | 149 | 44,3 [36,7; 51,9], ungültig 0 | kein Einwand |
| Weiß am Zug | 156 | 52,6 [44,9; 60,3], ungültig 0 | kein Einwand |
| bis Zeitpunkt 200 | 262 | 50,0 [44,0; 55,9], ungültig 0 | kein Einwand |
| ab Zeitpunkt 240 | 43 | 39,5 [25,0; 55,0], ungültig 0 | kein Einwand |

**Unterschiede der Teile**, nur beschreibend, ohne Einfluss auf 5a

| Vergleich | Fälle | Unterschied |
| --- | ---: | ---: |
| B − zusätzliches C1 | 89 / 216 | −1,9 [−13,9; +9,9], ungültig 0 |
| Selbstspiel − Archiv | 180 / 125 | −8,6 [−20,1; +2,4], ungültig 0 |
| Schwarz am Zug − Weiß am Zug | 149 / 156 | −8,3 [−18,8; +2,3], ungültig 0 |
| bis Zeitpunkt 200 − ab Zeitpunkt 240 | 262 / 43 | +10,5 [−6,0; +26,3], ungültig 0 |
| B − zusätzliches C1 an den gemeinsamen Zeitpunkten | 27+47 / 95+62 | −4,4 [−18,5; +9,5], ungültig 0 |

## Frage 5b: Umgedrehte Paare

838 umgedrehte Paare in 334 Entscheidungen. KataGo gibt den Besuchen recht in 48,5 [43,9; 52,9], ungültig 0.

5a und 5b werden getrennt beurteilt und dürfen einander widersprechen.

## Aufschlüsselung, nur beschreibend

<details><summary>Grundmaß, J, Gleichheit und 5b</summary>

| Teilgruppe | heute B | heute C3 | Startgewicht | J B | J C3 | Gleichheit | 5b |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Zeitpunkt 80 | 53,2 [49,9; 56,5], ungültig 0 | 56,2 [52,6; 59,8], ungültig 0 | 63,7 [59,9; 67,5], ungültig 0 | +10,1 [+3,8; +16,0], ungültig 0 | +10,9 [+3,3; +18,5], ungültig 0 | 81,9 [79,1; 84,4], ungültig 0 | 53,5 [44,8; 62,2], ungültig 0 |
| Zeitpunkt 120 | 51,2 [48,4; 54,0], ungültig 0 | 50,2 [46,7; 53,7], ungültig 0 | 55,5 [51,8; 59,3], ungültig 0 | +4,7 [−0,8; +10,1], ungültig 0 | +0,1 [−6,7; +6,6], ungültig 0 | 76,5 [74,0; 78,8], ungültig 0 | 56,3 [47,7; 64,8], ungültig 0 |
| Zeitpunkt 160 | 53,2 [50,5; 56,0], ungültig 0 | 53,2 [50,2; 56,2], ungültig 0 | 63,3 [59,5; 67,2], ungültig 0 | +13,1 [+7,8; +18,0], ungültig 0 | +7,2 [+0,7; +13,2], ungültig 0 | 76,8 [74,3; 79,2], ungültig 0 | 43,7 [35,0; 52,6], ungültig 0 |
| Zeitpunkt 200 | 44,0 [40,3; 47,7], ungültig 0 | 50,6 [46,3; 54,8], ungültig 0 | 66,8 [62,6; 70,9], ungültig 0 | −2,8 [−9,5; +4,5], ungültig 0 | +0,1 [−8,1; +8,1], ungültig 0 | 75,3 [72,4; 78,1], ungültig 0 | 37,8 [28,9; 47,0], ungültig 0 |
| Selbstspiel | 48,6 [46,6; 50,7], ungültig 0 | 49,6 [47,1; 52,0], ungültig 0 | 62,8 [60,1; 65,6], ungültig 0 | +2,5 [−1,6; +6,4], ungültig 0 | −2,0 [−6,9; +2,8], ungültig 0 | 78,4 [76,6; 80,2], ungültig 0 | 46,5 [40,0; 53,0], ungültig 0 |
| gegen GNU Go | 56,2 [52,0; 60,3], ungültig 0 | 59,3 [55,2; 63,2], ungültig 0 | 62,6 [58,7; 66,6], ungültig 0 | +18,3 [+11,3; +25,4], ungültig 1 | +17,7 [+10,1; +24,7], ungültig 1 | 79,2 [76,1; 81,9], ungültig 0 | 54,6 [44,8; 64,0], ungültig 0 |
| gegen Fuego | 49,0 [45,9; 52,3], ungültig 0 | 52,2 [48,5; 55,9], ungültig 0 | 60,8 [56,7; 64,7], ungültig 0 | +3,7 [−2,0; +9,7], ungültig 0 | +5,4 [−1,9; +12,5], ungültig 0 | 74,7 [72,1; 77,1], ungültig 0 | 46,4 [37,9; 54,8], ungültig 0 |

</details>

<details><summary>Frage 3 in B: Differenz zu heute ohne den Teil</summary>

| Teilgruppe | Gefangene | Steine | eigene Freiheiten | gegnerische Freiheiten | Übertragung | Benson |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Zeitpunkt 80 | nur 8 Fälle | nur 8 Fälle | −1,1 [−6,3; +3,9], ungültig 0 | −3,2 [−5,4; −1,1], ungültig 0 | nur 14 Fälle | nur 0 Fälle |
| Zeitpunkt 120 | +0,8 [+0,1; +1,7], ungültig 0 | +0,0 [+0,0; +0,0], ungültig 0 | +0,2 [−4,6; +4,8], ungültig 0 | −2,2 [−3,9; −0,4], ungültig 0 | +0,6 [−0,3; +1,7], ungültig 0 | nur 0 Fälle |
| Zeitpunkt 160 | +0,8 [+0,1; +1,7], ungültig 0 | +0,0 [+0,0; +0,1], ungültig 0 | +1,8 [−2,5; +6,2], ungültig 0 | −2,0 [−3,6; −0,4], ungültig 0 | −1,0 [−2,0; −0,1], ungültig 0 | nur 0 Fälle |
| Zeitpunkt 200 | +1,0 [−0,2; +2,1], ungültig 0 | +0,2 [+0,0; +0,6], ungültig 0 | +13,3 [+8,3; +18,3], ungültig 0 | −3,0 [−4,5; −1,6], ungültig 0 | −0,5 [−2,1; +0,9], ungültig 0 | nur 0 Fälle |
| Selbstspiel | +0,5 [−0,1; +1,1], ungültig 0 | +0,0 [+0,0; +0,0], ungültig 0 | +4,1 [+0,8; +7,5], ungültig 0 | −2,2 [−3,5; −1,0], ungültig 0 | +0,1 [−0,6; +0,9], ungültig 0 | nur 0 Fälle |
| gegen GNU Go | +0,4 [+0,0; +1,0], ungültig 0 | +0,1 [+0,0; +0,4], ungültig 0 | −1,2 [−7,2; +4,7], ungültig 0 | −2,6 [−4,3; −1,1], ungültig 0 | −0,3 [−1,3; +0,7], ungültig 0 | nur 0 Fälle |
| gegen Fuego | +1,1 [+0,3; +2,2], ungültig 0 | +0,1 [+0,0; +0,3], ungültig 0 | +6,2 [+1,8; +10,4], ungültig 0 | −3,3 [−5,1; −1,6], ungültig 0 | −0,6 [−1,9; +0,6], ungültig 0 | nur 0 Fälle |

</details>

<details><summary>Frage 3 in C3: Differenz zu heute ohne den Teil</summary>

| Teilgruppe | Gefangene | Steine | eigene Freiheiten | gegnerische Freiheiten | Übertragung | Benson |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Zeitpunkt 80 | −0,7 [−2,6; +1,2], ungültig 0 | −0,5 [−1,1; +0,0], ungültig 0 | −3,5 [−7,7; +0,7], ungültig 0 | −4,0 [−7,7; −0,4], ungültig 0 | +1,1 [−0,2; +2,6], ungültig 0 | nur 0 Fälle |
| Zeitpunkt 120 | +0,9 [−0,8; +2,5], ungültig 0 | −0,4 [−0,9; +0,2], ungültig 0 | −0,0 [−3,4; +3,4], ungültig 0 | −1,6 [−4,1; +0,8], ungültig 0 | +0,4 [−1,2; +2,0], ungültig 0 | nur 0 Fälle |
| Zeitpunkt 160 | +0,2 [−1,7; +2,2], ungültig 0 | −0,1 [−0,8; +0,6], ungültig 0 | −1,1 [−4,0; +1,8], ungültig 0 | −2,3 [−4,6; +0,1], ungültig 0 | +0,2 [−1,8; +2,1], ungültig 0 | nur 0 Fälle |
| Zeitpunkt 200 | −1,2 [−4,2; +1,7], ungültig 0 | −0,9 [−1,7; −0,2], ungültig 0 | +4,2 [+0,9; +7,2], ungültig 0 | −1,5 [−3,7; +0,7], ungültig 0 | −1,8 [−5,4; +1,5], ungültig 0 | +0,0 [−0,1; +0,2], ungültig 0 |
| Selbstspiel | +1,0 [−0,2; +2,2], ungültig 0 | −0,2 [−0,6; +0,2], ungültig 0 | +0,9 [−1,6; +3,4], ungültig 0 | −1,6 [−3,6; +0,3], ungültig 0 | +0,3 [−1,0; +1,6], ungültig 0 | nur 17 Fälle |
| gegen GNU Go | −1,1 [−3,7; +1,5], ungültig 0 | −0,9 [−1,8; −0,1], ungültig 0 | −3,9 [−7,9; +0,2], ungültig 0 | −2,9 [−5,8; −0,2], ungültig 0 | −0,7 [−3,3; +1,8], ungültig 0 | nur 10 Fälle |
| gegen Fuego | −1,7 [−4,3; +0,9], ungültig 0 | −0,6 [−1,3; +0,0], ungültig 0 | +1,1 [−1,5; +3,7], ungültig 0 | −3,2 [−5,7; −0,8], ungültig 0 | −0,1 [−2,2; +2,0], ungültig 0 | nur 9 Fälle |

</details>

<details><summary>5a</summary>

| Teilgruppe | Entscheidungen | Abweichungen | entscheidbar | Anteil „besser“ |
| --- | ---: | ---: | ---: | ---: |
| Zeitpunkt 80 | 271 | 65 | 49 | 53,1 [39,6; 66,0], ungültig 0 |
| Zeitpunkt 100 | 127 | 28 | 16 | nur 16 Fälle |
| Zeitpunkt 120 | 521 | 106 | 71 | 50,7 [39,3; 62,3], ungültig 0 |
| Zeitpunkt 160 | 519 | 114 | 75 | 49,3 [37,8; 60,9], ungültig 0 |
| Zeitpunkt 200 | 514 | 108 | 51 | 43,1 [29,4; 56,9], ungültig 0 |
| Zeitpunkt 240 | 256 | 55 | 31 | 32,3 [16,3; 50,0], ungültig 0 |
| Zeitpunkt 280 | 253 | 52 | 12 | nur 12 Fälle |
| Selbstspiel | 1571 | 315 | 180 | 45,0 [37,6; 52,4], ungültig 0 |
| gegen GNU Go | 445 | 114 | 60 | 53,3 [41,0; 65,5], ungültig 0 |
| gegen Fuego | 445 | 99 | 65 | 53,8 [41,3; 66,7], ungültig 0 |
| Schwarz am Zug | 1224 | 260 | 149 | 44,3 [36,7; 51,9], ungültig 0 |
| Weiß am Zug | 1237 | 268 | 156 | 52,6 [44,9; 60,3], ungültig 0 |

</details>
