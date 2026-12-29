<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Punkte zählen in der Suche ab Zug 200 (Vorabfestlegung)

**Stand: 29.12.2026. Status: festgelegt und umgebaut, Schalter aus, nichts gemessen.** Die drei Entscheidungen aus §9 und der Umbau stehen in §11. **Für den Messlauf gibt es noch kein Go.** Ergebnisse kommen als Nachtrag darunter, §1 bis §8 bleiben
unverändert.

## 1. Anlass und Frage

Die Zählvorschau ordnet Zugpaare bei Zug 200 besser als der heutige Bewerter: nach den Rollouts 55,9 % statt 50,2 %, bestätigt an Partien, aus denen die Vermutung nicht stammt (`docs/zaehlvorschau-spaet-vorabfestlegung.md` §9). Ob die KI
damit besser spielt, sagt das nicht.

**Frage:** Holt die KI ab Zug 200 mehr Punkte, wenn ihre Suche dort die Zählvorschau statt des heutigen Bewerters benutzt, bei gleich vielen Simulationen?

## 2. Was sich in der Suche ändern würde

- **Heute:** Jede Simulation endet mit einem kurzen Rollout. Die Endstellung bewertet `evaluateBoard`, geteilt durch 200, durch tanh.
- **Mit Schalter:** Ab Zug 200 steht an dieser Stelle der Stand der Zählvorschau aus Sicht der KI, ohne Komi, geteilt durch 21,1485, durch tanh. Das gilt auch an der zweiten Stelle, an der die Suche ohne Rollout bewertet. Bewerter und Teiler
  sind genau die geprüften. Nichts wird neu eingestellt.
- **Schalter:** `punkteBewertungAb`, Standard 0 (aus). Der Wert 200 heißt: für jede Suche, vor der mindestens 200 Züge gespielt sind.
- **Beim Umschalten** beginnt die Suche mit einem leeren Baum. Sonst mischten sich alte und neue Werte in denselben Knoten.
- **Unberührt** bleiben Kandidaten, Startgewichte, Endspiel-Netz, Schlusszählung sowie Leicht und Mittel. Auch die Regeln, nach denen die KI passt, fragen den Suchwert nicht ab.

**Warum 200:** Nur dort ist der Vorteil belegt. Bei Zug 160 ist er offen, bei 80 und 120 ist die Zählvorschau schlechter. Ein anderer Zug wäre ein anderer Versuch.

**Warum ganz ersetzen:** Genau das ist geprüft. Eine Mischung bräuchte eine Dosis, und die müsste erst jemand an anderen Partien auswählen.

## 3. Vorab bekannt

**Das Zählen ist teuer.** In einer kleinen Probe im Container (zwölf Stellungen, nur zur Planung) dauerte eine Simulation heute rund 0,5 ms, das Zählen am Rollout-Ende zusätzlich rund 0,8 ms. Eine Simulation würde also **grob zweieinhalbmal
so teuer**. Auf dem Handy sucht die KI nach Zeit, sie käme dort ohne Beschleunigung nur auf etwa 40 % der Simulationen.

**Was das kostet, ist unklar.** Bei wenigen Simulationen bringt eine Verdopplung rund 30 Elo (120 auf 240 und 240 auf 480). Am Arbeitspunkt eines schnellen Handys verlor die Verdopplung von 2 600 auf 5 200 dagegen 21,5 Elo
(`docs/skalierung.md` §6). Beides gilt für den heutigen Bewerter.

**Deshalb drei Stufen, jede mit eigenem Go:**

| Stufe | Frage | Festgelegt |
|---|---|---|
| **1** | Hilft der Bewerter bei gleich vielen Simulationen? | hier |
| 2 | Hilft er auch bei gleicher Zeit, mit schnellerer Zählung und nahe am Handy? | später, nur nach Erfolg in Stufe 1 |
| 3 | Hilft er gegen GNU Go und Fuego, und passt die Aufgabe noch? | später, vor jedem Standard „an“ |

Hilft er bei gleich vielen Simulationen nicht, fange ich mit der Geschwindigkeit nicht an. Das ist eine Entscheidung über den Aufwand und kein Beweis, dass er bei mehr Simulationen nichts brächte (§8).

**Die Aufgabe hängt daran.** Die KI gibt auf, wenn ihr Suchwert anhaltend bei −0,95 oder darunter liegt. Mit der Zählvorschau hieße das ungefähr: rund 39 Punkte Rückstand am Ende der Rollouts, ohne Komi. Heute bedeutet derselbe Wert etwas
anderes. In Stufe 1 ist die Aufgabe aus. Solange Stufe 3 fehlt, bekommt der Schalter keinen Eintrag im Dashboard.

