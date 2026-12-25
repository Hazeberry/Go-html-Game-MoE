<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Warum ordnet der heutige Bewerter Zugpaare kaum besser als geraten? (Vorabfestlegung, explorativ)

**Stand: 25.12.2026. Status: nach vier Reviews von Hazeberry überarbeitet (§10), Werkzeug und Tests umgesetzt (§11) und nach dem Code-Review nachgebessert (§12). Einmal gerechnet, gültig, Ergebnis in §13. Für zwei Zeilen zu Frage 3 in C3 gilt eine Einschränkung (§14). Die gemeinsame Auswertung (Schritt 4) steht aus.**

Auftrag von Hazeberry am 24.12.2026: „Explorativ reicht, schreib die Vorabfestlegung zu den Zugpaaren“. Sein Ablauf steht in §8.

Hazeberry liest dieses Doc vor dem Merge. Der Merge ist **kein** Go für die Umsetzung oder die Rechnung. Am Spiel ändert sich nichts. Ergebnisse kommen später als
Nachtrag darunter, §1 bis §9 bleiben dann unverändert.

## 1. Anlass

Die Messlatte für die Stellungsbewertung (`docs/bewertung-messlatte-vorabfestlegung.md`, Nachtrag 5) hat an 618 Entscheidungen gezählt, wie oft ein Bewerter von zwei
Zugkandidaten den nach KataGo besseren höher bewertet. Geraten wären 50 %.

| | heute (`evaluateBoard`) | Startgewicht |
|---|---:|---:|
| **B**, Brett direkt nach dem Zug | 50,5 % | 62,3 % |
| **C3**, Mittel aus 64 Rollouts nach dem Zug | 52,6 % | 62,3 % |

Wer in einer Stellung vorn liegt, ordnet derselbe Bewerter dagegen mit einer AUC von 73 bis 77 % (A und C1, Selbstspiel).

**Die Frage hier:** Woran liegt das? Gesucht ist eine gezielte Hypothese, kein Urteil und kein neuer Bewerter.

**Explorativ heißt:** Die Auffälligkeit ist an genau diesen Daten entstanden, und dieselben Daten werden noch einmal benutzt. Was hier herauskommt, kann ein Vorgehen
begründen, aber nichts bestätigen. Dafür braucht es neue Partien (§8 Schritt 5).

## 2. Vier mögliche Erklärungen und eine Frage zur Suche

1. **Auflösung:** Zwischen zwei Kandidaten liegen oft nur wenige Punkte, zwischen zwei fremden Stellungen viele. Vielleicht ist der Bewerter für kleine Unterschiede nur
zu grob.
2. **Rauschen:** 64 zufällige Rollouts je Kandidat reichen vielleicht nicht, um einen vorhandenen Unterschied zu sehen. Das betrifft nur C3, in B gibt es keinen Zufall.
3. **Ein Term zieht in die falsche Richtung:** Vielleicht heben sich richtige und falsche Beiträge in `evaluateBoard` gegenseitig auf.
4. **Nichts Neues gegenüber dem Startgewicht:** Vielleicht weiß der Bewerter über diese Züge nichts, was die Vorauswahl nicht schon enthält.

Die Erklärungen schließen sich nicht aus. Es können mehrere zutreffen oder keine.

**Dazu Hazeberrys Frage zur echten Suche:** Wenn die Suche vom Favoriten des Startgewichts abweicht, wird die Entscheidung dadurch besser oder schlechter? Die einzelnen
Rollouts aus C3 beantworten das nicht. Die Hauptfrage ist dabei der tatsächlich gespielte Zug (5a).

**Was schon aus dem Code folgt, ohne Rechnung:** In B hat jeder Kandidat genau einen eigenen Stein mehr. Schlägt keiner der beiden Züge etwas, sind Steine und
Gefangene also gleich. Die Reihenfolge kommt dann nur noch von Freiheiten, von `deathTransfer` und von bewiesen toten Ketten (Benson).

**Claudes Erwartung, damit man sie hinterher prüfen kann:** Erklärung 1 trifft teilweise zu. In B entscheiden vor allem die Freiheiten, und die sagen wenig über den Wert
eines Zugs. Bei Erklärung 2 und 4 und bei der Suche gibt es keine begründete Erwartung.

## 3. Material

- **Entscheidungen:** die 636 aus Prüfung 2, davon 618 mit mindestens einem Paar, je 8 geloste Kandidaten aus der Wurzelliste. Gespeichert sind je Kandidat KataGos
  Vorsprung, das Startgewicht und die Werte aller 64 Rollout-Enden, je Entscheidung außerdem der Zug der Suche, die Startgewichte aller Wurzelkinder und das Wurzelkind
  jeder der 120 Simulationen.
- **Stellungen zum Vergleich** (nur Frage 1b): die 1 913 Ausgangsstellungen aus C1 mit KataGos Vorsprung.
- **Zusätzliche Entscheidungen** (nur Frage 5a): 1 825 aus C1, siehe den Abschnitt darunter.
- **Ein Paar** sind wie bisher zwei Kandidaten derselben Entscheidung, zwischen denen KataGo mindestens 2 Punkte Unterschied sieht. Alles aus Sicht der Seite, die gezogen
  hat.
- **Bewerter und Engine:** Stand `910135b3e7acdc0dfc7849c7929c75c5f6f1601a`, wie in der Messlatte.
- **Keine neuen Partien.** Neue KataGo-Urteile gibt es nur für Frage 5a: die Stellung nach dem gespielten Zug und nach dem Favoriten, wo die Suche abweicht und ein
  Urteil fehlt. Anfrage, Netz, Konfiguration und 64 Besuche sind dieselben wie in Prüfung 2.
- **Rollouts werden wiederholt und verlängert.** Für Frage 3 werden die Endstellungen gebraucht, gespeichert sind nur ihre Werte. Das Werkzeug wiederholt deshalb
  dieselben 64 Rollouts mit demselben festen Zufall, und jeder gespeicherte Wert muss genau wiederkommen (§6 Nr. 4). Für Frage 2 läuft dieselbe Zufallsfolge weiter bis
  512 Rollouts. Alles andere in C3 bleibt bei den ersten 64.

### Die zusätzlichen Entscheidungen aus C1

Unverändert wären die C1-Stellungen für 5a ungeeignet. Im Archiv ist dort **immer Schwarz** am Zug, und in 318 der 636 Archivstellungen spielt die KI Weiß. Gesucht
würde also für ihren Gegner. Deshalb gilt die Regel aus B auch hier:

- **Spielt die KI im Archiv Weiß, wird die Stellung einen Halbzug später genommen.** Dann ist in jeder Archivstellung die KI am Zug. Im Selbstspiel bleibt alles, wie es
  ist.
- **Weggelassen** werden 88 Stellungen, die schon in B stecken, und die 3 aus C1, an denen die Engine nicht sucht. Keine Partie endet vorher.

| Entscheidungen | B | zusätzliches C1 | gesamt |
|---|---:|---:|---:|
| Archiv, Schwarz / Weiß am Zug | 159 / 159 | 286 / 286 | 445 / 445 |
| Selbstspiel, Schwarz / Weiß am Zug | 160 / 158 | 619 / 634 | 779 / 792 |
| Zeitpunkt 80 | 160 | 111, nur Archiv | 271 |
| Zeitpunkt 100 | – | 127, nur Archiv | 127 |
| Zeitpunkte 120, 160, 200 | 476 | 1 078 | 1 554 |
| Zeitpunkte 240, 280 | – | 509, nur Selbstspiel | 509 |
| **Summe** | **636** | **1 825** | **2 461** |

Die Farben sind damit ausgeglichen, ohne Gewichte. Die Spielphasen sind es nicht. Wie 5a damit umgeht, steht dort.

## 4. Was gerechnet wird

**Grundmaß** ist die Paar-Trefferquote der Messlatte: je Entscheidung der Anteil richtig geordneter Paare, Gleichstand halb, dann das Mittel über alle Entscheidungen mit
mindestens einem passenden Paar.

**Intervalle:** 95 %, aus 10 000 Bootstrap-Ziehungen. Die Regeln stehen unten in einem eigenen Abschnitt.

### Frage 1: Liegt es an der Größe des Unterschieds?

- **Klassen** nach KataGos Unterschied zwischen den zwei Kandidaten: 2 bis unter 5, 5 bis unter 10, 10 bis unter 20 und ab 20 Punkte. Dazu die Zusammenfassung „ab 10“.
- **Je Klasse:** Zahl der Paare und Entscheidungen, Trefferquote des heutigen Bewerters in B und C3, daneben die des Startgewichts.
- **Vergleich mit Stellungen, nur für B:** Paare aus zwei Ausgangsstellungen von C1 derselben Schicht (Zeitpunkt und Seite am Zug, im Archiv Zeitpunkt, Gegner und
  KI-Farbe), aus verschiedenen Gruppen, in denselben Klassen. Gezählt wird, wie oft `evaluateBoard` sie so ordnet wie KataGo.
- **Gleiche Zusammensetzung:** Verglichen wird nur an den gemeinsamen Zeitpunkten 120, 160 und 200, getrennt nach Selbstspiel und Archiv. Die sechs Teilwerte zählen auf
  beiden Seiten gleich viel.

Der Vergleich beantwortet, ob 50,5 % überhaupt überraschen. Bei gleichem Unterschied sollte ein Zugpaar eher leichter sein, weil sich zwei Bretter nach einem Zug fast
gleichen und gemeinsame Fehler sich aufheben.

### Frage 2: Liegt es am Zufall der Rollouts?

- **Kurve:** Trefferquote qₙ mit n = 1, 2, 4, …, 512 Rollouts, direkt gemessen. Die 512 Rollouts werden dafür in 512 / n getrennte Blöcke geteilt, und qₙ ist das Mittel
  über die Blöcke. So beruhen alle Stufen auf denselben Rollouts.
- **Zwei Bereiche, getrennt beurteilt:** **2a** ist der Zuwachs von 16 auf 64, **2b** der von 128 auf 512. Beides ist eine Vervierfachung. 2b entspricht der Zahl nach
  eher dem Handy: Bei rund 2 600 Simulationen je Zug entfallen dort im Mittel rund 160 auf jeden der 16 Kandidaten. Im Spiel läuft vor dem Rollout aber noch die
  Baumsuche.
- **Gleichheit a, nur beschreibend:** der Anteil der Paare, die zwei getrennte Blöcke zu 256 Rollouts gleich ordnen, Gleichstand halb. Nahe 100 % steht die Reihenfolge
  fest, ob richtig oder falsch. Nahe 50 % ist sie Zufall.

**Keine Hochrechnung auf unendlich viele Rollouts.** Sie kann ein Signal vortäuschen, wo keines ist (§10). Was jenseits von 512 Rollouts passiert, sagt diese Messung nicht.

### Frage 3: Welcher Term zieht wohin?

`evaluateBoard` zerfällt exakt in sechs Teile, aus Sicht der Seite, die gezogen hat:

| Teil | Rechnung |
|---|---|
| Gefangene | 20 × Gefangenensaldo |
| Steine | 5 × (eigene − gegnerische Steine) |
| eigene Freiheiten | 3 × Summe über alle eigenen Ketten |
| gegnerische Freiheiten | −3 × Summe über alle gegnerischen Ketten |
| Übertragung | heutiger Wert − Wert mit `deathTransfer` 0 |
| Benson | Wert mit − Wert ohne `bensonEval`, beide mit `deathTransfer` 0 |

Für jeden Teil, in B und in C3:

