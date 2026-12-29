<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Messlatte für die Stellungsbewertung (Vorabfestlegung)

**Stand: 24.12.2026. Status: festgelegt (§11). Werkzeug in Nachtrag 2, Dosis, Teiler und Nullpunkte in Nachtrag 3,
Ergebnis der Prüfung 1 (A und C2) in Nachtrag 4, der Prüfung 2 (B, C1 und C3) in Nachtrag 5. Keiner der drei Kandidaten erfüllte sämtliche
vorab festgelegten Anforderungen für einen Einsatzort.**

Auftrag von Hazeberry am 24.12.2026: die Bewertungsqualität selbst wieder ins Zentrum stellen. Seine Vorgaben: drei getrennte Fragen A, B und C, Auswahl und
Prüfung nach ganzen Partiepaaren trennen, auch die Intervalle darüber rechnen, nach Spielphase, Gegner und KI-Farbe aufschlüsseln, Einschränkungen
dokumentieren.

Hazeberry liest dieses Doc vor dem Merge. Der Merge ist **kein** Go für ein Werkzeug, eine Archivrechnung oder einen KataGo-Lauf (§9). Am Spiel ändert sich
nichts.

## 1. Worum es geht

`evaluateBoard` bestimmt Q und damit die Aufgabe, und es wirkt in der Suche auf die Zugwahl. Eine Stellung aus der Partie bewertet es dabei fast nie:

1. Jede Simulation folgt zuerst dem Suchbaum bis zu einem neuen Knoten, dem **Blatt**. An fünf Stellungen einer Partie lag es bei 120 Simulationen 1 bis 8
   Halbzüge unter der Wurzel.
2. Vom Blatt aus spielt sie bis zu 24 schnell gewählte Halbzüge, den **Rollout**. In der Untersuchung der Fehlaufgaben endeten alle 9 756 960 gezählten
   Simulationen so (`docs/daten/aufgabe-q-ursache/haupt-lauf2/`).
3. Erst die **Endstellung** danach wird bewertet und mit tanh(Wert / 200) auf den Bereich von −1 bis +1 gebracht.
4. Q ist das Mittel dieser Werte über die Besuche des gewählten Kinds.

Ein Bewerter kann deshalb an Partiestellungen gut sein und an seinem Einsatzort versagen. Teil C prüft ihn dort.

**Hypothese:** Ein besserer Bewerter führt zu weniger Fehlaufgaben und zu stärkerem Spiel. Dafür spricht `deathTransfer` mit 65,2 % von 210 Partien
(`DOKU.md`). Dagegen spricht `raumGewicht` mit `raumZug`: Das Maß dahinter hatte sich auf getrennten Daten bestätigt, im Spiel brachte es 45,3 % von 360
Partien (p = 0,073, `docs/laufkampf.md` §8).

Die Messlatte vergleicht Bewerter an festen Stellungen, bevor jemand Partien spielt. Sie ersetzt keine Spielmessung.

## 2. Die Fragen

| Teil | Frage | Wo der Bewerter rechnet | Maßstab |
|---|---|---|---|
| **A** | Erkennt er, welche Seite vorn liegt? | direkt auf der Partiestellung | Sieger der Partie, dazu KataGo |
| **B** | Erkennt er, welcher von zwei Zugkandidaten besser ist? | direkt nach dem Zug | KataGo |
| **C1** | Erkennt er auch auf einer Rollout-Endstellung, wer dort vorn liegt? | direkt auf der Endstellung, zum Vergleich auf Ausgangsstellung und Blatt | KataGo an derselben Stellung |
| **C2** | Was bleibt von A übrig, wenn er so wirkt wie in Q? | Mittel über die Besuche des gewählten Kinds | wie A |
| **C3** | Was bleibt von B nach Rollouts übrig? | Mittel über 64 Rollouts je Kandidat | wie B |

C1 ist Hazeberrys dritte Frage im Wortlaut. C2 und C3 kommen dazu, weil die Engine nie eine einzelne Endstellung nutzt, sondern das Mittel vieler.

## 3. Die Bewerter

Alle am selben Stand, `main` `910135b3e7acdc0dfc7849c7929c75c5f6f1601a`.

| Bewerter | Rechnung | Rolle |
|---|---|---|
| **heute** | `evaluateBoard` | Bezug |
| **Zählvorschau** | `zaehlVorschau(brett, 0).mitSchaetzung.stand` | Kandidat |
| **Gebiet** | `gebietBilanz(brett)`, Zonen nach Bouzy | Kandidat |
| **Mischung** | `evaluateBoard` + g · Gebiet, also der vorhandene Schalter `gebietGewicht` | Kandidat, Dosis g aus der Auswahl |
| **ohne Übertragung** | `evaluateBoard` mit `deathTransfer` 0 | Kontrolle mit bekanntem Ausgang (§6) |
| **Startgewicht** | Prior der Wurzelkinder, also die heutige Zugbewertung | Vergleichszeile in B und C3, ohne Urteil |

- **Dosis der Mischung:** g aus {2, 5, 10, 20, 40}. Es gilt die mit der höchsten AUC in A (§5) auf dem Auswahlteil des Selbstspiels, bei Gleichstand die
  kleinere.
- **Teiler für C2 und C3:** Zählvorschau und Gebiet zählen Punkte, `evaluateBoard` nicht. Die drei Kandidaten bekommen deshalb je einen festen Teiler statt 200.
  Er wird so gewählt, dass der mittlere Betrag des tanh-Werts über alle Endstellungen der Auswahl so groß ist wie heute. Der Maßstab geht in diese Wahl nicht ein.
- **Nicht dabei ist `captureCap`.** Seine Wirkung im Spiel ist schon gemessen (1 440 Partien, `docs/aufgabe-deckel.md`), und er ändert vor allem die Höhe von Q.
  Die sieht dieses Maß nicht (§8).

## 4. Material

### Zwei Quellen

| | Selbstspiel | Archiv gegen fremde Gegner |
|---|---|---|
| Partien | 3 500, Seeds 29800000 bis 29803499, KI-Stand `67744ad1` | 960, je 480 gegen GNU Go und Fuego, KI-Stand `e40d82eb` |
| Stellungen für A und C2 | 17 500: nach 120, 160, 200, 240 und 280 Halbzügen, bei ungeraden Seeds einen Halbzug später | 4 800: nach 80, 100, 120, 160 und 200 Halbzügen |
| Am Zug | in 1 750 Partien Schwarz, in 1 750 Weiß | immer Schwarz |
| Maßstab | Sieger nach GNU Go Stufe 1 (`final_score`, Komi 7,5) | KataGo mit 64 Besuchen aus Stufe A |

In den Selbstspielpartien war die Aufgabe unterdrückt, alle sind zu Ende gespielt. GNU Gos Urteil liegt für 2 137 davon vor. Die übrigen 1 363 wertet GNU Go in
Actions nach, rund 0,3 Sekunden je Partie.

### Warum die 4 800 KataGo-Stellungen allein nicht reichen

- **Sie sind voneinander abhängig**, fünf je Partie. Dazu kommen gleiche Stellungen in verschiedenen Partien.
- **Die KI liegt fast immer hinten:** in 4 243 von 4 800 Stellungen (88,4 %), gegen GNU Go in 93,4 %. Wer ohne Blick aufs Brett „die KI liegt hinten“ sagt, hat
  in 88 % recht.
