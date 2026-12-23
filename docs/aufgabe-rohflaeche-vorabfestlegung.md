<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Rohfläche als Aufgabebremse: Messung an neuen Partien (Vorabfestlegung)

**Stand: 23.12.2026. Status: Entwurf, nichts umgesetzt, nichts gemessen.** Grundlage sind die Vorgaben von Hazeberry vom 23.12.2026 (§11).

Dieses Doc enthält Vorgaben für Werkzeug, Workflow und Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist **kein** Go für die Umsetzung und
keines für einen Lauf (§9). **Das Spiel bleibt unverändert.** Ergebnisse kommen als Nachtrag darunter; §1 bis §10 werden danach nicht mehr geändert.

## 1. Anlass

Die KI gibt auf „Schwer“ auf, wenn ihre Gewinneinschätzung Q fünf eigene Suchen in Folge höchstens −0,95 beträgt. In der Messung vom 18.12. waren
91 von 622 solchen Aufgaben falsch: Der Aufgebende hätte nach GNU Go noch gewonnen (`docs/aufgabe-q-vorabfestlegung.md`, Nachtrag 4).

Die Archivrechnung zur Aufgabebremse (`docs/aufgabebremse-vorabfestlegung.md`, Nachtrag 2) prüfte die Zählvorschau als zweite Bedingung. Nur beschreibend
lief dort die **Rohfläche mit Komi** mit und schnitt fast gleich gut ab, bei weniger Aufwand und halb so vielen langen Partien.

**Hypothese:** Gibt die KI nur auf, wenn sie nach der Rohfläche mit Komi mindestens 25 Punkte hinten liegt, enden weniger Partien falsch, und zwar mehr,
als sich mit bloßem Abwarten bei ähnlichem Aufwand erreichen lässt.

**Warum eine neue Messung:** Idee und Grenze stammen aus denselben 622 Partien. Dort lässt sich beides nicht bestätigen.

**Was dagegen spricht:**
- **Auslese:** R(25) wurde an diesen Daten ausgewählt und erst danach als bester Kandidat erkannt. Sein Vorsprung ist deshalb eher zu günstig geschätzt.
- **Unsicherheit:** Gegen W(12) unterscheiden sich im Archiv nur 37 Partien, 24 davon zugunsten der Rohfläche (65 %, 95-%-Intervall 47 bis 80 %). Auch
  „kein Vorteil“ passt dazu.
- **Anderer Spielstand:** Das Archiv stammt von `ec417085`. Seitdem ist `netzTopSchutz` dazugekommen und eingeschaltet, die KI spielt also anders.

## 2. Fragen

1. **Wirkung:** Enden mit R(25) deutlich weniger Partien falsch als heute, bei vertretbarem Aufwand?
2. **Vorteil, Stufe 1:** Ist R(25) besser als das Abwarten W(11), das im Archiv einen ähnlichen Aufwand hatte?
3. **Vorteil, Stufe 2:** Ist R(25) sogar besser als das teurere Abwarten W(12)?

Stufe 2 allein wäre schwer zu lesen: W(12) kostete im Archiv 5 Halbzüge mehr. Fiele die Rohfläche dort durch, bliebe offen, ob sie nichts bringt oder ob
W(12) nur vom höheren Aufwand profitiert.

## 3. Regeln

Alle Regeln gelten für beide Farben, und es zählt die erste Aufgabe, gleich welcher Seite. „Fällig“ ist eine Aufgabe nach der heutigen Regel ab Serie 5.

| Regel | Aufgabe, wenn eine Q-Aufgabe fällig ist und … | Rolle |
|---|---|---|
| **W(5)** | immer | heute |
| **R(25)** | die Rohfläche mit Komi höchstens −25 beträgt | **einziger Hauptkandidat** |
| **W(11)** | die Serie mindestens 11 beträgt | Vergleich Stufe 1, verpflichtend |
| **W(12)** | die Serie mindestens 12 beträgt | Vergleich Stufe 2, nur nach Stufe 1 |
| B(35), B(0) | die Zählvorschau mit Komi höchstens −35 bzw. 0 beträgt | nur beschreibend |
| R(27) | die Rohfläche mit Komi höchstens −27 beträgt | nur beschreibend |

