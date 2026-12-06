<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählung: Regelurteil an den strittigen Regionen (Vorabfestlegung)

**Stand: 06.12.2026, vor jeder Umsetzung und jedem Urteil. Status: Entwurf, nicht umgesetzt, nicht geurteilt.**
Hazeberry hat am 06.12.2026 das Go für diese Vorabfestlegung gegeben. Dieses Doc enthält Vorgaben; Hazeberry liest es vor
dem Merge. Der Merge ist kein Go für die Umsetzung und keines für das Urteil. Punkte mit **Vorschlag** sind vor dem Merge
zu entscheiden (§9). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Die Punktklassen-Diagnose ([`zaehlung-punkte-vorabfestlegung.md`](zaehlung-punkte-vorabfestlegung.md), Nachtrag Ergebnis
Lauf 1) zeigt, **wo** GNU Go und die Flächenregel der App an den 16 Archivstellungen auseinanderlaufen. Welche Zählung dort
den Regeln entspricht, sagt sie nicht. Hazeberrys Schluss: Für eine Änderung der App-Zählung fehlt das Regelurteil an den
strittigen Stellungen.

**Eine Ergänzung zur eigenen Aussage (offen korrigiert).** Im Nachtrag und in `DOKU.md` steht „keine Abweichung in der
Seki-Klasse“. Das stimmt für die Klasse S-B, ist aber unvollständig: Drei Stellungen mit D-B-Punkten haben Gruppen, die
GNU Go als Seki führt (26|335 mit 9 Seki-Steinen, 360|335 mit 23, 212|337 mit 29), und dort stehen je 8, 8 und 1 D-B-Punkte.
GNU Go führt diese leeren Punkte als **Dame**, nicht als Seki; deshalb erscheinen sie in D-B. Ob es Augen in Seki sind, ist
nicht geprüft (Hypothese). Die Formulierung in `DOKU.md` wird nach dem Urteil angepasst (§7).

## 2. Frage und Abgrenzung

**Frage:** Welche Zuordnung entspricht an jeder strittigen Region der Flächenwertung (chinesische Regeln, Komi 7,5): die
der App, die von GNU Go, keine von beiden, oder ist die Stellung in der Region noch nicht fertig?

**Nicht Teil:** die beiden Stellungen ohne strittige Region, deren Rest von einem Punkt allein in GNU Gos `final_score`
liegt (26|335 Ende, 49|318; Vorschlag §9.2); die 76 Gruppen der Zählvorschau; die Diagonalprüfung; jede Änderung an
`index.html`. Ein Urteil hier ist kein Go für eine Spieländerung.

## 3. Einheiten

Eine Einheit ist eine **Region**: eine zusammenhängende Menge leerer Punkte nach Entfernen der von GNU Go als tot geführten
Steine, die mindestens einen abweichenden Punkt enthält (`regionen` in `docs/daten/zaehlung-punkte/lauf1/ergebnis.json`,
für die 14 Anfangsstellungen aus dem Weg „Zugfolge“, für die zwei Endstellungen aus „Belegung“). Das sind **19 Regionen in
14 Stellungen**:

- **10 Regionen mit beiden Randfarben** (G-N, teils T): 286|311 (17 und 3 Punkte), 132|301 (6, 9), 41|312 (8, 29),
  226|329 (4), 243|300 (5), 245|318 (3), 206|341 (5).
- **9 Regionen mit einer Randfarbe** (D-B): 26|335 (8), 73|298 (11), 212|337 (1), 142|337 (2, 1), 226|329 (1),
  144|321 (1), 197|294 (1), 360|335 (8).

Das Werkzeug liest die Regionen aus `ergebnis.json` und muss genau diese 19 finden (§6).

## 4. Regelgrundlage (Vorschlag §9.3)

Flächenwertung nach chinesischen Regeln, wie die App sie zu zählen beansprucht:

1. Eine Farbe erhält ihre lebenden Steine und jeden leeren Punkt, von dem aus über leere Punkte nur Steine dieser Farbe
   erreichbar sind. Tote Steine werden vorher entfernt.
2. Ein leerer Punkt, der an beide Farben grenzt, ist **Dame** und zählt für niemanden. Die Zählung gilt für eine
   **fertige** Stellung: Ein Gebiet ist nicht fertig, wenn ein Zug darin bei richtigem Spiel beider Seiten das Ergebnis
   der Flächenwertung ändert (etwa eine offene Grenze, an der ein Stein noch Punkte sichert).
