// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* Endspiel-Nachbewertung (docs/endspiel-nachbewertung-vorabfestlegung.md), Werkzeug auswertung/endspiel-nachbewertung/lauf.js, an der index.html des Messstands
   8555d646 (per git show), ohne GNU Go, ohne Lauf über die Stichprobe:
     1. Material und Teilung (§3): 160 Partien, 4 800 Stellungen, Zugfolge und gespielter Zug stimmen; 20 + 20 je Archiv nach ganzen Partien, deterministisch.
     2. Aufbau aus der Zugfolge (§3): Verstöße (besetzter Punkt, Ko, Selbstmord, Zug ≠ gespielt) sind Datenfehler.
     3. Messanker (§4, §9): greifen genau einmal, index.html bleibt unverändert, fehlender Anker bricht ab; Standardwerte werden geprüft.
     4. Zugkontext (§2, §4): archivierter Pass erreicht den Netzpfad als −1, im Antwortaufruf c und −1; ohne zugKontext ein anderer Wert; extra enthält nur zugKontext.
     5. Antwort und Pass (§4): höchstes Startgewicht, Gleichstand früherer Platz; ausdrückliches pass → Bewertung nach c; sonstige Rückgabe (resign) → Fehler, kein Pass.
     6. Wiederholbarkeit (§8): zweimal gerechnet bitgleich.
     7. Auswertung (§7), Bericht und Gültigkeit (§8), Workflow.
   Aufruf:  node tests/endspiel-nachbewertung.js */
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich: gleich, laufeTests, MESSSTAND, engineOderSkip} = require('./rahmen');
const pruefeGleich = (a, b, w) => gleich(JSON.stringify(a), JSON.stringify(b), w);   /* auch für Felder und Objekte */
const T = require('../auswertung/endspiel-nachbewertung/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const eng = engineOderSkip(MESSSTAND.endspielNachbewertung);
const skip = eng.skip ? {skip: eng.skip} : null;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nachbewertung-'));
let _E = null; const E = () => (_E = _E || T.ladeEngine(eng.datei));
const archive = {}; const arch = n => (archive[n] = archive[n] || T.ladeArchiv(n));
const stellung = (name, nr, mc) => { const p = arch(name).find(x => x.nr === nr); return T.rekonstruiere(E(), p, new Set([mc])).get(mc); };
/* Messankerlauf mit eingeschleustem Verhalten: die n-te Anfrage (1 = Baseline) liefert `fake` statt der Engine */
function mitFalschung(n, fake, fn) {
  const e = E(), orig = e.getAIMove; let k = 0; const gesehen = [];
  e.getAIMove = (...a) => { k++; gesehen.push(a[9]); return k === n ? fake : orig(...a); };
  try { return fn(gesehen); } finally { e.getAIMove = orig; }
}

test('Material und Teilung: 160 Partien, 4 800 Stellungen, Zugfolge = gespielt; 20 + 20 je Archiv, deterministisch, ganze Partien', () => {
  if (skip) return skip;
  let n = 0, st = 0; const alle = [];
  for (const name of Object.keys(T.ARCHIVE)) {
    const ps = arch(name); n += ps.length; alle.push(...ps);
    for (const p of ps) for (const s of p.stellungen) { st++; pruefeGleich(L.vonGtp(p.zuege[s.mc]), s.gespielt, `${name} ${p.nr} mc ${s.mc}`); }
    const t = T.teilung(ps), u = T.teilung([...ps].reverse());
    pruefeGleich([t.entwicklung.length, t.pruefsatz.length], [20, 20], `${name}: 20 + 20`);
    pruefeGleich(t.pruefsatz.map(p => p.nr), u.pruefsatz.map(p => p.nr), `${name}: unabhängig von der Eingabereihenfolge`);
    const e = new Set(t.entwicklung.map(p => p.nr));
    pruefe(t.pruefsatz.every(p => !e.has(p.nr)), `${name}: keine Partie in beiden Teilen`);
  }
  pruefeGleich([n, st], [160, 4800], '160 Partien, 4 800 Stellungen');
  const h = p => crypto.createHash('sha256').update(`${p.archiv}/${p.nr}/${p.seed}`).digest('hex');
  const t = T.teilung(arch('leeres-brett-g-D')), hs = [...t.entwicklung, ...t.pruefsatz].map(h);
  pruefe(hs.every((x, i) => i === 0 || hs[i - 1] < x), 'die Teilung folgt der Hash-Reihenfolge von archiv/nr/seed');
});

test('Aufbau aus der Zugfolge: gebaute Verstöße sind Datenfehler (besetzt, Ko, Selbstmord, Zug ≠ gespielt)', () => {
  if (skip) return skip;
  const idx = (x, y) => y * 19 + x, g = i => L.zuGtp(i);
  const p = (zuege, stellungen) => ({archiv: 'künstlich', nr: 1, seed: 1, wirFarbe: 'S', vorgabe: 0, ki: {mctsFixedSims: 120, resignEnabled: 0}, zuege, stellungen});
  const wirft = (pp, mc, teil) => { try { T.rekonstruiere(E(), pp, new Set([mc])); return null; } catch (e) { return e.daten && e.message.includes(teil) ? 'ok' : 'falsch: ' + e.message; } };
  pruefeGleich(wirft(p([g(idx(3, 3)), g(idx(3, 3)), g(idx(5, 5))], [{mc: 2, g: -1, gespielt: idx(5, 5)}]), 2, 'besetzt'), 'ok', 'besetzter Punkt');
  /* Ko: S (2,1) schlägt (1,1) und hinterlässt ein Ko; W schlägt sofort zurück (mc 9) */
  const koZuege = [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2], [2, 2], [10, 10], [3, 1], [2, 1], [1, 1]].map(([x, y]) => g(idx(x, y)));
  pruefeGleich(wirft(p([...koZuege, g(idx(12, 12))], [{mc: 10, g: -1, gespielt: idx(12, 12)}]), 10, 'Ko-Punkt'), 'ok', 'der Rückschlag ins Ko ist ein Datenfehler');
  pruefe(T.rekonstruiere(E(), p(koZuege.slice(0, 9).concat([g(idx(12, 12))]), [{mc: 9, g: -1, gespielt: idx(12, 12)}]), new Set([9])).get(9).ko === idx(1, 1), 'Gegenprobe: nach dem Schlag steht der Ko-Punkt (1,1) im Zustand');
  /* Selbstmord: W setzt auf (1,1), von vier schwarzen Steinen umstellt (mc 7), die Stellung liegt später (mc 8) */
  const suizid = [[0, 1], [5, 5], [1, 0], [6, 6], [2, 1], [7, 7], [1, 2], [1, 1], [10, 10]].map(([x, y]) => g(idx(x, y)));
  pruefeGleich(wirft(p(suizid, [{mc: 8, g: -1, gespielt: idx(10, 10)}]), 8, 'Selbstmord'), 'ok', 'Selbstmord');
  pruefeGleich(wirft(p([g(idx(3, 3)), g(idx(4, 4)), g(idx(5, 5))], [{mc: 2, g: -1, gespielt: idx(6, 6)}]), 2, 'weichen ab'), 'ok', 'gespielt weicht von der Zugfolge ab');
  /* Nicht legaler Orakelzug: betrifft nur seine Stellung, die andere Stellung derselben Partie bleibt */
  const zwei = p([g(idx(3, 3)), g(idx(4, 4)), g(idx(5, 5)), g(idx(6, 6)), g(idx(7, 7))], [{mc: 2, g: idx(3, 3), gespielt: idx(5, 5)}, {mc: 4, g: idx(9, 9), gespielt: idx(7, 7)}]);
  const m = T.rekonstruiere(E(), zwei, new Set([2, 4]));
  pruefe(/Orakelzug .* nicht legal/.test(m.get(2).datenfehler || '') && m.get(4).datenfehler === null, 'Orakelzug auf besetztem Punkt: Datenfehler nur dieser Stellung');
  pruefe(T.bewerte(E(), m.get(2), {suche: false}).art === 'fehler', 'diese Stellung wird als Fehler geschrieben, ohne Engine-Aufruf');
});

