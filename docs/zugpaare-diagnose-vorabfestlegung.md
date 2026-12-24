<!--
Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
-->
# Warum ordnet der heutige Bewerter Zugpaare kaum besser als geraten? (Vorabfestlegung, explorativ)

**Stand: 24.12.2026. Status: Entwurf, nach Hazeberrys Review überarbeitet (§10). Nichts umgesetzt, nichts gerechnet.**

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

## 2. Vier mögliche Erklärungen und eine Frage zur Suche

1. **Auflösung:** Zwischen zwei Kandidaten liegen oft nur wenige Punkte, zwischen zwei fremden Stellungen viele. Vielleicht ist der Bewerter für kleine Unterschiede nur
zu grob.
2. **Rauschen:** 64 zufällige Rollouts je Kandidat reichen vielleicht nicht, um einen vorhandenen Unterschied zu sehen. Das betrifft nur C3, in B gibt es keinen Zufall.
3. **Ein Term zieht in die falsche Richtung:** Vielleicht heben sich richtige und falsche Beiträge in `evaluateBoard` gegenseitig auf.
4. **Nichts Neues gegenüber dem Startgewicht:** Vielleicht weiß der Bewerter über diese Züge nichts, was die Vorauswahl nicht schon enthält.

Die Erklärungen schließen sich nicht aus. Es können mehrere zutreffen oder keine.

**Dazu Hazeberrys Frage zur echten Suche:** Wenn die Suche vom Favoriten des Startgewichts abweicht, wird die Entscheidung dadurch besser oder schlechter? Die einzelnen
Rollouts aus C3 beantworten das nicht.

**Was schon aus dem Code folgt, ohne Rechnung:** In B hat jeder Kandidat genau einen eigenen Stein mehr. Schlägt keiner der beiden Züge etwas, sind Steine und
Gefangene also gleich. Die Reihenfolge kommt dann nur noch von Freiheiten, von `deathTransfer` und von bewiesen toten Ketten (Benson).

**Claudes Erwartung, damit man sie hinterher prüfen kann:** Erklärung 1 trifft teilweise zu. In B entscheiden vor allem die Freiheiten, und die sagen wenig über den Wert
eines Zugs. Bei Erklärung 2 und 4 und bei der Suche gibt es keine begründete Erwartung.

## 3. Material

- **Entscheidungen:** die 636 aus Prüfung 2, davon 618 mit mindestens einem Paar, je 8 geloste Kandidaten aus der Wurzelliste. Gespeichert sind je Kandidat KataGos
  Vorsprung, das Startgewicht und die Werte aller 64 Rollout-Enden, je Entscheidung außerdem der Zug der Suche, die Startgewichte aller Wurzelkinder und das Wurzelkind
  jeder der 120 Simulationen.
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
  KI-Farbe), aus verschiedenen Gruppen, in denselben Klassen. Gezählt wird, wie oft `evaluateBoard` sie so ordnet wie KataGo.
- **Gleiche Zusammensetzung:** Verglichen wird nur an den gemeinsamen Zeitpunkten 120, 160 und 200, getrennt nach Selbstspiel und Archiv. Die sechs Teilwerte zählen auf
  beiden Seiten gleich viel.

Der Vergleich beantwortet, ob 50,5 % überhaupt überraschen. Bei gleichem Unterschied sollte ein Zugpaar eher leichter sein, weil sich zwei Bretter nach einem Zug fast
gleichen und gemeinsame Fehler sich aufheben.

### Frage 2: Liegt es am Zufall der Rollouts?

- **Kurve:** Trefferquote qₙ mit n = 1, 2, 4, 8, 16, 32 und 64 Rollouts, direkt gemessen. Die 64 Rollouts werden dafür in 64 / n getrennte Blöcke geteilt, und qₙ ist das
  Mittel über die Blöcke. So nutzt jede Stufe alle Rollouts.
- **Geurteilt** wird am Zuwachs von 16 auf 64, also q₆₄ − q₁₆.
- **Gleichheit a, nur beschreibend:** der Anteil der Paare, die zwei getrennte Blöcke zu 32 Rollouts gleich ordnen, Gleichstand halb. Nahe 100 % steht die Reihenfolge fest,
  ob richtig oder falsch. Nahe 50 % ist sie Zufall.

