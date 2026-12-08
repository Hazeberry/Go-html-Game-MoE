<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählung: KataGo als dritte Engine an den strittigen Regionen (Vorabfestlegung)

**Stand: 06.12.2026, vor jeder Umsetzung und jedem Lauf. Status: §9 entschieden, nicht umgesetzt, nicht gemessen.**
Hazeberry hat am 06.12.2026 das Go für diese Vorabfestlegung gegeben. Dieses Doc enthält Vorgaben; Hazeberry liest es vor
dem Merge. Der Merge ist kein Go für die Umsetzung und keines für den Lauf. Punkte mit **Vorschlag** sind vor dem Merge zu
entscheiden (§9). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Regelurteil mit Fuego und Nachrechnung (`docs/zaehlung-regelurteil-vorabfestlegung.md`,
`docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md`, je Nachtrag „Ergebnis Lauf 1“): Mit derselben Flächenregel
(§4 des Regelurteils) ergeben GNU Gos und Fuegos Tot-Liste in 17 von 19 Regionen dasselbe. In zwei Regionen weichen die
Tot-Listen ab, und dort hängt die Zuordnung an Leben und Tod:

- **212|337 Ende**, Punkt T3 (eine Randfarbe): S4, T4, S3, T2 sind für Fuego tot, für GNU Go lebend (GNU Go führt die
  Gruppe als Seki). Mit GNU Gos Liste zählt T3 für Schwarz (wie die App), mit Fuegos für Weiß.
- **41|312**, Region mit 8 Punkten (beide Randfarben): A18 ist für Fuego lebend, für GNU Go tot.

Wer recht hat, ist offen. Hazeberry: eine dritte Engine dazunehmen, KataGo.

## 2. Frage und Abgrenzung

- **F1 (Hauptfrage, Todeserkennung):** Wie stuft KataGo die strittigen Steine ein (tot, lebend, Seki): S4, T4, S3, T2
  bei 212|337 und A18 bei 41|312? Mit wem stimmt KataGo je Stein überein?
- **F2 (beschreibend):** KataGos Tot-Liste und Zählung nach §4 (Z0) an allen 19 Regionen, neben GNU Go (App-Spalte) und
  Fuego.
- **F3 (nur die zwei Stellungen der Hauptfrage):** Bleibt KataGos Urteil nach dem Ausspielen bestehen (fertig wie beim
  Fuego-Verfahren, oder nicht)?

**Keine Mehrheitsentscheidung.** Drei Programmurteile stehen nebeneinander; Übereinstimmung zweier Programme ist kein
Beweis. KataGo ist deutlich stärker als GNU Go und Fuego mit 10 000 Simulationen; auch sein Urteil bleibt das eines
Programms mit der festgelegten Suchstärke. Nicht Gegenstand: die eigene Todeserkennung der App, Spielstärke, eine
Änderung an Zählung oder Spiel.

## 3. Einheiten

Dieselben 14 Stellungen mit den 19 Regionen wie im Regelurteil, dieselbe Nummerierung (Nachtrag „Umsetzung“ des
Regelurteils), derselbe Aufbau: Zugfolge für die Anfangsstellungen, Belegung für 212|337 Ende (Schwarz am Zug).
Eingaben über SHA-256 gebunden: `docs/daten/zaehlung-punkte/lauf1/ergebnis.json` (`28a0c43b…`),
`docs/daten/zaehlung-regelurteil/lauf1/rohdaten.tar.gz` (`ca62c915…`, für Fuegos Tot-Listen) und das Stufe-C-Archiv
wie im Regelurteil.

## 4. Programm (Stand der Prüfung 06.12.2026)

- **KataGo v1.18.1, CPU-Backend Eigen mit AVX2**: Release-Asset `katago-v1.18.1-eigenavx2-linux-x64.zip`, von GitHub
  angegebener Digest `sha256:33e79780dbe3bf6ee859e16f64952cdfc90f7210c8f71ad978ffcba85ad20d79` (aus der Release-API
  gelesen, die Datei selbst nicht geladen). v1.18.2 (30.08.2026) enthält nur CUDA-Builds; der Hinweis dort verweist für
  andere Backends auf v1.18.1. Läuft auf `ubuntu-24.04` in Actions; fehlt AVX2 auf dem Runner, ist das ein technischer
  Ausfall (KEIN URTEIL).
- **Lizenz des Programms:** Die `LICENSE` des Repos gewährt die Nutzung mit MIT-üblichem Wortlaut („Permission is hereby
  granted, free of charge, …“) für den eigenen Inhalt; eingebettete Fremdbibliotheken haben eigene Lizenzen. KataGo läuft
  nur als Schiedsrichter in Actions, wie GNU Go und Fuego; kein Code und keine Gewichte werden ins Projekt übernommen.
- **Netz (Vorschlag §9 Nr. 1):** ein Netz von katagotraining.org, festgelegt im Nachtrag „Umsetzung“ mit Dateiname und
  SHA-256. **Lizenz der Netze:** Den Wortlaut hat Hazeberry geliefert (Nachtrag „Lizenz der Netze“; README und `LICENSE`
  des Repos sagen nichts dazu). In der Umsetzung bleibt zu prüfen, ob **die konkret heruntergeladene Netzdatei** unter
  die dort dokumentierte KataGo Neural Network License fällt: ein Netz des Laufs „kata1“, kein „zhizi“-Netz, nicht von
  „extra_networks“ eines externen Beiträgers, belegt über die abgelegte Netzübersicht (§9 Nr. 2) mit Dateiname und SHA-256.
- **Befehle:** `final_status_list` steht in KataGos Liste bekannter GTP-Befehle (verifiziert); laut Quelltext (nur aus
  einer Zusammenfassung gelesen, in der Umsetzung zu bestätigen) nimmt er `alive`, `dead`, `seki` und entscheidet über
  eine Suche mit Besitzwerten. `kata-analyze … ownership true` liefert je Punkt einen Besitzwert in [−1, 1] aus Sicht
  der Farbe am Zug (verifiziert in `docs/GTP_Extensions.md`). Regeln über den Konfigurationsschlüssel `rules=chinese`
  (README) oder `kata-set-rules chinese`.

