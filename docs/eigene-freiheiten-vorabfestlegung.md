<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Benachteiligt die Zählung eigener Freiheiten späte Verbindungszüge? (Vorabfestlegung)

**Stand: 28.12.2026, mit Nachtrag 4 (§17). Status: gemessen, gültig. Bei Zug 200 gibt es eine Wirkung, aber nicht über Verbindungszüge. Eine Korrektur ist damit nicht begründet, und es gibt kein Go für eine Änderung am Spiel.**

## 1. Anlass und Hypothese

`evaluateBoard` gibt der ziehenden Seite 3 Punkte je eigener Freiheit. Die Zugpaar-Diagnose (`docs/zugpaare-diagnose-vorabfestlegung.md` §13) hat gerechnet, was ohne diesen Teil aus der Trefferquote
wird, in Prozentpunkten mit 95-%-Intervall:

| | gesamt | 80 | 120 | 160 | 200 |
|---|---:|---:|---:|---:|---:|
| B, direkt nach dem Zug | +3,4 [+1,0; +5,7] | −1,1 [−6,3; +3,9] | +0,2 [−4,6; +4,8] | +1,8 [−2,5; +6,2] | **+13,3 [+8,3; +18,3]** |
| C3, nach 64 Rollouts | −0,2 [−1,8; +1,5] | −3,5 [−7,7; +0,7] | −0,0 [−3,4; +3,4] | −1,1 [−4,0; +1,8] | **+4,2 [+0,9; +7,2]** |

- Bei Widersprüchen zwischen B und C3 zählt C3 mehr (dort §7). Insgesamt ist in C3 kein Vorteil nachgewiesen. Auffällig ist nur Zeitpunkt 200.
- **Die Zeile C3 ist nur eingeschränkt brauchbar.** Das Weglassen hat dort nebenbei das Niveau aller Werte verschoben (§2). Wie viel davon in den Zahlen steckt und in welche Richtung, ist nicht gerechnet.
  Die Zeile B ist nicht betroffen.

**Hazeberrys Hypothese (25.12.2026):** Die Bewertung eigener Freiheiten benachteiligt im späteren Spiel bestimmte sinnvolle Verbindungszüge.

**Warum neue Partien:** Zeitpunkt 200 ist erst aufgefallen, nachdem sechs Teile an vier Zeitpunkten in zwei Messungen ausgerechnet waren. So ausgewählte Werte sind im Mittel zu groß. An denselben Daten
lässt sich das nicht bestätigen.

## 2. Was schon aus dem Code folgt

### Verbinden, anschließen, lose setzen

Die Freiheiten werden **je Kette** gezählt und dann addiert. Ein freier Punkt, der an zwei eigene Ketten grenzt, zählt also doppelt. Verbindet ein Zug die beiden, fällt die Doppelzählung weg. Solange der Zug
nichts schlägt, gilt für die Summe der eigenen Freiheiten allgemein:

| angrenzende eigene Ketten | Änderung höchstens | in Punkten |
|---|---:|---:|
| 0 (lose) | +4 | +12 |
| 1 (angeschlossen) | +2 | +6 |
| 2 (verbindend) | 0 | 0 |
| 3 | −2 | −6 |
| 4 | −4 | −12 |

**Warum:** Bei k angrenzenden Ketten verliert jede die Freiheit, auf die gesetzt wird. Neu hinzukommen können höchstens die übrigen 4 − k Nachbarfelder. An rund 91 000 Zügen auf Zufallsbrettern gab es keine
Abweichung.

- **Das sind Obergrenzen.** Ein loser Stein bringt frei in der Mitte 12 Punkte, am Rand oder neben einem gegnerischen Stein 9, in der Ecke 6. Ohne Schlag bringt er immer mindestens 3.
- **Mit einem Schlag gelten sie nicht.** Dann gewinnen auch andere eigene Ketten Freiheiten. In einer gebauten Stellung brachte ein loser Stein, der einen Stein schlägt, 21 Punkte.
- **Bestätigt ist damit nur die Rechnung:** Ohne Schlag gewinnt ein loser Stein in diesem Teil immer etwas, ein verbindender nie.
- **Offen ist, ob das schadet.** Eine Verbindung kann unnötig sein, dann ist der Abzug richtig. Offen ist auch, was davon nach bis zu 24 Rollout-Zügen übrig bleibt.
- **Es gibt eine zweite Erklärung:** Vielleicht liegt es nicht am Verbinden, sondern daran, dass lose Steine zu viel bekommen, etwa im fertigen Gebiet. Frage 3 trennt die beiden (§4).

### Weglassen verschiebt auch das Niveau

In C3 geht jede der 64 Endstellungen erst durch tanh(Wert / 200), danach wird gemittelt. Zieht man überall denselben Betrag ab, kann sich deshalb die Reihenfolge ändern. Hazeberrys Beispiel aus dem Review:

| Kandidat | Werte zweier Rollouts | Mittel nach tanh | nach Abzug von je 180 |
|---|---|---:|---:|
| A | 0 und 200 | 0,381 | **−0,308** |
| B | 90 und 90 | **0,422** | −0,422 |

- **Der Teil ist dafür groß genug.** In einer einzelnen lokalen Partie (kein Archiv, kein KataGo) machte er an den vier Zeitpunkten im Mittel 351 bis 431 Punkte aus. Ohne ihn fiel das mittlere Q bei Zug 200 von
  +0,28 auf −0,93. Dort ist tanh fast flach: Ein Punkt Unterschied wirkte nur noch 15 % so stark wie heute. Das zeigt die Größenordnung, mehr nicht.
- **Es kann eine Verbesserung vortäuschen oder verdecken.** In künstlichen Entscheidungen war der Teil bei allen Zügen gleich groß, sein Weglassen dürfte dort also nichts ändern. Tatsächlich drehten sich 21 %
  der Paare. Je nach Annahme über die Streuung der Rollouts fiel die Trefferquote um rund 3 Punkte oder stieg um rund 5. Das ist die Größenordnung der +4,2 aus §1.
- **B ist nicht betroffen.** Dort hat jeder Kandidat nur einen einzigen Wert. Ein gemeinsamer Abzug ändert daran keine Reihenfolge.

Diese Messung ersetzt den Teil deshalb durch seinen Mittelwert, statt ihn wegzulassen (§4).

## 3. Material

**1 200 neue Partien** unter Standardbedingungen: 120 feste Simulationen, Aufgabe aus, Komi 7,5, ohne Vorgabe. Die Mischung ist dieselbe wie in B und C3, dort entstand die Beobachtung. Der Umfang gilt
vorbehaltlich der Vorzählung (§8).

| Herkunft | Partien | Seed |
|---|---:|---|
| Selbstspiel | 600 | 29900000 bis 29900599 |
| gegen GNU Go Stufe 1 | 300, Farben wechseln | 244 |
| gegen Fuego mit 100 Spielen je Zug | 300, Farben wechseln | 245 |

Alle drei Seed-Angaben kommen im Repo bisher nicht vor.

- **Zwei Entscheidungen je Partie:** jede Partie bei Zeitpunkt 200 und bei **einem** früheren. Mit i als laufender Nummer ab 0 je Herkunft ist das 80, 120 oder 160 nach i mod 3. Das ergibt höchstens 1 200
  Entscheidungen bei 200 und je 400 bei den früheren.
- **Farben:** Am Zug ist immer die KI, im Selbstspiel bei geradem i Weiß, sonst Schwarz. Gegen fremde Gegner entscheidet die Farbe der KI. Ist Weiß am Zug, liegt die Stellung einen Halbzug später, wie bisher.
  Zu jedem Zeitpunkt ist damit je zur Hälfte Schwarz und Weiß am Zug.
- **Kandidaten, Urteil und Paare wie in der Messlatte** (`docs/bewertung-messlatte-vorabfestlegung.md` §5): 8 geloste Wurzelkinder, KataGo mit 64 Besuchen, gleiches Netz und gleiche Konfiguration. Ein Paar
  sind zwei Kandidaten, zwischen denen KataGo mindestens 2 Punkte Unterschied sieht.
- **Engine:** `index.html` mit SHA-256 `a54ab5ce37b3520211a1b5e48f8ee314ad608cdc6c6b6fbece93c0b00e538c38`, unverändert seit der Messlatte.
- **Ausfälle:** Endet eine Partie vor dem Zeitpunkt oder sucht die Engine dort nicht, fällt die Entscheidung weg und wird genannt. Dasselbe gilt für eine Stellung, die schon in B oder C1 vorkam, auch gedreht
  oder gespiegelt. Lehnt KataGo einen Kandidaten ab, fallen nur dessen Paare weg. Ersetzt wird nichts.

## 4. Die drei Fragen

### Fünf Bewerter an denselben Rollouts

x ist der heutige Wert einer Endstellung, L der eigene Freiheitsteil darin. **c ist der Mittelwert von L über alle gelosten Kandidaten und alle 64 Rollouts
einer Entscheidung**, auch über Kandidaten ohne KataGo-Urteil. Je Entscheidung ist das eine einzige Zahl.

| Bewerter | Wert vor dem tanh | wozu |
|---|---|---|
| **heute** | x | Vergleichswert |
| **ersetzt** | x − (L − c) | Der Teil unterscheidet nichts mehr, das Niveau bleibt. **Damit werden die drei Fragen beantwortet.** |
| verschoben | x − c | Hazeberrys Gegenrechnung: nur die Verschiebung |
| weggelassen | x − L | wie in §1, zum Vergleich |
| einmal gezählt | jeder freie Punkt je Farbe nur einmal, sonst x | mögliche spätere Korrektur (§6) |

**Grundgröße** ist D, die Trefferquote mit „ersetzt“ minus die Trefferquote mit „heute“, in C3. Je Entscheidung zählt der Anteil richtig geordneter Paare, Gleichstand halb, danach das Mittel über alle
Entscheidungen mit mindestens einem Paar.

- **Warum „ersetzt“ die Hauptgröße ist:** Ist der Teil bei allen Zügen und Rollouts gleich groß, ist D genau null, wie es sein muss. Mit „weggelassen“ als Hauptgröße könnte Frage 1 allein durch die Verschiebung zutreffen oder
  scheitern, und die Gegenrechnung würde das erst hinterher zeigen.
- **Die Gegenrechnung steht trotzdem im Bericht.** Der alte Vergleich, „weggelassen“ minus „heute“, zerfällt genau in zwei Summanden: „verschoben“ minus „heute“ ist die Verschiebung, „weggelassen“ minus
  „verschoben“ der Rest. Beide sind beschreibend.

### Frage 1: Ordnet der Bewerter bei Zug 200 besser, wenn eigene Freiheiten nichts mehr unterscheiden?

Größe: **D₂₀₀**.

### Frage 2: Ist das bei Zug 200 anders als früher?

