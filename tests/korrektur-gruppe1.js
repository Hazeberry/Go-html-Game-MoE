// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Befunde 2, 4 und 6 aus der Prüfung von main (685357d), nur Messrahmen und Adapter,
   die KI spielt dasselbe:

     2. params_hash enthält die Umschaltzüge (key@abZug=wert) beider Arme. Ohne
        Umschaltzug bleibt die Kennung Zeichen für Zeichen die der älteren Läufe;
        dafür rechnet der Test die frühere Formel neu und vergleicht.
     4. Ein Gleichstand ist ein eigenes Ergebnis, kein Sieg für Weiß: Komi 0 und zwei
        Züge ergeben B 1 : W 1,0. Bei Komi 7,5 ändert sich am Sieger nichts, nur die
        Komi-0-Kontrolle weist den Gleichstand aus.
     6. set_free_handicap prüft die ganze Liste, bevor es einen Stein setzt.
     6a. Koordinaten streng nach GTP (Gruppe 3, docs/korrektur-gruppe3-vorabfestlegung.md §3): Q4.5, Q04,
        Q4e0, Q0x4, Q0, Q20, I5 sind unlesbar; set_free_handicap D4 Q4.5 setzt keinen Stein und zählt
        keine Vorgabe.

   Aufruf:  node tests/korrektur-gruppe1.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const crypto = require('crypto');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML, engineOderSkip} = require('./rahmen');

const HTML = process.argv[2] || STANDARD_HTML;
const wurzel = path.join(__dirname, '..');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'korrektur1-'));

/* ───── 6. GTP: abgelehnte Vorgabe lässt das Brett leer ───── */
function gtp(befehle) {
  const p = spawnSync(process.execPath, [path.join(wurzel, 'gtp-ki.js'), '--html', HTML, '--ki', 'mctsFixedSims=2,resignEnabled=0'],
    {input: befehle.join('\n') + '\nquit\n', encoding: 'utf8', timeout: 120000});
  return p.stdout.split('\n\n').filter(Boolean).map(a => a.trim());
}

test('set_free_handicap: ein Fehler in der Liste setzt keinen Stein (Befund 6)', () => {
  const a = gtp(['set_free_handicap D4 I4', 'list_stones black']);
  pruefe(a[0].startsWith('?'), `I4 abgelehnt: ${a[0]}`);
  pruefeGleich(a[1], '=', 'danach steht kein schwarzer Stein auf dem Brett');
});

test('set_free_handicap: doppelter Punkt, pass und besetztes Feld werden vor dem Setzen abgelehnt', () => {
  const a = gtp(['set_free_handicap D4 D4', 'list_stones black',
    'set_free_handicap D4 pass', 'list_stones black',
    'set_free_handicap D4 Q16', 'set_free_handicap Q16 K10', 'list_stones black']);
  pruefe(a[0].startsWith('?') && a[2].startsWith('?'), 'Doppelt und pass abgelehnt');
  pruefeGleich(a[1], '=', 'nach dem doppelten Punkt kein Stein');
  pruefeGleich(a[3], '=', 'nach pass kein Stein');
  pruefeGleich(a[4], '=', 'gültige Liste wird gesetzt');
  pruefe(a[5].startsWith('?'), 'Q16 ist schon besetzt: abgelehnt');
  pruefeGleich(a[6], '= Q16 D4', 'K10 wurde wegen des Fehlers nicht gesetzt');
});

test('Koordinaten streng nach GTP: gebrochene Zeilen, führende Nullen und Zahlschreibweisen sind unlesbar (Gruppe 3)', () => {
  const p = spawnSync(process.execPath, [path.join(wurzel, 'gtp-ki.js'), '--html', HTML, '--ki', 'mctsFixedSims=2,resignEnabled=0'],
    {input: ['set_free_handicap D4 Q4.5', 'list_stones black', 'genmove w', 'quit'].join('\n') + '\n',
     encoding: 'utf8', timeout: 120000, env: {...process.env, GTP_KI_DIAG: '1'}});
  const a = p.stdout.split('\n\n').filter(Boolean).map(x => x.trim());
  pruefeGleich(a[0], '? Koordinate unlesbar: Q4.5', 'set_free_handicap D4 Q4.5 abgelehnt');
  pruefeGleich(a[1], '=', 'kein Stein gesetzt (vorher stand D4 da)');
  pruefeGleich((/vorgabe (\d+)/.exec(p.stderr || '') || [])[1], '0', 'keine Vorgabe gezählt (vorher 2)');
  const falsch = ['Q4.5', 'Q04', 'Q4e0', 'Q0x4', 'Q0', 'Q20', 'I5', 'Q', '4Q', 'Q 4'];
  const b = gtp([...falsch.map(k => 'play b ' + k), 'list_stones black']);
  falsch.forEach((k, n) => pruefeGleich(b[n], '? Koordinate unlesbar: ' + k.split(' ')[0], `play b ${k} abgelehnt`));
  pruefeGleich(b[falsch.length], '=', 'kein Stein gesetzt');
  const c = gtp(['play b q4', 'play w T19', 'play b A1', 'play w J10', 'play b pass', 'list_stones black', 'list_stones white']);
  pruefe(c.slice(0, 5).every(x => x === '='), 'gültige Koordinaten und pass angenommen: ' + c.slice(0, 5).join(' | '));
  pruefeGleich(c[5], '= Q4 A1', 'Schwarz Q4 (klein geschrieben) und A1');
  pruefeGleich(c[6], '= T19 J10', 'Weiß T19 und J10');
});

