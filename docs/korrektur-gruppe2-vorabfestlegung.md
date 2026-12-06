<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur Gruppe 2: Superko-Prüfung und Zugmerkmale nach einem Pass (Vorabfestlegung)

**Stand: 02.12.2026, nach Hazeberrys Durchsicht ergänzt (§2 Punkt 4, §4, §5 Punkt 3), Entscheidungen zu §2 und §3 eingetragen. Status: umgesetzt (§8), Wirkung von `netzZugKontext` auf die Spielstärke offen.** Dieses Doc enthält Vorgaben für Code, Tests und
Workflows. Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung; die Umsetzung braucht ein
eigenes Go und kommt als eigener PR. Es ist kein Messlauf vorgesehen.

Grundlage sind die Befunde 1 und 3 aus Hazeberrys Prüfung von `main` bei `685357d` (Wortlaut in `HANDOFF.md`,
„Prüfbefunde an `main` bei `685357d`“). Gruppe 1 (Befunde 2, 4, 5, 6) ist mit #407 behoben.

## 1. Was vor dieser Festlegung geprüft ist

Die drei Prüfungen in 1.1 bis 1.3 hat Hazeberry durchgeführt (nach #407, an `898422d` und an `Hazeberry/codex`
`d465996`); die Zahlen stehen hier so, wie sie gemeldet wurden. 1.4 hat Claude am Code nachgesehen.

### 1.1 Befund 3 in Chromium bestätigt

Schwarz setzt R5 als Zug 79, Weiß passt als Zug 80. Der echte Chromium-Worker erhält zugleich `gegnerPasste: true`
und `lastMove: 282` (R5). Die Eingabe des Endspiel-Netzes:

| Eingabeebene | Chromium-Worker | Lehrdaten-Exporter |
|---|---|---|
| 11 · Letzter Gegnerzug | R5 | leer |
| 12 · Eigener Zug davor | leer | R5 |
| 13 · Ko-Punkt | leer | leer |

Gleich auf `codex` `d465996` und auf `898422d`, geprüft mit künstlich gesetztem Zugzähler und mit 78 legalen
Vorzügen. **Beide Zugmerkmale weichen ab**, nicht nur Ebene 11.

### 1.2 Befund 1: Ausmaß der Hash-Schwäche

Beide Repos verwenden dieselbe Zobrist-Tabelle. Geprüft wurden alle 722 verwendeten Farb-Punkt-Schlüssel, 260.281
Paare und 62.467.440 Tripel; gleiche Paar-XORs erfassen alle Viererbeziehungen, gleiche Paar- und Tripel-XORs alle
Fünferbeziehungen. **Für jede Länge von eins bis fünf gab es keine Beziehung.** Die Schlüssel haben über XOR den
**Rang 30**, obwohl der Hash 53 Bit umfasst. Die bekannte Folge B16, Q5, E18, M5, N19, S7 hat damit die
kürzestmögliche Länge für eine Kollision mit dem leeren Brett; in Chromium lehnten beide Stände S7 mit „Superko
verboten“ ab.

Ursache (Claude, am Code): Die Schlüssel kommen aus einem xorshift mit vorzeichenbehaftetem Shift
(`s ^= s >> 17`, index.html:186). Alle Schlüssel sind lineare Bilder eines 32-Bit-Zustands; daher der Rang unter 32.

**Folgerung für den Weg (Rechnung von Claude, keine Messung):** Auch eine ideale Tabelle mit vollem Rang 53 hätte
unter 722 Schlüsseln im Mittel rund C(722, 7) / 2⁵³ ≈ 2 Beziehungen der Länge 7 und viele längere. Ein besserer
Generator senkt also nur die Häufigkeit. Ob eine Stellung wirklich schon vorkam, entscheidet allein der Vergleich
der Brettbelegung. Das ist Hazeberrys Vorschlag, und diese Festlegung folgt ihm (§2).

### 1.3 Was an den Engine-Prüfsummen hängt

Hazeberry hat in einer Kopie von `898422d` `shared-go-logic` und `worker-ai` einzeln per Kommentar verändert.
Beide Varianten ergaben dieselben Folgen:

