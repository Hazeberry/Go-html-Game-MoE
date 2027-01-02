<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Bug Hunt vom 01.01.2027: Nachtrag zu Groks eigenem Lauf

**Stand: 02.01.2027. Status: abgeschlossen, nur Dokumentation und Belege.**

Der ursprüngliche Befundbericht mit T-1 steht im offenen PR #638 und bleibt unverändert. Dieser Nachtrag ergänzt Groks eigenständigen Bug Hunt vom selben Tag, die Wiederholungen unter Linux, Claudes Nachprüfungen und eine Bestandsaufnahme von T-1 auf einem Apple M5 vom 02.01.2027. Hazeberry hat ihn am 02.01.2027 freigegeben: „Ausschließlich Dokumentation und Belege.“

Ein Go für Korrekturen ist das nicht. Was geändert werden soll, steht in `docs/korrektur-t1-g08-g09-vorabfestlegung.md`.

## 1. Ergebnis

- Zehn Fälle (G01 bis G09 und G09b) liefen auf drei Systemen. **Die Prüfergebnisse sind überall gleich:** 60 Prüfungen, 53 bestanden, 7 Abweichungen.
- Bestätigt sind zwei Fehler der Oberfläche mit geringer Auswirkung:
  - **G08:** Die Tabelle CAND/R/D hält ihre Grenzen bei der Eingabe nicht ein. Das fehlende Maximum war seit dem 17.11.2026 bekannt. Neu ist: Beim Laden gespeicherter Werte prüft **kein** Feld seine Grenzen (§4).
  - **G09 mit G09b, neu:** Der Hinweis auf verworfene Einstellungen erscheint nach dem Laden nicht. Mit „Neues Spiel“ geht er ganz verloren (§5).
- Zwei frühere Aussagen waren falsch: die Spielstufe zu G08 in Groks Bericht (§3) und Claudes Aussage, T-1 lasse sich unter Linux nicht auslösen (§6).

## 2. Wiederholung auf drei Systemen

Geprüft ist überall `main` bei `8788e52e2c27a21e01af94ea9b53ca2f5192d678`. Plan und Skript sind auf allen drei Systemen bytegleich.

| | Mac (Grok) | Linux-Paket | Container (Claude) |
|---|---|---|---|
| System | macOS 26.6.2, arm64 | Ubuntu 24.04.5, x86_64 | Ubuntu 24.04.5, x86_64 |
| Node | 24.22.1 | 24.24.0 | 22.24.0 |
| Chromium | 141.0.7390.37 | 131.0.6778.33 | 159.0.8154.112 |
| Playwright | 1.56.1 | 1.49.1 | 1.63.0 |
| Zeit (MEZ) | 01.01.2027, 20:13 bis 20:17 | 02.01.2027, 00:28 bis 00:30 | 02.01.2027, 07:47 |

Je System gilt:

| Fall | Was geprüft wird | Prüfungen | Abweichungen | Exit |
|---|---|---:|---:|---:|
| G01 | Schlagen geht vor Selbstmord | 7 | 0 | 0 |
| G02 | Ko, sofort und später | 4 | 0 | 0 |
| G03 | Spielende nach zwei Pässen | 5 | 0 | 0 |
| G04 | Zählung nach Fläche und Territory | 10 | 0 | 0 |
| G05 | Suche lässt das Brett unverändert, Zug ist legal | 7 | 0 | 0 |
| G06 | „Neues Spiel“ während der Rechnung | 4 | 0 | 0 |
| G07 | Einstellungen speichern und laden | 10 | 0 | 0 |
| **G08** | Grenzen der Tabelle CAND/R/D | 6 | **4** | 1 |
| **G09** | Hinweis nach dem Laden | 6 | **2** | 1 |
| **G09b** | Hinweis nach „Neues Spiel“ | 1 | **1** | 1 |

Inhaltlich unterscheiden sich die Rohdaten nur beim Datum im SGF, bei der Browserversion und in G06 bei den Zeitpunkten und einem Suchwert des KI-Zugs (Q −0,03 gegen −0,04).

## 3. G08: Betroffen ist die Stufe Schwer, nicht Mittel

