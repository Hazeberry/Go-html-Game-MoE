#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Rohfläche als Aufgabebremse: Messung an neuen Partien (docs/aufgabe-rohflaeche-vorabfestlegung.md)

   3 500 Selbstspielpartien auf dem Messstand 67744ad1. Die Engine-Kopie protokolliert jede fällige Aufgabe und spielt weiter, die
   Harness-Kopie spielt an Stelle S das heutige Spiel (resignKomi 1, Komi 7,5). Alle Regeln werden an derselben Partie ausgewertet.
   Am Spiel ändert sich nichts.

   Aufruf (Läufe nur nach Go, nur in GitHub Actions):
     node auswertung/aufgabe-rohflaeche/lauf.js vorbereiten --aus <dir> [--commit <40 Hex>]      Dateien per git show und beide Kopien
     node auswertung/aufgabe-rohflaeche/lauf.js teil --modus probe|haupt --teil <0..49|kontrolle> --alt <dir> --aus <dir> --gnugo <pfad>
     node auswertung/aufgabe-rohflaeche/lauf.js bericht --modus probe|haupt --alt <dir> --roh <dir> --commit <40 Hex> --aus <dir>
   teil: Exit 0, wenn jede Partie gespielt ist, sonst 1. bericht: Exit 0 gültig, 1 KEIN URTEIL. Aufruffehler: 2. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const {spawnSync} = require('child_process');
const A = require('../aufgabe-q/lauf.js');        /* Haken der Engine, Nachspielen, GNU Go */
const B = require('../aufgabebremse/lauf.js');    /* Regeln, Maße, McNemar, nachgerechnete Q-Serie */

const WURZEL = path.join(__dirname, '..', '..');
const STAND = '67744ad14cb65f7bc2a3b97e934103af16e5d23b';
const SHA_INDEX = 'b3bcf66975342707a03d8810861ff4a04102c9ce75937d8bbd92d88e8d3ef04e';
const SHA_HARNESS = 'a595c6aec85e0ccb2650692e9d78e78fdcddd5a01b1be37cbd40f62906eacb1f';
const PARAMS_HASH = 'cffe22456b9f7e8e1e26f4144315a1f2ebfe6f9d9e4bf5da94bcfb34d4c77162';   /* §4, unabhängig vom Harness berechnet */
const KOMI = 7.5, KONFIG = {spec: 'mctsFixedSims=120', maxZuege: 600, budget: 250, hash: PARAMS_HASH};
/* wdh: zweiter Durchgang mit Haken; spiel: unveränderte index.html ohne Haken (§8 Regeln 7 und 8), jeweils die ersten Seeds */
const MODI = {
  haupt: {start: 29800000, n: 3500, teile: 50, wdh: 20, spiel: 40},
  probe: {start: 29809000, n: 20, teile: 1, wdh: 5, spiel: 10}
};
const ALPHA = 0.05, AEHNLICH = 2, BUDGET = B.BUDGET, LANG = B.LANG;
const PARTIE_GRENZE = 30 * 60000, GNU_GRENZE = 10 * 60000;   /* technische Zeitgrenzen je Partie und je GNU-Go-Sitzung */
const HEUTE = B.HEUTE, R25 = B.bremseRoh(25), W11 = B.warten(11), W12 = B.warten(12), NEBEN = [B.bremse(35), B.bremse(0), B.bremseRoh(27)];
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const FARBE = {S: 1, W: 2}, N = 361;