**Keine Hochrechnung auf unendlich viele Rollouts.** Der erste Entwurf hatte eine, und sie kann ein Signal vortäuschen, wo keines ist (§10 Nr. 2). Was jenseits von 64
Rollouts passiert, sagt diese Messung nicht.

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
- **In 80 Klassen gerechnet:** Zeitpunkt (4) × Selbstspiel oder Archiv (2) × zehn gleich große Klassen nach dem Verhältnis der beiden Startgewichte. J ist das Mittel der 80
  Werte. Das J ohne Klassen steht zum Vergleich daneben.

**Wozu die Klassen:** Ein Bewerter, der nur das Startgewicht nachahmt, weiß nichts Neues. Liegt das Startgewicht aber in manchen Paaren verlässlicher, etwa bei großem
Abstand, und ahmt er es gerade dort nach, dann bekommt er ein J über null. An künstlichen Zahlen waren es ohne Klassen bis zu +13,8 Prozentpunkte und in 80 Klassen noch
bis zu +1,9.

**Negativkontrolle für den Rest:** Auf denselben Paaren, mit denselben Startgewichten und KataGo-Urteilen, wird J auch für 17 Nachahmer ohne eigenes Wissen gerechnet:

- **zehn**, die dem Startgewicht nur ab einem Mindestabstand folgen und darunter raten. Die Grenzen sind die Mitten der zehn Abstandsklassen über alle Paare,
- **einer**, der ihm verrauscht folgt, bei großem Abstand öfter und insgesamt so oft wie der heutige Bewerter, mindestens aber in der Hälfte der Paare,
- **sechs**, die ihm nur an einem Zeitpunkt oder nur im Selbstspiel oder Archiv folgen und sonst raten.

Raten zählt halb, die Nachahmer brauchen also keinen Zufall. Der heutige Bewerter muss den größten dieser Werte übertreffen, nicht nur die Null.

Alles in B und in C3, mit gleichem Gewicht je Entscheidung. Ordnet das Startgewicht ein Paar gar nicht, zählt es halb als richtig und halb als falsch.

### Frage 5: Verbessert die Suche das Startgewicht?

**Favorit** ist das Wurzelkind mit dem größten Startgewicht. Die Suche hat 120 feste Simulationen, wie in den Messungen.

- **Der gespielte Zug:** Wie oft weicht er vom Favoriten ab? Wo beide unter den 8 gelosten Kandidaten sind, liegt für beide ein KataGo-Urteil vor. Dort steht: wie oft der
  Zug mindestens 2 Punkte besser, mindestens 2 Punkte schlechter oder ähnlich ist, dazu Mittel und Median des Unterschieds. Die Kandidaten sind ohne Blick auf den Rang
  gelost, die Teilmenge ist also nicht verzerrt.
- **Sie ist aber klein.** Zwei bestimmte von 16 Zügen sind mit 23 % Wahrscheinlichkeit beide unter den 8. Weicht die Suche in 17 bis 25 % ab, wie in den Pilotpartien gegen
  GNU Go (`docs/muster-endspiel-spiel.md`, andere Bedingungen), sind das nur rund 25 bis 37 Entscheidungen. Diese Zahl ist deshalb nur beschreibend.
- **Umgedrehte Paare, darüber wird geurteilt:** alle Paare, in denen der Kandidat mit dem kleineren Startgewicht am Ende **mehr** Besuche hat. In welchem Anteil gibt
  KataGo den Besuchen recht? Über 50 % verbessert die Suche die Reihenfolge, darunter verschlechtert sie sie. Paare mit gleich vielen Besuchen zählen nicht mit.

### Aufschlüsselung

Grundmaß, a, J, die umgedrehten Paare und die Differenzen aus Frage 3 zusätzlich nach Zeitpunkt (80, 120, 160, 200) und Herkunft (Selbstspiel, GNU Go, Fuego), nur
beschreibend. Zeitpunkt 200 war in B mit 44,0 % schon vorher auffällig.

## 5. Lesarten, vorab festgelegt

