<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# MCTS-Mechanismusdiagnose, erweiterte Stichprobe

Explorativer Nachlauf vom 31.12.2026, 04:56 bis 05:05 MEZ, auf Apple M5 Pro (Virtual). Getrennt vom Kernlauf. Kein formaler Messlauf.

40 Stellungen nach `docs/mcts-mechanismus-auswahl.md`, Budget 2 500, Seeds 1, 2 und 3. Arme: Referenz, Prior 9, Wurzel 64, Skala 1600, Rollout 96. Die Wahl dieser Arme ist explorativ und folgte dem Kernlauf.

| Datei | Inhalt |
|---|---|
| `manifest.json` | Maschine, Defaults, Budget, Seeds, Prüfsumme der Engine |
| `suchen.jsonl.gz` | je Suche Zug, Prior, Besuche, Q, Tiefe und Auswahlschritte |
| `roh.jsonl.gz` | die untransformierten Bewertungswerte jeder Suche |
| `bericht.md` | Zählung aus den Rohdaten dieses Ordners |
| `SHA256SUMS` | Prüfsummen der Dateien in diesem Ordner |

Die Stellungen stehen in `docs/daten/mcts-mechanismus/auswahl.json`.
