<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Punkte zählen in der Suche ab Zug 200 – Stufe 2 bei gleicher Suchzeit

**Entwurf vom 30.12.2026.** §9 fasst die Festlegungen und die noch ausstehenden Freigaben zusammen.
`punkteBewertungAb` bleibt standardmäßig 0.

## 1. Frage und bisheriger Befund

Holt die KI mit der beschleunigten Zählvorschau im Selbstspiel mehr Punkte, wenn **beide Seiten ab Zug 201 dasselbe Zeitbudget T pro Suche** erhalten?
Die Zahl der Simulationen darf sich unterscheiden. Für die Entscheidung zählen Punktegewinn und Siegquote (§5).

In [Stufe 1, §12](punkte-bewertung-vorabfestlegung.md) kamen bei 120 Simulationen je Stein
+1,62 Punkte je Partie heraus (95-%-Intervall von +0,80 bis +2,41). Ein Stein ab Zug 201 kostete im Mittel 153 statt 101 ms.
Die Zeit je Stein enthält Arbeit außerhalb der Suche. Aus ihrem Verhältnis lässt sich die Zahl der Simulationen bei gleichem Suchbudget nicht zuverlässig ableiten.
Deshalb läuft die Uhr für beide Seiten. Die schnellere Zählung gehört zum geprüften Verfahren. Welchen Anteil sie allein am Ergebnis hat, bleibt offen.

**Bezug zum Handy.** Die [frühere Messung, §16.2](skalierung-heute-vorabfestlegung.md) nennt folgende Mediane für KI-Steinzüge.

| Abschnitt | Steinzüge | Suchzeit | Simulationen |
|---|---:|---:|---:|
| Ganze Partie | 228 | 1 800 ms | 2 618,5 |
| Ab Zug 81 | 188 | 2 232 ms | 2 559 |

Für den bisherigen Bewerter streben wir auf Actions **2 559 Simulationen im Median** an. Die 2 232 ms sind der Startwert der Kalibrierung (§2).
Der Median ab Zug 81 ist ein Näherungswert. Ein eigener Handy-Median ab Zug 201 liegt in der Tabelle nicht vor.
Die Kalibrierung gleicht den Suchumfang der Referenz näherungsweise an. Sie bildet weder die adaptive Zeitverteilung noch die Wartezeit am Gerät nach.
Wir berichten, wie viele Simulationen beide Seiten im Hauptlauf tatsächlich schaffen.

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
Die Vorprüfung umfasst die Zählfunktion, die Kalibrierung und den Vergleich vollständiger Suchen.

**Zeitbedarf der Zählfunktion.** Vergleichsmaßstab ist `punkteStand` aus `261884be`. Die in [Stufe 1, §11](punkte-bewertung-vorabfestlegung.md) beobachteten
0,56 statt 0,66 ms betrafen den Wechsel von der vollständigen Zählvorschau zu dieser schlanken Funktion. Jetzt messen wir das bisherige und das optimierte `punkteStand` auf demselben Runner.

- Mindestens 1 000 künstliche Testbretter und Rollout-Enden insgesamt, darunter dichte Stellungen, tote Gruppen, Gleichstände und gedrehte und gespiegelte Bretter.
  Die Punktzahl muss auf jedem Brett übereinstimmen, die Eingabe unverändert bleiben. Zusätzlich prüft ein Test die in echten Suchen aufgerufenen Bewertungen gegen die Referenz.
- Getrennte, dauerhaft geladene Prozesse nacheinander messen. Laden und Datentransfer liegen außerhalb der Zeitmessung. Zweimal beide Fassungen zum Aufwärmen,
  dann zehn gepaarte Durchgänge über denselben Satz in derselben Reihenfolge mit monotoner Uhr. Je fünfmal beginnt abwechselnd die alte oder neue Fassung.
