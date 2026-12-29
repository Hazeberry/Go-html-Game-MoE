<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Punkte zählen in der Suche ab Zug 200 – Stufe 2 bei gleicher Suchzeit

**Überarbeiteter Entwurf vom 29.12.2026.** Die Vorschläge in §9 sind hier eingerechnet. Für Umbau, technische Vorprüfung und Hauptlauf steht die jeweilige Freigabe aus.
`punkteBewertungAb` bleibt standardmäßig 0.

## 1. Frage und bisheriger Befund

Holt die KI mit der beschleunigten Zählvorschau im Selbstspiel mehr Punkte, wenn **beide Seiten ab Zug 201 je 2 232 ms Suchbudget** bekommen?
Wir beurteilen getrennt, ob der Vorteil positiv ist und ob er die praktische Schwelle von zwei Punkten erreicht (§5).

In [Stufe 1, §12](punkte-bewertung-vorabfestlegung.md) kamen bei 120 Simulationen je Stein
+1,62 Punkte je Partie heraus (95-%-Intervall von +0,80 bis +2,41). Ein Stein ab Zug 201 kostete im Mittel 153 statt 101 ms.
Die Zeit je Stein enthält Arbeit außerhalb der Suche. Aus ihrem Verhältnis lässt sich die Zahl der Simulationen bei gleichem Suchbudget nicht zuverlässig ableiten.
Deshalb läuft die Uhr für beide Seiten. Die schnellere Zählung gehört zum geprüften Verfahren. Welchen Anteil sie allein am Ergebnis hat, bleibt offen.

**Bezug zum Handy.** Die [frühere Messung, §16.2](skalierung-heute-vorabfestlegung.md) nennt folgende Mediane für KI-Steinzüge.

| Abschnitt | Steinzüge | Suchzeit | Simulationen |
|---|---:|---:|---:|
| Ganze Partie | 228 | 1 800 ms | 2 618,5 |
| Ab Zug 81 | 188 | 2 232 ms | 2 559 |

Für den Vergleich ab Zug 201 wählen wir **2 232 ms**, weil der zweite Abschnitt die Eröffnung ausklammert. Ein eigener Handy-Median ab Zug 201 liegt in der Tabelle nicht vor.
Der Wert ist eine Näherung. Die feste Suchzeit in Node auf Actions lässt die adaptive Zeitverteilung des Handys außer Betracht.
Wie viele Simulationen dabei tatsächlich möglich sind, wird gemessen. Die Wartezeit am Gerät bleibt offen.

## 2. Was sich ändern darf

Referenz ist [`261884be`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/261884be53f901dfe4de25016cf4b7a6e6b792a6).
Beide Seiten benutzen denselben später festgeschriebenen Stand. Er darf für diese Messung nur die Zählung beschleunigen und die Messung ermöglichen.

| Merkmal | Heute | Zählvorschau |
|---|---|---|
| Parameter `punkteBewertungAb` | 0 | 200 |
| Bis einschließlich Zug 200 | `evaluateBoard` | `evaluateBoard` |
| Ab Zug 201, mit und ohne Rollout | `evaluateBoard`, Teiler 200 | wie `punkteStand` der Referenz, Teiler 21,1485 |
| Sicht und Umrechnung | eigene Farbe, tanh | eigene Farbe, ohne Komi, tanh |

1. Der beschleunigte Weg muss für dasselbe Brett exakt dieselbe Punktzahl liefern. Totsteinregel einschließlich Gleichständen, Bewertungsperspektive, Kandidaten, Netz, Rollout und Passregel bleiben erhalten.
   Keine Näherung, keine Anpassung des Teilers und keine Auswahl anhand von Partieergebnissen.
2. Vor dem Hauptlauf werden Referenz, optimierte Fassung, Harness, Auswertung und Workflow durch volle Commit-IDs und Prüfsummen festgehalten. Bei einem Wechsel des Spielstands ist vorab eine neue Entscheidung nötig.
3. Die Standardstellung des Schalters bleibt unverändert. Bei fester Simulationszahl müssen beide Einstellungen jeweils dieselben Züge, Entscheidungen und Q-Werte wie vor der Beschleunigung liefern.

### Technische Vorprüfung vor dem Hauptlauf

