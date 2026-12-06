<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# K3: Wurzeldiagnose – vergleichende Diagnose an der Suchwurzel (Vorabfestlegung)

**Stand: 04.12.2026, vor jeder Umsetzung und jedem Lauf. Status: Entwurf, nicht umgesetzt, nicht gelaufen.**
Hazeberry hat am 04.12.2026 nach dem Ergebnis von K3 A gegen B eine kleine vergleichende Diagnose statt einer weiteren
großen Messung vorgeschlagen und die Auswahl sowie das Kriterium für einen möglichen Bewertungsfehler vorgegeben (§2, §4).
Dieses Doc enthält Vorgaben für Code, Workflow und Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist kein Go
für die Umsetzung und keines für einen Lauf. Es braucht zwei weitere Worte von Hazeberry: eines für die Umsetzung
(§8 Schritt 1), eines für den Lauf (§8 Schritt 2). Punkte mit **Vorschlag** sind vor dem Merge zu entscheiden (§10).
Ergebnisse kommen als Nachtrag darunter; §1 bis §9 werden danach nicht mehr geändert.

Dies ist eine **Diagnose, keine Messung mit Urteil**. Sie liefert Fälle und beschreibende Häufigkeiten, keinen
Nachweis darüber, ob die Bewertung der Engpass ist.

## 1. Anlass und Frage

K3 A gegen B (`docs/k3-a-gegen-b-vorabfestlegung.md`, Lauf 4, Bericht-Lauf 47367320339): Aus den 1230 archivierten
Stellungen nach Zug 100, je zweimal mit getauschten Rollen fortgesetzt, erzielte die Suche mit 5200 Simulationen im
Mittel 1,76 Punkte je Partie weniger als die mit 2600 [−2,95; −0,56], p = 0,0043. Hazeberrys Gegenproben (nachträglich,
nicht vorab festgelegt): Weglassen je eines Seedblocks ergibt −1,90 bis −1,64; Rollentausch −1,67 (5200 auf der
ursprünglichen B-Seite) und −1,84 (A-Seite). Je Stellung (Sicht 5200): beide verloren 298, beide gewonnen 221, geteilt 711.

Die Läufe beantworten damit eine konkrete Frage: Auf den archivierten K3-Stellungen erzielt 5200 nach einem Neustart
ab Zug 101 im Mittel weniger Punkte als 2600. Sie liefern **keinen** Befund dazu, an welchem Zug der Nachteil entsteht
oder ob die Bewertung der Engpass ist (`docs/skalierung.md`: dort als Vermutung geführt). Die Rohdaten enthalten je
Partie nur Endstand, Zugzahl und Dauer, keine Züge und keine Suchdaten.

**Fragen der Diagnose:**
1. Wie oft wählt die Suche mit 2600 aus **identischem Such- und Zufallszustand** einen anderen Zug als die mit 5200
   (Abzweigung), und wie oft ist eine solche Abzweigung **reproduzierbar** budgetbedingt?
2. Wie oft bewertet eine **unabhängige Prüfung** (Fuego) den Zug von 5200 dabei schlechter als den von 2600?
3. Tritt diese Auffälligkeit in Stellungen, die 5200 in beiden Farben verlor, häufiger auf als in Stellungen mit
   geteilten Siegen und in solchen, die 5200 in beiden Farben gewann?

**Grenze:** Engine von `98aa1ad` (SHA-256 `573c3883…c4e0`), die Budgets 5200 und 2600, die Fortsetzungen aus K3 A gegen B
Lauf 4 mit ihren Seeds. Die Diagnose zerlegt die −1,76 Punkte nicht und gibt kein Urteil über das Mittel.

## 2. Auswahl der Stellungen

Drei Schichten nach dem Ausgang in Lauf 4, aus Sicht von 5200:

| Schicht | Stellungen in Lauf 4 | Auswahl (**Vorschlag**) |
|---|---:|---:|
| D: beide verloren | 298 | 12 |
| G: geteilt (ein Sieg, eine Niederlage) | 711 | 12 |
| S: beide gewonnen | 221 | 12 |

Die Schicht G ist die **Vergleichsgruppe**: Ohne sie schaute man nur auf Stellungen, die wegen ihres eindeutigen
Endergebnisses ausgewählt sind. S ist die Gegenrichtung.

**Ziehung, nicht von Hand:** Je Schicht werden die Stellungen nach `sha256("k3-wurzeldiagnose|" + seed + "|" + nr)` (Hex,
aufsteigend) sortiert, die ersten 12 genommen. `seed` und `nr` sind die Kennung der Archivstellung. Die Liste wird vor
dem ersten Spiellauf aus `docs/daten/k3-a-gegen-b/lauf4/` erzeugt und mit dem Umsetzungs-PR eingecheckt.

Je Stellung werden **beide** Fortsetzungen (t = 0 und t = 1) untersucht, also 72 Partien. In G gewinnt 5200 damit je
Stellung genau eine und verliert genau eine Partie.

## 3. Ablauf je Partie

