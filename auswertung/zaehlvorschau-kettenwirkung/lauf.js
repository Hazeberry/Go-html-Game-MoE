// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Kettenwirkung (docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md): Um wie viele Punkte ändert sich der angezeigte Flächenstand (Zeile „Mit Annahmen“
   der Zählvorschau), wenn auf demselben Brett genau eine Kette zwischen lebend und tot umgestuft wird? U_K = Stand(T') − Stand(T_App), Sicht Schwarz,
   U_K = −Δ_Kette (zaehlvorschau-todeserkennung-vorabfestlegung.md §5).

   Eingaben: die 119 Ketten der Untersuchung (81) und der Ausweitung (38) in 35 Stellungen; Brett und Tot-Liste von GNU Go aus den Stufe-C-Rohdaten.
   Prüfungen: P1 Anzeigebindung (Messkern gegen `zaehlVorschau` der index.html), P2 Zweitrechnung (eigener Zähler, exakte Gleichheit), P3 GNU Go als
   Schiedsrichter auf den bereinigten Brettern (Befund), P4 Referenzstand je Stellung (Befund), Reproduktion der Δ_Kette aus Lauf 1.
   Läuft nur in GitHub Actions und nur nach ausdrücklichem Go. Keine Partie, keine KI, keine Änderung am Spiel.

   Aufruf:  node auswertung/zaehlvorschau-kettenwirkung/lauf.js --html index.html --commit <40 Hex> --zip bericht.zip --daten <entpackte Stufe-C-Rohdaten>
              --untersuchung ergebnis.json --ausweitung ergebnis.json --lauf1 ergebnis.json --punkte ergebnis.json --gnugo <Pfad> --aus <Verzeichnis> */
'use strict';
const G = require('../zaehlung-mechanismus/gemeinsam.js');
const {fs, path, L, N, brettAus, sha256} = G;
const T = require('../zaehlvorschau-todeserkennung/lauf.js');
const Z = require('../endspiel/passregel-zaehldiagnose.js');
const F = require('../endspiel/passregel-fortsetzung.js');
const W = require('./zaehler.js');

const KOMI = 7.5;
/* Eingaben (§3) mit ihren SHA-256 */
const EINGABEN = {
  zip: ['Stufe-C-Rohdaten (bericht.zip)', '0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08'],
  untersuchung: ['Ergebnis der Untersuchung der Todeserkennung (ergebnis.json, 81 Ketten)', '6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012'],
  ausweitung: ['Ergebnis der Ausweitung (Lauf 2, ergebnis.json, 38 Ketten)', '50e2739d55b743a5e536ee3a55f30046f7333f91f121789b7cab09cd5f232729'],
  lauf1: ['Ergebnis der Zählvorschau-Untersuchung (Lauf 1, Δ_Kette)', 'f32c6c831be18dd778a451cb4cbde3b133e28093fa2ea67124325fbb2814f843'],
  punkte: ['zaehlung-punkte lauf1 ergebnis.json (Klassen der Abweichungen)', '28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a']
};
const ERWARTET = {ketten: 119, untersuchung: 81, ausweitung: 38, stellungen: 35};
/* Die zwei bekannten Referenzabweichungen (§6) */
const BEKANNT = ['alte PWA|m1.jsonl.gz|41|312', 'alte PWA|m1.jsonl.gz|206|341'];
const TEILE = ['Eingaben und Bretter', 'Kettenreproduktion', 'Anzeigebindung', 'Zweitrechnung', 'Reproduktion Lauf 1', 'Schiedsrichter'];
const NB = Array.from({length: N}, (_, i) => { const x = i % 19, y = Math.floor(i / 19), n = []; if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19); return n; });
const farbName = f => (f === 1 ? 'S' : 'W');
const gueltigesBrett = t => typeof t === 'string' && t.length === N && !/[^.XO]/.test(t);
const brettText = (board, tot) => Array.from(board, (c, i) => (tot.has(i) ? '.' : '.XO'[c])).join('');
const zuGtp = L.zuGtp, vonGtp = L.vonGtp;

function pruefeEingaben(opt) {
  return Object.entries(EINGABEN).map(([k, [name, soll]]) => {
    const p = opt[k];
    if (!p || !fs.existsSync(p)) return {name, soll, ist: null, ok: false};
    const ist = sha256(fs.readFileSync(p));
    return {name, soll, ist, ok: ist === soll};
  });
}

