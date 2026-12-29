// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* Schalter resignVorschau (docs/resign-vorschau-vorabfestlegung.md §6 Nr. 1 bis 8, dazu §9 Nr. 4): Ist die Aufgabe nach der Q-Serie fällig, gibt die KI nur auf,
   wenn sie nach der Zählvorschau mit Komi hinten liegt; sonst spielt sie den gefundenen Zug, und die Serie läuft weiter. Nur künstliche Stellungen
   und kurze Partien (tests/resign-vorschau-szenarien.js), keine Messung. Nr. 9 steht in tests/browser-resign-vorschau.js.
   Die Suche läuft mit 4 festen Simulationen und festem Zufall; mit resignQ −1 gilt jede Suche als hoffnungslos.
   Aufruf:  node tests/resign-vorschau.js */
const fs = require('fs'), os = require('os'), path = require('path'), {spawn, spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, engineOderSkip} = require('./rahmen');
const S = require('./resign-vorschau-szenarien');
const R = require('./resign-komi-stellungen');
const {ende, bremse} = require('../auswertung/aufgabebremse/lauf.js');

/* Letzter Stand von main vor dem Schalter; seine index.html ist die der Vorabfestlegung */
const VORHER = 'c3d736b1953b87594fd57f1ae5d7e09b294a582a';
const WURZEL = path.join(__dirname, '..'), HTML = path.join(WURZEL, 'index.html');
const E = ladeKI({mitNetz: false});
const FARBEN = [[1, 'Schwarz'], [2, 'Weiß']];
const GEHALTEN = / · Aufgabe zurückgehalten \(Zählvorschau \+(\d+\.\d)\)$/;
const ohneZusatz = info => info.replace(GEHALTEN, '');
const zieht = (b, farbe, extra, mc = 100) => E.getAIMove(b, farbe, new Set(), {1: 0, 2: 0}, mc, 'hard', 1, null, -1, extra);
/* Eine einzelne Entscheidung: Die Aufgabe ist sofort fällig (resignStreak 1) */
const einmal = (farbe, extra, params = {}) => S.mitZufall(E, {resignVorschau: 1, resignStreak: 1, ...params}, 7, () => zieht(S.brett(), farbe, extra));
/* Zählt und protokolliert die Aufrufe der Zählvorschau während fn */
function belauscht(fn) {
  const echt = globalThis.zaehlVorschau, rufe = [];
  globalThis.zaehlVorschau = (...a) => { rufe.push(a); return echt(...a); };
  try { return {wert: fn(), rufe}; } finally { globalThis.zaehlVorschau = echt; }
}
const kind = (args, opt = {}) => spawnSync(process.execPath, args, {encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000, ...opt});
/* Ein Stand je Prozess; die Prozesse laufen nebeneinander */
const szenarien = (art, html, schalter) => new Promise((gut, schlecht) => {
  const k = spawn(process.execPath, [path.join(__dirname, 'resign-vorschau-szenarien.js'), art, html, ...(schalter === undefined ? [] : [String(schalter)])]);
  let aus = '', fehler = '';
  k.stdout.setEncoding('utf8').on('data', t => { aus += t; }); k.stderr.setEncoding('utf8').on('data', t => { fehler += t; });
  k.on('error', schlecht);
  k.on('close', code => { if (code === 0) gut(JSON.parse(aus)); else schlecht(new Error(`Szenarien (${art}, ${html}): Exit ${code}, ${fehler.slice(0, 300)}`)); });
});

