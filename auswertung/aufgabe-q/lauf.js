#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Aufgabe nach Q: Hätte der Aufgebende noch gewonnen? (docs/aufgabe-q-vorabfestlegung.md)

   Alle 622 Q-Aufgaben der Komi-Untersuchung (docs/daten/komi-aufgabe/lauf1/partien.jsonl.gz) werden auf dem Messstand ec417085 vom
   ersten Zug an mit ihrem Seed reproduziert. Eine Werkzeug-Kopie der damaligen index.html bekommt zwei Haken (Stelle Q, Stelle S):
   Mit gesetztem Haken wird jede Aufgabe protokolliert und statt `resign` der Zug zurückgegeben, den die Engine ohne Aufgabe gäbe.
   Suchbaum und Zufallsstrom bleiben dabei erhalten. Beide Farben spielen ohne Aufgabe weiter, bis zwei Pässe oder 600 Züge.
   GNU Go Stufe 1 bewertet die Endstellung (final_score, Komi 7,5 und 0), die Zählung des Harness ist die Gegenprobe.

   Aufruf:
     node auswertung/aufgabe-q/lauf.js vorbereiten --aus <dir>                       alte Dateien per git show, Kopie mit Haken
     node auswertung/aufgabe-q/lauf.js seeds (--teil <0..24> | --probe | --wiederholung)
     node auswertung/aufgabe-q/lauf.js partie --alt <dir> --seed <S> --aus <dir> [--wdh]
     node auswertung/aufgabe-q/lauf.js schiedsrichter --alt <dir> --seed <S> --aus <dir> --gnugo <pfad> [--wdh]
     node auswertung/aufgabe-q/lauf.js bericht --alt <dir> --roh <dir> --commit <40 Hex> --aus <dir> [--modus probe|haupt]
   Bericht: Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const {spawnSync} = require('child_process');

const WURZEL = path.join(__dirname, '..', '..');
const STAND = 'ec417085a1f5f9ed5911099210384cfacdb950e5';
const SHA_INDEX = '05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede';   /* kopf.htmlSha256 der Komi-Untersuchung */
const ARCHIV = 'docs/daten/komi-aufgabe/lauf1/partien.jsonl.gz', ARCHIV_ERGEBNIS = 'docs/daten/komi-aufgabe/lauf1/ergebnis.json';
const SHA_HARNESS = 'c07f74f6f633eb5254db9bcd5a011087117a7e61028a1f52c072e04482c88b96';   /* ab-harness.js von ec417085 */
const SHA_ARCHIV = '7c84e890ef4b33c79a56c807e8657832b97ab052cdc904d3ccb1bd516d65f039';
const SHA_ARCHIV_ERGEBNIS = '88b8c73b56bd8a132f40471c03a8dbf8f09da812c7aa9c40a6c3873a074386b8';
const N_FAELLE = 622, N_S = 234, N_W = 388, TEILE = 25, WIEDERHOLUNGEN = 20, PROBE = 20;
const MAX_ZUEGE = 600, KOMI = 7.5, SPEC = 'mctsFixedSims=120', BUDGET = 250, SCHWELLE = 0.05;
const CAPTURE_WEIGHT = 20;   /* captureWeight auf ec417085 (Standardwert), für die beschreibende Größe in §5 */
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const N = 361, SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const zuGtp = i => i < 0 ? 'pass' : SPALTEN[i % 19] + (19 - Math.floor(i / 19));

/* ── Eingriff: zwei Stellen, je genau ein Anker ─────────────────────────── */
const ANKER_Q = "            return {type:'resign', requestId:reqId,\n"
  + "              info:`Q ${r.q.toFixed(2)} über ${_hopelessStreak} Züge in Folge · Fläche `\n"
  + "                 + `${g.eigen}:${g.fremd}`\n"
  + "                 + (tote === 1 ? ' ohne 1 beweisbar toten Stein'\n"
  + "                    : tote ? ` ohne ${tote} beweisbar tote Steine` : '')\n"
  + "                 + ` (roh ${estimateArea(board, aiColor)}:${estimateArea(board, opp)})`};\n";
const ANKER_S = "        return {type:'resign', requestId:reqId,\n"
  + "          info:`alle Züge todgeboren, ${_allDeadStreak}× in Folge, Rückstand`};\n";
const ERSATZ_Q = ANKER_Q.replace("            return {type:'resign'", "            const __aufgabe = {type:'resign'")
  + "            /* Messmittel docs/aufgabe-q-vorabfestlegung.md §4: protokollieren, dann den berechneten MCTS-Zug spielen */\n"
  + "            if (!globalThis.__aufgabeUnterdruecken) return __aufgabe;\n"
  + "            globalThis.__aufgabeProtokoll.push({stelle: 'Q', mc, farbe: aiColor, info: __aufgabe.info, q: r.q, serie: _hopelessStreak});\n";
const ERSATZ_S = "        {\n"
  + ANKER_S.replace("        return {type:'resign'", "          const __aufgabe = {type:'resign'").replace("          info:`alle", "            info:`alle")
  + "          /* Messmittel docs/aufgabe-q-vorabfestlegung.md §4: protokollieren, dann den Pass dieses Zweigs geben */\n"
  + "          if (!globalThis.__aufgabeUnterdruecken) return __aufgabe;\n"
  + "          globalThis.__aufgabeProtokoll.push({stelle: 'S', mc, farbe: aiColor, info: __aufgabe.info, serie: _allDeadStreak});\n"
  + "        }\n";
