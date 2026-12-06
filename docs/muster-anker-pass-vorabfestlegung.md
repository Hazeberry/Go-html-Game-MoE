<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Distanzanker der Musterwertung nach einem Gegnerpass (Vorabfestlegung)

**Stand: 03.12.2026, vor jeder Umsetzung und jeder Rechnung. Status: festgelegt, nicht umgesetzt.** Dieses Doc enthält
Vorgaben für Code, Tests und eine Archivrechnung. Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die
Umsetzung, die Archivrechnung (Stufe 1) oder eine Spielmessung (Stufe 2); jede braucht ein eigenes Go. Was danach kommt,
steht als Nachtrag darunter; §1 bis §7 werden danach nicht mehr geändert.

## 1. Befund (Hazeberry, am Code bestätigt)

- **Training:** `auswertung/muster.js` bildet den Distanzschlüssel `l:` zum unmittelbar vorherigen Zug (`letzt`, Zeile 145:
  `vor = letzt; letzt = i`). Ein Pass ist −1, die Distanz damit 99, der Schlüssel `l:keiner`. Hazeberry hat am ursprünglichen
  Trainingscode bestätigt, dass dieselbe Tabelle heute eingebettet ist.
- **Spiel:** `musterWert` (index.html, `const d = _lastMoveIdx < 0 ? 99 : …`) misst zu `_lastMoveIdx`, also zu `lastMove`.
  Das ist nach einem Gegnerpass der letzte gesetzte Stein, der eigene. Nach Schwarz R5, Weiß passt, bewertet die Tabelle
  Schwarz' nächsten Zug relativ zu R5.
- **Größe:** Eingebettet sind `l:1` 2,492, `l:keiner` 0,318, `l:weit` −0,482. Mit `musterGewicht` 200 (ohne Vorgabe Faktor 1)
  bevorzugt der Anker einen benachbarten Kandidaten gegenüber einem weit entfernten um 200 × 2,974 = **594,8** im
  Kandidatenscore; mit `l:keiner` wären beide gleich (0,318).
- **Auch die Passentscheidung:** Der Musterwert steckt in `scored` an der Wurzel; die Passprüfung danach liest
  `best = scored[0].score`. Der Anker kann also Rang, Kandidatenauswahl und Pass oder Stein ändern.
- `localityBonus` steht auf 0 und bleibt außen vor. `openContactResponse` verlangt einen gegnerischen Stein am Anker und ist
  nach einem Gegnerpass ohnehin nicht betroffen.
- Die Musterwertung ist ab Zug 0 aktiv (`musterAb` 0), ohne Vorgabe mit Faktor 1 (`musterOhneVorgabe`,
  `musterWeissOhneVorgabe`).

## 2. Ein echter Gegnerpass, eindeutig gekennzeichnet

`zugKontext.gegnerzug === -1` reicht nicht: Es steht auch für einen fehlenden Gegnerzug (Partiebeginn, GTP-Folgen wie
`play b R5`, `genmove b`, die `gtp-ki.js` wie einen Pass behandelt). Maßgeblich ist deshalb das **ausdrückliche Merkmal
`extra.gegnerPasste === true`**. Es gibt es schon:

| Aufrufer | gesetzt aus | Stand |
|---|---|---|
| Browser (`passExtra`) | `state.consecutivePasses >= 1` | vorhanden |
| `gtp-ki.js` | `letzterPass === 3 - f` (Pass der anderen Farbe ausdrücklich gespielt) | vorhanden |
| `gnugo-duell.js` | `paesse >= 1` (Zähler aufeinanderfolgender Pässe, beim Stein 0) | vorhanden |
| `ab-harness.js` | — | **fehlt; wird ergänzt**: `gegnerPasste: passes >= 1` in allen drei Aufrufen (Partie, Paareröffnung, K3-Präfix) |

Im Harness bleibt die Sperre gegen `passNachGegnerpass=1`: Er liefert weiter weder `wertung` noch `komi`.

## 3. Schalter `musterAnkerPass` (Standard 0)

- **0:** wie heute, bitgleich (Test).
- **1:** Ist `extra.gegnerPasste === true`, nimmt `musterWert` keinen Anker (`l:keiner`). Sonst wie bisher `_lastMoveIdx`.
- Die Musterwertung liest das Merkmal **unabhängig von `netzZugKontext`**; `getAIMove` merkt es sich wie `_zkDiag` für die
  Dauer des Aufrufs. `lastMove`, Anzeige, Endspiel-Netz und alle anderen Terme bleiben unverändert.
- Engine-Block `worker-ai` ändert sich (Prüfsumme). Der Standard bleibt 0, bis eine Messung (Stufe 2) und Hazeberry anders
  entscheiden.

