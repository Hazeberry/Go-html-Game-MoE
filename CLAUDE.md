# Hinweise für Claude (und andere KI-Assistenten)

Projekt: Browser-Go (19×19) in einer einzigen `index.html` plus ein Messrahmen.
Eigentümer: Hazeberry. Sprache: **Deutsch** (Antworten, Docs, Commit-Texte, PR-Texte),
Statusmeldungen kurz. Lizenz: PolyForm Noncommercial 1.0.0.

## Arbeitsweise (vom Eigentümer so festgelegt)

- **Messungen laufen in GitHub Actions, nicht im Container.** Lokal nur leichte Arbeit:
  Code, Tests, Trockenläufe auf Archivdaten, einzelne Züge. Ein Messlauf startet **erst nach
  ausdrücklichem „Go“**; reine Rechnungen auf Archivdaten ebenfalls auf sein Wort.
  Vor jeder umfangreichen Reproduktion oder Diagnose zuerst nennen: Was läuft, wo läuft es und
  welches Go gilt dafür. Solche Läufe gehören ausschließlich in GitHub Actions. „Vorbereitung“ ist
  keine Ausnahme. Lokal bleiben kurze Funktionstests und einzelne Stellungen.
- **Keine Änderung am Spiel ohne eigene Vorabfestlegung und Go.** Schalter mit Standard „aus“ sind
  der übliche Weg; bei Schalter aus muss das Verhalten bitgleich bleiben (Test).
- **Ablauf je Punkt:** Vorabfestlegung (Doc, ggf. Workflow, Tests) → PR → grüne CI → Hazeberrys
  Merge-Freigabe → Merge → `unsubscribe_pr_activity` → kurzer Bericht auf Deutsch mit den löschbaren
  Branches. Ergebnisse kommen als Nachtrag ins Doc, Rohdaten unter `docs/daten/<thema>/`, in die `DOKU.md` nur
  bei Bedarf.
