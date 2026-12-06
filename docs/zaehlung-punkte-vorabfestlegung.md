<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählung: Punktklassen der 16 Stellungen mit Abweichung zu `final_score` (Vorabfestlegung)

**Stand: 06.12.2026, vor jeder Umsetzung und jedem Lauf. Status: Entwurf, nicht umgesetzt, nicht gelaufen.**
Hazeberry hat am 06.12.2026 das Go für diese Vorabfestlegung gegeben. Dieses Doc enthält Vorgaben für Code, Workflow und
Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für den Lauf. Punkte mit
**Vorschlag** sind vor dem Merge zu entscheiden (§10). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass und Stand

Offener Punkt in `DOKU.md` („Was tatsächlich offen bleibt“) und `docs/zaehlung-mechanismus.md` §9 Nr. 2: die Ursache der
15 Zählabweichungen zu GNU Gos `final_score`.

**Hazeberrys erster Schritt ist schon getan.** Die 15 Einheiten (16 Stellungen) stammen aus genau diesem Vergleich: GNU Gos
`final_score` gegen die Flächenregel der App, angewandt auf **GNU Gos eigene Tot-Liste**, Komi 7,5 auf beiden Seiten
(`docs/zaehlung-mechanismus.md` §5, `docs/daten/zaehlung-mechanismus/zaehl-liste.txt`). Die Differenz bleibt (−29 bis +10
Punkte). Nach Hazeberrys Ablauf gehört die Suche damit in die Punkteberechnung, nicht zu den unterschiedlich eingestuften
Gruppen.

**Was es schon gibt.** Die Zähldiagnose (`docs/passregel-zaehldiagnose.md` §8) hat eine der 16 Stellungen Punkt für Punkt
zerlegt (`alte PWA|m1|206|341`, Anfang, −3): Die Region E19 bis J19 grenzt an beide Farben; die App zählt sie ganz neutral
(`borders.size === 1` in `finalAreaScore`), GNU Go führt G19, H19, J19 als Schwarz-Gebiet und E19, F19 als Dame. Diese drei
Punkte erklären die Differenz genau. Warum GNU Go so zuordnet, blieb offen. Für die übrigen 15 Stellungen liegen GNU Gos
Punktklassen nur als Text der Abweichungen vor (Muster in `zaehl-liste.txt`: Gebiet bei GNU Go und neutral bei uns,
Seki bei GNU Go und Besitzer bei uns, Dame bei GNU Go und Besitzer bei uns; eine Stellung ohne gespeicherte Abweichung).

## 2. Frage und Abgrenzung

**Frage:** An welchen Punkten weichen GNU Gos Klassen (`final_status_list`) und die Flächenregel der App bei gleicher
Tot-Liste voneinander ab, und erklärt die Summe dieser Punkte die Differenz zu `final_score` in jeder Stellung vollständig?

**Nicht Teil:** welches Verfahren „richtig“ zählt; die 76 Gruppen, die GNU Go als tot führt und die Zählvorschau nicht
(`docs/zaehlung-mechanismus.md` §6); die Diagonalprüfung; jede Änderung an `index.html`. Eine Regelfrage (etwa wie Seki-
Punkte unter chinesischen Regeln zählen) wird als Hypothese benannt, nicht entschieden.

## 3. Daten und Auswahl

- Quelle: `docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip`, SHA-256
  `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08` (das Werkzeug prüft ihn).
- Auswahlregel, vorab: jede Ergebniszeile und jede Lage `anfang`/`ende` mit `diagnose[wo].flaecheFinalScore ≠
  diagnose[wo].flaecheAusTotListe`. Das ergibt nach `zaehl-liste.txt` genau 16 Stellungen in 15 Einheiten:

| Einheit | Lage | `final_score` | Fläche aus Tot-Liste | Unterschied |
|---|---|---|---:|---:|
| alte PWA\|m1\|26\|335 | anfang | B+82.5 | 73.5 | −9 |
| alte PWA\|m1\|26\|335 | ende | B+82.5 | 81.5 | −1 |
| alte PWA\|m1\|286\|311 | anfang | B+11.5 | 21.5 | +10 |
| alte PWA\|m1\|132\|301 | anfang | B+43.5 | 44.5 | +1 |
| alte PWA\|m1\|73\|298 | anfang | W+40.5 | −39.5 | +1 |
| alte PWA\|m1\|41\|312 | anfang | W+54.5 | −83.5 | −29 |
| alte PWA\|m1\|49\|318 | anfang | W+24.5 | −23.5 | +1 |
| Fuego 50 Spiele\|D\|212\|337 | ende | W+14.5 | −13.5 | +1 |
| alte PWA\|m1\|142\|337 | anfang | B+43.5 | 42.5 | −1 |
| alte PWA\|m1\|226\|329 | anfang | B+65.5 | 68.5 | +3 |
| alte PWA\|m1\|144\|321 | anfang | B+35.5 | 36.5 | +1 |
| alte PWA\|m1\|197\|294 | anfang | W+72.5 | −71.5 | +1 |
| alte PWA\|m1\|243\|300 | anfang | W+54.5 | −51.5 | +3 |
| alte PWA\|m1\|245\|318 | anfang | W+90.5 | −91.5 | −1 |
| alte PWA\|m1\|206\|341 | anfang | B+139.5 | 136.5 | −3 |
| alte PWA\|m1\|360\|335 | anfang | B+105.5 | 97.5 | −8 |

  Unterschied = Fläche aus Tot-Liste − `final_score`, aus Sicht von Schwarz. Das Werkzeug wendet die Regel selbst an und
  muss genau diese 16 finden (§7 Nr. 2).

## 4. Aufbau der Stellung in GNU Go

**Vorschlag (§10.1): über die gespeicherte Belegung.** Jede Ergebniszeile trägt je Lage das Brett (`diagnose[wo].brett`,
361 Zeichen). Für die beiden Endstellungen (`ende`) gibt es keine gespeicherte Zugfolge der Fortsetzung; die Belegung ist
dort der einzige Weg. Die Steine werden mit `play` gesetzt, zeilenweise, Schwarz und Weiß in fester Reihenfolge.

Warum das ohne Schlagen geht: In einer legalen Endbelegung hat jede Kette mindestens eine Freiheit. Setzt man nur Steine
dieser Belegung, ist jede Teilkette zu jedem Zeitpunkt ein Teil einer Endkette; jeder Nachbar, der in der Endbelegung leer
oder ein noch nicht gesetzter eigener Stein ist, ist gerade leer. Eine Teilkette ohne Freiheit müsste also schon die ganze
Endkette ohne Freiheit sein. Damit schlägt kein Zug und keiner ist Selbstmord. Das Werkzeug prüft es trotzdem (§7 Nr. 4).

Grenze: GNU Go sieht so keine Zugfolge, keine Gefangenen und keinen Ko-Zustand. Für die Flächenzählung zählen Gefangene
nicht; ob GNU Gos Lebensurteil von der Geschichte abhängt, ist nicht bekannt. Deshalb ist die Wiedergabe von
`final_score` ein Ergebnis (§6), keine Voraussetzung.

**Gegenprobe an den 14 Anfangsstellungen (Vorschlag §10.1):** Für Stellungen der Lage `anfang` lässt sich die Zugfolge aus
dem Archiv einspielen (wie in der Zähldiagnose). Das Werkzeug spielt beide Wege und vergleicht `final_score` und alle
Listen. Gleich heißt: Die Geschichte spielt dort keine Rolle; verschieden ist ein Befund.

## 5. GNU Go und Abfragen

- GNU Go 3.8 aus dem Ubuntu-Paket auf `ubuntu-24.04`, Argumente aus `F.gnugoArgumente(seed)` wie in Stufe C:
  `--mode gtp --level 1 --chinese-rules --komi 7.5 --seed S --never-resign`. **Seed (Vorschlag §10.2):** der Seed der
  Ergebniszeile (`r.seed`), wie im Schiedsrichter der Fortsetzung.
