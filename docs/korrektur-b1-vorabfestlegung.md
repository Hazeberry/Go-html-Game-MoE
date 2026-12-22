<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Korrektur B-1: Vorabfestlegung

**Stand: 22.12.2026. Status: Vorabfestlegung, nicht umgesetzt.** Befund B-1 aus `docs/bughunt-20261219.md`; die Beschreibung
dort hat Hazeberry am 22.12.2026 berichtigt. Go von Hazeberry am 22.12.2026: „Go für die Korrektur von B-1“.

Dieses Doc gibt die Umsetzung vor. Hazeberry liest es vor dem Merge. Die Umsetzung folgt danach in einem eigenen PR, wie bei
NET-1 (`docs/korrektur-net1-vorabfestlegung.md`). Zeilenangaben beziehen sich auf `main` `b03ac6e2`
(`index.html` SHA-256 `6442449acce8378bf203fdc91c7ebb5728211509931a0e372101b91839c75bda`).

## 1. Grundsatz: Die Korrektur ändert den Block `policy-net`, nicht die Zugwahl

| Block | SHA-256 | |
|---|---|---|
| `shared-go-logic` | `0cd18dcc66baa0f1277316c91ab470333acc4db19428040c356c14da11265008` | unverändert |
| `worker-ai` | `59f8d0d57ca167cedb2493543d9dc7b614a0653a1f575463dd9eb10594c27a3c` | unverändert |
| `policy-net` | alt `14cb39a13b0ee34b8bd838aacad64e1492dbf90768abfb99fd934da0c8703190` | **ändert sich** |
| `policy-net` | neu `f15990ca772299bf075781353b60e8a6bd098fc5c6da4db3b6c3ade98cae8a5e` | am Prototyp (§6) |

`PARAMS_DEFAULT` bleibt gleich. **Kein Schalter**, wie bei NET-1. Die Korrektur behebt einen Fehler in der Buchführung des
Trainings, sie ist kein Versuch, den man ein- und ausschalten sollte.

**Warum die Zugwahl unberührt bleibt**, am Code nachgelesen:

- `_trained` wird nur im Hauptskript gelesen: Puffer-Push in `applyAIResult` (Z. 6161), `showFinalScore` (Z. 6126), der
  Aufgabe-Pfad (Z. 6195) und die Protokollzeile nach Undo (Z. 5914). `shared-go-logic` und `worker-ai` lesen es nicht, und
  `getAIMove` erreicht weder `reset()` noch `trainGame()`.
- Kein Node-Werkzeug ruft `reset()`, `trainGame()` oder liest `_trained`. Geprüft mit `grep` über `auswertung/*.js` und
  `gtp-ki.js`, ohne Treffer. Ein Messlauf oder ein Engine-Vergleich wäre deshalb blind wie bei NET-1 §8 und entfällt.
- Bei `netMaxBlend` 0 (Standard) wirkt das PolicyNet ohnehin nicht auf die Zugwahl (`docs/korrektur-h1-vorabfestlegung.md` §2).

## 2. Befund

`showFinalScore` setzt `policyNet._trained = true` und ruft `trainGame` (Z. 6126 bis 6130). Divergiert das Training, läuft
`trainGame` in diesen Zweig (Z. 7582 bis 7597):

```js
if (this._divergences < 3 && this.load()) { /* letzter gültiger Stand */ }
else { this.reset(); }
```

`reset()` setzt neben den Gewichten auch `this._trained = false` (Z. 7690). Das geschieht in zwei Fällen:

1. **Schon bei der ersten Divergenz**, wenn `load()` keinen gültigen gespeicherten Netzstand liefert: erstes Spiel ohne
   gespeicherten Stand, gesperrter oder blockierter `localStorage` (T-N7 zeigt: dort ist jede Divergenz ein Vollreset).
2. **Bei der dritten Divergenz in Folge**, auch wenn ein Stand gespeichert ist.

Hinzu kommt der Dashboard-Knopf „🗑 Netz zurücksetzen“ (Z. 8194), der ebenfalls `reset()` ruft.

**Folge:** Wer danach zurücknimmt und weiterspielt, dessen Fortsetzung wird beim nächsten Spielende gesammelt und gelernt.
Auch die Protokollzeile „Partie ist bereits gelernt“ nach einem Undo (Z. 5914) fehlt dann. Beides verletzt TRAIN-1,
Variante a: „Das erste abgeschlossene Ergebnis gilt dauerhaft“ (`docs/korrektur-train1-vorabfestlegung.md`).

**Lokal nachgestellt** (Node, `tests/rahmen.js`, am Stand `b03ac6e2`; Divergenz erzwungen mit `W1[0] = NaN` wie in T-N2,
`_trained` vor jedem `trainGame` auf true):

| Fall | `_trained` danach | `gamesPlayed` |
|---|---|---|
| ohne gespeicherten Stand, 1. Divergenz | **false** | 0 |
| mit gespeichertem Stand, Divergenz 1 / 2 / 3 | true / true / **false** | 4 / 4 / 0 |

## 3. Varianten und Empfehlung

