// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Regelurteil mit Fuego (docs/zaehlung-regelurteil-vorabfestlegung.md), ohne echtes Fuego:
     1. Einheiten: aus docs/daten/zaehlung-punkte/lauf1/ergebnis.json genau 14 Stellungen und 19 Regionen (10 mit
        beiden Randfarben, 9 mit einer).
     2. Zählung nach §4: tote Steine entfernt; Region mit einer Randfarbe für diese Farbe (auch ein Auge im Seki);
        gemeinsame Freiheit und der Punkt eines toten Steins in gemischter Region für niemanden.
     3. App- und GNU-Go-Zuordnung je Regionspunkt aus der Diagnose (206|341: G19, H19, J19 GNU Schwarz, App neutral).
     4. Kategorien mechanisch: A, G, K (fertig), N (alle Fortsetzungen gleich, anders als Z0), U (Ausfall, uneiniges
        Ausgangsurteil, Zuggrenze, uneinige Fortsetzungen).
     5. Fortsetzungen gegen eine Fuego-Attrappe: Pass → fertig; Füllen → N; Seed-abhängig → U; endlos → Zuggrenze, U;
        unruhige Antworten (Doppelläufe ungleich) → KEIN URTEIL für den ganzen Lauf.
     6. Bericht: 14 Stellungen gegen die Attrappe gültig mit 19 Urteilen; fehlt eine Stellung, KEIN URTEIL.

   Aufruf:  node tests/zaehlung-regelurteil.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const R = require('../auswertung/zaehlung-regelurteil/lauf.js');
