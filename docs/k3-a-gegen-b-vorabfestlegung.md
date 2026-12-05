<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# K3: A gegen B ab Zug 100 (Vorabfestlegung)

**Stand: 03.12.2026, vor jeder Umsetzung und jedem Lauf. Status: Entwurf, nicht umgesetzt, nicht gelaufen.**
Hazeberry hat am 03.12.2026 um die Vorabfestlegung gebeten. Dieses Doc enthält Vorgaben für Code, Workflow und
Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für einen Lauf. Es
braucht zwei weitere Worte von Hazeberry: eines für die Umsetzung (§8 Schritt 1), eines für den Messlauf (§8 Schritt 2).
Drei Punkte sind als **Vorschlag** markiert und vor dem Merge zu entscheiden (§10). Ergebnisse kommen als Nachtrag
darunter; §1 bis §9 werden danach nicht mehr geändert.

## 1. Anlass und Frage

In Stufe 2 der Skalierungsmessung verlor B (5200 Simulationen je Zug) gegen A (2600): 577 von 1230 Partien,
−21,5 Elo [−41,3; −1,8], p = 0,0324 (`docs/skalierung-heute-vorabfestlegung.md` §18). Die Aufbauprüfung fand keinen
Aufbaufehler; die Ursache ist offen (`docs/skalierung-aufbaupruefung-vorabfestlegung.md`).

`docs/k3-zug100.md` hat die erste Hälfte der Frage untersucht: Hinterlassen die ersten 100 Züge für B schlechtere
Stellungen? Mit gleicher Fortsetzung (beide Seiten 2600) lag B bei +0,46 Punkten [−1,62; +2,53], 62 zu 61 Blöcke,
p = 1. Ein früher Rückstand ist nicht nachgewiesen. GNU Go (−2,08) und Fuego (−0,89) bewerten dieselben Stellungen
im Mittel für B ungünstiger; ob das an den Bewertern liegt, ist offen. Der Nachtrag dort hält fest: Ob B **nach**
Zug 100 gegen A schlechter spielt, ist eine separate Untersuchung mit getauschten Farben.

**Frage:** Erzielt die doppelte Suche (5200) aus denselben archivierten Stellungen nach Zug 100 gegen die einfache
(2600) im Mittel weniger Punkte als die einfache gegen die doppelte, wenn jede Stellung zweimal mit getauschten
Rollen ausgespielt wird?

**Grenze:** Ein Befund gilt für die Engine von `98aa1ad`, diese beiden Budgets, einen Neustart ohne übernommenen
Suchbaum ab Zug 101 und die Flächenzählung des Harness. Er zerlegt die −21,5 Elo nicht in Anteile vor und nach
Zug 100; der Endstand ist keine Summe unabhängiger Teile (wie `docs/k3-zug100.md`, „Frage und Grenze“). Er sagt auch
nichts darüber, **warum** die doppelte Suche schlechter oder nicht schlechter spielt.

## 2. Stellungen und Rollen

- **Stellungen:** alle 1230 Präfixe aus `docs/daten/k3-zug100/praefixe.jsonl.gz` (SHA-256 der entpackten Daten wie in
  `auswertung/k3-zug100.js`, `948130…be17e`), 123 Seedblöcke zu zehn Partien, in Archivfolge. Keine Auswahl nach
  Bewertung, Endstand, Ergebnis oder Passverhalten. Schwarz ist bei Zug 101 am Zug.
- **Zwei Fortsetzungen je Stellung:**
  - **t = 0, ursprüngliche Rollen:** Die Seite, die bis Zug 100 B war, spielt mit 5200, die Seite von A mit 2600.
  - **t = 1, getauschte Rollen:** Die Seite von B spielt mit 2600, die Seite von A mit 5200.
- **Je Partie ein neuer Node-Prozess**, Übernahme der Stellung genau wie in `docs/k3-zug100.md` („Daten und
  Fortsetzung“): Gefangene, Superko-Historie, Ko-Punkt, Zugnummer, letzter Steinzug, Passfolge. Beide Suchen beginnen
  ohne Suchbaum und Krisenspeicher. Der heutige Harness übergibt zusätzlich Zugkontext und Brettgeschichte; die
  Engine von `98aa1ad` kennt beides nicht (kein Vorkommen von `zugKontext` oder `histBretter` darin) und arbeitet wie
  zur Zeit von K3.
