<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# K3: Punktverlauf der 72 Partien aus Sicht eines Bewerters (Vorabfestlegung)

**Stand: 05.12.2026, vor jeder Umsetzung und jeder Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 05.12.2026 um diese Festlegung gebeten und vorgegeben: ein vorab gewählter Hauptbewerter, Werte bei
Zug 100, 150, 200, 250, 300 und am Ende aus Sicht von 5200, die Änderung seit Zug 100 je Partie, die Zahl der noch
laufenden Partien je Schicht und Zeitpunkt, Bewerterschätzung und Harness-Endstand getrennt. Dieses Doc enthält
Vorgaben für Code, Workflow und Auswertung; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung
und keines für die Rechnung. Punkte mit **Vorschlag** sind vor dem Merge zu entscheiden (§9). Ergebnisse kommen als
Nachtrag darunter.

Beschreibend, kein Test, kein Urteil.

## 1. Frage und Grenze

**Frage:** Ab welchem Zug sieht ein externer Bewerter in den Partien der Wurzeldiagnose im Mittel einen Rückstand der
Seite mit 5200, getrennt nach Doppelniederlagen (D), geteilten Siegen (G) und Doppelsiegen (S)?

**Grenze, die wichtigste:** Die Schichten sind nach dem späteren Ergebnis gebildet. Ein Satz wie „Ab Zug 250 sieht
GNU Go in den ausgewählten Partien von D im Mittel einen Rückstand“ ist eine mögliche Antwort. Der Satz „Ab Zug 250
verursacht das höhere Budget den Rückstand“ folgt aus diesen Kurven nicht und wird nicht geschrieben.

## 2. Daten

Die 72 Partien der Wurzeldiagnose (`docs/daten/k3-wurzeldiagnose/auswahl.json`): 12 Stellungen je Schicht, je beide
Fortsetzungen. Züge 1 bis 100 aus den archivierten Präfixen, ab Zug 101 die Zuglisten aus
`docs/daten/k3-wurzeldiagnose/lauf2/rohdaten.tar.gz` (Durchgang 1; nach der Pflichtprobe der Wurzeldiagnose dieselben
Partien wie in Lauf 4 von K3 A gegen B). Keine neue Partie wird gespielt.

## 3. Bewerter

**Hauptbewerter (Vorschlag, §9.1): GNU Go `estimate_score`**, chinesische Regeln, Komi 7,5, Standardstufe, ein Prozess
je Partie, die Züge per `play` nachgespielt, wie in der Aufbauprüfung (`auswertung/k3-diagnose.js`, §3 dort). GNU Go ist
deterministisch; die Schätzung liefert dazu eine obere und untere Schranke, die in den Einzelwerten stehen.

**Messpunkte:** die Stellungen nach Zug 100, 150, 200, 250 und 300, soweit die Partie so lang ist, und die
Schlussstellung. Wert w aus Sicht der Seite mit 5200 (Vorzeichen nach ihrer Farbe in dieser Partie).

## 4. Größen je Schicht und Zeitpunkt

- **Laufende Partien:** Zahl der Partien mit mindestens k Zügen, und Zahl der Stellungen mit mindestens einer solchen
  Partie. Eine kürzere Partie fällt an diesem Messpunkt heraus (**Vorschlag**, §9.3); ihr Endwert erscheint nur in der
  Schlusszeile.
- **Bewerterwert** w_k und **Änderung seit Zug 100** Δ_k = w_k − w_100, je Partie.
- **Zusammenfassung:** Einheit ist die Stellung (ihre zwei Partien hängen zusammen): je Stellung das Mittel über ihre
  laufenden Partien, dann Mittel über die Stellungen der Schicht mit 95-%-t-Intervall (Freiheitsgrade = Stellungen − 1).
  Daneben Median und Spannweite je Partie.
- **Schluss:** GNU-Go-Schätzung der Schlussstellung und Harness-Endstand (Fläche, aus Lauf 4) getrennt, dazu ihre
  Differenz je Partie.

