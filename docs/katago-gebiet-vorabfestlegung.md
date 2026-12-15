# Wo verliert die KI Punkte? Stufe A mit KataGo

## 1. Frage und Reichweite

Zeigt KataGo zwischen Halbzug 100 und 200 denselben Rückgang des geschätzten
Vorsprungs wie die [P1-Buchung](daten/diagnose-p1p2/rohdaten/) mit GNU Go?
Ist er gegen GNU Go größer als gegen Fuego? Die Richtung aus P1 ist bekannt.
KataGo beurteilt dieselben Verläufe unabhängig von GNU Gos Tot-Liste.
Gegner und Bewerter sind getrennt zu benennen.

Das erfasst die gemeinsame Wirkung der Züge beider Spieler. Ein Rückgang kann
auch durch gute Antworten des Gegners entstehen. Die Diagnose liefert weder
den Verlust eines einzelnen Zugs gegenüber der besten Alternative noch einen
Vergleich der heutigen Engine mit einer älteren PWA.

## 2. Festes Archiv

[Arm D, Lauf 1](daten/muster-ohne-vorgabe/lauf1/), g-D.jsonl.gz und f-D.jsonl.gz,
je 480 Partien, je 240 mit der KI als Schwarz und Weiß. Historischer Stand
e40d82e, 120 Simulationen, ohne Vorgabe und Aufgabe, 7,5 Komi. Zuordnung zu
diagnose-p1p2/rohdaten/muster-ohne-vorgabe-{g,f}-D/p1.jsonl.gz über Gegner
und Partienummer. Keine Auswahl nach Ausgang. Die Probe bleibt im festen
Gesamtbestand und zählt dort einmal.

## 3. Messung

Jede Anfrage enthält nur die ersten 80, 100, 120, 160 oder 200 Halbzüge ab
leerem 19×19-Brett, einschließlich Pässen. Schwarz beginnt und ist an allen
Messpunkten wieder am Zug. Chinesische Regeln. KataGo 1.18.1 Eigen AVX2,
kata1-b18c384nbt-s9996604416-d4316597426.bin.gz, Prüfsummen und Lizenzprüfung
wie im Workflow zur Zeitprobe. Konfiguration aus auswertung/k3-katago.cfg.
BLACK als Perspektive, für die weiße KI Vorzeichen von scoreLead und
ownership umkehren. Positive Werte begünstigen immer unsere KI.

## 4. Hauptvergleich

Pro Partie d = scoreLead(200) − scoreLead(100) aus KI-Sicht. Pro Gegner
Mittelwert d, P1 buchung.summe und gepaarte Differenz d − buchung.summe
angeben, insgesamt und getrennt nach KI-Farbe. Zusätzlich Kontrast der
Mittelwerte d gegen GNU Go minus d gegen Fuego. Ein negativer Kontrast
bedeutet stärkeren Rückgang gegen GNU Go. Der Kontrast beschreibt zwei
Partiebestände mit verschiedenen Gegnern. Keine kausale Zuschreibung.

Deskriptive 95-%-Perzentilintervalle aus 10 000 Bootstrap-Ziehungen
(Seed 11260001). Benachbarte Nummern (1,2), (3,4) usw. als Farbpaare
zusammen ziehen, dieselben Nummern für beide Gegner und alle Zeitpunkte.
Die Intervalle bilden die Streuung zwischen Partiepaaren ab. Sie erfassen
keinen systematischen Fehler des Bewerters. Für jede Richtung getrennt
angeben, ob das Intervall vollständig unter null, über null oder die
Null einschließt. Keine Gleichwertigkeitsaussage bei Einschluss der Null.

## 5. Ergänzende Beschreibung

Für die vier aufeinanderfolgenden Abschnitte zusätzlich Änderung je zehn
Halbzüge. Für 100 bis 200 die Summe der Änderungen der 361 Besitzwerte
nach Ausgangswert aufteilen (unter −0,3, von −0,3 bis +0,3 einschließlich,
über +0,3), jeweils mit Feldzahl und getrennt nach Rand (Linien 1–3)
und Innenraum. Die Teilsummen müssen die Gesamtänderung ergeben.
Unsichere Felder sind keine regeltechnisch neutralen Punkte. Diese Skala
ist weder scoreLead noch die P1-Buchung neutralAnGG + neutralAnKI.
Keine Umrechnung in verlorene Gebietspunkte.

