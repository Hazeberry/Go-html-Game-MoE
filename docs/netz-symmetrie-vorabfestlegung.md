<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Endspiel-Netz und Brettsymmetrie: Wie stark weichen die Startgewichte gleichwertiger Züge ab? (Vorabfestlegung, Entwurf)

**Stand: 14.12.2026, Entwurf. Nichts umgesetzt, nichts gerechnet.** Umsetzung (Werkzeug, Workflow, Tests) und Lauf beginnen **jeweils** erst nach eigenem
„Go“ von Hazeberry; der Lauf nur in GitHub Actions von `main`. **Das Spiel bleibt unverändert**; `index.html` wird nicht geändert. Es gibt keine
automatische Folgeentscheidung. Dieses Doc enthält Vorgaben für die Arbeit; Hazeberry liest es vor dem Merge.

## 1. Anlass und Frage

Go ist unter den acht Symmetrien des Bretts (vier Drehungen, jeweils mit und ohne Spiegelung) invariant: Dreht oder spiegelt man eine Stellung samt
Zugfolge, sind die gedrehten Züge genau so gut wie die ursprünglichen. Eine Engine sollte gleichwertigen Zügen deshalb gleiche Startgewichte geben.

- **Zufall** (`docs/zufall-startgewichte.md`, #502): An der Wurzel verschiebt das Rauschen der Bewertung die Startgewichte kaum (größte Änderung eines
  gemeinsamen Wurzelzugs 0,56 Prozentpunkte); in inneren Knoten ist die Verzerrung groß, ihre Wirkung auf die Zugwahl ließ sich dort nicht von
  allgemeiner Unruhe trennen. Dieser Teil ist nicht Gegenstand dieses Doc.
- **Endspiel-Netz** (lokale Probe am 14.12.2026, einzelne gebaute Stellung, keine Messung): In einer links-rechts-symmetrischen Stellung mit
  symmetrischem Zugkontext hatten spiegelgleiche Wurzelkinder bei Zug 101 Startgewichte im Verhältnis von im Median 2,04 (40 Paare, 10 Seeds, über die
  Seeds fast gleich); mit `endspielNetz` 0 war das Verhältnis 1,00. Das Netz (`docs/endspiel-netz.md`, `docs/endspiel-lerner.md`) ist ein
  Faltungsnetz; es wurde mit zufälligen Drehungen und Spiegelungen **trainiert**, rechnet aber nicht symmetrisch. Ab Zug 81 trägt es 80 % des
  Startgewichts der Wurzelkinder (`endspielNetz` 0,8) und bringt seine vier besten Punkte unter die 16 Kandidaten (`endspielNetzTop` 4).

**Frage:** Wie stark hängen die Netz-Wahrscheinlichkeiten und die daraus folgenden Startgewichte der Wurzel in echten Stellungen davon ab, in welcher der
acht gleichwertigen Ausrichtungen die Stellung vorliegt? Und wie oft ändert das, welcher Zug an der Wurzel das höchste Startgewicht hat und welche Züge
überhaupt Wurzelkind werden?

**Grenze der Aussage.** Gemessen wird eine **Abhängigkeit von der Ausrichtung**, keine Spielstärke. Ein Zug, dessen Gewicht je nach Ausrichtung
schwankt, ist nicht deshalb schlecht gespielt; ob die Asymmetrie Punkte kostet, wäre eine eigene Messung mit eigener Vorabfestlegung. Ob eine
Gegenmaßnahme (etwa das Netz über die acht Symmetrien zu mitteln) hilft, ist nicht Teil dieses Doc.

## 2. Messstand und Bedingungen

- **Messstand:** `8555d646bfd98243e03d07f4ba0692199dbce328` (`index.html` SHA-256 `89c81af8…`; seitdem auf `main` unverändert, geprüft am 14.12.2026),
  geladen per `git show`, wie in der Endspiel-Nachbewertung.
- Stufe „hard“, `mctsFixedSims` 120 (für die Wurzelbildung ohne Bedeutung, es wird nicht gesucht), `resignEnabled` 0, `extra` nur mit `zugKontext`,
  ohne `policyNet`. `passNachGegnerpass`, `musterAnkerPass` und `resignKomi` müssen 0 sein (Wächter, wie im Werkzeug der Nachbewertung).
