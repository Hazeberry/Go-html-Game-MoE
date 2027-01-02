<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Punkte zählen in der Suche ab Zug 200 – Stufe 2 bei gleicher Suchzeit

**Stand: 02.01.2027. Status: Hauptlauf gemessen, Lauf gültig, „hilft bei gleicher Suchzeit“, Stufe 3 vorgeschlagen, Schalter aus (letzter Nachtrag).** Ein Vorschlag ist keine Freigabe. Stufe 3 und eine Aktivierung brauchen jeweils Hazeberrys eigenes Go.
Entwurf vom 30.12.2026, am 31.12.2026 auf eine Kalibrierung je Job umgestellt. Kalibrierregeln, Zählweise und Fehlstartregel hat Hazeberry am 01.01.2027 bestätigt (§9), die Vorprüfung ist am selben Tag bestanden. `punkteBewertungAb` bleibt standardmäßig 0.

## 1. Frage und bisheriger Befund

Holt die KI mit der beschleunigten Zählvorschau im Selbstspiel mehr Punkte, wenn **beide Seiten ab Zug 201 dasselbe Zeitbudget T pro Suche** erhalten?
T wird in jedem Job neu bestimmt (§2) und gilt dort für beide Seiten jeder Partie. Die Zahl der Simulationen darf sich unterscheiden. Für die Entscheidung zählen Punktegewinn und Siegquote (§5).

In [Stufe 1, §12](punkte-bewertung-vorabfestlegung.md) kamen bei 120 Simulationen je Stein
+1,62 Punkte je Partie heraus (95-%-Intervall von +0,80 bis +2,41). Ein Stein ab Zug 201 kostete im Mittel 153 statt 101 ms.
Die Zeit je Stein enthält Arbeit außerhalb der Suche. Aus ihrem Verhältnis lässt sich die Zahl der Simulationen bei gleichem Suchbudget nicht zuverlässig ableiten.
In der [Probe auf Apple Silicon](apple-silicon-probe.md) schaffte das bisherige `punkteStand` bei gleicher Suchzeit nur das 0,43- bis 0,50-Fache der Simulationen (zwölf Stellungen, drei Jobs, anderer Rechnertyp).
Das ist eine Beobachtung und kein Planwert für `ubuntu-24.04`.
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

**Vollständige Suchen.** Wir kalibrieren ausschließlich mit A. Danach vergleichen wir auf drei Runnern alle drei Varianten mit dem T des jeweiligen Runners.

| Variante | Bewerter ab Zug 201 | Zweck |
|---|---|---|
| A | heutiges `evaluateBoard` | Vergleichsseite des Hauptlaufs |
| B | bisheriges `punkteStand` | Stand vor der Beschleunigung |
| C | optimiertes `punkteStand` | Versuchsseite des Hauptlaufs |

**Stichprobe.** Vorab 120 Suchstellungen festlegen, je 40 aus Zug 201–250, Zug 251–300 und ab Zug 301, pro Abschnitt 20 je Farbe am Zug.
Pässe ohne Suche bleiben außen vor. Keine Auswahl nach Laufzeit, gewähltem Zug oder Q. Die Kalibrierung läuft auf **zehn** getrennten Actions-Runnern derselben Klasse wie im
Hauptlauf (`ubuntu-24.04` wie in Stufe 1), der Vergleich A/B/C zusätzlich auf den Jobs 1 bis 3. Die Jobnummern stehen vorher fest. Jeder Durchgang umfasst den ganzen Satz. Runnerklasse, CPU, Node-Version, Stand, Eingaben und Reihenfolge protokollieren.
Für jede Stellung sind Brett, Zugrecht, Zuggeschichte, Ko, Gefangene, Zufallszustände und übrige Parameter für alle Durchgänge identisch.
Jede Suche beginnt mit leerem Baum. Nach dem Aufwärmen zählt je Runner, Durchgang und Variante eine Messung pro Stellung.

**Warum je Job.** Actions vergibt verschiedene Rechner. In den [Rohdaten der Stufe 1](daten/punkte-bewertung/lauf1/partien.jsonl.gz) brauchte der heutige Bewerter ab Zug 201 je Teil im Mittel
67,5 bis 116,3 ms je Stein, also bis zum 1,72-Fachen. Auch derselbe CPU-Typ ist nicht einheitlich, beim AMD EPYC 9V74 waren es in fünf Teilen 91,0 bis 116,3 ms. Ein Budget je CPU-Typ genügt deshalb nicht.
Mit einem gemeinsamen T hinge der Suchumfang vom zugeteilten Rechner ab. Der Vergleich innerhalb eines Paars wäre auch dann fair, die Partien lägen aber verschieden weit vom Zielwert entfernt.

**Kalibrierung und Bestätigung je Job.** Jeder Job der Vorprüfung und des Hauptlaufs kalibriert nach dem Aufwärmen und vor seiner ersten Partie, immer mit denselben 120 Stellungen in derselben Reihenfolge.
Vorprüfung und Hauptlauf benutzen dafür dasselbe Skript mit derselben Prozessfolge. In beiden laufen nur Durchgänge mit A, der Vergleich A/B/C kommt erst danach.
Dabei läuft auf dem Runner nichts anderes. Der Zielwert von 2 559 Simulationen nähert den Suchumfang des Handys an. Über die Fairness entscheidet er nicht.

1. **Kalibrieren.** A mit 2 232 ms über den Satz laufen lassen. M ist der Median der 120 Simulationszahlen (Mittel der sortierten Werte 60 und 61).
2. **Budget berechnen.** **T = 2 232 × 2 559 / M**, auf die nächste ganze Millisekunde gerundet, bei Gleichstand aufgerundet. Das ist eine lineare Schätzung.
   T gilt für diesen Job, für beide Farben und alle Varianten. Danach ändert es sich im Job nicht mehr.
3. **Bestätigen.** A in einem neuen Durchgang mit T über denselben Satz laufen lassen. Dessen Median ist M₂. Die Abweichung ist |M₂ / 2 559 − 1| vor Rundung.
   T wird nicht aus M₂ nachgebessert. Es gibt drei Stufen.

   | Abweichung | Bedeutung |
   |---|---|
   | bis einschließlich 10 % | bestätigt, die Abweichung wird nur berichtet |
   | über 10 % bis einschließlich 20 % | Ziel verfehlt |
   | über 20 % | Ziel verfehlt und Obergrenze überschritten, mit diesem T wird nie gespielt |

   Im Folgenden zählt auch die dritte Stufe als Zielverfehlung.

4. **Sichern.** Alle Einzelmessungen beider Durchgänge, M, T, M₂, Abweichung, CPU und Node-Version vor der ersten Partie dauerhaft außerhalb des Runners ablegen.
   Fehlende oder fehlerhafte Messungen nach §3 sowie null Simulationen sind technische Fehler und keine Zielverfehlung. Sie werden nicht wiederholt.

Zielgrenze (10 %) und Obergrenze (20 %) hat Hazeberry am 01.01.2027 bestätigt. Sie gelten in Vorprüfung und Hauptlauf. Wie stark zwei Durchgänge auf demselben Runner schwanken, ist nicht gemessen. Für die 20 % gibt es einen Anhaltspunkt: Bei einem gemeinsamen T, gewählt nach dem geometrischen Mittel aus schnellstem und langsamstem Teil, lägen die Teile der Stufe 1
rechnerisch 24 % unter bis 31 % über dem Zielwert, wenn die Simulationszahl dem Tempo je Stein folgt. Ein Job soll nicht so weit abliegen, wie es ohne Kalibrierung möglich wäre.
Nach der Vorprüfung und vor dem ersten Hauptstartwert dürfen die Grenzen mit Begründung und Hazeberrys Bestätigung enger werden, aber nicht weiter. Weitere Grenzen erfordern eine neue Vorabfestlegung und Vorprüfung.

**Kalibrierungsversuche im Hauptlauf.** Sie werden je Teil gezählt, getrennt von den Paarversuchen in §6. Ein Kalibrierungsversuch umfasst die Schritte 1 bis 4.
Er beginnt mit seiner Registrierung vor der ersten Suche, auch vor dem Aufwärmen (§6). Er ist **abgeschlossen**, sobald alle Einzelmessungen beider Durchgänge mit Prüfsumme und Abschlussmarke dauerhaft außerhalb des Runners gesichert sind.
M, T, M₂ und die Entscheidung folgen daraus eindeutig.
Jeder Teil beginnt mit Versuch 1. Die Nummer und die Abweichung entscheiden:

| Versuch | bis einschließlich 10 % | über 10 % bis einschließlich 20 % | über 20 % |
|---|---|---|---|
| 1 und 2 | freigegeben | abgelehnt | abgelehnt |
| 3 und 4 | freigegeben | freigegeben, Abweichung im Bericht | abgelehnt |
| 5 | freigegeben | freigegeben, Abweichung im Bericht | „KEIN URTEIL“ für den Lauf |

Bei „freigegeben“ spielt der Job mit seinem T. Bei „abgelehnt“ endet er vor seiner ersten Partie, und der noch offene Rest des Teils startet auf einem neuen Runner. Eine Freigabe über 10 % macht den Lauf nicht ungültig, denn beide Seiten haben dasselbe Budget.
Über Freigabe und Ablehnung entscheiden allein die Messwerte der Kalibrierung. Zu diesem Zeitpunkt gibt es von diesem Job noch keine Partie.
Ist in einem Teil nur noch das Kontrollpaar zu spielen, entfällt die Kalibrierung, weil es kein T verwendet (§4).

