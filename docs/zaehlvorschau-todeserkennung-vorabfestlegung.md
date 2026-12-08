<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählvorschau: Einstufung toter Steine gegen die Engine-Urteile und ihre Auswirkung auf den Spielstand (Vorabfestlegung)

**Stand: 08.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Die drei Teile der Untersuchung (Auswahl, Vergleich, Auswirkung) hat Hazeberry am 08.12.2026 vorgegeben. Dieses Doc enthält
Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die
Rechnung. Die Entscheidungen vom 08.12.2026 stehen in §9. Ergebnisse kommen als Nachtrag darunter. Das Spiel
bleibt unverändert.

## 1. Anlass

- `docs/passregel-vorsprung.md` §9: In den 18 Einheiten der Fläche mit Vorzeichenwechsel (V) beträgt die Differenz zwischen der
  Zählvorschau und dem Referenzstand zusammen 1135 Punkte, davon 864 aus Steinen mit verschiedenem Urteil und 271 aus Gebiet mit
  anderem Besitz. Das sind 84 Gruppen: **76**, die GNU Gos Tot-Liste als tot führt und die Vorschau nicht entfernt (alle in der
  Farbe der KI), und 8 umgekehrt (alle in der Farbe des Gegners). Die Zahlen sind von Hand aus Logzeilen gezählt.
- `docs/zaehlung-mechanismus.md` §6: Maschinell gezählt sind es in denselben 18 Einheiten **71** Ketten Typ A (GNU tot, App behält)
  und **10** Ketten Typ B (umgekehrt). Beide Zählungen sind **nicht abgeglichen** (§6.7 dort).
- Die Todeserkennung der App selbst ist bisher nicht geprüft. Für zwei Stellungen liegen mehrere Engine-Urteile vor: **A18 in
  41|312** (Anfangsstellung; GNU Go tot, Fuego lebend, KataGo tot) und **S4, T4, S3, T2 in 212|337** (Endstellung; GNU Go lebend,
  Fuego tot, KataGo tot); `docs/zaehlung-katago-vorabfestlegung.md`, Nachtrag „Ergebnis Lauf 7“, F1.
- Offen: Welche der abweichenden Einstufungen machen für den angezeigten Spielstand tatsächlich etwas aus, und wo sind sich die
  Programme selbst uneinig?

## 2. Fragen (Vorgabe Hazeberry, 08.12.2026)

1. **Auswahl.** Die 76 strittigen Gruppen sind der Ausgangspunkt. Die Zugehörigkeit von A18 in 41|312 und der vier schwarzen Steine
   in 212|337 zur Auswahl wird **ausdrücklich ausgewiesen**.
2. **Vergleich.** Je Kette: der Status der App auf dem gespeicherten Brett gegen die vorhandenen Engine-Urteile. Wo die
   Programme uneinig sind, bleibt das Regelurteil offen.
3. **Auswirkung.** Auf demselben Brett mit derselben Flächenregel: um wie viele Punkte ändert sich die Zählvorschau, wenn
   ausschließlich die Tot-Liste gewechselt wird? So wird sichtbar, welche Einstufungen für den angezeigten Spielstand etwas
   ausmachen.

**Nicht Gegenstand:** eine Änderung an Zählvorschau, Todeserkennung oder Spiel; ob die App oder ein Programm richtig einstuft
(wo die Programme uneinig sind, bleibt das Regelurteil offen, §4); Territory-Wertung (§9 Nr. 4); Spielstärke.

## 3. Einheiten und Eingaben

