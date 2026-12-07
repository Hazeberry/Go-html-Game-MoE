<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählung: Diagnose der ungleichen Doppelläufe in der KataGo-Messung (Vorabfestlegung)

**Stand: 07.12.2026, vor jedem Lauf. Status: Entwurf, Werkzeug und Workflow mit diesem PR, nicht gelaufen.**
Hazeberry hat am 07.12.2026 das Go für den Weg „erst Diagnose, dann entscheiden“ gegeben. Dieses Doc enthält Vorgaben;
Hazeberry liest es vor dem Merge. Der Merge ist kein Go für den Lauf. Punkte mit **Vorschlag** sind vor dem Merge zu
entscheiden (§8). Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Lauf 3 der KataGo-Messung (Actions-Lauf 47793883745, `docs/zaehlung-katago-vorabfestlegung.md`) ist **KEIN URTEIL**: Bei
Stufe B, Stellung 4 (41|312), Seed 2 spielten die beiden Durchläufe verschiedene Zugfolgen (§6 Nr. 3). Beide begannen mit
`F1 E1 G1 E2 B18 C19 A19 C18 A18 B19`; Durchlauf 1 spielte danach `L19 D1 PASS PASS`, Durchlauf 2 `PASS PASS`. Die Tot-Listen
am Anfang waren gleich (18 Steine). Alle anderen Doppelläufe (14 in Stufe A, sieben der acht Seed-Paare in Stufe B) waren
gleich.

Die beiden Durchläufe liefen in **getrennten Jobs** auf verschiedenen Runnern (`GitHub Actions 1000010617` und
`1000010628`); das CPU-Modell wurde nicht protokolliert. In Stufe A liefen beide Durchläufe nacheinander im selben Job und
waren bitgleich. Bei der Funktionsprüfung mit einem Testnetz waren zwei Prozesse mit einem Such- und einem Eigen-Thread auf
derselben Maschine bitgleich.

**Hypothese (nicht geprüft):** KataGo rechnet auf verschiedenen CPU-Varianten in der letzten Stelle anders (etwa weil die
C-Bibliothek je nach CPU verschiedene Rechenwege wählt), und die knappe Wahl zwischen L19 und Pass kippt.

## 2. Frage und Abgrenzung

- **F1:** Spielen zwei Durchläufe **nacheinander im selben Job** (dieselbe Maschine) dieselbe Zugfolge?
- **F2:** Hängt die Zugfolge von der Maschinenvariante (CPU-Modell, FMA/AVX2/AVX-512, glibc) ab?
- **F3:** Tritt eine der beiden Zugfolgen aus Lauf 3 wieder auf?

Nicht Gegenstand: welche Zugfolge „richtig“ ist, eine Änderung am Verfahren der KataGo-Messung, ein neuer Messlauf, eine
Folge für die App. Die Diagnose gilt nur für diesen Fall, dieses Netz und den Pool der Actions-Runner zum Zeitpunkt des
Laufs.

## 3. Ablauf

24 gleichartige Jobs (Vorschlag §8 Nr. 1). Jeder Job: KataGo, Netz und Lizenz wie im Messlauf (`einrichten.sh`, dieselben
Prüfsummen), dann `diagnose.js maschine` (CPU-Modell, FMA/AVX2/AVX-512, Kerne, glibc, Runner, Kernel, Node), dann Stufe B
für Stellung 4, Seed 2 **zweimal nacheinander** (frische Prozesse, `numSearchThreads = 1`, `numEigenThreadsPerModel = 1`,
dieselbe `katago.cfg` wie im Messlauf), Frist 50 Minuten je Durchlauf. Ein Berichtsjob ordnet die 24 Ergebnisse mechanisch
ein (§5).

## 4. Gültigkeit

Nur zwei Zustände. KEIN URTEIL mit Grund, wenn:
1. nicht genau 24 Jobs mit je einem Verzeichnis vorliegen;
2. bei einem Job die Maschine nicht protokolliert ist oder einer der beiden Durchläufe fehlt;
3. ein Durchlauf einen technischen Ausfall hat oder die Zuggrenze erreicht;
4. ein Durchlauf nicht Stellung 4 (41|312), Seed 2 (`zaehlung-katago-29300018`) und die richtige Durchlaufnummer trägt.

## 5. Einordnung (mechanisch)

Maschinenvariante = CPU-Modell, FMA, AVX2, AVX-512 und glibc-Version. Je Job: Zugfolge von Durchlauf 1 und 2.

- **Befund A:** Mindestens ein Job mit **ungleichen** Durchläufen. Der Unterschied ist nicht an die Maschine gebunden.
- Sonst (alle Jobs innerhalb gleich):
  - **B1:** Mindestens zwei Maschinenvarianten und mindestens zwei Zugfolgen insgesamt, und jede Variante spielte genau
    eine: Das Ergebnis hängt von der Maschinenvariante ab.
  - **B2:** Mindestens zwei Zugfolgen insgesamt, aber mindestens eine Variante spielte mehr als eine: Die Variante allein
    erklärt es nicht.
  - **B3a:** Genau eine Zugfolge, nur eine Variante: Der Unterschied aus Lauf 3 ließ sich nicht reproduzieren, die
    Maschinenhypothese ist nicht prüfbar.
  - **B3b:** Genau eine Zugfolge, mehrere Varianten: nicht reproduziert; das CPU-Modell wirkte in diesem Fall nicht.

Der Bericht nennt je Zugfolge, ob sie einer der beiden aus Lauf 3 gleicht („Lauf 3, Durchlauf 1“ oder „2“).

## 6. Lesart

- Ein Befund gilt für diesen Fall und den Runner-Pool zum Zeitpunkt des Laufs; 24 Jobs belegen keine Eigenschaft von
  KataGo allgemein. Bei B3a und B3b bleibt die Ursache aus Lauf 3 **unbekannt**; auch ein seltenes Ereignis wäre möglich.
- B1 stützt die Hypothese, beweist aber nicht, dass die CPU die Ursache ist (andere Merkmale der Variante sind
  mitgemessen).
- Folgen für das Verfahren der KataGo-Messung (Nachtrag, neuer Lauf) braucht eigene Vorgaben und Hazeberrys Entscheidung.
  Mögliche Folge: beide Durchläufe eines Seeds nacheinander im selben Job, mit Maschinenprotokoll in jedem Job, und die
  Maschinenabhängigkeit als Grenze im Doc.

## 7. Grenzen

Ein Fall, ein Seed, ein Netz, eine Suchstärke. Der Pool der Runner kann zufällig nur eine Variante liefern (dann B3a). Die
Maschinenvariante ist nur in den protokollierten Merkmalen unterschieden.

## 8. Vor dem Merge zu entscheiden

1. **Jobzahl (Vorschlag: 24).** Mehr Jobs erhöhen die Chance, mehrere Maschinenvarianten zu sehen; ein Job dauert etwa 15 bis
   45 Minuten (zwei Durchläufe).
2. **Umfang (Vorschlag: nur Stellung 4, Seed 2).** Alternative: auch die anderen Seeds der Stellung 4 oder alle acht
   Seed-Paare; das vervielfacht die Jobs.
3. **Frist (Vorschlag: 50 Minuten je Durchlauf, Jobgrenze 120 Minuten).** Im Messlauf brauchte ein Durchlauf höchstens rund
   21 Minuten.

## 9. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Es erteilt kein Go für den Lauf
(Auftrag `diagnose` im Workflow „Zählung – KataGo“), für eine Änderung am Verfahren oder für Spielkorrekturen.
