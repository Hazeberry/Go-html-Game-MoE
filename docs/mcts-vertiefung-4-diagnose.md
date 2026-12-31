<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Mehrwert der MCTS-Suche gegenüber der reinen Prior-Zugwahl

Explorative Untersuchung vom 31.12.2026 auf dem Apple M5 Pro (Virtual), Node v24.22.1. Stand `4f52ea00836fbaefc0e81907088a9118307d6343`. Engine-SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`. Kein formaler Messlauf, keine Änderung der Spielstandardwerte und kein Vorschlag, einen Default zu ändern. Die formale Stufe 2 aus [PR #614](https://github.com/Hazeberry/Go-html-Game-MoE/pull/614) bleibt unberührt. Dieser Befund setzt die Untersuchung in [PR #625](https://github.com/Hazeberry/Go-html-Game-MoE/pull/625) fort. Eine abweichende Zugwahl belegt keinen Spielstärkegewinn.

Rohdaten und Zählung: [`daten/mcts-vertiefung-4/`](daten/mcts-vertiefung-4/). Die Prüfung `node tests/mcts-vertiefung-4.js` liest diese Daten und startet keine Suche.

## Aufbau

P0 führt denselben Weg wie die heutige Engine bis zu den wirksamen Wurzelpriors und wählt danach den höchsten gemischten Prior. `mctsFixedSims = 0` wurde dafür nicht verwendet, weil dieser Wert die zeitgesteuerte Suche einschaltet. Die diagnostischen Läufe setzten feste Simulationen, `adaptiveBudgetEnabled` 0, `resignEnabled` 0 und `mctsTreeReuse` 0. Die übrigen Suchwerte blieben die heutigen Defaults: Skala 200, `puctC` 1,4, RAVE an, Endspielnetz 0,8, Nachrücken 4.

Die Stichprobe umfasst 59 Stellungen aus 43 Partien: zehn Kernstellungen der Skalierungsdiagnose, 40 Archivstellungen der Mechanismusdiagnose und neun Samsung-A20S-Endspielstellungen. Keine Ausgangsstellung ist doppelt. Seeds 1, 2 und 3. Budgets P0, 100, 500, 2500 und 10000.

Eine erste Suchreihe war ungültig, weil der Ko-Punkt beim Speichern der Stellungen überschrieben wurde. Gesichert ist nur die korrigierte Reihe mit 1500 Suchen. Danach stimmten alle 54 vergleichbaren früheren Standardzüge der Samsung-Stellungen. KataGo war auf der Untersuchungsmaschine nicht vorhanden. Die Qualitätsfragen bleiben deshalb offen.

## Prior gegen Suche

| Budget | gleich mit P0 | abweichend | Prior gewinnt | Q gewinnt |
|---|---:|---:|---:|---:|
| 100 | 140/177 | 37/177 | 140/177 | 44/177 |
| 500 | 125/177 | 52/177 | 125/177 | 73/177 |
| 2500 | 114/177 | 63/177 | 114/177 | 87/177 |
| 10000 | 104/177 | 73/177 | 104/177 | 91/177 |

P0 und die MCTS-Suche sahen in allen 708 Vergleichen dieselben Startpriors. Es gab keine frühe Passentscheidung und keinen Prior-Gleichstand. Je Ausgangspartie gewichtet liegt die Übereinstimmung bei 2500 Simulationen bei 56,8 Prozent.

Von 500 auf 2500 entstehen 13 neue Abweichungen vom Prior, 2 Suchen kehren zum Prior zurück, 41 Abweichungen bleiben stabil. Von 2500 auf 10000 entstehen 10 neue Abweichungen, keine kehrt zum Prior zurück, 53 bleiben stabil.

## Spielphase und Sättigung

Die Engine behandelt 50 der 59 Stellungen als Endspiel, weil `endgameMoves` bei 80 liegt. Nach Halbzügen stimmen ab Halbzug 320 bei 2500 Simulationen 30 von 30 Suchen mit P0. Die mittlere Totalvariation liegt dort bei 0,010. Bei Halbzug 80 bis 159 stimmen 15 von 33 Suchen.

Nach der transformierten Bewertung stimmen Werte bis 0,50 in 37 von 75 Suchen, Werte über 0,999 in 30 von 30. (Berichtigt am 31.12.2026: Hier stand „74 von 150“, Zähler und Nenner waren verdoppelt. Der Anteil bleibt gleich.) Die neun Samsung-Stellungen stimmen bei 2500 und 10000 in allen 27 Suchen mit P0 überein. Die frühere Priorbindung von etwa 99 Prozent gilt für diese gesättigte Endspielgruppe, nicht für die breitere Stichprobe.

## Grenzfälle, PUCT und RAVE

Bei Stellung 404, Netzgewicht 0,7 und Skala 1600 hat O18 den Prior 0,2134 und H17 den Prior 0,2024. H17 hat das höhere direkte Q. Ab 2500 Simulationen gewinnen alle drei Seeds H17.

Bei Stellung 416 gewinnt D15 bei Skala 200 in allen 15 neuen Suchen bis 25000. Dort sind die Rückgabewerte stark gesättigt. Bei Skala 1600 sind sie es nicht, und D15 verliert trotz des höchsten Priors gegen B16, N1 oder L8.

Der Referenzfall 406 bei Skala 1600, Seed 1 und 500 Simulationen wurde reproduziert: H16 mit Q 0,947863 und 243 Besuchen, O18 mit Q 0,948811 und 57 Besuchen. In allen 240 PUCT-Suchen mit Nachrücken gewinnt der höchste Prior. Bei Stellung 406 wird O18 bei keinem untersuchten `puctC` gewählt.

RAVE ändert 32 von 354 Zügen und 296 von 354 Besuchsverteilungen. Alle 32 Zugwechsel liegen in Stellungen, die die Engine als Endspiel behandelt. In der seriellen Teilmenge lag der Median bei 2500 Simulationen mit RAVE bei 468,8 ms und ohne RAVE bei 463,0 ms.

## Laufzeit

Die seriellen Mediane der vorab festgelegten Teilmenge sind P0 20,3 ms, P500 148,4 ms, P2500 647,6 ms und P10000 2527,7 ms. Diese M5-Zeiten gelten nicht für das A20S. Eine hohe Übereinstimmung mit P0 allein rechtfertigt keine Abschaltung der Suche, weil die Qualität der abweichenden Züge ohne unabhängige Bewertung offen bleibt.