test('Messanker: genau einmal je Anker, index.html bleibt unverändert, fehlender Anker bricht ab, Standardwerte werden geprüft', () => {
  if (skip) return skip;
  const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  const vorher = sha(eng.datei), repo = sha(path.join(__dirname, '..', 'index.html'));
  pruefe(T.ladeEngine(eng.datei) === E(), 'dieselbe Datei liefert dieselbe Engine (ein Stand je Prozess)');
  pruefeGleich(sha(eng.datei), vorher, 'Engine-Datei des Messstands unverändert');
  pruefeGleich(sha(path.join(__dirname, '..', 'index.html')), repo, 'index.html der Arbeitskopie unverändert');
  const html = fs.readFileSync(eng.datei, 'utf8'), ohne = path.join(tmp, 'ohne-anker.html');
  pruefeGleich(html.split('  if (!root.kids.length) return null;').length - 1, 1, 'der Wurzel-Anker kommt im Messstand genau einmal vor');
  fs.writeFileSync(ohne, html.replace('  if (!root.kids.length) return null;', '  if (!root.kids.length) { return null; }'));
  let fehler = null; try { T.ladeEngine(ohne); } catch (e) { fehler = e; }
  pruefe(fehler && fehler.daten && /Messanker 0×/.test(fehler.message), 'fehlender Anker: Abbruch mit Meldung (' + (fehler && fehler.message) + ')');
  const e = E(), ki = {mctsFixedSims: 120, resignEnabled: 0};
  T.pruefeStandard(e, ki);
  for (const k of ['passNachGegnerpass', 'musterAnkerPass', 'resignKomi']) {
    const alt = e.STANDARD[k]; let w = null;
    e.STANDARD[k] = 1;
    try { T.pruefeStandard(e, ki); } catch (x) { w = x; } finally { e.STANDARD[k] = alt; }
    pruefe(w && w.daten && w.message.includes(k), `${k} = 1: Abbruch`);
  }
  const zweiter = path.join(tmp, 'zweiter-stand.html');
  fs.writeFileSync(zweiter, html + '\n<!-- anderer Stand -->');
  let w3 = null; try { T.ladeEngine(zweiter); } catch (x) { w3 = x; }
  pruefe(w3 && w3.daten && /ein Stand je Prozess/.test(w3.message), 'ein zweiter Stand im selben Prozess wird abgelehnt');
  let w2 = null; try { T.pruefeStandard(e, {mctsFixedSims: 60, resignEnabled: 0}); } catch (x) { w2 = x; }
  pruefe(w2 && w2.daten, 'andere ki-Werte der Partie: Abbruch');
});

