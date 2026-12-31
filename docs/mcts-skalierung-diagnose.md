<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Warum mehr MCTS-Simulationen wenig zusätzliche Wirkung zeigen

Explorative Diagnose vom 31.12.2026. Kein formaler Messlauf, keine Vorabfestlegung und kein Vorschlag, Spielstandardwerte zu ändern. Die formale Stufe 2 aus [PR #614](https://github.com/Hazeberry/Go-html-Game-MoE/pull/614) bleibt unberührt.

Für die neun Stellungen ohne unmittelbar vorherigen Pass bleibt Lauf 2 maßgeblich: [`daten/mcts-skalierung/lauf2/`](daten/mcts-skalierung/lauf2/). Er übergibt `getAIMove()` denselben `extra`-Kontext wie `passExtra()` der Handyversion. Lauf 1 [`daten/mcts-skalierung/lauf1/`](daten/mcts-skalierung/lauf1/) bleibt als erster Lauf ohne diesen Kontext erhalten.

Für `s29900001-z361` ist der korrigierte Nachlauf Lauf 3 maßgeblich: [`daten/mcts-skalierung/lauf3/`](daten/mcts-skalierung/lauf3/). Lauf 2 setzte nach dem Pass `lastMove` auf −1. Die Handyversion behält `state.lastMove` als letzten gesetzten Stein. Lauf 3 übergibt deshalb `lastMove` 214. Lauf 1 und Lauf 2 bleiben unverändert.

Die Rohdateien `suchen.jsonl` von Lauf 2 und Lauf 3 liegen nicht in diesem Stand. Kein Test liest sie. Die Zählung bleibt in `bericht.md` und in `lauf3/vergleich.md`. Lauf 1 bleibt, weil das heutige Skript den Zugkontext übergibt und diesen ersten Lauf nicht wiederholt.

| Datei | SHA-256 | Commit |
|---|---|---|
| `docs/daten/mcts-skalierung/lauf2/suchen.jsonl` | `99978cc0983eed4b9174126b923781641720ba358e0fe2c2551dfe5860f695c8` | `9d4e6867faee63e5ae9fe92b33eeb97ce09c67fb` |
| `docs/daten/mcts-skalierung/lauf3/suchen.jsonl` | `efe6ed367895e9a51a645bb2214a0ede17238aaf907c6dfeda5b2156536846a2` | `6d3c2e693a51c3b3333d7d37f150973a78bdbdd8` |

Neu erzeugen, Engine `index.html` von `a0807d1edcff9345ee79ce1575914d3aa36d8d77`, SHA-256 `8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee`, Seeds 1, 2 und 3:

```
node auswertung/mcts-skalierung/lauf.js --aus ORDNER
node auswertung/mcts-skalierung/lauf.js --aus ORDNER --stellung s29900001-z361
```

Ein neuer Lauf kann andere Zeiten schreiben. Zug, Besuche und Q sind die wiederholbaren Größen. Die Prüfsumme oben gilt für die weggelassene Datei.

## Frage

Dieselben Stellungen wurden mit 100, 500, 1 000, 2 500, 5 000, 10 000 und 25 000 Simulationen durchsucht. Gemessen wurden Zugwahl, Besuche an der Wurzel, erreichte Tiefe, Stabilität über drei Zufallsstarts, Q-Werte, die Zeit je Simulation und ob GNU Gos Zug unter den zugelassenen Wurzelkindern lag.

Arbeitshypothese, vorher unbestätigt: Die Kombination aus enger Kandidatenwahl (`mctsRootChildren` 16, `mctsChildren` 8) und ungenauer Bewertung begrenzt den Nutzen weiterer Simulationen.

## Was schon vorlag

Die Stärke zusätzlicher Suche ist gemessen, das Innenleben der Suche über diese Budgetspanne nicht.

| Messung | Befund | Grenze gegenüber dieser Diagnose |
|---|---|---|
| [`skalierung.md`](skalierung.md), 03.10.2026 | Selbstspiel 120 gegen 240 und 240 gegen 480: Suche hilft, der Gewinn je Verdopplung fällt | andere Engine, nur Siege |
| [`skalierung-heute-vorabfestlegung.md`](skalierung-heute-vorabfestlegung.md) | K1 +28 Elo, K2 +31 Elo, K3 2600 gegen 5200: die doppelte Suche verliert | Siege und Punkte, keine Besuche und keine Kandidaten |
| [`k3-wurzeldiagnose`](daten/k3-wurzeldiagnose/lauf2/bericht.md) | Abzweigungen zwischen 2600 und 5200, Prüfung mit Fuego | nur diese zwei Budgets, Engine `98aa1ad` |
| [`gnugo.md`](gnugo.md) | Pilot gegen GNU Go ohne Sieg | zu wenige Partien für eine Stärkeaussage |

Die Handyzeiten und die Handpartien erklären, warum 2 500 Simulationen in der Spanne liegen. Sie enthalten keine Suche derselben Stellung über alle sieben Budgets.

## Aufbau

- Maschine: Apple M5 Pro (Virtual), `arm64`, Node `v24.22.1`, GNU Go 3.8 unter `/opt/homebrew/bin/gnugo`, Stufe 10. KataGo war nicht installiert.
- Engine: unverändertes `index.html` von `a0807d1`. Messanker haben nur mitgeschrieben. Ein Kurztest vergleicht Zug und Q mit und ohne Anker.
- Laufzeit, nicht als neuer Standard: `mctsFixedSims` je Budget, `adaptiveBudgetEnabled` 0, `resignEnabled` 0. Die Defaults blieben `mctsRootChildren` 16, `mctsChildren` 8, `mctsRolloutDepth` 24, `mctsMaxDepth` 60, `mctsPriorSharp` 3, `netMaxBlend` 0, `netzZugKontext` 1, `endspielNetzAb` 80.
- `getAIMove()` erhält `gegnerPasste`, `wertung` `area`, `komi` 7,5 und `zugKontext` aus der Archivzugfolge. Ein Pass ist im Zugkontext leer. Vor Zug 361 hat der Gegner gepasst. Nach diesem Pass bleibt `lastMove` in Lauf 3 der letzte Stein F8, Index 214. `musterGewicht` ist 200, `musterAnkerPass` ist 0. Bei `musterAnkerPass` 0 schaltet ein Gegnerpass den Musteranker nicht ab. `musterWert` misst dann die Distanz zum letzten Stein. Mit `lastMove` −1 setzt dieselbe Funktion die Distanz auf 99 und den Lokalitätsschlüssel auf `keiner`.
- Zehn Stellungen aus zwei Archivpartien der Messung zu den eigenen Freiheiten, Seeds 29900000 und 29900001. Die Bretter stammen von einer älteren Engine, durchsucht hat sie die heutige. Halbzüge 12, 40, 41, 81, 120, 160, 201, 241, 280 und 361.
- Je Stellung und Budget drei Seeds. Lauf 2: 210 Suchen, zusammen 317 Sekunden, 03:21 bis 03:26 MEZ.
- Unabhängige Prüfung: GNU Go `top_moves` vor dem Zug. Für die 16 Wurzelkinder zusätzlich `evaluateBoard` und GNU Gos `estimate_score` nach dem Zug. `estimate_score` schwankt um einige Punkte. Die Bewertung der 16 Kinder und Spearman stammen aus Seed 1 bei 100 Simulationen.

### Lauf 1 ohne Zugkontext

Lauf 1 rief `getAIMove()` ohne `extra` auf. Damit fehlte der Zugkontext der Handyversion. Ab Zug 80 blieb `netzZugKontext` wirkungslos, und das Endspiel-Netz sah `lastMove` und das leere Gedächtnis einer neuen Suchpartie.

Der Vergleich beider Läufe an denselben 210 Suchen: 209 Züge stimmen. Abweichend ist nur `s29900000-z81`, Seed 3, 500 Simulationen: Lauf 1 H2, Lauf 2 F6. In derselben Stellung lagen die Wurzelkinder anders, und GNU Gos T3 stand in Lauf 1 auf Rang 221, in Lauf 2 je Seed auf Rang 257, 263 und 269. Die Q-Spanne von `s29900001-z361` bei Seed 1 und 100 Simulationen ist in beiden Läufen 0,000187. Bei 25 000 Simulationen war sie in Lauf 1 0,000051 und in Lauf 2 0,000070.

### Lauf 3 nach dem Pass

Lauf 3 lief am 31.12.2026 von 03:52 bis 03:53 MEZ und umfasst 21 Suchen von `s29900001-z361`, sieben Budgets und drei Seeds. Die Summe der Suchzeiten ist 41 Sekunden. Jede Suche meldet `lastMove` 214.

Die ersten acht Kandidaten bleiben gegenüber Lauf 2 gleich, ab Rang 9 weicht die Reihenfolge ab. Bei Seed 1 stand in Lauf 2 C16 unter den 16 Wurzelkindern, in Lauf 3 steht dort H11. C16 fällt auf einen späteren Rang. Der Prior von T18 sinkt bei Seed 1 von 0,136195 auf 0,131647. Die übrigen Priorwerte der bisherigen Kinder verschieben sich mit der Neunormierung.

Die Zugwahl bleibt in allen 21 Suchen T18. Bei 25 000 Simulationen hatte T18 in Lauf 3 3 301, 3 298 und 3 300 Besuche, in Lauf 2 waren es 3 413, 3 416 und 3 415. Das ungerundete Q von T18 lag bei Seed 1 und 100 Simulationen bei 0,9998129399244258, in Lauf 2 bei 0,9997826230014181. Die ungerundete Q-Spanne der besuchten Wurzelkinder lag bei Seed 1 bei 0,000199027 bei 100 Simulationen und bei 0,000058191 bei 25 000. Bei Seed 2 waren es 0,000127428 und 0,000069146, bei Seed 3 0,000149099 und 0,000065790.

Der Vergleich steht in [`daten/mcts-skalierung/lauf3/vergleich.md`](daten/mcts-skalierung/lauf3/vergleich.md). Die Zahlen der übrigen Stellungen unten gelten für Lauf 2. Die Q-Spanne von `s29900001-z361` unten ist die von Lauf 3.

## Befund

### Die Zugwahl steht früh fest

Von 2 500 auf 5 000 und von 5 000 auf 10 000 Simulationen wechselte in keiner der 30 Suchen der Zug. Von 10 000 auf 25 000 wechselten 3 von 30, alle in derselben Stellung `s29900000-z241`, alle drei Seeds von M17 nach H11.

Über die drei Seeds war die Zugwahl in allen zehn Stellungen und bei jedem Budget gleich. In Lauf 1 wich bei 500 Simulationen noch `s29900000-z81` ab.

Der Median des Besuchsanteils des gewählten Zugs lag bei 100 Simulationen bei 0,42 und bei 25 000 bei 0,67. Die zusätzliche Suche vertieft vor allem den schon führenden Zug.

In `s29900000-z241` hatte H11 schon bei 2 500 Simulationen in allen drei Seeds den höheren Q-Wert. Beim ersten Seed waren das 0,9796 gegen 0,9665 für M17. Der Prior bevorzugte M17 mit 35,95 % gegenüber 7,06 % für H11. Die Besuchszahlen des ersten Seeds:

| Simulationen | M17 | H11 | Gewählt |
|---:|---:|---:|---|
| 2 500 | 812 | 276 | M17 |
| 5 000 | 1 537 | 715 | M17 |
| 10 000 | 2 886 | 1 969 | M17 |
| 25 000 | 5 851 | 8 779 | H11 |

Bei 2 500 Simulationen führte M17 auch bei Seed 2 mit 855 gegen 271 und bei Seed 3 mit 835 gegen 275. Die Suche korrigierte die anfängliche Präferenz erst zwischen 10 000 und 25 000 Simulationen. Die Gewichtung der Vorauswahl kann bestimmen, wie schnell diese Korrektur eintritt. Das ist eine Lesart dieser einen Stellung, keine Messung von `mctsPriorSharp`.

### Die Tiefe bleibt weit unter der Grenze

Der Median der erreichten Tiefe stieg von 6 bei 100 Simulationen auf 13 bei 25 000. `mctsMaxDepth` 60 wurde nicht erreicht. Die Zeit je Simulation lag nach dem Anlauf bei etwa 0,21 ms.

### Q ist in der Endspielstellung extrem komprimiert

Die Spannen hier sind ungerundet und gelten für Seed 1. Auf drei Nachkommastellen gerundet erscheint Q in `s29900001-z361` als 1,000.

In `s29900001-z361` lag die Spanne der besuchten Wurzelkinder in Lauf 3 bei Seed 1 bei 0,000199027 bei 100 Simulationen und bei 0,000058191 bei 25 000. Bei Seed 2 waren es 0,000127428 und 0,000069146, bei Seed 3 0,000149099 und 0,000065790. Die Bewertung ist dort extrem komprimiert. Eine Spanne von null entsteht durch die Rundung. Die engeren Zahlen von Lauf 2, 0,000187 und 0,000070 bei Seed 1, gehören zu `lastMove` −1.

In `s29900001-z201` lag die Spanne bei Seed 1 zwischen 0,000988 und 0,001722. In `s29900001-z120` sank sie bei Seed 1 von 0,032065 auf 0,003847. Wo die Kinder fast denselben Q-Wert tragen, trennt weitere Suche sie über Q kaum. In `s29900001-z361` folgten die Besuche in Lauf 3 dem Prior: T18 hatte bei Seed 1 3 301 von 25 000 Besuchen, bei Seed 2 3 298 und bei Seed 3 3 300. Der Prior von T18 lag bei Seed 1 bei 0,131647.

In ausgeglichenen Stellungen blieb die Q-Spanne größer. `s29900000-z12` lag bei Seed 1 bei etwa 0,32, `s29900000-z40` sank bei Seed 1 von 0,804 bei 100 auf 0,400 bei 25 000.

### GNU Gos Zug fehlt oft unter den 16 Wurzelkindern

In acht Stellungen nannte GNU Go einen Steinzug. In fünf davon lag dieser Zug nicht unter den 16 Wurzelkindern, obwohl er in der längeren Kandidatenliste stand. Die Ränge gelten für Budget 100.

| Stellung | GNU Go | Rang in der Kandidatenliste | unter den 16 |
|---|---|---|---|
| `s29900000-z12` | P4 | 1 von 339, alle drei Seeds | ja |
| `s29900000-z40` | K7 | 6 von 309, alle drei Seeds | ja |
| `s29900000-z81` | T3 | Seed 1: 257, Seed 2: 263, Seed 3: 269 von 273 | nein |
| `s29900000-z160` | S2 | 20 von 181, alle drei Seeds | nein |
| `s29900000-z241` | M17 | 13 von 103, alle drei Seeds | ja |
| `s29900001-z41` | C1 | Seed 1: 280, Seed 2: 287, Seed 3: 282 von 316 | nein |
| `s29900001-z120` | M18 | 43 von 223, alle drei Seeds | nein |
| `s29900001-z201` | F15 | 20 von 145, alle drei Seeds | nein |

Zwei der fehlenden Züge standen auf Rang 20, knapp hinter der Grenze 16. Drei standen weit hinten: Rang 43 sowie die seedabhängigen Ränge von T3 und C1. Die Grenze 16 allein erklärt diese drei nicht. Die Reihenfolge der Kandidaten setzt sie schon nach hinten.

Wo GNU Gos Zug unter den 16 lag, spielte die Suche ihn nicht immer. In `s29900000-z40` blieb es bei Q6. Bei 25 000 Simulationen hatte K7 bei Seed 1 28 Besuche, bei Seed 2 31 und bei Seed 3 37. Q6 hatte 24 654, 24 644 und 24 649 Besuche.

In den beiden Endspielstellungen lieferte `top_moves` eine leere Liste. Die Gegenfrage ergab `PASS`. GNU Go schätzte `s29900000-z280` mit W+0,5 und `s29900001-z361` mit B+41,5. Die Engine spielte dort E17 und T18, bei jedem Budget und jedem Seed. Das gehört zur späteren Frage nach dem Passverhalten und ist hier nur mitgezählt.

### Die Stellungsbewertung trennt die 16 Kinder schwach

Nach einem einzelnen Zug nahm `evaluateBoard` unter den 16 Kindern von Seed 1 zwei bis sieben verschiedene Werte an. GNU Gos Schätzung nahm in den acht Stellungen mit einem Steinzug 5 bis 16 Werte an, in sieben davon 9 bis 16. Die Rangkorrelation lag zwischen −0,67 und 0,36. In den beiden Endspielstellungen war GNU Gos Schätzung für alle 16 Kinder gleich, deshalb fehlt dort die Korrelation.

Der Median von GNU Gos Stand nach dem gewählten Zug stieg von 1,6 bei 100 Simulationen auf 2,2 bei 25 000. Das ist eine kleine Verschiebung bei zehn Stellungen und einer groben Schätzung.

## Lesart der Hypothese

Die Hypothese trifft einen Teil des Befunds.

Weitere Simulationen ändern die Zugwahl in dieser Stichprobe kaum, sobald 2 500 Simulationen gelaufen sind. Die Suche bleibt dabei flach, und in der Endspielstellung `s29900001-z361` ist Q in Lauf 3 schon früh auf eine Spanne unter 0,0002 komprimiert. Der behaltene letzte Stein ändert dort die Kandidaten und die Besuche, nicht den gewählten Zug.

In fünf von acht Stellungen mit einem GNU-Go-Steinzug kann die Suche diesen Zug nicht wählen, weil er nicht unter den 16 Wurzelkindern liegt. 25 000 Simulationen im selben Baumschnitt holen ihn nicht herein. In drei dieser fünf Fälle steht der Zug in der Kandidatenliste weit hinten, die Vorauswahl schneidet also eine schon ungünstige Reihenfolge ab.

Die Vorauswahl ist nicht die einzige Grenze. In `s29900000-z40` lag GNU Gos Zug auf Rang 6 und bekam trotzdem fast keine Besuche. In `s29900000-z241` hatte der später gewählte Zug H11 schon früh den höheren Q-Wert und den kleineren Prior. Die Bewertung der Engine und GNU Gos Urteil liefen in dieser Stichprobe schwach zusammen.

Das ist eine Beschreibung von zehn Stellungen. Sie misst keine Spielstärke und rechtfertigt keine Änderung an `mctsRootChildren`, `mctsChildren` oder der Bewertung. Anhand dieser Stichprobe gibt es wenig Anlass, das Simulationsbudget auf dem Samsung A20S zu erhöhen.

## Was offen bleibt

- Dieselbe Spanne an mehr Stellungen, darunter Handpartien gegen die heutige Engine.
- Eine Prüfung mit einem stärkeren unabhängigen Maß als GNU Go Stufe 10.
- Getrennt davon: warum die Engine in den beiden Endspielstellungen weiterzieht, obwohl GNU Go passt. Das Passverhalten war nicht der Gegenstand dieses Laufs.
- Rollout-Qualität und das Rechenzeitprofil innerhalb einer Simulation wurden nicht zerlegt.
- Der Einfluss von `mctsPriorSharp` auf die Besuchsverteilung, die Kandidatenbreite 16, 32 und 64 bei gleichem Simulationsbudget und die Trennschärfe der Stellungsbewertung sind in diesem Lauf nicht variiert.