- Version: `gnugo --version`, GTP `name`/`version`, Paketversion, Runner-Image.
- Je Stellung und Weg: Kopf (`boardsize 19`, `clear_board`, `komi 7.5`), Aufbau, dann `list_stones` beide Farben,
  `final_score`, `final_status_list` mit `alive`, `dead`, `seki`, `white_territory`, `black_territory`, `dame`,
  `showboard`. Jede Antwort roh gespeichert, nichts getrimmt.
- Jeder Ablauf läuft **zweimal** in frischen Prozessen mit demselben Seed; die Rohantworten müssen gleich sein.

## 6. Auswertung je Stellung

1. **Neue Differenz und Wiedergabe:** Aus dem neuen Lauf `final_score` und die Fläche nach App-Regel auf der **neuen**
   Tot-Liste (`L.zaehlbestandteile`); ihre Differenz ist die **neue Differenz** d_neu (Fläche − `final_score`, Sicht Schwarz).
   Getrennt davon wird ausgewiesen, wie weit der neue Lauf den Archivwert trifft: `final_score` neu gegen Stufe C, Tot-Liste
   neu gegen Stufe C (gleiche Steine oder nicht) und **Abweichung d_neu − d_archiv** mit d_archiv aus §3. „Wiedergegeben“
   (d_neu = d_archiv) oder „nicht wiedergegeben“ sind beide gültige Befunde.
2. **Punkt für Punkt** (`L.vergleicheZaehlung`): GNU Gos Klasse jedes Punkts (lebend, tot, Seki, Schwarz-Gebiet,
   Weiß-Gebiet, Dame, nicht klassifiziert) gegen den Besitzer nach App-Regel (Schwarz, Weiß, neutral). Kreuztabelle und
   Liste der abweichenden Punkte.
3. **Klassen der Abweichung, vorab festgelegt:**
   - G-N: GNU Go Gebiet, App neutral;
   - G-F: GNU Go Gebiet einer Farbe, App die andere Farbe;
   - S-B: GNU Go Seki (Stein oder Punkt), App einer Farbe zugeordnet;
   - D-B: GNU Go Dame, App einer Farbe zugeordnet;
   - T: Punkt eines toten Steins, den GNU Go nicht als Gebiet führt, die App aber einer Farbe zuordnet (oder umgekehrt);
   - U: von GNU Go nicht klassifiziert.
4. **Bilanz, gegen den heutigen Wert:** Summe der abweichenden Punkte mit Vorzeichen (Schwarz +1, Weiß −1, neutral 0, je
   Verfahren) gegen **d_neu** aus Nr. 1, nicht gegen den Archivwert. „Bilanz geht auf“ oder „geht nicht auf, Rest r =
   d_neu − Punktsumme“ ist ein Ergebnis. Geht sie nicht auf, liegt der Rest außerhalb der Punktklassen (etwa in GNU Gos
   eigener Berechnung von `final_score`); das wird als offen berichtet. Je Stellung stehen damit zwei Zahlen getrennt
   nebeneinander: der Rest r (erklären die Punktklassen den heutigen Wert?) und d_neu − d_archiv (wie viel der
   ursprünglichen Abweichung reproduziert ist). Ein Rest gegenüber dem Archivwert wird nie als Rest der Bilanz gezählt.
5. **Regionen:** Für jede leere Region mit abweichenden Punkten: Größe, Randfarben, Koordinaten, welche Punkte GNU Go
   welcher Klasse zuordnet.
6. **Zusammenfassung über alle 16:** Zahl der Stellungen und Punkte je Klasse; je Stellung, welche Klassen die Differenz
   tragen.

**Lesart.** Beschreibend, kein Test. Hypothesen werden vorab benannt und nur als „gestützt“ oder „nicht gestützt“
berichtet, nie als Ursache: (H1) GNU Go teilt gemischt berandete Regionen teilweise einer Farbe zu (Klasse G-N, wie bei
206|341); (H2) Seki-Punkte zählen bei GNU Go anders als bei der App (Klasse S-B); (H3) GNU Go führt Punkte als Dame, die die
App einer Farbe zuordnet (Klasse D-B). Eine Aussage, welches Verfahren richtig zählt, folgt daraus nicht.

