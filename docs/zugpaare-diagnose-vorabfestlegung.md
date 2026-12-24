<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Warum ordnet der heutige Bewerter Zugpaare kaum besser als geraten? (Vorabfestlegung, explorativ)

**Stand: 24.12.2026. Status: Entwurf zum Review. Nichts umgesetzt, nichts gerechnet.**

Auftrag von Hazeberry am 24.12.2026: „Explorativ reicht, schreib die Vorabfestlegung zu den Zugpaaren“. Sein Ablauf steht in §8.

Hazeberry liest dieses Doc vor dem Merge. Der Merge ist **kein** Go für die Umsetzung oder die Rechnung. Am Spiel ändert sich nichts. Ergebnisse kommen später als
Nachtrag darunter, §1 bis §9 bleiben dann unverändert.

## 1. Anlass

Die Messlatte für die Stellungsbewertung (`docs/bewertung-messlatte-vorabfestlegung.md`, Nachtrag 5) hat an 618 Entscheidungen gezählt, wie oft ein Bewerter von zwei
Zugkandidaten den nach KataGo besseren höher bewertet. Geraten wären 50 %.

| | heute (`evaluateBoard`) | Startgewicht |
|---|---:|---:|
| **B**, Brett direkt nach dem Zug | 50,5 % | 62,3 % |
| **C3**, Mittel aus 64 Rollouts nach dem Zug | 52,6 % | 62,3 % |

Wer in einer Stellung vorn liegt, ordnet derselbe Bewerter dagegen mit einer AUC von 73 bis 77 % (A und C1, Selbstspiel).

**Die Frage hier:** Woran liegt das? Gesucht ist eine gezielte Hypothese, kein Urteil und kein neuer Bewerter.

**Explorativ heißt:** Die Auffälligkeit ist an genau diesen Daten entstanden, und dieselben Daten werden noch einmal benutzt. Was hier herauskommt, kann ein Vorgehen
begründen, aber nichts bestätigen. Dafür braucht es neue Partien (§8 Schritt 5).

## 2. Vier mögliche Erklärungen

1. **Auflösung:** Zwischen zwei Kandidaten liegen oft nur wenige Punkte, zwischen zwei fremden Stellungen viele. Vielleicht ist der Bewerter für kleine Unterschiede nur
zu grob.
2. **Rauschen:** 64 zufällige Rollouts je Kandidat reichen vielleicht nicht, um einen vorhandenen Unterschied zu sehen. Das betrifft nur C3, in B gibt es keinen Zufall.
3. **Ein Term zieht in die falsche Richtung:** Vielleicht heben sich richtige und falsche Beiträge in `evaluateBoard` gegenseitig auf.
4. **Nichts Neues gegenüber dem Startgewicht:** Vielleicht weiß der Bewerter über diese Züge nichts, was die Vorauswahl nicht schon enthält.

Die Erklärungen schließen sich nicht aus. Es können mehrere zutreffen oder keine.

**Was schon aus dem Code folgt, ohne Rechnung:** In B hat jeder Kandidat genau einen eigenen Stein mehr. Schlägt keiner der beiden Züge etwas, sind Steine und
Gefangene also gleich. Die Reihenfolge kommt dann nur noch von Freiheiten, von `deathTransfer` und von bewiesen toten Ketten (Benson).

**Claudes Erwartung, damit man sie hinterher prüfen kann:** Erklärung 1 trifft teilweise zu. In B entscheiden vor allem die Freiheiten, und die sagen wenig über den Wert
eines Zugs. Bei Erklärung 2 und 4 gibt es keine begründete Erwartung.

## 3. Material

- **Entscheidungen:** die 618 mit mindestens einem Paar aus Prüfung 2, je 8 Kandidaten aus der Wurzelliste. Gespeichert sind je Kandidat KataGos Vorsprung, das
  Startgewicht und die Werte aller 64 Rollout-Enden.
- **Stellungen zum Vergleich:** die 1 913 Ausgangsstellungen aus C1 mit KataGos Vorsprung.
- **Ein Paar** sind wie bisher zwei Kandidaten derselben Entscheidung, zwischen denen KataGo mindestens 2 Punkte Unterschied sieht. Alles aus Sicht der Seite, die gezogen
  hat.