function zaehle(text, anker) { let n = 0, i = -1; while ((i = text.indexOf(anker, i + 1)) >= 0) n++; return n; }
/* Kopie mit beiden Haken; wirft, wenn ein Anker nicht genau einmal vorkommt */
function kopie(html) {
  for (const [name, a] of [['Stelle Q', ANKER_Q], ['Stelle S', ANKER_S]]) {
    const n = zaehle(html, a);
    if (n !== 1) throw new Error(`${name}: Anker ${n}-mal statt genau einmal`);
  }
  return html.replace(ANKER_Q, () => ERSATZ_Q).replace(ANKER_S, () => ERSATZ_S);
}
function gitShow(datei) {
  const r = spawnSync('git', ['show', `${STAND}:${datei}`], {cwd: WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) throw new Error(`git show ${STAND}:${datei} fehlgeschlagen: ${String(r.stderr).slice(0, 200)}`);
  return r.stdout;
}
function vorbereiten(aus, commit = null) {
  fs.mkdirSync(aus, {recursive: true});
  const html = gitShow('index.html'), harness = gitShow('ab-harness.js'), haken = Buffer.from(kopie(html.toString('utf8')), 'utf8');
  fs.writeFileSync(path.join(aus, 'index-original.html'), html);
  fs.writeFileSync(path.join(aus, 'index-haken.html'), haken);
  fs.writeFileSync(path.join(aus, 'ab-harness.js'), harness);
  const meta = {commit, stand: STAND, sha256: {index: sha256(html), haken: sha256(haken), harness: sha256(harness)}};
  fs.writeFileSync(path.join(aus, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  return meta;
}

/* ── Fälle aus dem Archiv ───────────────────────────────────────────────── */
function liesArchiv(wurzel = WURZEL) {
  const roh = fs.readFileSync(path.join(wurzel, ARCHIV)), erg = fs.readFileSync(path.join(wurzel, ARCHIV_ERGEBNIS));
  const partien = zlib.gunzipSync(roh).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
  const faelle = partien.filter(p => typeof p.grund === 'string' && p.grund.startsWith('Q ')).sort((a, b) => a.seed - b.seed)
    .map(p => ({seed: p.seed, zuege: p.zuege, farbe: p.aufgabe, grund: p.grund, hash: p.hash, gefangene: p.gefangene,
                folge: p.zugfolge === '' ? [] : p.zugfolge.split(',').map(t => ({farbe: t[0], idx: +t.slice(1)}))}));
  return {faelle, sha: {archiv: sha256(roh), ergebnis: sha256(erg)}, ergebnis: JSON.parse(erg.toString('utf8'))};
}
const seedsTeil = (faelle, t) => faelle.filter((_, i) => i % TEILE === t).map(f => f.seed);

/* ── Eine Partie mit Haken ──────────────────────────────────────────────── */
function partie(alt, seed, aus, wdh) {
  fs.mkdirSync(aus, {recursive: true});
  const v = wdh ? '-w' : '';
  const dat = n => path.join(aus, `${n}${v}-${seed}`);
  const r = spawnSync(process.execPath, ['--require', path.join(__dirname, 'vorlade.js'), path.join(alt, 'ab-harness.js'),
    '--html', path.join(alt, 'index-haken.html'), '--games', '1', '--seed', String(seed), '--budget', String(BUDGET),
    '--maxmoves', String(MAX_ZUEGE), '--A', SPEC, '--B', SPEC, '--json', dat('ab') + '.json', '--roh', dat('roh') + '.jsonl'],
    {env: {...process.env, AUFGABE_HAKEN: '1', AUFGABE_PROTOKOLL: dat('prot') + '.json'}, encoding: 'utf8', maxBuffer: 64 << 20});
  fs.writeFileSync(dat('log') + '.txt', (r.stdout || '') + (r.stderr || ''));
  return r.status;
}

/* ── Nachspielen mit der alten Engine (Legalität, Hash, Gefangene, Brett) ── */
let _E = null;
function engine(alt) {
  if (_E) return _E;
  const {ladeKI} = require(path.join(WURZEL, 'tests', 'rahmen.js'));
  _E = ladeKI({htmlPfad: path.join(alt, 'index-original.html'), mitNetz: false});
  return _E;
}
function spiele(E, folge) {
  const board = new Uint8Array(N), hist = new E.Stellungsgeschichte(), caps = {S: 0, W: 0};
  hist.add(E.computeZobrist(board), board);
  let ko = null;
  for (let k = 0; k < folge.length; k++) {
    const {farbe, idx} = folge[k], color = farbe === 'S' ? 1 : 2;
    if (color !== 1 + k % 2) return {fehler: `Zug ${k + 1}: Farbe ${farbe} passt nicht zur Reihenfolge`};
    if (idx < 0) { ko = null; continue; }
    if (!E.getLegalMoves(board, color, hist, ko).some(m => m.idx === idx)) return {fehler: `Zug ${k + 1}: ${zuGtp(idx)} ist nicht legal`};
    board[idx] = color;
    const n = E.removeDeadGroups(board, 3 - color, idx);
    caps[farbe] += n;
    ko = E.koNachZug(board, idx, n);
    hist.add(E.computeZobrist(board), board);
  }
  return {board, caps};
}
const brettHash = b => sha256(Buffer.from(b.buffer, b.byteOffset, N));
const brettText = b => Array.from(b, c => '.XO'[c]).join('');

/* ── Schiedsrichter: GNU Go Stufe 1, final_score mit Komi 7,5 und 0 ────── */
/* grenzeMs: beendet eine hängende Sitzung nach dieser Zeit, die offenen Befehle enden dann als Fehler; ohne Angabe keine Grenze */
async function gnuSitzung(gnugo, folge, komi, erwartet, grenzeMs = null) {
  const Z = require('../endspiel/passregel-zaehldiagnose.js'), F = require('../endspiel/passregel-fortsetzung.js');
  const prog = Z.gtpRoh(gnugo, F.gnugoArgumente(1)), fehler = [];
  const q = async b => { const a = await prog.frage(b); if (!a.ok) fehler.push(`„${b}“: ${String(a.roh).slice(0, 100)}`); return a; };
  let stand = null, brettOk = false;
  const wecker = grenzeMs ? setTimeout(() => prog.ende(), grenzeMs) : null;
  try {
    for (const b of ['boardsize 19', 'clear_board', 'komi ' + komi]) { await q(b); if (fehler.length) break; }
    for (const e of folge) { if (fehler.length) break; await q(`play ${e.farbe === 'S' ? 'black' : 'white'} ${zuGtp(e.idx)}`); }
    if (!fehler.length) {
      const [s, w] = [await q('list_stones black'), await q('list_stones white')];
      const ist = Array(N).fill('.');
      for (const p of Z.punkte(s.roh)) ist[p] = 'X';
      for (const p of Z.punkte(w.roh)) ist[p] = ist[p] === 'X' ? '#' : 'O';
      brettOk = ist.join('') === erwartet;
      const sc = await q('final_score'), t = String(sc.roh).trim(), m = /^=\s*([BW])\+(\d+(\.\d+)?)/.exec(t);
      if (m) stand = (m[1] === 'B' ? 1 : -1) * +m[2]; else if (/^=\s*0\b/.test(t)) stand = 0; else if (!fehler.length) fehler.push('final_score unlesbar: ' + t.slice(0, 80));
    }
  } catch (e) { fehler.push(String(e.message || e)); } finally { clearTimeout(wecker); prog.ende(); }
  return {stand, brettOk, fehler};
}
async function schiedsrichter(alt, seed, aus, gnugo, wdh) {
  const v = wdh ? '-w' : '', ziel = path.join(aus, `gnu${v}-${seed}.json`);
  let erg;
  try {
    const rz = JSON.parse(fs.readFileSync(path.join(aus, `roh${v}-${seed}.jsonl`), 'utf8').split('\n').filter(Boolean)[0]);
    const folge = rz.ereignisse.map(e => ({farbe: e.farbe, idx: e.idx}));
    const sp = spiele(engine(alt), folge);
    /* Zuordnung (Review vor Lauf 3): Seed und Hash der Endstellung, die GNU Go bewertet, stehen im Urteil */
    if (sp.fehler) erg = {seed, fehler: [sp.fehler]};
    else {
      const text = brettText(sp.board), mit = await gnuSitzung(gnugo, folge, KOMI, text), ohne = await gnuSitzung(gnugo, folge, 0, text);
      erg = {seed, hash: brettHash(sp.board), mit: mit.stand, ohne: ohne.stand, brettOk: mit.brettOk && ohne.brettOk, fehler: [...mit.fehler, ...ohne.fehler]};
    }
  } catch (e) { erg = {seed, fehler: [String(e.message || e)]}; }
  fs.writeFileSync(ziel, JSON.stringify(erg) + '\n');
  return erg;
}

/* ── Statistik ──────────────────────────────────────────────────────────── */
function binomCdf(k, n, p) { let s = 0, lc = 0; for (let i = 0; i <= k; i++) { if (i > 0) lc += Math.log((n - i + 1) / i); s += Math.exp(lc + i * Math.log(p) + (n - i) * Math.log(1 - p)); } return s; }
function clopperPearson(k, n, alpha = 0.05) {
  if (!(n > 0)) return null;
  const such = f => { let lo = 0, hi = 1; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (f(m)) hi = m; else lo = m; } return (lo + hi) / 2; };
  const unten = k === 0 ? 0 : such(p => 1 - binomCdf(k - 1, n, p) > alpha / 2);
  const oben = k === n ? 1 : such(p => binomCdf(k, n, p) < alpha / 2);
  return {k, n, anteil: k / n, unten, oben};
}
function lesart(ci) {
  if (!ci) return 'kein Nenner';
  if (ci.oben < SCHWELLE) return 'Fehlaufgaben sind selten (unter 5 %)';
  if (ci.unten >= SCHWELLE) return 'Fehlaufgaben sind nicht selten';
  return 'Anteil nicht eingegrenzt';
}
function raenge(a) { const o = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]), r = Array(a.length); let i = 0; while (i < o.length) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; }
function spearman(x, y) {
  if (x.length < 3) return null;
  const rx = raenge(x), ry = raenge(y), mx = rx.reduce((s, v) => s + v, 0) / rx.length, my = ry.reduce((s, v) => s + v, 0) / ry.length;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < rx.length; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - my) ** 2; }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const standAus = t => { const m = /^B\s+(-?[\d.]+)\s*:\s*W\s+(-?[\d.]+)$/.exec(String(t || '').trim()); return m ? +m[1] - +m[2] : null; };