/* Ketten aus den Archiven in Reihenfolge des ersten Auftretens der Stellung; doppelte Ketten werden gemeldet */
function archivKetten(unt, aus) {
  const liste = [], doppelt = [], gesehen = new Set();
  for (const [quelle, e] of [['Untersuchung', unt], ['Ausweitung', aus]]) {
    for (const k of (e && e.ketten) || []) {
      const schl = k.einheit + '#' + k.ecke;
      if (gesehen.has(schl)) { doppelt.push(schl); continue; }
      gesehen.add(schl);
      liste.push({einheit: k.einheit, typ: k.typ, farbe: k.farbe, steine: k.steine, ecke: k.ecke, quelle, deltaArchiv: k.deltaKette});
    }
  }
  const einheiten = [...new Set(liste.map(k => k.einheit))];
  return {liste, doppelt, einheiten};
}

/* ── Rechnung (rein, ohne GNU Go) ───────────────────────────────────────── */
function auswerten(E, zeilen, daten, opt = {}) {
  const NBE = E.NEIGHBORS, ERW = opt.erwartet || ERWARTET;
  const out = {kopf: {commit: opt.commit, htmlSha256: opt.htmlSha256, komi: KOMI, wertung: 'flaeche', eingaben: opt.eingaben || []}};
  const g = Object.fromEntries(TEILE.map(t => [t, []]));
  for (const e of (opt.eingaben || [])) if (!e.ok) g['Eingaben und Bretter'].push(`Eingabe ${e.name}: SHA-256 ${e.ist || 'fehlt'} ≠ ${e.soll}`);
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) g['Eingaben und Bretter'].push('Commit ist keine volle 40-stellige SHA');
  const arch = archivKetten(daten.untersuchung, daten.ausweitung);
  const jeKey = new Map(zeilen.map(r => [r.schluessel, r]));
  for (const d of arch.doppelt) g['Kettenreproduktion'].push('Kette doppelt in den Archiven: ' + d);
  const nU = arch.liste.filter(k => k.quelle === 'Untersuchung').length, nA = arch.liste.filter(k => k.quelle === 'Ausweitung').length;
  if (nU !== ERW.untersuchung) g['Kettenreproduktion'].push(`Untersuchung: ${nU} statt ${ERW.untersuchung} Ketten`);
  if (nA !== ERW.ausweitung) g['Kettenreproduktion'].push(`Ausweitung: ${nA} statt ${ERW.ausweitung} Ketten`);
  if (arch.liste.length !== ERW.ketten) g['Kettenreproduktion'].push(`${arch.liste.length} statt ${ERW.ketten} Ketten`);
  if (arch.einheiten.length !== ERW.stellungen) g['Kettenreproduktion'].push(`${arch.einheiten.length} statt ${ERW.stellungen} Stellungen`);

  /* Lauf 1: Δ_Kette je Kette */
  const lauf1Je = new Map(((daten.lauf1 && daten.lauf1.ketten) || []).map(k => [k.einheit + '#' + k.ecke, k.deltaKette]));
  const punkteJe = new Map(((daten.punkte && daten.punkte.stellungen) || []).filter(s => s.wo === 'anfang').map(s => [s.schluessel, s]));
  const abwD = ((daten.lauf1 && daten.lauf1.auswirkung && daten.lauf1.auswirkung.abweichungD) || []).map(a => ({schluessel: a.schluessel, deltaGesKI: a.deltaGesKI, D: a.D}));

  const stellungen = [], ketten = [], rep = {abweichend: [], ausweitungAbweichend: []};
  for (const schl of arch.einheiten) {
    const r = jeKey.get(schl), da = r && r.diagnose && r.diagnose.anfang;
    if (!da || !gueltigesBrett(da.brett) || !Array.isArray(da.tote)) { g['Eingaben und Bretter'].push(`${schl}: Brett oder Tot-Liste (anfang) fehlt oder unlesbar`); continue; }
    const board = brettAus(da.brett), caps = {1: Number(da.gefangen && da.gefangen[1]) || 0, 2: Number(da.gefangen && da.gefangen[2]) || 0};
    const gnuTot = new Set(da.tote.map(vonGtp)), tot = E.toteSteineAmEnde(board), totApp = new Set();
    for (let i = 0; i < N; i++) if (tot[i]) totApp.add(i);
    const zb0 = L.zaehlbestandteile(board, caps, totApp, KOMI, NBE), standApp = zb0.flaeche.stand;
    /* P1 Anzeigebindung */
    const v = E.zaehlVorschau(board, KOMI, {modus: 'flaeche', gefangen: caps});
    const bewTot = new Set(); for (let i = 0; i < N; i++) if (v.bewiesenTot[i]) bewTot.add(i);
    const kernNur = L.zaehlbestandteile(board, caps, bewTot, KOMI, NBE).flaeche.stand;
    const p1 = {mit: {anzeige: v.mitSchaetzung.stand, kern: standApp, gleich: v.mitSchaetzung.stand === standApp}, nur: {anzeige: v.nurBewiesen.stand, kern: kernNur, gleich: v.nurBewiesen.stand === kernNur},
                bewiesenTotInTotApp: [...bewTot].every(p => totApp.has(p))};
    if (!p1.mit.gleich) g['Anzeigebindung'].push(`${schl}: Anzeige „Mit Annahmen“ ${p1.mit.anzeige} ≠ Messkern ${p1.mit.kern}`);
    if (!p1.nur.gleich) g['Anzeigebindung'].push(`${schl}: Anzeige „Nur Bewiesenes“ ${p1.nur.anzeige} ≠ Messkern ${p1.nur.kern}`);
    /* P4 Referenzstand */
    const standGnu = L.zaehlbestandteile(board, caps, gnuTot, KOMI, NBE).flaeche.stand, ref = da.flaecheFinalScore;
    const klasse = (() => { const s = punkteJe.get(schl); const w = s && s.wege && (s.wege.zugfolge || s.wege.belegung); return w && w.klassen ? w.klassen : null; })();
    const st = {schluessel: schl, kiFarbe: farbName(r.kiFarbe), standApp, standGnu, referenz: ref, differenz: standGnu - ref, bekannt: BEKANNT.includes(schl), klassenPunkte: klasse,
                anzeige: p1, ketten: 0};
    /* Ketten neu bestimmen und gegen das Archiv vergleichen */
    const t = T.typen(board, NBE, totApp, gnuTot);
    const neu = [...t.A.map(e => ({...e, typ: 'A'})), ...t.B.map(e => ({...e, typ: 'B'}))];
    const schluesselDe = e => `${e.typ}:${typeof e.farbe === 'number' ? farbName(e.farbe) : e.farbe}:${e.steine}:${typeof e.ecke === 'number' ? zuGtp(e.ecke) : e.ecke}`;
    const archSet = arch.liste.filter(k => k.einheit === schl), a1 = archSet.map(schluesselDe).sort().join(','), a2 = neu.map(schluesselDe).sort().join(',');
    if (a1 !== a2) g['Kettenreproduktion'].push(`${schl}: Ketten verschieden (Archiv ${a1} / neu ${a2})`);
    const {von, liste} = T.ketten(board, NBE);
    const sw = new Set(); for (const reg of zb0.regionen) if (reg.rand === 'SW') for (const p of reg.punkte) sw.add(p);
    for (const ak of archSet) {
      const e0 = vonGtp(ak.ecke), kette = liste[von[e0]];
      if (!kette || !board[e0]) { g['Kettenreproduktion'].push(`${schl} ${ak.ecke}: Stein steht nicht auf dem Brett`); continue; }
      const art = T.artVon(kette, totApp);
      const typOk = ak.typ === 'A' ? art === 'lebend' : art === 'tot';
      if (!typOk) { g['Kettenreproduktion'].push(`${schl} ${ak.ecke}: App-Status ${art} passt nicht zu Typ ${ak.typ}`); continue; }
      /* Messkern */
      const nach = new Set(totApp); for (const p of kette) { if (ak.typ === 'A') nach.add(p); else nach.delete(p); }
      const zb1 = L.zaehlbestandteile(board, caps, nach, KOMI, NBE);
      const u = zb1.flaeche.stand - standApp;
      const wk = []; for (let p = 0; p < N; p++) if (zb0.besitzer[p] !== zb1.besitzer[p]) wk.push(p);
      /* Zerlegung im Messkern: Steine (Schwarz − Weiß) und leere Punkte im Besitz einer Farbe (Schwarz − Weiß), nachher gegen vorher */
      const steinK = (zb1.steine[1] - zb1.steine[2]) - (zb0.steine[1] - zb0.steine[2]), gebietK = (zb1.gebiet[1] - zb1.gebiet[2]) - (zb0.gebiet[1] - zb0.gebiet[2]);
      /* Zweitrechnung */
      const zw = W.kettenwirkung(board, totApp, kette, ak.typ, KOMI);
      const wkZ = new Set(zw.wechsel), gleichWk = wk.length === wkZ.size && wk.every(p => wkZ.has(p));
      const gleichKarte = zb0.besitzer.every((x, i) => x === zw.karteVor[i]) && zb1.besitzer.every((x, i) => x === zw.karteNach[i]);
      const p2 = {u: zw.u, gleichU: zw.u === u, gleichWechsel: gleichWk, gleichKarte, erhalten: zw.erhalten, zerlegungGleichU: zw.zerlegungGleichU, gleichZerlegung: steinK === zw.steine && gebietK === zw.gebiet, steineGleichKette: zw.steineGleichKette, lokal: zw.lokal, standVor: zw.vor, standNach: zw.nach};
      const wo = `${schl} ${ak.ecke}`;
      if (!p2.gleichU) g['Zweitrechnung'].push(`${wo}: U_K ${u} (Messkern) ≠ ${zw.u} (Zweitrechnung)`);
      if (!gleichWk) g['Zweitrechnung'].push(`${wo}: Besitzwechselpunkte verschieden`);
      if (!gleichKarte) g['Zweitrechnung'].push(`${wo}: Besitzkarten verschieden`);
      if (!zw.erhalten) g['Zweitrechnung'].push(`${wo}: Punkte gehen nicht auf (Schwarz + Weiß + neutral ≠ 361)`);
      if (!zw.zerlegungGleichU || steinK + gebietK !== u) g['Zweitrechnung'].push(`${wo}: Zerlegung ≠ U_K`);
      if (!p2.gleichZerlegung) g['Zweitrechnung'].push(`${wo}: Zerlegung verschieden (Messkern ${steinK} / ${gebietK}, Zweitrechnung ${zw.steine} / ${zw.gebiet})`);
      if (!zw.steineGleichKette) g['Zweitrechnung'].push(`${wo}: Steinbeitrag ${zw.steine} ≠ ${zw.steineAusKette} (aus Farbe, Größe und Richtung)`);
      if (!zw.lokal) g['Zweitrechnung'].push(`${wo}: Besitzwechsel außerhalb der Kette und ihrer Region`);
      /* Reproduktion Lauf 1 und Vergleich mit der Ausweitung */
      const key = schl + '#' + ak.ecke;
      let repro = null;
      if (ak.quelle === 'Untersuchung') {
        repro = lauf1Je.has(key) ? {lauf1: lauf1Je.get(key), gleich: u === -lauf1Je.get(key)} : {lauf1: null, gleich: false};
        if (!repro.gleich) { rep.abweichend.push({einheit: schl, ecke: ak.ecke, u, deltaLauf1: repro.lauf1}); g['Reproduktion Lauf 1'].push(`${wo}: U_K ${u} ≠ −Δ_Kette aus Lauf 1 (${repro.lauf1 === null ? 'fehlt' : repro.lauf1})`); }
      } else if (Number.isFinite(ak.deltaArchiv)) {
        repro = {ausweitung: ak.deltaArchiv, gleich: u === -ak.deltaArchiv};
        if (!repro.gleich) rep.ausweitungAbweichend.push({einheit: schl, ecke: ak.ecke, u, deltaAusweitung: ak.deltaArchiv});
      }
      /* Benson, Anzeige, Kennzeichen */
      const bens = (arr) => kette.every(p => arr[p]);
      const benson = bens(v.bewiesenTot) ? 'bewiesen tot' : bens(v.geschaetztTot) ? 'geschätzt tot' : bens(v.bewiesenLebend) ? 'bewiesen lebend' : bens(v.unbewiesen) ? 'unbewiesen lebend' : 'gemischt';
      const widerspruch = (ak.typ === 'A' && benson === 'bewiesen lebend') || (ak.typ === 'B' && benson === 'bewiesen tot');
      const kandidaten = new Set(wk); for (const p of kette) for (const n of NB[p]) kandidaten.add(n);
      const swNach = new Set(); for (const reg of zb1.regionen) if (reg.rand === 'SW') for (const p of reg.punkte) swNach.add(p);
      const gemischt = [...kandidaten].some(p => sw.has(p) || swNach.has(p));
      const standNur = kernNur, spanne = Math.abs(standApp - standNur);
      const k = {einheit: schl, quelle: ak.quelle, typ: ak.typ, farbe: ak.farbe, steine: kette.length, ecke: ak.ecke, app: art, benson, beweiswiderspruch: widerspruch, u, deltaKette: -u,
                 steinbeitrag: steinK, gebietsbeitrag: gebietK, wechselPunkte: wk.map(zuGtp), standMit: standApp, standMitNach: standApp + u, standNur,
                 spanne, verhaeltnis: spanne === 0 ? null : Math.abs(u) / spanne, vorzeichenwechsel: (standApp > 0) !== (standApp + u > 0),
                 gemischtBerandet: gemischt, bekannteStellung: BEKANNT.includes(schl), zweit: p2, reproduktion: repro, gnu: null};
      ketten.push(k); st.ketten++;
    }
    stellungen.push(st);
  }
  out.stellungen = stellungen; out.ketten = ketten; out.reproduktionLauf1 = rep;
  out.abweichungDLauf1 = abwD;
  out.archiv = {untersuchung: nU, ausweitung: nA, stellungen: arch.einheiten.length};

  /* P3: Schiedsrichter (aus opt.gnu) */
  if (!opt.gnu) g['Schiedsrichter'].push('GNU Go nicht ausgeführt');
  else {
    for (const f of opt.gnu.fehler || []) g['Schiedsrichter'].push(f);
    for (const k of ketten) k.gnu = (opt.gnu.jeKette && opt.gnu.jeKette[k.einheit + '#' + k.ecke]) || null;
    if (opt.gnu.jeKette) for (const k of ketten) if (!k.gnu) g['Schiedsrichter'].push(`${k.einheit} ${k.ecke}: keine GNU-Go-Antwort`);
  }

  /* Gültigkeit je Teil */
  const teile = {};
  const eing = g['Eingaben und Bretter'].length === 0;
  for (const tname of TEILE) {
    const gr = [...g[tname]];
    if (tname !== 'Eingaben und Bretter' && tname !== 'Schiedsrichter' && !eing && !gr.length) gr.push('Teil „Eingaben und Bretter“ ungültig');
    teile[tname] = {gueltig: gr.length === 0, gruende: gr};
  }
  /* Eingaben ungültig: alles ungültig (auch Schiedsrichter) */
  if (!eing) for (const tname of TEILE) if (teile[tname].gueltig) teile[tname] = {gueltig: false, gruende: ['Teil „Eingaben und Bretter“ ungültig']};
  out.teile = teile;
  out.ungueltigeTeile = TEILE.filter(t => !teile[t].gueltig);
  out.gueltig = out.ungueltigeTeile.length === 0;
  out.wirkungErlaubt = ['Eingaben und Bretter', 'Kettenreproduktion', 'Anzeigebindung', 'Zweitrechnung'].every(t => teile[t].gueltig);
  out.gnuErlaubt = out.wirkungErlaubt && teile['Schiedsrichter'].gueltig;

  /* Verteilungen je Teilmenge (nur wenn erlaubt) */
  const mengen = {
    a: ['alle Ketten mit gültigen Teilen', () => true], b: ['Stellungen 41|312 und 206|341', k => k.bekannteStellung],
    c: ['ohne die Stellungen 41|312 und 206|341', k => !k.bekannteStellung], d: ['gemischt berandete Region berührt', k => k.gemischtBerandet],
    e: ['Beweiswiderspruch', k => k.beweiswiderspruch], f: ['ohne Beweiswiderspruch', k => !k.beweiswiderspruch]
  };
  out.teilmengen = {};
  for (const [id, [name, f]] of Object.entries(mengen)) {
    const ks = ketten.filter(f), vt = a => T.verteilung(a.map(k => k.u));
    out.teilmengen[id] = out.wirkungErlaubt
      ? {name, n: ks.length, alle: vt(ks), typA: vt(ks.filter(k => k.typ === 'A')), typB: vt(ks.filter(k => k.typ === 'B')), vorzeichenwechsel: ks.filter(k => k.vorzeichenwechsel).length}
      : {name, n: null, kein: 'KEIN URTEIL'};
  }
  if (out.gnuErlaubt) {
    const z = {bestaetigt: 0, abweichend: 0, nichtPruefbar: 0};
    for (const k of ketten) if (k.gnu) z[k.gnu.zustand === 'bestätigt' ? 'bestaetigt' : k.gnu.zustand === 'abweichend' ? 'abweichend' : 'nichtPruefbar']++;
    out.gnuZahlen = z;
  }
  out.p4 = {abweichend: stellungen.filter(s => s.differenz !== 0).map(s => ({schluessel: s.schluessel, differenz: s.differenz, bekannt: s.bekannt})), stellungen: stellungen.length};
  return out;
}

