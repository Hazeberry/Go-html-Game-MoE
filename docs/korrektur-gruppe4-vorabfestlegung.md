<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur Gruppe 4: Aufgabeserie, Vorschau-Stein, `nachrichtMs` (Vorabfestlegung und Umsetzung)

**Stand: 29.12.2026. Status: umgesetzt.** Befunde Nr. 3, 4 und 8 vom 25.12.2026 (`HANDOFF.md` §4). Go von Hazeberry am 29.12.2026 für die Liste der offenen Punkte, ohne Vorlage und ohne auf ein Review zu warten. Festlegung und
Umsetzung kommen deshalb in einem PR. Drei getrennte Korrekturen, jede für sich rücknehmbar. Kein Messlauf.

**Gemeinsam gilt:** Geändert ist nur das Hauptskript der `index.html`. Die Blöcke `shared-go-logic`, `worker-ai` und `policy-net` bleiben unverändert, die Messwerkzeuge rufen keine der geänderten Stellen auf. Deshalb kein Schalter,
wie bei `docs/undo-aufgabeserie-vorabfestlegung.md` §3.

## 1. Nr. 3: Die Aufgabeserie zählt Rechnungen statt Züge

**Befund.** Die KI gibt auf Schwer auf, wenn fünf eigene Züge in Folge hoffnungslos sind (`resignStreak`), oder nach drei Zügen in Folge ohne sinnvollen Zug (`resignAllDeadStreak`). Der Zähler steht im Worker und läuft bei jeder Rechnung
weiter. Zwei Fehler:

- **Verworfene Rechnung:** Schaltet man die KI während der Rechnung aus, rechnet der Worker zu Ende und zählt mit. Ein Zug wird daraus nicht. Schaltet man sie wieder ein, zählt dieselbe Stellung noch einmal.
- **Wechsel dazwischen:** Nach einem Wechsel von Stufe, KI an/aus oder KI-Farbe zählt die alte Serie weiter. Mit neuer Farbe erbt die KI die Serie des Gegners.

Folge: Die KI kann früher aufgeben als vorgesehen.

**Korrektur.** Wechseln Stufe, KI an/aus oder KI-Farbe **wirklich**, beginnen beide Serien neu, auf demselben Weg wie nach „Rückgängig“ (`aufgabeserienNeu`: Kopien im Hauptthread auf 0, die nächste Anfrage setzt die im Worker zurück). Ein
Klick auf die schon aktive Wahl ändert nichts. Eine Rechnung wird nur durch einen dieser Wechsel oder durch „Neues Spiel“ verworfen, und das beginnt ohnehin bei 0. Damit sind beide Fehler erfasst.

**Folge der Korrektur:** Nach einem solchen Wechsel gibt die KI höchstens später auf als bisher, nie früher.

**Verworfen:** Den Zähler erst beim Setzen des Zuges erhöhen. Das wäre genauer, änderte aber die Engine-Blöcke und jede Messung, die mit der Aufgabe arbeitet.

## 2. Nr. 4: Der Vorschau-Stein übersteht das Passen

**Befund.** Auf dem Touchscreen zeigt der erste Tipp einen Vorschau-Stein, der zweite Tipp auf dasselbe Feld setzt. Tippt Schwarz ein Feld an und passt dann, bleibt die Vorschau stehen. Tippt Weiß dasselbe Feld an, sitzt der weiße Stein
sofort. Betroffen sind nur Partien ohne KI.

**Korrektur.** `pass()` löscht die Vorschau, wie es `placeStone`, `undo` und `resetGame` schon tun.

## 3. Nr. 8: `nachrichtMs` nach einer abgebrochenen Rechnung

**Befund.** `nachrichtMs` im Fehlerbericht ist der Weg zwischen Hauptthread und Worker. Bricht man eine Rechnung auf Schwer ab (Wechsel auf Leicht oder neues Spiel), bleibt ihre Sendezeit stehen. Der nächste Zug auf Leicht, der gar keinen
Worker benutzt, meldet dann die Zeit seit der abgebrochenen Anfrage.

**Korrektur.** `triggerAIMove` setzt die Sendezeit zu Beginn auf 0. Ohne eigene Anfrage an den Worker ist `nachrichtMs` damit `null`, wie in `docs/zeitbudget.md` beschrieben.

**Nicht geändert:** Fällt der Worker während einer Rechnung aus und der Hauptthread springt ein, steht in `nachrichtMs` weiter die Wartezeit bis dahin. Das ist die eigene Anfrage dieses Zuges.

## 4. Tests

`tests/browser-korrektur-gruppe4.js`, im echten Browser über die Knöpfe:

| Befund | Prüfung | am Stand vorher |
|---|---|---|
| Nr. 3 | Wechsel von Stufe, KI an/aus, KI-Farbe; über den Worker und über die Rückfall-Berechnung | 6 von 6 rot |
| Nr. 3 | verworfene Rechnung im Worker | rot |
| Nr. 3 | Klick auf die schon aktive Wahl: Aufgabe wie bisher | 2 von 2 grün (Kontrolle) |
| Nr. 4 | tippen, passen, dasselbe Feld tippen: nur Vorschau, der zweite Tipp setzt | rot |
| Nr. 8 | Wechsel auf Leicht und neues Spiel während der Rechnung; danach auf Schwer wieder eine Zahl | 2 von 2 rot |

Um die Serie schnell zu erreichen, setzen die Tests `resignQ` auf −1 und `resignStreak` auf 2. Wie oft die KI in echten Partien deshalb zu früh aufgab, ist nicht bekannt.