**Zählweise bei Infrastrukturabbrüchen.** Nur ein abgelehnter Versuch erhöht die Nummer. Ein Infrastrukturabbruch (§6) erhöht sie nie.
Ein Ausfall sagt nichts über die Kalibrierung. Würde er mitzählen, könnten zwei Ausfälle die weitere Grenze von 20 % schon für die erste vollständige Messung öffnen.

| Ereignis | Status des Versuchs | Nummer danach | Folge |
|---|---|---|---|
| Fehlstart: belegter Infrastrukturfehler vor der Registrierung, etwa kein Runner zugeteilt | kein Versuch | unverändert | nur den betroffenen Job neu starten, nach drei Fehlstarts in Folge nur diesen Job anhalten |
| Infrastrukturabbruch nach der Registrierung, Einzelmessungen nicht vollständig gesichert | abgebrochen | unverändert | auf einem neuen Runner von vorn kalibrieren |
| Einzelmessungen vollständig gesichert, Entscheidung „abgelehnt“ | abgelehnt | + 1 | auf einem neuen Runner kalibrieren |
| Einzelmessungen vollständig gesichert, Entscheidung „freigegeben“, danach Infrastrukturabbruch, noch Hauptpaare zu spielen | freigegeben | unverändert | auf einem neuen Runner kalibrieren, das neue Ergebnis entscheidet für die noch zu spielenden Hauptpaare |
| technischer Fehler, Zeitüberschreitung oder manueller Abbruch während der Kalibrierung | ungültig | keine | „KEIN URTEIL“ |

- **Abgeschlossen bleibt abgeschlossen.** Geht der Runner erst nach der vollständigen Sicherung verloren, gilt das Ergebnis, auch eine Ablehnung. Es wird nicht durch eine neue Messung ersetzt.
  Lässt sich nicht klären, ob ein Versuch abgeschlossen war, gilt „KEIN URTEIL“.
- **Keine Teilübernahme.** Messungen eines abgebrochenen Versuchs bleiben im Protokoll, gehen aber in keine Rechnung ein.
- **Begrenzung.** Unter derselben Nummer sind höchstens zwei Infrastrukturabbrüche zwischen der Registrierung und dem ersten Zug des Jobs erlaubt, der dritte ergibt „KEIN URTEIL“. Ein Abbruch nach einer Freigabe, aber vor dem ersten Zug, zählt hier mit.
  Ein Abbruch nach einer gesicherten Ablehnung zählt nicht mit, denn der Job war ohnehin zu Ende. Ab dem ersten Zug gilt die Grenze je Paar aus §6.
- **Fehlstarts.** Nach drei aufeinanderfolgenden belegten Fehlstarts desselben Jobs hält nur der betroffene Job an. Ein vierter Start erfolgt nur nach Rücksprache mit Hazeberry. Die übrigen Jobs laufen weiter. Das Anhalten ist noch kein „KEIN URTEIL“.
  „Derselbe Job“ meint im Hauptlauf denselben Teil, auch wenn Actions beim Neustart eine neue Job-ID vergibt. Belegt heißt wie in §6 durch Actions belegt. Jeder Fehlstart wird mit Zeitpunkt, Grund und Beleg protokolliert.
  Mit der nächsten Registrierung beginnt die Zählung der Fehlstarts dieses Jobs wieder bei null, ebenso nach Hazeberrys Freigabe zum Weitermachen. Ein Fehlstart danach zählt wieder als erster. Hat ein Job nur noch das Kontrollpaar, gilt hier dessen Registrierung (§6). Die Rücksprache stützt sich nur auf technische Angaben, Spielergebnisse bleiben gesperrt (§6).
  Fehlstarts ändern weder die Nummer der Kalibrierung noch die Zahl der Abbrüche oder Paarversuche. Dieselbe Regel gilt in der Vorprüfung (§2, Zielverfehlung).
- **Höchstens fünf.** Kein Teil kommt über Versuch 5 hinaus. Durch Infrastrukturabbrüche kann ein Teil trotzdem öfter als fünfmal kalibrieren, dann tragen mehrere Kalibrierungen dieselbe Nummer. Jede hat eine eigene ID und bleibt im Protokoll und in der Kostenrechnung.

Beispiel: Versuch 1 bricht mit dem Runner ab. Die Wiederholung ist wieder Versuch 1 und weicht um 14 % ab, also abgelehnt. Versuch 2 weicht um 8 % ab und spielt fünf Paare, dann geht der Runner verloren.
Der neue Job kalibriert wieder als Versuch 2 und weicht um 12 % ab, also abgelehnt. Versuch 3 weicht ebenfalls um 12 % ab und ist freigegeben.

**Zielverfehlung in der Vorprüfung.** Von zehn Runnern darf höchstens einer das Ziel verfehlen, und keiner darf über der Obergrenze liegen. Sonst gibt es keinen Hauptlauf in dieser Fassung.
Jeder der zehn Jobs hat nur Versuch 1. Eine Zielverfehlung wird nicht wiederholt, kein günstigerer Durchgang ausgewählt.
Nur nach einem belegten Infrastrukturabbruch startet ein Job auf einem neuen Runner neu, mit neuer Kalibrierung und auf den Jobs 1 bis 3 auch mit dem ganzen Vergleich A/B/C. Ist seine Arbeit schon vollständig gesichert, entfällt der Neustart.
Je Job sind höchstens zwei solche Neustarts erlaubt. Beim dritten Abbruch ist die Vorprüfung ungültig, und es gibt keinen Hauptlauf in dieser Fassung. War die Kalibrierung vor dem Abbruch schon abgeschlossen, zählt sie weiter mit.
Fehlstarts vor der Registrierung zählen nicht zu diesen zwei Neustarts. Für sie gilt dieselbe Regel wie im Hauptlauf, je Jobnummer der Vorprüfung: Nach drei Fehlstarts in Folge hält nur der betroffene Job an, die übrigen Jobs laufen weiter, und ein vierter Start braucht die Rücksprache mit Hazeberry. Mit der nächsten Registrierung dieses Jobs beginnt die Zählung wieder bei null, ebenso nach der Freigabe zum Weitermachen. Das Anhalten allein macht die Vorprüfung nicht ungültig und schließt sie noch nicht ab. Ohne die Registrierung dieses Jobs fehlen die zehn abgeschlossenen Kalibrierungen.
Die beiden Bedingungen gelten dann für alle abgeschlossenen Kalibrierungen zusammen: höchstens eine Zielverfehlung, keine über 20 %.
Ohne die eine erlaubte Zielverfehlung fiele die Vorprüfung zu leicht durch: Verfehlt ein Job das Ziel mit 5 % Wahrscheinlichkeit, bestünden alle zehn nur in 60 % der Fälle, mit einer erlaubten Zielverfehlung in 91 %.
Auch zehn Runner geben nur eine grobe Auskunft. Bei null Zielverfehlungen reicht das zweiseitige 95-%-Intervall nach Clopper-Pearson für ihren Anteil bis 31 %, bei einer bis 45 %.

**Vergleich A/B/C.** Er beginnt auf den Jobs 1 bis 3 erst, wenn Kalibrierung und Bestätigung abgeschlossen und gesichert sind. A, B und C laufen mit dem T des Runners, je Stellung nacheinander in getrennten Prozessen.
Jede der sechs Reihenfolgen kommt pro Runner 20-mal vor. Der Vergleich läuft auch dann, wenn der Job das Ziel verfehlt hat, sofern er nicht über der Obergrenze liegt.
Die Messungen der Kalibrierung und der Bestätigung gehen weder in den Vergleich noch in die Fairnessprüfung ein. Der Vergleich ändert weder T noch das Ergebnis der Bestätigung.
Der Median der A-Suchen wird neben M₂ berichtet. Er zeigt, ob sich das Tempo im selben Job später noch verschiebt.

**Auswertung des Vergleichs.** Je Stellung und Variante die tatsächliche Suchzeit, die Zahl der Simulationen, den Punktezähler und den Abbruchgrund speichern. Fehlende Suchen oder null Simulationen
machen die Vorprüfung ungültig. Je Runner und insgesamt die Zeitdiagnosen aus §3 sowie Median, P10 und P90 der Simulationszahlen und ihrer Quotienten ausweisen.
Dazu je Stellung auf demselben Runner die Simulationszahl von C durch die von B und durch die von A teilen. **C/B** zeigt die Wirkung der Optimierung auf die Zahl der
Simulationen, **C/A** den Unterschied zur Vergleichsseite. Für C/B und C/A gilt keine Mindestquote.

