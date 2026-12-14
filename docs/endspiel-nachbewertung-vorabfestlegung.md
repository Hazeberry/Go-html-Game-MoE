<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Endspiel-Nachbewertung der Kandidaten auf „Schwer“ (Vorabfestlegung, Entwurf)

**Stand: Entwurf, nichts umgesetzt, nichts gelaufen.** Umsetzung (Messwerkzeug, Workflow, Tests), Zeitprobe und
Läufe beginnen **jeweils** erst nach eigenem „Go“ von Hazeberry; Läufe nur in GitHub Actions von `main`.
**`index.html` wird nicht geändert**; das Werkzeug lädt eine Kopie des Messstands mit Messankern, die nur lesen und
die Suche vor der ersten Simulation beenden (§4). Es gibt keine automatische Folgeentscheidung. Dieses Doc enthält
Vorgaben für die Arbeit; Hazeberry liest es vor dem Merge.

## 1. Anlass und Frage

Der Vierarm-Versuch (`kandidaten-orakel-vierarm.md` §14) begründet die Fragestellung: Bekommt GNU Gos Zug (der
**Orakelzug**, Stufe 10) einen Spitzenprior, steigt der Endstand, auch wenn der Zug schon unter den 16 Wurzelkindern
steht (P − A +13,8 [+8,2; +19,5] gegen GNU Go und +11,7 [+5,5; +18,0] gegen Fuego mit 100 Spielen je Zug). Das Orakel ist ein
Messmittel und im Spiel nicht verfügbar. Offen ist, ob eine Regel **ohne Orakel** die 16 Kandidaten so umordnet, dass
der Orakelzug nach vorn kommt.

**Frage (offline, nur Rangfolge):** Ordnet eine **Nachbewertung** der 16 Wurzelkinder (Kandidatenzug, eine von der
Engine ohne Suche gewählte gegnerische Antwort, dann der Flächenstand) die Kandidaten so um, dass der Orakelzug
**öfter aufsteigt als absteigt**? Und wie oft verdrängt sie den bisherigen Spitzenzug, was kostet sie an Rechenzeit?

**Nachtrag zu §1 (11.12.2026):** Eine verwandte Regel ohne Orakel ist bereits im Spiel gemessen und hat dort geschadet (Prior-Anhebung des Kindes mit dem besten `quickEval`, in `Hazeberry/codex`). Beim Schreiben dieses Abschnitts war das nicht berücksichtigt; Einzelheiten und Abgrenzung in §13.

**Grenze der Aussage.** Eine Rangverbesserung des Orakelzugs ist **kein Spielstärkegewinn**. Gemessen wird kein
Endstand und keine Partie, und es wird nichts über das Spielgefühl behauptet. Ein Versuch im Spiel wäre ein eigener
Schritt mit eigener Vorabfestlegung und eigenem Go (Schalter, Standard „aus“).

## 2. Messstand und Bedingungen

- **Messstand:** `main` nach #494, Commit `8555d646bfd98243e03d07f4ba0692199dbce328`, geladen per
  `git show 8555d646…:index.html`; Prüfsumme der Datei im Bericht. Standardwerte dieses Stands, insbesondere
  `resignKomi` 0.
- **Bedingungen wie in den Messungen:** Stufe „hard“ (`diff = 'hard'`), `mctsFixedSims` 120, `resignEnabled` 0,
  `extra` **nur mit `zugKontext`** (§4), ohne `policyNet` (im Node-Prozess nicht geladen, wie im Harness).
- **Warum `zugKontext` übergeben wird:** Am Messstand setzt `getAIMove` `_zugKontext` nur aus `extra.zugKontext`
  (`netzZugKontext` 1, Standard); ohne Übergabe ist er `null`, und das Endspiel-Netz nimmt für die Ebenen 11 und 12
  stattdessen `lastMove` und das Gedächtnis der Engine (`endspielNetzWurzel`). Das Netz bestimmt die Startgewichte mit
  (Anteil `endspielNetz` 0,8) und kann Kandidaten unter die 16 bringen; ein fehlender oder falscher Kontext verändert also
  genau die Größe, nach der Baseline und Antwort sortiert werden.
- **Was draußen bleibt:** Komi, `wertung`, `gegnerPasste` und der Orakelzug (`kandidatenOrakel`) werden bei keinem Aufruf
  übergeben. Bei den Standardwerten des Messstands (`passNachGegnerpass` 0, `musterAnkerPass` 0, `resignKomi` 0) hingen
  daran ohnehin keine Entscheidungen; das Werkzeug prüft diese drei Werte und bricht sonst ab. **Nicht abgedeckt:** die Bedingungen im Browser auf „Schwer“
  (Zeitbudget statt fester Simulationen, `policyNet`-Stub im Worker); ob das die Rangfolge ändert, ist nicht geprüft.
- `mctsFixedSims` wirkt hier nicht auf die Nachbewertung (es wird nicht gesucht); es zählt nur für die Referenzzeit
  einer vollen Suche (§6).

