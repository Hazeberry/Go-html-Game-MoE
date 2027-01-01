// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Schiedsrichter der Q-Aufgabe-Untersuchung mit echtem GNU Go (docs/aufgabe-q-vorabfestlegung.md §5): final_score mit Komi 7,5
   und 0, Brett in GNU Go Stein für Stein gegen die nachgespielte Endstellung; eine nicht legale Folge ergibt einen Fehler statt
   eines Stands. Kurze gebaute Zugfolgen, keine Partie der Messung.

   Aufruf:  node tests/aufgabe-q-gnugo.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht} = require('./rahmen');

const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad();
const wurzel = path.join(__dirname, '..');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabe-q-gnugo-'));
const lauf = (...a) => spawnSync(process.execPath, [path.join(wurzel, 'auswertung/aufgabe-q/lauf.js'), ...a], {encoding: 'utf8', timeout: 300000});

/* Zugfolge in Ereignissen: Schwarz baut links eine Wand, Weiß rechts, dann zwei Pässe */
function ereignisse(folge) { return folge.map(([farbe, idx]) => ({farbe, idx})); }
function schreibeRoh(seed, ev) {
  fs.writeFileSync(path.join(ordner, `roh-${seed}.jsonl`), JSON.stringify({typ: 'partie', seed, ereignisse: ev, zuege: ev.length, aufgabe: null}) + '\n');
}

test('Schiedsrichter: Stand mit Komi 7,5 und 0, Brett geprüft; nicht legale Folge ergibt Fehler', () => {
  if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
  const v = lauf('vorbereiten', '--aus', path.join(ordner, 'alt'));
  if (!braucht('GIT_ENGINE', v.status === 0, 'ec417085 fehlt')) return {skip: 'Commit ec417085 nicht verfügbar (flacher Klon)'};
  const folge = [];
  for (let y = 0; y < 19; y++) { folge.push(['S', y * 19 + 8]); folge.push(['W', y * 19 + 10]); }
  folge.push(['S', -1], ['W', -1]);
  schreibeRoh(1, ereignisse(folge));
  let r = lauf('schiedsrichter', '--alt', path.join(ordner, 'alt'), '--seed', '1', '--aus', ordner, '--gnugo', ECHT);
  pruefeGleich(r.status, 0, 'Exit 0: ' + r.stderr.slice(0, 200));
  const g = JSON.parse(fs.readFileSync(path.join(ordner, 'gnu-1.json'), 'utf8'));
  pruefeGleich(g.fehler.length, 0, 'keine Fehler: ' + (g.fehler[0] || ''));
  pruefeGleich(g.seed, 1, 'Urteil trägt den Seed');
  pruefe(/^[0-9a-f]{64}$/.test(g.hash || ''), 'Urteil trägt den Hash der bewerteten Endstellung');
  pruefe(g.brettOk, 'Brett in GNU Go gleich der nachgespielten Endstellung');
  pruefe(Number.isFinite(g.mit) && Number.isFinite(g.ohne), `Stände ${g.mit} und ${g.ohne}`);
  pruefeGleich(g.ohne - g.mit, 7.5, 'Unterschied der beiden Stände ist das Komi (Schwarz-Sicht)');
  pruefe(g.ohne > 0, 'Schwarz hat links 9 Spalten, Weiß rechts 8: ohne Komi vorn');
  /* nicht legal: derselbe Punkt zweimal */
  schreibeRoh(2, ereignisse([['S', 0], ['W', 0]]));
  r = lauf('schiedsrichter', '--alt', path.join(ordner, 'alt'), '--seed', '2', '--aus', ordner, '--gnugo', ECHT);
  const f = JSON.parse(fs.readFileSync(path.join(ordner, 'gnu-2.json'), 'utf8'));
  pruefe(f.fehler.length > 0 && !Number.isFinite(f.mit), 'nicht legale Folge: Fehler, kein Stand: ' + (f.fehler[0] || ''));
  pruefeGleich(f.seed, 2, 'auch das Fehlerurteil trägt den Seed');
});

laufeTests('Aufgabe nach Q: Schiedsrichter mit GNU Go').then(ok => process.exit(ok ? 0 : 1));
