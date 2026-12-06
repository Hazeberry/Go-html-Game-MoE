# K3 – Fuego-Bewertung nach Zug 100

Als ergänzenden Bewerter neben GNU Go verwenden wir Fuego SVN r2038 aus dem Projektworkflow [Lauf 40671405713](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/40671405713), Artefakt `fuego-svn-gnu++14`. Die Binärdatei hat SHA-256 `1f207cc6fe6a099b830d1788d25ead360018b266a5ceab0f1e32dfa69c38115e`.

Fuego spielt die ersten 100 Züge aller 1.230 Archivstellungen nach. Die Auswertung prüft den Hash des von Fuego gemeldeten Bretts. Für jede Stellung startet ein neuer Prozess ohne Eröffnungsbuch, mit chinesischen Regeln, Komi 7,5, einem Thread und festem Seed. Keine Archivstellung endet mit einem Pass in Zug 100.

Der GTP-Befehl `final_score` löst Fuegos interne Gebietssuche mit 10.000 Simulationen aus. Der Messwert ist die Summe der 361 von `uct_stat_territory` ausgegebenen Werte minus 7,5 Punkte Komi, zunächst aus Sicht von Schwarz. Jeder Rasterwert gibt den mittleren Besitz des Punkts von Weiß (−1) bis Schwarz (+1) an. Derselbe Messwert wird für jede Stellung verwendet, auch wenn Fuego einen diskreten Endstand mit `cannot score` ablehnt. Die Gebietsschätzung hängt von Fuegos Simulationen ab. Der in PR #404 gemessene Endstand beruht auf separat ausgespielten Fortsetzungen.

Die Auswertung dreht das Vorzeichen, wenn B Weiß war. Sie gibt das Mittel aller 123 Seedblockmittel mit 95-%-t-Intervall an. Für den Vergleich mit den ausgespielten Endständen bildet sie je Stellung eine Differenz, mittelt je Seedblock und berechnet das Intervall über diese 123 gepaarten Werte. GNU Go und Fuego liefern ergänzende Schätzungen auf denselben Stellungen.

## Ausführung

Aus dem Repository mit dem entpackten ZIP-Archiv von #404. `FUEGO` zeigt auf die ausführbare Binärdatei. `FORTSETZUNGEN` zeigt auf das Verzeichnis `daten` im entpackten Archiv. Teilbereiche bestehen aus vollständigen Seedblöcken und können getrennt ausgeführt werden.

```bash
node auswertung/k3-fuego.js messen "$FUEGO" 0 40 > fuego-1.jsonl
node auswertung/k3-fuego.js messen "$FUEGO" 41 81 > fuego-2.jsonl
node auswertung/k3-fuego.js messen "$FUEGO" 82 122 > fuego-3.jsonl
node auswertung/k3-fuego.js bericht "$FORTSETZUNGEN" fuego-{1,2,3}.jsonl
```

## Nachtrag vom 29.11.2026

Fuego bewertete alle 1230 Stellungen bei Zug 100. Alle Brettprüfsummen stimmten mit dem Archiv überein. Über die 123 farbausgeglichenen Blöcke lag B im Mittel bei −0,89 Punkten (95-%-Intervall [−1,92; +0,13], p = 0,088). Die gepaarte Differenz zwischen Fuegos Bewertung und dem Endstand der Fortsetzung betrug −1,35 Punkte [−3,30; +0,60] (p = 0,17). Ein systematischer Unterschied bleibt offen.

[Einzelwerte und Bericht in #405](https://github.com/Hazeberry/Go-html-Game-MoE/pull/405) · [Gemeinsame Einordnung mit GNU Go und den Fortsetzungen](k3-zug100.md#nachtrag-zu-den-1230-stellungen-bei-zug-100)
