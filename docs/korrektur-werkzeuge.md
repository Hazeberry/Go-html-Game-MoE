<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur der Werkzeuge: Parameternamen, Simulationszahl, Ko im GTP-Adapter

**Stand: 29.12.2026. Status: umgesetzt.** Befunde Nr. 6, 7, 9 und 10 vom 25.12.2026 (`HANDOFF.md` §4). Go von Hazeberry am 29.12.2026 für die Liste der offenen Punkte. Dazu die kleineren Reste aus derselben Liste (§5). Geändert sind nur Werkzeuge und Tests. Die `index.html` ist
nicht berührt, kein Messlauf.

## 1. Nr. 6: Tippfehler in Parametern

**Befund.** `--ki mctsfixedsims=4` (falsche Schreibung) wirkte auf nichts. Der Lauf endete mit Exit 0 und rechnete mit der Grundeinstellung, sah aber aus wie einer mit vier Simulationen. Ein fehlender Wert wurde im Harness zu 0
(`mctsFixedSims=`) und im Duell zu „keine Zahl“.

**Korrektur.** Unbekannte Namen und Werte, die keine Zahl sind, beenden das Werkzeug vor der ersten Partie mit Exit 2 und nennen den Namen, auch bei Phasenstufen (`name@N=wert`). Das gilt für `gnugo-duell.js` und `ab-harness.js`,
dazu für `weiterspielen.js`, `wurzel-gleichstand.js` und `lerner-pruefung.js` (dort Exit 1) unter `auswertung/`, die dasselbe Muster hatten. `gtp-ki.js` prüfte schon so.

**Folge für alte Engine-Stände:** Wer eine ältere `index.html` mit einem Schalter startet, den sie noch nicht kennt, bekommt jetzt einen Abbruch, auch bei Wert 0. Vorher fiel die Angabe still weg. Ein Test war davon betroffen
(`muster-anker-pass.js`) und ist angepasst.

**Frühere Läufe:** Die Parameternamen, die in den Skripten, Workflows und Werkzeugen des Repos fest eingetragen sind, gibt es alle in der heutigen `index.html`. Von Hand eingegebene Werte früherer Läufe sind damit nicht geprüft.

## 2. Nr. 7: Simulationszahl

**Befund.** Unter 50 Simulationen schreibt die KI ein Warnzeichen in den Zugtext (`MCTS 20 ⚠ Sims`). `gnugo-duell.js` und `auswertung/netz-zeit.js` lasen solche Züge nicht mit. Der Mittelwert `simsMittel` war dann zu hoch, oder er
fehlte ganz.

**Korrektur.** Beide lesen das Zeichen mit. Züge ohne Suche zählen weiter nicht.

**Frühere Läufe:** Mit fest eingestellten 50 oder mehr Simulationen ändert sich nichts. Betroffen sein können Läufe mit Zeitbudget und Läufe mit weniger als 50. Archivdaten werden nicht geändert.

## 3. Nr. 9: Ko im GTP-Adapter

**Befund.** Nach einem Ko-Schlag darf der Gegner nicht sofort zurückschlagen. `gtp-ki.js` merkte sich nur den Punkt, nicht für wen er verboten ist. Zieht dieselbe Farbe noch einmal, weil der Pass des Gegners im Strom fehlt, lehnte er
auch das Füllen des eigenen Kos ab („Ko verboten“).

**Korrektur.** Das Verbot gilt nur für den Gegner dessen, der geschlagen hat, bei `play` und beim eigenen Zug (`genmove`). Wechseln sich die Farben ab, ändert sich nichts. Das ist in den Partien von `gnugo-duell.js` immer so.

## 4. Nr. 10: Tabelle der Tests

In `tests/README.md` fehlten zwölf Suiten, nicht elf: Neben den elf genannten auch `gebiet.js`. Die Zeilen sind ergänzt. `tests/testlauf.js` prüft jetzt, dass jede Suite aus `ALLE` genau eine Zeile hat und keine Zeile übrig ist.

## 5. Kleinere Reste

- **Zugwahl im GTP-Adapter:** `tests/gtp-genmove-legal.js` vergleicht jetzt vor jedem `genmove` die Liste der legalen Züge, mit der die Engine aus den Angaben des Adapters anfängt, mit einer eigenen Regelprüfung. Sie ist an allen
  Teststellungen vollständig. Zwei eingebaute Fehler (ein fälschlich verbotener Punkt, eine nicht übergebene Vorgeschichte) fallen auf. Was die Engine danach absichtlich aussortiert, etwa beweisbar tote Steine, ist nicht Teil der Prüfung.
- **GTP-1 in den PWA-Läufen:** 600 verschiedene Partien nachgespielt, kein Regelverstoß (`docs/zaehlung-mechanismus.md` §3, Nachtrag).
- **Gruppenzahlen 71/10 gegen 76/8:** abgeglichen, beide stimmen (`docs/zaehlung-mechanismus.md` §6.7, Nachtrag).

## 6. Tests

`tests/korrektur-werkzeuge.js`: fünf Tests, alle fünf am Stand vorher rot. Der neue Test in `tests/testlauf.js` ist mit der alten Tabelle rot.
