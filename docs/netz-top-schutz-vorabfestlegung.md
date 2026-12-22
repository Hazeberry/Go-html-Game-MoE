<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# `netzTopSchutz`: Das Endspiel-Netz verdrängt seine eigenen besten Züge (Vorabfestlegung)

**Stand: 16.12.2026, vor jeder Umsetzung und jedem Lauf. Status: festgelegt, nicht umgesetzt, nicht gelaufen.**
Hazeberry hat am 16.12.2026 „Vorabfestlegung zu netzTopSchutz schreiben“ gesagt. Dieses Doc enthält Vorgaben für Code,
Tests, Workflow und Auswertung, deshalb liest Hazeberry es vor dem Merge. Der Merge ist kein Go für die Umsetzung und
keines für einen Lauf. Danach braucht es zwei weitere Worte von Hazeberry: eines für die Umsetzung (§8 Schritt 1) und
eines für den Messlauf (§8 Schritt 2). Ergebnisse kommen als Nachtrag darunter; §1 bis §9 werden danach nicht mehr
geändert.

## 1. Anlass und Befund

Ein Bughunt-Report vom 16.12.2026 hat gezeigt, dass `endspielNetzWurzel` (index.html, Block `worker-ai`, Stand
`bdf1eed`) eine Zusage verletzt, die im Code-Kommentar und in `docs/endspiel-netz.md` §2 steht: „die 4 besten
Netzpunkte unter die 16 Kandidaten der Wurzel“.

**Mechanismus** (am Code nachvollzogen). Ab Zug 80 rechnet das Netz die Wahrscheinlichkeiten p. Danach:
1. `kopf` sind die ersten K = 16 Kandidaten der Heuristik (`mctsRootChildren`), `beste` die `endspielNetzTop` = 4
   Kandidaten mit dem höchsten p.
2. `fehlt` sind die Netzpunkte aus `beste`, die nicht im `kopf` stehen. Es sind f davon.
3. Die neue Liste ist `kopf[0 … K−f−1]`, dann `fehlt`, dann `kopf[K−f … K−1]`, dann der Rest. Die Wurzel nimmt nur
   die ersten K, also fallen `kopf[K−f … K−1]` heraus.
4. **Der Fehler:** Steht unter diesen f verdrängten Kandidaten selbst ein Netzpunkt aus `beste`, fällt er heraus.
   Am Ende stehen weniger als 4 Netz-Favoriten unter den Kindern, im ungünstigsten Fall fehlt der beste.

**Selbst geprüft:** Ich habe die Listenoperation mit gebauten Daten nachgebaut: Heuristikränge 0 bis 49, Netz-Top-4 auf
den Rängen 13, 46, 33 und 45. Die Kinder sind dann 0 bis 12 sowie 46, 33 und 45. **Rang 13, der beste Netzpunkt,
fehlt.** `auswertung/lerner-pruefung.js` (Funktion `haken`) enthält dieselbe Logik.

**Nur aus dem Report, nicht von mir nachgerechnet:** Häufigkeiten von 10,2 % bzw. 12,3 % der Netzentscheidungen und
11 geänderte Züge bei einer Gegenprobe mit 120 Simulationen. Diese Zahlen sind im Container entstanden. Sie sind
explorativ und keine Messung (CLAUDE.md). Hier dienen sie nur als Planungsannahme.

**Eigene Fehleinschätzung, offen korrigiert:** Bei einer früheren Prüfung derselben Stelle hatte ich die
Listenoperation als korrekt bezeichnet. Übersehen hatte ich, dass die verdrängten Kandidaten selbst Netz-Favoriten
sein können.

**Folge für frühere Messungen:** Alle Messungen mit dem Endspiel-Netz liefen mit diesem Fehler. Das betrifft die
Netz-Messung (`endspiel-netz.md` §8), die Dosis-Messungen (λ 0,8 gegen 0,5, Top 8 gegen 4, `netz-dosis.md` §8,
`netz-hoch.md` §8), `netzZugKontext`, die Netz-Symmetrie und die KataGo-Stufen B bis E. Ihre Ergebnisse gelten für
den damaligen Stand. Sie beschreiben eine Engine mit diesem Fehler, und die Einstellungen λ = 0,8 und Top = 4 sind
mit ihm abgestimmt.

**Frage:** Spielt die Engine anders stark, wenn das Nachrücken die Zusage einhält?

## 2. Der Schalter (Vorgabe für die Umsetzung)

Neuer Parameter `netzTopSchutz` in `PARAMS`, **Standard 0**. Er erscheint nicht in der Oberfläche.

Die Listenoperation wird in eine reine Funktion ausgelagert: `_enNachruecken(scored, p, K, top, schutz)`.
`endspielNetzWurzel` ruft sie auf, und `tests/rahmen.js` reicht sie heraus. Sie ändert `scored` an Ort und Stelle und
gibt die Zahl der verdrängten Netz-Favoriten zurück (siehe Protokoll unten).

**Bei `schutz` 0:** genau das heutige Verhalten, auch in der Reihenfolge.

