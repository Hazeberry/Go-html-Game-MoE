# Todeserkennung: Zugrecht-Sensitivität der Statusurteile

Vorabfestlegung: `docs/zugrecht-sensitivitaet-vorabfestlegung.md`. Gemessen wird die **Empfindlichkeit gegenüber den verglichenen Aufbauverfahren** (Befehlsfolgen); ob die Zugfarbe oder die Setzreihenfolge selbst die Ursache ist, bleibt offen. Keine Rauschgrenze, kein Test.
Commit `8f8174a7e1d650d3b0984041d45a95dbcef52768`. 81 Ketten in 18 Stellungen; Ausfallschwelle je Programm und Variante: ab 5 Stellungen ohne belegtes Urteil.

## Gültigkeit je Teil

| Teil | Zustand | Grund |
| --- | --- | --- |
| Eingaben und Bretter | gültig |  |
| Urteile Fuego | gültig |  |
| Urteile KataGo | gültig |  |

Alle Teile gültig.

### Eingaben

| Eingabe | SHA-256 (ist) | gleich dem festgelegten |
| --- | --- | --- |
| Stufe-C-Rohdaten (bericht.zip) | `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08` | ja |
| Ergebnis der Untersuchung der Todeserkennung (ergebnis.json, 81 Ketten) | `6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012` | ja |
| Rohdaten der Untersuchung (Referenz A) | `c4c9484b59269b65d8dff37f40887491e7096d904a38a2afd9f7489b40012c94` | ja |

## Urteile

| Programm | Variante | belegt | fehlend | Zustand |
| --- | --- | --- | --- | --- |
| Fuego | Z-KI | 18 von 18 | 0 | gültig |
| Fuego | Z-Gegner | 18 von 18 | 0 | gültig |
| Fuego | S-KI | 18 von 18 | 0 | gültig |
| Fuego | Z-KI-2 | 18 von 18 | 0 | gültig |
| Fuego | A (Archiv) | 18 von 18 | 0 | gültig |
| KataGo | Z-KI | 18 von 18 | 0 | gültig |
| KataGo | Z-Gegner | 18 von 18 | 0 | gültig |
| KataGo | S-KI | 18 von 18 | 0 | gültig |
| KataGo | Z-KI-2 | 18 von 18 | 0 | gültig |
| KataGo | A (Archiv) | 18 von 18 | 0 | gültig |


### Protokoll je Variante und Stellung (letzter gesetzter Stein, angehängter Pass, Zugfarbe mit Beleg, Seed, Runner)

