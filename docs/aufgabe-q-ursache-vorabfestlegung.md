<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Ursache der Fehlaufgaben nach Q (Vorabfestlegung)

**Stand: 18.12.2026, vor jeder Umsetzung und jedem Lauf. Status: festgelegt, nicht umgesetzt, nicht gelaufen.**

Hazeberry hat am 18.12.2026 gesagt: „Vorabfestlegung zur Ursache schreiben“. Das Doc enthält Vorgaben für Werkzeug, Workflow und
Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für einen Lauf. Danach braucht es
drei weitere Worte: für die Umsetzung (§9 Schritt 1), für die Probe (Schritt 2) und für den Hauptlauf (Schritt 3, erst nach einem
Review). Ergebnisse kommen als Nachtrag darunter; §1 bis §10 werden danach nicht mehr geändert.

Überarbeitet am 18.12.2026 nach einem Review, vor dem Merge. Geändert wurden:
- G1 nimmt nur den Gefangenensaldo weg, nicht `captureWeight` (§5).
- Die Gegenrechnung erfasst auch übernommene Besuche, über Schattensummen (§5).
- Die KataGo-Bewertungen sind reproduzierbar festgelegt (§4, §7).
- Die Ausfallgrenzen gelten je Gruppe, mit Sensitivität; der Fisher-Test über alle zulässigen Verteilungen der Ausfälle (§7).
- Die Lesart ist vorsichtiger formuliert (§4, §6).
- Die Dauer ist korrigiert, die Probe in Teile geschnitten (§9).
- Die Entscheidungen zu §10 sind eingetragen.

## 1. Anlass

`docs/aufgabe-q-vorabfestlegung.md`, Nachtrag 4 (Lauf 3, gültig): Von 622 Q-Aufgaben auf `ec417085` gewinnt der Aufgebende die
Fortsetzung in 91 Fällen nach GNU Go mit Komi 7,5 (14,6 % [11,9 %; 17,7 %]). Das sind die **Fehlaufgaben**; die übrigen 531 heißen
hier **berechtigte Aufgaben**.

**Was offen ist:**
- **Wo der Fehler entsteht:** Gibt die Engine Stellungen auf, die schon gewonnen waren (Fehlbewertung an der Aufgabestellung)? Oder
  gewinnt der Aufgebende erst durch spätere Fehler des Gegners, der dieselbe Engine ist? Die Zählvorschau kann an der Aufgabestellung
  selbst falsch liegen (Seed 29600000: Vorschau −36,5, Endstand +42,5 aus Sicht des Aufgebenden).
- **Welcher Teil der Bewertung Q so tief treibt:** In zwei Einzelfällen des Reviews vom 18.12.2026 wirkte einmal vor allem der
  Gefangenenterm (29600017), einmal die Abwertung Benson-lebender Ketten über `deathTransfer` (29600587). Das sind zwei ausgewählte
  Fälle, gerechnet als Einzelentscheidungen im Container.

**Was schon klar ist (Nachtrag 4):**
- **Komi:** erklärt höchstens einen Teil, denn 54 der 91 Fehlaufgaben werden auch ohne Komi gewonnen.
- **Pass in der Serie:** berührt nur 4 der 91.
- **Grobe Größen:** Q, Gefangenenunterschied und Rohfläche trennen Fehlaufgaben und berechtigte Aufgaben kaum.

**Grundsatz dieser Festlegung** (Review vom 18.12.2026): Jede Größe wird für die 91 Fehlaufgaben und die 531 berechtigten Aufgaben
getrennt berichtet und verglichen. Ein Term, der bei beiden gleich häufig wirkt, erklärt die Fehlaufgaben nicht.

## 2. Fragen

- **F1 (KataGo an der Aufgabestellung):** Sieht ein unabhängiger, viel stärkerer Bewerter den Aufgebenden an der Aufgabestellung
  vorn? Und unterscheiden sich darin Fehlaufgaben und berechtigte Aufgaben?
- **F2 (Bewertungsterme):** Welche Terme der Blattbewertung bringen Q an der Aufgabeentscheidung unter die Schwelle? Gegengerechnet
  wird auf denselben Suchpfaden: ohne Gefangenensaldo, ohne `deathTransfer`, mit Benson-Ausnahme, ohne Rollout. Wirkt ein Term bei
  Fehlaufgaben häufiger als bei berechtigten Aufgaben?

Komi bleibt eine eigene Hypothese. Es geht nicht als Gegenrechnung der Engine ein (§5), sondern über KataGo mit Komi 7,5 und 0 (§4).

## 3. Material und Messstand

- **Fälle:** die 622 Q-Aufgaben aus `docs/daten/komi-aufgabe/lauf1/partien.jsonl.gz` (SHA-256 wie in der Q-Festlegung).
- **Einteilung:** Fehlaufgabe oder berechtigt, aus `docs/daten/aufgabe-q/haupt-lauf3/ergebnis.json`, Feld `gewinntMit`. Die
  SHA-256 dieser Datei steht im Bericht. Erwartet: 91 Fehlaufgaben und 531 berechtigte.
- **Messstand:** `ec417085`, `index.html` und `ab-harness.js` per `git show`, SHA-256 wie in der Q-Festlegung.
- **Reproduktion:** Jede Partie wird wie in Lauf 3 ab Zug 1 mit ihrem Seed bis zur ursprünglichen Aufgabeentscheidung nachgespielt.
  Danach endet sie; es gibt keine Fortsetzung.

## 4. F1: KataGo an der Aufgabestellung

**Programm und Einstellungen:**
- KataGo v1.18.1 mit dem Netz `kata1-b18c384nbt-s9996604416-d4316597426`, wie in den KataGo-Stufen.
- Analysis-Engine, Regeln `chinese`, **1 000 Besuche** (entschieden, §10; vorbehaltlich der Zeitprobe, §9),
  `reportAnalysisWinratesAs = BLACK`.

**Reproduzierbarkeit** (Review vom 18.12.2026; bei der KataGo-Zählung gab es damit schon Probleme):
- Eine eigene Konfigurationsdatei, ihre SHA-256 steht im Bericht.
- Darin: `numAnalysisThreads = 1`, `numSearchThreadsPerAnalysisThread = 1`, `numEigenThreadsPerModel = 1`.
  Mit mehr Eigen-Threads waren die Antworten im Funktionstest der KataGo-Zählung nicht bitgleich
  (`auswertung/zaehlung-katago/katago.cfg`).