## 3. Material und Teilung

**Stellungen:** die 4 800 Stellungen aus `docs/daten/diagnose-p1p2/rohdaten/<archiv>/p2.jsonl.gz` (vier Archive, je 40
Partien, 30 Stellungen je Partie, Zug 81 bis 200, jeder zweite KI-Zug). Je Stellung liefert die Datei `mc` und `g` (den
Orakelzug; −1 = GNU Go passt). **Nicht übernommen** werden `vor`, `nach` und `kids`: Sie stammen vom Stand Ende Oktober;
Rangfolge und Kandidaten werden am Messstand neu bestimmt (§4).

**Brett und Zugkontext** kommen nicht aus einem Nachspielen mit der Engine, sondern aus der **archivierten Zugfolge**
(`zuege` in `docs/daten/leeres-brett/lauf1/g-D.jsonl.gz`, `docs/daten/muster-ohne-vorgabe/lauf1/g-D.jsonl.gz`,
`…/f-D.jsonl.gz`, `docs/daten/fuego-siege/lauf1/D.jsonl.gz`, zugeordnet über Archiv und Nummer): Die Züge 1 bis `mc`
werden nach den Regeln (`shared-go-logic`) gesetzt. Daraus folgen Brett, Gefangene, Ko-Punkt, Positionshashes (Superko)
und der **Zugkontext** wie im Browser (`zugKontext()`): `gegnerzug` = `zuege[mc − 1]`, `eigenerVorzug` = `zuege[mc − 2]`,
ein Pass jeweils als −1; `lastMove` ist der letzte gesetzte Stein (ein Pass ändert ihn nicht, wie `state.lastMove`).
In 15 der 4 800 Stellungen ist `gegnerzug` ein Pass (lokal nachgezählt, alle in den GNU-Go-Archiven, ab Zug 177). Damit hängt das Brett nicht davon ab,
ob der Messstand die alten Partien reproduziert.

**Prüfungen beim Aufbau** (Verstoß = Partie ungültig, mit Grund im Bericht, unabhängig vom Ergebnis der
Nachbewertung): Jeder archivierte Zug bis `mc` ist legal; der archivierte KI-Zug an der Stelle (`zuege[mc]`) ist in der
rekonstruierten Stellung legal und gleich `gespielt` aus `p2.jsonl.gz`; `g` ist legal oder −1. Vorab nachgezählt (11.12.2026,
lokal, nur Lesen der Archivdateien): In allen 4 800 Stellungen ist `zuege[mc]` gleich `gespielt`, und Seed und KI-Farbe
der 160 Partien stimmen zwischen beiden Dateien überein; die Legalität ist damit noch nicht geprüft.

**Eigenschaften des Materials, die die Aussage begrenzen:**
- Die KI spielt in **allen 160 Partien Schwarz**. Über Weiß sagt der Versuch nichts.
- `fuego-siege-D` sind nach **Sieg** ausgewählte Partien; das Archiv wird getrennt ausgewiesen, und der Primärtest wird
  zusätzlich ohne dieses Archiv berichtet (§7).
- Nachzählung der Archivdaten (Stand Ende Oktober, nur zur Planung): Orakelzug unter den damaligen 16 Kindern 1 843 von
  4 800 (38,4 %), davon auf Rang 1 366 (19,9 %); fehlt 2 911; GNU Go passt 46. Am Messstand können die Zahlen abweichen.

**Teilung nach Partie, vor der Entwicklung.** Je Archiv werden die 40 Partien nach SHA-256 von `archiv/nr/seed`
(aufsteigend) sortiert: die ersten 20 bilden den **Entwicklungsteil**, die übrigen 20 den **Prüfsatz** (je 80 Partien,
2 400 Stellungen). Stellungen einer Partie liegen nie in beiden Teilen. Der Entwicklungsteil dient nur dem Bau und der
Prüfung des Werkzeugs (§9); die Variante hat keinen freien Parameter. Der Prüfsatz wird nicht angesehen, bevor das
Werkzeug fertig ist, und **genau einmal** ausgewertet.

**Orakelfälle getrennt zählen.** Je Stellung des Prüfsatzes: Orakelzug unter den 16 Kindern des Messstands („drin“),
nicht darunter („fehlt“), GNU Go passt, keine Wurzel (§5). Nur „drin“ geht in Aufstieg, Gleich und Abstieg ein; eine
Umordnung der 16 Kinder kann einen fehlenden Zug weder heben noch senken. Der Bericht nennt alle vier Zahlen je Teil und
Archiv.

## 4. Baseline und Variante

