<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Todeserkennung der App: Ausweitung der Auswahl auf die Stellungen außerhalb von V (Vorabfestlegung)

**Stand: 08.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 08.12.2026 das Go für diese Vorabfestlegung gegeben und das Thema „Ausweitung der Auswahl“ gewählt. Dieses Doc enthält
Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die Rechnung.
Die Entscheidungen vom 08.12.2026 stehen in §9. Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Die Untersuchung der Todeserkennung ([`todeserkennung-untersuchung-vorabfestlegung.md`](todeserkennung-untersuchung-vorabfestlegung.md), §12) hat
an den 81 Ketten der 18 V-Stellungen gemessen: Bei **allen 81** sind GNU Go, Fuego und KataGo einig und die App steht allein dagegen (K2b);
K1, K2a und K3 kommen nicht vor. Die Auswahl war dabei durch das V-Kriterium gesetzt (Referenzstand der KI < 0, nur Fuego-Partien aus
Fuego-Fortsetzungen). Offen ist, ob die einheitliche Lage auch **außerhalb von V** gilt.

Nach den gespeicherten Kennzahlen ([`daten/zaehlung-mechanismus/kennzahlen.txt`](daten/zaehlung-mechanismus/kennzahlen.txt), Lauf 1 hat sie an allen
563 Stellungen reproduziert) liegen außerhalb von V:
- **27 Ketten Typ A** (98 − 71) in 13 Stellungen (31 − 18) und **11 Ketten Typ B** (21 − 10) in 6 Stellungen (13 − 7); wie viele Stellungen
  beide Typen enthalten, ist hier nicht bestimmt (Überschneidung mindestens 2 nach „Je Gruppe“: die 2 Stellungen „GNU Go ohne Vorgabe“ haben
  beide Typen), also 13 bis 17 Stellungen.
- Herkunft nach „Je Gruppe“: Typ A in 11 Stellungen der alten PWA und 2 Stellungen „GNU Go ohne Vorgabe“; Typ B in 4 der alten PWA und 2 „GNU Go
  ohne Vorgabe“.
- **Andere Schutzgründe.** Die Schutzgründe gelten nur für **Typ-A-Ketten** (die App behält eine Kette, die GNU Go für tot hält); Typ-B-Ketten haben keinen
  Verband und keinen Schutzgrund. In V schützt „zwei Augen“ 56 und „Benson + zwei Augen + großes Auge“ 15 der 71 Typ-A-Ketten. Auf die **27 Typ-A-Ketten
  außerhalb von V** (98 − 71) verteilen sich vier Schutzgründe, jeweils die Differenz der Zahlen für alle und für V in `kennzahlen.txt`: „großes Auge“
  allein 13, „zwei Augen + großes Auge“ 4, „zwei Augen“ 9, „Benson + zwei Augen + großes Auge“ 1; 13 + 4 + 9 + 1 = 27. Die 11 Typ-B-Ketten außerhalb von
  V sind darin nicht enthalten. Der Schutzgrund „großes Auge“ allein kommt in der Hauptauswahl der V-Stellungen nicht vor.

Ohne Urteile von Fuego und KataGo an diesen 38 Ketten lässt sich nicht sagen, ob die Lage der 81 Ketten auf sie übertragbar ist.

## 2. Fragen

1. **Urteile.** Wie stufen Fuego und KataGo die 38 Ketten außerhalb von V ein (tot oder lebend), jeweils am selben Brett wie die App?
2. **Vergleich.** Wie verteilen sich die 38 Ketten auf K1, K2a, K2b, K3 (Kategorien wie in der Untersuchung, §4)? Gilt auch dort „alle drei Programme
   gegen die App“, oder gibt es Ketten, bei denen die Programme uneinig sind (K3) oder der App folgen (K1)?
