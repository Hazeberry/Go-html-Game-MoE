<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# `resignKomi` im normalen Spiel einschalten: Vorabfestlegung

**Stand: 22.12.2026. Status: Entwurf, nichts umgesetzt.** Go von Hazeberry am 22.12.2026: „Go für die Vorabfestlegung zur
Aktivierung von resignKomi“. `docs/komi-aufgabe-schalter-vorabfestlegung.md` §4 verlangt für den Standard 1 eine eigene
Vorabfestlegung; das ist diese.

Dieses Doc gibt die Umsetzung vor, Hazeberry liest es vor dem Merge. Der Merge ist **kein** Go für die Umsetzung. Angaben zum
Code beziehen sich auf `main` `cbede7f9`.

## 1. Worum es geht

Kann die KI keinen Zug mehr setzen, dessen Stein nicht beweisbar tot wäre, gibt sie auf, sobald das dreimal in Folge so ist und
sie nach der Rohfläche hinten liegt (frühestens nach 60 Halbzügen). Das Komi zählt dabei bisher nicht. Mit `resignKomi` 1 gibt
sie nur auf, wenn sie **auch mit Komi** hinten liegt; sonst passt sie. Der Schalter ist seit #494 im Code, Standard 0.

**Vorschlag: Standard 1.** Grund ist die Regelkonsistenz und der Fehler aus #489, nicht die Spielstärke.

## 2. Was sich für die spielende Person ändert

Geprüft am 22.12.2026 lokal im Browser (Chromium), `main` gegen einen nicht eingecheckten Prototyp mit Standard 1.

**Die Stellung aus #489**, alle 2 141 Halbzüge über die Spielfunktionen gesetzt, KI spielt Weiß auf „Schwer“:

| | nach 2137 und 2139 | nach 2141 | Ergebnis |
|---|---|---|---|
| Standard 0 (heute) | Pass, Pass | **Aufgabe** | Weiß verliert durch Aufgabe |
| Standard 1 | Pass, Pass | Pass | nach dem Pass von Schwarz: Weiß 185,5, Schwarz 183, **Weiß gewinnt mit 2,5** |

**Die KI spielt Schwarz:** keine Änderung. Wer ohne Komi hinten liegt, liegt mit Komi erst recht hinten.

**Alle Stufen:** Leicht, Mittel und Schwer verhalten sich gleich, der Zweig liegt vor der Suche. Geprüft an der Teststellung
„Weiß 5 hinten“, mit der nötigen Serie auf 1 statt 3 gesetzt.

**Wie oft?** In 1 000 Selbstspielpartien kam diese Art der Aufgabe nicht vor (`docs/komi-aufgabe-vorabfestlegung.md` §12). Gegen
Menschen ist die Häufigkeit nicht gemessen. Dass die Änderung im Alltag selten auffällt, ist deshalb eine Vermutung.

## 3. Was sich nicht ändert

1. **Die Aufgabe nach der Gewinneinschätzung (Q).** Sie ist die Ursache der gemessenen Fehlaufgaben: 91 von 622, davon 37 nur
   durch das Komi gewonnen (`docs/aufgabe-q-vorabfestlegung.md`). `resignKomi` wirkt dort nicht. Wer danach noch sieht, dass Weiß
   trotz Führung aufgibt, hat sehr wahrscheinlich diesen anderen Fall vor sich.
2. **Territory-Wertung.** Dort gilt weiter das alte Verhalten (Entscheidung vom 10.12.2026). Im Prototyp gibt Weiß in der
   Teststellung unter Territory auf allen drei Stufen unverändert auf. Standard im Spiel ist die Flächenwertung.
3. **Alles andere im Spiel.** `resignKomi` wird nur an einer Stelle gelesen, im Zweig „alle legalen Züge todgeboren“. Außerhalb
   dieses Zweigs läuft derselbe Code. Das ist aus dem Code gelesen, nicht über viele Stellungen gemessen.

## 4. Eine Schwäche, die man kennen muss

Der Zweig rechnet mit der **Rohfläche**. Sie zählt tote Steine, die noch auf dem Brett stehen, als lebend. Deshalb kann die KI
nach der Rohfläche mit Komi vorn liegen und trotzdem verloren haben. Das ist bei den künstlichen Teststellungen so:

| Stellung | Rohfläche, Schwarz vorn um | mit Komi | Schlusszählung |
|---|---:|---|---|
| #489 | 5 | Weiß +2,5 | **Weiß +2,5** |
| „Weiß 5 hinten“ (Test) | 5 | Weiß +2,5 | Schwarz +353,5, die weißen Steine sind tot |
| „Weiß 1 hinten“ (Test) | 1 | Weiß +6,5 | Schwarz +353,5, die weißen Steine sind tot |