**Gemeinsame Grundlage.** Baseline und Variante bekommen **dieselbe** rekonstruierte Stellung, **denselben** Zugkontext
und **dieselben** 16 Wurzelkandidaten mit ihren Startgewichten. Diese entstehen so: Vor dem Aufruf werden die
Zustände, die die Engine über Züge hinweg trägt, auf einen festen Ausgangswert gesetzt (kein übernommener Baum,
Aufgabe- und Pass-Serien 0, Netz-Gedächtnis leer, das mit übergebenem `zugKontext` nicht gelesen wird, Krisendauer über
die vorhandene Setzfunktion aus der Zugfolge oder 0, die Festlegung trifft die Umsetzung und nennt sie im Doc),
`extra` = `{zugKontext}` aus §3 und `lastMove` aus §3, `Math.random` wird auf
`mulberry32(s)` mit `s` = die ersten 32 Bit von SHA-256(`archiv/nr/mc`) gesetzt, und `getAIMove` läuft für die Farbe am
Zug bis zur Bildung der Wurzel. Ein Messanker liest dort die Wurzelkinder in Listenreihenfolge und ihre Priors
(**Startgewichte**, nach Softmax und Netz-Anteil, vor der ersten Simulation) und beendet den Aufruf; es wird nicht
gesucht.

**Baseline – die heutige Rangfolge.** Die 16 Kinder (bei kürzerer Liste weniger, im Bericht gezählt), sortiert nach
Startgewicht absteigend; bei exakt gleichem Startgewicht (Gleitkomma, ohne Toleranz) entscheidet die Listenposition.
Diese Ordnung ist gewählt, weil sie dieselbe Größe nutzt wie die Antwortwahl und weil sie bestimmt, wohin die Suche
zuerst geht. Wie oft sie von der Listenreihenfolge abweicht (durch den Netz-Anteil), wird beschreibend berichtet.

**Variante – genau eine Nachbewertung.** Für jedes Kind *c*:

1. *c* setzen (legal, sonst wäre es kein Kind) und den Zugkontext für die Gegenseite fortschreiben: Brett nach
   Schlägen, Gefangene, Ko-Punkt, Hashes, `mc` + 1, `lastMove` = *c* und `extra` = `{zugKontext: {gegnerzug: c,
   eigenerVorzug: zuege[mc − 1]}}` (Pass als −1).
2. **Gegnerische Antwort:** Engine-Zustände wieder auf den Ausgangswert, `Math.random = mulberry32(s′)` mit `s′` aus
   SHA-256(`archiv/nr/mc/c`), `getAIMove` für die Gegenseite bis zur Wurzelbildung; gewählt wird das Kind mit dem
   **höchsten Startgewicht**; bei exakt gleichem Startgewicht das mit der früheren Listenposition.
3. **Pass, Fehler und Partieende:**
   - Gibt die Engine für die Gegenseite **vor** der Wurzelbildung ausdrücklich `{type: 'pass'}` zurück, ist die Antwort
     **Pass**, und bewertet wird das Brett nach *c*. Am Messstand sind das diese Ausgänge: keine legalen Züge; der
     Benson-Filter verwirft alle Züge (bei `resignEnabled` 0 Pass); „frei sind nur noch eigene Augen“; die Pass-Prüfung der
     Engine (kein Atari und kein großer Gegnerzug, oder der Gegnerzug ist nicht abwendbar); `mctsPUCT` ohne Kinder. Der
     Grund (Rückgabetext `info`, sonst die Fundstelle) wird je Fall gezählt.
   - **Jede andere Rückgabe vor der Wurzelbildung ist ein Fehler**, insbesondere ein unerwartetes `resign` bei
     `resignEnabled` 0 oder ein Stein ohne Wurzel. Erfasst werden Archiv, Nummer, `mc`, der Kandidat *c*, Typ und
     Rückgabegrund. *c* bekommt **keinen** Nachwert; die Stellung geht nicht in die Auswertung ein und zählt als
     Werkzeugfehler (§8). Sie wird **nicht** als Pass gewertet, denn das wäre eine Antwort, die die Engine nicht gegeben
     hat.
   - **Partieende:** *c* ist immer ein Brettzug, also kann eine Pass-Antwort nie der zweite Pass in Folge sein. Die
     Partie endet in der Nachbewertung nicht; nach einem Pass wird die Stellung nach *c* bewertet. Es gibt keinen
     weiteren Halbzug.
4. **Flächenstand** der entstandenen Stellung aus Sicht des **ursprünglichen Spielers** (Farbe am Zug in der
   Stellung): *d(c)* = `estimateArea(brett, spieler)` − `estimateArea(brett, gegner)`, dieselbe Rohfläche wie im
   Aufgabekriterium. Komi ist für alle Kinder gleich und ändert die Rangfolge nicht; es bleibt draußen.

**Neue Rangfolge:** nach *d(c)* absteigend; bei Gleichstand nach Baseline-Rang. Kein Gewicht, keine Mischung mit der
Baseline, kein weiterer Parameter.

**Rolle des Orakels.** `g` wird erst bei der Auswertung (§7) gelesen. Weder die Kandidaten, noch die Antworten, noch die
Bewertung verwenden es.

