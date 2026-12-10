<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) -->
<!-- SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->
# Zählvorschau: Wie ändert sich der angezeigte Flächenstand, wenn genau eine Kette umgestuft wird? (Vorabfestlegung)

**Stand: 10.12.2026, vor jeder Umsetzung und Rechnung. Status: Entwurf, nicht umgesetzt, nicht gerechnet.**
Hazeberry hat am 10.12.2026 das Go für diese Vorabfestlegung gegeben und das Thema gewählt (Wirkung nachholen, Ziel und Auflagen siehe §2 und §9). Dieses Doc enthält Vorgaben für die
KI-Assistenten; Hazeberry liest es vor dem Merge. Der Merge ist kein Go für die Umsetzung und keines für die Rechnung. Ergebnisse kommen als Nachtrag darunter. Das Spiel bleibt unverändert.

## 1. Anlass

Die Untersuchung der Zählvorschau ([`zaehlvorschau-todeserkennung-vorabfestlegung.md`](zaehlvorschau-todeserkennung-vorabfestlegung.md), §12) hat für die 81 Ketten der 18 V-Stellungen „Δ_Kette gegenüber GNU Go“ berechnet
(Median 0, Minimum −47, Maximum +33, 9 Ketten mit Δ = 0). Die Ausweitung auf die Stellungen außerhalb von V ([`todeserkennung-ausweitung-vorabfestlegung.md`](todeserkennung-ausweitung-vorabfestlegung.md), §12) sollte dasselbe für 38 weitere Ketten tun.
Dort blieb die Wirkung **KEIN URTEIL**, weil die Nachrechnung in zwei Stellungen den Referenzstand der Stufe-C-Daten nicht traf (§6 Nr. 3 dort): `41|312` −83,5 gegen −54,5 (Differenz −29) und `206|341` +136,5 gegen +139,5 (Differenz −3).

**Dieses Ergebnis der damaligen Prüfung bleibt bestehen.** Diese Vorabfestlegung widerruft es nicht und ersetzt es nicht. Sie stellt eine **andere Frage mit eigener Gültigkeitsregel**: Das Kriterium aus Lauf 2 fragte, ob die Punktrechnung den Referenzstand von GNU Go
trifft, also ob sie GNU Gos Zählung nachvollzieht. Für die **Spielanzeige** ist aber die Zählung der App maßgeblich, nicht die von GNU Go. Hier geht es darum, was die App anzeigt, und wie sich diese Zahl ändert.

Beide Abweichungen sind bekannt und dokumentiert, es sind keine Rechenfehler der Δ-Rechnung: In `docs/zaehlung-punkte-vorabfestlegung.md` (Nachtrag „Ergebnis Lauf 1“, 06.12.2026) steht für `206|341` die Region G19, H19, J19 (3 Punkte; GNU Go führt sie als Schwarz-Gebiet, die App zählt eine an beide Farben grenzende Region
neutral) und für `41|312` 22 Punkte der Klasse „GNU Go Gebiet, App neutral“ und 8 Punkte der Klasse „Punkt eines toten Steins, App neutral“ mit einem Rest von einem Punkt. Die Summen (22 + 8 − 1 = 29 und 3) sind **betragsgleich** den beiden Differenzen aus Lauf 2. Das ist eine Übereinstimmung der Summen, keine neue Zerlegung der Lauf-2-Zahlen
und kein Beleg dafür, welche Zählweise richtig ist. Ebenfalls dort: GNU Gos `final_score` hängt von der Entstehung der Stellung ab (Weg „Belegung“ gegen Zugfolge, an 9 von 14 Anfangsstellungen um gerade Zahlen verschieden), warum, ist offen. Das begrenzt, wie weit GNU Go als Schiedsrichter für die Punktzahl taugt (§5).

## 2. Frage

**Frage (Hazeberry, 10.12.2026):** Um wie viele Punkte ändert sich der von der App angezeigte Flächenstand, wenn auf demselben Brett **genau eine Kette** zwischen „lebend“ und „tot“ umgestuft wird, und wie wird diese Punktdifferenz unabhängig geprüft?

Daraus folgen vier Teilfragen:
1. **Umstufungswirkung U_K** je Kette in ganzen Punkten (§4), beschreibend.
2. **Anzeigebezug:** Welche angezeigte Zeile ändert sich, und ändert sich das Vorzeichen des angezeigten Stands? (§4, §7)
3. **Unabhängige Prüfung** der Punktdifferenz (§5).
4. **Die zwei bekannten Referenzabweichungen** `41|312` und `206|341` ausdrücklich (§6).

**Nicht Gegenstand:** welche Einstufung richtig ist; Seki und Ko (die Zählvorschau erkennt sie nicht); Territory-Wertung (nur Fläche); die Wirkung mehrerer gleichzeitig umgestufter Ketten (Wechselwirkung); Spielstärke und Spielgefühl; jede Änderung an Zählvorschau, Todeserkennung oder Spiel; eine Schwelle, ab der eine Wirkung „zählt“.

## 3. Einheiten und Eingaben

