// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Komi und die strukturelle Aufgabe (docs/komi-aufgabe-vorabfestlegung.md): Wie oft endet eine Partie mit einer strukturellen Aufgabe
   („alle Züge todgeboren“), und lag der Aufgebende dabei mit Komi 7,5 vorn?

   Eingaben: 1 000 Partien aus `ab-harness.js` im Standardmodus (`--games 1 --seed <Seed>`, identische Arme mit mctsFixedSims=120, Aufgabe an) mit je einer
   `--json`- und einer `--roh`-Datei (ab-<Seed>.json, roh-<Seed>.jsonl) und 20 Wiederholungen mit dem ursprünglichen Seed (ab-w-<Seed>.json, roh-w-<Seed>.jsonl).
   Der Bericht liest sie, spielt jede Aufgabestellung nach (Engine der index.html), kontrolliert die Zuordnung unabhängig vom Text der Aufgabe, lässt GNU Go 3.8
   die Stellung zweimal bewerten (Komi 7,5 und 0) und ordnet in die Klassen K-A, K-G, K-B, K-C. Keine Partie wird hier gespielt, keine Änderung am Spiel.

   Aufruf:  node auswertung/komi-aufgabe/lauf.js seeds [--teil <0..24> | --wiederholung]
            node auswertung/komi-aufgabe/lauf.js bericht --html index.html --commit <40 Hex> --roh <Verzeichnis> --gnugo <Pfad> --aus <Verzeichnis> */
'use strict';
const G = require('../zaehlung-mechanismus/gemeinsam.js');
const {fs, path, L, N, sha256} = G;
const Z = require('../endspiel/passregel-zaehldiagnose.js');
const F = require('../endspiel/passregel-fortsetzung.js');

const KOMI = 7.5;
const SEED_BASIS = 29600000;      /* injektiv: BASIS + 0 bis BASIS + 999; ohne Überschneidung mit den Seeds früherer Messungen (29400000+ und 29500000+ sind Todeserkennung) */
const TEILE = 25, JE_TEIL = 40, WIEDERHOLUNGEN = 20;
const ERWARTET = {partien: TEILE * JE_TEIL, wiederholungen: WIEDERHOLUNGEN, spec: 'mctsFixedSims=120', komi: KOMI, modus: 'standard', budgetMs: 250};
const GRENZE_OHNE_URTEIL = 0.05;
const TEIL_NAMEN = ['Eingaben und Stand', 'Zuordnung', 'Schiedsrichter', 'Reproduzierbarkeit'];
const FARBEN = ['S', 'W'];
const NAME = {S: 'Schwarz', W: 'Weiß'};
const seedListe = (n = ERWARTET.partien) => Array.from({length: n}, (_, i) => SEED_BASIS + i);
const seedsTeil = t => seedListe().slice(t * JE_TEIL, (t + 1) * JE_TEIL);

/* ── Statistik ────────────────────────────────────────────────────────── */
/* Quote k von m: zweiseitiges exaktes Clopper-Pearson-95-%-Intervall; bei 0 Treffern und m > 0 zusätzlich die einseitige exakte obere 95-%-Grenze 1 − 0,05^(1/m);
   m = 0: die Quote entfällt einschließlich Intervall. */
function quote(k, m) {
  if (!(m > 0)) return {k, m, entfaellt: true};
  const q = {k, m, anteil: k / m, ci: L.cpIntervall(k, m)};
  if (k === 0) q.obereEinseitig = 1 - Math.pow(0.05, 1 / m);
  return q;
}

