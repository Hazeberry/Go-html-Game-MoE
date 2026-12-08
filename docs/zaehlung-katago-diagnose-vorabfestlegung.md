<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählung: Diagnose der ungleichen Doppelläufe in der KataGo-Messung (Vorabfestlegung)

**Stand: 07.12.2026, vor jedem Lauf. Status: Entwurf, Werkzeug und Workflow mit diesem PR, nicht gelaufen.**
Hazeberry hat am 07.12.2026 das Go für den Weg „erst Diagnose, dann entscheiden“ gegeben. Dieses Doc enthält Vorgaben;
Hazeberry liest es vor dem Merge. Der Merge ist kein Go für den Lauf. Punkte mit **Vorschlag** sind vor dem Merge zu
entscheiden (§8, entschieden am 07.12.2026). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Lauf 3 der KataGo-Messung (Actions-Lauf 47793883745, `docs/zaehlung-katago-vorabfestlegung.md`) war in **Versuch 1**
**KEIN URTEIL**: Bei Stufe B, Stellung 4 (41|312), Seed 2 spielten die beiden Durchläufe verschiedene Zugfolgen (§6 Nr. 3).
Beide begannen mit `F1 E1 G1 E2 B18 C19 A19 C18 A18 B19`; Durchlauf 1 spielte danach `L19 D1 PASS PASS`, Durchlauf 2
`PASS PASS`. Die Tot-Listen am Anfang waren gleich (18 Steine). Alle anderen Doppelläufe (14 in Stufe A, sieben der acht
Seed-Paare in Stufe B) waren gleich.

Die Joblogs (Abschnitt „Runner Image Provisioner“, „Hosted Compute Agent“) nennen Cloud und Region; die Jobs liefen auf
verschiedenen Runnern **und bei verschiedenen Anbietern**:

| | Durchlauf 1 | Durchlauf 2 |
|---|---|---|
| Versuch 1 (Lauf 3, ungleich) | `GitHub Actions 1000010617`, AWS, us-east-1, 14 Halbzüge (L19) | `GitHub Actions 1000010628`, Azure, southcentralus, 12 Halbzüge (Pass) |
| Versuch 2 (Neustart, 16:08 bis 16:35 UTC, gültig) | `…666`, Azure, eastus, 12 Halbzüge | `…663`, Azure, eastus2, 12 Halbzüge |

**Versuch 2** hat Hazeberry nach dem Ende von Versuch 1 gestartet (alle Jobs neu). Sein Bericht war gültig: dieselben F1 und
F2 wie in Versuch 1, bei 41|312 14, 12, 12, 14 Halbzüge je Seed (Versuch 1: 14, 12, 14, 14). Seine Ergebnisse sind **nicht
auf einem Ergebnisbranch gesichert**: Der Branchname enthielt nur die Laufnummer, der Branch von Versuch 1 bestand, der
Push wurde abgelehnt, der Schritt „Gültigkeit“ entfiel. Sie liegen nur in den Artefakten des Laufs (30 Artefakte, Versuch 1
wurde dort überschrieben) und im Joblog. Dieser PR sichert künftig jeden Versuch unter eigenem Namen (§3).

Die Joblogs von Versuch 1 und 2 für Seed 2 sind mit dem Anbieter vereinbar: AWS ergab 14 Halbzüge (L19), alle drei
Azure-Jobs 12 (Pass). Das sind **drei Azure-Jobs und ein AWS-Job**, ein Seed; kein Befund. Bei anderen Seeds ergaben
verschiedene Anbieter in einem Paar gleiche Halbzahlen (Versuch 2, Seed 0: AWS us-west-2 und Azure centralus, je 14), der
Anbieter allein ist also nicht in jedem Fall bestimmend. CPU-Modelle sind aus den Logs nicht ablesbar.

**Hypothese (nicht geprüft):** KataGo rechnet in verschiedenen Umgebungen (CPU-Variante oder Anbieter-Abbild) in der
letzten Stelle anders, und die knappe Wahl zwischen L19 und Pass kippt.