- Je Durchgang die Gesamtzeit neu durch die Gesamtzeit alt teilen. Den Median der zehn Quotienten (Mittel der beiden mittleren Werte)
  und die Zeitersparnis in Prozent als 100 × (1 − Median) berichten. Keine Auswahl des günstigsten Durchgangs.
  Eine abweichende Punktzahl oder veränderte Eingabe verhindert den Hauptlauf. Für die Geschwindigkeit gibt es keine Mindestanforderung.

**Vollständige Suchen.** Wir kalibrieren ausschließlich mit A. Anschließend vergleichen wir alle drei Varianten mit demselben T.

| Variante | Bewerter ab Zug 201 | Zweck |
|---|---|---|
| A | heutiges `evaluateBoard` | Vergleichsseite des Hauptlaufs |
| B | bisheriges `punkteStand` | Stand vor der Beschleunigung |
| C | optimiertes `punkteStand` | Versuchsseite des Hauptlaufs |

**Stichprobe.** Vorab 120 Suchstellungen festlegen, je 40 aus Zug 201–250, Zug 251–300 und ab Zug 301, pro Abschnitt 20 je Farbe am Zug.
Pässe ohne Suche bleiben außen vor. Keine Auswahl nach Laufzeit, gewähltem Zug oder Q. Auf drei getrennten Actions-Runnern derselben Klasse wie im
Hauptlauf läuft jeweils der ganze Satz. Runnerklasse, CPU, Node-Version, Stand, Eingaben und Reihenfolge protokollieren.
Für jede Stellung sind Brett, Zugrecht, Zuggeschichte, Ko, Gefangene, Zufallszustände und übrige Parameter für alle Durchgänge identisch.
Jede Suche beginnt mit leerem Baum. Je Durchgang und Variante zählen nach dem Aufwärmen drei Messungen pro Stellung, eine je Runner.

**Kalibrierung und Bestätigung.** Die Toleranz von ±5 % ist eine Planungsvorgabe für die Annäherung an das Handy. Sie gilt nur für die Referenz in der Vorprüfung.

1. Auf jedem Runner A mit 2 232 ms über den Satz laufen lassen. M ist der Median aller 360 Simulationszahlen (Mittel der sortierten Werte 180 und 181).
   Alle Einzelmessungen und die Mediane je Runner aufheben. Fehlende oder fehlerhafte Messungen nach §3 sowie null Simulationen stoppen die Vorprüfung.
2. Ein gemeinsames Budget in Millisekunden berechnen, **T = 2 232 × 2 559 / M**, auf die nächste ganze Millisekunde runden, bei Gleichstand aufrunden.
   Das ist eine erste lineare Schätzung. Kein eigenes Budget je Runner, Farbe oder Variante.
3. In einem neuen Durchgang A, B und C mit T auf drei Runnern derselben Klasse messen. Die Varianten laufen je Runner nacheinander in getrennten Prozessen.
   Jede der sechs Reihenfolgen kommt pro Runner 20-mal vor. Die Messungen aus Schritt 1 gehen weder in diesen Vergleich noch in die Fairnessprüfung ein.
4. Der neue Median aller 360 A-Messungen muss vor Rundung höchstens 5 % von 2 559 abweichen. Bei Verfehlung keine Auswahl eines günstigeren Durchgangs
   und kein Hauptlauf. Eine geänderte Kalibrierung erfordert eine neue Vorabfestlegung und Vorprüfung. Die Werte von B und C beeinflussen T nicht.

**Auswertung des Vergleichs.** Je Stellung und Variante die tatsächliche Suchzeit, die Zahl der Simulationen, den Punktezähler und den Abbruchgrund speichern. Fehlende Suchen oder null Simulationen
machen die Vorprüfung ungültig. Je Runner und insgesamt die Zeitdiagnosen aus §3 sowie Median, P10 und P90 der Simulationszahlen und ihrer Quotienten ausweisen.
Dazu je Stellung auf demselben Runner die Simulationszahl von C durch die von B und durch die von A teilen. **C/B** zeigt die Wirkung der Optimierung auf die Zahl der
Simulationen, **C/A** den Unterschied zur Vergleichsseite. Für C/B und C/A gilt keine Mindestquote.

