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

Gemessen wird die **Empfindlichkeit der Statusurteile gegenüber den konkret verglichenen Aufbauverfahren** (Befehlsfolgen), nicht eine Wirkung der Zugfarbe oder der Setzreihenfolge für sich (siehe §3, Tabelle).

1. **Zugrecht-Aufbau.** Ändern Fuego und KataGo ihr Urteil über eine Kette, wenn zwischen Z-KI und Z-Gegner gewechselt wird? Beide beginnen mit derselben Folge gesetzter Steine; danach bekommt genau eine der beiden einen zusätzlichen Pass.
2. **Reihenfolge-Aufbau.** Ändern sie es beim Wechsel zwischen Z-KI und S-KI (andere Setzreihenfolge; durch den anderen letzten Stein kann sich ändern, ob ein Pass nötig ist)?
3. **Seedwechsel.** Welche Ketten wechseln beim Wechsel zwischen Z-KI und Z-KI-2 (anderer Seed, sonst gleiche Befehlsfolge)? Das ist ein Vergleichswert, keine Rauschgrenze.
4. **Einstufung.** Verändert sich dadurch die Einstufung der 81 Ketten (alle K2b)? Wenn ja, bei welchen Ketten, und wo entsteht der Unterschied nur durch fehlende Programmurteile?
5. **Folge für den Vergleich.** Was folgt aus 1 bis 4 für den Vergleich der 81 mit den 38 Ketten (Lesart; die berichteten Ergebnisse werden nicht geändert)?

Ob ein Wechsel an der Zugfarbe selbst oder an der Setzreihenfolge selbst liegt, **bleibt offen**, auch wenn ein Wechsel beobachtet wird.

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

**Was sich je Vergleich unterscheidet (§9 Nr. 2).** Der Aufbau trennt die Faktoren nicht vollständig: Z-KI und Z-Gegner unterscheiden sich im angehängten Pass (und damit in der Passhistorie und der Zugfarbe), Z-KI und S-KI in der
Setzreihenfolge und, je nach letztem Stein, ebenfalls darin, ob ein Pass nötig ist. Die Tabelle nennt deshalb nur, **was sich in den Befehlsfolgen unterscheidet**. Referenz A ist die Untersuchung (Punktreihenfolge, Zugrecht wie der Aufbau es hinterlässt, nicht neu erhoben):

| Vergleich | gesetzte Steine und Reihenfolge | angehängter Pass | Seed | Wie das Ergebnis zu formulieren ist |
| --- | --- | --- | --- | --- |
| Z-KI gegen Z-Gegner | gleich | genau eine der beiden Varianten hat einen Pass (Passhistorie und Zugfarbe unterscheiden sich) | gleich | Empfindlichkeit gegenüber diesen beiden Zugrecht-Aufbauten; ob die Zugfarbe selbst verantwortlich ist, bleibt offen |
| Z-KI gegen S-KI | **andere Reihenfolge** | kann sich unterscheiden (durch den letzten gesetzten Stein); je Stellung protokolliert | gleich | Empfindlichkeit gegenüber diesen beiden Reihenfolge-Aufbauten, einschließlich eines etwaigen Pass-Unterschieds |
| Z-KI gegen Z-KI-2 | gleich | gleich | **anderer Seed** | Vergleichswert für den Seedwechsel, keine Rauschgrenze |
| Referenz A gegen Z-KI | gleich | A hat keinen; Z-KI nur dort einen, wo A nicht die KI am Zug hatte | gleich | Kontrolle; sonst wie Z-KI gegen Z-Gegner |
| Referenz A gegen Z-Gegner | gleich | A hat keinen; Z-Gegner nur dort einen, wo A nicht den Gegner am Zug hatte | gleich | Kontrolle; sonst wie oben |
| Referenz A gegen S-KI | **andere Reihenfolge** | kann sich unterscheiden | gleich | Reihenfolge-Aufbau und mögliche Passhistorie |
| Referenz A gegen Z-KI-2 | gleich | nur dort einer, wo A nicht die KI am Zug hatte | **anderer Seed** | Seedwechsel und möglicher Passunterschied |

