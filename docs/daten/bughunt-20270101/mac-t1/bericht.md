# T-1 auf dem Apple M5: Bestandsaufnahme

02.01.2027, 09:01 bis 09:02 MEZ. Nur kurze lokale Funktionstests. Kein Code geändert, keine Systemeinstellung geändert, keine Actions, kein Push.

## Urteil

| | Node 24.22.1 | Node 22.14.0 |
|---|---|---|
| Urteil | **reproduziert** | **reproduziert** |
| Test-Exitcode | 1 | 1 |
| Tests | 3 bestanden, der 4. bricht ab, 5 bis 7 liefen nicht | genauso |
| Übersprungene Tests | keine gemeldet | keine gemeldet |
| Datei | 107 981 Byte, Exit 0 | 107 981 Byte, Exit 0 |
| Pipe, 3 Läufe | je 65 536 Byte in einem Block, Exit 0 | je 8 192 Byte in einem Block, Exit 0 |
| Es fehlen | 42 445 Byte | 99 789 Byte |
| Bytegleich | nein, die Pipe enthält genau den Anfang der Datei | genauso |
| JSON aus der Datei | lesbar: 56 Entscheidungen, 47 punkte, 4 vorher, 5 ohne | genauso |
| JSON aus der Pipe | nicht lesbar: `Unexpected end of JSON input` | nicht lesbar: Fehler an Position 8172 |

Die Dateiausgaben beider Versionen sind gleich (SHA-256 `06ed163e…`) und entsprechen der Referenz.

## Beleg, dass es T-1 ist

- Der Fehler kommt aus `JSON.parse` im Elternprozess, `tests/punkte-bewertung.js` Zeile 109.
- Der Text in der Fehlermeldung ist Byte für Byte die abgeschnittene Pipe-Ausgabe (`belege/fehlertext-gegen-pipe.txt`).
- Der Kindprozess meldet trotzdem Exit 0. Der Elternprozess kann den Verlust daran nicht erkennen.
- Die beiden anderen Teilausgaben des Tests sind kleiner als 8 192 Byte: `--strecken` 4 544, `--staende` 7 380. Die Tests damit bestehen auf beiden Versionen. `--staende` liegt nur 812 Byte unter der Menge, die unter Node 22 ankam.

Ursache nach dem Code: Zeile 105 ruft direkt nach `console.log` `process.exit(0)` auf. Auf macOS schreibt Node asynchron in Pipes, der Rest geht dabei verloren.

## Rechner und Stand

- Apple M5 Pro (Virtual), `VirtualMac2,1`, arm64, macOS 26.6.2 (25G83). Es ist eine VM auf M5, kein physischer Mac.
- Zeitzone der Systemuhr: PST. Zeiten hier in MEZ.
- Node 24.22.1 war installiert. Node 22.14.0 stammt von nodejs.org, Prüfsumme stimmt, nur in den Arbeitsordner entpackt. Keine Ersatzversion nötig.
- Checkout: eigener Git-Worktree auf `bf3d0576cda943988ca67849d23519d42a6a8d93` mit voller Historie. `261884be` und `a5d1cb05` sind vorhanden. HEAD vorher und nachher gleich, `git status --short` vorher und nachher leer.
- `tests/punkte-bewertung.js`, `tests/rahmen.js` und `index.html` sind auf `main` (`6f64f3c5`) unverändert. Der Befund gilt dort also auch.

## Nicht T-1

| Thema | Einordnung |
|---|---|
| Bash 3.2 | Shell-Skripte mit `declare -A` brauchen Bash 4. `tests/punkte-bewertung.js` startet keine Shell-Skripte. Behandelt in #621. |
| KataGo | Vier Tests suchten die CPU in `/proc/cpuinfo`, das es auf macOS nicht gibt. Behandelt in #621. KataGo ist hier nicht installiert und für T-1 nicht nötig. |
| GNU Go | Die Suiten suchten fest `/usr/games/gnugo`. Behandelt in #621. GNU Go 3.8 ist hier installiert, T-1 nutzt es nicht. |
| `browser.close()` | Hänger beim Beenden von Chromium. Behandelt in #621. T-1 startet keinen Browser. |

Diese vier Punkte habe ich heute nicht neu getestet. Grundlage sind der M5-Testlauf vom 30.12.2026 und PR #621, der im Stand `bf3d057` enthalten ist.

## Nachtest

Ein freigegebener Korrekturstand liegt nicht vor. PR #640 ist ein Entwurf mit Vorabfestlegung, die Umsetzung braucht dort noch ein eigenes Go. Der Auftrag endet deshalb hier.

**Berichtigung zu #638:** Mein Vorschlag dort, nur `process.stdout.write(text, () => process.exit(0))` zu schreiben, reicht nicht. Das Skript läuft danach weiter und liest `--strecken` als Dateinamen. In einer Probe scheiterten dadurch drei Tests. Es braucht danach noch ein `return`, so wie es die Vorabfestlegung in #640 vorsieht.

## Wiederholen

```
bash skripte/alle.sh <Checkout> <Belegordner> <node24> <node22>
node skripte/fehlertext-gegen-pipe.js <Belegordner>
node tests/punkte-bewertung.js --strecken index.html > datei   # im Checkout, ebenso --staende
```

In den Textbelegen sind Benutzerpfade durch `<ARBEIT>` und `<HOME>` ersetzt. Die `.roh`-Dateien und die Dateiausgaben `punkte-*-datei.json` sind unverändert.