| Tests in diesem Repo | je geänderter Block |
|---|---|
| `arbeitspunkt.js`, `skalierung-bericht.js` | je 1 CLI-Test übersprungen |
| `k3-uebergabe.js`, `k3-diagnose.js` | 2 bzw. 3 CLI-Tests übersprungen |
| `eval-streuung-bericht.js`, `eval-streuung-vielfalt.js` | **8 bzw. 7 Tests fehlgeschlagen** (am Originalstand grün) |

Die sieben übersprungenen Tests erscheinen mit Grund in der CI-Zusammenfassung. Die beiden Eval-Workflows prüfen
über ihre Berichtswerkzeuge die `index.html` des ausgecheckten Stands; `skalierung-bericht.yml` lädt die Engine aus
dem übergebenen Commit; `k3-uebergabe.yml` und `k3-diagnose.yml` nehmen standardmäßig `98aa1ad`, `k3-zug100.yml`
lädt ihn fest. In `Hazeberry/codex` hängen die Q-Messung und die ältere Bughunt-Reproduktion an der SHA-256 der
ganzen `index.html` (dort zu behandeln, nicht hier).

### 1.4 Ergänzungen am Code (Claude)

- **Superko-Prüfstellen** in `index.html`: `getLegalMoves` (Zeile 3082, in Worker und Hauptthread), `placeStone`
  (5738), `findAnyLegalMove` (6460, 6472). Außerhalb: `gtp-ki.js` (`pruefeRegeln`), `ab-harness.js` und
  `gnugo-duell.js` (führen die Geschichte und reichen sie an `getAIMove`), dazu 11 Auswertungsskripte unter `auswertung/`, die Partien
  nachspielen.
- **Der Hash wird nirgends gespeichert**, nur im Speicher geführt (`localStorage` hält nur Netzgewichte und
  Dashboard). Er dient sonst nur als Teil des Cache-Schlüssels der Zählvorschau (`vorschauSchluessel`).
- **Ebene 12 kommt aus dem Gedächtnis des Workers**, nicht aus der Partie: `vorletzt = _enEigen[aiColor].idx`, nur
  wenn `_enEigen[aiColor].mc === mc - 2` (index.html:5192). Hat die Engine den eigenen Vorzug nicht selbst
  gemerkt, bleibt die Ebene leer. Das passt zu 1.1; warum sie dort leer blieb, klärt die Umsetzung (§3.3).
- **Ebene 11 kommt aus `_lastMoveIdx`**, das auch den Lokalitätsterm und `openContactResponse` steuert (Zeilen
  3125 ff., 3985 ff., 4015 ff.).

## 2. Befund 1: Superko entscheidet über die Brettbelegung

**Ziel:** Ein Zug ist wegen positionaler Wiederholung nur verboten, wenn die entstehende Brettbelegung schon einmal
auf dem Brett stand. Der Hash bleibt der schnelle Vorfilter.

**Weg:**

1. Die Geschichte führt neben den Hashes die Bretter: je Hash die Liste der Bretter (361 Byte je Stellung, bei 600
   Zügen rund 220 KB). Eine kleine Struktur mit `has(hash)` (wie bisher), `size` und
   `enthaelt(brett, hash)` (exakter Vergleich nur bei Hash-Treffer).
2. Eine Hilfsfunktion `_wiederholt(geschichte, brett)` ersetzt die Abfrage `historyHashes.has(computeZobrist(…))`
   an allen Prüfstellen aus 1.4. Bekommt sie eine gewöhnliche Menge von Hashes, verhält sie sich wie bisher (nur
   Hash). So bleiben alte Aufrufer und Auswertungsskripte unverändert lauffähig.
3. **Hauptthread:** `state` führt zur `hashListe` die Bretter parallel (auch beim Rückgängigmachen).
   **`gtp-ki.js`, `ab-harness.js`, `gnugo-duell.js`** führen die Bretter ebenso.
