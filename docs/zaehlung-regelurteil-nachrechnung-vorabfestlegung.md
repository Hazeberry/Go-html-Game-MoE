<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählung: Nachrechnung des Regelurteils nach Ebenen (Vorabfestlegung)

**Stand: 06.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 06.12.2026 das Go für diese Vorabfestlegung gegeben. Dieses Doc enthält Vorgaben; Hazeberry liest es vor
dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die Rechnung. Punkte mit **Vorschlag** sind vor dem
Merge zu entscheiden (§9). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert; Fuego läuft nicht.

## 1. Anlass

Das Regelurteil mit Fuego, Lauf 1 (`docs/zaehlung-regelurteil-vorabfestlegung.md`, Nachtrag „Ergebnis Lauf 1“), ist
gültig: bei beiden Randfarben 8 N, 1 K, 1 U; bei einer Randfarbe 8 A, 1 K. Hazeberry trennt bei der Zählung drei Ebenen:
**Gebietserkennung** (wem gehört eine Region bei der gegenwärtigen Belegung), **Lebens- und Todeserkennung** (welche
Steine dürfen entfernt werden) und **taktische Klärung** (welche Regionen müssen noch ausgespielt werden). Der Bericht von
Lauf 1 beantwortet zwei Fragen dazu nicht:

1. In den Regionen mit beiden Randfarben vergleicht er die App nur mit dem Ergebnis nach dem Ausspielen (Z1), nicht mit
   Fuegos Ausgangszählung Z0. Ob die Gebietserkennung der App dort Z0 trifft, ist offen.
2. N trennt nicht zwischen bloßem Füllen neutraler Punkte, dem Schließen einer offenen Grenze und einer Klärung durch
   Schlagen oder einen Wechsel im Tot-Status.

## 2. Frage und Abgrenzung

- **F1 (Ebene 1):** Gleicht die Zuordnung der App je Region Fuegos Z0? Ebenso für GNU Go.
- **F2 (Ebene 3):** Welcher Art ist die Klärung in den 8 N-Regionen (§4.2)?
- **F3 (Ebene 2, beschreibend):** In welchen Regionen weicht Fuegos Tot-Status an der Region (nicht am ganzen Brett) von
  GNU Gos ab?

Nicht Gegenstand: die eigene Todeserkennung der App (sie kommt in Lauf 1 nicht vor), Spielstärke, Netz, ein neuer
Fuego-Lauf. Wer bei abweichendem Tot-Status recht hat, entscheidet die Rechnung nicht.

## 3. Eingabe

- `docs/daten/zaehlung-regelurteil/lauf1/rohdaten.tar.gz`, SHA-256
  `ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2`: 14 Dateien `roh/stellung-<Nr>.json` mit Belegung,
  Farbe am Zug, GNU Gos Tot-Liste und Abweichstellen, je Seed Fuegos Tot-Liste am Anfang (`tot0`) und am Ende
  (`totEnde`), Z0 und Zj je Punkt (`wert0`, `wertEnde`) und den Zügen der Fortsetzung (`zuege`).
- `docs/daten/zaehlung-regelurteil/lauf1/urteile.json`, SHA-256
  `f7d3564eab5412f6612decd3ee4da005f5485dac613682d52c6bb6b70d8e871b`: Kategorien von Lauf 1.
- `docs/daten/zaehlung-punkte/lauf1/ergebnis.json` (SHA-256 wie im Nachtrag „Umsetzung“ des Regelurteils): Regionen.

Die Rechnung verwendet nur diese Dateien, keine Engine und kein Fuego.

## 4. Definitionen

**Zählung** wie §4 des Regelurteils (Werkzeug `zaehle` aus `auswertung/zaehlung-regelurteil/lauf.js`). **App** und
**GNU Go** je Punkt wie im Nachtrag „Umsetzung“ Nr. 6. **Z0** einer Region: die Zählung des ersten Seeds (in Lauf 1 ist Z0
nur dann ungleich zwischen den Seeds, wenn die Region U „Ausgangsurteil uneinig“ ist; das kam nicht vor, §6 prüft es).

### 4.1 F1: Gebietserkennung gegen Z0

Je Region (alle 19): `App = Z0` ja/nein und `GNU Go = Z0` ja/nein, Punkt für Punkt; dazu die Zahl der abweichenden Punkte.
Bei A, G und K ist das schon in Lauf 1 enthalten; neu ist es für N und U.

### 4.2 F2: Art der Klärung in den N-Regionen

Je N-Region und Seed wird die Fortsetzung auf der Belegung nachgespielt (Setzen mit Schlagen, beginnend mit der
gespeicherten Farbe am Zug). **Angrenzende Ketten** einer Region: die Ketten der Ausgangsbelegung, die einen Punkt der
Region enthalten oder orthogonal an einen grenzen. Klassen, in dieser Reihenfolge geprüft (erste zutreffende gilt):

- **N-T (Schlagen oder Statuswechsel):** In der Fortsetzung wird ein Stein geschlagen, der in der Region liegt oder zu
  einer angrenzenden Kette gehört; oder ein Stein einer angrenzenden Kette, der am Anfang und am Ende auf dem Brett
  steht, ist in genau einer der beiden Tot-Listen von Fuego (`tot0`, `totEnde`).
