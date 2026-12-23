<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Aufgabebremse: Verhindert die Zählvorschau Fehlaufgaben? (Vorabfestlegung)

**Stand: 23.12.2026. Status: umgesetzt (Nachtrag 1), gerechnet und gültig (Nachtrag 2).** Go von Hazeberry am
23.12.2026: „Go für die Vorabfestlegung zur Aufgabebremse“. Die drei Setzungen und vier Ergänzungen aus dem Review vom selben Tag stehen
in §11.

Dieses Doc enthält Vorgaben für Werkzeug, Workflow und Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist **kein** Go für die
Umsetzung und keines für die Rechnung (§9). **Das Spiel bleibt unverändert.** Ergebnisse kommen als Nachtrag darunter; §1 bis §10
werden danach nicht mehr geändert.

## 1. Anlass

Die KI gibt auf „Schwer“ auf, wenn ihre Gewinneinschätzung Q fünf eigene Suchen in Folge höchstens −0,95 beträgt.

- **Fehlaufgaben:** 91 von 622 solcher Aufgaben (14,6 %) hätte der Aufgebende nach GNU Go noch gewonnen, 37 davon nur durch das Komi
  (`docs/aufgabe-q-vorabfestlegung.md`, Nachtrag 4).
- **Unterscheidbar:** KataGo sieht den Aufgebenden bei 60 der 91 Fehlaufgaben vorn, bei den berechtigten in 24 von 531 Fällen
  (`docs/aufgabe-q-ursache-vorabfestlegung.md`, Nachtrag 5).
- **Kein einzelner Term:** Keiner der vier geprüften Bewertungsterme wirkt bei Fehlaufgaben nachweisbar häufiger (ebd.).

**Hypothese:** Die Zählvorschau mit Komi taugt als zweite Bedingung vor der Aufgabe. Anders als Q kennt sie das Komi, und anders als die
Rohfläche nimmt sie geschätzt tote Steine heraus.

**Was dagegen spricht:**
- Zwei frühere Bremsen überzeugten nicht (`docs/falsche-aufgabe.md` §3). Die Bouzy-Bilanz verhinderte 2 von 9 Fehlaufgaben und sperrte 10
  berechtigte. Der Monte-Carlo-Endstand verhinderte 8 von 9, sperrte aber 19 Aufgaben in verlorener Stellung.
- Die Vorschau irrt selbst. Bei Seed 29600000 sieht sie Weiß 36,5 Punkte hinten, am Ende liegt Weiß 42,5 Punkte vorn.
- Das Gebietskriterium `resignAreaMargin` wurde am 21.09. abgeschaltet, auch weil das Ausspielen verlorener Partien Menschen eher
  ärgert (Kommentar in `index.html`). Eine Bremse hat also einen Preis, und der wird hier mitgemessen.

## 2. Fragen

1. **Wirkung:** Enden mit der Bremse weniger Partien mit einem falschen Verlierer?
2. **Vorteil:** Ist sie besser als **bloßes Abwarten**, wenn beide dasselbe Kostenbudget haben?

Frage 2 ist nötig, weil jede Regel, die später aufgibt, Fehlaufgaben vermeidet; wer nie aufgibt, macht keine. Abwarten geht heute schon über
`resignStreak`. Eine Bremse, die nicht mehr leistet, braucht keinen neuen Schalter.

## 3. Material: das Archiv reicht, neue Partien sind nicht nötig

| Datei | SHA-256 |
|---|---|
| `docs/daten/aufgabe-q/haupt-lauf3/rohdaten.tar.gz` | `f5d322927791c81f06fc6a756e470fe616ea0cd86745940a7aa295c88884096a` |
| `docs/daten/aufgabe-q/haupt-lauf3/ergebnis.json` | `abeb5e1640ec79c8a49b835cc7636afb59e991cd9258b9359ab85770faf43e1a` |
| `docs/daten/aufgabe-q-ursache/haupt-lauf2/ergebnis.json` (nur beschreibend) | `ac33649df9b0f744db24acf5f6a9bd20151a6a047ba9f4ba914febb68a344fc5` |