## 7. Gültigkeit

Nur zwei Zustände, gültig oder ungültig. Ungültig heißt „KEIN URTEIL“ mit Grund, und der Job wird rot:

1. SHA-256 von `bericht.zip` stimmt; 563 Ergebniszeilen.
2. Die Auswahlregel (§3) ergibt genau die 16 Stellungen der Tabelle, keine mehr, keine weniger.
3. Jede Belegung hat 361 Zeichen aus `.XO`; jede Kette hat in der Belegung mindestens eine Freiheit.
4. Jeder GTP-Befehl wird mit „=“ beantwortet (Kopf, jeder `play`, jede Abfrage). Bei der ersten Fehlerantwort endet der
   Ablauf dieser Stellung als Fehler.
5. `list_stones` gleich der Belegung (Weg „Belegung“) bzw. gleich dem eigenen Nachspiel (Weg „Zugfolge“).
6. Beide Läufe je Weg liefern identische Rohantworten.
7. `final_score` lesbar und endlich; jedes Wort einer Punktliste ist eine gültige Koordinate; jeder Punkt des Bretts steht in
   höchstens einer der Listen `alive`, `dead`, `seki`, `white_territory`, `black_territory`, `dame`.
8. GNU-Go-Version wie im Nachtrag zur Umsetzung festgehalten (`GNU Go 3.8`).

Wiedergabe (§6.1) und Bilanz (§6.4) sind Ergebnisse, keine Gültigkeitskriterien.

## Nachtrag: Präzisierung vor dem Merge (06.12.2026)

Nach Hazeberrys Durchsicht: Die Bilanz (§6.4) wird gegen die neu gemessene Differenz d_neu geprüft, nicht gegen den
Archivwert. Die Abweichung d_neu − d_archiv steht getrennt daneben (§6.1). Sonst könnte ein Lauf, der den archivierten
`final_score` verfehlt, einen Rest zeigen, obwohl seine eigene Punktbilanz genau aufgeht.

## 8. Umsetzung (Vorgaben für Schritt 1)

- Werkzeug `auswertung/zaehlung-punkte/lauf.js` mit `bericht` (Markdown und JSON). Wiederverwendet aus
  `auswertung/endspiel/passregel-zaehldiagnose.js`: `gtpRoh`, `punkte`, `ohneKopf`, `zahlAntwort`; aus
  `passregel-lib.js`: `vergleicheZaehlung`, `zaehlbestandteile`, `standAusFinalScore`; aus `passregel-fortsetzung.js`:
  `gnugoArgumente`. Die Zähldiagnose selbst bleibt unverändert.
- Workflow `.github/workflows/zaehlung-punkte.yml`, `workflow_dispatch` ohne Eingaben, ein Job auf `ubuntu-24.04`,
  `apt-get install gnugo`; Ergebnisse auf den Branch `ergebnisse/zaehlung-punkte-lauf<N>` unter
  `docs/daten/zaehlung-punkte/lauf<N>/`; bei KEIN URTEIL wird der Job nach dem Sichern rot.
- Tests `tests/zaehlung-punkte.js` mit einer GTP-Attrappe (Auswahlregel, Aufbau ohne Schlagen, Gültigkeitsregeln,
  Klassen, Bilanz, auch an der Stellung 206|341 mit den Zahlen aus `docs/passregel-zaehldiagnose.md` §8) und
  `tests/zaehlung-punkte-gnugo.js` mit echtem GNU Go an einer Stellung (nur Funktion), eingetragen in `ALLE`,
  `GNUGO_SUITEN` und `tests/README.md`.

## 9. Ablauf, Dauer, Grenzen

- Dauer geschätzt: 16 Stellungen, je bis zu zwei Wege mal zwei Läufe, je einige hundert GTP-Befehle; wenige Minuten.
- **Grenzen:** 16 Stellungen aus zwei Quellen (15 alte PWA, 1 Fuego 50 Spiele), ausgewählt nach Abweichung; keine Aussage
  über die Häufigkeit in anderen Partien. Die GNU-Go-Version von Stufe C ist nicht protokolliert; eine Versionsabhängigkeit
  bleibt möglich. GNU Go ist hier Vergleichswert, kein Maßstab. Die Endstellungen lassen sich nur über die Belegung
  aufbauen.

