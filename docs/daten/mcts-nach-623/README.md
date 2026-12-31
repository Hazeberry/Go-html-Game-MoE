<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# MCTS-Untersuchung nach PR #623

Explorativer Lauf vom 31.12.2026 auf Apple M5 Pro (Virtual). Kein formaler Messlauf, keine GitHub Action, keine Änderung der Spielstandardwerte.

| Datei | Inhalt |
|---|---|
| `manifest.json` | Maschine, Stand, Budgets, Seeds und Prüfsumme der Engine |
| `suchen.jsonl.gz` | 600 neu gemessene Suchen |
| `roh.jsonl.gz` | die untransformierten Bewertungswerte dieser Suchen |
| `budgets-gleiche-zeit.json` | vor der Auswertung festgelegte Simulationszahlen für den Zeitvergleich |
| `pass.json` | Passentscheidungen der Archivfälle und der 398-Züge-Partie |
| `pass-422.json` | die 30 Entscheidungen der 422-Züge-Partie, mit Zerlegung des höchsten Kandidaten |
| `fortsetzung-ergebnis.json` | Auswertung der vorhandenen Suchen, einschließlich der 42 Netzpaare |
| `ergebnis.json` | Zählung der 422-Züge-Partie, des Skalen-Nenners und der zwölf Nachrücker |
| `bericht-kreuz.md`, `bericht-fortsetzung.md`, `bericht-422.md` | Zählung aus den Rohdaten |
| `quelle/` | Zugfolge der 398-Züge-Partie sowie JSON und SGF der 422-Züge-Partie |
| `SHA256SUMS` | Prüfsummen der Dateien in diesem Ordner |

Auswertung: `docs/mcts-nach-623-diagnose.md`.
Prüfung ohne neue Suche: `node tests/mcts-nach-623.js`.
Die Referenzsuchen der Skala 200 × 1,4, 800 × 1,4 und 1600 × 1,4 sowie `puctC` 0,7 bei Skala 200 liegen in `docs/daten/mcts-mechanismus/lauf1/suchen.jsonl.gz`.