test('Nr. 1, aus gleich vorher: Entscheidungsfolgen über mehr als fünf Suchen je Farbe gleich dem Stand vor dem Schalter; PARAMS_DEFAULT nur um resignVorschau 0 erweitert', async () => {
  const e = engineOderSkip(VORHER);
  if (e.skip) return {skip: e.skip};
  const [vorher, aus, an] = await Promise.all([szenarien('folgen', e.datei), szenarien('folgen', HTML), szenarien('folgen', HTML, 1)]);
  pruefeGleich(vorher.folgen.length, 12, 'zwölf Partien: je Farbe drei Komi-Angaben und zwei Zufallsfolgen');
  for (const f of vorher.folgen) {
    pruefe(f.zuege.length > 5, `Farbe ${f.farbe}, Komi ${f.komi}, Seed ${f.seed}: ${f.zuege.length} Suchen`);
    pruefeGleich(f.zuege.at(-1).typ, 'resign', `Farbe ${f.farbe}, Komi ${f.komi}, Seed ${f.seed}: die Folge enthält eine fällige Aufgabe`);
  }
  pruefeGleich(JSON.stringify(aus.folgen), JSON.stringify(vorher.folgen), 'Standard: Zug, Typ und Text gleich dem Stand vor dem Schalter');
  /* Dass die Partien den Schalter überhaupt spüren: Mit 1 halten beide Farben Aufgaben zurück */
  for (const [farbe, name] of FARBEN) pruefe(an.folgen.some(f => f.farbe === farbe && f.zuege.some(z => GEHALTEN.test(z.info || ''))), `Schalter 1: ${name} hält in diesen Partien Aufgaben zurück`);
  pruefe(JSON.stringify(an.folgen) !== JSON.stringify(vorher.folgen), 'Schalter 1 weicht ab');
  /* punkteBewertungAb kam später dazu (docs/punkte-bewertung-vorabfestlegung.md), ebenfalls mit Standard 0 */
  const {resignVorschau, punkteBewertungAb, ...rest} = aus.paramsDefault; pruefeGleich(punkteBewertungAb, 0, 'punkteBewertungAb mit dem Default 0');
  pruefeGleich(resignVorschau, 0, 'neuer Eintrag mit Wert 0');
  pruefeGleich(JSON.stringify(rest), JSON.stringify(vorher.paramsDefault), 'PARAMS_DEFAULT sonst unverändert, auch in der Reihenfolge');
});

test('Nr. 1, Aufwand: Bei Schalter aus wird die Zählvorschau nicht gerechnet; bei 1 einmal je fälliger Aufgabe, in Flächenwertung und mit der Augenprüfung aus diagonalAugeEnde', () => {
  const lauf = params => belauscht(() => S.partie(E, {farbe: 2, extra: S.flaeche(7.5), params, seed: 1, zuege: 20}));
  const aus = lauf({}), an = lauf({resignVorschau: 1}), diag = lauf({resignVorschau: 1, diagonalAugeEnde: 1});
  pruefe(aus.wert.at(-1).typ === 'resign' && aus.rufe.length === 0, `Schalter 0: Aufgabe fällig, ${aus.rufe.length} Aufrufe`);
  const faellig = an.wert.length - 4;   /* ab der fünften Suche in Folge */
  pruefe(faellig >= 3 && an.wert.slice(4).every(x => GEHALTEN.test(x.info)), `Schalter 1: ${faellig} fällige Aufgaben, alle zurückgehalten`);
  pruefeGleich(an.rufe.length, faellig, 'Schalter 1: ein Aufruf je fälliger Aufgabe');
  pruefe(an.rufe.every(a => a[1] === 7.5 && a[2].modus === 'flaeche' && a[2].diagonalAuge === false), 'mit dem Komi aus extra, Fläche, Standard der Augenprüfung');
  pruefe(diag.rufe.length > 0 && diag.rufe.every(a => a[2].diagonalAuge === true), 'diagonalAugeEnde 1 geht mit');
});

