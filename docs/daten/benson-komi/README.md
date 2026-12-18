# Weiß gibt trotz Führung durch Komi auf

Auf den Ständen `7e71b77` und `b106a52` spielt Weiß auf „Schwer“ nach den Halbzügen 2137 und 2139 Pass und gibt nach Halbzug 2141 auf. Schwarz hat vor jeder Entscheidung einen Stein gesetzt. Der Benson-Filter verwirft jeweils alle sechs, fünf bzw. vier legalen Kandidaten.

| Komi | Flächenvorschau an allen drei Prüfpunkten | Erwartete Entscheidungen | Beobachtet |
| ---: | --- | --- | --- |
| 0 | Schwarz +5 | Pass, Pass, Aufgabe | Pass, Pass, Aufgabe |
| 7,5 | Weiß +2,5 | Pass, Pass, Pass | Pass, Pass, Aufgabe |

Beide Varianten verwenden dieselbe konstruierte Zugfolge und getrennte Engine-Instanzen. Der Test prüft die Legalität mit dem Regelgenerator der Engine und vergleicht beide Ausgaben der Flächenvorschau. Die Häufigkeit in gewöhnlichen Partien ist offen.

## Reproduktion

Vom Repository-Stamm mit Node.js (geprüft mit v24.22.3) ausführen.

```sh
node docs/daten/benson-komi/komi-regression.cjs index.html
```

Auf den genannten Ständen besteht die Kontrolle ohne Komi. Bei 7,5 Komi schlägt die letzte Assertion wegen der Aufgabe fehl. Nach einer Korrektur sollten beide Fälle bestehen.
