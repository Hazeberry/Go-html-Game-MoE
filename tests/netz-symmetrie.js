// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* Endspiel-Netz und Brettsymmetrie (docs/netz-symmetrie-vorabfestlegung.md), Werkzeug auswertung/netz-symmetrie/lauf.js, an der index.html des Messstands
   8555d646 (per git show), ohne GNU Go und ohne Lauf über die Stichprobe:
     1. Die acht Abbildungen: Bijektionen, verschieden, Umkehrung, Ecken.
     2. Aufbau abgebildeter Partien (Archivstellung mit Pass, gebaute Partie mit Ko): Brett, Gefangene, Ko-Punkt, Zugkontext abgebildet; eine falsche
        Abbildung wird erkannt.
     3. Messanker: genau einmal bzw. zweimal, Zähler der unerreichbaren Zweige schlagen an einer gebauten Eingabe an, im Lauf bleiben sie 0.
     4. Spitze als Menge mit Toleranz: Rundungsunterschied kein Wechsel, echter Unterschied schon.
     5. Arme und Wächter; eine echte Stellung: K symmetrisch, N mit Netz-Verteilung, bitgleich wiederholbar, extra nur mit zugKontext.
     6. Statistik auf Partieebene (D = 0 außerhalb des Tests, getrennt gezählt; Clopper-Pearson unter D ≠ 0; ohne fuego-siege-D), Bericht und Workflow.
   Aufruf:  node tests/netz-symmetrie.js */
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich: gleich, laufeTests, MESSSTAND, engineOderSkip} = require('./rahmen');
const pruefeGleich = (a, b, w) => gleich(JSON.stringify(a), JSON.stringify(b), w);
const S = require('../auswertung/netz-symmetrie/lauf.js');
const NB = require('../auswertung/endspiel-nachbewertung/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const eng = engineOderSkip(MESSSTAND.netzSymmetrie);
const skip = eng.skip ? {skip: eng.skip} : null;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'netz-symmetrie-'));
let _E = null; const E = () => (_E = _E || S.ladeEngine(eng.datei));
const idx = (x, y) => y * 19 + x;

test('Die acht Abbildungen: Bijektionen, alle verschieden, Umkehrung stimmt, Ecke A19 geht auf die vier Ecken', () => {
  const sig = new Set();
  for (let g = 0; g < 8; g++) {
    pruefeGleich(new Set(S.TAB[g]).size, 361, `g${g} ist bijektiv`);
    pruefe([...Array(361).keys()].every(i => S.zurueck(g, S.bild(g, i)) === i), `g${g}: Umkehrung`);
    sig.add(Array.from(S.TAB[g]).join(','));
  }
  pruefeGleich(sig.size, 8, 'acht verschiedene Abbildungen');
  pruefeGleich([...new Set(S.TAB.map(t => t[0]))].sort((a, b) => a - b), [0, 18, 342, 360], 'A19 geht genau auf die vier Ecken');
  pruefeGleich(S.TAB.map(t => t[idx(9, 9)]), Array(8).fill(idx(9, 9)), 'der Mittelpunkt bleibt');
  pruefeGleich([S.bild(3, -1), S.zurueck(5, -1), S.bild(2, null)], [-1, -1, null], 'Pass (−1) und null bleiben');
});

test('Aufbau abgebildeter Partien: Archivstellung mit Pass und gebaute Partie mit Ko; falsche Abbildung wird erkannt', () => {
  if (skip) return skip;
  const p = NB.ladeArchiv('leeres-brett-g-D').find(x => x.nr === 60);
  const st0 = NB.rekonstruiere(E(), p, new Set([180])).get(180);
  pruefeGleich(st0.zk.gegnerzug, -1, 'in dieser Stellung war der letzte Gegnerzug ein Pass');
  for (let g = 1; g < 8; g++) {
    const stg = NB.rekonstruiere(E(), S.partieIn(p, g), new Set([180])).get(180);
    pruefeGleich(S.pruefeAbbildung(st0, stg, g), null, `g${g}: Brett, Gefangene, Ko, letzter Stein und Zugkontext abgebildet`);
    pruefeGleich(stg.zk.gegnerzug, -1, `g${g}: der Pass bleibt −1`);
  }
  const falsch = NB.rekonstruiere(E(), S.partieIn(p, 3), new Set([180])).get(180);
  pruefe(S.pruefeAbbildung(st0, falsch, 1) !== null, 'eine Stellung in Ausrichtung 3, als Ausrichtung 1 geprüft: erkannt');
  const g = i => L.zuGtp(i);
  const ko = {archiv: 'künstlich', nr: 1, seed: 1, wirFarbe: 'S', vorgabe: 0, ki: {mctsFixedSims: 120, resignEnabled: 0},
    zuege: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2], [2, 2], [10, 10], [3, 1], [2, 1], [12, 12]].map(([x, y]) => g(idx(x, y))), stellungen: [{mc: 9, g: -1, gespielt: idx(12, 12)}]};
  const k0 = NB.rekonstruiere(E(), ko, new Set([9])).get(9);
  pruefeGleich(k0.ko, idx(1, 1), 'gebaute Partie: Ko-Punkt (1,1) nach dem Schlag');
  for (let h = 1; h < 8; h++) pruefeGleich(S.pruefeAbbildung(k0, NB.rekonstruiere(E(), S.partieIn(ko, h), new Set([9])).get(9), h), null, `Ko-Partie g${h}: abgebildet, Ko-Punkt mit`);
  const k2 = NB.rekonstruiere(E(), S.partieIn(ko, 2), new Set([9])).get(9);
  pruefeGleich(S.pruefeAbbildung(k0, {...k2, ko: null}, 2), 'Ko-Punkt', 'fehlender Ko-Punkt wird erkannt');
  pruefeGleich(S.pruefeAbbildung(k0, {...k2, zk: {...k2.zk, gegnerzug: -1}}, 2), 'Zugkontext', 'falscher Zugkontext wird erkannt');
  pruefeGleich(S.pruefeAbbildung(k0, {...k2, caps: {1: k2.caps[1] + 1, 2: k2.caps[2]}}, 2), 'Gefangene', 'falsche Gefangene werden erkannt');
});

