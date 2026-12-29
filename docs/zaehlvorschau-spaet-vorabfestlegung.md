<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählvorschau an späten Zügen: Fehlt dem Bewerter spät das Zählen von Punkten? (Vorabfestlegung)

**Stand: 29.12.2026. Status: gerechnet, Lauf gültig, alle drei Fragen treffen zu (§9).** Go von Hazeberry am 29.12.2026 für die Liste der offenen Punkte, ohne Vorlage. Dieser Punkt stand darauf: Warum ordnet die Bewertung späte Züge kaum besser als
geraten? **Am Spiel ändert sich nichts.** Das Ergebnis kommt als Nachtrag darunter, §1 bis §7 werden danach nicht mehr geändert.

## 1. Anlass

`evaluateBoard` zählt Gefangene, Steine und Freiheiten. Gebiet zählt es nicht. Spät in der Partie geht es bei vielen Zügen aber um wenige Punkte Gebiet und darum, welche Gruppen tot sind. Die Zählvorschau zählt beides.

**Der Hinweis:** In der Messlatte ordnete sie Zugpaare bei Zug 200 besser als der heutige Bewerter, um +11,3 [+6,3; +16,5] Punkte direkt nach dem Zug und um +6,4 [+1,1; +12,0] nach den Rollouts
(`docs/bewertung-messlatte-vorabfestlegung.md`, Nachtrag 5). Das war einer von vielen Teilwerten und nachträglich ausgesucht. Über alle Zeitpunkte bestand sie nicht. Das Doc verlangt für eine Zählvorschau nur in der Spätphase deshalb
neue Prüfpartien (dort Nachtrag 4).

**Diese Partien gibt es seit dem 28.12.2026:** 1 200 aus der Freiheiten-Messung, mit Kandidatenzügen und KataGo-Urteilen (`docs/eigene-freiheiten-vorabfestlegung.md` §17). Die Zählvorschau ist an ihnen nie gerechnet worden, und
die Vermutung ist älter als die Partien.

## 2. Vorab bekannt

An denselben Partien ist der heutige Bewerter schon gemessen, bei Zug 200 mit einer Trefferquote von 46,7 % direkt nach dem Zug und 50,2 % nach den Rollouts. **Besser als heute zu sein ist dort also leicht.** Eine reine Münze
schlüge ihn direkt nach dem Zug um 3,3 Punkte. Deshalb muss die Zählvorschau zusätzlich besser als geraten sein (§5). Bekannt ist auch „ersetzt“, der Bewerter ohne unterscheidende eigene Freiheiten: 54,9 % und 52,7 %.

Für das Werkzeug habe ich zwei Entscheidungen nachgerechnet, eine davon rechnet auch der Test. Ausgegeben wird nur, dass sie aufgehen, keine Zählvorschau.

## 3. Material und Rechnung

- **Material:** alle 2 398 benutzten Entscheidungen aus `docs/daten/eigene-freiheiten/messung-lauf1/`, 2 269 davon mit mindestens einem Paar, 1 084 bei Zug 200. Ein Paar sind zwei Kandidaten, zwischen denen KataGo mindestens 2 Punkte
  Unterschied sieht. Die drei Eingabedateien und die Datei mit dem Teiler sind mit SHA-256 im Werkzeug festgehalten.
- **Engine:** `index.html` von `910135b3`, wie in beiden Messungen davor. Damit gilt auch die Zählvorschau von dort, unabhängig von der Umstellung aus `docs/zaehlung-gleichstand-vorabfestlegung.md`.
- **B, direkt nach dem Zug:** Stand der Zählvorschau auf dem Brett nach dem Zug.
- **C3, nach den Rollouts:** Die 64 Rollouts je Kandidat werden mit demselben Zufall wiederholt. An jeder Endstellung steht der Stand der Zählvorschau, geteilt durch 21,1485, durch tanh, dann gemittelt. Der Teiler ist der aus der
  Messlatte (dort Nachtrag 3) und wird nicht neu gewählt.
- **Aufwand:** etwa 40 Minuten Rechenzeit, auf vier Kernen rund 10 Minuten, ein Job in GitHub Actions. Keine Partie, keine Suche, kein KataGo.

## 4. Fragen

Größe ist die Trefferquote: je Entscheidung der Anteil richtig geordneter Paare, Gleichstand halb, dann das Mittel über Entscheidungen. Intervalle aus 10 000 Ziehungen ganzer Partiegruppen, mit denselben Gruppen und Ziehungen wie in
der Freiheiten-Messung.

1. **Ordnet die Zählvorschau bei Zug 200 nach den Rollouts besser als heute und besser als geraten?** Hier wird die Bewertung im Spiel benutzt.
2. **Dasselbe direkt nach dem Zug.** Das zeigt, ob die Information überhaupt auf dem Brett steht.
3. **Ist der Vorsprung bei Zug 200 größer als bei 80, 120 und 160 im Mittel** (nach den Rollouts)? Nur, wenn Frage 1 zutrifft.

