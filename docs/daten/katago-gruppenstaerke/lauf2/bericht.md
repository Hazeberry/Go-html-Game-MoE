# Stufe G · Schwache eigene Ketten nach einer Antwort

Quelle: Stufe E, Lauf 49767529483, Commit `0f7de7b28cfe66cf20ef8ad2548fa37e31866ca4`. Prüfsummen in ergebnis.json.

**Gültig.**

Schwach heißt höchstens 2 Freiheiten in S. Freiheiten nach der Antwort gekappt bei 4, geschlagen = 0. D = Summe für K minus Summe für B. Test auf Partieebene; Partien mit P = 0 außerhalb des Tests. Freiheiten sind ein grobes Maß für Stärke; gemessen nach einer Antwort.

## GNU Go

Fälle 114, davon mit schwacher Kette 114, ohne 0.

**Primär:** Partien 43; P > 0: 6, P < 0: 7, P = 0 (außerhalb des Tests): 30. Exakter Vorzeichentest p = 1,0000; Anteil P > 0 unter P ≠ 0: 0,462 [0,192; 0,749]. **Lesart: kein nachgewiesener Unterschied.**

Mit Ersatz durch die Wiederholungen: P > 0 6, P < 0 7, p = 1,0000, Lesart: kein nachgewiesener Unterschied.

| Beschreibend | Wert |
|---|---|
| D > 0 / = 0 / < 0 (Fälle) | 10 / 94 / 10 |
| Mittel D [Blockband] · Median | -0,044 [-0,144; 0,058] · 0,000 |
| D₁ vor der Antwort > 0 / = 0 / < 0 | 0 / 109 / 5 |
| Geschlagene Steine schwacher Ketten B2 / K2 | 6 / 6 |
| Fälle mit Atari einer schwachen Kette B2 / K2 | 87 / 88 |
| Zug grenzt an schwache Kette B / K | 7 / 0 |
| Schwelle 3: P > 0 / P < 0 / p | 10 / 11 / 1,0000 |
| Spearman D gegen P₁ | -0,166 |
| KataGo-Besitz K − B, Steine schwacher Ketten (zirkulär) | 0,0871 [0,0217; 0,1782] |
| KataGo-Besitz K − B, Steine übriger Ketten (zirkulär) | 0,0446 [0,0231; 0,0649] |
| KataGo-Besitz K − B, leere eigene Felder (zirkulär) | 0,0115 [0,0038; 0,0195] |
| KataGo-Besitz K − B, schwach minus übrig (zirkulär) | 0,0425 [-0,0201; 0,1232] |
| KI Schwarz: P > 0 / P < 0 / p | 3 / 5 / 0,7266 |
| KI Weiß: P > 0 / P < 0 / p | 3 / 2 / 1,0000 |

## Fuego

Fälle 121, davon mit schwacher Kette 121, ohne 0.

**Primär:** Partien 44; P > 0: 9, P < 0: 14, P = 0 (außerhalb des Tests): 21. Exakter Vorzeichentest p = 0,4049; Anteil P > 0 unter P ≠ 0: 0,391 [0,197; 0,615]. **Lesart: kein nachgewiesener Unterschied.**

Mit Ersatz durch die Wiederholungen: P > 0 9, P < 0 14, p = 0,4049, Lesart: kein nachgewiesener Unterschied.

| Beschreibend | Wert |
|---|---|
| D > 0 / = 0 / < 0 (Fälle) | 15 / 89 / 17 |
| Mittel D [Blockband] · Median | -0,041 [-0,220; 0,143] · 0 |
| D₁ vor der Antwort > 0 / = 0 / < 0 | 4 / 106 / 11 |
| Geschlagene Steine schwacher Ketten B2 / K2 | 3 / 4 |
| Fälle mit Atari einer schwachen Kette B2 / K2 | 102 / 101 |
| Zug grenzt an schwache Kette B / K | 11 / 4 |
| Schwelle 3: P > 0 / P < 0 / p | 14 / 17 / 0,7201 |
| Spearman D gegen P₁ | -0,031 |
| KataGo-Besitz K − B, Steine schwacher Ketten (zirkulär) | 0,0355 [0,0066; 0,0655] |
| KataGo-Besitz K − B, Steine übriger Ketten (zirkulär) | 0,0574 [0,0412; 0,0754] |
| KataGo-Besitz K − B, leere eigene Felder (zirkulär) | 0,0286 [0,0103; 0,0485] |
| KataGo-Besitz K − B, schwach minus übrig (zirkulär) | -0,0220 [-0,0467; 0,0041] |
| KI Schwarz: P > 0 / P < 0 / p | 1 / 8 / 0,0391 |
| KI Weiß: P > 0 / P < 0 / p | 8 / 6 / 0,7905 |

Die Hypothese stammt aus denselben Entscheidungen (gezielte Nachprüfung, keine unabhängige Bestätigung). Keine Aussage über `gebietZug` oder Spielstärke (docs/katago-gruppenstaerke-vorabfestlegung.md §8).
