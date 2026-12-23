// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Aufgabebremse: Verhindert die Zählvorschau Fehlaufgaben, und besser als bloßes Abwarten? (docs/aufgabebremse-vorabfestlegung.md)
   Archivrechnung an den 622 Q-Aufgaben aus docs/daten/aufgabe-q/haupt-lauf3. Keine neue Partie, keine Änderung am Spiel.

   Jede fällige Aufgabe beider Farben steht mit Zug, Farbe und Serie im Protokoll; danach wurde der schon berechnete Zug gespielt. Eine Bremse,
   die die Serie weiterlaufen lässt, erzeugt bis zu ihrer Aufgabe also genau die archivierte Partie (§3).

   Aufruf (Rechnung nur nach Go, nur in GitHub Actions):
     node auswertung/aufgabebremse/lauf.js bericht --commit <40 Hex> --aus <Ordner>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const {spawnSync} = require('child_process');

const WURZEL = path.join(__dirname, '..', '..');
const STAND = 'ec417085a1f5f9ed5911099210384cfacdb950e5';
const SHA_INDEX = '05a04a9a4041b1eea307c3bd7af4322eba44e96b4d0197a901ed38470d505ede';
const EINGABEN = {
  rohdaten: ['docs/daten/aufgabe-q/haupt-lauf3/rohdaten.tar.gz', 'f5d322927791c81f06fc6a756e470fe616ea0cd86745940a7aa295c88884096a'],
  ergebnis: ['docs/daten/aufgabe-q/haupt-lauf3/ergebnis.json', 'abeb5e1640ec79c8a49b835cc7636afb59e991cd9258b9359ab85770faf43e1a'],
  ursache:  ['docs/daten/aufgabe-q-ursache/haupt-lauf2/ergebnis.json', 'ac33649df9b0f744db24acf5f6a9bd20151a6a047ba9f4ba914febb68a344fc5']
};
const SOLL = {faelle: 622, falsch: 91};
const KOMI = 7.5, SERIE_HEUTE = 5, BUDGET = 30, LANG = 60, ALPHA = 0.05, INSTABIL = 10;
const GRENZEN = Array.from({length: 11}, (_, i) => 5 * i);   /* M = 0, 5, …, 50 */
const N = 361;
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

/* ── Regeln (§4). Eine Regel sagt zu einem fälligen Q-Eintrag, ob jetzt aufgegeben wird. ── */
const bremse = M => ({art: 'bremse', wert: M, name: `B(${M})`, q: e => e.vorschau <= -M});
const bremseRoh = M => ({art: 'bremseRoh', wert: M, name: `R(${M})`, q: e => e.roh <= -M});
const warten = k => ({art: 'warten', wert: k, name: k === Infinity ? 'W(∞)' : `W(${k})`, q: e => e.serie >= k});
const HEUTE = warten(SERIE_HEUTE);
/* Kontrolle: weder Q noch Stelle S gibt auf */
const NIE = {art: 'nie', wert: null, name: 'ohne jede Aufgabe', q: () => false, ohneS: true};

/* Ende einer Partie unter einer Regel. partie = {seed, farbe, gewinner, zuege, eintraege: [{mc, farbe, stelle, serie, vorschau, roh}]},
   vorschau und roh mit Komi aus Sicht der Farbe des Eintrags. Es zählt die erste Aufgabe, gleich welcher Seite. Stelle S gilt nach
   heutigem Stand (resignKomi 1): nur bei Rückstand auch mit Komi nach der Rohfläche. */
function ende(partie, regel) {
  const start = partie.eintraege[0].mc;
  for (const e of partie.eintraege) {
    if (e.stelle === 'S' ? (!regel.ohneS && e.roh < 0) : regel.q(e))
      return {art: e.stelle, farbe: e.farbe, falsch: e.farbe === partie.gewinner, mehr: e.mc - start};
  }
  return {art: 'ausgespielt', farbe: null, falsch: false, mehr: partie.zuege - start};
}
const berechtigt = p => p.farbe !== p.gewinner;

/* ── Maße (§5) ──────────────────────────────────────────────────────────── */
function perzentil90(a) { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.ceil(9 * s.length / 10) - 1] : null; }
function quantil(a, q) {   /* linear zwischen den Rängen; nur beschreibend (Median, Quartile) */
  const s = [...a].sort((x, y) => x - y); if (!s.length) return null;
  const h = (s.length - 1) * q, u = Math.floor(h); return s[u] + (h - u) * ((s[u + 1] === undefined ? s[u] : s[u + 1]) - s[u]);
}
/* paare: [{partie, e}] mit e = ende(partie, …) */
function masse(paare) {
  const kosten = paare.filter(x => berechtigt(x.partie)).map(x => x.e.mehr), summe = kosten.reduce((s, v) => s + v, 0);
  return {n: paare.length, falsch: paare.filter(x => x.e.falsch).length, berechtigte: kosten.length, summe,
    mittel: kosten.length ? summe / kosten.length : null, imBudget: kosten.length > 0 && summe <= BUDGET * kosten.length,   /* ohne Rundung */
    median: quantil(kosten, 0.5), q1: quantil(kosten, 0.25), q3: quantil(kosten, 0.75), p90: perzentil90(kosten), lang: kosten.filter(v => v > LANG).length,
    ausgespielt: paare.filter(x => x.e.art === 'ausgespielt').length,
    falschGegner: paare.filter(x => x.e.falsch && x.e.farbe !== x.partie.farbe).length};
}
const unter = (partien, regel) => partien.map(p => ({partie: p, e: ende(p, regel)}));