| Programm | Stellung | Variante | letzter Stein | Pass | Zugfarbe soll / ist (Beleg) | Seed | Runner |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Fuego | 0 | Z-KI | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400000 | GitHub Actions 1000011142 |
| Fuego | 0 | Z-Gegner | Schwarz T1 | nein | Weiß / Weiß (Aufbau) | 29400000 | GitHub Actions 1000011142 |
| Fuego | 0 | S-KI | Weiß S1 | nein | Schwarz / Schwarz (Aufbau) | 29400000 | GitHub Actions 1000011142 |
| Fuego | 0 | Z-KI-2 | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29401000 | GitHub Actions 1000011142 |
| Fuego | 1 | Z-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400001 | GitHub Actions 1000011131 |
| Fuego | 1 | Z-Gegner | Weiß T1 | nein | Schwarz / Schwarz (Aufbau) | 29400001 | GitHub Actions 1000011131 |
| Fuego | 1 | S-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400001 | GitHub Actions 1000011131 |
| Fuego | 1 | Z-KI-2 | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29401001 | GitHub Actions 1000011131 |
| Fuego | 2 | Z-KI | Weiß Q1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400002 | GitHub Actions 1000011115 |
| Fuego | 2 | Z-Gegner | Weiß Q1 | nein | Schwarz / Schwarz (Aufbau) | 29400002 | GitHub Actions 1000011115 |
| Fuego | 2 | S-KI | Weiß Q1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400002 | GitHub Actions 1000011115 |
| Fuego | 2 | Z-KI-2 | Weiß Q1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29401002 | GitHub Actions 1000011115 |
| Fuego | 3 | Z-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400003 | GitHub Actions 1000011117 |
| Fuego | 3 | Z-Gegner | Weiß T1 | nein | Schwarz / Schwarz (Aufbau) | 29400003 | GitHub Actions 1000011117 |
| Fuego | 3 | S-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400003 | GitHub Actions 1000011117 |
| Fuego | 3 | Z-KI-2 | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29401003 | GitHub Actions 1000011117 |
| Fuego | 4 | Z-KI | Schwarz O1 | nein | Weiß / Weiß (Aufbau) | 29400004 | GitHub Actions 1000011121 |
| Fuego | 4 | Z-Gegner | Schwarz O1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400004 | GitHub Actions 1000011121 |
| Fuego | 4 | S-KI | Weiß K1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400004 | GitHub Actions 1000011121 |
| Fuego | 4 | Z-KI-2 | Schwarz O1 | nein | Weiß / Weiß (Aufbau) | 29401004 | GitHub Actions 1000011121 |
| Fuego | 5 | Z-KI | Weiß S1 | nein | Schwarz / Schwarz (Aufbau) | 29400005 | GitHub Actions 1000011135 |
| Fuego | 5 | Z-Gegner | Weiß S1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400005 | GitHub Actions 1000011135 |
| Fuego | 5 | S-KI | Weiß S1 | nein | Schwarz / Schwarz (Aufbau) | 29400005 | GitHub Actions 1000011135 |
| Fuego | 5 | Z-KI-2 | Weiß S1 | nein | Schwarz / Schwarz (Aufbau) | 29401005 | GitHub Actions 1000011135 |
| Fuego | 6 | Z-KI | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400006 | GitHub Actions 1000011120 |
| Fuego | 6 | Z-Gegner | Schwarz T1 | nein | Weiß / Weiß (Aufbau) | 29400006 | GitHub Actions 1000011120 |
| Fuego | 6 | S-KI | Weiß J1 | nein | Schwarz / Schwarz (Aufbau) | 29400006 | GitHub Actions 1000011120 |
| Fuego | 6 | Z-KI-2 | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29401006 | GitHub Actions 1000011120 |
| Fuego | 7 | Z-KI | Schwarz Q1 | nein | Weiß / Weiß (Aufbau) | 29400007 | GitHub Actions 1000011134 |
| Fuego | 7 | Z-Gegner | Schwarz Q1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400007 | GitHub Actions 1000011134 |
| Fuego | 7 | S-KI | Weiß P1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400007 | GitHub Actions 1000011134 |
| Fuego | 7 | Z-KI-2 | Schwarz Q1 | nein | Weiß / Weiß (Aufbau) | 29401007 | GitHub Actions 1000011134 |
| Fuego | 8 | Z-KI | Weiß S1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400008 | GitHub Actions 1000011137 |
| Fuego | 8 | Z-Gegner | Weiß S1 | nein | Schwarz / Schwarz (Aufbau) | 29400008 | GitHub Actions 1000011137 |
| Fuego | 8 | S-KI | Weiß S1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400008 | GitHub Actions 1000011137 |
| Fuego | 8 | Z-KI-2 | Weiß S1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29401008 | GitHub Actions 1000011137 |
| Fuego | 9 | Z-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400009 | GitHub Actions 1000011138 |
| Fuego | 9 | Z-Gegner | Weiß T1 | nein | Schwarz / Schwarz (Aufbau) | 29400009 | GitHub Actions 1000011138 |
| Fuego | 9 | S-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400009 | GitHub Actions 1000011138 |
| Fuego | 9 | Z-KI-2 | Weiß T1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29401009 | GitHub Actions 1000011138 |
| Fuego | 10 | Z-KI | Weiß R1 | nein | Schwarz / Schwarz (Aufbau) | 29400010 | GitHub Actions 1000011118 |
| Fuego | 10 | Z-Gegner | Weiß R1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400010 | GitHub Actions 1000011118 |
| Fuego | 10 | S-KI | Weiß R1 | nein | Schwarz / Schwarz (Aufbau) | 29400010 | GitHub Actions 1000011118 |
| Fuego | 10 | Z-KI-2 | Weiß R1 | nein | Schwarz / Schwarz (Aufbau) | 29401010 | GitHub Actions 1000011118 |
| Fuego | 11 | Z-KI | Schwarz S1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400011 | GitHub Actions 1000011133 |
| Fuego | 11 | Z-Gegner | Schwarz S1 | nein | Weiß / Weiß (Aufbau) | 29400011 | GitHub Actions 1000011133 |
| Fuego | 11 | S-KI | Weiß Q1 | nein | Schwarz / Schwarz (Aufbau) | 29400011 | GitHub Actions 1000011133 |
| Fuego | 11 | Z-KI-2 | Schwarz S1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29401011 | GitHub Actions 1000011133 |
| Fuego | 12 | Z-KI | Weiß M1 | nein | Schwarz / Schwarz (Aufbau) | 29400012 | GitHub Actions 1000011132 |
| Fuego | 12 | Z-Gegner | Weiß M1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400012 | GitHub Actions 1000011132 |
| Fuego | 12 | S-KI | Weiß M1 | nein | Schwarz / Schwarz (Aufbau) | 29400012 | GitHub Actions 1000011132 |
| Fuego | 12 | Z-KI-2 | Weiß M1 | nein | Schwarz / Schwarz (Aufbau) | 29401012 | GitHub Actions 1000011132 |
| Fuego | 13 | Z-KI | Weiß R1 | nein | Schwarz / Schwarz (Aufbau) | 29400013 | GitHub Actions 1000011140 |
| Fuego | 13 | Z-Gegner | Weiß R1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400013 | GitHub Actions 1000011140 |
| Fuego | 13 | S-KI | Weiß R1 | nein | Schwarz / Schwarz (Aufbau) | 29400013 | GitHub Actions 1000011140 |
| Fuego | 13 | Z-KI-2 | Weiß R1 | nein | Schwarz / Schwarz (Aufbau) | 29401013 | GitHub Actions 1000011140 |
| Fuego | 14 | Z-KI | Schwarz S1 | nein | Weiß / Weiß (Aufbau) | 29400014 | GitHub Actions 1000011122 |
| Fuego | 14 | Z-Gegner | Schwarz S1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400014 | GitHub Actions 1000011122 |
| Fuego | 14 | S-KI | Weiß R1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400014 | GitHub Actions 1000011122 |
| Fuego | 14 | Z-KI-2 | Schwarz S1 | nein | Weiß / Weiß (Aufbau) | 29401014 | GitHub Actions 1000011122 |
| Fuego | 15 | Z-KI | Schwarz T1 | nein | Weiß / Weiß (Aufbau) | 29400015 | GitHub Actions 1000011130 |
| Fuego | 15 | Z-Gegner | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400015 | GitHub Actions 1000011130 |
| Fuego | 15 | S-KI | Weiß S1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400015 | GitHub Actions 1000011130 |
| Fuego | 15 | Z-KI-2 | Schwarz T1 | nein | Weiß / Weiß (Aufbau) | 29401015 | GitHub Actions 1000011130 |
| Fuego | 16 | Z-KI | Schwarz O1 | nein | Weiß / Weiß (Aufbau) | 29400016 | GitHub Actions 1000011139 |
| Fuego | 16 | Z-Gegner | Schwarz O1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400016 | GitHub Actions 1000011139 |
| Fuego | 16 | S-KI | Weiß N1 | ja (Schwarz) | Weiß / Weiß (Aufbau) | 29400016 | GitHub Actions 1000011139 |
| Fuego | 16 | Z-KI-2 | Schwarz O1 | nein | Weiß / Weiß (Aufbau) | 29401016 | GitHub Actions 1000011139 |
| Fuego | 17 | Z-KI | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29400017 | GitHub Actions 1000011141 |
| Fuego | 17 | Z-Gegner | Schwarz T1 | nein | Weiß / Weiß (Aufbau) | 29400017 | GitHub Actions 1000011141 |
| Fuego | 17 | S-KI | Weiß Q1 | nein | Schwarz / Schwarz (Aufbau) | 29400017 | GitHub Actions 1000011141 |
| Fuego | 17 | Z-KI-2 | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (Aufbau) | 29401017 | GitHub Actions 1000011141 |
| KataGo | 0 | Z-KI | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-0 | GitHub Actions 1000011125 |
| KataGo | 0 | Z-Gegner | Schwarz T1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-0 | GitHub Actions 1000011125 |
| KataGo | 0 | S-KI | Weiß S1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-0 | GitHub Actions 1000011125 |
| KataGo | 0 | Z-KI-2 | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-0-s2 | GitHub Actions 1000011125 |
| KataGo | 1 | Z-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-1 | GitHub Actions 1000011127 |
| KataGo | 1 | Z-Gegner | Weiß T1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-1 | GitHub Actions 1000011127 |
| KataGo | 1 | S-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-1 | GitHub Actions 1000011127 |
| KataGo | 1 | Z-KI-2 | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-1-s2 | GitHub Actions 1000011127 |
| KataGo | 2 | Z-KI | Weiß Q1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-2 | GitHub Actions 1000011123 |
| KataGo | 2 | Z-Gegner | Weiß Q1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-2 | GitHub Actions 1000011123 |
| KataGo | 2 | S-KI | Weiß Q1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-2 | GitHub Actions 1000011123 |
| KataGo | 2 | Z-KI-2 | Weiß Q1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-2-s2 | GitHub Actions 1000011123 |
| KataGo | 3 | Z-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-3 | GitHub Actions 1000011119 |
| KataGo | 3 | Z-Gegner | Weiß T1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-3 | GitHub Actions 1000011119 |
| KataGo | 3 | S-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-3 | GitHub Actions 1000011119 |
| KataGo | 3 | Z-KI-2 | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-3-s2 | GitHub Actions 1000011119 |
| KataGo | 4 | Z-KI | Schwarz O1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-4 | GitHub Actions 1000011136 |
| KataGo | 4 | Z-Gegner | Schwarz O1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-4 | GitHub Actions 1000011136 |
| KataGo | 4 | S-KI | Weiß K1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-4 | GitHub Actions 1000011136 |
| KataGo | 4 | Z-KI-2 | Schwarz O1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-4-s2 | GitHub Actions 1000011136 |
| KataGo | 5 | Z-KI | Weiß S1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-5 | GitHub Actions 1000011150 |
| KataGo | 5 | Z-Gegner | Weiß S1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-5 | GitHub Actions 1000011150 |
| KataGo | 5 | S-KI | Weiß S1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-5 | GitHub Actions 1000011150 |
| KataGo | 5 | Z-KI-2 | Weiß S1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-5-s2 | GitHub Actions 1000011150 |
| KataGo | 6 | Z-KI | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-6 | GitHub Actions 1000011124 |
| KataGo | 6 | Z-Gegner | Schwarz T1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-6 | GitHub Actions 1000011124 |
| KataGo | 6 | S-KI | Weiß J1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-6 | GitHub Actions 1000011124 |
| KataGo | 6 | Z-KI-2 | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-6-s2 | GitHub Actions 1000011124 |
| KataGo | 7 | Z-KI | Schwarz Q1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-7 | GitHub Actions 1000011116 |
| KataGo | 7 | Z-Gegner | Schwarz Q1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-7 | GitHub Actions 1000011116 |
| KataGo | 7 | S-KI | Weiß P1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-7 | GitHub Actions 1000011116 |
| KataGo | 7 | Z-KI-2 | Schwarz Q1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-7-s2 | GitHub Actions 1000011116 |
| KataGo | 8 | Z-KI | Weiß S1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-8 | GitHub Actions 1000011149 |
| KataGo | 8 | Z-Gegner | Weiß S1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-8 | GitHub Actions 1000011149 |
| KataGo | 8 | S-KI | Weiß S1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-8 | GitHub Actions 1000011149 |
| KataGo | 8 | Z-KI-2 | Weiß S1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-8-s2 | GitHub Actions 1000011149 |
| KataGo | 9 | Z-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-9 | GitHub Actions 1000011143 |
| KataGo | 9 | Z-Gegner | Weiß T1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-9 | GitHub Actions 1000011143 |
| KataGo | 9 | S-KI | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-9 | GitHub Actions 1000011143 |
| KataGo | 9 | Z-KI-2 | Weiß T1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-9-s2 | GitHub Actions 1000011143 |
| KataGo | 10 | Z-KI | Weiß R1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-10 | GitHub Actions 1000011129 |
| KataGo | 10 | Z-Gegner | Weiß R1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-10 | GitHub Actions 1000011129 |
| KataGo | 10 | S-KI | Weiß R1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-10 | GitHub Actions 1000011129 |
| KataGo | 10 | Z-KI-2 | Weiß R1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-10-s2 | GitHub Actions 1000011129 |
| KataGo | 11 | Z-KI | Schwarz S1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-11 | GitHub Actions 1000011128 |
| KataGo | 11 | Z-Gegner | Schwarz S1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-11 | GitHub Actions 1000011128 |
| KataGo | 11 | S-KI | Weiß Q1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-11 | GitHub Actions 1000011128 |
| KataGo | 11 | Z-KI-2 | Schwarz S1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-11-s2 | GitHub Actions 1000011128 |
| KataGo | 12 | Z-KI | Weiß M1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-12 | GitHub Actions 1000011145 |
| KataGo | 12 | Z-Gegner | Weiß M1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-12 | GitHub Actions 1000011145 |
| KataGo | 12 | S-KI | Weiß M1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-12 | GitHub Actions 1000011145 |
| KataGo | 12 | Z-KI-2 | Weiß M1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-12-s2 | GitHub Actions 1000011145 |
| KataGo | 13 | Z-KI | Weiß R1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-13 | GitHub Actions 1000011126 |
| KataGo | 13 | Z-Gegner | Weiß R1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-13 | GitHub Actions 1000011126 |
| KataGo | 13 | S-KI | Weiß R1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-13 | GitHub Actions 1000011126 |
| KataGo | 13 | Z-KI-2 | Weiß R1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-13-s2 | GitHub Actions 1000011126 |
| KataGo | 14 | Z-KI | Schwarz S1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-14 | GitHub Actions 1000011144 |
| KataGo | 14 | Z-Gegner | Schwarz S1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-14 | GitHub Actions 1000011144 |
| KataGo | 14 | S-KI | Weiß R1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-14 | GitHub Actions 1000011144 |
| KataGo | 14 | Z-KI-2 | Schwarz S1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-14-s2 | GitHub Actions 1000011144 |
| KataGo | 15 | Z-KI | Schwarz T1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-15 | GitHub Actions 1000011146 |
| KataGo | 15 | Z-Gegner | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-15 | GitHub Actions 1000011146 |
| KataGo | 15 | S-KI | Weiß S1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-15 | GitHub Actions 1000011146 |
| KataGo | 15 | Z-KI-2 | Schwarz T1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-15-s2 | GitHub Actions 1000011146 |
| KataGo | 16 | Z-KI | Schwarz O1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-16 | GitHub Actions 1000011147 |
| KataGo | 16 | Z-Gegner | Schwarz O1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-16 | GitHub Actions 1000011147 |
| KataGo | 16 | S-KI | Weiß N1 | ja (Schwarz) | Weiß / Weiß (showboard) | todeserkennung-katago-16 | GitHub Actions 1000011147 |
| KataGo | 16 | Z-KI-2 | Schwarz O1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-16-s2 | GitHub Actions 1000011147 |
| KataGo | 17 | Z-KI | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-17 | GitHub Actions 1000011148 |
| KataGo | 17 | Z-Gegner | Schwarz T1 | nein | Weiß / Weiß (showboard) | todeserkennung-katago-17 | GitHub Actions 1000011148 |
| KataGo | 17 | S-KI | Weiß Q1 | nein | Schwarz / Schwarz (showboard) | todeserkennung-katago-17 | GitHub Actions 1000011148 |
| KataGo | 17 | Z-KI-2 | Schwarz T1 | ja (Weiß) | Schwarz / Schwarz (showboard) | todeserkennung-katago-17-s2 | GitHub Actions 1000011148 |

