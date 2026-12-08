<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Todeserkennung der App: Ausweitung der Auswahl auf die Stellungen außerhalb von V (Vorabfestlegung)

**Stand: 08.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 08.12.2026 das Go für diese Vorabfestlegung gegeben und das Thema „Ausweitung der Auswahl“ gewählt. Dieses Doc enthält
Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die Rechnung.
Punkte mit **Vorschlag** sind vor dem Merge zu entscheiden (§9). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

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
- **Andere Schutzgründe:** In V schützt „zwei Augen“ 56 und „Benson + zwei Augen + großes Auge“ 15 der 71 Ketten; außerhalb von V stehen dagegen
  „großes Auge“ allein 13, „zwei Augen + großes Auge“ 4, „zwei Augen“ 9 und „Benson + zwei Augen + großes Auge“ 1 (Differenz der Zahlen für alle
  und für V). Der Schutzgrund „großes Auge“ kommt in der Hauptauswahl der V-Stellungen also nicht allein vor.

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

Das Brett wird aus der Belegung aufgebaut (erst Schwarz, dann Weiß), wie in der Untersuchung. Der Status einer Kette je Programm ist **tot**, wenn alle
Steine in der Tot-Liste stehen, sonst **lebend**. Die Programme laufen nur in GitHub Actions.

## 4. Begriffe

Wie in der Untersuchung (§4 dort): Status der App, Engine-Urteil, K1, K2a (App weicht ab, ein belegtes Urteil, GNU Go), K2b (App weicht ab, mindestens
zwei belegte, alle gleich), K3 (mindestens zwei belegte, voneinander abweichende Urteile; Fehlendes bleibt außer Betracht), „App gemischt“,
„kein Urteil“. **Δ_Kette gegenüber GNU Go**: Schwarzvorsprung (Fläche, Komi 7,5) mit der Tot-Liste der App minus Schwarzvorsprung mit der Tot-Liste der App,
bei der nur diese Kette das Urteil von GNU Go bekommt (Typ A in der Vergleichsliste zusätzlich entfernt, Typ B wieder auf dem Brett).

## 5. Ablauf

1. **Einheiten** aus `mech.json` und den Stufe-C-Zeilen bestimmen; Kettenreproduktion (Eckpunkt, Größe, Typ) gegen `mech.json` mit der `index.html` von `main`.
2. **Urteile erheben** je Stellung und Programm (Doppellauf, feste Seeds); Brettidentität gegen die Stufe-C-Zeile.
3. **Kategorien** je Kette und je Typ; Einzelurteile je Kette, Programme, denen die App folgt, und solche, gegen die sie steht.
4. **Wirkung**: Δ_Kette gegenüber GNU Go je Kette neu rechnen (Methode der Zählvorschau-Untersuchung, §5); je Kategorie Verteilung (Zahl, Null, positiv,
   negativ, Minimum, Median, Maximum, Summe).
5. **Mechanismus**: Schutzgrund × Kategorie aus `mech.json`.

## 6. Gültigkeit

Je Teil nur gültig oder KEIN URTEIL mit Grund; ist ein Teil ungültig, endet der Lauf mit Exit 1, der Bericht entsteht trotzdem.
1. **Eingaben und Bretter (ganzer Lauf):** Prüfsumme falsch; ein Brett der Programme nicht Stein für Stein gleich der Stufe-C-Belegung; die 27 Typ-A- und
   11 Typ-B-Ketten außerhalb von V nicht reproduziert (Eckpunkt, Größe, Typ je Stellung).
2. **Doppelläufe und Ausfallschwelle je Programm (§9 Nr. 3):** wie in der Untersuchung (§6 Nr. 2 dort): Gezählt wird je Stellung; Stellungen ohne belegtes
   Urteil (ungleiche Doppelläufe, technischer Ausfall, fehlende Datei) verlieren das Urteil des Programms; ab der Schwelle entfällt das Programm für die
   gesamte Auswertung. **Nach Ausschluss eines Programms wird jede Kette anhand der verbleibenden belegten Einzelurteile nach §4 eingestuft.** Der Bericht weist
   das fehlende Programm mit Grund aus.
