<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Aufgabe nach Q: Hätte der Aufgebende noch gewonnen? (Vorabfestlegung)

**Stand: 17.12.2026, vor jeder Umsetzung und jedem Lauf. Status: festgelegt, nicht umgesetzt, nicht gelaufen.**

Hazeberry hat am 17.12.2026 Go für diese Vorabfestlegung gegeben, als eigenen Dokumentations-PR, und dabei die Eckpunkte aus §3
bis §5 vorgegeben. Das Doc enthält Vorgaben für Werkzeug, Workflow und Auswertung; Hazeberry liest es vor dem Merge. Der Merge
ist kein Go für die Umsetzung und keines für einen Lauf. Danach braucht es drei weitere Worte: für die Umsetzung (§9 Schritt 1),
für die Reproduktionsprobe (Schritt 2) und für den Hauptlauf (Schritt 3, erst nach einem Review des konkreten Aufbaus). Ergebnisse
kommen als Nachtrag darunter; §1 bis §10 werden danach nicht mehr geändert.

## 1. Anlass: drei bestätigte Befunde

Ein Bughunt-Report (zweite Runde, 16./17.12.2026) nennt drei Fehler. Ich habe alle drei am Code von `main` `bf9cd7c` bestätigt,
nur durch Lesen. Die Zahlen des Reports sind im Container entstanden und deshalb explorativ.

1. **Ein Pass unterbricht die Aufgabeserie nicht.** `_hopelessStreak` wird nur im MCTS-Zweig geändert, wenn die KI einen Stein
   setzt (`index.html`, Aufgabeprüfung in `_getAIMoveKern`). Jeder Pass lässt den Zähler stehen.
   - Der Report zählt in den 1 000 Partien der Komi-Untersuchung 37 Q-Aufgaben mit mindestens einem Pass unter den vier
     vorherigen eigenen Zügen.
   - **Ein eigener Fehler.** Er wird hier dokumentiert, nicht behoben; eine Korrektur braucht eine eigene Festlegung.
2. **„Rückgängig“ verfälscht die Serie.** `undo()` erreicht den Worker nicht, dessen Zähler laufen weiter.
   - Das behandelt die eigene Festlegung `docs/undo-aufgabeserie-vorabfestlegung.md`.
3. **RAVE zählt frühere Züge mit.** Die AMAF-Sammlung nimmt alle Züge des Baumpfads, auch die vor dem jeweiligen Knoten; der
   Kommentar sagt „später“.
   - Laut Report sind 4 von 108 246 Aktualisierungen betroffen, und die Korrektur ändert keinen Zug.
   - **Nur dokumentiert**, keine Änderung.

Dazu kommt die eigentliche Frage dieser Festlegung. Der Report hat zwei Q-Aufgaben aus der Komi-Untersuchung im Container
fortgespielt. In beiden gewann der Aufgebende (Weiß) ohne Aufgabe:

| Seed | Aufgabe | Endstand ohne Komi | mit Komi 7,5 | Q bei der Aufgabe |
|---|---|---:|---:|---:|
| 29600017 | Weiß, Zug 302 | Weiß −3 | Weiß +4,5 | −0,97 |
| 29600587 | Weiß, Zug 306 | Weiß −5 | Weiß +2,5 | −0,99 |

**Das sind zwei gezielt ausgewählte Fälle.** Wie häufig die Q-Aufgabe Siege verschenkt, ist offen. Außerdem sind die
Fortsetzungen nicht reproduzierbar belegt (§3).

**Stand am Code.** `resignAreaMargin` ist −1. Damit ist die Gebietsprüfung abgeschaltet, und Q entscheidet allein über die
Aufgabe; der Kommentar an der Aufgabestelle („die Gebietsschätzung muss zustimmen“) ist veraltet. Die Engine kennt kein Komi.
Q stammt aus der Blattbewertung, in die der Gefangenenterm eingeht (`captureWeight` 20, `captureCap` 0 = ohne Obergrenze,
`mctsValueScale` 200).

## 2. Frage und konkurrierende Hypothesen

**Frage:** Wie oft hätte der Aufgebende eine Partie gewonnen, die er nach Q aufgegeben hat, wenn an der Aufgabestellung nur die
Aufgabe unterdrückt und die Partie ausgespielt worden wäre?

**Konkurrierende Hypothesen**, keine wird vorab bevorzugt:
- **H-K (Komi):** Q bewertet ohne Komi, also sieht Weiß sich systematisch zu schlecht. Fehlaufgaben wären dann vor allem weiße
  Aufgaben in Partien, die nur das Komi entscheidet.
- **H-G (Gefangenenterm):** Der Gefangenenterm treibt die Blattbewertung, unabhängig vom Gebiet. Ein Rückstand von 3 bis 5 Punkten
  ohne Komi erklärt kein Q von −0,97 bis −0,99. Bei Seed 29600017 beträgt der Gefangenenunterschied an der Aufgabestellung aus
  weißer Sicht −240 Bewertungseinheiten (laut Review).

Beide können zugleich wirken. **Diese Messung entscheidet nicht zwischen ihnen.** Sie liefert beschreibende Größen, an denen
sich beide prüfen lassen (§5). Eine kausale Aussage bräuchte einen Eingriff mit eigener Festlegung.

Die Verteilung der Aufgaben auf die Farben (Weiß 388, Schwarz 234) ist für sich **kein Hinweis** auf H-K. Weiß kann öfter
tatsächlich verloren gewesen sein. Erst die Gewinnquote je Farbe nach der Aufgabe sagt etwas.

## 3. Material und Messstand