/* ── Harness-Kopie: vier Stellen, je genau ein Anker (§4) ───────────────── */
const HARNESS_ANKER = [
  ['Grundeinstellung vor jedem Zug', 'adaptiveBudgetEnabled: 0, resignKomi: 0}, cfg);', 'adaptiveBudgetEnabled: 0, resignKomi: 1}, cfg);'],
  ['Grundeinstellung der Kennung', 'adaptiveBudgetEnabled: 0, resignKomi: 0}, cfgAt(cfg, 0));', 'adaptiveBudgetEnabled: 0, resignKomi: 1}, cfgAt(cfg, 0));'],
  ['Wächter', "      if (PARAMS.resignKomi >= 1)\n        throw new Error('resignKomi: dieses Werkzeug versorgt extra nicht, der Schalter wuerde '\n          + 'still ausfallen (docs/komi-aufgabe-schalter-vorabfestlegung.md)');\n",
    "      if (PARAMS.resignKomi !== 1)\n        throw new Error('resignKomi: diese Harness-Kopie spielt nur mit 1 '\n          + '(docs/aufgabe-rohflaeche-vorabfestlegung.md)');\n"],
  ['Aufruf der Engine', '{zugKontext: zk, gegnerPasste});', "{zugKontext: zk, gegnerPasste, komi: AB.komi, wertung: 'flaeche'});"]
];
function harnessKopie(text) {
  for (const [name, anker] of HARNESS_ANKER) {
    const n = A.zaehle(text, anker);
    if (n !== 1) throw new Error(`Harness, ${name}: Anker ${n}-mal statt genau einmal`);
  }
  return HARNESS_ANKER.reduce((t, [, anker, neu]) => t.replace(anker, () => neu), text);
}
function gitShow(datei, stand = STAND) {
  const r = spawnSync('git', ['show', `${stand}:${datei}`], {cwd: WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) throw new Error(`git show ${stand}:${datei} fehlgeschlagen: ${String(r.stderr).slice(0, 200)}`);
  return r.stdout;
}
function vorbereiten(aus, commit = null) {
  fs.mkdirSync(aus, {recursive: true});
  const dateien = {index: ['index-original.html', gitShow('index.html')], harness: ['ab-harness.js', gitShow('ab-harness.js')]};
  dateien.haken = ['index-haken.html', Buffer.from(A.kopie(dateien.index[1].toString('utf8')), 'utf8')];
  dateien.harnessKopie = ['ab-harness-kopie.js', Buffer.from(harnessKopie(dateien.harness[1].toString('utf8')), 'utf8')];
  for (const [name, inhalt] of Object.values(dateien)) fs.writeFileSync(path.join(aus, name), inhalt);
  const meta = {commit, stand: STAND, versuch: process.env.GITHUB_RUN_ATTEMPT || null, sha256: Object.fromEntries(Object.entries(dateien).map(([k, [, inhalt]]) => [k, sha256(inhalt)]))};
  fs.writeFileSync(path.join(aus, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  return meta;
}

/* ── Effektive Parameter und Kennung, unabhängig vom Harness ────────────── */
function parameter(E, konfig = KONFIG) {
  const arm = Object.fromEntries(konfig.spec.split(',').map(s => { const [k, v] = s.split('='); return [k, Number(v)]; }));
  return {...E.PARAMS_DEFAULT, aiTimeBudget: konfig.budget, adaptiveBudgetEnabled: 0, resignKomi: 1, ...arm};
}
const kanonisch = o => o === null || typeof o !== 'object' ? JSON.stringify(o) : Array.isArray(o) ? '[' + o.map(kanonisch).join(',') + ']'
  : '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + kanonisch(o[k])).join(',') + '}';
function kennung(E, konfig = KONFIG) {
  const p = parameter(E, konfig);
  for (const k of ['musterAnkerPass', 'resignKomi', 'netzTopSchutz']) if (p[k] === 0) delete p[k];
  return sha256(kanonisch({A: p, B: p, budget: konfig.budget, maxMoves: konfig.maxZuege, komi: KOMI, modus: 'standard', opening: 20}));
}

/* ── Spielen ────────────────────────────────────────────────────────────── */
const ZUSATZ = {haupt: '', wdh: '-w', spiel: '-o'};
const datei = (dir, was, art, seed) => path.join(dir, `${was}${ZUSATZ[art]}-${seed}.${was === 'roh' ? 'jsonl' : was === 'log' ? 'txt' : 'json'}`);
function seedsVon(plan, teil) {
  const alle = Array.from({length: plan.n}, (_, i) => plan.start + i);
  if (teil === 'kontrolle') return [...alle.slice(0, plan.wdh).map(seed => ({seed, art: 'wdh'})), ...alle.slice(0, plan.spiel).map(seed => ({seed, art: 'spiel'}))];
  return alle.filter((_, i) => i % plan.teile === teil).map(seed => ({seed, art: 'haupt'}));
}
function partie(alt, seed, aus, art, konfig = KONFIG) {
  const mitHaken = art !== 'spiel', f = was => datei(aus, was, art, seed);
  for (const was of ['ab', 'roh', 'prot', 'gnu', 'log']) fs.rmSync(f(was), {force: true});   /* der Rohdump wird sonst angehängt */
  const r = spawnSync(process.execPath, [...(mitHaken ? ['--require', path.join(WURZEL, 'auswertung', 'aufgabe-q', 'vorlade.js')] : []), path.join(alt, 'ab-harness-kopie.js'),
    '--html', path.join(alt, mitHaken ? 'index-haken.html' : 'index-original.html'), '--games', '1', '--seed', String(seed), '--budget', String(konfig.budget),
    '--maxmoves', String(konfig.maxZuege), '--komi', String(KOMI), '--A', konfig.spec, '--B', konfig.spec, '--json', f('ab'), '--roh', f('roh')],
  {env: {...process.env, AUFGABE_HAKEN: mitHaken ? '1' : '0', AUFGABE_PROTOKOLL: mitHaken ? f('prot') : ''}, encoding: 'utf8', maxBuffer: 64 << 20, timeout: PARTIE_GRENZE});
  fs.writeFileSync(f('log'), (r.stdout || '') + (r.stderr || '') + (r.error ? `\n${r.error.message}\n` : ''));   /* enthält das Ergebnis; nie auf die Konsole */
  return r.status === 0;
}
/* Fall: Der erste Eintrag ist eine Q-Aufgabe. Ende: zwei Pässe (auch genau am Zuglimit), Zuglimit oder abgeschnitten. */
const istFall = prot => Array.isArray(prot) && prot.length > 0 && prot[0].stelle === 'Q';
function endeArt(ereignisse, maxZuege) {
  const n = ereignisse.length;
  if (n >= 2 && ereignisse[n - 1].idx === -1 && ereignisse[n - 2].idx === -1) return 'regulaer';
  return n >= maxZuege ? 'zuglimit' : 'abgeschnitten';
}
/* Ein Urteil hat zwei Sitzungen von GNU Go: mit = Komi 7,5 (bestimmt den Sieger), ohne = Komi 0 (nur für „nur durch Komi“), je {stand, brettOk, fehler}.
   Bei Komi 7,5 ist Stand 0 kein Urteil: Die Fläche ist ganzzahlig, Gleichstand mit diesem Komi unmöglich (PEBBLE_KICK Nr. 53). Bei Komi 0 bleibt 0 gültig. */
const sitzungOk = s => !!s && Array.isArray(s.fehler) && !s.fehler.length && s.brettOk === true && Number.isFinite(s.stand);
const sitzungFuerUrteil = (s, komi) => sitzungOk(s) && !(komi === KOMI && s.stand === 0);
const gueltigesUrteil = g => !!g && sitzungFuerUrteil(g.mit, KOMI);
const vollesUrteil = g => gueltigesUrteil(g) && sitzungOk(g.ohne);
/* Bewertet nur regulär beendete Q-Fälle. Nur eine Sitzung ohne brauchbaren Stand läuft einmal mit identischem Aufruf erneut; ein gültiger Stand
   wird nie ersetzt (§8, Review zu #575). Stand 0 bei Komi 7,5 zählt dabei als gescheitert. */
async function schiedsrichter(E, seed, aus, art, gnugo, konfig = KONFIG, sitzung = A.gnuSitzung) {
  const ziel = datei(aus, 'gnu', art, seed);
  let erg;
  try {
    const roh = JSON.parse(fs.readFileSync(datei(aus, 'roh', art, seed), 'utf8').trim()), prot = JSON.parse(fs.readFileSync(datei(aus, 'prot', art, seed), 'utf8'));
    const ende = endeArt(roh.ereignisse, konfig.maxZuege);
    if (!istFall(prot) || ende !== 'regulaer') erg = {seed, entfaellt: istFall(prot) ? ende : 'kein Q-Fall'};
    else {
      const folge = roh.ereignisse.map(e => ({farbe: e.farbe, idx: e.idx})), sp = A.spiele(E, folge);
      if (sp.fehler) throw new Error(sp.fehler);
      const text = A.brettText(sp.board);
      const einmal = async komi => { try { return await sitzung(gnugo, folge, komi, text, GNU_GRENZE); } catch (e) { return {stand: null, brettOk: false, fehler: [String(e.message || e)]}; } };
      const bewerte = async komi => { const erste = await einmal(komi); return sitzungFuerUrteil(erste, komi) ? erste : {...await einmal(komi), ersterVersuch: erste}; };
      erg = {seed, hash: A.brettHash(sp.board), mit: await bewerte(KOMI), ohne: await bewerte(0)};
    }
  } catch (e) { erg = {seed, fehler: [String(e.message || e)]}; }
  fs.writeFileSync(ziel, JSON.stringify(erg) + '\n');
  return erg;
}
const ladeEngine = alt => require(path.join(WURZEL, 'tests', 'rahmen.js')).ladeKI({htmlPfad: path.join(alt, 'index-original.html'), mitNetz: false});
/* Spielt einen Teil. Auf der Konsole stehen nur Dauer und technische Fehler, nie ein Ergebnis (§4). */
async function teil(o) {
  const konfig = o.konfig || KONFIG, liste = seedsVon(o.plan || MODI[o.modus], o.teil), E = ladeEngine(o.alt), t0 = Date.now();
  fs.mkdirSync(o.aus, {recursive: true});
  let fehler = 0, spielMs = 0, gnuMs = 0;
  for (const {seed, art} of liste) {
    const a = Date.now(), ok = partie(o.alt, seed, o.aus, art, konfig), b = Date.now();
    if (!ok) { fehler++; console.log(`::warning::Seed ${seed} (${art}): Partie fehlgeschlagen`); }
    else if (art !== 'spiel') await schiedsrichter(E, seed, o.aus, art, o.gnugo, konfig, o.sitzung);
    spielMs += b - a; gnuMs += Date.now() - b;
  }
  const zeile = `Teil ${o.teil}: ${Math.round((Date.now() - t0) / 1000)} s für ${liste.length} Partien (Spielen ${Math.round(spielMs / 1000)} s, GNU Go ${Math.round(gnuMs / 1000)} s), ${fehler} fehlgeschlagen`;
  fs.writeFileSync(path.join(o.aus, `zeit-${o.teil}.txt`), zeile + '\n');
  fs.copyFileSync(path.join(o.alt, 'meta.json'), path.join(o.aus, `meta-${o.teil}.json`));
  console.log(zeile);
  return fehler;
}

/* ── Eine Partie laden und nachprüfen (§8 Regeln 1, 3, 4 und 5) ─────────── */
function ladeLauf(dir, seed, art) {
  try {
    const lies = was => fs.readFileSync(datei(dir, was, art, seed), 'utf8');
    const ab = JSON.parse(lies('ab')), zeilen = lies('roh').split('\n').filter(Boolean), prot = art === 'spiel' ? null : JSON.parse(lies('prot'));
    if (!ab.partien || ab.partien.length !== 1 || zeilen.length !== 1) return {fehler: 'genau eine Partie je Datei erwartet'};
    let gnu = null; try { gnu = JSON.parse(lies('gnu')); } catch (e) { /* fehlt: kein Urteil */ }
    return {konfig: ab.konfig, ab: ab.partien[0], roh: JSON.parse(zeilen[0]), prot, gnu};
  } catch (e) { return {fehler: e.code === 'ENOENT' ? 'Datei fehlt' : 'unlesbar: ' + e.message}; }
}
function pruefeKonfig(l, seed, commit, konfig) {
  const k = l.konfig || {}, g = [];
  if (k.seed !== seed || l.roh.seed !== seed || k.A !== konfig.spec || k.B !== konfig.spec || k.komi !== KOMI || k.modus !== 'standard' || k.budgetMs !== konfig.budget || k.abgeschlossen !== true)
    g.push(`Konfiguration weicht ab (${JSON.stringify({seed: k.seed, roh: l.roh.seed, A: k.A, B: k.B, komi: k.komi, modus: k.modus, budgetMs: k.budgetMs, abgeschlossen: k.abgeschlossen})})`);
  if (k.commit !== commit) g.push(`Partie trägt Commit ${k.commit}, verlangt ${commit}`);
  if (l.roh.params_hash !== konfig.hash) g.push(`params_hash ${l.roh.params_hash} statt ${konfig.hash}`);
  return g;
}
/* Nachspielen mit der Engine des Messstands. Die Q-Serie und die Aufgaben an Stelle S werden aus der Zugfolge nachgerechnet, die Rohfläche mit
   der Begründung der Engine verglichen. params: effektive Parameter. Rückgabe {gruende, ende, eintraege}. */
function pruefePartie(E, params, l, seed, konfig = KONFIG) {
  const gruende = [], regel = (n, t) => { gruende.push(`Regel ${n}: Seed ${seed}: ${t}`); };
  const folge = l.roh.ereignisse || [], prot = l.prot, zuege = folge.length, ende = endeArt(folge, konfig.maxZuege);
  if (!Array.isArray(prot)) { regel(4, 'Protokoll fehlt'); return {gruende, ende, eintraege: []}; }
  if (l.roh.aufgabe) regel(3, `Aufgabe trotz Haken (${l.roh.aufgabe})`);
  if (l.roh.zuege !== zuege || zuege > konfig.maxZuege) regel(3, `Zugzahl ${l.roh.zuege} passt nicht zur Zugfolge (${zuege})`);
  if (ende === 'abgeschnitten') regel(3, `endet bei Zug ${zuege} ohne zwei Pässe und vor dem Zuglimit`);
  if (prot.length && prot[0].stelle === 'Q' && prot[0].serie !== params.resignStreak) regel(4, `erster Eintrag hat Serie ${prot[0].serie} statt ${params.resignStreak}`);
  prot.forEach((x, i) => {
    const z = folge[x.mc], wo = `Eintrag ${i + 1} (Zug ${x.mc})`;
    if (x.stelle !== 'Q' && x.stelle !== 'S') regel(4, `${wo}: Stelle ${x.stelle}`);
    if (i && !(x.mc > prot[i - 1].mc)) regel(4, `${wo}: Reihenfolge`);
    if (!z || FARBE[z.farbe] !== x.farbe) regel(4, `${wo}: Farbe ${x.farbe} ist nicht am Zug`);
    else if ((x.stelle === 'Q') !== (z.idx >= 0)) regel(4, `${wo}: Stelle ${x.stelle} passt nicht zum gespielten ${z.idx >= 0 ? 'Stein' : 'Pass'}`);
  });
  const board = new Uint8Array(N), hist = new E.Stellungsgeschichte(), caps = {1: 0, 2: 0}, beiZug = new Map(prot.map(x => [x.mc, x])), eintraege = [];
  hist.add(E.computeZobrist(board), board);
  const serie = {1: B.serienPruefer(params), 2: B.serienPruefer(params)}, tot = {1: 0, 2: 0};
  let ko = null, k = 0;
  for (; k < zuege; k++) {
    const x = beiZug.get(k), farbe = 1 + k % 2, idx = folge[k].idx, wo = `Zug ${k}, ${folge[k].farbe}`;
    if (FARBE[folge[k].farbe] !== farbe || folge[k].zug !== k + 1) { regel(3, `Zug ${k + 1}: Farbe oder Zugnummer passt nicht zur Reihenfolge`); break; }
    if (!Number.isInteger(idx) || idx < -1 || idx >= N) { regel(3, `Zug ${k + 1}: ungültiger Punkt ${idx}`); break; }
    if (k >= 2 && folge[k - 1].idx === -1 && folge[k - 2].idx === -1) { regel(3, `Zug ${k + 1}: Partie geht nach zwei Pässen weiter`); break; }
    const legal = E.getLegalMoves(board, farbe, hist, ko), flaeche = {1: null, 2: null}, vorzeichen = farbe === 1 ? 1 : -1;
    if (x || idx < 0) { flaeche[1] = E.estimateArea(board, 1); flaeche[2] = E.estimateArea(board, 2); }
    const roh = vorzeichen * (flaeche[1] - flaeche[2] - KOMI);
    if (idx >= 0) {
      tot[farbe] = 0;
      if (!Number.isFinite(folge[k].q)) { regel(3, `Zug ${k + 1}: Stein ohne Q`); break; }
      const grund = serie[farbe] && serie[farbe](k, folge[k].q, x && x.stelle === 'Q' ? x : null);
      if (grund) { regel(4, `${wo}: ${grund}`); serie[farbe] = null; }   /* danach wäre jede Serie dieser Farbe falsch */
    } else {
      /* Stelle S mit resignKomi 1: alle legalen Züge todgeboren, so oft in Folge, Rückstand nach der Rohfläche ohne UND mit Komi */
      if (legal.length) { const ep = E.bensonClassify(board); tot[farbe] = legal.every(m => E._bnBornDead[farbe][m.idx] === ep) ? tot[farbe] + 1 : 0; }
      const faellig = legal.length > 0 && tot[farbe] >= params.resignAllDeadStreak && k >= params.resignMinMoves && flaeche[farbe] < flaeche[3 - farbe] && roh < 0;
      if (faellig && !(x && x.stelle === 'S' && x.serie === tot[farbe])) regel(4, `${wo}: fällige Aufgabe an Stelle S (Serie ${tot[farbe]}) fehlt im Protokoll oder trägt eine andere Serie`);
      if (!faellig && x && x.stelle === 'S') regel(4, `${wo}: Aufgabe an Stelle S war nicht fällig`);
    }
    if (x) {
      const m = /\(roh (\d+):(\d+)\)$/.exec(String(x.info || ''));
      if (x.stelle === 'Q' && !(m && +m[1] === flaeche[farbe] && +m[2] === flaeche[3 - farbe])) regel(5, `${wo}: Rohfläche ${flaeche[farbe]}:${flaeche[3 - farbe]} statt „${x.info}“`);
      const v = E.zaehlVorschau(board, KOMI, {modus: 'flaeche', gefangen: {...caps}}).mitSchaetzung.stand;
      if (!Number.isFinite(v) || !Number.isFinite(roh)) regel(5, `${wo}: Vorschau ${v}, Rohfläche ${roh}`);
      eintraege.push({mc: x.mc, farbe: folge[k].farbe, stelle: x.stelle, serie: x.serie, vorschau: vorzeichen * v, roh});
    }
    if (idx < 0) { ko = null; continue; }
    if (!legal.some(m => m.idx === idx)) { regel(3, `Zug ${k + 1} ist nicht legal`); break; }
    board[idx] = farbe;
    const n = E.removeDeadGroups(board, 3 - farbe, idx);
    caps[farbe] += n; ko = E.koNachZug(board, idx, n); hist.add(E.computeZobrist(board), board);
  }
  if (k === zuege && A.brettHash(board) !== l.roh.final_board_hash) regel(3, 'Endbrett-Hash weicht ab');
  return {gruende, ende, eintraege};
}

/* ── Regeln am Fall, mit und ohne Urteil (§5, §8) ───────────────────────── */
/* „ausgespielt“ nur bei zwei Pässen; am Zuglimit ist eine Regel ohne Aufgabe offen */
function lage(p, regel) { const e = B.ende(p, regel); return e.art === 'ausgespielt' && p.ende === 'zuglimit' ? {...e, art: 'offen'} : e; }
const falschBei = (e, sieger, offen) => e.art === 'offen' ? offen : e.farbe !== null && e.farbe === sieger ? 1 : 0;
function auszaehlen(paare) {
  let a = 0, b = 0, nurA = 0, nurB = 0;
  for (const [x, y] of paare) { a += x; b += y; if (x && !y) nurA++; if (!x && y) nurB++; }
  return {a, b, nurA, nurB, p: B.mcnemar(nurA, nurB)};
}
/* Regel a gegen Regel b: Hauptrechnung (nur Fälle mit Urteil) und die Rechnungen, in denen jeder Fall ohne Urteil so schlecht wie möglich
   für a bzw. für b ausgeht. schlecht(x, y): Je größer, desto ungünstiger ist {a falsch: x, b falsch: y} für a. */
function vergleich(faelle, a, b, schlecht = (x, y) => x - y) {
  const mit = [], ohne = [];
  for (const p of faelle) { const l = [lage(p, a), lage(p, b)]; if (p.gewinner) mit.push(l.map(e => falschBei(e, p.gewinner, null))); else ohne.push(l); }
  const mitOhne = (offenA, offenB, wert) => auszaehlen([...mit, ...ohne.map(([x, y]) =>
    ['S', 'W'].map(s => [falschBei(x, s, offenA), falschBei(y, s, offenB)]).reduce((u, v) => wert(...v) > wert(...u) ? v : u))]);
  return {haupt: auszaehlen(mit), gegenA: mitOhne(1, 0, schlecht), gegenB: mitOhne(0, 1, (x, y) => y - x)};
}
const masse = (faelle, regel) => B.masse(faelle.filter(p => p.gewinner).map(p => ({partie: p, e: lage(p, regel)})));
/* Kosten: Hauptrechnung und ungünstige Rechnung. In der ungünstigen zählt ein Fall ohne Urteil nur über 30 Halbzügen, denn darunter senkte er das
   Mittel. Offen ist er unabhängig davon: Auch nach 20 Halbzügen kann er noch lange dauern. Deshalb zählen für den Hinweis und den Spielraum alle
   offenen Fälle (Review zu #575). */
function kosten(faelle, regel) {
  const m = masse(faelle, regel), ohne = faelle.filter(p => !p.gewinner).map(p => lage(p, regel)), summe = l => l.reduce((s, e) => s + e.mehr, 0);
  const zusatz = ohne.filter(e => e.mehr > BUDGET), n = m.berechtigte + zusatz.length, s = m.summe + summe(zusatz), gegen = n > 0 && s <= BUDGET * n;
  const offene = ohne.filter(e => e.art === 'offen'), kurz = offene.filter(e => e.mehr <= BUDGET);
  return {haupt: m.imBudget, gegen, mittel: m.mittel, mittelGegen: n ? s / n : null, offen: offene.length,
    reserve: offene.length && gegen ? (BUDGET * (n + kurz.length) - s - summe(kurz)) / offene.length : null};
}
const kriterium = (haupt, gegen) => ({haupt, gegen, erfuellt: haupt && gegen, haengt: haupt && !gegen});

/* ── Urteil (§6) ────────────────────────────────────────────────────────── */
const FOLGEN = {
  'Zu teuer': 'Dieser Weg endet.',
  'Keine ausreichende Wirkung': 'Dieser Weg endet.',
  'Abwarten W(11) ist besser': 'Keine Rohflächenbremse. Ob resignStreak geändert wird, wäre eine eigene Frage.',
  'Kein belegter Vorteil gegenüber Abwarten': 'Keine Rohflächenbremse. Ob resignStreak geändert wird, wäre eine eigene Frage.',
  'Besser als W(11), aber schlechter als W(12)': 'Nicht von selbst Grundlage für einen Schalter; Hazeberry entscheidet.',
  'Besser als W(11), gegenüber W(12) offen': 'Positives Ergebnis: Grundlage für eine eigene Festlegung mit Schalter.',
  'Besser als W(11) und W(12)': 'Positives Ergebnis: Grundlage für eine eigene Festlegung mit Schalter.'
};
function urteil(faelle) {
  const M = Object.fromEntries([['heute', HEUTE], ['R25', R25], ['W11', W11], ['W12', W12]].map(([k, r]) => [k, masse(faelle, r)]));
  const besser = t => t.a < t.b && t.p < ALPHA, umgekehrt = t => t.b < t.a && t.p < ALPHA;
  const k = kosten(faelle, R25), w = vergleich(faelle, R25, HEUTE, (x, y) => 3 * x - 2 * y), s1 = vergleich(faelle, R25, W11), s2 = vergleich(faelle, R25, W12);
  const wirkt = t => besser(t) && 3 * t.a <= 2 * t.b;
  const kr = {kosten: kriterium(k.haupt, k.gegen), wirkung: kriterium(wirkt(w.haupt), wirkt(w.gegenA)), stufe1: kriterium(besser(s1.haupt), besser(s1.gegenA))};
  const gewertet = kr.kosten.erfuellt && kr.wirkung.erfuellt && kr.stufe1.erfuellt;
  kr.stufe2 = gewertet ? kriterium(besser(s2.haupt), besser(s2.gegenA)) : null;
  /* Das Abwarten ist nachweisbar besser: Hauptrechnung und die für das Abwarten ungünstige Rechnung */
  const wBesser = s => umgekehrt(s.haupt) && umgekehrt(s.gegenB);
  const text = !kr.kosten.erfuellt ? 'Zu teuer' : !kr.wirkung.erfuellt ? 'Keine ausreichende Wirkung'
    : !kr.stufe1.erfuellt ? (wBesser(s1) ? 'Abwarten W(11) ist besser' : 'Kein belegter Vorteil gegenüber Abwarten')
      : kr.stufe2.erfuellt ? 'Besser als W(11) und W(12)' : wBesser(s2) ? 'Besser als W(11), aber schlechter als W(12)' : 'Besser als W(11), gegenüber W(12) offen';
  /* Aufwand im Vergleich, ohne Rundung: dieselben berechtigten Aufgaben bei beiden Regeln */
  const teurer = x => M.R25.summe - M[x].summe > AEHNLICH * M.R25.berechtigte, zusaetze = [];
  if (gewertet && teurer('W11')) zusaetze.push('mit höherem Aufwand als W(11)');
  if (gewertet && kr.stufe2.erfuellt && teurer('W12')) zusaetze.push('mit höherem Aufwand als W(12)');
  return {text, zusaetze, folge: zusaetze.length ? 'Nicht von selbst Grundlage für einen Schalter: Der Vorteil könnte mit längeren Partien erkauft sein. Hazeberry entscheidet.' : FOLGEN[text],
    kriterien: kr, gewertet, masse: M, kosten: k, wirkung: w, stufe1: s1, stufe2: gewertet ? s2 : {haupt: {...s2.haupt, p: null}}};
}
function beschreibe(faelle, alle, extra) {
  const mit = faelle.filter(p => p.gewinner), regeln = [HEUTE, R25, W11, W12, ...NEBEN];
  const gruppe = f => Object.fromEntries(regeln.map(r => [r.name, masse(faelle.filter(f), r).falsch]));
  return {
    neben: NEBEN.map(r => { const v = vergleich(faelle, r, R25).haupt; return {name: r.name, ...masse(faelle, r), nurSie: v.nurA, nurR25: v.nurB}; }),
    gruppen: [['Schwarz gibt heute auf', p => p.farbe === 'S'], ['Weiß gibt heute auf', p => p.farbe === 'W'], ['nur durch Komi gewonnen', p => p.nurDurchKomi]].map(([name, f]) => ({name, n: mit.filter(f).length, falsch: gruppe(f)})),
    falschGegner: Object.fromEntries(regeln.map(r => [r.name, masse(faelle, r).falschGegner])),
    offen: Object.fromEntries(regeln.map(r => [r.name, faelle.filter(p => lage(p, r).art === 'offen').length])),
    faelleJe1000: 1000 * faelle.length / alle, heuteFalsch: A.clopperPearson(mit.filter(p => p.farbe === p.gewinner).length, mit.length), ...extra
  };
}
/* Regel 9 */
function kontrollen(faelle) {
  const g = [], mit = faelle.filter(p => p.gewinner);
  if (faelle.some(p => { const e = lage(p, HEUTE); return e.mehr !== 0 || e.farbe !== p.farbe; })) g.push('Regel 9: W(5) endet nicht bei der ersten fälligen Aufgabe');
  if (mit.some(p => { const e = lage(p, B.NIE); return e.falsch || e.farbe !== null; })) g.push('Regel 9: ohne jede Aufgabe gibt es ein falsches Ende');
  return g;
}

/* ── Auswertung ─────────────────────────────────────────────────────────── */
const ausfallGrenze = n => Math.floor(n / 50);   /* höchstens 2 % der Fälle ohne Urteil, abgerundet (§8) */
const istSha = h => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h);
/* Zugfolge ohne Q: Dieselben Züge sind dieselbe Partie, auch wenn ein Q abweicht (Review zu #575). Pässe sind −1. */
const zugtext = l => (l.roh.ereignisse || []).map(e => e.farbe + e.idx).join();
/* Regel 6, für beide Durchgänge gleich: Seed, Hash der bewerteten Endstellung und eine nötige Bewertung */
function pruefeZuordnung(l, seed, noetig) {
  const g = l.gnu, aus = [];
  if (!g) return aus;
  if (g.seed !== seed) aus.push(`Urteil von GNU Go trägt Seed ${g.seed}`);
  if (noetig && g.entfaellt) aus.push(`regulär beendeter Fall ohne Bewertung („${g.entfaellt}“)`);
  if (noetig && (sitzungOk(g.mit) || sitzungOk(g.ohne)) && (!istSha(g.hash) || g.hash !== l.roh.final_board_hash))
    aus.push(`Urteil von GNU Go gehört zu einer anderen Endstellung (${String(g.hash).slice(0, 12)} statt ${String(l.roh.final_board_hash).slice(0, 12)})`);
  return aus;
}
const technisch = g => !g ? 'kein Ergebnis' : (g.fehler && g.fehler[0]) || (g.mit && g.mit.fehler && g.mit.fehler[0]) || (g.mit && g.mit.brettOk === false ? 'Brett stimmt nicht mit der Endstellung überein' : 'Stand fehlt');
/* quelle(seed, art) liefert eine Partie wie ladeLauf. opt: {modus, commit, meta, teileMeta, dateien, konfig, plan, indexGleich, ohneSha} */
function auswerten(E, quelle, opt) {
  const plan = opt.plan || MODI[opt.modus], konfig = opt.konfig || KONFIG, gruende = [], regel = (n, t) => { gruende.push(`Regel ${n}: ${t}`); };
  /* Regel 1: Eingaben */
  const meta = opt.meta;
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) regel(1, 'Commit des Werkzeugs keine volle SHA');
  if (!meta || meta.stand !== STAND || (!opt.ohneSha && (meta.sha256.index !== SHA_INDEX || meta.sha256.harness !== SHA_HARNESS))) regel(1, 'Dateien des Messstands fehlen oder ihre SHA-256 weicht ab');
  const teileSoll = [...Array.from({length: plan.teile}, (_, t) => String(t)), 'kontrolle'];
  for (const t of teileSoll) {
    const m = (opt.teileMeta || {})[t];
    if (!m) { regel(1, `Kennung des Teils ${t} fehlt`); continue; }
    if (m.commit !== opt.commit) regel(1, `Teil ${t} trägt Werkzeug-Commit ${m.commit}, verlangt ${opt.commit}`);
    if (!meta || m.stand !== STAND || JSON.stringify(m.sha256) !== JSON.stringify(meta.sha256)) regel(1, `Teil ${t}: andere Dateien oder Kopien als im Bericht`);
  }
  for (const t of Object.keys(opt.teileMeta || {})) if (!teileSoll.includes(t)) regel(1, `unerwarteter Teil ${t}`);
  const seeds = Array.from({length: plan.n}, (_, i) => plan.start + i), params = E ? parameter(E, konfig) : null;
  if (E && kennung(E, konfig) !== konfig.hash) regel(1, `params_hash nachgerechnet ${kennung(E, konfig)}, festgelegt ${konfig.hash}`);
  /* Regel 2: genau die festgelegten Partien */
  const erwartet = new Set([...seeds.map(s => `roh-${s}.jsonl`), ...seeds.slice(0, plan.wdh).map(s => `roh-w-${s}.jsonl`), ...seeds.slice(0, plan.spiel).map(s => `roh-o-${s}.jsonl`)]);
  for (const d of opt.dateien || []) if (/^roh.*\.jsonl$/.test(d) && !erwartet.has(d)) regel(2, `unerwartete Partie ${d}`);
  const faelle = [], partien = [], folgen = new Map(), limitOhneFall = [], ohneKomi0 = [];
  let sitzungenWiederholt = 0, ersteS = 0, stelleS = 0, eintraege = 0, harnessGleich = 0, harnessGeprueft = 0;
  if (E) for (const [i, seed] of seeds.entries()) {
    const l = quelle(seed, 'haupt'), wer = `Seed ${seed}`;
    if (!l || l.fehler) { regel(2, `${wer}: Partie fehlt oder ist unvollständig (${l ? l.fehler : 'keine Daten'})`); continue; }
    for (const g of pruefeKonfig(l, seed, opt.commit, konfig)) regel(1, `${wer}: ${g}`);
    const text = sha256(zugtext(l));
    if (folgen.has(text)) regel(2, `${wer}: dieselbe Partie wie Seed ${folgen.get(text)}`); else folgen.set(text, seed);
    if (!istSha(l.roh.final_board_hash)) regel(3, `${wer}: Endbrett-Hash fehlt oder ist kein SHA-256`);
    const p = pruefePartie(E, params, l, seed, konfig), fall = istFall(l.prot);
    gruende.push(...p.gruende);
    eintraege += p.eintraege.length; stelleS += p.eintraege.filter(x => x.stelle === 'S').length;
    if (!fall && l.prot && l.prot.length) ersteS++;
    if (!fall && p.ende === 'zuglimit') limitOhneFall.push(seed);
    const g = l.gnu, noetig = fall && p.ende === 'regulaer';
    for (const x of pruefeZuordnung(l, seed, noetig)) regel(6, `${wer}: ${x}`);
    if (fall) {
      /* Den Sieger bestimmt allein die Sitzung mit Komi 7,5. Fehlt nur die mit Komi 0, bleibt der Fall im Vergleich; offen ist dann „nur durch Komi“. */
      const grund = p.ende === 'zuglimit' ? 'Zuglimit' : gueltigesUrteil(g) ? null : 'GNU Go: ' + technisch(g);
      const farbe = l.prot[0].farbe === 1 ? 'S' : 'W', gewinner = grund ? null : g.mit.stand > 0 ? 'S' : 'W', komi0 = !grund && sitzungOk(g.ohne) ? g.ohne.stand : null;
      faelle.push({seed, farbe, gewinner, grund, ende: p.ende, zuege: l.roh.zuege, nurDurchKomi: gewinner && komi0 === null ? null : farbe === gewinner && !(farbe === 'S' ? komi0 > 0 : komi0 < 0), eintraege: p.eintraege});
      if (gewinner && komi0 === null) ohneKomi0.push(seed);
      if (noetig && g) for (const s of [g.mit, g.ohne]) if (s && s.ersterVersuch) sitzungenWiederholt++;
      if (komi0 !== null) { const h = A.standAus(l.ab.stand), h0 = A.standAus(l.ab.standKomi0); harnessGeprueft++; if (h !== null && h0 !== null && Math.sign(h) === Math.sign(g.mit.stand) && Math.sign(h0) === Math.sign(komi0)) harnessGleich++; }
    }
    partien.push({seed, hash: l.roh.final_board_hash, stand: l.ab.stand, standKomi0: l.ab.standKomi0, zuege: (l.roh.ereignisse || []).map(e => [e.idx, e.q === undefined ? null : e.q]), prot: l.prot, gnu: g});
    /* Regel 7: zweiter Durchgang. Ein Urteil braucht nur der regulär beendete Fall, dort aber auf beiden Seiten. */
    if (i < plan.wdh) {
      const w = quelle(seed, 'wdh');
      if (!w || w.fehler) regel(7, `${wer}: Wiederholung fehlt (${w ? w.fehler : 'keine Daten'})`);
      else {
        for (const x of pruefeKonfig(w, seed, opt.commit, konfig)) regel(1, `Wiederholung ${wer}: ${x}`);
        for (const x of pruefeZuordnung(w, seed, noetig)) regel(6, `Wiederholung ${wer}: ${x}`);
        const alles = x => JSON.stringify([x.roh.ereignisse, x.roh.zuege, x.roh.aufgabe || null, x.roh.final_board_hash, x.prot, x.ab.stand, x.ab.standKomi0]);
        if (alles(l) !== alles(w)) regel(7, `${wer}: Wiederholung weicht ab`);
        if (noetig) {
          if (!vollesUrteil(g) || !vollesUrteil(w.gnu)) regel(7, `${wer}: Wiederholung ohne gültiges Urteil auf beiden Seiten`);
          else if (g.mit.stand !== w.gnu.mit.stand || g.ohne.stand !== w.gnu.ohne.stand || g.hash !== w.gnu.hash) regel(7, `${wer}: Urteil der Wiederholung weicht ab`);
        }
      }
    }
    /* Regel 8: das Spiel ohne Eingriff, bis zur ersten fälligen Aufgabe Zug für Zug gleich */
    if (i < plan.spiel) {
      const o = quelle(seed, 'spiel');
      if (!o || o.fehler) { regel(8, `${wer}: Partie ohne Eingriff fehlt (${o ? o.fehler : 'keine Daten'})`); continue; }
      for (const x of pruefeKonfig(o, seed, opt.commit, konfig)) regel(1, `ohne Eingriff, ${wer}: ${x}`);
      const p0 = l.prot && l.prot[0], n = p0 ? p0.mc : l.roh.zuege, bis = x => JSON.stringify((x.roh.ereignisse || []).slice(0, n).map(e => [e.farbe, e.idx, e.q]));
      if (o.roh.zuege !== n || bis(o) !== bis(l)) regel(8, `${wer}: Zugfolge ohne Eingriff weicht ab`);
      if ((o.roh.aufgabe || null) !== (p0 ? (p0.farbe === 1 ? 'S' : 'W') : null) || (p0 && o.ab.aufgabeGrund !== p0.info)) regel(8, `${wer}: Aufgabe ohne Eingriff (${o.roh.aufgabe || 'keine'}, „${o.ab.aufgabeGrund}“) passt nicht zum ersten Eintrag`);
      if (!p0 && o.roh.final_board_hash !== l.roh.final_board_hash) regel(8, `${wer}: Endbrett ohne Eingriff weicht ab`);
    }
  }
  const ohneUrteil = faelle.filter(p => !p.gewinner), grenze = ausfallGrenze(faelle.length);
  if (ohneUrteil.length > grenze) regel(2, `${ohneUrteil.length} Fälle ohne Urteil, höchstens ${grenze}`);
  if (!E) regel(1, 'Engine des Messstands nicht ladbar');
  if (!gruende.length) gruende.push(...kontrollen(faelle));
  const kopf = {modus: opt.modus, gueltig: !gruende.length, gruende: [...new Set(gruende)], commit: opt.commit, stand: STAND, meta, indexGleich: opt.indexGleich, params_hash: konfig.hash,
    versuche: Object.entries(opt.teileMeta || {}).filter(([, m]) => +m.versuch > 1).map(([t, m]) => `${t}: ${m.versuch}`), geplant: plan.n};
  /* Ungültig: keine Zahl zu den Regeln und keine Fälle (§8). Die Probe wertet keine Regel aus (§9). */
  if (!kopf.gueltig) return kopf;
  kopf.partien = partien.length; kopf.faelle = faelle.length;
  if (opt.modus === 'probe') return {...kopf, partienListe: partien};
  const jeGrund = {'Zuglimit': 0, 'fehlendes Urteil': 0}; for (const p of ohneUrteil) jeGrund[p.grund === 'Zuglimit' ? 'Zuglimit' : 'fehlendes Urteil']++;
  return {...kopf, u: urteil(faelle), daten: faelle, partienListe: partien,
    beschreibend: beschreibe(faelle, plan.n, {ohneUrteil: ohneUrteil.map(p => ({seed: p.seed, grund: p.grund})), jeGrund, grenze, limitOhneFall, ohneKomi0, sitzungenWiederholt, ersteS, stelleS, eintraege, harness: {gleich: harnessGleich, geprueft: harnessGeprueft}})};
}

