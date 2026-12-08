<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Todeserkennung der App: Untersuchung der Einstufungen an der Auswahl (Vorabfestlegung)

**Stand: 08.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 08.12.2026 das Go für diese Vorabfestlegung gegeben. Dieses Doc enthält Vorgaben für die KI-Assistenten;
Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die Rechnung. Die Entscheidungen vom
08.12.2026 stehen in §9. Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Lauf 1 der Untersuchung zur Zählvorschau ([`zaehlvorschau-todeserkennung-vorabfestlegung.md`](zaehlvorschau-todeserkennung-vorabfestlegung.md),
§12) hat den Status der App (`toteSteineAmEnde`) an 81 Ketten der 18 V-Einheiten (71 Typ A, 10 Typ B) mit den vorhandenen
Engine-Urteilen verglichen. Gemessen ist dort:

- Für **alle 81 Ketten liegt nur das Urteil von GNU Go vor**; Fuego und KataGo haben keine Urteile für Stellungen der Hauptauswahl.
  Alle 81 Ketten sind damit K2 „weicht von einem Programm ab“, K3 („Programme uneinig“) ist unmöglich.
- Δ_Kette (Schwarzvorsprung mit App-Liste minus mit GNU-Liste, Fläche, Komi 7,5) liegt zwischen −47 und +33 Punkten, Median 0,
  **9 Ketten mit Δ = 0**; die Wirkung hängt also stark von der Kette ab.
- 5 der 76 Gruppen liegen in Ketten, die nicht Typ A sind (Vorschau-Liste ≠ `toteSteineAmEnde`); bei 2 der 18 Einheiten weicht
  Δ_ges (KI-Sicht) um je 2 Punkte von D ab. Beides ist nicht erklärt.
- Die Mechanismus-Untersuchung ([`zaehlung-mechanismus.md`](zaehlung-mechanismus.md) §6) nennt als Schutzgrund der behaltenen Typ-A-Ketten
  in V „zwei Augen“ (56), „Benson + zwei Augen + großes Auge“ (15); von 27 geschützten Verbänden in V haben 20 nur Regionen mit
  höchstens 2 Punkten (mindestens zwei). Das ist beschreibend, kein Urteil über die Regel.

Was fehlt, ist ein **zweites und drittes Urteil an genau diesen Ketten**. Ohne es lässt sich nicht sagen, ob die Einstufung der
App an den 81 Ketten von mehreren Programmen geteilt wird (K1), von allen Programmen gegen die App gesehen wird (K2 mit
mehreren Urteilen) oder die Programme selbst uneinig sind (K3, Regelurteil offen).

## 2. Fragen

1. **Urteile.** Wie stufen Fuego und KataGo die 81 Ketten der Auswahl ein (tot oder lebend), jeweils am selben Brett wie die App?
2. **Vergleich.** Wie verteilen sich die Ketten auf K1, K2 (mit der Unterteilung in §4) und K3, wenn alle drei Programme
   vorliegen? Wo ist die App allein, wo mit einem Programm, wo gegen alle?
3. **Wirkung.** Welche der Einstufungen, in denen mindestens zwei Programme einig gegen die App stehen, machen für die angezeigte
   Zählung etwas aus (Δ_Kette aus Lauf 1, ganze Punkte), und welche sind folgenlos (Δ = 0)?
4. **Mechanismus, beschreibend.** Welcher Schutzgrund der App (Benson, zwei Augen, großes Auge, offene Grenze) hält die Ketten je
   Kategorie? Gibt es Schutzgründe, bei denen die Programme der App folgen, und solche, bei denen alle gegen sie stehen?
5. **Begleitfrage (eigener Teil, §9 Nr. 6).** Worin unterscheiden sich Vorschau-Liste und `toteSteineAmEnde` an den 5 nicht deckungsgleichen
   Gruppen und den 2 Einheiten mit Abweichung von D?

**Nicht Gegenstand:** welche Einstufung richtig ist (wo die Programme uneinig sind, bleibt das Regelurteil offen); eine Änderung
an Zählvorschau, Todeserkennung oder Spiel; eine neue Schwelle für die Wirkung; Territory-Wertung; Spielstärke; Stellungen außerhalb der Auswahl
(§9 Nr. 1). Ein Ergebnis hier ist kein Go für eine Spieländerung.

## 3. Einheiten und Eingaben