- **Engine:** `index.html` von `98aa1ad`, über ihren SHA-256 gebunden (`573c38…c4e0`, wie `auswertung/k3-zug100.js`).
  Das ist der Stand, an dem K3 gemessen wurde. Der heutige Stand (Korrekturen Gruppe 2 und 3) wird nicht verwendet.
- **Bedingungen:** `mctsFixedSims` 2600 bzw. 5200 je Farbe, Aufgabe aus, kein Training, Komi 7,5, bis zwei Pässe oder
  Zug 600. Abrechnung mit der Flächenzählung des Harness, wie in K3 und in der Fortsetzung mit gleichem Budget. Das
  weicht vom Standard der Messungen (GNU Go als Schiedsrichter) ab, hält aber die Zählung gleich mit den beiden
  Messungen, an die diese anschließt.
- **Seeds:** neu und injektiv, 28120000 + (Quellseed − 11260001) · 20 + (Nr − 1) · 2 + t, also 28120000 bis
  28122459. Laut Suche in Workflows, Skripten und Docs ist dieser Bereich unbenutzt; die Fortsetzung mit gleichem
  Budget belegte 28110001 bis 28111230.

Warum zwei Fortsetzungen statt einer: Beide Budgets spielen aus jeder Stellung einmal Schwarz und einmal Weiß. Damit
gleicht jede Stellung Farbe und Stellungswert für sich aus, ohne Annahme über die Streuung. Eine Variante mit nur
t = 0, gepaart gegen die vorhandene Fortsetzung mit gleichem Budget, wäre halb so teuer, misst aber nur den Schritt
2600 → 5200 auf einer Seite. Wie viel Genauigkeit sie kostet, ist eine Modellrechnung (§10, Punkt 1).

## 3. Messwert

Für jede Partie die Punktdifferenz Schwarz − Weiß nach der Harness-Zählung (Komi 7,5 eingerechnet), gedreht auf die
Sicht der Seite mit 5200: v = (Schwarz − Weiß), wenn 5200 Schwarz spielt, sonst −(Schwarz − Weiß).

Je Stellung **e = (v₀ + v₁) / 2**. Ist der Stellungswert für die Seite von B gleich S und der Vorteil der doppelten
Suche δ, dann ist v₀ ≈ S + δ und v₁ ≈ −S + δ, also e ≈ δ. e ist der mittlere Punktvorsprung der doppelten Suche je
Partie, bereinigt um Stellung und Farbe.

Je Seedblock das Mittel der zehn e. Die 123 Blockmittel sind wie in `docs/k3-zug100.md` die angenommene unabhängige
Einheit (die zehn Präfixe eines Blocks stammen aus einem Teillauf mit einem Seed). Das ist eine Annahme, keine
geprüfte Eigenschaft.

## 4. Endpunkt und Entscheidung, vorab festgelegt

**Primär (Vorschlag, §10 Punkt 2): das Mittel der 123 Blockmittel** mit zweiseitigem 95-%-t-Intervall (122
Freiheitsgrade), gleichwertig dem zweiseitigen t-Test gegen 0 mit **α = 0,05**. Das beantwortet die Frage aus §1
nach dem mittleren Punktunterschied. Vorausgesetzt sind unabhängige Blöcke (§3) und ein annähernd normal verteiltes
Mittel; bei 123 Blöcken trägt dafür der zentrale Grenzwertsatz, geprüft ist es nicht.

| Ergebnis | Urteil |
|---|---|
| Intervall ganz unter 0 | „Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel weniger Punkte als die mit 2600, um x Punkte je Partie [u; o] (unter dieser Fortsetzung).“ |
| Intervall ganz über 0 | „Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel mehr Punkte als die mit 2600, um x Punkte je Partie [u; o] (unter dieser Fortsetzung).“ |
| Intervall enthält 0 | „Ein mittlerer Punktunterschied ab Zug 100 ist nicht nachgewiesen.“ Das Intervall nennt, welche mittleren Unterschiede ausgeschlossen sind. Kein „gleich stark“. |

Keine Zwischenauswertung, keine Umfangsanpassung anhand der Ergebnisse.

