# Punkte zählen in der Suche, Stufe 2: gleiches Zeitbudget

Lauf 53181782730, Werkzeug bei `8788e52e2c27a21e01af94ea9b53ca2f5192d678`, Engine und Harness bei `640d80f4edefe5974ae33dfdc227f6ccafc0e947`, Node v22.23.5.

**Gültig.** 1500 Startwerte mit je zwei Partien in 1150 Gruppen, weggefallen 0. Alles aus Sicht der Seite mit Zählvorschau, 95-%-Intervalle.

| Frage | Wert | Lesart |
|---|---:|---:|
| Punkte je Partie | +8,00 [+6,99; +9,02] | **hilft bei gleicher Suchzeit** |
| Siegquote in Prozent | 60,2 [58,7; 61,6] | Untergrenze über 48 % |
| Vergleich mit +2 Punkten (nur zur Einordnung) | +8,00 [+6,99; +9,02] | mindestens +2 Punkte belegt |

**Stufe 3 vorschlagen: ja.** Ein Vorschlag ist keine Freigabe. Der Schalter bleibt aus. Entschieden wird vor dem Runden.

## Zeit

Fairnessquotient 1,00055, zulässig 0,990 bis 1,010. Je Job Median 1,0005, kleinster 0,9981, größter 1,0044, außerhalb von 0,99 bis 1,01: 0 von 150.

| Bewerter | Suchen | T bis T + 90 ms in % | am Simulationslimit | P99 Überziehung ms | Maximum ms | Suchzeit / T |
|---|---:|---:|---:|---:|---:|---:|
| Zählvorschau | 233763 | 99,87 | 307 | 0 | 5 | 0,9995 |
| heute | 213315 | 99,73 | 581 | 0 | 2 | 0,9989 |

| Gesuchte Steine ab Zug 201: Mittel / Median / P10 / P90 | Suchzeit ms | ganzer Zug ms | Simulationen |
|---|---:|---:|---:|
| Zählvorschau | 1366 / 1355 / 929 / 1773 | 1406 / 1395 / 957 / 1821 | 2391 / 2324 / 2175 / 2536 |
| heute | 1366 / 1355 / 929 / 1764 | 1405 / 1395 / 957 / 1821 | 2735 / 2638 / 2323 / 3001 |

Zum Vergleich: auf dem Handy waren es 2559 Simulationen in 2232 ms.

## Beschreibend, ohne Lesart

- Startwerte mit mehr Punkten 1020, mit weniger 444, gleich 36. Streuung je Startwert 19,0 Punkte.
- Schlusszählung des Spiels statt GNU Go: +8,17 [+7,15; +9,19] Punkte je Partie. In 5 Startwerten nennt sie in mindestens einer Partie einen anderen Sieger.
- Länge der Partien: 374,5 Züge mit Zählvorschau auf Schwarz, 375,4 auf Weiß.
- Erster Pass ab Zug 201 im Mittel bei Zug 343,7 mit Zählvorschau, 323,5 ohne.

| Aufschlüsselung | Startwerte | Punkte je Partie | Siegquote in Prozent |
|---|---:|---:|---:|
| Zählvorschau spielt Schwarz | 1500 | +10,65 [+8,33; +12,86] | 62,9 [60,1; 65,6] |
| Zählvorschau spielt Weiß | 1500 | +5,35 [+3,02; +7,72] | 57,5 [54,6; 60,3] |
| Abstand nach Zug 200: bis 10 Punkte | 428 | +8,67 [+6,76; +10,51] | 61,1 [58,4; 63,8] |
| Abstand nach Zug 200: über 10 bis 30 Punkte | 562 | +7,79 [+6,16; +9,45] | 60,2 [57,9; 62,6] |
| Abstand nach Zug 200: über 30 Punkte | 510 | +7,67 [+6,14; +9,30] | 59,4 [57,2; 61,7] |

Bei den Farben sind Komi und Farbvorteil enthalten, erst das Mittel beider Partien hebt sie auf.

## Kalibrierungen

150 Kalibrierungen, davon 0 abgelehnt, 0 abgebrochen, 0 mit mehr als 10 % Abweichung freigegeben. T von 875 bis 1857 ms.

