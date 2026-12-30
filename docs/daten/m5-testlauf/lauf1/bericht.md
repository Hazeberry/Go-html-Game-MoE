<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Testlauf auf Apple M5, 30.12.2026

Am 30.12.2026 zwischen 14:04 und 14:46 MEZ lief die Testsuite und die Nachrechnung aus [PR #615](https://github.com/Hazeberry/Go-html-Game-MoE/pull/615) auf einem Apple M5 Pro (Virtual), `arm64`, macOS. Das ist kein Messlauf: keine Partien gegen GNU Go als Stärkevergleich, keine Änderung an Engine, Standardwerten oder Workflows.

Stand der Engine und der Tests: `261884be` (`main`). Die Nachrechnung aus PR #615 verwendet denselben Engine-Stand; der PR ändert nur `docs/passregel-handpartie-400.md`. Node `v24.22.1`. CI fährt Node 22 auf Ubuntu 24.04.

Rohdaten liegen in diesem Ordner.

## Nachrechnung aus PR #615

Beide JavaScript-Blöcke aus `docs/passregel-handpartie-400.md` liefen im Projektstamm als `.cjs` mit Node. Exit jeweils 0. Quelle: `nachrechnung.txt`.

Partie 1, Gebietswertung:

```
301 152.5 89.5 false
353 126.5 126.5 true
389 108.5 108.5 true
399 103.5 117.5 false
```

Partie 2, Flächenwertung: keine Konsolenausgabe, alle Zusicherungen erfüllt.

## Testsuite

Aufrufe wie in CI, nacheinander:

- `REQUIRE_GIT_ENGINE=1 node tests/run.js --ohne-browser --ohne-gnugo`
- `REQUIRE_GNUGO=1 REQUIRE_GIT_ENGINE=1 node tests/run.js --nur-gnugo`
- `REQUIRE_BROWSER=1 node tests/run.js --nur-browser`

| Lauf | Ergebnis | Dauer | Rohdaten |
|---|---|---:|---|
| Node, `/bin/bash` 3.2.57 | 11 von 116 Dateien rot | 7:46 min | `node-bash32.txt` |
| Node, Homebrew-Bash 5.3.20 vor `/bin/bash` | 4 von 116 Dateien rot | 8:21 min | `node-bash5.txt` |
| GNU Go | 10 von 10 Dateien rot | unter 1 s | `gnugo.txt` |
| Browser, Gesamtlauf | hing nach der ersten Suite | über 15 min, abgebrochen | `browser-gesamtlauf.txt` |
| Browser, Suiten einzeln | 12 von 12 Suiten ohne fehlgeschlagenen Test | 99 s | `browser-einzeln/`, `browser-einzeln.json` |

### Node mit Bash 3.2

Rot: `netz-zugkontext.js`, `netz-top-schutz.js`, `muster-anker-stufe2.js`, `dagger.js`, `komponenten.js`, `zaehlung-katago.js`, `zaehlung-katago-diagnose.js`, `katago-zugdiagnose.js`, `eigene-freiheiten-messung.js`, `katago-bouzy.js`, `kandidaten-orakel-haupt.js`.

Sieben dieser Dateien scheitern an Bash 3.2: `declare -A` ist ungültig, danach `D: unbound variable`. Die Skripte unter `auswertung/komponenten/` nutzen assoziative Arrays.

### Node mit Bash 5

Dieselben Engine- und Werkzeugtests sind grün. Rot bleiben vier KataGo-Dateien, weil macOS kein `/proc/cpuinfo` hat:

- `zaehlung-katago.js`: „Maschine nicht protokolliert“, 0 Maschinenprotokolle statt 22
- `zaehlung-katago-diagnose.js`: `maschine läuft: erwartet 0, bekommen 1`
- `katago-zugdiagnose.js` und `katago-bouzy.js`: `FileNotFoundError: /proc/cpuinfo` in `auswertung/katago-zugdiagnose/lauf.py`

### GNU Go

GNU Go 3.8 ist unter `/opt/homebrew/bin/gnugo` installiert. Die Suiten prüfen fest `/usr/games/gnugo`. SIP verhindert, `/usr/games` anzulegen. Mit `REQUIRE_GNUGO=1` lautet der Fehlschlag: `/usr/games/gnugo fehlt`.

### Browser

Playwright 1.56.1, Chromium 141.0.7390.37. Alle zwölf Suiten melden 0 fehlgeschlagen. `browser-resign-komi.js` blieb nach „8 bestanden · 0 fehlgeschlagen“ in `browser.close()` stehen; der Gesamtlauf hing dort. Einzeln beendet, mit Abbruch nach der Zusammenfassung: 23 s. Die übrigen elf Suiten endeten mit Exit 0.

| Suite | Tests | Exit | Hinweis |
|---|---:|---:|---|
| `browser-resign-komi.js` | 8 | nach Zusammenfassung beendet | hing in `browser.close()` |
| `browser-resign-vorschau.js` | 9 | 0 | |
| `browser-undo-aufgabe.js` | 9 | 0 | |
| `browser-nan.js` | 3 | 0 | |
| `browser-ui.js` | 67 | 0 | |
| `browser-zaehlvorschau.js` | 7 | 0 | |
| `browser-passregel.js` | 3 | 0 | |
| `browser-diagonalauge.js` | 7 | 0 | |
| `browser-zeiten.js` | 3 | 0 | |
| `browser-undo-farbwechsel.js` | 4 | 0 | |
| `browser-korrektur-gruppe2.js` | 4 | 0 | |
| `browser-korrektur-gruppe4.js` | 12 | 0 | |

## Aussagegrenze

Der Lauf gilt für diese macOS-VM auf M5, Node 24 und die genannten Bash-Fassungen. Er ersetzt nicht die CI auf Ubuntu 24.04. Die Engine-Suiten selbst sind grün, sobald Bash 5 im Pfad liegt. Offen bleiben die Ubuntu-Pfade `/proc/cpuinfo` und `/usr/games/gnugo` sowie das Hängen von `browser.close()` in `browser-resign-komi.js`.
