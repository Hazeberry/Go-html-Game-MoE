<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur T-1, G08 und G09/G09b: Vorabfestlegung

**Stand: 02.01.2027. Status: Entwurf, nichts davon ist umgesetzt.**

Go von Hazeberry am 02.01.2027 für diese Festlegung. **Die Umsetzung braucht ein eigenes Go.** Drei Fragen sind offen (§8).

| Befund | Priorität | Ziel (von Hazeberry vorgegeben) | Quelle |
|---|---|---|---|
| T-1 | mittel | Vollständige Prozessausgabe, Verifikation auf macOS | PR #638, `docs/bughunt-20270101-nachtrag.md` §6 |
| G08 | niedrig | Unter- und Obergrenzen bei Eingabe und Laden durchsetzen | `docs/bughunt-20270101-nachtrag.md` §3, §4 |
| G09/G09b | niedrig | Hinweis unmittelbar sichtbar machen und unbeabsichtigten Verlust verhindern | dort §5 |

## 1. Grundsatz

Hazeberrys Vorgabe: „Gültige Parameter und das bisherige Standardverhalten müssen unverändert bleiben.“ Daraus folgt:

- **T-1** ändert nur Dateien unter `tests/`.
- **G08 und G09** ändern nur das Hauptskript der `index.html`. Die drei Engine-Blöcke bleiben byteidentisch. SHA-256 am Stand `8788e52`:
  - `shared-go-logic`: `dff6300e9569e00c4d3855041be33a104d57148df70b46481e25c3384b37cdfb`
  - `worker-ai`: `b4d780e589f2832741f316a408f61bb8645703aeca4e4f2d827550655c36c5c3`
  - `policy-net`: `f15990ca772299bf075781353b60e8a6bd098fc5c6da4db3b6c3ade98cae8a5e`
- `PARAMS_DEFAULT` bleibt gleich. Kein Schalter, kein Messlauf, kein Engine-Vergleich.
- **Zwei getrennte PRs:** erst T-1, dann G08 mit G09/G09b. Jeder ist für sich rücknehmbar.

## 2. Befunde

Zeilen am Stand `8788e52`.

- **T-1** (`tests/punkte-bewertung.js` Zeile 105): Der Kindprozess schreibt sein Ergebnis mit `console.log` und ruft sofort `process.exit(0)` auf. Was die Pipe noch nicht angenommen hat, geht verloren, und der Exit-Code ist trotzdem 0. `tests/netz-top-schutz.js` Zeile 51 und 52 ist genauso gebaut. Dort sind es heute höchstens 706 Byte, deshalb fällt es nicht auf.
- **G08, Eingabe** (`dashCrdUpdate`, Zeile 8573): Die Tabelle CAND/R/D nimmt jeden Wert über 0 an. Ihre 17 Felder haben Grenzen, aber niemand liest sie. Die übrigen 95 Felder begrenzt `dashUpdate`.
- **G08, Laden** (`dashLoadSaved`, Zeile 8663): Gespeicherte Werte werden für alle Felder ohne Blick auf die Grenzen übernommen.
- **G09** (Zeile 8678): Der Hinweis kommt ins Protokoll, nachdem es zum letzten Mal gezeichnet wurde (Zeile 7406).
- **G09b** (`resetGame`, Zeile 6196): „Neues Spiel“ leert das Protokoll. Ein Hinweis, den noch niemand sehen konnte, ist damit weg.

## 3. T-1: Ausgabe zu Ende schreiben

Eine gemeinsame Funktion in `tests/rahmen.js`:

```js
const gibAusUndEnde = text => process.stdout.write(text, () => process.exit(0));
```

Der Prozess endet erst, wenn die Ausgabe übergeben ist. Beide Testdateien benutzen sie und verlassen danach mit `return` den Rest der Datei. Ohne `return` liefe das Skript weiter, und drei Tests würden scheitern (Nachtrag §6). Der Text bleibt Byte für Byte gleich. In `gtp-ki.js` und `tests/gtp-attrappe.js` steht diese Lösung schon.

**Prüfung auf macOS, vor dem Merge:**

1. Auf dem Mac, auf dem der Fehler gefunden wurde, mit Node v22.14.0 und v24.22.1.
2. `node tests/punkte-bewertung.js` am Stand vor der Korrektur: Es muss der bekannte Abbruch kommen (Exit 1). Kommt er nicht, ist die Prüfung ungültig, weil sie dort nichts beweist.
3. Am Stand nach der Korrektur: je Node-Version fünfmal Exit 0, alle Tests bestanden, keiner übersprungen.
4. `node tests/netz-top-schutz.js` nach der Korrektur: je Node-Version einmal Exit 0.
5. Ausgabe und Exit-Codes kommen als Beleg in den PR, ohne persönliche Pfade.

