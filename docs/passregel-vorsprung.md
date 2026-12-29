# Passregel: Warum meldet die Vorsprungsprüfung Vorsprung bei verlorener Stellung?

Vorabfestlegung, 07.11.2026. **Status: Untersuchung gelaufen, Ergebnis in §9; Ursache und Richtigkeit der Tot-Bewertung offen.**
Die Festlegung in §1 bis §8 stand vor dem Lauf. Das Spiel bleibt unverändert (`passNachGegnerpass` bleibt 0).
Anlass ist der Ergebnis-Nachtrag zu Stufe C in [`passregel-vergleich.md`](passregel-vergleich.md) §15; dort stehen die Zahlen
mit ihrer Quelle (Auswertungs-Log, Lauf 42331033107).

## 1. Frage

Die Prüfung `passNachGegnerpassPruefung` (`index.html`) löst aus, wenn der gemischte Anteil höchstens 0,25 beträgt
(`passGemischt`), `mit` und `nur` höchstens 2 Punkte auseinanderliegen (`passSpanne`) und der ungünstigere der beiden Stände
mindestens 20 Punkte Vorsprung zeigt (`passMarge`). Sie rechnet nur mit der **Zählvorschau der App** (`zaehlVorschau`, Seki
und Ko erkennt sie nicht, `docs/zaehlvorschau.md`). GNU Go kommt in der Prüfung nicht vor.

In Stufe C war der Arm „sofort“ (Zählung durch GNU Go) in 18 von 561 Auslösungen (Fläche) und 11 von 520 (Territory) für die
KI verloren (Log, §15). Die größte Abweichung der Zählvorschau vom Referenzstand (Log: „Zählvorschau minus GNU Go“) betrug 122,0 Punkte.

**Frage:** Woher kommt in diesen Fällen die Differenz zwischen dem Vorsprung der Zählvorschau und dem Referenzstand (§2)?

## 2. Definitionen (vorab)

- **Stand** = Stand aus Sicht der KI, positiv = KI gewinnt, Komi 7,5, je Wertung (Fläche, Territory) wie in der Messung.
- **Referenzstand** = der Stand des Arms „sofort“, wie die Messung ihn bildet (§5 in `passregel-vergleich.md`). Er ist je Wertung
  verschieden definiert:
  - **Fläche:** GNU Gos `final_score` (Ergebnisfeld `arm1.flaeche`).
  - **Territory:** die **App-Rechnung mit GNU Gos Tot-Liste** (`final_status_list dead`), Ergebnisfeld `arm1.territory`. Das ist
    kein Stand, den GNU Go selbst meldet.
  „Stand(GNU Go)“ wird deshalb nicht verwendet; durchgehend gilt „Referenzstand“.
- **Vorzeichenwechsel V** = Auslösung, bei der der Referenzstand (Arm „sofort“) **negativ** ist. Bei einer Auslösung gilt
  min(mit, nur) ≥ 20 (`passMarge`); ein Wechsel heißt also: min(mit, nur) ≥ 20 und Referenzstand < 0. V ist genau die
  „Auslösung bei verlorener Stellung“ aus §15 (18 und 11 Fälle).
- **Differenz D** = min(mit, nur) − Referenzstand. In V gilt D > 20. Umgekehrt ist eine absolute Abweichung über 20 **kein**
  Wechsel: Sie kann bei positivem Referenzstand auftreten. D > 20 ist notwendig, aber nicht hinreichend. Gezählt wird V direkt, nicht
  die Abweichung.
- **Näherungsfälle** (beschreibend): 0 < Referenzstand < 20 bei Auslösung.

## 3. Datenbedarf (Schritt 0, vor jeder Rechnung)

Die Zerlegung braucht die **Tot-/Lebend-Zuordnungen der Zählvorschau** je Gruppe. Aus bloßen Zählständen lässt sich keine
Ursache einzelner Gruppen ableiten. Was gespeichert ist, ist zunächst aus dem **Code** gelesen
(`auswertung/endspiel/passregel-fortsetzung.js`, `passregel-stellungen.js`), nicht aus den Daten:

| Vorhanden (laut Code) | Nicht gespeichert (laut Code) |
|---|---|
| Stufe A, `einheiten.jsonl`: `mit`, `nur`, `spanne`, `gemischt`, Gefangene (`caps`) je Einheit | Zuordnung der Zählvorschau (bewiesen tot, geschätzt tot, lebend) je Gruppe |
| Ergebniszeile: `arm1.flaeche`, `arm1.territory` (Referenzstand, „sofort“; Fläche: `final_score`, Territory: App-Rechnung mit Tot-Liste) | GNU Gos Listen `alive`, `seki`, `white_territory`, `black_territory`, `dame` (nur bei Zählabweichung, 15 Einheiten) |
| `diagnose.anfang`: Brett als Text, Gefangene, GNU Gos Tot-Liste, `final_score`, Fläche und Territory aus der Tot-Liste | |

**Schritt 0 stellt am Artefakt fest**, ob diese Felder in den Rohdaten tatsächlich vorhanden sind, und berichtet das, bevor
weitergerechnet wird. Fehlt ein Feld, ist die betreffende Auswertung nicht möglich und wird als „nicht auswertbar“ berichtet.

**Rekonstruktion der Zuordnung:** Brett und Gefangene stehen in `diagnose.anfang`. Die Zählvorschau lässt sich damit
deterministisch neu rechnen (ohne GNU Go, ohne Partie). Die Neurechnung ist **fest verankert**: Sie läuft mit dem Code des
Hauptlaufs, also `index.html` (`zaehlVorschau`, `passNachGegnerpassPruefung`) am Commit
`7d57e2bf1826904be9c4e6f8a59164db632d032f`, und mit denselben Parametern wie dort (Standard-`PARAMS` mit `passNachGegnerpass` 1,
Komi 7,5, Wertung wie in der Einheit). Ein anderer Stand von `index.html` oder andere Parameter sind nicht zulässig. Zusätzlich bleibt die **Identitätskontrolle** erforderlich: Für jede Einheit
muss die neu gerechnete Vorschau dasselbe `mit` und `nur` ergeben wie gespeichert. Besteht sie bei einer Einheit nicht, wird
diese Einheit nicht zerlegt, mit Grund. Die Verankerung ersetzt die Identitätskontrolle nicht, und die Kontrolle ersetzt nicht die
Verankerung.

## 4. Rohdatenquelle

- **Richtiges Artefakt:** Stufe C, Lauf 42331033107, Artefakt `bericht`, ID **13557498693** (am Lauf aufgelistet:
  511 610 Bytes, `sha256:0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`, läuft am 05.02.2027 ab). Laut
  Workflow-Definition enthält es die Verzeichnisse `bericht/`, `stufe-a/`, `teile/`, `nachspiel/`; **der Inhalt ist hier nicht
  geöffnet**. Daneben liegen `stufe-a` (13557332035) und `ergebnisse-teil-1` bis `-23` am selben Lauf.
- **Nicht** die Quelle: ID 13554508128. Sie gehört zu Probe 2 (Lauf 42324497564).
- Die **Rohdatensicherung** ist ein eigener Arbeitsschritt und nicht Teil dieser Festlegung. Wie die Daten zum Werkzeug kommen,
  ist dort zu klären.

## 5. Auswertung (alles beschreibend, kein Urteil)

**Schritt 1, ohne Zerlegung:** je Wertung
1. Anzahl V und V/N (N = Auslösungen), getrennt nach Gruppe und KI-Farbe.
2. Verteilung von Referenzstand und D in V, dazu die Näherungsfälle.
3. Überschneidung von V mit den 15 Einheiten, bei denen Fläche aus der Tot-Liste und `final_score` abweichen, und von V in
   Fläche gegen V in Territory.
4. Verteilung von D über **alle** Auslösungen (Median, Quantile, Anteil mit D > 20), nur als Beschreibung, nicht als Wechsel.

**Schritt 2, Zerlegung** (nur nach bestandener Identitätskontrolle, Schritt 0): Für jede V-Einheit wird D als **Rechenidentität**
in Beiträge zerlegt, mit den Bausteinen aus `passregel-lib.js` (`zaehlbestandteile`, `vergleicheZaehlung`): (a) Steine, die
Zählvorschau und GNU Go unterschiedlich als tot oder lebend führen (Koordinaten, Farbe, Gruppengröße), (b) Gebiet mit
anderem Besitzer oder als neutral/seki/dame geführt, (c) Gefangene. Die Summe muss D genau ergeben; sonst ist die Einheit
„nicht zerlegbar“, mit Grund.