- **Immer ist Schwarz am Zug.** Spielt die KI Schwarz, ist sie am Zug, spielt sie Weiß, ist es der Gegner. Eine Wirkung der KI-Farbe lässt sich dort nicht von
  der des Zugrechts trennen.
- **Sie enden bei Halbzug 200.** Von den 251 Fehlaufgaben im Selbstspiel fielen 180 danach.

**Deshalb ist in A und C2 der Sieger der Selbstspielpartien der erste Maßstab.** Dort gewannen beide Farben fast gleich oft (Schwarz 1 740, Weiß 1 760, nach der
Zählung des Harness), beide sind am Zug, und der Maßstab ist ein Partieausgang statt der Einschätzung eines Programms. KataGo an den Archivstellungen ist der
zweite.

### Einheiten: Gruppen aus ganzen Partiepaaren

Partiepaare allein trennen nicht sauber, weil gleiche Stellungen in verschiedenen Paaren vorkommen. Deshalb wird gruppiert; als gleich gilt eine Stellung auch
gedreht oder gespiegelt.

- **Archiv:** Block b sind die Partien 2b−1 (KI Weiß) und 2b (KI Schwarz) gegen beide Gegner, also zwei Paare mit 20 Stellungen. Blöcke mit einer gemeinsamen
  Stellung bilden eine Gruppe. Aus 240 Blöcken werden 215 Gruppen, die größte hat fünf Blöcke.
- **Selbstspiel:** Partien mit gleicher Stellung nach 80 Halbzügen bilden eine Gruppe. Aus 3 500 Partien werden 2 503 Gruppen, die größte hat 60 Partien. Unter
  den benutzten Stellungen ab Halbzug 120 gibt es nur noch ein gleiches Paar, deshalb beginnt A im Selbstspiel erst dort.
- **Es bleibt ein Rest:** Bei Halbzug 80 haben 22 von 960 Archivstellungen in einer anderen Gruppe ein Gegenstück mit mindestens 80 % gleichen Steinen, ab 120
  keine mehr.

### Auswahl und Prüfung

| | Auswahl | Prüfung |
|---|---:|---:|
| Selbstspiel: Gruppen / Partien | 735 / 1 000 | 1 768 / 2 500 |
| Archiv: Gruppen / Blöcke / Stellungen | 69 / 81 / 1 620 | 146 / 159 / 3 180 |

- **Regel:** Die Gruppen werden nach SHA-256 sortiert, im Selbstspiel von `bewertung/selbstspiel/<kleinster Seed>`, im Archiv von
  `bewertung/gruppe/<kleinste Blocknummer>`. In dieser Reihenfolge füllen sie die Auswahl, bis sie mindestens 1 000 Partien oder 80 Blöcke hat. Der Rest ist die
  Prüfung.
- **Vorweg in die Auswahl** kommen die Gruppen der 24 Blöcke aus Stufe B (`docs/katago-zugdiagnose-vorabfestlegung.md` §2). An ihnen wurde die Gebietsbewertung
  schon untersucht.
- **Die Auswahl** legt Dosis, Teiler und Nullpunkte (§5) fest. Später dürfen dort neue Bewerter entwickelt werden.
- **Die Prüfung** wird für diese Kandidaten einmal gerechnet. Ein Bewerter, der erst nach dem Ergebnis entsteht, braucht neue Prüfpartien.

## 5. Was gemessen wird

### Die Maße

**AUC in A, C1 und C2.** Verglichen werden zwei Stellungen derselben Schicht: In der einen liegt nach dem Maßstab Schwarz vorn, in der anderen Weiß. Das Paar
ist richtig geordnet, wenn der Bewerter der ersten den höheren Wert gibt, aus Sicht von Schwarz. Gleichstand zählt halb. Der Anteil richtig geordneter Paare ist
die AUC, die Fläche unter der ROC-Kurve (Mann-Whitney), hier geschichtet und mit gleichem Gewicht für jedes Paar. 50 % ist geraten. Einheit, Nullpunkt und Komi
des Bewerters spielen keine Rolle.

Eine AUC von 70 % heißt nicht, dass der Bewerter in 70 % der Stellungen die richtige Seite vorn sieht. Das zählt erst die nächste Quote.

**Vorzeichen-Trefferquote in A und C2, nur beschreibend.** In wie vielen einzelnen Stellungen sieht der Bewerter die richtige Seite vorn? Dafür braucht er einen
Nullpunkt, ab dem „Schwarz vorn“ gilt.

- **Kalibrierung:** Der Nullpunkt kommt ausschließlich aus der Auswahl. Er liegt so, dass der Bewerter dort genauso oft Schwarz vorn sieht wie der Maßstab:
  Sieht der Maßstab in n Stellungen Schwarz vorn, ist er die Mitte zwischen dem n-ten und dem (n+1)-ten Wert der absteigend sortierten Liste.
- **Einen eigenen Nullpunkt** gibt es je Bewerter und Teil, im Selbstspiel je Zeitpunkt und Seite am Zug (aus 513 oder 487 Stellungen), im Archiv nur je
  Zeitpunkt (aus 324 Stellungen). Gegner und KI-Farbe bleiben außen vor, sonst lernte er „die KI liegt hinten“.
- **In der Prüfung** bleibt er fest. Ein Wert genau auf dem Nullpunkt zählt halb. Das 95-%-Intervall läuft über die Gruppen. Kein Urteil hängt daran.
- **Aussagekräftig** ist die Quote vor allem im Selbstspiel. Im Archiv träfe schon „die KI liegt hinten“ 88 %, dort taugt sie nur zum Vergleich der Bewerter.

**Paar-Trefferquote in B und C3.** Von zwei Zugkandidaten derselben Entscheidung ist einer nach KataGo besser. Gezählt wird je Entscheidung der Anteil richtig
geordneter Paare, Gleichstand halb, dann das Mittel über alle Entscheidungen mit mindestens einem Paar. Auch hier ist 50 % geraten.

### Die Teile

**A, Lage auf dem Brett.**

- Selbstspiel: Schicht ist Zeitpunkt × Seite am Zug (10). Ein Paar sind eine Partie, die Schwarz gewann, und eine, die Weiß gewann.
- Archiv: Schicht ist Zeitpunkt × Gegner × KI-Farbe (20). Ein Paar sind eine Stellung, in der KataGo Schwarz vorn sieht, und eine mit Weiß vorn. „Die KI liegt
  hinten“ kommt so auf eine AUC von genau 50 %.

**B, Zugpaar auf dem Brett.** 636 Entscheidungen der KI aus der Prüfung, je zur Hälfte aus Archiv und Selbstspiel, mit beiden Farben am Zug.

- Kandidaten sind 8 der bis zu 16 Wurzelkinder der heutigen Engine, gelost ohne Rücksicht auf Rang und Startgewicht.
- KataGo bewertet die Stellung nach jedem Kandidaten mit 64 Besuchen. Ein Paar sind zwei Kandidaten derselben Entscheidung, zwischen denen es mindestens
  2 Punkte Unterschied sieht. Das liegt über seiner mittleren Streuung: In Stufe A wich die Differenz zweier Stellungen bei Wiederholung im Mittel um 0,1 bis
  0,2 Punkte ab, höchstens um 4,1. In der Zeitprobe davor, mit nur vier Partien, waren es im Mittel 0,9.

