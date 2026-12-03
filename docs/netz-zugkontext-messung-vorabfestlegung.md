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
Brett), folgt daraus: **Eine Gelegenheit für einen Eingabeunterschied gibt es nur, wenn der Gegner unmittelbar vorher
gepasst hat und der Zug mindestens 80 ist.** Dann stünde bei 0 der eigene letzte Stein in Ebene 11, bei 1 bliebe sie
leer. Ebene 12 ist in beiden gleich. Vor der ersten Gelegenheit sind die Partien beider Einstellungen bei gleichem Seed
Zug für Zug gleich.

**Gelegenheit ist nicht Unterschied** (Hinweis von Hazeberry, am Code bestätigt): Das Netz rechnet erst in
`_getAIMoveKern`, nachdem die Passentscheidungen gefallen sind. Passt die KI vorher, etwa weil ihr bester Zug unter
der Passschwelle liegt (`passMinMc*`) oder weil der Augenschutz keinen Zug übrig lässt, wird das Netz gar nicht
aufgerufen, und beide Einstellungen geben dieselbe Antwort. Ein **tatsächlicher Eingabeunterschied** liegt nur vor,
wenn `endspielNetzWurzel` an einer Gelegenheit wirklich rechnet. Das lässt sich nicht aus der Zugfolge ablesen; die
Engine muss es protokollieren (§8 Schritt 2).

Daraus folgt die erwartete Größenordnung als **Hypothese**: Der Gegner passt meist erst am Ende, und die Engine passt
dann oft auch. Viele Paare werden ganz gleich sein, Unterschiede eher im Abräumen am Schluss. Eine kleine Wirkung und
wenige verschiedene Paare sind wahrscheinlich. Schritt 1 (§3) schätzt die Zahl der Gelegenheiten vor dem Lauf.

Im Browser kommt ein zweiter Fall dazu (der eigene Vorzug stammt nicht von der Engine, etwa nach einem Farbwechsel);
diese Messung misst ihn nicht.

## 3. Schritt 1: Archivrechnung zur Häufigkeit (eigenes Go)

Auf den Partien von Arm D aus `docs/daten/muster-ohne-vorgabe/lauf1/` (`g-D.jsonl.gz`, `f-D.jsonl.gz`, je 480, Seed
226, ohne Vorgabe, 120 Simulationen): je Partie, ob es einen Zug ab 80 gibt, an dem die KI am Zug ist und der Gegner
unmittelbar vorher gepasst hat, und ab welchem Zug zuerst. Gezählt werden Partien und Stellen, je Gegner. Keine
Suchpartien, nur das Lesen der Zugfolgen.

Das sind **Gelegenheiten**, keine tatsächlichen Eingabeunterschiede (§2), und es sind andere Partien: Seed 226 statt
241, die Engine vor #409. Die Zahl ist deshalb nur eine **Schätzung für die Planung**, keine Obergrenze für den Lauf.
Eine feste Obergrenze gilt nur innerhalb derselben Partien; für den Lauf liefert sie dessen eigenes Protokoll (§6).

**Folge:** Die Zahl wird mit der Auflösung aus §6 berichtet. Liegt der Anteil der Partien mit mindestens einer
Gelegenheit gegen beide Gegner unter 10 % (unter 48 von 480), schlage ich vor, den Messlauf nicht zu starten, weil dann
vermutlich nur wenige Paare überhaupt verschieden sein werden. Die Entscheidung trifft Hazeberry.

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
  sind die Partien von D und Z0 bis zum ersten tatsächlichen Eingabeunterschied (§2) Zug für Zug gleich.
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
- *Gelegenheit:* der erste Zug ab 80, an dem die KI am Zug ist und der Gegner unmittelbar vorher gepasst hat (aus der
  Zugfolge);
- *Eingabe:* der erste Zug, an dem das Netz tatsächlich rechnet und die beiden Varianten der Ebenen 11 und 12
  verschieden sind (aus dem Protokoll der Engine, §8 Schritt 2);
- *Zug:* der erste Zug, an dem sich die Zugfolgen von D und Z0 unterscheiden;
- Anteil der Paare mit Gelegenheit, mit tatsächlichem Eingabeunterschied, mit verschiedenem Zug und mit verschiedenem
  Ergebnis; dazu die Zahl der Gelegenheiten, an denen das Netz nicht rechnete, und warum (Pass vor dem Netz).