- **Quelle:** `docs/daten/komi-aufgabe/lauf1/partien.jsonl.gz` (Lauf 48661042502). Darin stehen je Partie Seed, Zugfolge mit
  Farbe, Zugzahl, Aufgebender, Begründung (`grund`), Brett-Hash der Endstellung (bei Aufgabe: Aufgabestellung) und Gefangene.
  Die SHA-256 der Datei steht im Bericht.
- **Umfang:** **alle 622 Q-Aufgaben**, erkannt an `grund` mit Anfang „Q “. Schwarz 234, Weiß 388; es gab keine strukturelle
  Aufgabe. Weicht die Zahl ab, ist der Lauf ungültig.
- **Messstand `ec417085a1f5f9ed5911099210384cfacdb950e5`:** `index.html` und `ab-harness.js` dieses Commits, beide per `git show`,
  beide mit SHA-256 im Bericht. Heutiges `main` scheidet aus. Seit #535 ist `netzTopSchutz` 1, und es gibt weitere Änderungen;
  die Partien liefen dann anders.
- **Bedingungen wie damals:** ein eigener Prozess je Partie, `--games 1 --seed <Seed> --budget 250 --A mctsFixedSims=120
  --B mctsFixedSims=120`, Komi 7,5, ohne Vorgabe. Einziger Unterschied ist das Zuglimit (§6).

**Warum nicht ab der Aufgabestellung weiterspielen:** Das Archiv enthält weder den Zustand des Zufallsgenerators noch den
wiederverwendeten Suchbaum. Derselbe Seed stellt beides nur her, wenn die Partie vom ersten Zug an nachgespielt wird.

**Warum nicht `resignEnabled@N=0`:** Das Harness verwirft bei jedem Wechsel der Konfiguration den gespeicherten Suchbaum
(`ab-harness.js`, „Phasenwechsel“: `if (ms.sig !== null && ms.sig !== sig) { ms.root = null; … }`). Ein Umschaltzug änderte also
genau den Zustand, der erhalten bleiben soll.

## 4. Der Eingriff

Vorgabe für die Umsetzung. Hazeberry hat sie in den Eckpunkten so festgelegt.

1. **Werkzeug-Kopie der Engine.** Das Werkzeug ändert die `index.html` von `ec417085` per Textersatz, wie
   `auswertung/lerner-pruefung.js`, an **genau zwei Stellen**. Jeder der beiden Anker muss genau einmal vorkommen, sonst bricht das
   Werkzeug ab.
   - **Stelle Q:** die Rückgabe der Q-Aufgabe im MCTS-Zweig (dort `index.html` um Zeile 5716).
   - **Stelle S:** die Rückgabe der strukturellen Aufgabe „alle Züge todgeboren“ (dort um Zeile 5438).
   - **Ohne Haken** (`globalThis.__aufgabeUnterdruecken` nicht gesetzt) verhält sich die Kopie wie das Original.
   - Beide Stellen werden unabhängig voneinander getestet (§9).
2. **Protokollieren, dann unterdrücken.** Mit Haken wird an der Stelle, an der die Engine `resign` zurückgäbe, zuerst die
   vollständige Aufgabeentscheidung protokolliert: Zugzahl, Farbe, der unveränderte Text der Begründung, Q und
   `_hopelessStreak`. Statt `resign` wird dann der **bereits berechnete MCTS-Zug `r.m`** zurückgegeben, genau wie im Zweig ohne
   Aufgabe. Es gibt keine neue Suche und keinen weiteren Zufallsverbrauch. Der Suchbaum für `r.m` ist zu diesem Zeitpunkt schon
   gespeichert (`_mctsSavedRoot` in `mctsPUCT`, vor der Aufgabeprüfung), und das Harness übernimmt ihn wie bei jedem Zug.
3. **Strukturelle Aufgabe** („alle Züge todgeboren“, Stelle S): Wird sie ausgelöst, wird sie ebenso protokolliert, und die Engine
   gibt den Pass zurück, den sie in diesem Zweig ohne Aufgabe gibt. In den 1 000 Partien kam sie nie vor; nach dem Eingriff kann
   sie auftreten.
4. **Beide Farben spielen ohne Aufgabe weiter.** Der Haken ist für beide Seiten die ganze Partie über gesetzt. Vor der
   ursprünglichen Aufgabe greift er nie, sonst hätte die Originalpartie früher aufgegeben. Der erste Protokolleintrag muss deshalb
   die ursprüngliche Aufgabe sein (§7 Regel 2). Jeder weitere Eintrag ist eine weitere unterdrückte Aufgabe und wird
   beschreibend gezählt.
5. **Weitergabe des Hakens:** Das Werkzeug lädt das alte Harness unverändert und setzt den Haken über ein Vorladeskript
   (`node --require`). Dasselbe Skript schreibt das Protokoll am Prozessende in eine Datei. Das Harness selbst bleibt unverändert.

## 5. Endpunkt, Schiedsrichter und Lesart

**Ende einer Fortsetzung:** zwei Pässe hintereinander oder das Zuglimit (§6).

**Hauptschiedsrichter: GNU Go Stufe 1** (`--mode gtp --level 1 --chinese-rules`), `final_score` auf der Endstellung. Die
Endstellung wird je Partie in zwei eigenen Sitzungen bewertet, einmal mit `komi 7.5`, einmal mit `komi 0`. Das Brett in GNU Go
wird mit `list_stones` Stein für Stein gegen die Endstellung geprüft, wie in der Komi-Untersuchung.

**Gegenprobe:** die Zählung des Harness am Ende der Fortsetzung, mit Komi 7,5 und mit Komi 0. Berichtet wird die
Übereinstimmung mit GNU Go. Eine Abweichung macht den Lauf nicht ungültig, sie wird je Partie genannt.