/* ── Auswahl (§6): im Budget, wenigste falsche Enden, bei Gleichstand der kleinere Wert ── */
function auswahl(partien, regeln) {
  let best = null;
  for (const r of [...regeln].sort((a, b) => a.wert - b.wert)) {
    const m = masse(unter(partien, r));
    if (m.imBudget && (!best || m.falsch < best.masse.falsch)) best = {regel: r, masse: m};
  }
  return best;
}

/* Exakter McNemar-Test, zweiseitig: nur = Partien, in denen nur die erste Seite ein falsches Ende hat */
function mcnemar(nurA, nurB) {
  const n = nurA + nurB, k = Math.max(nurA, nurB);
  if (!n) return 1;
  let lc = 0, s = 0;
  for (let i = 0; i <= n; i++) { if (i) lc += Math.log((n - i + 1) / i); if (i >= k) s += Math.exp(lc - n * Math.LN2); }
  return Math.min(1, 2 * s);
}
function vergleich(paareA, paareB) {   /* A soll weniger falsche Enden haben als B */
  let nurA = 0, nurB = 0;
  paareA.forEach((x, i) => { const y = paareB[i]; if (x.partie !== y.partie) throw new Error('Paarung verletzt'); if (x.e.falsch && !y.e.falsch) nurA++; if (!x.e.falsch && y.e.falsch) nurB++; });
  return {nurA, nurB, p: mcnemar(nurA, nurB)};
}

/* ── Prüfung mit vertauschten Hälften und Urteil (§6, §7) ───────────────── */
function kreuz(partien, regeln) {
  const h = {gerade: partien.filter(p => p.seed % 2 === 0), ungerade: partien.filter(p => p.seed % 2 !== 0)};
  const wahl = {gerade: auswahl(h.gerade, regeln), ungerade: auswahl(h.ungerade, regeln)};
  if (!wahl.gerade || !wahl.ungerade) return {wahl, paare: null, gesamt: null, haelften: null};
  const fuer = p => (p.seed % 2 === 0 ? wahl.ungerade : wahl.gerade).regel;   /* Wert aus der anderen Hälfte */
  const paare = partien.map(p => ({partie: p, e: ende(p, fuer(p))}));
  return {wahl, paare, gesamt: masse(paare),
    haelften: {gerade: masse(paare.filter(x => x.partie.seed % 2 === 0)), ungerade: masse(paare.filter(x => x.partie.seed % 2 !== 0))}};
}
const ZUSATZ = 'Vergleich kostenmäßig eingeschränkt';
function urteil(partien) {
  const serien = partien.flatMap(p => p.eintraege.filter(e => e.stelle === 'Q').map(e => e.serie)), maxSerie = serien.reduce((m, v) => Math.max(m, v), SERIE_HEUTE);
  const wRegeln = [...Array.from({length: maxSerie - SERIE_HEUTE + 1}, (_, i) => warten(SERIE_HEUTE + i)), warten(Infinity)];
  const heute = unter(partien, HEUTE), B = kreuz(partien, GRENZEN.map(bremse)), W = kreuz(partien, wRegeln);
  const aus = {heute: masse(heute), bremse: B, warten: W, wRegeln, maxSerie};
  if (!B.gesamt) return {...aus, kriterien: {kosten: false, wirkung: null, vorteil: null}, tests: null, zusatz: false, urteil: 'Zu teuer',
    grund: `kein zulässiges M in der Auswahlhälfte ${['gerade', 'ungerade'].filter(x => !B.wahl[x]).join(' und ')}`};
  const tH = vergleich(B.paare, heute), tW = vergleich(B.paare, W.paare), b = B.gesamt.falsch;
  const kosten = B.gesamt.imBudget;
  const wirkung = b < aus.heute.falsch && tH.p < ALPHA && 3 * b <= 2 * aus.heute.falsch;
  const vorteil = b < W.gesamt.falsch && tW.p < ALPHA;
  const u = !kosten ? 'Zu teuer' : !wirkung ? 'Keine ausreichende Wirkung' : !vorteil ? 'Kein Vorteil gegenüber Abwarten' : 'Hinweis: Die Vorschau trennt besser als Abwarten';
  return {...aus, kriterien: {kosten, wirkung, vorteil}, tests: {heute: tH, warten: tW}, zusatz: !W.gesamt.imBudget, urteil: u,
    grund: kosten ? null : 'Aufwand der Bremse im Prüfergebnis über dem Budget'};
}