Groks Bericht schreibt die Tabelle der Stufe Mittel zu. Das stimmt nicht. Die KI liest die 17 Werte nur in `index.html` Zeile 5988 bis 5999. Dieser Zweig gehört zu „Schwer“ mit `useMCTS` = 0. Die Zeile „Mittel“ in der Tabelle meint das Mittelspiel, nicht die Stufe.

| Stufe | `useMCTS` = 1 (Standard) | `useMCTS` = 0 |
|---|---|---|
| Leicht | liest keinen der 17 Werte | liest keinen |
| Mittel | liest keinen | liest keinen |
| Schwer | liest keinen | liest die Zeile der jeweiligen Spielphase |

Gezählt sind die Lesezugriffe, im Linux-Paket und im Container. **Im Standard wirkt die Tabelle also auf keiner Stufe.** Über der Tabelle steht das auch: „Nur relevant bei useMCTS=0“.

Groks `bericht.md` liegt unverändert bei den Belegen.

## 4. G08: negative und ungültige gespeicherte Werte

**Was beim Laden übernommen wird:**

| Gespeicherter Wert | Beispiel | Ergebnis |
|---|---|---|
| über dem Maximum, Tabelle | `candOpen` 999 | übernommen |
| über dem Maximum, anderes Feld | `aiTimeBudget` 99999999 | übernommen |
| 0 oder negativ | `candOpen` 0 und −5 | übernommen |
| gebrochen | `candOpen` 4.7 | übernommen |
| Parameter ohne Feld | `punkteBewertungAb` −3 | übernommen |
| Text, leerer Wert, unendlich | `"4"`, `null`, `1e999` | ignoriert, der Standardwert gilt |
| unbekannter Name | `keinSchluessel` | ignoriert |

Seitenfehler gab es in keinem Fall. Werte von 0 und darunter nimmt die Tabelle bei der Eingabe nicht an. Sie entstehen nur, wenn jemand den Browserspeicher oder die Konsole direkt bearbeitet.

**Was sie bewirken** (Schwer, `useMCTS` = 0, eine Eröffnungsstellung, fester Startwert):

| `candOpen` | Rollouts | Zug |
|---:|---:|---|
| 8 (Standard) | 24 | (2,9) |
| 1 (Minimum) | 3 | (2,9) |
| 4.7 | 12 | (2,9) |
| 30 (Maximum) | 90 | (2,9) |
| 999 | 1 059 | (2,9) |
| −5 | 1 044 | (2,9) |
| **0** | 0 | **Pass** |
| **−1000** | 0 | **Pass** |

Die Kandidaten werden mit `slice(0, CAND)` gekürzt. Ein negativer Wert zählt dabei von hinten: Bei −5 bleiben alle bis auf fünf, bei −1000 bleibt keiner. Ohne Kandidaten passt die KI.

Mit `useMCTS` = 1 blieben in allen acht Fällen der Zug und die 30 Rollouts gleich.

**Was sie an Zeit kosten** (Schwer, `useMCTS` = 0, eine Mittelspielstellung, je drei Messungen im Container):

| Werte | Zeit je Zug |
|---|---:|
| Standard | 22 ms |
| alle 17 auf 30 | 392 bis 400 ms |
| alle 17 auf ihrem erlaubten Maximum | 1 862 bis 1 959 ms |
| alle 17 auf 100 | 1 832 bis 1 968 ms |
| alle 17 auf 500 | 3 620 bis 3 622 ms |
| nur `candMid` auf 500 | 25 bis 26 ms |

Bei 500 greift die Notbremse beim Doppelten des Zeitbudgets von 1 800 ms. Grenzen allein machen den Zug nicht schnell: Schon mit erlaubten Werten dauert er fast zwei Sekunden.

## 5. G09 und G09b: Wann der Hinweis zu sehen ist

| Zeitpunkt | im Protokoll auf dem Bildschirm | intern vorhanden (`state.log`) |
|---|---|---|
| nach dem Laden, auch drei Sekunden später | nein | ja |
| nach dem nächsten Zug oder Pass | ja | ja |
| nach „Neues Spiel“ vor dem ersten Zug | nein | nein |
| nach erneutem Laden der Seite | nein | nein |