test('Zugkontext: archivierter Pass erreicht den Netzpfad als −1; im Antwortaufruf c und −1; ohne zugKontext ein anderer Wert; extra nur mit zugKontext', () => {
  if (skip) return skip;
  const st = stellung('leeres-brett-g-D', 60, 180), e = E();
  pruefeGleich(st.zk.gegnerzug, -1, 'in dieser Stellung war der letzte Gegnerzug ein Pass');
  pruefe(st.zk.eigenerVorzug >= 0 && st.last !== st.zk.gegnerzug, 'der eigene Vorzug ist ein Stein, lastMove ist der letzte gesetzte Stein');
  const a1 = T.aufruf(e, st, 'k');
  pruefeGleich(a1.art, 'wurzel', 'Baseline erreicht die Wurzel');
  pruefeGleich(a1.netz, {letzt: -1, vorletzt: st.zk.eigenerVorzug, mitKontext: true}, 'Netzpfad: letzter Zug −1 (Pass), Vorzug aus der Zugfolge');
  const ohne = T.aufruf(e, st, 'k', {ohneKontext: true});
  pruefe(ohne.netz && ohne.netz.mitKontext === false && ohne.netz.letzt !== -1, 'Gegenprobe: ohne zugKontext bekommt der Netzpfad einen anderen letzten Zug (' + (ohne.netz && ohne.netz.letzt) + '), der Test kann anschlagen');
  const z = mitFalschung(0, null, gesehen => {
    const r = T.bewerte(e, st, {suche: false});
    pruefe(gesehen.length === 1 + r.kids.length, 'ein Aufruf für die Baseline und je einer für die Antworten (' + gesehen.length + ')');
    pruefe(gesehen.every(x => x && JSON.stringify(Object.keys(x)) === '["zugKontext"]'), 'extra enthält in allen Aufrufen nur zugKontext (kein Komi, wertung, gegnerPasste, kandidatenOrakel)');
    return r;
  });
  const c = z.kids[0][0], an = z.antworten[c];
  pruefeGleich(an.netz, {letzt: c, vorletzt: -1, mitKontext: true}, 'Antwortaufruf: letzter Zug = Kandidat c, eigener Vorzug = archivierter Pass (−1)');
  pruefeGleich(Object.keys(z.antworten).length, z.kids.length, 'für jedes Kind eine Antwort');
});