- `nnRandomize = false` und ein fester `nnRandSeed`. Jede weitere Zufallsquelle, die die Konfiguration anbietet, bekommt einen
  festen Wert.
- **Jede Bewertung läuft in einem frischen KataGo-Prozess.** Damit hängt keine Antwort vom Cache oder von der Reihenfolge der
  Anfragen ab.
- Je Teil dokumentiert der Bericht:
  - das CPU-Modell aus `/proc/cpuinfo`;
  - das Runner-Abbild (`ImageOS`, `ImageVersion`);
  - KataGo-Version und Backend aus der Startausgabe;
  - die SHA-256 von Programm, Netz und Konfiguration.

**Ablauf je Fall:** Die Zugfolge des Archivs bis zur Aufgabestellung wird zweimal bewertet, mit Komi 7,5 und mit Komi 0. Am Zug ist
der Aufgebende. Gelesen werden aus `rootInfo` die Gewinnwahrscheinlichkeit (`winrate`), der Punktvorsprung (`scoreLead`) und die
Besuche (`visits`). Gewinnwahrscheinlichkeit und Punktvorsprung werden auf die Sicht des Aufgebenden umgerechnet.

**Hauptwert F1:** Anteil der Fälle, in denen KataGo den Aufgebenden mit Komi 7,5 **vorn** sieht, also mit einer
Gewinnwahrscheinlichkeit über 0,5. Berichtet wird er getrennt für Fehlaufgaben und berechtigte Aufgaben, je mit Clopper-Pearson
(95 %).

**Nebenwert F1, beschreibend:** derselbe Anteil mit `scoreLead` > 0 statt Gewinnwahrscheinlichkeit, je Gruppe mit
Clopper-Pearson.

**Lesart F1, nur für die Fehlaufgaben:**

| Anteil „KataGo sieht den Aufgebenden vorn“ unter den 91 | Lesart |
|---|---|
| untere Grenze > 50 % | „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“ |
| obere Grenze < 50 % | „Überwiegend sah KataGo den Aufgebenden an der Aufgabestellung hinten“ |
| sonst | „nicht eingegrenzt“ |

**Keine der beiden Lesarten ist ein Beweis.**
- KataGo kann sich irren, auch mit 1 000 Besuchen.
- „Hinten“ ist mit späteren Fehlern des Gegners vereinbar, belegt sie aber nicht.
- „Vorn“ legt eine Fehlbewertung der Engine an der Aufgabestellung nahe, ist aber ebenfalls nur KataGos Sicht.

Fehlende Bewertungen gehen über die Sensitivität aus §7 Regel 4 ein.

**Vergleich:** Fehlaufgaben gegen berechtigte Aufgaben, exakter Test nach Fisher, zweiseitig, α = 0,05.

**Beschreibend:**
- dasselbe mit Komi 0;
- `scoreLead` (Median, Quartile) je Gruppe und Farbe;
- Fälle, die KataGo mit Komi 7,5 vorn und mit Komi 0 hinten sieht, je Farbe, als Brücke zu H-K;
- unter den berechtigten Aufgaben die, die KataGo trotzdem vorn sieht.

## 5. F2: Gegenrechnung der Bewertungsterme auf denselben Suchpfaden

**Warum die letzte Suche nicht reicht** (Review vom 18.12.2026):
- Q der Aufgabeentscheidung ist `bm.W / bm.N` des gewählten Wurzelkinds (`index.html:4898` auf `ec417085`).
- Mit `mctsTreeReuse` 1 und `wurzelFrisch` 1 trägt dieses Kind Besuche und Werte aus früheren Suchen derselben Farbe, über
  `_tryReuseSubtree` (Zeile 4734) und `_frischeWurzel` (Zeile 4676).
- Der Harness führt den Baum je Farbe (`ab-harness.js:1169–1233`), die Übernahme greift also auch im Selbstspiel. Sie reicht
  zurück bis zum letzten frisch gebauten Baum.
- Eine Aufzeichnung nur der letzten Suche verfehlt diese Besuche. Das Review zeigt es an einer konstruierten Suchstellung:
  - 14 übernommene und 120 neue Besuche;
  - Q aus den neuen allein 0,046638, tatsächlich 0,045562.
- Die Baumübernahme abzuschalten, würde die Suche ändern. Das kommt nicht in Frage.

**Messmittel: Schattensummen.**
- **Führung am Knoten:** Eine Kopie der `index.html` von `ec417085` führt an jedem Knoten neben `W` fünf Schattensummen
  `W_0` bis `W_4`, eine je Gegenrechnung.
- **Rechnen und Rückführen:** Bei jeder Simulation einer Suche der aufgebenden Farbe, ab Zug 1, wird neben dem Wert `v`, der
  zurückgeführt wird, je Gegenrechnung ein Wert `v_g` berechnet. Er wird im selben Rückführungsschritt (Zeile 4849) und in
  derselben Reihenfolge auf `W_g` addiert.
- **Mitnahme mit dem Baum:** `_frischeWurzel` übernimmt `W_g` zusammen mit `W`. Über `_tryReuseSubtree` wandern die Summen mit dem
  Knoten.
- **An der Aufgabeentscheidung:** `Q_g = W_g / N` des gewählten Kinds, also über alle Besuche dieses Kinds, die übernommenen
  eingeschlossen.
- **Zusätzlich beschreibend:** Zu Beginn der Suche an der Aufgabeentscheidung werden `N` und `W_g` jedes Wurzelkinds
  festgehalten. Daraus folgen der Anteil übernommener Besuche und `Q_g` für übernommene und neue Besuche getrennt.
- **Grenzen des Eingriffs:**
  - Das Messmittel verbraucht keinen Zufall und ändert weder Suche noch Zugwahl.
  - Parameter, die eine Gegenrechnung ändert, gelten nur für die Dauer ihres Aufrufs und werden danach wiederhergestellt.
  - Die Kopie folgt dem Muster der Q-Untersuchung: Jeder Anker kommt genau einmal vor; ohne Messmittel gleicht sie dem Original
    (Test).

