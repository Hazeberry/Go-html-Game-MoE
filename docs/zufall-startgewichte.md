# Wie oft verändert Zufall die Zugwahl auf „Schwer“?

Explorative Containerdiagnose vom 14.12.2026. In 6 von 160 Vergleichen
wählte Schwarz einen anderen Zug, wenn der Zufall bei Gleichstand weiter
die Auswahl der acht inneren Kandidaten bestimmte, aber aus der Berechnung
ihrer Startgewichte entfiel. Fünf dieser sechs Fälle stammen aus dem nach
Siegen ausgewählten Archiv `fuego-siege-D`. Die Qualität der anderen Züge
und die Spielstärke bleiben offen.

## Drei getrennte Eingriffe gegenüber dem Original

| Eingriff | Andere Zugwahl | Betroffene Stellungen von 80 |
|---|---:|---:|
| Neue Zufallswerte der vier Bewertungsexperten an der Wurzel | 4/160 | 3 |
| Neue Zufallswerte von quickEval beim Ausbau innerer Knoten | 11/160 | 10 |
| Innere Startgewichte aus den Grundwerten nach der Kandidatenauswahl | 6/160 | 6 |

Die vier Experten verwenden `evalStreuung`. Beim Ausbau im Baum addiert
`quickEval` unabhängig davon einen Wert in [0, 5). Die Grundwerte sind
Vielfache von fünf. Abrunden auf das nächstkleinere oder gleiche Vielfache
entfernt den Zusatz. Im dritten Eingriff geschieht das erst nach dem
Sortieren. Bei acht gleichen Grundwerten erhält jedes Kind 1/8.
Im Original erzeugt die Skalierung über die Spannweite bei verschiedenen
Zufallswerten ein Verhältnis von exp(3) ≈ 20,1 zwischen höchstem und
niedrigstem Gewicht. Die Rollout-Bewertung bleibt in allen Armen gleich.

## Kandidatenauswahl und Gewichte

| Bei neuer Zufallsziehung | Wurzeln (160) | Innere Knoten (5 794) |
|---|---:|---:|
| Kandidatenmenge wechselt | 12 (7,5 %) | 4 875 (84,1 %) |
| Zug mit höchstem Startgewicht wechselt | 2 (1,3 %) | 1 650 (28,5 %) |
| Mindestens ein gemeinsamer Zug ändert sich um ≥ 5 Prozentpunkte | 0 | 834 (14,4 %) |

Vor dem Endspiel-Netz änderte sich die Auswahl der ersten 16 ebenfalls
12-mal. Der größte Unterschied für einen gemeinsamen Wurzelzug betrug
0,561 Prozentpunkte. Für innere Knoten wurde die vollständige Liste
jeder Expansion der Originalsuche ein zweites Mal mit frischem Zufall
sortiert und auf acht Kinder gekürzt. Diese Vergleichsliste beeinflusst
die Suche nicht. 5 101 Listenpaare hatten mindestens einen gemeinsamen
Zug. Die 5-Prozentpunkte-Schwelle ist eine beschreibende Auswertung.

| Zugbereich | Acht gleiche Grundwerte / Expansionen | Anteil | Andere Zugwahl nur durch Gewichtsänderung |
|---|---:|---:|---:|
| 1–40 | 638/1 191 | 53,6 % | 0/32 |
| 41–80 | 201/1 174 | 17,1 % | 2/32 |
| 81–120 | 139/1 158 | 12,0 % | 2/32 |
| 121–160 | 61/1 118 | 5,5 % | 0/32 |
| 161–200 | 47/1 153 | 4,1 % | 2/32 |
| Gesamt | 1 086/5 794 | 18,7 % | 6/160 |

## Material und Grenzen

Jeweils die ersten vier Partien in Dateireihenfolge aus den vier Archiven
der [Endspiel-Nachbewertung](endspiel-nachbewertung-vorabfestlegung.md).
Je Partie fünf Stellungen nach 10, 50, 90, 130 und 170 Halbzügen plus
jeweils 0, 6, 12 oder 18 je nach Partieposition im Archiv. Schwarz am Zug,
120 Simulationen, Aufgabe aus, frischer Baum und rekonstruierter Zugkontext.
Die zwei Seed-Kennungen 123 und 456 werden je Stellung wiederverwendet.
Die Suchen einer Partie und die Knoten einer Suche sind abhängig.
Die Auswahl erlaubt keine Hochrechnung auf alle Partien.

Beide Skripte rechnen je drei Arme. Original und Wurzelvariante dienen
im zweiten Skript als Wiederholung. Die 960 Aufrufe liefern je Eingriff
160 Vergleiche. Der Hauptstrom startet mit dem Hash der Seed-Kennung,
Ersatzwerte mit Seed + 100 000 und die Vergleichslisten mit Seed + 200 000.
Die ursprünglichen Zufallsziehungen werden weiter verbraucht. Nach einem
anderen Suchpfad kann sich auch der weitere Verbrauch unterscheiden.

## Reproduktion

[Archiv mit Skripten und Rohdaten](daten/zufall-startgewichte/).
Die Auswertung prüft die gemeinsamen Zugentscheidungen und Wurzelstatistiken:

```sh
python3 docs/daten/zufall-startgewichte/noise-summary.py
```

Für die erneute Messung die beiden archivierten Skripte unter Node 24.22.3
aus dem Stamm des Messstands ausführen. Die Skripte instrumentieren eine
temporäre Kopie der Engine über Textanker. Deshalb den Messstand festhalten:

```sh
scripts="$PWD/docs/daten/zufall-startgewichte"
work=$(mktemp -d)
git worktree add --detach "$work" 5fe1a6ca53f1465867c578562eb3cead918f9392
(cd "$work" && node "$scripts/noise.cjs") > "$work/neu.jsonl"
(cd "$work" && node "$scripts/noise-second.cjs") > "$work/neu-second.jsonl"
```

Je JSON-Zeile identifizieren Archiv, Nummer, mc und Seed den Vergleich.
`moves` enthält Original, Wurzelvariante und die jeweilige innere Variante.
`root` enthält Mengenwechsel, Spitzenwechsel, größte absolute Gewichtsänderung
gemeinsamer Züge (0 bei leerer Schnittmenge) und Zahl ersetzter Kandidaten.
`stats` im ersten Lauf stellt diesen vier Feldern je Expansion das Kennzeichen
für acht gleiche Grundwerte voran. `pre` im zweiten Lauf erfasst den
Mengenwechsel vor dem Netz.