**Auswahl.** Die 18 V-Einheiten (Fläche) der Stufe-C-Daten. Einheit der Auswertung ist die **Kette** (zusammenhängende Steine
gleicher Farbe, wie in `docs/zaehlung-mechanismus.md`): 71 Typ A und 10 Typ B. Zum Abgleich mit den **76 und 8 Gruppen** aus
`docs/passregel-vorsprung.md` §9 reproduziert die Rechnung auch die Zerlegung in Gruppen (`passregel-vorsprung.js`, Gruppen gleicher
Farbe und gleicher Richtung der Abweichung). Die Zuordnung der Ketten zu den Gruppen wird **für beide Mengen getrennt** ausgewiesen:
die 76 (GNU Go tot, Vorschau behält) gegen die 71 Ketten Typ A, die 8 (umgekehrt) gegen die 10 Ketten Typ B. Fallen Ketten- und
Gruppenzahl auseinander, **dokumentiert der Bericht, welche Zuordnungen die Differenz erklären** (z. B. mehrere Ketten in einer
Gruppe, eine Kette über mehrere Gruppen, Variante „mit“ oder „nur“, Zerlegung nach Richtung); was sich nicht erklären lässt, bleibt als
„nicht abgeglichen“ stehen. Die Zahlen werden nicht angeglichen.

**Zusatzeinheiten, ausdrücklich ausgewiesen.** Beide Stellungen sind **nicht Teil der 76 (und der 71)**; sie werden getrennt
mitgeführt, damit alle vorhandenen Engine-Urteile in die Tabelle kommen:
- **41|312, Anfangsstellung** (alte PWA, `diagnose.anfang`): V ist dort falsch (die alte PWA hat keine V-Einheit). Nach den
  gespeicherten Kennzahlen (`docs/daten/zaehlung-mechanismus/mech.json`, Eckpunkt 19 = A18) ist A18 die **einzige Typ-A-Kette** dieser
  Stellung: ein schwarzer Stein, GNU Go tot, von der App behalten, im Verband mit einer Benson-lebenden Kette (90 Steine). A18 ist also
  Typ A, aber nicht in V und damit **nicht in den 76**.
- **212|337, Endstellung** (Belegung, wie im Regelurteil): Die Auswahl enthält 212|337 als **Anfangsstellung** (V wahr; 6 Ketten
  Typ A, alle schwarz, und 1 Kette Typ B, weiß, Eckpunkt J19). Nach den Eckpunkten liegt keine dieser Ketten bei S4, T4, S3 oder T2; die
  vier Steine gehören zur **Endstellung**, die in der Auswahl nicht vorkommt. Auch sie sind **nicht in den 76**.
- **Reihenfolge:** Für die Zusatzeinheiten (die KataGo-Fälle) wird **zuerst geprüft, welche der Ketten bereits zur Hauptauswahl
  gehören**. Nur zusätzliche Ketten bekommen **eigene Ergebniszeilen** und gehen **nicht** in die Hauptsummen ein; gehört eine Kette
  doch zur Hauptauswahl, steht sie dort und wird in der Zusatztabelle nur verwiesen.
- Beides ist hier aus den gespeicherten Eckpunkten gelesen. Die Rechnung belegt es an den vollständigen Koordinaten der Ketten
  (Spalte „in der Auswahl: ja/nein“ mit Grund) und meldet jede Abweichung von dieser Lesart.

**Engine-Urteile (Tot-Listen), je Einheit:**
- GNU Go (`final_status_list dead`): für alle Stellungen aus den Stufe-C-Daten; Seki als eigenes Urteil mitgeführt, im Vergleich
  zählt Seki wie in der KataGo-Messung als lebend.
- Fuego (Ausgangsurteil Z0 des Regelurteils, erster Seed) und KataGo (Lauf 7): für die beiden Zusatzeinheiten und für jede Kette der
  Hauptauswahl, für die ein Urteil vorliegt. **Regel (für §3, §4 und §8 gleich):** Ein vorhandenes Urteil von Fuego oder KataGo zählt
  für eine Kette, wenn **Partie, Zeitpunkt und Brettbelegung** des Urteils mit der Auswahlstellung übereinstimmen (Stein für Stein
  verglichen) und sich der **Status der konkreten Kette aus den gespeicherten Daten ablesen lässt**. Fehlt eines davon, gilt für diese
  Kette „kein Urteil dieses Programms“; das ist weder „lebend“ noch „tot“. Der Bericht nennt **je Kette die verwendeten Programme**
  (GNU Go, Fuego, KataGo, je Urteil oder „keines“) und zählt die Ketten mit einem, zwei und drei Programmen.

