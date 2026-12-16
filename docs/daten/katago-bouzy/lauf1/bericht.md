# Stufe E · Bouzy nach einer Antwort

Modus zeitprobe, Lauf 49760821600, Versuch 1, Commit `e86ca5a98db4e46bc980e01fa67dc34e79a5d768`.

**Gültig.**

## Zeit und Umfang

Für den Hauptlauf sind 940 Anfragen und 112 Kontrollanfragen vorgesehen. Kontrollblöcke 181, 155, 98.

### Laufzeiten in Sekunden

| Block und Durchgang | Fälle | Einrichtung¹ | Eingaben¹ | Karten | B₁ | K₁ | B₂ | K₂ |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 76-h | 15 | 7,00 | 0,32 | 0,28 | 106,11 | 102,13 | 103,65 | 104,79 |
| 76-w | 15 | – | – | 0,28 | 103,42 | 103,16 | 103,53 | 103,39 |

¹ Einrichtung von KataGo und Eingabeprüfung je Job einmal. Die vier Anfragezeiten enthalten die Prozessstarts. h bezeichnet den ersten Durchgang, w die Wiederholung.

Block 76 einschließlich Wiederholung, 120 Anfragen. Grobe Hochrechnung 3,16 Jobstunden für die Analysejobs. Dafür wird die mittlere Zeit je Durchgang des größten Blocks auf alle Durchgänge übertragen, die Einrichtung und Eingabeprüfung auf 24 Jobs. Checkout, Berichtsjob und Wartezeiten sind ausgenommen. Die Probe liefert keine inhaltliche Richtung.
