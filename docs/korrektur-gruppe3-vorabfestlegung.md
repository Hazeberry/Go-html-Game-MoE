<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur Gruppe 3: „Rückgängig“ auf Leicht und Mittel, strenge GTP-Koordinaten (Vorabfestlegung und Umsetzung)

**Stand: 02.12.2026. Status: umgesetzt (§5).** Hazeberry hat am 02.12.2026 „Go für Gruppe 3, Q04 streng ablehnen“
gegeben; Festlegung und Umsetzung kommen deshalb, wie bei Gruppe 1, in einem PR. Hazeberry liest dieses Doc vor dem
Merge. Es ist kein Messlauf vorgesehen.

Grundlage sind zwei Befunde aus Hazeberrys Nachprüfung von `main` bei `3697b2a` (nach #409), beide als P2 gemeldet.

## 1. Befunde

**Befund 5, Rest (Leicht und Mittel).** Wechselt man die KI-Farbe, während die KI auf Leicht oder Mittel rechnet, bleibt
„Rückgängig“ gesperrt. In Chromium bestätigt (Hazeberry): Die Rechnung ist beendet, der Mensch ist am Zug, ein
Undo-Eintrag ist da. Auf Schwer wird der Knopf freigegeben (Gruppe 1, #407). Ursache: Leicht und Mittel rechnen in
einem 50-ms-Timer; ist die KI beim Ablauf nicht mehr am Zug, kehrt er vor `applyAIResult` zurück
(`state.aiThinking = false; updateAIStatus(); return;`), ohne `updateUndoButton()`. Die beiden anderen Stellen dieser
Art (Worker-Antwort ohne aktive KI, Hauptthread-Fallback) rufen es auf.

**Korrektur einer früheren Aussage:** Befund 5 war mit #407 als behoben gemeldet. Das traf nur für Schwer zu. Der
Regressionstest rief `applyAIResult()` direkt auf und erreichte den Weg von Leicht und Mittel nicht.

**Befund 7 (GTP, neu): gebrochene Zeilennummern.** `set_free_handicap D4 Q4.5` meldet Erfolg; danach listet
`list_stones black` nur D4, der Adapter zählt aber zwei Vorgabesteine. `vonGtp` las die Zeile mit `+t.slice(1)` und
prüfte nur 1 ≤ r ≤ 19. Q4.5 ergibt einen gebrochenen Index, den ein `Uint8Array` beim Schreiben still übergeht. Claude
hat dazu nachgestellt: `play b Q4.5` lehnte mit einer internen Meldung ab (`NEIGHBORS[nearIdx] is not iterable`),
`play b Q04` wurde als Q4 angenommen; nach derselben Logik auch `Q4e0` oder `Q0x4`.

## 2. Befund 5: „Rückgängig“ im Timer von Leicht und Mittel

**Weg:** Im frühen Rücksprung des Timers `updateUndoButton()` ergänzen. **Kein Schalter:** Bedienfehler, die
Engine-Blöcke (`shared-go-logic`, `worker-ai`, `policy-net`) bleiben unverändert (Test vor und nach der Änderung über
die Prüfsummen der Blöcke).

**Test** (`tests/browser-undo-farbwechsel.js`): Je für Leicht und Mittel über den echten Weg, nicht über einen
direkten Aufruf von `applyAIResult`: Mensch Schwarz setzt D4, `triggerAIMove`, Klick auf die KI-Farbe Schwarz, nach
Ablauf des Timers ist `aiThinking` aus, „Rückgängig“ frei, der Undo-Eintrag da und kein Stein gesetzt. Am Stand vor
der Korrektur rot. Der Kopf der Testdatei sagt, dass die beiden alten Fälle nur den Weg von Schwer prüfen.

## 3. Befund 7: Koordinaten streng nach GTP

**Weg:** `vonGtp` in `gtp-ki.js` nimmt nur `pass` oder einen Buchstaben A–T ohne I und eine Zeile 1–19 ohne führende
Null an (`^[A-HJ-T]([1-9]|1[0-9])$`, Groß- und Kleinschreibung egal). Alles andere ist „Koordinate unlesbar“, der
Zustand bleibt unverändert. **Entschieden (Hazeberry, 02.12.2026): `Q04` wird abgelehnt.** GNU Go und Fuego senden
keine führenden Nullen. `gnugo-duell.js` hat ein eigenes `vonGtp`, liest damit aber nur Antworten von GNU Go und Fuego
und bleibt unverändert.

**Tests** (`tests/korrektur-gruppe1.js`, dort stehen die GTP-Fälle zu Befund 6):
- `set_free_handicap D4 Q4.5` wird abgelehnt, es steht kein Stein, und `genmove` gibt der Engine 0 Vorgabesteine
  (über `GTP_KI_DIAG=1`, das jetzt auch die Zahl der Vorgabesteine ausgibt).
- `play b` mit `Q4.5`, `Q04`, `Q4e0`, `Q0x4`, `Q0`, `Q20`, `I5`, `Q`, `4Q` und `Q 4` wird abgelehnt, kein Stein.
- Kontrolle: `q4`, `T19`, `A1`, `J10` und `pass` werden angenommen.

## 4. Nicht Teil dieser Korrektur

Die Messung von `netzZugKontext`, die Lokalität nach einem Pass, K3 A gegen B ab Zug 100 und das Nachspielen von
Fehlerberichten mit Brettgeschichte (`tests/browser-ui.js`, `brRuf`) bleiben offen, jeweils mit eigener
Vorabfestlegung und Go.

## 5. Umsetzung (Nachtrag, 02.12.2026)

- `index.html`, Hauptskript: `updateUndoButton()` im frühen Rücksprung des Timers von Leicht und Mittel. Prüfsummen
  der Engine-Blöcke vor und nach der Änderung gleich (`shared-go-logic 0cd18dcc…`, `worker-ai a154b4b0…`,
  `policy-net 14cb39a1…`).
- `gtp-ki.js`: strenges `vonGtp`; `GTP_KI_DIAG=1` gibt zusätzlich `vorgabe N` aus.
- Gegenproben: Die beiden neuen Browser-Fälle sind an `3697b2a` rot („Rückgängig ist wieder frei: erwartet false,
  bekommen true“), am neuen Stand grün. Am alten Adapter meldet `set_free_handicap D4 Q4.5` Erfolg (von Hand
  nachgestellt), der neue GTP-Test wäre dort rot.
- Lokal grün: Node-Gruppe, Browser-Gruppe, GNU-Go-Gruppe (`node tests/run.js` mit den Schaltern der CI-Jobs).