3. **Seki:** Steine in Seki leben. Ein leerer Punkt in Seki, der nur an Steine einer Farbe grenzt (ein Auge), zählt nach
   Regel 1 für diese Farbe; ein leerer Punkt, der an beide Farben grenzt (gemeinsame Freiheit), ist Dame.
4. Ob ein Stein tot ist, entscheidet das Urteil selbst, nicht die Tot-Liste von GNU Go. Weicht das Urteil von GNU Gos
   Tot-Liste ab, wird das je Region vermerkt.

## 5. Ablauf

1. **Material (Werkzeug, lokal leicht, nur Lesen der Archivdaten):** je Region ein Diagramm des umgebenden Ausschnitts
   (Region plus zwei Punkte Rand, mit Koordinaten), darin die Zuordnung der App und die von GNU Go je Punkt, GNU Gos Tot-
   und Seki-Liste, die angrenzenden Ketten mit Zahl der Freiheiten und der Augen sowie drei mechanische Merkmale:
   **beide Randfarben**; **angrenzende Kette in Atari**; **Seki-Merkmal** (angrenzende Ketten beider Farben mit gemeinsamer
   Freiheit, von GNU Go als Seki geführt). Merkmale sind Hilfen, kein Urteil.
2. **Vorschlag:** Claude schreibt je Region einen Urteilsvorschlag mit einem Satz Begründung nach §4 und kennzeichnet ihn
   als Vorschlag.
3. **Urteil:** Hazeberry urteilt je Region (Vorschlag §9.1). Kategorien, vorab:
   - **A** – die App zählt richtig;
   - **G** – GNU Go zählt richtig;
   - **N** – die Stellung ist in der Region nicht fertig; richtig ist erst das Ergebnis nach Ausspielen (wenn eindeutig,
     mit dem Ergebnis);
   - **K** – keine der beiden Zuordnungen;
   - **U** – kein Urteil, mit Grund.
4. **Festhalten:** `docs/daten/zaehlung-regelurteil/urteile.json` mit je Region Kategorie, Begründung, abweichender
   Tot-Status (wenn ja) und wer geurteilt hat; der Vorschlag steht daneben.

## 6. Gültigkeit

Nur zwei Zustände. Ungültig heißt „KEIN URTEIL“ mit Grund:

1. Das Werkzeug findet in `ergebnis.json` genau die 19 Regionen aus §3 (SHA-256 der Datei festgehalten im Nachtrag zur
   Umsetzung).
2. Jedes Diagramm enthält alle Punkte seiner Region; die Zuordnungen im Diagramm gleichen denen in `ergebnis.json`.
3. `urteile.json` hat genau 19 Einträge, jeder mit einer Kategorie aus §5.3 und einer nicht leeren Begründung.

Eine Region mit U ist gültig (mit Grund) und zählt in der Zusammenfassung getrennt.

## 7. Bericht und Folgen

- Je Region: Kategorie, Begründung, Vorschlag; Zusammenfassung je Gruppe (beide Randfarben, eine Randfarbe, davon mit
  Seki-Merkmal).
- **Lesart:** Der Bericht nennt je Gruppe, in wie vielen Regionen die Stellung als unfertig beurteilt wurde und in wie
  vielen die Zuordnung der App der festgelegten Flächenregel entspricht.
- Danach, je auf Hazeberrys Wort: Anpassung der Seki-Formulierung in `DOKU.md` (§1) und gegebenenfalls eine eigene
  Vorabfestlegung für eine Änderung an Zählung oder Zählvorschau.

## 8. Grenzen

19 Regionen aus 14 Stellungen, ausgewählt nach Abweichung. Ein menschliches Urteil an Archivstellungen, ohne Ausspielen
durch ein Programm. Die Regelgrundlage ist eine Festlegung für dieses Projekt; andere Regelwerke (japanisch, AGA) können
anders zählen, vor allem bei Seki.

## 9. Vor dem Merge zu entscheiden

1. **Wer urteilt (Vorschlag: Hazeberry, mit Claudes Vorschlag je Region).** Alternative: zusätzlich Fuego als dritter
   Vergleichswert (seine Klassen je Punkt in Actions), ausdrücklich nicht als Richter.
2. **Die zwei Stellungen ohne strittige Region (Vorschlag: nicht Teil).** Ihr Rest liegt in GNU Gos `final_score`, nicht in
   einer Region.
