<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Endspiel-Netz und Brettsymmetrie: Bericht von Lauf 49273437345

Unveränderte Ausgabe von `lauf.js bericht` aus dem Joblog (Job 151601748695), gelesen über die GitHub-API am 14.12.2026. Workflow auf `main` bei `17553e00e7fc20e76587b23befd78a74ec4890cd`, Messstand `8555d646bfd98243e03d07f4ba0692199dbce328`. Rohzeilen, `ergebnis.json` und Wiederholung liegen im Actions-Artefakt `netz-symmetrie-bericht` (ID 16743774890, 483 017 Byte, `sha256:f07a09796f9f7269a77efc22700e03356453d2d0d5e122e603e0822a99e09ec5`, läuft am 14.03.2027 ab); aus der Sitzung war dessen Speicher-Host nicht erreichbar.

---

# Endspiel-Netz und Brettsymmetrie, Lauf

**Gültigkeit: gültig**

Messstand `8555d646bfd98243e03d07f4ba0692199dbce328` (index.html SHA-256 `89c81af83ef91f1d8f0c9cfd410c00bbf5c5d61173f939db6662dbf6fd2d6378`). Stellungen erwartet 4800, Zeilen 4800, ausgewertet 4800, keine Wurzel 0, Fehler 0. Keine Wurzel nur in einem Teil der Ausrichtungen: N 0, K 0. Unerreichbare Zweige erreicht: 0 und 0 (erwartet 0).

## Primär: Spitze stabil, Partieebene (N gegen K, evalStreuung 0)

Partien 160 (ohne auswertbare Stellung 0); D > 0: 160, D < 0: 0, D = 0 (außerhalb des Tests): 0. Exakter Vorzeichentest p = 1,4 · 10⁻⁴⁸; Anteil D > 0 unter D ≠ 0: 1 [0,977; 1]. Lesart: N instabiler (Netz macht die Spitze abhängig von der Ausrichtung).

**Sensitivitätsanalyse ohne `fuego-siege-D`:** Partien 120 (ohne auswertbare Stellung 0); D > 0: 120, D < 0: 0, D = 0 (außerhalb des Tests): 0. Exakter Vorzeichentest p = 1,5 · 10⁻³⁶; Anteil D > 0 unter D ≠ 0: 1 [0,97; 1]. Lesart: N instabiler (Netz macht die Spitze abhängig von der Ausrichtung).

Stellungsebene, beschreibend: nur N instabil 3571, nur K instabil 0, beide instabil 1, beide stabil 1228; McNemar p = 0 (ohne Urteil). Anteil Spitze nicht stabil: N 0,744 [0,732; 0,756], K 0 [0; 0,001].

| Archiv | nur N instabil | nur K instabil | beide instabil | beide stabil |
|---|---:|---:|---:|---:|
| fuego-siege-D | 893 | 0 | 0 | 307 |
| leeres-brett-g-D | 886 | 0 | 0 | 314 |
| muster-ohne-vorgabe-f-D | 894 | 0 | 1 | 305 |
| muster-ohne-vorgabe-g-D | 898 | 0 | 0 | 302 |

| Phase (Zug) | nur N instabil | nur K instabil | beide instabil | beide stabil |
|---|---:|---:|---:|---:|
| 81–120 | 1250 | 0 | 0 | 350 |
| 121–160 | 1188 | 0 | 1 | 411 |
| 161–200 | 1133 | 0 | 0 | 467 |

## Sekundär (beschreibend)

**Netz direkt (N):** größte Gesamtvariationsdistanz von q gegenüber der Identität: Median 0,3641, p90 0,4457, Max 0,6269 (n = 4800). Netz-Spitzenpunkt nicht in allen Ausrichtungen gleich: 3703; vier beste Netzpunkte nicht gleich: 4755.

**Wurzel:** Menge der 16 Kinder nicht gleich: N 4626 (davon mit Gleichstand an Rang 16: 125), K 420 (davon mit Gleichstand: 393). Verhältnis größtes/kleinstes Startgewicht des Spitzenzugs der Identität: N Median 2,376, p90 4,37, Max 16,049; K Median 1, p90 1, Max 1,537.

**Zuordnung der 3572 instabilen Spitzen in N:** Netz-Spitzenpunkt wechselt 3528; Menge der Kinder wechselt 3449.

**Symmetrie der Heuristik (K):** Scores nicht in allen Ausrichtungen gleich in 500 Stellungen.

## Robustheit (N′ gegen K′, evalStreuung 1,00, beschreibend)

Partien 160 (ohne auswertbare Stellung 0); D > 0: 160, D < 0: 0, D = 0 (außerhalb des Tests): 0. Exakter Vorzeichentest p = 1,4 · 10⁻⁴⁸; Anteil D > 0 unter D ≠ 0: 1 [0,977; 1]. Lesart: N2 instabiler (Netz macht die Spitze abhängig von der Ausrichtung).

Ohne `fuego-siege-D`: Partien 120 (ohne auswertbare Stellung 0); D > 0: 120, D < 0: 0, D = 0 (außerhalb des Tests): 0. Exakter Vorzeichentest p = 1,5 · 10⁻³⁶; Anteil D > 0 unter D ≠ 0: 1 [0,97; 1]. Lesart: N2 instabiler (Netz macht die Spitze abhängig von der Ausrichtung).

Stellungsebene: nur N′ instabil 3476, nur K′ instabil 24, beide 96, keine 1204.


Gemessen ist eine Abhängigkeit von der Ausrichtung, keine Spielstärke (docs/netz-symmetrie-vorabfestlegung.md §1, §8).