**Tests (Umsetzung):** Schalter 0 bitgleich (Kandidatenscores, Zug, Netzeingabe) mit und ohne `gegnerPasste`. Schalter 1:
R5-Fall (Schwarz R5, Weiß passt) gibt für alle Kandidaten `l:keiner`, der Score von Q5 sinkt um 200 × (2,492 − 0,318);
ohne Pass, am Partiebeginn (`gegnerzug` −1, kein `gegnerPasste`) und bei der GTP-Folge `play b R5`, `genmove b` bleibt der
Anker wie bisher; mit `netzZugKontext` 0 und 1 gleich. Harness: `gegnerPasste` steht im Aufruf genau nach einem Pass der
anderen Farbe (Partie, Paareröffnung, K3-Präfix), ein `extra` nur mit `zugKontext` und `gegnerPasste` ändert bei
Schalter 0 nichts (Rohdump eines Referenzlaufs bytegleich).

## 4. Stufe 1: statischer Vergleich auf den Passstellungen von Lauf 1 (eigenes Go)

**Daten:** Arm D von `docs/daten/netz-zugkontext/lauf1/` (Seed 241, ohne Vorgabe, 120 Simulationen, je 480 Partien gegen
GNU Go und Fuego).

**Nenner** (Hinweis von Hazeberry): Es zählen die Partien mit gespeicherter Zugfolge. Gegen GNU Go sind das **479**:
Partie 391 brach ab (Absturz von GNU Go) und hat keine Zugfolge. Gegen Fuego **480**: Partie 18 endete am Zuglimit von
600 Zügen; sie **zählt mit allen bis dahin gespeicherten Stellungen**, denn jede ist eine tatsächliche Entscheidung der KI
(anders als in der Spielmessung, wo am Zuglimit der Endstand fehlt). Der Bericht nennt Nenner und ausgenommene Partien. `index.html` ist seit `17ef4a5` bytegleich (Hazeberry); gerechnet wird
mit der `index.html` der Umsetzung, die bei Schalter 0 bitgleich ist.

**Stellungen:** jede Stellung, in der der Gegner tatsächlich gepasst hat und danach die KI entscheidet, **ab Zug 1, nicht
erst ab 80** (die Musterwertung wirkt ab Zug 0), **auch wenn D dort selbst passte** (dann endete die Partie). Bestimmt aus
der Zugfolge: Zug `mc` von der KI-Farbe, `zuege[mc − 1] === 'pass'`. Die bisherige Liste aus Nachtrag 1 der
netzZugKontext-Messung (ab 80, nur Gelegenheiten) wird dafür nicht verwendet.

**Rekonstruktion:** Brett, Gefangene, Ko-Punkt, Stellungsgeschichte (Brettbelegung), Zugzahl, `lastMove` (letzter
gesetzter Stein), `zugKontext`, `gegnerPasste: true`, `wertung` und Komi wie im Duell, das Gedächtnis des Endspiel-Netzes
(eigener Vorzug, `endspielNetzMerke`). Parameter wie Arm D (`mctsFixedSims=120,resignEnabled=0`, `vorgabeSteine` 0).
**Beide Varianten je Stellung mit demselben rekonstruierten Zustand und demselben Seed** (aus Gegner, Partienummer und
Zug abgeleitet, fest). Was über Züge hinweg lebt und sich nicht rekonstruieren lässt (wiederverwendeter Suchbaum,
Krisen- und Aussichtslos-Zähler), beginnt in beiden Varianten frisch. Deshalb ist der **Bezug Schalter 0 auf dem
rekonstruierten Zustand**, nicht der archivierte Zug; wie oft Schalter 0 den archivierten Zug trifft, wird nur
beschrieben.

**Je Stellung erfasst:** Entscheidung (Pass oder Stein, welcher), Rang des bisher besten Kandidaten unter Schalter 1,
Menge der Wurzelkandidaten, Score des besten Kandidaten und ob die Passprüfung griff.

**Endpunkt, vorab festgelegt:** je Gegner der **Anteil der Partien mit mindestens einer geänderten KI-Entscheidung**
(Pass statt Stein, Stein statt Pass oder ein anderer Steinzug) zwischen Schalter 0 und 1. Eine Partie mit vielen
aufeinanderfolgenden Gegnerpässen zählt einmal. Dazu Clopper-Pearson (95 %). Beschreibend, ohne Schwelle: Zahl der
Stellungen, Anteil geänderter Entscheidungen je Stellung, getrennt nach Art (Pass→Stein, Stein→Pass, anderer Stein),
Rang- und Kandidatenänderungen, Trefferquote von Schalter 0 gegen den archivierten Zug, und wie oft die Musterwertung
gar nicht lief (die KI passte vorher, etwa weil der Augenschutz keinen Zug übrig ließ).

**Schwelle für Stufe 2, vor der Rechnung festgelegt:** Liegt der Endpunkt **gegen mindestens einen Gegner bei 10 % oder
mehr** (gegen GNU Go 48 von 479, gegen Fuego 48 von 480 Partien; aufgerundet), schlage ich die Spielmessung (§5) vor; darunter schlage ich vor, nicht zu messen. Entscheiden
wird Hazeberry. Die Schwelle ist ein Tor, keine Aussage über die Kraft: Bei `netzZugKontext` änderte sich in über 90 % der
Paare ein Zug, das Ergebnis aber nur in 3 und 22 (Nachtrag 4 dort).