**Vor dem ersten Hauptstartwert** den Anteil im Zeitfenster und den Fairnessquotienten für C und A nach §3 prüfen. Die 99-%-Marke bleibt beschreibend.
Die vorgeschlagene Toleranz für das Zeitverhältnis ist vorläufig. Liegt der Quotient über die drei Vergleichsrunner außerhalb dieser Toleranz oder tritt ein technischer Fehler aus §3 auf, entfällt der Hauptlauf in dieser Fassung.
Eine Änderung braucht eine begründete neue Festlegung und vor dem Hauptlauf eine erneute technische Prüfung mit anderen Test-Startwerten.
Vor dem Hauptlauf halten wir Prüfprotokoll, M, T und M₂ je Runner, alle Kalibrierungen der Vorprüfung mit ihrem Status, die endgültigen Grenzen der Kalibrierung, Runnerklasse, endgültige Fairnessgrenze und aktualisierte Kosten (§7) in einem datierten Nachtrag fest.
Danach bleiben diese Vorgaben auch bei Wiederanläufen unverändert. Die Werte von T aus der Vorprüfung werden im Hauptlauf nicht verwendet.

## 3. Spielplan und Zeitmessung

- 1 500 neue Startwerte von **33 000 001 bis 33 001 500**. Je Startwert zwei vollständige Partien vom leeren 19×19-Brett, einmal Zählvorschau auf Schwarz (S), einmal auf Weiß (W).
  Keine Vorgabe, Komi 7,5, Aufgabe aus, Ende nach zwei aufeinanderfolgenden Pässen, höchstens 600 Züge einschließlich Pässen. Ein Doppelpass auf Zug 600 zählt als reguläres Ende.
- 150 Teile zu je zehn aufeinanderfolgenden Startwerten. Je Paar derselbe Runner und dasselbe T, nacheinander, je Partie ein frischer Prozess und derselbe Startwert für beide Partien.
  Bei ungeradem Startwert beginnt S, bei geradem W. Auf dem Runner läuft keine weitere eigene Partie gleichzeitig.
- Bis Zug 200 einschließlich erhält jeder gesetzte Stein genau 120 Simulationen wie in Stufe 1. Beide Partien müssen bis dahin übereinstimmen.
  Das hält die Ausgangsstellung fest. Die Eröffnung mit einem Zeitbudget ist keine Frage dieser Stufe.
- Sobald 200 Züge gespielt sind, wechseln **beide** Seiten von `mctsFixedSims=120` auf `mctsFixedSims=0` (`@200` im Harness).
  Je Farbe wird beim Wechsel der gespeicherte Baum verworfen. Brett, Ko, Gefangene, Zuggeschichte, Passfolge und Zufallsströme laufen weiter.
  Danach gilt die übliche Baumübernahme. Keine alten Bewertungen in einem neuen Baum.
- Durchgehend `aiTimeBudget=T` (T des Jobs in ms aus §2), `adaptiveBudgetEnabled=0`, `resignEnabled=0`. Ab Zug 201 gilt die wirkliche Uhr der Suche, einschließlich der Zählung.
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
Zeitdiagnose und Fairnessquotient werden für den Vergleich A/B/C getrennt vom Hauptlauf berechnet. T ist im Folgenden immer das Budget des Jobs, in dem die Suche lief. Die Suchen der Kalibrierung zählen nicht mit.

1. **Diagnose.** Je Bewerter den Anteil der Suchen von T bis einschließlich T + 90 ms ausweisen (Budget plus höchstens 90 ms), dazu P99 und Maximum der Überziehung (Suchzeit − T) in ms.
   Das Erreichen des Simulationslimits gesondert markieren und im Anteil als außerhalb des Fensters zählen. Liegt der Anteil unter 99 %, wird das im Bericht vermerkt.
   **Das allein macht den Lauf nicht ungültig.**
2. **Fairness.** Jede Suchzeit durch das T ihres Jobs teilen. Je Bewerter diese Anteile über alle seine Suchen mitteln. Den Mittelwert der optimierten Zählvorschau durch den des heutigen Bewerters teilen.
   Vorgeschlagen ist **0,99 ≤ Quotient ≤ 1,01** vor Rundung. Der Quotient wird aus allen Suchen gemeinsam berechnet, auch bei mehreren Runnern.
   Rohe Millisekunden wären hier falsch: Die Zahl der Suchen je Seite ist von Job zu Job verschieden, unterschiedliche Budgets würden den Quotienten auch bei gleich langer Suche verschieben.
   Ein Gesamtwert nahe 1 kann gegenläufige Abweichungen einzelner Jobs verdecken. Deshalb nennt der Bericht zusätzlich den Quotienten je Job, dazu Median, Minimum und Maximum über die Jobs
   und die Zahl der Jobs außerhalb von 0,99 bis 1,01. Diese Angaben haben keine eigene Grenze und ändern die Gültigkeit nicht. Für den Hauptlauf gilt die in §2 vorab bestätigte Grenze.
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
Je Job kommen CPU, M, T, M₂, die Abweichung und der Median der Simulationen des heutigen Bewerters in den Partien hinzu, außerdem alle Kalibrierungen mit Nummer, ID und Status. In den Partien wird der Baum übernommen, in der Kalibrierung nicht. Die Mediane können deshalb voneinander abweichen.
Für diese Zeitangaben dieselbe Grundgesamtheit wie bei der Zeitkontrolle verwenden, für die Spielwerte nur gültige Paare. Die tatsächlichen Simulationszahlen neben den historischen Handywert stellen. Keine Untergruppe kann das Gesamturteil ändern.

## 6. Gültigkeit vor jeder Ergebniszahl

### Infrastrukturabbruch vor der Auswertung

Die Sicherungseinheit ist ein vollständiges Haupt- oder Kontrollpaar, bei der Kalibrierung der vollständige Satz der Einzelmessungen beider Durchgänge (§2). Protokolle trennen den technischen Status von den Spielergebnissen.
Bis alle Wiederanläufe abgeschlossen sind, zeigen Logs und Statusberichte nur technische Angaben. Die Entscheidung über einen Neustart erfolgt ausschließlich anhand der technischen Nachweise, bevor jemand Spielergebnisse einsehen darf.

1. Vor der ersten Suche einer Kalibrierung Teil, Nummer des Kalibrierungsversuchs, eigene Kalibrierungs-ID, Lauf- und Job-ID, Runner mit CPU und Node-Version sowie Planprüfsumme dauerhaft außerhalb des Runners registrieren.
   Vor dem ersten Zug eines Paars ebenso Teil, Paar-ID (Art und Startwert), Paarversuch, Lauf- und Job-ID, Runner und Planprüfsumme, bei Hauptpaaren auch Kalibrierungs-ID und T.
   Nach jedem Paar beide Partien gemeinsam mit Prüfsumme und Abschlussmarke dauerhaft sichern, bevor das nächste Paar beginnt.
   Die Zuordnung von Paar, Paarversuch und Kalibrierung muss auch nach Verlust des Runners prüfbar sein.
2. Nur ein durch Actions belegter Infrastrukturfehler (etwa Verlust des Runners oder Ausfall des Dienstes) erlaubt einen Wiederanlauf vor Ergebniseinsicht.
   Das gilt für Kalibrierungen ebenso wie für Paare. Zeitpunkt, Grund, Beleg und Status jedes betroffenen Paars und jeder betroffenen Kalibrierung festhalten. Ein fehlender Datensatz allein genügt nicht.
   Zielverfehlung der Kalibrierung (dafür gilt §2), Zeitüberschreitung des Jobs, manueller Abbruch, Programmfehler, falsche Parameter, Zeitverstöße und fachliche Ausfälle sind keine Infrastrukturgründe.
3. Vollständig gesicherte Paare bleiben unverändert. Ist nur die Schlusszählung offen, gilt §4 ohne erneute Partie. Fehlt nur die Bestätigung, zuerst anhand des gespeicherten Paars und seiner Prüfsumme klären, ob es vollständig ist.
   Bei unklarem Status kein erneutes Spiel. Noch nicht begonnene Paare laufen regulär nach Plan. Nach einem Runnerverlust kalibriert der neue Job neu, die Nummer des Kalibrierungsversuchs folgt aus §2. Ein Teil kann deshalb mehrere Budgets enthalten, ein Paar nie.
4. Bei einem nachweislich angebrochenen, unvollständigen Paar den gesamten Paarversuch als verworfen protokollieren, auch wenn bereits eine Partie beendet war.
   Beide Partien auf **einem neuen gemeinsamen Runner** von vorn spielen, mit identischem Startwert, Ausgangsbrett, Farben, Reihenfolge, Stand und Runnerklasse.
   Das Budget eines Hauptpaars wird nicht übernommen, es kommt aus der Kalibrierung des neuen Jobs. Das alte T passt nur zum alten Rechner.
   Jeder neue Paarversuch verweist auf den verworfenen Vorgänger und erhält eine eigene ID. Keine Übernahme einer einzelnen Partie. Verworfene Paarversuche bleiben im technischen Protokoll und in der Kostenrechnung, außerhalb aller Zeit- und Spielstärkestatistiken.
5. Höchstens **zwei Wiederholungen je Paar** nach dem ersten Paarversuch. Das lässt einen zweiten Runnerverlust zu und begrenzt den Zusatzaufwand.
   Bei erneuter Unterbrechung des dritten Paarversuchs, Ergebniseinsicht vor einem Neustart, ungeklärter Vollständigkeit oder konkurrierenden Abschlüssen gilt „KEIN URTEIL“.
   Es gibt keine Auswahl zwischen vollständigen Paarversuchen. Die separate Wiederholung der Schlusszählung in §4 bleibt unberührt.