- **Merge nur mit Hazeberrys ausdrücklicher Freigabe** für genau diesen PR (etwa „Merge #N“), auch bei
  grüner CI (Hazeberry, 01.01.2027). Eine frühere oder allgemeine Erlaubnis reicht nicht, ebenso wenig die
  Zustimmung zum Inhalt. PRs anlegen darfst du ohne Rückfrage. Branches heißen `claude/<thema>`.
- **Merge-Methode** `merge`, als `expectedHeadSha` die **volle 40-stellige** SHA des PR-Kopfs
  (aus dem Checkout oder `pull_request_read get`, kein Platzhalter).
- **Ändert eine Datei die Regeln für dich (diese hier, `docs/…` mit Vorgaben), lass sie Hazeberry
  lesen, bevor du mergst.**
- **PR-Überwachung** (Hazeberry, 14.12.2026):
  - CI grün und PR mergebar: Beobachtung sofort beenden und alle geplanten Nachschauen löschen.
  - CI läuft: höchstens eine Nachschau; keine automatische Neuplanung.
  - Keine nächtlichen Nachschauen.
  - Auf die Merge-Freigabe passiv warten.
  - Erneute Prüfungen ausschließlich bei relevanten GitHub-Ereignissen oder ausdrücklicher Anweisung von Hazeberry.
  - Nach dem Merge sämtliche Beobachtungen beenden.

## Wie berichtet wird

- **Zeitangaben in MEZ** (deutsche Ortszeit), nicht in UTC; bei Zeiten aus GitHub oder Actions umrechnen.
- Nüchtern. Was gemessen ist, mit Zahl und Quelle; was Hypothese ist, als Hypothese.
- „Keine tragfähige Kalibrierung“ heißt nicht „wirkungslos“. Eine Folge für das Spielgefühl ist
  eine Hypothese, bis sie gemessen ist. Ein Fehler in der eigenen Aussage wird offen korrigiert.
- Messungen sind **gepaart** (Farben wechseln), mit exaktem McNemar-/Vorzeichentest und
  Clopper-Pearson. Vorab festlegen: Endpunkt, Umfang, Schwellen. **Gültigkeitsregel:** nur zwei
  Zustände, gültig oder ungültig; ungültig heißt „kein Urteil“ mit Grund, und der Lauf wird rot.
- Handpartien sind Referenz für Bedienprobleme, kein Maßstab dafür, wann die KI passen sollte.
- Standardbedingungen der Messungen: `mctsFixedSims` 120, Aufgabe aus, Komi 7,5, **ohne Vorgabe**,
  GNU Go Stufe 1 als Schiedsrichter (Fläche). Der Gegner Fuego läuft mit schwacher Suche.

## Code und Tests

- `node tests/run.js` führt alle Testdateien aus (über zehn Minuten, mit GNU Go); `--ohne-browser`,
  `--nur-browser`, `--ohne-gnugo` und `--nur-gnugo` wählen Gruppen, die in CI eigene Jobs haben.
  Eine neue Testdatei gehört in die Liste `ALLE` in `tests/run.js` und in die Tabelle
  `tests/README.md`; sonst nirgends: Der Workflow nennt keine einzelne Datei (`tests/testlauf.js`
  prüft das). Eine Suite `browser-*.js` landet von selbst im Browser-Job, eine Suite mit echtem GNU Go
  gehört zusätzlich in `GNUGO_SUITEN` in `tests/run.js`. Ein übersprungener Test nennt seinen Grund
  (`{skip: 'Grund'}`); `REQUIRE_BROWSER=1` und `REQUIRE_GNUGO=1` machen ein fehlendes Programm zum
  Fehlschlag, in CI sind beide gesetzt.
- Berichtstests der Messwerkzeuge prüfen an der `index.html` ihres Messstands (`MESSSTAND` und
  `engineDatei` in `tests/rahmen.js`, per `git show`), nicht an der Arbeitskopie; die Prüfsummen in
  den Werkzeugen bleiben die gemessenen. `REQUIRE_GIT_ENGINE=1` (im Node-Job gesetzt, volle Historie)
  macht ein fehlendes Git-Objekt zum Fehlschlag. Eval-Berichte verlangen `--commit` und prüfen ihn an
  jedem Teillauf (`docs/korrektur-gruppe2-vorabfestlegung.md` §5).
- `tests/rahmen.js` schneidet die `<script>`-Blöcke aus `index.html` und reicht eine feste Liste
  interner Namen heraus. **Neue interne Funktionen, die ein Test braucht, dort ergänzen.**
- Browser-Tests laufen mit Playwright (Chromium ist vorinstalliert).
- **Engine-Vergleiche** (alter gegen neuer Stand, „bitgleich“ an Archivstellungen) laufen in GitHub Actions
  über `engine-vergleich.yml`, je Stand in einem **eigenen Prozess**, und nur nach Go. Nie zwei Stände im
  selben Node-Prozess laden: `ladeEngine` lädt per globalem `eval`, die Stände überschreiben sich. Lokal
  bleiben nur die kurzen Tests (`tests/engine-vergleich.js`). „Gleich“ erst nach Vorprüfung (Priors je
  Wurzelkind vorhanden und endlich, Abdeckung der Arme und Fälle); sonst „KEIN URTEIL“.
- Jede Quelldatei trägt `Required Notice:` und die SPDX-Zeile im Kopf (`tests/lizenz.js`).
- Neue Oberfläche ohne Inline-Handler (`addEventListener`, `textContent`). Dashboard-Tooltips
  stehen in HTML-Attributen: keine Anführungszeichen darin.
- CI-Runner `ubuntu-24.04` (Fuego baut auf neueren nicht). `run:`-Schritte laufen mit `bash -e`:
  Exit-Codes mit `|| status=$?` abfangen.
- Fremdcode: keine Übernahme von Code oder Gewichten aus Repos ohne klare Lizenz. Inspiration ja,
  Kopieren nein. GNU Go und Fuego laufen nur als Gegner und Schiedsrichter in Actions. Die Muster
  und das Endspiel-Netz sind an GNU-Go-Zügen gelernt; das steht offen in der `DOKU.md`.

## Engine in Kürze

- Aufbau: `shared-go-logic` (Regeln, Benson, Zählung), `worker-ai` (MCTS-PUCT, `PARAMS`,
  `getAIMove`), Hauptskript (Oberfläche, Worker-Anbindung). Die Engine kennt weder Komi noch den
  Scoring-Modus; die Versuchsregel „Pass nach Gegnerpass“ bekommt beides über `extra`.
- Zählvorschau (`zaehlVorschau`): rein anzeigend, Fläche oder Territory, Seki und Ko erkennt sie nicht.
- Diagnose: Der Fehlerbericht (🐞) enthält je KI-Zug `dauerMs`, `zeiten`, `nachrichtMs`;
  `node auswertung/endspiel/zeit-zerlegung.js bericht.json` zerlegt sie.

## Wichtige Dokumente

`DOKU.md` (die README des Projekts: Stand und Grenzen), `docs/zeitbudget.md` (Zeit auf dem Handy; Ursache auf dem
A17 war der ausgeschaltete V8-Optimierer in Chrome), `docs/endspiel-abraeumen.md`,
`docs/zaehlvorschau.md`, `docs/passregel-versuch.md`, `docs/skalierung.md` (Selbstspiel: 120 → 240
→ 480 Simulationen brachten auf `94b59d0` +75 und +55 Elo je Verdopplung, auf `98aa1ad` +28,3 und +30,6;
2600 → 5200 verliert, −21,5 Elo, ab Zug 101 −1,76 bzw. auf `913d504b` −1,83 Punkte je Partie, Ursache offen, §6;
gegen GNU Go nur der Pilot ohne Sieg; die Bewertung ist als Engpass vermutet, nicht nachgewiesen), `docs/komponenten.md`
(was welcher Teil bringt), `docs/fuego.md`, `docs/pwa-vergleich.md`. `HANDOFF.md`: Querverweis auf das Schwesterrepo
`Hazeberry/codex` (was wo steht, Stand der Passregel); keine Regeln, kein Go.

**`DOKU.md` ist die README des Projekts.** Sie ist ein README-Derivat, umbenannt aus technischem
Grund: Als `README.md` war sie so lang geworden, dass die GitHub-App beim Öffnen abstürzte. Eine neue
`README.md` wird erst angelegt, wenn das Projekt zuverlässig funktioniert; bis dahin keine anlegen.
Im Code darf sie weiter „README“ heißen. Docs, Commit-Texte und Code-Kommentare, die „README“ sagen,
meinen `DOKU.md` (`tests/README.md` ist eine eigene Datei).
