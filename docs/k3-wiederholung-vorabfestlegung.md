<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# K3 A gegen B auf dem heutigen Stand (Vorabfestlegung)

**Stand: 05.12.2026, vor jeder Umsetzung und jedem Lauf. Status: Entwurf, nicht umgesetzt, nicht gelaufen.**
Hazeberry hat am 05.12.2026 um diese Festlegung gebeten und die Eckpunkte vorgegeben: festgeschriebener Commit von
`main`, dieselben Stellungen, Rollen und Fortsetzungsseeds wie Lauf 4, zwei getrennte Aussagen, eine vorab festgelegte
Grenze für „praktisch relevant“. Dieses Doc enthält Vorgaben für Code, Workflow und Auswertung; Hazeberry liest es vor
dem Merge. Der Merge ist kein Go für die Umsetzung und keines für den Lauf. Punkte mit **Vorschlag** sind vor dem Merge
zu entscheiden (§10). Ergebnisse kommen als Nachtrag darunter; §1 bis §9 werden danach nicht mehr geändert.

## 1. Anlass und Fragen

K3 A gegen B, Lauf 4 (`docs/k3-a-gegen-b-vorabfestlegung.md`), Engine von `98aa1ad`: Ab Zug 101 erzielte die Suche mit
5200 Simulationen im Mittel 1,76 Punkte je Partie weniger als die mit 2600 [−2,95; −0,56]. Seit `98aa1ad` hat sich die
Engine in sechs Commits geändert (§9). Praktisch zählt, ob der Rückstand mit dem heutigen Stand besteht.

- **F1 (Budgeteffekt heute):** Erzielt 5200 aus denselben Stellungen mit dem heutigen Stand im Mittel weniger Punkte
  als 2600, und ist ein praktisch relevanter Rückstand (§4.2) ausgeschlossen?
- **F2 (Veränderung gegenüber Lauf 4):** Wie verändert sich der Budgeteffekt je Stellung gegenüber Lauf 4, gepaart über
  dieselben Stellungen, Rollen und Seeds?

**Grenze:** wie Lauf 4 (Selbstspiel, Neustart ab Zug 101, Flächenzählung des Harness, diese Stellungen und Budgets).
F2 misst die Wirkung aller Änderungen seit `98aa1ad` zusammen; welcher Commit sie trägt, beantwortet der Lauf nicht.

## 2. Stand, Stellungen, Rollen, Seeds

- **Stand:** Engine und Harness des Merge-Commits des Umsetzungs-PR (§8 Schritt 1), Commit C. Ein Messbranch zeigt
  auf C und wird nicht bewegt. Der SHA-256 der `index.html` von C wird im Nachtrag zur Umsetzung festgehalten und im
  Workflow geprüft; die Spieljobs lesen sie mit `git show C:index.html`.
- **Stellungen:** alle 1230 archivierten Stellungen nach Zug 100 (`docs/daten/k3-zug100/praefixe.jsonl.gz`), je zwei
  Fortsetzungen t = 0 und t = 1 mit den Rollen von Lauf 4 (t = 0: Seite von B mit 5200).
- **Seeds:** genau die von Lauf 4, `AB.seed(p, t)` = 28 120 000 + (Seed − 11 260 001) · 20 + (Nr − 1) · 2 + t.
- **Konfiguration:** wie Lauf 4: `mctsFixedSims` 5200 bzw. 2600, `resignEnabled=0`, sonst Standardparameter von C,
  Komi 7,5, Zuglimit 600, `--k3-rollen`.

## 3. Messwert

Wie Lauf 4: v = Punkte aus Sicht der Seite mit 5200; je Stellung e = (v₀ + v₁) / 2; Mittel je Seedblock (10 Stellungen),
123 Blockmittel. Für F2 je Stellung d = e(heute) − e(Lauf 4), ebenso zu Blockmitteln.

## 4. Endpunkte und Entscheidung, vorab festgelegt

### 4.1 F1: Budgeteffekt heute (primär)

Mittel der 123 Blockmittel mit 95-%-t-Intervall [u; o], zweiseitig, α = 0,05. Urteil wie in Lauf 4:
o < 0 → „weniger Punkte, um x [u; o]“; u > 0 → „mehr Punkte“; sonst „ein mittlerer Punktunterschied ist nicht
nachgewiesen“.