## 6. Zeitprobe und Freigabe

Nur Nummern 1 und 2 je Gegner, alle fünf Zeitpunkte. Ein Runner, vier
frische Prozesse mit 16, 64, 64 und 128 Besuchen je Stellung. Jeweils
Wandzeit inklusive Modellstart, ohne Download. Hochrechnung als 240
gleich große Blöcke in Jobstunden. Keine Prognose der Wartezeit.
Für d den mittleren und größten absoluten Unterschied zwischen Budgets
und zwischen Wiederholungen berichten. Keine Richtung aus vier Partien
ableiten. 64 ist der erste Kandidat. Budget und Kosten vor einem
gesonderten Go für den Hauptlauf festschreiben.

Fehlende, doppelte, fehlerhafte oder falsch zugeordnete Antworten,
abweichende Zugzahl, Farbe oder ungültige Zahlen machen die Probe ungültig.
Im Hauptlauf zusätzlich Archivprüfsummen, vollständige Schlüsselmenge,
legales Nachspiel und P1-Zuordnung prüfen. Bei Fehlern keine Hochrechnung
aus einer verkleinerten Stichprobe. Ungültig bedeutet „kein Urteil“ mit Grund und rotem Lauf.
Kein Eingriff ins Spiel.

## 7. Bezugswerte und Kontrolle der Eingaben

Die [ursprüngliche Diagnose](diagnose-p1p2.md) nennt für die Änderung von
100 bis 200 im Mittel −36,8 Punkte gegen GNU Go Stufe 1 und −5,7 gegen
Fuego mit 100 Spielen je Zug. Die [Partien](muster-ohne-vorgabe.md)
verwenden denselben Basis-Seed 226. Gleiche Nummern verbinden die
Auswertung über die Gegner hinweg, auch wenn die Zugfolgen abweichen.

SHA-256 der komprimierten Eingaben am Stand df6f5a9

| Datei | SHA-256 |
| --- | --- |
| g-D | `07513291511199d98b2574496c9ace176321cc5ff928b69545dcad8b4b19157b` |
| f-D | `aa988bd338b792b805c8998439e2c204e60541a6557f1b1dad1b63ba214d44df` |
| P1 g-D | `15e972a42c7dfcbf018b07445f6b530aed56b001d06d8f2a7e4032562b75bb29` |
| P1 f-D | `4b0fe23c761f059714679583927a07c4ed0e1f0aa51a3c1cc235562d48845ba6` |

## 8. Nachtrag zur Zeitprobe und Vorschlag für Stufe A

[Actions 49455121087](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49455121087),
Commit 3a30a66, Intel Xeon 6975P-C mit vier logischen CPUs. Gültig,
viermal 20 vollständige Antworten. Der einmalige Start über den Branch
wurde anschließend durch manuellen Start ersetzt.

| Besuche | Sekunden je 20 Stellungen | Hochrechnung in Jobstunden |
| --- | ---: | ---: |
| 16 | 31,91 | 2,13 |
| 64 | 116,48 | 7,77 |
| 64 erneut | 117,43 | 7,83 |
| 128 | 229,86 | 15,32 |

Absolute Differenzen von d in Punkten für vier Partien, jeweils im
Vergleich zum ersten Durchgang mit 64 Besuchen

| Vergleich | Mittel | Maximum |
| --- | ---: | ---: |
| 16 | 0,603 | 1,342 |
| 64 erneut | 0,867 | 3,121 |
| 128 | 0,557 | 0,729 |

Bei gleichem Budget schwankt die Schätzung. Die Ursache ist offen.
Vier Partien belegen weder die Gleichwertigkeit der Budgets noch die
Genauigkeit gegenüber dem tatsächlichen Spielwert. Zur Stabilität der
Besitzkarten wurde hier nur das Ausgabeformat geprüft.

**Vorschlag vor Freigabe** — 64 Besuche, 240 Blöcke wie in der Probe
(je zwei aufeinanderfolgende Nummern gegen beide Gegner), 20 Jobs mit
je zwölf Blöcken. Jeden zehnten Block ab Block 10 im selben Job in einem
frischen Prozess wiederholen. Die 24 Wiederholungsblöcke zählen separat.
Das ergibt 4 800 Haupt- und 480 Kontrollstellungen, rund 8,6 Jobstunden
reine Analyse. Bei 20 gleichzeitig verfügbaren gleich schnellen Runnern
braucht der längste Job mit 14 Blöcken etwa 27 Minuten zuzüglich Einrichtung.
Die Schätzung beruht auf einem Runner.