- **Unterschied:** In wie vielen Paaren ist der Teil bei beiden Kandidaten verschieden?
- **Allein:** Trefferquote, wenn nur dieser Teil ordnet. In C3 zählt sein Mittel über die 64 Endstellungen.
- **Ohne ihn:** Trefferquote des heutigen Bewerters ohne diesen Teil und die Differenz zum heutigen. In C3 wird der Teil an jeder Endstellung vor dem tanh abgezogen.

### Frage 4: Weiß der Bewerter etwas, was das Startgewicht nicht weiß?

- **r:** Anteil der Paare, die der heutige Bewerter richtig ordnet, wenn das Startgewicht **richtig** liegt.
- **w:** derselbe Anteil, wenn das Startgewicht **falsch** liegt.
- **J = r + w − 1.** Folgt der Bewerter dem Startgewicht immer gleich oft, ob es richtig liegt oder nicht, ist J null. Über null kann er etwas Zusätzliches wissen, muss
  es aber nicht (siehe unten).
- **In 80 Klassen gerechnet:** Zeitpunkt (4) × Selbstspiel oder Archiv (2), darin je zehn gleich große Klassen nach dem Verhältnis der beiden Startgewichte. J ist das
  Mittel der besetzten Klassen. Das J ohne Klassen steht zum Vergleich daneben.

**Wozu die Klassen:** Ein Bewerter, der nur das Startgewicht nachahmt, weiß nichts Neues. Liegt das Startgewicht aber in manchen Paaren verlässlicher und ahmt er es gerade
dort nach, dann bekommt er ein J über null. Hängt die Verlässlichkeit nur am Verhältnis der beiden Startgewichte, fangen die Klassen das an künstlichen Zahlen bis auf +1,9
Prozentpunkte ab. Hängt sie am **Betrag** der Startgewichte oder am **Rang** der Kandidaten, bleiben bis zu rund +11 übrig.

**Negativkontrolle: drei Nachahmer.** Jeder sieht nur das Startgewicht. Er teilt die Paare in Felder und folgt dem Startgewicht in jedem Feld genau so oft, wie es der
heutige Bewerter dort im Mittel tut. Ob es richtig liegt, weiß er nicht.

| Nachahmer | Felder |
|---|---|
| **Abstand** | 100 gleich große Klassen nach dem Verhältnis der beiden Startgewichte |
| **absolutes Startgewicht** | 10 × 10 Klassen nach dem größeren und dem kleineren der beiden Startgewichte |
| **Kandidatenrang** | jedes Paar von Rängen, höchstens 120. Rang 1 ist das größte Startgewicht aller Wurzelkinder, bei Gleichstand zählt die Reihenfolge der Wurzelliste |

Die Grenzen werden über alle Paare gezogen. Das J eines Nachahmers wird mit denselben Paaren, Klassen und Ziehungen gerechnet wie das des Bewerters. Es zeigt, wie viel
sich allein damit erklären lässt, **wann** der Bewerter dem Startgewicht folgt. Der heutige Bewerter muss den größten dieser Werte übertreffen, nicht nur die Null. Wie
oft ein Nachahmer folgt, steht an den Originaldaten fest, alles Weitere im Abschnitt zu den Bootstrap-Regeln.

Alles in B und in C3, mit gleichem Gewicht je Entscheidung. Paare mit gleichem Startgewicht haben keine Reihenfolge, der man folgen könnte. Sie bleiben in Frage 4 weg
und werden gezählt.

### Frage 5: Verbessert die Suche das Startgewicht?

**Favorit** ist das Wurzelkind mit dem größten Startgewicht. Die Suche hat 120 feste Simulationen, wie in den Messungen.

**5a. Der gespielte Zug. Das ist die Hauptfrage.** Verglichen wird in allen 2 461 Entscheidungen (§3) der Zug der Suche mit dem Favoriten.

- **Abweichung:** Der Zug hat ein kleineres Startgewicht als der Favorit. Teilen sich mehrere Kinder das größte Startgewicht, ist der Zug zu einem davon keine
  Abweichung. Sonst gilt das erste von ihnen in der Wurzelliste als Favorit.
- **Urteil von KataGo** für Zug und Favorit: gespeichert, wenn der Kandidat unter den 8 gelosten ist, sonst neu gerechnet (§3).
- **Besser** heißt mindestens 2 Punkte besser als der Favorit, **schlechter** mindestens 2 Punkte schlechter, alles dazwischen **ähnlich**.
- **Entscheidbar** sind nur besser und schlechter. Beurteilt wird der Anteil „besser“ an ihnen.
- **Daneben, ohne Urteil:** Zahl der Abweichungen und der ähnlichen Fälle, dazu Mittel und Median des Unterschieds in Punkten über **alle** Abweichungen. Wenige große
  Fehler können viele kleine Verbesserungen aufwiegen. Zeigen Anteil und Mittel in verschiedene Richtungen, sagt der Bericht das ausdrücklich.
- **Drei Auswertungen, getrennt ausgewiesen:** B, zusätzliches C1 und gesamt, je mit allen Zahlen und Intervallen. **Die Aussage 5a kommt nur aus der
  Gesamtauswertung.** Jeder entscheidbare Fall zählt darin gleich.
- **Kein Teil darf gesichert dagegen sprechen.** Vier Aufteilungen werden geprüft: B und zusätzliches C1, Selbstspiel und Archiv, Schwarz und Weiß am Zug, Zeitpunkte
  bis 200 und ab 240. Ein Veto hat jeder dieser acht Teile ab 20 entscheidbaren Fällen (Tabelle unten).
- **Spielphasen:** Zeitpunkt 100 gibt es nur im Archiv, 240 und 280 nur im Selbstspiel, und alle drei nur im zusätzlichen C1. Ein Unterschied zwischen B und C1 kann
  also allein daher kommen. Deshalb steht er zweimal da, nur beschreibend: über alles und nur an den gemeinsamen Zeitpunkten, dort Selbstspiel und Archiv gleich
  gewichtet. Gemeinsam sind im Archiv 80, 120, 160 und 200, im Selbstspiel 120, 160 und 200.

| Teil | Wirkung auf Aussage 5a |
|---|---|
| unter 20 entscheidbare Fälle | kein Veto. Der Bericht nennt den Teil bei der Aussage als „nicht geprüft“ |
| ab 20, Intervall ganz auf der anderen Seite von 50 % als das der Gesamtauswertung | **Veto:** 5a ist „offen“, Zusatz „uneinheitlich“ |
| ab 20, **kein Intervall** (ab 250 ungültigen Ziehungen) | **Veto:** 5a ist „offen“, Zusatz „nicht prüfbar“ mit Teil und Zahl der ungültigen Ziehungen |
| ab 20, jedes andere Intervall | kein Einwand |

Ein fehlendes Intervall gilt also nie als Zustimmung. Treffen mehrere Vetos zu, nennt der Bericht alle.

**Das Veto ist eine vorsichtige Entscheidungsregel, kein Nachweis.** „Uneinheitlich“ heißt nur, dass ein Teil gegen die Gesamtauswertung steht und 5a deshalb offen bleibt. Es heißt
nicht, dass die Suche in den Teilen verschieden wirkt. Dafür müsste man die Teile direkt vergleichen. Umgekehrt belegt ein ausbleibendes Veto nicht, dass sie überall gleich wirkt.
Zu jeder der vier Aufteilungen nennt der Bericht deshalb auch den Unterschied der beiden Anteile mit Intervall, aus denselben Ziehungen. Er ist nur beschreibend, ändert an 5a nichts
und wird nicht als Aussage gezählt.

**5b. Umgedrehte Paare.** Das sind alle Paare unter den 8 gelosten Kandidaten, in denen der Kandidat mit dem kleineren Startgewicht am Ende **mehr** Besuche hat. In
welchem Anteil gibt KataGo den Besuchen recht, mit gleichem Gewicht je Entscheidung?

- Paare mit gleich vielen Besuchen oder gleichem Startgewicht zählen nicht mit.
- Nur die 636 Entscheidungen aus B. Die neuen Urteile aus 5a kommen hier nicht hinein, sonst wären die Kandidaten nicht mehr gelost.

**Beide werden getrennt beurteilt und dürfen einander widersprechen.** 5a fragt nur nach der Spitze, 5b nach der Ordnung im ganzen Feld, auch unter Zügen, die nie gespielt
worden wären. Es gibt kein gemeinsames Urteil. Ist 5a „offen“, ersetzt 5b es nicht.

### Unbesetzte und dünne Teilgruppen

Das gilt für alle Fragen. Was besetzt ist, steht an den Originaldaten fest, bevor eine Quote gerechnet wird.

- **Unbesetzt bleibt unbesetzt.** Im Bericht steht „unbesetzt“, nicht 0 und nicht 50 %. Zusammengelegt oder aufgefüllt wird nichts.
- **Klassen in Frage 4:** Besetzt ist eine Klasse mit mindestens 5 Entscheidungen, in denen das Startgewicht ein Paar richtig ordnet, und mindestens 5, in denen es
  eines falsch ordnet. Die anderen fallen für den Bewerter und alle Nachahmer gleichermaßen weg und werden genannt. Sind weniger als 72 der 80 Klassen besetzt oder zu
  einem Zeitpunkt und einer Herkunft weniger als 8 von 10, ist Aussage 4 „offen“.
- **Teilwerte in 1b:** Alle sechs brauchen mindestens 20 Entscheidungen und 20 Stellungen. Fehlt einer, gibt es keinen Gesamtwert und die Aussage ist „offen“. Die übrigen
  stehen einzeln da.
- **Mindestfallzahl 100, gezählt werden nur entscheidbare Fälle.** Darunter steht die Zahl da, aber die Aussage ist „offen“. Entscheidbar ist
  - in Frage 1 und 2 eine Entscheidung mit mindestens einem Paar in der Klasse,
  - in Frage 3 eine Entscheidung mit mindestens einem Paar, in dem sich der Teil unterscheidet,
  - in 5a eine Abweichung mit „besser“ oder „schlechter“, gezählt in der Gesamtauswertung,
  - in 5b eine Entscheidung mit mindestens einem umgedrehten Paar.
- **Aufschlüsselungen** mit weniger als 20 entscheidbaren Fällen nennen nur die Anzahl.

### Bootstrap-Regeln

**Gezogen** werden ganze Gruppen mit Zurücklegen, aus den 1 363 Gruppen des Selbstspiels und den 146 des Archivs getrennt, je so viele, wie es gibt. Es sind 10 000 Ziehungen mit
festem Zufall, und **alle Größen in allen Fragen benutzen dieselben**. Jede Entscheidung und jede Stellung zählt so oft, wie ihre Gruppe gezogen ist.

| Gruppen | Selbstspiel | Archiv | zusammen |
|---|---:|---:|---:|
| B (636 Entscheidungen) | 318 | 146 | 464 |
| verwertbares C1 (1 913 Stellungen, Frage 1b) | 1 277 | 146 | 1 423 |
| zusätzliches C1 (1 825 Entscheidungen, Frage 5a) | 1 253 | 146 | 1 399 |
| gemeinsam: B und verwertbares C1 | 232 | 146 | 378 |
| gemeinsam: B und zusätzliches C1 | 208 | 146 | 354 |
| **gezogen: alle zusammen** | **1 363** | **146** | **1 509** |

Gemeinsame Gruppen werden so in B und C1 immer zusammen gezogen. Fällt eine verschobene Stellung weg, weil die Engine dort nicht sucht (§6 Nr. 7), bleiben die Gruppen und die
Ziehungen dieselben.

**An den Originaldaten fest, in keiner Ziehung neu bestimmt:**

- die Paare, KataGos Größenklassen und das Gewicht jedes Paars in seiner Entscheidung,
- die Grenzen der 80 Klassen und die Felder der Nachahmer,
- welche Klassen besetzt sind,
- **wie oft jeder Nachahmer in jedem Feld folgt.** Dünne Felder werden nicht zusammengelegt. Dort ahmt er den Bewerter genauer nach, als er dürfte. Das macht die
  Kontrolle strenger, nicht milder.