## 4. Stufe 1: Aufbau

- **Partien:** Selbstspiel, heutiger Bewerter gegen Zählvorschau ab Zug 200. 120 Simulationen je Zug, Aufgabe aus, Komi 7,5, ohne Vorgabe, höchstens 600 Züge. Neue Partien vom leeren Brett.
- **Paare:** Je Startwert zwei Partien mit getauschten Farben. Bis Zug 200 spielen beide Seiten gleich, beide Partien sind bis dahin also **Zug für Zug dieselbe**. Danach trennen sie sich. Verglichen wird damit aus derselben Stellung, einmal von jeder
  Seite.
- **Umfang:** 1 500 Startwerte, 32 000 001 bis 32 001 500, also 3 000 Partien.
- **Schiedsrichter:** GNU Go 3.8, Stufe 1, chinesische Regeln, bekommt die ganze Zugfolge. **Nicht die Schlusszählung des Spiels:** Sie benutzt dieselbe Totsteinregel wie der neue Bewerter
  und wäre parteiisch.
- **Wo:** GitHub Actions. Geschätzt 40 bis 50 Runner-Stunden, verteilt auf 20 Jobs, also rund drei Stunden.

Den Ablauf habe ich mit einem Paar ausprobiert, in dem eine Seite ab Zug 200 statt des neuen Bewerters weniger Simulationen hatte. Beide Partien waren bis Zug 201 gleich und brauchten je rund 35 Sekunden.

## 5. Auswertung

Je Startwert das Mittel der beiden Partien aus Sicht der Seite mit Zählvorschau. Komi und Farbvorteil heben sich dabei auf. Startwerte mit gleicher Stellung nach 80 Zügen (auch gedreht oder gespiegelt) bilden eine Gruppe.
95-%-Intervalle aus 10 000 Ziehungen ganzer Gruppen.

**Frage 1, entscheidend: Punkte je Partie**

| Lesart | Bedingung |
|---|---|
| **hilft** | Intervall ganz über 0 |
| **schadet** | Intervall ganz unter 0 |
| **hilft nicht nennenswert** | enthält 0, Obergrenze unter +2 Punkten |
| **offen** | enthält 0, Obergrenze bei +2 Punkten oder darüber |

**Warum 2 Punkte:** Ab Zug 101 gehörten 1,8 Punkte je Partie zu einem Unterschied in der Größenordnung von 20 Elo (K3). Darunter lohnt der Mehraufwand kaum.

**Frage 2, Sicherheit: Siege.** Erfüllt, wenn die Untergrenze des Intervalls der Siegquote über 48 % liegt. Mehr Punkte in Partien, die ohnehin entschieden sind, wären kein Gewinn.

| Ergebnis | Folge |
|---|---|
| hilft, Sicherheit erfüllt | Stufe 2 wird festgelegt. Der Schalter bleibt aus |
| hilft, Sicherheit nicht erfüllt | Keine Stufe 2. Beide Zahlen werden berichtet |
| hilft nicht nennenswert, schadet oder offen | Der Schalter bleibt aus, die Idee wird in dieser Form nicht weiterverfolgt und nicht mit weiteren Partien nachgelegt |

**Teststärke:** Aus früheren Messungen erwarte ich je Startwert eine Streuung von rund 24 Punkten oder weniger (Endstand gegen GNU Gos Schätzung nach Zug 200, `docs/endspiel-b-vorabfestlegung.md` §2, umgerechnet auf das Mittel zweier Partien). Damit wäre
das Intervall rund ±1,2 Punkte breit, und ein wahrer Gewinn von 1,7 Punkten fiele mit 80 % Wahrscheinlichkeit auf. Bei 120 Simulationen ist die Streuung nicht gemessen, das Intervall kann breiter werden. Der Umfang ändert sich dann nicht.

**Beschreibend, ohne Lesart:** Ergebnis je Farbe und nach Abstand bei Zug 200, Schlusszählung des Spiels neben GNU Go, Länge der Partien, erster Pass, Rechenzeit je Zug.

## 6. Gültigkeit

Jeder Verstoß heißt KEIN URTEIL mit Grund, ohne Ergebniszahlen, und der Lauf wird rot.