**Beschreibend, ohne Urteil:**
- **Vorzeichen der Blöcke:** exakter zweiseitiger Vorzeichentest der Blockmittel (Nullblöcke fallen heraus und werden
  genannt), Clopper-Pearson (95 %) für den Anteil negativer unter den nichtneutralen Blöcken. Er sagt, wie häufig ein
  Block im Saldo verliert, nicht wie viel. Bei p < 0,05 und negativer Mehrheit lautet der Satz: „In einer
  signifikanten Mehrheit der nichtneutralen Seedblöcke erzielte die Suche mit 5200 Simulationen weniger Punkte“, bei
  positiver Mehrheit entsprechend „mehr Punkte“. Mit 123 nichtneutralen Blöcken braucht das mindestens 73 gleiche
  Vorzeichen (zweiseitig p = 0,0469). Der Satz ist kein Urteil über das Mittel.
- **Siege:** Siegrate der doppelten Suche über alle 2460 Partien mit Clopper-Pearson (95 %), getrennt nach Farbe und
  nach t. Je Stellung die Paarbilanz: 5200 gewinnt beide, 2600 gewinnt beide, geteilt; dazu der exakte McNemar-Test
  der beiden diskordanten Zahlen, **nur beschreibend**, weil die Stellungen eines Blocks nicht als unabhängig gelten.
- **Punkte je Farbe:** Mittel von v getrennt danach, ob 5200 Schwarz oder Weiß spielt.
- **Anschluss an die Fortsetzung mit gleichem Budget:** Für t = 0 die Punkte aus Sicht der Seite von B, gepaart je
  Stellung mit dem Wert aus `docs/daten/k3-fortsetzung/` (+0,46 im Mittel), als Blockmittel mit t-Intervall. Das ist
  der Schritt „B-Seite 2600 → 5200 bei A-Seite 2600“, mit anderen Seeds und anderem Harness-Stand.
- Partielänge, Partien am Zuglimit, Dauer je Partie und je Budget.

## 5. Auflösung, vorab gerechnet

**Modellrechnung, keine Messung.** Annahmen, jede ungeprüft:
- Die Streuung je Partie ist in allen Budgetverteilungen gleich und so groß wie in der Fortsetzung mit gleichem
  Budget. Deren 95-%-Intervall war 4,16 Punkte breit über 123 Blöcke; das ergibt eine Streuung der Blockmittel von
  rund 11,6 Punkten bei zehn Partien je Block und rund σ ≈ 37 Punkte je Partie, sofern die Partien eines Blocks
  unabhängig sind.
- Die Endstände zweier Fortsetzungen derselben Stellung sind nicht negativ korreliert (ρ ≥ 0). Für den Punktwert
  der Seite von B ist dann die Varianz von e = (x₀ − x₁) / 2 gleich σ²(1 − ρ) / 2 ≤ σ² / 2, die Streuung eines
  Blockmittels höchstens σ / √20 ≈ 8,2 Punkte und der Standardfehler des Mittels über 123 Blöcke höchstens rund
  0,74 Punkte.

Unter diesen Annahmen erkennt der t-Test einen mittleren Unterschied von rund 2,1 Punkten je Partie mit 80 %
Wahrscheinlichkeit. Ginge der ganze K3-Rückstand (46,9 % Siege) auf das Spiel nach Zug 100 zurück und wären die
Punkte normal verteilt, entspräche das etwa δ ≈ −2,9 Punkten je Partie; das fände der Test mit rund 97 %. Die
Rechnung begründet den Umfang, sagt aber kein Ergebnis voraus. Ein Effekt, der nur teilweise nach Zug 100 liegt,
ist entsprechend schwerer zu finden. Ist ρ in Wahrheit größer, wird der Test genauer, ist die Streuung je Partie
größer, ungenauer.

Der Umfang ist durch die archivierten Stellungen festgelegt; mehr Stellungen gibt es nicht.

## 6. Gültigkeit

Es gibt nur zwei Zustände. **Ungültig** heißt Bericht „KEIN URTEIL“ mit Grund, und der Lauf wird rot. Ungültig ist der
Lauf, wenn:

1. eine der 2460 Partien fehlt, doppelt ist oder einer anderen Stellung, einem anderen t, einem anderen Seed oder
   einer anderen Budgetzuordnung zugeordnet ist;
2. Präfix-Prüfsumme, Engine-Prüfsumme oder Startbrett-Hash nicht stimmen, ein Präfixzug ungültig ist oder die
   Fortsetzung eine Anomalie oder Aufgabe meldet;