- **N-G (Grenze geschlossen):** nicht N-T, und mindestens ein Punkt der Region ist am Ende leer und zählt für eine Farbe
  (Zj = ±1 ohne Stein).
- **N-D (nur neutrale Punkte gefüllt):** nicht N-T, nicht N-G: Jeder Punkt der Region, dessen Wert sich von Z0 zu Zj
  ändert, trägt am Ende einen Stein.

Die Klasse der Region ist die Klasse, wenn alle vier Seeds sie ergeben; sonst **uneinig**, mit den vier Klassen.

### 4.3 F3: Tot-Status an der Region

Je Region (alle 19): Steine angrenzender Ketten, die in Fuegos `tot0` (erster Seed) und in GNU Gos Tot-Liste verschieden
eingestuft sind, mit Koordinaten. Keine Wertung.

### 4.4 U-Region

132|301 (9 Punkte) bekommt keine Klasse nach §4.2; der Bericht nennt je Seed die Klasse, die §4.2 ergäbe, und Zj,
beschreibend.

## 5. Ablauf

1. **Umsetzung** (eigenes Go): Werkzeug `auswertung/zaehlung-regelurteil/nachrechnung.js`, Tests an künstlichen
   Stellungen (je Klasse ein Fall, Schlagen in und neben der Region, Statuswechsel, uneinig) und an der Gültigkeitsregel,
   Workflow `zaehlung-regelurteil-nachrechnung.yml` (`workflow_dispatch`, ein Job, Ergebnisbranch
   `ergebnisse/zaehlung-regelurteil-nachrechnung-lauf<N>`, rot bei KEIN URTEIL).
2. **Rechnung** (eigenes Go) in GitHub Actions. Lokal laufen nur die Tests an künstlichen Stellungen.
3. **Bericht:** je Region F1, F2, F3; Zusammenfassung je Gruppe (beide Randfarben, eine Randfarbe).

## 6. Gültigkeit

Nur zwei Zustände. KEIN URTEIL mit Grund, wenn eine der Bedingungen verletzt ist:

1. Die SHA-256 der Eingaben gleichen §3.
2. Genau 14 Stellungsdateien, 19 Regionen, je Stellung vier Seeds ohne Fehler und ohne Zuggrenze.
3. **Nachrechnung reproduziert Lauf 1:** Aus Belegung, Zügen und Tot-Listen ergeben sich je Seed genau die gespeicherten
   `wert0` und `wertEnde` (alle 361 Punkte), und daraus genau die Kategorien von `urteile.json`.
4. Jeder Zug der Fortsetzungen ist auf ein leeres Feld legal nachspielbar; Z0 ist je Region über die vier Seeds gleich.
5. Jede der 8 N-Regionen hat eine Klasse aus N-T, N-G, N-D oder „uneinig“.

## 7. Bericht und Lesart

- Je Region: Gruppe, Kategorie aus Lauf 1, F1 (App = Z0, GNU Go = Z0, abweichende Punkte), F2 (Klasse, je Seed), F3.
- **Lesart:** F1 ist eine Aussage über die Gebietserkennung der App mit GNU Gos Tot-Liste als Eingabe gegen Fuegos
  Zählung nach §4 mit Fuegos Tot-Liste, nicht über ihre Todeserkennung. N-D heißt: In der Region waren nach Fuegos Spiel
  nur noch neutrale Punkte zu füllen; dass die App sie neutral zählt, ist dann keine falsche Gebietserkennung. N-G und
  N-T heißen: Die Stellung war in der Region taktisch nicht geklärt; ob eine Zählung dort etwas „richtig“ zählen kann,
  ist eine Frage des Zeitpunkts, nicht der Regel.
- Folgen nur auf Hazeberrys Wort: Seki-Formulierung in `DOKU.md`, gegebenenfalls eigene Vorabfestlegungen.

## 8. Grenzen

19 Regionen aus 14 Stellungen, ausgewählt nach Abweichung; eine Fortsetzung je Seed durch ein Programm mit 10 000
Simulationen je Zug. Die Klassen beschreiben, was Fuego gespielt hat, nicht, was richtiges Spiel wäre. Die Grenze
„angrenzende Kette“ kann Schlagen in einer weiter entfernten, aber taktisch verbundenen Kette übersehen.

## 9. Vor dem Merge zu entscheiden

1. **Reihenfolge der Klassen (Vorschlag: N-T vor N-G vor N-D, wie §4.2).** Alternative: Mehrfachmerkmale statt einer
   Klasse (Schlagen ja/nein, Statuswechsel ja/nein, Grenze ja/nein) je Region.
2. **Reichweite von N-T (Vorschlag: Region und angrenzende Ketten).** Alternative: jedes Schlagen auf dem ganzen Brett.
3. **U-Region (Vorschlag: beschreibend wie §4.4, ohne Klasse).**

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für Umsetzung,
Rechnung, Spielkorrekturen oder Schalter.