Der Stand vor der Korrektur ist am 02.01.2027 auf einem Apple M5 (virtuelle Maschine) mit beiden Node-Versionen belegt, je Exit 1 (Nachtrag §6). Der Rechner ist für die Prüfung also geeignet. Schritt 2 ersetzt das nicht, er läuft bei der Umsetzung noch einmal mit.

## 4. G08: Grenzen durchsetzen

Maßgeblich sind `min` und `max` am jeweiligen Feld. Eine zweite Liste gibt es nicht.

**Eingabe:** `dashCrdUpdate` begrenzt wie `dashUpdate`.

| Eingabe in der Tabelle | heute | danach |
|---|---|---|
| über dem Maximum, etwa CAND 500 | 500 | 30 |
| Tiefe 1 (Minimum 2) | 1 | 2 |
| 0 oder negativ | alter Wert bleibt | Minimum |
| innerhalb der Grenzen | wie eingegeben | wie eingegeben |

Während des Tippens schreibt nichts ins Feld. Erst beim Verlassen zeigt es den geltenden Wert, wie seit der Korrektur B-1.

**Laden:** Sobald das Dashboard aufgebaut ist, wird jeder geladene Wert mit Feld auf dessen Grenzen gesetzt. Das Feld zeigt den begrenzten Wert, die Konsole nennt den alten. Der Speicher selbst wird erst beim nächsten „Speichern“ überschrieben.

**Warum gültige Werte gleich bleiben:**

- Alle Standardwerte und alle vier Spielstile liegen innerhalb der Grenzen.
- Seit es das heutige Speicherformat gibt (13.10.2026), ist keine Grenze geändert worden, geprüft an allen 71 Fassungen auf `main`. Was damals gültig gespeichert wurde, ist es noch.

**Was sich ändert:** Wer bewusst einen Wert außerhalb der Grenzen gespeichert hat, etwa CAND 40, bekommt danach 30. Im Standard (`useMCTS` = 1) hat das keine Wirkung auf die KI.

## 5. G09 und G09b: Hinweis zeigen und behalten

- `dashLoadSaved` merkt sich den Hinweis zusätzlich in `state.ladeHinweis`.
- **G09:** Am Ende des Dashboard-Aufbaus wird neu gezeichnet, aber nur, wenn es einen Hinweis gibt. Er steht dann im Protokoll **und in der Meldungszeile**.
- **G09b:** „Neues Spiel“ übernimmt den Hinweis ins leere Protokoll, solange noch kein Zug gespielt ist. Nach einer Partie mit Zügen räumt „Neues Spiel“ ihn weg, und er kommt nicht wieder.

**Warum auch die Meldungszeile:** Das Protokoll liegt weit unten. Abstand vom oberen Rand in Pixeln, gemessen am Prototyp in Chromium (Handys nachgestellt):

| Fenster | Meldungszeile | Protokoll |
|---|---:|---:|
| Rechner, 800 hoch | 605, **sichtbar** | 993, erst nach Scrollen |
| Rechner, 1080 hoch | 605, **sichtbar** | 993, **sichtbar** |
| Handy, 780 hoch | 962, erst nach Scrollen | 1 350, erst nach Scrollen |
| Handy, 915 hoch | 1 002, erst nach Scrollen | 1 390, erst nach Scrollen |

Ob etwas im Fenster liegt, folgt hier aus Abstand, Höhe und Fensterhöhe. `sichtbar: true` in `sicht.txt` heißt nur, dass das Element gezeichnet wird.

**Bekannte Grenzen:**

- Auf dem Handy muss man auch danach ein Stück scrollen.
- Die Meldungszeile wird mit dem nächsten Zug frei. Im Protokoll bleibt der Hinweis stehen.
- Wer die Seite vor dem ersten Zug neu lädt, sieht den Hinweis nicht noch einmal. Bis dahin stand er in Meldungszeile und Protokoll.

## 6. Tests und Prüfung am Prototyp

Der Entwurf ist außerhalb des Repos gebaut und geprüft. Änderungssatz, Prüfskripte und Ausgaben liegen unter `docs/daten/bughunt-20270101/container/prototyp/`. **Im Spiel und in den Tests des Repos ist nichts geändert.** Die Prüfungen werden bei der Umsetzung zu festen Tests.