4. **Die Geschichte muss unversehrt bis `getLegalMoves` gelangen.** Heute baut der Worker-Einstieg
   (`new Set(d.histHashes)`, index.html:6043) eine reine Hash-Menge, und `_getAIMoveKern` baut daraus noch einmal
   eine (`new Set(histHashes)`, index.html:5270). Beide Stellen würden die Bretter und die Zuordnung mehrerer Bretter
   zum selben Hash verwerfen. Vorgabe:
   - Die Anfrage an den Worker trägt zu `histHashes` die Bretter als ein gepacktes `Uint8Array`, Reihenfolge wie
     `histHashes`. Der Worker-Einstieg baut daraus die Struktur aus Punkt 1.
   - `getAIMove` und `_getAIMoveKern` reichen eine übergebene Struktur unverändert weiter und bauen nur aus einem
     Array oder einer gewöhnlichen Menge eine Hash-Menge (bisheriges Verhalten für alte Aufrufer). Dasselbe gilt für
     jede weitere Stelle zwischen Einstieg und `getLegalMoves`, die die Umsetzung findet.
   - **Kein Transfer des Puffers**, nur Kopie per `postMessage` (strukturierte Kopie): Der Browser schickt beim
     Wechsel vom `data:`- zum `blob:`-Worker dieselbe Anfrage noch einmal (`letzteAnfrage`, index.html:6176, 6303).
     Ein übertragener Puffer wäre dann leer. Die Kopie kostet bei 600 Zügen rund 220 KB je Anfrage.
   Die 11 Auswertungsskripte bleiben bei der Hash-Menge; die Umsetzung listet sie in `HANDOFF.md`.
5. **Die Schlüsseltabelle bleibt unverändert.** Mit dem exakten Vergleich ist sie für die Regel nicht mehr
   maßgeblich; ihr Wechsel würde nur alle Hash-Werte ändern (Zählvorschau-Cache, Diagnosen) ohne Gewinn an
   Richtigkeit.

**Kein Schalter.** Begründung: Die Entscheidungen ändern sich genau dann, wenn ein Hash-Treffer keine echte
Wiederholung ist; dort war das alte Verhalten ein Regelfehler. In allen anderen Stellungen ist die Liste legaler
Züge gleich (Test §4). Ein Schalter mit Standard „aus“ ließe den Regelfehler im Spiel.
**Entschieden (Hazeberry, 02.12.2026): fest an, ohne Schalter.** Bei einem Hash-Treffer entscheidet immer der
Brettvergleich; das behebt einen Regelfehler.

**Engine-Blöcke:** `shared-go-logic` (Hilfsfunktion, `getLegalMoves`) und `worker-ai` (Anfrage) ändern sich, das
Hauptskript ebenfalls. Folgen und Behandlung in §5.

## 3. Befund 3: Zugmerkmale nach einem Pass wie in den Lehrdaten

**Ziel:** Die Ebenen 11 (letzter Gegnerzug) und 12 (eigener Zug davor) des Endspiel-Netzes entsprechen dem
Lehrdaten-Exporter, auch nach einem Pass und auch wenn ein Vorzug nicht von der Engine selbst kam.

**Weg:**

1. Der Aufrufer übergibt beide Merkmale ausdrücklich aus der Partie, in `extra`:
   `zugKontext: {gegnerzug: Punkt oder -1, eigenerVorzug: Punkt oder -1}`. Ein Pass ist -1.
   Hauptthread, `gtp-ki.js`, `ab-harness.js` und `gnugo-duell.js` bestimmen sie aus ihrer Zugfolge.
2. `endspielNetzWurzel` nimmt Ebene 11 und 12 aus `zugKontext`, wenn vorhanden, sonst wie bisher.
3. `lastMove` bleibt, was es ist: der letzte gesetzte Stein. Brettanzeige und Lokalitätsterm sehen weiter R5.
   **Der Lokalitätsterm ist nicht Teil dieser Korrektur** (offene Frage §6), damit nur eine Wirkung auf einmal
   wechselt.

**Schalter `netzZugKontext`**, Standard **1 (an)**: bei 1 gilt `zugKontext`, bei 0 das alte Verhalten, bitgleich
(Test). Begründung: Die Korrektur ändert KI-Züge nach einem Pass ab Zug 81 (Endspiel-Netz aktiv), also tatsächlich
Spielverhalten; mit dem Schalter bleibt der alte Stand für Vergleiche und ältere Messungen reproduzierbar.
**Entschieden (Hazeberry, 02.12.2026): Standard 1, mit Schalter.** Eingeschaltet wird nach bestandenen
Regressionstests (§4); der R5-Test zeigt, dass die Korrektur die Eingabe an die Lehrdaten angleicht. 0 bleibt für
gezielte A/B-Vergleiche verfügbar. Die Wirkung auf die Spielstärke ist offen (§6); dieser Satz kommt bei der
Umsetzung auch in die `DOKU.md`.