## 5. Lesarten, vorab festgelegt

Alle drei mit 97,5-%-Intervall. Frage 1 und 2 zusammen treffen damit fälschlich in höchstens rund 2,5 % der Fälle zu.

| Lesart für Frage 1 und 2 | Bedingung |
|---|---|
| **trifft zu** | Das Intervall der Differenz zu heute liegt ganz über 0 **und** das der eigenen Trefferquote ganz über 50 % |
| **trifft nicht zu** | nicht oben, und die Obergrenze der Differenz liegt unter +2 Punkten **oder** die der eigenen Trefferquote unter 52 % |
| **offen** | alles andere |

Frage 3 trifft zu, wenn ihr Intervall ganz über 0 liegt, und trifft nicht zu, wenn die Obergrenze unter +2 liegt. **Sie sagt nicht, dass die Zählvorschau spät besser
wird.** Der Vorsprung wächst auch, wenn nur der heutige Bewerter nachlässt: Ein fehlerfreier Bewerter hätte hier spät 4,2 Punkte mehr Vorsprung. Was davon zutrifft, zeigen die Trefferquoten je Zeitpunkt.

| Ergebnis | Folge |
|---|---|
| 1 und 2 treffen zu | Dass dem Bewerter spät das Zählen von Punkten fehlt, ist gestützt. Als Nächstes käme eine eigene Vorabfestlegung für einen Bewerter, der spät Punkte zählt, mit einem Vergleich im Spiel |
| nur 1 | Eine solche Vorabfestlegung ist begründet, die Erklärung bleibt schwächer |
| nur 2 | Ein anderer Bewerter am Ende der Rollouts ist nicht begründet. Die offene Frage verschiebt sich zu den Rollouts |
| keine | Die Vermutung wird nicht weiterverfolgt und nicht mit weiteren Partien nachgelegt |

**Beschreibend, ohne Lesart:** alle vier Zeitpunkte, Vergleich mit „ersetzt“ und mit dem Startgewicht, Herkunft und Farbe, Anteil der Paare mit gleichem Stand.

## 6. Gültigkeit

Jeder Verstoß heißt KEIN URTEIL mit Grund, ohne Ergebniszahlen, und der Lauf wird rot.

1. Prüfsummen aller Eingaben und der Engine stimmen, es sind genau 2 398 Entscheidungen.
2. Jede Entscheidung ist genau einmal gerechnet.
3. **Jeder der rund 1,2 Millionen Rollouts ergibt genau den gespeicherten Wert,** ebenso jedes Brett direkt nach dem Zug. Mit vertauschten Farben liefert die Zählvorschau dort genau das Negative.
4. Jeder Stand der Zählvorschau ist endlich.
5. Die Trefferquoten von „heute“ und die Differenz von „ersetzt“ kommen in B und C3 an allen vier Zeitpunkten samt Intervall genau so heraus wie im gespeicherten Ergebnis. Das prüft Paare, Gruppen und Ziehungen.

Die Rechnung hat keinen offenen Zufall. Ein technisch gescheiterter Job darf identisch wiederholt werden. Ein gültiger Lauf wird nicht wiederholt.

## 7. Was ein Ergebnis nicht aussagt

- **Keine Spielstärke.** Die Kontrolle der Messlatte schlug in C3 nicht an: Ein Teil des Bewerters, der im Spiel klar half, war dort nicht zu sehen. Auch umgekehrt muss ein Vorteil hier nicht im Spiel ankommen.
- **Nur Zug 200** und nur Züge aus der Wurzelliste. Spätere Stellungen sind nicht dabei.
- **KataGo ist der Maßstab, keine Wahrheit.**
- **Keine vollständige Erklärung.** Trifft Frage 1 zu, hilft Punkte zählen. Ob es das Einzige ist, was fehlt, zeigt das nicht.
- **Rechenzeit:** Die Zählvorschau an jedem Rollout-Ende wäre im Spiel deutlich teurer als der heutige Bewerter. Das ist hier nicht gemessen.

## 8. Ablauf

Werkzeug `auswertung/zaehlvorschau-spaet/lauf.js`, Tests `tests/zaehlvorschau-spaet.js` (nur künstliche Zählwerte), Workflow `zaehlvorschau-spaet.yml`. Nach dem Merge ein Lauf auf `main`, danach das Ergebnis als Nachtrag hier und
die Daten unter `docs/daten/zaehlvorschau-spaet/`.

## 9. Nachtrag: Ergebnis (29.12.2026)