/* ── Rohdaten laden ───────────────────────────────────────────────────── */
function zeilen(datei) { return fs.readFileSync(datei, 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)); }
/* Zugfolge kompakt: "S72,W-1,S3"; ohne den letzten Eintrag, wenn er die Aufgabe ist */
function zugfolgeText(ereignisse, aufgabe) {
  const ev = aufgabe ? ereignisse.slice(0, -1) : ereignisse;
  return ev.map(e => e.farbe + e.idx).join(',');
}
function zugfolgeAus(text) { return text === '' ? [] : text.split(',').map(t => ({farbe: t[0], idx: +t.slice(1)})); }
function ladePartie(verz, seed, wdh) {
  const pre = wdh ? '-w' : '';
  const jf = path.join(verz, `ab${pre}-${seed}.json`), rf = path.join(verz, `roh${pre}-${seed}.jsonl`);
  if (!fs.existsSync(jf) || !fs.existsSync(rf)) return {seed, fehler: `Datei fehlt (${!fs.existsSync(jf) ? path.basename(jf) : path.basename(rf)})`};
  let j, r;
  try { j = JSON.parse(fs.readFileSync(jf, 'utf8')); r = zeilen(rf); } catch (e) { return {seed, fehler: 'unlesbar: ' + e.message}; }
  const p = j.partien && j.partien[0], k = j.konfig, rz = r[0];
  if (!p || !k || !rz || r.length !== 1 || !Array.isArray(rz.ereignisse)) return {seed, fehler: 'Aufbau unerwartet (eine Partie je Datei erwartet)'};
  return {seed, konfig: {A: k.A, B: k.B, komi: k.komi, modus: k.modus, budgetMs: k.budgetMs, seed: k.seed, abgeschlossen: k.abgeschlossen}, paramsHash: rz.params_hash, rohSeed: rz.seed, nr: rz.nr,
          zuege: rz.zuege, aufgabe: rz.aufgabe, grund: p.aufgabeGrund || null, sieger: rz.sieger, hash: rz.final_board_hash, gefangene: rz.gefangene,
          passBenson: {S: (p.pass && p.pass.S && p.pass.S.benson) || 0, W: (p.pass && p.pass.W && p.pass.W.benson) || 0},
          zugfolge: zugfolgeText(rz.ereignisse, rz.aufgabe), letzteFarbe: rz.ereignisse.length ? rz.ereignisse[rz.ereignisse.length - 1].farbe : null,
          letzterIdx: rz.ereignisse.length ? rz.ereignisse[rz.ereignisse.length - 1].idx : null};
}
function ladeRoh(verz) {
  const out = {partien: seedListe().map(s => ladePartie(verz, s, false)), wiederholungen: seedListe(WIEDERHOLUNGEN).map(s => ladePartie(verz, s, true))};
  return out;
}

/* ── Nachspielen mit der Engine ───────────────────────────────────────── */
function spiele(E, folge) {
  const board = new Uint8Array(N), hist = new E.Stellungsgeschichte(), caps = {S: 0, W: 0};
  hist.add(E.computeZobrist(board), board);
  let ko = null;
  for (let k = 0; k < folge.length; k++) {
    const {farbe, idx} = folge[k], color = farbe === 'S' ? 1 : 2;
    if (color !== 1 + k % 2) return {fehler: `Zug ${k + 1}: Farbe ${farbe} passt nicht zur Reihenfolge`};
    if (idx < 0) { ko = null; continue; }
    if (!E.getLegalMoves(board, color, hist, ko).some(m => m.idx === idx)) return {fehler: `Zug ${k + 1}: ${L.zuGtp(idx)} ist nicht legal`};
    board[idx] = color;
    const n = E.removeDeadGroups(board, 3 - color, idx);
    caps[farbe] += n;
    ko = E.koNachZug(board, idx, n);
    hist.add(E.computeZobrist(board), board);
  }
  return {board, hist, ko, caps};
}
/* Aufgabestellung: Alle legalen Züge des Aufgebenden todgeboren (Benson)? */
function allTodgeboren(E, sp, farbe) {
  const color = farbe === 'S' ? 1 : 2, legal = E.getLegalMoves(sp.board, color, sp.hist, sp.ko), ep = E.bensonClassify(sp.board);
  return {legale: legal.length, allTot: legal.length > 0 && legal.every(m => E._bnBornDead[color][m.idx] === ep)};
}
const brettText = b => Array.from(b, c => '.XO'[c]).join('');
const strukturell = g => typeof g === 'string' && g.indexOf('todgeboren') >= 0;

/* Klasse nach §4: Stand aus Sicht des Aufgebenden mit Komi 7,5 (mit) und ohne Komi (ohne); Rückgabe null bei Gleichstand mit Komi */
function klasse(farbe, mit, ohne) {
  const s = farbe === 'S' ? 1 : -1, m = s * mit, o = s * ohne;
  if (m > 0) return o < 0 ? 'K-A' : o === 0 ? 'K-G' : 'K-B';
  if (m < 0) return 'K-C';
  return null;
}

