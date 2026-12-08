<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Todeserkennung: Wirkt sich das Zugrecht im Aufbau auf die Statusurteile aus? (Vorabfestlegung)

**Stand: 08.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 08.12.2026 das Go für diese Vorabfestlegung gegeben und das Thema „Zugrecht-Sensitivität“ gewählt. Dieses Doc enthält Vorgaben für die
KI-Assistenten; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die Rechnung. Die Entscheidungen vom
08.12.2026 stehen in §9. Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Die Untersuchung der Todeserkennung ([`todeserkennung-untersuchung-vorabfestlegung.md`](todeserkennung-untersuchung-vorabfestlegung.md), §12) fand an 81 Ketten
in 18 V-Stellungen bei allen Ketten dieselben drei Urteile (K2b: GNU Go, Fuego und KataGo einig, die App allein dagegen). Die Ausweitung
([`todeserkennung-ausweitung-vorabfestlegung.md`](todeserkennung-ausweitung-vorabfestlegung.md), §12) fand an 38 Ketten außerhalb von V nach der Ergänzung zu Stellung 16
18 K2b und 20 K3. Beide Messungen unterscheiden sich im **Aufbau der Stellung**:

| | Untersuchung (81 Ketten, V) | Ausweitung (38 Ketten, nicht V) |
| --- | --- | --- |
| Reihenfolge der Steine | Punktreihenfolge (Zeile für Zeile von oben, Schwarz und Weiß gemischt) | erst alle schwarzen, dann alle weißen Steine (seit #477) |
| Zugrecht | wie der Aufbau es hinterlässt, nicht geprüft; aus den gespeicherten Brettern abgeleitet in 9 Stellungen Schwarz, in 9 Weiß am Zug | KI-Farbe am Zug nach dem Gegnerpass, je Programm geprüft |

Ob diese Unterschiede ein Statusurteil (tot oder lebend) verändern, ist **nicht untersucht** (§12 der Ausweitung, Berichtigung in #479). Davon hängt ab, wie die
81 und die 38 Ketten zu vergleichen sind: Ein Unterschied zwischen beiden Auswahlen kann an der Auswahl, an der Herkunft oder am Aufbau liegen. KataGo sieht außerdem die
Zughistorie, die der Aufbau erzeugt (Vermutung, hier nicht geprüft).

Beobachtet ist ferner, dass bei Fuego das Zugrecht in der Ausweitung nur über den Aufbau belegt werden konnte: Beleg „Aufbau“ in allen 17 Stellungen von Lauf 1 und in
Stellung 0 von Lauf 2 (die übrigen Stellungen von Lauf 2 sind hier nicht geprüft); eine Zugfarbe aus `showboard` kam nicht.

## 2. Fragen

1. **Zugrecht.** Ändern Fuego und KataGo ihr Urteil über eine Kette, wenn nur das Zugrecht wechselt (KI am Zug gegen Gegner am Zug, gleiche Zugreihenfolge)?
2. **Zugreihenfolge.** Ändern sie es, wenn nur die Zugreihenfolge wechselt (Punktreihenfolge gegen erst Schwarz, dann Weiß, beide mit KI am Zug)?
3. **Streuung.** Wie viele Statuswechsel gibt es allein durch einen anderen Seed (Kontrolle für Rauschen)? Die Wechsel unter 1 und 2 werden daran gemessen, nicht an Null.
4. **Einstufung.** Verändert sich dadurch die Einstufung der 81 Ketten (alle K2b)? Wenn ja, bei wie vielen und bei welchen?
5. **Folge für den Vergleich.** Was folgt aus 1 bis 4 für den Vergleich der 81 mit den 38 Ketten (Lesart; die berichteten Ergebnisse werden nicht geändert)?

**Nicht Gegenstand:** welche Einstufung richtig ist (wo die Programme uneinig sind, bleibt das Regelurteil offen); eine Änderung an Zählvorschau, Todeserkennung oder Spiel;
eine neue Schwelle; Wirkung in Punkten (Δ); Territory; Spielstärke. Ein Ergebnis hier ist kein Go für eine Spieländerung.

## 3. Einheiten, Varianten und Eingaben

**Einheiten (§9 Nr. 1).** Die 81 Ketten der 18 V-Stellungen der Untersuchung (`docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json`, Feld `ketten`; Anfangsstellungen aus den
Stufe-C-Daten). Jede Kette wird am Brett über ihren Eckpunkt wiedergefunden (Größe gleich). Der Status je Programm ist wie in der Untersuchung **tot**, wenn alle Steine in der Tot-Liste
des Programms stehen, sonst **lebend**.

**Varianten (§9 Nr. 2).** Je Stellung und Programm vier neue Erhebungen, jeweils ein Ausgangsurteil auf dem Brett, zwei Läufe in frischen Prozessen im selben Job (Doppellauf):

| Variante | Zugreihenfolge | Zugrecht | Seed |
| --- | --- | --- | --- |
| **Z-KI** | Punktreihenfolge | KI-Farbe am Zug (Pass der Gegenfarbe, wenn nötig) | wie die Untersuchung (Fuego 29400000 + Nr., KataGo `todeserkennung-katago-<Nr>`) |
| **Z-Gegner** | Punktreihenfolge | Gegner am Zug (Pass der KI-Farbe, wenn nötig) | wie die Untersuchung |
| **S-KI** | erst Schwarz, dann Weiß (wie die Ausweitung) | KI-Farbe am Zug | wie die Untersuchung |
| **Z-KI-2** | Punktreihenfolge | KI-Farbe am Zug | zweiter Seed (Fuego + 1000, KataGo `todeserkennung-katago-<Nr>-s2`) |

**Was sich je Vergleich ändert (§9 Nr. 2).** Zugreihenfolge, Zugrecht und Seed sind die drei Faktoren; Referenz A ist die Untersuchung (Punktreihenfolge, Zugrecht wie der Aufbau es hinterlässt, nicht neu erhoben):

| Vergleich | Setzreihenfolge | Zugrecht | Seed | Frage |
| --- | --- | --- | --- | --- |
| Z-KI gegen Z-Gegner | gleich | **ändert sich** | gleich | 1 (nur das Zugrecht) |
| Z-KI gegen S-KI | **ändert sich** | gleich (KI am Zug) | gleich | 2 (nur die Setzreihenfolge) |
| Z-KI gegen Z-KI-2 | gleich | gleich | **ändert sich** | 3 (nur der Seed, Rauschniveau) |
| Referenz A gegen Z-KI | gleich | ändert sich nur in den Stellungen, in denen A nicht die KI am Zug hatte | gleich | Kontrolle und Zugrecht |
| Referenz A gegen Z-Gegner | gleich | ändert sich nur in den Stellungen, in denen A nicht den Gegner am Zug hatte | gleich | Kontrolle und Zugrecht |
| Referenz A gegen S-KI | **ändert sich** | ändert sich nur in den Stellungen, in denen A nicht die KI am Zug hatte | gleich | beides |
| Referenz A gegen Z-KI-2 | gleich | ändert sich nur in den Stellungen, in denen A nicht die KI am Zug hatte | **ändert sich** | Zugrecht und Seed |

Die Vergleiche mit Referenz A sind abgeleitet und nur dort eindeutig einem Faktor zuzuschreiben, wo die Kontrolle (unten) belegt, dass bei gleichem Aufbau nichts abweicht. Der Bericht nennt je Vergleich, welcher
Faktor sich ändert, in dieser Form.

**Kontrolle: Reproduktion der ursprünglichen Variante (§9 Nr. 4).** Nach dem Aufbau der Untersuchung ist in jeder Stellung entweder die KI oder der Gegner am Zug. Damit hat in **jeder** der 18 Stellungen genau eine der Varianten
Z-KI (wenn die KI am Zug ist) oder Z-Gegner (sonst) **dieselbe Befehlsfolge wie die Untersuchung**, ohne angehängten Pass, mit denselben Seeds und denselben Programmen. Dort müssen die Tot-Listen und damit die **Kettenurteile je
Programm und Stellung gleich dem Archiv** (Referenz A) sein. Eine Abweichung bereits bei gleichem Aufbau wird **gesondert und zuerst** ausgewiesen, bevor Änderungen einer anderen Variante einem Faktor zugeschrieben werden (§6 Nr. 3, §7).

**Zugrecht je Programm (wie in der Ausweitung, §3 dort).** KataGo: „Next player“ aus `showboard` muss die vorgesehene Farbe sein. Fuego: Abfrage, wenn `showboard` eine Zugfarbe liefert, sonst der Nachweis
über die bestätigten `play`-Befehle. Weicht es ab oder fehlt der Nachweis, fehlt das Urteil dieses Programms für die Stellung in dieser Variante (zählt zur Ausfallschwelle). Die Programme werden unabhängig beurteilt.

**Eingaben (SHA-256 beim Start des Laufs zu prüfen):**
- Stufe-C-Rohdaten (`bericht.zip`, `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`);
- `docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json` (`6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012`): die 81 Ketten und ihr Status der App;
- `docs/daten/todeserkennung-untersuchung/lauf1/rohdaten.tar.gz` (`c4c9484b59269b65d8dff37f40887491e7096d904a38a2afd9f7489b40012c94`): Referenz A (Tot-Listen von Fuego und KataGo);
- Fuego r2038 und KataGo v1.18.1 mit Netz `b18c384nbt` und Konfiguration wie in der Untersuchung; die `index.html` wird nicht benötigt (keine Zählung).

## 4. Begriffe

- **Statuswechsel** einer Kette zwischen zwei Varianten (oder einer Variante und Referenz A): Das Programm stuft sie in der einen tot, in der anderen lebend ein. Die Auswertung ist **gepaart** (dieselbe Kette in beiden Bedingungen).
  Je Programm und Vergleich werden berichtet (§9 Nr. 3): die **Zahl der Ketten** mit Statuswechsel und die **Zahl der Stellungen** mit mindestens einem Statuswechsel (mehrere Ketten können zur selben Stellung gehören), jeweils mit
  **Richtung** (tot → lebend und lebend → tot, von der ersten zur zweiten Variante in der Schreibweise des Vergleichs) und **Nenner** (Ketten und Stellungen mit belegtem Urteil auf beiden Seiten, von 81 und 18). Dazu je Stellung die Zahl
  der Steine, die in der Tot-Liste anders stehen (beschreibend, damit auch Änderungen unterhalb der Kette sichtbar sind).
- **Kategorien** K1, K2a, K2b, K3 wie in der Untersuchung (§4 dort); **Einstufungswechsel**: eine Kette hat in zwei Varianten verschiedene Kategorie.
- **Rauschniveau**: die Zahlen des Vergleichs Z-KI gegen Z-KI-2 (anderer Seed, sonst gleiche Bedingung). Stimmen beide Wiederholungen überein (null Statuswechsel), belegt das die Reproduzierbarkeit **in diesem Versuch**, nicht allgemein.
  Ein Faktor „wirkt“ in diesem Doc nicht ab einer Schwelle; die Zahlen stehen nebeneinander und die Lesart nennt, ob sie über dem Rauschniveau liegen (ohne Test, beschreibend).

## 5. Ablauf

1. **Stellungen und Ketten** aus der Untersuchung lesen, Ketten am Brett wiederfinden.
2. **Erhebung** je Programm, Stellung und Variante (18 · 2 · 4 = 144 Jobs, Doppellauf im selben Job); Zugrecht je Lauf prüfen; Maschinenprotokoll bei KataGo.
3. **Status** je Kette, Programm und Variante aus der Tot-Liste lesen.
4. **Gegenüberstellungen** (§3) mit Statuswechseln, Steinunterschieden, Einstufungswechseln je Programm; **Kontrolle** gegen Referenz A.
5. **Bericht** mit den Zahlen nebeneinander, den Listen und der Lesart.

## 6. Gültigkeit

Je Teil nur gültig oder KEIN URTEIL mit Grund; ist ein Teil ungültig, endet der Lauf mit Exit 1, der Bericht entsteht trotzdem.
1. **Eingaben und Bretter (ganzer Lauf):** Prüfsumme falsch; ein Brett eines Programms nicht Stein für Stein gleich der Stufe-C-Belegung; die 18 Stellungen und 81 Ketten der Untersuchung nicht gefunden.
2. **Doppelläufe und Ausfallschwelle (je Programm und Variante, §9 Nr. 5):** Gezählt wird je unterschiedliche Stellung; Stellungen ohne belegtes Urteil (ungleiche Doppelläufe, technischer Ausfall, fehlende Datei,
   nicht verlässliches Zugrecht) verlieren das Urteil des Programms in dieser Variante. **Unterhalb der Schwelle** (weniger als 5 von 18) zählen für jeden Vergleich nur Stellungen mit belegtem Urteil auf **beiden** Seiten; der Nenner
   steht dabei. **Ab der Schwelle** (5 von 18) entfällt diese Kombination aus Programm und Variante: Die Vergleiche, die genau sie benötigen, erhalten für dieses Programm KEIN URTEIL, die übrigen bleiben gültig. Der Bericht
   zeigt je Vergleich und Programm den Zustand und den Nenner, damit erkennbar bleibt, welche Aussagen die Daten noch tragen.
3. **Kontrolle (Befund, kein Abbruch):** Die Abweichungen der Kontrolle (Kettenurteil bei gleicher Befehlsfolge nicht gleich dem Archiv) werden **gesondert und vor den Vergleichen** ausgewiesen, je Programm und Stellung. Die Vergleiche dieser
   Stellung für dieses Programm sind dann **nicht einem Faktor zuschreibbar** und werden getrennt gezählt (nicht in den Statuswechseln des Faktors). Die Kontrolle ist damit Ergebnis, nicht Gültigkeit; ist sie in einer Stellung
   nicht durchführbar (fehlendes Urteil in der Referenz-Variante), steht das ebenfalls dort.
4. **Einstufung (eigener Teil):** hängt an Nr. 1 und an den beteiligten Programmurteilen; nach Ausschluss eines Programms wird jede Kette anhand der verbleibenden belegten Einzelurteile nach §4 der Untersuchung eingestuft.

## 7. Bericht und Lesart

- **Urteile:** je Programm und Variante Zahl der Stellungen mit belegtem Urteil; fehlende mit Grund; Zugrecht je Stellung (Beleg, Farbe).
- **Kontrolle zuerst:** je Programm und Stellung, ob das Kettenurteil bei gleicher Befehlsfolge gleich dem Archiv ist; Abweichungen gesondert.
- **Vergleiche:** je Programm und Vergleich (Tabelle in §3) die Zahl der Ketten und der Stellungen mit Statuswechsel, Richtung, Nenner (Ketten und Stellungen mit belegtem Urteil auf beiden Seiten), Liste der Wechsel mit Stellung und
  Kette, Steinunterschiede je Stellung, Einstufungswechsel; dazu, welcher Faktor sich ändert (nur die Setzreihenfolge, nur das Zugrecht, nur der Seed, beides). Je Vergleich und Programm der Zustand (gültig oder KEIN URTEIL mit Grund).
- **Lesart:** Statuswechsel zeigen, dass das Ausgangsurteil eines Programms vom Aufbau abhängt; sie sagen nicht, welcher Aufbau „richtig“ ist, und nichts über das Spiel. Liegen die Wechsel von Zugrecht oder Reihenfolge nicht über
  dem Rauschniveau, gibt es keine Anzeichen für einen Einfluss (kein Beweis der Abwesenheit, nur 18 Stellungen). Liegen sie darüber, sind Vergleiche zwischen Auswahlen mit verschiedenem Aufbau (81 gegen 38 Ketten) nur mit diesem Vorbehalt
  zu lesen. Ob ein Statuswechsel das Regelurteil berührt, ist nicht Gegenstand.

## 8. Grenzen

- 18 Stellungen aus Fortsetzungen von Fuego; ein Ergebnis ist keine Aussage über andere Herkunft (die 38 Ketten außerhalb von V stammen überwiegend von der alten PWA, §9 Nr. 1).
- Das Ausgangsurteil auf dem gespeicherten Brett ist kein Urteil nach gespieltem Ende; Fuego mit schwacher Suche, KataGo mit 1000 Visits.
- Zwei Läufe je Variante belegen Reproduzierbarkeit innerhalb eines Jobs, nicht über Maschinen hinweg (in Lauf 3 der KataGo-Messung trat je beobachteter Maschinenvariante genau eine Zugfolge auf, die Ursache blieb offen); die Seed-Kontrolle fängt das nur teilweise auf.
- „Gegner am Zug“ ist keine Stellung der Praxis (die KI wäre nach einem Zug des Gegners dran); sie dient nur als Gegenprobe zum Zugrecht.

## 9. Entscheidungen (Hazeberry, 08.12.2026)

1. **Umfang:** nur die 81 Ketten in den 18 ursprünglichen Stellungen. Die offene Frage ist, ob deren Einstufung vom Aufbau oder vom Zugrecht abhängt; dieselben Bretter unter mehreren Bedingungen zu vergleichen beantwortet sie direkt.
2. **Varianten:** alle vier (Z-KI, Z-Gegner, S-KI, Z-KI-2). Z-Gegner ermöglicht den Zugrechtsvergleich; Z-KI-2 zeigt, ob sich ein Urteil schon bei der Wiederholung derselben Bedingung ändert. Für jeden Vergleich steht im Entwurf, ob sich nur die
   Setzreihenfolge, nur das Zugrecht oder beides ändert (§3).
3. **Auswertung:** beschreibend und gepaart. Je Vergleich die Zahl der Ketten und der Stellungen mit geändertem Urteil, dazu Richtung und Nenner; mehrere betroffene Ketten können zur selben Stellung gehören. Bei 18 Stellungen wird auf den
   Vorzeichentest verzichtet.
4. **Kontrolle:** Reproduktion der ursprünglichen Variante. Je Programm und Stellung das Kettenurteil mit dem Archiv vergleichen. Eine Abweichung bereits bei gleichem Aufbau wird gesondert ausgewiesen, bevor Änderungen einer anderen Variante
   zugeschrieben werden.
5. **Ausfallschwelle:** ab fünf von 18 Stellungen je Programm und Variante. Unterhalb der Schwelle zählen für jeden Vergleich nur Stellungen mit belegtem Urteil auf beiden Seiten. Ab der Schwelle entfallen die Vergleiche, die genau diese
   Kombination aus Programm und Variante benötigen. So bleibt erkennbar, welche Aussagen die Daten noch tragen.

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (08.12.2026) gilt für die Vorabfestlegung (Entwurf). Es erteilt kein Go für die Umsetzung (Werkzeug, Tests, Workflow), keines für die Rechnung in GitHub
Actions und keines für eine Änderung an Zählvorschau, Todeserkennung oder Spiel.