**Formulierung, vorab festgelegt** (je Schicht, getrennt für w_k und für Δ_k; Messpunkte bis Zug 300):
1. Für jeden Messpunkt k, an dem das Intervall ganz unter 0 liegt: „Bei Zug k sah GNU Go in den ausgewählten Partien
   von [Schicht] im Mittel einen Rückstand der Seite mit 5200“ (für Δ_k: „… seit Zug 100 eine Verschlechterung“). Alle
   solchen Messpunkte werden genannt, der früheste ausdrücklich als „erster Messpunkt mit erkennbarem Rückstand“.
2. **Durchgängige Serie, rückwärts bestimmt:** Vom Messpunkt Zug 300 aus rückwärts wird die lückenlose Folge von
   Messpunkten gesucht, an denen das Intervall ganz unter 0 liegt. Als Unterbrechung zählt jedes Intervall, das 0
   enthält oder ganz über 0 liegt. Beginnt diese Folge bei Zug k₂: „Ab Zug k₂ war der Rückstand an jedem verbleibenden
   Messpunkt bis Zug 300 erkennbar.“ Liegt das Intervall bei Zug 300 nicht ganz unter 0: „Ein bis Zug 300 durchgängiger
   Rückstand ist nicht erkennbar“, mit den Messpunkten der Unterbrechung. Erreicht in einer Schicht keine Stellung
   Zug 300, endet die Serie am letzten Messpunkt mit Daten; das wird genannt.
3. Erster Messpunkt (1) und Beginn der Serie (2) sind zwei getrennte Aussagen und stehen beide im Bericht, auch wenn sie
   zusammenfallen.
4. Liegt an keinem Messpunkt ein Intervall ganz unter 0: „An keinem Messpunkt bis Zug 300 sah GNU Go im Mittel einen
   Rückstand.“ Messpunkte mit einem Intervall ganz über 0 werden als solche genannt.
5. Wo zwischen zwei Messpunkten der Verlauf kippte, bleibt offen; genannt werden nur gemessene Zeitpunkte.

Beispiele: (a) Intervall bei Zug 150 unter 0, bei 200 mit 0, bei 250 und 300 unter 0 → „Erstmals war der Rückstand bei
Zug 150 erkennbar. Ab Zug 250 war er an jedem verbleibenden Messpunkt bis Zug 300 erkennbar.“ (b) Intervall bei Zug 200
und 250 unter 0, bei 300 mit 0 → „Erstmals war der Rückstand bei Zug 200 erkennbar; auch bei Zug 250. Ein bis Zug 300
durchgängiger Rückstand ist nicht erkennbar (Unterbrechung bei Zug 300).“ Die Schlussstellung wird getrennt berichtet
(Schätzung und Endstand), nicht in diese Regeln einbezogen. Kein Vergleich der Schichten mit
Test.

## 5. Gültigkeit

KEIN URTEIL, wenn:
1. eine Partie fehlt, falsch zugeordnet ist oder ihre Zugliste nicht zu Lauf 2 der Wurzeldiagnose passt (Prüfsumme der
   Rohdaten, Länge = Zugzahl − 100);
2. GNU Go einen Zug ablehnt oder sein Brett an einem Messpunkt (`list_stones`) nicht dem selbst nachgespielten Brett
   gleicht;
3. eine Schätzung an einem Messpunkt fehlt oder nicht lesbar ist;
4. die GNU-Go-Version nicht die im Nachtrag zur Umsetzung festgehaltene ist.

## 6. Umsetzung (Vorgaben für Schritt 1)

- `auswertung/k3-punktverlauf.js`: `messen` (GNU Go über alle 72 Partien), `bericht` (§4, §5). Wiederverwendet die
  GTP-Anbindung aus `auswertung/k3-diagnose.js` und das Nachspielen aus `auswertung/k3-wurzeldiagnose.js`.