6. **Paarversuche und Kalibrierungsversuche werden getrennt gezählt.** Ein Runnerverlust während eines Paars verbraucht einen Paarversuch dieses Paars und keinen Kalibrierungsversuch.
   Ein Runnerverlust während der Kalibrierung verbraucht keinen Paarversuch, weil noch kein Paar begonnen hat, und erhöht nach §2 auch die Nummer des Kalibrierungsversuchs nicht. Eine Ablehnung nach §2 verbraucht nie einen Paarversuch.
   Ein Fehlstart vor der Registrierung verbraucht keins von beiden und zählt nicht zu den zwei Neustarts der Vorprüfung. Nach drei Fehlstarts desselben Jobs in Folge hält nur dieser Job an, die übrigen laufen weiter, und es gilt die Rücksprache aus §2. Mit der nächsten Registrierung beginnt die Zählung wieder bei null, ebenso nach Hazeberrys Freigabe zum Weitermachen.

### Prüfung des vollständigen Laufs

Das Werkzeug prüft in dieser Reihenfolge und meldet Verstöße mit Teil, Startwert und gegebenenfalls Zug.

1. Wertgleichheit der Zählung, Laufzeitbericht, Kalibrierung, Prüfung der vollständigen Suche und datierte Festlegung von Kalibriergrenzen und Fairnessgrenze aus §2 sind dokumentiert.
   Für jede abgeschlossene Kalibrierung lassen sich M, T, M₂ und die Entscheidung aus den gesicherten Einzelmessungen nachrechnen. Jede registrierte Kalibrierung hat genau einen Status aus §2, jeder Abbruch einen Beleg.
   Je Teil beginnen die Nummern bei 1, steigen nur nach einer Ablehnung um 1 und bleiben bei höchstens 5. Unter keiner Nummer gibt es mehr als zwei Abbrüche vor dem ersten Zug.
   Jeder Fehlstart hat einen Beleg. Nach drei Fehlstarts desselben Jobs in Folge hält nur dieser Job an, die übrigen laufen weiter, und der nächste Start folgt nur mit dokumentierter Freigabe von Hazeberry. Mit der nächsten Registrierung beginnt die Zählung wieder bei null, ebenso nach dieser Freigabe.
   Jede Hauptpartie gehört zu einer freigegebenen Kalibrierung. Beide Partien eines Hauptpaars stammen aus demselben Job und tragen dessen T.
   Versionen, Prüfsummen, Parameter, Teile, Startwerte und Reihenfolge entsprechen dem festgeschriebenen Plan.
   Das Protokoll der Paarversuche und Kalibrierungen ist lückenlos. Für jede Paar-ID liegt genau ein vollständiger Abschluss vor, insgesamt 3 000 Hauptpartien und 40 Kontrollpartien.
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

**Späte Suchen der Hauptpartien.** Mit T als Mittel der Budgets über alle späten Suchen gilt in Millisekunden H = 440 347 × T / 3 600 000 Runner-Stunden.
Die erste Spalte mit Zeiten zeigt den historischen Handywert, die zweite eine Schätzung aus einer kleinen Containerprobe.
Beides sind Rechenbeispiele. Nach der Vorprüfung mit deren Werten von T neu rechnen und die Spanne angeben.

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

- Vorprüfung: Kalibrierung und Bestätigung auf zehn Runnern mit 10 × 120 × (2 232 + T) / 60 000 Runner-Minuten (89,28 bzw. 72,64).
- Vorprüfung: Vergleich A/B/C auf drei Runnern mit 3 × 120 × 3 Suchen, also 1 080 × T / 60 000 Runner-Minuten (40,18 bzw. 25,20). Zusammen sind das 2,16 bzw. 1,63 Runner-Stunden reine Suchzeit.
  Dazu Test der Zählfunktion, Aufwärmen und Einrichtung der Vorprüfung.
- Hauptlauf: Kalibrierung und Bestätigung je Job mit 120 × (2 232 + T) / 60 000 Minuten, also 8,93 bzw. 7,26. Für 150 Jobs sind das 22,32 bzw. 18,16 Runner-Stunden
  oder 8,2 bzw. 10,6 % von H. Jede weitere Kalibrierung nach Ablehnung, Abbruch oder Runnerverlust kostet bis zu denselben Betrag je Job noch einmal, dazu die Einrichtung.
- Einrichtung und Sicherung je Job, Eröffnungen, Vor- und Nacharbeit am Zug, Überziehungen, 40 Kontrollpartien, GNU Go und Auswertung.
- Infrastrukturabbrüche mit verbrauchter Zeit und Wiederanläufen. Ein zusätzliches vollständiges Paar kostet im Mittel allein für späte Suchen
  60 × H / 1 500 Minuten (10,92 bzw. 6,85). Im Abschlussbericht die tatsächlichen Zeiten aller Versuche genau einmal zählen.

Vor dem Hauptlauf die Reserve je Job einschließlich Zusatzaufwand prüfen. Als Vergleich dient das [Zeitlimit von 350 Minuten aus Stufe 1](../.github/workflows/punkte-bewertung.yml).
Auf langsamen Runnern ist T größer. Für die Reserve zählt deshalb das größte zu erwartende T. Mit 400 späten Suchen in jeder der 20 Partien wären 350 Minuten schon bei T = 2 625 ms allein durch diese Suchen verbraucht.
Reicht die Reserve nicht, die Teile vor dem ersten Hauptstartwert kleiner schneiden.
Falls Umfang, Kosten oder Zeitlimit nicht tragbar sind, vor dem ersten Hauptstartwert neu entscheiden. Keine Zwischenanalyse und kein vorzeitiger Stopp nach Spielstand.

## 8. Umsetzung und Tests nach eigener Freigabe

- Eigener Umbau-PR mit Schalter aus. Tests an künstlichen Brettern und fremden Startwerten für beide Bewertungspfade, beide Farben, Baumwechsel, Ko, Schlagzüge,
  Pässe und das Umschalten nach genau 200 Zügen. Tests mit kontrollierter Uhr für Budgetgrenzen, Abbruch und Überziehung. Ein ganzes Testpaar mit echtem GNU Go in der CI.
- Die Berechnung von M, T und M₂, Rundung, genau 10 % und genau 20 % Abweichung nach oben und unten sowie Werte knapp außerhalb prüfen.
  Jede Zelle der Entscheidungstabelle aus §2 prüfen, also Versuch 1 bis 5 in allen drei Stufen.
- Jede Zeile der Zählweise aus §2 prüfen: kein Runner, Abbruch vor der vollständigen Sicherung, Runnerverlust direkt nach gesicherter Ablehnung, Runnerverlust nach Freigabe vor dem ersten Zug und nach fertigen Paaren, technischer Fehler.
  Dazu zwei und drei Abbrüche unter derselben Nummer, auch gemischt vor und nach der Freigabe, unklarer Abschluss, ein allein offenes Kontrollpaar, das Beispiel aus §2 und ein Runnerverlust während eines Paars, der nur den Paarversuch erhöht.
  Zwei Fehlstarts in Folge erlauben einen neuen Start, der dritte hält nur den betroffenen Job an, die übrigen Jobs laufen weiter. Eine Registrierung dazwischen setzt die Zählung dieses Jobs auf null zurück, ebenso Hazeberrys Freigabe zum Weitermachen. Die Nummer der Kalibrierung bleibt immer gleich.
  Als Verstoß müssen auffallen: ein vierter Start ohne Hazeberrys Freigabe, eine übersprungene oder nach einem Abbruch erhöhte Nummer, Versuch 6, eine Hauptpartie ohne freigegebene Kalibrierung, ein Abbruch ohne Beleg,
  eine durch neue Messung ersetzte Ablehnung, ein aus den Einzelmessungen nicht nachrechenbares T und zwei Partien eines Hauptpaars mit verschiedenem T.
- Für die Vorprüfung null, eine und zwei Zielverfehlungen, ein Runner über 20 % sowie zwei und drei Infrastrukturabbrüche desselben Jobs prüfen.
  Bricht ein Job nach abgeschlossener Kalibrierung ab, müssen beide Kalibrierungen in die Bedingungen eingehen.
  Drei Fehlstarts eines Vorprüfungsjobs halten nur diesen Job an, die übrigen laufen weiter, und die Fehlstarts zählen nicht zu den zwei Neustarts. Eine Registrierung setzt die Zählung dieses Jobs auf null zurück, ebenso Hazeberrys Freigabe zum Weitermachen. Der dritte Infrastrukturabbruch bleibt davon getrennt und macht die Vorprüfung ungültig.
- Für den Fairnessquotienten zwei Jobs mit verschiedenem T und ungleich vielen Suchen je Seite: Bei gleichem Anteil am Budget muss 1 herauskommen.
  Zwei Jobs mit gegenläufigen Quotienten und einem Gesamtwert von 1 müssen im Bericht als Jobs außerhalb von 0,99 bis 1,01 erscheinen.
- Beide Grenzen des Fairnessquotienten und Werte knapp außerhalb prüfen. Auch ohne Zeitgewinn muss die wertgleiche Zählung die Funktionsprüfung bestehen.
  Mit künstlicher Uhr T − 1, T, T + 90 und T + 91 ms sowie einen früheren Stopp am Simulationslimit unterscheiden.