3. **Regelgrundlage §4 (Vorschlag: wie dort, chinesische Flächenwertung mit Seki-Augen für den Besitzer).**

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für Umsetzung,
Urteil, Spielkorrekturen oder Schalter.

## Nachtrag: Entscheidungen vor dem Merge (06.12.2026)

Hazeberry hat §9 entschieden:
1. **Wer urteilt:** zunächst Hazeberry mit Claudes Vorschlag, ohne Fuego. **Danach geändert (06.12.2026, Hazeberry):**
   Fuego urteilt statt Hazeberry, nach dem Verfahren im Nachtrag „Verfahren mit Fuego“; es ersetzt §5 Nr. 2 bis 4 und
   §6 Nr. 3. Kein menschliches Urteil.
2. **Umfang:** Die zwei Stellungen ohne strittige Region (26|335 Ende, 49|318) bleiben außerhalb des Regelurteils. Die
   Auswertung umfasst 19 Regionen aus 14 Stellungen. Der Ein-Punkt-Rest der beiden Stellungen bleibt als offene Frage
   dokumentiert.
3. **Regelgrundlage:** chinesische Flächenwertung nach §4. Nach Entfernung der als tot beurteilten Steine zählt eine
   zusammenhängende leere Region mit nur einer Randfarbe für diese Farbe; das gilt auch für ein einfarbig umschlossenes Auge
   im Seki. Gemeinsame Freiheiten mit beiden Randfarben zählen für niemanden. Den Tot-Status beurteilt Fuego (siehe Nachtrag
   „Verfahren mit Fuego“).

## Nachtrag: Verfahren mit Fuego (06.12.2026)

Hazeberry hat entschieden, dass Fuego das Urteil übernimmt. Fuego entscheidet nicht die Regelfrage; die steht in §4 und
im Nachtrag zu §9 Nr. 3. Fuego beurteilt zwei Dinge an der Stellung: den **Tot-Status** und ob eine Region **fertig** ist,
indem es die Stellung ausspielt. Die Zählung nach §4 wird danach mechanisch angewandt.

**Programm.** Fuego r2038 (C++14), dasselbe Artefakt wie in der Wurzeldiagnose (`docs/k3-wurzeldiagnose-vorabfestlegung.md`,
Artefakt 12808728260, SHA-256 der Datei `1f207cc6…`), in GitHub Actions auf `ubuntu-24.04`; `go_rules chinese`, `komi 7.5`,
`deterministic_mode`, `set_random_seed`, `uct_param_player ponder 0` und `uct_param_player resign_threshold 0` (Aufgabe aus,
wie im Fuego-Gegner des Projekts). **Suchstärke:** `uct_param_player max_games 10000` je Zug, wie Fuegos
Gebietssuche in `docs/k3-fuego.md`.

**Je Stellung** (14 Stellungen mit den 19 Regionen; Aufbau über die Zugfolge für die Anfangsstellungen, über die Belegung
für 212|337 Ende):

1. **Ausgangsstellung:** `final_status_list dead` von Fuego. Zählung Z0 der Regionspunkte nach §4 mit Fuegos Tot-Status
   (Wert je Punkt +1 Schwarz, −1 Weiß, 0 Dame).
2. **Ausspielen:** Fuego zieht für beide Farben (`genmove`), beginnend mit der Farbe am Zug, bis zwei Pässe in Folge oder
   höchstens 150 weitere Halbzüge; **vier Seeds** je Stellung (`set_random_seed` 29200000 + 4 · Stellungsnummer + j). Am Ende
   `final_status_list dead` und Zählung Zj nach §4 auf den Punkten der Region (ein Punkt mit einem Stein zählt für dessen
   Farbe, ein toter Stein für den Gegner).
3. **Kategorie je Region, mechanisch:**
   - Sind Z1 bis Z4 gleich und gleich Z0, ist die Region **fertig**; dann **A**, wenn die Zuordnung der App Punkt für Punkt
     Z0 gleicht, **G**, wenn die von GNU Go Z0 gleicht, sonst **K**.
   - Sind Z1 bis Z4 gleich, aber von Z0 verschieden, ist die Region **nicht fertig**: **N**, mit dem Ergebnis Z1 und dem
     Vermerk, ob die App oder GNU Go Z1 gleicht.
   - Sind Z1 bis Z4 nicht alle gleich: **U** („Fortsetzungen uneinig“), mit den vier Ergebnissen.
   - Technischer Ausfall (Fuego lehnt einen Zug ab, stürzt ab, Antwort unlesbar, zwei Läufe mit demselben Seed ungleich):
     **U** mit Grund.