### 4.2 Praktisch relevanter Rückstand

Grenze **Δ = 1,8 Punkte je Partie (Vorschlag, §10.1)**. Aus demselben Intervall, zusätzlich zum Urteil aus §4.1:

| Lage des Intervalls | Aussage |
|---|---|
| u > −Δ | „Ein Rückstand von Δ oder mehr ist ausgeschlossen.“ |
| u ≤ −Δ | „Ein Rückstand von Δ oder mehr ist nicht ausgeschlossen.“ |

Zusammen mit §4.1 ergeben sich vier Lesarten:

| | u > −Δ | u ≤ −Δ |
|---|---|---|
| **o < 0** | 1: Rückstand nachgewiesen, ein Rückstand von Δ oder mehr ausgeschlossen | 2: Rückstand nachgewiesen, Δ nicht ausgeschlossen |
| **o ≥ 0** | 3: kein Rückstand nachgewiesen, ein Rückstand von Δ oder mehr ausgeschlossen | 4: offen |

Die Regel ist allein die Untergrenze: Liegt u über −Δ, ist ein Rückstand von Δ oder mehr auf dem 95-%-Niveau
ausgeschlossen, in Fall 1 ebenso wie in Fall 3 (Beispiel Fall 1: [−1,4; −0,2] belegt einen kleinen Rückstand und
schließt zugleich einen von 1,8 oder mehr aus). Ein Intervall, das 0 und −Δ enthält (Fall 4), lässt beides offen.
F1 beschreibt den heutigen Stand; ob sich der Budgeteffekt gegenüber `98aa1ad` verändert hat, beantwortet nur F2.

### 4.3 F2: Veränderung gegenüber Lauf 4 (Vorschlag: zweiter Endpunkt mit eigenem Urteil, §10.2)

Mittel der 123 Blockmittel von d mit 95-%-t-Intervall. Intervall über 0 → „Der Budgeteffekt ist heute weniger negativ
als an `98aa1ad`, um x [u; o]“; unter 0 → „stärker negativ“; sonst „eine Veränderung ist nicht nachgewiesen“. Liegt das
Intervall ganz in (−Δ; +Δ), zusätzlich: „Eine Veränderung von Δ oder mehr ist ausgeschlossen.“ F1 und F2 sind zwei
vorab benannte, getrennte Fragen; keine Korrektur für Mehrfachtests.

### 4.4 Beschreibend

Vorzeichen der Blöcke und Siege wie in Lauf 4; Punkte je Farbe; Länge und Dauer; Zahl der Partien mit gleichem
Endstand und gleicher Zugzahl wie in Lauf 4 (Hinweis, dass die Partie dort gleich verlaufen sein könnte; Züge sind für
Lauf 4 nicht gespeichert); Korrelation der Blockmittel von heute und Lauf 4.

## 5. Auflösung, vorab gerechnet (Modellrechnung)

Annahme: Die Blockmittel streuen wie in Lauf 4 (SD 6,69), Normalnäherung.

- **F1:** Standardfehler 6,69 / √123 = 0,60, halbe Intervallbreite rund 1,19. Teststärke für einen wahren Rückstand von
  1,8 Punkten rund 85 %. Bei wahrem Effekt 0 schließt der Lauf einen Rückstand von 1,8 mit rund 84 % aus (dafür muss das
  Mittel über −0,61 liegen).
- **Zum Vergleich** (Hazeberrys Überschlag): 300 bis 400 Stellungen als 30 bis 40 vollständige Blöcke kämen nur auf
  rund 30 bis 40 % Teststärke; rund 110 Blöcke wären für 80 % nötig. Deshalb alle 123 Blöcke.
- **F2** hängt an der Korrelation ρ zwischen den Blockmitteln von heute und Lauf 4, die vorab nicht bekannt ist: halbe
  Intervallbreite rund 1,69 bei ρ = 0, 1,19 bei ρ = 0,5, 0,76 bei ρ = 0,8; nachweisbar mit 80 % rund 2,4, 1,7 bzw.
  1,1 Punkte.

## 6. Gültigkeit