## 10. Vor dem Merge zu entscheiden

1. **Aufbau (Vorschlag: Belegung für alle 16, Zugfolge zusätzlich als Gegenprobe an den 14 Anfangsstellungen).**
   Alternative: nur die Zugfolge, dann ohne die beiden Endstellungen.
2. **Seed (Vorschlag: der Seed der Ergebniszeile).** Alternative: ein fester Seed für alle; dann ist die Wiedergabe der
   Stufe-C-Werte schwächer gebunden.
3. **Klassen und Hypothesen (§6.3, §6.4–§6.6)** wie vorgeschlagen oder ergänzt.

## 11. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für Umsetzung,
Lauf, Spielkorrekturen oder Schalter.

## Nachtrag: Entscheidungen vor dem Merge (06.12.2026)

Hazeberry hat §10 wie vorgeschlagen entschieden:
1. **Aufbau:** alle 16 Stellungen über die gespeicherte Belegung; an den 14 Anfangsstellungen zusätzlich die Zugfolge aus
   dem Archiv als Gegenprobe.
2. **Seed:** der Seed der Ergebniszeile (`r.seed`).
3. **Klassen und Hypothesen:** wie in §6.3 bis §6.6, mit der Präzisierung der Bilanz (§6.1, §6.4).

## Nachtrag: Umsetzung (06.12.2026)

Go von Hazeberry für die Umsetzung am 06.12.2026; kein Go für den Lauf.

- **Werkzeug** `auswertung/zaehlung-punkte/lauf.js` (`lauf`), Workflow `.github/workflows/zaehlung-punkte.yml` (ein Job,
  Ergebnisse auf `ergebnisse/zaehlung-punkte-lauf<N>`), Tests `tests/zaehlung-punkte.js` (Attrappe
  `tests/zaehlung-punkte-attrappe.js`) und `tests/zaehlung-punkte-gnugo.js` (echtes GNU Go, eine Stellung, nur Funktion).
  Die Zähldiagnose bleibt unverändert; aus ihr kommen `gtpRoh`, `punkte`, `ohneKopf`.
- **GNU-Go-Wert je Punkt (§6.4), festgelegt:** lebender und Seki-Stein seine Farbe, toter Stein die Gegenfarbe,
  Schwarz- bzw. Weiß-Gebiet diese Farbe, Dame, leerer Seki-Punkt und nicht klassifiziert 0. Mit dieser Zuordnung ist der Rest
  r = d_neu − Σ(a − g) genau dann 0, wenn `final_score` gleich der Summe von GNU Gos eigenen Listen minus Komi ist.
  An 206|341 gibt diese Zuordnung mit den Zahlen der Zähldiagnose (§8 dort) B+139.5 und die drei Punkte G19, H19, J19 als
  G-N; der Test prüft das mit einer Attrappe.
- **Gültigkeit, ergänzt:** Ergibt die Zugfolge aus dem Archiv nicht die gespeicherte Belegung, läuft die Gegenprobe nicht
  und das ist ein Grund für KEIN URTEIL (sonst verglichen die beiden Wege verschiedene Stellungen). Vor der Umsetzung lokal
  gelesen: An allen 14 Anfangsstellungen sind beide gleich, und der Seed der Ergebniszeile ist der abgeleitete der
  Zähldiagnose.
- **Abfragen** wie §5 (ohne `captures`, die die Flächenzählung nicht braucht).
- Lokal gelaufen: die Tests mit der Attrappe und der Funktionstest mit echtem GNU Go an einer Stellung; die 16 Stellungen
  sind nicht ausgewertet.

## Nachtrag: Ergebnis Lauf 1 (06.12.2026)

