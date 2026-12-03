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