/* ── GNU Go als Schiedsrichter (P3) ─────────────────────────────────────── */
function aufbau(text, reihenfolge) {
  const zuege = [];
  const farben = reihenfolge === 'sw' ? ['X', 'O'] : [null];
  for (const f of farben) for (let i = 0; i < N; i++) {
    const c = text[i];
    if (c === '.' || (f && c !== f)) continue;
    zuege.push(`play ${c === 'X' ? 'black' : 'white'} ${zuGtp(i)}`);
  }
  return zuege;
}
const ohneKopf = roh => String(roh).replace(/^=\s*/, '').trim();
async function gnuBrett(gnugo, text, reihenfolge) {
  const prog = Z.gtpRoh(gnugo, F.gnugoArgumente(1)), fehler = [], r = {reihenfolge, brettOk: false, score: null, tot: null};
  const q = async b => { const a = await prog.frage(b); if (!a.ok) fehler.push(`„${b}“: ${String(a.roh).slice(0, 120)}`); return a; };
  try {
    for (const b of ['boardsize 19', 'clear_board', 'komi ' + KOMI, ...aufbau(text, reihenfolge)]) { await q(b); if (fehler.length) break; }
    if (!fehler.length) {
      const [s, w, sc, tot] = [await q('list_stones black'), await q('list_stones white'), await q('final_score'), await q('final_status_list dead')];
      if (!fehler.length) {
        const ist = Array(N).fill('.');
        for (const p of Z.punkte(s.roh)) ist[p] = 'X';
        for (const p of Z.punkte(w.roh)) ist[p] = ist[p] === 'X' ? '#' : 'O';
        r.brettOk = ist.join('') === text;
        r.score = L.standAusFinalScore(ohneKopf(sc.roh));
        r.tot = Z.punkte(tot.roh).size;
      }
    }
  } catch (e) { fehler.push(String(e.message || e)); } finally { prog.ende(); }
  r.fehler = fehler;
  return r;
}
/* Ein Brett in beiden Aufbaureihenfolgen: Ergebnis {score, tot, nichtPruefbar: Grund|null, fehler} */
async function gnuBeide(gnugo, text) {
  const a = await gnuBrett(gnugo, text, 'punkt'), b = await gnuBrett(gnugo, text, 'sw'), fehler = [...a.fehler, ...b.fehler];
  if (!a.brettOk || !b.brettOk) fehler.push('Brett in GNU Go stimmt nicht mit dem erwarteten überein');
  let grund = null;
  if (!fehler.length) { if (a.tot || b.tot) grund = 'GNU Go erklärt Steine für tot'; else if (a.score !== b.score) grund = `Aufbaureihenfolgen geben ${a.score} und ${b.score}`; }
  return {score: a.score, tot: Math.max(a.tot || 0, b.tot || 0), nichtPruefbar: grund, fehler};
}
async function gnuLauf(gnugo, E, zeilen, vorab) {
  const jeKey = new Map(zeilen.map(r => [r.schluessel, r])), jeKette = {}, fehler = [], cache = new Map();
  const bewerte = async text => { if (!cache.has(text)) cache.set(text, await gnuBeide(gnugo, text)); return cache.get(text); };
  for (const k of vorab.ketten) {
    const da = jeKey.get(k.einheit).diagnose.anfang, board = brettAus(da.brett), tot = E.toteSteineAmEnde(board), totApp = new Set();
    for (let i = 0; i < N; i++) if (tot[i]) totApp.add(i);
    const {von, liste} = T.ketten(board, E.NEIGHBORS), kette = liste[von[vonGtp(k.ecke)]], nach = new Set(totApp);
    for (const p of kette) { if (k.typ === 'A') nach.add(p); else nach.delete(p); }
    const b0 = await bewerte(brettText(board, totApp)), b1 = await bewerte(brettText(board, nach));
    for (const b of [b0, b1]) for (const f of b.fehler) { const m = `${k.einheit} ${k.ecke}: ${f}`; if (!fehler.includes(m)) fehler.push(m); }
    if (b0.fehler.length || b1.fehler.length) { jeKette[k.einheit + '#' + k.ecke] = {zustand: 'Fehler'}; continue; }
    const grund = b0.nichtPruefbar || b1.nichtPruefbar;
    if (grund) { jeKette[k.einheit + '#' + k.ecke] = {zustand: 'nicht prüfbar', grund}; continue; }
    const uGnu = b1.score - b0.score, diff = uGnu - k.u;
    jeKette[k.einheit + '#' + k.ecke] = diff === 0 ? {zustand: 'bestätigt', uGnu} : {zustand: 'abweichend', uGnu, differenz: diff};
  }
  return {jeKette, fehler};
}