4. **Vermerk Tot-Status:** Weicht Fuegos Tot-Liste der Ausgangsstellung von GNU Gos ab, steht das je Region.

**Gültigkeit**, ersetzt §6 Nr. 3: Für jede der 19 Regionen gibt es genau eine Kategorie aus A, G, N, K, U; jeder Lauf mit
demselben Seed wird zweimal ausgeführt und muss identische Antworten liefern; Fuegos Brett gleicht nach dem Aufbau der
Belegung. Sonst KEIN URTEIL für den ganzen Lauf. U einzelner Regionen ist gültig und steht getrennt.

**Lesart** wie §7: Der Bericht nennt je Gruppe, in wie vielen Regionen die Stellung als unfertig beurteilt wurde und in wie
vielen die Zuordnung der App der festgelegten Flächenregel entspricht. Ein Urteil von Fuego ist das Urteil eines
Programms mit dieser Suchstärke, kein menschliches Regelurteil.

**Entschieden (Hazeberry, 06.12.2026):** 10 000 Simulationen je Zug, vier vorab festgelegte Seeds (wie oben), höchstens
150 weitere Halbzüge je Fortsetzung, gezählt ab der jeweiligen Archivstellung. Dazu:
- Endet eine Fortsetzung früher regulär (zwei Pässe in Folge), gilt ihr Endstand.
- Erreicht sie die Zuggrenze, wird sie als **„Zuggrenze erreicht“** ausgewiesen; ihr Brett ist kein Endstand.
- Für das Urteil über eine Region zählt, ob sich ihr Status aus den Fortsetzungen begründen lässt. Endet eine der vier
  Fortsetzungen an der Zuggrenze, ist der Status der Region aus ihr nicht begründet; dann **U** mit dem Grund
  „Zuggrenze erreicht (Seed …)“. Nr. 3 oben gilt damit nur, wenn alle vier Fortsetzungen regulär enden.

## Nachtrag: Umsetzung (06.12.2026)

Werkzeug `auswertung/zaehlung-regelurteil/lauf.js`, Workflow `.github/workflows/zaehlung-regelurteil.yml` (ein Job je
Stellung, danach ein Berichtsjob; Ergebnisse auf `ergebnisse/zaehlung-regelurteil-lauf<N>` unter
`docs/daten/zaehlung-regelurteil/lauf<N>/`), Tests `tests/zaehlung-regelurteil.js` gegen eine Fuego-Attrappe
(`tests/zaehlung-regelurteil-attrappe.js`). Lokal liefen nur diese Tests; Fuego lief nicht, ein Lauf braucht ein eigenes Go.

**Eingabe.** `docs/daten/zaehlung-punkte/lauf1/ergebnis.json`, SHA-256
`28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a` (§6 Nr. 1; der Bericht schreibt ihn zusätzlich in
`urteile.json`). Das Werkzeug findet daraus 14 Stellungen mit 19 Regionen (10 mit beiden Randfarben, 9 mit einer), die
Stellungen ohne Region fallen weg. Die Belegungen kommen aus dem Stufe-C-Archiv
(`docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip`), wie in der Punktklassen-Zählung.

**Stellungsnummern** (bestimmen die Seeds 29200000 + 4 · Nr + j, j = 0 … 3), in der Reihenfolge von `ergebnis.json`:

| Nr | Einheit | Lage | Regionen (Punkte, Rand) |
|---:|---|---|---|
| 0 | alte PWA m1 26\|335 | Anfang | 8 W |
| 1 | alte PWA m1 286\|311 | Anfang | 17 SW, 3 SW |
| 2 | alte PWA m1 132\|301 | Anfang | 6 SW, 9 SW |
| 3 | alte PWA m1 73\|298 | Anfang | 11 S |
| 4 | alte PWA m1 41\|312 | Anfang | 8 SW, 29 SW |
| 5 | Fuego 50 Spiele D 212\|337 | Ende | 1 S |
| 6 | alte PWA m1 142\|337 | Anfang | 2 W, 1 S |
| 7 | alte PWA m1 226\|329 | Anfang | 1 S, 4 SW |
| 8 | alte PWA m1 144\|321 | Anfang | 1 S |
| 9 | alte PWA m1 197\|294 | Anfang | 1 S |
| 10 | alte PWA m1 243\|300 | Anfang | 5 SW |
| 11 | alte PWA m1 245\|318 | Anfang | 3 SW |
| 12 | alte PWA m1 206\|341 | Anfang | 5 SW |
| 13 | alte PWA m1 360\|335 | Anfang | 8 W |

