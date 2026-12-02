<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Wirkung von `netzZugKontext` auf die Spielstärke (Vorabfestlegung)

**Stand: 02.12.2026, vor jeder Umsetzung und jedem Lauf. Status: festgelegt, nicht umgesetzt, nicht gelaufen.**
Hazeberry hat am 02.12.2026 „Go für die Vorabfestlegung zur netzZugKontext-Messung“ gegeben. Dieses Doc enthält
Vorgaben für Code, Workflow und Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung
und keines für einen Lauf. Es braucht drei weitere Worte von Hazeberry, je eines für §8 Schritt 1 (Archivrechnung),
Schritt 2 (Umsetzung) und Schritt 3 (Messlauf). Was nach dem Lauf kommt, steht als Nachtrag darunter; §1 bis §8
werden danach nicht mehr geändert.

## 1. Anlass und Frage

Seit #409 (Korrektur Gruppe 2, Befund 3) bekommt das Endspiel-Netz die Ebenen 11 (letzter Gegnerzug) und 12 (eigener
Zug davor) aus der Zugfolge wie in den Lehrdaten. Der Schalter `netzZugKontext` steht auf 1; 0 ist das alte Verhalten,
bitgleich getestet. Entschieden wurde das als Angleichung an die Lehrdaten, nicht nach Spielstärke
(`docs/korrektur-gruppe2-vorabfestlegung.md` §3). **Die Wirkung auf die Spielstärke ist offen.**

**Frage:** Spielt die Engine mit `netzZugKontext = 1` anders stark als mit 0, gemessen gegen GNU Go und Fuego ohne
Vorgabe? Die Messung soll auch zeigen, wie oft sich die beiden Einstellungen überhaupt unterscheiden.

## 2. Wo sich 0 und 1 unterscheiden können (am Code, Stand `9811938`)

`endspielNetzWurzel` (index.html) rechnet erst ab Zug 80 (`mc >= endspielNetzAb`) und nur an der Wurzel.

| | Ebene 11 | Ebene 12 |
|---|---|---|
| 0 (alt) | `lastMove`: der letzte gesetzte Stein | eigener letzter Zug aus dem Gedächtnis der Engine, nur wenn er zwei Züge zurückliegt, sonst leer |
| 1 (neu) | Gegnerzug aus der Zugfolge, Pass = leer | eigener Zug davor aus der Zugfolge, Pass = leer |

In Partien, in denen die Engine alle eigenen Züge selbst spielt (so in `gnugo-duell.js` und im Harness ab dem leeren
Brett), folgt daraus: **Die Eingabe unterscheidet sich genau dann, wenn der Gegner unmittelbar vorher gepasst hat und
der Zug mindestens 80 ist.** Dann steht bei 0 der eigene letzte Stein in Ebene 11, bei 1 ist sie leer. Ebene 12 ist
in beiden gleich. Vorher sind die Partien beider Einstellungen bei gleichem Seed Zug für Zug gleich.

Daraus folgt die erwartete Größenordnung als **Hypothese**: Der Gegner passt meist erst am Ende, und die Engine passt
dann oft auch. Viele Paare werden ganz gleich sein, Unterschiede eher im Abräumen am Schluss. Eine kleine Wirkung und
wenige verschiedene Paare sind wahrscheinlich. Wie wenige, rechnet Schritt 1 (§3) vor dem Lauf aus.

Im Browser kommt ein zweiter Fall dazu (der eigene Vorzug stammt nicht von der Engine, etwa nach einem Farbwechsel);
diese Messung misst ihn nicht.

## 3. Schritt 1: Archivrechnung zur Häufigkeit (eigenes Go)

