<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# MCTS nach der Mechanismusdiagnose: Skala, Netz und Pass

Explorative Untersuchung vom 31.12.2026 auf dem Apple M5 Pro (Virtual), Node v24.22.1. Stand `4f52ea00836fbaefc0e81907088a9118307d6343`. Engine-SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`. Kein formaler Messlauf, keine Vorabfestlegung, keine Änderung der Spielstandardwerte und kein Vorschlag, einen Default zu ändern. Die formale Stufe 2 aus [PR #614](https://github.com/Hazeberry/Go-html-Game-MoE/pull/614) bleibt unberührt. Dieser Befund setzt die Mechanismusdiagnose in [PR #623](https://github.com/Hazeberry/Go-html-Game-MoE/pull/623) fort. Häufigere Zugwechsel belegen keinen Spielstärkegewinn.

Rohdaten und die daraus erzeugte Zählung: [`daten/mcts-nach-623/`](daten/mcts-nach-623/). Die Prüfung `node tests/mcts-nach-623.js` liest diese Daten und startet keine Suche.

## Was schon beantwortet war

Die Mechanismusdiagnose hat auf denselben zehn Stellungen einzelne Suchparameter verändert. Von 2 500 auf 10 000 Simulationen wechselte die Referenz keinen Zug. Skala 1600 änderte die Zugwahl öfter als andere Arme, auch dort, wo die Referenz keinen transformierten Wert mit Betrag über 0,99 hatte. Die Passprüfung läuft vor der MCTS-Suche. Die beiden Samsung-A20S-Partien mit 398 und 422 Zügen fehlten in jener Untersuchung.

Die zwei neuen Referenzsuchen bei 2 500 Simulationen und Seed 1 trafen #623 bei Zug und allen Wurzelbesuchen: `s29900000-z241` spielte M17, `s29900001-z361` spielte T18 mit `lastMove=214` und `gegnerzug=-1`. Neu gemessen wurden 600 Suchen. 240 Suchen kommen aus #623. Fehlend 0, doppelt 0. Seeds 1, 2 und 3. Feste Simulationen, adaptives Budget und Aufgabe aus.

## Bewertungsskala und Exploration

Innerhalb derselben Variante, 2 500 gegen 10 000 Simulationen:

| Variante | Zugwechsel | Mehrheitswechsel |
|---|---:|---:|
| 200 × 1,4 | 0/30 | 0/10 |
| 200 × 0,7 | 4/30 | 1/10 |
| 200 × 2,8 | 3/30 | 1/10 |
| 800 × 0,7 | 0/30 | 0/10 |
| 800 × 1,4 | 6/30 | 2/10 |
| 800 × 2,8 | 9/30 | 3/10 |
| 1600 × 0,7 | 5/30 | 2/10 |
| 1600 × 1,4 | 10/30 | 3/10 |
| 1600 × 2,8 | 0/30 | 0/10 |

Der Effekt der Skala hängt von `puctC` ab. Skala 1600 mit dem Standard-`puctC` 1,4 wechselte 10 von 30 Zügen. Dieselbe Skala mit `puctC` 2,8 wechselte keinen. Skala 800 mit `puctC` 0,7 wechselte ebenfalls keinen.

Ungesättigt heißt hier: der Anteil der Werte mit Betrag nach `tanh` über 0,99 ist 0. Schon ein Anteil von 0,0004 zählt als gesättigt.

Bei Budget 2 500 hat die Referenz 200 × 1,4 30 Suchen. 10 davon sind gesättigt: `s29900000-z241` in allen drei Seeds mit Anteil etwa 0,03, `s29900000-z280` bei Seed 2 mit 0,0004, `s29900001-z201` in allen drei Seeds mit etwa 0,996, `s29900001-z361` in allen drei Seeds mit 1. Die übrigen 20 Referenzsuchen sind ungesättigt. Der Nenner 9/20 zählt die Wechsel von 1600 × 1,4 innerhalb dieser 20 ungesättigten Referenzsuchen.

Getrennt davon: alle 30 Suchen von 1600 × 1,4 bei 2 500 waren selbst ungesättigt. Darin lagen ebenfalls 9 Wechsel, also 9/30. Weil die Referenz in 10 Suchen gesättigt war und die Variante in keiner, fallen beide Nenner hier auseinander. Bei 10 000 hatte die Referenz 18 ungesättigte und 12 gesättigte Suchen. 1600 × 1,4 wechselte 3/18 bei ungesättigter Referenz und 4/12 bei gesättigter Referenz. Alle 30 Variantensuchen blieben ungesättigt, die Wechsel dort sind 7/30. Bei Skala 1600 lag der Anteil über 0,99 in jeder Stellung und bei jedem Seed bei 0.

In `s29900000-z241`, Seed 1, blieb der Prior von M17 0,3595 und der von H11 0,0706. Bei 200 × 1,4 führte M17 schon bei 49 Wurzelbesuchen und noch bei 9 999, mit 2 885 gegen 1 969 Besuchen. H11 hatte dort das höhere direkte Q, 0,9808 gegen 0,9684. Bei 1600 × 1,4 führte M17 bei 2 499 noch mit 757 gegen 477. Der festgehaltene nächste Simulationsschritt wählte dort schon H11. Bei 4 999 führte H11 mit 1 662 gegen 1 219, bei 9 999 mit 5 104 gegen 1 767. Bei 1600 × 2,8 blieb M17 bei 9 999 mit 2 915 gegen 2 306 vorn. Der Explorationsterm von M17 lag dort bei 0,0345, der von H11 bei 0,0086. Die Auswahl eines Simulationsschritts und die endgültige Zugwahl nach Besuchen sind damit getrennt. Die Schnappschüsse halten den Stand vor dem Schritt bei dieser Besuchszahl.

Gegenbeispiel: bei 800 × 2,8 führte M17 bei 2 499 mit 784 gegen 437, bei 9 999 führte H11 mit 4 230 gegen 2 113. Bei 200 × 0,7 spielte dieselbe Stellung bei 2 500 und Seed 1 N19, bei 10 000 H11.

## Netzprior und Kandidatenauswahl

Vor Halbzug 80 blieb Lambda 0, und keine der drei Netzvarianten änderte einen Zug gegenüber dem Standard, 0 von 18. Ab Halbzug 80 waren die ersten 16 Kandidaten vor dem Netz in allen 42 Paaren gleich. Die Prior-Mischung ließ diese Menge unverändert.

Gegen den neu gemessenen Standard, der #623 in 60 von 60 Zügen traf:

| Variante | anderer Zug |
|---|---:|
| Netz aus | 15/30 bei 2 500 und 15/30 bei 10 000 |
| halbe Mischung, kein Nachrücken | 12/30 und 12/30 |
| Standardmischung, kein Nachrücken | 6/30 und 6/30 |

Nach Budget und Stellung änderte die halbe Mischung den Zug nur in `s29900000-z280` und `s29900001-z120`, je 3/3 bei 2 500 und bei 10 000. Die volle Mischung ohne Nachrücken änderte zusätzlich `s29900001-z201` und `s29900001-z361`, ebenfalls je 3/3 in beiden Budgets. Die halbe Mischung änderte bei beiden Budgets 6 von 21 Zügen und 2 von 7 Mehrheiten. Die volle Mischung ohne Nachrücken änderte 12 von 21 Zügen und 4 von 7 Mehrheiten.

Das Nachrücken änderte die ersten 16 in 36 von 42 Paaren. Der Standardzug wich in 12 Paaren vom Zug ohne Nachrücken ab, bei beiden Budgets 6 von 21 und 2 von 7 Mehrheiten. In allen 12 Paaren war der Standardzug einer der neu aufgenommenen Züge.

Die zwölf gewonnenen nachgerückten Kandidaten:

- `s29900000-z241`, Budget 2 500 und 10 000, Seeds 1, 2 und 3: ohne Nachrücken K15, gewonnen M17. Nachgerückt M17, N19, H11, N16. Verdrängt S6, T15, T16, S17.
- `s29900001-z120`, Budget 2 500 und 10 000, Seeds 1, 2 und 3: ohne Nachrücken C14, gewonnen E14. Nachgerückt E14, D2, J15. Verdrängt D16, B15, B12.

In `s29900000-z241` lagen M17 und H11 ohne Nachrücken in keinem Seed und bei keinem Budget unter den ersten 16. Die Suche spielte dann K15, bei Netz aus, halber Mischung und Standardmischung. Die Prior-Mischung ohne Nachrücken hob den Prior von K15 von 0,456 auf 0,836 und ließ die Kandidatenmenge gleich. Danach gewann M17 nach Besuchen.

Gegenbeispiel: in `s29900000-z160` nahm das Nachrücken S4 auf und gab N2 ab, der Zug blieb E10. In `s29900000-z81` änderte weder die Mischung noch das Nachrücken den Zug F6.

## Passentscheidung der 398-Züge-Partie

Die Passprüfung läuft vor der MCTS-Suche. Lokale Suche: 500 feste Simulationen, Seed 1. Die 398-Züge-Partie ließ sich rekonstruieren. Vor Weiß 398: `mc=397`, letzter Stein T14 auf Index 113, Schwarz 8 und Weiß 96 Gefangene, kein Ko. Alle 22 lokalen Entscheidungen von Weiß direkt nach einem schwarzen Pass trafen den protokollierten Zug.

Die Passprüfung liest den besten Ranglistenwert, bevor die Suche startet. Dieser beste Ranglistenzug ist oft ein anderer Zug als der später gespielte. In 25 der 27 früher ausgewerteten Fälle war keine Passklausel ausgelöst, und die MCTS-Suche startete. Nur `hand-364` und Zug 398 der 398-Züge-Partie lösten die Passprüfung aus.

Bei 396 war der beste Ranglistenwert 150,8, die Passprüfung startete nicht, und die Suche spielte T14. Bei 398 war der beste Ranglistenwert −95,6, die Passprüfung lief, der Pass war erlaubt, weil der Gegnerzug als unabwendbar galt, und die Suche startete nicht. Der erste Unterschied liegt im besten Kandidatenwert. Der Musterbeitrag trug diesen Wert fast vollständig: 150,4 von 150,8 bei `evaluateMove` 0,29, und −96,0 bei `evaluateMove` 0,33. Bei Zug 394 lag der Ranglistenwert noch bei 2 396,4, und `evaluateMove` trug den Wert.

Gegenbeispiel: `hand-392` hatte ebenfalls einen mustergetragenen Wert, 254,6, oberhalb der Schwelle. Die lokale Suche spielte C1, die Datei spielt Pass.

## Passentscheidung der 422-Züge-Partie

Die 30 Stellungen wurden aus der beigefügten Zugfolge rekonstruiert und gegen Brett, letzten Stein und Gefangene des Exports geprüft. JSON und SGF beschreiben dieselbe Partie. Die lokale Suche nutzt 500 feste Simulationen und Seed 1. Alle 30 lokalen Züge trafen den Handy-Zug. Die Handy-Diagnose nennt andere Simulationszahlen und Zeitwerte; diese gelten für das A20S.

Alle 30 Entscheidungen unmittelbar nach einem schwarzen Pass wurden untersucht. In 29 Fällen lag der höchste Ranglistenwert über 20, die Passprüfung startete nicht, und die Suche begann. Nur bei Zug 422 lag der Wert unter 20.

Bei den Zügen 404, 406 und 408 war der höchste Kandidat O18, mit Ranglistenwerten 5063,41, 4920,81 und 4923,74. Das Krisengewicht war 1. Den Wert trug die Tsumego-Bewertung, vor allem der Schlagbonus 2400, dazu Nakade 600 und Augen 300. Der Musterbeitrag lag bei 43,4, −99,2 und −99,2. H17, H16 und H15 standen auf Rang 4, 4 und 5. Ihre eigenen Ranglistenwerte waren 178,21, 802,15 und 558,73. Die Passprüfung dieser drei Entscheidungen verhinderte der Schlagwert von O18. In den übrigen 28 Fällen mit Suche verhinderte ebenfalls die Tsumego-Bewertung des höchsten Kandidaten die Passprüfung. Der Musterbeitrag war dort teils negativ und zog den Wert nur ab.

Vor dem jeweiligen Zug war der Punkt leer. Unmittelbar danach bewertete die Zählvorschau den neuen Stein als geschätzt tot. H17 hatte danach 3 Freiheiten und bildete eine Gruppe aus einem Stein. H16 hatte 4 Freiheiten, die Gruppe wuchs auf 2. H15 hatte 3 Freiheiten, die Gruppe wuchs auf 3.

`estimateArea` zählt die gesetzten Steine mit. Die weiße Fläche stieg von 270 auf 271, 272 und 273. Die Zählvorschau entfernt geschätzt tote Steine vor dem Zählen. Ihre Fläche blieb deshalb 84 zu 277, Stand −200,5.

Nach Zug 420 waren alle drei Steine geschätzt tot, je mit 3 Freiheiten, als eine Gruppe. Die Zählvorschau zählte 0 bewiesen tote, 3 geschätzt tote, 199 bewiesen lebende und 57 unbewiesene Steine. Gebiet nach dieser Schätzung: Schwarz 38, Weiß 202, Stand −171,5. Der Export entfernt nach der Partie genau H17, H16 und H15. Die schwarzen Gefangenen steigen dadurch von 20 auf 23.

Die eigene Endspielbewertung von H17 hatte Fläche 240 und Gebiet 640, `evaluateMove` 867,21, Musterbeitrag −689,0. H16 hatte Fläche 30 und Gebiet 80, `evaluateMove` 110,55, Musterbeitrag 691,6. H15 hatte Fläche 30 und Gebiet 80, `evaluateMove` 70,13, Musterbeitrag 488,6. Bei diesen drei Zügen war das Krisengewicht 0.

Bei Zug 420 war C17 der höchste Kandidat und der gespielte Zug. Krisengewicht 1. Die Tsumego-Bewertung ohne Zufall war 2820: Schlag 1200, Freiheit 720, Nakade 600, Augen 300. Dazu Zufall 1,582 und Musterbeitrag 610,4. Ranglistenwert 3431,98. Die Passprüfung startete nicht.

Bei Zug 422 war R6 der höchste Kandidat. Krisengewicht 0. Fläche 0, Gebiet 0, `evaluateMove` 0,10, fast nur der Zufallsterm. Der Musterbeitrag −70,6 zog den Ranglistenwert auf −70,50. Damit lag er unter 20. Die Passprüfung startete. Keine eigene Gruppe stand im Atari. Der beste Gegnerzug lag bei 987,32, über 60. Der Pass war erlaubt, weil der Gegnerzug als unabwendbar galt. Die Suche startete nicht.

Der Wechsel entsteht, weil nach C17 kein Kandidat mehr einen Schlagwert trägt. Der beste Restzug hat keinen Flächengewinn und keinen Gebietsgewinn, und der Musterbeitrag drückt ihn unter 20. Schon bei Zug 420 war R6 der zweite Kandidat, mit −70,37.

## Rollouttiefe und Rechenkosten

Vorhandene Suchen aus #623, gleiche Stellungen, Seeds und Budgets. Die erreichte Rolloutlänge folgte der Tiefe.

| Tiefe | Median ms/Sim bei 2 500 | anderer Zug als Tiefe 24 bei 2 500 | bei 10 000 | Wechsel 2 500 auf 10 000 |
|---|---:|---:|---:|---:|
| 24 | 0,220 | 0/30 | 0/30 | 0/30 |
| 48 | 0,413 | 0/30 | 2/30 | 2/30 |
| 96 | 0,854 | 10/30 | 10/30 | 6/30 |

Vor der Auswertung festgelegt: Tiefe 48 mit 1 331 Simulationen, Tiefe 96 mit 644. Sollzeit 550,1 ms. Gemessen: Tiefe 48 Median 503,3 ms, 2 von 30 anderen Zügen, beide in `s29900000-z160`. Tiefe 96 Median 532,3 ms, 7 von 30 anderen Zügen. Die Sollzeit wurde nur ungefähr getroffen. Ein Wiederholungslauf wurde nicht gestartet.

## Erweiterte Stichprobe

Nur Budget 2 500. Die gemeinsame Menge mit Mehrheit in allen fünf Armen hat 30 Stellungen. Mehrheitswechsel dort: Prior 9 in 4, Wurzel 64 in 2, Skala 1600 in 5, Rollout 96 in 5.

## Grenzen

Zehn Stellungen aus zwei Archivpartien und 40 weitere Stellungen aus demselben Archiv. Seeds sind Wiederholungen. Eine Mehrheit braucht mindestens zwei gleiche Seeds. Die Passprobe spielt 500 Simulationen und ersetzt keine Partie. Die Handy-Zeiten gelten für das A20S. Es gibt keine Elo-Aussage, keine Selbstspielserie und keine externe Messaktion. `index.html` ist unverändert. PR #623 bleibt der Ausgangsstand dieser Untersuchung.