/* ── Archiv lesen und jede Partie nachspielen (§8) ──────────────────────── */
/* Liest die Eingaben. quellen: {rohdaten, ergebnis, ursache} als Pfade; Fehler kommen als Gründe der Regel 1 zurück. */
function liesEingaben(quellen = Object.fromEntries(Object.entries(EINGABEN).map(([k, v]) => [k, path.join(WURZEL, v[0])]))) {
  const gruende = [], sha = {}, roh = {};
  for (const [k, [, soll]] of Object.entries(EINGABEN)) {
    try { roh[k] = fs.readFileSync(quellen[k]); sha[k] = sha256(roh[k]); if (sha[k] !== soll) gruende.push(`Regel 1: ${k}: SHA-256 ${sha[k]} statt ${soll}`); }
    catch (e) { gruende.push(`Regel 1: ${k} fehlt (${e.code || e.message})`); }
  }
  const json = k => { try { return JSON.parse(roh[k].toString('utf8')); } catch (e) { if (roh[k]) gruende.push(`Regel 1: ${k} unlesbar`); return null; } };
  const ergebnis = json('ergebnis'), ursache = json('ursache'), laeufe = {};
  if (roh.rohdaten) {
    const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabebremse-'));
    try {
      const r = spawnSync('tar', ['-xzf', quellen.rohdaten, '-C', ordner], {encoding: 'utf8'});
      if (r.status !== 0) gruende.push('Regel 1: rohdaten nicht entpackbar');
      for (const e of (ergebnis && ergebnis.ergebnisse) || []) try {
        const zeilen = fs.readFileSync(path.join(ordner, 'stand', `roh-${e.seed}.jsonl`), 'utf8').split('\n').filter(Boolean);
        if (zeilen.length !== 1) throw new Error('eine Partie je Datei erwartet');
        laeufe[e.seed] = {roh: JSON.parse(zeilen[0]), prot: JSON.parse(fs.readFileSync(path.join(ordner, 'stand', `prot-${e.seed}.json`), 'utf8'))};
      } catch (x) { laeufe[e.seed] = {fehler: x.code || x.message}; }
    } finally { fs.rmSync(ordner, {recursive: true, force: true}); }
  }
  return {gruende, sha, ergebnis, ursache, laeufe};
}
const FARBE = {S: 1, W: 2};
/* Aufgaberegel der Engine auf ec417085 (Standardwerte), an der das Protokoll nachgerechnet wird; der Test setzt andere Werte ein */
const ENGINE = {resignQ: 0.95, resignMinMoves: 60, resignStreak: SERIE_HEUTE, resignAllDeadStreak: 3};
/* Rechnet die Q-Serie einer Farbe aus den Q-Werten der Zugfolge nach, unabhängig vom Protokoll. Ein Stein mit Q ≤ −resignQ ab Zug
   resignMinMoves verlängert sie, jeder andere Stein setzt sie auf 0, ein Pass lässt sie stehen. Die Zugfolge führt Q auf zwei Stellen gerundet:
   Nur bei genau −resignQ ist offen, ob die Schwelle erreicht war. Deshalb führt die Prüfung alle möglichen Serien mit; ein Eintrag im Protokoll
   legt sie wieder fest. Die zurückgegebene Funktion prüft einen Stein und liefert null oder den Grund. */