**Woraus `v_g` berechnet wird:**
- **Mit Rollout:** aus demselben Brett, das die Suche bewertet, also dem Endbrett des Rollouts mit dessen Gefangenen
  (`rollout` gibt `evaluateBoard(_rolloutScratch, rootColor, simCap)` zurück).
- **Ohne Rollout:** aus dem Blattbrett mit `cap`.
- **Umrechnung:** `v_g = tanh(Wert′ / mctsValueScale)`, wie in der Suche.

| Gegenrechnung | Änderung |
|---|---|
| G0 (Kontrolle) | keine; neu berechnet, `Q_0` muss Q exakt ergeben (§7) |
| G1 ohne Gefangenensaldo | Gefangene `{1: 0, 2: 0}` an `evaluateBoard`, **alle Parameter unverändert** |
| G2 ohne `deathTransfer` | `deathTransfer` 0 |
| G3 Benson-Ausnahme | `bensonAliveExempt` 1 |
| G4 ohne Rollout | Blattbrett vor dem Rollout mit `cap` statt Endbrett des Rollouts; bei Simulationen ohne Rollout gleich G0 |

**Warum G1 nicht `captureWeight` 0 setzt** (Review vom 18.12.2026):
- `captureWeight` multipliziert auf `ec417085` nicht nur den Gefangenensaldo (Zeile 4243), sondern auch `deathTransfer`
  (Zeile 4324).
- Bei Werten ungleich 0 multipliziert er außerdem `bensonDeathTransfer` und `raumGewicht` (Zeilen 4284 und 4342). Beide stehen auf
  `ec417085` auf 0.
- `captureWeight` 0 nähme also `deathTransfer` mit weg, und G1 und G2 wären nicht getrennt.
- Das Review nennt dazu an der Aufgabestellung von Seed 29600587:
  - Original −448;
  - nur der Gefangenensaldo entfernt −368;
  - `captureWeight` 0: −68.

  Die Codestellen habe ich nachgelesen, die Zahlen nicht nachgerechnet.

Die Pfade bleiben dieselben. Das zeigt, wie Q **auf dieser Suche** ohne den Term ausgefallen wäre, nicht, wie eine neue Suche
entschieden hätte (§8).

**Hauptwert F2**, je Term: Anteil der Entscheidungen, bei denen die Gegenrechnung Q **über die Schwelle hebt** (Q′ > −0,95, also
keine Aufgabe an dieser Entscheidung). Berichtet wird er für Fehlaufgaben und berechtigte Aufgaben getrennt, mit Clopper-Pearson
(95 %).

**Vergleich je Term:** exakter Test nach Fisher, zweiseitig, Bonferroni über die vier Terme, also **α = 0,0125**.

**Lesart je Term:**
- „Term wirkt bei Fehlaufgaben häufiger“, wenn der Anteil dort signifikant höher ist.
- „Term wirkt bei berechtigten Aufgaben häufiger“ im umgekehrten Fall.
- Sonst „kein Unterschied nachgewiesen“.

**Beschreibend:**
- ΔQ = Q′ − Q je Term und Gruppe (Median, Quartile);
- Kombinationen, also welche Terme gemeinsam die Schwelle überschreiten;
- je Farbe;
- Anteil übernommener Besuche am gewählten Kind je Gruppe, und ΔQ für übernommene und neue Besuche getrennt;
- der Zusammenhang mit F1: ΔQ bei Fällen, die KataGo vorn sieht, gegen den Rest.

## 6. Was F1 und F2 zusammen sagen sollen

- **Sieht KataGo den Aufgebenden überwiegend vorn (F1)**, und wirkt dabei ein Term bei Fehlaufgaben häufiger (F2), dann ist dieser
  Term der erste Kandidat für eine Korrektur. Eine Korrektur braucht eine eigene Festlegung mit Schalter und Messung.
- **Sieht KataGo den Aufgebenden überwiegend hinten**, ist eine Wende nach der Aufgabestellung die naheliegende Erklärung, etwa
  durch spätere Fehler des Gegners. Belegt ist sie damit nicht, denn auch KataGo kann irren. Eine Korrektur der Bewertung wäre
  dann weniger dringend als eine Messung der Aufgabe gegen stärkere Gegner (Hypothese).

## 7. Gültigkeit

Nur zwei Zustände. **Ungültig** heißt Bericht „KEIN URTEIL“ mit Grund, und der Lauf wird rot. Das gilt, wenn:

1. **Eingaben:**
   - Archiv, `ergebnis.json` von Lauf 3 oder die Dateien von `ec417085` fehlen oder weichen in der SHA-256 ab;
   - es sind nicht 622 Fälle mit 91 Fehlaufgaben;
   - ein Teil fehlt oder trägt einen anderen Commit;
   - ein Anker kommt nicht genau einmal vor;
   - die KataGo-Konfiguration weicht von §4 ab.
2. **Reproduktion:**
   - Die nachgespielte Aufgabeentscheidung stimmt nicht mit Lauf 3 überein: Zugfolge bis dahin, Zug, Farbe, Text der Begründung
     und Q.
   - Das Q der Suche mit Messmittel ist nicht exakt das protokollierte.
3. **Kontrolle G0:** `Q_0` weicht in einem Fall um mehr als 1e−12 vom protokollierten Q ab. Dann ist die Schattenführung
   unvollständig, etwa weil übernommene Besuche fehlen.
