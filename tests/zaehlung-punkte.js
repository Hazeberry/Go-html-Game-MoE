// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punktklassen der 16 Stellungen (docs/zaehlung-punkte-vorabfestlegung.md), ohne echtes GNU Go:
     1. Auswahlregel (§3) an den archivierten Stufe-C-Daten: genau die 16 Stellungen mit d_archiv wie in §3; jede
        andere Menge ist KEIN URTEIL.
     2. Belegung (§4, §7 Nr. 3): alle 16 Belegungen sind gültig; eine Kette ohne Freiheit wird erkannt; die
        Steine der Belegung lassen sich in fester Reihenfolge ohne Schlagen setzen (eigene Prüfung).
     3. Gegenprobe Zugfolge: an den 14 Anfangsstellungen ergibt das Archiv genau die gespeicherte Belegung.
     4. Auswertung (§6) gegen eine Attrappe: Klassen, Bilanz gegen d_neu (r = 0), Rest r ≠ 0 bei verschobenem
        final_score, d_neu − d_archiv getrennt; die Stellung 206|341 mit den Zahlen der Zähldiagnose (G19, H19, J19
        als G-N, d_neu −3, final_score B+139.5).
     5. Gültigkeit (§7): nicht wiederholbare Antworten, Punkt in zwei Listen, falsche Version → KEIN URTEIL.
     6. Ganzer Lauf gegen die Attrappe: 16 Stellungen, 14 mit Gegenprobe, Bericht mit allen Spalten.
   Das echte GNU Go läuft nur in tests/zaehlung-punkte-gnugo.js und in GitHub Actions.

   Aufruf:  node tests/zaehlung-punkte.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const P = require('../auswertung/zaehlung-punkte/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const wurzel = path.join(__dirname, '..');
const ZIP = path.join(wurzel, 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip');
const ATTRAPPE = path.join(__dirname, 'zaehlung-punkte-attrappe.js');
let _verz = null;
function daten() {
  if (_verz) return _verz;
  _verz = fs.mkdtempSync(path.join(os.tmpdir(), 'zaehlung-punkte-'));
  const u = spawnSync('unzip', ['-q', ZIP, '-d', _verz], {encoding: 'utf8'});
  if (u.status !== 0) throw new Error('unzip: ' + (u.stderr || u.error));
  return _verz;
}
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};
const finde = (aus, s, wo) => aus.find(a => a.schluessel === s && a.wo === wo);

test('Auswahlregel: genau die 16 Stellungen aus §3, mit d_archiv', () => {
  const zeilen = P.ladeZeilen(daten());
  pruefeGleich(zeilen.length, 563, 'Ergebniszeilen');
  const aus = P.auswahl(zeilen);
  pruefeGleich(aus.length, 16, 'Stellungen');
  pruefeGleich(new Set(aus.map(a => a.schluessel)).size, 15, 'Einheiten');
  pruefeGleich(P.pruefeAuswahl(aus).length, 0, 'gleich der Tabelle in §3');
  pruefeGleich(P.pruefeAuswahl(aus.slice(1)).length, 1, 'eine fehlende Stellung ist KEIN URTEIL');
  pruefeGleich(P.pruefeAuswahl([...aus, {...aus[0], wo: 'ende', dArchiv: 5}]).length, 1, 'eine zusätzliche Stellung ist KEIN URTEIL');
});

test('Belegung: alle 16 gültig, Kette ohne Freiheit erkannt, Setzen ohne Schlagen', () => {
  const aus = P.auswahl(P.ladeZeilen(daten()));
  for (const a of aus) {
    pruefeGleich(P.brettFehler(a.x.brett), null, `${a.schluessel} ${a.wo}`);
    /* eigene Prüfung: jeder play-Befehl setzt einen Stein, ohne zu schlagen oder Selbstmord zu sein */
    const b = new Uint8Array(361), NB = i => { const x = i % 19, y = Math.floor(i / 19), n = []; if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19); return n; };
    const frei = i => { const c = b[i], s = [i], seen = new Set(s); let f = 0; for (let k = 0; k < s.length; k++) for (const n of NB(s[k])) { if (!b[n]) f++; else if (b[n] === c && !seen.has(n)) { seen.add(n); s.push(n); } } return f; };
    for (const z of P.zuegeBelegung(a.x.brett)) {
      const [, farbe, pkt] = z.split(' '), i = L.vonGtp(pkt); b[i] = farbe === 'black' ? 1 : 2;
      for (const n of [i, ...NB(i)]) if (b[n]) pruefe(frei(n) > 0, `${a.schluessel}: ${z} ließe eine Kette ohne Freiheit`);
    }
    pruefeGleich(Array.from(b, c => '.XO'[c]).join(''), a.x.brett, `${a.schluessel} ${a.wo}: Belegung vollständig gesetzt`);
  }
  pruefe(/ohne Freiheit/.test(P.brettFehler('X' + 'O' + '.'.repeat(17) + 'O' + '.'.repeat(341)) || ''), 'A19 ohne Freiheit erkannt');
  pruefe(/361/.test(P.brettFehler('X') || ''), 'zu kurze Belegung erkannt');
});