**In jeder Ziehung neu gerechnet:**

- alle Quoten, Anteile, Mittel und Differenzen, auch das J des Bewerters und das der drei Nachahmer,
- für **gleichgerichtet**: D⁺ = J − der größte Wert aus 0 und den drei J der Nachahmer. Welcher der größte ist, darf von Ziehung zu Ziehung wechseln. Es zählt die
  Untergrenze von D⁺,
- für **umgekehrt**: D⁻ = J − der kleinste Wert aus 0 und den drei J der Nachahmer. Es zählt die Obergrenze von D⁻.

Ob die Folgequoten feststehen oder je Ziehung neu bestimmt werden, machte an künstlichen Zahlen keinen Unterschied: in 285 Läufen je 4 Fehlalarme und je 278-mal
erkanntes Wissen.

**Wann eine Ziehung ungültig ist,** wird für jede Größe einzeln entschieden:

- ein Anteil oder Mittel hat in dieser Ziehung keinen Fall,
- bei einer Differenz fehlt eine der beiden Seiten,
- in 1b fehlt einer der sechs Teilwerte,
- bei J, D⁺ und D⁻ bleiben weniger als 72 Klassen übrig oder zu einem Zeitpunkt und einer Herkunft weniger als 8 von 10. Eine einzelne Klasse, der in dieser Ziehung die
  richtigen oder die falschen Paare fehlen, fällt für den Bewerter und alle Nachahmer weg und macht die Ziehung noch nicht ungültig.

**Was mit ungültigen Ziehungen geschieht:**

- Sie werden **weder ersetzt noch weggelassen.** Beides könnte das Intervall zu schmal machen.
- Sie zählen **gegen jede Aussage**: für die Untergrenze als kleinster, für die Obergrenze als größter Wert. Die Grenzen sind die interpolierten Quantile bei 2,5 und
  97,5 % aller 10 000 Ziehungen.
- **Ab 250 ungültigen Ziehungen** gibt es kein Intervall mehr, und die Aussage ist „offen“.
- Der Bericht nennt ihre Zahl zu jeder Größe, auch wenn es null ist.
- Ein nicht endlicher Wert aus jedem anderen Grund ist ein Fehler im Werkzeug und macht den ganzen Lauf ungültig (§6).

### Aufschlüsselung

Grundmaß, a, J, 5a, 5b und die Differenzen aus Frage 3 zusätzlich nach Zeitpunkt und Herkunft (Selbstspiel, GNU Go, Fuego), 5a außerdem nach Farbe am Zug, alles nur
beschreibend. Zeitpunkte sind 80, 120, 160 und 200, in 5a dazu 100, 240 und 280. Zeitpunkt 200 war in B mit 44,0 % schon vorher auffällig.

## 5. Lesarten, vorab festgelegt

Das Werkzeug druckt alle Zahlen und dazu je Zeile „trifft zu“, „trifft nicht zu“ oder „offen“. Es wählt keine Erklärung aus. Das ist die gemeinsame Auswertung in
Schritt 4.

| Aussage | trifft zu, wenn | trifft nicht zu, wenn |
|---|---|---|
| **1a.** Der Bewerter erkennt große Unterschiede besser als kleine (B und C3 je für sich) | in „ab 10“ die Untergrenze über 50 % liegt **und** die Differenz zu „2 bis unter 5“ ganz über 0 | die Differenz ganz unter 0 liegt oder in „ab 10“ die Obergrenze unter 50 % |
| **1b.** Er ordnet Züge schlechter als Stellungen mit gleich großem Unterschied (nur B) | in „10 bis unter 20“ die Differenz Zugpaare − Stellungspaare ganz unter 0 liegt | sie ganz über 0 liegt |
| **2a.** Von 16 auf 64 Rollouts wächst die Trefferquote um mindestens 2 Prozentpunkte (C3) | die **Untergrenze** des Zuwachses bei 2 oder darüber liegt | die Obergrenze unter 2 liegt |
| **2b.** Von 128 auf 512 Rollouts wächst sie um mindestens 2 Prozentpunkte (C3) | wie 2a | wie 2a |
| **3.** Ein Teil zieht in die falsche Richtung (je Teil, B und C3) | die Quote ohne ihn steigt, Intervall ganz über 0, **und** er allein ganz unter 50 % liegt | die Quote ohne ihn sinkt, Intervall ganz unter 0 |
| **4.** Der Bewerter ordnet anders, als es die drei geprüften Nachahmer erklären (B und C3) | J über 0 und über dem größten J der Nachahmer liegt, Differenz ganz über 0: **gleichgerichtet**; oder unter 0 und unter dem kleinsten, Differenz ganz unter 0: **umgekehrt** | gibt es nicht: Ein fehlender Nachweis ist kein Nachweis, dass nichts da ist |
| **5a.** Weicht die Suche vom Favoriten ab, wird der Zug besser (**Hauptfrage**) | der Anteil „besser“ in der Gesamtauswertung ganz über 50 % liegt und kein Teil ein Veto einlegt | er ganz unter 50 % liegt und kein Teil ein Veto einlegt, der Zug also **schlechter** wird |
| **5b.** Dreht die Suche ein Paar um, wird die Reihenfolge besser | der Anteil bei den umgedrehten Paaren ganz über 50 % liegt | er ganz unter 50 % liegt, sie also **schlechter** wird |

- **Alles andere ist „offen“.** Das heißt nicht „kein Effekt“.
- **Mindestwirkung in 2a und 2b:** Die 2 Prozentpunkte sind die Mindestgröße aus der Messlatte (§6 dort) und gelten je Vervierfachung. Es zählt das Intervall, nicht der
  Schätzwert. Das Werkzeug druckt den Zusatz immer mit:

| Intervall des Zuwachses | Aussage | Zusatz im Bericht |
|---|---|---|
| ganz bei 2 oder darüber | trifft zu | Mindestwirkung belegt |
| ganz über 0, enthält die 2 | offen | Zuwachs belegt, Mindestwirkung nicht |
| enthält 0 und 2 | offen | weder Zuwachs noch Mindestwirkung belegt |
| ganz über 0 und ganz unter 2 | trifft nicht zu | Zuwachs belegt, aber kleiner als die Mindestwirkung |
| enthält 0, ganz unter 2 | trifft nicht zu | kein Zuwachs belegt, Mindestwirkung ausgeschlossen |
| ganz unter 0 | trifft nicht zu | Quote sinkt |

- **2a und 2b stehen nebeneinander.** Aus dem einen Bereich wird nicht auf den anderen geschlossen.
- **Aussage 4 reicht nur so weit wie die drei Nachahmer.** „Trifft zu“ heißt: Abstand, absolutes Startgewicht und Kandidatenrang, je für sich, erklären das J nicht. Es
  heißt **nicht**, dass der Bewerter eigenes Wissen hat. Verbindungen dieser Merkmale und alles, was nicht geprüft ist, können es weiter erklären.
- **Zufallstreffer:** Das sind 21 Einzelaussagen ohne Korrektur für mehrfaches Prüfen. Mit einem Zufallstreffer ist zu rechnen.

**Welche Hypothese daraus folgen könnte**, als Vorschlag für Schritt 4:

| Muster | Denkbare Hypothese |
|---|---|
| 1a trifft zu, 1b nicht | Der Bewerter ist für die üblichen kleinen Unterschiede zu grob. Der Hebel läge eher bei Startgewicht und Kandidatenliste. |
| 1b trifft zu | Der Bewerter übersieht, was ein einzelner Zug verändert. Es fehlt ihm eine Eigenschaft, keine Feinheit. |
| 2a trifft zu, 2b nicht | Rauschen stört bei wenigen Rollouts. Bei so vielen, wie das Handy je Kandidat schafft, ist der Gewinn klein. Der Hebel läge beim Bewerter. |
| 2b trifft zu | Auch dort helfen mehr Rollouts noch, ohne den Bewerter zu ändern. Ob sie die Rechenzeit wert sind, ist eine eigene Frage. |
| 3 trifft für einen Teil zu, am besten in B und C3 | Genau dieser Term ist der Kandidat für einen Schalter. |
| 4 trifft zu, gleichgerichtet | Bewerter und Startgewicht zusammen könnten besser ordnen als das Startgewicht allein. Das müsste eine eigene Messung zeigen. |
| 4 trifft zu, umgekehrt | Ein Teil des Bewerters könnte systematisch verkehrt liegen. Zusammen mit Frage 3 ließe sich sagen, welcher. |
| 5a und 5b treffen zu | Die Suche holt mehr heraus, als B und C3 zeigen. Die 50 % wären dann weniger schlimm, als sie aussehen. |
| 5a trifft zu, 5b nicht | Die Suche findet an der Spitze bessere Züge, obwohl sie das Feld dahinter durcheinanderbringt. Für das Spiel zählt 5a. |
| 5a trifft nicht zu, 5b schon | Sie ordnet das Feld besser und verdirbt trotzdem den Zug. Der Hebel wäre die Auswahl an der Spitze, also wann ein Zug den Favoriten überholen darf. |
| 5a und 5b treffen nicht zu | Die Suche verdirbt gute Startgewichte. Der Hebel wäre, wie stark Q gegen das Startgewicht zählt. |
| nichts trifft zu | Die Ursache ist mit diesen Daten nicht zu finden. Dann bräuchte es neue KataGo-Urteile, etwa an den Endstellungen je Kandidat. |

## 6. Gültigkeit

Der Lauf ist gültig oder ungültig. Ungültig heißt „KEIN URTEIL“ mit Grund und ohne Ergebniszahlen, und der Lauf wird rot. Er ist ungültig, wenn

1. eine Prüfsumme nicht stimmt: die Quellen aus §7 der Messlatte, `index.html` am Stand aus §3 und die zwei Dateien unten,
2. nicht genau 636 Entscheidungen, davon 618 mit Paar, 1 913 Ausgangsstellungen und 1 825 zusätzliche Entscheidungen mit den Farben und Zeitpunkten aus §3 und den Gruppen aus §4 zusammenkommen,
3. die bekannten Trefferquoten aus `ergebnis.json` nicht auf 10⁻¹² wiederkommen (heute, ohne Übertragung und Startgewicht in B, in C3 mit allen 64 und mit den ersten 8
   Rollouts),
4. ein wiederholter Rollout einen anderen Wert liefert als gespeichert, geprüft an allen Kandidaten der 618 Entscheidungen, allen 64 Rollouts und allen vier Bewertern,
5. die sechs Teile an irgendeinem Brett nicht genau den Wert von `evaluateBoard` ergeben,
6. ein Farbtausch an 100 gelosten Entscheidungen nicht genau das Erwartete ergibt. Bei festgehaltener Seite müssen Gefangene, Steine, Übertragung und Benson das Negative
   liefern. Die beiden Freiheitsteile tauschen dabei die Rollen: Die eigenen Freiheiten werden zum Negativen der vorher gegnerischen und umgekehrt,
7. eine wiederholte Suche nicht das Gespeicherte ergibt: in B Zug, Q, Wurzelkinder mit Startgewichten und die Folge der 120 Simulationen, an den 1 539 unverschobenen
   Stellungen aus C1 Zug, Q und Simulationsfolge. Zu den 286 verschobenen ist nichts gespeichert. Dort muss die unveränderte `index.html` in einem eigenen Prozess
   denselben Zug und dasselbe Q liefern. Sucht die Engine dort nicht, fällt die Stellung weg und wird genannt,
8. KataGo, dessen Netz oder die Konfiguration andere Prüfsummen haben als in Prüfung 2, eine Antwort nicht zu ihrer Anfrage passt oder KataGo bei mehr als 5 % der
   Abweichungen kein Urteil liefert. Einzelne abgelehnte Fälle fallen weg und werden genannt,
