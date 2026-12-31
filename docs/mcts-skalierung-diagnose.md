<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->

# Warum mehr MCTS-Simulationen wenig zusätzliche Wirkung zeigen

Explorative Diagnose vom 31.12.2026. Kein formaler Messlauf, keine Vorabfestlegung und kein Vorschlag, Spielstandardwerte zu ändern. Die formale Stufe 2 aus [PR #614](https://github.com/Hazeberry/Go-html-Game-MoE/pull/614) bleibt unberührt.

Rohdaten: [`daten/mcts-skalierung/lauf1/`](daten/mcts-skalierung/lauf1/).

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
- Laufzeit, nicht als neuer Standard: `mctsFixedSims` je Budget, `adaptiveBudgetEnabled` 0, `resignEnabled` 0. Die Defaults blieben `mctsRootChildren` 16, `mctsChildren` 8, `mctsRolloutDepth` 24, `mctsMaxDepth` 60, `mctsPriorSharp` 3, `netMaxBlend` 0.
- Zehn Stellungen aus zwei Archivpartien der Messung zu den eigenen Freiheiten, Seeds 29900000 und 29900001. Die Bretter stammen von einer älteren Engine, durchsucht hat sie die heutige. Halbzüge 12, 40, 41, 81, 120, 160, 201, 241, 280 und 361.
- Je Stellung und Budget drei Seeds. 210 Suchen, zusammen 308 Sekunden.
- Unabhängige Prüfung: GNU Go `top_moves` vor dem Zug. Für die 16 Wurzelkinder zusätzlich `evaluateBoard` und GNU Gos `estimate_score` nach dem Zug. `estimate_score` schwankt um einige Punkte.

## Befund

### Die Zugwahl steht früh fest

Von 2 500 auf 5 000 und von 5 000 auf 10 000 Simulationen wechselte in keiner der 30 Suchen der Zug. Von 10 000 auf 25 000 wechselten 3 von 30, alle in derselben Stellung `s29900000-z241`, alle drei Seeds von M17 nach H11.

Über die drei Seeds war die Zugwahl ab 1 000 Simulationen in allen zehn Stellungen gleich. Bei 500 wich nur `s29900000-z81` ab: zwei Seeds F6, ein Seed H2.

Der Median des Besuchsanteils des gewählten Zugs lag bei 100 Simulationen bei 0,43 und bei 25 000 bei 0,65. In mehreren Stellungen lag er über 0,84. Die zusätzliche Suche vertieft vor allem den schon führenden Zug.

### Die Tiefe bleibt weit unter der Grenze

Der Median der erreichten Tiefe stieg von 6 bei 100 Simulationen auf 13 bei 25 000. `mctsMaxDepth` 60 wurde nicht erreicht. Die Zeit je Simulation lag nach dem Anlauf bei etwa 0,19 ms.

### Q sättigt in entschiedenen Stellungen

In `s29900001-z361` hatten alle besuchten Wurzelkinder schon bei 100 Simulationen Q 1,000. Die Spanne blieb 0 bis 25 000. In `s29900001-z201` lag die Spanne bei 0,001 bis 0,002, in `s29900001-z120` sank sie von 0,032 auf 0,003. Wo alle Kinder denselben Q-Wert tragen, kann weitere Suche die Kinder über Q nicht mehr trennen. In `s29900001-z361` folgten die Besuche dann dem Prior: T18 hatte 3 416 von 25 000 Besuchen.

In ausgeglichenen Stellungen blieb die Q-Spanne größer. `s29900000-z12` lag bei etwa 0,32, `s29900000-z40` sank von 0,80 bei 100 auf 0,40 bei 25 000.

### GNU Gos Zug fehlt oft unter den 16 Wurzelkindern

In acht Stellungen nannte GNU Go einen Steinzug. In fünf davon lag dieser Zug nicht unter den 16 Wurzelkindern, obwohl er in der längeren Kandidatenliste stand.

| Stellung | GNU Go | Rang in der Kandidatenliste | unter den 16 |
|---|---|---:|---|
| `s29900000-z12` | P4 | 1 von 339 | ja |
| `s29900000-z40` | K7 | 6 von 309 | ja |
| `s29900000-z81` | T3 | 221 von 273 | nein |
| `s29900000-z160` | S2 | 20 von 181 | nein |
| `s29900000-z241` | M17 | 13 von 103 | ja |
| `s29900001-z41` | C1 | 280 von 316 | nein |
| `s29900001-z120` | M18 | 43 von 223 | nein |
| `s29900001-z201` | F15 | 20 von 145 | nein |

Zwei der fehlenden Züge standen auf Rang 20, knapp hinter der Grenze 16. Drei standen weit hinten: Rang 43, 221 und 280. Die Grenze 16 allein erklärt diese drei nicht. Die Reihenfolge der Kandidaten setzt sie schon nach hinten.

Wo GNU Gos Zug unter den 16 lag, spielte die Suche ihn nicht immer. In `s29900000-z40` blieb es bei Q6. K7 hatte bei 25 000 Simulationen 28 Besuche, Q6 hatte 24 654.

In den beiden Endspielstellungen lieferte `top_moves` eine leere Liste. Die Gegenfrage ergab `PASS`. GNU Go schätzte `s29900000-z280` mit W+0,5 und `s29900001-z361` mit B+41,5. Die Engine spielte dort E17 und T18, bei jedem Budget. Das gehört zur späteren Frage nach dem Passverhalten und ist hier nur mitgezählt.

### Die Stellungsbewertung trennt die 16 Kinder schwach

Nach einem einzelnen Zug nahm `evaluateBoard` unter den 16 Kindern oft nur zwei bis sieben verschiedene Werte an. GNU Gos Schätzung nahm in denselben Stellungen meist 13 bis 16 Werte an. Die Rangkorrelation lag zwischen −0,67 und 0,36. In den beiden Endspielstellungen war GNU Gos Schätzung für alle 16 Kinder gleich, deshalb fehlt dort die Korrelation.

Der Median von GNU Gos Stand nach dem gewählten Zug stieg von 1,6 bei 100 Simulationen auf 2,2 bei 25 000. Das ist eine kleine Verschiebung bei zehn Stellungen und einer groben Schätzung.

## Lesart der Hypothese

Die Hypothese trifft einen Teil des Befunds.

Weitere Simulationen ändern die Zugwahl in dieser Stichprobe kaum, sobald 2 500 Simulationen gelaufen sind. Die Suche bleibt dabei flach, und in entschiedenen Stellungen sind die Q-Werte schon früh gesättigt.

In fünf von acht Stellungen mit einem GNU-Go-Steinzug kann die Suche diesen Zug nicht wählen, weil er nicht unter den 16 Wurzelkindern liegt. 25 000 Simulationen im selben Baumschnitt holen ihn nicht herein. In drei dieser fünf Fälle steht der Zug in der Kandidatenliste weit hinten, die Vorauswahl schneidet also eine schon ungünstige Reihenfolge ab.

Die Vorauswahl ist nicht die einzige Grenze. In `s29900000-z40` lag GNU Gos Zug auf Rang 6 und bekam trotzdem fast keine Besuche. Die Bewertung der Engine und GNU Gos Urteil liefen in dieser Stichprobe schwach zusammen.

Das ist eine Beschreibung von zehn Stellungen. Sie misst keine Spielstärke und rechtfertigt keine Änderung an `mctsRootChildren`, `mctsChildren` oder der Bewertung.

## Was offen bleibt

- Dieselbe Spanne an mehr Stellungen, darunter Handpartien gegen die heutige Engine.
- Eine Prüfung mit einem stärkeren unabhängigen Maß als GNU Go Stufe 10.
- Getrennt davon: warum die Engine in den beiden Endspielstellungen weiterzieht, obwohl GNU Go passt. Das Passverhalten war nicht der Gegenstand dieses Laufs.
- Rollout-Qualität und das Rechenzeitprofil innerhalb einer Simulation wurden nicht zerlegt.