**Gültigkeit (zwei Zustände):** ungültig, wenn
1. eine Zugfolge sich mit den Regeln der Engine nicht nachspielen lässt oder die Gefangenen am Ende nicht dem Datensatz
   entsprechen;
2. eine Partie fehlt oder doppelt ist (abgebrochene Partien sind ausgenommen und werden genannt);
3. die Kontrolle scheitert: Schalter 0 muss in jeder Stellung mit und ohne `gegnerPasste` dieselbe Entscheidung treffen
   (das Merkmal darf bei 0 nichts ändern);
4. eine Variante in einer Stellung zweimal mit demselben Seed verschieden entscheidet (Stichprobe: jede zehnte Stellung
   doppelt gerechnet).

Ungültig heißt KEIN URTEIL mit Grund.

## 5. Stufe 2: Spielmessung (nur nach Stufe 1 und eigenem Go)

Aufbau wie die netzZugKontext-Messung (`docs/netz-zugkontext-messung-vorabfestlegung.md` §4 bis §7): Arme D (Schalter 0)
und A1 (`musterAnkerPass=1`) gegen GNU Go Stufe 1 und Fuego (100 Spiele) ohne Vorgabe, Komi 7,5, gleicher Seed je
Partienummer, gepaarte Siegbilanz mit exaktem McNemar (α 0,025 je Gegner), Endstand beschreibend. Seed, Umfang und
Einzelheiten legt ein Nachtrag vor dem Lauf fest.

**Probe (Hinweis von Hazeberry):** Die Zugfolgen von D und A1 müssen übereinstimmen bis zur **ersten tatsächlich
geänderten Musterwertung**, nicht nur bis zum ersten Gegnerpass. Ein Gegnerpass allein ist zu früh als Grenze: Die KI kann
vorher passen (Passprüfung, Augenschutz ohne verbleibenden Zug), dann läuft die Musterwertung gar nicht. Dafür bekommt die
Engine ein Protokoll wie `endspielNetzProtokoll` (Messmittel, ändert keinen Zug): je Wurzel, an der die Musterwertung
wirklich rechnet und `musterGewicht` wirkt, die Zugzahl und ob die beiden Anker (mit und ohne `gegnerPasste`) verschieden
sind (`gegnerPasste` und `_lastMoveIdx` ≥ 0), unabhängig vom Schalter. Ungültig, wenn sich die Zugfolgen vor dem ersten
Eintrag „verschieden“ unterscheiden, ein Paar ohne solchen Eintrag nicht ganz gleich ist, die Protokolle beider Arme vor
dem ersten verschiedenen Zug auseinandergehen oder ein Eintrag „verschieden“ ohne echten Gegnerpass steht. Stufe 1
erfasst mit demselben Protokoll, an wie vielen Passstellungen die Musterwertung lief.

## 6. Ablauf

1. Diese Festlegung, PR, Merge auf Hazeberrys Wort.
2. Umsetzung (§2, §3, Werkzeug für §4) mit Tests, eigenes Go, eigener PR.
3. Stufe 1 (§4), eigenes Go; Ergebnis als Nachtrag.
4. Stufe 2 (§5) nur bei erreichter Schwelle und eigenem Go.

## 7. Grenzen

- Stufe 1 ist statisch: Sie zeigt, wie oft sich eine Entscheidung ändert, nicht, ob die Partie anders ausgeht.
- Die Stellungen stammen aus Partien von Schalter 0; wie die Partien mit Schalter 1 weiterliefen, sagt erst Stufe 2.
- Ob der Distanzschlüssel nach einem Pass in den Lehrdaten selbst sinnvoll ist (`l:keiner` hat dort einen eigenen Wert),
  prüft diese Festlegung nicht; sie gleicht nur das Spiel an das Training an.

## Nachtrag zur Umsetzung (03.12.2026)

Der Schalter liest `gegnerPasste` für die Dauer von `getAIMove`. Der Harness gibt das Merkmal auch an der Grenze einer
Paareröffnung weiter und erhält bei Schalter 0 die bisherige `params_hash`-Kennung. `gnugo-duell.js --muster-anker-protokoll`
schreibt je Partie die Musteraufrufe mit Zugnummer, Farbe und Ankerunterschied.

Für Stufe 1 liest `auswertung/muster-anker-pass.js` die Arm-D-Teile aus dem im Rohdatenarchiv enthaltenen Ordner
`stand/`. Jeder Zugvergleich verwendet den Seed `Partienummer × 1000 + mc`, gegen Fuego mit einem Zusatz von
1.000.000. Die Rangliste und die Passschwelle werden unmittelbar vor dem Pass-Check erfasst. Die Wurzelmenge besteht
aus den tatsächlich an die MCTS-Wurzel übernommenen Zügen. Passt die KI vor dem Aufbau der Wurzel, ist diese Menge leer.
Die dabei verwendete Score-Schwelle wird nach der Musterwertung geprüft.