**Protokoll je Variante und Stellung (§9 Nr. 2):** Farbe des letzten gesetzten Steins, ob ein Pass angehängt wurde (Farbe), die belegte Zugfarbe (Beleg: `showboard` oder Aufbau), Seed, Runner. Mit diesen Angaben lässt sich nachvollziehen, welche
Befehlsfolgen verglichen wurden.

**Kontrolle: Reproduktion der ursprünglichen Variante (§9 Nr. 4).** Nach dem Aufbau der Untersuchung ist in jeder Stellung entweder die KI oder der Gegner am Zug. Damit hat in **jeder** der 18 Stellungen genau eine der Varianten
Z-KI (wenn die KI am Zug ist) oder Z-Gegner (sonst) **dieselbe Befehlsfolge wie die Untersuchung**, ohne angehängten Pass, mit denselben Seeds und denselben Programmen. Dort muss das **Kettenurteil je Programm und Stellung gleich dem
Archiv** (Referenz A) sein; das Kettenurteil entscheidet über die Reproduktion. **Zusätzliche Unterschiede der Tot-Listen** außerhalb der 81 Ketten (einzelne Steine) werden **separat gezählt** und verletzen die Kontrolle nicht. Eine Abweichung
des Kettenurteils bereits bei gleichem Aufbau wird **gesondert und zuerst** ausgewiesen, bevor Änderungen einer anderen Variante verglichen werden (§6 Nr. 3, §7).

**Zugrecht je Programm (wie in der Ausweitung, §3 dort).** KataGo: „Next player“ aus `showboard` muss die vorgesehene Farbe sein. Fuego: Abfrage, wenn `showboard` eine Zugfarbe liefert, sonst der Nachweis
über die bestätigten `play`-Befehle. Weicht es ab oder fehlt der Nachweis, fehlt das Urteil dieses Programms für die Stellung in dieser Variante (zählt zur Ausfallschwelle). Die Programme werden unabhängig beurteilt.

**Eingaben (SHA-256 beim Start des Laufs zu prüfen):**
- Stufe-C-Rohdaten (`bericht.zip`, `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`);
- `docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json` (`6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012`): die 81 Ketten und ihr Status der App;
- `docs/daten/todeserkennung-untersuchung/lauf1/rohdaten.tar.gz` (`c4c9484b59269b65d8dff37f40887491e7096d904a38a2afd9f7489b40012c94`): Referenz A (Tot-Listen von Fuego und KataGo);
- Fuego r2038 und KataGo v1.18.1 mit Netz `b18c384nbt` und Konfiguration wie in der Untersuchung; die `index.html` wird nicht benötigt (keine Zählung).

## 4. Begriffe

- **Statuswechsel** einer Kette **je Programm** zwischen zwei Varianten (oder einer Variante und Referenz A): Das Programm stuft sie in der einen tot, in der anderen lebend ein. Die Auswertung ist **gepaart** (dieselbe Kette in beiden Bedingungen).
  Je Programm und Vergleich werden berichtet (§9 Nr. 3): die **Zahl der Ketten** mit Statuswechsel und die **Zahl der Stellungen** mit mindestens einem Statuswechsel (mehrere Ketten können zur selben Stellung gehören), jeweils mit
  **Richtung** (tot → lebend und lebend → tot, von der ersten zur zweiten Variante in der Schreibweise des Vergleichs) und **Nenner**. Dazu je Stellung die Zahl der Steine, die in der Tot-Liste anders stehen (beschreibend).
- **Nenner der Faktorvergleiche:** je Programm die Ketten und Stellungen, für die (a) auf **beiden** Seiten des Vergleichs ein belegtes Urteil vorliegt und (b) die **Kontrolle** für dieses Programm in dieser Stellung **bestanden** ist. Stellungen
  mit fehlender oder abweichender Kontrolle (Kettenurteil) bleiben **nicht** im Nenner; sie werden mit Grund getrennt gezählt (nicht zuschreibbar).