/* ── Bericht ────────────────────────────────────────────────────────────── */
const z = (x, st = 2) => x === null || x === undefined ? '–' : x.toFixed(st).replace('.', ',').replace('-', '−');
const pw = p => p === null ? 'nicht gewertet' : `p = ${p < 0.0001 ? p.toExponential(1).replace('.', ',').replace('e-', ' · 10^−') : p.toFixed(4).replace('.', ',')}`;
const lang = m => m.berechtigte ? `${m.lang} von ${m.berechtigte} (${z(100 * m.lang / m.berechtigte, 1)} %)` : '–';
/* Das Mittel mit zwei Stellen; liegt es gerundet auf der Kostengrenze, sagt der Zusatz, auf welcher Seite */
const mittel = m => m.mittel === null ? '–' : z(m.mittel) + (m.mittel.toFixed(2) === BUDGET.toFixed(2) && !m.imBudget ? ' (knapp darüber)' : '');
function bericht(a) {
  const L = ['# Rohfläche als Aufgabebremse: Bericht', '', `Vorabfestlegung: docs/aufgabe-rohflaeche-vorabfestlegung.md. Modus: ${a.modus}. Werkzeug-Commit \`${a.commit}\`, Messstand \`${a.stand}\`.`, ''];
  if (!a.gueltig) {
    L.push('## KEIN URTEIL', '', 'Der Lauf ist ungültig (§8). Zahlen zu den Regeln stehen hier deshalb nicht.', '', ...a.gruende.slice(0, 60).map(g => '- ' + g));
    if (a.gruende.length > 60) L.push(`- … und ${a.gruende.length - 60} weitere (alle in \`ergebnis.json\`)`);
    return L.join('\n') + '\n';
  }
  const kopie = ['', '## Material', '', `- Kopie der Engine: SHA-256 \`${a.meta.sha256.haken}\`. Kopie des Harness: \`${a.meta.sha256.harnessKopie}\`.`, `- \`params_hash\` aller Partien: \`${a.params_hash}\`.`,
    `- \`index.html\` des Werkzeug-Commits und des Messstands: ${a.indexGleich ? 'gleich' : '**verschieden**, das Ergebnis gilt für den Messstand'}.`,
    `- Wiederholte Jobs (Teil: Versuch): ${a.versuche.length ? a.versuche.join(', ') : 'keine'}.`];
  if (a.modus === 'probe') {
    L.push('## Probe gültig', '', `${a.partien} Partien, davon ${a.faelle} Fälle. Alle Prüfungen aus §8 bestanden. Regeln wertet die Probe nicht aus (§9).`, ...kopie);
    return L.join('\n') + '\n';
  }
  const u = a.u, M = u.masse, b = a.beschreibend, k = u.kriterien;
  const jn = x => x === null ? 'nicht gewertet' : x.erfuellt ? 'erfüllt' : x.haengt ? 'nicht erfüllt, hängt an den fehlenden Urteilen' : 'nicht erfüllt';
  L.push('## Urteil', '', `**${u.text}${u.zusaetze.length ? ', ' + u.zusaetze.join(' und ') : ''}.** ${u.folge}`, '');
  const zeile = (n, m) => `| ${n} | ${m.falsch} von ${m.n} | ${mittel(m)} | ${z(m.p90, 0)} | ${lang(m)} |`, diff = x => (M.R25.summe - M[x].summe) / (M.R25.berechtigte || 1), vz = x => (x > 0 ? '+' : '') + z(x);
  const kopfT = ['| | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als ' + LANG + ' Halbzüge |', '|---|---:|---:|---:|---:|'];
  L.push(...kopfT, zeile('heute, W(5)', M.heute), zeile('**R(25)**', M.R25), zeile('W(11)', M.W11), zeile('W(12)', M.W12), '',
    `Aufwand R(25) minus W(11): ${vz(diff('W11'))} Halbzüge im Mittel. R(25) minus W(12): ${vz(diff('W12'))}.`, '');
  const wieviel = x => M.R25.lang > M[x].lang ? 'mehr' : M.R25.lang < M[x].lang ? 'weniger' : 'gleich viele';
  L.push(`R(25) erzeugt ${wieviel('W11')} lange Partien ${wieviel('W11') === 'gleich viele' ? 'wie' : 'als'} W(11) (${M.R25.lang} gegen ${M.W11.lang}) und ${wieviel('W12')} ${wieviel('W12') === 'gleich viele' ? 'wie' : 'als'} W(12) (${M.R25.lang} gegen ${M.W12.lang}).`, '');
  const paar = (t, name) => `${t.a} gegen ${t.b} falsche Enden; nur R(25) ${t.nurA}, nur ${name} ${t.nurB}; ${pw(t.p)}`;
  L.push('## Kriterien', '', 'Ein Kriterium ist nur erfüllt, wenn es in der Hauptrechnung und in der ungünstigen Rechnung gilt (§8). Test: exakter McNemar-Test, zweiseitig, α = 0,05.', '',
    '| Kriterium | Ergebnis | Hauptrechnung | ungünstige Rechnung |', '|---|---|---|---|',
    `| 1. Kosten: höchstens ${BUDGET} Halbzüge im Mittel | ${jn(k.kosten)} | ${mittel(M.R25)} | ${u.kosten.offen ? 'mindestens ' : ''}${z(u.kosten.mittelGegen)} |`,
    `| 2. Wirkung: mindestens ein Drittel weniger als heute | ${jn(k.wirkung)} | ${paar(u.wirkung.haupt, 'heute')} | ${paar(u.wirkung.gegenA, 'heute')} |`,
    `| 3. Stufe 1: besser als W(11) | ${jn(k.stufe1)} | ${paar(u.stufe1.haupt, 'W(11)')} | ${paar(u.stufe1.gegenA, 'W(11)')} |`,
    `| 4. Stufe 2: besser als W(12) | ${jn(k.stufe2)} | ${paar(u.stufe2.haupt, 'W(12)')} | ${u.gewertet ? paar(u.stufe2.gegenA, 'W(12)') : '–'} |`, '');
  if (u.kosten.offen) L.push(`${u.kosten.offen} Fälle sind bei R(25) am Zuglimit offen, ihr Aufwand ist ein Mindestwert. ` + (u.kosten.reserve !== null ? `Jeder dürfte im Mittel noch ${z(u.kosten.reserve, 1)} Halbzüge dauern, bevor die Kostengrenze fällt.` : 'Die Kostengrenze ist damit schon überschritten.'), '');
  if (!u.gewertet) L.push('Stufe 2 ist nicht gewertet, weil die Kriterien 1 bis 3 nicht alle erfüllt sind.', '');
  L.push('Ein nicht erfülltes Kriterium heißt nicht „wirkungslos“.', '', '## Fälle ohne Urteil', '',
    `${b.ohneUrteil.length} von ${a.faelle} Fällen (höchstens ${b.grenze}): fehlendes Urteil ${b.jeGrund['fehlendes Urteil']}, Zuglimit ${b.jeGrund.Zuglimit}.` + (b.ohneUrteil.length ? ' ' + b.ohneUrteil.map(x => `${x.seed}: ${x.grund}`).join(' · ') : ''),
    `Fälle mit Sieger, aber ohne Stand mit Komi 0: ${b.ohneKomi0.length}${b.ohneKomi0.length ? ' (' + b.ohneKomi0.join(', ') + '); sie fehlen nur bei „nur durch Komi“' : ''}. Wiederholte Sitzungen von GNU Go (ohne Kontrollpartien): ${b.sitzungenWiederholt}.`,
    `Am Zuglimit offen je Regel: ${Object.entries(b.offen).map(([n, x]) => `${n} ${x}`).join(', ')}.`, `Partien am Zuglimit ohne Q-Aufgabe: ${b.limitOhneFall.length}${b.limitOhneFall.length ? ' (' + b.limitOhneFall.join(', ') + ')' : ''}.`, '',
    '## Beschreibend, ohne Einfluss auf das Urteil', '', '| Regel | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als ' + LANG + ' Halbzüge | nur sie falsch | nur R(25) falsch |', '|---|---:|---:|---:|---:|---:|---:|',
    ...b.neben.map(m => zeile(m.name, m) + ` ${m.nurSie} | ${m.nurR25} |`), '',
    `| Gruppe, falsche Enden | Fälle | ${Object.keys(b.falschGegner).join(' | ')} |`, `|---|---:|${Object.keys(b.falschGegner).map(() => '---:|').join('')}`,
    ...b.gruppen.map(g => `| ${g.name} | ${g.n} | ${Object.values(g.falsch).join(' | ')} |`), `| falsch erst durch eine Aufgabe des Gegners | ${M.heute.n} | ${Object.values(b.falschGegner).join(' | ')} |`, '',
    `- ${a.partien} Partien, ${a.faelle} Fälle (${z(b.faelleJe1000, 1)} je 1 000 Partien), ${b.eintraege} fällige Aufgaben.`,
    `- Heute falsch: ${b.heuteFalsch ? `${b.heuteFalsch.k} von ${b.heuteFalsch.n} = ${z(100 * b.heuteFalsch.anteil, 1)} % [${z(100 * b.heuteFalsch.unten, 1)}; ${z(100 * b.heuteFalsch.oben, 1)}] (Clopper-Pearson, 95 %)` : '–'}.`,
    `- Stelle S: ${b.stelleS} Einträge, in ${b.ersteS} Partien als erster Eintrag.`,
    `- Harness und GNU Go im Vorzeichen gleich, mit und ohne Komi: ${b.harness.gleich} von ${b.harness.geprueft}.`, ...kopie);
  return L.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}