Je Partie liegen dort die ganze Zugfolge der Fortsetzung und ein Protokoll **jeder** unterdrückten Aufgabe beider Farben: Zug, Farbe, Q und
Länge der Serie.

**Warum sich die Bremse daraus exakt nachstellen lässt:**
- Die Fortsetzungen liefen so, als hätte bei jeder fälligen Aufgabe etwas „noch nicht“ gesagt. Gespielt wurde der schon berechnete Zug, ohne
  neue Suche und ohne weiteren Zufallsverbrauch; der Suchbaum blieb stehen (dortiger §4).
- Eine Bremse nach §4 tut dasselbe, solange sie sperrt. Bis zu ihrer Aufgabe ist die Partie also die archivierte.
- Das gilt nur, wenn die Bremse die Serie **weiterlaufen** lässt. Setzte sie die Serie zurück, wäre die nächste fällige Aufgabe eine andere.

**Lokal geprüft (23.12.2026, nur Code und Dateiformat):** Der Block `shared-go-logic` mit `zaehlVorschau` ist auf `ec417085` und auf `main`
`685389b4` gleich, ebenso `estimateArea`. Protokoll und Zugfolge liegen für alle 622 Partien vor.

**Was ich vorher schon weiß:** die Mediane der Vorschau an der ersten Aufgabestellung (Fehlaufgaben −20,5, berechtigte −35,5) und den Fall
29600000. Für keine Grenze habe ich gezählt, was sie sperrt.

## 4. Die Regeln

**Bremse B(M):** Ist eine Q-Aufgabe fällig, wird die Zählvorschau der Stellung gerechnet, mit Flächenwertung und Komi 7,5
(`mitSchaetzung.stand`, aus Sicht der KI).
- Liegt sie höchstens bei −M, gibt die KI auf.
- Sonst spielt sie den gefundenen Zug, die Serie läuft weiter, und beim nächsten eigenen Zug wird neu geprüft.
- **Grenzen:** M = 0, 5, 10, …, 50.

**Abwarten W(k):** Aufgabe erst, wenn die Serie mindestens k beträgt, k = 5, 6, 7, … und ∞ (nie nach Q aufgeben).

**Heute:** W(5), also die erste protokollierte Aufgabe.

Alle Regeln gelten für beide Farben. Es zählt die erste Aufgabe, gleich welcher Seite. Strukturelle Aufgaben („alle Züge todgeboren“, Stelle S
im Protokoll) bleiben von Bremse und Abwarten unberührt. Sie gelten nach heutigem Stand, also mit `resignKomi` 1: Aufgabe nur, wenn die Seite
auch mit Komi nach der Rohfläche hinten liegt.

## 5. Maße

- **Falsches Ende:** Eine Seite gibt auf, die die archivierte Fortsetzung nach GNU Go mit Komi 7,5 gewinnt. Das erfasst auch den Fall, dass
  nach einer gesperrten Aufgabe **der Gegner** zu Unrecht aufgibt. Eine ausgespielte Partie hat kein falsches Ende. Heute sind es 91 von 622.
- **Aufwand:** zusätzliche Halbzüge von der heutigen Aufgabe bis zum Ende nach der neuen Regel, gemittelt über die **berechtigten** Aufgaben.
  Das ist der Preis: Partien, die weiterlaufen, obwohl sie verloren sind.
- **Kostenbudget:** ein mittlerer Aufwand von **höchstens 30 Halbzügen** (15 eigene Züge der KI), verglichen ohne Rundung. Es gilt für
  Bremse und Abwarten bei der Auswahl (§6) und für die Bremse noch einmal im Prüfergebnis (§7).
- **Lange Fälle**, ebenfalls über die berechtigten Aufgaben: das **90. Perzentil** des Aufwands (der kleinste Wert, den mindestens 90 % der
  Partien nicht überschreiten; bei 531 Partien der 478. der Größe nach) und die **Anzahl der Partien mit mehr als 60 zusätzlichen Halbzügen**.
  Ein Mittel von 30 kann einzelne sehr lange Partien verdecken; diese beiden Zahlen zeigen sie.

## 6. Auswahl und Prüfung getrennt

