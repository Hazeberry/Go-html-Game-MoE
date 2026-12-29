// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* Schalter resignKomi (docs/komi-aufgabe-schalter-vorabfestlegung.md §6): Im Zweig „alle legalen Züge todgeboren“ gibt die KI nur auf, wenn sie auch mit dem
   eingestellten Komi hinten liegt. Nur künstliche Stellungen (tests/resign-komi-stellungen.js), keine Partie, keine Messung.
     1. Prüffunktion aufgabeKomiAus: Komi 0 ist gültig; fehlend, NaN, unendlich, Zeichenkette und Territory sind es nicht.
     2. Weiß-Fälle und Grenzen: Komi 0 und 4,5 Aufgabe, 5 (Gleichstand), 5,5 und 7,5 Pass mit Zusatz; mit Schalter aus immer Aufgabe.
     3. Schwarz-Fälle: Schwarz hinten ohne Komi gibt unabhängig vom Komi auf; Schwarz (und Weiß), die ohne Komi um 5 führen, geben nie auf (Grenze des Eingriffs).
     4. Fehlende Angabe: bisheriges Verhalten auch mit Schalter an.
     5. Keine Übernahme des Komis vom vorigen Aufruf.
     6. Serie und Passgrund: Die Serie zählt weiter, der Zusatz steht nur im Pass, den allein die Komiprüfung verhindert hat.
     7. Ausgeschaltet: auf den geprüften Stellungen identisch zum Stand vor der Änderung (eigener Prozess); PARAMS_DEFAULT nur um resignKomi erweitert.
        Ohne Angabe gilt der Standard 1: dieselben Entscheidungen wie mit ausdrücklicher 1.
     8. Harness: bricht bei ausdrücklichem resignKomi=1 ab, läuft ohne Angabe trotz Standard 1 durch. Im Paarmodus ist der Wert in der
        Paareröffnung und in den Partien wirksam 0 (mitgelesen bei jedem Aufruf von getAIMove).
     9. Negatives Komi (nur über GTP möglich): Dort schränkt die Regel die Aufgabe von Schwarz ein.
   Aufruf:  node tests/resign-komi.js */
const fs = require('fs'), os = require('os'), path = require('path'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, engineOderSkip} = require('./rahmen');
const R = require('./resign-komi-stellungen');

/* Stand vor der Änderung: Merge von #492, letzter Stand von main vor resignKomi */
const VORHER = 'ff34a942aad8376bf30cdfad67847f1147e9038d';
const E = ladeKI({mitNetz: false});
const st = Object.fromEntries(R.stellungen(E).map(s => [s.name, s]));
const W5 = st['Weiß 5 hinten'], W1 = st['Weiß 1 hinten'], S5 = st['Schwarz 5 hinten (farbvertauscht)'], S1 = st['Schwarz 1 hinten (farbvertauscht)'];
const WV5 = st['Weiß 5 vorn'], SV5 = st['Schwarz 5 vorn (farbvertauscht)'];
const extra = komi => ({komi, wertung: 'flaeche', gegnerPasste: false});
const entscheide = (s, ex) => E.getAIMove(s.board, s.farbe, new Set(), {1: 0, 2: 0}, 100, 'easy', 1, null, -1, ex);
/* Eine Stellung, in der nicht alle Züge todgeboren sind, setzt die Serie zurück (leeres Brett: Stufe leicht, kein Aufwand) */
const serieZuruecksetzen = () => { E.getAIMove(new Uint8Array(361), 1, new Set(), {1: 0, 2: 0}, 100, 'easy', 1, null, -1, undefined); };
const mitSchalter = (wert, serie, fn) => {
  const a = E.PARAMS.resignKomi, b = E.PARAMS.resignAllDeadStreak;
  E.PARAMS.resignKomi = wert; E.PARAMS.resignAllDeadStreak = serie;
  try { return fn(); } finally { E.PARAMS.resignKomi = a; E.PARAMS.resignAllDeadStreak = b; }
};