- **`evalStreuung` 0 in den Hauptarmen** (N, K), damit die Rechnung nur von der Ausrichtung abhängt. Das Standardrauschen (`evalStreuung` 1,00)
  kommt als **ergänzende Robustheitsprüfung** in zwei weiteren Armen mit festgelegten Seeds dazu (§4).
- **Zufall, den `evalStreuung` nicht erfasst**, im Code am Messstand nachgesehen:
  - `quickEval` hat einen eigenen Zufallsterm; es wird nur in Rollouts und beim Ausbau innerer Knoten aufgerufen (index.html:4433 und 4798), also erst
    nach der Wurzelbildung. Für diese Diagnose ist es ohne Bedeutung.
  - Zwei Bewertungen geben für Züge ohne Freiheit und ohne Schlag `-10000 + Math.random()` zurück (index.html:3772 und 3926). Diese Zweige sind
    **nicht erreichbar**: `getLegalMoves` verwirft jeden solchen Zug (index.html:3183), und die Bewertung bekommt nur die gefilterten legalen Züge
    (index.html:5500). Sie gehen deshalb als **Konsistenzprüfung** ein: Je ein lesender Messanker zählt, wie oft einer der beiden Zweige in einem
    Aufruf erreicht wird; **erwartet ist 0**. Jeder Treffer wird mit Stellung, Arm, Ausrichtung und Zug gemeldet und ist untersuchungsbedürftig (§6).
- Je Aufruf `neuePartie()` und `Math.random = mulberry32(s)` mit `s` aus SHA-256(`archiv/nr/mc/g`); falls außer dem Rauschterm noch Zufall vor der
  Wurzel verbraucht wird, ist er damit wiederholbar.

## 3. Material

Die 4 800 Stellungen der P2-Daten (`docs/daten/diagnose-p1p2/rohdaten/<archiv>/p2.jsonl.gz`, vier Archive, 160 Partien, Zug 81 bis 200, jeder zweite
KI-Zug, KI immer Schwarz), aufgebaut aus der archivierten Zugfolge wie in `docs/endspiel-nachbewertung-vorabfestlegung.md` §3. Alle liegen im
Bereich des Netzes (`mc` ≥ 80). Es wird kein Parameter gewählt; deshalb gibt es keinen Entwicklungsteil, und alle 4 800 Stellungen werden einmal
ausgewertet. `fuego-siege-D` (nach Sieg ausgewählt) wird getrennt ausgewiesen.

## 4. Symmetrien und Arme

**Symmetrien.** Die acht Abbildungen *g* der Koordinaten (x, y) auf dem 19×19-Brett: Identität, Drehung um 90°, 180°, 270°, Spiegelung an der
Senkrechten, an der Waagerechten und an beiden Diagonalen. Je Stellung und *g* wird die **ganze Zugfolge** abgebildet und neu aufgebaut; damit sind
Brett, Gefangene, Ko-Punkt, Positionsgeschichte (Superko), letzter Stein und Zugkontext (`gegnerzug`, `eigenerVorzug`; ein Pass bleibt −1)
konsistent abgebildet. Alle Ergebnisse werden mit *g*⁻¹ in die ursprünglichen Koordinaten zurückgerechnet.

**Arme** (je Stellung und *g* ein Aufruf bis zur Wurzelbildung, Messanker wie in der Nachbewertung, keine Suche):

| Arm | `endspielNetz` | erfasst |
|---|---|---|
| **N** | 0,8 (Standard) | Netz-Wahrscheinlichkeit *q* aller Punkte, die 16 Wurzelkinder und ihre Startgewichte |
| **K** | 0 (Kontrolle) | die 16 Wurzelkinder und ihre Startgewichte ohne Netz |
| **N′** | 0,8 | wie N, aber `evalStreuung` 1,00 (Robustheitsprüfung) |
| **K′** | 0 | wie K, aber `evalStreuung` 1,00 (Robustheitsprüfung) |

N und K laufen mit `evalStreuung` 0, N′ und K′ mit dem Standardrauschen; die Seeds sind in allen Armen dieselben (§2). In N′ und K′ wirkt neben der
Ausrichtung auch das Rauschen, das in jeder Ausrichtung in anderer Reihenfolge verbraucht wird; deshalb sind sie nur Robustheitsprüfung.