**Bei `schutz` 1**, wenn f > 0:
1. `geschuetzt` ist die Menge der Punkte aus `beste`.
2. `verdraengt` sind die f letzten Einträge des `kopf`, die nicht geschützt sind, von hinten gesucht.
3. `behalten` ist der `kopf` ohne `verdraengt`, in der ursprünglichen Reihenfolge.
4. Die neue Liste ist `behalten`, dann `fehlt` (in Netzreihenfolge wie heute), dann `verdraengt` (in der
   ursprünglichen Reihenfolge), dann der Rest ohne `fehlt` (wie heute).

**Folgerungen** (werden getestet, §5):
- Für 0 ≤ `top` ≤ K stehen danach alle Punkte aus `beste` unter den ersten K. Es gibt immer genug ungeschützte
  Einträge: Der `kopf` enthält top − f geschützte, also K − top + f ≥ f ungeschützte.
- Steht kein Punkt aus `beste` unter `kopf[K−f … K−1]`, ist die Liste bei 1 **dieselbe wie bei 0**. Die beiden
  Einstellungen unterscheiden sich also nur im Fehlerfall; ich nenne ihn **Schutzfall**.
- Bei `top` > K gilt die Zusage nicht; heute entsteht dann eine verkürzte Liste. Dieser Fall kommt nicht vor, weil
  `endspielNetzTop` nicht in der Oberfläche steht. Bei 1 bleibt er wie bei 0, und ein Test hält das fest.

**Was gleich bleibt:**
- Die Startgewichte hängen am Score des Kandidaten, nicht an seiner Position (`_mctsKids`: Softmax über die ersten
  K mit T aus deren Spanne, dann die Netzmischung).
- Die Position zählt nur beim Rückfall auf den Rang-Prior und für die Reihenfolge der Kinder. Deshalb ist die
  Reihenfolge oben vollständig festgelegt.
- Dass eingefügte Netzpunkte mit niedrigem Score die Spanne vergrößern und die Heuristik-Priors abflachen, ändert
  der Schalter nicht. Das ist eine eigene Frage (§9).

**Protokoll (Messmittel, ändert keinen Zug):** Der Eintrag in `_enProtokoll` bekommt das Feld `s`. Es zählt die
Netz-Favoriten, die die Regel von Schalter 0 an dieser Stelle verdrängen würde (0 = kein Schutzfall), und wird
unabhängig vom Schalter gerechnet. Damit ändert sich die Prüfsumme des Blocks `worker-ai`. Gemessen wird auf dem
Commit, auf dem der Lauf startet. Die Prüfsummen der Messwerkzeuge bleiben die gemessenen (CLAUDE.md).

**`auswertung/lerner-pruefung.js`:** Mit diesem Werkzeug sind die archivierten Offline-Prüfungen gerechnet
(`docs/endspiel-lerner.md` §8). Es wird deshalb nicht stillschweigend geändert. Es bekommt die Option `--top-schutz`
(Standard aus, bei aus bitgleich, Test) und einen Kommentar zum Fehler mit Verweis auf dieses Doc.

## 3. Arme und Bedingungen (Messlauf)

| Arm | `--ki` | Partien je Gegner |
|---|---|---:|
| **D** | – (Default, `netzTopSchutz` 0) | 480 |
| **TS** | `netzTopSchutz=1` | 480 |

Die Bedingungen folgen `docs/netz-zugkontext-messung-vorabfestlegung.md` §4, mit eigenem Seed:
- Ohne Vorgabe, Komi 7,5, die Farben wechseln je Partie (gerade Nummer: KI Schwarz).
- 120 Simulationen (`mctsFixedSims`), Aufgabe der KI aus, der Gegner gibt nicht auf, höchstens 600 Züge.
- GNU Go Stufe 1 zählt am Ende nach Fläche.
- **Gegner g:** GNU Go Stufe 1, 16 Teile zu 30 Partien.
- **Gegner f:** Fuego (SVN r2038) mit 100 Spielen je Zug; GNU Go spielt mit und zählt. 8 Teile zu 60 Partien.
- **Seed 243**, noch nie benutzt (geprüft: vergeben sind bis 242). Gleicher Seed heißt je Partienummer derselbe Zufall
  der KI. Gegen denselben Gegner sind D und TS deshalb bis zum ersten Schutzfall Zug für Zug gleich (§2).
- **Selbstspiel, beschreibend:** TS gegen D mit `ab-harness.js`, beide mit 120 Simulationen, ohne Aufgabe, höchstens
  600 Züge, Farben im Wechsel. 360 Partien in 12 Teilen zu 30, Seeds 20263001 + k − 1 (noch nie benutzt).
- **Engine:** die `index.html` des Commits, auf dem der Lauf startet. Der Workflow schreibt Commit und Prüfsummen der
  Engine-Blöcke in jedes Teilergebnis. Der Bericht verlangt den Commit mit `--commit` für jeden Teil
  (`docs/korrektur-gruppe2-vorabfestlegung.md` §5).
- Duell und Harness laufen mit `--netz-protokoll` und schreiben das Protokoll samt `s` je Partie in die Rohdaten.

## 4. Endpunkt und Entscheidung, vorab festgelegt