**Einheiten.** Die 81 Ketten der Hauptauswahl aus Lauf 1 (`docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json`, Feld
`ketten`: Einheit, Typ, Farbe, Steine, Eckpunkt, Δ_Kette) in den **Anfangsstellungen** der 18 V-Einheiten (`diagnose.anfang.brett`
der Stufe-C-Zeile). Das sind 18 Stellungen. Die beiden Zusatzeinheiten aus Lauf 1 sind nicht Teil der Hauptauswahl und bleiben
getrennt und unverändert (§9 Nr. 7).

**Eingaben (SHA-256 beim Start des Laufs zu prüfen; die Werte der bestehenden Dateien stehen in
[`zaehlvorschau-todeserkennung-vorabfestlegung.md`](zaehlvorschau-todeserkennung-vorabfestlegung.md) §3):**
- Stufe-C-Rohdaten (`bericht.zip`, `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`): Bretter, Tot-Listen von GNU Go;
- `docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json` (Ketten, Status der App, Δ_Kette): die Eingaben aus Lauf 1 werden
  gelesen, nicht neu gerechnet; ihre SHA-256 steht im Lauf und im Bericht;
- `docs/daten/zaehlung-mechanismus/mech.json` (`3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78`): Schutzgrund je Kette.
- die `index.html` von `main` zu Beginn des Laufs (Commit und SHA-256 festgehalten, durchgehend benutzt), nur für Frage 5.

**Urteile (neu zu erheben):** je Stellung ein Ausgangsurteil (die Tot-Liste am Brett, ohne Fortsetzung) von
- **Fuego** wie im Regelurteil (`docs/zaehlung-regelurteil-vorabfestlegung.md`): schwache Suche, Z0 des ersten Seeds, Doppellauf je Stellung;
- **KataGo** wie in Lauf 7 (`docs/zaehlung-katago-vorabfestlegung.md`, Verfahren „neu“): Netz `b18c384nbt`, 1000 Visits, feste Seeds,
  Doppellauf je Stellung im selben Job, Maschinenprotokoll.

Der Status einer Kette je Programm: **tot**, wenn alle Steine in der Tot-Liste stehen, sonst **lebend** (Seki: lebend), wie in
Lauf 1. Die Programme laufen nur in GitHub Actions.

## 4. Begriffe

- **Status der App**, **Engine-Urteil**, **K1**, **K3** wie in `zaehlvorschau-todeserkennung-vorabfestlegung.md` §4 (K3: mindestens
  zwei belegte, voneinander abweichende Programmurteile; Fehlendes bleibt außer Betracht).
- **K2 wird unterteilt**, weil jetzt mehrere Urteile vorliegen:
  - **K2a**: App weicht ab, **ein** belegtes Urteil (GNU Go);
  - **K2b**: App weicht ab, **mindestens zwei** belegte Urteile, **alle gleich** (die Programme sind einig, die App steht allein);
  - K2 insgesamt = K2a + K2b.
- **App folgt Programm X**: Status der App gleich dem Urteil von X. Je Kette stehen die Programme, denen die App folgt, und die, gegen
  die sie steht (Bericht je Kette).
- **Folgenlos**: Δ_Kette = 0 (aus Lauf 1). Das sagt nichts über die Richtigkeit der Einstufung, nur über die angezeigte Zahl.

Eine Kategorie sagt nichts darüber, wer recht hat.

## 5. Ablauf

1. **Urteile erheben** (Actions, ein Job je Programm oder ein gemeinsamer): Brett je Stellung aus den Stufe-C-Daten laden, das Programm
   fragen, Tot-Liste lesen, Doppellauf. Gleichheit der Brettbelegung Stein für Stein vorab (Brettidentität gegen die Stufe-C-Zeile).
2. **Zuordnung**: für jede der 81 Ketten den Status je Programm aus der gespeicherten Tot-Liste lesen; ist ein Urteil nicht lesbar,
   gilt „kein Urteil dieses Programms“ (kein stillschweigendes „lebend“).