**Hauptwert:** Anteil der Q-Aufgaben, deren Aufgebender die Fortsetzung **nach GNU Go mit Komi 7,5 gewinnt**. Dazu
Clopper-Pearson (95 %), insgesamt und je Farbe des Aufgebenden. Der Nenner ist 622, ohne die Partien ohne Urteil (§6, §7).

**Sensitivität zu den fehlenden Fällen:** Der Hauptwert wird zusätzlich zweimal über alle 622 gerechnet, einmal mit jeder Partie
ohne Urteil als Sieg des Aufgebenden, einmal als Niederlage, jeweils mit Clopper-Pearson. Der Bericht nennt, ob die Lesart unten
in beiden Rechnungen dieselbe ist. Ist sie es nicht, steht dort „Lesart hängt an den fehlenden Fällen“. Die Lesart des Hauptwerts
bleibt die der Hauptrechnung.

**Lesart, vorab festgelegt:**

| Ergebnis (insgesamt) | Lesart |
|---|---|
| obere Grenze < 5 % | „Fehlaufgaben sind selten (unter 5 %)“ |
| untere Grenze ≥ 5 % | „Fehlaufgaben sind nicht selten“: Grundlage für eine Festlegung zur Korrektur |
| sonst | „Anteil nicht eingegrenzt“ |

Die Schwelle von 5 % ist eine Setzung. Sie trennt eine Randerscheinung von einem Fehler, der eine eigene Korrektur rechtfertigt.
Je Farbe gilt dieselbe Lesart, beschreibend.

**Beschreibend, zu den Hypothesen (§2), ohne Urteil:**
- Je Farbe: Gewinn mit Komi 7,5, Gewinn mit Komi 0, und **„nur durch Komi“** (gewinnt mit 7,5, nicht mit 0). Ein hoher Anteil „nur
  durch Komi“ unter den weißen Fehlaufgaben passt zu H-K. Fehlaufgaben, die auch ohne Komi gewonnen werden, und schwarze
  Fehlaufgaben passen nicht zu H-K allein.
- An der Aufgabestellung, getrennt nach Fehlaufgabe und berechtigter Aufgabe:
  - Q;
  - Gefangenenunterschied aus Sicht des Aufgebenden und dieser mal `captureWeight`;
  - Rohfläche (`estimateArea`) beider Seiten;
  - Stand der Zählvorschau mit Komi 7,5 und 0.

  Dazu Spearman zwischen Gefangenenunterschied und Q. Ein großer Gefangenenrückstand bei kleinem Flächenrückstand in den
  Fehlaufgaben passt zu H-G.
- Pässe in der Aufgabeserie: Anteil der Q-Aufgaben mit mindestens einem eigenen Pass unter den Zügen, die die Serie bilden
  (Befund 1). Das gibt eine archivgestützte Zahl zu den 37 Partien des Reports.
- Endstand-Differenz und Zugzahl der Fortsetzungen sowie die Zahl weiterer unterdrückter Aufgaben je Partie und Farbe.

## 6. Zuglimit

- Die Originalläufe hatten 400 Züge. Das Zuglimit geht in keinen Zug ein: Das Harness benutzt es nur für die Schleife, die
  Kennung `params_hash` und die Ausgabe. Für die Fortsetzung gilt deshalb **600 Züge**, unser Standard. Bis zur Aufgabestellung
  ändert das nichts, und das prüft Regel 2. Die Kennung unterscheidet sich vom Original nur durch `maxMoves`, und der Bericht nennt
  beide.
- Eine Fortsetzung, die bei 600 Zügen ohne zwei Pässe endet, bekommt **kein Urteil**. Sie fällt aus dem Nenner und wird mit ihrer
  Zählung beschreibend genannt.
- Für die Partien ohne Urteil gilt die gemeinsame Ausfallschwelle aus §7 Regel 3.

## 7. Gültigkeit

Nur zwei Zustände. **Ungültig** heißt Bericht „KEIN URTEIL“ mit allen Gründen, und der Lauf wird rot. Das gilt, wenn:

1. **Eingaben:**
   - Archiv, `ergebnis.json` der Komi-Untersuchung oder die Dateien von `ec417085` fehlen, oder ihre SHA-256 weichen ab;
   - es sind nicht genau 622 Q-Aufgaben, oder ein Teil des Laufs fehlt, ist doppelt oder trägt einen anderen Commit des Werkzeugs;
   - einer der beiden Anker des Eingriffs (Stelle Q, Stelle S) kommt nicht genau einmal vor.
2. **Reproduktion**, je Partie:
   - Die Zugfolge der Fortsetzung stimmt bis zur Aufgabestellung nicht Zug für Zug mit dem Archiv überein.
   - Der erste Protokolleintrag liegt nicht beim Aufgabezug des Archivs, oder er hat eine andere Farbe oder einen anderen Text
     der Begründung.
   - Der Brett-Hash an der Aufgabestellung weicht vom archivierten ab.

   **Eine einzige Abweichung macht den Lauf ungültig.** Die Komi-Untersuchung war in 20 von 20 Wiederholungen reproduzierbar;
   eine Abweichung hieße, dass die Fortsetzung nicht die ursprüngliche Partie ist.
3. **Gemeinsame Ausfallschwelle:** Eine Partie bekommt kein Urteil, wenn GNU Go kein Ergebnis liefert, wenn das Brett in GNU Go
   nicht mit der Endstellung übereinstimmt oder wenn die Fortsetzung am Zuglimit endet (§6).
   - Gezählt werden **verschiedene Partien**: Eine Partie mit mehreren Gründen zählt einmal.
   - **Mehr als 31 solcher Partien** (5 % von 622) machen den Lauf ungültig, gleich aus welchem Grund.
   - Der Bericht nennt die Zahl je Grund und jede Partie ohne Urteil mit Grund.