## 5. Ablauf

**Einstellungen** (Konfigurationsdatei im Repo, im Bericht mit SHA-256): `rules = chinese`, Komi 7,5, ein Suchthread,
feste Visits je Zug (Vorschlag §9 Nr. 3: 1000), Zugwahl ohne Temperatur (bester Zug), kein Aufgeben, kein Pondern,
Zufallsquellen über die dafür vorgesehenen Schlüssel fest gesetzt. Welche Schlüssel das sind und ob KataGo damit
bitgleich antwortet, prüft die Umsetzung; die Gültigkeitsregel (§6) prüft es im Lauf.

**Stufe A – alle 14 Stellungen:**
1. Aufbau wie §3; Brettvergleich über `list_stones` wie im Regelurteil.
2. `final_status_list dead` und `final_status_list seki`; Zählung Z0(KataGo) der Regionspunkte nach §4 mit KataGos
   Tot-Liste.
3. Besitzwerte nach einer abgeschlossenen Suche mit genau der festgelegten Visitszahl, beschreibend (Besitzwert je
   Regionspunkt und je strittigem Stein). **Maßgeblich ist genau eine Ausgabe:** das Besitzfeld (361 Werte) der
   Analyseausgabe, deren Wurzel die festgelegte Visitszahl erreicht hat, nach Ende der Suche. Zwischenausgaben (die
   `kata-analyze` in Intervallen schreibt) zählen nicht. Mit welchem Befehl die Suche so begrenzt und die Ausgabe genau
   einmal gelesen wird (etwa `kata-analyze` mit Abbruch nach Erreichen der Visits, oder ein Befehl, der eine
   abgeschlossene Suche mit Analyse ausgibt), legt die Umsetzung fest und prüft sie an Testläufen; die erreichte Zahl
   der Visits steht im Bericht. Erreicht die Suche die Zahl nicht oder überschreitet sie sie, ist das ein technischer
   Ausfall (§6).
4. Jeder Ablauf zweimal in frischen Prozessen. **Verglichen werden** (§6 Nr. 3):
   - die Antworten auf `final_status_list dead` und `final_status_list seki` als **Punktmengen** (Reihenfolge und
     Leerzeichen egal, jede Koordinate muss gültig sein);
   - die Besitzwerte aus Nr. 3 **Punkt für Punkt mit höchstens 0,001 Abweichung** (Betrag), nachdem jeder Wert als Zahl
     gelesen ist; dazu muss die erreichte Visitszahl in beiden Läufen gleich sein;
   - in Stufe B die Zugfolge Zug für Zug als Text (nach Großschreibung) und die Tot-Listen am Ende als Punktmengen.

**Stufe B – nur 212|337 und 41|312:** Fortsetzung wie im Fuego-Verfahren: KataGo zieht für beide Farben (`genmove`) ab der
Farbe am Zug bis zu zwei Pässen in Folge oder höchstens 150 Halbzügen; am Ende Tot-Liste und Zählung Zj nach §4. Vier
Läufe mit verschiedenen Zufallsquellen, wenn KataGo einen Seed annimmt; sonst ein Lauf (Vorschlag §9 Nr. 4). Jeder Lauf
zweimal.

**Auswertung (mechanisch):**
- F1 je strittigem Stein: KataGos Status (tot, lebend, Seki) aus Stufe A; Vermerk „wie GNU Go“, „wie Fuego“, „wie
  keiner“ (Seki zählt als lebend gegenüber Fuegos und GNU Gos Tot-Liste; dass GNU Go die Gruppe bei 212|337 als Seki
  führt, wird daneben genannt).
- F2 je Region: Z0(KataGo) gleich App (GNU Gos Liste) ja/nein, gleich Z0(Fuego) ja/nein; Steine angrenzender Ketten mit
  abweichendem Status je Programmpaar.
- F3: Kategorie wie im Fuego-Verfahren (fertig: A/G/K gegen App und GNU Go, dazu „wie Fuego“; N; U mit Grund), mit
  KataGo statt Fuego.

## 6. Gültigkeit

Nur zwei Zustände. KEIN URTEIL für den ganzen Lauf mit Grund, wenn:
1. eine Prüfsumme (Programm-Zip, Programmdatei, Netz, Konfiguration, Eingaben) nicht stimmt;
2. KataGos Brett nach dem Aufbau nicht der Belegung gleicht;
3. zwei Läufe desselben Ablaufs nach den Vergleichsregeln in §5 Stufe A Nr. 4 ungleich sind (Punktmengen ungleich,
   ein Besitzwert weicht um mehr als 0,001 ab, Visitszahl oder Zugfolge verschieden);
4. eine der 14 Stellungen oder eine der 19 Regionen fehlt, oder ein strittiger Stein nicht auf dem Brett steht.

Ein technischer Ausfall in Stufe B (Befehl abgelehnt, Prozess beendet, Antwort unlesbar) oder eine Fortsetzung an der
Zuggrenze ergibt für F3 der betroffenen Region **U** mit Grund, nicht KEIN URTEIL für F1 und F2.

## 7. Bericht und Lesart

- F1 als Tabelle je Stein: GNU Go, Fuego, KataGo; Besitzwert von KataGo daneben.
- F2 als Tabelle je Region; Zusammenfassung je Gruppe (beide Randfarben, eine Randfarbe).
- F3 je Region mit Halbzügen und Zuggrenze.
- **Lesart:** Stimmt KataGo bei einem Stein mit GNU Go oder Fuego überein, heißt das nur, dass zwei Programme gleich
  urteilen. Eine Folge für die App (etwa eine Änderung der Zählvorschau oder der Todeserkennung) braucht eine eigene
  Vorabfestlegung und ein Go.

## 8. Grenzen