**Eingaben (SHA-256):**
- `docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip`: `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`
- `docs/daten/zaehlung-punkte/lauf1/ergebnis.json`: `28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a`
- `docs/daten/zaehlung-regelurteil/lauf1/rohdaten.tar.gz` (Fuego): `ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2`
- `docs/daten/zaehlung-katago/lauf7/rohdaten.tar.gz` (KataGo): `717fea7b8fe71918cf4e5e837f2ca63a5af2b6ae6b08abb1a6a41a8b42c5c07f`
- die `index.html` von `main` **zu Beginn der Rechnung** (§9 Nr. 2): Der Lauf hält den **vollständigen 40-stelligen Commit** und die
  SHA-256 der Datei fest und verwendet diesen Stand **durchgehend** (kein Wechsel im Lauf). Stand der Vorabfestlegung: `05a04a9a…`
  (die Mechanismus-Untersuchung benutzte `d3bcb1cc…`); maßgeblich ist der im Lauf festgehaltene Wert.

## 4. Begriffe

- **Status der App** einer Kette: Ergebnis von `toteSteineAmEnde` auf dem gespeicherten Brett, also dieselbe Funktion, die
  Zählvorschau und Schlusszählung benutzen. **tot**, wenn alle Steine der Kette in der Tot-Menge der App liegen; **lebend**, wenn keiner;
  **gemischt**, sonst (wird gemeldet).
- **Engine-Urteil** einer Kette: tot, wenn alle Steine in der Tot-Liste des Programms stehen, sonst lebend (Seki: lebend).
- **Kategorie je Kette:**
  - **K1** – Status der App gleich allen vorhandenen Engine-Urteilen;
  - **K2** – Status der App weicht ab, **alle vorhandenen Engine-Urteile sind gleich** (bei nur einem Urteil, GNU Go, ausdrücklich
    „gegen ein Programm“);
  - **K3** – **die Programme sind uneinig**: **das Regelurteil bleibt offen**, unabhängig vom Status der App. **K3 liegt vor, wenn
    mindestens zwei belegte Programmurteile für dieselbe Kette voneinander abweichen. Fehlende Urteile bleiben bei diesem Vergleich
    außer Betracht.**
- Eine Kategorie sagt nichts darüber, wer recht hat; sie beschreibt Übereinstimmung.

## 5. Auswirkung auf den Spielstand

Brett, Flächenregel, Komi 7,5 und Zählfunktion wie in `docs/passregel-vorsprung.md` §9 (Schritt 2): nur die **Tot-Liste** wird
gewechselt. **Maß:** vorzeichenbehaftete Differenz in ganzen Punkten. **Vorzeichen (festgelegt):**
Δ = Schwarzvorsprung mit der Tot-Liste der App − Schwarzvorsprung mit der Vergleichs-Tot-Liste. Positiv heißt: Mit der Liste der App
steht Schwarz besser als mit der Vergleichsliste. Die Größen aus `passregel-vorsprung.md` §9 (Stand aus Sicht der KI, D) werden dazu in
Schwarzvorsprung umgerechnet; die Umrechnung steht im Bericht. **Null Punkte werden ausgewiesen**: Ein abweichender Tot-Status kann für
den Punktestand folgenlos bleiben.
- **Gesamt je Einheit:** Δ_ges = Schwarzvorsprung(Tot-Liste der App) − Schwarzvorsprung(Tot-Liste von GNU Go). Kontrolle gegen die Differenz D aus §9
  (Einheit für Einheit); Abweichungen werden gemeldet.
