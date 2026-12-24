<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Warum ordnet der heutige Bewerter Zugpaare kaum besser als geraten? (Vorabfestlegung, explorativ)

**Stand: 24.12.2026. Status: Entwurf, nach zwei Reviews von Hazeberry überarbeitet (§10). Nichts umgesetzt, nichts gerechnet.**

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
- **Stellungen zum Vergleich:** die 1 913 Ausgangsstellungen aus C1 mit KataGos Vorsprung.
- **Ein Paar** sind wie bisher zwei Kandidaten derselben Entscheidung, zwischen denen KataGo mindestens 2 Punkte Unterschied sieht. Alles aus Sicht der Seite, die gezogen
  hat.
- **Bewerter und Engine:** Stand `910135b3e7acdc0dfc7849c7929c75c5f6f1601a`, wie in der Messlatte.
- **Keine neuen Partien.** Neue KataGo-Urteile gibt es nur für Frage 5a: die Stellung nach dem gespielten Zug und nach dem Favoriten, wo die Suche abweicht und ein
  Urteil fehlt. Anfrage, Netz, Konfiguration und 64 Besuche sind dieselben wie in Prüfung 2.
- **Rollouts werden wiederholt und verlängert.** Für Frage 3 werden die Endstellungen gebraucht, gespeichert sind nur ihre Werte. Das Werkzeug wiederholt deshalb
  dieselben 64 Rollouts mit demselben festen Zufall, und jeder gespeicherte Wert muss genau wiederkommen (§6 Nr. 4). Für Frage 2 läuft dieselbe Zufallsfolge weiter bis
  512 Rollouts. Alles andere in C3 bleibt bei den ersten 64.

## 4. Was gerechnet wird

**Grundmaß** ist die Paar-Trefferquote der Messlatte: je Entscheidung der Anteil richtig geordneter Paare, Gleichstand halb, dann das Mittel über alle Entscheidungen mit
mindestens einem passenden Paar.

**Intervalle:** 95 %, aus 10 000 Bootstrap-Ziehungen über ganze Gruppen wie in der Messlatte, Selbstspiel und Archiv getrennt gezogen. Alle Größen bekommen dieselben
Ziehungen, auch die Vergleichsstellungen.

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
oft ein Nachahmer folgt, steht an den Originaldaten fest. Welcher der größte ist, wird in jeder Ziehung neu bestimmt.

Alles in B und in C3, mit gleichem Gewicht je Entscheidung. Paare mit gleichem Startgewicht haben keine Reihenfolge, der man folgen könnte. Sie bleiben in Frage 4 weg
und werden gezählt.

### Frage 5: Verbessert die Suche das Startgewicht?

**Favorit** ist das Wurzelkind mit dem größten Startgewicht. Die Suche hat 120 feste Simulationen, wie in den Messungen.

**5a. Der gespielte Zug. Das ist die Hauptfrage.** Verglichen wird in allen 636 Entscheidungen der Zug der Suche mit dem Favoriten.

- **Abweichung:** Der Zug hat ein kleineres Startgewicht als der Favorit. Teilen sich mehrere Kinder das größte Startgewicht, ist der Zug zu einem davon keine
  Abweichung. Sonst gilt das erste von ihnen in der Wurzelliste als Favorit.
- **Urteil von KataGo** für Zug und Favorit: gespeichert, wenn der Kandidat unter den 8 gelosten ist, sonst neu gerechnet (§3).
- **Besser** heißt mindestens 2 Punkte besser als der Favorit, **schlechter** mindestens 2 Punkte schlechter, alles dazwischen **ähnlich**.
- **Entscheidbar** sind nur besser und schlechter. Beurteilt wird der Anteil „besser“ an ihnen.
- **Daneben, ohne Urteil:** Zahl der Abweichungen und der ähnlichen Fälle, dazu Mittel und Median des Unterschieds in Punkten über **alle** Abweichungen. Wenige große
  Fehler können viele kleine Verbesserungen aufwiegen. Zeigen Anteil und Mittel in verschiedene Richtungen, sagt der Bericht das ausdrücklich.

**5b. Umgedrehte Paare.** Das sind alle Paare unter den 8 gelosten Kandidaten, in denen der Kandidat mit dem kleineren Startgewicht am Ende **mehr** Besuche hat. In
welchem Anteil gibt KataGo den Besuchen recht, mit gleichem Gewicht je Entscheidung?