/* ── GNU Go (zwei Sitzungen: Komi 7,5 und 0) ──────────────────────────── */
async function gnuSitzung(gnugo, folge, komi, erwartetesBrett) {
  const prog = Z.gtpRoh(gnugo, F.gnugoArgumente(1)), fehler = [];
  const q = async b => { const a = await prog.frage(b); if (!a.ok) fehler.push(`„${b}“: ${String(a.roh).slice(0, 100)}`); return a; };
  let stand = null, brettOk = false;
  try {
    for (const b of ['boardsize 19', 'clear_board', 'komi ' + komi]) { await q(b); if (fehler.length) break; }
    for (const e of folge) { if (fehler.length) break; await q(`play ${e.farbe === 'S' ? 'black' : 'white'} ${e.idx < 0 ? 'pass' : L.zuGtp(e.idx)}`); }
    if (!fehler.length) {
      const [s, w, sc] = [await q('list_stones black'), await q('list_stones white'), await q('estimate_score')];
      if (!fehler.length) {
        const ist = Array(N).fill('.');
        for (const p of Z.punkte(s.roh)) ist[p] = 'X';
        for (const p of Z.punkte(w.roh)) ist[p] = ist[p] === 'X' ? '#' : 'O';
        brettOk = ist.join('') === erwartetesBrett;
        const m = /^=\s*([BW])\+(\d+(\.\d+)?)/.exec(String(sc.roh).trim());
        if (m) stand = (m[1] === 'B' ? 1 : -1) * +m[2]; else if (/^=\s*0\b/.test(String(sc.roh).trim())) stand = 0; else fehler.push('estimate_score unlesbar: ' + String(sc.roh).slice(0, 80));
      }
    }
  } catch (e) { fehler.push(String(e.message || e)); } finally { prog.ende(); }
  return {stand, brettOk, fehler};
}
/* Beide Bewertungen einer Aufgabestellung; die Reihenfolge der Züge ist die gespielte */
async function gnuBewerte(gnugo, partie, E) {
  const folge = zugfolgeAus(partie.zugfolge), sp = spiele(E, folge);
  if (sp.fehler) return {fehler: [sp.fehler]};
  const text = brettText(sp.board), mit = await gnuSitzung(gnugo, folge, KOMI, text), ohne = await gnuSitzung(gnugo, folge, 0, text);
  return {mit: mit.stand, ohne: ohne.stand, brettOk: mit.brettOk && ohne.brettOk, fehler: [...mit.fehler, ...ohne.fehler]};
}
async function gnuLauf(gnugo, E, partien) {
  const erg = {};
  for (const p of partien) if (!p.fehler && p.aufgabe && strukturell(p.grund)) erg[p.seed] = await gnuBewerte(gnugo, p, E);
  return erg;
}