4. **Wiederholung:** 20 Partien, die ersten 20 Q-Aufgaben nach Seed, laufen ein zweites Mal in einem frischen Prozess. Sie müssen
   in Zugfolge, Protokoll, Endbrett-Hash und beiden Zählungen übereinstimmen. Sie zählen im Nenner nicht.

Kein Teil wird nachgespielt, um ein Ergebnis zu ändern. Ein technischer Abbruch darf einmal identisch wiederholt werden.

## 8. Was ein Ergebnis nicht aussagt

- **Gegner und Bedingungen:** Gemessen wird Selbstspiel mit 120 Simulationen auf dem Stand `ec417085`, mit einem Gegner, der
  selbst diese Engine ist. Ein Gewinn nach unterdrückter Aufgabe heißt, dass dieser Gegner die Partie noch verlor. Gegen GNU Go,
  Fuego oder einen Menschen kann das anders sein.
- **Andere Stände:** Ob die Fehlaufgaben auf heutigem `main` gleich häufig sind, sagt die Messung nicht. `netzTopSchutz` und
  andere Änderungen greifen dort.
- **Hypothesen:** Die Messung entscheidet nicht zwischen H-K und H-G (§2).
- **Kein Eingriff ins Spiel:** Eine Korrektur der Aufgabe (Komi, Gefangenenterm, Pass in der Serie) braucht eine eigene Festlegung
  mit Schalter und Messung.

## 9. Ablauf und Dauer

1. **Umsetzung**, nach eigenem Go, eigener PR.
   - **Werkzeug** `auswertung/aufgabe-q/`:
     - Auswahl der 622 Fälle;
     - Textersatz und Vorladeskript (§4);
     - Lauf je Partie mit dem alten Harness;
     - Schiedsrichter mit GNU Go;
     - Bericht nach §5 bis §7, Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler.
   - **Workflow** `aufgabe-q.yml`, nur manuell, mit den Modi `probe` und `haupt`.
   - **Tests:**
     - Jeder der beiden Anker kommt genau einmal vor. Ein fehlender oder doppelter Anker bricht ab.
     - Ohne Haken sind Züge und Protokoll der Kopie gleich dem Original. Das läuft an einer kurzen Partie des alten Harness, je
       Stand in einem eigenen Prozess.
     - **Stelle Q mit Haken**, an einer erzwungenen Q-Aufgabe (`resignMinMoves`, `resignStreak` klein wie im Test der
       Komi-Untersuchung). Jeder Nachweis läuft gegen eine Kontrolle derselben Stellung ohne Haken:
       - Protokoll mit unverändertem Text der Begründung;
       - gespielt wird der Zug, den die Suche gefunden hat, also derselbe, den die Begründung und die Kontrolle nennen;
       - **der Eingriff verwirft den Suchbaum nicht:** Der gespeicherte Baum nach dem Zug ist vorhanden und gehört zu diesem Zug
         und dieser Stellung;
       - **der Eingriff verbraucht keine zusätzlichen Zufallszahlen:** Mit gezähltem `Math.random` braucht die Entscheidung mit
         Haken genau so viele Aufrufe wie ohne Haken, und der Zufallsstrom steht danach gleich.
     - **Wiederverwendung an einer nachweislich passenden Stellung:** Der nächste Gegnerzug liegt als besuchtes Kind im
       gespeicherten Baum. Dann greift die Wiederverwendung im nächsten eigenen Zug, mit und ohne vorherigen Eingriff gleich.
       Wie die Engine prüft, ob ein Baum passt, wird der Test nicht verschärfen: Liegt der Gegnerzug nicht im Baum, ist das
       Verwerfen richtig und kein Fehler.
     - **Stelle S mit Haken**, an einer gebauten Stellung, in der alle legalen Züge todgeboren sind und die KI zurückliegt
       (`resignAllDeadStreak` klein): Protokoll mit unverändertem Text, Rückgabe ist der Pass dieses Zweigs; ohne Haken gibt die
       Kopie dort auf wie das Original.
     - Bericht an Attrappen:
       - jede Regel aus §7, darunter die gemeinsame Ausfallschwelle (31 Partien gültig, 32 ungültig, eine Partie mit zwei
         Gründen zählt einmal);
       - die Lesart aus §5;
       - die Sensitivitätsrechnung mit einem Fall, in dem sie die Lesart kippt.
2. **Reproduktionsprobe**, nach eigenem Go, in Actions: die ersten 20 Q-Aufgaben nach Seed, mit Zeitmessung. Wie beim Hauptlauf
   ist eine Abweichung bis zur Aufgabestellung ein Abbruchgrund, und das Ergebnis kommt als Nachtrag. Die Probe zählt nicht zum
   Hauptlauf.
3. **Hauptlauf**, nach Review des konkreten Aufbaus und eigenem Go, in Actions.
   - **Umfang:** 622 Fortsetzungen, in Teile aufgeteilt, plus die Wiederholung aus §7 Regel 4. Ergebnis auf
     `ergebnisse/aufgabe-q-lauf<N>`.
   - **Dauer, Annahme, nicht gemessen:** Die Komi-Untersuchung brauchte 0,3 bis 0,4 Minuten je ganze Partie bis höchstens
     400 Züge. Mit Fortsetzung bis 600 Züge rechne ich mit etwa 0,5 Minuten je Partie, also rund 5 Runner-Stunden; bei
     25 Jobs sind das 15 bis 30 Minuten. Die Probe misst das.

