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

## 11. Nachtrag: Umsetzung (10.12.2026)

Hazeberry hat am 10.12.2026 das Go für die Umsetzung gegeben (nicht für den Messlauf). Umgesetzt, **nicht gerechnet**: Es wurde keine Messpartie gespielt; das Werkzeug lief gegen künstliche Partien und eine GNU-Go-Attrappe und in der Integrationsprobe (unten) gegen winzige Harness-Partien und den echten GNU Go. Das Spiel (`index.html`) ist unverändert.

**Dateien.** Werkzeug `auswertung/komi-aufgabe/lauf.js` (Befehle `seeds` und `bericht`), Workflow `.github/workflows/komi-aufgabe.yml`, Tests `tests/komi-aufgabe.js` (18 Tests, gegen `tests/komi-aufgabe-attrappe.js`) und `tests/komi-aufgabe-harness.js` (2 Tests mit dem echten Harness und GNU Go); beide in `tests/run.js` und `tests/README.md`. In `tests/rahmen.js` ist `koNachZug` zur Liste der herausgereichten Namen hinzugekommen (das Nachspielen braucht es; fehlt der Name in einem älteren Stand, ist er `undefined`).

**Wie die Festlegungen umgesetzt sind** (wo etwas auszulegen war, steht es hier):
1. **Seeds und Aufteilung (§3).** 1 000 Seeds `29600000 + 0 bis 999` (injektiv, oberhalb der Seeds von Untersuchung, Ausweitung und Zugrecht-Sensitivität). 25 Jobs mit je 40 Partien; je Partie ein eigener frischer Prozess: `node ab-harness.js --games 1 --seed <Seed> --budget 250 --maxmoves 400 --A mctsFixedSims=120 --B mctsFixedSims=120 --json … --roh …`. Die Seeds kommen aus dem Werkzeug (`seeds --teil <0..24>` und `seeds --wiederholung`), nicht aus einer zweiten Liste im Workflow. Wie lange eine Partie und ein Job dauern, ist nicht gemessen; das Zeitlimit eines Jobs ist 300 Minuten.
2. **Wiederholungen (§5 Nr. 4).** Ein eigener Job spielt die ersten 20 Seeds in frischen Prozessen noch einmal (Dateien `ab-w-<Seed>.json`, `roh-w-<Seed>.jsonl`). Verglichen werden Zugzahl, Aufgabe, Begründung, Endbrett-Hash, Zugfolge, Sieger und `params_hash`. Die Wiederholungen gehen in keine Quote ein.
3. **Nachspielen (§4).** Aus dem Rohdump (`ereignisse`; das letzte Ereignis ist die Aufgabe selbst) mit der Engine der `index.html`: Legalität jedes Zugs (mit Stellungsgeschichte und Ko), Gefangene und der SHA-256 des Endbretts gegen `final_board_hash`.
4. **Unabhängige Kontrolle (§4).** Strukturell nach dem Text, wenn die Begründung „todgeboren“ enthält. Unabhängig davon: Alle legalen Züge des Aufgebenden an der Aufgabestellung müssen nach `bensonClassify` todgeboren sein (mindestens ein legaler Zug). Text und Stellung müssen übereinstimmen, in beiden Richtungen; eine Q-Aufgabe in einer Stellung mit nur todgeborenen Zügen ist ein Widerspruch (der Kern käme dort nie zur Suche).
5. **Klassen (§4).** GNU Go 3.8 (`--mode gtp --level 1 --chinese-rules`) wird zweimal in je einer eigenen Sitzung mit derselben Zugfolge gestartet, einmal `komi 7.5`, einmal `komi 0`, jeweils `estimate_score`; das Brett in GNU Go wird mit `list_stones` Stein für Stein geprüft. Stand aus Sicht des Aufgebenden: mit Komi positiv und ohne Komi negativ gibt K-A, ohne Komi genau 0 gibt K-G, ohne Komi positiv gibt K-B; mit Komi negativ gibt K-C; Gleichstand mit Komi bleibt ohne Klasse (und zählt als „ohne Urteil“).
6. **Ohne Urteil und Plausibilität (§5 Nr. 3).** Fehler, falsches Brett oder Gleichstand mit Komi zählen als „ohne Urteil“; ab 5 % der strukturellen Aufgaben ist der Teil „Schiedsrichter“ ungültig. K-A oder K-G bei Schwarz macht ihn ebenfalls ungültig. Die Zählvorschau der App (Komi 7,5 und 0, „Mit Annahmen“ und „Nur Bewiesenes“) steht je Aufgabe als Gegenprobe daneben; die Übereinstimmung der Klassen ist ein Befund, kein Kriterium.
7. **Gültigkeit je Teil.** Vier Teile: „Eingaben und Stand“ (ganzer Lauf: 1 000 Partien mit den erwarteten Seeds, identische Arme `mctsFixedSims=120`, Komi 7,5, Standardmodus, Budget 250, `abgeschlossen`, einheitlicher `params_hash`, volle Commit-SHA), „Zuordnung“, „Schiedsrichter“, „Reproduzierbarkeit“. Die Häufigkeit (n / N, Aufgaben) gibt es nur bei gültigen Eingaben, Zuordnung und Reproduzierbarkeit; die Klassen und die Quoten mit K-A zusätzlich nur bei gültigem Schiedsrichter.
8. **Quoten.** Je Farbe und gesamt: n / N, K-A / N, K-A / n, ebenso für K-A + K-G und K-A + K-G + K-B; zweiseitiges exaktes Clopper-Pearson-95-%-Intervall; bei null Treffern zusätzlich die einseitige exakte obere Grenze 1 − 0,05^(1/m) mit dem Nenner m der jeweiligen Quote; bei Nenner 0 entfällt die Quote einschließlich Intervall. Die Zahl der „alle Züge todgeboren“-Pässe je Farbe (Frage B) steht mit, ohne Aussage über verpasste Aufgaben.
9. **Ergebnisse.** `ergebnis.json`, `bericht.md` und `partien.jsonl.gz` (je Partie Seed, Zugzahl, Sieger, Aufgabe, Begründung, Endbrett-Hash, Gefangene, Benson-Pässe, Zugfolge ohne die Aufgabe) auf `ergebnisse/komi-aufgabe-lauf<N>` unter `docs/daten/komi-aufgabe/lauf<N>/`. Die vollständigen Rohdumps der Partien bleiben als Artefakte des Workflow-Laufs (nicht im Repository).