Zwei strittige Regionen und 19 Regionen insgesamt, ausgewählt nach Abweichung; ein Netz, eine Suchstärke, auf CPU. Die
Besitzwerte sind Schätzungen eines Netzes mit Suche, kein Beweis. 212|337 ist eine Endstellung ohne gespeicherte Zugfolge;
die Farbe am Zug ist festgelegt (Schwarz), nicht bekannt.

## 9. Vor dem Merge zu entscheiden

1. **Netz (Vorschlag: das zum Zeitpunkt der Umsetzung als „strongest confidently-rated“ geführte Netz der Größe
   b18c384nbt; ist es auf CPU für Stufe B zu langsam, ein b15c192-Netz).** Festgelegt mit Dateiname und SHA-256 im
   Nachtrag „Umsetzung“.
2. **Lizenz der Netze (Vorschlag, präzisiert nach Hazeberrys Durchsicht):** Beides gehört zur Prüfung, der Download allein
   erfüllt sie nicht.
   - **Beleg:** Der Workflow legt die Lizenzseite (`katagotraining.org/network_license/`) und die Netzübersicht, auf der
     das gewählte Netz steht, im ersten Schritt als Dateien mit SHA-256 ab; fehlt eine, bricht der Lauf ab. Das belegt,
     welcher Text vorlag.
   - **Inhaltliche Prüfung:** Der Nachtrag „Umsetzung“ zitiert die Passage, die für **das konkret gewählte Netz**
     (Dateiname, SHA-256) gilt, und ordnet die geplante Nutzung ihr zu: Herunterladen in GitHub Actions, Ausführen als
     Schiedsrichter, Veröffentlichung der Ergebnisse (Tot-Listen, Besitzwerte, Züge) im Repo, **keine** Weitergabe oder
     Ablage der Gewichte im Repo. Hazeberry liest diese Passage vor dem Go für den Lauf. Ist sie unklar oder deckt sie
     die Nutzung nicht, kein Lauf.
   - Da katagotraining.org aus der Arbeitsumgebung nicht erreichbar ist, kommt der Wortlaut entweder aus einem Workflow-
     Lauf, der nur die Seiten ablegt (eigenes Go), oder Hazeberry liefert ihn. **Hazeberry hat ihn am 06.12.2026
     geliefert** (Nachtrag „Lizenz der Netze“ unten); der Beleg im Workflow bleibt Pflicht.
3. **Visits je Zug (Vorschlag: 1000).**
4. **Seeds in Stufe B (Vorschlag: vier, wenn KataGo einen Seed annimmt; sonst ein Lauf, zweimal).**
5. **Umfang von Stufe B (Vorschlag: nur 212|337 und 41|312).** Alternative: alle 14 Stellungen (deutlich längere
   Laufzeit auf CPU).

**Entschieden (Hazeberry, 06.12.2026): §9 Nr. 1 bis 5 wie vorgeschlagen.** Netz: ein kata1-Netz der Größe b18c384nbt
(kein zhizi-Netz), das zum Zeitpunkt der Umsetzung als „strongest confidently-rated“ geführt wird, ersatzweise b15c192,
wenn es auf CPU für Stufe B zu langsam ist; Lizenzprüfung mit Beleg und zitierter Passage; 1000 Visits je Zug; vier
Seeds in Stufe B, wenn KataGo einen Seed annimmt, sonst ein Lauf (je zweimal); Stufe B nur an 212|337 und 41|312.

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für Umsetzung,
Lauf, Spielkorrekturen oder Schalter. Die Regel in `CLAUDE.md` („GNU Go und Fuego laufen nur als Gegner und Schiedsrichter
in Actions“) gilt sinngemäß für KataGo; eine Änderung an `CLAUDE.md` folgt nur auf Hazeberrys Wort.

## Nachtrag: Lizenz der Netze (06.12.2026)

Hazeberry hat den Text der Seite „katagotraining.org – Neural Network License“ am 06.12.2026 in die Sitzung kopiert. Der
Beleg mit SHA-256 aus dem Workflow (§9 Nr. 2) steht noch aus; weicht der abgelegte Text inhaltlich ab, gilt er und
dieser Nachtrag wird korrigiert.

**Geltungsbereich (Wortlaut):** „The following license applies to the official KataGo neural network files and
checkpoints available on this site katagotraining.org, including all networks on the https://katagotraining.org/networks/
page in the "kata1" run, with a few exceptions, indicated further below.“

**Lizenz („KataGo Neural Network License“, Copyright 2026 David J Wu), maßgebliche Passage:** „Permission is hereby granted,
free of charge, to any person obtaining a copy of the neural net files or training weight files (the "Software"), to deal
in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.“ Dazu ein Haftungsausschluss („AS IS“).

**Ausnahmen laut Seite:** Netze des Laufs „g170“ stehen unter CC0; die „zhizi“-Netze (z. B. „kata1-zhizi-b28c512nbt-…“)
unter einer eigenen Lizenz mit gleichem Wortlaut (Copyright hzyhhzy & zhizigo.com); Netze externer Beiträger auf der Seite
„extra_networks“, die nicht als „KataGo“-Netz bezeichnet sind, haben laut Seite nicht unbedingt ausdrückliche Bedingungen.

**Zuordnung zur geplanten Nutzung (Vorschlag, Hazeberry bestätigt vor dem Go für den Lauf):**
- Gewählt wird ein Netz des Laufs **„kata1“**, das **kein** „zhizi“-Netz ist (Dateiname beginnt mit `kata1-b…`); dafür gilt
  die oben zitierte KataGo Neural Network License. Netze von „extra_networks“ externer Beiträger sind ausgeschlossen.
- Herunterladen in GitHub Actions und Ausführen als Schiedsrichter ist „use“; die Veröffentlichung von Ergebnissen
  (Tot-Listen, Besitzwerte, Züge) ist keine Kopie der Gewichte.