- **Bewerter und Engine:** Stand `910135b3e7acdc0dfc7849c7929c75c5f6f1601a`, wie in der Messlatte.
- **Keine neuen KataGo-Urteile und keine neuen Partien.**
- **Eine Sache geht über das Gespeicherte hinaus:** Für Frage 3 werden die Endstellungen der Rollouts gebraucht, gespeichert sind nur ihre Werte. Das Werkzeug wiederholt
  deshalb dieselben Rollouts mit demselben festen Zufall. Jeder gespeicherte Wert muss dabei genau wiederkommen (§6 Nr. 4).

## 4. Was gerechnet wird

**Grundmaß** ist die Paar-Trefferquote der Messlatte: je Entscheidung der Anteil richtig geordneter Paare, Gleichstand halb, dann das Mittel über alle Entscheidungen mit
mindestens einem passenden Paar.

**Intervalle:** 95 %, aus 10 000 Bootstrap-Ziehungen über ganze Gruppen wie in der Messlatte, Selbstspiel und Archiv getrennt gezogen. Alle Größen bekommen dieselben
Ziehungen, auch die Vergleichsstellungen.

### Frage 1: Liegt es an der Größe des Unterschieds?

- **Klassen** nach KataGos Unterschied zwischen den zwei Kandidaten: 2 bis unter 5, 5 bis unter 10, 10 bis unter 20 und ab 20 Punkte. Dazu die Zusammenfassung „ab 10“.
- **Je Klasse:** Zahl der Paare und Entscheidungen, Trefferquote des heutigen Bewerters in B und C3, daneben die des Startgewichts.
- **Vergleich mit Stellungen, nur für B:** Paare aus zwei Ausgangsstellungen von C1 derselben Schicht (Zeitpunkt und Seite am Zug, im Archiv Zeitpunkt, Gegner und
  KI-Farbe), aus verschiedenen Gruppen, bis Zeitpunkt 200, in denselben Klassen. Gezählt wird, wie oft `evaluateBoard` sie so ordnet wie KataGo. Selbstspiel und Archiv
  zählen je zur Hälfte, wie bei den Entscheidungen. Sonst käme der Vergleich fast nur aus dem Selbstspiel.

Der Vergleich beantwortet, ob 50,5 % überhaupt überraschen. Bei gleichem Unterschied sollte ein Zugpaar eher leichter sein, weil sich zwei Bretter nach einem Zug fast
gleichen und gemeinsame Fehler sich aufheben.

### Frage 2: Liegt es am Zufall der Rollouts?

- **Trefferquote** mit den ersten 8, 16, 32 und allen 64 Rollouts.
- **Gleichheit a:** Die 64 Rollouts werden in gerade und ungerade Nummern geteilt. a ist der Anteil der Paare, die beide Hälften gleich ordnen, Gleichstand halb.
- **Schätzung ohne Rauschen:** q∞ = 50 % + (q₃₂ − 50 %) / √(2a − 1), mit q₃₂ als Mittel beider Hälften. Liegt a in einer der Ziehungen nicht über 50 %, gibt es kein
  Intervall, und die Aussage bleibt offen.

Die Formel ist eine Näherung. An künstlichen Zahlen lag sie um 0,6 bis 2,5 Prozentpunkte zu hoch, wenn die wahre Quote höchstens 61 % war. Bei wahren Quoten über 80 % lag
sie 3 bis 13 Punkte zu niedrig.

### Frage 3: Welcher Term zieht wohin?

`evaluateBoard` zerfällt exakt in sechs Teile, aus Sicht der Seite, die gezogen hat:

| Teil | Rechnung |
|---|---|
| Gefangene | 20 × Gefangenensaldo |
| Steine | 5 × (eigene − gegnerische Steine) |
| eigene Freiheiten | 3 × Summe über alle eigenen Ketten |
| gegnerische Freiheiten | −3 × Summe über alle gegnerischen Ketten |
| Übertragung | heutiger Wert − Wert mit `deathTransfer` 0 |
| Benson | Wert mit − Wert ohne `bensonEval`, beide mit `deathTransfer` 0 |

Für jeden Teil, in B und in C3:

- **Unterschied:** In wie vielen Paaren ist der Teil bei beiden Kandidaten verschieden?
- **Allein:** Trefferquote, wenn nur dieser Teil ordnet. In C3 zählt sein Mittel über die 64 Endstellungen.
- **Ohne ihn:** Trefferquote des heutigen Bewerters ohne diesen Teil und die Differenz zum heutigen. In C3 wird der Teil an jeder Endstellung vor dem tanh abgezogen.

### Frage 4: Weiß der Bewerter etwas, was das Startgewicht nicht weiß?

- **r:** Anteil der Paare, die der heutige Bewerter richtig ordnet, wenn das Startgewicht **richtig** liegt.
- **w:** derselbe Anteil, wenn das Startgewicht **falsch** liegt.
- **J = r + w − 1.** Hängt der Bewerter bei gegebenem Startgewicht nicht von der Wahrheit ab, ist J null. Über null bringt er etwas Zusätzliches mit.
- **In zehn Klassen gerechnet:** Alle Paare werden nach dem Verhältnis ihrer beiden Startgewichte sortiert und in zehn gleich große Klassen geteilt. J ist das Mittel der
  zehn Werte.

Die Klassen sind nötig. Ein künstlicher Bewerter, der nur das Startgewicht verrauscht nachahmt, kam ohne sie auf J = +5,7 Prozentpunkte, obwohl er nichts Neues weiß. Bei
großem Abstand liegen dann eben beide öfter gemeinsam richtig. Mit zehn Klassen blieben +0,1, und ein künstlicher Bewerter mit eigenem Wissen behielt seine +11,7.

Alles in B und in C3, mit gleichem Gewicht je Entscheidung. Ordnet das Startgewicht ein Paar gar nicht, zählt es halb als richtig und halb als falsch. Das J ohne Klassen
steht zum Vergleich daneben.

### Aufschlüsselung

Grundmaß, a und die Differenzen aus Frage 3 zusätzlich nach Zeitpunkt (80, 120, 160, 200) und Herkunft (Selbstspiel, GNU Go, Fuego), nur beschreibend. Zeitpunkt 200 war
in B mit 44,0 % schon vorher auffällig.

## 5. Lesarten, vorab festgelegt

Das Werkzeug druckt alle Zahlen und dazu je Zeile „trifft zu“, „trifft nicht zu“ oder „offen“. Es wählt keine Erklärung aus. Das ist die gemeinsame Auswertung in
Schritt 4.

| Aussage | trifft zu, wenn | trifft nicht zu, wenn |
|---|---|---|
| **1a.** Der Bewerter erkennt große Unterschiede besser als kleine (B und C3 je für sich) | in „ab 10“ die Untergrenze über 50 % liegt **und** die Differenz zu „2 bis unter 5“ ganz über 0 | die Differenz ganz unter 0 liegt oder in „ab 10“ die Obergrenze unter 50 % |
| **1b.** Er ordnet Züge schlechter als Stellungen mit gleich großem Unterschied (nur B) | in „10 bis unter 20“ die Differenz Zugpaare − Stellungspaare ganz unter 0 liegt | sie ganz über 0 liegt |
| **2.** Das Rauschen verdeckt ein brauchbares Signal | q∞ − q₆₄ mindestens 5 Prozentpunkte beträgt **und** die Untergrenze dieser Differenz über 0 liegt | ihre Obergrenze unter 5 Prozentpunkten liegt |
| **3.** Ein Teil zieht in die falsche Richtung (je Teil, B und C3) | die Quote ohne ihn steigt, Intervall ganz über 0, **und** er allein ganz unter 50 % liegt | die Quote ohne ihn sinkt, Intervall ganz unter 0 |
| **4.** Der Bewerter weiß etwas Zusätzliches (B und C3) | J ganz über 0 liegt | J ganz unter 0 liegt |

- **Alles andere ist „offen“.** Das heißt nicht „kein Effekt“.
- **Dünne Klassen:** Unter 100 Entscheidungen, bei Stellungen unter 100 Stellungen, steht die Zahl da, aber die Aussage ist „offen“.
- **Zufallstreffer:** Das sind 18 Einzelaussagen ohne Korrektur für mehrfaches Prüfen. Mit einem Zufallstreffer ist zu rechnen.