**Integrationsprobe und Zeitprobe (Nachtrag nach Durchsicht, 10.12.2026).** Die Tests an künstlichen Partien decken weder die echten Dateien des Harness noch den echten GNU Go ab; deshalb gibt es zwei weitere Bausteine:
- **Integrationsprobe** `tests/komi-aufgabe-harness.js` (GNU-Go-Gruppe von `tests/run.js`): Der echte `ab-harness.js` spielt im Standardmodus (`--games 1 --seed`, `mctsFixedSims=1`, wenige Züge) und schreibt `ab-<Seed>.json` und `roh-<Seed>.jsonl`. (1) Eine Partie ohne Aufgabe (Zug-Limit) und ihre Wiederholung mit demselben Seed in einem frischen Prozess: gelesen, gleich, bis zum Bericht verarbeitet.
  (2) Eine Partie mit Aufgabe, erzwungen über die Q-Aufgabe (`resignMinMoves=6`, `resignStreak=1`, `resignQ=-1`): nachgespielt, Hash gleich, Zuordnung stimmig (nicht strukturell, nicht alle Züge todgeboren), beide Bewertungen am echten GNU Go (Komi 7,5 und 0; der Unterschied der beiden Zahlen ist das Komi). **Nicht abgedeckt:** eine echte strukturelle Aufgabe aus dem Harness. Sie lässt sich nicht in einer winzigen Partie erzwingen; ihr Weg (Text strukturell, Stellung alle Züge todgeboren, Klassen) ist nur an künstlichen Stellungen geprüft.
- **Zugzahl.** Die Zugfolge ohne die Aufgabe muss so viele Einträge haben, wie der Harness Züge zählt (`zuege`); das hat die Integrationsprobe an echten Daten als Annahme des Werkzeugs bestätigt und ist jetzt Teil der Zuordnung.
- **Zeitprobe** `.github/workflows/komi-aufgabe-zeitprobe.yml` (manuell, nur von `main`, ohne Schreibrechte): fünf Partien mit den vorgesehenen 120 Simulationen und eigenen Seeds (29609000 bis 29609004, nicht Teil der Messung) in frischen Prozessen; sie nennt Zeit je Partie, Mittel, längste Partie und die Schätzung für 40 serielle Partien. Hintergrund: Ein Job hat 300 Minuten für 40 Partien, im Mittel also höchstens 7,5 Minuten je Partie einschließlich Overhead. Die Formatprobe mit einer Simulation liefert dafür keine Schätzung. Ein Lauf der Zeitprobe braucht ein eigenes Go. Fünf Partien sind eine Stichprobe; reicht die Schätzung nicht, wird die Aufteilung (mehr Jobs mit weniger Partien) vor dem Messlauf geändert.

**Noch nicht geschehen:** Messlauf. Das Go dafür ist getrennt.

## 12. Nachtrag: Ergebnis Lauf 1 (10.12.2026)