/* ── Daten eines Laufs laden ────────────────────────────────────────────── */
function ladeLauf(dir, seed, wdh) {
  const v = wdh ? '-w' : '', lies = (n, json = true) => { const f = path.join(dir, `${n}${v}-${seed}.${json ? 'json' : 'jsonl'}`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; };
  const out = {seed};
  try {
    const j = lies('ab'), r = lies('roh', false), p = lies('prot'), g = lies('gnu');
    if (j === null || r === null || p === null) return {seed, fehler: 'Datei fehlt (ab, roh oder prot)'};
    const jj = JSON.parse(j), rz = r.split('\n').filter(Boolean).map(z => JSON.parse(z));
    if (!jj.partien || jj.partien.length !== 1 || rz.length !== 1) return {seed, fehler: 'Aufbau unerwartet (eine Partie je Datei erwartet)'};
    Object.assign(out, {konfig: jj.konfig, json: jj.partien[0], roh: rz[0], prot: JSON.parse(p), gnu: g === null ? null : JSON.parse(g)});
  } catch (e) { return {seed, fehler: 'unlesbar: ' + e.message}; }
  return out;
}

/* ── Auswertung (rein; E ist die alte Engine) ───────────────────────────── */
function auswerten(E, archiv, laeufe, opt) {
  const modus = opt.modus || 'haupt', gruende = [], regel = (n, t) => gruende.push(`Regel ${n}: ${t}`);
  const faelleAlle = archiv.faelle, faelle = modus === 'probe' ? faelleAlle.slice(0, PROBE) : faelleAlle;
  /* Regel 1: Eingaben */
  if (!opt.ohneShaPruefung) {
    if (archiv.sha.archiv !== SHA_ARCHIV) regel(1, `Archiv SHA-256 ${archiv.sha.archiv} statt ${SHA_ARCHIV}`);
    if (archiv.sha.ergebnis !== SHA_ARCHIV_ERGEBNIS) regel(1, 'ergebnis.json der Komi-Untersuchung: SHA-256 weicht ab');
    if (!opt.meta || opt.meta.stand !== STAND || opt.meta.sha256.index !== SHA_INDEX) regel(1, 'index.html von ec417085 fehlt oder ihre SHA-256 weicht ab');
    if (!opt.meta || opt.meta.sha256.harness !== SHA_HARNESS) regel(1, 'ab-harness.js von ec417085 fehlt oder seine SHA-256 weicht ab');
  }
  /* Kennung je Spieljob (meta-<teil>.json): Werkzeug-Commit dieses Berichts und dieselben Dateien wie die Kopie des Berichts (Review zu #539) */
  const teileSoll = modus === 'probe' ? ['probe'] : [...Array.from({length: TEILE}, (_, t) => String(t)), 'wdh'];
  for (const t of teileSoll) {
    const m = (opt.teileMeta || {})[t];
    if (!m) { regel(1, `Kennung des Teils ${t} fehlt`); continue; }
    if (m.commit !== opt.commit) regel(1, `Teil ${t} trägt Werkzeug-Commit ${m.commit}, verlangt ${opt.commit}`);
    if (!opt.meta || m.stand !== STAND || JSON.stringify(m.sha256) !== JSON.stringify(opt.meta.sha256)) regel(1, `Teil ${t}: andere Dateien von ec417085 oder andere Kopie als im Bericht`);
  }
  for (const t of Object.keys(opt.teileMeta || {})) if (!teileSoll.includes(t)) regel(1, `unerwartete Kennung eines Teils ${t}`);
  if (!(archiv.ergebnis && archiv.ergebnis.gueltig === true && archiv.ergebnis.kopf && archiv.ergebnis.kopf.commit === STAND)) regel(1, 'ergebnis.json der Komi-Untersuchung nicht gültig oder anderer Stand');
  const nS = faelleAlle.filter(f => f.farbe === 'S').length;
  if (faelleAlle.length !== (opt.nFaelle || N_FAELLE) || (!opt.nFaelle && (nS !== N_S || faelleAlle.length - nS !== N_W))) regel(1, `${faelleAlle.length} Q-Aufgaben (Schwarz ${nS}) statt ${N_FAELLE} (234/388)`);
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) regel(1, 'Commit des Werkzeugs keine volle SHA');
  /* Konfiguration einer Partie (Haupt oder Wiederholung): Seed, Arme, Komi, Modus, Budget, abgeschlossen und Commit; das alte
     Harness schreibt GITHUB_SHA in konfig.commit (zweites und drittes Review zu #539) */
  const pruefeKonfig = (l, f, wer, nr) => {
    const k = l.konfig || {};
    if (k.seed !== f.seed || k.A !== SPEC || k.B !== SPEC || k.komi !== KOMI || k.modus !== 'standard' || k.budgetMs !== BUDGET || k.abgeschlossen !== true)
      regel(nr, `${wer}: Konfiguration weicht ab (${JSON.stringify({seed: k.seed, A: k.A, B: k.B, komi: k.komi, modus: k.modus, budgetMs: k.budgetMs, abgeschlossen: k.abgeschlossen})})`);
    if (k.commit !== opt.commit) regel(nr, `${wer}: Partie trägt Commit ${k.commit}, verlangt ${opt.commit}`);
  };
  const ergebnisse = [];
  for (const f of faelle) {
    const l = laeufe[f.seed], wer = `Seed ${f.seed}`;
    if (!l) { regel(1, `${wer}: Teil fehlt`); continue; }
    if (l.fehler) { regel(1, `${wer}: ${l.fehler}`); continue; }
    pruefeKonfig(l, f, wer, 1);
    /* Regel 2: Reproduktion bis zur Aufgabestellung */
    const ev = (l.roh.ereignisse || []).map(e => ({farbe: e.farbe, idx: e.idx}));
    let abw = -1;
    for (let i = 0; i < f.zuege; i++) if (!ev[i] || ev[i].farbe !== f.folge[i].farbe || ev[i].idx !== f.folge[i].idx) { abw = i; break; }
    if (abw >= 0) regel(2, `${wer}: Zugfolge weicht bei Zug ${abw + 1} vom Archiv ab`);
    const p0 = l.prot[0];
    if (!p0) regel(2, `${wer}: kein Protokolleintrag (die ursprüngliche Aufgabe wurde nicht erreicht)`);
    else if (p0.stelle !== 'Q' || p0.mc !== f.zuege || p0.farbe !== (f.farbe === 'S' ? 1 : 2) || p0.info !== f.grund)
      regel(2, `${wer}: erster Protokolleintrag ${JSON.stringify({stelle: p0.stelle, mc: p0.mc, farbe: p0.farbe, info: p0.info})} passt nicht zur Aufgabe des Archivs (Zug ${f.zuege}, ${f.farbe}, „${f.grund}“)`);
    if (l.roh.aufgabe) regel(2, `${wer}: Aufgabe trotz Haken (${l.roh.aufgabe})`);
    if (ev.length <= f.zuege || ev[f.zuege].farbe !== f.farbe) regel(2, `${wer}: kein Zug des Aufgebenden an der Aufgabestellung`);
    const sp = spiele(E, f.folge);
    if (sp.fehler) regel(2, `${wer}: Archiv nicht nachspielbar: ${sp.fehler}`);
    else {
      if (brettHash(sp.board) !== f.hash) regel(2, `${wer}: Brett-Hash an der Aufgabestellung weicht vom Archiv ab`);
      if (sp.caps.S !== f.gefangene.S || sp.caps.W !== f.gefangene.W) regel(2, `${wer}: Gefangene an der Aufgabestellung weichen ab`);
    }
    /* Urteil */
    const s = f.farbe === 'S' ? 1 : -1, e = {seed: f.seed, farbe: f.farbe, aufgabezug: f.zuege, zuege: l.roh.zuege, q: p0 ? p0.q : null,
      weitereUnterdrueckt: Math.max(0, l.prot.length - 1)};
    const ohne = [];
    /* Ende (§6): zwei Pässe hintereinander ist regulär, auch bei genau 600 Zügen; ohne zwei Pässe am Zuglimit kein Urteil;
       ohne zwei Pässe vor dem Zuglimit ist die Partie abgeschnitten (Review zu #539) */
    const zweiPaesse = ev.length >= 2 && ev[ev.length - 1].idx === -1 && ev[ev.length - 2].idx === -1;
    if (l.roh.zuege !== ev.length) regel(1, `${wer}: zuege ${l.roh.zuege} passt nicht zur Zugfolge (${ev.length})`);
    if (!zweiPaesse && ev.length >= MAX_ZUEGE) ohne.push('Zuglimit');
    else if (!zweiPaesse) regel(2, `${wer}: Fortsetzung endet bei Zug ${ev.length} ohne zwei Pässe und vor dem Zuglimit`);
    /* Zuordnung des Urteils zur Partie: Seed und, bei einem Urteil, der Hash der bewerteten Endstellung gleich dem Endbrett des
       Harness (Review vor Lauf 3). Ein fremdes Urteil ist ein Fehler der Daten, kein fehlendes Urteil. */
    /* Format der Hashes: zwei fehlende oder leere Hashes wären sonst „gleich“ (Review zu #541) */
    const istSha = h => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h);
    if (!istSha(l.roh.final_board_hash)) regel(1, `${wer}: Endbrett-Hash des Harness fehlt oder ist kein SHA-256 (${JSON.stringify(l.roh.final_board_hash)})`);
    if (l.gnu && l.gnu.seed !== f.seed) regel(1, `${wer}: Urteil von GNU Go trägt Seed ${l.gnu.seed}`);
    else if (l.gnu && !(l.gnu.fehler && l.gnu.fehler.length) && !istSha(l.gnu.hash))
      regel(1, `${wer}: Urteil von GNU Go ohne gültigen Hash der Endstellung (${JSON.stringify(l.gnu.hash)})`);
    else if (l.gnu && !(l.gnu.fehler && l.gnu.fehler.length) && l.gnu.hash !== l.roh.final_board_hash)
      regel(1, `${wer}: Urteil von GNU Go gehört zu einer anderen Endstellung (${String(l.gnu.hash).slice(0, 12)} statt ${String(l.roh.final_board_hash).slice(0, 12)})`);
    if (!l.gnu) ohne.push('GNU Go: kein Ergebnis');
    else if (l.gnu.fehler && l.gnu.fehler.length) ohne.push('GNU Go: ' + l.gnu.fehler[0]);
    else if (!l.gnu.brettOk) ohne.push('Brett in GNU Go stimmt nicht mit der Endstellung überein');
    else if (!Number.isFinite(l.gnu.mit) || !Number.isFinite(l.gnu.ohne)) ohne.push('GNU Go: Stand fehlt');
    if (ohne.length) e.ohneUrteil = ohne;
    else {
      e.gnu = {mit: l.gnu.mit, ohne: l.gnu.ohne};
      e.gewinntMit = s * l.gnu.mit > 0; e.gewinntOhne = s * l.gnu.ohne > 0; e.nurDurchKomi = e.gewinntMit && !e.gewinntOhne;
    }
    const hm = standAus(l.json.stand), ho = standAus(l.json.standKomi0);
    e.harness = {mit: hm, ohne: ho};
    /* Gegenprobe: gleiches Vorzeichen (Schwarz vorn, Weiß vorn, Gleichstand), mit und ohne Komi (Review zu #539) */
    if (e.gnu) e.harnessGleich = hm !== null && ho !== null && Math.sign(hm) === Math.sign(l.gnu.mit) && Math.sign(ho) === Math.sign(l.gnu.ohne);
    /* beschreibend an der Aufgabestellung */
    if (!sp.fehler) {
      const c = sp.caps, eigen = f.farbe === 'S' ? 1 : 2;
      e.gefangeneDiff = f.farbe === 'S' ? c.S - c.W : c.W - c.S;
      e.gefangeneTerm = CAPTURE_WEIGHT * e.gefangeneDiff;
      e.rohflaeche = {eigen: E.estimateArea(sp.board, eigen), fremd: E.estimateArea(sp.board, 3 - eigen)};
      try {
        const vm = E.zaehlVorschau(sp.board, KOMI, {modus: 'flaeche', gefangen: {1: c.S, 2: c.W}}), vo = E.zaehlVorschau(sp.board, 0, {modus: 'flaeche', gefangen: {1: c.S, 2: c.W}});
        e.vorschau = {mit: s * vm.mitSchaetzung.stand, ohne: s * vo.mitSchaetzung.stand};
      } catch (x) { e.vorschau = null; }
    }
    /* Pässe in der Serie: eigene Pässe zwischen den letzten vier eigenen Steinzügen vor der Aufgabe */
    let steine = 0, pass = false;
    for (let i = f.zuege - 1; i >= 0 && steine < 4; i--) if (f.folge[i].farbe === f.farbe) { if (f.folge[i].idx < 0) pass = true; else steine++; }
    e.passInSerie = pass;
    ergebnisse.push(e);
  }
  /* Regel 3: gemeinsame Ausfallschwelle (verschiedene Partien) */
  const ohneUrteil = ergebnisse.filter(e => e.ohneUrteil), grenze = Math.floor(SCHWELLE * faelle.length);
  if (ohneUrteil.length > grenze) regel(3, `${ohneUrteil.length} Partien ohne Urteil, höchstens ${grenze}`);
  /* Regel 4: Wiederholung */
  const wdh = [];
  if (modus === 'haupt') for (const f of faelleAlle.slice(0, WIEDERHOLUNGEN)) {
    const a = laeufe[f.seed], b = (opt.wiederholungen || {})[f.seed];
    if (!b || b.fehler) { regel(4, `Seed ${f.seed}: Wiederholung fehlt${b && b.fehler ? ' (' + b.fehler + ')' : ''}`); continue; }
    pruefeKonfig(b, f, `Wiederholung Seed ${f.seed}`, 4);
    if (!a || a.fehler) continue;
    const gleich = JSON.stringify(a.roh.ereignisse) === JSON.stringify(b.roh.ereignisse) && JSON.stringify(a.prot) === JSON.stringify(b.prot)
      && a.roh.final_board_hash === b.roh.final_board_hash && a.json.stand === b.json.stand && a.json.standKomi0 === b.json.standKomi0
      /* auch das Urteil des Hauptschiedsrichters (Review zu #539); fehlt es auf einer Seite, gilt das als Abweichung */
      && !!a.gnu && !!b.gnu && JSON.stringify(a.gnu) === JSON.stringify(b.gnu);
    /* Beide Seiten brauchen ein Urteil des Schiedsrichters; zwei gleiche Fehler sind keine bestandene Wiederholung (zweites Review) */
    const urteil = g => !!g && (!g.fehler || !g.fehler.length) && g.brettOk === true && Number.isFinite(g.mit) && Number.isFinite(g.ohne);
    if (gleich && (!urteil(a.gnu) || !urteil(b.gnu))) { wdh.push({seed: f.seed, gleich: false}); regel(4, `Seed ${f.seed}: Wiederholung ohne Urteil des Schiedsrichters`); continue; }
    wdh.push({seed: f.seed, gleich});
    if (!gleich) regel(4, `Seed ${f.seed}: Wiederholung weicht ab`);
  }
  /* Hauptwert und Sensitivität */
  const mit = ergebnisse.filter(e => e.gnu), gew = mit.filter(e => e.gewinntMit), fehlend = faelle.length - mit.length;
  const haupt = clopperPearson(gew.length, mit.length);
  const jeFarbe = Object.fromEntries(['S', 'W'].map(c => { const m = mit.filter(e => e.farbe === c); return [c, clopperPearson(m.filter(e => e.gewinntMit).length, m.length)]; }));
  const sensSieg = clopperPearson(gew.length + fehlend, faelle.length), sensNiederlage = clopperPearson(gew.length, faelle.length);
  const l0 = lesart(haupt), lS = lesart(sensSieg), lN = lesart(sensNiederlage);
  const beschreibend = {};
  for (const c of ['S', 'W', 'alle']) {
    const m = mit.filter(e => c === 'alle' || e.farbe === c), feh = m.filter(e => e.gewinntMit), ber = m.filter(e => !e.gewinntMit);
    const grp = a => ({n: a.length, qMedian: median(a.map(e => e.q).filter(Number.isFinite)), gefangeneDiffMedian: median(a.map(e => e.gefangeneDiff).filter(Number.isFinite)),
      rohDiffMedian: median(a.filter(e => e.rohflaeche).map(e => e.rohflaeche.eigen - e.rohflaeche.fremd)),
      vorschauMitMedian: median(a.filter(e => e.vorschau).map(e => e.vorschau.mit)), vorschauOhneMedian: median(a.filter(e => e.vorschau).map(e => e.vorschau.ohne))});
    beschreibend[c] = {gewinntMit: feh.length, gewinntOhne: m.filter(e => e.gewinntOhne).length, nurDurchKomi: m.filter(e => e.nurDurchKomi).length,
      fehlaufgabe: grp(feh), berechtigt: grp(ber)};
  }
  const qs = mit.filter(e => Number.isFinite(e.q) && Number.isFinite(e.gefangeneDiff));
  const aus = {
    modus, gueltig: gruende.length === 0, gruende: [...new Set(gruende)], commit: opt.commit, stand: STAND, meta: opt.meta, sha: archiv.sha,
    faelle: faelle.length, mitUrteil: mit.length, ohneUrteil: ohneUrteil.map(e => ({seed: e.seed, gruende: e.ohneUrteil})), grenze,
    ohneUrteilJeGrund: ohneUrteil.flatMap(e => e.ohneUrteil.map(g => g.replace(/:.*$/, ''))).reduce((m, g) => (m[g] = (m[g] || 0) + 1, m), {}),
    haupt, jeFarbe, lesart: l0, sensitivitaet: {alsSieg: sensSieg, alsNiederlage: sensNiederlage, lesartSieg: lS, lesartNiederlage: lN, kippt: lS !== lN},
    beschreibend, spearmanGefangeneQ: spearman(qs.map(e => e.gefangeneDiff), qs.map(e => e.q)),
    passInSerie: ergebnisse.filter(e => e.passInSerie).length,
    harnessUebereinstimmung: {geprueft: ergebnisse.filter(e => e.harnessGleich !== undefined).length, gleich: ergebnisse.filter(e => e.harnessGleich === true).length,
      abweichend: ergebnisse.filter(e => e.harnessGleich === false).map(e => e.seed)},
    weitereUnterdrueckt: ergebnisse.reduce((s, e) => s + e.weitereUnterdrueckt, 0), zuegeMedian: median(ergebnisse.map(e => e.zuege).filter(Number.isFinite)),
    wiederholung: wdh, ergebnisse
  };
  return aus;
}