test('Messanker: Wurzel und Netz je einmal, die unerreichbaren Zweige zweimal; ihre Zähler schlagen an einer gebauten Eingabe an', () => {
  if (skip) return skip;
  const html = fs.readFileSync(eng.datei, 'utf8');
  pruefeGleich(html.split(S.ZWEIG).length - 1, 2, 'der unerreichbare Zweig steht genau zweimal im Messstand');
  const e = E(), b = new Uint8Array(361);
  for (const i of [idx(0, 1), idx(1, 0), idx(2, 1), idx(1, 2)]) b[i] = 2;    /* (1,1) von Weiß umstellt: Schwarz dort ohne Freiheit, ohne Schlag */
  const z0 = e.zweig(); e.evalEndgame(b, idx(1, 1), 1, 150); const z1 = e.zweig(); e.evalTsumego(b, idx(1, 1), 1, 150); const z2 = e.zweig();
  pruefeGleich([z1[0] - z0[0], z1[1] - z0[1], z2[0] - z1[0], z2[1] - z1[1]], [1, 0, 0, 1], 'evalEndgame und evalTsumego zählen je ihren Zweig');
  const ohne = path.join(tmp, 'ohne.html');
  fs.writeFileSync(ohne, html.replace('  const p = endspielNetzWahrscheinlichkeiten(_enPuffer);', '  const p = (endspielNetzWahrscheinlichkeiten(_enPuffer));'));
  let f = null; try { S.ladeEngine(ohne); } catch (x) { f = x; }
  pruefe(f && f.daten && /Messanker 0×/.test(f.message), 'fehlender Netz-Anker: Abbruch (' + (f && f.message) + ')');
});

test('Spitze als Menge mit relativer Toleranz 1e-12: Rundungsunterschied ist kein Wechsel, echter Unterschied schon', () => {
  pruefeGleich(S.spitze([[5, 0.3], [7, 0.3 * (1 + 1e-14)], [9, 0.2]]), [5, 7], 'Rundungsunterschied: beide in der Spitze');
  pruefeGleich(S.spitze([[5, 0.3], [7, 0.3 * (1 + 1e-9)], [9, 0.2]]), [7], 'echter Unterschied: nur der größere');
  const kids = g => [[1, 0.4], [2, 0.4 + (g % 2 ? 1e-15 : 0)], [3, 0.2]];
  const res = [...Array(8).keys()].map(g => ({art: 'wurzel', kids: kids(g), liste: kids(g)}));
  pruefeGleich(S.armGroessen(res, 'K').stabil, true, 'gebauter Gleichstand in allen Ausrichtungen: stabil, auch wenn die Listenposition wechselt');
  const halb = res.map((r, g) => g < 4 ? r : {art: 'pass', grund: 'x'});
  pruefeGleich([S.armGroessen(halb, 'K').stabil, S.armGroessen(halb, 'K').keineWurzel], [false, 'teil'], 'keine Wurzel nur in einem Teil: instabil, getrennt markiert');
  pruefeGleich(S.armGroessen(res.map(() => ({art: 'pass', grund: 'x'})), 'K').stabil, null, 'keine Wurzel in allen: nicht auswertbar');
});