```sh
node auswertung/muster-anker-pass.js stand --aus ergebnisse
```

Das Werkzeug schreibt `ergebnis.json` und `bericht.md`. Die Tests verwenden synthetische Partien. Die Archivrechnung
steht aus.

## Nachtrag zum Workflow (03.12.2026)

Stufe 1 läuft in GitHub Actions über `.github/workflows/muster-anker-stufe1.yml`, nur manuell und nur nach eigenem Go.
Ein lokaler Zeitversuch ergab etwa 0,5 s je Zugvergleich. Daraus folgt eine Planschätzung von 3–5 Stunden für einen einzigen
Job. Deshalb wird der Lauf in 24 Teile aufgeteilt: 16 Teile mit je 30 Partien gegen GNU Go und 8 Teile mit je 60 Partien
gegen Fuego, entsprechend den Dateien in `stand/`.

- Die Rohdaten sind über ihren SHA-256 gebunden (`8fea7271…cb498a`, wie in Nachtrag 4 der netzZugKontext-Messung). Stimmt
  er nicht, bricht jeder Teil ab, und die Zusammenführung urteilt nicht.
- Jeder Teil schreibt `teil-<g>-<von>.json` mit Commit, Engine-Blöcken (`meta.js`) und Ergebnis oder Grund.
- `--zusammen` verlangt jeden der 24 Teile genau einmal, alle gültig, mit demselben Commit und denselben Engine-Blöcken.
  Sonst ergibt sich KEIN URTEIL mit Grund, und der Lauf wird rot. Nenner und Schwelle (§4) bleiben unverändert.
- Die Zusammenführung prüft je Teil die Partienummern: Jede Partie des Teils muss genau einmal vorkommen. Abgebrochen
  darf nur GNU-Go-Partie 391 sein. Name und Inhalt der Datei müssen übereinstimmen. Der Nenner allein reicht nicht
  (Gegenprobe Hazeberry): Eine zweite Kopie von Partie 1 an Stelle von Partie 2 ließ ihn bei 479 und galt als gültig.
- Die Wiederholung jeder zehnten Stellung (§4) wird je Teil gezählt, nicht mehr über den ganzen Lauf. Eine andere
  Teilung wählt deshalb andere wiederholte Stellungen. Die Prüfung bleibt gleich streng, nur ihre Stichprobe verschiebt sich.
- Der Test prüft an synthetischen Partien, dass 24 Teile und ein einzelner Lauf dieselben Summen ergeben.
- Ergebnisse landen auf dem Branch `ergebnisse/muster-anker-stufe1-lauf<N>` unter
  `docs/daten/muster-anker-pass/stufe1-lauf<N>/`.

## Nachtrag: Stufe 1, Lauf 1 ungültig (03.12.2026)

Lauf 1 des Workflows ([Run 47119934372](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/47119934372),
Commit `8c21d8cf`) ergab **KEIN URTEIL**. Die Daten liegen auf dem Branch `ergebnisse/muster-anker-stufe1-lauf1`.
Vier Teile brachen beim Nachspielen ab:

| Teil | Partie | Zug | gespielt von |
|---|---|---|---|
| f-301 | Fuego 301 | 296 (O3) | Gegner |
| f-361 | Fuego 407 | 240 (H1) | Gegner |
| f-421 | Fuego 425 | 218 (M16) | Gegner |
| g-181 | GNU Go 186 | 331 (T17) | Gegner |

Jeder dieser Gegnerzüge stellt eine frühere Brettstellung wieder her, 3, 5, 3 und 11 Züge zurück. In Lauf 1 der
netzZugKontext-Messung hat `gnugo-duell.js` Gegnerzüge nur auf ein besetztes Feld geprüft und übernommen. Das
Nachspielen in `auswertung/muster-anker-pass.js` prüfte dagegen für beide Farben auf Superko über die Belegung. Es war
damit strenger als die Partie und lehnte gespielte Züge ab. Der Fehler liegt im Werkzeug, die Rohdaten sind in
Ordnung. Ob die Gegner nach ihren eigenen Ko-Regeln korrekt spielten, ist nicht geprüft und für Stufe 1 ohne
Belang, denn Stufe 1 stellt die Stellungen so nach, wie die KI sie sah.

Korrektur: `passStellungen` prüft wie das Duell. Ein besetztes Feld ist immer ein Fehler. Ko, Selbstmord und
Superko gelten nur für Züge der KI. Ein Test spielt die vier Partien aus dem Rohdatenarchiv nach. Mit dem alten
Werkzeug scheitert er an Partie 301, mit dem neuen bestehen alle vier. Weitere Partien hinter dem jeweils ersten
Abbruch eines Teils wurden in Lauf 1 nicht erreicht; ob sie sich nachspielen lassen, zeigt erst der nächste Lauf.
Nenner, Schwelle und Endpunkt bleiben unverändert. Der nächste Lauf ist Lauf 2 auf neuem Commit und braucht ein
eigenes Go.

