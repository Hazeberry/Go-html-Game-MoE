// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Explorative MCTS-Diagnose auf derselben, unveränderten Engine.

   Die Suche bleibt der Code aus index.html. Messanker halten nur fest, was
   die Suche ohnehin bildet: die Kandidatenliste, die Wurzelkinder, Besuche,
   Q und die erreichte Tiefe. Spielstandardwerte werden nicht geschrieben.
   Feste Simulationszahlen gelten nur für diesen Lauf.

   Aufruf:
     node auswertung/mcts-skalierung/lauf.js --aus ORDNER
     node auswertung/mcts-skalierung/lauf.js --aus ORDNER --kurz
     node auswertung/mcts-skalierung/lauf.js --aus ORDNER --stellung ID
     node auswertung/mcts-skalierung/lauf.js --probe
*/
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const {spawn, execFileSync} = require('child_process');

const WURZEL = path.join(__dirname, '..', '..');
const HTML = path.join(WURZEL, 'index.html');
const ARCHIV = path.join(WURZEL, 'docs/daten/eigene-freiheiten/messung-lauf1/partien.jsonl.gz');
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const BUDGETS = [100, 500, 1000, 2500, 5000, 10000, 25000];
const SEEDS = [1, 2, 3];
const STELLUNGEN = [
  {seed: 29900000, nr: 1, halbzug: 12, phase: 'Eröffnung'},
  {seed: 29900000, nr: 1, halbzug: 40, phase: 'Eröffnung'},
  {seed: 29900000, nr: 1, halbzug: 81, phase: 'Mittelspiel'},
  {seed: 29900000, nr: 1, halbzug: 160, phase: 'Mittelspiel'},
  {seed: 29900000, nr: 1, halbzug: 241, phase: 'Übergang'},
  {seed: 29900000, nr: 1, halbzug: 280, phase: 'Endspiel'},
  {seed: 29900001, nr: 2, halbzug: 41, phase: 'Eröffnung'},
  {seed: 29900001, nr: 2, halbzug: 120, phase: 'Mittelspiel'},
  {seed: 29900001, nr: 2, halbzug: 201, phase: 'Mittelspiel'},
  {seed: 29900001, nr: 2, halbzug: 361, phase: 'Endspiel'}
];
const ANKER = [
  ['      endspielNetzWurzel(board, aiColor, mc, scored, koPoint);',
    '      endspielNetzWurzel(board, aiColor, mc, scored, koPoint);\n' +
    '      globalThis.__MCTS.kandidaten = scored.map(s => s.m.idx);\n'],
  ['  if (!root.kids.length) return null;',
    '  if (!root.kids.length) return null;\n' +
    '  globalThis.__MCTS.start = root.kids.map(k => [k.idx, k.P]);\n'],
  ['  let bm = root.kids[0], bn = -1;',
    '  globalThis.__MCTS.wurzel = {N: root.N, kids: root.kids.map(k => ({idx: k.idx, P: k.P, N: k.N, W: k.W}))};\n' +
    '  globalThis.__MCTS.tiefe = (function tiefe(n, d) {\n' +
    '    let m = d;\n' +
    '    if (n.kids) for (const k of n.kids) if (k.N > 0) m = Math.max(m, tiefe(k, d + 1));\n' +
    '    return m;\n' +
    '  })(root, 0);\n' +
    '  let bm = root.kids[0], bn = -1;']
];

const zuGtp = i => i < 0 ? 'pass' : SPALTEN[i % 19] + (19 - Math.floor(i / 19));
const vonGtp = s => {
  const t = String(s).trim().toUpperCase();
  if (t === 'PASS') return -1;
  return (19 - +t.slice(1)) * 19 + SPALTEN.indexOf(t[0]);
};

function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function gnugoPfad() {
  if (process.env.GNUGO) return process.env.GNUGO;
  for (const p of ['/usr/games/gnugo', '/opt/homebrew/bin/gnugo']) {
    try { fs.accessSync(p, fs.constants.X_OK); return p; } catch (e) { /* weiter */ }
  }
  try {
    const g = execFileSync('bash', ['-lc', 'command -v gnugo'], {encoding: 'utf8'}).trim();
    if (g) { fs.accessSync(g, fs.constants.X_OK); return g; }
  } catch (e) { /* fehlt */ }
  return null;
}

