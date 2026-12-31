<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# MCTS-Vertiefung Teil 4

Explorativer Lauf vom 31.12.2026 auf Apple M5 Pro (Virtual). Kein formaler Messlauf, keine Änderung der Spielstandardwerte.

| Datei | Inhalt |
|---|---|
| `stellungen.csv`, `stellungen.json` | die 59 rekonstruierten Stellungen |
| `konfiguration.json` | vor der Suche festgelegte Matrix und Schwellen |
| `suchen.jsonl.gz` | 1500 gültige Suchen |
| `prior-null.csv`, `prior-gegen-mcts.csv` | P0 und der Vergleich mit den Suchbudgets |
| `spielphasen.csv`, `bewertungsgruppen.csv`, `taktische-merkmale.csv` | Einteilung vor der Auswertung |
| `prior-abweichungen.csv`, `grenzfall-404.csv`, `grenzfall-416.csv` | Abweichungen vom höchsten Prior |
| `puct-mit-nachruecken.csv`, `rave-vergleich.csv` | PUCT mit Nachrücken und RAVE |
| `priorabhaengigkeit.csv`, `effizienz.csv`, `laufzeiten.csv` | Priorbindung, Effizienz und Zeiten |
| `wurzel.csv`, `suchverlauf.csv` | Wurzelkinder und Schnappschüsse |
| `auswertung.json`, `detail.json`, `zeit-seriell.json` | abgeleitete Zählung |
| `bericht.md` | lokaler Untersuchungsbericht |
| `diagramme/` | beschreibende Diagramme |
| `SHA256SUMS` | Prüfsummen der Dateien in diesem Ordner |

Auswertung: `docs/mcts-vertiefung-4-diagnose.md`.
Prüfung ohne neue Suche: `node tests/mcts-vertiefung-4.js`.