- Runnerverlust vor, zwischen und nach den Partien sowie nach dauerhafter Sicherung simulieren. Vollständigen Neustart des angebrochenen Paars, unveränderte fertige Paare,
  gesperrte Einsicht, dritte Unterbrechung desselben Paars, Doppelabschluss und unzulässigen Neustart prüfen. Verworfene Paarversuche und Kalibrierungen dürfen weder Mittelwerte noch Intervalle ändern.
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

| Bereich | Festlegung |
|---|---|
| Vergleich | 120 Simulationen je Stein bis einschließlich Zug 200, danach dasselbe T auf beiden Seiten (§§1–3) |
| Kalibrierung | In jedem Job neu, mit A auf 2 559 Simulationen im Median, danach Bestätigung. Zielgrenze 10 %, Obergrenze 20 %, jeweils einschließlich (§2) |
| Kalibrierungsversuche | Höchstens fünf je Teil. Versuch 1 und 2 nur bis 10 % freigegeben, ab Versuch 3 bis 20 %. Versuch 5 über 20 % ergibt „KEIN URTEIL“ (§2) |
| Zählweise | Nur eine Ablehnung erhöht die Nummer, ein Infrastrukturabbruch nie. Höchstens zwei Abbrüche je Nummer vor dem ersten Zug. Nach drei Fehlstarts desselben Jobs in Folge hält nur der betroffene Job an, die übrigen laufen weiter. Mit der nächsten Registrierung beginnt die Zählung wieder bei null, ebenso nach Hazeberrys Freigabe zum Weitermachen. Dieselbe Regel gilt in der Vorprüfung, Fehlstarts zählen dort nicht zu den zwei Neustarts. Paarversuche werden getrennt gezählt (§§2 und 6) |
| Vorprüfung | Exakte Wertgleichheit. Zeitersparnis nur berichten. 120 Stellungen. Kalibrierung und Bestätigung wie im Hauptlauf auf zehn Runnern, höchstens eine Zielverfehlung, keine über 20 %. Danach getrennt der Vergleich A/B/C auf den Jobs 1 bis 3 (§2) |
| Runnerklasse | `ubuntu-24.04` in Vorprüfung und Hauptlauf (§2) |
| Zeitkontrolle | Fenster von T bis T + 90 ms und 99 % als Diagnose. Fairnessquotient aus Suchzeit geteilt durch T des Jobs, 0,99 bis 1,01 einschließlich, vorab prüfen und Grenze festschreiben. Verteilung über die Jobs berichten (§§2–3) |
| Vorschlag für Stufe 3 | Bei gültigem Lauf Punkteuntergrenze > 0 und Siegquotenuntergrenze > 48 %. +2 Punkte nur zur Einordnung (§5) |
| Wiederanlauf | Unvollständige Paare nur bei belegtem Infrastrukturabbruch vor Ergebniseinsicht ganz wiederholen, höchstens zweimal, mit neuer Kalibrierung auf dem neuen Runner (§6) |
| Umfang | 1 500 Farbpaare, 20 Kontrollpaare, 150 Teile. Kosten, Laufzeit und CI-Belegung nach der Kalibrierung aktualisieren (§7) |

**Bestätigt.** Hazeberry hat am 31.12.2026 die Kalibrierung je Job entschieden und am 01.01.2027 die Zielgrenze von 10 %, die Obergrenze von 20 %, zehn Runner in der Vorprüfung mit höchstens einer Zielverfehlung und keiner über 20 %,
höchstens fünf Kalibrierungsversuche je Teil und die Runnerklasse `ubuntu-24.04` bestätigt. Am selben Tag hat er die getrennte Zählweise der Kalibrierungs- und Paarversuche und drei ergänzende Regeln bestätigt: höchstens zwei Neustarts je Job der Vorprüfung nach belegtem Ausfall,
keine Kalibrierung, wenn nur noch das Kontrollpaar offen ist, und engere Kalibriergrenzen nach der Vorprüfung nur mit seiner Bestätigung. Die Grenze von drei Fehlstarts in Folge kommt von ihm.
Ebenfalls am 01.01.2027 hat er drei Einzelheiten dazu bestätigt: Es hält nur der betroffene Job an. Die Zählung beginnt mit der nächsten Registrierung wieder bei null, ebenso nach seiner Freigabe zum Weitermachen. Dieselbe Regel gilt in der Vorprüfung, Fehlstarts zählen dort nicht zu den zwei Neustarts.
**Noch vorläufig** ist die Toleranz des Fairnessquotienten von 0,99 bis 1,01. Sie wird nach der Vorprüfung festgeschrieben (§§2–3).

**Die Bestätigung gilt ausschließlich für diese Vorabfestlegung.** Sie ist keine Freigabe für Umbau, technische Vorprüfung, Hauptlauf oder Merge.
Umbau, technische Vorprüfung und Hauptlauf brauchen jeweils eine eigene Freigabe. Der Hauptlauf setzt den vollständigen Nachtrag aus §§2, 7 und 8 voraus.
Spätere Änderungen und Gründe gehören in datierte Nachträge.

## Nachtrag 01.01.2027: die schnellere Zählung

Hazeberry hat am 01.01.2027 das Go für die schnellere Zählung als eigenen PR gegeben. Restlicher Umbau, Vorprüfung und Hauptlauf sind damit nicht freigegeben.

**Was sich ändert.** Nur `punkteStand` in `index.html`. `toteSteineAmEnde` und `zaehlVorschau`, also Anzeige und Schlusszählung, rechnen wie bisher.
`punkteBewertungAb` bleibt 0. Bei Schalter aus wird `punkteStand` im Spiel nicht aufgerufen.
Die Totsteinregel steht jetzt an zwei Stellen. Wer sie ändert, muss beide ändern. Ein Kommentar an beiden Stellen sagt das, und der Test vergleicht sie.

**Gleichheit (geprüft, `tests/punkte-bewertung.js`).** Die Referenz `261884be` läuft in einem eigenen Prozess.
- 2 282 Bretter ergeben dieselbe Punktzahl: künstliche Bretter von dünn bis dicht, tote Gruppen, Gleichstände und 240 Partiestellungen, jedes dazu gedreht oder gespiegelt. Das Brett bleibt unverändert.
- 47 Suchen mit Punktebewertung, je 30 Simulationen, zusammen 1 410, sind gleich in Zug und Text samt Q. Gleich sind auch Zugindex, Besuche und Summe aller 752 Wurzelkandidaten unmittelbar vor der Zugwahl, der Baum darunter und der Folgebaum für die nächste Suche.
  Die vier Strecken enthalten außerdem vier Suchen vor der Umschaltung und fünf Passentscheidungen ohne Suche („der Gegnerzug ist nicht abwendbar“). Auch sie sind gleich, belegen aber nichts über die Punktebewertung. Der Test prüft diese Aufteilung genau.
  Korrektur nach einem Review: Die erste Fassung nannte alle 56 Entscheidungen Suchen mit Punktebewertung und verglich nur den Folgebaum, also das gewählte Kind, nicht die Wurzel.
  Ein Fehler allein an einem nicht gewählten Kandidaten blieb in der alten Fassung grün und wird jetzt rot.
- Einmalig lokal: 92 404 weitere Zufallsbretter gegen die Zählvorschau desselben Stands, keine Abweichung.
- Gegenprobe mit 13 eingebauten Fehlern: Elf findet der Test. Zwei ändern auch an rund 40 000 zusätzlichen Brettern je Fehler nichts: Benson-tote Ketten nicht vorab entfernen und Benson-lebendige nicht eigens als lebend zählen.
  Vermutlich deckt der Rest der Regel beide Fälle mit ab. Bewiesen ist das nicht. Die zwei Schritte bleiben, weil sie zur Regel gehören.

**Zeit (orientierend).** Kurze Probe im Container, kein Ersatz für die Zeitmessung der Vorprüfung nach §2.

| | bisher | neu |
|---|---:|---:|
| `punkteStand`, 160 Partiestellungen ab Zug 210 | 0,40 ms | 0,10 ms |
| Ganzer Zug je Simulation, Zählung an | 1,65 und 1,70 ms | 0,82 und 0,83 ms |
| Zum Vergleich: heutiger Bewerter | 0,68 und 0,73 ms | – |

Die unteren Zeilen stammen aus zwölf Stellungen mit 600 Simulationen, zwei Durchgänge, je Messung ein eigener Prozess.
Die Zählung bleibt also teurer als der heutige Bewerter, in dieser Probe um etwa 15 bis 20 % je Simulation.
Ob sie bei gleicher Suchzeit Punkte bringt, ist damit nicht gemessen.

## Nachtrag 01.01.2027: Umbau für Vorprüfung und Hauptlauf

Hazeberry hat am 01.01.2027 das Go für den restlichen Umbau als Entwurfs-PR gegeben. Vorprüfung, Hauptlauf und Merge sind damit nicht freigegeben. Gemessen wurde nichts.

**Was sich ändert.** `index.html` bleibt unverändert. `ab-harness.js` bekommt die Option `--zeitprotokoll`. Sie schreibt je Zug Beginn und Ende, die unveränderten Zeitmarken der Suche, das wirksame Budget, die wirksamen Parameter,
den Phasenwechsel, die Baumübernahme und den Abbruchgrund in den Rohdump. Ohne die Option bleibt der Rohdump gleich. Alles Übrige ist neu und liegt in `auswertung/punkte-bewertung-stufe2/`.

