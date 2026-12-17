<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# „Rückgängig“ setzt die Aufgabeserien zurück (Vorabfestlegung)

**Stand: 17.12.2026, vor jeder Umsetzung. Status: festgelegt, nicht umgesetzt.**

Hazeberry hat am 17.12.2026 Go für diese Vorabfestlegung gegeben, als eigenen Dokumentations-PR. Das Doc enthält Vorgaben für
Code und Tests; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung, sie braucht ein eigenes Go.
Zusammenhang: `docs/aufgabe-q-vorabfestlegung.md` §1, Befund 2.

## 1. Befund

**Im Browser reproduziert** (Bughunt-Report, zweite Runde: Chromium mit dem Worker der App, Ausgangsstellung aus Seed 29600073,
120 Simulationen, Schwer). Derselbe menschliche Zug wurde fünfmal gespielt und jeweils mit „Rückgängig“ zurückgenommen. Viermal
antwortete die KI mit C1 bei Q −1,00, beim fünften Mal gab sie auf. Vor jeder Entscheidung war der Brett-Hash derselbe.

**Am Code bestätigt** (`main` `bf9cd7c`, nur gelesen):
- Die Zähler der Aufgabe, `_hopelessStreak` (Q-Serie) und `_allDeadStreak` (Serie „alle Züge todgeboren“), leben im Worker.
  Dort laufen sie über die Anfragen hinweg weiter.
- Jede Anfrage an den Worker trägt Brett, Verlauf und Parameter, aber nichts zu diesen Zählern (`buildWorkerSource`, Handler
  `self.onmessage`).
- `undo()` setzt im Hauptthread Brett, Verlauf, Gefangene und Aufgabe zurück, erreicht den Worker aber nicht. Zurückgesetzt werden
  die Zähler nur beim Start einer neuen Partie (`cleanupWorker`).

**Folgen:**
1. **Zurückgenommene Züge zählen weiter.** Wer in einer schlechten Stellung mehrmals zurücknimmt und neu spielt, treibt die Serie
   hoch, ohne dass die KI in der Partie so viele hoffnungslose Züge gemacht hat. Das ist der Fall des Reports.
2. **Nach einer Aufgabe der KI** setzt `undo()` die Aufgabe zurück (`resignedBy = null`), und man spielt weiter. Der Zähler im
   Worker steht dann noch mindestens auf `resignStreak`. Schon der nächste Zug mit Q ≤ −0,95 löst wieder eine Aufgabe aus. Diese
   Folge habe ich am Code abgeleitet; reproduziert ist sie nicht.

Für die Rückfall-Berechnung im Hauptthread (ohne Worker) gilt dasselbe. Deren Zählerkopien setzt `undo()` ebenfalls nicht zurück.

## 2. Was sich ändert (Vorgabe für die Umsetzung)

1. `undo()` setzt im Hauptthread die Zählerkopien `_hopelessStreak` und `_allDeadStreak` auf 0. Das wirkt auf die
   Rückfall-Berechnung.
2. `undo()` setzt zusätzlich eine Marke im Zustand (`state.serienZuruecksetzen = true`). Die nächste Anfrage an den Worker trägt
   sie als Feld `serienZuruecksetzen: true`, danach wird die Marke gelöscht. Der Handler im Worker setzt bei diesem Feld beide
   Zähler auf 0, bevor er `getAIMove` aufruft.
3. **Mehrmals zurücknehmen:** Wird ohne KI-Anfrage dazwischen mehrmals zurückgenommen, bleibt die Marke gesetzt, bis die nächste
   Anfrage sie überträgt.
4. **Unverändert bleiben:**
   - `getAIMove` selbst, also die Engine-Blöcke `shared-go-logic`, `worker-ai` und `policy-net`;
   - die Aufgabeprüfung;
   - der wiederverwendete Suchbaum. Ob der nach einem Rückgängig zu einem anderen Brett passt, prüft die Engine selbst; der Test
     unten weist das nach.

**Zurücksetzen statt wiederherstellen** (Hazeberrys Entscheidung, §5): Beide Zähler gehen auf 0. Die genaue Alternative wäre
gewesen, den Zählerstand je Zug im Undo-Stapel zu sichern und wiederherzustellen; dafür müsste der Worker seine Zähler mit jeder
Antwort melden.