function serienPruefer(regel) {
  let moeglich = new Set([0]);
  return (zug, q, eintrag) => {
    const neu = new Set(), offen = Math.abs(q + regel.resignQ) < 0.005, darf = zug >= regel.resignMinMoves;
    if (eintrag) {
      if (!darf || !Number.isFinite(eintrag.q) || !(eintrag.q <= -regel.resignQ) || Math.abs(+eintrag.q.toFixed(2) - q) > 1e-9) return `Q ${eintrag.q} passt nicht zur Zugfolge (Q ${q}) oder zur Aufgaberegel`;
      if (eintrag.serie < regel.resignStreak || !moeglich.has(eintrag.serie - 1)) return `Serie ${eintrag.serie}, nach der Zugfolge ${[...moeglich].map(s => s + 1).join(' oder ')}`;
      neu.add(eintrag.serie);
    } else for (const s of moeglich) {
      if (darf && (offen || q < -regel.resignQ) && s + 1 < regel.resignStreak) neu.add(s + 1);
      if (!darf || offen || q > -regel.resignQ) neu.add(0);
    }
    if (!neu.size) return `fällige Aufgabe fehlt im Protokoll (Q ${q}, Serie ${[...moeglich].map(s => s + 1).join(' oder ')})`;
    moeglich = neu; return null;
  };
}
/* Eine Partie: nachspielen, Protokoll zuordnen und nachrechnen, Vorschau und Rohfläche je Eintrag. Rückgabe {partie, gruende, eintraege}. */
function pruefePartie(E, e, lauf, engine = ENGINE) {
  const gruende = [], wer = `Seed ${e.seed}`, regel = (n, t) => { gruende.push(`Regel ${n}: ${wer}: ${t}`); };
  if (!lauf || lauf.fehler) { regel(1, `Rohdaten fehlen oder sind unlesbar (${lauf ? lauf.fehler : 'kein Lauf'})`); return {partie: null, gruende}; }
  const folge = lauf.roh.ereignisse || [], prot = lauf.prot, zuege = folge.length;
  if (lauf.roh.seed !== e.seed) regel(1, `Rohdaten tragen Seed ${lauf.roh.seed}`);
  if (!e.gnu || !Number.isFinite(e.gnu.mit) || e.gnu.mit === 0) { regel(1, 'Urteil von GNU Go fehlt'); return {partie: null, gruende}; }
  const gewinner = e.gnu.mit > 0 ? 'S' : 'W';
  if ((gewinner === e.farbe) !== e.gewinntMit) regel(1, 'gewinntMit passt nicht zum Stand von GNU Go');
  if (zuege !== lauf.roh.zuege || zuege !== e.zuege) regel(2, `Zugzahl ${zuege} passt nicht zu ${lauf.roh.zuege} und ${e.zuege}`);
  if (!(zuege >= 2 && folge[zuege - 1].idx === -1 && folge[zuege - 2].idx === -1)) regel(2, 'Fortsetzung endet nicht mit zwei Pässen');
  /* Protokoll */
  if (!Array.isArray(prot) || !prot.length) { regel(3, 'kein Protokolleintrag'); return {partie: null, gruende}; }
  const p0 = prot[0];
  if (p0.stelle !== 'Q' || p0.mc !== e.aufgabezug || p0.farbe !== FARBE[e.farbe] || p0.q !== e.q || p0.serie !== SERIE_HEUTE)
    regel(3, `erster Eintrag ${JSON.stringify({stelle: p0.stelle, mc: p0.mc, farbe: p0.farbe, q: p0.q, serie: p0.serie})} ist nicht die ursprüngliche Aufgabe`);
  prot.forEach((x, i) => {
    const z = folge[x.mc], wo = `Eintrag ${i + 1} (Zug ${x.mc})`;
    if (x.stelle !== 'Q' && x.stelle !== 'S') regel(3, `${wo}: Stelle ${x.stelle}`);
    if (i && !(x.mc > prot[i - 1].mc)) regel(3, `${wo}: Reihenfolge`);
    if (!z || FARBE[z.farbe] !== x.farbe) regel(3, `${wo}: Farbe ${x.farbe} ist nicht am Zug`);
    else if ((x.stelle === 'Q') !== (z.idx >= 0)) regel(3, `${wo}: Stelle ${x.stelle} passt nicht zum gespielten ${z.idx >= 0 ? 'Stein' : 'Pass'}`);
  });
  /* Nachspielen */
  const board = new Uint8Array(N), hist = new E.Stellungsgeschichte(), caps = {1: 0, 2: 0}, beiZug = new Map(prot.map(x => [x.mc, x])), eintraege = [];
  hist.add(E.computeZobrist(board), board);
  /* Das Protokoll muss genau die Aufgaben enthalten, die nach der Zugfolge fällig waren (Review zu #572). Je Farbe endet die Prüfung mit dem
     ersten Fehler, danach wäre jede Serie falsch. */
  const serie = {1: serienPruefer(engine), 2: serienPruefer(engine)}, tot = {1: 0, 2: 0};
  let ko = null, k = 0;
  for (; k < zuege; k++) {
    const x = beiZug.get(k), farbe = 1 + k % 2, idx = folge[k].idx, qZug = folge[k].q;
    if (FARBE[folge[k].farbe] !== farbe || folge[k].zug !== k + 1) { regel(2, `Zug ${k + 1}: Farbe oder Zugnummer passt nicht zur Reihenfolge`); break; }
    if (!Number.isInteger(idx) || idx < -1 || idx >= N) { regel(2, `Zug ${k + 1}: ungültiger Punkt ${idx}`); break; }
    if (k >= 2 && folge[k - 1].idx === -1 && folge[k - 2].idx === -1) { regel(2, `Zug ${k + 1}: Partie geht nach zwei Pässen weiter`); break; }
    const legal = E.getLegalMoves(board, farbe, hist, ko);
    if (idx >= 0) {
      tot[farbe] = 0;
      if (!Number.isFinite(qZug)) { regel(2, `Zug ${k + 1}: Stein ohne Q`); break; }
      const grund = serie[farbe] && serie[farbe](k, qZug, x && x.stelle === 'Q' ? x : null);
      if (grund) { regel(3, `Zug ${k}, ${folge[k].farbe}: ${grund}`); serie[farbe] = null; }
    } else {
      /* Stelle S: alle legalen Züge todgeboren, so oft in Folge, und Rückstand nach der Rohfläche ohne Komi (Regel auf ec417085). Ohne legalen
         Zug passt die Engine sofort: Die Serie bleibt stehen, eine Aufgabe ist nicht fällig (Review zu #572). */
      if (legal.length) { const ep = E.bensonClassify(board); tot[farbe] = legal.every(m => E._bnBornDead[farbe][m.idx] === ep) ? tot[farbe] + 1 : 0; }
      const faellig = legal.length > 0 && tot[farbe] >= engine.resignAllDeadStreak && k >= engine.resignMinMoves && E.estimateArea(board, farbe) < E.estimateArea(board, 3 - farbe);
      if (faellig && !(x && x.stelle === 'S' && x.serie === tot[farbe])) regel(3, `Zug ${k}, ${folge[k].farbe}: fällige Aufgabe an Stelle S (Serie ${tot[farbe]}) fehlt im Protokoll oder trägt eine andere Serie`);
      if (!faellig && x && x.stelle === 'S') regel(3, `Zug ${k}, ${folge[k].farbe}: Aufgabe an Stelle S war nicht fällig`);
    }
    if (x) {
      const s = farbe === 1 ? 1 : -1, v = E.zaehlVorschau(board, KOMI, {modus: 'flaeche', gefangen: {...caps}}).mitSchaetzung.stand;
      const roh = s * (E.estimateArea(board, 1) - E.estimateArea(board, 2) - KOMI);
      if (!Number.isFinite(v) || !Number.isFinite(roh)) regel(6, `Zug ${k}: Vorschau ${v}, Rohfläche ${roh}`);
      eintraege.push({mc: x.mc, farbe: folge[k].farbe, stelle: x.stelle, serie: x.serie, vorschau: s * v, roh});
    }
    if (idx < 0) { ko = null; continue; }
    if (!legal.some(m => m.idx === idx)) { regel(2, `Zug ${k + 1} ist nicht legal`); break; }
    board[idx] = farbe;
    const n = E.removeDeadGroups(board, 3 - farbe, idx);
    caps[farbe] += n; ko = E.koNachZug(board, idx, n); hist.add(E.computeZobrist(board), board);
  }
  /* nur nach vollständigem Nachspielen; nach einem Abbruch steht der Grund schon da */
  if (k === zuege && sha256(Buffer.from(board.buffer, board.byteOffset, N)) !== lauf.roh.final_board_hash) regel(2, 'Endbrett-Hash weicht ab');
  if (eintraege.length && !(e.vorschau && eintraege[0].vorschau === e.vorschau.mit)) regel(4, `Vorschau ${eintraege[0].vorschau} statt ${e.vorschau ? e.vorschau.mit : 'fehlend'}`);
  return {partie: gruende.length ? null : {seed: e.seed, farbe: e.farbe, gewinner, zuege, nurDurchKomi: !!e.nurDurchKomi, eintraege}, gruende, eintraege};
}
/* Kontrollen der Regel 5 */
function kontrollen(partien, archivFalsch) {
  const g = [], h = unter(partien, HEUTE), falsch = h.filter(x => x.e.falsch).map(x => x.partie.seed), soll = [...archivFalsch].sort((a, b) => a - b);
  if (JSON.stringify(falsch.sort((a, b) => a - b)) !== JSON.stringify(soll)) g.push(`Regel 5: W(5) ergibt ${falsch.length} falsche Enden statt der ${soll.length} des Archivs`);
  if (h.some(x => x.e.mehr !== 0)) g.push('Regel 5: W(5) hat Aufwand über 0');
  const nie = unter(partien, NIE);
  if (nie.some(x => x.e.falsch || x.e.art !== 'ausgespielt')) g.push('Regel 5: ohne jede Aufgabe gibt es ein falsches Ende');
  return g;
}

