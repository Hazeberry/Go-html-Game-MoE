<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Umgebungsprobe: Apple Silicon in GitHub Actions

**Stand: 30.12.2026. Vorbereitet, nicht gelaufen.** Der Start braucht Hazeberrys Go. Am Spiel ändert sich nichts.

## Warum

Stufe 2 von „Punkte zählen in der Suche“ soll beiden Seiten gleich viel Zeit geben. Dafür muss das Tempo der Rechner einheitlich sein. In Stufe 1 kamen auf `ubuntu-24.04` fünf CPU-Typen vor. Der heutige Bewerter brauchte dort ab Zug 201 im Mittel
69 bis 115 ms je Stein (`docs/daten/punkte-bewertung/lauf1/`). Ob `macos-15` einheitlicher ist, ist eine Hypothese.

## Was gemessen wird

Drei Jobs auf `macos-15`, jeder mit denselben Aufgaben (`auswertung/apple-silicon/probe.js`):

1. **Rechner:** Chip, Kerne, Speicher, System, Node-Version, nativ oder emuliert.
2. **GNU Go:** Version 3.8 und derselbe Stand wie im Archiv bei drei Partien aus Stufe 1.
3. **Tempo:** zwölf feste Stellungen aus Stufe 1, je vier ab Zug 211, 261 und 311. Beide Bewerter suchen dort je 2 232 ms. Einmal läuft ein Prozess allein, einmal so viele wie Kerne.

Gemeldet werden Simulationszahlen und Dauer. Gewählter Zug und Q werden nicht gelesen. Es wird keine Partie gespielt, zur Spielstärke sagt die Probe nichts.

## Wie es gelesen wird

| Beobachtung | Folge |
|---|---|
| GNU Go fehlt oder zählt anders | `macos-15` scheidet in dieser Form aus, der Job wird rot |
| Drei gleiche Chips, die Simulationszahlen des heutigen Bewerters liegen höchstens 5 % auseinander (größter durch kleinsten Median, ein Prozess) | `macos-15` als Runnerklasse für Stufe 2 vorschlagen |
| Sonst | offen, mit Hazeberry besprechen |

Drei Jobs beweisen nicht, dass immer derselbe Chip kommt. Das Budget für 2 559 Simulationen im Bericht ist eine erste lineare Schätzung für die Kosten. Die Kalibrierung von Stufe 2 ersetzt es nicht.

**Dauer:** geschätzt unter zehn Minuten je Job. Das Ergebnis kommt als Nachtrag in dieses Doc.