Jede der 72 Partien wird mit ihrem Seed aus Lauf 4 deterministisch nachgespielt (Engine, Konfiguration, Komi und
Zuglimit wie in Lauf 4). Untersucht werden nur die **Züge der Seite mit 5200** ab Zug 101.

**Durchgang 1 (Abzweigungen).** Vor jedem Zug von 5200 wird der vollständige veränderliche Zustand der Engine
gesichert: Zufallsstrom (`zustand()` des Harness), gespeicherter Suchbaum (`_mctsSavedRoot`) und alle weiteren
globalen Zustände, die die Engine von Zug zu Zug trägt. Dann sucht eine **Sonde** mit 2600 aus genau diesem Zustand und
merkt sich ihren Zug. Danach wird der Zustand wiederhergestellt, und der echte Zug mit 5200 wird gesucht und gespielt.
Eine **Abzweigung** liegt vor, wenn die Sonde einen anderen Zug wählt als 5200.

**Pflichtprobe:** Die so nachgespielte Partie muss mit Lauf 4 übereinstimmen (Endstand Schwarz und Weiß, Zugzahl; mehr
hält Lauf 4 nicht fest), und Durchgang 2 muss Zug für Zug dieselbe Zugliste und denselben Endbrett-Hash ergeben wie
Durchgang 1. Weicht eines davon ab, haben die Sonden den Zustand verändert (§6).

**Auswahl der Fälle (Vorschlag: bis zu 4 je Partie).** Aus den Abzweigungen einer Partie werden die nach
`sha256("k3-wurzeldiagnose-fall|" + seed + "|" + nr + "|" + t + "|" + zug)` ersten vier genommen (alle, wenn es weniger sind).

**Durchgang 2 (Reproduktion).** Die Partie wird erneut nachgespielt. An jedem ausgewählten Fall wird der Zustand
gesichert, und beide Budgets suchen aus **demselben Suchbaum** mit R = 8 (**Vorschlag**) festen Zufallszuständen
`mulberry32(29000000 + fall·8 + r)`, r = 0…7, je Budget dieselben acht. Danach wird der Originalzustand
wiederhergestellt; die Pflichtprobe gilt auch hier.

Je Suche werden protokolliert: gewählter Zug, ob er aus der Suche stammt oder aus einer späteren Stufe von `getAIMove`
(Netz, Pass-Regel, Notzug), und für die Wurzelkinder Besuche N und mittlerer Wert Q = W/N.

## 4. Einstufung eines Falls

X sei der Zug von 5200 in der Partie, Y der häufigste Zug von 2600 über die acht Zustände, der nicht X ist (Pass
zählt als Zug).

**Wahl von Y bei Gleichstand.** Haben mehrere Züge außer X bei 2600 dieselbe höchste Häufigkeit, entscheidet in dieser
Reihenfolge: (a) die größere Summe der Wurzelbesuche N dieses Zugs über die acht Suchen mit 2600 (fehlt der Zug an einer
Wurzel, zählt dort 0); (b) der kleinere Punktindex der Engine (`idx`, zeilenweise); Pass zuletzt. Genau dieser Zug geht
an Fuego. Der Bericht nennt je Fall, ob die Regel gebraucht wurde.

1. **Budgeteffekt reproduziert**, wenn 5200 in mindestens 6 der 8 Zustände X wählt **und** 2600 in höchstens 2 der 8.
   Sonst: „nicht reproduziert“ (die Abzweigung hängt am Zufall, nicht am Budget).
2. **Unabhängige Prüfung bewertet X schlechter.** Fuego (r2038, C++14, SHA-256 der Binärdatei wie in
   `docs/k3-fuego.md`) bewertet die Stellung nach X und die nach Y mit dem Messwert aus `docs/k3-fuego.md`
   (`final_score` mit 10 000 Simulationen, Summe von `uct_stat_territory` minus Komi), aus Sicht der Seite mit 5200,
   je mit 4 Seeds (**Vorschlag**), gepaart nach Seed. X gilt als schlechter bewertet, wenn das Mittel der vier
   Differenzen (X − Y) **unter −1,0 Punkten** liegt **und** mindestens 3 der 4 Differenzen negativ sind.
3. **Einstufung** (nur wenn 1 und 2 zutreffen). Q(X) und Q(Y) sind über die acht Suchen mit 5200 gepoolt:
   Q = ΣW / ΣN des jeweiligen Wurzelkinds.
   - **Ursache anhand von Q nicht einzuordnen**, wenn Q(X) oder Q(Y) fehlt (der Zug ist in keiner der acht Suchen ein
     Wurzelkind mit N ≥ 1) **oder** X in mindestens 5 der 8 Suchen mit 5200 nicht aus der Suche stammt, sondern aus
     einer späteren Stufe von `getAIMove` (Pass-Regel, Netz, Notzug). Q beschreibt die Wahl dann nicht. Budgeteffekt
     und Fuegos schlechtere Bewertung stehen trotzdem fest; der Fall zählt in die Hauptgröße (§5).
   - sonst **möglicher Bewertungsfehler**, wenn Q(X) > Q(Y) (die Engine hält X für besser, Fuego für schlechter);
   - sonst **möglicher Auswahlfehler**, Q(X) ≤ Q(Y) und X trotzdem gewählt (Wahl über Besuche, nicht über den Wert).

   Trifft 1 zu, 2 aber nicht: „budgetbedingt, nicht als schlechter geprüft“. Trifft 1 nicht zu: „nicht reproduziert“.