## Nachtrag: Ergebnis von Stufe 1, Lauf 2 (03.12.2026)

Lauf 2 ([Run 47126092312](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/47126092312), Commit `cb6b8daa`,
nach Hazeberrys Go, 14:23 bis 14:37 UTC) ist **gültig**. Alle 24 Teile und die Zusammenführung liefen grün. Die Daten
liegen unter `docs/daten/muster-anker-pass/stufe1-lauf2/` (`bericht.md`, `ergebnis.json`, `teile.tar.gz`), die des
ungültigen Laufs 1 unter `stufe1-lauf1/`.

**Endpunkt:** Partien mit mindestens einer geänderten Entscheidung zwischen Schalter 0 und 1.

| Gegner | Partien | Anteil [95 % Clopper-Pearson] |
|---|---:|---|
| GNU Go | 428/479 | 89,4 % [86,2; 92,0] |
| Fuego | 437/480 | 91,0 % [88,1; 93,4] |

GNU-Go-Partie 391 ist ausgenommen, weil sie in Lauf 1 der netzZugKontext-Messung durch einen Absturz von GNU Go abbrach.
**Die Schwelle von 10 % ist gegen beide Gegner erreicht.** Nach §4 schlage ich deshalb die Spielmessung vor; das ist
Stufe 2, festgelegt im folgenden Nachtrag.

**Beschreibend, je Passstellung:**

| | GNU Go | Fuego |
|---|---:|---:|
| Passstellungen | 8148 | 13238 |
| geänderte Entscheidungen | 2912 (35,7 %) | 3130 (23,6 %) |
| davon Pass → Stein | 33 | 157 |
| davon Stein → Pass | 65 | 177 |
| davon anderer Stein | 2814 | 2796 |
| bisher bester Kandidat unter Schalter 1 nicht mehr auf Rang 1 | 1882 | 2355 |
| MCTS-Wurzelmenge geändert | 6413 | 6700 |
| Musterwertung lief nicht (Schalter 0) | 2 | 2 |
| Schalter 0 trifft den archivierten Zug | 5778 (70,9 %) | 10723 (81,0 %) |

Stellungen innerhalb einer Partie hängen voneinander ab, deshalb gibt es auf Stellungsebene keine Intervalle.
Schalter 0 trifft den archivierten Zug nicht immer, weil jede Stellung frisch gerechnet wird: mit eigenem Seed und
ohne den wiederverwendeten Suchbaum (§4, Rekonstruktion). Das schwächt den gepaarten Vergleich nicht ab, denn beide
Varianten rechnen auf demselben Zustand mit demselben Seed. Die Kontrolle mit und ohne `gegnerPasste` bei Schalter 0
und die Wiederholung jeder zehnten Stellung blieben ohne Befund, sonst wäre der Lauf ungültig.

**Einordnung:** Der Schalter ändert in rund 90 % der Partien mindestens eine Entscheidung nach einem Gegnerpass. Meist
wählt er einen anderen Stein, selten wechselt er zwischen Pass und Stein. Ob das die Partien besser oder schlechter
macht, sagt Stufe 1 nicht (§7). Bei `netzZugKontext` änderte sich in über 90 % der Paare ein Zug, das Ergebnis aber nur
in 3 und 22 Paaren. **Hypothese, nicht gemessen:** Der große Ankerabstand (594,8 bei `musterGewicht` 200, §1)
verschiebt die Musterwertung nach einem Pass so stark, dass sich meist schon die Wurzelmenge ändert.

## Nachtrag: Festlegung von Stufe 2 (03.12.2026)

Dieser Nachtrag füllt §5 aus. Aufbau, Endpunkt und Gültigkeit folgen der netzZugKontext-Messung
(`docs/netz-zugkontext-messung-vorabfestlegung.md` §4 bis §7), soweit hier nichts anderes steht.

### Arme und Bedingungen

| Arm | `--ki` | Partien je Gegner |
|---|---|---:|
| **D** | – (`musterAnkerPass` 0, Default) | 480 |
| **A1** | `musterAnkerPass=1` | 480 |

- Ohne Vorgabe, Komi 7,5, Farben wechseln je Partie (gerade Nummer: KI Schwarz). 120 Simulationen, Aufgabe der KI aus,
  der Gegner gibt nicht auf, bis 600 Züge. GNU Go Stufe 1 zählt am Ende nach Fläche.
- **Gegner g:** GNU Go Stufe 1, 16 Teile zu 30 Partien.
- **Gegner f:** Fuego (SVN r2038) mit 100 Spielen je Zug, 8 Teile zu 60 Partien. GNU Go spielt mit und zählt.
- **Seed 242.** Laut Suche in Workflows, Skripten und Docs ist er bisher nicht benutzt. Gleicher Seed heißt: je
  Partienummer derselbe Zufall der KI.
- Beide Arme schreiben das Musterprotokoll (`--muster-anker-protokoll`, Messmittel, ändert keinen Zug; Test
  „Duell“ in `tests/muster-anker-pass.js`).
