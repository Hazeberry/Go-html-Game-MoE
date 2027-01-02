# Eigenständiger Bug Hunt Browser-Go, 01.01.2027

**Abschluss: Vollständig im geforderten Umfang.** 9 eigene Fälle ausgeführt: 7 bestanden, 2 fehlgeschlagen, 0 unklar, 0 blockiert. 1 neuer Befund (G09), 1 bekannter Befund bestätigt (G08). G07 prüft einen Ersatzablauf, weil das Spiel keine Partien speichert.

## Ausgangslage
- `main` `8788e52e2c27a21e01af94ea9b53ca2f5192d678` (Merge von #637), separater Checkout, `git status --short` vorher und nachher leer.
- macOS 26.6.2 (arm64), Node v24.22.1, Chromium 141.0.7390.37 headless, Playwright 1.56.1.
- 20:13:53 bis 20:17:37 MEZ. Kein Push, PR, Merge, Actions- oder Messlauf.
- Vorwissen: T-1 aus #638, die Befunde aus `docs/bughunt-20261219.md` (A-1 bis A-4, B-1 bis B-3) und die in `tests/browser-ui.js` aufgezählten früheren Korrekturen (D-1, W-1, D-2, K-1/K-2, L-1, R-1, B-1 bis B-3, UI-1 bis UI-3, TRAIN-1/2, NET-1, BR-1). Dass `dashCrdUpdate` schon dokumentiert war, wusste ich vorher nicht.

## Prüfprotokoll
Befehl je Fall: `node skripte/faelle.js <ID> <checkout>`. Fundstellen in `index.html`. Koordinaten (x,y) ab 0, oben links. Zugfolgen und Soll stehen vorab in `plan.md`.

| ID | Funktion, Zeile | Eingabe | Soll und Begründung | Ist | Status | Rohbeleg |
|---|---|---|---|---|---|---|
| G01 | `placeStone` 6133 | Eckzug (0,0) mit und ohne Schlag | Mit Schlag legal, ohne abgelehnt (Schlag vor Selbstmordprüfung) | A: 1 Gefangener, Weiß am Zug. B: „Suizid verboten.“, Zustand gleich | bestanden | belege/G01.jsonl |
| G02 | `placeStone` 6137, 6158 | Ko, sofortiger und später Rückschlag | Sofort verboten, Historie gleich; später erlaubt | Wie Soll | bestanden | belege/G02.jsonl |
| G03 | `pass` 6173 | Pass, Pass gegen Pass, Zug, Pass | Nur zwei Pässe in Folge beenden, danach keine Eingabe | Wie Soll | bestanden | belege/G03.jsonl |
| G04 | `finalAreaScore` 6250, `finalTerritoryScore` 6270 | Zwei Wände, 38 neutrale Punkte, 3:1 Gefangene, gespiegelt | Von Hand: Area Schwarz +11.5, Territory +13.5 | Beide Werte, auch gespiegelt und in der Vorschau | bestanden | belege/G04.jsonl |
| G05 | `getAIMove` 5601 | Ko-Stellung, Weiß, hard, 200 Sims, Aufgabe aus, Seed 42 | Brett unverändert, Zug nach eigenem Prüfer legal | (3,0), legal, Eingaben unverändert | bestanden | belege/G05.jsonl |
| G06 | `resetGame` 6196 | „Neues Spiel“ 49 ms nach Worker-Anfrage | Alte Antwort ohne Wirkung, nächster KI-Zug genau einmal | Worker beendet, keine alte Antwort, Brett nach 6 s leer, danach 1 Antwort | bestanden | belege/G06.jsonl |
| G07 | `dashSave`/`dashLoadSaved` 8653/8663, `load` 7835 | Parameter 33 speichern, neu laden; 4 beschädigte Einträge | Wert bleibt; Beschädigtes ignoriert, spielbar | Wie Soll | bestanden | belege/G07.jsonl |
| G08 | `dashCrdUpdate` 8573 | candOpen 500 (max 30), depthOpen 1 (min 2) | Begrenzung auf 30 und 2 laut Feldgrenzen | 500 und 1 übernommen | Fehler (bekannt) | belege/G08.jsonl |
| G09 | `dashLoadSaved` 8678 | `go_params` im alten Format, neu laden | Hinweis sichtbar im Protokoll (Kommentar, DOKU.md) | Nur intern und in der Konsole, `#log` leer | Fehler (neu) | belege/G09.jsonl, G09b.jsonl |

## Neuer Befund G09: Hinweis auf verworfene Einstellungen bleibt unsichtbar (Spiel, gering)
- **Auswirkung:** Wer noch Dashboard-Einstellungen von vor dem 13.10.2026 gespeichert hat, verliert sie beim Laden, ohne den Hinweis sofort zu sehen. Er erscheint erst mit der nächsten Aktualisierung der Oberfläche. Klickt man vorher „Neues Spiel“, geht er verloren (G09b, einmal ausgeführt).
- **Reproduktion:** `localStorage.setItem('go_params','{"openingMoves":30}')`, Seite neu laden.
- **Soll:** Hinweis im Zugprotokoll. **Ist:** Eintrag gelöscht, Hinweis in `state.log` und Konsole, `#log` leer.
- **Wiederholung:** 2 von 2 aus frischem Profil. **Gegenprobe:** Ein Zug danach macht den Hinweis sichtbar.
- **Vermutete Ursache:** `updateUI()` läuft zuletzt in Zeile 7406, `dashLoadSaved` schreibt erst danach (Aufruf 8327, Zeile 8678).
- **Prüflücke im Test:** `tests/browser-ui.js` Zeile 240/250 liest `state.log` statt `#log` und ist grün.

## Bekannter Befund G08: CAND/R/D-Tabelle ignoriert ihre Grenzen (Spiel, gering)
- **Auswirkung:** Werte außerhalb der deklarierten Grenzen landen in `PARAMS`. Laut Code nutzt sie die Stufe Mittel (Zeile 5983 ff.), mit Zeitgrenze. Folgen für Laufzeit oder Spiel habe ich nicht geprüft.
- **Reproduktion:** Dashboard, Tabelle CAND/R/D, Eröffnung CAND = 500. **Soll** 30, **Ist** 500; Tiefe 1 bleibt 1 statt 2.
- **Wiederholung:** je 2 von 2. **Gegenprobe:** `openingMoves` 500 wird auf 60 begrenzt; gültige 12 in candOpen wird übernommen.
- **Vermutete Ursache:** `dashCrdUpdate` (8573–8577) prüft nur `raw <= 0`.
- **Bekannt:** `docs/korrektur-b1-b3-vorabfestlegung.md` §3.1 nennt das fehlende Maximum ausdrücklich als „Nicht Teil“. Das Minimum ist dort nicht genannt; ich zähle es zum selben Befund.

## Abgleich und Bestandstests
- Verglichen mit #638 und dem früheren ZIP (nur T-1), `docs/bughunt-20261116.md`, `bughunt-20261219.md`, `bughunt-wiederholung.md`, `pruefbefunde-20261130.md`, `code-review.md`, `PEBBLE_KICK.md` und einer PR-Suche. Zu G09 fand ich nichts; #155 führte das Verwerfen ein. T-1 wurde nicht erneut ausgeführt, fremde Belege sind nicht enthalten.
- Bestandstests, getrennt gezählt: 17 bestanden, 0 fehlgeschlagen, 0 übersprungen (`regeln` 6, `komi` 8, `ko-suche` 2, ein Test aus `browser-ui`).
- Keine Umgebungsprobleme.

## Grenzen
Die Aussagen gelten nur für diese Fälle. In G04 wurde die Stellung eingesetzt. In G06 beendet das Spiel den Worker; eine tatsächlich verspätet eintreffende Antwort wurde nicht erzwungen. Nur Chromium mit Maus.