| Teil | ID | Nr. | Status | CPU | M | T ms | M₂ | Abweichung % | Paare | Median Sims heute, Partien | Fairness |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | kal-teil-000-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4788,5 | 1193 | 2573,0 | 0,5 | 10 | 2581,0 | 0,9995 |
| 1 | kal-teil-001-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3794,0 | 1505 | 2512,5 | 1,8 | 10 | 2611,5 | 1,0009 |
| 2 | kal-teil-002-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4409,0 | 1295 | 2594,0 | 1,4 | 10 | 2610,0 | 0,9999 |
| 3 | kal-teil-003-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4790,5 | 1192 | 2587,0 | 1,1 | 10 | 2627,5 | 1,0000 |
| 4 | kal-teil-004-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3759,5 | 1519 | 2566,0 | 0,3 | 10 | 2627,0 | 1,0006 |
| 5 | kal-teil-005-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4295,5 | 1330 | 2563,0 | 0,2 | 10 | 2634,0 | 0,9998 |
| 6 | kal-teil-006-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3830,0 | 1491 | 2554,0 | 0,2 | 10 | 2601,0 | 0,9990 |
| 7 | kal-teil-007-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3731,5 | 1531 | 2566,5 | 0,3 | 10 | 2664,0 | 1,0006 |
| 8 | kal-teil-008-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3742,5 | 1526 | 2566,5 | 0,3 | 10 | 2619,0 | 1,0002 |
| 9 | kal-teil-009-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4825,0 | 1184 | 2567,0 | 0,3 | 10 | 2599,0 | 0,9996 |
| 10 | kal-teil-010-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6245,5 | 915 | 2585,0 | 1,0 | 10 | 2519,0 | 0,9994 |
| 11 | kal-teil-011-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4844,5 | 1179 | 2554,0 | 0,2 | 10 | 2581,0 | 0,9988 |
| 12 | kal-teil-012-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3813,0 | 1498 | 2567,5 | 0,3 | 10 | 2696,0 | 1,0019 |
| 13 | kal-teil-013-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6350,0 | 899 | 2521,0 | 1,5 | 10 | 2648,0 | 1,0031 |
| 14 | kal-teil-014-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4254,5 | 1343 | 2553,0 | 0,2 | 10 | 2700,5 | 1,0017 |
| 15 | kal-teil-015-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4280,0 | 1335 | 2585,5 | 1,0 | 10 | 2602,0 | 1,0001 |
| 16 | kal-teil-016-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4815,0 | 1186 | 2569,0 | 0,4 | 10 | 2572,0 | 1,0000 |
| 17 | kal-teil-017-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3221,0 | 1773 | 2551,5 | 0,3 | 10 | 2593,0 | 0,9989 |
| 18 | kal-teil-018-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3259,5 | 1752 | 2566,0 | 0,3 | 10 | 2691,0 | 1,0007 |
| 19 | kal-teil-019-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3766,0 | 1517 | 2544,0 | 0,6 | 10 | 2609,0 | 1,0004 |
| 20 | kal-teil-020-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6191,0 | 923 | 2537,0 | 0,9 | 10 | 2736,0 | 1,0007 |
| 21 | kal-teil-021-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3255,5 | 1754 | 2591,5 | 1,3 | 10 | 2695,0 | 1,0018 |
| 22 | kal-teil-022-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4195,0 | 1362 | 2580,0 | 0,8 | 10 | 2632,0 | 1,0008 |
| 23 | kal-teil-023-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4867,5 | 1173 | 2552,5 | 0,3 | 10 | 2585,0 | 1,0016 |
| 24 | kal-teil-024-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6044,5 | 945 | 2531,5 | 1,1 | 10 | 2627,0 | 1,0008 |
| 25 | kal-teil-025-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4222,5 | 1353 | 2559,0 | 0,0 | 10 | 2676,0 | 1,0003 |
| 26 | kal-teil-026-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4256,5 | 1342 | 2551,5 | 0,3 | 10 | 2638,0 | 1,0008 |
| 27 | kal-teil-027-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3784,0 | 1509 | 2573,0 | 0,5 | 10 | 2594,0 | 1,0000 |
| 28 | kal-teil-028-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6528,5 | 875 | 2571,5 | 0,5 | 10 | 2645,0 | 0,9997 |
| 29 | kal-teil-029-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4866,0 | 1174 | 2558,5 | 0,0 | 10 | 2585,0 | 0,9992 |
| 30 | kal-teil-030-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3130,5 | 1825 | 2553,5 | 0,2 | 10 | 2688,0 | 0,9989 |
| 31 | kal-teil-031-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4223,0 | 1353 | 2610,5 | 2,0 | 10 | 2721,0 | 1,0000 |
| 32 | kal-teil-032-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3763,5 | 1518 | 2533,0 | 1,0 | 10 | 2661,0 | 1,0003 |
| 33 | kal-teil-033-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3788,5 | 1508 | 2534,5 | 1,0 | 10 | 2639,0 | 0,9988 |
| 34 | kal-teil-034-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6166,0 | 926 | 2575,0 | 0,6 | 10 | 2646,0 | 1,0004 |
| 35 | kal-teil-035-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4730,5 | 1207 | 2561,0 | 0,1 | 10 | 2610,0 | 1,0004 |
| 36 | kal-teil-036-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 5982,5 | 955 | 2511,5 | 1,9 | 10 | 2660,0 | 1,0018 |
| 37 | kal-teil-037-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3166,0 | 1804 | 2572,0 | 0,5 | 10 | 2740,0 | 1,0012 |
| 38 | kal-teil-038-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6172,0 | 925 | 2571,0 | 0,5 | 10 | 2538,5 | 0,9991 |
| 39 | kal-teil-039-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3250,5 | 1757 | 2552,5 | 0,3 | 10 | 2669,0 | 0,9992 |
| 40 | kal-teil-040-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4781,5 | 1195 | 2558,0 | 0,0 | 10 | 2655,0 | 1,0000 |
| 41 | kal-teil-041-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6973P-C | 4300,5 | 1328 | 2512,0 | 1,8 | 10 | 2642,0 | 0,9982 |
| 42 | kal-teil-042-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3727,5 | 1532 | 2549,0 | 0,4 | 10 | 2685,0 | 1,0005 |
| 43 | kal-teil-043-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3163,5 | 1805 | 2563,0 | 0,2 | 10 | 2583,0 | 0,9991 |
| 44 | kal-teil-044-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3721,5 | 1535 | 2542,5 | 0,6 | 10 | 2695,0 | 0,9998 |
| 45 | kal-teil-045-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4851,0 | 1177 | 2565,0 | 0,2 | 10 | 2654,0 | 0,9995 |
| 46 | kal-teil-046-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3076,0 | 1857 | 2578,5 | 0,8 | 10 | 2712,0 | 1,0006 |
| 47 | kal-teil-047-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3245,5 | 1760 | 2562,0 | 0,1 | 10 | 2628,0 | 0,9986 |
| 48 | kal-teil-048-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4824,5 | 1184 | 2565,5 | 0,3 | 10 | 2606,0 | 0,9983 |
| 49 | kal-teil-049-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6211,0 | 920 | 2531,5 | 1,1 | 10 | 2567,0 | 1,0014 |
| 50 | kal-teil-050-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4683,0 | 1220 | 2582,0 | 0,9 | 10 | 2593,0 | 1,0004 |
| 51 | kal-teil-051-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3791,5 | 1506 | 2562,0 | 0,1 | 10 | 2612,0 | 1,0031 |
| 52 | kal-teil-052-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3788,5 | 1508 | 2553,0 | 0,2 | 10 | 2645,5 | 1,0015 |
| 53 | kal-teil-053-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3762,0 | 1518 | 2569,0 | 0,4 | 10 | 2674,0 | 1,0003 |
| 54 | kal-teil-054-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4701,5 | 1215 | 2572,0 | 0,5 | 10 | 2643,0 | 1,0000 |
| 55 | kal-teil-055-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3241,5 | 1762 | 2555,0 | 0,2 | 10 | 2623,0 | 1,0044 |
| 56 | kal-teil-056-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4819,0 | 1185 | 2528,0 | 1,2 | 10 | 2576,0 | 1,0012 |
| 57 | kal-teil-057-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3139,0 | 1820 | 2552,5 | 0,3 | 10 | 2714,0 | 1,0017 |
| 58 | kal-teil-058-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3741,0 | 1527 | 2539,5 | 0,8 | 10 | 2644,0 | 1,0022 |
| 59 | kal-teil-059-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4015,5 | 1422 | 2463,5 | 3,7 | 10 | 2723,0 | 1,0014 |
| 60 | kal-teil-060-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4781,0 | 1195 | 2573,0 | 0,5 | 10 | 2570,0 | 1,0005 |
| 61 | kal-teil-061-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3763,5 | 1518 | 2549,0 | 0,4 | 10 | 2645,0 | 1,0001 |
| 62 | kal-teil-062-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3581,0 | 1595 | 2529,0 | 1,2 | 10 | 2686,0 | 1,0015 |
| 63 | kal-teil-063-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4167,5 | 1371 | 2564,5 | 0,2 | 10 | 2640,5 | 1,0001 |
| 64 | kal-teil-064-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3795,0 | 1505 | 2560,5 | 0,1 | 10 | 2591,0 | 0,9999 |
| 65 | kal-teil-065-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4230,5 | 1350 | 2551,0 | 0,3 | 10 | 2648,0 | 1,0007 |
| 66 | kal-teil-066-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6231,0 | 917 | 2556,5 | 0,1 | 10 | 2583,0 | 1,0014 |
| 67 | kal-teil-067-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 3724,0 | 1534 | 2573,5 | 0,6 | 10 | 2621,5 | 0,9999 |
| 68 | kal-teil-068-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6429,5 | 888 | 2561,0 | 0,1 | 10 | 2625,5 | 0,9984 |
| 69 | kal-teil-069-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3492,0 | 1636 | 2564,0 | 0,2 | 10 | 2562,0 | 1,0000 |
| 70 | kal-teil-070-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3251,5 | 1757 | 2557,0 | 0,1 | 10 | 2614,0 | 1,0004 |
| 71 | kal-teil-071-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3808,5 | 1500 | 2560,0 | 0,0 | 10 | 2660,0 | 1,0009 |
| 72 | kal-teil-072-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6162,5 | 927 | 2597,5 | 1,5 | 10 | 2692,0 | 1,0027 |
| 73 | kal-teil-073-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4801,0 | 1190 | 2575,0 | 0,6 | 10 | 2635,0 | 1,0012 |
| 74 | kal-teil-074-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4815,5 | 1186 | 2562,0 | 0,1 | 10 | 2550,5 | 1,0006 |
| 75 | kal-teil-075-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3182,0 | 1795 | 2573,0 | 0,5 | 10 | 2792,0 | 1,0000 |
| 76 | kal-teil-076-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6103,5 | 936 | 2401,0 | 6,2 | 10 | 2579,0 | 0,9991 |
| 77 | kal-teil-077-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 5947,5 | 960 | 2516,5 | 1,7 | 10 | 2615,0 | 1,0011 |
| 78 | kal-teil-078-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6028,5 | 947 | 2671,5 | 4,4 | 10 | 2835,0 | 1,0002 |
| 79 | kal-teil-079-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4742,0 | 1204 | 2585,5 | 1,0 | 10 | 2626,0 | 1,0014 |
| 80 | kal-teil-080-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 5986,5 | 954 | 2565,0 | 0,2 | 10 | 2682,0 | 1,0009 |
| 81 | kal-teil-081-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6973P-C | 4359,5 | 1310 | 2526,5 | 1,3 | 10 | 2615,0 | 1,0003 |
| 82 | kal-teil-082-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3738,0 | 1528 | 2581,0 | 0,9 | 10 | 2669,0 | 1,0016 |
| 83 | kal-teil-083-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 5994,0 | 953 | 2514,0 | 1,8 | 10 | 2696,0 | 1,0014 |
| 84 | kal-teil-084-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4209,5 | 1357 | 2573,0 | 0,5 | 10 | 2626,0 | 1,0025 |
| 85 | kal-teil-085-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6302,0 | 906 | 2492,0 | 2,6 | 10 | 2560,0 | 1,0008 |
| 86 | kal-teil-086-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3206,0 | 1782 | 2583,0 | 0,9 | 10 | 2658,5 | 0,9998 |
| 87 | kal-teil-087-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3814,5 | 1497 | 2567,0 | 0,3 | 10 | 2639,5 | 1,0006 |
| 88 | kal-teil-088-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3647,0 | 1566 | 2519,0 | 1,6 | 10 | 2678,0 | 1,0010 |
| 89 | kal-teil-089-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4266,0 | 1339 | 2580,0 | 0,8 | 10 | 2668,0 | 1,0021 |
| 90 | kal-teil-090-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 5842,5 | 978 | 2585,5 | 1,0 | 10 | 2610,0 | 1,0007 |
| 91 | kal-teil-091-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4197,5 | 1361 | 2575,0 | 0,6 | 10 | 2654,0 | 1,0005 |
| 92 | kal-teil-092-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3741,5 | 1527 | 2548,5 | 0,4 | 10 | 2642,0 | 1,0008 |
| 93 | kal-teil-093-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4743,0 | 1204 | 2565,5 | 0,3 | 10 | 2647,0 | 1,0000 |
| 94 | kal-teil-094-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4281,0 | 1334 | 2544,0 | 0,6 | 10 | 2650,0 | 1,0001 |
| 95 | kal-teil-095-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3751,5 | 1523 | 2547,0 | 0,5 | 10 | 2684,0 | 1,0014 |
| 96 | kal-teil-096-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 5214,5 | 1095 | 2627,0 | 2,7 | 10 | 2642,0 | 0,9995 |
| 97 | kal-teil-097-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3758,0 | 1520 | 2545,0 | 0,5 | 10 | 2652,0 | 1,0025 |
| 98 | kal-teil-098-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3125,0 | 1828 | 2574,0 | 0,6 | 10 | 2657,0 | 0,9997 |
| 99 | kal-teil-099-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4764,5 | 1199 | 2584,0 | 1,0 | 10 | 2651,0 | 1,0010 |
| 100 | kal-teil-100-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3127,0 | 1827 | 2560,0 | 0,0 | 10 | 2630,0 | 1,0021 |
| 101 | kal-teil-101-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4293,0 | 1330 | 2572,0 | 0,5 | 10 | 2585,0 | 0,9989 |
| 102 | kal-teil-102-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 3751,5 | 1523 | 2563,0 | 0,2 | 10 | 2617,0 | 1,0000 |
| 103 | kal-teil-103-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3763,5 | 1518 | 2529,0 | 1,2 | 10 | 2667,0 | 0,9981 |
| 104 | kal-teil-104-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4226,0 | 1352 | 2552,5 | 0,3 | 10 | 2639,0 | 0,9991 |
| 105 | kal-teil-105-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3137,0 | 1821 | 2546,5 | 0,5 | 10 | 2577,5 | 0,9991 |
| 106 | kal-teil-106-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3780,0 | 1511 | 2553,5 | 0,2 | 10 | 2605,0 | 0,9996 |
| 107 | kal-teil-107-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6203,0 | 921 | 2641,5 | 3,2 | 10 | 2669,0 | 1,0009 |
| 108 | kal-teil-108-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4854,5 | 1177 | 2563,5 | 0,2 | 10 | 2572,0 | 0,9983 |
| 109 | kal-teil-109-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6973P-C | 4391,0 | 1301 | 2572,0 | 0,5 | 10 | 2683,5 | 1,0008 |
| 110 | kal-teil-110-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3239,5 | 1763 | 2562,5 | 0,1 | 10 | 2650,0 | 1,0019 |
| 111 | kal-teil-111-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4214,0 | 1355 | 2548,0 | 0,4 | 10 | 2720,0 | 1,0008 |
| 112 | kal-teil-112-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3725,0 | 1533 | 2543,5 | 0,6 | 10 | 2604,0 | 0,9992 |
| 113 | kal-teil-113-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3763,5 | 1518 | 2572,0 | 0,5 | 10 | 2628,5 | 0,9999 |
| 114 | kal-teil-114-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4240,0 | 1347 | 2556,0 | 0,1 | 10 | 2587,0 | 1,0000 |
| 115 | kal-teil-115-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4823,5 | 1184 | 2532,0 | 1,1 | 10 | 2571,0 | 1,0017 |
| 116 | kal-teil-116-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3793,5 | 1506 | 2573,0 | 0,5 | 10 | 2642,0 | 1,0017 |
| 117 | kal-teil-117-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4253,5 | 1343 | 2581,5 | 0,9 | 10 | 2665,5 | 1,0015 |
| 118 | kal-teil-118-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6274,0 | 910 | 2505,5 | 2,1 | 10 | 2567,0 | 1,0000 |
| 119 | kal-teil-119-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4311,0 | 1325 | 2575,0 | 0,6 | 10 | 2584,0 | 1,0013 |
| 120 | kal-teil-120-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4216,5 | 1355 | 2571,5 | 0,5 | 10 | 2670,0 | 1,0005 |
| 121 | kal-teil-121-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6973P-C | 3889,5 | 1468 | 2563,5 | 0,2 | 10 | 2741,0 | 1,0000 |
| 122 | kal-teil-122-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3082,0 | 1853 | 2574,0 | 0,6 | 10 | 2680,0 | 1,0038 |
| 123 | kal-teil-123-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4208,0 | 1357 | 2562,5 | 0,1 | 10 | 2663,0 | 1,0025 |
| 124 | kal-teil-124-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4751,0 | 1202 | 2552,5 | 0,3 | 10 | 2598,5 | 1,0008 |
| 125 | kal-teil-125-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3104,5 | 1840 | 2571,5 | 0,5 | 10 | 2670,0 | 1,0002 |
| 126 | kal-teil-126-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 5900,5 | 968 | 2621,0 | 2,4 | 10 | 2692,5 | 1,0028 |
| 127 | kal-teil-127-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 3777,0 | 1512 | 2558,0 | 0,0 | 10 | 2599,0 | 1,0012 |
| 128 | kal-teil-128-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3333,5 | 1713 | 2553,0 | 0,2 | 10 | 2657,0 | 1,0010 |
| 129 | kal-teil-129-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3575,5 | 1597 | 2540,5 | 0,7 | 10 | 2794,0 | 1,0018 |
| 130 | kal-teil-130-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3742,0 | 1526 | 2571,0 | 0,5 | 10 | 2670,5 | 0,9990 |
| 131 | kal-teil-131-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4793,5 | 1192 | 2552,0 | 0,3 | 10 | 2656,0 | 1,0000 |
| 132 | kal-teil-132-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4784,5 | 1194 | 2566,5 | 0,3 | 10 | 2661,0 | 1,0002 |
| 133 | kal-teil-133-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4289,0 | 1332 | 2574,0 | 0,6 | 10 | 2658,5 | 1,0004 |
| 134 | kal-teil-134-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6146,5 | 929 | 2559,0 | 0,0 | 10 | 2693,0 | 0,9991 |
| 135 | kal-teil-135-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4192,5 | 1362 | 2587,5 | 1,1 | 10 | 2713,0 | 0,9996 |
| 136 | kal-teil-136-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6266,0 | 912 | 2559,5 | 0,0 | 10 | 2650,0 | 1,0019 |
| 137 | kal-teil-137-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4245,5 | 1345 | 2583,5 | 1,0 | 10 | 2687,5 | 1,0006 |
| 138 | kal-teil-138-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4797,5 | 1191 | 2570,0 | 0,4 | 10 | 2620,0 | 0,9992 |
| 139 | kal-teil-139-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 3795,0 | 1505 | 2552,0 | 0,3 | 10 | 2633,0 | 1,0002 |
| 140 | kal-teil-140-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3172,0 | 1801 | 2584,5 | 1,0 | 10 | 2645,0 | 1,0012 |
| 141 | kal-teil-141-1-1 | 1 | freigegeben | AMD EPYC 9V45 96-Core Processor | 6059,0 | 943 | 2586,0 | 1,1 | 10 | 2665,0 | 1,0018 |
| 142 | kal-teil-142-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3743,0 | 1526 | 2575,0 | 0,6 | 10 | 2626,0 | 1,0013 |
| 143 | kal-teil-143-1-1 | 1 | freigegeben | INTEL(R) XEON(R) PLATINUM 8573C | 3182,5 | 1795 | 2566,0 | 0,3 | 10 | 2631,5 | 1,0037 |
| 144 | kal-teil-144-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6975P-C | 4140,5 | 1379 | 2578,0 | 0,7 | 10 | 2719,0 | 1,0003 |
| 145 | kal-teil-145-1-1 | 1 | freigegeben | Intel(R) Xeon(R) 6973P-C | 4343,0 | 1315 | 2514,0 | 1,8 | 10 | 2577,5 | 0,9998 |
| 146 | kal-teil-146-1-1 | 1 | freigegeben | Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz | 3315,0 | 1723 | 2538,0 | 0,8 | 10 | 2618,0 | 0,9985 |
| 147 | kal-teil-147-1-1 | 1 | freigegeben | AMD EPYC 9V74 80-Core Processor | 4861,0 | 1175 | 2570,5 | 0,4 | 10 | 2596,0 | 1,0008 |
| 148 | kal-teil-148-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3810,0 | 1499 | 2557,0 | 0,1 | 10 | 2618,0 | 1,0007 |
| 149 | kal-teil-149-1-1 | 1 | freigegeben | AMD EPYC 7763 64-Core Processor | 3757,5 | 1520 | 2566,0 | 0,3 | 10 | 2674,0 | 1,0023 |

In den Partien wird der Baum übernommen, in der Kalibrierung nicht. Die Mediane können deshalb voneinander abweichen.

## Aufwand

Kalibrierungen 19,77 h, fertige Paare 188,41 h, verworfene Arbeit 0,00 h. Abbrüche 0, Fehlstarts 0 (davon nach dem Anhalten 0), vor der Registrierung abgebrochene Starts 0, verworfene Paarversuche 0. Alle Jobs zusammen laut Actions 211,89 h.