test('Die Stellungen sind wie vorgesehen: Rückstand 5 und 1 (Rohfläche), alle legalen Züge der ziehenden Farbe todgeboren', () => {
  pruefeGleich(Object.keys(st).length, 6, 'sechs Stellungen');
  for (const s of Object.values(st)) {
    const legal = E.getLegalMoves(s.board, s.farbe, new Set(), null), ep = E.bensonClassify(s.board);
    pruefe(legal.length > 0 && legal.every(m => E._bnBornDead[s.farbe][m.idx] === ep), `${s.name}: ${legal.length} legale Züge, alle todgeboren`);
  }
  pruefe(R.rueckstand(E, W5.board, 2) === 5 && R.rueckstand(E, W1.board, 2) === 1 && R.rueckstand(E, S5.board, 1) === 5 && R.rueckstand(E, S1.board, 1) === 1, 'Rückstand 5, 1, 5, 1');
  pruefe(R.rueckstand(E, WV5.board, 2) === -5 && R.rueckstand(E, SV5.board, 1) === -5, 'Weiß und Schwarz führen ohne Komi um 5 (Rückstand −5)');
  pruefeGleich(E.PARAMS_DEFAULT.resignKomi, 1, 'Standard 1 (docs/resign-komi-aktivierung-vorabfestlegung.md)');
});

test('aufgabeKomiAus: Komi 0 ist gültig; fehlende Angabe, NaN, unendlich, Zeichenkette und Territory sind es nicht', () => {
  const f = E.aufgabeKomiAus;
  pruefe(f({komi: 0, wertung: 'flaeche'}) === 0 && f({komi: 0}) === 0, 'Komi 0 bleibt 0 (nicht „fehlt“)');
  pruefe(f({komi: 7.5}) === 7.5 && f({komi: -3, wertung: 'flaeche'}) === -3 && f({komi: 5.5, wertung: 'area'}) === 5.5, 'endliche Zahlen, auch negativ');
  for (const [name, ex] of [['undefined', undefined], ['null', null], ['leer', {}], ['NaN', {komi: NaN}], ['Infinity', {komi: Infinity}], ['−Infinity', {komi: -Infinity}], ['Zeichenkette', {komi: '7.5'}], ['null als Komi', {komi: null}], ['Territory', {komi: 7.5, wertung: 'territory'}]])
    pruefeGleich(f(ex), null, `${name}: bisheriges Verhalten (null)`);
});