**Suche für C1 und C2.** Die Engine sucht für die Seite am Zug mit 120 festen Simulationen, mit der Vorgeschichte der Partie und festem Zufall, ohne
übernommenen Baum. Das Werkzeug speichert zu jeder Simulation das Wurzelkind, das Blatt und die Endstellung, samt Zügen und Gefangenen. Bewertet wird erst nach
der Suche, sie bleibt also unverändert.

**C1, Endstellung selbst.** 1 916 Stellungen aus der Prüfung, zu denselben Zeitpunkten wie in A: 1 280 aus dem Selbstspiel, eine je Gruppe, und 636 aus dem
Archiv, eine je Partie. Aus den 120 Simulationen jeder Suche wird eine gelost. KataGo bewertet drei Stellungen mit je 64 Besuchen, alle als reine Stellung mit
der Seite am Zug, ohne Ko-Verbot:

| Punkt | Stellung | Seit dem vorigen Punkt gespielt |
|---|---|---|
| **Ausgang** | Partiestellung, die Wurzel der Suche | – |
| **Blatt** | unmittelbar vor dem Rollout | nur Züge der Baumsuche |
| **Ende** | nach dem Rollout | nur Züge des Rollouts, höchstens 24 |

- **Geurteilt wird nur am Ende.** Schichten wie in A, Paare nach KataGos Urteil an derselben Stellung.
- **Zum Vergleich** steht die AUC jedes Bewerters an allen drei Punkten nebeneinander. So ist zu sehen, ob sie schon in der Baumsuche abfällt oder erst im
  Rollout. Sie hängt aber auch davon ab, wie klar die Stellungen an einem Punkt entschieden sind. Sauber ist nur der Vergleich zweier Bewerter am selben Punkt.
- **Für beide Schritte getrennt** nennt der Bericht, wie oft KataGo die führende Seite wechseln sieht und um wie viele Punkte sich der Vorsprung ändert, im
  Mittel aus Sicht der suchenden Seite und im Betrag. Daneben steht, wie oft die Seite schon zwischen 64 und 512 Besuchen derselben Stellung wechselt
  (§7 Nr. 10). Was Baumsuche oder Rollout schon verändert haben, kann kein Bewerter dahinter zurückholen.
- **Nebenbei** zeigt die AUC am Ausgang, wie A mit KataGo als Maßstab im Selbstspiel ausfällt, mit beiden Seiten am Zug und auch nach Halbzug 200.

**C2, Lage wie in Q.** Stellungen, Schichten und Maßstäbe wie in A. Der Wert ist das Mittel von tanh(Wert / Teiler) über die Simulationen des gewählten Kinds.
Beim heutigen Bewerter ist das genau Q. Baumsuche und Rollout wirken hier zusammen, wie im Spiel.

**C3, Zugpaar nach Rollouts.** Entscheidungen, Kandidaten und Paare wie in B. Nach jedem Kandidaten laufen 64 Rollouts mit der Funktion der Engine, und alle
Bewerter bekommen dieselben Endstellungen. Der Wert ist wieder das Mittel der tanh-Werte.

- **Warum nicht die echte Suche:** Dort bekommen Züge weniger Besuche, die der heutige Bewerter schlecht findet. Er würde an einer Stichprobe gemessen, die er
  selbst gesteuert hat.
- Daneben steht ohne Urteil dasselbe mit den ersten 8 Rollouts. So viele entfallen bei 120 Simulationen im Mittel auf einen der 16 Kandidaten.

**Zuteilung der 636 Entscheidungen für B und C3.** T = (80, 120, 160, 200). Ist Weiß am Zug, liegt die Stellung einen Halbzug später.

- Archiv: Prüfblöcke aufsteigend, i = 0 bis 158. Je Block eine Partie gegen GNU Go mit T[⌊i/2⌋ mod 4] und eine gegen Fuego mit T[(⌊i/2⌋ + 2) mod 4]. Bei geradem i
  spielt die KI gegen GNU Go Weiß und gegen Fuego Schwarz, sonst umgekehrt.
- Selbstspiel: Prüfgruppen nach SHA-256 von `bewertung/paar/<kleinster Seed>` sortiert, die ersten 318, je die Partie mit dem kleinsten Seed, i = 0 bis 317.
  Zeitpunkt T[i mod 4], Weiß am Zug bei ungeradem ⌊i/4⌋.

**Zuteilung der 1 916 Stellungen für C1.** Die fünf Zeitpunkte aus §4 haben je Quelle die Nummern 0 bis 4.

- Selbstspiel: Prüfgruppen nach SHA-256 von `bewertung/lage/<kleinster Seed>` sortiert, die ersten 1 280, je die Partie mit dem kleinsten Seed, i = 0 bis 1 279.
  Zeitpunkt Nummer i mod 5.
- Archiv: Prüfblöcke aufsteigend, i = 0 bis 158, darin die Partien GNU Go 2b−1, GNU Go 2b, Fuego 2b−1 und Fuego 2b als j = 0 bis 3. Zeitpunkt Nummer
  (i + j) mod 5.

Alles Geloste hängt nur von SHA-256 über feste Zeichenketten ab, die das Werkzeug nennt.

**Intervalle.** 10 000 Bootstrap-Ziehungen über ganze Gruppen, Selbstspiel und Archiv getrennt gezogen, für alle Bewerter dieselben Ziehungen. Grenzen sind die
interpolierten Quantile der Differenz zum heutigen Bewerter.

## 6. Urteil

Verglichen wird immer mit dem heutigen Bewerter. Hauptmaß ist in A, C1 und C2 die AUC im Selbstspiel, in C1 an der Endstellung. In B und C3 ist es die
Paar-Trefferquote über alle 636 Entscheidungen. Die Breite der Intervalle steht unten beim Einsatzort.

| Urteil je Kandidat und Teil | Bedingung im Hauptmaß |
|---|---|
| **bestanden** | Untergrenze über 0 **und** mindestens 2 Prozentpunkte besser als heute |
| **schlechter** | Obergrenze unter 0 |
| **nicht bestanden** | alles andere; das heißt nicht „wirkungslos“ |

- **Zweiter Maßstab in A und C2:** Liegt das 95-%-Intervall an den KataGo-Stellungen ganz unter 0, lautet das Urteil **„widersprüchlich“** statt „bestanden“.
- **Aufschlüsselung** mit 95-%-Intervallen, beschreibend: nach Zeitpunkt, Gegner oder Herkunft, KI-Farbe und Seite am Zug. Liegt eine Untergruppe ganz unter 0,
  bekommt das Urteil den Zusatz **„gemischt“**.
- **Jeder Kandidat steht mit allen fünf Teilen in einer Zeile.** So ist sofort zu sehen, ob einer nur auf Partiestellungen gut ist.

**Was daraus folgen kann.** Jede Folge braucht eine eigene Vorabfestlegung und ein eigenes Go.

| Einsatzort | Voraussetzung | Vergleiche | Intervall | Nächster Schritt |
|---|---|---:|---:|---|
| Aufgabeprüfung direkt auf dem Brett, wie `resignVorschau` | A bestanden | 3 | 98,33 % | Regel mit Schwelle festlegen |
| Zugbewertung an der Wurzel, wie `gebietZug` | B bestanden | 3 | 98,33 % | prüfen, ob er dem Startgewicht etwas hinzufügt |
| anstelle von `evaluateBoard` am Ende der Rollouts | C2 oder C3 bestanden, kein C-Teil „schlechter“ oder „widersprüchlich“ | 6 | 99,17 % | Spielmessung, auch mit mehr als 120 Simulationen |