K misst, wie viel Abhängigkeit von der Ausrichtung die übrige Engine ohne Netz schon hat (etwa durch Gleichstände, die die Sortierung nach Brettindex
entscheidet). Die Wirkung des Netzes ist der Unterschied zwischen N und K.

## 5. Endpunkte (vorab festgelegt)

Je Stellung, über die acht Ausrichtungen:

- **Primär: Spitze stabil**, gemessen nach Kandidatenauswahl und Mischung der Startgewichte, also an der Stelle, an der die Engine ihre Suche beginnt.
  Je Stellung: Die **Spitze** einer Ausrichtung ist die Menge der Züge mit dem höchsten Startgewicht (zurückgerechnet). Zwei Startgewichte gelten als
  gleich, wenn sie sich relativ um höchstens 10⁻¹² unterscheiden; so zählt ein Rundungsunterschied der Softmax-Summe, die je Ausrichtung in anderer
  Reihenfolge addiert wird, nicht als Wechsel. Die Spitze ist **stabil**, wenn diese Menge in allen acht Ausrichtungen dieselbe ist, in N und in K.
  Damit entscheidet bei einem echten Gleichstand nicht die Listenposition (die vom Brettindex und damit von der Ausrichtung abhängt). Gibt der Aufruf
  in einigen Ausrichtungen „keine Wurzel“ zurück und in anderen nicht, ist die Spitze dieser Stellung **nicht stabil**; der Bericht zählt solche
  Fälle getrennt. Eine Stellung heißt **„nur in N instabil“**, wenn die Spitze in K stabil ist und in N nicht, und **„nur in K instabil“** umgekehrt.
  - **Test auf Partieebene** (die Stellungen einer Partie sind nicht unabhängig): je Partie *D* = (Zahl „nur in N instabil“) − (Zahl „nur in K
    instabil“). **Partien mit *D* = 0 gehen nicht in den Test ein** (Gleichstände des Vorzeichentests); ihre Zahl wird getrennt ausgewiesen, ebenso
    die Zahl der Partien ohne auswertbare Stellung. Exakter Vorzeichentest über die Partien mit *D* ≠ 0 gegen 0,5, zweiseitig, α = 0,05.
    Clopper-Pearson (95 %) für den **Anteil der Partien mit *D* > 0 unter den Partien mit *D* ≠ 0**.
  - **Lesart:** p < 0,05 und mehr Partien mit *D* > 0 als mit *D* < 0 heißt: **Das Netz macht die Spitze der Wurzel von der Ausrichtung abhängig.**
    Spiegelbildlich: Das Netz macht sie stabiler. Sonst: kein nachgewiesener Unterschied.
  - **Sensitivitätsanalyse ohne `fuego-siege-D`** (nach Sieg ausgewählt): derselbe Test mit denselben Regeln, im Bericht als Sensitivitätsanalyse
    gekennzeichnet. Sie ändert die primäre Lesart nicht; weicht sie ab, nennt der Bericht beide.
  - Beschreibend dazu: die Zahlen auf Stellungsebene (McNemar ohne Signifikanzurteil) und Clopper-Pearson für den Anteil „Spitze nicht stabil“ je Arm.