Die Vorprüfung in Actions braucht ein eigenes Go. Der Umbau-PR legt vorher die Test-Startwerte, die reproduzierbaren Eingaben mit Prüfsummen,
die Aufwärmphase und die Reihenfolge fest. Die Startwerte liegen außerhalb beider Bereiche aus §3 und §4. Es gibt keine Spielstärkeauswertung.
Die Vorprüfung hat zwei Teile.

**Zeitbedarf der Zählfunktion.** Vergleichsmaßstab ist `punkteStand` aus `261884be`. Die in [Stufe 1, §11](punkte-bewertung-vorabfestlegung.md) beobachteten
0,56 statt 0,66 ms betrafen den Wechsel von der vollständigen Zählvorschau zu dieser schlanken Funktion. Die hier vorgeschlagenen 10 % Zeitersparnis
gelten **zusätzlich gegenüber der schlanken Funktion**. Beide Laufzeiten werden dafür neu auf demselben Runner gemessen.

- Mindestens 1 000 künstliche Testbretter und Rollout-Enden insgesamt, darunter dichte Stellungen, tote Gruppen, Gleichstände und gedrehte und gespiegelte Bretter.
  Die Punktzahl muss auf jedem Brett übereinstimmen, die Eingabe unverändert bleiben. Zusätzlich prüft ein Test die in echten Suchen aufgerufenen Bewertungen gegen die Referenz.
- Getrennte, dauerhaft geladene Prozesse nacheinander messen. Laden und Datentransfer liegen außerhalb der Zeitmessung. Zweimal beide Fassungen zum Aufwärmen,
  dann zehn gepaarte Durchgänge über denselben Satz in derselben Reihenfolge mit monotoner Uhr. Je fünfmal beginnt abwechselnd die alte oder neue Fassung.
- Je Durchgang die Gesamtzeit neu durch die Gesamtzeit alt teilen. Der Median der zehn Quotienten (Mittel der beiden mittleren Werte) muss höchstens **0,90** sein.
  Bei einer Abweichung im Stand oder verfehlter Zeitgrenze entfällt der Hauptlauf in dieser Fassung. Keine Auswahl des günstigsten Durchgangs.

**Vollständige Suche.** Die Zeitersparnis einer Funktion sagt noch nicht, wie viele Simulationen die ganze Suche schafft. Dafür werden auf denselben späten Stellungen
drei Varianten mit je 2 232 ms Suchbudget verglichen.

| Variante | Bewerter ab Zug 201 | Zweck |
|---|---|---|
| A | heutiges `evaluateBoard` | Vergleichsseite des Hauptlaufs |
| B | bisheriges `punkteStand` | Stand vor der Beschleunigung |
| C | optimiertes `punkteStand` | Versuchsseite des Hauptlaufs |

Vorgeschlagen sind 120 vorab festgelegte Suchstellungen mit 60 je Farbe am Zug, je 40 aus den Abschnitten Zug 201–250, Zug 251–300 und ab Zug 301.
Es sind Stellungen, in denen eine Suche ansteht. Pässe ohne Suche gehören nicht in diesen Satz. Auf drei getrennten Actions-Runnern läuft jeweils der ganze Satz.
Für jede Stellung sind Brett, Zugrecht, Zuggeschichte, Ko, Gefangene, Zufallszustände und übrige Parameter für alle Varianten identisch. Jede Suche beginnt mit leerem Baum.
Die Varianten laufen pro Runner nacheinander in getrennten Prozessen. Jede der sechs Reihenfolgen kommt pro Runner 20-mal vor. Keine Auswahl nach Laufzeit, gewähltem Zug oder Q.

Je Stellung und Variante die tatsächliche Suchzeit, die Zahl der Simulationen, den Punktezähler und den Abbruchgrund speichern. Fehlende Suchen oder null Simulationen
machen die Vorprüfung ungültig. Je Runner und insgesamt die Zeitdiagnosen aus §3 sowie Median, P10 und P90 der Simulationszahlen und ihrer Quotienten ausweisen.
Dazu je Stellung auf demselben Runner die Simulationszahl von C durch die von B und durch die von A teilen. **C/B** zeigt die Wirkung der Optimierung auf die Zahl der
Simulationen, **C/A** den Unterschied zur Vergleichsseite. Für die Simulationszahlen gilt keine zusätzliche Mindestquote.

