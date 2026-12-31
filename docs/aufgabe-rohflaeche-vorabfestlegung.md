<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Rohfläche als Aufgabebremse: Messung an neuen Partien (Vorabfestlegung)

**Stand: 23.12.2026. Status: umgesetzt (Nachtrag 1), gemessen und gültig (Nachtrag 2): kein belegter Vorteil gegenüber Abwarten.** Die Paarrechnung B(0) gegen W(11) steht in Nachtrag 3 und 4. Grundlage sind die Vorgaben und das Review von Hazeberry vom 23.12.2026 (§11).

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
- **Strukturelle Aufgabe** („alle Züge todgeboren“, Stelle S): bleibt bei allen Regeln wie heute im Spiel, also mit `resignKomi` 1 und Komi 7,5. Wer mit
  Komi vorn liegt oder gleichauf ist, passt dort und gibt nicht auf. Das Harness des Messstands spielt anders; §4 regelt das.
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

**Bedingungen wie bisher:** ein eigener Prozess je Partie, `--games 1 --seed <Seed> --budget 250 --maxmoves 600 --komi 7.5 --A mctsFixedSims=120
--B mctsFixedSims=120`, ohne Vorgabe, Aufgabe eingeschaltet.

### Kopie der Engine: Aufgaben protokollieren

Der Eingriff ist der aus `docs/aufgabe-q-vorabfestlegung.md` §4: Eine Werkzeug-Kopie der `index.html` protokolliert jede fällige Aufgabe und gibt statt
`resign` den schon berechneten Zug zurück (Stelle Q) oder den Pass (Stelle S). Suchbaum und Zufallsstrom bleiben erhalten. Beide Farben spielen so bis zu
zwei Pässen oder 600 Zügen weiter.
- **Alle Regeln werden an derselben Partie ausgewertet.** Bis zu ihrer Aufgabe hätte jede Regel genau diese Partie gespielt. Ein Schalter im Spiel ist für
  die Messung deshalb nicht nötig.
- **Lokal geprüft (23.12.2026, nur der Textersatz, keine Partie):** Beide Ankerstellen kommen in der `index.html` des Messstands genau einmal vor.

### Kopie des Harness: `resignKomi` 1 und Komi an die Engine

**Das unveränderte `ab-harness.js` spielt an Stelle S nicht das heutige Spiel** (gefunden von Hazeberry im Review):
- Es setzt vor jedem Zug `resignKomi: 0` (Zeile 1223), bricht bei `resignKomi=1` ab (Zeile 1235) und gibt der Engine kein Komi mit (Zeile 1293).
- **Folge:** Eine Seite, die nur mit Komi vorn liegt, gäbe dort auf, obwohl sie im Spiel passt. Ein solcher Eintrag stünde im Protokoll vor einer späteren
  Q-Aufgabe, und die Partie fiele zu Unrecht aus der Untersuchung.

Deshalb bekommt auch das Harness eine Werkzeug-Kopie, per Textersatz an **genau vier Stellen**. Jeder Anker muss genau einmal vorkommen, sonst bricht das
Werkzeug ab. `ab-harness.js` im Repository bleibt unverändert.

| Stelle | Änderung |
|---|---|
| Grundeinstellung vor jedem Zug | `resignKomi: 1` statt 0 |
| Grundeinstellung in `_paramsHash` | `resignKomi: 1` statt 0; der Wert steht damit in der Kennung |
| Wächter vor dem Zug | bricht jetzt ab, wenn `resignKomi` **nicht** 1 ist, mit eigener Meldung |
| Aufruf von `getAIMove` | `extra` bekommt `komi: AB.komi` und `wertung: 'flaeche'` dazu, also dieselben vier Angaben wie `passExtra()` im Spiel |

- **Reichweite:** Die Engine liest `extra.komi` nur für Stelle S und für die Versuchsregel „Pass nach Gegnerpass“, die ausgeschaltet ist. Die Eröffnung
  (`makeOpening`) hat dieselbe Grundeinstellung mit 0, läuft aber nur im Paarmodus und wird hier nicht benutzt.
- **Kennung:** Jede Partie muss `params_hash` `cffe22456b9f7e8e1e26f4144315a1f2ebfe6f9d9e4bf5da94bcfb34d4c77162` tragen. Der Wert ist unabhängig vom Harness aus
  `PARAMS_DEFAULT` des Messstands und den Einstellungen oben berechnet. Das unveränderte Harness ergäbe `f0deaa76…`, eine Verwechslung fällt also auf.
- **Alle Partien** laufen mit dieser Harness-Kopie, auch die Kontrollpartien und die Probe. Der Bericht nennt die SHA-256 beider Kopien.
- **Lokal geprüft (23.12.2026, kurze Funktionstests):**
  - Alle vier Anker kommen genau einmal vor.
  - In einer Testpartie von 24 Zügen mit 20 Simulationen (Seed 29809900, nicht Teil von Messung oder Probe) spielten altes Harness und Kopie dieselben Züge.
    Die Kennungen unterschieden sich wie erwartet, und beide stimmten mit der unabhängigen Rechnung überein.
  - An der Teststellung „Weiß 5 hinten“ (`tests/resign-komi-stellungen.js`) entsteht mit den Werten des alten Harness ein Eintrag an Stelle S, mit denen der
    Kopie keiner. Liegt Schwarz 5 hinten, entsteht er in beiden Fällen, wie im Spiel.

### Fälle und Schiedsrichter

**Fall:** eine Partie, deren erster Protokolleintrag eine Q-Aufgabe ist. Weil das Protokoll mit der Harness-Kopie nur Aufgaben enthält, die das heutige Spiel
wirklich gäbe, braucht es keine nachträgliche Filterung an Stelle S. Beginnt das Protokoll mit Stelle S oder ist es leer, enden alle Regeln gleich; diese
Partien werden gezählt, gehen aber in keinen Vergleich ein.

**Schiedsrichter:** GNU Go Stufe 1 bewertet die Endstellung jedes regulär beendeten Falls (`final_score`, Komi 7,5 und 0, Brett über `list_stones` geprüft).
Partien ohne Q-Fall brauchen kein Urteil, Fälle am Zuglimit bekommen keines (§8). Die Zählung des Harness ist Gegenprobe und ersetzt kein fehlendes Urteil:
Im Archiv wich sie in 9 von 622 Partien ab.

## 5. Maße

Wie in `docs/aufgabebremse-vorabfestlegung.md` §5:

- **Falsches Ende:** Eine Seite gibt auf, die die Fortsetzung nach GNU Go mit Komi 7,5 gewinnt. Auch eine falsche Aufgabe des Gegners nach einer gesperrten
  Aufgabe zählt. Eine **ausgespielte** Partie hat kein falsches Ende. Ausgespielt heißt: Die Regel hat nicht aufgegeben, **und** die Partie endet mit zwei
  Pässen. Am Zuglimit ist eine solche Partie nicht ausgespielt, sondern **offen** (§8).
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
| 1 und 2 erfüllt, W(11) nachweisbar besser | „Abwarten W(11) ist besser“ | keine Rohflächenbremse; ob `resignStreak` geändert wird, wäre eine eigene Frage |
| 1 und 2 erfüllt, gegen W(11) kein Nachweis in eine Richtung | „Kein belegter Vorteil gegenüber Abwarten“ | wie eine Zeile darüber |
| 1 bis 3 erfüllt, W(12) nachweisbar besser | „Besser als W(11), aber schlechter als W(12)“ | nicht von selbst Grundlage für einen Schalter: Längeres Abwarten verhindert dann mehr, zu dem Aufwand, der daneben steht; Hazeberry entscheidet |
| 1 bis 3 erfüllt, gegen W(12) kein Nachweis in eine Richtung | „Besser als W(11), gegenüber W(12) offen“ | positives Ergebnis; Grundlage für eine eigene Festlegung mit Schalter |
| alle vier erfüllt | „Besser als W(11) und W(12)“ | wie eine Zeile darüber, mit stärkerer Begründung |

