#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Ursache der Fehlaufgaben nach Q (docs/aufgabe-q-ursache-vorabfestlegung.md)

   F2: Die 622 Q-Aufgaben der Komi-Untersuchung werden auf ec417085 vom ersten Zug an mit ihrem Seed bis zur ursprünglichen
   Aufgabeentscheidung nachgespielt; die Partie endet dort mit der Aufgabe. Eine Werkzeug-Kopie der damaligen index.html führt für
   die Suchen der aufgebenden Farbe an jedem Knoten fünf Schattensummen W_0 bis W_4 (§5): G0 Kontrolle, G1 ohne Gefangenensaldo,
   G2 ohne deathTransfer, G3 Benson-Ausnahme, G4 ohne Rollout. Die Summen wandern mit der Baumübernahme mit, Q_g = W_g / N des
   gewählten Kinds schließt die übernommenen Besuche ein.
   F1: KataGo bewertet die Aufgabestellung mit Komi 7,5 und 0, jede Bewertung in einem frischen Prozess (§4).

   Aufruf:
     node auswertung/aufgabe-q-ursache/lauf.js vorbereiten --aus <dir> [--commit <sha>]
     node auswertung/aufgabe-q-ursache/lauf.js faelle --modus probe|haupt --teile <T> --teil <t> [--wdh]
     node auswertung/aufgabe-q-ursache/lauf.js partie --alt <dir> --seed <S> --aus <dir> [--wdh]
     node auswertung/aufgabe-q-ursache/lauf.js katago --seed <S> --aus <dir> --katago <AppRun> --modell <netz> [--wdh] [--frist <min>]
     node auswertung/aufgabe-q-ursache/lauf.js meta --alt <dir> --aus <dir> --modus <m> --teile <T> --teil <t> --katago <AppRun>
                                                    --katago-bild <AppImage> --modell <netz>
     node auswertung/aufgabe-q-ursache/lauf.js bericht --alt <dir> --roh <dir> --commit <40 Hex> --modus probe|haupt --teile <T> --aus <dir>
   Bericht: Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const {spawnSync} = require('child_process');
const AQ = require('../aufgabe-q/lauf.js');
const {STAND, SHA_INDEX, SHA_HARNESS, SPEC, BUDGET, KOMI, MAX_ZUEGE, ANKER_Q, clopperPearson, liesArchiv} = AQ;

const WURZEL = path.join(__dirname, '..', '..');
const LAUF3 = 'docs/daten/aufgabe-q/haupt-lauf3/ergebnis.json';
const SHA_LAUF3 = 'abeb5e1640ec79c8a49b835cc7636afb59e991cd9258b9359ab85770faf43e1a';
const COMMIT_LAUF3 = '29a472056bdee895280927c9f4e425fee02ee721';
const KATAGO_CFG = path.join(__dirname, 'katago.cfg');
const KATAGO_SHA = '05c3450274bb8008e57e3011a7c80eb6e370ea395d29ab49c400bda9473766b1';   /* katago v1.18.1 eigenavx2, wie zaehlung-katago.yml */
const NETZ_SHA = '9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d';     /* kata1-b18c384nbt-s9996604416-d4316597426 */
const N_FAELLE = 622, N_FEHL = 91, N_BER = 531, WIEDERHOLUNGEN = 20, PROBE = 20, PROBE_TEILE = 5, MAX_TEILE = 200;
const BESUCHE = 1000, RESIGN_Q = 0.95, TOL_G0 = 1e-12, ALPHA_F1 = 0.05, ALPHA_F2 = 0.05 / 4, AUSFALL = 0.05;
const GRENZEN_HAUPT = {gesamt: 31, fehl: 4, ber: 26};
const TERME = ['G0 Kontrolle', 'G1 ohne Gefangenensaldo', 'G2 ohne deathTransfer', 'G3 Benson-Ausnahme', 'G4 ohne Rollout'];
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const zuGtp = i => i < 0 ? 'pass' : SPALTEN[i % 19] + (19 - Math.floor(i / 19));

