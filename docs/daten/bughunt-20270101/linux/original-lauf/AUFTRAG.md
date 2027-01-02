# Wiederholung im Linux-Container

Prüfe Hazeberry/Go-html-Game-MoE auf Commit 8788e52e2c27a21e01af94ea9b53ca2f5192d678. Das Paket enthält den Originalplan und die unveränderten Skripte vom 01.01.2027, ohne alte Ausgaben oder persönliche Pfade. Lies sie vor der Ausführung. Nur kurze lokale Funktionstests, keine Messläufe, Actions oder Änderungen im Checkout.

Entpacke in ein neues Verzeichnis außerhalb des Repos. Jeder Durchlauf braucht ein frisches Verzeichnis, da alle.sh die Ausgaben überschreibt. Setze REPO auf den absoluten Checkout-Pfad und NODE_PATH auf das Verzeichnis node_modules mit Playwright. Chromium muss verfügbar sein. Prüfe den Commit und den sauberen Arbeitsbaum zuerst.

```bash
git -C "$REPO" rev-parse HEAD
git -C "$REPO" status --short
node --version
node -p "require('playwright/package.json').version"
bash skripte/alle.sh "$REPO"
node skripte/faelle.js G09b "$REPO" > belege/G09b.jsonl 2> belege/G09b.stderr.txt
rc=$?
echo "G09b exit=$rc" >> belege/befehle.txt
git -C "$REPO" status --short
```

Werte jeden Exit-Code und die JSONL-Summen einzeln aus. Das Sammelskript endet nach G09 und sein Exit-Code sagt nichts über die Einzelfälle aus. Exit 1 kann eine fachliche Abweichung anzeigen, Exit 2 einen Abbruch. Prüfe die Rohdaten.

- G01 bis G07 wie im Plan ausführen. G07 prüft gespeicherte Einstellungen. Bei G06 dokumentieren, ob der Reset tatsächlich bei laufender Suche erfolgte.
- G08 direkt im Dashboard prüfen. Die Zusatzprüfung zu gespeicherten Werten und den sechs Stufenkombinationen getrennt ausweisen. Die Zeile Mittel bezeichnet das Mittelspiel.
- G09 prüft den Hinweis nach dem Laden alter Einstellungen und nach einem Zug. G09b prüft den separaten Ablauf mit Neues Spiel vor dem ersten Zug. Die MCTS-Ausgabe ist dafür kein Beleg.
- Melde neun Hauptfälle und G09b getrennt mit Umgebung, Befehlen, Exit-Codes, JSONL und stderr. Anonymisiere persönliche Pfade vor Weitergabe. Führe fehlende Fälle als offen. T-1 muss für diesen Auftrag nicht wiederholt werden.