- **Selbstspiel, beschreibend:** A1 gegen D mit `ab-harness.js`, beide 120 Simulationen, ohne Aufgabe, bis 600 Züge,
  Farben im Wechsel, 360 Partien in 12 Teilen zu 30, Seeds 20262901 + k − 1.
- **Engine:** die `index.html` des Commits, auf dem der Lauf startet. Commit und Prüfsummen der Engine-Blöcke stehen in
  jedem Teilergebnis, und der Bericht verlangt sie mit `--commit`.

### Endpunkt und Entscheidung, vorab festgelegt

**Hauptwert: die gepaarte Siegbilanz je Gegner**, gepaart nach Partienummer.

- d₁: A1 gewinnt, D verliert. d₀: D gewinnt, A1 verliert.
- Test: exakter McNemar, also der zweiseitige Binomialtest von d₁ gegen d₀ mit p = ½.
- **α = 0,025 je Gegner** (Bonferroni für zwei Gegner).
- Dazu Clopper-Pearson (97,5 %) für d₁ / (d₁ + d₀) und die Zahl der konkordanten Paare.

| Ergebnis | Folge |
|---|---|
| A1 gegen beide Gegner signifikant besser | „Schalter 1 ist stärker“ belegt; ich schlage vor, den Default auf 1 zu setzen (eigene Festlegung, Hazeberry entscheidet) |
| A1 gegen einen Gegner signifikant besser, gegen den anderen nicht signifikant schlechter | belegt gegen diesen Gegner; Vorschlag wie oben, mit dieser Einschränkung |
| D gegen mindestens einen Gegner signifikant besser | Befund „Schalter 1 kostet Spielstärke“; der Default bleibt 0 |
| sonst | „keine Wirkung nachgewiesen“; das Intervall nennt, welche Anteile ausgeschlossen sind. Kein „wirkungslos“ |

Die Messung ändert den Default nicht selbst.

**Nebenwerte, beschreibend:**
- Endstand A1 − D nach GNU Gos Zählung je Gegner: Mittel, SD, 97,5-%-t-Intervall und exakter Vorzeichentest der von 0
  verschiedenen Differenzen. Dasselbe je Farbe der KI.
- Siege beider Arme.
- Selbstspiel: Siegrate von A1 gegen D mit Clopper-Pearson (95 %).

**Protokoll der ersten Unterschiede**, je Paar:
- erster echter Gegnerpass vor einem Zug der KI (aus der Zugfolge);
- erste Musterwertung mit verschiedenen Ankern (Eintrag „verschieden“ im Musterprotokoll);
- erster verschiedener Zug;
- Anteil der Paare mit Gegnerpass, mit „verschieden“, mit verschiedenem Zug und mit verschiedenem Ergebnis.

### Auflösung

Wie dort §6: Die Kraft hängt nur an n_d = d₁ + d₀. Der zweiseitige exakte Test zu α = 0,025 braucht bei n_d = 20
mindestens 16 zu 4, bei n_d = 40 mindestens 28 zu 12 und bei n_d = 80 mindestens 51 zu 29. Stufe 1 lässt ein größeres
n_d erwarten als bei `netzZugKontext` (Hypothese). Eine Vorhersage mache ich nicht, denn auch dort änderte sich in über
90 % der Paare ein Zug.

### Gültigkeit

Es gibt nur zwei Zustände. **Ungültig** heißt Bericht „KEIN URTEIL“ mit Grund, und der Lauf wird rot. Ungültig ist der
Lauf, wenn:

1. ein Teil fehlt, doppelt ist, nicht genau die erwarteten Partienummern enthält oder einen anderen Seed, ein anderes
   `--ki` oder einen anderen Commit trägt;
2. die **Probe** (§5) scheitert. Das ist der Fall, wenn
   - sich die Zugfolgen von D und A1 vor dem ersten Eintrag „verschieden“ unterscheiden,
   - ein Paar ohne solchen Eintrag nicht Zug für Zug und im Endstand gleich ist,
   - die Musterprotokolle beider Arme vor dem ersten verschiedenen Zug auseinandergehen, oder
   - ein Eintrag „verschieden“ an einer Stelle steht, an der der Gegner nicht unmittelbar vorher gepasst hat;
3. mehr als 5 % der Paare eines Gegners abgebrochen sind oder am Zuglimit enden. Solche Paare fallen samt Partner
   heraus; bis 5 % nennt der Bericht ihre Zahl.

Kein Teil wird nachgespielt, um ein Ergebnis zu ändern. Ein technischer Abbruch darf einmal identisch wiederholt werden.

