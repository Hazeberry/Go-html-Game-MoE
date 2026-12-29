<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Punkte zählen in der Suche ab Zug 200 – Stufe 2 bei gleicher Suchzeit

**Entwurf vom 29.12.2026 zur Entscheidung vor dem Merge.** Für Umbau und Läufe steht die Freigabe aus.
`punkteBewertungAb` bleibt standardmäßig 0. Die Vorschläge in §9 sind unten bereits eingerechnet.

## 1. Frage und bisheriger Befund

Holt die KI mit der beschleunigten Zählvorschau im Selbstspiel mehr Punkte, wenn **beide Seiten ab Zug 201 je 1 800 ms Suchzeit** bekommen?

In [Stufe 1, §12](punkte-bewertung-vorabfestlegung.md) kamen bei 120 Simulationen je Stein
+1,62 Punkte je Partie heraus (95-%-Intervall von +0,80 bis +2,41). Ein Stein ab Zug 201 kostete im Mittel 153 statt 101 ms.
Die Zeit je Stein enthält Arbeit außerhalb der Suche. Aus ihrem Verhältnis lässt sich die Zahl der Simulationen bei gleichem Suchbudget nicht zuverlässig ableiten.
Deshalb läuft die Uhr für beide Seiten. Die schnellere Zählung gehört zum geprüften Verfahren. Welchen Anteil sie allein am Ergebnis hat, bleibt offen.

**Bezug zum Handy.** In [der früheren Messung, §16.2](skalierung-heute-vorabfestlegung.md) lagen die Mediane über alle 228 KI-Steinzüge bei
1 800 ms Suchzeit und 2 618,5 Simulationen. Ab Zug 81 betrug die mediane Suchzeit 2 232 ms. Wir übernehmen den ersten Zeitwert als festen Vergleichspunkt.
Die Maschine in Actions, Node und die feste Zeitverteilung unterscheiden sich vom Handy. Weder 2 600 Simulationen im Endspiel noch eine bestimmte Wartezeit am Gerät sind damit zugesichert.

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

### Nachweis der Beschleunigung vor dem Hauptlauf

Ein eigener technischer Vergleich in Actions braucht ein eigenes Go. Er verwendet ausschließlich künstliche Testbretter und Rollout-Enden von fremden Test-Startwerten.
Der Umbau-PR legt vor dem Vergleich einen reproduzierbaren Satz von mindestens 1 000 Brettern mit Prüfsumme fest, darunter dichte Stellungen, tote Gruppen,
Gleichstände und gedrehte und gespiegelte Bretter. Keine Hauptstartwerte, keine Partieergebnisse. Zusätzlich prüft ein Test die in echten Suchen aufgerufenen Bewertungen gegen die Referenz.

Beide Fassungen auf demselben Runner in getrennten, dauerhaft geladenen Prozessen nacheinander messen. Laden und Datentransfer liegen außerhalb der Zeitmessung. Zuerst zweimal beide Fassungen zum Aufwärmen, dann zehn gepaarte Durchgänge über den ganzen Satz,
abwechselnd alt zuerst und neu zuerst, je fünfmal. Identische Eingaben und Reihenfolge, Laufzeit mit monotoner Uhr, Rückgabewerte je Brett vergleichen und unveränderte Eingaben prüfen.
Der Median (Mittel der beiden mittleren Werte) der zehn Quotienten **neu / alt** muss höchstens **0,90** sein. Das ist eine vorgeschlagene Mindestbeschleunigung der Zählfunktion, keine Prognose für die ganze Suche.
Bei einer Abweichung im Stand oder verfehlter Zeitgrenze entfällt der Hauptlauf in dieser Fassung. Keine Auswahl des günstigsten Durchgangs.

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
- Durchgehend `aiTimeBudget=1800`, `adaptiveBudgetEnabled=0`, `resignEnabled=0`. Ab Zug 201 gilt die wirkliche Uhr der Suche, einschließlich der Zählung.
  Vor- und Nacharbeit am Zug werden getrennt erfasst. Kein nachträglicher Ausgleich und keine Umrechnung von Zeit in eine feste Simulationszahl.
- Für jeden Zug werden Farbe, Entscheidung, Koordinate, aktive Parameter, tatsächliches Budget, Simulationen, Zahl der Punktebewertungen, Q, Suchzeit und gesamte Zugzeit gespeichert.
  Bei Pässen ohne Suche sind Suchzeit, Simulationen und Q leer, die Zahl der Punktebewertungen ist 0. Das bisherige Feld `ms` im [Harness](../ab-harness.js) misst die Zugdauer.
  Die Suchzeit muss zusätzlich direkt aus den Zeitmarken der Suche stammen. Das Werkzeug protokolliert auch den Phasenwechsel und den tatsächlich verwendeten Abbruchgrund.