Ein Zug wird **nur** unter diesen Bedingungen als möglicher Bewertungsfehler eingestuft. Auch dann bleibt es ein
„möglicher“: Fuego ist eine Schätzung, kein Orakel.

## 5. Auswertung (beschreibend, kein Urteil)

Je Schicht D, G, S, mit Clopper-Pearson-Intervallen (95 %):
- Abzweigungen je Zug von 5200 (Anteil);
- Anteil der Fälle mit reproduziertem Budgeteffekt;
- Anteil der Fälle mit reproduziertem Effekt **und** schlechterer Bewertung durch Fuego (**Hauptgröße der Diagnose**),
  aufgeteilt in möglichen Bewertungsfehler, möglichen Auswahlfehler und „Ursache anhand von Q nicht einzuordnen“;
- dieselben Anteile je Partie (Fälle einer Partie sind nicht unabhängig): Zahl der Partien mit mindestens einem Fall;
- Zugnummern der eingestuften Fälle (101–150, 151–200, 201–300, über 300) und Fuegos Punktdifferenz je Fall;
- Partien in D ohne einen einzigen eingestuften Fall.

**Lesart, vorab festgelegt.** d, g, s seien die Hauptgröße in D, G, S. Die drei Aussagen schließen sich aus und decken
jeden Ausgang ab:
- **Hinweis auf eine budgetspezifische Schwäche**, wenn d > g und d > s;
- **kein Hinweis**, wenn g ≥ d;
- **gemischtes Muster**, wenn d > g und d ≤ s (Beispiel: D 20 %, G 10 %, S 25 %). Die Auffälligkeit ist dann bei
  eindeutigem Ausgang häufiger als bei geteiltem, aber nicht spezifisch für die Niederlagen von 5200.

Hat eine Schicht keinen einzigen Fall, ist ihre Hauptgröße nicht bestimmt; der Bericht nennt dann „Lesart nicht
bestimmbar“ mit der Schicht. Bei 12 Stellungen je Schicht sind das Hinweise, keine Nachweise; überlappende Intervalle
werden genannt. Kein Signifikanztest entscheidet.

## 6. Gültigkeit

Zwei Zustände: gültig, oder KEIN URTEIL mit Grund (der Bericht-Job wird rot). KEIN URTEIL, wenn:
1. eine Partie fehlt, doppelt ist oder falsch zugeordnet;
2. eine Partie in Durchgang 1 oder 2 die Pflichtprobe aus §3 verfehlt;
3. Prüfsumme der Engine oder der Fuego-Binärdatei falsch, Startbrett-Hash falsch, Anomalie oder Aufgabe;
4. eine Suche nicht genau ihre Simulationszahl hatte (2600 bzw. 5200);
5. ein ausgewählter Fall nicht vollständig ist (8 Zustände je Budget, 4 Fuego-Seeds je Zug, Fuego-Brett-Hash stimmt);
6. eine Partie nicht den Commit des Berichts trägt (`--commit`, wie in K3 A gegen B).

## 7. Umsetzung (Vorgaben für Schritt 1)

- **Keine Änderung an der Engine.** Gespielt wird `98aa1ad:index.html` per `git show`, gebunden über den SHA-256.
- Harness: neuer Schalter (z. B. `--k3-sonde`), der Sichern, Sonde und Wiederherstellen ausführt und die Züge der Partie
  sowie die Wurzeldaten schreibt. Ohne Schalter bleibt die Ausgabe **bytegleich** (Test gegen den Harness-Stand vor der
  Änderung, wie in `tests/k3-a-gegen-b.js`). Den Zugriff auf `_mctsSavedRoot` und weitere Globals holt sich der Harness über den
  angehängten Ausleseweg wie in `tests/rahmen.js`, nicht über eine Änderung des Engine-Codes.
- Welche globalen Zustände die Engine zwischen Zügen trägt, wird vor dem Schreiben vollständig aufgelistet. Die
  Pflichtprobe aus §3 ist die Absicherung dafür, dass nichts fehlt.
- Namen durchgängig `k3-wurzeldiagnose`: `k3-diagnose.yml`, `auswertung/k3-diagnose.js` und `tests/k3-diagnose.js`
  gehören zur Aufbauprüfung der 123 K3-Artefakte und bleiben unverändert, damit jene Auswertung reproduzierbar bleibt.
