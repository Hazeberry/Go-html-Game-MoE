<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Endspiel-Nachbewertung der Kandidaten auf „Schwer“ (Vorabfestlegung, Entwurf)

**Stand: Entwurf, nichts umgesetzt, nichts gelaufen.** Umsetzung (Messwerkzeug, Workflow, Tests), Zeitprobe und
Auswertung beginnen **jeweils** erst nach eigenem „Go“ von Hazeberry; Läufe nur in GitHub Actions von `main`.
**Die Engine und das Spiel bleiben unberührt** (`index.html` wird nicht geändert). Es gibt keine automatische
Folgeentscheidung. Dieses Doc enthält Vorgaben für die Arbeit; Hazeberry liest es vor dem Merge.

## 1. Anlass und Frage

Der Vierarm-Versuch (`kandidaten-orakel-vierarm.md`, §14) hat gezeigt: Wird GNU Gos Zug (der **Orakelzug**, Stufe 10)
mit Spitzenprior angeboten, steigt der Endstand (S − N +30,4 [+23,3; +37,5] gegen Fuego, P − A +11,7 [+5,5; +18,0]).
Das Orakel ist ein Messmittel und im Spiel nicht verfügbar; ob sich der Effekt **ohne Orakel** nutzen lässt, ist dort
ausdrücklich als neue Frage mit eigener Vorabfestlegung offen gelassen.

**Frage dieses Doc (offline, nur Rangfolge):** Verschiebt eine **Nachbewertung** der 16 Wurzelkinder (Kandidatenzug,
eine von der Engine gewählte gegnerische Antwort, dann der verbleibende Flächengewinn) die Rangfolge so, dass der
Orakelzug **öfter aufsteigt als absteigt**, und was kostet das an Verdrängungen und Rechenzeit?

**Grenze der Aussage.** Eine Rangverbesserung des Orakelzugs ist **kein Spielstärkegewinn**. Gemessen wird kein
Endstand, kein Spiel gegen GNU Go oder Fuego, und es wird nichts über das Spielgefühl behauptet. Ein späterer Versuch
im Spiel wäre ein eigener Schritt mit eigener Vorabfestlegung und eigenem Go (Schalter, Standard „aus“).

## 2. Material und Teilung

**Quelle:** die gesicherten Stellungen aus `docs/daten/diagnose-p1p2/rohdaten/<archiv>/p2.jsonl.gz` (vier Archive
`leeres-brett-g-D`, `muster-ohne-vorgabe-g-D`, `muster-ohne-vorgabe-f-D`, `fuego-siege-D`; je 40 Partien, 30
Stellungen je Partie, Zug 80 bis 200, jeder zweite KI-Zug; zusammen 160 Partien, 4 800 Stellungen; alle 160 Partien
mit `reproduziert: true`). Je Stellung liegen `mc`, `g` (Orakelzug, −1 = GNU Go passt), `gespielt`, `vor`, `nach`
(Kandidatenliste vor und nach dem Endspiel-Netz) und `kids` (die 16 Wurzelkinder) vor. Die Brettstellung selbst ist
nicht gespeichert; sie wird durch **Wiederholung der Partie** (Archiv, Nummer, Seed) am Stand von
`diagnose-p1p2.md` §3 rekonstruiert. **Vorbedingung vor jedem Lauf:** Das Werkzeug prüft je Partie, dass die Wiederholung
alle KI-Züge bis Zug 200 gleich liefert und dass `kids` an der rekonstruierten Stellung gleich ist; sonst ist die
Partie **ungültig** (kein Urteil) und wird mit Grund gemeldet. Die Regel ist unabhängig vom Ergebnis der Nachbewertung.

**Teilung nach Partie, vor der Entwicklung.** Je Archiv werden die 40 Partien nach dem Hash von
`archiv/nr/seed` (SHA-256, aufsteigend sortiert) geteilt: die ersten 20 gehören zum **Entwicklungsteil**, die übrigen
20 zum **Prüfsatz** (zusammen 80 Partien, 2 400 Stellungen je Teil). Stellungen derselben Partie landen nie in
verschiedenen Teilen. Der Prüfsatz wird **nicht angesehen**, bevor Variante und Gewichtswahl (§4) festliegen, und
**genau einmal** ausgewertet.