4. **KataGo-Ausfälle:** Ein Fall, der nicht beide Bewertungen bekommt (Komi 7,5 und 0), fällt aus. Die Grenzen sind:
   - insgesamt höchstens 31 (5 % von 622);
   - unter den Fehlaufgaben höchstens 4 (5 % von 91, abgerundet);
   - unter den berechtigten Aufgaben höchstens 26 (5 % von 531, abgerundet).

   Wird eine Grenze überschritten, ist der Lauf ungültig. Innerhalb der Grenzen nennt der Bericht jeden Ausfall mit Grund.

   **Sensitivität:**
   - **Hauptwert und Lesart je Gruppe:** nachgerechnet unter beiden Extremannahmen, alle fehlenden Fälle der Gruppe vorn und alle
     hinten. Für eine Gruppe allein reicht das, denn die Clopper-Pearson-Grenzen steigen mit der Zahl der Fälle „vorn“. Gilt eine
     Lesart nur unter einer der beiden Annahmen, lautet sie „nicht eingegrenzt (Ausfälle)“.
   - **Fisher-Test zwischen den Gruppen:** nachgerechnet für **jede zulässige Verteilung** der fehlenden Fälle. Bei a Ausfällen unter
     den Fehlaufgaben und b unter den berechtigten sind das (a + 1)(b + 1) Kombinationen, je Gruppe 0 bis alle fehlenden vorn;
     höchstens 5 × 27 = 135.
   - Die gleichgerichteten Annahmen allein reichen hier nicht: Eine gegenläufige Verteilung, etwa die fehlenden Fehlaufgaben hinten
     und die fehlenden berechtigten vorn, kann den Unterschied aufheben, auch wenn beide gleichgerichteten Annahmen signifikant
     sind (Review vom 18.12.2026, an künstlichen Zahlen: p 0,0108 und 0,0185 gleichgerichtet, 0,1248 und 0,0010 gegenläufig).
   - Ein Fisher-Test zählt als signifikant nur, wenn er es unter allen Kombinationen in derselben Richtung ist. Sonst lautet das
     Ergebnis „kein Unterschied nachgewiesen (Ausfälle)“. Der Bericht nennt den größten p-Wert und seine Kombination.

   Bei F2 zählen die Fälle, weil F2 nicht von KataGo abhängt.
5. **Wiederholung:** 20 Fälle, die ersten 20 nach Seed, laufen ein zweites Mal, im selben Job und auf demselben Runner, nach dem
   ersten Durchgang.
   - **F2:** Q, `Q_0` bis `Q_4`, `N` und die übernommenen Besuche müssen bitgleich sein.
   - **KataGo:** Jede Bewertung läuft auch hier in einem frischen Prozess. „Gleich“ heißt: `rootInfo.visits`, `rootInfo.winrate`,
     `rootInfo.scoreLead` und `moveInfos[0].move` sind als JSON-Werte identisch, für Komi 7,5 und 0.
   - Eine Abweichung in einem dieser Felder macht den Lauf ungültig.
   - Weichen CPU-Modell oder Runner-Abbild zwischen Teilen ab, berichtet der Bericht das. Ungültig wird der Lauf dadurch nicht,
     denn jeder Fall wird nur innerhalb seines Jobs verglichen.

Kein Teil wird nachgespielt, um ein Ergebnis zu ändern. Ein technischer Abbruch darf einmal identisch wiederholt werden.

## 8. Was ein Ergebnis nicht aussagt

- **Gegenrechnung ist keine neue Suche:** Ohne den Term hätte die Suche andere Pfade gewählt. F2 zeigt die Wirkung eines Terms auf
  dieser Suche, nicht das Verhalten einer geänderten Engine. Das misst erst eine eigene Festlegung mit Schalter.
- **Übernommene Besuche:** Q an der Aufgabeentscheidung enthält Bewertungen aus früheren Suchen, also aus Stellungen vor der
  Aufgabestellung. Die Gegenrechnung behandelt sie wie die Engine; ihren Anteil weist F2 beschreibend aus.
- **Nur die letzte Entscheidung:** F2 betrachtet die Aufgabeentscheidung, nicht die vier vorangehenden Züge der Serie.
- **KataGo ist ein Bewerter, kein Beweis:** 1 000 Besuche sind stark, aber keine exakte Lösung. Seine Sicht ist die Vergleichsgröße,
  nicht die Wahrheit (§4).
- **Gleiche Bedingungen wie zuvor:** Selbstspiel, 120 Simulationen, Stand `ec417085`.

## 9. Ablauf und Dauer

1. **Umsetzung**, nach eigenem Go, eigener PR:
   - Werkzeug `auswertung/aufgabe-q-ursache/` mit Kopie, Messmittel, Gegenrechnung, Anfragen an KataGo und Bericht;
   - Workflow mit den Modi `probe` und `haupt`; F1 und F2 dürfen in getrennten Jobs laufen.
   - **Tests:**
     - Anker;
     - ohne Messmittel gleich dem Original;
     - **Messmittel ohne Wirkung:** eine ganze Partie bis zur Aufgabe mit und ohne Messmittel ergibt dieselbe Zugfolge,
       bitgleiches Q und dieselbe Zahl verbrauchter Zufallszahlen;
     - **Baumübernahme:** Zwei Suchen derselben Farbe laufen mit übernommenem Teilbaum.
       - Das gewählte Kind hat mehr Besuche als die letzte Suche Simulationen.
       - `Q_0` ergibt Q exakt.
       - Eine Attrappe, deren `_frischeWurzel` die Schattensummen nicht übernimmt, fällt durch (Gegenprobe).
     - **Jede Gegenrechnung ändert nur ihren Term**, geprüft an Brettern mit Gefangenen, mit `deathTransfer`-Gruppen und mit
       Benson-lebenden Ketten, Toleranz 1e−9:
       - G1 unterscheidet sich vom Original genau um den Gefangenensaldo;
       - G2 genau um die Summe der Übertragungen;
       - G3 nur an Benson-lebenden Ketten;
     - G0 ergibt Q exakt an einer erzwungenen Aufgabe;
     - KataGo-Konfiguration nach §4;
     - Bericht an Attrappen mit jeder Regel aus §7, den Ausfallgrenzen je Gruppe, der Sensitivität und den Lesarten aus §4 und §5;
       darunter eine Attrappe, bei der beide gleichgerichteten Annahmen signifikant sind, eine gegenläufige aber nicht (Ergebnis
       „kein Unterschied nachgewiesen (Ausfälle)“).
2. **Probe**, nach eigenem Go: die ersten 20 Fälle, mit Wiederholung und Zeitmessung für F1 und F2.
   - **Aufteilung:** Allein KataGo bräuchte nach der Hochrechnung in §9 für 20 Fälle × 2 Komi × 2 Durchgänge × 90 Sekunden rund
     120 Minuten. Das ist die Jobgrenze (Review vom 18.12.2026).
   - Die Probe läuft deshalb in **5 Teilen zu je 4 Fällen**. Jeder Teil rechnet F1 und F2 und wiederholt seine Fälle selbst, im selben
     Job. Hochgerechnet braucht ein Teil rund 25 Minuten für KataGo plus das Nachspielen.
   - Jeder Job hat die Grenze von 120 Minuten. Ein Abbruch durch diese Grenze gilt als technischer Abbruch (§7) und wird einmal
     identisch wiederholt; danach ist die Probe ungültig.
