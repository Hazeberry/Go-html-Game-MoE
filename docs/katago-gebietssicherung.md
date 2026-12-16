<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Stufe F – Sichert KataGos Zug besonders das eigene Gebiet?

**Auf den ursprünglich eigenen Feldern schätzt KataGo den Besitz nach seinem
Vorschlag im Mittel höher ein als nach dem Zug auf Rang 16.** Das gilt auch
für den Rest des Bretts. Ob der Vorteil auf eigenen Feldern besonders groß
ist, bleibt bei beiden Gegnern offen.

Die Frage entstand nach Sichtung von [Stufe E, Lauf 2](katago-bouzy-vorabfestlegung.md#12-ergebnis-des-hauptlaufs).
Diese explorative Auswertung der [Rohdaten](daten/katago-bouzy/lauf2/rohdaten.tar)
aus [Actions-Lauf 49767529483](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49767529483)
hat keine eigene Vorabfestlegung. Sie ändert das Urteil von Stufe E nicht.

## Vergleich je Entscheidung

Wir betrachten alle 235 ausgewählten Entscheidungen der historischen KI
(`e40d82e`, 120 Simulationen, ohne Vorgabe). **K** ist KataGos früherer Vorschlag.
Er lag vor dem Endspielnetz auf Rang 33 oder dahinter und fehlte unter den
16 Wurzelkindern. **B** stand vor dem Netz auf Rang 16 und kann vom gespielten
Zug **A** abweichen. GNU Go und Fuego bezeichnen die Gegner der Archivpartien.
In beiden Varianten wählte KataGo die jeweilige Antwort.

Als eigene Felder gelten in beiden Varianten dieselben Punkte, die Bouzy
in der Ausgangsstellung der KI zuordnet, einschließlich besetzter Punkte.
Der Rest umfasst neutrale und gegnerische Felder. Wir verwenden KataGos
Besitzschätzung aus Sicht der KI (−1 gegnerisch bis +1 eigen) nach einer
Antwort. Pro Feld ziehen wir den Wert der B-Variante vom Wert der K-Variante
ab. Wir mitteln zuerst innerhalb jeder Entscheidung über die betreffende
Feldmenge, dann gleichgewichtet über Entscheidungen. So bekommen Stellungen
mit viel eigenem Gebiet kein höheres Gewicht.

## Ergebnisse nach einer Antwort

Mittelwerte der Besitzdifferenz K − B mit explorativen 95-%-Intervallen.
Die Einheit ist der Besitzwert je Feld. Daraus lässt sich kein Endstand
in Punkten ablesen.

| Feldmenge oder Vergleich | GNU Go (114 Entscheidungen) | Fuego (121 Entscheidungen) |
|---|---:|---:|
| Eigene Felder | +0,03295 [0,01907 bis 0,04858] | +0,04419 [0,02936 bis 0,05882] |
| Rest des Bretts | +0,02368 [0,01628 bis 0,03098] | +0,03180 [0,02226 bis 0,04226] |
| **Eigene Felder abzüglich Rest** | **+0,00928 [−0,00430 bis 0,02370]** | **+0,01238 [−0,01114 bis 0,03459]** |
| Nur leere eigene Felder | +0,01145 [0,00363 bis 0,01954] | +0,02864 [0,01031 bis 0,04887] |
| Nur leere Felder, eigene abzüglich Rest | −0,01188 [−0,02561 bis 0,00231] | −0,00243 [−0,02994 bis 0,02667] |

Auf eigenen Feldern liegt K in 91 von 114 und 92 von 121 Entscheidungen
vorn. Einen größeren Vorteil als auf dem Rest des Bretts hat K nur in
50 von 114 bzw. 63 von 121 Entscheidungen. Für diese Gegenprobe bilden wir
die Differenz innerhalb jeder Entscheidung vor dem Runden.

Die zweite Gegenprobe beschränkt beide Feldmengen auf Punkte, die in der
Ausgangsstellung und in beiden Varianten vor und nach der Antwort leer
bleiben. Dadurch entfallen auch direkt bespielte Punkte. Der mittlere
relative Vorteil wechselt bei beiden Gegnern das Vorzeichen. Alle vier
Intervalle für den Vergleich mit dem Rest enthalten null. Ein besonderer
Effekt auf eigenes Gebiet lässt sich damit nicht belegen.

### Weitere Kontrollen

- **Auswahl aus Stufe E.** In der Teilmenge H begünstigte der gewichtete
  Gebietsterm B. Auch dort enthält das Intervall für eigene Felder abzüglich
  Rest die Null. Gegen GNU Go sind es +0,01189 [−0,00559 bis 0,03172] bei
  65 Fällen, gegen Fuego +0,02330 [−0,00074 bis 0,04751] bei 90 Fällen.
- **Wiederholungen.** Ersetzen wir die 13 bzw. 15 wiederholten Entscheidungen
  durch ihre zweite Analyse, liegt die Differenz zwischen eigenen Feldern
  und Rest bei +0,00965 bzw. +0,01313. Jede Entscheidung zählt weiterhin einmal.
- **Zusammenhang mit dem Punktvorteil.** Wir vergleichen den Besitzvorteil
  nach der Antwort mit KataGos geschätztem Punktvorteil P₁ für K gegenüber B
  vor der Antwort. Spearmans Rangkorrelation auf eigenen Feldern beträgt
  0,6201 [0,4540 bis 0,7230] gegen GNU Go und 0,2925 [0,0120 bis 0,5692]
  gegen Fuego. Auf leeren eigenen Feldern sind es 0,3289 [0,1232 bis 0,5595]
  und 0,0813 [−0,1367 bis 0,2957].

KataGo hat K selbst vorgeschlagen und liefert sowohl Punkt- als auch
Besitzschätzung. Der Zusammenhang ist deshalb keine unabhängige Bestätigung.
Wie viel Gebiet bis zum Partieende erhalten bleibt, ist offen. Die Auswahl
erlaubt keine Aussage über den Nutzen einer Änderung an `gebietZug` oder
über die Spielstärke der heutigen KI.

## Nachrechnung

Das [Skript](../auswertung/katago-gebietssicherung/analyse.py) liest die
archivierten Dateien per Git aus Commit `0f7de7b28cfe66cf20ef8ad2548fa37e31866ca4`.
Es prüft unter anderem die Zugzuordnung, die Punktwerte und die in Stufe E
über alle Felder von H gemittelten Besitzwerte. Für die Intervalle zieht
es 10.000-mal jeweils 24 ganze Archivblöcke mit Zurücklegen in der Reihenfolge
von `plan.proBlock` (Python `random.Random(11260001).choices`). Beide Gegner
und alle Kennzahlen verwenden dieselben Ziehungen. Die Ränge werden je
Ziehung neu berechnet, bei Gleichstand gilt der mittlere Rang. Angegeben
sind die Perzentile 2,5 und 97,5 ohne Korrektur für Mehrfachvergleiche.

Im Stammverzeichnis mit dem genannten Commit in der Git-Historie und
einem neuen Zielverzeichnis ausführen. Verwendet wurden Python 3.12.14,
NumPy 2.3.5 und SciPy 1.17.0.

```sh
python3 auswertung/katago-gebietssicherung/analyse.py /tmp/stufe-f > /tmp/stufe-f.txt
cmp /tmp/stufe-f.txt docs/daten/katago-gebietssicherung/ergebnisse.txt
cmp /tmp/stufe-f/faelle.csv docs/daten/katago-gebietssicherung/faelle.csv
```

Die [Falltabelle](daten/katago-gebietssicherung/faelle.csv) enthält 235
Hauptfälle (`art=h`) und 28 Wiederholungen (`w`). `g` und `f` stehen für
GNU Go und Fuego. Die Endziffern 1 und 2 bezeichnen die Zeitpunkte vor
und nach der Antwort. `alle` und `leer` beziehen sich auf eigene Felder,
`rest` und `restLeer` auf die übrigen. `N` zählt Felder, B und K im
Spaltennamen markieren Besitzsummen der Varianten. `relativ` und
`relativLeer` enthalten die jeweiligen Vergleiche mit dem Rest.

Die [vollständigen Kennzahlen](daten/katago-gebietssicherung/ergebnisse.txt)
enthalten auch die Beiträge von Ecke, Rand und Innenbereich. In der Ecke
liegt ein Punkt in beiden Achsen auf einer der drei äußeren Linien, am
Rand nur in einer. Jede regionale Summe wird durch die Zahl **aller**
eigenen Felder der Entscheidung geteilt. Die Beiträge addieren sich zum
Gesamtwert und hängen von der jeweiligen Feldzahl ab.