## 10. Offen, nicht Teil dieser Festlegung

- Korrektur des Passes in der Aufgabeserie (Befund 1): eigene Festlegung.
- RAVE (Befund 3): dokumentiert, keine Änderung geplant.
- Eine Korrektur der Q-Aufgabe nach H-K oder H-G: erst nach dem Ergebnis, mit eigener Festlegung, Schalter mit Standard 0 und
  Messung.

---

## Nachtrag 1: Umsetzung (§9 Schritt 1, 17.12.2026)

Nach Hazeberrys Go („Go für die Umsetzung der Aufgabe-nach-Q-Untersuchung“). Es ist kein Lauf gestartet worden; eine echte Partie
der Messung wurde nicht gespielt.

**Werkzeug** `auswertung/aufgabe-q/`:
- `lauf.js vorbereiten` holt `index.html` und `ab-harness.js` von `ec417085` per `git show`. Die SHA-256 der `index.html` ist wie in der
  Komi-Untersuchung `05a04a9a…`. Daraus entsteht die Kopie mit den beiden Haken. Jeder Anker ist die vollständige
  `return {type:'resign', …}`-Anweisung seiner Stelle und muss genau einmal vorkommen.
  - **Stelle Q:** Die Anweisung wird zu `const __aufgabe = …`. Ohne Haken folgt `return __aufgabe`. Mit Haken folgt ein
    Protokolleintrag, danach läuft der Code in die vorhandene Rückgabe des MCTS-Zugs.
  - **Stelle S:** Die Anweisung wird zu einem Block mit derselben Logik. Mit Haken läuft der Code in den vorhandenen Pass.
- `vorlade.js` setzt den Haken (`AUFGABE_HAKEN=1`) und schreibt das Protokoll am Prozessende (`node --require`). Das alte Harness
  bleibt unverändert.
- `lauf.js partie` spielt eine Partie: `--games 1 --seed <Seed> --budget 250 --maxmoves 600 --A/--B mctsFixedSims=120`.
- `lauf.js schiedsrichter` ruft GNU Go Stufe 1 auf (`final_score`, je eine Sitzung mit Komi 7,5 und 0, Brett über `list_stones`).
- `lauf.js bericht` wertet nach §5 bis §7 aus.
- Die 622 Fälle sind nach Seed sortiert. Die Teile sind `Index mod 25`; Probe und Wiederholung nehmen die ersten 20.

**Workflow** `aufgabe-q.yml`, nur manuell, mit den Modi `probe` und `haupt`:
- **Probe:** ein Job.
- **Hauptlauf:** 25 Teile und ein Job für die Wiederholung.
- **Ergebnis:** Der Job `ergebnis` schreibt Bericht, Zeiten und Rohdaten auf `ergebnisse/aufgabe-q-<modus>-lauf<N>` und wird bei
  KEIN URTEIL danach rot.

**Tests** `tests/aufgabe-q.js` (9 Tests) und `tests/aufgabe-q-gnugo.js` (GNU-Go-Job), eingetragen in `tests/run.js` und
`tests/README.md`. Kurze erzwungene Partien und Stellungen nach §9:
- **Ohne Haken:** Die Kopie gleicht dem Original; der Rohdump einer erzwungenen Q-Aufgabe ist bytegleich.
- **Mit Haken:** Der erste Eintrag ist die ursprüngliche Aufgabe, und die Fortsetzung gleicht Zug für Zug einer Partie mit
  `resignEnabled` 0.
- **Stelle Q:**
  - Gespielt wird der Zug der Suche.
  - Mit und ohne Haken gibt es gleich viele `Math.random`-Aufrufe.
  - An einer passenden Stellung wird der Baum im nächsten Zug wiederverwendet, mit gleichem Zug und gleichem Zufallsverbrauch wie
    ohne Aufgabeprüfung.
- **Stelle S:** Protokoll und Pass.
- **Bericht an Attrappen:** alle Regeln aus §7, Lesart und Sensitivität.
- **Gegenprobe:** Ein zusätzlicher `Math.random`-Aufruf im Haken macht zwei Tests rot, ein verworfener Baum einen.

**Beobachtungen beim Bau, keine Messung:**
- **Wiederverwendung des Baums:** Die Engine von `ec417085` übernimmt den Baum nur, wenn der Gegenzug als Kind unter dem gespielten
  Zug liegt und selbst schon Kinder hat. Mit 30 Simulationen fand sich in der Teststellung keine solche Stellung, mit 200 schon.
  Das ist eine Eigenschaft der Engine, kein Fehler des Eingriffs; §9 sah genau diesen Fall vor.
- **Dauer des Schiedsrichters:** Im GNU-Go-Test brauchten zwei Sitzungen (`final_score`, Stufe 1) an einer gebauten Stellung mit
  großen leeren Gebieten zusammen rund 40 Sekunden. Für 622 Partien kann der Schiedsrichter deshalb einen spürbaren Teil der Laufzeit
  ausmachen. Die Probe misst das (§9 Schritt 2).

**Nächster Schritt:** Die Reproduktionsprobe (§9 Schritt 2) braucht ein eigenes Go.

**Korrekturen nach dem Review zu #539 (17.12.2026):** Vier Lücken in den Kontrollen des Berichts. Die Fortsetzung der Partien selbst
war nicht betroffen.
1. **Wiederholung (Regel 4):** Verglichen wird jetzt auch das Urteil von GNU Go. Fehlt es auf einer Seite, gilt das als Abweichung.
   Vorher meldete der Bericht bei geändertem oder fehlendem GNU-Go-Ergebnis weiter „20 von 20 gleich“.