- **Ketten:** die **81 Ketten der Untersuchung** (18 Stellungen in V) und die **38 Ketten der Ausweitung** (17 Stellungen außerhalb von V, Typ A 27, Typ B 11), zusammen **119 Ketten in 35 Stellungen**. Dieselbe Kette steht einmal; Doppelte würden im Bericht ausgewiesen. Eine Kette ist wie bisher eine zusammenhängende Gruppe, deren App-Status vom Urteil von GNU Go
  abweicht (Typ A: App lebend, GNU Go tot; Typ B: App tot, GNU Go lebend). Brett, Typ und Eckpunkt je Kette stammen aus den bisherigen `ergebnis.json`; die Ketten werden mit der `index.html` des Messstands neu bestimmt und gegen die Archivlisten verglichen (§6).
- **Eingaben (Prüfsummen, im Werkzeug festgeschrieben):** Stufe-C-Rohdaten (`bericht.zip`, `0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08`), `ergebnis.json` der Untersuchung (`6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012`) und der Ausweitung (Lauf 2, Prüfsumme bei der Umsetzung festzuschreiben),
  Ergebnis der Zählvorschau-Untersuchung Lauf 1 (Δ_Kette, zur Reproduktion), Punktklassen der 16 Stellungen (`docs/daten/zaehlung-punkte/lauf1/`), und die **`index.html` von `main` zu Beginn des Laufs** (Commit und SHA-256 festgehalten, durchgehend benutzt).
- **Programme:** nur die App (Zählvorschau aus der `index.html`, Messkern, Zweitrechnung) und GNU Go 3.8 als externe Kontrolle (§5). Fuego und KataGo werden **nicht** gestartet; ihre Urteile sind nicht Teil der Frage.
- Standardbedingungen wie sonst: Fläche, Komi 7,5, ohne Vorgabe. Es werden keine Partien gespielt und keine KI befragt.

## 4. Maß und Anzeigebezug

Brett B, App-Tot-Menge T_App = `toteSteineAmEnde(B)` (wie die Zählvorschau, die Benson-Beweise sind darin enthalten). Für die Kette K:

- **Umstufung:** Typ A (App lebend): K wird zusätzlich als tot gezählt, T' = T_App ∪ K. Typ B (App tot): K wird als lebend gezählt, T' = T_App ∖ K. Alle anderen Steine behalten ihren Status; es wird **nichts neu eingeschätzt**.
- **Stand(T)** = Schwarz − Weiß − Komi nach der Flächenregel der App (Steine plus Gebiet, Regionen, die an beide Farben grenzen, neutral), ganze Punkte mit Komi 7,5 (Stand ist x,5).
- **Umstufungswirkung U_K = Stand(T') − Stand(T_App)**, Sicht Schwarz: positiv heißt, nach der Umstufung steht Schwarz in der Anzeige besser. Zur Verbindung mit den früheren Zahlen gilt **U_K = −Δ_Kette** (Δ_Kette = Stand(App) − Stand(App mit K nach GNU Go), `zaehlvorschau-todeserkennung-vorabfestlegung.md` §5). Der Bericht nennt beide Vorzeichen.
- **Zerlegung je Kette (Befund):** **Steinbeitrag** = Änderung von (Steine Schwarz − Steine Weiß) auf dem Brett durch die Umstufung, also ± Größe der Kette nach Farbe und Richtung (Typ A: die Steine zählen nicht mehr, Typ B: sie zählen wieder); **Gebietsbeitrag** = Änderung von (Gebietspunkte Schwarz − Gebietspunkte Weiß), wobei Gebiet die leeren Punkte sind, die einer Farbe gehören, **einschließlich der frei gewordenen Punkte der Kette**.
  Beispiel: Ein schwarzer Stein, von weißen Steinen und weißem Gebiet umgeben, wird als tot gezählt. Steinbeitrag −1 (der Stein entfällt), Gebietsbeitrag −1 (sein Punkt zählt als weißes Gebiet), U_K = −2. Die Summe beider Beiträge muss U_K sein. Die **Punktliste der Besitzwechsel W_K** (Punkte, deren Zuordnung Schwarz, Weiß oder neutral sich zwischen den beiden Zählungen ändert) bleibt als räumliche Erklärung, sie ist **keine** Grundlage der beiden Beiträge: Ein Besitzwechsel auf der Koordinate eines Kettensteins kann Stein- und Gebietsänderung zugleich sein.
- **Anzeigebezug:** Die App zeigt zwei Zeilen: „Mit Annahmen“ (`mitSchaetzung`: Benson-tote und geschätzt tote Steine entfernt) und „Nur Bewiesenes“ (`nurBewiesen`: nur Benson-tote Steine entfernt, [`zaehlvorschau.md`](zaehlvorschau.md) §5). U_K ist die Änderung der **Zeile „Mit Annahmen“**. Das Benson-Ergebnis hängt vom Brett ab, nicht von T: Bei festem Brett und unverändertem Benson-Ergebnis bleibt die **Zeile „Nur Bewiesenes“ in jeder Rechnung gleich**.
  Die Umstufung ändert nur die Annahme über K, nicht das Brett. Eine Änderung des Beweisergebnisses selbst wäre ein **eigener Gegenfall** und ist nicht Gegenstand. Der Bericht gibt je Kette an: Benson-Zugehörigkeit von K (bewiesen tot, geschätzt tot, bewiesen lebend, unbewiesen lebend), **Stand vorher und nachher in der Zeile „Mit Annahmen“** (Schwarz vorn oder Weiß vorn, ob sich das Vorzeichen ändert, mit Komi 7,5),
  den unveränderten Stand der Zeile „Nur Bewiesenes“ und das Verhältnis von |U_K| zur angezeigten Spanne.
- **Beweiswiderspruch.** U_K wird für **alle 119 Ketten** als **hypothetische Änderung** berechnet, auch wenn die Umstufung einem Beweis der App widerspräche (Typ A mit Benson-lebend, Typ B mit Benson-tot). Solche Ketten tragen das Kennzeichen **„Beweiswiderspruch“**; ihre Verteilung steht **zusätzlich getrennt** (§6, Teilmengen e und f), damit die Nenner eindeutig bleiben: Der Nenner der Gesamtverteilung ist die Zahl aller Ketten mit gültigen Teilen, der Nenner ohne Widerspruch ist diese Zahl minus der Ketten mit Kennzeichen.
  Konkret bekannt ist **A18 in 41|312**: Nach `zaehlvorschau-todeserkennung-vorabfestlegung.md` §3 liegt A18 im Verband mit einer Benson-lebenden Kette, nach Hazeberry (10.12.2026) wurde sie mit Benson-Lebendschutz geführt. Ob A18 selbst Benson-lebend ist, entscheidet die Rechnung; die Kennzeichnung folgt dem Ergebnis, nicht dieser Erwartung. Auch die Ketten mit Beweiswiderspruch gehen in P2 und in die Reproduktion der 81 früheren Δ_Kette ein (§5).
- **Spanne und Verhältnis.** Spanne = |Stand_mit − Stand_nur| an der Basis T_App (die beiden angezeigten Zahlen). Verhältnis = |U_K| / Spanne. Ist die Spanne 0 (beide Zeilen zeigen denselben Stand), steht im Bericht **„Verhältnis nicht definiert“**; U_K und beide Stände werden regulär ausgewiesen. Das gilt auch bei U_K = 0.
- **Beschreibend:** je Typ und je Teilmenge (§7) Zahl, Zahl mit U_K = 0, positiv, negativ, Minimum, Median, Maximum, Summe; Zahl der Ketten mit Vorzeichenwechsel der Anzeige. Keine Schwelle, kein Test. Die Wechselwirkung mehrerer Ketten bleibt außerhalb (Σ U_K ist nicht die Wirkung einer gemeinsamen Umstufung).

## 5. Unabhängige Prüfung der Punktdifferenz

Die bisherige Rechnung benutzt `zaehlbestandteile` (`auswertung/endspiel/passregel-lib.js`). Die Prüfung der Differenz geschieht in vier Schritten, die ohne dieselbe Rechenroutine auskommen oder mit einer anderen Quelle vergleichen:

1. **Anzeigebindung (P1).** Der Messkern muss die Zahl treffen, die die App wirklich anzeigt: Für jede der 35 Stellungen ist `zaehlVorschau(B, 7.5).mitSchaetzung.stand` aus der `index.html` des Messstands (in einem **eigenen Prozess**, nicht im selben wie ein anderer Stand) **gleich** dem Messkern-Stand mit T_App, und ebenso `nurBewiesen.stand`. Weicht eine Stellung ab, ist der Teil „Anzeigebindung“ **ungültig**
   und damit jede Aussage über die angezeigte Zahl (alle U_K). U_K selbst folgt aus Differenzen des Messkerns; `zaehlVorschau` nimmt keine frei gewählte Tot-Menge entgegen, die Bindung gilt deshalb dem Basisstand, nicht jedem Gegenfall.
2. **Zweitrechnung (P2).** Ein **im Messwerkzeug neu geschriebener** Zähler (eigene Datei, ohne Code aus `passregel-lib.js` und ohne Aufruf aus `index.html`; Besitzkarte je Punkt, Flächenfüllung von den leeren Punkten aus) berechnet Stand(T_App) und Stand(T') und die Besitzkarten. Gefordert ist **exakte Gleichheit** (ganze Punkte) von U_K aus dem Messkern und aus der Zweitrechnung für **jede**
   Kette, auch für die mit Beweiswiderspruch (§4), ferner die Erhaltung (Schwarz + Weiß + neutral = 361 Punkte in beiden Zählungen), die Gleichheit der Zerlegung (§4) mit U_K und dass nur Punkte der Kette selbst oder an sie angrenzender Regionen ihren Besitzer wechseln. Eine einzige Abweichung macht den Teil **ungültig**; der Bericht nennt Kette, beide Werte und die Besitzkarten-Differenz.
3. **Schiedsrichter GNU Go (P3, Befund).** Die beiden Zählungen werden zusätzlich von GNU Go 3.8 (Stufe 1, Fläche, Komi 7,5) bewertet: Brett nach Entfernen von T_App und Brett nach Entfernen von T' (jeweils **ohne tote Steine**), `final_score` und `final_status_list dead`. Diese Prüfung geschieht an zwei Aufbaureihenfolgen (Punktreihenfolge und erst Schwarz, dann Weiß), weil `final_score`
   vom Weg der Belegung abhängen kann (§1). **Ergebnis je Kette:** *bestätigt* (U_GNU = U_K, die Voraussetzungen unten erfüllt), *abweichend* (Differenz in Punkten), *nicht prüfbar* (GNU Go erklärt auf einem der Bretter Steine für tot, oder die beiden Reihenfolgen liefern verschiedene Punktzahlen). Nur „bestätigt“ heißt „von GNU Go unabhängig bestätigt“; **„abweichend“ widerlegt U_K nicht**, denn die Zählweisen
   unterscheiden sich in gemischt berandeten Regionen bekanntermaßen (§1, §6). Die Bretter in GNU Go werden Stein für Stein geprüft (`list_stones`), sonst ist der Teil „Schiedsrichter“ **ungültig**; das betrifft nur die Aussage „von GNU Go bestätigt“, nicht P1 oder P2.
4. **Referenzstände (P4, Befund).** Je Stellung: Stand mit der Tot-Liste von GNU Go nach der Zählregel der App gegen den Referenzstand der Stufe-C-Zeile, Differenz in Punkten. Das ist das frühere Kriterium aus Lauf 2, jetzt als **Befund je Stellung**, kein Gültigkeitskriterium. Erwartung (nicht Kriterium): Abweichung in den beiden bekannten Stellungen, in V keine (dort war der Rest in 18 von 18 gleich null).

**Reproduktion.** Zusätzlich muss U_K für die 81 Ketten der Untersuchung gleich −Δ_Kette aus `docs/daten/zaehlvorschau-todeserkennung/lauf1/ergebnis.json` sein; Abweichungen stehen im Bericht. Das Ergebnis ist ein eigener Teil („Reproduktion Lauf 1“); er wird bei einer Abweichung ungültig und der Lauf rot, die Ursache bleibt dann offen (alter Wert, neuer Kern oder anderer Stand der `index.html`).

## 6. Die beiden Referenzabweichungen

- **Behandlung.** `41|312` und `206|341` bleiben in der Auswahl. Ihre Ketten werden mit der **Zählregel der App** gerechnet, denn die Anzeige folgt dieser Regel. Die Abweichung vom Referenzstand ist für U_K **kein Ausschlussgrund**, weil U_K die Differenz zweier Zählungen nach **derselben** Regel ist und der Referenzstand von GNU Go in keinen der beiden Terme eingeht.
- **Aber sie wird nicht verschwiegen und nicht unterstellt, folgenlos zu sein.** Je Kette steht ein Kennzeichen *„berührt eine gemischt berandete Region“*: ob mindestens ein Punkt aus W_K, oder ein Nachbarpunkt eines Steins von K, in einer Region liegt, die in einer der beiden Zählungen an beide Farben grenzt (dort unterscheiden sich die Zählweisen von App und GNU Go, §1).
  Ketten mit diesem Kennzeichen werden in jedem Ergebnis getrennt ausgewiesen.
- **Teilmengen im Bericht:** (a) alle Ketten mit gültigen Teilen, (b) darin die Ketten der Stellungen `41|312` und `206|341`, (c) alle ohne diese beiden Stellungen, (d) alle mit dem Kennzeichen „gemischt berandet“, (e) alle mit dem Kennzeichen „Beweiswiderspruch“ (§4), (f) alle ohne dieses Kennzeichen. Es gibt **keine Hauptzahl**, die nur eine dieser Mengen heißt; die Lesart steht je Menge.
- **Befund, kein Urteil über die Zählregel.** Für beide Stellungen steht im Bericht der Befund aus P4 (Zahl der Punkte, Klassen nach `zaehlung-punkte`), und die Aussage, dass die Differenz mit den dort dokumentierten Klassen betragsgleich ist (§1). Der Bericht entscheidet nicht, ob die App oder GNU Go zählt wie die Regel; ein Wechsel der Zählregel
  der App wäre eine Änderung an der Zählvorschau und braucht eine eigene Vorabfestlegung und ein Go.
- **Lauf 2 bleibt unberührt.** Die Zahl „KEIN URTEIL“ in `todeserkennung-ausweitung-vorabfestlegung.md` §12 wird nicht umgeschrieben. Ein Ergebnis dieser Vorabfestlegung ist **kein Nachtrag zu Lauf 2**, sondern steht in einem eigenen Doc mit eigenem Titel („Anzeigewirkung einer einzelnen Umstufung“); die beiden Aussagen stehen nebeneinander.

## 7. Gültigkeit und Bericht

Je Teil nur zwei Zustände: gültig oder KEIN URTEIL mit Grund; ein ungültiger Teil macht den Lauf rot (Exit 1), nachdem Ergebnisse gesichert sind. Teile: **Eingaben und Bretter** (ganzer Lauf; Prüfsummen, Brettidentität gegen die Stufe-C-Bretter, `index.html`-Stand), **Kettenreproduktion** (Typ, Farbe, Größe, Eckpunkt aller 119 Ketten mit `toteSteineAmEnde` gegen die Archivlisten; Zahl 81 und 38 muss stimmen),
**Anzeigebindung** (P1), **Zweitrechnung** (P2), **Reproduktion Lauf 1**, **Schiedsrichter** (P3, nur Tooling und Brettidentität). Aussagen über U_K sind nur bei gültigen Teilen „Eingaben und Bretter“, „Kettenreproduktion“, „Anzeigebindung“ und „Zweitrechnung“ erlaubt; fehlt eine, steht für alle U_K KEIN URTEIL. P3 und P4 sind Befunde und begrenzen nur den Zusatz „von GNU Go bestätigt“.

**Der Bericht enthält:** Gültigkeit je Teil; Eingaben mit Prüfsummen; Zahl der Ketten je Typ und Stellung; U_K je Kette (mit Vorzeichen in beiden Schreibweisen, Zerlegung, Anzeigezeile, Vorzeichen der Anzeige vorher und nachher, Kennzeichen „gemischt berandet“, Beweis-Widerspruch); Verteilung je Teilmenge (§6, auch die Ketten mit Beweiswiderspruch getrennt, mit Spanne und Verhältnis nach §4); P2-Tabelle; P3-Tabelle (bestätigt, abweichend mit Differenz, nicht prüfbar mit Grund);
P4 je Stellung; Reproduktion Lauf 1. Die Lesart sagt: U_K beschreibt, wie sich die **Anzeige** änderte, wenn nur diese Kette anders eingestuft wäre. Es sagt nicht, welche Einstufung richtig ist, nichts über die Spielstärke und nichts über das Spielgefühl (Hypothese, bis gemessen), und es ersetzt keine Aussage über Seki oder Ko.

## 8. Grenzen

- 119 Ketten in 35 Stellungen, ausgewählt nach Abweichung der App von GNU Go; die Verteilung gilt für diese Auswahl, nicht für Partien allgemein. Stellungen aus alten Partien, nicht aus der Anzeigesituation einer laufenden Partie (die Vorschau erscheint auf dem eigenen Zug des Menschen).
- Nur Fläche, Komi 7,5, ohne Vorgabe. Eine Umstufung betrifft nie mehrere Ketten.
- GNU Go ist als Zählschiedsrichter begrenzt (Wegabhängigkeit von `final_score`, §1); „abweichend“ und „nicht prüfbar“ sind kein Fehler von U_K.
- Die Zweitrechnung stammt vom selben Verfasser und von derselben Regel (Flächenzählung der App); sie fängt Programmier- und Verrechnungsfehler, nicht eine falsche Regel.
- Bekannt aus Lauf 1 der Zählvorschau-Untersuchung: Δ_ges (Sicht KI) weicht von der Differenz D der Passregel-Untersuchung in zwei V-Einheiten um je 2 Punkte ab (`903|306` 54 gegen 52, `179|366` 64 gegen 62), Ursache nicht untersucht. Das betrifft die Gesamtumstufung einer Stellung, nicht U_K einzelner Ketten; der Bericht führt beide Einheiten als Befund bei P4 mit auf und nimmt sie nicht aus.
- Die Ursachen der Differenzen in den beiden Referenzstellungen sind nicht neu untersucht (Zuordnung nach den Klassen aus `zaehlung-punkte`, Rest von einem Punkt bei `41|312` offen).

## 9. Entscheidungen

Hazeberry hat am 10.12.2026 entschieden: **Thema** (Wirkung nachholen), **Ziel** (Änderung des angezeigten Flächenstands bei Umstufung genau einer Kette auf demselben Brett), **unabhängige Prüfung** und **Bedeutung für die Spielanzeige** festlegen, **die beiden Referenzabweichungen ausdrücklich behandeln**, **Lauf 2 bleibt „KEIN URTEIL“**.
Die folgenden Punkte sind **Vorschläge im Entwurf**; Hazeberry entscheidet vor dem Merge (oder bei der Durchsicht):

1. **Umfang:** 119 Ketten (81 + 38) statt nur 81 (Empfehlung: 119, denn nur dort liegen die beiden Referenzabweichungen).
2. **Maß:** U_K = Stand nach − Stand vorher, Sicht Schwarz, mit Verbindung U_K = −Δ_Kette (Empfehlung) gegenüber der Beibehaltung von Δ_Kette allein.
3. **Prüfung:** P1 und P2 als Gültigkeitsbedingung, P3 und P4 als Befund (Empfehlung); die Alternative, P3 zur Gültigkeitsbedingung zu machen, würde wegen der Wegabhängigkeit von `final_score` vermutlich viele Ketten „nicht prüfbar“ machen (Vermutung, nicht gemessen).
4. **Referenzabweichungen:** mitrechnen und kennzeichnen, Teilmengen (a) bis (d) (Empfehlung) gegenüber Ausschluss der beiden Stellungen.
5. **Anzeigebezug:** nur Zeile „Mit Annahmen“ als Hauptmaß; die Zeile „Nur Bewiesenes“ bleibt bei festem Brett in jeder Rechnung gleich und wird nur als unveränderter Stand ausgewiesen (Empfehlung). Spanne = |Stand_mit − Stand_nur|, bei Spanne 0 „Verhältnis nicht definiert“.
6. **Beweiswiderspruch:** U_K für alle 119 Ketten als hypothetische Änderung berechnen, Kennzeichen je Kette, Verteilung zusätzlich getrennt (Teilmengen e und f); der Nenner der Gesamtverteilung bleibt die Zahl aller Ketten mit gültigen Teilen (Empfehlung, Vorschlag Hazeberry vom 10.12.2026).
7. **Reproduktion Lauf 1** als eigener Teil, der bei Abweichung ungültig wird (Empfehlung).

## 10. Freigaben

Dieses Doc enthält Vorgaben für die KI-Assistenten; Hazeberry liest es vor dem Merge. Das Go (10.12.2026) gilt für die Vorabfestlegung (Entwurf). Es erteilt **kein** Go für die Umsetzung (Werkzeug, Tests, Workflow), **keines** für die Rechnung in GitHub Actions und **keines** für eine Änderung an Zählvorschau, Todeserkennung oder Spiel.

## 11. Nachtrag: Umsetzung (10.12.2026)

Hazeberry hat am 10.12.2026 das Go für die Umsetzung gegeben (nicht für die Rechnung). Umgesetzt, **nicht gerechnet**; das Spiel (`index.html`) ist unverändert. Das Werkzeug lief nur gegen künstliche Stellungen und eine GNU-Go-Attrappe; an den Archivdaten wurde nur geprüft, dass die Dateien die erwarteten Felder haben und die Prüfsummen stimmen (Auflisten, keine Zählung). Ob die Prüfungen P1 und P2 an den echten 35 Stellungen bestehen, zeigt erst der Lauf.

**Dateien.** Werkzeug `auswertung/zaehlvorschau-kettenwirkung/lauf.js` (Messkern, Auswertung, GNU-Go-Lauf, Bericht, Aufruf), Zweitrechnung `auswertung/zaehlvorschau-kettenwirkung/zaehler.js` (eigene Datei, ohne Code aus `passregel-lib.js` und ohne Aufruf aus der `index.html`), Workflow `.github/workflows/zaehlvorschau-kettenwirkung.yml`, Tests `tests/zaehlvorschau-kettenwirkung.js` (18 Tests, gegen `tests/zaehlvorschau-kettenwirkung-attrappe.js`; in `tests/run.js` und `tests/README.md`).

**Wie die Festlegungen umgesetzt sind** (wo etwas auszulegen war, steht es hier):
1. **Ketten (§3).** Die 119 Ketten kommen aus den `ketten` der beiden `ergebnis.json` (Untersuchung 81, Ausweitung 38) in der Reihenfolge des ersten Auftretens ihrer Stellung (35). Je Stellung werden Typ A und B mit `toteSteineAmEnde` und der Tot-Liste von GNU Go neu bestimmt und als Menge (Typ, Farbe, Größe, Eckpunkt) mit dem Archiv verglichen; der App-Status muss zum Typ passen. Die Brettvorlage ist die Anfangsstellung der Stufe-C-Zeile.
2. **Messkern.** Stand(T) ist `zaehlbestandteile(...).flaeche.stand` (wie in Lauf 1); der Besitz je Punkt (1, 2, 0) kommt aus demselben Aufruf. U_K = Stand(T') − Stand(T_App). Die Zerlegung (§4) nimmt Steine und Gebietspunkte aus `zaehlbestandteile(...).steine` und `.gebiet` (nachher minus vorher, Schwarz − Weiß); Steinbeitrag + Gebietsbeitrag = U_K. *Korrektur (10.12.2026, nach Prüfung des Entwurfs):* Die erste Fassung buchte den Besitzwechsel nach Koordinate (Punkte der Kette gegen alle anderen) und verbuchte im Ein-Stein-Beispiel −2 / 0 statt −1 / −1; die Summe stimmte trotzdem. Jetzt wird der Steinbeitrag unabhängig aus Farbe, Größe und Richtung gegengeprüft.
3. **P1 (Anzeigebindung).** `zaehlVorschau(B, 7,5, {modus: 'flaeche'})` aus der `index.html` des Messstands: `mitSchaetzung.stand` gleich Messkern mit T_App, `nurBewiesen.stand` gleich Messkern mit den Benson-toten Steinen. Das ist wörtlich §5: Weicht eine Zeile ab, ist der Teil ungültig. Ob die Benson-toten Steine in T_App enthalten sind, steht je Stellung als Befund in `ergebnis.json` (`bewiesenTotInTotApp`).
4. **P2 (Zweitrechnung).** Gleichheit von U_K, der Menge der Besitzwechselpunkte und beider Besitzkarten (vorher und nachher); ferner Erhaltung (361 Punkte), Zerlegung (Steinbeitrag und Gebietsbeitrag gleich im Messkern und in der Zweitrechnung, Summe = U_K, Steinbeitrag gleich ± Größe der Kette nach Farbe und Richtung) und Lokalität: Besitzwechsel nur auf Punkten der Kette oder in der leeren Region (im Brett ohne die Kette), die die Kette enthält. Jede Abweichung macht den Teil ungültig, auch bei Ketten mit Beweiswiderspruch.
5. **Kennzeichen „gemischt berandet“.** Mindestens ein Punkt aus der Menge der Besitzwechselpunkte oder ein Nachbarpunkt eines Steins der Kette liegt in einer leeren Region mit Randfarben Schwarz und Weiß, in der Zählung mit T_App oder in der mit T'.
6. **Beweiswiderspruch.** Typ A mit allen Steinen der Kette Benson-lebend oder Typ B mit allen Steinen Benson-tot. Die Benson-Zugehörigkeit (bewiesen tot, geschätzt tot, bewiesen lebend, unbewiesen lebend, gemischt) steht je Kette.
7. **P3 (GNU Go).** `gnugo --mode gtp --level 1 --chinese-rules --komi 7.5` (`gnugoArgumente`, Seed 1). Die Bretter ohne tote Steine werden in zwei Reihenfolgen aufgebaut (Punktreihenfolge, erst Schwarz dann Weiß); `list_stones` muss das erwartete Brett ergeben, sonst ist der Teil „Schiedsrichter“ ungültig. Auswertung je Brett: `final_score` und `final_status_list dead`. *Nicht prüfbar*, wenn GNU Go Steine für tot erklärt oder die Reihenfolgen verschiedene Punktzahlen geben; sonst *bestätigt* (U_GNU = U_K) oder *abweichend* (Differenz in Punkten).
8. **P4.** Stand mit der Tot-Liste von GNU Go (Zählregel der App) gegen `flaecheFinalScore`, je Stellung die Differenz; bei den 16 Stellungen aus `zaehlung-punkte` zusätzlich die dort ausgewiesenen Klassen. Aus Lauf 1 der Zählvorschau-Untersuchung stehen `903|306` und `179|366` (Δ_ges ≠ D) im Bericht.
9. **Reproduktion.** U_K = −Δ_Kette für die 81 Ketten gegen `lauf1/ergebnis.json` (Zuordnung über Stellung und Eckpunkt); für die 38 Ketten der Ausweitung steht der Vergleich mit den damals berechneten (damals ungültigen) Werten nur als Befund.
10. **Gültigkeit.** Sechs Teile; sind die „Eingaben und Bretter“ ungültig, sind alle ungültig. U_K und die Verteilungen gibt es nur, wenn „Eingaben und Bretter“, „Kettenreproduktion“, „Anzeigebindung“ und „Zweitrechnung“ gültig sind (sonst KEIN URTEIL). Die Aussage „von GNU Go bestätigt“ braucht zusätzlich den Teil „Schiedsrichter“. Die Reproduktion von Lauf 1 macht bei einer Abweichung den Lauf rot, nimmt U_K aber nicht weg (Ursache dann offen).
11. **Teilmengen.** (a) bis (f) wie §6, je mit Gesamtverteilung, Typ A, Typ B und Zahl der Vorzeichenwechsel der Anzeige.

**Ablauf.** Ein Job (`rechnen`, Ubuntu 24.04, GNU Go aus dem Paket): Stand der `index.html` von `main` festhalten, Stufe-C-Daten entpacken, Rechnung und Bericht, Stand prüfen, Ergebnisbranch `ergebnisse/zaehlvorschau-kettenwirkung-lauf<N>` unter `docs/daten/zaehlvorschau-kettenwirkung/lauf<N>/`; bei KEIN URTEIL wird der Job nach dem Sichern rot. Nur von `main` startbar.

**Noch nicht geschehen:** Messlauf. Das Go dafür ist getrennt.


## 12. Nachtrag: Ergebnis Lauf 1 (10.12.2026)

Lauf: [Run 48525721228](https://github.com/Hazeberry/Go-html-Game-MoE/actions/runs/48525721228) (`zaehlvorschau-kettenwirkung.yml`, Lauf 1, Go von Hazeberry am 10.12.2026) auf `main` bei `299f32b869384187aca335dba3a4b76380b0b1b7` (Merge von #487), `index.html` SHA-256
`05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede`, GNU Go aus dem Paket der Ubuntu-24.04-Runner. Rohdaten: `docs/daten/zaehlvorschau-kettenwirkung/lauf1/` (`ergebnis.json`, `bericht.md`, unverändert aus dem Ergebnisbranch
`ergebnisse/zaehlvorschau-kettenwirkung-lauf1`, Kopf `bb3d0c7f93969d588b958b9d443174fd7449eac9`). Das Spiel ist unverändert. Das „KEIN URTEIL“ der Wirkung in der Ausweitung (§12 dort) bleibt, wie es war.

**Gültigkeit.** Alle sechs Teile gültig; alle fünf Eingabe-Prüfsummen gleich den festgelegten. 119 Ketten (Untersuchung 81, Ausweitung 38) in 35 Stellungen, alle Ketten mit `toteSteineAmEnde` gegen die Archive reproduziert. P1: Die Anzeige („Mit Annahmen“ und „Nur Bewiesenes“) ist in allen 35 Stellungen gleich dem Messkern. P2: Messkern und Zweitrechnung stimmen bei U_K,
Besitzwechselpunkten, Besitzkarten, Erhaltung, Zerlegung (Steine und Gebiet getrennt) und Lokalität für alle 119 Ketten überein. Reproduktion: 0 von 81 Ketten weichen von −Δ_Kette aus Lauf 1 ab; die 38 Ketten der Ausweitung weichen von den damals (ungültig) berechneten Werten ebenfalls nicht ab (0 von 38).

**Benson-Zugehörigkeit.** Alle 98 Typ-A-Ketten sind „unbewiesen lebend“, alle 21 Typ-B-Ketten „geschätzt tot“. **Kein Beweiswiderspruch** (Teilmenge (e) leer, (f) gleich (a)); in keiner Stellung liegen Benson-tote Steine außerhalb der Tot-Liste der App. Die Erwartung aus §4 (A18 in `41|312` mit Benson-Lebendschutz) trifft für die Kette selbst nicht zu: Sie ist unbewiesen lebend. Das Doc sprach nur vom Verband mit einer Benson-lebenden Kette.

**U_K (Zeile „Mit Annahmen“, Sicht Schwarz, ganze Punkte).**

| Teilmenge | Ketten | Minimum | Median | Maximum | U_K = 0 | positiv | negativ | Summe | Vorzeichenwechsel der Anzeige |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| (a) alle | 119 | −38 | 0 | +47 | 12 | 56 | 51 | +221 | 0 |
| davon Typ A | 98 | −38 | 0 | +40 | 10 | 45 | 43 | +22 | 0 |
| davon Typ B | 21 | −31 | +14 | +47 | 2 | 11 | 8 | +199 | 0 |
| (b) Stellungen `41|312` und `206|341` | 3 | −8 | +2 | +15 | 0 | 2 | 1 | +9 | 0 |
| (c) ohne diese beiden Stellungen | 116 | −38 | 0 | +47 | 12 | 54 | 50 | +212 | 0 |
| (d) gemischt berandete Region berührt | 104 | −33 | +2 | +47 | 0 | 56 | 48 | +317 | 0 |
| (e) Beweiswiderspruch | 0 | – | – | – | – | – | – | – | – |
| (f) ohne Beweiswiderspruch | 119 | wie (a) | | | | | | | 0 |

Alle 12 Ketten mit U_K = 0 (10 Typ A, 2 Typ B) berühren keine gemischt berandete Region; unter den 104 Ketten, die sie berühren, ist keine mit U_K = 0. Das **Vorzeichen der angezeigten Zahl ändert sich bei keiner der 119 Umstufungen**; der geringste Abstand zwischen |Stand| und |U_K| beträgt 0,5 Punkte. Bei 67 von 119 Ketten ist die Spanne zwischen „Mit Annahmen“ und „Nur Bewiesenes“ null („Verhältnis nicht
definiert“), bei den übrigen 52 ist sie größer als null. Die Zeile „Nur Bewiesenes“ bleibt in jeder Rechnung gleich (§4).

**Die beiden bekannten Referenzabweichungen (P4, §6).** `41|312`: −29 (Stand mit Tot-Liste von GNU Go nach der Zählregel der App gegen den Referenzstand), `206|341`: −3; sonst keine Abweichung in 33 Stellungen. Die drei Ketten in diesen Stellungen sind „gemischt berandet“:

| Kette | Typ | Steine | Benson | U_K | Steine / Gebiet | „Mit Annahmen“ vorher → nachher | „Nur Bewiesenes“ | Spanne | GNU Go (P3) |
| --- | --- | ---: | --- | ---: | --- | --- | ---: | ---: | --- |
| `41|312` A18 | A | 1 | unbewiesen lebend | −8 | −1 / −7 | −75,5 → −83,5 | −76,5 | 1 | abweichend (U_GNU −2, Differenz +6) |
| `206|341` Q12 | A | 13 | unbewiesen lebend | +15 | +13 / +2 | +103,5 → +118,5 | +103,5 | 0 | nicht prüfbar |
| `206|341` T6 | A | 1 | unbewiesen lebend | +2 | +1 / +1 | +103,5 → +105,5 | +103,5 | 0 | nicht prüfbar |

(Stand Sicht Schwarz; „−75,5“ heißt Weiß +75,5.) Die Referenzabweichung war kein Ausschlussgrund, U_K ist für diese Ketten nach der Zählregel der App gerechnet. Ob GNU Gos abweichende Zählweise in den gemischt berandeten Regionen die Differenz bei A18 erklärt, ist nicht untersucht.

**P3 (GNU Go, Befund).** 12 Ketten bestätigt (10 Typ A, 2 Typ B), 9 abweichend (alle Typ A), 98 nicht prüfbar (79 Typ A, 19 Typ B), jeweils weil GNU Go auf einem der bereinigten Bbretter Steine für tot erklärt. Die Abweichungen (U_GNU gegen U_K, Differenz): `889|372` T10 (16 gegen 30, −14), Q6 (8 gegen 24, −16), N4 (16 gegen 23, −7); `622|307` J7 (−40 gegen −33, −7); `41|312` A18 (−2 gegen −8, +6);
`155|224` L2 und N2 (je 6 gegen 1, +5); `416|259` M19 (−6 gegen −4, −2); `57|304` P1 (−6 gegen −8, +2). „Abweichend“ widerlegt U_K nicht (§5): Die Zählweisen unterscheiden sich in gemischt berandeten Regionen bekanntermaßen. Dass bei „nicht prüfbar“ Steine stehen bleiben, die GNU Go für tot hält, aber nicht zur umgestuften Kette gehören, ist eine **Vermutung**, nicht geprüft.
Die unabhängige Bestätigung durch GNU Go gilt damit für 12 von 119 Ketten; die Gültigkeit von U_K beruht auf P1 und P2, nicht auf P3.

**Lesart.** U_K beschreibt, wie sich die **Anzeige** („Mit Annahmen“) änderte, wenn nur diese Kette anders eingestuft würde: in diesen 35 Stellungen um bis zu 47 Punkte, bei 12 Ketten um null, ohne dass das angezeigte Vorzeichen kippte. Es sagt nicht, welche Einstufung richtig ist, nichts über die Spielstärke und nichts über das Spielgefühl (Hypothese, bis gemessen). Es ist eine Aussage über 35 nach Abweichung ausgewählte Stellungen aus alten Partien, nicht über Partien allgemein; die Wechselwirkung mehrerer Ketten ist nicht Gegenstand. Eine Folge für Zählvorschau oder Todeserkennung braucht eine eigene Vorabfestlegung und ein Go; dieses Doc und dieser Nachtrag erteilen keines.