- **Je Kette einzeln:** Δ_Kette = Schwarzvorsprung(App-Liste) − Schwarzvorsprung(App-Liste, bei der nur diese Kette das Urteil von GNU Go
  bekommt). Für Typ A heißt das: die Kette wird in der Vergleichsliste zusätzlich entfernt; für Typ B: wieder auf das Brett gelegt. Die Summe der Δ_Kette wird neben Δ_ges
  gestellt; der Unterschied (Wechselwirkung, Gebiet mit anderem Besitz) wird ausgewiesen und nicht verteilt.
- **Zusatzeinheiten:** Schwarzvorsprung mit der Tot-Liste von GNU Go, Fuego und KataGo und mit der Liste der App, als Tabelle; je Paar
  (App gegen Programm) Δ in Punkten nach demselben Vorzeichen.
- „Etwas ausmachen“ wird **beschreibend** berichtet: Δ in Punkten, Zahl der Ketten mit Δ = 0, Verteilung (Minimum, Median, Maximum), und
  ob sich das Vorzeichen des Stands ändert (Schwarzvorsprung < 0 gegen ≥ 0, im Bericht mit Komi 7,5 benannt). Es gibt keine Schwelle, ab der eine Einstufung „zählt“.

## 6. Gültigkeit

Je Teil (F1 Auswahl, F2 Vergleich, F3 Auswirkung, Zusatzeinheiten) nur zwei Zustände: gültig oder KEIN URTEIL mit Grund. Eine verletzte
Bedingung nimmt nur den Teil, für den sie festgelegt ist; der Bericht nennt den Zustand je Teil. Ist irgendein Teil ungültig, wird der
Lauf rot.
1. **Prüfsumme oder Brettidentität:** eine Eingabe-Prüfsumme (§3) stimmt nicht oder ein Brett gleicht nicht der Belegung der
   Stufe-C-Daten. **Der gesamte Lauf erhält kein Urteil.**
2. **Kettenreproduktion:** Die Zählung der Ketten wird nicht reproduziert: 98 Ketten Typ A in 31 und 21 Ketten Typ B in 13 der 563
   Stellungen, in V 71 und 10 (`docs/daten/zaehlung-mechanismus/kennzahlen.txt`). Gleiche Summen allein belegen **keine identischen
   Ketten**: Der Bericht legt die Reproduktion der früheren Kettenzahlen ausdrücklich vor (je Stellung Zahl und Eckpunktliste gegen
   `mech.json`). Weicht die benutzte `index.html` ab, steht jede abweichende Stellung im Grund. **Auswahl, Vergleich und
   Punkteauswirkung erhalten kein Urteil, soweit sie auf diesen Ketten beruhen.**
3. **Referenzstand der Punktrechnung:** Stand mit der Tot-Liste von GNU Go gleich dem Referenzstand in 18 von 18 V-Einheiten (Rest 0, wie
   in §9 Schritt 2) ist nicht erfüllt. **Nur F3 erhält kein Urteil**, einschließlich Δ_ges, Δ_Kette und der daraus abgeleiteten
   Angaben. F1 und F2 bleiben bei bestandenen Prüfungen 1 und 2 auswertbar.
4. **Zusatzeinheit:** eine Tot-Liste ist nicht lesbar, oder A18 bzw. einer der vier Steine steht nicht auf dem Brett. **Nur die
   betroffene Zusatzeinheit erhält kein Urteil.**

Dass die 76 und die 71 nicht übereinstimmen, macht den Lauf nicht ungültig; es steht im Bericht (§3).

## 7. Bericht und Lesart

- **Auswahl:** 76/8 Gruppen und 71/10 Ketten nebeneinander; die beiden Zusatzeinheiten mit der ausdrücklichen Angabe „in der Auswahl:
  nein“ und dem Grund.
- **Vergleich:** Kategorien K1 bis K3 je Typ A und Typ B (Zahl der Ketten, Zahl der Steine); K3 mit den Urteilen der Programme.
- **Auswirkung:** Δ je Einheit, Δ je Kette (Verteilung, Liste der größten), Wechselwirkung, Vorzeichenwechsel; Tabelle der Zusatzeinheiten.
- **Lesart:** Δ beschreibt, wie sich die **Anzeige** der Zählvorschau ändern würde, nicht, welche Einstufung richtig ist. Wo die Programme
  uneinig sind (K3), bleibt das Regelurteil offen. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung
  und ein Go.