| Festgelegt | Wert |
|---|---|
| Spiel und Harness beider Seiten, A und C | `640d80f4edefe5974ae33dfdc227f6ccafc0e947`, Prüfsummen in `plan.js` |
| Referenz B | `261884be53f901dfe4de25016cf4b7a6e6b792a6` |
| 120 Suchstellungen | aus den Hauptpartien der Stufe 1, je Startwert höchstens eine, per SHA-256 gelost (Prüfsumme `9f921bcd…`). Auch die Reihenfolge ist gelost |
| Zufallszustände der Suchen | Startwert 33 200 001 plus Nummer der Stellung, für A, B und C gleich |
| Testbretter der Zählfunktion | 1 000 künstliche und 1 200 Rollout-Enden aus Suchen an den 120 Stellungen (Prüfsumme `e217435f…`), Startwert 33 210 001 |
| Aufwärmen | die ersten zwölf Suchstellungen vor jeder Kalibrierung und vor dem Vergleich in jedem der drei Prozesse. Zählfunktion wie in §2 |
| Reihenfolge A/B/C | reihum ABC, ACB, BAC, BCA, CAB, CBA über die gelosten Stellungen, also je 20-mal |

**Drei Workflows, alle nur von Hand und nur von `main`.**
- `punkte-bewertung-stufe2-vorpruefung.yml`: Zählfunktion, zehn Kalibrierjobs, Vergleich auf den Jobs 1 bis 3, Bericht.
- `punkte-bewertung-stufe2-hauptlauf.yml`: 150 Teile, höchstens 20 gleichzeitig, Bericht. Gesperrt, solange in `festlegung.json` der Eintrag aus dem Nachtrag nach der Vorprüfung fehlt. Weitere Grenzen als in §2 lehnt das Werkzeug ab.
- `punkte-bewertung-stufe2-technik.yml`: technischer Stand eines Jobs, Hazeberrys Freigabe für einen angehaltenen Job, Beleg von Hand. Nur der Eigentümer des Repos kann ihn ausführen.

Beide Messworkflows verweigern einen zweiten Lauf mit denselben Startwerten.

**Sicherung.** Jeder Lauf schreibt auf einen eigenen Branch `protokoll/punkte-bewertung-stufe2-<Phase>-<Lauf-ID>`. Jedes Ereignis trägt die Prüfsumme seines Vorgängers, ein Datensatz und seine Abschlussmarke stehen im selben Commit.
Auf diesem Branch liegen die Partien. Das Werkzeug zeigt vor dem Abschluss kein Ergebnis, verhindern kann es einen Blick in den Branch aber nicht. §6 verlangt, dass bis zum Bericht niemand hineinsieht.

**Neustart.** Eine abgelehnte Kalibrierung oder ein Ausfall lässt den Job rot enden. Weiter geht es mit „Re-run failed jobs“, also erst, wenn die übrigen Jobs des Laufs fertig sind. Automatisch startet nichts neu.
Der neue Start klärt zuerst das Ende des vorigen und arbeitet nur weiter, wenn der Ausfall belegt ist.

**Auslegungen, die der Text oben offen ließ.** Hazeberry hat alle sechs am 01.01.2027 bestätigt.
1. **Beleg.** Das Ende eines Starts hat eine von drei Lagen. Maßgeblich sind der Abschlussstatus und die Meldungen von Actions.

   | Lage | Wann | Folge |
   |---|---|---|
   | belegt | Meldung von einer festen Liste (`beleg.js`), etwa Verlust des Runners | Wiederanlauf nach §2 und §6 |
   | ungeklärt | weder belegt noch ausgeschlossen, auch ein Abbruch mit gleichzeitiger Infrastrukturmeldung | der Job hält an, bis Hazeberry im Technik-Workflow einen Beleg mit Link einträgt |
   | ausgeschlossen | Zeitüberschreitung oder Abbruch, nach Meldung oder Abschlussstatus (`timed_out`, `cancelled`) | nach der Registrierung „KEIN URTEIL“, ein Beleg von Hand wird abgelehnt und hebt auch nachträglich nichts auf |

   Nach einer gesicherten Ablehnung oder wenn alles gesichert ist, spielt das Ende keine Rolle mehr (§2, „Abgeschlossen bleibt abgeschlossen“).
2. **Einrichtung.** Scheitert vor jeder Registrierung das Auschecken, die Installation von Node oder die von GNU Go, zählt das als belegter Fehlstart.
3. **Angehalten.** Nach drei Fehlstarts in Folge ist der Job angehalten, bis Hazeberry ihn im Technik-Workflow freigibt. Actions kann ihn vorher technisch noch einmal starten. Erreicht dieser Start das Werkzeug, liest er nur das Protokoll und rechnet nichts.
   Scheitert er schon davor, ist das kein Regelverstoß. Solche Fehlstarts werden getrennt gezählt und im Bericht genannt. Verboten bleibt jede Arbeit ohne Freigabe. Das gilt für Vorprüfung und Hauptlauf.
4. **Abbruch vor der Registrierung.** Endet ein Start durch Zeitüberschreitung oder Abbruch, bevor etwas registriert war, gibt es keinen Versuch, der ungültig werden könnte. Der Job hält wie nach drei Fehlstarts an und braucht die Freigabe.
5. **Erster Zug.** Als erster Zug eines Jobs gilt die Registrierung seines ersten Paars. Ein Ausfall danach zählt als Paarversuch, auch wenn noch kein Stein gesetzt war. Das zählt eher zu viel als zu wenig.
6. **Zählfunktion.** Ihre Messung ist ein eigener Job der Vorprüfung mit denselben Regeln wie die zehn Kalibrierjobs: Registrierung vor Beginn, höchstens zwei Neustarts nach belegtem Ausfall, Fehlstartregel, technischer Fehler ohne Wiederholung. Eine gesicherte Messung wird nie ersetzt.

**Merge.** `640d80f` muss in der Historie von `main` bleiben, das Werkzeug holt Spiel und Harness von dort. Der PR darf deshalb nur mit einem Merge-Commit übernommen werden, nicht mit Squash oder Rebase.

**Korrektur nach dem Review vom 01.01.2027.** In der ersten Fassung (`72e520c`) ließen sich Zeitüberschreitung und Abbruch von Hand nachträglich belegen (R635-01), ein vierter Fehlstart machte den Lauf ungültig (R635-02), und die Messung der Zählfunktion konnte ohne Klärung des vorigen Starts neu beginnen (R635-03).
Die Auslegungen 1, 3, 4 und 6 stehen seitdem in der obigen Form. Gemessen war bis dahin nichts.
Das zweite Review gab `28ffcc8` frei. #635 ist am 01.01.2027 auf Hazeberrys Go mit Merge-Commit `366ace6` gemergt. Der lesbare Bericht der Vorprüfung nannte weitere Fehlstarts noch nicht, das ist danach ergänzt worden: Er führt jetzt je Job Abbrüche, Fehlstarts und abgebrochene Starts auf.

**Geprüft.** `tests/punkte-bewertung-stufe2.js` und `tests/punkte-bewertung-stufe2-auswertung.js` decken die Fälle aus §8 ab, `tests/punkte-bewertung-stufe2-gnugo.js` spielt ein ganzes Testpaar mit echtem GNU Go.
Gegenprobe mit 30 eingebauten Fehlern: 29 finden die Tests, einen davon erst nach einer ergänzten Prüfung. Der letzte ist wirkungslos, weil Kontrollpaare ohnehin kein T bekommen.
Zu den Korrekturen nach dem Review kamen 14 weitere Fehler. Die Tests finden alle, einen davon erst nach einer ergänzten Prüfung. Gegen die erste Fassung schlagen die neuen Tests fehl.

**Nicht geprüft.** Die Workflows sind noch nie in Actions gelaufen. Runnerverluste sind nur nachgestellt, und ob Actions bei einem echten Ausfall genau die Meldungen der Liste zeigt, ist offen. Im Zweifel hält der Job an, statt neu zu spielen.

## Nachtrag 01.01.2027: Ergebnis der technischen Vorprüfung

Hazeberry hat am 01.01.2027 das Go für die technische Vorprüfung gegeben. [Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/53174174405), Lauf-ID 53174174405, lief auf `main` bei `bf3d0576cda943988ca67849d23519d42a6a8d93`, 18:35 bis 18:56 Uhr MEZ, erster Versuch.
Messstand `640d80f4edefe5974ae33dfdc227f6ccafc0e947`, Referenz `261884be53f901dfe4de25016cf4b7a6e6b792a6`, Runnerklasse `ubuntu-24.04`. Prüfprotokoll, Einzelwerte und Bericht liegen unter [`docs/daten/punkte-bewertung-stufe2/vorpruefung-lauf1/`](daten/punkte-bewertung-stufe2/vorpruefung-lauf1/bericht.md).

**Urteil nach §2: bestanden.** Zehn Kalibrierungen abgeschlossen, keine Zielverfehlung, keine über 20 %, Fairnessquotient innerhalb von 0,99 bis 1,01, gleiche Punktzahlen auf allen Brettern. Es gab keinen Abbruch, keinen Fehlstart und keinen Neustart.
Über die Spielstärke sagt das nichts, es wurde keine Partie gespielt.