**Vor dem ersten Hauptstartwert** den Anteil im Zeitfenster und das Verhältnis der mittleren Suchzeiten für C und A nach §3 prüfen. Die 99-%-Marke bleibt beschreibend.
Die vorgeschlagene Toleranz für das Zeitverhältnis ist vorläufig. Liegt der Quotient über alle drei Runner außerhalb dieser Toleranz oder tritt ein technischer Fehler aus §3 auf, entfällt der Hauptlauf in dieser Fassung.
Eine Änderung braucht eine begründete neue Festlegung und vor dem Hauptlauf eine erneute technische Prüfung mit anderen Test-Startwerten.
Prüfprotokoll und endgültige Fairnessgrenze werden als datierter Nachtrag vor dem Hauptlauf festgeschrieben. Danach gibt es keine Anpassung anhand von Hauptpartien.

## 3. Spielplan und Zeitmessung

- 1 500 neue Startwerte von **33 000 001 bis 33 001 500**. Je Startwert zwei vollständige Partien vom leeren 19×19-Brett, einmal Zählvorschau auf Schwarz (S), einmal auf Weiß (W).
  Keine Vorgabe, Komi 7,5, Aufgabe aus, Ende nach zwei aufeinanderfolgenden Pässen, höchstens 600 Züge einschließlich Pässen. Ein Doppelpass auf Zug 600 zählt als reguläres Ende.
- 150 Teile zu je zehn aufeinanderfolgenden Startwerten. Je Paar derselbe Runner, nacheinander, je Partie ein frischer Prozess und derselbe Startwert für beide Partien.
  Bei ungeradem Startwert beginnt S, bei geradem W. Auf dem Runner läuft keine weitere eigene Partie gleichzeitig.
- Bis Zug 200 einschließlich erhält jeder gesetzte Stein genau 120 Simulationen wie in Stufe 1. Beide Partien müssen bis dahin übereinstimmen.
  Das hält die Ausgangsstellung fest. Die Eröffnung mit einem Zeitbudget ist keine Frage dieser Stufe.
- Sobald 200 Züge gespielt sind, wechseln **beide** Seiten von `mctsFixedSims=120` auf `mctsFixedSims=0` (`@200` im Harness).
  Je Farbe wird beim Wechsel der gespeicherte Baum verworfen. Brett, Ko, Gefangene, Zuggeschichte, Passfolge und Zufallsströme laufen weiter.
  Danach gilt die übliche Baumübernahme. Keine alten Bewertungen in einem neuen Baum.
- Durchgehend `aiTimeBudget=2232`, `adaptiveBudgetEnabled=0`, `resignEnabled=0`. Ab Zug 201 gilt die wirkliche Uhr der Suche, einschließlich der Zählung.
  Vor- und Nacharbeit am Zug werden getrennt erfasst. Kein nachträglicher Ausgleich und keine Umrechnung von Zeit in eine feste Simulationszahl.
- Für jeden Zug werden Farbe, Entscheidung, Koordinate, aktive Parameter, tatsächliches Budget, Simulationen, Zahl der Punktebewertungen, Q, Suchzeit und gesamte Zugzeit gespeichert.
  Bei Pässen ohne Suche sind Suchzeit, Simulationen und Q leer, die Zahl der Punktebewertungen ist 0. Das bisherige Feld `ms` im [Harness](../ab-harness.js) misst die Zugdauer.
  Die Suchzeit muss zusätzlich direkt aus den Zeitmarken der Suche stammen. Das Werkzeug protokolliert auch den Phasenwechsel und den tatsächlich verwendeten Abbruchgrund.

### Zeitkontrolle ab Zug 201

Die [Suche](../index.html) prüft die Uhr zwischen Simulationen. Eine letzte Simulation kann länger dauern. `hardDeadline` liegt bei
2 × 2 232 = 4 464 ms ab Suchbeginn. Sie wird innerhalb der Simulation abgefragt und garantiert keine exakte Obergrenze für die gemessene Zeit.

Für jeden Bewerter zählen alle Suchen ab Zug 201 in den Hauptpartien, auch in später ausgeschlossenen Paaren. Pässe ohne Suche und Kontrollpartien zählen nicht.
Keine langsame Suche entfernen. In der technischen Vorprüfung gilt dieselbe Rechnung für die Suchstellungen aus §2, getrennt von den Hauptpartien.

