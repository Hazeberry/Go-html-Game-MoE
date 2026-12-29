# Vorabfestlegung: Gleich schwache Gruppen in der Zählung

**Stand: 29.12.2026. Status: ausgewertet, die neue Regel wird nicht übernommen (§8). Der Parameter bleibt aus, das Spiel zählt unverändert, der Befund bleibt offen.**

Befund Nr. 2 vom 25.12.2026 (`HANDOFF.md` §4). Go von Hazeberry am 29.12.2026 für die Liste der offenen Punkte, ohne Vorlage und ohne auf ein Review zu warten.

## 1. Befund

`toteSteineAmEnde` (`index.html`, Block `shared-go-logic`) entfernt am Partieende einen Verband nach dem anderen: jeweils den schwächsten, der nicht lebt (wenigste Augen, dann wenigste Freiheiten, dann wenigste
Steine, `docs/zaehlung.md` §2). Sind zwei genau gleich schwach, nimmt die Schleife den, den sie zuerst findet. Das ist der weiter oben links.

**Folge:** Dieselbe Stellung, gedreht oder gespiegelt, kann einen anderen Endstand ergeben. Betroffen sind die Schlusszählung (`resolveLifeAndDeath`), die Zählvorschau (`zaehlVorschau`) und die Schalter, die sie benutzen
(`resignVorschau`, `passNachGegnerpass`, beide Standard 0).

**Beispiel** (`tests/zaehlung-gleichstand.js`): ein Seki, zwei Gruppen mit je vier Steinen und denselben zwei Freiheiten. In acht Lagen zählt die App heute 271 oder 291 Punkte Vorsprung für Schwarz (Fläche, ohne Komi). Richtig
wären 281, weil im Seki beide stehen bleiben.

**Offen:** wie oft das in echten Partien vorkommt. Bekannt sind 3 von 1 197 Stellungen aus zehn Testpartien. Das klärt §4.

## 2. Neue Regel

> Ein Verband stirbt nur, wenn er auch dann noch der schwächste nicht lebende ist, nachdem alle anderen nicht lebenden Verbände entfernt sind, die höchstens so stark sind wie er.

- **Eindeutig schwächster Verband:** Es gibt keine anderen, die höchstens so stark sind. Er stirbt wie heute.
- **Gleichstand, beide tot** (etwa zwei Eindringlinge im selben Gebiet): Jeder ist auch ohne den anderen der schwächste. Beide sterben, wie heute.
- **Gleichstand im Seki:** Ohne den Gegner lebt jede der beiden Gruppen. Keine stirbt.
- **Gleichstand von eigenem und fremdem Einzelstein in einem Gebiet:** Ohne den fremden gehört der eigene zum Gebiet und lebt, umgekehrt nicht. Nur der fremde stirbt. Heute stirbt je nach Lage auch der eigene.
- **Stirbt in einer Stufe niemand,** kommt die nächststärkere dran. Nach jedem Tod wird neu gerechnet und wieder bei der schwächsten begonnen.

Alle Verbände einer Stufe, die sterben, sterben zugleich. Damit kommt die Reihenfolge der Felder nirgends mehr vor.

**Was die Regel nicht tut:** Seki allgemein erkennen. Sind die Gruppen im Seki ungleich stark, stirbt weiter die schwächere.

**Verworfen:**
- *Alle gleich schwachen entfernen.* Unabhängig von der Lage, nimmt aber im Seki beide Gruppen vom Brett.
- *Alle gleich schwachen stehen lassen.* Dann blieben auch tote Einzelsteine stehen und machten ein ganzes Gebiet neutral.
- *Ein festes Merkmal als Zusatzregel (etwa Abstand zum Rand).* Unabhängig von der Lage, aber ohne Grund aus dem Spiel. Es verschöbe die Willkür nur.

## 3. Umsetzung

`toteSteineAmEnde` hat einen fünften Parameter `gleichstand`, Standard **aus**. Kein Aufrufer setzt ihn. Die Berechnung der Verbände ist dafür in eine eigene Funktion gezogen, der Inhalt ist gleich geblieben.

- **Aus ist bitgleich:** Tot-Mengen an 300 Zufallsbrettern gleich dem Stand `ac843760`, dazu die 90 Bretter aus `tests/diagonalauge.js`.
- **An ist unabhängig von der Lage:** acht Lagen, je mit und ohne vertauschte Farben, an gezeichneten Stellungen und 60 Zufallsbrettern.
- Sechs absichtlich eingebaute Fehler fielen in den Tests auf.
- `mechanismus.js` und `diagonalauge-je-stellung.js` (`auswertung/zaehlung-mechanismus/`) suchen eine Zeile, die es nicht mehr gibt, und brechen mit einer Meldung ab. Sie brauchen die `index.html` von `ac843760` oder früher
  (`git show ac843760:index.html`).

**Offen eingeräumt:** Die erste Fassung der Regel fragte nur, ob der Verband ohne die anderen lebt. Eine gezeichnete Stellung (Seki neben einem Gebiet mit totem Stein) zeigte beim Entwerfen eine Schwäche. Daraus wurde die Fassung
in §2. Archivpartien waren daran nicht beteiligt.

## 4. Prüfung am Archiv

**Material:** alle ausgespielten Partien unter `docs/daten/` mit GNU Gos Endstand (Feld `endstand`, zwei Pässe am Ende, weder aufgegeben noch abgebrochen). Vorab nur gezählt: 186 Dateien, 43 726 Partien, davon **39 690
verschiedene** Zugfolgen. Die 3 500 Partien der Rohflächen-Messung haben ein anderes Format und sind nicht dabei.