- **Hinweispflicht** („shall be included in all copies or substantial portions of the Software“): Schon der Download
  erzeugt eine Kopie auf dem Runner (korrigiert nach Hazeberrys Durchsicht; die erste Fassung meinte, die Bedingung werde
  nicht ausgelöst). Der Workflow legt deshalb den **vollständigen Lizenztext** (die abgelegte Lizenzseite, §9 Nr. 2) im
  selben temporären Verzeichnis wie die Netzdatei ab, bevor KataGo startet; fehlt er dort, bricht der Lauf ab.
- Die Gewichte werden **nicht** ins Repo gelegt, nicht in Actions-Artefakte und nicht weitergegeben; Repo und Artefakte
  enthalten nur die Auswertung. Die veröffentlichten Tot-Listen, Besitzwerte und Zugfolgen enthalten keine Netzgewichte
  und brauchen aus dieser Klausel keinen Lizenzhinweis.
- Im Bericht stehen vom Netz nur Dateiname und SHA-256.

## Nachtrag: Umsetzung (07.12.2026)

Werkzeug `auswertung/zaehlung-katago/lauf.js` (Stufe A, Stufe B, Bericht), Konfiguration
`auswertung/zaehlung-katago/katago.cfg`, Einrichtung `auswertung/zaehlung-katago/einrichten.sh`, Workflow
`.github/workflows/zaehlung-katago.yml` (Aufträge „vorbereiten“ und „lauf“), Tests `tests/zaehlung-katago.js` gegen eine
KataGo-Attrappe (`tests/zaehlung-katago-attrappe.js`).

**Am Programm geprüft (lokal, Funktionstest, keine Messung).** KataGo v1.18.1 Eigen AVX2 lokal geladen; SHA-256 des Zips
gleich dem Digest aus §4; SHA-256 der Programmdatei `katago` `05c3450274bb8008e57e3011a7c80eb6e370ea395d29ab49c400bda9473766b1`.
Die Datei ist ein AppImage; sie läuft ohne FUSE nach `--appimage-extract` über `squashfs-root/AppRun`. Für den
Funktionstest diente das Netz `g170-b20c256x2-s4384473088-d968438914` aus dem GitHub-Release v1.4.0 (Lauf „g170“, laut
Lizenzseite CC0); es ist **nicht** das Netz der Messung. Ergebnisse an Archivstellungen wurden dabei weder ausgewertet
noch berichtet (eine Stellung, 212|337, nur 15 Visits, nur ob die Abläufe ohne Fehler durchlaufen).

Festlegungen, die §4 bis §6 offen ließen:

1. **Besitzwerte (§5 Stufe A Nr. 3):** `kata-search_analyze <Farbe am Zug> rootInfo true ownership true`. Der Befehl sucht
   bis `maxVisits` und gibt **genau eine** Analyse aus; `rootInfo visits` war im Test gleich der Vorgabe (20 und 1000).
   Die Besitzwerte gelten aus Sicht der gesuchten Farbe (geprüft: dieselbe Stellung für Schwarz und Weiß gesucht ergab
   umgekehrte Vorzeichen); das Werkzeug rechnet sie auf **Schwarz positiv** um. Weicht `rootInfo visits` von 1000 ab,
   ist das ein technischer Ausfall.
2. **`final_status_list`:** nimmt `dead`, `seki`, `alive` an (geprüft). Seine Dauer hing im Test **nicht** von `maxVisits`
   ab (200 und 20 Visits: 18 s und 17 s je Prozess); KataGo bestimmt den Status offenbar mit einer eigenen, festen Suche.
   F1 beruht damit auf dieser Suche, nicht auf den 1000 Visits; die Besitzwerte aus Nr. 1 (1000 Visits) stehen daneben.
   Das ist eine Beobachtung an der Laufzeit, nicht am Quelltext.
3. **Determinismus:** Ein Such- und ein Eigen-Thread, feste `nnRandSeed` und `searchRandSeed`, Temperatur 0. Zwei Prozesse
   gaben im Test byte-gleiche Analyseausgaben. Mit vier Eigen-Threads unterschieden sich zwei Läufe und es gab keinen
   Zeitgewinn; deshalb `numEigenThreadsPerModel = 1`.
4. **Seeds:** Die Schlüssel `nnRandSeed` und `searchRandSeed` werden je Prozess über `-override-config` gesetzt (geprüft:
   gleicher Seed, gleiche Züge; anderer Seed, andere Züge). Stufe A: `zaehlung-katago-a`; Stufe B:
   `zaehlung-katago-<29300000 + 4 · Stellungsnummer + j>`, j = 0 … 3 (Stellungsnummern wie im Regelurteil; Stufe B an Nr. 4
   = 41|312 und Nr. 5 = 212|337).
5. **Brettvergleich** über `showboard` (KataGo kennt kein `list_stones`).
6. **Pflichtschlüssel:** KataGo verlangt in der Konfiguration auch `resignThreshold`, `resignConsecTurns`, `lagBuffer` und
   `logDir`, obwohl Aufgeben aus ist; sie stehen ohne Wirkung auf die Messung in `katago.cfg`.
7. **Laufzeit und Jobs:** Eine Suche mit 1000 Visits dauerte lokal mit dem Testnetz (b20c256) rund 137 s. Stufe B läuft
   deshalb je Stellung, Seed und Durchlauf in einem eigenen Job (16 Jobs, je höchstens 350 Minuten); Stufe A je Stellung
   in einem Job mit beiden Läufen. Damit ein Zeitabbruch nach §6 ein technischer Ausfall (U für F3) bleibt und nicht als
   fehlende Datei den ganzen Lauf ungültig macht, hat Stufe B eine eigene Frist von 320 Minuten (`--frist`): Danach endet
   die Fortsetzung mit dem Grund „Zeitgrenze des Jobs erreicht“, und die Datei wird geschrieben. Ein technischer Ausfall in
   einem der zwei Läufe eines Seeds macht diesen Seed zum Ausfall (U für F3), nicht zu einem ungleichen Doppellauf. Fehlt
   eine Datei trotzdem (etwa weil der Runner ausfällt), ist das KEIN URTEIL (§6 Nr. 4). Ob b18c384nbt für Stufe B zu
   langsam ist (§9 Nr. 1, Ersatz b15c192), zeigt erst der Lauf; dann entscheidet Hazeberry.