**Zeitkontrolle ab Zug 201.** Die [Suche](../index.html) prüft die Zeit zwischen Simulationen. Eine letzte Simulation darf das Budget überschreiten.
Für jede Seite getrennt müssen mindestens 99 % der Suchen im Bereich 1 800 bis einschließlich 1 890 ms liegen. Kein Zeitabbruch vor 1 800 ms.
Ein Erreichen des Limits von 20 000 Simulationen wird gesondert markiert und zählt immer außerhalb des Bereichs. Es ist der einzige zulässige frühere Stopp der Suche.
Der Quotient der mittleren Suchzeiten (Zählvorschau / heute) muss in [0,99, 1,01] liegen. Nenner sind alle Suchen der jeweiligen Seite in allen Hauptpartien,
auch in später ausgeschlossenen Paaren. Es werden keine langsamen Züge entfernt. Bei leerem Nenner oder einer Verletzung gilt §6.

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
Über alle enthaltenen Paare einschließlich Wiederholungen mitteln. Für beide Fragen dieselben 10 000 Ziehungen mit [`statistik.js`](../auswertung/bewertung-messlatte/statistik.js),
Quellenname `punkte-bewertung-stufe2`. Zweiseitige 95-%-Intervalle aus den interpolierten Quantilen 2,5 % und 97,5 %. Entscheidungen immer vor dem Runden.

| Intervall der Punkte je Partie | Lesart |
|---|---|
| Untergrenze > 0 | hilft bei gleicher Suchzeit |
| Obergrenze < 0 | schadet |
| enthält 0 und Obergrenze < +2 | hilft nicht nennenswert |
| enthält 0 und Obergrenze ≥ +2 | offen |

**Sicherheit bei den Siegen** ist erfüllt, wenn die Untergrenze der Siegquote strikt über 48 % liegt.
Nur „hilft bei gleicher Suchzeit“ **und** erfüllte Sicherheit führen zu einem Vorschlag für Stufe 3. Sonst endet der Versuch in dieser Form.
Kein Nachlegen bei knappem oder offenem Ergebnis. Der Schalter bleibt in jedem Fall aus.

Die 2 Punkte dienen wie in Stufe 1 zur Einordnung eines Intervalls, das 0 enthält. Auch bei positivem Ergebnis wird ausdrücklich berichtet,
ob das Intervall vollständig unter 2 liegt, 2 einschließt oder vollständig darüber liegt. Ein gesicherter positiver Effekt kann praktisch klein sein.

**Beschreibende Angaben ohne weitere Entscheidung**

Berichtet werden Punkte und Siege je Farbe und je Abstand nach Zug 200 (wie Stufe 1 nach Zählvorschau mit Komi, bis 10, über 10 bis 30, über 30 Punkte),
Schlusszählung des Spiels, abweichende Sieger, Länge und erster Pass je Seite ab Zug 201. Je Bewerter ab Zug 201 für gesuchte Steine Mittel, Median, P10 und P90
von Suchzeit, gesamter Zugzeit und Simulationen sowie Anteil am Simulationslimit, Zeitüberschreitungen und Verhältnis der mittleren Suchzeiten.
Für diese Zeitangaben dieselbe Grundgesamtheit wie bei der Zeitkontrolle verwenden, für die Spielwerte nur gültige Paare. Die tatsächlichen Simulationszahlen neben den historischen Handywert stellen. Keine Untergruppe kann das Gesamturteil ändern.

## 6. Gültigkeit vor jeder Ergebniszahl

Das Werkzeug prüft in dieser Reihenfolge und meldet Verstöße mit Teil, Startwert und gegebenenfalls Zug.

1. Beschleunigung und Gleichheit aus §2 sind belegt. Versionen, Prüfsummen, Parameter, Teile, Startwerte und Reihenfolge entsprechen dem festgeschriebenen Plan.
   Alle 3 000 Hauptpartien und 40 Kontrollen sind genau einmal vorhanden. Ein fehlender oder doppelter Datensatz ist ein Fehler.
2. Alle Partien lassen sich legal nachspielen. Farben, Ende, Gefangene, Endbrett und Zugprotokolle stimmen. Bis einschließlich Zug 200 stimmen je Paar Zugfolge,
   Q, Simulationen und Punktebewertungen überein. Bei einem früheren Ende müssen beide Partien vollständig übereinstimmen. Die Kontrollen erfüllen §4.
3. Jeder Stein hat eine Suche mit positiver ganzzahliger Simulationszahl und endlichem Q, jeder Pass erfolgt ohne Suche. Alle Zeitangaben der Suchen sind endlich, nicht negativ und passen zur Zugdauer.
   Für jeden Stein entspricht der Punktezähler genau der Simulationszahl, wenn die Zählvorschau aktiv ist, sonst 0. Vor Zug 201 bleibt er auf beiden Seiten 0.
   Budgets, Baumwechsel und Zeitkontrolle erfüllen §3. Die Kontrollen verwenden das feste Budget aus §4.