3. ein Steinzug nicht genau das Budget seiner Farbe meldet oder ein Pass eine Simulationszahl meldet (Prüfung je Zug
   wie bisher im K3-Modus, aber je Farbe);
4. ein Endstand fehlt oder nicht plausibel ist (Schwarz ganzzahlig in 0…361, Weiß − 7,5 ganzzahlig, Summe ≤ 368,5)
   oder die Zugzahl nicht in 101…600 liegt;
5. in mehr als 5 % der Stellungen (mehr als 61) mindestens eine der beiden Partien das Zuglimit erreicht. Partien am
   Zuglimit werden sonst wie in `docs/k3-zug100.md` nach Fläche gezählt und im Bericht genannt.

Kein Teil wird nachgespielt, um ein Ergebnis zu ändern. Ein technischer Abbruch eines Jobs darf einmal identisch
wiederholt werden; der Bericht nennt das.

**Kontrolle, beschreibend:** Block 0, Paar 1 (zwei Stellungen) mit 2600 gegen 2600 und den alten Seeds
(28110000 + Block · 10 + Nr) im neuen Werkzeug. Erwartet werden dieselben Endstände und Zugzahlen wie in
`docs/daten/k3-fortsetzung/k3-fortsetzung.zip` (`daten/block-0-paar-1.json`). Sie prüft, dass der heutige Harness mit
der Engine von `98aa1ad` den Aufbau der früheren Fortsetzung trifft. Eine Abweichung macht den Lauf nicht ungültig,
weil die beiden Rollen dieser Messung im selben Werkzeug spielen; der Nachtrag nennt sie.

## 7. Umsetzung (Vorgaben für Schritt 1)

- **`ab-harness.js`:** Der K3-Modus verlangt heute gleiche Budgets auf beiden Seiten. Neu: Mit einem eigenen Schalter
  (`--k3-rollen`) sind verschiedene feste Budgets für Schwarz und Weiß erlaubt; ohne ihn bleibt die heutige Prüfung.
  Die Prüfung je Zug vergleicht mit dem Budget der Farbe, die zieht. Die JSON-Ausgabe nennt bei `--k3-rollen` beide
  Budgets (`simsSchwarz`, `simsWeiss`). **Ohne den Schalter bleibt die Ausgabe Byte für Byte gleich** (Test).
- **`auswertung/k3-a-gegen-b.js`:** `lauf` (eine Gruppe von Stellungen, je zwei Partien) und `bericht` (alle 1230
  Stellungen, Regeln aus §6, Endpunkt aus §4). Seeds, Rollen und Budgets werden aus Stellung und t berechnet und an
  jedem Ergebnis geprüft, nicht aus Dateinamen oder Startreihenfolge erschlossen. Wiederverwendet werden
  `praefixe()` und die Statistik aus `auswertung/k3-zug100.js`.
- **`.github/workflows/k3-a-gegen-b.yml`:** nur manuell, `ubuntu-24.04`. Ein Job spielt zwei Stellungen mit je beiden
  Rollen (vier Partien). 615 Jobs, als Matrix in drei Teilen (höchstens 256 Jobs je Lauf), Zeitgrenze 90 Minuten je
  Job. Ein eigener Auftrag `bericht` sammelt die Artefakte des Branches, prüft ihre Prüfsummen und schreibt Bericht,
  Einzelwerte und Kontrolle auf `ergebnisse/k3-a-gegen-b-lauf<N>`.
- **Tests (`tests/k3-a-gegen-b.js`, in `ALLE` und `tests/README.md`):** Byte-Gleichheit ohne Schalter; mit Schalter
  melden Schwarz und Weiß ihr eigenes Budget, und eine vertauschte Zuordnung wird abgewiesen; Seeds injektiv; Bericht
  an Attrappen für jedes Urteil und jede Ungültigkeitsregel einzeln; kurzer echter Lauf mit kleinem Budget.

## 8. Ablauf und Dauer

1. **Umsetzung**, eigenes Go, eigener PR (§7).
2. **Messlauf**, eigenes Go, in GitHub Actions.
3. **Auswertung** als Nachtrag hier, Rohdaten unter `docs/daten/k3-a-gegen-b/lauf<N>/`.