**Hauptwert: die gepaarte Siegbilanz** je Gegner, gepaart nach Partienummer.
- d₁ = Paare, in denen TS gewinnt und D verliert; d₀ = Paare, in denen D gewinnt und TS verliert.
- Exakter McNemar-Test: zweiseitiger Binomialtest von d₁ gegen d₀ mit p = ½.
- Zwei Gegner, also **α = 0,025 je Gegner** (Bonferroni).
- Dazu Clopper-Pearson (97,5 %) für d₁ / (d₁ + d₀) und die Zahl der konkordanten Paare.

| Ergebnis | Folge |
|---|---|
| TS gegen mindestens einen Gegner signifikant besser und gegen keinen signifikant schlechter | „Schutz ist stärker“ belegt; Vorschlag: Default 1 (eigener PR, Hazeberry entscheidet) |
| TS gegen mindestens einen Gegner signifikant schlechter | „Schutz kostet Spielstärke“; Default bleibt 0. Die Zusage in Code-Kommentar und `endspiel-netz.md` wird richtiggestellt: Der Code tut dann bewusst etwas anderes, als dort steht |
| sonst | „keine Wirkung nachgewiesen“; das Intervall nennt, welche Anteile ausgeschlossen sind. Kein „wirkungslos“. Default nach §9 Punkt 1 |

**Nebenwerte, beschreibend, ohne Urteil:**
- Endstand TS − D nach GNU Gos Zählung je Gegner: Mittel, SD, 97,5-%-t-Intervall und exakter Vorzeichentest der von 0
  verschiedenen Differenzen; dasselbe je Farbe der KI.
- Siege beider Arme.
- Selbstspiel: Siegrate von TS gegen D mit Clopper-Pearson (95 %).
- **Häufigkeit:**
  - Netzaufrufe und Schutzfälle je Arm und Gegner;
  - Anteil der Aufrufe mit Schutzfall;
  - Verteilung von `s` (1, 2, 3);
  - die Zugzahl des ersten Schutzfalls je Paar;
  - Anteil der Paare mit Schutzfall, mit verschiedenem Zug, mit verschiedenem Endstand und mit verschiedenem Ergebnis.

  Diese Zahlen ersetzen die explorativen Häufigkeiten aus §1.

## 5. Tests (Vorgaben für die Umsetzung)

1. **Bitgleich bei 0:** Mit `netzTopSchutz` 0 sind Züge und Netzeingaben bitgleich zum Stand vor der Umsetzung. Das
   gilt an echten Stellungen ab Zug 80 mit festen Simulationen und festem Seed, auch an einer Stellung mit Schutzfall.
   Ebenso bitgleich mit und ohne Protokoll.
2. **`_enNachruecken` an gebauten Daten:**
   - das Beispiel aus §1: bei 0 fehlt Rang 13, bei 1 sind alle vier dabei, und die Liste entspricht §2 Punkt für Punkt;
   - f = 0;
   - Schutzfall mit s = 1, 2 und 3;
   - ein Fall ohne Schutzfall, in dem 0 und 1 dieselbe Liste liefern;
   - `top` = K und `top` > K (bei 1 wie bei 0);
   - Rückgabe = s.
3. **Garantie bei 1:** Über viele zufällige Listen und p (fester Seed) stehen alle Punkte aus `beste` unter den ersten K.
   Die Länge und die Menge der Einträge bleiben erhalten. Die Liste bei 1 weicht von der bei 0 genau dann ab, wenn
   s > 0.
4. **Protokoll:** `s` stimmt mit der Rückgabe überein und ist bei Schalter 0 und 1 gleich. Unter Zug 80 und bei Pass vor
   dem Netz gibt es keinen Eintrag (wie bisher).
5. **`lerner-pruefung.js`:** ohne `--top-schutz` bitgleich, mit der Option gilt die Garantie.
6. **Bericht** an Attrappen der Rohdaten: jede Regel aus §6 mit Fall gültig und ungültig, dazu das Urteil nach §4.
   Beispiele mit 16 zu 4 (p = 0,0118, „Schutz ist stärker“) und 10 zu 10 (keine Wirkung nachgewiesen).
7. Neue Testdateien kommen in `ALLE` in `tests/run.js` und in `tests/README.md`. Neue Engine-Aufrufer kommen in den
   BESTAND von `tests/passregel-versuch.js`.

## 6. Gültigkeit

Nur zwei Zustände. **Ungültig** heißt Bericht „KEIN URTEIL“ mit Grund, und der Lauf wird rot. Das gilt, wenn:

1. ein Teil fehlt, doppelt ist oder einen anderen Seed, ein anderes `--ki` oder einen anderen Commit trägt. Dasselbe
   gilt für Selbstspiel und Kontrolle. Ebenso ungültig ist ein regulärer Datensatz ohne Zugfolge oder ohne Protokoll,
   oder ein Datensatz, dessen Endstand, Zugzahl und `gewonnen` nicht stimmig sind (Prüfung wie
   `auswertung/muster-anker-stufe2.js`, siehe `netz-zugkontext`-Doc Nachtrag 5). Jedes vorhandene Paar muss
   ausgewertet sein oder als ausgefallen zählen.
