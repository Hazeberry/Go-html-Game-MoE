<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# MCTS-Skalierung, explorative Diagnose, Lauf 1

Am 31.12.2026 von 02:38 bis 02:43 MEZ auf Apple M5 Pro (Virtual). Kein formaler Messlauf, keine GitHub Action, keine Änderung der Spielstandardwerte.

Die Engine ist `index.html` von `main` (`a0807d1`), SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`. Feste Simulationszahlen galten nur zur Laufzeit.

| Datei | Inhalt |
|---|---|
| `manifest.json` | Maschine, Budgets, Seeds, Standardwerte, Prüfsumme der Engine |
| `suchen.jsonl` | je Stellung die GNU-Go-Liste und die Kandidatenbewertung, je Suche Zug, Besuche, Q, Tiefe und Zeit |
| `bericht.md` | Zählung aus den Rohdaten |
| `gnugo-endspiel.json` | Gegenfrage, weil `top_moves` in zwei Endspielstellungen leer blieb |
| `SHA256SUMS` | Prüfsummen der Dateien in diesem Ordner |

Auswertung: `docs/mcts-skalierung-diagnose.md`.
Wiederholen: `node auswertung/mcts-skalierung/lauf.js --aus ORDNER`, danach `node auswertung/mcts-skalierung/bericht.js ORDNER`.