9. KataGo an 20 gelosten, schon gespeicherten Urteilen im Mittel um mehr als 1 Punkt von sich selbst abweicht. In Stufe A waren es 0,1 bis 0,2,
10. ein Wert nicht endlich ist, ohne dass eine leere Teilgruppe der Grund ist.

| Datei in `docs/daten/bewertung-messlatte/pruefung2-lauf3/` | SHA-256 |
|---|---|
| `rohdaten.jsonl.gz` | `269fb7ed11277fe6bcd221792714222473ab722c70c8ab587a7b9a0a7b5529b5` |
| `ergebnis.json` | `973787d8be3e117a057caf0c20552b58157f06722745ab330c14e02eff19270d` |

**Die Tests müssen rot werden**, wenn man dem Werkzeug diese Fehler einbaut: Sicht der ziehenden Seite vertauscht; Klassen nach dem Unterschied des Bewerters statt nach
KataGo; Stellungspaare über Schichtgrenzen oder aus derselben Gruppe; Blöcke mit gemeinsamen Rollouts; Schätzwert statt Untergrenze in Frage 2; 2a und 2b vertauscht;
Klassen in Frage 4 ohne Zeitpunkt oder Herkunft; Nachahmer mit Blick auf KataGo; unbesetzte Klasse als 0 oder 50 % gezählt oder nur beim Bewerter weggelassen; in Frage
5 Besuche und Startgewicht vertauscht oder Gleichstände mitgezählt; „ähnlich“ in 5a als entscheidbar gezählt; neue Urteile aus 5a in 5b; Archivstellungen mit dem Gegner
am Zug; Stellungen aus B in C1 doppelt gezählt; ein Veto übergangen; ein fehlendes Intervall als Zustimmung gewertet; der Unterschied zweier Teile als Veto oder Aussage gewertet; Gruppen ohne verwertbare Stellung mitgezogen; ungültige Ziehungen weggelassen oder ersetzt; der größte Nachahmer nur
einmal statt je Ziehung bestimmt; B und C1 mit verschiedenen Ziehungen; ein Teil doppelt oder gar nicht gezählt; Gleichstand als Treffer; Rollouts eines anderen
Kandidaten; Bootstrap über Paare statt über Gruppen; Ergebniszahlen trotz ungültigem Lauf.

**Dazu künstliche Fälle mit bekannter Antwort:** Ein Bewerter gleich KataGo trifft überall 100 %. Ein Münzwurf hat J um null. Ein Bewerter mit
eingebautem Rauschen bekommt in Frage 2 „trifft zu“, einer mit festem Fehler nicht, und Hazeberrys Gegenbeispiel aus dem ersten Review (§10) auch nicht. Ein absichtlich umgedrehter Teil wird in Frage 3 gefunden. Ein Bewerter, der dem Startgewicht nur nach Betrag oder nur nach Rang folgt, bekommt in Frage 4
„offen“, einer mit eigenem Wissen „trifft zu“, ein umgekehrter „umgekehrt“. Eine Suche, die immer KataGo folgt, bekommt in 5a und 5b „trifft zu“, eine, die ihm immer
widerspricht, „trifft nicht zu“. Ein Fall, in dem sie nur den Zug verbessert und das übrige Feld verschlechtert, bekommt 5a „trifft zu“ und 5b „trifft nicht zu“. 99
entscheidbare Fälle ergeben „offen“, 100 ein Urteil. 249 ungültige Ziehungen ergeben ein Intervall, 250 keines. Hilft die Suche bis Zeitpunkt 200 und schadet sie ab 240 klar, ist 5a „offen“ und „uneinheitlich“. Hat derselbe Teil nur 19 entscheidbare Fälle, gibt es kein Veto, aber den Vermerk „nicht geprüft“. Hat er 20 und kein Intervall, ist 5a „offen“ und „nicht prüfbar“. Jede Zeile der Tabelle zur Mindestwirkung wird einmal getroffen.

## 7. Was ein Ergebnis nicht aussagt

- **Keine Bestätigung**, auch nicht bei „trifft zu“ (§1).
- **Keine Spielstärke.** Die Paar-Trefferquote ist nicht das, was die Suche am Ende braucht. In C3 war `deathTransfer` nicht zu erkennen, obwohl es im Spiel klar half
  (Messlatte, Nachtrag 5). Ein Term kann hier also schlecht aussehen und im Spiel trotzdem nützen.
- **B ist nicht der Einsatz im Spiel.** Dort bewertet `evaluateBoard` nur Stellungen am Ende der Rollouts oder am Blatt. Bei Widersprüchen zwischen B und C3 zählt C3
  mehr.
- **Nur Züge aus der Wurzelliste.** Wie gut der Bewerter Züge ordnet, die gar nicht auf der Liste stehen, bleibt offen.
- **KataGo ist der Maßstab, keine Wahrheit.** 64 Besuche streuen, bei kleinen Unterschieden wirkt das am stärksten. Klasse „2 bis unter 5“ ist davon am meisten betroffen.
- **Der Vergleich mit Stellungen (1b) hinkt an drei Stellen.** In B bekam KataGo die ganze Zugfolge, in C1 nur Brett und Seite am Zug. An 636 Archivstellungen machte das im
  Mittel 0,1 Punkte aus, und KataGo sah immer dieselbe Seite vorn (Bericht zu Prüfung 2, C1). Für das Selbstspiel ist das nicht geprüft. Außerdem können Stellungspaare auch
  innerhalb einer Klasse größere Unterschiede haben als Zugpaare. Deshalb steht der mittlere Unterschied daneben. Und bei den Archivstellungen ist immer Schwarz am Zug,
  bei den Zugpaaren zur Hälfte Weiß.
- **Frage 4 kann eigenes Wissen nicht beweisen**, nur drei naheliegende Erklärungen ausschließen (§5).
- **Frage 5 gilt für 120 Simulationen.** Auf dem Handy sind es deutlich mehr. Und die Besuche hängen selbst am Startgewicht, umgedreht werden also vor allem knappe Paare.
- **„Uneinheitlich“ in 5a belegt keinen Unterschied zwischen den Teilen**, und ein ausbleibendes Veto keine Gleichheit (§4).
- **5a mittelt über ungleiche Spielphasen.** Der Gesamtwert gilt für die Mischung aus §3, nicht für eine ganze Partie. Über Eröffnung und Stellungen vor Zug 80 sagt er
  nichts.

## 8. Ablauf und Aufwand

Nach Hazeberrys Vorgabe vom 24.12.2026:

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Explorative Vorabfestlegung durch Claude | dieses Doc |
| 2 | Unabhängiges Review durch Hazeberry | vier Durchgänge am 24.12.2026, eingearbeitet (§10) |
| 3 | Umsetzung und Archivrechnung, je mit eigenem Go | kein Go |
| 4 | Gemeinsame Auswertung, daraus eine gezielte Hypothese | – |
| 5 | Bei einem belastbaren Ansatz eine Bestätigungsmessung vorbereiten, mit eigener Vorabfestlegung und neuen Partien | – |

- **Umsetzung:** `auswertung/zugpaare/`, ein eigener Workflow und Tests als PR. Die Tests nutzen künstliche Daten. Suche, Rollouts und Statistik kommen aus dem Werkzeug
  der Messlatte, das selbst unverändert bleibt.
- **Rechnung:** in GitHub Actions, ohne GNU Go, zusammen geschätzt rund 2 bis 3 Runner-Stunden. Davon entfallen rund 1,5 bis 2 Stunden auf KataGo (7 Sekunden je Urteil
  in Prüfung 2) und rund 12 bis 25 Minuten auf die 2,5 Millionen Rollouts. Einmal gerechnet, keine Zwischenauswertung, kein Nachlegen. Rohdaten nach
  `docs/daten/zugpaare/`.
- **Genauigkeit der Paarquoten, grob geschätzt:** Streut die Trefferquote je Entscheidung um 35 Prozentpunkte (Annahme), ist das halbe Intervall bei 600 Entscheidungen
  rund 3, bei 300 rund 4 und bei 100 rund 7 Punkte breit.
- **Genauigkeit von 5a, grob geschätzt:** Weicht die Suche in 17 bis 25 % ab, wie in den Pilotpartien gegen GNU Go (`docs/muster-endspiel-spiel.md`, andere
  Bedingungen), und sind davon zwei Drittel entscheidbar (Annahme), kommt das heraus:

| | B | zusätzliches C1 | gesamt |
|---|---:|---:|---:|
| Abweichungen | 108 bis 159 | 310 bis 456 | 418 bis 615 |
| davon entscheidbar | 72 bis 106 | 207 bis 304 | 279 bis 410 |
| halbes Intervall in Prozentpunkten, ohne Abhängigkeit in den Gruppen | rund 10 bis 12 | rund 6 bis 7 | rund 5 bis 6 |

  In einer Archivgruppe stecken bis zu 30 Entscheidungen. Die Intervalle werden deshalb eher breiter.

## 9. Vorab bekannt

- **Alle Zahlen aus Nachtrag 5 der Messlatte**, auch die Aufschlüsselung nach Zeitpunkt, Herkunft und Farbe. Aus ihnen ist die Frage entstanden.
- **`ohne Übertragung`** ist schon gerechnet: Ohne `deathTransfer` ändert sich die Quote in B um −0,2 und in C3 um −0,0 Prozentpunkte. Für diesen Teil bringt Frage 3
  also nur „allein“ und die Aufschlüsselung neu.
- **2a ist nicht ganz unbekannt:** Mit den ersten 8 Rollouts waren es 49,6 %, mit allen 64 dann 52,6 %. Dass die Kurve dort eher steigt, ist also zu erwarten. Zu 2b ist
  nichts bekannt.
- **Angesehen für diesen Entwurf:** Feldnamen, Typen und Längen der Rohdaten. Keine Verteilung und keine neue Quote. Auch die Besetzung der Klassen in Frage 1 ist nicht
  gezählt, die Grenzen sind ohne Blick darauf gesetzt. Für die zusätzlichen Entscheidungen sind Herkunft, Farbe, Zeitpunkt, Gruppen und Überschneidung mit B gezählt,
  nur anhand der Kennungen. Wie oft die Suche abweicht, ist nicht gezählt.
- **Technisch geprüft an einer einzigen Entscheidung**, lokal, Ausgabe nur „gleich“ oder „ungleich“: Suche und alle 2 048 Rollout-Werte kamen genau wieder, die sechs
  Teile ergaben an jedem Brett genau `evaluateBoard`. An 520 Brettern derselben Entscheidung kehrte der Farbtausch die Teile genau so um wie in §6 Nr. 6. Im Lauf mit
  512 Rollouts waren die ersten 64 genau die gespeicherten.

## 10. Reviews vom 24.12.2026

### Erstes Review

**Entschieden von Hazeberry:** Rollouts wiederholen ja, mit vollständiger Prüfung. Größenklassen und die Grenze von 10 Punkten ja, explorativ. 5 Prozentpunkte beim Rauschen
nein. Zwei getrennte Gos, eines für die Umsetzung und eines für die Rechnung.

**Fünf Befunde, alle nachgeprüft und bestätigt:**

1. **Farbtausch falsch festgelegt.** Der Entwurf verlangte, dass jeder Teil sein Vorzeichen wechselt. Die Freiheitsteile tauschen aber auch die Rollen. An den 520
   Brettern aus §9 war die alte Regel verletzt, ein richtiger Lauf wäre also ungültig geworden. Die neue gilt dort überall.
