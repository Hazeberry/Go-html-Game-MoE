<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Fehlerberichte mit Brettgeschichte nachspielen (Vorabfestlegung und Umsetzung)

**Stand: 02.12.2026. Status: umgesetzt (§4).** Go von Hazeberry am 02.12.2026 („Go für den Nachspieltest mit
Brettgeschichte“). Festlegung und Umsetzung in einem PR. Nur Testcode, das Spiel bleibt unverändert. Kein Messlauf.

## 1. Anlass

Seit #409 trägt `reproduktion` im Fehlerbericht (🐞) `histHashes` in Zugfolge und `histBretter` als Text
(`docs/korrektur-gruppe2-vorabfestlegung.md` §8). Der vorhandene Nachspielweg in `tests/browser-ui.js` (`brRuf`, Tests
T-BR1 und T-BR3) baute aber weiter `new Set(snap.histHashes)` und verlor die Bretter. Ein Bericht aus einer Stellung mit
Hash-Kollision (Befund 1) wäre dort wieder mit dem alten Superko-Fehler nachgestellt worden. Weitere Leser im Repo:
`auswertung/arbeitspunkt.js` liest nur `reproduktion.params`, `tests/pwa.js` und
`docs/daten/skalierung-heute/referenz-20261125/auszug-bauen.js` lesen keine Geschichte; sie bleiben unverändert.

## 2. Weg

`brGeschichte(snap)` in `brInit`: mit `histBretter` `Stellungsgeschichte.aus(histHashes, histBretter)`, ohne das Feld
(Bericht von vor #409) wie bisher `new Set(histHashes)`. `brRuf` nutzt sie. T-BR1 bis T-BR4 bleiben inhaltlich gleich;
ihre Stellung hat keine Kollision, ihr Ergebnis ändert sich nicht.

## 3. Test T-BR5 (`tests/browser-ui.js`)

Über den echten Weg: B16, Q5, E18, M5, N19 von Hand, dann KI Weiß auf Schwer mit `workerDead` (Schnappschuss im
Hauptthread), `buildBugReport()`, `JSON.parse`, dann:
- `brGeschichte` baut aus dem Bericht eine Stellungsgeschichte; die legalen Züge daraus sind gleich denen aus der echten
  Geschichte des Spiels vor dem KI-Zug, S7 eingeschlossen.
- `brRuf` aus dem Bericht liefert denselben Zug wie ein Aufruf mit der echten Geschichte (gleicher Zufall). In dieser
  Stellung wählt die Suche S7 nicht, der Zug ist auch auf dem alten Weg derselbe; das ist Kontrolle, kein Nachweis.
  Den Unterschied zeigen die Zuglisten.
- Derselbe Bericht ohne `histBretter` ergibt eine Hash-Menge; dort fehlt S7 (alter Weg), und die Nachstellung läuft durch.
- Die Geschichte, die `brRuf` tatsächlich an `getAIMove` übergibt, wird abgegriffen (`getAIMove` für die Dauer der zwei
  Aufrufe umhüllt): Mit ihr ist die Zugliste gleich der echten, S7 eingeschlossen; beim alten Bericht fehlt S7 auch dort.

## 4. Umsetzung (Nachtrag, 02.12.2026)

Wie §2 und §3. Gegenproben: Liefert `brGeschichte` immer die Hash-Menge, ist T-BR5 rot. Ruft `brRuf` selbst wieder
`new Set(histHashes)` auf, war T-BR5 in der ersten Fassung trotzdem grün (Hazeberrys Gegenprobe in Chromium: alle neun
Prüfungen bestanden), weil die Liste nur an `brGeschichte` geprüft wurde und die Suche in beiden Fällen denselben Zug
wählt. Seit der Prüfung der an `getAIMove` übergebenen Geschichte ist T-BR5 dabei rot. Lokal grün:
`tests/browser-ui.js` (64 Fälle) und die Browser-Gruppe.