**Folge:** Nach einem Rückgängig beginnen beide Serien neu.
- Für eine Q-Aufgabe braucht die KI wieder `resignStreak` (5) hoffnungslose eigene Züge **in Folge**, für eine strukturelle
  Aufgabe wieder `resignAllDeadStreak` (3) Züge in Folge, in denen alle Züge todgeboren sind.
- Wie lange das dauert, hängt vom weiteren Verlauf ab. Jeder Zug, der die Bedingung nicht erfüllt, setzt die Serie wieder auf 0.
  Eine Aufgabe kann sich deshalb auch um mehr als diese Zahl von Zügen verzögern oder ganz ausbleiben.
- Sicher ist nur: Sie entsteht nie mehr aus zurückgenommenen Zügen.

## 3. Kein Schalter, warum

Die Änderung liegt nur im Hauptskript und im Nachrichten-Handler des Worker, nicht in der Engine. Kein Messwerkzeug ruft `undo()`
auf oder sendet das neue Feld:
- `ab-harness.js`, `gnugo-duell.js` und `gtp-ki.js` rufen `getAIMove` direkt auf;
- die Prüfsummen der Engine-Blöcke bleiben gleich, das prüft ein Test;
- ohne das Feld verhält sich der Handler wie bisher.

Ein Schalter würde deshalb kein Messverhalten schützen. Hazeberry hat entschieden: kein Schalter (§5).

## 4. Tests (Vorgaben)

1. **Browser** (Playwright, neue Suite `tests/browser-undo-aufgabe.js`, eingetragen in `tests/run.js` und `tests/README.md`):
   eine Stellung, in der die KI zuverlässig Q ≤ −0,95 sieht. `resignStreak` wird klein gesetzt, z. B. 2, wie in
   `tests/browser-resign-komi.js` über die Parameter.
   - **a)** Mehrmals spielen und zurücknehmen: Die KI gibt nicht auf. Dieser Teil muss am heutigen Stand rot sein (Gegenprobe
     beim Schreiben).
   - **b)** Ohne Rückgängig gibt die KI nach `resignStreak` Zügen auf wie bisher.
   - **c)** Nach einer Aufgabe und Rückgängig gibt die KI nicht schon beim nächsten Zug auf, sondern erst nach `resignStreak`
     weiteren hoffnungslosen Zügen in Folge.
   - **d)** a) bis c) zusätzlich über die Rückfall-Berechnung ohne Worker.
   - **e) `_allDeadStreak` ausdrücklich**, im Worker und in der Rückfall-Berechnung. Gebraucht wird eine gebaute Stellung, in der
     alle legalen Züge der KI todgeboren sind und sie nach Fläche zurückliegt; `resignAllDeadStreak` wird klein gesetzt, z. B. 2.
     - Mehrmals spielen und zurücknehmen: keine strukturelle Aufgabe. Am heutigen Stand rot.
     - Ohne Rückgängig gibt sie nach `resignAllDeadStreak` solchen Zügen auf wie bisher.
     - Nach einer strukturellen Aufgabe und Rückgängig gibt sie nicht beim nächsten Zug auf.
2. **Bitgleich:** Die Engine-Blöcke behalten ihre Prüfsummen. Der Handler ruft ohne das Feld `getAIMove` mit unveränderten
   Zählern auf.
3. **Suchbaum:** Nach einem Rückgängig liefert eine Anfrage mit gleichem Brett, gleichem Zufall und frischen Zählern denselben Zug
   wie in einer neuen Partie ohne Rückgängig. Wird der alte Baum doch weiterverwendet und weicht deshalb ab, ist das ein eigener
   Befund und kommt in den Nachtrag, nicht stillschweigend in die Korrektur.

## 5. Entscheidungen von Hazeberry (17.12.2026)

1. **Beide Aufgabezähler** (`_hopelessStreak`, `_allDeadStreak`) werden auf 0 zurückgesetzt, nicht aus dem Undo-Stapel
   wiederhergestellt.
