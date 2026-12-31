<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Auswahlregel der erweiterten Stichprobe

Festgehalten am 31.12.2026, bevor eine Suche der Mechanismusdiagnose auf diesen Stellungen lief. Die Regel gilt nur für die explorative Erweiterung. Sie ist keine Vorabfestlegung einer Stärkemessung.

## Quelle

Weitere Archivpartien aus `docs/daten/eigene-freiheiten/messung-lauf1/partien.jsonl.gz`. Die beiden Partien der Skalierungsdiagnose, Seed 29900000 Nummer 1 und Seed 29900001 Nummer 2, bleiben draußen.

## Regel

1. Die Partien werden nach aufsteigendem Seed gelesen.
2. Eine Partie kommt nur in Frage, wenn sie mindestens 280 Halbzüge hat und der Halbzug selbst kein Pass ist.
3. Aus jeder genommenen Partie stammt genau eine Stellung. Die Phase folgt dem Rest des Seeds modulo 5:
   - 0: Halbzug 21, Eröffnung
   - 1: Halbzug 81, Mittelspiel
   - 2: Halbzug 161, Mittelspiel
   - 3: Halbzug 241, Übergang
   - 4: Halbzug 281, Endspiel
4. Ist der so bestimmte Halbzug ein Pass oder auf der heutigen Engine nicht rekonstruierbar, rückt die Stellung auf den nächsten Halbzug derselben Partie, höchstens acht Halbzüge weit. Bleibt sie unbrauchbar, fällt die Partie aus.
5. Die ersten 40 gültigen Stellungen in Seed-Reihenfolge bilden die erweiterte Stichprobe.
6. Ausgeglichen und entschieden wird erst nach der Rekonstruktion und vor jeder Suche festgehalten: `evaluateBoard` der Seite am Zug, Betrag unter 40 gilt als ausgeglichen, sonst als entschieden. Diese Einteilung ändert die Auswahl nicht.

Die erweiterte Stichprobe wird getrennt von den zehn Stellungen der Skalierungsdiagnose ausgewertet. Seeds zählen nicht als zusätzliche Stellungen.

## Gezogen, bevor eine Suche auf diesen Stellungen lief

40 Stellungen, kein Ausfall. Eröffnung 6, Mittelspiel 18, Übergang 8, Endspiel 8. Ausgeglichen 12, entschieden 28. Schwarz am Zug 39, Weiß 1, weil die gewählten Halbzüge ungerade sind. Die Regel wurde nach dieser Zusammensetzung nicht geändert. Die Liste steht in [`daten/mcts-mechanismus/auswahl.json`](daten/mcts-mechanismus/auswahl.json).