## 8. Grenzen

Archivstellungen (Auslösestellungen aus Fortsetzungen von Fuego, alter PWA und GNU Go, keine Endstellungen von Partien mit Menschen).
Für die 81 Ketten der Auswahl liegt das Urteil von GNU Go vor. Urteile von Fuego und KataGo gehen nach der Regel in §3 ein, wenn sie
passen; **welche Ketten das betrifft, steht erst im Bericht** (je Kette die verwendeten Programme), nicht in dieser Vorabfestlegung. Eine
Kette mit nur einem Urteil kann nicht „Programme uneinig“ (K3) sein (§4). Die Urteile beruhen auf den Suchstärken der Messungen. Die Ketten der Typ-A-Auswahl stammen aus Fuego-Fortsetzungen.

## 9. Entscheidungen (Hazeberry, 08.12.2026)

1. **Einheit ist die Kette.** Die Zuordnung zu den früher berichteten 76 und 8 Gruppen wird für beide Mengen getrennt ausgewiesen. Fallen
   Ketten- und Gruppenzahlen auseinander, dokumentiert der Bericht, welche Zuordnungen die Differenz erklären (§3).
2. **App-Status aus der `index.html` von `main` zu Beginn der Rechnung.** Der Lauf hält den vollständigen Commit und den SHA-256 der Datei
   fest und verwendet diesen Stand durchgehend. Die Datei hat sich seit der Mechanismus-Untersuchung geändert (`05a04a9a…` gegenüber
   `d3bcb1cc…`); die Reproduktion der früheren Kettenzahlen gehört ausdrücklich in den Bericht, gleiche Summen allein belegen keine
   identischen Ketten (§6 Nr. 2).
3. **Zusatzeinheiten separat.** Für die KataGo-Fälle wird zuerst geprüft, welche Ketten bereits zur Hauptauswahl gehören; zusätzliche
   Ketten bekommen eigene Ergebniszeilen und gehen nicht in die Hauptsummen ein (§3).
4. **Nur Flächenzählung.** Die elf Territory-Einheiten bleiben außerhalb der Auswertung.
5. **Maß:** vorzeichenbehaftete Differenz in ganzen Punkten, ohne Schwelle. Δ = Schwarzvorsprung mit App-Tot-Liste − Schwarzvorsprung mit
   Vergleichs-Tot-Liste. Auch null Punkte werden ausgewiesen (§5).

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (08.12.2026) gilt für die
Vorabfestlegung, also den Untersuchungsplan; über die Rechnung und über eine mögliche Änderung am Spiel wird getrennt entschieden. Es erteilt kein Go für Umsetzung (Werkzeug,
Tests, Workflow), keines für die Rechnung in GitHub Actions und keines für eine Änderung an Zählvorschau, Todeserkennung oder Spiel.

## 11. Nachtrag: Umsetzung (08.12.2026)

Hazeberry hat am 08.12.2026 das Go für die Umsetzung gegeben (Werkzeug, Tests, Workflow), nach dem Merge von #469. Das Go für den
Rechenlauf ist **getrennt** und gilt erst, wenn die Umsetzung geprüft, die CI grün und der Stand auf `main` gemergt ist; dann ist
keine weitere Rückfrage nötig. Umgesetzt, nicht gerechnet. Das Spiel (`index.html`) ist unverändert.

**Dateien.** Werkzeug `auswertung/zaehlvorschau-todeserkennung/lauf.js`, Workflow `.github/workflows/zaehlvorschau-todeserkennung.yml`,
Tests `tests/zaehlvorschau-todeserkennung.js` (17 Tests, an künstlichen Stellungen; in `tests/run.js` und `tests/README.md`).