Zwei Zustände: gültig, oder KEIN URTEIL mit Grund; der Bericht-Job wird rot. Regeln von Lauf 4 (§6 dort: fehlende,
doppelte oder falsch zugeordnete Partie; Prüfsummen, Startbrett, Anomalie, Aufgabe; Simulationen je Zug; Endstand und
Zugzahl plausibel; mehr als 61 Stellungen am Zuglimit), dazu:
1. jede Partie trägt den Commit des Berichts und den SHA-256 der `index.html` von C;
2. die drei Teil-Läufe liefen auf C, der Bericht bindet ihre Run-IDs (wie in Lauf 4);
3. für F2: die Rohdaten von Lauf 4 tragen ihren SHA-256 (`2300763a…`); fehlen sie oder weichen sie ab, ist F2 KEIN URTEIL,
   F1 bleibt davon unberührt.

## 7. Umsetzung (Vorgaben für Schritt 1)

- Keine Änderung am Spiel. `auswertung/k3-wiederholung.js` nutzt Rollen, Seeds und Werteprüfung aus
  `auswertung/k3-a-gegen-b.js`, mit dem Engine-Hash von C statt `98aa1ad`; `bericht` mit F1, Relevanzaussage, F2 und
  den beschreibenden Werten.
- Workflow `.github/workflows/k3-wiederholung.yml` nach dem Muster von `k3-a-gegen-b.yml` (teil-1 bis teil-3,
  `bericht` mit drei Run-IDs), Engine aus `git show C:index.html`, Ergebnisse auf `ergebnisse/k3-wiederholung-lauf<N>`.
- Tests `tests/k3-wiederholung.js`: Seeds und Rollen gleich Lauf 4, Urteile und alle vier Lesarten aus §4.2 an
  Grenzfällen, F2 an Attrappen, jede Ungültigkeitsregel, Workflow; kurzer echter Lauf an der heutigen Engine.
- Commit C und SHA-256 kommen in den Nachtrag zur Umsetzung, vor dem Lauf.

## 8. Ablauf und Dauer

1. Go für die Umsetzung → PR → grüne CI → Merge (Commit C).
2. Go für den Lauf → Messbranch auf C → teil-1, teil-2, teil-3 → `bericht` → Ergebnis-PR.

Dauer wie Lauf 4, geschätzt: rund 300 Jobstunden, rund 15 Stunden Wanduhrzeit. Die heutige Engine kann je Zug langsamer
oder schneller sein (etwa durch `netzZugKontext`); das ist nicht gemessen.

## 9. Grenzen

- Zwischen `98aa1ad` und `main` liegen sechs Engine-Commits: Korrektur Gruppe 1 (`091b8d9`), Gruppe 2 (`3ea2151`,
  `67cbf8c`: Superko über die Brettbelegung, Zugmerkmale nach Pass), Gruppe 3 (`2659a6b`), netzZugKontext
  (`80acd5b`, Standard jetzt 1) und Musteranker nach Gegnerpass (`396d192`, `musterAnkerPass` Standard 0). F2 misst ihre
  Wirkung zusammen.
- Dieselben Seeds geben keine gleichen Partien: Schon eine geänderte Bewertung verschiebt den Zufallsstrom. Die
  Paarung in F2 läuft über Stellung, Rolle und Seed, nicht über gleiche Züge.
- Ein Nichtnachweis in F1 heißt nicht, dass kein Rückstand besteht; dafür ist §4.2 da.
- Selbstspiel: Wie 5200 gegen andere Gegner abschneidet, misst der Lauf nicht.

## 10. Vor dem Merge zu entscheiden

1. **Grenze Δ (Vorschlag: 1,8 Punkte je Partie, der in Lauf 4 gemessene Rückstand).** Alternative 1,0: Dann müsste das
   Mittel bei gleicher Streuung über +0,19 liegen, um einen Rückstand von 1,0 auszuschließen; bei wahrem Effekt 0 gelänge
   das nur mit rund 37 % (Modellrechnung).
2. **F2 (Vorschlag: zweiter Endpunkt mit eigenem Urteil).** Alternative: nur beschreibend.
3. **Commit C (Vorschlag: Merge-Commit des Umsetzungs-PR).** Ändert sich die Engine zwischen Merge und Lauf, gilt C
   trotzdem; der Lauf misst C, nicht den späteren `main`.