/* ── Werkzeug-Kopie: neun Anker, je genau einmal ─────────────────────────── */
const HILFE = `/* ── Messmittel docs/aufgabe-q-ursache-vorabfestlegung.md §5 (nur in der Werkzeug-Kopie) ──────────────────
   Schattensummen W_0..W_4 je Knoten für die Suchen der Farbe globalThis.__aqu.farbe. Kein Zufall, keine Änderung an Suche
   oder Zugwahl; geänderte Parameter gelten nur für die Dauer eines Aufrufs von evaluateBoard. */
function __aquWerte(board, color, cap) {
  const g0 = evaluateBoard(board, color, cap);
  const g1 = evaluateBoard(board, color, {1: 0, 2: 0});
  const dt = PARAMS.deathTransfer;
  let g2;
  PARAMS.deathTransfer = 0;
  try { g2 = evaluateBoard(board, color, cap); } finally { PARAMS.deathTransfer = dt; }
  const be = PARAMS.bensonAliveExempt;
  let g3;
  PARAMS.bensonAliveExempt = 1;
  try { g3 = evaluateBoard(board, color, cap); } finally { PARAMS.bensonAliveExempt = be; }
  return [g0, g1, g2, g3];
}
globalThis.__aquWerte = __aquWerte;
globalThis.__aquGespeicherterBaum = () => _mctsSavedRoot;   /* nur lesend, für den Test der Baumübernahme (§9) */
let __aquCur = null, __aquRolloutAn = false;
function __aquBlatt(board, color, cap) {
  __aquCur = [NaN, NaN, NaN, NaN, Math.tanh(evaluateBoard(board, color, cap) / PARAMS.mctsValueScale)];
  globalThis.__aqu.zaehler.rollout++;
}
function __aquRolloutEnde(board, color, cap) {
  const w = __aquWerte(board, color, cap);
  for (let g = 0; g < 4; g++) __aquCur[g] = Math.tanh(w[g] / PARAMS.mctsValueScale);
}
function __aquOhneRollout(board, color, cap) {
  const w = __aquWerte(board, color, cap), v = w.map(x => Math.tanh(x / PARAMS.mctsValueScale));
  __aquCur = [v[0], v[1], v[2], v[3], v[0]];
  globalThis.__aqu.zaehler.ohneRollout++;
}
function __aquZurueck(path) {
  for (const step of path) {
    const k = step.kid;
    if (!k.Ws) k.Ws = [0, 0, 0, 0, 0];
    for (let g = 0; g < 5; g++) k.Ws[g] += __aquCur[g];
  }
  __aquCur = null;
}
function __aquEnde(a, bm, vorher, sims) {
  const v = vorher.get(bm.idx) || {N: 0, Ws: [0, 0, 0, 0, 0]};
  const s = {idx: bm.idx, N: bm.N, W: bm.W, q: bm.N ? bm.W / bm.N : 0, Ws: (bm.Ws || [0, 0, 0, 0, 0]).slice(),
             nVorher: v.N, WsVorher: v.Ws, sims};
  a.letzte = s;
  if (a.alle) a.suchen.push(s);
}
function __aquAufgabe(mc, farbe, info, q) {
  const a = globalThis.__aqu;
  a.protokoll.push({stelle: 'Q', mc, farbe, info, q, schatten: a.farbe === farbe ? a.letzte : null});
}
`;
const STELLEN = [
  ['Hilfsfunktionen', 'function mctsPUCT(board, aiColor, captures, rootScored, koPoint) {\n',
   a => HILFE + a],
  ['Suchbeginn', '  if (!root.kids.length) return null;\n\n  let sims = 0;\n',
   () => '  if (!root.kids.length) return null;\n'
     + '  const __aq = (globalThis.__aqu && globalThis.__aqu.farbe === aiColor) ? globalThis.__aqu : null;\n'
     + '  const __aqVorher = __aq ? new Map(root.kids.map(k => [k.idx, {N: k.N, Ws: (k.Ws || [0, 0, 0, 0, 0]).slice()}])) : null;\n'
     + '\n  let sims = 0;\n'],
  ['Rollout-Aufruf', '        v = Math.tanh(rollout(_mctsScratch, color, null, cap, PARAMS.mctsRolloutDepth, aiColor, ko, hardDeadline) / scale);\n',
   a => '        if (__aq) { __aquBlatt(_mctsScratch, aiColor, cap); __aquRolloutAn = true; }\n' + a + '        __aquRolloutAn = false;\n'],
  ['Rollout-Ende', '  return evaluateBoard(_rolloutScratch, rootColor, simCap);\n',
   a => '  if (__aquRolloutAn) __aquRolloutEnde(_rolloutScratch, rootColor, simCap);\n' + a],
  ['Blatt ohne Rollout', '    if (v === null) v = Math.tanh(evaluateBoard(_mctsScratch, aiColor, cap) / scale);\n',
   a => '    if (__aq && v === null) __aquOhneRollout(_mctsScratch, aiColor, cap);\n' + a],
  ['Rückführung', '    for (const step of path) { step.kid.N++; step.kid.W += v; }\n',
   a => a + '    if (__aq) __aquZurueck(path);\n'],
  ['Suchende', '  for (const k of root.kids) if (k.N > bn) { bn = k.N; bm = k; }\n',
   a => a + '  if (__aq) __aquEnde(__aq, bm, __aqVorher, sims);\n'],
  ['Frische Wurzel', '    k.N = o.N; k.W = o.W; k.kids = o.kids;\n',
   (a, opt) => opt.ohneFrischUebernahme ? a : a + '    if (o.Ws) k.Ws = o.Ws.slice();\n'],
  ['Stelle Q', ANKER_Q,
   a => a.replace("            return {type:'resign'", "            const __aufgabe = {type:'resign'")
     + '            if (globalThis.__aqu) __aquAufgabe(mc, aiColor, __aufgabe.info, r.q);\n'
     + '            return __aufgabe;\n']
];
function zaehle(text, anker) { let n = 0, i = -1; while ((i = text.indexOf(anker, i + 1)) >= 0) n++; return n; }
/* Kopie mit Messmittel; wirft, wenn ein Anker nicht genau einmal vorkommt. opt.ohneFrischUebernahme nur für die Gegenprobe (§9). */
function kopie(html, opt = {}) {
  for (const [name, a] of STELLEN) {
    const n = zaehle(html, a);
    if (n !== 1) throw new Error(`${name}: Anker ${n}-mal statt genau einmal`);
  }
  let k = html;
  for (const [, a, f] of STELLEN) k = k.replace(a, () => f(a, opt));
  return k;
}
function gitShow(datei) {
  const r = spawnSync('git', ['show', `${STAND}:${datei}`], {cwd: WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) throw new Error(`git show ${STAND}:${datei} fehlgeschlagen: ${String(r.stderr).slice(0, 200)}`);
  return r.stdout;
}
function vorbereiten(aus, commit = null) {
  fs.mkdirSync(aus, {recursive: true});
  const html = gitShow('index.html'), harness = gitShow('ab-harness.js');
  const mess = Buffer.from(kopie(html.toString('utf8')), 'utf8');
  fs.writeFileSync(path.join(aus, 'index-original.html'), html);
  fs.writeFileSync(path.join(aus, 'index-messmittel.html'), mess);
  fs.writeFileSync(path.join(aus, 'ab-harness.js'), harness);
  const cfg = fs.readFileSync(KATAGO_CFG);
  const meta = {commit, stand: STAND, sha256: {index: sha256(html), messmittel: sha256(mess), harness: sha256(harness), katagoCfg: sha256(cfg)}};
  fs.writeFileSync(path.join(aus, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  return meta;
}

/* ── KataGo-Konfiguration nach §4 ───────────────────────────────────────── */
function liesCfg(text) {
  const m = {};
  for (const z of String(text).split('\n')) {
    const t = z.replace(/#.*$/, '').trim();
    if (!t) continue;
    const i = t.indexOf('=');
    if (i < 0) continue;
    m[t.slice(0, i).trim()] = t.slice(i + 1).trim();
  }
  return m;
}
function pruefeKatagoCfg(text) {
  const m = liesCfg(text), f = [];
  /* forDeterministicTesting: KataGo v1.18.1 liest searchRandSeed im Analysis-Modus nicht aus der Konfiguration (Nachtrag 1) */
  const soll = {forDeterministicTesting: 'true', numAnalysisThreads: '1', numSearchThreadsPerAnalysisThread: '1', numEigenThreadsPerModel: '1',
                nnRandomize: 'false', reportAnalysisWinratesAs: 'BLACK', maxVisits: String(BESUCHE)};
  for (const [k, v] of Object.entries(soll)) if (m[k] !== v) f.push(`${k} = ${m[k]} statt ${v}`);
  if (!m.nnRandSeed) f.push('nnRandSeed fehlt');
  return f;
}

/* ── Fälle, Einteilung und Teile ────────────────────────────────────────── */
function liesLauf3(wurzel = WURZEL) {
  const roh = fs.readFileSync(path.join(wurzel, LAUF3));
  return {sha: sha256(roh), daten: JSON.parse(roh.toString('utf8'))};
}
/* Fälle einer Probe oder eines Hauptlaufs, je Teil; wdh = die Fälle des Teils unter den ersten 20 nach Seed */
function faelleTeil(faelle, modus, teile, teil) {
  const liste = modus === 'probe' ? faelle.slice(0, PROBE) : faelle;
  return liste.filter((_, i) => i % teile === teil);
}
const wdhTeil = (faelle, modus, teile, teil) => {
  const erste = new Set(faelle.slice(0, WIEDERHOLUNGEN).map(f => f.seed));
  return faelleTeil(faelle, modus, teile, teil).filter(f => erste.has(f.seed));
};
function pruefeTeile(modus, teile) {
  if (modus === 'probe') return teile === PROBE_TEILE ? null : `Probe verlangt ${PROBE_TEILE} Teile, nicht ${teile}`;
  if (modus === 'haupt') return Number.isInteger(teile) && teile >= 1 && teile <= MAX_TEILE ? null : `Teilezahl ${teile} nicht in 1..${MAX_TEILE}`;
  return `Modus ${modus} unbekannt`;
}

/* ── Dateinamen: eine Stelle für Schreiben und Lesen (Review zu #544) ───── */
const ENDUNG = {ab: 'json', roh: 'jsonl', prot: 'json', log: 'txt', zeit: 'json', kg: 'json'};
function datei(dir, art, seed, wdh) {
  if (!ENDUNG[art]) throw new Error(`unbekannte Dateiart ${art}`);
  return path.join(dir, `${art}${wdh ? '-w' : ''}-${seed}.${ENDUNG[art]}`);
}

/* ── F2: eine Partie bis zur Aufgabe, mit Messmittel ────────────────────── */
function partie(alt, fall, aus, wdh, opt = {}) {
  fs.mkdirSync(aus, {recursive: true});
  const dat = art => datei(aus, art, fall.seed, wdh);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, ['--require', path.join(__dirname, 'vorlade.js'), path.join(alt, 'ab-harness.js'),
    '--html', path.join(alt, opt.html || 'index-messmittel.html'), '--games', '1', '--seed', String(fall.seed), '--budget', String(BUDGET),
    '--maxmoves', String(MAX_ZUEGE), '--A', SPEC, '--B', SPEC, '--json', dat('ab'), '--roh', dat('roh')],
    {env: {...process.env, AQU_FARBE: String(fall.farbe === 'S' ? 1 : 2), AQU_ALLE: '0', AQU_ZUFALL: '0', AQU_PROTOKOLL: dat('prot')},
     encoding: 'utf8', maxBuffer: 64 << 20});
  fs.writeFileSync(dat('log'), (r.stdout || '') + (r.stderr || ''));
  fs.writeFileSync(dat('zeit'), JSON.stringify({seed: fall.seed, partieMs: Date.now() - t0}) + '\n');
  return r.status;
}

/* ── F1: KataGo, eine Bewertung je frischem Prozess ─────────────────────── */
function katagoAnfrage(fall, komi) {
  return {id: `${fall.seed}-${komi}`, moves: fall.folge.slice(0, fall.zuege).map(e => [e.farbe === 'S' ? 'B' : 'W', zuGtp(e.idx)]),
          rules: 'chinese', komi, boardXSize: 19, boardYSize: 19, maxVisits: BESUCHE};
}
function katagoBewerten(katago, modell, cfg, anfrage, fristMs) {
  const t0 = Date.now();
  const r = spawnSync(katago, ['analysis', '-config', cfg, '-model', modell], {input: JSON.stringify(anfrage) + '\n', encoding: 'utf8',
    timeout: fristMs, maxBuffer: 64 << 20});
  const dauerMs = Date.now() - t0, stderrKopf = String(r.stderr || '').split('\n').filter(Boolean).slice(0, 12);
  if (r.error) return {fehler: r.error.code === 'ETIMEDOUT' ? `Frist ${Math.round(fristMs / 60000)} min überschritten` : String(r.error.message), dauerMs, stderrKopf};
  let antwort = null, fehler = null;
  for (const z of String(r.stdout || '').split('\n')) {
    if (!z.trim()) continue;
    let j; try { j = JSON.parse(z); } catch (e) { continue; }
    if (j.id !== anfrage.id) continue;
    if (j.error) fehler = 'KataGo: ' + String(j.error).slice(0, 200);
    else if (j.isDuringSearch !== true) antwort = j;
  }
  if (!antwort && !fehler) fehler = `keine Antwort (Exit ${r.status})`;
  if (fehler) return {fehler, dauerMs, stderrKopf};
  const ri = antwort.rootInfo || {}, mi = Array.isArray(antwort.moveInfos) && antwort.moveInfos[0] ? antwort.moveInfos[0] : {};
  return {antwort: {turnNumber: antwort.turnNumber, visits: ri.visits, winrate: ri.winrate, scoreLead: ri.scoreLead, currentPlayer: ri.currentPlayer,
                    ersterZug: mi.move === undefined ? null : mi.move}, dauerMs, stderrKopf};
}
function katago(fall, aus, wdh, opt) {
  fs.mkdirSync(aus, {recursive: true});
  const frist = (opt.fristMin || 20) * 60000, cfg = opt.cfg || KATAGO_CFG;
  const erg = {seed: fall.seed};
  for (const [name, komi] of [['mit', KOMI], ['ohne', 0]]) erg[name] = katagoBewerten(opt.katago, opt.modell, cfg, katagoAnfrage(fall, komi), frist);
  fs.writeFileSync(datei(aus, 'kg', fall.seed, wdh), JSON.stringify(erg) + '\n');
  return erg;
}
function umgebung(opt) {
  const cpu = (() => { try { const m = /model name\s*:\s*(.+)/.exec(fs.readFileSync('/proc/cpuinfo', 'utf8')); return m ? m[1].trim() : null; } catch (e) { if (process.platform !== 'darwin') return null; try { return require('child_process').execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], {encoding: 'utf8'}).trim() || null; } catch (e2) { return null; } } })();
  const ver = opt.katago ? spawnSync(opt.katago, ['version'], {encoding: 'utf8', timeout: 60000}) : null;
  const shaDatei = f => { try { return f ? sha256(fs.readFileSync(f)) : null; } catch (e) { return null; } };
  return {cpu, logischeCpus: os.cpus().length, imageOS: process.env.ImageOS || null, imageVersion: process.env.ImageVersion || null,
          katagoVersion: ver ? String(ver.stdout || '').trim().split('\n').slice(0, 4) : null,
          sha256: {katago: shaDatei(opt.katagoBild), netz: shaDatei(opt.modell), cfg: shaDatei(opt.cfg || KATAGO_CFG)}};
}

/* ── Statistik ──────────────────────────────────────────────────────────── */
const _lf = [0];
const lnFak = n => { for (let i = _lf.length; i <= n; i++) _lf[i] = _lf[i - 1] + Math.log(i); return _lf[n]; };
const lnC = (n, k) => lnFak(n) - lnFak(k) - lnFak(n - k);
/* exakter Test nach Fisher, zweiseitig (Summe der Tafeln mit Wahrscheinlichkeit höchstens der beobachteten); Tafel [[a, b], [c, d]] */
function fisher(a, b, c, d) {
  const n1 = a + b, n2 = c + d, m1 = a + c, n = n1 + n2;
  if (!(n1 > 0 && n2 > 0)) return 1;
  const lo = Math.max(0, m1 - n2), hi = Math.min(m1, n1), lp = x => lnC(n1, x) + lnC(n2, m1 - x) - lnC(n, m1), p0 = lp(a);
  let p = 0;
  for (let x = lo; x <= hi; x++) { const l = lp(x); if (l <= p0 + 1e-7) p += Math.exp(l); }
  return Math.min(1, p);
}
/* Vergleich zweier Anteile mit Ausfällen (§7 Nr. 4): Tafel ohne Ausfälle und jede zulässige Verteilung der fehlenden Fälle.
   Signifikant nur, wenn alle Tafeln unter alpha liegen und dieselbe Richtung zeigen. */
function vergleich(f, c, alpha) {
  const p = (x, n) => n ? x / n : NaN, richtung = (xf, nf, xc, nc) => Math.sign(p(xf, nf) - p(xc, nc));
  const basis = {p: fisher(f.x, f.n - f.x, c.x, c.n - c.x), richtung: richtung(f.x, f.n, c.x, c.n)};
  let groesster = {p: basis.p, kf: null, kc: null}, alle = basis.p < alpha && basis.richtung !== 0, kombinationen = 0;
  for (let kf = 0; kf <= f.m; kf++) for (let kc = 0; kc <= c.m; kc++) {
    if (!f.m && !c.m) break;
    kombinationen++;
    const xf = f.x + kf, nf = f.n + f.m, xc = c.x + kc, nc = c.n + c.m, pk = fisher(xf, nf - xf, xc, nc - xc);
    if (pk > groesster.p) groesster = {p: pk, kf, kc};
    if (!(pk < alpha) || richtung(xf, nf, xc, nc) !== basis.richtung) alle = false;
  }
  return {p: basis.p, richtung: basis.richtung, kombinationen, groesster, signifikant: alle, ausfaelle: f.m + c.m};
}
const median = a => quantil(a, 0.5);
function quantil(a, q) {
  const s = a.filter(Number.isFinite).sort((x, y) => x - y);
  if (!s.length) return null;
  const h = (s.length - 1) * q, i = Math.floor(h);
  return i + 1 < s.length ? s[i] + (h - i) * (s[i + 1] - s[i]) : s[i];
}
const quartile = a => ({q1: quantil(a, 0.25), median: quantil(a, 0.5), q3: quantil(a, 0.75), n: a.filter(Number.isFinite).length});

/* Lesarten (§4, §5) */
function lesartF1(ci) {
  if (!ci) return 'kein Nenner';
  if (ci.unten > 0.5) return 'Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht';
  if (ci.oben < 0.5) return 'Überwiegend sah KataGo den Aufgebenden an der Aufgabestellung hinten';
  return 'nicht eingegrenzt';
}
function lesartTerm(v) {
  if (!v.signifikant) return v.ausfaelle ? 'kein Unterschied nachgewiesen (Ausfälle)' : 'kein Unterschied nachgewiesen';
  return v.richtung > 0 ? 'Term wirkt bei Fehlaufgaben häufiger' : 'Term wirkt bei berechtigten Aufgaben häufiger';
}
function lesartVergleichF1(v) {
  if (!v.signifikant) return v.ausfaelle && v.p < ALPHA_F1 ? 'kein Unterschied nachgewiesen (Ausfälle)' : 'kein Unterschied nachgewiesen';
  return v.richtung > 0 ? 'KataGo sieht den Aufgebenden bei Fehlaufgaben häufiger vorn' : 'KataGo sieht den Aufgebenden bei berechtigten Aufgaben häufiger vorn';
}

/* ── Daten eines Laufs laden ────────────────────────────────────────────── */
function ladeFall(dir, seed, wdh) {
  const lies = art => { const f = datei(dir, art, seed, wdh); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; };
  const out = {seed};
  try {
    const j = lies('ab'), r = lies('roh'), p = lies('prot'), k = lies('kg'), z = lies('zeit');
    out.kg = k === null ? null : JSON.parse(k);
    out.zeit = z === null ? null : JSON.parse(z);
    if (j === null || r === null || p === null) { out.fehler = 'Datei fehlt (ab, roh oder prot)'; return out; }
    const jj = JSON.parse(j), rz = r.split('\n').filter(Boolean).map(x => JSON.parse(x));
    if (!jj.partien || jj.partien.length !== 1 || rz.length !== 1) { out.fehler = 'Aufbau unerwartet (eine Partie je Datei erwartet)'; return out; }
    Object.assign(out, {konfig: jj.konfig, json: jj.partien[0], roh: rz[0], prot: JSON.parse(p)});
  } catch (e) { out.fehler = 'unlesbar: ' + e.message; }
  return out;
}

/* ── Auswertung (rein) ──────────────────────────────────────────────────── */
/* Prüft eine KataGo-Bewertung; Rückgabe {wr, sl} aus Sicht des Aufgebenden oder {fehler} */
function kgWert(b, fall) {
  if (!b) return {fehler: 'keine Bewertung'};
  if (b.fehler) return {fehler: b.fehler};
  const a = b.antwort || {}, spieler = fall.farbe === 'S' ? 'B' : 'W';
  if (a.turnNumber !== fall.zuege) return {fehler: `turnNumber ${a.turnNumber} statt ${fall.zuege}`};
  if (a.currentPlayer !== spieler) return {fehler: `am Zug ${a.currentPlayer} statt ${spieler}`};
  /* Review zu #544: volle Prüfung jeder Bewertung, auch der Wiederholung; mindestens die festgelegten Besuche, ein bester Zug */
  if (!(Number.isFinite(a.visits) && a.visits >= BESUCHE)) return {fehler: `${a.visits} Besuche statt mindestens ${BESUCHE}`};
  if (typeof a.ersterZug !== 'string' || !a.ersterZug) return {fehler: 'kein bester Zug'};
  if (!(Number.isFinite(a.winrate) && a.winrate >= 0 && a.winrate <= 1) || !Number.isFinite(a.scoreLead))
    return {fehler: 'Antwortfelder unvollständig'};
  const s = fall.farbe === 'S' ? 1 : -1;
  return {wr: s > 0 ? a.winrate : 1 - a.winrate, sl: s * a.scoreLead, visits: a.visits};
}
/* Wiederholung (§7 Nr. 5): beide Bewertungen einzeln gültig (kgWert), dann die vier Felder identisch */
const kgGleich = (a, b, fall) => {
  if (kgWert(a, fall).fehler || kgWert(b, fall).fehler) return false;
  const f = x => JSON.stringify([x.antwort.visits, x.antwort.winrate, x.antwort.scoreLead, x.antwort.ersterZug]);
  return f(a) === f(b);
};

function auswerten(archiv, lauf3, laeufe, opt) {
  const modus = opt.modus || 'haupt', teile = opt.teile, gruende = [], regel = (n, t) => gruende.push(`Regel ${n}: ${t}`);
  const faelleAlle = archiv.faelle, faelle = modus === 'probe' ? faelleAlle.slice(0, PROBE) : faelleAlle;
  /* Regel 1: Eingaben */
  const tf = pruefeTeile(modus, teile);
  if (tf) regel(1, tf);
  if (!opt.ohneShaPruefung) {
    if (archiv.sha.archiv !== '7c84e890ef4b33c79a56c807e8657832b97ab052cdc904d3ccb1bd516d65f039') regel(1, 'Archiv der Komi-Untersuchung: SHA-256 weicht ab');
    if (lauf3.sha !== SHA_LAUF3) regel(1, `ergebnis.json von Lauf 3: SHA-256 ${lauf3.sha} statt ${SHA_LAUF3}`);
    if (!opt.meta || opt.meta.stand !== STAND || opt.meta.sha256.index !== SHA_INDEX) regel(1, 'index.html von ec417085 fehlt oder ihre SHA-256 weicht ab');
    if (!opt.meta || opt.meta.sha256.harness !== SHA_HARNESS) regel(1, 'ab-harness.js von ec417085 fehlt oder seine SHA-256 weicht ab');
  }
  const cfgFehler = pruefeKatagoCfg(opt.cfgText || '');
  if (cfgFehler.length) regel(1, 'KataGo-Konfiguration weicht von §4 ab: ' + cfgFehler.join('; '));
  if (!opt.meta || !opt.cfgText || opt.meta.sha256.katagoCfg !== sha256(Buffer.from(opt.cfgText, 'utf8'))) regel(1, 'KataGo-Konfiguration des Berichts weicht von der vorbereiteten ab');
  const d3 = lauf3.daten || {};
  if (!(d3.gueltig === true && d3.commit === COMMIT_LAUF3 && d3.modus === 'haupt' && Array.isArray(d3.ergebnisse))) regel(1, 'ergebnis.json von Lauf 3 nicht gültig, nicht der Hauptlauf oder anderer Commit');
  const e3 = new Map((d3.ergebnisse || []).map(e => [e.seed, e]));
  const nFehl = (d3.ergebnisse || []).filter(e => e.gewinntMit === true).length, nBer = (d3.ergebnisse || []).filter(e => e.gewinntMit === false).length;
  if (faelleAlle.length !== N_FAELLE || nFehl !== N_FEHL || nBer !== N_BER || e3.size !== N_FAELLE)
    regel(1, `${faelleAlle.length} Fälle, ${nFehl} Fehlaufgaben, ${nBer} berechtigte statt ${N_FAELLE}/${N_FEHL}/${N_BER}`);
  for (const f of faelleAlle) if (!e3.has(f.seed)) { regel(1, `Seed ${f.seed} fehlt in Lauf 3`); }
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) regel(1, 'Commit des Werkzeugs keine volle SHA');
  const teileSoll = tf ? [] : Array.from({length: teile}, (_, t) => String(t)), umgebungen = {};
  for (const t of teileSoll) {
    const m = (opt.teileMeta || {})[t];
    if (!m) { regel(1, `Kennung des Teils ${t} fehlt`); continue; }
    if (m.commit !== opt.commit) regel(1, `Teil ${t} trägt Werkzeug-Commit ${m.commit}, verlangt ${opt.commit}`);
    if (m.modus !== modus || m.teile !== teile || m.teil !== +t) regel(1, `Teil ${t}: Modus oder Teilung weicht ab (${m.modus}, ${m.teile}, ${m.teil})`);
    if (!opt.meta || m.stand !== STAND || JSON.stringify(m.sha256) !== JSON.stringify(opt.meta.sha256)) regel(1, `Teil ${t}: andere Dateien von ec417085, andere Kopie oder andere KataGo-Konfiguration als im Bericht`);
    const u = m.umgebung || {};
    if (!opt.ohneShaPruefung && (!u.sha256 || u.sha256.katago !== KATAGO_SHA || u.sha256.netz !== NETZ_SHA || !opt.meta || u.sha256.cfg !== opt.meta.sha256.katagoCfg))
      regel(1, `Teil ${t}: KataGo, Netz oder Konfiguration nicht die festgelegten`);
    umgebungen[t] = {cpu: u.cpu || null, imageOS: u.imageOS || null, imageVersion: u.imageVersion || null, katagoVersion: u.katagoVersion || null};
  }
  for (const t of Object.keys(opt.teileMeta || {})) if (!teileSoll.includes(t)) regel(1, `unerwartete Kennung eines Teils ${t}`);
  const pruefeKonfig = (l, f, wer, nr) => {
    const k = l.konfig || {};
    if (k.seed !== f.seed || k.A !== SPEC || k.B !== SPEC || k.komi !== KOMI || k.modus !== 'standard' || k.budgetMs !== BUDGET || k.abgeschlossen !== true)
      regel(nr, `${wer}: Konfiguration weicht ab (${JSON.stringify({seed: k.seed, A: k.A, B: k.B, komi: k.komi, modus: k.modus, budgetMs: k.budgetMs, abgeschlossen: k.abgeschlossen})})`);
    if (k.commit !== opt.commit) regel(nr, `${wer}: Partie trägt Commit ${k.commit}, verlangt ${opt.commit}`);
  };
  /* Reproduktion einer Partie (Regel 2) und Schattensummen; Rückgabe der Schatten oder null */
  const reproduktion = (l, f, wer, nr) => {
    if (!l || l.fehler) { regel(nr, `${wer}: ${l ? l.fehler : 'Teil fehlt'}`); return null; }
    pruefeKonfig(l, f, wer, nr);
    /* Das Harness schreibt die Aufgabe als eigenes letztes Ereignis (Zug zuege + 1, Farbe des Aufgebenden, idx −1, ohne Suche;
       Review zu #544). Geprüft wird es getrennt vom Vergleich der Zugfolge. */
    const roh = l.roh.ereignisse || [], ev = roh.slice(0, -1).map(e => ({farbe: e.farbe, idx: e.idx})), letztes = roh[roh.length - 1];
    if (!letztes || letztes.zug !== f.zuege + 1 || letztes.farbe !== f.farbe || letztes.idx !== -1 || letztes.sims !== null)
      regel(nr, `${wer}: letztes Ereignis ist nicht die Aufgabe bei Zug ${f.zuege + 1} (${JSON.stringify(letztes && {zug: letztes.zug, farbe: letztes.farbe, idx: letztes.idx, sims: letztes.sims})})`);
    if (ev.length !== f.zuege) regel(nr, `${wer}: ${ev.length} Züge vor der Aufgabe statt ${f.zuege}`);
    if (l.roh.zuege !== f.zuege) regel(nr, `${wer}: Harness meldet ${l.roh.zuege} Züge statt ${f.zuege}`);
    for (let i = 0; i < Math.min(ev.length, f.zuege); i++)
      if (ev[i].farbe !== f.folge[i].farbe || ev[i].idx !== f.folge[i].idx) { regel(nr, `${wer}: Zugfolge weicht bei Zug ${i + 1} vom Archiv ab`); break; }
    if (l.roh.aufgabe !== f.farbe) regel(nr, `${wer}: Aufgabe ${l.roh.aufgabe} statt ${f.farbe}`);
    const pr = (l.prot && l.prot.protokoll) || [], p0 = pr[0], q3 = (e3.get(f.seed) || {}).q;
    if (pr.length !== 1) { regel(nr, `${wer}: ${pr.length} Protokolleinträge statt genau einem`); if (!p0) return null; }
    if (p0.stelle !== 'Q' || p0.mc !== f.zuege || p0.farbe !== (f.farbe === 'S' ? 1 : 2) || p0.info !== f.grund)
      regel(nr, `${wer}: Aufgabe ${JSON.stringify({stelle: p0.stelle, mc: p0.mc, farbe: p0.farbe, info: p0.info})} passt nicht zum Archiv (Zug ${f.zuege}, ${f.farbe}, „${f.grund}“)`);
    if (p0.q !== q3) regel(nr, `${wer}: Q ${p0.q} statt ${q3} aus Lauf 3`);
    const s = p0.schatten;
    if (!s || !Array.isArray(s.Ws) || s.Ws.length !== 5 || !Number.isInteger(s.N) || s.N < 1) { regel(nr, `${wer}: Schattensummen fehlen`); return null; }
    if (s.q !== p0.q) regel(nr, `${wer}: Q des Messmittels ${s.q} ist nicht das protokollierte ${p0.q}`);
    if (!s.Ws.every(Number.isFinite) || !Array.isArray(s.WsVorher) || s.WsVorher.length !== 5 || !s.WsVorher.every(Number.isFinite))
      { regel(nr, `${wer}: Schattensummen fehlen oder sind nicht endlich`); return null; }
    /* Übernommene Besuche (Review zu #544): ganzzahlig, höchstens N; ohne übernommene Besuche sind die übernommenen Summen 0 */
    if (!Number.isInteger(s.nVorher) || s.nVorher < 0 || s.nVorher > s.N) { regel(nr, `${wer}: ${s.nVorher} übernommene Besuche bei ${s.N} Besuchen`); return null; }
    if (s.nVorher === 0 && s.WsVorher.some(w => w !== 0)) { regel(nr, `${wer}: übernommene Schattensummen ohne übernommene Besuche`); return null; }
    return {q: p0.q, N: s.N, nVorher: s.nVorher, Q: s.Ws.map(w => w / s.N), Ws: s.Ws, WsVorher: s.WsVorher};
  };
  const ergebnisse = [];
  for (const f of faelle) {
    const l = laeufe[f.seed], wer = `Seed ${f.seed}`, e = {seed: f.seed, farbe: f.farbe, gruppe: (e3.get(f.seed) || {}).gewinntMit === true ? 'fehl' : 'ber'};
    const s = reproduktion(l, f, wer, 2);
    if (s) {
      /* Regel 3: Kontrolle G0 */
      if (!(Math.abs(s.Q[0] - s.q) <= TOL_G0)) regel(3, `${wer}: Q_0 ${s.Q[0]} weicht von Q ${s.q} um ${Math.abs(s.Q[0] - s.q)} ab`);
      Object.assign(e, {q: s.q, N: s.N, nVorher: s.nVorher, Q: s.Q, anteilAlt: s.nVorher / s.N});
      e.hebt = s.Q.slice(1).map(x => x > -RESIGN_Q);
      e.dQ = s.Q.slice(1).map(x => x - s.q);
      if (s.nVorher > 0) { const qa = s.WsVorher.map(w => w / s.nVorher); e.dQalt = qa.slice(1).map(x => x - qa[0]); }
      if (s.N > s.nVorher) { const nn = s.N - s.nVorher, qn = s.Ws.map((w, g) => (w - s.WsVorher[g]) / nn); e.dQneu = qn.slice(1).map(x => x - qn[0]); }
    }
    /* F1 */
    const kg = l && l.kg, mit = kgWert(kg && kg.mit, f), ohne = kgWert(kg && kg.ohne, f);
    if (kg && kg.seed !== f.seed) { regel(1, `${wer}: KataGo-Bewertung trägt Seed ${kg.seed}`); }
    if (mit.fehler || ohne.fehler) e.ausfall = [mit.fehler && 'Komi 7,5: ' + mit.fehler, ohne.fehler && 'Komi 0: ' + ohne.fehler].filter(Boolean);
    else e.kg = {mit, ohne, vorn: mit.wr > 0.5, vornSl: mit.sl > 0, vorn0: ohne.wr > 0.5};
    e.zeit = {partieMs: l && l.zeit ? l.zeit.partieMs : null, katagoMs: kg ? [kg.mit, kg.ohne].map(b => b && b.dauerMs).filter(Number.isFinite) : []};
    ergebnisse.push(e);
  }
  /* Regel 4: Ausfälle je Gruppe */
  const ausf = g => ergebnisse.filter(e => e.ausfall && (g === 'gesamt' || e.gruppe === g)).length;
  const nG = g => faelle.filter(f => g === 'gesamt' || ((e3.get(f.seed) || {}).gewinntMit === true ? 'fehl' : 'ber') === g).length;
  const grenzen = modus === 'haupt' ? GRENZEN_HAUPT : Object.fromEntries(['gesamt', 'fehl', 'ber'].map(g => [g, Math.floor(AUSFALL * nG(g))]));
  for (const g of ['gesamt', 'fehl', 'ber']) if (ausf(g) > grenzen[g]) regel(4, `${ausf(g)} KataGo-Ausfälle (${g}), höchstens ${grenzen[g]}`);
  /* Regel 5: Wiederholung im selben Teil */
  const wdh = [];
  for (const f of faelleAlle.slice(0, WIEDERHOLUNGEN)) {
    if (modus === 'probe' && !faelle.includes(f)) continue;
    const a = laeufe[f.seed], b = (opt.wiederholungen || {})[f.seed], wer = `Wiederholung Seed ${f.seed}`;
    if (!b) { regel(5, `${wer} fehlt`); continue; }
    const n0 = gruende.length, sb = reproduktion(b, f, wer, 5), sa = a && !a.fehler ? (() => { const p = a.prot && a.prot.protokoll && a.prot.protokoll[0]; return p && p.schatten; })() : null;
    const pa = a && a.prot && a.prot.protokoll && a.prot.protokoll[0], pb = b.prot && b.prot.protokoll && b.prot.protokoll[0];
    const f2 = !!sb && !!sa && !!pa && !!pb && JSON.stringify([pa.q, sa.Ws, sa.N, sa.nVorher, sa.WsVorher]) === JSON.stringify([pb.q, pb.schatten.Ws, pb.schatten.N, pb.schatten.nVorher, pb.schatten.WsVorher]);
    const k1 = kgGleich(a && a.kg && a.kg.mit, b.kg && b.kg.mit, f), k0 = kgGleich(a && a.kg && a.kg.ohne, b.kg && b.kg.ohne, f);
    if (!f2) regel(5, `${wer}: F2 weicht ab oder fehlt`);
    if (!k1 || !k0) regel(5, `${wer}: KataGo weicht ab oder eine Bewertung fehlt (Komi 7,5 ${k1 ? 'gleich' : 'nicht gleich'}, Komi 0 ${k0 ? 'gleich' : 'nicht gleich'})`);
    if (b.kg && b.kg.seed !== f.seed) regel(5, `${wer}: KataGo-Bewertung trägt Seed ${b.kg.seed}`);
    wdh.push({seed: f.seed, gleich: f2 && k1 && k0 && gruende.length === n0});
  }
  /* F1: Hauptwert, Nebenwert, Lesart, Vergleich */
  const grp = g => ergebnisse.filter(e => e.gruppe === g), mitKg = a => a.filter(e => e.kg);
  const anteil = (a, feld) => { const m = mitKg(a); return clopperPearson(m.filter(e => e.kg[feld]).length, m.length); };
  const f1 = {};
  for (const g of ['fehl', 'ber']) {
    const a = grp(g), m = mitKg(a), x = m.filter(e => e.kg.vorn).length, fehlt = a.length - m.length;
    f1[g] = {haupt: anteil(a, 'vorn'), neben: anteil(a, 'vornSl'), komi0: anteil(a, 'vorn0'), ausfaelle: fehlt,
             alleVorn: clopperPearson(x + fehlt, a.length), alleHinten: clopperPearson(x, a.length)};
  }
  const l0 = lesartF1(f1.fehl.haupt), lv = lesartF1(f1.fehl.alleVorn), lh = lesartF1(f1.fehl.alleHinten);
  f1.lesart = (l0 === lv && l0 === lh) ? l0 : 'nicht eingegrenzt (Ausfälle)';
  f1.lesartJeAnnahme = {ohneAusfaelle: l0, alleVorn: lv, alleHinten: lh};
  const zaehl = (a, feld) => ({x: mitKg(a).filter(e => e.kg[feld]).length, n: mitKg(a).length, m: a.length - mitKg(a).length});
  f1.vergleich = vergleich(zaehl(grp('fehl'), 'vorn'), zaehl(grp('ber'), 'vorn'), ALPHA_F1);
  f1.vergleichLesart = lesartVergleichF1(f1.vergleich);
  f1.beschreibend = {
    scoreLead: Object.fromEntries(['fehl', 'ber'].flatMap(g => ['S', 'W', 'alle'].map(c => [`${g}-${c}`, quartile(mitKg(grp(g)).filter(e => c === 'alle' || e.farbe === c).map(e => e.kg.mit.sl))]))),
    /* je Gruppe und Farbe (docs/bughunt-20261219.md A-2: die Summe beider Gruppen war als Fehlaufgaben gelesen worden) */
    vornMitHintenOhne: Object.fromEntries(['fehl', 'ber'].map(g => [g, Object.fromEntries(['S', 'W'].map(c =>
      [c, mitKg(grp(g)).filter(e => e.farbe === c && e.kg.vorn && e.kg.ohne.wr < 0.5).length]))])),   /* hinten heißt < 0,5; genau 0,5 ist weder vorn noch hinten */
    berechtigtVorn: mitKg(grp('ber')).filter(e => e.kg.vorn).map(e => e.seed)
  };
  /* F2: je Term Anteil Q' > −0,95, Fisher mit Bonferroni */
  const mitQ = a => a.filter(e => e.Q);
  const f2 = {terme: []};
  for (let t = 1; t <= 4; t++) {
    const z = a => ({x: mitQ(a).filter(e => e.hebt[t - 1]).length, n: mitQ(a).length, m: 0});
    const zf = z(grp('fehl')), zc = z(grp('ber')), v = vergleich(zf, zc, ALPHA_F2);
    f2.terme.push({term: TERME[t], fehl: clopperPearson(zf.x, zf.n), ber: clopperPearson(zc.x, zc.n), vergleich: v, lesart: lesartTerm(v),
      dQ: {fehl: quartile(mitQ(grp('fehl')).map(e => e.dQ[t - 1])), ber: quartile(mitQ(grp('ber')).map(e => e.dQ[t - 1]))},
      dQalt: {fehl: median(mitQ(grp('fehl')).filter(e => e.dQalt).map(e => e.dQalt[t - 1])), ber: median(mitQ(grp('ber')).filter(e => e.dQalt).map(e => e.dQalt[t - 1]))},
      dQneu: {fehl: median(mitQ(grp('fehl')).filter(e => e.dQneu).map(e => e.dQneu[t - 1])), ber: median(mitQ(grp('ber')).filter(e => e.dQneu).map(e => e.dQneu[t - 1]))},
      jeFarbe: Object.fromEntries(['S', 'W'].map(c => [c, {fehl: mitQ(grp('fehl')).filter(e => e.farbe === c && e.hebt[t - 1]).length + '/' + mitQ(grp('fehl')).filter(e => e.farbe === c).length,
                                                            ber: mitQ(grp('ber')).filter(e => e.farbe === c && e.hebt[t - 1]).length + '/' + mitQ(grp('ber')).filter(e => e.farbe === c).length}])),
      nachF1: {vorn: median(mitQ(ergebnisse).filter(e => e.kg && e.kg.vorn).map(e => e.dQ[t - 1])), rest: median(mitQ(ergebnisse).filter(e => !(e.kg && e.kg.vorn)).map(e => e.dQ[t - 1]))}});
  }
  const kombi = a => mitQ(a).reduce((m, e) => { const k = e.hebt.map((h, i) => h ? 'G' + (i + 1) : '').filter(Boolean).join('+') || 'keiner'; m[k] = (m[k] || 0) + 1; return m; }, {});
  f2.kombinationen = {fehl: kombi(grp('fehl')), ber: kombi(grp('ber'))};
  f2.anteilAlt = {fehl: quartile(mitQ(grp('fehl')).map(e => e.anteilAlt)), ber: quartile(mitQ(grp('ber')).map(e => e.anteilAlt))};
  /* Zeiten und Hochrechnung (Annahme) */
  const pm = ergebnisse.map(e => e.zeit.partieMs).filter(Number.isFinite), km = ergebnisse.flatMap(e => e.zeit.katagoMs);
  const mittel = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  const zeit = {partieMs: mittel(pm), katagoMs: mittel(km), partien: pm.length, bewertungen: km.length};
  if (zeit.partieMs !== null && zeit.katagoMs !== null) {
    const fallMs = zeit.partieMs + 2 * zeit.katagoMs, gesamtMs = (N_FAELLE + WIEDERHOLUNGEN) * fallMs;
    zeit.hauptRunnerStunden = gesamtMs / 3.6e6;
    Object.assign(zeit, teileFuer(faelleAlle, fallMs, 3.6e6));
  }
  return {modus, teile, gueltig: gruende.length === 0, gruende: [...new Set(gruende)], commit: opt.commit, stand: STAND, meta: opt.meta,
          sha: {archiv: archiv.sha.archiv, lauf3: lauf3.sha}, faelle: faelle.length, grenzen,
          ausfaelle: ergebnisse.filter(e => e.ausfall).map(e => ({seed: e.seed, gruppe: e.gruppe, gruende: e.ausfall})),
          f1, f2, wiederholung: wdh, umgebungen, zeit, ergebnisse};
}