- Die alten Einstellungen sind dabei immer schon gelöscht. Das war Absicht (#155).
- Mit der Fassung vom 13.10.2026 (`c429df2d`) ist es genauso. Die Lücke besteht also, seit es den Hinweis gibt.
- Betroffen ist nur, wer vor dem 13.10.2026 Einstellungen gespeichert und das Spiel seitdem nicht geöffnet hat. Wie viele das sind, ist nicht bekannt.

## 6. T-1: Berichtigung

Claude hatte geschrieben, der Fehler lasse sich unter Linux nicht auslösen. Das gilt nur für den Testlauf selbst. Von den 107 981 Byte des Kindprozesses `--punkte` kommen an:

| Ziel | Mac (#638 und M5-Paket) | Linux-Paket | Container |
|---|---|---|---|
| Datei | alle | alle | alle |
| Testlauf (`spawn`) | 65 536 Byte unter Node 24, 8 192 unter Node 22, Test bricht ab | alle, 7 Tests bestanden | 7 Tests bestanden |
| Shell-Pipe | nicht gemessen | nicht gemessen | 65 536 Byte in 11 von 12 Läufen, einmal 81 920 |

**M5-Paket** (`mac-t1/`, virtuelle Maschine auf einem Apple M5, macOS 26.6.2, Stand `bf3d057`, 02.01.2027, 09:01 bis 09:02 MEZ):

- **Bedingungen:** Nach Hazeberrys Angabe hat Claude den Lauf gemacht, nicht Grok. Den Auftrag hat Hazeberry nachgereicht. Er verlangte den Apple M5 Pro (Virtual), einen sauberen Checkout, beide Node-Versionen getrennt, keine Änderung am Code, keine Actions und keine vollständige Testsuite. Die erwarteten Zahlen standen schon darin (107 981, 65 536 und 8 192 Byte). Der Lauf war also eine gezielte Wiederholung, keine blinde Prüfung.
- Der Test bricht unter Node 24.22.1 und 22.14.0 ab, jeweils mit Exit 1 nach drei bestandenen Tests.
- Je drei Läufe des Kindprozesses über eine Pipe lieferten 65 536 Byte (Node 24) und 8 192 Byte (Node 22), immer mit Exit 0. #638 kannte für Node 22 nur eine Probe mit 100 000 Zeichen.
- Claude hat die Rohdaten nachgerechnet: Die Pipe-Ausgabe ist genau der Anfang der Dateiausgabe. Diese ist bytegleich mit der aus dem Container.
- `index.html`, `tests/rahmen.js` und `tests/punkte-bewertung.js` sind auf `main` (`6f64f3c`) unverändert. Der Befund gilt dort also auch.

**Zum Lösungsvorschlag in #638:** Nur den Rückruf zu ergänzen, reicht nicht. Ohne `return` läuft das Skript weiter und liest `--strecken` als Dateinamen, drei Tests scheitern. So steht es im M5-Paket, im Container kam dasselbe heraus (`container/belege/t1-ohne-return.txt`). Die Vorabfestlegung sieht das `return` vor.

Bei größeren Ausgaben schneidet Linux auch über `spawn` ab. Von 1 MB kamen in 20 von 20 Läufen nur 146 176 Byte an.

Ob über die Shell-Pipe etwas fehlt, hängt davon ab, wie schnell der Leser liest. Bei der Umsetzung kam am alten Stand in einem von sechs Läufen alles an. Mit einem langsamen Leser fehlte immer etwas (Vorabfestlegung §10).

Die Korrektur lässt sich also auch in der CI prüfen. Der Mac bleibt nötig, weil nur dort der Testlauf selbst scheitert.

## 7. Einschränkungen

**Zufall**

- Leicht und Mittel ziehen mit Zufall, und die Zusatzprüfungen im Linux-Paket setzten keinen Startwert. Unterschiedliche Züge beweisen dort nichts. Das zeigt ein Gegenbeispiel: Auch Schwer mit `useMCTS` = 1 zog bei `candOpen` 8 und 1 verschieden, obwohl dieser Weg den Wert nie liest.
- Tragfähig sind für Leicht und Mittel nur die Zählungen: 0 Lesezugriffe und 0 Rollouts.
- In G06 hat der KI-Zug nach „Neues Spiel“ keinen Startwert.
- Die Tabellen in §4 haben einen festen Startwert, aber je nur eine Stellung. Über die Spielstärke sagen sie nichts. Die Zeiten gelten nur für den Container.

**Ablauf**

- G09b stand nicht im Plan. Grok hat den Fall nach dem ersten Lauf ergänzt und auf dem Mac einmal ausgeführt. Mit den beiden Wiederholungen sind es drei Läufe.
- G06: Das Spiel beendet den Worker. Eine verspätete Antwort der alten Partie hat kein Lauf erzwungen. „Neues Spiel“ kam 49, 94 und 109 ms nach der Anfrage, jedes Mal während der Rechnung.
- G07 ist ein Ersatzfall, weil das Spiel keine Partien speichert. In G04 ist die Stellung eingesetzt, nicht gespielt.
- In `linux/t1-und-erster-lauf/` folgt die Bezeichnung G08/G09 nicht Groks Plan. Maßgeblich ist `linux/original-lauf/`.
- Nur Chromium mit Maus. Handy, Firefox und Safari sind nicht geprüft.
- Das M5-Paket stammt aus einer virtuellen Maschine. #638 nennt nur „macOS auf Apple Silicon“. Für denselben Rechner spricht, dass beide Node-Versionen gleich sind und der Commit von #638 die Zeitzone der VM trägt (UTC−8). Ausdrücklich steht es nirgends.
- In `container/skripte/t1-pipe.sh` sollte der Leser in drei Läufen eine Sekunde warten. Das blieb ohne Wirkung, weil der Kindprozess länger rechnet, bevor er schreibt. Die gezählten Byte stimmen.

## 8. Belege

Unter `docs/daten/bughunt-20270101/`, Prüfsummen in `SHA256SUMS`:

| Ordner | Inhalt |
|---|---|
| `mac/` | Groks Paket: Bericht, Plan, Skripte, Rohdaten |
| `mac-t1/` | M5-Paket: T-1 auf macOS unter Node 22 und 24, Stand vor der Korrektur |
| `linux/` | Linux-Paket: Wiederholung, Zusatzprüfungen, T-1 unter Node 22 und 24 |
| `container/original/` | Claudes Wiederholung der zehn Fälle |
| `container/skripte/`, `container/belege/` | eigene Prüfungen zu §3 bis §6 |
| `container/prototyp/` | Prüfung des Korrekturentwurfs, siehe Vorabfestlegung §6 |
| `container/umsetzung-t1/` | Umsetzung von T-1: beide Tests mit alter und neuer Ausgabe, siehe Vorabfestlegung §10 |

Gegenüber den drei eingereichten ZIP-Dateien ist geändert:

- In `mac/belege/befehle.txt` steht 33-mal `$HOME` statt des persönlichen Pfads. Das Linux-Paket war schon anonymisiert.
- Sechs Hilfsskripte im Linux-Paket tragen nicht die Lizenzzeile dieses Repos. Sie heißen deshalb `.js.txt`, der Inhalt ist unverändert.
- Auch die drei Skripte im M5-Paket haben keine solche Zeile. Sie enden auf `.js.txt` und `.sh.txt`. Das `SHA256SUMS` des Pakets nennt noch die alten Namen.
- `faelle.js` heißt im Mac- und im Linux-Paket `faelle.js.txt`, der Inhalt ist unverändert. Das Skript ruft die Engine auf. Für jede solche `.js`-Datei verlangt `tests/passregel-versuch.js` (T-PR1) einen Eintrag in einer Liste. Sie soll Messwerkzeuge erfassen, diese Skripte sind Archiv. Aus demselben Grund enden auch `container/original/skripte/faelle.js.txt` und `container/skripte/g08-wirkung.js.txt` auf `.txt`. Zum Wiederholen die Endung `.txt` entfernen.

SHA-256 der ZIP-Dateien:

- Mac: `c4cf0dff0d23c12fedd5e3f1879dfe456bb1391f3c15dbcb982039b2676b2ba1`
- Linux: `b35ecb6ea55db4b00cf8aea034e7c5d907a3c93baa81afd1951dd507e6682666`
- M5: `5f779efcc58a749c6950690305d6a9c5a82cce4b0c9fee87040d2360a39777f8`