1. **Diagnose.** Je Bewerter den Anteil der Suchen mit 2 232 bis einschließlich 2 322 ms ausweisen (Budget plus höchstens 90 ms), dazu P99 und Maximum der Suchzeit.
   Das Erreichen des Simulationslimits gesondert markieren und im Anteil als außerhalb des Fensters zählen. Liegt der Anteil unter 99 %, wird das im Bericht vermerkt.
   **Das allein macht den Lauf nicht ungültig.**
2. **Fairness.** Je Bewerter die Summe der Suchzeiten durch die Zahl seiner Suchen teilen. Den Mittelwert der optimierten Zählvorschau durch den des heutigen Bewerters teilen.
   Vorgeschlagen ist **0,99 ≤ Quotient ≤ 1,01** vor Rundung. Der Quotient wird aus allen Suchen gemeinsam berechnet, auch bei mehreren Runnern. Für den Hauptlauf gilt die in §2 vorab bestätigte Grenze.
   Ein Verstoß ergibt „KEIN URTEIL“, auch wenn beide Seiten die 99-%-Marke erreichen.
3. **Technische Fehler.** Leere Nenner, fehlende oder unplausible Messwerte, falsche Budgets und ein Zeitabbruch vor 2 232 ms sind Verstöße.
   Nur das nachgewiesene Erreichen des Limits von 20 000 Simulationen erlaubt einen früheren Stopp. Auch solche Suchen gehen mit ihrer tatsächlichen Zeit in die Mittelwerte ein.

**Warum keine identischen Zeitpartien als Kontrolle?** Die Zahl der Simulationen hängt von der Last ab. Derselbe Startwert kann im Zeitbetrieb zu anderen Zügen führen.
Stattdessen prüfen wir das identische erste Stück jedes Paars, die wirksamen Einstellungen und Zeitmarken jeder Suche sowie die festen Kontrollpartien in §4.

## 4. Kontrollen und Schiedsrichter

Zusätzlich laufen 20 Kontrollpaare zu je zwei Wiederholungen mit den Startwerten 33 100 001 bis 33 100 020, eines in jedem der ersten 20 Teile.
Die ersten zehn spielen beidseitig mit dem heutigen Bewerter, die übrigen beidseitig mit der Zählvorschau ab Zug 201.
Hier gelten durchgehend 120 Simulationen je Stein. Beide Wiederholungen müssen in Zügen, Q, Simulationen, Punktebewertungen und Endstellung gleich sein.
Zeitwerte sind ausgenommen. Die Kontrollen gehen weder in die Zeitprüfung noch in die Spielstärke ein.

GNU Go 3.8, Stufe 1, chinesische Regeln, Komi 7,5, erhält die vollständige Zugfolge jeder Hauptpartie und zählt die Endstellung.
Jeder Zug muss angenommen werden, das Brett muss mit dem nachgespielten Brett übereinstimmen. Nur ein endlicher Endstand ungleich 0 zählt.
Bei einem Fehler genau ein Neustart mit derselben Partie, beide Protokolle bleiben erhalten. Ein gültiges Urteil wird nie ersetzt.
Die Schlusszählung des Spiels dient nur der Beschreibung, weil sie dieselbe Totsteinregel wie die Zählvorschau verwendet.

## 5. Auswertung und Entscheidung

Aus Sicht der Zählvorschau, GNU-Go-Endstand jeweils als Schwarz minus Weiß einschließlich Komi. Für einen Startwert seien s und w die Endstände in S und W.
Der Beitrag zu den Punkten ist **(s − w) / 2**, zur Siegquote **(1[s > 0] + 1[w < 0]) / 2**. Jeder gültige Startwert zählt gleich viel.
Ein Gewinn für Weiß hat in W ein negatives Vorzeichen im GNU-Go-Stand.

Wie in [Stufe 1, §5](punkte-bewertung-vorabfestlegung.md) bilden identische Bretter nach 80 Zügen auch unter Drehung und Spiegelung eine Gruppe.
Die gültigen Paare nach Startwert sortieren, die Gruppen in der Reihenfolge ihres ersten Auftretens bilden. Pro Ziehung so viele ganze Gruppen mit Zurücklegen ziehen, wie Gruppen vorhanden sind.
Über alle enthaltenen Paare einschließlich Wiederholungen mitteln. Für Punkte und Siegquote dieselben 10 000 Ziehungen mit [`statistik.js`](../auswertung/bewertung-messlatte/statistik.js),
Quellenname `punkte-bewertung-stufe2`. Zweiseitige 95-%-Intervalle aus den interpolierten Quantilen 2,5 % und 97,5 %. Entscheidungen immer vor dem Runden.