- Workflow `.github/workflows/k3-punktverlauf.yml`, ein Job mit GNU Go (Ubuntu 24.04), Ergebnisse auf
  `ergebnisse/k3-punktverlauf-lauf<N>`.
- Tests `tests/k3-punktverlauf.js`: Messpunkte und Vorzeichen, laufende Partien, Einheit Stellung, Formulierung an
  Grenzfällen, jede Ungültigkeitsregel, Workflow; GNU-Go-Teil an der Attrappe und, wo GNU Go da ist, echt (Suite in
  `GNUGO_SUITEN`).

## 7. Ablauf und Dauer

1. Go für die Umsetzung → PR → grüne CI → Merge.
2. Go für die Rechnung → ein Lauf in GitHub Actions → Ergebnis-PR mit Nachtrag.

Dauer geschätzt: 72 Partien zu je rund 370 Zügen mit sechs Schätzungen, wenige Minuten.

## 8. Grenzen

- **Auswahl nach Ergebnis** (§1): Die Kurven zeigen, wann der Bewerter den späteren Ausgang sieht, nicht, wann oder warum
  er entsteht.
- **GNU Go ist ein Schätzer**, im Mittelspiel grob; in der Aufbauprüfung und bei Zug 100 (`docs/k3-zug100.md`) wich er von
  den ausgespielten Endständen ab. Werte im Mittelspiel sind deshalb vorsichtig zu lesen.
- **Kleine Zahl:** 12 Stellungen je Schicht; gegen Ende laufen weniger Partien.
- Die Schlussstellung ist nicht ausgezählt wie im Harness (Benson, Fläche); deshalb stehen Schätzung und Endstand
  getrennt.

## 9. Vor dem Merge zu entscheiden

1. **Hauptbewerter (Vorschlag: GNU Go `estimate_score`).** Deterministisch, in der Aufbauprüfung schon verwendet.
   Alternative: Fuego (Gebietswert wie in `docs/k3-fuego.md`, vier Seeds je Messpunkt), dann mit Seed-Streuung.
2. **Messpunkte (Vorschlag: 100, 150, 200, 250, 300, Ende).**
3. **Kürzere Partien (Vorschlag: am Messpunkt herausnehmen, Zahl der laufenden nennen).** Alternative: Endwert fortführen.

## Nachtrag: Entscheidungen vor dem Merge (05.12.2026)

Hazeberry hat §9 entschieden:
1. **Hauptbewerter: GNU Go `estimate_score`**, chinesische Regeln, Komi 7,5. Version und Aufruf werden vor der Rechnung
   festgehalten (Nachtrag zur Umsetzung) und im Lauf geprüft (§5.4).
2. **Messpunkte: nach Zug 100, 150, 200, 250, 300 und am Partieende.** Der erste Messpunkt mit erkennbarem Rückstand und
   ein bis Zug 300 durchgängiger Rückstand werden getrennt benannt (§4), damit auch ein vorübergehender Rückstand, etwa bei
   Zug 200 und 250, im Bericht sichtbar bleibt.
3. **Kürzere Partien:** Eine Partie zählt bei Zug k, wenn sie mindestens k Züge hat. Je Schicht und Messpunkt stehen die
   Zahl der Partien und der Stellungen im Bericht. In die Schlusszeile gehen alle Partien mit ihrem tatsächlichen Ende ein;
   dort stehen GNU-Go-Schätzung und Harness-Endstand getrennt.

Nach Hazeberrys Durchsicht (05.12.2026) bestimmt §4.2 die durchgängige Serie rückwärts vom Messpunkt Zug 300 aus; eine
Unterbrechung nach dem ersten Treffer verneint sie damit nicht mehr, und als Unterbrechung zählt auch ein Intervall ganz
über 0.

## Nachtrag: Umsetzung (05.12.2026)

Go von Hazeberry für die Umsetzung am 05.12.2026; kein Go für die Rechnung.