2. **Probe:** Ungültig ist der Lauf, wenn eine der folgenden Bedingungen verletzt ist. Sonst unterscheiden sich die
   Arme anders als in §2 hergeleitet, oder der Lauf ist nicht reproduzierbar.
   - In einem Paar unterscheiden sich die Zugfolgen von D und TS vor dem ersten Schutzfall.
   - Ein Paar ohne Schutzfall ist nicht Zug für Zug und im Endstand gleich.
   - Die Protokolle beider Arme unterscheiden sich vor dem ersten verschiedenen Zug. Bis dahin müssen die Netzaufrufe
     samt `s` übereinstimmen.
3. mehr als 5 % der Paare eines Gegners abgebrochen sind oder am Zuglimit enden. Sie fallen samt Partner heraus; bis
   5 % nennt der Bericht die Zahl und jeden Abbruch mit Grund.

Sonst ist der Lauf gültig. Kein Teil wird nachgespielt, um ein Ergebnis zu ändern; ein technischer Abbruch darf einmal
identisch wiederholt werden.

**Kontrolle, beschreibend:**
- D gegen GNU Go mit Seed 241, Partien 1 bis 20, verglichen mit Arm D von `netz-zugkontext` Lauf 1
  (`docs/daten/netz-zugkontext/lauf1/`).
- Erwartet: Zug für Zug gleich, außer wo seit `17ef4a5` geänderte Teile greifen.
- Eine Abweichung macht die Messung nicht ungültig; der Nachtrag nennt sie.

## 7. Auflösung, vorab gerechnet

Die Teststärke hängt nur an der Zahl der diskordanten Paare n_d = d₁ + d₀. Der zweiseitige exakte Test zu α = 0,025
braucht mindestens:

| n_d | Bilanz | Anteil | p |
|---:|---|---:|---:|
| 20 | 16 zu 4 | 80 % | 0,0118 |
| 40 | 28 zu 12 | 70 % | 0,0166 |
| 80 | 51 zu 29 | 64 % | 0,0183 |
| 160 | 95 zu 65 | 59 % | 0,0216 |

Exakt gerechnet am 16.12.2026.

Zum Vergleich: Bei `netzZugKontext` waren 453 und 446 von 480 Zügen verschieden, aber nur 3 und 22 Ergebnisse
(Nachtrag 4 dort). Wenn der Schutzfall in rund jeder zehnten Netzentscheidung auftritt, unterscheiden sich
vermutlich fast alle Paare (Hypothese, gestützt nur auf die explorative Zahl aus §1). Wie viele Ergebnisse dann
verschieden sind, ist offen. Eine feste Obergrenze gibt erst der Lauf selbst: Ein Paar ohne Schutzfall kann nicht
diskordant sein (Probe, §6). Der Bericht nennt diese Zahl.

**Erwartung vorab, ohne Wirkung auf die Lesart:**
- *Für einen Vorteil von TS spricht:* Ein verdrängter Netz-Favorit stand zugleich unter den 16 besten der Heuristik,
  beide Bewertungen mochten ihn also.
- *Dagegen spricht:* λ = 0,8 und Top = 4 sind mit dem Fehler abgestimmt.

Ich erwarte eine kleine Wirkung, eher zugunsten von TS (Hypothese).

## 8. Ablauf und Dauer

1. **Umsetzung**, nach eigenem Go, eigener PR:
   - Schalter, `_enNachruecken` und Protokollfeld `s` in `index.html`;
   - `tests/rahmen.js` und die Tests aus §5;
   - Option `--top-schutz` in `lerner-pruefung.js`;
   - `auswertung/komponenten/arme-ts.sh` (D, TS);
   - Workflow `netz-top-schutz.yml` nach dem Muster von `netz-zugkontext.yml` (Seed 243, Kontrolle, Selbstspiel);
   - Bericht `auswertung/netz-top-schutz/bericht.js` nach §4 bis §6 (Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler).

   Das Spiel ändert sich bei Standard 0 nicht (Test 1).
2. **Messlauf**, nach eigenem Go, in GitHub Actions auf dem Merge-Commit von `main`. Die Ergebnisse kommen auf den
   Branch `ergebnisse/netz-top-schutz-lauf<N>`. Zur Dauer:
   - *Gemessen:* Lauf 1 von `netz-zugkontext` hatte denselben Umfang (zwei Arme, zwei Gegner, Selbstspiel, Kontrolle)
     und brauchte 76 Minuten Wandzeit (00:04 bis 01:20 MEZ).
   - *Annahme:* Ähnliches erwarte ich hier, nicht gemessen.
3. **Nachtrag** mit Ergebnis und Rohdaten unter `docs/daten/netz-top-schutz/lauf<N>/`. Bei „Schutz ist stärker“ folgt
   der Vorschlag zum Default als eigener PR.

## 9. Offene Punkte zur Entscheidung durch Hazeberry (vor dem Merge)