- **Kategorien** K1, K2a, K2b, K3 wie in der Untersuchung (§4 dort), je Variante wie vorgesehen berichtet. **Einstufungswechsel** (je **Kette**, nicht je Programm): Die Kette hat in zwei Varianten eine verschiedene Kategorie, **berechnet mit denselben
  Programmen auf beiden Seiten** (die Programme, deren Urteil für diese Kette in beiden Varianten belegt ist). Unterscheidet sich die Kategorie nur, weil in einer Variante ein Programmurteil fehlt, ist das ein **Wechsel durch fehlende Daten** und wird
  getrennt ausgewiesen, nicht als Einstufungswechsel gezählt (Beispiel: GNU Go und KataGo „tot“, Fuego „lebend“ ergibt K3; fehlt Fuegos Datei in der zweiten Variante, ergibt dieselbe Kette dort K2b, ohne dass ein gepaartes Urteil gewechselt hat).
- **Seedwechsel** (Z-KI gegen Z-KI-2): ein Vergleichswert. Gleich viele Statuswechsel in zwei Vergleichen können bei verschiedenen Ketten auftreten; deshalb werden die Ketten je Vergleich einzeln gezeigt (§7).

## 5. Ablauf

1. **Stellungen und Ketten** aus der Untersuchung lesen, Ketten am Brett wiederfinden.
2. **Erhebung** je Programm und Stellung in **einem Job**, der die vier Varianten nacheinander ausführt (je zwei Läufe in frischen Prozessen): **derselbe Runner und dieselbe Maschine für alle Varianten einer Stellung**, damit ein
   Unterschied nicht auf verschiedene CPU-Modelle (bei KataGo) zurückgeht; 18 · 2 = **36 Jobs** (statt 144). Zugrecht je Lauf prüfen, Protokoll je Variante (§3), Maschinenprotokoll je Job.
3. **Status** je Kette, Programm und Variante aus der Tot-Liste lesen.
4. **Kontrolle** gegen Referenz A (§3), danach die **Gegenüberstellungen** (§3) mit Statuswechseln, Steinunterschieden und Einstufungswechseln.
5. **Bericht** mit den Zahlen nebeneinander, den Kettenlisten und der Lesart.

## 6. Gültigkeit

Je Teil nur gültig oder KEIN URTEIL mit Grund; ist ein Teil ungültig, endet der Lauf mit Exit 1, der Bericht entsteht trotzdem.
1. **Eingaben und Bretter (ganzer Lauf):** Prüfsumme falsch; ein Brett eines Programms nicht Stein für Stein gleich der Stufe-C-Belegung; die 18 Stellungen und 81 Ketten der Untersuchung nicht gefunden.
2. **Doppelläufe und Ausfallschwelle (je Programm und Variante, §9 Nr. 5):** Gezählt wird je unterschiedliche Stellung; Stellungen ohne belegtes Urteil (ungleiche Doppelläufe, technischer Ausfall, fehlende Datei,
   nicht verlässliches Zugrecht) verlieren das Urteil des Programms in dieser Variante. **Unterhalb der Schwelle** (weniger als 5 von 18) zählen für jeden Vergleich nur Stellungen mit belegtem Urteil auf **beiden** Seiten; der Nenner
   steht dabei (§4). **Ab der Schwelle** (5 von 18) entfällt diese Kombination aus Programm und Variante: Die Vergleiche, die genau sie benötigen, erhalten für dieses Programm KEIN URTEIL, die übrigen bleiben gültig. Der Bericht
   zeigt je Vergleich und Programm den Zustand und den Nenner, damit erkennbar bleibt, welche Aussagen die Daten noch tragen.
3. **Kontrolle (Befund, kein Abbruch):** Das **Kettenurteil** bei gleicher Befehlsfolge muss gleich dem Archiv sein (§3). Abweichungen werden **gesondert und vor den Vergleichen** ausgewiesen, je Programm und Stellung; zusätzliche Unterschiede
   der Tot-Listen außerhalb der Ketten werden separat gezählt. Stellungen mit **fehlender oder abweichender** Kontrolle bleiben für dieses Programm **nicht im Nenner** der Faktorvergleiche (§4) und werden getrennt gezählt. Die Kontrolle ist damit
   Ergebnis, nicht Gültigkeit.
4. **Einstufung (eigener Teil):** hängt an Nr. 1 und an den beteiligten Programmurteilen. Für den Einstufungswechsel zwischen Varianten gelten dieselben Programme auf beiden Seiten (§4); Unterschiede durch fehlende Daten stehen getrennt.

## 7. Bericht und Lesart

