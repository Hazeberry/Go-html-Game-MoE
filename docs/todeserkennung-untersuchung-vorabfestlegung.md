<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Todeserkennung der App: Untersuchung der Einstufungen an der Auswahl (Vorabfestlegung)

**Stand: 08.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 08.12.2026 das Go für diese Vorabfestlegung gegeben. Dieses Doc enthält Vorgaben für die KI-Assistenten;
Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die Rechnung. Punkte mit **Vorschlag**
sind vor dem Merge zu entscheiden (§9). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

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
5. **Begleitfrage (§9 Nr. 6).** Worin unterscheiden sich Vorschau-Liste und `toteSteineAmEnde` an den 5 nicht deckungsgleichen
   Gruppen und den 2 Einheiten mit Abweichung von D?

**Nicht Gegenstand:** welche Einstufung richtig ist (wo die Programme uneinig sind, bleibt das Regelurteil offen); eine Änderung
an Zählvorschau, Todeserkennung oder Spiel; eine neue Schwelle; Territory-Wertung; Spielstärke; Stellungen außerhalb der Auswahl
(§9 Nr. 1). Ein Ergebnis hier ist kein Go für eine Spieländerung.

## 3. Einheiten und Eingaben

**Einheiten.** Die 81 Ketten der Hauptauswahl aus Lauf 1 (`docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json`, Feld
`ketten`: Einheit, Typ, Farbe, Steine, Eckpunkt, Δ_Kette) in den **Anfangsstellungen** der 18 V-Einheiten (`diagnose.anfang.brett`
der Stufe-C-Zeile). Das sind 18 Stellungen. Die beiden Zusatzeinheiten aus Lauf 1 sind nicht Teil der Hauptauswahl und bleiben
getrennt (§9 Nr. 7).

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
4. **Wirkung** (Frage 3): aus Lauf 1 die Δ_Kette je Kette übernehmen; je Kategorie Zahl der Ketten, Δ = 0, positiv, negativ,
   Minimum, Median, Maximum, Summe. Keine neue Zählung der Punkte; die Δ gelten für die Einzelkette gegen GNU Go (Lauf 1, §5) und
   werden nicht auf andere Vergleichslisten umgerechnet.
5. **Mechanismus** (Frage 4): je Kette den Schutzgrund aus `mech.json`; Kreuztabelle Schutzgrund × Kategorie. Beschreibend.
6. **Begleitfrage** (nur bei §9 Nr. 6): an den 5 Gruppen und 2 Einheiten die Steine nennen, die Vorschau-Liste und
   `toteSteineAmEnde` verschieden einstufen.

## 6. Gültigkeit

Nur zwei Zustände je Teil: gültig oder KEIN URTEIL mit Grund; ist ein Teil ungültig, endet der Lauf mit Exit 1, der Bericht entsteht
trotzdem. Je Teil gilt:

1. **Eingaben und Bretter (ganzer Lauf):** Prüfsumme stimmt nicht, oder ein Brett der Programme ist nicht Stein für Stein gleich der
   Stufe-C-Belegung, oder die 81 Ketten und 18 Stellungen aus Lauf 1 werden nicht gefunden.
2. **Doppelläufe (je Programm, je Stellung):** Die beiden Läufe liefern nicht dieselbe Tot-Liste. Dann gibt es für diese Stellung „kein
   Urteil dieses Programms“ (Zustand der Kette, kein Abbruch); ist das bei mehr als einem Viertel der Stellungen eines Programms der
   Fall (Vorschlag, §9 Nr. 5), erhält **dieses Programm** kein Urteil und alles, was auf ihm beruht (K2b, K3), ebenfalls nicht.
3. **Kategorien und Wirkung:** hängen an Nr. 1; fehlt ein Programm ganz, gibt es K1 und K2a gegen GNU Go weiter, K2b und K3 aber
   nicht (kein Urteil, mit Grund).
4. **Begleitfrage:** eigener Teil; ein Fehler dort lässt die übrigen Teile gültig.

## 7. Bericht und Lesart

- **Urteile:** je Programm Zahl der Stellungen und Ketten mit belegtem Urteil; Zahl der Stellungen mit ungleichen Doppelläufen; je
  Kette die belegten Programme (GNU Go, Fuego, KataGo).
- **Vergleich:** K1, K2a, K2b, K3 je Typ A/B (Ketten, Steine); K3 und K2b mit den Urteilen; je Kette, welchen Programmen die App folgt.
- **Wirkung:** je Kategorie Δ_Kette (Zahl, Null, positiv, negativ, Minimum, Median, Maximum, Summe); K2b getrennt nach Δ = 0 und Δ ≠ 0.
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

## 9. Vor dem Merge zu entscheiden

1. **Umfang (Vorschlag: die 81 Ketten der 18 V-Einheiten, Anfangsstellungen).** Alternative: zusätzlich die 26 weiteren Stellungen
   außerhalb von V mit Typ A (13) oder Typ B (6) (laut `kennzahlen.txt`: Typ A in 31 Stellungen, davon 18 in V; Typ B in 13, davon
   7 in V; ob sich beide Gruppen überschneiden, ist hier nicht bestimmt). Sie haben nach dem V-Kriterium keine Vorzeichenwechsel,
   zeigen aber weitere Schutzgründe.
2. **Programme (Vorschlag: Fuego und KataGo, beide mit Doppellauf).** Alternative: nur KataGo (günstiger; K3 und K2b sind dann Aussagen
   über zwei Programme, GNU Go und KataGo, statt über drei).
3. **Urteilsform (Vorschlag: Ausgangsurteil am Brett, ohne Fortsetzung).** Alternative: wie im Regelurteil mit Fortsetzungen und
   Kategorien A/G/K/N/U (deutlich teurer und nur für Regionen definiert, nicht für Ketten).
4. **Wirkung (Vorschlag: Δ_Kette aus Lauf 1 übernehmen, keine neue Zählung).** Alternative: Δ je Kette gegen die Liste des jeweils
   einigen Programms neu rechnen (mehr Rechnung, andere Vergleichsbasis).
5. **Schwelle für „Programm ohne Urteil“ (Vorschlag: mehr als ein Viertel der Stellungen mit ungleichen Doppelläufen).** Alternative:
   jede ungleiche Stellung macht das Programm insgesamt ungültig (wie in Lauf 3 der KataGo-Messung für den ganzen Lauf).
6. **Begleitfrage zu den 5 Gruppen und 2 D-Abweichungen (Vorschlag: ja, als eigener Teil).** Alternative: weglassen.
7. **Zusatzeinheiten aus Lauf 1 (Vorschlag: getrennt und unverändert lassen).** Alternative: die vier schwarzen Steine in 212|337 Ende
   (zwei Ketten) und A18 in 41|312 in die Auswertung aufnehmen, getrennt von den Hauptsummen.

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (08.12.2026) gilt für die
Vorabfestlegung. Es erteilt kein Go für die Umsetzung (Werkzeug, Tests, Workflow), keines für die Rechnung in GitHub Actions und
keines für eine Änderung an Zählvorschau, Todeserkennung oder Spiel.