8. **Vergleich mit Fuego** aus den Rohdaten des Regelurteils, erster Seed (wie der Vermerk zum Tot-Status dort): Fuegos
   Tot-Liste und Z0 für F1 und F2, Fuegos Zj für „wie Fuego“ in F3.
9. **Netz und Lizenzbeleg:** Der Auftrag „vorbereiten“ (eigenes Go) legt Lizenzseite und Netzübersicht mit SHA-256 ab, nennt
   die kata1-Netze b18c384nbt ohne zhizi und bestimmt mit `netz_url` die SHA-256 einer Netzdatei, ohne die Gewichte
   abzulegen. Danach werden `NETZ_DATEI`, `NETZ_URL`, `NETZ_SHA` im Workflow gesetzt (eigener PR mit Nachtrag „Netz“,
   darin die Passage der Lizenz für genau dieses Netz). Bis dahin sind sie leer, und „lauf“ bricht ab. `einrichten.sh`
   prüft vor jedem Lauf die Prüfsummen, den Netznamen (`kata1-b18c384nbt-…` oder `kata1-b15c192-…`, kein zhizi) und zwei
   Sätze der Lizenzseite und legt den Lizenztext neben die Netzdatei (Hinweispflicht). Der Berichtsjob legt die beiden
   Seiten des Lauftags mit SHA-256 im Ergebnis ab. `tests/zaehlung-katago.js` lässt beide Zustände zu: alle drei Werte leer, oder alle
   gesetzt, zueinander passend (Name nach dem Muster oben, URL endet auf den Namen, SHA-256 mit 64 Hexzeichen) und mit
   Dateiname und SHA-256 genau so im Nachtrag „Netz“. Bis zum Lauf beruhen alle Tests auf einer KataGo-Attrappe; die
   Bewertung der fünf strittigen Steine durch echtes KataGo steht aus.

## Nachtrag: Netz (07.12.2026)

**Belege.** Auftrag „vorbereiten“, Lauf 1 (Actions-Lauf 47792154399) und Lauf 2 (47792477435, mit `netz_url`) auf `main`
`68ea52c9`; abgelegt unter `docs/daten/zaehlung-katago/vorbereitung-lauf1/` und `…/vorbereitung-lauf2/`. Die Seiten hatten
in beiden Läufen dieselben Prüfsummen (die Seiten liegen byte-gleich als `.html.txt` im Repo, weil fremder Inhalt keinen
Lizenzkopf des Projekts bekommt; der Workflow legt sie künftig gleich so ab): `network_license.html` SHA-256
`590837548c66daca592955910aeeea36634daa49c722b1a80f6e24c0b714657e`, `networks.html`
`e9664a3d89b3b7dd16dea4a8a99e42440809bb1576b4a86e84fb4ee1319ff737`. Die abgelegte Lizenzseite enthält die Sätze des
Nachtrags „Lizenz der Netze“ (Geltungsbereich mit „kata1“, Copyright 2026 David J Wu, Erlaubnis für „the neural net files
or training weight files“, Hinweispflicht, Ausnahmen g170 und zhizi); geprüft am abgelegten Text.

**Abweichung von §9 Nr. 1 (entschieden von Hazeberry, 07.12.2026).** Die Seite führt als „Strongest confidently-rated
network“ **kein** b18c384nbt-Netz, sondern `kata1-tf3-b11c768-s12382M-d6533M` (Elo 14635,1 ± 15,7). Ein b18c384nbt-Netz,
das so geführt wird, gibt es also nicht. Hazeberry hat entschieden: das b18c384nbt-Netz mit der höchsten Elo der Seite.

**Festgelegtes Netz:**
- Datei: `kata1-b18c384nbt-s9996604416-d4316597426.bin.gz`
- URL: `https://media.katagotraining.org/uploaded/networks/models/kata1/kata1-b18c384nbt-s9996604416-d4316597426.bin.gz`
- SHA-256: `9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d`
- Elo laut Seite: 13623,4 ± 13,7 (4015 Partien), hochgeladen am 26.05.2024. Die nächsten b18c384nbt-Netze liegen mit
  13615,1 ± 13,6 und 13609,9 ± 13,5 innerhalb dieser Unsicherheit; die Wahl folgt dem höchsten Punktwert.

**Lizenz für genau dieses Netz.** Es ist ein Netz des Laufs „kata1“ (Name `kata1-b18c384nbt-…`), kein „zhizi“-Netz und
nicht von „extra_networks“; für es gilt die KataGo Neural Network License mit der im Nachtrag „Lizenz der Netze“ zitierten
Passage. Nutzung wie dort: Herunterladen und Ausführen in Actions, Lizenztext neben der Netzdatei auf dem Runner, keine
Ablage der Gewichte in Repo oder Artefakten.

**Werte im Workflow:** `NETZ_DATEI`, `NETZ_URL`, `NETZ_SHA` wie oben; `tests/zaehlung-katago.js` prüft, dass sie
zueinander und zu diesem Nachtrag passen. Ob das Netz auf CPU für Stufe B schnell genug ist, zeigt erst der Lauf (§9 Nr. 1,
Ersatz b15c192, Entscheidung Hazeberry).

## Nachtrag: Verfahren der Doppelläufe (08.12.2026)