**„Nachweisbar besser“** heißt für das Abwarten: weniger falsche Enden als R(25) mit p < 0,05 im selben zweiseitigen Test, und zwar in der Hauptrechnung und in
der Rechnung, die für das Abwarten ungünstig ist (§8). „Offen“ steht nur dort, wo keine Richtung nachgewiesen ist.

**Warum keine Korrektur für mehrfaches Testen nötig ist:** Für ein positives Urteil müssen die Kriterien 1 bis 3 alle erfüllt sein; das erhöht die Gefahr
eines falschen positiven Urteils nicht. Stufe 2 folgt in fester Reihenfolge und nur nach bestandener Stufe 1. Beide Vergleichswerte stehen vorher fest.

**Ein nicht erfülltes Kriterium heißt nicht „wirkungslos“.** Die Kriterien 1 bis 3 werden immer berichtet, auch wenn schon das erste entscheidet.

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

Es gibt zwei Arten, und sie werden verschieden behandelt:

- **Fehlendes Urteil:** Die Partie ist regulär mit zwei Pässen beendet, die Fortsetzung also **vollständig**. GNU Go liefert aber keinen lesbaren Stand, bricht
  ab, oder sein Brett stimmt nicht mit der Endstellung überein. Unbekannt ist nur der Sieger.
- **Zuglimit:** Die Partie ist nach 600 Zügen nicht mit zwei Pässen beendet, die Fortsetzung also **abgeschnitten**. Unbekannt sind der Sieger und alles, was
  danach geschehen wäre. GNU Go wird hier nicht gefragt. Zwei Pässe genau bei Zug 600 sind ein reguläres Ende.

Scheitert GNU Go, läuft es im selben Job **einmal** mit identischem Aufruf erneut. Ein vorhandenes Urteil wird nie wiederholt oder ersetzt.

**Hauptrechnung:** Fälle ohne Urteil fehlen bei allen Regeln.

**Ungünstige Rechnung:** Sie zählen mit, und zwar so schlecht wie möglich für R(25). Was eine Regel in einem solchen Fall ergibt:

| Die Regel hat bis zum Ende der Aufzeichnung … | fehlendes Urteil | Zuglimit |
|---|---|---|
| aufgegeben | falsch oder richtig, je nach angenommenem Sieger | falsch oder richtig, je nach angenommenem Sieger |
| nicht aufgegeben | ausgespielt, kein falsches Ende | **offen**: bei R(25) als falsches Ende gezählt, beim Abwarten als richtiges |

„Bis Zug 600 keine Aufgabe“ gilt also nie als ausgespielt, denn die Regel hätte danach noch falsch aufgeben können. Heute, W(5), ist nie offen, weil jeder Fall
mit einer fälligen Aufgabe beginnt.

Der angenommene Sieger wird je Kriterium gewählt, in einem Fall für beide verglichenen Regeln derselbe:
- **Wirkung:** der Sieger, bei dem 3 × (R(25) falsch) − 2 × (heute falsch) größer ist, mit 1 für ein falsches Ende und 0 sonst.
- **Stufe 1 und 2:** der Sieger, bei dem (R(25) falsch) − (Abwarten falsch) größer ist.
- **Kosten:** Der Fall gilt als berechtigt, wenn sein Aufwand über 30 liegt, sonst fehlt er. Ist R(25) offen, reicht der Aufwand bis Zug 600 und ist nur ein
  **Mindestwert**. Der Bericht schreibt dann „mindestens“ dazu und nennt, wie viele Halbzüge jeder offene Fall im Mittel noch dauern dürfte, bevor die
  Kostengrenze fällt. Eine Obergrenze lässt sich aus einer abgeschnittenen Partie nicht berechnen.

**Folgen:**
1. **Ein Kriterium ist nur erfüllt, wenn beide Rechnungen es erfüllen.** Scheitert es allein an der ungünstigen, steht dort „hängt an den fehlenden Urteilen“.
2. **Für „Abwarten ist nachweisbar besser“ gilt es spiegelbildlich:** Dann zählt die Rechnung, die für das Abwarten ungünstig ist. Offen wird dort beim Abwarten als
   falsches und bei R(25) als richtiges Ende gezählt.
3. **Mehr als 2 % der Fälle ohne Urteil** (abgerundet, bei 2 177 Fällen mehr als 43) machen den Lauf ungültig, beide Arten zusammen. Der Bericht nennt sie
   getrennt, dazu die Zahl der offenen Fälle je Regel.

In der Messung vom 18.12. fehlte bei 622 Fällen kein einziges Urteil, und die längste Partie hatte 499 Züge. Eine Partie, die am Zuglimit endet und bis dahin keine
Q-Aufgabe hatte, ist kein Fall; sie wird nur genannt.

### Technische Ausfälle

- **Gescheiterter Job** (Runner verloren, Zeitlimit, Installationsfehler): Er darf **einmal** identisch wiederholt werden, mit denselben Seeds.
- **Fehlt danach eine der 3 500 Partien,** oder ist eine unvollständig oder doppelt, ist der Lauf ungültig. Einzelne Ausfälle werden nicht herausgerechnet, denn
  warum gerade diese Partie fehlt, wüssten wir nicht.
- **Erneuter Lauf:** Nach einem ungültigen Lauf dürfen dieselben Seeds nach eigenem Go noch einmal laufen. Jede Partie hängt an ihrem Seed, ein zweiter
  Durchgang ist also keine zweite Chance auf ein anderes Ergebnis. Ein **gültiger** Lauf wird nicht wiederholt.

### Gültigkeit

Nur zwei Zustände. **Ungültig** heißt „KEIN URTEIL“ mit allen Gründen, und der Lauf wird rot. **Der Bericht nennt dann keine Zahlen zu den Regeln**, damit eine
Entscheidung über einen neuen Lauf nicht vom Ergebnis abhängt. Ungültig ist der Lauf, wenn:

1. **Eingaben:** Messstand oder eine SHA-256 weicht ab, einer der sechs Anker (zwei in der Engine, vier im Harness) kommt nicht genau einmal vor, ein Teil trägt
   einen anderen Werkzeug-Commit oder andere Kopien, oder Seed, Konfiguration oder `params_hash` einer Partie stimmen nicht (§4).
2. **Vollständigkeit:** Es liegen nicht genau 3 500 verschiedene Partien vor, oder die Schwelle von 2 % ist überschritten.
3. **Zugfolge:** Eine Partie lässt sich nicht regelgerecht nachspielen, ihr Endbrett-Hash weicht ab, oder sie endet vor Zug 600 ohne zwei Pässe.
4. **Protokoll:** Die aus der Zugfolge nachgerechneten Q-Serien passen nicht zu den Einträgen (Verfahren wie in der Aufgabebremse, dortiger Nachtrag 1), der
   erste Eintrag eines Falls hat nicht die Serie 5, oder die Einträge an Stelle S passen nicht zur Regel mit `resignKomi` 1. Fällig ist eine Aufgabe dort nur,
   wenn die Seite ohne **und** mit Komi 7,5 nach der Rohfläche hinten liegt; ein fehlender Eintrag zählt ebenso als Fehler wie ein überzähliger.
