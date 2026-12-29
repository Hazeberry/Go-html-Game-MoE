// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Werkzeug zu docs/zaehlvorschau-spaet-vorabfestlegung.md. Alle Zählwerte hier sind künstlich; an den echten Partien gibt kein Test eine Zählvorschau aus.

     1. Lesarten und Folgen nach §5, samt Grenzfällen.
     2. Auswertung am echten Archiv: „heute“ und „ersetzt“ treffen das gespeicherte Ergebnis, ein Bewerter ohne Unterschied liegt bei genau 50 %.
     3. Jeder Verstoß aus §6 führt zu KEIN URTEIL, und der Bericht nennt dann keine Zahlen.
     4. Eine Entscheidung geht mit der Engine des Messstands auf; ein geänderter gespeicherter Wert fällt auf.
     5. Gerechnet wird nur mit ausdrücklichem Schalter.

   Aufruf:  node tests/zaehlvorschau-spaet.js */
'use strict';
const path = require('path'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, engineOderSkip} = require('./rahmen');
const M = require('../auswertung/bewertung-messlatte/material.js'), W = require('../auswertung/zaehlvorschau-spaet/lauf.js');

const LAUF = path.join(__dirname, '..', 'auswertung', 'zaehlvorschau-spaet', 'lauf.js'), m = (von, bis) => ({ci: [von, bis]});
let archiv = null;
const lade = () => archiv || (archiv = W.ladeArchiv());
const kuenstlich = (a, f) => a.plan.entscheidungen.map(s => ({id: s.id, falsch: [], kandidaten: a.da.get(s.id).kandidaten.map((k, i) => ({feld: k.feld, nach: f(i), roll: Array(64).fill(f(i))}))}));
const ungueltig = (e, muster, was) => {
  const text = W.bericht(e, 'k');
  pruefe(e.gueltig === false && e.gruende.some(g => muster.test(g)), `${was}: ${e.gruende.join(' | ') || 'gültig'}`);
  pruefe(e.C3 === undefined && e.urteile === undefined && /KEIN URTEIL/.test(text) && !/Trefferquote|trifft/.test(text.replace(/trifft das gespeicherte Ergebnis nicht/g, '')), `${was}: Bericht ohne Ergebnis`);
};

test('Lesarten nach §5', () => {
  for (const [D, Z, soll] of [
    [m(0.01, 0.1), m(0.51, 0.6), 'trifft zu'], [m(0.01, 0.1), m(0.5, 0.6), 'offen'], [m(0, 0.1), m(0.51, 0.6), 'offen'], [m(0.03, 0.1), m(0.45, 0.519), 'trifft nicht zu'],
    [m(-0.03, 0.019), m(0.45, 0.6), 'trifft nicht zu'], [m(-0.03, 0.02), m(0.45, 0.52), 'offen'], [m(0.001, 0.015), m(0.501, 0.515), 'trifft zu'], [m(0.03, 0.1), {ci: null}, 'offen'], [{ci: null}, m(0.6, 0.7), 'offen']
  ]) pruefeGleich(W.lesart(D, Z), soll, `D ${D.ci}, Quote ${Z.ci}`);
  for (const [w, soll] of [[m(0.001, 0.01), 'trifft zu'], [m(-0.01, 0.019), 'trifft nicht zu'], [m(-0.01, 0.02), 'offen'], [{ci: null}, 'offen']]) pruefeGleich(W.lesartSpaeter(w), soll, `Frage 3, ${w.ci}`);
});

test('Folgen nach §5, Frage 3 nur nach Frage 1', () => {
  const ja = {D200: m(0.05, 0.1), Z200: m(0.55, 0.6), spaeter: m(0.01, 0.1)}, nein = {D200: m(-0.05, 0.01), Z200: m(0.45, 0.5), spaeter: m(0.01, 0.1)}, offen = {D200: m(-0.01, 0.1), Z200: m(0.45, 0.6), spaeter: m(0.01, 0.1)};
  for (const [C3, B, folge, frage3] of [[ja, ja, 'beide', 'trifft zu'], [ja, nein, 'nurC3', 'trifft zu'], [ja, offen, 'nurC3', 'trifft zu'], [nein, ja, 'nurB', 'nicht beurteilt'], [offen, ja, 'nurB', 'nicht beurteilt'], [offen, offen, 'keine', 'nicht beurteilt'], [nein, nein, 'keine', 'nicht beurteilt']]) {
    const u = W.urteile({C3, B});
    pruefeGleich(u.folge, W.FOLGEN[folge], folge); pruefeGleich(u.frage3, frage3, `${folge}: Frage 3`);
  }
});

