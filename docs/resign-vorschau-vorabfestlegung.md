<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# `resignVorschau`: keine Aufgabe, solange die Zählvorschau die KI vorn sieht (Vorabfestlegung)

**Stand: 24.12.2026. Status: Entwurf zum Lesen, nichts umgesetzt.** Auftrag von Hazeberry am 23.12.2026: „Anschließend Vorabfestlegung zu B(0). Noch keine
Umsetzung und kein neuer Messlauf.“

Dieses Doc gibt die Umsetzung vor, Hazeberry liest es vor dem Merge. Der Merge ist **kein** Go für die Umsetzung und keines für einen Lauf. Angaben zum Code
beziehen sich auf `main` `c3d736b`. Dort ist `index.html` byteidentisch mit dem Messstand `67744ad1`.

## 1. Worum es geht

Auf „Schwer“ gibt die KI auf, wenn ihre Gewinneinschätzung Q in fünf eigenen Suchen in Folge höchstens −0,95 beträgt. In 251 von 2 137 gemessenen Fällen war
das falsch: Sie hätte nach GNU Go noch gewonnen (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 2).

Gezählt werden Suchen, die einen Stein setzen, nicht Züge: **Ein eigener Pass lässt die Serie stehen.** Das ist ein bekannter, nicht behobener Befund
(`docs/aufgabe-q-vorabfestlegung.md` §1, Befund 1). Er steckt auch in den gemessenen Partien, und dieser Schalter ändert daran nichts.

**B(0)** hält diese Aufgabe zurück, solange die KI nach der Zählvorschau mit Komi vorn liegt. Sie spielt dann den schon gefundenen Zug und prüft beim nächsten
Mal neu.

**Vorschlag:** ein Schalter `resignVorschau`, Standard **0 = aus**. Ob er im normalen Spiel angeht, ist eine eigene Entscheidung (§9).

## 2. Was gemessen ist