Das Werkzeug druckt alle Zahlen und dazu je Zeile „trifft zu“, „trifft nicht zu“ oder „offen“. Es wählt keine Erklärung aus. Das ist die gemeinsame Auswertung in
Schritt 4.

| Aussage | trifft zu, wenn | trifft nicht zu, wenn |
|---|---|---|
| **1a.** Der Bewerter erkennt große Unterschiede besser als kleine (B und C3 je für sich) | in „ab 10“ die Untergrenze über 50 % liegt **und** die Differenz zu „2 bis unter 5“ ganz über 0 | die Differenz ganz unter 0 liegt oder in „ab 10“ die Obergrenze unter 50 % |
| **1b.** Er ordnet Züge schlechter als Stellungen mit gleich großem Unterschied (nur B) | in „10 bis unter 20“ die Differenz Zugpaare − Stellungspaare ganz unter 0 liegt | sie ganz über 0 liegt |
| **2.** Mehr Rollouts verbessern die Reihenfolge noch (C3) | q₆₄ − q₁₆ mindestens 2 Prozentpunkte beträgt **und** ganz über 0 liegt | die Obergrenze unter 2 Prozentpunkten liegt |
| **3.** Ein Teil zieht in die falsche Richtung (je Teil, B und C3) | die Quote ohne ihn steigt, Intervall ganz über 0, **und** er allein ganz unter 50 % liegt | die Quote ohne ihn sinkt, Intervall ganz unter 0 |
| **4.** Im Bewerter steckt etwas, das im Startgewicht fehlt (B und C3) | J über dem größten J der Nachahmer liegt, Differenz ganz über 0: **gleichgerichtet**; oder unter dem kleinsten, Differenz ganz unter 0: **umgekehrt** | gibt es nicht: Ein fehlender Nachweis ist kein Nachweis, dass nichts da ist |
| **5.** Die Suche verbessert die Reihenfolge des Startgewichts | der Anteil bei den umgedrehten Paaren ganz über 50 % liegt | er ganz unter 50 % liegt, sie also **verschlechtert** |

- **Alles andere ist „offen“.** Das heißt nicht „kein Effekt“.
- **Die 2 Prozentpunkte in Aussage 2** sind die Mindestgröße aus der Messlatte (§6 dort).
- **Dünne Klassen:** Unter 100 Entscheidungen steht die Zahl da, aber die Aussage ist „offen“. In 1b gilt das auch, wenn einer der sechs Teilwerte auf weniger als 20
  Entscheidungen oder 20 Stellungen beruht.
- **Aussage 4 bleibt vorsichtig:** „Trifft zu“ heißt, dass der Bewerter mehr enthält als alle 17 Nachahmer. Woher das kommt, ist damit nicht gesagt. Auch ein umgekehrtes
  Signal ist Information, nur nicht so nutzbar, wie der Bewerter heute eingesetzt ist.
- **Zufallstreffer:** Das sind 19 Einzelaussagen ohne Korrektur für mehrfaches Prüfen. Mit einem Zufallstreffer ist zu rechnen.

**Welche Hypothese daraus folgen könnte**, als Vorschlag für Schritt 4:

| Muster | Denkbare Hypothese |
|---|---|
| 1a trifft zu, 1b nicht | Der Bewerter ist für die üblichen kleinen Unterschiede zu grob. Der Hebel läge eher bei Startgewicht und Kandidatenliste. |
| 1b trifft zu | Der Bewerter übersieht, was ein einzelner Zug verändert. Es fehlt ihm eine Eigenschaft, keine Feinheit. |
| 2 trifft zu | Mehr Rollouts je Kandidat helfen, ohne den Bewerter zu ändern. Ob sie die Rechenzeit wert sind, ist eine eigene Frage. |
| 3 trifft für einen Teil zu, am besten in B und C3 | Genau dieser Term ist der Kandidat für einen Schalter. |
| 4 trifft zu, gleichgerichtet | Bewerter und Startgewicht zusammen könnten besser ordnen als das Startgewicht allein. |
| 4 trifft zu, umgekehrt | Ein Teil des Bewerters liegt systematisch verkehrt. Zusammen mit Frage 3 ließe sich sagen, welcher. |
| 5 trifft zu | Die Suche holt mehr heraus, als B und C3 zeigen. Die 50 % wären dann weniger schlimm, als sie aussehen. |
| 5 trifft nicht zu | Die Suche verdirbt gute Startgewichte. Der Hebel wäre, wie stark Q gegen das Startgewicht zählt. |
| nichts trifft zu | Die Ursache ist mit diesen Daten nicht zu finden. Dann bräuchte es neue KataGo-Urteile, etwa an den Endstellungen je Kandidat. |