2. **Werkzeug-Commit je Teil (Regel 1):**
   - `vorbereiten --commit` schreibt den Commit des Laufs in die Kennung jedes Spieljobs (`meta-<teil>.json`).
   - Der Bericht verlangt für jeden erwarteten Teil (`probe`, bzw. `0` bis `24` und `wdh`) eine Kennung mit dem eigenen Commit und
     denselben Dateien wie seine Kopie. Unerwartete Kennungen sind ein Fehler.
   - Die SHA-256 des alten `ab-harness.js` wird jetzt gegen den Sollwert `c07f74f6…` geprüft.
3. **Partieende (§6):**
   - Zwei Pässe hintereinander sind ein reguläres Ende, auch bei genau 600 Zügen.
   - Nur ohne zwei Pässe am Zuglimit gibt es kein Urteil.
   - Eine Fortsetzung, die vor dem Zuglimit ohne zwei Pässe endet, ist abgeschnitten und macht den Lauf ungültig (Regel 2).
   - `zuege` muss zur Länge der Zugfolge passen (Regel 1).
4. **Gegenprobe Harness gegen GNU Go:** Verglichen wird das volle Vorzeichen (Schwarz vorn, Weiß vorn, Gleichstand), mit und ohne Komi.
   Vorher galten Niederlage und Gleichstand als Übereinstimmung.

Zu jedem Punkt gibt es einen Test. Am Werkzeug vor der Korrektur (`e8d8f55`) war jeder einzeln rot, am korrigierten sind alle
9 Tests grün. Der Workflow übergibt `--commit "$GITHUB_SHA"` in den Spieljobs und im Berichtsjob.

**Korrekturen nach dem zweiten Review zu #539 (17.12.2026):**
1. **Wiederholung (Regel 4):** Original und Wiederholung brauchen beide ein Urteil des Schiedsrichters (kein Fehler, Brett geprüft,
   beide Stände vorhanden). Zwei gleiche Fehler galten vorher als bestandene Wiederholung.
   **Folge:** Fällt GNU Go bei einer der ersten 20 Q-Aufgaben aus, ist der Lauf ungültig. Für die übrigen Partien bleibt es bei der
   gemeinsamen Ausfallschwelle (Regel 3).
2. **Commit je Partie (Regel 1):** Das alte Harness schreibt `GITHUB_SHA` in `konfig.commit`. Der Bericht verlangt dort den Commit des
   Laufs, zusätzlich zur Kennung des Spieljobs.

Je Punkt ein Test, am Stand `ec67fb2` rot und am korrigierten grün.

**Korrektur nach dem dritten Review zu #539 (17.12.2026):** Die 20 Wiederholungen werden jetzt einzeln wie die Hauptpartien auf ihre
Konfiguration geprüft: Seed, Arme, Komi, Modus, Budget, abgeschlossen und `konfig.commit`. Eine Abweichung ist ein Verstoß gegen Regel 4.
Vorher wurden für sie nur Zugfolge, Protokoll, Endbrett, Zählungen und das Urteil von GNU Go verglichen. Je ein Test für einen falschen
Commit und einen falschen Seed einer einzelnen Wiederholung, am Stand `0550a23` rot und am korrigierten grün.

---

## Nachtrag 2: Reproduktionsprobe (§9 Schritt 2, 17.12.2026)