- **Bewerter, vor der Rechnung festgehalten:** `GNU Go 3.8` (Paket `gnugo` von Ubuntu 24.04), Aufruf
  `/usr/games/gnugo --mode gtp --chinese-rules`, Standardstufe, `komi 7.5` per GTP; je Partie ein Prozess. Der Bericht
  verlangt genau diese Version (Erstzeile von `--version`) und diesen Aufruf (§5.4).
- **Daten:** `docs/daten/k3-wurzeldiagnose/lauf2/rohdaten.tar.gz`, SHA-256 `94cca59d…`; je Partie müssen Zugzahl und
  Endstand denen von Lauf 4 in `auswahl.json` gleichen.
- **Brettprüfung:** an jedem Messpunkt `list_stones black` und `list_stones white` gegen das selbst nachgespielte Brett.
- `auswertung/k3-punktverlauf.js` (`messen`, `bericht`), Workflow `.github/workflows/k3-punktverlauf.yml` (ein Job,
  Ergebnisse auf `ergebnisse/k3-punktverlauf-lauf<N>`), Tests `tests/k3-punktverlauf.js` (Attrappe) und
  `tests/k3-punktverlauf-gnugo.js` (echtes GNU Go, eine Partie, nur Funktion).
- Lokal gelaufen sind nur die Tests; die 72 Partien sind nicht ausgewertet.

## Nachtrag: Ergebnis Lauf 1 (06.12.2026)