## 2. Frage und Abgrenzung

- **F1:** Spielen zwei Durchläufe **nacheinander im selben Job** (dieselbe Maschine) dieselbe Zugfolge?
- **F2:** Hängt die Zugfolge von der Maschinenvariante (CPU-Modell, FMA/AVX2/AVX-512, glibc, Cloud-Anbieter) ab?
- **F3:** Tritt eine der beiden Zugfolgen aus Lauf 3 wieder auf, und kippt genau die ursprüngliche Entscheidung (11. Halbzug
  L19 oder Pass nach denselben ersten zehn Halbzügen)?

Nicht Gegenstand: welche Zugfolge „richtig“ ist, eine Änderung am Verfahren der KataGo-Messung, ein neuer Messlauf, eine
Folge für die App. Die Diagnose gilt nur für diesen Fall, dieses Netz und den Pool der Actions-Runner zum Zeitpunkt des
Laufs.

## 3. Ablauf

24 gleichartige Jobs (Vorschlag §8 Nr. 1). Jeder Job: KataGo, Netz und Lizenz wie im Messlauf (`einrichten.sh`, dieselben
Prüfsummen), dann `diagnose.js maschine` (CPU-Modell, FMA/AVX2/AVX-512, Kerne, glibc, Runner, Abbild, Kernel, Node, DMI-
Felder), dann Stufe B für Stellung 4, Seed 2 **zweimal nacheinander** (frische Prozesse, `numSearchThreads = 1`,
`numEigenThreadsPerModel = 1`, dieselbe `katago.cfg` wie im Messlauf), Frist 50 Minuten je Durchlauf.

**Anbieter und Region** stehen nicht im Job, sondern im Setup-Teil seines Logs. Der Berichtsjob liest sie nach Ende aller
Jobs über die Actions-API (`diagnose.js anbieter`, braucht `actions: read`) und ordnet sie dem Job zu. Gelingt das bei einem
Job nicht, steht „unbekannt“ im Bericht; das macht den Lauf nicht ungültig (§4). Das Werkzeug ruft aus den Jobs heraus keine
Metadatendienste der Cloud ab.

**Ergebnisbranch je Versuch.** Der Berichtsjob (und die der anderen Aufträge) schreibt `ergebnisse/zaehlung-katago-…-lauf<N>`
und ab Versuch 2 `…-lauf<N>-v<Versuch>`; ein Neustart verwirft damit keine Daten mehr.

## 4. Gültigkeit

Nur zwei Zustände. KEIN URTEIL mit Grund, wenn:
1. nicht genau 24 Jobs mit je einem Verzeichnis vorliegen;
2. bei einem Job die Maschine nicht protokolliert ist oder einer der beiden Durchläufe fehlt;
3. ein Durchlauf einen technischen Ausfall hat oder die Zuggrenze erreicht;
4. ein Durchlauf nicht Stellung 4 (41|312), Seed 2 (`zaehlung-katago-29300018`) und die richtige Durchlaufnummer trägt.

Fehlende Angaben zu Anbieter und Region machen den Lauf nicht ungültig.

## 5. Einordnung (mechanisch)

Maschinenvariante = CPU-Modell, FMA, AVX2, AVX-512, glibc-Version und Cloud-Anbieter (Region steht im Bericht, ist aber nicht
Teil der Variante). Je Job: Zugfolge von Durchlauf 1 und 2. Die Zählung je Variante nimmt die Zugfolgen **beider** Durchläufe
aller Jobs der Variante.

- **Befund A:** Mindestens ein Job mit **ungleichen** Durchläufen: Die Zugwahl variierte auf demselben Runner. Ob bestimmte
  Umgebungen solche Abweichungen begünstigen, zeigt der Befund nicht.