Größe: **D₂₀₀ minus das Mittel aus D₈₀, D₁₂₀ und D₁₆₀**, alle drei mit gleichem Gewicht. Dass D₂₀₀ allein über null liegt und die anderen nicht, wäre noch kein Unterschied.

### Frage 3: Liegt es an Verbindungszügen?

**Definition:** Gezählt werden die verschiedenen eigenen Ketten, die vor dem Zug direkt an den Punkt grenzen (waagrecht oder senkrecht).

| Art des Zugs | angrenzende eigene Ketten |
|---|---:|
| **verbindend** | mindestens 2 |
| angeschlossen | 1 |
| lose | 0 |

Passen ist nie ein Wurzelkind. Jeder Kandidat hat also genau eine dieser drei Arten.

**Verbindungspaare (V)** sind Paare, in denen genau ein Zug verbindend ist. Alle anderen bilden den **Rest (R)**.

**Verglichen wird innerhalb derselben Entscheidung.** Es zählen nur die **gemeinsamen Entscheidungen**, das sind die bei Zug 200 mit mindestens einem Paar aus V und einem aus R. In jeder wird D über ihre V-Paare
minus D über ihre R-Paare gerechnet. Größe ist das Mittel daraus, **K**.

- **Warum nicht einfach D_V minus D_R:** Beide stammen aus verschiedenen Entscheidungen. Hazeberrys Beispiel: 600 Entscheidungen mit beiden Paararten und überall +10, dazu 600 nur mit R und 0. Dann ist D_V +10 und
  D_R +5, obwohl sich die Paararten in keiner Entscheidung unterscheiden. K ist dort genau null.
- **Zusätzlich muss D_V über null liegen**, gerechnet an denselben gemeinsamen Entscheidungen. Sonst könnte ein negativer Rest eine Konzentration vortäuschen.
- **D_V und D_R über alle Entscheidungen** stehen beschreibend daneben.

**Kein Beleg ist, dass gute Verbindungszüge mit „ersetzt“ besser abschneiden.** Das folgt fast zwangsläufig aus §2, weil Verbindungen dabei meist steigen, die guten wie die schlechten. Erst die Bilanz über beide
sagt etwas. Der Bericht zeigt deshalb beide Hälften: V⁺ (der verbindende Zug ist nach KataGo der bessere) und V⁻ (der schlechtere).

**Gegenprobe zur zweiten Erklärung aus §2.** Lose Steine stecken in V und in R. Derselbe Vergleich wird deshalb mit zwei engeren Gruppen wiederholt, wieder innerhalb derselben Entscheidung. Gegenstück sind beide
Male die Paare aus zwei Zügen gleicher Art.

| Größe | erste Gruppe | zeigt |
|---|---|---|
| **K_verb** | verbindend gegen angeschlossen | die Wirkung des Verbindens, ohne lose Steine |
| **K_lose** | angeschlossen gegen lose | die Wirkung loser Steine, ohne Verbinden |

Zwei Zusätze sind Pflicht, wenn Frage 3 zutrifft. Eine dieser Größen gilt als **belegt**, wenn sie selbst und das D ihrer ersten Gruppe mit dem 97,5-%-Intervall über null liegen. Mit weniger als 100 gemeinsamen
Entscheidungen oder ohne Intervall ist sie nicht geprüft.

- **„Verbinden ist nicht von losen Steinen getrennt“** steht da, wenn K_verb nicht belegt oder nicht geprüft ist.
- **„Auch lose Steine tragen bei“** steht da, wenn K_lose belegt ist. Ist es nicht geprüft, sagt der Bericht das.

### Sicherheitskriterium: die Gesamtwirkung

Größe: **D_ges**, das Mittel aus D₈₀, D₁₂₀, D₁₆₀ und D₂₀₀ mit gleichem Gewicht, in C3.

| Ergebnis | Bedingung |
|---|---|
| **verletzt** | Das Intervall von D_ges oder von einem der drei früheren Zeitpunkte liegt ganz unter null. |
| **erfüllt** | Nicht verletzt, und die Untergrenze von D_ges liegt über −2. |
| **offen** | Alles andere. |

Das Kriterium ändert an den drei Fragen nichts. Es begrenzt, was daraus folgen darf (§5). Bei vier Prüfungen gilt es manchmal auch zufällig als verletzt (§7). Das ist gewollt, es soll eher zu früh warnen.

### Nur beschreibend

- **Die drei übrigen Bewerter** je Zeitpunkt gegen „heute“, dazu für alle fünf das mittlere Q als Maß für das Niveau.
- **„Einmal gezählt“** auch mit K. Ersetzt wird nur der direkte Freiheitsteil beider Farben, Übertragung und Benson bleiben wie heute. Das Niveau wird nicht ausgeglichen, so wäre es auch im Spiel.
- **Woraus D₂₀₀ besteht:** vier Beiträge, nämlich verbindend gegen angeschlossen, verbindend gegen lose, angeschlossen gegen lose und gleiche Art. Ein Beitrag ist je Entscheidung die Summe der Unterschiede über
  diese Paare, geteilt durch **alle** Paare der Entscheidung. Die vier ergeben zusammen genau D₂₀₀.
- **Alle Größen auch für B.** Dort ordnen „ersetzt“ und „weggelassen“ gleich, ebenso „verschoben“ und „heute“.
- **Außerdem:** D nach Herkunft und Farbe am Zug, Trefferquote des Teils allein, Zahl der Paare und Entscheidungen je Zugart, und wie oft der verbindende Zug nach KataGo der bessere ist.

## 5. Lesarten, vorab festgelegt

**Reihenfolge:** Zuerst Frage 1 mit 95-%-Intervall. Nur wenn sie zutrifft, werden Frage 2 und 3 beurteilt, je mit 97,5-%-Intervall. Sonst stehen deren Zahlen nur beschreibend da. So bleibt die
Wahrscheinlichkeit, dass irgendeine der drei Fragen fälschlich „trifft zu“ bekommt, bei höchstens rund 2,5 %. Der Zusatz „Auch lose Steine tragen bei“ ist darin nicht enthalten.

| Intervall | Lesart |
|---|---|
| Untergrenze mindestens 2 | trifft zu, mindestens 2 Prozentpunkte belegt |
| Untergrenze über 0, Obergrenze mindestens 2 | trifft zu, Größe offen |
| Untergrenze über 0, Obergrenze unter 2 | trifft zu, aber kleiner als 2 Prozentpunkte |
| Untergrenze höchstens 0, Obergrenze unter 2 | trifft nicht zu |
| Untergrenze höchstens 0, Obergrenze mindestens 2 | offen |

Bei Frage 3 gilt die Tabelle für K. „Trifft zu“ verlangt zusätzlich, dass auch D_V an den gemeinsamen Entscheidungen mit seinem 97,5-%-Intervall über null liegt, sonst ist sie „offen“.

**Mindestzahlen:** 1 000 Entscheidungen mit Paar bei Zug 200, je 300 bei den früheren Zeitpunkten, bei Frage 3 mindestens 100 gemeinsame Entscheidungen. Darunter ist die betroffene Aussage „offen“, beim Sicherheitskriterium
ebenso.

**Intervalle:**

- **Ziehungen:** 10 000 Bootstrap-Ziehungen über ganze Gruppen, je Herkunft getrennt, für alle Größen dieselben.
- **Gruppen:** eine Partie im Selbstspiel, ein Farbpaar gegen fremde Gegner. Haben zwei Gruppen nach 80 Halbzügen oder in einer benutzten Entscheidung dieselbe Stellung, auch gedreht oder gespiegelt, werden sie
  zusammengelegt. Stammen sie aus verschiedenen Herkünften, zählt die gemeinsame Gruppe zu der, die in §3 zuerst steht.
- **Gleiche Stellungen sind zu erwarten:** Im früheren Selbstspiel wurden aus 3 500 Partien nach 80 Halbzügen 2 503 Gruppen.
- **Ungültige Ziehungen** zählen gegen jede Aussage. Ab 250 davon (bei 97,5 % ab 125) gibt es kein Intervall, und die Aussage ist „offen“.

### Was aus dem Ergebnis folgt

| Ergebnis | Folge |
|---|---|
| 1 trifft nicht zu | Die Beobachtung bei Zug 200 hat sich nicht bestätigt. Der Ansatz wird nicht weiterverfolgt. |
| 1 offen | Weder bestätigt noch widerlegt. Kein Nachlegen mit weiteren Partien. |
| 1 trifft zu, aber kleiner als 2 | Die Wirkung ist belegt, aber klein. Ob sich eine Korrektur lohnt, entscheidet Hazeberry, auch wenn 3 zutrifft. |
| 1 trifft zu, 3 nicht oder offen | Es gibt eine Wirkung bei Zug 200, aber die Erklärung über Verbindungen ist nicht belegt. Eine Korrektur wird damit nicht begründet. |
| 1 und 3 treffen zu, Verbinden nicht von losen Steinen getrennt | Gestützt ist nur, dass die Zählung in Paaren mit Verbindungszügen schadet. Ob Verbinden zu wenig oder ein loser Stein zu viel bekommt, bleibt offen und wäre vor einer Korrektur zu klären. |
| 1 und 3 treffen zu, ohne diesen Zusatz | Die Hypothese ist gestützt. Als Nächstes käme eine Vorabfestlegung zu einer **symmetrischen** Korrektur der Freiheitszählung (§6). |
| 2 trifft nicht zu oder ist offen | Es heißt nicht mehr „im späteren Spiel“, nur „bei Zug 200“. |
| Sicherheitskriterium verletzt oder offen | Eine spätere Korrektur muss die früheren Phasen eigens prüfen, bevor sie gespielt wird. |

**In keinem Fall** folgt daraus, die eigenen Freiheiten im Spiel abzuschalten.

## 6. Diagnose, nicht Spieländerung

**Hazeberrys Einwand:** Nur die eigenen Freiheiten wegzulassen, zerstört die Symmetrie der Bewertung. Bestätigt an einer gebauten Stellung, bewertet aus Sicht beider Farben:

| Bewerter | Schwarz | Weiß | Summe |
|---|---:|---:|---:|
| heute | 55 | −55 | 0 |
| weggelassen | 13 | −82 | −69 |
| einmal gezählt | 40 | −40 | 0 |

- **Für diese Messung stört das nicht.** Verglichen werden immer zwei Züge derselben Seite, und „ersetzt“ lässt das Niveau stehen.
- **Im Spiel wäre es ein Problem.** Dieselbe Stellung wäre je nach Farbe der KI verschieden viel wert.
- **Beide Freiheitsteile zu streichen** wäre zwar symmetrisch, liegt aber nicht nahe: Ohne die gegnerischen fiel die Trefferquote in B um 2,6 Prozentpunkte [−3,5; −1,7]. In C3 waren es 2,4, aber dort ist auch das
  Niveau verschoben (§2). Ohne beide ist nichts gerechnet.

