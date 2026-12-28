# Rohdatensicherung: Passregel-Vergleich, Probe 1 (ungültig)

Heruntergeladen von Claude am 28.12.2026 auf Hazeberrys Auftrag über die GitHub-API, ohne zusätzlichen Actions-Workflow. Danach wurden nur Dateiintegrität, Vollständigkeit und Konsistenz gespeicherter Angaben geprüft.

Quelle: [Actions-Lauf 42302924212](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/42302924212), Commit `df557efabebfe0012248f59588a4b803dad9e185`, Artefakt **bericht** (ID 13543729865).

`bericht.zip` ist unverändert, 14163 Bytes groß, SHA-256 `624ce3dc474a0f119146bb2eb15719889450ac075a5d3d5f20f581532e6ad1f1`. Größe und SHA-256 stimmen mit GitHubs Artefaktmetadaten überein. Die ZIP-Integritätsprüfung besteht, enthalten sind 7 Dateien.

**Der Lauf ist ungültig, sein Befund lautet „KEIN URTEIL“.** Die Sicherung macht ihn nicht gültig. Er ist keine Grundlage für eine Wirkungsaussage (`docs/passregel-vergleich.md` §13).

Elf Einheiten und elf Ergebniszeilen geprüft. Die eindeutigen Schlüssel beider Listen stimmen vollständig überein.

Der Lauf hat noch drei weitere Artefakte: `stufe-a`, `ergebnisse-teil-1` und `nachspiel`. Sie wurden ebenfalls geladen und mit ihren Digests verglichen. Alle ihre Dateien liegen bytegleich in `bericht.zip`, deshalb sind sie nicht einzeln abgelegt.

Das Actions-Artefakt läuft am 04.02.2027 um 23:12 MEZ ab, die Kopie hier nicht. `manifest.json` nennt Größe und SHA-256 jeder Datei im ZIP sowie Quelle und Prüfungen. `SHA256SUMS` gilt relativ zu diesem Verzeichnis.

```sh
sha256sum -c SHA256SUMS
unzip -t bericht.zip
unzip bericht.zip -d entpackt
```

Keine Partien, Fortsetzungen oder Auswertungen wurden neu gerechnet. Ergebnisse, Gültigkeitsregeln und Spielparameter bleiben unverändert. Nachtrag: `docs/passregel-vergleich.md` §18.