**Anlass.** Lauf 3 war in Versuch 1 **KEIN URTEIL**: Die beiden Durchläufe von 41|312, Seed 2 liefen in getrennten Jobs und
spielten verschiedene Zugfolgen. Die Diagnose (Actions-Lauf 47964619476, `docs/zaehlung-katago-diagnose-vorabfestlegung.md`;
Rohdaten und Bericht auf `ergebnisse/zaehlung-katago-diagnose-lauf6`) ließ denselben Fall in 24 Jobs je zweimal nacheinander in
frischen Prozessen laufen:
- In **24 von 24 Jobs** waren beide Durchläufe gleich.
- Es kamen nur die zwei Zugfolgen aus Lauf 3 vor (11. Halbzug L19 oder Pass).
- Die 5 beobachteten Maschinenvarianten (CPU-Modell, Merkmale, Cloud) spielten je genau eine: 13 Jobs mit dem Intel Xeon 6975P-C
  (AWS), 2 mit dem EPYC 9V45 und 1 mit dem Xeon Platinum 8573C (Azure) spielten L19; 3 mit dem EPYC 9V74 und 5 mit dem EPYC 7763
  (Azure) spielten Pass.
- Das ist ein beobachteter Zusammenhang mit dem CPU-Modell, kein Nachweis der Ursache; die Variante mit dem Xeon 8573C hat nur einen
  Job. Er gilt für diesen Fall, dieses Netz und den Runner-Pool zum Zeitpunkt des Laufs.

**Entscheidung (Hazeberry, 08.12.2026).** Beide Wiederholungen eines Seeds werden **nacheinander im selben Job, jeweils in einem
frischen Prozess** ausgeführt. **CPU-Modell und Runner-Abbild werden mit dem Ergebnis gespeichert**, damit die Reichweite der
Reproduzierbarkeitsaussage klar bleibt.

**Änderungen am Verfahren** (ersetzen, wo sie abweichen, §5 und §6; ihre Vergleichsregeln bleiben):
1. **Stufe A** lief schon so (zwei Läufe je Job). **Stufe B** läuft statt in 16 Jobs (je Durchlauf einer) in **8 Jobs** (Stellung 4 und
   5, Seed 0 bis 3), die beide Durchläufe nacheinander ausführen; Artefakt je Stellung und Seed (`katago-b-<Stellung>-<Seed>`),
   Jobgrenze 120 Minuten, Frist 50 Minuten je Durchlauf.
2. **Maschinenprotokoll je Job** (`maschine-a-<Stellung>.json`, `maschine-b-<Stellung>-<Seed>.json`): CPU-Modell, FMA, AVX2, AVX-512,
   Kerne, glibc, Kernel, Runner, Runner-Abbild (`ImageVersion`), DMI-Felder. Der Bericht listet die 22 Maschinen (Tabelle „Maschinen
   (je Job)“) und das CPU-Modell je Seed der Fortsetzungen (`katago.json`: `maschinen` und `fortsetzungen[].maschine`).
3. **§6 Nr. 3 neu:** Ungleiche Antworten zweier Läufe **desselben Jobs** (Punktmengen, Visits, Besitzwerte über 0,001, Zugfolge,
   Tot-Listen am Ende) machen den Lauf zu KEIN URTEIL. Ein Vergleich über Jobs entfällt, weil jeder Seed nur noch in einem Job liegt.
4. **§6 Nr. 5 neu:** Zu jedem der 22 Jobs gibt es ein Maschinenprotokoll mit CPU-Modell und Abbild, und beide Durchläufe nennen
   denselben Runner wie dieses Protokoll (die Ergebnisdateien tragen `runner`). Das belegt „im selben Job“; fehlt etwas, KEIN URTEIL.

**Lesart.** Die Reproduzierbarkeit der Doppelläufe gilt für die protokollierte Maschine. Bei 41|312, Seed 2, trat je beobachteter Runner-Variante genau eine Zugfolge auf. Welches Merkmal der Variante den Unterschied verursachte, bleibt offen. Ergebnisse von Jobs mit verschiedenen CPU-Modellen sind nicht gleichzusetzen, und eine Aussage zu F3
nennt das CPU-Modell des Jobs. F1 und F2 (Tot-Listen, Besitzwerte) waren in beiden Versuchen von Lauf 3 gleich, obwohl die Jobs auf
verschiedenen Runnern liefen; dass sie nie vom CPU-Modell abhängen, ist damit nicht gezeigt.

**Lauf 3 behält sein damaliges Urteil.** Versuch 1 bleibt KEIN URTEIL; Versuch 2 war nach den damals geltenden Regeln (Doppelläufe in
getrennten Jobs) gültig und wird nicht nach dem neuen Verfahren umbewertet. Der Bericht liest Läufe nach dem früheren Verfahren
weiter: `lauf.js bericht --verfahren alt` (Standard ist `neu`), und die Sicherung (`sichern.js`) erkennt das Verfahren an den
Artefaktnamen (16 Stufe-B-Artefakte: alt, 8: neu). Gesichert ist Versuch 2 auf `ergebnisse/zaehlung-katago-lauf3-v2`.

**Nicht Teil dieses Nachtrags:** ein neuer Messlauf (braucht ein eigenes Go) und Ergebnis-PRs zu Lauf 3 und zur Diagnose.


## Nachtrag: Ergebnis Lauf 3 (08.12.2026)

**Lauf.** Actions-Lauf 47793883745 (Lauf 3) auf `main` `b42a2a12`, Netz `kata1-b18c384nbt-s9996604416-d4316597426` (SHA-256
`9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d`), 1000 Visits. Der Lauf wurde zweimal ausgeführt (Versuch 1 und
Versuch 2, beide von Hazeberry gestartet). Beide Versuche liefen nach dem **damaligen** Verfahren: die beiden Durchläufe eines Seeds
in Stufe B in getrennten Jobs. Das Verfahren wurde danach geändert (Nachtrag „Verfahren der Doppelläufe“); **Lauf 3 behält sein
damaliges Urteil.**

**Archivierte Urteile, getrennt je Versuch:**