**Ein möglicher Weg** ist, jeden freien Punkt je Farbe nur einmal zu zählen. Die Bewertung bleibt dann symmetrisch, und Verbinden kostet nicht mehr wegen der Doppelzählung. An gebauten Stellungen ändert sich die Zahl
der eigenen Freiheiten so:

| Zug | heute | einmal gezählt |
|---|---:|---:|
| verbindet zwei diagonal stehende Steine | −1 | +1 |
| verbindet drei einzelne Steine | −4 | 0 |
| loser Stein mitten im eigenen, umschlossenen Gebiet | +4 | +2 |
| loser Stein in freier Umgebung | +4 | +4 |

Das ändert aber auch den gegnerischen Teil, der in B heute nützt. Ob es insgesamt hilft, ist offen.

## 7. Umfang, Genauigkeit und Aufwand

Geschätzt ohne Rohdaten. Für die Fragen 1 und 2 und das Sicherheitskriterium ist angenommen, dass „ersetzt“ so stark streut wie „weggelassen“ in den veröffentlichten Intervallen und dass bei Zug 200 wieder 92 % der
Entscheidungen ein Paar haben. Abhängigkeiten innerhalb der neuen Gruppen sind nicht eingerechnet, die Intervalle können also etwas breiter werden.

| Größe | halbes Intervall | bisher | Aussicht |
|---|---:|---:|---|
| Frage 1 | rund 1,1 | 3,1 | Ein wahrer Effekt von 2 Punkten wird in 93 % der Fälle erkannt. |
| Frage 2, 97,5 % | rund 2,0 | 3,7 bei 95 % | Ein wahrer Unterschied von 3 Punkten wird in 88 % erkannt, einer von 2 nur in jedem zweiten Fall. |
| Frage 3, 97,5 %, 400 gemeinsame Entscheidungen | rund 3,9 | – | Ein wahrer Unterschied von 5,4 Punkten wird in 80 % erkannt. |
| dasselbe mit 800 | rund 2,8 | – | Dafür reichen 3,8 Punkte. |
| Sicherheitskriterium | rund 1,0 | 1,7 | Ohne jede wahre Wirkung gilt es in 91 % der Fälle als erfüllt und in 8 % zufällig als verletzt. Liegt sie überall bei −0,5, sind es 74 und 25 %. |

- **Frage 3:** Die Streuung stammt aus künstlichen Entscheidungen, geeicht an den veröffentlichten Zahlen zu Zug 200: 16,1 Paare je Entscheidung und die Streuung von D₂₀₀. Je nach Häufigkeit der Zugarten sind es
  29 bis 33 Punkte je Entscheidung, gerechnet ist mit 35. Bei K_verb und K_lose sind es 29 bis 39, sie werden also etwas ungenauer.
- **Aufwand:** rund 10 Runner-Stunden für die Partien (30 Sekunden je Partie), rund 37 für KataGo (höchstens 19 200 Urteile zu 7 Sekunden), unter 1 für Suche und Rollouts. Zusammen rund 48, auf 20 Jobs etwa
  drei Stunden.

## 8. Vorzählung am Archiv, vor der Umsetzung

Ob 1 200 Partien für Frage 3 reichen, hängt daran, wie oft eine Entscheidung beide Paararten enthält. Das ist nicht bekannt und wird deshalb zuerst gezählt, wie Hazeberry es will. Die Zählung ist eine
Archivrechnung und braucht ein eigenes Go.

- **Material:** die 158 Entscheidungen bei Zeitpunkt 200 aus Messung B, 146 davon mit Paar. Kandidaten und KataGo-Urteile sind gespeichert (`docs/daten/bewertung-messlatte/pruefung2-lauf3/`), die Stellungen vor dem
  Zug kommen aus den Partien der Messlatte. Keine neuen Rollouts, kein KataGo.
- **Gezählt werden nur Häufigkeiten:** Kandidaten je Zugart, Paare je Paarart, Entscheidungen mit V, mit R und **mit beiden**, dazu die gemeinsamen Entscheidungen für K_verb und K_lose. Trefferquoten nicht, und
  auch nicht, wie oft der verbindende Zug der bessere ist.
- **Ort:** GitHub Actions, wenige Minuten. Werkzeug und Tests kommen vorher als eigener PR.

**Regel für den Umfang.** Erwartet wird die Zahl als 1 200 × Anteil der Entscheidungen mit beiden Paararten an den 158. Für K_verb und K_lose wird dieselbe Erwartung genannt, ohne eigene
Grenze.

| erwartete gemeinsame Entscheidungen | Folge |
|---|---|
| mindestens 400 (53 der 158) | Der Umfang bleibt bei 1 200. |
| 100 bis unter 400 | Hazeberry entscheidet neu: mehr Partien, oder Frage 3 nur beschreibend. |
| unter 100 (höchstens 13 der 158) | Frage 3 ist so nicht zu beantworten und wird nur beschreibend geführt. Ob sich die Messung dann noch lohnt, entscheidet Hazeberry. |

**Warum 400:** Hätten bei Zug 200 alle Paare zusammen eine Wirkung von 2 Punkten und steckte sie ganz in den Verbindungspaaren, wäre K ungefähr 2 geteilt durch deren Anteil an den Paaren. Bei einem Anteil von einem
Drittel sind das 6 Punkte, und 400 gemeinsame Entscheidungen erkennen das in mehr als 80 % der Fälle.

Definitionen, Zeitpunkte und Grenzen ändern sich durch die Zählung nicht. Das Ergebnis kommt als Nachtrag hierher.

## 9. Gültigkeit

Der Lauf ist gültig oder ungültig. Ungültig heißt „KEIN URTEIL“ mit Grund und ohne Ergebniszahlen, und der Lauf wird rot. Er ist ungültig, wenn

1. eine Prüfsumme nicht stimmt: `index.html`, KataGo, Netz oder Konfiguration,
2. eine Partie fehlt, doppelt ist oder nicht die Bedingungen aus §3 hat,
3. eine ausgefallene Entscheidung nicht mit Grund genannt ist oder Farben und Zeitpunkte nicht zu §3 passen,
4. die sechs Teile an irgendeinem Brett nicht genau `evaluateBoard` ergeben oder der Farbtausch an 100 gelosten Entscheidungen nicht stimmt (Zugpaar-Diagnose §6 Nr. 5 und 6),
5. an 100 gelosten Entscheidungen eine zweite, getrennt geschriebene Zählung der angrenzenden Ketten eine andere Zugart ergibt,
6. die unveränderte Engine in einem eigenen Prozess an 100 gelosten Stellungen nicht dieselbe Wurzelliste liefert oder wiederholte Rollouts andere Werte ergeben,
7. KataGo mehr als 5 % der Urteile ablehnt, eine Antwort nicht zu ihrer Anfrage passt oder 20 wiederholte Urteile im Mittel um mehr als 1 Punkt abweichen,
8. in irgendeiner Entscheidung das Mittel der Werte vor dem tanh mit „ersetzt“ um mehr als 10⁻⁹ von „heute“ abweicht,
9. die vier Beiträge zusammen nicht auf 10⁻¹² D₂₀₀ ergeben oder ein Wert nicht endlich ist.

**Zwei Tests mit bekanntem Ergebnis, beide aus Hazeberrys Review:**

- Ist L bei allen Zügen und Rollouts gleich, muss D genau 0 sein, während „verschoben“ in dem Beispiel aus §2 die Reihenfolge dreht.
- An den 600 und 600 Entscheidungen aus §4 muss K genau 0 sein, während D_V minus D_R über alle Entscheidungen +5 ergibt.

**Die Tests müssen außerdem rot werden**, wenn man dem Werkzeug diese Fehler einbaut:

- **Rechnung:** eigene und gegnerische Freiheiten vertauscht; Teil nach statt vor dem tanh abgezogen; Vorzeichen von D umgekehrt; Zeitpunkte vertauscht oder nach Fallzahl gewichtet; Bootstrap über
  Entscheidungen statt über Gruppen.
- **Mittelwert c:** nicht wieder addiert; je Kandidat statt je Entscheidung; über alle Entscheidungen zusammen; aus einem Teil der Rollouts.
- **Zugarten:** Ketten nach dem Zug gezählt; Diagonale als Verbindung gezählt; Steine statt Ketten gezählt; Paare aus zwei Verbindungszügen in V; V⁺ und V⁻ vertauscht; ein Beitrag durch die Paare seiner Art
  statt durch alle geteilt.
- **Frage 3:** K aus verschiedenen Entscheidungen gebildet; D_V für die Zusatzbedingung an allen statt an den gemeinsamen Entscheidungen; K_verb oder K_lose mit falschem Gegenstück.
- **Lesarten:** Frage 2 oder 3 beurteilt, obwohl Frage 1 nicht zutrifft; 95 statt 97,5 %; ein Pflichtzusatz fehlt; eine nicht geprüfte Größe als geprüft behandelt; ein verletztes Sicherheitskriterium
  übergangen; Ergebniszahlen trotz ungültigem Lauf.

## 10. Was ein Ergebnis nicht aussagt

- **Keine Spielstärke.** Ob eine geänderte Zählung im Spiel hilft, zeigt nur ein eigener Vergleich mit Partien.
- **Nur Zeitpunkt 200, nicht „das Endspiel“.** Spätere Stellungen sind nicht dabei.
- **Nur Züge aus der Wurzelliste** und nur die Rollouts nach dem Zug, nicht die Baumsuche.
- **KataGo ist der Maßstab, keine Wahrheit.** Bei kleinen Unterschieden streut es am stärksten.
- **Frage 3 zeigt, wo die Wirkung sitzt, nicht warum.** Verbindungspaare können sich auch in anderem unterscheiden, etwa in der Lage auf dem Brett oder im Abstand der beiden Züge nach KataGo. Und sie gilt nur
  für Entscheidungen, in denen beide Paararten vorkommen.

## 11. Vorab bekannt

- **Alle Zahlen aus §1** und die übrigen Ergebnisse der Zugpaar-Diagnose, auch zur Herkunft in C3, dort mit „weggelassen“: Selbstspiel +0,9, GNU Go −3,9, Fuego +1,1.
- **Frage 2 grob überschlagen:** Aus den Zahlen in §1 ergibt sich für die alten Daten in C3 ein Unterschied von +5,7 mit einem halben Intervall von rund 3,7. Das ist kein Beleg, weil Zeitpunkt 200 nachträglich
  ausgesucht ist, und es enthält die Verschiebung aus §2.
- **Nach dem Review geändert, vor jeder Rechnung:** die Hauptgröße („ersetzt“ statt „weggelassen“) und Frage 3 (innerhalb der Entscheidung). Angesehen wurden dafür nur künstliche Daten und vier Stellungen aus
  einer lokalen Partie, ohne KataGo und damit ohne eine Trefferquote.
