// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Rohfläche als Aufgabebremse: ganzer Weg im Kleinen mit echtem Harness und echtem GNU Go (docs/aufgabe-rohflaeche-vorabfestlegung.md §9).
   Eine Partie wird bis zu zwei Pässen gespielt, bewertet, wiederholt und ohne Eingriff gegengeprüft, danach läuft der Bericht. Gespielt wird mit
   6 Simulationen und einer niedrigen Aufgabeschwelle; der Seed liegt außerhalb von Messung und Probe.

   Aufruf:  node tests/aufgabe-rohflaeche-gnugo.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawn} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');
const L = require('../auswertung/aufgabe-rohflaeche/lauf.js');

const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad(), COMMIT = 'a'.repeat(40), WERKZEUG = path.join(__dirname, '..', 'auswertung', 'aufgabe-rohflaeche', 'lauf.js');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabe-rohflaeche-gnugo-')), alt = path.join(ordner, 'alt'), stand = path.join(ordner, 'stand');
const PLAN = {start: 13, n: 1, teile: 1, wdh: 1, spiel: 1}, KONFIG = {...L.KONFIG, spec: 'mctsFixedSims=6,resignMinMoves=6,resignQ=0.6', hash: null};

test('Ganzer Weg: Partie bis zu zwei Pässen, Urteil von GNU Go, Wiederholung und Spiel ohne Eingriff ergeben einen gültigen Bericht', async () => {
  if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
  let meta = null; try { meta = L.vorbereiten(alt, COMMIT); } catch (e) { /* unten */ }
  if (!braucht('GIT_ENGINE', !!meta, `${L.STAND.slice(0, 8)} fehlt`)) return {skip: `Commit ${L.STAND.slice(0, 8)} nicht verfügbar (flacher Klon)`};
  const E = L.ladeEngine(alt); KONFIG.hash = L.kennung(E, KONFIG);
  /* Teil und Kontrolle zugleich, jeder in seinem Prozess */
  const status = await Promise.all([0, 'kontrolle'].map(teil => new Promise(ok => {
    const k = spawn(process.execPath, ['-e', `require(${JSON.stringify(WERKZEUG)}).teil(${JSON.stringify({plan: PLAN, konfig: KONFIG, teil, alt, aus: stand, gnugo: ECHT})}).then(n => process.exit(n ? 1 : 0))`],
      {env: {...process.env, GITHUB_SHA: COMMIT}, stdio: 'ignore', timeout: 600000});
    k.on('close', ok);
  })));
  pruefeGleich(status.join(), '0,0', 'beide Teile');
  const l = L.ladeLauf(stand, 13, 'haupt'), teileMeta = Object.fromEntries(['0', 'kontrolle'].map(t => [t, JSON.parse(fs.readFileSync(path.join(stand, `meta-${t}.json`), 'utf8'))]));
  pruefeGleich(L.endeArt(l.roh.ereignisse, 600), 'regulaer', 'Vorbedingung: zwei Pässe'); pruefe(L.istFall(l.prot), 'Vorbedingung: ein Q-Fall');
  pruefe(L.vollesUrteil(l.gnu) && l.gnu.hash === l.roh.final_board_hash && l.gnu.ohne.stand - l.gnu.mit.stand === 7.5, `Urteil ${JSON.stringify(l.gnu)}`);
  const a = L.auswerten(E, (seed, art) => L.ladeLauf(stand, seed, art), {modus: 'haupt', plan: PLAN, konfig: KONFIG, commit: COMMIT, meta, teileMeta, dateien: fs.readdirSync(stand), indexGleich: true});
  pruefeGleich(a.gruende.join(' | '), '', 'gültig ohne Beanstandung');
  pruefe(a.faelle === 1 && a.daten[0].gewinner === (l.gnu.mit.stand > 0 ? 'S' : 'W'), 'Sieger nach GNU Go'); pruefe(/^## Urteil$/m.test(L.bericht(a)), 'Bericht mit Urteil');
  /* Regel 7 mit echten Daten: ohne Urteil auf beiden Seiten nicht bestanden */
  const b = L.auswerten(E, (seed, art) => ({...L.ladeLauf(stand, seed, art), gnu: null}), {modus: 'haupt', plan: PLAN, konfig: KONFIG, commit: COMMIT, meta, teileMeta, dateien: [], indexGleich: true});
  pruefe(!b.gueltig && b.gruende.some(g => /Regel 7: .*auf beiden Seiten/.test(g)), 'ohne Urteile ungültig');
});

laufeTests('Rohfläche als Aufgabebremse: ganzer Weg mit GNU Go').then(ok => { fs.rmSync(ordner, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