3. **Wirkung.** Wie groß ist „Δ_Kette gegenüber GNU Go“ (Änderung des Schwarzvorsprungs, wenn allein diese Kette von der App-Einstufung auf die
   GNU-Go-Einstufung umgestellt wird) an diesen Ketten, je Kategorie? Anders als in Lauf 1 liegen keine gespeicherten Δ vor; sie werden mit
   derselben Methode neu gerechnet.
4. **Mechanismus, beschreibend.** Welcher Schutzgrund der App hält die Ketten je Kategorie, insbesondere „großes Auge“, der in V nicht allein
   vorkommt?

**Nicht Gegenstand:** welche Einstufung richtig ist (wo die Programme uneinig sind, bleibt das Regelurteil offen); eine Änderung an Zählvorschau,
Todeserkennung oder Spiel; eine neue Schwelle für die Wirkung; Territory-Wertung; Spielstärke; Vorzeichenwechsel des Stands (die Stellungen sind
nach Definition keine V-Einheiten). Ein Ergebnis hier ist kein Go für eine Spieländerung.

## 3. Einheiten und Eingaben

**Einheiten.** Die 38 Ketten (27 Typ A, 11 Typ B) in den **Anfangsstellungen** der Stellungen aus `mech.json`, die Typ A oder Typ B haben und kein V
sind (Feld `V` falsch). Die Kettenliste (Farbe, Größe, Eckpunkt) steht in `mech.json`; die Rechnung findet jede Kette am Brett über ihren Eckpunkt
wieder und prüft die Größe. Die Zahlen 27, 11 und die Stellungszahl (13 bis 17) werden im Lauf bestimmt und im Bericht genannt; weichen 27 und 11
ab, gilt §6 Nr. 1.

**Eingaben (SHA-256 beim Start des Laufs zu prüfen):**
- Stufe-C-Rohdaten (`bericht.zip`, `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`): Bretter, Tot-Listen von GNU Go, Referenzstand;
- `docs/daten/zaehlung-mechanismus/mech.json` (`3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78`): Ketten und Schutzgründe;
- `docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json` (`f32c6c831be18dd778a451cb4cbde3b133e28093fa2ea67124325fbb2814f843`) und
  `docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json` (SHA-256 beim Start festzuhalten): nur für die Zusammenstellung mit den 81 Ketten (§7);
- die `index.html` von `main` zu Beginn des Laufs (Commit und SHA-256 festgehalten, durchgehend benutzt), für die Kettenreproduktion und die Δ.

**Urteile (neu zu erheben, wie in der Untersuchung, §3 dort):** je Stellung ein Ausgangsurteil auf dem gespeicherten Brett, ohne Fortsetzung, von
- **Fuego** (r2038, schwache Suche wie im Regelurteil, Z0, Doppellauf);
- **KataGo** (v1.18.1, Netz `b18c384nbt`, 1000 Visits, Tot- und Seki-Liste, Doppellauf, Maschinenprotokoll).

**Ausgangsstellung (§9 Nr. 2):** Brettbelegung **und Seite am Zug** sind für beide Programme dieselben und festgelegt: das Brett der Stufe-C-Zeile (`diagnose.anfang.brett`)
mit der **KI-Farbe am Zug** (Auslösestellung: Der Gegner hat unmittelbar davor gepasst, die KI ist am Zug). Der Aufbau erfolgt über die Belegung (erst Schwarz, dann
Weiß); hinterlässt er nicht die KI-Farbe am Zug, folgt ein Pass der Gegenfarbe (`play <Gegenfarbe> pass`). Entscheidend ist, dass der Aufbau das vorgesehene Zugrecht **zuverlässig herstellt**; eine direkte Abfrage
ist dafür nur eine mögliche Kontrolle (KataGo: die Zeile „Next player“ aus `showboard`; ob Fuego sie abfragbar macht, bleibt der Umsetzung überlassen). Lässt sich das Zugrecht für eine
Stellung bei einem Programm **nicht verlässlich herstellen oder belegen**, wird dessen Urteil dort als **fehlend** behandelt (kein Urteil dieses Programms, mit Grund; die Stellung zählt zur
Ausfallschwelle, §6 Nr. 2). Das gilt für alle Stellungen, auch für die der alten PWA, deren Zugfolge im Archiv nicht benutzt wird. Der Status einer Kette je Programm ist **tot**, wenn alle
Steine in der Tot-Liste stehen, sonst **lebend**. Die Programme laufen nur in GitHub Actions.

