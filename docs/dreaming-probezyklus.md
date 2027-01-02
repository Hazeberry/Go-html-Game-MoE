<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Rückschau nach Stufe 2 („Dreaming“, Probezyklus)

**Stand: 02.01.2027. Status: einmal durchgeführt. Die Vorschläge in §5 sind nicht freigegeben.**

Auftrag von Hazeberry am 01.01.2027: „Genehmigt. Führe nach Abschluss des Hauptlaufs den vorgeschlagenen Dreaming-Probezyklus durch und berichtige die veraltete Memory, ohne Einträge zu löschen. Dokumentiere deine Erkenntnisse. Eine dauerhafte Aufnahme in die CLAUDE.md erfolgt erst nach meiner Freigabe.“

„Ich“ ist hier Claude. Mit „Memory“ sind Claudes Projektnotizen außerhalb des Repos gemeint.

## 1. Was die Rückschau ist

Angesehen habe ich die Arbeit vom 31.12.2026 bis 02.01.2027: #614, #621, #631, #634 bis #637, Vorprüfung und Hauptlauf der Stufe 2, dazu die beiden Bug Hunts vom 01.01.2027 (#638 und der von Grok). Außerdem die älteren Docs, auf denen sie aufbaut.

Der Ablauf: sammeln, nach belegt, Beobachtung und Hypothese trennen, an Code und Docs gegenprüfen, mit früheren Fällen verknüpfen, höchstens fünf Punkte festhalten.

- **Keine neue Rechnung** auf den Daten des Hauptlaufs. Schwellen und Urteile bleiben, wie sie festgelegt waren.
- **Keine unabhängige Prüfung.** Hier prüft dieselbe KI, die einen Teil der Fehler gemacht hat.
- **Lokal** liefen nur Textsuchen und kurze Funktionstests in Browser und Shell.

## 2. Die fünf Punkte in Kürze

| Nr. | Befund | Wie sicher |
|---:|---|---|
| 1 | Derselbe Bewerter brachte mit viel Suche rund fünfmal so viel wie mit 120 Simulationen. Das könnte auch K3 erklären. | ein Fall; K3 ist eine Hypothese |
| 2 | Behobene Fehlerarten kommen wieder, weil danach nicht nach derselben Bauart gesucht wurde. | belegt an zwei Arten |
| 3 | Was eine Korrektur ausklammert, gerät aus dem Blick. | belegt an einem Fall (G08) |
| 4 | Der Status steht an mehreren Stellen und veraltet dort. | belegt |
| 5 | Kurze Antworten von Hazeberry habe ich mehrfach falsch bezogen. | belegt |

## 3. Die Punkte im Einzelnen

### 3.1 Suchmenge und Bewerter

**Belegt.** Dieselbe Änderung, die Zählvorschau als Bewerter ab Zug 200, brachte im Selbstspiel

- mit 120 Simulationen +1,62 Punkte je Partie [+0,80; +2,41] (Stufe 1),
- bei gleicher Suchzeit, mit 2 324 gegen 2 638 Simulationen im Median, +8,00 Punkte [+6,99; +9,02] (Stufe 2).

**Beobachtung.** Mehr Suche scheint den Unterschied zweier Bewerter zu vergrößern. Das ist ein einziger Fall, und die beiden Läufe unterscheiden sich auch in Startwerten und Zeitregel. Überraschend ist es nicht: Dass bei 120 Simulationen fast nur das Startgewicht den Zug bestimmt, steht schon in `docs/gebiet.md` §2, in `docs/bewertung-messlatte-vorabfestlegung.md` §6 und in `docs/punkte-bewertung-vorabfestlegung.md` §8.

**Was das für frühere Urteile heißt.** Vier Schalter am Stellungsbewerter blieben ohne belegten Nutzen. Spielvergleiche dazu habe ich nur mit 120 Simulationen gefunden:

| Schalter | Ergebnis | Doc |
|---|---|---|
| `gebietGewicht` | zwei Piloten, keine Wirkung erkennbar | `docs/gebiet.md` §2, `docs/endspiel-augen.md` |
| `raumGewicht` zusammen mit `raumZug` | 45,3 % von 360 Partien im Selbstspiel | `docs/laufkampf.md` §8 |
| `bensonDeathTransfer` | −0,8 Punkte [−2,4; +0,7] gegen GNU Go, 50,8 % im Selbstspiel | `docs/prior-nachmessung.md` §8 |
| `bensonAliveExempt` | +1,3 Punkte [−1,3; +4,0] gegen GNU Go | `docs/benson-lebend-treppe.md` §8 |

Die Urteile bleiben, sie gelten aber nur für 120 Simulationen. Zu `gebietGewicht` steht in `docs/endspiel-augen.md` sogar schon, dass es bei mehr Suche ein Kandidat bleibt, dort mit Blick auf falsche Aufgaben. Dass einer der vier mit mehr Suche hilft, folgt aus alledem nicht. `deathDiscount` brachte auch mit rund 650 Simulationen je Zug keinen belegten Gewinn (`DOKU.md`).

**Hypothese zu K3.** Im Selbstspiel verliert die KI mit 5 200 statt 2 600 Simulationen ab Zug 100 Punkte, die Ursache ist offen (`docs/skalierung.md` §6). Der heutige Bewerter ordnet Zugpaare bei Zug 200 nach den Rollouts nur zu 50,2 % richtig, also wie geraten (`docs/zaehlvorschau-spaet-vorabfestlegung.md` §9). Mehr Suche könnte dort vor allem diesen Fehler verstärken.

- **Dafür:** In den Stellungen, die 5 200 in beiden Partien verlor, war der Rückstand ab Zug 200 erkennbar, in den geteilten bei Zug 150 und 200 (`docs/k3-punktverlauf-vorabfestlegung.md`). Die Wurzeldiagnose fand 17 Züge, die 5 200 wiederholbar anders und nach Fuego schlechter spielte. 13 davon stufte sie als möglichen Bewertungsfehler ein, 4 als möglichen Auswahlfehler (`docs/k3-wurzeldiagnose-vorabfestlegung.md`).
- **Dagegen:** Die Gruppen im Punktverlauf sind nach dem Ergebnis gebildet, mit je 12 Stellungen. Das Doc schließt eine Aussage zur Ursache selbst aus. Und bei den Doppelniederlagen häufen sich die 17 Züge nicht.
- **Prüfbar** wäre es mit dem Aufbau von K3 und der Zählvorschau auf beiden Seiten. Das wäre ein neuer Messlauf mit eigener Vorabfestlegung und eigenem Go. Ich würde ihn nicht vor Stufe 3 ansetzen.

### 3.2 Behobene Fehlerarten kommen wieder

**Art A: `process.exit()` direkt nach der Ausgabe.** Ist der Puffer voll, geht der Rest verloren.

