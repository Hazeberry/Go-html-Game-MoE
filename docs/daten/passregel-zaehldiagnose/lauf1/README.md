# Rohdatensicherung: Zähldiagnose, Lauf 1

Heruntergeladen von Claude am 28.12.2026 auf Hazeberrys Auftrag über die GitHub-API, ohne zusätzlichen Actions-Workflow. Danach wurden nur Dateiintegrität, Vollständigkeit und Konsistenz gespeicherter Angaben geprüft.

Quelle: [Actions-Lauf 42317041690](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/42317041690), Commit `358ca0951480d9b46e0b7e3f4e4b93b86487bdd9`, Artefakt **zaehldiagnose** (ID 13551695622).

`zaehldiagnose.zip` ist unverändert, 12279 Bytes groß, SHA-256 `6dbbccd8910be87ba6f343c9b10358434fbb7e68d96c801965c66d17dee6d566`. Größe und SHA-256 stimmen mit GitHubs Artefaktmetadaten überein. Die ZIP-Integritätsprüfung besteht, enthalten sind 5 Dateien.

Gespeicherte Gültigkeit und das Ergebnis „Abweichung reproduziert“ geprüft, dazu 360 protokollierte Befehle und die gespeicherte Angabe, dass Lauf 2 mit Lauf 1 übereinstimmt.

`zaehldiagnose.md` neben dieser Datei stammt aus dem Job-Log. Ohne den Kommentar am Anfang ist es bytegleich mit dem Bericht im ZIP. Der Kommentar nennt die Rohdaten noch „nicht gesichert“, das war der Stand vom 07.11.2026.

Das Actions-Artefakt läuft am 05.02.2027 um 01:14 MEZ ab, die Kopie hier nicht. `manifest.json` nennt Größe und SHA-256 jeder Datei im ZIP sowie Quelle und Prüfungen. `SHA256SUMS` gilt relativ zu diesem Verzeichnis.

```sh
sha256sum -c SHA256SUMS
unzip -t zaehldiagnose.zip
unzip zaehldiagnose.zip -d entpackt
```

Keine Partien, Fortsetzungen oder Auswertungen wurden neu gerechnet. Ergebnisse, Gültigkeitsregeln und Spielparameter bleiben unverändert. Nachtrag: `docs/passregel-zaehldiagnose.md` §9.
