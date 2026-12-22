// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Ursache der Fehlaufgaben nach Q, Umsetzung (docs/aufgabe-q-ursache-vorabfestlegung.md §9 Schritt 1). Kein Messlauf, nur kurze
   erzwungene Partien, einzelne Stellungen und Attrappen.

   1. Anker: alle neun Stellen genau einmal; fehlend oder doppelt bricht ab; jede Einfügung genau einmal in der Kopie.
   2. Ohne Messmittel ist die Kopie gleich dem Original (Rohdump bytegleich, gleich viele Zufallszahlen).
   3. Messmittel ohne Wirkung: Partie bis zur erzwungenen Aufgabe mit Messmittel gleich dem Original (Zugfolge, Q bitgleich,
      Zufallszahlen); Protokoll der Aufgabe mit Schattensummen, G0 ergibt Q exakt an jeder Suche und an der Aufgabe.
   4. Baumübernahme: zweite Suche derselben Farbe nach der meistbesuchten Antwort; das gewählte Kind hat mehr Besuche als die
      Suche Simulationen, Q_0 = Q exakt. Gegenprobe: eine Kopie, deren _frischeWurzel die Schattensummen nicht übernimmt, fällt durch.
   5. Jede Gegenrechnung ändert nur ihren Term (G1 Gefangenensaldo, G2 Summe der Übertragungen, G3 nur Benson-lebende Ketten),
      an Aufgabestellungen des Archivs; Parameter danach unverändert; kein Zufall.
   6. KataGo: Konfiguration nach §4; Anfrage; Antwort mit einer Attrappe (frischer Prozess je Bewertung, Fehler, Frist).
   7. Statistik: Fisher an einem Lehrbuchwert; alle Verteilungen der Ausfälle (gleichgerichtet signifikant, gegenläufig nicht).
   8. Teilung: Probe 5 × 4, Hauptlauf ohne Lücke und Doppel, Wiederholungen genau die ersten 20.
   9. Bericht an Attrappen: Regeln 1 bis 5 aus §7, Ausfallgrenzen je Gruppe, Lesarten aus §4 und §5.

   Aufruf:  node tests/aufgabe-q-ursache.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, braucht} = require('./rahmen');
const U = require('../auswertung/aufgabe-q-ursache/lauf.js');
const AQ = require('../auswertung/aufgabe-q/lauf.js');

const wurzel = path.join(__dirname, '..');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabe-q-ursache-'));
const alt = path.join(ordner, 'alt');
let bereit = null;
function vorbereitet() {
  if (bereit !== null) return bereit;
  const r = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/aufgabe-q-ursache/lauf.js'), 'vorbereiten', '--aus', alt], {encoding: 'utf8'});
  bereit = r.status === 0 ? JSON.parse(r.stdout) : null;
  if (!braucht('GIT_ENGINE', bereit !== null, `ec417085 fehlt im Git-Objektspeicher: ${String(r.stderr).slice(0, 200)}`)) return null;
  return bereit;
}
const SKIP = {skip: 'Commit ec417085 nicht verfügbar (flacher Klon)'};

/* Kurze Partie des alten Harness mit erzwungener Q-Aufgabe (resignQ −1 macht jeden MCTS-Zug hoffnungslos) */
function harness(html, ki, name, env, seed = 7, maxmoves = 80) {
  const roh = path.join(ordner, name + '.jsonl'), json = path.join(ordner, name + '.json'), prot = path.join(ordner, name + '-prot.json');
  const r = spawnSync(process.execPath, ['--require', path.join(wurzel, 'auswertung/aufgabe-q-ursache/vorlade.js'), path.join(alt, 'ab-harness.js'),
    '--html', html, '--games', '1', '--seed', String(seed), '--budget', '250', '--maxmoves', String(maxmoves), '--A', ki, '--B', ki, '--json', json, '--roh', roh],
    {encoding: 'utf8', env: {...process.env, AQU_FARBE: '0', AQU_ALLE: '0', AQU_ZUFALL: '1', AQU_PROTOKOLL: prot, ...env}, timeout: 300000});
  if (r.status !== 0) throw new Error(`Harness ${name}: ${String(r.stderr).slice(0, 300)}`);
  return {rohText: fs.readFileSync(roh, 'utf8'), roh: JSON.parse(fs.readFileSync(roh, 'utf8').trim()), prot: JSON.parse(fs.readFileSync(prot, 'utf8'))};
}
const ERZWUNGEN = 'mctsFixedSims=40,resignMinMoves=30,resignStreak=1,resignQ=-1';

/* ───── 1. Anker ───── */
test('Anker: alle neun Stellen genau einmal; fehlend oder doppelt bricht ab; jede Einfügung genau einmal', () => {
  if (!vorbereitet()) return SKIP;
  const html = fs.readFileSync(path.join(alt, 'index-original.html'), 'utf8'), k = fs.readFileSync(path.join(alt, 'index-messmittel.html'), 'utf8');
  pruefeGleich(U.STELLEN.map(([, a]) => U.zaehle(html, a)).join(','), '1,1,1,1,1,1,1,1,1', 'je ein Anker im Original');
  pruefeGleich(bereit.sha256.index, AQ.SHA_INDEX, 'index.html von ec417085 wie in der Komi-Untersuchung');
  for (const t of ['function __aquWerte(', 'const __aq = (globalThis.__aqu', '__aquBlatt(_mctsScratch, aiColor, cap); __aquRolloutAn = true;',
                   'if (__aquRolloutAn) __aquRolloutEnde(', 'if (__aq && v === null) __aquOhneRollout(', 'if (__aq) __aquZurueck(path);',
                   'if (__aq) __aquEnde(__aq, bm, __aqVorher, sims);', 'if (o.Ws) k.Ws = o.Ws.slice();', '__aquAufgabe(mc, aiColor, __aufgabe.info, r.q);'])
    pruefeGleich(U.zaehle(k, t), 1, `Einfügung „${t}“`);
  pruefeGleich(U.zaehle(U.kopie(html, {ohneFrischUebernahme: true}), 'if (o.Ws) k.Ws = o.Ws.slice();'), 0, 'Gegenprobe-Kopie ohne Übernahme');
  for (const [name, text, muster] of [
    ['Stelle Q fehlt', html.replace(AQ.ANKER_Q, ''), /Stelle Q: Anker 0-mal/],
    ['Rückführung doppelt', html + U.STELLEN[5][1], /Rückführung: Anker 2-mal/]]) {
    let f = null; try { U.kopie(text); } catch (e) { f = e.message; }
    pruefe(f && muster.test(f), `${name}: ${f}`);
  }
});