2. **Kein zusätzlicher Schalter** (Begründung §3).
3. **`_allDeadStreak` wird ausdrücklich getestet**, im Worker und in der Rückfall-Berechnung (§4, e).

## 6. Was das nicht behebt

- **Pass in der Aufgabeserie** (`docs/aufgabe-q-vorabfestlegung.md` §1, Befund 1): eigene Festlegung.
- **Q-Aufgaben in gewinnbaren Partien:** Gegenstand von `docs/aufgabe-q-vorabfestlegung.md`.

---

## Nachtrag 1: Umsetzung (17.12.2026)

Nach Hazeberrys Go („Go für die Umsetzung der Undo-Korrektur“). Umgesetzt wie in §2 und §5 festgelegt.

**Code** (`index.html`, nur Hauptskript und Handler des Worker):
- `undo()` setzt `_hopelessStreak` und `_allDeadStreak` im Hauptthread auf 0 und setzt `state.serienZuruecksetzen`.
- Die nächste Anfrage an den Worker trägt dann `serienZuruecksetzen: true`; danach wird die Marke gelöscht.
- Der Handler im Worker setzt bei diesem Feld beide Zähler auf 0, bevor er `getAIMove` aufruft.
- Die Marke steht im Anfangszustand und in `resetGame()` auf `false`.
- Die Prüfsummen von `shared-go-logic`, `worker-ai` und `policy-net` sind gegenüber `6ac7fd0` unverändert.

**Tests** (`tests/browser-undo-aufgabe.js`, eingetragen in `tests/run.js` und `tests/README.md`). Für beide Serien, je über den Worker
und über die Rückfall-Berechnung im Hauptthread:
- a) dreimal derselbe Zug mit Rückgängig, keine Aufgabe;
- b) ohne Rückgängig Aufgabe nach zwei Zügen wie bisher;
- c) nach Aufgabe und Rückgängig nicht sofort, sondern erst nach zwei weiteren Zügen.

Die Q-Serie wird mit `resignQ` −1 erzwungen, wie im Test der Komi-Untersuchung. Die strukturelle Serie läuft an der Stellung
„Weiß 5 hinten“ aus `tests/resign-komi-stellungen.js`. Darin bekommt Schwarz drei freie Punkte in der linken Spalte; dort kann es
ziehen, ohne an der Lage von Weiß etwas zu ändern.

Dazu kommen zwei weitere Tests:
- **Suchbaum** (§4 Nr. 3), geprüft an **einer** Stellung (leeres Brett mit Schwarz D16, Zug 101, Weiß am Zug): Mit dem Baum der
  ersten Antwort im Speicher ergibt dieselbe Stellung bei gleichem Zufall denselben Zug und dieselbe Begründung wie in einer neuen
  Partie. Für diese Stellung verfälscht der alte Baum nach einem Rückgängig also nichts. Dass das allgemein gilt, ist damit nicht
  nachgewiesen (Review zu #538).
- **Engine-Blöcke unverändert** gegenüber `6ac7fd0`.

**Gegenprobe am Stand vor der Korrektur** (`6ac7fd0`):
- Alle acht Tests zu a) bzw. b/c) sind rot. Bei a) gibt die KI schon beim zweiten Versuch auf, bei c) sofort nach dem Rückgängig.
  b) allein wäre dort grün; rot werden diese Tests durch c), weil b) und c) in einem Test stehen.
- Der Suchbaum-Test ist dort ebenfalls grün; die Engine ist ja dieselbe.
- Am korrigierten Stand sind alle 10 Tests grün.

**Korrekturen nach dem Review zu #538 (17.12.2026):**
- **Testerkennung:** Die Suite unterschied Stein und Pass über `state.lastMove`. Das behält bei einem Pass den vorherigen Stein,
  sodass Pässe als Steinzüge galten. Die Prüfung auf Aufgabe war davon nicht betroffen.
- **Jetzt:** Die Art der KI-Antwort kommt aus `state.aiDiag.at(-1).typ`. Die Tests verlangen ausdrücklich einen Stein (Q-Serie) bzw.
  einen Pass (strukturelle Serie) statt nur „keine Aufgabe“.
- **Suchbaum:** Die Aussage ist auf die geprüfte Stellung begrenzt (oben).