## 6. Auflösung, vorab gerechnet

Die Kraft hängt nur an der Zahl der diskordanten Paare n_d = d₁ + d₀. Der zweiseitige exakte Test zu α = 0,025 braucht
bei n_d = 20 mindestens 16 zu 4, bei n_d = 40 mindestens 28 zu 12, bei n_d = 80 mindestens 51 zu 29 (das sind
Anteile von 80 %, 70 % und 64 % für einen Arm; exakt gerechnet, p = 0,012, 0,017 und 0,018). Wie groß n_d wird, ist unbekannt; nach §2 erwarte ich es klein
(Hypothese). Schritt 1 schätzt nur die Gelegenheiten in anderen Partien (§3). Eine feste Obergrenze gibt erst der
Lauf selbst: Ein Paar ohne tatsächlichen Eingabeunterschied kann nicht diskordant sein (Probe, §7). Der Bericht nennt
diese Zahl und die Schwellen aus diesem Abschnitt gerechnet, nicht geschätzt.

## 7. Gültigkeit

Nur zwei Zustände. **Ungültig** (Bericht „KEIN URTEIL“ mit Grund, Lauf rot), wenn:

1. ein Teil fehlt, doppelt ist, einen anderen Seed, ein anderes `--ki` oder einen anderen Commit trägt;
2. **Probe:** in einem Paar sich die Zugfolgen von D und Z0 vor dem ersten tatsächlichen Eingabeunterschied
   unterscheiden; ein Paar ohne tatsächlichen Eingabeunterschied nicht Zug für Zug und im Endstand gleich ist; oder die
   Protokolle beider Arme sich vor dem ersten verschiedenen Zug unterscheiden (Aufrufe des Netzes und ihr Vermerk
   „Varianten gleich/verschieden“ müssen bis dahin übereinstimmen). Das hieße, dass sich die Arme anders unterscheiden
   als in §2 hergeleitet, oder dass der Lauf nicht reproduzierbar ist;
3. ein tatsächlicher Eingabeunterschied an einer Stelle protokolliert ist, die keine Gelegenheit aus §2 ist (die
   Herleitung wäre falsch);