/* ───── 2. und 3. Harness ───── */
let H = null;
function partien() {
  if (H) return H;
  const orig = path.join(alt, 'index-original.html'), mess = path.join(alt, 'index-messmittel.html');
  H = {original: harness(orig, ERZWUNGEN, 'original'), ohne: harness(mess, ERZWUNGEN, 'ohne-messmittel'),
       mit: harness(mess, ERZWUNGEN, 'mit-messmittel', {AQU_FARBE: '1', AQU_ALLE: '1'})};
  return H;
}
test('Ohne Messmittel: Kopie gleich Original (Rohdump bytegleich, gleich viele Zufallszahlen)', () => {
  if (!vorbereitet()) return SKIP;
  const p = partien();
  pruefe(p.original.roh.aufgabe === 'S' && p.original.roh.zuege === 30, `Vorbedingung: Schwarz gibt nach 30 Zügen auf (${p.original.roh.aufgabe}, ${p.original.roh.zuege})`);
  pruefeGleich(p.ohne.rohText, p.original.rohText, 'Rohdump bytegleich');
  pruefe(p.original.prot.zufall > 0, 'Zufallszahlen gezählt');
  pruefeGleich(p.ohne.prot.zufall, p.original.prot.zufall, 'gleich viele Zufallszahlen');
  pruefeGleich(JSON.stringify(p.ohne.prot.protokoll), '[]', 'kein Protokoll ohne Messmittel');
});
test('Messmittel ohne Wirkung; Aufgabe mit Schattensummen; G0 ergibt Q exakt an jeder Suche und an der erzwungenen Aufgabe', () => {
  if (!vorbereitet()) return SKIP;
  const p = partien(), m = p.mit.prot;
  pruefeGleich(p.mit.rohText, p.original.rohText, 'Rohdump mit Messmittel bytegleich (Zugfolge, Aufgabe, Endstand)');
  pruefeGleich(m.zufall, p.original.prot.zufall, 'gleich viele Zufallszahlen mit Messmittel');
  pruefeGleich(m.suchen.length, 16, '16 Suchen von Schwarz bis zur Aufgabe');
  pruefe(m.zaehler.rollout > 0, `Blätter mit Rollout: ${m.zaehler.rollout}`);
  pruefe(m.suchen.every(s => s.Ws[0] / s.N === s.q), 'Q_0 = Q bitgleich an jeder Suche');
  pruefeGleich(m.protokoll.length, 1, 'genau ein Protokolleintrag');
  const a = m.protokoll[0];
  pruefe(a.stelle === 'Q' && a.mc === 30 && a.farbe === 1 && /^Q /.test(a.info), 'Aufgabe protokolliert: ' + JSON.stringify({stelle: a.stelle, mc: a.mc, farbe: a.farbe}));
  pruefe(a.schatten && a.schatten.q === a.q && a.schatten.Ws[0] / a.schatten.N === a.q, 'Schattensummen der Aufgabeentscheidung, G0 exakt');
  pruefe(a.schatten.Ws.every(Number.isFinite) && a.schatten.sims === 40, 'Schattensummen endlich, Simulationen der Suche');
});

/* ───── 4. Baumübernahme ───── */
test('Baumübernahme: gewähltes Kind mit mehr Besuchen als Simulationen, Q_0 exakt; Gegenprobe ohne Übernahme fällt durch', () => {
  if (!vorbereitet()) return SKIP;
  const {faelle} = AQ.liesArchiv(), f = faelle[0], E = ladeKI({htmlPfad: path.join(alt, 'index-messmittel.html'), mitNetz: false});
  const P = E.PARAMS, vorher = {...P}, zufall = Math.random;
  /* Je Versuch: fester Zufallsstrom (mulberry32), erste Suche groß (1 000 Simulationen, damit der gespeicherte Teilbaum Besuche
     trägt), dann die k-t-meistbesuchte expandierte Antwort aus dem gespeicherten Baum und eine zweite Suche mit zwei Simulationen.
     Ob die übernommenen Kinder unter den neuen Wurzelkandidaten sind, entscheidet die Engine; deshalb bis zu fünf Antworten. */
  const versuch = k => {
    let z = 7;
    Math.random = () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    E.neueSuchpartie();
    const n = 120, sp = AQ.spiele(E, f.folge.slice(0, n)), farbe = 1 + n % 2, opp = 3 - farbe, caps = {1: sp.caps.S, 2: sp.caps.W}, b = sp.board;
    globalThis.__aqu = {farbe, alle: true, protokoll: [], suchen: [], letzte: null, zaehler: {rollout: 0, ohneRollout: 0}};
    P.mctsFixedSims = 1000;
    const r1 = E.getAIMove(Uint8Array.from(b), farbe, new Set(), caps, n, 'hard', 1, null, f.folge[n - 1].idx);
    if (!r1 || r1.type !== 'stone') return {fehler: 'erste Suche ohne Stein'};
    const bm = globalThis.__aquGespeicherterBaum().node, antw = (bm.kids || []).filter(x => x.kids && x.kids.length).sort((x, y) => y.N - x.N)[k];
    if (!antw) return null;
    const b2 = Uint8Array.from(b), i1 = r1.y * 19 + r1.x;
    b2[i1] = farbe; caps[farbe] += E.removeDeadGroups(b2, opp, i1);
    b2[antw.idx] = opp; caps[opp] += E.removeDeadGroups(b2, farbe, antw.idx);
    P.mctsFixedSims = 2;
    E.leseWurzelWaechter(true);
    E.getAIMove(b2, farbe, new Set(), caps, n + 2, 'hard', 2, null, antw.idx);
    return {s: globalThis.__aqu.letzte, w: E.leseWurzelWaechter(true)};
  };
  try {
    const erg = [];
    for (let k = 0; k < 5; k++) { const v = versuch(k); if (!v) break; erg.push(v); if (v.s && v.s.nVorher > 0 && v.s.N > v.s.sims) break; }
    pruefe(erg.length && erg.every(v => v.s && v.s.Ws[0] / v.s.N === v.s.q), `Q_0 = Q exakt in jedem Versuch (${erg.length})`);
    pruefe(erg.some(v => v.w.wieder === 1), 'Vorbedingung: die zweite Suche übernimmt den Baum');
    const s = (erg.find(v => v.s.nVorher > 0 && v.s.N > v.s.sims) || {}).s;
    pruefe(!!s, 'übernommene Besuche: ' + erg.map(v => `N ${v.s.N}, Simulationen ${v.s.sims}, übernommen ${v.s.nVorher}`).join(' · '));
    if (s) pruefe(s.WsVorher[0] !== 0 && s.WsVorher.every(Number.isFinite) && s.WsVorher[0] / s.nVorher !== (s.Ws[0] - s.WsVorher[0]) / Math.max(1, s.N - s.nVorher),
      `übernommene Schattensummen mitgeführt (N ${s.N} > ${s.sims}, davon übernommen ${s.nVorher})`);
  } finally { Object.assign(P, vorher); delete globalThis.__aqu; Math.random = zufall; }
  /* Gegenprobe in einem eigenen Prozess (je Stand ein Prozess) */
  fs.writeFileSync(path.join(alt, 'index-ohne.html'), U.kopie(fs.readFileSync(path.join(alt, 'index-original.html'), 'utf8'), {ohneFrischUebernahme: true}));
  const K = 'mctsFixedSims=60,resignMinMoves=50,resignStreak=1,resignQ=-1';
  const mit = harness(path.join(alt, 'index-messmittel.html'), K, 'gp-mit', {AQU_FARBE: '1', AQU_ALLE: '1'}, 11, 80);
  const ohne = harness(path.join(alt, 'index-ohne.html'), K, 'gp-ohne', {AQU_FARBE: '1', AQU_ALLE: '1'}, 11, 80);
  const abw = x => Math.max(...x.prot.suchen.map(s => Math.abs(s.Ws[0] / s.N - s.q)));
  pruefe(mit.prot.suchen.some(s => s.nVorher > 0), 'Vorbedingung: eine Suche mit übernommenen Besuchen');
  pruefeGleich(abw(mit), 0, 'mit Übernahme: G0 exakt');
  pruefe(abw(ohne) > U.TOL_G0, `Gegenprobe ohne Übernahme: G0 weicht um ${abw(ohne)} ab`);
});