- `auswertung/k3-wurzeldiagnose.js` mit `auswahl`, `lauf`, `fuego`, `bericht`; Tests in `tests/k3-wurzeldiagnose.js` (Ziehung,
  Einstufung an Attrappen einschließlich fehlendem Q und Gleichstand bei Y, Lesart einschließlich gemischtem Muster, jede Ungültigkeitsregel, kurze echte Partie mit wenigen Sims inkl. Pflichtprobe, Workflow).
- Workflow `.github/workflows/k3-wurzeldiagnose.yml`, Muster wie `k3-a-gegen-b.yml`: Matrix über die 72 Partien,
  Fuego-Binärdatei aus dem Artefakt von Lauf 40671405713, `bericht` gebunden an die genannte Run-ID und ihren Commit,
  Ergebnisse auf `ergebnisse/k3-wurzeldiagnose-lauf<N>`.

## 8. Ablauf und Dauer

1. Go für die Umsetzung → PR mit Code, Tests, Auswahlliste → grüne CI → Merge.
2. Go für den Lauf → ein Spiellauf (72 Jobs) → `bericht` → Ergebnis-PR mit Nachtrag.

Dauer geschätzt aus Lauf 4 (7,15 min je Partie, im Mittel 372 Züge): Durchgang 1 rund 10 min je Partie (Sonde mit 2600
an jedem Zug von 5200), Durchgang 2 rund 8 min plus 4 Fälle × 16 Suchen, Fuego 4 Fälle × 2 Züge × 4 Seeds zu je rund
5 s. Zusammen rund 20 bis 25 min je Partie, **rund 25 bis 30 Jobstunden**, bei 20 gleichzeitigen Jobs rund 1½ Stunden
Wanduhrzeit. Das ist eine Schätzung, kein Messwert.

## 9. Grenzen

- **Kleine Zahl:** 36 Stellungen, höchstens 288 Fälle, Fälle einer Partie hängen zusammen. Die Diagnose findet Fälle und
  Häufigkeitsmuster, sie weist nichts nach.
- **Auswahl nach Ausgang:** D und S sind nach dem Endergebnis ausgewählt; nur der Vergleich mit G macht eine
  Auffälligkeit deutbar.
- **Zustand mit Vorgeschichte:** Die Sonde mit 2600 startet aus dem Baum, den 5200 in den Zügen davor aufgebaut hat. Sie
  misst den Budgeteffekt **eines** Zugs bei gleicher Vorgeschichte, nicht den aufsummierten Effekt einer ganzen Partie
  mit 2600.
- **Fuego ist ein Schätzer.** Sein Gebietsmesswert hängt von Fuegos eigenen Simulationen ab; in `docs/k3-fuego.md` wich
  er von ausgespielten Endständen im Mittel um −1,35 Punkte [−3,30; +0,60] ab. Eine Abweichung zwischen Fuego und der
  Engine ist kein Beweis für einen Fehler der Engine.
- **Bewertungs- gegen Auswahlfehler:** Q an der Wurzel mischt Bewertung, Rollouts und Rückpropagation. Die Trennung über
  Q ist eine Faustregel; „möglicher Bewertungsfehler“ heißt nicht, dass die Bewertungsfunktion allein verantwortlich ist.
- **Viele kleine Abzweigungen:** Ein Nachteil, der aus vielen kleinen, einzeln unauffälligen Abweichungen entsteht,
  erscheint hier als Partien in D ohne eingestuften Fall. Das wäre selbst ein Befund, aber kein Nachweis dafür.
- Ob die Bewertung allgemein der Engpass ist (`docs/skalierung.md`), beantwortet diese Diagnose nicht.

## 10. Vor dem Merge zu entscheiden

1. **Umfang (Vorschlag: 12 Stellungen je Schicht, beide Fortsetzungen, bis zu 4 Fälle je Partie).** Mehr Stellungen
   machen die Schichtvergleiche schärfer; die Kosten wachsen etwa linear (rund 0,8 Jobstunden je Stellung).
2. **Reproduktion (Vorschlag: R = 8, Schwellen 6 von 8 und höchstens 2 von 8).**
3. **Fuego-Prüfung (Vorschlag: 4 Seeds, Mittel unter −1,0 Punkten und mindestens 3 von 4 negativ).** Die Schwelle
   von 1,0 Punkten ist gesetzt, nicht aus Daten abgeleitet; die Streuung von Fuegos Messwert zwischen Seeds ist für
   einzelne Stellungen nicht gemessen. Alternative: zuerst eine kurze Probe zur Streuung (eigener Schritt mit Go).

## Nachtrag: Korrekturen vor der Umsetzung (04.12.2026)

Nach Hazeberrys Durchsicht, vor jeder Umsetzung und jedem Lauf:
- §4: eigene Einstufung „Ursache anhand von Q nicht einzuordnen“, wenn Q(X) oder Q(Y) fehlt oder X überwiegend aus
  einer späteren Stufe von `getAIMove` stammt; Q über die acht Suchen gepoolt; feste Regel für Y bei Gleichstand.
- §5: dritte Lesart „gemischtes Muster“, damit jeder Ausgang vorab gedeutet ist; „Lesart nicht bestimmbar“ bei einer
  Schicht ohne Fall.