test('Nr. 2, Grenze: Stand −0,5 Aufgabe, 0 und +0,5 zurückgehalten, für beide Farben; der Text nennt den Stand', () => {
  const v = E.zaehlVorschau(S.brett(), 0, {modus: 'flaeche'}), mit = v.mitSchaetzung.stand;
  const roh = E.estimateArea(S.brett(), 1) - E.estimateArea(S.brett(), 2);
  /* Sonst fiele eine Verwechslung mit den beiden anderen Zählweisen an der Grenze nicht auf */
  pruefe(Math.abs(mit - v.nurBewiesen.stand) > 1 && Math.abs(mit - roh) > 1, `die Stellung trennt die Zählweisen: mit Schätzung ${mit}, nur bewiesen ${v.nurBewiesen.stand}, roh ${roh}`);
  for (const [farbe, name] of FARBEN) {
    const bei = soll => einmal(farbe, S.flaeche(S.komiFuer(E, S.brett(), farbe, soll)));
    const [hinten, gleich, vorn] = [-0.5, 0, 0.5].map(bei);
    pruefeGleich([hinten, gleich, vorn].map(r => r.type).join(), 'resign,stone,stone', `${name}: Stand −0,5 / 0 / +0,5`);
    pruefe(/^Q -?\d\.\d\d über 1 Züge in Folge · Fläche \d+:\d+.* · Zählvorschau -0\.5$/.test(hinten.info), `${name}, Aufgabe: bisheriger Text, am Ende die Zählvorschau („${hinten.info}“)`);
    for (const [r, zahl] of [[gleich, '0.0'], [vorn, '0.5']]) {
      pruefeGleich((GEHALTEN.exec(r.info) || [])[1], zahl, `${name}: Zusatz im Zugtext („${r.info}“)`);
      pruefe(/^MCTS 4 ⚠ Sims · \d+% [A-T]\d+ · Q -?\d\.\d\d$/.test(ohneZusatz(r.info)), `${name}: davor der bisherige Zugtext`);
    }
    pruefe([hinten, gleich, vorn].every(r => !/todgeboren/.test(r.info)), `${name}: kein „todgeboren“`);
  }
});

test('Nr. 3, die Serie läuft weiter: bei Serie 5 zurückgehalten, bei Serie 6 hinten: sofort Aufgabe; ein eigener Pass dazwischen ändert daran nichts', () => {
  const passBrett = {2: R.weissHinten(E, 5)}; passBrett[1] = R.tausche(passBrett[2]);
  for (const [farbe, name] of FARBEN) for (const mitPass of [false, true]) S.mitZufall(E, {resignVorschau: 1}, 7, () => {
    const b = S.brett(), wer = `${name}${mitPass ? ', mit Pass' : ''}`;
    const vorn = S.flaeche(S.komiFuer(E, b, farbe, 2.5)), hinten = S.flaeche(S.komiFuer(E, b, farbe, -2.5));
    for (let i = 1; i <= 4; i++) { const r = zieht(b, farbe, vorn); pruefe(r.type === 'stone' && !GEHALTEN.test(r.info), `${wer}: Suche ${i} ohne Zusatz`); }
    const r5 = zieht(b, farbe, vorn);
    pruefe(r5.type === 'stone' && GEHALTEN.test(r5.info), `${wer}: Serie 5 zurückgehalten („${r5.info}“)`);
    if (mitPass) { const p = zieht(passBrett[farbe], farbe, vorn); pruefe(p.type === 'pass' && /todgeboren/.test(p.info), `${wer}: eigener Pass („${p.info}“)`); }
    const r6 = zieht(b, farbe, hinten);
    pruefe(r6.type === 'resign' && / über 6 Züge in Folge /.test(r6.info), `${wer}: Serie 6 mit Vorschau hinten gibt sofort auf („${r6.info}“)`);
  });
});

