<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Stufe B – Welche KI-Züge bewertet KataGo günstiger?

Vorabfestlegung aus #512, Umsetzung aus #513 (§8). Die Zeitprobe und
der Hauptlauf sind abgeschlossen. [Lauf 2](#9-ergebnis-von-lauf-2)
spricht bei beiden Gegnern dafür, zuerst die Aufnahme der Züge in die
Kandidatenliste zu untersuchen. Das Spiel bleibt unverändert.

## 1. Was soll die Diagnose entscheiden?

In [Stufe A](katago-gebiet-vorabfestlegung.md) sank der geschätzte Vorsprung
zwischen Halbzug 100 und 200 in den Partien gegen GNU Go stärker als gegen
Fuego. Am Rand sank der geschätzte Besitz in beiden Beständen
([Lauf 49472614935](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49472614935)).
Beide Spieler trugen zu diesen Verläufen bei.

Jetzt vergleichen wir **auf demselben Brett vor einem KI-Zug** die tatsächlich
gespielte Fortsetzung mit einem Vorschlag von KataGo. Wo liegt der größere
mittlere Punktevorteil des Vorschlags, jeweils bezogen auf alle ausgewählten
Entscheidungen eines Gegners?

- Der vorgeschlagene Stein fehlt unter den Wurzelkindern der KI.
- Er ist vorhanden, die KI wählt aber einen anderen Zug.

Das lenkt eine spätere Untersuchung auf die Aufnahme von Kandidaten oder
auf die Auswahl unter ihnen. Für vorhandene Alternativen betrachten wir
Startgewichte, übernommene Statistik und neue Besuche. Eine geringe Besuchszahl
kann auch aus einer schlechten Bewertung folgen. Ein ursächlicher Effekt
eines höheren Startgewichts wäre in einem getrennten Versuch zu prüfen.

## 2. Material und vorab bestimmte Auswahl

Die beiden D-Archive von [Muster ohne Vorgabe](muster-ohne-vorgabe.md)
mit den SHA-256 aus [Stufe A §7](katago-gebiet-vorabfestlegung.md#7-bezugswerte-und-kontrolle-der-eingaben).
Je Gegner 480 Partien. Paar p enthält die Nummern 2p−1 (KI Weiß) und
2p (KI Schwarz) für **beide** Gegner. Damit umfasst ein Block vier Partien.
Wir verwenden weder den Ausgang noch die gemessene Veränderung zur Auswahl.

1. Sortiere p = 1 bis 240 aufsteigend nach SHA-256 der ASCII-Zeichenfolge
   `gebiet-b/paar/{p}`, bei Gleichheit nach p. Zahlen dezimal ohne führende
   Nullen, keine Leerzeichen oder Zeilenenden. Die ersten 24 Blöcke sind
   in dieser Reihenfolge
   `181, 155, 98, 130, 90, 30, 170, 224, 144, 133, 140, 39, 76, 105, 139, 157, 218, 199, 80, 63, 128, 78, 231, 230`.
2. Je Partie eine KI-Entscheidung aus jedem Fenster 101–120, 121–140,
   141–160, 161–180 und 181–200. Für Fenster j = 0 bis 4 ist k der
   ganzzahlige Wert von SHA-256(`gebiet-b/zug/{p}/{j}`) in Big-Endian
   modulo 10. Das ergibt für Schwarz den Halbzug 101 + 20j + 2k und
   für Weiß 102 + 20j + 2k. Beispiel p = 181 ergibt k = 3, 9, 8, 7, 6.
   Bei Halbzug t besteht die Ausgangsstellung aus genau t−1 Halbzügen.
3. Das ergibt 96 Partien und 480 Entscheidungen, je Gegner 240, je
   Gegner und KI-Farbe 120. Pässe bleiben in der Auswahl. Keine Ersetzung.
   Die drei ersten Blöcke werden zur Kontrolle wiederholt (§7).

Die Auswahl ist kleiner als in Stufe A und schließt beide Farben ein.
Die alten [P2-Daten](diagnose-p1p2.md) allein genügen hier nicht. Sie
enthalten nur Schwarz in der damaligen Stichprobe und andere Zeitpunkte.

## 3. Historische Engine und Nachspiel

Messstand der gespielten KI ist `e40d82eb140099701d7fc4f275be275e06c374d6`.
Dateien per `git show` aus diesem Commit lesen und vor jedem Eingriff prüfen.

| Datei | SHA-256 |
| --- | --- |
| index.html | `790872377c9107d151d67ba496397599be44c76220de2477a085c9efabaf2cc5` |
| gnugo-duell.js | `51645f9ff2d7571b4bdb14c3afea31bd1771858e863e3d95f3ef08509c3865aa` |

Maßgeblich ist der damalige Duellablauf. Als Vorlage dient
[das Wurzelnachspiel](../auswertung/diagnose/wurzel-replay.js).
Jede Partie von vorn in einem frischen Prozess bis einschließlich Halbzug
200 spielen. Gegnerzüge kommen aus dem Archiv. Alle eigenen Züge mit
`getAIMove` erzeugen und vor dem Setzen gegen das Archiv prüfen, auch
vor 101 und zwischen Messpunkten. Keine Fortsetzung nach einer Abweichung.

- Zufallsstrom `mulberry32(p.seed)` einmal pro Partie. Leeres Brett,
  Schwarz beginnt, Komi 7,5, keine Vorgabe, historischer Partiereset
  einschließlich Krisendauer. Parameter der damaligen Datei plus
  `adaptiveBudgetEnabled=0`, `vorgabeSteine=0` und archiviertes `ki`
  (120 feste Simulationen, Aufgabe aus). Stufe hard, kein zusätzliches
  `extra`, kein externes Policy-Netz. Keine heutigen Defaults ergänzen.
- Gefangene, letzter gesetzter Stein, Ko, Hash-Historie, Pässe, Gedächtnis
  des Endspiel-Netzes und übernommener Suchbaum laufen wie im Duell mit.
  Die Legalität zusätzlich anhand der Brettbelegung wie in Stufe A prüfen.
- Nur lesende Messanker in einer Kopie. Jeder Anker muss genau einmal
  vorkommen. Vor der ersten Simulation nach `_frischeWurzel` bzw. Neubildung
  alle tatsächlichen Kinder in Listenreihenfolge mit Index, Prior P,
  Besuchen N₀ und Wertsumme W₀ **kopieren**. Am Ende vor der Wahl von
  `bm` N₁ und W₁ kopieren. Neue Besuche = N₁ − N₀. Q = W₁/N₁ aus KI-Sicht
  nur bei N₁ > 0. Vor und nach `endspielNetzWurzel` zusätzlich die
  Kandidatenreihenfolge und den Netzstatus sichern.
- Je Wurzel 1 bis 16 eindeutige legale Kinder. Mit der Liste nach dem
  Netz abgleichen. P endlich und nichtnegativ, Summe 1 mit Toleranz
  10⁻⁶. W endlich. N ganzzahlig, 0 ≤ N₀ ≤ N₁, Summe der neuen Besuche
  exakt 120. Der erste Zug mit maximalem N₁ muss bei regulärer MCTS-Wahl
  der gespielte sein. Ein früher Rückgabepfad vor der Suche braucht einen
  expliziten Grund. Ein fehlender Messanker zählt nicht als frühe Rückgabe.

## 4. KataGo schlägt vor und bewertet anschließend beide Züge

Programm, Netz, Prüfsummen, Lizenzprüfung und Konfiguration aus
[Stufe A](../.github/workflows/katago-gebiet.yml) auf `1de7e745`.
KataGo 1.18.1, Eigen AVX2, kata1-b18c384nbt-s9996604416-d4316597426,
19×19, chinesische Regeln, 7,5 Komi, 64 Besuche **pro Anfrage**,
`reportAnalysisWinratesAs = BLACK`. Immer die vollständige Zugfolge ab
leerem Brett mit Farben und Pässen übergeben. Keine späteren Archivzüge.

1. In der Ausgangsstellung eindeutig `moveInfos.order == 0` wählen (K).
   Das ist KataGos bevorzugter Spielzug bei diesem Budget. Er muss nicht
   den höchsten geschätzten Punktevorsprung haben. A ist der Archivzug.
2. Ist K = A, beträgt die Differenz exakt null. Andernfalls separat
   die Stellung nach K und die Stellung nach A analysieren. Jeweils
   **nur** den betreffenden Zug an dieselbe Vorgeschichte anhängen.
   Beide Male ist danach der Gegner am Zug. Pro Block die Vorschläge
   und die beiden Gruppen von Folgeanalysen in drei getrennten frischen
   Prozessen berechnen. Keine Wiederverwendung des Auswahlbaums. Leere
   Gruppen entfallen. Anfragen nach Gegner (g, f), Nummer und t sortieren.
3. Für beide Folgestellungen `rootInfo.scoreLead` auslesen, für die
   weiße KI das Vorzeichen umkehren. **Δ = Vorsprung nach K minus
   Vorsprung nach A**. Positive Werte begünstigen K. Negative Werte
   bleiben erhalten. Weder abschneiden noch nachträglich den besseren
   Zug als K einsetzen. Keine Subtraktion der beiden Bewertungen aus
   der Vorschlagsliste mit unterschiedlich vielen Besuchen.
4. Ein einzelner Pass ist eine reguläre Fortsetzung. Endet bei K ≠ A
   eine Variante durch den zweiten Pass, als Sonderfall „Partieende“
   ausweisen. Keine fiktive Weitersuche und kein geschätztes Δ für
   diesen Fall. Sein Beitrag zu den beiden in §5 verglichenen Klassen
   entfällt, die Entscheidung bleibt im Gesamtnenner.
5. IDs je Block, Partie, t, Rolle und Wiederholung eindeutig. Zugzahl,
   Seite am Zug, Legalität beider Varianten, endliche Zahlen, mindestens
   64 gemeldete Wurzelbesuche und keine Warnungen oder Fehler prüfen.
   Scheitert eine der beiden Regelprüfungen, ist das ein Fehler. Kein Wechsel auf `order == 1`.

## 5. Hauptvergleich

Jede Entscheidung erhält genau eine Klasse in folgender Priorität.

| Klasse | Bedingung |
| --- | --- |
| Gleich | K = A, auch wenn beide denselben Pass wählen |
| Partieende | Sonderfall aus §4 Nr. 4 |
| Pass | Genau einer von K und A passt |
| Ohne Suche | Unterschiedliche Steinzüge, reguläre frühe Rückgabe ohne Wurzel |
| Fehlt | Unterschiedliche Steinzüge mit Wurzel, K fehlt unter den Kindern |
| Vorhanden | Unterschiedliche Steinzüge mit Wurzel, K ist unter den Kindern |

Je Gegner Zahl und Anteil aller Klassen, außerdem Zahl der auswertbaren
Δ, deren Mittel und Median pro Klasse. Bei leerem Nenner entfällt die
Kennzahl. Für „Fehlt“ und „Vorhanden“ jeweils **Summe der vorzeichenbehafteten
Δ dieser Klasse geteilt durch alle 240 Entscheidungen**. So stehen häufige
kleine und seltene große Abweichungen auf derselben Skala. Die Beiträge
sind Punkte je ausgewählter Entscheidung. Sie lassen sich über abhängige
Brettstellungen nicht zu einem vermeidbaren Partieverlust aufsummieren.

Hauptgröße je Gegner ist der Beitrag „Fehlt“ minus Beitrag „Vorhanden“.
Direkt auf Blockebene differenzieren. Deskriptive 95-%-Perzentilintervalle
für beide Beiträge und ihre Differenz, 10 000 Ziehungen mit Zurücklegen
über die 24 vollständigen Blöcke nach dem Verfahren aus Stufe A §9
(Seed 11260001, gleiche Blockfolge für beide Gegner). Keine Behandlung
der 480 Entscheidungen als unabhängig.

Ein Intervall der Differenz ganz über null spricht für die weitere Prüfung
der Kandidatenaufnahme, eines ganz unter null für die Auswahl in der Suche.
Dazu muss auch das Intervall des größeren Beitrags ganz über null liegen
und die Richtung die Kontrolle in §7 bestehen. Sonst bleibt die Priorität
offen. Bei abweichenden Hinweisen je Gegner getrennt berichten. Keine
automatische Änderung am Spiel und kein Nachweis eines Programmfehlers.

## 6. Ergänzende Fragen

- Für „Vorhanden“ P, Rang nach P (absteigend, Gleichstand nach
  Listenposition), N₀, neue Besuche, N₁ und Q für K und A nebeneinander.
  Ranggruppen 1, 2–4, 5–8, 9–16 für K. Je Gruppe Anzahl, mittleres Δ,
  Median der neuen Besuche und Anteil ohne neuen Besuch. Immer auch
  angeben, bei wie vielen Wurzeln mindestens ein Kind N₀ > 0 hatte.
- Für „Fehlt“ unterscheiden, ob K schon vor dem Netz außerhalb der
  ersten 16 lag, durch das Netz herausfiel oder ganz von der bewerteten
  Liste fehlte. Dazu zuerst „fehlte in der gesamten Liste vor dem Netz“
  prüfen, dann den Rang. Keine erfundene Null für P oder Q.
- Klassen und Beiträge zusätzlich nach KI-Farbe, den drei Abschnitten
  101–120, 121–160, 161–200 und nach **Lage des vorgeschlagenen Steins**
  (Linien 1–3 bzw. Innenraum, Pass separat). Nenner jeweils alle
  Entscheidungen der betreffenden Teilgruppe. Kreuztabelle der Lage von
  A und K. Der Ort des Zugs und der Ort einer Besitzänderung sind
  verschiedene Größen. Diese Aufteilung beschreibt, wo KataGo spielen
  würde. Sie belegt keine lokale Ursache für die Besitzänderung.
- Die zehn größten positiven Δ je Gegner mit Partie, Halbzug, Farben,
  Koordinaten, Wurzelstatistik und beiden Bewertungen zum Nachsehen
  angeben. Bei Gleichstand kleinere Partienummer, dann früherer Zug.
  Diese Beispiele ersetzen keine Häufigkeitsschätzung.

## 7. Kontrollen, Kosten und Freigabe

Die ersten drei ausgewählten Blöcke (181, 155, 98) mit neuen Prozessen
im selben Job je Block komplett wiederholen. Die historischen KI-Züge
und Messwerte der Wurzel müssen identisch sein. Für KataGo Wechsel von K,
Klassenwechsel, Zahl beiderseits bewertbarer Fälle sowie mittlere und
maximale absolute Abweichung von Δ berichten. Bei Ersatz der Erstwerte
durch die Wiederholungen beide Beiträge und ihre Differenz neu bestimmen.
Ein Vorzeichenwechsel einschließlich Übergang von oder zu null beim
größeren Beitrag oder bei der Differenz macht die Priorität für diesen
Gegner instabil. „Größer“ bezieht sich hier auf die Erstwerte. Keine doppelte Zählung.

Vor dem Hauptlauf eigene Zeitprobe mit dem ersten Block und seiner
Wiederholung, mit und ohne Messanker für das historische Nachspiel.
Keine Veröffentlichung von Zwischenergebnissen zur Rangfolge der Klassen.
Bei einem technischen Fehler erst die Ursache beheben und die Kontrolle
wiederholen. Der Hauptlauf erfasst diesen Block neu. Keine nachträgliche
Auswahl nach Resultaten der Probe.

Höchstens 540 Vorschlagsanfragen und 1 080 Folgeanfragen einschließlich
Kontrollen. Hochgerechnet aus etwa 117 Sekunden pro 20 Anfragen in
Stufe A wären das rund 2,6 Jobstunden für KataGo. Hinzu kommen das
Nachspielen und die Einrichtung. Die Laufzeit verschiedener Anfragetypen
ist noch ungemessen. Budget und Jobaufteilung nach der Probe vor Freigabe
festhalten.

Gültig nur bei vollständiger, eindeutiger Auswahl, bestandenen Prüfungen
aus §§2–4, korrekten Summen und vollständiger Kontrolle. Sonst **KEIN URTEIL**
mit Grund, betroffenem Schlüssel, gesicherten Teildaten und rotem Lauf.
Schwankungen von KataGo allein machen den Lauf nicht ungültig. Bericht,
maschinenlesbare Ergebnisse, Auswahl, Rohantworten, Replay-Protokolle,
Versionen, Prüfsummen, CPU und Versuch je Block sichern. Netzgewichte
verbleiben auf dem Runner.

Diese Diagnose betrifft die historische KI gegen zwei konkrete Gegner.
Ein Vergleich mit dem heutigen Browser, eine Messung der Spielstärke
und Änderungen an der Engine liegen außerhalb dieses Entwurfs.

## 8. Umsetzung vor der Zeitprobe

Der [Workflow](../.github/workflows/katago-zugdiagnose.yml) läuft nur manuell
auf `main`. Beide Aufträge haben einen eigenen Berichtsjob. Nach der Probe
sind Laufzeit, Budget und Jobaufteilung vor der Freigabe des Hauptlaufs
zu prüfen. Der Workflow startet keinen Folgeauftrag.

| Auftrag | Analysejobs | Umfang | Ausgabe |
| --- | ---: | --- | --- |
| `zeitprobe` (Vorauswahl) | 1 | Block 181 zweimal, je vier Partien mit und ohne Messanker | Zeiten, Prüfstatus und Actions-Artefakte |
| `hauptlauf` | 24 | je ein Block, die ersten drei mit Wiederholung im selben Job | Bericht, JSON, Rohdaten und Ergebnisbranch |

Die Zeitprobe nennt für jeden Durchgang die Sekunden für das Nachspiel
mit und ohne Anker und für die drei Gruppen von KataGo-Anfragen. Sie
veröffentlicht keine Klassenrangfolge. Gemessen wird ab dem jeweiligen
Prozessstart einschließlich Laden. Checkout, Installation, Prüfung und
Artefakttransport kommen zur Jobdauer hinzu. Ein leeres Anfragepaket
startet keinen KataGo-Prozess.

### Nachspiel und Zuordnung

[replay.js](../auswertung/katago-zugdiagnose/replay.js) lädt per Git die
beiden in §3 festgelegten Dateien. Da das historische Duell keinen
Zugkontext übergibt, prüft das Replay vor dem ersten Zug, ob
`passNachGegnerpass` fehlt oder auf 0 steht. Das Replay ist damit als
Aufrufer mit Wächter im Passregeltest T-PR1 eingetragen.
Die Messanker lesen die legale Liste
vor den Filtern, die Reihenfolge beiderseits des Netzeingriffs sowie die
Wurzelwerte vor und nach den Simulationen. Als Nachweis dienen die
KI-Züge bis einschließlich 200 und für die fünf Messpunkte die
Brettbelegung und Messwerte. Beim Lauf ohne Anker werden nur die Züge
verglichen. Der historische Code kann vor der Suche passen.
Fehlt bei einem Steinzug die erwartete Wurzel, ist das auf diesem
Stand ein Fehler. Die Klasse „Ohne Suche“ bleibt im Bericht ausgewiesen.

[diagnose.py](../auswertung/katago-zugdiagnose/diagnose.py) verwendet
die Archiv-, Prüfsummen- und Nachspielfunktionen von Stufe A. Es prüft
die Legalität des KataGo-Vorschlags anhand der ungefilterten legalen
Liste und spielt die Züge einschließlich der Alternativen unabhängig
auf dem Brett nach. Die Anfragen an KataGo sind nach Block, Durchgang,
Gegner, Nummer, Halbzug und Rolle benannt. Die Rolle v bezeichnet den
Vorschlag, K und A die Folgestellungen. Die Reihenfolge der Antworten
darf abweichen. Bei Gleichheit fehlt beiden Folgestellungen ein eigener
Wert, Δ ist null. Bei Partieende fehlt auch Δ.

### Kontrolle und Ausgabe

[lauf.py](../auswertung/katago-zugdiagnose/lauf.py) sichert pro Block und
Durchgang eine komprimierte JSON-Datei mit den archivierten Präfixen,
Protokollen, KataGo-Anfragen und Antworten sowie Zeit- und Herkunftsdaten.
Der Berichtsjob erzeugt die erwartete Auswahl und sämtliche Anfragen
erneut, prüft die gespeicherten Antworten und vergleicht bei Wiederholung
die vollständigen Replay-Protokolle einschließlich der übernommenen
Statistik. Die Kontrollen gehen nur in den Ersatzvergleich ein.

[auswertung_b.py](../auswertung/katago-zugdiagnose/auswertung_b.py) zieht
für jedes Intervall die gleichen Blocknummern mit der Funktion aus Stufe A.
`bericht.md` zeigt die wichtigsten Tabellen. `ergebnis.json` enthält im
Hauptlauf zusätzlich die Einzelentscheidungen mit K und A nebeneinander
und alle Klassenzahlen je Teilgruppe. Anteile sind Bruchteile von 0 bis 1.
Q fehlt bei null Besuchen. Die Beispiele umfassen höchstens zehn positive
Differenzen je Gegner, auch bei weniger als zehn Treffern.

Der Hauptlauf sichert die Dateien einschließlich `rohdaten.tar` unter
`docs/daten/katago-zugdiagnose/lauf<N>/` auf
`ergebnisse/katago-zugdiagnose-lauf<N>`. N ist die Workflow-Nummer und
zählt Zeitproben mit. Bei erneutem Versuch kommt `-versuch<M>` hinzu.
Bei ungültigen Daten sichert der Berichtsjob den Grund und die verfügbaren
Teildaten, anschließend wird er rot.

Die [Tests](../auswertung/katago-zugdiagnose/test_diagnose.py) prüfen einen
historischen Einzelzug mit und ohne Anker. Der vollständige Ablauf wird
mit künstlichen Zügen, Replay-Protokollen und KataGo-Antworten geprüft.
Das belegt weder die Reproduktion vollständiger Archivpartien noch die
Funktion des neuen Workflows mit echtem KataGo auf Actions.

## 9. Ergebnis von Lauf 2

**Bei beiden Gegnern hat die Kandidatenaufnahme Vorrang für die weitere
Untersuchung.** In 337 der 480 Entscheidungen fehlte KataGos Vorschlag
unter den Wurzelkandidaten der historischen KI. In 316 dieser 337 Fälle
stand der Zug schon vor dem Netzeingriff hinter Rang 16.

[Hauptlauf 49513404365](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49513404365)
auf `f471a60` · [Bericht](daten/katago-zugdiagnose/lauf2/bericht.md) ·
[Einzelergebnisse](daten/katago-zugdiagnose/lauf2/ergebnis.json) ·
[Rohdaten](daten/katago-zugdiagnose/lauf2/rohdaten.tar)

### Umfang und Kontrolle

Die [Zeitprobe](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49510184818)
auf demselben Stand spielte Block 181 zweimal mit und ohne Messanker
nach. Die KI-Züge stimmten bis Halbzug 200 mit dem Archiv überein.
Der Analysejob dauerte 14 Minuten und 10 Sekunden. Für den Hauptlauf
blieb es bei 64 Besuchen je KataGo-Anfrage und 24 Analysejobs mit je
einem Block. Block 181 wurde neu erhoben.

Der Hauptlauf ist gültig. Er umfasst 96 Archivpartien der KI auf
`e40d82e` mit 120 Simulationen ohne Vorgabe. Aus den Halbzügen 101 bis
200 gingen je Partie fünf Entscheidungen ein, je Gegner 120 mit Schwarz
und 120 mit Weiß. Die 60 Wiederholungen aus drei Blöcken zählen separat.

### Wo fehlte der Vorschlag?

| Gegner | Fehlt | Vorhanden, anderer Zug gespielt | Gleich | Gesamt |
| --- | ---: | ---: | ---: | ---: |
| GNU Go | 170 | 55 | 15 | 240 |
| Fuego | 167 | 48 | 25 | 240 |

Die übrigen Klassen aus §5 blieben leer. Bei den fehlenden Vorschlägen
zeigt die Liste vor dem Netzeingriff, wo sich die Auswahl verengte.

| Gegner | Hinter Rang 16 | Gar nicht gelistet | Erst durch das Netz herausgefallen |
| --- | ---: | ---: | ---: |
| GNU Go | 159 | 8 | 3 |
| Fuego | 157 | 6 | 4 |

### Wie groß waren die Beiträge?

Δ ist der von KataGo geschätzte Vorsprung der KI nach dem Vorschlag K
abzüglich des Vorsprungs nach dem gespielten Zug A. Beide Folgestellungen
erhielten dasselbe Suchbudget. Bei gleichem Zug gilt Δ = 0. Die Beiträge
enthalten auch negative Δ und beziehen sich jeweils auf **alle 240
Entscheidungen je Gegner**. Die deskriptiven 95-%-Intervalle beruhen auf
10 000 Bootstrap-Ziehungen über die 24 Blöcke (§5).

| Gegner | Fehlt | Vorhanden | Fehlt minus Vorhanden |
| --- | ---: | ---: | ---: |
| GNU Go | 5,6964 [3,9451 bis 7,8673] | 1,8375 [0,9274 bis 2,9762] | +3,8589 [1,7588 bis 6,1833] |
| Fuego | 8,6028 [6,6107 bis 10,7018] | 2,1087 [1,2472 bis 3,0868] | +6,4941 [3,9149 bis 9,0788] |

Gegen GNU Go erklärt vor allem die Häufigkeit den größeren Beitrag.
Innerhalb der jeweiligen Klasse betrug das mittlere Δ fast gleich viel
(8,0420 Punkte bei „Fehlt“ und 8,0183 bei „Vorhanden“). Gegen Fuego
fehlte der Vorschlag ebenfalls häufiger und das mittlere Δ war in diesen
Fällen größer (12,3633 gegenüber 10,5436 Punkten).

In den Wiederholungen blieben die historischen KI-Züge und die Messwerte
der Wurzel gleich. KataGo wechselte seinen Vorschlag gegen GNU Go in 7
von 30 Fällen, gegen Fuego in 1 von 30. Die Klasse wechselte dabei viermal
bzw. einmal. Ersetzt man die Erstwerte durch die Kontrollen, bleibt die
Differenz positiv (+3,8288 bzw. +6,4007 Punkte). Auch der Beitrag „Fehlt“
bleibt jeweils positiv. Damit ist die Priorität nach §§5 und 7 stabil.

Die naheliegende Anschlussfrage ist, weshalb so viele Vorschläge bereits
vor dem Netz hinter Rang 16 liegen. Ob eine andere Rangfolge oder eine
breitere Suche die KI bei gleichem Budget stärkt, bleibt offen. Die
Punktunterschiede lassen sich weder zu einem Partieverlust addieren noch
einer bestimmten Gebietsänderung aus Stufe A zuordnen. Der Befund gilt
für die historische KI und die untersuchten Archivstellungen.