test('Weiß hinten (Rückstand 5 ohne Komi) mit Schalter an: Komi 0 und 4,5 Aufgabe, bei Gleichstand (5) und darüber Pass mit Zusatz', () => mitSchalter(1, 1, () => {
  const erg = k => entscheide(W5, extra(k));
  for (const k of [0, 3, 4.5]) pruefeGleich(erg(k).type, 'resign', `Komi ${k}: Aufgabe (hinten mit Komi)`);
  for (const k of [5, 5.5, 7.5]) { const r = erg(k); pruefe(r.type === 'pass' && /Rückstand nur ohne Komi/.test(r.info) && /todgeboren/.test(r.info), `Komi ${k}: ${k === 5 ? 'Gleichstand' : 'Führung'}, Pass mit Zusatz („${r.info}“)`); }
  pruefeGleich(erg(7.5).type, 'pass', 'der Fall aus #489 (7,5): Pass');
  pruefeGleich(entscheide(W1, extra(0)).type + '/' + entscheide(W1, extra(0.5)).type + '/' + entscheide(W1, extra(1)).type + '/' + entscheide(W1, extra(2)).type, 'resign/resign/pass/pass', 'Rückstand 1: Komi 0 und 0,5 Aufgabe, 1 (Gleichstand) und 2 Pass');
}));
test('Schalter aus: Weiß gibt in denselben Stellungen bei jedem Komi auf (bisheriges Verhalten)', () => mitSchalter(0, 1, () => {
  for (const k of [undefined, 0, 4.5, 5, 5.5, 7.5, 20]) {
    const r = entscheide(W5, k === undefined ? undefined : extra(k));
    pruefe(r.type === 'resign' && !/Komi/.test(r.info), `Komi ${k}: Aufgabe, Text ohne Komi-Zusatz`);
  }
}));
test('Schwarz hinten: Aufgabe unabhängig vom Komi (Komi hilft Schwarz nicht), mit Schalter an wie aus', () => {
  for (const an of [0, 1]) mitSchalter(an, 1, () => {
    for (const s of [S5, S1]) for (const k of [undefined, 0, 3, 7.5]) pruefeGleich(entscheide(s, k === undefined ? undefined : extra(k)).type, 'resign', `${s.name}, Schalter ${an}, Komi ${k}`);
  });
});
test('Schwarz führt ohne Komi um 5 (liegt mit Komi 7,5 hinten): Pass, keine Aufgabe, bei jedem Komi und mit Schalter an wie aus; Weiß ebenso (Grenze des Eingriffs)', () => {
  /* Der Eingriff schränkt nur ein: Wer ohne Komi vorn liegt, gibt nie auf, auch wenn das Komi ihn nach hinten bringt. Das erkennt eine versehentliche Ausweitung
     des Aufgabekriteriums (Aufgabe allein wegen des Komis). */
  pruefeGleich(R.rueckstand(E, SV5.board, 1), -5, 'Schwarz führt ohne Komi um 5 (mit 7,5 Komi läge Schwarz um 2,5 hinten)');
  const plain = 'Pass — alle ';
  for (const an of [0, 1]) mitSchalter(an, 1, () => {
    for (const s of [SV5, WV5]) for (const k of [undefined, 0, 3, 4.5, 5, 7.5, 10, 20]) {
      const r = entscheide(s, k === undefined ? undefined : extra(k));
      pruefe(r.type === 'pass' && r.info.startsWith(plain) && /todgeboren/.test(r.info) && !/Komi/.test(r.info), `${s.name}, Schalter ${an}, Komi ${k}: Pass ohne Zusatz („${r.info}“)`);
    }
  });
  /* mit Schalter an und Komi 7,5 bleibt Schwarz im Rückstand-ohne-Komi-Fall unverändert (Aufgabe), der Schwarz-Fall mit Führung passt */
  mitSchalter(1, 1, () => { pruefeGleich(entscheide(S5, extra(7.5)).type + '/' + entscheide(SV5, extra(7.5)).type, 'resign/pass', 'Schwarz 5 hinten: Aufgabe; Schwarz 5 vorn: Pass (gleiches Komi 7,5)'); });
});
test('Fehlende oder unbrauchbare Komi-Angabe: bisheriges Verhalten auch mit Schalter an', () => mitSchalter(1, 1, () => {
  for (const [name, ex] of [['kein extra', undefined], ['leeres extra', {}], ['NaN', {komi: NaN, wertung: 'flaeche'}], ['unendlich', {komi: Infinity}], ['Zeichenkette', {komi: '7.5'}], ['Territory', {komi: 7.5, wertung: 'territory'}]])
    pruefeGleich(entscheide(W5, ex).type, 'resign', name);
}));
test('Keine Übernahme: Ein Aufruf ohne Komi direkt nach einem Aufruf mit Komi 7,5 gilt wie ohne Schalter; jeder Aufruf setzt das Komi neu', () => mitSchalter(1, 1, () => {
  const folge = [[extra(7.5), 'pass'], [undefined, 'resign'], [extra(0), 'resign'], [extra(7.5), 'pass'], [{}, 'resign'], [extra(7.5), 'pass'], [extra(5), 'pass'], [extra(4.5), 'resign']];
  pruefeGleich(folge.map(([ex]) => entscheide(W5, ex).type).join(), folge.map(([, t]) => t).join(), 'Pass, Aufgabe, Aufgabe, Pass, Aufgabe, Pass, Pass, Aufgabe');
}));
test('Serie und Passgrund: Die Serie zählt bei den Pässen wegen des Komis weiter; der Zusatz steht nur, wenn allein die Komiprüfung die Aufgabe verhindert', () => mitSchalter(1, 3, () => {
  serieZuruecksetzen();
  const r1 = entscheide(W5, extra(7.5)), r2 = entscheide(W5, extra(7.5)), r3 = entscheide(W5, extra(7.5));
  pruefe(r1.type === 'pass' && r2.type === 'pass' && !/Komi/.test(r1.info) && !/Komi/.test(r2.info), 'Serie 1 und 2: Pass ohne Zusatz (die Aufgabe wäre auch ohne Komiprüfung noch nicht möglich)');
  pruefe(r3.type === 'pass' && /, Rückstand nur ohne Komi$/.test(r3.info) && /todgeboren/.test(r3.info), 'Serie 3: Pass mit Zusatz, „todgeboren“ bleibt erkennbar: ' + r3.info);
  pruefeGleich(entscheide(W5, extra(0)).type, 'resign', 'vierter Aufruf mit Komi 0: Aufgabe (die Serie hat weitergezählt)');
  serieZuruecksetzen();
  pruefeGleich([entscheide(W5, extra(0)).type, entscheide(W5, extra(0)).type, entscheide(W5, extra(0)).type].join(), 'pass,pass,resign', 'ohne Komi-Halt: wie bisher erst die dritte Entscheidung gibt auf');
  serieZuruecksetzen();
}));