1. **Default bei „keine Wirkung nachgewiesen“.** Zwei Lesarten sind möglich:
   - *(a)* Die Spielstärke entscheidet, also bleibt 0. Der Code-Kommentar und `endspiel-netz.md` bekommen dann einen
     Hinweis, dass die Zusage bei 0 nicht immer gilt.
   - *(b)* Der Schutz ist eine Korrektur zur dokumentierten Zusage; dann wird 1 Default, sofern TS gegen keinen
     Gegner signifikant schlechter ist.

   Ich schlage (b) vor. Begründung: Bei `netzZugKontext` galt dieselbe Logik (Angleichung an die Spezifikation, die
   Messung prüft nur auf Schaden), und ein Fehler, der nicht nachweislich hilft, sollte nicht bestehen bleiben.
   Dagegen spricht, dass die Netz-Einstellungen mit dem Fehler abgestimmt sind.
2. **Selbstspiel** als beschreibender Teil (360 Partien) – behalten oder streichen? Mein Vorschlag: behalten. Es kostet
   wenig, und das Selbstspiel zeigte bei den Prior-Nachmessungen Dinge, die die Gegnerpartien nicht zeigten.
3. **`lerner-pruefung.js`:** Option `--top-schutz` (wie §2) oder nur ein Kommentar? Mein Vorschlag: die Option, damit
   eine spätere Offline-Prüfung mit Schutz möglich ist, ohne die archivierten Zahlen zu berühren.

## 10. Was ein Ergebnis nicht aussagt, und was nicht Teil dieser Festlegung ist

- 120 Simulationen, ohne Vorgabe, zwei Gegner. Im Browser rechnet die KI mehr; ob die Wirkung dort gleich ist, sagt die
  Messung nicht.
- Eine Neuabstimmung von λ, `endspielNetzTop` oder `endspielNetzAb` mit Schutz bräuchte eine eigene Festlegung.
- **Spanne der Startgewichte:** Eingefügte Netzpunkte mit niedrigem Score vergrößern die Spanne der ersten K und
  flachen die Priors der Heuristik ab. In einem früher geprüften Beispiel wuchs die Spanne von 544 auf 3 027. Das ist
  eine eigene Frage.
- **Entartetes Netz:** Hat das Netz keinen legalen Punkt, ist die Summe z in `endspielNetzWahrscheinlichkeiten` 0, und
  p wird NaN. Ob das erreichbar ist, ist ungeprüft; es ist eine eigene Frage.
- Die explorativen Zahlen aus §1 werden durch die Häufigkeiten des Laufs ersetzt (§4), nicht bestätigt oder widerlegt.

---

## Nachtrag 1: Umsetzung (§8 Schritt 1, 16.12.2026)

Nach Hazeberrys Go („Go für die Umsetzung“). Kein Messlauf. Die drei offenen Punkte aus §9 sind so umgesetzt, wie dort
vorgeschlagen: Punkt 1 (b) ist eine Regel für den Default nach dem Lauf; das Selbstspiel bleibt; `lerner-pruefung.js`
bekommt die Option.

**Engine** (`index.html`):
- `PARAMS.netzTopSchutz`, Standard 0, nicht in der Oberfläche.
- Die Listenoperation steht jetzt in `_enNachruecken(scored, p, K, top, schutz)` und gibt `s` zurück; `endspielNetzWurzel` ruft
  sie auf.
- Das Protokoll trägt `s` je Netzaufruf, unabhängig vom Schalter.
- Geändert ist nur der Block `worker-ai`: Prüfsumme `a3d2e015…` → `38f9954b…`. `shared-go-logic` und `policy-net` bleiben.
- `tests/rahmen.js` reicht `_enNachruecken` und `endspielNetzWurzel` heraus.

**Werkzeuge:**
- `auswertung/lerner-pruefung.js`: Die Listenoperation steht in `nachruecken` (exportiert), ohne Schutz Zeichen für Zeichen wie
  bisher. Dazu kommen ein Kommentar zum Fehler und die Option `--top-schutz` (Standard aus).
- `auswertung/komponenten/arme-ts.sh` (D, TS).
- Workflow `netz-top-schutz.yml` nach dem Muster von `netz-zugkontext.yml`: Seed 243, Selbstspiel 20263001 ff., Kontrolljob D
  gegen GNU Go mit Seed 241, Partien 1 bis 20. Der Ergebnisjob holt Teil `g-D-1` aus
  `docs/daten/netz-zugkontext/lauf1/rohdaten.tar.gz` als Archiv der Kontrolle.
- `auswertung/netz-top-schutz/bericht.js` nach §4 und §6. Exit 0 heißt gültig, 1 KEIN URTEIL, 2 Aufruffehler. Die Kennung je Teil
  liefert `auswertung/netz-zugkontext/meta.js` unverändert.

**Tests:** `tests/netz-top-schutz.js`, eingetragen in `tests/run.js` und `tests/README.md`. Das Bitgleich-Prüfen gegen `d414894`
läuft je Stand in einem eigenen Prozess. Die Stellungen 105, 111, 125, 151 und 215 stammen aus der ersten Partie von
`muster-endspiel-pruef.jsonl.gz`; 105, 125 und 215 sind Schutzfälle.