const P = require('../auswertung/zaehlung-punkte/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const wurzel = path.join(__dirname, '..');
const E = JSON.parse(fs.readFileSync(path.join(wurzel, 'docs/daten/zaehlung-punkte/lauf1/ergebnis.json'), 'utf8'));
const ATTRAPPE = path.join(__dirname, 'zaehlung-regelurteil-attrappe.js');
let _verz = null;
const daten = () => {
  if (_verz) return _verz;
  _verz = fs.mkdtempSync(path.join(os.tmpdir(), 'regelurteil-'));
  pruefeGleich(spawnSync('unzip', ['-q', path.join(wurzel, 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip'), '-d', _verz]).status, 0, 'unzip');
  return _verz;
};
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};
const ST = R.regionen(E);
const nrVon = s => ST.findIndex(x => x.schluessel.includes(s));
const brett = zeilen => Uint8Array.from(zeilen.join('').padEnd(361, '.'), c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));

test('Einheiten: 14 Stellungen, 19 Regionen, 10 mit beiden Randfarben, 9 mit einer', () => {
  pruefeGleich(ST.length, 14, 'Stellungen');
  const alle = ST.flatMap(s => s.regionen);
  pruefeGleich(alle.length, 19, 'Regionen');
  pruefeGleich(alle.filter(r => r.rand === 'SW').length, 10, 'beide Randfarben');
  pruefeGleich(alle.filter(r => r.rand !== 'SW').length, 9, 'eine Randfarbe');
});

test('Zählung nach §4: tote Steine, einfarbige Region, Seki-Auge, gemeinsame Freiheit', () => {
  /* A19 Schwarz, B19 Weiß tot, C19 Weiß: ohne B19 grenzt die leere Fläche an beide Farben → B19 zählt für niemanden */
  let w = R.zaehle(brett(['XOO']), [L.vonGtp('B19')]);
  pruefeGleich(w[L.vonGtp('B19')], 0, 'Punkt eines toten Steins in gemischter Region: niemand');
  pruefeGleich(w[L.vonGtp('A19')], 1, 'lebender Stein zählt für seine Farbe');
  /* Schwarz umschließt A19 (B19, A18, B18): A19 ist einfarbig berandet → Schwarz, auch wenn die Steine in Seki stünden */
  w = R.zaehle(brett(['.X'.padEnd(19, '.'), 'XX'.padEnd(19, '.'), '..O']), []);
  pruefeGleich(w[L.vonGtp('A19')], 1, 'einfarbig umschlossenes Auge zählt für den Besitzer');
  pruefeGleich(w[L.vonGtp('C19')], 0, 'gemeinsame große Fläche mit beiden Randfarben: niemand');
});

test('Zuordnungen aus der Diagnose: 206|341 E19 F19 G19 H19 J19 App 0, GNU Go 0 0 1 1 1', () => {
  const st = ST[nrVon('|206|')];
  const a = P.auswahl(P.ladeZeilen(daten())).find(x => x.schluessel === st.schluessel && x.wo === st.wo);
  const z = R.zuordnungen(a.x.brett, st.gnugoTote, st.stellen);
  pruefeGleich(['E19', 'F19', 'G19', 'H19', 'J19'].map(p => z.app[L.vonGtp(p)]).join(','), '0,0,0,0,0', 'App');
  pruefeGleich(['E19', 'F19', 'G19', 'H19', 'J19'].map(p => z.gnu[L.vonGtp(p)]).join(','), '0,0,1,1,1', 'GNU Go');
});

test('Kategorien mechanisch: A, G, K, N, U', () => {
  const p = ['A19', 'B19'], app = new Int8Array(361), gnu = new Int8Array(361); gnu[L.vonGtp('B19')] = 1;
  const seed = (w0, wE, extra = {}) => ({seed: 1, wert0: w0, wertEnde: wE, ...extra});
  const w = (a, b) => { const x = new Array(361).fill(0); x[L.vonGtp('A19')] = a; x[L.vonGtp('B19')] = b; return x; };
  const r = {punkte: p, app, gnu};
  pruefeGleich(R.kategorie(r, Array(4).fill(seed(w(0, 0), w(0, 0)))).kat, 'A', 'fertig, App gleich');
  pruefeGleich(R.kategorie(r, Array(4).fill(seed(w(0, 1), w(0, 1)))).kat, 'G', 'fertig, GNU Go gleich');
  pruefeGleich(R.kategorie(r, Array(4).fill(seed(w(-1, 1), w(-1, 1)))).kat, 'K', 'fertig, keiner');
  const n = R.kategorie(r, Array(4).fill(seed(w(0, 0), w(0, 1))));
  pruefeGleich(n.kat, 'N', 'nicht fertig'); pruefeGleich(n.gnuGleichZ1, true, 'GNU Go trifft das Ergebnis');
  pruefe(/uneinig/.test(R.kategorie(r, [seed(w(0, 0), w(0, 1)), seed(w(0, 0), w(0, 0)), seed(w(0, 0), w(0, 1)), seed(w(0, 0), w(0, 1))]).grund), 'Fortsetzungen uneinig → U');
  pruefe(/Ausgangsurteil uneinig/.test(R.kategorie(r, [seed(w(0, 1), w(0, 1)), seed(w(0, 0), w(0, 1)), seed(w(0, 0), w(0, 1)), seed(w(0, 0), w(0, 1))]).grund), 'Z0 uneinig → U');
  pruefe(/Zuggrenze/.test(R.kategorie(r, [seed(w(0, 0), w(0, 0), {zuggrenze: true}), ...Array(3).fill(seed(w(0, 0), w(0, 0)))]).grund), 'Zuggrenze → U');
  pruefe(/Ausfall/.test(R.kategorie(r, [seed(null, null, {fehler: 'x'}), ...Array(3).fill(seed(w(0, 0), w(0, 0)))]).grund), 'Ausfall → U');
});

test('Fortsetzungen gegen die Fuego-Attrappe (206|341): Pass, Füllen, Seed-abhängig, endlos, unruhig', async () => {
  const nr = nrVon('|206|'), st = ST[nr];
  const lauf = env => mitEnv({ATTRAPPE_TOT: st.gnugoTote.join(' '), ...env}, () => R.stellung({nr, daten: daten(), fuego: ATTRAPPE}));
  const urteil = async env => { const r = await lauf(env); const z = R.zuordnungen(r.brett, r.gnugoTote, r.stellen);
    return R.kategorie({...st.regionen[0], app: z.app, gnu: z.gnu}, r.seeds); };
  pruefeGleich((await urteil({ATTRAPPE_MODUS: 'pass'})).kat, 'A', 'Pass: fertig, Z0 nach §4 = App');
  const n = await urteil({ATTRAPPE_MODUS: 'fuellen', ATTRAPPE_FUELLEN: 'G19 H19 J19'});
  pruefeGleich(n.kat, 'N', 'Füllen: nicht fertig');
  pruefe(/uneinig/.test((await urteil({ATTRAPPE_SEED_FUELLEN: '1', ATTRAPPE_FUELLEN: 'G19 H19 J19'})).grund || ''), 'Seed-abhängig: U uneinig');
  const g = await lauf({ATTRAPPE_MODUS: 'endlos'});
  pruefe(g.seeds.every(s => s.zuggrenze && s.zuege.length === R.ZUGGRENZE), 'endlos: Zuggrenze nach 150 Halbzügen');
  const u = await lauf({ATTRAPPE_MODUS: 'pass', ATTRAPPE_UNRUHIG: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'unruhig-')), 'zaehler')});
  pruefe(u.seeds.every(s => s.ungleich), 'unruhig: Doppelläufe als ungleich markiert');
  const B = R.bericht([u], E);
  pruefe(!B.gueltig && B.gruende.some(g => /zwei Läufe ungleich/.test(g)), 'unruhig: KEIN URTEIL für den ganzen Lauf');
});