**Rechnung:** Schlussstellung nachstellen und nach Fläche zählen, mit der heutigen Regel in acht Lagen, mit der neuen in acht Lagen und mit vertauschten Farben. Maßstab ist GNU Gos Stand. Dazu beschreibend die Stellung nach Zug 200.

**Ort:** GitHub Actions, `.github/workflows/zaehlung-gleichstand.yml`, nur von `main`, geschätzt unter 30 Minuten. Keine Partie, keine Suche, kein GNU Go. Kein Zufall, ein technisch gescheiterter Job darf identisch wiederholt werden.

## 5. Gültigkeit und Entscheidung

**Kein Urteil,** wenn eines zutrifft: Die Zahl der Dateien, Partien oder Ergebnisse weicht von §4 ab. Eine Partie lässt sich nicht nachstellen. Ein Stand fehlt. Die heutige Regel trifft GNU Gos Stand in weniger als der Hälfte der
Partien (dann sind die Daten vermutlich falsch gelesen, in `docs/zaehlung.md` §5 waren es 70 %).

**Betroffen** ist eine Partie, wenn der neue Stand von mindestens einer der acht Lagen der heutigen Regel abweicht. Ihr Gewinn ist die mittlere Abweichung von GNU Go über die acht Lagen heute minus die Abweichung neu.

**Die neue Regel wird übernommen, wenn alle drei Bedingungen gelten:**

1. Die Tot-Menge ist in allen 16 Varianten jeder Partie gleich.
2. Die betroffenen Partien werden mindestens so oft besser wie schlechter.
3. Die Summe der Gewinne ist nicht negativ.

Das ist bewusst kein Nachweis einer Verbesserung. Der Grund für die Änderung ist die Willkür aus §1, das Archiv soll nur einen Schaden ausschließen. Bei nur wenigen betroffenen Partien ist es ein schwacher Schutz, das steht dann so im
Ergebnis.

**Wird sie übernommen,** ist `gleichstand` für alle Aufrufer an, ohne Schalter im Dashboard. Wird sie es nicht, bleibt der Parameter aus und der Befund offen. Eine nachgebesserte Regel bräuchte dann andere Partien.

## 6. Grenzen

- GNU Go ist Maßstab, keine Wahrheit.
- Die Partien stammen von der KI gegen GNU Go und Fuego, nicht von Menschen. Viele teilen sich Startwerte und sind nicht unabhängig.
- Nur Fläche. Territory benutzt dieselbe Tot-Menge, wird aber nicht eigens verglichen.
- Nichts zur Spielstärke. Die Suche benutzt die Funktion nicht.

## 7. Ablauf

1. Dieses Doc mit Regel, Werkzeug, Workflow und Tests, Parameter aus.
2. Ein Lauf.
3. Ergebnis als Nachtrag, Daten unter `docs/daten/zaehlung-gleichstand/`, je nach §5 Umstellung oder nicht.

## 8. Nachtrag: Ergebnis (29.12.2026)

[Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/52455618177) auf `1534285df90e6a3e08acb598922b9f40036505aa`, 06:20 bis 06:23 Uhr MEZ. Der Lauf ist **gültig**. §1 bis §7 sind unverändert. Daten:
`docs/daten/zaehlung-gleichstand/lauf1/`.

**Entscheidung nach §5: nicht übernehmen.** Bedingung 2 ist verfehlt.

| Bedingung | Ergebnis | erfüllt |
|---|---|---|
| 1. Tot-Menge in allen 16 Varianten gleich | keine Ausnahme bei 39 690 Partien | ja |
| 2. betroffene Partien mindestens so oft besser wie schlechter | 11 besser, 23 schlechter, 9 gleich | **nein** |
| 3. Summe der Gewinne nicht negativ | +92,6 Punkte | ja |

**Wie groß das Problem ist:** Von 39 690 Schlussstellungen hängt der Stand heute bei 37 von der Lage ab (0,09 %), der Sieger bei 6 (0,02 %). Wo es vorkommt, ist der Unterschied groß: im Median 26 Punkte, höchstens 140. Nach Zug 200 sind es
436 von 38 167 Stellungen (1,1 %), dort betrifft es die Zählvorschau.

**Was nicht hilft:** Sieben der 23 Verschlechterungen kosten je nur 0,5 Punkte, und in der Summe liegt die neue Regel vorn. Bedingung 2 zählt aber Partien und keine Punkte, und sie stand vorher fest. Ich lege sie nicht nachträglich anders aus.

**Beobachtung, ohne Urteil:** In 28 der 37 Partien, in denen der Stand von der Lage abhängt, trifft eine der heutigen Lagen genau den Stand von GNU Go. Die neue Regel landet in 21 davon dazwischen. Vermutlich war dort nach GNU Go eine der
beiden Gruppen wirklich tot, während die neue Regel beide stehen lässt. Sie beseitigt die Willkür, erkennt aber nicht, welche Gruppe stirbt. Geprüft habe ich das an keiner einzelnen Stellung.

**Nachgerechnet:** Ein getrennt geschriebenes Skript kommt aus den gespeicherten Partien auf dieselben Zahlen für besser, schlechter, gleich und die Summe. Die Zählung der Stellungen selbst ist nicht unabhängig wiederholt.

**Folge:** Der Parameter `gleichstand` bleibt aus, der Befund bleibt offen. Eine nachgebesserte Regel bräuchte andere Partien (§5). Bei 6 betroffenen Siegern in 39 690 Partien ist das nicht dringend.