2. **Die Rauschformel täuscht ein Signal vor.** Gegenbeispiel: 4 % der Paare immer richtig, 96 % reiner Zufall. Wahr sind 52 %, mehr Rollouts ändern nichts, die Formel sagt
   60 %. Mit anderen Anteilen wächst der Fehler auf über 12 Prozentpunkte. Ersetzt durch die direkt gemessene Kurve.
3. **J konnte weiter eigenes Wissen vortäuschen.** Deshalb 80 Klassen und Nachahmer als Negativkontrolle. Auch das umgekehrte Signal zählt jetzt als Information.
4. **Stellungspaare nicht gleich behandelt.** KataGo bekam verschiedene Eingaben, das steht jetzt in §7. Verglichen wird nur noch an gemeinsamen Zeitpunkten mit gleicher
   Zusammensetzung.
5. **Die echte Suche fehlte.** Das ist jetzt Frage 5.

### Zweites Review

**Entschieden von Hazeberry:** beide Erweiterungen ja, also 512 Rollouts in Frage 2 und die fehlenden KataGo-Urteile für 5a. Umsetzung und Rechnung bleiben getrennte
Freigaben.

1. **Frage 4, Negativkontrollen für absolutes Startgewicht und Rang.** Der Einwand war berechtigt: An künstlichen Zahlen bekam ein Bewerter ohne eigenes Wissen darüber
   bis zu rund +11 Prozentpunkte J.
   - **Dafür sind die 17 Nachahmer der vorigen Fassung ersetzt, nicht nur ergänzt.** Sie folgten dem Startgewicht ab einer festen Grenze. Um Betrag und Rang erweitert,
     lag die Latte in künstlichen Läufen, in denen die Verlässlichkeit am Betrag hängt, zu hoch: Ein Bewerter mit echtem Wissen (53 % der Paare richtig, J +6) fiel in
     24 von 24 Läufen durch. Einer ohne Wissen, der bei großem Startgewicht folgt und bei kleinem widerspricht, kam dagegen in 4 von 24 durch.
   - **Die drei neuen** erkannten den ersten immer und ließen den zweiten nie durch. Ein Bewerter, der nur nach Rang folgt, bekam in 39 von 1 626 Läufen fälschlich
     „trifft zu“, das sind 2,4 %. Erwartet sind 2,5 %.
   - **Die Lesart** ist auf diese drei begrenzt (§5).
2. **Unbesetzte Teilgruppen** haben jetzt eigene Regeln (§4, „Unbesetzte und dünne Teilgruppen“).
3. **Frage 5 ist geteilt.** 5a ist die Hauptfrage, die Mindestfallzahl zählt nur entscheidbare Fälle, und 5a und 5b dürfen einander widersprechen.
4. **Frage 2 hat zwei Bereiche**, 16 bis 64 und 128 bis 512. Die Mindestwirkung gilt erst als belegt, wenn das ganze Intervall bei 2 oder darüber liegt. Vorher reichte der
   Schätzwert.

### Drittes Review

**Entschieden von Hazeberry:** Die drei neuen Nachahmer und die strengere Mindestwirkung bleiben. 5a wird um C1 erweitert, mit B, zusätzlichem C1 und Gesamtauswertung
getrennt.

1. **Ungleiche Farben im Archiv.** Bestätigt, und dahinter steckte ein größerer Fehler im Vorschlag: In 318 der 636 Archivstellungen aus C1 wäre nicht die KI am Zug
   gewesen, sondern ihr Gegner. Behoben an der Quelle statt mit Gewichten: Bei Weiß wird die Stellung einen Halbzug später genommen, wie in B. Dadurch überschneiden
   sich 32 Stellungen mehr mit B, aus den vorgeschlagenen 1 857 zusätzlichen werden 1 825.
2. **Zusätzliche Spielphasen.** Bis 200 und ab 240 werden getrennt geprüft, B und C1 zusätzlich an den gemeinsamen Zeitpunkten verglichen. Spricht ein Teil gesichert
   gegen die Gesamtauswertung, ist 5a „offen“.
3. **Bootstrap-Regeln** haben einen eigenen Abschnitt in §4, auch für Nachahmer und ungültige Ziehungen. Ungültige Ziehungen zählen jetzt gegen jede Aussage. Vorher
   wären bis zu 5 % einfach weggefallen.

### Viertes Review

**Entschieden von Hazeberry:** Die Verschiebung um einen Halbzug, das Veto und der zusätzliche Rechenaufwand sind genehmigt. Nach den ersten zwei Punkten hier sah Hazeberry keinen
weiteren methodischen Änderungsbedarf. Der dritte ist eine Klarstellung dazu.

1. **Gemeinsame Gruppen.** Die Nachfrage hat zwei Fehler gefunden. Die 354 stimmten nur für B und das **zusätzliche** C1, im Text stand aber „B und C1“. Und bei den gezogenen Gruppen war
   eine zu viel: Ihre einzige Stellung ist eine der drei, an denen die Engine nicht sucht. Mit 1 510 statt 1 509 Gruppen ergeben sich rechnerisch 377 gemeinsame für B und das
   verwertbare C1, richtig sind 378. Jetzt stehen alle Mengen in einer Tabelle in §4.
2. **Fehlendes Intervall bei einem Teil mit Veto.** Es zählt als Veto, 5a ist dann „offen“ mit dem Zusatz „nicht prüfbar“.
3. **Das Veto ist kein statistischer Nachweis** verschiedener Wirkungen. Das steht jetzt ausdrücklich in §4 und §7. Dazu kommt der direkte Vergleich der beiden Teile je Aufteilung,
   nur beschreibend.

## 11. Nachtrag 1: Umsetzung (25.12.2026)

Hazeberrys Go vom 25.12.2026 gilt für Werkzeug, Workflow und Tests, ausschließlich mit künstlichen Testdaten. **Gerechnet ist nichts, für die Rechnung gibt es weiter kein Go.** §1 bis §10
sind unverändert, geändert ist nur die Statuszeile oben.

**Dateien:** `auswertung/zugpaare/` (`plan.js` Material und Zahlen, `engine.js` die sechs Teile, `statistik.js` Bootstrap, `fragen.js` Fragen und Lesarten, `bericht.js` Gültigkeit und Text,
`lauf.js` Ablauf), `.github/workflows/zugpaare.yml`, `tests/zugpaare.js`, `tests/zugpaare-gegenproben.js` und die künstlichen Daten in `tests/zugpaare-attrappe.js`. Am Werkzeug der
Messlatte und am Spiel ist nichts geändert.

**Ablauf im Workflow:** nur von Hand und nur auf `main`. Zuerst prüft ein eigener Job alle Prüfsummen und Zahlen aus §3 und §4. Schlägt er fehl, rechnet kein Teil. Dann zwölf Teile, je mit
der Gegenprobe der unveränderten Engine in eigenem Prozess, zuletzt Bericht und Ergebnisbranch. Bei „KEIN URTEIL“ ist der Lauf rot.

### Setzungen, die §4 bis §6 offen lassen

1. **Paare in 5b** sind wie im Grundmaß nur solche mit mindestens 2 Punkten Unterschied nach KataGo.
2. **1a** braucht 100 Entscheidungen in **beiden** Klassen, „ab 10“ und „2 bis unter 5“.
3. **Gleich große Klassen** in Frage 4: Gleiche Werte kommen immer in dieselbe Klasse. Bei vielen gleichen Werten sind die Klassen deshalb nicht genau gleich groß.
4. **J in den Aufschlüsselungen** benutzt dieselben 80 Klassen. Verlangt sind für die vorkommenden Zeitpunkte und Herkünfte wieder je 8 von 10 und zusammen 90 %.
5. **Beschreibende Unterschiede in 5a** (je Aufteilung und an den gemeinsamen Zeitpunkten) stehen nur da, wenn beide Seiten mindestens 20 entscheidbare Fälle haben.
6. **„Verschiedene Richtungen“ in 5a** heißt: Anteil über 50 % und Mittel unter 0 oder umgekehrt.
7. **Vollständigkeit:** Fehlt ein Datensatz oder eine Kopfdatei, ist einer doppelt oder gehört er nicht zum Plan, gilt der Lauf ebenfalls als ungültig.
8. **Farbtausch** (§6 Nr. 6): geprüft wird an den 100 Entscheidungen jeder geloste Kandidat, je das Brett nach dem Zug und die ersten 64 Endstellungen.
9. **Wiederholte Urteile** (§6 Nr. 9): Lehnt KataGo eines der 20 ab, ist der Lauf ungültig.

### Was die Tests nicht zeigen

- **Die Zahlen am echten Material sind nicht geprüft**, etwa 636, 1 825 und 1 509. Die Tests prüfen, dass jede dieser Zahlen verlangt wird und mit §3 und §4 übereinstimmt. Ob sie im Archiv
  zusammenkommen, zeigt erst der Lauf, im ersten Job und vor jeder Rechnung.
- **Das echte KataGo läuft in keinem Test**, nur eine Attrappe mit demselben Ein- und Ausgabeformat.
- **Die Protokolle** nennen kein Ergebnis und auch nicht, wie viele Urteile KataGo rechnet. Aus der Dauer eines Teils lässt sich das grob schätzen, und daran hängt, wie oft die Suche abweicht.

### Gegenproben

87 Fehler, jeder einzeln in eine Kopie des Werkzeugs eingebaut. `tests/zugpaare-gegenproben.js` verlangt, dass genau der genannte Test rot wird, und zwar mit der erwarteten Meldung. Ein
Absturz oder ein anderer Grund zählt nicht. Ohne eingebauten Fehler sind alle diese Tests an der Kopie grün. **Ergebnis: alle 87 gefunden.** Die ersten 48 Zeilen sind die Liste aus §6.

**Beim ersten Durchlauf blieben vier hängen.** Drei davon waren echte Lücken in den Tests, das Werkzeug war jeweils richtig:

- Der Test zum Veto übernahm die acht Teile aus dem Werkzeug. Ein falsch gebildeter Teil wäre nicht aufgefallen. Jetzt stehen sie im Test eigenständig.
- Der Test „5 Entscheidungen, nicht 5 Paare“ verdoppelte dasselbe Objekt und hätte beide Zählweisen durchgelassen.
- Bei den Teilen der Rollout-Enden war die Sicht nur an der Übertragung geprüft, und die war an diesen Stellungen null. Jetzt zählt der Test Steine und Gefangene selbst.
- Der vierte war nur ein falsch gesetzter Erwartungstext in der Gegenprobe (Regel 7, Zug).

Beim Bau fiel außerdem ein Fehler im Bericht auf: Die Kurve in Frage 2 zeigte statt der Stufen 1 bis 512 überall die Fallzahl. Er ist behoben und als Gegenprobe aufgenommen.

