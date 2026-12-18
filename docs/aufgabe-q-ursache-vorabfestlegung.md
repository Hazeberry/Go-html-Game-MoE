<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Ursache der Fehlaufgaben nach Q (Vorabfestlegung)

**Stand: 18.12.2026, vor jeder Umsetzung und jedem Lauf. Status: festgelegt, nicht umgesetzt, nicht gelaufen.**

Hazeberry hat am 18.12.2026 gesagt: „Vorabfestlegung zur Ursache schreiben“. Das Doc enthält Vorgaben für Werkzeug, Workflow und
Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für einen Lauf. Danach braucht es
drei weitere Worte: für die Umsetzung (§9 Schritt 1), für die Probe (Schritt 2) und für den Hauptlauf (Schritt 3, erst nach einem
Review). Ergebnisse kommen als Nachtrag darunter; §1 bis §10 werden danach nicht mehr geändert.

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
  wird auf denselben Suchpfaden: ohne Gefangenenterm, ohne `deathTransfer`, mit Benson-Ausnahme, ohne Rollout. Wirkt ein Term bei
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
- Analysis-Engine, Regeln `chinese`, **1 000 Besuche**, `nnRandomize false` mit festem Seed, `reportAnalysisWinratesAs = BLACK`.

**Ablauf je Fall:** Die Zugfolge des Archivs bis zur Aufgabestellung wird zweimal bewertet, mit Komi 7,5 und mit Komi 0. Am Zug ist
der Aufgebende. Gelesen werden Gewinnwahrscheinlichkeit und Punktvorsprung (`scoreLead`) der Wurzel, umgerechnet auf die Sicht des
Aufgebenden.

**Hauptwert F1:** Anteil der Fälle, in denen KataGo den Aufgebenden mit Komi 7,5 **vorn** sieht, also mit einer
Gewinnwahrscheinlichkeit über 0,5. Berichtet wird er getrennt für Fehlaufgaben und berechtigte Aufgaben, je mit Clopper-Pearson
(95 %).

**Lesart F1, nur für die Fehlaufgaben:**

| Anteil „KataGo sieht den Aufgebenden vorn“ unter den 91 | Lesart |
|---|---|
| untere Grenze > 50 % | „Überwiegend gab die Engine Stellungen auf, die KataGo als gewonnen sieht“ (Fehlbewertung an der Aufgabestellung) |
| obere Grenze < 50 % | „Überwiegend war die Stellung nach KataGo nicht gewonnen“ (der Sieg kam später) |
| sonst | „nicht eingegrenzt“ |

**Vergleich:** Fehlaufgaben gegen berechtigte Aufgaben, exakter Test nach Fisher, zweiseitig, α = 0,05.

**Beschreibend:**
- dasselbe mit Komi 0;
- `scoreLead` (Median, Quartile) je Gruppe und Farbe;
- Fälle, die KataGo mit Komi 7,5 vorn und mit Komi 0 hinten sieht, je Farbe, als Brücke zu H-K;
- unter den berechtigten Aufgaben die, die KataGo trotzdem vorn sieht.

## 5. F2: Gegenrechnung der Bewertungsterme auf denselben Suchpfaden

**Werkzeug-Kopie mit Messmittel:** Eine Kopie der `index.html` von `ec417085` bekommt einen Haken, der an der Aufgabeentscheidung
Folgendes aufzeichnet, ohne Zufall zu verbrauchen und ohne die Suche zu ändern:
- je Simulation das Wurzelkind des Pfads;
- das Brett am Blatt vor dem Rollout mit den Gefangenen;
- das Brett, das am Ende des Rollouts bewertet wird, mit den Gefangenen;
- den Wert `v`, der zurückgeführt wird.

Die Kopie folgt dem Muster der Q-Untersuchung: Anker je genau einmal, ohne Haken gleich dem Original (Test). Aufgezeichnet wird nur
die Suche der ursprünglichen Aufgabeentscheidung, also des Zugs mit dem ersten Protokolleintrag der Q-Untersuchung.

**Gegenrechnung:** Für den gewählten Zug wird Q aus den aufgezeichneten Simulationen neu berechnet, mit einer geänderten
Blattbewertung (`tanh(Wert / mctsValueScale)`, gemittelt wie in der Suche):

| Gegenrechnung | Änderung |
|---|---|
| G0 (Kontrolle) | keine; muss das protokollierte Q exakt ergeben (§7) |
| G1 ohne Gefangenenterm | `captureWeight` 0 |
| G2 ohne `deathTransfer` | `deathTransfer` 0 |
| G3 Benson-Ausnahme | `bensonAliveExempt` 1 |
| G4 ohne Rollout | Blatt mit `evaluateBoard` bewertet statt mit dem Rollout-Ergebnis |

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
- der Zusammenhang mit F1: ΔQ bei Fällen, die KataGo vorn sieht, gegen den Rest.

## 6. Was F1 und F2 zusammen sagen sollen

- **Gibt die Engine nach KataGo überwiegend gewonnene Stellungen auf (F1)**, und wirkt dabei ein Term bei Fehlaufgaben häufiger (F2),
  dann ist dieser Term der erste Kandidat für eine Korrektur. Eine Korrektur braucht eine eigene Festlegung mit Schalter und Messung.
