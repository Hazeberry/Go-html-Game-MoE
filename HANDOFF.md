# Übergabe: Querverweis zwischen Go-html-Game-MoE und codex

Stand 12.11.2026, `main` dieses Repos bei `a229458` (Merge von #297; davor `0887732`, `12ec527`, `35e3581`). Ergänzt am 15. und 16.11.2026 (Diagonalprüfung, §2 und §4), am 03.12.2026 (Messungen im Umfeld von Befund 3, §2), am 06.12.2026 (K3-Abschluss) und am 11.12.2026 (Abgleich mit `main` bei `de98e8e`, Merge von #496, und mit codex bei `d465996`; §1, §2, §4) und am 14.12.2026 (Endspiel-Nachbewertung abgeschlossen, #498 und #499; Rückschläge im Rollout, #500; §2) und am 16.12.2026 (Zufall in den Startgewichten, Netz-Symmetrie, KataGo-Stufen A bis C, #502 bis #517; §2) und am 19.12.2026 (KataGo-Stufen D bis G, netzTopSchutz, Rückgängig und Aufgabeserien, Aufgabe nach Q, Ursache der Fehlaufgaben, Versuchsnummer im Ergebnisbranch, Bug Hunt vom 19.12.; #519 bis #550; §2 und §4) und am 23.12.2026 (Abgleich mit `main` bei `685389b4`, Merge von #569: Korrekturen aus dem Bug Hunt vom 19.12., `resignKomi` Standard 1, GTP-Adapter, CI und Lizenztest, #551 bis #569; §2 und §4) und am Abend des 23.12.2026 (Abgleich mit `main` bei `1953c7f8`, Merge von #576: Aufgabebremse und Rohfläche, #570 bis #576; Abschnitt „Übergabe“, §2 und §4) und in der Nacht zum 24.12.2026 (Abgleich mit `main` bei `7fa45f1f`, Merge von #578: zerschnittener Satz in `CLAUDE.md` berichtigt; Abschnitt „Übergabe“) und am 24.12.2026 (Abgleich mit `main` bei `1dbdeb2b`, Merge von #584: Paarrechnung B(0) gegen W(11) und Schalter `resignVorschau`, #581 bis #584; danach bei `74c4f387`, Merge von #580: `PEBBLE_KICK.md` bis Nr. 58; am Nachmittag bei `83423a3b`, Merge von #587: Messlatte für die Stellungsbewertung; am Abend bei `a75078f9`, Merge von #593: Messlatte umgesetzt und gerechnet, #589 bis #593; Abschnitt „Übergabe“, §2 und §4) und am 25.12.2026 (Abgleich mit `main` bei `9e2d5a0a`, Merge von #597: Zugpaar-Diagnose festgelegt, umgesetzt und gerechnet, #595 bis #597; Abschnitt „Übergabe“, §2 und §4) und am 28.12.2026 (Abgleich mit `main` bei `ab767bc4`, Merge von #602: Vorabfestlegung und Vorzählung zu den eigenen Freiheiten, blinde Testsuiten, #599 bis #602, dazu der offene PR #603; Abschnitt „Übergabe“, §2 und §4). **Zweck:** zeigen, was wo steht, damit nichts doppelt geschrieben oder gepflegt wird. Diese Datei enthält **keine Regeln**
(die stehen in `CLAUDE.md`) und **keine Ergebnisse** (die stehen in den jeweils genannten Docs). Sie erteilt kein Go.

## Übergabe: Stand am 28.12.2026, 00:45 MEZ

Auf GitHub geprüft. Das ist eine Momentaufnahme, mit dem nächsten Merge nach dieser Übergabe veraltet sie. Wie man sie nachprüft, steht am Ende des Abschnitts.

| Punkt | Stand |
|---|---|
| `main` | `ab767bc4` (Merge von #602), danach nur noch der Merge dieser Übergabe, die allein diese Datei ändert. `ab767bc4` ist inhaltsgleich mit dem PR-Stand `5b96a01f`, an dem die CI grün war (Lauf 51854928372) |
| Offene PRs | **#603** (Entwurf): Werkzeug der Messung zu den eigenen Freiheiten, Branch `claude/eigene-freiheiten-messung`, Kopf `5f179d24`, CI grün (Lauf 52187206304). Dazu der PR dieser Übergabe |
| Offene Issues | keine |
| Messläufe | keiner läuft, keiner ist freigegeben. Zuletzt lief am 25.12.2026 die Vorzählung zu den eigenen Freiheiten (Lauf 51844398875, gültig) |
| Spiel und Harness | seit #584 unverändert: Schalter `resignVorschau`, **Standard 0**. `index.html` und `ab-harness.js` sind deshalb nicht byteidentisch mit dem Messstand `67744ad1` |
| `Hazeberry/codex` | weiterhin nicht geprüft, letzter Abgleich am 11.12.2026 (§1) |

**Wo die Arbeit steht: #603, Schritt 4 aus `docs/eigene-freiheiten-vorabfestlegung.md` §12**
- **Es fehlt:** Hazeberrys Review am Kopf `5f179d24`. Gemergt wird erst auf „Merge #603“. Der Messlauf (Schritt 5) braucht danach ein eigenes Go. Keine Partie daraus ist gespielt.
- **Zwei Reviews sind eingearbeitet.** Das zweite galt `84fa8989`. Neu sind `dc359b65` (der Auftrag: Absturzstelle und Zahl der Simulationseinträge) und `5f179d24` (Claudes
  Zusatz: jedes Datenfeld einzeln verfälscht, dazu die fehlenden Kontrollen). Der Zusatz lässt sich einzeln verwerfen.
- **Zum Lesen:** die PR-Beschreibung und §16 im Doc auf dem Branch. §16 ist noch nicht auf `main`. Es ist die einzige Ausnahme von den Gültigkeitsregeln in §9: höchstens zwei Partien mit
  nachweislich wiederholtem GNU-Go-Absturz.
- **Offene Entscheidung:** Soll es für Partien mit gelungenem Neustart eine Obergrenze geben? Bisher gibt es keine, und die Ursache des ersten Absturzes spielt keine Rolle. Claudes Vorschlag:
  keine setzen, denn die Partie wird regulär zu Ende gespielt, und der Bericht nennt jeden Absturz.
- **Was die Tests nicht zeigen:** ob KataGo, GNU Go und Fuego im Workflow so antworten wie die Attrappen. Das zeigt erst der Lauf, und der ist nur einmal vorgesehen.
- **CI-Zeit:** Der Node-Job brauchte zuletzt 16:46 min bei einem Limit von 20. Die übrigen Suiten liefen dabei im Median 1,6-mal so lange wie im Lauf davor (10:35 min), der Runner war also langsamer.
  Das Limit anzuheben wäre ein eigener kleiner PR, bisher ohne Go.
- **Nach dem Merge dieser Übergabe** muss `main` in den Branch von #603 gemergt werden, danach läuft dort die CI neu.

**Nächste Entscheidungen, alle bei Hazeberry und alle ohne Go:**
1. **Messung zu den eigenen Freiheiten:** erst #603, dann das Go für den Messlauf (1 200 neue Partien, geschätzt 48 Runner-Stunden).
2. **`resignVorschau` auf Standard 1?** Bräuchte eine eigene Vorabfestlegung. Von den vier Punkten aus `docs/resign-vorschau-vorabfestlegung.md` §9 ist die Abnahme
   mit #584 erfüllt (Nachtrag 1, CI-Lauf 51484213813). Es fehlen `nachMs` vom Handy aus einem Fehlerbericht mit zurückgehaltener Aufgabe, Hazeberrys Eindruck aus
   Partien mit Schalter 1 und die Grundeinstellung 0 im Harness.
3. **Länger abwarten vor der Aufgabe (`resignStreak`)?** Die Paarrechnung stellt Wirkung und Aufwand beider Wege gegenüber
   (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 4). Was sich lohnt, ist eine Wertung. Eine Kombination beider Wege ist nicht gerechnet. Eine
   Änderung bräuchte ebenfalls eine eigene Vorabfestlegung.
4. **Rohfläche je Farbe bei gleichem Aufwand prüfen?** Offen geblieben ist, ob R(25) bei Weiß besser bewertet oder nur länger wartet (ebenda, Nachtrag 2, „Je Farbe“).
5. **Acht offene Befunde vom 25.12.2026:** Tabelle in §4.

**Erledigt:** `PEBBLE_KICK.md` pflegt Hazeberry selbst (entschieden am 23.12.2026). Seit #580 reicht die Datei bis Nr. 58, die Lücke ab Nr. 32 ist geschlossen. Sie
trennt jetzt die Befunde bis zur Übergabe #577 („Alte Session“) von denen danach („Neue Session“).

**Was man vor der Weiterarbeit wissen muss:**
- **Die Auffälligkeit bei Zug 200 ist nicht bestätigt.** Die Vorzählung ergab dort +4,4 [+1,3; +7,3] Prozentpunkte, aber an denselben Daten, an denen sie aufgefallen ist. An den früheren
  Zeitpunkten ist nichts nachgewiesen, die Schätzwerte liegen dort eher unter null (`docs/eigene-freiheiten-vorabfestlegung.md` §15).
- **Der Hauptlauf zur Rohfläche ist gültig und wird nicht wiederholt** (§8 des Docs). An seinen 3 500 Partien werden auch keine weiteren Grenzen gerechnet (§3).
  Dieser Satz steht bei den Aufgaberegeln jener Messung. Die Messlatte benutzt dieselben Partien für eine andere Frage und legt an 1 000 davon Dosis, Teiler und
  Nullpunkte fest. Eine Aufgabegrenze ist nicht dabei (Messlatte §4, §5 und §8). Hazeberry hat am 24.12.2026 klargestellt, dass das zulässig ist und
  §3 für jene Aufgaberegeln weiter gilt (Messlatte, Nachtrag 1).
- **Die Messlatte trennt Auswahl und Prüfung nach Gruppen ganzer Partien** (§4 ihres Docs). Der Prüfteil ist für die drei Kandidaten einmal gerechnet und damit
  verbraucht: Ein Bewerter, der erst nach dem Ergebnis entsteht, braucht neue Prüfpartien.
- **Die Zugpaar-Diagnose ist explorativ und benutzt die Prüfstellungen der Messlatte.** „Trifft zu“ ist dort keine Bestätigung. Was in ihr aufgefallen ist, lässt sich an denselben
  Stellungen nicht bestätigen, dafür braucht es neue Partien (§8 Schritt 5 und §13 ihres Docs). Sie ist einmal gerechnet, ein Nachlegen ist nicht vorgesehen.
- **Die Kontrolle in C3 der Messlatte schlägt nicht an:** `deathTransfer` half im Spiel klar, C3 erkennt es nicht (Nachtrag 5). Ein Bewerter könnte also im Spiel
  helfen und in C3 trotzdem nicht bestehen. In B ist der Unterschied ebenfalls nicht zu sehen (−0,2 [−0,7; +0,4]), eine festgelegte Kontrolle war das dort nicht.
- **Q ist in der Zugfolge der Rohdaten auf zwei Stellen gerundet.** Die Serie gehört deshalb aus dem Protokoll gelesen, nicht aus der Zugfolge gerechnet (Nachtrag 2,
  „Nachgerechnet“).
- **Das `ab-harness.js` setzt `resignKomi` auf 0 und übergibt der Engine kein Komi.** Bei `resignVorschau=1` bricht es deshalb ab. Wer die Aufgabe wie im heutigen Spiel messen will, braucht die Harness-Kopie aus
  `auswertung/aufgabe-rohflaeche/lauf.js` (§4 des Docs).
- **Der erste Aufzählungspunkt in `CLAUDE.md` war von `f09d3d0` (02.11.2026) bis #578 zerschnitten:** Die Sätze zu Reproduktion und Diagnose standen mitten im Satz
  „Ein Messlauf startet … erst nach ausdrücklichem ‚Go‘“. Seit #578 steht beides getrennt. Der Wortbestand des Punktes ist unverändert, es kam keine Regel hinzu und es
  fiel keine weg.

**Löschbare Branches** (löscht Hazeberry; Inhalt vollständig in `main`):
- Aufgabe: `claude/aufgabe-rohflaeche-paare`, `claude/aufgabe-rohflaeche-paare-ergebnis`, `ergebnisse/aufgabe-rohflaeche-paare-lauf1`, `claude/resign-vorschau-vorab`,
  `claude/resign-vorschau-umsetzung`
- Messlatte: `claude/bewertung-messlatte-vorab`, `claude/messlatte-nachtrag-1`, `claude/messlatte-werkzeug`, `claude/messlatte-auswahl`, `claude/messlatte-pruefung1`,
  `claude/messlatte-pruefung2`, `ergebnisse/bewertung-messlatte-auswahl-lauf1`, `ergebnisse/bewertung-messlatte-pruefung1-lauf2`,
  `ergebnisse/bewertung-messlatte-pruefung2-lauf3`
- Eigene Freiheiten und Tests: `claude/eigene-freiheiten-vorab`, `claude/eigene-freiheiten-vorzaehlung`, `claude/vorzaehlung-ergebnis`,
  `ergebnisse/eigene-freiheiten-vorzaehlung-lauf1`, `claude/testlauf-blinde-suiten`
- Zugpaar-Diagnose: `claude/zugpaare-vorab`, `claude/zugpaare-werkzeug`, `claude/zugpaare-ergebnis`, `ergebnisse/zugpaare-lauf1`
- Übergaben und `PEBBLE_KICK.md`: `claude/handoff-20261224`, `claude/handoff-20261224-morgen`, `claude/handoff-20261224-messlatte`,
  `claude/handoff-20261224-abend`, `claude/handoff-20261225`, `codex/pebble-kick-sessions`, nach dem Merge dieser Übergabe auch `claude/handoff-20261228`
- **Nicht löschen:** `claude/eigene-freiheiten-messung` (#603) und `claude/skalierung-stand` (soll bleiben)

**Nachprüfen:**

```
git fetch origin && git log -1 --oneline origin/main
gh api 'repos/Hazeberry/Go-html-Game-MoE/pulls?state=open' --jq '.[]|[.number,.head.ref,.head.sha]|@tsv'
gh api 'repos/Hazeberry/Go-html-Game-MoE/actions/runs?per_page=5' --jq '.workflow_runs[]|[.name,.status,.conclusion,.head_sha]|@tsv'
```

## K3: vorerst abgeschlossen (06.12.2026)

Der A-gegen-B-Versuch ab Zug 100 ist gelaufen (Lauf 4 auf `98aa1ad`) und auf dem Stand `913d504b` wiederholt. Hazeberry hat K3 am 06.12.2026 vorerst abgeschlossen; die Ursache des Rückstands ist offen dokumentiert. Zusammenfassung: [`DOKU.md`, K3-Abschluss](DOKU.md#stand-was-funktioniert-was-offen-ist). Ergebnisse und Grenzen stehen in:

- [`docs/k3-zug100.md`](docs/k3-zug100.md): Stellungen bei Zug 100, Bewerter, Fortsetzung mit gleichem Budget; KataGo als Zusatzmessung in [`docs/k3-katago.md`](docs/k3-katago.md).
- [`docs/k3-a-gegen-b-vorabfestlegung.md`](docs/k3-a-gegen-b-vorabfestlegung.md): Lauf 4 und Farbzerlegung.
- [`docs/k3-wurzeldiagnose-vorabfestlegung.md`](docs/k3-wurzeldiagnose-vorabfestlegung.md): Wurzeldiagnose und Gegenrichtung.
- [`docs/k3-punktverlauf-vorabfestlegung.md`](docs/k3-punktverlauf-vorabfestlegung.md): Punktverlauf der 72 Partien.
- [`docs/k3-wiederholung-vorabfestlegung.md`](docs/k3-wiederholung-vorabfestlegung.md): Wiederholung auf dem getesteten Stand.
- [`docs/skalierung.md`](docs/skalierung.md) §6: Einordnung in die Skalierungsmessungen.

## Prüfbefunde an `main` bei `685357d` (30.11.2026)

### Die sechs Befunde (Wortlaut von Hazeberry)

Auf `main` bei Commit `685357d` hat Hazeberry sechs Fehler in Spiellogik, Bedienung und Messrahmen gefunden. Die Fundstellen im Wortlaut sind die Stichwörter hinter den Befunden (im Original verlinkt).

1. **[P1] Superko verbietet einen legalen sechsten Zug.** Auf leerem Brett, beginnend mit Schwarz, lässt sich das mit B16, Q5, E18, M5, N19, S7 nachspielen. Es wird kein Stein geschlagen. Trotzdem lehnen Browser und GTP-Adapter S7 ab, weil die Stellung mit sechs Steinen denselben Hash 0 wie das leere Brett hat. Bei einem Hash-Treffer muss die tatsächliche Brettbelegung über das Zugverbot entscheiden. *Fundstellen: Hashberechnung; Superko-Prüfung.*

2. **[P1] `--fortsetzen` kann unterschiedliche A/B-Konfigurationen im selben Rohdump mischen.** `params_hash` berücksichtigt nur die Parameter bei Zug 0. Im Trockenlauf akzeptierte der Harness beim Fortsetzen einen Wechsel von `musterGewicht@80=0` auf `musterGewicht@80=200`. Beide Einträge erhielten dieselbe Kennung. Die Kennung muss auch die späteren Umschaltzüge und Werte beider Arme enthalten. *Fundstellen: Hashbildung; Prüfung beim Fortsetzen.*

3. **[P2] Nach einem Pass bekommt das Endspiel-Netz einen falschen Gegnerzug.** In einer Chromium-Teststellung spielte Schwarz R5, Weiß passte. Bei Zugstand 80 markierte die Netzeingabe für Schwarz den eigenen Stein auf R5 als letzten weißen Zug. In den Trainingsdaten bleibt diese Eingabe nach einem Pass leer. Der KI-Aufruf sollte den Pass ausdrücklich übergeben. *Fundstellen: KI-Anfrage; Trainingsdaten.*

4. **[P2] Der A/B-Harness zählt Gleichstände als Siege für Weiß.** Bei Komi 0 verbuchte er einen Endstand von 0:0 als weißen Sieg. Derselbe Vergleich verfälscht auch die separat ausgewiesene Komi-0-Kontrolle eines Laufs mit Standardkomi. Ein Gleichstand braucht ein eigenes Ergebnis in der Auswertung. *Fundstelle: Siegerermittlung.*

5. **[P2] Ein Farbwechsel während der KI-Rechnung lässt „Rückgängig“ gesperrt.** Wer die KI von Weiß auf Schwarz umstellt, während sie über ihren weißen Zug nachdenkt, ist danach selbst am Zug. Nach Ende der Rechnung blieb die Schaltfläche trotz vorhandenem Undo-Eintrag deaktiviert. Das war in Chromium auf „Leicht“ und „Schwer“ reproduzierbar. *Fundstellen: Farbwechsel; Verarbeitung der Antwort.*

6. **[P2] Ein abgelehnter GTP-Vorgabebefehl verändert das Brett.** `set_free_handicap D4 I4` meldet wegen I4 einen Fehler. Anschließend führt `list_stones black` trotzdem D4 auf. Der Adapter muss die gesamte Koordinatenliste prüfen, bevor er den ersten Stein setzt. *Fundstelle: GTP-Adapter.*

Zum Stand der Prüfung laut Hazeberry: Lokal bestanden alle 19 vorhandenen Tests für Regeln, Schlusszählung und Zählvorschau. Die GitHub-CI für denselben Commit war für Node, Chromium und GNU Go grün. Die vorhandenen Tests haben diese sechs Fehler also nicht gefunden.

### Nachprüfung und Korrektur durch Claude

Stand der Nachprüfung (leichte Prüfung lokal, keine Messung): **1 reproduziert, 2 bis 6 am Code bestätigt, 2, 4, 5 und 6 zusätzlich mit einem Test, der am alten Code rot ist.** Keine dieser Korrekturen hat ein Go für einen Messlauf. Regeln und Vorabfestlegungen stehen in `CLAUDE.md` und in den Docs.

| # | Stufe | Befund | Prüfung | Korrektur |
|---|---|---|---|---|
| 1 | P1 | Superko verbietet einen legalen sechsten Zug. B16, Q5, E18, M5, N19, S7 auf leerem Brett ohne Schlag: `computeZobrist` ergibt nach S7 den Hash 0 wie das leere Brett, Browser und GTP-Adapter lehnen S7 ab. Ursache nicht Zufall: Die Schlüssel kommen aus einem xorshift mit vorzeichenbehaftetem Shift (`s ^= s >> 17`), sind damit lineare Bilder eines 32-Bit-Zustands und haben kurze XOR-Beziehungen. | reproduziert (Hash 0 nach dem sechsten Stein) | **Gruppe 2, behoben** (`docs/korrektur-gruppe2-vorabfestlegung.md` §2 und §8): Bei einem Hash-Treffer entscheidet die Brettbelegung (`Stellungsgeschichte`), fest an; die Schlüsseltabelle bleibt |
| 2 | P1 | `--fortsetzen` kann verschiedene A/B-Konfigurationen in einen Rohdump mischen: `params_hash` nimmt nur die Parameter bei Zug 0 (`cfgAt(cfg, 0)`). `musterGewicht@80=0` und `@80=200` ergaben dieselbe Kennung. | Code gelesen; mit dem alten Harness dieselbe Kennung für ohne Umschaltzug, `@3=0` und `@5=200` | **Gruppe 1**: Die Kennung enthält die Umschaltzüge beider Arme, aber nur wenn es welche gibt, damit sie ohne Umschaltzug Zeichen für Zeichen die frühere bleibt; `--fortsetzen` lehnt den Wechsel ab (Test) |
| 3 | P2 | Nach einem Pass bekommt das Endspiel-Netz einen falschen Gegnerzug: `state.lastMove` bleibt beim Pass auf dem eigenen letzten Stein, die Netzeingabe markiert ihn als Zug des Gegners (Trainingsdaten: nach Pass leer). Dieselbe Semantik gilt im Harness (index.html:1750) und in `gtp-ki.js` (`last` bleibt beim Pass). | Code gelesen; von Hazeberry in Chromium bestätigt (Ebene 11 R5, Ebene 12 leer) | **Gruppe 2, behoben** (§3 und §8): Ebene 11 und 12 aus der Zugfolge (`extra.zugKontext`) wie in den Lehrdaten, Schalter `netzZugKontext` Standard 1, 0 bitgleich; Wirkung auf die Spielstärke gemessen, siehe §2 (netzZugKontext-Messung) |
| 4 | P2 | Der A/B-Harness zählt einen Gleichstand als Sieg für Weiß (`score.b > score.w ? 1 : 2`), auch bei `winner0` und damit in der Komi-0-Kontrolle jedes Laufs mit Standardkomi. | mit dem alten Harness reproduziert (Komi 0, zwei Züge: B 1 : W 1,0 als Sieg für Weiß) | **Gruppe 1**: Gleichstand ist ein eigenes Ergebnis (`gleich`, Siegerfarbe `G`, eigener Zähler, kein Reward im Netztraining); bei Komi 7,5 ändert sich nur die Komi-0-Kontrolle |
| 5 | P2 | Ein Farbwechsel während der KI-Rechnung lässt „Rückgängig“ gesperrt: Im Zweig `currentPlayer !== aiColor` von `applyAIResult` fehlte `updateUndoButton()`. | im Browser-Test am alten `index.html` rot | **Gruppe 1**: Der Aufruf steht jetzt dort (nur Schwer; der Test rief `applyAIResult` direkt auf). **Gruppe 3** (`docs/korrektur-gruppe3-vorabfestlegung.md`): Auf Leicht und Mittel kehrte der Timer vorher zurück, ohne `updateUndoButton()` (Hazeberry, Chromium, an `3697b2a`); jetzt behoben, Test über den echten Weg |
| 6 | P2 | Ein abgelehnter GTP-Befehl `set_free_handicap D4 I4` verändert das Brett: Die Schleife setzt D4, bevor I4 den Fehler wirft. | am alten Adapter rot (Test) | **Gruppe 1**: Die ganze Liste wird geprüft (Koordinate, `pass`, besetzt, doppelt), danach gesetzt |
| 7 | P2 | (Nachprüfung an `3697b2a`) `set_free_handicap D4 Q4.5` meldet Erfolg, `list_stones black` zeigt nur D4, der Adapter zählt zwei Vorgabesteine: `vonGtp` nahm jede Zahl zwischen 1 und 19 an. | von Hand nachgestellt; dazu `Q04` als Q4 angenommen | **Gruppe 3**: Koordinaten streng nach GTP (`^[A-HJ-T]([1-9]\|1[0-9])$`), `Q04` abgelehnt (Hazeberry) |

Gruppe 1 (2, 4, 5, 6) lässt die Engine-Blöcke unverändert (`shared-go-logic 54dfef2d…`, `worker-ai 3523535b…`, `policy-net 14cb39a1…`); geprüft vor und nach der Änderung. Tests: `tests/korrektur-gruppe1.js`, `tests/browser-undo-farbwechsel.js`. Gruppe 2 (1, 3) ist nach der Vorabfestlegung `docs/korrektur-gruppe2-vorabfestlegung.md` umgesetzt (Tests: `tests/korrektur-gruppe2.js`, `tests/browser-korrektur-gruppe2.js`). Beide ändern die Engine-Blöcke; die Berichtstests der Messwerkzeuge prüfen deshalb jetzt an der `index.html` ihres Messstands (§5), und die Eval-Berichte verlangen den Commit jedes Teillaufs. Der Messcommit `98aa1ad` auf `claude/skalierung-stand` bleibt unberührt. Die elf Auswertungsskripte, die Partien mit einer Hash-Menge nachspielen, behalten den alten Weg (nur Hash): `auswertung/annaeherung.js`, `bughunt-20261116/pruefung.js`, `diagnose/prior-reproduktion.js`, `diagnose/prior-seeds.js`, `diagnose/wurzel-replay.js`, `endspiel/pass-stellungen.js`, `endspiel/passregel-fortsetzung.js`, `kritisch-rang.js`, `lerner-daten.js`, `weiterspielen.js`, `zugwahl-grund.js`. Archivrechnung zu Befund 1 (Hazeberry, 02.12.2026, Daten und Skripte in #410): K3-Präfixe, Züge 1–100: 0 fälschlich ausgeschlossene legale Kandidaten in 123.000 Stellungen; Endspiel-Muster, 230 nachspielbare Partien: 2 in 54.604 (Weiß O9, Partie 6, Zug 145; Weiß J11, Partie 98, Zug 197), gespielt wurde dort jeweils ein anderer Zug. Einzelheiten in `docs/korrektur-gruppe2-vorabfestlegung.md` §8. Gruppe 3 (`docs/korrektur-gruppe3-vorabfestlegung.md`): Befund 5 auf Leicht und Mittel, Befund 7 (GTP-Koordinaten).

## 1. Zwei Repos, ein Ursprung

- `Hazeberry/codex` ist laut der dortigen `HANDOFF.md` ein Import dieses Repos mit Historie (übernommen aus Commit `818ba2a54763a9977b802f48b74b9f41aaee868b`, dort PR #1).
  Dieselbe Datei nennt `Hazeberry/codex` als „Ziel der weiteren Arbeit“ (Stand der Datei: `17117ae`, gelesen am 07.11.2026). Hier liefen danach die Passregel-Arbeit (PR #275 bis #285) und die Bughunt-Wiederholung (PR #286).
- Beide Repos haben sich seitdem unterschieden. Gemessener Stand: `gtp-ki.js` ist byteidentisch; `index.html` weicht in 150 Zeilen ab, nur im Engine-Bereich
  (codex `17117ae` gegen dieses Repo `f360445`, siehe `docs/bughunt-wiederholung.md` §2). Was dort an Code oder Messungen entstanden ist, gilt hier **nicht automatisch**.
- **Stand von codex, gelesen am 11.12.2026:** `main` steht bei `d465996` (28.11.2026, Merge von codex #23); daneben gibt es nur den Branch `claude/pwa-einzelpartie`. Seit dem 28.11.2026 ist dort nichts dazugekommen; die Arbeit seitdem (#442 bis #496) lief in diesem Repo. Die Aussage „Ziel der weiteren Arbeit: `Hazeberry/codex`“ in der dortigen `HANDOFF.md` ist älter (07.11.2026).
- **Maßgeblich ist jeweils die Datei im Repo, in dem das Thema liegt** (§2). Dort steht der Stand; hier steht nur der Hinweis.

## 2. Wo was steht (Verweise, keine Kopien)

| Thema | Repo | Fundstelle |
|---|---|---|
| Prior-Anhebung ohne Orakel (Auswahl über `quickEval`, Arme A, H, R): H/R-Hauptlauf **abgeschlossen** am 28.11.2026 (Containerlauf am codex-Stand `0ab23b9`) | codex | `HANDOFF.md`, `docs/prior-anhebung-ohne-orakel.md` §14, `docs/daten/prior-anhebung-ohne-orakel/hr-container-20261128/` |
| Unabhängige Prüfung der Q-Aufgaberegel (Entwurf, Aufbau 27.11.2026) | codex | `docs/q-aufgabe-validierung.md` |
| Engine-Vergleich codex `0ab23b9` gegen dieses Repo (GLEICH bei Standardwerten): Messung vom 28.11.2026 | dieses Repo | `docs/engine-vergleich-codex.md`, `docs/daten/engine-vergleich-codex-20261128/` |
| Diagnose Laufzeit und GNU-Go-Absturz | codex | `HANDOFF.md`, `docs/diagnose-laufzeit-absturz.md` |
| Einzelfall-Diagnosen: Aufgabe nach Zug 113, `deathTransfer`, Gefangenenwert und Rollouts, Gefangenendeckel-Fortsetzungen | codex | `HANDOFF.md`; `docs/untersuchung-aufgabe-113.md`, `docs/death-transfer-diagnose.md`, `docs/gefangene-rollout-aufgabe.md`, `docs/gefangenendeckel-fortsetzungen.md` |
| Bughunts: neun Prüfaufträge (UI, TRAIN, NET, GTP) und deren Verifikation (PR #20) | codex | `HANDOFF.md`; `docs/bughunt-verifikation.md`, `docs/bughunt-browser.md` auf dem Branch `claude/bughunt-verifikation` (Merge-Stand von PR #20 nicht geprüft) |
| **Wiederholung** der Bughunt-Prüfung (Ausführung durch Claude, Rohdaten und Screenshots) | dieses Repo | `docs/bughunt-wiederholung.md`, `docs/daten/bughunt-wiederholung/lauf1/` |
| Bug Hunt 16.11.2026: Dashboard, Worker, Kopierknöpfe, Fenstergröße (im Browser reproduziert; seitdem mit eigenen Vorabfestlegungen korrigiert, siehe §4) | dieses Repo | `docs/bughunt-20261116.md`, `auswertung/bughunt-20261116/`, `docs/daten/bughunt-20261116/` |
| Diagnosezustand 08.11.2026: Zählabweichung (15 Einheiten), Vorschau gegen GNU-Go-Tot-Liste, `browser.cjs` gegen die eigene `index.html`, GTP-1/GTP-3 (gelesen) | dieses Repo | `docs/zaehlung-mechanismus.md`, `docs/daten/zaehlung-mechanismus/`, `auswertung/zaehlung-mechanismus/` |
| Diagonalprüfung bei Ein-Punkt-Augen (Schalter `diagonalAugeEnde`, Standard aus): Vorabfestlegung, Werkzeug, Stufe 1 (Betroffenheit), Stufe 2 (Übereinstimmung mit GNU Go), Stufe 3 (Beurteilung) nach zwei Proben beendet, Schalter bleibt aus; Fortsetzung nur für die Schlusszählung mit eigenem Schalter `diagonalAugeSchluss` (Stand 14.11.2026) | dieses Repo | `docs/diagonalpruefung-vorabfestlegung.md` (§13 AP1/AP2, §14 AP3, §15 Stufe 1, §17.6 Stufe 2, §18 Stufe 3, §18.11 Abschluss), `docs/diagonal-schluss-vorabfestlegung.md`, `auswertung/endspiel/diagonal-pruefung*.js`, `.github/workflows/diagonal-pruefung*.yml`, Rohdaten `docs/daten/diagonal-pruefung/` |
| Messung `netzZugKontext` (Befund 3): Archivrechnung, Spielmessung Lauf 1 gegen GNU Go und Fuego, Archivprüfung der Ergebnisfelder | dieses Repo | `docs/netz-zugkontext-messung-vorabfestlegung.md` (Nachträge 1 bis 5), `auswertung/netz-zugkontext/`, `.github/workflows/netz-zugkontext.yml`, Rohdaten `docs/daten/netz-zugkontext/` |
| Musteranker nach Gegnerpass (Schalter `musterAnkerPass`, Standard 0): Stufe 1 (statischer Vergleich), Stufe 2 (Spielmessung, Lauf 1) | dieses Repo | `docs/muster-anker-pass-vorabfestlegung.md` (Nachträge), `auswertung/muster-anker-pass.js`, `auswertung/muster-anker-stufe2.js`, `.github/workflows/muster-anker-stufe1.yml`, `.github/workflows/muster-anker-stufe2.yml`, Rohdaten `docs/daten/muster-anker-pass/` |
| Zählung an den 16 Stellungen mit Zählabweichung: Punktklassen, Regelurteil (mit Fuego), Nachrechnung, KataGo als dritte Engine mit Diagnose der Doppelläufe (06. bis 08.12.2026) | dieses Repo | `docs/zaehlung-punkte-vorabfestlegung.md`, `docs/zaehlung-regelurteil-vorabfestlegung.md`, `docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md`, `docs/zaehlung-katago-vorabfestlegung.md`, `docs/zaehlung-katago-diagnose-vorabfestlegung.md`; Rohdaten `docs/daten/zaehlung-punkte/`, `zaehlung-regelurteil/`, `zaehlung-regelurteil-nachrechnung/`, `zaehlung-katago/`; Zusammenfassung in `DOKU.md` |
| Zählvorschau und Todeserkennung: Einstufung toter Steine gegen Engine-Urteile, Untersuchung der Einstufungen, Ausweitung der Auswahl (mit Fuego-Ergänzung), Zugrecht-Sensitivität der Statusurteile, Kettenwirkung einer Umstufung (08. bis 10.12.2026) | dieses Repo | `docs/zaehlvorschau-todeserkennung-vorabfestlegung.md`, `docs/todeserkennung-untersuchung-vorabfestlegung.md`, `docs/todeserkennung-ausweitung-vorabfestlegung.md`, `docs/zugrecht-sensitivitaet-vorabfestlegung.md`, `docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md`; Rohdaten unter den gleichnamigen Ordnern in `docs/daten/` |
| Komi und strukturelle Aufgabe (Messung, 10.12.2026) und Schalter `resignKomi` (11.12.2026, Standard 0; **seit dem 22.12.2026 Standard 1**, #565, #568, #569); Anlass ist der Befund in PR #489 (gemergt am 22.12.2026, mit Regressionstest) | dieses Repo | `docs/komi-aufgabe-vorabfestlegung.md`, `docs/komi-aufgabe-schalter-vorabfestlegung.md` (§12 Regressionstest), `docs/resign-komi-aktivierung-vorabfestlegung.md` (§12 Umsetzung), `tests/resign-komi.js`, `tests/benson-komi.js`, `tests/browser-resign-komi.js`, Rohdaten `docs/daten/komi-aufgabe/`, Reproduktion `docs/daten/benson-komi/` |
| Endspiel-Nachbewertung der 16 Wurzelkinder auf „Schwer“ (offline, nur Rangfolge): Vorabfestlegung, Umsetzung, Zeitprobe und Prüfsatz-Lauf, **abgeschlossen** (11. bis 14.12.2026; Ergebnis in §14 des Docs, keine Folge für das Spiel). Gleiche Grundlage wie die Prior-Anhebung ohne Orakel in codex (`kandidaten-orakel-vierarm.md` §14), andere Regel und andere Frage: dort Spielmessung einer Anhebung, hier Umordnung ohne Eingriff ins Spiel | dieses Repo | `docs/endspiel-nachbewertung-vorabfestlegung.md` (§13 Zeitprobe, §14 Ergebnis), `auswertung/endspiel-nachbewertung/`, `.github/workflows/endspiel-nachbewertung.yml`, Rohdaten `docs/daten/endspiel-nachbewertung/` |
| Rückschläge (Snapback) im Rollout und Zugwahl auf „Schwer“: Containerdiagnose an fünf konstruierten Stellungen (14.12.2026, #500); daraus kein Einbau ins Spiel, Häufigkeit in Partien und Spielstärke offen | dieses Repo | `docs/rollout-snapback.md`, Skripte und Rohdaten `docs/daten/rollout-snapback/` |
| Zufall in der Suche: Kandidatenauswahl und Startgewichte auf „Schwer“, explorative Containerdiagnose an 80 Archivstellungen (14.12.2026, #502); Wirkung auf die Zugwahl nicht von allgemeiner Unruhe getrennt, Spielstärke offen | dieses Repo | `docs/zufall-startgewichte.md`, Skripte und Rohdaten `docs/daten/zufall-startgewichte/` |
| Endspiel-Netz und Brettsymmetrie: Hängt die Spitze der Wurzel von der Ausrichtung des Bretts ab? Vorabfestlegung, Umsetzung, Lauf und Rohdaten (14.12.2026, #503 bis #506); **abgeschlossen**, Ergebnis in §11 des Docs, keine Folge für das Spiel | dieses Repo | `docs/netz-symmetrie-vorabfestlegung.md`, `auswertung/netz-symmetrie/`, `.github/workflows/netz-symmetrie.yml`, Bericht und Rohdaten `docs/daten/netz-symmetrie/` |
| KataGo, Stufe A: Rückgang des Vorsprungs zwischen Halbzug 100 und 200, mit KataGo statt GNU Go bewertet (15.12.2026, #509 bis #511) | dieses Repo | `docs/katago-gebiet-vorabfestlegung.md` (§10 Ergebnis), `.github/workflows/katago-gebiet.yml`, Rohdaten `docs/daten/katago-gebiet/` |
| KataGo, Stufe B: Welche KI-Züge bewertet KataGo günstiger, und fehlt sein Vorschlag unter den Wurzelkindern? (15.12.2026, #512 bis #514) | dieses Repo | `docs/katago-zugdiagnose-vorabfestlegung.md` (§9 Ergebnis), `auswertung/katago-zugdiagnose/`, `.github/workflows/katago-zugdiagnose.yml`, Rohdaten `docs/daten/katago-zugdiagnose/` |
| KataGo, Stufe C: Wie weit hinter Rang 16 liegen KataGos Vorschläge? (15. und 16.12.2026, #515 bis #517) | dieses Repo | `docs/katago-rangdiagnose-vorabfestlegung.md` (§10 Ergebnis), `auswertung/katago-rangdiagnose/`, `.github/workflows/katago-rangdiagnose.yml`, Ergebnis `docs/daten/katago-rangdiagnose/` |
| KataGo, Stufe D: Zerlegung der Zugbewertung ab Rang 33 (#519 bis #521) | dieses Repo | `docs/katago-zugzerlegung-vorabfestlegung.md` (§10 Ergebnis von Lauf 1), `auswertung/katago-zugzerlegung/`, Rohdaten `docs/daten/katago-zugzerlegung/` |
| KataGo, Stufe E: Bleibt der Gebietsvorteil nach einer Antwort erhalten? (#522 bis #525) | dieses Repo | `docs/katago-bouzy-vorabfestlegung.md` (§11 Zeitprobe, §12 Ergebnis), `auswertung/katago-bouzy/`, Rohdaten `docs/daten/katago-bouzy/` |
| KataGo, Stufe F: explorative Auswertung zur Gebietssicherung (#526) | dieses Repo | `docs/katago-gebietssicherung.md`, `auswertung/katago-gebietssicherung/`, Daten `docs/daten/katago-gebietssicherung/` |
| KataGo, Stufe G: Gruppenstärke (#527 bis #530) | dieses Repo | `docs/katago-gruppenstaerke-vorabfestlegung.md` (§11 erster Lauf ungültig, §12 Ergebnis), `auswertung/katago-gruppenstaerke/`, `.github/workflows/katago-gruppenstaerke.yml`, Rohdaten `docs/daten/katago-gruppenstaerke/` |
| `netzTopSchutz`: Schutz der Netz-Spitze unter den Wurzelkindern (#531 bis #535); **seit #535 Standard 1** | dieses Repo | `docs/netz-top-schutz-vorabfestlegung.md` (Nachträge 1 bis 4), `auswertung/netz-top-schutz/`, `.github/workflows/netz-top-schutz.yml`, Rohdaten `docs/daten/netz-top-schutz/` |
| Rückgängig setzt die Aufgabeserien zurück (`_hopelessStreak`, `_allDeadStreak`; #537, #538) | dieses Repo | `docs/undo-aufgabeserie-vorabfestlegung.md`, `tests/browser-undo-aufgabe.js` |
| Aufgabe nach Q: Hätte der Aufgebende noch gewonnen? Alle 622 Q-Aufgaben auf `ec417085` fortgesetzt (#536, #539 bis #542) | dieses Repo | `docs/aufgabe-q-vorabfestlegung.md` (Nachträge 2 bis 4), `auswertung/aufgabe-q/`, `.github/workflows/aufgabe-q.yml`, Rohdaten `docs/daten/aufgabe-q/` |
| Ursache der Fehlaufgaben nach Q: KataGo an der Aufgabestellung (F1) und Gegenrechnung der Bewertungsterme (F2) (#543, #544, #546, #547; Nachtrag 5 mit dem Hauptlauf in #550) | dieses Repo | `docs/aufgabe-q-ursache-vorabfestlegung.md` (Nachträge 1 bis 5), `auswertung/aufgabe-q-ursache/`, `.github/workflows/aufgabe-q-ursache.yml`, Rohdaten `docs/daten/aufgabe-q-ursache/` |
| Aufgabebremse: Verhindert die Zählvorschau Fehlaufgaben nach Q, und besser als bloßes Abwarten? Archivrechnung ohne neue Partien, explorativ (#571 bis #573; Lauf 1 am 23.12.2026 gültig; keine Folge für das Spiel) | dieses Repo | `docs/aufgabebremse-vorabfestlegung.md` (Nachtrag 2 Ergebnis), `auswertung/aufgabebremse/`, `.github/workflows/aufgabebremse.yml`, Rohdaten `docs/daten/aufgabebremse/` |
| Rohfläche als Aufgabebremse: Messung an 3 500 neuen Partien auf `67744ad1` (#574 bis #576; Hauptlauf am 23.12.2026 gültig: kein belegter Vorteil gegenüber Abwarten, keine Folge für das Spiel); Archivrechnung an denselben Partien: Paartabelle Zählvorschau B(0) gegen Abwarten W(11) (#581, #582; am 24.12.2026 gültig, nachträglich und beschreibend) | dieses Repo | `docs/aufgabe-rohflaeche-vorabfestlegung.md` (Nachtrag 2 Ergebnis, Nachträge 3 und 4 Paartabelle), `auswertung/aufgabe-rohflaeche/`, `.github/workflows/aufgabe-rohflaeche.yml`, `.github/workflows/aufgabe-rohflaeche-paare.yml`, Rohdaten `docs/daten/aufgabe-rohflaeche/` und `docs/daten/aufgabe-rohflaeche-paare/` |
| `resignVorschau`: Aufgabe nach der Q-Serie nur, wenn die KI nach der Zählvorschau mit Komi hinten liegt (B(0) als Schalter, #583, #584); **Standard 0** | dieses Repo | `docs/resign-vorschau-vorabfestlegung.md` (Nachtrag 1 Umsetzung), `tests/resign-vorschau.js`, `tests/browser-resign-vorschau.js` |
| Messlatte für die Stellungsbewertung: Vergleich von Bewertern an festen Stellungen in drei Teilen (A Lage auf dem Brett, B Zugpaare, C Rollout-Endstellungen) (#587, #589 bis #593; alle drei Läufe am 24.12.2026 gültig: kein Kandidat erfüllte sämtliche Anforderungen für einen Einsatzort, keine Folge für das Spiel) | dieses Repo | `docs/bewertung-messlatte-vorabfestlegung.md` (Nachtrag 2 Werkzeug, 3 Auswahl, 4 und 5 Ergebnisse), `auswertung/bewertung-messlatte/`, `.github/workflows/bewertung-messlatte.yml`, Rohdaten `docs/daten/bewertung-messlatte/` |
| Zugpaar-Diagnose: Warum ordnet der heutige Bewerter Zugpaare kaum besser als geraten? 21 Aussagen an den Prüfstellungen der Messlatte, explorativ (#595 bis #597; Lauf 1 am 25.12.2026 gültig: Hauptfrage 5a offen, keine Folge für das Spiel) | dieses Repo | `docs/zugpaare-diagnose-vorabfestlegung.md` (§5 Lesarten, §11 und §12 Werkzeug, §13 Ergebnis), `auswertung/zugpaare/`, `.github/workflows/zugpaare.yml`, `tests/zugpaare.js`, `tests/zugpaare-gegenproben.js`, Rohdaten `docs/daten/zugpaare/` |
| Eigene Freiheiten: Benachteiligt ihre Zählung späte Verbindungszüge? (#600 bis #602; Vorzählung am 25.12.2026 gültig: Anlass und Umfang der Messung bleiben, keine Bestätigung, keine Folge für das Spiel; Werkzeug der Messung in #603, noch nicht gemergt) | dieses Repo | `docs/eigene-freiheiten-vorabfestlegung.md` (§14 Werkzeug der Vorzählung, §15 Ergebnis, §16 nur auf dem Branch von #603), `auswertung/eigene-freiheiten/`, Rohdaten `docs/daten/eigene-freiheiten/` |
| Ergebnisbranch einer Wiederholung trägt die Versuchsnummer (`-versuchN`; #548 für `aufgabe-q-ursache.yml`, #549 für 45 weitere Workflows) | dieses Repo | die Workflows unter `.github/workflows/`, Schritt „Ergebnisbranch“ |
| Bug Hunt 19.12.2026: Werkzeug der Ursachen-Untersuchung, Workflow-Korrekturen und `index.html`; **alle sieben Befunde behoben** (A-1 #552, A-2 #553, A-3 #556, A-4 #557, B-1 #555, B-2 #559, B-3 #561; Abschluss #560) | dieses Repo | `docs/bughunt-20261219.md` (§2 Stand je Befund), `docs/korrektur-b1-vorabfestlegung.md`, `docs/korrektur-b2-vorabfestlegung.md` |
| GTP-Adapter `gtp-ki.js`: beendet sich erst nach vollständigem Schreiben und meldet Schreibfehler mit Exit 1 (#564); das Komi überlebt `clear_board` (#566) | dieses Repo | `docs/korrektur-gtp-vorabfestlegung.md` (§12 Komi), `tests/pwa.js` (T-G3, T-G6 bis T-G8) |
| CI und Lizenztest: GNU-Go-Job mit voller Historie, kein übersprungener Schiedsrichter-Test mehr (#562); Lizenztest auch für `.cjs` und `.mjs` (#563); Zeitlimit des Node-Jobs 20 Minuten (#567); Exit 0 allein gilt nicht mehr als bestanden, zwei blinde Suiten behoben (#599) | dieses Repo | `.github/workflows/tests.yml`, `tests/testlauf.js`, `tests/lizenz.js` |
| Fehlerdokumentation: Fehler mit Auswirkung und Korrektur oder Stand, ohne Zuschreibung an Personen oder Modelle (#545, ergänzt mit #557 und #580; Stand: Nr. 1 bis 58, davon Nr. 53 offen; gepflegt von Hazeberry) | dieses Repo | `PEBBLE_KICK.md` |
| Passregel: Versuch, Vergleich (Stufen A bis C), Zähldiagnose, Vorsprung-Untersuchung | dieses Repo | `docs/passregel-versuch.md`, `docs/passregel-vergleich.md` (§13 bis §15), `docs/passregel-zaehldiagnose.md`, `docs/passregel-vorsprung.md` (§9) |
| Stärkemessungen, Komponenten, Skalierung, Fuego, PWA-Vergleich, Kandidaten-Orakel (älterer Stand) | dieses Repo (in codex als übernommene Historie) | `docs/skalierung.md`, `docs/komponenten.md`, `docs/fuego.md`, `docs/pwa-vergleich.md`, `docs/kandidaten-orakel.md`, `docs/kandidaten-orakel-vierarm.md` |

## 3. Stand der Passregel in diesem Repo (Orientierung; maßgeblich sind die Docs)

Die Regel `passNachGegnerpass` bleibt **ausgeschaltet** (Standard 0), `index.html` ist dafür nicht geändert. Aus keinem Ergebnis folgt eine Aktivierung.

- Stufe A (Lauf 42302248358) abgeschlossen; Probe 1 (Lauf 42302924212) **ungültig**; Zähldiagnose (Lauf 42317041690); Probe 2 (Lauf 42324497564) laut Auswertung gültig.
- Stufe C (Lauf 42331033107) laut Auswertung gültig: verlorene Siege durch sofortiges Passen L = A = K = 0, obere Grenze des 95-%-Intervalls 0,66 % (Fläche) und 0,71 % (Territory); der vorab festgelegte
  Wortlaut „höchstens 2 %“ gilt unter den Modellannahmen. Zahlen und Grenzen: `docs/passregel-vergleich.md` §15. Die Reihenfolge Festlegung vor Merge ist dort vermerkt.
- Vorsprung-Untersuchung (Lauf 42340940626) gültig: Die Zerlegung weist Gruppen aus, die GNU Gos Tot-Liste als tot führt und die Zählvorschau nicht entfernt. **Ursache und Richtigkeit der Tot-Bewertung sind offen**
  (`docs/passregel-vorsprung.md` §9).
- Die Rohdaten der Stufe C sind als unverändertes Artefakt-ZIP mit Manifest und Prüfsummen unter [`docs/daten/passregel-vergleich/stufe-c-42331033107/`](docs/daten/passregel-vergleich/stufe-c-42331033107/README.md) gesichert (siehe `docs/passregel-vergleich.md` §16). Das ursprüngliche Actions-Artefakt läuft am 05.02.2027 ab; die Git-Kopie unterliegt dieser Frist nicht.

- Auch die Artefakte [Vorsprung-Untersuchung](docs/daten/passregel-vorsprung/lauf-42340940626/README.md) und [Probe 2](docs/daten/passregel-vergleich/probe-2-42324497564/README.md) sind als unveränderte ZIPs mit Manifest und Prüfsummen gesichert (`docs/passregel-vergleich.md` §17).

## 4. Offene Punkte (alle ohne Go)

Stand der Diagnose: `docs/zaehlung-mechanismus.md` (lokal, nur lesend; keine Spieländerung, kein Actions-Lauf).

- Zählabweichung bei 15 Einheiten (`docs/passregel-vergleich.md` §15): **seit dem 06.12.2026 untersucht** (Punktklassen je Stellung, danach Regelurteil, Nachrechnung und KataGo; Zeile „Zählung an den 16 Stellungen“ in §2). Was davon offen bleibt, steht dort und in `DOKU.md`; dieser Absatz galt nur bis dahin.
- Warum die Vorschau von GNU Go als tot geführte Gruppen behält: als Diagnose beschrieben (§6: Verbände, zwei Augen, Ein-Punkt-Augen ohne Diagonalprüfung in `toteSteineAmEnde`). Die Gegenprobe mit Diagonalprüfung ist ein **nachträglicher Diagnosebefund**, keine Verbesserungsmessung;
  46 „nur App tot“-Steine in V sind ungeprüft. Ob GNU Gos Tot-Bewertung richtig ist, war hier offen; die Arbeit dazu ist seit dem 06.12.2026 weitergegangen (Regelurteil, KataGo, Todeserkennung; §2). Den aktuellen Stand nennen diese Docs, nicht dieser Absatz.
- Einzelanalysen der Gegenproben (`docs/zaehlung-mechanismus.md` §12): Diagonalauge je Stellung: keine neu entstandenen Abweichungen in den 563 Stellungen (Steine), vier V-Restfälle; Freiheitsverband je V-Stellung: kein ausreichender Hinweis auf einen tragfähigen Hebel für die großen Restfälle. **Diagonalprüfung (Stand 15.11.2026):** Stufe 1 und 2 gelaufen und gültig, Stufe 3 für beide Zählungen nach zwei Proben beendet, `diagonalAugeEnde` bleibt aus (`docs/diagonalpruefung-vorabfestlegung.md` §15, §17.6, §18.11). Fortsetzung nur für die Schlusszählung: eigener Schalter `diagonalAugeSchluss` (Standard aus), S-Paket mit 23 geprüften und 16 Kontrollketten, Bedingungen für einen Standardwechsel (`docs/diagonal-schluss-vorabfestlegung.md`). PR #321 gemergt; das S-Paket ist gebaut, die Beurteilung (GLM 5.3) ist ohne vollständigen Bogen abgebrochen, **kein Urteil**, beide Schalter bleiben aus (`docs/diagonal-schluss-vorabfestlegung.md` §8). Eine Wiederaufnahme braucht eine eigene Festlegung und ein eigenes Go. Die 15 Zählabweichungen bleiben ein getrenntes Vorhaben.
- Abweichende Gruppenzahlen (hier 71 und 10 Ketten, `docs/passregel-vorsprung.md` §9: 76 und 8 Gruppen): **nicht abgeglichen** (§6.7).
- `browser.cjs --html index.html` gegen die `index.html` dieses Repos: **gelaufen**, alle sieben Fälle reproduziert (§4 des Docs; nur Chromium 153).
- **GTP-1 bis GTP-3 sind seit dem 23.11.2026 behoben** (`docs/korrektur-gtp-vorabfestlegung.md` §11): `play` prüft jetzt selbst Ko, positionelle Wiederholung und Selbstmord, `genmove` reicht `extra` weiter, Befehlsnummern kommen zurück.
  **Präzisierung, die §10.5 dort ausdrücklich für diesen Abschnitt verlangt:** Der frühere Satz „eingehende `play`-Züge sind durch GNU Go vorgeschaltet geschützt“ galt nur **gegen Selbstmord und einfaches Ko**, nicht gegen positionelle Wiederholung. GNU Go 3.8 nimmt die Wiederholung nach zwei Pässen mit `=` an, auch ohne `--chinese-rules` (gemessen in Actions, Lauf 45176376828, Paket `3.8-11build2`; `docs/gnugo-superko-vorabfestlegung.md` §8). Der Schutz war also teilweise, nicht vollständig.
  **Seit #448 (06.12.2026)** prüft ein Test die vom Adapter mit `genmove` erzeugten Züge an 13 festgelegten Ausgangsstellungen auf Legalität (`tests/gtp-genmove-legal.js`, `DOKU.md`). **Offen bleibt**, ob der Adapter bei der Zugwahl alle legalen Kandidaten berücksichtigt, und „PWA-Läufe nicht betroffen“ ist nicht gesichert.
- Korrekturen der Bughunt-Befunde: eigene Vorabfestlegung und Go. **Maßgeblich für den Stand ist `docs/bughunt-20261116.md` §3**, dort steht je Befund, ob und seit wann er behoben ist. Zur Orientierung: UI-1 bis UI-3, H-1, NET-1, TRAIN-1, TRAIN-2, DASH-1 und GTP-1 bis GTP-3 sind seit November 2026 behoben. D-1, W-1, K-1, K-2, L-1 und R-1 wurden beim Bug Hunt vom 19.12.2026 im Code als behoben gesehen (`docs/bughunt-20261219.md` §3).

- **Stand 28.12.2026 (`main` bei `ab767bc4`):** #545 und #550 sind gemergt (19. und 21.12.2026), die sieben Befunde
  des Bug Hunts vom 19.12.2026 sind behoben (§2). Offen und ohne Go:
  - **Fehlaufgaben nach Q:** 91 der 622 untersuchten Q-Aufgaben hätte der Aufgebende nach GNU Go noch gewonnen
    (`docs/aufgabe-q-vorabfestlegung.md`, Nachtrag 4), auf dem neueren Stand `67744ad1` waren es 251 von 2 137
    (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 2). Im normalen Spiel ist daran nichts geändert: `resignKomi` wirkt nur, wenn alle
    legalen Züge todgeboren sind, nicht auf die Aufgabe nach Q; `resignVorschau` setzt dort an, steht aber auf 0.
  - **Ursache der Fehlaufgaben:** Ein Kandidat für die Korrektur eines einzelnen Bewertungsterms ergab sich nicht (Nachtrag 5). Die
    Neuentscheidung mit Schalter je Term ist zurückgestellt (`docs/aufgabe-q-ursache-vorabfestlegung.md` §10 Nr. 3).
  - **Qualität der Bewertung:** Die Messlatte ist gerechnet, keiner der drei Kandidaten erfüllte sämtliche Anforderungen für einen Einsatzort
    (`docs/bewertung-messlatte-vorabfestlegung.md`, Nachträge 4 und 5). Dass ein besserer Bewerter Fehlaufgaben senkt und stärker spielt, bleibt eine
    Hypothese (§1), weder belegt noch widerlegt. Nachträglich beobachtet und ohne Urteil: Der heutige Bewerter ordnet Zugpaare nur in 50,5 % (B) und 52,6 %
    (C3) richtig, das Startgewicht in 62,3 %. Die Zugpaar-Diagnose dazu ist gerechnet, eine Ursache steht damit nicht fest. Offen ist, ob ein Zug besser wird, wenn die
    Suche vom Favoriten abweicht (48,5 % [43,0; 54,2]; `docs/zugpaare-diagnose-vorabfestlegung.md` §13).
    Als nächste Hypothese ist die Zählung der eigenen Freiheiten festgelegt (`docs/eigene-freiheiten-vorabfestlegung.md`), gemessen ist sie nicht.
  - **Aufgabebremse:** gerechnet, das Urteil ist ein explorativer Hinweis (`docs/aufgabebremse-vorabfestlegung.md`, Nachtrag 2). Die Messung
    an neuen Seeds mit der Rohfläche statt der Vorschau ist abgeschlossen: kein belegter Vorteil gegenüber Abwarten, keine Rohflächenbremse
    (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 2). Die Zählvorschau ist als Schalter `resignVorschau` eingebaut, Standard 0;
    der Standard 1 ist offen (`docs/resign-vorschau-vorabfestlegung.md` §9). Ob die KI länger abwarten soll (`resignStreak`), ist eine eigene
    Frage; beides bräuchte je eine eigene Festlegung und ein eigenes Go.
  - **Zehn Befunde vom 25.12.2026:** Hazeberry hat sie an `41e8576d` zusammengestellt, Claude hat sie bestätigt, fünf nachgestellt und fünf nur am Code. Nr. 1 und 5 (blinde
    Testsuiten) sind mit #599 behoben. Die übrigen acht sind offen. Ein eigenes Doc gibt es dazu nicht, deshalb stehen sie hier. Nr. 2 bis 4 und 8 ändern das Spiel und
    brauchen je eine eigene Vorabfestlegung und ein eigenes Go. Die Zeilennummern gelten für `41e8576d` und `ab767bc4`.

    | Nr. | Befund | Stelle | Schwere |
    |---|---|---|---|
    | 2 | Sind zwei Gruppen genau gleich schwach, entscheidet ihre Lage auf dem Brett, welche als tot gilt. Drehen oder Spiegeln kann den Endstand ändern (Seki-Stellung in acht Lagen: 4× Weiß +20,5, 4× Schwarz +7,5; in 10 Testpartien 3 von 1 197 Stellungen betroffen) | `index.html:785` (`toteSteineAmEnde`) | mittel, Häufigkeit offen |
    | 3 | Der Zähler für die Aufgabe zählt Rechnungen statt Züge. Wechsel von Stufe, KI an/aus und Farbe setzen ihn nicht zurück, die KI kann zu früh aufgeben | `index.html:5793`, Knöpfe ab `index.html:7061` | gering |
    | 4 | Der Vorschau-Stein übersteht „Passen“ (Touch, ohne KI). Tippt der nächste Spieler dasselbe Feld an, sitzt sein Stein sofort | `index.html:6004` (`pass`) | gering |
    | 6 | Tippfehler in Parametern werden nicht gemeldet (`--ki mctsfixedsims=4`: Exit 0, im Mittel 5 127 Simulationen statt 4) | `gnugo-duell.js:170`, `ab-harness.js:791` | gering |
    | 7 | Züge unter 50 Simulationen fehlen in der ausgewiesenen Zahl der Simulationen, sie ist dann zu hoch | `gnugo-duell.js:477`, `auswertung/netz-zeit.js:60` | gering |
    | 8 | `nachrichtMs` im Fehlerbericht ist falsch, wenn man während der Rechnung auf Leicht wechselt oder neu startet | `index.html:6248` | Kleinigkeit |
    | 9 | Fehlt im GTP-Strom der Pass des Gegners, darf die schlagende Farbe ihr eigenes Ko nicht füllen (`play b E4` schlägt, dann `play b D4`: „Ko verboten“) | `gtp-ki.js:149` | Kleinigkeit |
    | 10 | In der Tabelle der Tests fehlten 12 Suiten (eine einfache Namenssuche findet auf `ab767bc4` noch 11 ohne Eintrag) | `tests/README.md` | gering |

  - **`netzTopSchutz`:** Der beschreibende Punktverlust gegen GNU Go (`docs/netz-top-schutz-vorabfestlegung.md`, Nachträge 3 und 4)
    bleibt ein offener Befund.
  - **Werkzeug der Rohflächen-Messung:** Meldet GNU Go bei Komi 7,5 den Stand 0, entfällt die vorgesehene Wiederholung (`PEBBLE_KICK.md` Nr. 53,
    `auswertung/aufgabe-rohflaeche/lauf.js`). Das ist nur künstlich nachgestellt, im Hauptlauf fehlte kein Urteil
    (`docs/aufgabe-rohflaeche-vorabfestlegung.md`, Nachtrag 2, „Läufe“).

## 5. Pflege

- Jedes Thema steht in **einem** Repo; das andere verweist nur. Zahlen, Lauf-IDs und SHAs stehen in den Docs der jeweiligen Arbeit, hier nur zur Orientierung.
- Ändert sich in einem Repo ein Verweis (Dateiname, Abschnitt, Repo-Zuordnung), wird dieser Abschnitt hier angepasst; sonst nichts doppelt nachgezogen.
- **Gegenverweis für `Hazeberry/codex`** (dort zu schreiben, nicht hier; Vorschlag): „Die Passregel-Arbeit (Stufen A bis C, Zähldiagnose, Vorsprung-Untersuchung) und die Wiederholung der
  Bughunt-Prüfung stehen in `Hazeberry/Go-html-Game-MoE`, siehe dessen `HANDOFF.md` §2 und §3. Dort nicht doppelt pflegen.“
- Freigaben gelten unverändert nach `CLAUDE.md`: Nur ein ausdrückliches Go startet einen Lauf oder merged einen PR; Docs mit Vorgaben liest Hazeberry vor dem Merge.