test('Ausgeschaltet: auf den geprüften Stellungen identisch zum Stand vor der Änderung (eigener Prozess je Stand); PARAMS_DEFAULT nur um resignKomi erweitert; ohne Angabe wie mit 1', () => {
  const e = engineOderSkip(VORHER);
  if (e.skip) return {skip: e.skip};
  const alt = e.datei;
  const lauf = (html, schalter) => {
    const a = [path.join(__dirname, 'resign-komi-szenarien.js'), html]; if (schalter !== undefined) a.push(String(schalter));
    const r = spawnSync(process.execPath, a, {encoding: 'utf8', maxBuffer: 1 << 26});
    if (r.status !== 0) throw new Error(`Szenarien (${html}): ${r.stderr.slice(0, 300)}`);
    return JSON.parse(r.stdout);
  };
  const neu = path.join(__dirname, '..', 'index.html');
  const vorher = lauf(alt), nachherAus = lauf(neu, 0), nachherAn = lauf(neu, 1), nachherStandard = lauf(neu);
  pruefe(vorher.entscheidungen.length >= 6 * 7, `${vorher.entscheidungen.length} Entscheidungen verglichen (6 Stellungen, 7 Komi-Angaben)`);
  pruefeGleich(JSON.stringify(nachherAus.entscheidungen), JSON.stringify(vorher.entscheidungen), 'resignKomi 0: Typ und Text gleich dem Stand vor der Änderung');
  pruefeGleich(JSON.stringify(nachherStandard.entscheidungen), JSON.stringify(nachherAn.entscheidungen), 'Standard (ohne Angabe): wie mit ausdrücklicher 1');
  pruefe(JSON.stringify(nachherStandard.entscheidungen) !== JSON.stringify(vorher.entscheidungen), 'und damit anders als vor der Änderung');
  const ohne = {...nachherStandard.paramsDefault}; pruefe(ohne.resignKomi === 1, 'neuer Eintrag mit Wert 1'); delete ohne.resignKomi;
  /* Späterer Schalter netzTopSchutz (docs/netz-top-schutz-vorabfestlegung.md): seit Nachtrag 4 dort Default 1, sonst nichts */
  pruefe(ohne.netzTopSchutz === 1, 'netzTopSchutz mit dem Default 1'); delete ohne.netzTopSchutz;
  /* Späterer Schalter resignVorschau (docs/resign-vorschau-vorabfestlegung.md): Default 0 */
  pruefe(ohne.resignVorschau === 0, 'resignVorschau mit dem Default 0'); delete ohne.resignVorschau;
  /* Späterer Schalter punkteBewertungAb (docs/punkte-bewertung-vorabfestlegung.md): Default 0 */
  pruefe(ohne.punkteBewertungAb === 0, 'punkteBewertungAb mit dem Default 0'); delete ohne.punkteBewertungAb;
  pruefeGleich(JSON.stringify(ohne), JSON.stringify(vorher.paramsDefault), 'PARAMS_DEFAULT sonst unverändert');
  pruefe(vorher.entscheidungen.every(e => e.typ === 'resign' || e.typ === 'pass'), 'die verglichenen Entscheidungen sind Aufgabe oder Pass');
});

test('Negatives Komi: Schwarz 5 hinten gibt bei −4,5 auf und passt ab −5 (Gleichstand); mit Schalter 0 immer Aufgabe; Weiß unverändert', () => {
  const e = (s, k) => entscheide(s, extra(k)).type;
  mitSchalter(1, 1, () => {
    pruefeGleich([-4.5, -5, -5.5, -7.5].map(k => e(S5, k)).join(), 'resign,pass,pass,pass', 'Schwarz, Schalter 1');
    pruefeGleich([-4.5, -5, -7.5].map(k => e(W5, k)).join(), 'resign,resign,resign', 'Weiß, Schalter 1: liegt damit erst recht hinten');
  });
  mitSchalter(0, 1, () => { pruefeGleich([-4.5, -5, -5.5, -7.5].map(k => e(S5, k)).join(), 'resign,resign,resign,resign', 'Schwarz, Schalter 0'); });
});