- **Nicht angesehen:** Trefferquoten mit „ersetzt“ oder „verschoben“, Zugarten, Häufigkeit von Verbindungszügen und jede Trefferquote dazu.
- **Claudes Erwartung, damit man sie hinterher prüfen kann:** Frage 1 trifft zu, weil B bei Zug 200 deutlich ist und von der Verschiebung nicht berührt wird. Bei Frage 3 dürften Verbinden und lose Steine etwa gleich viel
  beitragen, weil die Obergrenzen in §2 in gleichen Schritten fallen. Das ist nur aus dem Code gefolgert.

## 12. Ablauf und Freigaben

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Diese Vorabfestlegung, Review durch Hazeberry | offen |
| 2 | Vorzählung (§8): Werkzeug und Tests als eigener PR, danach ein Lauf in GitHub Actions | kein Go |
| 3 | Umfang nach der Regel in §8, als Nachtrag | – |
| 4 | Werkzeug, Workflow und Tests für die Messung als eigener PR, nur künstliche Daten | kein Go |
| 5 | Messlauf in GitHub Actions, einmal, ohne Zwischenauswertung und ohne Nachlegen | kein Go |
| 6 | Ergebnis als Nachtrag, Rohdaten unter `docs/daten/eigene-freiheiten/` | – |

## 13. Entscheidungen und zwei offene Punkte

Hazeberrys Antworten vom 25.12.2026:

| Punkt | Entscheidung |
|---|---|
| Umfang | 1 200 Partien, vorbehaltlich der Fallzahl für Frage 3 (§8) |
| Symmetrische Zählung mitrechnen | ja, beschreibend (§4) |
| Verbindungspaare vorher auszählen | ja, unbedingt, samt der Entscheidungen mit beiden Paararten (§8) |

**Offen 1: „ersetzt“ als Hauptgröße.** Hazeberry hatte „verschoben“ als zusätzliche Gegenrechnung empfohlen. Die ist enthalten, aber die Hauptgröße selbst ist jetzt eine andere als im ersten Entwurf (§4). Das geht
über den Review hinaus und ist ein Vorschlag von Claude.

**Offen 2: Soll die Vorzählung auch die Zeile C3 aus §1 neu rechnen**, mit „ersetzt“, „verschoben“ und „weggelassen“ an den gespeicherten Rollouts (`docs/daten/zugpaare/lauf1/`)?

- **Dafür:** Bleibt mit „ersetzt“ bei Zug 200 nichts übrig, fehlt in C3 der Anlass für rund 48 Runner-Stunden. Außerdem gäbe es statt der Annahme in §7 eine echte Streuung.
- **Dagegen:** Es ist eine weitere Auswertung derselben alten Daten und belegt nichts.
- **Vorschlag:** ja, mit einer Regel: Liegt der Schätzwert von D₂₀₀ dort nicht über null, wird nicht gemessen, es sei denn, Hazeberry entscheidet anders. Eine wahre Wirkung von 2 Punkten fiele damit in rund
  einem von zehn Fällen weg. Definitionen, Zeitpunkte und Grenzen bleiben in jedem Fall, wie sie sind.

## 14. Nachtrag 1: Zwei Entscheidungen und das Werkzeug der Vorzählung (25.12.2026)

§1 bis §13 sind unverändert, geändert ist nur die Statuszeile oben. Hazeberrys Go gilt für das Werkzeug der Vorzählung samt Workflow und Tests. Ausprobiert ist es nur an künstlichen Daten.
**Am Archiv ist nichts gerechnet, der Lauf braucht ein eigenes Go.**

### Entscheidungen zu §13

| Punkt | Hazeberry, 25.12.2026 |
|---|---|
| Offen 1: „ersetzt“ als Hauptgröße | bleibt so |
| Offen 2: Zeile C3 in der Vorzählung | ja |
| Regel zu D₂₀₀ dazu, nächster Absatz | bestätigt im Review zu PR #601 |

**Mit der Zeile C3 gilt auch die Regel dazu aus §13:** Liegt der Schätzwert von D₂₀₀ dort nicht über null, wird nicht gemessen, es sei denn, Hazeberry entscheidet anders.

- Es zählt der Schätzwert mit „ersetzt“, nicht sein Intervall und nicht der Wert über alle Zeitpunkte. „Über null“ heißt mehr als 10⁻¹², sonst könnte eine Rundung entscheiden.
- Liegt er über null, bestimmt die Tabelle in §8 den Umfang.
- Auch wenn beides für die Messung spricht, ist das noch kein Go.

### Was gerechnet wird

| Teil | Material | Ausgabe |
|---|---|---|
| 1. Häufigkeiten | 158 Entscheidungen bei Zeitpunkt 200 | alles aus §8, dazu die Folge für den Umfang |
| 2. Zeile C3 | 618 Entscheidungen mit Paar, zusammen und je Zeitpunkt | „heute“, D, „verschoben“ und „weggelassen“ gegen „heute“, dazu der Rest aus §4, alles mit 95-%-Intervall; mittleres Q je Bewerter |
| 3. Genauigkeit der Messung | Streuung von D aus Teil 2 | halbe Intervalle wie in §7 für Frage 1, Frage 2 und das Sicherheitskriterium, mit dieser Streuung statt der Annahme |

- **Teil 2 bestätigt nichts.** An denselben Daten ist Zeitpunkt 200 aufgefallen (§1).
- **Die 10 000 Ziehungen sind dieselben wie in der Zugpaar-Diagnose.** Nur so lassen sich ihre veröffentlichten Intervalle genau nachprüfen (Regel 6).
- **Trefferquoten gibt es nur über alle Paare zusammen.** Nicht gerechnet werden Trefferquoten je Zugart, wie oft der verbindende Zug der bessere ist, K, D_V und D_R. Die Streuung für Frage 3 bleibt deshalb die
  Annahme aus §7.
- **„Einmal gezählt“ fehlt.** Dafür bräuchte man die Endstellungen, gespeichert sind nur die sechs Teile.

### Gültigkeit der Vorzählung

§9 gilt für die Messung. Die Vorzählung hat eigene Regeln. Sie ist ungültig, wenn

1. eine Prüfsumme nicht stimmt: Partien, Prüfung 2 der Messlatte oder Lauf 1 der Zugpaar-Diagnose,
2. das Material nicht zum Plan der Zugpaar-Diagnose passt oder an einem Zeitpunkt die Zahl der Entscheidungen von der Tabelle unten abweicht,
3. eine Entscheidung in einer der beiden Rohdateien fehlt, doppelt ist oder nicht dazugehört, Stellung oder Kandidaten nicht zusammenpassen, oder ein Urteil fehlt oder zu einer anderen Anfrage gehört,
4. ein Kandidat nicht genau 64 endliche Rollouts mit je sechs Teilen hat, ein Wert von Prüfung 2 abweicht oder die Teile ihn nicht auf 10⁻⁹ ergeben,
5. an irgendeinem Kandidaten bei Zeitpunkt 200 eine zweite, getrennt geschriebene Zählung eine andere Zahl angrenzender Ketten ergibt,
6. die veröffentlichten Werte zu „heute“ und „weggelassen“ nicht wiederkommen, zusammen und je Zeitpunkt, samt Fallzahl und Intervall auf 10⁻¹²,
7. in irgendeiner Entscheidung das Mittel der Werte vor dem tanh mit „ersetzt“ um mehr als 10⁻⁹ von „heute“ abweicht.

| Zeitpunkt | 80 | 120 | 160 | 200 |
|---|---:|---:|---:|---:|
| Entscheidungen | 160 | 159 | 159 | 158 |
| davon mit Paar | 159 | 158 | 155 | 146 |

Ungültig heißt wie in §9 „KEIN URTEIL“ mit Grund und ohne Ergebniszahlen, und der Lauf wird rot.

### Werkzeug und Ablauf

- **Dateien:** `auswertung/eigene-freiheiten/` (`zugarten.js` Ketten und Häufigkeiten, `bewerter.js` die Bewerter aus §4, `vorzaehlung.js` Gültigkeit, Rechnung und Bericht), `.github/workflows/eigene-freiheiten-vorzaehlung.yml`
  und `tests/eigene-freiheiten-vorzaehlung.js`. Am Spiel und an den früheren Werkzeugen ist nichts geändert.
- **Lauf:** nur von Hand und nur auf `main`, ein Job ohne Engine, GNU Go und KataGo. Das Protokoll nennt kein Ergebnis. Bericht und Zahlen kommen auf einen eigenen Ergebnisbranch unter `docs/daten/eigene-freiheiten/`.
- **`ketten.jsonl`** nennt dort zu jedem Kandidaten bei Zeitpunkt 200 die Zahl angrenzender Ketten. Damit lässt sich die Zählung am Brett nachsehen.
- **Sperre:** Das Werkzeug liest das Archiv nur, wenn der eigene Workflow es ausdrücklich erlaubt. Bei der Paartabelle zur Aufgabe hatte ein Test das Archiv unbeabsichtigt durchgerechnet, lokal und in der CI
  (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 3 §7). Geprüft wird beim Lesen selbst, nicht nur beim Aufruf. Das verhindert Versehen, mehr nicht: Wer die Dateien selbst liest und an `auswerten`
  übergibt, kommt daran vorbei.

Teil 3, `ketten.jsonl` und die Sperre sind Zusätze von Claude.

### Tests

- **Vier künstliche Fälle** mit je 100 Entscheidungen. Eine zweite, getrennt geschriebene Rechnung aus den Rohdaten ergibt jede Zahl des Ergebnisses noch einmal. In drei Fällen steht D außerdem schon vorher fest.
- **Der erste Test mit bekanntem Ergebnis aus §9** ist dabei: Ist L überall gleich, ist D null, während „verschoben“ in dem Beispiel aus §2 die Reihenfolge dreht. Der zweite betrifft K und gehört zum Werkzeug der
  Messung.
- **99 Fehler**, jeder einzeln in eine Kopie des Werkzeugs eingebaut. Verlangt ist, dass die zuständige Prüfung rot wird, und zwar mit der erwarteten Meldung. Eine Kopie ohne Fehler besteht alle Prüfungen.
  **Ergebnis: alle gefunden.** Aus der Liste in §9 sind alle dabei, die diese Rechnung betreffen, dazu jede ausgebaute Gültigkeitsregel.
- **Beim Bau fiel ein schwaches Beispiel auf:** Zwei Züge hatten dort zufällig denselben Mittelwert von L. Der Fehler „c je Kandidat statt je Entscheidung“ blieb an dieser Stelle unbemerkt, gefunden hat ihn erst die
  nächste Prüfung. Das Beispiel ist geändert.