Mehr als 120 deshalb: In Pilotpartien gegen GNU Go (neun Vorgabesteine, ab Zug 101, 15 Partien je Arm) war der gespielte Zug bei 120 Simulationen in 75,0 und
82,9 % der Fälle ohnehin die Spitze der Wurzelliste (`docs/muster-endspiel-spiel.md`). Ein besserer Bewerter am Rollout-Ende könnte dort nur wenige Züge ändern.

**Mehrfachtests.** Jeder Einsatzort ist eine eigene Frage und für sich abgesichert, nach Bonferroni über alle Vergleiche, die ihn freigeben können.

- **„C2 oder C3“** gibt jedem der drei Kandidaten zwei Chancen. Mit 98,33 % wie in A und B bestünde dort mit bis zu 5 % Wahrscheinlichkeit irgendein Kandidat
  ohne echten Vorteil. Mit 99,17 % sind es höchstens 2,5 %, so viel wie in A und B. Die Intervalle in C2 und C3 werden dadurch 10 % breiter.
- **C1** kann nur ausschließen, nicht freigeben. Dort gelten 98,33 %.
- **Über die drei Einsatzorte zusammen** wird nicht korrigiert. Dass irgendwo ein Kandidat ohne echten Vorteil besteht, ist also bis zu 7,5 % wahrscheinlich.
- **Nicht abgesichert** sind die Aufschlüsselung und der Zusatz „gemischt“. Bei so vielen Untergruppen liegt leicht auch durch Zufall eine ganz unter 0.
- **Auch abgesichert ist „bestanden“ nur eine Auswahl** für den nächsten Schritt. Ob das Spiel besser wird, zeigt erst eine Spielmessung.

**Kontrolle mit bekanntem Ausgang.** Im Spiel war `deathTransfer` 1 dem Wert 0 klar überlegen. In C3 sollte der heutige Bewerter deshalb besser abschneiden als
der ohne Übertragung (95-%-Intervall).

| Ergebnis in C3 | Bedeutung |
|---|---|
| heute klar besser | Das Maß erkennt eine Änderung, die im Spiel geholfen hat. |
| nicht zu unterscheiden | „Nicht bestanden“ in C3 sagt dann auch über die Kandidaten nichts aus. |
| ohne Übertragung klar besser | C3 widerspricht der Spielmessung. Aus C3 folgt kein Vorschlag. |

**Erwartete Genauigkeit**, grob an künstlichen Zahlen geschätzt, als halbe Intervallbreite: in A und C2 rund 2 Prozentpunkte im Selbstspiel und 3 bis 5 an den
KataGo-Stellungen, in C1 rund 3 und an seinem Archivteil 5 bis 6, in B rund 2 und in C3 2 bis 3.

## 7. Gültigkeit

Ein Teil ist gültig oder ungültig. Ungültig heißt „KEIN URTEIL“ mit Grund und **ohne Ergebniszahlen**, und der Lauf wird rot.

**Alle Teile des Laufs** sind ungültig, wenn

1. eine Prüfsumme nicht stimmt (Tabelle unten),
2. Partien, KataGo-Urteile oder die Zahlen zur Aufteilung aus §4 nicht genau wiederkommen,
3. eine Partie sich nicht regelgerecht nachspielen lässt, oder das Endbrett (Selbstspiel) oder die Gefangenen (Archiv) abweichen,
4. ein Urteil von GNU Go fehlt oder eines von 100 nachgerechneten Archivurteilen abweicht,
5. die Suche mit Werkzeug an 200 Stellungen einen anderen Zug oder ein anderes Q liefert als die unveränderte Engine in einem eigenen Prozess, oder das aus den
   Endstellungen gerechnete Q irgendwo um mehr als 10⁻¹² vom Q der Suche abweicht,
6. ein Bewerter keinen endlichen Wert liefert oder ein Farbtausch an 200 Stellungen nicht genau das Negative ergibt.

**Nur der betroffene Teil** ist ungültig, wenn

7. mehr als 5 % seiner Stellungen oder Entscheidungen ohne Wert bleiben, etwa weil die Engine dort nicht sucht. Sie fehlen dann bei allen Bewertern, und ihre
   Zahl steht im Bericht,
8. in B und C3 weniger als 400 Entscheidungen ein Paar haben,
9. in C1 sich ein Blatt nicht mit den Baumzügen aus der Ausgangsstellung nachspielen lässt oder eine Endstellung nicht mit höchstens 24 Rollout-Zügen aus ihrem
   Blatt, jeweils mit gleichem Brett und gleichen Gefangenen,
10. in C1 KataGo an 128 gelosten Endstellungen mit 512 Besuchen in weniger als 90 % der Fälle dieselbe Seite vorn sieht wie mit 64. Solche Stellungen kommen in
    echten Partien kaum vor, und wie verlässlich KataGo dort urteilt, ist nicht belegt.

| Datei | SHA-256 |
|---|---|
| `index.html` am Stand aus §3 | `a54ab5ce37b3520211a1b5e48f8ee314ad608cdc6c6b6fbece93c0b00e538c38` |
| `docs/daten/aufgabe-rohflaeche/haupt-lauf2/partien.jsonl.gz` | `dc5ab00f65c114796d5455e7f14a06722c269aa8cffc092b0e42a112a292cca1` |
| `docs/daten/muster-ohne-vorgabe/lauf1/g-D.jsonl.gz` | `07513291511199d98b2574496c9ace176321cc5ff928b69545dcad8b4b19157b` |
| `docs/daten/muster-ohne-vorgabe/lauf1/f-D.jsonl.gz` | `aa988bd338b792b805c8998439e2c204e60541a6557f1b1dad1b63ba214d44df` |
| `docs/daten/katago-gebiet/lauf1/rohdaten.tar` | `c1e280b4117a5ba8829d3503c6bc6109ca62f6db72d7b5db56b8df680f04fdcb` |
| KataGo 1.18.1 Eigen AVX2 | `05c3450274bb8008e57e3011a7c80eb6e370ea395d29ab49c400bda9473766b1` |
| Netz `kata1-b18c384nbt-s9996604416-d4316597426` | `9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d` |
| `auswertung/k3-katago.cfg` | `9c7c925bec4314408ec924527a0554bea30509f1753a12c043542ce7cfb37b22` |

**Die Tests müssen rot werden**, wenn man dem Werkzeug diese Fehler einbaut: Vorzeichen oder Farbe eines Bewerters vertauscht; Paare über Schichtgrenzen;
Bootstrap über Stellungen statt über Gruppen; eine Prüfpartie in der Auswahl oder in einem Nullpunkt; in C1 ein Blatt aus einer anderen Simulation als die
Endstellung; in C2 Endstellungen eines anderen Wurzelkinds; Gefangene vom Stand vor dem Rollout; ein KataGo-Urteil von einer anderen Stellung; 98,33 % statt
99,17 % in C2 oder C3. Ein künstlicher Bewerter, der nur die KI-Farbe kennt, muss in A am Archiv eine AUC von genau 50 % erreichen.

## 8. Was ein Ergebnis nicht aussagt

- **Keine Spielstärke.** Eine höhere AUC oder Paar-Trefferquote heißt nicht automatisch bessere Züge, siehe `raumGewicht` in §1. Das zeigt nur eine
  Spielmessung.