5. **Rohfläche:** Der nachgerechnete Wert weicht bei einem Q-Eintrag von den Zahlen ab, die die Engine selbst in die Begründung geschrieben hat („roh a:b“).
6. **Zuordnung:** Ein Urteil von GNU Go trägt einen anderen Seed oder einen anderen Hash der Endstellung als die Partie.
7. **Wiederholung:** Die ersten **20** Seeds laufen ein zweites Mal in einem frischen Prozess. Zugfolge, Protokoll und Hash der Endstellung müssen gleich sein.
   Dazu gilt je Art der Partie:
   - **Regulär beendeter Fall:** Beide Durchgänge brauchen ein gültiges Urteil von GNU Go, und beide Urteile müssen gleich sein. Fehlt es auf einer Seite oder auf
     beiden, ist die Wiederholung **nicht bestanden**; zwei gleiche technische Fehler sind keine Übereinstimmung. Die 2 % aus dem vorigen Abschnitt helfen hier nicht.
   - **Fall am Zuglimit:** Zugfolge, Protokoll und Hash genügen.
   - **Partie ohne Q-Fall:** Zugfolge, Protokoll und Hash genügen, ein Urteil ist nicht nötig.
8. **Spiel ohne Eingriff:** Die ersten **40** Seeds laufen zusätzlich mit der **unveränderten `index.html`** des Messstands und derselben **Harness-Kopie**, also mit
   `resignKomi` 1 und Komi 7,5. Sie müssen genau beim ersten Protokolleintrag aufgeben, mit derselben Farbe und Begründung und derselben Zugfolge bis dahin. Partien
   ohne Eintrag müssen ganz gleich sein. Das belegt, dass W(5) wirklich das heutige Spiel ist; ein Archiv zum Abgleich gibt es für die neuen Partien nicht.
9. **Rechenkontrolle:** W(5) hat Aufwand 0, und ohne jede Aufgabe gibt es in den Fällen mit Urteil kein falsches Ende.

Die 60 Kontrollpartien zählen in keinem Vergleich.

## 9. Ablauf

1. **Umsetzung**, eigenes Go, eigener PR: Werkzeug `auswertung/aufgabe-rohflaeche/`, Workflow `aufgabe-rohflaeche.yml` (nur manuell, nur `main`, Modi `probe`
   und `haupt`), Tests. Regeln, Maße und McNemar-Test kommen aus dem vorhandenen Werkzeug der Aufgabebremse. Dessen Protokollprüfung an Stelle S gilt
   für `ec417085`, also ohne Komi, und wird hier an `resignKomi` 1 angepasst. Die Tests decken ab:
   - jede Regel an kleinen Attrappen, auch die Aufgabe des Gegners und Stelle S;
   - alle sieben Urteile, auch „Abwarten W(11) ist besser“ und „schlechter als W(12)“, und Stufe 2 nach nicht bestandener Stufe 1: „nicht gewertet“, kein p-Wert;
   - die Grenzen: Aufwand genau 30 und knapp darüber, genau ein Drittel weniger, genau 2 Halbzüge über W(11) und knapp darüber;
   - Fälle ohne Urteil: Hauptrechnung, beide ungünstigen Rechnungen, ein Kriterium, das nur an ihnen scheitert, und die Schwelle von 2 %;
   - dieselbe Partie ohne Aufgabe der Regel, einmal regulär beendet (ausgespielt) und einmal bei Zug 600 abgeschnitten (offen);
   - die Wiederholung: zwei gleiche technische Fehler, ein einseitig fehlendes Urteil, ein Fall am Zuglimit und eine Partie ohne Q-Fall;
   - jede Gültigkeitsregel mit einer absichtlich verfälschten Eingabe, und dass ein ungültiger Bericht keine Zahlen zu den Regeln enthält;
   - auf dem Messstand: Ohne Haken gleicht die Engine-Kopie dem Original, mit Haken wird an beiden Stellen protokolliert und weitergespielt;
   - die Harness-Kopie: jeder der vier Anker, `resignKomi` 1 und Komi 7,5 kommen bei jedem Aufruf der Engine an, eine ausdrückliche 0 bricht ab, und `params_hash`
     gleicht der unabhängigen Rechnung;
   - Stelle S durch Harness-Kopie und Engine zusammen: Weiß hinten, aber mit Komi vorn, ergibt keinen Eintrag, und eine spätere Q-Aufgabe bleibt ein Fall. Mit dem
     unveränderten Harness muss dieser Test rot sein.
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

**Meine Setzungen, von Hazeberry im Review bestätigt (23.12.2026), Nr. 2 mit den Präzisierungen darunter:**
1. **„Ähnlicher Aufwand“** heißt höchstens 2 Halbzüge über dem Abwarten; darüber trägt ein positives Urteil einen Zusatz (§6).
2. **Fehlende Urteile:** höchstens 2 % der Fälle, und jedes Kriterium muss auch in der ungünstigen Rechnung erfüllt sein (§8).
3. **Fehlt eine Partie auch nach einer Wiederholung, ist der Lauf ungültig,** und ein ungültiger Bericht nennt keine Zahlen zu den Regeln (§8).

**Aus dem Review vom 23.12.2026 geändert:**
4. **Fehler im Messaufbau:** Der erste Entwurf verlangte `resignKomi` 1, ließ die Partien aber mit dem unveränderten Harness laufen, das 0 setzt und kein Komi
   übergibt. Strukturelle Aufgaben und damit die Auswahl der Fälle hätten nicht dem heutigen Spiel entsprochen. Jetzt gibt es eine Harness-Kopie, auch für die
   Kontrollpartien, und eine vorab berechnete Kennung (§4).
5. **Wiederholung:** Zwei gleiche technische Fehler von GNU Go gelten als nicht bestanden; Partien ohne Q-Fall und Fälle am Zuglimit brauchen kein Urteil (§8).
6. **Zuglimit:** Abgeschnittene Fortsetzungen sind von vollständigen getrennt; eine Regel ohne Aufgabe bis Zug 600 ist „offen“, nicht „ausgespielt“ (§5, §8).
7. **Abwarten nachweisbar besser:** eigene Urteile für W(11) und W(12) statt „offen“ (§6).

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

---

## Nachtrag 1: Umsetzung (§9 Schritt 1, 23.12.2026)

Go von Hazeberry am 23.12.2026: „Go für die Umsetzung“. **Es ist kein Lauf gestartet worden, auch keine Probe.** Keine Partie mit einem Seed der Messung oder
der Probe wurde gespielt.

**Werkzeug** `auswertung/aufgabe-rohflaeche/lauf.js`:
- `vorbereiten` holt beide Dateien des Messstands per `git show` und erzeugt die Kopie der Engine (zwei Anker) und die des Harness (vier Anker).
- `teil` spielt einen Teil: je Partie ein eigener Harness-Prozess, danach bewertet GNU Go die regulär beendeten Q-Fälle. Die Konsole nennt nur Dauer und
  technische Fehler. Scheitert eine Partie, wird der Job rot und kann einmal wiederholt werden.