**Gemessene Grundlage:** Die Fortsetzung mit gleichem Budget (Läufe 46257916004, 46257976409, 46258012792; 614 Jobs zu
je zwei Partien mit 2600 gegen 2600) brauchte je Job im Mittel 10,1 Minuten (Median 10,05, 95 % unter 12,7, längster
14,5), zusammen 103 Jobstunden, bei höchstens 20 gleichzeitigen Jobs in 5 Stunden 20 Minuten Wanduhrzeit. Gezählt ist
die Jobdauer laut GitHub, mit Einrichtung.

**Schätzung, nicht gemessen:** Das mittlere Budget steigt von 2600 auf 3900. Proportional, und ebenso mit der
Kostengeraden aus `docs/skalierung-heute-vorabfestlegung.md` §17.6, kostet eine Partie rund das 1,5-Fache, ein Job mit
vier Partien also rund 30 Minuten. **Zusammen rund 310 Jobstunden und bei 20 gleichzeitigen Jobs rund 16 Stunden
Wanduhrzeit.** Wachsen die Kosten je Simulation mit der Baumgröße, wird es teurer; die Zeitgrenze von 90 Minuten
läge beim Dreifachen des längsten bisher beobachteten Jobs nach Umrechnung (14,5 × 1,5 × 2 ≈ 44 Minuten). Das Repo ist
öffentlich; die Laufzeit kostet keine bezahlten Minuten, belegt aber die Runner für rund 16 Stunden.

## 9. Grenzen

- Nur die Engine von `98aa1ad`. Dort gelten Befund 1 (Superko über den Hash) und Befund 3 (Zugmerkmale nach Pass)
  noch; beide Rollen sind gleich betroffen, die Wirkung auf den Vergleich ist nicht bekannt. Die Archivrechnung zu
  Befund 1 deckt nur die Züge 1 bis 100 ab (0 von 123.000 Stellungen betroffen).
- Neustart ab Zug 101 ohne Suchbaum: In K3 trug jede Seite ihren Baum durch die Partie. Ein Unterschied, der am
  Weitertragen des Baums hängt, wäre hier nicht zu sehen.
- Gemessen wird Spiel ab Zug 101 aus Stellungen, die A und B in K3 erreicht haben, nicht das Spiel ab Zug 101 in
  beliebigen Stellungen.
- Ein Nichtnachweis heißt nicht, dass die doppelte Suche ab Zug 100 gleich stark ist.

## 10. Vor dem Merge zu entscheiden

1. **Farbtausch (Vorschlag: zwei Fortsetzungen je Stellung, §2).** Begründung ohne Modell: Beide Budgets spielen aus
   jeder Stellung einmal Schwarz und einmal Weiß. Alternative: nur t = 0, gepaart gegen die vorhandene Fortsetzung mit
   gleichem Budget; 1230 Partien, rund 155 Jobstunden und 8 Stunden.
   **Modellrechnung zur Genauigkeit:** Mit x als Punktwert der Seite von B schätzt der Vorschlag den Unterschied je
   Stellung mit (x₀ − x₁) / 2, Varianz σ²(1 − ρ₁) / 2; die Alternative mit x₀ − x_alt, Varianz 2σ²(1 − ρ₂). Das
   Verhältnis ist vier, **wenn** die Streuung je Partie in allen drei Budgetverteilungen gleich ist **und** die
   Korrelation ρ zwischen zwei Fortsetzungen derselben Stellung in beiden Paarungen gleich ist. Die Alternative
   paart zudem über verschiedene Seeds und Harness-Stände. Keine dieser Annahmen ist geprüft; der Faktor ist eine
   Größenordnung, kein Messwert. Unter ihnen wäre der Vorschlag je Runnerstunde etwa doppelt so genau.
2. **Endpunkt (Vorschlag: mittlere Punkte, t-Intervall über die Blockmittel, §4).** Er beantwortet die Frage aus §1
   nach dem mittleren Unterschied. Der Vorzeichentest steht beschreibend daneben, mit dem Satz zur Mehrheit der
   Blöcke. Alternativen: (a) Vorzeichentest primär, dann lautet die Frage in §1 „in wie vielen Blöcken“, und das
   Urteil ist der Satz zur Mehrheit, nicht eines über das Mittel; (b) Siege primär; das K3-Ergebnis selbst ist ein
   Siegesergebnis, Siege tragen aber weniger Information als Punkte.