- **Keine Schwelle.** Das Urteil prüft nur die Reihenfolge. Die Vorzeichen-Trefferquote zeigt, wie weit ein Nullpunkt je Zeitpunkt trägt. Die Schwelle einer
  Aufgaberegel braucht trotzdem eine eigene Festlegung.
- **Der Sieger ist nicht dasselbe wie „liegt gerade vorn“.** Spätere Fehler beider Seiten verrauschen diesen Maßstab und drücken AUC und Vorzeichen-Trefferquote
  aller Bewerter.
- **In den 4 800 KataGo-Stellungen fehlt Weiß am Zug ganz**, und die KI-Farbe ist dort fest an das Zugrecht gebunden. Weiß am Zug kommt nur aus dem Selbstspiel
  und den 636 Entscheidungen.
- **B und C3 haben nur KataGo als Maßstab.** Einen Partieausgang je Zug gibt es nicht. KataGo ist stark, aber keine Wahrheit.
- **Der heutige Bewerter hat das Material mit erzeugt.** Die KI hat mit ihm gespielt, und die Suchbäume in C1 und C2 folgen ihm. Mit einem anderen Bewerter ginge
  die Suche andere Wege. Das dürfte eher ihn begünstigen als die Kandidaten; gemessen ist es nicht.
- **Nur Züge aus der Wurzelliste.** Bei der historischen KI fehlte KataGos Vorschlag dort in 337 von 480 Entscheidungen
  (`docs/katago-zugdiagnose-vorabfestlegung.md` §9).
- **In C3 beginnen die Rollouts direkt nach dem Kandidaten**, in der Suche erst am Blatt, oft einige Züge tiefer.
- **120 Simulationen und keine Menschen.** Auf dem A17 waren es rund 2 600 Simulationen je Zug (`docs/skalierung-heute-vorabfestlegung.md` §16). Die
  Archivpartien stammen von einem älteren Stand der KI.
- **Rechenzeit gehört nicht zum Urteil.** An drei einzelnen Stellungen im Container brauchte `evaluateBoard` 0,004 ms, das Gebiet 0,1 ms und die Zählvorschau 0,1
  bis 0,5 ms. Eine ganze Simulation dauerte dort rund 1 ms. Bei festem Zeitbudget könnte die Zählvorschau also bis zu einem Drittel der Simulationen kosten.

## 9. Ablauf, Aufwand und Freigaben

Gerechnet wird nur in GitHub Actions. Jeder Schritt braucht ein eigenes Go, und keiner gibt den nächsten frei.

| Schritt | Inhalt | Aufwand, geschätzt |
|---|---|---|
| 1 | Werkzeug, Workflow und Tests als PR. Die Tests nutzen nur künstliche Stellungen und Partien der Auswahl | – |
| 2 | **Auswahl:** Dosis, Teiler und Nullpunkte. Sie kommen als Nachtrag in dieses Doc, die Nullpunkte als Datei mit Prüfsumme, bevor die Prüfung gerechnet wird | unter 1 Runner-Stunde |
| 3 | **Prüfung 1:** A und C2, ohne neue KataGo-Rechnung | rund 1,5 Runner-Stunden |
| 4 | **Prüfung 2:** B, C1 und C3, mit KataGo | rund 19 Runner-Stunden, auf 20 Jobs gut eine Stunde |

- **Prüfung 2 hängt nicht vom Ergebnis der Prüfung 1 ab.** Die Kandidatenliste ändert sich dazwischen nicht.
- **KataGo-Aufwand:** 5 088 Stellungen nach Kandidaten und für C1 je 1 916 Ausgangsstellungen, Blätter und Endstellungen, zusammen 10 836 mit 64 Besuchen zu je
  5,8 Sekunden, dazu 128 Kontrollen mit 512 Besuchen. Die Zeit je Stellung stammt aus der Zeitprobe von Stufe A (`docs/katago-gebiet-vorabfestlegung.md` §8).
- **Keine Zwischenauswertung, kein Nachlegen.**

## 10. Vorab bekannt

- **Für die Planung gezählt (24.12.2026, lokal):** gleiche und ähnliche Stellungen, Partielängen, Pässe, Seite am Zug, die Sieger der Selbstspielpartien und wie
  oft KataGo welche Seite vorn sieht. Rechenzeit, Farbtausch und die Zahl der Baumzüge sind an Stellungen aus wenigen einzelnen Partien geprüft, ohne Werte
  auszugeben. AUC und Trefferquoten wurden nicht gerechnet.
- **Zählvorschau auf denselben Selbstspielpartien:** An den Aufgabestellungen hätte sie 60 von 251 Fehlaufgaben verhindert
  (`docs/aufgabe-rohflaeche-vorabfestlegung.md` Nachtrag 4). Für sie ist dieses Material also nicht unberührt.
- **`evaluateBoard` gegen den Endstand** nach 200, 240 und 280 Zügen, teils an denselben Archivpartien (`docs/komi-bewusstsein.md` §7): R² 0,33, 0,31 und 0,34
  nach eigener Zählung, aber nur 0,05, 0,12 und 0,28 nach GNU Go. A und C2 benutzen GNU Gos Zählung. Eine hohe AUC ist dort früh in der Partie also nicht
  zu erwarten.
- **`gebietGewicht`** 2, 5 und 10 änderten in Vorversuchen mit je 8 Partien nichts Erkennbares (`docs/gebiet.md` §2).
- **Widerspruch im Bestand:** `DOKU.md` und `docs/falsche-aufgabe.md` nennen die Rollouts als Ursache der Fehlaufgaben. Die Nachrechnung ohne Rollout stützt das
  nicht: Nur 10 von 91 Fehlaufgaben lägen dann über der Schwelle (`docs/aufgabe-q-ursache-vorabfestlegung.md` Nachtrag 5). C1 misst direkt, wie oft der Rollout
  die führende Seite wechselt.

## 11. Entschieden (Hazeberry, 24.12.2026)

1. **Maßstab in A und C2:** zuerst der Sieger der Selbstspielpartien, KataGo als zweiter (Gründe in §4).
2. **Kandidaten:** Zählvorschau, Gebiet und Mischung.
3. **Mindestgröße:** 2 Prozentpunkte. Ohne sie könnte die Mischung schon mit einem belanglosen Vorteil bestehen, weil sie dem heutigen Bewerter sehr ähnlich
   ist.
4. **Umfang der Prüfung 2:** 636 Entscheidungen und 1 916 Stellungen für C1, bestätigt mit rund 16 Runner-Stunden.

Nach seiner Durchsicht vor dem Merge ergänzt:

- **C1 trennt Baumsuche und Rollout.** Das Blatt ist der dritte Punkt. Das sind 1 916 KataGo-Urteile mehr, aus rund 16 werden rund 19 Runner-Stunden.
- **In A und C2** heißt die paarweise Trefferquote jetzt AUC, und die Vorzeichen-Trefferquote kommt beschreibend dazu, kalibriert nur an der Auswahl.
- **„C2 oder C3 bestanden“** ist über sechs Vergleiche abgesichert, mit 99,17-%-Intervallen.

## Nachtrag 1: Verhältnis zur Rohflächen-Messung (24.12.2026)