Nach Hazeberrys Go („Go für die Reproduktionsprobe“):
- **Lauf:** [Workflow-Lauf 50011927291](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/50011927291) im Modus
  `probe`, auf `main` `1b4357c` (nach #539), 09:37 bis 09:48 MEZ.
- **Daten:** Bericht, Ergebnis, Zeiten und Rohdaten (`rohdaten.tar.gz`, SHA-256 `a4e310cb…`) unter
  [`daten/aufgabe-q/probe-lauf1/`](daten/aufgabe-q/probe-lauf1/bericht.md), unverändert vom Branch
  `ergebnisse/aufgabe-q-probe-lauf1`.

**Gültig.** Alle Prüfungen aus §7 für die Probe sind bestanden:
- Werkzeug-Commit je Teil und je Partie;
- Dateien von `ec417085` mit den Sollwerten;
- alle 20 Partien Zug für Zug bis zur Aufgabestellung gleich dem Archiv;
- erster Protokolleintrag mit Zug, Farbe und unverändertem Text der Begründung;
- Brett-Hash und Gefangene an der Aufgabestellung;
- keine abgeschnittene Fortsetzung.

Alle 20 Partien endeten regulär mit zwei Pässen; keine ohne Urteil. Die Zählung des Harness stimmt in 20 von 20 im vollen Vorzeichen,
mit und ohne Komi, mit GNU Go überein.

**Dauer, gemessen:**
- 580 Sekunden für 20 Partien samt Schiedsrichter, also rund 29 Sekunden je Partie.
- Der ganze Lauf dauerte knapp 11 Minuten, mit Einrichtung und Bericht.
- Die Aufgabestellungen lagen nach 149 bis 375 gespielten Zügen, die Aufgabeentscheidungen also bei Zug 150 bis 376. Die
  Fortsetzungen endeten nach 332 bis 417 Zügen. (`aufgabezug` im Bericht und `zuege` im Archiv zählen die bereits gespielten
  Züge; korrigiert am 18.12.2026.)
- Die Annahme aus §9 (etwa 0,5 Minuten je Partie) trifft zu. Die Sorge aus Nachtrag 1, `final_score` könne die Laufzeit stark erhöhen,
  hat sich an echten Endstellungen nicht bestätigt.

**Hochrechnung für den Hauptlauf (Annahme, nicht gemessen):**
- 622 Partien zu rund 29 Sekunden sind etwa 5 Runner-Stunden.
- In 25 Teilen zu 24 oder 25 Partien braucht jeder Teil etwa 12 Minuten, der Job für die Wiederholung (20 Partien) etwa 10.
- Laufen die Jobs gleichzeitig, rechne ich mit rund 20 Minuten Wandzeit.

**Offen gelegt:** Der Bericht der Probe zeigt auch Zahlen zum Hauptwert, weil das Werkzeug die Tabelle immer ausgibt.
- **Die Zahlen:** Gegen GNU Go mit Komi 7,5 gewinnt der Aufgebende 5 von 20 Fortsetzungen (25 %, [8,7 %; 49,1 %]). Alle 5 sind
  weiße Aufgaben, 3 davon nur durch das Komi.
- **Ich habe sie gesehen.** Sie sind kein Ergebnis: Es sind die ersten 20 Q-Aufgaben nach Seed, keine Stichprobe, und die Probe urteilt
  nach §9 nicht über den Hauptwert.
- **Sie bleiben Teil des Hauptlaufs.** Dieselben 20 Partien laufen dort mit demselben Seed noch einmal und müssen dasselbe ergeben
  (Reproduzierbarkeit).
- **Regeln unverändert:** Die Festlegung (§1 bis §10, Lesart, Schwellen, Gültigkeit) ändert sich durch diese Zahlen nicht.
- **Für später:** Die Lesart-Spalte der Sensitivität erscheint im Probe-Bericht ebenfalls, obwohl sie dort nicht gilt. Das ist
  kosmetisch, wie die Zeile „20 von 20 gleich“ aus dem letzten Review; beides würde ich beim nächsten Anlass im Bericht
  präzisieren.

**Nächster Schritt:** Der Hauptlauf (§9 Schritt 3) braucht nach deinem Review ein eigenes Go.

---

## Nachtrag 3: Zuordnung des Schiedsrichterurteils; Lauf 2 wird nicht ausgewertet (18.12.2026)

**Lücke** (Review vom 18.12.2026): Das Urteil von GNU Go enthielt nur `{mit, ohne, brettOk, fehler}`, nichts, was es an seine Partie
bindet. In einer Attrappe vertauschte Urteile zweier Partien änderten den Hauptwert von 0/622 auf 2/622, und der Bericht blieb gültig.
Für eine tatsächliche Verwechslung in der Probe gibt es keinen Hinweis; Partie und Urteil entstehen im selben Job unter demselben Seed.

**Korrektur** (Hazeberrys Go für „Schritt 2“):
- `schiedsrichter` schreibt den Seed und den Hash der Endstellung, die GNU Go bewertet, in das Urteil.
- Der Bericht verlangt, dass der Seed zur Partie passt und dass der Hash bei jedem Urteil ohne Fehler gleich dem Endbrett des
  Harness (`final_board_hash`) ist. Sonst ist der Lauf ungültig (Regel 1).
- Drei Tests: vertauschte Urteile, Urteil zu einer anderen Endstellung, Urteil ohne Seed. Am Werkzeug vor der Korrektur (`b5277ee`)
  sind alle drei gültig, also rot, am korrigierten ungültig, also grün.
- Der GNU-Go-Test prüft Seed und Hash im echten Urteil.
- **Format der Hashes** (Review zu #541):
  - Fehlten beide Hashes oder waren beide leer, galten sie als gleich.
  - Jetzt muss das Endbrett jeder Partie ein SHA-256 aus 64 Hexzeichen sein, und ebenso der Hash in jedem Urteil ohne Fehler; sonst
    gilt Regel 1.
  - Drei Tests: beide fehlen, beide leer, kein SHA-256. Am Stand `f9d8f73` waren alle drei gültig, also rot, am korrigierten sind sie
    ungültig, also grün.

**Lauf 2** ([Workflow-Lauf 50225165821](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/50225165821), Modus `haupt`, auf
`b5277ee`, gestartet am 18.12.2026 um 05:30 MEZ nach Hazeberrys Go) lief, bevor die Lücke bekannt war. Seine Urteile tragen keine
Zuordnung, und nachträglich lässt sie sich für diese Dateien nicht herstellen.
- **Hazeberrys Entscheidung:** Lauf 2 wird nicht ausgewertet, **Lauf 3 auf dem korrigierten Stand ist der Hauptlauf**.
- **Bericht nicht gelesen:** Den Bericht von Lauf 2 habe ich nicht gelesen.
- **Rohdaten:** Sie bleiben auf seinem Ergebnisbranch. Sie können später als Kontrolle der Reproduzierbarkeit dienen: Die Partien sind
  deterministisch, Lauf 2 und Lauf 3 müssen Zug für Zug gleich sein.

**Weitere Befunde des Reviews, nicht Teil dieser Festlegung:** In zwei ausgewählten Fällen, gerechnet als Einzelentscheidungen im
Container, reagieren die Fehlaufgaben unterschiedlich auf die Terme der Bewertung:
- Bei 29600017 wirkt vor allem der Gefangenenterm.
- Bei 29600587 wirkt die Abwertung Benson-lebender Ketten (`deathTransfer`). Mit `bensonAliveExempt=1` spielt 29600587 weiter.

Das ist eine dritte Hypothese neben H-K und H-G. Sie gehört in eine eigene Festlegung nach dem Hauptlauf; §1 bis §10 bleiben
unverändert, der Default ebenso.

---

## Nachtrag 4: Ergebnis des Hauptlaufs (Lauf 3, 18.12.2026)

Nach Hazeberrys Go („Go für Lauf 3“):
- **Lauf:** [Workflow-Lauf 50232463488](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/50232463488) im Modus `haupt`,
  auf `main` `29a4720` (nach #541), 06:28 bis 06:57 MEZ, alle 27 Jobs grün.
- **Daten:** Bericht, Ergebnis, Zeiten und Rohdaten (`rohdaten.tar.gz`, SHA-256 `f5d32292…`) unter
  [`daten/aufgabe-q/haupt-lauf3/`](daten/aufgabe-q/haupt-lauf3/bericht.md), unverändert vom Branch `ergebnisse/aufgabe-q-haupt-lauf3`.
- **Lauf 2** bleibt unausgewertet (Nachtrag 3).

**Gültig.** Alle Regeln aus §7 in der Fassung der Nachträge 1 und 3 sind erfüllt:
- alle 622 Partien bis zur Aufgabestellung gleich dem Archiv;
- jedes Urteil von GNU Go an Seed und Endstellung gebunden;
- keine Partie ohne Urteil (zulässig wären 31);
- 20 von 20 Wiederholungen gleich, mit Urteil.

**Hauptwert:** Der Aufgebende gewinnt die Fortsetzung nach GNU Go mit Komi 7,5.

| | Anteil [Clopper-Pearson 95 %] |
|---|---|
| insgesamt | **91 von 622 = 14,6 % [11,9 %; 17,7 %]** |
| Schwarz | 21 von 234 = 9,0 % [5,6 %; 13,4 %] |
| Weiß | 70 von 388 = 18,0 % [14,3 %; 22,2 %] |

**Lesart nach §5: „Fehlaufgaben sind nicht selten“**, weil die untere Grenze 11,9 % über 5 % liegt. Ohne Partien ohne Urteil sind
beide Sensitivitätsrechnungen gleich dem Hauptwert, die Lesart kippt nicht. Bezogen auf alle 1 000 Partien der Komi-Untersuchung
sind es 91, also 9,1 %: Unter diesen Bedingungen endete ungefähr jede elfte Partie mit einer Aufgabe, deren Fortsetzung der
Aufgebende gewonnen hätte.

**Beschreibend, ohne Urteil:**
- **Komi (H-K):** Von den 91 Fehlaufgaben gewinnen 37 nur durch das Komi, alle bei Weiß. 54 wären auch ohne Komi gewonnen worden:
  alle 21 schwarzen und 33 der 70 weißen. Das fehlende Komi erklärt also höchstens einen Teil.
- **Pass in der Serie (Befund 1):** 37 der 622 Q-Aufgaben hatten einen eigenen Pass in der Serie; das bestätigt die Zahl des Reports
  mit Archivdaten. Unter den 91 Fehlaufgaben sind es nur 4, unter den 531 berechtigten 33. Eine Korrektur dieses Fehlers berührt
  höchstens 4 der 91 Fehlaufgaben.
- **An der Aufgabestellung (Mediane, Fehlaufgaben gegen berechtigte):**
  - Q −0,97 gegen −0,98;
  - Gefangenenunterschied −11 gegen −12;
  - Rohfläche −21 gegen −24;
  - Zählvorschau mit Komi −20,5 gegen −35,5;
  - gespielte Züge vor der Aufgabe 235 gegen 261, die Aufgabeentscheidungen fallen also bei Zug 236 beziehungsweise 262
    (`aufgabezug` im Bericht zählt die bereits gespielten Züge).

  Spearman zwischen Gefangenenunterschied und Q: 0,33. Diese groben Größen trennen die beiden Gruppen kaum. Für oder gegen H-G
  ergibt sich daraus kein klares Zeichen.
- **Gegenprobe:** Harness und GNU Go stimmen in 613 von 622 Partien im vollen Vorzeichen überein, mit und ohne Komi. Abweichend sind
  29600046, 29600104, 29600257, 29600259, 29600393, 29600559, 29600629, 29600875 und 29600888.
- **Fortsetzungen:** im Median bis Zug 377, alle regulär mit zwei Pässen beendet. Die Zahl weiterer unterdrückter Aufgaben (20 033)
  ist eine Summe über beide Farben; über die Bewertung des ursprünglich Aufgebenden sagt sie für sich nichts.
- **Dauer:** 29 Minuten Wandzeit, die längsten Teile 906 bis 948 Sekunden für 24 bis 25 Partien.

**Was das nicht sagt, ergänzend zu §8:**
- **Ursache der Fehlbewertung:** Ob die Engine an der Aufgabestellung eine schon gewonnene Stellung aufgibt oder ob der Aufgebende
  erst durch spätere Fehler des Gegners gewinnt, ist offen. Der Gegner ist dieselbe Engine. Auch die Zählvorschau kann an der
  Aufgabestellung falsch liegen.
  - **Beispiel Seed 29600000:** Weiß gibt nach Zug 255, also bei Zug 256, auf, mit Q −0,967 und Gefangenenterm −180, ohne Pass
    in der Serie. Die Vorschau sieht Weiß 36,5 Punkte hinten, GNU Go am Ende 42,5 Punkte vorn.
  - **Zurückgenommen:** Meine erste Zusammenfassung („die Partien waren offen und kippten später“) war nicht belegt und ist hiermit
    zurückgenommen (Review vom 18.12.2026).
- **Kein Eingriff ins Spiel:** Die Messung entscheidet nicht zwischen den Hypothesen und ändert keinen Default. Nach der Lesart ist sie
  Grundlage für eine Festlegung zur Korrektur. Davor steht eine eigene Festlegung zur Ursache (91 Fehlaufgaben gegen 531 berechtigte,
  Gegenrechnungen der Bewertungsterme, KataGo an der Aufgabestellung).