/* ── Auswertung ─────────────────────────────────────────────────────────── */
function auswerten(E, ein, opt) {
  const soll = opt.soll || SOLL, gruende = [...ein.gruende], partien = [];
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) gruende.push('Regel 1: Commit des Werkzeugs keine volle SHA');
  if (opt.indexSha !== SHA_INDEX) gruende.push('Regel 1: index.html von ec417085 fehlt oder ihre SHA-256 weicht ab');
  const alle = (ein.ergebnis && ein.ergebnis.ergebnisse) || [], archivFalsch = alle.filter(e => e.gewinntMit).map(e => e.seed);
  if (!ein.ergebnis || ein.ergebnis.gueltig !== true) gruende.push('Regel 1: ergebnis.json fehlt oder ist nicht gültig');
  if (alle.length !== soll.faelle || archivFalsch.length !== soll.falsch || new Set(alle.map(e => e.seed)).size !== alle.length)
    gruende.push(`Regel 1: ${alle.length} Partien mit ${archivFalsch.length} Fehlaufgaben statt ${soll.faelle} mit ${soll.falsch}`);
  const kg = new Map(((ein.ursache && ein.ursache.ergebnisse) || []).map(e => [e.seed, e]));
  for (const e of alle) {
    const k = kg.get(e.seed);
    if (!k || !k.kg || typeof k.kg.vorn !== 'boolean' || (k.gruppe === 'fehl') !== e.gewinntMit) gruende.push(`Regel 1: Seed ${e.seed}: Eintrag der Ursachen-Untersuchung fehlt oder passt nicht`);
    if (!E) continue;
    const r = pruefePartie(E, e, ein.laeufe[e.seed]);
    gruende.push(...r.gruende); if (r.partie) partien.push(r.partie);
  }
  if (partien.length === alle.length && partien.length) gruende.push(...kontrollen(partien, archivFalsch));
  const kopf = {gueltig: !gruende.length, gruende, commit: opt.commit, stand: STAND, sha: ein.sha, sharedGleich: opt.sharedGleich, partien: partien.length};
  if (gruende.length) return {...kopf, u: null, beschreibend: null, daten: partien};
  return {...kopf, u: urteil(partien), beschreibend: beschreibe(partien, kg), daten: partien};
}
function beschreibe(partien, kg) {
  const fehl = partien.filter(p => !berechtigt(p)), ber = partien.filter(berechtigt), maxS = Math.max(...partien.flatMap(p => p.eintraege.filter(e => e.stelle === 'Q').map(e => e.serie)));
  const kat = a => a.filter(p => kg.get(p.seed).kg.vorn).length, gesperrt = (a, M) => a.filter(p => !bremse(M).q(p.eintraege[0])).length;
  const R = kreuz(partien, GRENZEN.map(bremseRoh));
  return {
    jeM: GRENZEN.map(M => ({M, ...masse(unter(partien, bremse(M)))})),
    jeK: [...Array.from({length: maxS - SERIE_HEUTE + 1}, (_, i) => SERIE_HEUTE + i), Infinity].map(k => ({k: k === Infinity ? '∞' : k, ...masse(unter(partien, warten(k)))})),
    erste: {fehl: fehl.length, ber: ber.length, katago: {fehl: kat(fehl), ber: kat(ber)}, jeM: GRENZEN.map(M => ({M, fehl: gesperrt(fehl, M), ber: gesperrt(ber, M)}))},
    rohflaeche: {wahl: {gerade: R.wahl.gerade && R.wahl.gerade.regel.wert, ungerade: R.wahl.ungerade && R.wahl.ungerade.regel.wert}, gesamt: R.gesamt},
    stelleS: partien.reduce((s, p) => s + p.eintraege.filter(e => e.stelle === 'S').length, 0),
    eintraege: partien.reduce((s, p) => s + p.eintraege.length, 0)
  };
}
/* Untergruppen im Prüfergebnis: Farbe des ursprünglich Aufgebenden und die nur durch Komi gewonnenen */
function gruppen(u) {
  const verf = [['heute', null], ['Bremse', u.bremse.paare], ['Abwarten', u.warten.paare]];
  return [['Schwarz', p => p.farbe === 'S'], ['Weiß', p => p.farbe === 'W'], ['nur durch Komi gewonnen', p => p.nurDurchKomi]].map(([name, f]) => ({name,
    ...Object.fromEntries(verf.map(([v, paare]) => [v, v === 'heute' ? masse(u.warten.paare.filter(x => f(x.partie)).map(x => ({partie: x.partie, e: ende(x.partie, HEUTE)}))) : paare ? masse(paare.filter(x => f(x.partie))) : null]))}));
}