### Zwei getrennte Urteile über die Punkte je Partie

Für dasselbe 95-%-Intervall mit Untergrenze L und Obergrenze U gibt es zwei Aussagen. Die Schwelle von +2 Punkten ist eine Entscheidung über den praktischen Nutzen,
übernommen aus [Stufe 1, §5](punkte-bewertung-vorabfestlegung.md). Sie ist kein gemessener Grenzwert für das Handy.

| Frage | Bedingung | Urteil nach dem Intervall |
|---|---|---|
| Ist der Effekt positiv? | L > 0 | hilft bei gleicher Suchzeit |
| | U < 0 | schadet |
| | L ≤ 0 ≤ U | Richtung offen |
| Erreicht der Vorteil mindestens +2 Punkte? | L ≥ +2 | mindestens +2 Punkte belegt |
| | U < +2 | +2 Punkte ausgeschlossen |
| | L < +2 ≤ U | praktische Relevanz offen |

### Entscheidung über einen Vorschlag für Stufe 3

Nur wenn **alle drei Bedingungen** gleichzeitig erfüllt sind, wird Stufe 3 zur Entscheidung vorgelegt.

1. Die Untergrenze des Punkteintervalls liegt **über 0**.
2. Der Punktschätzwert liegt **bei mindestens +2 Punkten je Partie**.
3. Die Untergrenze des 95-%-Intervalls der Siegquote liegt **über 48 %**.

Für die zweite Bedingung reicht ein Schätzwert von genau +2. Ein Mindestgewinn von +2 gilt erst bei einer Intervalluntergrenze von mindestens +2 als belegt.
Beide Urteile und die Entscheidung werden getrennt berichtet. Das Ergebnis von Stufe 1 behält seine damalige Lesart.

**Künstliche Grenzfälle bei erfüllter Bedingung zur Siegquote**

| Schätzwert | 95-%-Intervall | Richtung | Mindestens +2 Punkte | Stufe 3 vorschlagen |
|---:|---|---|---|---|
| +0,4 | +0,1 bis +0,7 | hilft | ausgeschlossen | nein |
| +1,9 | +1,1 bis +2,7 | hilft | offen | nein |
| +2,0 | 0 bis +4,0 | offen | offen | nein |
| +2,0 | +1,2 bis +2,8 | hilft | offen | ja |
| +2,8 | +2,0 bis +3,6 | hilft | belegt | ja |

Wenn eine Bedingung fehlt, endet der Versuch in dieser Form. Kein Nachlegen bei knappem oder offenem Ergebnis.
Auch ein Vorschlag für Stufe 3 erteilt keine Freigabe. Der Schalter bleibt in jedem Fall aus.

**Beschreibende Angaben ohne weitere Entscheidung**

Berichtet werden Punkte und Siege je Farbe und je Abstand nach Zug 200 (wie Stufe 1 nach Zählvorschau mit Komi, bis 10, über 10 bis 30, über 30 Punkte),
Schlusszählung des Spiels, abweichende Sieger, Länge und erster Pass je Seite ab Zug 201. Je Bewerter ab Zug 201 für gesuchte Steine Mittel, Median, P10 und P90
von Suchzeit, gesamter Zugzeit und Simulationen, dazu die Zeitdiagnosen und der Fairnessquotient aus §3.
Für diese Zeitangaben dieselbe Grundgesamtheit wie bei der Zeitkontrolle verwenden, für die Spielwerte nur gültige Paare. Die tatsächlichen Simulationszahlen neben den historischen Handywert stellen. Keine Untergruppe kann das Gesamturteil ändern.

## 6. Gültigkeit vor jeder Ergebniszahl

Das Werkzeug prüft in dieser Reihenfolge und meldet Verstöße mit Teil, Startwert und gegebenenfalls Zug.

1. Wertgleichheit und Beschleunigung der Zählfunktion, Prüfung der vollständigen Suche und datierte Festlegung der Fairnessgrenze aus §2 sind dokumentiert.
   Versionen, Prüfsummen, Parameter, Teile, Startwerte und Reihenfolge entsprechen dem festgeschriebenen Plan.
   Alle 3 000 Hauptpartien und 40 Kontrollen sind genau einmal vorhanden. Ein fehlender oder doppelter Datensatz ist ein Fehler.