test('Arme und Wächter; echte Stellung: K symmetrisch, N mit Netz-Verteilung, bitgleich wiederholbar, extra nur mit zugKontext, Zweige 0', () => {
  if (skip) return skip;
  const e = E(), ki = {mctsFixedSims: 120, resignEnabled: 0};
  for (const [arm, w] of Object.entries(S.ARME)) { S.setzeArm(e, ki, arm); pruefe(e.PARAMS.endspielNetz === w.endspielNetz && e.PARAMS.evalStreuung === w.evalStreuung, `Arm ${arm}`); }
  for (const k of ['passNachGegnerpass', 'musterAnkerPass', 'resignKomi']) {
    const alt = e.STANDARD[k]; let w = null; e.STANDARD[k] = 1;
    try { S.setzeArm(e, ki, 'N'); } catch (x) { w = x; } finally { e.STANDARD[k] = alt; }
    pruefe(w && w.daten && w.message.includes(k), `${k} = 1: Abbruch`);
  }
  const p = NB.ladeArchiv('muster-ohne-vorgabe-g-D').find(x => x.nr === 108);
  const orig = e.getAIMove, extras = [];
  e.getAIMove = (...a) => { extras.push(a[9]); return orig(...a); };
  let z;
  try { z = S.bewerte(e, p, 180); } finally { e.getAIMove = orig; }
  pruefeGleich([z.art, z.abbildung, z.zweig], ['ok', 'ok', [0, 0]], 'Stellung ausgewertet, Abbildung richtig, Zweige 0');
  pruefe(extras.length === 32 && extras.every(x => JSON.stringify(Object.keys(x)) === '["zugKontext"]'), '32 Aufrufe (8 Ausrichtungen × 4 Arme), extra nur mit zugKontext');
  pruefe(z.arme.K.heurSymmetrisch === true && z.arme.K.kinderGleich === true, 'K: Heuristik symmetrisch, gleiche Kinder');
  pruefe(Number.isFinite(z.arme.N.tvMax) && typeof z.arme.N.qArgmaxStabil === 'boolean', 'N: Netz-Verteilung ausgewertet');
  pruefeGleich(S.bewerte(e, p, 180).kern, z.kern, 'zweite Rechnung bitgleich (Kern über alle vier Arme)');
  /* Erreicht ein Aufruf einen der Zweige, muss die Stellung es melden (hier künstlich: ein Aufruf löst den Zweig direkt aus) */
  const b = new Uint8Array(361); for (const i of [idx(0, 1), idx(1, 0), idx(2, 1), idx(1, 2)]) b[i] = 2;
  let einmal = true;
  e.getAIMove = (...a) => { if (einmal) { einmal = false; e.evalTsumego(b, idx(1, 1), 1, 150); } return orig(...a); };
  let t;
  try { t = S.bewerte(e, p, 180); } finally { e.getAIMove = orig; }
  pruefe(t.zweig[0] === 0 && t.zweig[1] === 1 && /unerreichbarer Zweig/.test(t.grund || ''), 'ein Zweigtreffer während der Stellung wird gezählt und genannt');
});

test('Statistik auf Partieebene: D = 0 außerhalb des Tests und getrennt gezählt, Clopper-Pearson unter D ≠ 0, ohne fuego-siege-D', () => {
  const z = (archiv, nr, mc, n, k) => ({archiv, nr, mc, art: 'ok', arme: {N: {stabil: n}, K: {stabil: k}, N2: {stabil: n}, K2: {stabil: k}}});
  const zeilen = [];
  for (let nr = 1; nr <= 9; nr++) zeilen.push(z(nr > 6 ? 'fuego-siege-D' : 'leeres-brett-g-D', nr, 100, false, true));   /* D = +1 */
  zeilen.push(z('leeres-brett-g-D', 10, 100, false, true), z('leeres-brett-g-D', 10, 110, true, false));                  /* D = 0 */
  zeilen.push(z('leeres-brett-g-D', 11, 100, null, true));                                                                  /* nicht auswertbar */
  const t = S.partieTest(zeilen);
  pruefeGleich([t.positiv, t.negativ, t.null, t.ohneStellung, t.partien], [9, 0, 1, 1, 11], 'D > 0: 9, D = 0: 1 (getrennt), ohne Stellung: 1');
  pruefe(Math.abs(t.p - 2 * Math.pow(0.5, 9)) < 1e-12 && t.ci.n === 9 && t.ci.k === 9, 'Test und Intervall nur über die 9 Partien mit D ≠ 0');
  const o = S.partieTest(zeilen.filter(x => x.archiv !== 'fuego-siege-D'));
  pruefeGleich([o.positiv, o.null], [6, 1], 'Sensitivitätsanalyse ohne fuego-siege-D');
  pruefeGleich([S.prP(9.1e-6), S.prP(0.0625)], ['9,1 · 10⁻⁶', '0,0625'], 'p-Werte nie als 0');
});