**Engine-Blöcke:** `worker-ai` (Netzeingabe, `PARAMS`) und Hauptskript (Anfrage) ändern sich.

## 4. Tests (Vorgaben für die Umsetzung)

Neue Testdatei(en) in `ALLE` und `tests/README.md`; was Chromium braucht, als `browser-*.js`.

**Befund 1**
- B16, Q5, E18, M5, N19, S7 auf leerem Brett, Schwarz beginnt, **S7 ist der sechste Zug und damit von Weiß**:
  S7 ist legal in `getLegalMoves`, in `placeStone`, im Worker (Browser-Test), in `gtp-ki.js` (`play w S7` nach
  `play b B16`, `play w Q5`, `play b E18`, `play w M5`, `play b N19`) und im Harness-Pfad; der Hash ist dabei
  weiter 0 (die Tabelle ist unverändert). Gegenprobe am unveränderten Adapter (Hazeberry): `play b S7` wird schon
  heute angenommen, `play w S7` falsch abgelehnt. Nur der Test mit Weiß weist die Korrektur nach.
- Die Brettgeschichte erreicht `getLegalMoves` in der Suche: Ein Aufruf von `getAIMove` mit Struktur in einer
  Stellung, in der S7 nur wegen der Kollision verboten wäre, führt S7 unter den legalen Kandidaten der Wurzel; mit
  reiner Hash-Menge fehlt S7 (alter Weg).
- Wechsel `data:` → `blob:` im Browser (erzwungener Fehlschlag des `data:`-Workers): Die zweite Anfrage trägt
  dieselben Bretter, und die Antwort behandelt S7 wie ohne Wechsel.
- Eine echte positionale Wiederholung (vorhandener Fall aus `tests/regeln.js` bzw. `gnugo-superko.js`) bleibt
  verboten, an denselben Stellen.
- Bitgleichheit außerhalb von Kollisionen: An Stellungen aus archivierten Partien ist die Liste legaler Züge mit
  Brettgeschichte gleich der mit reiner Hash-Menge.
- Rückgängig im Browser: Nach Undo ist die Brettgeschichte so lang wie die Hash-Liste.

**Befund 3**
- R5-Fall aus 1.1 (Zug 79 R5, Zug 80 Pass): Ebene 11 leer, Ebene 12 R5, Ebene 13 leer, gleich dem
  Lehrdaten-Exporter; im Browser-Worker und im Harness.
- Ein Fall ohne Pass: Ebenen gleich dem Exporter, und bei Vorzügen der Engine gleich dem bisherigen Verhalten.
- Ein Fall mit menschlichem eigenen Vorzug: Ebene 12 gesetzt.
- `netzZugKontext = 0`: Netzeingabe und gewählter Zug bitgleich zum alten Stand (feste Simulationen, fester Seed).

## 5. Folgen für Tests und Workflows mit Engine-Prüfsummen

Die Korrektur ändert die Engine-Blöcke. Damit kein Test still wegfällt oder rot wird:

1. **Historische Sollwerte bleiben**, wie Hazeberry vorschlägt: Die Prüfsummen in den Messwerkzeugen beschreiben den
   gemessenen Stand und werden nicht auf den neuen Stand umgeschrieben.
2. **Die Berichtstests laufen mit der festgelegten Engine-Datei** ihres Messstands statt mit der `index.html` des
   Arbeitsstands: `eval-streuung-bericht.js`, `eval-streuung-vielfalt.js` (heute rot nach Änderung) und die sieben
   übersprungenen CLI-Tests in `arbeitspunkt.js`, `skalierung-bericht.js`, `k3-uebergabe.js`, `k3-diagnose.js`.
   Die Engine-Datei kommt aus Git (`git show <Messcommit>:index.html`); die CI-Jobs bekommen dafür die nötige
   Historie (`fetch-depth: 0` oder gezieltes Holen des Commits). Fehlt das Objekt lokal, überspringt der Test mit
   Grund; mit `REQUIRE_GIT_ENGINE=1` (in CI gesetzt) ist das ein Fehlschlag.