- **Jede zulässige Abweichung** (10⁻⁹ und 10⁻¹²) wird knapp darüber und knapp darunter geprüft, die Grenze für „über null“ auch in der zweiten Rechnung.
- **Zwei Lücken fand das Review zu PR #601.** Die Sperre saß nur im Aufruf: Ein Test hätte `ausArchiv` direkt aufrufen können, und beim Nachprüfen zeigte sich dasselbe bei `liesLauf1`. Und die zweite Rechnung zog die
  Grenze für „über null“ bei 10⁻⁹ statt 10⁻¹². Das Werkzeug rechnete richtig, aber in keinem der vier Fälle lag D₂₀₀ dazwischen, deshalb fiel der Unterschied nicht auf. Beides ist behoben und wird jetzt geprüft.
- **Was die Tests nicht zeigen:** ob die Zahlen aus Regel 2 und 6 am Archiv wiederkommen. Das zeigt erst der Lauf, vor jeder Ausgabe.

## 15. Nachtrag 2: Ergebnis der Vorzählung (25.12.2026)

Schritt 2 aus §12, nach Hazeberrys Go. Der Lauf ist **gültig**. §1 bis §14 sind unverändert bis auf die Statuszeile oben.

- **Lauf:** [Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51844398875) auf `7b1a1244bd842601c6d7e6d051698cf38514f3e9`, 21:35 Uhr MEZ, ein Job von 17 Sekunden. Einmal gerechnet, nichts
  wiederholt.
- **Die bekannten Werte kamen genau wieder:** alle Fallzahlen aus §14 und die veröffentlichten Werte zu „heute“ und „weggelassen“, diese ohne jede Abweichung. Das war bis dahin offen.
- **Daten:** `docs/daten/eigene-freiheiten/vorzaehlung-lauf1/`, unverändert vom Ergebnisbranch.

### Was daraus folgt

| Regel | Ergebnis | Folge |
|---|---|---|
| Anlass (§14): Der Schätzwert von D₂₀₀ liegt über null | +4,4 [+1,3; +7,3] | Der Anlass für die Messung bleibt. |
| Umfang (§8): mindestens 400 gemeinsame Entscheidungen erwartet | 73 von 158, erwartet rund 554 | Der Umfang bleibt bei 1 200. |

**Damit sind die Schritte 1 bis 3 aus §12 erledigt.** Ein Go ist das nicht: Das Werkzeug der Messung (Schritt 4) und der Messlauf (Schritt 5) brauchen je ein eigenes.

### Zeile C3 aus §1, neu gerechnet

In Prozentpunkten, dahinter das 95-%-Intervall:

| | gesamt | 80 | 120 | 160 | 200 |
|---|---:|---:|---:|---:|---:|
| **D: ersetzt − heute** | −0,0 [−1,8; +1,7] | −2,9 [−7,1; +1,2] | −0,6 [−4,0; +2,8] | −0,7 [−3,5; +2,1] | **+4,4 [+1,3; +7,3]** |
| weggelassen − heute, wie in §1 | −0,2 [−1,8; +1,5] | −3,5 [−7,7; +0,7] | −0,0 [−3,4; +3,4] | −1,1 [−4,0; +1,8] | +4,2 [+0,9; +7,2] |
| davon Verschiebung: verschoben − heute | −0,2 [−0,7; +0,4] | −0,2 [−1,1; +0,6] | −0,5 [−1,5; +0,4] | −0,3 [−1,6; +0,9] | +0,4 [−1,1; +2,0] |
| davon Rest: weggelassen − verschoben | −0,0 [−1,7; +1,6] | −3,2 [−7,4; +0,9] | +0,5 [−2,9; +3,9] | −0,8 [−3,3; +1,8] | +3,7 [+0,5; +6,7] |

- **Das bestätigt nichts.** Zeitpunkt 200 ist in denselben Daten aufgefallen. Wer nachträglich den auffälligsten von vier Zeitpunkten nimmt, überschätzt ihn eher.
- **Die Verschiebung des Niveaus erklärt die Auffälligkeit nicht allein.** Das mittlere Q fällt bei Zeitpunkt 200 ohne den Teil zwar von +0,02 auf −0,79. Die Trefferquote ändert sich durch die Verschiebung aber nur
  um +0,4 [−1,1; +2,0]. Beide Rechnungen ohne sie, D und der Rest, liegen über null.
- **Vorher zeigt D eher nach unten**, nachgewiesen ist das an keinem Zeitpunkt. Wäre die wahre Wirkung bei Zeitpunkt 80 wirklich −2,9, gälte das Sicherheitskriterium in der Messung schon deshalb in rund 58 % der
  Fälle als verletzt. Eine Korrektur müsste die früheren Phasen dann eigens prüfen (§5).

### Zugarten bei Zeitpunkt 200

| Art des Zugs | Kandidaten | Anteil |
|---|---:|---:|
| verbindend | 145 | 11,5 % |
| angeschlossen | 366 | 29,0 % |
| lose | 753 | 59,6 % |

| Entscheidungen mit mindestens einem Paar | von 158 | erwartet bei 1 200 Partien |
|---|---:|---:|
| aus V: genau ein Zug verbindet | 77 | – |
| aus R: alle anderen | 142 | – |
| **aus V und aus R, für Frage 3** | **73** | **554** |
| aus beiden Gruppen für K_verb | 51 | 387 |
| aus beiden Gruppen für K_lose | 119 | 904 |

Von den 2 346 Paaren sind 439 Verbindungspaare, das sind 18,7 %. Der Überschlag zur Grenze in §8 rechnete mit einem Drittel.

- **Wie groß K wird, folgt daraus nicht**, auch nicht, wenn eine Wirkung ganz in den Verbindungspaaren steckt. Die 18,7 % zählen jedes Paar gleich, D₂₀₀ zählt jede Entscheidung gleich, und K beruht nur auf den 73
  Entscheidungen mit beiden Paararten.
- **Hazeberrys Gegenbeispiel:** 4 Entscheidungen haben ausschließlich Verbindungspaare (77 − 73). Steigt die Trefferquote nur dort, und zwar um je 100 Prozentpunkte, ist D₂₀₀ +2,7 und K null.
- **Auch der Überschlag in §8 ist deshalb nur grob.** Die Grenze von 400 war vorab festgelegt und bleibt.

### Genauigkeit der Messung

| Größe | halbes Intervall in §7 | jetzt | Aussicht dieser Prüfung allein |
|---|---:|---:|---|
| Frage 1 | rund 1,1 | rund 1,0 | Ein wahrer Effekt von 2 Punkten wird in 97 % der Fälle erkannt, einer von 1,5 in 81 %. |
| Frage 2, 97,5 % | rund 2,0 | rund 1,9 | Ein wahrer Unterschied von 3 Punkten wird in 91 % erkannt, einer von 2 in 56 %. |
| Frage 3, 97,5 %, 554 gemeinsame Entscheidungen | rund 3,9 bei 400 | rund 3,3 | Ein wahrer Unterschied von 4,6 Punkten wird in 80 % erkannt. |
| Sicherheitskriterium | rund 1,0 | rund 1,0 | wie in §7 |

- **Für das Urteil „trifft zu“ sind die Prozentwerte bei Frage 2 und 3 Obergrenzen.** §5 verlangt dafür mehr als die eine Prüfung: Frage 1 muss zutreffen, und bei Frage 3 muss auch D_V an den gemeinsamen
  Entscheidungen mit seinem 97,5-%-Intervall über null liegen. Dasselbe gilt für die Tabelle in §7 und die Begründung in §8.
- **Der Abstand kann groß sein.** Ist K in Wahrheit 4,6 Punkte groß, D₂₀₀ aber nur 1, trifft Frage 1 nur in rund 47 % der Fälle zu, Frage 3 also höchstens so oft. Genauer lässt es sich nicht angeben: Die Streuung
  von D_V und der Zusammenhang der Größen sind nicht bekannt.
- **Woraus gerechnet:** Fragen 1 und 2 und das Sicherheitskriterium mit der Streuung von D aus diesem Lauf, Frage 3 weiter mit der Annahme aus §7 (35 Punkte je Entscheidung). Abhängigkeiten innerhalb der neuen
  Gruppen fehlen wie dort.
- **Am ungenauesten wird K_verb**, die Gegenprobe ohne lose Steine. Mit 35 bis 39 Punkten Streuung wird erst ein Unterschied von 5,5 bis 6,1 Punkten in 80 % der Fälle erkannt. Auch das ist eine
  Obergrenze: Belegt ist K_verb erst, wenn zusätzlich das D seiner ersten Gruppe mit dem 97,5-%-Intervall über null liegt, und beurteilt wird es nur, wenn Frage 3 zutrifft (§4). Der Zusatz „Verbinden ist nicht von
  losen Steinen getrennt“ kann also auch dann dastehen, wenn die Hypothese stimmt. Am Umfang ändert das nichts, §8 setzt dafür keine eigene Grenze.

### Was es nicht sagt

- **Nicht, ob es an Verbindungszügen liegt.** Trefferquoten je Zugart wurden absichtlich nicht gerechnet (§8).
- **Nicht, ob eine andere Zählung im Spiel hilft** (§10).

## 16. Nachtrag 3: Das Werkzeug der Messung (28.12.2026)

Schritt 4 aus §12, nach Hazeberrys Go. §1 bis §15 sind unverändert, geändert ist nur die Statuszeile oben. Ausprobiert ist das Werkzeug nur an künstlichen Daten. **Keine Partie aus §3 ist gespielt, am Archiv
ist nichts gerechnet. Der Messlauf braucht ein eigenes Go.**

### Abgebrochene Partien

GNU Go 3.8 stürzt an manchen Stellungen ab. `gnugo-duell.js` startet es dann einmal neu und spielt die Züge nach. Nach dem zweiten Absturz gilt die Partie als abgebrochen, und nach §9 Nr. 2 wäre der ganze Lauf
ungültig. **Davon gibt es genau eine Ausnahme.** Hazeberry hat sie im Review empfohlen, und sie steht vor der ersten Partie fest:

- **Höchstens zwei Partien im ganzen Lauf** dürfen fehlen, weil GNU Go nachweislich zweimal an derselben Stelle abstürzt. Gezählt wird über beide Gegner zusammen, denn gegen Fuego läuft GNU Go als Schiedsrichter mit.
- **Nachweislich** heißt: Beide Prozesse enden nach gleich vielen Zügen beim selben Befehl mit einem Speicherzugriffsfehler (SIGSEGV). `gnugo-duell.js` schreibt dafür jeden Absturz auf.
- **Bis zum Absturz muss alles stimmen wie in jeder anderen Partie.** `gnugo-duell.js` schreibt dafür auch die Einstellungen der Partie und die Züge bis dahin auf. Das Werkzeug vergleicht jede
  Einstellung mit §3 und spielt die Züge nach: Seed, Farbe, Vorgabe, Komi, Beginn, Gegner, Stufe, Schalter der KI und die Zusätze wie das Orakel. Jede Angabe, die dort nicht vorgesehen ist, ist ein Verstoß. Zu jedem Zug der KI gehört genau ein Eintrag über
  ihre Simulationen: 120 bei einem Stein, leer bei einem Pass. Das gilt vom ersten Zug an, eine Sonderregel für die Eröffnung gibt es nicht. Stürzt GNU Go ab, während es einen Zug der KI annimmt, zählt dieser Zug
  mit, denn gesucht hat die KI da schon.