**Lauf.** Go von Hazeberry am 06.12.2026. Workflow-Lauf 47620876365 (Lauf 1) auf `main` bei `1ab1c63` (Merge von #450),
im ersten Versuch, erfolgreich; **gültig** (keine Regel aus §7 griff). GNU Go 3.8, Paket `gnugo 3.8-11build2`. Bericht,
Einzelwerte und Rohantworten des Wegs „Belegung“: [`docs/daten/zaehlung-punkte/lauf1/`](daten/zaehlung-punkte/lauf1/).

**Die beiden Wege geben nicht dasselbe.** Über die Zugfolge (14 Anfangsstellungen) gibt GNU Go in allen 14 Stellungen
denselben `final_score` und dieselbe Tot-Liste wie in Stufe C; d_neu = d_archiv in 14 von 14. Über die Belegung (alle 16)
trifft `final_score` das Archiv nur in 7 von 16, die Tot-Liste in 15 von 16. An 9 der 14 Anfangsstellungen liegt
`final_score` über die Belegung um eine gerade Zahl neben dem über die Zugfolge (−4 bis +8 Punkte, Sicht Schwarz), bei
gleicher Belegung. GNU Gos `final_score` hängt hier also davon ab, wie die Stellung entstanden ist. Warum, ist nicht
untersucht (Hypothese: Gefangene oder Zugzahlen gehen in GNU Gos Wertung ein). Die Spalten im Bericht zeigen den Weg
„Belegung“; für die 14 Anfangsstellungen stehen die Werte der Zugfolge in `ergebnis.json` (`wege.zugfolge`). Unten zählen
für die 14 Anfangsstellungen die Werte der Zugfolge, weil nur sie das Archiv wiedergeben, und für die zwei Endstellungen
die der Belegung (dort der einzige Weg; beide geben d_archiv wieder).

**Bilanz (§6.4).** Die Punktsumme erklärt die neu gemessene Differenz in **9 von 16** Stellungen vollständig (Rest r = 0).
In 7 bleibt ein Rest von genau einem Punkt (26|335 Anfang und Ende, 286|311, 41|312, 142|337 je −1; 49|318, 243|300 je +1).
Bei diesen Stellungen ist GNU Gos `final_score` um einen Punkt verschieden von der Summe seiner eigenen Listen unter der
Zuordnung aus dem Nachtrag „Umsetzung“; die Ursache des Rests ist offen.

**Klassen (§6.3), über die 16 Stellungen:**

| Klasse | Punkte | Stellungen | Beispiel |
|---|---:|---:|---|
| G-N: GNU Go Gebiet, App neutral | 48 | 7 | 41\|312: 22 Punkte einer an beide Farben grenzenden Region als Schwarz-Gebiet; 206\|341: G19, H19, J19 wie in der Zähldiagnose |
| D-B: GNU Go Dame, App eine Farbe | 23 | 8 | 26\|335 und 360\|335 je 8 Punkte in Regionen, die nur an eine Farbe grenzen |
| T: Punkt eines toten Steins, App neutral | 12 | 2 | 41\|312 (8), 286\|311 (4): tote Steine in gemischt berandeten Regionen |
| G-F, S-B, U | 0 | 0 | – |

**Lesart (§6).** H1 (GNU Go teilt gemischt berandete Regionen teilweise einer Farbe zu) ist **gestützt**: G-N trägt in 7
Stellungen bei, darunter die beiden größten Abweichungen. H3 (GNU Go führt Punkte als Dame, die die App einer Farbe gibt)
ist **gestützt**: D-B in 8 Stellungen. H2 (Seki) ist **nicht gestützt**: keine Stelle der Klasse S-B; die Seki-Muster aus
`zaehl-liste.txt` erscheinen unter der festgelegten Zuordnung nicht als Abweichung, warum, ist nicht untersucht. Das sind
Beschreibungen der Unterschiede, keine Ursachen; welches Verfahren richtig zählt, folgt daraus nicht.

**Grenzen.** 16 Stellungen, ausgewählt nach Abweichung. Der Weg „Belegung“ gibt GNU Gos Wertung für die Anfangsstellungen
nicht wieder; für die beiden Endstellungen ist er der einzige, und dass er dort das Archiv trifft, ist ein Befund an zwei
Stellungen, keine Bestätigung des Wegs. Der Rest von einem Punkt in 7 Stellungen ist nicht erklärt.