**Vor dem ersten Hauptstartwert** den Anteil im Zeitfenster und das Verhältnis der mittleren Suchzeiten für C und A nach §3 prüfen. Die 99-%-Marke bleibt beschreibend.
Die vorgeschlagene Toleranz für das Zeitverhältnis ist vorläufig. Liegt der Quotient über alle drei Runner außerhalb dieser Toleranz oder tritt ein technischer Fehler aus §3 auf, entfällt der Hauptlauf in dieser Fassung.
Eine Änderung braucht eine begründete neue Festlegung und vor dem Hauptlauf eine erneute technische Prüfung mit anderen Test-Startwerten.
Vor dem Hauptlauf halten wir Prüfprotokoll, M, bestätigten Median, T, Runnerklasse, endgültige Fairnessgrenze und aktualisierte Kosten (§7) in einem datierten Nachtrag fest.
Danach bleiben diese Vorgaben auch bei Wiederanläufen unverändert.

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
- Durchgehend `aiTimeBudget=T` (T in ms aus §2), `adaptiveBudgetEnabled=0`, `resignEnabled=0`. Ab Zug 201 gilt die wirkliche Uhr der Suche, einschließlich der Zählung.
  Vor- und Nacharbeit am Zug werden getrennt erfasst. Kein nachträglicher Ausgleich und keine Umrechnung von Zeit in eine feste Simulationszahl.
- Für jeden Zug werden Farbe, Entscheidung, Koordinate, aktive Parameter, tatsächliches Budget, Simulationen, Zahl der Punktebewertungen, Q, Suchzeit und gesamte Zugzeit gespeichert.
  Bei Pässen ohne Suche sind Suchzeit, Simulationen und Q leer, die Zahl der Punktebewertungen ist 0. Das bisherige Feld `ms` im [Harness](../ab-harness.js) misst die Zugdauer.
  Die Suchzeit ist exakt `_zeit.simEnd - _zeit.simStart` in ms. Beide Zeitmarken unverändert mitprotokollieren.
  Wie die Abbruchprüfung verwendet die Suche `Date.now()` und für die Frist denselben Startwert `_simStart`.
  Keine zweite Uhr um den Aufruf, keine Rundung und kein Toleranzabzug. Das Werkzeug protokolliert auch den Phasenwechsel und den tatsächlich verwendeten Abbruchgrund.

### Zeitkontrolle ab Zug 201

Die [Suche](../index.html) prüft die Uhr zwischen Simulationen. Eine letzte Simulation kann länger dauern. `hardDeadline` liegt bei
2 × T ms ab Suchbeginn. Sie wird innerhalb der Simulation abgefragt und garantiert keine exakte Obergrenze für die gemessene Zeit.

Für jeden Bewerter zählen alle Suchen ab Zug 201 aus den vollständig gesicherten Hauptpaaren, auch bei späterem fachlichem Ausschluss nach §6.
Pässe ohne Suche, Kontrollpartien und verworfene Infrastrukturversuche (§6) zählen nicht.
Keine langsame Suche entfernen. In der Vorprüfung gelten die technischen Prüfungen mit dem jeweiligen Durchgangsbudget.
Zeitdiagnose und Fairnessquotient werden für den Vergleich mit T getrennt vom Hauptlauf berechnet.

1. **Diagnose.** Je Bewerter den Anteil der Suchen von T bis einschließlich T + 90 ms ausweisen (Budget plus höchstens 90 ms), dazu P99 und Maximum der Suchzeit.
   Das Erreichen des Simulationslimits gesondert markieren und im Anteil als außerhalb des Fensters zählen. Liegt der Anteil unter 99 %, wird das im Bericht vermerkt.
   **Das allein macht den Lauf nicht ungültig.**
