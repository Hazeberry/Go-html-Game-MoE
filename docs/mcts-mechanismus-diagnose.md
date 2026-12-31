<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Warum zusätzliche MCTS-Simulationen die Zugwahl selten ändern

Explorative Mechanismusdiagnose vom 31.12.2026 auf dem Apple M5 Pro. Kein formaler Messlauf, keine Vorabfestlegung, keine Änderung der Spielstandardwerte und kein Vorschlag, einen Default zu ändern. Die formale Stufe 2 aus [PR #614](https://github.com/Hazeberry/Go-html-Game-MoE/pull/614) bleibt unberührt. Dieser Befund steht getrennt von der Skalierungsdiagnose in [PR #622](https://github.com/Hazeberry/Go-html-Game-MoE/pull/622).

Rohdaten und die daraus erzeugte Zählung: [`daten/mcts-mechanismus/`](daten/mcts-mechanismus/). `lauf1/suchen.jsonl.gz` bleibt, weil die spätere Prüfung diese Datei liest.

Nicht abgelegt, weil kein Test sie liest und das Skript sie mit denselben Seeds neu schreibt. Die Zählung bleibt in den Berichten.

| Datei | SHA-256 | Commit |
|---|---|---|
| `docs/daten/mcts-mechanismus/lauf1/roh.jsonl.gz` | `f48fbe93ba42c4fdb16f441b3ac36d90d38bd8e703d541e24cd06e477b659a7c` | `8e31f9f26c541d39cf946a973848475e40bcf9cf` |
| `docs/daten/mcts-mechanismus/erweiterung/suchen.jsonl.gz` | `fe8c25711136d230173e64f3ecc0dc48ff8099649b894864129995a34dbe5c4d` | `8e31f9f26c541d39cf946a973848475e40bcf9cf` |
| `docs/daten/mcts-mechanismus/erweiterung/roh.jsonl.gz` | `b43187047cc47f7052804700eb99a9100c9b523df1f9ffb44f529eea32faa708` | `8e31f9f26c541d39cf946a973848475e40bcf9cf` |

Engine `index.html` von `a0807d1edcff9345ee79ce1575914d3aa36d8d77`, SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`. Seeds 1, 2 und 3. Das Skript schreibt `suchen.jsonl` und `roh.jsonl`; die abgelegten Dateien waren gzip.

```
node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --alle
node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --arm referenz --stellungen docs/daten/mcts-mechanismus/auswahl.json --budgets 2500
node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --arm prior-9 --stellungen docs/daten/mcts-mechanismus/auswahl.json --budgets 2500
node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --arm wurzel-64 --stellungen docs/daten/mcts-mechanismus/auswahl.json --budgets 2500
node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --arm skala-1600 --stellungen docs/daten/mcts-mechanismus/auswahl.json --budgets 2500
node auswertung/mcts-mechanismus/lauf.js --aus ORDNER --arm rollout-96 --stellungen docs/daten/mcts-mechanismus/auswahl.json --budgets 2500
```

Die fünf Arm-Aufrufe gehören in denselben Ordner; das Skript setzt einen vorhandenen Lauf fort. Ein neuer Lauf kann andere Zeiten schreiben. Die Prüfsummen oben gelten für die weggelassenen Dateien.

## Was schon beantwortet war

Die neue Untersuchung wiederholt diese Befunde nicht.

| Quelle | Bereits beantwortet | Was diese Diagnose davon trennt |
|---|---|---|
| [`mcts-skalierung-diagnose.md`](mcts-skalierung-diagnose.md) | Von 2 500 auf 10 000 Simulationen wechselte in den zehn Stellungen kein Zug. Von 10 000 auf 25 000 wechselten nur die drei Suchen von `s29900000-z241`, M17 nach H11. H11 hatte schon bei 2 500 den höheren Q-Wert und den kleineren Prior. In `s29900001-z361` ist Q extrem komprimiert. GNU Gos Steinzug lag in fünf von acht Stellungen nicht unter den 16 Wurzelkindern. | Dieselben zehn Stellungen, aber mit der korrigierten Rekonstruktion, und jeweils nur ein Suchparameter verändert. |
| [`parameter-reihe.md`](parameter-reihe.md) | Bei 120 Simulationen gegen GNU Go Stufe 1 waren `raveK` 30 und 3000, RAVE aus, `phaseBlendWidth` und die Pass-Schwellen ohne belegten Stärkegewinn. `mctsPriorSharp` 0 und 1 waren deutlich schlechter. Die Pass-Schwellen ab Zug 120 und 150 sind bei den Defaults wirkungslos. | Keine Partien und keine Stärke. Gemessen wird, welcher Term die Besuche und die Zugwahl in einzelnen Stellungen bewegt. |
| [`prior-nachmessung.md`](prior-nachmessung.md), [`prior-neun.md`](prior-neun.md) | Schärfe 9 war ohne Netz ein Hinweis, mit dem heutigen Netz gegen GNU Go schlechter (−11,4) und im Selbstspiel unter 50 %. Der Default blieb 3. | Schärfe 9 wird hier nur als Mechanismusarm gelesen, nicht erneut als Stärkekandidat. |
| [`komponenten.md`](komponenten.md), [`komponenten-b.md`](komponenten-b.md) | Die Stärke trägt vor allem Netz und Muster. Die sieben übrigen Zusätze zusammen waren auf dem vollen Default nicht messbar, außer dem frischen Wurzelbaum gegen einen Fehler der Baumwiederverwendung. | Die Suche selbst, nicht das Abschalten von Netz oder Mustern. |
| [`kandidaten-orakel.md`](kandidaten-orakel.md) | GNU Gos Zug als zusätzliches Wurzelkind mit Spitzenprior verbesserte den Endstand. Die Default-Suche spielte diesen Zug an den Auslöserstellungen fast nie. | Die Wurzelbreite wird hier ohne Orakelzug und ohne Spitzenprior verändert. GNU-Go-Züge bleiben gekennzeichnet und gelten nicht als bewiesene beste Züge. |
| [`k3-wurzeldiagnose`](daten/k3-wurzeldiagnose/lauf2/bericht.md) | Beschreibend, Engine `98aa1ad`, Budgets 2600 und 5200, Prüfung mit Fuego. Die Hauptgröße, reproduziert und von Fuego schlechter bewertet, lag bei 4,2 %, 5,2 % und 8,4 %. | Andere Engine, andere Budgets, heutige Defaults. |
| [`endspiel-abraeumen.md`](endspiel-abraeumen.md), [`passregel-zaehldiagnose.md`](passregel-zaehldiagnose.md) | Die KI kann nach einem gegnerischen Pass weiterziehen. Die Zähldiagnose klärt eine Abweichung der Flächenzählung, nicht die Passentscheidung der heutigen Suche. | Die Passregel bleibt unverändert. Gefragt wird nur, welche Prüfung in den vorhandenen Stellungen tatsächlich greift. |

## Aufbau

- Maschine: Apple M5 Pro (Virtual), `arm64`, Node `v24.22.1`.
- Engine: unverändertes `index.html`, SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`. Der Stand der Skalierungsdiagnose ist `6d3c2e6`. Messanker haben nur mitgeschrieben. Ein Kurztest vergleicht die Suchinfo mit und ohne Anker.
- Vorher im Quellcode gelesene Defaults: `mctsPriorSharp` 3, `mctsRootChildren` 16, `mctsChildren` 8, `mctsRolloutDepth` 24, `mctsValueScale` 200, `raveEnabled` 1, `raveK` 300, `puctC` 1,4, `endspielNetz` 0,8, `endspielNetzAb` 80. Im Spiel gelten außerdem `mctsFixedSims` 0, `adaptiveBudgetEnabled` 1 und `resignEnabled` 1.
- Nur zur Laufzeit: feste Simulationen, `adaptiveBudgetEnabled` 0, `resignEnabled` 0. Jede Suche beginnt mit frischem Baum und zurückgesetztem partiebezogenem Zustand.
- Zehn Stellungen wie in der Skalierungsdiagnose, Budgets 500, 2 500 und 10 000, Seeds 1, 2 und 3. `s29900001-z361` behält `lastMove` 214.
- 33 Arme, je Arm genau ein Parameter. 2 970 gültige Suchen. Die Summe der Suchzeiten ist 3 144 Sekunden. Der erste Start um 04:00 MEZ schrieb keine Rohdaten; der fortgesetzte Lauf endete um 04:54 MEZ.
- Kurze Laufzeitprobe vorher: neun Referenzsuchen, im Mittel 1 059 ms, Schätzung für den Kernlauf 52 Minuten. Die spätere Summe der Suchzeiten liegt bei 52 Minuten.
- Werte oberhalb der Oberfläche: `mctsRootChildren` 48 und 64 bei UI-Grenze 40, `mctsChildren` 24 bei UI-Grenze 20, `mctsRolloutDepth` 96 bei UI-Grenze 80. Sie sind nur lokale Diagnosearme.
- `mctsPriorSharp` 0 ist der alte Rang-Prior, kein gleichverteilter Prior.
- Rollout-Tiefe 0 ist ein Kontrollarm: die Rolloutschleife spielt dann keinen Zug und bewertet das Blatt.

Der Referenzarm trifft Lauf 2, und für `s29900001-z361` Lauf 3, in 90 von 90 Suchen bei Zug und bei allen Besuchszahlen der Wurzelkinder.

## Beobachtung

### Die zehn Stellungen

Im Referenzarm blieb die Zugwahl über die drei Seeds in allen 30 Stellung-Budget-Paaren gleich. Von 500 auf 2 500 Simulationen wechselte nur `s29900000-z160`, in allen drei Seeds von G10 nach E10. Von 2 500 auf 10 000 wechselte im Referenzarm kein Zug.

Dieselbe Budgetstufe, gelesen innerhalb eines Arms, trennt die Parameter deutlicher als der Vergleich mit dem Standard. Gezählt sind die 30 Suchen je Arm.

| Arm | Zugwechsel von 2 500 auf 10 000 |
|---|---:|
| Aktueller Standard | 0/30 |
| Prior 9 | 0/30 |
| Wurzel 64 | 1/30 |
| Prior 0 | 4/30 |
| Kinder 16 | 5/30 |
| Rollout 96 | 6/30 |
| Skala 800 | 6/30 |
| Skala 1600 | 10/30 |

Die volle Tabelle aller Arme steht in [`daten/mcts-mechanismus/lauf1/bericht.md`](daten/mcts-mechanismus/lauf1/bericht.md).

Prior und Besuchsanteil hängen in dieser Stichprobe stark zusammen. Der Median der Pearson-Korrelation lag bei 10 000 Simulationen bei 0,988. Der Median der fast unbesuchten Wurzelkinder, höchstens 1 Prozent der Wurzelbesuche, lag bei 8 von 16. Der Zug mit dem höchsten Prior gewann 7 von 10 Stellungen, der Zug mit dem höchsten Q 4 von 10. In 2 von 10 Stellungen gewann ein Zug mit höherem Q und kleinerem Prior.

Diese Mediane mischen zwei Fälle. In `s29900000-z12` und `s29900000-z40` gewannen Prior und Q denselben Zug, die Q-Spanne blieb groß. In `s29900000-z81` und ab 2 500 auch in `s29900000-z160` gewann der Zug mit dem höchsten Q, nicht der mit dem höchsten Prior; die Korrelation lag dort nahe 0. In `s29900000-z241`, `s29900000-z280`, `s29900001-z120`, `s29900001-z201` und `s29900001-z361` gewann der höchste Prior, nicht das höchste Q. Dort lag die Korrelation bei 0,93 bis 1,00.

`s29900000-z241`, Seed 1, Referenz:

| Simulationen | Zug | M17 N | H11 N | M17 Q | H11 Q | M17 Prior | H11 Prior |
|---:|---|---:|---:|---:|---:|---:|---:|
| 500 | M17 | 186 | 45 | 0,963978 | 0,975808 | 0,3595 | 0,0706 |
| 2 500 | M17 | 812 | 276 | 0,966475 | 0,979576 | 0,3595 | 0,0706 |
| 10 000 | M17 | 2 886 | 1 969 | 0,968401 | 0,980817 | 0,3595 | 0,0706 |

Ab Halbzug 80 mischt das Endspiel-Netz den Prior an der Wurzel mit Lambda 0,8. Das gilt für sieben der zehn Stellungen, nicht für die drei Eröffnungsstellungen vor Zug 80. In `s29900000-z241` blieb der Prior von M17 deshalb auch bei Schärfe 9 nahe am Referenzwert: 0,3558 gegen 0,3595 bei Seed 1. M17 blieb dort bei 10 000 Simulationen der gewählte Zug. H11 stieg von 1 969 auf 2 450 Besuche.

In derselben Stellung waren direktes Q und AMAF-Q von M17 und H11 in den festgehaltenen Auswahlschritten gleich. Bei Wurzelbesuch 9 999, Seed 1, Budget 10 000, lag der PUCT-Wert von M17 bei 0,985839 und der von H11 bei 0,985833. M17 hatte das kleinere gemischte Q, 0,968399 gegen 0,980817, und den größeren Explorationsterm, 0,017441 gegen 0,005016. Die Auswahl dieser einen Simulation fiel auf M17. Die spätere Zugwahl nimmt das Kind mit den meisten Besuchen, nicht den letzten Auswahlschritt.

### Einzelne Parameter auf den zehn Stellungen

Eine Mehrheit liegt nur vor, wenn ein Zug mindestens zwei der drei Seeds gewinnt. Drei verschiedene Züge ergeben keine Mehrheit. Ein Mehrheitswechsel zählt nur, wenn beide Vergleichsarme eine eindeutige Mehrheit haben. Auf den zehn Stellungen blieb die Zugwahl über die Seeds so oft gleich, dass die korrigierte Mehrheitsregel dieselben Zähler liefert wie die frühere Spalte. Die Zeile „mindestens zwei Seeds anders“ fällt hier mit dem Mehrheitswechsel zusammen.

| Arm | andere Suchen | andere Mehrheitszugwahl | Median Anteil | Median Tiefe | Median ms/Sim |
|---|---:|---:|---:|---:|---:|
| Referenz | 0/90 | 0/30 | 0,563 | 10,0 | 0,226 |
| Prior 0 | 7/90 | 2/30 | 0,437 | 6,0 | 0,230 |
| Prior 1 | 5/90 | 1/30 | 0,447 | 7,0 | 0,231 |
| Prior 4 | 0/90 | 0/30 | 0,588 | 12,0 | 0,217 |
| Prior 9 | 19/90 | 6/30 | 0,582 | 17,0 | 0,217 |
| Wurzel 8 | 15/90 | 5/30 | 0,616 | 10,0 | 0,240 |
| Wurzel 24 | 0/90 | 0/30 | 0,572 | 10,0 | 0,223 |
| Wurzel 32 | 0/90 | 0/30 | 0,564 | 10,0 | 0,236 |
| Wurzel 48 | 9/90 | 3/30 | 0,554 | 10,0 | 0,210 |
| Wurzel 64 | 18/90 | 6/30 | 0,569 | 10,0 | 0,231 |
| Kinder 4 | 1/90 | 0/30 | 0,494 | 16,5 | 0,254 |
| Kinder 16 | 7/90 | 3/30 | 0,504 | 8,0 | 0,238 |
| RAVE aus | 1/90 | 0/30 | 0,606 | 10,0 | 0,258 |
| `puctC` 3 | 6/90 | 2/30 | 0,442 | 10,0 | 0,246 |
| Skala 100 | 5/90 | 2/30 | 0,492 | 11,0 | 0,226 |
| Skala 1600 | 23/90 | 7/30 | 0,381 | 9,0 | 0,244 |
| Rollout 0 | 3/90 | 1/30 | 0,613 | 10,0 | 0,034 |
| Rollout 48 | 2/90 | 0/30 | 0,518 | 10,0 | 0,424 |
| Rollout 96 | 24/90 | 8/30 | 0,520 | 10,0 | 0,870 |

Prior 2 änderte 1 von 90 Suchen, Prior 6 ebenfalls 1 von 90. `raveK` 50 und 600 änderten je 1 von 90, `raveK` 150 keinen. `puctC` 0,7 änderte 5 von 90 und hob den Mediananteil auf 0,693. Die volle Tabelle steht in [`daten/mcts-mechanismus/lauf1/bericht.md`](daten/mcts-mechanismus/lauf1/bericht.md).

Wurzel 24 und 32 nahmen zusätzliche Kandidaten auf. Der Median der neu besuchten Kinder entsprach dem Median der neuen Kinder. Kein gewählter Zug lag außerhalb der bisherigen 16. Wurzel 32 brachte den gekennzeichneten GNU-Go-Zug in 45 von 72 Suchen unter die Wurzelkinder, die Referenz in 27 von 72. Wurzel 64 brachte ihn in 54 von 72. In 18 von 90 Suchen lag der gewählte Zug von Wurzel 64 nicht unter den bisherigen 16. `s29900001-z361` hat nur 27 Kandidaten, `s29900000-z280` nur 56. Dort blieb die angeforderte Breite 64 wirkungslos, weil die Liste kürzer war. Die Priorwerte der bisherigen 16 Kinder verschoben sich durch die neue Normierung; der Median der absoluten Änderung lag bei Wurzel 64 bei 0,011631.

Die Rohdaten halten die unterhalb der Wurzel ausgeschlossenen Folgezüge nicht einzeln fest. Sichtbar ist: Kinder 4 machte die Suche tiefer, Median 16,5 statt 10,0, und änderte 1 von 90 Zügen. Kinder 16 änderte 7 von 90.

Bei der Referenz und 10 000 Simulationen war die Rohspanne zwischen dem 10. und dem 90. Perzentil in `s29900001-z361` 220, die Zahl verschiedener Rohwerte 480, der Anteil der Beträge nach `tanh` über 0,99 aber 1,000 und die Q-Spanne 0,000070. In `s29900001-z201` lag der Anteil über 0,99 bei 0,996 und die Q-Spanne bei 0,001536. In `s29900000-z12` lag die Rohspanne bei 35, kein Wert über 0,99, die Q-Spanne bei 0,322. Skala 1600 senkte den Anteil über 0,99 auf 0 und änderte 23 von 90 Zügen. In 18 dieser 23 Suchen hatte die Referenz keinen transformierten Bewertungswert mit Betrag über 0,99. In `s29900000-z241` spielte dieser Arm bei 10 000 Simulationen und Seed 1 H11 statt M17.

Die erreichte Rolloutlänge folgte der eingestellten Tiefe. Der Mediananteil kurzer Rollouts war 0. Die Baumtiefe blieb davon getrennt: Median 10 bei Referenz, Rollout 0 und Rollout 96. Rollout 96 hob die Zeit je Simulation von 0,226 ms auf 0,870 ms. Rollout 0 senkte sie auf 0,034 ms.

### Passverhalten

Die Passregel blieb unverändert. Pass ist kein Kind des MCTS-Baums. Die Passprüfung läuft vor der MCTS-Suche. Zuerst wird der beste Kandidatenwert mit den Pass-Schwellen verglichen. `passMinMc80` ist 20, `passMinMc120` 8, `passMinMc150` 10. Nur wenn `wantsToPass` wahr ist, prüft die Engine eigenes Atari und den gegnerischen Punktgewinn. Nur wenn danach kein Pass zurückgegeben wird, startet die schwere Stufe das Endspiel-Netz und `mctsPUCT`. Mehr Simulationen können eine bereits übersprungene Passprüfung bei unveränderter Eingabe nicht nachträglich beeinflussen.

| Stellung | bester Kandidatenwert | `wantsToPass` | Zug | evaluateBoard vorher | evaluateBoard nach dem Zug | Differenz | Area | Territory |
|---|---:|---|---|---:|---:|---:|---:|---:|
| `s29900000-z280` | 1 069 | nein | E17 | −361 | −362 | −1 | −0,5 | −1,5 |
| `s29900001-z361` | 906 | nein | T18 | 818 | 832 | +14 | +41,5 | +12,5 |
| `hand-392`, Halbzug 392 | 255 | nein | C1 | 1 504 | 1 503 | −1 | −106,5 | −108,5 |
| `mensch-412zuege`, Halbzug 324 | 25 040 | nein | F17 | 1 811 | 1 828 | +17 | −173,5 | −173,5 |
| `hand-364`, Halbzug 364 | −140 | ja | Pass | 1 455 | — | — | −98,5 | −102,5 |

In den ersten vier Zeilen lief die weitere Prüfung auf eigenes Atari und auf den gegnerischen Punktgewinn nicht, weil schon `wantsToPass` falsch war. In `hand-364` war der beste Wert negativ, alle vier Schwellen griffen, der Gegnerzug galt als nicht abwendbar, und die Engine passte, bevor eine Suche lief. C1 ist ein Randpunkt und hat drei orthogonale Nachbarn: B1, D1 und C2. Alle drei trugen die eigene Farbe. Die Probe speichert dafür nur, dass jeder vorhandene Nachbar die eigene Farbe hatte. Die anderen weitergespielten Züge waren keine Gefangennahmen. Area und Territory unterschieden sich in `s29900001-z361` um 29 Punkte. Die gemeldete Suche nannte dort Q 1,00.

Die vorhandenen Handpartien tragen in der Datei `PW[KI …]` und keine Geräteangabe. Aus ihnen wird keine Gerätezuordnung ergänzt. Die beiden Samsung-A20S-Partien mit 398 und 422 Zügen liegen in diesem Bestand nicht als reproduzierbare Partiedatei vor und fehlen deshalb in dieser Untersuchung. `hand-392` hat 392 Züge und ist eine andere Partie. `hand-427`, `hand-455`, `hand-478` und `mensch-427zuege` hatten keinen rekonstruierbaren KI-Zug unmittelbar nach einem Pass.

### Erweiterte Stichprobe

Die Auswahlregel steht in [`mcts-mechanismus-auswahl.md`](mcts-mechanismus-auswahl.md) und wurde vor jeder Suche auf diesen Stellungen festgehalten. Gezogen wurden 40 Stellungen, ohne Ausfall: 6 Eröffnung, 18 Mittelspiel, 8 Übergang, 8 Endspiel, 12 ausgeglichen, 28 entschieden. Weil die gewählten Halbzüge ungerade sind, ist die Seite am Zug in 39 Stellungen Schwarz und in einer Weiß. Die Regel wurde danach nicht geändert.

Nach dem Kernlauf und vor der erweiterten Suche wurden vier Arme gewählt, weil sie dort die Zugwahl am häufigsten geändert hatten oder, bei Wurzel 64, Züge außerhalb der bisherigen 16 gewählt wurden: Prior 9, Wurzel 64, Skala 1600 und Rollout 96. Diese Wahl ist explorativ. Budget 2 500, drei Seeds, 600 gültige Suchen, 04:56 bis 05:05 MEZ, Summe der Suchzeiten 554 Sekunden. Die erweiterte Stichprobe wird getrennt ausgewertet. Sie misst keine Budgetspanne.

| Arm | andere Suchen | mindestens zwei Seeds anders | andere Mehrheitszugwahl | gleiche Zugwahl über die Seeds | Median Anteil | Median ms/Sim |
|---|---:|---:|---:|---:|---:|---:|
| Referenz | 0/120 | 0/40 | 0/38 | 34/40 | 0,475 | 0,219 |
| Prior 9 | 28/120 | 8/40 | 6/37 | 29/40 | 0,634 | 0,214 |
| Wurzel 64 | 31/120 | 10/40 | 5/36 | 30/40 | 0,427 | 0,217 |
| Skala 1600 | 36/120 | 12/40 | 10/37 | 36/40 | 0,370 | 0,209 |
| Rollout 96 | 34/120 | 13/40 | 5/33 | 29/40 | 0,473 | 0,961 |

Im Referenzarm hatten `s24400029-z282` und `s24400038-z241` keine eindeutige Mehrheit, weil die drei Seeds drei verschiedene Züge wählten. Deshalb ist der Nenner der Mehrheitszugwahl kleiner als 40. Von den 36 Suchen, in denen Skala 1600 einen anderen Zug als die Referenz spielte, hatte die Referenz in 22 Suchen keinen transformierten Bewertungswert mit Betrag über 0,99.

Im Referenzarm gewann der höchste Prior 22 von 40 Stellungen, das höchste Q 21 von 40. In 15 von 40 gewann ein Zug mit höherem Q und kleinerem Prior. Der Median der Prior-Besuchs-Korrelation lag bei 0,820, die Median-Q-Spanne bei 0,181.

## Interpretation

Auf den zehn Stellungen steht die Zugwahl des heutigen Standards bei 2 500 Simulationen bereits fest, außer dem schon bekannten späteren Wechsel in `s29900000-z241`. Weitere Simulationen bis 10 000 ändern dort vor allem die Besuchszahlen. Innerhalb anderer Arme ist das nicht so. Von 2 500 auf 10 000 wechselte Skala 1600 10 von 30 Zügen, der heutige Standard und Prior 9 keinen.

Das geschieht nicht in jeder Stellung aus demselben Grund. Wo die Rohbewertung streut, `tanh` die Werte aber nahe 1 oder −1 schiebt, bleibt die Q-Spanne der Wurzelkinder winzig. Die Besuche folgen dann fast vollständig dem Prior. Wo Q und Prior auseinanderliegen und die Q-Spanne größer ist, kann der Zug mit dem höheren Q schon bei 2 500 führen. In `s29900000-z241` führt H11 beim Q, M17 bleibt wegen des Priors und des Endspiel-Netzes bis 10 000 vorn. Der Abstand der PUCT-Werte ist dort am Ende der Suche kleiner als 0,00001.

RAVE, `raveK`, eine Prior-Schärfe nahe am Default, die Wurzelbreite 24 und 32 und eine Rollouttiefe bis 48 haben die Zugwahl dieser zehn Stellungen kaum bewegt. Sie haben die Besuchsverteilung oder die Tiefe verschoben. Die Zugwahl bewegten vor allem die enge Wurzel 8, die weite Wurzel 48 und 64, die Wertskala, die Rollouttiefe 96 und die vom Default weit entfernte Prior-Schärfe.

Die erweiterte Stichprobe zeigt bei 2 500 Simulationen weiterhin die meisten Zugwechsel auf der Suchebene bei Skala 1600 und Rollout 96. Nach der korrigierten Mehrheit bleibt Skala 1600 mit 10 von 37 vergleichbaren Stellungen vorn. Rollout 96 ändert 13 von 40 Stellungen in mindestens zwei Seeds, die Mehrheit aber nur in 5 von 33 vergleichbaren Stellungen. Die frühere Zählung 11 von 40 hatte Stellungen mitgezählt, in denen die drei Seeds drei verschiedene Züge wählten. Der Median der zehn Stellungen ist deshalb keine Aussage über Archivstellungen allgemein. Die Bindung der Besuche an den Prior ist in der erweiterten Stichprobe schwächer als der Median der zehn Stellungen.

In den beiden Endspielstellungen der Skalierungsdiagnose liegt der beste Kandidatenwert weit über jeder Pass-Schwelle. `wantsToPass` ist falsch, die weitere Passprüfung beginnt nicht, und erst danach läuft die MCTS-Suche. Gesättigte Q-Werte und die Differenz von Area und Territory beschreiben die Stellung. Die geprüfte Bedingung ist der Kandidatenwert vor der Suche.

## Was die Daten schwächen

- Dass RAVE oder `raveK` erklären, warum zusätzliche Simulationen die Zugwahl kaum ändern: auf den zehn Stellungen änderte das Abschalten von RAVE 1 von 90 Zügen.
- Dass die Grenze von acht Folgezügen die Zugwahl in dieser Stichprobe festhält: vier Folgezüge änderten 1 von 90 Zügen. Welche gegnerischen Antworten fehlen, sagen die Rohdaten nicht.
- Dass eine Rollouttiefe unter 24 die Zugwahl trägt: Rollout 0, 8 und 16 änderten zusammen wenige Züge, und die Baumtiefe blieb gleich.
- Dass schon die Rohbewertung in `s29900001-z361` keine Unterschiede enthält: die Rohspanne ist dort groß, die Kompression entsteht nach `tanh`.
- Dass eine breitere Wurzel bis 32 die Zugwahl der zehn Stellungen ändert: die zusätzlichen Kinder wurden besucht, gewählt wurde trotzdem ein bisheriges Kind.
- Dass längere Rollouts die Mehrheitszugwahl der erweiterten Stichprobe ähnlich oft ändern wie Skala 1600: nach der korrigierten Mehrheit stehen 5 von 33 gegen 10 von 37.
- Dass die extreme Sättigung allein die Zugwechsel von Skala 1600 erklärt: in der erweiterten Stichprobe hatte die Referenz bei 22 von 36 solchen Wechseln keinen transformierten Wert mit Betrag über 0,99. Im Kernlauf galt das für 18 von 23 Wechseln.

Nicht geschwächt, und auch nicht als Stärke belegt, sind die Wertskala, die Wurzelbreite oberhalb von 32 und die Bindung der Besuche an den vom Endspiel-Netz gemischten Prior. Die Wertskala ist der Kandidat, bei dem zusätzliche Simulationen innerhalb desselben Arms die Zugwahl am häufigsten noch ändern.

## Vermutung

Die folgenden Sätze sind keine Messung.

Wenn weitere Simulationen die Zugwahl des heutigen Standards selten ändern, liegt das in den entschiedenen Stellungen dieser Stichprobe eher daran, dass `tanh` die Q-Werte zusammenschiebt und der Prior die Besuche ordnet, als daran, dass der Baum zu wenig rechnet. In `s29900000-z241` reicht der Q-Vorsprung von H11 bei 10 000 Simulationen noch nicht gegen diesen Prior. Skala 1600 ändert die Zugwahl auch dort, wo die Referenz keinen transformierten Wert über 0,99 hatte. Die Sättigung allein erklärt diesen Arm deshalb nicht. Ob eine andere Wertskala zusammen mit der Exploration Partien stärker macht, sagen diese Stellungssuchen nicht.

## Rechenzeit

Auf dieser Maschine kostete die Referenz im Median 0,226 ms je Simulation. Teurer waren vor allem längere Rollouts: 0,424 ms bei Tiefe 48 und 0,870 ms bei Tiefe 96. Rollout 0 war mit 0,034 ms deutlich billiger. Die Wurzelbreite änderte die Zeit je Simulation nur wenig. Kinder 4 lag bei 0,254 ms und suchte tiefer.

## Was eine spätere Untersuchung verdient

Keine dieser Richtungen ist hier eine Empfehlung, einen Default zu ändern. Jede bräuchte eine eigene Untersuchung. Ob eine Änderung Spielstärke bringt, bleibt offen und braucht später einen kontrollierten Partievergleich. Eine neue Vorabfestlegung braucht Rücksprache.

1. Bewertungsskala und PUCT gemeinsam, weil Skala 1600 von 2 500 auf 10 000 Simulationen 10 von 30 Zügen änderte und weil viele dieser Wechsel auch ohne extreme Sättigung der Referenz auftraten. Zu messen wäre, wie sich das Verhältnis von Bewertung und Exploration verschiebt.
2. Netzprior und Suchergebnis trennen, weil in mehreren Stellungen der höchste Prior gewann, obwohl ein anderer besuchter Zug das höhere Q hatte, und weil das Endspiel-Netz den Prior nach Zug 80 mit Lambda 0,8 mischt. Offen ist, wie stark das Netz den späteren Gewinner schon vor der Suche festlegt.
3. Die Passentscheidung getrennt von der MCTS-Suche, weil die Passprüfung vor der Suche läuft und zusätzliche Simulationen eine bereits übersprungene Prüfung bei unveränderter Eingabe nicht erreichen. Die beiden Samsung-A20S-Partien mit 398 und 422 Zügen fehlen in dieser Untersuchung.

Die Wurzelbreite oberhalb von 32 bleibt ein Mechanismusbefund dieser Stichprobe. 24 und 32 allein änderten die Zugwahl der zehn Stellungen nicht.

## Grenzen

Zehn Stellungen aus zwei Archivpartien und 40 weitere Stellungen aus demselben Archiv. Die erweiterten Stellungen sind fast nur Schwarz am Zug. Seeds sind Wiederholungen, keine zusätzlichen Stellungen. Eine Mehrheit braucht mindestens zwei gleiche Seeds. GNU Go Stufe 10 kennzeichnet Züge und beweist sie nicht. Die Passprobe spielt 500 Simulationen und ersetzt keine Partie. Die beiden Samsung-A20S-Partien mit 398 und 422 Zügen fehlen. Ausgeschlossene Folgezüge unterhalb der Wurzel wurden nicht einzeln gespeichert. Es gibt keine Elo-Aussage, keine Selbstspielserie und keine externe Messaktion. Die Auswertung vom 31.12.2026 wurde aus den unveränderten Rohdaten neu gerechnet.
