# Skalierung: Wie viel bringt mehr Suche? Vorab festgelegte Messung

**Status: festgelegt am 03.10.2026, vor dem Lauf.** Was danach hinzukommt,
steht als Nachtrag darunter; die Abschnitte 1–4 werden nicht mehr geändert.

---

## 1. Anlass

Alle bisherigen Messungen liefen mit fester Simulationszahl 120. Im Spiel
rechnet die KI deutlich mehr. In der Partie vom 03.10. (5 000 ms Bedenkzeit)
waren es 1 331 Simulationen bei Zug 2 und noch 749 bei Zug 198. Dazwischen
stieg die Zeit je Simulation von 3,7 auf 8 ms.

Zwei offene Befunde zeigen auf die Suche als Grenze:

- [`laufkampf.md`](laufkampf.md) §8: Die KI erkennt eine eingeschlossene
  Gruppe und versucht doppelt so oft auszubrechen. Die Gruppen sterben
  trotzdem, weil die Suche den Ausbruch nicht durchrechnet.
- [`endspiel-gleichstand.md`](endspiel-gleichstand.md): Schon bessere
  Kandidaten an der Wurzel brachten 9 Prozentpunkte. Die Suche nutzt also,
  was man ihr gibt.

Wie viel eine Verdopplung der Suche wert ist, wurde nie gemessen. Davon hängt
ab, ob sich Arbeit an der Geschwindigkeit lohnt.

## 2. Vergleiche

Beide Arme spielen mit allen Defaults (also `endTieBreak` = 1). Sie
unterscheiden sich nur in `mctsFixedSims`.

| Vergleich | A | B | Seeds |
|---|---|---|---|
| **K1** | 120 | 240 | 20261018–21 |
| **K2** | 240 | 480 | 20261022–25 |

Je Vergleich 360 Partien, als vier Teilläufe zu je 90:

```bash
for s in 20261018 20261019 20261020 20261021; do
  node ab-harness.js --games 90 --seed $s \
    --A mctsFixedSims=120 --B mctsFixedSims=240 \
    --roh skalierung-k1-$s.jsonl --json skalierung-k1-$s.json &
done
# K2 ebenso mit --A mctsFixedSims=240 --B mctsFixedSims=480 und den Seeds 20261022–25
```

Commit: der Merge dieser Festlegung. K1 läuft zuerst, K2 danach.

## 3. Endpunkte

**Primär, je Vergleich:** Siegrate von B, zweiseitig gegen 50 %, α = 0,05.
Dazu die Elo-Differenz `400 · log10(p / (1 − p))` mit 95-%-Intervall aus
dem Intervall der Siegrate.

**Lesart, vorab festgelegt:**

| Ergebnis | Folge |
|---|---|
| Verdopplung bringt ≥ 100 Elo (Siegrate ≥ 64 %) | Geschwindigkeit ist ein starker Hebel. Der Anstieg der Zeit je Simulation über die Partie wird als Nächstes untersucht |
| zwischen 0 und 100 Elo, p < 0,05 | Suche hilft, aber begrenzt; Geschwindigkeit nur mit geringem Aufwand |
| p ≥ 0,05 | Mehr Suche hilft in diesem Bereich nicht nachweisbar; die Grenze liegt in Bewertung und Zugauswahl |

Fällt der Gewinn von K1 nach K2 deutlich ab, flacht die Kurve ab. Dann sagt
der Bereich 120–480 wenig über die 750–1 300 Simulationen im Spiel.

**Sekundär, ohne Anspruch:** Aufgaben je Arm, Partielänge.

## 4. Grenzen

- Der Bereich 120–480 liegt unter dem, was die KI im Spiel rechnet.
  Gemessen wird die Steigung der Kurve, nicht ihr Wert bei 1 000.
  960 gegen 480 würde rund sechs Stunden dauern und ist nicht vorgesehen.
- Selbstspiel: Beide Arme haben dieselben Schwächen. Ob mehr Suche auch
  gegen einen fremden Gegner hilft, misst die Brücke zu GNU Go, die parallel
  entsteht.

---

## 5. Nachtrag: Ergebnis (03.10.2026)

Gelaufen auf dem Merge-Commit `94b59d0`, alle acht Teilläufe ohne
Unterbrechung. Hash-Listen: `daten/skalierung-k1-…json` und
`daten/skalierung-k2-…json`.

| Vergleich | Siegrate der doppelten Suche | p | Elo je Verdopplung (95-%-Intervall) |
|---|---:|---:|---|
| **K1** 240 gegen 120 | **60,6 %** (218/360) | 0,0001 | **+75** (38–112) |
| **K2** 480 gegen 240 | **57,8 %** (208/360) | 0,003 | **+55** (19–92) |