## Nachtrag: Entscheidungen vor dem Merge (05.12.2026)

Hazeberry hat §10 entschieden:
1. **Δ = 1,8 Punkte je Partie** als praktische Relevanzgrenze. Sie beantwortet, ob heute noch ein Rückstand in der
   Größenordnung von Lauf 4 bestehen kann; kleinere Nachteile können für das Spiel weiterhin relevant sein. In §4.2 gilt
   für alle Fälle dieselbe Regel: Liegt die Untergrenze des 95-%-Intervalls über −1,8, ist ein Rückstand von mindestens
   1,8 Punkten auf diesem Konfidenzniveau ausgeschlossen.
2. **F2 ist sekundärer Endpunkt mit eigenem Urteil.** Für die Aussage „Der Budgeteffekt hat sich verändert“ zählt allein
   das Intervall der gepaarten Differenz zwischen heute und Lauf 4. F1 bleibt der primäre Endpunkt für den heutigen
   Budgeteffekt.
3. **Commit C ist der Merge-Commit des Umsetzungs-PR.** Commit und SHA-256 der Engine werden vor dem Start festgehalten;
   alle drei Teil-Läufe und der Bericht verwenden denselben Stand.

## Nachtrag: Umsetzung (05.12.2026)

Go von Hazeberry für die Umsetzung am 05.12.2026; kein Go für den Lauf.

- **Engine:** gebunden über den SHA-256 der `index.html`, `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`
  (Stand von `main` am 05.12.2026, `9816b703`). Commit C ist der Merge-Commit dieses Umsetzungs-PR; seine `index.html`
  trägt diesen SHA-256, solange der PR die Engine nicht ändert (er ändert sie nicht). C wird nach dem Merge hier
  festgehalten, vor dem Lauf. Die Spieljobs lesen die Engine aus dem eigenen Commit (`git show $GITHUB_SHA:index.html`) und
  verweigern jede andere; der Bericht verlangt, dass die drei Teil-Läufe auf demselben Commit liefen wie er.
- **Prüfung auf C vor dem Lauf** (nach Hazeberrys Durchsicht): Jeder Start prüft im ersten Job, vor der Matrix der
  Spieljobs, dass er genau auf dem Merge-Commit von PR #439 läuft (`merge_commit_sha`, PR gemergt); der Bericht prüft
  dasselbe. Ein späterer Commit mit gleicher `index.html`, aber geändertem `ab-harness.js`, wird so abgewiesen, bevor
  Jobstunden anfallen.
- **Harness:** `ab-harness.js` von C, Aufruf wie Lauf 4 (`--k3-praefix`, `--k3-rollen`).
- **Wiederverwendung:** Rollen, Seeds, Wertprüfung, Gültigkeitsregeln und Bericht von F1 aus `auswertung/k3-a-gegen-b.js`;
  dort ist die erwartete Engine jetzt ein Parameter (`opt.engine`), ohne ihn unverändert `98aa1ad`.
- `auswertung/k3-wiederholung.js` (`lauf`, `bericht` mit F1, Relevanz §4.2, F2 gegen die Rohdaten von Lauf 4, Vergleich),
  Workflow `.github/workflows/k3-wiederholung.yml` (teil-1 bis teil-3, `bericht` mit drei Run-IDs, ohne Kontrolljob),
  Tests `tests/k3-wiederholung.js`.
- Lokal gelaufen sind nur die Tests; mit der heutigen Engine und 5200 gegen 2600 ist nichts gelaufen.

## Nachtrag: Ergebnis (06.12.2026)

