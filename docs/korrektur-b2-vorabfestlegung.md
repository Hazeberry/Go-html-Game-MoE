<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur B-2: Vorabfestlegung

**Stand: 22.12.2026. Status: Vorabfestlegung mit Gegenprobe, nicht umgesetzt.** Befund B-2 aus `docs/bughunt-20261219.md`.
Die Prüflücke in den Tests hat Hazeberry am 22.12.2026 aufgezeigt; Empfehlung von Hazeberry: B-2 vorziehen, den alten Zustand
entfernen, die Tests auf die tatsächlich verwendete Stellungsgeschichte umstellen und mit einer absichtlich fehlerhaften
Wiederherstellung gegenprüfen. Go am 22.12.2026: „Go für die Vorabfestlegung zu B-2 und die Gegenprobe“.

Dieses Doc gibt die Umsetzung vor. Hazeberry liest es vor dem Merge. Die Umsetzung folgt in einem eigenen PR nach eigenem Go.
Zeilenangaben beziehen sich auf `main` `bbf3732c`.

## 1. Grundsatz: Nur das Hauptskript ändert sich, die Engine bleibt byteidentisch

`state.boardHistory` steht nur im Hauptskript (`<script>` ab Z. 5840). Die Blöcke `shared-go-logic`, `worker-ai` und
`policy-net` bleiben byteidentisch; ihre Prüfsummen werden in der Umsetzung vor und nach der Änderung verglichen. Kein Schalter,
kein Messlauf, kein Engine-Vergleich: Der Zustand wird von nichts gelesen, was die Zugwahl oder die Regeln betrifft (§2).

## 2. Befund

`state.boardHistory` ist eine Menge von Zobrist-Hashes. Geschrieben wird sie an vier Stellen:

| Stelle | Code |
|---|---|
| Z. 5846, Anfangszustand | `boardHistory: new Set([computeZobrist(createBoard())]),` |
| Z. 5918, `undo` | `state.boardHistory = new Set(state.hashListe);` |
| Z. 5955, `placeStone` | `state.boardHistory.add(newHash);` |
| Z. 6012, `resetGame` | `boardHistory: new Set([eh]),` |

**Im Spiel liest sie niemand.** Superko prüft `state.stellungen` (`_wiederholt`, Z. 5952, 6701, 6713), die KI bekommt
`state.stellungen` (Z. 6323, 6618). `undo` baut `state.stellungen` aus `hashListe` und `brettListe` neu (Z. 5919). Geprüft mit
`grep -rn boardHistory` über alle `.js`- und `.html`-Dateien: Außer den vier Stellen oben gibt es Treffer nur in Tests und in
`vergleich/pwa-index.html`, einer eingefrorenen Vergleichskopie, die die Korrektur nicht berührt.

**Aber Tests lesen sie** (Hinweis von Hazeberry):

- `tests/browser-ui.js` Z. 133, „Undo nach 60 Zügen: die Superko-Prüfung kennt alle Stellungen“: prüft Größe und Inhalt von
  `state.boardHistory`, nicht von `state.stellungen`.
- `tests/browser-ui.js` Z. 739 und Z. 804: setzen für eine eigene Stellung `boardHistory` und `hashListe` neu, aber nicht
  `brettListe` und `stellungen`. Die echte Geschichte zeigt danach weiter das leere Brett. Bei Z. 739 ist die KI eine Attrappe,
  Z. 804 prüft nur das Zeichnen; falsch läuft dort wohl nichts, der Zustand ist aber in sich widersprüchlich.
- `tests/browser-passregel.js` Z. 83: übergibt `state.boardHistory` an `getLegalMoves`. Das geht, weil `_wiederholt` bei einer
  reinen Hash-Menge nur `has` nutzt; geprüft wird aber gegen die veraltete Menge.

**Berichtigung des Bug-Hunt-Docs:** Dort steht zu B-2 „Ohne Wirkung“. Das gilt für das Spiel, nicht für die Tests.

## 3. Gegenprobe (lokal, am 22.12.2026)

Zwei absichtlich fehlerhafte Kopien von `index.html` (`main` `bbf3732c`), je eine Zeile in `undo` geändert:

- **F1:** `state.stellungen` wird nach Undo **nicht neu aufgebaut**. Die zurückgenommene Stellung bleibt bekannt; spielt man den
  zurückgenommenen Zug erneut, wäre er fälschlich Superko.