test('Nr. 4, der gehaltene Zug ist der, den die KI ohne Aufgabe (resignEnabled 0) spielt, und die folgenden Züge auch', () => {
  let gehalten = 0;
  for (const [farbe, name] of FARBEN) {
    const seed = 2;
    /* Komi so hoch bzw. niedrig, dass die KI nach der Vorschau immer vorn liegt: Sie hält jede fällige Aufgabe zurück */
    const extra = S.flaeche(farbe === 1 ? -200.5 : 200.5);
    const mit = S.partie(E, {farbe, extra, params: {resignVorschau: 1}, seed, zuege: 30}), ohne = S.partie(E, {farbe, extra, params: {resignEnabled: 0}, seed, zuege: 30});
    pruefeGleich(mit.length, 15, `${name}, Seed ${seed}: fünfzehn Entscheidungen, keine Aufgabe`);
    pruefeGleich(JSON.stringify(mit.map(x => [x.mc, x.typ, x.zug, ohneZusatz(x.info)])), JSON.stringify(ohne.map(x => [x.mc, x.typ, x.zug, x.info])), `${name}, Seed ${seed}: dieselbe Zugfolge, bis auf den Zusatz derselbe Text`);
    gehalten += mit.filter(x => GEHALTEN.test(x.info)).length;
  }
  pruefeGleich(gehalten, 22, 'elf zurückgehaltene Aufgaben je Farbe, eine je Suche ab der fünften');
});

/* Protokoll aller fälligen Q-Aufgaben einer Partie ohne Aufgabe, wie in der Archivrechnung. Serie und Vorschau sind hier nachgerechnet, nicht
   aus der Engine gelesen. Eine Q-Schwelle zwischen zwei Hundertsteln hält den im Text gerundeten Wert eindeutig. */
function protokoll(p, farbe, komi, resignQ) {
  const eintraege = []; let serie = 0;
  for (const x of p) {
    if (x.typ !== 'stone') continue;   /* ein Pass lässt die Serie stehen */
    const q = Number(/ · Q (-?\d\.\d\d)$/.exec(x.info)[1]);
    serie = q <= -resignQ ? serie + 1 : 0;
    if (serie >= 5) eintraege.push({mc: x.mc, farbe, stelle: 'Q', serie, vorschau: x.ohneKomi + (farbe === 1 ? -komi : komi), roh: null});
  }
  return eintraege;
}
const ZUEGE = 40;
function vorhersage(p, farbe, komi, resignQ) {
  const eintraege = protokoll(p, farbe, komi, resignQ);
  if (!eintraege.length) return null;
  const e = ende({gewinner: null, zuege: 100 + ZUEGE, eintraege}, bremse(0)), mc = e.art === 'Q' ? eintraege[0].mc + e.mehr : null;
  const gehalten = eintraege.filter(x => mc === null || x.mc < mc);
  return {komi, resignQ, mc, mehr: e.mehr, gehalten, verlauf: mc === null ? 'ohne Aufgabe' : e.mehr ? 'verzögert' : 'sofort', neueSerie: gehalten.slice(1).some(x => x.serie === 5)};
}
/* Die neun Vergleichspartien, fest nach Farbe, Zufallsfolge, Komi, Q-Schwelle und Verlauf. Der Test sucht die Fälle aus den Partien heraus und
   vergleicht am Ende, was wirklich lief, mit dieser Liste: So fällt kein Fall still weg, und keiner wird durch einen anderen oder ein Duplikat
   ersetzt. Ändert die Engine die Züge der Testpartien, wird der Test rot; dann die Liste nach Durchsicht anpassen, alle Verläufe und beide
   Farben bei „verzögert“ behalten. */