Je Gegner für die 48 wiederholten Partien die mittlere, mittlere absolute
und maximale absolute Abweichung von d sowie die Änderung des Hauptkontrasts
bei Ersatz der ersten durch die zweiten Werte berichten. Wechselt dabei
die Richtung eines Mittelwerts oder des Kontrasts, die jeweilige Richtung
als instabil bezeichnen. Für Besitzwerte die mittlere absolute Abweichung
je Feld und Zeitpunkt angeben. Unvollständige Kontrollen machen den Lauf
ungültig. Die Zeitprobe allein gibt den Hauptlauf nicht frei.

## 9. Umsetzung vor dem Hauptlauf

[Messung](../auswertung/katago-gebiet/messung.py),
[Bericht](../auswertung/katago-gebiet/bericht.py) und
[Workflow](../.github/workflows/katago-gebiet.yml) setzen §8 mit 64 Besuchen
um. Die Kostenannahme bleibt bei 8,6 Jobstunden für die Analyse. Der Workflow
ist nur manuell auf main ausführbar. Der Messlauf braucht ein eigenes Go.

- Die 20 Jobs bekommen jeweils zwölf aufeinanderfolgende Blöcke.
  Block b umfasst die Nummern 2b−1 und 2b beider Gegner. Nach jedem
  zehnten Block folgt sofort die Wiederholung im selben Job. Jeder Block
  und jede Wiederholung startet einen eigenen KataGo-Prozess.
- Die Messung prüft die vier Archivdateien, Partieparameter, P1-Zuordnung
  und Zählidentität. Vor der Anfrage spielt sie bis 200 nach und prüft
  Belegung, Schläge, Selbstmord und positionelles Superko. Pässe sind von
  der Wiederholungsprüfung ausgenommen. Der Bericht erzeugt dieselben
  Anfragen erneut und prüft deren SHA-256, Lauf, Commit und alle Antworten.
- Die 10 000 Bootstrap-Stichproben verwenden Python random.Random mit
  choices und jeweils 240 gezogenen Farbpaaren mit Zurücklegen. Für
  jeden Vergleich startet die gleiche Folge neu. Die Grenzen sind linear
  interpolierte Quantile an den Positionen 0,025 und 0,975 der sortierten
  Werte (Index 0 bis 9 999). Der Kontrast wird vor dem Ziehen paarweise
  gebildet. Für die Abschnitte werden ebenfalls Intervalle ausgegeben.
- Die Besitzsummen gelten je Gegner über alle Partien. Zusätzlich steht
  die mittlere Summe je Partie daneben. Die Kontrolle mittelt die absoluten
  Besitzabweichungen je Zeitpunkt über alle 48 × 361 Feldvergleiche pro
  Gegner. Auch ein Wechsel von oder zu genau null gilt für den Ersatz
  der d-Mittelwerte und des Kontrasts als instabil.
- Der Bericht sichert ergebnis.json, bericht.md und rohdaten.tar mit
  komprimierten Blockdateien als Actions-Artefakt und auf
  `ergebnisse/katago-gebiet-lauf<N>` unter `docs/daten/katago-gebiet/lauf<N>/`.
  Erneute Versuche erhalten den Zusatz `-versuch<M>`. Jeder Block nennt
  den Versuch seiner Erhebung. Die Dateien enthalten die für die Auswertung
  nötigen KataGo-Antwortfelder aus Sicht von Schwarz. Das Netz bleibt
  auf dem Runner. Bei unvollständigen Daten entfällt die Auswertung,
  der Bericht nennt den Grund und der Lauf wird rot.

Der Integrationstest verwendet echte Zugfolgen und künstliche Antworten
für 264 Prozessaufrufe. Er verkürzt die Bootstrap-Rechnung. Die Zeitprobe
aus §8 hat das echte KataGo verwendet. Sie prüft weder den Transport
der Artefakte noch die Ergebnissicherung des neuen Workflows.

## 10. Ergebnis von Lauf 1

[Gültiger Lauf 49472614935](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49472614935)
auf `1de7e7453ab1229e4f16a6cf067199e04a8adb2f`. Alle 20 Analysejobs und der
Berichtsjob waren erfolgreich. Die Spielzüge stammen vom historischen
Stand [e40d82e](muster-ohne-vorgabe.md), die Auswertung von #510.
480 Partien je Gegner, je 240 mit der KI als Schwarz und Weiß, ergeben
4 800 Hauptstellungen. Die 480 Kontrollstellungen zählen getrennt.