3. **Runnerbudget (§8):** rund 310 Jobstunden, rund 16 Stunden Wanduhrzeit, geschätzt.

## Nachtrag: Entscheidungen und Umsetzung (04.12.2026)

**Entscheidungen (Hazeberry, 03.12.2026, mit dem Go für die Umsetzung): §10 wie vorgeschlagen.** Zwei Fortsetzungen je
Stellung; primär das Mittel der Blockmittel mit 95-%-t-Intervall, der Vorzeichentest beschreibend; rund 310 Jobstunden
als Schätzung angenommen. Der Messlauf braucht ein eigenes Go.

Umgesetzt nach §7:

- **`ab-harness.js`:** Schalter `--k3-rollen`, nur zusammen mit `--k3-praefix`. Dann gelten `--A` für Schwarz und `--B`
  für Weiß mit je eigenem festen Budget; beide verlangen weiter `resignEnabled=0`. Die Prüfung je Zug nahm schon bisher
  das Budget der ziehenden Farbe. Die JSON-Ausgabe nennt `simsSchwarz` und `simsWeiss` statt `sims`. Ohne den Schalter
  ist die Ausgabe Byte für Byte die des Harness von `4ffbfa67` (Test an zwei Stellungen).
- **`auswertung/k3-a-gegen-b.js`:** `lauf` (eine Gruppe: Stellungen 2g und 2g + 1, je t = 0 und t = 1), `kontrolle`
  (Block 0, Paar 1 mit 2600 gegen 2600 über den unveränderten Weg von `auswertung/k3-zug100.js`) und `bericht`. Jede
  Partie trägt Stellung, t, Engine-Prüfsumme, Harness-Commit und Dauer; Seeds, Rollen und Budgets prüft der Bericht
  aus Stellung und t. Regel 2 (Prüfsummen, Startbrett, Anomalie, Aufgabe) und Regel 3 (Budget je Zug) greifen schon im
  Spieljob: Er bricht ab, die Gruppe fehlt, und der Bericht urteilt nicht. Regel 5 zählt Stellungen mit mindestens einer
  Partie am Zuglimit; 61 sind erlaubt, 62 nicht.