**Orakelzug unter den 16 Kandidaten?** Je Stellung wird gezählt, ob `g` unter `kids` steht. **Stellungen ohne Orakelzug
unter den 16 Kandidaten** (Fall „fehlt“) und Stellungen mit `g = −1` werden **getrennt gezählt** und gehen **nicht** in
Aufstieg, Gleich und Abstieg ein: Eine Nachbewertung der 16 Kinder kann einen Zug, der nicht dabei ist, weder heben noch
senken. Ob ein Orakelzug aufgenommen werden sollte, wäre eine andere Frage. Der Bericht nennt je Teil und Archiv:
Stellungen gesamt, Orakel unter den 16, Orakel fehlt, GNU Go passt. Orakelzug-Anteil unter den 16 in `nach` war
bisher 38,9 % (`diagnose-p1p2.md` §9); die Nenner hier können abweichen und werden nicht vorab vermutet.

## 3. Die heutige Rangfolge und die Variante

**Heutige Rangfolge:** die Reihenfolge der 16 Kinder in `kids` (= die ersten 16 von `nach`), Rang 1 ist die Spitze.

**Variante (genau eine):** Für jedes der 16 Kinder *c* wird an der rekonstruierten Stellung

1. *c* gespielt (alle 16 sind legal, sonst wären sie keine Wurzelkinder),
2. die **gegnerische Antwort** von der Engine selbst gewählt (`getAIMove` für die Gegenfarbe, Stufe „hard“, gleiche
   Bedingungen wie in den Messungen: `mctsFixedSims` 120, Aufgabe aus, Komi 7,5; fester Seed je Stellung und Kind, damit
   die Rechnung wiederholbar ist; passt die Engine, wird die Stellung nach *c* bewertet),
3. die entstandene Stellung mit `estimateArea` (dieselbe Rohfläche wie im Aufgabekriterium, ohne Komi) bewertet:
   **Nachwert** *d(c)* = Fläche der eigenen Farbe minus Fläche der Gegenfarbe, aus Sicht der Farbe am Zug.

Eine zweite Antwort, mehr Tiefe, andere Bewertungen und der Orakelzug in der Bewertung gibt es **nicht**. Der Orakelzug
dient **erst bei der Auswertung** als Vergleich; weder die Nachbewertung noch die Wahl des Gewichts (§4) darf ihn
verwenden außer in der vorab festgelegten Auswertung des Entwicklungsteils.

**Neue Rangfolge:** Wert(*c*) = Rang_heute(*c*) + *w* · Rang_nach(*c*), wobei Rang_nach die Rangzahl nach *d(c)* absteigend
ist (Rang 1 = größter Nachwert; Gleichstand: der bessere heutige Rang vorn). Die neue Rangfolge sortiert nach Wert
aufsteigend, Gleichstand wieder nach heutigem Rang. Das ist eine reine **Rangmischung**; Scores und Priors der Suche
werden nicht verändert. Eine Mischung auf Prior-Ebene wäre eine andere Variante mit eigener Vorabfestlegung.

## 4. Gewichtswahl im Entwicklungsteil

*w* stammt aus der festen Menge {0,5; 1; 2; 4}. Im Entwicklungsteil wird je *w* gezählt (§5, Aufstieg, Gleich, Abstieg).
**Gewählt** wird das *w* mit der größten Differenz (Aufstiege − Abstiege); bei Gleichstand das kleinere. Gibt es **kein**
*w* mit mehr Aufstiegen als Abstiegen, endet der Versuch: Der Prüfsatz wird nicht ausgewertet, Ergebnis „keine tragfähige
Variante im Entwicklungsteil“ mit allen Zahlen. Das gewählte *w* wird im Doc nachgetragen, **bevor** der Prüfsatz läuft.

## 5. Auswertung am Prüfsatz

Je Stellung mit Orakelzug unter den 16: Rang_heute(g) gegen Rang_neu(g): **steigt auf**, **bleibt gleich**, **steigt ab**.

- **Primär** (wegen der Abhängigkeit der Stellungen einer Partie): je Partie die Differenz (Aufstiege − Abstiege); exakter
  Vorzeichentest über die Partien mit Differenz ≠ 0 (zweiseitig, 95 %), dazu Clopper-Pearson für den Anteil der
  Partien mit positiver Differenz. **Positiv** heißt: p < 0,05 und mehr Partien mit positiver als mit negativer Differenz.
- **Beschreibend:** dieselben Zählungen und der Vorzeichentest über Stellungen (Aufstiege gegen Abstiege, Gleich
  ausgeschlossen) mit Clopper-Pearson; **kein** Signifikanzurteil, weil die Stellungen einer Partie nicht unabhängig sind.
  Außerdem: mittlere Rangänderung, Aufteilung nach Archiv, nach Farbe der KI und nach Phase (Zug 80–120, 121–160, 161–200).