Teilläufe K1: 60,0 / 62,2 / 60,0 / 60,0 %. Teilläufe K2: 55,6 / 64,4 / 60,0
/ 51,1 %.

**Lesart nach §3:** Beide Vergleiche fallen in „zwischen 0 und 100 Elo,
p < 0,05". Suche hilft, aber begrenzt. Von K1 zu K2 fällt der Gewinn je
Verdopplung von 75 auf 55 Elo. Das ist kein gesicherter Unterschied (die
Intervalle überlappen weit), passt aber zum erwarteten Abflachen.

**Was das für das Spiel heißt.** Die KI rechnet im Spiel 750–1 300
Simulationen, zwei bis drei Verdopplungen über 240. Setzt sich das Abflachen
fort, bringt eine weitere Verdopplung dort eher 30–50 Elo. Das ist eine
Hochrechnung, keine Messung. Arbeit an der Geschwindigkeit (die Zeit je
Simulation verdoppelt sich über die Partie) wäre damit etwas wert, aber kein
großer Hebel.

**Zusammen mit dem GNU-Go-Pilot** ([`gnugo.md`](gnugo.md)): Gegen GNU Go
änderten 1 000 statt 120 Simulationen nichts, 0 von 8 gegen 0 von 17 Siegen.
Dort fehlen nicht 50 Elo, sondern mehr als neun Vorgabesteine. Die Grenze
liegt also nicht in der Suche, sondern in der Bewertung, die sie füttert.

**Sekundär, ohne Anspruch:** Der schwächere Arm gibt öfter auf (K1: 169
gegen 99, K2: 151 gegen 100). In K2 gewinnt die doppelte Suche als Weiß
öfter als als Schwarz (115 gegen 93 von je 180). Partielänge Ø 333 bzw. 337
Züge.

---

## 6. Nachtrag: Einordnung nach den späteren Messungen (05.12.2026)

Die Werte in §5 (+75 und +55 Elo je Verdopplung) stammen aus **Selbstspiel** bei 120 bis 480 Simulationen, Commit
`94b59d0`, mit Aufgabe an. Sie sind kein Ergebnis gegen GNU Go. Spätere Messungen, alle im Selbstspiel mit Aufgabe aus
und Komi 7,5, ergänzen sie:

| Messung | Stand | Ergebnis | Quelle |
|---|---|---|---|
| K1 120 → 240, Wiederholung | `98aa1ad` | +28,3 Elo [+8,6; +48,1] | [`skalierung-heute-vorabfestlegung.md`](skalierung-heute-vorabfestlegung.md) §17 |
| K2 240 → 480, Wiederholung | `98aa1ad` | +30,6 Elo [+10,8; +50,4] | ebd. §17 |
| K3 2600 → 5200 (Arbeitspunkt des Zielgeräts) | `98aa1ad` | −21,5 Elo [−41,3; −1,8] | ebd. §18 |
| K3, A gegen B ab Zug 100, Rollentausch | `98aa1ad` | −1,76 Punkte je Partie [−2,95; −0,56] | [`k3-a-gegen-b-vorabfestlegung.md`](k3-a-gegen-b-vorabfestlegung.md), Lauf 4 |
| K3, A gegen B ab Zug 100, Wiederholung | `913d504b` | −1,83 Punkte je Partie [−3,03; −0,63] | [`k3-wiederholung-vorabfestlegung.md`](k3-wiederholung-vorabfestlegung.md), Nachtrag Ergebnis |

Gegen GNU Go gibt es nur den Pilot ([`gnugo.md`](gnugo.md)): In beiden Pilotserien blieb die KI ohne Sieg (0 von 8
mit 1 000 Simulationen, 0 von 17 mit 120). Wie stark sich die Siegchance durch das höhere Budget änderte, lässt sich
daraus nicht zuverlässig bestimmen; die Formulierung in §5 („änderten nichts“) geht über diese Daten hinaus.

Die Wiederholung bei 120 bis 480 ergab kleinere Gewinne als §5 (andere Engine, Aufgabe aus); die Werte sind nicht direkt
vergleichbar. Am Arbeitspunkt 2600 → 5200 verliert die doppelte Suche im Selbstspiel. Warum, ist offen; die vergleichende
Diagnose an der Suchwurzel ([`k3-wurzeldiagnose-vorabfestlegung.md`](k3-wurzeldiagnose-vorabfestlegung.md)) fand keine
Häufung einzelner, von Fuego klar schlechter bewerteter Züge. Auf `913d504b` (Nachtrag vom 06.12.2026) besteht der Rückstand in gleicher Größe; die gepaarte Veränderung
gegenüber `98aa1ad` beträgt −0,07 Punkte je Partie [−0,24; +0,09], auf denselben 1230 Stellungen.