test('Gegenprobe: an den 14 Anfangsstellungen ergibt die Zugfolge genau die Belegung', () => {
  const aus = P.auswahl(P.ladeZeilen(daten())).filter(a => a.wo === 'anfang');
  pruefeGleich(aus.length, 14, 'Anfangsstellungen');
  const arch = L.leseJsonl(path.join(wurzel, 'docs/daten/pwa-vergleich/lauf1/m1.jsonl.gz'));
  for (const a of aus) {
    const zf = P.zugfolge(arch.find(q => q.nr === a.r.nr), a.r.index);
    pruefeGleich(zf.brett, a.x.brett, `${a.schluessel}: Zugfolge = Belegung`);
    pruefeGleich(zf.befehle.length, a.r.index + 1, `${a.schluessel}: Züge bis einschließlich Index`);
  }
});

test('Auswertung 206|341 gegen die Attrappe: G19, H19, J19 als G-N, d_neu −3, r = 0, final_score B+139.5', async () => {
  const a = finde(P.auswahl(P.ladeZeilen(daten())), 'alte PWA|m1.jsonl.gz|206|341', 'anfang');
  const w = await mitEnv({ATTRAPPE_TOT: a.x.tote.join(' '), ATTRAPPE_GEBIET_S: 'G19 H19 J19'},
    () => P.wegMessen(ATTRAPPE, a.r.seed, P.zuegeBelegung(a.x.brett), a.x.brett, a.dArchiv, a.x));
  pruefeGleich(w.gruende.length, 0, 'gültig: ' + w.gruende.join(' | '));
  const e = w.auswertung;
  pruefeGleich(e.finalScore, 'B+139.5', 'final_score');
  pruefeGleich(e.flaecheApp, 136.5, 'Fläche nach App-Regel');
  pruefeGleich(e.dNeu, -3, 'd_neu');
  pruefeGleich(e.summe, -3, 'Σ(a−g)');
  pruefeGleich(e.rest, 0, 'Rest r');
  pruefeGleich(e.klassen['G-N'], 3, 'drei Punkte G-N');
  pruefeGleich(e.stellen.map(s => s.punkt).sort().join(' '), 'G19 H19 J19', 'die drei Punkte');
  pruefeGleich(e.wiedergabe.dNeuMinusDArchiv, 0, 'd_neu − d_archiv');
  pruefeGleich(e.wiedergabe.finalScoreGleich, true, 'final_score wie Stufe C');
  pruefeGleich(e.wiedergabe.totListeGleich, true, 'Tot-Liste wie Stufe C');
  pruefe(e.regionen.some(r => r.rand === 'SW' && r.punkte.includes('G19')), 'gemischt berandete Region ausgewiesen');
});