- **Sekundär, beschreibend (ohne Signifikanzurteil).** Die Netz-Verteilung zeigt anschließend, ob eine instabile Spitze aus dem Netz selbst kommt oder
  erst aus Auswahl und Mischung:
  - **Netz direkt:** größte Gesamtvariationsdistanz der Netz-Verteilung *q* zwischen der Identität und einer anderen Ausrichtung (½ Σ |*q*₁ − *q*_g|
    über die legalen Punkte), als Median, p90 und Maximum über die Stellungen; Anteil der Stellungen, in denen der Punkt mit dem höchsten *q* nicht in
    allen Ausrichtungen derselbe ist; Anteil, in denen die vier besten Netzpunkte (`endspielNetzTop`) nicht dieselbe Menge sind.
  - **Wurzel:** Anteil der Stellungen, in denen die Menge der 16 Wurzelkinder nicht in allen Ausrichtungen gleich ist (N und K), getrennt danach, ob
    an der Grenze zu Rang 16 ein Gleichstand der Scores lag (dann entscheidet die Listenposition); für die Züge der Spitze der Identität das Verhältnis
    ihres größten zu ihrem kleinsten Startgewicht über die acht Ausrichtungen (Median, p90, Maximum; N und K).
  - **Symmetrie der übrigen Engine:** In K (ohne Netz, ohne Rauschen) sollten die Scores der Kandidatenliste nach Zurückrechnen in allen Ausrichtungen
    gleich sein. Gezählt wird, in wie vielen Stellungen das nicht so ist, mit den betroffenen Zügen; ein Treffer zeigt eine Abhängigkeit der Heuristik
    von der Ausrichtung (etwa in Mustern oder am Rand) und erklärt K-Instabilität, die nicht aus Gleichständen kommt.
  - **Zuordnung je instabiler Spitze in N:** Wechselt auch der Punkt mit dem höchsten *q* zwischen den Ausrichtungen, oder nur die Mischung? Wechselt
    die Menge der 16 Kinder (Aufnahme über die vier Netzpunkte) oder nur ihre Gewichte?
  - **Robustheit:** dieselben Endpunkte für N′ gegen K′, beschreibend, auf Partieebene (mit denselben Regeln für *D* = 0) und als
    Sensitivitätsanalyse ohne `fuego-siege-D`.
  - Aufteilung nach Archiv und nach Phase (Zug 81–120, 121–160, 161–200).

## 6. Gültigkeit

Zwei Zustände. **Gültig**, wenn alle folgenden Bedingungen erfüllt sind; sonst **ungültig**, „kein Urteil“ mit Grund, und der Lauf wird rot.

- **Abbildung richtig:** Für jede Stellung und jedes *g* ist das neu aufgebaute Brett Punkt für Punkt gleich dem abgebildeten Brett der Identität, die
  Gefangenen sind gleich, und Ko-Punkt sowie Zugkontext sind die abgebildeten. Eine einzige Abweichung macht den Lauf ungültig.
- **Deterministisch:** 20 vorab per Hash gewählte Stellungen werden in einem eigenen Prozess wiederholt; alle Größen aller vier Arme sind bitgleich (auch N′ und K′, deren Rauschen über die festen Seeds wiederholbar ist).
- **Startgewichte** endlich, Summe je Wurzel |Σ − 1| ≤ 10⁻⁹; **Netz-Verteilung** *q* endlich, Summe |Σ − 1| ≤ 10⁻⁹, und das Netz rechnet in N in
  jeder Stellung (Messanker in `endspielNetzWurzel`).
- **Konsistenz:** Die beiden Zähler der unerreichbaren Zweige (§2) stehen am Ende auf 0. Ein Treffer macht den Lauf ungültig, bis er untersucht ist.
- Mindestens 95 % der Stellungen ausgewertet (Aufbaufehler und unerwartete Rückgaben zählen dagegen, „keine Wurzel“ zählt als ausgewertet und
  geht nicht in die Endpunkte ein).

## 7. Ablauf und Aufwand

1. Hazeberry liest dieses Doc → **Go für die Umsetzung**: Werkzeug unter `auswertung/netz-symmetrie/` (es kann Rekonstruktion, Messanker und Wächter
   aus `auswertung/endspiel-nachbewertung/lauf.js` mitbenutzen; neu ist ein lesender Anker, der die Netz-Verteilung *q* nach
   `endspielNetzWahrscheinlichkeiten` festhält, und die beiden Zähler aus §2), Workflow nur `workflow_dispatch` von `main`, Tests: die acht Abbildungen und ihre
   Umkehrungen, Aufbau abgebildeter Partien (auch mit Ko und Pass), Rückrechnung, Gültigkeitsprüfungen, die beiden Zähler der unerreichbaren Zweige
   (an einer gebauten Eingabe, die den Zweig direkt erreicht, muss der Zähler anschlagen), Statistik mit Partien mit *D* = 0, Spitze als Menge mit Toleranz (ein gebauter
   Gleichstand darf nicht als Wechsel zählen), Bericht mit gebauten Zeilen; Eintrag im
   Bestand der Engine-Aufrufer (`tests/passregel-versuch.js`).