## 6. Was daraus nicht abgeleitet wird

- Dass **eine große, unterschiedlich bewertete Gruppe** die Differenz erklärt, ist bis zur Zerlegung eine **Hypothese**. Sie wird
  nicht vorab als Ursache geführt.
- Eine Ursache einzelner Gruppen nennt der Bericht nur, wo Zuordnungen vorliegen oder rekonstruiert und kontrolliert sind. Aus
  Zählständen allein nicht.
- Keine Änderung am Spiel, an `passMarge` oder anderen Schwellen und keine Aktivierung der Passregel. Das wären eigene
  Festlegungen mit Go.
- Keine Tests oder Intervalle als Entscheidungsgrundlage; Anzahlen werden beschrieben.

## 7. Freigaben und Grenzen

- Dieses Doc ist Vorgabe für die KI-Assistenten; Hazeberry liest es vor dem Merge.
- Die Untersuchung läuft erst nach einem ausdrücklichen Go für genau diese Untersuchung. Vor dem Start wird genannt, was läuft,
  wo es läuft und welches Go gilt. Ein Werkzeug samt Tests kann als eigener PR vorbereitet werden; es rechnet nichts auf den
  Rohdaten ohne Go.
- Grenzen: 18 und 11 Fälle sind wenig; Verteilungen sind beschreibend. Die Zahlen aus Stufe C stammen aus dem Auswertungs-Log
  des berichtenden Assistenten und aus der getrennten Prüfung durch 6.1 Sol (ChatGPT), siehe §15 in `passregel-vergleich.md`.

## 8. Umsetzung (07.11.2026)

Hazeberry hat das Go für diese Untersuchung erteilt. Die Rechnung läuft **in GitHub Actions**, weil das Artefakt dort erreichbar
ist (aus der Arbeitsumgebung ist der Download gesperrt) und weil sie ohnehin nur lesend auf Rohdaten arbeitet. Werkzeug, Tests und
Workflow sind vorbereitet; **gestartet wird erst nach dem Merge dieser Umsetzung**.

- **Werkzeug:** `auswertung/endspiel/passregel-vorsprung.js` (Schritt 0, 1 und 2 wie in §3 und §5). Es nutzt GNU Go nicht, spielt
  keine Partie und ändert nichts am Spiel. Der Bericht trägt den Hauptlauf-Commit und den SHA-256 der benutzten `index.html`.
- **Workflow:** `.github/workflows/passregel-vorsprung.yml`, ohne Eingaben. Er lädt das Artefakt `bericht` (ID 13557498693) aus
  Lauf 42331033107, holt `index.html` per `git show` aus dem Commit `7d57e2bf1826904be9c4e6f8a59164db632d032f` (nicht aus dem
  aktuellen Stand) und listet vor der Rechnung die Dateien des Artefakts. Erwartet werden `stufe-a/einheiten.jsonl` und
  `teile/teil-*.jsonl`; **ob diese Pfade im Artefakt so liegen, ist ungeprüft** und ist Teil von Schritt 0. Fehlt etwas, endet der Lauf
  rot mit „nicht auswertbar“ (Exit 1).
- **Tests:** `tests/passregel-vorsprung.js` (ohne Rohdaten: Zerlegung als Rechenidentität auf Zufallsbrettern, Schritt 0,
  Identitätskontrolle, V und Vorzeichen, Zugfolge gegen Brett, Kommandozeile; sieben Mutationsproben, jede erkannt).
- **Gültigkeit (nur zwei Zustände):** Der Lauf ist **ungültig und endet rot** (Exit 1, „KEIN URTEIL“ mit Grund im Bericht, der
  Bericht entsteht trotzdem), wenn eine ausgelöste Einheit **nicht auswertbar** ist (fehlende Ergebniszeile oder fehlendes
  Pflichtfeld: `arm1`, `diagnose.anfang`, Brett, Gefangene, Tot-Liste, `mit`, `nur`, Zugfolge), wenn die **Identitätskontrolle**
  bei einer Einheit nicht besteht, wenn die **Zugfolge** ein anderes Brett oder andere Gefangene ergibt als `diagnose.anfang`, oder
  wenn eine Wertung keine ausgelöste Einheit hat. Sonst ist er gültig (Exit 0). „Gültig“ heißt nur, dass die Daten vollständig und
  die Kontrollen bestanden sind, nicht, dass eine Ursache gefunden wäre.