/* ───── 5. Gegenrechnungen ───── */
test('Gegenrechnungen ändern nur ihren Term (G1, G2, G3) an Aufgabestellungen; Parameter danach gleich; kein Zufall', () => {
  if (!vorbereitet()) return SKIP;
  const E = ladeKI({htmlPfad: path.join(alt, 'index-messmittel.html'), mitNetz: false}), P = E.PARAMS, W = globalThis.__aquWerte;
  pruefe(typeof W === 'function', 'Gegenrechnung geladen');
  pruefe(P.deathDiscount === 0 && P.raumGewicht === 0 && P.bensonDeathTransfer === 0 && P.captureCap === 0 && P.deathTransfer === 1 && P.bensonAliveExempt === 0 && P.captureWeight === 20,
    'Vorbedingung ec417085: deathDiscount, raumGewicht, bensonDeathTransfer, captureCap 0; deathTransfer 1; bensonAliveExempt 0; captureWeight 20');
  const {faelle} = AQ.liesArchiv(), tel = P.transferTelemetrie, zufall = Math.random, n = {g1: 0, g2: 0, g3: 0};
  const eval0 = (b, c, cap) => { E.leseTransferWaechter(true); const v = E.evaluateBoard(b, c, cap); const t = E.leseTransferWaechter(true); return {v, eigen: t.eigen, fremd: t.fremd}; };
  try {
    P.transferTelemetrie = 1;
    for (const f of faelle.slice(0, 40)) {
      const sp = AQ.spiele(E, f.folge.slice(0, f.zuege)), c = f.farbe === 'S' ? 1 : 2, cap = {1: sp.caps.S, 2: sp.caps.W};
      const o = eval0(sp.board, c, cap);
      P.bensonAliveExempt = 1; const o3 = eval0(sp.board, c, cap); P.bensonAliveExempt = 0;
      Math.random = () => { throw new Error('Zufall in der Gegenrechnung'); };
      let w; try { w = W(sp.board, c, cap); } finally { Math.random = zufall; }
      pruefe(P.deathTransfer === 1 && P.bensonAliveExempt === 0, `Seed ${f.seed}: Parameter wiederhergestellt`);
      pruefe(w[0] === o.v, `Seed ${f.seed}: G0 gleich evaluateBoard`);
      const saldo = (cap[c] - cap[3 - c]) * P.captureWeight;
      pruefe(Math.abs((o.v - w[1]) - saldo) <= 1e-9, `Seed ${f.seed}: G1 − Original = −Gefangenensaldo (${o.v - w[1]} / ${saldo})`);
      pruefe(Math.abs((w[2] - o.v) - (o.eigen - o.fremd)) <= 1e-9, `Seed ${f.seed}: G2 − Original = Summe der Übertragungen (${w[2] - o.v} / ${o.eigen - o.fremd})`);
      pruefe(Math.abs((w[3] - o.v) - ((o.eigen - o3.eigen) - (o.fremd - o3.fremd))) <= 1e-9, `Seed ${f.seed}: G3 − Original nur an Benson-lebenden Ketten`);
      if (w[1] !== o.v) n.g1++;
      if (w[2] !== o.v) n.g2++;
      if (w[3] !== o.v) n.g3++;
    }
  } finally { P.transferTelemetrie = tel; Math.random = zufall; }
  pruefe(n.g1 > 0 && n.g2 > 0 && n.g3 > 0, `jede Gegenrechnung wirkt an mindestens einer Stellung (${JSON.stringify(n)})`);
});