/* Für ergebnis.json; Fälle und Partien stehen in eigenen Dateien */
function schlank(a) { const {daten, partienListe, u, ...rest} = a; return u ? {...rest, urteil: u} : rest; }

module.exports = {STAND, SHA_INDEX, SHA_HARNESS, PARAMS_HASH, KONFIG, MODI, KOMI, HARNESS_ANKER, HEUTE, R25, W11, W12, NEBEN, FOLGEN, harnessKopie, vorbereiten, parameter, kennung, seedsVon, partie, teil, istFall, endeArt,
                  sitzungOk, gueltigesUrteil, vollesUrteil, schiedsrichter, ladeEngine, ladeLauf, datei, pruefeKonfig, pruefePartie, lage, vergleich, masse, kosten, urteil, beschreibe, kontrollen, ausfallGrenze, auswerten, bericht, schlank};

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2), o = {};
  for (let i = 0; i < rest.length; i += 2) o[String(rest[i]).replace(/^--/, '')] = rest[i + 1];
  const fehler = t => { console.error(t); process.exit(2); };
  (async () => {
    if (cmd === 'vorbereiten') { if (!o.aus) fehler('--aus fehlt'); console.log(JSON.stringify(vorbereiten(o.aus, o.commit || null))); return; }
    if (cmd === 'teil') {
      const t = o.teil === 'kontrolle' ? 'kontrolle' : /^\d+$/.test(o.teil || '') ? +o.teil : null;
      if (!MODI[o.modus] || t === null || (t !== 'kontrolle' && t >= MODI[o.modus].teile) || !o.alt || !o.aus || !o.gnugo) fehler('teil: --modus probe|haupt --teil <Zahl|kontrolle> --alt --aus --gnugo');
      process.exit(await teil({...o, teil: t}) ? 1 : 0);
    }
    if (cmd === 'bericht') {
      if (!MODI[o.modus] || !o.alt || !o.roh || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) fehler('bericht: --modus probe|haupt --alt --roh --aus --commit <40 Hex>');
      const lies = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch (e) { return null; } };
      const meta = lies(o.alt, 'meta.json'), dateien = fs.existsSync(o.roh) ? fs.readdirSync(o.roh) : [], teileMeta = {};
      for (const f of dateien) { const m = /^meta-(.+)\.json$/.exec(f); if (m) teileMeta[m[1]] = lies(o.roh, f) || {}; }
      let E = null; try { E = ladeEngine(o.alt); } catch (e) { /* Regel 1 */ }
      const a = auswerten(E, (seed, art) => ladeLauf(o.roh, seed, art), {modus: o.modus, commit: o.commit, meta, teileMeta, dateien, indexGleich: sha256(fs.readFileSync(path.join(WURZEL, 'index.html'))) === SHA_INDEX});
      fs.mkdirSync(o.aus, {recursive: true});
      const md = bericht(a);
      fs.writeFileSync(path.join(o.aus, 'bericht.md'), md);
      fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(schlank(a), null, 1) + '\n');
      if (a.partienListe) fs.writeFileSync(path.join(o.aus, 'partien.jsonl.gz'), zlib.gzipSync(a.partienListe.map(p => JSON.stringify(p)).join('\n') + '\n'));
      if (a.daten) fs.writeFileSync(path.join(o.aus, 'faelle.json.gz'), zlib.gzipSync(JSON.stringify(a.daten)));
      process.stdout.write(md);
      process.exit(a.gueltig ? 0 : 1);
    }
    fehler('Befehl: vorbereiten | teil | bericht');
  })().catch(e => { console.error(e); process.exit(2); });
}