1. **Zwei Hälften:** gerade und ungerade Seeds.
2. **Auswahl in einer Hälfte, für beide Verfahren nach derselben Regel:** Unter allen Werten, die das Kostenbudget einhalten, gewinnt der mit den
   wenigsten falschen Enden, bei Gleichstand der kleinere.
   - **Bremse:** M aus 0, 5, …, 50. Hält kein M das Budget ein, lautet das Urteil „zu teuer“.
   - **Abwarten:** k aus 5, 6, 7, … und ∞. W(5) kostet nichts, ein zulässiges k gibt es also immer.
3. **Prüfung in der anderen Hälfte** mit genau diesen Werten für M und k. Danach mit vertauschten Hälften.
4. **Prüfergebnis:** beide Prüfungen zusammen, 622 Partien. Jede Partie wird mit Werten beurteilt, an deren Auswahl sie nicht beteiligt war. Der
   Aufwand im Prüfergebnis ist das Mittel über alle 531 berechtigten Aufgaben, jede mit den Werten ihrer Prüfung.

Beide Verfahren holen so aus demselben Budget das Beste heraus. Das Abwarten hat dabei die feinere Abstufung (Schritte von einem Zug statt von
fünf Punkten). Das begünstigt eher das Abwarten, nicht die Bremse.

**Was das verbindliche Budget im Prüfergebnis bewirkt:** Wählen beide Hälften dasselbe M, hält auch das Prüfergebnis das Budget immer ein, denn
dieses M wurde in beiden Hälften mit höchstens 30 ausgewählt. Überschreiten kann es das Budget nur, wenn die Hälften verschiedene M wählen. Dann
hängt die Grenze an der Auswahl der Partien, und „zu teuer“ ist die richtige Antwort.

**Abweichung von meinem Vorschlag vom 22.12.:** Dort sollte eine Hälfte nur auswählen und die andere nur prüfen. Mit beiden Richtungen zählen alle
91 Fehlaufgaben in der Prüfung statt etwa der Hälfte. Der Preis steht in §7.

## 7. Urteil, vorab festgelegt

**Die statistische Aussage ist explorativ.** Das Urteil entscheidet nur, ob sich der nächste Schritt lohnt; es ist kein Nachweis. Gründe:
- Die Idee stammt aus denselben 622 Partien: Die Mediane der Vorschau waren vorher bekannt (§3).
- Die beiden Prüfungen sind nicht unabhängig, weil jede Hälfte einmal auswählt und einmal prüft. Die p-Werte sind Näherungen.

Einen Nachweis kann erst eine Messung mit neuen Seeds liefern (§10). Der Bericht schreibt „explorativ“ an jeden p-Wert und an das Urteil und
verwendet „nachgewiesen“ nicht.

**Kriterien am Prüfergebnis**, in dieser Reihenfolge. Test ist der exakte McNemar-Test, zweiseitig, gepaart je Partie über „falsches Ende ja/nein“,
mit p < 0,05 als vorab gesetzter Schwelle:

1. **Kosten:** Der Aufwand der Bremse beträgt höchstens 30 Halbzüge.
2. **Wirkung:** weniger falsche Enden als heute, p < 0,05, **und** mindestens ein Drittel weniger (höchstens 60 statt 91).
3. **Vorteil:** weniger falsche Enden als das Abwarten, p < 0,05.

| Ergebnis | Urteil (explorativ) | Folge |
|---|---|---|
| in einer Hälfte hält kein M das Budget ein, oder Kosten nicht erfüllt | „Zu teuer“ | dieser Weg endet |
| Kosten erfüllt, Wirkung nicht | „Keine ausreichende Wirkung“ | dieser Weg endet |
| Kosten und Wirkung erfüllt, Vorteil nicht | „Kein Vorteil gegenüber Abwarten“ | keine Bremse; ob `resignStreak` geändert wird, wäre eine eigene Frage |
| alle drei erfüllt | „Hinweis: Die Vorschau trennt besser als Abwarten“ | Grundlage für eine eigene Festlegung mit Schalter und Messung (§10) |