2. **Go für den Lauf**. Aufwand nach der Zeitprobe der Nachbewertung (Baseline im Median 51 ms je Aufruf): 4 800 Stellungen × 8 Ausrichtungen × 2 Arme
   = 76 800 Aufrufe für N und K, ebenso viele für N′ und K′, zusammen 153 600 Aufrufe, rund 2,2 Stunden Rechenzeit, auf 16 Pakete verteilt
   rund 8 Minuten je Paket. Eine eigene Zeitprobe ist dafür nicht vorgesehen.
3. Nachtrag mit Rohdaten unter `docs/daten/netz-symmetrie/`.

## 8. Was ein Ergebnis nicht aussagt

- **Positiv** (das Netz macht die Spitze abhängig von der Ausrichtung): Das ist eine Inkonsistenz der Engine, kein Nachweis eines Spielstärkeverlusts.
  Ob ein über die Symmetrien gemitteltes Netz besser spielt, bräuchte eine eigene Vorabfestlegung und eine gepaarte Spielmessung (Schalter, Standard
  aus); die Mittelung kostet etwa das Achtfache der Netzzeit.
- **Kein nachgewiesener Unterschied:** heißt nicht, dass das Netz symmetrisch ist; die beschreibenden Größen zeigen, wie groß die Abweichungen sind.
- Die gebaute Stellung der lokalen Probe (§1) ist kein Teil der Messung; ihr Faktor 2 ist keine Prognose.
- Nur KI als Schwarz und nur dieser Messstand. Das primäre Urteil gilt für `evalStreuung` 0; unter dem Standardrauschen gibt es nur die
  beschreibende Robustheitsprüfung (N′, K′).

## 9. Entscheidungen von Hazeberry (14.12.2026)

1. **Primärer Endpunkt „Spitze stabil“**: Entscheidend für die Engine ist, ob sich die Spitze nach Kandidatenauswahl und Mischung der Startgewichte
   verändert. Die reine Netz-Verteilung wird sekundär ausgewertet; sie hilft anschließend, die Ursache zu bestimmen.
2. **`evalStreuung` 0** für die isolierte Diagnose. Das Standardrauschen kommt als ergänzende Robustheitsprüfung mit festgelegten Seeds dazu (N′, K′).
   Die beiden Zufallsterme, die der Schalter nicht erfasst (index.html:3772, 3926), sind unerreichbar (index.html:3183, 5500) und gehen als
   Konsistenzprüfung mit erwartetem Zählerstand 0 ein; jeder Treffer ist untersuchungsbedürftig. Der Hinweis auf `quickEval` ist für diese Diagnose
   ohne Bedeutung (Aufruf erst nach der Wurzelbildung).
3. **Alle 4 800 Stellungen ohne Teilung**, als vorab vollständig definierte Diagnose. Voraussetzung: Es werden **keine Parameter oder Schwellen anhand
   der Ergebnisse nachjustiert**. Die statistische Auswertung erfolgt auf **Partieebene**, zusätzlich ohne das siegselektierte Archiv `fuego-siege-D`.
4. **Statistik:** Partien mit Differenz 0 gehen nicht in den Vorzeichentest ein und werden getrennt ausgewiesen; das Clopper-Pearson-Intervall gilt
   für den Anteil positiver Differenzen unter den Partien mit von 0 verschiedener Differenz; der Vergleich ohne `fuego-siege-D` ist eine
   Sensitivitätsanalyse.

**Vorschläge von mir (14.12.2026), zur Bestätigung:** Spitze als Menge der Züge mit höchstem Startgewicht mit relativer Toleranz 10⁻¹² (statt
Gleichstandsregel über die Listenposition); „keine Wurzel“ in nur einem Teil der Ausrichtungen zählt als instabile Spitze; Gleichstände an der Grenze zu
Rang 16 und eine Abhängigkeit der Heuristik von der Ausrichtung (in K) werden getrennt ausgewiesen.

## 10. Nachtrag: Umsetzung (14.12.2026)