const VERGLEICHE = [
  'Schwarz, Seed 3, Komi 0.5, Q-Schwelle -1 (sofort)',
  'Schwarz, Seed 3, Komi -0.5, Q-Schwelle -1 (verzögert)',
  'Schwarz, Seed 3, Komi -2.5, Q-Schwelle -1 (ohne Aufgabe)',
  'Schwarz, Seed 3, Komi -2.5, Q-Schwelle -0.335 (ohne Aufgabe, Serie neu begonnen)',
  'Weiß, Seed 1, Komi -0.5, Q-Schwelle -1 (sofort)',
  'Weiß, Seed 1, Komi 1.5, Q-Schwelle -1 (verzögert)',
  'Weiß, Seed 1, Komi 6.5, Q-Schwelle -1 (ohne Aufgabe)',
  'Schwarz, Seed 2, Komi -0.5, Q-Schwelle -1 (verzögert)',
  'Schwarz, Seed 5, Komi -0.5, Q-Schwelle -0.285 (ohne Aufgabe, Serie neu begonnen)'
];
test('Nr. 5, eingebaut gleich gemessen: Kurze Partien enden dort, wo B(0) aus der Archivrechnung es aus dem Protokoll vorhersagt', () => {
  const komis = Array.from({length: 41}, (_, i) => (i % 2 ? -1 : 1) * (Math.ceil(i / 2) - 0.5)).slice(1), gelaufen = [];   /* 0,5, −0,5, …; halbe Punkte, bei Gleichstand weicht die Regel ab (§4) */
  for (const [farbe, seed, ...verlaeufe] of [[1, 3, 'sofort', 'verzögert', 'ohne Aufgabe'], [2, 1, 'sofort', 'verzögert', 'ohne Aufgabe'], [1, 2, 'verzögert'], [1, 5]]) {
    const wer = `${farbe === 1 ? 'Schwarz' : 'Weiß'}, Seed ${seed}`;
    const p = S.partie(E, {farbe, extra: S.flaeche(7.5), params: {resignEnabled: 0}, seed, zuege: ZUEGE});
    for (const x of p) x.ohneKomi = S.stand(E, x.brett, farbe, 0);
    /* Je Verlauf das Komi, das 0 am nächsten liegt, bei jeder Suche hoffnungslos; dazu eine Schwelle, bei der die Serie nach einer
       zurückgehaltenen Aufgabe abreißt und neu beginnt, wenn die Partie eine hergibt */
    const alle = komis.map(k => vorhersage(p, farbe, k, -1)).filter(Boolean);
    const faelle = verlaeufe.map(v => alle.find(f => f.verlauf === v));
    for (let q = 20; q < 60 && faelle.length === verlaeufe.length; q++) { const f = komis.map(k => vorhersage(p, farbe, k, -(q + 0.5) / 100)).find(x => x && x.neueSerie); if (f) faelle.push(f); }
    for (const f of faelle.filter(Boolean)) {
      const ist = S.partie(E, {farbe, extra: S.flaeche(f.komi), params: {resignVorschau: 1, resignQ: f.resignQ}, seed, zuege: ZUEGE}), letzte = ist.at(-1);
      const fall = `${wer}, Komi ${f.komi}, Q-Schwelle ${f.resignQ} (${f.verlauf}${f.neueSerie ? ', Serie neu begonnen' : ''})`;
      pruefeGleich(letzte.typ === 'resign' ? letzte.mc : null, f.mc, `${fall}: Zug der Aufgabe`);
      pruefeGleich(ist.filter(x => GEHALTEN.test(x.info || '')).map(x => x.mc + '/' + GEHALTEN.exec(x.info)[1]).join(), f.gehalten.map(x => x.mc + '/' + x.vorschau.toFixed(1)).join(), `${fall}: zurückgehaltene Aufgaben mit Stand`);
      gelaufen.push(fall);
    }
  }
  pruefeGleich(gelaufen.join('\n'), VERGLEICHE.join('\n'), 'genau die neun festgelegten Vergleichspartien, jede einmal');
});

const UNBRAUCHBAR = [['kein extra', undefined], ['leeres extra', {}], ['nur Wertung', {wertung: 'flaeche', gegnerPasste: false}], ['NaN', {komi: NaN, wertung: 'flaeche'}], ['unendlich', {komi: Infinity}],
  ['Zeichenkette', {komi: '7.5'}], ['null als Komi', {komi: null}], ['Territory', {komi: 7.5, wertung: 'territory'}]];