**Anlass.** Die 3 500 Selbstspielpartien aus §4 stammen aus der Rohflächen-Messung. Deren Vorabfestlegung sagt in §3: „An den neuen Partien wird nichts
ausgewählt, und weitere Grenzen werden nicht gerechnet“ (`docs/aufgabe-rohflaeche-vorabfestlegung.md`). Dieses Doc legt an 1 000 derselben Partien Dosis, Teiler
und Nullpunkte fest, ging auf den Satz aber nicht ein. Aufgefallen ist das erst nach dem Merge von #587, bevor etwas umgesetzt oder gerechnet war.

**Klarstellung von Hazeberry (24.12.2026):**

- Die Messlatte darf die 3 500 Partien gemäß ihrer Vorabfestlegung verwenden.
- §3 der Rohflächen-Messung bleibt für die dort untersuchten Aufgaberegeln uneingeschränkt gültig.
- Die Auswahl von Dosis, Teilern und Nullpunkten für diese eigenständige Bewertungsuntersuchung ist ausdrücklich zulässig.

**Unverändert** bleiben §1 bis §11 dieses Docs und die Vorabfestlegung der Rohflächen-Messung. Der Nachtrag ist kein Go für einen Schritt aus §9.

## Nachtrag 2: Werkzeug (24.12.2026)

Schritt 1 aus §9, nach Hazeberrys „Go für Schritt 1 der Messlatte“. §1 bis §11 und Nachtrag 1 bleiben unverändert. Gerechnet ist nichts, und dieser Nachtrag
ist **kein** Go für die Auswahl oder eine Prüfung.

| Datei | Aufgabe |
|---|---|
| `auswertung/bewertung-messlatte/material.js` | Quellen, eigene Go-Regeln, Gruppen, Aufteilung, Zuteilungen, alle Zeichenketten der Lose |
| `…/engine.js` | Werkzeug-Kopie der `index.html` mit fünf Haken, Bewerter, Suche, Rollouts |
| `…/katago.js` | Anfragen an KataGo und Prüfung jeder Antwort |
| `…/statistik.js` | AUC, Trefferquoten, Ziehungen, Festlegungen, Urteil |
| `…/lauf.js`, `…/bericht.js` | Ablauf der Teile, Gültigkeit, Bericht |
| `.github/workflows/bewertung-messlatte.yml` | Stufen `auswahl`, `pruefung1`, `pruefung2`, nur von Hand und nur von `main` |
| `tests/bewertung-messlatte.js`, `tests/bewertung-messlatte-gnugo.js` | Tests |

### Was §1 bis §11 offen lassen

**Umfang je Stufe**

- Auswahl 4 Jobs, Prüfung 1 acht, Prüfung 2 zwanzig.
- GNU Go wertet in der Auswahl 401 Partien nach, in Prüfung 1 sind es 962, zusammen die 1 363 aus §4. Jede der beiden Stufen rechnet dazu 100 Archivurteile
  ihrer eigenen Partien nach (Nr. 4). Eine gescheiterte Sitzung läuft einmal neu.
- Die 200 Stellungen für Nr. 5 und die 200 für Nr. 6 lost jede Stufe unter ihren eigenen Stellungen.

**Gültigkeit**

- Der ganze Lauf ist auch ungültig, wenn Datensätze fehlen, doppelt oder fremd sind, wenn Commit, Stand, Werkzeug-Kopie, Festlegung, KataGo oder Netz eines Jobs
  abweichen oder wenn ein KataGo-Urteil nicht genau zu der Stellung gehört, die der Bericht selbst nachrechnet.
- Lehnt KataGo eine Stellung ab, gilt sie als „ohne Wert“ (Nr. 7).
- Nr. 10 verlangt außerdem, dass mindestens 95 % der 128 Kontrollen vorliegen.

**Rechnung**

- Teiler sind auf vier Nachkommastellen gerundet.
- Sieht KataGo eine Stellung genau bei 0, bildet sie kein Paar.
- Hat eine Ziehung in einer Untergruppe kein Paar, steht dort kein Intervall, und sie kann nicht zu „gemischt“ führen. Passiert das im Hauptmaß oder am zweiten
  Maßstab, gibt es für den Teil KEIN URTEIL.
- In C1 zählen für „gemischt“ auch das Archiv als Ganzes und seine Untergruppen.
- C1 nennt zusätzlich, wie gut KataGo an den 636 Archivstellungen als reine Stellung zu seinem Urteil aus Stufe A passt. Das ist nur beschreibend.

**Ausgabe**

- Die Auswahl schreibt `festlegung.json`. Beide Prüfungen brechen ab, solange sie nicht unter `docs/daten/bewertung-messlatte/` liegt und ihre Prüfsumme nicht in
  diesem Doc steht.
- Prüfung 1 legt die Werte je Stellung ins Repo, Prüfung 2 die Rohdaten, beides nur für gültige Teile. Alle übrigen Rohdaten bleiben 90 Tage als Artefakt
  am Lauf.
- Die Tabelle über alle fünf Teile entsteht, sobald beide Prüfungen vorliegen und keine davon als ganzer Lauf ungültig ist. Ein einzelner ungültiger Teil steht
  dort als KEIN URTEIL.

### Tests

- **Zweite Rechnung:** An künstlichen Daten rechnet der Test die Hauptzahlen aller fünf Teile, ihre Intervalle und die Festlegungen ein zweites Mal mit einfachem,
  eigenem Code. Beide stimmen überein.
- **Einzeln verletzt:** An einem gültigen künstlichen Datensatz wird jeweils eine Bedingung verletzt, in 50 Fällen. Jedes Mal gibt es KEIN URTEIL mit dem
  passenden Grund, nur im betroffenen Teil und ohne Zahlen.
- **Fehler eingebaut:** 31 Fehler sind einzeln in eine Kopie des Werkzeugs eingebaut worden, darunter alle aus der Liste in §7. Jedes Mal wird mindestens ein Test
  rot. Zwei blieben im ersten Durchgang unbemerkt: Gefangene vom Stand vor dem Kandidatenzug und eine Ergebniszahl im Text eines ungültigen Teils. Die Tests
  sind danach ergänzt.
- **Ein Punkt weicht vom Wortlaut in §9 ab.** Dort steht, die Tests nutzen nur künstliche Stellungen und Partien der Auswahl. Ein Test liest aber das ganze
  Archiv, weil erst alle Gruppen zusammen ergeben, welche Partien zur Auswahl gehören. Er zählt, spielt nach und prüft Aufteilung und Zuteilung. Ein Bewerter
  rechnet dort nicht.

## Nachtrag 3: Festlegungen aus der Auswahl (24.12.2026)

Schritt 2 aus §9, nach Hazeberrys „Go für die Stufe auswahl auf main“. Der Lauf ist gültig. Er gibt **keine** Prüfung frei, Schritt 3 und 4 brauchen je ein
eigenes Go.

- **Lauf:** [Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51610843537) auf `6af109c6c1ea69d523214f245df44bf52943a013`, 16:04 bis 16:11 Uhr
  MEZ, vier Jobs mit zusammen rund 23 Runner-Minuten.
- **Umfang:** 6 620 Stellungen. An 31 davon (0,5 %) sucht die Engine nicht, erlaubt sind 5 % (§7 Nr. 7). Sie fehlen bei den Teilern und in C2.
- **Bericht:** `docs/daten/bewertung-messlatte/auswahl-lauf1/bericht.md`

**Dosis der Mischung: g = 5.** Sie hat die höchste AUC in A auf dem Auswahlteil des Selbstspiels.