- **`.github/workflows/k3-a-gegen-b.yml`:** Aufträge `teil-1` (Gruppen 0–204 und die Kontrolle), `teil-2` (205–409),
  `teil-3` (410–614) und `bericht`. Spieljob mit Zeitgrenze 90 Minuten, Engine aus `git show 98aa1ad…:index.html`.
  `bericht` nimmt die Run-IDs der drei Teil-Läufe entgegen (Eingabe `laeufe`) und verlangt vor dem Einsammeln je
  genau einmal `teil-1`, `teil-2` und `teil-3` dieses Workflows, abgeschlossen und mit demselben Commit wie der
  Bericht selbst; sonst bricht er ab. Nur die Artefakte dieser drei Läufe zählen, so kann eine ältere Gruppe keine
  fehlende ersetzen und ein früherer Lauf keinen neuen durch ein Duplikat ungültig machen (Hinweis von Hazeberry
  zu #428). Jede Datei wird mit der von GitHub gemeldeten Prüfsumme verglichen (Abbruch bei Abweichung), jede Partie
  muss den Commit des Berichts tragen (`--commit`, sonst Regel 1), eine Gruppe in mehr als einem der drei Läufe gilt
  als „doppelt“ (Regel 1). Der Bericht nennt die drei Läufe mit Wiederholungsversuch und Commit. Ergebnisse auf
  `ergebnisse/k3-a-gegen-b-lauf<N>` unter `docs/daten/k3-a-gegen-b/lauf<N>/`.
- **`tests/k3-a-gegen-b.js`** (in `ALLE` und `tests/README.md`): Byte-Gleichheit ohne Schalter; Budget je Farbe und
  Abweisungen; Rollen und Seeds; kurzer echter Lauf an der Engine von `98aa1ad` mit 12 gegen 6 Simulationen,
  reproduzierbar, vertauschte Zuordnung abgewiesen; Urteil über das Mittel und gegenläufiger Vorzeichentest; Bericht
  an Attrappen mit Kontrolle und Anschluss; jede Ungültigkeitsregel einzeln; Workflow.

Ablauf des Messlaufs nach Go: `teil-1`, `teil-2` und `teil-3` auf demselben Commit von `main` starten (sie laufen
nebeneinander und teilen sich die 20 gleichzeitigen Jobs), nach ihrem Ende `bericht` auf demselben Commit mit ihren
drei Run-IDs. Die drei IDs stehen dann im Nachtrag zum Ergebnis.

## Nachtrag: Ergebnis Lauf 4 (04.12.2026)

**Läufe.** Hazeberry gab am 03.12.2026 das Go für den Messlauf, auf einem Messbranch (`claude/k3-a-gegen-b-messung`,
Commit `f15348ca`, gleich `main` nach #428). Teil-Läufe 47237006524 (`teil-1`), 47237009677 (`teil-2`) und 47237012705
(`teil-3`), je im ersten Versuch, von 00:32 bis 15:38 UTC; alle 615 Spieljobs und der Kontrolljob erfolgreich, nichts
wiederholt. Bericht-Lauf 47367320339 (Lauf 4 des Workflows). Rohdaten, Einzelwerte und Bericht:
[`docs/daten/k3-a-gegen-b/lauf4/`](daten/k3-a-gegen-b/lauf4/).

**Gültig.** Keine Regel aus §6 griff: keine Partie fehlt oder ist doppelt, alle 2460 Partien tragen Engine und Commit
des Berichts, keine Partie am Zuglimit.

**Urteil (§4).** Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel weniger Punkte als die mit 2600, um
1,76 Punkte je Partie [−2,95; −0,56] (unter dieser Fortsetzung).

| Blöcke | Mittel (Sicht 5200) | 95-%-Intervall | SD der Blockmittel | t | p |
|---:|---:|---|---:|---:|---:|
| 123 | −1,76 | [−2,95; −0,56] | 6,69 | −2,91 | 0,0043 |

**Beschreibend.**
- Vorzeichen der Blöcke: 77 negativ, 45 positiv, 1 null; Vorzeichentest p = 0,0048. Der vorab festgelegte Satz trifft
  zu: „In einer signifikanten Mehrheit der nichtneutralen Seedblöcke erzielte die Suche mit 5200 Simulationen weniger
  Punkte.“
- Siege von 5200: 1153 von 2460, 46,9 % [44,9 %; 48,9 %]; als Schwarz 37,0 %, als Weiß 56,7 %; t = 0 47,1 %, t = 1 46,7 %.
- Je Stellung: 5200 gewinnt beide 221, 2600 gewinnt beide 298, geteilt 711; McNemar p = 0,0008 (nur beschreibend).
- Punkte je Farbe (Sicht 5200): als Schwarz −8,54, als Weiß +5,03.
- Im Mittel 372,1 Züge und 7,15 Minuten je Partie.
- Anschluss an die Fortsetzung mit gleichem Budget (Seite von B, t = 0 gegen `docs/daten/k3-fortsetzung`): −2,13
  [−4,67; +0,42]; andere Seeds und anderer Harness-Stand.
- Kontrolle: Block 0, Paar 1 mit 2600 gegen 2600 und den alten Seeds, 2 von 2 Fortsetzungen gleich.

**Korrektur der Darstellung.** Im erzeugten `bericht.md` von Lauf 4 steht „Anteil negativ 95 % [53,9 %; 71,7 %]“. Dort
fehlt der Anteil; gemeint ist 77 von 122 nichtneutralen Blöcken = 63,1 % [53,9 %; 71,7 %] (95 %, Clopper-Pearson). Die
Zahlen in `ergebnis.json` stimmen. Der Bericht von Lauf 4 bleibt unverändert; `auswertung/k3-a-gegen-b.js` schreibt die
Zeile ab jetzt mit Anteil und Intervall (Test an `ergebnis.json` von Lauf 4).

**Gegenproben von Hazeberry (nachträglich, nicht vorab festgelegt; von Hazeberry gerechnet, nicht im Repo
reproduziert).** Lässt man reihum einen Seedblock weg, liegt das Mittel zwischen −1,90 und −1,64. Nach Rolle: 5200 auf
der ursprünglichen B-Seite −1,67, auf der A-Seite −1,84. Zerlegt nach dem Ausgang je Stellung (Sicht 5200): beide
verloren 298 Stellungen, Saldo −25,11 je Partie, Beitrag −6,08; beide gewonnen 221, +22,91, Beitrag +4,12; geteilt 711,
+0,36, Beitrag +0,21. Ein einzelner Block oder die ursprüngliche Rolle erklärt den Befund danach schlecht; der Beitrag
kommt vor allem aus der Häufigkeit der Doppelniederlagen, weniger aus ihrer Höhe.

**Was das Ergebnis sagt und was nicht.** Auf den archivierten K3-Stellungen erzielt 5200 nach einem Neustart ab
Zug 101 im Mittel weniger Punkte als 2600; das passt in der Richtung zu K3 (577 von 1230, −21,5 Elo). Es zerlegt die
−21,5 Elo nicht (§1, Grenze) und sagt nicht, an welchem Zug der Nachteil entsteht oder warum; ob die Bewertung der
Engpass ist, bleibt Vermutung. Dieser Ursachenfrage geht die vergleichende Diagnose nach
([`k3-wurzeldiagnose-vorabfestlegung.md`](k3-wurzeldiagnose-vorabfestlegung.md)); ihre Auswahl stützt sich auf die
Rohdaten von Lauf 4.

## Nachtrag: Farbzerlegung (05.12.2026; nachträglich, beschreibend)

**Nicht vorab festgelegt.** Auf Hazeberrys Wunsch gerechnet, nur auf vorhandenen Daten: Lauf 4
(`docs/daten/k3-a-gegen-b/lauf4/rohdaten.tar.gz`) und die Fortsetzung mit gleichem Budget
(`docs/daten/k3-fortsetzung/k3-fortsetzung.zip`, 2600 gegen 2600). Skript `auswertung/k3-farbzerlegung.js`, die Zahlen
prüft `tests/k3-a-gegen-b.js`.

**Frage.** In Lauf 4 holte 5200 als Schwarz −8,54 und als Weiß +5,03 Punkte. Wie viel davon ist der Farbnachteil, den
Schwarz schon bei gleichem Budget hat, und wie viel die Wirkung von 5200?

**Rechnung je Stellung.** s0 = Schwarz − Weiß in der Fortsetzung mit gleichem Budget; xS bzw. xW = Schwarz − Weiß in der
Partie von Lauf 4, in der 5200 Schwarz bzw. Weiß spielt. Wirkung von 5200 als Schwarz: xS − s0; als Weiß: s0 − xW (beide
aus Sicht von 5200). Ihr Mittel ist der Hauptwert von Lauf 4. Mittel je Seedblock, 95-%-t-Intervall über 123 Blöcke.

| Größe (Mittel der 123 Blockmittel, Punkte je Partie) | Mittel | 95-%-Intervall |
|---|---:|---|
| Schwarz − Weiß bei 2600 gegen 2600 (Grundwert) | −5,99 | [−7,88; −4,10] |
| Schwarz − Weiß, 5200 spielt Schwarz | −8,54 | [−10,45; −6,63] |
| Schwarz − Weiß, 5200 spielt Weiß | −5,03 | [−6,70; −3,36] |
| **Wirkung von 5200 als Schwarz** (Sicht 5200) | −2,55 | [−5,22; +0,11] |
| **Wirkung von 5200 als Weiß** (Sicht 5200) | −0,96 | [−3,36; +1,45] |
| Mittel beider (Hauptwert von Lauf 4) | −1,76 | [−2,95; −0,56] |
| Unterschied als Schwarz minus als Weiß | −1,60 | [−6,07; +2,88] |
**Lesart, ohne Anspruch.** Der große Abstand zwischen −8,54 und +5,03 ist überwiegend der Farbnachteil von Schwarz bei
Komi 7,5: Schon bei 2600 gegen 2600 liegt Schwarz im Mittel 5,99 Punkte zurück. Abzüglich dessen ist die Wirkung von
5200 als Schwarz −2,55 und als Weiß −0,96; in beiden Farben ist sie negativ, keines der beiden Intervalle schließt 0 aus,
und der Unterschied zwischen den Farben (−1,60 [−6,07; +2,88]) ist nicht nachgewiesen. Ein Rückstand, der vor allem auf
einer Farbe liegt, ist damit nicht gezeigt. Einschränkung: Die Fortsetzung mit gleichem Budget lief mit anderen Seeds
und einem älteren Harness-Stand; s0 ist je Stellung eine einzelne Partie.