**Zählfunktion.** 2 200 Bretter (1 000 künstliche, 1 200 Rollout-Enden). Der Median der zehn Quotienten neu durch bisher ist 0,2475, die Zeitersparnis 75,3 %. Je Brett 122,9 statt 497,1 µs.

**Kalibrierung.** Alle zehn haben die Nummer 1 und den Status „bestätigt“.

| Job | CPU | M | T ms | M₂ | Abweichung % |
|---:|---|---:|---:|---:|---:|
| 1 | AMD EPYC 7763 | 3 760,0 | 1 519 | 2 558,5 | 0,0 |
| 2 | AMD EPYC 9V45 | 5 922,0 | 964 | 2 637,5 | 3,1 |
| 3 | Intel Xeon Platinum 8573C | 3 560,0 | 1 604 | 2 554,5 | 0,2 |
| 4 | Intel Xeon Platinum 8573C | 3 067,0 | 1 862 | 2 526,5 | 1,3 |
| 5 | AMD EPYC 7763 | 3 772,5 | 1 514 | 2 556,0 | 0,1 |
| 6 | AMD EPYC 9V45 | 6 335,5 | 902 | 2 609,5 | 2,0 |
| 7 | AMD EPYC 9V74 | 4 773,0 | 1 197 | 2 562,0 | 0,1 |
| 8 | Intel Xeon Platinum 8573C | 3 215,0 | 1 777 | 2 557,5 | 0,1 |
| 9 | Intel Xeon Platinum 8573C | 3 102,5 | 1 841 | 2 586,5 | 1,1 |
| 10 | Intel Xeon 6975P-C | 4 328,5 | 1 320 | 2 576,0 | 0,7 |

- T reicht von 902 bis 1 862 ms, also bis zum 2,06-Fachen. Auf den vier Rechnern mit Xeon 8573C liegt es zwischen 1 604 und 1 862 ms, also bis zu 16 % auseinander. Ein gemeinsames T nach dem geometrischen Mittel hätte den Zielwert rechnerisch um bis zu 30 % unterschritten und um bis zu 44 % überschritten.
- Die größte Abweichung ist 3,1 %. Im anschließenden Vergleich lag der Median der A-Suchen bei 2 572,5, 2 552,5 und 2 557,5 (Jobs 1 bis 3), also 0,5 % über, 3,2 % unter und 0,1 % über M₂.
- Null Zielverfehlungen bei zehn Runnern schließen einen Anteil bis 31 % nicht aus (95-%-Intervall nach Clopper-Pearson).

**Vergleich A/B/C.** Je Variante 360 Suchen auf drei Runnern, alle im Fenster von T bis T + 90 ms, keine am Simulationslimit. Der Fairnessquotient C durch A ist 1,00000, auch auf jedem der drei Jobs.
Das folgt weitgehend aus der Bauart: Die Suche endet nach der Uhr, gemessen wird in ganzen Millisekunden, und alle 720 Suchen von A und C dauerten genau T. Nur 28 Suchen von B lagen 1 ms darüber. Die Prüfung schließt damit Zeitüberziehungen aus. Ein gleicher Suchumfang folgt daraus nicht.

| Quotient der Simulationen je Stellung | Median | P10 | P90 |
|---|---:|---:|---:|
| C/B, Wirkung der schnelleren Zählung | 1,721 | 1,106 | 1,966 |
| C/A, Zählvorschau gegen heute | 0,888 | 0,821 | 0,992 |

Bei gleicher Suchzeit schafft die Zählvorschau im Median also rund 11 % weniger Simulationen als der heutige Bewerter. Ohne die schnellere Zählung wäre der Abstand deutlich größer.
Nachträglich nach Abschnitten getrennt und damit nur beschreibend: C/A hat den Median 0,842 in Zug 201–250, 0,884 in Zug 251–300 und 0,978 ab Zug 301. Ob der Gewinn aus der Zählung den Verlust an Simulationen ausgleicht, ist die Frage des Hauptlaufs.

**Kosten nach §7, neu gerechnet.** Die Suchzahl ist weiter die der Stufe 1. Die Spalten sind das kleinste, das mittlere und das größte gemessene T. Plausibel für den ganzen Lauf ist die mittlere, weil die Rechner gemischt zugeteilt werden.

| Größe | 902 ms | 1 450 ms | 1 862 ms |
|---|---:|---:|---:|
| Späte Suchen, Summe H | 110,3 h | 177,4 h | 227,8 h |
| Kalibrierung und Bestätigung, 150 Jobs | 15,7 h | 18,4 h | 20,5 h |
| Mittlerer Teil, nur späte Suchen | 44,1 min | 70,9 min | 91,1 min |
| Untergrenze bei 20 freien Runnern, nur späte Suchen (H / 20) | 5,5 h | 8,9 h | 11,4 h |
| Gleich lange Teile in acht Wellen, nur späte Suchen | 5,9 h | 9,5 h | 12,1 h |
| Teil mit 400 späten Suchen in jeder seiner 20 Partien | 120,3 min | 193,3 min | 248,3 min |
| Ein zusätzliches Paar, nur späte Suchen | 4,4 min | 7,1 min | 9,1 min |

Dazu kommen diese Posten. Die Zeiten der Stufe 1 stammen aus deren [Rohdaten](daten/punkte-bewertung/lauf1/partien.jsonl.gz).

- Eröffnungen bis Zug 200: 12,4 h. Die 40 Kontrollpartien: 0,4 h.
- Vor- und Nacharbeit an den späten Zügen: überschlägig höchstens 15,6 h. So lange dauerten diese Züge in Stufe 1 insgesamt, einschließlich ihrer 120 Simulationen.
- Einrichtung, Aufwärmen und Sicherung: In der Vorprüfung blieben je Job ohne Vergleich 45 bis 70 s neben der Kalibrierung, für 150 Jobs also rund 1,9 bis 2,9 h. GNU Go, das im Hauptlauf dazukommt, ist darin nicht enthalten.
- Wiederanläufe und abgelehnte Kalibrierungen: nicht vorhersehbar.

Mit dem mittleren T sind das zusammen rund 210 bis 230 Runner-Stunden, bei 20 freien Runnern also mindestens 10,5 bis 11,5 Stunden. In dieser Zeit kann die übrige CI warten.

**Reserve je Job.** In Stufe 1 hatten zehn aufeinanderfolgende Startwerte zusammen höchstens 3 294 späte Suchen. Mit dem größten T wären das 102 Minuten. Auch der ungünstige Fall mit 400 späten Suchen je Partie bliebe mit Kalibrierung, Eröffnungen und Nebenarbeit bei rund 280 von 350 Minuten.
Die Teile müssen nicht kleiner geschnitten werden. Ein deutlich langsamerer Rechner als die zehn gemessenen ist möglich, die Reserve reicht dafür im gewöhnlichen Fall weit.

**Kosten der Vorprüfung.** 1,9 Runner-Stunden über alle Jobs, davon 73,6 Minuten Suchzeit für Kalibrierung und Bestätigung und 24,5 Minuten für den Vergleich.

**Endgültige Grenzen für den Hauptlauf.** Sie bleiben so, wie sie vor der Vorprüfung standen.

| Grenze | Wert | Grund |
|---|---|---|
| Zielgrenze der Kalibrierung | 10 % | Die Abweichungen liegen klar darunter. Enger bringt keine Fairness, weil beide Seiten dasselbe T haben, und könnte bei einem unruhigen Runner unnötige Neustarts auslösen. |
| Obergrenze der Kalibrierung | 20 % | Aus demselben Grund. Kein Wert kam in ihre Nähe. |
| Fairnessquotient | 0,99 bis 1,01 | Gemessen ist 1,00000. Die Grenze fängt Überziehungen durch eine gestörte Seite ab und lässt Luft für einzelne Ausreißer. |
| Runnerklasse | `ubuntu-24.04` | schon bestätigt (§9) |

**Bestätigung und Freigabe.** Hazeberry hat diese Grenzen am 01.01.2027 bestätigt. Sie stehen in `auswertung/punkte-bewertung-stufe2/festlegung.json`. Die Toleranz der Vorprüfung, höchstens eine von zehn Kalibrierungen über 10 %, bleibt bestehen. Im Hauptlauf gilt je Teil die Tabelle der Kalibrierungsversuche aus §2.
**Merge und Hauptlauf bleiben getrennt freigabepflichtig.** Der Merge hebt nur die technische Sperre auf. Der Hauptlauf startet erst auf Hazeberrys gesonderte Freigabe, einmal, auf dem dann aktuellen `main`. Am Werkzeug ändert sich gegenüber der Vorprüfung nur dieser Eintrag, Messstand, Plan und Planprüfsumme (`bfddbb59…`) bleiben gleich. Bis zum Bericht sieht niemand in den Protokollbranch des Laufs (§6).

## Nachtrag 02.01.2027: Ergebnis des Hauptlaufs

Hazeberry am 01.01.2027: „Ich habe es revidiert, dann wieder revidiert, jetzt hast du wieder mein Go“. Auf dieses Go wurde #637 gemergt und der Hauptlauf einmal gestartet.
[Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/53181782730), Lauf-ID 53181782730, lief auf `main` bei `8788e52e2c27a21e01af94ea9b53ca2f5192d678`, vom 01.01.2027, 19:37 Uhr, bis zum 02.01.2027, 07:10 Uhr MEZ, erster Versuch.
Messstand `640d80f4edefe5974ae33dfdc227f6ccafc0e947`, Planprüfsumme `bfddbb59…`, Runnerklasse `ubuntu-24.04`. Bericht, Prüfprotokoll und Rohdaten liegen unter [`docs/daten/punkte-bewertung-stufe2/lauf1/`](daten/punkte-bewertung-stufe2/lauf1/bericht.md).

