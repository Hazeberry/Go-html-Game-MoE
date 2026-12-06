<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählung: Nachrechnung des Regelurteils nach Ebenen (Vorabfestlegung)

**Stand: 06.12.2026, vor jeder Umsetzung und Rechnung. Status: §9 entschieden, nicht umgesetzt, nicht gerechnet.**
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
- **F2 (Ebene 3):** Welcher Art ist die Klärung in den 8 N-Regionen (§4.2: Merkmale, nicht ausschließend, und eine
  Hauptkategorie für die Zusammenfassung)?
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
Region enthalten oder orthogonal an einen grenzen.

**Merkmale** (nicht ausschließend; je Seed werden alle zutreffenden gespeichert, Hazeberry, 06.12.2026):

- **M-S (Schlagen):** In der Fortsetzung wird ein Stein geschlagen, der in der Region liegt oder zu einer angrenzenden
  Kette gehört. Gespeichert: die geschlagenen Steine mit Koordinate, Farbe und Halbzug.
- **M-W (Statuswechsel):** Ein Stein einer angrenzenden Kette, der am Anfang und am Ende auf dem Brett steht, ist in genau
  einer der beiden Tot-Listen von Fuego (`tot0`, `totEnde`). Gespeichert: diese Steine und die Richtung (tot → lebend,
  lebend → tot).
- **M-G (Grenze geschlossen):** Mindestens ein Punkt der Region ist am Ende leer, zählt für eine Farbe (Zj = ±1) und hatte
  in Z0 einen anderen Wert. Gespeichert: diese Punkte.
- **M-D (neutraler Punkt gefüllt):** Mindestens ein Punkt der Region mit Z0 = 0 trägt am Ende einen Stein. Gespeichert:
  diese Punkte mit Farbe.

**Hauptkategorie** (nur für die Zusammenfassung, abgeleitet aus den Merkmalen eines Seeds, in dieser Reihenfolge):

- **N-T**, wenn M-S oder M-W;
- sonst **N-G**, wenn M-G;
- sonst **N-D**, wenn jeder Punkt der Region, dessen Wert sich von Z0 zu Zj ändert, in Z0 neutral war (Z0 = 0) und am
  Ende einen Stein trägt (präzisiert nach Hazeberrys Durchsicht, siehe Nachtrag „Umsetzung“ Nr. 7);
- sonst **unverändert**, wenn kein Punkt der Region seinen Wert ändert (nur bei einem Seed der U-Region möglich; in einer
  N-Region ist es ein Widerspruch zu Lauf 1 und verletzt §6, Nachtrag „Umsetzung“ Nr. 8);
- sonst **N-X** (keine der drei), mit den geänderten Punkten.

Je Region stehen im Bericht die Merkmale je Seed und, je Merkmal, in wie vielen der vier Seeds es zutrifft. Die
Hauptkategorie der Region ist die Hauptkategorie, wenn alle vier Seeds sie ergeben; sonst **uneinig**, mit den vier
Hauptkategorien. Die Zusammenfassung zählt Hauptkategorien und, getrennt, Regionen je Merkmal (in mindestens einem und in
allen vier Seeds); eine Region kann dort unter mehreren Merkmalen stehen.

### 4.3 F3: Tot-Status an der Region

Je Region (alle 19): Steine angrenzender Ketten, die in Fuegos `tot0` (erster Seed) und in GNU Gos Tot-Liste verschieden
eingestuft sind, mit Koordinaten. Keine Wertung.

### 4.4 U-Region

132|301 (9 Punkte) bekommt keine Hauptkategorie der Region; der Bericht nennt je Seed die Merkmale und die Hauptkategorie,
die §4.2 ergäbe, und Zj, beschreibend.

## 5. Ablauf

1. **Umsetzung** (eigenes Go): Werkzeug `auswertung/zaehlung-regelurteil/nachrechnung.js`, Tests an künstlichen
   Stellungen (je Merkmal ein Fall, eine Region mit Schlagen und geschlossener Grenze zugleich, je Hauptkategorie ein Fall,
   Schlagen in und neben der Region, Statuswechsel, uneinig) und an der Gültigkeitsregel,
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
5. Für jede der 8 N-Regionen und jeden Seed sind alle vier Merkmale (zutreffend ja/nein) gespeichert, und die Region hat
   eine Hauptkategorie aus N-T, N-G, N-D, N-X oder „uneinig“.

## 7. Bericht und Lesart

- Je Region: Gruppe, Kategorie aus Lauf 1, F1 (App = Z0, GNU Go = Z0, abweichende Punkte), F2 (Merkmale je Seed, Zahl der Seeds je Merkmal, Hauptkategorie), F3.
- **Lesart:** F1 ist eine Aussage über die Gebietserkennung der App mit GNU Gos Tot-Liste als Eingabe gegen Fuegos
  Zählung nach §4 mit Fuegos Tot-Liste, nicht über ihre Todeserkennung. Hauptkategorie N-D heißt: In der Region waren nach Fuegos
  Spiel nur noch neutrale Punkte zu füllen; dass die App sie neutral zählt, ist dann keine falsche Gebietserkennung. N-G und
  N-T heißen: Die Stellung war in der Region taktisch nicht geklärt; ob eine Zählung dort etwas „richtig“ zählen kann,
  ist eine Frage des Zeitpunkts, nicht der Regel.