In solchen Stellungen war die Aufgabe bisher richtig, künftig passt die KI dort. **Das Ergebnis wird dadurch nicht falsch:** Passt
auch die andere Seite, entfernt die Schlusszählung die toten Steine, und die KI verliert. Der Preis ist ein zusätzlicher Pass.

Schlägt die andere Seite die toten Steine, statt zu passen, wird Platz frei, und die KI spielt dort erst einmal weiter. An einem
Beispiel durchgespielt („Weiß 5 hinten“, Schwer, 120 Simulationen, Prototyp): Schwarz schlägt 177 Steine, Weiß setzt noch vier
Steine und gibt dann nach der Gewinneinschätzung auf. Die Partie dauert dann also einige Züge länger als heute.

**Abwägung:** Eine falsche Aufgabe macht aus einem Sieg eine Niederlage und lässt sich nur mit Rückgängig beheben. Ein unnötiger
Pass kostet einen Klick oder einige Züge. Deshalb schlage ich den Standard 1 trotz dieser Schwäche vor. Tote Steine zu
berücksichtigen wäre eine andere Regel und ist hier nicht Gegenstand.

## 5. Der Messrahmen bricht sonst ab

`ab-harness.js` gibt der Engine kein Komi mit. Der Schalter wäre dort wirkungslos, deshalb bricht das Werkzeug bei `resignKomi` 1
ab. Die Prüfung sieht aber den wirksamen Wert, nicht nur eine ausdrückliche Angabe. **Mit Standard 1 bricht jeder Lauf ab, auch
einer ohne jede Angabe zu diesem Schalter.**

| Prototyp | Node- und GNU-Go-Gruppe, 108 Dateien |
|---|---|
| A: nur der Standardwert 1 | **12 Dateien rot**, vor allem durch den Abbruch |
| B: dazu setzt der Harness `resignKomi` in seiner Grundeinstellung auf 0 | 1 Datei rot, nur zwei Prüfungen, die „Standard 0“ verlangen |

**Vorgabe: Weg B.** An den drei Stellen, an denen der Harness `PARAMS` aus `PARAMS_DEFAULT` aufbaut (`_paramsHash`, Partie,
Paareröffnung), kommt `resignKomi: 0` neben `adaptiveBudgetEnabled: 0` in die Grundeinstellung.
- Das beschreibt, was dort tatsächlich passiert: Ohne Komi gilt das alte Verhalten.
- `--A` oder `--B resignKomi=1` bricht weiter mit derselben Meldung ab.
- Die Kennung `params_hash` bleibt gleich, weil der Harness den Schalter bei 0 weglässt. An zwei Partien mit 30 Zügen
  sind Kennung und Endbrett gleich wie auf `main`. Die feste Referenz `bf9cd7c` in `tests/korrektur-gruppe1.js` gilt weiter.

**Verworfen:** *Dem Harness das Komi mitgeben.* Dann beeinflusste `--komi` Entscheidungen, was er ausdrücklich ausschließt.
*Den Wächter entfernen.* Dann fiele ein ausdrücklich gesetzter Schalter still aus.

**Die übrigen Werkzeuge:**
- `gnugo-duell.js` und `gtp-ki.js` geben Komi und Flächenwertung mit; dort gilt der neue Standard. Das betrifft nur Läufe mit
  eingeschalteter Aufgabe. Unsere Standardmessungen laufen ohne Aufgabe.
- `auswertung/endspiel-nachbewertung/lauf.js` und `auswertung/netz-symmetrie/lauf.js` verlangen `resignKomi` 0. Sie laufen auf
  ihrem festen Messstand und bleiben unverändert. Auf einem neuen Stand brächen sie ab, und das ist richtig so.
- Wer ältere Läufe mit Aufgabe auf dem neuen Stand nachspielt, muss `resignKomi=0` setzen.

## 6. Umsetzung

1. **`index.html`:** `resignKomi: 1` in `PARAMS`; Kommentar dort, Kommentar an `_aufgabeKomi` und Dashboard-Tooltip vom
   „VERSUCH, Standard 0“ auf den neuen Stand, mit der Schwäche aus §4. Keine weitere Codezeile. `shared-go-logic` und
   `policy-net` bleiben byteidentisch, `worker-ai` ändert sich nur um diesen Wert und Kommentare.
2. **`ab-harness.js`:** Weg B aus §5, Hilfe und Kommentare angepasst.
3. **Dokumente:** Nachtrag hier und in `docs/komi-aufgabe-schalter-vorabfestlegung.md`, `HANDOFF.md` (Zeile zum Schalter),
   `docs/daten/benson-komi/README.md`, `tests/README.md`.