/* ── Auswertung (rein; GNU-Go-Ergebnisse kommen aus opt.gnu) ───────────── */
function auswerten(E, roh, opt = {}) {
  const ERW = opt.erwartet || ERWARTET, seeds = opt.seeds || seedListe(ERW.partien);
  const g = Object.fromEntries(TEIL_NAMEN.map(t => [t, []]));
  const out = {kopf: {commit: opt.commit, htmlSha256: opt.htmlSha256, komi: KOMI, erwartet: ERW}};
  /* Eingaben und Stand */
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) g[TEIL_NAMEN[0]].push('Commit ist keine volle 40-stellige SHA');
  if (!/^[0-9a-f]{64}$/.test(opt.htmlSha256 || '')) g[TEIL_NAMEN[0]].push('SHA-256 der index.html fehlt');
  const partien = roh.partien || [];
  if (partien.length !== seeds.length) g[TEIL_NAMEN[0]].push(`${partien.length} statt ${seeds.length} Partien`);
  const hashes = new Set(), spezs = new Set();
  for (const p of partien) {
    if (p.fehler) { g[TEIL_NAMEN[0]].push(`Seed ${p.seed}: ${p.fehler}`); continue; }
    const k = p.konfig;
    if (k.abgeschlossen !== true) g[TEIL_NAMEN[0]].push(`Seed ${p.seed}: Lauf nicht abgeschlossen`);
    if (k.modus !== ERW.modus || k.komi !== ERW.komi || k.budgetMs !== ERW.budgetMs) g[TEIL_NAMEN[0]].push(`Seed ${p.seed}: Modus, Komi oder Budget weicht ab (${k.modus}, ${k.komi}, ${k.budgetMs})`);
    if (k.A !== ERW.spec || k.B !== ERW.spec) g[TEIL_NAMEN[0]].push(`Seed ${p.seed}: Arme „${k.A}“ und „${k.B}“ statt zweimal „${ERW.spec}“`);
    if (k.seed !== p.seed || p.rohSeed !== p.seed) g[TEIL_NAMEN[0]].push(`Seed ${p.seed}: Seed in den Dateien weicht ab (${k.seed}, ${p.rohSeed})`);
    if (p.nr !== 1) g[TEIL_NAMEN[0]].push(`Seed ${p.seed}: nr ${p.nr} statt 1`);
    if (!p.hash || !Number.isInteger(p.zuege)) g[TEIL_NAMEN[0]].push(`Seed ${p.seed}: Endbrett-Hash oder Zugzahl fehlt`);
    hashes.add(p.paramsHash);
  }
  if (hashes.size > 1) g[TEIL_NAMEN[0]].push(`params_hash nicht einheitlich (${hashes.size} verschiedene)`);
  const ok = partien.filter(p => !p.fehler);
  /* Zuordnung: jede Aufgabe nachspielen, unabhängig vom Text prüfen */
  const aufgaben = [];
  for (const p of ok) {
    if (!p.aufgabe) continue;
    const a = {seed: p.seed, farbe: p.aufgabe, zug: p.zuege, grund: p.grund, textStrukturell: strukturell(p.grund)};
    if (!p.grund) g[TEIL_NAMEN[1]].push(`Seed ${p.seed}: Aufgabe ohne Begründung`);
    if (p.letzteFarbe !== p.aufgabe || p.letzterIdx !== -1) g[TEIL_NAMEN[1]].push(`Seed ${p.seed}: letztes Ereignis ist nicht die Aufgabe von ${p.aufgabe}`);
    const folge = zugfolgeAus(p.zugfolge), sp = spiele(E, folge);
    if (folge.length !== p.zuege) g[TEIL_NAMEN[1]].push(`Seed ${p.seed}: ${folge.length} Züge in der Zugfolge, der Harness zählt ${p.zuege}`);
    if (sp.fehler) { g[TEIL_NAMEN[1]].push(`Seed ${p.seed}: Nachspielen: ${sp.fehler}`); a.fehler = sp.fehler; aufgaben.push(a); continue; }
    const hash = sha256(Buffer.from(sp.board.buffer, sp.board.byteOffset, N));
    a.brettGleich = hash === p.hash;
    if (!a.brettGleich) g[TEIL_NAMEN[1]].push(`Seed ${p.seed}: nachgespieltes Brett ≠ final_board_hash`);
    if (sp.caps.S !== p.gefangene.S || sp.caps.W !== p.gefangene.W) g[TEIL_NAMEN[1]].push(`Seed ${p.seed}: Gefangene (${sp.caps.S}/${sp.caps.W}) ≠ ${p.gefangene.S}/${p.gefangene.W}`);
    const t = allTodgeboren(E, sp, p.aufgabe);
    a.legale = t.legale; a.stellungAllTot = t.allTot;
    if (t.allTot !== a.textStrukturell) g[TEIL_NAMEN[1]].push(`Seed ${p.seed}: Begründung ${a.textStrukturell ? 'strukturell' : 'nicht strukturell'}, Stellung ${t.allTot ? 'alle Züge todgeboren' : 'nicht alle Züge todgeboren'}`);
    /* App-Gegenprobe: Zählvorschau mit Komi 7,5 und 0, Stand Schwarz */
    const vm = E.zaehlVorschau(sp.board, KOMI, {modus: 'flaeche', gefangen: {1: sp.caps.S, 2: sp.caps.W}}), vo = E.zaehlVorschau(sp.board, 0, {modus: 'flaeche', gefangen: {1: sp.caps.S, 2: sp.caps.W}});
    a.app = {mitKomi: {mit: vm.mitSchaetzung.stand, nur: vm.nurBewiesen.stand}, ohneKomi: {mit: vo.mitSchaetzung.stand, nur: vo.nurBewiesen.stand}};
    a.klasseApp = klasse(p.aufgabe, a.app.mitKomi.mit, a.app.ohneKomi.mit);
    aufgaben.push(a);
  }
  /* Schiedsrichter (GNU Go) */
  const struktur = aufgaben.filter(a => a.textStrukturell && a.stellungAllTot);
  let ohneUrteil = 0;
  if (!opt.gnu) { if (struktur.length) g[TEIL_NAMEN[2]].push('GNU Go nicht ausgeführt'); }
  else for (const a of struktur) {
    const r = opt.gnu[a.seed];
    if (!r) { a.klasse = null; a.ohneUrteil = 'keine GNU-Go-Antwort'; ohneUrteil++; continue; }
    if (r.fehler && r.fehler.length) { a.klasse = null; a.ohneUrteil = 'GNU Go: ' + r.fehler[0]; ohneUrteil++; continue; }
    if (!r.brettOk) { a.klasse = null; a.ohneUrteil = 'Brett in GNU Go stimmt nicht mit dem nachgespielten überein'; ohneUrteil++; continue; }
    a.gnu = {mit: r.mit, ohne: r.ohne};
    a.klasse = klasse(a.farbe, r.mit, r.ohne);
    if (a.klasse === null) { a.ohneUrteil = 'Gleichstand mit Komi 7,5'; ohneUrteil++; }
    if ((a.klasse === 'K-A' || a.klasse === 'K-G') && a.farbe === 'S') g[TEIL_NAMEN[2]].push(`Seed ${a.seed}: ${a.klasse} bei Schwarz (Plausibilitätskontrolle: nur Weiß kann durch Komi vorn liegen)`);
  }
  if (opt.gnu && struktur.length && ohneUrteil / struktur.length >= GRENZE_OHNE_URTEIL) g[TEIL_NAMEN[2]].push(`${ohneUrteil} von ${struktur.length} strukturellen Aufgaben ohne Urteil (ab 5 % ungültig)`);
  /* Reproduzierbarkeit */
  const wdh = roh.wiederholungen || [], kontrolle = [];
  if (wdh.length !== ERW.wiederholungen) g[TEIL_NAMEN[3]].push(`${wdh.length} statt ${ERW.wiederholungen} Wiederholungen`);
  for (const w of wdh) {
    const o = ok.find(p => p.seed === w.seed);
    if (w.fehler) { g[TEIL_NAMEN[3]].push(`Wiederholung ${w.seed}: ${w.fehler}`); kontrolle.push({seed: w.seed, gleich: false, grund: w.fehler}); continue; }
    if (!o) { g[TEIL_NAMEN[3]].push(`Wiederholung ${w.seed}: ursprüngliche Partie fehlt`); kontrolle.push({seed: w.seed, gleich: false, grund: 'ursprüngliche Partie fehlt'}); continue; }
    const diff = ['zuege', 'aufgabe', 'grund', 'hash', 'zugfolge', 'sieger', 'paramsHash'].filter(f => JSON.stringify(w[f]) !== JSON.stringify(o[f]));
    kontrolle.push({seed: w.seed, gleich: diff.length === 0, abweichend: diff});
    if (diff.length) g[TEIL_NAMEN[3]].push(`Wiederholung ${w.seed}: ${diff.join(', ')} verschieden`);
  }
  /* Teile */
  const teile = {};
  const eing = g[TEIL_NAMEN[0]].length === 0;
  for (const t of TEIL_NAMEN) {
    const gr = [...g[t]];
    if (t !== TEIL_NAMEN[0] && !eing && !gr.length) gr.push('Teil „Eingaben und Stand“ ungültig');
    teile[t] = {gueltig: gr.length === 0, gruende: gr};
  }
  if (!eing) for (const t of TEIL_NAMEN) if (teile[t].gueltig) teile[t] = {gueltig: false, gruende: ['Teil „Eingaben und Stand“ ungültig']};
  out.teile = teile; out.ungueltigeTeile = TEIL_NAMEN.filter(t => !teile[t].gueltig); out.gueltig = out.ungueltigeTeile.length === 0;
  out.haeufigkeitErlaubt = teile[TEIL_NAMEN[0]].gueltig && teile[TEIL_NAMEN[1]].gueltig && teile[TEIL_NAMEN[3]].gueltig;
  out.klassenErlaubt = out.haeufigkeitErlaubt && teile[TEIL_NAMEN[2]].gueltig;
  out.aufgaben = aufgaben; out.kontrolle = kontrolle;
  /* Zahlen */
  const Npartien = ok.length, je = {};
  for (const f of FARBEN) {
    const alle = aufgaben.filter(a => a.farbe === f), st = alle.filter(a => a.textStrukturell && a.stellungAllTot);
    const klassen = {}; for (const k of ['K-A', 'K-G', 'K-B', 'K-C']) klassen[k] = st.filter(a => a.klasse === k).length;
    je[f] = {partien: Npartien, aufgaben: alle.length, q: alle.filter(a => !a.textStrukturell).length, n: st.length, passBenson: ok.reduce((s, p) => s + p.passBenson[f], 0), klassen, ohneUrteil: st.filter(a => a.klasse === null).length};
  }
  out.jeFarbe = je;
  const gesamt = {partien: Npartien, n: je.S.n + je.W.n, aufgaben: je.S.aufgaben + je.W.aufgaben, q: je.S.q + je.W.q, klassen: {}, ohneUrteil: je.S.ohneUrteil + je.W.ohneUrteil};
  for (const k of ['K-A', 'K-G', 'K-B', 'K-C']) gesamt.klassen[k] = je.S.klassen[k] + je.W.klassen[k];
  out.gesamt = gesamt;
  out.quoten = {};
  if (out.haeufigkeitErlaubt) for (const [name, z] of [...FARBEN.map(f => [f, je[f]]), ['gesamt', gesamt]]) {
    const qq = {nN: quote(z.n, z.partien)};
    if (out.klassenErlaubt) {
      for (const [bez, ks] of [['K-A', ['K-A']], ['K-A+K-G', ['K-A', 'K-G']], ['K-A+K-G+K-B', ['K-A', 'K-G', 'K-B']]]) {
        const k = ks.reduce((s, x) => s + z.klassen[x], 0);
        qq[bez + '/N'] = quote(k, z.partien); qq[bez + '/n'] = quote(k, z.n);
      }
    }
    out.quoten[name] = qq;
  }
  /* Übereinstimmung mit der App-Zählung (Gegenprobe, Befund) */
  out.gegenprobe = out.klassenErlaubt ? {verglichen: struktur.filter(a => a.klasse !== null).length, gleich: struktur.filter(a => a.klasse !== null && a.klasse === a.klasseApp).length} : null;
  out.partienKompakt = ok.map(p => ({seed: p.seed, zuege: p.zuege, sieger: p.sieger, aufgabe: p.aufgabe, grund: p.grund, hash: p.hash, gefangene: p.gefangene, passBenson: p.passBenson, zugfolge: p.zugfolge}));
  out.zuglimit = ok.filter(p => !p.aufgabe && p.zuege >= 400).length;
  return out;
}