Auf den Partien von Arm D aus `docs/daten/muster-ohne-vorgabe/lauf1/` (`g-D.jsonl.gz`, `f-D.jsonl.gz`, je 480, Seed
226, ohne Vorgabe, 120 Simulationen): je Partie, ob es einen Zug ab 80 gibt, an dem die KI am Zug ist und der Gegner
unmittelbar vorher gepasst hat, und ab welchem Zug zuerst. Gezählt werden Partien und Stellen, je Gegner. Keine
Suchpartien, nur das Lesen der Zugfolgen. Die Engine war damals eine andere (vor #409); die Rechnung schätzt die
Häufigkeit, sie ersetzt keine Messung.

**Folge:** Die Zahl wird mit der Auflösung aus §6 berichtet. Liegt der Anteil der Partien mit mindestens einer solchen
Stelle gegen beide Gegner unter 10 % (unter 48 von 480), schlage ich vor, den Messlauf nicht zu starten, weil dann
höchstens einige Dutzend Paare überhaupt verschieden sein können. Die Entscheidung trifft Hazeberry.

## 4. Arme und Bedingungen (Schritt 3)

| Arm | `--ki` | Partien je Gegner |
|---|---|---:|
| **D** | – (`netzZugKontext` 1, Default) | 480 |
| **Z0** | `netzZugKontext=0` | 480 |

Wie in `docs/muster-ohne-vorgabe.md` §3, mit eigenem Seed:

- ohne Vorgabe, Komi 7,5, Farben wechseln je Partie (gerade Nummer: KI Schwarz); 120 Simulationen, Aufgabe der KI aus,
  der Gegner gibt nicht auf, bis 600 Züge; GNU Go Stufe 1 zählt am Ende nach Fläche (`final_score`);
- **Gegner g:** GNU Go Stufe 1, 16 Teile zu 30; **Gegner f:** Fuego (SVN r2038) mit 100 Spielen je Zug, GNU Go spielt
  mit und zählt, 8 Teile zu 60;
- **Seed 241**, noch nie benutzt. Gleicher Seed heißt je Partienummer derselbe Zufall der KI; gegen denselben Gegner
  sind die Partien von D und Z0 bis zur ersten Stelle aus §2 Zug für Zug gleich.
- **Selbstspiel, beschreibend:** Z0 gegen D mit `ab-harness.js`, beide 120 Simulationen, ohne Aufgabe, bis 600 Züge,
  Farben im Wechsel, 360 Partien in 12 Teilen zu 30, Seeds 20262801 + k − 1.
- Engine: die `index.html` des Commits, auf dem der Lauf startet; der Workflow schreibt ihn und die Prüfsummen der
  Engine-Blöcke in jedes Teilergebnis, und der Bericht verlangt ihn mit `--commit` für jeden Teil
  (`docs/korrektur-gruppe2-vorabfestlegung.md` §5).

## 5. Endpunkt und Entscheidung, vorab festgelegt

**Hauptwert: die gepaarte Siegbilanz**, je Gegner, gepaart nach Partienummer. Ein Paar ist **diskordant**, wenn genau
ein Arm gewinnt. Gezählt werden d₁ (D gewinnt, Z0 verliert) und d₀ (Z0 gewinnt, D verliert). Test: exakter McNemar
(zweiseitiger Binomialtest von d₁ gegen d₀ mit p = ½). Zwei Gegner, also **α = 0,025 je Gegner** (Bonferroni).
Dazu das Clopper-Pearson-Intervall (97,5 %) für den Anteil d₁ / (d₁ + d₀) und die Zahl der konkordanten Paare. Ein
Gleichstand (Komi 7,5 macht ihn unmöglich) zählt nicht als Sieg.

| Ergebnis | Folge |
|---|---|
| D gegen beide Gegner signifikant besser | „1 ist stärker“ belegt; Default bleibt 1 |
| D gegen einen signifikant besser, gegen den anderen nicht signifikant schlechter | „1 ist stärker“ gegen diesen Gegner belegt; Default bleibt 1 |
| Z0 gegen mindestens einen Gegner signifikant besser | Befund „1 kostet Spielstärke“; Default bleibt 1 bis zu Hazeberrys Entscheidung, ich lege die Daten und einen Vorschlag vor |
| sonst | „keine Wirkung nachgewiesen“; das Intervall nennt, welche Anteile ausgeschlossen sind. Kein „wirkungslos“ |

Die Messung ändert den Default nicht selbst; er ist aus einem Regelgrund gesetzt (§1).

**Nebenwerte, beschreibend, ohne Urteil:** Endstand D − Z0 nach GNU Gos Zählung je Gegner (Mittel, SD, 97,5-%-t-
Intervall und exakter Vorzeichentest der von 0 verschiedenen Differenzen); dasselbe je Farbe der KI; Siege beider Arme;
Selbstspiel: Siegrate von Z0 gegen D mit Clopper-Pearson (95 %).

**Protokoll der ersten Unterschiede** je Paar und Gegner:
- *Eingabe:* der erste Zug ab 80, an dem die KI am Zug ist und der Gegner unmittelbar vorher gepasst hat (aus der
  Zugfolge von D; bis dahin sind beide Partien gleich, §2);
- *Zug:* der erste Zug, an dem sich die Zugfolgen von D und Z0 unterscheiden;
- Anteil der Paare mit verschiedener Eingabe, mit verschiedenem Zug und mit verschiedenem Ergebnis.

## 6. Auflösung, vorab gerechnet

Die Kraft hängt nur an der Zahl der diskordanten Paare n_d = d₁ + d₀. Der zweiseitige exakte Test zu α = 0,025 braucht
bei n_d = 20 mindestens 16 zu 4, bei n_d = 40 mindestens 28 zu 12, bei n_d = 80 mindestens 51 zu 29 (das sind
Anteile von 80 %, 70 % und 64 % für einen Arm; exakt gerechnet, p = 0,012, 0,017 und 0,018). Wie groß n_d wird, ist unbekannt; nach §2 erwarte ich es klein
(Hypothese). Schritt 1 gibt eine Obergrenze: Kein Paar ohne Stelle aus §2 kann diskordant sein. Der Bericht nennt die
Grenzen gerechnet, nicht geschätzt.

## 7. Gültigkeit

Nur zwei Zustände. **Ungültig** (Bericht „KEIN URTEIL“ mit Grund, Lauf rot), wenn:

1. ein Teil fehlt, doppelt ist, einen anderen Seed, ein anderes `--ki` oder einen anderen Commit trägt;
2. **Probe:** in einem Paar sich die Zugfolgen von D und Z0 vor der ersten Stelle aus §2 unterscheiden, oder ein Paar
   ohne solche Stelle nicht Zug für Zug und im Endstand gleich ist. Das hieße, dass sich die Arme anders unterscheiden
   als in §2 hergeleitet, oder dass der Lauf nicht reproduzierbar ist;
3. mehr als 5 % der Paare eines Gegners abgebrochen sind oder am Zuglimit enden (sie fallen samt Partner heraus; bis
   5 % nennt der Bericht die Zahl).

Sonst gültig. Kein Teil wird nachgespielt, um ein Ergebnis zu ändern; ein technischer Abbruch darf einmal identisch
wiederholt werden.

**Kontrolle, beschreibend:** Z0 gegen GNU Go mit Seed 226, Partien 1 bis 20, gegen Arm D von `muster-ohne-vorgabe`
Lauf 1. Erwartet Zug für Zug gleich, außer wo seitdem geänderte Teile greifen (Superko nach #409, weitere Änderungen
seit `e40d82e`). Eine Abweichung macht die Messung nicht ungültig; der Nachtrag nennt sie.

## 8. Ablauf und Dauer

1. **Archivrechnung (§3)**, nach eigenem Go, lokal oder in Actions; Ergebnis als Nachtrag hier.
2. **Umsetzung**, nach eigenem Go, eigener PR: `auswertung/komponenten/arme-z.sh` (D, Z0), Workflow
   `netz-zugkontext.yml` nach dem Muster von `muster-ohne-vorgabe.yml` (Seed 241, Kontrolle, Selbstspiel),
   Auswertung nach §5 bis §7 (McNemar, Clopper-Pearson, Probe, erste Unterschiede). Tests: eine Attrappe, an der die
   Probe aus §7 Punkt 2 grün und bei einem früheren Unterschied rot ist; ein kurzer Test, dass D und Z0 gegen eine
   GTP-Attrappe bis zur ersten Gegnerpass-Stelle ab 80 gleich spielen und dort die Ebene 11 verschieden ist; die
   Tests der Gültigkeitsregeln. Prüfsummen der Engine-Blöcke ändern sich nicht (kein Engine-Code).
3. **Messlauf**, nach eigenem Go, in GitHub Actions. Dauer, als Annahme hochgerechnet aus `muster-ohne-vorgabe`
   (41 Runner-Stunden für vier Arme gegen zwei Gegner und dreimal Selbstspiel): **rund 20 Runner-Stunden, bei bis zu
   20 Jobs gleichzeitig rund anderthalb Stunden**. Nicht gemessen.

## 9. Grenzen

- Gemessen wird nur der Fall nach einem Gegnerpass. Der Browser-Fall (eigener Vorzug nicht von der Engine) kommt in
  diesen Partien nicht vor.
- 120 Simulationen, ohne Vorgabe, zwei Gegner. Im Spiel rechnet die KI mehr; ob die Wirkung dort gleich ist, sagt die
  Messung nicht.
- Der Lokalitätsterm nach einem Pass (Distanzanker der Musterwertung) bleibt in beiden Armen gleich und ist eine eigene
  Frage.