| Eingebauter Fehler | Datei | Test, der rot wird |
|---|---|---|
| Sicht der ziehenden Seite vertauscht: neue Urteile in 5a | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| Sicht der ziehenden Seite vertauscht: KataGo in B | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| Sicht der ziehenden Seite vertauscht: Bewerter nach dem Zug | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| Sicht der ziehenden Seite vertauscht: Ausgangsstellungen in 1b | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| Sicht der ziehenden Seite vertauscht: Teile der Rollout-Enden | `lauf.js` | Eine Entscheidung mit echter Engine: Rollouts des richtigen Kandidaten, aus Sicht der ziehenden Seite, Kennung aller vier Bewerter |
| Klassen nach dem Unterschied des Bewerters statt nach KataGo | `fragen.js` | Frage 1: Klassen nach KataGos Unterschied, eine leere Klasse bleibt unbesetzt |
| Stellungspaare über Schichtgrenzen | `fragen.js` | Frage 1b: Stellungspaare nur in derselben Schicht und nur aus verschiedenen Gruppen |
| Stellungspaare aus derselben Gruppe | `fragen.js` | Frage 1b: Stellungspaare nur in derselben Schicht und nur aus verschiedenen Gruppen |
| Blöcke mit gemeinsamen Rollouts | `fragen.js` | Frage 2: getrennte Blöcke, alle Stufen aus denselben 512 Rollouts |
| Schätzwert statt Untergrenze in Frage 2 | `fragen.js` | Mindestwirkung: jede Zeile der Tabelle aus §5, es zählt das Intervall und nicht der Schätzwert |
| 2a und 2b vertauscht | `fragen.js` | Frage 2: 2a ist der Bereich von 16 auf 64, 2b der von 128 auf 512 |
| 2a und 2b nur in den Aussagen vertauscht | `fragen.js` | Frage 2: 2a ist der Bereich von 16 auf 64, 2b der von 128 auf 512 |
| Klassen in Frage 4 ohne Zeitpunkt | `fragen.js` | Frage 4: 80 Klassen aus Zeitpunkt, Herkunft und Verhältnis, Felder der Nachahmer ohne Blick auf KataGo, unabhängig nachgerechnet |
| Klassen in Frage 4 ohne Herkunft | `fragen.js` | Frage 4: 80 Klassen aus Zeitpunkt, Herkunft und Verhältnis, Felder der Nachahmer ohne Blick auf KataGo, unabhängig nachgerechnet |
| Nachahmer mit Blick auf KataGo: Folgequote | `fragen.js` | Frage 4: 80 Klassen aus Zeitpunkt, Herkunft und Verhältnis, Felder der Nachahmer ohne Blick auf KataGo, unabhängig nachgerechnet |
| Nachahmer mit Blick auf KataGo: eigenes Wissen wird wegerklärt | `fragen.js` | Frage 4: eigenes Wissen trifft zu, gleichgerichtet; umgedrehtes Wissen trifft zu, umgekehrt |
| unbesetzte Klasse als 0 gezählt: Frage 1 | `fragen.js` | Frage 1: Klassen nach KataGos Unterschied, eine leere Klasse bleibt unbesetzt |
| unbesetzte Klasse als 50 % gezählt: Frage 1 | `fragen.js` | Frage 1: Klassen nach KataGos Unterschied, eine leere Klasse bleibt unbesetzt |
| unbesetzte Klasse als 0 gezählt: Frage 4 | `fragen.js` | Frage 4: J je Ziehung gleich einer einfachen zweiten Rechnung, leere Klassen fallen für Bewerter und Nachahmer weg |
| fehlende Seite einer Klasse als 50 % gezählt: Frage 4 | `fragen.js` | Frage 4: J je Ziehung gleich einer einfachen zweiten Rechnung, leere Klassen fallen für Bewerter und Nachahmer weg |
| leere Klasse nur beim Bewerter weggelassen | `fragen.js` | Frage 4: J je Ziehung gleich einer einfachen zweiten Rechnung, leere Klassen fallen für Bewerter und Nachahmer weg |
| in Frage 5 Besuche und Startgewicht vertauscht | `fragen.js` | Frage 5b: umgedreht heißt mehr Besuche bei kleinerem Startgewicht, Gleichstände zählen nicht, jede Entscheidung gleich viel |
| in Frage 5 Gleichstände mitgezählt | `fragen.js` | Frage 5b: umgedreht heißt mehr Besuche bei kleinerem Startgewicht, Gleichstände zählen nicht, jede Entscheidung gleich viel |
| „ähnlich“ in 5a als entscheidbar gezählt | `fragen.js` | Frage 5a: 99 entscheidbare Fälle bleiben offen, 100 ergeben ein Urteil; ähnliche zählen nicht dazu |
| neue Urteile aus 5a in 5b | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| neue Urteile aus 5a nur in 5b | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| Archivstellungen mit dem Gegner am Zug | `plan.js` | Plan: im Archiv ist immer die KI am Zug, Verschobenes liegt genau einen Halbzug später |
| Stellungen aus B in C1 doppelt gezählt | `plan.js` | Plan: keine Entscheidung doppelt, nichts aus B noch einmal in C1 |
| ein Veto übergangen: „uneinheitlich“ | `fragen.js` | Frage 5a: jeder der acht Teile kann ein Veto einlegen, 19 Fälle reichen dafür nicht |
| ein Veto übergangen: „nicht prüfbar“ | `fragen.js` | Frage 5a: ein Teil mit 20 Fällen ohne Intervall ist ein Veto, nicht prüfbar |
| ein Veto übergangen: Farben am Zug | `fragen.js` | Frage 5a: jeder der acht Teile kann ein Veto einlegen, 19 Fälle reichen dafür nicht |
| fehlendes Intervall als Zustimmung gewertet | `fragen.js` | Frage 5a: ein Teil mit 20 Fällen ohne Intervall ist ein Veto, nicht prüfbar |
| Unterschied zweier Teile als Veto gewertet | `fragen.js` | Frage 5a: der Unterschied zweier Teile ist nur beschreibend, weder Veto noch eigene Aussage |
| Unterschied zweier Teile als Aussage gewertet | `fragen.js` | Frage 5a: der Unterschied zweier Teile ist nur beschreibend, weder Veto noch eigene Aussage |
| Gruppen ohne verwertbare Stellung mitgezogen | `plan.js` | Plan: Gruppen ohne verwertbare Stellung werden nicht gezogen |
| ungültige Ziehungen weggelassen | `statistik.js` | Intervall: 249 ungültige Ziehungen ergeben eines, 250 keines; keine wird weggelassen oder ersetzt |
| ungültige Ziehungen durch gültige ersetzt | `statistik.js` | Intervall: 249 ungültige Ziehungen ergeben eines, 250 keines; keine wird weggelassen oder ersetzt |
| der größte Nachahmer nur einmal statt je Ziehung bestimmt | `fragen.js` | Frage 4: der größte Nachahmer wird in jeder Ziehung neu bestimmt |
| B und C1 mit verschiedenen Ziehungen | `fragen.js` | Frage 5a: B und C1 benutzen dieselben Ziehungen |
| ein Teil doppelt gezählt | `engine.js` | Zerlegung: sechs Teile von Hand gerechnet, Summe gleich evaluateBoard, Farbtausch tauscht die Freiheiten |
| ein Teil gar nicht gezählt | `engine.js` | Zerlegung: sechs Teile von Hand gerechnet, Summe gleich evaluateBoard, Farbtausch tauscht die Freiheiten |
| ein Teil doppelt abgezogen: Frage 3 in C3 | `fragen.js` | Frage 3: allein und ohne ihn, unabhängig nachgerechnet; in C3 vor dem tanh abgezogen |
| Gleichstand als Treffer | `fragen.js` | Paare: ab 2 Punkten nach KataGo, Gleichstand zählt halb, jede Entscheidung gleich viel |
| Rollouts eines anderen Kandidaten: im Lauf | `lauf.js` | Eine Entscheidung mit echter Engine: Rollouts des richtigen Kandidaten, aus Sicht der ziehenden Seite, Kennung aller vier Bewerter |
| Rollouts eines anderen Kandidaten: im Bericht | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| Bootstrap über Paare statt über Gruppen | `statistik.js` | Ziehungen: ganze Gruppen, Selbstspiel und Archiv getrennt, nicht einzelne Fälle |
| Ergebniszahlen trotz ungültigem Lauf | `bericht.js` | Regel 9: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Rohdaten trotz ungültigem Lauf | `bericht.js` | Dateien: ein gültiger Lauf schreibt Rohdaten, ein ungültiger weder Zahlen noch Rohdaten |
| Nachahmer weggelassen, nur gegen null geprüft (Betrag) | `fragen.js` | Frage 4: wer dem Startgewicht nur nach Betrag folgt, bleibt offen |
| Nachahmer weggelassen, nur gegen null geprüft (Rang) | `fragen.js` | Frage 4: wer dem Startgewicht nur nach Rang folgt, bleibt offen |
| umgekehrtes Wissen übersehen | `fragen.js` | Frage 4: eigenes Wissen trifft zu, gleichgerichtet; umgedrehtes Wissen trifft zu, umgekehrt |
| 71 besetzte Klassen reichen | `fragen.js` | Frage 4: 72 besetzte Klassen und 8 je Zeitpunkt und Herkunft reichen, weniger nicht |
| Klassen gelten ab 5 Paaren statt ab 5 Entscheidungen als besetzt | `fragen.js` | Frage 4: 72 besetzte Klassen und 8 je Zeitpunkt und Herkunft reichen, weniger nicht |
| Teilwerte in 1b nach Fallzahl statt gleich gewichtet | `statistik.js` | Frage 1b: sechs Teilwerte zählen gleich, 20 Entscheidungen und 20 Stellungen je Teilwert, sonst kein Gesamtwert |
| Stellungspaare nur mit dem Gewicht einer Seite gezogen | `statistik.js` | Quote, Paarmittel, Median und Verrechnung: jede Ziehung gleich einer einfachen zweiten Rechnung |
| Mindestfallzahl 100 übergangen | `fragen.js` | Frage 5a: 99 entscheidbare Fälle bleiben offen, 100 ergeben ein Urteil; ähnliche zählen nicht dazu |
| Veto schon ab 19 Fällen | `fragen.js` | Frage 5a: jeder der acht Teile kann ein Veto einlegen, 19 Fälle reichen dafür nicht |
| Mittel in 5a nur über entscheidbare Fälle | `fragen.js` | Frage 5a: drei Auswertungen mit Anteil, Mittel und Median, gegenläufig wird gemeldet; gemeinsame Zeitpunkte gleich gewichtet |
| umgedrehter Teil nur an der Differenz erkannt | `fragen.js` | Frage 3: ein absichtlich umgedrehter Teil wird gefunden, in B und in C3, und nur er |
| Aussage 5a nur aus B | `fragen.js` | Frage 5a: 99 entscheidbare Fälle bleiben offen, 100 ergeben ein Urteil; ähnliche zählen nicht dazu |
| Stufen der Rollout-Kurve durch Fallzahlen ersetzt (eigener Fehler, beim Bau gefunden) | `bericht.js` | Berichtstext: jede Aussage, jede Stufe, Intervalle mit Zahl der ungültigen Ziehungen, nichts Unlesbares |
| Regel 1 ausgebaut: Kopfdateien | `bericht.js` | Regel 1: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 1 ausgebaut: Dateien aus Prüfung 2 | `plan.js` | Regel 1: falsche Prüfsumme der Dateien aus Prüfung 2 bricht ab |
| Regel 2 ausgebaut: Zahlen aus §3 und §4 | `plan.js` | Regel 2: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 2 ausgebaut: 618 mit Paar | `bericht.js` | Regel 2: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 3 ausgebaut | `bericht.js` | Regel 3: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 4 ausgebaut: heutiger Bewerter und Kontrolle | `bericht.js` | Regel 4: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 4 ausgebaut: alle vier Bewerter | `bericht.js` | Regel 4: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 5 ausgebaut: Rollout-Enden | `bericht.js` | Regel 5: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 5 ausgebaut: Bretter | `bericht.js` | Regel 5: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 6 ausgebaut: im Bericht | `bericht.js` | Regel 6: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 6 ausgebaut: im Lauf, Freiheiten ohne Rollentausch | `engine.js` | Zerlegung: sechs Teile von Hand gerechnet, Summe gleich evaluateBoard, Farbtausch tauscht die Freiheiten |
| Regel 7 ausgebaut: Zug | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 ausgebaut: Q | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 ausgebaut: Folge der Simulationen | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 ausgebaut: Startgewichte | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 ausgebaut: fehlende Suche | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 8 ausgebaut: Prüfsummen von KataGo und Netz | `bericht.js` | Regel 8: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 8 ausgebaut: Antwort passt nicht zur Anfrage | `bericht.js` | Regel 8: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 8 ausgebaut: genau die fehlenden Urteile | `bericht.js` | Regel 8: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 8 ausgebaut: 5 % Absagen | `bericht.js` | Regel 8: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 9 ausgebaut | `bericht.js` | Regel 9: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 10 ausgebaut: Bewerter | `bericht.js` | Regel 10: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 10 ausgebaut: Startgewicht | `bericht.js` | Regel 10: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Vollständigkeit ausgebaut: fremder Datensatz | `bericht.js` | Vollständigkeit: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Vollständigkeit ausgebaut: doppelter Datensatz | `bericht.js` | Vollständigkeit: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| einzelne Absagen nicht genannt | `bericht.js` | Erlaubt sind einzelne Absagen von KataGo und verschobene Stellungen ohne Suche, beide werden genannt |