Ein nicht erfülltes Kriterium heißt nicht „wirkungslos“. Gibt es in beiden Hälften ein zulässiges M, werden alle drei Kriterien
berichtet, auch wenn schon das erste entscheidet.

**Fehlt in einer Hälfte ein zulässiges M**, gibt es kein zusammengefasstes Prüfergebnis der Bremse. Das Urteil ist „Zu teuer“, **Wirkung und Vorteil
werden als „nicht bestimmbar“ ausgewiesen**, ohne p-Wert, ebenso die übrigen Zahlen der Bremse im Prüfergebnis. Die Zahlen zum Abwarten und die
beschreibenden Tabellen je M und k erscheinen trotzdem.

**Überschreitet das Abwarten im Prüfergebnis das Budget**, steht am Kriterium Vorteil und am Urteil der Zusatz **„Vergleich kostenmäßig
eingeschränkt“**, mit dem Aufwand beider Verfahren. Kriterien und Urteil werden weiter nach der Tabelle bestimmt. In welche Richtung die Überschreitung
den Vergleich verschiebt, ist offen: Längeres Abwarten kann Fehlaufgaben vermeiden, aber auch neue des Gegners ermöglichen. Wie bei der Bremse kann das nur
vorkommen, wenn die Hälften verschiedene k wählen (§6).

**Auflösung beim Vorteil:** Sie hängt an den Partien, in denen sich Bremse und Abwarten unterscheiden. Bei 20 solchen Partien braucht es 15 : 5, bei 30
mindestens 21 : 9, bei 40 mindestens 27 : 13. Wie viele es sind, ist unbekannt. Ein kleiner Vorteil kann also unentdeckt bleiben.

**Immer zu berichten**, für Bremse und Abwarten im Prüfergebnis und je Prüfhälfte: falsche Enden, mittlerer Aufwand, **90. Perzentil** und **Anzahl der
Partien mit mehr als 60 zusätzlichen Halbzügen** (von 531, mit Anteil). Für die beiden letzten gibt es keine Schwelle; sie stehen direkt neben dem
Urteil.

**Beschreibend, ohne Urteil:**
- je M und k über alle 622 Partien: falsche Enden, Aufwand (Mittel, Median, Quartile, 90. Perzentil), Partien mit mehr als 60 zusätzlichen
  Halbzügen, ausgespielte Partien;
- nur an der ersten Aufgabestellung: je M verhinderte Fehlaufgaben (von 91) und gesperrte berechtigte (von 531), daneben KataGo (60 und 24);
- je Farbe, und getrennt für die 37 nur durch Komi gewonnenen Fehlaufgaben;
- falsche Enden, die erst durch eine Aufgabe des Gegners entstehen;
- die gewählten M beider Hälften. Liegen sie mehr als 10 Punkte auseinander, nennt der Bericht die Auswahl „nicht stabil“;
- dieselbe Rechnung mit der Rohfläche und Komi statt der Vorschau: Was bringt das Herausnehmen toter Steine?

## 8. Gültigkeit

Nur zwei Zustände. **Ungültig** heißt „KEIN URTEIL“ mit allen Gründen, und der Lauf wird rot. Das gilt, wenn:

1. eine Eingabe fehlt oder ihre SHA-256 abweicht, oder es sind nicht 622 Partien (91 und 531);
2. eine Partie sich nicht regelgerecht nachspielen lässt oder ihr Endbrett-Hash abweicht;
3. ein Protokolleintrag nicht zur Partie passt (Zug, Farbe am Zug, Reihenfolge), oder der erste Eintrag nicht die ursprüngliche Aufgabe mit
   demselben Q und der Serie 5 ist;
4. die neu gerechnete Vorschau an der ersten Aufgabestellung in einer der 622 Partien vom Archivwert (`vorschau.mit`) abweicht;
5. die Kontrollen nicht aufgehen: W(5) ergibt genau die 91 falschen Enden mit Aufwand 0, und ohne jede Aufgabe gibt es keines;
6. die Vorschau in einer Stellung keinen endlichen Wert liefert.

Es gibt keine Ausfallschwelle: Alles wird aus vorhandenen Daten berechnet, eine Lücke wäre ein Fehler. Ein technischer Abbruch darf einmal identisch
wiederholt werden.