- **(a) `reset()` lässt `_trained` unverändert (empfohlen).** Nur `resetGame` setzt es zurück (Z. 6007), wie heute auch. Damit
  sind beide Divergenzfälle und der Dashboard-Knopf abgedeckt. Begründung: `_trained` gehört zur laufenden Partie, nicht zum
  Netz. Ein neues Netz ändert nichts daran, dass diese Partie schon einmal abgeschlossen und gelernt wurde.
- **(b) Nur der Divergenzpfad rettet `_trained`** (vor `reset()` merken, danach zurückschreiben). Der Knopf setzt es weiter
  zurück. Das ist enger, lässt aber den Knopf am Spielende als zweiten Weg zum doppelten Lernen offen.

**Zu entscheiden von Hazeberry:** (a) oder (b). Der Prototyp in §6 und die Tests in §4 setzen (a) um. Bei (b) entfallen
T-B1-3 und die Änderung an T-N1.

**`_gameBuffer` bleibt in `reset()` geleert.** Die Einträge tragen verdeckte Aktivierungen des alten Netzes und passen nicht zu
neuen Gewichten. Nach Spielende ist der Puffer ohnehin leer.

## 4. Tests (Umsetzung)

In `tests/nan-guards.js`, dort liegen die Divergenztests T-N1 bis T-N7:

- **T-B1-1:** ohne gespeicherten Stand, erste Divergenz mit `_trained` true. Danach ist `_trained` true und `gamesPlayed` 0,
  das Netz wurde also tatsächlich zurückgesetzt.
- **T-B1-2:** mit gespeichertem Stand, drei Divergenzen in Folge. `_trained` bleibt nach jeder true, nach der dritten ist
  `gamesPlayed` 0.
- **T-B1-3:** `reset()` direkt, wie der Knopf, mit `_trained` true und mit false. Der Wert bleibt jeweils erhalten.
- **T-N1 angepasst:** Die Prüfung „`_trained` zurückgesetzt“ hält das alte Verhalten fest. Sie wird zu „`_trained` bleibt
  erhalten“. Alle anderen Prüfungen von T-N1 bleiben.

In `tests/browser-ui.js` bei den TRAIN-1-Tests:

- **T-B1-4, im Browser, von Anfang bis Ende:** Spiel mit zwei echten KI-Zügen wie in `t1BisUndo`. Vor dem Spielende wird
  `go_pnet` entfernt und `W1[0] = NaN` gesetzt, das ist Fall 1. Zwei Pässe beenden das Spiel. Nach Undo und einem weiteren
  KI-Zug bleibt der Puffer leer und die Protokollzeile „bereits gelernt“ steht da. Nach einem zweiten Spielende wurde
  `trainGame` genau einmal aufgerufen.

**Ein bestehender Test, der durch die Korrektur rot würde:** `tests/browser-undo-aufgabe.js` „Engine-Blöcke unverändert
gegenüber dem Stand vor der Korrektur“ vergleicht die drei Blöcke der **Arbeitskopie** mit `6ac7fd01`, dem Stand vor der
Undo-Korrektur. Er soll zeigen, dass die Undo-Korrektur die Engine nicht berührt hat. Nach B-1 wäre er rot, obwohl die
Undo-Korrektur weiterhin nichts geändert hat. Er vergleicht künftig den Merge der Undo-Korrektur (`8341d48a`, #538) mit
`6ac7fd01`. Damit behält er seine Aussage und hängt nicht mehr von späteren Änderungen ab.

`tests/README.md` bekommt die neuen Tests in den Zeilen zu `nan-guards.js` und `browser-ui.js`.

## 5. Abnahme

- **Gegenprobe:** `node tests/nan-guards.js <index.html von b03ac6e2>` muss T-B1-1, T-B1-2 und T-B1-3 rot zeigen, am neuen Stand
  grün. Der Browser-Test wird am alten Stand einmal lokal gegengeprüft, er muss dort rot sein.
- Prüfsummen wie §1: `shared-go-logic` und `worker-ai` gleich, `policy-net` gleich dem Wert aus §6.
- CI grün in allen vier Jobs.
- Gültig oder ungültig: Ist eine Gegenprobe nicht rot oder eine Prüfsumme anders, ist die Abnahme ungültig. Dann gibt es keinen
  Merge, sondern einen Bericht mit dem Grund.

## 6. Prototyp (lokal, nicht eingecheckt)

Einzige Änderung in `reset()`, Z. 7690: `this._gameBuffer=[]; this._trained=false;` wird zu `this._gameBuffer=[];`, dazu ein
Kommentar mit dem Grund. Am Prototyp:

- Fall 1: `_trained` true, `gamesPlayed` 0.
- Fall 2: true / true / true, `gamesPlayed` 4 / 4 / 0.
- Prüfsummen wie §1, `index.html` neu `a193f76e377ca966e7f4ac7c64e409397879f90009b6e9469118800373205636`.

Der Kommentar gehört zum Block. Eine andere Formulierung in der Umsetzung ändert die Prüfsumme von `policy-net`. Dann wird
§6 im Umsetzungs-PR berichtigt, mit dem neuen Wert.

## 7. Nicht Teil dieser Korrektur

- B-2 (`state.boardHistory`) und B-3 (Favicon).
- Ob ein zurückgesetztes Netz das Spielgefühl ändert: Bei `netMaxBlend` 0 lenkt es die Zugwahl nicht (§1).
- Kein Messlauf, kein Engine-Vergleich (§1).