| Versuch | Zeit (UTC, 07.12.2026) | Urteil | Grund | Ablage |
|---|---|---|---|---|
| 1 | 09:49 bis 10:17 | **KEIN URTEIL** | Stufe B, Stellung 4 (41\|312), Seed 2: Zugfolgen ungleich (§6 Nr. 3) | `docs/daten/zaehlung-katago/lauf3/` |
| 2 | 16:08 bis 16:35 | **Gültig** nach dem damaligen Verfahren | alle Prüfungen nach §6 erfüllt | `docs/daten/zaehlung-katago/lauf3-v2/` |

- **Versuch 1** (`lauf3/`): Bericht, `katago.json`, Rohdaten, abgelegte Lizenzseite und Netzübersicht. Sein Bericht ist ungültig; aus seinen
  Tabellen wird nichts abgeleitet. Metadaten und Joblogs von Versuch 1 sind nicht gesichert, seine Artefakte wurden durch Versuch 2
  überschrieben; Cloud und Region der beiden Jobs von Seed 2 (AWS, us-east-1 und Azure, southcentralus) stammen aus den Joblogs, die
  noch abrufbar sind (Diagnose-Doc §1).
- **Versuch 2** (`lauf3-v2/`): Sicherung (Actions 47962802042, `sicherung.md`) mit Metadaten (Run-ID, Versuch, Jobs mit Runner, Cloud
  und Region), allen Joblogs, den 30 Artefakten mit geprüfter SHA-256 als `rohdaten.tar.gz` und dem neu erzeugten Bericht. Dieser
  gleicht dem damals im Joblog des Berichtsjobs ausgegebenen in allen 54 Zeilen (von Hand verglichen, nicht vom Werkzeug geprüft).
  Das Ergebnis des Versuchs in Actions ist rot, weil der Schritt „Ergebnisbranch“ an einem bereits bestehenden Branchnamen scheiterte
  (nicht am Bericht); der Bericht war gültig.
- F1 und F2 sind in beiden Versuchen gleich. Bei F3 unterscheiden sich die Halbzüge nur bei 41|312, Seed 2: Versuch 1 14 und 12
  (die beiden ungleichen Durchläufe), Versuch 2 12 und 12.

**Ergebnis aus Versuch 2** (gültig nach dem damaligen Verfahren; drei Programmurteile nebeneinander, keine Mehrheitsentscheidung):

F1, Status der strittigen Steine:

| Einheit | Stein | Farbe | GNU Go | Fuego | KataGo | Besitz (Schwarz +) | Vermerk |
|---|---|---|---|---|---|---:|---|
| 41\|312 | A18 | S | tot | lebend | tot | -0.9247 | wie GNU Go |
| 212\|337 | S4 | S | lebend | tot | tot | -0.9734 | wie Fuego |
| 212\|337 | T4 | S | lebend | tot | tot | -0.9853 | wie Fuego |
| 212\|337 | S3 | S | lebend | tot | tot | -0.987 | wie Fuego |
| 212\|337 | T2 | S | lebend | tot | tot | -0.9892 | wie Fuego |

- **F2:** Mit KataGos Tot-Liste und der Zählung nach §4 gleicht KataGo der App (GNU Gos Liste) in 18 von 19 Regionen
  (Regionen mit beiden Randfarben 10 von 10, mit einer Randfarbe 8 von 9; Ausnahme 212|337, Punkt T3) und Fuego in
  18 von 19 (beide Randfarben 9 von 10, eine Randfarbe 9 von 9; Ausnahme 41|312, Region mit 8 Punkten).

F3, Fortsetzung nach dem Verfahren des Fuego-Regelurteils:

| Einheit | Punkte | Kategorie | wie Fuego | Halbzüge je Seed (Seed 0 bis 3) |
|---|---:|---|---|---|
| 41\|312 | 8 | N | nein | 14, 12, 12, 14 |
| 41\|312 | 29 | N | ja | 14, 12, 12, 14 |
| 212\|337 | 1 | K | ja | 2, 2, 2, 2 |

**Lesart und Grenzen.**
- Programmurteile eines Netzes mit 1000 Visits; sie entscheiden nicht, welches Programm bei den fünf strittigen Steinen recht hat.
  KataGo hält alle fünf für tot und liegt damit bei A18 auf der Seite von GNU Go, bei den vier Steinen von 212|337 auf der Seite von
  Fuego.
- Die Doppelläufe von Versuch 2 liefen in getrennten Jobs, auf verschiedenen Maschinen (`lauf3-v2/metadaten/jobs.json`, `sicherung.md`).
  Dass die Zugfolgen dort gleich waren, ist kein Beleg für Gleichheit auf allen Maschinen; nach dem neuen Verfahren laufen beide
  Durchläufe im selben Job und die Maschine wird protokolliert.
- Eine Folge für die App (Zählvorschau, Todeserkennung) braucht eine eigene Vorabfestlegung und ein Go.


## Nachtrag: Ergebnis Lauf 7 (08.12.2026)

**Lauf.** Actions-Lauf 47987909577 (Lauf 7), Auftrag `lauf`, auf `main` `31065fb7`, Netz `kata1-b18c384nbt-s9996604416-d4316597426`
(SHA-256 `9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d`), 1000 Visits, nach dem **neuen Verfahren** der Doppelläufe
(beide Läufe eines Seeds nacheinander im selben Job, je frischer Prozess; Maschine je Job protokolliert).

**Archiviertes Urteil: Gültig.** Alle Prüfungen nach §6 sind erfüllt, darunter Nr. 3 und Nr. 5 des Nachtrags „Verfahren der
Doppelläufe“: 22 Jobs mit Maschinenprotokoll (CPU-Modell, Abbild `20261129.29.1`, Runner), beide Durchläufe jedes Jobs auf dem Runner
des Protokolls. Es gibt keine Gründe für KEIN URTEIL.

**Abschluss (Hazeberry, 08.12.2026): Die KataGo-Messung ist damit abgeschlossen.** Lauf 7 gilt als ihr Ergebnis. Lauf 3 behält seine
Urteile (Versuch 1 KEIN URTEIL, Versuch 2 gültig nach dem damaligen Verfahren), die Diagnose (Lauf 6) ihres (gültig, Befund B1).

