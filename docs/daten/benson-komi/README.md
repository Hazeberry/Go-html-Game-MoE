<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Weiß gibt trotz Führung durch Komi auf

Befund aus [#489](https://github.com/Hazeberry/Go-html-Game-MoE/pull/489), gefunden auf den Ständen `7e71b77` und `b106a52`. Weiß spielt auf „Schwer“ nach den Halbzügen 2137 und 2139 Pass und gibt nach Halbzug 2141 auf. Schwarz hat vor jeder Entscheidung einen Stein gesetzt. Der Benson-Filter verwirft jeweils alle sechs, fünf bzw. vier legalen Kandidaten.

**Stand 22.12.2026: behoben.** Seit #494 gibt es den Schalter `resignKomi` (`docs/komi-aufgabe-schalter-vorabfestlegung.md`), seit dem 22.12.2026 mit Standard 1 (`docs/resign-komi-aktivierung-vorabfestlegung.md`). Weiß passt damit in dieser Stellung und gewinnt nach der Schlusszählung 185,5 zu 183. Mit `resignKomi` 0 zeigt sich der Befund weiter.

| `resignKomi` | Komi | Flächenvorschau an allen drei Prüfpunkten | Entscheidungen nach 2137, 2139, 2141 | |
| ---: | ---: | --- | --- | --- |
| 0 | 0 | Schwarz +5 | Pass, Pass, Aufgabe | richtig, Weiß liegt hinten |
| 0 | 7,5 | Weiß +2,5 | Pass, Pass, Aufgabe | **der Befund**, Weiß führt |
| 1 (Standard) | 0 | Schwarz +5 | Pass, Pass, Aufgabe | richtig, Weiß liegt hinten |
| 1 (Standard) | 7,5 | Weiß +2,5 | Pass, Pass, Pass | richtig, Weiß führt |

Alle Varianten verwenden dieselbe konstruierte Zugfolge und getrennte Engine-Instanzen. Das Skript prüft die Legalität mit dem Regelgenerator der Engine und vergleicht beide Ausgaben der Flächenvorschau. In 1 000 Selbstspielpartien kam diese Aufgabe nicht vor (`docs/komi-aufgabe-vorabfestlegung.md` §12); wie häufig sie in Partien gegen Menschen ist, ist nicht gemessen.

## Reproduktion

Vom Repository-Stamm mit Node.js ausführen:

```sh
node docs/daten/benson-komi/komi-regression.cjs index.html      # beide Schalterstellungen
node docs/daten/benson-komi/komi-regression.cjs index.html 0    # nur mit resignKomi 0 (der Befund)
node docs/daten/benson-komi/komi-regression.cjs index.html 1    # nur mit resignKomi 1 (Standard)
```

Exit 0 heißt: Die Entscheidungen entsprechen der Tabelle, bei `resignKomi` 0 also samt der falschen Aufgabe. Ein Stand vor #494 kennt den Schalter nicht; dort endet das Skript für `resignKomi` 1 mit Exit 1.

Als Regressionstest läuft das Skript in `tests/benson-komi.js`.