- Sonst (alle Jobs innerhalb gleich):
  - **B1:** Mindestens zwei Varianten, mindestens zwei Zugfolgen insgesamt, und jede beobachtete Variante spielte genau eine.
    Berichtet wird das als **beobachteter Zusammenhang** mit der Jobzahl je Variante daneben; bei einer Variante mit einem
    einzigen Job ist „genau eine Zugfolge“ schwach belegt.
  - **B2:** Mindestens zwei Zugfolgen insgesamt, aber mindestens eine Variante spielte mehr als eine: Die Variante allein
    erklärt die Unterschiede nicht.
  - **B3a:** Genau eine Zugfolge, nur eine beobachtete Variante: nicht reproduziert; ob die Variante eine Rolle spielt, ist
    nicht prüfbar.
  - **B3b:** Genau eine Zugfolge, mehrere Varianten: Alle beobachteten Varianten spielten dieselbe Folge; nicht
    reproduziert, ohne Aussage über nicht beobachtete Varianten oder seltene Ereignisse.

**Entscheidung am 11. Halbzug.** Der Bericht gibt je Durchlauf aus, ob die ersten zehn Halbzüge denen aus Lauf 3 gleichen,
und den 11. Halbzug (L19, PASS, anderer Zug oder „–“); daraus je Variante die Verteilung der 11. Halbzüge unter den Läufen
mit gleichem Präfix. Eine Zugfolge, die am 11. Halbzug wie Lauf 3 spielt und erst später abweicht, steht als „andere“, ihr
11. Halbzug aber trotzdem in dieser Auswertung. So ist erkennbar, ob genau die ursprüngliche Entscheidung wieder kippt.

## 6. Lesart

- Ein Befund gilt für diesen Fall und den Runner-Pool zum Zeitpunkt des Laufs; 24 Jobs belegen keine Eigenschaft von
  KataGo allgemein. Bei B3a und B3b bleibt die Ursache aus Lauf 3 **unbekannt**; auch ein seltenes Ereignis wäre möglich.
- B1 ist ein beobachteter Zusammenhang, kein Nachweis der Ursache: In der Variante sind CPU, Abbild und Anbieter gebündelt.
- Folgen für das Verfahren der KataGo-Messung (Nachtrag, neuer Lauf) brauchen eigene Vorgaben und Hazeberrys
  Entscheidung. Mögliche Folge: beide Durchläufe eines Seeds nacheinander im selben Job, mit Maschinenprotokoll in jedem Job,
  und die Umgebungsabhängigkeit als Grenze im Doc.

## 7. Grenzen

Ein Fall, ein Seed, ein Netz, eine Suchstärke. Der Pool der Runner kann zufällig nur eine Variante liefern (dann B3a). Die
Maschinenvariante ist nur in den protokollierten Merkmalen unterschieden; die Region und das Runner-Abbild sind es nicht.

## 8. Entscheidungen (Hazeberry, 07.12.2026)

1. **Jobzahl: 24.** Je Job zwei Fortsetzungen nacheinander in frischen KataGo-Prozessen auf demselben Runner; die 48
   Fortsetzungen dienen dem Vergleich innerhalb und zwischen Runnern.
2. **Umfang: nur Stellung 4 (41|312), Seed 2 (`zaehlung-katago-29300018`).** Die Diagnose bleibt auf die beobachtete
   Abzweigung L19/Pass beschränkt.
3. **Frist: 50 Minuten je Fortsetzung, 120 Minuten je Job.** Der längste bisherige Einzeldurchlauf lag bei rund 21 Minuten.
4. **Versuch 2 von Lauf 3 sichern: ja.** Bericht, verfügbare Rohdaten und Jobprotokolle werden mit Run-ID und Versuchsnummer
   getrennt von Versuch 1 archiviert, damit die beiden Versuche später eindeutig vergleichbar bleiben (§10).

## 9. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für den Lauf
(Auftrag `diagnose` im Workflow „Zählung – KataGo“), für eine Änderung am Verfahren oder für Spielkorrekturen.