- §7 und Dateiname: durchgängig `k3-wurzeldiagnose`, weil `k3-diagnose.yml`, `auswertung/k3-diagnose.js` und
  `tests/k3-diagnose.js` zur Aufbauprüfung gehören. Das Doc heißt jetzt `docs/k3-wurzeldiagnose-vorabfestlegung.md`;
  die Hash-Präfixe der Ziehung lauten entsprechend. Die ursprünglichen Namen waren mein Fehler; ich hatte nicht
  geprüft, ob sie belegt sind.

## Nachtrag: Entscheidungen und Umsetzung (04.12.2026)

Hazeberry hat am 04.12.2026 das Go für die Umsetzung gegeben, §10 wie vorgeschlagen: 12 Stellungen je Schicht, bis zu
vier Fälle je Partie, R = 8 mit den Schwellen 6 von 8 und höchstens 2 von 8, Fuego mit 4 Seeds, Mittel unter −1,0 und
mindestens 3 von 4 negativ. Das ist kein Go für den Lauf.

Umsetzung, wo §3 und §4 Einzelheiten offenlassen:
- **Auswahl:** `docs/daten/k3-wurzeldiagnose/auswahl.json`, erzeugt mit `node auswertung/k3-wurzeldiagnose.js auswahl` aus
  den Rohdaten von Lauf 4 (`rohdaten.tar.gz` auf `ergebnisse/k3-a-gegen-b-lauf4`, Commit `a0631bfe…`, SHA-256
  `2300763a…`). Die Schichten haben dort 298, 711 und 221 Stellungen wie im Bericht. Der Test erzeugt die Liste aus den
  Rohdaten neu und verlangt Gleichheit.
- **Sichern und Wiederherstellen** (`auswertung/k3-wurzeldiagnose-sonde.js`): alle 140 Top-Level-Bindungen der drei
  Engine-Skripte von `98aa1ad` (58 `let`, 82 `const`), dazu `PARAMS`, die Felder von `policyNet` und beide Zufallsströme des
  Harness. Die Liste ist fest; der Test leitet sie aus dem Quelltext neu ab und verlangt Gleichheit. Ein `let`, das auf
  einen `const`-Puffer zeigt (etwa `_infMap`), bleibt ein Verweis.
- **Wurzeldaten** ohne Änderung der Engine: Hüllen um `_mctsWurzelKinder` (liefert das Kinder-Array der Wurzel, das die
  Suche fortschreibt) und `mctsPUCT` (Suchzug); sie rufen das Original und geben dessen Wert unverändert zurück. Die
  Hüllen gibt es nur mit `--k3-sonde`; ohne den Schalter ist die Ausgabe des Harness Byte für Byte die von vorher (Test).
- **Pflichtprobe, zusätzlich zu §3:** An jedem Fall sucht vor den 16 Suchen eine **Kontrollsuche** mit 5200 und dem
  ursprünglichen Zufallszustand. Sie muss denselben Zug und dieselben Wurzeldaten (N, W je Kind) ergeben wie die echte
  Suche danach; sonst KEIN URTEIL (§6.2). Damit ist das Wiederherstellen an jedem Fall direkt geprüft, nicht nur über den
  Partieverlauf.
- **Seeds:** Fallnummer = Partie · 4 + k (k = Rang des Falls in der Hash-Reihenfolge). Zufallszustand der Suche r:
  29 000 000 + Fall · 8 + r (wie §3). Fuego-Seed j: 29 100 000 + Fall · 4 + j, für X und Y derselbe.
- **Fuego** nur für Fälle mit einem Y (wählt 2600 in allen acht Zuständen X, gibt es keines; der Fall ist dann
  „nicht reproduziert“). Fuegos Brett wird je Bewertung gegen das selbst nachgespielte Brett geprüft.
- **Gültigkeit, nach Hazeberrys Durchsicht ergänzt (§6.1, §6.5):** Jeder Zug in Zugliste, Sonden, Wiederholungssuchen,
  Kontroll- und echter Suche sowie jedes Wurzelkind muss ein Feld 0…360 oder −1 (Pass) sein, und zwar ein auf dem Brett
  vor dem Zug spielbares (frei oder Pass); ebenso Y. Die Zugliste muss sich ab dem Präfix nachspielen lassen und das
  gemeldete Endbrett ergeben. N der Wurzelkinder ist ganzzahlig ≥ 0, W endlich. Durchgang 2 muss `seed0` = 29 000 000
  tragen, Durchgang 1 keinen. Sonst KEIN URTEIL.
- **„Nicht aus der Suche“** (§4.3) zählt die Suchen mit 5200, die X wählen und deren Zug nicht der Suchzug von `mctsPUCT`
  ist; ein Pass stammt nie aus der Suche.
- Workflow `.github/workflows/k3-wurzeldiagnose.yml`: `spielen` (72 Jobs, Zeitlimit 150 min), dann `bericht` mit der
  Run-ID des Spiellaufs; der Bericht verlangt denselben Commit, sammelt nur die Artefakte dieses Laufs und prüft ihre
  Prüfsummen. Fuego kommt aus dem Artefakt von Lauf 40671405713 (gültig bis 26.01.2027), Zip und Binärdatei über SHA-256
  geprüft.