## 5. Stellungen ohne Wurzel

Gibt bereits der Aufruf für die Farbe am Zug vor der Wurzelbildung ausdrücklich `pass` zurück, gibt es keine Kandidaten.
Die Stellung zählt als „keine Wurzel“, mit Grund wie in §4 Punkt 3, und geht nicht in die Auswertung ein. Jede andere
Rückgabe vor der Wurzelbildung (etwa `resign`) ist wie in §4 Punkt 3 ein Fehler mit Stellung und Rückgabegrund.

## 6. Rechenzeit

Je Stellung die Wanduhrzeit (gleicher Runner, gleicher Prozess): **Baseline** (ein Aufruf bis zur Wurzel),
**Nachbewertung** (16 Antwort-Aufrufe bis zur Wurzel plus 16 Flächenstände) und als Referenz **eine volle Suche** mit 120
Simulationen in derselben Stellung (eigener Aufruf, gleicher Seed, Ergebnis nur für die Zeit). Berichtet werden Median,
90. Perzentil und Maximum sowie der Faktor Nachbewertung / volle Suche. **Ohne Schwelle.** Erwartung als Hypothese: Die
Nachbewertung kostet etwa 16 Kandidatenbewertungen der Gegenseite und damit deutlich mehr als die Baseline; ob mehr oder
weniger als eine volle Suche, zeigt erst die Zeitprobe. Actions-Zeiten sind keine Handyzeiten (`zeitbudget.md`).

## 7. Auswertung am Prüfsatz (vorab festgelegt)

Je Stellung „drin“: Rang des Orakelzugs in Baseline gegen Variante: **steigt auf**, **bleibt gleich**, **steigt ab**.

- **Primär** (Stellungen einer Partie sind nicht unabhängig): je Partie *D* = Aufstiege − Abstiege; exakter
  Vorzeichentest über die Partien mit *D* ≠ 0, zweiseitig, α = 0,05; Clopper-Pearson (95 %) für den Anteil der Partien
  mit *D* > 0. **Positiv** heißt p < 0,05 und mehr Partien mit *D* > 0 als mit *D* < 0; **negativ** spiegelbildlich;
  sonst **kein nachgewiesener Unterschied**. Derselbe Test **ohne `fuego-siege-D`** wird als Zweitangabe berichtet; bei
  abweichender Lesart nennt der Bericht beide, ohne eine zu bevorzugen.
- **Nach Ausgangsrang** (Baseline-Rang des Orakelzugs 1, 2–8, 9–16): Aufstieg, Gleich, Abstieg. Auf Rang 1 ist nur Gleich
  oder Abstieg möglich, auf dem letzten Rang nur Gleich oder Aufstieg; deshalb wird die Gesamtzahl nie ohne diese
  Aufteilung berichtet.
- **Beschreibend, ohne Signifikanzurteil:** Zählungen und Vorzeichentest über Stellungen; mittlere Rangänderung; je
  Archiv und nach Phase (Zug 81–120, 121–160, 161–200).
- **Verdrängung:** Wie oft der Baseline-Spitzenzug nicht mehr Rang 1 ist; in wie vielen dieser Fälle der neue Spitzenzug
  der Orakelzug ist; wie oft der Orakelzug von Rang 1 verdrängt wird.
- **Nachwert selbst:** Anteil der Stellungen, in denen alle 16 *d(c)* gleich sind (dann ändert die Variante nichts);
  mittlere Zahl verschiedener Werte; Anteil der Pass-Antworten nach Grund.

## 8. Gültigkeit

Zwei Zustände. **Gültig**, wenn alle folgenden Bedingungen erfüllt sind; sonst **ungültig**, „kein Urteil“ mit Grund,
und der Lauf wird rot:

- Messstand nach Commit und Prüfsumme belegt; Teilung nach §3 belegt (Hash-Reihenfolge, 20 + 20 je Archiv, keine Partie
  in beiden Teilen).
- Mindestens 95 % der Stellungen des Prüfsatzes ausgewertet (Aufbau- und Werkzeugfehler zählen dagegen, auch jede
  unerwartete Rückgabe nach §4 Punkt 3; „keine Wurzel“ und „fehlt“ zählen als ausgewertet). Jeder Fehler steht mit
  Stellung und Grund im Bericht.
- Alle Startgewichte endlich, Summe je Wurzel |Σ − 1| ≤ 10⁻⁹.
- **Wiederholbarkeit:** 20 vorab nach Hash bestimmte Stellungen des Prüfsatzes werden im selben Lauf ein zweites Mal
  in einem eigenen Prozess gerechnet; Kinder, Startgewichte, Antworten und *d(c)* müssen bitgleich sein.
- Mindestens 100 Stellungen „drin“ im Prüfsatz (sonst zu kleiner Nenner; die Zahlen bleiben sichtbar).

## 9. Ablauf