## 9. Ablauf

1. **Umsetzung**, eigenes Go, eigener PR: Werkzeug `auswertung/aufgabebremse/`, manueller Workflow, Tests. Die Tests decken ab:
   - jede Regel aus §4 an kleinen Attrappen, auch die Aufgabe des Gegners und Stelle S;
   - Auswahl beider Verfahren unter demselben Budget, Gleichstand und alle vier Urteile aus §7;
   - das Budget im Prüfergebnis: genau 30 hält ein, knapp darüber ergibt „Zu teuer“, auch wenn beide Auswahlen das Budget eingehalten haben;
   - kein zulässiges M in einer Hälfte: „Zu teuer“, Wirkung und Vorteil „nicht bestimmbar“, kein p-Wert;
   - Abwarten im Prüfergebnis über 30: Zusatz „Vergleich kostenmäßig eingeschränkt“, Urteil sonst unverändert; bei genau 30 kein Zusatz;
   - 90. Perzentil und „mehr als 60“ an Zahlen mit bekanntem Ergebnis (60 zählt nicht, 61 zählt);
   - jeder p-Wert und das Urteil tragen im Bericht „explorativ“;
   - jede Gültigkeitsregel aus §8 mit einer absichtlich verfälschten Eingabe;
   - einzelne echte Partien, ohne Auszählung über das Archiv.
2. **Rechnung**, eigenes Go: ein Job in GitHub Actions von `main`. Nötig sind höchstens 20 655 Vorschauen (622 erste und 20 033 weitere
   Aufgaben). Die Dauer ist nicht gemessen.
3. **Ergebnis** als Nachtrag hier, Rohdaten unter `docs/daten/aufgabebremse/`.

## 10. Was ein Ergebnis nicht aussagt

- **Bedingungen:** Selbstspiel mit 120 Simulationen auf `ec417085`, damals mit `netzTopSchutz` 0. Im Browser sucht die KI mehr, und der Gegner ist
  ein Mensch. Wie oft sie dort zu Unrecht aufgibt, ist nicht gemessen.
- **Eine Fortsetzung je Partie:** „Hätte gewonnen“ heißt: gegen diese Engine, in dieser einen Fortsetzung.
- **Territory:** nicht geprüft.
- **Kein Schalter:** Auch ein gutes Ergebnis ändert nichts am Spiel. Es bräuchte eine eigene Festlegung mit Schalter (Standard „aus“, dann bitgleich)
  und eine Messung mit neuen Seeds auf dem dann aktuellen Stand, auch mit mehr Simulationen.

## 11. Entschieden vor dem Merge

Hazeberry hat am 23.12.2026 die drei Setzungen bestätigt:

1. **Aufwand** im Mittel höchstens 30 Halbzüge (§5).
2. **Wirkung** erst ab mindestens einem Drittel weniger falscher Enden, also höchstens 60 statt 91 (§7).
3. **Vorteil gegenüber Abwarten** ist Pflicht: ohne ihn keine Bremse, auch wenn sie gegenüber heute hilft (§7).

Dazu vier Ergänzungen aus dem Review vom selben Tag:

4. Die Kostengrenze gilt auch für das zusammengefasste Prüfergebnis verbindlich (§7). Im ersten Entwurf galt sie nur bei der Auswahl.
5. Beide Verfahren werden unter demselben Kostenbudget optimiert (§6). Im ersten Entwurf bekam das Abwarten das kleinste k mit mindestens dem Aufwand
   der Bremse, wurde also nicht selbst optimiert.
6. Die statistische Aussage ist explorativ (§7). Im ersten Entwurf stand „nachgewiesen“.
7. Berichtet werden zusätzlich das 90. Perzentil und die Anzahl der Partien mit mehr als 60 zusätzlichen Halbzügen (§5, §7).

Zwei Präzisierungen aus dem Review zu #571, ebenfalls vom 23.12.2026:

8. Überschreitet das Abwarten im Prüfergebnis das Budget, gilt der Vergleich als kostenmäßig eingeschränkt (§7). Vorher stand hier, der Vergleich sei
   dann für die Bremse eher strenger. Das war nicht gesichert.