/* ── Bericht ─────────────────────────────────────────────────────────── */
const esc = s => String(s).replace(/\|/g, '\\|');
const tab = (kopf, z) => ['| ' + kopf.join(' | ') + ' |', '| ' + kopf.map(() => '---').join(' | ') + ' |', ...z.map(r => '| ' + r.join(' | ') + ' |')].join('\n');
const pz = x => (x * 100).toFixed(2).replace('.', ',') + ' %';
function qtext(q) {
  if (!q) return '–';
  if (q.entfaellt) return `${q.k} von ${q.m}: entfällt (Nenner 0)`;
  return `${q.k} von ${q.m} = ${pz(q.anteil)} [${pz(q.ci.unten)}; ${pz(q.ci.oben)}]` + (q.obereEinseitig !== undefined ? `; einseitige obere 95-%-Grenze ${pz(q.obereEinseitig)}` : '');
}
function bericht(o) {
  const t = ['# Komi und strukturelle Aufgabe: Häufigkeit und Art', ''];
  t.push('Vorabfestlegung: `docs/komi-aufgabe-vorabfestlegung.md`. Beschreibend, ohne Test. Standardbedingungen mit einer Abweichung: Aufgabe an. Das „Komi“ der Klassen meint den Stand an der Aufgabestellung nach GNU Go `estimate_score` mit Komi 7,5 und 0.', '');
  t.push(`Commit \`${o.kopf.commit}\`, \`index.html\` SHA-256 \`${o.kopf.htmlSha256}\`. ${o.jeFarbe.S.partien} Partien (Seeds ${SEED_BASIS} bis ${SEED_BASIS + o.jeFarbe.S.partien - 1}), davon ${o.zuglimit} am Zug-Limit ohne Aufgabe.`, '');
  t.push('## Gültigkeit je Teil', '', tab(['Teil', 'Zustand', 'Grund'], TEIL_NAMEN.map(n => [n, o.teile[n].gueltig ? 'gültig' : 'KEIN URTEIL', esc(o.teile[n].gruende.slice(0, 8).join('; '))])), '');
  t.push(o.gueltig ? 'Alle Teile gültig.' : `**KEIN URTEIL:** ${o.ungueltigeTeile.join(', ')}.`, '');
  if (!o.haeufigkeitErlaubt) t.push('## Häufigkeit', '', 'KEIN URTEIL über die Häufigkeit: Eingaben, Zuordnung oder Reproduzierbarkeit sind ungültig.', '');
  else {
    t.push('## Häufigkeit je Farbe des Aufgebenden', '');
    const zeilen = [['Partien (N)', ...FARBEN.map(f => o.jeFarbe[f].partien), o.gesamt.partien], ['Aufgaben insgesamt', ...FARBEN.map(f => o.jeFarbe[f].aufgaben), o.gesamt.aufgaben],
      ['davon nach Q (nicht Gegenstand)', ...FARBEN.map(f => o.jeFarbe[f].q), o.gesamt.q], ['strukturelle Aufgaben (n)', ...FARBEN.map(f => o.jeFarbe[f].n), o.gesamt.n],
      ['„alle Züge todgeboren“-Pässe', ...FARBEN.map(f => o.jeFarbe[f].passBenson), o.jeFarbe.S.passBenson + o.jeFarbe.W.passBenson]];
    if (o.klassenErlaubt) for (const k of ['K-A', 'K-G', 'K-B', 'K-C']) zeilen.push([k, ...FARBEN.map(f => o.jeFarbe[f].klassen[k]), o.gesamt.klassen[k]]);
    if (o.klassenErlaubt) zeilen.push(['ohne Urteil', ...FARBEN.map(f => o.jeFarbe[f].ohneUrteil), o.gesamt.ohneUrteil]);
    t.push(tab(['', NAME.S, NAME.W, 'gesamt'], zeilen), '');
    t.push('### Quoten mit zwei Nennern (zweiseitig exaktes Clopper-Pearson 95 %; bei 0 Treffern zusätzlich einseitig exakt)', '');
    const namen = Object.keys(o.quoten.S);
    t.push(tab(['Quote', NAME.S, NAME.W, 'gesamt'], namen.map(n => [n.replace('nN', 'n / N'), qtext(o.quoten.S[n]), qtext(o.quoten.W[n]), qtext(o.quoten.gesamt[n])])), '');
    t.push('„Pässe“ sind alle Pässe mit der Begründung „alle Legalen Züge todgeboren“, auch ohne Aufgabe (Frage B); über verpasste Aufgaben sagt die Zahl nichts.', '');
  }
  if (o.klassenErlaubt) {
    t.push('## K-A, K-G und K-B einzeln', '');
    const ks = o.aufgaben.filter(a => ['K-A', 'K-G', 'K-B'].includes(a.klasse));
    t.push(ks.length ? tab(['Seed', 'Farbe', 'Zug', 'Klasse', 'GNU Go mit / ohne Komi (Sicht Schwarz)', 'App mit / ohne Komi (Mit Annahmen; Nur Bewiesenes)', 'Klasse nach App'],
      ks.map(a => [a.seed, a.farbe, a.zug, a.klasse, `${a.gnu.mit} / ${a.gnu.ohne}`, `${a.app.mitKomi.mit} / ${a.app.ohneKomi.mit}; ${a.app.mitKomi.nur} / ${a.app.ohneKomi.nur}`, a.klasseApp || '–'])) : 'Keine.', '');
    if (o.gegenprobe) t.push(`Gegenprobe der App-Zählung: ${o.gegenprobe.gleich} von ${o.gegenprobe.verglichen} Klassen gleich (Befund, kein Kriterium).`, '');
  } else t.push('## Klassen', '', 'KEIN URTEIL über die Klassen: Schiedsrichter oder vorangehende Teile ungültig.', '');
  t.push('## Kontrolle: 20 Wiederholungen mit dem ursprünglichen Seed (zählen im Nenner nicht)', '', tab(['Seed', 'gleich', 'abweichend'], o.kontrolle.map(k => [k.seed, k.gleich ? 'ja' : 'NEIN', esc((k.abweichend || [k.grund || '']).join(', '))])), '');
  t.push('## Lesart', '', 'Beschreibt, wie oft die KI unter diesen Bedingungen (Selbstspiel, 120 Simulationen, ohne Vorgabe) strukturell aufgibt und wie oft sie dabei laut GNU Go nur wegen des Komis vorn lag (K-A). „Keine gefunden“ heißt nicht „kommt nicht vor“. Die Häufigkeit gilt nicht für Menschen gegen die KI. K-C heißt nur „laut Flächenwertung zum Aufgabezeitpunkt hinten“, nicht „berechtigt“. Eine Änderung am Spiel braucht eine eigene Vorabfestlegung und ein Go.', '');
  return t.join('\n');
}

