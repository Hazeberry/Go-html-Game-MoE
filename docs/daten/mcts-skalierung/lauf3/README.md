<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# MCTS-Skalierung, explorative Diagnose, Lauf 3

Korrigierter Nachlauf vom 31.12.2026, 03:52 bis 03:53 MEZ, auf Apple M5 Pro (Virtual). Kein formaler Messlauf, keine GitHub Action, keine Änderung der Spielstandardwerte.

Lauf 3 untersucht nur `s29900001-z361`. In dieser Stellung hat der Gegner unmittelbar zuvor gepasst. Die Handyversion behält dabei `state.lastMove` als letzten gesetzten Stein. `pass()` setzt `lastMove` nicht zurück. Lauf 1 und Lauf 2 setzten in der Archivrekonstruktion `last` nach einem Pass auf −1. Lauf 3 übergibt `lastMove` 214, also F8.

Für diese Stellung gilt: `gegnerPasste` wahr, `zugKontext.gegnerzug` −1, `zugKontext.eigenerVorzug` 214, `lastMove` 214.

Von den zehn Stellungen der Diagnose folgt nur diese unmittelbar auf einen Pass. Die anderen neun Stellungen bleiben bei Lauf 2.

Lauf 1 und Lauf 2 bleiben unverändert.

| Datei | Inhalt |
|---|---|
| `manifest.json` | Maschine, Budgets, Seeds, Standardwerte, Prüfsumme der Engine, Hinweis auf `lastMove` |
| `bericht.md` | Zählung aus den Rohdaten dieses Nachlaufs |
| `vergleich.md` | Vergleich mit Lauf 2: Kandidaten, Wurzelkinder, Prior, Besuche, ungerundetes Q und Zugwahl |
| `SHA256SUMS` | Prüfsummen der Dateien in diesem Ordner |

Auswertung: `docs/mcts-skalierung-diagnose.md`.
`suchen.jsonl` ist nicht abgelegt. Prüfsumme, Commit und Aufruf stehen in `docs/mcts-skalierung-diagnose.md`. Wiederholen: `node auswertung/mcts-skalierung/lauf.js --aus ORDNER --stellung s29900001-z361`, danach `node auswertung/mcts-skalierung/bericht.js ORDNER`. `vergleich-lauf3.js` braucht danach die neu erzeugten `suchen.jsonl` von Lauf 2 und Lauf 3.
