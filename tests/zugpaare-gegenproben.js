// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Gegenproben zur Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md §6): Finden die Tests die Fehler, die sie finden sollen?

   Jede Zeile baut genau einen Fehler in eine Kopie von auswertung/zugpaare ein und lässt dort den genannten Test aus tests/zugpaare.js laufen. Er muss rot
   werden, und zwar mit der genannten Meldung: Ein Absturz oder ein anderer Grund zählt nicht. Ohne eingebauten Fehler müssen dieselben Tests an der Kopie grün
   sein, sonst bewiese das Rot nichts. Das Werkzeug selbst fasst die Suite nicht an, alle Daten sind künstlich.

   Aufruf:  node tests/zugpaare-gegenproben.js            alle Gegenproben
            node tests/zugpaare-gegenproben.js --liste    Tabelle „Fehler, Test, Meldung“ für das Doc, ohne Lauf */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawn} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht, engineDatei} = require('./rahmen');
const M = require('../auswertung/bewertung-messlatte/material.js');

const WURZEL = path.join(__dirname, '..'), WERKZEUG = path.join(WURZEL, 'auswertung', 'zugpaare'), SUITE = path.join(__dirname, 'zugpaare.js');
/* Namen der Tests in tests/zugpaare.js, auf die sich die Gegenproben beziehen */
const T = {
  intervall: 'Intervall: 249 ungültige', ziehungen: 'Ziehungen: ganze Gruppen', rechnung: 'Quote, Paarmittel, Median', ki: 'Plan: im Archiv ist immer die KI am Zug', doppelt: 'Plan: keine Entscheidung doppelt', gruppen: 'Plan: Gruppen ohne verwertbare Stellung',
  zerlegung: 'Zerlegung: sechs Teile', engine: 'Eine Entscheidung mit echter Engine', paare: 'Paare: ab 2 Punkten', klassen: 'Frage 1: Klassen nach KataGos', stellungspaare: 'Frage 1b: Stellungspaare', teilwerte: 'Frage 1b: sechs Teilwerte', bloecke: 'Frage 2: getrennte Blöcke',
  bereiche: 'Frage 2: 2a ist der Bereich', mindestwirkung: 'Mindestwirkung: jede Zeile', umgedreht: 'Frage 3: ein absichtlich', teile: 'Frage 3: allein und ohne ihn', betrag: 'Frage 4: wer dem Startgewicht nur nach Betrag', rang: 'Frage 4: wer dem Startgewicht nur nach Rang', wissen: 'Frage 4: eigenes Wissen',
  felder: 'Frage 4: 80 Klassen', jot: 'Frage 4: J je Ziehung', besetzt: 'Frage 4: 72 besetzte Klassen', groesster: 'Frage 4: der größte Nachahmer', suche: 'Frage 5: folgt die Suche', umgedrehtePaare: 'Frage 5b: umgedreht heißt', grenze: 'Frage 5a: 99 entscheidbare', veto: 'Frage 5a: jeder der acht Teile', nichtPruefbar: 'Frage 5a: ein Teil mit 20 Fällen',
  unterschied: 'Frage 5a: der Unterschied zweier Teile', gleicheZiehungen: 'Frage 5a: B und C1 benutzen dieselben', auswertungen: 'Frage 5a: drei Auswertungen', katago: 'Ein Bewerter gleich KataGo', gueltig: 'Künstlicher Lauf ist gültig', text: 'Berichtstext:', erlaubt: 'Erlaubt sind einzelne Absagen', dateien: 'Dateien: ein gültiger Lauf',
  ...Object.fromEntries(Array.from({length: 10}, (_, i) => [`regel${i + 1}`, `Regel ${i + 1}: einzeln verletzt`])), pruefsumme: 'Regel 1: falsche Prüfsumme', vollstaendig: 'Vollständigkeit: einzeln verletzt',
  suchen: 'Echte Suchen: Die Wurzelliste', eingaben: 'Eingaben der Auswertung: jedes Feld'
};
/* [Fehler, Datei, [[alt, neu], …], Test, Muster der Meldung]. Jedes alt muss genau einmal vorkommen. */
const FEHLER = [
  /* ── Liste aus §6, in ihrer Reihenfolge ── */
  ['Sicht der ziehenden Seite vertauscht: neue Urteile in 5a', 'bericht.js', [['(v => v === null ? null : vz(s.amZug) * v)', '(v => v)']], T.gueltig, /5a (B|zusätzliches C1)/],
  ['Sicht der ziehenden Seite vertauscht: KataGo in B', 'bericht.js', [['return {kg: seite * v,', 'return {kg: v,']], T.gueltig, /gültig: erwartet \[true,\[\]\].*Regel 3/],
  ['Sicht der ziehenden Seite vertauscht: Bewerter nach dem Zug', 'bericht.js', [['const b = zerlege(nach.brett, nach.gefangen, s.amZug, wo);', 'const b = zerlege(nach.brett, nach.gefangen, 3 - s.amZug, wo);']], T.gueltig, /gültig: erwartet \[true,\[\]\].*Regel 3/],
  ['Sicht der ziehenden Seite vertauscht: Ausgangsstellungen in 1b', 'bericht.js', [['heute: zerlege(st.brett, st.gefangen, 1, wo).heute};', 'heute: zerlege(st.brett, st.gefangen, s.amZug, wo).heute};']], T.gueltig, /1b /],
  ['Sicht der ziehenden Seite vertauscht: Teile der Rollout-Enden', 'lauf.js', [['Z.zerlege(E, x.ende, x.endeCap, st.amZug).teile', 'Z.zerlege(E, x.ende, x.endeCap, 3 - st.amZug).teile']], T.engine, /Steine aus Sicht der ziehenden Seite/],
  ['Klassen nach dem Unterschied des Bewerters statt nach KataGo', 'fragen.js', [["roh[k[0]] = T.mittel(Z, faelle(liste, e => e.werte[m].heute, passt))", "roh[k[0]] = T.mittel(Z, liste.flatMap(e => { const w = e.werte[m].heute, x = quote(e.paare.filter(p => passt({d: Math.abs(w[p.gut] - w[p.schlecht])})), w); return x === null ? [] : [{gruppe: e.gruppe, x}]; }))"]], T.klassen, /Klassen nach KataGo/],
  ['Stellungspaare über Schichtgrenzen', 'fragen.js', [['if (!nach.has(l.schicht)) nach.set(l.schicht, []); nach.get(l.schicht).push(l);', "if (!nach.has('alle')) nach.set('alle', []); nach.get('alle').push(l);"]], T.stellungspaare, /Paare: erwartet/],
  ['Stellungspaare aus derselben Gruppe', 'fragen.js', [['if (s[i].gruppe === s[j].gruppe || !(Math.abs(d) >= PAAR_AB)) continue;', 'if (!(Math.abs(d) >= PAAR_AB)) continue;']], T.stellungspaare, /Paare: erwartet/],
  ['Blöcke mit gemeinsamen Rollouts', 'fragen.js', [['tanhMittel(roll, b * n, (b + 1) * n)', 'tanhMittel(roll, Math.floor(b / 2) * n, (Math.floor(b / 2) + 1) * n)']], T.bloecke, /steckt bei \d+ in genau einem Block/],
  ['Schätzwert statt Untergrenze in Frage 2', 'fragen.js', [['([u]) => u >= MINDESTWIRKUNG, ([, o])', '([u, o]) => (u + o) / 2 >= MINDESTWIRKUNG, ([, o])']], T.mindestwirkung, /\[0\.001; 0\.09\]: erwartet offen.*bekommen trifft zu/],
  ['2a und 2b vertauscht', 'fragen.js', [["BEREICHE = {'2a': [16, 64], '2b': [128, 512]}", "BEREICHE = {'2a': [128, 512], '2b': [16, 64]}"]], T.bereiche, /Bereiche: erwartet/],
  ['2a und 2b nur in den Aussagen vertauscht', 'fragen.js', [['aus.aussagen[`${name} C3`] = leseWirkung', "aus.aussagen[`${name === '2a' ? '2b' : '2a'} C3`] = leseWirkung"]], T.bereiche, /Lesarten: erwartet/],
  ['Klassen in Frage 4 ohne Zeitpunkt', 'fragen.js', [['zelle: 2 * ZEITEN.indexOf(e.t) + (istSelbst(e) ? 0 : 1)', 'zelle: 2 * (l.length % 4) + (istSelbst(e) ? 0 : 1)']], T.felder, /Klassen trennen Zeitpunkt und Herkunft/],
  ['Klassen in Frage 4 ohne Herkunft', 'fragen.js', [['zelle: 2 * ZEITEN.indexOf(e.t) + (istSelbst(e) ? 0 : 1)', 'zelle: 2 * ZEITEN.indexOf(e.t) + l.length % 2']], T.felder, /Klassen trennen Zeitpunkt und Herkunft/],
  ['Nachahmer mit Blick auf KataGo: Folgequote', 'fragen.js', [['folgen(paare.map(p => p.raenge))', 'folgen(paare.map(p => p.raenge + p.richtig))']], T.felder, /Folgequote des Nachahmers Kandidatenrang hängt nur am Feld/],
  ['Nachahmer mit Blick auf KataGo: eigenes Wissen wird wegerklärt', 'fragen.js', [['const n = [folgen(abstand),', 'const n = [folgen(paare.map((p, i) => 2 * abstand[i] + (p.richtig ? 1 : 0))),']], T.wissen, /eigenes Wissen in B: erwartet .*trifft zu.*bekommen .*offen/],
  ['unbesetzte Klasse als 0 gezählt: Frage 1', 'fragen.js', [['treffer(w[p.gut] - w[p.schlecht]))) : null;', 'treffer(w[p.gut] - w[p.schlecht]))) : 0;']], T.klassen, /Klassen nach KataGo: .*bekommen \[\["2 bis unter 5",2,8\]/],
  ['unbesetzte Klasse als 50 % gezählt: Frage 1', 'fragen.js', [['treffer(w[p.gut] - w[p.schlecht]))) : null;', 'treffer(w[p.gut] - w[p.schlecht]))) : 0.5;']], T.klassen, /Klassen nach KataGo: .*bekommen \[\["2 bis unter 5",2,8\]/],
  ['unbesetzte Klasse als 0 gezählt: Frage 4', 'fragen.js', [['aus(b, n ? summe[b] / n : null, ok)', 'aus(b, summe[b] / (JE_ZELLE * zellen.length), ok)']], T.jot, /J Bewerter: Mittel der besetzten Klassen/],
  ['fehlende Seite einer Klasse als 50 % gezählt: Frage 4', 'fragen.js', [['if (!(a[0] > 0 && a[breite + 1] > 0)) continue;', ''], ['summe[b] += a[1 + b] / a[0] - a[breite + 2 + b] / a[breite + 1];', 'summe[b] += (a[0] > 0 ? a[1 + b] / a[0] : 0.5) - (a[breite + 1] > 0 ? a[breite + 2 + b] / a[breite + 1] : 0.5);']], T.jot, /J Bewerter je Ziehung/],
  ['leere Klasse nur beim Bewerter weggelassen', 'fragen.js', [['aus(b, n ? summe[b] / n : null, ok)', 'aus(b, n ? summe[b] / (b ? flach.length : n) : null, ok)']], T.jot, /J Abstand je Ziehung/],
  ['in Frage 5 Besuche und Startgewicht vertauscht', 'fragen.js', [['e.kandidaten[p.gut].besuche > e.kandidaten[p.schlecht].besuche ? 1 : 0', 'e.kandidaten[p.gut].start > e.kandidaten[p.schlecht].start ? 1 : 0']], T.umgedrehtePaare, /KataGo gibt den Besuchen recht/],
  ['in Frage 5 Gleichstände mitgezählt', 'fragen.js', [['(a.start - b.start) * (a.besuche - b.besuche) < 0', '(a.start - b.start) * (a.besuche - b.besuche) <= 0']], T.umgedrehtePaare, /umgedrehte Paare: erwartet/],
  ['„ähnlich“ in 5a als entscheidbar gezählt', 'fragen.js', [['l.filter(f => mitUrteil(f) && (besser(f) || schlechter(f)))', 'l.filter(f => mitUrteil(f))']], T.grenze, /entscheidbar sind nur besser und schlechter: erwartet 99/],
  ['neue Urteile aus 5a in 5b', 'bericht.js', [['werte = F.werteAus({entscheidungen: mitPaar,', "werte = F.werteAus({entscheidungen: mitPaar.map(e => ({...e, kandidaten: [...e.kandidaten, ...Object.entries(da.get(`B ${e.id}`).neu || {}).map(([f, u]) => ({...e.kandidaten[0], feld: Number(f), kg: vz(e.amZug) * u.antwort.scoreLead, start: da.get(`B ${e.id}`).kinder.find(k => k[0] === Number(f))[1], besuche: da.get(`B ${e.id}`).wurzelkind.filter(k => k === Number(f)).length}))]})),"]], T.gueltig, /Grundmaß|5b nur aus den gelosten Kandidaten/],
  ['neue Urteile aus 5a nur in 5b', 'bericht.js', [['  return ende({umfang:', "  werte.frage5b = F.frage5b(T.ziehe(p.gruppen, konfig.ziehungen), mitPaar.map(e => F.bereite({...e, kandidaten: [...e.kandidaten, ...Object.entries(da.get(`B ${e.id}`).neu || {}).map(([f, u]) => ({...e.kandidaten[0], kg: vz(e.amZug) * u.antwort.scoreLead, start: da.get(`B ${e.id}`).kinder.find(k => k[0] === Number(f))[1], besuche: da.get(`B ${e.id}`).wurzelkind.filter(k => k === Number(f)).length}))]})));\n  return ende({umfang:"]], T.gueltig, /5b nur aus den gelosten Kandidaten/],
  ['Archivstellungen mit dem Gegner am Zug', 'plan.js', [['if (istSelbst(s) || s.amZug === s.ki) return s;', 'return s;']], T.ki, /Archivstellungen mit dem Gegner am Zug: erwartet 0/],
  ['Stellungen aus B in C1 doppelt gezählt', 'plan.js', [['lagen.map(anKi).filter(s => !inB.has(s.id))', 'lagen.map(anKi)']], T.doppelt, /jede Entscheidung einmal/],
  ['ein Veto übergangen: „uneinheitlich“', 'fragen.js', [["for (const veto of ['uneinheitlich', 'nicht prüfbar'])", "for (const veto of ['nicht prüfbar'])"]], T.veto, /Veto von B: erwartet/],
  ['ein Veto übergangen: „nicht prüfbar“', 'fragen.js', [["for (const veto of ['uneinheitlich', 'nicht prüfbar'])", "for (const veto of ['uneinheitlich'])"]], T.nichtPruefbar, /ein fehlendes Intervall ist keine Zustimmung/],
  ['ein Veto übergangen: Farben am Zug', 'fragen.js', [["['Schwarz am Zug', f => f.amZug === 1, 'Weiß am Zug', f => f.amZug === 2]", "['Schwarz am Zug', f => f.amZug > 0, 'Weiß am Zug', f => f.amZug > 0]"]], T.veto, /acht Teile: erwartet/],
  ['fehlendes Intervall als Zustimmung gewertet', 'fragen.js', [["if (!teil) return 'nicht prüfbar';", "if (!teil) return 'kein Einwand';"]], T.nichtPruefbar, /ein fehlendes Intervall ist keine Zustimmung/],
  ['Unterschied zweier Teile als Veto gewertet', 'fragen.js', [["aussagen: {'5a': lese5a(gesamt, teile)}};", "aussagen: {'5a': lese5a(gesamt, [...teile, ...unterschiede.filter(d => d.differenz && d.differenz.ci && d.differenz.ci[0] * d.differenz.ci[1] > 0).map(d => ({name: d.name, einwand: 'uneinheitlich'}))])}};"]], T.unterschied, /kein Veto und keine weitere Aussage/],
  ['Unterschied zweier Teile als Aussage gewertet', 'fragen.js', [["aussagen: {'5a': lese5a(gesamt, teile)}};", "aussagen: {'5a': lese5a(gesamt, teile), '5a Unterschied': lese5a(gesamt, [])}};"]], T.unterschied, /kein Veto und keine weitere Aussage/],
  ['Gruppen ohne verwertbare Stellung mitgezogen', 'plan.js', [['[...B, ...lagen, ...zusatz].map(s => s.gruppe)', '[...B, ...m.lagen, ...zusatz].map(s => s.gruppe)']], T.gruppen, /hat keine verwertbare Stellung und wird trotzdem gezogen/],
  ['ungültige Ziehungen weggelassen', 'statistik.js', [['Float64Array.from(ziehung, v => Number.isNaN(v) ? ersatz : v).sort()', 'Float64Array.from([...ziehung].filter(v => !Number.isNaN(v))).sort()']], T.intervall, /249 ungültige: Untergrenze/],
  ['ungültige Ziehungen durch gültige ersetzt', 'statistik.js', [['Float64Array.from(ziehung, v => Number.isNaN(v) ? ersatz : v).sort()', 'Float64Array.from(ziehung, (v, i) => Number.isNaN(v) ? ziehung[(i + 5000) % ziehung.length] : v).sort()']], T.intervall, /249 ungültige: Untergrenze/],
  ['der größte Nachahmer nur einmal statt je Ziehung bestimmt', 'fragen.js', [['(x, ...n) => x - Math.max(0, ...n)))', '(g => (x, ...n) => x - (g ? n[g - 1] : 0))((w => w.indexOf(Math.max(...w)))([0, ...nach.map(k => k.wert)]))))']], T.groesster, /D⁺ je Ziehung/],
  ['B und C1 mit verschiedenen Ziehungen', 'fragen.js', [['const m = anteilBesser(Z, vergleiche.filter(f)), anteil', "const m = anteilBesser(name === 'zusätzliches C1' ? {...Z, zahl: Z.zahl.slice().reverse()} : Z, vergleiche.filter(f)), anteil"]], T.gleicheZiehungen, /Unterschied B − C1/],
  ['ein Teil doppelt gezählt', 'engine.js', [['5 * (steine[seite] - steine[g])', '10 * (steine[seite] - steine[g])']], T.zerlegung, /ein schwarzer Stein, Schwarz/],
  ['ein Teil gar nicht gezählt', 'engine.js', [['ohneUebertragung - ohneBeides]};', '0]};']], T.zerlegung, /Regel 5: Summe der Teile/],
  ['ein Teil doppelt abgezogen: Frage 3 in C3', 'fragen.js', [['.map((v, i) => c.roll[i] - v), 0, KURZ)', '.map((v, i) => c.roll[i] - 2 * v), 0, KURZ)']], T.teile, /C3 ohne ihn/],
  ['Gleichstand als Treffer', 'fragen.js', [['treffer = d => d > 0 ? 1 : d < 0 ? 0 : 0.5', 'treffer = d => d >= 0 ? 1 : 0']], T.paare, /Gleichstand zählt halb/],
  ['Rollouts eines anderen Kandidaten: im Lauf', 'lauf.js', [['X.rollouts(E, s.id, feld, nach, st.amZug, F.LANG)', 'X.rollouts(E, s.id, zeile.kinder[0][0], X.nachKandidat(st, zeile.kinder[0][0]), st.amZug, F.LANG)']], T.engine, /Regel 4: Rollouts gehören nicht zum Kandidaten/],
  ['Rollouts eines anderen Kandidaten: im Bericht', 'bericht.js', [['heute: b.heute, teile: b.teile, roll: k.heute,', 'heute: b.heute, teile: b.teile, roll: z.kandidaten[(i + 1) % z.kandidaten.length].heute,']], T.gueltig, /gültig: erwartet \[true,\[\]\].*Regel 3/],
  ['Bootstrap über Paare statt über Gruppen', 'statistik.js', [['for (const f of faelle) { const s = spalte(Z, f.gruppe);', 'for (const [i, f] of faelle.entries()) { const s = (spalte(Z, f.gruppe) + i) % Z.breite;']], T.ziehungen, /Fälle einer Gruppe werden nicht zusammen gezogen/],
  ['Ergebniszahlen trotz ungültigem Lauf', 'bericht.js', [["von sich selbst ab');\n  if (alle.length) return ende();", "von sich selbst ab');"], ['...(alle.length ? {} : rest)', '...rest']], T.regel9, /keine Ergebniszahl/],
  ['Rohdaten trotz ungültigem Lauf', 'bericht.js', [["if (a.gueltig) L.schreibeZeilen(path.join(o.aus, 'rohdaten.jsonl.gz')", "if (lauf) L.schreibeZeilen(path.join(o.aus, 'rohdaten.jsonl.gz')"]], T.dateien, /k-commit: erwartet/],

  /* ── Weitere Regeln aus §4 und §5 ── */
  ['Nachahmer weggelassen, nur gegen null geprüft (Betrag)', 'fragen.js', [['(x, ...n) => x - Math.max(0, ...n)))', 'x => x))']], T.betrag, /^\s*B: erwartet offen, bekommen trifft zu/m],
  ['Nachahmer weggelassen, nur gegen null geprüft (Rang)', 'fragen.js', [['(x, ...n) => x - Math.max(0, ...n)))', 'x => x))']], T.rang, /^\s*B: erwartet offen, bekommen trifft zu/m],
  ['umgekehrtes Wissen übersehen', 'fragen.js', [["minus[1] < 0 ? {urteil: 'trifft zu', zusatz: ['umgekehrt']} : ", '']], T.wissen, /umgedrehtes Wissen in B/],
  ['71 besetzte Klassen reichen', 'fragen.js', [['>= 9 * JE_ZELLE * zellen.length', '>= 8 * JE_ZELLE * zellen.length']], T.besetzt, /alle Zellen: erwartet/],
  ['Klassen gelten ab 5 Paaren statt ab 5 Entscheidungen als besetzt', 'fragen.js', [['s.get(p.klasse)[p.richtig ? 0 : 1].add(p.e.id)', 's.get(p.klasse)[p.richtig ? 0 : 1].add(p)']], T.besetzt, /gezählt werden Entscheidungen, nicht Paare/],
  ['Teilwerte in 1b nach Fallzahl statt gleich gewichtet', 'statistik.js', [['(...w) => w.reduce((a, b) => a + b, 0) / w.length,', '(...w) => w.reduce((a, b, i) => a + b * masse[i].n, 0) / masse.reduce((s, m) => s + m.n, 0),']], T.teilwerte, /Teilwerte zählen gleich/],
  ['Stellungspaare nur mit dem Gewicht einer Seite gezogen', 'statistik.js', [['const g = Z.zahl[ab + a[i]] * Z.zahl[ab + b[i]];', 'const g = Z.zahl[ab + a[i]];']], T.rechnung, /Paarmittel: Ziehung/],
  ['Mindestfallzahl 100 übergangen', 'fragen.js', [['if (entscheidbar < MINDESTENS) zusatz.push', 'if (entscheidbar < 1) zusatz.push']], T.grenze, /Grenze: erwartet/],
  ['Veto schon ab 19 Fällen', 'fragen.js', [["if (n < DUENN) return 'nicht geprüft';", "if (n < DUENN - 1) return 'nicht geprüft';"]], T.veto, /19 Fälle/],
  ['Mittel in 5a nur über entscheidbare Fälle', 'fragen.js', [['const u = l.filter(mitUrteil), punkte = u.map(', 'const u = l.filter(mitUrteil), punkte = entscheidbare(l).map(']], T.auswertungen, /Mittel über alle Abweichungen/],
  ['umgedrehter Teil nur an der Differenz erkannt', 'fragen.js', [['(d, a) => d[0] > 0 && a[1] < 0.5, d => d[1] < 0)', '(d, a) => d[1] < 0, d => d[0] > 0)']], T.umgedreht, /umgedrehter Teil in B/],
  ['Aussage 5a nur aus B', 'fragen.js', [['gesamt: auswertung5a(Z, vergleiche)}', "gesamt: auswertung5a(Z, menge('B'))}"]], T.grenze, /entscheidbar sind nur besser und schlechter/],
  ['Stufen der Rollout-Kurve durch Fallzahlen ersetzt (eigener Fehler, beim Bau gefunden)', 'bericht.js', [['f2.kurve.map(k => [k.rollouts,', 'f2.kurve.map(k => [k.n,']], T.text, /Stufe 1$/m],

  /* ── Jede Gültigkeitsregel einzeln ausgebaut ── */
  ['Regel 1 ausgebaut: Kopfdateien', 'bericht.js', [['if (k[0][f] !== w) alle.push(', "if (k[0][f] !== w && ['katago', 'netz'].includes(f)) alle.push("]], T.regel1, /Regel 1: Stand: trotzdem gültig/],
  ['Regel 1 ausgebaut: Dateien aus Prüfung 2', 'plan.js', [['if (ist !== sha) throw', 'if (false) throw']], T.pruefsumme, /Prüfsumme: /],
  ['Regel 2 ausgebaut: Zahlen aus §3 und §4', 'plan.js', [['if (p.zahlen[name] !== wert) gruende.push', 'if (false) gruende.push']], T.regel2, /eine Zahl aus §3: trotzdem gültig/],
  ['Regel 2 ausgebaut: 618 mit Paar', 'bericht.js', [['if (mitPaar.length !== sollPaar)', 'if (false)']], T.regel2, /Entscheidungen mit Paar: trotzdem gültig/],
  ['Regel 3 ausgebaut', 'bericht.js', [['if (!(Math.abs(ist - soll[name][b].alle.wert) <= TOLERANZ))', 'if (false)']], T.regel3, /B heute: trotzdem gültig/],
  ['Regel 4 ausgebaut: heutiger Bewerter und Kontrolle', 'bericht.js', [['if (anders || k.fingerabdruck !== A.fingerabdruck(alt.ende))', 'if (k.fingerabdruck !== A.fingerabdruck(alt.ende))']], T.regel4, /Wert eines Rollouts: trotzdem gültig/],
  ['Regel 4 ausgebaut: alle vier Bewerter', 'bericht.js', [['if (anders || k.fingerabdruck !== A.fingerabdruck(alt.ende))', 'if (anders)']], T.regel4, /Zählvorschau eines Rollouts: trotzdem gültig/],
  ['Regel 5 ausgebaut: Rollout-Enden', 'bericht.js', [['.every(i => Z.summeStimmt({heute: k.heute[i], teile: k.teile.map(t => t[i])}))', '.every(() => true)']], T.regel5, /Teil an einem Rollout-Ende: trotzdem gültig/],
  ['Regel 5 ausgebaut: Bretter', 'bericht.js', [['else if (!Z.summeStimmt(z)) alle.push(', 'else if (false) alle.push(']], T.regel5, /Teil an einem Brett: trotzdem gültig/],
  ['Regel 6 ausgebaut: im Bericht', 'bericht.js', [['if (p.farbtausch.has(s.id) && ', 'if (false && ']], T.regel6, /ein falsches Brett: trotzdem gültig/],
  ['Regel 6 ausgebaut: im Lauf, Freiheiten ohne Rollentausch', 'engine.js', [['a[2] === -b[3] && a[3] === -b[2]', 'a[2] === -b[2] && a[3] === -b[3]']], T.zerlegung, /Regel 6: Farbtausch ergibt nicht das Erwartete/],
  ['Regel 7 ausgebaut: Zug', 'bericht.js', [['if (z.zug !== soll.zug || z.q !== soll.q)', 'if (z.q !== soll.q)']], T.regel7, /Regel 7: Zug in B: Regel 7: B \S+: gespielt ist nicht/],
  ['Regel 7 ausgebaut: Q', 'bericht.js', [['if (z.zug !== soll.zug || z.q !== soll.q)', 'if (z.zug !== soll.zug)']], T.regel7, /Q in B: trotzdem gültig/],
  ['Regel 7 ausgebaut: Folge der Simulationen', 'bericht.js', [['if (alt && !gleich(z.wurzelkind, alt.wurzelkind))', 'if (false)']], T.regel7, /Simulationen in B: trotzdem gültig/],
  ['Regel 7 ausgebaut: Startgewichte', 'bericht.js', [["if (alt && z.art === 'B' && !gleich(z.kinder, alt.kinder))", 'if (false)']], T.regel7, /Startgewicht in B: trotzdem gültig/],
  ['Regel 7 ausgebaut: fehlende Suche', 'bericht.js', [['if (!s.verschoben || z.ohneSuche !== soll.ohneSuche) alle.push(', 'if (false) alle.push(']], T.regel7, /Suche fehlt an unverschobener Stellung: trotzdem gültig/],
  ['Regel 8 ausgebaut: Prüfsummen von KataGo und Netz', 'bericht.js', [['if (k[0][f] !== w) alle.push(', "if (k[0][f] !== w && !['katago', 'netz'].includes(f)) alle.push("]], T.regel8, /Regel 8: KataGo: trotzdem gültig/],
  ['Regel 8 ausgebaut: Antwort passt nicht zur Anfrage', 'bericht.js', [['if (u.falsch) alle.push(', 'if (false) alle.push(']], T.regel8, /Antwort zu anderer Anfrage: trotzdem gültig/],
  ['Regel 8 ausgebaut: genau die fehlenden Urteile', 'bericht.js', [['if (!gleich(Object.keys(neu).map(Number)', 'if (false && !gleich(Object.keys(neu).map(Number)']], T.regel8, /Urteil zu viel: trotzdem gültig/],
  ['Regel 8 ausgebaut: 5 % Absagen', 'bericht.js', [['if (abgelehnt.length > konfig.ohneUrteil * abweichungen)', 'if (false)']], T.regel8, /zu viele Absagen: trotzdem gültig/],
  ['Regel 9 ausgebaut', 'bericht.js', [['|| !(betrag <= konfig.wiederholungPunkte)', '']], T.regel9, /zu weit weg: trotzdem gültig/],
  ['Regel 10 ausgebaut: Bewerter', 'bericht.js', [['if (!Number.isFinite(z.heute) || !alleEndlich(z.teile)) alle.push(', 'if (false) alle.push(']], T.regel10, /Regel 10: Bewerter: /],
  ['Regel 10 ausgebaut: Startgewicht', 'bericht.js', [['Number.isInteger(k[0]) && Number.isFinite(k[1])', 'Number.isInteger(k[0])']], T.regel10, /Startgewicht: Regel 7: /],
  ['Vollständigkeit ausgebaut: fremder Datensatz', 'bericht.js', [['if (!namen.has(k)) alle.push(', 'if (!namen.has(k)) void (']], T.vollstaendig, /fremder Datensatz: trotzdem gültig/],
  ['Vollständigkeit ausgebaut: doppelter Datensatz', 'bericht.js', [['else if (da.has(k)) alle.push(', 'else if (da.has(k)) void (']], T.vollstaendig, /Datensatz doppelt: trotzdem gültig/],
  ['einzelne Absagen nicht genannt', 'bericht.js', [['else abgelehnt.push(s.id); }', '}']], T.erlaubt, /eine Absage: erwartet/],

  /* ── Aus dem Review zu PR #596 (Nachtrag 2): die ersten vier blieben vorher unbemerkt ── */
  ['Review: erste 64 Rollouts achtmal wiederholt', 'lauf.js', [['heute: roll.map(x => x.wert)', 'heute: roll.map((_, j) => roll[j % 64].wert)']], T.engine, /Wert jedes der 512 Rollouts/],
  ['Review: erste 64 Rollouts achtmal wiederholt, im Bericht', 'bericht.js', [['roll: k.heute,', 'roll: k.heute.map((_, j) => k.heute[j % 64]),']], T.eingaben, /entscheidungen\.\S+\.roll\.64: erwartet/],
  ['Review: alle Startgewichte null', 'lauf.js', [['kinder: r.kinder}', 'kinder: r.kinder.map(k => [k[0], 0])}']], T.suchen, /Startgewichte: erwartet/],
  ['Review: Prüfung der Wurzelliste ausgebaut', 'bericht.js', [['if (f) alle.push(`Regel 7: ${wo}: ${f}`)', 'if (false) alle.push(`Regel 7: ${wo}: ${f}`)']], T.regel7, /alle Startgewichte in C1 null: trotzdem gültig/],
  ['Sicht der ziehenden Seite vertauscht: Rollouts ab dem 65.', 'lauf.js', [['heute: roll.map(x => x.wert)', 'heute: roll.map((x, j) => j < 64 ? x.wert : -x.wert)']], T.engine, /Wert jedes der 512 Rollouts/],
  ['Startgewichte an das falsche Wurzelkind geschrieben', 'lauf.js', [['kinder: r.kinder}', 'kinder: r.kinder.map((k, i) => [k[0], r.kinder[r.kinder.length - 1 - i][1]])}']], T.suchen, /Startgewichte: erwartet/],
  ['Regel 7 ausgebaut: doppeltes Wurzelkind', 'bericht.js', [['if (besuche.size !== z.kinder.length)', 'if (false)']], T.regel7, /Wurzelkind doppelt bei Summe 1: /],
  ['Regel 7 ausgebaut: negatives Startgewicht', 'bericht.js', [['if (z.kinder.some(k => k[1] < 0))', 'if (false)']], T.regel7, /negatives Startgewicht bei Summe 1: trotzdem gültig/],
  ['Regel 7 ausgebaut: Summe der Startgewichte', 'bericht.js', [['- 1) <= SUMME_TOLERANZ))', '- 1) <= 1e-6))']], T.regel7, /Startgewichte knapp neben 1: trotzdem gültig/],
  ['Regel 7 ausgebaut: gespielter Zug nach Besuchen', 'bericht.js', [['if (z.kinder.find(k => besuche.get(k[0]) === meiste)[0] !== z.zug)', 'if (false)']], T.regel7, /gespielter Zug ohne Besuch: trotzdem gültig/],
  ['Regel 7 aufgeweicht: bei Gleichstand gilt jedes Kind', 'bericht.js', [['if (z.kinder.find(k => besuche.get(k[0]) === meiste)[0] !== z.zug)', 'if (besuche.get(z.zug) !== meiste)']], T.regel7, /bei Gleichstand das spätere Kind gespielt: trotzdem gültig/],
  ['Regel 7 zu streng: bei Gleichstand das letzte Kind verlangt', 'bericht.js', [['if (z.kinder.find(k => besuche.get(k[0]) === meiste)[0] !== z.zug)', 'if ([...z.kinder].reverse().find(k => besuche.get(k[0]) === meiste)[0] !== z.zug)']], T.erlaubt, /bei Gleichstand der Besuche das erste Kind ist richtig/],
  ['Regel 7 ausgebaut: erste Simulation am Favoriten', 'bericht.js', [['if (z.wurzelkind[0] !== erstes)', 'if (false)']], T.regel7, /alle Startgewichte in C1 gleich: trotzdem gültig/],
  ['Regel 7 aufgeweicht: erste Simulation an irgendein größtes Startgewicht (zweites Review)', 'bericht.js', [['if (z.wurzelkind[0] !== erstes)', 'if (new Map(z.kinder).get(z.wurzelkind[0]) !== Math.max(...z.kinder.map(k => k[1])))']], T.regel7, /alle Startgewichte in C1 gleich: trotzdem gültig/],
  ['Regel 7 zu streng: erste Simulation am letzten größten Startgewicht verlangt', 'bericht.js', [['if (w > hoch) { hoch = w; erstes = feld; }', 'if (w >= hoch) { hoch = w; erstes = feld; }']], T.gueltig, /gültig: erwartet \[true,\[\]\].*Regel 7/],
  ['Regel 7 mit anderem Festwert als die Engine', 'bericht.js', [['puctC: 1.4}', 'puctC: 1.5}']], T.suchen, /Regel 7 rechnet mit den Werten der Engine/],
  ['alle Startgewichte gleich (zweites Review)', 'lauf.js', [['kinder: r.kinder}', 'kinder: r.kinder.map((k, _, l) => [k[0], 1 / l.length])}']], T.suchen, /Startgewichte: erwartet/],

  /* ── Beim Nacharbeiten gefunden: Felder zwischen Rohdaten und Auswertung, die vorher kein Test verglich ── */
  ['Rang im Los statt in der Wurzelliste', 'bericht.js', [['rang: rang.get(k.feld)', 'rang: i + 1']], T.eingaben, /\.rang: erwartet/],
  ['falsche Gruppe an den Entscheidungen', 'bericht.js', [['entscheidungen.push({id: s.id, gruppe: s.gruppe,', 'entscheidungen.push({id: s.id, gruppe: p.gruppen[0],']], T.eingaben, /entscheidungen\.\S+\.gruppe: erwartet/],
  ['falsche Quelle an den Entscheidungen', 'bericht.js', [['entscheidungen.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle,', "entscheidungen.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle === 'f' ? 'g' : s.quelle,"]], T.eingaben, /entscheidungen\.\S+\.quelle: erwartet/],
  ['falscher Zeitpunkt an den Entscheidungen', 'bericht.js', [['entscheidungen.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle, t: s.t,', 'entscheidungen.push({id: s.id, gruppe: s.gruppe, quelle: s.quelle, t: s.t === 160 ? 200 : s.t,']], T.eingaben, /entscheidungen\.\S+\.t: erwartet/],
  ['falsche Gruppe in 5a', 'bericht.js', [['vergleiche.push({id: s.id, gruppe: s.gruppe,', 'vergleiche.push({id: s.id, gruppe: p.gruppen[0],']], T.eingaben, /vergleiche\.\S+\.gruppe: erwartet/],
  ['falsche Quelle in 5a', 'bericht.js', [['quelle: s.quelle, t: s.t, amZug: s.amZug, menge,', "quelle: 's', t: s.t, amZug: s.amZug, menge,"]], T.eingaben, /vergleiche\.\S+\.quelle: erwartet/],
  ['falscher Zeitpunkt in 5a', 'bericht.js', [['quelle: s.quelle, t: s.t, amZug: s.amZug, menge,', 'quelle: s.quelle, t: 120, amZug: s.amZug, menge,']], T.eingaben, /vergleiche\.\S+\.t: erwartet/],
  ['falsche Farbe in 5a', 'bericht.js', [['quelle: s.quelle, t: s.t, amZug: s.amZug, menge,', 'quelle: s.quelle, t: s.t, amZug: 3 - s.amZug, menge,']], T.eingaben, /vergleiche\.\S+\.amZug: erwartet/]
];
if (process.argv.includes('--liste')) {
  const name = t => { const z = fs.readFileSync(SUITE, 'utf8').split('\n').find(x => x.startsWith(`test('${t}`)); return z ? /^test\('((?:[^'\\]|\\.)*)'/.exec(z)[1] : `${t}, KEIN URTEIL mit Grund und ohne Ergebniszahl`; };
  console.log(['| Eingebauter Fehler | Datei | Test, der rot wird |', '|---|---|---|', ...FEHLER.map(([f, d, , t]) => `| ${f} | \`${d}\` | ${name(t)} |`)].join('\n')); process.exit(0);
}

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'zugpaare-gegen-'));
/* Kopie des Werkzeugs mit eingebautem Fehler. Alles andere ist verlinkt: die Messlatte und die gemeinsamen Bausteine sind dieselben wie im Original. */
function kopie(nr, datei = null, aenderungen = []) {
  const a = path.join(ordner, String(nr), 'auswertung'), ziel = path.join(a, 'zugpaare'); fs.mkdirSync(ziel, {recursive: true});
  for (const d of ['bewertung-messlatte', 'endspiel']) fs.symlinkSync(path.join(WURZEL, 'auswertung', d), path.join(a, d));
  for (const f of fs.readdirSync(WERKZEUG)) fs.copyFileSync(path.join(WERKZEUG, f), path.join(ziel, f));
  if (datei) { let s = fs.readFileSync(path.join(ziel, datei), 'utf8'); for (const [alt, neu] of aenderungen) { const n = s.split(alt).length - 1; if (n !== 1) throw new Error(`Stelle ${n}-mal statt genau einmal: ${alt.slice(0, 80)}`); s = s.replace(alt, () => neu); } fs.writeFileSync(path.join(ziel, datei), s); }
  return ziel;
}
/* Lässt tests/zugpaare.js an einer Kopie laufen. Rückgabe {code, aus}. */
const laufe = (ziel, filter) => new Promise(ok => {
  const env = {...process.env, ZUGPAARE_WERKZEUG: ziel, TEST_FILTER: filter}; delete env.TESTS_UEBERSPRUNGEN;
  const k = spawn(process.execPath, [SUITE], {env, stdio: ['ignore', 'pipe', 'pipe']}); let aus = ''; for (const s of [k.stdout, k.stderr]) s.on('data', d => { aus += d; }); k.on('close', code => ok({code, aus}));
});
/* Höchstens so viele Läufe zugleich, wie der Rechner Kerne hat */
async function alle(auftraege) { const aus = new Array(auftraege.length); let i = 0; await Promise.all(Array.from({length: Math.max(1, os.cpus().length)}, async () => { while (i < auftraege.length) { const n = i++; aus[n] = await auftraege[n](); } })); return aus; }