## 6. Gültigkeit

Der Lauf ist gültig oder ungültig. Ungültig heißt „KEIN URTEIL“ mit Grund und ohne Ergebniszahlen, und der Lauf wird rot. Er ist ungültig, wenn

1. eine Prüfsumme nicht stimmt: die Quellen aus §7 der Messlatte, `index.html` am Stand aus §3 und die zwei Dateien unten,
2. nicht genau 636 Entscheidungen, davon 618 mit Paar, und 1 913 Ausgangsstellungen zusammenkommen,
3. die bekannten Trefferquoten aus `ergebnis.json` nicht auf 10⁻¹² wiederkommen (heute, ohne Übertragung und Startgewicht in B, in C3 mit allen 64 und mit den ersten 8
   Rollouts),
4. ein wiederholter Rollout einen anderen Wert liefert als gespeichert, geprüft an allen Kandidaten der 618 Entscheidungen, allen 64 Rollouts und allen vier Bewertern,
5. die sechs Teile an irgendeinem Brett nicht genau den Wert von `evaluateBoard` ergeben,
6. ein Farbtausch an 100 gelosten Entscheidungen nicht genau das Erwartete ergibt. Bei festgehaltener Seite müssen Gefangene, Steine, Übertragung und Benson das Negative
   liefern. Die beiden Freiheitsteile tauschen dabei die Rollen: Die eigenen Freiheiten werden zum Negativen der vorher gegnerischen und umgekehrt.

| Datei in `docs/daten/bewertung-messlatte/pruefung2-lauf3/` | SHA-256 |
|---|---|
| `rohdaten.jsonl.gz` | `269fb7ed11277fe6bcd221792714222473ab722c70c8ab587a7b9a0a7b5529b5` |
| `ergebnis.json` | `973787d8be3e117a057caf0c20552b58157f06722745ab330c14e02eff19270d` |

**Die Tests müssen rot werden**, wenn man dem Werkzeug diese Fehler einbaut: Sicht der ziehenden Seite vertauscht; Klassen nach dem Unterschied des Bewerters statt nach
KataGo; Stellungspaare über Schichtgrenzen oder aus derselben Gruppe; Blöcke mit gemeinsamen Rollouts; Klassen in Frage 4 ohne Zeitpunkt oder Herkunft; Nachahmer mit
Blick auf KataGo; in Frage 5 Besuche und Startgewicht vertauscht oder Gleichstände mitgezählt; ein Teil doppelt oder gar nicht gezählt; Gleichstand als Treffer;
Rollouts eines anderen Kandidaten; Bootstrap über Paare statt über Gruppen; Ergebniszahlen trotz ungültigem Lauf.

**Dazu künstliche Fälle mit bekannter Antwort:** Ein Bewerter gleich KataGo trifft überall 100 %. Ein Münzwurf hat J um null, ein verrauschtes Startgewicht ebenfalls.
Ein Bewerter mit eingebautem Rauschen bekommt in Frage 2 „trifft zu“, einer mit festem Fehler nicht, und Hazeberrys Gegenbeispiel aus §10 Nr. 2 auch nicht. Ein absichtlich
umgedrehter Teil wird in Frage 3 gefunden. Keiner der Nachahmer bekommt in Frage 4 „trifft zu“, ein Bewerter mit eigenem Wissen schon, ein umgekehrter wird als umgekehrt
erkannt. Eine Suche, die immer KataGo folgt, bekommt in Frage 5 „trifft zu“, eine, die ihm immer widerspricht, „trifft nicht zu“.

