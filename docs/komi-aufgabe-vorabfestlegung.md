<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Komi und die strukturelle Aufgabe: Gibt die KI trotz Führung mit Komi auf? (Vorabfestlegung)

**Stand: 10.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 10.12.2026 das Go für diese Vorabfestlegung gegeben (Thema: Komi-Befund aus PR #489). Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge.
Der Merge ist kein Go für die Umsetzung und keines für einen Messlauf. **Dieses Doc ändert nichts am Spiel und erteilt kein Go dafür.** Ergebnisse kommen als Nachtrag darunter.

## 1. Anlass

PR #489 (Branch `befund/benson-komi`, zum Zeitpunkt dieses Entwurfs offen; die Dateien liegen nach dem Merge unter `docs/daten/benson-komi/`) dokumentiert eine konstruierte Stellung auf „Schwer“ nach Halbzug 2141: Weiß spielt nach den Halbzügen 2137 und 2139 Pass und gibt nach 2141 auf.
Bei Komi 0 liegt Weiß laut Flächenvorschau 5 Punkte zurück (Aufgabe erwartet). Bei **Komi 7,5 liegt Weiß laut Flächenvorschau um 2,5 Punkte vorn** und gibt trotzdem auf.

**Selbst geprüft (10.12.2026, lokal, eine Stellung, 0,7 s, `index.html` von `main`):** Das Skript des PR reproduziert beide Fälle: Komi 0 Pass, Pass, Aufgabe; Komi 7,5 Pass, Pass, Aufgabe (erwartet: Pass, Pass, Pass); die Flächenvorschau zeigt −2,5 an allen drei Prüfpunkten.

**Ursache (aus dem Code gelesen, nicht durch eine Änderung belegt).** `_getAIMoveKern` (`index.html`, Abschnitt „Benson-Zugfilter“): Verwirft der Benson-Filter **alle** legalen Züge, zählt `_allDeadStreak` hoch; die KI gibt auf, wenn `resignEnabled`, `mc ≥ resignMinMoves` (60), `zurueck` und `_allDeadStreak ≥ resignAllDeadStreak` (3) gelten.
`zurueck` ist `estimateArea(board, aiColor) < estimateArea(board, opp)`; der Kommentar dort sagt, „Komi bleibt draußen wie überall in der Engine“. `_getAIMoveKern` bekommt außerdem das `extra` (mit `komi`, `wertung`) nicht, das `getAIMove` von der Oberfläche erhält (`passExtra()`). Mit Komi 7,5 gibt Weiß also auf, sobald es **ohne** Komi hinten liegt.

**Einordnung.** Die Komi-Blindheit der Engine ist dokumentiert und bewusst (`docs/komi-bewusstsein.md` §1; `docs/code-review.md` Nr. 8; Kommentar an `resignAreaMargin`: „Weiß gibt dadurch um 7,5 Punkte zu früh auf, Schwarz ebenso viel zu spät“). Neu ist die Frage nach dem **beweisbasierten** Kriterium: Es ist im Code als „bewiesen statt geschätzt“ und für alle Stufen
beschrieben, ein Komi-Fehler darin trifft also nicht nur die schwache Schätzung. In `docs/code-review.md` Nr. 8 steht dazu „selten“ (nur bei `resignEnabled`); **eine Messung dafür liegt nicht vor.** In den `.json`-Dateien unter `docs/daten` findet die Suche nach `resignInfo` nichts; die Stufe-C-Zeilen enthalten keine Aufgabeinformation. Die Häufigkeit ist offen, wie es auch die README des PR sagt.

## 2. Fragen

**A (Hauptfrage, Häufigkeit und Art).** Wie oft endet eine Partie mit einer **strukturellen Aufgabe** („alle Züge todgeboren“), und in wie vielen dieser Aufgaben lag der Aufgebende nach der Flächenzählung mit Komi 7,5 **vorn**? Zerlegung nach Farbe und nach der Ursache (§4). Die Frage hat **zwei Nenner** (§4): K-A / N (Häufigkeit des Komi-Fehlers je Partie) und K-A / n (Anteil der strukturellen Aufgaben, der auf diesen Fall entfällt).

**B (Gegenrichtung, beschreibend).** Wie oft passt die KI als Schwarz in einer „alle Züge todgeboren“-Stellung, obwohl sie mit Komi zurückliegt (zu späte Aufgabe)? Das ist aus Partien ohne Aufgabe **nicht** erkennbar; der Bericht gibt hierzu nur die Zahl der „alle Züge todgeboren“-Pässe je Farbe an und trifft keine Aussage über verpasste Aufgaben.

**C (nur Entwurf, nicht Gegenstand dieses Go).** Welche Änderung käme in Frage? §6.

**Nicht Gegenstand:** die Aufgabe über Q (`resignQ`, `resignStreak`), `resignAreaMargin` (abgeschaltet), die Komi-Blindheit der Bewertung und der Rollouts (`komi-bewusstsein.md`), Territory-Wertung, Siegquote, Spielstärke, Spielgefühl (Hypothese, bis gemessen), jede Änderung an Spiel oder Zählvorschau. Handpartien sind Referenz für Bedienprobleme, kein Maßstab dafür, wann die KI passen sollte.

## 3. Daten, Bedingungen und Umfang

- **Partien:** neu gespielt in GitHub Actions mit dem vorhandenen Messrahmen. **Vorschlag:** `ab-harness.js` im **Standardmodus** (`--games 1 --roh <Datei> --seed <Seed>`) mit zwei **identischen** Armen (Standard). Der Standardmodus startet jede Partie ohne vorgegebene Eröffnung, führt `resignInfo` je Partie (`aufgabe` S oder W, `aufgabeGrund`) und schreibt den Rohdump, den `auswertung/aufgabe-gnugo.js` liest. `--paired` wird **nicht** benutzt (kein Rohdump im Paarmodus, `--roh` und `--paired` schließen sich aus). Bei `--games 1` ist Arm A immer Schwarz; bei identischen Armen hat das keine Folge, die Farbe der Aufgabe steht in `aufgabe`.
  Archivierte Aufgabepositionen mit Begründung habe ich im Repository nicht gefunden (§1; nicht durchsucht wurden die `.jsonl.gz`-Archive).
- **Standardbedingungen mit einer Abweichung:** `mctsFixedSims` 120, Komi 7,5, **ohne Vorgabe**, Fläche, Zugrechenzeit wie in den Messungen. **Abweichung: Aufgabe an** (`resignEnabled` 1), weil sie der Gegenstand ist; die übrigen Parameter bleiben Standard, `resignMinMoves` 60 und `resignAllDeadStreak` 3 unverändert.
- **Umfang (Vorschlag):** 1 000 Partien als **1 000 Aufrufe** mit je eigenem Seed (`--games 1 --seed <Seed>`), verteilt auf **wenige Actions-Jobs** (Zahl und Aufteilung bei der Umsetzung festgelegt; 1 000 Jobs sind dafür nicht nötig). Die Seeds stehen vorab als injektive Liste im Werkzeug, ohne Überschneidung mit früheren Messungen. Dauer und Kosten sind nicht gemessen; Hazeberry kann den Umfang ändern (§9).
- **Einheit der Auswertung ist die Partie.** Bei identischen Armen entsteht durch den Farbwechsel allein kein Paar. **Jede Partie startet in einem frischen Harness-Prozess mit einem eigenen, vorab festgelegten Seed.** Für die Clopper-Pearson-Auswertung werden die Partien **als unabhängige Versuche unter denselben Spielbedingungen behandelt** (Modellannahme, kein Nachweis); die Reproduzierbarkeit prüft §5 Nr. 4. Jede vollständige Partie liefert **eine Beobachtung für Schwarz und eine für Weiß**; die Nenner sind je Farbe gleich der Zahl der Partien (bei 1 000 Partien 1 000 je Farbe).
- **Schiedsrichter:** GNU Go 3.8 Stufe 1, Fläche, `estimate_score` an der Aufgabestellung (so wie `aufgabe-gnugo.js`). Zusätzlich die Zählung der App an derselben Stellung (§4), nur als Gegenprobe.
- **Keine Änderung am Spiel:** Der Lauf verwendet die `index.html` von `main` zu Beginn des Laufs (Commit und SHA-256 festgehalten, durchgehend benutzt).

## 4. Auswertung

**Strukturelle Aufgabe.** Eine Aufgabe, deren `resignInfo` „todgeboren“ enthält. **Unabhängige Kontrolle (Teil der Gültigkeit):** An der Aufgabestellung werden alle legalen Züge des Aufgebenden mit der Engine bestimmt; **alle** müssen nach `bensonClassify` todgeboren sein. Weicht eine Aufgabe ab (Text sagt strukturell, Stellung nicht, oder umgekehrt), steht sie mit Grund im Bericht und der Teil „Zuordnung“ ist ungültig.

**Feste Referenz.** Das Brett **unmittelbar vor der Aufgabe** (die Stellung, in der die KI aufgibt) wird **zweimal mit derselben Flächenzählung** bewertet: GNU Go 3.8 Stufe 1, `estimate_score`, chinesische Regeln, einmal mit Komi 7,5 und einmal mit Komi 0 (zwei Sitzungen, sonst gleich; keine Umrechnung von Hand). Zusätzlich die Zählvorschau der App (Fläche, Komi 7,5 und 0, „Mit Annahmen“ und „Nur Bewiesenes“) als Gegenprobe. Stand jeweils aus Sicht des Aufgebenden. Mit 7,5 Komi gibt es keinen Gleichstand; mit Komi 0 ist Gleichstand möglich.

**Klassen** je strukturelle Aufgabe:

| Klasse | Stand mit Komi 7,5 | Stand ohne Komi | Bedeutung |
| --- | --- | --- | --- |
| **K-A** | vorn | hinten | komi-bedingt falsch: Die Führung entsteht erst durch das Komi |
| **K-G** | vorn | genau 0 (Gleichstand) | vorn nur durch das Komi, **separat ausgewiesen**, nicht in K-A |
| **K-B** | vorn | vorn | auch ohne Komi vorn: nicht komi-bedingt (z. B. Rohfläche `estimateArea` zählt tote Steine mit) |
| **K-C** | hinten | beliebig | **laut Flächenwertung zum Aufgabezeitpunkt hinten**; das belegt keine berechtigte Aufgabe, sondern nur, dass die Zählung keinen Widerspruch zeigt |
| ohne Urteil | – | – | GNU Go liefert keine Schätzung oder das Brett stimmt nicht (§5) |

**Plausibilitätskontrolle (Teil der Gültigkeit, §5):** Bei positivem Komi für Weiß kann **K-A und K-G nur bei Weiß** auftreten: Ein Schwarzer, der mit Komi vorn liegt, liegt auch ohne Komi vorn. Kommt K-A oder K-G bei Schwarz vor, ist das ein Fehler der Zählung oder der Zuordnung und kein Befund.

**Berichtet** (beschreibend, ohne Test), **je Farbe getrennt** (die beiden Farbquoten werden nicht zusammengelegt; eine Gesamtzeile steht zusätzlich), mit **zwei Nennern**:
- **N** = gespielte vollständige Partien (je Farbe gleich), **n** = Partien, die durch eine strukturelle Aufgabe **dieser Farbe** enden; die Quote **n / N**. Eine Partie endet höchstens durch eine Aufgabe.
- Darunter K-A, K-G, K-B, K-C und „ohne Urteil“ als **Anzahlen**.
- **K-A / N**: Häufigkeit des Komi-Fehlers je Partie (die Hauptzahl für die Frage, wie oft der Fehler vorkommt). **K-A / n**: Anteil der strukturellen Aufgaben, der auf diesen Fall entfällt. **Bei n = 0 und N > 0 sind n / N und K-A / N beide null** (ohne strukturelle Aufgabe gab es auch keinen K-A-Fall), mit einseitiger Obergrenze (siehe unten). **K-A / n entfällt einschließlich Intervall.**
- Dieselben beiden Quoten für K-A + K-G (komi-abhängig) und für K-A + K-G + K-B (alle Aufgaben mit Führung laut Zählung).
- Aufgaben nach Q getrennt ausgewiesen (nicht Gegenstand). Je K-A-, K-G- und K-B-Aufgabe: Partie und Seed, Zugzahl, Stände der Zählvorschau und GNU-Go-Werte mit und ohne Komi.

**Intervalle, vorab festgelegt.** Alle Quoten mit **zweiseitigem exaktem Clopper-Pearson-95-%-Intervall** über die Partien, je Farbe getrennt gerechnet. **Ausnahme Nullfall:** Bei null Treffern und positivem Nenner m beträgt die zusätzliche einseitige exakte obere 95-%-Grenze 1 − 0,05^(1/m). Dabei ist **m der Nenner der jeweiligen Quote**: bei n / N und K-A / N ist m = N (bei 1 000 Partien 0,299 % je Partie und Farbe), bei K-A / n ist m = n, die Zahl der strukturellen Aufgaben der jeweiligen Farbe. Das macht einen großen Unterschied: Gibt es unter 1 000 Partien zehn strukturelle Aufgaben von Weiß und darunter keinen K-A-Fall, ist die Grenze 0,299 % je Partie, aber 25,9 % unter den strukturellen Aufgaben von Weiß.
**Bei n = 0 entfällt K-A / n einschließlich Intervall.** Das zweiseitige Intervall hätte im Nullfall die obere Grenze 1 − 0,025^(1/m) (bei m = 1 000: 0,368 %) und wird im Bericht **nicht** als „obere Grenze“ bezeichnet, damit die Zahlen nicht verwechselt werden. „Keine gefunden“ heißt nicht „kommt nicht vor“.

## 5. Gültigkeit

Je Teil nur zwei Zustände: gültig oder KEIN URTEIL mit Grund; ein ungültiger Teil macht den Lauf rot (nach dem Sichern der Ergebnisse).
1. **Eingaben und Stand:** Commit, SHA-256 der `index.html` und der Werkzeuge festgehalten; Partien und Aufgaben vollständig (jede Partie hat ein Ergebnis oder einen dokumentierten Abbruch; Anzahl wie festgelegt). **Ganzer Lauf.**
2. **Zuordnung:** Die Kontrolle aus §4 gilt für jede strukturelle Aufgabe. **Teile ab §4 (Klassen) und der Bericht über strukturelle Aufgaben.**
3. **Schiedsrichter:** GNU Go 3.8 mit den festgelegten Optionen, beide Sitzungen (Komi 7,5 und 0) mit demselben Brett; das Brett nach dem Nachspielen stimmt mit der Aufgabestellung überein; die Plausibilitätskontrolle aus §4 (K-A und K-G nur bei Weiß) ist erfüllt. Eine einzelne Aufgabe ohne Urteil steht als „ohne Urteil“ im Bericht (Zahl und Grund); **ab 5 % der strukturellen Aufgaben ohne Urteil ist der Teil Klassen ungültig.**
4. **Reproduzierbarkeit der Partien:** Zur Kontrolle werden **20 Partien mit ihrem jeweiligen ursprünglichen Seed** in einem frischen Prozess wiederholt (Auswahl vorab festgelegt: die ersten 20 Seeds der Liste). Diese Wiederholungen **zählen im Nenner kein zweites Mal** und gehen in keine Quote ein; sie erscheinen nur in der Kontrolltabelle. Dieselben Seeds müssen dieselbe Partie liefern (gleicher Verlauf, gleiches Ende, gleiche Aufgabe und Begründung); ein Unterschied macht den Teil „Häufigkeit“ ungültig, weil die Zählung dann nicht belastbar ist. Die Kontrolle prüft die Reproduzierbarkeit, **nicht** die Unabhängigkeit der Partien.

## 6. Mögliche Änderung (Entwurf, nicht Gegenstand dieses Go)

Nur zur Einordnung der Messung. Eine Änderung am Spiel braucht eine **eigene Vorabfestlegung und ein Go**. Bevorzugter Weg wäre ein **Schalter mit Standard „aus“**, bei dem das Verhalten bei „aus“ **bitgleich** bleibt (Test):
- `zurueck` zählt das Komi mit (`extra.komi`, `extra.wertung`), das `getAIMove` schon bekommt und an `_getAIMoveKern` weiterreichen müsste; fehlt `extra`, bleibt das Verhalten wie heute.
- Alternative: `zurueck` aus der Zählvorschau (`nurBewiesen`, mit Komi) statt aus der Rohfläche `estimateArea`; das berührt auch K-B.
- Alternative: keine Änderung; Dokumentation der Unschärfe wie bei `resignAreaMargin`.
Das Skript aus PR #489 (Komi 0 und 7,5) wäre dann der erste Regressionstest (Eintrag in `tests/run.js` und `tests/README.md`, mit Kopfzeile `Required Notice:`). Welche Variante, entscheidet das Ergebnis dieser Messung und Hazeberry.

## 7. Grenzen

- Selbstspiel mit 120 Simulationen und zufälligen Eröffnungen ist nicht die Situation des Menschen gegen die KI auf dem Handy; die Häufigkeit gilt für diese Bedingungen.
- GNU Go ist Schiedsrichter, nicht Wahrheit; `final_score` kann vom Weg der Belegung abhängen (`zaehlung-punkte` Lauf 1). Die Klassen sind deshalb eine Näherung, die Gegenprobe der App-Zählung steht daneben.
- Eine falsche Aufgabe ist ein Bedienproblem für den Menschen (die Partie endet), sagt aber nichts über Siegquote oder Spielstärke.
- Der Befund aus PR #489 beruht auf einer **konstruierten** Zugfolge, ob das Muster in gewöhnlichen Partien auftritt, ist die offene Frage.

## 8. Ablauf (nach den Go)

1. Hazeberry liest und merged dieses Doc (Vorabfestlegung).
2. **Eigenes Go** für die Umsetzung: Auswertewerkzeug (Aufgaben lesen, Kontrolle, Klassen), Tests gegen eine GTP-Attrappe, Workflow. Das Spiel bleibt unverändert.
3. **Eigenes Go** für den Messlauf in GitHub Actions.
4. Ergebnis als Nachtrag in diesem Doc, Rohdaten unter `docs/daten/komi-aufgabe/`.

## 9. Entscheidungen (Vorschläge im Entwurf, Hazeberry entscheidet)

1. **Partienquelle:** neu gespielt (Selbstspiel, `ab-harness.js`, identische Arme, Aufgabe an) statt Archivauswertung (Empfehlung; Archivpositionen mit Begründung habe ich nicht gefunden). Alternative: Partien gegen GNU Go Stufe 1 (Fläche).
2. **Umfang:** 1 000 Partien (Empfehlung); größer, wenn die Häufigkeit klein ist und eine engere obere Grenze gewünscht wird.
3. **Maß:** Klassen K-A, K-G, K-B und K-C, beschreibend, mit den zwei Nennern n / N und K-A / N bzw. K-A / n (Empfehlung); keine Schwelle, ab der eine Änderung „fällig“ ist. **Intervall:** zweiseitig exakt Clopper-Pearson 95 %, im Nullfall zusätzlich einseitig exakt (Empfehlung, Hinweis Hazeberry vom 10.12.2026).
   Zusatz: **Einheit und Nenner:** die Partie; 1 000 Aufrufe `--games 1 --seed <Seed>` auf wenige Jobs; je Farbe 1 000 Beobachtungen, die Farbquoten getrennt (Empfehlung, Hinweis Hazeberry vom 10.12.2026 nach Prüfung des Codepfads von `ab-harness.js`; ich habe den Codepfad nur gelesen: Standardmodus mit `g % 2` für die Farbe des Arms A, `--roh` nur im Standardmodus).
4. **Gegenrichtung (Frage B):** nur die Zahl der „alle Züge todgeboren“-Pässe je Farbe, keine Aussage über verpasste Aufgaben (Empfehlung).
5. **Änderung (Frage C):** erst nach dem Ergebnis, mit eigener Vorabfestlegung und Go (Empfehlung).

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (10.12.2026) gilt für die Vorabfestlegung (Entwurf). Es erteilt **kein** Go für die Umsetzung (Werkzeug, Tests, Workflow), **keines** für einen Messlauf in GitHub Actions und **keines** für eine Änderung an Spiel, Zählvorschau oder Engine.
