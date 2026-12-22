<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Komi im Zweig „alle legalen Züge todgeboren“: Schalter `resignKomi` (Vorabfestlegung einer Spieländerung)

**Stand: 10.12.2026, Entwurf der Vorabfestlegung; Umsetzung am 11.12.2026 (§11, Standard 0, nicht gemessen).**
Dieses Doc legt eine **Änderung am Spiel** vorab fest, als Schalter mit Standard „aus“. Es erteilt **kein Go für die Umsetzung** und **keines für die Aktivierung im normalen Spiel**; beides sind eigene Entscheidungen von Hazeberry. Es enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge.
Die Zielregel und die Entscheidungen in §9 stammen von Hazeberry (10.12.2026).

## 1. Anlass

Der Befund aus PR #489 (Weiß gibt bei Komi 7,5 trotz Führung auf), die Ursache im Code und die Messung dazu stehen in [`komi-aufgabe-vorabfestlegung.md`](komi-aufgabe-vorabfestlegung.md) (§1, §11 und §12). Kurz: Verwirft der Benson-Filter in `_getAIMoveKern` alle legalen Züge, gibt die KI auf, wenn `resignEnabled`, `mc ≥ resignMinMoves`, `zurueck` und `_allDeadStreak ≥ resignAllDeadStreak` gelten. `zurueck` ist `estimateArea(board, aiColor) < estimateArea(board, opp)` und kennt das Komi nicht („wie überall in der Engine“).
Gemessen (Lauf 1, 1 000 Selbstspielpartien mit 120 Simulationen, ohne Vorgabe, Aufgabe an): **0 strukturelle Aufgaben**, einseitige exakte obere 95-%-Grenze 0,299 % je Partie unter der Modellannahme unabhängiger Partien. Der Fehler ist dort **nicht beobachtet**, nur an einer konstruierten Stellung (#489) gezeigt.

## 2. Zielregel (Hazeberry, 10.12.2026)

Wenn der Benson-Filter alle legalen Züge verwirft, darf die KI (Weiß oder Schwarz) nur dann wegen Rückstands aufgeben, wenn die Wertung **mit dem eingestellten Komi aus Sicht des Spielers am Zug tatsächlich einen Rückstand** ergibt. Bei Gleichstand oder Führung passt sie.

**Umsetzung der Regel als Einschränkung.** `zurueck` (Rohfläche ohne Komi) bleibt **Voraussetzung**. Zusätzlich muss die aufgebende Farbe auch nach dem eingestellten Komi hinten liegen:

- Flächen `A` (eigene Farbe) und `B` (Gegner) aus `estimateArea`, Komi `k` (aus `extra.komi`).
- Weiß: Rückstand mit Komi, wenn `A + k < B`. Schwarz: Rückstand mit Komi, wenn `A < B + k`.
- Aufgegeben wird nur bei `zurueck` **und** Rückstand mit Komi (und den übrigen, unveränderten Bedingungen). **Gleichstand** (`A + k = B` bzw. `A = B + k`) und Führung führen zu Pass.
- Für Schwarz ändert sich bei `k ≥ 0` nichts: Wer ohne Komi hinten liegt, liegt mit Komi auch hinten. Für Weiß entfällt die Aufgabe in den Stellungen, in denen der Rückstand ohne Komi kleiner als `k` ist.
- Der Wert 7,5 ist ein **Testwert**, keine Konstante im Code. Der Code liest das eingestellte Komi aus `extra.komi`; die Tests benutzen mehrere Werte.

## 3. Was sich ändert und was nicht

- **Gegenstand:** nur die Bedingung `zurueck` im Zweig „alle legalen Züge todgeboren“ (`index.html`, `_getAIMoveKern`, Abschnitt „Benson-Zugfilter“).
- **Dieselbe Rohfläche** aus `estimateArea`. Es ändert sich genau die Berücksichtigung des Komis. Die Behandlung toter Steine (die Rohfläche zählt tote, noch stehende Ketten als lebend) ist **eine eigene Entscheidung** und nicht Gegenstand.
- **Nur Flächenwertung.** Ist `extra.wertung` die Territory-Wertung, bleibt das bisherige Verhalten; die Gefangenen gehen hier nicht ein.
- **Nicht Gegenstand:** die Aufgabe über Q (`resignQ`, `resignStreak`), `resignAreaMargin`, die Komi-Blindheit der Bewertung (`komi-bewusstsein.md`), die Versuchsregel „Pass nach Gegnerpass“, die Zählvorschau.

## 4. Schalter

`PARAMS.resignKomi`, Standard **0**. Eintrag in `PARAMS` und `PARAMS_DEFAULT` (Dashboard: Tooltip ohne Anführungszeichen).
- **`resignKomi` 0 oder fehlende Komi-Angabe: bisheriges Verhalten, bitgleich.** Fehlende Angabe heißt: kein `extra`, `extra.komi` fehlt, ist nicht endlich oder `extra.wertung` ist Territory.
- **`resignKomi` 1 und eine endliche Komi-Angabe in Flächenwertung:** die Einschränkung aus §2.
- Die **Aktivierung für das normale Spiel (Standard 1) bleibt eine eigene Entscheidung** mit eigener Vorabfestlegung; dieser Patch ändert das Verhalten im normalen Spiel nicht.

## 5. Umsetzung (Vorgaben)

1. **Komi bis zur Entscheidung.** `getAIMove` bekommt `extra` (mit `komi`, `wertung`) schon heute, reicht es aber nicht an `_getAIMoveKern` weiter. Vorschlag: eine Modulvariable im Muster von `_zugKontext` und `_musterGegnerPasste` (in `getAIMove` setzen, im `finally` zurücksetzen), damit die Signatur von `_getAIMoveKern` und seine Aufrufer unverändert bleiben. **Das Muster passt nur, wenn jeder Aufruf den Wert neu setzt.** Ein Test führt deshalb direkt nach einem Aufruf mit Komi 7,5 einen Aufruf ohne Komi aus, damit auffällt, wenn der zweite das vorige Komi übernimmt. **Das Komi 0 ist ein gültiger Wert** und darf nicht wie „fehlt“ behandelt werden (die Prüfung ist `Number.isFinite`, keine Wahrheitsprüfung).
2. **Die Serie.** `_allDeadStreak` zählt wie bisher weiter, auch wenn wegen des Komis gepasst wird; die Pass-Entscheidung im neuen Fall ändert ihn nicht.
3. **Passgrund.** Der Zusatz „, Rückstand nur ohne Komi“ steht **genau dann**, wenn die bisherigen Voraussetzungen zur Aufgabe erfüllt sind (`resignEnabled`, `mc ≥ resignMinMoves`, `zurueck`, Serie ≥ `resignAllDeadStreak`) und **allein die Komiprüfung** sie verhindert. In allen anderen Pass-Fällen bleibt der Text wie bisher („Pass — alle N legalen Züge wären todgeboren (Benson)“). Er enthält weiter „todgeboren“, damit `passBenson` und die Erkennung der strukturellen Aufgabe im Harness unverändert greifen.
4. **Harness (`ab-harness.js`).** Er gibt der Engine kein `extra`, der Schalter wäre dort **still wirkungslos**, wie es bei `passNachGegnerpass` war (`docs/passregel-wege-vorabfestlegung.md`). Deshalb bricht der Harness ab, wenn ein Arm `resignKomi=1` setzt, mit klarer Meldung; die Hilfe nennt es. Ein A/B mit dem Schalter braucht eine eigene Vorabfestlegung.
5. **Weg zur Entscheidung im Browser.** Die Umsetzung prüft, dass das Komi aus `passExtra()` bis in den Worker und die Entscheidung gelangt (Browser-Test), nicht nur im Node-Test.

## 6. Prüfung (vorab festgelegt)

Alle Tests laufen lokal und in der CI; Läufe über Archivdaten und Engine-Vergleiche nur in GitHub Actions und nur nach Go.
1. **Ausgeschaltet: auf den geprüften Stellungen identisch.** Mit `resignKomi` 0 liefert `getAIMove` an den Stellungen und Komi-Werten der Tests dieselben Antworten (Typ, `info`) wie der Stand vor der Änderung (`ff34a94`, in einem eigenen Prozess geladen); `PARAMS_DEFAULT` unterscheidet sich nur um den neuen Eintrag. **Das ist ein lokaler Vergleich an wenigen Stellungen und ausdrücklich kein allgemeiner Beleg für Bitgleichheit.** Ein solcher Beleg wäre ein Engine-Vergleich an Archivstellungen (`engine-vergleich.yml`, je Stand ein eigener Prozess) mit **eigenem Go**; gleich gilt erst nach der Vorprüfung (Priors, Abdeckung), sonst KEIN URTEIL.
2. **Fehlende Angabe.** Auch mit `resignKomi` 1 gilt das bisherige Verhalten ohne `extra`, ohne `komi`, bei `NaN` oder unendlichem Komi und bei Territory-Wertung.
3. **Weiß-Fälle aus #489.** Mit `resignKomi` 1: Komi 0 gibt Pass, Pass, Aufgabe; Komi 7,5 gibt Pass, Pass, Pass. Diese beiden Fälle und der Schwarz-Fall (Nr. 5) **sichern die gewählte Einschränkung ab**.
4. **Grenzen des Rückstands.** An derselben Stellung (Weiß hinten, Rückstand ohne Komi 5): Komi 4,5 gibt Aufgabe (hinten mit Komi), Komi 5 gibt Pass (**Gleichstand**), Komi 5,5 gibt Pass (Führung); Komi 0 und Komi 3 geben Aufgabe.
5. **Schwarz.** An der farbvertauschten Stellung (Schwarz hinten): Aufgabe wie bisher, unabhängig vom Komi (0, 3, 7,5).
6. **Komi 0 mit Schalter an** gleicht dem Schalter aus (an einer Reihe von Stellungen).
7. **Serie und Passgrund.** Die Serie zählt im neuen Fall weiter (drei Pässe wegen des Komis, dann Aufgabe bei Komi 0 im vierten Aufruf); der Zusatz steht nur im Pass, den allein die Komiprüfung verhindert hat (nicht bei Serie 1 und 2); der Pass-Text enthält „todgeboren“; der Harness bricht bei `resignKomi=1` ab (Test).
7a. **Keine Übernahme des Komis.** Direkt nach einem Aufruf mit Komi 7,5 gilt ein Aufruf ohne Komi wie ohne Schalter; Komi 0 wird als gültiger Wert erkannt (Test der Prüffunktion), `NaN`, unendliche Werte, Zeichenketten und Territory nicht.
8. **Die vorhandenen Suiten** bleiben grün (`node tests/run.js`); neue Testdateien kommen in `ALLE` in `tests/run.js` und in `tests/README.md`. Das Skript aus PR #489 wird als Regressionstest übernommen (mit `Required Notice:` und SPDX-Zeile), sobald #489 gemergt ist; vorher als eigene Testdatei.

## 7. Messung

Keine Spielstärkemessung. Die Begründung ist die **Regelkonsistenz** (die Aufgabe folgt der Wertung mit dem eingestellten Komi) und die **Regression aus #489**, nicht ein Stärkegewinn. Lauf 1 (0 von 1 000) zeigt, dass das Ereignis im Selbstspiel selten ist; ein Unterschied der Siegquote wäre dort nicht messbar. Ob es in Partien von Menschen gegen die KI häufiger vorkommt, ist nicht gemessen.

## 8. Grenzen

- Die Rohfläche kann bei toten, noch stehenden Ketten falsch liegen (K-B-Fälle der Komi-Aufgabe); das ändert dieser Patch nicht.
- Der Eingriff betrifft nur einen Zweig der Aufgabe. Andere komi-blinde Stellen (Q-Aufgabe, Bewertung, Rollouts) bleiben unberührt.
- Für `k < 0` (nicht vorgesehen) gilt die Formel aus §2 ebenfalls; die Einschränkung wirkt dann bei Schwarz statt bei Weiß.

## 9. Entscheidungen (Hazeberry, 10.12.2026)

1. **Bestehendes Kriterium einschränken.** Im Zweig „alle legalen Züge todgeboren“ bleibt `zurueck` Voraussetzung; zusätzlich muss die aufgebende Farbe auch nach dem eingestellten Komi hinten liegen. Bei Gleichstand oder Führung passt sie. 7,5 ist der Testwert, keine Konstante im Code.
2. **Dieselbe Rohfläche aus `estimateArea`.** So ändert sich genau die Berücksichtigung des Komis. Die Behandlung toter Steine ist eine eigene Entscheidung. Der Eingriff gilt für die Flächenwertung.
3. **`resignKomi` mit Standard 0** für einen separat prüfbaren Patch. Im ausgeschalteten Zustand und bei fehlender Komi-Angabe gilt das bisherige Verhalten. Eine spätere Aktivierung für das normale Spiel bleibt eine eigene Entscheidung.

**Vorschläge des Entwurfs** (Hazeberry entscheidet): Territory-Wertung bleibt unverändert (§3); Modulvariable statt neuer Signatur (§5 Nr. 1); Info-Zusatz „, Rückstand nur ohne Komi“ (§5 Nr. 3); Abbruch im Harness bei `resignKomi=1` (§5 Nr. 4); der Beleg „bitgleich“ per Engine-Vergleich in Actions (§6 Nr. 1).

## 10. Freigaben

Hazeberry hat am 11.12.2026 das Go für die **Umsetzung und die lokalen Regressionstests** gegeben. Es erteilt weder Push noch PR noch Merge, keinen Engine-Vergleich in Actions und keine Aktivierung des Schalters im normalen Spiel.

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Der Merge ist **kein** Go für die Umsetzung, **keines** für einen Lauf in GitHub Actions (Engine-Vergleich) und **keines** für die Aktivierung des Schalters im normalen Spiel. Das Spiel (`index.html`) bleibt mit diesem Doc unverändert.

## 11. Nachtrag: Umsetzung (11.12.2026)

Hazeberry hat am 11.12.2026 das Go für die Umsetzung und die lokalen Regressionstests gegeben (nicht für Push, PR, Merge, Engine-Vergleich oder die Aktivierung). Umgesetzt mit **Standard 0**: Im normalen Spiel ändert sich nichts, solange der Schalter nicht gesetzt wird. **Nicht gemessen, nichts über Spielstärke.**

**Änderungen.**
- `index.html`: `PARAMS.resignKomi: 0` (Eintrag mit Kommentar; Dashboard-Feld mit Tooltip ohne Anführungszeichen), `let _aufgabeKomi = null`, die reine Funktion `aufgabeKomiAus(extra)` (endliche Zahl aus `extra.komi`, sonst `null`; Komi 0 gültig; Territory `null`), in `getAIMove` **bei jedem Aufruf** `_aufgabeKomi = aufgabeKomiAus(extra)` und im `finally` `null`, und im Zweig „alle legalen Züge todgeboren“ die Einschränkung (`eigen` und `fremd` aus `estimateArea`, `komiHalt` nur bei `resignKomi ≥ 1`, endlichem Komi und `zurueck`).
  Der Zusatz „, Rückstand nur ohne Komi“ steht im Pass genau dann, wenn Aufgabe nach den bisherigen Bedingungen (inklusive der Serie) möglich wäre und allein die Komiprüfung sie verhindert. Die Signatur von `_getAIMoveKern` ist unverändert.
- `ab-harness.js`: bricht bei `resignKomi=1` in einem Arm ab (wie bei `passNachGegnerpass`), die Hilfe nennt den Wächter. Die Kennung `params_hash` der Rohdumps lässt `resignKomi` bei Wert 0 weg (wie `musterAnkerPass`), damit Läufe mit ausgeschaltetem Schalter dieselbe Kennung tragen wie vor der Änderung. Das hat `tests/muster-anker-pass.js` aufgedeckt: Ohne diese Zeile änderte allein der neue Eintrag in `PARAMS_DEFAULT` den `params_hash` aller künftigen Läufe.
- `tests/rahmen.js`: `aufgabeKomiAus` in der Liste der herausgereichten Namen.

**Tests** (`tests/resign-komi.js`, 11 Tests, `tests/resign-komi-stellungen.js` und `tests/resign-komi-szenarien.js` als Hilfen; `tests/browser-resign-komi.js`, 2 Tests; Einträge in `tests/run.js` und `tests/README.md`):
- Stellungen: eine Seite mit zwei Zwei-Punkt-Augen, die andere mit einem Ein-Punkt-Auge (ein zweites wäre ein legaler Zug), die Grenzspalte feint die Rohfläche auf 2 Punkte genau ein; die Rückstände 5 und 1 werden mit `estimateArea` nachgerechnet, und alle legalen Züge der ziehenden Farbe sind todgeboren. Die Stellung des #489 selbst (2 141 Halbzüge) ist nicht im Repository; der Fall „Weiß 5 Punkte hinten“ bildet seine Rohfläche nach.
- **Weiß** (Rückstand 5): Komi 0, 3 und 4,5 Aufgabe; 5 (Gleichstand), 5,5 und 7,5 Pass mit Zusatz. Rückstand 1: Komi 0 und 0,5 Aufgabe; 1 und 2 Pass. **Schwarz** (farbvertauscht): Aufgabe bei Komi 0, 3 und 7,5, mit Schalter an wie aus. **Grenze des Eingriffs (Umkehrung):** Führt die ziehende Farbe ohne Komi um 5 Punkte, ist `zurueck` nicht erfüllt, und sie passt bei allen Komi-Angaben, Schwarz (führt ohne Komi um 5, läge mit 7,5 hinten) ebenso wie Weiß, mit Schalter an wie aus. Dieser Test ist der einzige, der eine versehentliche Ausweitung des Aufgabekriteriums (Rückstand mit Komi allein genügt) erkennt; ein absichtlich eingebauter Fehler dieser Art ließ nur ihn fehlschlagen. Diese Fälle sichern die gewählte Einschränkung ab.
- **Schalter aus:** immer Aufgabe wie bisher, Text ohne Komi-Zusatz. **Fehlende oder unbrauchbare Angabe** (kein `extra`, leer, `NaN`, unendlich, Zeichenkette, Territory): bisheriges Verhalten auch mit Schalter an. Komi 0 ist gültig (Prüffunktion).
- **Keine Übernahme:** Die Folge Komi 7,5, ohne Komi, Komi 0, 7,5, leeres `extra`, 7,5, 5, 4,5 liefert Pass, Aufgabe, Aufgabe, Pass, Aufgabe, Pass, Pass, Aufgabe. Ein absichtlich eingebauter Fehler (Komi nur setzen, wenn `extra` da ist, ohne Rücksetzen im `finally`) lässt genau diesen Test und den zur fehlenden Angabe fehlschlagen.
- **Serie und Passgrund:** Bei `resignAllDeadStreak` 3 zwei Pässe ohne Zusatz, der dritte mit Zusatz („todgeboren“ bleibt erkennbar), der vierte Aufruf mit Komi 0 gibt auf (die Serie hat weitergezählt).
- **Ausgeschaltet, auf den geprüften Stellungen identisch:** In je einem eigenen Prozess werden die sechs Stellungen (Weiß 5 und 1 hinten, Schwarz 5 und 1 hinten, Weiß und Schwarz 5 vorn) mit sieben Komi-Angaben (keine, 0, 3, 4,5, 5, 5,5, 7,5), also 42 Entscheidungen, am Stand vor der Änderung (`ff34a94`) und an der Arbeitskopie mit `resignKomi` 0 und mit dem Standard durchgespielt: Typ und Text sind gleich, und `PARAMS_DEFAULT` unterscheidet sich nur um `resignKomi: 0`. **Das ist ein lokaler Vergleich an diesen wenigen Stellungen und kein allgemeiner Beleg für Bitgleichheit.** Ein solcher Beleg wäre ein Engine-Vergleich an Archivstellungen in GitHub Actions und braucht ein eigenes Go.
- **Browser:** Mit `resignKomi` 1 passt Weiß (Stufe schwer, also über den Worker, `state.aiWorker` vorhanden) bei Komi 7,5 aus `passExtra()`, und das Protokoll nennt „Rückstand nur ohne Komi“; mit 0 gibt Weiß auf.
- **Kennung `params_hash` (historische Kompatibilität):** `tests/korrektur-gruppe1.js` hält eine feste Referenz: Mit der Konfiguration `--games 2 --maxmoves 8 --komi 7.5 --A/--B mctsFixedSims=4,resignEnabled=0 --seed 5` liefert der Stand vor `resignKomi` (`ff34a94`, dortiges Harness und dortige `index.html`) `762a2680b96412ed0cbebc9b9c8dd247deb946fb5a9512948b43890cf3125256`. Der Test verlangt dieselbe Kennung vom heutigen Harness mit der alten `index.html` und mit der heutigen, solange sich die Standardwerte nur um `resignKomi` unterscheiden (kommen später weitere Standardwerte hinzu, entfällt nur der zweite Teil, mit Grund als skip). Entfernt man das Weglassen bei Wert 0 oder ändert die Formel, schlägt der Test an.
- **Harness:** Abbruch bei `resignKomi=1` in `--A` und `--B` mit Meldung; mit `resignKomi=0` läuft er durch.

**Nicht geschehen:** Push, PR, Merge, Engine-Vergleich in Actions, Aktivierung im normalen Spiel, jede Messung.

## 12. Nachtrag: Regressionstest aus #489 (22.12.2026)

Wie in §6 Nr. 8 vorgesehen: Skript und Zugfolge aus #489 liegen unter `docs/daten/benson-komi/`, und `tests/benson-komi.js` spielt die 2 141 Halbzüge nach. Mit `resignKomi` 0 gibt Weiß bei Komi 0 und 7,5 nach Halbzug 2141 auf, mit 1 nur bei Komi 0 (§6 Nr. 3). Damit ist der Satz in §11, die Stellung sei nicht im Repository, überholt. Der Standard bleibt 0; die Aktivierung im normalen Spiel ist weiter eine eigene Entscheidung.

## 13. Nachtrag: Standard 1 (22.12.2026)

Der Schalter ist im normalen Spiel eingeschaltet. Entscheidung, Grenzen und Umsetzung stehen in
[`resign-komi-aktivierung-vorabfestlegung.md`](resign-komi-aktivierung-vorabfestlegung.md). „Standard 0“ in diesem Doc beschreibt den Stand davor. Der Harness rechnet ohne Angabe weiter mit 0.