/* ───── 6. KataGo ───── */
test('KataGo-Konfiguration nach §4; Abweichungen werden erkannt', () => {
  const text = fs.readFileSync(U.KATAGO_CFG, 'utf8');
  pruefeGleich(JSON.stringify(U.pruefeKatagoCfg(text)), '[]', 'katago.cfg erfüllt §4');
  for (const [alt_, neu] of [['numEigenThreadsPerModel = 1', 'numEigenThreadsPerModel = 2'], ['nnRandomize = false', 'nnRandomize = true'],
                             ['forDeterministicTesting = true', 'forDeterministicTesting = false'], ['forDeterministicTesting = true\n', ''],
                             ['numAnalysisThreads = 1', 'numAnalysisThreads = 4'], ['numSearchThreadsPerAnalysisThread = 1', 'numSearchThreadsPerAnalysisThread = 2'],
                             ['nnRandSeed = aufgabe-q-ursache\n', ''], ['maxVisits = 1000', 'maxVisits = 500']]) {
    pruefe(text.includes(alt_), `Vorbedingung: „${alt_.trim()}“ steht in katago.cfg`);
    pruefe(U.pruefeKatagoCfg(text.replace(alt_, neu)).length === 1, `erkannt: ${neu.trim() || 'ohne ' + alt_.trim()}`);
  }
  const m = U.liesCfg(text);
  pruefe(m.forDeterministicTesting === 'true' && m.nnRandomize === 'false' && m.numAnalysisThreads === '1' && m.numSearchThreadsPerAnalysisThread === '1'
    && m.numEigenThreadsPerModel === '1', 'die fünf Schalter der Reproduzierbarkeit wie von Hazeberry vorgegeben');
});
test('KataGo: Anfrage bis zur Aufgabestellung; Attrappe mit frischem Prozess je Bewertung, Fehler und Frist', () => {
  const {faelle} = AQ.liesArchiv(), f = faelle[0], q = U.katagoAnfrage(f, 7.5);
  pruefe(q.moves.length === f.zuege && q.rules === 'chinese' && q.komi === 7.5 && q.maxVisits === 1000, 'Anfrage: Züge, Regeln, Komi, Besuche');
  pruefe(q.moves.every((m, i) => m[0] === (f.folge[i].farbe === 'S' ? 'B' : 'W') && m[1] === U.zuGtp(f.folge[i].idx)), 'Züge in GTP-Schreibweise');
  const attrappe = path.join(ordner, 'katago-attrappe.js');
  fs.writeFileSync(attrappe, `#!/usr/bin/env node
const z = require('fs').readFileSync(0, 'utf8').trim(), q = JSON.parse(z), art = process.env.ATTRAPPE || 'gut';
if (art === 'langsam') { const t = Date.now(); while (Date.now() - t < 5000); }
if (art === 'fehler') { console.log(JSON.stringify({id: q.id, error: 'Illegal move'})); process.exit(0); }
console.log(JSON.stringify({id: q.id, isDuringSearch: false, turnNumber: q.moves.length, rootInfo: {visits: 1001, winrate: 0.25, scoreLead: -3.5 + q.komi / 10, currentPlayer: q.moves.length % 2 ? 'W' : 'B'},
  moveInfos: [{move: 'Q16', pid: process.pid}]}));
process.stderr.write('pid ' + process.pid + '\\n');
`);
  fs.chmodSync(attrappe, 0o755);
  const bew = (art, frist = 60000) => { process.env.ATTRAPPE = art; try { return U.katagoBewerten(attrappe, 'netz', U.KATAGO_CFG, q, frist); } finally { delete process.env.ATTRAPPE; } };
  const a = bew('gut'), b = bew('gut');
  pruefe(a.antwort && a.antwort.visits === 1001 && a.antwort.winrate === 0.25 && a.antwort.ersterZug === 'Q16', 'Antwort gelesen');
  pruefe(a.stderrKopf[0] !== b.stderrKopf[0], `zwei Bewertungen, zwei Prozesse (${a.stderrKopf[0]}, ${b.stderrKopf[0]})`);
  const w = U.kgWert(a, f);
  pruefe(f.farbe === 'W' && w.wr === 0.75 && w.sl === 3.5 - 0.75, `Sicht des Aufgebenden (Weiß): ${JSON.stringify(w)}`);
  pruefe(/Illegal move/.test(bew('fehler').fehler), 'Fehlerantwort wird Ausfall');
  pruefe(/Frist/.test(bew('langsam', 1000).fehler || ''), 'Frist überschritten wird Ausfall');
  pruefe(/turnNumber/.test(U.kgWert({antwort: {...a.antwort, turnNumber: 3}}, f).fehler), 'falsche Stellung wird Ausfall');
  pruefe(/Besuche/.test(U.kgWert({antwort: {...a.antwort, visits: 999}}, f).fehler), 'weniger als 1 000 Besuche wird Ausfall');
  pruefe(/bester Zug/.test(U.kgWert({antwort: {...a.antwort, ersterZug: null}}, f).fehler), 'ohne besten Zug wird Ausfall');
  pruefe(/am Zug/.test(U.kgWert({antwort: {...a.antwort, currentPlayer: 'B'}}, f).fehler), 'falsche Farbe am Zug wird Ausfall');
});

/* ───── 7. Statistik ───── */
test('Fisher: Lehrbuchwert; Ausfälle über alle Verteilungen (gleichgerichtet signifikant, gegenläufig nicht)', () => {
  pruefeGleich(U.fisher(1, 9, 11, 3).toFixed(6), '0.002759', 'Fisher zweiseitig [[1, 9], [11, 3]]');
  pruefeGleich(U.fisher(5, 5, 5, 5), 1, 'gleiche Anteile: p = 1');
  /* Fehlaufgaben 20 von 87 vorn, 4 fehlen; berechtigte 50 von 505, 26 fehlen */
  const v = U.vergleich({x: 20, n: 87, m: 4}, {x: 50, n: 505, m: 26}, 0.05);
  const p = (kf, kc) => U.fisher(20 + kf, 91 - 20 - kf, 50 + kc, 531 - 50 - kc);
  pruefe(v.p < 0.05 && p(0, 0) < 0.05 && p(4, 26) < 0.05, `ohne Ausfälle und beide gleichgerichteten Annahmen signifikant (${v.p}, ${p(0, 0)}, ${p(4, 26)})`);
  pruefe(p(0, 26) >= 0.05, `gegenläufig nicht signifikant (${p(0, 26)})`);
  pruefe(!v.signifikant && v.kombinationen === 135 && v.groesster.p >= 0.05, `Urteil: nicht signifikant über 135 Verteilungen (größter p ${v.groesster.p})`);
  pruefeGleich(U.lesartTerm(v), 'kein Unterschied nachgewiesen (Ausfälle)', 'Lesart mit Ausfällen');
  const ohne = U.vergleich({x: 20, n: 91, m: 0}, {x: 50, n: 531, m: 0}, 0.05);
  pruefe(ohne.signifikant && ohne.kombinationen === 0 && U.lesartTerm(ohne) === 'Term wirkt bei Fehlaufgaben häufiger', 'ohne Ausfälle: signifikant, Richtung Fehlaufgaben');
});