test('Bericht: gebaute vollständige Zeilen gültig; falsche Abbildung, Zweigtreffer, abweichende Wiederholung, fremder Commit ungültig', () => {
  if (skip) return skip;
  const htmlSha = crypto.createHash('sha256').update(fs.readFileSync(eng.datei)).digest('hex'), commit = MESSSTAND.netzSymmetrie;
  const zeilen = [];
  for (const name of Object.keys(NB.ARCHIVE)) for (const p of NB.ladeArchiv(name)) for (const s of p.stellungen) {
    const arm = st => ({stabil: st, kinderGleich: true, grenzGleich: false, verhSpitze: 1, tvMax: 0.1, qArgmaxStabil: true, top4Stabil: true, heurSymmetrisch: true});
    zeilen.push({archiv: name, nr: p.nr, mc: s.mc, art: 'ok', abbildung: 'ok', zweig: [0, 0], kern: 'k' + s.mc, commit, htmlSha,
                 arme: {N: arm(s.mc % 4 !== 0), K: arm(true), N2: arm(true), K2: arm(true)}});
  }
  const fall = (name, zs, wdh) => {
    const d = path.join(tmp, 'b-' + name); fs.mkdirSync(path.join(d, 'roh'), {recursive: true});
    fs.writeFileSync(path.join(d, 'roh', 'symmetrie-a.jsonl'), zs.map(x => JSON.stringify(x)).join('\n') + '\n');
    fs.writeFileSync(path.join(d, 'wdh.jsonl'), wdh.map(x => JSON.stringify(x)).join('\n') + '\n');
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'auswertung', 'netz-symmetrie', 'lauf.js'), 'bericht', '--html', eng.datei, '--commit', commit,
      '--roh', path.join(d, 'roh'), '--wiederholung', path.join(d, 'wdh.jsonl'), '--aus', path.join(d, 'aus')], {encoding: 'utf8'});
    return {status: r.status, erg: JSON.parse(fs.readFileSync(path.join(d, 'aus', 'ergebnis.json'), 'utf8'))};
  };
  const wdh = S.waehleWiederholung(zeilen);
  const gut = fall('gut', zeilen, wdh);
  pruefe(gut.status === 0 && gut.erg.gueltig, 'vollständig: gültig (' + gut.erg.gruende.join('; ') + ')');
  pruefe(/N instabiler/.test(gut.erg.auswertung.primaer.urteil), 'gebaut instabil in N: Lesart „N instabiler“');
  const abb = fall('abb', zeilen.map((x, i) => i === 3 ? {...x, art: 'fehler', abbildung: 'g2: Brett an D4'} : x), wdh);
  pruefe(abb.status === 1 && abb.erg.gruende.some(g => /Abbildung/.test(g)), 'eine falsche Abbildung: ungültig');
  const zw = fall('zweig', zeilen.map((x, i) => i === 7 ? {...x, zweig: [0, 1]} : x), wdh);
  pruefe(zw.status === 1 && zw.erg.gruende.some(g => /unerreichbare Zweige/.test(g)), 'ein Zweigtreffer: ungültig');
  const ab = fall('wdh', zeilen, wdh.map((x, i) => i === 0 ? {...x, kern: 'anders'} : x));
  pruefe(ab.status === 1 && ab.erg.gruende.some(g => /nicht bitgleich/.test(g)), 'abweichende Wiederholung: ungültig');
  const cm = fall('commit', zeilen.map((x, i) => i === 1 ? {...x, commit: '1'.repeat(40)} : x), wdh);
  pruefe(cm.status === 1 && cm.erg.gruende.some(g => /Messstand/.test(g)), 'fremder Commit: ungültig');
});

test('Workflow: nur workflow_dispatch von main, jeder Job auf main, keine einzelne Testdatei', () => {
  const f = path.join(__dirname, '..', '.github', 'workflows', 'netz-symmetrie.yml');
  pruefe(fs.existsSync(f), 'Workflow vorhanden');
  const y = fs.readFileSync(f, 'utf8');
  pruefe(/workflow_dispatch:/.test(y) && !/\n\s+(push|pull_request|schedule):/.test(y), 'nur workflow_dispatch');
  const jobs = (y.match(/\n    runs-on:/g) || []).length, auf = (y.match(/\n    if: .*github\.ref == 'refs\/heads\/main'/g) || []).length;
  pruefe(jobs >= 2 && auf === jobs, `jeder der ${jobs} Jobs nur auf main (${auf})`);
  pruefe(!/tests\/[a-z0-9-]+\.js/.test(y), 'keine einzelne Testdatei');
});

laufeTests('Endspiel-Netz und Brettsymmetrie').then(ok => process.exit(ok ? 0 : 1));
