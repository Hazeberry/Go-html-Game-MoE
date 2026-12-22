<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Stufe E – Bleibt der Gebietsvorteil nach einer Antwort erhalten?

Vorabfestlegung zur [Zerlegung der Zugbewertung, Stufe D §10](katago-zugzerlegung-vorabfestlegung.md#10-ergebnis-von-lauf-1).
Gegenstand ist die historische KI auf `e40d82e`. Das Spiel bleibt unverändert.
Umsetzung, Zeitprobe und Hauptlauf in GitHub Actions brauchen jeweils
eine eigene Freigabe.

## 1. Frage und Reichweite

Stufe D hat 235 Vorschläge von KataGo untersucht, die vor dem Endspielnetz
auf Rang 33 oder weiter hinten lagen und anschließend unter den 16
Wurzelkindern fehlten. Im Mittel trug die Gebietsbewertung nach Bouzy
bei beiden Gegnern am meisten zum Abstand zu Rang 16 bei. Nur gegen
Fuego erfüllte sie die Vorrangregel. Ohne den Gebietsterm wären 9 der
235 Vorschläge in die Auswahl gelangt.

Wir vergleichen auf demselben Brett zwei Steinzüge.

- **B** stand in der historischen Liste vor dem Netz auf Platz 16.
- **K** ist der damalige Vorschlag von KataGo. Er bleibt fest.

**Hauptfrage je Gegner.** Wenn der Gebietsterm B gegenüber K begünstigte,
wie oft hatte B auch auf der ungewichteten Bouzy-Karte einen Vorsprung,
der nach je einer gegnerischen Antwort schrumpft, während KataGo K in
Punkten besser bewertet? Alle drei Bedingungen müssen im selben Fall
zutreffen. §5 legt fest, wann wir von einer Mehrheit sprechen.

Wir untersuchen außerdem, ob neu beanspruchte Felder wieder verloren gehen,
ob K bereits beanspruchte Felder besser sichert und wo auf dem Brett
diese Unterschiede auftreten. Die Antwort wählt in beiden Zweigen KataGo.
GNU Go und Fuego bezeichnen die Gegner der ursprünglichen Archivpartien.

Der tatsächlich gespielte Zug A kann von B abweichen. Das Δ aus Stufe B
vergleicht K mit A und beantwortet die Frage zu B nicht. Auch ein klarer
Befund hier würde weder den Verlust der gespielten Partie erklären noch
belegen, dass eine Änderung von `gebietZug` die KI stärkt.

## 2. Feste Eingaben und Auswahl

Grundlage ist [Stufe D, Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49738074111),
Versuch 1, gültig, Werkzeug `d5fefa82be859552e8f1435c9511da68cd4d5ea3`.
Die folgenden Dateien stammen aus [PR #521](https://github.com/Hazeberry/Go-html-Game-MoE/pull/521).
Alle SHA-256 gelten für die unveränderten Dateibytes vor dem Einlesen.

| Datei | SHA-256 |
| --- | --- |
| [faelle.csv](daten/katago-zugzerlegung/lauf1/faelle.csv) | `46215a36fb54a576b68944ca84c70d9e6ffb2414f643ed0a446e0004f4986396` |
| [ergebnis.json](daten/katago-zugzerlegung/lauf1/ergebnis.json) | `932fd8afe4ef645c5694856a591f9e0fe02e5b6c94d9190399833a818b42a884` |
| [rohdaten.tar](daten/katago-zugzerlegung/lauf1/rohdaten.tar) | `50773cca46dac039a210038bdb677686d4f739d9bc67bd78c6e46beaa5199303` |

Für die vollständigen Zugfolgen die beiden komprimierten Archive
`g-D.jsonl.gz` und `f-D.jsonl.gz` samt Prüfsummen aus
[Stufe A §7](katago-gebiet-vorabfestlegung.md#7-bezugswerte-und-kontrolle-der-eingaben)
verwenden. Auswahl, Blockreihenfolge, Farben, Seeds und Zeitpunkte
gemäß [Stufe B §2](katago-zugdiagnose-vorabfestlegung.md#2-material-und-vorab-bestimmte-auswahl).
Historische KI mit 120 Simulationen, ohne Vorgabe und Aufgabe.

1. Alle 480 Hauptentscheidungen aus 96 Partien eindeutig über Block,
   Durchgang, Gegner, Partienummer und Halbzug t verbinden. Die 60 alten
   Wiederholungen getrennt auf Vollständigkeit prüfen und ausscheiden.
   Die neuen Kontrollen aus §7 verwenden dieselben B und K wie der
   Hauptdurchgang.
2. Genau `art=h`, `grund=außerhalb`, `r >= 33` auswählen. Mit `haupt`,
   den Rängen in `vor`, den fehlenden Kindern in `nach[:16]` und den
   Kandidatenprotokollen aus D abgleichen. B ist `vor[15]`, selbst wenn
   das Netz B später verdrängte. A, B und K als getrennte Rollen führen.
   Alle 235 Fälle analysieren, auch bei B = A und bei negativem Δ aus Stufe B.
3. Je Fall ist H die Bedingung `d_Gebiet > 0` aus der ungerundeten CSV.
   Damit ist die Gruppe für das Hauptmaß vor jeder neuen Anfrage festgelegt.
   Die übrigen Fälle dienen dem Vergleich. Keine Ersetzung, keine Auswahl
   nach späterem Spielverlauf, Größe der Differenz oder neuen Urteilen.

| Archivgegner | Alle ab Rang 33 | H, Vorteil B | Gleich | Vorteil K |
| --- | ---: | ---: | ---: | ---: |
| GNU Go | 114 | 65 | 24 | 25 |
| Fuego | 121 | 90 | 6 | 25 |

## 3. Zwei Fortsetzungen je Stellung

X ist B oder K. Von der Ausgangsstellung S nach genau t−1 Halbzügen
aus entstehen je Zweig zwei Bretter.

| Brett | Zugfolge ab S | Am Zug | Neue Analyse |
| --- | --- | --- | --- |
| X₁ | X | Gegenseite | Antwort Rₓ, Punktevorsprung und Besitzwerte |
| X₂ | X, Rₓ | historische KI | Punktevorsprung und Besitzwerte nach der Antwort |

Für jedes Brett eine eigene Anfrage mit genau der vollständigen Zugfolge
ab leerem Brett einschließlich Farben und Pässen. Keine späteren Archivzüge.
KataGo auf X₁ bestimmt Rₓ über den eindeutigen Eintrag `moveInfos.order == 0`.
Die beiden Antworten dürfen verschieden sein. Bei Pass bleibt das Brett
gleich, die Zugfolge wächst um den Pass und die Seite wechselt. Da X ein
Steinzug ist, beendet dieser Pass die Partie nicht. Keine Ausweichwahl
bei einer ungültigen Antwort.

Wie in [Stufe B §4](katago-zugdiagnose-vorabfestlegung.md#4-katago-schlägt-vor-und-bewertet-anschließend-beide-züge)
gelten KataGo 1.18.1 Eigen AVX2, Netz `kata1-b18c384nbt-s9996604416-d4316597426.bin.gz`,
19×19, chinesische Regeln, 7,5 Komi. Download, Prüfsummen und Lizenzprüfung
aus dem [Workflow von Stufe B](https://github.com/Hazeberry/Go-html-Game-MoE/blob/6af0d2aa5f4dccb6d7aa08b79be8da6d61809326/.github/workflows/katago-zugdiagnose.yml)
übernehmen. [Konfiguration](../auswertung/k3-katago.cfg) mit SHA-256
`9c7c925bec4314408ec924527a0554bea30509f1753a12c043542ce7cfb37b22`.
Je Anfrage `maxVisits=64` ausdrücklich setzen, `includeOwnership=true`
und ausschließlich den letzten Halbzug analysieren. Die Einstellung
`reportAnalysisWinratesAs=BLACK` gilt auch bei wechselnder Seite am Zug.
Für die weiße KI `rootInfo.scoreLead` und alle 361 `ownership`-Werte
negieren. Positiv begünstigt immer die historische KI.

Pro Block und Durchgang vier frische Analyseprozesse in der Reihenfolge
B₁, K₁, B₂, K₂. Innerhalb jeder Rolle nach Gegner (g, f), Partienummer
und t aufsteigend sortieren. Keine Baumübernahme zwischen den Rollen.
Anfragen und Endantworten über eindeutige IDs einschließlich Durchgang
und Rolle verbinden. Für K dieselbe Neuanalyse wie für B, auch wenn zu K
schon ein Wert aus Stufe B vorliegt.

## 4. Von der Einflusskarte zur vergleichbaren Bilanz

Die [historische Bouzy-Karte](https://github.com/Hazeberry/Go-html-Game-MoE/blob/e40d82eb140099701d7fc4f275be275e06c374d6/index.html#L3204-L3265)
mit fünf Ausbreitungs- und 21 Erosionsschritten auf S und den vier
Folgebrettern vollständig berechnen. Die `index.html` per `git show`
aus `e40d82eb140099701d7fc4f275be275e06c374d6` lesen und SHA-256
`790872377c9107d151d67ba496397599be44c76220de2477a085c9efabaf2cc5`
prüfen. Gefangene nach den Regeln entfernen. Keine zusätzliche Tot-Liste,
kein KI-Suchlauf, keine erneute Kandidatenwahl.

Für Feld i auf Brett T sei z(T,i) das Vorzeichen der Karte aus KI-Sicht,
also +1 für eigene Zone, 0 für umstritten oder neutral, −1 für gegnerische
Zone. Besetzte Punkte zählen mit. Z(T) ist die Summe über alle 361 Felder.
Die Änderung eines Feldes von −1 auf +1 zählt zwei Bilanzschritte.

- g₁(X) = Z(X₁) − Z(S) ist der sofortige Gewinn.
- g₂(X) = Z(X₂) − Z(S) ist der Gewinn nach der Antwort.
- D₁ = g₁(B) − g₁(K) und D₂ = g₂(B) − g₂(K) messen den Vorsprung von B.
- E = D₁ − D₂. Ein positives E bedeutet, dass sich die Bilanz zugunsten
  von K verschiebt. Auch bei positivem E kann B anschließend vorn liegen.

Die Zuordnung zur historischen Zugbewertung für beide Kandidaten prüfen.
Aus g₁ müssen `gz = 80 × g₁` und `tie = max(−1, min(1, g₁ / 20))` folgen.
Mit dem jeweiligen Krisengewicht w aus Stufe D muss
`(1 − w) × (gz + tie)` dem Gebietsbeitrag von X entsprechen. Beide
Einzelterme, w, die Beiträge und ihre Differenz mit den Rohdaten und der
CSV abgleichen. Die Gewichtung kann die Richtung ändern. Deshalb D₁
gesondert prüfen und Fälle mit H und D₁ ≤ 0 im Nenner behalten.
Nach der Antwort wird nur die Karte neu berechnet. Es gibt dann keinen
hypothetischen zweiten Wert des ursprünglichen Zuges im Kandidatenscore.

## 5. Hauptmaß und Entscheidung

P₁ ist KataGos `scoreLead` nach K minus dem nach B, jeweils auf dem
ersten Folgebrett aus KI-Sicht. P₂ ist dieselbe Differenz nach den beiden
Antworten. P₁ vergleicht die beiden Züge bei freier Antwortwahl in der
Suche. P₂ beschreibt die ausgewählten Fortsetzungen. Beide sind geschätzte
Punktdifferenzen. Bouzy-Bilanz, interne Zugbewertung und Besitzwerte
werden weder in Spielpunkte umgerechnet noch von P₁ abgezogen.

**Hauptmaß je Gegner** ist die Anzahl der Fälle in H, die alle folgenden
Bedingungen erfüllen, geteilt durch 65 gegen GNU Go bzw. 90 gegen Fuego.

1. D₁ > 0. Die ungewichtete Karte gibt B unmittelbar den Vorzug.
2. E > 0. Der Vorsprung von B schrumpft nach den Antworten.
3. P₁ > 0. KataGo schätzt den Vorsprung der KI nach K höher ein als nach B.

Alle Vergleiche erfolgen strikt und vor Rundung. Ein Gleichstand erfüllt
die betreffende Bedingung nicht. Beispiel mit D₁ = 8, D₂ = 3 und
P₁ = +2,5 in H zählt als Treffer. B hat weiterhin drei Bilanzschritte
Vorsprung. Bei D₂ = 8 wäre es kein Treffer. Ein positiver Wert von P₁
kann auch bei einem sehr kleinen Unterschied auftreten. Deshalb werden
Größenordnung und Stabilität separat ausgewiesen.

Die Schwelle von 50 % beantwortet allein die Frage nach einer Mehrheit
der betroffenen Entscheidungen. Das gemeinsame Auftreten gilt je Gegner
als **überwiegend**, wenn die Untergrenze aus §7 über 50 % liegt und der
Anteil mit Ersatz ebenfalls über 50 % liegt. Liegen Obergrenze und
Ersatzanteil beide unter 50 %, gilt es als **in der Minderheit**.
Sonst bleibt die Richtung **offen**, auch bei genau 50 %. Eine gemeinsame
Richtung verlangt dasselbe eindeutige Ergebnis bei beiden Gegnern.
Eine offene Richtung ist ein gültiger Befund.

Damit kleine Unterschiede erkennbar bleiben, zusätzlich je Gegner berichten:

- Die acht Kombinationen der drei Bedingungen in H, mit Anzahl und Anteil.
  Innerhalb der Treffer trennen, ob D₂ positiv, null oder negativ ist.
  Zusätzlich Treffer mit P₁ ≥ 1 Punkt, mit P₂ > 0 und mit D₂ ≤ 0 jeweils
  getrennt auf den vollständigen H-Nenner beziehen. Kein weiteres Urteil.
- Für alle Fälle, H sowie die beiden übrigen Gruppen aus §2 getrennt
  Anzahl, vertretene Partien und Blöcke, Mittelwert, Median und
  Vorzeichenhäufigkeiten von g₁ und g₂ je Zug, D₁, D₂, E, P₁ und P₂.
  Auch B = A und B ≠ A getrennt ausweisen. Leere Gruppen mit Anzahl null
  und ohne abgeleitete Werte führen.
- Je Gegner die fünf Treffer mit dem größten P₁ und die fünf Fälle aus H
  mit dem kleinsten P₁ als Beispiele. Bei Gleichstand aufsteigend nach
  Partienummer und t. Falls weniger vorhanden sind, alle zeigen.
  Brett, B, K, Antworten, Karten und beide Punktschätzungen verlinken.

## 6. Ausweitung, Sicherung und Ort

Ein kleineres D₂ kann durch einen großen Gegenzug anderswo entstehen.
Deshalb die **gleichen Felder** in der Ausgangsstellung, nach dem Zug
und nach der Antwort verfolgen. Für beide Varianten ist die Ausgangskarte
dieselbe. Folgende Aufteilung ist beschreibend und ändert §5 nicht.

### Neu beanspruchte und bereits eigene Felder

- **Ausweitung.** Für X alle Felder mit z(S,i) ≤ 0 und z(X₁,i) = +1
  markieren. Wie viele davon bleiben auf X₂ eigen, werden neutral oder
  gegnerisch? Die neu eigenen Felder nach vorher neutral und vorher
  gegnerisch aufteilen. Anteil der wieder verlorenen Felder als Summe der
  Verluste geteilt durch Summe der neu eigenen Felder angeben. Ohne neue
  Felder entfällt der Anteil. Zugewinne auf anderen Feldern heben einen
  solchen Verlust nicht auf.
- **Sicherung.** Für die gemeinsame Menge z(S,i) = +1 zählen, wie viele
  Felder nach der Antwort nur bei K, nur bei B, bei beiden oder bei keinem
  Zug eigen sind. „Nur K“ minus „nur B“ ist der Sicherungsvorteil von K.
  Auch die entsprechenden Zahlen unmittelbar nach dem Zug ausgeben.
- **KataGo als Vergleich.** Auf den neu eigenen Feldern je Variante und
  auf den ursprünglich eigenen Feldern die Besitzwerte von X₁ und X₂
  ausweisen, jeweils Feldzahl und Mittel über die Feldvorkommen. Auf der
  gemeinsamen Ausgangsmenge zusätzlich die Summe der Besitzdifferenzen
  K minus B je Stellung bilden. Ein positiver Wert spricht dort für K.
  Die Ausgangsmenge stammt aus Bouzy. KataGos Besitzwerte sind
  Schätzungen unter Fortsetzungen, keine Feststellung sicheren Gebiets.

Für beide Fragen die gesetzten Steine und Schläge kenntlich machen.
Neben der vollständigen Rechnung dieselbe Aufteilung für die Felder
zeigen, die auf **allen fünf Brettern leer** sind. Diese gemeinsame
Teilmenge verhindert, dass schon das Besetzen eines Punkts als gesichertes
leeres Gebiet erscheint. Sie hängt von beiden Fortsetzungen ab.

### Region der Änderung

Für Zeile und Spalte ab 0 sind die Abstände zu den jeweils nächsten
Bretträndern `min(y,18−y)` und `min(x,18−x)`. Sind beide kleiner als 3,
ist das Feld eine Ecke. Ist genau einer kleiner als 3, ist es ein Randfeld.
Sonst gehört es zum Innenraum. Die drei Regionen umfassen 36, 156 und
169 Felder. Ecke und Rand zusammen entsprechen den Linien 1–3 aus Stufe A.

Je Region die Feldzahlen aus Ausweitung und Sicherung sowie die Beiträge
zu D₁, D₂ und E durch Einschränkung der Kartensummen auf diese Region
zeigen. Zusätzlich die Summe der KataGo-Besitzdifferenzen K minus B
je Region für beide Zeitpunkte ausgeben. Die drei Teilsummen müssen
jeweils den Gesamtwert für dieselbe Feldmenge ergeben. Die Region
des gesetzten Steins getrennt als Kreuztabelle für B und K berichten.
Ein Zug am Rand kann Besitz im Innenraum verändern.

Alle Feldmaße je Gegner für die ganze Auswahl und H ausgeben. Zählwerte
summieren und pro Entscheidung mitteln, Anteile nur mit ihren Nennern
ausweisen. Felder derselben Stellung sind keine unabhängigen Fälle.

## 7. Unsicherheit und Wiederholungen

Die Einheit für die Unsicherheit ist der vollständige Block aus Stufe B.
Gegner, Farben, Stellungen derselben Partie und beide Fortsetzungen
zusammenhalten. Alle 24 Blöcke einschließlich solcher ohne Treffer
oder ohne H behalten. Pro Gegner und Block Zähler und Nenner speichern.
Die Quote aus den Summen muss die Quote aus den Fallzeilen ergeben.

Für beide Gegner dieselben 10 000 Ziehungen zu je 24 Blockindizes mit
Zurücklegen, einmal `random.Random(11260001)` und dann je Ziehung
`choices` in der Reihenfolge aus Stufe B §2. Je Ziehung beide Quoten
aus den gezogenen Zähler- und Nennersummen neu bilden. Das Maximum der
absoluten Abweichungen beider Quoten von ihren Originalwerten speichern.
Die gemeinsame Halbbreite ist das 95-%-Quantil der sortierten Maxima,
linear interpoliert an Position 0,95 × 9999 ab 0. Je Quote Originalwert
± Halbbreite, auf [0, 1] begrenzt. Bei Nenner null in einer Ziehung
für den betroffenen Gegner die maximal mögliche Abweichung
`max(Quote, 1 − Quote)` ansetzen und die Anzahl solcher Ziehungen melden.
Das deskriptive Band erfasst die Streuung zwischen Blöcken.

**Ersatzkontrolle.** Je Gegner die ersten drei Blöcke mit mindestens
einem H-Fall dieses Gegners in der festen Blockreihenfolge wählen.
Die Vereinigung dieser Blocklisten vor der Analyse festhalten. Jeden
dieser Blöcke einmal vollständig für beide Gegner mit frischen Prozessen
im selben Job wiederholen. Keine doppelte Wiederholung eines Blocks.
Die Auswahl verwendet nur gespeicherte Werte aus D. Für alle anderen
Blöcke gilt allein der erste Durchgang.

Ausgangsbretter, B, K, beide ersten Folgebretter und deren Bouzy-Karten
müssen identisch sein. Die Antwort erneut bestimmen und jeweils genau
diese Antwort im zweiten Schritt verwenden. Wechsel der Antworten,
der drei Bedingungen und des gemeinsamen Treffers sowie mittlere und
größte absolute Änderung von P₁, P₂ und E berichten. Für den Ersatzanteil
alle Erstwerte der Kontrollblöcke durch ihre Wiederholungen ersetzen,
die Nenner bleiben unverändert. Unterschiede zwischen KataGo-Durchgängen
sind möglich. Die Kontrolle misst weder die Unsicherheit der ursprünglichen
Auswahl von K noch systematische Fehler von KataGo.

## 8. Prüfung, Zeitprobe und Ausgabe

**Prüfungen vor einem Urteil**

- Vollständige, eindeutige und endliche Eingaben nach §§2–4 verlangen.
  Die Zugfolge bis t−1 mit beiden Farben, Pässen, Gefangenen, Ko und
  Stellungswiederholung nachspielen. Gegen das archivierte Brett Stein
  für Stein prüfen. B und K müssen verschiedene legale Steinzüge sein.
  Auch die Antworten auf ihrem jeweiligen Brett prüfen. Das historische
  Regelwerk und die unabhängige [Regelprüfung aus Stufe A](../auswertung/katago-gebiet/messung.py)
  müssen die Fortsetzungen akzeptieren und dieselben Bretter ergeben.
- Je erwarteter ID genau eine vollständige Endantwort ohne Fehler oder
  Warnung. Keine fremden IDs, Zwischenergebnisse oder still ausgelassenen
  Anfragen. Zugnummer t bzw. t+1, Seite am Zug, mindestens 64 gemeldete
  Wurzelbesuche, endlicher Punktevorsprung und 361 endliche Besitzwerte
  in [−1, 1] prüfen. Feldfolge von A19 bis T1 zeilenweise, ohne Spalte I.
- Im Berichtsjob den Plan aus den Archiven und den gespeicherten
  Antworten neu erzeugen. Jede tatsächliche Anfrage mit dem Plan
  vergleichen. Karten mit einer eigenständigen Implementierung der
  historischen Regeln feldweise im Vorzeichen nachrechnen. Die
  Prüfrechnung muss alle Nachbarwerte aus dem vorigen Schritt lesen.
  Farbwechsel, Pass, Eckkoordinaten, Schläge, illegale Rückschläge,
  unterschiedliche Krisengewichte, alle Grenzfälle der Trefferregel,
  fremde und doppelte Antworten, Summen und Ersatz an künstlichen Fällen
  testen.
- Je Zug g₂ − g₁ auch als Änderung durch die Antwort berechnen. E muss
  der Änderung bei K abzüglich der Änderung bei B entsprechen. Alle
  Mengenaufteilungen und Regionalbilanzen prüfen. Schlüssel, Bretter,
  Zählwerte und ganzzahlige Bilanzen exakt vergleichen. Absolute Toleranz
  10⁻⁹ für einzelne rechnerische Identitäten, 10⁻⁷ für unnormierte
  Gleitkommasummen. Keine Toleranz oder Rundung bei der Klassifikation.

**Zeitprobe und Hauptlauf**

Beide Aufträge laufen getrennt und manuell auf `main`. Für die Zeitprobe
den Block mit den meisten der 235 Fälle wählen, bei Gleichstand den
ersten in der festgelegten Reihenfolge. Den Block einschließlich
Wiederholung vollständig prüfen. In der Probe gelten die Gesamtzahlen
aus §2 für die Auswahlprüfung, die Analysepflicht gilt nur für den
Probeblock. Keine Entscheidung nach §5 und kein Bericht zu den
inhaltlichen Richtungen aus der Probe. Zeit für Einrichtung, Karten
und die vier Anfragetypen einschließlich Prozessstarts getrennt messen.

Für den Hauptlauf sind 24 Analysejobs und ein Berichtsjob vorgesehen.
Die 235 Fälle erfordern 940 neue Anfragen. Die Wiederholungen in bis
zu sechs Kontrollblöcken mit je höchstens 20 Fällen ergeben bis zu
480 weitere Anfragen. Die Zeitprobe umfasst höchstens 160 Anfragen.
Nach der Probe tatsächliche Sollzahlen, erwartete Jobstunden, Zeitgrenzen
und endgültige Aufteilung vor dem Go für den Hauptlauf festhalten. Dieser erhebt auch
den Probeblock neu. Keine Übernahme von Probeantworten. Änderungen an
Budget oder Verfahren erfordern einen Nachtrag vor der Messung.

**Gültigkeit und Sicherung**

Nur ein vollständiger Auftrag mit bestandenen Prüfungen ist gültig.
Bei einem Fehler **KEIN URTEIL** mit Grund und betroffenem Schlüssel,
Diagnosedaten sichern und den Lauf rot beenden. Im Hauptlauf
`bericht.md`, `ergebnis.json`, Falltabelle mit Rohmaßen, Blockwerte,
Kontrollen, Anfragen und Antworten sowie die Karten und Zugfolgen
komprimiert sichern. Je Block Werkzeug-Commit, Messstand, Lauf-ID,
Versuch, Modus, Eingabeprüfsummen, Programm- und Netzversion, CPU,
Laufzeiten und Prozessfehler dokumentieren. Netzgewichte verbleiben auf
dem Runner. Ergebnisbranch `ergebnisse/katago-bouzy-lauf<N>`, Verzeichnis
`docs/daten/katago-bouzy/lauf<N>/`, ab Versuch 2 jeweils mit dem Zusatz
`-versuch<M>`. Probe und Hauptlauf getrennt kennzeichnen.

## 9. Grenzen der Aussage

K stammt aus einer früheren Suche desselben Bewerters. Frische Prozesse
trennen die Suchen, die Vorlieben des Netzes bleiben verwandt. Die
Auswahl nach Rang und anschließend nach Gebiet bevorzugt Stellungen mit
auffälligen Bewertungsunterschieden. Schon durch diese Auswahl kann der
Abstand bei erneuter Betrachtung schrumpfen. Eine Antwort kann anderswo
auf dem Brett groß sein. Auch deshalb werden Feldwechsel und Punkturteile
getrennt berichtet.

Ein Treffer zeigt das gemeinsame Auftreten der drei Merkmale. Ob die
Antwort den geschätzten Punktevorteil verursacht, bleibt offen. Eine
Antwort reicht auch nicht für ein Urteil über die langfristige Sicherheit
einer Gruppe. Der Befund gilt für diese historische KI, diese Archivfälle
und dieses KataGo-Budget. Eine Änderung der Gewichte, ein Vergleich mit
dem heutigen Browser und eine Spielstärkemessung sind eigene Fragen.

## 10. Umsetzung

Der [Workflow](../.github/workflows/katago-bouzy.yml) läuft manuell auf
`main`. Die Vorgabe `zeitprobe` startet einen Analysejob. Der
[Auswahlplan](../auswertung/katago-bouzy/plan.py) bestimmt dessen Block
erst im Job anhand der geprüften Falltabelle. Bei `hauptlauf` bearbeitet
jeder der 24 Analysejobs einen Block einschließlich der für ihn
vorgesehenen Wiederholung. In beiden Modi folgt ein Berichtsjob.

### Durchführung und Gegenprüfung

- Die [historische Regelprüfung](../auswertung/katago-bouzy/karten.js)
  lädt die geprüfte Engine aus dem Git-Verlauf. Sie setzt die Zugfolge
  auf dem leeren Brett, führt Ko und Historie je Zweig getrennt fort
  und berechnet die Karten. Die unabhängige Prüfung aus Stufe A spielt
  die Folgen zusätzlich mit vollständigen Brettbelegungen nach.
- Die [Messung](../auswertung/katago-bouzy/messung_e.py) prüft zunächst
  S, B₁ und K₁. Erst mit beiden Antworten entstehen B₂ und K₂.
  Der zweite Kartenaufruf muss die ersten drei Bilder reproduzieren.
  Die Reihenfolge der Endantworten im Prozess ist beliebig, ihre IDs
  legen die Zuordnung fest.
- Der [Berichtsjob](../auswertung/katago-bouzy/lauf_e.py) rekonstruiert
  aus den festen Eingaben und den Rohantworten die erwarteten Anfragen.
  Er prüft die fünf Brettbelegungen und rechnet jede Einflusskarte
  unabhängig in Python nach. Er startet keine weitere KataGo-Suche.
  Wiederholungen müssen zum selben Job, Runner und Versuch wie ihr
  Hauptdurchgang gehören. Bei einer Wiederholung nur gescheiterter Jobs
  bleibt der jeweilige Versuch je Block ausgewiesen.
- Für die Probe gelten auf Ubuntu 24.04 mit Node.js 22 vorläufig
  120 Minuten je Analysejob, 20 Minuten je KataGo-Prozess, drei Minuten
  je Kartenaufruf und 20 Minuten für den Berichtsjob. Die Hochrechnung
  überträgt die mittlere Durchgangszeit des größten Blocks auf alle
  geplanten Durchgänge. Einrichtung und Eingabeprüfung zählen einmal
  je Analysejob. Wartezeiten, Checkout und Berichtsjob sind ausgenommen.

### Ausgaben

Beide Modi sichern `bericht.md`, `ergebnis.json` und die vorhandenen
Blockdateien in `rohdaten.tar` vor der abschließenden Gültigkeitsprüfung.
Die Rohdaten enthalten die vollständigen Zugfolgen in den Anfragen,
die Antworten und die Karten. Der zusammenfassende Probenbericht
beschränkt sich auf Gültigkeit, technischen Umfang und Zeitaufwand.

Im gültigen Hauptlauf enthält die [Ausgabe](../auswertung/katago-bouzy/bericht_e.py)
zusätzlich `faelle.csv` mit einem Eintrag je Fall und Durchgang sowie
`beispiele.md` mit den Brettern und Karten aus §5. In der CSV kennzeichnet
`art=h` die Erstwerte und `art=w` die Wiederholungen. Der dreistellige
`code` gibt die drei Bedingungen aus §5 in der dortigen Reihenfolge an.
Nur in H zählt `111` als Treffer. Das JSON enthält die vollständige
[Statistik](../auswertung/katago-bouzy/statistik_e.py) einschließlich
Blockzahlen und [Feldaufteilung](../auswertung/katago-bouzy/felder.py).
Bei den Feldmaßen bezeichnet `leer` die Schnittmenge der leeren Punkte
auf allen fünf Brettern. Ein leerer Nenner ergibt `null` im JSON und
einen Strich im Bericht.

Die [Tests](../auswertung/katago-bouzy/test_e.py) laufen über
`node tests/katago-bouzy.js` mit konstruierten Stellungen, künstlichen
Eingaben und simulierten Antworten. Der Abgleich mit den echten
Archivstellungen und dem KataGo-Prozess steht für die Zeitprobe aus.

## 11. Nachtrag: Zeitprobe und Festlegungen für den Hauptlauf

Hazeberry gab am 16.12.2026 das Go für die Zeitprobe. [Lauf 49760821600](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49760821600)
lief auf `main` bei `e86ca5a98db4e46bc980e01fa67dc34e79a5d768`, von 10:10 bis 10:25 MEZ, Versuch 1. Analysejob und Berichtsjob waren erfolgreich,
der Bericht ist **gültig**. Er liefert keine inhaltliche Richtung (§8).

[Bericht](daten/katago-bouzy/lauf1/bericht.md) · [Zahlen](daten/katago-bouzy/lauf1/ergebnis.json) ·
[Rohdaten](daten/katago-bouzy/lauf1/rohdaten.tar). Die drei Dateien stammen unverändert vom Ergebnisbranch `ergebnisse/katago-bouzy-lauf1`
(Commit `3db4d82`). Das Verzeichnis `lauf1` ist die **Zeitprobe** (`modus: zeitprobe` in `ergebnis.json`). Der Workflow vergibt die Nummer nach
`GITHUB_RUN_NUMBER`; der Hauptlauf bekommt deshalb eine andere Nummer.

**Probe.**
- Probeblock nach §8: Block 76, 15 Fälle, einschließlich Wiederholung, also 120 Anfragen.
- Abgleich mit den echten Archivstellungen und dem KataGo-Prozess: bestanden. Die Wiederholung lief im selben Job, auf demselben Runner, im
  selben Versuch.
- Umgebung: AMD EPYC 7763, Python 3.12.3, Node.js 22.23.5, KataGo 1.18.1.

| Block und Durchgang | Fälle | Einrichtung | Eingaben | Karten (2 Aufrufe) | B₁ | K₁ | B₂ | K₂ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 76-h | 15 | 7,0 s | 0,32 s | 0,28 s | 106,1 s | 102,1 s | 103,7 s | 104,8 s |
| 76-w | 15 | – | – | 0,28 s | 103,4 s | 103,2 s | 103,5 s | 103,4 s |

Die Anfragezeiten enthalten den Prozessstart. Ein Durchgang mit 15 Fällen dauerte rund 7 Minuten (etwa 27,7 s je Fall für die vier Anfragen).

**Sollzahlen für den Hauptlauf** (aus `plan` in `ergebnis.json`):
- 235 Fälle in 24 Blöcken, also 940 neue Anfragen. Dazu kommen 112 Kontrollanfragen in den Kontrollblöcken 181, 155 und 98 (8, 10 und 10 Fälle).
- Fälle je Block:

| Block | 181 | 155 | 98 | 130 | 90 | 30 | 170 | 224 | 144 | 133 | 140 | 39 | 76 | 105 | 139 | 157 | 218 | 199 | 80 | 63 | 128 | 78 | 231 | 230 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fälle | 8 | 10 | 10 | 13 | 5 | 9 | 12 | 14 | 7 | 12 | 11 | 10 | 15 | 3 | 13 | 11 | 10 | 11 | 15 | 7 | 7 | 4 | 8 | 10 |

**Erwartete Jobstunden.** Grob 3,16 Jobstunden für die 24 Analysejobs, im Mittel rund 8 Minuten je Job. Die Rechnung überträgt die mittlere Zeit
je Durchgang des Probeblocks auf alle Durchgänge, Einrichtung und Eingabeprüfung einmal je Job. Checkout, Berichtsjob und Wartezeiten sind
ausgenommen. Der längste Job ist ein Kontrollblock mit zwei Durchgängen (155 oder 98, je 10 Fälle): rund 9 bis 10 Minuten, oder ein Block mit
15 Fällen (76, 80): rund 7 Minuten.

**Zeitgrenzen.** Die vorläufigen Grenzen aus §10 bleiben unverändert: 120 Minuten je Analysejob, 20 Minuten je KataGo-Prozess, drei Minuten je
Kartenaufruf, 20 Minuten für den Berichtsjob. Der längste Prozess der Probe brauchte 106 s, der längste Job rund 14 Minuten. Der Abstand zu den
Grenzen ist groß, deshalb werden sie nicht verschärft. Eine Grenze, die nach dem Lauf gesetzt würde, wäre keine Vorabfestlegung.

**Endgültige Aufteilung.** Wie im Workflow: 24 Analysejobs mit je einem Block in der Reihenfolge der Matrix (181, 155, 98, 130, 90, 30, 170, 224,
144, 133, 140, 39, 76, 105, 139, 157, 218, 199, 80, 63, 128, 78, 231, 230), danach ein Berichtsjob. Die Kontrollblöcke 181, 155 und 98 werden im
selben Job wiederholt. Der Probeblock 76 wird im Hauptlauf neu erhoben; Antworten aus der Probe werden nicht übernommen (§8).

**Keine Änderung** an Budget oder Verfahren gegenüber §3 bis §8 und §10. Der Hauptlauf braucht ein eigenes Go.

## 12. Ergebnis des Hauptlaufs

Hazeberry gab am 16.12.2026 das Go für den Hauptlauf. [Lauf 49767529483](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49767529483)
(Laufnummer 2) lief auf `main` bei `946c8e9809239fa885774598c832b49131a62798`, von 10:46 bis 10:55 MEZ, Versuch 1. Alle 24 Analysejobs und
der Berichtsjob waren erfolgreich, der Bericht ist **gültig**. Eine Minute später war ein zweiter, gleicher Hauptlauf gestartet worden
(Lauf 49767719947, Laufnummer 3). Er wurde in der Warteschlange abgebrochen, bevor ein Job lief, damit nichts doppelt gerechnet wird. Er hat
keine Daten erzeugt und geht in nichts ein.

[Bericht](daten/katago-bouzy/lauf2/bericht.md) · [Zahlen](daten/katago-bouzy/lauf2/ergebnis.json) ·
[Falltabelle](daten/katago-bouzy/lauf2/faelle.csv) · [Beispiele](daten/katago-bouzy/lauf2/beispiele.md) ·
[Rohdaten](daten/katago-bouzy/lauf2/rohdaten.tar). Die fünf Dateien stammen unverändert vom Ergebnisbranch `ergebnisse/katago-bouzy-lauf2`
(Commit `077c2202a37d01a29aaf88679789c521bde18354`).

### Hauptmaß (§5)

| Gegner | Treffer in H | Anteil [gemeinsames 95-%-Band] | Mit Ersatz | Lesart |
| --- | ---: | --- | ---: | --- |
| GNU Go | 23 von 65 | 35,38 % [21,05 bis 49,72] | 36,92 % | **in der Minderheit** |
| Fuego | 37 von 90 | 41,11 % [26,78 bis 55,44] | 42,22 % | **offen** |

Die Halbbreite des gemeinsamen Bands beträgt 14,33 Prozentpunkte (10 000 Blockziehungen). Weil die Lesarten der beiden Gegner verschieden sind,
ist die **gemeinsame Richtung offen** (§5). Das ist ein gültiger Befund.

### Beschreibend

- **Häufigste Kombination in H** ist bei beiden Gegnern D₁ > 0, E ≤ 0, P₁ > 0: 41 von 65 Fällen gegen GNU Go (63,1 %) und 52 von 90 gegen
  Fuego (57,8 %). Die ungewichtete Bouzy-Karte gibt B den Vorzug, KataGo bewertet K besser, aber der Vorsprung von B schrumpft nach den
  Antworten nicht.
- **Im Mittel in H:** D₁ 10,91 und E 0,62 gegen GNU Go, D₁ 10,23 und E 0,51 gegen Fuego. P₁ 11,02 bzw. 14,47 Punkte.
- **Treffer mit Zusatzbedingung**, bezogen auf H: D₂ ≤ 0 in 9 von 65 bzw. 10 von 90 Fällen, P₁ ≥ 1 in 22 bzw. 37, P₂ > 0 in 22 bzw. 37.
- **Gebiet und Sicherung:** Die Tabellen je Region (Ecke, Rand, Innenraum) stehen im Bericht. Sie werden hier nicht gedeutet.
- **Wiederholungen:** gegen GNU Go 13. Die Antwort nach B wechselte nie, nach K dreimal, der Trefferstatus einmal. Gegen Fuego 15. Die Antwort
  nach B wechselte dreimal, nach K zweimal, der Trefferstatus dreimal. Mit den Ersatzwerten bleibt die Lesart bei beiden Gegnern gleich.

### Was das heißt und was nicht

Der vermutete Mechanismus kommt vor, betrifft gegen GNU Go aber nur eine Minderheit, und gegen Fuego ist keine Richtung nachgewiesen: Der
Gebietsterm begünstigt B, dessen Gebietsvorsprung nach einer Antwort schrumpft, während KataGo K vorzieht. Häufiger bleibt B's Vorsprung auf der
Bouzy-Karte nach den Antworten stehen, und KataGo bevorzugt K trotzdem. Eine mögliche Lesart, als **Hypothese**: Bouzy bewertet in diesen Fällen
etwas anderes als KataGo, und das ist nicht nur eine kurzlebige Gebietsforderung.

Die Aussage gilt für die historische KI `e40d82e`, die ausgewählten Stellungen aus Stufe D und je eine Antwort von KataGo. Sie erklärt weder
Partieverluste noch zeigt sie, wie eine Änderung von `gebietZug` die Spielstärke beeinflussen würde (§1, §9). **Keine Folge für das Spiel.**
