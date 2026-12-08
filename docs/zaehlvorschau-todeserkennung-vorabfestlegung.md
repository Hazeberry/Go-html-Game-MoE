<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählvorschau: Einstufung toter Steine gegen die Engine-Urteile und ihre Auswirkung auf den Spielstand (Vorabfestlegung)

**Stand: 08.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Die drei Teile der Untersuchung (Auswahl, Vergleich, Auswirkung) hat Hazeberry am 08.12.2026 vorgegeben. Dieses Doc enthält
Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die
Rechnung. Punkte mit **Vorschlag** sind vor dem Merge zu entscheiden (§9). Ergebnisse kommen als Nachtrag darunter. Das Spiel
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
(wo die Programme uneinig sind, bleibt das Regelurteil offen, §4); Territory-Wertung (Vorschlag §9 Nr. 4); Spielstärke.

## 3. Einheiten und Eingaben

**Auswahl.** Die 18 V-Einheiten (Fläche) der Stufe-C-Daten. Einheit der Auswertung ist die **Kette** (zusammenhängende Steine
gleicher Farbe, wie in `docs/zaehlung-mechanismus.md`): 71 Typ A und 10 Typ B. Zum Abgleich mit den **76 und 8 Gruppen** aus
`docs/passregel-vorsprung.md` §9 reproduziert die Rechnung auch die Zerlegung in Gruppen (`passregel-vorsprung.js`, Gruppen gleicher
Farbe und gleicher Richtung der Abweichung) und nennt beide Zahlen nebeneinander; was sich mechanisch erklären lässt (Variante „mit“
oder „nur“, Zerlegung nach Richtung), steht im Bericht, was nicht, bleibt als „nicht abgeglichen“ stehen. Die Zahlen werden nicht
angeglichen.

**Zusatzeinheiten, ausdrücklich ausgewiesen.** Beide Stellungen sind **nicht Teil der 76 (und der 71)**; sie werden getrennt
mitgeführt, damit alle vorhandenen Engine-Urteile in die Tabelle kommen:
- **41|312, Anfangsstellung** (alte PWA, `diagnose.anfang`): V ist dort falsch (die alte PWA hat keine V-Einheit). Nach den
  gespeicherten Kennzahlen (`docs/daten/zaehlung-mechanismus/mech.json`, Eckpunkt 19 = A18) ist A18 die **einzige Typ-A-Kette** dieser
  Stellung: ein schwarzer Stein, GNU Go tot, von der App behalten, im Verband mit einer Benson-lebenden Kette (90 Steine). A18 ist also
  Typ A, aber nicht in V und damit **nicht in den 76**.
- **212|337, Endstellung** (Belegung, wie im Regelurteil): Die Auswahl enthält 212|337 als **Anfangsstellung** (V wahr; 6 Ketten
  Typ A, alle schwarz, und 1 Kette Typ B, weiß, Eckpunkt J19). Nach den Eckpunkten liegt keine dieser Ketten bei S4, T4, S3 oder T2; die
  vier Steine gehören zur **Endstellung**, die in der Auswahl nicht vorkommt. Auch sie sind **nicht in den 76**.
- Beides ist hier aus den gespeicherten Eckpunkten gelesen. Die Rechnung belegt es an den vollständigen Koordinaten der Ketten
  (Spalte „in der Auswahl: ja/nein“ mit Grund) und meldet jede Abweichung von dieser Lesart.

**Engine-Urteile (Tot-Listen), je Einheit:**
- GNU Go (`final_status_list dead`): für alle Stellungen aus den Stufe-C-Daten; Seki als eigenes Urteil mitgeführt, im Vergleich
  zählt Seki wie in der KataGo-Messung als lebend.
- Fuego (Ausgangsurteil Z0 des Regelurteils, erster Seed) und KataGo (Lauf 7): **nur** für die beiden Zusatzeinheiten (und die weiteren
  Stellungen des Regelurteils, soweit sie auch in der Auswahl liegen; die Rechnung nennt sie).

**Eingaben (SHA-256):**
- `docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip`: `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`
- `docs/daten/zaehlung-punkte/lauf1/ergebnis.json`: `28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a`
- `docs/daten/zaehlung-regelurteil/lauf1/rohdaten.tar.gz` (Fuego): `ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2`
- `docs/daten/zaehlung-katago/lauf7/rohdaten.tar.gz` (KataGo): `717fea7b8fe71918cf4e5e837f2ca63a5af2b6ae6b08abb1a6a41a8b42c5c07f`
- die `index.html`, mit der die App-Funktionen laufen (Vorschlag §9 Nr. 2), mit ihrer SHA-256 im Bericht.

## 4. Begriffe

- **Status der App** einer Kette: Ergebnis von `toteSteineAmEnde` auf dem gespeicherten Brett, also dieselbe Funktion, die
  Zählvorschau und Schlusszählung benutzen. **tot**, wenn alle Steine der Kette in der Tot-Menge der App liegen; **lebend**, wenn keiner;
  **gemischt**, sonst (wird gemeldet).