1. Hazeberry liest dieses Doc → **Go für die Umsetzung**: Werkzeug unter `auswertung/endspiel-nachbewertung/`, Workflow
   nur `workflow_dispatch` von `main`, Tests (Aufbau aus der Zugfolge, Pass-Regeln an gebauten Stellungen,
   Gleichstandsregeln, Wiederholbarkeit, Messanker greifen genau einmal, `index.html` unverändert). Pflicht sind außerdem:
   - **Zugkontext mit archiviertem Pass:** An einer der 15 Stellungen mit `gegnerzug` = Pass (§3) muss der Netzpfad am
     Messstand für den letzten Zug tatsächlich −1 erhalten (Messanker liest den Wert in `endspielNetzWurzel`), beim
     Antwortaufruf derselben Stellung den Kandidaten *c* und als Vorzug −1. Gegenprobe: Ohne `zugKontext` erhält der
     Netzpfad dort einen anderen Wert, der Test kann also anschlagen.
   - **Was nicht übergeben wird:** In beiden Aufrufen enthält `extra` nur `zugKontext`, also weder Komi noch `wertung`,
     `gegnerPasste` oder `kandidatenOrakel`.
   - **Unerwartete Rückgabe:** Ein künstlich erzwungenes `resign` vor der Wurzelbildung erscheint als Fehler mit Stellung
     und Grund und nicht als Pass. Der Entwicklungsteil
   darf dafür lokal nur in einzelnen Stellungen benutzt werden.
2. **Go für eine Zeitprobe** in Actions an 20 Stellungen des Entwicklungsteils; danach Paketgröße und Zeitbudget im Doc.
3. **Go für den Prüfsatz-Lauf**; Auswertung genau einmal; Nachtrag mit Rohdaten unter `docs/daten/endspiel-nachbewertung/`.

## 10. Was ein Ergebnis nicht aussagt

- **Positiv:** Der Orakelzug steigt in den Prüfstellungen öfter auf als ab. **Nicht** belegt ist, dass die Engine
  dadurch stärker spielt, dass die Suche den Zug wählt, oder dass der Rang des Orakelzugs ein Maß für Zugqualität ist;
  die Nähe zu GNU Go ist eine Hypothese (`kandidaten-orakel.md` §6).
- **Null oder negativ:** heißt nicht, dass eine Nachbewertung wirkungslos ist, nur dass diese eine Variante (Antwort
  nach Startgewicht, Rohfläche) den Orakelzug unter diesen Bedingungen nicht nach vorn bringt. Tiefere Antworten,
  Antworten mit Suche, andere Bewertungen und Mischungen sind nicht geprüft.
- Die Rohfläche kennt weder Komi noch tote Steine; ihre Fehler gehen in *d(c)* ein.
- Nur KI als Schwarz; nur Messbedingungen, nicht die Browser-Bedingungen auf „Schwer“; Fall „fehlt“ bleibt unbehandelt.

## 11. Festlegungen von Hazeberry (11.12.2026)

- Messstand `8555d646` mit `resignKomi` 0; Baseline und Variante mit denselben Stellungen, demselben Zugkontext und
  denselben 16 Kandidaten aus diesem Stand; die heutige Rangfolge ist die Vergleichsbasis; der Vierarm-Versuch begründet
  die Frage.
- Gegnerische Antwort: legaler Antwortkandidat mit dem höchsten Startgewicht vor der ersten Simulation, ohne
  MCTS-Suche; danach Flächenstand aus Sicht des ursprünglichen Spielers; reproduzierbare Gleichstandsregel; ausdrückliche
  Regeln für Pass und Partieende.
- Durchsicht von #495: Beim ersten Aufruf wird der rekonstruierte `extra.zugKontext` übergeben, beim Antwortaufruf der um
  den Kandidatenzug fortgeschriebene; Komi und Orakelzug bleiben bei beiden draußen; ein Test mit archiviertem Pass prüft,
  dass der Netzpfad −1 erhält. Ein ausdrückliches `pass` vor der Wurzelbildung führt zur Bewertung nach dem
  Kandidatenzug; ein unerwartetes `resign` bei `resignEnabled` 0 ist ein Fehler mit Stellung und Rückgabegrund und kein
  Pass.

**Von mir vorgeschlagen, zur Bestätigung:** Baseline-Ordnung nach Startgewicht statt nach Listenposition (§4); Antwort
Brett aus der archivierten Zugfolge statt aus einem Nachspielen
(§3); Teilung 20 + 20 je Archiv; Primärtest auf Partieebene, zusätzlich ohne `fuego-siege-D`; Zeit ohne Schwelle.

## 12. Nachtrag: Umsetzung (11.12.2026)

Hazeberry hat am 11.12.2026 „Go bitte“ gesagt; ich habe das als Go für **Schritt 1** (Umsetzung, §9) gelesen, nicht für Zeitprobe oder Prüfsatz-Lauf. Es ist **nichts gelaufen**
außer lokalen Tests und einer Funktionsprobe an **einer** Stellung (Befehlszeile, `--teil probe --probe 1`, zwei Sekunden; das ist keine Zeitaussage). `index.html` ist unverändert.

