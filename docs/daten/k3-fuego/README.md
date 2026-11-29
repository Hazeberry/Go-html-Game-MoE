# K3 – Fuego-Bewertung nach Zug 100

Fuego bewertete alle 1.230 archivierten Stellungen. Das Mittel über 123 farbausgeglichene Seedblöcke beträgt aus Sicht von B **−0,89 Punkte** (95-%-Intervall −1,92 bis +0,13). Ein Nachteil von B ist mit Fuegos Gebietsschätzung nicht nachgewiesen.

Nach gleicher Fortsetzung lag B im Mittel 0,46 Punkte vorn. Die gepaarte Differenz Fuego minus Fortsetzung beträgt **−1,35 Punkte** (95-%-Intervall −3,30 bis +0,60). Ein systematischer Unterschied zwischen den beiden Messwerten ist mit diesen Daten offen. GNU Go schätzte auf denselben Stellungen deskriptiv −2,08 Punkte aus Sicht von B.

Die [Festlegung](../../k3-fuego.md) beschreibt die 10.000 Fuego-Simulationen je Stellung und die Auswertung. Alle 1.230 Brettprüfsummen stimmten mit dem Archiv überein. Die Messung lief lokal. Die ZIP enthält alle Einzelwerte in drei JSONL-Dateien sowie den Bericht. Die Endstände für die gepaarte Auswertung stehen im [Fortsetzungsarchiv von #404](../k3-fortsetzung/k3-fortsetzung.zip).

Aus dem Repository mit den entpackten Archiven lässt sich der Bericht mit `node auswertung/k3-fuego.js bericht PFAD_ZU_FORTSETZUNGEN/daten PFAD_ZU_FUEGO/teil-{1,2,3}.jsonl` reproduzieren.