## 7. Was ein Ergebnis nicht aussagt

- **Keine Bestätigung**, auch nicht bei „trifft zu“ (§1).
- **Keine Spielstärke.** Die Paar-Trefferquote ist nicht das, was die Suche am Ende braucht. In C3 war `deathTransfer` nicht zu erkennen, obwohl es im Spiel klar half
  (Messlatte, Nachtrag 5). Ein Term kann hier also schlecht aussehen und im Spiel trotzdem nützen.
- **B ist nicht der Einsatz im Spiel.** Dort bewertet `evaluateBoard` nur Stellungen am Ende der Rollouts oder am Blatt. Bei Widersprüchen zwischen B und C3 zählt C3
  mehr.
- **Nur Züge aus der Wurzelliste.** Wie gut der Bewerter Züge ordnet, die gar nicht auf der Liste stehen, bleibt offen.
- **KataGo ist der Maßstab, keine Wahrheit.** 64 Besuche streuen, bei kleinen Unterschieden wirkt das am stärksten. Klasse „2 bis unter 5“ ist davon am meisten betroffen.
- **Der Vergleich mit Stellungen (1b) hinkt an zwei Stellen.** In B bekam KataGo die ganze Zugfolge, in C1 nur Brett und Seite am Zug. An 636 Archivstellungen machte das im
  Mittel 0,1 Punkte aus, und KataGo sah immer dieselbe Seite vorn (Bericht zu Prüfung 2, C1). Für das Selbstspiel ist das nicht geprüft. Außerdem können Stellungspaare auch
  innerhalb einer Klasse größere Unterschiede haben als Zugpaare. Deshalb steht der mittlere Unterschied daneben.
- **Frage 5 gilt für 120 Simulationen.** Auf dem Handy sind es deutlich mehr. Und die Besuche hängen selbst am Startgewicht, umgedreht werden also vor allem knappe Paare.

## 8. Ablauf und Aufwand

Nach Hazeberrys Vorgabe vom 24.12.2026:

| Schritt | Inhalt | Stand |
|---|---|---|
| 1 | Explorative Vorabfestlegung durch Claude | dieses Doc |
| 2 | Unabhängiges Review durch Hazeberry | erhalten am 24.12.2026, eingearbeitet (§10) |
| 3 | Umsetzung und Archivrechnung, je mit eigenem Go | kein Go |
| 4 | Gemeinsame Auswertung, daraus eine gezielte Hypothese | – |
| 5 | Bei einem belastbaren Ansatz eine Bestätigungsmessung vorbereiten, mit eigener Vorabfestlegung und neuen Partien | – |

- **Umsetzung:** `auswertung/zugpaare/`, ein eigener Workflow und Tests als PR. Die Tests nutzen künstliche Daten. Suche, Rollouts und Statistik kommen aus dem Werkzeug
  der Messlatte, das selbst unverändert bleibt.
- **Rechnung:** ein Job in GitHub Actions, ohne KataGo und GNU Go, geschätzt rund eine halbe Runner-Stunde. Einmal gerechnet, keine Zwischenauswertung, kein
  Nachlegen. Rohdaten nach `docs/daten/zugpaare/`.
- **Genauigkeit, grob geschätzt:** Streut die Trefferquote je Entscheidung um 35 Prozentpunkte (Annahme), ist das halbe Intervall bei 600 Entscheidungen rund 3, bei 300
  rund 4 und bei 100 rund 7 Punkte breit.

## 9. Vorab bekannt

- **Alle Zahlen aus Nachtrag 5 der Messlatte**, auch die Aufschlüsselung nach Zeitpunkt, Herkunft und Farbe. Aus ihnen ist die Frage entstanden.
- **`ohne Übertragung`** ist schon gerechnet: Ohne `deathTransfer` ändert sich die Quote in B um −0,2 und in C3 um −0,0 Prozentpunkte. Für diesen Teil bringt Frage 3
  also nur „allein“ und die Aufschlüsselung neu.