- Paare mit gleich vielen Besuchen oder gleichem Startgewicht zählen nicht mit.
- Die neuen Urteile aus 5a kommen hier nicht hinein. Sonst wären die Kandidaten nicht mehr gelost.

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
- **Leer nur in einer Bootstrap-Ziehung:** In Frage 4 fällt die Klasse in dieser Ziehung für alle weg. Sonst hat die Ziehung keinen Wert und wird nicht ersetzt.
  Betrifft das mehr als 5 % der Ziehungen, gibt es kein Intervall und die Aussage ist „offen“.
- **Mindestfallzahl 100, gezählt werden nur entscheidbare Fälle.** Darunter steht die Zahl da, aber die Aussage ist „offen“. Entscheidbar ist
  - in Frage 1 und 2 eine Entscheidung mit mindestens einem Paar in der Klasse,
  - in Frage 3 eine Entscheidung mit mindestens einem Paar, in dem sich der Teil unterscheidet,
  - in 5a eine Abweichung mit „besser“ oder „schlechter“,
  - in 5b eine Entscheidung mit mindestens einem umgedrehten Paar.
- **Aufschlüsselungen** mit weniger als 20 entscheidbaren Fällen nennen nur die Anzahl.

### Aufschlüsselung

Grundmaß, a, J, 5a, 5b und die Differenzen aus Frage 3 zusätzlich nach Zeitpunkt (80, 120, 160, 200) und Herkunft (Selbstspiel, GNU Go, Fuego), nur
beschreibend. Zeitpunkt 200 war in B mit 44,0 % schon vorher auffällig.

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
| **5a.** Weicht die Suche vom Favoriten ab, wird der Zug besser (**Hauptfrage**) | der Anteil „besser“ an den entscheidbaren Fällen ganz über 50 % liegt | er ganz unter 50 % liegt, der Zug also **schlechter** wird |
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
2. nicht genau 636 Entscheidungen, davon 618 mit Paar, und 1 913 Ausgangsstellungen zusammenkommen,
3. die bekannten Trefferquoten aus `ergebnis.json` nicht auf 10⁻¹² wiederkommen (heute, ohne Übertragung und Startgewicht in B, in C3 mit allen 64 und mit den ersten 8
   Rollouts),
4. ein wiederholter Rollout einen anderen Wert liefert als gespeichert, geprüft an allen Kandidaten der 618 Entscheidungen, allen 64 Rollouts und allen vier Bewertern,
5. die sechs Teile an irgendeinem Brett nicht genau den Wert von `evaluateBoard` ergeben,
6. ein Farbtausch an 100 gelosten Entscheidungen nicht genau das Erwartete ergibt. Bei festgehaltener Seite müssen Gefangene, Steine, Übertragung und Benson das Negative
   liefern. Die beiden Freiheitsteile tauschen dabei die Rollen: Die eigenen Freiheiten werden zum Negativen der vorher gegnerischen und umgekehrt,
7. eine wiederholte Suche nicht denselben Zug, dieselben Wurzelkinder mit denselben Startgewichten und dieselbe Folge der 120 Simulationen ergibt wie gespeichert,
8. KataGo, dessen Netz oder die Konfiguration andere Prüfsummen haben als in Prüfung 2, eine Antwort nicht zu ihrer Anfrage passt oder KataGo bei mehr als 5 % der
   Abweichungen kein Urteil liefert. Einzelne abgelehnte Fälle fallen weg und werden genannt,
9. KataGo an 20 gelosten, schon gespeicherten Urteilen im Mittel um mehr als 1 Punkt von sich selbst abweicht. In Stufe A waren es 0,1 bis 0,2.

| Datei in `docs/daten/bewertung-messlatte/pruefung2-lauf3/` | SHA-256 |
|---|---|
| `rohdaten.jsonl.gz` | `269fb7ed11277fe6bcd221792714222473ab722c70c8ab587a7b9a0a7b5529b5` |
| `ergebnis.json` | `973787d8be3e117a057caf0c20552b58157f06722745ab330c14e02eff19270d` |

