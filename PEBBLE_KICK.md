<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# PEBBLE_KICK: Fehlerdokumentation

Hier stehen Fehler von Claude in Vorabfestlegungen, Werkzeugen, Berichten und Abläufen: was falsch war, wer es gefunden hat, was es
bewirkt hätte oder bewirkt hat, wie es korrigiert wurde und was daraus folgt. Das Doc enthält keine Regeln; die stehen in
`CLAUDE.md`. Erster Stand: 18.12.2026. Erfasst sind die Punkte netzTopSchutz (#531 bis #535), Aufgabe nach Q (#536 bis #542) und
Ursache der Fehlaufgaben (#543 bis #547).

**Gefunden** heißt: wer den Fehler zuerst bemerkt hat. „Review“ ist ein Review, das Hazeberry eingebracht hat. „CI“ und „Lauf“
sind automatische Prüfungen. „Selbst“ heißt, dass ich den Fehler ohne Hinweis gefunden habe. „Nicht mehr belegt“ heißt, dass sich das aus den Unterlagen nicht mehr sicher sagen lässt.

## Fehler

| # | PR | Fehler | Gefunden | Folge ohne Korrektur | Korrektur |
|---|---|---|---|---|---|
| 1 | #527 | Vorabfestlegung gepusht, obwohl nur „schreiben“ gesagt war | Hazeberry | Push ohne Go | Regel: „schreiben“ heißt nicht pushen |
| 2 | #531 | Behauptet, die Kontrolle brauche keinen eigenen Job; D lief aber mit Seed 243 | nicht mehr belegt | Kontrolle mit anderem Zufall | Kontrolljob mit Seed 241 |
| 3 | #531 | `s = 3` bei top 4 festgelegt, möglich ist nur `s ≤ 2` | nicht mehr belegt | unmöglicher Fall in der Festlegung | im Nachtrag korrigiert |
| 4 | #532 | Gepusht, bevor die volle Node-Gruppe lief | CI | CI rot (params_hash, PARAMS_DEFAULT) | Fix; Push erst nach voller Gruppe |
| 5 | #532/#533 | Probe verglich Protokolle bis zum ersten verschiedenen Zug, `s` hängt aber vom Zufall ab | Lauf (KEIN URTEIL) | Lauf 1 ungültig | Probe nur bis zum ersten Schutzfall |
| 6 | #536 | Komi-Hypothese zu stark formuliert; Seed allein stellt Baum und Zufall nicht her | Review | Messaufbau mit Lücke | zwei Eingriffsstellen, Baum und Zufall erhalten |
| 7 | #539 | Fehler in eigenen Test-Attrappen (geteilte Objekte, fehlende `teileMeta`, doppelter Name, negative Wahrscheinlichkeiten) | Review und selbst | Tests prüften weniger als behauptet | einzeln behoben |
| 8 | #542 | Lauf 3 zu weit gedeutet („die Partien kippten später“) | Review | unbelegte Aussage im Ergebnis | zurückgenommen |
| 9 | #542 | 20 033 weitere Aufgaben ohne Hinweis, dass es eine Summe beider Farben ist | Review | irreführende Zahl | im Nachtrag klargestellt |
| 10 | #542 | Zugzählung: „bei Zug 255“ statt „nach Zug 255, also bei Zug 256“; ebenso Mediane und Probe | Hazeberry | falsche Zugnummern | korrigiert, Zählweise erklärt |
| 11 | #543 | G1 mit `captureWeight` 0: entfernt auch `deathTransfer` | Review | G1 und G2 nicht getrennt | G1 setzt nur die Gefangenen auf 0 |
| 12 | #543 | Baumübernahme übersehen: Q enthält Besuche früherer Suchen | Review | G0 hätte versagt, Lauf ungültig | Schattensummen je Knoten |
| 13 | #543 | KataGo-Reproduzierbarkeit zu ungenau („Antworten gleich“) | Review | Wiederholung nicht prüfbar | Threads, frischer Prozess, Felder |
| 14 | #543 | Laufzeit 3 bis 4 Runner-Stunden geschätzt | Review | Plan falsch, Probe über der Jobgrenze | Hochrechnung 32 h, Probe geteilt; gemessen 83 h |
| 15 | #543 | Fisher-Sensitivität nur mit zwei gleichgerichteten Annahmen | Review | falsch signifikant möglich | alle Verteilungen der Ausfälle |
| 16 | #544 | `searchRandSeed` gesetzt, ohne zu prüfen, ob der Analysis-Modus ihn liest | Hazeberry | Zufallsquelle nicht festgelegt | `forDeterministicTesting = true` |
| 17 | #544 | Dateinamen beim Schreiben und Lesen verschieden (`ab-7.json` gegen `ab.json-7`) | Review | jeder Fall „Datei fehlt“ | eine Funktion `datei()` |
| 18 | #544 | Aufgabe als eigenes Ereignis des Harness übersehen; Attrappen ohne dieses Ereignis | Review | jeder Fall verstößt gegen Regel 2 | Ereignis getrennt geprüft, Attrappen im echten Format |
| 19 | #544 | KataGo-Wiederholung nur auf Gleichheit geprüft | Review | zwei gleich falsche Antworten bestanden | beide einzeln prüfen, dann vergleichen |
| 20 | #544 | Übernommene Besuche und Summen nicht geprüft (8 bei 7 Besuchen ging durch) | Review | falsche Aufschlüsselung | Grenzen geprüft, vier Regressionstests |
| 21 | #544 | Werkzeug „geprüft“ genannt, ohne Test über die echten Dateien | Review | Behauptung zu stark | Durchlauftest vom echten Harness bis zum Bericht |
| 22 | #547 | Hochrechnung „mindestens 83 Teile“: Gesamtzeit gleichmäßig verteilt | Hazeberry | einzelne Teile über 60 Minuten | `teileFuer()` mit ganzen Fällen: 104 |

## Muster und was daraus folgt

- **Attrappen statt echter Daten:** Die Fehler 7, 17, 18 und 21 bestanden, weil die Tests nur Attrappen sahen, die ich selbst nach
  meiner Vorstellung des Formats gebaut hatte. Grüne CI belegte damit nur meine Annahmen.
  - **Folge:** Jedes Werkzeug bekommt vor der ersten Messung einen Durchlauftest vom echten Programm über die geschriebenen Dateien bis
    zum Bericht. Attrappen übernehmen ihr Format aus einer echten Ausgabe.
- **Kopplung von Parametern:** Fehler 11 entstand, weil ich die Wirkung eines Parameters aus seinem Namen erschlossen habe, nicht aus
  dem Code.
  - **Folge:** Für jede Gegenrechnung lese ich jede Stelle, an der der Parameter vorkommt, und prüfe im Test, dass sich nur der
    gemeinte Term ändert.
- **Zustand über Züge:** Fehler 6 und 12 hatten dieselbe Ursache. Seed und letzte Suche reichen nicht, weil Baum und Zufall über Züge
  weiterleben.
  - **Folge:** Bei jeder Messung an Suchergebnissen klären, was aus früheren Zügen in den Wert eingeht.
- **Schätzungen aus fremdem Aufbau:** Fehler 14 und 22. Eine Zahl aus einem anderen Lauf oder eine Mittelwertrechnung ist eine Annahme.
  - **Folge:** Als Annahme kennzeichnen, die Rechnung offenlegen, und für Grenzen den schlechtesten Teil rechnen, nicht den Mittelwert.
- **Prüfung nur auf Gleichheit:** Fehler 19 und 20. Gleichheit zweier Werte sagt nichts über ihre Gültigkeit.
  - **Folge:** Jeder Wert wird erst für sich geprüft, dann verglichen.
- **Unbelegte Eigenschaften externer Programme:** Fehler 16. Ob ein Programm eine Einstellung liest, ist zu belegen, nicht anzunehmen.
- **Deutung und Zählung:** Fehler 8, 9 und 10. Beim Ergebnis jede Zahl mit ihrer Definition nennen und Deutungen als Hypothese
  kennzeichnen.
- **Ablauf:** Fehler 1 und 4. Push nur auf ausdrückliches Go und erst nach der vollen lokalen Testgruppe.