**Kontrolle, beschreibend:** D gegen GNU Go mit Seed 241, Partien 1 bis 20, verglichen mit Arm D aus Lauf 1 der
netzZugKontext-Messung. Bei Schalter 0 erwarte ich für diese 20 Partien dieselben Zugfolgen wie im früheren Arm D.
`index.html` hat sich seitdem geändert (#420). Bitgleich ist nur belegt, was die Regressionstests vergleichen: die
Ausgabe ihrer Referenzfälle („Schalter 0 ist bitgleich“, „Harness-Rohdump mit Schalter 0 bleibt … bytegleich“ in
`tests/muster-anker-pass.js`). Die Kontrolle prüft die Erwartung an echten Partien. Eine Abweichung macht den Lauf
nicht ungültig; der Nachtrag nennt sie. (Präzisiert auf Hinweis von Hazeberry.)

### Ablauf und Dauer

1. **Umsetzung**, eigenes Go, eigener PR. Dazu gehören:
   - ein Arm-Skript für D und A1;
   - der Workflow `muster-anker-stufe2.yml` mit Seed 242, Kontrolle und Selbstspiel;
   - die Auswertung nach diesem Nachtrag, angelehnt an `auswertung/netz-zugkontext/bericht.js`, mit Probe aus dem
     Musterprotokoll und Prüfung der Partienummern je Teil;
   - Tests, darunter eine Attrappe, an der die Probe grün und bei einem früheren Unterschied rot ist.
2. **Messlauf**, eigenes Go, in GitHub Actions. Dauer als Annahme: Lauf 1 der netzZugKontext-Messung hatte denselben
   Aufbau und brauchte rund 1¼ Stunden (23:04 bis 00:20 UTC, 62 Jobs). Für Stufe 2 erwarte ich Ähnliches; gemessen ist
   das nicht.
3. **Auswertung** als Nachtrag hier, Rohdaten unter `docs/daten/muster-anker-pass/stufe2-lauf<N>/`.

### Grenzen

- Gemessen wird nur gegen GNU Go Stufe 1 und schwaches Fuego bei 120 Simulationen. Ob sich ein Ergebnis auf Menschen
  oder mehr Suche überträgt, ist offen.
- Stellungen nach einem Gegnerpass sind meist Endspiel. Eine Wirkung zeigt sich, wenn überhaupt, vor allem dort.

## Nachtrag: Umsetzung von Stufe 2 (03.12.2026)

Nach Hazeberrys Go umgesetzt. Die Engine ist unverändert; `musterAnkerPass` und das Musterprotokoll stammen aus der
Umsetzung (#420).

- **`auswertung/komponenten/arme-ma.sh`:** Arme D (Default) und A1 (`musterAnkerPass=1`).
- **`.github/workflows/muster-anker-stufe2.yml`:** startet nur manuell und ist nach `netz-zugkontext.yml` aufgebaut.
  - Seed 242, Selbstspiel mit Seeds ab 20262901, Kontrolle D mit Seed 241, Partien 1 bis 20.
  - Das Duell schreibt das Musterprotokoll (`--muster-anker-protokoll`).
  - Das Archiv der Kontrolle (Rohdaten von Lauf 1 der netzZugKontext-Messung) ist über seinen SHA-256 gebunden.
  - Ergebnisse landen auf `ergebnisse/muster-anker-stufe2-lauf<N>` unter `docs/daten/muster-anker-pass/stufe2-lauf<N>/`.
- **`auswertung/muster-anker-stufe2.js`:** Bericht nach dem Nachtrag „Festlegung von Stufe 2“.
  - d₁ zählt Paare, in denen A1 gewinnt und D verliert; der Endstand wird als A1 − D gerechnet.
  - Die Regeln 1 bis 3 der Gültigkeit sind dort im Kopf genannt.
  - Neu gegenüber `netz-zugkontext/bericht.js`: Partienummern je Teil, Kennung je Teil mit Teilname, Vorgabe, Komi und
    Gegner je Partie.
  - Ergebnisfelder (Hinweis von Hazeberry): Unter dem Zuglimit muss `gewonnen` gleich `endstand > 0` sein, am Zuglimit
    `null`. `zuegeAnzahl` muss zur Zugfolge passen, ein Endstand muss vorhanden sein, und eine Aufgabe ist
    ausgeschlossen. Sonst greift Regel 1. Vorher hätte ein fehlendes `gewonnen` in nur einem Arm als Niederlage
    gezählt und das Paar diskordant gemacht. Ein fehlender Endstand oder ein falsches `zuegeAnzahl` hätte ein Paar
    still als ausgefallen gezählt.
  - Die Probe arbeitet mit Einträgen `mc/f/v` des Musterprotokolls. „Verschieden“ ist nur nach einem echten
    Gegnerpass zulässig, ab Zug 1.
- **`tests/muster-anker-stufe2.js`:**
  - Duell gegen die GTP-Attrappe.
  - Bericht an Attrappen: Urteil für A1, ohne Wirkung und für D sowie jede Ungültigkeitsregel einzeln, darunter die
    Gegenprobe aus Stufe 1.
  - Workflow und Arme.

Der Messlauf braucht ein eigenes Go.

## Nachtrag: Ergebnis von Stufe 2, Lauf 1 (03.12.2026)

Nach Hazeberrys Go gelaufen: Workflow-Lauf
[47159346984](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/47159346984), Commit `d0b5c3de` (Merge von
#424), 17:10 bis 18:38 UTC, 63 Jobs, alle erfolgreich. Engine-Blöcke laut Bericht: `shared-go-logic 0cd18dcc…`,
`worker-ai 99c9ebe7…`, `policy-net 14cb39a1…`. Rohdaten, Bericht und `ergebnis.json` unter
[`docs/daten/muster-anker-pass/stufe2-lauf1/`](daten/muster-anker-pass/stufe2-lauf1/bericht.md), unverändert vom Branch
`ergebnisse/muster-anker-stufe2-lauf1` (Commit `9458a7a0`); `rohdaten.tar.gz` hat den SHA-256 `965694b9…6ae57b0a`.

**Gültigkeit: gültig.** Der Bericht nennt keinen Grund nach den Regeln 1 bis 3. Die Probe ist bestanden: Bis zum ersten
Eintrag „verschieden“ sind die Zugfolgen beider Arme gleich, und jeder solche Eintrag steht unmittelbar nach einem
Gegnerpass. Abgebrochen ist keine Partie. Ein Fuego-Paar fällt heraus (Partie 1: Arm A1 erreicht das Zuglimit von
600 Zügen, `gewonnen` ist null, Endstand −65,5); das ist 1 von 480 und liegt unter der Grenze von 5 %.

### Hauptwert (exakter McNemar, α 0,025 je Gegner)

| Gegner | Paare | A1 gewinnt, D verliert | D gewinnt, A1 verliert | beide gewonnen | beide verloren | p | Anteil A1 unter den diskordanten (97,5 %) |
|---|---:|---:|---:|---:|---:|---:|---|
| GNU Go | 480 | 0 | 1 | 18 | 461 | 1,00 | 0,0 % [0,0 %; 98,8 %] |
| Fuego | 479 | 14 | 10 | 41 | 414 | 0,54 | 58,3 % [34,0 %; 80,0 %] |

**Urteil nach dem Nachtrag „Festlegung von Stufe 2“: keine Wirkung nachgewiesen.** Der Default bleibt 0. „Keine Wirkung
nachgewiesen“ heißt nicht „wirkungslos“: Mit 1 und 24 diskordanten Paaren ist die Auflösung gering. Gegen GNU Go sagt
das Intervall nichts über die Richtung; gegen Fuego schließt es Anteile unter 34 % und über 80 % aus.

### Beschreibend, ohne Urteil

- **Endstand A1 − D** (97,5 %, t): gegen GNU Go +0,05 Punkte [−0,87; +0,97], SD 9,0; gegen Fuego −0,03 [−2,86; +2,80],
  SD 27,6. Vorzeichentest der von 0 verschiedenen Differenzen: 6 von 13 positiv (p 1,00) und 100 von 197 (p 0,89).
  Je Farbe der KI: GNU Go Schwarz −0,34, Weiß +0,44; Fuego Schwarz +0,35, Weiß −0,41.
- **Siege:** GNU Go D 19, A1 18; Fuego D 51, A1 55.
- **Erste Unterschiede:** Einen Gegnerpass gab es in 473 (GNU Go) und 469 (Fuego) Paaren, in allen davon auch einen
  Eintrag „verschieden“. Einen verschiedenen Zug gab es in 455 und 447 Paaren, einen verschiedenen Endstand nur in 13
  und 197, ein verschiedenes Ergebnis in 1 und 24. Erster Gegnerpass im Median bei Zug 246 bzw. 281, erster
  verschiedener Zug bei 253 bzw. 295. An 9 von 8 569 bzw. 6 von 12 915 Passstellen rechnete die KI keine
  Musterwertung.
- **Selbstspiel A1 gegen D:** 360 Partien, A1 176, D 184, kein Gleichstand; Siegrate A1 48,9 % [43,6 %; 54,2 %] (95 %).
- **Kontrolle:** D gegen GNU Go, Seed 241, Partien 1 bis 20: 20 von 20 Zug für Zug und im Endstand gleich mit Arm D aus
  Lauf 1 der netzZugKontext-Messung. Die Erwartung aus dem Nachtrag „Festlegung von Stufe 2“ hat sich an diesen
  20 Partien bestätigt.

### Einordnung (Hypothese, nicht gemessen)

Der Schalter ändert in über 90 % der Paare einen Zug, wie Stufe 1 erwarten ließ. Die Züge fallen aber in eine Phase, in
der der Gegner schon passt; gegen GNU Go ändert das fast nie den Endstand, gegen Fuego oft, aber ohne erkennbare
Richtung. Das Bild gleicht der netzZugKontext-Messung (dort Nachtrag 4). Die Dauer lag mit knapp 1½ Stunden etwas über
der Annahme von rund 1¼ Stunden.

**Folge:** Nach der vorab festgelegten Tabelle kein Vorschlag, den Default zu ändern. Eine weitere Messung zum Schalter
ist nicht geplant; sie bräuchte eine eigene Festlegung und ein eigenes Go.
