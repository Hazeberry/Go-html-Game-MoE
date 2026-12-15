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
angeben, ob das Intervall vollständig unter null, über null oder über
beiden Seiten liegt. Keine Gleichwertigkeitsaussage bei Einschluss der Null.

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
aus einer verkleinerten Stichprobe. Kein Eingriff ins Spiel.