2. **Fairness.** Je Bewerter die Summe der Suchzeiten durch die Zahl seiner Suchen teilen. Den Mittelwert der optimierten Zählvorschau durch den des heutigen Bewerters teilen.
   Vorgeschlagen ist **0,99 ≤ Quotient ≤ 1,01** vor Rundung. Der Quotient wird aus allen Suchen gemeinsam berechnet, auch bei mehreren Runnern. Für den Hauptlauf gilt die in §2 vorab bestätigte Grenze.
   Ein Verstoß ergibt „KEIN URTEIL“, auch wenn beide Seiten die 99-%-Marke erreichen.
3. **Technische Fehler.** Leere Nenner, fehlende oder unplausible Messwerte, falsche Budgets und ein Zeitabbruch vor Ablauf des jeweiligen Budgets sind Verstöße.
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

### Richtung und beschreibender Vergleich mit +2 Punkten

L und U sind die Grenzen des 95-%-Intervalls für den mittleren Punktegewinn. Die Marke von +2 Punkten aus [Stufe 1, §5](punkte-bewertung-vorabfestlegung.md)
diente dazu, den zusätzlichen Rechenaufwand zu rechtfertigen. Bei gleichem Zeitbudget kostet aufwendigeres Zählen bereits Simulationen.
Deshalb berichten wir den Schätzwert und die Lage des Intervalls zu +2 nur zur Einordnung der Größenordnung. Die Bewertung von Stufe 1 bleibt unverändert.

| Frage | Bedingung | Urteil nach dem Intervall |
|---|---|---|
| Ist der Effekt positiv? | L > 0 | hilft bei gleicher Suchzeit |
| | U < 0 | schadet |
| | L ≤ 0 ≤ U | Richtung offen |
| Erreicht der Vorteil mindestens +2 Punkte? | L ≥ +2 | mindestens +2 Punkte belegt |
| | U < +2 | +2 Punkte ausgeschlossen |
| | L < +2 ≤ U | praktische Relevanz offen |

### Entscheidung über einen Vorschlag für Stufe 3

Bei einem **gültigen Lauf nach §6** schlagen wir Stufe 3 genau dann vor, wenn vor Rundung **beide** Bedingungen erfüllt sind.

1. Die Untergrenze des zweiseitigen 95-%-Intervalls für den mittleren Punktegewinn liegt **über 0**.
2. Die Untergrenze des zweiseitigen 95-%-Intervalls der Siegquote liegt **über 48 %**.

Weder der Punktschätzwert noch der Vergleich mit +2 ist eine weitere Bedingung. Die Siegquotengrenze sichert gegen ein Absinken auf 48 % oder weniger ab.
Sie belegt für sich genommen keine Siegquote über 50 %.

**Künstliche Grenzfälle bei gültigem Lauf**

| Schätzwert | 95-%-Punkteintervall | Untergrenze Siegquote | Richtung | Mindestens +2 Punkte (nur Bericht) | Stufe 3 vorschlagen |
|---:|---|---:|---|---|---|
| +0,4 | +0,1 bis +0,7 | 49 % | hilft | ausgeschlossen | ja |
| +1,9 | +1,1 bis +2,7 | 49 % | hilft | offen | ja |
| +2,0 | 0 bis +4,0 | 49 % | offen | offen | nein |
| +2,0 | +1,2 bis +2,8 | 48 % | hilft | offen | nein |
| +2,8 | +2,0 bis +3,6 | 48,01 % | hilft | belegt | ja |

Wenn eine Bedingung fehlt, endet der Versuch in dieser Form. Kein Nachlegen bei knappem oder offenem Ergebnis.
Auch ein Vorschlag für Stufe 3 erteilt keine Freigabe. Der Schalter bleibt in jedem Fall aus.

