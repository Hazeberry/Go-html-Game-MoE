<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Stufe D – Welche Teile der Zugbewertung halten KataGos Vorschläge zurück?

Vorabfestlegung im Anschluss an die [Rangdiagnose, Stufe C §10](katago-rangdiagnose-vorabfestlegung.md#10-ergebnis-von-lauf-1).
Gegenstand ist die historische KI auf `e40d82e`. Umsetzung und Messlauf
in GitHub Actions brauchen jeweils eine eigene Freigabe. Das Spiel bleibt
unverändert.

## 1. Hauptfrage

Bei 235 Entscheidungen lag KataGos Vorschlag K vor dem Endspielnetz auf
Rang 33 oder weiter hinten und fehlte anschließend unter den 16 Kindern
der Suche. Bei beiden Gegnern trug diese Gruppe mehr zur geschätzten
Punktdifferenz bei als die Ränge 17–32.

**Welcher Bestandteil der Bewertung erklärt im Mittel den größten Teil
des Rückstands von K gegenüber dem Zug auf Rang 16 vor dem Netz?**

Rang 16 markiert die ursprüngliche Auswahlgrenze. Der später gespielte
Zug A kann weit davor liegen oder erst durch das Netz in die Auswahl
kommen. Daher dienen K und der Zug auf Rang 16 als Hauptvergleich.
Ergänzend prüfen wir, ob K nach Weglassen eines einzelnen Beitrags für
alle Kandidaten tatsächlich unter die ersten 16 käme und dort nach der
Netzauswahl bliebe.

Der Abstand wird in **Bewertungseinheiten der KI** gemessen. KataGos
Punktdifferenz Δ aus Stufe B vergleicht K mit A. Für den Zug auf Rang 16
liegt keine systematische KataGo-Bewertung vor. Die Zerlegung verteilt
deshalb keine verlorenen Spielpunkte auf einzelne Merkmale.

## 2. Auswahl und Quellen

Die beiden folgenden Dateien aus [Stufe C, Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49537407061)
sowie die beiden Dateien aus [Stufe C §2](katago-rangdiagnose-vorabfestlegung.md#2-feststehende-eingaben)
mit den dort festgelegten SHA-256 verwenden. Alle Prüfsummen gelten für
die Dateibytes vor dem Einlesen.

| Datei aus Stufe C | SHA-256 |
| --- | --- |
| [faelle.csv](daten/katago-rangdiagnose/lauf1/faelle.csv) | `0455f601f855250f76114294cfae9b0dd85beeed1b0dff95dc57b94419cac639` |
| [ergebnis.json](daten/katago-rangdiagnose/lauf1/ergebnis.json) | `6f25c6619d027a4e72b08f092825c99455ea8611db67fe83d377c5283f7cd8d8` |

Vollständiger Schlüssel ist Block, Durchgang, Gegner, Partienummer und
Halbzug. Die 480 Hauptentscheidungen und 60 Kontrollen mit Stufe B
verbinden. Herkunft, Gültigkeit, Schlüssel und Auswahl nach
[Stufe C §3](katago-rangdiagnose-vorabfestlegung.md#3-auswahl-und-rang)
erneut prüfen. Für die Hauptfrage gilt genau `art=h`, `grund=außerhalb`,
`r >= 33`. Der Rang zählt ab 1. Alle Vorzeichen von Δ bleiben enthalten.

| Gegner | Alle Hauptentscheidungen | Hauptfrage ab 33 | Vergleich 17–32 |
| --- | ---: | ---: | ---: |
| GNU Go | 240 | 114 | 45 |
| Fuego | 240 | 121 | 36 |

Die 81 Fälle der letzten Spalte erfüllen dieselben Bedingungen bis auf
den Rang. Sie dienen nur dem beschreibenden Vergleich. Kein Austausch
von Stellungen, keine Auswahl nach Partieausgang oder Höhe von Δ.

## 3. Historische Bewertung erfassen

Die Archive enthalten die Reihenfolge der Züge, aber keine Einzelbeiträge.
Deshalb die 96 Partien aus `kopf.auswahl` der 24 Hauptblöcke von Stufe B
von Anfang an bis einschließlich Halbzug 200 nachspielen. Pro Partie ein
frischer Prozess nach [Stufe B §3](katago-zugdiagnose-vorabfestlegung.md#3-historische-engine-und-nachspiel)
mit unveränderten Prüfsummen für `index.html` und `gnugo-duell.js` auf
`e40d82eb140099701d7fc4f275be275e06c374d6`. Grundlage ist das
[bisherige Nachspiel](../auswertung/katago-zugdiagnose/replay.js).

Die damaligen Einstellungen gelten einschließlich 120 Simulationen,
ohne Vorgabe, Aufgabe aus und ohne externes Policy-Netz. Gegnerzüge
aus dem Archiv übernehmen. Den Zufallsgenerator einmal je Partie mit
dem archivierten Seed starten. Baum, letzter gesetzter Stein, Pässe,
Ko, Historie und Netzgedächtnis wie in Stufe B fortführen. Für jeden
KI-Zug Übereinstimmung mit dem Archiv verlangen. Keine neue Partie
und keine Anfrage an KataGo, GNU Go oder Fuego.

Die Messstellen nur in einer Kopie des historischen Codes einfügen.
Jede Textstelle muss eindeutig sein. An allen 480 Entscheidungen für
**jeden Zug der gefilterten Liste** vor der ersten Sortierung Index,
ursprüngliche Position, Rohterme, Gewichte, bereits gezogene Zufallswerte
und den tatsächlichen Gesamtscore S sichern. Die Erfassung dieser Terme
auf den Aufruf aus `legal.map` für die KI begrenzen. Auch die
[Passprüfung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/e40d82eb140099701d7fc4f275be275e06c374d6/index.html#L5141-L5150)
kann `evaluateMove` für die Gegenfarbe aufrufen. Diese Aufrufe dürfen
keine Messwerte überschreiben. Unmittelbar vor und nach
`endspielNetzWurzel` die Listen kopieren. Bei aktivem Netz außerdem die
bereits berechneten Netzwahrscheinlichkeiten für diese Kandidaten
kopieren. Die Beobachtung darf weder einen weiteren Zufallswert ziehen
noch Bewertungsfunktionen erneut aufrufen oder die Rechenreihenfolge
der Engine ändern. Zahl und Folge der Zufallsziehungen je KI-Zug
müssen in der Kontrolle aus §8 übereinstimmen.

## 4. Acht Bestandteile des Scores

Maßgeblich sind [die historische Bewertung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/e40d82eb140099701d7fc4f275be275e06c374d6/index.html#L3861-L3930)
und [die Addition an der Wurzel](https://github.com/Hazeberry/Go-html-Game-MoE/blob/e40d82eb140099701d7fc4f275be275e06c374d6/index.html#L5024-L5030).
An den Halbzügen 101–200 gilt `mc = Halbzug − 1`. Mit
`endgameMoves = 80` und `phaseBlendWidth = 8` liefert die Phasenmischung
hier durchgehend Gewicht 1 für den Endspielexperten. Das ist eine
Eigenschaft der Implementierung, keine Aussage über die Brettlage.

Für jeden Kandidaten x sei w sein tatsächliches `getCrisisWeight(x)`.
Jeder Eintrag der Tabelle ist ein **bereits gewichteter** Beitrag Xⱼ(x).
Rohwerte und Vorzeichen vor der Gewichtung separat ausgeben.

| Bestandteil | Rechnung |
| --- | --- |
| Fläche | (1 − w) × `endAreaGain` × (eigener Flächengewinn + gegnerischer Flächenverlust) aus `evalEndgame` |
| Endspieltaktik | (1 − w) × Summe aus Schlagbonus, eigener Atari-Strafe einschließlich Größenfaktor, Freiheitsdruck und gegnerischem Atari-Bonus, jeweils mit dem Vorzeichen im Code |
| Gebiet nach Bouzy | (1 − w) × Summe aus dem begrenzten `endTieBreak` in `evalEndgame` und dem zusätzlichen Gebietsterm `gz` in `evaluateMove`. Beide separat sichern |
| Krisentaktik | w × deterministischer Teil von `evalTsumego` nach `safetyMul`. Bei w = 0 beträgt der Beitrag null und der Experte wird nicht aufgerufen |
| Lokales Muster | `mg` × Tabellenwert für den symmetriekanonischen 3×3-Schlüssel `m:` |
| Abstand | `mg` × Tabellenwert `l:` zum historischen `_lastMoveIdx` |
| Brettlinie | `mg` × Tabellenwert `z:` für die Linie, ab Linie 5 zusammengefasst |
| Zufall | (1 − w) × Zufallsanteil aus `evalEndgame` plus w × Zufallsanteil aus `evalTsumego`. Der zweite Summand liegt außerhalb von `safetyMul` |

Die Zufallsanteile enthalten bereits die Faktoren 0,5 im Endspiel und
3 im Krisenexperten. Bei w = 0 entfällt auch die zweite Zufallsziehung.
Für die Krise gilt w = max(eigene Karte, gegnerische Karte) / 100.

Die Beiträge aus `evalTsumego` vor dem Sicherheitsfaktor zusätzlich nach
Schlag, Angriff, Rettung, Freiheiten, Augen nach Deckelung, Nakade und
Schwächung protokollieren. Die Kontaktzählung des historischen Codes
beibehalten. Bei übersprungenem Experten die Rohwerte als fehlend
kennzeichnen. Je Kandidat beide Krisenkartenwerte und w sichern.

Die drei Musterschlüssel, Treffer und Tabellenwerte getrennt aufzeichnen.
Ein fehlender Schlüssel trägt null bei. `mg = 200` gilt hier für beide
Farben. Die Muster werden nach der Krisenmischung addiert. Nach einem
Pass bleibt der historische Anker am letzten gesetzten Stein. Der
separate `localityBonus` ist null. Das erlaubt weiterhin einen Beitrag
des Abstands aus der Mustertabelle.

An jedem Messpunkt die Annahmen prüfen. Dazu gehören die Phasengewichte,
`gebietZug = 80`, `gebietFreiheit = 0`, `endTieBreak = 1`,
`tsumegoSunkCost = 0` und inaktive Zusatzterme für Raum, Einfluss,
Gegnerwert und Gegnergebiet. Weder `krisenKandidaten`, `leseRettung` noch
eine Mischung mit externen Netzprioren dürfen den Score ändern. Ein unerwarteter
früher Rückgabepfad oder zusätzlicher Scoreterm verletzt die Zerlegung.
Keinen ungeklärten Rest dem Zufall zurechnen.

## 5. Abstand zur Auswahlgrenze

B ist der Zug auf Rang 16 der historischen Liste `vor` in derselben
Stellung. Für jeden ausgewählten Fall berechnen wir

- den Abstand G = S(B) − S(K),
- je Bestandteil den Beitrag dⱼ = Xⱼ(B) − Xⱼ(K).

Ein positiver Beitrag begünstigt B, ein negativer K. G muss mindestens
null sein. Auch bei gleichem Score und unterschiedlichem Rang bleibt der
Fall enthalten. Die Summe der acht dⱼ muss G ergeben. Wegen möglicher
Gegenwirkungen keine Beträge bilden und nicht durch G teilen.

**Hauptmaß je Gegner** ist die Summe der dⱼ der ausgewählten Fälle geteilt
durch 240. Die übrigen Entscheidungen tragen null bei. So hat jeder der
24 Blöcke dasselbe Gewicht. Das entspricht für alle acht Bestandteile
demselben Skalierungsfaktor gegenüber dem Mittel der 114 bzw. 121 Fälle
und ändert ihre Reihenfolge nicht.

Im Bericht je Gegner auch den mittleren und medianen Abstand G innerhalb
der Auswahl zeigen. Je Bestandteil Mittelwert bei B und bei K, Mittelwert
und Median der Differenz, Zahl positiver, negativer und gleicher Beiträge
sowie die Zahl der vertretenen Partien und Blöcke angeben. Auf diese Weise
bleibt sichtbar, ob K einen Abzug erhält oder B einen Bonus. Für die
Ränge 17–32 dieselbe Beschreibung separat, ohne weiteres Urteil.

## 6. Was ändert sich an der Liste?

Für jeden der acht Bestandteile j eine eigene Variante auf Kopien der
Messwerte bilden. Für **alle Kandidaten derselben Wurzel** den Beitrag j
überspringen und die übrigen sieben gewichteten Beiträge aus §4 addieren.
Mit +0 beginnen und die Tabellenreihenfolge einhalten, von Fläche bis
Zufall. Jede Addition einzeln von links nach rechts in IEEE 754
binary64 mit Rundung zur nächsten darstellbaren Zahl, bei gleichem
Abstand zur geraden Mantisse. Keine Umgruppierung oder Zwischenspeicherung
als gerundeter Berichtswert.

Der ursprüngliche Score S darf in diese Summe nicht eingehen. Bei der
Subtraktion eines Beitrags von S können Rundungsreste des ausgelassenen
Terms die Reihenfolge bestimmen. Kandidaten mit identischen verbleibenden
Beiträgen müssen denselben reduzierten Score erhalten.

Absteigend nach dem reduzierten Score sortieren. Bei exakt gleichem Wert
entscheidet die Position **vor der ersten Sortierung**. Keine Toleranz
beim Sortieren. Die übrigen Beiträge und Krisengewichte bleiben fest.
Passentscheidung und Suche werden nicht erneut ausgeführt.

Die [historische Netzregel](https://github.com/Hazeberry/Go-html-Game-MoE/blob/e40d82eb140099701d7fc4f275be275e06c374d6/index.html#L4936-L4954)
mit denselben Wahrscheinlichkeiten auf die neue Liste anwenden. Die
vier besten Netzpunkte erneut aus dieser Reihenfolge bestimmen, auch
bei gleichen Wahrscheinlichkeiten. Bei inaktivem Netz bleibt die Liste
unverändert.

Zwei Kontrollen trennen die historische Sortierung von der neuen
Summenbildung.

1. Mit dem aufgezeichneten Originalscore S müssen beide historischen
   Listen exakt reproduziert werden. Dies bleibt der Bezug für die
   Rangänderungen und Aufnahmen.
2. Zusätzlich alle acht Beiträge in derselben festen Reihenfolge wie
   bei den sieben summieren. Über alle 240 Entscheidungen je Gegner
   getrennt zählen, wie oft allein die Summenbildung die Reihenfolge
   vor dem Netz, den Rang von K oder seine Aufnahme nach dem Netz
   ändert. Für ungelistete K entfällt der Rangvergleich. Bei einem Wechsel der
   Aufnahme die betroffenen Schlüssel nennen und die Aufnahmewechsel
   der Varianten auch gegenüber dieser Kontrollsumme ausweisen. So
   bleibt sichtbar, welche Wechsel schon ohne Weglassen auftreten.

Je Gegner und Bestandteil für die Hauptauswahl ausgeben, um wie viele
Plätze K im Median vor dem Netz steigt (alter minus neuer Rang), wie
oft es steigt, gleich bleibt oder fällt und wie oft es vor bzw. nach dem
Netz unter den ersten 16 steht. Die einzelnen Trefferzahlen dürfen sich
überschneiden. Als Gegenprobe über **alle 240 Entscheidungen je Gegner**
auch zählen, wie oft ein bislang enthaltenes K nach dem Netz herausfiele
und wie oft ein bislang fehlendes K hineinkäme. Ungelistete Vorschläge
bleiben unaufnehmbar. Die Gegenprobe schließt die Fälle K = A ein.

Für neu aufgenommene K aus der Hauptauswahl das archivierte Δ mit
Vorzeichen zusammenfassen (Anzahl, Mittelwert und Summe geteilt durch
240). Für leere Gruppen entfällt der Mittelwert. Das beschreibt die
erreichten Fälle. Weder der Ersatz des gespielten Zugs durch K noch
ein Punktgewinn durch den Eingriff ist damit gemessen.

## 7. Unsicherheit, Wiederholungen und Entscheidung

Aus jedem der 24 vollständigen Blöcke je Gegner die acht Summen aus §5
geteilt durch zehn bilden. Blöcke ohne ausgewählte Fälle bleiben mit
null erhalten. Ihre Mittel über alle Blöcke müssen den Hauptmaßen
entsprechen. Für den Vergleich aller Bestandteile die 28 paarweisen
Differenzen innerhalb derselben Blöcke bilden.

Eine gemeinsame Folge von 10 000 Stichproben zu je 24 ganzen Blöcken
mit Zurücklegen verwenden. Reihenfolge aus Stufe B §2, Python
`random.Random(11260001).choices` wie in [Stufe A](../auswertung/katago-gebiet/bericht.py).
Beide Gegner und alle Größen bekommen jeweils dieselben Blockindizes.
Für die Auswahl unter acht Bestandteilen verwenden wir ein gemeinsames
deskriptives 95-%-Band.

1. Pro Ziehung für jedes der acht Mittel und jede der 28 Differenzen
   die Abweichung vom jeweiligen Originalwert berechnen.
2. Das Maximum der absoluten Abweichungen über beide Gegner und alle
   72 Größen dieser Ziehung speichern.
3. Das 95-%-Quantil der 10 000 Maxima ist die gemeinsame Halbbreite.
   Linear interpolieren an Position `0,95 × 9999` ab 0. Die Intervalle
   sind Originalwert plus und minus diese Halbbreite.

**Ersatzkontrolle.** In den Blöcken 181, 155 und 98 jeweils die zehn
Entscheidungen pro Gegner durch die archivierten Wiederholungen ersetzen.
Die historischen Spuren müssen gleich sein. Mit dem jeweiligen K der
Wiederholung die Auswahl ab Rang 33 und alle Beiträge neu bestimmen.
Ein- und Austritte sowie die neuen acht Mittel je Gegner ausweisen.
Der Nenner bleibt 240. Keine doppelte Zählung und keine neuen
KataGo-Anfragen.

**Vorrang für die weitere Untersuchung** hat ein Bestandteil je Gegner
nur, wenn sein Hauptmaß eindeutig das größte ist, die Untergrenzen für
sein Mittel und seinen Vorsprung vor jedem der sieben anderen Bestandteile
strikt positiv sind und er auch mit Ersatz allein vorn und positiv bleibt.
Andernfalls bleibt die Priorität offen. Eine gemeinsame Priorität setzt
denselben eindeutigen Befund bei beiden Gegnern voraus. Die Rechnung aus
§6 ändert diese Rangentscheidung nicht. Zeigt sie trotz großem Abstand
keine Aufnahme, ist das im Fazit ausdrücklich festzuhalten.

Das Verfahren beschreibt diese nach Rang ausgewählten Archivfälle. Auch
eine nützliche Heuristik kann hier große Abstände erzeugen. Gruppenbildung
und Gewichtung beeinflussen die Zuordnung, insbesondere dämpft w zugleich
Fläche, Endspieltaktik und Gebiet. Der Krisenbeitrag allein misst daher
nicht die Wirkung des gesamten Krisenmechanismus. Aus dem Ergebnis folgen
weder ein Programmfehler noch eine Änderung der Gewichte.

## 8. Prüfung und Ausgabe

- Prüfsummen, 24 Blöcke, 96 Partien, Zeitpunkte, Farben, Seeds und alle
  Schlüssel gegen die Archive prüfen. Doppelte und fehlende Datensätze
  mit Schlüssel melden. Die 60 Kontrollen ausschließlich für §7 nutzen.
- Die Protokolle an allen 480 Stellen mit den Rohdaten aus Stufe B
  vergleichen. Brett, legale Liste, Reihenfolge vor und nach dem Netz,
  Netzstatus, Start- und Endstatistik und gespielter Zug müssen stimmen.
  Ränge und Filterzugehörigkeit zusätzlich gegen die CSV aus Stufe C
  prüfen. Das gilt auch bei Wiederholungen mit anderem K.
- Je Wurzel genau eine Aufzeichnung je bewertetem Kandidaten. Originale
  Rückgabewerte der Experten, Mischung, Muster und S gegen die aufgezeichneten
  Einzelterme prüfen. G und die dⱼ sowohl fallweise als auch in den Summen
  abgleichen. Nur endliche Zahlen. Für rechnerische Identitäten absolute
  Toleranz 10⁻⁹ je Einzelwert und Mittel, 10⁻⁷ bei unnormierten Summen.
  Listen, Anzahlen und Schlüssel exakt vergleichen. Die acht gewichteten
  Beiträge aus den protokollierten Rohwerten im Berichtsjob unabhängig
  nachrechnen. Die deterministischen Terme aus ihren Rohwerten bilden,
  auch innerhalb der Experten. Sie dürfen keine durch Abziehen des
  Zufalls vom Rückgabewert bestimmten Reste enthalten. Für die Varianten
  und die Kontrolle mit allen acht Beiträgen gilt die Reihenfolge aus §6. Die
  Toleranzen gelten ausschließlich für Rechenprüfungen. Für Rang und
  Aufnahme gilt der exakte Vergleich aus §6.
- Vor der Hauptauswertung Block 181 im selben Auftrag zusätzlich mit
  dem bisherigen Nachspiel ohne Zerlegung kontrollieren. In beiden
  Varianten denselben Generator verwenden und die Zufallsziehungen
  mitzählen. Die Folge der Generatorausgaben je KI-Zug über SHA-256
  der aneinandergereihten IEEE-754-Werte (64 Bit, Little Endian)
  vergleichen. In getrennten Prozessen identische KI-Züge und
  Wurzelprotokolle verlangen.
  Der Block zählt einmal. Kein zusätzlicher Suchlauf für §6 oder §7.
- Tests mit künstlichen Fällen für positive und negative Beiträge, gleiche
  Scores, unterschiedliche Krisengewichte einschließlich 0 und 1,
  Sicherheitsfaktor, fehlende Musterschlüssel, Passanker, Netzverdrängung,
  neue Konkurrenz nach dem Weglassen und beide Farben. Außerdem Kontrollwechsel
  über Rang 32, leere Blöcke, gleiche Spitzenwerte, eine Untergrenze null,
  geänderten Zufallsstrom und absichtlich beschädigte Summen prüfen.
- Regression für die Grenze 16/17 in §6 mit zwei künstlichen Kandidaten
  und 15 höher bewerteten Zügen bei inaktivem Netz. Für beide gilt
  `w = 0.8`, Flächenwert 30 vor der Gewichtung, deterministischer
  Krisenwert 120, Zufallsanteil der Krise 0,75. Alle weiteren Terme
  sind null. Der Endspielzufall u ist in ursprünglicher Listenreihenfolge
  0,03125 und 0,0625. Die Rechnung
  `((1-w)*(30+u) + w*(120+0.75)) - ((1-w)*u + w*0.75)` ergibt in
  binary64 102 und 102,00000000000001. Beim Weglassen des Zufalls
  müssen beide Werte exakt 102 sein. Der ursprünglich erste der beiden
  Züge erhält Platz 16. Bei vertauschter Eingabereihenfolge muss der
  andere Zug Platz 16 erhalten. Zusätzlich prüfen, dass ein echter
  Unterschied von einer darstellbaren Stufe die Rangfolge entscheidet.

**Gültig** nur bei bestandenen Prüfungen. Bei einem Fehler **KEIN URTEIL**
für den Lauf, mit Grund und betroffenem Schlüssel, soweit vorhanden.
Diagnosedaten sichern und den Workflow rot beenden. Eine offene Priorität
bei bestandenen Prüfungen ist ein gültiges Ergebnis.

Vorgesehen ist ein manuell gestarteter Workflow auf `main` mit einem
Nachspieljob je Block und einem Berichtsjob. Werkzeug-Commit, Messstand,
Versionen, Lauf-ID, Versuch, Eingabeprüfsummen, komprimierte Messwerte
aller Kandidaten, Falltabelle, Blockwerte, Kontrollen, `bericht.md` und
`ergebnis.json` sichern. Ergebnisbranch
`ergebnisse/katago-zugzerlegung-lauf<N>`, Verzeichnis
`docs/daten/katago-zugzerlegung/lauf<N>/`, ab Versuch 2 jeweils mit dem
Zusatz `-versuch<M>`. Keine Änderung an den Eingabearchiven.

## 9. Umsetzung

Der [Workflow](../.github/workflows/katago-zugzerlegung.yml) startet
manuell auf `main`. Die 24 Nachspieljobs verwenden Ubuntu 24.04 und
Node.js 22. Die Frist beträgt 10 Minuten je Partie, 50 Minuten je Block
und 20 Minuten für den anschließenden Berichtsjob. Das sind Zeitgrenzen
für den Betrieb. Die tatsächliche Laufzeit ist noch offen.

- [Auftrag](../auswertung/katago-zugzerlegung/auftrag.py) prüft die vier
  Eingabedateien, startet je Partie einen eigenen Prozess und gleicht
  die Protokolle mit Stufe B und die Zuordnung mit Stufe C ab. Für Block
  181 läuft das bisherige Nachspiel zusätzlich ohne die neuen Messstellen.
  Beide Varianten protokollieren Anzahl und Prüfsumme der Zufallsziehungen
  je KI-Zug.
- [Messung](../auswertung/katago-zugzerlegung/messung.js) ergänzt die
  historische Engine im Arbeitsspeicher. In `roh/<Block>.json.gz` stehen
  die Kandidaten in der Reihenfolge vor der Sortierung. Die Liste
  `netz` enthält die Wahrscheinlichkeiten in derselben Reihenfolge oder
  `null` bei inaktivem Netz. In `roh` je Kandidat sind `atari`, `druck`,
  `zwei` und `schwaeche` die Beträge der Abzüge. Ausgelassene bedingte
  Terme eines aktiven Experten zählen null. Bei Krisengewicht null fehlen
  der Rückgabewert der Krise, ihre Rohterme, der Sicherheitsfaktor und
  die zweite Zufallsziehung.
- [Nachrechnung](../auswertung/katago-zugzerlegung/zerlegung.py) prüft die
  Einzelwerte und Listen. Sie bildet die acht Varianten mit jeweils sieben
  Beiträgen und die Kontrolle mit allen acht nach §6. Bei einer Liste mit
  weniger als 16 Kandidaten entfällt der Grenzzug.
- [Statistik](../auswertung/katago-zugzerlegung/statistik.py) berechnet
  die Blockwerte, das gemeinsame Band und die Ersatzkontrolle.
  Der [Bericht](../auswertung/katago-zugzerlegung/lauf_d.py) liefert
  `bericht.md`, `ergebnis.json` und bei gültigem Lauf `faelle.csv`.
  Der Workflow sichert die vorhandenen Blockdateien als `rohdaten.tar`
  zusammen mit dem Bericht vor der abschließenden Gültigkeitsprüfung.

Die [Tests](../auswertung/katago-zugzerlegung/test_d.py) laufen über
`node tests/katago-zugzerlegung.js`. Sie verwenden künstliche Archive
und eine konstruierte Einzelstellung mit der historischen Engine.
Der vollständige Abgleich mit den 96 archivierten Partien steht bis zum
gesondert freigegebenen Messlauf aus.

## 10. Ergebnis von Lauf 1

**Gegen Fuego hat die Gebietsbewertung nach Bouzy Vorrang für die
weitere Untersuchung. Gegen GNU Go und damit für beide Gegner gemeinsam
bleibt die Priorität offen.** Der Gebietsterm lieferte bei beiden Gegnern
im Mittel den größten Beitrag zum Bewertungsabstand zwischen Rang 16
und KataGos Vorschlag. Ohne diesen Term kämen nach der Netzauswahl
9 der 235 Vorschläge ab Rang 33 unter die ersten 16.

[Actions-Lauf 49738074111](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49738074111)
· [Bericht](daten/katago-zugzerlegung/lauf1/bericht.md)
· [Ergebnis-JSON](daten/katago-zugzerlegung/lauf1/ergebnis.json)
· [Falltabelle](daten/katago-zugzerlegung/lauf1/faelle.csv)
· [Rohdaten](daten/katago-zugzerlegung/lauf1/rohdaten.tar)

Der Lauf auf `d5fefa8` ist **gültig** (Versuch 1). Die 24 Nachspieljobs
und der Berichtsjob waren erfolgreich. Grundlage sind 480 Entscheidungen
aus 96 Archivpartien der historischen KI auf `e40d82e` mit 120 Simulationen
ohne Vorgabe. Die Prüfungen aus §8 bestanden, einschließlich des Vergleichs
der Zufallsfolgen und Wurzelprotokolle in Block 181. Die 60 Wiederholungen
dienten der Ersatzkontrolle.

### Wie groß war der Beitrag des Gebiets?

B ist der Zug auf Rang 16 vor dem Netz, K der Vorschlag von KataGo.
Die Tabelle zeigt Mittelwerte **innerhalb der Auswahl ab Rang 33**
in Bewertungseinheiten der KI. Ein positiver Beitrag begünstigt B.

| Gegner | Fälle | Gesamtabstand B − K | Gebiet bei B | Gebiet bei K | Differenz Gebiet | Differenz lokales Muster |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| GNU Go | 114 | 749,42 | 664,93 | 208,55 | 456,38 | 179,79 |
| Fuego | 121 | 708,53 | 802,78 | 238,82 | 563,96 | 41,94 |

Bei beiden Gegnern erhielt auch K im Mittel einen positiven Gebietsbeitrag.
B erhielt im Mittel einen größeren Bonus. Im Einzelfall fiel der Vergleich
auch anders aus. Gegen GNU Go begünstigte das Gebiet in 65 Fällen B und
in 25 Fällen K, bei 24 Gleichständen. Gegen Fuego waren es 90, 25 und 6.
Der Gebietsterm umfasst `endTieBreak` und `gz` nach der Gewichtung aus §4.
Die Rohfläche ist ein eigener Bestandteil.

### Entscheidung nach §7

Das Hauptmaß teilt die Summe der Beiträge ab Rang 33 durch **alle 240
Entscheidungen je Gegner**. Die übrigen Entscheidungen tragen null bei.
Die gemeinsamen deskriptiven 95-%-Bänder beruhen auf 10 000 Ziehungen
ganzer Blöcke über beide Gegner und alle 72 Größen.

| Gegner | Hauptmaß Gebiet [95-%-Band] | Zweitgrößter Beitrag | 95-%-Band für Gebiet minus diesen Beitrag | Hauptmaß Gebiet mit Ersatz |
| --- | ---: | --- | ---: | ---: |
| GNU Go | 216,78 [66,41 bis 367,15] | Lokales Muster (85,40) | [−18,99 bis 281,75] | 221,12 |
| Fuego | 284,33 [133,96 bis 434,69] | Abstand zum letzten Stein (44,59) | [89,37 bis 390,11] | 285,66 |

Gegen GNU Go schließt das Band für den Vorsprung vor dem lokalen Muster
null ein. Gegen Fuego liegen die Untergrenzen für den Vorsprung vor allen
sieben anderen Beiträgen über null. Beim Ersatz der jeweils 30 Entscheidungen
aus den drei Kontrollblöcken blieb Gebiet bei beiden Gegnern allein vorn.
Gegen GNU Go kam ein Fall hinzu (115), gegen Fuego entfiel einer (120).

### Welche Vorschläge erreichen die Suche?

Die ersten drei Zahlenspalten beziehen sich auf die 114 bzw. 121 Fälle
ab Rang 33. Die letzten beiden zählen über alle 240 Entscheidungen je
Gegner, wie oft K nach dem Netz gegenüber der historischen Auswahl neu
aufgenommen würde oder herausfiele.

| Gegner | Weggelassen | Ranggewinn im Median | Top 16 vor Netz | Top 16 nach Netz | Neu aufgenommen | Herausgefallen |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| GNU Go | Gebiet | +6 | 4 | 3 | 19 | 14 |
| Fuego | Gebiet | +13 | 7 | 6 | 25 | 4 |
| GNU Go | Lokales Muster | −4 | 5 | 4 | 12 | 15 |
| Fuego | Lokales Muster | −5 | 0 | 0 | 3 | 21 |

Bei den sechs übrigen Varianten erreichte kein Vorschlag ab Rang 33
die ersten 16 nach dem Netz. Ohne den Abstandsterm etwa stieg K im
Median bei beiden Gegnern um vier Plätze. Das reichte in keinem der
ausgewählten Fälle für die Aufnahme. Die Kontrollsumme aus allen acht
Beiträgen reproduzierte in allen 480 Entscheidungen die Reihenfolge
vor dem Netz, den Rang von K, soweit vorhanden, und die Aufnahme nach
dem Netz.

Die Rechnung sortiert alle Kandidaten derselben Stellung neu. Sie zeigt,
welche Vorschläge für die Suche verfügbar wären. Wie oft die Suche diese
Züge wählen würde, wie viele Spielpunkte sie erzielten und ob ein
geringeres Gebietsgewicht die KI stärkte, bleibt offen. Der Vergleich
mit Rang 16 liefert auch kein Urteil darüber, welcher der beiden Züge
auf dem Brett besser ist.