/* ── Bericht ────────────────────────────────────────────────────────────── */
const z = (x, st = 1) => x === null || x === undefined ? '–' : Number.isInteger(x) ? String(x) : x.toFixed(st).replace('.', ',');
const pw = p => `p = ${p < 0.0001 ? p.toExponential(1).replace('.', ',') : p.toFixed(4).replace('.', ',')} (explorativ)`;
const anteil = m => m.berechtigte ? `${m.lang} von ${m.berechtigte} (${(100 * m.lang / m.berechtigte).toFixed(1).replace('.', ',')} %)` : '–';
/* Das Mittel mit zwei Stellen; liegt es gerundet auf der Grenze, sagt der Zusatz, auf welcher Seite */
const mittel = m => m.mittel === null ? '–' : m.mittel.toFixed(2).replace('.', ',') + (m.mittel.toFixed(2) === BUDGET.toFixed(2) && !m.imBudget ? ' (knapp darüber)' : '');
function bericht(a) {
  const L = ['# Aufgabebremse: Bericht', '', `Vorabfestlegung: docs/aufgabebremse-vorabfestlegung.md. Werkzeug-Commit \`${a.commit}\`, Messstand der Partien \`${a.stand}\`.`, ''];
  if (!a.gueltig) {
    L.push('## KEIN URTEIL', '', 'Die Rechnung ist ungültig (§8):', '', ...a.gruende.slice(0, 60).map(g => '- ' + g));
    if (a.gruende.length > 60) L.push(`- … und ${a.gruende.length - 60} weitere`);
    return L.join('\n') + '\n';
  }
  const u = a.u, k = u.kriterien, zus = u.zusatz ? ` (${ZUSATZ})` : '', jn = x => x === null ? 'nicht bestimmbar' : x ? 'erfüllt' : 'nicht erfüllt', wert = w => w ? w.regel.name : 'kein zulässiges M';
  L.push('## Urteil (explorativ)', '', `**${u.urteil}${zus}.**` + (u.grund ? ` Grund: ${u.grund}.` : ''), '',
    'Das Urteil entscheidet nur, ob sich der nächste Schritt lohnt. Es ist kein Nachweis (§7), und es ändert nichts am Spiel.', '',
    '| Kriterium | Ergebnis | Zahlen |', '|---|---|---|');
  const g = u.bremse.gesamt, w = u.warten.gesamt, h = u.heute;
  L.push(`| Kosten (höchstens ${BUDGET} Halbzüge im Mittel) | ${jn(k.kosten)} | ${g ? mittel(g) : 'kein zulässiges M'} |`,
    `| Wirkung (gegen heute) | ${jn(k.wirkung)} | ${g ? `${g.falsch} statt ${h.falsch} falsche Enden; nur Bremse ${u.tests.heute.nurA}, nur heute ${u.tests.heute.nurB}; ${pw(u.tests.heute.p)}` : '–'} |`,
    `| Vorteil (gegen Abwarten) | ${jn(k.vorteil)}${zus} | ${g ? `${g.falsch} gegen ${w.falsch} falsche Enden; nur Bremse ${u.tests.warten.nurA}, nur Abwarten ${u.tests.warten.nurB}; ${pw(u.tests.warten.p)}; Aufwand ${mittel(g)} gegen ${mittel(w)}` : '–'} |`, '');
  L.push('## Prüfergebnis', '', 'Jede Hälfte wird mit dem Wert geprüft, der in der anderen gewählt wurde. Aufwand, 90. Perzentil und lange Partien: zusätzliche Halbzüge der berechtigten Aufgaben.', '',
    `| Verfahren | geprüft an | Wert | falsche Enden | Aufwand im Mittel | 90. Perzentil | mehr als ${LANG} Halbzüge | falsch durch Aufgabe des Gegners |`, '|---|---|---|---:|---:|---:|---:|---:|');
  const zeile = (n, wo, v, m) => L.push(m ? `| ${n} | ${wo} | ${v} | ${m.falsch} von ${m.n} | ${mittel(m)} | ${z(m.p90)} | ${anteil(m)} | ${m.falschGegner} |` : `| ${n} | ${wo} | ${v} | nicht bestimmbar | nicht bestimmbar | nicht bestimmbar | nicht bestimmbar | nicht bestimmbar |`);
  zeile('heute', 'allen', HEUTE.name, h);
  for (const [n, x] of [['Bremse', u.bremse], ['Abwarten', u.warten]]) {
    zeile(n, 'allen', '–', x.gesamt);
    zeile(n, 'geraden Seeds', wert(x.wahl.ungerade), x.haelften && x.haelften.gerade); zeile(n, 'ungeraden Seeds', wert(x.wahl.gerade), x.haelften && x.haelften.ungerade);
  }
  if (g) { const d = Math.abs(u.bremse.wahl.gerade.regel.wert - u.bremse.wahl.ungerade.regel.wert); L.push('', `Gewählte Grenzen: ${d} Punkte auseinander` + (d > INSTABIL ? ', die Auswahl ist **nicht stabil**.' : '.')); }
  L.push('', '### Untergruppen im Prüfergebnis, falsche Enden (beschreibend)', '', '| Gruppe | Partien | heute | Bremse | Abwarten |', '|---|---:|---:|---:|---:|',
    ...gruppen(u).map(x => `| ${x.name} | ${x.heute.n} | ${x.heute.falsch} | ${x.Bremse ? x.Bremse.falsch : 'nicht bestimmbar'} | ${x.Abwarten.falsch} |`));
  const b = a.beschreibend, tab = (sp, r) => `| ${sp} | ${r.falsch} | ${mittel(r)} | ${z(r.median)} [${z(r.q1)}; ${z(r.q3)}] | ${z(r.p90)} | ${anteil(r)} | ${r.ausgespielt} | ${r.falschGegner} |`;
  const kopfT = sp => ['', `| ${sp} | falsche Enden | Aufwand im Mittel | Median [Quartile] | 90. Perzentil | mehr als ${LANG} | ausgespielt | falsch durch Gegner |`, '|---:|---:|---:|---|---:|---:|---:|---:|'];
  L.push('', '## Alle 622 Partien je Wert (beschreibend, ohne Urteil)', '', 'Auswahl und Prüfung sind hier nicht getrennt.', ...kopfT('Bremse M'), ...b.jeM.map(r => tab(r.M, r)));
  const kurz = b.jeK.filter(r => r.k === '∞' || r.k <= 20 || r.k % 10 === 0);
  L.push(...kopfT('Abwarten k'), ...kurz.map(r => tab(r.k, r)), '', kurz.length < b.jeK.length ? 'Alle k stehen in `ergebnis.json`.' : '');
  L.push('', '## Nur die erste Aufgabestellung (beschreibend)', '', `| Bremse M | verhinderte Fehlaufgaben (von ${b.erste.fehl}) | gesperrte berechtigte (von ${b.erste.ber}) |`, '|---:|---:|---:|', ...b.erste.jeM.map(r => `| ${r.M} | ${r.fehl} | ${r.ber} |`),
    `| KataGo sieht den Aufgebenden vorn | ${b.erste.katago.fehl} | ${b.erste.katago.ber} |`);
  const r = b.rohflaeche;
  L.push('', '## Rohfläche mit Komi statt der Vorschau (beschreibend)', '', r.gesamt ? `Gewählte Grenzen: ${r.wahl.gerade} (gerade Seeds) und ${r.wahl.ungerade} (ungerade). Im Prüfergebnis ${r.gesamt.falsch} falsche Enden, Aufwand im Mittel ${mittel(r.gesamt)}, 90. Perzentil ${z(r.gesamt.p90)}, mehr als ${LANG} Halbzüge: ${anteil(r.gesamt)}.`
    : 'In mindestens einer Hälfte hält keine Grenze das Budget ein; kein Prüfergebnis.');
  L.push('', '## Material', '', `${a.partien} Partien, ${b.eintraege} fällige Aufgaben, davon ${b.stelleS} an Stelle S. Block \`shared-go-logic\` (mit der Zählvorschau) auf dem Messstand und in der \`index.html\` des Werkzeug-Commits: ${a.sharedGleich ? 'gleich' : '**verschieden**'}.`);
  return L.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}