test('Bilanz gegen d_neu, nicht gegen d_archiv: verschobenes final_score gibt Rest r, d_neu − d_archiv getrennt', async () => {
  const a = finde(P.auswahl(P.ladeZeilen(daten())), 'alte PWA|m1.jsonl.gz|206|341', 'anfang');
  const w = await mitEnv({ATTRAPPE_TOT: a.x.tote.join(' '), ATTRAPPE_GEBIET_S: 'G19 H19 J19', ATTRAPPE_FINAL_PLUS: '2'},
    () => P.wegMessen(ATTRAPPE, a.r.seed, P.zuegeBelegung(a.x.brett), a.x.brett, a.dArchiv, a.x));
  pruefeGleich(w.gruende.length, 0, 'ein Rest ist kein Grund für KEIN URTEIL');
  pruefeGleich(w.auswertung.dNeu, -5, 'd_neu');
  pruefeGleich(w.auswertung.rest, -2, 'Rest r = d_neu − Σ(a−g)');
  pruefeGleich(w.auswertung.bilanzGehtAuf, false, 'Bilanz geht nicht auf');
  pruefeGleich(w.auswertung.wiedergabe.dNeuMinusDArchiv, -2, 'd_neu − d_archiv getrennt');
  /* ohne Abweichung der Klassen: Bilanz geht auf, auch wenn d_archiv ≠ d_neu */
  const w2 = await mitEnv({ATTRAPPE_TOT: a.x.tote.join(' ')}, () => P.wegMessen(ATTRAPPE, a.r.seed, P.zuegeBelegung(a.x.brett), a.x.brett, a.dArchiv, a.x));
  pruefeGleich(w2.auswertung.dNeu, 0, 'd_neu 0 ohne G-N');
  pruefeGleich(w2.auswertung.rest, 0, 'Bilanz geht auf');
  pruefeGleich(w2.auswertung.wiedergabe.dNeuMinusDArchiv, 3, 'Archivabweichung nicht reproduziert, getrennt ausgewiesen');
});

test('Klassen: toter Stein in gemischter Region → T; Dame, die die App einer Farbe gibt → D-B', () => {
  const log = (st, fs_, liste) => [['list_stones black', '= ' + st.b], ['list_stones white', '= ' + st.w], ['final_score', '= ' + fs_],
    ...Object.entries(liste).map(([k, v]) => [`final_status_list ${k}`, '= ' + v])].map(([befehl, antwort]) => ({befehl, antwort}));
  const alle = Array.from({length: 361}, (_, i) => L.zuGtp(i));
  /* (a) Schwarz A19, Weiß C19 lebend, Weiß B19 tot: ohne B19 grenzt die eine leere Region an beide Farben, die App zählt
     B19 neutral, GNU Go gibt den Punkt des toten Steins Schwarz → T; alle übrigen leeren Punkte Dame bei beiden */
  const leerA = alle.filter(p => !['A19', 'B19', 'C19'].includes(p));
  const a = P.auswerte('XOO' + '.'.repeat(358), log({b: 'A19', w: 'B19 C19'}, 'W+6.5', {alive: 'A19 C19', dead: 'B19', seki: '', white_territory: '', black_territory: '', dame: leerA.join(' ')}), 0, null);
  pruefeGleich(a.gruende.length, 0, '(a) gültig');
  pruefeGleich(a.klassen.T, 1, '(a) ein Punkt T');
  pruefeGleich(a.stellen[0].punkt, 'B19', '(a) der Punkt des toten Steins');
  pruefeGleich(a.dNeu, -1, '(a) d_neu = −7,5 − (−6,5)');
  pruefeGleich(a.rest, 0, '(a) Bilanz geht auf');
  /* (b) nur Schwarz A19: die App gibt das ganze Brett Schwarz; GNU Go nennt A18 Dame → D-B */
  const leerB = alle.filter(p => p !== 'A19');
  const b = P.auswerte('X' + '.'.repeat(360), log({b: 'A19', w: ''}, 'B+352.5', {alive: 'A19', dead: '', seki: '', white_territory: '', black_territory: leerB.filter(p => p !== 'A18').join(' '), dame: 'A18'}), 0, null);
  pruefeGleich(b.gruende.length, 0, '(b) gültig');
  pruefeGleich(b.klassen['D-B'], 1, '(b) ein Punkt D-B');
  pruefeGleich(b.dNeu, 1, '(b) d_neu = 353,5 − 352,5');
  pruefeGleich(b.rest, 0, '(b) Bilanz geht auf');
});