- **Frage 2 ist nicht ganz unbekannt:** Mit den ersten 8 Rollouts waren es 49,6 %, mit allen 64 dann 52,6 %. Dass die Kurve insgesamt eher steigt, ist also zu erwarten.
- **Angesehen für diesen Entwurf:** Feldnamen, Typen und Längen der Rohdaten. Keine Verteilung und keine neue Quote. Auch die Besetzung der Klassen in Frage 1 ist nicht
  gezählt, die Grenzen sind ohne Blick darauf gesetzt.
- **Technisch geprüft an einer einzigen Entscheidung**, lokal, Ausgabe nur „gleich“ oder „ungleich“: Suche und alle 2 048 Rollout-Werte kamen genau wieder, die sechs
  Teile ergaben an jedem Brett genau `evaluateBoard`. An 520 Brettern derselben Entscheidung kehrte der Farbtausch die Teile genau so um wie in §6 Nr. 6.

## 10. Review vom 24.12.2026

**Entschieden von Hazeberry:** Rollouts wiederholen ja, mit vollständiger Prüfung. Größenklassen und die Grenze von 10 Punkten ja, explorativ. 5 Prozentpunkte beim Rauschen
nein. Zwei getrennte Gos, eines für die Umsetzung und eines für die Rechnung.

**Fünf Befunde, alle nachgeprüft und bestätigt:**

1. **Farbtausch falsch festgelegt.** Der Entwurf verlangte, dass jeder Teil sein Vorzeichen wechselt. Die Freiheitsteile tauschen aber auch die Rollen. An den 520
   Brettern aus §9 war die alte Regel verletzt, ein richtiger Lauf wäre also ungültig geworden. Die neue gilt dort überall.
2. **Die Rauschformel täuscht ein Signal vor.** Gegenbeispiel: 4 % der Paare immer richtig, 96 % reiner Zufall. Wahr sind 52 %, mehr Rollouts ändern nichts, die Formel sagt
   60 %. Mit anderen Anteilen wächst der Fehler auf über 12 Prozentpunkte. Ersetzt durch die direkt gemessene Kurve.
3. **J konnte weiter eigenes Wissen vortäuschen.** Bestätigt mit bis zu +2,0 Prozentpunkten. Hängt die Verlässlichkeit des Startgewichts am Zeitpunkt, waren es sogar
   rund +11. Deshalb jetzt 80 Klassen, die Nachahmer als Negativkontrolle und eine vorsichtigere Lesart. Auch das umgekehrte Signal zählt jetzt als Information.
4. **Stellungspaare nicht gleich behandelt.** KataGo bekam verschiedene Eingaben, das steht jetzt in §7. Verglichen wird nur noch an gemeinsamen Zeitpunkten mit gleicher
   Zusammensetzung.
5. **Die echte Suche fehlte.** Das ist jetzt Frage 5.

## 11. Noch offen: zwei Erweiterungen

Beide gehen über die vorhandenen Daten hinaus. Ohne ein Ja bleibt es bei §4.

1. **Frage 2 bis 512 Rollouts?** Bei rund 2 600 Simulationen je Zug auf dem Handy entfallen im Mittel rund 160 auf jeden der 16 Kandidaten, mehr als die 64 hier. Die Kurve
   bekäme die Stufen 128, 256 und 512, und geurteilt würde am Zuwachs von 128 auf 512. Nur Rechenzeit der Engine, kein KataGo, geschätzt 30 bis 45 Runner-Minuten.
   **Vorschlag: ja.**
2. **Fehlende KataGo-Urteile für Frage 5?** Nachgerechnet würden nur die Stellungen nach dem gespielten Zug und nach dem Favoriten, wo die Suche abweicht und ein Urteil
   fehlt. Bei 17 bis 25 % Abweichung wären das rund 110 bis 160 Entscheidungen statt 25 bis 37, mit im Mittel einem fehlenden Urteil je Entscheidung, zusammen rund 10 bis
   15 Runner-Minuten. Der gespielte Zug bekäme dann eine eigene Aussage nach dem Muster von Aussage 5: Anteil „besser“ an „besser oder schlechter“, Intervall wie sonst
   über Gruppen. Die Grenze von 100 Entscheidungen gilt dabei für alle Abweichungen, „ähnlich“ eingeschlossen. **Vorschlag: ja.**