**Läufe.** Hazeberry gab am 05.12.2026 das Go für die Läufe. Messbranch `claude/k3-wiederholung-messung` auf Commit C
`913d504b873772e242802234b9c0580528cfb427` (Merge von #439), Engine-SHA-256 `05a04a9a4041…` wie im Nachtrag Umsetzung.
Teil-Läufe 47466140229 (`teil-1`), 47466147641 (`teil-2`) und 47466155468 (`teil-3`), je im ersten Versuch, von 02:12
bis 17:23 UTC; die Prüfung auf C war in allen drei grün, alle 615 Spieljobs erfolgreich, nichts wiederholt.
Bericht-Lauf 47595683364, gültig. Er ist Lauf 4 *dieses* Workflows; die Nummer hat mit Lauf 4 von K3 A gegen B nichts
zu tun. Rohdaten, Einzelwerte und Bericht: [`docs/daten/k3-wiederholung/lauf4/`](daten/k3-wiederholung/lauf4/).

| Budgeteffekt aus Sicht von 5200 | Punkte je Partie | 95-%-Intervall |
|---|---:|---|
| Frühere Engine `98aa1ad` (K3 A gegen B, Lauf 4) | −1,76 | −2,95 bis −0,56 |
| Getesteter Stand `913d504b` (C) | −1,83 | −3,03 bis −0,63 |
| Gepaarte Veränderung, C minus `98aa1ad` | −0,07 | −0,24 bis +0,09 |

**F1 (primär).** 123 Blöcke, t −3,01, p 0,0032: Rückstand nachgewiesen. Die Untergrenze liegt unter −1,8; ein Rückstand
von 1,8 Punkten oder mehr ist nicht ausgeschlossen (§4.2, Lesart 2).

**F2 (sekundär).** p 0,38: Eine Veränderung des Budgeteffekts ist nicht nachgewiesen. Eine Veränderung um 1,8 Punkte ist
in beiden Richtungen deutlich ausgeschlossen.

**Beschreibend.** 75 von 123 Blöcken negativ (61,0 % [51,8 %; 69,6 %], Vorzeichentest p 0,0187). Siege von 5200
1152 von 2460 (46,8 % [44,8 %; 48,8 %]); als Schwarz −8,51, als Weiß +4,86 Punkte. Je Stellung gewann 5200 beide
Partien 227-mal, 2600 beide 305-mal (McNemar p 0,0008, nur beschreibend). Im Mittel 369,6 Züge, keine Partie am
Zuglimit. Korrelation der Blockmittel mit Lauf 4: 0,99.

**Was sich zwischen den Ständen geändert hat.** Die Engine hat sich spielwirksam geändert: Auf C ist `netzZugKontext`
standardmäßig aktiv, `musterAnkerPass` steht auf 0, und der Harness übergibt den Zugkontext an `getAIMove`. Damit können
die Ebenen 11 und 12 des Endspiel-Netzes andere Eingaben erhalten; ob das in einer bestimmten Stellung geschieht und die
Zugwahl ändert, ist nicht untersucht. Auch die Superko-Korrektur betrifft den Spielpfad.

Bei 2164 von 2460 gepaarten Partien (88,0 %) unterschieden sich Endstand oder Zugzahl; bei 296 stimmten beide überein.
Ob diese 296 Zug für Zug gleich verliefen, ist offen, weil Lauf 4 keine Zuglisten gespeichert hat. Auf Partieebene
änderte sich also häufig etwas, während der mittlere Budgeteffekt stabil blieb.

**Schlussfolgerung.** Die Änderungen an Engine und Harness haben den Budgetnachteil insgesamt kaum verschoben. Das gilt
für die 1230 archivierten Stellungen, den Neustart ab Zug 101 und 5200 gegen 2600 im Selbstspiel. Einzelne Änderungen
können größere, gegenläufige Wirkungen gehabt haben; gemessen ist nur ihre Summe.

Die Ursachenfrage bleibt für C relevant. Ob Baumwiederverwendung, Bewertung oder ein anderer Mechanismus den Rückstand
trägt, lässt sich aus dieser Wiederholung nicht entscheiden. Die Wurzeldiagnose auf `98aa1ad`
([`k3-wurzeldiagnose-vorabfestlegung.md`](k3-wurzeldiagnose-vorabfestlegung.md)) ist dafür ein Vergleich: Sie fand
mögliche Bewertungsfehler in allen drei Schichten (D 4, G 4, S 5); „kein Hinweis“ betraf nur die vorab gesuchte Häufung
bei Doppelniederlagen, und die Gegenrichtung war eine nachträgliche Auswertung derselben Fuego-Werte. Ob auf C dieselben
Zugentscheidungen und Mechanismen den Rückstand tragen, ist offen.