- **F2:** `state.stellungen` wird nur aus dem **leeren Brett** aufgebaut. Alle früheren Stellungen sind vergessen; Superko greift
  nicht mehr.

| | heute | F1 | F2 |
|---|---|---|---|
| Test Z. 133 heute (`boardHistory`) | grün | **grün** | **grün** |
| `browser-ui.js` gesamt, heute | 65/65 | **65/65** | **65/65** |
| Test Z. 133 neu (§4, Entwurf) | grün, 10 Prüfungen | rot: Größe 61 statt 60 | rot: Größe 1 statt 60 |
| `browser-korrektur-gruppe2.js` | grün | rot (1 von 4) | rot (1 von 4) |
| `browser-undo-aufgabe.js` | grün | rot (6 von 9) | grün |
| `browser-undo-farbwechsel.js`, `browser-passregel.js` | grün | grün | grün |

**Lesart:** Die Lücke ist belegt: Test Z. 133 und ganz `browser-ui.js` sind für beide Fehler blind. **Die CI als Ganzes war es
nicht:** `browser-korrektur-gruppe2.js` („Rückgängig hält Brett- und Hash-Liste gleich lang“, mit S7-Superko) fällt bei beiden
durch. Die Lücke ist also eine im Test, der genau das zu prüfen behauptet, nicht eine der ganzen Suite. Der neue Test Z. 133
schließt sie dort, wo sie steht.

## 4. Umsetzung

**`index.html`, Hauptskript:** die vier Stellen aus §2 entfernen. Z. 5955 behält `state.currentHash = newHash;` und
`state.hashListe.push(newHash);`, nur `state.boardHistory.add(newHash);` fällt weg.

**`tests/browser-ui.js` Z. 133** prüft nach 60 Zügen und einem Undo an `state.stellungen` (so im Entwurf der Gegenprobe):

- `moveCount` 59;
- `state.stellungen.size` 60 (leeres Brett und 59 Stellungen);
- die Stellung nach Zug 1 und die nach Zug 59 sind bekannt, per `enthaelt` (Brettvergleich, nicht nur Hash);
- die zurückgenommene Stellung nach Zug 60 ist nicht mehr bekannt;
- `brettListe` und `hashListe` sind gleich lang, je 60;
- der zurückgenommene Zug ist wieder erlaubt (`placeStone` gelingt, kein falsches Superko).

**`tests/browser-ui.js` Z. 739 und 804:** eine gemeinsame Hilfsfunktion im Seitenkontext, die für eine eigene Stellung die ganze
Geschichte stimmig setzt: `board`, `currentHash`, `hashListe`, `brettListe` und `stellungen` (über `Stellungsgeschichte.aus`).

**`tests/browser-passregel.js` Z. 83:** `getLegalMoves(…, state.stellungen, …)` statt `state.boardHistory`.

**Kontrolle:** Nach der Umsetzung darf `grep -rn boardHistory` außer in `vergleich/pwa-index.html` nichts mehr finden, auch
nicht in den Tests. `tests/README.md` bekommt bei `browser-ui.js` den Hinweis auf B-2.

## 5. Abnahme

- **Gegenprobe wie §3** an F1 und F2, mit dem umgesetzten Test: Z. 133 rot an beiden, grün am neuen Stand.
- **Prüfsummen:** `shared-go-logic`, `worker-ai` und `policy-net` gleich vor und nach der Änderung.
- **Lokal:** die Browser-Suiten aus §3 und `browser-ui.js` grün am neuen Stand; volle Node-Gruppe vor dem Push.
- **CI** grün in allen vier Jobs.
- Gültig oder ungültig: Ist eine Gegenprobe nicht rot, eine Prüfsumme anders oder findet `grep` noch `boardHistory`, ist die
  Abnahme ungültig. Dann gibt es keinen Merge, sondern einen Bericht mit dem Grund.

## 6. Nicht Teil dieser Korrektur

- B-3 (Favicon), A-4 (`PEBBLE_KICK.md`).
- `vergleich/pwa-index.html` bleibt, wie es ist.
- Weitere Tests, die eigene Stellungen ohne stimmige Geschichte setzen, über die drei Stellen hinaus. Gesucht wurde nur nach
  `boardHistory`; eine breitere Durchsicht wäre ein eigener Punkt.