**Beschreibende Angaben ohne weitere Entscheidung**

Berichtet werden Punkte und Siege je Farbe und je Abstand nach Zug 200 (wie Stufe 1 nach Zählvorschau mit Komi, bis 10, über 10 bis 30, über 30 Punkte),
Schlusszählung des Spiels, abweichende Sieger, Länge und erster Pass je Seite ab Zug 201. Je Bewerter ab Zug 201 für gesuchte Steine Mittel, Median, P10 und P90
von Suchzeit, gesamter Zugzeit und Simulationen, dazu die Zeitdiagnosen und der Fairnessquotient aus §3.
Für diese Zeitangaben dieselbe Grundgesamtheit wie bei der Zeitkontrolle verwenden, für die Spielwerte nur gültige Paare. Die tatsächlichen Simulationszahlen neben den historischen Handywert stellen. Keine Untergruppe kann das Gesamturteil ändern.

## 6. Gültigkeit vor jeder Ergebniszahl

### Infrastrukturabbruch vor der Auswertung

Die Sicherungseinheit ist ein vollständiges Haupt- oder Kontrollpaar. Protokolle trennen den technischen Status von den Spielergebnissen.
Bis alle Wiederanläufe abgeschlossen sind, zeigen Logs und Statusberichte nur technische Angaben. Die Entscheidung über einen Neustart erfolgt ausschließlich anhand der technischen Nachweise, bevor jemand Spielergebnisse einsehen darf.

1. Vor dem ersten Zug Teil, Paar-ID (Art und Startwert), Versuch, Lauf- und Job-ID, Runner und Planprüfsumme dauerhaft außerhalb des Runners registrieren.
   Nach jedem Paar beide Partien gemeinsam mit Prüfsumme und Abschlussmarke dauerhaft sichern, bevor das nächste Paar beginnt.
   Die Zuordnung von Paar und Versuch muss auch nach Verlust des Runners prüfbar sein.
2. Nur ein durch Actions belegter Infrastrukturfehler (etwa Verlust des Runners oder Ausfall des Dienstes) erlaubt einen Wiederanlauf vor Ergebniseinsicht.
   Zeitpunkt, Grund, Beleg und Status jedes betroffenen Paars festhalten. Ein fehlender Datensatz allein genügt nicht.
   Zeitüberschreitung des Jobs, manueller Abbruch, Programmfehler, falsche Parameter, Zeitverstöße und fachliche Ausfälle sind keine Infrastrukturgründe.
3. Vollständig gesicherte Paare bleiben unverändert. Ist nur die Schlusszählung offen, gilt §4 ohne erneute Partie. Fehlt nur die Bestätigung, zuerst anhand des gespeicherten Paars und seiner Prüfsumme klären, ob es vollständig ist.
   Bei unklarem Status kein erneutes Spiel. Noch nicht begonnene Paare laufen regulär nach Plan.
4. Bei einem nachweislich angebrochenen, unvollständigen Paar den gesamten Versuch als verworfen protokollieren, auch wenn bereits eine Partie beendet war.
   Beide Partien auf **einem neuen gemeinsamen Runner** von vorn spielen, mit identischem Startwert, Ausgangsbrett, Farben, Reihenfolge, Stand, Runnerklasse und Budget.
   Jeder neue Versuch verweist auf den verworfenen Vorgänger und erhält eine eigene ID. Keine Übernahme einer einzelnen Partie. Verworfene Versuche bleiben im technischen Protokoll und in der Kostenrechnung, außerhalb aller Zeit- und Spielstärkestatistiken.
5. Höchstens **zwei Wiederholungen je Paar** nach dem ersten Versuch. Das lässt einen zweiten Runnerverlust zu und begrenzt den Zusatzaufwand.
   Bei erneuter Unterbrechung des dritten Versuchs, Ergebniseinsicht vor einem Neustart, ungeklärter Vollständigkeit oder konkurrierenden Abschlüssen gilt „KEIN URTEIL“.
   Es gibt keine Auswahl zwischen vollständigen Versuchen. Die separate Wiederholung der Schlusszählung in §4 bleibt unberührt.