## 10. Sicherung von Lauf 3, Versuch 2

**Auftrag `sichern`** im Workflow „Zählung – KataGo“ (Eingaben `lauf_id` und `versuch`, Werkzeug
`auswertung/zaehlung-katago/sichern.js`). Für Actions-Lauf 47793883745, Versuch 2:

1. **Metadaten** (`metadaten/versuch.json`, `jobs.json`, `artefakte.json`): Run-ID, Laufnummer, Versuchsnummer, Commit,
   Start und Ende, auslösende Person; je Job Runner, Zeiten, Ergebnis, Cloud und Region (aus dem Joblog); alle Artefakte des
   Laufs mit Entstehungszeit.
2. **Joblogs** aller Jobs des Versuchs unter `joblogs/<Job>-<Job-ID>.log.txt`, darunter der Berichtsjob mit dem damals
   ausgegebenen Bericht.
3. **Rohdaten:** die 30 Artefakte (`katago-a-0` bis `-13`, `katago-b-<Stellung>-<Seed>-<Durchlauf>`), nur wenn sie im Zeitfenster
   dieses Versuchs entstanden sind (Versuch 1 wurde dort überschrieben) und ihre SHA-256 dem Digest der Actions-API
   gleicht; abgelegt als `rohdaten.tar.gz`.
4. **Bericht:** neu erzeugt mit `lauf.js bericht` aus diesen Rohdaten, mit dem Commit des Versuchs (`b42a2a12`) und dem Netz aus
   dem Workflow (dasselbe Werkzeug und dieselben Eingaben wie im Berichtsjob des Versuchs).
5. **Ablage:** Branch `ergebnisse/zaehlung-katago-lauf3-v2` unter `docs/daten/zaehlung-katago/lauf3-v2/`, getrennt von
   Versuch 1 (`ergebnisse/zaehlung-katago-lauf3`, `docs/daten/zaehlung-katago/lauf3/`). Ab sofort tragen alle Ergebnisbranches
   dieses Workflows ab Versuch 2 das Suffix `-v<Versuch>`.

**Erster Sicherungslauf (Actions 47961000245) und Korrektur.** Er legte Metadaten, `artefakte.json` (30 von 30 Artefakten mit
geprüfter SHA-256) und `rohdaten.tar.gz` ab, aber **keinen einzigen Joblog** und keinen Bericht: Die gh-Version auf dem Runner
verweigert Antworten mit Terminal-Steuerzeichen (Joblogs enthalten Farbcodes) ohne `--allow-escape-sequences`, die lokale kennt
das Flag nicht. Der Auftrag blieb korrekt rot („UNVOLLSTÄNDIG“). Dazu kamen zwei Mängel: ein übersprungener Job hat nie ein Log
(404), und Joblog-Probleme blockierten den Bericht, der nur die Rohdaten braucht. Korrigiert: `gh.js` versucht erst ohne Flag und
nur bei genau dieser Verweigerung mit Flag; übersprungene Jobs stehen mit Hinweis statt als Fehler; der Bericht entfällt nur
noch bei Problemen mit dem Versuch oder den Rohdaten; ein bestehender Ergebnisbranch wird fortgeschrieben statt abgelehnt
(zweites Commit auf `ergebnisse/zaehlung-katago-lauf3-v2`, das erste, unvollständige bleibt in der Historie). Derselbe Fehler
hätte im Auftrag `diagnose` Cloud und Region stumm auf „unbekannt“ gesetzt; `diagnose.js anbieter` nutzt jetzt dieselbe Funktion.

**Vollständig** heißt: Versuch ist ein abgeschlossener Messlauf dieser Workflowdatei, alle Jobs haben ein Joblog, alle 30
Artefakte sind vorhanden, im Zeitfenster und mit geprüfter SHA-256, und `lauf.js bericht` endet mit Exit 0. Sonst bleibt der
Auftrag rot („UNVOLLSTÄNDIG“ in `sicherung.md` mit Gründen), legt aber alles Vorhandene ab. Ob der neu erzeugte Bericht dem
damals im Joblog ausgegebenen gleicht, bleibt dem Vergleich beider Dateien überlassen; das Werkzeug prüft es nicht.