function schneide(html, id) {
  const m = new RegExp(`<script id="${id}">([\\s\\S]*?)<\\/script>`).exec(html);
  if (!m) throw new Error(`<script id="${id}"> nicht gefunden`);
  return m[1];
}

function mitAnkern(quelle) {
  let code = quelle;
  for (const [alt, neu] of ANKER) {
    if (code.split(alt).length !== 2) throw new Error('Messanker fehlt oder mehrfach: ' + alt.slice(0, 48));
    code = code.replace(alt, neu);
  }
  return code;
}

function ladeKI(mitAnker) {
  const html = fs.readFileSync(HTML, 'utf8');
  const ablage = new Map();
  globalThis.localStorage = {
    getItem: k => (ablage.has(k) ? ablage.get(k) : null),
    setItem: (k, v) => { ablage.set(k, String(v)); },
    removeItem: k => { ablage.delete(k); }
  };
  globalThis.document = {getElementById: () => null};
  let worker = schneide(html, 'worker-ai');
  if (mitAnker) worker = mitAnkern(worker);
  const quelle = schneide(html, 'shared-go-logic') + '\n' + worker + '\n' + schneide(html, 'policy-net');
  const namen = ['getAIMove', 'getLegalMoves', 'evaluateBoard', 'removeDeadGroups', 'koNachZug',
    'computeZobrist', 'PARAMS', 'PARAMS_DEFAULT', 'BOARD_SIZE'];
  const exportZeile = `
    ;globalThis.__test = {};
    for (const _n of ${JSON.stringify(namen)}) {
      try { globalThis.__test[_n] = eval(_n); } catch (e) { globalThis.__test[_n] = undefined; }
    }
    globalThis.__test.neueSuchpartie = () => {
      _mctsSavedRoot = null; _hopelessStreak = 0; _allDeadStreak = 0; _lastMsPerSim = null;
      setzeKrisenDauer(null);
    };`;
  (0, eval)(quelle + exportZeile);
  return globalThis.__test;
}

function archivPartie(seed, nr) {
  const roh = zlib.gunzipSync(fs.readFileSync(ARCHIV)).toString('utf8').split('\n');
  for (const zeile of roh) {
    if (!zeile) continue;
    const p = JSON.parse(zeile);
    if (p.seed === seed && p.nr === nr) return p;
  }
  throw new Error('Partie fehlt: Seed ' + seed + ' Nr ' + nr);
}

function stellung(E, plan) {
  const p = archivPartie(plan.seed, plan.nr);
  if (plan.halbzug < 1 || plan.halbzug > p.zuege.length)
    throw new Error('Halbzug außerhalb der Partie: ' + plan.halbzug);
  const archivZug = String(p.zuege[plan.halbzug - 1]).toUpperCase();
  if (archivZug === 'PASS') throw new Error('Gewählter Halbzug ist ein Pass: ' + plan.halbzug);
  const board = new Uint8Array(E.BOARD_SIZE);
  const caps = {1: 0, 2: 0};
  const hist = new Set([E.computeZobrist(board)]);
  let ko = null, last = -1;
  for (let i = 0; i < plan.halbzug - 1; i++) {
    const farbe = 1 + (i % 2);
    const idx = vonGtp(p.zuege[i]);
    /* Pass bricht nur das Ko. last bleibt der letzte gesetzte Stein, wie
       state.lastMove in der Handyversion: pass() setzt lastMove nicht zurück. */
    if (idx < 0) { ko = null; continue; }
    const legal = E.getLegalMoves(board, farbe, hist, ko);
    if (!legal.some(m => m.idx === idx))
      throw new Error('Archivzug illegal auf heutiger Engine: Halbzug ' + (i + 1) + ' ' + p.zuege[i]);
    board[idx] = farbe;
    const geschlagen = E.removeDeadGroups(board, 3 - farbe, idx);
    caps[farbe] += geschlagen;
    ko = E.koNachZug(board, idx, geschlagen);
    hist.add(E.computeZobrist(board));
    last = idx;
  }
  const farbe = 1 + ((plan.halbzug - 1) % 2);
  return {
    id: 's' + plan.seed + '-z' + plan.halbzug,
    seedPartie: plan.seed, nr: plan.nr, halbzug: plan.halbzug, phase: plan.phase,
    farbe, farbeName: farbe === 1 ? 'S' : 'W',
    archivZug, mc: plan.halbzug - 1,
    board, caps, hist, ko, last,
    zuegeBisher: p.zuege.slice(0, plan.halbzug - 1),
    quelle: 'docs/daten/eigene-freiheiten/messung-lauf1/partien.jsonl.gz'
  };
}