- **Urteile:** je Programm und Variante Zahl der Stellungen mit belegtem Urteil; fehlende mit Grund; **Protokoll je Variante und Stellung** (letzter gesetzter Stein, angehängter Pass, Zugfarbe mit Beleg, Seed, Runner).
- **Kontrolle zuerst:** je Programm und Stellung, ob das Kettenurteil bei gleicher Befehlsfolge gleich dem Archiv ist; Abweichungen gesondert; Tot-Listen-Unterschiede außerhalb der Ketten separat; welche Stellungen danach im Nenner bleiben.
- **Einzelstatuswechsel je Programm** (Tabelle in §3): je Vergleich Zahl der Ketten und der Stellungen mit Statuswechsel, Richtung, Nenner (§4), Liste der Wechsel mit Stellung und Kette, Steinunterschiede je Stellung; Zustand je Vergleich und
  Programm (gültig oder KEIN URTEIL mit Grund).
- **Einstufungswechsel je Kette:** mit denselben Programmen auf beiden Seiten; Wechsel durch fehlende Daten getrennt.
- **Ketten je Vergleich (statt Rauschgrenze):** Auf den gemeinsam auswertbaren Stellungen wird je Kette gezeigt, in welchen Vergleichen sie wechselt: beim Zugrecht-Aufbau (Z-KI gegen Z-Gegner), beim Reihenfolge-Aufbau (Z-KI gegen S-KI), beim Seedwechsel
  (Z-KI gegen Z-KI-2), in mehreren oder in keinem; dazu die Zahl der Ketten je Kombination.
- **Lesart:** Ein Wechsel zeigt, dass das Ausgangsurteil eines Programms **zwischen den verglichenen Aufbauverfahren** (Befehlsfolgen) variiert; ob die Zugfarbe oder die Setzreihenfolge selbst die Ursache ist, bleibt offen. Es gibt **keine Rauschgrenze** und keine
  Regel „unterhalb davon kein Einfluss“; fehlende Wechsel sind bei 18 Stellungen und einem Seed kein Beleg für die Abwesenheit eines Einflusses. Wechselt eine Kette nur beim Aufbauwechsel, nur beim Seedwechsel oder bei beiden, steht das im Bericht und wird so
  gelesen. Für Vergleiche zwischen Auswahlen mit verschiedenem Aufbau (81 gegen 38 Ketten) gilt der Vorbehalt, soweit Wechsel beobachtet sind. Ein Wechsel sagt nicht, welcher Aufbau „richtig“ ist, und nichts über das Spiel; ob er das Regelurteil berührt, ist nicht
  Gegenstand.

## 8. Grenzen

- 18 Stellungen aus Fortsetzungen von Fuego; ein Ergebnis ist keine Aussage über andere Herkunft (die 38 Ketten außerhalb von V stammen überwiegend von der alten PWA, §9 Nr. 1).
- Das Ausgangsurteil auf dem gespeicherten Brett ist kein Urteil nach gespieltem Ende; Fuego mit schwacher Suche, KataGo mit 1000 Visits.
- Zwei Läufe je Variante belegen Reproduzierbarkeit innerhalb eines Jobs, nicht über Maschinen hinweg; die Varianten einer Stellung laufen für dasselbe Programm im selben Job (§5), zwischen Stellungen können die Maschinen wechseln (in Lauf 3 der KataGo-Messung trat je beobachteter Maschinenvariante genau eine Zugfolge auf, die Ursache blieb offen); die Seed-Kontrolle fängt das nur teilweise auf.
- „Gegner am Zug“ ist keine Stellung der Praxis (die KI wäre nach einem Zug des Gegners dran); sie dient nur als Gegenprobe zum Zugrecht.

## 9. Entscheidungen (Hazeberry, 08.12.2026)