Jobs mit Maschinenprotokoll: 18 (KataGo); CPU-Modelle: AMD EPYC 7763 64-Core Processor; Intel(R) Xeon(R) 6975P-C; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz; INTEL(R) XEON(R) PLATINUM 8573C; AMD EPYC 9V45 96-Core Processor.

## Kontrolle zuerst: Reproduktion der ursprünglichen Variante

Je Programm und Stellung hat genau eine der Varianten Z-KI oder Z-Gegner die Befehlsfolge der Untersuchung. Dort muss das **Kettenurteil** gleich dem Archiv sein; zusätzliche Unterschiede der Tot-Listen stehen separat. Stellungen mit fehlender oder abweichender Kontrolle bleiben nicht im Nenner der Vergleiche.

| Programm | Stellung | Variante | Kontrolle | abweichende Ketten | Steine in der Tot-Liste verschieden (davon außerhalb der Ketten) |
| --- | --- | --- | --- | --- | --- |
| Fuego | 0 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 1 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 2 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 3 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 4 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 5 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 6 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 7 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 8 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 9 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 10 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 11 | Z-Gegner | bestanden | – | 0 (0) |
| Fuego | 12 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 13 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 14 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 15 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 16 | Z-KI | bestanden | – | 0 (0) |
| Fuego | 17 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 0 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 1 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 2 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 3 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 4 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 5 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 6 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 7 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 8 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 9 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 10 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 11 | Z-Gegner | bestanden | – | 0 (0) |
| KataGo | 12 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 13 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 14 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 15 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 16 | Z-KI | bestanden | – | 0 (0) |
| KataGo | 17 | Z-Gegner | bestanden | – | 0 (0) |