/* Kleinste Teilezahl für den Hauptlauf, bei der kein Teil länger als grenzeMs braucht (Annahme: jede Einheit, Fall oder Wiederholung,
   dauert fallMs). Ganze Fälle je Teil und die Wiederholungen der ersten 20 zählen mit; die gleichmäßige Verteilung der Gesamtzeit
   (Math.ceil(gesamt / grenze)) unterschätzt das (Nachtrag 4). */
function teileFuer(faelle, fallMs, grenzeMs) {
  if (!(fallMs > 0)) return {teileFuer60Min: null, einheitenMax: null};
  for (let T = 1; T <= MAX_TEILE; T++) {
    const n = new Array(T).fill(0);
    faelle.forEach((_, i) => { n[i % T] += i < WIEDERHOLUNGEN ? 2 : 1; });
    const mx = Math.max(...n);
    if (mx * fallMs <= grenzeMs) return {teileFuer60Min: T, einheitenMax: mx};
  }
  return {teileFuer60Min: null, einheitenMax: null};
}

/* ── Bericht ────────────────────────────────────────────────────────────── */
const pz = x => Number.isFinite(x) ? (100 * x).toFixed(1).replace('.', ',') + ' %' : '–';
const ci = c => c ? `${c.k}/${c.n} = ${pz(c.anteil)} [${pz(c.unten)}; ${pz(c.oben)}]` : '–';
const zahl = (x, s = 3) => x === null || x === undefined || !Number.isFinite(x) ? '–' : String(Number.isInteger(x) ? x : +x.toFixed(s)).replace('.', ',');
const pw = p => Number.isFinite(p) ? (p < 0.0001 ? p.toExponential(2) : p.toFixed(4)).replace('.', ',') : '–';
const qt = q => q && q.n ? `${zahl(q.median)} [${zahl(q.q1)}; ${zahl(q.q3)}] (n ${q.n})` : '–';
function bericht(a) {
  const L = ['# Ursache der Fehlaufgaben nach Q: Bericht', '',
    `Vorabfestlegung: docs/aufgabe-q-ursache-vorabfestlegung.md. Modus: ${a.modus}, ${a.teile} Teile. Werkzeug-Commit \`${a.commit}\`, Messstand \`${a.stand}\`.`, ''];
  if (!a.gueltig) {
    L.push('## KEIN URTEIL', '', 'Der Lauf ist ungültig (§7):', '');
    for (const g of a.gruende.slice(0, 60)) L.push('- ' + g);
    if (a.gruende.length > 60) L.push(`- … und ${a.gruende.length - 60} weitere`);
    L.push('', 'Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.', '');
  } else if (a.modus === 'probe') L.push('## Probe gültig', '', `${a.faelle} Fälle reproduziert, G0 exakt, Wiederholungen gleich; kein Urteil über die Hauptwerte.`, '');
  else L.push('## Urteil', '', `- **F1 (Fehlaufgaben):** ${a.f1.lesart}.`, `- **F1 (Vergleich):** ${a.f1.vergleichLesart}.`,
    ...a.f2.terme.map(t => `- **F2 ${t.term}:** ${t.lesart}.`), '');
  L.push('## F1: KataGo an der Aufgabestellung (Komi 7,5, Gewinnwahrscheinlichkeit > 0,5)', '',
    '| | Fehlaufgaben | berechtigte |', '|---|---|---|',
    `| Hauptwert: vorn | ${ci(a.f1.fehl.haupt)} | ${ci(a.f1.ber.haupt)} |`,
    `| Nebenwert: scoreLead > 0 | ${ci(a.f1.fehl.neben)} | ${ci(a.f1.ber.neben)} |`,
    `| beschreibend: vorn mit Komi 0 | ${ci(a.f1.fehl.komi0)} | ${ci(a.f1.ber.komi0)} |`,
    `| Ausfälle (Grenze) | ${a.f1.fehl.ausfaelle} (${a.grenzen.fehl}) | ${a.f1.ber.ausfaelle} (${a.grenzen.ber}) |`,
    `| alle fehlenden vorn | ${ci(a.f1.fehl.alleVorn)} | ${ci(a.f1.ber.alleVorn)} |`,
    `| alle fehlenden hinten | ${ci(a.f1.fehl.alleHinten)} | ${ci(a.f1.ber.alleHinten)} |`, '',
    `Lesart je Annahme: ohne Ausfälle „${a.f1.lesartJeAnnahme.ohneAusfaelle}“, alle vorn „${a.f1.lesartJeAnnahme.alleVorn}“, alle hinten „${a.f1.lesartJeAnnahme.alleHinten}“.`,
    `Fisher (α 0,05): p ${pw(a.f1.vergleich.p)}` + (a.f1.vergleich.kombinationen ? `; ${a.f1.vergleich.kombinationen} Verteilungen der Ausfälle, größter p ${pw(a.f1.vergleich.groesster.p)} (Fehlaufgaben vorn ${a.f1.vergleich.groesster.kf}, berechtigte vorn ${a.f1.vergleich.groesster.kc})` : '') + '.', '',
    'scoreLead aus Sicht des Aufgebenden, Median [Quartile]:', '', '| | Schwarz | Weiß | alle |', '|---|---|---|---|');
  for (const [g, n] of [['fehl', 'Fehlaufgaben'], ['ber', 'berechtigte']]) L.push(`| ${n} | ${['S', 'W', 'alle'].map(c => qt(a.f1.beschreibend.scoreLead[`${g}-${c}`])).join(' | ')} |`);
  /* Auch archivierte ergebnis.json (vor #553: {S, W} über beide Gruppen) bleiben lesbar */
  const vmh = a.f1.beschreibend.vornMitHintenOhne || {};
  const vmhText = vmh.fehl && vmh.ber
    ? `Fehlaufgaben Schwarz ${vmh.fehl.S}, Weiß ${vmh.fehl.W}; berechtigte Aufgaben Schwarz ${vmh.ber.S}, Weiß ${vmh.ber.W}`
    : `beide Gruppen zusammen Schwarz ${vmh.S}, Weiß ${vmh.W} (älteres Format)`;
  L.push('', `Mit Komi 7,5 vorn, mit Komi 0 hinten: ${vmhText}. `
    + `Berechtigte Aufgaben, die KataGo vorn sieht: ${a.f1.beschreibend.berechtigtVorn.length}.`, '');
  if (a.ausfaelle.length) L.push('Ausfälle: ' + a.ausfaelle.map(e => `${e.seed} (${e.gruppe}): ${e.gruende.join('; ')}`).join(' · '), '');
  L.push('## F2: Gegenrechnung auf denselben Suchpfaden (Q′ > −0,95)', '', '| Term | Fehlaufgaben | berechtigte | p (α 0,0125) | ΔQ Fehl. Median [Q] | ΔQ ber. Median [Q] | ΔQ alt/neu Fehl. | ΔQ alt/neu ber. |', '|---|---|---|---|---|---|---|---|');
  for (const t of a.f2.terme) L.push(`| ${t.term} | ${ci(t.fehl)} | ${ci(t.ber)} | ${pw(t.vergleich.p)} | ${qt(t.dQ.fehl)} | ${qt(t.dQ.ber)} | ${zahl(t.dQalt.fehl)} / ${zahl(t.dQneu.fehl)} | ${zahl(t.dQalt.ber)} / ${zahl(t.dQneu.ber)} |`);
  L.push('', 'Je Farbe (hebt/n): ' + a.f2.terme.map(t => `${t.term.split(' ')[0]} S ${t.jeFarbe.S.fehl}·${t.jeFarbe.S.ber}, W ${t.jeFarbe.W.fehl}·${t.jeFarbe.W.ber}`).join('; ') + ' (Fehlaufgaben·berechtigte).',
    'ΔQ nach F1 (Median, KataGo vorn / Rest): ' + a.f2.terme.map(t => `${t.term.split(' ')[0]} ${zahl(t.nachF1.vorn)} / ${zahl(t.nachF1.rest)}`).join('; ') + '.',
    `Kombinationen: Fehlaufgaben ${JSON.stringify(a.f2.kombinationen.fehl)}; berechtigte ${JSON.stringify(a.f2.kombinationen.ber)}.`,
    `Anteil übernommener Besuche am gewählten Kind: Fehlaufgaben ${qt(a.f2.anteilAlt.fehl)}, berechtigte ${qt(a.f2.anteilAlt.ber)}.`, '');
  L.push('## Gültigkeit und Umgebung', '', `Wiederholung: ${a.wiederholung.filter(w => w.gleich).length} von ${a.wiederholung.length} gleich.`);
  const um = Object.entries(a.umgebungen), cpus = [...new Set(um.map(([, u]) => u.cpu))], bilder = [...new Set(um.map(([, u]) => `${u.imageOS} ${u.imageVersion}`))];
  L.push(`CPU-Modelle: ${cpus.join(' · ') || '–'}. Runner-Abbilder: ${bilder.join(' · ') || '–'}.` + (cpus.length > 1 || bilder.length > 1 ? ' Die Teile liefen nicht alle auf derselben Umgebung (berichtet, kein Ungültigkeitsgrund).' : ''));
  if (a.zeit.partieMs !== null) L.push(`Zeit: Nachspielen im Mittel ${zahl(a.zeit.partieMs / 1000, 1)} s je Partie (${a.zeit.partien}), KataGo ${zahl(a.zeit.katagoMs / 1000, 1)} s je Bewertung (${a.zeit.bewertungen}).`
    + (a.zeit.hauptRunnerStunden !== undefined ? ` Hochrechnung für den Hauptlauf (Annahme): ${zahl(a.zeit.hauptRunnerStunden, 1)} Runner-Stunden, mindestens ${a.zeit.teileFuer60Min} Teile für höchstens 60 Minuten je Teil (bis zu ${a.zeit.einheitenMax} Einheiten aus Fällen und Wiederholungen je Teil).` : ''));
  return L.join('\n') + '\n';
}