[Lauf 1](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/52455621437) auf `1534285df90e6a3e08acb598922b9f40036505aa`, 06:20 bis 06:26 Uhr MEZ. Der Lauf ist **gültig**: Alle Rollouts und Bretter gehen auf, das frühere Ergebnis
kommt genau wieder heraus. §1 bis §8 sind bis auf die Statuszeile unverändert. Daten: `docs/daten/zaehlvorschau-spaet/lauf1/`.

### Die drei Fragen

Trefferquote der Zählvorschau in Prozent, Differenz in Prozentpunkten, 97,5-%-Intervalle, 1 084 Entscheidungen bei Zug 200.

| Frage | Zählvorschau | Differenz | Lesart |
|---|---:|---:|---|
| 1: nach den Rollouts besser als heute und als geraten? | 55,9 [54,3; 57,5] | +5,7 [+3,5; +7,9] | **trifft zu** |
| 2: dasselbe direkt nach dem Zug? | 55,5 [54,1; 56,9] | +8,8 [+6,5; +11,1] | **trifft zu** |
| 3: Vorsprung bei Zug 200 größer als früher? | | +8,1 [+5,3; +10,9] | **trifft zu** |

**Folge nach §5:** Dass dem Bewerter spät das Zählen von Punkten fehlt, ist gestützt. Als Nächstes käme eine eigene Vorabfestlegung für einen Bewerter, der spät Punkte zählt, mit einem Vergleich im Spiel. **Dafür gibt es noch kein Go.** Es
wäre eine Änderung am Spiel und ein Messlauf, beides stand nicht auf der Liste.

### Was es heißt

**Belegt nach den vorab festgelegten Regeln:** Der nachträglich ausgesuchte Hinweis aus der Messlatte hat sich an anderen Partien bestätigt, fast in derselben Höhe (dort 55,3 % direkt nach dem Zug).

**Beschreibend, ohne eigenes Urteil** (95-%-Intervalle):

- **Der Vorteil gilt nur spät.** Nach den Rollouts ordnet die Zählvorschau bei Zug 80 und 120 schlechter als heute: −3,8 [−6,6; −0,9] und −4,0 [−6,5; −1,6]. Bei 160 ist es offen (+0,7 [−1,8; +3,0]).
- **Der wachsende Vorsprung hat zwei Gründe.** Von Zug 160 auf 200 wird die Zählvorschau besser (52,7 auf 55,9 %) und der heutige Bewerter schlechter (52,0 auf 50,2 %).
- **Punkte zählen ist nicht die einzige Erklärung.** Direkt nach dem Zug ordnet der heutige Bewerter ohne eigene Freiheiten („ersetzt“) fast genauso gut, der Unterschied zur Zählvorschau beträgt +0,6 [−1,0; +2,2]. Ein Teil des Vorsprungs kann
  also daher kommen, dass der heutige Bewerter dort etwas Falsches zählt. Nach den Rollouts bleibt die Zählvorschau auch gegen „ersetzt“ vorn, mit +3,2 [+1,3; +5,1].
- **Direkt nach dem Zug sieht sie oft keinen Unterschied.** Bei 51,4 % der Paare ist ihr Stand gleich. Bei den übrigen liegt sie in rund 60 % richtig.
- **Gut ist das noch nicht.** 55,9 % heißt: Rund 44 von 100 Paaren sind weiter falsch geordnet. Das Startgewicht liegt an denselben Paaren bei 63,9 %.
- **Nach Herkunft und Farbe** zeigt sich überall dieselbe Richtung.

**Einschränkung zum Bericht:** Der Satz im automatischen Bericht, dem Bewerter fehle „genau das“, geht weiter als §5. Es gilt §5.

**Nachgerechnet:** Ein getrennt geschriebenes Skript kommt aus den Rohdaten bei Zug 120, 160 und 200 auf genau dieselben Trefferquoten. Bei Zug 80 weicht es nach den Rollouts um höchstens 0,04 Punkte ab: Das Werkzeug wertet dort 18 Paare mit
gleichem Mittelwert wegen der Rundung beim Aufsummieren nicht als gleich. Auf die Lesarten hat das keinen Einfluss. Die Intervalle des Skripts ziehen einzelne Entscheidungen statt ganzer Gruppen und weichen um höchstens 0,3 Punkte ab.

### Weiter offen

- **Ob es im Spiel hilft.** Die Kontrolle der Messlatte schlug in dieser Messung nicht an (§7). Darüber entscheidet nur ein Vergleich im Spiel.
- **Was es an Rechenzeit kostet,** wenn an jedem Rollout-Ende gezählt wird.
- **Ab welchem Zug umgeschaltet werden müsste.** Gemessen sind nur 160 (offen) und 200 (besser). Wer den Punkt an diesen Partien aussucht, braucht zum Bestätigen andere.