**Gegenprobe:** Mit abgeschaltetem Schutzzweig werden zwei Tests rot (Beispiel aus §1 und Garantie).

**Anpassung:** In `tests/netz-zugkontext.js` vergleichen drei Prüfungen das Protokoll jetzt ohne `s`, weil das Feld neu ist. Sonst
ist dort nichts geändert.

**Neuer Schlüssel in `PARAMS_DEFAULT`** (nachgezogen, nachdem die CI an `65ee1dd` rot war):
- `ab-harness.js` lässt `netzTopSchutz` bei 0 aus der Kennung `params_hash`, wie schon `musterAnkerPass` und `resignKomi`.
  Ausgeschaltet bleibt die Kennung damit die alter Rohdumps.
- `tests/muster-anker-pass.js` (Rohdump bytegleich zum alten Stand) war deshalb rot und ist ohne Änderung am Test wieder grün.
- `tests/resign-komi.js` und `tests/korrektur-gruppe1.js` nehmen `netzTopSchutz` mit Wert 0 aus dem Vergleich der Standardwerte
  bzw. der nachgerechneten Kennung, wie dort `resignKomi`.
- Danach läuft in `korrektur-gruppe1.js` auch der Referenztest gegen `ff34a94` wieder vollständig, statt übersprungen zu
  werden.

**Korrektur meiner Festlegung:** §4 und §5 nennen „s = 1, 2, 3“. Mit `endspielNetzTop` 4 ist s höchstens 2. Ein Schutzfall braucht
f fehlende Netzpunkte und s geschützte unter den letzten f des Kopfs; beide zusammen sind höchstens `top`, also
s ≤ min(f, 4 − f) ≤ 2. Der Bericht zählt `s` trotzdem ohne Obergrenze. Der Test prüft s = 3 bei `top` 6.

**Beobachtet beim Bau der Tests, keine Messung:** In den ersten beiden Partien von `muster-endspiel-pruef.jsonl.gz` waren 6 von 110
und 1 von 94 Stellungen ab Zug 80 Schutzfälle, alle mit s = 1. Das ist ein einzelner Zug je Stellung mit 30 Simulationen und
festem Zufall, gerechnet nur, um Teststellungen zu finden. Es ist keine Schätzung der Häufigkeit; die liefert der Lauf (§4).

**Nächster Schritt:** Der Messlauf (§8 Schritt 2) braucht ein eigenes Go.

---

## Nachtrag 2: Lauf 1 ungültig wegen einer falsch hergeleiteten Probe, Diagnose und Korrektur (17.12.2026)

**Lauf 1** ([Workflow-Lauf 49917892558](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/49917892558), `main` `dcaac2e`):
- gestartet nach Hazeberrys Go am 16.12.2026 um 23:12 MEZ, fertig um 00:21 MEZ;
- alle Spiel-, Selbstspiel- und Kontrolljobs grün;
- der Bericht sagt **KEIN URTEIL**, und der Job `ergebnis` wurde danach rot;
- Rohdaten und Bericht liegen auf dem Branch `ergebnisse/netz-top-schutz-lauf1` (`rohdaten.tar.gz`, SHA-256 `4139560045af…`).

**Grund:** Regel 2 (Probe) in 20 Paaren, 13 gegen GNU Go und 7 gegen Fuego. Die Protokolle von D und TS unterschieden sich vor
dem ersten verschiedenen Zug. Sonst gab es keinen Verstoß:
- Regel 1 und 3 ohne Befund;
- keine Zugfolge weicht vor dem ersten Schutzfall ab;
- die Kontrolle ist mit 20 von 20 Partien gleich.

**Mein Fehler in §6:** Ich verlangte gleiche Protokolle bis zum ersten verschiedenen Zug. Das hält nicht, aus drei Gründen:
1. Die Heuristik bewertet jeden Kandidaten mit Zufallsrauschen (`evaluateMove`, Faktor `evalStreuung`). Die Kandidatenliste und
   damit `s` hängen deshalb vom Zustand des Zufallsgenerators ab.
2. Beim ersten Schutzfall bekommt TS andere Wurzelkinder als D. Die Suche verbraucht dann verschieden viele Zufallszahlen.
3. Ab da kann ein späteres `s` abweichen, obwohl beide Arme noch denselben Zug spielen.

Richtig hergeleitet sind die Protokolle nur **bis einschließlich zum ersten Schutzfall** gleich; bis dahin sind beide Arme in
jedem Zustand gleich. Bei `netzZugKontext` galt die strengere Regel, weil das dortige Feld `v` nur von der Zugfolge abhing.

**Diagnose** nach Hazeberrys Go („Go für die Diagnose“), lokal, nur lesend auf den Rohdaten von Lauf 1:
- In allen 20 Paaren liegt der erste Schutzfall in D und TS beim selben Zug.
- Die erste Protokollabweichung folgt ihm nach 2 bis 72 Zügen.
- Verschieden ist dabei nur `s`; Zug, Farbe, `v` und `zk` stimmen überein. Beispiel GNU Go Partie 52: Schutzfall bei Zug 92,
  Abweichung bei Zug 94 (D `s` = 0, TS `s` = 1), erster verschiedener Zug 98.
