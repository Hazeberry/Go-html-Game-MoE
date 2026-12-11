<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Zeitprobe Endspiel-Nachbewertung (Lauf 48712801016)

Unveränderter Auszug aus dem Joblog (Job 149740010654, Schritt „Zeitprobe an 20 Stellungen des Entwicklungsteils“), gelesen über die GitHub-API am 11.12.2026. Workflow auf `main` bei `584dcda959bdc0f4c8b8afde53f4eae7a6dba585`, Messstand `8555d646bfd98243e03d07f4ba0692199dbce328`. Runner: Node v22.23.5, 4 Kerne, AMD EPYC 7763.

Die Rohzeilen (`probe.jsonl`) liegen nur im Actions-Artefakt `endspiel-nachbewertung-zeitprobe` (ID 16486363073, 415 089 Byte, `sha256:7193eae8337f0f1a5c9ede4744dad8ce286e01ecfcf361bc0dd038cb6d21e2c0`, läuft am 11.03.2027 ab). Aus dieser Sitzung war der Speicher-Host der Artefakte nicht erreichbar; die Zahlen unten sind die Ausgabe des Werkzeugs im Log. Zahlen mit drei Nachkommastellen stehen dort mit Dezimalpunkt (56.500 = 56,5 ms).

---

## Zeitprobe Endspiel-Nachbewertung

20 Stellungen (Entwicklungsteil), 20 mit Wurzel, 0 Fehler, 0 ohne Wurzel.

| ms je Stellung | Median | p90 | Max |
|---|---:|---:|---:|
| Baseline (ein Aufruf bis zur Wurzel) | 56.500 | 64 | 168 |
| Nachbewertung (16 Antworten, Flächen) | 957 | 1149 | 1212 |
| volle Suche, 120 Simulationen | 103.500 | 124 | 175 |

Faktor Nachbewertung / volle Suche (Median): 9.246.

Hochrechnung: im Mittel 1137 ms je Stellung mit allen drei Teilen, für 2 400 Prüfstellungen rund 0,76 Stunden seriell (Stichprobe von 20 Stellungen, nicht ausgemessen).

Zeiten eines Actions-Runners, keine Handyzeiten (docs/zeitbudget.md). Keine Aussage über das Ergebnis der Nachbewertung.