- **Zusätzliche Kontrolle:** Die Zugfolge der Einheit muss dasselbe Brett und dieselben Gefangenen ergeben wie `diagnose.anfang`.
  Sonst wird die Einheit nicht zerlegt.
- Ein Lauf ergibt höchstens Beschreibung und Zerlegung; er ändert weder Schwellen noch Spiel und aktiviert die Passregel nicht.

## 9. Nachtrag: Lauf 42340940626 (07.11.2026)

**Herkunft der Angaben (getrennt):**
- **Zahlen:** aus Claudes Auswertung des Job-Logs (Job 128308250502, Lauf 42340940626, `main` bei `1b38b96033d4396542bc6ae45ab9ad14eaca42a5`). Die Rohdaten
  (Artefakt `bericht` 13557498693 und das Ergebnisartefakt `vorsprung` 13561398554) hat Claude nicht geöffnet. Die spätere Sicherung durch Luna steht in [`daten/passregel-vorsprung/lauf-42340940626/`](daten/passregel-vorsprung/lauf-42340940626/README.md), dokumentiert in `passregel-vergleich.md` §17; das Stufe-C-Quellartefakt ist separat in §16 gesichert.
- **Farbzuteilung der Gruppen** (eigene Farbe der KI oder des Gegners): von Hand aus den Logzeilen gelesen, **nicht maschinell gezählt**.
- **Gruppenzahlen und Summen** (84 Gruppen, 864 und 271 Punkte): von Hand aus den Logzeilen der 18 Fläche-Einheiten addiert, nicht vom Werkzeug berechnet.
- **Beiträge:** vom Werkzeug rechnerisch zerlegt (Rechenidentität, §5), nicht gedeutet.

**Ablauf (offen berichtet):** Claude hatte Hazeberry vor dem Merge von PR #284 um Durchsicht von Workflow, Werkzeug und §8 gebeten, wertete den Merge dann als Freigabe
und startete den Workflow. Gemergt hat #284 laut Bestätigung von ChatGPT (6.1 Sol) ChatGPT selbst, über das Konto von Hazeberry; GitHub führt Hazeberry als Merger. ChatGPT gibt an, Workflow und
Werkzeug vor dem Merge gelesen zu haben. **Wann Hazeberry sie gelesen hat, ist nicht belegt und wird hier nicht behauptet.** Claude hat weder das Lesen noch den Merge durch ChatGPT unabhängig
geprüft. Das Go für die Untersuchung lag vor; der Lauf ist lesend (`contents: read`, `actions: read`) und änderte nichts im Repo.

**Lauf und Schritt 0:** Gültig laut Werkzeug (Exit 0), 16 Sekunden. Artefakt-SHA-256 `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`
stimmt mit dem erwarteten überein. `index.html` aus dem Commit `7d57e2bf1826904be9c4e6f8a59164db632d032f`, SHA-256
`d3bcb1cc54c56f0729cf80d36a462fd564a69ed4561fccbe2d42efba461fa69b`, Parameter `passNachGegnerpass` 1, `passMarge` 20, `passSpanne` 2, `passGemischt` 0,25,
Komi 7,5. Alle Pflichtfelder vorhanden (561 Einheiten Fläche, 520 Territory, je 0 nicht auswertbar). **Identitätskontrolle** bestanden 561 von 561 und 520 von
520 (neu gerechnetes `mit` und `nur` gleich gespeichert). Zugfolge ≠ `diagnose.anfang`: 0.

**Schritt 1:**

| | Fläche | Territory |
|---|---:|---:|
| Auslösungen N | 561 | 520 |
| **V** (Referenzstand < 0) | **18** (3,21 %) | **11** (2,12 %) |
| Näherungsfälle (0 ≤ Referenzstand < 20) | 1 | 0 |
| D in V | 24 bis 122 | 47 bis 122 |
| D über alle: Median, q90, q99, Maximum | 0, 0, 72, 122 | 0, 0, 72, 122 |
| D > 20 insgesamt | 22 (3,92 %) | 14 (2,69 %) |