**Neu.**
- `auswertung/endspiel-nachbewertung/lauf.js`: `teilung`, `lauf` (Teil `entwicklung`, `pruefsatz` oder `probe`), `wiederhole`, `zeit`, `bericht`.
- `.github/workflows/endspiel-nachbewertung.yml`: nur `workflow_dispatch`, jeder Job nur auf `main`. Modus `zeitprobe` (20 Stellungen des Entwicklungsteils, ein Job) oder
  `pruefsatz` (16 Pakete zu je 5 Partien, danach ein Job mit der Wiederholung von 20 Stellungen in eigenem Prozess und dem Bericht). Der Messstand kommt per `git show 8555d646…:index.html`.
- `tests/endspiel-nachbewertung.js` (11 Tests; Eintrag in `tests/run.js`, `tests/README.md`; `endspielNachbewertung` in `MESSSTAND` von `tests/rahmen.js`).

**Festlegungen der Umsetzung** (die §4 offen gelassen hat):
- **Krisendauer:** `setzeKrisenDauer(null)`, also kein Zustand, in beiden Aufrufen; `tsumegoSunkCost` steht im Standard auf 0, die Krisendauer hat dort ohnehin keine Wirkung.
- **Zustände der Engine:** vor jedem Aufruf `neuePartie()` (kein übernommener Baum, Serien 0), das Netz-Gedächtnis wird mit übergebenem `zugKontext` nicht gelesen.
- **Legalität (§3):** Bis zum jeweiligen Zug wird geprüft, dass der Punkt leer ist, nicht der Ko-Punkt und kein Selbstmord; **Superko** wird nur an den Stellungen selbst über `getLegalMoves` geprüft (gespielter Zug und Orakelzug). Verstöße in der Zugfolge machen die ganze Partie ungültig (danach stimmt das Brett nicht mehr); ein nicht legaler Orakelzug ist nur ein Fehler seiner Stellung. Lokal nachgeprüft: Alle 4 800 Stellungen lassen sich ohne Datenfehler aufbauen.
- **Standardwerte:** `ki` der Partie muss `{mctsFixedSims: 120, resignEnabled: 0}` sein, und `passNachGegnerpass`, `musterAnkerPass`, `resignKomi` müssen 0 sein; sonst Abbruch.
- **Ein Stand je Prozess:** `ladeEngine` liefert für dieselbe Datei dieselbe Engine und bricht bei einer anderen ab (Test).
- **Auswahl der Zeitprobe:** die 20 Stellungen mit den kleinsten SHA-256-Werten von `probe/archiv/nr/mc` über den Entwicklungsteil aller vier Archive. **Wiederholung:** die 20 Stellungen mit Wurzel mit den kleinsten Werten von `wdh/archiv/nr/mc`.
- **Referenzsuche (§6):** Die volle Suche mit 120 Simulationen wird in jedem Lauf mitgemessen (`--suche an`, Standard). Ob sie im Prüfsatz-Lauf nur an einem Teil der Stellungen läuft, wäre ein Nachtrag nach der Zeitprobe.
- **Zeilen** tragen `commit` und die Prüfsumme der `index.html`; der Bericht verlangt sie in allen Zeilen gleich und gleich dem Messstand.

**Tests, die deine Durchsicht-Punkte absichern.** Eine Stellung mit archiviertem Pass (`leeres-brett-g-D`, Partie 60, Zug 181): Der Netzpfad bekommt im ersten Aufruf −1 als letzten Zug und den Vorzug aus der Zugfolge, im Antwortaufruf den Kandidaten und −1; ohne `zugKontext` bekommt er einen anderen Wert (die Gegenprobe). `extra` enthält in jedem Aufruf nur `zugKontext`. Ein erzwungenes `resign` ist ein Fehler ohne Nachwert; ein ausdrückliches `pass` der Antwort wird bewertet. Vier absichtlich eingebaute Fehler (kein Kontext, `resign` als Pass, Komi in `extra`, falscher Vorzug im Antwortaufruf) lassen jeweils genau den zuständigen Test fehlschlagen.

**Durchsicht der Umsetzung (11.12.2026, eigene).** Drei Lücken behoben: (1) Ein nicht legaler Orakelzug machte die ganze Partie ungültig, jetzt nur seine Stellung. (2) Die Wiederholbarkeit war nur mit demselben Vorgänger geprüft; der Test rechnet die Stellung jetzt erneut nach einer anderen Stellung mit voller Suche (im Lauf und in der Wiederholung gehen ihr verschiedene Aufrufe voraus). (3) Der gültige Weg des Berichts war ungetestet; ein Test füttert jetzt 2 400 gebaute Zeilen ein (gültig, Lesart positiv) und je eine Verletzung (Wiederholung abweichend, Partie aus dem Entwicklungsteil, fremder Commit, unter 95 %), die den Bericht ungültig und rot macht.