**Versuch 1** hat keine Artefakte mehr (überschrieben); seine Rohdaten und sein Bericht liegen auf `ergebnisse/zaehlung-katago-lauf3`.
Seine Metadaten und Joblogs (und damit Cloud und Region je Job) lassen sich mit demselben Auftrag und `versuch = 1` ablegen; die
Sicherung meldet dann ausdrücklich „unvollständig“, weil die Rohdaten fehlen. Das wäre ein eigener Auftrag auf Hazeberrys Wort.

## Nachtrag: Ergebnis Lauf 6, Diagnose (08.12.2026)

**Lauf.** Workflow „Zählung – KataGo“, Auftrag `diagnose`, Actions-Lauf 47964619476 (Lauf 6) auf `main` `7e71b771`, mit §8 wie
entschieden: 24 Jobs, je zwei Fortsetzungen nacheinander in frischen KataGo-Prozessen auf demselben Runner (48 Fortsetzungen),
Stellung 4 (41|312), Seed 2 (`zaehlung-katago-29300018`), 50 Minuten je Fortsetzung, 120 Minuten je Job. Alle Jobs liefen
erfolgreich. Bericht, `diagnose.json` und Rohdaten unter `docs/daten/zaehlung-katago/diagnose-lauf6/` (Ergebnisbranch
`ergebnisse/zaehlung-katago-diagnose-lauf6`).

**Archiviertes Urteil: Gültig, Befund B1.** Alle Bedingungen aus §4 erfüllt (24 Jobs, Maschine protokolliert, beide Durchläufe
vorhanden, kein Ausfall, keine Zuggrenze, richtige Einheit).

**Ergebnis.**
- **F1:** In **24 von 24** Jobs spielten die beiden Durchläufe auf demselben Runner dieselbe Zugfolge. Befund A trat nicht auf.
- **F3:** Es kamen nur die zwei Zugfolgen aus Lauf 3 vor. Alle 48 Fortsetzungen haben dieselben ersten zehn Halbzüge; am 11. Halbzug
  spielten 32 Läufe (16 Jobs) L19 und 16 Läufe (8 Jobs) Pass.
- **F2:** 5 beobachtete Maschinenvarianten (CPU-Modell, FMA, AVX2, AVX-512, glibc und Cloud), jede spielte genau eine Zugfolge:

| Maschinenvariante | Jobs | 11. Halbzug |
|---|---:|---|
| Intel Xeon 6975P-C (AWS) | 13 | L19 |
| AMD EPYC 9V45 (Azure) | 2 | L19 |
| Intel Xeon Platinum 8573C (Azure) | 1 | L19 |
| AMD EPYC 9V74 (Azure) | 3 | Pass |
| AMD EPYC 7763 (Azure) | 5 | Pass |

**Lesart.** Beobachteter Zusammenhang zwischen Maschinenvariante und Zugfolge, kein Nachweis der Ursache: Die Variante bündelt CPU,
Abbild und Anbieter. Die Gruppen lassen sich nicht allein durch den Anbieter (Azure kommt in beiden vor), den CPU-Hersteller (AMD in
beiden) oder AVX-512 (der EPYC 9V74 hat es und spielt Pass, der EPYC 9V45 hat es und spielt L19) trennen. Die Variante mit dem Xeon
8573C hat nur einen Job, „genau eine Zugfolge“ ist dort schwach belegt. Der Befund gilt für diesen Fall, dieses Netz und den
Runner-Pool zum Zeitpunkt des Laufs. Die Folgen für das Verfahren der Messung stehen im Nachtrag „Verfahren der Doppelläufe“ in
`docs/zaehlung-katago-vorabfestlegung.md`.