**Ablauf des Workflows.** Nur von `main` aus startbar. Zu Beginn werden der **vollständige Commit** (muss der Kopf von `origin/main`
sein) und die **SHA-256 der `index.html`** festgehalten und in die Zusammenfassung geschrieben; der Lauf benutzt genau diese Datei,
am Ende wird erneut geprüft, dass sie unverändert ist und der Bericht dieselbe SHA-256 nennt. Eingaben (Stufe-C-Rohdaten, Rohdaten
von Fuego und KataGo) kommen aus dem Repository und werden gegen die Prüfsummen aus §3 geprüft. Ergebnisse: Branch
`ergebnisse/zaehlvorschau-todeserkennung-lauf<N>`, Verzeichnis `docs/daten/zaehlvorschau-todeserkennung/lauf<N>/` (`ergebnis.json`,
`bericht.md`). Ist ein Teil ungültig, wird der Job nach dem Sichern rot.

**Wie die Festlegungen umgesetzt sind** (wo etwas auszulegen war, steht es hier):
1. **Einheit und Zuordnung.** Ketten Typ A/B wie in `mechanismus.js` (Typ A: GNU Go ganz tot, App lebend; Typ B umgekehrt; teilweise
   abweichende Ketten werden als „gemischt“ gezählt). Die Gruppen werden wie in `passregel-vorsprung.js` gebildet (Vorschau-Variante
   „mit“ oder „nur“ gegen die Tot-Liste von GNU Go) und je Richtung getrennt den Ketten zugeordnet; der Bericht schlüsselt auf,
   welche Gruppen deckungsgleich mit einer Kette sind und warum die übrigen es nicht sind.
2. **Reproduktion (§6 Nr. 2).** Verglichen wird je Stellung mit `mech.json` (Farbe, Größe und Eckpunkt jeder Kette, V), dazu die
   Summen aus §6. `mech.json` ist als fünfte Eingabe mit SHA-256 `3ae6535320f151254d1a2d5b3986a41e9a6d4616cc08e31d5ae25a1b32405e78`
   festgelegt. Gemischte Ketten, die es in `mech.json` nicht gibt, gelten als Abweichung.
3. **Engine-Urteile (§3).** Fuego: Ausgangsurteil Z0 des ersten Seeds (`tot0`); KataGo: Tot-Liste des Laufs 7, nur wenn beide
   Durchläufe gleich sind. Ein Urteil zählt nur bei gleicher Partie, gleichem Zeitpunkt und Stein für Stein gleichem Brett. Eine
   Kette ist „tot“, wenn alle Steine in der Liste stehen, sonst „lebend“ (§4). Zusätzlich gilt §6 Nr. 1 für diese Daten: ist eines
   ihrer Bretter ungleich der Belegung der Stufe-C-Daten, erhält der ganze Lauf kein Urteil. Ein kurzer Funktionstest vor der
   Rechnung: alle 14 Bretter von Fuego und von KataGo sind gleich den Stufe-C-Brettern.
4. **`ergebnis.json` der Punktklassen (§3).** Wird nur auf die Prüfsumme geprüft, nicht gelesen: Die Rohdaten der Programme tragen
   ihre Bretter selbst.
5. **Maß (§5).** Schwarzvorsprung ist `zaehlbestandteile(...).flaeche.stand` (Fläche, Komi 7,5) mit der jeweiligen Tot-Liste. Δ_ges,
   Δ_Kette und die Zusatztabelle nutzen das Vorzeichen aus §5. Die Kontrolle gegen D rechnet die Zählvorschau der verwendeten
   `index.html` neu und stellt Δ_ges (aus Sicht der KI) neben D; Abweichungen und die Summe (früher 1135) stehen im Bericht und machen den
   Lauf nicht ungültig. Vorzeichenwechsel: Schwarzvorsprung < 0 gegen ≥ 0, Komi 7,5 benannt.