/* ───── 8. Teilung ───── */
test('Teilung: Probe 5 × 4; Hauptlauf ohne Lücke und Doppel; Wiederholungen genau die ersten 20', () => {
  const {faelle} = AQ.liesArchiv(), erste = faelle.slice(0, 20).map(f => f.seed).sort().join();
  const probe = [0, 1, 2, 3, 4].map(t => U.faelleTeil(faelle, 'probe', 5, t));
  pruefe(probe.every(t => t.length === 4), 'Probe: 5 Teile zu je 4 Fällen');
  pruefeGleich(probe.flat().map(f => f.seed).sort().join(), erste, 'Probe: die ersten 20 Fälle');
  pruefeGleich([0, 1, 2, 3, 4].flatMap(t => U.wdhTeil(faelle, 'probe', 5, t)).map(f => f.seed).sort().join(), erste, 'Probe: jeder Teil wiederholt seine Fälle');
  for (const T of [25, 37]) {
    const alle = Array.from({length: T}, (_, t) => U.faelleTeil(faelle, 'haupt', T, t)).flat().map(f => f.seed);
    pruefe(alle.length === 622 && new Set(alle).size === 622, `${T} Teile: 622 Fälle, keiner doppelt`);
    pruefeGleich(Array.from({length: T}, (_, t) => U.wdhTeil(faelle, 'haupt', T, t)).flat().map(f => f.seed).sort().join(), erste, `${T} Teile: Wiederholungen die ersten 20`);
  }
  pruefe(U.pruefeTeile('probe', 4) && U.pruefeTeile('haupt', 0) && U.pruefeTeile('haupt', 201) && !U.pruefeTeile('haupt', 40), 'Teilezahl geprüft');
  /* Hochrechnung der Teilezahl (Nachtrag 4): ganze Fälle und Wiederholungen je Teil, nicht die gleichmäßig verteilte Gesamtzeit */
  const ms = 21733 + 2 * 221720, h = U.teileFuer(faelle, ms, 3.6e6);
  const last = T => Math.max(...Array.from({length: T}, (_, t) => U.faelleTeil(faelle, 'haupt', T, t).length + U.wdhTeil(faelle, 'haupt', T, t).length));
  pruefe(h.teileFuer60Min === 104 && h.einheitenMax === 7 && last(104) * ms <= 3.6e6 && last(103) * ms > 3.6e6,
    `Probezeiten: kleinste Teilezahl ${h.teileFuer60Min} (${h.einheitenMax} Einheiten); mit 103 Teilen ${last(103)} Einheiten`);
  pruefe(Math.ceil(642 * ms / 3.6e6) === 83 && last(83) * ms > 3.6e6, `die alte Rechnung (83 Teile) überschreitet 60 Minuten: ${last(83)} Einheiten`);
});