function kinderDump(wurzel) {
  return (wurzel.kids || []).map(k => ({
    idx: k.idx, zug: zuGtp(k.idx), P: k.P, N: k.N, W: k.W,
    Q: k.N ? k.W / k.N : null
  }));
}

/* Dieselben vier Angaben wie passExtra() der Handyversion: Gegnerpass,
   Wertung, Komi und der Zugkontext aus der Zugfolge. Ohne sie bleibt
   netzZugKontext wirkungslos, und ab Zug 80 rechnet das Endspiel-Netz
   mit lastMove und dem leeren Gedächtnis einer neuen Suchpartie. */
function extraAus(st) {
  const z = st.zuegeBisher || [];
  const punkt = s => (s == null || String(s).toUpperCase() === 'PASS') ? -1 : vonGtp(s);
  return {
    gegnerPasste: z.length > 0 && String(z[z.length - 1]).toUpperCase() === 'PASS',
    wertung: 'area',
    komi: 7.5,
    zugKontext: {
      gegnerzug: z.length ? punkt(z[z.length - 1]) : -1,
      eigenerVorzug: z.length > 1 ? punkt(z[z.length - 2]) : -1
    }
  };
}

function suche(E, st, budget, seed) {
  Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {
    mctsFixedSims: budget,
    adaptiveBudgetEnabled: 0,
    resignEnabled: 0
  });
  E.neueSuchpartie();
  Math.random = mulberry32(seed);
  globalThis.__MCTS = {};
  const extra = extraAus(st);
  const t0 = process.hrtime.bigint();
  const r = E.getAIMove(st.board, st.farbe, st.hist, {...st.caps}, st.mc, 'hard', 1, st.ko, st.last, extra);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const spur = globalThis.__MCTS || {};
  const zug = r && r.type === 'stone' ? zuGtp(r.y * 19 + r.x) : (r && r.type) || null;
  const sims = r && r.info ? +(String(r.info).match(/MCTS (\d+)/) || [])[1] : null;
  const qInfo = r && r.info ? +(String(r.info).match(/Q (-?[\d.]+)/) || [])[1] : null;
  const kinder = spur.wurzel ? kinderDump(spur.wurzel) : [];
  const gewaehlt = kinder.find(k => k.zug === zug) || null;
  return {
    stellung: st.id, budget, seed, zug, typ: r && r.type, extra, lastMove: st.last,
    simsGemeldet: sims, qGemeldet: qInfo,
    ms, msJeSim: sims ? ms / sims : null,
    wurzelN: spur.wurzel ? spur.wurzel.N : null,
    tiefe: spur.tiefe == null ? null : spur.tiefe,
    kandidaten: (spur.kandidaten || []).map(zuGtp),
    kinderStart: (spur.start || []).map(([idx, P]) => ({zug: zuGtp(idx), P})),
    kinder,
    gewaehltN: gewaehlt ? gewaehlt.N : null,
    gewaehltQ: gewaehlt ? gewaehlt.Q : null,
    anteil: spur.wurzel && spur.wurzel.N && gewaehlt ? gewaehlt.N / spur.wurzel.N : null
  };
}

function gtpStart(bin, stufe, komi) {
  const p = spawn(bin, ['--mode', 'gtp', '--level', String(stufe), '--chinese-rules', '--komi', String(komi)],
    {stdio: ['pipe', 'pipe', 'pipe']});
  let puffer = '';
  const warte = [];
  p.on('exit', (code, sig) => { for (const w of warte.splice(0)) w('? GNU Go beendet (' + code + ', ' + sig + ')'); });
  p.stdout.on('data', d => {
    puffer += d.toString();
    let k;
    while ((k = puffer.indexOf('\n\n')) >= 0) {
      const a = puffer.slice(0, k); puffer = puffer.slice(k + 2);
      const w = warte.shift(); if (w) w(a);
    }
  });
  const frage = befehl => new Promise((ok, fehler) => {
    const t = setTimeout(() => fehler(new Error('Zeitgrenze bei ' + befehl)), 60000);
    warte.push(a => {
      clearTimeout(t);
      if (String(a).startsWith('=')) ok(String(a).slice(1).trim());
      else fehler(new Error(befehl + ' → ' + a));
    });
    p.stdin.write(befehl + '\n');
  });
  return {frage, ende: () => { try { p.stdin.write('quit\n'); } catch (e) { /* schon weg */ } p.kill(); }};
}