test('Harness: resignKomi=1 in einem Arm bricht mit klarer Meldung ab (er versorgt extra nicht); resignKomi=0 und ein Lauf ohne Angabe nicht', () => {
  const kopf = ['--games', '1', '--maxmoves', '2', '--budget', '20', '--seed', '1'];
  for (const arm of ['--A', '--B']) {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'ab-harness.js'), ...kopf, arm, 'resignKomi=1'], {encoding: 'utf8', timeout: 120000});
    pruefe(r.status !== 0 && /resignKomi/.test(r.stderr) && /extra/.test(r.stderr), `${arm} resignKomi=1: Abbruch (${r.status}) mit Meldung`);
  }
  /* Der Standard im Spiel ist 1; ohne die Grundeinstellung 0 in der Partie bräche hier jeder Lauf ab. Die Paareröffnung hat keinen
     Wächter und bräche nicht ab; sie prüft der nächste Test. */
  const ohne = spawnSync(process.execPath, [path.join(__dirname, '..', 'ab-harness.js'), ...kopf], {encoding: 'utf8', timeout: 120000});
  pruefeGleich(ohne.status, 0, 'ohne Angabe läuft er durch: ' + ohne.stderr.slice(0, 200));
  const ok = spawnSync(process.execPath, [path.join(__dirname, '..', 'ab-harness.js'), ...kopf, '--A', 'resignKomi=0'], {encoding: 'utf8', timeout: 120000});
  pruefeGleich(ok.status, 0, 'resignKomi=0 läuft durch');
  const hilfe = spawnSync(process.execPath, [path.join(__dirname, '..', 'ab-harness.js'), '--help'], {encoding: 'utf8'});
  pruefe(/resignKomi=1/.test(hilfe.stdout + hilfe.stderr), 'die Hilfe nennt den Wächter');
});

/* makeOpening() setzt PARAMS selbst und hat keinen Wächter: Fehlt dort die 0, läuft der Harness still mit dem Spielstandard 1 weiter. Deshalb
   liest eine Kopie der index.html bei jedem Aufruf von getAIMove den wirksamen Wert mit. Eröffnung und Partie haben verschiedene Zeitbudgets
   (21 und 20 ms) und sind daran zu unterscheiden. */
test('Harness, Paarmodus: In der Paareröffnung und in beiden Partien ist resignKomi wirksam 0, obwohl der Standard 1 ist', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const m = /<script id="worker-ai">([\s\S]*?)<\/script>/.exec(html), ende = m.index + m[0].length - '</script>'.length;
  const mitlesen = `
const _echtesGetAIMove = getAIMove;
getAIMove = function (...a) {
  console.error('WIRKSAM ' + JSON.stringify({mc: a[4], budget: PARAMS.aiTimeBudget, resignKomi: PARAMS.resignKomi, standard: PARAMS_DEFAULT.resignKomi}));
  return _echtesGetAIMove.apply(this, a);
};
`;
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'resign-komi-paar-'));
  try {
    const kopie = path.join(ordner, 'mitlesen.html');
    fs.writeFileSync(kopie, html.slice(0, ende) + mitlesen + html.slice(ende));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'ab-harness.js'), '--html', kopie, '--paired', '1', '--opening', '4', '--obudget', '21',
      '--maxmoves', '6', '--budget', '20', '--seed', '1'], {encoding: 'utf8', timeout: 120000});
    pruefeGleich(r.status, 0, 'der Lauf geht durch: ' + r.stderr.slice(-300));
    const alle = r.stderr.split('\n').filter(z => z.startsWith('WIRKSAM ')).map(z => JSON.parse(z.slice(8)));
    const eroeffnung = alle.filter(x => x.budget === 21), partie = alle.filter(x => x.budget === 20);
    pruefeGleich(eroeffnung.map(x => x.mc).join(), '0,1,2,3', 'vier Aufrufe in der Paareröffnung');
    pruefeGleich(partie.map(x => x.mc).join(), '4,5,4,5', 'je zwei Aufrufe in den beiden Partien danach');
    pruefeGleich(eroeffnung.length + partie.length, alle.length, 'jeder Aufruf zugeordnet');
    pruefe(alle.every(x => x.standard === 1), 'der Standard der geladenen Engine ist 1');
    pruefeGleich(eroeffnung.map(x => x.resignKomi).join(), '0,0,0,0', 'wirksames resignKomi in der Paareröffnung');
    pruefeGleich(partie.map(x => x.resignKomi).join(), '0,0,0,0', 'wirksames resignKomi in den Partien');
  } finally { fs.rmSync(ordner, {recursive: true, force: true}); }
});

laufeTests('Schalter resignKomi').then(ok => process.exit(ok ? 0 : 1));
