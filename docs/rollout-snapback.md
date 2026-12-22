# Rückschläge im Rollout und die Zugwahl auf „Schwer“

Containerdiagnose vom 14.12.2026 auf fünf konstruierten 19×19-Brettern.
In allen 120 Paaren wählten beide Varianten denselben Zug. Die lokale Regel
erhöhte die Trefferquote beim unmittelbaren Rückschlag in drei Stellungen
von rund 3 % auf 100 %. Aus dieser Probe ergibt sich kein Anlass für einen
Einbau ins Spiel. Häufigkeit in Partien und Spielstärke bleiben offen.

## Zwei verschiedene Entscheidungen

Schwarz kann auf C19 einen weißen Stein schlagen. In den ersten drei Fällen
kann Weiß sofort mehr Steine zurückschlagen. Wir prüfen zuerst den ersten
weißen Rollout-Zug **nach** C19 (Seeds 1 bis 5 000 je Arm und Brett).
Danach entscheidet die vollständige Suche für Schwarz **vor** C19
(Seeds 1 bis 24 je Arm und Brett, 120 Simulationen, frischer Baum).
Die Tabelle zählt für Weiß den Zug auf den freigewordenen Punkt.

| Stellung | Weiß im Original | Weiß mit Regel | Wahl von Schwarz in beiden Armen |
|---|---:|---:|---|
| corner – D19 schlägt 3 | 166 | 5 000 | 24 × C19 |
| edge – B19 schlägt 5 | 151 | 5 000 | 24 × C19 |
| choice – wie corner mit Alternative P4 | 170 | 5 000 | 24 × P4 |
| ko – sofortiger Rückschlag verboten | 0 | 0 | 24 × C19 |
| safe – Rückspiel wäre Selbstmord | 0 | 0 | 24 × C19 |

Die Variante merkt sich den letzten Schlag beim Übergang vom Suchbaum ins
Rollout und innerhalb des Rollouts. Hat die schlagende Kette genau eine
Freiheit, ist sie größer als die Zahl der geschlagenen Steine und ist die
Freiheit kein Ko-Punkt, ersetzt der Zug dort die bereits gezogene Zufallswahl.
Das setzt eine vorhandene Rollout-Auswahl voraus. Wie im Rollout üblich
erfolgt keine vollständige Superko-Prüfung. Auch spätere Schläge können
die Regel auslösen. Die Einzelprobe misst nur den ersten Halbzug.

## Was die Suche bereits sieht

Für die ersten acht Seeds wurde zusätzlich gezählt, wie oft die Suche
nach C19 den Rückschlag im Baum besucht. Mittelwerte im Original:

| Stellung | Besuche C19 | davon mit Rückschlag im Baum |
|---|---:|---:|
| corner | 70,50 | 61,125 |
| edge | 40,75 | 38,25 |

Damit untersucht die Suche die Antwort häufig bereits im Baum. Warum
Schwarz in beiden Fällen trotzdem C19 wählt, bleibt offen. In den 24
Seeds sank der mittlere Suchwert Q von C19 bei corner von −0,090 auf
−0,096 und bei edge von −0,593 auf −0,602. Die instrumentierten Suchen
dauerten im Mittel 510,1 bzw. 508,9 ms. Beide Diagnosen liefen zeitweise
parallel. Aus den Zeiten lässt sich kein verlässlicher Kostenvorteil ableiten.

Die fünf Bretter sind Momentaufnahmen mit synthetischem Zugzähler und
nur dem Startbrett in der Historie. Die Seeds variieren die Suche auf
denselben fünf Brettern. Der Vergleich enthält keine gespielten Partien.

## Reproduktion und Rohdaten

Node.js v24.22.3, SHA-256 der index.html
`89c81af83ef91f1d8f0c9cfd410c00bbf5c5d61173f939db6662dbf6fd2d6378`.
Die archivierten Skripte instrumentieren die Engine im Speicher. Am 22.12.2026
kamen in beiden nur die zwei Kopfzeilen mit Lizenzhinweis und SPDX-Kennung
dazu, der übrige Inhalt ist byteidentisch.
Vom Repository-Stamm aus:

```sh
git show b9e3aadf048f7a4770c0c03bd9c38af979b6c476:index.html > /tmp/snap-engine.html
node docs/daten/rollout-snapback/snap.cjs /tmp/snap-engine.html
node docs/daten/rollout-snapback/snap-tree.cjs /tmp/snap-engine.html
```

[Hauptlauf](daten/rollout-snapback/snap.txt) und
[Baumdiagnose](daten/rollout-snapback/snap-tree.txt) enthalten je Brett
Name, Schlagzahl, Rückschlagzahl (null bei illegalem Zug) und Zahl legaler
Antworten. Die Brettindizes beginnen bei A19 mit 0 und laufen zeilenweise.

- `one` enthält Arm (0 Original, 1 Regel), Treffer und Regelauslösungen.
- `run` enthält Brett, Seed, Arm, Zugindex, Besuche und Q von C19,
  Regelauslösungen in der Suche und Millisekunden. Die Baumdiagnose
  ergänzt Rückschlagbesuche unter C19, Startgewicht von C19 und
  Summe der Wurzelbesuche.

Im Hauptskript heißt der Kontextschlüssel versehentlich `eigenzug`.
Die Engine setzt den fehlenden `eigenerVorzug` über `_zkPunkt` auf −1.
Die Baumdiagnose setzt explizit `eigenerVorzug: -1`. Für alle 80 gemeinsamen
Suchaufrufe stimmen Zug, Besuchszahl, Q und Regelauslösungen überein.
