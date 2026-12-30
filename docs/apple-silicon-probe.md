<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Umgebungsprobe: Apple Silicon in GitHub Actions

**Stand: 30.12.2026. Gelaufen, Ergebnis im Nachtrag: offen.** Am Spiel ändert sich nichts.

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

## Nachtrag: Ergebnis vom 30.12.2026

[Lauf 52769053627](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/52769053627) auf `a0807d1e`, mit Hazeberrys Go. Im ersten Versuch bekam nur Job 1 einen Runner. Jobs 2 und 3 brach GitHub nach 15 Minuten ab („The job was not acquired by Runner of type hosted even
after multiple attempts“), ohne dass ein Schritt lief. Nach Hazeberrys zweitem Go liefen beide im Neustart durch.

Alle drei Jobs: Apple M1 (virtuell), 3 Kerne, 7 GB, arm64, Node 22.24.0. GNU Go 3.8 zählte überall drei von drei Partien wie im Archiv. Keine Suche fiel aus.

| Job | Prozesse gleichzeitig | Simulationen heute | Simulationen Punkte | Punkte/heute | Budget für 2 559 Simulationen (ms, geschätzt) |
|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 3 488 | 1 612 | 0,43 | 1 638 |
| 2 | 1 | 3 499 | 1 547 | 0,44 | 1 632 |
| 3 | 1 | 3 323 | 1 584 | 0,47 | 1 719 |
| 1 | 3 | 3 621 | 1 679 | 0,48 | 1 578 |
| 2 | 3 | 3 200 | 1 529 | 0,50 | 1 785 |
| 3 | 3 | 3 240 | 1 493 | 0,43 | 1 763 |

**Urteil nach der Tabelle oben: offen.** Der Chip war dreimal derselbe. Der größte Median mit einem Prozess (3 499) liegt aber 5,3 % über dem kleinsten (3 323), erlaubt waren 5 %. Mit drei Prozessen, wofür vorab keine Schwelle galt, sind es 13,2 %.

**Neben der Festlegung beobachtet:** Die Runner sind knapp. Job 3 wartete auch im Neustart rund fünf Minuten.

Die Zahlen stammen aus den Job-Protokollen. Die Einzelwerte je Stellung liegen nur in den Artefakten des Laufs, 30 Tage lang.