## 4. Begriffe

Wie in der Untersuchung (§4 dort): Status der App, Engine-Urteil, K1, K2a (App weicht ab, ein belegtes Urteil, GNU Go), K2b (App weicht ab, mindestens
zwei belegte, alle gleich), K3 (mindestens zwei belegte, voneinander abweichende Urteile; Fehlendes bleibt außer Betracht), „App gemischt“,
„kein Urteil“. **Δ_Kette gegenüber GNU Go**: Schwarzvorsprung (Fläche, Komi 7,5) mit der Tot-Liste der App minus Schwarzvorsprung mit der Tot-Liste der App,
bei der nur diese Kette das Urteil von GNU Go bekommt (Typ A in der Vergleichsliste zusätzlich entfernt, Typ B wieder auf dem Brett).

## 5. Ablauf

1. **Einheiten** aus `mech.json` und den Stufe-C-Zeilen bestimmen; Kettenreproduktion (Eckpunkt, Größe, Typ) gegen `mech.json` mit der `index.html` von `main`.
2. **Urteile erheben** je Stellung und Programm (Doppellauf, feste Seeds) in der festgelegten Ausgangsstellung (Brett und Seite am Zug, §3); Brettidentität gegen die Stufe-C-Zeile.
3. **Kategorien** je Kette und je Typ; Einzelurteile je Kette, Programme, denen die App folgt, und solche, gegen die sie steht.
4. **Wirkung**: Δ_Kette gegenüber GNU Go je Kette neu rechnen (Methode der Zählvorschau-Untersuchung, §5); je Kategorie Verteilung (Zahl, Null, positiv,
   negativ, Minimum, Median, Maximum, Summe).
5. **Mechanismus**: Schutzgrund × Kategorie aus `mech.json`.

## 6. Gültigkeit

Je Teil nur gültig oder KEIN URTEIL mit Grund; ist ein Teil ungültig, endet der Lauf mit Exit 1, der Bericht entsteht trotzdem.
1. **Eingaben und Bretter (ganzer Lauf):** Prüfsumme falsch; ein Brett der Programme nicht Stein für Stein gleich der Stufe-C-Belegung; die 27 Typ-A- und
   11 Typ-B-Ketten außerhalb von V nicht reproduziert (Eckpunkt, Größe, Typ je Stellung).
2. **Doppelläufe und Ausfallschwelle je Programm (§9 Nr. 3):** wie in der Untersuchung (§6 Nr. 2 dort): Gezählt wird je **unterschiedliche Stellung**, auch wenn sie
   mehrere Ketten enthält; Stellungen ohne belegtes Urteil (ungleiche Doppelläufe, technischer Ausfall, fehlende Datei, nicht verlässlich herstellbares oder belegbares Zugrecht nach §3) verlieren das Urteil des Programms. Die
   Schwelle ist **mehr als ein Viertel** der Stellungen: bei 13 bis 15 Stellungen ab 4 Ausfällen, bei 16 oder 17 ab 5 (vier von 16 sind genau ein Viertel und
   zulässig); ab der Schwelle entfällt das Programm für die gesamte Auswertung. **Nach Ausschluss eines Programms wird jede Kette anhand der verbleibenden belegten Einzelurteile nach §4 eingestuft.** Der Bericht weist
   das fehlende Programm mit Grund aus.
3. **Wirkung (eigener Teil, §9 Nr. 4):** Stand mit der Tot-Liste von GNU Go gleich dem Referenzstand der Stufe-C-Zeile in jeder Stellung (wie in Lauf 1); sonst erhält
   nur dieser Teil kein Urteil, die gültigen Statusurteile (Kategorien, Einzelurteile, Mechanismus) bleiben auswertbar. Die Δ stehen in ganzen Punkten.