test('Antwortwahl: höchstes Startgewicht, bei exakter Gleichheit die frühere Listenposition', () => {
  pruefeGleich(T.waehleAntwort([[5, 0.1], [7, 0.4], [9, 0.4], [3, 0.1]]), 7, 'Gleichstand: früherer Platz');
  pruefeGleich(T.waehleAntwort([[5, 0.5], [7, 0.4]]), 5, 'Spitze');
  pruefeGleich(T.pruefeGewichte([[1, 0.5], [2, 0.5]]), null, 'Summe 1');
  pruefe(T.pruefeGewichte([[1, 0.5], [2, NaN]]) !== null && T.pruefeGewichte([[1, 0.5]]) !== null && T.pruefeGewichte([]) !== null, 'NaN, Summe ≠ 1, leer: Fehler');
});

test('Pass und Fehler: ausdrückliches pass → Bewertung nach c; resign oder Stein ohne Wurzel → Fehler, nie ein Pass; Baseline-pass → keine Wurzel', () => {
  if (skip) return skip;
  const st = stellung('leeres-brett-g-D', 60, 180), e = E();
  const pass = mitFalschung(2, {type: 'pass', info: 'Pass — Test'}, () => T.bewerte(e, st, {suche: false}));
  const c0 = pass.kids[0][0];
  pruefeGleich(pass.antworten[c0], {art: 'pass', grund: 'Pass — Test'}, 'ausdrückliches pass der Antwort wird als Pass gewertet, mit Grund');
  pruefe(Number.isFinite(pass.d[c0]) && pass.art === 'wurzel', 'der Nachwert liegt vor (Brett nach c)');
  const resign = mitFalschung(2, {type: 'resign', info: 'Aufgabe — Test'}, () => T.bewerte(e, st, {suche: false}));
  pruefe(resign.art === 'fehler' && /resign/.test(resign.grund) && /Test/.test(resign.grund) && resign.d[c0] === undefined, 'resign bei Aufgabe aus: Fehler mit Grund, kein Nachwert, kein Pass');
  const stein = mitFalschung(2, {type: 'stone', x: 1, y: 1}, () => T.bewerte(e, st, {suche: false}));
  pruefe(stein.art === 'fehler' && /stone/.test(stein.grund), 'ein Stein ohne Wurzel ist ein Fehler');
  const keine = mitFalschung(1, {type: 'pass', info: 'Pass — keine Züge'}, () => T.bewerte(e, st, {suche: false}));
  pruefe(keine.art === 'keine-wurzel' && keine.orakel === 'keineWurzel' && /keine Züge/.test(keine.grund), 'Baseline-pass: keine Wurzel, getrennt gezählt');
  const baseResign = mitFalschung(1, {type: 'resign', info: 'x'}, () => T.bewerte(e, st, {suche: false}));
  pruefeGleich(baseResign.art, 'fehler', 'resign in der Baseline ist ein Fehler, keine „keine Wurzel“');
});