- **Engine-Urteil** einer Kette: tot, wenn alle Steine in der Tot-Liste des Programms stehen, sonst lebend (Seki: lebend).
- **Kategorie je Kette:**
  - **K1** – Status der App gleich allen vorhandenen Engine-Urteilen;
  - **K2** – Status der App weicht ab, **alle vorhandenen Engine-Urteile sind gleich** (bei nur einem Urteil, GNU Go, ausdrücklich
    „gegen ein Programm“);
  - **K3** – **die Programme sind uneinig**: **das Regelurteil bleibt offen**, unabhängig vom Status der App.
- Eine Kategorie sagt nichts darüber, wer recht hat; sie beschreibt Übereinstimmung.

## 5. Auswirkung auf den Spielstand

Brett, Flächenregel, Komi 7,5 und Zählfunktion wie in `docs/passregel-vorsprung.md` §9 (Schritt 2): nur die **Tot-Liste** wird
gewechselt. Stand aus Sicht der KI, in Punkten.
- **Gesamt je Einheit:** Δ_ges = Stand(Tot-Liste der App) − Stand(Tot-Liste von GNU Go). Kontrolle gegen die Differenz D aus §9
  (Einheit für Einheit); Abweichungen werden gemeldet.
- **Je Kette einzeln:** Δ_Kette = Stand(App-Liste, bei der nur diese Kette das Urteil von GNU Go bekommt) − Stand(App-Liste). Für Typ A
  heißt das: die Kette wird zusätzlich entfernt; für Typ B: wieder auf das Brett gelegt. Die Summe der Δ_Kette wird neben Δ_ges
  gestellt; der Unterschied (Wechselwirkung, Gebiet mit anderem Besitz) wird ausgewiesen und nicht verteilt.
- **Zusatzeinheiten:** Stand mit der Tot-Liste von GNU Go, Fuego und KataGo und mit der Liste der App, als Tabelle; je Paar die
  Differenz in Punkten.
- „Etwas ausmachen“ wird **beschreibend** berichtet: Δ in Punkten, Zahl der Ketten mit Δ = 0, Verteilung (Minimum, Median, Maximum), und
  ob sich das Vorzeichen des Stands ändert (Stand < 0 gegen ≥ 0). Es gibt keine Schwelle, ab der eine Einstufung „zählt“.

## 6. Gültigkeit

Nur zwei Zustände. KEIN URTEIL mit Grund, wenn:
1. eine Eingabe-Prüfsumme (§3) nicht stimmt oder ein Brett nicht der Belegung der Stufe-C-Daten gleicht;
2. die Zählung der Ketten nicht reproduziert wird: 98 Ketten Typ A in 31 und 21 Ketten Typ B in 13 der 563 Stellungen, in V 71 und 10
   (`docs/daten/zaehlung-mechanismus/kennzahlen.txt`). Weicht die benutzte `index.html` ab, steht jede abweichende Stellung im Grund;
3. die Rechenidentität nicht erfüllt ist: Stand mit der Tot-Liste von GNU Go gleich dem Referenzstand in 18 von 18 V-Einheiten (Rest 0,
   wie in §9 Schritt 2); dann gibt es für F3 kein Urteil;
4. bei einer Zusatzeinheit eine Tot-Liste nicht lesbar ist oder A18 bzw. einer der vier Steine nicht auf dem Brett steht.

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
Für die 81 Ketten der Auswahl liegt nur das Urteil von GNU Go vor; Fuego und KataGo gibt es nur für die beiden Zusatzeinheiten. Die
Urteile beruhen auf den Suchstärken der Messungen. Die Ketten der Typ-A-Auswahl stammen aus Fuego-Fortsetzungen.

## 9. Vor dem Merge zu entscheiden

1. **Einheit (Vorschlag: Kette, mit Abgleich zu den 76 und 8 Gruppen aus §9).** Alternative: nur die Gruppen aus §9; dann fehlt die
   gespeicherte Koordinatenliste (die 76 sind von Hand gezählt).
2. **`index.html` für den Status der App (Vorschlag: die von `main` zum Zeitpunkt der Rechnung, mit Prüfsumme und der
   Reproduktionskontrolle aus §6 Nr. 2).** Alternative: die Datei mit SHA-256 `d3bcb1cc…` aus `docs/daten/zaehlung-mechanismus/`.
3. **Zusatzeinheiten (Vorschlag: getrennt von den Summen der Auswahl).** Alternative: in die Summen aufnehmen.
4. **Wertung (Vorschlag: nur Fläche).** Die 76 stammen aus der Fläche; für Territory gäbe es 11 V-Einheiten.
5. **Maß (Vorschlag: ganze Punkte, ohne Schwelle, Vorzeichenwechsel beschreibend, §5).**

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für Umsetzung (Werkzeug,
Tests, Workflow), keines für die Rechnung in GitHub Actions und keines für eine Änderung an Zählvorschau, Todeserkennung oder Spiel.