### Prüfung des vollständigen Laufs

Das Werkzeug prüft in dieser Reihenfolge und meldet Verstöße mit Teil, Startwert und gegebenenfalls Zug.

1. Wertgleichheit der Zählung, Laufzeitbericht, Kalibrierung, Prüfung der vollständigen Suche und datierte Festlegung von T und Fairnessgrenze aus §2 sind dokumentiert.
   Versionen, Prüfsummen, Parameter, Teile, Startwerte und Reihenfolge entsprechen dem festgeschriebenen Plan.
   Das Versuchsprotokoll ist lückenlos. Für jede Paar-ID liegt genau ein vollständiger Abschluss vor, insgesamt 3 000 Hauptpartien und 40 Kontrollpartien.
   Fehlende oder doppelte Abschlüsse sind Fehler.
2. Alle Partien lassen sich legal nachspielen. Farben, Ende, Gefangene, Endbrett und Zugprotokolle stimmen. Bis einschließlich Zug 200 stimmen je Paar Zugfolge,
   Q, Simulationen und Punktebewertungen überein. Bei einem früheren Ende müssen beide Partien vollständig übereinstimmen. Die Kontrollen erfüllen §4.
3. Jeder Stein hat eine Suche mit positiver ganzzahliger Simulationszahl und endlichem Q, jeder Pass erfolgt ohne Suche. Alle Zeitangaben der Suchen sind endlich, nicht negativ und passen zur Zugdauer.
   Für jeden Stein entspricht der Punktezähler genau der Simulationszahl, wenn die Zählvorschau aktiv ist, sonst 0. Vor Zug 201 bleibt er auf beiden Seiten 0.
   Budgets, Baumwechsel und die verbindlichen Zeitregeln aus §3 sind eingehalten. Die 99-%-Marke ist kein Gültigkeitskriterium. Die Kontrollen verwenden das feste Simulationsbudget aus §4.
4. Ein Startwert fällt **als ganzes Paar** aus, wenn eine Hauptpartie vor Zug 201 endet, das Zuglimit ohne Doppelpass erreicht oder GNU Go auch beim zweiten Versuch scheitert.
   Alle Versuche und Gründe dokumentieren. Höchstens 15 verschiedene Startwerte dürfen ausfallen. Kein Ersatz. Infrastrukturwiederholungen mit demselben Startwert sind keine solchen Ausfälle. Diese Ausnahmen heilen keine anderen Fehler.
5. Mindestens zwei Gruppen bleiben übrig. Beide Intervalle und alle für die Entscheidung verwendeten Werte sind endlich und vollständig.

Jeder Verstoß ergibt **KEIN URTEIL**, technische Gründe ohne Spielstärkezahlen und einen roten Workflow. Ergebnisse erst nach vollständiger Prüfung veröffentlichen.

## 7. Umfang und Kosten

Der Umfang übernimmt die 1 500 Paare aus Stufe 1. Bei deren Streuung von 15,9 Punkten ergäbe sich bei unabhängigen Paaren überschlägig eine halbe Intervallbreite von
1,96 × 15,9 / √1 500 ≈ 0,80 Punkten. Die Gruppierung und die Streuung unter Zeitsteuerung können das verändern. Das ist eine Planungshilfe, keine zugesicherte Genauigkeit.

**Suchzahl.** In den [Rohdaten der Stufe 1](daten/punkte-bewertung/lauf1/partien.jsonl.gz) zählen wir nur die 3 000 Hauptpartien (S und W).
Ab Zug 201 enthalten die Felder `sims` insgesamt 516 244 Einträge, davon 75 897 Pässe mit `null` und **440 347 Suchen** mit je 120 Simulationen.
Das sind 146,78 Suchen je Partie. Wir verwenden die ungerundete Gesamtsumme zur Planung. Die Partielängen und die Zahl der Pässe können sich in Stufe 2 ändern.