4. **Kategorien und Mechanismus:** hängen an Nr. 1.

## 7. Bericht und Lesart

- **Urteile:** je Programm Zahl der Stellungen und Ketten mit belegtem Urteil, fehlende mit Grund; je Kette die Einzelurteile von GNU Go, Fuego und KataGo.
- **Vergleich:** K1, K2a, K2b, K3 je Typ A/B (Ketten, Steine); K3, K1 und gegebenenfalls K2a namentlich mit den Urteilen; je Kette, welchen Programmen die App folgt.
- **Wirkung:** „Δ_Kette gegenüber GNU Go“ je Kategorie, K2b getrennt nach Δ = 0 und Δ ≠ 0.
- **Mechanismus:** Kreuztabelle Schutzgrund × Kategorie.
- **Zusammenstellung (nur Darstellung, §9 Nr. 5):** die Kategorien der 81 Ketten aus der Untersuchung und der 38 Ketten dieser Ausweitung **nebeneinander, jeweils mit eigenem
  Nenner** (Ketten und Stellungen, Typ A und Typ B getrennt). **Keine gemeinsame Quote über 119 Ketten**, denn Auswahl und Herkunft unterscheiden sich (V gegen nicht V); eine
  gemeinsame K2b-Quote würde die Frage verdecken, wie die Urteile außerhalb von V ausfallen.
- **Lesart:** „die Programme sind einig gegen die App“ beschreibt Übereinstimmung der Programme, nicht Richtigkeit. Fuego läuft mit schwacher Suche,
  KataGo mit 1000 Visits; die Stellungen sind Archivstellungen (Auslösestellungen aus Fortsetzungen von Fuego, alter PWA und GNU Go, keine
  Endstellungen von Partien mit Menschen). Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go.

## 8. Grenzen

- Die Stellungen außerhalb von V zeigen keinen Vorzeichenwechsel des Stands; die Wirkung ist hier nur der Punktunterschied. Eine Aussage über die
  Anzeige der Zählvorschau im Spiel folgt daraus nicht.
- Die Herkunft ist gemischt (alte PWA, „GNU Go ohne Vorgabe“); sie ist mit den V-Stellungen (Fuego-Fortsetzungen) nicht vergleichbar, ein Unterschied
  der Ergebnisse kann an der Herkunft liegen (Hypothese, nicht prüfbar mit dieser Auswahl).
- Das Ausgangsurteil auf dem gespeicherten Brett ist kein Urteil nach gespieltem Ende.
- **Zugrecht (berichtigt am 08.12.2026):** Bei den 81 Ketten baute die Untersuchung das Brett in Punktreihenfolge auf (Zeile für Zeile von oben, Schwarz und Weiß gemischt); wer danach am
  Zug war, bestimmte die Farbe des letzten Steins, nicht die KI-Farbe. Aus den gespeicherten Brettern abgeleitet (nicht beobachtet, die Untersuchung hat das Zugrecht nicht geprüft) war
  das in 9 der 18 Stellungen Schwarz und in 9 Weiß. Die frühere Fassung dieses Absatzes („immer Schwarz am Zug“) war falsch. Die Ausweitung baut dagegen erst alle schwarzen, dann alle
  weißen Steine auf und stellt die KI-Farbe am Zug her (§3). Ob der Unterschied im Aufbau (Zugreihenfolge, Zugrecht) ein Statusurteil verändert, ist offen; ein Unterschied zwischen beiden
  Auswahlen kann auch daran liegen (Hypothese, mit diesen Daten nicht prüfbar).
- Kein Urteil über die Regel: Wo die Programme uneinig sind, bleibt das Regelurteil offen.

## 9. Entscheidungen (Hazeberry, 08.12.2026)

1. **Umfang:** alle 38 Ketten aufnehmen und Typ A (27) sowie Typ B (11) getrennt ausweisen. Die vier Häufigkeiten der Schutzgründe (13, 4, 9, 1) summieren sich auf 27 und beziehen
   sich auf die 27 Typ-A-Ketten außerhalb von V (§1).