| Test | Prüfung | heute | Prototyp |
|---|---|---|---|
| T-T1-1 | `--punkte` über eine Shell-Pipe: gleiche Byte wie in eine Datei | rot, 65 536 oder 81 920 von 107 981 | grün, 6 von 6 Läufen |
| T-T1-2 | 1 MB über `gibAusUndEnde`, mit `spawn` und Shell-Pipe | alte Bauart: 0 von 40 vollständig | grün, 40 von 40 |
| T-G08-1 | Eingabe außerhalb der Grenzen, alle 112 Felder | rot, 17 Felder | grün |
| T-G08-2 | Laden über dem Maximum und unter dem Minimum, alle 112 Felder | rot, 112 Felder | grün |
| T-G08-3 | Kontrolle: Standard, gespeichertes Minimum und Maximum, vier Spielstile, ungültige Typen | grün | grün |
| T-G09-1 | Hinweis nach dem Laden sichtbar, im Protokoll genau einmal | rot | grün |
| T-G09-2 | „Neues Spiel“ vor dem ersten Zug behält ihn, nach einer Partie nicht | rot | grün |
| T-G09-3 | Kontrolle: ohne alten Speicherstand kein Hinweis | grün | grün |

Die Tests zu G09 lesen den Bildschirm, nicht `state.log`. Der vorhandene Test liest nur `state.log` und konnte den Fehler deshalb nicht sehen.

Dazu am Prototyp: alle 13 Browser-Suiten bestanden (149 Tests), ebenso `punkte-bewertung.js`, `netz-top-schutz.js` und `testlauf.js`. Die drei Engine-Prüfsummen sind gleich (`engine-bloecke.txt` bei den Belegen). Nicht geprüft sind macOS und die vollständige Testreihe. Beides gehört zur Umsetzung.

## 7. Abnahme

Es gibt nur **gültig** oder **ungültig**. Ungültig heißt: kein Merge, Grund nennen.

**T-1 ist gültig, wenn:**

1. T-T1-1 am alten Stand rot ist und beide Tests am neuen grün sind.
2. die Prüfung auf macOS nach §3 bestanden ist.
3. die CI grün ist.

**G08 mit G09/G09b ist gültig, wenn:**

1. die drei Engine-Prüfsummen aus §1 unverändert sind, gerechnet mit `bloecke()` aus `auswertung/netz-zugkontext/meta.js`. Der Test `tests/engine-bloecke.js` reicht dafür nicht, er vergleicht nur feste Commits.
2. jeder Test am alten Stand so ausfällt wie in §6 und am neuen grün ist.
3. alle Browser-Suiten und die CI grün sind.

## 8. Offene Fragen an Hazeberry

1. **Was heißt „Verlust“ bei G09?** Ich lese es als Verlust des Hinweises. Die alten Einstellungen selbst bleiben verworfen, das war seit #155 Absicht. Vorschlag: so lassen.
2. **Hinweis auch in der Meldungszeile?** Vorschlag: ja, siehe §5. Ohne sie bleibt er in kleinen Fenstern unter dem sichtbaren Bereich.
3. **Wer prüft T-1 auf dem Mac?** Aus dieser Umgebung geht das nicht. Vorschlag: auf dem Mac, auf dem der Fehler gefunden wurde, nach der Liste in §3. Ein Lauf auf `macos-15` in Actions ginge auch, bräuchte aber ein eigenes Go.

## 9. Nicht Teil dieser Korrektur

- **Rund 90 weitere Stellen**, die erst ausgeben und dann sofort `process.exit()` aufrufen (grobe Textsuche), meist Berichte in `auswertung/`. In sieben Skripten davon schickt ein Workflow die Ausgabe durch eine Pipe. Gefährdet sind sie unter Linux erst ab 65 536 Byte, auf dem Mac unter Node 22 schon ab 8 192. Im Repo habe ich keine abgeschnittene Textdatei gefunden.
- **58 Parameter ohne Feld**, darunter `punkteBewertungAb`. Für sie gibt es keine Grenze, auf die man sie setzen könnte.
- **Gebrochene Werte** in ganzzahligen Feldern beim Laden, etwa CAND 4.7. Sie liegen innerhalb der Grenzen und gelten wie bisher.
- **Die Summe von `rolloutWeight` und `scoreWeight`** beim Laden. Jeder Wert wird für sich begrenzt.
- **Die Engine selbst.** Wer ihr über den Harness einen Wert außerhalb der Grenzen gibt, bekommt ihn wie bisher.