9. Ohne zulässiges M sind Wirkung und Vorteil „nicht bestimmbar“ (§7). Vorher sollten immer alle drei Kriterien berichtet werden, was dann nicht geht.

## Nachtrag 1: Umsetzung (23.12.2026)

Go von Hazeberry am 23.12.2026: „Merge #571 und Go für die Umsetzung“. **Kein Go für die Rechnung**, sie ist nicht gestartet. Das Spiel ist
unverändert.

**Umgesetzt:** Werkzeug `auswertung/aufgabebremse/lauf.js`, manueller Workflow `.github/workflows/aufgabebremse.yml` (ein Job, nur auf `main`),
Tests `tests/aufgabebremse.js` (23 Tests, alle Punkte aus §9).

**Die Annahme aus §3 ist jetzt geprüft, nicht nur hergeleitet:** Der Test baut die Bremse wirklich in eine Kopie von `ec417085` ein. Kurze
erzwungene Partien (zwei Seeds, vier Grenzen, 6 Simulationen, 70 Züge) enden Zug für Zug dort, wo das Werkzeug es aus dem Protokoll vorhersagt.
Dasselbe gilt für `resignStreak` 9 gegen W(9) mit dem unveränderten Original. Das belegt den Mechanismus, nicht die 622 Partien.

**Gegenproben:** Zwölf einzeln eingebaute Fehler im Werkzeug, darunter Prüfung mit dem Wert der eigenen Hälfte, gerundetes Budget, Stelle S ohne Komi,
60 statt mehr als 60, ignorierte Kosten im Prüfergebnis und fehlender Zusatz, machen den Test jeweils rot.

**Auslegungen, die das Doc nicht wörtlich festlegt:**
1. **Protokoll nachgerechnet (Regel 3):** Das Protokoll muss genau die Aufgaben enthalten, die nach der Zugfolge fällig waren, mit der richtigen
   Serie. Nachgerechnet wird an den Q-Werten, die die Rohdaten unabhängig vom Protokoll zu jedem Stein führen. Ein Stein mit Q ≤ −0,95 ab Zug 60
   verlängert die Serie, jeder andere setzt sie zurück, ein Pass lässt sie stehen. Stelle S wird ebenso nachgerechnet.
   - **Grenze:** Die Zugfolge führt Q auf zwei Stellen gerundet. Steht dort genau −0,95, bleibt offen, ob die Schwelle erreicht war; die Prüfung
     führt dann beide Möglichkeiten mit, bis ein Eintrag sie klärt. Ein fehlender Eintrag an genau so einem Zug fällt nur auf, wenn die folgenden
     Einträge nicht mehr dazu passen.
   - **Zugfolge (Regel 2):** Ein Zug muss ein Punkt des Bretts oder ein Pass sein, jeder Stein trägt ein Q, und nach zwei Pässen ist Schluss.
2. **k** läuft bis zur längsten Serie im Archiv, danach folgt ∞. Größere k wären gleich ∞.
3. **Zusatz „Vergleich kostenmäßig eingeschränkt“** erscheint nur, wenn es einen Vergleich gibt. Fehlt ein zulässiges M, steht dort „nicht bestimmbar“.
4. **90. Perzentil** nach §5; Median und Quartile sind zwischen den Rängen linear gemittelt.
5. **Rohfläche statt Vorschau** (beschreibend): gleiche Auswahl und Prüfung, ohne p-Wert und ohne Urteil.
6. **Gleichheit der Zählvorschau** mit der `index.html` des Werkzeug-Commits steht im Bericht. Eine Abweichung macht die Rechnung nicht ungültig, das
   Ergebnis gälte dann aber für die alte Fassung.