Hazeberry hat am 14.12.2026 das Go für die Umsetzung gegeben (§7 Schritt 1). **Nichts gelaufen** außer lokalen Tests und einer Funktionsprobe an einer
Stellung (1,4 s für 8 Ausrichtungen × 4 Arme; keine Zeitaussage). `index.html` ist unverändert.

**Neu.**
- `auswertung/netz-symmetrie/lauf.js` mit den Befehlen `lauf` (je Archiv und Partiebereich), `wiederhole` und `bericht`. Aufbau aus der Zugfolge und
  das Material kommen aus `auswertung/endspiel-nachbewertung/lauf.js`; deren Engine-Lader wird nicht benutzt (ein Stand je Prozess). Eigene, nur
  lesende Messanker: Wurzelkinder mit Startgewichten und die Kandidatenliste mit Scores (dann Ende vor der ersten Simulation), die Netz-Verteilung
  nach `endspielNetzWahrscheinlichkeiten`, und je ein Zähler in den beiden unerreichbaren Zweigen von `evalEndgame` und `evalTsumego`.
- `.github/workflows/netz-symmetrie.yml`: nur `workflow_dispatch`, jeder Job nur auf `main`; 16 Pakete (je Archiv 4 × 10 Partien, nach Nummer
  sortiert), danach Wiederholung von 20 Stellungen in eigenem Prozess und Bericht.
- `tests/netz-symmetrie.js` (8 Tests; Einträge in `tests/run.js`, `tests/README.md`, `netzSymmetrie` in `MESSSTAND` von `tests/rahmen.js`) und der
  Eintrag als `waechter` im Bestand der Engine-Aufrufer (`tests/passregel-versuch.js`, jetzt 25 Aufrufer, 7 Wächter).

**Festlegungen der Umsetzung.**
- Die Ausrichtungen 0 bis 7: Identität, Drehungen um 90°, 180°, 270°, Spiegelung an der Senkrechten, der Waagerechten, der Haupt- und der
  Nebendiagonalen.
- **Abbildung richtig** (§6) prüft Brett, Gefangene, Ko-Punkt, letzten Stein, Zugkontext und die Größe der Positionsgeschichte.
- Die **Spitze** der Identität wird für das Verhältnis der Startgewichte über ihren ersten Zug (kleinster Index) verfolgt; fehlt er in einer
  Ausrichtung unter den Kindern, ist das Verhältnis nicht definiert und wird nicht gezählt (die Menge der Kinder ist dann ohnehin ungleich).
- Der **Kern** für die Wiederholung ist die SHA-256 über die zurückgerechneten Kinder, Kandidatenlisten und Netz-Verteilungen aller vier Arme und
  acht Ausrichtungen.

**Tests.** Die Rückrechnung der Koordinaten, die Toleranz der Spitze, die Regel für *D* = 0, die Meldung eines Zweigtreffers und die Erkennung eines
fehlenden Ko-Punkts haben je einen Test, den ein absichtlich eingebauter Fehler rot macht (geprüft). Zwei dieser Fehler (Zähler nicht ausgewertet,
Ko-Prüfung entfernt) blieben im ersten Testentwurf grün; die Tests sind daraufhin ergänzt.

**Nicht geschehen:** Push, PR, Lauf, Merge.

## 11. Nachtrag: Ergebnis des Laufs (Lauf 49273437345, 14.12.2026)

Hazeberry hat am 14.12.2026 das Go für den Lauf gegeben (§7 Schritt 2). Lauf 49273437345, Workflow auf `main` bei `17553e0`, Messstand `8555d646`;
16 Pakete (je 4 bis 7 Minuten) und Bericht grün. Bericht: [`docs/daten/netz-symmetrie/lauf1/bericht.md`](daten/netz-symmetrie/lauf1/bericht.md)
(aus dem Joblog; das Artefakt mit den Rohzeilen war aus der Sitzung nicht ladbar, ID, Prüfsumme und Ablaufdatum stehen dort).

**Gültigkeit: gültig.** 4 800 von 4 800 Stellungen ausgewertet, 0 Fehler, keine Stellung ohne Wurzel (auch nicht in einem Teil der Ausrichtungen);
jede Abbildung richtig; die 20 Wiederholungen im eigenen Prozess bitgleich; die beiden unerreichbaren Zweige 0- und 0-mal erreicht.

