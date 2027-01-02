# Versuchsplan (vor der Ausführung festgelegt)

Koordinaten (x,y), 0-basiert, (0,0) oben links. Alle Fälle außer G05 im echten Chromium, Züge per Mausklick auf das Brett.
Befehl je Fall, Arbeitsverzeichnis `$W` (Ordner mit `skripte/`): `node skripte/faelle.js <ID> <checkout>`.

## G01 Zugregeln
Eingabe: A) S(2,0) W(1,0) S(1,1) W(0,1) S(9,9) W(15,15), dann S(0,0). B) wie A, aber S(10,10) statt S(2,0).
Vermutung: Der Eckzug wird als Selbstmord abgelehnt, obwohl er schlägt, oder echter Selbstmord wird angenommen.
Soll: A) W(1,0) verliert die letzte Freiheit und fällt, S(0,0) steht, Schwarz 1 Gefangener, Weiß am Zug. B) W(1,0) behält (2,0), S(0,0) hätte keine Freiheit: abgelehnt, Zustand unverändert, Schwarz am Zug. (Go-Regel: erst schlagen, dann Selbstmord prüfen.)

## G02 Ko
Eingabe: S(1,0) W(2,0) S(0,1) W(3,1) S(1,2) W(2,2) S(10,10) W(1,1) S(2,1) schlägt W(1,1). Dann W(1,1). Danach W(15,15) S(15,16) W(1,1).
Vermutung: Sofortiger Rückschlag erlaubt, Ablehnung verändert die Historie, oder das Ko bleibt dauerhaft gesperrt.
Soll: Sofortiger Rückschlag abgelehnt, Brett, Zugrecht, Gefangene, Hash-, Brett-, SGF- und Undo-Listen unverändert. Nach Zwischenspiel ist W(1,1) legal und schlägt S(2,1). (Einfache Ko-Regel.)

## G03 Spielende
Eingabe: A) S(3,3), Pass, Pass, dann Klick (5,5) und Pass. B) S(3,3), Pass, S(5,5), Pass.
Vermutung: Passzähler wird durch einen Zug nicht zurückgesetzt, oder nach Spielende sind Eingaben möglich.
Soll: A) beendet, 3 Züge, weitere Eingaben wirkungslos, SGF enthält RE. B) läuft weiter, 4 Züge, genau 1 Pass in Folge, Schwarz am Zug, kein RE. (Zwei aufeinanderfolgende Pässe beenden.)

## G04 Zählung
Eingabe: Schwarze Wand x=8 (19 Steine), weiße Wand x=11 (19 Steine), Spalten 9–10 leer (38 neutral). Dazu 3 Gefangene für Schwarz, 1 für Weiß. Stellung wird eingesetzt; danach zweimal Pass. Wiederholung links-rechts gespiegelt.
Vermutung: Neutrales Gebiet wird zugeschlagen, Komi oder Gefangene falsch verrechnet.
Soll von Hand: Area S = 9*19 = 171, W = 8*19 = 152, +7,5 = 159,5 → Schwarz +11.5. Territory S = 152+3 = 155, W = 133+1+7,5 = 141,5 → Schwarz +13.5. Gespiegelt identisch. Vorschau vor dem Ende ebenso. (DOKU.md: Komi 7.5, Area/Territory.)

## G05 KI-Suche
Eingabe: Ko-Stellung aus G02 nach S(2,1), Weiß am Zug, Ko auf (1,1). getAIMove 'hard', mctsFixedSims 200, resignEnabled 0, Seed 42, sonst Standard.
Vermutung: Die Suche verändert das Eingabebrett oder schlägt den verbotenen Ko-Zug vor.
Soll: Brett bytegleich, Gefangene unverändert, Zug ist ein freies Feld außer (1,1) und nach eigenem Regelprüfer legal. Es fand eine Suche statt.

## G06 Browser und Worker
Eingabe: KI Weiß, Schwer, 1500 feste Simulationen. S(3,3), während die Anfrage im echten Worker läuft „Neues Spiel“. 6 s warten. Danach S(15,15).
Vermutung: Die alte Antwort setzt einen Stein in die neue Partie oder blockiert sie.
Soll: Reihenfolge Anfrage → Reset bei laufender Anfrage → keine Übernahme. Neue Partie leer, Schwarz am Zug. Der nächste KI-Zug kommt genau einmal.

## G07 Speichern und Laden
Das Spiel speichert keine Partien (localStorage nur `go_params`, `go_pnet`). Ersatz: Dashboard-Parameter im isolierten Profil.
Eingabe: openingMoves auf 33, Speichern, neu laden. Danach beschädigte Einträge: `{kaputt`, `null`, `{"version":2,"abweichungen":{"openingMoves":"x","fremd":1}}`, `go_pnet` = `{kaputt`.
Vermutung: Wert geht verloren oder beschädigter Eintrag bricht den Seitenaufbau.
Soll: 33 in PARAMS und im Feld. Beschädigtes wird ignoriert, Standardwert gilt, kein Fremdfeld, kein Seitenfehler, ein Zug ist möglich.

## G08 Eigener Fall A: Grenzen der CRD-Tabelle
Fundstelle: `dashCrdUpdate`, index.html ca. Z. 8572: `if (isNaN(raw) || raw <= 0) return; PARAMS[key] = raw;`
Grund: Die Felder deklarieren min/max (candOpen 1–30, depthOpen 2–100), der Handler liest sie nicht. dashUpdate begrenzt dagegen.
Eingabe: candOpen = 500, depthOpen = 1.
Soll: candOpen 30, depthOpen 2, wie die deklarierten Grenzen und wie bei den übrigen Feldern.
Gegenprobe: dieselbe Überschreitung im gewöhnlichen Feld openingMoves (max 60).

## G09 Eigener Fall B: Hinweis zu verworfenen Einstellungen
Fundstelle: `dashLoadSaved`, index.html ca. Z. 8678: `state.log.push('! ' + hinweis)`.
Grund: Der letzte `updateUI()`-Aufruf steht in Z. 7406, vor dem Aufbau des Dashboards. Der Kommentar verspricht „sichtbar im Protokoll“.
Eingabe: `go_params` = `{"openingMoves":30}` (altes Format), neu laden.
Soll: Eintrag gelöscht und der Hinweis steht im sichtbaren Zugprotokoll `#log`.
Gegenprobe: Nach einem Zug (löst updateUI aus) wird geprüft, ob der Hinweis dann erscheint.