- **Rohfläche mit Komi:** `estimateArea` der eigenen Farbe minus `estimateArea` des Gegners, dazu das Komi 7,5 (für Weiß plus, für Schwarz minus).
  Gezählt werden Steine und leere Gebiete, die nur an eine Farbe grenzen. Tote Steine werden nicht herausgenommen. Gerechnet wird an der Stellung, in der
  die KI am Zug ist.
- **Gesperrte Aufgabe:** Die KI spielt den schon gefundenen Zug, die Serie läuft weiter, und bei der nächsten fälligen Aufgabe wird neu geprüft.
- **Strukturelle Aufgabe** („alle Züge todgeboren“, Stelle S): bleibt bei allen Regeln wie heute, also mit `resignKomi` 1.
- Die Werte 25, 11 und 12 stehen fest. **An den neuen Partien wird nichts ausgewählt**, und weitere Grenzen werden nicht gerechnet.

## 4. Messstand und Partien

**Messstand, verbindlich:** `67744ad14cb65f7bc2a3b97e934103af16e5d23b` (`main` nach dem Merge von #573). Beide Dateien holt das Werkzeug per `git show`:

| Datei | SHA-256 |
|---|---|
| `index.html` | `b3bcf66975342707a03d8810861ff4a04102c9ce75937d8bbd92d88e8d3ef04e` |
| `ab-harness.js` | `a595c6aec85e0ccb2650692e9d78e78fdcddd5a01b1be37cbd40f62906eacb1f` |

Ändert sich das Spiel auf `main` vor dem Lauf, bleibt der Messstand trotzdem dieser. Das Ergebnis gilt dann für ihn, und der Bericht nennt die Abweichung.

**Umfang, fest:** **3 500 Selbstspielpartien** mit den Seeds **29800000 bis 29803499**.
- Keine Zwischenauswertung, kein vorzeitiges Ende, kein Nachlegen, keine Ersatzseeds. Während des Laufs melden die Jobs nur Dauer und technische Fehler.
- Die Zahl der **Partien** steht fest, nicht die Zahl der Aufgaben. Im Archiv kam es in 622 von 1 000 Partien zu einer Q-Aufgabe; ob das auf dem neuen
  Stand so bleibt, ist offen.

**Bedingungen wie bisher:** ein eigener Prozess je Partie, `--games 1 --seed <Seed> --budget 250 --maxmoves 600 --A mctsFixedSims=120
--B mctsFixedSims=120`, Komi 7,5, ohne Vorgabe, Aufgabe eingeschaltet.

**Der Eingriff** ist der aus `docs/aufgabe-q-vorabfestlegung.md` §4: Eine Werkzeug-Kopie der `index.html` protokolliert jede fällige Aufgabe und gibt statt
`resign` den schon berechneten Zug zurück (Stelle Q) oder den Pass (Stelle S). Suchbaum und Zufallsstrom bleiben erhalten. Beide Farben spielen so bis zu
zwei Pässen oder 600 Zügen weiter.
- **Alle Regeln werden an derselben Partie ausgewertet.** Bis zu ihrer Aufgabe hätte jede Regel genau diese Partie gespielt. Ein Schalter im Spiel ist für
  die Messung deshalb nicht nötig.
- **Lokal geprüft (23.12.2026, nur der Textersatz, keine Partie):** Beide Ankerstellen kommen in der `index.html` des Messstands genau einmal vor.

**Fall:** eine Partie, deren erster Protokolleintrag eine Q-Aufgabe ist. In allen anderen Partien enden sämtliche Regeln gleich; sie werden gezählt, gehen
aber in keinen Vergleich ein.

**Schiedsrichter:** GNU Go Stufe 1 bewertet die Endstellung jedes Falls (`final_score`, Komi 7,5 und 0, Brett über `list_stones` geprüft). Die Zählung des
Harness ist Gegenprobe und ersetzt kein fehlendes Urteil: Im Archiv wich sie in 9 von 622 Partien ab.

## 5. Maße

Wie in `docs/aufgabebremse-vorabfestlegung.md` §5:

- **Falsches Ende:** Eine Seite gibt auf, die die Fortsetzung nach GNU Go mit Komi 7,5 gewinnt. Auch eine falsche Aufgabe des Gegners nach einer gesperrten
  Aufgabe zählt. Eine ausgespielte Partie hat kein falsches Ende.
- **Berechtigte Aufgabe:** ein Fall, in dem die heutige Aufgabe kein falsches Ende ist.
- **Aufwand:** zusätzliche Halbzüge von der heutigen Aufgabe bis zum Ende nach der Regel, gemittelt über die berechtigten Aufgaben, verglichen ohne Rundung.
- **Lange Fälle:** 90. Perzentil des Aufwands (kleinster Wert, den mindestens 90 % nicht überschreiten) und Anzahl der berechtigten Aufgaben mit mehr als 60
  zusätzlichen Halbzügen.

## 6. Urteil, vorab festgelegt

Diese Messung ist **bestätigend**: Regeln, Grenzen, Umfang und Schwellen stehen vor der ersten Partie fest, und die Seeds sind neu. Jeder Test ist der
exakte McNemar-Test, zweiseitig, gepaart je Fall über „falsches Ende ja/nein“, mit α = 0,05.

**Kriterien, in dieser verbindlichen Reihenfolge:**

1. **Kosten:** Der Aufwand von R(25) beträgt im Mittel höchstens 30 Halbzüge.
2. **Wirkung:** weniger falsche Enden als heute, p < 0,05, **und** mindestens ein Drittel weniger.
3. **Stufe 1:** weniger falsche Enden als W(11), p < 0,05.
4. **Stufe 2:** weniger falsche Enden als W(12), p < 0,05. **Gewertet wird sie nur, wenn die Kriterien 1 bis 3 erfüllt sind.** Sonst stehen dort die Zahlen
   mit dem Vermerk „nicht gewertet“ und ohne p-Wert.

| Ergebnis | Urteil | Folge |
|---|---|---|
| Kosten nicht erfüllt | „Zu teuer“ | dieser Weg endet |
| Kosten erfüllt, Wirkung nicht | „Keine ausreichende Wirkung“ | dieser Weg endet |
| 1 und 2 erfüllt, Stufe 1 nicht | „Kein belegter Vorteil gegenüber Abwarten“ | keine Rohflächenbremse; ob `resignStreak` geändert wird, wäre eine eigene Frage |
| 1 bis 3 erfüllt, Stufe 2 nicht | „Besser als W(11), gegenüber W(12) offen“ | positives Ergebnis; Grundlage für eine eigene Festlegung mit Schalter |
| alle vier erfüllt | „Besser als W(11) und W(12)“ | wie oben, mit stärkerer Begründung |

**Warum keine Korrektur für mehrfaches Testen nötig ist:** Für ein positives Urteil müssen die Kriterien 1 bis 3 alle erfüllt sein; das erhöht die Gefahr
eines falschen positiven Urteils nicht. Stufe 2 folgt in fester Reihenfolge und nur nach bestandener Stufe 1. Beide Vergleichswerte stehen vorher fest.

**Ein nicht erfülltes Kriterium heißt nicht „wirkungslos“.** Schneidet das Abwarten nachweisbar besser ab (p < 0,05 in der Gegenrichtung), nennt der Bericht
das ausdrücklich.

### Aufwand im Vergleich

Dass W(11) einen ähnlichen Aufwand hat wie R(25), ist nur im Archiv beobachtet, und auch dort unsicher: Der Unterschied betrug −1,61 Halbzüge, 95-%-Intervall
etwa −5,1 bis +1,9. Auf dem neuen Stand wird es deshalb eigens geprüft.

- **„Ähnlich“ heißt:** Der Aufwand von R(25) liegt im Mittel **höchstens 2 Halbzüge** (ein eigener Zug der KI) über dem von W(11).
- **Liegt er höher,** trägt ein positives Urteil den Zusatz **„mit höherem Aufwand als W(11)“**. Die Tests bleiben, wie sie sind. Der Vorteil könnte dann aber
  mit längeren Partien erkauft sein, und das Ergebnis ist nicht von selbst Grundlage für einen Schalter; Hazeberry entscheidet.
- Bei W(12) gilt für Stufe 2 dieselbe Grenze und der entsprechende Zusatz.
- **Liegt R(25) niedriger,** gibt es keinen Zusatz: Ein Vorteil bei geringerem Aufwand ist erst recht einer.

**Direkt unter dem Urteil steht immer** diese Tabelle, dazu die Differenzen R(25) minus W(11) und R(25) minus W(12):

| | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als 60 Halbzüge (Anzahl und Anteil) |
|---|---|---|---|---|
| heute, R(25), W(11), W(12) | … | … | … | … |

Darunter steht ein fester Satz, ob R(25) mehr, gleich viele oder weniger lange Partien erzeugt als W(11) und W(12). Im Archiv waren es 54 gegen 48 und 56.
Für lange Partien gibt es keine Schwelle.

### Beschreibend, ohne p-Wert und ohne Einfluss auf das Urteil

- B(35), B(0) und R(27) mit denselben Maßen, dazu je Regel, wie viele Fälle nur sie und wie viele nur R(25) falsch beendet;
- je Farbe des heute Aufgebenden, und getrennt für die nur durch Komi gewonnenen Fälle;
- falsche Enden, die erst durch eine Aufgabe des Gegners entstehen;
- Zahl der Fälle je 1 000 Partien, Anteil falscher Aufgaben heute mit Clopper-Pearson-Intervall, Aufgaben an Stelle S;
- Übereinstimmung von Harness und GNU Go.

## 7. Umfang und Teststärke

Gerechnet mit den Archivhäufigkeiten und exaktem McNemar-Test, bei 62,2 % Fällen (2 177 von 3 500):

| Tatsächlicher Vorteil | gegen W(11) | gegen W(12) |
|---|---:|---:|
| wie im Archiv | 98,9 % | 91,5 % |
| 75 % davon | 87,9 % | 69,3 % |
| 60 % davon | 69,7 % | 49,5 % |

Bei kleinerem Vorteil bleibt dabei gleich, wie oft sich die Regeln unterscheiden.

- **Alle Kriterien zugleich,** Stufe 2 eingeschlossen: 91,46 % von 100 000 simulierten Messungen (Hazeberry), rund 91 % in meiner Rechnung mit 1 500
  Ziehungen aus den Archivpartien. Kosten und Mindestwirkung senken die Aussicht also kaum.
- **Kommen seltener Aufgaben vor,** sinkt die Teststärke: Bei 50 % Fällen (1 750) sind es 97 % und 84 %, bei 40 % (1 400) 92 % und 75 %. Nachgelegt wird
  trotzdem nicht.
- **Ein nicht bestandener Test** ist bei kleinem Vorteil also gut möglich und wird nicht als „kein Unterschied“ gelesen.
- **Aufwandsgrenze:** Bliebe der Unterschied wie im Archiv, läge R(25) mit weit unter 1 % Wahrscheinlichkeit mehr als 2 Halbzüge über W(11). Ohne Spielraum
  (Grenze 0) erschiene der Zusatz in etwa 5 % der Messungen nur durch Zufall.

## 8. Ausfälle und Gültigkeit

### Fälle ohne Urteil

Ein Fall hat **kein Urteil**, wenn
- die Partie nach 600 Zügen nicht mit zwei Pässen beendet ist (**Zuglimit**). Zwei Pässe genau bei Zug 600 sind ein reguläres Ende;
- GNU Go keinen lesbaren Stand liefert oder abbricht (**fehlendes Urteil**);
- das Brett in GNU Go nicht mit der Endstellung übereinstimmt.

Scheitert GNU Go, läuft es im selben Job **einmal** mit identischem Aufruf erneut. Ein vorhandenes Urteil wird nie wiederholt oder ersetzt.

**Behandlung:**
1. In der **Hauptrechnung** fehlt der Fall bei allen Regeln.
2. In der **ungünstigen Rechnung** zählt er mit, und zwar je Kriterium mit dem Sieger, der für R(25) schlechter ist:
   - Kosten: Der Fall gilt als berechtigt, wenn sein Aufwand über 30 liegt, sonst fehlt er.
   - Wirkung: Es gilt der Sieger, bei dem 3 × (R(25) falsch) − 2 × (heute falsch) größer ist, mit 1 für ein falsches Ende und 0 sonst.
   - Stufe 1 und 2: Es gilt der Sieger, bei dem (R(25) falsch) − (Abwarten falsch) größer ist.
3. **Ein Kriterium ist nur erfüllt, wenn beide Rechnungen es erfüllen.** Scheitert es allein an der ungünstigen, steht dort „hängt an den fehlenden Urteilen“.
4. **Mehr als 2 % der Fälle ohne Urteil** (abgerundet, bei 2 177 Fällen mehr als 43) machen den Lauf ungültig. Ein Fall mit mehreren Gründen zählt einmal.

In der Messung vom 18.12. fehlte bei 622 Fällen kein einziges Urteil, und die längste Partie hatte 499 Züge. Eine Partie ohne Q-Aufgabe, die am Zuglimit
endet, ist kein Fall; sie wird nur genannt.

### Technische Ausfälle

- **Gescheiterter Job** (Runner verloren, Zeitlimit, Installationsfehler): Er darf **einmal** identisch wiederholt werden, mit denselben Seeds.
- **Fehlt danach eine der 3 500 Partien,** oder ist eine unvollständig oder doppelt, ist der Lauf ungültig. Einzelne Ausfälle werden nicht herausgerechnet, denn
  warum gerade diese Partie fehlt, wüssten wir nicht.
- **Erneuter Lauf:** Nach einem ungültigen Lauf dürfen dieselben Seeds nach eigenem Go noch einmal laufen. Jede Partie hängt an ihrem Seed, ein zweiter
  Durchgang ist also keine zweite Chance auf ein anderes Ergebnis. Ein **gültiger** Lauf wird nicht wiederholt.

### Gültigkeit

Nur zwei Zustände. **Ungültig** heißt „KEIN URTEIL“ mit allen Gründen, und der Lauf wird rot. **Der Bericht nennt dann keine Zahlen zu den Regeln**, damit eine
Entscheidung über einen neuen Lauf nicht vom Ergebnis abhängt. Ungültig ist der Lauf, wenn:

1. **Eingaben:** Messstand oder eine SHA-256 weicht ab, ein Anker kommt nicht genau einmal vor, ein Teil trägt einen anderen Werkzeug-Commit, oder Seeds und
   Konfiguration einer Partie stimmen nicht.
2. **Vollständigkeit:** Es liegen nicht genau 3 500 verschiedene Partien vor, oder die Schwelle von 2 % ist überschritten.
3. **Zugfolge:** Eine Partie lässt sich nicht regelgerecht nachspielen, ihr Endbrett-Hash weicht ab, oder sie endet vor Zug 600 ohne zwei Pässe.
4. **Protokoll:** Die aus der Zugfolge nachgerechneten Q-Serien passen nicht zu den Einträgen (Verfahren wie in der Aufgabebremse, dortiger Nachtrag 1), der
   erste Eintrag eines Falls hat nicht die Serie 5, oder Einträge an Stelle S passen nicht zur Regel mit `resignKomi` 1.
5. **Rohfläche:** Der nachgerechnete Wert weicht bei einem Q-Eintrag von den Zahlen ab, die die Engine selbst in die Begründung geschrieben hat („roh a:b“).
6. **Zuordnung:** Ein Urteil von GNU Go trägt einen anderen Seed oder einen anderen Hash der Endstellung als die Partie.
7. **Wiederholung:** Die ersten **20** Seeds laufen ein zweites Mal. Zugfolge, Protokoll, Hash und Urteil müssen gleich sein.
8. **Original ohne Eingriff:** Die ersten **40** Seeds laufen zusätzlich mit der unveränderten `index.html` des Messstands. Sie müssen genau beim ersten
   Protokolleintrag aufgeben, mit derselben Farbe und Begründung und derselben Zugfolge bis dahin. Partien ohne Eintrag müssen ganz gleich sein. Das belegt,
   dass W(5) wirklich das heutige Spiel ist; ein Archiv zum Abgleich gibt es für die neuen Partien nicht.
9. **Rechenkontrolle:** W(5) hat Aufwand 0, und ohne jede Aufgabe gibt es kein falsches Ende.

Die 60 Kontrollpartien zählen in keinem Vergleich.

## 9. Ablauf

1. **Umsetzung**, eigenes Go, eigener PR: Werkzeug `auswertung/aufgabe-rohflaeche/`, Workflow `aufgabe-rohflaeche.yml` (nur manuell, nur `main`, Modi `probe`
   und `haupt`), Tests. Regeln, Maße und McNemar-Test kommen aus dem vorhandenen Werkzeug der Aufgabebremse. Die Tests decken ab:
   - jede Regel an kleinen Attrappen, auch die Aufgabe des Gegners und Stelle S;
   - alle fünf Urteile, und Stufe 2 nach nicht bestandener Stufe 1: „nicht gewertet“, kein p-Wert;
   - die Grenzen: Aufwand genau 30 und knapp darüber, genau ein Drittel weniger, genau 2 Halbzüge über W(11) und knapp darüber;
   - Fälle ohne Urteil: Hauptrechnung, ungünstige Rechnung, ein Kriterium, das nur an ihr scheitert, und die Schwelle von 2 %;
   - jede Gültigkeitsregel mit einer absichtlich verfälschten Eingabe, und dass ein ungültiger Bericht keine Zahlen zu den Regeln enthält;
   - auf dem Messstand: Ohne Haken gleicht die Kopie dem Original, mit Haken wird an beiden Stellen protokolliert und weitergespielt.
2. **Probe**, eigenes Go, in Actions: 20 Partien mit eigenen Seeds (29809000 bis 29809019), nicht Teil der Messung. Sie prüft Technik und Dauer. Ihr Bericht
   nennt die Zahl der Fälle, wertet aber keine Regel aus. Der Umfang ändert sich danach nicht.
3. **Hauptlauf**, eigenes Go, in Actions: 50 Teile zu 70 Partien und ein Job für die 60 Kontrollpartien.
   - **Dauer, geschätzt:** 30 Sekunden je Partie wie am 18.12., zusammen rund 30 Runner-Stunden. Actions ließ damals 20 Jobs gleichzeitig laufen, das ergibt
     etwa zwei Stunden. Die Probe misst die Dauer auf dem neuen Stand.
4. **Ergebnis** als Nachtrag hier. Rohdaten unter `docs/daten/aufgabe-rohflaeche/`: Bericht, Ergebnis, alle Einträge und zu jeder Partie Zugfolge, Protokoll und
   Urteil, sodass sich alles ohne neuen Lauf nachrechnen lässt.

## 10. Was ein Ergebnis nicht aussagt

- **Bedingungen:** Selbstspiel mit 120 Simulationen. Im Browser sucht die KI mehr, und der Gegner ist ein Mensch. Wie oft sie dort zu Unrecht aufgibt, ist nicht
  gemessen.
- **Eine Fortsetzung je Partie:** „Hätte gewonnen“ heißt: gegen diese Engine, in dieser einen Fortsetzung, nach GNU Go Stufe 1.
- **Territory:** nicht geprüft.
- **Grenze 25:** Das Ergebnis gilt für diese Grenze. Ob eine andere besser wäre, beantwortet es nicht; R(27) läuft nur beschreibend mit.
- **Spielgefühl:** Ob Menschen längere verlorene Partien stören, misst der Aufwand nicht.
- **Kein Schalter:** Auch ein positives Ergebnis ändert nichts am Spiel. Es bräuchte eine eigene Festlegung mit Schalter (Standard „aus“, dann bitgleich).

## 11. Entscheidungen

**Von Hazeberry vorgegeben (23.12.2026):** 3 500 neue Partien mit festen Seeds, ohne Zwischenauswertung und Nachlegen; R(25) als einziger Hauptkandidat; W(11)
verpflichtend, W(12) hierarchisch danach; B(35), B(0) und R(27) nur beschreibend; Kostengrenze und Mindestwirkung unverändert; fester Engine-Commit; Regeln für
Zuglimit, fehlende Urteile und technische Ausfälle; Aufwand und lange Partien im Vergleich ausdrücklich ausweisen und den ähnlichen Aufwand neu prüfen.

**Meine Setzungen, von Hazeberry vor dem Merge zu bestätigen:**
1. **„Ähnlicher Aufwand“** heißt höchstens 2 Halbzüge über dem Abwarten; darüber trägt ein positives Urteil einen Zusatz (§6).
2. **Fehlende Urteile:** höchstens 2 % der Fälle, und jedes Kriterium muss auch in der ungünstigen Rechnung erfüllt sein (§8).
3. **Fehlt eine Partie auch nach einer Wiederholung, ist der Lauf ungültig,** und ein ungültiger Bericht nennt keine Zahlen zu den Regeln (§8).

## 12. Vorab bekannt

Alles hier stammt aus den 622 Archivpartien, ist nachträglich beobachtet und explorativ. Es begründet die Auswahl und ist kein Teil des Ergebnisses.

| Regel | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als 60 Halbzüge |
|---|---:|---:|---:|---:|
| heute, W(5) | 91 | 0 | 0 | 0 |
| **R(25)** | **54** | **22,21** | **62** | **54** |
| W(11) | 68 | 23,82 | 57 | 48 |
| W(12) | 65 | 27,21 | 62 | 56 |
| R(27) | 49 | 26,11 | 72 | 73 |
| B(35) | 53 | 27,39 | 92 | 108 |
| B(0) | 71 | 1,67 | 0 | 5 |

| Vergleich | nur die erste falsch | nur die zweite falsch | p |
|---|---:|---:|---:|
| R(25) gegen heute | 0 | 37 | < 0,0001 |
| R(25) gegen W(11) | 12 | 26 | 0,0336 |
| R(25) gegen W(12) | 13 | 24 | 0,0989 |
| R(25) gegen W(10) | 9 | 28 | 0,0026 |
| R(25) gegen B(35) | 15 | 14 | 1 |
| R(27) gegen W(12) | 11 | 27 | 0,0139 |
| R(27) gegen B(35) | 13 | 17 | 0,58 |

- **Nachbargrenzen:** Von R(20) bis R(30) sinken die falschen Enden gleichmäßig von 65 auf 44, der Aufwand steigt von 13,68 auf 31,77 (Hazeberry, von mir
  nachgerechnet). R(25) ist kein Ausreißer. Beide Archivhälften wählten 25, allerdings nur aus Fünferschritten.
- **Reihenfolge der Idee:** Den Vergleich mit einem Abwarten ähnlichen Aufwands habe ich vorgeschlagen, bevor ich R(25) paarweise gegen W(11) gezählt hatte. Dass
  W(11) im Archiv günstiger für die Rohfläche ausgeht als W(12), war bei der Festlegung der zwei Stufen bekannt.