test('Nr. 6, ohne Komi, mit unbrauchbarem Komi und bei Territory: Aufgabe wie bei Schalter 0; das Komi des vorigen Aufrufs gilt nicht weiter', () => {
  pruefe(GEHALTEN.test(einmal(2, S.flaeche(7.5)).info), 'Vergleichsfall: Weiß hält mit Komi 7,5 in Flächenwertung zurück');
  for (const [name, extra] of UNBRAUCHBAR) {
    const an = einmal(2, extra), aus = einmal(2, extra, {resignVorschau: 0});
    pruefe(an.type === 'resign' && !/Zählvorschau/.test(an.info), `${name}: Aufgabe ohne Zählvorschau („${an.info}“)`);
    pruefeGleich(JSON.stringify(an), JSON.stringify(aus), `${name}: gleich Schalter 0`);
  }
  S.mitZufall(E, {resignVorschau: 1, resignStreak: 1}, 7, () => {
    for (const [name, extra] of UNBRAUCHBAR) {
      pruefeGleich(zieht(S.brett(), 2, S.flaeche(7.5)).type, 'stone', `vor „${name}“: mit Komi 7,5 zurückgehalten`);
      pruefeGleich(zieht(S.brett(), 2, extra).type, 'resign', `${name}, direkt nach einem Aufruf mit Komi 7,5: Aufgabe`);
    }
  });
});

test('Nr. 7, „alle legalen Züge todgeboren“: mit Schalter 0 und 1 dieselben Entscheidungen, auch wenn die Zählvorschau immer Führung meldet', async () => {
  const [aus, an] = await Promise.all([szenarien('strukturell', HTML, 0), szenarien('strukturell', HTML, 1)]);
  pruefeGleich(aus.entscheidungen.length, 96, 'sechs Stellungen, vier Komi-Angaben, vier Aufrufe');
  for (const typ of ['resign', 'pass']) pruefe(aus.entscheidungen.some(e => e.typ === typ), `${typ} kommt vor`);
  pruefe(aus.entscheidungen.every(e => /todgeboren/.test(e.info)), 'jede Entscheidung fällt in diesem Zweig');
  pruefeGleich(JSON.stringify(an.entscheidungen), JSON.stringify(aus.entscheidungen), 'Typ und Text gleich');
  pruefeGleich(an.rufe, 0, 'die Zählvorschau wird hier nicht gefragt');
});

test('Nr. 8, Harness: resignVorschau=1 bricht in Arm A und B mit klarer Meldung ab; ohne Angabe und mit 0 läuft er durch, mit derselben Kennung wie bf9cd7c', () => {
  const harness = path.join(WURZEL, 'ab-harness.js'), KI = 'mctsFixedSims=4,resignEnabled=0';
  for (const arm of ['--A', '--B']) {
    const r = kind([harness, '--games', '1', '--maxmoves', '2', '--budget', '20', '--seed', '1', arm, 'resignVorschau=1']);
    pruefe(r.status !== 0 && /resignVorschau: dieses Werkzeug versorgt extra nicht/.test(r.stderr), `${arm} resignVorschau=1: Abbruch (${r.status}) mit Meldung`);
  }
  /* Konfiguration und Kennung aus tests/korrektur-gruppe1.js (REFERENZEN) */
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'resign-vorschau-'));
  try {
    for (const [name, ki] of [['ohne Angabe', KI], ['resignVorschau=0', KI + ',resignVorschau=0']]) {
      const roh = path.join(ordner, 'roh.jsonl'); fs.rmSync(roh, {force: true});
      const r = kind([harness, '--html', HTML, '--seed', '5', '--roh', roh, '--games', '2', '--maxmoves', '8', '--komi', '7.5', '--A', ki, '--B', ki]);
      pruefeGleich(r.status, 0, `${name}: läuft durch ${r.stderr.slice(-200)}`);
      const kennungen = [...new Set(fs.readFileSync(roh, 'utf8').trim().split('\n').map(z => JSON.parse(z).params_hash))];
      pruefeGleich(kennungen.join(), 'd712b8d6d3f070ae24fb4e751200c05b9da9871820956145c76c47f7e584915b', `${name}: params_hash wie auf bf9cd7c`);
    }
  } finally { fs.rmSync(ordner, {recursive: true, force: true}); }
  const hilfe = kind([harness, '--help']);
  pruefe(/resignVorschau=1/.test(hilfe.stdout + hilfe.stderr), 'die Hilfe nennt den Wächter');
});

