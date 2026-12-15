<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Stufe C – Wie weit hinter Rang 16 liegen KataGos Vorschläge?

Vorabfestlegung zur [Zugdiagnose aus Lauf 2](katago-zugdiagnose-vorabfestlegung.md#9-ergebnis-von-lauf-2).
Die Umsetzung steht in [§9](#9-umsetzung). Die Archivrechnung ist
abgeschlossen. [Lauf 1](#10-ergebnis-von-lauf-1) gibt bei beiden Gegnern
den Vorschlägen ab Rang 33 Vorrang für die weitere Untersuchung.

## 1. Welche Entscheidung soll die Diagnose vorbereiten?

Bei 337 von 480 Entscheidungen fehlte KataGos Vorschlag K unter den
Wurzelkindern der historischen KI. Davon standen **316 vor dem Endspielnetz
hinter Rang 16**. Der Sammelbegriff „außerhalb“ lässt offen, ob die
betreffenden Züge meist knapp hinter der Grenze oder weit hinten lagen.

**Hauptfrage je Gegner.** Welcher Teil trägt mehr zu der in Stufe B
gemessenen Punktdifferenz bei, die nächsten 16 Plätze (17–32) oder der
Rest ab Rang 33? Rang 32 entspricht einer Verdopplung der bisherigen
Breite. Die Grenze ist vor der Auswertung gewählt. Sie wird auch bei
kurzen Listen und für beide Gegner beibehalten.

Liegt der größere Beitrag auf den nächsten 16 Plätzen, lohnt sich zuerst
die Prüfung der Auswahl an der Grenze. Liegt er weiter hinten, ist zuerst
zu klären, welche Merkmale der Zugbewertung diese Vorschläge so weit
zurücksetzen. Die Regel für diese Priorität steht in §5. Die Häufigkeit
allein entscheidet sie nicht.

## 2. Feststehende Eingaben

Einzige Messdaten sind die Dateien aus [Stufe B, Lauf 2](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49513404365),
übernommen mit [#514](https://github.com/Hazeberry/Go-html-Game-MoE/pull/514)
auf `4a6a9fed12193c59121e8c8f673d64aecc0347fe`. Prüfsummen über die
unveränderten Dateibytes vor dem Lesen prüfen.

| Datei | SHA-256 |
| --- | --- |
| [ergebnis.json](daten/katago-zugdiagnose/lauf2/ergebnis.json) | `824055e126ac992784b8294bc96e0ef38eb886dd9de747c707b11f11ff9ba727` |
| [rohdaten.tar](daten/katago-zugdiagnose/lauf2/rohdaten.tar) | `b056d8bd2f5abe3067b5703af8b68a1b21fe14bb0118a24745d63af2dc7c4aec` |

Maßgeblich sind Lauf-ID `49513404365`, Modus `hauptlauf`, gültiges
Ergebnis, Messwerkzeug `f471a6053599c79bd36e3f2f1982b8d045fff2f4` und
historische KI `e40d82eb140099701d7fc4f275be275e06c374d6`. Es gelten
die [Auswahl und Einstellungen von Stufe B](katago-zugdiagnose-vorabfestlegung.md#2-material-und-vorab-bestimmte-auswahl).
Keine erneute Suche, kein Nachspiel mit der Engine, keine neue KataGo-Anfrage.

## 3. Auswahl und Rang

1. Die 24 Blöcke in der Reihenfolge aus Stufe B §2 verwenden. Jeder
   Hauptblock `h` enthält vier Partien mit je fünf Entscheidungen,
   zehn je Gegner. Die drei Kontrollen `w` bleiben bis §6 getrennt.
   Alle 480 Hauptentscheidungen vor der Auswahl eindeutig verbinden.
   Schlüssel sind Block, Durchgang, Gegner, Partienummer und Halbzug.
   Gleiche Koordinaten in verschiedenen Stellungen bleiben eigene Fälle.
2. In `faelle["<Block>-<Durchgang>"]["<g oder f><Nr>-<Halbzug>"]`
   stehen der gespielte Zug A, K, Klasse, gegebenenfalls Grund und Δ.
   In `roh/<Block>-<Durchgang>.json.gz` steht unter
   `replay[Partie].messung[Halbzug]` die historische Spur.
   Partie ist das Gegnerkürzel g oder f gefolgt von der Partienummer.
   GTP-Spalten A–T ohne I, Brettindex ab 0 von links oben.
3. Der **Rang r** ist die Position von K in `vor`, ab 1 gezählt,
   unmittelbar vor `endspielNetzWurzel`. L ist die Länge dieser Liste.
   Die gespeicherte Reihenfolge gilt auch bei Gleichstand. Der Rang
   nach dem Netz in `nach` und der Rang nach Startgewicht P unter den
   Kindern sind andere Größen. Die Spur enthält keine Einzelwerte der
   Zugbewertung. Ein kleiner Rangabstand belegt keinen kleinen Scoreabstand.
4. Ein Fall zählt genau dann, wenn K und A verschiedene Steinzüge sind,
   K in `vor` mit r > 16 steht und unter den tatsächlichen Startkindern
   fehlt. Das muss in beiden Richtungen mit `klasse = Fehlt` und
   `grund = außerhalb` übereinstimmen. Keine Auswahl nach Vorzeichen,
   Höhe von Δ oder Partieausgang.

| Hauptdaten | GNU Go | Fuego |
| --- | ---: | ---: |
| Alle Entscheidungen | 240 | 240 |
| Gleich / vorhanden, anderer Zug gespielt | 15 / 55 | 25 / 48 |
| Fehlt insgesamt | 170 | 167 |
| Davon vor dem Netz nicht gelistet | 8 | 6 |
| Davon erst durch das Netz verdrängt | 3 | 4 |
| **Davon für die Rangdiagnose** | **159** | **157** |

Die übrigen Klassen aus Stufe B sind leer. Die 14 ungelisteten und sieben
verdrängten Vorschläge bekommen keinen Ersatzrang in dieser Diagnose.
Die 316 Fälle sind eine bedingte Auswahl. Sie beschreiben auch nicht alle
Vorschläge hinter Rang 16, denn vom Netz aufgenommene Züge fehlen darin.

## 4. Rangverteilung und Beiträge

Je Gegner getrennt die Ränge **17–24, 25–32, 33–64, 65–128, ab 129**
ausweisen. Zusätzlich kumulativ bis 24, 32 und 64. Je Gruppe Anzahl,
Anteil an 159 bzw. 157, Zahl der vertretenen Partien und Blöcke, Anzahl
der Fälle mit Δ > 0, Δ = 0 und Δ < 0, Mittel und Median von Δ sowie
Beitrag angeben. Für die gesamte Auswahl je Gegner Median und Quartile
von r, L und der relativen Position `(r − 16) / (L − 16)` angeben.
Quantile linear zwischen benachbarten sortierten Werten an der nullbasierten
Position `(n − 1) × p` interpolieren. Leere Gruppen haben Beitrag null,
aber keinen Mittelwert oder Median.

Δ ist wie in Stufe B der geschätzte Vorsprung der KI nach K abzüglich
des Vorsprungs nach A. Die Rechnung verwendet die ungerundeten Werte,
einschließlich negativer Differenzen. **Beitrag einer Gruppe = Summe ihrer
Δ geteilt durch 240** je Gegner, in Punkten je ausgewählter Entscheidung
der Stufe B. Alle Entscheidungen außerhalb der Gruppe tragen null dazu
bei. So bleiben die Beiträge mit Stufe B vergleichbar. Die Summe aller
Ranggruppen muss zusammen mit den Beiträgen der beiden ausgeschlossenen
Fehlgründe den Beitrag „Fehlt“ aus Stufe B ergeben.

## 5. Hauptvergleich und Priorität

Je Gegner ist D der Beitrag der Ränge 17–32 abzüglich des Beitrags ab
Rang 33. Je Block beide Summen durch zehn teilen und im selben Block
differenzieren. Blöcke ohne Treffer bleiben mit null erhalten.
Das Mittel der 24 Blockdifferenzen muss D aus den Gesamtsummen ergeben.

Für beide Beiträge und D deskriptive 95-%-Perzentilintervalle wie in
[Stufe B §5](katago-zugdiagnose-vorabfestlegung.md#5-hauptvergleich).
10 000 Ziehungen zu je 24 ganzen Blöcken mit Zurücklegen, identische
Blockfolgen für alle Größen und Gegner, Seed 11260001 und Verfahren
aus [Stufe A](../auswertung/katago-gebiet/bericht.py) (`intervall`).
Die Differenz direkt ziehen. Die 316 Entscheidungen sind keine unabhängigen
Beobachtungen. Ein Vorzeichentest auf einzelnen Zügen würde zudem
die Höhe der Punktdifferenzen nicht berücksichtigen.

| Bedingung für D | Vorrangige Anschlussfrage |
| --- | --- |
| Untergrenze > 0 | Was verhindert die Aufnahme der Züge knapp hinter der Grenze (17–32)? |
| Obergrenze < 0 | Warum bewertet die KI Vorschläge ab Rang 33 so niedrig? |
| Sonst | offen |

Zusätzlich muss die Untergrenze des größeren Beitrags über null liegen
und die Ersatzkontrolle in §6 die Richtung bestätigen. Andernfalls bleibt
die Priorität offen. Eine gemeinsame Priorität gibt es nur bei gleichem
eindeutigem Ergebnis für beide Gegner. Ein gültiger Lauf kann offen
enden. Weitere Aufteilungen ändern diese Entscheidung nicht.

## 6. Kontrolle mit den gespeicherten Wiederholungen

In den Blöcken 181, 155 und 98 sämtliche Erstwerte durch die jeweilige
Wiederholung ersetzen. Die historischen Spuren müssen gleich sein.
KataGo darf einen anderen Zug nennen. Deshalb **alle 60 Entscheidungen
neu zuordnen**, auch diejenigen außerhalb der ursprünglichen 316.
Eintritte, Austritte und Wechsel zwischen den beiden Hauptgruppen je
Gegner zählen. Die Zahl der Fälle darf sich ändern. Der Nenner bleibt
240 je Gegner, die Wiederholungen zählen nie zusätzlich.

Beide Beiträge und D mit Ersatz ausweisen. Die Richtung ist bestätigt,
wenn D sein striktes Vorzeichen behält und der im Hauptvergleich größere
Beitrag positiv bleibt. Ein Wechsel zu null genügt für „offen“. Die
Kontrolle erfasst nur drei Blöcke und keine neuen Seeds der historischen KI.

## 7. Zusatzfrage zur Aufnahme nach dem Netz

Wie viele der 316 Vorschläge stünden bei unveränderter Ausgangsliste
und unveränderten Netzvorschlägen unter den ersten 24 bzw. 32 Kindern?
Je Breite und Gegner Anzahl, Anteil an der Auswahl und Beitrag aus §4
ausweisen. Daneben angeben, wie viele trotz passendem Rang vor dem Netz
außen blieben. Die Antwort gilt für diese einzelne Wurzel vor der Suche.

Die [historische Funktion `endspielNetzWurzel`](https://github.com/Hazeberry/Go-html-Game-MoE/blob/e40d82eb140099701d7fc4f275be275e06c374d6/index.html#L4936-L4954)
ersetzt die letzten Plätze im Kopf durch die dort fehlenden Züge aus
den vier besten Netzvorschlägen. Sie kann auch den Rest umsortieren.
Daher wäre es falsch, einfach die ersten 32 Einträge von `nach` zu nehmen.

Für Breite b = 16, 24, 32 sei m die Anzahl der tatsächlichen 16 Kinder,
die in `vor` **hinter b** liegen. Diese Züge mussten vom Netz hineingeholt
werden. Umgekehrt ist jeder Netzvorschlag hinter b schon bei Breite 16
hineingeholt worden. Damit sind genau diese m Plätze bei Breite b für
Nachrücker nötig. Bei inaktivem Netz ist m = 0. K gehörte als fehlender
Zug selbst nicht zu den Nachrückern. Es wäre folglich genau dann dabei,
wenn **r ≤ min(b, L) − m**. Beispiel mit L ≥ 32 und zwei Nachrückern
von hinter Rang 32 ergibt Aufnahme bis Rang 30. Rang 31 bleibt draußen.

Zum Abgleich den Kopf aus den ersten `min(b, L) − m` Einträgen von
`vor` und den m Nachrückern in ihrer gespeicherten Reihenfolge bilden.
Bei b = 16 muss er die tatsächliche Kinderliste exakt reproduzieren.
Bei b = 24 und 32 muss die Mitgliedschaft von K mit der Rangformel
übereinstimmen. Diese statische Rechnung sagt nichts über neue Priors,
Besuche, den gewählten Zug oder den Ausgang einer Partie bei anderer Breite.

## 8. Prüfung, Gültigkeit und Ausgabe

- Prüfsummen, Herkunft, genau 24 Haupt- und drei Kontrollblöcke,
  eindeutige Schlüssel und die festgelegten Farben, Halbzüge und
  Partienummern prüfen. Je Block 20 Fälle. Keine Dateien oder Fälle
  stillschweigend überspringen, doppelte Schlüssel vor dem Einlesen
  in eine eindeutige Zuordnung erkennen.
- Für jeden Fall A mit der archivierten Zugfolge abgleichen, K mit dem
  eindeutigen Vorschlag `order = 0` aus der gespeicherten Antwort der
  Rolle `v`. Antworten per Anfrage-ID zuordnen. Für K ≠ A die Differenz
  `scoreLead(K) − scoreLead(A)` der archivierten Folgeantworten aus
  Schwarzsicht für KI Weiß umkehren und mit Δ vergleichen. Bei K = A
  gilt Δ = 0 und beide Folgeanfragen entfallen.
  Endliche Zahlen verlangen. Listen `vor` und `nach` müssen dieselben
  eindeutigen legalen Indizes enthalten, Start- und Endkinder in Reihenfolge
  gleich `nach[:16]` sein. Ohne Netzeingriff gilt `vor = nach`.
  Den Listenabgleich bei Breite 16 aus §7 für alle Wurzeln durchführen,
  die Rangformel für K nur für Fälle aus §3 Nr. 4 anwenden.
- Die Fallzuordnung aus §3 unabhängig aus den Rohlisten herleiten.
  Klassenzahlen, Fehlgründe und Beiträge gegen das ungerundete JSON
  prüfen. Für jeden ausgewählten Fall den Rang zusätzlich durch
  Nachschlagen von `vor[r − 1]` und Rückwandlung in die GTP-Koordinate
  bestätigen. Gruppensummen, Blockmittel, Ersatz und §7 prüfen.
  Anzahlen und Schlüssel exakt, absolute Toleranz für rechnerische
  Punktvergleiche höchstens 10⁻⁹. Keine Rundung vor der Entscheidung.
- Tests mit künstlichen Fällen für beide Farben, GTP um die ausgelassene
  Spalte I, alle Gruppengrenzen, kurze Listen, Netzaufnahme und
  Verdrängung, umsortierten Rest, leere Gruppen, negative Δ, Blöcke ohne
  Treffer und Klassenwechsel in beiden Richtungen. Die Breitenrechnung
  gegen eine direkte Anwendung der historischen Listenregel mit bekannten
  Netzvorschlägen testen. Fehlerfälle für beschädigte Eingaben, doppelte
  oder fehlende Schlüssel, falsche Ränge, Nenner und Vorzeichen abdecken.

**Gültig** nur bei bestandenen Prüfungen. Andernfalls **KEIN URTEIL**
für den Lauf mit Grund und betroffenem Schlüssel, soweit vorhanden.
Diagnosedaten sichern und den Lauf rot beenden.

Ein manueller Workflow auf `main` mit einem Auswertungsjob genügt.
`bericht.md`, `ergebnis.json` und eine fallweise Tabelle mit Schlüsseln,
A, K, Klasse, Grund, Δ, L, r, Netzstatus und Aufnahme je Breite sichern.
Hauptdaten und Kontrollen kennzeichnen, fehlende Werte ausdrücklich
ausweisen. Quellen, Prüfsummen, Werkzeug-Commit, Lauf-ID, Versuch und
Python-Version dokumentieren. Ergebnisbranch
`ergebnisse/katago-rangdiagnose-lauf<N>`, Verzeichnis
`docs/daten/katago-rangdiagnose/lauf<N>/`, ab Versuch 2 jeweils mit
Zusatz `-versuch<M>`. Die Eingabearchive bleiben in Stufe B.

Die Diagnose lokalisiert die Rangabweichung in diesem Archiv. Sie
erklärt weder den Einfluss einzelner Bewertungsmerkmale noch einen
Gebietsverlust in einer bestimmten Region. Ein Eingriff in die Engine
oder ein Spielstärkevergleich benötigt eine eigene Vorabfestlegung.

## 9. Umsetzung

Der [Workflow](../.github/workflows/katago-rangdiagnose.yml) läuft nur bei
manuellem Start auf `main`. Ein Job mit zehn Minuten Zeitlimit ruft
[das Werkzeug](../auswertung/katago-rangdiagnose/ranglauf.py) mit Python 3
auf. Es benötigt weder ein Netz noch einen Spielprozess.

[Die Eingabeprüfung](../auswertung/katago-rangdiagnose/archiv.py) prüft
beide Dateien aus §2 vor dem Einlesen. Sie liest das Tar-Archiv direkt.
Für Auswahl, Koordinaten, Wurzelprüfung und gespeicherte Anfragen und
Antworten verwendet sie Funktionen aus [Stufe B](../auswertung/katago-zugdiagnose/diagnose.py).
Sie bestimmt den Fehlgrund aus der Position in der Liste vor dem Netz und
der tatsächlichen Kinderliste. Die Fallzuordnung aus dem JSON dient zum
Abgleich. Der Vergleich der beiden Listen für Breite 16 gilt für alle
Wurzeln. Für die ausgewählten Vorschläge werden die Breiten 24 und 32
jeweils aus der ursprünglichen Reihenfolge und den Nachrückern bestimmt.

[Die Auswertung](../auswertung/katago-rangdiagnose/auswertung_c.py) trennt
die Gegner. Der Bericht zeigt gerundete Werte, das JSON zusätzlich die
Blockwerte und Beiträge der beiden anderen Fehlgründe. Die CSV-Datei
`faelle.csv` enthält alle 480 Hauptentscheidungen (`art=h`) und die 60
Kontrollen (`art=w`). Die Auswahl ergibt sich aus `grund=außerhalb`.
`r` gibt für jeden gelisteten Zug K seinen tatsächlichen Rang an.
`bei24` und `bei32` sind nur für die Auswahl belegt. `NA` steht für
fehlende oder nicht anwendbare Werte. Bei einem Prüffehler enthalten
Bericht und JSON den Grund. Die Tabelle entfällt. Der Workflow sichert
die Ausgabe als Artefakt und auf dem Ergebnisbranch, bevor er den
Fehlerstatus weitergibt.

Die [Tests](../auswertung/katago-rangdiagnose/test_rang.py) erzeugen
ein künstliches Archiv mit 24 Hauptblöcken und drei Kontrollen. Die
KataGo-Antworten kommen in umgekehrter Reihenfolge. Die Vergleichsdaten
erzeugt die Zuordnung von Stufe B. Die Breitenprüfung verwendet außerdem
eine direkte Listenbildung mit bekannten Netzvorschlägen. Die Tests
führen keine Rechnung auf den Entscheidungen aus Lauf 2 aus.

## 10. Ergebnis von Lauf 1

**Bei beiden Gegnern trugen die Vorschläge ab Rang 33 mehr zur geschätzten
Punktdifferenz bei als die Ränge 17–32.** Nach der Regel aus §5 hat daher
die Frage Vorrang, warum die historische KI diese Züge so weit hinten
einordnete. Der Median des Rangs lag bei 56
gegen GNU Go und 61 gegen Fuego.

[Actions-Lauf 49537407061](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49537407061)
· [Bericht](daten/katago-rangdiagnose/lauf1/bericht.md)
· [Ergebnis-JSON](daten/katago-rangdiagnose/lauf1/ergebnis.json)
· [Falltabelle](daten/katago-rangdiagnose/lauf1/faelle.csv)

Der Lauf auf `c8e6371` ist gültig. Beide Prüfsummen aus §2 stimmen.
Grundlage sind die 480 Entscheidungen aus 96 Archivpartien der KI auf
`e40d82e` mit 120 Simulationen ohne Vorgabe. Die Auswahl umfasst 316
Vorschläge von KataGo, die vor dem Endspielnetz hinter Rang 16 standen
und nach dem Netzeingriff unter den Wurzelkindern fehlten. Die Rechnung
verwendet die gespeicherten Bewertungen aus Stufe B.

### Hauptvergleich

| Gegner | Fälle 17–32 / ab 33 | Beitrag 17–32 | Beitrag ab 33 | D mit 95-%-Intervall | D mit Ersatz |
| --- | ---: | ---: | ---: | ---: | ---: |
| GNU Go | 45 / 114 | 1,1491 | 4,0106 | −2,8615 [−5,0738 bis −1,1701] | −3,0245 |
| Fuego | 36 / 121 | 1,9258 | 6,1730 | −4,2472 [−6,2576 bis −2,2465] | −4,1947 |

D ist der Beitrag der Ränge 17–32 abzüglich des Beitrags ab Rang 33.
Die Beiträge sind Punkte je Entscheidung über **alle 240 Entscheidungen
je Gegner**. Die deskriptiven Intervalle beruhen auf 10 000 Ziehungen
über die 24 vollständigen Blöcke. Beide Intervalle für D liegen ganz
unter null. Die Intervalle für den Beitrag ab Rang 33 liegen ganz über
null, gegen GNU Go bei [2,5149 bis 6,0486] und gegen Fuego bei
[4,6614 bis 7,8730].

Beim Ersatz der jeweils 30 Entscheidungen aus den drei Kontrollblöcken
blieben 158 bzw. 156 Vorschläge in der Auswahl. Der Beitrag ab Rang 33
blieb positiv (4,0704 bzw. 6,1228), D jeweils negativ. Damit ist die
Richtung bei beiden Gegnern bestätigt.

Der Beitrag hängt auch von der Häufigkeit ab. Gegen Fuego betrug das
mittlere Δ innerhalb der Ränge 17–32 sogar 12,8383 Punkte. Keine der
drei einzelnen Ranggruppen ab 33 erreichte dort diesen Mittelwert.
Die Priorität gilt für den Gesamtbeitrag der Gruppe.

### Was würde eine breitere Liste aufnehmen?

| Breite | GNU Go, von 159 | Fuego, von 157 | Insgesamt, von 316 |
| --- | ---: | ---: | ---: |
| 24 | 17 | 15 | 32 |
| 32 | 43 | 32 | 75 |

Vor dem Netz lagen 81 Vorschläge auf den Rängen 17–32. Bei 32 Plätzen
würden nach der historischen Netzregel zwei davon gegen GNU Go und
vier gegen Fuego verdrängt. Zusammen mit den 235 Vorschlägen ab Rang 33
blieben damit 241 von 316 (76,3 %) außerhalb der Liste.

Diese Rechnung hält die Ausgangsstellung, die Rangfolge vor dem Netz
und die Netzvorschläge fest. Sie zeigt, welche Züge die Suche an dieser
Wurzel berücksichtigen könnte. Wie oft sie diese Züge besuchen oder
spielen würde und ob sich die Spielstärke änderte, bleibt offen.
Die gespeicherten Ränge erklären weder die Beiträge einzelner Merkmale
zur Zugbewertung noch einen Gebietsverlust in einer bestimmten Region.