1. Engine, Einstellungen und Startwerte sind die festgelegten. Beide Seiten unterscheiden sich nur in `punkteBewertungAb`.
2. Alle 3 000 Partien sind genau einmal da. Beide Partien eines Startwerts sind bis Zug 200 gleich.
3. Jeder Stein hat genau 120 Simulationen.
4. **Der Schalter hat gewirkt:** Sobald 200 Züge gespielt sind, hat die eine Seite jede Suche mit der Zählvorschau bewertet und die andere keine. Davor hat es keine von beiden.
5. **Kontrolle:** An 20 der Startwerte läuft zusätzlich ein Paar ohne Unterschied. Beide Partien müssen vollständig gleich sein.
6. GNU Go nimmt jeden Zug an und nennt einen Endstand. Scheitert das nach einem Neustart, fällt der Startwert weg.
7. Zusammen höchstens 15 Startwerte (1 %) fallen weg: nach Nr. 6, weil die Partie vor Zug 201 endet oder weil sie das Zuglimit erreicht. In den letzten 600 Partien im Selbstspiel kam beides nicht vor.

## 7. Umbau und Tests, vor dem Lauf

- **Engine:** Parameter, Bewertung an den zwei Stellen, Baum beim Umschalten verwerfen. Dazu eine schlanke Zählung, die nur den Stand liefert.
- **Aus heißt unverändert:** Bei 0 ist die KI bitgleich mit dem Stand davor (Test an festen Stellungen mit festem Zufall, der Engine-Vergleich in Actions nur nach Go).
- **Gleiches Ergebnis:** Die schlanke Zählung liefert an allen Teststellungen genau den Stand von `zaehlVorschau`.
- **Umschalten:** Nach 199 gespielten Zügen gilt der heutige Bewerter, nach 200 der neue, mit leerem Baum.
- **Farben:** Vertauscht man Schwarz und Weiß, ergibt sich genau das Negative. Vorab an 1 440 Rollout-Enden geprüft, ohne Abweichung.
- **Werkzeug und Workflow:** Spielplan, Prüfung nach §6, Bericht. Eingebaute Fehler müssen auffallen.

## 8. Was ein Ergebnis nicht aussagt

- **Nichts über das Handy.** Bei 120 Simulationen bestimmt vor allem das Startgewicht den Zug, der Bewerter hat wenig Einfluss. Bei 2 600 kann er mehr helfen oder mehr schaden. **Auch ein „hilft nicht“ gilt deshalb nur für 120.**
- **Nichts zu gleicher Rechenzeit** (Stufe 2), nichts gegen fremde Gegner (Stufe 3).
- **Nicht, warum es hilft.** Direkt nach dem Zug war der heutige Bewerter ohne eigene Freiheiten fast so gut wie die Zählvorschau. Dieser Weg ist hier nicht im Vergleich.
- **GNU Go ist Maßstab, keine Wahrheit.**

**Claudes Erwartung, damit man sie hinterher prüfen kann:** ein kleiner Gewinn von ein bis zwei Punkten, gut möglich also „offen“. Bei gleicher Zeit rechne ich ohne schnellere Zählung nicht mit einem Gewinn.

## 9. Vor dem Merge zu entscheiden (Hazeberry)

Entschieden am 29.12.2026, alle drei wie vorgeschlagen (§11).

1. **120 oder 480 Simulationen?** Vorschlag: 120, wie in allen Standardmessungen und damit vergleichbar. Mit 480 hätte der Bewerter mehr Einfluss, und das Ergebnis sagte mehr über das Handy. Der Lauf würde dann aber grob dreimal so teuer.
2. **2 Punkte als Grenze für „nennenswert“?** Vorschlag: ja.
3. **1 500 Startwerte?** Vorschlag: ja. Mit 750 halbierte sich der Aufwand, sicher erkennbar wären dann aber erst rund 2,5 Punkte.

## 10. Ablauf

1. Dieses Dokument, Merge auf Hazeberrys Wort.
2. Umbau, Werkzeug, Tests, Schalter aus. Eigenes Go, eigener PR.
3. Messlauf in Actions. Eigenes Go.
4. Ergebnis als Nachtrag, Daten unter `docs/daten/punkte-bewertung/`.

## 11. Nachtrag 1 (29.12.2026): Entscheidungen und Umbau

**Entscheidungen.** Hazeberry zu §9: „Vorschläge gelten so“. Damit gelten **120 Simulationen**, **2 Punkte** als Grenze für „nennenswert“ und **1 500 Startwerte**. Danach: „Go für den Umbau als Entwurfs-PR“. Für den Messlauf und für den Engine-Vergleich
in Actions gilt das nicht.