**Korrektur nach dem Review zu #572 (Hazeberry, 23.12.2026):** Die erste Fassung verglich das Protokoll nur mit sich selbst und ließ jederzeit einen
Neustart der Serie bei 5 zu. Hazeberry hat gezeigt, dass damit falsche Protokolle durchgingen: Bei Seed 29600000 spielte W(6) mit lauter Serien 5 oder
mit abgeschnittenem Protokoll 137 Halbzüge weiter, statt nach 2 aufzugeben. Auch ein Pass mit `idx` −2, eine Fortsetzung nach zwei Pässen und ein
späterer Eintrag mit Q +0,9 wurden angenommen. Alle Fälle sind nachgestellt, werden jetzt abgelehnt und stehen als Regressionstests in
`tests/aufgabebremse.js`; zehn weitere Gegenproben, je eine ausgebaute Prüfung, machen den Test rot. Die Prüfsummen des Archivs stimmten immer, es
gibt keinen Hinweis auf solche Fehler in den Originaldaten. Auswahl, Urteil und Statistik sind unverändert.

**Zweite Korrektur aus demselben Review:** Gibt es keinen legalen Zug, passt die Engine sofort und prüft die strukturelle Aufgabe nicht. Die
Nachrechnung hielt sie dort trotzdem für fällig und hätte eine gültige Partie ablehnen können. Jetzt verlangt sie mindestens einen legalen Zug; der
Regressionstest war vor der Korrektur rot. Ob der Fall im Archiv vorkommt, ist nicht geprüft.

**Vor dem Lauf bekannt:** Für die Tests habe ich acht echte Partien ausgewertet (Seeds 29600000, 29600017, 29600587, je Hälfte die erste berechtigte
Aufgabe und drei mit einem Pass in der Serie: 29600015, 29600043, 29600047) und dabei nur Aufbau und Gültigkeit geprüft. Außerdem weiß ich, dass keine
der 622 Protokolldateien einen Eintrag an Stelle S enthält. Eine Auszählung der Regeln über das Archiv gab es nicht.

## Nachtrag 2: Ergebnis von Lauf 1 (23.12.2026)