3. **Kategorien** je Kette (K1, K2a, K2b, K3) und je Typ A/B, mit Zahl der Ketten und Steine; K3 und K2b namentlich mit den Urteilen.
4. **Wirkung** (Frage 3): aus Lauf 1 die Δ_Kette je Kette übernehmen (§9 Nr. 4); je Kategorie Zahl der Ketten, Δ = 0, positiv, negativ,
   Minimum, Median, Maximum, Summe. Keine neue Zählung der Punkte. Die Spalte heißt im Bericht ausdrücklich **„Δ_Kette gegenüber GNU Go, Lauf 1“**. Sie misst die
   Änderung des Schwarzvorsprungs, wenn **allein diese Kette** von der App-Einstufung auf die GNU-Go-Einstufung umgestellt wird
   (Lauf 1, §5); sie wird nicht auf andere Vergleichslisten umgerechnet.
5. **Mechanismus** (Frage 4): je Kette den Schutzgrund aus `mech.json`; Kreuztabelle Schutzgrund × Kategorie. Beschreibend.
6. **Begleitfrage** (eigener Teil, §9 Nr. 6): Die beiden Fragen werden **getrennt** berichtet: (a) die 5 Gruppen in Ketten, die nicht
   Typ A sind, mit den Steinen, die Vorschau-Liste und `toteSteineAmEnde` verschieden einstufen; (b) die 2 Einheiten mit Abweichung von D
   (903|306 mit 54 gegen 52 und 179|366 mit 64 gegen 62) mit den Steinen und Punkten, die den Unterschied ausmachen. So bleibt
   nachvollziehbar, ob sich die frühere Gruppenzuordnung und die Abweichungen beim Punktestand jeweils erklären lassen.

## 6. Gültigkeit

Nur zwei Zustände je Teil: gültig oder KEIN URTEIL mit Grund; ist ein Teil ungültig, endet der Lauf mit Exit 1, der Bericht entsteht
trotzdem. Je Teil gilt:

1. **Eingaben und Bretter (ganzer Lauf):** Prüfsumme stimmt nicht, oder ein Brett der Programme ist nicht Stein für Stein gleich der
   Stufe-C-Belegung, oder die 81 Ketten und 18 Stellungen aus Lauf 1 werden nicht gefunden.
2. **Doppelläufe (je Programm, je Stellung; Schwelle §9 Nr. 5):** Die beiden Läufe liefern nicht dieselbe Tot-Liste. Gezählt wird je
   **Stellung** (auch wenn sie mehrere Ketten enthält), von 18 Stellungen je Programm. Bei **1 bis 4** Stellungen mit ungleichen Doppelläufen
   entfällt das Urteil dieses Programms für die jeweils betroffenen Stellungen („kein Urteil dieses Programms“ mit Grund; ein Zustand der
   Kette, kein Abbruch). Ab **5 von 18** entfällt das Programm für die gesamte Hauptauswertung. **Nach Ausschluss eines Programms wird jede Kette anhand
   der verbleibenden belegten Einzelurteile nach §4 eingestuft.** Der Bericht weist das fehlende Programm mit Grund aus. Beispiel: Fällt
   Fuego aus und stimmen GNU Go und KataGo gegen die App überein, bleibt die Kette K2b; widersprechen sich GNU Go und KataGo, ist sie K3.
   Fehlende Urteile werden samt Grund ausgewiesen.
3. **Kategorien und Wirkung:** hängen an Nr. 1. Fällt ein Programm aus (Nr. 2), gilt für jede Kette die Einstufung nach §4 aus den
   verbleibenden belegten Einzelurteilen; bleibt nur GNU Go, ist jede abweichende Kette K2a und K3 gibt es nicht.
4. **Begleitfrage:** eigener Teil; ein Fehler dort lässt die übrigen Teile gültig.

## 7. Bericht und Lesart

- **Urteile:** je Programm Zahl der Stellungen und Ketten mit belegtem Urteil; Zahl der Stellungen mit ungleichen Doppelläufen; **je
  Kette die Einzelurteile** von GNU Go, Fuego und KataGo, damit sichtbar bleibt, welche Programme übereinstimmen und wo sie
  voneinander abweichen; fehlende Urteile mit Grund.
- **Vergleich:** K1, K2a, K2b, K3 je Typ A/B (Ketten, Steine); K3 und K2b mit den Urteilen; je Kette, welchen Programmen die App folgt.
- **Wirkung:** je Kategorie „Δ_Kette gegenüber GNU Go, Lauf 1“ (Zahl, Null, positiv, negativ, Minimum, Median, Maximum, Summe); K2b getrennt nach Δ = 0 und Δ ≠ 0.
- **Mechanismus:** Kreuztabelle Schutzgrund × Kategorie.
- **Lesart:** Eine Aussage der Form „die Programme sind einig gegen die App“ beschreibt Übereinstimmung der Programme, nicht
  Richtigkeit; Fuego läuft mit schwacher Suche, KataGo mit 1000 Visits, die Stellungen sind Archivstellungen (Auslösestellungen aus
  Fortsetzungen von Fuego, alter PWA und GNU Go, keine Endstellungen von Partien mit Menschen). Ob eine Einstufung der App geändert
  werden sollte, ist nicht Gegenstand; das braucht eine eigene Vorabfestlegung und ein Go.

