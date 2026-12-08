// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* KataGo als dritte Engine (docs/zaehlung-katago-vorabfestlegung.md), ohne echtes KataGo, gegen eine Attrappe:
     1. Antworten lesen: showboard (19 Zeilen, X/O/.), kata-search_analyze (rootInfo visits, 361 Besitzwerte aus Sicht der
        gesuchten Farbe → Schwarz positiv).
     2. Vergleich der Doppelläufe (§5 Stufe A Nr. 4): Punktmengen, Visits, Besitzwerte mit Toleranz 0,001; Stufe B Zugfolge.
     3. Stufe A an 212|337: Tot- und Seki-Liste, Visits ungleich der Vorgabe → technischer Ausfall.
     4. Stufe B: Pass, Füllen, endlos (Zuggrenze nach 150 Halbzügen), Seed über -override-config.
     5. Bericht über alle 14 Stellungen und 16 Fortsetzungen: gültig mit F1 (5 Steine), F2 (19 Regionen), F3; KEIN URTEIL
        bei unruhigen Besitzwerten und bei fehlender Datei.

   Aufruf:  node tests/zaehlung-katago.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const K = require('../auswertung/zaehlung-katago/lauf.js');
const R = require('../auswertung/zaehlung-regelurteil/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const wurzel = path.join(__dirname, '..'), ATTRAPPE = path.join(__dirname, 'zaehlung-katago-attrappe.js');
const WERKZEUG = path.join(wurzel, 'auswertung/zaehlung-katago/lauf.js');
const E = JSON.parse(fs.readFileSync(path.join(wurzel, 'docs/daten/zaehlung-punkte/lauf1/ergebnis.json'), 'utf8'));
const ST = R.regionen(E), NR212 = ST.findIndex(s => s.schluessel.endsWith('|212|337'));
let _verz = null;
const daten = () => {
  if (_verz) return _verz;
  _verz = fs.mkdtempSync(path.join(os.tmpdir(), 'katago-daten-'));
  pruefeGleich(spawnSync('unzip', ['-q', path.join(wurzel, 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip'), '-d', _verz]).status, 0, 'unzip');
  return _verz;
};
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};
const opt = (extra = {}) => ({nr: NR212, seed: 0, daten: daten(), katago: ATTRAPPE, modell: 'netz', ...extra});

test('Antworten lesen: showboard und kata-search_analyze (Vorzeichen je Farbe)', () => {
  const zeilen = ['= MoveNum: 2 HASH: 0', '   A B C D E F G H J K L M N O P Q R S T'];
  for (let y = 0; y < 19; y++) zeilen.push(String(19 - y).padStart(2) + ' ' + Array.from({length: 19}, (_, x) => (y === 0 && x === 0 ? 'X2' : y === 18 && x === 18 ? 'O3' : '. ')).join(''));
  const b = K.brettAusShowboard(zeilen.join('\n'));
  pruefeGleich(b[L.vonGtp('A19')], 1, 'A19 Schwarz'); pruefeGleich(b[L.vonGtp('T1')], 2, 'T1 Weiß');
  let f = null; try { K.brettAusShowboard(zeilen.slice(0, 15).join('\n')); } catch (e) { f = e.message; }
  pruefe(/Brettzeilen/.test(f || ''), 'zu wenige Zeilen → Fehler');
  const own = Array.from({length: 361}, (_, i) => (i === 0 ? '0.75' : '-0.5')).join(' ');
  const roh = `=\ninfo move Q4 visits 3 rootInfo visits 1000 utility 0 ownership ${own}\nplay Q4`;
  pruefeGleich(K.analyseAus(roh, 1).besitz[0], 0.75, 'Suche für Schwarz: Wert unverändert');
  pruefeGleich(K.analyseAus(roh, 2).besitz[0], -0.75, 'Suche für Weiß: Vorzeichen gedreht');
  pruefeGleich(K.analyseAus(roh, 1).visits, 1000, 'Visits');
  f = null; try { K.analyseAus('=\ninfo move Q4 rootInfo visits 1000 ownership 0.1 0.2', 1); } catch (e) { f = e.message; }
  pruefe(/361/.test(f || ''), 'weniger als 361 Besitzwerte → Fehler');
});

test('Doppelläufe: Punktmengen, Visits, Besitz mit Toleranz 0,001, Zugfolge', () => {
  const l = (extra = {}) => ({tot: [1, 2], seki: [], visits: 1000, besitz: new Array(361).fill(0.5), ...extra});
  pruefeGleich(K.vergleicheA(l(), l({besitz: new Array(361).fill(0.5009)})).length, 0, 'Abweichung 0,0009 erlaubt');
  pruefe(K.vergleicheA(l(), l({besitz: new Array(361).fill(0.502)})).some(g => /Besitzwert/.test(g)), 'Abweichung 0,002 ungültig');
  pruefe(K.vergleicheA(l(), l({tot: [1]})).some(g => /Tot-Listen/.test(g)), 'Tot-Listen ungleich');
  pruefe(K.vergleicheA(l(), l({seki: [5]})).some(g => /Seki/.test(g)), 'Seki-Listen ungleich');
  pruefe(K.vergleicheA(l(), l({visits: 999})).some(g => /Visits/.test(g)), 'Visits ungleich');
  const b = (z, extra = {}) => ({zuege: z, tot0: [], totEnde: [], ...extra});
  pruefeGleich(K.vergleicheB(b(['Q4', 'PASS']), b(['Q4', 'PASS'])).length, 0, 'gleiche Zugfolge');
  pruefe(K.vergleicheB(b(['Q4']), b(['R4'])).some(g => /Zugfolgen/.test(g)), 'Zugfolgen ungleich');
  pruefeGleich(K.vergleicheB(b(['Q4'], {fehler: 'Zeitgrenze'}), b(['Q4', 'PASS'])).length, 0, 'Ausfall eines Laufs: kein Vergleichsfehler (U für F3)');
});

test('Stufe A an 212|337: Tot- und Seki-Liste, Besitz; falsche Visits → technischer Ausfall', async () => {
  const a = await mitEnv({ATTRAPPE_TOT: 'S4 T4 S3 T2', ATTRAPPE_SEKI: ''}, () => K.stufeA(opt()));
  pruefe(!a.fehler, 'kein Fehler: ' + a.fehler);
  pruefeGleich(a.tot.map(L.zuGtp).sort().join(' '), 'S3 S4 T2 T4', 'Tot-Liste');
  pruefeGleich(a.besitz.length, 361, '361 Besitzwerte');
  const s4 = L.vonGtp('S4'), b0 = Uint8Array.from(a.log.length ? K.aufbau(NR212, daten()).brett : '', c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));
  pruefeGleich(Math.sign(a.besitz[s4]), b0[s4] === 1 ? 1 : -1, 'Besitz am Stein mit dem Vorzeichen seiner Farbe');
  const f = await mitEnv({ATTRAPPE_VISITS: '999'}, () => K.stufeA(opt()));
  pruefe(/999 statt 1000/.test(f.fehler || ''), 'Visits 999 → Fehler');
});

test('Stufe B: Pass, Füllen, endlos (Zuggrenze), Seed aus -override-config', async () => {
  let b = await mitEnv({ATTRAPPE_MODUS: 'pass'}, () => K.stufeB(opt()));
  pruefe(!b.fehler && b.zuege.length === 2 && !b.zuggrenze, 'zwei Pässe: ' + b.fehler);
  b = await mitEnv({ATTRAPPE_MODUS: 'endlos'}, () => K.stufeB(opt()));
  pruefe(b.zuggrenze && b.zuege.length === K.ZUGGRENZE, 'endlos: Zuggrenze nach 150 Halbzügen');
  b = await mitEnv({ATTRAPPE_MODUS: 'endlos'}, () => K.stufeB(opt({fristMin: -1})));
  pruefe(/Zeitgrenze des Jobs/.test(b.fehler || ''), 'Frist überschritten → technischer Ausfall mit Grund, Datei wird geschrieben');
  pruefeGleich(K.seedName(5, 2), `zaehlung-katago-${K.SEED0 + 22}`, 'Seed-Name');
  const g = await mitEnv({ATTRAPPE_SEED_FUELLEN: '1', ATTRAPPE_FUELLEN: 'T3'}, () => K.stufeB(opt({seed: 0})));
  const u = await mitEnv({ATTRAPPE_SEED_FUELLEN: '1', ATTRAPPE_FUELLEN: 'T3'}, () => K.stufeB(opt({seed: 1})));
  pruefe(g.zuege.join() !== u.zuege.join(), 'Seed wirkt (gerader Seed füllt, ungerader nicht)');
});

const DIAGNOSE = path.join(wurzel, 'auswertung/zaehlung-katago/diagnose.js');
/* Ein „Job“ wie im Workflow: Maschine protokollieren, dann beide Durchläufe nacheinander, alles mit demselben RUNNER_NAME */
function ganzerLauf(env, roh) {
  const e0 = {...process.env, ImageVersion: '20261129.29.1', ...env};
  const maschine = (e, datei) => spawnSync(process.execPath, [DIAGNOSE, 'maschine', '--aus', path.join(roh, datei)], {env: e, encoding: 'utf8'});
  for (let nr = 0; nr < 14; nr++) {
    const e = {...e0, RUNNER_NAME: `runner-a-${nr}`};
    maschine(e, `maschine-a-${nr}.json`);
    const r = spawnSync(process.execPath, [WERKZEUG, 'stufe-a', '--nr', String(nr), '--daten', daten(), '--katago', ATTRAPPE, '--modell', 'netz', '--aus', roh], {env: e, encoding: 'utf8', timeout: 300000});
    if (r.status !== 0) return `Stufe A ${nr}: ${r.stdout}${r.stderr}`.slice(0, 300);
  }
  for (const nr of K.nrStufeB(ST)) for (let j = 0; j < 4; j++) {
    const e = {...e0, RUNNER_NAME: `runner-b-${nr}-${j}`};
    maschine(e, `maschine-b-${nr}-${j}.json`);
    for (const d of [1, 2]) {
      const r = spawnSync(process.execPath, [WERKZEUG, 'stufe-b', '--nr', String(nr), '--seed', String(j), '--durchlauf', String(d), '--daten', daten(), '--katago', ATTRAPPE, '--modell', 'netz', '--aus', roh], {env: e, encoding: 'utf8', timeout: 300000});
      if (r.status !== 0) return `Stufe B ${nr}/${j}/${d}: ${r.stderr}`.slice(0, 300);
    }
  }
  return null;
}
const berichtAus = (roh, extra = []) => {
  const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'katago-aus-'));
  const r = spawnSync(process.execPath, [WERKZEUG, 'bericht', '--roh', roh, '--aus', aus, '--commit', 'e'.repeat(40), ...extra], {encoding: 'utf8'});
  return {status: r.status, md: fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8'), j: JSON.parse(fs.readFileSync(path.join(aus, 'katago.json'), 'utf8'))};
};

test('Bericht: 14 Stellungen, 16 Fortsetzungen gültig; unruhige Besitzwerte und fehlende Datei → KEIN URTEIL', async () => {
  let roh = fs.mkdtempSync(path.join(os.tmpdir(), 'katago-roh-'));
  pruefeGleich(ganzerLauf({ATTRAPPE_TOT: 'S4 T4 S3 T2'}, roh), null, 'Läufe ohne Fehler');
  let B = berichtAus(roh);
  pruefeGleich(B.status, 0, 'gültig: ' + B.j.gruende.join(' | '));
  pruefeGleich(B.j.f1.length, 5, 'F1: fünf strittige Steine');
  pruefeGleich(B.j.f2.length, 19, 'F2: 19 Regionen');
  pruefe(B.j.f3.length >= 2 && B.j.f3.every(r => R.KATEGORIEN.includes(r.kat)), 'F3 mit Kategorien');
  pruefe(B.j.f1.filter(r => r.einheit.endsWith('|212|337')).every(r => r.katago === 'tot'), 'F1: 212|337 nach Attrappe tot');
  /* Nachtrag „Verfahren der Doppelläufe“: Maschine je Job im Ergebnis, Doppelläufe im selben Job */
  pruefeGleich(B.j.verfahren, 'neu', 'Verfahren neu'); pruefeGleich(B.j.maschinen.length, 22, '14 + 8 Maschinenprotokolle');
  pruefe(B.j.maschinen.every(m => m.modell && m.abbild === '20261129.29.1' && m.runner), 'CPU-Modell, Abbild und Runner je Job gespeichert');
  pruefe(/## Maschinen \(je Job\)/.test(B.md) && /Abbild/.test(B.md) && /beide Läufe eines Seeds nacheinander im selben Job/.test(B.md) && /Bei 41\|312, Seed 2, trat je beobachteter Runner-Variante genau eine Zugfolge auf\. Welches Merkmal der Variante den Unterschied verursachte, bleibt offen\./.test(B.md) && !/hängen laut Diagnose|vom CPU-Modell ab/.test(B.md), 'Bericht nennt Maschinen, Verfahren und die Reichweite');
  pruefe(B.j.f3.every(r => r.fortsetzungen.every(f => f.maschine && f.maschine.modell && f.maschine.abbild)), 'F3: Maschine je Seed');
  const kopie = f => { const k = fs.mkdtempSync(path.join(os.tmpdir(), 'katago-roh-')); fs.cpSync(roh, k, {recursive: true}); f(k); return k; };
  let X = berichtAus(kopie(k => fs.unlinkSync(path.join(k, `maschine-b-${NR212}-2.json`))));
  pruefe(X.status === 1 && X.j.gruende.some(g => new RegExp(`Stufe B, Stellung ${NR212}, Seed 2: Maschine nicht protokolliert`).test(g)), 'Maschine fehlt → KEIN URTEIL');
  X = berichtAus(kopie(k => { const f = path.join(k, `maschine-a-3.json`), m = JSON.parse(fs.readFileSync(f)); m.abbild = null; fs.writeFileSync(f, JSON.stringify(m)); }));
  pruefe(X.status === 1 && X.j.gruende.some(g => /Stellung 3: Maschinenprotokoll ohne CPU-Modell oder Abbild/.test(g)), 'Abbild fehlt → KEIN URTEIL');
  X = berichtAus(kopie(k => { const f = path.join(k, `stufe-b-${NR212}-1-2.json`), l = JSON.parse(fs.readFileSync(f)); l.runner = 'anderer-runner'; fs.writeFileSync(f, JSON.stringify(l)); }));
  pruefe(X.status === 1 && X.j.gruende.some(g => /Seed 1: Durchläufe nicht im selben Job/.test(g)), 'Doppellauf auf verschiedenen Runnern → KEIN URTEIL');
  X = berichtAus(kopie(k => { for (const f of fs.readdirSync(k)) if (/^maschine-/.test(f)) fs.unlinkSync(path.join(k, f)); }), ['--verfahren', 'alt']);
  pruefe(X.status === 0 && X.j.verfahren === 'alt' && /Verfahren der Doppelläufe: alt/.test(X.md) && !/## Maschinen/.test(X.md), 'altes Verfahren (Lauf 3) ohne Maschinendateien bleibt lesbar');
  pruefe(berichtAus(kopie(k => { for (const f of fs.readdirSync(k)) if (/^maschine-/.test(f)) fs.unlinkSync(path.join(k, f)); })).status === 1, 'ohne --verfahren alt verlangt der Bericht die Maschinen');
  fs.unlinkSync(path.join(roh, 'stufe-b-' + NR212 + '-2-2.json'));
  B = berichtAus(roh);
  pruefe(B.status === 1 && B.j.gruende.some(g => /Seed 2: 1 Läufe statt 2/.test(g)), 'fehlende Datei → KEIN URTEIL');
  roh = fs.mkdtempSync(path.join(os.tmpdir(), 'katago-roh-'));
  const zaehler = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'unruhig-')), 'z');
  pruefeGleich(ganzerLauf({ATTRAPPE_UNRUHIG: zaehler}, roh), null, 'unruhige Läufe ohne technischen Fehler');
  B = berichtAus(roh);
  pruefe(B.status === 1 && B.j.gruende.some(g => /Besitzwert weicht/.test(g)), 'unruhige Besitzwerte → KEIN URTEIL');
});

test('Workflow passt zum Werkzeug: Stufe-B-Matrix, Prüfsummen, Netz leer oder passend zum Nachtrag „Netz“', () => {
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/zaehlung-katago.yml'), 'utf8');
  pruefe(w.includes(`nr: [${K.nrStufeB(ST).join(', ')}]`), 'Matrix der Stufe B = Stellungen 212|337 und 41|312');
  pruefe(/stufe-b:[\s\S]*?matrix:\s+nr: \[4, 5\]\s+seed: \[0, 1, 2, 3\]/.test(w) && !/durchlauf: \[1, 2\]/.test(w), 'Stufe B: ein Job je Stellung und Seed (8 Jobs), keine Durchlauf-Matrix');
  pruefe(/for d in 1 2; do\s+node auswertung\/zaehlung-katago\/lauf\.js stufe-b --nr "\$NR" --seed "\$SEED" --durchlauf "\$d"/.test(w.slice(w.indexOf('  stufe-b:'), w.indexOf('  sichern:'))), 'Stufe B: beide Durchläufe nacheinander im selben Job');
  pruefe(w.includes('diagnose.js maschine --aus "roh/maschine-a-$NR.json"') && w.includes('diagnose.js maschine --aus "roh/maschine-b-$NR-$SEED.json"'), 'Maschine je Job protokolliert (Stufe A und B)');
  pruefe(w.includes('name: katago-b-${{ matrix.nr }}-${{ matrix.seed }}') && !w.includes('katago-b-${{ matrix.nr }}-${{ matrix.seed }}-${{ matrix.durchlauf }}'), 'Artefakt je Stellung und Seed');
  pruefe(w.includes('KATAGO_ZIP_SHA: 33e79780dbe3bf6ee859e16f64952cdfc90f7210c8f71ad978ffcba85ad20d79'), 'Digest des Zips wie in §4');
  /* Netz: entweder alle drei leer (vor dem Nachtrag „Netz“) oder alle drei gesetzt, zueinander passend und mit Dateiname
     und SHA-256 genau so im Nachtrag „Netz“ der Vorabfestlegung */
  const wert = k => { const m = new RegExp(`^  ${k}: '([^']*)'$`, 'm').exec(w); pruefe(m, k + ' im Workflow'); return m ? m[1] : null; };
  const datei = wert('NETZ_DATEI'), url = wert('NETZ_URL'), sha = wert('NETZ_SHA');
  if (!datei && !url && !sha) pruefe(true, 'Netz noch nicht festgelegt (alle drei leer)');
  else {
    pruefe(/^kata1-b(18c384nbt|15c192)-.*\.bin\.gz$/.test(datei) && !/zhizi/.test(datei), 'Netzname kata1 b18c384nbt/b15c192 ohne zhizi');
    pruefe(url.endsWith('/' + datei), 'URL endet auf den Dateinamen');
    pruefe(/^[0-9a-f]{64}$/.test(sha), 'SHA-256 mit 64 Hexzeichen');
    const doc = fs.readFileSync(path.join(wurzel, 'docs/zaehlung-katago-vorabfestlegung.md'), 'utf8');
    const netz = doc.split('## Nachtrag: Netz')[1] || '';
    pruefe(netz.includes(datei) && netz.includes(sha), 'Dateiname und SHA-256 stehen im Nachtrag „Netz“');
  }
  const cfg = fs.readFileSync(K.KONFIG, 'utf8');
  for (const z of ['rules = chinese', 'maxVisits = 1000', 'numSearchThreads = 1', 'numEigenThreadsPerModel = 1', 'chosenMoveTemperature = 0', 'allowResignation = false', 'ponderingEnabled = false'])
    pruefe(cfg.split('\n').includes(z), 'Konfiguration: ' + z);
});

laufeTests('Zählung: KataGo als dritte Engine').then(ok => process.exit(ok ? 0 : 1));