test('Wiederholbarkeit: dieselbe Stellung zweimal gerechnet ist bitgleich; Orakelfälle werden getrennt benannt', () => {
  if (skip) return skip;
  /* Im Lauf und in der Wiederholung gehen einer Stellung andere Aufrufe voraus (im Lauf auch eine volle Suche): das darf nichts ändern */
  const st = stellung('muster-ohne-vorgabe-g-D', 108, 180);
  const a = T.bewerte(E(), st, {suche: true});
  T.bewerte(E(), stellung('leeres-brett-g-D', 60, 180), {suche: true});
  const b = T.bewerte(E(), stellung('muster-ohne-vorgabe-g-D', 108, 180), {suche: false});
  pruefeGleich(T.kern(a), T.kern(b), 'Kinder, Startgewichte, Netzwerte, Antworten, Nachwerte und neue Rangfolge bitgleich, auch mit anderem Vorgänger und ohne Suche dazwischen');
  pruefe(['drin', 'fehlt', 'gnugoPasst'].includes(a.orakel), 'Orakelfall: ' + a.orakel);
  pruefeGleich(a.basis.length, a.neu.length, 'Baseline und neue Rangfolge enthalten dieselben Kinder');
  pruefeGleich([...a.basis].sort().join(), [...a.neu].sort().join(), 'dieselbe Menge');
});

test('Auswertung: Richtung, Partieebene, Ausgangsrang, Verdrängung und Lesart an gebauten Zeilen', () => {
  const z = (nr, rangAlt, rangNeu, extra = {}) => ({archiv: nr > 5 ? 'fuego-siege-D' : 'leeres-brett-g-D', nr, mc: 100, art: 'wurzel', orakel: 'drin', g: 1, gespielt: 2, rangAlt, rangNeu,
    basis: [2, 1, 3], neu: rangNeu === 1 ? [1, 2, 3] : [2, 1, 3], d: {1: 1, 2: 0, 3: -1}, antworten: {1: {art: 'zug'}, 2: {art: 'pass', grund: 'x'}}, zeitMs: {basis: 1, nach: 2, suche: 4}, ...extra});
  const zeilen = [];
  for (let nr = 1; nr <= 10; nr++) zeilen.push(z(nr, 3, 1), z(nr, 5, 4));      /* je Partie nur Aufstiege */
  const a = T.auswerte(zeilen);
  pruefeGleich(a.stellungsebene.auf, 20, '20 Aufstiege'); pruefeGleich(a.primaer.positiv, 10, '10 Partien positiv');
  pruefe(a.primaer.urteil === 'positiv' && a.primaer.p < 0.05, 'positiv bei p < 0,05 (' + a.primaer.p + ')');
  pruefeGleich(a.primaerOhneFuego.positiv, 5, 'ohne fuego-siege-D 5 Partien');
  pruefeGleich(a.primaerOhneFuego.urteil, 'kein nachgewiesener Unterschied', '5 gegen 0: p = 0,0625, nicht signifikant');
  pruefeGleich(T.richtung({rangAlt: 1, rangNeu: 1}) + T.richtung({rangAlt: 1, rangNeu: 3}) + T.richtung({rangAlt: 3, rangNeu: 1}), 'gleichabauf', 'gleich, ab, auf');
  const b = T.auswerte([z(1, 1, 3), z(2, 1, 1), z(3, 9, 9), z(4, 16, 12)]);
  pruefeGleich(b.nachAusgangsrang['1'], {auf: 0, gleich: 1, ab: 1}, 'Ausgangsrang 1: nur gleich oder ab');
  pruefeGleich(b.nachAusgangsrang['9–16'], {auf: 1, gleich: 1, ab: 0}, 'Ausgangsrang 9–16');
  pruefeGleich(b.nachwert.passAntworten, {x: 4}, 'Pass-Antworten nach Grund');
  pruefeGleich(T.partieTest([]).urteil, 'kein nachgewiesener Unterschied', 'leer: kein Urteil');
  pruefeGleich([T.prP(9.09506305518594e-06), T.prP(9.021490107130752e-05), T.prP(7.5e-16), T.prP(0.0625), T.prP(0.03), T.prP(1)], ['9,1 · 10⁻⁶', '9,0 · 10⁻⁵', '7,5 · 10⁻¹⁶', '0,0625', '0,03', '1'],
    'p-Werte: klein wissenschaftlich, nie als 0 (Prüfsatz-Bericht zeigte „0.0000“)');
});