/* Für ergebnis.json: ohne Funktionen und ohne die Partien (die stehen in eintraege.json.gz) */
function schlank(a) {
  const wahl = w => Object.fromEntries(Object.entries(w).map(([k, v]) => [k, v && {wert: v.regel.wert === Infinity ? '∞' : v.regel.wert, masse: v.masse}]));
  const verf = x => ({wahl: wahl(x.wahl), gesamt: x.gesamt, haelften: x.haelften});
  const {daten, u, ...rest} = a;
  return {...rest, urteil: u && {text: u.urteil, zusatz: u.zusatz ? ZUSATZ : null, explorativ: true, grund: u.grund, kriterien: u.kriterien, tests: u.tests, heute: u.heute, bremse: verf(u.bremse), warten: verf(u.warten), gruppen: gruppen(u)}};
}

/* index.html des Messstands per git show in eine Datei; null, wenn das Objekt fehlt */
function engineDatei(aus) {
  const r = spawnSync('git', ['show', `${STAND}:index.html`], {cwd: WURZEL, maxBuffer: 64 << 20});
  if (r.status !== 0) return null;
  fs.writeFileSync(aus, r.stdout); return {pfad: aus, sha: sha256(r.stdout), text: r.stdout.toString('utf8')};
}
const block = t => { const m = /<script id="shared-go-logic">([\s\S]*?)<\/script>/.exec(t); return m && m[1]; };