const engineDa = !!engineDatei(M.STAND), OHNE = {skip: `Commit ${M.STAND.slice(0, 12)} nicht verfügbar (flacher Klon)`}, BRAUCHT_ENGINE = new Set([T.zerlegung, T.engine]), tests = [...new Set(FEHLER.map(f => f[3]))].filter(t => engineDa || !BRAUCHT_ENGINE.has(t)), wahl = process.env.TEST_FILTER;
let ergebnis = null;
const rechne = () => ergebnis || (ergebnis = (async () => {
  const gut = kopie('gut'), l = FEHLER.map((f, i) => [f, i]).filter(([f]) => engineDa || !BRAUCHT_ENGINE.has(f[3])).filter(([f]) => !wahl || `Fehler gefunden: ${f[0]}`.toLowerCase().includes(wahl.toLowerCase()));
  const r = await alle([...tests.map(t => () => laufe(gut, t)), ...l.map(([f, i]) => async () => { let ziel; try { ziel = kopie(i, f[1], f[2]); } catch (e) { return {bau: e.message}; } return laufe(ziel, f[3]); })]);
  return {gut: new Map(tests.map((t, i) => [t, r[i]])), schlecht: new Map(l.map(([, i], j) => [i, r[tests.length + j]]))};
})());

test('Kontrolle: ohne eingebauten Fehler ist jeder dieser Tests an der Kopie grün und wählt genau einen Test', async () => {
  const {gut} = await rechne(); for (const [t, r] of gut) pruefe(r.code === 0 && /\n {2}1 bestanden · 0 fehlgeschlagen\n/.test(r.aus), `${t}: Exit ${r.code}\n${r.aus.slice(0, 600)}`);
});
FEHLER.forEach(([fehler, , , t, muster], i) => test(`Fehler gefunden: ${fehler}`, async () => {
  if (BRAUCHT_ENGINE.has(t) && !braucht('GIT_ENGINE', engineDa, `Commit ${M.STAND.slice(0, 12)} fehlt im Git-Objektspeicher (flacher Klon?)`)) return OHNE;
  const r = (await rechne()).schlecht.get(i); pruefe(!r.bau, r.bau); pruefeGleich(r.code, 1, `Test „${t} …“ bleibt grün, Exit`); pruefe(/\n {2}0 bestanden · 1 fehlgeschlagen\n/.test(r.aus), `nicht genau ein roter Test: ${r.aus.slice(-300)}`);
  const meldung = r.aus.split(/\n {2}✗ {2}[^\n]*\n/)[1].split('\n\n')[0]; pruefe(muster.test(meldung), `rot aus dem falschen Grund: ${meldung.trim().slice(0, 400)}`);
}));

laufeTests('Zugpaar-Diagnose: Gegenproben').then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