- `bericht` prüft nach §8 und urteilt nach §6. Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler.
- Regeln, Maße, McNemar-Test und nachgerechnete Q-Serie kommen aus `auswertung/aufgabebremse/lauf.js`, der Eingriff in die Engine und das Nachspielen aus
  `auswertung/aufgabe-q/lauf.js`. Dort ist nur eine Zeitgrenze für GNU Go dazugekommen; ohne Angabe verhält sich das alte Werkzeug wie bisher.

**Workflow** `aufgabe-rohflaeche.yml`: nur manuell, nur von `main`, Modi `probe` und `haupt`. Ergebnis auf `ergebnisse/aufgabe-rohflaeche-<modus>-lauf<N>`, ab dem
zweiten Versuch mit `-versuch<N>`.

**Auslegungen, die §1 bis §10 offenlassen:**
1. **Aufteilung:** Teil `t` spielt die Seeds mit `Index mod 50 = t`. Die 60 Kontrollpartien laufen in einem eigenen Job.
2. **Probe:** Zu den 20 Partien kommen 5 Wiederholungen und 10 Partien ohne Eingriff, damit auch diese beiden Prüfungen vor dem Hauptlauf einmal gelaufen sind.
3. **Zeitgrenzen gegen hängende Programme:** 30 Minuten je Partie, 10 Minuten je Sitzung von GNU Go. Eine Partie über der Grenze gilt als gescheitert, eine Sitzung
   als technischer Fehler von GNU Go. Üblich sind rund 30 Sekunden für beides zusammen.
4. **„Verschiedene Partien“ (§8 Regel 2):** Haben zwei Seeds dieselbe Zugfolge, ist der Lauf ungültig. Das wäre ein Zeichen, dass der Seed nicht wirkt.
5. **Ungültiger Lauf:** Auf dem Ergebnisbranch liegen dann nur Bericht, `ergebnis.json` und Zeiten. Die Partien bleiben 90 Tage als Artefakte des Laufs erhalten.
6. **Rohdaten bei gültigem Lauf:** `partien.jsonl.gz` (je Partie Zugfolge mit Q, Protokoll, Hash und Urteil) und `faelle.json.gz` (je Fall alle Einträge mit
   Vorschau und Rohfläche). Die vollen Rohdumps bleiben nur als Artefakte.
7. **Zwei Sitzungen je Urteil:** GNU Go bewertet jede Endstellung einmal mit Komi 7,5 und einmal mit Komi 0. **Den Sieger bestimmt allein die Sitzung mit Komi 7,5.**
   Fehlt nur der Stand mit Komi 0, ist der Sieger bekannt, der Fall bleibt also im Vergleich und zählt nicht zu den 2 %. Er fehlt nur in der Gruppe „nur durch
   Komi“, und der Bericht nennt ihn. Bei den 20 Wiederholungen müssen beide Stände auf beiden Seiten vorliegen und gleich sein.
8. **Offene Fälle bei den Kosten:** Ein offener Fall mit höchstens 30 Halbzügen bis Zug 600 zählt in der ungünstigen Rechnung nicht mit, weil er das Mittel senkte
   (§8). Offen ist er trotzdem: Der Bericht zählt ihn, schreibt „mindestens“ dazu und rechnet ihn in den Spielraum bis zur Kostengrenze ein.

**Tests** `tests/aufgabe-rohflaeche.js` (25 Tests, rund 20 Sekunden) und `tests/aufgabe-rohflaeche-gnugo.js` (ganzer Weg mit echtem GNU Go, rund eine Minute):
- **Alle Punkte aus §9 Schritt 1** sind abgedeckt. Die ungünstigen Rechnungen sind zusätzlich gegen alle denkbaren Ausgänge der fehlenden Fälle durchgezählt.
- **Der Fehler aus dem Review ist nachgestellt:** Weiß liegt im Harness hinten, aber mit Komi vorn. Mit der Harness-Kopie ist der erste Eintrag die spätere
  Q-Aufgabe, mit dem unveränderten Harness eine erfundene strukturelle Aufgabe.
- **Die Regeln wirklich eingebaut:** Kurze erzwungene Partien mit einer Rohflächenregel im Spielcode und mit längerem `resignStreak` enden genau dort, wo das Werkzeug
  es aus dem Protokoll vorhersagt.
- **Bekannte Zahlen:** Auf den Einträgen der 622 Archivpartien ergibt das Werkzeug die Werte aus §12.
- **Gegenproben:** 44 absichtlich eingebaute Fehler im Werkzeug, jeder macht mindestens einen Test rot.

**Korrektur nach dem Review zu #575 (Hazeberry, 23.12.2026):** Vier Lücken in der ersten Fassung, alle mit Regressionstest:
1. **GNU Go konnte ein gültiges Urteil überschreiben.** Scheiterte eine der beiden Sitzungen, liefen beide erneut, und der zweite Stand mit Komi 7,5 ersetzte den
   ersten. Damit hätte sich der Sieger ändern können, gegen §8. Jetzt läuft nur die gescheiterte Sitzung erneut.
2. **Ein falscher Seed im Urteil einer Wiederholung blieb unentdeckt.** Beide Durchgänge gehen jetzt durch dieselbe Prüfung von Seed, Endstellung und nötiger
   Bewertung (Regel 6). Dazu vergleicht Regel 7 auch Zugzahl, Aufgabe und die Stände des Harness.
3. **Dieselbe Zugfolge mit einem anderen Q galt nicht als doppelt.** Verglichen werden jetzt nur Farbe und Punkt, Pässe eingeschlossen.
4. **Offene Fälle bis 30 Halbzüge fehlten im Hinweis zu den Kosten** (Nr. 8 oben).

Bei derselben Durchsicht aufgefallen: Fehlte nur der Stand mit Komi 0, verwarf das Werkzeug auch den gültigen Stand mit Komi 7,5 und führte den Fall ohne Urteil
(Nr. 7 oben). An Regeln, Schwellen und Tests des Urteils hat sich nichts geändert. Gemessen war noch nichts.

## Nachtrag 2: Ergebnis von Probe und Hauptlauf (23.12.2026)

**Urteil nach §6: „Kein belegter Vorteil gegenüber Abwarten“.** Damit kommt keine Rohflächenbremse. R(25) verhindert deutlich falsche Enden, längeres
Abwarten aber fast genauso viele.

### Läufe