module.exports = {STAND, SHA_INDEX, EINGABEN, SOLL, BUDGET, LANG, GRENZEN, HEUTE, NIE, ZUSATZ, ENGINE, serienPruefer, bremse, bremseRoh, warten, ende, masse, perzentil90, quantil, unter, auswahl, mcnemar, vergleich, kreuz, urteil,
                  liesEingaben, pruefePartie, kontrollen, auswerten, beschreibe, bericht, schlank, engineDatei, block};

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2), o = {};
  for (let i = 0; i < rest.length; i += 2) o[String(rest[i]).replace(/^--/, '')] = rest[i + 1];
  if (cmd !== 'bericht' || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf: bericht --commit <40 Hex> --aus <Ordner>'); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'aufgabebremse-engine-')), datei = engineDatei(path.join(tmp, 'index.html'));
  const E = datei ? require(path.join(WURZEL, 'tests', 'rahmen.js')).ladeKI({htmlPfad: datei.pfad, mitNetz: false}) : null;
  const a = auswerten(E, liesEingaben(), {commit: o.commit, indexSha: datei && datei.sha, sharedGleich: !!datei && block(datei.text) === block(fs.readFileSync(path.join(WURZEL, 'index.html'), 'utf8'))});
  fs.mkdirSync(o.aus, {recursive: true});
  const md = bericht(a);
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), md);
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(schlank(a), null, 1) + '\n');
  fs.writeFileSync(path.join(o.aus, 'eintraege.json.gz'), zlib.gzipSync(JSON.stringify(a.daten)));
  fs.rmSync(tmp, {recursive: true, force: true});
  process.stdout.write(md);
  process.exit(a.gueltig ? 0 : 1);
}