3. **Hauptlauf**, nach Review und eigenem Go.

**Dauer, Annahme, nicht gemessen:**
- **Nachspielen mit Messmittel:** etwa 20 bis 60 Sekunden je Fall.
  - Lauf 3 brauchte rund 29 Sekunden je Partie, samt Fortsetzung und GNU Go.
  - Hinzu kommen vier zusätzliche Bewertungen je Simulation der aufgebenden Farbe.
- **KataGo:**
  - Grundlage ist die Zeitprobe der KataGo-Gebietsstufe (`docs/katago-gebiet-vorabfestlegung.md` §8): 229,86 Sekunden für
    20 Stellungen bei 128 Besuchen, in einem anderen Aufbau.
  - Linear hochgerechnet sind das etwa 90 Sekunden je Bewertung bei 1 000 Besuchen.
  - 1 284 Bewertungen (622 × 2 plus 20 × 2 Wiederholungen) ergeben so rund **32 Runner-Stunden**, dazu die Programmstarts.
- **Korrektur:** Meine erste Schätzung von 3 bis 4 Runner-Stunden für alles war zu niedrig. Korrigiert nach dem Review vom
  18.12.2026.
- **Bemessung nach der Probe:**
  - Die Probe misst beide Teile.
  - Die Zahl der Teile wird so gewählt, dass ein Teil nach den Probezeiten höchstens 60 Minuten braucht, einschließlich seiner
    Wiederholungen (Jobgrenze 120 Minuten).
    Sie steht vor dem Hauptlauf als Nachtrag fest.
  - Ergibt die Hochrechnung aus der Probe mehr als 40 Runner-Stunden, entscheidet Hazeberry vor dem Hauptlauf über die Besuche.
    Eine Änderung steht dann als Nachtrag vor dem Hauptlauf, nicht danach.

## 10. Entschieden vor dem Merge

Entscheidungen aus dem Review vom 18.12.2026, von Hazeberry am selben Tag bestätigt:

1. **Besuche:** 1 000, vorbehaltlich der Zeitprobe (§9).
2. **Hauptwert F1:** Gewinnwahrscheinlichkeit über 0,5; `scoreLead` > 0 wird zusätzlich berichtet (§4).
3. **Neuentscheidung mit Schalter je Term:** zunächst nicht. Darüber wird erst nach dem Ergebnis von F2 entschieden, in einer eigenen
   Festlegung.

## Nachtrag 1: Umsetzung (18.12.2026)

Hazeberry hat am 18.12.2026 gesagt: „Go für die Umsetzung der Ursachen-Untersuchung“. Kein Go für Probe oder Hauptlauf.

**Umgesetzt:**
- **Werkzeug:** `auswertung/aufgabe-q-ursache/` mit `lauf.js`, `vorlade.js` und `katago.cfg`.
- **Workflow:** `.github/workflows/aufgabe-q-ursache.yml` mit den Modi `probe` (5 Teile) und `haupt` (Teilezahl als Eingabe).
- **Tests:** `tests/aufgabe-q-ursache.js`, mit 12 Tests zu allen Punkten aus §9 Schritt 1.

**Auslegungen, die das Doc nicht wörtlich festlegt:**
1. **Ende der Partie:** Die Partie endet mit der ursprünglichen Aufgabe; nichts wird unterdrückt. Regel 2 prüft deshalb:
   - die Zahl der Züge bis zur Aufgabe;
   - die Aufgabe durch die erwartete Farbe;
   - genau einen Protokolleintrag;
   - Q bitgleich mit Lauf 3 (`ergebnis.json`, Feld `q`).
2. **Umfang der Schattensummen:** Sie werden für alle Suchen der aufgebenden Farbe ab Zug 1 geführt, sonst nur für diese Farbe.
3. **Test der Baumübernahme:** In kurzen Harness-Partien trifft die Übernahme das gewählte Kind selten. Der Test „mehr Besuche als
   Simulationen“ läuft deshalb im Prozess:
   - erste Suche mit 1 000 Simulationen;
   - dann eine der meistbesuchten Antworten aus dem gespeicherten Baum;
   - zweite Suche mit 2 Simulationen.

   Die Gegenprobe ohne Übernahme der Schattensummen läuft als Harness-Partie in einem eigenen Prozess.
4. **Wiederholung und Ausfälle:** Fehlt eine KataGo-Bewertung im ersten Durchgang oder in der Wiederholung, gilt das als
   Abweichung (Regel 5). Das entspricht der Q-Untersuchung: Zwei gleiche Fehler sind keine bestandene Wiederholung. Folge: Ein
   KataGo-Ausfall unter den ersten 20 Fällen macht den Lauf ungültig, auch unterhalb der Grenzen aus Regel 4.
5. **Ausfallgrenzen in der Probe:** 5 % je Gruppe, abgerundet. Praktisch greift dort vorher Regel 5, weil alle 20 Fälle wiederholt
   werden.
6. **KataGo:**
   - **Frist:** 20 Minuten je Bewertung; eine Überschreitung ist ein Ausfall mit Grund.
   - **Zufallsquellen** (Hazeberry, 18.12.2026, vor dem Push): KataGo v1.18.1 liest im Analysis-Modus `searchRandSeed` nicht aus
     der Konfiguration. Die Konfiguration setzt deshalb `forDeterministicTesting = true`, zusammen mit `nnRandomize = false`,
     `numAnalysisThreads = 1`, `numSearchThreadsPerAnalysisThread = 1` und `numEigenThreadsPerModel = 1`.
   - **Prüfung:** `pruefeKatagoCfg` verlangt diese fünf Werte und einen festen `nnRandSeed`; der Test erkennt jede Abweichung
     einzeln. `searchRandSeed` steht nicht mehr in der Konfiguration, weil die Analysis-Engine ihn nicht liest.
   - **Nachweis:** Ob die Bewertungen bitgleich sind, zeigt die Wiederholung in der Probe.
   - **Protokoll:** `logToStderr = true`. Die ersten 12 Zeilen der Ausgabe stehen je Bewertung in den Rohdaten, als Nachweis des
     Backends.