## 12. Nachtrag 2: Code-Review zu PR #596 (25.12.2026)

Hazeberry hat zwei Lücken in der Absicherung nachgewiesen, beide mit absichtlich eingebauten Fehlern. Einen Fehler in der regulären Berechnung hat das Review nicht gefunden. Beide Lücken sind
geschlossen, weiter nur mit künstlichen Daten. §1 bis §11 sind unverändert bis auf die Statuszeile oben.

### Befund 1: Frage 5a konnte unbemerkt verfälscht werden

Zu C1 sind die Startgewichte aus Prüfung 2 nicht gespeichert, und §6 Nr. 7 verglich sie deshalb nur in B. Mit lauter Nullen als Startgewichten in C1 zählte die Auswertung 22 statt 59 Abweichungen
und blieb „gültig“. Nachgestellt und bestätigt. Auch ein negatives Startgewicht und ein doppeltes Wurzelkind gingen durch.

**§6 Nr. 7 verlangt jetzt zusätzlich**, in B und in C1:

1. Jedes Wurzelkind steht genau einmal in der Liste.
2. Kein Startgewicht ist negativ.
3. Die Startgewichte ergeben zusammen 1, auf 0,000000001 genau.
4. Gespielt ist das Wurzelkind mit den meisten Besuchen, bei Gleichstand das erste in der Liste. So wählt die Engine.
5. Die erste Simulation ging an das größte Startgewicht, bei Gleichstand an das erste in der Liste (Fassung nach dem zweiten Review, siehe unten).

Die ersten vier hat Hazeberry vorgeschlagen. **Die fünfte ist ergänzt**, weil zwei vertauschte Startgewichte alle vier bestehen und trotzdem einen falschen Favoriten ergeben. Vor der ersten
Simulation haben alle Wurzelkinder denselben Wert, also entscheidet allein das Startgewicht. An den unverschobenen Stellungen ist die Folge der Simulationen schon gegen Prüfung 2 geprüft, dort
hängt der Favorit damit an gespeicherten Daten.

**Eine zu strenge Regel machte einen richtigen Lauf ungültig.** Deshalb sind alle fünf in der Engine nachgelesen und an 1 689 echten Suchen auf künstlichen Stellungen geprüft, ohne Verletzung. An
786 davon ist gezählt, wo der Favorit steht: 648-mal nicht am Anfang der Liste, dort zeigt sich Bedingung 5 wirklich. Die Summe wich in den übrigen 903 höchstens um 4,4 · 10⁻¹⁶ von 1 ab.

### Befund 2: Die zusätzlichen 448 Rollouts waren kaum geprüft

Der Test mit echter Engine verglich nur die ersten 64 der 512 Werte. Wurden sie achtmal wiederholt, blieb alles grün, und Frage 2b hätte einen ausbleibenden Nutzen gemeldet, den es nicht gibt. Jetzt
rechnet der Test an zwei Kandidaten jeden der 512 Werte an seiner eigenen Endstellung nach und verlangt acht verschiedene Blöcke.

### Beim Nacharbeiten selbst gefunden

Befund 2 warf die Frage auf, was sonst noch ungeprüft vom Lauf in die Auswertung wandert. Dazu wurde jedes weitergereichte Feld einzeln verfälscht. **Acht weitere Verfälschungen blieben grün:** der
Rang, Gruppe, Quelle und Zeitpunkt der Entscheidungen, dazu Gruppe, Quelle, Zeitpunkt und Farbe in 5a. An Zeitpunkt und Quelle hängen die Klassen in Frage 4 und die Vetos in 5a, an der Gruppe
jedes Intervall. Das Werkzeug war überall richtig, es hätte nur niemand gemerkt, wenn nicht. Ein neuer Test baut alle Eingaben der Auswertung ein zweites Mal auf und vergleicht sie Feld für Feld.

- Der Berichtstest zu „verschiedene Richtungen“ erkannte nur Namen ohne Leerzeichen und hätte „zusätzliches C1“ übersehen. Er prüft jetzt jede Auswertung einzeln.
- Die künstlichen Wurzellisten passten nicht zu den künstlichen Simulationen. Sie erfüllen jetzt alle fünf Bedingungen.
- Ein ungenutztes Feld mit dem Feldindex des Kandidaten ist aus der Eingabe entfernt.

### Zweites Review

Hazeberry hat beide Befunde als behoben bestätigt und eine Restlücke in der fünften Bedingung gefunden. Sie verlangte nur, dass die erste Simulation an **ein** größtes Startgewicht ging. Sind alle
Startgewichte in C1 gleich, trifft das immer zu: Die Abweichungen sanken von 56 auf 22, und der Lauf blieb „gültig“. Nachgestellt und bestätigt. Der Test mit echten Suchen fand die Verfälschung schon.

Jetzt rechnet Regel 7 die Auswahl der ersten Simulation genau wie die Engine nach (`mctsFPU + puctC · Startgewicht`, das erste größte gewinnt) und lässt keine Toleranz mehr zu. Ein Test vergleicht
beide Festwerte mit der Engine. An 929 echten Suchen auf künstlichen Stellungen hielt die Regel ohne Verletzung, 772-mal stand der Favorit dabei nicht am Anfang der Liste. Dazu vier Gegenproben.

### Was weiterhin offen bleibt

- **Im Lauf selbst prüft nichts die 448 zusätzlichen Rollouts an ihren Endstellungen.** Die Rohdaten enthalten nur die Werte. Die Sicherung ist der Test, nicht der Lauf.
- **An den verschobenen Stellungen gibt es nichts Gespeichertes.** Dort sind Zug und Q gegen die unveränderte Engine geprüft und die Wurzelliste nur in sich.

### Gegenproben

25 weitere Fehler, zusammen mit §11 sind es 112. **Ergebnis: alle 112 gefunden**, ohne eingebauten Fehler sind dieselben Tests grün. Bei zwei Zeilen aus §11 („Regel 7 ausgebaut: Zug“ und „Regel 10
ausgebaut: Startgewicht“) greift jetzt zusätzlich die neue Bedingung, dort ist die erwartete Meldung angepasst.

| Eingebauter Fehler | Datei | Test, der rot wird |
|---|---|---|
| Review: erste 64 Rollouts achtmal wiederholt | `lauf.js` | Eine Entscheidung mit echter Engine: Rollouts des richtigen Kandidaten, aus Sicht der ziehenden Seite, Kennung aller vier Bewerter |
| Review: erste 64 Rollouts achtmal wiederholt, im Bericht | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| Review: alle Startgewichte null | `lauf.js` | Echte Suchen: Die Wurzelliste stimmt in sich, jedes Feld kommt unverändert an |
| Review: Prüfung der Wurzelliste ausgebaut | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Sicht der ziehenden Seite vertauscht: Rollouts ab dem 65. | `lauf.js` | Eine Entscheidung mit echter Engine: Rollouts des richtigen Kandidaten, aus Sicht der ziehenden Seite, Kennung aller vier Bewerter |
| Startgewichte an das falsche Wurzelkind geschrieben | `lauf.js` | Echte Suchen: Die Wurzelliste stimmt in sich, jedes Feld kommt unverändert an |
| Regel 7 ausgebaut: doppeltes Wurzelkind | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 ausgebaut: negatives Startgewicht | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 ausgebaut: Summe der Startgewichte | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 ausgebaut: gespielter Zug nach Besuchen | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 aufgeweicht: bei Gleichstand gilt jedes Kind | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 zu streng: bei Gleichstand das letzte Kind verlangt | `bericht.js` | Erlaubt sind einzelne Absagen von KataGo und verschobene Stellungen ohne Suche, beide werden genannt |
| Regel 7 ausgebaut: erste Simulation am Favoriten | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 aufgeweicht: erste Simulation an irgendein größtes Startgewicht (zweites Review) | `bericht.js` | Regel 7: einzeln verletzt, KEIN URTEIL mit Grund und ohne Ergebniszahl |
| Regel 7 zu streng: erste Simulation am letzten größten Startgewicht verlangt | `bericht.js` | Künstlicher Lauf ist gültig: Sicht der ziehenden Seite, Grundmaß, 5a und 5b gleich einer zweiten Rechnung aus den Rohdaten |
| Regel 7 mit anderem Festwert als die Engine | `bericht.js` | Echte Suchen: Die Wurzelliste stimmt in sich, jedes Feld kommt unverändert an |
| alle Startgewichte gleich (zweites Review) | `lauf.js` | Echte Suchen: Die Wurzelliste stimmt in sich, jedes Feld kommt unverändert an |
| Rang im Los statt in der Wurzelliste | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| falsche Gruppe an den Entscheidungen | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| falsche Quelle an den Entscheidungen | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| falscher Zeitpunkt an den Entscheidungen | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| falsche Gruppe in 5a | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| falsche Quelle in 5a | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| falscher Zeitpunkt in 5a | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |
| falsche Farbe in 5a | `bericht.js` | Eingaben der Auswertung: jedes Feld gleich einem zweiten Aufbau aus Material und Rohdaten |

## 13. Nachtrag 3: Ergebnis der Rechnung (25.12.2026)

Schritt 3.2, nach Hazeberrys „Go für Schritt 3.2“. Der Lauf ist **gültig**. §1 bis §12 sind unverändert bis auf die Statuszeile oben. **Alles hier ist explorativ:** „Trifft zu“ ist keine Bestätigung,
„offen“ heißt nicht „kein Effekt“. Bei 21 Aussagen ohne Korrektur ist mit einem Zufallstreffer zu rechnen (§5).

- **Lauf:** [Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51800349886) auf `41e8576d98be26a42159fe7ee13778400d246441`, 15:33 bis 15:49 Uhr MEZ, 14 Jobs mit zusammen rund
  2,1 Runner-Stunden. Geschätzt waren 2 bis 3. Einmal gerechnet, kein Teil wiederholt.
- **Umfang:** Alle Zahlen aus §3 und §4 kamen am echten Material genau heraus, das war bis dahin offen (§11). 636 Entscheidungen in B, davon 618 mit Paar, 1 913 Ausgangsstellungen und 2 461
  Entscheidungen in 5a. KataGo lehnte nichts ab, und an jeder verschobenen Stellung hat die Engine gesucht.
- **KataGo als Maßstab:** An 20 wiederholten Urteilen weicht es im Mittel um 0,05 Punkte von sich selbst ab, erlaubt war 1.
- **Daten:** `docs/daten/zugpaare/lauf1/`, unverändert vom Ergebnisbranch, mit Bericht, allen Teilgruppen und Rohdaten.

### Lesarten

Trefferquoten in Prozent, Differenzen in Prozentpunkten, dahinter das 95-%-Intervall. Keine einzige Ziehung war hier ungültig.