test('Bericht: ohne Rohdaten ungültig (rot), mit Grund; Aufruf verlangt die volle Commit-SHA', () => {
  if (skip) return skip;
  const roh = path.join(tmp, 'roh'), aus = path.join(tmp, 'aus'); fs.mkdirSync(roh, {recursive: true});
  fs.writeFileSync(path.join(tmp, 'wdh.jsonl'), '');
  const lauf = (commit) => spawnSync(process.execPath, [path.join(__dirname, '..', 'auswertung', 'endspiel-nachbewertung', 'lauf.js'), 'bericht', '--html', eng.datei, '--commit', commit,
    '--roh', roh, '--wiederholung', path.join(tmp, 'wdh.jsonl'), '--aus', aus], {encoding: 'utf8'});
  const r = lauf(MESSSTAND.endspielNachbewertung);
  pruefeGleich(r.status, 1, 'ungültig heißt Exit 1');
  pruefe(/UNGÜLTIG/.test(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8')) && JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8')).gueltig === false, 'Bericht und Ergebnis sagen ungültig, kein Urteil');
  const kurz = lauf(MESSSTAND.endspielNachbewertung.slice(0, 8));
  pruefe(kurz.status !== 0 && /40-stellige/.test(kurz.stderr), 'kurze SHA wird abgelehnt');
  const falsch = lauf('0'.repeat(40));
  pruefe(falsch.status !== 0 && /Messstand ist/.test(falsch.stderr), 'anderer Commit wird abgelehnt');
});

