<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur B-2: Vorabfestlegung

**Stand: 22.12.2026. Status: umgesetzt (§7, #559), Abnahme gültig, CI grün.** Befund B-2 aus `docs/bughunt-20261219.md`.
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
- **F3** (ergänzt nach Review von Hazeberry): Beim Neuaufbau sind die **Bretter 30 und 31 vertauscht**. Größe, Zugzahl, Länge
  der Listen und der zurückgenommene Zug bleiben richtig; nur die Stellungen nach Zug 30 und 31 erkennt Superko nicht mehr,
  weil unter ihrem Hash das jeweils andere Brett liegt.

| | heute | F1 | F2 | F3 |
|---|---|---|---|---|
| Test Z. 133 heute (`boardHistory`) | grün | **grün** | **grün** | **grün** |
| `browser-ui.js` gesamt, heute | 65/65 | **65/65** | **65/65** | **65/65** |
| Test Z. 133 neu, erster Entwurf (Stellungen nach Zug 1 und 59) | grün, 10 Prüfungen | rot: Größe 61 statt 60 | rot: Größe 1 statt 60 | **grün** |
| Test Z. 133 neu, Entwurf nach Review (§4, alle 60 Stellungen) | grün, 9 Prüfungen | rot: Größe 61 statt 60 | rot: Größe 1 statt 60 | rot: unbekannt `[30,31]` |
| `browser-korrektur-gruppe2.js` | grün | rot (1 von 4) | rot (1 von 4) | **grün** |
| `browser-undo-aufgabe.js` | grün | rot (6 von 9) | grün | **grün** |
| `browser-undo-farbwechsel.js`, `browser-passregel.js` | grün | grün | grün | **grün** |

F3 wurde an `main` `bbf3732c` gebaut wie F1 und F2.

**Lesart:** Die Lücke ist belegt: Test Z. 133 und ganz `browser-ui.js` sind für alle drei Fehler blind. Für F1 und F2 war es die
CI als Ganzes nicht: `browser-korrektur-gruppe2.js` („Rückgängig hält Brett- und Hash-Liste gleich lang“, mit S7-Superko) fällt
bei beiden durch. **Für F3 war es die ganze Suite:** Keine der geprüften Browser-Suiten bemerkt vertauschte Zwischenstellungen.
Der erste Entwurf des neuen Tests hätte F3 ebenfalls übersehen, weil er nur die Stellungen nach Zug 1 und 59 prüfte. Deshalb
prüft der Test nach dem Review jede der 60 Stellungen einzeln (§4).

## 4. Umsetzung

**`index.html`, Hauptskript:** die vier Stellen aus §2 entfernen. Z. 5955 behält `state.currentHash = newHash;` und
`state.hashListe.push(newHash);`, nur `state.boardHistory.add(newHash);` fällt weg.

**`tests/browser-ui.js` Z. 133** prüft nach 60 Zügen und einem Undo an `state.stellungen` (so im Entwurf der Gegenprobe):

- `moveCount` 59;
- `state.stellungen.size` 60 (leeres Brett und 59 Stellungen);
- **jede** der 60 Stellungen, vom leeren Brett bis nach Zug 59, ist bekannt, per `enthaelt` (Brettvergleich, nicht nur Hash).
  Die Bretter werden während der Züge unabhängig gesichert (`cloneBoard` nach jedem Zug), nicht aus `state.brettListe`
  gelesen; der Test meldet die Nummern der unbekannten Stellungen;
- die zurückgenommene Stellung nach Zug 60 ist nicht mehr bekannt;
- `brettListe` und `hashListe` sind gleich lang, je 60;
- der zurückgenommene Zug ist wieder erlaubt (`placeStone` gelingt, kein falsches Superko).

**`tests/browser-ui.js` Z. 739 und 804:** eine gemeinsame Hilfsfunktion im Seitenkontext, die für eine eigene Stellung die ganze
Geschichte stimmig setzt: `board`, `currentHash`, `hashListe`, `brettListe` und `stellungen` (über `Stellungsgeschichte.aus`).

**`tests/browser-passregel.js` Z. 83:** `getLegalMoves(…, state.stellungen, …)` statt `state.boardHistory`.

**Kontrolle:** Nach der Umsetzung findet `git grep -n boardHistory -- '*.js' '*.html' ':!vergleich/pwa-index.html'` nichts mehr,
auch nicht in den Tests. Die Suche ist auf versionierte `.js`- und `.html`-Dateien beschränkt und nimmt die eingefrorene
Vergleichskopie aus; Dokumente wie dieses nennen den Namen weiter (Hinweis aus dem Review: `grep -rn` fand auch sie). `tests/README.md` bekommt bei `browser-ui.js` den Hinweis auf B-2.

## 5. Abnahme

- **Gegenprobe wie §3** an F1, F2 und F3, mit dem umgesetzten Test: Z. 133 rot an allen dreien, grün am neuen Stand.
- **Prüfsummen:** `shared-go-logic`, `worker-ai` und `policy-net` gleich vor und nach der Änderung.
- **Lokal:** die Browser-Suiten aus §3 und `browser-ui.js` grün am neuen Stand; volle Node-Gruppe vor dem Push.
- **CI** grün in allen vier Jobs.
- Gültig oder ungültig: Ist eine Gegenprobe nicht rot, eine Prüfsumme anders oder findet die Suche aus §4 noch `boardHistory`, ist die
  Abnahme ungültig. Dann gibt es keinen Merge, sondern einen Bericht mit dem Grund.

## 6. Nicht Teil dieser Korrektur

- B-3 (Favicon), A-4 (`PEBBLE_KICK.md`).
- `vergleich/pwa-index.html` bleibt, wie es ist.
- Weitere Tests, die eigene Stellungen ohne stimmige Geschichte setzen, über die drei Stellen hinaus. Gesucht wurde nur nach
  `boardHistory`; eine breitere Durchsicht wäre ein eigener Punkt.

## 7. Nachtrag: Umsetzung (22.12.2026)

Go von Hazeberry am 22.12.2026: „Merge #558 und Go für die Umsetzung von B-2“. Umgesetzt auf `claude/korrektur-b2-umsetzung`.

**`index.html`:** die vier Stellen aus §2 entfernt. Prüfsummen vor und nach der Änderung gleich:

| Block | SHA-256 |
|---|---|
| `shared-go-logic` | `0cd18dcc66baa0f1277316c91ab470333acc4db19428040c356c14da11265008` |
| `worker-ai` | `59f8d0d57ca167cedb2493543d9dc7b614a0653a1f575463dd9eb10594c27a3c` |
| `policy-net` | `f15990ca772299bf075781353b60e8a6bd098fc5c6da4db3b6c3ade98cae8a5e` |

**Tests:** „Undo nach 60 Zügen“ wie §4, alle 60 Stellungen einzeln. Die gemeinsame Hilfsfunktion heißt `testStellungSetzen(b)`;
`seite()` legt sie nach dem Laden in jeder Testseite an. Die Tests Z. 739 und 804 (jetzt Z. 748 und 813) rufen sie.
`browser-passregel.js` übergibt `state.stellungen`.

**Suche aus §4:** `git grep -n boardHistory -- '*.js' '*.html' ':!vergleich/pwa-index.html'` findet 0 Stellen (vorher 8).

**Gegenprobe**, F1 bis F3 neu gebaut auf dem umgesetzten Stand, je eine Zeile in `undo` wie in §3:

| | neuer Stand | F1 | F2 | F3 |
|---|---|---|---|---|
| „Undo nach 60 Zügen“ | grün, 9 Prüfungen | rot: Größe 61 statt 60 | rot: Größe 1 statt 60 | rot: unbekannt `[30,31]` |

**Lokal am neuen Stand:** alle zehn Browser-Suiten grün (`browser-ui.js` 65/65, `browser-passregel.js` 3/3,
`browser-korrektur-gruppe2.js` 4/4, `browser-undo-aufgabe.js` 9/9, `browser-undo-farbwechsel.js` 4/4, `browser-nan.js` 3/3,
`browser-zaehlvorschau.js` 7/7, `browser-diagonalauge.js` 7/7, `browser-zeiten.js` 3/3, `browser-resign-komi.js` 2/2).

**Abschluss (22.12.2026): Abnahme gültig.** Volle Node-Gruppe vor dem Push auf `8371a67`: alle 101 Testdateien bestanden, nichts
übersprungen. CI-Lauf 51055877042 auf dem PR-Kopf `cfbd71c8`: alle vier Jobs grün. Im Browser-Job bestand „Undo nach 60 Zügen“
mit 9 Prüfungen, vorher waren es 5. Gemergt mit #559 (`37113333`).