- Folgen nur auf Hazeberrys Wort: Seki-Formulierung in `DOKU.md`, gegebenenfalls eigene Vorabfestlegungen.

## 8. Grenzen

19 Regionen aus 14 Stellungen, ausgewählt nach Abweichung; eine Fortsetzung je Seed durch ein Programm mit 10 000
Simulationen je Zug. Die Klassen beschreiben, was Fuego gespielt hat, nicht, was richtiges Spiel wäre. Die Grenze
„angrenzende Kette“ kann Schlagen in einer weiter entfernten, aber taktisch verbundenen Kette übersehen.

## 9. Vor dem Merge zu entscheiden

1. **Klassen oder Merkmale: entschieden** (Hazeberry, 06.12.2026): alle zutreffenden Merkmale speichern (M-S, M-W, M-G,
   M-D), zusätzlich eine Hauptkategorie N-T vor N-G vor N-D (sonst N-X) für die Zusammenfassung (§4.2). Begründung:
   Eine Region kann zugleich durch Schlagen und durch das Schließen einer Grenze geklärt werden; eine ausschließende
   Kategorie würde das verschlucken.
2. **Reichweite von M-S und M-W: entschieden** (Hazeberry, 06.12.2026): Region und angrenzende Ketten, wie §4.2.
3. **U-Region: entschieden** (Hazeberry, 06.12.2026): beschreibend wie §4.4, ohne Hauptkategorie der Region.

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für Umsetzung,
Rechnung, Spielkorrekturen oder Schalter.

## Nachtrag: Umsetzung (06.12.2026)

Werkzeug `auswertung/zaehlung-regelurteil/nachrechnung.js`, Workflow `.github/workflows/zaehlung-regelurteil-nachrechnung.yml`
(ein Job, Ergebnisse auf `ergebnisse/zaehlung-regelurteil-nachrechnung-lauf<N>` unter
`docs/daten/zaehlung-regelurteil-nachrechnung/lauf<N>/`: `nachrechnung.json`, `bericht.md`), Tests
`tests/zaehlung-regelurteil-nachrechnung.js`. Die Tests rechnen nur an künstlichen Stellungen; die Rohdaten von Lauf 1
wurden weder lokal noch in CI ausgewertet. Die Rechnung braucht ein eigenes Go.

Festlegungen, die §4 und §6 offen ließen:

1. **Nachspielen** mit Schlagen; ein Zug auf ein besetztes Feld, ein unlesbarer Zug oder ein Selbstmordzug ist eine
   Verletzung von §6 Nr. 4.
2. **M-W:** „am Anfang und am Ende auf dem Brett“ heißt: gleiche Farbe am Anfang und am Ende, und der Stein wurde in der
   Fortsetzung nicht geschlagen.
3. **Z0** der Region ist der Wert des ersten Seeds; §6 Nr. 4 prüft, dass alle vier gleich sind.
4. **Kategorien** werden mit derselben Funktion wie in Lauf 1 neu berechnet (`kategorie` aus `lauf.js`) und mit
   `urteile.json` verglichen; die Regionen werden in derselben Reihenfolge gelesen (Stellungsnummer, dann Region).
5. **F1** nennt zusätzlich die Zahl der Punkte, an denen App bzw. GNU Go von Z0 abweichen.
6. **U-Region:** Merkmale und Hauptkategorie je Seed stehen im Bericht; die Region hat keine Hauptkategorie (§4.4).
7. **N-D präzisiert** (Hazeberry, 06.12.2026, vor dem Merge der Umsetzung): Der Wortlaut von §4.2 verlangte für N-D nur,
   dass jeder geänderte Punkt am Ende einen Stein trägt; damit konnte auch ein Punkt, der in Z0 einer Farbe gehörte (etwa
   ein Einsatz ins Gebiet des Gegners ohne Schlagen), unter N-D fallen, entgegen der Lesart in §7 („nur neutrale Punkte
   gefüllt“). Jetzt verlangt N-D zusätzlich Z0 = 0 an jedem geänderten Punkt; sonst N-X. Ob die Lücke eine der acht
   N-Regionen betroffen hätte, ist nicht geprüft (Rohdaten nicht ausgewertet).
8. **Keine Änderung** (Hazeberry, 06.12.2026, vor dem Merge der Umsetzung): Ändert kein Punkt der Region seinen Wert und
   greift weder M-S, M-W noch M-G, war die Bedingung für N-D über eine leere Menge erfüllt („jeder geänderte Punkt …“ gilt
   leer), und der Code vergab N-D. Jetzt heißt dieser Fall **unverändert**, geprüft vor N-D und N-X. Er kann nur bei einem
   Seed der U-Region auftreten, deren Fortsetzungen uneinig sind; in einer N-Region ändert jeder Seed mindestens einen
   Punkt (Zj ≠ Z0), ein „unverändert“ dort macht die Rechnung ungültig. Ob der Fall in den Rohdaten vorkommt, ist offen.