2. **Erhebung:** Fuego und KataGo einheitlich neu erheben. Brettbelegung und Seite am Zug müssen für beide Programme der festgelegten Ausgangsstellung entsprechen (§3); gerade bei der
   alten PWA ist die Seite am Zug entscheidend dafür, ob die Urteile vergleichbar sind. Lässt sich das Zugrecht für eine Stellung nicht verlässlich herstellen oder belegen, gilt das
   Urteil des Programms dort als fehlend; für Fuego darf die technische Frage (direkte Abfrage oder Nachweis über den Aufbau) bis zur Umsetzung offenbleiben.
3. **Ausfallschwelle je Programm:** mehr als ein Viertel der unterschiedlichen Stellungen. Jede Stellung zählt einmal, auch wenn sie mehrere Ketten enthält. Bei 13 bis 15 Stellungen
   greift die Schwelle ab 4 Ausfällen, bei 16 oder 17 ab 5; vier von 16 sind genau ein Viertel und damit zulässig.
4. **Wirkung:** Δ_Kette gegenüber GNU Go neu rechnen und in ganzen Punkten angeben. Scheitert allein die Punktrechnung, bleiben die gültigen Statusurteile auswertbar.
5. **Zusammenstellung:** die 38 und die 81 Ketten nebeneinander darstellen, jeweils mit eigenem Nenner; keine gemeinsame K2b-Quote über 119 Ketten.

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (08.12.2026) gilt für die Vorabfestlegung, ihren Push und die Eröffnung des Dokumentations-PR; über Merge, Umsetzung und Messlauf wird gesondert entschieden. Es erteilt kein
Go für die Umsetzung (Werkzeug, Tests, Workflow), keines für die Rechnung in GitHub Actions und keines für eine Änderung an Zählvorschau, Todeserkennung
oder Spiel.

## 11. Nachtrag: Umsetzung (08.12.2026)