test('Gültigkeit: unruhige Antworten, Punkt in zwei Listen, falsche Version → KEIN URTEIL', async () => {
  const a = finde(P.auswahl(P.ladeZeilen(daten())), 'alte PWA|m1.jsonl.gz|206|341', 'anfang');
  const lauf = env => mitEnv(env, () => P.wegMessen(ATTRAPPE, a.r.seed, P.zuegeBelegung(a.x.brett), a.x.brett, a.dArchiv, a.x));
  pruefe((await lauf({ATTRAPPE_UNRUHIG: '1'})).gruende.some(g => /nicht identisch/.test(g)), 'zwei Läufe ungleich');
  pruefe((await lauf({ATTRAPPE_DOPPELT: '1'})).gruende.some(g => /mehreren Listen/.test(g)), 'Punkt in zwei Listen');
  const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'zp-aus-'));
  const r = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/zaehlung-punkte/lauf.js'), 'lauf', '--daten', daten(), '--zip', ZIP,
    '--aus', aus, '--commit', 'a'.repeat(40), '--gnugo', ATTRAPPE], {encoding: 'utf8', env: {...process.env, ATTRAPPE_VERSION: 'GNU Go 3.7'}, timeout: 600000});
  pruefeGleich(r.status, 1, 'Exit 1 bei falscher Version');
  pruefe(/GNU-Go-Version/.test(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8')), 'Grund im Bericht');
});

test('Ganzer Lauf gegen die Attrappe: 16 Stellungen, 14 Gegenproben, Bericht', () => {
  const aus = fs.mkdtempSync(path.join(os.tmpdir(), 'zp-aus-'));
  const r = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/zaehlung-punkte/lauf.js'), 'lauf', '--daten', daten(), '--zip', ZIP,
    '--aus', aus, '--commit', 'b'.repeat(40), '--gnugo', ATTRAPPE], {encoding: 'utf8', timeout: 600000});
  pruefeGleich(r.status, 0, 'Exit 0: ' + (r.stderr || '').slice(0, 300) + (r.stdout || '').split('\n').find(l => /KEIN URTEIL/.test(l)));
  const E = JSON.parse(fs.readFileSync(path.join(aus, 'ergebnis.json'), 'utf8'));
  pruefeGleich(E.gueltig, true, 'gültig');
  pruefeGleich(E.stellungen.length, 16, 'Stellungen');
  pruefeGleich(E.stellungen.filter(e => e.gegenprobe && e.gegenprobe.finalScoreGleich && e.gegenprobe.listenGleich).length, 14, 'Gegenproben gleich');
  pruefe(E.stellungen.every(e => e.wege.belegung && e.wege.belegung.bilanzGehtAuf), 'Attrappe: Bilanz geht überall auf');
  const md = fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8');
  for (const s of ['Rest r', 'd_neu − d_archiv', 'Tot-Liste wie Archiv', 'final_score wie Archiv', 'Rest der Punktbilanz', 'Abweichung vom Archiv', 'Gegenprobe Zugfolge', 'G-N']) pruefe(md.includes(s), 'Bericht nennt ' + s);
  pruefe(fs.existsSync(path.join(aus, 'gtp-belegung.json')), 'Rohantworten gesichert');
});

test('Bedienfehler: ohne --commit Exit 2', () => {
  const r = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/zaehlung-punkte/lauf.js'), 'lauf', '--daten', 'x', '--zip', 'y', '--aus', 'z'], {encoding: 'utf8'});
  pruefeGleich(r.status, 2, 'Exit 2');
});

laufeTests('Zählung: Punktklassen der 16 Stellungen').then(ok => process.exit(ok ? 0 : 1));