| Datum | Stelle | Stand |
|---|---|---|
| 10.12.2026 | `tests/gtp-attrappe.js` | behoben (`docs/k3-punktverlauf-vorabfestlegung.md`, letzter Nachtrag) |
| 22.12.2026 | `gtp-ki.js` | behoben mit #564 (`PEBBLE_KICK.md` Nr. 39) |
| 29.12.2026 | `tests/punkte-bewertung.js`, Zeile 105 | von mir neu geschrieben, mit demselben Fehler. Am 01.01.2027 beim Bug Hunt auf einem Mac gefunden (T-1, #638), offen |

Eine Regel dagegen steht weder in `CLAUDE.md` noch in `tests/README.md`.

**Dieselbe Bauart gibt es noch oft.** Eine grobe Textsuche findet rund 90 Stellen, 77 davon in `auswertung/`, meist Werkzeuge, die am Ende einen Bericht ausgeben.

- **Gefahr unter Linux:** erst über 65 536 Byte und nur an einer Pipe. Spuren davon habe ich nicht gefunden: Über die Pipe kamen immer Vielfache von 4 096 Byte an, und keine Textdatei im Repo ab 8 192 Byte hat eine solche Länge.
- **Gefahr auf dem Mac:** größer. In #638 kamen unter Node 22 nur 8 192 Byte an. Ob dort weitere Tests scheitern, ist nicht geprüft.
- **Kindprozesse in Tests, deren Ausgabe als Daten gelesen wird:** Neben T-1 ist mir nur `tests/netz-top-schutz.js`, Zeile 51, aufgefallen. Dort sind es heute höchstens 706 Byte.

**Berichtigung zu T-1.** Ich hatte geschrieben, der Fehler lasse sich unter Linux nicht auslösen. Das gilt nur für den Testlauf selbst. Gemessen am echten Kindprozess (`--punkte`, Node v22.24.0, Linux):

| Ausgabe geht an | angekommen |
|---|---:|
| eine Datei | 107 981 Byte, vollständig |
| eine Shell-Pipe, sieben Läufe | sechsmal 65 536 Byte, einmal 81 920. Der Rest fehlt |

Der Test liest über `spawn`. Dort nimmt Node einen Socket statt einer Pipe. In einem zweiten Versuch kamen darüber bis zu 146 176 Byte an, also mehr, als der Test braucht. Deshalb fällt der Fehler in der CI nicht auf. Die Korrektur lässt sich also auch unter Linux prüfen, mit einer Shell-Pipe oder mit einer größeren Ausgabe. Der Mac bleibt nötig, weil nur dort der Testlauf selbst scheitert.

**Art B: Meldung steht im Protokoll, aber nicht auf dem Bildschirm.** Das Protokoll wird erst mit `updateUI()` gezeichnet.

- Am 23.11.2026 ist das beim Farbwechsel erkannt und dort gelöst worden (TRAIN-2, mit Kommentar im Code).
- Dieselbe Lücke in `dashLoadSaved` bestand da schon seit dem 13.10.2026. Sie fiel erst am 01.01.2027 auf (G09). Ein kurzer Browserlauf mit der Fassung vom 13.10.2026 und der heutigen zeigt: In beiden erscheint der Hinweis beim Laden nicht.
- Der Test dazu liest `state.log`. Die Browser-Suiten tun das in 22 Zeilen, das sichtbare Feld `#log` liest keine.
- Ich habe alle 18 Stellen in `index.html` gelesen, die ins Protokoll schreiben. Nur bei `dashLoadSaved` folgt kein Neuzeichnen. Weitere unsichtbare Meldungen dieser Art gibt es demnach nicht.

### 3.3 Ausgeklammertes gerät aus dem Blick

Dass die Felder der Tabelle CAND/R/D keine Obergrenze haben, stand am 17.11.2026 unter „Nicht Teil“ in `docs/korrektur-b1-b3-vorabfestlegung.md` §3.1. In `HANDOFF.md` kam der Punkt nie an. Am 01.01.2027 ist Grok unabhängig davon auf ihn gestoßen (G08).

Ich habe deshalb die „Nicht Teil“-Absätze aller Korrektur-Docs durchgesehen. Das meiste ist inzwischen erledigt. Diese Punkte sind offen und standen bisher auf keiner Liste:

| Punkt | Quelle | Heute |
|---|---|---|
| Grenzen der Tabelle CAND/R/D | B-1 bis B-3, §3.1 | G08, Vorabfestlegung in Arbeit |
| Eigene Meldung, wenn die KI die Partie mit ihrem Pass beendet | B-1 bis B-3, §3.3 | es erscheint „Spiel beendet“, nicht „Beide gepasst.“ |
| Fehler, die erst in `applyAIResult` entstehen | R-1 | nicht nachgeprüft |
| Verhalten des Workers bei `terminate` | UI-1, `docs/bughunt-wiederholung.md` §5 | nicht nachgeprüft |
| Wie oft Befund 1 in archivierten Partien einen legalen Zug verboten hätte | Gruppe 2, §6 | Archivrechnung, nur auf Hazeberrys Wort |
| Lokalitätsterm nach einem Pass | Gruppe 2, §6 | ohne Wirkung, solange `localityBonus` 0 ist |
| Tests mit ausgedachten Stellungen ohne passende Vorgeschichte | B-2, §6 | nicht nachgeprüft |
| Rund 2 100 Kommentarzeilen im Parameterblock, nur nach einer Form durchsucht | H-1 | nicht nachgeprüft |
| Kopieren über `http://` im LAN, Größenanpassung auf echten Handys | K-1, K-2, L-1 | kein Nachweis im Repo |
| Inline-Handler im Dashboard | DASH-1 | 36 Stellen in `index.html` |

Bewusst so gelassen sind zwei weitere: `drawStateToCache` ruft `vorschauAbgleichen` auf (UI-3), und das Zurücksetzen des Netzes hält bei gesperrtem Speicher nicht dauerhaft (NET-1).

Nur der erste Punkt hat sich als Fehler mit sichtbarer Folge erwiesen. Die Liste ist ein Merkzettel, kein Auftrag.

### 3.4 Der Status veraltet an mehreren Stellen

- **Vorabfestlegungen:** Bei 27 von 73 sagt der Kopf noch „nicht umgesetzt“, „nicht gelaufen“, „nicht freigegeben“ oder nennt einen überholten Standard, obwohl dasselbe Doc weiter unten Umsetzung, Ergebnis oder Abbruch enthält. Ein Beispiel ist `docs/k3-a-gegen-b-vorabfestlegung.md`. Die Köpfe tragen ein Datum und sind insofern nicht falsch. Wer nur den Kopf liest, bekommt aber einen falschen Stand.
- **Stufe 1:** In `docs/punkte-bewertung-vorabfestlegung.md` stand bis heute „Umbau und Läufe sind nicht freigegeben“. Seit Hazeberrys Go für Stufe 2 am 01.01.2027 stimmte das nicht mehr, und #635 bis #637 sind darüber hinweggegangen.
- **Übergabe:** `HANDOFF.md` nannte beim Spiel nur die Merges vom 30. und 31.12.2026. Seit #634 fehlte dort die Änderung an `index.html`.

Die letzten beiden sind mit diesem PR berichtigt. Die 27 Köpfe habe ich nicht angefasst.

Ein brauchbares Muster gibt es schon: `docs/diagonalpruefung-vorabfestlegung.md` lässt den alten Kopf stehen und setzt einen datierten Hinweis darüber, wie es ausging.

### 3.5 Kurze Antworten falsch bezogen

- **03.11.2026:** Eine Empfehlung als Go gelesen und einen Lauf gestartet (`docs/kandidaten-orakel-vierarm.md`, Nachtrag zum Engine-Vergleich).
- **01.01.2027, zweimal:** Erst habe ich ein „Go“ auf den mitgeschickten Fehlerbericht bezogen, gemeint war der Hauptlauf. Danach stand in meinen Texten, das Go für den Hauptlauf liege vor, obwohl Hazeberry Merge und Hauptlauf getrennt freigeben wollte. Gestartet wurde dadurch nichts.

Für Läufe verlangt `CLAUDE.md` schon, vorher zu nennen, was läuft, wo und auf welches Go. Neu ist für mich: Auch bei jeder anderen kurzen Antwort nenne ich zuerst, worauf ich sie beziehe. Sind mehrere Fragen offen und passt sie auf mehr als eine, frage ich nach. Das steht jetzt in der Memory.

## 4. Was die Gegenprüfung nicht überstanden hat

Ein Teil meiner eigenen Vermutungen war falsch oder zu stark:

| Vermutung | Ergebnis |
|---|---|
| T-1 ist unter Linux nicht auslösbar. | Falsch, siehe 3.2. |
| Hinter den Tests, die nur `state.log` lesen, stecken weitere unsichtbare Meldungen. | Nein, nur die eine. |
| Die Bauart von T-1 steht sonst nur noch in `tests/netz-top-schutz.js`. | Falsch, es sind rund 90 Stellen. Meine erste Suche war zu eng. |
| `deathTransfer` zeigt, dass auch 120 Simulationen große Wirkungen finden. | Kein Gegenbeispiel: Die 65,2 % sind mit rund 570 Simulationen je Zug gemessen (`DOKU.md`). |
| Unter den ausgeklammerten Punkten sind weitere Fehler mit Folgen. | Keiner belegt. Vier der Punkte habe ich allerdings nicht nachgeprüft. |

Überholt ist außerdem ein Argument aus der Übergabe vom 29.12.2026. Gegen Stufe 2 sprach dort, dass der Schätzwert der Stufe 1 unter 2 Punkten lag. Bei gleicher Suchzeit liegt jetzt schon die Untergrenze bei 6,99.

## 5. Vorschläge, nicht freigegeben

Für `CLAUDE.md`, im Wortlaut:

1. „Kein `process.exit()` direkt nach einer Ausgabe, der Rest kann verloren gehen. `process.exitCode` setzen oder im Rückruf von `process.stdout.write` enden.“
2. „Nach einem behobenen Fehler dieselbe Bauart im ganzen Repo suchen und das Ergebnis im Nachtrag nennen, auch wenn nichts gefunden wurde.“
3. „Was eine Korrektur als ‚Nicht Teil‘ ausklammert und offen bleibt, kommt in `HANDOFF.md` §4.“
4. „Fragen zum Stellungsbewerter: Vorab begründen, mit wie viel Suche gemessen wird. Ein Ergebnis bei 120 Simulationen gilt nur für 120.“
5. „Bekommt eine Vorabfestlegung ihr Ergebnis, steht im Kopf, wo es steht.“

Für `docs/skalierung.md` §6 und den Satz in `CLAUDE.md`, der die Bewertung als Engpass „vermutet, nicht nachgewiesen“ nennt: Dort könnte stehen, dass ein anderer Bewerter ab Zug 200 im Selbstspiel bei gleicher Suchzeit +8,0 Punkte je Partie bringt. Der Nachweis, dass die Bewertung **der** Engpass ist, wäre auch das nicht.

## 6. Hat sich der Versuch gelohnt?

**Ja, vor allem durch das Gegenprüfen.** Die falsche Aussage zu T-1 wäre sonst in die Vorabfestlegung der Korrektur gewandert. Auch dass dieselbe Fehlerart schon zweimal behoben war, steht in #638 nicht. Beides kam beim Nachschlagen heraus, nicht beim Nachdenken.

**Bewährt hat sich eine bestehende Regel:** Ein nachträglicher Hinweis braucht neue Daten. Der Vorteil der Zählvorschau bei Zug 200 war am 24.12.2026 nur ein Ausreißer in einer Untergruppe, der „Zufall sein“ konnte (`docs/bewertung-messlatte-vorabfestlegung.md`, Nachtrag 5). Er hat sich dann an neuen Stellungen, im Spiel und bei gleicher Suchzeit bestätigt.

**Grenzen:** Gefunden wird nur, was irgendwo aufgeschrieben ist. Im Nachhinein wirken Zusammenhänge leicht zwingender, als sie sind. Deshalb steht K3 oben als Hypothese.

**Empfehlung:** Eine Rückschau nach jedem größeren abgeschlossenen Thema, nicht nach jedem PR, und weiter mit höchstens fünf Punkten. Die Suche nach derselben Bauart (Vorschlag 2) sollte nicht auf die Rückschau warten. Sie gehört in jede Korrektur.