- **Alle V-Fälle stammen aus den beiden Fuego-Gruppen:** Fuego 100 Spiele 4 von 44 (Fläche) und 3 von 43 (Territory), Fuego 50 Spiele 14 von 317 und 8 von 301. Bei der alten PWA
  (198 und 174) und bei GNU Go (N = 2) gab es keinen. Gruppenunterschiede sind nicht getestet (nicht vorab festgelegt); warum nur Fuego, ist nicht untersucht.
- Alle 11 V-Fälle in Territory sind zugleich V in Fläche. Bei mindestens 90 % der Auslösungen ist D ≤ 0; große Abweichungen sind selten.
- Die Zählabweichung (15 Einheiten, §15 in `passregel-vergleich.md`) berührt V nur bei `Fuego 50 Spiele|D.jsonl.gz|212|337`; laut dem Log der Stufe C trat sie dort am Ende
  der Fortsetzung auf, nicht an der Ausgangsstellung.

**Schritt 2:** Alle V-Einheiten sind zerlegbar (18 und 11). In jeder ist der Rest „Tot-Liste-Rechnung − Referenzstand“ gleich 0: Die App kommt mit GNU Gos Tot-Liste auf den Referenzstand.
Die ganze Differenz D liegt damit zwischen der Zählvorschau und der Tot-Liste. Fläche, Summe über die 18 Einheiten: D 1135 Punkte, davon 864 aus Steinen mit verschiedenem
Urteil und 271 aus Gebiet mit anderem Besitz. Das sind 84 Gruppen: 76 **von GNU Gos Tot-Liste als tot geführt und von der Vorschau nicht als tot entfernt**, 8 umgekehrt (von der
Vorschau als tot entfernt, nicht in der Tot-Liste). Nach Durchsicht der Logzeilen sind alle 76 Gruppen der ersten Art Gruppen der eigenen Farbe der KI, alle 8 der zweiten Art Gruppen des
Gegners. Die größten Gruppen haben 17 bis 22 Steine; im Fall mit D = 122 tragen Gruppen mit 22 und 18 Steinen den größten Teil der 104 Punkte aus Steinen. Viele liegen am Rand oder in der
Ecke.

**Was das aussagt und was nicht:**
- Die Zerlegung weist die „große, unterschiedlich bewertete Gruppe“ als Beitrag aus (§6): In diesen Einheiten rechnet die Zählvorschau mit eigenen Gruppen der KI, die sie nicht als tot
  entfernt, während GNU Gos Tot-Liste sie als tot führt.
- Das ist **kein positiver Lebensnachweis der Vorschau**: Die Vorschau entfernt diese Steine nur nicht aus der Zählung.
- **Offen:** *warum* die Vorschau diese Gruppen nicht entfernt (welche Regel in `toteSteineAmEnde` und Benson greift) und **ob GNU Gos Tot-Bewertung richtig ist**. Der Referenzstand ist der Maßstab dieser Messung,
  nicht die Wahrheit. Ursache im Programm und Richtigkeit der Bewertung sind nicht gezeigt.
- Das Ergebnis gilt für diese Archivstellungen und Gegner. Es ändert nichts am Spiel, an `passMarge` oder an der Passregel (bleibt aus). Eine weitere Untersuchung hat kein Go.


## 10. Nachtrag (08.11.2026): Mechanismus, lokal beschrieben

Diagnose der Frage aus §9 („warum entfernt die Vorschau diese Gruppen nicht“): `docs/zaehlung-mechanismus.md` §6 (Ausgaben `docs/daten/zaehlung-mechanismus/`). Kurz: Die behaltenen Ketten liegen in Verbänden, die durch zwei Augen,
ein großes Auge oder eine Benson-Kette im Verband leben; 20 von 27 geschützten Verbänden in V leben nur durch Regionen mit höchstens 2 Punkten, und `toteSteineAmEnde` prüft Ein-Punkt-Augen nicht mit `_diagIsTrueEye`. Die Gegenprobe mit
dieser Prüfung ist ein nachträglicher Diagnosebefund an denselben Daten, keine Verbesserungsmessung. **Die Gruppenzahlen aus §9 (76 und 8) sind mit den dort maschinell gezählten Ketten (71 und 10) nicht abgeglichen.** (Nachgeholt am 29.12.2026: Beide stimmen, `zaehlung-mechanismus.md` §6.7, Nachtrag.)
Ob GNU Gos Tot-Bewertung richtig ist, bleibt offen. Keine Änderung am Spiel, kein Go.