Selbstspiel mit 120 Simulationen, Komi 7,5, Flächenwertung. Zahlen aus `docs/aufgabebremse-vorabfestlegung.md` Nachtrag 2 und
`docs/aufgabe-rohflaeche-vorabfestlegung.md` Nachtrag 2 und 4 (#582), Intervalle nach Clopper-Pearson.

| | Archiv, 622 Partien auf `ec417085` | neue Partien, 2 137 Fälle auf `67744ad1` |
|---|---:|---:|
| falsche Enden heute | 91 | 251 |
| falsche Enden mit B(0) | 71 | 191 |
| davon verhindert | 20 (22,0 %) | 60 (23,9 %; 95 %-Intervall 18,8 bis 29,7 %) |
| Aufwand je berechtigter Aufgabe, Halbzüge | 1,67 | 1,50 |
| verlorene Partien, die mehr als 60 Halbzüge länger dauern | 5 von 531 (0,9 %) | 16 von 1 886 (0,8 %; 95 %-Intervall 0,5 bis 1,4 %) |

- **Die zweite Spalte ist die belastbarere.** Im Archiv fiel B(0) erst im Ergebnis auf. Vor den neuen Partien stand die Regel fest, aber nur beschreibend, ohne
  Kriterium.
- **Dass B(0) weniger falsche Enden hat als heute, ist kein Befund, sondern folgt fast aus der Bauart.** Wer eine Aufgabe nur verschiebt, kann ein richtiges
  Ende höchstens dadurch verderben, dass später der Gegner zu Unrecht aufgibt; in den neuen Partien kam das nicht vor. Ein Signifikanztest gegen heute wäre
  deshalb ohne Aussage. Es zählen nur die **Größe** der Wirkung und ihr **Preis**.
- **Gegen längeres Abwarten, W(11):** W(11) verhindert mehr, 88 statt 60 Fehlaufgaben. Sein Aufwand ist rund achtzehnmal so groß, und 215 statt 16
  verlorene Partien dauern mehr als 60 Halbzüge länger.

## 3. Was dagegen spricht

1. **Rund drei Viertel der Fehlaufgaben bleiben**, 191 von 251. Der Schalter löst das Problem nicht, er mildert es.
2. **Die Zählvorschau irrt.** Seki und Ko erkennt sie nicht. Bei Seed 29600000 sieht sie die KI 36,5 Punkte hinten, am Ende liegt die KI 42,5 Punkte vorn; dort
   hülfe B(0) nicht. Umgekehrt spielt die KI weiter, wenn die Vorschau sie zu Unrecht vorn sieht.
3. **Eine Gebietsbremse gab es schon.** `resignAreaMargin` wurde am 21.09. abgeschaltet, unter anderem mit der Begründung: „Gegen einen Menschen ist das
   Auspielen einer verlorenen Partie eher Aergernis als Dienst.“ B(0) unterscheidet sich in drei Punkten: Es sperrt nur bei Führung statt bei bis zu 30 Punkten
   Rückstand, es rechnet das Komi ein, und es nimmt geschätzt tote Steine heraus. Der Einwand gilt trotzdem für die 16 langen Fälle.
4. **Gegen Menschen ist nichts gemessen.** Weder, wie oft die KI dort zu Unrecht aufgibt, noch, ob die längeren Partien stören. Im Browser sucht die KI außerdem
   mehr als 120 Simulationen.

**Abwägung:** Eine falsche Aufgabe macht aus einem Sieg der KI eine Niederlage und lässt sich nur mit „Rückgängig“ beheben. Dagegen steht ein kleiner Aufwand in
verlorenen Partien, mit seltenen langen Ausnahmen. Für einen Versuchsschalter reicht mir das. Für den Standard 1 reicht es noch nicht (§9).

## 4. Die Regel

`PARAMS.resignVorschau`, 0 oder 1, Standard 0.

- **Bei 1:** Ist eine Q-Aufgabe fällig (Serie mindestens `resignStreak`), gibt die KI nur auf, wenn sie nach der Zählvorschau mit Komi **hinten** liegt. Bei
  Gleichstand oder Führung spielt sie den Zug, den die Suche gerade gefunden hat.
- **Welcher Stand:** `zaehlVorschau(…).mitSchaetzung.stand` in Flächenwertung aus Sicht der KI, wie gemessen. `diagonalAuge` folgt `diagonalAugeEnde`, wie an den
  beiden anderen Stellen, die die Vorschau aufrufen. Beim Standard 0 ist das die gemessene Rechnung.
- **Die Serie läuft weiter.** Eine zurückgehaltene Aufgabe setzt `_hopelessStreak` nicht zurück; schon bei der nächsten eigenen Suche mit Q ≤ −0,95 wird neu geprüft.
  Nur so ist es die gemessene Regel.
- **Ohne brauchbares Komi bleibt alles beim Alten:** kein `extra`, kein endliches Komi oder Territory-Wertung (`aufgabeKomiAus`, wie bei `resignKomi`).
- **Unberührt:** die Aufgabe „alle Züge todgeboren“ (`resignKomi`), die Stufen Leicht und Mittel (dort gibt es keine Q-Aufgabe), Pass, Zugwahl und Suche.
- **Keine einstellbare Grenze.** Ein Regler für andere Punktzahlen lüde zu Werten ein, die niemand gemessen hat.

**Eine Abweichung vom Gemessenen:** Gemessen ist „Aufgabe bei höchstens 0“, also auch bei Gleichstand. Hier hält die KI bei Gleichstand die Aufgabe zurück, so
wie es `resignKomi` tut. Bei Komi 7,5 gibt es keinen Gleichstand, dort sind beide Fassungen gleich. Einen Unterschied macht das nur bei ganzzahligem Komi über
`gtp-ki.js`.

## 5. Umsetzung (Vorgaben)

1. **`index.html`, Block `worker-ai`:**
   - `resignVorschau: 0` in `PARAMS`, mit Kommentar und Verweis auf dieses Doc.
   - Eine Hilfsfunktion `aufgabeVorschau(board, aiColor, captures)`. Sie liefert den Stand aus Sicht der KI oder `null`, wenn der Schalter aus ist oder
     `_aufgabeKomi` fehlt.
   - Die Prüfung steht **innen**, hinter `_hopelessStreak >= PARAMS.resignStreak`. Neben `gebietSagtVerloren` wäre sie falsch: Dort setzte jede gesperrte
     Aufgabe die Serie auf 0, und die nächste käme frühestens fünf eigene Suchen später. Das wäre eine andere, nicht gemessene Regel.
   - Bei Schalter aus wird die Vorschau nicht gerechnet.
2. **Text:** Eine zurückgehaltene Aufgabe hängt an den normalen Zugtext „ · Aufgabe zurückgehalten (Zählvorschau +12.5)“ an. Bei Schalter 1 nennt auch die Aufgabe
   selbst die Zählvorschau. Damit steht der Wert im Spielprotokoll und im Fehlerbericht. Der Anfang des Textes bleibt gleich, weil Harness und Duell-Werkzeug die
   Simulationszahl daraus lesen; das Wort „todgeboren“ kommt nicht vor.
3. **Dashboard:** eine Zeile neben `resignKomi`, 0 bis 1, Tooltip mit „VERSUCH, Standard 0 = aus“ und den Grenzen aus §3, ohne Anführungszeichen.
4. **`ab-harness.js`:** Er gibt der Engine kein Komi, der Schalter fiele dort still aus. Deshalb bricht er bei `resignVorschau=1` mit klarer Meldung ab, und die
   Hilfe nennt es. Bei 0 lässt er den Schalter aus der Kennung weg, damit `params_hash` gleich bleibt. Die Paareröffnung läuft mit dem Standard 0; eine
   Grundeinstellung wie bei `resignKomi` braucht es erst für den Standard 1.
5. **`gtp-ki.js` und `gnugo-duell.js`** geben Komi und Flächenwertung schon mit. Dort wirkt der Schalter, wenn man ihn setzt; am Code ändert sich nichts.
6. **Rückgängig:** nichts zu tun. Der Schalter merkt sich nichts, und die Serie setzt „Rückgängig“ schon zurück.

`shared-go-logic` und `policy-net` bleiben byteidentisch.

## 6. Tests

Neue Datei `tests/resign-vorschau.js` (Node) und eine Browser-Suite, eingetragen wie in `CLAUDE.md` verlangt. Nur künstliche Stellungen und kurze Partien.

| Nr. | Prüfung | Gegenprobe, die rot werden muss |
|---|---|---|
| 1 | **Aus gleich vorher:** Entscheidungsfolgen über mehr als fünf Suchen je Farbe, mit festem Zufall, gegen `c3d736b` in einem eigenen Prozess: Zug, Typ und Text gleich. `PARAMS_DEFAULT` unterscheidet sich nur um den neuen Eintrag | Standard 1 (die Folgen enthalten gehaltene Aufgaben und müssen dann abweichen) |
| 2 | **Grenze:** dieselbe Stellung mit Komi so gewählt, dass der Stand −0,5, 0 und +0,5 ist: Aufgabe, gehalten, gehalten. Beide Farben | Vergleich `<= 0` statt `< 0`; vertauschtes Vorzeichen |
| 3 | **Die Serie läuft weiter:** bei Serie 5 gehalten, bei Serie 6 liegt die Vorschau hinten: sofort Aufgabe. Dasselbe mit einem eigenen Pass dazwischen | Bremse neben `gebietSagtVerloren`; Pass setzt die Serie zurück |
| 4 | **Der gehaltene Zug** ist der, den die KI mit `resignEnabled` 0 spielt, und die folgenden Züge auch | Pass statt des gefundenen Zugs |
| 5 | **Eingebaut gleich gemessen:** kurze Partien mit Komi enden genau dort, wo `ende` mit `bremse(0)` aus `auswertung/aufgabebremse/lauf.js` es aus dem Protokoll vorhersagt. Mindestens ein Fall mit verzögerter Aufgabe | wie Nr. 3 |
| 6 | **Ohne Komi, mit unbrauchbarem Komi, bei Territory:** wie aus. Direkt nach einem Aufruf mit Komi gilt das alte Komi nicht weiter | Ersatzwert 7,5 bei fehlendem Komi; Komi nur gesetzt, wenn eines mitkommt, und nie zurückgesetzt |
| 7 | **„Alle Züge todgeboren“** entscheidet mit Schalter 0 und 1 gleich, auch wenn die Vorschau in einer Testkopie immer Führung meldet | Bremse auch an dieser Stelle |
| 8 | **Harness:** Abbruch bei `resignVorschau=1` in Arm A und B; ohne Angabe läuft er durch, `params_hash` gleich der Referenz `bf9cd7c` | Wächter entfernt; Schalter in der Kennung gelassen |
| 9 | **Browser:** Komi und Schalter kommen im Worker an, eine gehaltene Aufgabe steht im Protokoll, die Dashboard-Zeile zeigt 0, eine gespeicherte 1 gilt nach dem Neuladen, „Rückgängig“ beginnt die Serie neu | Komi aus `passExtra()` entfernt |

**Zwei vorhandene Tests müssen den neuen Schalter kennen**, sonst wird die CI rot, obwohl die Umsetzung stimmt:

| Datei | Warum | Anpassung |
|---|---|---|
| `tests/korrektur-gruppe1.js` | `alteKennung` rechnet `params_hash` aus den heutigen Standardwerten nach. Der Harness lässt den Schalter bei 0 weg, die Nachrechnung nicht: erwartet `5c0e9cb6…`, bekommen `d712b8d6…` | `alteKennung` lässt den Schalter ebenso weg. Der Kommentar bei `REFERENZEN` nennt ihn. Die festen Referenzen bleiben, eine neue kommt nicht dazu |
| `tests/resign-komi.js` | vergleicht `PARAMS_DEFAULT` mit dem Stand vor `resignKomi` | verlangt den neuen Eintrag mit Wert 0 und nimmt ihn dann heraus |

Den ersten hatte ich übersehen, gefunden hat ihn das Review von #583. Danach habe ich am 24.12.2026 alle 122 Testdateien an einer Wegwerfkopie laufen lassen,
in die der Schalter nach §5 eingebaut war (lokal, nicht eingecheckt): **Genau diese zwei werden rot.** Mit den Anpassungen sind beide grün. Lässt der Harness den
Schalter in der Kennung, werden in `tests/korrektur-gruppe1.js` zwei Prüfungen rot, die Gegenprobe zu Nr. 8 greift also. Die Kopie ist keine Umsetzung; die neuen
Tests aus der Tabelle oben gibt es noch nicht.

**Nr. 1 ist ein Vergleich an wenigen Stellungen und kein allgemeiner Beleg für Bitgleichheit.** Dazu kommt der Code-Vergleich: Ohne Kommentare unterscheidet sich
`worker-ai` nur um den Eintrag, die Hilfsfunktion und die Stelle der Q-Aufgabe.

## 7. Abnahme

- Alle Tests aus §6 grün, jede Gegenprobe rot.
- Prüfsummen von `shared-go-logic` und `policy-net` unverändert.
- Node-, GNU-Go- und Browser-Gruppe grün, CI grün in allen vier Jobs, kein neu übersprungener Test.

**Gültig oder ungültig:** Bleibt eine Gegenprobe grün, ändert sich eine der beiden Prüfsummen oder die Kennung `bf9cd7c`, ist die Abnahme ungültig. Dann gibt es
keinen Merge, sondern einen Bericht mit dem Grund.

## 8. Rechenzeit

Die Vorschau läuft höchstens einmal je KI-Zug und nur, wenn eine Aufgabe fällig ist. Ein kurzer Funktionstest am 24.12.2026 im Container, 20 künstliche
Stellungen mit 120 bis 300 Steinen und je sechs Aufrufen: Median je Steinzahl höchstens 1,7 ms, größter Einzelwert 6,2 ms.

**Auf dem Handy ist das nicht gemessen.** Selbst fünfzehnmal langsamer bliebe es unter 0,1 s je Zug; das ist ein Überschlag.

**Der Fehlerbericht liefert ohne neuen Code nur eine Obergrenze.** `nachMs` ist die ganze Zeit von der Suche bis zur Rückgabe. Darin läuft die Vorschau, aber
auch anderes, vor allem das Sichern des Suchbaums und bei einer Aufgabe die Flächenangabe. Die Vorschau allein lässt sich damit nicht messen. Als Obergrenze
reicht der Wert für die Frage, ob es stört: In den fünf vorhandenen Handy-Berichten liegt der Median von `nachMs` ohne Vorschau bei 0 ms
(`docs/daten/endspiel-abraeumen/territory/`). Steigt er bei gehaltenen Aufgaben deutlich, braucht es einen eigenen Messpunkt und dafür eine eigene Entscheidung.

## 9. Keine Messung jetzt, und was für den Standard 1 fehlt

**Für den Einbau mit Standard 0 schlage ich keinen Messlauf vor.** Die Bremse ändert keinen Zug, sondern nur, wann die Partie endet. Deshalb ließ sie sich aus den
gespielten Partien genau nachrechnen, und Nr. 5 aus §6 verbindet den Einbau mit dieser Rechnung. Ein Engine-Vergleich an Archivstellungen brächte ebenfalls wenig:
Er vergleicht Suchen an einzelnen Stellungen, keine Aufgabeserien.

**Der Standard 1 braucht eine eigene Vorabfestlegung und ein eigenes Go.** Bis dahin fehlt:

1. eine gültige Abnahme nach §7;
2. `nachMs` vom Handy aus mindestens einem Fehlerbericht mit einer gehaltenen Aufgabe, als Obergrenze für die Vorschau (§8);
3. Hazeberrys Einschätzung aus Partien mit Schalter 1, ob die Verzögerung stört. Das ist ein Urteil über die Bedienung, kein Maß dafür, ob die Aufgabe richtig war;
4. die Grundeinstellung 0 im Harness an drei Stellen, wie bei `resignKomi`.

## 10. Was dieser Schritt nicht aussagt

- **Nichts über die Spielstärke.** Er macht keinen Zug besser.
- **Nichts über andere Gegner.** Die Zahlen aus §2 stammen aus dem Spiel der KI gegen sich selbst.
- **Nichts über Kombinationen.** B(0) mit einer anderen `resignStreak`, mit `resignAreaMargin` oder `captureCap` ist nicht gerechnet.
- **Nichts über die übrigen 191 Fehlaufgaben.** Gegen sie hilft diese Bremse nicht. Warum Q dort irrt, ist eine eigene Frage
  (`docs/aufgabe-q-ursache-vorabfestlegung.md`).

## 11. Entscheidungen für Hazeberry

1. **Schalter `resignVorschau`, 0 oder 1, ohne einstellbare Grenze?** Vorschlag: ja.
2. **Bei Gleichstand zurückhalten, wie bei `resignKomi`?** Vorschlag: ja. Bei Komi 7,5 ohne Folge.
3. **Territory unverändert lassen?** Vorschlag: ja, dort ist nichts gemessen.
4. **Den Wert der Zählvorschau im Protokoll zeigen?** Vorschlag: ja. Gegenargument: Wer mitliest, erfährt, dass die KI schon aufgeben wollte.
5. **Kein Messlauf und kein Engine-Vergleich für den Einbau mit Standard 0?** Vorschlag: ja.

Das Review vom 24.12.2026 empfiehlt bei allen fünf ein Ja.

Mit dem Merge gelten die Vorschläge als angenommen, soweit Hazeberry nichts anderes sagt. Die Umsetzung folgt in einem eigenen PR nach eigenem Go.
