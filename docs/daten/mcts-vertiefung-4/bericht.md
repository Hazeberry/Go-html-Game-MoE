# MCTS-Vertiefung Teil 4: Mehrwert gegenüber der reinen Prior-Zugwahl

Lokale Untersuchung auf dem Apple M5 Pro. Engine `4f52ea00836fbaefc0e81907088a9118307d6343`, `index.html` SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`. Node v24.22.1. Das Repository blieb unverändert.

KataGo ist lokal nicht vorhanden: `katago` liegt nicht im PATH, und die Suche fand weder ein Binary noch ein Modell. Untersuchung E entfällt. Die Qualitätsfragen bleiben unbeantwortet.

## Stichprobe

Alle 59 vorgesehenen Stellungen waren rekonstruierbar. Keine Ausgangsstellung ist doppelt. Es gibt 43 Ausgangspartien. Die neun Samsung-Stellungen stammen aus einer Partie. Die zehn Kernstellungen stammen aus zwei Archivpartien. Die 40 Mechanismusstellungen stammen aus 40 weiteren Partien.

Die Engine behandelt 50 Stellungen als Endspiel, 7 als Eröffnung und 2 als Mittelspiel, weil `endgameMoves` bei 80 liegt. Nach Halbzügen: 9 unter 80, 11 von 80 bis 159, 11 von 160 bis 239, 18 von 240 bis 319, 10 ab 320. Keine Stellung hat einen aktiven Ko-Punkt. 46 Stellungen haben mindestens ein taktisches Merkmal.

Vor der gültigen Reihe wurde der Ko-Punkt beim Speichern durch ein Merkmalsfeld überschrieben. Die erste Suchreihe ist deshalb ungültig und liegt unter `daten/suchen-ungueltig-ko/`. Nach der Korrektur stimmen alle 54 vergleichbaren früheren Standardzüge der Samsung-Stellungen.

## Untersuchung A

P0 beendet die Suche nach den wirksamen Wurzelpriors. `mctsFixedSims = 0` wurde nicht verwendet, weil dieser Wert die zeitgesteuerte Suche einschaltet. P0 und die MCTS-Suche sahen in allen 708 Vergleichen dieselben Startpriors. Es gab keine frühe Passentscheidung und keinen Prior-Gleichstand.

| Budget | gleich mit P0 | abweichend | Prior gewinnt | Q gewinnt | mittlere TV |
|---|---:|---:|---:|---:|---:|
| P100 | 140/177 | 37 | 140/177 | 44/177 | 0,185 |
| P500 | 125/177 | 52 | 125/177 | 73/177 | 0,255 |
| P2500 | 114/177 | 63 | 114/177 | 87/177 | 0,325 |
| P10000 | 104/177 | 73 | 104/177 | 91/177 | 0,385 |

P0 spielt in 114 von 177 Fällen denselben Zug wie P2500 und in 104 von 177 Fällen denselben Zug wie P10000. Je Stellung gewichtet bleibt die Quote gleich, weil jede Stellung drei Seeds hat. Je Ausgangspartie gewichtet liegt die Übereinstimmung bei P2500 bei 56,8 Prozent und bei P10000 bei 49,0 Prozent.

Von 500 auf 2500 entstehen 13 neue Abweichungen vom Prior, 2 Suchen kehren zum Prior zurück, 41 Abweichungen bleiben stabil. Von 2500 auf 10000 entstehen 10 neue Abweichungen, keine kehrt zum Prior zurück, 53 bleiben stabil. Keine Stellung unterscheidet sich in allen fünf Budgets. Nur durch einen anderen Seed unterscheiden sich bei P2500 zwei Stellungen und bei P10000 eine Stellung.

Bei P2500 wechseln 19 von 57 eindeutigen Mehrheiten gegenüber P0. Zwei Stellungen haben keine Mehrheit.

## Untersuchung B

Die Priorabhängigkeit ist in den stark gesättigten Spätstellungen am größten. Ab Halbzug 320 stimmen P0 und MCTS in 30 von 30 Suchen bei jedem Budget. Die mittlere Totalvariation liegt dort bei 0,010, der Anteil gesättigter Rückgabewerte bei 1. Die neun Samsung-Stellungen gehören dazu und stimmen bei P2500 und P10000 in allen 27 Suchen mit P0 überein.

Am seltensten stimmt P0 bei Halbzug 80 bis 159: 15 von 33 bei P2500. Danach folgt 160 bis 239 mit 16 von 33. Die Eröffnung nach Engine-Phase stimmt in 15 von 21 Suchen und ändert diese Quote bis P10000 nicht.

Nach der statischen Lage stimmen ausgeglichene Stellungen bei P2500 in 24 von 48 Suchen. Mäßiger Nachteil stimmt nur in 7 von 30. Extremer Vorteil stimmt in 30 von 30. Nach der transformierten Bewertung stimmen Werte bis 0,50 in 74 von 150 Suchen, Werte über 0,999 in 30 von 30.

Taktisch markierte Stellungen stimmen bei P2500 in 87 von 138 Suchen, die übrigen in 27 von 39. Der Unterschied ist klein. Die Sättigung trennt die Gruppen stärker als die Engine-Phase. Eine Ursache folgt daraus nicht, weil Sättigung, Halbzug und die Samsung-Partie zusammenfallen.

## Untersuchung C

Die elf früheren Abweichungen wurden in den Rohdaten bestätigt: vier Suchen bei 404, Gewicht 0,7 und Skala 1600; eine Suche bei 410, `puctC` 0,1 und Skala 1600; sechs Suchen bei 416 und Skala 1600.

Bei 404 hat O18 den Prior 0,2134 und H17 den Prior 0,2024. H17 hat in den neuen Suchen das höhere direkte Q, etwa 0,947 gegen etwa 0,944. Bei 500 Simulationen gewinnt Seed 1 H17 mit 117 gegen 115 Besuche. Seed 2 und 3 bleiben bei O18. Ab 2500 gewinnen alle drei Seeds H17. Der Besuchsvorsprung wächst bis 25000 auf etwa 6800 gegen 5400. Die Snapshots sind eigene Suchen, keine Zwischenstände einer längeren Suche. Der Mechanismus ist der kleine Q-Vorteil von H17 bei fast gleichem Prior. RAVE und Exploration sind in den Snapshots mitgeführt; eine alleinige Ursache ist damit nicht bewiesen.

Bei 416 gewinnt D15 bei Skala 200 in allen 15 neuen Suchen bis 25000. D15 hat den höchsten Prior, 0,1178 gegen 0,1166 bei B16. Alle 2500 Rückgabewerte sind bei Skala 200 über 0,99 gesättigt, die Q-Werte liegen praktisch bei 1. Bei Skala 1600 ist kein Rückgabewert so gesättigt. D15 hat Q 0,9559, B16 hat Q 0,9580, L8 hat Q 0,9579. Seed 1 spielt B16. Seed 2 spielt bei 500 und 2500 N1, danach L8. Seed 3 spielt bis 5000 B16, danach L8. Die größere Skala macht den Q-Unterschied sichtbar. Der Priorabstand allein erklärt den Wechsel nicht.

## Untersuchung D

Der Referenzfall 406, Skala 1600, Seed 1, 500 Simulationen, Nachrücken an, wurde reproduziert: H16 mit Q 0,947863 und 243 Besuchen, O18 mit Q 0,948811 und 57 Besuchen.

In allen 240 Suchen mit Nachrücken gewinnt der höchste Prior. O18 gewinnt bei keinem `puctC`. Bei `puctC` 0,1 und Skala 1600 gewinnt in 24 von 24 Suchen zugleich der Q-Favorit. Kleineres `puctC` setzt die Q-Präferenz für O18 nicht als Zug durch. Auf diesen vier Stellungen bleibt der Prior entscheidend.

## Untersuchung F

RAVE ändert in 32 von 354 Vergleichspaaren den Zug und in 296 Paaren die Besuchsverteilung. Alle 32 Zugwechsel liegen in Stellungen, die die Engine als Endspiel behandelt. In Eröffnung und Mittelspiel ändert RAVE keinen der 54 Züge.

Die serielle Teilmenge zeigt keinen stabilen großen Mehraufwand. Bei 2500 Simulationen liegt der Median mit RAVE bei 468,8 ms und ohne RAVE bei 463,0 ms. Bei 500 liegt der Median mit RAVE bei 116,5 ms und ohne RAVE bei 118,0 ms. Die frühere Angabe von etwa 9,2 Prozent gilt für diese breitere serielle Messung nicht.

## Laufzeit

Die Matrixzeiten stammen aus vier parallelen Workern. Belastbarer sind die seriellen Mediane der vorab festgelegten Teilmenge: P0 20,3 ms, P500 148,4 ms, P2500 647,6 ms, P10000 2527,7 ms. P0 ist gegenüber P500 etwa 7,3-mal, gegenüber P2500 etwa 31,9-mal und gegenüber P10000 etwa 124-mal schneller. Diese M5-Zeiten gelten nicht für das A20S.

In der P2500-Matrix entfallen 85,8 s auf unveränderte Züge und 38,9 s auf geänderte Züge. Eine unveränderte Entscheidung kann trotzdem eine Bestätigung sein.

## Hypothesen

H1 gilt für eine Mehrheit, nicht für fast alle Suchen. Bei P2500 gewinnt der Prior in 114 von 177 Suchen.

H2 gilt. Die Abweichungen häufen sich in mittleren Halbzugbereichen und fehlen in den gesättigten Stellungen ab 320.

H3 ist nur schwach gestützt. Ausgeglichene Stellungen weichen oft ab, taktische Markierung allein trennt die Gruppen kaum.

H4 gilt für die stark gesättigten Stellungen. Dort sind Q-Spanne und Totalvariation sehr klein.

H5 gilt eingeschränkt. Mehr Simulationen erzeugen neue Abweichungen und führen zwischen 2500 und 10000 nicht zum Prior zurück.

H6 gilt für die früheren vier Stellungen nicht mehr unverändert. Auf der breiten Stichprobe ändert RAVE 32 Züge, der serielle Zeitunterschied bleibt klein.

H7 bleibt zur Qualität offen, weil KataGo fehlt. Die Suche kann vom Prior abweichen. Ob das günstig ist, ist nicht gemessen.

## Grenze

Die Stichprobe enthält nur 43 Partien, und neun Stellungen stammen aus derselben Samsung-Partie. Ohne unabhängige Bewertung ist nicht entscheidbar, ob die 63 Abweichungen bei P2500 besser oder schlechter sind. Eine hohe Übereinstimmung allein rechtfertigt keine Abschaltung der Suche.
