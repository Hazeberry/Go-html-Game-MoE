<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# K3: Stellungsbewertung nach Zug 100 durch KataGo

## Fragestellung und primärer Messwert

Bewertet ein externer Bewerter die Stellung der ursprünglichen B-Seite nach Zug 100 im Mittel schlechter als die der A-Seite? Population sind alle 1.230 archivierten Eröffnungen aus K3. GNU Gos früherer Schätzwert von −2,08 Punkten sowie das Ergebnis des ersten Fortsetzungspaars waren vor diesem Vergleich bekannt.

Wir verwenden den Wurzelwert `rootInfo.scoreLead` aus Sicht von Schwarz bei 16 Besuchen pro Stellung, 19×19, chinesischen Regeln und Komi 7,5. Pro Partie wird die gesamte Folge von 100 Halbzügen neu eingelesen. KataGo erhält weder den ursprünglichen Endstand noch die Zuordnung der Arme zu den Farben. Nur das Auswertungsprogramm kennt diese Zuordnung. Die Partienummer dient zur Identifikation. Es gibt keine Auswahl nach Partieergebnis. Die zwei Teile enthalten ganze Seedblöcke (62 und 61). Beide verwenden dasselbe Netz und Suchbudget.

Jeder der 123 Seeds enthält fünf Partien mit B als Schwarz und fünf mit B als Weiß. Der Messwert wechselt das Vorzeichen, wenn B Weiß war. Das arithmetische Mittel aller zehn Werte ergibt den Seedwert. Primärer Vergleich ist der Mittelwert der 123 Seedwerte mit zweiseitigem 95-%-t-Intervall (122 Freiheitsgrade). Liegt das gesamte Intervall unter null, spricht die Messung für schlechtere Zug-100-Stellungen von B unter diesem Bewerter. Liegt es über null, spricht sie für bessere. Schneidet es null, bleibt die Richtung offen. Die Lage relativ zu −2,5 Punkten wird getrennt von der Richtung beschrieben. Die Grenzen erfassen Streuung zwischen als unabhängig angenommenen Seeds. Systematische Bewertungsfehler der Engine werden damit nicht gemessen.

Eine Stellungsschätzung und das Ausspielen mit der ursprünglichen K3-Fortsetzungspolitik sind verschiedene Zielgrößen. Eine Bestätigung des Endpunktbefunds unter beidseitig 2600 Simulationen erfordert die dafür festgelegten Fortsetzungen. Ein Vergleich beider Bewerter auf denselben Stellungen ist keine zweite unabhängige Partiestichprobe.

## Reproduktion

Getestet mit KataGo v1.15.3, CPU/Eigen AVX2, und dem Netz `kata1-b18c384nbt-s9996604416-d4316597426`. Quellarchiv und Reihenfolge werden mit den vorhandenen Prüfungen aus `k3-zug100.js` validiert. Bei fehlenden, doppelten oder falschen Antwort-IDs, falscher Zugnummer, Farbe am Zug oder Besuchszahl bricht die Sicherung ab. Der Bericht benötigt beide Teile. Die archivierten Einzelwerte sind die Referenz für den Bericht. Abweichungen im letzten Dezimalbereich oder in der flachen Suche sind bei einer erneuten Engineausführung möglich.

- [KataGo-Binärpaket](https://github.com/lightvector/KataGo/releases/download/v1.15.3/katago-v1.15.3-eigenavx2-linux-x64.zip), SHA-256 `cdfe8bab20bf9389340976f2818042624c74a702c84344ad0f875e0c81507e1d`
- [KataGo-Netz](https://media.katagotraining.org/uploaded/networks/models/kata1/kata1-b18c384nbt-s9996604416-d4316597426.bin.gz), SHA-256 `9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d`

Aus dem Projektverzeichnis, mit ausführbarem KataGo und heruntergeladenem Netz. Beide Pfade werden als Umgebungsvariablen übergeben. Jeder Teil kann separat laufen.

```bash
set -eu -o pipefail
for teil in 1 2; do
  node auswertung/k3-katago.js anfragen "$teil" |
    "$KATAGO" analysis -config auswertung/k3-katago.cfg -model "$MODELL" > "antwort-$teil.jsonl"
  node auswertung/k3-katago.js sichern "$teil" "antwort-$teil.jsonl" > "teil-$teil.jsonl"
done
node auswertung/k3-katago.js bericht teil-1.jsonl teil-2.jsonl
```