test('Auswertung am Archiv: gespeichertes Ergebnis getroffen, ohne Unterschied genau 50 %', () => {
  const a = lade();
  pruefeGleich(a.gruende.join(' | '), '', 'Eingaben');
  const e = W.werteAus(a, kuenstlich(a, () => 3));
  pruefeGleich([e.gueltig, e.entscheidungen, e.mitPaar, e.gruende.length].join(' '), 'true 2398 2269 0', 'gültig');
  for (const n of ['C3', 'B']) {
    pruefeGleich([e[n].Z200.wert, ...e[n].Z200.ci, e[n].Z200.n].join(' '), '0.5 0.5 0.5 1084', `${n}: Gleichstand zählt halb`);
    pruefe(e[n].zeiten.every(z => z.gleichstand === 1 && z.zaehl.wert === 0.5), `${n}: alle Paare gleich`);
  }
  pruefeGleich([e.urteile.frage1, e.urteile.frage2, e.urteile.frage3].join('/'), 'trifft nicht zu/trifft nicht zu/nicht beurteilt', 'eine Münze reicht nicht, auch wenn sie direkt nach dem Zug besser ist als heute');
  pruefe(e.B.D200.ci[0] > 0.01, 'die Münze schlägt den heutigen Bewerter direkt nach dem Zug');
  pruefe(/\*\*Gültig\.\*\*/.test(W.bericht(e, 'k')), 'Bericht');
});

test('Gültigkeit nach §6', () => {
  const a = lade(), gut = kuenstlich(a, i => i), mit = (i, x) => gut.map((z, k) => k === i ? {...z, ...x} : z), k0 = gut[0].kandidaten;
  ungueltig(W.werteAus({...a, gruende: ['Regel 1: Datei hat eine andere Prüfsumme']}, gut), /Regel 1/, 'Prüfsumme');
  ungueltig(W.werteAus({...a, plan: {...a.plan, entscheidungen: a.plan.entscheidungen.slice(1)}}, gut), /Regel 1/, 'zu wenige Entscheidungen im Archiv');
  ungueltig(W.werteAus(a, gut.slice(1)), /Regel 2: fehlende/, 'Entscheidung nicht gerechnet');
  ungueltig(W.werteAus(a, [...gut, gut[0]]), /Regel 2: eine Entscheidung ist doppelt/, 'Entscheidung doppelt');
  ungueltig(W.werteAus(a, mit(0, {falsch: ['K10: 1 von 64 Rollouts mit anderem Wert']})), /Regel 3/, 'Rollout weicht ab');
  ungueltig(W.werteAus(a, mit(0, {kandidaten: k0.slice(1)})), /Regel 4/, 'Kandidat fehlt');
  ungueltig(W.werteAus(a, mit(0, {kandidaten: [{...k0[0], nach: null}, ...k0.slice(1)]})), /Regel 4/, 'Stand fehlt');
  ungueltig(W.werteAus(a, mit(0, {kandidaten: [{...k0[0], roll: k0[0].roll.slice(1)}, ...k0.slice(1)]})), /Regel 4/, '63 Rollouts');
  const soll = JSON.parse(JSON.stringify(a.soll)); soll.B.zeiten[3].heute.ci[0] += 1e-6;
  ungueltig(W.werteAus({...a, soll}, gut), /Regel 5: B, Zug 200, „heute“/, 'gespeichertes Ergebnis verfehlt');
});

const stand = engineOderSkip(M.STAND);
test('Rechnung geht am Archiv auf, ein geänderter Wert fällt auf', () => {
  if (stand.skip) return stand;
  const a = lade(), E = W.ladeMessstand(), s = a.plan.entscheidungen.find(x => x.id === 's29900166-201'), z = {...a.da.get(s.id)};
  z.kandidaten = z.kandidaten.slice(0, 2);
  const r = W.rechne(E, a.plan, s, z);
  pruefeGleich([r.falsch.length, r.kandidaten.length, ...r.kandidaten.map(k => k.roll.length)].join(' '), '0 2 64 64', 'zwei Kandidaten');
  pruefe(r.kandidaten.every(k => Number.isInteger(k.nach) && k.roll.every(Number.isInteger)), 'ganze Punkte');
  const anders = JSON.parse(JSON.stringify(z)); anders.kandidaten = [anders.kandidaten[0]]; anders.kandidaten[0].roll.heute[5] += 1; anders.kandidaten[0].nach.heute += 1;
  const f = W.rechne(E, a.plan, s, anders).falsch;
  pruefe(f.length === 2 && /heutiger Wert nach dem Zug/.test(f[0]) && /1 von 64 Rollouts/.test(f[1]), f.join('; '));
  pruefeGleich(W.rechne(E, a.plan, s, {...z, stellung: 'x'}).falsch.join(), 'andere Stellung als im Archiv', 'Stellung');
});

test('Aufruf: ohne Schalter keine Rechnung, unbekannte Option', () => {
  const ruf = (args, env = {}) => { const r = spawnSync(process.execPath, [LAUF, ...args], {encoding: 'utf8', env: {...process.env, ZAEHLVORSCHAU_AM_ARCHIV: '', ...env}}); return [r.status, r.stderr]; };
  const [ohne, warum] = ruf(['--aus', 'x']), [falsch, was] = ruf(['--teile', '4'], {ZAEHLVORSCHAU_AM_ARCHIV: 'ja'}), [leer] = ruf([], {ZAEHLVORSCHAU_AM_ARCHIV: 'ja'});
  pruefeGleich([ohne, falsch, leer].join(' '), '2 2 2', 'Exit 2');
  pruefe(/nur im Workflow/.test(warum) && /--teile/.test(was), 'Grund genannt');
});

laufeTests('Zählvorschau an späten Zügen').then(ok => process.exit(ok ? 0 : 1));