**Späte Suchen der Hauptpartien.** Für T in Millisekunden gilt H = 440 347 × T / 3 600 000 Runner-Stunden.
Die erste Spalte mit Zeiten zeigt den historischen Handywert, die zweite eine Schätzung aus einer kleinen Containerprobe.
Beides sind Rechenbeispiele. Nach §2 mit dem bestätigten T neu rechnen.

| Größe | 2 232 ms | 1 400 ms |
|---|---:|---:|
| Summe H | 273,02 h | 171,25 h |
| Mittlerer Teil mit zehn Paaren (60 × H / 150) | 109,21 min | 68,50 min |
| Rechnerische Untergrenze bei 20 freien Runnern (H / 20) | 13,65 h | 8,56 h |
| Bei gleich langen Teilen in acht Wellen (8 × H / 150) | 14,56 h | 9,13 h |
| Teil mit 400 späten Suchen in jeder seiner 20 Partien | 297,60 min | 186,67 min |

Die Untergrenze gilt für die angenommene Suchzahl und volle Auslastung. Bei 150 gleich langen Jobs laufen sieben Wellen zu 20 und eine zu zehn Jobs.
Wenn alle Plätze belegt sind, kann die übrige CI warten. Vor dem Start verfügbare Plätze, Wartezeiten und gegebenenfalls eine niedrigere Parallelität einplanen.

**Zusätzlicher Aufwand.** Im Nachtrag folgende Posten getrennt ausweisen und zur Gesamtplanung ergänzen.

- Kalibrierung mit A bei 2 232 ms für 3 × 120 Suchen, rund 13,39 Runner-Minuten.
- Vergleich A/B/C mit 3 × 120 × 3 Suchen, also 1 080 × T / 60 000 Runner-Minuten (40,18 bzw. 25,20).
  Dazu Test der Zählfunktion, Aufwärmen und Einrichtung der Vorprüfung.
- Einrichtung und Sicherung je Job, Eröffnungen, Vor- und Nacharbeit am Zug, Überziehungen, 40 Kontrollpartien, GNU Go und Auswertung.
- Infrastrukturabbrüche mit verbrauchter Zeit und Wiederanläufen. Ein zusätzliches vollständiges Paar kostet im Mittel allein für späte Suchen
  60 × H / 1 500 Minuten (10,92 bzw. 6,85). Im Abschlussbericht die tatsächlichen Zeiten aller Versuche genau einmal zählen.

Vor dem Hauptlauf die Reserve je Job einschließlich Zusatzaufwand prüfen. Als Vergleich dient das [Zeitlimit von 350 Minuten aus Stufe 1](../.github/workflows/punkte-bewertung.yml).
Falls Umfang, Kosten oder Zeitlimit nicht tragbar sind, vor dem ersten Hauptstartwert neu entscheiden. Keine Zwischenanalyse und kein vorzeitiger Stopp nach Spielstand.

## 8. Umsetzung und Tests nach eigener Freigabe

- Eigener Umbau-PR mit Schalter aus. Tests an künstlichen Brettern und fremden Startwerten für beide Bewertungspfade, beide Farben, Baumwechsel, Ko, Schlagzüge,
  Pässe und das Umschalten nach genau 200 Zügen. Tests mit kontrollierter Uhr für Budgetgrenzen, Abbruch und Überziehung. Ein ganzes Testpaar mit echtem GNU Go in der CI.
- Die Berechnung von T, Rundung, beide Toleranzgrenzen sowie Werte knapp außerhalb prüfen. Auch ohne Zeitgewinn muss die wertgleiche Zählung die Funktionsprüfung bestehen.
  Mit künstlicher Uhr T − 1, T, T + 90 und T + 91 ms sowie einen früheren Stopp am Simulationslimit unterscheiden.