Beide Läufe liefen auf `main` `9dd66cce` (Merge von #575), im ersten Versuch und ohne wiederholten Job.

| | Go von Hazeberry | Lauf | Zeit (MEZ) | Ergebnis |
|---|---|---|---|---|
| Probe | „Merge #574 und #575 und Go für die Probe“ | [51379400429](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51379400429) | 17:16 bis 17:27 | gültig |
| Hauptlauf | „Go für den Hauptlauf“ | [51382050254](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51382050254) | 17:29 bis 19:15 | gültig |

- **Probe:** 20 Partien, 12 Fälle, 5 Wiederholungen und 10 Partien ohne Eingriff bestanden. Keine Regel wurde ausgewertet, der Umfang blieb unverändert.
- **Hauptlauf:** 3 500 Partien, 2 137 Fälle (61,1 %), 69 323 fällige Aufgaben. Die längste Partie hatte 531 Züge, keine erreichte das Zuglimit. Kein Urteil
  von GNU Go fehlt, und keine Sitzung musste wiederholt werden (Kontrollpartien nicht mitgezählt). Hauptrechnung und ungünstige Rechnung sind deshalb
  gleich.
- **Kontrollen:** Alle Prüfungen aus §8 sind bestanden, darunter 20 Wiederholungen und 40 Partien ohne Eingriff. An Stelle S gab es keinen Eintrag.
- **Zwischenstände:** Bis zum Bericht wurden nur Status und Zahl der Jobs angesehen, keine Ergebnisse.

### Ergebnis

| | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als 60 Halbzüge |
|---|---:|---:|---:|---:|
| heute, W(5) | 251 von 2 137 (11,7 %) | 0,00 | 0 | 0 von 1 886 |
| **R(25)** | **153** | **26,22** | **82** | **293 (15,5 %)** |
| W(11) | 163 | 26,65 | 68 | 215 (11,4 %) |
| W(12) | 148 | 30,12 | 76 | 246 (13,0 %) |

- **Aufwandsdifferenz:** R(25) minus W(11) −0,43 Halbzüge, R(25) minus W(12) −3,90. Der Aufwand ist damit auch auf dem neuen Stand ähnlich wie bei W(11),
  aber **nur im Mittel über beide Farben** (siehe „Je Farbe“).
- **Lange Partien:** R(25) erzeugt mehr als W(11) und mehr als W(12).

| Kriterium | Ergebnis | Zahlen |
|---|---|---|
| 1. Kosten | erfüllt | 26,22 Halbzüge im Mittel, höchstens 30 erlaubt |
| 2. Wirkung | erfüllt | 153 statt 251 falsche Enden, 39,0 % weniger; nur R(25) falsch 0, nur heute falsch 98; p = 6,3 · 10⁻³⁰ |
| 3. Stufe 1 gegen W(11) | **nicht erfüllt** | nur R(25) falsch 35, nur W(11) falsch 45; p = 0,3143 |
| 4. Stufe 2 gegen W(12) | nicht gewertet | nur R(25) falsch 46, nur W(12) falsch 41 |

### Einordnung

- **Der Vorsprung aus dem Archiv hat sich nicht bestätigt.** Er ist kleiner, und die Regeln unterscheiden sich seltener:

  | R(25) gegen W(11) | Archiv | Hauptlauf |
  |---|---:|---:|
  | Fälle mit unterschiedlichem Ergebnis | 38 von 622 (6,11 %) | 80 von 2 137 (3,74 %) |
  | davon zugunsten von R(25) | 26 (68,4 %) | 45 (56,3 %; 95-%-Intervall 45 bis 67 %) |

- **Teststärke, nachträglich eingeordnet (Hinweis von Hazeberry, von mir nachgerechnet):** Die rund 99 % aus §7 sind eine **Planungsannahme**. Sie setzen
  voraus, dass sich die Regeln so oft unterscheiden wie im Archiv; dann wären rund 131 solche Fälle zu erwarten gewesen. Bei den tatsächlichen 80 hätte der
  Test einen Anteil wie im Archiv mit **89,5 %** Wahrscheinlichkeit erkannt, einen Anteil von 60 % nur mit 37 %. Der Archivwert von 68,4 % liegt knapp
  außerhalb des Intervalls oben; er ist damit weniger deutlich ausgeschlossen, als es die 99 % nahelegen. Dass der Vorteil kleiner ausfällt, passt zur
  Auslese, vor der §1 warnt. Warum sich die Regeln seltener unterscheiden, ist nicht untersucht.
- **Kein Nachweis heißt nicht „kein Unterschied“.** R(25) hat 0,47 falsche Enden je 100 Fälle weniger als W(11), 95-%-Intervall etwa −1,3 bis +0,4
  (Näherung, nachträglich gerechnet). Ein kleiner Vorteil bleibt möglich, ein kleiner Nachteil auch.
- **Abwarten wirkt ebenfalls:** W(11) hat 35,1 % weniger falsche Enden als heute, W(12) 41,0 %. Für diese Vergleiche war kein Test vorgesehen, deshalb
  steht hier kein p-Wert. W(12) läge mit 30,12 Halbzügen knapp über der Kostengrenze, die hier nur für R(25) galt.

### Je Farbe: Der Aufwand ist nicht vergleichbar

Zerlegung des Aufwands nach der Farbe des heute Aufgebenden (Hazeberry, von mir nachgerechnet). Sie ist nachträglich und beschreibend; vorgesehen waren je
Farbe nur die falschen Enden. Die Differenzen sind aus ungerundeten Werten gerechnet.

| | Fälle | heute | R(25) | W(11) | nur R(25) falsch | nur W(11) falsch |
|---|---:|---:|---:|---:|---:|---:|
| Schwarz gibt auf | 786 | 61 | 52 | 36 | 20 | 4 |
| Weiß gibt auf | 1 351 | 190 | 101 | 127 | 15 | 41 |

| Aufwand im Mittel | berechtigte Aufgaben | R(25) | W(11) | Differenz | mehr als 60 Halbzüge, R(25) gegen W(11) |
|---|---:|---:|---:|---:|---:|
| Schwarz gibt auf | 725 | 12,00 | 28,76 | **−16,76** | 42 gegen 99 |
| Weiß gibt auf | 1 161 | 35,10 | 25,33 | **+9,76** | 251 gegen 116 |

- **Der ähnliche Gesamtaufwand ist ein Ausgleich zweier großer Unterschiede.** Gewichtet nach der Zahl der Aufgaben heben sie sich bis auf −0,43 auf.
  Innerhalb keiner Farbe vergleicht Stufe 1 bei ähnlichem Aufwand.
- **Bei beiden Farben hat die Regel mit dem höheren Aufwand weniger falsche Enden:** bei Schwarz W(11), bei Weiß R(25). R(25) lässt Weiß bei berechtigten
  Aufgaben im Mittel fast zehn Halbzüge länger weiterspielen als W(11). **Ob sie bei Weiß besser trifft, weil sie die Stellung besser bewertet, oder nur,
  weil sie länger wartet, bleibt offen.** Ein Beleg für die Rohfläche ist das bessere Ergebnis bei Weiß nicht.
- **Das Komi trägt rechnerisch dazu bei:** Die Grenze −25 entspricht auf dem Brett 17,5 Punkten Rückstand für Schwarz und 32,5 für Weiß. Die Rohfläche ist
  ganzzahlig, die Regel greift also erstmals bei **18 Punkten Rückstand für Schwarz und 33 für Weiß**. Dieselbe Grenze bremst Weiß damit stärker. Ob das den
  Unterschied allein erklärt, ist nicht geprüft.
- **Im Archiv** war der Aufwand ebenso verschoben (Schwarz 11,95 gegen 26,32, Weiß 29,08 gegen 22,14), das habe ich vor der Messung nicht ausgewiesen. Bei
  den falschen Enden zeigte sich dort nur bei Weiß ein Unterschied (nur R(25) falsch 8, nur W(11) falsch 21), bei Schwarz keiner (4 gegen 5).
- **Keine Folge für das Urteil:** §6 vergleicht über beide Farben zusammen, und dabei bleibt es. Klären ließe sich die Frage nur bei gleichem Aufwand je
  Farbe, also mit anderen Grenzen oder Serien. Die werden an diesen Partien nicht gerechnet (§3); das bräuchte eine eigene Festlegung, eine Bestätigung
  auch neue Partien.

### Beschreibend, ohne Einfluss auf das Urteil

| Regel | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als 60 Halbzüge | nur sie falsch | nur R(25) falsch |
|---|---:|---:|---:|---:|---:|---:|
| B(35) | 147 | 32,64 | 103 | 476 (25,2 %) | 34 | 40 |
| B(0) | 191 | 1,50 | 0 | 16 (0,8 %) | 56 | 18 |
| R(27) | 140 | 29,65 | 89 | 337 (17,9 %) | 0 | 13 |

- **B(35)** läge auf dem neuen Stand über der Kostengrenze. **B(0)** bleibt fast kostenlos und verhindert 23,9 % der falschen Enden (im Archiv 22,0 %).
- **Aufgabe des Gegners:** Bei keiner Regel entstand ein falsches Ende erst dadurch, dass später der Gegner zu Unrecht aufgab.
- **Nur durch Komi gewonnen** (74 Fälle, heute alle falsch): R(25) 36, W(11) 48, W(12) 46.
- **Zählung des Harness und GNU Go** nennen in 2 111 von 2 137 Fällen mit und ohne Komi denselben Sieger. Entschieden hat allein GNU Go.

### Folge

- **Am Spiel ändert sich nichts.** Dieser Weg endet ohne Schalter; der Hauptlauf war gültig und wird nicht wiederholt (§8).
- **Offen, ohne Go:** ob die KI länger abwarten soll (`resignStreak`). Nach §6 ist das eine eigene Frage mit eigener Festlegung.
- Es gelten die Grenzen aus §10.

### Nachgerechnet

Ein getrenntes Skript ohne das Werkzeug hat die 2 137 Fälle aus `partien.jsonl.gz` nachgespielt. Rohfläche, falsche Enden, Aufwand, Perzentile, lange
Partien, alle Paarzahlen und beide p-Werte stimmen mit dem Bericht überein.
- **Keine vollständig unabhängige Prüfung der Q-Serie (Hinweis von Hazeberry):** Skript und Werkzeug übernehmen beide die Serie, die die Engine ins
  Protokoll schreibt. Davon hängen W(11), W(12) und der Beginn jedes Falls ab. Geprüft ist nur, dass sie zu den gerundeten Q-Werten passt: Es gibt keinen
  Widerspruch, und bei 43 190 von 69 323 Einträgen (in 921 der 2 137 Fälle bei allen) folgt sie eindeutig schon aus den Q-Werten. Für den Rest bräuchte es
  ungerundete Q-Werte zu jedem Zug, die das Harness nicht ausgibt.
- **Nicht unabhängig geprüft:** die Zählvorschau hinter B(35) und B(0), sie kam aus `faelle.json.gz`, und die Urteile von GNU Go im Hauptlauf. Bei der
  Probe habe ich alle 24 Stände von GNU Go neu gerechnet, alle gleich.
- **Vorsicht beim Nachrechnen:** Die Zugfolge führt Q auf zwei Stellen gerundet, wie schon in der Aufgabebremse (dortiger Nachtrag 1). Bei genau −0,95 ist
  offen, ob die Schwelle erreicht war. Mein Skript zählte solche Züge zuerst immer mit und kam so auf 176 statt 163 falsche Enden bei W(11), mit p = 0,018.
  Maßgeblich ist die Serie aus dem Protokoll, denn nach diesem Zähler gibt das Spiel auf.

### Rohdaten

Unverändert von den Ergebnisbranches `ergebnisse/aufgabe-rohflaeche-probe-lauf1` (`3ef0fec7`) und `ergebnisse/aufgabe-rohflaeche-haupt-lauf2` (`38f3690c`),
unter [`docs/daten/aufgabe-rohflaeche/`](daten/aufgabe-rohflaeche/):

| Datei | SHA-256 |
|---|---|
| `probe-lauf1/bericht.md` | `84caee6efb32b0cf63d2373c057fbc9fa77ace51dcdc2b92a7cfeb138a110406` |
| `probe-lauf1/ergebnis.json` | `e3ce0a9cb53d33d288285f1d1cfb5faf0ed317ebdb6675a6a205787c0f5cae73` |
| `probe-lauf1/partien.jsonl.gz` | `cee1969d4a4f3ea5769b1a1dd9579148b43a04037daaf13cebe79282a70064a0` |
| `probe-lauf1/zeiten.txt` | `72f4881bf3d9ebdf8d35e171afc96a42630af8564352dec853df26f3801dc194` |
| `haupt-lauf2/bericht.md` | `d12821304e2114033bef4acf8a19746a09624a1d64cf0f12d612ae4fe81c2825` |
| `haupt-lauf2/ergebnis.json` | `94ca19615f2eac90ce7e5448f22576a1ecf68fe0009142e3610a29875a084b95` |
| `haupt-lauf2/faelle.json.gz` | `02572ccb5181f7087cf62f32ff6619929402c2aa867884294afe9e0179b96835` |
| `haupt-lauf2/partien.jsonl.gz` | `dc5ab00f65c114796d5455e7f14a06722c269aa8cffc092b0e42a112a292cca1` |
| `haupt-lauf2/zeiten.txt` | `911e397b02b013573360150813f5033807cb42f6f232e0c0bc385c1e62b9d9e4` |

## Nachtrag 3: Paartabelle B(0) gegen W(11) (Vorabfestlegung der Rechnung, 23.12.2026)

**Stand: gerechnet und gültig (Nachtrag 4).** Go von Hazeberry am 23.12.2026. Diese Rechnung spielt keine Partie und ändert nichts am Spiel.
Ein Test hat sie vor dem Merge fünfmal unbeabsichtigt ausgeführt. Die Paarzahlen wurden dabei nicht ausgegeben, bekannt wurde aber, dass die Gegenprobe
aufgeht (§7).

### 1. Anlass

Nachtrag 2 berichtet B(0) nur beschreibend und nennt seine Paarzahlen allein gegen R(25) (56 zu 18). Die Paare **B(0) gegen W(11)** fehlen, und damit die
Antwort auf die Frage, ob sich die beiden Regeln ergänzen oder dieselben Fälle treffen. Aus den gedruckten Zahlen folgt nur eine Spanne: Weil keine Regel
ein falsches Ende neu erzeugt („Aufgabe des Gegners“, Nachtrag 2) und R(25) damit Teilmenge der heutigen Fehlerliste ist, liegt „nur W(11) falsch“ zwischen
0 und 60 und „nur B(0) falsch“ 28 darüber. Der exakte McNemar-Test ergäbe über diese Spanne p zwischen 7,5 · 10⁻⁹ und 0,026 — gerichtet, am pessimistischen
Ende aber knapp. Für eine Zahl im Doc reicht das nicht.

### 2. Was gerechnet wird

Allein auf [`docs/daten/aufgabe-rohflaeche/haupt-lauf2/faelle.json.gz`](daten/aufgabe-rohflaeche/haupt-lauf2/) (SHA-256
`02572ccb5181f7087cf62f32ff6619929402c2aa867884294afe9e0179b96835`), den 2 137 archivierten Fällen des Hauptlaufs:

1. **Vier-Felder-Tafel B(0) gegen W(11)** über „falsches Ende ja/nein“, gepaart je Fall, mit Randsummen und exaktem McNemar-Test, zweiseitig.
2. **Vollständige Überschneidung der verhinderten Fehlaufgaben:** Von den 251 heute falschen Enden, wie viele verhindern beide Regeln, wie viele nur B(0),
   wie viele nur W(11), wie viele keine. Dazu je Regel die Zahl der **neu** entstehenden falschen Enden; nach Nachtrag 2 muss sie null sein.
3. **Beides je Farbe des heute Aufgebenden**, dazu je Farbe Aufwand und lange Fälle von B(0) und W(11).

**Was nicht gerechnet wird:** keine neue Grenze, keine weitere Regel, keine Auswahl. B(0) und W(11) stehen in §3; §3 bleibt in Kraft. Das Werkzeug kennt
nur die dort festgelegten Regeln, und ein Test prüft das.

### 3. Wo und womit

In GitHub Actions über `.github/workflows/aufgabe-rohflaeche-paare.yml`, nur von `main` und nur nach Go. Das Werkzeug ist
`auswertung/aufgabe-rohflaeche/paare.js`; die Regelsemantik (`ende`, `masse`, `vergleich`, `mcnemar`) kommt unverändert aus
`auswertung/aufgabebremse/lauf.js`, demselben Code, der die Zahlen in Nachtrag 2 erzeugt hat. Lokal laufen nur die kurzen Funktionstests
(`tests/aufgabe-rohflaeche-paare.js`), nicht die Rechnung.

### 4. Gültigkeit

Zwei Zustände, gültig oder ungültig. **Ungültig heißt „kein Urteil“ mit Grund, und der Lauf wird rot.**

**Wo die Schranke sitzt.** Sie sitzt in der Rechnung, nicht im Bericht. Erst läuft die Gegenprobe; nur wenn sie aufgeht, werden Tafel, Überschneidung und
Farbaufteilung überhaupt gerechnet. Was die Gegenprobe selbst nachrechnet, wird bei einer Abweichung verworfen: Dann enthält **weder `bericht.md` noch
`ergebnis.json`** eine gemessene Zahl. Eine Abweichung nennt die Prüfung und den Wert, den Nachtrag 2 dafür nennt — **nie den gemessenen**.

**Wie das geprüft ist.** `tests/aufgabe-rohflaeche-paare.js` baut einen vollständig gültigen künstlichen Datensatz aus 2 137 erfundenen Fällen, der jede
Gegenprobe erfüllt, und verletzt sie daran einzeln: jeden Sollwert für sich und die Daten Prüfung für Prüfung. Verlangt wird jeweils genau die zugehörige
Abweichung und ein Ergebnis ohne die Felder `masse`, `tafel`, `verhindert` und `farben`. Die Paarzahlen dieses Datensatzes sind frei gewählt und sagen
nichts über das Archiv.

Ungültig ist der Lauf, wenn eine der folgenden Gegenproben an Nachtrag 2 nicht aufgeht:

- die Prüfsumme der Eingabe oder die Fallzahl 2 137;
- je Regel (heute, B(0), W(11), R(25), W(12)): falsche Enden, Aufwand im Mittel auf zwei Stellen, 90. Perzentil, Zahl der Fälle über 60 Halbzüge, Zahl der
  berechtigten Aufgaben (1 886) und null falsche Enden durch eine Aufgabe des Gegners;
- alle vier in Nachtrag 2 gedruckten Paarzahlen: R(25) gegen heute 0 zu 98, gegen W(11) 35 zu 45, gegen W(12) 46 zu 41, B(0) gegen R(25) 56 zu 18;
- die 74 nur durch Komi gewonnenen Fälle, alle heute falsch, mit R(25) 36, W(11) 48 und W(12) 46;
- die innere Stimmigkeit der neuen Tafel: Randsummen, Summe über alle Felder, Summe beider Farben, und null neu entstandene falsche Enden.

Ebenso ungültig, und ebenfalls **mit** Bericht statt mit Programmabbruch, ist ein Lauf, dessen Eingabe fehlt, sich nicht entpacken lässt, kein gültiges JSON
ist oder Fälle enthält, die sich nicht nach den Regeln auswerten lassen. Der Ausgabeordner entsteht vor dem Lesen, damit auch dieser Fall `bericht.md` und
`ergebnis.json` hinterlässt.

### 5. Was das Ergebnis nicht aussagt

- **Der Vergleich war nicht vorab als Test festgelegt.** §6 nennt als Tests nur R(25) gegen heute, gegen W(11) und gegen W(12). Der p-Wert dieser Rechnung
  ist nachträglich und beschreibend, so wie B(0) selbst (§5, „Beschreibend“).
- **Die Rechnung prüft die Eingabe nicht unabhängig nach.** Die Serie stammt aus dem Protokoll der Engine, die Zählvorschau hinter B(0) aus demselben Lauf
  (Nachtrag 2, „Nachgerechnet“). Was dort nicht unabhängig geprüft ist, bleibt es hier auch.
- **Die Gegenprobe bestätigt nicht die neuen Paarzahlen selbst.** Nachtrag 2 druckt keine Zahl, die B(0) und W(11) je Fall verbindet; Daten mit einer anderen
  Tafel könnten jede Gegenprobe an Nachtrag 2 erfüllen. Dass es die richtigen Daten sind, sichert allein die Prüfsumme.
- **Nichts hieran betrifft die Spielstärke** oder die Frage, wie ein Mensch längere Partien erlebt. Beides bleibt Hypothese.
- Es gelten die Grenzen aus §10.

### 6. Folge

Das Ergebnis kommt als Nachtrag 4 darunter, die Rohdaten unter `docs/daten/aufgabe-rohflaeche-paare/`. Ein Einbau von B(0) in das Spiel folgt daraus
**nicht**; dafür braucht es eine eigene Vorabfestlegung mit Schalter, Standard aus und Bitgleichheits-Test, und ein eigenes Go.

### 7. Unbeabsichtigte Ausführung vor dem Lauf (24.12.2026)

**Was geschah.** Ein Test in Commit `a78f433` sollte prüfen, dass das Werkzeug bei unlesbarer Eingabe einen Bericht hinterlässt. Er startete es aber im Repo,
wo das Archiv liegt, und führte damit die ganze Rechnung über die 2 137 Fälle aus. Das verstieß gegen §3: Die Rechnung gehört nur in den Workflow. Zeiten in
MEZ:

| Wo | Wann | Lauf |
|---|---|---|
| Container | 24.12., 00:10, 00:11, 00:12 und 00:15 | vier Aufrufe der Testdatei |
| GitHub Actions, Node-Job | 24.12., 00:21 | [51461657591](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51461657591) auf `f2db95d` |

Im Lauf [51461193923](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51461193923) auf `a78f433` brach der Node-Job ab, bevor er den Test erreichte.

**Was dabei bekannt wurde.** Bericht und `ergebnis.json` gingen in einen Wegwerfordner, den der Test am Ende löscht. Tafel, Überschneidung, Farbaufteilung und
p-Wert wurden weder ausgegeben noch gelesen. **Bekannt ist, dass die Gegenprobe aufging:** Der Test führte bei einem gültigen Ergebnis fünf Prüfungen aus, bei
einem ungültigen neun, und das Protokoll nennt fünf.

**Folge für die Vorabfestlegung.** §2 und §3 stehen unverändert seit Commit `5c4cfef` (23.12., 23:48 MEZ), also seit vor der ersten Ausführung. Danach geändert
wurden die Beschreibung der Gültigkeitsschranke in §4, der Hinweis zur Gegenprobe in §5, dieser Abschnitt und die Tests; im Werkzeug Bezeichnungen,
Dezimalkomma und eine doppelt gemeldete Abweichung, keine Rechenvorschrift. Maßgeblich ist allein der Lauf im Workflow.

**Behoben** in `9bd780a`: Der Test startet eine Kopie des Werkzeugs in einem Ordner ohne das echte Archiv.

## Nachtrag 4: Ergebnis der Paartabelle (24.12.2026)

**Gültig, nachträglich und beschreibend.** W(11) beendet weniger Partien falsch als B(0), kostet aber rund achtzehnmal so viel Aufwand. Die beiden Regeln
treffen nur zum Teil dieselben Fälle. Ein Urteil nach §6 ist das nicht, und am Spiel ändert sich nichts.

### Lauf

[51467964393](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51467964393) auf `main` `c3d736b` (Merge von #581), 24.12.2026, 00:55 MEZ, erster
Versuch. Go von Hazeberry vom 23.12.2026: „Go für die Archivrechnung B(0) gegen W(11), einschließlich der vollständigen Überschneidung der verhinderten
Fehlaufgaben und der Aufteilung nach Farbe.“ Die Gegenprobe an Nachtrag 2 ging vollständig auf.

### Vier-Felder-Tafel

| | W(11) falsch | W(11) richtig | Summe |
|---|---:|---:|---:|
| **B(0) falsch** | 136 | 55 | 191 |
| **B(0) richtig** | 27 | 1 919 | 1 946 |
| **Summe** | 163 | 1 974 | 2 137 |

Nur B(0) falsch 55, nur W(11) falsch 27, exakter McNemar-Test, zweiseitig: p = 0,0026. Beides liegt in der Spanne, die Nachtrag 3 §1 aus den gedruckten
Zahlen abgeleitet hatte. Der Test war nicht vorab festgelegt (Nachtrag 3 §5).

### Überschneidung der verhinderten Fehlaufgaben

Von den 251 heute falschen Enden verhindern:

| | Anzahl | Anteil |
|---|---:|---:|
| beide Regeln | 33 | 13,1 % |
| nur B(0) | 27 | 10,8 % |
| nur W(11) | 55 | 21,9 % |
| keine von beiden | 136 | 54,2 % |

Neue falsche Enden: B(0) 0, W(11) 0.

- **Die Regeln ergänzen sich zum Teil.** 27 der 60 Fehlaufgaben, die B(0) verhindert, verhindert W(11) nicht. Umgekehrt sind es 55 von 88.
- **Mehr als die Hälfte verhindert keine von beiden.**
- **Ob eine Kombination besser wäre, ist nicht gerechnet.** Die 115 Fälle, die mindestens eine Regel verhindert, sind keine Vorhersage für eine kombinierte
  Regel: Sie gäbe an anderen Stellen auf als jede für sich. Das wäre eine neue Regel, und an diesen Partien wird keine gerechnet (§3).

### Aufwand

| | verhinderte Fehlaufgaben | Aufwand in Halbzügen, Summe | je berechtigter Aufgabe | 90. Perzentil | mehr als 60 Halbzüge |
|---|---:|---:|---:|---:|---:|
| B(0) | 60 | 2 825 | 1,50 | 0 | 16 von 1 886 (0,8 %) |
| W(11) | 88 | 50 259 | 26,65 | 68 | 215 von 1 886 (11,4 %) |

Daraus abgeleitet: B(0) kostet rund 47 zusätzliche Halbzüge in verlorenen Partien je verhinderter Fehlaufgabe. W(11) verhindert netto 28 mehr und kostet dafür
47 434 Halbzüge mehr, also rund 1 700 je zusätzlich verhinderter Fehlaufgabe. Ob sich das lohnt, ist eine Wertung und keine Messung.

### Je Farbe des heute Aufgebenden

| | Fälle | heute falsch | B(0) falsch | W(11) falsch | nur B(0) falsch | nur W(11) falsch | p |
|---|---:|---:|---:|---:|---:|---:|---:|
| Schwarz gibt auf | 786 | 61 | 48 | 36 | 17 | 5 | 0,0169 |
| Weiß gibt auf | 1 351 | 190 | 143 | 127 | 38 | 22 | 0,0519 |

| | verhindert beide | nur B(0) | nur W(11) | keine |
|---|---:|---:|---:|---:|
| Schwarz gibt auf | 8 | 5 | 17 | 31 |
| Weiß gibt auf | 25 | 22 | 38 | 105 |

| | berechtigte | Aufwand B(0) | Aufwand W(11) | mehr als 60 Halbzüge B(0) | mehr als 60 Halbzüge W(11) |
|---|---:|---:|---:|---:|---:|
| Schwarz gibt auf | 725 | 1,48 | 28,76 | 7 | 99 |
| Weiß gibt auf | 1 161 | 1,51 | 25,33 | 9 | 116 |

- **Gleiche Richtung bei beiden Farben.** Dass p bei Schwarz unter und bei Weiß knapp über 0,05 liegt, belegt keinen Unterschied zwischen den Farben; geprüft
  ist er nicht.
- **B(0) kostet bei beiden Farben fast gleich viel.** Bei R(25) war der Aufwand stark zu Weiß verschoben (Nachtrag 2, „Je Farbe“).

### Nachgerechnet und nicht nachgerechnet

- Die drei p-Werte habe ich aus den gedruckten Paarzahlen getrennt nachgerechnet, sie stimmen.
- **Die Paarzahlen selbst sind nicht unabhängig nachgerechnet.** Sie kommen allein aus dem Werkzeug. Ein zweites Skript über die 2 137 Fälle wäre eine weitere
  Archivrechnung und bräuchte ein eigenes Go.
- Es gelten Nachtrag 3 §5 und die Grenzen aus §10.

### Folge

Keine für das Spiel. Hazeberry hat am 23.12.2026 eine Vorabfestlegung zu B(0) beauftragt, „noch keine Umsetzung und kein neuer Messlauf“. Sie kommt als eigenes
Doc.

### Rohdaten

Unverändert vom Ergebnisbranch `ergebnisse/aufgabe-rohflaeche-paare-lauf1` (`84ae595e`), unter
[`docs/daten/aufgabe-rohflaeche-paare/lauf1/`](daten/aufgabe-rohflaeche-paare/lauf1/):

| Datei | SHA-256 |
|---|---|
| `bericht.md` | `d9c1cef4cb99d8897d656dd82135ee84a503f8e95b2d5dcebe313df078aa1b3d` |
| `ergebnis.json` | `14f4cb71d71082f7f11b17fe6bba46b43ef855caeb2ee3d162f69babf7601a5d` |
| `zeiten.txt` | `298a8e1e3ce58916163a31b4b0492c57fe9f081d71257733d2b44947aa0e2567` |

## Nachtrag 5: Stand 0 bei Komi 7,5 löst die Wiederholung aus (30.12.2026)

`PEBBLE_KICK.md` Nr. 53 und `HANDOFF.md` §4: Meldete GNU Go bei Komi 7,5 den Stand 0, galt die Sitzung als technisch heil. Die Wiederholung blieb aus, und die spätere Siegerprüfung verwarf den Stand. Bei ganzzahliger Fläche und Komi 7,5 ist Gleichstand unmöglich.

Jetzt gilt Stand 0 bei Komi 7,5 wie eine gescheiterte Sitzung: einmal derselbe Aufruf, der erste Versuch bleibt vermerkt, ein gültiger Stand wird nicht ersetzt. Bei Komi 0 bleibt Stand 0 ein gültiger Gleichstand. Der Hauptlauf ist davon nicht betroffen, dort fehlte kein Urteil (Nachtrag 2). Am Spiel ändert sich nichts, kein neuer Lauf. `PEBBLE_KICK.md` pflegt Hazeberry.