**Festlegungen, die das Verfahren offen ließ oder in denen es sich widerspricht.** Vor dem Merge zu bestätigen:

1. **Ungleiche Doppelläufe und abweichendes Brett machen den ganzen Lauf ungültig.** Nr. 3 des Verfahrens nennt „zwei
   Läufe mit demselben Seed ungleich“ als U einer Region; der Absatz „Gültigkeit“ verlangt identische Antworten und ein
   Brett gleich der Belegung, „sonst KEIN URTEIL für den ganzen Lauf“. Umgesetzt ist die strengere Regel aus „Gültigkeit“,
   auch für ein Brett, das nach der Fortsetzung nicht dem mitgeführten Brett gleicht. Andere technische Ausfälle (Fuego
   lehnt einen Befehl ab, Prozess beendet, Antwort unlesbar) bleiben U der betroffenen Regionen, mit Grund.
2. **Punkt eines toten Steins.** Nr. 2 des Verfahrens sagt in Klammern „ein toter Stein für den Gegner“. Umgesetzt ist §4
   mit dem Nachtrag zu §9 Nr. 3: Tote Steine werden entfernt, ihr Punkt gehört zur leeren Region und zählt nur dann für
   eine Farbe, wenn diese Region nur diese Randfarbe hat. In einer Region mit beiden Randfarben zählt er für niemanden.
   Die Klammer stimmt damit überein, solange der tote Stein im Gebiet des Gegners liegt; nur in gemischten Regionen
   weichen die beiden Lesarten ab.
3. **Ausgangsurteil Z0 je Seed.** Fuegos Tot-Status hängt von der Suche und damit vom Seed ab. Z0 wird je Seed erhoben;
   sind die vier Z0 einer Region nicht gleich, ist die Region **U** („Ausgangsurteil uneinig“). Der Vermerk zum
   Tot-Status (Nr. 4) vergleicht Fuegos Tot-Liste des ersten Seeds mit GNU Gos.
4. **Reihenfolge der Prüfungen je Region:** technischer Ausfall → Ausgangsurteil uneinig → Zuggrenze → Fortsetzungen
   uneinig → fertig (A, G, K) oder N. Der Bericht nennt den ersten zutreffenden Grund.
5. **Farbe am Zug.** Anfangsstellungen: aus der Zugfolge im Archiv (die Farbe, die als nächste gezogen hätte). Für die
   Endstellung 212|337 ist keine Zugfolge gespeichert; Fuego baut sie über die Belegung auf, und **Schwarz** zieht zuerst.
6. **App- und GNU-Go-Zuordnung** je Punkt wie in der Punktklassen-Zählung: App = Flächenregel auf GNU Gos Tot-Liste,
   GNU Go = App minus Beitrag an den abweichenden Punkten. Für 206|341 ergibt das an G19, H19, J19 GNU Go Schwarz, App
   niemand (wie in der Zähldiagnose).
7. **Fuego-Aufruf** `fuego --nobook --quiet`, Befehlskopf wie im Verfahren (`boardsize 19`, `clear_board`,
   `go_rules chinese`, `komi 7.5`, `deterministic_mode`, `uct_param_player ponder 0`,
   `uct_param_player resign_threshold 0`, `uct_param_player max_games 10000`, `set_random_seed`). Das Werkzeug führt das
   Brett selbst mit (Setzen mit Schlagen) und vergleicht es nach Aufbau und Fortsetzung mit `list_stones`.

## Nachtrag: Ergebnis Lauf 1 (06.12.2026)

**Lauf.** Workflow „Zählung – Regelurteil“, Lauf 1 (Actions-Lauf 47676535455) auf `main` `a61c478e`, 14 Stellungsjobs
und Berichtsjob erfolgreich. Rohdaten, `urteile.json` und `bericht.md` unter `docs/daten/zaehlung-regelurteil/lauf1/`
(Ergebnisbranch `ergebnisse/zaehlung-regelurteil-lauf1`, Kopf `f4af1fa8`). SHA-256 von `ergebnis.json` wie im Nachtrag
„Umsetzung“.

**Gültig.** 19 Urteile für 19 Regionen; kein technischer Ausfall, alle Doppelläufe gleich, keine Fortsetzung an der
Zuggrenze (längste 80 Halbzüge).