## Statuswechsel je Programm (gepaart, je Vergleich)

| Programm | Vergleich | Was sich unterscheidet | Zustand | Nenner (Ketten / Stellungen) | Wechsel Ketten | Wechsel Stellungen | tot → lebend | lebend → tot | ausgeschlossen (Stellungen) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Fuego | Z-KI gegen Z-Gegner (Zugrecht-Aufbau) | gleiche gesetzte Steine; genau eine der beiden Varianten hat einen angehängten Pass (Passhistorie und Zugfarbe unterscheiden sich) | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| KataGo | Z-KI gegen Z-Gegner (Zugrecht-Aufbau) | gleiche gesetzte Steine; genau eine der beiden Varianten hat einen angehängten Pass (Passhistorie und Zugfarbe unterscheiden sich) | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| Fuego | Z-KI gegen S-KI (Reihenfolge-Aufbau) | andere Setzreihenfolge; ob ein Pass nötig ist, kann sich durch den letzten gesetzten Stein unterscheiden | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| KataGo | Z-KI gegen S-KI (Reihenfolge-Aufbau) | andere Setzreihenfolge; ob ein Pass nötig ist, kann sich durch den letzten gesetzten Stein unterscheiden | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| Fuego | Z-KI gegen Z-KI-2 (Seedwechsel) | anderer Seed, sonst gleiche Befehlsfolge | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| KataGo | Z-KI gegen Z-KI-2 (Seedwechsel) | anderer Seed, sonst gleiche Befehlsfolge | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| Fuego | A gegen Z-KI (Archiv gegen Z-KI) | gleiche Setzreihenfolge; Z-KI hat nur dort einen Pass, wo die Untersuchung nicht die KI am Zug hatte | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| KataGo | A gegen Z-KI (Archiv gegen Z-KI) | gleiche Setzreihenfolge; Z-KI hat nur dort einen Pass, wo die Untersuchung nicht die KI am Zug hatte | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| Fuego | A gegen Z-Gegner (Archiv gegen Z-Gegner) | gleiche Setzreihenfolge; Z-Gegner hat nur dort einen Pass, wo die Untersuchung nicht den Gegner am Zug hatte | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| KataGo | A gegen Z-Gegner (Archiv gegen Z-Gegner) | gleiche Setzreihenfolge; Z-Gegner hat nur dort einen Pass, wo die Untersuchung nicht den Gegner am Zug hatte | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| Fuego | A gegen S-KI (Archiv gegen S-KI) | andere Setzreihenfolge; möglicher Passunterschied | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| KataGo | A gegen S-KI (Archiv gegen S-KI) | andere Setzreihenfolge; möglicher Passunterschied | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| Fuego | A gegen Z-KI-2 (Archiv gegen Z-KI-2) | gleiche Setzreihenfolge; anderer Seed; Pass nur dort, wo die Untersuchung nicht die KI am Zug hatte | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |
| KataGo | A gegen Z-KI-2 (Archiv gegen Z-KI-2) | gleiche Setzreihenfolge; anderer Seed; Pass nur dort, wo die Untersuchung nicht die KI am Zug hatte | gültig | 81 / 18 | 0 | 0 | 0 | 0 | 0 |


