<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Benachteiligt die Zählung eigener Freiheiten späte Verbindungszüge? (Vorabfestlegung)

**Stand: 25.12.2026. Status: Entwurf, wartet auf Hazeberrys Review. Es gibt kein Go für die Umsetzung, für eine Archivrechnung, für einen Messlauf oder für eine Änderung am Spiel.**

## 1. Anlass und Hypothese

`evaluateBoard` gibt der ziehenden Seite 3 Punkte je eigener Freiheit. Die Zugpaar-Diagnose (`docs/zugpaare-diagnose-vorabfestlegung.md` §13) hat gerechnet, was ohne diesen Teil aus der Trefferquote
wird, in Prozentpunkten mit 95-%-Intervall:

| | gesamt | 80 | 120 | 160 | 200 |
|---|---:|---:|---:|---:|---:|
| B, direkt nach dem Zug | +3,4 [+1,0; +5,7] | −1,1 [−6,3; +3,9] | +0,2 [−4,6; +4,8] | +1,8 [−2,5; +6,2] | **+13,3 [+8,3; +18,3]** |
| C3, nach 64 Rollouts | −0,2 [−1,8; +1,5] | −3,5 [−7,7; +0,7] | −0,0 [−3,4; +3,4] | −1,1 [−4,0; +1,8] | **+4,2 [+0,9; +7,2]** |

Bei Widersprüchen zwischen B und C3 zählt C3 mehr (dort §7). Insgesamt ist in C3 kein Vorteil nachgewiesen. Auffällig ist nur Zeitpunkt 200.

**Hazeberrys Hypothese (25.12.2026):** Die Bewertung eigener Freiheiten benachteiligt im späteren Spiel bestimmte sinnvolle Verbindungszüge.

**Warum neue Partien:** Zeitpunkt 200 ist erst aufgefallen, nachdem sechs Teile an vier Zeitpunkten in zwei Messungen ausgerechnet waren. So ausgewählte Werte sind im Mittel zu groß. An denselben Daten
lässt sich das nicht bestätigen.

## 2. Was schon aus dem Code folgt

Die Freiheiten werden **je Kette** gezählt und dann addiert. Ein freier Punkt, der an zwei eigene Ketten grenzt, zählt also doppelt. Verbindet ein Zug die beiden, fällt die Doppelzählung weg. An gebauten
Stellungen (lokal, je ein Zug) ändert sich die Zahl der eigenen Freiheiten so:

| Zug | heute, je Kette | zum Vergleich: jeder Punkt einmal |
|---|---:|---:|
| loser Stein in freier Umgebung | +4 | +4 |
| loser Stein mitten im eigenen, umschlossenen Gebiet | +4 | +2 |
| Verlängerung eines einzelnen Steins | +2 | +2 |
| verbindet zwei Steine mit einem Punkt Lücke | 0 | +1 |
| verbindet zwei diagonal stehende Steine | −1 | +1 |
| verbindet drei einzelne Steine | −4 | 0 |
| füllt einen Punkt im Gebiet einer einzigen Kette | −1 | −1 |

- **Bestätigt ist damit nur die Rechnung:** Verbinden bringt in diesem Teil wenig oder kostet sogar, ein loser Stein bekommt dagegen immer das Höchste, 12 Punkte.
- **Offen ist, ob das schadet.** Viele Verbindungen sind unnötig, und dann ist der Abzug richtig. Offen ist auch, was davon nach bis zu 24 Rollout-Zügen übrig bleibt.
- **Es gibt eine zweite Erklärung:** Vielleicht liegt es nicht am Verbinden, sondern daran, dass lose Steine zu viel bekommen, etwa im fertigen Gebiet. Frage 3 trennt die beiden (§4).

## 3. Material

**1 200 neue Partien** unter Standardbedingungen: 120 feste Simulationen, Aufgabe aus, Komi 7,5, ohne Vorgabe. Die Mischung ist dieselbe wie in B und C3, dort entstand die Beobachtung.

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

**Grundgröße** ist D, die Trefferquote **ohne** eigene Freiheiten minus die Trefferquote **heute**, in C3. Je Entscheidung zählt der Anteil richtig geordneter Paare, Gleichstand halb, danach das Mittel über
alle Entscheidungen mit mindestens einem Paar. Der Teil wird an jeder der 64 Endstellungen vor dem tanh abgezogen, wie in der Zugpaar-Diagnose. Beide Bewerter sehen dieselben Rollouts.

### Frage 1: Verbessert das Weglassen die Zugordnung bei Zug 200?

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