**Primär (Partieebene, N gegen K, `evalStreuung` 0):** In **allen 160 Partien** gab es mehr Stellungen „nur in N instabil“ als „nur in K instabil“
(*D* > 0: 160, *D* < 0: 0, *D* = 0: 0; keine Partie ohne auswertbare Stellung). Exakter Vorzeichentest p = 1,4 · 10⁻⁴⁸; Anteil *D* > 0 unter
*D* ≠ 0: 1 [0,977; 1]. **Lesart nach §5: Das Netz macht die Spitze der Wurzel von der Ausrichtung abhängig.**
**Sensitivitätsanalyse ohne `fuego-siege-D`:** 120 von 120 Partien, p = 1,5 · 10⁻³⁶, dieselbe Lesart.

**Beschreibend (Stellungsebene):** Die Spitze war mit Netz in 3 572 von 4 800 Stellungen nicht in allen acht Ausrichtungen dieselbe (74,4 %
[73,2; 75,6]); ohne Netz in einer (0,02 %). In allen vier Archiven und allen drei Phasen ähnlich (Bericht).

**Sekundär, zur Ursache (beschreibend):**
- **Netz direkt:** Die Netz-Verteilung *q* weicht zwischen den Ausrichtungen stark ab: größte Gesamtvariationsdistanz gegenüber der Identität im
  Median 0,364 (p90 0,446, Max 0,627). Der Punkt mit dem höchsten *q* war in 3 703 Stellungen nicht in allen Ausrichtungen derselbe, die vier besten
  Netzpunkte in 4 755.
- **Zuordnung:** Von den 3 572 instabilen Spitzen in N wechselte in 3 528 auch der Netz-Spitzenpunkt, in 3 449 die Menge der 16 Kinder. Die
  Instabilität kommt damit aus dem Netz selbst und wird über Aufnahme (die vier Netzpunkte) und Gewichtung an die Wurzel weitergegeben.
- **Wurzel:** Die Menge der 16 Kinder war mit Netz in 4 626 Stellungen nicht gleich, ohne Netz in 420, davon 393 mit Gleichstand an Rang 16 (dort
  entscheidet die Listenposition). Das Startgewicht des Spitzenzugs der Identität schwankte über die acht Ausrichtungen mit Netz im Median um den
  Faktor 2,38 (p90 4,37, Max 16,0), ohne Netz um 1 (p90 1, Max 1,54).
- **Symmetrie der Heuristik:** Ohne Netz waren die Scores der Kandidatenliste in 500 Stellungen nicht in allen Ausrichtungen gleich, ohne dass das die
  Spitze änderte (K instabil nur in einer Stellung). Woher diese Abweichung kommt, ist nicht untersucht (Hypothese: richtungsabhängige Teile der
  Heuristik, etwa Muster oder Randbehandlung).
- **Robustheit (Standardrauschen, N′ gegen K′):** dieselbe Lesart, 160 von 160 Partien (p = 1,4 · 10⁻⁴⁸), ohne `fuego-siege-D` 120 von 120; auf
  Stellungsebene nur N′ instabil 3 476, nur K′ 24, beide 96.

**Was das heißt und was nicht.** Unter diesen Bedingungen (Messstand `8555d646`, KI als Schwarz, Archivstellungen ab Zug 81) hängt in rund drei
Vierteln der Stellungen von der bloßen Ausrichtung des Bretts ab, welcher Zug an der Wurzel das höchste Startgewicht hat; Ursache ist das
Endspiel-Netz, das gleichwertige Stellungen in verschiedenen Ausrichtungen verschieden bewertet. Das ist eine Inkonsistenz der Engine, **kein
Nachweis eines Spielstärkeverlusts** (§8): Ob die Suche mit 120 Simulationen die Unterschiede ausgleicht, ist nicht gemessen, und ob ein über die acht
Ausrichtungen gemitteltes Netz besser spielt, ist nicht gemessen. **Keine Folge für das Spiel.** Eine Gegenmaßnahme (Mittelung, etwa 8-fache
Netzzeit) bräuchte eine eigene Vorabfestlegung und eine gepaarte Spielmessung mit Schalter (Standard aus).