test('Bericht: 14 Stellungen gegen die Attrappe gültig mit 19 Urteilen; fehlende Stellung → KEIN URTEIL', async () => {
  const roh = fs.mkdtempSync(path.join(os.tmpdir(), 'regelurteil-roh-')), aus = fs.mkdtempSync(path.join(os.tmpdir(), 'regelurteil-aus-'));
  const werkzeug = path.join(wurzel, 'auswertung/zaehlung-regelurteil/lauf.js');
  for (let nr = 0; nr < 14; nr++) {
    const r = spawnSync(process.execPath, [werkzeug, 'stellung', '--nr', String(nr), '--daten', daten(), '--fuego', ATTRAPPE, '--aus', roh], {encoding: 'utf8', timeout: 300000});
    pruefeGleich(r.status, 0, `Stellung ${nr}: ${r.stderr.slice(0, 200)}`);
  }
  let r = spawnSync(process.execPath, [werkzeug, 'bericht', '--roh', roh, '--aus', aus, '--commit', 'd'.repeat(40)], {encoding: 'utf8'});
  pruefeGleich(r.status, 0, 'Bericht gültig');
  const U = JSON.parse(fs.readFileSync(path.join(aus, 'urteile.json'), 'utf8'));
  pruefeGleich(U.urteile.length, 19, '19 Urteile');
  pruefe(U.urteile.every(u => R.KATEGORIEN.includes(u.kat)), 'Kategorien aus der Liste');
  pruefe(U.urteile.every(u => !/Ausfall/.test(u.grund || '')), 'kein technischer Ausfall gegen die passende Attrappe');
  pruefe(/^[0-9a-f]{64}$/.test(U.ergebnisSha256), 'SHA-256 von ergebnis.json festgehalten');
  pruefe(/beide Randfarben: 10 Regionen/.test(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8')), 'Zusammenfassung je Gruppe');
  fs.unlinkSync(path.join(roh, 'stellung-3.json'));
  r = spawnSync(process.execPath, [werkzeug, 'bericht', '--roh', roh, '--aus', aus, '--commit', 'd'.repeat(40)], {encoding: 'utf8'});
  pruefeGleich(r.status, 1, 'fehlende Stellung: Exit 1');
  pruefe(/Stellung 3 fehlt/.test(fs.readFileSync(path.join(aus, 'bericht.md'), 'utf8')), 'Grund im Bericht');
});

laufeTests('Zählung: Regelurteil mit Fuego').then(ok => process.exit(ok ? 0 : 1));
