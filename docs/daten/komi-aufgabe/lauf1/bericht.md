# Komi und strukturelle Aufgabe: Häufigkeit und Art

Vorabfestlegung: `docs/komi-aufgabe-vorabfestlegung.md`. Beschreibend, ohne Test. Standardbedingungen mit einer Abweichung: Aufgabe an. Das „Komi“ der Klassen meint den Stand an der Aufgabestellung nach GNU Go `estimate_score` mit Komi 7,5 und 0.

Commit `ec417085a1f5f9ed5911099210384cfacdb950e5`, `index.html` SHA-256 `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`. 1000 Partien (Seeds 29600000 bis 29600999), davon 21 am Zug-Limit ohne Aufgabe.

## Gültigkeit je Teil

| Teil | Zustand | Grund |
| --- | --- | --- |
| Eingaben und Stand | gültig |  |
| Zuordnung | gültig |  |
| Schiedsrichter | gültig |  |
| Reproduzierbarkeit | gültig |  |

Alle Teile gültig.

## Häufigkeit je Farbe des Aufgebenden

|  | Schwarz | Weiß | gesamt |
| --- | --- | --- | --- |
| Partien (N) | 1000 | 1000 | 1000 |
| Aufgaben insgesamt | 234 | 388 | 622 |
| davon nach Q (nicht Gegenstand) | 234 | 388 | 622 |
| strukturelle Aufgaben (n) | 0 | 0 | 0 |
| „alle Züge todgeboren“-Pässe | 0 | 0 | 0 |
| K-A | 0 | 0 | 0 |
| K-G | 0 | 0 | 0 |
| K-B | 0 | 0 | 0 |
| K-C | 0 | 0 | 0 |
| ohne Urteil | 0 | 0 | 0 |

### Quoten mit zwei Nennern (zweiseitig exaktes Clopper-Pearson 95 %; bei 0 Treffern zusätzlich einseitig exakt)

| Quote | Schwarz | Weiß | gesamt |
| --- | --- | --- | --- |
| n / N | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % |
| K-A/N | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % |
| K-A/n | 0 von 0: entfällt (Nenner 0) | 0 von 0: entfällt (Nenner 0) | 0 von 0: entfällt (Nenner 0) |
| K-A+K-G/N | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % |
| K-A+K-G/n | 0 von 0: entfällt (Nenner 0) | 0 von 0: entfällt (Nenner 0) | 0 von 0: entfällt (Nenner 0) |
| K-A+K-G+K-B/N | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % | 0 von 1000 = 0,00 % [0,00 %; 0,37 %]; einseitige obere 95-%-Grenze 0,30 % |
| K-A+K-G+K-B/n | 0 von 0: entfällt (Nenner 0) | 0 von 0: entfällt (Nenner 0) | 0 von 0: entfällt (Nenner 0) |

„Pässe“ sind alle Pässe mit der Begründung „alle Legalen Züge todgeboren“, auch ohne Aufgabe (Frage B); über verpasste Aufgaben sagt die Zahl nichts.

## K-A, K-G und K-B einzeln

Keine.

Gegenprobe der App-Zählung: 0 von 0 Klassen gleich (Befund, kein Kriterium).

## Kontrolle: 20 Wiederholungen mit dem ursprünglichen Seed (zählen im Nenner nicht)

| Seed | gleich | abweichend |
| --- | --- | --- |
| 29600000 | ja |  |
| 29600001 | ja |  |
| 29600002 | ja |  |
| 29600003 | ja |  |
| 29600004 | ja |  |
| 29600005 | ja |  |
| 29600006 | ja |  |
| 29600007 | ja |  |
| 29600008 | ja |  |
| 29600009 | ja |  |
| 29600010 | ja |  |
| 29600011 | ja |  |
| 29600012 | ja |  |
| 29600013 | ja |  |
| 29600014 | ja |  |
| 29600015 | ja |  |
| 29600016 | ja |  |
| 29600017 | ja |  |
| 29600018 | ja |  |
| 29600019 | ja |  |

## Lesart

Beschreibt, wie oft die KI unter diesen Bedingungen (Selbstspiel, 120 Simulationen, ohne Vorgabe) strukturell aufgibt und wie oft sie dabei laut GNU Go nur wegen des Komis vorn lag (K-A). „Keine gefunden“ heißt nicht „kommt nicht vor“. Die Häufigkeit gilt nicht für Menschen gegen die KI. K-C heißt nur „laut Flächenwertung zum Aufgabezeitpunkt hinten“, nicht „berechtigt“. Eine Änderung am Spiel braucht eine eigene Vorabfestlegung und ein Go.