1. **Umfang:** nur die 81 Ketten in den 18 ursprünglichen Stellungen. Die offene Frage ist, ob deren Einstufung vom Aufbau oder vom Zugrecht abhängt; dieselben Bretter unter mehreren Bedingungen zu vergleichen beantwortet sie direkt.
2. **Varianten:** alle vier (Z-KI, Z-Gegner, S-KI, Z-KI-2). Z-Gegner ermöglicht den Zugrechtsvergleich; Z-KI-2 zeigt, ob sich ein Urteil schon bei der Wiederholung derselben Bedingung ändert. Für jeden Vergleich steht im Entwurf, was sich in den
   Befehlsfolgen unterscheidet (§3). *Präzisierung nach Prüfung des Entwurfs:* Der Aufbau trennt Zugrecht und Setzreihenfolge nicht vollständig (angehängter Pass, letzter gesetzter Stein); die Ergebnisse werden deshalb als Empfindlichkeit gegenüber den
   konkret verglichenen Aufbauverfahren formuliert, der angehängte Pass wird je Variante und Stellung protokolliert, und ob die Zugfarbe selbst verantwortlich ist, bleibt offen.
3. **Auswertung:** beschreibend und gepaart. Je Vergleich die Zahl der Ketten und der Stellungen mit geändertem Urteil, dazu Richtung und Nenner; mehrere betroffene Ketten können zur selben Stellung gehören. Bei 18 Stellungen wird auf den
   Vorzeichentest verzichtet.
4. **Kontrolle:** Reproduktion der ursprünglichen Variante. Je Programm und Stellung das Kettenurteil mit dem Archiv vergleichen. Eine Abweichung bereits bei gleichem Aufbau wird gesondert ausgewiesen, bevor Änderungen einer anderen Variante
   zugeschrieben werden. *Präzisierung:* Das Kettenurteil entscheidet über die Reproduktion; zusätzliche Unterschiede der Tot-Listen werden separat gezählt; Stellungen mit fehlender oder abweichender Kontrolle bleiben nicht im Nenner (§4).
5. **Ausfallschwelle:** ab fünf von 18 Stellungen je Programm und Variante. Unterhalb der Schwelle zählen für jeden Vergleich nur Stellungen mit belegtem Urteil auf beiden Seiten. Ab der Schwelle entfallen die Vergleiche, die genau diese
   Kombination aus Programm und Variante benötigen. So bleibt erkennbar, welche Aussagen die Daten noch tragen.

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (08.12.2026) gilt für die Vorabfestlegung (Entwurf). Es erteilt kein Go für die Umsetzung (Werkzeug, Tests, Workflow), keines für die Rechnung in GitHub
Actions und keines für eine Änderung an Zählvorschau, Todeserkennung oder Spiel.

## 11. Nachtrag: Umsetzung (08.12.2026)