/* ── Bericht ─────────────────────────────────────────────────────────────── */
const esc = s => String(s).replace(/\|/g, '\\|');
const tab = (kopf, zeilen) => ['| ' + kopf.join(' | ') + ' |', '| ' + kopf.map(() => '---').join(' | ') + ' |', ...zeilen.map(z => '| ' + z.join(' | ') + ' |')].join('\n');
const vt = a => (a.n ? `n = ${a.n}; Minimum ${a.min}, Median ${a.median}, Maximum ${a.max}; U_K = 0: ${a.nullen}, positiv ${a.positiv}, negativ ${a.negativ}; Summe ${a.summe}` : 'n = 0');
function bericht(o) {
  const t = ['# Zählvorschau: Wirkung einer einzelnen Umstufung auf den angezeigten Flächenstand', ''];
  t.push('Vorabfestlegung: `docs/zaehlvorschau-kettenwirkung-vorabfestlegung.md`. U_K = Stand(nach der Umstufung) − Stand(vorher), Zeile „Mit Annahmen“, Sicht Schwarz, Fläche, Komi 7,5; U_K = −Δ_Kette. Beschreibend, ohne Schwelle. Das „KEIN URTEIL“ der Wirkung in der Ausweitung (Lauf 2) bleibt unberührt.', '');
  t.push(`Commit \`${o.kopf.commit}\`, \`index.html\` SHA-256 \`${o.kopf.htmlSha256}\`. ${o.archiv ? `${o.archiv.untersuchung + o.archiv.ausweitung} Ketten (Untersuchung ${o.archiv.untersuchung}, Ausweitung ${o.archiv.ausweitung}) in ${o.archiv.stellungen} Stellungen.` : ''}`, '');
  t.push('## Gültigkeit je Teil', '', tab(['Teil', 'Zustand', 'Grund'], TEILE.map(n => [n, o.teile[n].gueltig ? 'gültig' : 'KEIN URTEIL', esc(o.teile[n].gruende.slice(0, 8).join('; '))])), '');
  t.push(o.gueltig ? 'Alle Teile gültig.' : `**KEIN URTEIL:** ${o.ungueltigeTeile.join(', ')}.`, '');
  t.push('### Eingaben', '', tab(['Eingabe', 'SHA-256 (ist)', 'gleich dem festgelegten'], o.kopf.eingaben.map(e => [e.name, '`' + (e.ist || 'fehlt') + '`', e.ok ? 'ja' : 'NEIN'])), '');
  if (!o.wirkungErlaubt) { t.push('## Wirkung', '', 'KEIN URTEIL über U_K: ein Teil unter „Eingaben und Bretter“, „Kettenreproduktion“, „Anzeigebindung“ oder „Zweitrechnung“ ist ungültig.', ''); }
  else {
    t.push('## Verteilung von U_K je Teilmenge', '');
    t.push(tab(['Teilmenge', 'Ketten', 'U_K gesamt', 'Typ A', 'Typ B', 'Vorzeichenwechsel der Anzeige'], Object.entries(o.teilmengen).map(([id, m]) => [`(${id}) ${m.name}`, m.n, vt(m.alle), vt(m.typA), vt(m.typB), m.vorzeichenwechsel])), '');
    t.push('## U_K je Kette', '');
    t.push(tab(['Einheit', 'Quelle', 'Typ', 'Eckpunkt', 'Steine', 'Benson', 'Widerspruch', 'U_K', 'Δ_Kette', 'Steine / Gebiet', 'Stand mit → nach', 'Stand nur', 'Spanne', 'Verhältnis', 'Vorzeichen', 'gemischt berandet'],
      o.ketten.map(k => [esc(k.einheit), k.quelle, k.typ, k.ecke, k.steine, k.benson, k.beweiswiderspruch ? 'ja' : 'nein', k.u, k.deltaKette, `${k.steinbeitrag} / ${k.gebietsbeitrag}`,
        `${k.standMit} → ${k.standMitNach}`, k.standNur, k.spanne, k.verhaeltnis === null ? 'Verhältnis nicht definiert' : k.verhaeltnis.toFixed(2).replace('.', ','),
        k.vorzeichenwechsel ? 'wechselt' : 'gleich', k.gemischtBerandet ? 'ja' : 'nein'])), '');
  }
  t.push('## Prüfungen', '');
  t.push('**P1 Anzeigebindung:** ' + (o.stellungen || []).filter(s => s.anzeige.mit.gleich && s.anzeige.nur.gleich).length + ' von ' + (o.stellungen || []).length + ' Stellungen: `zaehlVorschau` aus der index.html gleich dem Messkern (beide Zeilen).');
  t.push('', '**P2 Zweitrechnung:** ' + (o.ketten || []).filter(k => k.zweit.gleichU && k.zweit.gleichWechsel && k.zweit.gleichKarte && k.zweit.erhalten && k.zweit.zerlegungGleichU && k.zweit.gleichZerlegung && k.zweit.steineGleichKette && k.zweit.lokal).length + ' von ' + (o.ketten || []).length + ' Ketten: U_K, Besitzwechselpunkte, Besitzkarten, Erhaltung, Zerlegung (Steine und Gebiet getrennt, Steinbeitrag auch aus Farbe, Größe und Richtung) und Lokalität gleich.');
  if (o.gnuZahlen) {
    t.push('', `**P3 GNU Go (Befund):** bestätigt ${o.gnuZahlen.bestaetigt}, abweichend ${o.gnuZahlen.abweichend}, nicht prüfbar ${o.gnuZahlen.nichtPruefbar}. „Abweichend“ widerlegt U_K nicht (Zählweisen unterscheiden sich in gemischt berandeten Regionen; \`final_score\` kann vom Weg der Belegung abhängen).`, '');
    t.push(tab(['Einheit', 'Eckpunkt', 'U_K', 'GNU Go', 'Zustand'], o.ketten.filter(k => k.gnu && k.gnu.zustand !== 'bestätigt').map(k => [esc(k.einheit), k.ecke, k.u, k.gnu.uGnu === undefined ? '–' : k.gnu.uGnu, k.gnu.zustand + (k.gnu.grund ? ': ' + esc(k.gnu.grund) : k.gnu.differenz !== undefined ? ` (Differenz ${k.gnu.differenz})` : '')])), '');
  } else t.push('', '**P3 GNU Go:** keine Aussage (Teil „Schiedsrichter“ ungültig oder U_K ohne Urteil).', '');
  t.push('### P4 Referenzstand je Stellung (Befund)', '');
  t.push(tab(['Stellung', 'Stand mit Tot-Liste von GNU Go (Zählregel der App)', 'Referenzstand (final_score)', 'Differenz', 'bekannte Abweichung', 'Klassen (zaehlung-punkte)'],
    (o.stellungen || []).map(s => [esc(s.schluessel), s.standGnu, s.referenz, s.differenz, s.bekannt ? 'ja' : 'nein', s.klassenPunkte ? esc(JSON.stringify(s.klassenPunkte)) : '–'])), '');
  if (o.abweichungDLauf1 && o.abweichungDLauf1.length) t.push(`Aus Lauf 1 der Zählvorschau-Untersuchung bekannt (Δ_ges Sicht KI ≠ D): ${o.abweichungDLauf1.map(a => `${esc(a.schluessel)} (${a.deltaGesKI} gegen ${a.D})`).join('; ')}. Ursache nicht untersucht.`, '');
  const rep = o.reproduktionLauf1 || {abweichend: [], ausweitungAbweichend: []};
  t.push('### Reproduktion', '', `Untersuchung (81 Ketten) gegen Lauf 1: ${rep.abweichend.length} Abweichung(en)${rep.abweichend.length ? ': ' + rep.abweichend.map(a => `${esc(a.einheit)} ${a.ecke} (${a.u} gegen ${-a.deltaLauf1})`).join('; ') : ''}. Ausweitung gegen Lauf 2 (damals KEIN URTEIL, nur Befund): ${rep.ausweitungAbweichend.length} Abweichung(en)${rep.ausweitungAbweichend.length ? ': ' + rep.ausweitungAbweichend.map(a => `${esc(a.einheit)} ${a.ecke} (${a.u} gegen ${-a.deltaAusweitung})`).join('; ') : ''}.`, '');
  t.push('## Lesart', '', 'U_K beschreibt, wie sich die **Anzeige** (Zeile „Mit Annahmen“) änderte, wenn nur diese Kette anders eingestuft wäre. Es sagt nicht, welche Einstufung richtig ist, nichts über die Spielstärke und nichts über das Spielgefühl (Hypothese, bis gemessen), und es ersetzt keine Aussage über Seki oder Ko. Die Zeile „Nur Bewiesenes“ bleibt bei festem Brett in jeder Rechnung gleich. Ketten mit Beweiswiderspruch sind hypothetische Änderungen und stehen zusätzlich getrennt. Keine Hauptzahl: Jede Teilmenge hat ihre eigene Lesart.', '');
  return t.join('\n');
}