2. Alle Partien lassen sich legal nachspielen. Farben, Ende, Gefangene, Endbrett und Zugprotokolle stimmen. Bis einschließlich Zug 200 stimmen je Paar Zugfolge,
   Q, Simulationen und Punktebewertungen überein. Bei einem früheren Ende müssen beide Partien vollständig übereinstimmen. Die Kontrollen erfüllen §4.
3. Jeder Stein hat eine Suche mit positiver ganzzahliger Simulationszahl und endlichem Q, jeder Pass erfolgt ohne Suche. Alle Zeitangaben der Suchen sind endlich, nicht negativ und passen zur Zugdauer.
   Für jeden Stein entspricht der Punktezähler genau der Simulationszahl, wenn die Zählvorschau aktiv ist, sonst 0. Vor Zug 201 bleibt er auf beiden Seiten 0.
   Budgets, Baumwechsel und die verbindlichen Zeitregeln aus §3 sind eingehalten. Die 99-%-Marke ist kein Gültigkeitskriterium. Die Kontrollen verwenden das feste Simulationsbudget aus §4.
4. Ein Startwert fällt **als ganzes Paar** aus, wenn eine Hauptpartie vor Zug 201 endet, das Zuglimit ohne Doppelpass erreicht oder GNU Go auch beim zweiten Versuch scheitert.
   Alle Versuche und Gründe dokumentieren. Höchstens 15 verschiedene Startwerte dürfen ausfallen. Kein Ersatz. Diese Ausnahmen heilen keine anderen Fehler.
5. Mindestens zwei Gruppen bleiben übrig. Beide Intervalle und alle für die Entscheidung verwendeten Werte sind endlich und vollständig.

Jeder Verstoß ergibt **KEIN URTEIL**, technische Gründe ohne Spielstärkezahlen und einen roten Workflow. Ergebnisse erst nach vollständiger Prüfung veröffentlichen.
Bei einem Infrastrukturabbruch dürfen nur fehlende Partien vor Einsicht in Ergebnisse unter identischen Vorgaben fortgesetzt werden. Abbruch und Wiederanlauf protokollieren,
fertige Datensätze unverändert erhalten. Für ein angebrochenes Paar gilt weiterhin die Vorgabe desselben Runners. Ist das unmöglich, endet der Lauf ohne Urteil. Kein erneutes Spielen einer abgeschlossenen Zeitpartie.

## 7. Umfang und Kosten

Der Umfang übernimmt die 1 500 Paare aus Stufe 1. Bei deren Streuung von 15,9 Punkten ergäbe sich bei unabhängigen Paaren überschlägig eine halbe Intervallbreite von
1,96 × 15,9 / √1 500 ≈ 0,80 Punkten. Die Gruppierung und die Streuung unter Zeitsteuerung können das verändern. Das ist eine Planungshilfe, keine zugesicherte Genauigkeit.

Aus den rund 372 Zügen je Partie im [Bericht der Stufe 1](daten/punkte-bewertung/lauf1/bericht.md) ergeben sich rechnerisch 172 Züge ab Zug 201.
Für die Planung setzen wir für jeden davon eine Suche an. Die Rechnung umfasst nur die späten Suchen der Hauptpartien.

| Annahme | Bei 2 232 ms je Suche |
|---|---:|
| 3 000 Partien × 172 Suchen × 2,232 s / 3 600 | 319,92 Runner-Stunden |
| 150 Teile mit je 10 Paaren, je Teil 20 × 172 × 2,232 s / 60 | 127,97 Minuten je Teil |
| Zum Vergleich 20 Teile mit je 75 Paaren | 959,76 Minuten je Teil |

**Rund 320 Runner-Stunden** allein für diese Suchen entsprechen gut dem Elffachen der 28,8 Runner-Stunden für den gesamten [Lauf der Stufe 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/52512150400).
Pässe sparen Zeit. Überziehungen, Eröffnung, Netz, Kontrollen, GNU Go und Einrichtung kommen hinzu. Runner-Stunden summieren die Rechenzeit aller Jobs.
Die technische Vorprüfung läuft getrennt. Für die vollständigen Suchen aus §2 ergeben sich zusätzlich 3 Runner × 120 Stellungen × 3 Varianten × 2,232 s ≈ 40,2 Runner-Minuten ohne Aufwärmphase.