/* ── Aufruf ──────────────────────────────────────────────────────────── */
async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (cmd === 'seeds') {
    const i = rest.indexOf('--teil');
    if (rest.includes('--wiederholung')) { console.log(seedListe(WIEDERHOLUNGEN).join('\n')); return; }
    const t = i >= 0 ? Number(rest[i + 1]) : NaN;
    if (!Number.isInteger(t) || t < 0 || t >= TEILE) { console.error(`seeds --teil <0..${TEILE - 1}> oder --wiederholung`); process.exit(2); }
    console.log(seedsTeil(t).join('\n')); return;
  }
  if (cmd !== 'bericht') { console.error('Befehle: seeds, bericht'); process.exit(2); }
  const opt = G.optionen(rest, ['html', 'commit', 'roh', 'gnugo', 'aus']);
  fs.mkdirSync(opt.aus, {recursive: true});
  const E = G.ladeKI({htmlPfad: opt.html, mitNetz: false}), htmlSha256 = sha256(fs.readFileSync(opt.html));
  const roh = ladeRoh(opt.roh), basis = {commit: opt.commit, htmlSha256};
  const vorab = auswerten(E, roh, basis);
  let gnu = null;
  if (vorab.teile[TEIL_NAMEN[0]].gueltig && vorab.teile[TEIL_NAMEN[1]].gueltig) gnu = await gnuLauf(opt.gnugo, E, roh.partien);
  const o = auswerten(E, roh, {...basis, gnu});
  const kompakt = o.partienKompakt; delete o.partienKompakt;
  fs.writeFileSync(path.join(opt.aus, 'ergebnis.json'), JSON.stringify(o, null, 1));
  fs.writeFileSync(path.join(opt.aus, 'partien.jsonl'), kompakt.map(x => JSON.stringify(x)).join('\n') + '\n');
  const md = bericht(o);
  fs.writeFileSync(path.join(opt.aus, 'bericht.md'), md);
  console.log(md);
  if (!o.gueltig) { console.error('KEIN URTEIL: ' + o.ungueltigeTeile.join(', ')); process.exit(1); }
}
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(2); });
module.exports = {auswerten, bericht, quote, klasse, spiele, allTodgeboren, ladePartie, ladeRoh, zugfolgeText, zugfolgeAus, gnuSitzung, gnuBewerte, gnuLauf, seedListe, seedsTeil, strukturell,
                  SEED_BASIS, TEILE, JE_TEIL, WIEDERHOLUNGEN, ERWARTET, TEIL_NAMEN, GRENZE_OHNE_URTEIL, KOMI};