/* ───── Harness-Läufe ───── */
let zaehler = 0;
function harness(args, html = HTML) {
  const n = ++zaehler, roh = path.join(ordner, `roh-${n}.jsonl`), json = path.join(ordner, `lauf-${n}.json`);
  const p = spawnSync(process.execPath, [path.join(wurzel, 'ab-harness.js'), '--html', html, '--seed', '5',
    '--roh', roh, '--json', json, ...args], {encoding: 'utf8', timeout: 240000});
  pruefeGleich(p.status, 0, 'Harness läuft: ' + (p.stderr || '').slice(-300));
  const zeilen = fs.readFileSync(roh, 'utf8').trim().split('\n').map(z => JSON.parse(z));
  return {roh: zeilen, hash: [...new Set(zeilen.map(z => z.params_hash))], json: JSON.parse(fs.readFileSync(json, 'utf8')), out: p.stdout};
}
const KI = 'mctsFixedSims=4,resignEnabled=0';
const GRUND = ['--games', '2', '--maxmoves', '8'];

/* ───── 2. params_hash ───── */
/* Die Formel vor der Korrektur, aus den Standardparametern der geprüften index.html
   nachgerechnet: kanonisches JSON mit sortierten Schlüsseln, SHA-256. */
function kanonisch(o) {
  if (o === null || typeof o !== 'object') return JSON.stringify(o);
  if (Array.isArray(o)) return '[' + o.map(kanonisch).join(',') + ']';
  return '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + kanonisch(o[k])).join(',') + '}';
}
function alteKennung(komi, maxMoves, a, b) {
  const K = ladeKI({htmlPfad: HTML, mitNetz: false});
  /* Schalter mit Wert 0 bleiben aus der Kennung (ab-harness.js _paramsHash): musterAnkerPass, resignKomi, resignVorschau, netzTopSchutz, punkteBewertungAb;
     netzTopSchutz ist seit docs/netz-top-schutz-vorabfestlegung.md Nachtrag 4 standardmäßig 1 und steht dann darin */
  const {musterAnkerPass, resignKomi, ...alterDefault} = K.PARAMS_DEFAULT;
  if (alterDefault.netzTopSchutz === 0) delete alterDefault.netzTopSchutz;
  if (alterDefault.resignVorschau === 0) delete alterDefault.resignVorschau;
  if (alterDefault.punkteBewertungAb === 0) delete alterDefault.punkteBewertungAb;
  const eff = plain => Object.assign({}, alterDefault, {aiTimeBudget: 250, adaptiveBudgetEnabled: 0}, plain);
  return crypto.createHash('sha256').update(kanonisch({A: eff(a), B: eff(b), budget: 250, maxMoves, komi,
    modus: 'standard', opening: 20})).digest('hex');
}

test('params_hash ohne Umschaltzug: Zeichen für Zeichen die frühere Kennung (Befund 2, bitgleich)', () => {
  const r = harness([...GRUND, '--komi', '7.5', '--A', KI, '--B', KI]);
  pruefeGleich(r.hash.length, 1, 'eine Kennung je Lauf');
  const plain = {mctsFixedSims: 4, resignEnabled: 0};
  pruefeGleich(r.hash[0], alteKennung(7.5, 8, plain, plain), 'gleich der früheren Formel');
});