3. **Wirkung (eigener Teil):** Stand mit der Tot-Liste von GNU Go gleich dem Referenzstand der Stufe-C-Zeile in jeder Stellung (wie in Lauf 1); sonst erhält
   nur dieser Teil kein Urteil, Kategorien und Mechanismus bleiben auswertbar.
4. **Kategorien und Mechanismus:** hängen an Nr. 1.

## 7. Bericht und Lesart

- **Urteile:** je Programm Zahl der Stellungen und Ketten mit belegtem Urteil, fehlende mit Grund; je Kette die Einzelurteile von GNU Go, Fuego und KataGo.
- **Vergleich:** K1, K2a, K2b, K3 je Typ A/B (Ketten, Steine); K3, K1 und gegebenenfalls K2a namentlich mit den Urteilen; je Kette, welchen Programmen die App folgt.
- **Wirkung:** „Δ_Kette gegenüber GNU Go“ je Kategorie, K2b getrennt nach Δ = 0 und Δ ≠ 0.
- **Mechanismus:** Kreuztabelle Schutzgrund × Kategorie.
- **Zusammenstellung (nur Darstellung, nicht in den Summen):** die Kategorien der 81 Ketten aus der Untersuchung und der 38 Ketten dieser Ausweitung
  nebeneinander und zusammen (119 Ketten), mit dem Vermerk, dass die Auswahlen verschieden sind (V gegen nicht V).
- **Lesart:** „die Programme sind einig gegen die App“ beschreibt Übereinstimmung der Programme, nicht Richtigkeit. Fuego läuft mit schwacher Suche,
  KataGo mit 1000 Visits; die Stellungen sind Archivstellungen (Auslösestellungen aus Fortsetzungen von Fuego, alter PWA und GNU Go, keine
  Endstellungen von Partien mit Menschen). Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go.

## 8. Grenzen

- Die Stellungen außerhalb von V zeigen keinen Vorzeichenwechsel des Stands; die Wirkung ist hier nur der Punktunterschied. Eine Aussage über die
  Anzeige der Zählvorschau im Spiel folgt daraus nicht.
- Die Herkunft ist gemischt (alte PWA, „GNU Go ohne Vorgabe“); sie ist mit den V-Stellungen (Fuego-Fortsetzungen) nicht vergleichbar, ein Unterschied
  der Ergebnisse kann an der Herkunft liegen (Hypothese, nicht prüfbar mit dieser Auswahl).
- Das Ausgangsurteil auf dem gespeicherten Brett ist kein Urteil nach gespieltem Ende.
- Kein Urteil über die Regel: Wo die Programme uneinig sind, bleibt das Regelurteil offen.

## 9. Vor dem Merge zu entscheiden

1. **Umfang (Vorschlag: alle 38 Ketten, Typ A und Typ B, in den Anfangsstellungen außerhalb von V).** Alternative: nur Typ A (27 Ketten).
2. **Erhebung (Vorschlag: neu für alle Stellungen mit dem Verfahren der Untersuchung, einheitlich).** Alternative: vorhandene Ausgangsurteile aus dem
   Regelurteil mit Fuego und aus Lauf 7 der KataGo-Messung nutzen, soweit Stellung und Brett passen; der Aufbau dort läuft für die alte PWA über die
   Zugfolge, die Seite am Zug kann abweichen, deshalb nicht einheitlich.
3. **Ausfallschwelle je Programm (Vorschlag: mehr als ein Viertel der Stellungen, also ab 4 bei 13 bis 15 Stellungen und ab 5 bei 16 und 17).** Alternative: fest 5.
4. **Wirkung (Vorschlag: Δ_Kette gegenüber GNU Go neu rechnen, als eigener Teil nach §6 Nr. 3).** Alternative: weglassen und nur Kategorien und Mechanismus berichten.
5. **Zusammenstellung (Vorschlag: nur als Darstellung neben den 81 Ketten, nicht in deren Summen).** Alternative: ohne Zusammenstellung.

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (08.12.2026) gilt für die Vorabfestlegung. Es erteilt kein
Go für die Umsetzung (Werkzeug, Tests, Workflow), keines für die Rechnung in GitHub Actions und keines für eine Änderung an Zählvorschau, Todeserkennung
oder Spiel.