module.exports = {STELLEN, HILFE, kopie, datei, partie, katago, zaehle, vorbereiten, liesCfg, pruefeKatagoCfg, liesLauf3, faelleTeil, wdhTeil, pruefeTeile, katagoAnfrage, katagoBewerten,
                  kgWert, fisher, vergleich, teileFuer, quantil, lesartF1, lesartTerm, auswerten, bericht, ladeFall, zuGtp,
                  STAND, SHA_LAUF3, COMMIT_LAUF3, KATAGO_SHA, NETZ_SHA, KATAGO_CFG, N_FAELLE, N_FEHL, N_BER, WIEDERHOLUNGEN, PROBE, PROBE_TEILE, BESUCHE, GRENZEN_HAUPT, TOL_G0};

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2), o = {};
  for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) { const k = rest[i].slice(2); o[k] = (rest[i + 1] && !rest[i + 1].startsWith('--')) ? rest[++i] : true; } }
  const fehler = t => { console.error(t); process.exit(2); };
  const fallZu = seed => { const f = liesArchiv().faelle.find(x => x.seed === seed); if (!f) fehler(`Seed ${seed} ist kein Fall`); return f; };
  const teilung = () => { const modus = o.modus, teile = +o.teile, tf = pruefeTeile(modus, teile); if (tf) fehler(tf); return {modus, teile}; };
  if (cmd === 'vorbereiten') { if (!o.aus) fehler('--aus fehlt'); console.log(JSON.stringify(vorbereiten(o.aus, typeof o.commit === 'string' ? o.commit : null))); process.exit(0); }
  if (cmd === 'faelle') {
    const {modus, teile} = teilung(), teil = +o.teil;
    if (!(Number.isInteger(teil) && teil >= 0 && teil < teile)) fehler('--teil außerhalb der Teilung');
    const f = liesArchiv().faelle;
    console.log((o.wdh ? wdhTeil(f, modus, teile, teil) : faelleTeil(f, modus, teile, teil)).map(x => x.seed).join(' '));
    process.exit(0);
  }
  if (cmd === 'partie') { if (!o.alt || !o.seed || !o.aus) fehler('--alt, --seed, --aus'); process.exit(partie(o.alt, fallZu(+o.seed), o.aus, !!o.wdh) === 0 ? 0 : 1); }
  if (cmd === 'katago') {
    if (!o.seed || !o.aus || !o.katago || !o.modell) fehler('--seed, --aus, --katago, --modell');
    const e = katago(fallZu(+o.seed), o.aus, !!o.wdh, {katago: o.katago, modell: o.modell, fristMin: o.frist ? +o.frist : 20});
    process.exit(e.mit.fehler || e.ohne.fehler ? 1 : 0);
  }
  if (cmd === 'meta') {
    if (!o.alt || !o.aus) fehler('--alt, --aus');
    const {modus, teile} = teilung(), teil = +o.teil, m = JSON.parse(fs.readFileSync(path.join(o.alt, 'meta.json'), 'utf8'));
    fs.mkdirSync(o.aus, {recursive: true});
    fs.writeFileSync(path.join(o.aus, `meta-${teil}.json`), JSON.stringify({...m, modus, teile, teil,
      umgebung: umgebung({katago: o.katago, katagoBild: o['katago-bild'], modell: o.modell})}, null, 1) + '\n');
    process.exit(0);
  }
  if (cmd === 'bericht') {
    if (!o.alt || !o.roh || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) fehler('--alt, --roh, --aus, --commit <40 Hex>');
    const modus = o.modus === 'probe' ? 'probe' : 'haupt', teile = +o.teile, archiv = liesArchiv(), lauf3 = liesLauf3();
    const faelle = modus === 'probe' ? archiv.faelle.slice(0, PROBE) : archiv.faelle;
    const laeufe = Object.fromEntries(faelle.map(f => [f.seed, ladeFall(o.roh, f.seed, false)]));
    const wiederholungen = {};
    for (const f of archiv.faelle.slice(0, WIEDERHOLUNGEN)) {
      const w = ladeFall(o.roh, f.seed, true);
      if (!(w.fehler === 'Datei fehlt (ab, roh oder prot)' && w.kg === null)) wiederholungen[f.seed] = w;
    }
    let meta = null; try { meta = JSON.parse(fs.readFileSync(path.join(o.alt, 'meta.json'), 'utf8')); } catch (e) { /* Regel 1 */ }
    const teileMeta = {};
    for (const f of fs.existsSync(o.roh) ? fs.readdirSync(o.roh) : []) {
      const m = /^meta-(.+)\.json$/.exec(f);
      if (m) try { teileMeta[m[1]] = JSON.parse(fs.readFileSync(path.join(o.roh, f), 'utf8')); } catch (e) { teileMeta[m[1]] = {}; }
    }
    const a = auswerten(archiv, lauf3, laeufe, {modus, teile, commit: o.commit, meta, teileMeta, wiederholungen, cfgText: fs.readFileSync(KATAGO_CFG, 'utf8')});
    fs.mkdirSync(o.aus, {recursive: true});
    const md = bericht(a);
    fs.writeFileSync(path.join(o.aus, 'bericht.md'), md);
    fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(a, null, 1) + '\n');
    process.stdout.write(md);
    process.exit(a.gueltig ? 0 : 1);
  }
  fehler('Befehl: vorbereiten | faelle | partie | katago | meta | bericht');
}
