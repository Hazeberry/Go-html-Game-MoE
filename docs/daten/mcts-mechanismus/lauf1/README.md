<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# MCTS-Mechanismusdiagnose, Kernlauf

Explorativer Lauf vom 31.12.2026 auf Apple M5 Pro (Virtual). Kein formaler Messlauf, keine GitHub Action, keine Änderung der Spielstandardwerte.

33 Arme, zehn Stellungen, Budgets 500, 2 500 und 10 000, Seeds 1, 2 und 3. Je Arm ist genau ein Parameter gegenüber dem Referenzarm verändert. Der erste Start schrieb keine Rohdaten. Dieser Ordner enthält den fortgesetzten Lauf, beendet um 04:54 MEZ.

| Datei | Inhalt |
|---|---|
| `manifest.json` | Maschine, Defaults, Budgets, Seeds, Arme, Prüfsumme der Engine |
| `suchen.jsonl.gz` | je Suche Zug, Prior, Besuche, Q, Tiefe, Rohbewertung, Rollout und Auswahlschritte |
| `bericht.md` | Zählung aus den Rohdaten |
| `SHA256SUMS` | Prüfsummen der Dateien in diesem Ordner |

Auswertung: `docs/mcts-mechanismus-diagnose.md`.
Wiederholen: `node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --alle`, danach `node auswertung/mcts-mechanismus/bericht.js ORDNER`. Die Auswertung liest `suchen.jsonl` oder `suchen.jsonl.gz`. `roh.jsonl.gz` ist nicht abgelegt. Prüfsumme, Commit und Aufruf stehen in `docs/mcts-mechanismus-diagnose.md`.