- **Alles andere bleibt ungültig:** ein zweiter Absturz an einer anderen Stelle, auch schon beim Nachspielen, eine andere Ursache, ein Absturz von Fuego, ein abgelehnter Befehl, jeder Abbruch im
  Selbstspiel. Als „abgebrochen“ meldet `gnugo-duell.js` auch Partien mit abgelehntem Befehl, diese Meldung allein genügt deshalb nicht.
- **Folge:** Die zwei Entscheidungen der Partie fallen weg und werden mit Grund genannt. Ersatzpartien gibt es nicht, und die Mindestzahlen aus §5 bleiben.
- **Gelingt der Neustart,** wird die Partie zu Ende gespielt und zählt, wie bisher. Begrenzt ist dabei weder die Zahl solcher Partien noch die Ursache des Absturzes.
  Hazeberry hat am 28.12.2026 entschieden, dass es dafür keine Obergrenze gibt.
- **Der Bericht nennt jeden Absturz,** auch nach einem gelungenen Neustart: Partie, Nummer, Seed, Stelle, Ursache, Seed des Neustarts und wie er ausging. Das gilt auch bei „KEIN URTEIL“. Dort
  stehen die Abstürze so, wie sie aufgezeichnet sind, ohne Prüfung und auch aus Partien, die gegen eine Regel verstoßen. Ergebniszahlen nennt der Bericht dann weiterhin nicht.

**Wo GNU Go abstürzen kann:** nur bei einem Befehl, den es dort auch bekommt. Das prüft das Werkzeug bei jedem Absturz, auch wenn der Neustart gelang.

| Befehl | möglich nach so vielen Zügen |
|---|---|
| `genmove` | solange die Partie läuft und GNU Go als Gegner am Zug ist |
| `play` | solange die Partie läuft, bei jedem anderen Zug, und nur mit genau diesem Zug |
| `estimate_score` | 40, 80, 120 und 200, auch wenn die Partie damit endet |
| `list_stones`, `final_score` | erst am Ende der Partie |

Zu Ende ist eine Partie mit dem zweiten Pass nacheinander, spätestens nach 600 Zügen. Nach 601 Zügen kann also nichts mehr abstürzen. Die vier Zahlen für `estimate_score` stehen ausdrücklich im Aufruf. Beim
Start gibt es noch keinen Neustart, ein Absturz dort macht den Lauf ungültig.

**Wie wahrscheinlich das ist:** In sieben früheren Messungen gegen GNU Go Stufe 1 ohne Vorgabe brachen 9 von 10 080 Partien ab, in den Armen mit der jeweils unveränderten KI 2 von 3 360. Auf 300 Partien
gerechnet fehlt mindestens eine in rund 16 bis 24 % der Fälle, mehr als zwei fehlen in rund 0,08 bis 0,26 %. Das ist ein Überschlag: Dieselbe Partienummer kommt in mehreren Armen vor, die Partien sind also nicht
unabhängig. Gegen Fuego brach dort keine ab. Ausgeschlossen ist es nicht: In einer Diagnose stürzte GNU Go an 2 von 960 beendeten Fuego-Partien ab, bei einem Befehl, den `gnugo-duell.js` nicht benutzt
(`docs/diagnose-p1p2.md`).

**Woher die Zahlen stammen** (nachgetragen am 28.12.2026, abgelesen aus den veröffentlichten Ergebnissen, am Archiv ist dafür nichts gerechnet). Jeder Arm hat 480 Partien gegen GNU Go, zusammen 21 Arme und sieben
unveränderte:

| Messung | Arme | Abbrüche | davon unveränderte KI | Quelle |
|---|---:|---:|---:|---|
| Leeres Brett | 4 | 1 (A80 Nr. 268) | 0 | `docs/leeres-brett.md` |
| Muster ohne Vorgabe | 4 | 0 | 0 | `docs/muster-ohne-vorgabe.md` |
| netzZugKontext, Lauf 1 | 2 | 2 (D und Z0, beide Nr. 391) | 1 | `docs/netz-zugkontext-messung-vorabfestlegung.md` |
| Muster-Anker nach Pass, Stufe 2 | 2 | 0 | 0 | `docs/muster-anker-pass-vorabfestlegung.md` |
| netzTopSchutz | 2 | 0 | 0 | `docs/netz-top-schutz-vorabfestlegung.md` |
| Kandidaten-Orakel, Hauptversuch | 3 | 2 (S Nr. 401, ZS Nr. 422) | 0 | `docs/kandidaten-orakel.md` |
| Kandidaten-Orakel, vier Arme | 4 | 4 (alle Arme, Nr. 127) | 1 | `docs/kandidaten-orakel-vierarm.md` |
| **zusammen** | **21** | **9** | **2** | |

Die neun Abbrüche verteilen sich auf fünf Partienummern.

**Ob beide Abstürze an derselben Stelle liegen,** steht in den alten Daten nicht, sie nennen nur den zweiten (jedes Mal `genmove` und SIGSEGV). Zu erwarten ist es, denn die Stellung selbst löst den Absturz aus
(`docs/gnugo.md`). Einmal lokal mit echtem GNU Go ausprobiert, an 48 künstlichen Zugfolgen mit langen Treppen: Es stürzte jedes Mal zweimal an derselben Stelle ab, 24-mal beim Ziehen und 24-mal beim Auszählen. Das
Werkzeug duldet alle 48. Fehlt darin ein Zug oder ein Eintrag, lehnt es sie ab. In Partien kann es anders sein. Dann ist der Lauf häufiger ungültig als oben gerechnet.

**Was ein ungültiger Lauf kostet:** rund 10 Runner-Stunden, denn ein Verstoß fällt im Job „plan“ auf, vor den Stunden mit KataGo. Eine Wiederholung hilft vermutlich nicht, weil dieselben Seeds dieselbe Partie
ergeben. Nötig wären neue Seeds und dafür ein weiterer Nachtrag.

**Grenze:** Die Ausfälle sind nicht zufällig. Es fehlen gerade Partien mit Stellungen, an denen GNU Go abstürzt. Das betrifft höchstens 4 von 2 400 Entscheidungen.

### Was §3 bis §5 offen lassen

Festgelegt von Claude, vor der ersten Partie:

- **Kennungen:** Eine Partie heißt nach Herkunft und Seed, etwa `s29900000`, `g24400001` oder `f24500001`. Bei einer Entscheidung kommt der Halbzug dazu, etwa `g24400001-201`. Aus dieser Kennung werden Suche,
  Kandidaten und Rollouts gelost.
- **Ende genau am Zeitpunkt:** Endet eine Partie genau dort, ist niemand mehr am Zug, und die Entscheidung fällt weg.
- **Vergleich mit B und C1:** Es zählt nur das Brett, auch gedreht oder gespiegelt. Gefangene und Farbe am Zug spielen keine Rolle.
- **Gruppen:** Verglichen werden alle Stellungen nach 80 Halbzügen und alle benutzten Entscheidungen, jede mit jeder. „Benutzt“ heißt: Die Engine hat dort gesucht, auch wenn daraus kein Paar wurde.
- **Wiederholte Stellungen (Superko):** Nur der fremde Gegner darf eine frühere Stellung wiederherstellen. Die KI hält die Regel ein, GNU Go und Fuego nicht immer, und `gnugo-duell.js` nimmt ihre Züge an.
  Das einfache Ko gilt für alle: Schlägt jemand sofort zurück, ist es ein Verstoß, auch beim Gegner.
- **c in B:** das Mittel über die Kandidaten direkt nach dem Zug. Geordnet wird in B nach dem Wert vor dem tanh. Die Reihenfolge ist dieselbe, aber große Werte werden nicht durch Rundung gleich.
- **„Einmal gezählt“:** 3 Punkte je freiem Punkt, so viel wie heute je Freiheit.
- **K_verb und K_lose:** Das D ihrer ersten Gruppe wird an denselben gemeinsamen Entscheidungen gerechnet wie die Größe selbst.
- **Mindestzahlen:** Frage 2 und das Sicherheitskriterium brauchen sie an allen vier Zeitpunkten.
- **Reihenfolge beim Sicherheitskriterium:** Bei zu wenigen Fällen ist es „offen“. Sonst ist es verletzt, sobald eines der vorhandenen Intervalle ganz unter null liegt. Fehlt danach noch ein Intervall, ist es
  „offen“. Erst zuletzt zählt die Grenze von −2.
- **Rundung:** Ein Abstand bis 10⁻¹² zu 0 oder ±2 Prozentpunkten zählt als gleich, sonst könnte eine Rundung entscheiden.
- **Folgen:** Mehrere Zeilen der Tabelle in §5 können zugleich gelten. Der Bericht nennt dann alle.

### Gültigkeit, genauer als in §9

| Regel | So wird geprüft |
|---|---|
| 1 | Auch die `index.html` neben `gnugo-duell.js` muss der Messstand sein, denn diese lädt es. Jeder Teil nennt seine Prüfsummen selbst. |
| 2 | Je Partie: Herkunft, Nummer, Seed, Einstellungen, jeder Zug, die Gefangenen am Ende und das Ende selbst, mit zwei Pässen oder am Zuglimit von 600. Vorgabesteine gibt es keine, und kein Zusatz von `gnugo-duell.js` darf die Einstellungen der KI wechseln oder in ihre Züge eingreifen. Jeder Stein der KI muss aus 120 Simulationen kommen, jeder Pass der KI ohne Suche. Im Selbstspiel muss auch das Endbrett stimmen. Zu jedem Neustart von GNU Go gehört genau ein Absturz an einer möglichen Stelle, abgebrochene Partien sind nur nach der Regel oben erlaubt. Angaben, die nicht vorgesehen sind, machen die Partie ungültig, im Selbstspiel auch ein Absturzprotokoll. |
| 3 | Farben und Zeitpunkte werden nur aus den Kennungen gezählt, getrennt vom Spielplan. Der Grund eines Ausfalls darf nicht leer sein, auch nicht nur aus Leerzeichen, und neben ihm darf nichts aus einer Suche stehen: kein Zug, kein Q, keine Wurzelliste, keine Kandidaten, kein Urteil. |
| 4 | Die sechs Teile werden an jedem Brett geprüft, direkt nach dem Zug und an allen 64 Endstellungen. Steine, Gefangene, Freiheiten und freie Punkte nach dem Zug zählt der Bericht selbst nach. Die Bretter der Endstellungen sind nicht gespeichert, dort bleibt für die freien Punkte eine Schranke: höchstens so viele wie Freiheiten und mindestens ein Viertel davon, denn ein Punkt grenzt an höchstens vier Ketten. Der Farbtausch gilt auch für „einmal gezählt“. |
| 5 | an allen Kandidaten bei Zeitpunkt 200, nicht nur an 100 Entscheidungen |
| 6 | Zug, Q, Wurzelliste und alle Rollouts der 100 gelosten Stellungen, mit der unveränderten Datei in einem eigenen Prozess. Passt die Engine dort ohne Suche, ist nur der Grund zu vergleichen. Der Bericht nennt, an wie vielen der 100 wirklich gesucht wurde, ebenso beim Farbtausch. |
| 7 | Gelost werden 30 Entscheidungen, 10 davon als Reserve für Ausfälle. Es zählen die ersten 20 mit zwei Urteilen. Wiederholt wird das Urteil zum ersten gelosten Kandidaten, in einem neuen Prozess von KataGo. Andere wiederholte Antworten darf es nicht geben. Die Zahl der Besuche muss eine ganze Zahl sein, mindestens die verlangte. Eine Antwort ist entweder ein Ergebnis oder eine Ablehnung mit Grund, nie beides. Das prüft schon das Einlesen der Ausgabe von KataGo: Widerspricht sie sich, oder warnt KataGo, scheitert der Job, und es gibt kein Urteil. |

