<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# PEBBLE_KICK – Fehlerdokumentation

[Alte Session](#alte-session) · [Neue Session](#neue-session)

Die Abschnitte trennen die Befunde vor und nach der Übergabe.
Eine spätere Korrektur aktualisiert den Eintrag. Wenn ein Test absichtlich
veränderte Daten akzeptiert, belegt das eine Prüflücke. Ob der Fehler in den
ursprünglichen Partien auftrat, ist eine eigene Frage.

## Alte Session

Bis einschließlich [Übergabe #577](https://github.com/Hazeberry/Go-html-Game-MoE/pull/577) am 23.12.2026.
Die Einträge 1–31 sind unverändert übernommen. Für 32–36 wurde die Nummerierung
nachträglich vergeben. Nr. 37 ist bereits im [Nachtrag zur Paareröffnung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/833d6a59293963e81036fb24b9a0a1bc92200f39/docs/resign-komi-aktivierung-vorabfestlegung.md#L238-L242)
belegt. Die Nummern dienen als feste Verweise.

### Ablauf und netzTopSchutz

| Nr. | PR | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 1 | [#527](https://github.com/Hazeberry/Go-html-Game-MoE/pull/527) | Der Entwurf wurde gepusht, obwohl die dokumentierte Freigabe nur das Schreiben der Vorabfestlegung umfasste. | [Ablauf laut Erstfassung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/1d3d5243e981937e6cbba4edd63a5582e5158e68/PEBBLE_KICK.md#L17). |
| 2 | [#531](https://github.com/Hazeberry/Go-html-Game-MoE/pull/531), [#532](https://github.com/Hazeberry/Go-html-Game-MoE/pull/532) | Der geplante Vergleich verwendete für Arm D Seed 243. Die Referenzpartien liefen mit Seed 241. Damit hätte die Kontrolle unterschiedliche Zufallsfolgen verglichen. | Ein eigener Kontrolljob verwendet Seed 241. |
| 3 | [#531](https://github.com/Hazeberry/Go-html-Game-MoE/pull/531), [#532](https://github.com/Hazeberry/Go-html-Game-MoE/pull/532) | Die Festlegung sah bei vier Netzfavoriten den Fall `s = 3` vor. Möglich sind höchstens zwei geschützte Verdrängungen. | Der Nachtrag korrigiert die Obergrenze. Der Test für `s = 3` verwendet sechs Favoriten. |
| 4 | [#532](https://github.com/Hazeberry/Go-html-Game-MoE/pull/532) | Nach Aufnahme von `netzTopSchutz` stimmten die Erwartungen für `PARAMS_DEFAULT` und `params_hash` bei ausgeschaltetem Schutz nicht mehr. Die CI schlug auf `65ee1dd` fehl. | Der Harness nimmt den Schalter bei Wert 0 aus `params_hash` aus. Die Tests berücksichtigen den neuen Standardschlüssel. |
| 5 | [#532](https://github.com/Hazeberry/Go-html-Game-MoE/pull/532), [#533](https://github.com/Hazeberry/Go-html-Game-MoE/pull/533) | Die Probe verlangte gleiche Protokolle bis zum ersten unterschiedlichen Zug. Schon ab dem ersten Schutzfall konnten die Arme unterschiedlich viele Zufallszahlen verbrauchen. Lauf 1 wurde ungültig. | Der Vergleich endet einschließlich des ersten Schutzfalls. |

### Aufgabe nach Q

| Nr. | PR | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 6 | [#536](https://github.com/Hazeberry/Go-html-Game-MoE/pull/536) | Die ursprüngliche Deutung gewichtete fehlendes Komi als wahrscheinliche Hauptursache. Ein Neustart an der Aufgabestellung mit dem ursprünglichen Seed hätte zudem den Zustand des Zufallsgenerators und des Suchbaums verloren. | Komi und Gefangenenterm sind konkurrierende Hypothesen. Die Reproduktion beginnt bei Zug 1 mit dem Originalseed. |
| 7 | [#539](https://github.com/Hazeberry/Go-html-Game-MoE/pull/539) | Laut ursprünglichem Protokoll enthielten die Testdaten gemeinsam genutzte Objekte, fehlende `teileMeta`, einen doppelten Namen und negative Wahrscheinlichkeiten. Dadurch konnten sich Testfälle beeinflussen oder ungültige Eingaben verwenden. | In der [Erstfassung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/1d3d5243e981937e6cbba4edd63a5582e5158e68/PEBBLE_KICK.md) als korrigiert vermerkt. |
| 8 | [#542](https://github.com/Hazeberry/Go-html-Game-MoE/pull/542) | Die Aussage „Die Partien kippten später“ leitete aus der Zählvorschau und dem Endergebnis einen zeitlichen Verlauf ab. Die beiden Werte lassen den Zeitpunkt einer möglichen Wende offen. | Die Deutung wurde zurückgenommen. |
| 9 | [#542](https://github.com/Hazeberry/Go-html-Game-MoE/pull/542) | Bei den 20.033 weiteren unterdrückten Aufgaben fehlte der Bezug auf beide Farben. | Der Nachtrag bezeichnet die Zahl als Summe beider Farben. |
| 10 | [#542](https://github.com/Hazeberry/Go-html-Game-MoE/pull/542) | Die Zahl der bereits gespielten Züge wurde als Nummer des Aufgabezugs angegeben. Das verschob die Zugangaben um eins. | Bei Seed 29600000 gab Weiß nach 255 gespielten Zügen bei Zug 256 auf. Der Nachtrag erläutert die Zählweise. |

### Ursachenuntersuchung zu Q-Aufgaben

| Nr. | PR | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 11 | [#543](https://github.com/Hazeberry/Go-html-Game-MoE/pull/543) | `captureWeight = 0` hätte in G1 auch den Beitrag von `deathTransfer` entfernt. Der Effekt des Gefangenensaldos wäre dadurch mit G2 vermischt gewesen. | G1 setzt ausschließlich die übergebenen Gefangenenzahlen auf null. |
| 12 | [#543](https://github.com/Hazeberry/Go-html-Game-MoE/pull/543) | Die geplante Gegenrechnung erfasste nur die letzte Suche. Im Q-Wert des gewählten Kindes können Besuche aus früheren Suchen enthalten sein. | Schattensummen werden je Knoten geführt und bei der Baumübernahme mitgeführt. |
| 13 | [#543](https://github.com/Hazeberry/Go-html-Game-MoE/pull/543) | Für die KataGo-Wiederholung fehlten genaue Angaben zu den Prozessbedingungen und den zu vergleichenden Antwortfeldern. | Die Festlegung benennt Threads, Prozessstart, Besuchszahl, Gewinnwahrscheinlichkeit, Punktvorsprung und ersten Zug. |
| 14 | [#543](https://github.com/Hazeberry/Go-html-Game-MoE/pull/543), [#546](https://github.com/Hazeberry/Go-html-Game-MoE/pull/546) | Die erste Aufwandsschätzung von 3 bis 4 Runner-Stunden unterschätzte die Rechenzeit. | Die Planung schätzte zunächst rund 32 Runner-Stunden für KataGo. Die Zeitprobe ergab 221,7 Sekunden je Bewertung. Daraus und aus der Nachspielzeit wurden rund 83 Runner-Stunden für den Hauptlauf hochgerechnet. |
| 15 | [#543](https://github.com/Hazeberry/Go-html-Game-MoE/pull/543) | Die Sensitivitätsprüfung des Fisher-Tests berücksichtigte nur zwei gleichgerichtete Annahmen. Gegenläufige Zuordnungen fehlender Fälle konnten die Signifikanz ändern. | Der Test prüft jede zulässige Verteilung der Ausfälle auf beide Gruppen. |
| 16 | [#544](https://github.com/Hazeberry/Go-html-Game-MoE/pull/544) | Der Entwurf verwendete `searchRandSeed`, obwohl KataGo 1.18.1 diese Einstellung im Analysis-Modus nicht ausliest. | Die Konfiguration verwendet `forDeterministicTesting = true`. |
| 17 | [#544](https://github.com/Hazeberry/Go-html-Game-MoE/pull/544) | Das Werkzeug schrieb etwa `ab-7.json` und suchte beim Einlesen nach `ab.json-7`. Der Bericht meldete vorhandene Dateien als fehlend. | Schreiben und Lesen verwenden gemeinsam `datei()`. |
| 18 | [#544](https://github.com/Hazeberry/Go-html-Game-MoE/pull/544) | Der Bericht zählte das Aufgabeereignis als gespielten Zug. Bei Seed 7 verwarf er 31 Ereignisse für 30 gespielte Halbzüge. | Die Reproduktionsprüfung vergleicht die Zugfolge und prüft das abschließende Aufgabeereignis gesondert. |
| 19 | [#544](https://github.com/Hazeberry/Go-html-Game-MoE/pull/544) | Die Wiederholungsprüfung akzeptierte unter anderem zwei übereinstimmende KataGo-Antworten mit nur einem Besuch und fehlendem besten Zug. | Beide Antworten werden vor dem Vergleich auf Stellung, Zugrecht, mindestens 1.000 Besuche und vollständige Antwortfelder geprüft. |
| 20 | [#544](https://github.com/Hazeberry/Go-html-Game-MoE/pull/544) | Der Bericht akzeptierte acht übernommene bei sieben gesamten Besuchen, leere Schattensummen und Abweichungen der übernommenen Summen in der Wiederholung. | Die Prüfung begrenzt die Besuchszahl, verlangt fünf endliche Summen, prüft den Nullfall und vergleicht die übernommenen Summen beider Durchgänge. |
| 21 | [#544](https://github.com/Hazeberry/Go-html-Game-MoE/pull/544) | Die Berichtstests bauten ihre Eingaben direkt im Speicher auf. Dadurch blieben die Übergabefehler aus Nr. 17 und 18 trotz grüner CI unentdeckt. | Ein Durchlauftest mit Seed 29600266 führt vom historischen Harness über die geschriebenen Dateien und eine KataGo-Attrappe bis zum Bericht. |
| 22 | [#547](https://github.com/Hazeberry/Go-html-Game-MoE/pull/547) | Die Hochrechnung verteilte die Gesamtzeit gleichmäßig auf 83 Teile. Teil 0 hätte mit acht Hauptfällen und einer Wiederholung rund 70 Minuten gebraucht. | Die Korrektur berechnet die größte Belegung je Teil. Mit den Mittelwerten der Probe reichen rechnerisch 104 Teile für das 60-Minuten-Ziel. |
| 23 | [#548](https://github.com/Hazeberry/Go-html-Game-MoE/pull/548), [#549](https://github.com/Hazeberry/Go-html-Game-MoE/pull/549) | Der Ergebnisbranch enthielt nur die Laufnummer. Bei einer Wiederholung bleibt diese gleich. Ein neuer Berichtscommit hätte beim Push mit dem gesicherten ersten Versuch kollidieren können. | Die Workflows ergänzen ab Versuch 2 die Versuchsnummer im Branchnamen und im Datenordner. |

### Bericht zu Q-Aufgaben, Netztraining und Tests

| Nr. | PR | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 24 | [#553](https://github.com/Hazeberry/Go-html-Game-MoE/pull/553) | Auf `133889d` griff `bericht()` auf `vmh.fehl.S` zu. Die archivierten Daten von Probe 1 und Hauptlauf 2 enthalten nur Summen je Farbe. Der Aufruf scheiterte bei beiden mit einem `TypeError`. | Seit `f93bfdb` kennzeichnet der Bericht die gemeinsame Summe mit „beide Gruppen zusammen“ und „älteres Format“. |
| 25 | [#553](https://github.com/Hazeberry/Go-html-Game-MoE/pull/553) | Die Bedingung `!vorn0` zählte auch genau 50 % Gewinnwahrscheinlichkeit ohne Komi als Rückstand. | Seit `f93bfdb` gilt für „hinten“ eine Wahrscheinlichkeit unter 50 %. Die Gegenprobe mit 49 %, 50 % und 51 % bestand für beide Farben und beide Gruppen. |
| 26 | [#554](https://github.com/Hazeberry/Go-html-Game-MoE/pull/554), [#555](https://github.com/Hazeberry/Go-html-Game-MoE/pull/555) | Der Entwurf von T-B1-4 verlangte nach verworfenem Training die Meldung „bereits gelernt“. Nach der erzwungenen Divergenz blieb `gamesPlayed` bei 0. | Nach „Rückgängig“ lautet der Hinweis „Die Fortsetzung dieser Partie geht nicht ins Training.“ T-B1-4 prüft den Hinweis, den leeren Puffer und genau einen Trainingsaufruf. |
| 27 | [#554](https://github.com/Hazeberry/Go-html-Game-MoE/pull/554) | §1 schloss Aufrufe von `trainGame()` durch Node-Werkzeuge aus. Die Suche erfasste weder `ab-harness.js` noch die Unterordner von `auswertung/`. | §1 nennt die Aufrufer `ab-harness.js`, `prior-seeds.js` und `prior-reproduktion.js`. Keines der drei Werkzeuge liest `_trained`. |
| 28 | [#554](https://github.com/Hazeberry/Go-html-Game-MoE/pull/554), [#555](https://github.com/Hazeberry/Go-html-Game-MoE/pull/555) | Der [Browserjob](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51011555841/job/157488893014) übersprang den Vergleich der Engine-Blöcke für die Undo-Korrektur. Im flachen Klon fehlte der Commit `6ac7fd01`. | Der [Node-Job](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/51024945284/job/157534078734) verglich `6ac7fd01` und `8341d48a` mit vollständiger Git-Historie. Alle sechs Prüfungen bestanden. |
| 29 | [#554](https://github.com/Hazeberry/Go-html-Game-MoE/pull/554) | Auf `81bd7e5` nannte §1 die Option `--net-train`. Der Harness weist sie als unbekannt zurück. | In `f361d89` auf `--nettrain` berichtigt. |
| 30 | [#556](https://github.com/Hazeberry/Go-html-Game-MoE/pull/556) | Der Entwurf zu A-3 versprach, jede Änderung der Standardwerte zu erkennen. Bei getrennten Änderungen von `mctsFixedSims` von 0 auf 1 und `resignEnabled` von 1 auf 0 bestanden jeweils alle 12 Tests. Beide Arme überschreiben diese Werte. | Seit `594ee9b` grenzt die Dokumentation die Prüfung auf Werte ein, die in die Kennung der Testkonfiguration eingehen. Die Gegenprobe mit `netzTopSchutz` von 1 auf 0 schlug wie erwartet fehl. |
| 31 | [#553](https://github.com/Hazeberry/Go-html-Game-MoE/pull/553) | Bei der Auswertung wurden alle 28 Fälle der Zeile „Mit Komi 7,5 vorn, mit Komi 0 hinten“ als Fehlaufgaben gezählt. Die Zeile fasste beide Gruppen zusammen. | Von den 28 Fällen waren 20 Fehlaufgaben und 8 berechtigte Aufgaben, alle bei Weiß. Der Bericht weist beide Gruppen je Farbe getrennt aus. Die Messdaten blieben unverändert. |

### Stellungsgeschichte, CI und Komi

| Nr. | Beleg | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 32 | [#558](https://github.com/Hazeberry/Go-html-Game-MoE/pull/558), [#559](https://github.com/Hazeberry/Go-html-Game-MoE/pull/559) | Der Undo-Test prüfte die veraltete Hash-Menge `boardHistory` statt der für Superko genutzten `stellungen`. Auch der erste Ersatztest übersah vertauschte Bretter nach Zug 30 und 31. Die Anzahl der Stellungen und beide geprüften Randstellungen stimmten weiterhin. | Seit [`8371a672`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/8371a67225b1715c9ae5ab2a6214e1c9514cda5c) prüft der Test alle 60 unabhängig gesicherten Stellungen. Die [Gegenprobe F3](https://github.com/Hazeberry/Go-html-Game-MoE/blob/833d6a59293963e81036fb24b9a0a1bc92200f39/docs/korrektur-b2-vorabfestlegung.md#L55-L75) erkennt beide fehlenden Zwischenstellungen. |
| 33 | [#562](https://github.com/Hazeberry/Go-html-Game-MoE/pull/562) | Im GNU-Go-Job fehlte der historische Commit `ec417085` im flachen Checkout. Die CI blieb grün, obwohl `tests/aufgabe-q-gnugo.js` die Prüfung des Schiedsrichters übersprang. | [`396686c9`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/396686c9d24d7e8b10bd99f1d5141e2bad4abcae) lädt im GNU-Go-Job die vollständige Historie. Mit `REQUIRE_GIT_ENGINE=1` führt ein fehlender Messstand zum Testfehler. |
| 34 | [#564](https://github.com/Hazeberry/Go-html-Game-MoE/pull/564) | Schloss der Leser die GTP-Pipe vorzeitig, meldete der Adapter in vier von fünf Gegenproben trotz Antwortverlust Exit 0. Im fünften Fall brach er mit einem Stacktrace ab. Das Problem bestand auch auf `1922eb5f`. | [`e7224eba`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/e7224eba85bd3e20dddca3950d2d52fe2c3b5d9d) behandelt Schreibfehler im Rückruf und im Fehlerereignis. T-G7 prüft die Fehlermeldung und Exit 1. |
| 35 | [#565](https://github.com/Hazeberry/Go-html-Game-MoE/pull/565), [#566](https://github.com/Hazeberry/Go-html-Game-MoE/pull/566) | `clear_board` überschrieb ein gesetztes Komi mit 7,5. Nach `komi 0` und `clear_board` passte Weiß mit aktiviertem `resignKomi` in der Stellung aus #489 fälschlich. T-G3 verlangte zuvor das Zurücksetzen. | Seit [`420369b7`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/420369b761e51272e5e87085200a0e7f211cc762) bleibt das Komi über `clear_board` und `boardsize` erhalten. T-G3 und T-G8 prüfen den Wert und die Zugentscheidung. |
| 36 | [#565](https://github.com/Hazeberry/Go-html-Game-MoE/pull/565) | Der Entwurf schloss eine Änderung für Schwarz bei jedem Komi aus. GTP erlaubt negatives Komi. Bei fünf Punkten Rückstand und Komi −5 erreicht Schwarz Gleichstand und passt mit aktiviertem Schalter. | [`114d38cb`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/114d38cbdb506aa4fb58b7a58c374205d7b88b37) grenzt die Aussage auf Komi ab 0 ein. Im Browser gilt 7,5. [Gegenprobe mit negativem Komi](https://github.com/Hazeberry/Go-html-Game-MoE/blob/833d6a59293963e81036fb24b9a0a1bc92200f39/docs/resign-komi-aktivierung-vorabfestlegung.md#L31-L38). |
| 37 | [#568](https://github.com/Hazeberry/Go-html-Game-MoE/pull/568) | Der Test der Paareröffnung prüfte nur den erfolgreichen Ablauf. Entfernte man ausschließlich `resignKomi: 0` aus `makeOpening()`, lief die Eröffnung mit 1 und der Test blieb grün. | [`ca4533c0`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/ca4533c0c4a28160cc5f1d0f2ebe2336b40f6bab) prüft den Wert bei jedem Engine-Aufruf getrennt für Eröffnung und Partien. Die Gegenprobe liefert viermal 1 statt 0. Der unveränderte Harness setzte korrekt 0. |

### Weitere Befunde zu Lizenzprüfung und GTP

| Nr. | Beleg | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 38 | [#563](https://github.com/Hazeberry/Go-html-Game-MoE/pull/563) | Der Lizenztest erfasste keine `.cjs`-Dateien. In `snap.cjs` und `snap-tree.cjs` unter `docs/daten/rollout-snapback/` fehlten die Hinweise unbemerkt. | [`a2fc6608`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/a2fc66086f1e3d88e8979fa213fdcbf3dd1dab9a) ergänzt die Kopfzeilen und prüft auch `.cjs` und `.mjs`. Fehlt der Hinweis in nur einer Datei, schlägt der Test fehl. |
| 39 | [#564](https://github.com/Hazeberry/Go-html-Game-MoE/pull/564) | Bei `quit` oder Eingabeende beendete `process.exit(0)` den Prozess, bevor die Pipe alle Antworten übernommen hatte. Unter Last waren 48 von 200 Ausgaben unvollständig. | [`1922eb5f`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/1922eb5fcdff61b8e8d6f2f781d2a02694c91174) wartet ausstehende Schreibvorgänge ab. T-G6 prüft beide Enden bei verzögertem Lesen. Der separate Fehler bei geschlossener Pipe steht in Nr. 34. |

### Aufgabebremse im Archiv

[Vorabfestlegung und Nachtrag 1](docs/aufgabebremse-vorabfestlegung.md) · [Regressionstests](tests/aufgabebremse.js)

| Nr. | Beleg | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 40 | [#571](https://github.com/Hazeberry/Go-html-Game-MoE/pull/571) | Der Entwurf verlangte immer Angaben zu Wirkung und Vorteil. Gab es in einer Hälfte keine zulässige Grenze M, fehlte dafür das gemeinsame Prüfergebnis. | [`b66f645a`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/b66f645ac7fffd5efd79afc8d033bed9227aedca) legt für diesen Fall „Zu teuer“ fest. Wirkung und Vorteil bleiben ohne p-Wert als „nicht bestimmbar“ gekennzeichnet. |
| 41 | [#571](https://github.com/Hazeberry/Go-html-Game-MoE/pull/571) | Der Entwurf nahm an, höherer Aufwand beim Abwarten erschwere der Bremse den Vergleich. Längeres Spielen kann auch neue Fehlaufgaben des Gegners ermöglichen. | §7 kennzeichnet eine Budgetüberschreitung beim Abwarten als eingeschränkten Kostenvergleich und lässt die Richtung offen. |
| 42 | [#572](https://github.com/Hazeberry/Go-html-Game-MoE/pull/572) | Die Serienprüfung verglich das Protokoll nur mit sich selbst. Bei Seed 29600000 ließ sie durchgehend auf 5 gesetzte Serien oder ein abgeschnittenes Protokoll zu. W(6) spielte so 137 statt 2 Halbzüge weiter. | [`9c725ff8`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/9c725ff86097b40f0c1fa4ac6b558478aa2d3f3f) prüft die fälligen Einträge anhand der Zugfolge. Bei gerundetem Q von −0,95 berücksichtigt die Prüfung beide möglichen Verläufe. |
| 43 | [#572](https://github.com/Hazeberry/Go-html-Game-MoE/pull/572) | Die Zugprüfung akzeptierte unter anderem einen Pass mit `idx = −2`, weitere Züge nach zwei Pässen und einen Aufgabe-Eintrag mit Q = +0,9. | Seit `9c725ff8` prüfen Regressionstests Punktbereich, Passkennung, Partieende und Übereinstimmung von Q mit der Zugfolge. |
| 44 | [#572](https://github.com/Hazeberry/Go-html-Game-MoE/pull/572) | Ohne legalen Zug passt die Engine sofort. Die Nachrechnung konnte trotzdem eine strukturelle Aufgabe verlangen und damit eine gültige Partie zurückweisen. | [`95f10916`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/95f1091690a545934490ed33988705dd8e9911a7) verlangt mindestens einen legalen Zug für die Prüfung der strukturellen Aufgabe. Die Gegenprobe war vor der Korrektur rot. |

### Rohfläche – Messaufbau und Auswertung

[Vorabfestlegung, §11 und Nachtrag 1](docs/aufgabe-rohflaeche-vorabfestlegung.md) · [Regressionstests](tests/aufgabe-rohflaeche.js)

| Nr. | Beleg | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 45 | [#574](https://github.com/Hazeberry/Go-html-Game-MoE/pull/574) | Der Entwurf verlangte `resignKomi = 1`. Der vorgesehene Harness setzte 0 und übergab kein Komi. Eine zusätzliche strukturelle Aufgabe konnte die spätere Q-Aufgabe aus der Auswahl verdrängen. | [`c36a39c4`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/c36a39c4146e0cca51d7880de1a8831c41c2e56e) schreibt für Mess- und Kontrollpartien eine Harness-Kopie mit Schalter 1, Komi 7,5 und vorab festgelegter Kennung vor. Die Gegenprobe in #575 reproduziert die falsche Auswahl. |
| 46 | [#574](https://github.com/Hazeberry/Go-html-Game-MoE/pull/574) | Die Anforderung gleicher Wiederholungen ließ offen, ob zwei identische Ausfälle von GNU Go als Übereinstimmung gelten. In diesem Fall fehlt der Beleg für die Reproduktion. | §8 verlangt für regulär beendete Q-Fälle in beiden Durchgängen gültige, gleiche Stände mit und ohne Komi. |
| 47 | [#574](https://github.com/Hazeberry/Go-html-Game-MoE/pull/574) | Bei Abbruch am Zuglimit stand der spätere Ausgang einer bisher unterdrückten Aufgabe nicht fest. Die ursprüngliche Ausfallregel setzte dennoch nur einen unbekannten Sieger voraus. | §5 und §8 unterscheiden ausgespielte und offene Verläufe. Die ungünstige Rechnung berücksichtigt auch eine mögliche spätere Fehlaufgabe. |
| 48 | [#575](https://github.com/Hazeberry/Go-html-Game-MoE/pull/575) | Scheiterte eine GNU-Go-Sitzung, wiederholte das Werkzeug beide. Dadurch konnte eine Wiederholung mit Komi 7,5 ein bereits gültiges Siegerurteil ersetzen. | Seit [`10fdb5d6`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/10fdb5d6ff876af473439332c816df1c936173f3) wird nur die fehlgeschlagene Sitzung wiederholt. Beim Ausfall von Komi 0 blieb der erste Wert mit Komi 7,5 in der Gegenprobe erhalten. |
| 49 | [#575](https://github.com/Hazeberry/Go-html-Game-MoE/pull/575) | Fehlte allein der Stand mit Komi 0, verwarf die Hauptrechnung auch den bekannten Sieger mit Komi 7,5 und zählte einen Ausfall. | Seit `10fdb5d6` bleibt der Fall im Hauptvergleich. Die Auswertung „nur durch Komi“ weist den fehlenden Wert aus. Für die Wiederholung sind beide Stände erforderlich. |
| 50 | [#575](https://github.com/Hazeberry/Go-html-Game-MoE/pull/575) | Ein GNU-Go-Urteil mit fremdem Seed konnte die Wiederholungsprüfung bestehen. Die Kontrolle des Hauptdurchgangs erkannte denselben Fehler. | Seit `10fdb5d6` prüfen beide Durchgänge die Zuordnung zu Seed und Endbrett. Die Gegenprobe mit vertauschtem Seed scheitert an Regel 6. |
| 51 | [#575](https://github.com/Hazeberry/Go-html-Game-MoE/pull/575) | Ein abweichender Q-Wert ließ zwei identische Zugfolgen als unterschiedliche Partien gelten. Dadurch konnte die Vollständigkeitsprüfung Duplikate übersehen. | Seit `10fdb5d6` zählt die geordnete Folge aus Farbe und Punkt einschließlich Pässen. Ein geänderter Q-Wert allein ändert die Zuordnung nicht. |
| 52 | [#575](https://github.com/Hazeberry/Go-html-Game-MoE/pull/575) | Offene Fälle am Zuglimit mit bisher höchstens 30 zusätzlichen Halbzügen fehlten im Kostenhinweis. Der Bericht konnte einen Mindestwert als abschließenden Aufwand ausgeben. | Seit `10fdb5d6` werden diese Fälle als offen ausgewiesen und beim Spielraum bis zur Grenze berücksichtigt. Für die ungünstige Rechnung bleibt die Grenze von 30 Halbzügen bestehen. |
| 53 | [#575](https://github.com/Hazeberry/Go-html-Game-MoE/pull/575) | Bei der künstlichen Antwort `0` für Komi 7,5 wertet die Wiederholungslogik den Zahlenwert als gültig. Die spätere Siegerprüfung verwirft ihn. Die vorgesehene Wiederholung bleibt aus. | **Offen auf `833d6a59`.** [Prüfung und Wiederholung](https://github.com/Hazeberry/Go-html-Game-MoE/blob/833d6a59293963e81036fb24b9a0a1bc92200f39/auswertung/aufgabe-rohflaeche/lauf.js#L108-L126) verwenden unterschiedliche Bedingungen. Bei ganzzahliger Fläche und Komi 7,5 ist Gleichstand unmöglich. Im Hauptlauf fehlte kein Urteil. |

### Auswertung und Review

[Rohflächenmessung, Nachtrag 2](https://github.com/Hazeberry/Go-html-Game-MoE/blob/833d6a59293963e81036fb24b9a0a1bc92200f39/docs/aufgabe-rohflaeche-vorabfestlegung.md#L430-L551) · [Unveränderter Laufbericht](docs/daten/aufgabe-rohflaeche/haupt-lauf2/bericht.md)

| Nr. | Beleg | Fehler und Auswirkung | Korrektur oder Stand |
|---|---|---|---|
| 54 | [#576](https://github.com/Hazeberry/Go-html-Game-MoE/pull/576) | Die erste Gegenrechnung behandelte jeden auf −0,95 gerundeten Q-Wert als Erreichen der Schwelle. Für W(11) ergaben sich so 176 falsche Enden und p = 0,018. | Die Serie aus dem Engine-Protokoll ergibt 163 falsche Enden und p = 0,3143. Das Messurteil blieb unverändert. Die Nachrechnung übernimmt die Serie aus demselben Protokoll. Nur 43.190 von 69.323 Werten folgen eindeutig aus der gerundeten Zugfolge allein. |
| 55 | [#576](https://github.com/Hazeberry/Go-html-Game-MoE/pull/576) | Die Einschätzung der Teststärke übertrug die Planungsannahme von rund 99 % auf den Hauptlauf. Bei der Archivhäufigkeit wären rund 131 unterschiedliche Ergebnisse zu erwarten gewesen. Beobachtet wurden 80. | Bei 80 unterschiedlichen Ergebnissen und einem angenommenen Anteil von 26/38 zugunsten von R(25) beträgt die bedingte Teststärke 89,5 %. Der Nachtrag trennt diese Rechnung von der Planung. |
| 56 | [#576](https://github.com/Hazeberry/Go-html-Game-MoE/pull/576) | Im ersten Review ergaben die gerundeten Mittelwerte 35,10 und 25,33 bei Weiß eine Differenz von +9,77 Halbzügen. Die Rundung vor der Subtraktion änderte die letzte Stelle. | Die Differenz aus den Summen (40.747 − 29.410) / 1.161 ergibt gerundet +9,76 Halbzüge. Für Schwarz sind es −16,76. Das Gesamtmittel von −0,43 verdeckt diesen Unterschied. |
| 57 | [#576](https://github.com/Hazeberry/Go-html-Game-MoE/pull/576) | Die Erläuterung ließ den Unterschied zwischen rechnerischen Grenzen von 17,5 bzw. 32,5 und tatsächlich erreichbaren Rückständen offen. Die Rohfläche vor Komi wird in ganzen Punkten gezählt. | [`3d2f7f3b`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/3d2f7f3b589beb89064b6bea09675b5311f425fb) trennt die rechnerische Grenze vom ersten möglichen Wert. R(25) greift ab 18 Punkten Rückstand für Schwarz und 33 für Weiß. |
| 58 | [Komi-Messung, Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/blob/833d6a59293963e81036fb24b9a0a1bc92200f39/docs/komi-aufgabe-vorabfestlegung.md#L151-L152) | Die erste Zusammenfassung im Gespräch bezeichnete 388 Q-Aufgaben bei Weiß gegenüber 234 bei Schwarz als „38 % mehr“. Der relative Unterschied war falsch angegeben. | Bezogen auf Schwarz sind es (388 − 234) / 234 = 65,8 % mehr. Die Anzahlen blieben unverändert. Sie sagen allein nichts über den Anteil falscher Aufgaben aus. |

## Neue Session

Beginn nach der [Übergabe #577](https://github.com/Hazeberry/Go-html-Game-MoE/pull/577) am 23.12.2026.
Bis einschließlich [#579](https://github.com/Hazeberry/Go-html-Game-MoE/pull/579) ist hier noch kein neu entstandener Fehler erfasst.

**Schon vor der Übergabe vorhanden.** In [`f09d3d0`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/f09d3d002ec47a23442fed44e2c2b93b098e3e78)
unterbrach ein eingefügter Absatz den Satz zur Freigabe eines Messlaufs.
[#578](https://github.com/Hazeberry/Go-html-Game-MoE/pull/578) stellte den Satz wieder her.
Die Freigaberegel blieb unverändert.