| Dosis g | 2 | **5** | 10 | 20 | 40 |
|---|---:|---:|---:|---:|---:|
| AUC | 73,845 % | **74,230 %** | 73,732 % | 72,302 % | 70,636 % |

**Teiler für C2 und C3.** Der mittlere Betrag des tanh-Werts beträgt beim heutigen Bewerter 0,5975, darauf sind die drei Kandidaten abgestimmt.

| heute | Zählvorschau | Gebiet | Mischung | ohne Übertragung |
|---:|---:|---:|---:|---:|
| 200 | 21,1485 | 13,8139 | 253,9667 | 200 |

**Nullpunkte:** 15 je Bewerter in A und in C2, nur für die beschreibende Vorzeichen-Trefferquote (§5). Sie stehen mit Dosis und Teilern in
`docs/daten/bewertung-messlatte/festlegung.json`, SHA-256:

`7097fcd6cfc9b64f2d27cd7e5ea1764581f96f259055a27bce5be6b428076aa6`

**Was das nicht sagt.** Die fünf AUC-Werte stammen aus denselben Partien, an denen die Dosis gewählt wurde. Der Vorsprung von g = 5 ist klein, 0,4 Punkte vor
g = 2 und 0,5 vor g = 10, und ohne Intervall. Ob die Mischung besser ist als der heutige Bewerter, war nicht Teil dieses Laufs. Das zeigt erst die Prüfung.

## Nachtrag 4: Ergebnis der Prüfung 1 (24.12.2026)

Schritt 3 aus §9, nach Hazeberrys „Go für die Stufe pruefung1 auf main“. Der Lauf ist gültig. **In A und C2 besteht kein Kandidat.** Prüfung 2 braucht ein eigenes
Go.

- **Lauf:** [Lauf 2](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51624869800) auf `1ac847409832bd32b24a02e67bd8730fdf5d2440`, 17:28 bis 17:35 Uhr
  MEZ, acht Jobs mit zusammen rund 51 Runner-Minuten.
- **Umfang:** 15 680 Stellungen, davon 12 500 aus dem Selbstspiel und 3 180 aus dem Archiv. An 70 davon (0,4 %) sucht die Engine nicht, sie fehlen in C2.
- **Daten:** `docs/daten/bewertung-messlatte/pruefung1-lauf2/`, mit Bericht, allen Untergruppen und den Werten je Stellung.

### Urteile

| Teil | Zählvorschau | Gebiet | Mischung |
|---|---|---|---|
| A | schlechter | schlechter | nicht bestanden |
| C2 | nicht bestanden | schlechter | nicht bestanden |

AUC des heutigen Bewerters und Differenz dazu in Prozentpunkten:

| Teil | Maßstab | Intervall | heute | Zählvorschau | Gebiet | Mischung |
|---|---|---:|---:|---:|---:|---:|
| A | Selbstspiel | 98,33 % | 72,58 % | −3,40 [−4,78; −2,00] | −3,58 [−6,06; −1,07] | +1,78 [+0,97; +2,60] |
| A | KataGo | 95 % | 80,09 % | −8,11 [−11,14; −5,30] | −8,75 [−13,65; −4,01] | +2,15 [−0,08; +4,46] |
| C2 | Selbstspiel | 99,17 % | 72,82 % | −0,00 [−1,52; +1,52] | −2,27 [−3,55; −0,99] | +0,03 [−0,27; +0,33] |
| C2 | KataGo | 95 % | 82,04 % | −7,42 [−9,98; −5,02] | −5,00 [−7,69; −2,30] | +0,23 [−0,46; +0,95] |

**Die Mischung scheitert in A an der Mindestgröße.** Ihr Vorteil im Selbstspiel ist belegt, liegt aber mit 1,78 unter den verlangten 2 Prozentpunkten (§6,
§11 Nr. 3). Die Grenze bleibt, wie sie vorher festgelegt war.

### Was daraus folgt

| Einsatzort (§6) | Stand nach Prüfung 1 |
|---|---|
| Aufgabeprüfung direkt auf dem Brett | Kein Kandidat freigegeben. |
| anstelle von `evaluateBoard` am Ende der Rollouts | Gebiet scheidet aus. Zählvorschau und Mischung können nur noch über C3 bestehen, C1 darf dabei nicht dagegen sprechen. |
| Zugbewertung an der Wurzel | Offen für alle drei, das prüft B. |

`resignVorschau` ist damit nicht widerlegt. Dort ersetzt die Zählvorschau den heutigen Bewerter nicht, sie kann nur eine schon fällige Aufgabe zurückhalten. Ob ein
schwächerer zweiter Blick dabei hilft, misst A nicht.

### Beobachtungen, nachträglich und ohne Urteil

- **Der Vorteil der Mischung kommt in Q nicht an.** Auf dem Brett liegt sie in allen sieben Untergruppen des Selbstspiels vorn, um 1,4 bis 2,0 Punkte. Im Mittel
  der Suche bleiben +0,03. Ob er in der Baumsuche oder im Rollout verloren geht, ist offen. C1 kann Hinweise darauf liefern, wo der Vorteil verloren geht. Eine
  eindeutige Ursachenbestimmung erlaubt dieser Vergleich nicht.
- **Die Zählvorschau ist früh schwach und spät stark.** Bis Halbzug 200 liegt sie in A und C2 hinter dem heutigen Bewerter. Bei Halbzug 280 liegt sie vorn: in A
  mit 91,6 gegen 85,9 %, in C2 mit 96,2 gegen 86,2 %. Zwei Vorbehalte: Kurz vor Schluss ist sie dem Maßstab ähnlich, denn auch GNU Go zählt Fläche. Und für
  Stellungen nach Halbzug 200 gibt es noch kein KataGo-Urteil, das liefert erst C1 in Prüfung 2.
- **Im Archiv sehen die Bewerter oft die KI vorn, obwohl sie hinten liegt.** Die Vorzeichen-Trefferquote in A beträgt dort 48,0 % beim heutigen Bewerter, 58,6 %
  bei der Zählvorschau, 32,3 % bei der Mischung und 24,6 % beim Gebiet. „Die KI liegt hinten“ träfe an diesen 3 180 Prüfstellungen 88,3 % (2 808), an allen
  4 800 Archivstellungen sind es 88,4 % (§4). Die AUC zeigt das nicht, weil sie nur innerhalb von Gegner und KI-Farbe vergleicht. Für eine Schwelle im Spiel
  wäre es wichtig. Die Ursache ist offen.

Ein Bewerter, der aus diesen Beobachtungen entsteht, etwa die Zählvorschau nur in der Spätphase, braucht neue Prüfpartien (§4). An diesen hier ist die Idee entstanden.

### Was es nicht sagt

- **„Nicht bestanden“ heißt nicht „wirkungslos“** (§6).
- **Nichts über Spielstärke.** Ob die Bewertung der Engpass der KI ist, bleibt offen. Geprüft sind drei bestimmte Alternativen an zwei von fünf Teilen.

## Nachtrag 5: Ergebnis der Prüfung 2 (24.12.2026)

Schritt 4 aus §9, nach Hazeberrys „Go für die Stufe pruefung2 auf main“. Der Lauf ist gültig. **Auch in B, C1 und C3 besteht kein Kandidat.** Damit ist die
Messlatte für diese drei abgeschlossen. Keiner der drei Kandidaten erfüllte sämtliche vorab festgelegten Anforderungen für einen Einsatzort.