/* ── Bericht ────────────────────────────────────────────────────────────── */
const pz = x => Number.isFinite(x) ? (100 * x).toFixed(1).replace('.', ',') + ' %' : '–';
const ci = c => c ? `${c.k}/${c.n} = ${pz(c.anteil)} [${pz(c.unten)}; ${pz(c.oben)}]` : '–';
const zahl = x => x === null || x === undefined ? '–' : String(Number.isInteger(x) ? x : Math.round(x * 100) / 100).replace('.', ',');
function bericht(a) {
  const L = ['# Aufgabe nach Q: Bericht', '', `Vorabfestlegung: docs/aufgabe-q-vorabfestlegung.md. Modus: ${a.modus}. Werkzeug-Commit \`${a.commit}\`, Messstand \`${a.stand}\`.`, ''];
  if (!a.gueltig) {
    L.push('## KEIN URTEIL', '', 'Der Lauf ist ungültig (§7):', '');
    for (const g of a.gruende.slice(0, 60)) L.push('- ' + g);
    if (a.gruende.length > 60) L.push(`- … und ${a.gruende.length - 60} weitere`);
    L.push('', 'Die folgenden Zahlen sind nur zur Fehlersuche, kein Ergebnis.', '');
  } else if (a.modus === 'probe') L.push('## Reproduktionsprobe gültig', '', `${a.faelle} Partien bis zur Aufgabestellung reproduziert; kein Urteil über den Hauptwert.`, '');
  else L.push('## Urteil', '', `**${a.lesart}.** ` + (a.sensitivitaet.kippt ? 'Lesart hängt an den fehlenden Fällen.' : 'Die Lesart ist in beiden Sensitivitätsrechnungen dieselbe.'), '');
  L.push('## Hauptwert: Aufgebender gewinnt nach GNU Go mit Komi 7,5', '', '| | Anteil [Clopper-Pearson 95 %] |', '|---|---|',
    `| insgesamt | ${ci(a.haupt)} |`, `| Schwarz | ${ci(a.jeFarbe.S)} |`, `| Weiß | ${ci(a.jeFarbe.W)} |`,
    `| fehlende als Sieg | ${ci(a.sensitivitaet.alsSieg)} (${a.sensitivitaet.lesartSieg}) |`,
    `| fehlende als Niederlage | ${ci(a.sensitivitaet.alsNiederlage)} (${a.sensitivitaet.lesartNiederlage}) |`, '');
  L.push(`Ohne Urteil: ${a.ohneUrteil.length} (höchstens ${a.grenze}); je Grund ${JSON.stringify(a.ohneUrteilJeGrund)}.` + (a.ohneUrteil.length ? ' ' + a.ohneUrteil.map(e => `${e.seed}: ${e.gruende.join('; ')}`).join(' · ') : ''), '');
  L.push('## Beschreibend (§5), ohne Urteil', '', '| | gewinnt mit Komi | gewinnt ohne Komi | nur durch Komi | Fehlaufgaben: Q / Gefangene / Rohfläche / Vorschau mit/ohne (Median) | berechtigt: Q / Gefangene / Rohfläche / Vorschau mit/ohne (Median) |', '|---|---:|---:|---:|---|---|');
  for (const [c, n] of [['S', 'Schwarz'], ['W', 'Weiß'], ['alle', 'alle']]) {
    const b = a.beschreibend[c], g = x => `${zahl(x.qMedian)} / ${zahl(x.gefangeneDiffMedian)} / ${zahl(x.rohDiffMedian)} / ${zahl(x.vorschauMitMedian)}·${zahl(x.vorschauOhneMedian)} (n ${x.n})`;
    L.push(`| ${n} | ${b.gewinntMit} | ${b.gewinntOhne} | ${b.nurDurchKomi} | ${g(b.fehlaufgabe)} | ${g(b.berechtigt)} |`);
  }
  L.push('', `Gefangene und Rohfläche aus Sicht des Aufgebenden (eigen − fremd); Gefangenenterm = ${CAPTURE_WEIGHT} × Gefangenenunterschied. Spearman Gefangenenunterschied gegen Q: ${zahl(a.spearmanGefangeneQ)}.`,
    `Q-Aufgaben mit eigenem Pass in der Serie: ${a.passInSerie} von ${a.faelle}. Weitere unterdrückte Aufgaben: ${a.weitereUnterdrueckt}. Zugzahl am Ende (Median): ${zahl(a.zuegeMedian)}.`,
    `Gegenprobe Harness: ${a.harnessUebereinstimmung.gleich} von ${a.harnessUebereinstimmung.geprueft} gleich mit GNU Go` + (a.harnessUebereinstimmung.abweichend.length ? `; abweichend: ${a.harnessUebereinstimmung.abweichend.join(', ')}` : '') + '.',
    a.wiederholung.length ? `Wiederholung: ${a.wiederholung.filter(w => w.gleich).length} von ${a.wiederholung.length} gleich.` : '', '');
  return L.join('\n') + '\n';
}