Go von Hazeberry am 23.12.2026: „Merge #572 und Go für die Rechnung“. [Lauf 51331779099](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51331779099)
auf `main` `a39de389` (Merge von #572), 13:25 bis 13:26 MEZ, 23 Sekunden Rechnung.

**Gültig.** Alle 622 Partien bestehen die Prüfungen aus §8, auch die nachgerechneten Serien aus Nachtrag 1. 20 655 fällige Aufgaben, keine an Stelle S.
Der Block `shared-go-logic` mit der Zählvorschau ist auf dem Messstand und auf `a39de389` gleich.

**Urteil nach §7 (explorativ): „Hinweis: Die Vorschau trennt besser als Abwarten“.** Alle drei Kriterien sind erfüllt:

| Kriterium | Ergebnis |
|---|---|
| Kosten | 27,39 Halbzüge im Mittel, höchstens 30 erlaubt |
| Wirkung | 53 statt 91 falsche Enden, 41,8 % weniger; nur Bremse falsch 0, nur heute falsch 38; p = 7,3 · 10⁻¹² (explorativ) |
| Vorteil | 53 gegen 65 falsche Enden; nur Bremse falsch 8, nur Abwarten falsch 20; p = 0,0357 (explorativ) |

**Prüfergebnis:**

| | heute | Bremse B(35) | Abwarten W(12) |
|---|---:|---:|---:|
| Falsche Enden von 622 | 91 | 53 | 65 |
| Aufwand im Mittel | 0 | 27,39 | 27,21 |
| 90. Perzentil | 0 | 92 | 62 |
| Mehr als 60 zusätzliche Halbzüge | 0 von 531 | 108 von 531 (20,3 %) | 56 von 531 (10,5 %) |

- **Auswahl:** Beide Hälften wählen M = 35 und k = 12. Das Prüfergebnis ist deshalb gleich der Rechnung über alle 622 Partien mit diesen Werten. Das
  Abwarten hält das Budget ebenfalls ein, der Zusatz „kostenmäßig eingeschränkt“ entfällt.
- **Je Prüfhälfte** (falsche Enden): Bremse 23 von 314 (gerade Seeds) und 30 von 308 (ungerade), Abwarten 30 und 35.
- **Aufgabe des Gegners:** Bei Bremse und Abwarten entstand kein falsches Ende dadurch, dass nach einer gesperrten Aufgabe der Gegner zu Unrecht aufgab.
- **Untergruppen** (beschreibend; heute / Bremse / Abwarten): Schwarz 21 / 12 / 15, Weiß 70 / 41 / 50, die nur durch Komi gewonnenen 37 / 19 / 28.

**Beschreibend, ohne Urteil:**
1. **Die Bremse zieht verlorene Partien öfter lang hin.** Bei fast gleichem Mittel liegt ihr 90. Perzentil bei 92 statt 62 Halbzügen, und fast doppelt so
   viele Partien dauern mehr als 60 Halbzüge länger. Der Median ist 0: Mindestens die Hälfte der berechtigten Aufgaben fällt am selben Zug wie heute.
2. **Die Rohfläche mit Komi ist fast gleich gut und günstiger:** Grenze 25 in beiden Hälften, 54 falsche Enden, Aufwand 22,21, 90. Perzentil 62, 54 von
   531 Partien über 60 Halbzüge. Die Vermutung aus §1, das Herausnehmen geschätzt toter Steine mache den Unterschied, stützt das nicht.
3. **Eine milde Bremse kostet fast nichts:** B(0) sperrt die Aufgabe nur, solange die KI nach der Vorschau mit Komi vorn liegt. Über alle 622 Partien
   sind es 71 falsche Enden bei 1,67 Halbzügen Aufwand, 5 von 531 Partien laufen mehr als 60 Halbzüge länger. Das Kriterium „ein Drittel weniger“
   erfüllt sie nicht (22,0 % weniger).
4. **Erste Aufgabestellung:** B(35) sperrt dort 59 der 91 Fehlaufgaben und 255 der 531 berechtigten. KataGo sieht 60 und 24 vorn. Die Vorschau trennt
   also viel schlechter als KataGo.

**Was das sagt und was nicht:**
- **Vorteil nur knapp:** 20 zu 8 liegt nahe an der Schwelle. Mit den Gründen aus §7 (Idee aus denselben Daten, keine unabhängigen Hälften) ist das ein
  Hinweis, kein Nachweis.
- **Auswahlregel:** Sie nimmt im Budget die wenigsten falschen Enden und landet deshalb am oberen Rand der Kosten. Ob 38 vermiedene falsche Enden den
  Aufwand wert sind oder eine mildere Bremse besser passt, beantwortet sie nicht.
- **Beobachtungen 2 und 3** sind erst im Ergebnis aufgefallen. Sie hatten vorab kein Kriterium und sind hier nicht getestet.
- Es gelten die Grenzen aus §10: Selbstspiel mit 120 Simulationen auf `ec417085`, eine Fortsetzung je Partie, nur Flächenwertung.

**Folge:** Am Spiel ändert sich nichts. Nach §7 ist das Ergebnis eine Grundlage für eine eigene Festlegung mit Schalter und Messung an neuen Seeds; sie
braucht ein eigenes Go. **Vorschlag dafür, nicht festgelegt:** neben B(35) auch die Rohfläche mit Komi und eine milde Bremse prüfen.

**Nachgezählt:** Heute, B(35), W(12), Rohfläche und B(0) sowie die Auswahl beider Hälften und beide Tests habe ich mit einem getrennten Skript ohne das
Werkzeug aus `eintraege.json.gz` und dem Archiv nachgerechnet, alle Zahlen stimmen.

**Rohdaten:** [`docs/daten/aufgabebremse/lauf1/`](daten/aufgabebremse/lauf1/), unverändert vom Ergebnisbranch `ergebnisse/aufgabebremse-lauf1` (`238af7f6`).

| Datei | SHA-256 |
|---|---|
| `bericht.md` | `27db8a1362281bdd829009e751330414669b68f24df3c92f112c0f5a7f801701` |
| `ergebnis.json` | `49271935e2a08262883478b951cd18b11b9ca76e925aeba06ca15bfb2762a175` |
| `eintraege.json.gz` | `fd004c202ab582305dff97eefe5859a328651f9905a138726b3c71d3a9c39668` |
| `zeiten.txt` | `d1f57dfe6de0ed1c45a35000e298eff3e3e8bfea6e3f9a37d650cc841e1f560e` |