/* Feste Referenzen: die Kennung der festen Testkonfiguration (--games 2 --maxmoves 8 --komi 7.5, beide Arme
   mctsFixedSims=4,resignEnabled=0, Seed 5), jeweils mit dem ab-harness.js und der index.html des Commits bestimmt, in
   einem eigenen Prozess (git worktree).
   - ff34a94: Stand vor Einführung von resignKomi, bestimmt am 11.12.2026.
   - bf9cd7c: Merge von #535, netzTopSchutz Default 1, bestimmt am 22.12.2026.
   Zwei Prüfungen, keine wird übersprungen (Bug Hunt 19.12.2026, A-3; vorher wurde der Vergleich mit dem heutigen Stand
   seit #535 immer übersprungen, weil sich die Standardwerte gegenüber ff34a94 geändert hatten):
   1. Je Referenz: das heutige ab-harness.js mit der index.html des Commits ergibt dieselbe Kennung (die Formel ist gleich).
   2. Das heutige ab-harness.js mit der heutigen index.html ergibt die Kennung der jüngsten Referenz. Ändert sich ein
      Standardwert, der in die Kennung dieser Konfiguration eingeht, schlägt der Test fehl, und die Änderung trägt eine neue
      Referenz ein. Nicht ein geht, was die Konfiguration selbst setzt: mctsFixedSims und resignEnabled (beide Arme) sowie
      aiTimeBudget und adaptiveBudgetEnabled (das Harness); eine Änderung ihrer Standardwerte lässt den Test grün
      (Gegenprobe: mctsFixedSims 0 → 7). Ebenso fällt ein neuer Schalter auf, auch mit Wert 0: _paramsHash in ab-harness.js lässt nur die
      dort genannten Schalter (musterAnkerPass, resignKomi, resignVorschau, netzTopSchutz, punkteBewertungAb) bei 0 weg. Ein neuer Schalter, der alte
      Kennungen erhalten soll, gehört dort eingetragen; sonst braucht es eine neue Referenz. Gegenprobe am 22.12.2026:
      netzTopSchutz 0 statt 1 und ein zusätzlicher Schalter mit Wert 0 machen diese Prüfung jeweils rot. */
const REFERENZEN = [
  {commit: 'ff34a942aad8376bf30cdfad67847f1147e9038d', hash: '762a2680b96412ed0cbebc9b9c8dd247deb946fb5a9512948b43890cf3125256', stand: 'vor resignKomi'},
  {commit: 'bf9cd7ca914e8e5f3a899a94664ef3bc8086d8db', hash: 'd712b8d6d3f070ae24fb4e751200c05b9da9871820956145c76c47f7e584915b', stand: 'netzTopSchutz Default 1 (#535)'},
];
const REFERENZ_BASIS = [...GRUND, '--komi', '7.5', '--A', KI, '--B', KI];
for (const ref of REFERENZEN) {
  test(`params_hash: Referenz ${ref.commit.slice(0, 7)} (${ref.stand}): das heutige Harness rechnet mit der index.html von damals dieselbe Kennung`, () => {
    const e = engineOderSkip(ref.commit);
    if (e.skip) return {skip: e.skip};
    pruefeGleich(harness(REFERENZ_BASIS, e.datei).hash[0], ref.hash, 'dieselbe Kennung wie damals (die Formel ist unverändert)');
  });
}
test('params_hash: das heutige Harness mit der heutigen index.html ergibt die Kennung der jüngsten Referenz', () => {
  const ref = REFERENZEN[REFERENZEN.length - 1];
  pruefeGleich(harness(REFERENZ_BASIS).hash[0], ref.hash,
    `Kennung wie bei ${ref.commit.slice(0, 7)}; sonst hat sich ein Standardwert geändert, der in die Kennung dieser Konfiguration eingeht, dann eine neue Referenz in REFERENZEN eintragen`);
});

test('params_hash: ein Umschaltzug ab Zug 3 oder 5 ändert die Kennung, ein anderer Wert ebenfalls (Befund 2)', () => {
  const ohne = harness([...GRUND, '--A', KI, '--B', KI]).hash[0];
  const a3 = harness([...GRUND, '--A', KI, '--B', KI + ',musterGewicht@3=0']).hash[0];
  const a5 = harness([...GRUND, '--A', KI, '--B', KI + ',musterGewicht@5=200']).hash[0];
  const a5b = harness([...GRUND, '--A', KI, '--B', KI + ',musterGewicht@5=0']).hash[0];
  const aufA = harness([...GRUND, '--A', KI + ',musterGewicht@3=0', '--B', KI]).hash[0];
  const alle = [ohne, a3, a5, a5b, aufA];
  pruefeGleich(new Set(alle).size, alle.length, 'fünf verschiedene Konfigurationen, fünf verschiedene Kennungen');
  pruefeGleich(harness([...GRUND, '--A', KI, '--B', KI + ',musterGewicht@3=0']).hash[0], a3, 'dieselbe Konfiguration, dieselbe Kennung');
});