4. Ein Startwert fällt **als ganzes Paar** aus, wenn eine Hauptpartie vor Zug 201 endet, das Zuglimit ohne Doppelpass erreicht oder GNU Go auch beim zweiten Versuch scheitert.
   Alle Versuche und Gründe dokumentieren. Höchstens 15 verschiedene Startwerte dürfen ausfallen. Kein Ersatz. Diese Ausnahmen heilen keine anderen Fehler.
5. Mindestens zwei Gruppen bleiben übrig. Beide Intervalle und alle für die Entscheidung verwendeten Werte sind endlich und vollständig.

Jeder Verstoß ergibt **KEIN URTEIL**, technische Gründe ohne Spielstärkezahlen und einen roten Workflow. Ergebnisse erst nach vollständiger Prüfung veröffentlichen.
Bei einem Infrastrukturabbruch dürfen nur fehlende Partien vor Einsicht in Ergebnisse unter identischen Vorgaben fortgesetzt werden. Abbruch und Wiederanlauf protokollieren,
fertige Datensätze unverändert erhalten. Für ein angebrochenes Paar gilt weiterhin die Vorgabe desselben Runners. Ist das unmöglich, endet der Lauf ohne Urteil. Kein erneutes Spielen einer abgeschlossenen Zeitpartie.

## 7. Umfang und Kosten

Der Umfang übernimmt die 1 500 Paare aus Stufe 1. Bei deren Streuung von 15,9 Punkten ergäbe sich bei unabhängigen Paaren überschlägig eine halbe Intervallbreite von
1,96 × 15,9 / √1 500 ≈ 0,80 Punkten. Die Gruppierung und die Streuung unter Zeitsteuerung können das verändern. Das ist eine Planungshilfe, keine zugesicherte Genauigkeit.

Bei rund 372 Zügen je Partie wie in Stufe 1 und rechnerisch 172 Suchen ab Zug 201 kosten allein diese Suchen etwa
3 000 × 172 × 1,8 s / 3 600 ≈ **258 Runner-Stunden**. Pässe sparen Zeit. Eröffnung, Netz, Kontrollen, Schiedsrichter und Einrichtung kommen hinzu.
Je Teil wären das im Mittel etwa 103 Minuten reine späte Suche. Vor dem Lauf sind Kosten, Jobgrenzen und Ausfallrisiko im Werkzeug-PR zu prüfen.
Falls der Umfang zu teuer ist, muss vor dem ersten Hauptstartwert neu festgelegt werden. Keine Zwischenanalyse und kein vorzeitiger Stopp nach Spielstand.

## 8. Umsetzung und Tests nach eigener Freigabe

- Eigener Umbau-PR mit Schalter aus. Tests an künstlichen Brettern und fremden Startwerten für beide Bewertungspfade, beide Farben, Baumwechsel, Ko, Schlagzüge,
  Pässe und das Umschalten nach genau 200 Zügen. Tests mit kontrollierter Uhr für Budgetgrenzen, Abbruch und Überziehung. Ein ganzes Testpaar mit echtem GNU Go in der CI.
- Für jede Gültigkeitsregel einen künstlichen Fehler einbauen. Insbesondere vertauschte Farben, ungleiche Budgets, Zählen auf der falschen Seite, fehlende Zeitmarken,
  falsche Gruppen, 15 und 16 Ausfälle und die Grenzen 0, +2 und 48 % prüfen. Bericht und Nachtrag nach Bezeichnung und Wert testen.
- Technischer Vergleich nach §2 und Hauptlauf sind getrennte Entscheidungen. Beide nur nach jeweiligem Go in Actions auf einem festgeschriebenen Stand von `main`.
  Der Hauptlauf erhält keinen automatischen Auslöser. Vor dem Start technische Nachweise und exakte Versionen als Nachtrag festhalten.
- Ergebnis als weiterer Nachtrag mit Lauf-ID, Kosten, Status und Abweichungen. Rohdaten, Prüfprotokoll und Bericht unter `docs/daten/punkte-bewertung-stufe2/lauf1/`.
  Über fremde Gegner, Aufgabe und eine Aktivierung im Spiel entscheidet diese Stufe nicht.

## 9. Vor dem Merge zu entscheiden

| Entscheidung | Vorschlag |
|---|---|
| Vergleichspunkt | 120 Simulationen bis Zug 200, danach fest 1 800 ms je Suche. Zeitprüfung gemäß §3 |
| Mindestbeschleunigung | mindestens 10 % weniger Zeit für die Zählfunktion im gepaarten Vergleich aus §2 |
| Umfang | 1 500 Farbpaare und 20 Kontrollpaare, Kosten gemäß §7 |
| Folge | Entscheidungsregel aus Stufe 1 einschließlich der Rolle der 2 Punkte beibehalten |

Erst nach der Entscheidung werden die Vorgaben festgeschrieben. Spätere Änderungen und Gründe gehören in datierte Nachträge.