3. **Die Engine jedes Teillaufs wird geprüft, nicht nur die Datei.** Eine festgelegte `index.html` bestätigt nur
   den Stand dieser Datei. Hazeberry hat in gültigen Testdaten beider Eval-Berichtswerkzeuge den `konfig.commit`
   eines Teillaufs ausgetauscht; beide nahmen den gemischten Satz an (am Code: sie hashen nur die per `--html`
   übergebene Datei). Vorgabe: Jeder Teillauf trägt den festgelegten Commit oder denselben belegten Satz an
   Engine-Blockprüfsummen; sonst **KEIN URTEIL** mit Grund. Test: gültiger Satz mit einem Teillauf eines anderen
   Commits ergibt KEIN URTEIL, bei beiden Werkzeugen; der unveränderte gültige Satz bleibt gültig.
4. **Workflows:** Die Eval-Workflows bekommen wie `skalierung-bericht.yml` einen Eingang für den Engine-Commit
   (Standard: der gemessene). `k3-*` bleiben bei `98aa1ad`.
5. **Regressionstests auf dem neuen Stand** sind die aus §4 (R5-Fall, Superko-Folge).
6. **codex:** nicht Teil dieses Repos. Die Hinweise aus 1.3 gehen als Notiz in `HANDOFF.md`.

Diese Umstellung (Punkte 2 bis 4) kommt **vor** den Korrekturen, als eigener Commit im selben PR oder als eigener
PR, und muss am unveränderten Stand grün sein. Danach zeigt die CI für die Korrekturen nur deren Wirkung.

## 6. Offen, nicht Teil dieser Korrektur

- **Lokalitätsterm nach einem Pass:** Er misst den Abstand zum „letzten Gegnerzug“ (`_lastMoveIdx`); nach einem
  Pass ist das der eigene Stein. Ob er dann aus sein soll, ist eine eigene Frage mit eigener Wirkung auf die Züge.
- **Ob die Abweichung der Netzeingabe Stärke gekostet hat:** nicht gemessen. Eine Messung wäre eine eigene
  Vorabfestlegung mit Go (Actions).
- **Wie oft Befund 1 in archivierten Partien einen legalen Zug verboten hätte:** Rechnung auf Archivdaten, nur auf
  Hazeberrys Wort.

## 7. Ablauf

| Schritt | Was | Go |
|---|---|---|
| 1 | Dieses Doc als PR, Hazeberry liest | Merge auf Hazeberrys Wort |
| 2 | Umsetzung §5 (Tests auf festgelegte Engine-Datei), grün am alten Stand | Go für die Umsetzung |
| 3 | Umsetzung §2 und §3 mit den Tests aus §4, PR, grüne CI | dasselbe Go; Merge auf Hazeberrys Wort |
| 4 | `HANDOFF.md`: Befunde 1 und 3 als behoben, mit Commit | im PR von Schritt 3 |

Kein Schritt startet einen Messlauf in Actions.

## 8. Umsetzung (Nachtrag, 02.12.2026)

Umgesetzt nach Hazeberrys Go, in zwei Commits im selben PR. Kein Messlauf.

**§5 zuerst, am unveränderten Engine-Stand grün:**
- `tests/rahmen.js`: `MESSSTAND` (`98aa1ad`, `c756763`, `6b1332d`) und `engineDatei` / `engineOderSkip` holen die
  `index.html` des Messstands aus Git. Ohne das Git-Objekt überspringt der Test mit Grund, mit `REQUIRE_GIT_ENGINE=1`
  (im Node-Job der CI gesetzt, dort `fetch-depth: 0`) ist es ein Fehlschlag.
- Die sieben CLI-Tests in `arbeitspunkt.js`, `skalierung-bericht.js`, `k3-uebergabe.js` und `k3-diagnose.js`
  prüfen an `98aa1ad` und überspringen nicht mehr.
