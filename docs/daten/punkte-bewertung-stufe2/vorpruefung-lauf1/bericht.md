# Punkte zählen in der Suche, Stufe 2: technische Vorprüfung

Lauf 53174174405, Werkzeug bei `bf3d0576cda943988ca67849d23519d42a6a8d93`, Engine bei `640d80f4edefe5974ae33dfdc227f6ccafc0e947`, Referenz `261884be53f901dfe4de25016cf4b7a6e6b792a6`, Runner `ubuntu-24.04`.

**Bestanden.** Der Hauptlauf braucht trotzdem den datierten Nachtrag und ein eigenes Go.

## Ausfälle und Fehlstarts

Keine protokolliert.

## Zählfunktion

2200 Bretter (1000 künstliche, 1200 Rollout-Enden). Median der Quotienten neu durch bisher 0,2475, Zeitersparnis 75,3 %. Je Brett bisher 497,1 µs, neu 122,9 µs.

Einzelne Quotienten: 0,2470 / 0,2473 / 0,2462 / 0,2487 / 0,2478 / 0,2482 / 0,2488 / 0,2459 / 0,2476 / 0,2449. Eine Mindestersparnis gibt es nicht.

## Kalibrierung

10 abgeschlossen, 0 verfehlen das Ziel (95-%-Intervall für den Anteil 0 bis 31 %), 0 über der Obergrenze.

| Job | ID | Status | CPU | Node | M | T ms | M₂ | Abweichung % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | kal-job-01-1-1 | bestätigt | AMD EPYC 7763 64-Core Processor | v22.23.5 | 3760,0 | 1519 | 2558,5 | 0,0 |
| 2 | kal-job-02-1-1 | bestätigt | AMD EPYC 9V45 96-Core Processor | v22.23.5 | 5922,0 | 964 | 2637,5 | 3,1 |
| 3 | kal-job-03-1-1 | bestätigt | INTEL(R) XEON(R) PLATINUM 8573C | v22.23.5 | 3560,0 | 1604 | 2554,5 | 0,2 |
| 4 | kal-job-04-1-1 | bestätigt | INTEL(R) XEON(R) PLATINUM 8573C | v22.23.5 | 3067,0 | 1862 | 2526,5 | 1,3 |
| 5 | kal-job-05-1-1 | bestätigt | AMD EPYC 7763 64-Core Processor | v22.23.5 | 3772,5 | 1514 | 2556,0 | 0,1 |
| 6 | kal-job-06-1-1 | bestätigt | AMD EPYC 9V45 96-Core Processor | v22.23.5 | 6335,5 | 902 | 2609,5 | 2,0 |
| 7 | kal-job-07-1-1 | bestätigt | AMD EPYC 9V74 80-Core Processor | v22.23.5 | 4773,0 | 1197 | 2562,0 | 0,1 |
| 8 | kal-job-08-1-1 | bestätigt | INTEL(R) XEON(R) PLATINUM 8573C | v22.23.5 | 3215,0 | 1777 | 2557,5 | 0,1 |
| 9 | kal-job-09-1-1 | bestätigt | INTEL(R) XEON(R) PLATINUM 8573C | v22.23.5 | 3102,5 | 1841 | 2586,5 | 1,1 |
| 10 | kal-job-10-1-1 | bestätigt | Intel(R) Xeon(R) 6975P-C | v22.23.5 | 4328,5 | 1320 | 2576,0 | 0,7 |

## Vergleich vollständiger Suchen

A: heute. B: bisherige Zählung. C: schnellere Zählung. Alle mit dem T ihres Runners.

Fairnessquotient C durch A 1,00000, zulässig 0,99 bis 1,01 (vorläufig). Je Job 1: 1,00000, 2: 1,00000, 3: 1,00000.

| Bewerter | Suchen | T bis T + 90 ms in % | am Simulationslimit | P99 Überziehung ms | Maximum ms | Suchzeit / T |
|---|---:|---:|---:|---:|---:|---:|
| Job 1, A | 120 | 100,00 | 0 | 0 | 0 | 1,0000 |
| Job 1, B | 120 | 100,00 | 0 | 1 | 1 | 1,0001 |
| Job 1, C | 120 | 100,00 | 0 | 0 | 0 | 1,0000 |
| Job 2, A | 120 | 100,00 | 0 | 0 | 0 | 1,0000 |
| Job 2, B | 120 | 100,00 | 0 | 0 | 1 | 1,0000 |
| Job 2, C | 120 | 100,00 | 0 | 0 | 0 | 1,0000 |
| Job 3, A | 120 | 100,00 | 0 | 0 | 0 | 1,0000 |
| Job 3, B | 120 | 100,00 | 0 | 1 | 1 | 1,0001 |
| Job 3, C | 120 | 100,00 | 0 | 0 | 0 | 1,0000 |
| alle, A | 360 | 100,00 | 0 | 0 | 0 | 1,0000 |
| alle, B | 360 | 100,00 | 0 | 1 | 1 | 1,0001 |
| alle, C | 360 | 100,00 | 0 | 0 | 0 | 1,0000 |

| Simulationen: Median / P10 / P90 | A | B | C | C/B | C/A |
|---|---:|---:|---:|---:|---:|
| Job 1 | 2573 / 2285 / 2958 | 1351 / 1158 / 2041 | 2296 / 2178 / 2495 | 1,746 / 1,093 / 1,969 | 0,880 / 0,823 / 0,978 |
| Job 2 | 2553 / 2311 / 2891 | 1358 / 1157 / 2050 | 2319 / 2199 / 2493 | 1,738 / 1,123 / 1,990 | 0,902 / 0,828 / 1,008 |
| Job 3 | 2558 / 2246 / 3032 | 1390 / 1180 / 2074 | 2297 / 2115 / 2536 | 1,676 / 1,102 / 1,916 | 0,876 / 0,818 / 0,992 |
| alle | 2567 / 2272 / 2979 | 1377 / 1167 / 2050 | 2298 / 2151 / 2510 | 1,721 / 1,106 / 1,966 | 0,888 / 0,821 / 0,992 |

Median der A-Suchen neben M₂: Job 1 2572,5 neben 2558,5, Job 2 2552,5 neben 2637,5, Job 3 2557,5 neben 2554,5.

## Kosten des Hauptlaufs nach §7, neu gerechnet

|  | T ms | späte Suchen h | mittlerer Teil min | Teil mit 400 späten Suchen je Partie min | Kalibrierung je Job min |
|---|---:|---:|---:|---:|---:|
| kleinstes T | 902 | 110,3 | 44,1 | 120,3 | 6,3 |
| mittleres T | 1450 | 177,4 | 70,9 | 193,3 | 7,4 |
| größtes T | 1862 | 227,8 | 91,1 | 248,3 | 8,2 |

Einrichtung, Eröffnungen, GNU Go und Wiederanläufe kommen hinzu. Ein Job hat höchstens 350 Minuten.