**Welche Hypothese daraus folgen könnte**, als Vorschlag für Schritt 4:

| Muster | Denkbare Hypothese |
|---|---|
| 1a trifft zu, 1b nicht | Der Bewerter ist für die üblichen kleinen Unterschiede zu grob. Der Hebel läge eher bei Startgewicht und Kandidatenliste. |
| 1b trifft zu | Der Bewerter übersieht, was ein einzelner Zug verändert. Es fehlt ihm eine Eigenschaft, keine Feinheit. |
| 2 trifft zu | Mehr oder gezieltere Rollouts je Kandidat könnten helfen, ohne den Bewerter zu ändern. |
| 3 trifft für einen Teil zu, am besten in B und C3 | Genau dieser Term ist der Kandidat für einen Schalter. |
| 4 trifft zu | Bewerter und Startgewicht zusammen könnten besser ordnen als das Startgewicht allein. |
| nichts trifft zu | Die Ursache ist mit diesen Daten nicht zu finden. Dann bräuchte es neue KataGo-Urteile, etwa an den Endstellungen je Kandidat. |

## 6. Gültigkeit

Der Lauf ist gültig oder ungültig. Ungültig heißt „KEIN URTEIL“ mit Grund und ohne Ergebniszahlen, und der Lauf wird rot. Er ist ungültig, wenn

1. eine Prüfsumme nicht stimmt: die Quellen aus §7 der Messlatte, `index.html` am Stand aus §3 und die zwei Dateien unten,
2. nicht genau 618 Entscheidungen mit Paar und 1 913 Ausgangsstellungen zusammenkommen,
3. die bekannten Trefferquoten aus `ergebnis.json` nicht auf 10⁻¹² wiederkommen (heute, ohne Übertragung und Startgewicht in B, in C3 mit 64 und mit 8 Rollouts),
4. ein wiederholter Rollout einen anderen Wert liefert als gespeichert, geprüft an allen Kandidaten der 618 Entscheidungen, allen 64 Rollouts und allen vier Bewertern,
5. die sechs Teile an irgendeinem Brett nicht genau den Wert von `evaluateBoard` ergeben,
6. ein Farbtausch an 100 gelosten Entscheidungen nicht jeden Teil genau ins Negative kehrt.

| Datei in `docs/daten/bewertung-messlatte/pruefung2-lauf3/` | SHA-256 |
|---|---|
| `rohdaten.jsonl.gz` | `269fb7ed11277fe6bcd221792714222473ab722c70c8ab587a7b9a0a7b5529b5` |
| `ergebnis.json` | `973787d8be3e117a057caf0c20552b58157f06722745ab330c14e02eff19270d` |

**Die Tests müssen rot werden**, wenn man dem Werkzeug diese Fehler einbaut: Sicht der ziehenden Seite vertauscht; Klassen nach dem Unterschied des Bewerters statt nach
KataGo; Stellungspaare über Schichtgrenzen oder aus derselben Gruppe; Hälften mit gemeinsamen Rollouts; ein Teil doppelt oder gar nicht gezählt; Gleichstand als Treffer;
Rollouts eines anderen Kandidaten; Bootstrap über Paare statt über Gruppen; Ergebniszahlen trotz ungültigem Lauf.

**Dazu künstliche Fälle mit bekannter Antwort:** Ein Bewerter gleich KataGo trifft überall 100 %. Ein Münzwurf hat J um null, ein verrauschtes Startgewicht ebenfalls.
Ein Bewerter mit eingebautem Rauschen bekommt in Frage 2 „trifft zu“, einer mit festem Fehler nicht. Ein absichtlich umgedrehter Teil wird in Frage 3 gefunden.

## 7. Was ein Ergebnis nicht aussagt

- **Keine Bestätigung**, auch nicht bei „trifft zu“ (§1).
- **Keine Spielstärke.** Die Paar-Trefferquote ist nicht das, was die Suche am Ende braucht. In C3 war `deathTransfer` nicht zu erkennen, obwohl es im Spiel klar half
  (Messlatte, Nachtrag 5). Ein Term kann hier also schlecht aussehen und im Spiel trotzdem nützen.