**Status: gültig.** Alle 1 520 Paare sind da, die 20 Kontrollpaare sind vollständig gleich, 0 Startwerte fielen weg. GNU Go brauchte keine Wiederholung. Es gab keine abgelehnte Kalibrierung, keinen Abbruch, keinen Fehlstart und keinen Neustart.

### Ergebnis

Aus Sicht der Seite mit Zählvorschau, 1 500 Startwerte mit je zwei Partien, 95-%-Intervalle. Entschieden ist vor dem Runden.

| Frage | Ergebnis | Urteil nach §5 |
|---|---:|---|
| Punkte je Partie | +8,00 [+6,99; +9,02] | **hilft bei gleicher Suchzeit** |
| Siegquote in Prozent | 60,2 [58,7; 61,6] | Untergrenze über 48 % |
| Vergleich mit +2 Punkten (nur zur Einordnung) | +8,00 [+6,99; +9,02] | mindestens +2 Punkte belegt |

**Stufe 3 vorschlagen: ja.** Beide Bedingungen aus §5 sind erfüllt. Ein Vorschlag ist keine Freigabe. Der Schalter bleibt aus.

### Was es heißt

**Belegt nach den vorab festgelegten Regeln:** Im Selbstspiel mit gleichem Zeitbudget holt die KI ab Zug 201 mehr Punkte, wenn ihre Suche die Zählvorschau statt des heutigen Bewerters benutzt.
Auch die Siegquote liegt mit ihrem ganzen Intervall über 50 %, verlangt waren mehr als 48 %. Der Gewinn bleibt, obwohl die Zählvorschau in derselben Zeit weniger Simulationen schafft.

**Nicht belegt:**

- **Fremde Gegner und die Aufgabe.** Beides gehört zu Stufe 3. Beide Seiten sind hier dieselbe KI, und die Aufgabe war aus.
- **Das Handy.** Gemessen wurde auf Servern mit einem festen Budget je Zug. Das Spiel verteilt seine Zeit anders. Angeglichen ist nur der Suchumfang der heutigen Seite: im Median 2 638 Simulationen, auf dem Handy waren es 2 559 (ab Zug 81).
- **Warum es hilft.** Vielleicht sieht die Zählvorschau etwas Richtiges, vielleicht bewertet der heutige Bewerter etwas falsch. Der Vergleich trennt das nicht.
- **Was die schnellere Zählung allein beiträgt** (§1). Ein Vergleich ohne sie lief nicht.
- **GNU Go ist Maßstab, keine Wahrheit.**

### Beschreibend, ohne Urteil

| Aufschlüsselung | Startwerte | Punkte je Partie | Siegquote in Prozent |
|---|---:|---:|---:|
| Zählvorschau spielt Schwarz | 1500 | +10,65 [+8,33; +12,86] | 62,9 [60,1; 65,6] |
| Zählvorschau spielt Weiß | 1500 | +5,35 [+3,02; +7,72] | 57,5 [54,6; 60,3] |
| Abstand nach Zug 200: bis 10 Punkte | 428 | +8,67 [+6,76; +10,51] | 61,1 [58,4; 63,8] |
| Abstand nach Zug 200: über 10 bis 30 Punkte | 562 | +7,79 [+6,16; +9,45] | 60,2 [57,9; 62,6] |
| Abstand nach Zug 200: über 30 Punkte | 510 | +7,67 [+6,14; +9,30] | 59,4 [57,2; 61,7] |

Bei den Farben sind Komi und Farbvorteil enthalten, erst das Mittel beider Partien hebt sie auf.

- **Je Startwert:** 1 020 mit mehr Punkten für die Zählvorschau, 444 mit weniger, 36 gleich. Streuung 19,0 Punkte.
- **Simulationen:** im Median 2 324 mit Zählvorschau, 2 638 mit dem heutigen Bewerter, also das 0,88-Fache. In der Vorprüfung lag der Median des Verhältnisses je Stellung bei 0,888.
- **Schlusszählung des Spiels** statt GNU Go: +8,17 [+7,15; +9,19]. In 5 Startwerten nennt sie in mindestens einer Partie einen anderen Sieger.
- **Länge:** im Mittel 375 Züge, höchstens 491.
- **Erster Pass ab Zug 201:** mit Zählvorschau im Mittel bei Zug 344, mit dem heutigen Bewerter bei Zug 324. In Stufe 1 lagen beide fast gleichauf (332 und 329).
- **In Elo umgerechnet** sind 60,2 % Siege rund 72 Elo (61 bis 82). Das ist nur eine andere Schreibweise derselben Zahl.
- **Gleiche Eröffnungen:** Die 1 500 Startwerte führen nach 80 Zügen zu 1 150 verschiedenen Stellungen, die häufigste kommt 18-mal vor. Die Intervalle ziehen ganze Gruppen und berücksichtigen das.

**Zwei Hypothesen daraus, ungeprüft:**

- **Mehr Suche verstärkt den Unterschied der Bewerter.** In Stufe 1 waren es mit 120 Simulationen +1,62 Punkte [+0,80; +2,41], hier rund fünfmal so viel. Die beiden Läufe unterscheiden sich aber auch in Startwerten und Zeitregel, und ein direkter Vergleich war nicht festgelegt.
- **Ein Teil des Gewinns kommt vom späteren Passen.** Wer länger weiterspielt, während der andere passt, kann noch Punkte holen. Wie viel das ausmacht, ist nicht gemessen.

### Zeit und Aufwand

| Bewerter | Suchen | T bis T + 90 ms in % | am Simulationslimit | P99 Überziehung ms | Maximum ms | Suchzeit / T |
|---|---:|---:|---:|---:|---:|---:|
| Zählvorschau | 233763 | 99,87 | 307 | 0 | 5 | 0,9995 |
| heute | 213315 | 99,73 | 581 | 0 | 2 | 0,9989 |

- **Fairnessquotient:** 1,00055, zulässig 0,99 bis 1,01. Je Job 0,9981 bis 1,0044, 0 von 150 außerhalb.
- **Kalibrierungen:** 150, alle im ersten Versuch freigegeben. T von 875 bis 1 857 ms, größte Abweichung vom Zielwert 6,2 %.

| Planung nach §7 und dem vorigen Nachtrag | geschätzt | tatsächlich |
|---|---:|---:|
| Runner-Stunden, alle Jobs | 210 bis 230 | 211,9 |
| Laufzeit bei 20 freien Runnern | mindestens 10,5 bis 11,5 h | 11 h 33 min |
| Streuung je Startwert | 15,9 Punkte | 19,0 Punkte |
| Halbe Breite des Punkteintervalls | 0,80 Punkte | 1,01 Punkte |

Von den 211,9 Stunden entfielen 19,8 auf Kalibrierungen und 188,4 auf Partien. Verworfene Arbeit gab es nicht. Der längste Teil dauerte 115 von 350 erlaubten Minuten.

**Abweichung vom Ablauf.** Der Ergebnisbranch enthielt die Einzelmessungen der Kalibrierungen nicht, sie standen nur im Protokollbranch. Sie liegen jetzt als `kalibrierungen.jsonl.gz` bei den Daten, damit M, T und M₂ auch ohne den Branch nachrechenbar bleiben.
Die übrigen fünf Dateien sind bytegleich mit dem Ergebnisbranch.

**Nachgerechnet.** Ein getrennt geschriebenes Skript mit eigenen Spielregeln spielt alle 3 040 Partien nach. Zugfolgen, Endstellungen, Gefangene, Budgets, Zähler und die Gleichheit bis Zug 200 stimmen. Es kommt für jeden Startwert auf dieselben Punkte und Siege, auf dieselben 1 150 Gruppen,
dieselben Mittelwerte und denselben Fairnessquotienten. Alle 150 Werte von M, T und M₂ ergeben sich aus den Einzelmessungen. Im Protokollbranch stimmen alle 3 170 Prüfsummen. Mit einer Formel statt der Ziehungen lauten die Intervalle [+6,98; +9,02] und [58,7; 61,7].
Die Urteile von GNU Go sind übernommen, nicht wiederholt. Beide Rechnungen stammen von Claude, ein fremdes Review ersetzt das nicht. Dass aus den Rohdaten derselbe Bericht entsteht, prüft ein Test.

### Weiter offen

- **Stufe 3:** gegen GNU Go und Fuego, dazu die Frage, ob die Aufgabe noch passt ([Stufe 1, §3](punkte-bewertung-vorabfestlegung.md)). Sie braucht eine eigene Vorabfestlegung und ein eigenes Go. Ohne sie bleibt der Schalter aus.
- **Zusammenhang mit K3, weiter nur eine Hypothese:** Dort verliert mehr Suche ab Zug 101 Punkte (`docs/skalierung.md` §6). Eine schwache späte Bewertung würde dazu passen. Gezeigt ist es nicht, denn hier wurden zwei Bewerter verglichen und nicht zwei Suchmengen.