**Die Tests müssen rot werden**, wenn man dem Werkzeug diese Fehler einbaut: Sicht der ziehenden Seite vertauscht; Klassen nach dem Unterschied des Bewerters statt nach
KataGo; Stellungspaare über Schichtgrenzen oder aus derselben Gruppe; Blöcke mit gemeinsamen Rollouts; Schätzwert statt Untergrenze in Frage 2; 2a und 2b vertauscht;
Klassen in Frage 4 ohne Zeitpunkt oder Herkunft; Nachahmer mit Blick auf KataGo; unbesetzte Klasse als 0 oder 50 % gezählt oder nur beim Bewerter weggelassen; in Frage
5 Besuche und Startgewicht vertauscht oder Gleichstände mitgezählt; „ähnlich“ in 5a als entscheidbar gezählt; neue Urteile aus 5a in 5b; ein Teil doppelt oder gar nicht
gezählt; Gleichstand als Treffer; Rollouts eines anderen Kandidaten; Bootstrap über Paare statt über Gruppen; Ergebniszahlen trotz ungültigem Lauf.

**Dazu künstliche Fälle mit bekannter Antwort:** Ein Bewerter gleich KataGo trifft überall 100 %. Ein Münzwurf hat J um null.
Ein Bewerter mit eingebautem Rauschen bekommt in Frage 2 „trifft zu“, einer mit festem Fehler nicht, und Hazeberrys Gegenbeispiel aus dem ersten Review (§10) auch
nicht. Ein absichtlich umgedrehter Teil wird in Frage 3 gefunden. Ein Bewerter, der dem Startgewicht nur nach Betrag oder nur nach Rang folgt, bekommt in Frage 4
„offen“, einer mit eigenem Wissen „trifft zu“, ein umgekehrter „umgekehrt“. Eine Suche, die immer KataGo folgt, bekommt in 5a und 5b „trifft zu“, eine, die ihm immer
widerspricht, „trifft nicht zu“. Ein Fall, in dem sie nur den Zug verbessert und das übrige Feld verschlechtert, bekommt 5a „trifft zu“ und 5b „trifft nicht zu“. 99
entscheidbare Fälle ergeben „offen“, 100 ein Urteil. Jede Zeile der Tabelle zur Mindestwirkung wird einmal getroffen.

## 7. Was ein Ergebnis nicht aussagt

- **Keine Bestätigung**, auch nicht bei „trifft zu“ (§1).
- **Keine Spielstärke.** Die Paar-Trefferquote ist nicht das, was die Suche am Ende braucht. In C3 war `deathTransfer` nicht zu erkennen, obwohl es im Spiel klar half
  (Messlatte, Nachtrag 5). Ein Term kann hier also schlecht aussehen und im Spiel trotzdem nützen.
- **B ist nicht der Einsatz im Spiel.** Dort bewertet `evaluateBoard` nur Stellungen am Ende der Rollouts oder am Blatt. Bei Widersprüchen zwischen B und C3 zählt C3
  mehr.
- **Nur Züge aus der Wurzelliste.** Wie gut der Bewerter Züge ordnet, die gar nicht auf der Liste stehen, bleibt offen.
- **KataGo ist der Maßstab, keine Wahrheit.** 64 Besuche streuen, bei kleinen Unterschieden wirkt das am stärksten. Klasse „2 bis unter 5“ ist davon am meisten betroffen.
- **Der Vergleich mit Stellungen (1b) hinkt an zwei Stellen.** In B bekam KataGo die ganze Zugfolge, in C1 nur Brett und Seite am Zug. An 636 Archivstellungen machte das im
  Mittel 0,1 Punkte aus, und KataGo sah immer dieselbe Seite vorn (Bericht zu Prüfung 2, C1). Für das Selbstspiel ist das nicht geprüft. Außerdem können Stellungspaare auch
  innerhalb einer Klasse größere Unterschiede haben als Zugpaare. Deshalb steht der mittlere Unterschied daneben.
- **Frage 4 kann eigenes Wissen nicht beweisen**, nur drei naheliegende Erklärungen ausschließen (§5).
- **Frage 5 gilt für 120 Simulationen.** Auf dem Handy sind es deutlich mehr. Und die Besuche hängen selbst am Startgewicht, umgedreht werden also vor allem knappe Paare.

## 8. Ablauf und Aufwand

Nach Hazeberrys Vorgabe vom 24.12.2026:

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Explorative Vorabfestlegung durch Claude | dieses Doc |
| 2 | Unabhängiges Review durch Hazeberry | zwei Durchgänge am 24.12.2026, eingearbeitet (§10) |
| 3 | Umsetzung und Archivrechnung, je mit eigenem Go | kein Go |
| 4 | Gemeinsame Auswertung, daraus eine gezielte Hypothese | – |
| 5 | Bei einem belastbaren Ansatz eine Bestätigungsmessung vorbereiten, mit eigener Vorabfestlegung und neuen Partien | – |