Lauf: [Run 48661042502](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48661042502) (`komi-aufgabe.yml`, Lauf 1, Go von Hazeberry am 10.12.2026) auf `main` bei `ec417085a1f5f9ed5911099210384cfacdb950e5` (Merge von #491), `index.html` SHA-256 `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`, GNU Go aus dem Paket der Ubuntu-24.04-Runner. Rohdaten: `docs/daten/komi-aufgabe/lauf1/` (`bericht.md`, `ergebnis.json`, `partien.jsonl.gz`, unverändert aus dem Ergebnisbranch `ergebnisse/komi-aufgabe-lauf1`, Kopf `7263b5e593c56555da37bf6dd1d72563222597b4`). Die vollständigen Rohdumps je Partie bleiben als Artefakte des Workflow-Laufs und sind nicht im Repository.
Das Spiel ist unverändert. Davor lief die **Zeitprobe** ([Run 48659112904](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48659112904), fünf eigene Seeds 29609000 bis 29609004, nicht Teil der Messung): 0,3 bis 0,4 Minuten je Partie bei 120 Simulationen auf einem Runner mit 4 Kernen; sie hat die Aufteilung (25 Jobs mit je 40 Partien, 300 Minuten Zeitlimit) nicht in Frage gestellt.

**Gültigkeit.** Alle vier Teile gültig („Eingaben und Stand“, „Zuordnung“, „Schiedsrichter“, „Reproduzierbarkeit“). 1 000 Partien mit den erwarteten Seeds `29600000` bis `29600999`, identische Arme `mctsFixedSims=120`, Komi 7,5, Standardmodus, einheitlicher `params_hash`.

**Hauptergebnis.** In 1 000 Selbstspielpartien mit 120 Simulationen, ohne Vorgabe und mit aktivierter Aufgabe gab es **0 strukturelle Aufgaben** und **0 protokollierte Pässe mit dem Grund „alle legalen Züge todgeboren“**. Damit sind n / N und K-A / N je null; für K-A / N beträgt die **einseitige exakte obere 95-%-Grenze unter der festgelegten Modellannahme (unabhängige Partien unter denselben Bedingungen) 0,299 % je Partie** (zweiseitiges Intervall [0,00 %; 0,37 %]; Schwarz und Weiß je 1 000 Beobachtungen, getrennt gerechnet). K-A / n und die übrigen Quoten mit n im Nenner entfallen einschließlich Intervall (Nenner 0). Die Klassen K-A, K-G, K-B und K-C sind leer, es gab keine Aufgabe ohne Urteil.
**Das gilt für die untersuchten Bedingungen.** Warum die Partien vor einem solchen Ereignis endeten, bleibt offen; eine Vermutung (die Aufgabe nach Q oder ein anderes Ende kommt zuvor) ist nicht geprüft. „Keine gefunden“ heißt nicht „kommt nicht vor“.

| | Schwarz | Weiß | gesamt |
| --- | ---: | ---: | ---: |
| Partien (N) | 1 000 | 1 000 | 1 000 |
| Aufgaben insgesamt | 234 | 388 | 622 |
| davon nach Q (nicht Gegenstand) | 234 | 388 | 622 |
| strukturelle Aufgaben (n) | 0 | 0 | 0 |
| „alle Züge todgeboren“-Pässe | 0 | 0 | 0 |
| K-A, K-G, K-B, K-C, ohne Urteil | 0 | 0 | 0 |

Von den 1 000 Partien enden 622 mit einer Aufgabe und 378 ohne; davon liegen 21 am Zug-Limit von 400. Ein Unterschied zwischen den Farben war keine vorab festgelegte Untersuchungsfrage und wird hier nicht ausgewertet; die Zahlen stehen in der Tabelle.

**Reproduzierbarkeit.** Alle 20 getrennt ausgewerteten Wiederholungen (die ersten 20 Seeds, frischer Prozess, ursprünglicher Seed) stimmen mit ihrer Hauptpartie in Zugzahl, Aufgabe, Begründung, Endbrett-Hash, Zugfolge, Sieger und `params_hash` überein. Sie zählen im Nenner nicht.

**Nachträgliche Kontrolle der Rohdaten (einmalige Auskunft am 10.12.2026, nicht Teil des Werkzeugs).** Aus `partien.jsonl.gz` für die 1 000 Hauptpartien, ohne die Wiederholungen: **1 000 verschiedene Seeds, 1 000 verschiedene gespeicherte Endbrett-Hashes (`final_board_hash`) und 1 000 verschiedene geordnete Zugfolgen** (mit Pässen). Kein Hash kommt mehrfach vor; ein Vergleich von Zugfolge und Partieende bei gleichem Hash war deshalb nicht nötig. **Einschränkung:** Bei den 622 Partien mit Aufgabe hat das Werkzeug den Hash durch Nachspielen bestätigt (Teil „Zuordnung“); bei den übrigen 378 stammt er aus dem Harness und wurde nicht nachgerechnet.

**Lesart und Grenzen.**
- Das Ergebnis betrifft Selbstspiel mit 120 Simulationen und zufälligen Eröffnungen, nicht Menschen gegen die KI auf dem Handy. Handpartien bleiben Referenz für Bedienprobleme.
- Der Befund aus PR #489 (Weiß gibt bei Komi 7,5 trotz Führung auf) beruht auf einer konstruierten Zugfolge; dass er unter Selbstspielbedingungen in 1 000 Partien nicht auftritt, widerlegt ihn nicht. Die Häufigkeit in anderen Spielsituationen ist nicht gemessen.
- Eine Aussage zu Siegquote, Spielstärke oder Spielgefühl folgt nicht. Eine Änderung am Spiel (§6) braucht eine eigene Vorabfestlegung und ein Go; dieses Doc und dieser Nachtrag erteilen keines.