**Lauf.** Hazeberry gab am 05.12.2026 das Go für die Rechnung. Workflow-Lauf 47465569544 auf `main` (`41c2ab1c`, nach
#438), im ersten Versuch, 02:07 bis 02:09 UTC; gültig (`ergebnis.json`: `gueltig: true`, keine Gründe). Bewerter wie im
Nachtrag Umsetzung: `GNU Go 3.8`, `--mode gtp --chinese-rules`, Komi 7,5. Bericht, Einzel- und Messwerte:
[`docs/daten/k3-punktverlauf/lauf1/`](daten/k3-punktverlauf/lauf1/).

Alle 72 Partien haben mindestens 300 Züge; an jedem Messpunkt zählen je Schicht 24 Partien in 12 Stellungen. Werte aus
Sicht der Seite mit 5200, Mittel über die Stellungen mit 95-%-t-Intervall:

| Zug | D (beide verloren) | G (geteilt) | S (beide gewonnen) |
|---:|---|---|---|
| 150 | −7,39 [−17,66; +2,88] | −13,44 [−22,39; −4,49] | −0,87 [−8,31; +6,57] |
| 200 | −19,80 [−34,80; −4,80] | −13,45 [−25,53; −1,37] | +0,67 [−12,17; +13,52] |
| 250 | −14,49 [−26,60; −2,38] | +2,15 [−10,46; +14,75] | +20,51 [+8,61; +32,42] |
| 300 | −25,66 [−35,38; −15,95] | +5,23 [−6,43; +16,89] | +21,42 [+9,65; +33,18] |
| Ende, GNU-Go-Schätzung | −25,42 [−34,87; −15,97] | +7,08 [−3,84; +18,01] | +23,21 [+11,59; +34,83] |
| Ende, Harness-Endstand | −25,58 [−35,30; −15,87] | +6,50 [−4,36; +17,36] | +23,63 [+13,02; +34,23] |
| Ende, Differenz je Partie | +0,17 [−0,20; +0,53] | +0,58 [−0,70; +1,87] | −0,41 [−3,78; +2,95] |

**Formulierung nach §4** (Wert; für die Änderung seit Zug 100 gleich lautend, siehe unten):
- **D:** Erstmals war der Rückstand bei Zug 200 erkennbar; auch bei Zug 250, 300. Ab Zug 200 war er an jedem
  verbleibenden Messpunkt bis Zug 300 erkennbar.
- **G:** Erstmals war der Rückstand bei Zug 150 erkennbar; auch bei Zug 200. Ein bis Zug 300 durchgängiger Rückstand ist
  nicht erkennbar (Unterbrechung bei Zug 250, 300).
- **S:** An keinem Messpunkt bis Zug 300 sah GNU Go im Mittel einen Rückstand. Intervall ganz über 0 bei Zug 250, 300.

**Zur Lesart.**
- Bei Zug 100 ist der Wert je Stellung durch die Bauart genau 0: Beide Partien einer Stellung beginnen dort aus derselben
  Stellung mit getauschten Rollen. Deshalb fallen Wert und Änderung seit Zug 100 je Stellung zusammen; die Sätze zur
  Änderung sind keine zweite, unabhängige Aussage.
- Am Partieende liegen GNU-Go-Schätzung und Harness-Endstand im Mittel in allen drei Schichten weniger als einen Punkt
  auseinander. Im Mittelspiel ist GNU Go als Schätzer gröber (§8); die Werte dort sind vorsichtig zu lesen.
- Die Schichten sind nach dem späteren Ergebnis gebildet (§1). Gemessen ist, wann GNU Go in den ausgewählten Partien den
  späteren Ausgang im Mittel sieht, nicht, wann oder warum das höhere Budget einen Rückstand verursacht. Wo zwischen zwei
  Messpunkten der Verlauf kippte, bleibt offen. Ein Vergleich der Schichten mit Test ist nicht vorgesehen und nicht
  gerechnet.
- 12 Stellungen je Schicht sind wenig; die Intervalle sind entsprechend breit.

## Nachtrag: Rotfall der Attrappe (10.12.2026)

Der Test „Messen an der GTP-Attrappe“ in `tests/k3-punktverlauf.js` schlug sporadisch fehl (zuletzt auf main am Merge-Commit von #483, grün beim ersten Neustart). In dem Lauf fehlten bei Zug 300 und am Ende Brett und Schätzung (`brettOk: false`, Schätzung `null`), die Messpunkte davor stimmten.

**Ursache (gemessen).** `tests/gtp-attrappe.js` beendete sich bei `quit` mit `process.exit(0)` direkt nach `process.stdout.write`. Liest der Elternprozess langsam, kann dabei der Schwanz der Ausgabe verloren gehen. Mit der neuen Prüfung (Antworten je Partie zählen) schlug der Test mit der alten Attrappe in 7 von 25 lokalen Läufen fehl, etwa mit „Partie 25: 242 von 382 GTP-Antworten angekommen“; mit der Korrektur in 0 von 25. Dass dies auch die Ursache des Rotfalls in der CI war, ist damit sehr wahrscheinlich, aber nicht an diesem Lauf nachgewiesen.

**Änderung.** Die Attrappe endet bei `quit` erst im Rückruf von `stdout.write`. `tests/k3-punktverlauf.js` prüft je Partie, dass auf jeden Befehl (auch `quit`) genau eine Antwort kam, und meldet sonst „n von m GTP-Antworten angekommen“. Ein weiterer Test liest die Attrappe über eine echte Pipe mit 0,4 s Verspätung und zeigt, dass abgeschnittene Ausgabe weniger Antworten liefert. Seine Ausgabe (3184 Antworten, rund 1 MB) ist deutlich größer als der Pipe-Puffer (rund 62 KB); eine erste, kleinere Fassung (1203 kurze Antworten) hätte vollständig in den Puffer gepasst und die alte Attrappe nicht erkannt (0 von 15 Läufen rot). Mit der größeren Ausgabe ist der Test mit der alten Attrappe in 8 von 8 Läufen rot (bei 10 Läufen eines Vorversuchs lieferte sie nur 373 von 3184 Antworten) und mit der korrigierten in 0 von 15. Betroffen sind nur Testhilfe und Test; Messwerkzeuge, Messungen und Spiel sind unverändert.