4. mehr als 5 % der Paare eines Gegners abgebrochen sind oder am Zuglimit enden (sie fallen samt Partner heraus; bis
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
   Auswertung nach §5 bis §7 (McNemar, Clopper-Pearson, Probe, erste Unterschiede).
   **Protokoll in der Engine** (Messmittel, ändert keinen Zug): `endspielNetzWurzel` vermerkt bei jedem Aufruf, der
   wirklich rechnet, die Zugzahl und ob die beiden Varianten der Ebenen 11 und 12 (aus `extra.zugKontext` und auf dem
   alten Weg) verschieden sind, unabhängig davon, welche Variante der Schalter wählt. Eine Lesefunktion gibt das
   Protokoll heraus; `gnugo-duell.js` und `ab-harness.js` schreiben es je Partie in die Rohdaten. Das ändert den Block
   `worker-ai` und damit seine Prüfsumme; gemessen wird auf dem Commit der Umsetzung.
   Tests: Mit und ohne Protokoll bitgleiche Züge und Netzeingaben (feste Simulationen, fester Seed); im R5-Fall (Weiß
   passt nach Schwarz R5, Zug ≥ 80) vermerkt das Protokoll „verschieden“, ohne Pass „gleich“; passt die KI vor dem Netz,
   gibt es keinen Eintrag. Eine Attrappe, an der die Probe aus §7 Punkt 2 und 3 grün und bei einem früheren Unterschied
   rot ist; die Tests der übrigen Gültigkeitsregeln.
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

---

## Nachtrag 1: Archivrechnung (Schritt 1, 02.12.2026)

Nach Hazeberrys Go („Go für die Archivrechnung“), lokal, nur Lesen der Zugfolgen:
[`auswertung/netz-zugkontext/gelegenheiten.js`](../auswertung/netz-zugkontext/gelegenheiten.js) auf Arm D von
`muster-ohne-vorgabe` Lauf 1 (Seed 226, ohne Vorgabe, Engine vor #409). Test:
`tests/netz-zugkontext-gelegenheiten.js`. Rohwerte mit SHA-256 der Eingaben:
[`daten/netz-zugkontext/archiv-gelegenheiten.json`](daten/netz-zugkontext/archiv-gelegenheiten.json).

| Gegner | Partien mit Gelegenheit | mit mehr als einer | Gelegenheiten | je Partie (Median / höchstens) | erste Gelegenheit (frühestens / Median / spätestens) | KI antwortete mit Pass | Gegner passte auch zwei Züge davor |
|---|---|---|---:|---|---|---:|---:|
| GNU Go | 471 von 480 (98,1 %) | 456 | 10 259 | 18 / 91 | Zug 130 / 244 / 354 | 64 | 8 408 (82 %) |
| Fuego | 452 von 480 (94,2 %) | 444 | 13 432 | 26,5 / 134 | Zug 205 / 283,5 / 393 | 253 | 10 581 (79 %) |

**Was das heißt (gemessen):** Gelegenheiten sind keine Ausnahme, sondern die Regel. In fast jeder Partie passt der
Gegner irgendwann, und die KI spielt danach meist weiter (in 99 % der Gelegenheiten mit einem Stein), während der
Gegner wiederholt passt (rund 80 % der Gelegenheiten liegen in einer solchen Folge).

**Korrektur meiner Erwartung:** §2 erwartete wenige Gelegenheiten („Der Gegner passt meist erst am Ende, und die Engine
passt dann oft auch“). Das trifft für diese Daten nicht zu. Die 10-%-Schwelle aus §3 ist weit überschritten; nach §3
schlage ich deshalb nicht vor, auf den Lauf zu verzichten.

**Was offen bleibt (Hypothesen, nicht gemessen):**
- Ob das Netz an diesen Stellen rechnete, steht nicht im Archiv. Eine Antwort mit Stein spricht dafür, dass die
  Passentscheidung nicht vorher griff; ob jeder Stein über `endspielNetzWurzel` lief, zeigt erst das Protokoll der
  Umsetzung (§8 Schritt 2).
- Die meisten Gelegenheiten liegen in einer Phase, in der der Gegner die Partie offenbar für beendet hält. Ob ein
  anderer Zug dort den Endstand oder gar das Ergebnis ändert, ist offen. Die Zahl der Paare mit tatsächlichem
  Eingabeunterschied dürfte im Lauf hoch sein; die Zahl der diskordanten Paare lässt sich daraus nicht ableiten.
- Es sind andere Partien (Seed 226, ältere Engine): eine Schätzung für die Planung, keine Grenze für den Lauf (§3).

---

## Nachtrag 2: Umsetzung (Schritt 2, 02.12.2026)

Nach Hazeberrys Go („Go für die Umsetzung der netzZugKontext-Messung“). Kein Messlauf.

- **Protokoll in der Engine** (`index.html`, Block `worker-ai`): `endspielNetzProtokoll(an)` startet (`true`) oder beendet
  (`false`) das Protokoll und gibt das bisherige zurück; Standard aus, auch im Browser. `endspielNetzWurzel` vermerkt bei
  jedem Aufruf, der wirklich rechnet, `{mc, f, v, zk}`: Zug, Farbe, `v` 1 wenn die beiden Varianten der Ebenen 11 und 12
  verschieden sind, `zk` 0 wenn kein `zugKontext` übergeben wurde. `getAIMove` hält dafür `extra.zugKontext` unabhängig
  vom Schalter (`_zkDiag`). Der Block `worker-ai` ändert seine Prüfsumme (`2ef1faf4…`); `shared-go-logic` und `policy-net`
  bleiben. Gemessen wird auf dem Commit, auf dem der Lauf startet.
- **Duell und Harness:** `gnugo-duell.js --netz-protokoll` schreibt `netzProtokoll` je Partie in den Datensatz,
  `ab-harness.js --netz-protokoll` in `partien[]` von `--json`. Ohne die Option bleiben die Ausgaben wie bisher (Test).
  `selbstspiel-spielen.sh` reicht `HARNESS_ZUSATZ` an den Harness weiter (leer = wie bisher).
- **Arme:** `auswertung/komponenten/arme-z.sh` (D, Z0).
- **Workflow** `netz-zugkontext.yml`, nur manuell, ohne Eingaben: wie §4 und §7, jeder Teil legt mit
  `auswertung/netz-zugkontext/meta.js` Commit und Engine-Blöcke ab. Der Bericht läuft im Job `ergebnis`; die Ergebnisse
  kommen auf den Branch `ergebnisse/netz-zugkontext-lauf<N>`, und bei KEIN URTEIL wird der Job danach rot.
- **Bericht** `auswertung/netz-zugkontext/bericht.js` nach §5 bis §7, mit `--commit` des Laufs; Statistik aus
  `auswertung/kandidaten-orakel/haupt-bericht.js` (t, Clopper-Pearson) und ein exakter Binomialtest (McNemar,
  Vorzeichentest). Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler.
- **Tests** `tests/netz-zugkontext.js`: Protokoll an/aus bitgleich (Züge und Netzeingaben, Schalter 0 und 1, mit und
  ohne Gegnerpass); R5-Fall „verschieden“ bei 0 wie 1, ohne Pass „gleich“, ohne Kontext `zk` 0, unter Zug 80 und bei
  Pass vor dem Netz (Weiß mit zwei Augen auf vollem Brett) kein Eintrag; Duell gegen die GTP-Attrappe, die ab ihrem
  42. Zug passt (`ATTRAPPE_PASS_AB`, neu in `tests/gtp-attrappe.js`): D und Z0 gleich bis zum ersten Eingabeunterschied
  (Zug 83), der an einer Gelegenheit liegt; Harness ebenso; Bericht an Attrappen der Rohdaten mit allen Gründen für
  KEIN URTEIL aus §7 und dem Urteil nach §5 (16 zu 4: p = 0,0118, „1 ist stärker“ gegen GNU Go; 10 zu 10: keine
  Wirkung nachgewiesen).
- **Dauer** des Laufs weiter als Annahme rund 20 Runner-Stunden (§8); das Protokoll kostet je Netzaufruf einen Vergleich.

---

## Nachtrag 3: Lauf 1 und zwei Fehler im Bericht (03.12.2026)

**Lauf 1** (Workflow-Lauf 46991186704, main `17ef4a5`, gestartet nach Hazeberrys Go am 02.12.2026, 23:04 UTC, fertig
00:20 UTC): alle 62 Spiel-, Selbstspiel- und Kontrolljobs grün, der Bericht sagt **KEIN URTEIL**, der Job `ergebnis`
wurde danach rot. Rohdaten und Bericht auf dem Branch `ergebnisse/netz-zugkontext-lauf1`.

**Grund: ein Fehler in `bericht.js`, nicht in den Daten.** Partie 391 gegen GNU Go brach in beiden Armen ab, weil GNU Go
bei derselben Anfrage abstürzte (`genmove B → GNU Go beendet (code null, signal SIGSEGV)`). `gnugo-duell.js` schreibt
dann nur `{nr, stufe, ki, abgebrochen}`. Nach §7 Regel 4 fällt ein solches Paar samt Partner heraus und ist bis 5 %
zulässig (hier 1 von 480). Der Bericht prüfte aber auch bei abgebrochenen Datensätzen Seed, Farbe und Protokoll und
wertete den Abbruch deshalb als Verstoß gegen Regel 1; die Spalte „ausgefallen“ zeigte gegen GNU Go 0 statt 1. Die
Tests hatten nur Paare am Zuglimit, keinen abgebrochenen Datensatz.

**Zweiter Fehler (Hinweis von Hazeberry):** Für das Selbstspiel prüfte der Bericht weder Seed noch Arme noch Commit,
obwohl Regel 1 für jeden Teil gilt; für die Kontrolle ebenso wenig Seed und Arm.

**Korrektur** (`bericht.js`, Tests in `tests/netz-zugkontext.js`, beide am alten Bericht rot):
- Ein abgebrochener Datensatz zählt unter Regel 4 als ausgefallen, samt Partner; geprüft werden nur Nummer und `--ki`.
  Der Bericht nennt jeden Abbruch mit Grund.
- Selbstspiel je Teil: `konfig.seed` = 20262801 + Teil − 1, `A` und `B` wie festgelegt (als Menge der Angaben), Komi 7,5,
  Modus `standard`, `commit` des Laufs, `abgeschlossen`, Partien genau 1 bis 30. Kontrolle: Partien 1 bis 20, je Seed
  226·100000 + Nummer und `--ki` von Z0; fehlt die Datei, Regel 1.

**Zwei weitere Fehler (Hinweise von Hazeberry, im selben PR behoben):**
- *Fehlende Zugfolgen fielen still heraus.* Ein regulärer Datensatz ohne `zuege` wurde in der Paarprüfung übergangen,
  ohne Grund: Nach dem Entfernen von `zuege` aus 25 Datensätzen meldete der Bericht 455 von 480 Paaren, null Ausfälle
  und „gültig“. Jetzt ist ein Datensatz ohne Zugfolge ein Verstoß gegen Regel 1, und jedes vorhandene Paar muss
  ausgewertet oder ausgefallen sein; sonst nennt der Bericht die nicht geprüften Paare unter Regel 1.
- *Ein Abbruch in der Kontrolle ließ den Bericht abstürzen* (Vergleich mit dem Archiv ohne Zugfolge). Jetzt zählt eine
  abgebrochene oder unlesbare Kontrollpartie als nicht gleich, mit Grund im Bericht; die Kontrolle bleibt beschreibend.

**Regression aus #416 (Hinweis von Hazeberry, eigener PR):** Beim Einfügen der Prüfung auf `zuege` stand die neue
Zeile zwischen `if` und `else if` der Protokollprüfung. Fehlte das Netzprotokoll bei vorhandener Zugfolge, rief der
Bericht `.some()` auf `undefined` und brach ab. Die Reihenfolge ist korrigiert; ein Test mit Zugfolge ohne Protokoll
(und ohne beides) verlangt Regel 1 ohne Absturz und ist am Stand von #416 rot. Lauf 1 betrifft das nicht: Partie 391
läuft über den Abbruchpfad.

**Offen gelegt:** Der Bericht von Lauf 1 zeigt unter „nur zur Fehlersuche“ bereits Zahlen; ich habe sie gesehen. Die
Korrektur hängt nicht von ihnen ab, sie setzt die vorab festgelegten Regeln 1 und 4 um. Für die Seed-Prüfung habe ich
die Kennung der zwölf Selbstspiel-Teile von Lauf 1 angesehen (Seeds 20262801 bis 20262812, abgeschlossen, je 30
Partien). Den korrigierten Bericht auf die Rohdaten von Lauf 1 anzuwenden ist eine Rechnung auf Archivdaten und
geschieht nur auf Hazeberrys Wort; das Ergebnis kommt dann als Nachtrag 4 hierher.

---

## Nachtrag 4: Auswertung von Lauf 1 mit dem korrigierten Bericht (03.12.2026)

Nach Hazeberrys Go („Go für die Auswertung von Lauf 1“). Keine neuen Partien: `bericht.js` von main `8af76c7` (mit den
Korrekturen aus #416 und #417) auf die Rohdaten von Lauf 1 (`rohdaten.tar.gz`, SHA-256 `8fea7271…`), mit
`--commit 17ef4a5249d41e717bf0662d582e099d47d137cc` und dem Archiv `muster-ohne-vorgabe/lauf1/g-D.jsonl.gz`.
Bericht und Zahlen: [`daten/netz-zugkontext/lauf1/bericht-korrigiert.md`](daten/netz-zugkontext/lauf1/bericht-korrigiert.md)
und `ergebnis-korrigiert.json`; der ursprüngliche Bericht (KEIN URTEIL) bleibt daneben als `bericht.md`.

**Gültig.** Alle Regeln aus §7 erfüllt. Ausgefallen ist je Gegner ein Paar: gegen GNU Go Partie 391 (Absturz von GNU Go
in beiden Armen, Regel 4), gegen Fuego Partie 18 (Arm D am Zuglimit von 600 Zügen). Kontrolle: 20 von 20 Partien von Z0
mit Seed 226 Zug für Zug und im Endstand gleich Arm D von `muster-ohne-vorgabe` Lauf 1.

**Hauptwert, gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner):**

| Gegner | Paare | D gewinnt, Z0 verliert | Z0 gewinnt, D verliert | p | Anteil D unter den diskordanten (97,5 %) |
|---|---:|---:|---:|---:|---|
| GNU Go | 479 | 2 | 1 | 1,00 | 66,7 % [6,6 %; 99,6 %] |
| Fuego | 479 | 8 | 14 | 0,29 | 36,4 % [15,2 %; 62,2 %] |

**Urteil nach §5: keine Wirkung nachgewiesen.** Der Default bleibt 1 (er ist aus einem Regelgrund gesetzt, §1).
„Keine Wirkung nachgewiesen“ heißt nicht „wirkungslos“: Mit 3 und 22 diskordanten Paaren ist die Auflösung gering;
die Intervalle schließen weder einen deutlichen Vorteil noch einen deutlichen Nachteil von 1 aus.

**Beschreibend, ohne Urteil:**
- Endstand D − Z0: gegen GNU Go −0,50 Punkte [−1,66; +0,66], gegen Fuego −1,53 [−4,15; +1,09] (97,5 %, t). Größere
  mittlere Unterschiede als diese Grenzen sind in diesen Bedingungen unwahrscheinlich.
- Eingabe und Zug: In 468 (GNU Go) und 459 (Fuego) von 480 Paaren gab es einen tatsächlichen Eingabeunterschied, in 453
  und 446 einen verschiedenen Zug, aber nur in 24 und 218 einen verschiedenen Endstand und in 3 und 22 ein verschiedenes
  Ergebnis. Erster Eingabeunterschied im Median bei Zug 245 bzw. 281. An 46 von 8 148 bzw. 255 von 13 238 Gelegenheiten
  rechnete das Netz nicht (die KI passte vorher, §2).
- Selbstspiel Z0 gegen D: Z0 193, D 167 von 360, Siegrate Z0 53,6 % [48,3 %; 58,9 %] (95 %).

**Einordnung (Hypothese, nicht gemessen):** Die Unterschiede fallen fast alle in eine Phase, in der der Gegner wiederholt
passt (Nachtrag 1); dort ändert ein anderer Zug selten das Ergebnis. Dass die Punkte gegen Fuego und das Selbstspiel
leicht in Richtung Z0 liegen, ist mit diesen Intervallen mit Zufall vereinbar und kein Befund.

**Offen gelegt:** Die Zahlen sind dieselben, die der ursprüngliche Bericht „nur zur Fehlersuche“ zeigte (Nachtrag 3); die
Korrekturen änderten nur, welche Paare als ausgefallen zählen und welche Teile geprüft werden.

## Nachtrag 5: Archivprüfung der Ergebnisfelder von Lauf 1 (03.12.2026)

**Anlass:** Bei Stufe 2 der Musteranker-Messung fand Hazeberry, dass ein Bericht `gewonnen` ungeprüft liest: Ein
fehlendes `gewonnen` in nur einem Arm zählt als Niederlage und macht das Paar diskordant
(`docs/muster-anker-pass-vorabfestlegung.md`, Nachtrag „Umsetzung von Stufe 2“). `auswertung/netz-zugkontext/bericht.js`
liest die Felder auf dieselbe Weise. Nach Hazeberrys Go habe ich deshalb die Rohdaten von Lauf 1 nachgeprüft (lokal,
nur lesend, keine Messung).

**Geprüft:** `docs/daten/netz-zugkontext/lauf1/rohdaten.tar.gz`, SHA-256 wie festgelegt `8fea7271…cb498a`. Für jede nicht
abgebrochene Partie: Endstand vorhanden und endlich, keine Aufgabe, `zuegeAnzahl` gleich der Länge der Zugfolge, unter
600 Zügen `gewonnen === (endstand > 0)`, am Zuglimit `gewonnen` null.

| Arm | Partien | abgebrochen | am Zuglimit | stimmig |
|---|---:|---:|---:|---:|
| GNU Go, D | 480 | 1 (Nr. 391) | 0 | 479 |
| GNU Go, Z0 | 480 | 1 (Nr. 391) | 0 | 479 |
| Fuego, D | 480 | 0 | 1 (Nr. 18) | 480 |
| Fuego, Z0 | 480 | 0 | 0 | 480 |

**Ergebnis: keine Abweichung.** Die fehlende Prüfung hat Nachtrag 4 nicht beeinflusst; das Urteil „keine Wirkung
nachgewiesen“ bleibt. `bericht.js` ist nicht geändert. Eine spätere Messung mit diesem Bericht sollte die Prüfung aus
`auswertung/muster-anker-stufe2.js` übernehmen (eigene Festlegung).