[Bericht](daten/katago-gebiet/lauf1/bericht.md) ·
[Zahlen in voller Genauigkeit](daten/katago-gebiet/lauf1/ergebnis.json) ·
[264 Rohdatenblöcke](daten/katago-gebiet/lauf1/rohdaten.tar).
Alle drei Dateien stammen unverändert aus
`ergebnisse/katago-gebiet-lauf1` (Commit `a993053fedf97fefa18b2d5c21a2717d97504d7d`).

### Änderung des Vorsprungs von Halbzug 100 bis 200

Mittelwerte in Punkten aus Sicht der KI, in Klammern die deskriptiven
95-%-Intervalle aus §4. P1 bezeichnet GNU Gos Zählung in beiden Partiebeständen.

| Gegner | KataGo | P1 | Gepaarte Differenz KataGo − P1 |
| --- | ---: | ---: | ---: |
| GNU Go | −36,77 [−39,42 bis −34,18] | −36,80 | +0,03 [−2,65 bis +2,67] |
| Fuego | −8,08 [−11,42 bis −4,59] | −5,67 | −2,41 [−5,39 bis +0,58] |

KataGo bestätigt den Rückgang gegen beide Gegner. Gegen GNU Go fällt er um
28,69 Punkte größer aus (Kontrast −28,69 [−33,31 bis −24,22]). Auch in
allen vier Gruppen aus Gegner und KI-Farbe liegt das Intervall für KataGo
unter null. Beide Intervalle der Differenz zu P1 schließen null ein.
Das belegt weder Gleichwertigkeit noch Übereinstimmung in einzelnen Partien.

### Zeitlicher Verlauf und Besitz

| Halbzüge | Gegen GNU Go je 10 Halbzüge | Gegen Fuego je 10 Halbzüge |
| --- | ---: | ---: |
| 80–100 | −1,61 | −1,05 |
| 100–120 | −3,26 | −0,60 |
| 120–160 | −3,50 | −0,45 |
| 160–200 | −4,06 | −1,27 |

Den stärksten mittleren Rückgang pro zehn Halbzüge zeigt bei beiden Gegnern
der letzte untersuchte Abschnitt. Gegen Fuego schließen die Intervalle für
100–120 und 120–160 null ein. Unterschiede zwischen Abschnitten wurden
nicht eigens getestet. Der Verlauf nach 200 ist hier offen.

Die folgende Zusammenfassung addiert je Lage die drei Ausgangsklassen
aus dem Bericht. Sie entstand nach dem Lauf. Einheit ist die Summe der
Änderungen von KataGos Besitzwerten je Partie von 100 bis 200.

| Lage | Felder je Brett | Gegen GNU Go | Gegen Fuego |
| --- | ---: | ---: | ---: |
| Rand (Linien 1–3) | 192 | −23,98 | −16,93 |
| Innenraum | 169 | −11,73 | +10,42 |

Der Rand verliert in beiden Beständen an geschätztem Besitz. Im Innenraum
gehen die Richtungen auseinander, besonders bei anfangs unsicheren Feldern
(−5,90 gegen GNU Go und +8,97 gegen Fuego). Zahl und Ausgangslage dieser
Felder unterscheiden sich. Die Summen sind keine Gebietspunkte. Auch ein
Zug im Innenraum kann den Rand sichern. Aus dem Ort der Veränderung folgt
daher keine Empfehlung, öfter am Rand zu spielen.

### Wiederholung und Reichweite

Je 48 Partien wurden pro Gegner nochmals bewertet. Die absolute Abweichung
von d betrug im Mittel 0,12 Punkte gegen GNU Go und 0,23 gegen Fuego,
maximal 0,72 und 4,11. Beim Ersatz der Erstwerte wechselte keine der
geprüften Richtungen. Der Kontrast änderte sich um −0,009 Punkte.

Die Ergebnisse sprechen gegen GNU Gos Zählweise als alleinige Erklärung
für den großen Rückgang. Sie messen ganze Verläufe mit Zügen beider Seiten.
Offen bleiben der Beitrag einzelner KI-Entscheidungen, die Ursache in der
Suche und die Übertragbarkeit auf den heutigen Spielstand.