function gnugoWert(antwort, farbe) {
  const m = /^([BW])\+([\d.]+)/.exec(antwort);
  if (!m) return null;
  const punkte = (m[1] === 'B' ? 1 : -1) * +m[2];
  return farbe === 1 ? punkte : -punkte;
}

async function gnugoStellung(bin, st, E) {
  const g = gtpStart(bin, 10, 7.5);
  try {
    await g.frage('boardsize 19');
    await g.frage('clear_board');
    for (let i = 0; i < st.zuegeBisher.length; i++) {
      const farbe = i % 2 === 0 ? 'B' : 'W';
      await g.frage('play ' + farbe + ' ' + String(st.zuegeBisher[i]).toUpperCase());
    }
    const seite = st.farbe === 1 ? 'black' : 'white';
    const topRoh = await g.frage('top_moves_' + seite);
    const teile = topRoh.split(/\s+/).filter(Boolean);
    const top = [];
    for (let i = 0; i + 1 < teile.length; i += 2)
      top.push({zug: teile[i].toUpperCase(), wert: +teile[i + 1]});
    const legal = new Set(E.getLegalMoves(st.board, st.farbe, st.hist, st.ko).map(m => zuGtp(m.idx)));
    const bester = top.find(t => legal.has(t.zug)) || null;
    const kandidaten = [];
    const liste = (globalThis.__MCTS && globalThis.__MCTS.kandidaten) ? null : null;
    return {top, besterLegal: bester, legal: [...legal], g, kandidaten, liste};
  } catch (e) {
    g.ende();
    throw e;
  }
}

async function bewerteKandidaten(bin, st, E, kandidatenIdx) {
  const g = gtpStart(bin, 10, 7.5);
  const zeilen = [];
  try {
    await g.frage('boardsize 19');
    await g.frage('clear_board');
    for (let i = 0; i < st.zuegeBisher.length; i++) {
      const farbe = i % 2 === 0 ? 'B' : 'W';
      await g.frage('play ' + farbe + ' ' + String(st.zuegeBisher[i]).toUpperCase());
    }
    const seite = st.farbe === 1 ? 'B' : 'W';
    for (const idx of kandidatenIdx) {
      const b = st.board.slice();
      b[idx] = st.farbe;
      const geschlagen = E.removeDeadGroups(b, 3 - st.farbe, idx);
      const caps = {1: st.caps[1], 2: st.caps[2]};
      caps[st.farbe] += geschlagen;
      const eigen = E.evaluateBoard(b, st.farbe, caps);
      await g.frage('play ' + seite + ' ' + zuGtp(idx));
      const schaetzung = await g.frage('estimate_score');
      await g.frage('undo');
      zeilen.push({
        idx, zug: zuGtp(idx),
        engine: eigen,
        gnugo: gnugoWert(schaetzung, st.farbe),
        gnugoRoh: schaetzung
      });
    }
    return zeilen;
  } finally { g.ende(); }
}

function raenge(werte) {
  const idx = werte.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(werte.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    const rang = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) r[idx[k][1]] = rang;
    i = j + 1;
  }
  return r;
}

function spearman(a, b) {
  if (a.length < 3 || a.length !== b.length) return null;
  if (a.some(v => !Number.isFinite(v)) || b.some(v => !Number.isFinite(v))) return null;
  const ra = raenge(a), rb = raenge(b), n = a.length;
  let num = 0, da = 0, db = 0;
  const ma = ra.reduce((s, v) => s + v, 0) / n, mb = rb.reduce((s, v) => s + v, 0) / n;
  for (let i = 0; i < n; i++) {
    const xa = ra[i] - ma, xb = rb[i] - mb;
    num += xa * xb; da += xa * xa; db += xb * xb;
  }
  if (!da || !db) return null;
  return num / Math.sqrt(da * db);
}

function maschine() {
  const cpu = (() => {
    try { return execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], {encoding: 'utf8'}).trim(); }
    catch (e) { return null; }
  })();
  return {
    cpu, arch: process.arch, node: process.version,
    ncpu: (() => { try { return +execFileSync('sysctl', ['-n', 'hw.ncpu'], {encoding: 'utf8'}).trim(); } catch (e) { return null; } })()
  };
}