| Aussage | Größe | Wert | Lesart |
|---|---|---:|---|
| 1a, B | Trefferquote ab 10 Punkten minus 2 bis unter 5 | +0,6 [−3,2; +4,4] | offen |
| 1a, C3 | dasselbe | −3,7 [−7,7; +0,5] | offen |
| 1b, B | Zugpaare minus Stellungspaare, 10 bis unter 20 Punkte | −5,8 [−11,0; −0,5] | trifft zu |
| 2a, C3 | Zuwachs von 16 auf 64 Rollouts | +0,6 [+0,1; +1,1] | trifft nicht zu |
| 2b, C3 | Zuwachs von 128 auf 512 Rollouts | +0,4 [−0,2; +1,1] | trifft nicht zu |
| 4, B | J minus größter Nachahmer oder 0 | +5,8 [+2,9; +8,7] | trifft zu, gleichgerichtet |
| 4, C3 | dasselbe | +4,4 [+0,7; +7,9] | trifft zu, gleichgerichtet |
| **5a** | **Anteil „besser“ unter den entscheidbaren Abweichungen** | **48,5 [43,0; 54,2]** | **offen** |
| 5b | Anteil richtig umgedrehter Paare | 48,5 [43,9; 52,9] | offen |

Frage 3, die zwölf übrigen Aussagen. „Trifft zu“ hieße, dass der Teil in die falsche Richtung zieht:

| Teil | B: allein | B: ohne ihn, Differenz | Lesart B | C3: allein | C3: ohne ihn, Differenz | Lesart C3 |
|---|---:|---:|---|---:|---:|---|
| Gefangene | 49,3 [48,8; 49,7] | +0,6 [+0,3; +1,0] | offen | 49,7 [48,1; 51,3] | −0,2 [−1,3; +0,9] | offen |
| Steine | 49,3 [48,8; 49,7] | +0,1 [+0,0; +0,2] | offen | 49,7 [48,1; 51,3] | −0,5 [−0,8; −0,2] | trifft nicht zu |
| eigene Freiheiten | 48,4 [46,5; 50,3] | +3,4 [+1,0; +5,7] | offen | 47,5 [45,5; 49,4] | −0,2 [−1,8; +1,5] | offen |
| gegnerische Freiheiten | 54,9 [53,4; 56,4] | −2,6 [−3,5; −1,7] | trifft nicht zu | 54,6 [52,7; 56,4] | −2,4 [−3,8; −1,0] | trifft nicht zu |
| Übertragung | 50,2 [49,7; 50,8] | −0,2 [−0,7; +0,4] | offen | 51,0 [49,5; 52,4] | −0,0 [−1,1; +1,1] | offen |
| Benson | 50,0 [50,0; 50,0] | +0,0 [+0,0; +0,0] | offen | 49,9 [49,6; 50,2] | +0,0 [−0,0; +0,0] | offen |

In B gab es nur 93 entscheidbare Fälle zu „Gefangene“ und „Steine“ und keinen zu „Benson“, in C3 nur 36 zu „Benson“. Verlangt sind 100, diese vier bleiben schon deshalb offen.

### Was daraus folgt

- **Hauptfrage 5a, offen.** Die Suche weicht in 528 von 2 461 Entscheidungen vom Favoriten ab. 148-mal wird der Zug nach KataGo besser, 157-mal schlechter, 223-mal bleibt es unter 2 Punkten. Weder ein
  Nutzen noch ein Schaden ist belegt, kein Teil legt ein Veto ein. Vereinbar mit den Daten ist noch alles zwischen 43,0 und 54,2 %.
- **Mehr Rollouts heben die Trefferquote in C3 kaum.** Je Vervierfachung wächst die Trefferquote um weniger als die 2 Prozentpunkte Mindestwirkung, von 16 auf 64 ebenso wie von 128 auf 512. Mit allen 512 sind es
  53,6 %.
- **1b trifft zu, aber knapp.** Die Obergrenze liegt bei −0,5. Außerdem sind die Stellungspaare in dieser Klasse im Mittel 14,9 Punkte auseinander, die Zugpaare nur 13,0. Das dürfte die
  Stellungen etwas begünstigen. Der große Abstand „ab 10“ (−19,1) zählt nicht als Beleg: Dort stehen 15,0 Punkte gegen 49,8.
  Nach §5 könnte dem Bewerter eine Eigenschaft fehlen, die zeigt, was ein einzelner Zug verändert. Auch das ist nicht gemessen.
- **4 trifft in B und C3 zu, gleichgerichtet.** Abstand, absolutes Startgewicht und Kandidatenrang erklären je für sich nicht, wie der Bewerter ordnet. Nach §5 könnten Bewerter und Startgewicht
  zusammen besser ordnen als das Startgewicht allein. Gemessen ist das nicht.
- **Kein Teil des Bewerters zieht belegt in die falsche Richtung.** Die gegnerischen Freiheiten nützen in B und C3, die Steine in C3. (Für die Freiheiten in C3 eingeschränkt, siehe §14.)

Für die Muster in §5 mit 5a und 5b passt keine Zeile, beide sind offen.

### Beobachtungen, nachträglich und ohne Urteil

- **Eigene Freiheiten:** In B ordnet der Bewerter ohne sie besser (+3,4), allein liegen sie aber nicht ganz unter 50 %. In C3 ist es umgekehrt: Allein liegen sie ganz darunter (47,5 [45,5; 49,4]),
  ein Vorteil durch Weglassen ist aber nicht nachgewiesen (−0,2 [−1,8; +1,5]). Die Bedingung aus §5 ist also in keinem der beiden Fälle erfüllt. Am größten ist der Unterschied bei Zeitpunkt 200, in B
  mit +13,3 [+8,3; +18,3] und in C3 mit +4,2 [+0,9; +7,2]. Die Zeitpunkte sind nicht eigens gegeneinander geprüft. Bei Widersprüchen zählt C3 mehr (§7). (Für C3 eingeschränkt, siehe §14.)
- **Gefangene in B:** Beide Intervalle erfüllen die Bedingung für „falsche Richtung“, es fehlt nur an der Fallzahl (93 statt 100). In C3, wo dieser Teil an 549 Entscheidungen einen Unterschied macht,
  ist weder das eine noch das andere nachgewiesen (ohne ihn −0,2 [−1,3; +0,9], allein 49,7 [48,1; 51,3]).
- **Das J unterscheidet sich beschreibend nach Herkunft.** Gegen GNU Go sind es +18,3 [+11,3; +25,4] in B und +17,7 [+10,1; +24,7] in C3, im Selbstspiel nur +2,5 [−1,6; +6,4] und −2,0 [−6,9; +2,8]. Ein eigener
  Vergleich der Herkunftsgruppen fehlt. Ob das Ergebnis aus Frage 4 für jede Herkunft gilt, ist damit offen.
- **Späte Stellungen:** Ab Zeitpunkt 240 ist der Anteil „besser“ in 5a 39,5 [25,0; 55,0], bei nur 43 Fällen. In 5b fällt Zeitpunkt 200 mit 37,8 [28,9; 47,0] auf. Bei so vielen Teilgruppen kann beides
  Zufall sein.
- **Zwei Zahlen, die sich zu widersprechen scheinen:** Mit 8 Rollouts nennt §9 eine Quote von 49,6 %, die Kurve hier 51,8 %. In §9 sind es nur die ersten 8 Rollouts, hier ist es das Mittel über alle
  64 getrennten Blöcke zu 8. Ebenso bei 64 Rollouts: 52,6 % für die ersten, 52,9 % im Mittel über acht Blöcke.

### Hazeberrys Nachrechnung der Wurzelauswahl

Vor dem Merge von #596 hat Hazeberry unabhängig geprüft, ob die Engine an der Wurzel rechnerisch richtig auswählt. Claude hat das nicht wiederholt.

| Prüfung | Ergebnis |
|---|---:|
| Künstliche Stellungen mit echter Engine | 11, davon 4 verschoben |
| Nachgerechnete Wurzelentscheidungen | 1 320 |
| Abweichungen | 0 |
| Verfälschte Entscheidungen bei Simulation 2, 60 und 120 | 33 von 33 erkannt |
| Abschließende Zugwahl und Q | identisch |

- **Selbst aufgebaut:** Simulationswerte, Besuche und Wertsummen der Wurzelkinder, die RAVE-Statistik aus den gleichfarbigen Zügen im Suchpfad, RAVE-Mischung und PUCT-Auswahl vor jeder Simulation,
  Zugwahl und Q. Mittelbar ist damit auch geprüft, dass die Werte an der Wurzel richtig zurückgeschrieben werden.
- **Aus der Engine übernommen:** Wurzelkandidaten mit Startgewichten, Suchpfade, Endstellungen mit Gefangenen, die Parameter und `evaluateBoard`.
- **Was das nicht zeigt:** ob die Suche unterhalb der Wurzel richtig auswählt. Ein Fehler dort wäre in beiden Rechnungen enthalten und fiele nicht auf. Seltene Sonderfälle schließen 11 Stellungen nicht aus.

Für einen Auswahlfehler an der Wurzel als Ursache des offenen 5a gibt es damit keinen Anhaltspunkt.

### Was es nicht sagt

- **Nicht, dass die Suche nichts bringt.** 5a gilt für 120 Simulationen und nur für Züge, die vom Favoriten abweichen (§7).
- **Nichts über Spielstärke** und nichts über Züge außerhalb der Wurzelliste (§7).
- **Keine Ursache.** Welche Hypothese weiterverfolgt wird, ist die gemeinsame Auswertung in Schritt 4. Jede Messung danach braucht eine eigene Vorabfestlegung und ein eigenes Go.

## 14. Nachtrag 4: „Ohne ihn“ verschiebt in C3 auch das Niveau (25.12.2026)

Gefunden hat es Hazeberry im Review von PR #600. §1 bis §13 sind unverändert bis auf die Statuszeile und zwei Verweise in §13.

**Der Fehler im Aufbau:** In C3 wird der weggelassene Teil an jeder Endstellung vor dem tanh abgezogen (§4). Bei den beiden Freiheitsteilen ist das mehr als ein Weglassen. Sie zählen jeweils nur eine Seite und
machen deshalb mehrere hundert Punkte aus. Ohne sie rutschen alle Werte in den flachen Bereich des tanh, und schon das kann die Reihenfolge ändern. Beispiel und Größenordnung stehen in
`docs/eigene-freiheiten-vorabfestlegung.md` §2.

| | |
|---|---|
| **betroffen** | C3, „ohne ihn“, bei eigenen (−0,2) und gegnerischen Freiheiten (−2,4), samt allen Teilgruppen und den +4,2 bei Zeitpunkt 200 |
| **nicht betroffen** | B, weil dort jeder Kandidat nur einen Wert hat; die Spalten „allein“; alle übrigen Fragen |
| **vermutlich kaum betroffen** | die vier anderen Teile in C3, weil sie beide Seiten gegeneinander rechnen. In einer einzelnen lokalen Partie lagen sie im Mittel zwischen −59 und +60 Punkten. Dort drehte ein gleicher Abzug von 60 Punkten höchstens 1 von 28 Paaren, einer von 350 bis zu 4. |

**Was das ändert:**

- **Die zwölf Lesarten zu Frage 3 bleiben stehen.** Gerechnet ist, was in §4 festgelegt war. Nur die Deutung ist für zwei davon enger: Ob das Fehlen des Teils oder die Verschiebung wirkt, lässt sich nicht trennen.
- **„Die gegnerischen Freiheiten nützen in B und C3“** ist mit dieser Rechnung nur für B belegt. In C3 spricht noch dafür, dass sie allein zu 54,6 % [52,7; 56,4] richtig ordnen.
- **Die Auffälligkeit bei Zeitpunkt 200** steht in B weiter mit +13,3 [+8,3; +18,3]. Was in C3 ohne die Verschiebung übrig bleibt, ist nicht gerechnet. Das wäre eine Archivrechnung und bräuchte ein eigenes Go.