- Mit der korrigierten Regel erfüllen alle 480 Paare je Gegner die Probe.

**Korrektur** (`auswertung/netz-top-schutz/bericht.js`, Tests in `tests/netz-top-schutz.js`):
- Regel 2 vergleicht die Protokolle bis einschließlich zum ersten Schutzfall in D, höchstens bis zum ersten verschiedenen Zug.
  Ein früherer Schutzfall nur in TS fällt weiter auf, weil sein Eintrag vor dieser Grenze liegt; dafür gibt es einen eigenen Test.
- Die beiden anderen Teile der Probe bleiben unverändert: Zugfolgen gleich bis zum ersten Schutzfall, und Paare ohne Schutzfall
  ganz gleich.
- Neuer Test mit dem Fall aus Lauf 1: gemeinsamer erster Schutzfall, danach nur `s` verschieden, Zug gleich. Er ist am bisherigen
  Bericht rot, mit derselben Meldung wie in Lauf 1, und am korrigierten grün.
- Endpunkt, Entscheidungsregel, Schwellen und die übrigen Gültigkeitsregeln sind unverändert.

**Offen gelegt:** Der Bericht von Lauf 1 zeigt „nur zur Fehlersuche“ bereits Zahlen, und ich habe sie gesehen, bevor ich die
Regel korrigiert habe. Die Korrektur stützt sich auf die Herleitung oben und auf die Diagnose, nicht auf diese Zahlen. Sie
betrifft nur, wann ein Lauf gültig ist, nicht was gemessen wird.

Ein neuer Lauf brächte nichts: Mit denselben Seeds entstünden dieselben Partien (Kontrolle 20 von 20). Den korrigierten Bericht
auf die Rohdaten von Lauf 1 anzuwenden ist eine Rechnung auf Archivdaten. Sie geschieht nur auf Hazeberrys Go; das Ergebnis
kommt als Nachtrag 3 hierher.

---

## Nachtrag 3: Auswertung von Lauf 1 mit dem korrigierten Bericht (17.12.2026)