- Runnerverlust vor, zwischen und nach den Partien sowie nach dauerhafter Sicherung simulieren. Vollständigen Neustart des angebrochenen Paars, unveränderte fertige Paare,
  gesperrte Einsicht, dritte Unterbrechung, Doppelabschluss und unzulässigen Neustart prüfen. Verworfene Versuche dürfen weder Mittelwerte noch Intervalle ändern.
- Für jede Gültigkeitsregel einen künstlichen Fehler einbauen. Unter anderem vertauschte Farben, ungleiche Budgets, Zählen auf der falschen Seite, fehlende Zeitmarken,
  falsche Gruppen sowie 15 und 16 Ausfälle prüfen. Die Zeitdiagnose muss bei weniger als 99 % im Fenster und sonst gültigen Daten ein Urteil zulassen.
  Umgekehrt muss ein unzulässiger Fairnessquotient auch bei 100 % im Fenster zum Abbruch führen. Beide Randwerte der bestätigten Toleranz sind zulässig.
- Die Beispiele aus §5, eine Intervallobergrenze von genau +2, eine Siegquotenuntergrenze von genau 48 % und Rundung über eine Schwelle prüfen.
  Bericht und Nachtrag nach Bezeichnung und Wert testen, einschließlich Richtung, beschreibendem Vergleich mit +2 und Entscheidung für Stufe 3.
- Technische Vorprüfung nach §2 und Hauptlauf sind getrennte Entscheidungen. Beide nur nach jeweiligem Go in Actions auf einem festgeschriebenen Stand von `main`.
  Der Hauptlauf erhält keinen automatischen Auslöser. Vor dem Start technische Nachweise, endgültige Zeitregeln und exakte Versionen als Nachtrag festhalten.
- Ergebnis als weiterer Nachtrag mit Lauf-ID, Kosten, Status und Abweichungen. Rohdaten, Prüfprotokoll und Bericht unter `docs/daten/punkte-bewertung-stufe2/lauf1/`.
  Über fremde Gegner, Aufgabe und eine Aktivierung im Spiel entscheidet diese Stufe nicht.

## 9. Festlegungen und offene Freigaben

| Bereich | Festlegung für den Entwurf |
|---|---|
| Vergleich | 120 Simulationen je Stein bis einschließlich Zug 200, danach dasselbe T auf beiden Seiten. Kalibrierung mit A auf 2 559 Simulationen im Median (§§1–3) |
| Vorprüfung | Exakte Wertgleichheit. Zeitersparnis nur berichten. 120 Stellungen auf drei Runnern, Kalibrierung mit A und Bestätigung im Vergleich A/B/C (§2) |
| Zeitkontrolle | Fenster von T bis T + 90 ms und 99 % als Diagnose. Fairnessquotient von 0,99 bis 1,01 einschließlich vorab prüfen und Grenze festschreiben (§§2–3) |
| Vorschlag für Stufe 3 | Bei gültigem Lauf Punkteuntergrenze > 0 und Siegquotenuntergrenze > 48 %. +2 Punkte nur zur Einordnung (§5) |
| Wiederanlauf | Unvollständige Paare nur bei belegtem Infrastrukturabbruch vor Ergebniseinsicht ganz wiederholen, höchstens zweimal (§6) |
| Umfang | 1 500 Farbpaare, 20 Kontrollpaare, 150 Teile. Kosten, Laufzeit und CI-Belegung nach der Kalibrierung aktualisieren (§7) |

Umbau, technische Vorprüfung und Hauptlauf brauchen jeweils eine eigene Freigabe. Der Hauptlauf setzt den vollständigen Nachtrag aus §§2, 7 und 8 voraus.
Spätere Änderungen und Gründe gehören in datierte Nachträge.