| Gruppe | Regionen | N | A | G | K | U |
|---|---:|---:|---:|---:|---:|---:|
| beide Randfarben | 10 | 8 | 0 | 0 | 1 | 1 |
| eine Randfarbe | 9 | 0 | 8 | 0 | 1 | 0 |

Einzelfälle außerhalb von A und N:
- **U:** 132|301, Region mit 9 Punkten. Drei Seeds ergeben dieselbe Zählung, der vierte weicht an einem Punkt ab
  („Fortsetzungen uneinig“).
- **K:** 41|312, Region mit 8 Punkten (beide Randfarben). Fuegos Tot-Liste weicht von GNU Gos ab; Fuego zählt die
  Region vor und nach dem Ausspielen ganz für Schwarz.
- **K:** 212|337 Ende, Punkt T3 (eine Randfarbe). Fuegos Tot-Liste weicht von GNU Gos ab; Fuego zählt T3 vor und nach
  dem Ausspielen für Weiß.

**Gliederung nach drei Ebenen** (Hazeberry, 06.12.2026): Gebietserkennung (wem gehört eine Region bei der gegenwärtigen
Belegung), Lebens- und Todeserkennung (welche Steine dürfen entfernt werden), taktische Klärung (welche Regionen müssen
noch ausgespielt werden). Eine richtige Gebietserkennung kann mit einer falschen Todeserkennung ein falsches Ergebnis
liefern. Lauf 1, so eingeordnet:

1. **Gebietserkennung.** Die Spalte „App“ ist die Flächenregel der App auf **GNU Gos** Tot-Liste. In den Regionen mit
   einer Randfarbe gleicht sie in 8 von 9 Fällen Fuegos Zählung nach §4 (darunter die Seki-Stellungen 26|335 und
   360|335). In den Regionen mit beiden Randfarben vergleicht der Bericht die App nur mit dem Ergebnis nach dem
   Ausspielen (Z1), nicht mit Fuegos Ausgangszählung Z0; Fuegos Z0 ist dort in allen zehn Regionen 0 (neutral). Ob die
   App Z0 gleicht, ist nicht ausgewertet.
2. **Lebens- und Todeserkennung.** Beide K-Fälle liegen auf dieser Ebene: dieselbe Gebietsregel, aber Fuego entfernt
   andere Steine als GNU Go. Welches Programm recht hat, entscheidet der Lauf nicht. Die eigene Todeserkennung der App
   ist in dieser Untersuchung nicht geprüft. Die Spalte „Tot-Status wie GNU Go“ vergleicht die Tot-Liste des ganzen
   Bretts (erster Seed), nicht nur die Steine an der Region.
3. **Taktische Klärung.** Die 8 N-Fälle und der U-Fall liegen bei den Regionen mit beiden Randfarben. Nach §4 Nr. 2 ist
   eine Region schon dann nicht fertig, wenn neutrale Punkte offen sind, deren Besetzung die Flächenzählung ändert. N
   trennt deshalb nicht zwischen bloßem Füllen neutraler Punkte und einer taktischen Klärung im engeren Sinn (Schlagen,
   offene Grenze, Statuswechsel). Nach dem Ausspielen gleicht in allen 8 N-Fällen weder die Zuordnung der App noch die
   von GNU Go dem Ergebnis. Beispiel 206|341: Fuego endet mit E19 Weiß und F19 bis J19 Schwarz; GNU Go hatte G19 bis J19
   Schwarz gegeben, die App keinen der fünf Punkte. **Hypothese:** GNU Gos Zuordnung nimmt dort einen Teil der
   taktischen Klärung vorweg.

**Lesart.** Ein Urteil von Fuego (10 000 Simulationen je Zug) ist das eines Programms, kein menschliches Regelurteil.
Belastbar ist eine Aussage über die Gebietserkennung der App in Regionen mit einer Randfarbe, mit GNU Gos Tot-Liste als
Eingabe. Dass die App in den Regionen mit beiden Randfarben falsch zählt, zeigt der Lauf nicht; er zeigt, dass diese
Regionen nach Fuegos Spiel nicht ausgespielt waren.

**Offen, je auf Hazeberrys Wort:** eine Rechnung auf den Rohdaten von Lauf 1 (ohne neuen Fuego-Lauf), die je Region
prüft, ob die App Z0 gleicht, und N in „nur neutrale Punkte gefüllt“ und „Schlagen oder Statuswechsel“ teilt; die
Anpassung der Seki-Formulierung in `DOKU.md` (§7).