/* ── Aufruf ──────────────────────────────────────────────────────────────── */
async function main() {
  const opt = G.optionen(process.argv.slice(2), ['html', 'commit', 'zip', 'daten', 'untersuchung', 'ausweitung', 'lauf1', 'punkte', 'gnugo', 'aus']);
  fs.mkdirSync(opt.aus, {recursive: true});
  const eingaben = pruefeEingaben(opt), htmlSha256 = sha256(fs.readFileSync(opt.html)), E = G.ladeKI({htmlPfad: opt.html, mitNetz: false});
  const lies = p => JSON.parse(fs.readFileSync(p, 'utf8'));
  const daten = {untersuchung: lies(opt.untersuchung), ausweitung: lies(opt.ausweitung), lauf1: lies(opt.lauf1), punkte: lies(opt.punkte)};
  const zeilen = G.ladeZeilen(opt.daten), basis = {commit: opt.commit, htmlSha256, eingaben};
  const vorab = auswerten(E, zeilen, daten, basis);
  let gnu = null;
  if (vorab.wirkungErlaubt) gnu = await gnuLauf(opt.gnugo, E, zeilen, vorab);
  const o = auswerten(E, zeilen, daten, {...basis, gnu});
  fs.writeFileSync(path.join(opt.aus, 'ergebnis.json'), JSON.stringify(o, null, 1));
  const md = bericht(o);
  fs.writeFileSync(path.join(opt.aus, 'bericht.md'), md);
  console.log(md);
  if (!o.gueltig) { console.error('KEIN URTEIL: ' + o.ungueltigeTeile.join(', ')); process.exit(1); }
}
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(2); });
module.exports = {auswerten, bericht, archivKetten, gnuBrett, gnuBeide, gnuLauf, aufbau, brettText, pruefeEingaben, EINGABEN, ERWARTET, TEILE, BEKANNT, KOMI};