test('Bericht mit vollständigen Rohdaten: gültig mit Lesart; abweichende Wiederholung, Partie aus dem Entwicklungsteil oder fremder Commit machen ihn ungültig', () => {
  if (skip) return skip;
  const htmlSha = crypto.createHash('sha256').update(fs.readFileSync(eng.datei)).digest('hex'), commit = MESSSTAND.endspielNachbewertung;
  const t = T.alleTeilungen(), zeilen = [];
  for (const p of t.pruefsatz) for (const s of p.stellungen)   /* gebaut: der Orakelzug (2) steigt überall von Rang 2 auf Rang 1 */
    zeilen.push({archiv: p.archiv, nr: p.nr, mc: s.mc, art: 'wurzel', orakel: 'drin', g: 2, gespielt: 1, rangAlt: 2, rangNeu: 1, kids: [[1, 0.5], [2, 0.5]], netz: null,
                 basis: [1, 2], neu: [2, 1], d: {1: 0, 2: 1}, antworten: {1: {art: 'zug', idx: 3, netz: null}, 2: {art: 'pass', grund: 'x'}}, zeitMs: {basis: 1, nach: 2, suche: 3}, commit, htmlSha});
  const fall = (name, zs, wdh) => {
    const d = path.join(tmp, 'b-' + name); fs.mkdirSync(path.join(d, 'roh'), {recursive: true});
    fs.writeFileSync(path.join(d, 'roh', 'pruefsatz-a.jsonl'), zs.map(z => JSON.stringify(z)).join('\n') + '\n');
    fs.writeFileSync(path.join(d, 'wdh.jsonl'), wdh.map(z => JSON.stringify(z)).join('\n') + '\n');
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'auswertung', 'endspiel-nachbewertung', 'lauf.js'), 'bericht', '--html', eng.datei, '--commit', commit,
      '--roh', path.join(d, 'roh'), '--wiederholung', path.join(d, 'wdh.jsonl'), '--aus', path.join(d, 'aus')], {encoding: 'utf8'});
    return {status: r.status, erg: JSON.parse(fs.readFileSync(path.join(d, 'aus', 'ergebnis.json'), 'utf8')), md: fs.readFileSync(path.join(d, 'aus', 'bericht.md'), 'utf8')};
  };
  const wdh = T.waehleWiederholung(zeilen);
  pruefeGleich(wdh.length, T.WIEDERHOLUNGEN, '20 Stellungen für die Wiederholung');
  const gut = fall('gut', zeilen, wdh);
  pruefe(gut.status === 0 && gut.erg.gueltig === true && /Gültigkeit: gültig/.test(gut.md), 'vollständig und bitgleich: gültig (' + gut.erg.gruende.join('; ') + ')');
  pruefe(gut.erg.auswertung.primaer.urteil === 'positiv' && gut.erg.auswertung.primaer.positiv === 80, 'Lesart positiv, 80 Partien mit Aufstieg');
  const abw = fall('abw', zeilen, wdh.map((z, i) => i === 0 ? {...z, d: {1: 1, 2: 0}} : z));
  pruefe(abw.status === 1 && abw.erg.gruende.some(g => /nicht bitgleich/.test(g)), 'eine abweichende Wiederholung: ungültig, rot');
  const e = t.entwicklung[0], fremd = fall('entw', [...zeilen, {...zeilen[0], nr: e.nr, archiv: e.archiv, mc: e.stellungen[0].mc}], wdh);
  pruefe(fremd.status === 1 && fremd.erg.gruende.some(g => /Entwicklungsteil/.test(g)), 'eine Partie aus dem Entwicklungsteil: ungültig');
  const commitFalsch = fall('commit', zeilen.map((z, i) => i === 5 ? {...z, commit: '1'.repeat(40)} : z), wdh);
  pruefe(commitFalsch.status === 1 && commitFalsch.erg.gruende.some(g => /Messstand/.test(g)), 'eine Zeile mit anderem Commit: ungültig');
  const luecke = fall('luecke', zeilen.slice(0, Math.floor(zeilen.length * 0.9)), wdh.filter(w => zeilen.slice(0, Math.floor(zeilen.length * 0.9)).includes(w)));
  pruefe(luecke.status === 1 && luecke.erg.gruende.some(g => /ausgewertet/.test(g)), 'weniger als 95 % ausgewertet: ungültig');
});

test('Workflow: nur workflow_dispatch von main, nennt keine einzelne Testdatei', () => {
  const f = path.join(__dirname, '..', '.github', 'workflows', 'endspiel-nachbewertung.yml');
  pruefe(fs.existsSync(f), 'Workflow vorhanden');
  const y = fs.readFileSync(f, 'utf8');
  pruefe(/workflow_dispatch:/.test(y) && !/\n\s+(push|pull_request|schedule):/.test(y), 'nur workflow_dispatch');
  const jobs = (y.match(/\n    runs-on:/g) || []).length, auf = (y.match(/\n    if: .*github\.ref == 'refs\/heads\/main'/g) || []).length;
  pruefe(jobs >= 3 && auf === jobs, `jeder der ${jobs} Jobs nur auf main (${auf})`);
  pruefe(!/tests\/[a-z0-9-]+\.js/.test(y), 'keine einzelne Testdatei');
});

laufeTests('Endspiel-Nachbewertung').then(ok => process.exit(ok ? 0 : 1));