**Ablage.**
- `docs/daten/zaehlung-katago/lauf7/`: Bericht, `katago.json`, Rohdaten, abgelegte Lizenzseite und Netzübersicht. Die Lizenzseite hat
  dieselbe SHA-256 wie in Lauf 3 (`590837548c66…`); die Netzübersicht hat sich seitdem geändert (`4aa1df2a…` statt `d92eb844…`, neue
  Netze), das gewählte Netz ist dasselbe (SHA-256 vor jedem Job geprüft).
- `docs/daten/zaehlung-katago/lauf7-v1/`: Sicherung des Laufs (Actions 47994779885, Auftrag `sichern`): Metadaten (Run-ID, Versuch, Jobs mit
  Runner, Cloud und Region), 23 Joblogs, `rohdaten.tar.gz`, `sicherung.md`. Der dort neu erzeugte Bericht gleicht dem Bericht des
  Messlaufs Byte für Byte (`diff`). `sicherung.md` zählt „27 Jobs mit Joblog“; das sind 27 Jobs, davon 4 übersprungene ohne Log
  (23 Joblogs liegen vor). Cloud und Region stammen aus den Joblogs: AWS 15, Azure 7 der 22 Mess-Jobs.

**Ergebnis** (drei Programmurteile nebeneinander, keine Mehrheitsentscheidung):

F1, Status der strittigen Steine:

| Einheit | Stein | Farbe | GNU Go | Fuego | KataGo | Besitz (Schwarz +) | Vermerk |
|---|---|---|---|---|---|---:|---|
| 41\|312 | A18 | S | tot | lebend | tot | -0.9247 | wie GNU Go |
| 212\|337 | S4 | S | lebend | tot | tot | -0.9734 | wie Fuego |
| 212\|337 | T4 | S | lebend | tot | tot | -0.9853 | wie Fuego |
| 212\|337 | S3 | S | lebend | tot | tot | -0.987 | wie Fuego |
| 212\|337 | T2 | S | lebend | tot | tot | -0.9892 | wie Fuego |

- **F2:** Mit KataGos Tot-Liste und der Zählung nach §4 gleicht KataGo der App (GNU Gos Liste) in 18 von 19 Regionen
  (Ausnahme 212|337, Punkt T3) und Fuego in 18 von 19 (Ausnahme 41|312, Region mit 8 Punkten).

F3, Fortsetzung nach dem Verfahren des Fuego-Regelurteils:

| Einheit | Punkte | Kategorie | wie Fuego | Halbzüge je Seed (Seed 0 bis 3) |
|---|---:|---|---|---|
| 41\|312 | 8 | N | nein | 14, 12, 12, 14 |
| 41\|312 | 29 | N | ja | 14, 12, 12, 14 |
| 212\|337 | 1 | K | ja | 2, 2, 2, 2 |

Maschine je Seed der Fortsetzungen (Stufe B), CPU und Abbild aus dem Maschinenprotokoll, Cloud und Region aus dem Joblog:

| Stellung | Seed | Halbzüge | CPU | Cloud | Region | Abbild | Runner |
|---|---:|---:|---|---|---|---|---|
| 41\|312 | 0 | 14 | Intel(R) Xeon(R) 6975P-C | AWS | us-west-2 | 20261129.29.1 | GitHub Actions 1000010745 |
| 41\|312 | 1 | 12 | Intel(R) Xeon(R) 6975P-C | AWS | us-east-1 | 20261129.29.1 | GitHub Actions 1000010757 |
| 41\|312 | 2 | 12 | AMD EPYC 7763 64-Core Processor | Azure | westus3 | 20261129.29.1 | GitHub Actions 1000010740 |
| 41\|312 | 3 | 14 | AMD EPYC 7763 64-Core Processor | Azure | eastus | 20261129.29.1 | GitHub Actions 1000010742 |
| 212\|337 | 0 | 2 | Intel(R) Xeon(R) 6975P-C | AWS | us-west-2 | 20261129.29.1 | GitHub Actions 1000010741 |
| 212\|337 | 1 | 2 | INTEL(R) XEON(R) PLATINUM 8573C | Azure | northcentralus | 20261129.29.1 | GitHub Actions 1000010739 |
| 212\|337 | 2 | 2 | Intel(R) Xeon(R) 6975P-C | AWS | us-west-2 | 20261129.29.1 | GitHub Actions 1000010753 |
| 212\|337 | 3 | 2 | Intel(R) Xeon(R) 6975P-C | AWS | us-east-1 | 20261129.29.1 | GitHub Actions 1000010744 |

**Lesart und Grenzen.**
- Programmurteile eines Netzes mit 1000 Visits; sie entscheiden nicht, welches Programm bei den fünf strittigen Steinen recht hat.
  KataGo hält alle fünf schwarzen Steine für tot, A18 in 41|312 wie GNU Go, S4, T4, S3 und T2 in 212|337 wie Fuego.
- F1 und F2 sowie die Kategorien und Halbzüge von F3 sind dieselben wie in Lauf 3, Versuch 2, obwohl die Jobs auf anderen Maschinen
  liefen. Das zeigt Übereinstimmung zwischen zwei gültigen Läufen, keine Unabhängigkeit vom Prozessor.
- Die Reproduzierbarkeit der Doppelläufe gilt für die protokollierte Maschine. Bei 41|312, Seed 2, trat je beobachteter Runner-Variante
  genau eine Zugfolge auf. Welches Merkmal der Variante den Unterschied verursachte, bleibt offen. Seed 2 endete in Lauf 7 auf dem AMD EPYC 7763
  nach 12 Halbzügen (Pass am 11. Halbzug); das passt zur Diagnose, in der dieser Prozessor bei Seed 2 jedes Mal Pass spielte. Für die
  übrigen Seeds liegt keine Gegenprobe auf einem anderen Prozessor vor.
- Eine Folge für die App (Zählvorschau, Todeserkennung) braucht eine eigene Vorabfestlegung und ein Go.