**Verbindungspaare (V)** sind Paare, in denen genau ein Zug verbindend ist. Alle anderen bilden den **Rest (R)**. D_V und D_R werden wie D gerechnet, je über die Entscheidungen mit mindestens einem solchen Paar
bei Zug 200.

Größen: **D_V** und **D_V − D_R**. Beide müssen über null liegen. Sonst könnte ein negativer Rest eine Konzentration vortäuschen.

**Kein Beleg ist, dass gute Verbindungszüge ohne den Teil besser abschneiden.** Das folgt fast zwangsläufig aus §2, weil das Weglassen Verbindungen meist anhebt, die guten wie die schlechten. Erst die Bilanz über
beide sagt etwas. Der Bericht zeigt deshalb beide Hälften: V⁺ (der verbindende Zug ist nach KataGo der bessere) und V⁻ (der schlechtere).

**Gegenprobe zur zweiten Erklärung aus §2.** Der Bericht zerlegt D₂₀₀ in vier Beiträge, einen je Zeile. Ein Beitrag ist je Entscheidung die Summe der Unterschiede über ihre Paare dieser Art, geteilt durch
**alle** Paare der Entscheidung, danach das Mittel über alle Entscheidungen bei Zug 200. Die vier ergeben zusammen genau D₂₀₀.

| Paar | zeigt |
|---|---|
| verbindend gegen angeschlossen | die Wirkung des Verbindens, ohne lose Steine |
| verbindend gegen lose | beides gemischt |
| angeschlossen gegen lose | nur die Wirkung loser Steine |
| beide von derselben Art | keines von beiden |

Zwei Zusätze sind Pflicht, wenn Frage 3 zutrifft. Beide richten sich nach dem 97,5-%-Intervall des Beitrags. Mit weniger als 100 Entscheidungen, die ein solches Paar haben, oder ohne Intervall gilt er als
nicht geprüft.

- **„Verbinden ist nicht von losen Steinen getrennt“** steht da, wenn der Beitrag „verbindend gegen angeschlossen“ nicht ganz über null liegt oder nicht geprüft ist.
- **„Auch lose Steine tragen bei“** steht da, wenn der Beitrag „angeschlossen gegen lose“ ganz über null liegt. Ist er nicht geprüft, sagt der Bericht das.

### Sicherheitskriterium: die Gesamtwirkung

Größe: **D_ges**, das Mittel aus D₈₀, D₁₂₀, D₁₆₀ und D₂₀₀ mit gleichem Gewicht, in C3.

| Ergebnis | Bedingung |
|---|---|
| **verletzt** | Das Intervall von D_ges oder von einem der drei früheren Zeitpunkte liegt ganz unter null. |
| **erfüllt** | Nicht verletzt, und die Untergrenze von D_ges liegt über −2. |
| **offen** | Alles andere. |

Das Kriterium ändert an den drei Fragen nichts. Es begrenzt, was daraus folgen darf (§5). Bei vier Prüfungen gilt es manchmal auch zufällig als verletzt (§7). Das ist gewollt, es soll eher zu früh warnen.

### Nur beschreibend

Alle Größen auch für B. D nach Herkunft und Farbe am Zug. Trefferquote des Teils allein. Zahl der Paare und Entscheidungen je Zugart, und wie oft der verbindende Zug nach KataGo der bessere ist.

## 5. Lesarten, vorab festgelegt

**Reihenfolge:** Zuerst Frage 1 mit 95-%-Intervall. Nur wenn sie zutrifft, werden Frage 2 und 3 beurteilt, je mit 97,5-%-Intervall. Sonst stehen deren Zahlen nur beschreibend da. So bleibt die
Wahrscheinlichkeit, dass irgendeine der drei Fragen fälschlich „trifft zu“ bekommt, bei höchstens rund 2,5 %.

| Intervall | Lesart |
|---|---|
| Untergrenze mindestens 2 | trifft zu, mindestens 2 Prozentpunkte belegt |
| Untergrenze über 0, Obergrenze mindestens 2 | trifft zu, Größe offen |
| Untergrenze über 0, Obergrenze unter 2 | trifft zu, aber kleiner als 2 Prozentpunkte |
| Untergrenze höchstens 0, Obergrenze unter 2 | trifft nicht zu |
| Untergrenze höchstens 0, Obergrenze mindestens 2 | offen |

Bei Frage 3 gilt die Tabelle für D_V − D_R. „Trifft zu“ verlangt zusätzlich, dass auch D_V mit seinem 97,5-%-Intervall über null liegt, sonst ist sie „offen“.