6. **Gültigkeit je Teil (§6).** Nr. 1: ganzer Lauf. Nr. 2: F1, F2, F3. Nr. 3: nur F3. Nr. 4: nur die betroffene Zusatzeinheit. Die
   Zusatzeinheiten bleiben bei einem Fehler in Nr. 2 eigenständig auswertbar: Statusurteile und Punktedifferenzen bleiben gültig,
   wenn die Eingaben und die jeweilige Zusatzeinheit ihre Prüfungen bestehen. Die Spalte „in der Auswahl“ steht auf „nicht bestimmbar –
   Kettenreproduktion fehlgeschlagen“, wenn der Kettenabgleich für diese Stellung gescheitert ist (Hazeberry, 08.12.2026); eine
   Endstellung ist unabhängig davon „nein“. Die Zusatzzeile bleibt außerhalb der Hauptsummen. Ein Urteil von KataGo ohne
   übereinstimmende Doppelläufe steht als „kein Urteil dieses Programms“. Der Bericht nennt den Zustand je Teil.

**Noch nicht geschehen:** Rechenlauf. Das Go dafür ist an die Bedingungen oben geknüpft.

## 12. Nachtrag: Ergebnis Lauf 1 (08.12.2026)

Lauf: [Run 48010600859](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48010600859) (`zaehlvorschau-todeserkennung.yml`, Lauf 1) auf `main`
mit der `index.html` von Commit `e6ba1c74d3d7a4419fd3667a864c8e7deb18706a`, SHA-256
`05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede` (zu Beginn festgehalten, am Ende unverändert). Rohdaten:
`docs/daten/zaehlvorschau-todeserkennung/lauf1/` (`ergebnis.json`, `bericht.md`, unverändert aus dem Ergebnisbranch
`ergebnisse/zaehlvorschau-todeserkennung-lauf1`, Kopf `987b3b23342549ac5893f31abe38684c142f5200`). Das Spiel ist unverändert; Umsetzung und Lauf
stehen unter §11.

**Gültigkeit.** Alle fünf Teile gültig (F1, F2, F3, beide Zusatzeinheiten); alle fünf Eingabe-Prüfsummen gleich den festgelegten;
28 Programmbretter von Fuego und KataGo Stein für Stein gleich den Stufe-C-Brettern, 0 ungleich.

**Reproduktion (§6 Nr. 2).** 563 Stellungen, 18 in V; Typ A 98 Ketten in 31 Stellungen (71 in V), Typ B 21 Ketten in 13 Stellungen
(10 in V), wie früher. Alle 563 Stellungen haben dieselben Ketten (Farbe, Größe, Eckpunkt) wie in `mech.json`, obwohl die
`index.html` eine andere SHA-256 hat (früher `d3bcb1cc…`).

**F1 Auswahl.** 18 Einheiten, 81 Ketten: Typ A 71 (362 Steine), Typ B 10 (80 Steine). Gruppenzahlen 76 und 8 reproduziert.
Typ A: 71 Gruppen deckungsgleich mit je einer Kette, jede der 71 Ketten hat genau eine Gruppe; **5 Gruppen liegen in Ketten, die
nicht Typ A sind** (Vorschau-Liste ≠ `toteSteineAmEnde`); der Grund ist nicht untersucht, sie bleiben „nicht abgeglichen“. Typ B: alle
8 Gruppen deckungsgleich mit einer Kette; 2 der 10 Ketten haben keine Gruppe.

**F2 Vergleich.** Für alle 81 Ketten liegt nur das Urteil von GNU Go vor (Fuego und KataGo haben keine Urteile für Stellungen der
Hauptauswahl). Typ A 71 × K2, Typ B 10 × K2; K1 und K3 gibt es nicht. K2 heißt hier „weicht von einem Programm ab“; eine Kette mit
nur einem Urteil kann nicht K3 sein.

**F3 Auswirkung** (Δ in ganzen Punkten, Schwarzvorsprung mit App-Liste minus mit GNU-Liste, Fläche, Komi 7,5).
- Δ_ges je Einheit (n = 18): Minimum −104, Median −27,5, Maximum +122, Summe −83; 8 positiv, 10 negativ, keine Null. Das Vorzeichen
  des Stands wechselt bei allen 18 Einheiten.