## 8. Grenzen

- Nur 81 Ketten in 18 Stellungen, alle aus Fuego-Fortsetzungen (Typ-A-Auswahl). Die weiteren Stellungen außerhalb von V mit Typ A
  (13 von 31) oder Typ B (6 von 13) sind nicht Teil (§9 Nr. 1).
- Ein Ausgangsurteil ohne Fortsetzung ist ein Urteil am Brett, nicht ein Urteil nach gespieltem Ende (§9 Nr. 3).
- Die Δ aus Lauf 1 gelten je Kette gegen die Liste von GNU Go; für Ketten, bei denen nur Fuego oder KataGo der App folgen, ist das
  die Wirkung gegenüber GNU Go und nicht gegenüber dem Programm, das der App folgt.
- Kein Urteil über die Regel: Wo die Programme uneinig sind, bleibt das Regelurteil offen.

## 9. Entscheidungen (Hazeberry, 08.12.2026)

1. **Umfang:** die 81 Ketten in den 18 V-Stellungen. Damit bleibt die Auswahl direkt mit Lauf 1 vergleichbar.
2. **Programme:** Fuego und KataGo. Je Kette werden die Einzelurteile ausgewiesen, damit sichtbar bleibt, welche Programme
   übereinstimmen und wo sie voneinander abweichen.
3. **Urteilsform:** Ausgangsurteil auf dem gespeicherten Brett. Das beantwortet die Frage nach dem Tot-Status zum Zeitpunkt der
   Zählvorschau; Fortsetzungen sind dafür entbehrlich.
4. **Wirkung:** Δ_Kette aus Lauf 1 übernehmen. Die Spalte heißt ausdrücklich „Δ_Kette gegenüber GNU Go, Lauf 1“. Sie misst die
   Änderung des Schwarzvorsprungs, wenn allein diese Kette von der App-Einstufung auf die GNU-Go-Einstufung umgestellt wird.
5. **Ausfallschwelle je Programm:** mehr als ein Viertel der 18 Stellungen. Bei 1 bis 4 Stellungen mit ungleichen Doppelläufen
   entfällt das Urteil dieses Programms für die jeweils betroffenen Stellungen. Ab 5 von 18 entfällt das Programm für die gesamte
   Hauptauswertung. Gezählt wird je Stellung, auch wenn sie mehrere Ketten enthält. Fehlende Urteile werden samt Grund ausgewiesen.
6. **Begleitfrage:** Die 5 Gruppen und die 2 D-Abweichungen kommen als eigener Teil in die Untersuchung; beide Fragen werden getrennt
   berichtet, damit nachvollziehbar bleibt, ob sich die frühere Gruppenzuordnung und die Abweichungen beim Punktestand jeweils
   erklären lassen.
7. **Zusatzeinheiten aus Lauf 1:** Für die Zusatzeinheiten 41|312 und 212|337 verweist der Bericht auf Lauf 1 und dessen Nachtrag. Beide
   bleiben separat dokumentiert und gehen nicht in die Hauptsumme von 81 Ketten ein. (Ausdrücklich bestätigt von Hazeberry, 08.12.2026.)

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (08.12.2026) gilt für die
Vorabfestlegung, also den Untersuchungsplan. Es erteilt kein Go für die Umsetzung (Werkzeug, Tests, Workflow), keines für die Rechnung in GitHub Actions und
keines für eine Änderung an Zählvorschau, Todeserkennung oder Spiel.

## 11. Nachtrag: Umsetzung (08.12.2026)