- **Umsetzung:** `auswertung/zugpaare/`, ein eigener Workflow und Tests als PR. Die Tests nutzen künstliche Daten. Suche, Rollouts und Statistik kommen aus dem Werkzeug
  der Messlatte, das selbst unverändert bleibt.
- **Rechnung:** in GitHub Actions, ohne GNU Go, zusammen geschätzt rund eine Runner-Stunde. Davon entfallen rund 12 bis 25 Minuten auf die 2,5 Millionen Rollouts und
  rund 15 bis 21 auf KataGo (7 Sekunden je Urteil in Prüfung 2). Einmal gerechnet, keine Zwischenauswertung, kein Nachlegen. Rohdaten nach `docs/daten/zugpaare/`.
- **Genauigkeit, grob geschätzt:** Streut die Trefferquote je Entscheidung um 35 Prozentpunkte (Annahme), ist das halbe Intervall bei 600 Entscheidungen rund 3, bei 300
  rund 4 und bei 100 rund 7 Punkte breit.

## 9. Vorab bekannt

- **Alle Zahlen aus Nachtrag 5 der Messlatte**, auch die Aufschlüsselung nach Zeitpunkt, Herkunft und Farbe. Aus ihnen ist die Frage entstanden.
- **`ohne Übertragung`** ist schon gerechnet: Ohne `deathTransfer` ändert sich die Quote in B um −0,2 und in C3 um −0,0 Prozentpunkte. Für diesen Teil bringt Frage 3
  also nur „allein“ und die Aufschlüsselung neu.
- **2a ist nicht ganz unbekannt:** Mit den ersten 8 Rollouts waren es 49,6 %, mit allen 64 dann 52,6 %. Dass die Kurve dort eher steigt, ist also zu erwarten. Zu 2b ist
  nichts bekannt.
- **Angesehen für diesen Entwurf:** Feldnamen, Typen und Längen der Rohdaten. Keine Verteilung und keine neue Quote. Auch die Besetzung der Klassen in Frage 1 ist nicht
  gezählt, die Grenzen sind ohne Blick darauf gesetzt. Für §11 ist gezählt, wie viele Stellungen B und C1 gemeinsam haben, nur anhand der Kennungen. Wie oft die Suche
  abweicht, ist nicht gezählt.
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

## 11. Noch offen: Reichen die Fälle für 5a?

**Mit 636 Entscheidungen wahrscheinlich nur knapp oder gar nicht.** Weicht die Suche in 17 bis 25 % ab, wie in den Pilotpartien gegen GNU Go
(`docs/muster-endspiel-spiel.md`, andere Bedingungen), sind das 108 bis 159 Abweichungen. Sind davon zwei Drittel entscheidbar (Annahme), bleiben 72 bis 106. Verlangt
sind 100. Die Hauptfrage könnte also „offen“ ausgehen, nur weil Fälle fehlen, und nachgelegt wird nicht.

**Vorschlag: 5a auch an den Ausgangsstellungen von C1 rechnen.** Ohne die 56, die schon in B stecken, sind das 1 857 weitere Entscheidungen aus
denselben Prüfdaten, zusammen 2 493.

| | nur B | B und C1 |
|---|---:|---:|
| Abweichungen bei 17 bis 25 % | 108 bis 159 | 424 bis 623 |
| davon entscheidbar bei zwei Dritteln | 72 bis 106 | 283 bis 415 |
| halbes Intervall, ohne Abhängigkeit in den Gruppen | rund 10 bis 12 Prozentpunkte | rund 5 bis 6 |
| Rechenzeit für KataGo | rund 15 bis 21 Minuten | rund 1,5 bis 2 Stunden |

- **Nur 5a** bekäme diese Stellungen, alle anderen Fragen blieben gleich. Die Regeln aus §4 bis §6 gälten unverändert, bis auf eine: Startgewichte sind dort nicht
  gespeichert. Die wiederholte Suche ließe sich also nur an Zug und Simulationsfolge prüfen.
- **Zusätzlich dabei:** die Zeitpunkte 100, 240 und 280 und damit auch späte Stellungen im Selbstspiel.
- **Die Mindestfallzahl zu senken** wäre die schlechtere Lösung. Mit 70 Fällen müsste der Anteil über rund 62 % oder unter rund 38 % liegen, um aufzufallen.

Ohne ein Ja bleibt es bei den 636.