**Gespeicherte Einstellungen:** Das Dashboard speichert nur Abweichungen vom Standard. Wer nichts gespeichert hat, bekommt den
neuen Wert. Wer zurück will, stellt im Dashboard 0 ein und speichert; das bleibt dann erhalten.

## 7. Tests

- **`tests/resign-komi.js`:** Der Standard ist 1. „Ausgeschaltet identisch zum Stand vor der Änderung“ läuft mit ausdrücklich
  gesetzter 0 weiter; der Lauf ohne Angabe muss jetzt dem mit ausdrücklicher 1 gleichen.
- **`tests/benson-komi.js`:** zusätzlich ohne Schalterangabe: bei Komi 7,5 dreimal Pass, bei Komi 0 Pass, Pass, Aufgabe. Die Fälle
  mit ausdrücklicher 0 und 1 bleiben.
- **`tests/browser-resign-komi.js`:**
  - Die Seite wird geladen, ohne den Schalter anzufassen: Weiß passt, auf allen drei Stufen.
  - Die ganze Zugfolge aus #489 bis zum Partieende: Pass, Pass, Pass, dann Pass von Schwarz, Schlusszählung 185,5 zu 183.
  - Territory: Weiß gibt weiter auf (hält die Grenze aus §3 fest).
  - Teststellung „Weiß 5 hinten“ bis zum Ende: Weiß passt, die Schlusszählung entfernt die toten Steine, Schwarz gewinnt (§4).
  - Dashboard: eine gespeicherte 0 gilt nach dem Neuladen weiter.
- **Harness:** ein Lauf ohne Angabe zum Schalter läuft durch; `resignKomi=1` in `--A` und `--B` bricht ab; `params_hash` wie `bf9cd7c`.

**Gegenproben:** Mit Standard 0 müssen die neuen Prüfungen in `benson-komi.js` und `browser-resign-komi.js` rot sein. Ohne die
Grundeinstellung im Harness muss der Lauf ohne Angabe rot sein.

## 8. Abnahme

- Neue und angepasste Tests grün, Gegenproben rot wie in §7.
- Prüfsummen von `shared-go-logic` (`0cd18dcc…`) und `policy-net` (`f15990ca…`) unverändert.
- Volle Node-Gruppe, GNU-Go-Gruppe und alle Browser-Suiten grün; CI grün in allen vier Jobs, ohne neu übersprungene Tests.
- **Gültig oder ungültig:** Ist eine Gegenprobe nicht rot, eine der beiden Prüfsummen anders oder die Kennung `bf9cd7c` nicht mehr
  gleich, ist die Abnahme ungültig. Dann gibt es keinen Merge, sondern einen Bericht mit dem Grund.

## 9. Keine Messung

Vorgesehen ist kein Lauf in GitHub Actions außer der CI. Im Selbstspiel kam der Fall in 1 000 Partien nicht vor, ein Unterschied in
der Siegquote wäre dort nicht messbar. Ein Engine-Vergleich an Archivstellungen brächte wenig: Er vergleicht Suchen, und der
Zweig liegt davor. Über die Spielstärke sagt diese Änderung nichts aus.

## 10. Entscheidungen für Hazeberry

1. **Standard 1 trotz der Schwäche aus §4?** Vorschlag: ja.
2. **Harness nach Weg B (§5)?** Vorschlag: ja. Ohne diese Änderung ist der Standard 1 nicht möglich.
3. **Territory unverändert lassen?** Vorschlag: ja, eine Änderung dort bräuchte eine eigene Regel mit Gefangenen.
4. **Keine Messung (§9)?** Vorschlag: ja.

Mit dem Merge gelten die Vorschläge als angenommen, soweit Hazeberry nichts anderes sagt. Die Umsetzung folgt in einem eigenen PR
nach eigenem Go.

## 11. Prototyp (lokal, nicht eingecheckt)

Zwei Klone von `cbede7f9` im Container:
- **A:** `resignKomi: 1` in `index.html`.
- **B:** dazu `resignKomi: 0` an den drei Stellen in `ab-harness.js`.

Rot bei A: `k3-diagnose-gnugo.js`, `harness-smoke.js`, `roh-dump.js`, `k3-uebergabe.js`, `k3-zug100.js`, `k3-a-gegen-b.js`,
`korrektur-gruppe1.js`, `k3-wurzeldiagnose.js`, `netz-zugkontext.js`, `muster-anker-pass.js`, `resign-komi.js`,
`komi-aufgabe-harness.js`. Rot bei B: nur `resign-komi.js`, 2 von 11 Prüfungen. Vier Browser-Suiten an B grün:
`browser-ui.js` 67/67, `browser-undo-aufgabe.js` 9/9, `browser-passregel.js` 3/3, `browser-resign-komi.js` 2/2. Die übrigen sechs
liefen am Prototyp nicht.