- `eval-streuung-bericht.js` und `eval-streuung-vielfalt.js`: `--commit` (volle SHA) ist Pflicht, jeder Teillauf
  muss ihn in `konfig.commit` tragen, sonst KEIN URTEIL. Die neuen Testfälle (ein Teillauf mit anderem Commit, ein
  Teillauf ohne Commit, kein `--commit`, kurze SHA) sind am alten Werkzeug rot. Den Fall „derselbe belegte Satz an
  Engine-Blockprüfsummen im Teillauf“ gibt es nicht, weil der Harness keine Blockprüfsummen in die Teilläufe
  schreibt; geprüft wird deshalb der Commit. Die Eval-Workflows bekommen den Eingang `commit` (S1 und S2 liefen auf
  verschiedenen Commits, `c756763` und `e8bb351`; Vielfalt mit Standard `6b1332d`) und holen die Engine-Datei per
  `git show`.

**§2, Befund 1:** `Stellungsgeschichte`, `_wiederholt`, `packeBretter` in `shared-go-logic`; `getLegalMoves` fragt
`_wiederholt`; `_getAIMoveKern` reicht eine Struktur unverändert weiter. Hauptthread mit `brettListe` und
`stellungen` (Zug, Rückgängig, Neustart, Notzug, KI im Hauptthread); Worker-Anfrage mit Hashes in Zugfolge und
gepackten Brettern, ohne Transfer. `gtp-ki.js`, `gnugo-duell.js` und `ab-harness.js` führen die Bretter mit, wenn die
geladene `index.html` sie kennt, sonst wie bisher die Hash-Menge (so laufen ältere Stände, etwa `98aa1ad` in
`k3-zug100`, unverändert). Die Suche selbst (MCTS, Rollouts) prüft Superko nicht (`_emptyHashes`); die Geschichte
wirkt an der Wurzel (`_getAIMoveKern`, auch für die Gegnerzüge dort).

**§3, Befund 3:** Parameter `netzZugKontext` (Standard 1). `getAIMove` übernimmt `extra.zugKontext` nur bei 1;
`endspielNetzWurzel` nimmt dann Ebene 11 und 12 daraus. Hauptthread: `passExtra()` trägt `zugKontext()` aus
`sgfMoves` (Pässe sind darin, Rückgängig kürzt mit). `gtp-ki.js`, `gnugo-duell.js` und `ab-harness.js` (auch
Paareröffnung und K3-Präfix) führen den Kontext aus ihrer Zugfolge. Der Harness gab bisher gar kein `extra` an
`getAIMove`; ein `extra` nur mit `zugKontext` ändert nichts anderes, weil die Passregel `gegnerPasste` und das
Orakel `kandidatenOrakel` verlangen.

**Prüfung:**
- `tests/korrektur-gruppe2.js` (10 Fälle) und `tests/browser-korrektur-gruppe2.js` (3 Fälle): an der alten
  `index.html` alle rot außer dem Fall, der das alte Verhalten beschreibt (`netzZugKontext = 0` bitgleich zum Weg ohne
  Kontext).
- Befund 3: Die ganze Netzeingabe (28 Ebenen) ist an echten Stellungen ab Zug 80 gleich der von
  `auswertung/lerner-merkmale.js`, mit und ohne Gegnerpass.
- Harness ohne Kollision: Rohdump eines Referenzlaufs (zwei Partien, acht Züge, fester Seed) bytegleich zum Stand
  vor der Korrektur.
- Engine-Blöcke ändern sich (`shared-go-logic`, `worker-ai`); deshalb §5.

**Nach der Durchsicht von #409 (Hazeberry, zwei Randfälle, beide am PR-Stand reproduziert):**
- *Fehlerbericht verlor die Brettgeschichte.* `reproduktion` (🐞) trug nur `Array.from(state.boardHistory)`, also die
  Hash-Menge; aus dem Bericht nachgestellt war Weiß S7 wieder Superko, obwohl die echte Worker-Anfrage ihn zuließ.
  Jetzt trägt `reproduktion` wie die Anfrage `histHashes` in Zugfolge (`hashListe`, eine Kollision bleibt zwei Einträge)
  und dazu `histBretter` als Text: Format `B1`, das erste Brett ganz (361 Ziffern), danach je Stellung nur die
  geänderten Punkte (`bretterAlsText` / `bretterAusText` in `shared-go-logic`). Ganze Bretter als Zahlen wären bei 600
  Zügen über 200 KB JSON gewesen, gegen den Bericht von rund 8 KB (BR-1). Nachstellen mit
  `Stellungsgeschichte.aus(histHashes, histBretter)`, das den Text direkt nimmt. Test: Browser, legale Züge aus dem
  exportierten Bericht gleich denen aus der Worker-Anfrage, S7 eingeschlossen; im Prozess hin und zurück exakt. Die
  Auswertungsskripte, die `reproduktion` lesen, nutzen `histBretter` noch nicht (wie die elf Skripte oben).