**Nicht geschehen:** Push, PR, Zeitprobe, Entwicklungs- oder Prüfsatz-Lauf, Merge. Offen für die Zeitprobe: das Paketmaß (5 Partien je Paket) ist eine Annahme und wird nach der Probe bestätigt oder geändert.

## 13. Nachtrag: Zeitprobe, Paketmaß, verwandte Messung in codex (11.12.2026)

**Zeitprobe.** Hazeberry hat am 11.12.2026 das Go für die Zeitprobe gegeben (§9 Schritt 2). Lauf 48712801016, Workflow auf `main` bei `584dcda`,
Messstand `8555d646`, Runner mit 4 Kernen (AMD EPYC 7763), Node v22.23.5. Die 20 Stellungen des Entwicklungsteils (Auswahl nach §12) hatten alle eine
Wurzel; 0 Fehler, 0 ohne Wurzel. Zeiten je Stellung in ms:

| | Median | p90 | Max |
|---|---:|---:|---:|
| Baseline (ein Aufruf bis zur Wurzel) | 56,5 | 64 | 168 |
| Nachbewertung (16 Antworten, Flächen) | 957 | 1 149 | 1 212 |
| volle Suche, 120 Simulationen | 103,5 | 124 | 175 |

Die Nachbewertung kostet im Median rund das **9,2-Fache** einer vollen Suche mit 120 Simulationen. Die Erwartung aus §6 („deutlich mehr als die
Baseline“) trifft zu; ob mehr oder weniger als eine volle Suche, war offen: mehr. Hochgerechnet auf die 2 400 Prüfstellungen sind es mit allen drei Teilen
rund 0,76 Stunden seriell (Mittel 1 137 ms je Stellung, aus 20 Stellungen, nicht ausgemessen). Actions-Zeiten, keine Handyzeiten. Auszug aus dem Joblog:
[`docs/daten/endspiel-nachbewertung/zeitprobe/zeitprobe.md`](daten/endspiel-nachbewertung/zeitprobe/zeitprobe.md). Die Rohzeilen liegen nur im
Actions-Artefakt (ID 16486363073, `sha256:7193eae8…`, läuft am 11.03.2027 ab); aus der Sitzung war der Speicher-Host der Artefakte nicht erreichbar.

**Paketmaß.** Es bleibt bei 16 Paketen zu je 5 Prüfpartien (§12). Je Paket rund 150 Stellungen, also nach der Probe einige Minuten; das Zeitlimit von
340 Minuten ist weit entfernt. Die volle Referenzsuche läuft in jeder Stellung mit. Workflow und Werkzeug bleiben dafür unverändert. Geändert ist nur die
Zahlendarstellung im Bericht (Dezimalkomma; im Log der Probe stand „56.500“ für 56,5 ms).

**Verwandte Messung in `Hazeberry/codex` (gelesen am 11.12.2026, `main` bei `d465996`).** `docs/prior-anhebung-ohne-orakel.md` geht von derselben
Grundlage aus (Vierarm-Versuch §14) und prüft eine Regel ohne Orakel **im Spiel**: Ab Zug 81 bekommt das Wurzelkind mit dem höchsten `quickEval` den
Spitzenprior (Arm H), gegen den Default (A) und eine zufällige Wahl (R). Ergebnis des Containerlaufs vom 28.11.2026 (dort §14; 120 Simulationen, Aufgabe
aus, 480 Paare je Vergleich, 98,75-%-Intervalle):

| Gegner | H − A | H − R |
|---|---|---|
| GNU Go Stufe 1 | −27,58 [−33,24; −21,92] | +5,25 [−0,78; +11,28] |
| Fuego (100 Spiele je Zug) | −22,41 [−29,20; −15,62] | +2,00 [−4,31; +8,31] |

**Einordnung.** Die dort gemessene Anhebung hat den Endstand deutlich verschlechtert, und gegenüber einer zufälligen Wahl ist kein Vorteil nachgewiesen.
Die Frage hier ist eine andere: Diese Prüfung greift nicht ins Spiel ein und misst nur, ob eine Nachbewertung mit Antwortzug den Orakelzug in der
Rangfolge hebt; die Auswahlregel ist eine andere (`quickEval` des eigenen Zuges dort, Flächenstand nach einer Antwort hier). Ein positives Ergebnis hier
wäre deshalb erst recht **kein** Hinweis auf einen Gewinn im Spiel; ein späterer Spielversuch müsste sich an dieser codex-Messung messen lassen und braucht
eine eigene Vorabfestlegung. Dass der Befund beim Schreiben von §1 fehlte, ist ein Versäumnis der Vorabfestlegung (codex war nicht gelesen).

**Nicht geschehen:** Prüfsatz-Lauf. Er braucht ein eigenes Go (§9 Schritt 3).