- **Fehlt eine Datei oder ist sie nicht lesbar,** heißt es ebenfalls „KEIN URTEIL“. Zu jedem Teil gehören genau fünf Dateien, auch wenn eine davon leer ist: `partien`, `kopf`, `roh`, `original` und `meta`, jeweils mit der
  Nummer des Teils. Eine überzählige Datei macht den Lauf ebenso ungültig wie eine mit Datensätzen eines anderen Teils. Wohin ein Datensatz gehört, sagt allein seine Kennung. Gespielt wird in Blöcken (Teil 0 hat die
  ersten 30 Partien Selbstspiel und je die ersten 15 gegen GNU Go und Fuego), gerechnet wird reihum über den ganzen Spielplan. Nur die Protokolle der Programme dürfen daneben liegen. Dasselbe gilt, wenn die Startgewichte einer Wurzelliste zusammen um mehr als 10⁻⁹ von 1 abweichen.
- **Simulationen gegen GNU Go und Fuego:** `gnugo-duell.js` meldete je Partie nur das gerundete Mittel. Eine einzelne zu kurze Suche fiel damit nicht auf, ein Stein ohne Suche auch nicht. Mit der neuen Option
  `--lauf-protokoll` nennt es die Zahl zu jedem Zug der KI, dazu jeden Absturz von GNU Go und bei einer abgebrochenen Partie die Einstellungen und die Züge bis dahin. Ohne die Option schreibt es dieselben Datensätze wie vorher.
- **Ohne eigene Kontrolle** geht zweierlei ins Ergebnis ein: KataGos Urteile, die sich nur durch Wiederholen prüfen lassen (Regel 7), und innerhalb der Schranke aus Regel 4 die freien Punkte der Endstellungen. Ungeprüft
  bleiben auch Angaben, die in keine Größe eingehen: Sieger, Endstand und Schätzungen von GNU Go, Rechner und Versionen. Q und die nicht gelosten Züge der Wurzelliste sieht nur die Gegenprobe (Regel 6).

### Werkzeug und Ablauf

- **Dateien:** neu in `auswertung/eigene-freiheiten/` sind `plan.js` (Spielplan, Prüfung der Partien, Entscheidungen, Gruppen), `lauf.js` (Ablauf), `fragen.js` (Größen, Intervalle, Lesarten) und `bericht.js` (Gültigkeit
  und Text), dazu `.github/workflows/eigene-freiheiten-messung.yml`. Die Tests stehen in `tests/eigene-freiheiten-messung.js`, `tests/eigene-freiheiten-attrappe.js` und `tests/eigene-freiheiten-fehler.js`. Am Spiel ist nichts
  geändert, an den früheren Werkzeugen zweierlei: `gnugo-duell.js` hat eine neue Option, Standard aus, und
  `auswertung/bewertung-messlatte/katago.js` lehnt Besuchszahlen ab, die keine ganze Zahl sind, und Antworten, die zugleich Ergebnis und Ablehnung sind, beim Einlesen und im gespeicherten Datensatz.
- **Warnungen von KataGo** brechen den Rechenjob ab. Eine Warnung heißt, dass KataGo ein Feld oder die Regeln der Anfrage nicht übernommen hat, obwohl es danach trotzdem ein Ergebnis schreibt (Quelltext von v1.18.1,
  `cpp/command/analysis.cpp`). Dann ist nicht gerechnet, was hier festgelegt ist. Bei den Anfragen dieser Messung ist keine Warnung zu erwarten, mit dem echten Programm geprüft ist das nicht.
- **Lauf:** nur von Hand und nur auf `main`, in sechs Stufen: `vorab` prüft Prüfsummen und Archiv, `fuego-bauen` baut Fuego, `partien` spielt in 20 Teilen, `plan` prüft jede Partie, `rechnen` sucht und urteilt in
  20 Teilen, `ergebnis` schreibt den Bericht. Der Aufwand bleibt wie in §7 bei rund 48 Runner-Stunden.
- **Wiederholen:** Ein technisch gescheiterter Job darf identisch wiederholt werden, die Seeds sind fest. Ein Verstoß gegen §9 ist kein technischer Fehler.
- **Protokoll:** Es nennt Dauer, Umfang und technische Fehler, aber kein Ergebnis. Die Ausgabe der Spielprogramme nennt Sieger und steht deshalb nur in den Artefakten.
- **Ergebnis:** auf einem eigenen Branch unter `docs/daten/eigene-freiheiten/`: Bericht und `ergebnis.json`, und nur bei einem gültigen Lauf auch Partien und Rohdaten. Was ein früherer Aufruf unter diesen Namen im Ausgabeordner hinterließ, wird vorher gelöscht. An künstlichen Daten geschätzt sind das
  12 bis 14 MB.
- **Sperre:** Partien aus §3 beginnen nur im eigenen Workflow. Auch gesucht wird an ihnen nur dort, und nur dort liest das Werkzeug das Archiv. Unmittelbar vor jedem Start zählt der Seed, den das Programm bekommt,
  nicht der Name der Partie. Das verhindert Versehen, mehr nicht.

### Tests

- **Fünf künstliche Fälle** mit je 48 Partien und 96 Entscheidungen. Eine zweite, getrennt geschriebene Rechnung aus den Rohdaten ergibt jede Zahl des Ergebnisses noch einmal.
- **Beide Tests mit bekanntem Ergebnis aus §9** sind dabei.
- **553 Fehler**, jeder einzeln in eine Kopie des Werkzeugs eingebaut. Verlangt ist, dass die zuständige Prüfung mit der erwarteten Meldung rot wird. Eine Kopie ohne Fehler besteht alle Prüfungen.
  **Ergebnis: alle gefunden.** Die Liste aus §9 ist vollständig dabei, dazu jede ausgebaute Gültigkeitsregel.
- **Feldprobe:** Eingebaute Fehler zeigen, ob eine Kontrolle getestet ist, aber nicht, ob eine fehlt. Deshalb verfälscht ein Test jedes Feld gültiger Datensätze einzeln, etwa gelöscht, gekürzt oder um eins verändert, in
  langen Listen den ersten und den letzten Eintrag. Was danach noch als gültig durchgeht, muss genau in seiner Liste stehen, sonst wird er rot.
- **Zusätzlich, einmal lokal und nicht in der CI:** Ein Programm hat kleine Änderungen nach festem Muster erzeugt (Vergleiche, Bedingungen, Zahlen, Rechenzeichen, fehlende Anweisungen) und jede einzeln
  eingebaut. Im ersten Durchgang blieben 136 von 1 437 unbemerkt, im letzten 71 von 1 468. Claude hat jede davon angesehen: Die echten Lücken stehen jetzt als Fehler in der Liste. Die übrigen ändern nur einen
  Hinweistext oder gar nichts, oder sie wirken erst, wenn ein Wert eine Grenze bis auf die letzte Stelle trifft. Nach Hazeberrys Reviews lief das Programm noch einmal über alle seither geänderten Zeilen: 6 von
  354 blieben unbemerkt. Zwei davon bemerkt `tests/fuego-gegner.js`, die übrigen vier ändern nichts. Über die Änderungen
  vom 28.12.2026 lief es nicht mehr.
- **Mit der echten Engine** laufen einzelne Suchen, sehr kurze Partien unter fremden Seeds und einmal der ganze Weg von sechs künstlichen Partien bis zum Bericht. KataGo, GNU Go und Fuego sind dabei Attrappen.
- **Mit echtem GNU Go** spielt `tests/eigene-freiheiten-gnugo.js` in der CI zwei ganze Partien unter fremden Seeds und prüft sie mit denselben Regeln wie die Messung.
- **Einmal lokal, nicht in der CI (28.12.2026):** Sechs ganze Partien Selbstspiel unter fremden Seeds, 338 bis 406 Züge lang, gingen durch die ganze Kette bis zu einem gültigen Bericht, mit einer Attrappe statt KataGo. Und an
  1 200 erfundenen Partien braucht der Bericht mit allen 10 000 Ziehungen 12 Sekunden und 391 MB Speicher.
- **Ein Fehler im Werkzeug fiel erst spät auf:** Das Nachspielen lehnte zunächst auch Züge von GNU Go und Fuego ab, die eine frühere Stellung wiederherstellen. In zwei früheren Messungen kam das in mindestens 4 von
  1 920 Partien vor (`docs/muster-anker-pass-vorabfestlegung.md`, Stufe 1, Lauf 1). Bei 600 Partien gegen fremde Gegner wäre der Lauf deshalb in rund 70 % der Fälle ungültig geworden. Die Tests blieben grün, weil keine
  künstliche Partie eine solche Wiederholung enthielt. Jetzt beginnen in jedem der fünf Fälle zwei Partien damit.
- **Beim Bau fielen weitere Lücken auf:** Die Sperre griff nicht, wenn ein Test einen eigenen Spielplan mit Seeds aus §3 übergab. Und in einem Beispiel war D bei zwei Zeitpunkten zufällig gleich, vertauschte Zeitpunkte
  wären dort nicht aufgefallen. Beides ist behoben.
- **Fünf Lücken fanden erst Hazeberrys Reviews.** Angenommen wurden Steine ohne Simulationen, ein Gegner, der im Ko sofort zurückschlägt, und bei abgebrochenen Partien leere oder zu kurze Listen der Simulationen und
  Abstürze an unmöglichen Stellen, etwa nach 601 Zügen. Die Sperre prüfte den Namen der Partie statt ihres Seeds. Die Tests konnten das nicht zeigen: Eingebaute Fehler und erzeugte Änderungen prüfen, ob eine
  Abweichung von der Vorgabe auffällt. Hier war die Vorgabe selbst zu weit gefasst. In einer künstlichen Partie fehlte sogar selbst ein Eintrag, und sie galt als gültig.