### Steinunterschiede der Tot-Listen je Vergleich (nur Stellungen im Nenner)

| Programm | Vergleich | Stellungen mit Unterschied | Steine verschieden (Summe) |
| --- | --- | --- | --- |
| Fuego | Z-KI gegen Z-Gegner | 0 | 0 |
| KataGo | Z-KI gegen Z-Gegner | 0 | 0 |
| Fuego | Z-KI gegen S-KI | 0 | 0 |
| KataGo | Z-KI gegen S-KI | 0 | 0 |
| Fuego | Z-KI gegen Z-KI-2 | 0 | 0 |
| KataGo | Z-KI gegen Z-KI-2 | 0 | 0 |
| Fuego | A gegen Z-KI | 0 | 0 |
| KataGo | A gegen Z-KI | 0 | 0 |
| Fuego | A gegen Z-Gegner | 0 | 0 |
| KataGo | A gegen Z-Gegner | 0 | 0 |
| Fuego | A gegen S-KI | 0 | 0 |
| KataGo | A gegen S-KI | 0 | 0 |
| Fuego | A gegen Z-KI-2 | 0 | 0 |
| KataGo | A gegen Z-KI-2 | 0 | 0 |

## Einstufung

Je Variante wie vorgesehen (mit den belegten Programmen der Variante):