Hazeberry hat am 08.12.2026 das Go für die Umsetzung gegeben (Werkzeug, Tests, Workflow), nach dem Merge der Vorabfestlegung (#481). Das Go für den Messlauf ist **getrennt**. Umgesetzt, nicht gerechnet. Das Spiel
(`index.html`) ist unverändert.

**Dateien.** Werkzeug `auswertung/zugrecht-sensitivitaet/lauf.js` (Befehle `stellung`, `bericht`), Workflow `.github/workflows/zugrecht-sensitivitaet.yml`, Tests `tests/zugrecht-sensitivitaet.js` (14 Tests, gegen die GTP-Attrappe
`tests/todeserkennung-attrappe.js`; in `tests/run.js` und `tests/README.md`). In `auswertung/todeserkennung-untersuchung/lauf.js` nehmen `fuegoLauf` und `kataLauf` zusätzlich einen vorbereiteten Aufbau entgegen; ohne ihn ist das Verhalten
unverändert (die 13 Tests der Untersuchung und die 14 der Ausweitung laufen weiter).

**Ablauf.** Je Programm und Stellung **ein Job** mit den vier Varianten nacheinander (derselbe Runner, je zwei Läufe in frischen Prozessen, Maschinenprotokoll bei KataGo): 18 · 2 = **36 Jobs**. Der Berichtsjob liest die Rohdaten und die entpackten Rohdaten der
Untersuchung (Referenz A), prüft die Eingaben und sichert auf `ergebnisse/zugrecht-sensitivitaet-lauf<N>`.

**Wie die Festlegungen umgesetzt sind** (wo etwas auszulegen war, steht es hier):
1. **Aufbau je Variante (§3).** Setzreihenfolge und Zugrecht sind getrennt (seit #477 sind sie in `aufbauBefehle` gekoppelt, das bleibt für die Ausweitung unverändert): Punktreihenfolge oder erst Schwarz, dann Weiß; Sollfarbe am Zug (KI oder Gegner). Hinterlässt
   der Aufbau nicht die Sollfarbe am Zug, passt die Farbe, die nach dem letzten gesetzten Stein am Zug wäre. Protokolliert werden je Variante und Stellung der letzte gesetzte Stein (Farbe, Punkt), der angehängte Pass (Farbe), die Sollfarbe, die belegte Zugfarbe mit Beleg
   (`showboard` oder Aufbau), der Seed und der Runner.
2. **Seeds.** Z-KI, Z-Gegner und S-KI wie die Untersuchung (Fuego 29400000 + Nr., KataGo `todeserkennung-katago-<Nr>`); Z-KI-2: Fuego + 1000, KataGo Suffix `-s2`.
3. **Stellungen und Ketten.** Das `ergebnis.json` der Untersuchung hat kein Feld `auswahl`; die 18 Stellungen werden aus den Ketten in der Reihenfolge ihres ersten Auftretens abgeleitet (so wie die Untersuchung sie nummerierte); Brett, Tot-Liste von GNU Go und KI-Farbe aus den Stufe-C-Zeilen.
   Ein Kurztest an den echten Daten (nur Auflisten, keine Engine): 18 Stellungen, 81 Ketten, Nummerierung gleich der der Rohdaten der Untersuchung (Stichprobe Stellung 3). Der Befehlsfolgen-Unterschied der Varianten an den echten Brettern (nur aus den Brettern abgeleitet, nicht gemessen): In 9 Stellungen hat Z-KI,
   in 9 Z-Gegner die Befehlsfolge der Untersuchung (ohne Pass), also genau eine Variante je Stellung; S-KI braucht in 10 Stellungen einen Pass, und ob ein Pass nötig ist, unterscheidet sich zwischen Z-KI und S-KI in 9 Stellungen.
4. **Kontrolle (§3, §6 Nr. 3).** Je Programm und Stellung die Variante mit der Befehlsfolge der Untersuchung (Z-KI, wenn nach dem Aufbau der Untersuchung die KI am Zug war, sonst Z-Gegner) gegen das Archiv: Das **Kettenurteil** entscheidet (bestanden, abweichend mit den Ketten, fehlt mit Grund);
   die Zahl der Steine, die in der Tot-Liste anders stehen, und davon die außerhalb der Ketten stehen separat. Nur Stellungen mit bestandener Kontrolle bleiben im Nenner der Vergleiche (auch der Vergleiche der neuen Varianten untereinander, für dieses Programm); die anderen stehen mit Grund als
   ausgeschlossen. Die Kontrolle ist Befund, kein Teil der Gültigkeit.
5. **Vergleiche (§3, §4).** Sieben Vergleiche je Programm mit der Angabe, was sich in den Befehlsfolgen unterscheidet; je Vergleich Zahl der Ketten und der Stellungen mit Statuswechsel, Richtung, Nenner (Ketten und Stellungen), Liste der Wechsel, Steinunterschiede je Stellung; keine Schwelle, kein Test.
6. **Einstufung (§4).** Je Variante K1 bis K3 wie vorgesehen (mit den belegten Programmen der Variante). Einstufungswechsel je Kette: mit den Programmen, deren Urteil in beiden Varianten belegt ist, nicht ausgefallen und mit bestandener Kontrolle; unterscheidet sich die Kategorie nur bei den
   jeweils eigenen belegten Programmen, steht der Fall getrennt. **Zwei Gründe werden unterschieden:** (a) „Wechsel durch **Kontrollabweichung**“: Die Urteile liegen in beiden Varianten vor, aber die Kategorie ändert sich nur durch ein Programm, dessen Archivkontrolle in dieser
   Stellung nicht bestanden ist (dieses Programm ist aus den gemeinsamen Programmen ausgeschlossen); (b) „Wechsel durch **fehlende Einzelurteile**“: Ein Urteil fehlt in einer der beiden Varianten. Der Bericht nennt den Grund (und das Programm) und zählt beide nicht als Einstufungswechsel.
7. **Ketten je Vergleich (§7).** Je Programm: auf den Stellungen, die in allen drei Faktorvergleichen (Zugrecht-Aufbau, Reihenfolge-Aufbau, Seedwechsel) auswertbar sind, je Kombination der Vergleiche, in denen eine Kette wechselt, die Zahl der Ketten und die Liste. Entfällt einer der drei Vergleiche, ist der Teil für dieses Programm KEIN URTEIL.
8. **Ausfallschwelle (§6 Nr. 2).** Ab 5 von 18 Stellungen ohne belegtes Urteil (ungleiche Doppelläufe, Ausfall, fehlende Datei, nicht verlässliches Zugrecht) entfällt die Kombination aus Programm und Variante (auch das Archiv wird so geprüft); Vergleiche mit ihr sind KEIN URTEIL für dieses Programm, die übrigen bleiben gültig.
   Die Teile „Urteile Fuego“ und „Urteile KataGo“ sind ungültig, wenn eine Variante entfällt (der Lauf wird rot); der Teil „Eingaben und Bretter“ gilt für den ganzen Lauf.
9. **Gültigkeit je Teil.** „Eingaben und Bretter“ (Prüfsummen von Stufe-C, Ergebnis und Rohdaten der Untersuchung, 18 Stellungen, 81 Ketten, Bretter), „Urteile Fuego“, „Urteile KataGo“. Die `index.html` wird nicht benötigt.

**Noch nicht geschehen:** Messlauf. Das Go dafür ist getrennt.

## 12. Ergebnis von Lauf 1 (10.12.2026)

Lauf 1 (Workflow-Lauf 48498725699, 36 Jobs und Bericht, alle erfolgreich) lief auf Stand `8f8174a` (main nach #483) mit Fuego r2038 und KataGo v1.18.1 (b18c384nbt, 1000 Visits). Rohdaten, `ergebnis.json` und `bericht.md` liegen unter `docs/daten/zugrecht-sensitivitaet/lauf1/`.
Die drei Teile „Eingaben und Bretter“, „Urteile Fuego“ und „Urteile KataGo“ sind gültig; die Prüfsummen der Eingaben stimmen mit den festgelegten überein.

**Belegung und Kontrolle.** Alle fünf Urteile je Programm (Z-KI, Z-Gegner, S-KI, Z-KI-2, Archiv) liegen für 18 von 18 Stellungen vor; kein Zugrecht wich ab. Die Archivkontrolle ist in allen 36 Programm-Stellungs-Paaren bestanden (Kettenurteil gleich, 0 Steine Unterschied in den Tot-Listen). Der Nenner ist je Programm voll (81 Ketten, 18 Stellungen), nichts ist ausgeschlossen.

**Statuswechsel.** In allen 14 Vergleichen (je Programm Zugrecht-Aufbau, Reihenfolge-Aufbau, Seedwechsel und Archiv gegen jede der vier Varianten) wechselt keine Kette und keine Stellung, in keiner Richtung; die Tot-Listen unterscheiden sich in keinem Stein.

**Einstufung.** In jeder Variante ergeben sich 71 Ketten K2b (Typ A) und 10 K2b (Typ B), kein K1, K2a, K3, „App gemischt“ oder „kein Urteil“. Einstufungswechsel, Wechsel durch Kontrollabweichung und Wechsel durch fehlende Einzelurteile: je 0. Ketten je Vergleich: Bei beiden Programmen wechselt keine der 81 Ketten in irgendeinem Faktorvergleich.

**Lesart (wie in §7 festgelegt).** Bei diesen 18 Stellungen und diesen Seeds hing das Ausgangsurteil beider Programme nicht vom Aufbau ab. Das ist ein Befund über die verglichenen Befehlsfolgen. Ob Zugfarbe oder Setzreihenfolge selbst ohne Einfluss sind, ist damit nicht gezeigt; bei 18 Stellungen und einem Seed je Variante ist ein fehlender Wechsel kein Beleg für fehlenden Einfluss. Eine Rauschgrenze wurde nicht festgelegt und nicht angewandt. Das Ergebnis sagt nichts darüber, welcher Aufbau „richtig“ ist, nichts über das Spiel und nichts über das Regelurteil. Es bestätigt nur, dass der Aufbau die K2b-Einstufung der Untersuchung (§1) in dieser Messung nicht verändert hat.

**Nicht geschehen:** keine Änderung an Zählvorschau, Todeserkennung oder Spiel; kein weiterer Lauf.
