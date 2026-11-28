# Endspiel-Hypothese bei B, Stufe 1: Zerlegung des Endstands, 28.11.2026

Frage (`docs/endspiel-b-vorabfestlegung.md`): In welchem Abschnitt der K3-Partien verschiebt sich der Endstand zu
Ungunsten von B (5200 Simulationen) gegenüber A (2600)? Workflow `endspiel-zerlegung.yml`,
[Lauf 46169983985](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/46169983985) auf `main`
(`477ecf77e7f25846c17002c0ae9ecac9b5b9d294`, Merge von #397), gestartet nach Hazeberrys Go am 28.11.2026 um 17:20 UTC,
Dauer 16 Sekunden. Es wurde keine Partie gespielt.

**Ergebnis (gültig, Ausgang 0):** Für den primären Abschnitt ab Zug 301 ist ein Punktverlust von B gegenüber A **nicht
nachgewiesen**: Mittel +0,06 Punkte, 95 % [−0,53; +0,66], Vorzeichentest p = 0,87 (300 zu Ungunsten, 295 zu Gunsten, 631
ohne Veränderung, n = 1226). Beschreibend liegt die Verschiebung vor Zug 300: Lage nach Zug 100 −2,08 [−3,83; −0,33],
Endstand −2,51 [−4,49; −0,53]; die Summe stimmt mit K3 überein (B 577 : 653). Alles außer dem Abschnitt ab Zug 301 ist
beschreibend und begründet kein Urteil (keine Mehrfachtests).

| Datei | Inhalt |
|---|---|
| `bericht.md` | der Bericht des Werkzeugs im Wortlaut |

**Eingaben:** die archivierten Einzelwerte `k3-partien.csv`
([`../skalierung-heute/stufe-2-20261126/`](../skalierung-heute/stufe-2-20261126/)) und `k3-diagnose-partien.csv`
([`../skalierung-heute/aufbaupruefung-20261127/`](../skalierung-heute/aufbaupruefung-20261127/)). Der Workflow hat vor
der Rechnung die `SHA256SUMS` beider Ordner geprüft (alle Dateien OK).

**Herkunft von `bericht.md`:** die Datei `endspiel-zerlegung.md` aus dem Artefakt `endspiel-zerlegung` des Laufs
(ID 15273377516, 2235 Bytes), byteweise kopiert. Das Artefakt ist nicht aus der Sitzung heraus ladbar; Hazeberry hat es
heruntergeladen und hochgeladen. Das Archiv hat dieselbe SHA-256 wie die im Job-Log (Job 141055982660) gemeldete,
`b3b1150e0d1fe379933bf5da9fabbcdec5b1e1fbd2546bfddd89bedf48adbf56` (1284 Bytes), ist also das Artefakt des Laufs.
Eine erste Abschrift aus dem Job-Log, die vor diesem Abgleich im PR stand, wich nur in einer abschließenden Leerzeile
ab; sie ist ersetzt. GitHub löscht das Artefakt bei diesem Workflow nach 30 Tagen. Der Lauf ist wiederholbar: Die
Rechnung ist deterministisch, und `endspiel-zerlegung.yml` auf einem Stand mit unverändertem
`auswertung/endspiel-zerlegung.js` und unveränderten Datenordnern liefert denselben Bericht.

**Nachrechnen** (in Actions): `endspiel-zerlegung.yml` auf `main`; der Stand des Laufs war
`477ecf77e7f25846c17002c0ae9ecac9b5b9d294`.