Hazeberry hat am 08.12.2026 das Go für die Umsetzung gegeben (Werkzeug, Tests, Workflow), nach dem Merge der Vorabfestlegung (#475). Das Go für den Messlauf ist
**getrennt**. Umgesetzt, nicht gerechnet. Das Spiel (`index.html`) ist unverändert.

**Dateien.** Werkzeug `auswertung/todeserkennung-ausweitung/lauf.js` (Befehle `einheiten`, `stellung`, `bericht`), Workflow `.github/workflows/todeserkennung-ausweitung.yml`,
Tests `tests/todeserkennung-ausweitung.js` (14 Tests, gegen die GTP-Attrappe `tests/todeserkennung-attrappe.js`; in `tests/run.js` und `tests/README.md`). Das Werkzeug der
Untersuchung (`auswertung/todeserkennung-untersuchung/lauf.js`) ist erweitert und für die Untersuchung unverändert im Verhalten (deren 13 Tests laufen weiter): Aufbau mit
KI-Farbe am Zug, Zugrecht je Lauf, Zustand „zugrecht“ als fehlendes Urteil, die Wirkung als eigener Teil, Titel und Herkunft der Wirkung als Angaben im Bericht.

**Ablauf.** Der Job `einheiten` bestimmt aus `mech.json` und den Stufe-C-Daten die Stellungen (Typ A oder B, kein V, in der Reihenfolge der Stufe-C-Zeilen), schreibt
`einheiten.json` (mit Brett, Tot-Liste von GNU Go, KI-Farbe) und gibt die Nummern als Matrix weiter. Je Stellung und Programm ein Job (Fuego r2038; KataGo v1.18.1, Netz
`b18c384nbt`, Konfiguration aus Lauf 7, Maschinenprotokoll): Aufbau, Brettprüfung, Zugrecht, `final_status_list dead` (KataGo zusätzlich `seki`), zweimal in frischen Prozessen
nacheinander im selben Job. Der Berichtsjob liest die Rohdaten, rechnet mit der `index.html` von `main` und sichert auf `ergebnisse/todeserkennung-ausweitung-lauf<N>`.

**Wie die Festlegungen umgesetzt sind** (wo etwas auszulegen war, steht es hier):
1. **Ausgangsstellung und Zugrecht (§3, §9 Nr. 2).** Aufbau über die Belegung (erst Schwarz, dann Weiß; so seit #477 im Code, in Lauf 1 baute er fälschlich in Punktreihenfolge auf, daher dort fünf Stellungen mit falschem Zugrecht, siehe §12). Hinterlässt er nicht die KI-Farbe am Zug, folgt ein Pass der Gegenfarbe
   (`play <Gegenfarbe> pass`); bei Weiß als KI-Farbe und mindestens einem weißen Stein ist das ein Pass von Schwarz, bei einem Brett nur mit schwarzen Steinen ist Weiß schon am
   Zug. **KataGo:** „Next player“ aus `showboard` muss die KI-Farbe sein. **Fuego:** Wenn `showboard` einen nächsten Spieler liefert, gilt diese Angabe; sonst gilt der Nachweis über
   den Aufbau (alle `play`-Befehle mit „=“ beantwortet, der nächste Spieler ist die Gegenfarbe des letzten); ob Fuego `showboard` kennt, zeigt erst der Lauf. Ergibt sich die falsche
   Farbe oder fehlt der Nachweis, **fehlt das Urteil dieses Programms für die Stellung** (Zustand „zugrecht“, mit Grund, kein Abbruch, kein Ausfall des anderen Programms); es
   zählt zur Ausfallschwelle. Die beiden Programme werden unabhängig beurteilt.
2. **Einheiten (§3).** Stellungen mit Typ A oder B nach `mech.json`, deren Stufe-C-Zeile kein V ist (`flaecheFinalScore` der KI nicht negativ); `mech.json`-Feld `V` muss damit
   übereinstimmen. Jede Kette wird mit der `index.html` von `main` neu bestimmt und gegen `mech.json` verglichen (Farbe, Größe, Eckpunkt je Stellung, gemischte Ketten); Abweichungen und
   Typ A ≠ 27 oder Typ B ≠ 11 sind §6 Nr. 1 (ganzer Lauf). Die Stellungszahl wird nur berichtet.
3. **Ausfallschwelle (§6 Nr. 2, §9 Nr. 3).** `floor(N/4) + 1` bei N Stellungen (13 bis 15: 4, 16 und 17: 5). Als Stellung ohne belegtes Urteil zählen ungleiche Doppelläufe,
   technische Ausfälle, fehlende Dateien und das nicht verlässliche Zugrecht. Danach Einstufung aus den verbleibenden Einzelurteilen (Untersuchung, §11 Nr. 4).
4. **Wirkung (§6 Nr. 3, §9 Nr. 4).** „Δ_Kette gegenüber GNU Go“ je Kette mit `zaehlbestandteile(...).flaeche.stand` (Fläche, Komi 7,5): Stand mit der Tot-Liste der App minus Stand mit
   der Tot-Liste der App, bei der nur diese Kette das Urteil von GNU Go bekommt; ganze Punkte. Eigener Teil „Wirkung“: Stand mit der Tot-Liste von GNU Go muss gleich dem Referenzstand
   der Stufe-C-Zeile sein. Scheitert nur das, ist nur dieser Teil KEIN URTEIL; die Δ-Spalte steht im Bericht dann als „–“, die Statusurteile bleiben auswertbar.
5. **Zusammenstellung (§7, §9 Nr. 5).** Tabelle mit den Kategorien der 81 Ketten (aus dem `ergebnis.json` der Untersuchung, SHA-256
   `6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012`) neben denen der 38 Ketten, je Typ mit eigenem Nenner (Ketten und Stellungen); keine gemeinsame Quote. Das
   `ergebnis.json` aus Lauf 1 der Zählvorschau-Untersuchung wird nicht gelesen.
6. **Seeds.** Fuego 29500000 + Stellungsnummer; KataGo `todeserkennung-katago-ausweitung-<Nr>`.
7. **Gültigkeit je Teil.** Teile: „Eingaben und Bretter“ (ganzer Lauf), „Urteile Fuego“, „Urteile KataGo“, „Kategorien“, „Wirkung“, „Mechanismus“. Der Bericht nennt den Zustand je
   Teil; ist einer ungültig, endet der Lauf mit Exit 1.

**Noch nicht geschehen:** Messlauf. Das Go dafür ist getrennt.

## 12. Ergebnis von Lauf 2 (08.12.2026)

Auf Stand `fb9908f` wurden außerhalb von V 38 Ketten in 17 Stellungen ausgewertet. Für alle fünf Stellungen mit falschem Zugrecht in Lauf 1 liegen nach der Korrektur aus #477 Urteile beider Programme vor. KataGo lieferte 17 von 17, Fuego 16 von 17 Stellungsurteilen. Bei `324|335` scheiterte der Fuego-Download mit HTTP 503. Ein fehlendes Urteil liegt unter der Ausfallschwelle von fünf Stellungen. [Messlauf](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48060051970) · [Fuego-Job](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48060051970/job/147455653759)

| Typ | Ketten | K2b | K3 |
| --- | ---: | ---: | ---: |
| A | 27 | 11 | 16 |
| B | 11 | 10 | 1 |

Bei 18 der 21 K2b-Ketten stimmen GNU Go, Fuego und KataGo gegen die App überein. Bei den drei übrigen (E5, B2 und D1 in `324|335`) tragen GNU Go und KataGo das Urteil. Bei 17 Ketten widersprechen sich die Programme (K3). Innerhalb von V waren alle 81 untersuchten Ketten K2b. Auswahl, Herkunft und teilweise das Zugrecht unterscheiden sich zwischen den Untersuchungen. Die Zahlen beschreiben die Übereinstimmung der Programme in der jeweiligen Auswahl. [Einzelurteile und Schutzgründe](daten/todeserkennung-ausweitung/lauf2/bericht.md)

**Wirkung (§6 Nr. 3).** Bei `41|312` ergab die Nachrechnung mit GNU Gos Tot-Liste −83,5 Punkte bei einem Referenzstand von −54,5. Bei `206|341` waren es +136,5 gegenüber +139,5. Damit gilt für Δ_Kette „KEIN URTEIL“. Der Bericht endet deshalb mit Exit 1. Eingaben und Bretter, Programmurteile, Kategorien und Mechanismus sind gemäß Vorabfestlegung gültig. [Gültigkeit je Teil](daten/todeserkennung-ausweitung/lauf2/bericht.md#gültigkeit-je-teil)

### Ergänzung zu Stellung 16 (Versuch 2)

Der nachgeholte Fuego-Doppellauf zu `324|335` auf `fb9908f` verwendete Seed 29500016. Das gespeicherte Brett stimmt mit Stellung 16 aus Lauf 2 überein. Beide Durchläufe bestätigen Schwarz am Zug und liefern dieselbe Tot-Liste. Nach dem Kriterium aus §3 beurteilt Fuego alle drei weißen Ketten als lebend (E5 mit 11, B2 mit 3 und D1 mit 1 Stein). Die App beurteilt sie ebenfalls als lebend, GNU Go und KataGo als tot. Damit wechseln alle drei Ketten von K2b zu K3. [Job](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48060051970/job/147810464742) · [Rohdaten](daten/todeserkennung-ausweitung/lauf2/ergaenzung/fuego-16.json)

Mit der Ergänzung liegen für alle 17 Stellungen Urteile beider Programme vor. Unter den 38 Ketten außerhalb von V ergeben sich 18 K2b und 20 K3 (Typ A: 8 und 19, Typ B: 10 und 1). Für die Punktwirkung gilt weiterhin §12.