Das [Zeitlimit der Spieljobs in Stufe 1](../.github/workflows/punkte-bewertung.yml) betrug 350 Minuten. Bei diesem Limit wären 20 Teile zu groß.
Bei 150 Teilen bleibt rechnerisch Reserve. Bei 400 späten Suchen in jeder der 20 Partien eines Teils wären bereits 297,6 Minuten allein dafür zu veranschlagen.
Vor dem Lauf sind im Werkzeug-PR die Gesamtkosten, die Reserve je Job und das Ausfallrisiko zu prüfen. Die Kosten fließen in die Entscheidung über den Umfang ein (§9).
Falls der Plan zu teuer ist, muss er vor dem ersten Hauptstartwert neu festgelegt werden. Keine Zwischenanalyse und kein vorzeitiger Stopp nach Spielstand.

## 8. Umsetzung und Tests nach eigener Freigabe

- Eigener Umbau-PR mit Schalter aus. Tests an künstlichen Brettern und fremden Startwerten für beide Bewertungspfade, beide Farben, Baumwechsel, Ko, Schlagzüge,
  Pässe und das Umschalten nach genau 200 Zügen. Tests mit kontrollierter Uhr für Budgetgrenzen, Abbruch und Überziehung. Ein ganzes Testpaar mit echtem GNU Go in der CI.
- Für jede Gültigkeitsregel einen künstlichen Fehler einbauen. Unter anderem vertauschte Farben, ungleiche Budgets, Zählen auf der falschen Seite, fehlende Zeitmarken,
  falsche Gruppen sowie 15 und 16 Ausfälle prüfen. Die Zeitdiagnose muss bei weniger als 99 % im Fenster und sonst gültigen Daten ein Urteil zulassen.
  Umgekehrt muss ein unzulässiger Fairnessquotient auch bei 100 % im Fenster zum Abbruch führen. Beide Randwerte der bestätigten Toleranz sind zulässig.
- Die Beispiele aus §5, eine Intervallobergrenze von genau +2, eine Siegquotenuntergrenze von genau 48 % und Rundung über eine Schwelle prüfen.
  Bericht und Nachtrag nach Bezeichnung und Wert testen, einschließlich beider Urteile und der getrennten Entscheidung für Stufe 3.
- Technische Vorprüfung nach §2 und Hauptlauf sind getrennte Entscheidungen. Beide nur nach jeweiligem Go in Actions auf einem festgeschriebenen Stand von `main`.
  Der Hauptlauf erhält keinen automatischen Auslöser. Vor dem Start technische Nachweise, endgültige Zeitregeln und exakte Versionen als Nachtrag festhalten.
- Ergebnis als weiterer Nachtrag mit Lauf-ID, Kosten, Status und Abweichungen. Rohdaten, Prüfprotokoll und Bericht unter `docs/daten/punkte-bewertung-stufe2/lauf1/`.
  Über fremde Gegner, Aufgabe und eine Aktivierung im Spiel entscheidet diese Stufe nicht.

## 9. Vor dem Merge zu entscheiden

| Entscheidung | Vorschlag |
|---|---|
| Vergleichspunkt | 120 Simulationen bis Zug 200, danach fest 2 232 ms je Suche als Näherung für das späte Spiel |
| Zeitkontrolle | Fenster von 2 232 bis 2 322 ms und 99 % als Diagnose. Vorgeschlagener Bereich für den Fairnessquotienten von 0,99 bis 1,01 einschließlich. Vorab technisch prüfen (§2 und §3) |
| Technische Vorprüfung | mindestens 10 % weniger Zeit gegenüber dem bisherigen `punkteStand`. Vollständige Suche mit drei Varianten auf 120 Stellungen je Runner, drei Runner (§2) |
| Umfang und Kosten | 1 500 Farbpaare, 20 Kontrollpaare, 150 Teile. Rund 320 Runner-Stunden allein für die späten Suchen (§7) |
| Folge | Richtung und praktische Relevanz getrennt beurteilen. Stufe 3 nur vorschlagen, wenn die Punkteuntergrenze > 0, der Schätzwert ≥ +2 und die Siegquotenuntergrenze > 48 % sind (§5) |

Erst nach der Entscheidung werden die Vorgaben festgeschrieben. Spätere Änderungen und Gründe gehören in datierte Nachträge.