module.exports = {ANKER_Q, ANKER_S, kopie, zaehle, liesArchiv, seedsTeil, auswerten, bericht, clopperPearson, lesart, spiele, brettHash, brettText, gnuSitzung, spearman, standAus,
                  STAND, SHA_INDEX, SHA_HARNESS, N_FAELLE, TEILE, WIEDERHOLUNGEN, PROBE, MAX_ZUEGE, SPEC, BUDGET, KOMI};

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2), o = {};
  for (let i = 0; i < rest.length; i++) { if (rest[i].startsWith('--')) { const k = rest[i].slice(2); o[k] = (rest[i + 1] && !rest[i + 1].startsWith('--')) ? rest[++i] : true; } }
  const fehler = t => { console.error(t); process.exit(2); };
  (async () => {
    if (cmd === 'vorbereiten') { if (!o.aus) fehler('--aus fehlt'); console.log(JSON.stringify(vorbereiten(o.aus, typeof o.commit === 'string' ? o.commit : null))); return; }
    if (cmd === 'seeds') {
      const f = liesArchiv().faelle;
      const s = o.probe ? f.slice(0, PROBE).map(x => x.seed) : o.wiederholung ? f.slice(0, WIEDERHOLUNGEN).map(x => x.seed) : o.teil !== undefined ? seedsTeil(f, +o.teil) : fehler('--teil, --probe oder --wiederholung');
      console.log(s.join(' ')); return;
    }
    if (cmd === 'partie') { if (!o.alt || !o.seed || !o.aus) fehler('--alt, --seed, --aus'); process.exit(partie(o.alt, +o.seed, o.aus, !!o.wdh) === 0 ? 0 : 1); }
    if (cmd === 'schiedsrichter') { if (!o.alt || !o.seed || !o.aus || !o.gnugo) fehler('--alt, --seed, --aus, --gnugo'); await schiedsrichter(o.alt, +o.seed, o.aus, o.gnugo, !!o.wdh); return; }
    if (cmd === 'bericht') {
      if (!o.alt || !o.roh || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) fehler('--alt, --roh, --aus, --commit <40 Hex>');
      const modus = o.modus === 'probe' ? 'probe' : 'haupt', archiv = liesArchiv();
      const faelle = modus === 'probe' ? archiv.faelle.slice(0, PROBE) : archiv.faelle;
      const laeufe = Object.fromEntries(faelle.map(f => [f.seed, ladeLauf(o.roh, f.seed, false)]));
      const wiederholungen = modus === 'haupt' ? Object.fromEntries(archiv.faelle.slice(0, WIEDERHOLUNGEN).map(f => [f.seed, ladeLauf(o.roh, f.seed, true)])) : {};
      let meta = null; try { meta = JSON.parse(fs.readFileSync(path.join(o.alt, 'meta.json'), 'utf8')); } catch (e) { /* Regel 1 */ }
      const teileMeta = {};
      for (const f of fs.existsSync(o.roh) ? fs.readdirSync(o.roh) : []) {
        const m = /^meta-(.+)\.json$/.exec(f);
        if (m) try { teileMeta[m[1]] = JSON.parse(fs.readFileSync(path.join(o.roh, f), 'utf8')); } catch (e) { teileMeta[m[1]] = {}; }
      }
      const a = auswerten(engine(o.alt), archiv, laeufe, {modus, commit: o.commit, meta, teileMeta, wiederholungen});
      fs.mkdirSync(o.aus, {recursive: true});
      const md = bericht(a);
      fs.writeFileSync(path.join(o.aus, 'bericht.md'), md);
      fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(a, null, 1) + '\n');
      process.stdout.write(md);
      process.exit(a.gueltig ? 0 : 1);
    }
    fehler('Befehl: vorbereiten | seeds | partie | schiedsrichter | bericht');
  })().catch(e => { console.error(e); process.exit(2); });
}
