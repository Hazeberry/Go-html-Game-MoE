# Übergabe: Stand, offene Punkte und Querverweise

**Zweck:** zeigen, was läuft, was offen ist und was wo steht, damit nichts doppelt geschrieben oder gepflegt wird. Diese Datei enthält **keine Regeln** (die stehen in `CLAUDE.md`) und
**keine Ergebnisse** (die stehen in den jeweils genannten Docs). Sie erteilt kein Go.

Am 28.12.2026 aufgeräumt. Die ausführliche Fassung davor zeigt `git show 60678b15:HANDOFF.md`.

## Stand am 28.12.2026, 12:30 MEZ

Momentaufnahme, auf GitHub geprüft. Wie man sie nachprüft, steht am Ende des Abschnitts.

| Punkt | Stand |
|---|---|
| `main` | `6546c019` (Merge von #605), CI grün (Lauf 52228663552). Danach nur der Merge des Ergebnisses der Messung samt dieser Übergabe |
| Messläufe | keiner läuft, keiner ist freigegeben. Zuletzt lief am 28.12.2026 die Messung zu den eigenen Freiheiten (Lauf 52224196054, gültig) |
| Offene PRs und Issues | nur der PR mit dem Ergebnis der Messung und dieser Übergabe, keine Issues |
| Spiel und Harness | zuletzt mit #584 geändert (24.12.2026), nicht byteidentisch mit dem Messstand `67744ad1` |
| Schalter | Standard 1: `resignKomi`, `netzTopSchutz`, `netzZugKontext`. Standard 0: `resignVorschau`, `passNachGegnerpass`, `musterAnkerPass`, `diagonalAugeEnde`, `diagonalAugeSchluss` |
| `Hazeberry/codex` | seit dem 11.12.2026 nicht geprüft (§1) |

**Wo die Arbeit steht:** Die Messung zu den eigenen Freiheiten ist abgeschlossen (Schritt 6 aus `docs/eigene-freiheiten-vorabfestlegung.md` §12, Ergebnis in §17). Eine Korrektur der Zählung ist damit nicht begründet. Ein
nächstes Vorhaben ist nicht festgelegt.

**Entscheidungen bei Hazeberry, alle ohne Go:**
1. **`resignVorschau` auf Standard 1?** Bräuchte eine eigene Vorabfestlegung. Von den vier Punkten aus `docs/resign-vorschau-vorabfestlegung.md` §9 ist die Abnahme erfüllt. Es fehlen `nachMs` vom Handy aus einem
   Fehlerbericht mit zurückgehaltener Aufgabe, Hazeberrys Eindruck aus Partien mit Schalter 1 und die Grundeinstellung 0 im Harness.
2. **Länger abwarten vor der Aufgabe (`resignStreak`)?** Wirkung und Aufwand beider Wege stehen in `docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 4. Was sich lohnt, ist eine Wertung. Eine Kombination ist nicht
   gerechnet. Auch das bräuchte eine eigene Vorabfestlegung.
3. **Rohfläche je Farbe bei gleichem Aufwand prüfen?** Offen ist, ob R(25) bei Weiß besser bewertet oder nur länger wartet (ebenda, Nachtrag 2, „Je Farbe“).
4. **Acht Befunde vom 25.12.2026** angehen? Tabelle in §4.
5. **Drei Artefakte der Passregel sichern?** Sie laufen am 04. und 05.02.2027 ab (§3).

**Was man vor der Weiterarbeit wissen muss:**
- **Eigene Freiheiten:** Einmal gemessen, ein Nachlegen ist nicht vorgesehen (§12 des Docs). Dass lose Steine zu viel bekommen, ist nur eine Vermutung aus diesen Daten. An ihnen lässt sie sich nicht bestätigen (§17).
- **Rohfläche:** Der Hauptlauf ist gültig und wird nicht wiederholt. An seinen 3 500 Partien werden keine weiteren Aufgabegrenzen gerechnet (§3 und §8 des Docs). Die Messlatte darf dieselben Partien für ihre andere Frage
  benutzen, das hat Hazeberry am 24.12.2026 klargestellt (`docs/bewertung-messlatte-vorabfestlegung.md`, Nachtrag 1).
- **Messlatte:** Der Prüfteil ist einmal gerechnet und damit verbraucht. Ein Bewerter, der erst nach dem Ergebnis entsteht, braucht neue Prüfpartien (§4 des Docs). Die Kontrolle in C3 schlägt nicht an: `deathTransfer` half
  im Spiel klar, C3 erkennt es nicht (Nachtrag 5). Ein Bewerter könnte also im Spiel helfen und in C3 trotzdem nicht bestehen.
- **Zugpaar-Diagnose:** explorativ und an den Prüfstellungen der Messlatte gerechnet. „Trifft zu“ ist dort keine Bestätigung, dafür braucht es neue Partien (§8 und §13 des Docs).
- **Q in den Rohdaten der Rohflächen-Messung** ist in der Zugfolge auf zwei Stellen gerundet. Die Aufgabeserie gehört deshalb aus dem Protokoll gelesen (Nachtrag 2, „Nachgerechnet“).
- **`ab-harness.js`** setzt `resignKomi` auf 0 und übergibt der Engine kein Komi, bei `resignVorschau=1` bricht es deshalb ab. Wer die Aufgabe wie im heutigen Spiel messen will, braucht die Harness-Kopie aus
  `auswertung/aufgabe-rohflaeche/lauf.js` (§4 des Docs).
- **CI-Zeit:** Der Node-Job brauchte am 28.12.2026 zwischen 12 und 18 Minuten bei einem Limit von 20, bei fast gleichem Testumfang. Das Limit anzuheben wäre ein eigener kleiner PR.

**Branches** (löscht Hazeberry; mit voller Historie gegen `60678b15` verglichen, die Branches vom 28.12.2026 gegen `6546c019`):
- **Löschbar, alle Commits in `main`:**
  - Aufgabe: `claude/aufgabe-rohflaeche-paare`, `claude/aufgabe-rohflaeche-paare-ergebnis`, `claude/resign-vorschau-vorab`, `claude/resign-vorschau-umsetzung`
  - Messlatte: `claude/bewertung-messlatte-vorab`, `claude/messlatte-nachtrag-1`, `claude/messlatte-werkzeug`, `claude/messlatte-auswahl`, `claude/messlatte-pruefung1`, `claude/messlatte-pruefung2`
  - Zugpaare: `claude/zugpaare-vorab`, `claude/zugpaare-werkzeug`, `claude/zugpaare-ergebnis`
  - Eigene Freiheiten und Tests: `claude/eigene-freiheiten-vorab`, `claude/eigene-freiheiten-vorzaehlung`, `claude/vorzaehlung-ergebnis`, `claude/eigene-freiheiten-messung`, `claude/testlauf-blinde-suiten`
  - Übergaben: `claude/handoff-20261224`, `claude/handoff-20261224-morgen`, `claude/handoff-20261224-messlatte`, `claude/handoff-20261224-abend`, `claude/handoff-20261225`, `claude/handoff-20261228`,
    `codex/pebble-kick-sessions`
  - Übriges: `diagnose/katago-ply-11-runner`, nach dem Merge dieser Übergabe `claude/brave-dijkstra-qkdzgd`
- **Löschbar, jede Datei liegt mit gleichem Inhalt in `main`:** `ergebnisse/aufgabe-rohflaeche-paare-lauf1`, `ergebnisse/bewertung-messlatte-auswahl-lauf1`, `ergebnisse/bewertung-messlatte-pruefung1-lauf2`,
  `ergebnisse/bewertung-messlatte-pruefung2-lauf3`, `ergebnisse/eigene-freiheiten-vorzaehlung-lauf1`, `ergebnisse/zugpaare-lauf1`, `ergebnisse/fuego-gerade-lauf2`, `ergebnisse/prior-neun-lauf1`,
  `ergebnisse/zaehlung-katago-vorbereitung-lauf1`, `ergebnisse/zaehlung-katago-vorbereitung-lauf2`, nach dem Merge dieser Übergabe auch `ergebnisse/eigene-freiheiten-messung-lauf1`
- **Soll bleiben:** `claude/skalierung-stand`
- **Messbranches, Commits in `main`, in den Docs mit Namen genannt:** `claude/k3-a-gegen-b-messung`, `claude/k3-wurzeldiagnose-messung`, `claude/k3-wiederholung-messung`
- **Nicht löschen, ohne vorher zu entscheiden: der Inhalt liegt nur dort.**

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

**Nachprüfen:**

```
git fetch origin && git log -1 --oneline origin/main
gh api 'repos/Hazeberry/Go-html-Game-MoE/pulls?state=open' --jq '.[]|[.number,.head.ref,.head.sha]|@tsv'
gh api 'repos/Hazeberry/Go-html-Game-MoE/actions/runs?per_page=5' --jq '.workflow_runs[]|[.name,.status,.conclusion,.head_sha]|@tsv'
```

Branches nur mit voller Historie vergleichen (`git fetch --unshallow`). In einem flachen Klon scheint bei älteren alles abzuweichen.

## 1. Zwei Repos, ein Ursprung

- `Hazeberry/codex` ist laut der dortigen `HANDOFF.md` ein Import dieses Repos mit Historie (aus Commit `818ba2a54763a9977b802f48b74b9f41aaee868b`, dort PR #1).
- Beide haben sich seitdem unterschieden: `gtp-ki.js` war byteidentisch, `index.html` wich in 150 Zeilen ab, nur im Engine-Bereich (codex `17117ae` gegen `f360445` hier, `docs/bughunt-wiederholung.md` §2). Was dort an Code
  oder Messungen entstanden ist, gilt hier **nicht automatisch**.
- **Letzter Abgleich am 11.12.2026:** codex-`main` bei `d465996` (28.11.2026, Merge von codex #23), daneben nur der Branch `claude/pwa-einzelpartie`. Die Arbeit seit dem 28.11.2026 lief hier. Die dortige Aussage „Ziel der
  weiteren Arbeit: `Hazeberry/codex`“ ist älter (07.11.2026).
- **Maßgeblich ist jeweils die Datei im Repo, in dem das Thema liegt** (§2).

## 2. Wo was steht (Verweise, keine Kopien)

Werkzeug, Workflow und Rohdaten nennt jedes Doc selbst; die Rohdaten liegen unter `docs/daten/`. Ältere Themen (Endspiel, Muster, Gebiet, Laufkampf, Parameter, Zeitbudget und weitere) erschließt die `DOKU.md`.

### In diesem Repo

| Thema | Stand | Doc |
|---|---|---|
| **Bewertung und Zugwahl** | | |
| Eigene Freiheiten: Benachteiligt ihre Zählung späte Verbindungszüge? | gültig (28.12.2026): Wirkung bei Zug 200, aber nicht über Verbindungszüge; keine Folge für das Spiel | `docs/eigene-freiheiten-vorabfestlegung.md` (§17 Ergebnis, §16 Werkzeug, §15 Vorzählung) |
| Zugpaar-Diagnose: Warum ordnet der heutige Bewerter Zugpaare kaum besser als geraten? | gültig, explorativ, Hauptfrage 5a offen | `docs/zugpaare-diagnose-vorabfestlegung.md` (§13) |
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
| Aufgabe nur, wenn die Zählvorschau hinten liegt (`resignVorschau`) | eingebaut, Standard 0 | `docs/resign-vorschau-vorabfestlegung.md` (§9, Nachtrag 1) |
| Komi bei der Aufgabe, wenn alle Züge todgeboren sind (`resignKomi`) | seit dem 22.12.2026 Standard 1 | `docs/komi-aufgabe-vorabfestlegung.md`, `docs/komi-aufgabe-schalter-vorabfestlegung.md`, `docs/resign-komi-aktivierung-vorabfestlegung.md` |
| Rückgängig setzt die Aufgabeserien zurück | behoben | `docs/undo-aufgabeserie-vorabfestlegung.md` |
| **Zählung und Pass** | | |
| Passregel (`passNachGegnerpass`) | Standard 0, siehe §3 | `docs/passregel-versuch.md`, `docs/passregel-vergleich.md`, `docs/passregel-zaehldiagnose.md`, `docs/passregel-vorsprung.md` |
| Zählabweichungen: Diagnose, Punktklassen, Regelurteil, Nachrechnung, KataGo | gelaufen, Zusammenfassung in `DOKU.md` | `docs/zaehlung-mechanismus.md`, `docs/zaehlung-punkte-vorabfestlegung.md`, `docs/zaehlung-regelurteil-vorabfestlegung.md`, `docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md`, `docs/zaehlung-katago-vorabfestlegung.md`, `docs/zaehlung-katago-diagnose-vorabfestlegung.md` |
| Zählvorschau und Todeserkennung | gelaufen | `docs/zaehlvorschau-todeserkennung-vorabfestlegung.md`, `docs/todeserkennung-untersuchung-vorabfestlegung.md`, `docs/todeserkennung-ausweitung-vorabfestlegung.md`, `docs/zugrecht-sensitivitaet-vorabfestlegung.md`, `docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md` |
| Diagonalprüfung bei Ein-Punkt-Augen (`diagonalAugeEnde`, `diagonalAugeSchluss`) | beendet, beide Standard 0; für die Schlusszählung kein Urteil | `docs/diagonalpruefung-vorabfestlegung.md` (§15, §17.6, §18.11), `docs/diagonal-schluss-vorabfestlegung.md` (§8) |
| **Spielstärke** | | |
| Skalierung, Komponenten, Fuego, PWA-Vergleich, Kandidaten-Orakel | Zusammenfassung in `DOKU.md` | `docs/skalierung.md`, `docs/komponenten.md`, `docs/fuego.md`, `docs/pwa-vergleich.md`, `docs/kandidaten-orakel.md`, `docs/kandidaten-orakel-vierarm.md` |
| K3: Warum verliert mehr Suche ab Zug 100? | am 06.12.2026 vorerst abgeschlossen, Ursache offen | [`DOKU.md`, K3-Abschluss](DOKU.md#stand-was-funktioniert-was-offen-ist), `docs/skalierung.md` §6, `docs/k3-zug100.md`, `docs/k3-katago.md`, `docs/k3-a-gegen-b-vorabfestlegung.md`, `docs/k3-wurzeldiagnose-vorabfestlegung.md`, `docs/k3-punktverlauf-vorabfestlegung.md`, `docs/k3-wiederholung-vorabfestlegung.md` |
| Engine-Vergleich codex `0ab23b9` gegen dieses Repo (28.11.2026) | gleich bei Standardwerten | `docs/engine-vergleich-codex.md` |
| **Fehler und Korrekturen** | | |
| Bug Hunt 19.12.2026 | alle sieben Befunde behoben | `docs/bughunt-20261219.md` (§2), `docs/korrektur-b1-vorabfestlegung.md`, `docs/korrektur-b2-vorabfestlegung.md` |
| Prüfbefunde an `main` bei `685357d` (30.11.2026): Wortlaut, Nachprüfung und die elf Auswertungsskripte mit Hash-Menge | alle sieben behoben | `docs/pruefbefunde-20261130.md`, `docs/korrektur-gruppe2-vorabfestlegung.md`, `docs/korrektur-gruppe3-vorabfestlegung.md` |
| Bug Hunt 16.11.2026 | behoben; D-1, W-1, K-1, K-2, L-1 und R-1 später im Code als behoben gesehen | `docs/bughunt-20261116.md` (§3), `docs/bughunt-20261219.md` (§3) |
| Wiederholung der Bughunt-Prüfung aus codex | gelaufen | `docs/bughunt-wiederholung.md` |
| GTP-Adapter `gtp-ki.js` | GTP-1 bis GTP-3, Schreibfehler und Komi behoben, ein Rest in §4 | `docs/korrektur-gtp-vorabfestlegung.md` (§11, §12), `docs/gnugo-superko-vorabfestlegung.md` (§8) |
| Fehlerdokumentation | Nr. 1 bis 58, Nr. 53 offen; gepflegt von Hazeberry | `PEBBLE_KICK.md` |
| CI, Testlauf und Lizenztest | in Betrieb | `tests/README.md` |

### In `Hazeberry/codex` (Stand vom 11.12.2026)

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
- **Rohdaten gesichert**, als unveränderte ZIPs mit Prüfsummen: [Stufe C](docs/daten/passregel-vergleich/stufe-c-42331033107/README.md), [Probe 2](docs/daten/passregel-vergleich/probe-2-42324497564/README.md),
  [Vorsprung](docs/daten/passregel-vorsprung/lauf-42340940626/README.md).
- **Nicht gesichert** (am 28.12.2026 noch abrufbar): Stufe A (Lauf 42302248358, läuft am 04.02.2027 um 23:07 MEZ ab), Probe 1 (Lauf 42302924212, 04.02.2027 um 23:12 MEZ) und die Zähldiagnose (Lauf 42317041690, 05.02.2027 um
  01:14 MEZ). Von der Zähldiagnose liegt nur der Bericht in `main`, ohne Zugfolge und GTP-Protokoll.

## 4. Offene Punkte (alle ohne Go)

### Aufgabe und Bewertung

- **Fehlaufgaben nach Q:** 91 von 622 Q-Aufgaben hätte der Aufgebende nach GNU Go noch gewonnen (`docs/aufgabe-q-vorabfestlegung.md`, Nachtrag 4), auf dem Stand `67744ad1` waren es 251 von 2 137
  (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 2). Im normalen Spiel ist daran nichts geändert: `resignKomi` wirkt nur, wenn alle legalen Züge todgeboren sind, und `resignVorschau` steht auf 0.
- **Ursache der Fehlaufgaben:** kein Kandidat für die Korrektur eines einzelnen Bewertungsterms. Die Neuentscheidung mit Schalter je Term ist zurückgestellt (`docs/aufgabe-q-ursache-vorabfestlegung.md` §10 Nr. 3).
- **Qualität der Bewertung:** Dass ein besserer Bewerter Fehlaufgaben senkt und stärker spielt, ist eine Hypothese, weder belegt noch widerlegt (`docs/bewertung-messlatte-vorabfestlegung.md` §1). Warum der heutige Bewerter
  Zugpaare kaum besser als geraten ordnet, ist offen. Auch nach dem rechnerischen Ersetzen des eigenen Freiheitsteils bleibt er bei Zug 200 nahe am Zufallsniveau (`docs/eigene-freiheiten-vorabfestlegung.md` §17). Offen ist auch, ob ein Zug besser wird, wenn die Suche vom Favoriten abweicht (`docs/zugpaare-diagnose-vorabfestlegung.md` §13).
- **`netzTopSchutz`:** Der beschreibende Punktverlust gegen GNU Go bleibt ein offener Befund (`docs/netz-top-schutz-vorabfestlegung.md`, Nachträge 3 und 4).
- **Werkzeug der Rohflächen-Messung:** Meldet GNU Go bei Komi 7,5 den Stand 0, entfällt die vorgesehene Wiederholung (`PEBBLE_KICK.md` Nr. 53). Nur künstlich nachgestellt, im Hauptlauf fehlte kein Urteil.

### Acht Befunde vom 25.12.2026

Hazeberry hat an `41e8576d` zehn zusammengestellt, Claude hat sie bestätigt, fünf nachgestellt und fünf nur am Code. Nr. 1 und 5 sind mit #599 behoben. Ein eigenes Doc gibt es nicht, deshalb stehen sie hier. Nr. 2 bis 4 und 8
ändern das Spiel und brauchen je eine eigene Vorabfestlegung und ein eigenes Go. Die Zeilennummern gelten für `60678b15`.

| Nr. | Befund | Stelle | Schwere |
|---|---|---|---|
| 2 | Sind zwei Gruppen genau gleich schwach, entscheidet ihre Lage auf dem Brett, welche als tot gilt. Drehen oder Spiegeln kann den Endstand ändern (Seki-Stellung in acht Lagen: 4× Weiß +20,5, 4× Schwarz +7,5; in 10 Testpartien 3 von 1 197 Stellungen betroffen) | `index.html:785` (`toteSteineAmEnde`) | mittel, Häufigkeit offen |
| 3 | Der Zähler für die Aufgabe zählt Rechnungen statt Züge. Wechsel von Stufe, KI an/aus und Farbe setzen ihn nicht zurück, die KI kann zu früh aufgeben | `index.html:5793`, Knöpfe ab `index.html:7061` | gering |
| 4 | Der Vorschau-Stein übersteht „Passen“ (Touch, ohne KI). Tippt der nächste Spieler dasselbe Feld an, sitzt sein Stein sofort | `index.html:6004` (`pass`) | gering |
| 6 | Tippfehler in Parametern werden nicht gemeldet (`--ki mctsfixedsims=4`: Exit 0, im Mittel 5 127 Simulationen statt 4) | `gnugo-duell.js:173`, `ab-harness.js:791` | gering |
| 7 | Züge unter 50 Simulationen fehlen in der ausgewiesenen Zahl der Simulationen, sie ist dann zu hoch | `gnugo-duell.js:504`, `auswertung/netz-zeit.js:60` | gering |
| 8 | `nachrichtMs` im Fehlerbericht ist falsch, wenn man während der Rechnung auf Leicht wechselt oder neu startet | `index.html:6248` | Kleinigkeit |
| 9 | Fehlt im GTP-Strom der Pass des Gegners, darf die schlagende Farbe ihr eigenes Ko nicht füllen (`play b E4` schlägt, dann `play b D4`: „Ko verboten“) | `gtp-ki.js:149` | Kleinigkeit |
| 10 | In der Tabelle der Tests fehlen elf Suiten: `benson-transfer`, `endspiel-augen`, `endspiel-gleichstand`, `epochen`, `feste-sims`, `gegnerwert`, `influence`, `lesen`, `raumrisiko`, `roh-dump`, `transfer-telemetry` | `tests/README.md` | gering |

### Kleinere Reste

- **GTP-Adapter:** Offen ist, ob er bei der Zugwahl alle legalen Kandidaten berücksichtigt, und ob GTP-1 PWA-Läufe berührt hat. Vor der Korrektur schützte GNU Go bei `play` nur gegen Selbstmord und einfaches Ko, **nicht gegen
  positionelle Wiederholung** (`docs/gnugo-superko-vorabfestlegung.md` §8). Der Schutz war also teilweise, nicht vollständig.
- **Gruppenzahlen** 71 und 10 gegen 76 und 8: nicht abgeglichen (`docs/zaehlung-mechanismus.md` §6.7).
- **`diagonalAugeSchluss`:** Die Beurteilung ist ohne Urteil abgebrochen. Eine Wiederaufnahme braucht eine eigene Festlegung (`docs/diagonal-schluss-vorabfestlegung.md` §8).

## 5. Pflege

- Der Stand wird beim Nachziehen **ersetzt, nicht ergänzt**. Erledigtes fällt weg, die Git-Historie behält es. Die Nummern §1 bis §5 bleiben, andere Docs verweisen darauf.
- Jedes Thema steht in **einem** Repo, das andere verweist nur. Zahlen, Lauf-IDs und SHAs stehen in den Docs der jeweiligen Arbeit, hier nur zur Orientierung.
- **Gegenverweis für `Hazeberry/codex`** (dort zu schreiben, nicht hier; Vorschlag): „Die Passregel-Arbeit (Stufen A bis C, Zähldiagnose, Vorsprung-Untersuchung) und die Wiederholung der Bughunt-Prüfung stehen in
  `Hazeberry/Go-html-Game-MoE`, siehe dessen `HANDOFF.md` §2 und §3. Dort nicht doppelt pflegen.“
- Freigaben gelten unverändert nach `CLAUDE.md`.