- **B ist nicht der Einsatz im Spiel.** Dort bewertet `evaluateBoard` nur Stellungen am Ende der Rollouts oder am Blatt. Bei Widersprüchen zwischen B und C3 zählt C3
  mehr.
- **Nur Züge aus der Wurzelliste.** Wie gut der Bewerter Züge ordnet, die gar nicht auf der Liste stehen, bleibt offen.
- **KataGo ist der Maßstab, keine Wahrheit.** 64 Besuche streuen, bei kleinen Unterschieden wirkt das am stärksten. Klasse „2 bis unter 5“ ist davon am meisten betroffen.
- **Die Vergleichsstellungen passen nicht ganz.** Im Selbstspiel beginnen sie erst bei Halbzug 120, die Entscheidungen schon bei 80. Auch innerhalb einer Klasse können
  Stellungspaare im Mittel größere Unterschiede haben als Zugpaare. Deshalb steht der mittlere Unterschied je Klasse daneben.

## 8. Ablauf und Aufwand

Nach Hazeberrys Vorgabe vom 24.12.2026:

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Explorative Vorabfestlegung durch Claude | dieses Doc |
| 2 | Unabhängiges Review durch Hazeberry | offen |
| 3 | Umsetzung und Archivrechnung nach Freigabe | kein Go |
| 4 | Gemeinsame Auswertung, daraus eine gezielte Hypothese | – |
| 5 | Bei einem belastbaren Ansatz eine Bestätigungsmessung vorbereiten, mit eigener Vorabfestlegung und neuen Partien | – |

- **Umsetzung:** `auswertung/zugpaare/`, ein eigener Workflow und Tests als PR. Die Tests nutzen künstliche Daten. Suche, Rollouts und Statistik kommen aus dem Werkzeug
  der Messlatte, das selbst unverändert bleibt.
- **Rechnung:** ein Job in GitHub Actions, ohne KataGo und GNU Go, geschätzt unter einer halben Runner-Stunde. Einmal gerechnet, keine Zwischenauswertung, kein
  Nachlegen. Rohdaten nach `docs/daten/zugpaare/`.
- **Genauigkeit, grob geschätzt:** Streut die Trefferquote je Entscheidung um 35 Prozentpunkte (Annahme), ist das halbe Intervall bei 600 Entscheidungen rund 3, bei 300
  rund 4 und bei 100 rund 7 Punkte breit.

## 9. Vorab bekannt

- **Alle Zahlen aus Nachtrag 5 der Messlatte**, auch die Aufschlüsselung nach Zeitpunkt, Herkunft und Farbe. Aus ihnen ist die Frage entstanden.
- **`ohne Übertragung`** ist schon gerechnet: Ohne `deathTransfer` ändert sich die Quote in B um −0,2 und in C3 um −0,0 Prozentpunkte. Für diesen Teil bringt Frage 3
  also nur „allein“ und die Aufschlüsselung neu.
- **Angesehen für diesen Entwurf:** Feldnamen, Typen und Längen der Rohdaten. Keine Verteilung und keine neue Quote. Auch die Besetzung der Klassen in Frage 1 ist nicht
  gezählt, die Grenzen sind ohne Blick darauf gesetzt.
- **Technisch geprüft an einer einzigen Entscheidung**, lokal, Ausgabe nur „gleich“ oder „ungleich“: Suche und alle 2 048 Rollout-Werte kamen genau wieder, die sechs
  Teile ergaben an jedem Brett genau `evaluateBoard`.

## 10. Offen für das Review

1. **Rollouts wiederholen (§3)?** Ohne sie gibt es Frage 3 nur für B, und B ist nicht der Einsatz im Spiel. Vorschlag: ja.
2. **Klassen und die Grenze von 10 Punkten (§4, §5)?** Sie sind gesetzt, nicht hergeleitet.
3. **5 Prozentpunkte in Frage 2 (§5)?** Der Wert liegt über dem Fehler der Näherung von bis zu 2,5 Punkten.
4. **Eine Freigabe oder zwei?** Vorschlag wie bisher: erst Freigabe der Umsetzung, dann nach dem Merge ein eigenes Go für die Rechnung.