| Variante | Typ | K1 | K2a | K2b | K3 | App gemischt | kein Urteil |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Z-KI | A | 0 | 0 | 71 | 0 | 0 | 0 |
| Z-KI | B | 0 | 0 | 10 | 0 | 0 | 0 |
| Z-Gegner | A | 0 | 0 | 71 | 0 | 0 | 0 |
| Z-Gegner | B | 0 | 0 | 10 | 0 | 0 | 0 |
| S-KI | A | 0 | 0 | 71 | 0 | 0 | 0 |
| S-KI | B | 0 | 0 | 10 | 0 | 0 | 0 |
| Z-KI-2 | A | 0 | 0 | 71 | 0 | 0 | 0 |
| Z-KI-2 | B | 0 | 0 | 10 | 0 | 0 | 0 |
| A (Archiv) | A | 0 | 0 | 71 | 0 | 0 | 0 |
| A (Archiv) | B | 0 | 0 | 10 | 0 | 0 | 0 |

**Einstufungswechsel** je Kette (mit denselben Programmen auf beiden Seiten, Urteil vorhanden und Kontrolle bestanden); **Wechsel durch Kontrollabweichung** (beide Urteile liegen vor, aber die Kategorie ändert sich nur durch ein Programm, dessen Archivkontrolle nicht bestanden ist) und **Wechsel durch fehlende Einzelurteile** (ein Urteil fehlt in einer der beiden Varianten) werden getrennt ausgewiesen:

| Vergleich | Einstufungswechsel (Ketten) | Wechsel durch Kontrollabweichung (Ketten) | Wechsel durch fehlende Einzelurteile (Ketten) |
| --- | --- | --- | --- |
| Z-KI gegen Z-Gegner | 0 | 0 | 0 |
| Z-KI gegen S-KI | 0 | 0 | 0 |
| Z-KI gegen Z-KI-2 | 0 | 0 | 0 |
| A gegen Z-KI | 0 | 0 | 0 |
| A gegen Z-Gegner | 0 | 0 | 0 |
| A gegen S-KI | 0 | 0 | 0 |
| A gegen Z-KI-2 | 0 | 0 | 0 |


## Ketten je Vergleich (statt Rauschgrenze)

- Fuego: 81 Ketten in 18 Stellungen, die in allen drei Faktorvergleichen auswertbar sind; je Kombination der Vergleiche, in denen die Kette wechselt: {"keiner":81}.
- KataGo: 81 Ketten in 18 Stellungen, die in allen drei Faktorvergleichen auswertbar sind; je Kombination der Vergleiche, in denen die Kette wechselt: {"keiner":81}.

## Lesart

Ein Wechsel zeigt, dass das Ausgangsurteil eines Programms zwischen den verglichenen Aufbauverfahren variiert; ob die Zugfarbe oder die Setzreihenfolge selbst die Ursache ist, bleibt offen. Es gibt keine Rauschgrenze und keine Regel „unterhalb davon kein Einfluss“; fehlende Wechsel sind bei 18 Stellungen und einem Seed kein Beleg für fehlenden Einfluss. Ein Wechsel sagt nicht, welcher Aufbau „richtig“ ist, und nichts über das Spiel; ob er das Regelurteil berührt, ist nicht Gegenstand.