- **Zwei weitere Lücken fand das Review des CI-Laufs 52192289067 am 28.12.2026.** Fehlte eine leere Datei der Gegenprobe oder trug eine Datei die Nummer eines Teils, den es nicht gibt, galt der Lauf trotzdem als gültig.
  Und bei „KEIN URTEIL“ nannte der Bericht die Abstürze von GNU Go nicht. Beim Nachstellen kam eine dritte dazu: Auch zwei vertauschte Teile fielen nicht auf. Alle drei sind behoben und stehen als Fehler in der
  Liste. Auch hier fehlte die Kontrolle selbst: Der alte Test löschte nur eine Datei, die nicht leer war.
- **Fünf weitere fand am selben Tag der Vergleich von §9 und §16 mit dem Code,** ebenfalls in einem Review. Den ersten Fehler hatte die Korrektur davor eingebaut: Sie erwartete die Partien reihum auf die Teile verteilt,
  gespielt werden sie in Blöcken. Der Messlauf wäre nach allen Partien im Job „plan“ gescheitert, 1 138 von 1 200 Partien hätten als falsch zugeordnet gegolten. Die Tests und die CI waren grün, weil der Test die Dateien
  selbst ablegte und dabei dieselbe falsche Annahme machte. Jetzt schreibt in einem Test das Werkzeug seine Dateien selbst, und Plan und Bericht lesen sie, dazu alle Kennungen aus §3 in 20 Teilen.
  Die übrigen vier: Ein Feld `teil` im Datensatz überstimmte die Kennung. Eine gerechnete Entscheidung ließ sich nachträglich zum Ausfall machen, wenn die Reste der Suche stehen blieben. Eine abgebrochene Partie durfte
  falsche Einstellungen nennen, und im Selbstspiel fiel ein Absturzprotokoll nicht auf. Bei KataGo gingen `1e400` und `"64"` als Besuchszahl durch, ebenso eine fremde Antwort unter den Wiederholungen.
- **Zwei weitere fand die Nachprüfung dieser Korrekturen,** auch am 28.12.2026. Ein vollständiges Urteil von KataGo galt als Ablehnung, sobald ein Feld `fehler` danebenstand: An künstlichen Daten sank die Zahl der Paare bei
  Zug 200 von 918 auf 913, und der Lauf blieb gültig. Und ein zweiter Aufruf mit „KEIN URTEIL“ ließ im selben Ausgabeordner die Rohdaten eines früheren gültigen liegen. Beides ist behoben.
  Das erste war es zunächst nur im gespeicherten Datensatz: Beim Einlesen fielen die Ergebnisfelder weiter weg, bevor jemand sie prüfte. Das fand erst die nächste Nachprüfung am selben Tag.
- **Was die Prüfungen nicht leisten:** Sie finden Widersprüche in den Daten, keine sauber gefälschten. Wer aus einer Entscheidung alle Reste der Suche löscht oder aus einem Urteil alle Reste des Ergebnisses, fällt damit nur auf, wenn
  die Gegenprobe die Entscheidung enthält oder mehr als 5 % der Urteile fehlen.
- **Abstürze von GNU Go** erzwingt in den Tests eine Attrappe: zweimal an derselben Stelle, an verschiedenen Stellen, beim Nachspielen, beim Einrichten und mit anderer Ursache. An zwei Partien vergleicht ein Test jeden
  Befehl, den GNU Go vom echten `gnugo-duell.js` bekommt, mit der Tabelle oben. In einer Partie mit echtem GNU Go ist das nicht ausprobiert.
- **Was die Tests nicht zeigen:** ob KataGo und Fuego im Workflow so antworten wie die Attrappen, und ob der Workflow in GitHub Actions durchläuft. Das zeigt erst der Lauf. Partien mit wiederholten Stellungen nimmt KataGo
  v1.18.1 nach seinem Quelltext an: Beim Nachspielen einer Anfrage prüft es kein Ko (`makeBoardMoveTolerant` in `cpp/game/boardhistory.cpp`). Mit dem Programm ausprobiert ist das nicht.

## 17. Nachtrag 4: Ergebnis der Messung (28.12.2026)

Schritte 5 und 6 aus §12, der Lauf nach Hazeberrys Go. Der Lauf ist **gültig**. §1 bis §16 sind unverändert bis auf die Statuszeile oben.

- **Lauf:** [Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/52224196054) auf `60678b1553a6706e83d7ab4a9babfd3f9babf66d`, von 05:26 bis 08:19 Uhr MEZ. Alle 44 Jobs liefen im ersten Versuch durch, nichts
  wurde wiederholt.
- **Aufwand:** 42 Runner-Stunden, 10 davon für die Partien und 32 für die Rechnung. Geschätzt waren 48 (§7).
- **Umfang:** 1 200 Partien, 2 400 Entscheidungen geplant, 2 398 benutzt. Zwei fielen weg, weil ihre Stellung schon in B oder C1 vorkam. GNU Go stürzte nie ab, KataGo lehnte keines der 19 184 Urteile ab.
- **Daten:** `docs/daten/eigene-freiheiten/messung-lauf1/`, unverändert vom Ergebnisbranch.

### Die drei Fragen

D ist die Trefferquote mit „ersetzt“ minus die mit „heute“, in Prozentpunkten und in C3. Lesarten nach §5.

| Frage | Größe | Ergebnis | Lesart |
|---|---|---:|---|
| 1: Ordnet der Bewerter bei Zug 200 besser, wenn eigene Freiheiten nichts mehr unterscheiden? | D₂₀₀, 1 084 Entscheidungen | +2,5 [+1,4; +3,6], 95 % | **trifft zu, Größe offen** |
| 2: Ist das bei Zug 200 anders als früher? | D₂₀₀ minus Mittel der drei früheren | +2,6 [+0,7; +4,5], 97,5 % | **trifft zu, Größe offen** |
| 3: Liegt es an Verbindungszügen? | K, 662 gemeinsame Entscheidungen | −6,1 [−9,0; −3,3], 97,5 % | **trifft nicht zu** |
| Sicherheitskriterium | D_ges | +0,6 [−0,4; +1,5], 95 % | **erfüllt** |

Alle Mindestzahlen aus §5 sind erreicht.

**Folge nach §5:** „Es gibt eine Wirkung bei Zug 200, aber die Erklärung über Verbindungen ist nicht belegt. Eine Korrektur wird damit nicht begründet.“ Auch jetzt folgt daraus nicht, die eigenen Freiheiten im Spiel
abzuschalten.

### Was das für die Hypothese heißt

**Belegt nach den vorab festgelegten Regeln:**

- **Die Beobachtung bei Zug 200 hat sich an neuen Partien bestätigt.** Der Schätzwert ist kleiner als in der Vorzählung (+4,4). Das passt dazu, dass der Zeitpunkt dort nachträglich
  ausgesucht war (§1).
- **Hazeberrys Hypothese ist nicht gestützt.** Der Gewinn sitzt nicht in den Paaren mit einem Verbindungszug.

**Beschreibend, ohne eigenes Urteil:**

- **Bei Verbindungspaaren geht es eher in die andere Richtung.** An den 662 gemeinsamen Entscheidungen ordnet „ersetzt“ sie schlechter als „heute“: D_V −3,3 [−6,0; −0,6].
- **Der verbindende Zug ist öfter der schwächere.** Über alle 685 Entscheidungen mit Verbindungspaaren hinweg ist er nach KataGo nur in 1 551 von 3 927 Paaren der bessere (39,5 %). Der Abzug trifft also öfter den
  schwächeren Zug. Einzelne gute Verbindungen benachteiligt er trotzdem, das zeigt V⁺ mit +22,1. Ein Beleg ist das nicht (§4).
- **Der Gewinn kommt fast ganz aus den übrigen Paaren:** angeschlossen gegen lose +1,6 [+0,9; +2,2], gleiche Art +0,8 [+0,3; +1,3]. Die beiden Paararten, in
  denen genau ein Zug verbindet, tragen zusammen +0,1 bei.
- **Dass lose Steine zu viel bekommen, ist damit nicht belegt.** K_lose liegt bei +2,0 [−0,4; +4,5], das Intervall enthält die Null.
- **„Einmal gezählt“, der mögliche Weg aus §6, ordnet hier schlechter als heute:** −4,4 [−6,0; −2,8] bei Zug 120, −2,9 [−4,1; −1,6] bei 160 und −1,2 [−2,0; −0,3] bei 200. Bei 80 ist es offen (−1,3 [−2,9; +0,4]).
- **Der Bewerter bleibt bei Zug 200 schwach.** Heute ordnet er 50,2 % der Paare richtig. Auch nach dem rechnerischen Ersetzen des Freiheitsteils bleibt die Trefferquote mit 52,7 % nahe am Zufallsniveau.
- **Nach Herkunft ist es ungleich:** gegen GNU Go +5,0 [+2,5; +7,7], im Selbstspiel +2,6 [+1,1; +4,1], gegen Fuego +0,4 [−1,8; +2,5]. Woran das liegt, ist nicht untersucht.

### Claudes Erwartung aus §11

- **Frage 1 trifft zu:** richtig.
- **Verbinden und lose Steine tragen etwa gleich viel bei:** falsch. Die Verbindungspaare tragen fast nichts bei, an den gemeinsamen Entscheidungen ist ihr D sogar negativ. Aus den Obergrenzen in §2 ließ sich ablesen, wie viel ein
  Zug in diesem Teil gewinnt, aber nicht, ob er gut ist. Diesen Schluss habe ich trotzdem gezogen.

### Was nun offen ist, alles ohne Go

- **Woher die Wirkung bei Zug 200 kommt.** Lose Steine sind eine Vermutung aus diesen Daten. An denselben Daten lässt sie sich nicht bestätigen, dafür bräuchte es eine eigene Vorabfestlegung und neue Partien.
- **Warum der Bewerter spät kaum besser ordnet als geraten.** Das bleibt die größere Frage (`docs/zugpaare-diagnose-vorabfestlegung.md` §13).
- **Nichts zur Spielstärke** und nichts zu Stellungen nach Zug 200 (§10).

### Zum Lauf selbst

- **KataGo und Fuego** antworteten im Workflow so, wie das Werkzeug es erwartet. Das war bis dahin offen (§16).
- **Gegenproben:** An 100 gelosten Stellungen lieferte die unveränderte Engine Zug, Q, Wurzelliste und Rollouts genau gleich. 20 wiederholte Urteile von KataGo wichen im Mittel um 0,09 Punkte ab, erlaubt ist 1.
- **Nicht gemacht:** Eine zweite, getrennt geschriebene Rechnung gibt es nur in den Tests an künstlichen Daten. An diesen Rohdaten hat niemand unabhängig nachgerechnet.