## 14. Nachtrag: Ergebnis des Prüfsatz-Laufs (Lauf 48769521662, 11.12.2026)

Hazeberry hat am 11.12.2026 das Go für den Prüfsatz-Lauf gegeben (§9 Schritt 3). Lauf 48769521662, Workflow auf `main` bei `584dcda`, Messstand
`8555d646` (`index.html` SHA-256 `89c81af8…`), 16 Pakete und Bericht grün. Der Prüfsatz ist damit **einmal** ausgewertet. Rohdaten, Bericht und
Prüfsummen: [`docs/daten/endspiel-nachbewertung/pruefsatz/`](daten/endspiel-nachbewertung/pruefsatz/). Der dort abgelegte `bericht.md` ist die unveränderte Ausgabe des Laufs; sein „p = 0.0000“ ist auf vier Stellen gerundet, die Werte unten stammen ungerundet aus `ergebnis.json`. Das Werkzeug gibt kleine p-Werte seitdem wissenschaftlich aus. Das Artefakt hat Hazeberry hochgeladen
(aus der Sitzung war sein Speicher-Host gesperrt); seine SHA-256 stimmt mit dem Digest von GitHub überein.

**Gültigkeit: gültig.** 2 400 von 2 400 Stellungen ausgewertet, 0 Fehler, 0 ohne Wurzel; Messstand in allen Zeilen gleich; Teilung eingehalten;
die 20 Wiederholungen im eigenen Prozess bitgleich; 963 Stellungen mit Orakelzug unter den 16 (verlangt ≥ 100).

**Orakelfälle:** drin 963, fehlt 1 415, GNU Go passt 22.

**Primär (Partieebene, §7):** Von 79 Partien mit Orakelzug unter den 16 hatten 16 mehr Aufstiege als Abstiege, 53 mehr Abstiege, 10 keine Differenz.
Exakter Vorzeichentest p = 9,1 · 10⁻⁶; Anteil der Partien mit Aufstiegsüberhang 0,232 [0,139; 0,349]. **Lesart nach §7: negativ** — die Nachbewertung
bringt den Orakelzug in mehr Partien nach hinten als nach vorn. Ohne `fuego-siege-D`: 11 gegen 39, p = 9,0 · 10⁻⁵, ebenfalls negativ.

**Beschreibend (Stellungsebene, kein Signifikanzurteil):** Aufstieg 153, gleich 481, Abstieg 329; mittlere Rangänderung −1,06 Plätze.

| nach | Aufstieg | gleich | Abstieg |
|---|---:|---:|---:|
| Ausgangsrang 1 | 0 | 162 | 148 |
| Ausgangsrang 2–8 | 102 | 249 | 167 |
| Ausgangsrang 9–16 | 51 | 70 | 14 |
| Zug 81–120 | 44 | 177 | 68 |
| Zug 121–160 | 50 | 170 | 105 |
| Zug 161–200 | 59 | 134 | 156 |

Je Archiv überwiegen die Abstiege in allen vier (Bericht). Von den 310 Orakelzügen auf Rang 1 verlor fast die Hälfte (148) die Spitze. Auf den hinteren
Rängen 9–16 stiegen mehr auf als ab; dort ist nur Aufstieg oder Gleich naheliegend (§7), das ist kein Hinweis auf einen Nutzen.

**Verdrängung:** Der Baseline-Spitzenzug verlor Rang 1 in 1 067 von 2 400 Stellungen (44 %); nur 40-mal war der Orakelzug die neue Spitze.

**Nachwert:** In 637 Stellungen (27 %) waren alle Nachwerte gleich, im Mittel gab es nur 2,5 verschiedene Werte je Stellung. Die Rohfläche nach zwei
Halbzügen unterscheidet die Kandidaten also grob; die Umordnung entsteht aus wenigen Stufen. Pass-Antworten: keine.

**Rechenzeit (Actions-Runner):** Nachbewertung im Median 831 ms, volle Suche mit 120 Simulationen 91 ms, Faktor 9,1; Baseline 51 ms. Bestätigt die
Zeitprobe (§13); keine Handyzeiten.

**Was das heißt und was nicht.** Unter diesen Bedingungen (Messstand `8555d646`, KI als Schwarz, Messbedingungen, diese eine Variante: Antwort nach
Startgewicht ohne Suche, Rohfläche) ordnet die Nachbewertung die 16 Kandidaten **vom Orakelzug weg**. Das ist keine Aussage über Spielstärke und kein
Beleg, dass jede Nachbewertung schadet (§10): Tiefere Antworten, Antworten mit Suche, andere Bewertungen und Mischungen sind nicht geprüft. Zusammen mit
der verwandten Spielmessung in codex (§13, H − A deutlich negativ) spricht nichts dafür, diese Variante ins Spiel zu bringen. **Keine Folge für das
Spiel, kein Schalter.** Ein weiterer Schritt in diese Richtung wäre eine eigene Vorabfestlegung mit eigenem Go.