- Δ_Kette (n = 81): Minimum −47, Median 0, Maximum +33; **9 Ketten mit Δ = 0** (alle Typ A), 38 positiv, 34 negativ. Typ A (n = 71)
  Summe +25, Typ B (n = 10) Summe −163.
- Wechselwirkung (Δ_ges − Σ Δ_Kette), nicht verteilt: Minimum −47, Median +5,5, Maximum +58, Summe +55.
- Summe D wie früher 1135. Δ_ges (KI-Sicht) ≠ D bei 2 Einheiten: 903|306 (54 gegen 52) und 179|366 (64 gegen 62); Ursache nicht
  untersucht (Vermutung: Zusammenhang mit den 5 nicht deckungsgleichen Gruppen, nicht geprüft).

**Zusatzeinheiten** (außerhalb der Hauptsummen, beide K3, das Regelurteil bleibt offen).
- **41|312 Anfang, A18** (keine V-Einheit): App lebend, Fuego lebend, GNU Go tot, KataGo tot. Δ der App gegen GNU Go +8, gegen
  KataGo +8, gegen Fuego 0.
- **212|337 Ende:** Im Bericht ist nur die Dreierkette mit Eckpunkt S4 ausgewiesen (`gleichGegebeneSteine`: falsch). Die Überschrift
  „S4, T4, S3, T2“ meint **zwei Ketten**, siehe die lokale Kontrolle unten. Δ der App gegen GNU Go +30, gegen Fuego +47, gegen
  KataGo +47.

**Lokale Kontrolle der Endstellung 212|337 (08.12.2026, nach dem Lauf, nicht Teil des Laufs).** An dieser einen Stellung
(`diagnose.ende.brett` der Stufe-C-Zeile) mit derselben `index.html` wie in Lauf 1 (SHA-256 `05a04a9a…`, geprüft):
`toteSteineAmEnde` für die App, Tot-Liste von GNU Go aus der Stufe-C-Zeile, Fuego und KataGo aus den Rohdaten (Endstellung). Status
je Kette (tot = alle Steine in der Tot-Liste):

| Kette | Koordinaten | App | GNU Go | Fuego | KataGo |
| --- | --- | --- | --- | --- | --- |
| Dreierkette (im Bericht ausgewertet) | S3, S4, T4 | tot | lebend | tot | tot |
| Kette des vierten Steins | T2 (1 Stein) | tot | lebend | tot | tot |

**Die vier schwarzen Steine bilden zwei Ketten: S3–S4–T4 und den Einzelstein T2. App, Fuego und KataGo stufen beide Ketten als tot
ein, GNU Go beide als lebend.** Der ursprüngliche Bericht weist nur die Dreierkette aus.

**Zu den Punktedifferenzen der Zusatzeinheiten.** Alle Δ der Zusatzeinheiten vergleichen **vollständige Tot-Listen**. Die +47 Punkte
gegenüber Fuego bei 212|337 entstehen **trotz gleicher Einstufung** beider genannten Ketten; sie lassen sich diesen Ketten nicht
zuschreiben. Bei den +30 Punkten gegenüber GNU Go (212|337) und den +8 Punkten gegenüber GNU Go bzw. KataGo bei A18 kann die jeweils
strittige Einstufung beitragen; ihr **Einzelbeitrag wurde hier nicht bestimmt**.

**Lesart.** Δ beschreibt, wie sich die **Anzeige** der Zählvorschau änderte, wenn nur die Tot-Liste wechselte, nicht, welche
Einstufung richtig ist. Wo die Programme uneinig sind (K3, hier nur die beiden Zusatzeinheiten), bleibt das Regelurteil offen.
Archivstellungen, Suchstärken der Messungen. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und
ein Go; dieses Doc und dieser Nachtrag erteilen keines.