## Nachtrag: Ergebnis Lauf 1 (06.12.2026)

**Lauf.** Workflow „Zählung – Nachrechnung Regelurteil“, Lauf 1 (Actions-Lauf 47697879137) auf `main` `95397757`.
`nachrechnung.json` und `bericht.md` unter `docs/daten/zaehlung-regelurteil-nachrechnung/lauf1/` (Ergebnisbranch
`ergebnisse/zaehlung-regelurteil-nachrechnung-lauf1`, Kopf `97c262e`).

**Gültig.** Prüfsummen wie §3; `wert0`, `wertEnde` und die 19 Kategorien von Lauf 1 exakt reproduziert; alle
Fortsetzungen legal nachgespielt; Z0 je Region über die Seeds einig.

**F1 Gebietserkennung** (App bzw. GNU Go gegen Fuegos Z0):

| Gruppe | Regionen | App = Z0 | GNU Go = Z0 |
|---|---:|---:|---:|
| beide Randfarben | 10 | 9 | 0 |
| eine Randfarbe | 9 | 8 | 0 |

Ausnahmen bei der App: die beiden K-Fälle 41|312 (8 Punkte) und 212|337 T3. In allen 8 N-Regionen und der U-Region
gleicht die App Z0 (dort durchweg 0). „GNU Go = Z0 in 0“ ist kein eigener Befund: Die Regionen sind nach Abweichung
zwischen App und GNU Go ausgewählt, wo die App Z0 gleicht, kann GNU Go es nicht.

**F2 Merkmale der Klärung** (8 N-Regionen):

| Hauptkategorie | Regionen |
|---|---:|
| N-T | 2 (286\|311 mit 17 Punkten, 41\|312 mit 29 Punkten) |
| N-G | 6 (286\|311 mit 3, 132\|301 mit 6, 226\|329 mit 4, 243\|300, 245\|318, 206\|341) |
| N-D, N-X, unverändert, uneinig | 0 |

M-G und M-D treffen in allen 8 Regionen in allen vier Seeds zu, M-S in 2 Regionen in allen vier Seeds, M-W nie. Die
U-Region 132|301 (9 Punkte) ergibt je Seed N-T, N-T, N-T, N-G. Da jede Region in jedem Seed M-G hat, wurden die
Zweige N-D, N-X und „unverändert“ nicht erreicht; die Präzisierungen Nr. 7 und Nr. 8 des Nachtrags „Umsetzung“ hätten
das Ergebnis nicht geändert.

**F3 Tot-Status an der Region:** verschieden nur in den beiden K-Fällen: 41|312 A18 (Fuego lebend, GNU Go tot);
212|337 S4, T4, S3, T2 (Fuego tot, GNU Go lebend). Wer recht hat, entscheidet die Rechnung nicht.

**Lesart.** „App“ und Z0 entstehen aus **derselben** Flächenregel (§4, wie die App zu zählen beansprucht; in den
Werkzeugen `zaehlbestandteile` bzw. `zaehle`) auf derselben Belegung; sie unterscheiden sich nur in der Tot-Liste (GNU
Gos bzw. Fuegos). „App = Z0 in 17 von 19 Regionen“ heißt deshalb: In 17 der 19 ausgewählten Regionen führen GNU Gos und
Fuegos Tot-Liste unter dieser Regel zum selben Ergebnis; in den zwei übrigen weichen die Tot-Listen an der Region ab
(F3). Es ist **kein unabhängiger Test der Gebietserkennung** der App, und Z0 ist nicht Fuegos eigene Bewertung der
Stellung, sondern die Regel aus §4 mit Fuegos Tot-Liste. (Korrigiert vor dem Merge; die erste Fassung sprach von einer
übereinstimmenden Gebietserkennung der App.) Für die Regionen mit beiden Randfarben besagt das: Auf der gegenwärtigen
Belegung sind sie nach §4 neutral, und die App zählt sie so. Die Regionen mit
beiden Randfarben waren nach Fuegos Spiel taktisch nicht geklärt: In allen 8 N-Regionen wurde eine offene Grenze
geschlossen, in 2 davon auch geschlagen; keine war nur durch Füllen neutraler Punkte unfertig. **Hypothese, nicht
gemessen:** GNU Gos abweichende Zuordnung nimmt dort einen Teil dieser Klärung vorweg (206|341: G19 bis J19 wie nach
Fuegos Spiel, E19 und F19 nicht). Die eigene Todeserkennung der App ist nicht geprüft. Die Klassen beschreiben Fuegos
Spiel mit 10 000 Simulationen je Zug, nicht richtiges Spiel.

**Offen, je auf Hazeberrys Wort:** Seki-Formulierung in `DOKU.md`; eine Untersuchung der eigenen Todeserkennung der App.