7. **Hochrechnung:** Der Bericht der Probe rechnet aus den gemessenen Mittelwerten die Runner-Stunden des Hauptlaufs und die
   Mindestzahl der Teile für höchstens 60 Minuten je Teil hoch. Das ist eine Annahme, kein Messwert.

**Lokal geprüft, kein Messlauf:**
- **Erzwungene Partie:** 30 Züge, 40 Simulationen, Aufgabe von Schwarz.
  - Mit und ohne Messmittel ist der Rohdump bytegleich mit dem Original.
  - Beide verbrauchen 2 618 301 Zufallszahlen.
  - G0 ergibt Q an allen 16 Suchen exakt.
- **Gegenprobe ohne Übernahme der Schattensummen:** G0 weicht um 0,071 ab.
- **Nicht geprüft:** KataGo lief lokal nicht. Der Netz-Host ist im Container nicht erreichbar, und ein Lauf gehört in Actions.

## Nachtrag 2: Korrekturen nach dem Review zu #544 (18.12.2026)

Das Review fand drei Fehler in der Umsetzung, die CI blieb trotzdem grün. Alle drei hätten den Lauf ungültig gemacht oder eine
Prüfung ausgehöhlt. Ich habe jeden am Code und am Rohdump bestätigt.

1. **Dateinamen:** `partie()` schrieb `ab-<Seed>.json`, `ladeFall()` suchte `ab.json-<Seed>`. Jeder Fall wäre an „Datei fehlt“
   gescheitert.
   - **Korrektur:** Eine Funktion `datei()` bildet alle Namen, zum Schreiben und zum Lesen.
2. **Aufgabe als Ereignis:** Das Harness von `ec417085` schreibt die Aufgabe als eigenes letztes Ereignis: Zug `zuege + 1`, Farbe des
   Aufgebenden, `idx` −1, ohne Suche. Der Bericht erwartete genau `zuege` Ereignisse; Regel 2 hätte jeden Fall verworfen. Die
   Attrappen der Tests kannten das Ereignis nicht.
   - **Korrektur:** Regel 2 prüft das Aufgabeereignis getrennt (Zug, Farbe, `idx` −1, `sims` null). Danach vergleicht sie die
     `zuege` Züge davor mit dem Archiv und `roh.zuege` mit `zuege`.
3. **KataGo in der Wiederholung:** Der Vergleich prüfte nur Gleichheit von vier Feldern. Zwei gleich falsche Antworten (falsche
   Farbe am Zug, falsche Zugnummer, ein Besuch, kein bester Zug) galten als bestanden.
   - **Korrektur:** Beide Bewertungen werden zuerst einzeln mit derselben Prüfung wie im ersten Durchgang geprüft, dann verglichen.
   - **Neu in dieser Prüfung:** mindestens 1 000 Besuche (`rootInfo.visits`) und ein bester Zug. Meldet KataGo regelmäßig weniger
     Besuche als `maxVisits`, zeigt das die Probe als Ausfälle. Dann entscheidet Hazeberry vor dem Hauptlauf.

**Neuer Durchlauftest:**
- **Ablauf:** Er spielt den kürzesten Fall des Archivs (Seed 29600266, 68 Züge, nicht unter den ersten 20) mit dem echten Harness von
  `ec417085` und 120 Simulationen über `partie()` nach. KataGo bewertet über `katago()` mit einer Attrappe. Danach liest `ladeFall()`
  die geschriebenen Dateien ein, und der Bericht wertet aus.
- **Ergebnis lokal:**
  - Der Fall ist gültig.
  - Q ist bitgleich mit Lauf 3, G0 exakt.
  - Ohne das Aufgabeereignis ist er ungültig.
- **Gegenprobe:** Gegen das Werkzeug vor dieser Korrektur schlagen 5 der 13 Tests an, darunter der Durchlauftest.