Lokal gelaufen sind nur die Tests, darunter kurze echte Partien mit 12 und 6 Simulationen bis Zug 130: Durchgang 1 und 2
ergeben dieselbe Partie wie ohne Sonde, die Kontrollsuchen gleichen der echten Suche. Mit 5200 und 2600 ist noch nichts
gelaufen; die Dauer bleibt die Schätzung aus §8.

## Nachtrag: Ergebnis Lauf 2 (04.12.2026)

**Lauf.** Go von Hazeberry am 04.12.2026, auf dem Messbranch `claude/k3-wurzeldiagnose-messung` (Commit `5192a103`,
gleich `main` nach #431). Spiellauf 47411806665 von 19:46 bis 21:24 UTC: 72 von 72 Jobs erfolgreich, nichts
wiederholt, im Mittel 22,7 Minuten je Partie. Bericht-Lauf 47428546715 (Lauf 2 des Workflows) auf demselben Commit.
Daten: [`docs/daten/k3-wurzeldiagnose/lauf2/`](daten/k3-wurzeldiagnose/lauf2/).

**Gültig.** Keine Regel aus §6 griff. Alle 72 Partien ergaben in Durchgang 1 und 2 Endstand und Zugzahl von Lauf 4 und
Zug für Zug dieselbe Zugliste; an allen 287 Fällen glich die Kontrollsuche der echten Suche in Zug und Wurzeldaten.

**Lesart (§5): kein Hinweis.** Die Hauptgröße liegt bei geteilten Siegen (5,2 %) höher als bei Doppelniederlagen (4,2 %).

| | D (beide verloren) | G (geteilt) | S (beide gewonnen) |
|---|---|---|---|
| Abzweigungen je Zug von 5200 | 402/3313 = 12,1 % [11,0; 13,3] | 345/3290 = 10,5 % [9,5; 11,6] | 391/3253 = 12,0 % [10,9; 13,2] |
| Fälle | 96 | 96 | 95 |
| Budgeteffekt reproduziert | 20 = 20,8 % [13,2; 30,3] | 28 = 29,2 % [20,3; 39,3] | 24 = 25,3 % [16,9; 35,2] |
| **Hauptgröße** | **4 = 4,2 %** [1,1; 10,3] | **5 = 5,2 %** [1,7; 11,7] | **8 = 8,4 %** [3,7; 15,9] |
| davon möglicher Bewertungsfehler | 4 | 4 | 5 |
| davon möglicher Auswahlfehler | 0 | 1 | 3 |
| davon Ursache anhand von Q nicht einzuordnen | 0 | 0 | 0 |
| budgetbedingt, nicht als schlechter geprüft | 16 | 23 | 16 |
| nicht reproduziert | 76 | 68 | 71 |
| Partien mit mindestens einem Fall der Hauptgröße | 4 von 24 | 4 von 24 | 6 von 24 |

Intervalle 95 %, Clopper-Pearson; Fälle einer Partie sind nicht unabhängig. 20 der 24 Partien in D haben keinen Fall der
Hauptgröße. Die Fälle der Hauptgröße liegen zwischen Zug 108 und 254; Fuego bewertet X dort um 1,03 bis 9,02 Punkte
schlechter als Y. Einzelfälle und Zugbereiche stehen in `bericht.md`.

**Beobachtungen, ohne Anspruch.**
- In 10 bis 12 % der Züge von 5200 hätte 2600 aus demselben Zustand anders gezogen. Rund drei Viertel dieser
  Abzweigungen ließen sich über acht Zufallszustände nicht als Budgeteffekt reproduzieren; sie hängen am Zufallsstrom.
- Reproduziert und von Fuego schlechter bewertet sind 17 von 287 Fällen, in allen drei Schichten ähnlich selten. Eine
  Häufung einzelner budgetbedingter, schlechter bewerteter Züge bei den Doppelniederlagen zeigt die Diagnose nicht.
- Die Trennung von Bewertungs- und Auswahlfehler steht auf schmalen Abständen: Q(X) und Q(Y) liegen bei den
  eingestuften Fällen meist nur wenige Tausendstel auseinander (§9, Faustregel).
- Wie oft Fuego bei reproduzierten Fällen umgekehrt X besser bewertet, ist nicht vorab festgelegt und nicht ausgewertet;
  ohne diese Gegenrichtung fehlt ein Vergleichsmaß für die 17 Fälle.

**Was das heißt und was nicht.** Bei 12 Stellungen je Schicht ist „kein Hinweis“ kein Nachweis, dass es keine
budgetspezifische Schwäche gibt. Gemessen ist: Einzelne, über Zufallszustände stabile und von Fuego als schlechter
bewertete Abweichungen von 5200 sind selten und bei Doppelniederlagen nicht häufiger als bei geteilten Siegen. Dass die
−1,76 Punkte aus Lauf 4 eher aus vielen kleinen, einzeln unauffälligen Abweichungen entstehen, ist damit vereinbar,
aber eine Hypothese (§9). Ob die Bewertung der Engpass ist, beantwortet die Diagnose nicht.

## Nachtrag: Gegenrichtung der Fuego-Prüfung (04.12.2026; nachträglich, beschreibend)

**Nicht vorab festgelegt.** Auf Hazeberrys Wunsch nach dem Ergebnis von Lauf 2 gerechnet, nur auf den vorhandenen Daten
(`docs/daten/k3-wurzeldiagnose/lauf2/rohdaten.tar.gz`), ohne neuen Lauf; Skript
`auswertung/k3-wurzeldiagnose-gegenrichtung.js`, die Zahlen prüft `tests/k3-wurzeldiagnose.js`. Zweck: erkennen, ob
Fuego in einer Schicht überwiegend dieselbe Zugwahl bevorzugt oder ob sich deutliche Bewertungen in beide Richtungen
verteilen.

**Regel.** Die Schwelle aus §4 spiegelbildlich. Ein reproduzierter Fall zählt als **besser bewertet**, wenn die mittlere
Differenz 5200er-Zug minus 2600er-Alternative aus Sicht der ziehenden Seite über +1,0 Punkten liegt und mindestens drei
der vier gepaarten Seed-Differenzen positiv sind; als **schlechter bewertet** wie in §4 (unter −1,0, mindestens drei
negativ); sonst **keine** der beiden Schwellen erreicht. Nenner für alle drei: reproduzierte Fälle mit vollständigem
Fuego-Vergleich. Jeder reproduzierte Fall hatte einen vollständigen Vergleich.

| Schicht | Nenner | besser bewertet | schlechter bewertet | keine Schwelle erreicht |
|---|---:|---|---|---|
| D (Doppelniederlagen) | 20 | 6 = 30,0 % [11,9; 54,3] | 4 = 20,0 % [5,7; 43,7] | 10 = 50,0 % [27,2; 72,8] |
| G (geteilte Siege) | 28 | 18 = 64,3 % [44,1; 81,4] | 5 = 17,9 % [6,1; 36,9] | 5 = 17,9 % [6,1; 36,9] |
| S (Doppelsiege) | 24 | 13 = 54,2 % [32,8; 74,4] | 8 = 33,3 % [15,6; 55,3] | 3 = 12,5 % [2,7; 32,4] |

Intervalle 95 %, Clopper-Pearson; Fälle einer Partie sind nicht unabhängig. „Schlechter bewertet“ ist die Hauptgröße
aus dem Ergebnis von Lauf 2.

**Beobachtungen, ohne Anspruch.** Über alle Schichten bewertet Fuego den 5200er-Zug in 37 von 72 reproduzierten Fällen
besser und in 17 schlechter; deutliche Bewertungen gibt es in beide Richtungen, in keiner Schicht überwiegt „schlechter“.
In G und S bevorzugt Fuego überwiegend die Wahl von 5200. In D ist „besser“ mit 30 % am seltensten, und die Hälfte der
Fälle erreicht keine Schwelle; die Intervalle sind breit und überlappen mit G und S, ein belastbarer Unterschied ist das
nicht. Das spricht nicht für gehäufte, von Fuego klar schlechter bewertete Züge von 5200 bei Doppelniederlagen; ob das
seltenere „besser“ in D etwas bedeutet, bleibt offen. Fuegos Gebietswert ist selbst eine Schätzung, seine Streuung je
Stellung ist nicht gemessen.

**„Keine Schwelle erreicht“ aufgeteilt (Archivrechnung auf Hazeberrys Wort, nachträglich).** Ein Fall ohne Richtung kann
ein Mittel innerhalb ±1 Punkt haben oder ein Mittel außerhalb, dem die drei gleichgerichteten Seeds fehlen. Ein Mittel
nahe null heißt zudem nicht, dass Fuego beide Züge bei jedem Seed ähnlich bewertet (+8, +8, −8, −8 ergibt ebenfalls
null); deshalb stehen hier alle vier Differenzen (X − Y, Sicht der ziehenden Seite, auf zwei Stellen gerundet).

| Schicht | Partie | Zug | Differenzen X − Y je Seed | Mittel | positiv | negativ | Art |
|---|---:|---:|---|---:|---:|---:|---|
| D | 7 | 284 | +0,11 −0,36 −0,21 +0,07 | −0,10 | 2 | 2 | Mittel innerhalb ±1 |
| D | 11 | 266 | +0,11 −0,76 −0,16 −0,69 | −0,38 | 1 | 3 | Mittel innerhalb ±1 |
| D | 12 | 135 | −2,21 +0,28 +0,33 −0,36 | −0,49 | 2 | 2 | Mittel innerhalb ±1 |
| D | 12 | 319 | −0,06 −0,01 −0,03 −0,00 | −0,03 | 0 | 4 | Mittel innerhalb ±1 |
| D | 14 | 311 | +0,27 +0,39 +0,30 +0,27 | +0,31 | 4 | 0 | Mittel innerhalb ±1 |
| D | 15 | 332 | +0,00 +0,01 −0,01 +0,00 | +0,00 | 1 | 1 | Mittel innerhalb ±1 |
| D | 17 | 318 | −0,93 −0,97 −0,92 −0,99 | −0,95 | 0 | 4 | Mittel innerhalb ±1 |
| D | 18 | 304 | +0,00 +0,00 +0,00 +0,00 | +0,00 | 0 | 0 | Mittel innerhalb ±1 |
| D | 19 | 371 | +0,00 +0,00 +0,00 +0,00 | +0,00 | 0 | 0 | Mittel innerhalb ±1 |
| D | 21 | 117 | +1,30 −0,71 −0,50 +0,39 | +0,12 | 2 | 2 | Mittel innerhalb ±1 |
| G | 28 | 156 | +0,04 +1,50 −0,98 −1,16 | −0,15 | 2 | 2 | Mittel innerhalb ±1 |
| G | 43 | 350 | +0,00 +0,02 +0,03 +0,03 | +0,02 | 3 | 0 | Mittel innerhalb ±1 |
| G | 46 | 402 | −0,07 +0,00 +0,02 −0,08 | −0,03 | 1 | 2 | Mittel innerhalb ±1 |
| G | 47 | 123 | +0,80 +0,27 +0,59 −1,17 | +0,12 | 3 | 1 | Mittel innerhalb ±1 |
| G | 47 | 273 | +0,15 +0,14 +1,13 −0,19 | +0,31 | 3 | 1 | Mittel innerhalb ±1 |
| S | 59 | 101 | +0,50 −1,25 −1,37 +0,37 | −0,43 | 2 | 2 | Mittel innerhalb ±1 |
| S | 64 | 281 | −0,15 −0,07 −0,07 −0,35 | −0,16 | 0 | 4 | Mittel innerhalb ±1 |
| S | 71 | 301 | −0,03 +0,00 −0,00 −0,02 | −0,01 | 1 | 3 | Mittel innerhalb ±1 |
Alle 18 Fälle ohne Richtung, auch alle 10 in D, haben ein Mittel innerhalb ±1; keiner liegt außerhalb mit uneinigen
Seeds. In D sind auch die einzelnen Differenzen klein: 38 der 40 liegen innerhalb ±1, die größten sind −2,21 und +1,30.
Fuego bewertet beide Züge an diesen Stellen also auch je Seed ähnlich. Die Differenzen wechseln in einigen Fällen das
Vorzeichen (etwa Partie 12, Zug 135, und Partie 21, Zug 117, je zwei positiv und zwei negativ); ihr Betrag bleibt bei 38
von 40 Seed-Vergleichen innerhalb eines Punkts. Große Ausschläge, die sich im Mittel aufheben, erklären das Muster hier
kaum. Partie 12 trägt zwei der zehn Fälle. Das erklärt die Kategorie „keine Richtung“ in dieser Stichprobe, nicht den
Rückstand aus Lauf 4.

**Einordnung (Hazeberry, 04.12.2026).** Die 20 reproduzierten Fälle in D liefern wenig Unterstützung für die konkrete
Erklärung, dass Fuego den 5200er-Zug bei Doppelniederlagen besonders häufig schlechter bewertet; selbst dort bewertet
Fuego ihn häufiger besser als schlechter (6 zu 4). Am deutlichsten hebt sich D durch die Fälle ohne Richtung ab
(10 von 20 gegenüber 5 von 28 und 3 von 24); das ist ein nachträglicher Hinweis, kein Befund: Die Intervalle aller drei
Schichten überlappen (D und S etwa im Bereich 27,2 bis 32,4 %), aus der Überlappung einzelner Intervalle folgt ohnehin
kein Urteil über einen Gruppenunterschied, und mehrere Fälle stammen aus derselben Partie. Die Aussage gilt nur für die
ausgewählten Abzweigungen mit reproduziertem Budgeteffekt, und Fuego schätzt den Wert eines einzelnen Zugs. Die
allgemeinere Hypothese eines Bewertungsengpasses bleibt offen. Der Rückstand von −1,76 Punkten je Partie
[−2,95; −0,56] aus Lauf 4 steht auf eigener Datengrundlage; seine Ursache ist mit dieser Diagnose weiter offen.

**Korrektur einer eigenen Aussage.** Im Nachtrag „Ergebnis Lauf 2“ steht, die nicht reproduzierten Abzweigungen
„hängen am Zufallsstrom“. Das geht zu weit. Gemessen ist nur: Bei 76 von 96 Fällen in D (68 in G, 71 in S) wurde das
festgelegte Reproduktionskriterium (6 von 8 und höchstens 2 von 8) verfehlt. Darunter kann auch ein schwächerer
Budgeteffekt sein. Außerdem erfasst die Diagnose nur Stellen, an denen die beiden Budgets im ersten Durchgang
verschiedene Züge wählten.