- **Verdrängung:** Wie oft ein bisheriger **Spitzenzug** (Rang 1 heute) nicht mehr Rang 1 ist, und in wie vielen dieser
  Fälle der neue Spitzenzug der Orakelzug ist; ferner wie oft der gespielte Zug (`gespielt`) nicht mehr Rang 1 wäre.
  Beschreibend, ohne Schwelle.
- **Rechenzeit:** Wanduhrzeit der Nachbewertung je Stellung (16 Kandidaten, je eine Engine-Antwort) auf demselben Runner
  in Median, 90. Perzentil und Maximum, und im Vergleich zur Zeit **einer** regulären Suche derselben Stellung (gleiche
  Bedingungen). **Vorschlag für die Lesart:** Median der Nachbewertung höchstens die Hälfte der regulären Suchzeit
  gilt als „nicht von vornherein zu teuer“; das ist eine Beschreibung, keine Gültigkeitsbedingung. Zeiten auf einem
  Actions-Runner sind keine Handyzeiten (`zeitbudget.md`); eine Übertragung auf das Handy ist nicht gemessen.

## 6. Gültigkeit

Zwei Zustände. **Gültig**, wenn: Teilung nach §2 eingehalten und im Bericht belegt (Hash-Reihenfolge, 20 + 20 je Archiv);
alle gewerteten Partien die Vorbedingung aus §2 erfüllen; je Stellung 16 Nachwerte vorliegen (Fehler einzeln gezählt);
keine Partie in beiden Teilen. Sonst **ungültig**, „kein Urteil“ mit Grund, der Lauf wird rot. Weniger als 100
Stellungen mit Orakelzug unter den 16 im Prüfsatz: ungültig für ein Urteil (zu kleiner Nenner), die Zahlen bleiben
sichtbar.

## 7. Ablauf und Aufwand

1. Vorabfestlegung (dieses Doc) → Hazeberry liest → **Go für die Umsetzung** (Werkzeug `auswertung/…`, Workflow nur von
   `main`, Tests; die Engine bleibt unberührt).
2. **Go für eine Zeitprobe** an 20 Stellungen aus dem Entwicklungsteil: Aufwand je Stellung messen, danach Budget und
   Paketgröße festlegen (16 Engine-Antworten je Stellung, bei 4 800 Stellungen insgesamt viel Rechenzeit; vor der Probe
   wird nichts geschätzt).
3. **Go für den Entwicklungslauf** (§4), Nachtrag des gewählten *w*.
4. **Go für den Prüfsatz-Lauf**, Auswertung genau einmal, Nachtrag mit Rohdaten unter `docs/daten/endspiel-nachbewertung/`.

## 8. Was ein Ergebnis nicht aussagt

- Positiv: Der Orakelzug steigt in den Prüfstellungen öfter auf als ab. **Nicht** bewiesen ist, dass die Engine dadurch
  stärker spielt, dass die Suche den aufgestiegenen Zug wählt, oder dass der Rang des Orakelzugs ein guter Ersatz für
  Zugqualität ist (Verwandtschaft mit GNU Go ist Hypothese, `kandidaten-orakel.md` §6).
- Null oder negativ: heißt **nicht**, dass die Nachbewertung wirkungslos ist, nur dass sie den Orakelzug unter diesen
  Bedingungen und mit dieser einen Variante nicht nach vorn bringt; andere Bewertungen, Tiefen oder Mischungen sind nicht
  geprüft.
- Die Rohfläche kennt weder Komi noch tote Steine; ihre Fehler gehen in die Nachwerte ein.
- Fall „Orakel fehlt“ bleibt unbehandelt; er ist ein eigenes Thema.

## 9. Offene Punkte zur Entscheidung durch Hazeberry

1. **Teilung 50 : 50 nach Partie** (20 + 20 je Archiv) und die feste Menge für *w* sind meine Vorschläge.
2. **Rangmischung** (§3) statt Prior-Mischung: so bleibt die Variante eindeutig und rein offline prüfbar.
3. **Primärtest auf Partieebene**, Stellungsebene nur beschreibend.
4. **Zeitgrenze „Median ≤ halbe Suchzeit“** nur als Lesart, nicht als Schwelle.
5. „Schwer“ meint hier die Bedingungen der Stufe „hard“ für Engine-Antworten und die spätere Anwendung; Leicht und Mittel
   bleiben unberührt.