/* ───── 9. Bericht an Attrappen ───── */
const COMMIT = 'a'.repeat(40);
function attrappe(modus = 'haupt', teile = 30) {
  const archiv = AQ.liesArchiv(), lauf3 = U.liesLauf3(), e3 = new Map(lauf3.daten.ergebnisse.map(e => [e.seed, e]));
  const cfgText = fs.readFileSync(U.KATAGO_CFG, 'utf8'), sha = require('crypto').createHash('sha256').update(cfgText).digest('hex');
  const meta = {commit: COMMIT, stand: AQ.STAND, sha256: {index: AQ.SHA_INDEX, messmittel: 'm'.repeat(64), harness: AQ.SHA_HARNESS, katagoCfg: sha}};
  const teileMeta = {};
  for (let t = 0; t < teile; t++) teileMeta[t] = {...meta, modus, teile, teil: t, umgebung: {cpu: 'Attrappe', imageOS: 'ubuntu24', imageVersion: '1', sha256: {katago: U.KATAGO_SHA, netz: U.NETZ_SHA, cfg: sha}}};
  const fall = (f, vorn) => {
    const q = e3.get(f.seed).q, farbe = f.farbe === 'S' ? 1 : 2, s = f.farbe === 'S' ? 1 : -1;
    const kgB = komi => ({antwort: {turnNumber: f.zuege, visits: 1000, winrate: s > 0 ? (vorn ? 0.7 : 0.2) : (vorn ? 0.3 : 0.8), scoreLead: s * (vorn ? 2 : -9) - komi / 100, currentPlayer: f.farbe === 'S' ? 'B' : 'W', ersterZug: 'D4'}, dauerMs: 1000});
    return {seed: f.seed, konfig: {seed: f.seed, A: AQ.SPEC, B: AQ.SPEC, komi: 7.5, modus: 'standard', budgetMs: 250, abgeschlossen: true, commit: COMMIT},
      json: {}, roh: {ereignisse: [...f.folge.slice(0, f.zuege).map((e, i) => ({zug: i + 1, farbe: e.farbe, idx: e.idx, sims: e.idx < 0 ? null : 120})),
                                   {zug: f.zuege + 1, farbe: f.farbe, idx: -1, sims: null}], zuege: f.zuege, aufgabe: f.farbe},
      prot: {protokoll: [{stelle: 'Q', mc: f.zuege, farbe, info: f.grund, q, schatten: {idx: 0, N: 1, W: q, q, Ws: [q, q, q, q, q], nVorher: 0, WsVorher: [0, 0, 0, 0, 0], sims: 120}}]},
      kg: {seed: f.seed, mit: kgB(7.5), ohne: kgB(0)}, zeit: {partieMs: 20000}};
  };
  const faelle = modus === 'probe' ? archiv.faelle.slice(0, 20) : archiv.faelle;
  const laeufe = Object.fromEntries(faelle.map(f => [f.seed, fall(f, false)]));
  const wiederholungen = Object.fromEntries(archiv.faelle.slice(0, 20).map(f => [f.seed, fall(f, false)]));
  return {archiv, lauf3, e3, laeufe, wiederholungen, fall, opt: {modus, teile, commit: COMMIT, meta, teileMeta, wiederholungen, cfgText}};
}
const regeln = a => [...new Set(a.gruende.map(g => g.slice(0, 7)))].sort().join(',');
test('Bericht an Attrappen: gültig; Regeln 1 bis 5 aus §7 (Teil, Konfiguration, Reproduktion, G0, Ausfälle je Gruppe, Wiederholung)', () => {
  const A = attrappe(), a = U.auswerten(A.archiv, A.lauf3, A.laeufe, A.opt);
  pruefe(a.gueltig, 'gültige Attrappe: ' + a.gruende.slice(0, 3).join(' | '));
  pruefe(/KataGo/.test(U.bericht(a)) && a.f1.fehl.haupt.n === 91 && a.f1.ber.haupt.n === 531, 'Bericht und Gruppen 91/531');
  const fall = (mut, A2 = attrappe()) => { mut(A2); return U.auswerten(A2.archiv, A2.lauf3, A2.laeufe, A2.opt); };
  const s0 = A.archiv.faelle[30].seed, sF = A.archiv.faelle.find(f => A.e3.get(f.seed).gewinntMit && A.archiv.faelle.indexOf(f) >= 20).seed;
  const faelleFehl = A.archiv.faelle.filter(f => A.e3.get(f.seed).gewinntMit && A.archiv.faelle.indexOf(f) >= 20).map(f => f.seed);
  const ausfall = (X, seeds) => { for (const s of seeds) X.laeufe[s].kg.mit = {fehler: 'Frist 20 min überschritten'}; };
  for (const [name, mut, soll] of [
    ['Teil fehlt', X => { delete X.opt.teileMeta[3]; }, 'Regel 1'],
    ['anderer Werkzeug-Commit', X => { X.opt.teileMeta[2].commit = 'b'.repeat(40); }, 'Regel 1'],
    ['anderes Netz', X => { X.opt.teileMeta[2].umgebung.sha256.netz = 'x'; }, 'Regel 1'],
    ['KataGo-Konfiguration mit zwei Eigen-Threads', X => { X.opt.cfgText = X.opt.cfgText.replace('numEigenThreadsPerModel = 1', 'numEigenThreadsPerModel = 2'); }, 'Regel 1'],
    ['Konfiguration der Partie', X => { X.laeufe[s0].konfig.komi = 0; }, 'Regel 2'],
    ['Zugfolge weicht ab', X => { X.laeufe[s0].roh.ereignisse[5].idx = 360; }, 'Regel 2'],
    ['Aufgabeereignis fehlt (nur die Zugfolge)', X => { X.laeufe[s0].roh.ereignisse.pop(); }, 'Regel 2'],
    ['Aufgabeereignis mit falscher Farbe', X => { const e = X.laeufe[s0].roh.ereignisse; e[e.length - 1].farbe = e[e.length - 1].farbe === 'S' ? 'W' : 'S'; }, 'Regel 2'],
    ['zusätzlicher Zug vor der Aufgabe', X => { const e = X.laeufe[s0].roh.ereignisse; e.splice(e.length - 1, 0, {zug: 0, farbe: 'S', idx: 0, sims: 120}); }, 'Regel 2'],
    ['Q weicht von Lauf 3 ab', X => { const p = X.laeufe[s0].prot.protokoll[0]; p.q += 1e-15; }, 'Regel 2'],
    ['Q des Messmittels nicht das protokollierte', X => { X.laeufe[s0].prot.protokoll[0].schatten.q += 1e-15; }, 'Regel 2'],
    ['zweite Aufgabe im Protokoll', X => { X.laeufe[s0].prot.protokoll.push({...X.laeufe[s0].prot.protokoll[0]}); }, 'Regel 2'],
    ['G0 weicht um 1e-10 ab', X => { X.laeufe[s0].prot.protokoll[0].schatten.Ws[0] += 1e-10; }, 'Regel 3'],
    ['mehr übernommene als gesamte Besuche (8 bei 7)', X => { Object.assign(X.laeufe[s0].prot.protokoll[0].schatten, {N: 7, nVorher: 8,
      Ws: Array(5).fill(7 * A.e3.get(s0).q), WsVorher: Array(5).fill(8 * A.e3.get(s0).q)}); }, 'Regel 2'],
    ['übernommene Schattensummen fehlen', X => { delete X.laeufe[s0].prot.protokoll[0].schatten.WsVorher; }, 'Regel 2'],
    ['übernommene Schattensummen ohne übernommene Besuche', X => { X.laeufe[s0].prot.protokoll[0].schatten.WsVorher = [0.1, 0, 0, 0, 0]; }, 'Regel 2'],
    ['Wiederholung mit anderen übernommenen Schattensummen', X => { const sc = X.wiederholungen[A.archiv.faelle[9].seed].prot.protokoll[0].schatten;
      Object.assign(sc, {N: 2, nVorher: 1, Ws: Array(5).fill(2 * sc.q), WsVorher: Array(5).fill(sc.q + 0.5)});
      const sa = X.laeufe[A.archiv.faelle[9].seed].prot.protokoll[0].schatten;
      Object.assign(sa, {N: 2, nVorher: 1, Ws: Array(5).fill(2 * sa.q), WsVorher: Array(5).fill(sa.q)}); }, 'Regel 5'],
    ['5 Ausfälle unter den Fehlaufgaben', X => ausfall(X, faelleFehl.slice(0, 5)), 'Regel 4'],
    ['Wiederholung KataGo anders', X => { X.wiederholungen[A.archiv.faelle[3].seed].kg.ohne.antwort.scoreLead += 0.01; }, 'Regel 5'],
    ['Wiederholung F2 anders', X => { X.wiederholungen[A.archiv.faelle[4].seed].prot.protokoll[0].schatten.nVorher = 1; }, 'Regel 5'],
    ['Wiederholung fehlt', X => { delete X.wiederholungen[A.archiv.faelle[5].seed]; }, 'Regel 5'],
    ['Wiederholung KataGo mit falscher Farbe und Zugnummer', X => { const k = X.wiederholungen[A.archiv.faelle[7].seed].kg.mit.antwort;
      k.currentPlayer = k.currentPlayer === 'B' ? 'W' : 'B'; k.turnNumber += 1; }, 'Regel 5'],
    ['ein Besuch und kein bester Zug in beiden Durchgängen', X => { const s = A.archiv.faelle[8].seed;
      for (const l of [X.laeufe[s], X.wiederholungen[s]]) Object.assign(l.kg.ohne.antwort, {visits: 1, ersterZug: null}); }, 'Regel 5'],
    ['Ausfall unter den ersten 20 (Wiederholung ohne Antwort)', X => { const s = A.archiv.faelle[6].seed; X.laeufe[s].kg.mit = {fehler: 'Frist'}; X.wiederholungen[s].kg.mit = {fehler: 'Frist'}; }, 'Regel 5']]) {
    const r = fall(mut);
    pruefe(!r.gueltig && r.gruende.some(g => g.startsWith(soll)), `${name}: ${soll} (${regeln(r)}: ${r.gruende[0]})`);
  }
  const vier = fall(X => ausfall(X, faelleFehl.slice(0, 4)));
  pruefe(vier.gueltig && vier.f1.fehl.ausfaelle === 4 && vier.ausfaelle.length === 4, '4 Ausfälle unter den Fehlaufgaben: gültig, berichtet');
  pruefe(!fall(X => ausfall(X, A.archiv.faelle.slice(20).filter(f => !A.e3.get(f.seed).gewinntMit).slice(0, 27).map(f => f.seed))).gueltig, '27 Ausfälle unter den berechtigten: ungültig');
  pruefe(sF > 0, 'Fehlaufgabe außerhalb der ersten 20 vorhanden');
});
test('Bericht an Attrappen: Lesarten F1 (vorn, hinten, nicht eingegrenzt, Ausfälle) und F2 (Term wirkt häufiger)', () => {
  const mit = (vornFehl, vornBer, mut) => {
    const A = attrappe();
    for (const f of A.archiv.faelle) {
      const fehl = A.e3.get(f.seed).gewinntMit, v = fehl ? vornFehl(f) : vornBer(f);
      A.laeufe[f.seed] = A.fall(f, v);
      if (A.wiederholungen[f.seed]) A.wiederholungen[f.seed] = A.fall(f, v);
    }
    if (mut) mut(A);
    A.opt.wiederholungen = A.wiederholungen;
    return U.auswerten(A.archiv, A.lauf3, A.laeufe, A.opt);
  };
  const vorn = mit(() => true, () => false);
  pruefe(vorn.gueltig && vorn.f1.lesart === 'Überwiegend gab die Engine Stellungen auf, in denen KataGo den Aufgebenden vorn sieht', 'F1 vorn: ' + vorn.f1.lesart);
  pruefeGleich(vorn.f1.vergleichLesart, 'KataGo sieht den Aufgebenden bei Fehlaufgaben häufiger vorn', 'F1 Vergleich');
  const hinten = mit(() => false, () => false);
  pruefeGleich(hinten.f1.lesart, 'Überwiegend sah KataGo den Aufgebenden an der Aufgabestellung hinten', 'F1 hinten');
  let i = 0;
  const halb = mit(() => (i++ % 2) === 0, () => false);
  pruefeGleich(halb.f1.lesart, 'nicht eingegrenzt', 'F1 halb vorn');
  /* Ausfälle, die die Lesart kippen: 54 vorn von 87 gültigen (untere Grenze 51,0 %), 4 Ausfälle; alle vorn 58/91 (53,0 %),
     alle hinten 54/91 (48,5 %) */
  let j = 0;
  const knapp = mit(() => (j++ < 54), () => false, X => {
    const fehl = X.archiv.faelle.filter(f => X.e3.get(f.seed).gewinntMit && X.archiv.faelle.indexOf(f) >= 20);
    for (const f of fehl.slice(-4)) X.laeufe[f.seed].kg.mit = {fehler: 'Frist'};
  });
  pruefe(knapp.gueltig && knapp.f1.lesartJeAnnahme.alleVorn !== knapp.f1.lesartJeAnnahme.alleHinten && knapp.f1.lesart === 'nicht eingegrenzt (Ausfälle)',
    'F1 mit Ausfällen: ' + JSON.stringify(knapp.f1.lesartJeAnnahme) + ' → ' + knapp.f1.lesart);
  /* F2: G1 hebt Q bei allen Fehlaufgaben über die Schwelle, bei keiner berechtigten */
  const f2 = mit(() => false, () => false, X => {
    for (const f of X.archiv.faelle) if (X.e3.get(f.seed).gewinntMit) for (const l of [X.laeufe[f.seed], X.wiederholungen[f.seed]].filter(Boolean)) {
      const s = l.prot.protokoll[0].schatten; s.Ws = [s.Ws[0], -0.5, s.Ws[0], s.Ws[0], s.Ws[0]];
    }
  });
  pruefe(f2.gueltig, 'F2-Attrappe gültig: ' + f2.gruende[0]);
  pruefeGleich(f2.f2.terme.map(t => t.lesart).join(' | '), 'Term wirkt bei Fehlaufgaben häufiger | kein Unterschied nachgewiesen | kein Unterschied nachgewiesen | kein Unterschied nachgewiesen', 'F2 Lesarten je Term');
  pruefe(f2.f2.terme[0].fehl.k === 91 && f2.f2.terme[0].ber.k === 0, 'G1 hebt bei 91 Fehlaufgaben, 0 berechtigten');
});
test('Bericht an Attrappen: „mit Komi 7,5 vorn, mit Komi 0 hinten“ je Gruppe und Farbe (Bug Hunt 19.12.2026, A-2)', () => {
  const A = attrappe();
  /* je Seed einmal festlegen und auch in der Wiederholung so setzen: vorn mit Komi 7,5 (Gewinnwahrscheinlichkeit 0,7 aus Sicht
     des Aufgebenden), hinten mit Komi 0 (0,3) */
  const setze = (f, l) => { const s = f.farbe === 'S' ? 1 : -1, w = p => s > 0 ? p : 1 - p;
    l.kg.mit.antwort.winrate = w(0.7); l.kg.mit.antwort.scoreLead = s * 2; l.kg.ohne.antwort.winrate = w(0.3); l.kg.ohne.antwort.scoreLead = -s * 2; };
  const setze50 = (f, l) => { const s = f.farbe === 'S' ? 1 : -1, w = p => s > 0 ? p : 1 - p;
    l.kg.mit.antwort.winrate = w(0.7); l.kg.mit.antwort.scoreLead = s * 2; l.kg.ohne.antwort.winrate = 0.5; l.kg.ohne.antwort.scoreLead = 0; };
  const fehlW = A.archiv.faelle.filter(f => A.e3.get(f.seed).gewinntMit && f.farbe === 'W').slice(0, 3);
  /* genau 0,5 ohne Komi zählt nicht als hinten (Review zu #553) */
  const fehl50 = A.archiv.faelle.filter(f => A.e3.get(f.seed).gewinntMit && f.farbe === 'W').slice(3, 5);
  for (const f of fehl50) for (const l of [A.laeufe[f.seed], A.wiederholungen[f.seed]].filter(Boolean)) setze50(f, l);
  const berW = A.archiv.faelle.filter(f => !A.e3.get(f.seed).gewinntMit && f.farbe === 'W').slice(0, 2);
  for (const f of [...fehlW, ...berW]) for (const l of [A.laeufe[f.seed], A.wiederholungen[f.seed]].filter(Boolean)) setze(f, l);
  const a = U.auswerten(A.archiv, A.lauf3, A.laeufe, A.opt);
  pruefe(a.gueltig, 'Attrappe gültig: ' + a.gruende.slice(0, 2).join(' | '));
  pruefeGleich(JSON.stringify(a.f1.beschreibend.vornMitHintenOhne), JSON.stringify({fehl: {S: 0, W: 3}, ber: {S: 0, W: 2}}), 'je Gruppe und Farbe gezählt');
  pruefe(U.bericht(a).includes('Mit Komi 7,5 vorn, mit Komi 0 hinten: Fehlaufgaben Schwarz 0, Weiß 3; berechtigte Aufgaben Schwarz 0, Weiß 2.'),
    'Berichtszeile nennt beide Gruppen getrennt');
  /* archivierte Ergebnisse im alten Format bleiben lesbar (Review zu #553) */
  for (const d of ['probe-lauf1', 'haupt-lauf2']) {
    const alt = JSON.parse(fs.readFileSync(path.join(wurzel, 'docs/daten/aufgabe-q-ursache', d, 'ergebnis.json'), 'utf8'));
    let text = null, fehler = null;
    try { text = U.bericht(alt); } catch (e) { fehler = e.message; }
    pruefe(text && /beide Gruppen zusammen Schwarz \d+, Weiß \d+ \(älteres Format\)/.test(text), `${d}: Bericht aus dem archivierten Ergebnis ${fehler || 'lesbar'}`);
  }
});
test('Bericht an Attrappen: Probe mit 5 Teilen gültig, mit anderer Teilezahl ungültig', () => {
  const A = attrappe('probe', 5), a = U.auswerten(A.archiv, A.lauf3, A.laeufe, A.opt);
  pruefe(a.gueltig && a.faelle === 20 && a.wiederholung.length === 20 && a.wiederholung.every(w => w.gleich), 'Probe gültig: ' + a.gruende.slice(0, 2).join(' | '));
  pruefe(/Probe gültig/.test(U.bericht(a)) && a.zeit.hauptRunnerStunden > 0, 'Bericht mit Hochrechnung');
  const B = attrappe('probe', 4);
  pruefe(!U.auswerten(B.archiv, B.lauf3, B.laeufe, B.opt).gueltig, 'Probe mit 4 Teilen ungültig');
});