- *GTP ordnete die Zugmerkmale bei frei gewählten Farben falsch zu.* `gtp-ki.js` merkte nur Punkte; nach `play b R5`,
  `play b Q5`, `genmove w` stand Schwarz R5 als eigener Vorzug von Weiß in Ebene 12, nach `play b R5`, `genmove b` der
  eigene Stein R5 als Gegnerzug in Ebene 11. Jetzt merkt der Adapter die letzten zwei Aktionen mit Farbe und liest sie
  relativ zur Farbe von `genmove`: von hinten erst der Gegner, dann die eigene Farbe; eine fehlende Aktion einer Farbe
  zählt wie ein Pass (-1). Bei abwechselnder Folge ist das wie bisher {letzter Zug, Zug davor}. Ergebnis der Fälle:
  `b R5, b Q5, genmove w` → {Q5, -1}; `b R5, genmove b` → {-1, R5} wie mit echtem Weiß-Pass; `b R5, w Q5, genmove b`
  → {Q5, R5}. Test über `GTP_KI_DIAG=1` (Ausgabe des übergebenen Kontexts auf stderr, nur für Tests); Gegenprobe am
  Adapter vor der Korrektur ergab {Q5, R5} und {R5, -1}. Hauptthread, Harness und `gnugo-duell.js` spielen streng
  abwechselnd und sind nicht betroffen.