test('--fortsetzen lehnt einen Wechsel des Umschaltzugs ab (Befund 2)', () => {
  const roh = path.join(ordner, 'fortsetzen.jsonl'), json = path.join(ordner, 'fortsetzen.json');
  const args = (b, spiele) => [path.join(wurzel, 'ab-harness.js'), '--html', HTML, '--seed', '5', '--games', String(spiele), '--maxmoves', '8',
    '--A', KI, '--B', b, '--roh', roh, '--json', json];
  const erst = spawnSync(process.execPath, args(KI + ',musterGewicht@3=0', 1), {encoding: 'utf8', timeout: 240000});
  pruefeGleich(erst.status, 0, 'erster Teil: ' + (erst.stderr || '').slice(-200));
  const gleich = spawnSync(process.execPath, [...args(KI + ',musterGewicht@3=0', 2), '--fortsetzen'], {encoding: 'utf8', timeout: 240000});
  pruefeGleich(gleich.status, 0, 'gleiche Konfiguration setzt fort: ' + (gleich.stderr || '').slice(-200));
  const anders = spawnSync(process.execPath, [...args(KI + ',musterGewicht@3=200', 3), '--fortsetzen'], {encoding: 'utf8', timeout: 240000});
  pruefe(anders.status !== 0, 'anderer Umschaltwert wird nicht fortgesetzt');
  pruefe(/anderer params_hash/.test((anders.stderr || '') + (anders.stdout || '')), 'Meldung nennt den Grund: ' + ((anders.stderr || '') + (anders.stdout || '')).slice(-200));
});

/* ───── 4. Gleichstand ───── */
test('Gleichstand bei Komi 0 ist ein eigenes Ergebnis, kein Sieg für Weiß (Befund 4)', () => {
  /* Zwei Steine, ein schwarzer und ein weißer, alles andere neutral: B 1 : W 1,0. */
  const r = harness(['--games', '2', '--maxmoves', '2', '--komi', '0', '--A', KI, '--B', KI]);
  for (const p of r.json.partien) {
    pruefeGleich(p.sieger, 'gleich', `Partie ${p.partie}: Sieger gleich`);
    pruefeGleich(p.siegerKomi0, 'gleich', `Partie ${p.partie}: Komi-0-Sieger gleich`);
    pruefeGleich(p.siegerFarbe, 'G', `Partie ${p.partie}: keine Siegerfarbe`);
  }
  for (const z of r.roh) pruefeGleich(z.sieger, 'G', 'Rohdump: G statt W');
  pruefe(/SIEGRATE \(Komi 0\)\s+A 0 : 0 B/.test(r.out), 'kein Sieg gebucht: ' + (/SIEGRATE[^\n]*/.exec(r.out) || [''])[0]);
  pruefe(/Gleichstand: 2/.test(r.out), 'Gleichstand gezählt');
  pruefe(/FARBE\s+Schwarz 0 : 0 Weiß/.test(r.out), 'Farbbilanz zählt ihn nicht');
});

test('Standardkomi: Sieger unverändert, die Komi-0-Kontrolle weist den Gleichstand aus (Befund 4)', () => {
  const r = harness(['--games', '2', '--maxmoves', '2', '--komi', '7.5', '--A', KI, '--B', KI]);
  for (const p of r.json.partien) {
    pruefe(p.sieger === 'A' || p.sieger === 'B', `Partie ${p.partie}: ein Sieger bei Komi 7,5 (${p.sieger})`);
    pruefeGleich(p.siegerFarbe, 'W', 'Weiß gewinnt mit 7,5 Komi');
    pruefeGleich(p.siegerKomi0, 'gleich', 'die Kontrolle bei Komi 0 sagt Gleichstand');
  }
  for (const z of r.roh) pruefeGleich(z.sieger, 'W', 'Rohdump unverändert');
  pruefe(/Komi-0-Wertung: A 0 : 0 B/.test(r.out), 'die Kontrolle bucht keinen Sieg für Weiß');
});

test('Partien ohne Gleichstand: Rohdump und Sieger Zeichen für Zeichen wie vorher (bitgleich)', () => {
  const a = harness([...GRUND, '--komi', '7.5', '--A', KI, '--B', KI]);
  const b = harness([...GRUND, '--komi', '7.5', '--A', KI, '--B', KI]);
  pruefeGleich(JSON.stringify(a.roh), JSON.stringify(b.roh), 'Läufe mit gleichem Seed gleich');
  pruefe(a.roh.every(z => z.sieger === 'S' || z.sieger === 'W'), 'nur S und W ohne Gleichstand');
});

laufeTests('Korrektur Gruppe 1: Harness-Kennung, Gleichstand, GTP-Vorgabe').then(ok => {
  fs.rmSync(ordner, {recursive: true, force: true});
  process.exit(ok ? 0 : 1);
});