**Mindestzahlen:** 1 000 Entscheidungen mit Paar bei Zug 200, je 300 bei den früheren Zeitpunkten, in Frage 3 je 100 mit einem Paar aus V und aus R. Darunter ist die betroffene Aussage „offen“, beim
Sicherheitskriterium ebenso.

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
| ohne eigene Freiheiten | 13 | −82 | −69 |
| jeder freie Punkt je Farbe nur einmal | 40 | −40 | 0 |

- **Für diese Messung stört das nicht.** Verglichen werden immer zwei Züge derselben Seite.
- **Im Spiel wäre es ein Problem.** Dieselbe Stellung wäre je nach Farbe der KI verschieden viel wert.
- **Beide Freiheitsteile zu streichen** wäre zwar symmetrisch, liegt aber nicht nahe: Schon ohne die gegnerischen änderte sich die Trefferquote in C3 um −2,4 Prozentpunkte [−3,8; −1,0]. Ohne beide ist nichts
  gerechnet.
- **Ein möglicher Weg** ist, jeden freien Punkt je Farbe nur einmal zu zählen. Verbinden kostet dann nicht mehr wegen der Doppelzählung, und die Bewertung bleibt symmetrisch. Das ändert aber auch den
  gegnerischen Teil, der heute nützt. Ob es insgesamt hilft, ist offen.

## 7. Umfang, Genauigkeit und Aufwand

Geschätzt aus den veröffentlichten Intervallen der Zugpaar-Diagnose, ohne Rohdaten. Angenommen ist, dass bei Zug 200 wieder 92 % der Entscheidungen ein Paar haben. Abhängigkeiten innerhalb der neuen Gruppen
sind nicht eingerechnet, die Intervalle können also etwas breiter werden.

| Größe | halbes Intervall | bisher | Aussicht |
|---|---:|---:|---|
| Frage 1 | rund 1,1 | 3,1 | Ein wahrer Effekt von 2 Punkten wird in 93 % der Fälle erkannt. |
| Frage 2, 97,5 % | rund 2,0 | 3,7 bei 95 % | Ein wahrer Unterschied von 3 Punkten wird in 88 % erkannt, einer von 2 nur in jedem zweiten Fall. |
| Frage 3, 97,5 % | rund 3 bis 9 | – | hängt daran, wie häufig Verbindungspaare sind (unten) |
| Sicherheitskriterium | rund 1,0 | 1,7 | Ohne jede wahre Wirkung gilt es in 91 % der Fälle als erfüllt und in 8 % zufällig als verletzt. Liegt sie überall bei −0,5, sind es 74 und 25 %. |

- **Wie häufig Verbindungspaare sind, ist nicht bekannt.** Sie sind nicht gezählt, weil das eine Archivrechnung wäre. Kommen sie nur in jeder zehnten Entscheidung vor, bräuchte Frage 3 einen Unterschied von
  rund 9 bis 12 Punkten, bei jeder zweiten reichen rund 4 bis 6. Die Streuung dafür ist angenommen (30 bis 40 Punkte je Entscheidung).
- **Aufwand:** rund 10 Runner-Stunden für die Partien (30 Sekunden je Partie), rund 37 für KataGo (höchstens 19 200 Urteile zu 7 Sekunden), unter 1 für Suche und Rollouts. Zusammen rund 48, auf 20 Jobs etwa
  drei Stunden.

## 8. Gültigkeit

Der Lauf ist gültig oder ungültig. Ungültig heißt „KEIN URTEIL“ mit Grund und ohne Ergebniszahlen, und der Lauf wird rot. Er ist ungültig, wenn

1. eine Prüfsumme nicht stimmt: `index.html`, KataGo, Netz oder Konfiguration,
2. eine Partie fehlt, doppelt ist oder nicht die Bedingungen aus §3 hat,
3. eine ausgefallene Entscheidung nicht mit Grund genannt ist oder Farben und Zeitpunkte nicht zu §3 passen,
4. die sechs Teile an irgendeinem Brett nicht genau `evaluateBoard` ergeben oder der Farbtausch an 100 gelosten Entscheidungen nicht stimmt (Zugpaar-Diagnose §6 Nr. 5 und 6),
5. an 100 gelosten Entscheidungen eine zweite, getrennt geschriebene Zählung der angrenzenden Ketten eine andere Zugart ergibt,
6. die unveränderte Engine in einem eigenen Prozess an 100 gelosten Stellungen nicht dieselbe Wurzelliste liefert oder wiederholte Rollouts andere Werte ergeben,
7. KataGo mehr als 5 % der Urteile ablehnt, eine Antwort nicht zu ihrer Anfrage passt oder 20 wiederholte Urteile im Mittel um mehr als 1 Punkt abweichen,
8. die vier Beiträge aus Frage 3 zusammen nicht auf 10⁻¹² D₂₀₀ ergeben oder ein Wert nicht endlich ist.

