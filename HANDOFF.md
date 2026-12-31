# Übergabe: Stand, offene Punkte und Querverweise

Diese Übergabe nennt offene Entscheidungen und verweist auf die zugehörigen Untersuchungen. Die Projektregeln stehen in `CLAUDE.md`.
Die Übergabe erteilt keine Freigabe. Hazeberrys Go vom 29.12.2026 galt nur für die damalige Liste.

## Stand am 31.12.2026, 23:15 MEZ

Geprüft auf [`main` bei `112d709`](https://github.com/Hazeberry/Go-html-Game-MoE/commit/112d709f6cfe35ae3cba015b90523e8cc8a9df8f) vor dieser Übergabe. Es läuft keine Messung, und es gibt keine offenen Issues.

| Thema | Stand |
|---|---|
| Tests | [Lauf 53006278452](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/53006278452) auf `112d709` grün: 121 Node-, 12 Browser- und 10 GNU-Go-Testdateien. |
| MCTS | [#627](https://github.com/Hazeberry/Go-html-Game-MoE/pull/627) bündelt die Untersuchungen aus #622, #623, #625 und #626. Die vier Einzel-PRs wurden ohne eigenen Merge geschlossen. Die Rohdaten der Mechanismusdiagnose sind mit #628 vollständig in `main`. |
| Apple Silicon | Rohdaten (#620) und Ergebnis (#618) der [Umgebungsprobe](docs/apple-silicon-probe.md) liegen in `main`. Ob `macos-15` für Stufe 2 taugt, bleibt offen. |
| Spiel | `index.html` blieb bei allen Merges vom 30. und 31.12.2026 unverändert. |
| Stufe 1 der Punktebewertung | Seit #613 prüft der Test, ob die Zahlen in §12 bei der richtigen Farbe, Seite und Abstandsklasse stehen. |
| Schalter | Standard 1 für `resignKomi`, `netzTopSchutz`, `netzZugKontext`. Standard 0 für `resignVorschau`, `passNachGegnerpass`, `musterAnkerPass`, `diagonalAugeEnde`, `diagonalAugeSchluss`, `punkteBewertungAb`. |

### Offene PRs vor dieser Übergabe

| PR | Stand und nächster Prüfschritt |
|---|---|
| [#621](https://github.com/Hazeberry/Go-html-Game-MoE/pull/621) | Testsuite auf macOS, Kopf `b5e130e`, CI grün. **Vor dem Merge ist ein Fehler zu beheben**, siehe unten. |
| [#614](https://github.com/Hazeberry/Go-html-Game-MoE/pull/614) | Entwurf für Stufe 2 bei gleicher Suchzeit. Konflikt mit `main` in `HANDOFF.md`: die Fassung aus `main` behalten und nur den Teil zu Stufe 2 ergänzen. Danach die Frage der Kalibrierung klären, siehe unten. |
| [#615](https://github.com/Hazeberry/Go-html-Game-MoE/pull/615) | Entwurf zu den Handpartien nach schwarzem Pass. Auf dem Kopf `b9e2411` lief keine CI, weil der Commit `[skip ci]` trägt. `main` nachziehen, dann läuft sie. Die [Nachrechnung auf dem M5](docs/daten/m5-testlauf/lauf1/bericht.md) ist bereits in `main`. |

### Offener Fehler in #621

`gnugo-duell.js` lädt dort `auswertung/gnugo-pfad.js`. `auswertung/sonde-lauf.js` kopiert `gnugo-duell.js` in einen eigenen Ordner, die neue Datei aber nicht. Nachgestellt: Auf `main` startet die Kopie,
mit #621 bricht sie mit „Cannot find module“ ab. Betroffen sind `pass-sonde.js` und `treppe-sonde.js`, das Spiel nicht. Die CI bleibt grün, weil kein Test diese Stelle aufruft. Zu tun:

1. `gnugo-pfad.js` in `sonde-lauf.js` mitkopieren.
2. Einen kurzen Test ergänzen, der die Kopie startet.
3. In `auswertung/kandidaten-orakel/paket.js` die Dateien `auswertung/gnugo-pfad.js` und `auswertung/gnugo-pfad.sh` in `QUELLEN` aufnehmen, sonst fehlen sie im Herkunftsnachweis.

Der Branch gehört einem anderen Agenten. Claude hat angeboten, die drei Punkte dort zu ergänzen, eine Antwort steht aus.

### Offene Frage in #614: ein Zeitbudget für alle oder je Job

Der Entwurf legt in §2 ein gemeinsames Budget T fest, ausdrücklich ohne eigenes Budget je Runner. Actions vergibt aber verschiedene CPU-Typen. In den Rohdaten der Stufe 1
(`docs/daten/punkte-bewertung/lauf1/partien.jsonl.gz`, `ergebnis.json`; 120 Simulationen, Züge ab 201) sieht das so aus:

| CPU | Teile | ms je Zug, heutiger Bewerter | ms je Zug, Punkte zählen | Verhältnis |
|---|---:|---:|---:|---:|
| AMD EPYC 9V45 | 2 | 68,9 | 104,4 | 1,52 |
| Intel Xeon 6973P-C | 1 | 92,2 | 141,5 | 1,53 |
| AMD EPYC 9V74 | 5 | 97,7 | 149,2 | 1,53 |
| Intel Xeon 6975P-C | 5 | 99,6 | 153,4 | 1,54 |
| AMD EPYC 7763 | 7 | 115,1 | 172,3 | 1,50 |

- **Beobachtet:** Das Tempo je Zug unterscheidet sich um den Faktor 1,67, das Verhältnis der beiden Bewerter kaum. Mit einem gemeinsamen T wäre die Zahl der Simulationen also je nach Rechner sehr verschieden.
- **Vorschlag von Claude, nicht entschieden:** auf `ubuntu-24.04` bleiben und die Suchzeit in jedem Job einzeln auf 2 559 Simulationen kalibrieren. Beide Seiten einer Partie laufen auf demselben Rechner, der Vergleich bleibt fair.
  Dafür ist festzulegen, was mit einem Job geschieht, der das Ziel verfehlt.
- **Offen:** ob das Verhältnis auch bei rund 2 500 Simulationen je Zug gleich bleibt. Das müsste die Vorprüfung zeigen.

### Entscheidungen bei Hazeberry

1. **`resignVorschau` auf Standard 1?** Es fehlen zwei Dinge, die nur aus Hazeberrys Partien kommen können: `nachMs` vom Handy aus einem Fehlerbericht mit zurückgehaltener Aufgabe und der Eindruck, ob die Verzögerung stört
   (`docs/resign-vorschau-vorabfestlegung.md`, Nachtrag 2). Alles andere ist erledigt.
2. **Länger abwarten vor der Aufgabe (`resignStreak`)?** Das ist eine Wertung. W(11) verhindert 88 von 251 Fehlaufgaben und kostet im Mittel rund 27 Halbzüge je berechtigter Aufgabe, `resignVorschau` (dort B(0)) verhindert 60 und kostet 1,5
   (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 4).
3. **Rohfläche je Farbe bei gleichem Aufwand?** Hängt am vorigen Punkt: Die Frage, welche Regel einen hohen Aufwand besser nutzt, lohnt neue Partien nur, wenn dieser Aufwand überhaupt in Frage kommt (ebenda, Nachtrag 2, „Je Farbe“).
4. **Stufe 2 von „Punkte zählen in der Suche ab Zug 200“?** Die Vorabfestlegung liegt als [Entwurf](docs/punkte-bewertung-stufe2-vorabfestlegung.md) vor, §9 fasst die Regeln zusammen. Offen ist darin die Kalibrierung (ein Zeitbudget für alle oder je Job, siehe oben). Umbau, Vorprüfung und Hauptlauf brauchen je ein eigenes Go, keines ist erteilt. Die Umgebungsprobe auf `macos-15` ist gelaufen; ob diese Runnerklasse taugt, ist nach der vorab festgelegten Schwelle offen (#618, `docs/apple-silicon-probe.md`).
   Der Schätzwert der Stufe 1 liegt unter 2 Punkten, das Intervall reicht darüber (`docs/punkte-bewertung-vorabfestlegung.md` §5 und §12). Umbau und Lauf sind nicht begonnen.

### Hinweise zur Weiterarbeit

- **Punkte zählen ab Zug 200:** Stufe 1 gilt nur für das Selbstspiel mit 120 Simulationen. Über gleiche Rechenzeit, das Handy und fremde Gegner sagt sie nichts (§8 und §12 des Docs).
- **Eigene Freiheiten:** Einmal gemessen, ein Nachlegen ist nicht vorgesehen (§12 des Docs). Dass lose Steine zu viel bekommen, ist nur eine Vermutung aus diesen Daten. An ihnen lässt sie sich nicht bestätigen (§17).
- **Rohfläche:** Der Hauptlauf ist gültig und wird nicht wiederholt. An seinen 3 500 Partien werden keine weiteren Aufgabegrenzen gerechnet (§3 und §8 des Docs). Die Messlatte darf dieselben Partien für ihre andere Frage
  benutzen, das hat Hazeberry am 24.12.2026 klargestellt (`docs/bewertung-messlatte-vorabfestlegung.md`, Nachtrag 1).
- **Messlatte:** Der Prüfteil ist einmal gerechnet und damit verbraucht. Ein Bewerter, der erst nach dem Ergebnis entsteht, braucht neue Prüfpartien (§4 des Docs). Die Kontrolle in C3 schlägt nicht an: `deathTransfer` half
  im Spiel klar, C3 erkennt es nicht (Nachtrag 5). Ein Bewerter könnte also im Spiel helfen und in C3 trotzdem nicht bestehen.
- **Zugpaar-Diagnose:** explorativ und an den Prüfstellungen der Messlatte gerechnet. „Trifft zu“ ist dort keine Bestätigung, dafür braucht es neue Partien (§8 und §13 des Docs).
- **Q in den Rohdaten der Rohflächen-Messung** ist in der Zugfolge auf zwei Stellen gerundet. Die Aufgabeserie gehört deshalb aus dem Protokoll gelesen (Nachtrag 2, „Nachgerechnet“).
- **`ab-harness.js`** setzt `resignKomi` auf 0 und übergibt der Engine kein Komi, bei `resignVorschau=1` bricht es deshalb ab. Wer die Aufgabe wie im heutigen Spiel messen will, braucht die Harness-Kopie aus
  `auswertung/aufgabe-rohflaeche/lauf.js` (§4 des Docs).
- **Merges:** Der Branchschutz verlangt den Branch auf dem neuesten `main` und die Prüfung „Zusammenfassung“ grün. Nach jedem Merge also in den nächsten PR `main` nachziehen und die CI abwarten, rund 13 bis 20 Minuten.
- **MCTS-Diagnosen:** explorativ. Sie zeigen, wann die Suche anders zieht als die reine Vorauswahl, nicht ob diese Züge besser sind. Dafür fehlt eine Bewertung durch einen stärkeren Bewerter wie KataGo, geplant ist sie nicht.
- Mit #619 stieg das [Node-Limit](.github/workflows/tests.yml) von 20 auf 30 Minuten. Die Node-Suiten laufen weiterhin in einem Job.
  Die Aufteilung bleibt eine offene Infrastrukturfrage.

### Branches und Sicherungen

Hazeberry entscheidet über Löschungen. Die [frühere Liste der Löschkandidaten](https://github.com/Hazeberry/Go-html-Game-MoE/blob/c70a7a14723d5be0c5bf66989b6e2f743dd242cd/HANDOFF.md)
beruht auf älteren Vergleichen. Vor einer Löschung den aktuellen Inhalt mit voller Historie prüfen. Die Rohdateien der vier
MCTS-Einzelbranches (#622, #623, #625, #626), die #627 zunächst weggelassen hatte, liegen seit #628 alle in `main`. Die Branches sind gelöscht.

- **Löschbar, alle Commits in `main`:** `codex/handoff-stand-20261231`, `codex/punkte-bewertung-nachtrag-pruefen`

- **Soll bleiben:** `claude/skalierung-stand`
- **Messbranches, Commits in `main`, in den Docs mit Namen genannt:** `claude/k3-a-gegen-b-messung`, `claude/k3-wurzeldiagnose-messung`, `claude/k3-wiederholung-messung`
- **Gesondert prüfen.** Beim früheren Abgleich lagen die folgenden Inhalte nur auf diesen Branches.

  | Branch | Inhalt |
  |---|---|
  | `ergebnisse/aufgabe-q-haupt-lauf2` | Lauf 2, laut `docs/aufgabe-q-vorabfestlegung.md` Nachtrag 3 bewusst nicht ausgewertet. Lauf 3 ist der Hauptlauf |
  | `ergebnisse/aufgabe-q-ursache-haupt-lauf2-versuch1` | Versuch 1, KEIN URTEIL. Das Doc nennt den Branch als Sicherung |
  | `ergebnisse/katago-gruppenstaerke-lauf1` | erster Lauf, ungültig. Das Doc nennt den Branch als Fundstelle |
  | `ergebnisse/todeserkennung-ausweitung-lauf1` | Lauf 1, in `main` liegt Lauf 2 |
  | `ergebnisse/fuego-gerade-lauf1` | Lauf 1 mit fehlenden Teilen, in `main` liegt Lauf 2 |
  | `luna/k3-90-minuten` | Änderung an der K3-Fortsetzung (90 Runner-Minuten), nicht gemergt |
  | `ccr-00c70722-9f7z7m` | ältere, eigene `HANDOFF.md` vom 06.11.2026 |
  | `Hazeberry-patch-2` | `PEBBLE_KICK.md` mit einem Byte, vermutlich der leere erste Versuch |

### Stand nachprüfen

```sh
git fetch origin && git log -1 --oneline origin/main
gh api 'repos/Hazeberry/Go-html-Game-MoE/pulls?state=open' --jq '.[]|[.number,.head.ref,.head.sha]|@tsv'
gh api 'repos/Hazeberry/Go-html-Game-MoE/actions/runs?per_page=5' --jq '.workflow_runs[]|[.name,.status,.conclusion,.head_sha]|@tsv'
```

Branches nur mit voller Historie vergleichen (`git fetch --unshallow`). In einem flachen Klon scheint bei älteren alles abzuweichen.

## 1. Zwei Repos, ein Ursprung

- `Hazeberry/codex` ist laut der dortigen `HANDOFF.md` ein Import dieses Repos mit Historie (aus Commit `818ba2a54763a9977b802f48b74b9f41aaee868b`, dort PR #1).
- Beide haben sich seitdem unterschieden: `gtp-ki.js` war byteidentisch, `index.html` wich in 150 Zeilen ab, nur im Engine-Bereich (codex `17117ae` gegen `f360445` hier, `docs/bughunt-wiederholung.md` §2). Was dort an Code
  oder Messungen entstanden ist, gilt hier **nicht automatisch**.
- **Letzter Abgleich am 30.12.2026:** codex-`main` weiter bei `d465996` (28.11.2026, Merge von codex #23), daneben nur der Branch `claude/pwa-einzelpartie`. Seit dem 11.12.2026 ist dort nichts dazugekommen. Die Arbeit seit dem 28.11.2026 lief hier. Die dortige Aussage „Ziel der
  weiteren Arbeit: `Hazeberry/codex`“ ist älter (07.11.2026).
- **Maßgeblich ist jeweils die Datei im Repo, in dem das Thema liegt** (§2).

## 2. Wo was steht (Verweise, keine Kopien)

Die einzelnen Dokumente nennen Werkzeug, Workflow und Rohdaten. Die Rohdaten liegen unter `docs/daten/`. Ältere Themen (Endspiel, Muster, Gebiet, Laufkampf, Parameter, Zeitbudget und weitere) erschließt die `DOKU.md`.

### In diesem Repo

| Thema | Stand | Doc |
|---|---|---|
| **Bewertung und Zugwahl** | | |
| MCTS auf dem M5, Skala und Suchverlauf | explorativ, zusammengeführt in #627 | [Skalierung](docs/mcts-skalierung-diagnose.md), [Mechanismus](docs/mcts-mechanismus-diagnose.md) |
| MCTS nach #623 und Vergleich mit P0 | Zugwahl untersucht, Spielstärke offen. | [Netz, Skala und Pass](docs/mcts-nach-623-diagnose.md), [Prior gegen Suche](docs/mcts-vertiefung-4-diagnose.md) |
| Eigene Freiheiten: Benachteiligt ihre Zählung späte Verbindungszüge? | gültig (28.12.2026): Wirkung bei Zug 200, aber nicht über Verbindungszüge; keine Folge für das Spiel | `docs/eigene-freiheiten-vorabfestlegung.md` (§17 Ergebnis, §16 Werkzeug, §15 Vorzählung) |
| Zugpaar-Diagnose: Warum ordnet der heutige Bewerter Zugpaare kaum besser als geraten? | gültig, explorativ, Hauptfrage 5a offen | `docs/zugpaare-diagnose-vorabfestlegung.md` (§13) |
| Zählvorschau an späten Zügen, Archivrechnung | gültig, alle drei Fragen treffen zu, keine Folge für das Spiel | `docs/zaehlvorschau-spaet-vorabfestlegung.md` (§9) |
| Punkte zählen in der Suche ab Zug 200 (`punkteBewertungAb`), Spielvergleich | Stufe 1 gültig (29.12.2026): hilft bei 120 Simulationen. Standard bleibt 0. Stufe 2 im Entwurf, Kalibrierung offen | `docs/punkte-bewertung-vorabfestlegung.md` (§12 Ergebnis, §11 Umbau), `docs/punkte-bewertung-stufe2-vorabfestlegung.md` (§9), `docs/apple-silicon-probe.md` |
| Messlatte für die Stellungsbewertung | gültig, kein Kandidat erfüllte alle Anforderungen | `docs/bewertung-messlatte-vorabfestlegung.md` (Nachträge 4 und 5) |
| Endspiel-Nachbewertung der 16 Wurzelkinder | abgeschlossen, keine Folge für das Spiel | `docs/endspiel-nachbewertung-vorabfestlegung.md` (§14) |
| Netz-Spitze unter den Wurzelkindern (`netzTopSchutz`) | seit #535 Standard 1 | `docs/netz-top-schutz-vorabfestlegung.md` (Nachträge 1 bis 4) |
| Zugfolge für das Endspiel-Netz nach einem Pass (`netzZugKontext`) | Standard 1, Spielmessung gelaufen | `docs/netz-zugkontext-messung-vorabfestlegung.md` (Nachträge 1 bis 5) |
| Musteranker nach Gegnerpass (`musterAnkerPass`) | Stufe 1 und 2 gelaufen, Standard 0 | `docs/muster-anker-pass-vorabfestlegung.md` (Nachträge) |
| Endspiel-Netz und Brettsymmetrie | abgeschlossen, keine Folge für das Spiel | `docs/netz-symmetrie-vorabfestlegung.md` (§11) |
| Rückschläge (Snapback) im Rollout | Containerdiagnose, Häufigkeit und Spielstärke offen | `docs/rollout-snapback.md` |
| Zufall in Kandidatenauswahl und Startgewichten | Containerdiagnose, Spielstärke offen | `docs/zufall-startgewichte.md` |
| KataGo, Stufe A: Rückgang des Vorsprungs zwischen Halbzug 100 und 200 | gelaufen | `docs/katago-gebiet-vorabfestlegung.md` (§10) |
| Stufe B: Welche KI-Züge bewertet KataGo günstiger? | gelaufen | `docs/katago-zugdiagnose-vorabfestlegung.md` (§9) |
| Stufe C: Wie weit hinter Rang 16 liegen KataGos Vorschläge? | gelaufen | `docs/katago-rangdiagnose-vorabfestlegung.md` (§10) |
| Stufe D: Zerlegung der Zugbewertung ab Rang 33 | gelaufen | `docs/katago-zugzerlegung-vorabfestlegung.md` (§10) |
| Stufe E: Bleibt der Gebietsvorteil nach einer Antwort? | gelaufen | `docs/katago-bouzy-vorabfestlegung.md` (§12) |
| Stufe F: Gebietssicherung | explorativ | `docs/katago-gebietssicherung.md` |
| Stufe G: Gruppenstärke | gelaufen, erster Lauf ungültig | `docs/katago-gruppenstaerke-vorabfestlegung.md` (§11, §12) |
| **Aufgabe** | | |
| Aufgabe nach Q: Hätte der Aufgebende noch gewonnen? | gültig | `docs/aufgabe-q-vorabfestlegung.md` (Nachträge 2 bis 4) |
| Ursache der Fehlaufgaben nach Q | gültig, kein einzelner Term als Kandidat | `docs/aufgabe-q-ursache-vorabfestlegung.md` (Nachträge 1 bis 5) |
| Aufgabebremse mit der Zählvorschau, Archivrechnung | gültig, explorativ | `docs/aufgabebremse-vorabfestlegung.md` (Nachtrag 2) |
| Rohfläche als Aufgabebremse; Paartabelle B(0) gegen W(11) | gültig, kein belegter Vorteil gegenüber Abwarten; Paartabelle beschreibend | `docs/aufgabe-rohflaeche-vorabfestlegung.md` (Nachträge 2 bis 4) |
| Aufgabe nur, wenn die Zählvorschau hinten liegt (`resignVorschau`) | eingebaut, Standard 0 | `docs/resign-vorschau-vorabfestlegung.md` (§9, Nachträge 1 und 2) |
| Komi bei der Aufgabe, wenn alle Züge todgeboren sind (`resignKomi`) | seit dem 22.12.2026 Standard 1 | `docs/komi-aufgabe-vorabfestlegung.md`, `docs/komi-aufgabe-schalter-vorabfestlegung.md`, `docs/resign-komi-aktivierung-vorabfestlegung.md` |
| Rückgängig setzt die Aufgabeserien zurück | behoben | `docs/undo-aufgabeserie-vorabfestlegung.md` |
| **Zählung und Pass** | | |
| Passregel (`passNachGegnerpass`) | Standard 0, siehe §3 | `docs/passregel-versuch.md`, `docs/passregel-vergleich.md`, `docs/passregel-zaehldiagnose.md`, `docs/passregel-vorsprung.md` |
| Zählabweichungen: Diagnose, Punktklassen, Regelurteil, Nachrechnung, KataGo | gelaufen, Zusammenfassung in `DOKU.md` | `docs/zaehlung-mechanismus.md`, `docs/zaehlung-punkte-vorabfestlegung.md`, `docs/zaehlung-regelurteil-vorabfestlegung.md`, `docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md`, `docs/zaehlung-katago-vorabfestlegung.md`, `docs/zaehlung-katago-diagnose-vorabfestlegung.md` |
| Zählvorschau und Todeserkennung | gelaufen | `docs/zaehlvorschau-todeserkennung-vorabfestlegung.md`, `docs/todeserkennung-untersuchung-vorabfestlegung.md`, `docs/todeserkennung-ausweitung-vorabfestlegung.md`, `docs/zugrecht-sensitivitaet-vorabfestlegung.md`, `docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md` |
| Gleich schwache Gruppen in `toteSteineAmEnde` (Parameter `gleichstand`) | gültig geprüft, nicht übernommen, bleibt aus | `docs/zaehlung-gleichstand-vorabfestlegung.md` (§8) |
| Diagonalprüfung bei Ein-Punkt-Augen (`diagonalAugeEnde`, `diagonalAugeSchluss`) | beendet, beide Standard 0; für die Schlusszählung kein Urteil | `docs/diagonalpruefung-vorabfestlegung.md` (§15, §17.6, §18.11), `docs/diagonal-schluss-vorabfestlegung.md` (§8) |
| **Spielstärke** | | |
| Skalierung, Komponenten, Fuego, PWA-Vergleich, Kandidaten-Orakel | Zusammenfassung in `DOKU.md` | `docs/skalierung.md`, `docs/komponenten.md`, `docs/fuego.md`, `docs/pwa-vergleich.md`, `docs/kandidaten-orakel.md`, `docs/kandidaten-orakel-vierarm.md` |
| K3: Warum verliert mehr Suche ab Zug 100? | am 06.12.2026 vorerst abgeschlossen, Ursache offen | [`DOKU.md`, K3-Abschluss](DOKU.md#stand-was-funktioniert-was-offen-ist), `docs/skalierung.md` §6, `docs/k3-zug100.md`, `docs/k3-katago.md`, `docs/k3-a-gegen-b-vorabfestlegung.md`, `docs/k3-wurzeldiagnose-vorabfestlegung.md`, `docs/k3-punktverlauf-vorabfestlegung.md`, `docs/k3-wiederholung-vorabfestlegung.md` |
| Engine-Vergleich codex `0ab23b9` gegen dieses Repo (28.11.2026) | gleich bei Standardwerten | `docs/engine-vergleich-codex.md` |
| **Fehler und Korrekturen** | | |
| Befunde vom 25.12.2026, Nr. 3, 4, 8 (Spiel) und 6, 7, 9, 10 (Werkzeuge) | behoben | `docs/korrektur-gruppe4-vorabfestlegung.md`, `docs/korrektur-werkzeuge.md` |
| Bug Hunt 19.12.2026 | alle sieben Befunde behoben | `docs/bughunt-20261219.md` (§2), `docs/korrektur-b1-vorabfestlegung.md`, `docs/korrektur-b2-vorabfestlegung.md` |
| Prüfbefunde an `main` bei `685357d` (30.11.2026): Wortlaut, Nachprüfung und die elf Auswertungsskripte mit Hash-Menge | alle sieben behoben | `docs/pruefbefunde-20261130.md`, `docs/korrektur-gruppe2-vorabfestlegung.md`, `docs/korrektur-gruppe3-vorabfestlegung.md` |
| Bug Hunt 16.11.2026 | behoben; D-1, W-1, K-1, K-2, L-1 und R-1 später im Code als behoben gesehen | `docs/bughunt-20261116.md` (§3), `docs/bughunt-20261219.md` (§3) |
| Wiederholung der Bughunt-Prüfung aus codex | gelaufen | `docs/bughunt-wiederholung.md` |
| GTP-Adapter `gtp-ki.js` | GTP-1 bis GTP-3, Schreibfehler, Komi und Ko nach fehlendem Pass behoben; eigene Züge geprüft | `docs/korrektur-gtp-vorabfestlegung.md` (§11, §12), `docs/gnugo-superko-vorabfestlegung.md` (§8), `docs/korrektur-werkzeuge.md` (§3, §5) |
| Fehlerdokumentation | Nr. 1 bis 58; das Werkzeug zu Nr. 53 ist berichtigt, den Eintrag selbst pflegt Hazeberry | `PEBBLE_KICK.md` |
| CI, Testlauf und Lizenztest | Node-Job seit #619 mit 30 Minuten Frist | `tests/README.md` |
| Testlauf auf Apple M5 und Nachrechnung zu #615 | gelaufen (30.12.2026), Bericht in `main` | `docs/daten/m5-testlauf/lauf1/bericht.md` |
| Umgebungsprobe Apple Silicon | vorbereitet und gelaufen, Urteil offen | `docs/apple-silicon-probe.md` |

### In `Hazeberry/codex` (am 30.12.2026 geprüft, Inhalt unverändert seit dem 11.12.2026)

| Thema | Fundstelle dort |
|---|---|
| Prior-Anhebung ohne Orakel (Arme A, H, R), H/R-Hauptlauf am 28.11.2026 abgeschlossen (codex-Stand `0ab23b9`) | `HANDOFF.md`, `docs/prior-anhebung-ohne-orakel.md` §14, `docs/daten/prior-anhebung-ohne-orakel/hr-container-20261128/` |
| Unabhängige Prüfung der Q-Aufgaberegel (Entwurf, 27.11.2026) | `docs/q-aufgabe-validierung.md` |
| Diagnose Laufzeit und GNU-Go-Absturz | `HANDOFF.md`, `docs/diagnose-laufzeit-absturz.md` |
| Einzelfälle: Aufgabe nach Zug 113, `deathTransfer`, Gefangenenwert und Rollouts, Gefangenendeckel | `docs/untersuchung-aufgabe-113.md`, `docs/death-transfer-diagnose.md`, `docs/gefangene-rollout-aufgabe.md`, `docs/gefangenendeckel-fortsetzungen.md` |
| Bughunts: neun Prüfaufträge und deren Verifikation (codex PR #20, Merge-Stand nicht geprüft) | `HANDOFF.md`; `docs/bughunt-verifikation.md`, `docs/bughunt-browser.md` auf dem Branch `claude/bughunt-verifikation` |

## 3. Stand der Passregel (Orientierung; maßgeblich sind die Docs)

Die Regel `passNachGegnerpass` bleibt **ausgeschaltet** (Standard 0). Aus keinem Ergebnis folgt eine Aktivierung.

- **Vergleich:** Stufe A abgeschlossen, Probe 1 ungültig, Probe 2 und Stufe C laut Auswertung gültig. Zahlen und Grenzen: `docs/passregel-vergleich.md` §15.
- **Vorsprung-Untersuchung:** gültig. Ursache und Richtigkeit der Tot-Bewertung waren dort offen (`docs/passregel-vorsprung.md` §9), weiter ging es mit der Todeserkennung (§2).
- **Rohdaten gesichert**, als unveränderte ZIPs mit Prüfsummen: [Stufe A](docs/daten/passregel-vergleich/stufe-a-42302248358/README.md), [Probe 1](docs/daten/passregel-vergleich/probe-1-42302924212/README.md) (ungültig),
  [Probe 2](docs/daten/passregel-vergleich/probe-2-42324497564/README.md), [Stufe C](docs/daten/passregel-vergleich/stufe-c-42331033107/README.md),
  [Vorsprung](docs/daten/passregel-vorsprung/lauf-42340940626/README.md) und [Zähldiagnose](docs/daten/passregel-zaehldiagnose/lauf1/README.md).

## 4. Offene Punkte (Go nur für die Liste vom 29.12.2026, siehe oben)

### Aufgabe und Bewertung

- **Fehlaufgaben nach Q:** 91 von 622 Q-Aufgaben hätte der Aufgebende nach GNU Go noch gewonnen (`docs/aufgabe-q-vorabfestlegung.md`, Nachtrag 4), auf dem Stand `67744ad1` waren es 251 von 2 137
  (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 2). Im normalen Spiel ist daran nichts geändert: `resignKomi` wirkt nur, wenn alle legalen Züge todgeboren sind, und `resignVorschau` steht auf 0.
- **Ursache der Fehlaufgaben:** kein Kandidat für die Korrektur eines einzelnen Bewertungsterms. Die Neuentscheidung mit Schalter je Term ist zurückgestellt (`docs/aufgabe-q-ursache-vorabfestlegung.md` §10 Nr. 3).
- **Qualität der Bewertung:** Dass ein besserer Bewerter Fehlaufgaben senkt, ist eine Hypothese, weder belegt noch widerlegt (`docs/bewertung-messlatte-vorabfestlegung.md` §1). Dass er im Spiel mehr Punkte holt, ist seit dem 29.12.2026 für einen Fall
  belegt: Zählvorschau ab Zug 200, Selbstspiel, 120 Simulationen (`docs/punkte-bewertung-vorabfestlegung.md` §12). Warum der heutige Bewerter
  Zugpaare kaum besser als geraten ordnet, ist offen. Auch nach dem rechnerischen Ersetzen des eigenen Freiheitsteils bleibt er bei Zug 200 nahe am Zufallsniveau (`docs/eigene-freiheiten-vorabfestlegung.md` §17). Ein Teil der
  Antwort liegt seit dem 29.12.2026 vor: Die Zählvorschau ordnet bei Zug 200 55,9 % richtig statt 50,2 % (`docs/zaehlvorschau-spaet-vorabfestlegung.md` §9). Gut ist auch das nicht, und bei Zug 80 und 120 ist sie schlechter. Offen ist auch, ob ein Zug besser wird, wenn die Suche vom Favoriten abweicht (`docs/zugpaare-diagnose-vorabfestlegung.md` §13).
- **`netzTopSchutz`:** Der beschreibende Punktverlust gegen GNU Go bleibt ein offener Befund (`docs/netz-top-schutz-vorabfestlegung.md`, Nachträge 3 und 4).
- **Werkzeug der Rohflächen-Messung:** Stand 0 bei Komi 7,5 löst die Wiederholung jetzt aus (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 5). `PEBBLE_KICK.md` Nr. 53 bleibt bei Hazeberry. Im Hauptlauf fehlte kein Urteil.

### Befund Nr. 2 vom 25.12.2026

Sind zwei Gruppen genau gleich schwach, entscheidet ihre Lage auf dem Brett, welche als tot gilt. Drehen oder Spiegeln kann den Endstand ändern. Der Befund bleibt offen: Die neue Regel beseitigt die Willkür, lag aber öfter weiter weg von
GNU Go als näher daran (23 gegen 11 Partien) und bleibt deshalb aus (`docs/zaehlung-gleichstand-vorabfestlegung.md` §8). Der Sieger hängt in 6 von 39 690 Partien davon ab. Die übrigen Befunde dieser Reihe sind behoben (§2).

### Kleinere Reste

- **`diagonalAugeSchluss`:** Die Beurteilung ist ohne Urteil abgebrochen. Eine Wiederaufnahme braucht eine eigene Festlegung (`docs/diagonal-schluss-vorabfestlegung.md` §8).

## 5. Pflege

- Der Stand wird beim Nachziehen **ersetzt, nicht ergänzt**. Erledigtes fällt weg, die Git-Historie behält es. Die Nummern §1 bis §5 bleiben, andere Docs verweisen darauf.
- Jedes Thema steht in **einem** Repo, das andere verweist nur. Zahlen, Lauf-IDs und SHAs stehen in den Docs der jeweiligen Arbeit, hier nur zur Orientierung.
- **Gegenverweis für `Hazeberry/codex`** (dort zu schreiben, nicht hier; Vorschlag): „Die Passregel-Arbeit (Stufen A bis C, Zähldiagnose, Vorsprung-Untersuchung) und die Wiederholung der Bughunt-Prüfung stehen in
  `Hazeberry/Go-html-Game-MoE`, siehe dessen `HANDOFF.md` §2 und §3. Dort nicht doppelt pflegen.“
- Freigaben gelten unverändert nach `CLAUDE.md`.