/* ───── 10. Durchgängig ───── */
test('Durchgängig: echtes Harness von ec417085 über partie() und katago() (Attrappe) in Dateien, ladeFall() und Bericht', () => {
  if (!vorbereitet()) return SKIP;
  /* kürzester Fall des Archivs (68 Züge), nicht unter den ersten 20; mit 120 Simulationen wie im Lauf */
  const {faelle} = AQ.liesArchiv(), f = faelle.slice(20).reduce((m, x) => x.zuege < m.zuege ? x : m);
  pruefeGleich(`${f.seed}/${f.zuege}`, '29600266/68', 'Fall: Seed 29600266, 68 Züge');
  const dir = path.join(ordner, 'durchgaengig'), commit = 'a'.repeat(40), vorher = process.env.GITHUB_SHA;
  process.env.GITHUB_SHA = commit;
  let status;
  try { status = U.partie(alt, f, dir, false); } finally { if (vorher === undefined) delete process.env.GITHUB_SHA; else process.env.GITHUB_SHA = vorher; }
  pruefeGleich(status, 0, 'Harness beendet');
  for (const art of ['ab', 'roh', 'prot', 'log', 'zeit']) pruefe(fs.existsSync(U.datei(dir, art, f.seed, false)), `Datei ${path.basename(U.datei(dir, art, f.seed, false))} geschrieben`);
  const kgAttrappe = path.join(ordner, 'katago-attrappe-voll.js');
  fs.writeFileSync(kgAttrappe, `#!/usr/bin/env node
const q = JSON.parse(require('fs').readFileSync(0, 'utf8').trim());
console.log(JSON.stringify({id: q.id, isDuringSearch: false, turnNumber: q.moves.length,
  rootInfo: {visits: 1000, winrate: 0.4, scoreLead: -1.5 + q.komi / 10, currentPlayer: q.moves.length % 2 ? 'W' : 'B'}, moveInfos: [{move: 'D4'}]}));
`);
  fs.chmodSync(kgAttrappe, 0o755);
  U.katago(f, dir, false, {katago: kgAttrappe, modell: 'netz'});
  pruefe(fs.existsSync(U.datei(dir, 'kg', f.seed, false)), 'KataGo-Datei geschrieben');
  const l = U.ladeFall(dir, f.seed, false);
  pruefe(!l.fehler && l.roh && l.prot && l.kg && l.zeit, 'ladeFall findet alle Dateien: ' + (l.fehler || 'ok'));
  const ev = l.roh.ereignisse;
  pruefe(ev.length === f.zuege + 1 && ev[f.zuege].idx === -1 && ev[f.zuege].farbe === f.farbe && l.roh.zuege === f.zuege,
    `Harness: ${f.zuege} Züge und die Aufgabe als eigenes Ereignis (${ev.length} Ereignisse)`);
  const A = attrappe();
  A.laeufe[f.seed] = l;
  A.opt.commit = commit;
  const a = U.auswerten(A.archiv, A.lauf3, A.laeufe, A.opt), e = a.ergebnisse.find(x => x.seed === f.seed);
  pruefe(a.gueltig, 'Bericht gültig mit dem echten Fall: ' + a.gruende.slice(0, 3).join(' | '));
  pruefe(e && e.Q && e.Q[0] === e.q && e.q === A.e3.get(f.seed).q, `Q bitgleich mit Lauf 3 und G0 exakt (${e && e.q})`);
  pruefe(e && e.kg && !e.ausfall && e.N >= 1 && e.Q.every(Number.isFinite), 'F1 und F2 des echten Falls ausgewertet');
  /* Gegenprobe: dieselben Dateien, aber eine Prüfung der Aufgabe als gewöhnlicher Zug schlägt an */
  const B = attrappe(), l2 = U.ladeFall(dir, f.seed, false);
  l2.roh.ereignisse.pop();
  B.laeufe[f.seed] = l2; B.opt.commit = commit;
  pruefe(!U.auswerten(B.archiv, B.lauf3, B.laeufe, B.opt).gueltig, 'ohne Aufgabeereignis ungültig');
});

laufeTests('Ursache der Fehlaufgaben nach Q: Werkzeug, Messmittel, Bericht').then(ok => process.exit(ok ? 0 : 1));