**Umgebaut:**

| Teil | Wo |
|---|---|
| Schalter, Standard 0, kein Eintrag im Dashboard | `PARAMS.punkteBewertungAb` in `index.html` |
| Schlanke Zählung, nur der Stand | `punkteStand` in `index.html` |
| Zähler je Zug für §6 Nr. 4 und Zugzeit | `ab-harness.js`, nur wenn ein Arm den Schalter nennt |
| Spielen und zählen, Prüfung und Bericht | `auswertung/punkte-bewertung/lauf.js` und `bericht.js` |
| Messlauf, nur von Hand und nur auf `main` | `.github/workflows/punkte-bewertung.yml` |
| Tests | Schalter: `tests/punkte-bewertung.js`. Messwerkzeug, an Engine und Harness des Messstands: `tests/punkte-bewertung-messung.js`, mit echtem GNU Go `tests/punkte-bewertung-gnugo.js` |

Der Messstand ist `3e68728b` (Engine und Harness, mit Prüfsummen im Werkzeug). Mit eingeschaltetem Schalter steht hinter dem Q im Zugtext „(Punkte)“, weil die Zahl dann etwas anderes bedeutet.

**Geprüft, alles in kurzen Tests im Container, kein Messlauf:**
- **Aus heißt unverändert:** 600 Züge aus zwei Partien mit 12 Simulationen, Zug und Text samt Q wie vorher. Der Test in CI wiederholt das an 100 Zügen von der Eröffnung bis ins Endspiel.
- **Schlanke Zählung:** an 800 Brettern überall der Stand der Zählvorschau. Sie ist nur rund 15 % schneller (0,56 statt 0,66 ms). Die eigentliche Beschleunigung gehört in Stufe 2.
- **Umschalten:** nach 199 Zügen der heutige Bewerter, nach 200 der neue, mit leerem Baum. Danach wird der Baum wieder weitergeführt.
- **Keine Spuren:** Rechnet die Suche den jeweils anderen Bewerter zusätzlich aus und verwirft ihn, ändert sich kein Zug (je Richtung 48 Suchen mit 5 760 Bewertungen). Jeder Wert aus der Suche ist der Stand einer frischen Zählung derselben Stellung.
- **Eingebaute Fehler:** Acht Fehler in der Engine machen jeweils mindestens einen Test rot, und 39 Verstöße gegen §6 führen im Bericht jeweils zu KEIN URTEIL.
- **Ein ganzes Paar unter Messbedingungen**, mit fremdem Startwert und ohne GNU Go: keine Verstöße, 325 und 392 Züge, je rund 40 Sekunden. Ab Zug 201 brauchte ein Zug rund 200 ms mit Zählvorschau und 125 ms ohne. Die Schätzung aus §4 bleibt damit stehen.
- **Ein Kontrollpaar in voller Länge**, beide Seiten mit Zählvorschau, fremder Startwert: 365 Züge, beide Partien vollständig gleich.

**Festgelegt, wo §4 bis §6 es offenließen:**
1. **Kontrollpaare (§6 Nr. 5):** Zehn spielen auf beiden Seiten mit dem heutigen Bewerter, zehn auf beiden Seiten mit der Zählvorschau. So ist auch der neue Weg auf Wiederholbarkeit geprüft. Ihr Endstand wird nicht gebraucht, GNU Go zählt sie nicht.
2. **GNU Go (§6 Nr. 6):** Der Stand 0 ist bei Komi 7,5 unmöglich und gilt als gescheiterte Sitzung. Wiederholt wird genau einmal, ein gültiger Stand wird nie ersetzt.
3. **Technik:** Scheitert eine Partie technisch, fehlt sie, und das ist ein Verstoß gegen Nr. 2. Der gescheiterte Job darf identisch wiederholt werden, die Startwerte sind fest.
4. **Beschreibendes (§5):** Der Abstand bei Zug 200 kommt aus der Zählvorschau mit Komi, in den Klassen bis 10, über 10 bis 30 und über 30 Punkte. Der erste Pass zählt ab Zug 201, die Rechenzeit ebenso.

**Mit echtem GNU Go** läuft in der CI ein ganzes Paar durch das Werkzeug, ohne Verstoß gegen §6. Im Container ist GNU Go nicht installiert.

**Offen vor dem Messlauf:** Hazeberrys Go.