async function lauf(opt) {
  const E = ladeKI(true);
  const defaults = {
    mctsRootChildren: E.PARAMS_DEFAULT.mctsRootChildren,
    mctsChildren: E.PARAMS_DEFAULT.mctsChildren,
    mctsRolloutDepth: E.PARAMS_DEFAULT.mctsRolloutDepth,
    mctsMaxDepth: E.PARAMS_DEFAULT.mctsMaxDepth,
    mctsPriorSharp: E.PARAMS_DEFAULT.mctsPriorSharp,
    netMaxBlend: E.PARAMS_DEFAULT.netMaxBlend,
    mctsFixedSims: E.PARAMS_DEFAULT.mctsFixedSims
  };
  const htmlHash = sha256(fs.readFileSync(HTML));
  const plaene = opt.stellung
    ? STELLUNGEN.filter(p => ('s' + p.seed + '-z' + p.halbzug) === opt.stellung)
    : (opt.kurz ? STELLUNGEN.slice(0, 1) : STELLUNGEN);
  if (!plaene.length) throw new Error('Stellung fehlt: ' + opt.stellung);
  const budgets = opt.kurz ? [12, 24] : BUDGETS;
  const seeds = opt.kurz ? [1] : SEEDS;
  const gnugo = opt.ohneGnugo ? null : gnugoPfad();
  if (!opt.ohneGnugo && !gnugo) throw new Error('GNU Go fehlt');
  fs.mkdirSync(opt.aus, {recursive: true});
  const rohPfad = path.join(opt.aus, 'suchen.jsonl');
  const start = new Date().toISOString();
  const manifest = {
    art: 'explorative MCTS-Diagnose, kein formaler Messlauf',
    start, maschine: maschine(), htmlSha256: htmlHash, defaults,
    budgets, seeds, gnugo: gnugo, gnugoStufe: gnugo ? 10 : null,
    hinweis: 'PARAMS nur zur Laufzeit. index.html unverändert. Keine GitHub Action.',
    extra: 'getAIMove mit gegnerPasste, wertung area, komi 7.5 und zugKontext aus der Archivzugfolge, wie passExtra() der Handyversion.',
    lastMove: 'Nach einem Pass bleibt lastMove der letzte gesetzte Stein, wie state.lastMove. Ein Pass setzt nur koPoint zurück.'
  };
  fs.writeFileSync(path.join(opt.aus, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  const stellungsdaten = [];
  const out = fs.createWriteStream(rohPfad);
  for (const plan of plaene) {
    const st = stellung(E, plan);
    process.stderr.write(st.id + ' ' + st.phase + ' ' + st.farbeName + '\n');
    let kandidatenBewertung = null, gnugoKopf = null;
    /* Eine kurze Suche nur, damit die Anker die Kandidatenliste dieser Stellung liefern. */
    const erste = suche(E, st, budgets[0], seeds[0]);
    if (gnugo) {
      const g = gtpStart(gnugo, 10, 7.5);
      try {
        await g.frage('boardsize 19');
        await g.frage('clear_board');
        for (let i = 0; i < st.zuegeBisher.length; i++) {
          const farbe = i % 2 === 0 ? 'B' : 'W';
          await g.frage('play ' + farbe + ' ' + String(st.zuegeBisher[i]).toUpperCase());
        }
        const seite = st.farbe === 1 ? 'black' : 'white';
        const teile = (await g.frage('top_moves_' + seite)).split(/\s+/).filter(Boolean);
        const top = [];
        for (let i = 0; i + 1 < teile.length; i += 2) top.push({zug: teile[i].toUpperCase(), wert: +teile[i + 1]});
        const legal = new Set(E.getLegalMoves(st.board, st.farbe, st.hist, st.ko).map(m => zuGtp(m.idx)));
        const bester = top.find(t => legal.has(t.zug)) || null;
        const kinder = new Set(erste.kinderStart.map(k => k.zug));
        const kand = new Set(erste.kandidaten);
        gnugoKopf = {
          top, besterLegal: bester,
          besterInKindern: bester ? kinder.has(bester.zug) : null,
          besterInKandidaten: bester ? kand.has(bester.zug) : null,
          kinder: erste.kinderStart.map(k => k.zug),
          kandidatenZahl: erste.kandidaten.length
        };
      } finally { g.ende(); }
      const idxe = erste.kinderStart.map(k => vonGtp(k.zug)).filter(i => i >= 0);
      kandidatenBewertung = await bewerteKandidaten(gnugo, st, E, idxe);
      gnugoKopf.spearmanEngineGnugo = spearman(
        kandidatenBewertung.map(z => z.engine),
        kandidatenBewertung.map(z => z.gnugo)
      );
      const bestEngine = kandidatenBewertung.slice().sort((a, b) => b.engine - a.engine)[0];
      const bestGnugo = kandidatenBewertung.filter(z => z.gnugo != null).sort((a, b) => b.gnugo - a.gnugo)[0];
      gnugoKopf.besterEngineUnterKindern = bestEngine ? bestEngine.zug : null;
      gnugoKopf.besterGnugoUnterKindern = bestGnugo ? bestGnugo.zug : null;
    }
    const zeileStellung = {
      art: 'stellung', id: st.id, phase: st.phase, farbe: st.farbeName,
      halbzug: st.halbzug, seedPartie: st.seedPartie, archivZug: st.archivZug,
      gnugo: gnugoKopf, kandidatenBewertung
    };
    stellungsdaten.push(zeileStellung);
    out.write(JSON.stringify(zeileStellung) + '\n');
    for (const budget of budgets) {
      for (const seed of seeds) {
        const s = (budget === budgets[0] && seed === seeds[0]) ? erste : suche(E, st, budget, seed);
        if (gnugoKopf && gnugoKopf.besterLegal) {
          s.besterGnugo = gnugoKopf.besterLegal.zug;
          s.besterGnugoInKindern = gnugoKopf.besterInKindern;
          const top = gnugoKopf.top.find(t => t.zug === s.zug);
          s.gnugoTopWert = top ? top.wert : null;
          s.gnugoTopRang = top ? gnugoKopf.top.findIndex(t => t.zug === s.zug) + 1 : null;
        }
        if (kandidatenBewertung) {
          const z = kandidatenBewertung.find(k => k.zug === s.zug);
          s.engineNachZug = z ? z.engine : null;
          s.gnugoNachZug = z ? z.gnugo : null;
        }
        out.write(JSON.stringify({art: 'suche', ...s}) + '\n');
        process.stderr.write('  ' + budget + ' seed ' + seed + ' ' + s.zug + ' ' + Math.round(s.ms) + ' ms\n');
      }
    }
  }
  await new Promise(ok => out.end(ok));
  manifest.ende = new Date().toISOString();
  manifest.stellungen = stellungsdaten.map(s => s.id);
  fs.writeFileSync(path.join(opt.aus, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

async function probe() {
  const E = ladeKI(true);
  const st = stellung(E, STELLUNGEN[2]);
  for (const budget of [200, 1000]) {
    const s = suche(E, st, budget, 1);
    console.log(JSON.stringify({budget, zug: s.zug, sims: s.simsGemeldet, ms: Math.round(s.ms), msJeSim: s.msJeSim, tiefe: s.tiefe, kinder: s.kinder.length}));
  }
  const bin = gnugoPfad();
  if (!bin) { console.log('GNU Go fehlt'); return; }
  const t0 = Date.now();
  const g = gtpStart(bin, 10, 7.5);
  try {
    await g.frage('boardsize 19');
    await g.frage('clear_board');
    for (let i = 0; i < st.zuegeBisher.length; i++)
      await g.frage('play ' + (i % 2 === 0 ? 'B' : 'W') + ' ' + String(st.zuegeBisher[i]).toUpperCase());
    const top = await g.frage('top_moves_black');
    console.log(JSON.stringify({gnugoMs: Date.now() - t0, top: top.slice(0, 80)}));
  } finally { g.ende(); }
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
}

module.exports = {
  BUDGETS, SEEDS, STELLUNGEN, ANKER, ladeKI, stellung, extraAus, suche, gnugoPfad,
  spearman, zuGtp, vonGtp, mitAnkern, sha256
};

if (require.main === module) {
  if (process.argv.includes('--probe')) probe().catch(e => { console.error(e); process.exit(1); });
  else {
    const aus = arg('--aus');
    if (!aus) { console.error('Aufruf: node auswertung/mcts-skalierung/lauf.js --aus ORDNER [--kurz] [--ohne-gnugo] [--stellung ID]'); process.exit(2); }
    lauf({aus, kurz: process.argv.includes('--kurz'), ohneGnugo: process.argv.includes('--ohne-gnugo'), stellung: arg('--stellung')})
      .catch(e => { console.error(e); process.exit(1); });
  }
}
