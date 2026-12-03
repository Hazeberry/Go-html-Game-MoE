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

Warum zwei Fortsetzungen statt einer: Mit beiden Rollen je Stellung fällt der Wert der Stellung aus der Differenz
heraus, und die doppelte Suche spielt in jeder Stellung einmal jede Farbe. Eine Variante mit nur t = 0, gepaart gegen
die vorhandene Fortsetzung mit gleichem Budget, wäre halb so teuer, misst aber nur den Schritt 2600 → 5200 auf einer
Seite und hat bei gleicher Streuung je Partie etwa die vierfache Varianz je Stellung (§10, Punkt 1).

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

**Primär (Vorschlag, §10 Punkt 2):** exakter zweiseitiger Vorzeichentest der 123 Blockmittel gegen gleich häufige
positive und negative Vorzeichen, **α = 0,05**. Nullblöcke fallen heraus und werden genannt. Dazu Clopper-Pearson
(95 %) für den Anteil negativer unter den nichtneutralen Blöcken und ein beschreibendes 95-%-t-Intervall für das
Mittel der Blockmittel.

| Ergebnis | Urteil |
|---|---|
| p < 0,05, mehr negative Blöcke, Mittel < 0 | „Die doppelte Suche fällt ab Zug 100 gegen die einfache zurück (unter dieser Fortsetzung).“ |
| p < 0,05, mehr positive Blöcke, Mittel > 0 | „Die doppelte Suche spielt ab Zug 100 besser als die einfache (unter dieser Fortsetzung).“ |
| p < 0,05, Vorzeichen und Mittel gegenläufig | „Vorzeichen und Mittelwert ergeben kein einheitliches Urteil.“ |
| sonst | „Ein Unterschied ab Zug 100 ist nicht nachgewiesen.“ Das Intervall nennt, welche mittleren Unterschiede ausgeschlossen sind. Kein „gleich stark“. |

Keine Zwischenauswertung, keine Umfangsanpassung anhand der Ergebnisse.

**Beschreibend, ohne Urteil:**
- **Siege:** Siegrate der doppelten Suche über alle 2460 Partien mit Clopper-Pearson (95 %), getrennt nach Farbe und
  nach t. Je Stellung die Paarbilanz: 5200 gewinnt beide, 2600 gewinnt beide, geteilt; dazu der exakte McNemar-Test
  der beiden diskordanten Zahlen, **nur beschreibend**, weil die Stellungen eines Blocks nicht als unabhängig gelten.
- **Punkte je Farbe:** Mittel von v getrennt danach, ob 5200 Schwarz oder Weiß spielt.
- **Anschluss an die Fortsetzung mit gleichem Budget:** Für t = 0 die Punkte aus Sicht der Seite von B, gepaart je
  Stellung mit dem Wert aus `docs/daten/k3-fortsetzung/` (+0,46 im Mittel), als Blockmittel mit t-Intervall. Das ist
  der Schritt „B-Seite 2600 → 5200 bei A-Seite 2600“, mit anderen Seeds und anderem Harness-Stand.
- Partielänge, Partien am Zuglimit, Dauer je Partie und je Budget.

## 5. Auflösung, vorab gerechnet

Bei 123 nichtneutralen Blöcken braucht der Test mindestens 73 gleiche Vorzeichen. Unter unabhängigen Blöcken und
einem wahren Anteil negativer Blöcke von 55 %, 60 %, 62,5 %, 65 % bzw. 70 % schlägt er mit 19 %, 60 %, 79 %, 92 % bzw.
99,5 % an (exakte Binomialränder 0–50 und 73–123).

**Überschlag, Hypothese:** Die Fortsetzung mit gleichem Budget hatte ein 95-%-Intervall der Breite 4,16 Punkte über
123 Blöcke, also eine Streuung der Blockmittel von rund 11,6 Punkten bei zehn Partien je Block, rund 37 Punkten je
Partie. Ginge der ganze K3-Rückstand (46,9 % Siege) auf das Spiel nach Zug 100 zurück und wären die Punkte normal
verteilt, entspräche das etwa δ ≈ −2,9 Punkten je Partie. Mit e als Mittel zweier Partien und zehn Stellungen je
Block wäre die Streuung der Blockmittel höchstens rund 8,2 Punkte (der Stellungswert fällt heraus, die Rechnung
unterstellt ihn aber nicht), der Anteil negativer Blöcke etwa 64 % und die Trefferquote rund 87 %. Jeder Schritt
dieser Rechnung ist eine Annahme; sie begründet den Umfang, sagt aber kein Ergebnis voraus. Ein Effekt, der nur
teilweise nach Zug 100 liegt, ist entsprechend schwerer zu finden.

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

1. **Farbtausch (Vorschlag: zwei Fortsetzungen je Stellung, §2).** Alternative: nur t = 0, gepaart gegen die
   vorhandene Fortsetzung mit gleichem Budget; 1230 Partien, rund 155 Jobstunden und 8 Stunden, aber etwa die vierfache
   Varianz je Stellung, also deutlich schwächer als die halbe Kostenersparnis.
2. **Endpunkt (Vorschlag: Punkte, Vorzeichentest der Blockmittel, §4).** Er schließt an `docs/k3-zug100.md` an und
   nutzt mehr Information als die Siege. Das K3-Ergebnis selbst ist ein Siegesergebnis; die Siege stehen deshalb
   beschreibend daneben. Alternative: Siege der doppelten Suche je Block als primärer Wert; dann gibt es deutlich mehr
   Nullblöcke und weniger Trennschärfe.
3. **Runnerbudget (§8):** rund 310 Jobstunden, rund 16 Stunden Wanduhrzeit, geschätzt.