**Die Tests müssen rot werden**, wenn man dem Werkzeug diese Fehler einbaut:

- **Rechnung:** eigene und gegnerische Freiheiten vertauscht; Teil nach statt vor dem tanh abgezogen; Vorzeichen von D umgekehrt; Zeitpunkte vertauscht oder nach Fallzahl gewichtet; Bootstrap über
  Entscheidungen statt über Gruppen.
- **Zugarten:** Ketten nach dem Zug gezählt; Diagonale als Verbindung gezählt; Steine statt Ketten gezählt; Paare aus zwei Verbindungszügen in V; V⁺ und V⁻ vertauscht; ein Beitrag durch die Paare seiner Art
  statt durch alle geteilt.
- **Lesarten:** Frage 2 oder 3 beurteilt, obwohl Frage 1 nicht zutrifft; 95 statt 97,5 %; ein Pflichtzusatz fehlt; ein nicht geprüfter Beitrag als geprüft behandelt; ein verletztes Sicherheitskriterium
  übergangen; Ergebniszahlen trotz ungültigem Lauf.

## 9. Was ein Ergebnis nicht aussagt

- **Keine Spielstärke.** Ob eine geänderte Zählung im Spiel hilft, zeigt nur ein eigener Vergleich mit Partien.
- **Nur Zeitpunkt 200, nicht „das Endspiel“.** Spätere Stellungen sind nicht dabei.
- **Nur Züge aus der Wurzelliste** und nur die Rollouts nach dem Zug, nicht die Baumsuche.
- **KataGo ist der Maßstab, keine Wahrheit.** Bei kleinen Unterschieden streut es am stärksten.
- **Frage 3 zeigt, wo die Wirkung sitzt, nicht warum.** Verbindungszüge können sich auch in anderem unterscheiden, etwa in ihrer Lage auf dem Brett.

## 10. Vorab bekannt

- **Alle Zahlen aus §1** und die übrigen Ergebnisse der Zugpaar-Diagnose, auch D nach Herkunft in C3: Selbstspiel +0,9, GNU Go −3,9, Fuego +1,1.
- **Frage 2 grob überschlagen:** Aus den Zahlen in §1 ergibt sich für die alten Daten in C3 ein Unterschied von +5,7 mit einem halben Intervall von rund 3,7. Das ist kein Beleg, weil Zeitpunkt 200 nachträglich
  ausgesucht ist.
- **Nicht angesehen:** Zugarten, Häufigkeit von Verbindungszügen und jede Trefferquote dazu.
- **Claudes Erwartung, damit man sie hinterher prüfen kann:** Frage 1 trifft zu, aber mit weniger als 4,2. Bei Frage 3 dürften lose Steine mindestens so viel beitragen wie Verbindungen, weil ihr Vorteil aus §2
  größer ist. Das ist nur aus dem Code gefolgert.

## 11. Ablauf und Freigaben

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Diese Vorabfestlegung, Review durch Hazeberry | offen |
| 2 | Werkzeug, Workflow und Tests als eigener PR, nur künstliche Daten | kein Go |
| 3 | Messlauf in GitHub Actions, einmal, ohne Zwischenauswertung und ohne Nachlegen | kein Go |
| 4 | Ergebnis als Nachtrag, Rohdaten unter `docs/daten/eigene-freiheiten/` | – |

## 12. Offene Punkte für Hazeberry

1. **Umfang:** 1 200 Partien wie in §7? Mit 800 wären es rund 32 Runner-Stunden. Ein Effekt von 2 Punkten würde dann in 80 statt 93 % erkannt. **Vorschlag:** 1 200.
2. **Die symmetrische Zählung mitrechnen?** „Jeder freie Punkt je Farbe nur einmal“ ließe sich an denselben Rollouts ohne neue KataGo-Urteile auswerten, nur beschreibend. **Vorschlag:** ja. Einen Nachweis
   ersetzt das nicht, den müssten ohnehin neue Partien bringen.
3. **Verbindungspaare vorher auszählen?** An den 146 alten Entscheidungen bei Zug 200, nur die Häufigkeit, ohne eine Trefferquote. Dann wüssten wir vor der Umsetzung, ob Frage 3 mit diesem Umfang überhaupt
   beantwortbar ist. Das wäre eine Archivrechnung in GitHub Actions und bräuchte ein eigenes Go. **Vorschlag:** ja, vor Schritt 2.