**Ergänzung (zweites Review zu #544):** Die beschreibende Aufschlüsselung nach übernommenen und neuen Besuchen war ungeprüft.
Regel 2 verlangt jetzt zusätzlich:
- ganzzahlige übernommene Besuche zwischen 0 und N;
- fünf endliche übernommene Schattensummen;
- Summen von 0, wenn nichts übernommen wurde.

Regel 5 vergleicht in der Wiederholung auch die übernommenen Schattensummen. Drei Regressionstests decken genau diese Fälle ab:
- 8 übernommene bei 7 Besuchen;
- fehlende übernommene Summen;
- abweichende übernommene Summen in der Wiederholung.

Ein vierter Test prüft Summen ungleich 0 ohne übernommene Besuche.

## Nachtrag 3: Zeitprobe (18.12.2026)

Hazeberry hat am 18.12.2026 „Go für Zeitprobe“ gesagt. Gelaufen ist
[Actions 50327497437](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/50327497437) von 16:31 bis 17:42 MEZ, auf
`main` (`a47eeecc`), im Modus `probe` mit 5 Teilen zu je 4 Fällen. Die Rohdaten liegen unter `docs/daten/aufgabe-q-ursache/probe-lauf1/`.

**Gültig:**
- Alle 20 Fälle sind reproduziert, mit Q bitgleich zu Lauf 3.
- G0 ist exakt.
- Die Wiederholungen sind 20 von 20 gleich, für F2 und für KataGo mit Komi 7,5 und 0.
- Es gab keinen KataGo-Ausfall. Jede Bewertung hatte genau 1 000 Besuche (`rootInfo.visits`).

**Umgebung:** Die Teile liefen auf vier CPU-Modellen (AMD EPYC 9V74, 9V45 und 7763, Intel Xeon 6975P-C), alle mit Abbild ubuntu24
20261129.29.1. Die Wiederholung im selben Job war trotzdem überall bitgleich.

**Zeiten, gemessen:**

| Größe | Wert |
|---|---|
| Nachspielen bis zur Aufgabe | 21,7 s je Partie (Mittel über 20) |
| KataGo, 1 000 Besuche | 221,7 s je Bewertung (Mittel über 40, ohne Wiederholungen) |
| Teile | 2 693 bis 4 180 s, also 45 bis 70 Minuten für 4 Fälle und 4 Wiederholungen |

- **Hochrechnung für den Hauptlauf (Annahme):** (622 + 20) × (21,7 s + 2 × 221,7 s), also rund **83 Runner-Stunden**.
- **Teile:** Für höchstens 60 Minuten je Teil wären mindestens 83 Teile nötig.
- **Vergleich mit der Annahme in §9:** Dort standen 90 s je Bewertung und rund 32 Stunden. Die gemessenen 221,7 s sind das 2,5-Fache.

**Folge nach §9:** Die Hochrechnung liegt über 40 Runner-Stunden. Hazeberry entscheidet vor dem Hauptlauf über die Besuche. Eine
Änderung steht dann als Nachtrag vor dem Hauptlauf.

**Beschreibend, kein Urteil:** Die Probe hat 5 Fehlaufgaben und 15 berechtigte Aufgaben, zu wenig für eine Aussage.
- **F1:** KataGo sieht alle 5 Fehlaufgaben vorn und keine der 15 berechtigten.
- **F2:**
  - G1 hebt Q in 19 von 20 Fällen über die Schwelle, in beiden Gruppen.
  - Kein Fall hatte übernommene Besuche am gewählten Kind (`nVorher` 0 in allen 20).

## Nachtrag 4: Festlegung vor dem Hauptlauf (18.12.2026, 20:32 MEZ)

Hazeberry hat am 18.12.2026 gesagt: „Go für den Hauptlauf mit 1.000 KataGo-Besuchen und 125 Teiljobs. Die 83 Runner-Stunden sind
akzeptiert.“ Damit gilt für den Hauptlauf:

- **Besuche:** 1 000, unverändert gegenüber §4. Damit ist die Entscheidung aus §9 getroffen, die nötig wurde, weil die
  Hochrechnung über 40 Runner-Stunden lag.
- **Teile:** 125. Bei der Zuteilung `i % 125` trägt jeder Teil 4 bis 6 Einheiten, gezählt als Fälle plus Wiederholungen.
  - Mit der Probe gerechnet sind das bis zu 6 × 465 s, also etwa 47 Minuten.
  - Mit dem langsamsten Teil der Probe (522 s je Einheit) sind es etwa 52 Minuten, unter der Grenze von 60 Minuten.
  - Die Rechnung ist eine Annahme, keine Messung.
- **Hochrechnung im Bericht:** „mindestens 83 Teile“ war falsch. Sie verteilt die Gesamtzeit gleichmäßig und übersieht, dass ein Teil
  ganze Fälle bekommt und manche Teile zusätzlich Wiederholungen tragen. Bei 83 Teilen hätten einzelne Teile 8 Fälle und eine
  Wiederholung, rund 70 Minuten. Die Korrektur des Werkzeugs folgt getrennt; sie ändert nichts an Messung und Gültigkeit.

## Nachtrag 5: Hauptlauf (19.12.2026)

[Actions 50372389039](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/50372389039), `main` (`a47eeecc`), Modus `haupt`,
125 Teile, 1 000 Besuche (Nachtrag 4). Rohdaten unter `docs/daten/aufgabe-q-ursache/haupt-lauf2/`:

| Datei | SHA-256 |
|---|---|
| `ergebnis.json` | `ac33649df9b0f744db24acf5f6a9bd20151a6a047ba9f4ba914febb68a344fc5` |
| `rohdaten.tar.gz` | `7fc8bc7cbba6952c86b584d6f4760df98cfde4ab772ed1c38d59ce961af84e03` |

**Ablauf mit technischem Abbruch:**
- **Versuch 1** lief ab 18.12. 20:32 MEZ und endete am 19.12. um 01:07 MEZ.
  - Teil 4 und Teil 50 scheiterten um 21:09 MEZ beim Auschecken des Repos. GitHub antwortete dreimal mit HTTP 503, die Teile
    rechneten nichts.
  - Der Bericht urteilte deshalb nicht: KEIN URTEIL, 10 Fälle und eine Wiederholung fehlten.
  - Sein Ergebnisbranch ist als `ergebnisse/aufgabe-q-ursache-haupt-lauf2-versuch1` gesichert (`25220ce2`). Hazeberry hat die
    gleiche Commit-SHA unabhängig geprüft.
- **Versuch 2** wiederholte nach §7 identisch nur die drei fehlgeschlagenen Jobs, also Teil 4, Teil 50 und den Bericht. Er lief am
  19.12. von 02:12 bis 03:06 MEZ, auf demselben Commit und im selben Lauf.
  - Der Bericht wertet die Artefakte der 123 Teile aus Versuch 1 zusammen mit den zwei Teilen aus Versuch 2 aus.
  - Den ursprünglichen Branchnamen hat Hazeberry vorher freigemacht.
  - Für künftige Wiederholungen trägt der Ergebnisbranch die Versuchsnummer (#548, #549).

**Gültig**, nachgezählt aus `ergebnis.json` und den Rohdaten:
- 125 von 125 Teilkennungen;
- 622 von 622 Fällen mit allen Dateien, jeder Seed einmal, davon 91 Fehlaufgaben und 531 berechtigte;
- 20 von 20 Wiederholungen gleich;
- kein KataGo-Ausfall;
- G0 überall exakt, die größte Abweichung ist 0.

**Umgebung:** Die Teile liefen auf sieben CPU-Modellen, alle mit dem Abbild ubuntu24 20261129.29.1.

**Zeiten:**
- 20,8 s je Partie;
- 226,7 s je KataGo-Bewertung;
- rund 85 Runner-Stunden.

Die Angabe „mindestens 85 Teile“ im Bericht ist die alte, falsche Hochrechnung (Nachtrag 4, korrigiert in #547).

**F1, KataGo an der Aufgabestellung** (Komi 7,5, Gewinnwahrscheinlichkeit > 0,5):

| | Fehlaufgaben | berechtigte |
|---|---|---|
| Hauptwert: vorn | 60/91 = 65,9 % [55,3 %; 75,5 %] | 24/531 = 4,5 % [2,9 %; 6,7 %] |
| Nebenwert: `scoreLead` > 0 | 60/91 = 65,9 % | 25/531 = 4,7 % |
| beschreibend: vorn mit Komi 0 | 42/91 = 46,2 % | 22/531 = 4,1 % |
| `scoreLead` des Aufgebenden, Median [Quartile] | +4,6 [−9,9; +17,1] | −33,9 [−50,0; −19,6] |

- **Lesart (§4):** „Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht“. Die untere Grenze
  liegt bei 55,3 % und damit über 50 %. Mangels Ausfällen gilt die Lesart unter jeder Annahme.
- **Vergleich:** Fisher p = 1,2 · 10⁻⁴⁰, also „KataGo sieht den Aufgebenden bei Fehlaufgaben häufiger vorn“.
- **Je Farbe vorn:**
  - Fehlaufgaben: Schwarz 14/21, Weiß 46/70.
  - Berechtigte Aufgaben: Schwarz 6/213, Weiß 18/318.
- **Komi:** 20 der 91 Fehlaufgaben sieht KataGo mit Komi 7,5 vorn und mit Komi 0 hinten.

**F2, Gegenrechnung auf denselben Suchpfaden** (Anteil Q′ > −0,95; Fisher, α 0,0125):

| Term | Fehlaufgaben | berechtigte | p | Lesart |
|---|---|---|---|---|
| G1 ohne Gefangenensaldo | 88/91 = 96,7 % | 516/531 = 97,2 % | 0,737 | kein Unterschied nachgewiesen |
| G2 ohne `deathTransfer` | 30/91 = 33,0 % | 134/531 = 25,2 % | 0,124 | kein Unterschied nachgewiesen |
| G3 Benson-Ausnahme | 13/91 = 14,3 % | 42/531 = 7,9 % | 0,069 | kein Unterschied nachgewiesen |
| G4 ohne Rollout | 10/91 = 11,0 % | 39/531 = 7,3 % | 0,289 | kein Unterschied nachgewiesen |

- **ΔQ durch G1:** im Median +0,27 bei den Fehlaufgaben und +0,26 bei den berechtigten.
- **Übernommene Besuche:** In keinem der 622 Fälle trug das gewählte Kind übernommene Besuche (`nVorher` 0).

**Was das sagt und was nicht** (§6, §8):
- **Lage an der Aufgabestellung (gemessen):** An zwei Dritteln der Fehlaufgaben sieht KataGo den Aufgebenden vorn, im Median mit
  4,6 Punkten. Bei den berechtigten Aufgaben ist das selten. Die Fehlaufgaben sind also überwiegend Aufgaben in Stellungen, die
  KataGo nicht als verloren sieht. Wie in §8 bleibt das KataGos Sicht, kein Beweis.
- **Kein Term trennt die Gruppen (gemessen):** Keiner der vier Terme wirkt bei Fehlaufgaben nachweisbar häufiger. Die erste
  Bedingung aus §6 ist erfüllt (KataGo sieht überwiegend vorn), die zweite nicht. §6 nennt deshalb keinen Kandidaten für eine
  Korrektur.
- **Gefangenensaldo (gemessen, gleich häufig in beiden Gruppen):** Ohne ihn läge Q an fast jeder Aufgabestellung über der Schwelle,
  bei 97 % der Fälle in beiden Gruppen. Er trägt die Q-Aufgabe also allgemein, trennt aber nicht. Die Unterscheidung zwischen
  berechtigter und falscher Aufgabe leistet er nicht.
- **Hypothese, nicht gemessen:** Eine Korrektur müsste die Q-Aufgabe von einer Lagebewertung abhängig machen, die die Gruppen trennt,
  statt einen einzelnen Term zu ändern. Das braucht eine eigene Festlegung.
- **Gegenrechnung ist keine neue Suche:** Wie eine Engine ohne den Term entschieden hätte, misst F2 nicht (§8). Die zurückgestellte
  Neuentscheidung mit Schalter (§10 Nr. 3) bleibt offen.
- **Übernommene Besuche:** Die Baumübernahme spielte an diesen 622 Entscheidungen keine Rolle. Die Schattensummen waren trotzdem
  nötig, um das sicher zu sagen.

**Nachprüfung (Review nach dem Lauf, 19.12.2026):**
- **KataGo über verschiedene CPUs:** Die ersten 20 Fälle liefen in der Probe und im Hauptlauf, meist in anderen Jobs.
  - Auf demselben CPU-Modell waren die Antworten bitgleich (3 von 3).
  - Auf verschiedenen Modellen wichen sie in 11 von 17 Fällen in den letzten Stellen ab: Gewinnwahrscheinlichkeit höchstens
    1,4 · 10⁻⁶, `scoreLead` höchstens 0,007 Punkte. Der beste Zug war gleich.
  - Bitgleich ist KataGo also nur je Maschine. §7 verlangte das nur im selben Job und ist erfüllt.
  - Auf das Ergebnis wirkt das nicht: Kein Fall der 622 liegt näher als 0,05 an der Schwelle 0,5 oder näher als 0,5 Punkte an
    `scoreLead` 0.
- **F2 über verschiedene CPUs:** Q und alle Schattensummen der 20 Fälle sind zwischen Probe und Hauptlauf bitgleich.
- **Übernommene Besuche nur außerhalb der Serie:** Ein kurzer Fall (Seed 29600266) wurde lokal mit Protokoll aller Suchen
  nachgespielt.
  - In 3 von 35 Suchen der aufgebenden Farbe trug das gewählte Kind übernommene Besuche (4 bis 17).
  - Bei keiner der fünf Suchen der Q-Serie war das so.
  - Dass es an allen 622 Entscheidungen null ist, passt dazu. Warum die Übernahme in der Serie ausbleibt, ist offen (Hypothese:
    Die Antwort des Gegners liegt in hoffnungslosen Stellungen selten im ausgebauten Teilbaum).
- **Vorzeichen:** Seed 29600000 (Weiß, Fehlaufgabe) als Probe der Umrechnung.
  - KataGo meldet für Schwarz 0,0006 und `scoreLead` −46,9, also für Weiß 0,9994 und +46,9.
  - GNU Go wertete das Ende mit Weiß +42,5.
  - Die Richtung stimmt.