- **Lauf:** [Lauf 3](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51643031562) auf `cc5014e3df3ece083dbd83de69fc6fcdca45a92f`, 19:22 bis 20:48 Uhr
  MEZ, 20 Jobs mit zusammen rund 21,6 Runner-Stunden. Geschätzt waren 19.
- **Umfang:** 636 Entscheidungen für B und C3, davon 618 mit mindestens einem Paar. Für C1 1 913 von 1 916 Stellungen, an dreien sucht die Engine nicht.
- **KataGo als Maßstab:** An 126 Endstellungen sieht es mit 512 Besuchen immer dieselbe Seite vorn wie mit 64 (§7 Nr. 10).
- **Daten:** `docs/daten/bewertung-messlatte/pruefung2-lauf3/`, mit Bericht, allen Untergruppen, Rohdaten und der Tabelle über alle fünf Teile (`gesamt.md`).

### Urteile über alle fünf Teile

| Kandidat | A | B | C1 | C2 | C3 |
|---|---|---|---|---|---|
| Zählvorschau | schlechter | nicht bestanden | schlechter | nicht bestanden | nicht bestanden |
| Gebiet | schlechter | schlechter | schlechter | schlechter | schlechter |
| Mischung | nicht bestanden | schlechter | nicht bestanden | nicht bestanden | schlechter |

Hauptmaß des heutigen Bewerters und Differenz dazu in Prozentpunkten. In B und C3 ist es die Paar-Trefferquote, in C1 die AUC an der Endstellung im Selbstspiel:

| Teil | Intervall | heute | Zählvorschau | Gebiet | Mischung |
|---|---:|---:|---:|---:|---:|
| B | 98,33 % | 50,53 % | +0,98 [−1,19; +3,24] | −7,28 [−9,46; −5,13] | −5,98 [−7,76; −4,19] |
| C1 | 98,33 % | 76,67 % | −4,03 [−7,20; −0,77] | −7,43 [−10,29; −4,69] | −0,60 [−1,44; +0,26] |
| C3 | 99,17 % | 52,59 % | −1,24 [−4,44; +2,03] | −7,24 [−10,36; −3,96] | −4,46 [−6,73; −2,25] |

### Was daraus folgt

| Einsatzort (§6) | Zählvorschau | Gebiet | Mischung |
|---|---|---|---|
| Aufgabeprüfung direkt auf dem Brett | nein, A | nein, A | nein, A |
| Zugbewertung an der Wurzel | nein, B | nein, B | nein, B |
| anstelle von `evaluateBoard` am Ende der Rollouts | nein, C1 | nein, C1, C2 und C3 | nein, C3 |

**Die Kontrolle in C3 schlägt nicht an.** Der heutige Bewerter ist dort nicht vom Bewerter ohne Übertragung zu unterscheiden (+0,0 [−1,1; +1,1]), obwohl
`deathTransfer` im Spiel klar half. Nach §6 sagt „nicht bestanden“ in C3 deshalb auch über die Kandidaten nichts aus. An der Tabelle ändert das nichts: Gebiet
und Mischung sind in C3 „schlechter“, die Zählvorschau scheidet schon durch C1 aus. Bestanden hat in C2 oder C3 ohnehin keiner.

### Beobachtungen, nachträglich und ohne Urteil

- **Der heutige Bewerter unterscheidet Lagen, aber kaum Züge.** Wer vorn liegt, ordnet er in A und C1 mit einer AUC von 73 bis 77 % im Selbstspiel. Welcher von
  zwei Zügen besser ist, trifft er direkt nach dem Zug in 50,5 % und nach 64 Rollouts in 52,6 % der Paare, geraten wären 50 %. Das Startgewicht, also die
  heutige Zugbewertung an der Wurzel, kommt auf 62,3 %. Die Kandidaten ordnet also das Startgewicht besser als die Bewertung. Warum, ist offen.
- **Der Vorteil der Mischung ist nach der Simulation nicht mehr zu sehen.** Mit KataGo als Maßstab im Selbstspiel liegt sie an der Ausgangsstellung um +2,0
  [+0,7; +3,4] vorn, am Blatt um +0,9 [−0,3; +2,2] und nach dem Rollout um −0,6 [−1,3; +0,1]. Am Rollout-Ende ist also kein Vorteil mehr zu sehen. Das ist ein
  Hinweis darauf, wo er verloren geht, aber keine eindeutige Ursachenbestimmung: Die Intervalle benachbarter Punkte überlappen, und an jedem Punkt sind es
  andere Stellungen. Im Archiv zeigt KataGo hier schon an der Ausgangsstellung keinen Vorteil (−0,0 [−3,9; +3,9]).
- **KataGo bestätigt den späten Vorsprung der Zählvorschau nicht, widerlegt ihn aber auch nicht.** Bei Halbzug 280 sind es an der Ausgangsstellung +1,2 [−5,1;
  +7,6] und am Ende +3,3 [−2,7; +9,6]. Bei Zügen fällt nur Zeitpunkt 200 auf, mit +11,3 [+6,3; +16,5] in B und +6,4 [+1,1; +12,0] in C3. In B liegt das auch
  daran, dass der heutige Bewerter dort mit 44,0 % unter der Ratequote bleibt, die Zählvorschau kommt auf 55,3 %. Bei so vielen Untergruppen kann ein solcher
  Ausreißer Zufall sein.
- **Der Rollout verändert die Stellung stark.** Er wechselt nach KataGo in 15,9 % (Selbstspiel) und 10,8 % (Archiv) der Fälle die führende Seite und verschiebt
  den Vorsprung im Mittel um 16,2 und 20,0 Punkte. In der Baumsuche sind es 9,0 und 5,0 % sowie 8,4 und 9,1 Punkte. Ob Fehlaufgaben daran hängen (§10), ist
  damit nicht gemessen.

### Was es nicht sagt

- **Nicht, dass ein besserer Bewerter nichts bringt.** Geprüft sind drei bestimmte Alternativen, und keine war besser. Die Hypothese aus §1 ist weder belegt
  noch widerlegt.
- **B und C3 übersehen mindestens eine Änderung, die im Spiel half.** Auch in B ist der Bewerter ohne Übertragung nicht zu unterscheiden (−0,2 [−0,7; +0,4]).
  Ein Bewerter könnte also im Spiel helfen und hier trotzdem nicht bestehen.
- **Nichts über Spielstärke** (§8).

### Präzisiert nach Hazeberrys Durchsicht

- **Nachtrag 4, Mischung:** Dort stand, C1 sei dafür da, den Ort des Verlusts zu klären. C1 liefert nur Hinweise.
- **Nachtrag 4, Archiv:** Die 88 % bezogen sich auf alle 4 800 Archivstellungen. Jetzt steht dort der Anteil an den 3 180 Prüfstellungen.

## Nachtrag 6: Zählvorschau bei Zug 200 an neuen Partien (29.12.2026)

Die Beobachtung aus Nachtrag 5, dass die Zählvorschau spät besser ordnet als der heutige Bewerter, ist an den 1 200 Partien der Freiheiten-Messung geprüft und hat sich dort bestätigt (`docs/zaehlvorschau-spaet-vorabfestlegung.md` §9). Am
Urteil über die Zählvorschau als Bewerter für alle Zeitpunkte ändert das nichts, bei Zug 80 und 120 ordnet sie auch dort schlechter.