- **Waren die Stellungen nach KataGo überwiegend nicht gewonnen**, liegt der Schwerpunkt eher bei den späteren Fehlern des Gegners. Eine
  Korrektur der Bewertung ist dann weniger dringend als eine Messung der Aufgabe gegen stärkere Gegner (Hypothese).

## 7. Gültigkeit

Nur zwei Zustände. **Ungültig** heißt Bericht „KEIN URTEIL“ mit Grund, und der Lauf wird rot. Das gilt, wenn:

1. **Eingaben:** Archiv, `ergebnis.json` von Lauf 3 oder die Dateien von `ec417085` fehlen oder weichen in der SHA-256 ab; es sind
   nicht 622 Fälle mit 91 Fehlaufgaben; ein Teil fehlt oder trägt einen anderen Commit; ein Anker kommt nicht genau einmal vor.
2. **Reproduktion:**
   - Die nachgespielte Aufgabeentscheidung stimmt nicht mit Lauf 3 überein: Zugfolge bis dahin, Zug, Farbe, Text der Begründung
     und Q.
   - Das Q des Messmittels ist nicht exakt das protokollierte.
3. **Kontrolle G0:** Die Gegenrechnung ohne Änderung ergibt in einem Fall nicht exakt das protokollierte Q (Abweichung über 1e−12).
   Dann ist die Aufzeichnung der Pfade unvollständig.
4. **KataGo:** Mehr als 31 Fälle (5 %) bekommen nicht beide Bewertungen, mit Komi 7,5 und 0; solche Fälle zählen bei F1 nicht. Bis
   zu 31 nennt der Bericht sie mit Grund. Bei F2 zählen sie, weil F2 nicht von KataGo abhängt.
5. **Wiederholung:** 20 Fälle (die ersten 20 nach Seed) laufen ein zweites Mal. Aufgezeichnete Pfade, Gegenrechnungen und Antworten
   von KataGo müssen gleich sein.

Kein Teil wird nachgespielt, um ein Ergebnis zu ändern. Ein technischer Abbruch darf einmal identisch wiederholt werden.

## 8. Was ein Ergebnis nicht aussagt

- **Gegenrechnung ist keine neue Suche:** Ohne den Term hätte die Suche andere Pfade gewählt. F2 zeigt die Wirkung eines Terms auf
  dieser Suche, nicht das Verhalten einer geänderten Engine. Das misst erst eine eigene Festlegung mit Schalter.
- **Nur die letzte Entscheidung:** F2 betrachtet die Aufgabeentscheidung, nicht die vier vorangehenden Züge der Serie.
- **KataGo ist ein Bewerter, kein Beweis:** 1 000 Besuche sind stark, aber keine exakte Lösung. Seine Sicht ist die Vergleichsgröße,
  nicht die Wahrheit.
- **Gleiche Bedingungen wie zuvor:** Selbstspiel, 120 Simulationen, Stand `ec417085`.

## 9. Ablauf und Dauer

1. **Umsetzung**, nach eigenem Go, eigener PR:
   - Werkzeug `auswertung/aufgabe-q-ursache/` mit Kopie, Messmittel, Gegenrechnung, Anfragen an KataGo und Bericht;
   - Workflow mit den Modi `probe` und `haupt`;
   - **Tests:**
     - Anker;
     - ohne Haken gleich dem Original;
     - das Messmittel verbraucht keinen Zufall und ändert die Entscheidung nicht;
     - G0 ergibt Q exakt an einer erzwungenen Aufgabe;
     - jede Gegenrechnung ändert nur ihren Term;
     - Bericht an Attrappen mit jeder Regel aus §7 und den Lesarten aus §4 und §5.
2. **Probe**, nach eigenem Go: die ersten 20 Fälle, mit Zeitmessung.
3. **Hauptlauf**, nach Review und eigenem Go.

**Dauer, Annahme, nicht gemessen:**
- Nachspielen bis zur Aufgabestellung: etwa die Hälfte der Zeit je Partie aus Lauf 3.
- KataGo: zwei Bewertungen mit je 1 000 Besuchen je Fall.
- Zusammen etwa 3 bis 4 Runner-Stunden, bei 25 Teilen etwa 15 bis 30 Minuten Wandzeit.

## 10. Offen, zur Entscheidung durch Hazeberry (vor dem Merge)

1. **Besuche:** KataGo mit 1 000 Besuchen, wie bei den Zählungen mit KataGo, oder mehr?
2. **Hauptwert F1:** Gewinnwahrscheinlichkeit über 0,5 (Vorschlag) oder Punktvorsprung über 0?
3. **Neuentscheidung mit Schalter:** zusätzlich eine neue Suche an der Aufgabestellung je Term (`captureWeight` 0, `deathTransfer` 0,
   `bensonAliveExempt` 1), mit demselben Zufallsstrom? Das kommt einer geänderten Engine näher als die Gegenrechnung, kostet je Term
   eine Suche und hängt vom wiederverwendeten Baum ab. Mein Vorschlag: zunächst nicht, erst nach dem Ergebnis von F2.