/* Vorbereitung für einen möglichen Spielstandard 1 (§9 Nr. 4 des Docs): eine Kopie der index.html mit Standard 1, die bei jedem Zug den wirksamen Wert mitliest.
   Ohne die Grundeinstellung bräche jede Partie am Wächter ab, und die Paareröffnung liefe still mit 1. */
test('Harness: Stünde der Spielstandard auf 1, rechnete er in Paareröffnung und Partien trotzdem mit 0, mit derselben Kennung', () => {
  const html = fs.readFileSync(HTML, 'utf8'), m = /<script id="worker-ai">([\s\S]*?)<\/script>/.exec(html), ende = m.index + m[0].length - '</script>'.length;
  const mitlesen = `
const _echtesGetAIMove = getAIMove;
getAIMove = function (...a) { console.error('WIRKSAM ' + [PARAMS.aiTimeBudget, a[4], PARAMS.resignVorschau, PARAMS_DEFAULT.resignVorschau].join(' ')); return _echtesGetAIMove.apply(this, a); };
`;
  const kopie = (html.slice(0, ende) + mitlesen + html.slice(ende)).replace('\n  resignVorschau: 0,', '\n  resignVorschau: 1,'), ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'resign-vorschau-standard-'));
  try {
    const datei = path.join(ordner, 'standard1.html'), harness = path.join(WURZEL, 'ab-harness.js'), roh = path.join(ordner, 'roh.jsonl'), KI = 'mctsFixedSims=4,resignEnabled=0';
    fs.writeFileSync(datei, kopie);
    const paar = kind([harness, '--html', datei, '--paired', '1', '--opening', '4', '--obudget', '21', '--maxmoves', '6', '--budget', '20', '--seed', '1']);
    pruefeGleich(paar.status, 0, 'der Paarlauf geht durch: ' + paar.stderr.slice(-200));
    pruefeGleich(paar.stderr.split('\n').filter(z => z.startsWith('WIRKSAM ')).join('|'), ['21 0', '21 1', '21 2', '21 3', '20 4', '20 5', '20 4', '20 5'].map(z => `WIRKSAM ${z} 0 1`).join('|'),
      'Budget, Zug, wirksamer Wert und Standard: vier Aufrufe in der Paareröffnung, je zwei in den Partien');
    const r = kind([harness, '--html', datei, '--seed', '5', '--roh', roh, '--games', '2', '--maxmoves', '8', '--komi', '7.5', '--A', KI, '--B', KI]);
    pruefeGleich(r.status, 0, 'der Lauf mit Rohdump geht durch');
    pruefeGleich([...new Set(fs.readFileSync(roh, 'utf8').trim().split('\n').map(z => JSON.parse(z).params_hash))].join(), 'd712b8d6d3f070ae24fb4e751200c05b9da9871820956145c76c47f7e584915b', 'params_hash wie beim Standard 0');
    const arm = kind([harness, '--html', datei, '--games', '1', '--maxmoves', '2', '--budget', '20', '--seed', '1', '--A', 'resignVorschau=1']);
    pruefe(arm.status !== 0 && /resignVorschau: dieses Werkzeug versorgt extra nicht/.test(arm.stderr), 'eine ausdrückliche 1 bricht weiter ab');
  } finally { fs.rmSync(ordner, {recursive: true, force: true}); }
});

laufeTests('Schalter resignVorschau').then(ok => process.exit(ok ? 0 : 1));
