# Rohdatensicherung: Passregel-Vergleich, Stufe A

Heruntergeladen von Claude am 28.12.2026 auf Hazeberrys Auftrag über die GitHub-API, ohne zusätzlichen Actions-Workflow. Danach wurden nur Dateiintegrität, Vollständigkeit und Konsistenz gespeicherter Angaben geprüft.

Quelle: [Actions-Lauf 42302248358](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/42302248358), Commit `df557efabebfe0012248f59588a4b803dad9e185`, Artefakt **stufe-a** (ID 13544627733).

`stufe-a.zip` ist unverändert, 289130 Bytes groß, SHA-256 `dac04d6d760c46674d65740940e523344a94703ac00ae4ebc9472285053ae749`. Größe und SHA-256 stimmen mit GitHubs Artefaktmetadaten überein. Die ZIP-Integritätsprüfung besteht, enthalten sind 3 Dateien.

Gespeicherte Gültigkeit und 563 Einheiten mit 563 eindeutigen Schlüsseln geprüft. Die gespeicherten Auslösungen, 561 in Fläche und 520 in Territory, stimmen in `stufe-a.json` und `einheiten.jsonl` überein.

Alle drei Dateien liegen bytegleich schon im gesicherten ZIP der [Stufe C](../stufe-c-42331033107/README.md). Neu ist hier nur das Artefakt des Laufs selbst mit seinem Digest.

Das Actions-Artefakt läuft am 04.02.2027 um 23:07 MEZ ab, die Kopie hier nicht. `manifest.json` nennt Größe und SHA-256 jeder Datei im ZIP sowie Quelle und Prüfungen. `SHA256SUMS` gilt relativ zu diesem Verzeichnis.

```sh
sha256sum -c SHA256SUMS
unzip -t stufe-a.zip
unzip stufe-a.zip -d entpackt
```

Keine Partien, Fortsetzungen oder Auswertungen wurden neu gerechnet. Ergebnisse, Gültigkeitsregeln und Spielparameter bleiben unverändert. Nachtrag: `docs/passregel-vergleich.md` §18.
