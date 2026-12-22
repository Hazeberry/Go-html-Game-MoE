<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Stufe G – Schützt KataGos Vorschlag schwache eigene Ketten? (Vorabfestlegung, Entwurf)

**Stand: 16.12.2026, Entwurf. Nichts umgesetzt, nichts gerechnet.** Umsetzung und Archivrechnung brauchen **jeweils** eine eigene Freigabe von
Hazeberry. Die Rechnung läuft in GitHub Actions von `main`. Es gibt keine neue KataGo-Anfrage und keine Partie. **Das Spiel bleibt unverändert.**
Dieses Doc enthält Vorgaben für die Arbeit; Hazeberry liest es vor dem Merge.

## 1. Anlass und Frage

In [Stufe E](katago-bouzy-vorabfestlegung.md#12-ergebnis-des-hauptlaufs) bevorzugte KataGo seinen Vorschlag **K** deutlich gegenüber dem Zug **B**
auf Rang 16, obwohl B seine neu beanspruchten Felder nach Bouzys Karte meist behielt. [Stufe F](katago-gebietssicherung.md) zeigte: Nach KataGos
Besitzschätzung liegt K auf eigenem Gebiet und auf dem Rest des Bretts im Mittel vorn; ein spezifischer Vorteil beim eigenen Gebiet ist nicht
nachgewiesen. Ein Teil des Vorteils auf eigenen Feldern lag auf **besetzten** Punkten (nur auf leeren eigenen Feldern: 0,011 statt 0,033 gegen
GNU Go, 0,029 statt 0,044 gegen Fuego; Beobachtung nach Sichtung, nicht vorab festgelegt).

**Hypothese, aus dieser Beobachtung abgeleitet:** K stärkt gefährdete eigene Ketten häufiger als B.

**Hauptfrage je Gegner:** Haben die Ketten der KI, die in der Ausgangsstellung schwach sind, nach einer gegnerischen Antwort bei K häufiger mehr
Freiheiten als bei B?

Die Hauptgröße ist **regelbasiert**, also aus Brett und Regeln berechnet und nicht aus KataGos Bewertung. So entfällt die Zirkularität von Stufe F,
in der KataGo seinen eigenen Vorschlag bewertete. KataGos Besitzschätzung kommt nur beschreibend dazu.

**Wichtige Grenze vorab:** Die Hypothese stammt aus Beobachtungen an **denselben** Entscheidungen, die hier ausgewertet werden. Einen unberührten
Prüfsatz gibt es nicht. Das Ergebnis ist deshalb eine **gezielte Nachprüfung**, keine unabhängige Bestätigung. Die regelbasierte Hauptgröße ist bisher
nicht gerechnet worden.

## 2. Material

- Stufe E, Lauf 2: `docs/daten/katago-bouzy/lauf2/` auf Commit `0f7de7b28cfe66cf20ef8ad2548fa37e31866ca4` (`ergebnis.json` gültig, Lauf 49767529483).
  Für jede Entscheidung liefert `rohdaten.tar` die Bretter **S** (vor dem Zug), **B1** und **K1** (nach B bzw. K) sowie **B2** und **K2** (nach der
  jeweiligen Antwort von KataGo), dazu KataGos Besitzschätzung. Die KI-Farbe und die Partie kommen aus `faelle.csv`.
- **235 Hauptentscheidungen** (`art=h`): 114 gegen GNU Go, 121 gegen Fuego. Sie stammen aus 87 Partien und 24 Blöcken. Die 28 Wiederholungen
  (`art=w`) dienen nur der Kontrolle (§6).
- Historische KI `e40d82e`, 120 Simulationen, ohne Vorgabe, KI als Schwarz und als Weiß.

## 3. Definitionen (vorab fest)

- **Kette:** zusammenhängende Steine der KI-Farbe in S, Nachbarschaft über die vier Richtungen.
- **Freiheiten:** leere Nachbarpunkte einer Kette.
- **Schwach:** eine Kette mit **höchstens 2 Freiheiten in S**. Ketten mit 3 oder mehr Freiheiten heißen **übrige Ketten**.
- **Verfolgung:** Die Steine einer schwachen Kette c werden in B2 und K2 wiedergefunden. Sind sie dort geschlagen, zählt c mit **0** Freiheiten.
  Sonst zählt die Freiheitenzahl der Kette, die die Steine von c in diesem Brett enthält, auch wenn sie inzwischen mit anderen Steinen verschmolzen
  ist. Der Wert wird bei **4** gekappt: Eine Kette mit 4 oder mehr Freiheiten gilt als vorerst ungefährdet. So kann eine Verschmelzung mit einer
  großen Gruppe das Maß nicht beliebig aufblähen.
- **Je Entscheidung:** L_X = Summe der gekappten Freiheiten aller schwachen Ketten im Brett X; **D = L_K2 − L_B2**.

## 4. Hauptmaß und Entscheidung

Ausgewertet werden nur Entscheidungen mit **mindestens einer schwachen Kette** in S. Ihre Zahl wird je Gegner berichtet, ebenso die Zahl der
Entscheidungen ohne schwache Kette.

**Test auf Partieebene** (Entscheidungen einer Partie sind nicht unabhängig): Je Partie ist *P* = (Zahl der Entscheidungen mit D > 0) − (Zahl der
Entscheidungen mit D < 0).
- Partien mit *P* = 0 gehen nicht in den Test ein; ihre Zahl wird getrennt ausgewiesen.
- Exakter Vorzeichentest über die Partien mit *P* ≠ 0, zweiseitig, α = 0,05.
- Clopper-Pearson (95 %) für den Anteil der Partien mit *P* > 0 unter den Partien mit *P* ≠ 0.

**Lesart je Gegner:**
- p < 0,05 und mehr Partien mit *P* > 0: **K stärkt schwache eigene Ketten häufiger als B.**
- p < 0,05 und mehr Partien mit *P* < 0: **B stärkt sie häufiger.**
- Sonst **kein nachgewiesener Unterschied**.

Die beiden Gegner werden getrennt beurteilt. Eine gemeinsame Aussage verlangt dieselbe Lesart bei beiden. Eine Sensitivitätsanalyse ohne
`fuego-siege` entfällt, weil die Entscheidungen aus Stufe E nicht nach diesem Archiv gebildet wurden.

## 5. Beschreibend (ohne Signifikanzurteil)

- Je Gegner die Zahl der Entscheidungen mit D > 0, D = 0 und D < 0, Mittel und Median von D, dazu ein Band aus 10 000 Blockziehungen über die
  24 Blöcke (fester Seed, wie Stufe F).
- **Geschlagene Steine:** Zahl der Steine schwacher Ketten, die in B2 bzw. K2 geschlagen sind; Zahl der Entscheidungen, in denen eine schwache Kette
  nach der Antwort nur eine Freiheit hat (Atari), getrennt für B2 und K2.
- **Nähe des Zugs:** Anteil der Entscheidungen, in denen B bzw. K direkt an eine schwache Kette grenzt. Damit wird sichtbar, ob K die Kette selbst
  bespielt.
- **Ohne Antwort:** dieselbe Größe D₁ = L_K1 − L_B1 nach dem Zug und vor der Antwort.
- **Andere Schwelle:** dieselbe Rechnung mit „schwach = höchstens 3 Freiheiten“; nur zur Einordnung, sie ändert die Lesart nicht.
- **KataGo, zirkulär:** KataGos Besitzdifferenz K − B nach der Antwort, je Entscheidung gemittelt über (a) Steine schwacher Ketten, (b) Steine
  übriger Ketten und (c) leere eigene Felder wie in Stufe F; dazu (a) − (b) mit Band. Spearman zwischen D und P₁. KataGo hat K selbst
  vorgeschlagen, deshalb ist das keine unabhängige Bestätigung.
- Je Gegner und KI-Farbe.

## 6. Gültigkeit

Zwei Zustände. **Gültig**, wenn alle folgenden Bedingungen erfüllt sind; sonst **ungültig**, „kein Urteil“ mit Grund, und der Lauf wird rot.

- Die Eingaben werden per `git show` aus Commit `0f7de7b` gelesen, ihre SHA-256 stehen im Bericht, `ergebnis.json` von Stufe E ist gültig mit
  Lauf 49767529483, und es sind genau 235 Hauptentscheidungen und 28 Wiederholungen.
- **Bretter folgen den Regeln:** B1 = S + B, K1 = S + K, B2 = B1 + Antwort und K2 = K1 + Antwort, jeweils mit Schlagen, nachgerechnet mit einer
  eigenen Regelprüfung. Eine einzige Abweichung macht den Lauf ungültig.
- KI-Farbe und Zugnummer passen zu `faelle.csv`.
- **Wiederholungen:** Die Rechnung wird zusätzlich mit den Wiederholungen statt der Erstwerte geführt („mit Ersatz“). Weicht die Lesart ab, nennt
  der Bericht beide; die primäre bleibt die mit den Erstwerten.

## 7. Ablauf

1. Hazeberry liest dieses Doc → **Go für die Umsetzung**: Skript unter `auswertung/katago-gruppenstaerke/` (Python 3, ohne KataGo), Workflow nur
   `workflow_dispatch` von `main`, ein Job. Tests an gebauten Brettern: Kette und Freiheiten, Verfolgung über Verschmelzung und Schlagen, Kappung,
   Regelprüfung der fünf Bretter (eine gebaute Abweichung muss den Lauf ungültig machen), Statistik mit *P* = 0. Ausgabe `bericht.md`,
   `ergebnis.json`, Falltabelle.
2. **Go für die Archivrechnung** in Actions. Erwarteter Aufwand: wenige Minuten.
3. Nachtrag mit Ergebnis und Daten unter `docs/daten/katago-gruppenstaerke/`.

## 8. Was ein Ergebnis nicht aussagt

- **Freiheiten sind ein grobes Maß** für Stärke. Augen, Leben und Tod oder Leitern werden nicht geprüft. Eine Kette mit vielen Freiheiten kann tot
  sein, eine mit wenigen sicher.
- Gemessen wird nach **einer** Antwort von KataGo, nicht bis zum Partieende.
- **Positiv** hieße: K stärkt schwache Ketten häufiger als B. Das erklärt nicht allein den Punktvorteil, den KataGo für K schätzt, und sagt nichts
  über eine Änderung der Heuristik oder die Spielstärke.
- **Kein Unterschied** heißt nicht, dass Gruppenstärke keine Rolle spielt. Die Schwelle, das Maß oder die eine Antwort könnten zu grob sein.
- Historische KI `e40d82e`, nur die ausgewählten Entscheidungen aus Stufe D und E, gezielte Nachprüfung ohne unberührten Prüfsatz (§1).

## 9. Offene Punkte zur Entscheidung durch Hazeberry

1. **Schwelle „schwach“:** höchstens 2 Freiheiten in S, mit 3 als beschreibender Gegenprobe.
2. **Kappung bei 4 Freiheiten** und Verfolgung über Verschmelzungen.
3. **Hauptgröße regelbasiert** (Freiheiten), KataGos Besitz nur beschreibend.
4. **Test auf Partieebene** (exakter Vorzeichentest, Partien mit *P* = 0 getrennt), das Blockband nur beschreibend.

## 10. Umsetzung (16.12.2026)

Hazeberry gab am 16.12.2026 das Go für die Umsetzung. **Nichts gerechnet:** Die Tests laufen nur an gebauten Brettern und einem künstlichen Archiv,
nicht an den echten Entscheidungen.

- [Werkzeug](../auswertung/katago-gruppenstaerke/gruppen.py): nur Python-Standardbibliothek. Es liest die drei Dateien von Stufe E per `git show`
  aus `0f7de7b`, prüft Stufe E auf „gültig“ und Lauf 49767529483 und verlangt 235 Haupt- und 28 Wiederholungsfälle. Die SHA-256 der Eingaben
  stehen in `ergebnis.json`.
- **Regelprüfung je Fall:** Die Züge B und K stammen aus den gespeicherten Anfragen (Position t − 1) und müssen zu `faelle.csv` passen. Die
  Antworten stehen an Position t und müssen die Gegenfarbe haben. Nachgerechnet wird B1 = S + B, K1 = S + K, B2 = B1 + Antwort und
  K2 = K1 + Antwort, jeweils mit Schlagen. Selbstmord und besetzte Punkte sind Fehler. Eine Abweichung ergibt **KEIN URTEIL**, und der Lauf wird
  rot.
- **Größen nach §3 bis §5:** Partieebene mit *P* = 0 außerhalb des Tests; Blockband mit 10 000 Ziehungen und Seed 12160001; alle beschreibenden
  Größen. Bei KataGos Besitz zählen wie in Stufe F als eigene leere Felder die Punkte, die Bouzy in S der KI zuordnet und die auf allen fünf
  Brettern leer sind. Die Partie ist `g` + `nr` aus `faelle.csv`.
- [Workflow](../.github/workflows/katago-gruppenstaerke.yml): nur `workflow_dispatch` von `main`, ein Job (Zeitlimit 15 Minuten). Er sichert die
  Ausgabe als Artefakt und auf dem Ergebnisbranch `ergebnisse/katago-gruppenstaerke-lauf<N>`.
- [Tests](../auswertung/katago-gruppenstaerke/test_gruppen.py) über `node tests/katago-gruppenstaerke.js`, eingetragen in `tests/run.js` und
  `tests/README.md`:
  - Koordinaten, Schlagen und Selbstmord
  - Verfolgung über Verschmelzung und Schlagen, Kappung
  - Statistik mit *P* = 0
  - ein gültiger künstlicher Lauf mit Ersatz durch eine Wiederholung
  - ein gebauter Regelverstoß und eine falsche Anzahl, die beide den Lauf ungültig machen

**Nicht geschehen:** die Archivrechnung. Sie braucht ein eigenes Go.

## 11. Nachtrag: ungültiger erster Lauf und Korrektur (16.12.2026)

[Lauf 49893490338](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49893490338) (21:10 MEZ, auf `b2b2887`) endete wie in §6 vorgesehen
mit **KEIN URTEIL** und rot. Grund: `181-h g362-107 B1: Zug ['B', 'K4'] passt nicht zu faelle.csv (K4, S)`. Der Fehler lag im Werkzeug, nicht in
den Daten: KataGos Anfragen schreiben die Farbe als `B`/`W`, `faelle.csv` als `S`/`W`, und die Zugprüfung verglich beide direkt. Bei Weiß stimmte
das zufällig überein. Die Tests fanden es nicht, weil das künstliche Archiv denselben Fehler enthielt. Der Lauf hat keine Ergebnisse erzeugt; sein
Bericht liegt auf dem Ergebnisbranch `ergebnisse/katago-gruppenstaerke-lauf1`.

**Korrektur:** Die Zugprüfung vergleicht mit `B` bzw. `W` aus der KI-Farbe. Das künstliche Archiv schreibt die Züge jetzt wie KataGo. Ein neuer Test
mit KI als Schwarz und als Weiß schlägt am alten Werkzeug an. Ein lokaler Trockenlauf nur der Gültigkeitsprüfungen (Eingaben, Zugprüfung,
Regelprüfung der fünf Bretter) auf den Archivdaten ergab 263 von 263 Fällen ohne Befund; Ergebnisgrößen wurden dabei nicht ausgegeben. Definitionen,
Endpunkte und Schwellen sind unverändert. Der neue Lauf braucht ein eigenes Go.

**Weitere Korrekturen aus einer Durchsicht (Bughunt), vor dem neuen Lauf:**
1. *Abbruch ohne Bericht.* `main()` fing nur Gültigkeitsverstöße ab. Jeder andere Fehler (Format, fehlender Schlüssel) beendete das Werkzeug
   ohne `bericht.md`, und der Workflow scheiterte ohne Grund am `cat` bzw. am Artefakt. Jetzt wird jeder Abbruch zu **KEIN URTEIL** mit dem Grund
   „Werkzeugfehler …“ im Bericht; der Traceback steht im Log. Das folgt der Gültigkeitsregel: ungültig heißt kein Urteil mit Grund, und der Lauf wird rot.
2. *Herkunft je Block.* Geprüft war nur `ergebnis.json` auf Lauf 49767529483. Jetzt muss auch jeder Block im Rohdatenarchiv `kopf.lauf = 49767529483`
   tragen, und jeder in `faelle.csv` genannte Block muss im Archiv vorhanden sein. Beides ist eine zusätzliche Gültigkeitsprüfung, kein neues Maß.
   (Ein Blick auf die Blockköpfe, ohne Rechnung: alle 27 Blöcke tragen diesen Lauf.)
3. *Blockband.* Die Grenzen 2,5 % und 97,5 % werden jetzt linear interpoliert wie `np.quantile` in Stufe F, statt den nächsten Rang zu nehmen.
   Bei 10 000 Ziehungen ist der Unterschied verschwindend; das Band ist beschreibend und geht nicht ins Urteil ein.

Zu jedem Punkt gibt es einen Test, der am vorherigen Werkzeug anschlägt. Hauptmaß, Test und Schwellen (§3 bis §6) bleiben unverändert.


## 12. Ergebnis (16.12.2026)

[Lauf 49901393140](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49901393140), 21:48 bis 21:49 MEZ, auf `main` `d7372be` (nach #529).
**Gültig.** Alle Prüfungen aus §6 und §11 bestanden. Rohdaten: `docs/daten/katago-gruppenstaerke/lauf2/` (`bericht.md`, `ergebnis.json`,
`faelle.csv`). SHA-256 der Eingaben aus Stufe E: `ergebnis.json` da127538…, `faelle.csv` 715cef99…, `rohdaten.tar` 4531771f… (vollständig in
`ergebnis.json`).

**Primär (§4), exakter Vorzeichentest auf Partieebene:**

| Gegner | Partien | P > 0 | P < 0 | P = 0 (außerhalb) | p | Anteil P > 0 [Clopper-Pearson 95 %] | Lesart |
|---|---|---|---|---|---|---|---|
| GNU Go | 43 | 6 | 7 | 30 | 1,000 | 0,462 [0,192; 0,749] | kein nachgewiesener Unterschied |
| Fuego | 44 | 9 | 14 | 21 | 0,405 | 0,391 [0,197; 0,615] | kein nachgewiesener Unterschied |

Mit Ersatz durch die Wiederholungen bleiben alle Zahlen und beide Lesarten gleich. **Gemeinsame Aussage:** Bei beiden Gegnern gibt es keinen
nachgewiesenen Unterschied. Dass K schwache eigene Ketten häufiger stärkt als B, ist mit diesem Maß nicht nachgewiesen. Das Gegenteil ist es ebenso wenig.

**Beschreibend (§5), ohne Urteil:**

| Größe | GNU Go | Fuego |
|---|---|---|
| Entscheidungen mit / ohne schwache Kette | 114 / 0 | 121 / 0 |
| D > 0 / = 0 / < 0 | 10 / 94 / 10 | 15 / 89 / 17 |
| Mittel D [Blockband] · Median | −0,044 [−0,144; 0,058] · 0 | −0,041 [−0,220; 0,143] · 0 |
| D₁ vor der Antwort > 0 / = 0 / < 0 | 0 / 109 / 5 | 4 / 106 / 11 |
| Geschlagene Steine schwacher Ketten B2 / K2 | 6 / 6 | 3 / 4 |
| Entscheidungen mit Atari einer schwachen Kette B2 / K2 | 87 / 88 | 102 / 101 |
| Zug grenzt an schwache Kette B / K | 7 (6,1 %) / 0 | 11 (9,1 %) / 4 (3,3 %) |
| Schwelle 3: P > 0 / P < 0 / p | 10 / 11 / 1,000 | 14 / 17 / 0,720 |
| Spearman D gegen P₁ | −0,166 | −0,031 |
| KataGo-Besitz K − B, Steine schwacher Ketten | 0,087 [0,022; 0,178] | 0,036 [0,007; 0,066] |
| KataGo-Besitz K − B, Steine übriger Ketten | 0,045 [0,023; 0,065] | 0,057 [0,041; 0,075] |
| KataGo-Besitz K − B, leere eigene Felder | 0,012 [0,004; 0,020] | 0,029 [0,010; 0,049] |
| KataGo-Besitz K − B, schwach minus übrig | 0,043 [−0,020; 0,123] | −0,022 [−0,047; 0,004] |
| KI Schwarz: P > 0 / P < 0 / p | 3 / 5 / 0,727 | 1 / 8 / 0,039 |
| KI Weiß: P > 0 / P < 0 / p | 3 / 2 / 1,000 | 8 / 6 / 0,791 |

**Einordnung:**
- **Gemessen:**
  - In allen 235 Entscheidungen hat die KI mindestens eine schwache Kette.
  - Nach der Antwort steht in fast allen Entscheidungen eine schwache Kette im Atari, in beiden Zweigen gleich oft.
  - D ist in 183 der 235 Entscheidungen 0.
  - K grenzt seltener an eine schwache Kette als B (GNU Go 0 gegen 7, Fuego 4 gegen 11).
- **Hypothese, nicht gemessen:** Auf diesen Endspielbrettern stehen fast immer tote oder aufgegebene Reste, die weder B noch K bespielt. Damit verdünnt
  das Freiheitenmaß den Unterschied zwischen B und K. Ein Maß, das nur lebensfähige oder umkämpfte Ketten zählt, wäre schärfer, bräuchte aber
  eine eigene Vorabfestlegung und wäre nach diesem Ergebnis nicht mehr unabhängig.
- **Untergruppe Fuego, KI als Schwarz:** 1 gegen 8, p = 0,039. Das ist eine von vier Farb-Untergruppen und ohne Korrektur für Mehrfachtests; sie ist
  kein Urteil, allenfalls ein Hinweis für eine eigene Prüfung.
- **KataGos Besitz (zirkulär):** Nach KataGos eigener Bewertung verbessert K die Lage auf allen Feldarten. „Schwach minus übrig“ schließt bei beiden
  Gegnern 0 ein. Auch nach KataGo zeichnet sich K also nicht durch besonderen Schutz schwacher Ketten aus.
- Wie in §8 gilt: keine Aussage über `gebietZug`, über Spielstärke oder darüber, warum K in Stufe E besser bewertet wurde.

*Kosmetik im Bericht:* Der Median erscheint einmal als „0,000“ und einmal als „0“ (Gleitkommazahl gegen Ganzzahl). Das ändert keinen Wert;
das Werkzeug bleibt dafür unverändert.