Hazeberry hat am 08.12.2026 das Go für die Umsetzung gegeben (Werkzeug, Tests, Workflow), nach dem Merge der Vorabfestlegung (#472).
Das Go für den Rechenlauf ist **getrennt**. Umgesetzt, nicht gerechnet. Das Spiel (`index.html`) ist unverändert.

**Dateien.** Werkzeug `auswertung/todeserkennung-untersuchung/lauf.js` (Befehle `stellung` und `bericht`), Workflow
`.github/workflows/todeserkennung-untersuchung.yml`, Tests `tests/todeserkennung-untersuchung.js` (13 Tests) mit der GTP-Attrappe
`tests/todeserkennung-attrappe.js` (keine Suite; in `tests/run.js` und `tests/README.md`). Im Regelurteil-Werkzeug sind nur `KOPF` und
`SIMS` zusätzlich exportiert, damit Fuego mit denselben Einstellungen läuft.

**Ablauf.** Je Stellung (18, Reihenfolge von Lauf 1) und Programm ein Job (Fuego r2038 wie im Regelurteil; KataGo v1.18.1, Netz
`b18c384nbt`, Konfiguration aus Lauf 7, mit Maschinenprotokoll): Aufbau der Belegung aus den Stufe-C-Daten, Prüfung des Bretts
(Fuego `list_stones`, KataGo `showboard`), `final_status_list dead` (KataGo zusätzlich `seki`), das Ganze zweimal in frischen Prozessen
nacheinander im selben Job. Danach ein Berichtsjob (`bericht`), der die Rohdaten aus den Artefakten liest und auf
`ergebnisse/todeserkennung-untersuchung-lauf<N>` sichert. Nur von `main` aus startbar; der Bericht nennt Commit und SHA-256 der
`index.html`.

**Wie die Festlegungen umgesetzt sind** (wo etwas auszulegen war, steht es hier):
1. **Eingaben (§3).** Neben den Stufe-C-Rohdaten (`bericht.zip`) und `mech.json` ist `docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json`
   mit SHA-256 `f32c6c831be18dd778a451cb4cbde3b133e28093fa2ea67124325fbb2814f843` festgelegt. Aus Lauf 1 werden gelesen: die 18 Einheiten
   (`auswahl.liste`), die 81 Ketten (Typ, Farbe, Größe, Eckpunkt, Status der App, „Δ_Kette gegenüber GNU Go, Lauf 1“) und die zwei
   Abweichungen von D. Der Bericht prüft 18, 81, 71 und 10 und findet jede Kette am Brett über ihren Eckpunkt wieder (Größe
   gleich); das Urteil von GNU Go wird gegen Lauf 1 geprüft. Geschieht das nicht, gilt §6 Nr. 1 (ganzer Lauf).
2. **Aufbau und Seite am Zug.** Das Brett wird aus der Belegung aufgebaut, und zwar **in Punktreihenfolge** (Zeile für Zeile von oben, Schwarz und Weiß gemischt, wie die Endstellungen im
   Regelurteil und in Lauf 7); es wird kein weiterer Zug gespielt. (Berichtigt am 08.12.2026: Die frühere Fassung „erst Schwarz, dann Weiß“ war falsch.) Die Seite am Zug ist damit die, die der
   Aufbau hinterlässt, nicht die KI-Farbe; sie hängt von der Farbe des letzten Steins ab. Aus den gespeicherten Brettern abgeleitet (nicht beobachtet, die Untersuchung hat das Zugrecht nicht
   geprüft) war nach dem Aufbau in 9 der 18 Stellungen Schwarz und in 9 Weiß am Zug.
   Das Ergebnis nennt die KI-Farbe der Stellung (`amZug`) nur zur Dokumentation. Beide Programme bekommen dasselbe.
3. **Urteil.** Fuego: Seed 29400000 + Stellungsnummer, sonst wie im Regelurteil (10 000 Simulationen, deterministisch); Z0 ohne
   Fortsetzung. KataGo: 1000 Visits, Seed `todeserkennung-katago-<Nr>`; nur Tot- und Seki-Liste, **keine Besitzanalyse**, weil für
   den Status einer Kette nicht nötig. Tot ist eine Kette, wenn alle Steine in der Tot-Liste stehen, sonst lebend (§4; teilweise Listung
   zählt als lebend, Seki als lebend).
4. **Doppellauf und Schwelle (§6 Nr. 2, §9 Nr. 5).** Gleich heißt gleiche Tot-Liste (KataGo auch gleiche Seki-Liste). Als „Stellung ohne
   belegtes Urteil“ zählen ungleiche Doppelläufe, **ebenso technische Ausfälle und fehlende Ergebnisdateien** (Auslegung: Die
   Festlegung nennt nur ungleiche Doppelläufe; ein Ausfall hätte sonst keine Folge für die Schwelle). Ab 5 von 18 entfällt das Programm
   für die gesamte Hauptauswertung: Der Teil „Urteile <Programm>“ erhält KEIN URTEIL und der Lauf wird rot; die Ketten werden aus
   den verbleibenden Einzelurteilen eingestuft (§6 Nr. 2, Satz nach der Präzisierung). Bei 1 bis 4 bleibt der Teil gültig; das Urteil
   fehlt nur für die betroffenen Stellungen, mit Grund.
5. **Kategorien.** K1, K2a, K2b, K3 wie §4; zusätzlich „App gemischt“ (die App stuft die Kette teils tot, teils lebend ein, und die
   Programme sind nicht uneinig) und „kein Urteil“ (kein belegtes Urteil). Je Kette stehen die Einzelurteile und die Programme, denen
   die App folgt oder gegen die sie steht.
6. **Wirkung und Mechanismus.** „Δ_Kette gegenüber GNU Go, Lauf 1“ wird je Kategorie als Verteilung ausgewiesen (Zahl, Null, positiv,
   negativ, Minimum, Median, Maximum, Summe), K2b zusätzlich nach Null und Nicht-Null. Der Schutzgrund kommt aus `mech.json`
   (Typ A: Benson, zwei Augen, großes Auge, offene Grenze, oder „kein Verband“; Typ B: „App tot, kein Verband“); Kreuztabelle
   Schutzgrund × Kategorie.
7. **Begleitfrage.** Eigener Teil, an die `index.html` von Lauf 1 gebunden (andere SHA-256: Teil ungültig, übrige Teile unberührt). (a)
   Gruppen: Die Zerlegung wie in Lauf 1 (Vorschau-Variante „mit“ oder „nur“ gegen die Tot-Liste von GNU Go); die Gruppen in Ketten, die
   nicht Typ A sind, mit Steinen, Status von App, GNU Go und Vorschau und den Steinen, die Vorschau-Liste und `toteSteineAmEnde`
   verschieden einstufen; erwartet sind 5. (b) Die zwei Einheiten mit Abweichung von D: die Steine mit verschiedener Einstufung, Stand
   mit der Vorschau-Liste und mit der Liste der App; „erklärt“ heißt: Der Punktunterschied (KI-Sicht) ist gleich der Lücke D − Δ_ges aus
   Lauf 1. Weichen die Zahlen von Lauf 1 ab, ist der Teil ungültig. Zusätzlich je Einheit Steinzahl und Punktunterschied.
8. **Zusatzeinheiten (§9 Nr. 7).** Nicht Teil; die Entscheidung ist von Hazeberry bestätigt (Wortlaut in §9 Nr. 7).
9. **Gültigkeit je Teil (§6).** Teile: „Eingaben und Bretter“ (ganzer Lauf), „Urteile Fuego“, „Urteile KataGo“, „Kategorien und
   Wirkung“, „Mechanismus“, „Begleitfrage“. Der Bericht nennt den Zustand je Teil; ist einer ungültig, endet der Lauf mit Exit 1.

**Noch nicht geschehen:** Rechenlauf. Das Go dafür ist getrennt.

## 12. Nachtrag: Ergebnis Lauf 1 (08.12.2026)

Lauf: [Run 48037413521](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48037413521) (`todeserkennung-untersuchung.yml`, Lauf 1) auf `main` mit
Commit `e0f9640124211cc81b68b5decfd1c144d5be0a63`, `index.html` mit SHA-256 `05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`
(dieselbe wie in Lauf 1 der Zählvorschau-Untersuchung). Veröffentlicht sind der **unveränderte** Laufbericht und die zugehörigen Rohdaten
aus dem Ergebnisbranch `ergebnisse/todeserkennung-untersuchung-lauf1` (Kopf `e35824f324d6be95127d7bf347a03a672a72b884`) unter
`docs/daten/todeserkennung-untersuchung/lauf1/`: `bericht.md`, `ergebnis.json`, `rohdaten.tar.gz` (Urteile von Fuego und KataGo je
Stellung mit beiden Läufen, Maschinenprotokolle). Das Spiel ist unverändert; Umsetzung und Lauf stehen unter §11.

**Gültigkeit.** Alle sechs Teile gültig (Eingaben und Bretter, Urteile Fuego, Urteile KataGo, Kategorien und Wirkung, Mechanismus,
Begleitfrage); alle drei Eingabe-Prüfsummen gleich den festgelegten. Fuego und KataGo haben für alle 18 Stellungen ein belegtes Urteil,
keine ungleichen Doppelläufe, die Ausfallschwelle kam nicht ins Spiel. KataGo-Jobs auf fünf CPU-Modellen (AMD EPYC 9V74 und 7763, Intel Xeon
6975P-C und 6973P-C, Platinum 8573C).

**Vergleich.** Alle 81 Ketten sind K2b: Typ A 71 Ketten (362 Steine), Typ B 10 Ketten (80 Steine). Bei jeder Kette sind GNU Go, Fuego
und KataGo einig und die App steht allein gegen alle drei (Typ A: die Programme tot, die App lebend; Typ B: die Programme lebend, die
App tot). K1, K2a und K3 kommen nicht vor; die App folgt bei keiner Kette einem Programm. Eine Uneinigkeit der Programme, bei der das
Regelurteil offen bliebe, gibt es an diesen 81 Ketten nicht.

**Wirkung** („Δ_Kette gegenüber GNU Go, Lauf 1“, aus Lauf 1 übernommen, nicht neu gerechnet). Da alle 81 Ketten in K2b liegen, ist die
Verteilung die von Lauf 1: Minimum −47, Median 0, Maximum +33, Summe −138; 9 Ketten mit Δ = 0, 38 positiv, 34 negativ. Die 9 folgenlosen
Ketten haben dieselbe Einstufung gegen alle drei Programme, ändern die angezeigte Zahl aber nicht.

**Mechanismus** (beschreibend). Schutzgrund der Typ-A-Ketten: „zwei Augen“ 56, „Benson + zwei Augen + großes Auge“ 15; die 10
Typ-B-Ketten haben keinen Verband. Programme, die der App bei einem Schutzgrund folgen, gibt es nicht.

**Begleitfrage** (getrennt).
- **(a) Die 5 Gruppen** in Ketten, die nicht Typ A sind: In 903|306 (2 Gruppen) und 179|366 (3 Gruppen) halten App und GNU Go die ganze
  Kette für tot, die Vorschau führt sie als lebend; beide Einheiten haben die Vorschau-Variante „nur“.
- **(b) Die 2 Abweichungen von D** sind genau diese beiden Einheiten (903|306: 54 gegen 52; 179|366: 64 gegen 62). Vorschau-Liste und
  `toteSteineAmEnde` stufen dort 15 bzw. 39 Steine verschieden ein; der Punktunterschied von je 2 (KI-Sicht) ist gleich der Lücke
  D − Δ_ges aus Lauf 1, die Lücken sind damit erklärt. In den übrigen 16 Einheiten ist die Variante „mit“ und der Unterschied 0.
  Warum die Vorschau in den beiden Einheiten die Variante „nur“ nimmt, ist nicht untersucht.

**Zusatzeinheiten.** Für 41|312 (A18) und 212|337 (S3–S4–T4 und T2) gilt der Nachtrag „Ergebnis Lauf 1“ in
[`zaehlvorschau-todeserkennung-vorabfestlegung.md`](zaehlvorschau-todeserkennung-vorabfestlegung.md) §12 samt der lokalen Kontrolle der
Endstellung 212|337. Beide bleiben separat dokumentiert und gehen nicht in die Hauptsumme von 81 Ketten ein (§9 Nr. 7). Der unveränderte
Laufbericht dieser Untersuchung führt sie nicht auf; der Verweis steht in §9 Nr. 7 und hier.

**Lesart.** Eine Aussage der Form „die Programme sind einig gegen die App“ beschreibt Übereinstimmung der Programme, nicht Richtigkeit.
Das Ergebnis ist einheitlich (81 von 81 Ketten mit denselben drei Urteilen); es besagt, dass die Programme bei diesen Ausgangsurteilen
übereinstimmen, nicht, dass die App falsch liegt. Zu beachten sind die Auslegungen aus §11 (Aufbau über die Belegung, Seite am Zug, KataGo
nur Tot- und Seki-Liste), die schwache Suche von Fuego und die Archivstellungen. Eine Folge für Zählvorschau oder Todeserkennung braucht
eine eigene Vorabfestlegung und ein Go; dieses Doc und dieser Nachtrag erteilen keines.