**Archivrechnung zu Befund 1 (Nachtrag, Hazeberry, 02.12.2026; Daten, Skripte und Berichte als ZIP in #410):**
Nachgespielt wurden archivierte Zugfolgen mit der `index.html` von `3697b2a`; je Stellung wurden die legalen Steinzüge
mit Stellungsgeschichte und mit reiner Hash-Menge verglichen. Keine Suchpartien.

| Archiv | Stellungen | betroffene Stellungen | unabhängige Einheit | betroffen | 95 %-Intervall je Einheit (Clopper-Pearson) |
|---|---|---|---|---|---|
| K3-Präfixe, Züge 1–100, 1.230 Partien | 123.000 | 0 | 123 Seedblöcke | 0 | [0 %; 3,0 %] |
| Endspiel-Muster-Prüfarchiv, 230 von 240 Partien | 54.604 | 2 | 230 Partien | 2 | [0,11 %; 3,1 %] |

Die Stellungszahlen sind direkt gezählt und nur beschreibend. Ein Intervall je Stellung wäre nicht begründet:
Aufeinanderfolgende Stellungen einer Partie unterscheiden sich um einen Stein, teilen die ganze Vorgeschichte, und ob
ein Hash-Treffer ohne Wiederholung entsteht, hängt an genau dieser Geschichte. Sie sind keine unabhängigen
Beobachtungen. Intervalle stehen deshalb nur auf der Ebene, für die Unabhängigkeit angenommen wird: im
Endspiel-Archiv die Partie (eigener Seed je Partie), bei K3 der Seedblock wie in `docs/k3-zug100.md` (die zehn Partien
eines Blocks teilen den Seed; je Präfix gerechnet wäre die Obergrenze 0,30 %, gilt aber nur, wenn die Präfixe eines
Blocks unabhängig sind). Auch die Unabhängigkeit der Partien ist eine Annahme, keine geprüfte Eigenschaft. Die zehn
ausgeschlossenen Partien fehlen im Nenner; ob sie Kollisionen enthalten hätten, ist unbekannt.

Die zwei Treffer: Weiß O9 in Partie 6 bei Zug 145 (gespielt: K19) und Weiß J11 in Partie 98 bei Zug 197 (gespielt: L9).
Eine unabhängige Brettrekonstruktion in Python bestätigt je denselben Hash bei verschiedener Belegung. Zehn Partien sind
ausgeschlossen, weil sie eine echte positionale Wiederholung enthalten (alle auf A14, Zug 179 bis 187; ebenfalls
unabhängig bestätigt); sie fallen ganz heraus, auch mit ihren Zügen davor. Die Rechnung zeigt, wie oft sich die Liste
legaler Züge in diesen Daten geändert hätte; ob die Suche einen der beiden Züge gewählt hätte, ist offen. Die
Kontrolle B16 … S7 wird in beiden Läufen gefunden. Die Intervalle hat Claude aus den gemeldeten Zahlen gerechnet (zuerst je Stellung, das war ohne Begründung der Unabhängigkeit falsch; Hinweis von Hazeberry, korrigiert);
die Skripte sind gelesen, nicht erneut ausgeführt. Dass alle zehn Wiederholungen auf A14 liegen, deutet darauf hin,
dass der Erzeuger dieser Partien nur einfaches Ko kennt (Hypothese, nicht geprüft).

**Archiv zu #410 (Nachtrag, 06.12.2026, Go von Hazeberry).** Das ZIP liegt seit dem Merge von #410 (03.12.2026,
`124a428`) unter
[`docs/daten/superko-archivpruefung/Superko-Archivpruefung.zip`](daten/superko-archivpruefung/Superko-Archivpruefung.zip),
701.072 Bytes, SHA-256 `db5042abed612f9a3de6fe281c8df9e0d347079bbd4019051f704d78ee669cbc` (wie in der Beschreibung von
#410). Inhalt: `README.md` mit Anleitung, `SHA256SUMS` mit zehn Einträgen, die beiden Eingabearchive, die beiden
JSON-Berichte, `quelle/index.html` und `quelle/LICENSE` sowie die beiden Node-Skripte und die Python-Gegenprobe.
Am 06.12.2026 lokal und nur lesend geprüft: Der SHA-256 der Datei in `main` stimmt, alle zehn internen Prüfsummen
stimmen, `quelle/index.html` und `quelle/LICENSE` sind bytegleich mit `3697b2a`, die beiden Eingabearchive sind
entpackt inhaltsgleich mit `docs/daten/k3-zug100/praefixe.jsonl.gz` und `docs/daten/muster-endspiel-pruef.jsonl.gz`
an `3697b2a`. Die Anleitung nennt Python 3 und lässt die genaue Python-Version sowie die Node.js-Version offen.
Am 06.12.2026 hat Hazeberry beide Auswertungsskripte und die Python-Gegenprobe aus dem entpackten ZIP ausgeführt
(Node.js v24.22.3, Python 3.12.14): Beide neu erzeugten Berichte sind bytegleich mit den archivierten; die Gegenprobe
bestätigte beide Treffer (gleicher Hash, verschiedene Belegung) und die zehn echten Wiederholungen. Ob einer der beiden
zusätzlich erlaubten Züge Zugwahl oder Partieausgang verändert hätte, bleibt offen.

**Geltungsbereich und CI-Nachweis:** Die elf in `HANDOFF.md` aufgeführten Auswertungsskripte spielen Partien für
vergleichbare Ergebnisse weiterhin ausschließlich mit der Hash-Menge nach. Die Korrektur aus Befund 1 greift dort
daher nicht. Die Archivrechnung oben beziffert die Abweichung im geprüften Bestand. In beiden betroffenen
Endspielstellungen wurde ein anderer Zug gespielt.

Im CI-Lauf zu #410 waren die Testjobs für Node, GNU Go und Browser erfolgreich. Die Browser-Regressionstests zu
Befund 1 liefen im Hauptthread und im Worker. Die Archivzahlen stammen aus der separaten Archivrechnung zu #410.
[CI-Lauf zu #410](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/47185100108)

**Abweichung von §4:** Der R5-Fall ist im Prozess (ganze Netzeingabe gegen den Exporter) und im Browser (Kontext in
`passExtra` und in der Worker-Anfrage) geprüft, nicht als eigener Harness-Test; der Harness-Weg ist dieselbe
Engine-Funktion mit einem `zugKontext` aus seiner Zugfolge. Die Prüfung „S7 im Harness-Pfad“ läuft über
`getLegalMoves` und `getAIMove` mit Stellungsgeschichte, nicht über eine Harness-Partie, weil sich S7 in einer
gespielten Partie nicht erzwingen lässt.