Nach Hazeberrys Go („Go für die Auswertung von Lauf 1“). Es wurden keine neuen Partien gespielt.
- **Werkzeug:** `auswertung/netz-top-schutz/bericht.js` von `main` `ca79c7a` (mit der Korrektur aus #533), lokal angewandt.
- **Eingaben:** die Rohdaten von Lauf 1 (`rohdaten.tar.gz`, SHA-256 `4139560045af…`), `--commit dcaac2ededfe4db37e71f9f38b4b7a76582104ea`,
  als Archiv der Kontrolle Teil `g-D-1` aus `docs/daten/netz-zugkontext/lauf1/rohdaten.tar.gz`.
- **Ablage:** Bericht und Zahlen in [`daten/netz-top-schutz/lauf1/bericht-korrigiert.md`](daten/netz-top-schutz/lauf1/bericht-korrigiert.md)
  und `ergebnis-korrigiert.json`. Der ursprüngliche Bericht (KEIN URTEIL) bleibt daneben als `bericht.md`.

**Gültig.** Alle Regeln aus §6 in der Fassung von Nachtrag 2 sind erfüllt. Kein Paar ist ausgefallen. Die Kontrolle ergab 20 von 20
Partien, die Zug für Zug und im Endstand gleich Arm D von netz-zugkontext Lauf 1 sind.

**Hauptwert, gepaarte Siegbilanz (exakter McNemar, α 0,025 je Gegner):**

| Gegner | Paare | TS gewinnt, D verliert | D gewinnt, TS verliert | p | Anteil TS unter den diskordanten (97,5 %) |
|---|---:|---:|---:|---:|---|
| GNU Go | 480 | 3 | 8 | 0,23 | 27,3 % [4,6 %; 64,9 %] |
| Fuego | 480 | 36 | 33 | 0,81 | 52,2 % [38,2 %; 65,9 %] |

**Urteil nach §4: keine Wirkung nachgewiesen.** Das heißt nicht „wirkungslos“. Gegen GNU Go sind es nur 11 diskordante Paare,
das Intervall ist entsprechend weit. Gegen Fuego schließt das Intervall bei 69 diskordanten Paaren Anteile unter 38 % und
über 66 % aus.

**Beschreibend, ohne Urteil:**
- **Endstand TS − D:**
  - Gegen GNU Go −4,70 Punkte [−8,61; −0,78] (97,5 %, t), Vorzeichentest 204 von 455 positiv, p = 0,031; je Farbe der KI −1,70
    (Schwarz) und −7,69 (Weiß).
  - Gegen Fuego +2,07 [−3,05; +7,19], Vorzeichentest p = 0,68.
  - **Das Intervall gegen GNU Go schließt 0 aus, und zwar zuungunsten von TS.** Das ist ein Nebenwert ohne Entscheidungskraft;
    er geht aber in die andere Richtung, als ich erwartet hatte (§7).
- **Häufigkeit:**
  - Schutzfall in 10,6 % (GNU Go) und 9,8 % (Fuego) der Netzaufrufe von D;
  - s = 2 in 98 bzw. 126 Fällen, s = 3 nie (wie in Nachtrag 1 hergeleitet);
  - jedes Paar hat mindestens einen Schutzfall, im Median zuerst bei Zug 98 bzw. 105;
  - verschiedene Zugfolgen in 480 bzw. 479 Paaren, verschiedener Endstand in 455 bzw. 466, verschiedenes Ergebnis in 11 bzw. 69.
- **Selbstspiel TS gegen D:** 180 zu 180, Siegrate TS 50,0 % [44,7 %; 55,3 %] (95 %).
- **Explorative Zahlen aus dem Bughunt-Report** (10,2 % bzw. 12,3 %): Sie liegen in derselben Größenordnung wie die gemessene
  Häufigkeit des Schutzfalls (§10: ersetzt, nicht bestätigt).

**Default nach §9 Punkt 1 (b), wie in Nachtrag 1 umgesetzt:** TS ist gegen keinen Gegner im Hauptwert signifikant schlechter.
Nach der festgelegten Regel wird 1 Default, als Korrektur zur dokumentierten Zusage, und zwar in einem eigenen PR, über den
Hazeberry entscheidet. Dagegen spricht der Punktverlust gegen GNU Go oben. Er ist kein Kriterium der Festlegung und darf die
Regel nicht nachträglich ändern; er gehört aber in die Entscheidung und bleibt als offener Befund stehen.

**Einordnung (Hypothesen, nicht gemessen):**
- Fast jedes Paar spielt nach dem ersten Schutzfall eine andere Partie. Die Ergebnisse ändern sich trotzdem selten: gegen GNU Go
  in 11 von 480 Paaren, weil die KI dort fast immer verliert (468 Paare verlieren beide Arme); gegen Fuego in 69.
- Dass λ = 0,8 und Top = 4 mit dem Fehler abgestimmt sind (§1), könnte erklären, warum der Schutz keine Siege bringt und gegen
  GNU Go Punkte kostet. Das wäre eine eigene Festlegung.

---

## Nachtrag 4: Default 1 (17.12.2026)

Hazeberry hat entschieden: „Default-PR nach der Regel vorbereiten“. Nach §9 Punkt 1 (b) wird `netzTopSchutz` Default 1. Grund:
TS war im Hauptwert gegen keinen Gegner signifikant schlechter (Nachtrag 3), und der Schutz stellt die dokumentierte Zusage
her. Der beschreibende Punktverlust gegen GNU Go (−4,70 [−8,61; −0,78]) bleibt ein offener Befund. Er war kein Kriterium der
Festlegung, und Hazeberry hat ihn bei der Entscheidung gekannt.

**Änderungen:**
- **Engine:** `index.html`: `PARAMS.netzTopSchutz` von 0 auf 1, Kommentar mit dem Ergebnis. Mit `netzTopSchutz=0` bleibt das alte
  Verhalten bitgleich; das prüft weiterhin `tests/netz-top-schutz.js`.
- **`ab-harness.js`** bleibt unverändert. Es lässt den Schalter nur bei 0 aus `params_hash`. Mit dem Default 1 steht er also in der
  Kennung, und Rohdumps des neuen Defaults unterscheiden sich in der Kennung von älteren. Das ist gewollt, weil die Konfiguration
  eine andere ist.
- **Tests, die mit Ständen ohne Schutz vergleichen**, setzen den alten Wert jetzt ausdrücklich oder erkennen den neuen Default an:
  - `tests/endspiel-netz.js` vergleicht die Engine mit der Offline-Prüfung jetzt für beide Werte: 0 gegen `lerner-pruefung.js`
    ohne Option, 1 gegen `--top-schutz`. Beide Paare sind 6 von 6 gleich.
  - Mit Default 1 allein war es dort 5 von 6. In einer der sechs Stellungen greift der Schutz also.
  - `tests/muster-anker-pass.js` vergleicht den Rohdump mit `ecd555f` jetzt mit `netzTopSchutz=0`.
  - `tests/resign-komi.js` erwartet `netzTopSchutz` mit dem Default 1.
  - `tests/korrektur-gruppe1.js` rechnet die Kennung wie das Harness nach: den Schalter nur bei 0 weglassen. Der Referenztest
    gegen `ff34a94` wird dadurch wieder mit dem dort vorgesehenen Grund „Standardwerte geändert“ übersprungen, wie vor #532.
- **Messwerkzeuge:** `arme-ts.sh` und `netz-top-schutz.yml` tragen einen Hinweis. Arm D heißt „Default“, und mit Default 1 wären D und
  TS gleich; ein neuer Lauf braucht eine eigene Festlegung. `lerner-pruefung.js` rückt ohne `--top-schutz` weiter wie bisher nach,
  damit die archivierten Offline-Prüfungen reproduzierbar bleiben.

**Was das für frühere Messungen heißt:** Alle Messungen vor diesem Nachtrag beschreiben eine Engine mit `netzTopSchutz` 0 (§1).
Wer sie auf dem neuen Stand nachspielt, muss `netzTopSchutz=0` setzen.
