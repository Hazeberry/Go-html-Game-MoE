// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Auswertung der Mechanismusdiagnose aus den Rohdaten.
   Seeds zählen nicht als zusätzliche Stellungen.
   Aufruf: node auswertung/mcts-mechanismus/bericht.js ORDNER */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const WURZEL = path.join(__dirname, '..', '..');
const GNUGO = {
  's29900000-z12': 'P4',
  's29900000-z40': 'K7',
  's29900000-z81': 'T3',
  's29900000-z160': 'S2',
  's29900000-z241': 'M17',
  's29900000-z280': null,
  's29900001-z41': 'C1',
  's29900001-z120': 'M18',
  's29900001-z201': 'F15',
  's29900001-z361': null
};

function lies(ordner) {
  const plain = path.join(ordner, 'suchen.jsonl');
  const gz = plain + '.gz';
  const text = fs.existsSync(plain)
    ? fs.readFileSync(plain, 'utf8')
    : zlib.gunzipSync(fs.readFileSync(gz)).toString('utf8');
  return text.split('\n').filter(Boolean).map(JSON.parse);
}

function median(xs) {
  const a = xs.filter(Number.isFinite).slice().sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

function fmt(v, n) {
  return v == null || !Number.isFinite(v) ? '—' : v.toFixed(n);
}

function qspan(kinder) {
  const qs = (kinder || []).filter(k => k.N > 0 && k.Q != null).map(k => k.Q);
  if (!qs.length) return null;
  return Math.max(...qs) - Math.min(...qs);
}

function pearson(xs, ys) {
  const n = xs.length;
  if (n < 3) return null;
  let sx = 0, sy = 0;
  for (let i = 0; i < n; i++) { sx += xs[i]; sy += ys[i]; }
  const mx = sx / n, my = sy / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const a = xs[i] - mx, b = ys[i] - my;
    num += a * b; dx += a * a; dy += b * b;
  }
  if (!(dx > 0 && dy > 0)) return null;
  return num / Math.sqrt(dx * dy);
}

function schluessel(s) {
  return [s.stellung, s.budget, s.seed].join('|');
}

function referenzKarte(suchen) {
  const ref = new Map();
  for (const s of suchen.filter(z => z.arm === 'referenz')) ref.set(schluessel(s), s);
  return ref;
}

function paar(suchen, arm) {
  const ref = referenzKarte(suchen);
  const rows = suchen.filter(z => z.arm === arm);
  let anders = 0, n = 0, stabil = 0, gruppen = 0, zweiAnders = 0;
  let mehrheitAnders = 0, mehrheitVergleichbar = 0;
  const nachStellung = new Map();
  const refStellung = new Map();
  for (const s of rows) {
    const r = ref.get(schluessel(s));
    if (!r) continue;
    n++;
    if (r.zug !== s.zug) anders++;
    const k = s.stellung + '|' + s.budget;
    if (!nachStellung.has(k)) nachStellung.set(k, []);
    nachStellung.get(k).push(s);
    if (!refStellung.has(k)) refStellung.set(k, []);
    refStellung.get(k).push(r);
  }
  for (const [k, suchenDerGruppe] of nachStellung) {
    gruppen++;
    const zuege = suchenDerGruppe.map(s => s.zug);
    if (new Set(zuege).size === 1) stabil++;
    const refGruppe = refStellung.get(k) || [];
    const rz = refGruppe.map(s => s.zug);
    const refNachSeed = new Map(refGruppe.map(s => [s.seed, s.zug]));
    let geaendert = 0;
    for (const s of suchenDerGruppe) if (s.zug !== refNachSeed.get(s.seed)) geaendert++;
    if (geaendert >= 2) zweiAnders++;
    const ma = mehrheit(zuege), mr = mehrheit(rz);
    if (ma != null && mr != null) {
      mehrheitVergleichbar++;
      if (ma !== mr) mehrheitAnders++;
    }
  }
  return {n, anders, stabil, gruppen, zweiAnders, mehrheitAnders, mehrheitVergleichbar, rows};
}

/* Eine Mehrheit liegt nur vor, wenn ein Zug mindestens zwei der drei Seeds
   gewinnt und allein die höchste Stimmenzahl hat. Drei verschiedene Züge
   ergeben keine Mehrheit. */
function mehrheit(zuege) {
  const c = new Map();
  for (const z of zuege) c.set(z, (c.get(z) || 0) + 1);
  let best = null, n = 0, gleich = 0;
  for (const [z, k] of c) {
    if (k > n) { best = z; n = k; gleich = 1; }
    else if (k === n) gleich++;
  }
  if (n < 2 || gleich !== 1) return null;
  return best;
}

function anteilTanh(suche, schwelle) {
  const t = suche && suche.roh && suche.roh.anteilTanh;
  if (!t) return null;
  const v = t[schwelle] != null ? t[schwelle] : t[String(schwelle)];
  return Number.isFinite(v) ? v : null;
}

function budgetwechsel(suchen, arm, von, nach) {
  const karte = new Map();
  for (const s of suchen.filter(z => z.arm === arm))
    karte.set(s.stellung + '|' + s.budget + '|' + s.seed, s);
  let anders = 0, n = 0, mehrheitAnders = 0, mehrheitVergleichbar = 0, gruppen = 0;
  const stellungen = [...new Set(suchen.filter(z => z.arm === arm && z.budget === von).map(z => z.stellung))];
  for (const st of stellungen) {
    const vorher = [], nachher = [];
    for (const seed of [1, 2, 3]) {
      const a = karte.get(st + '|' + von + '|' + seed);
      const b = karte.get(st + '|' + nach + '|' + seed);
      if (!a || !b) continue;
      n++;
      if (a.zug !== b.zug) anders++;
      vorher.push(a.zug);
      nachher.push(b.zug);
    }
    if (vorher.length !== 3 || nachher.length !== 3) continue;
    gruppen++;
    const ma = mehrheit(vorher), mr = mehrheit(nachher);
    if (ma != null && mr != null) {
      mehrheitVergleichbar++;
      if (ma !== mr) mehrheitAnders++;
    }
  }
  return {anders, n, mehrheitAnders, mehrheitVergleichbar, gruppen};
}

function saettigungWechsel(suchen, arm) {
  const ref = referenzKarte(suchen);
  let anders = 0, ohne = 0;
  for (const s of suchen.filter(z => z.arm === arm)) {
    const r = ref.get(schluessel(s));
    if (!r || r.zug === s.zug) continue;
    anders++;
    if (anteilTanh(r, 0.99) === 0) ohne++;
  }
  return {anders, ohne};
}

function gruppen(rows) {
  const m = new Map();
  for (const s of rows) {
    const k = s.stellung + '|' + s.budget;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(s);
  }
  return m;
}

function ladeVergleich() {
  const karte = new Map();
  function nimm(datei, nur) {
    if (!fs.existsSync(datei)) return;
    for (const zeile of fs.readFileSync(datei, 'utf8').split('\n')) {
      if (!zeile) continue;
      const z = JSON.parse(zeile);
      if (z.art !== 'suche') continue;
      if (nur && z.stellung !== nur) continue;
      if (![500, 2500, 10000].includes(z.budget)) continue;
      karte.set([z.stellung, z.budget, z.seed].join('|'), z);
    }
  }
  nimm(path.join(WURZEL, 'docs/daten/mcts-skalierung/lauf2/suchen.jsonl'));
  nimm(path.join(WURZEL, 'docs/daten/mcts-skalierung/lauf3/suchen.jsonl'), 's29900001-z361');
  return karte;
}

function reproduktion(suchen) {
  const alt = ladeVergleich();
  const rows = suchen.filter(s => s.arm === 'referenz');
  let zug = 0, besuche = 0, n = 0, fehlt = 0;
  const abweichung = [];
  for (const s of rows) {
    const a = alt.get(schluessel(s));
    if (!a) { fehlt++; continue; }
    n++;
    const gleicheZuege = a.zug === s.zug;
    const altN = new Map((a.kinder || []).map(k => [k.zug, k.N]));
    const neuN = new Map((s.kinder || []).map(k => [k.zug, k.N]));
    let gleicheN = altN.size === neuN.size;
    if (gleicheN) for (const [zugName, N] of altN) if (neuN.get(zugName) !== N) gleicheN = false;
    if (gleicheZuege) zug++;
    if (gleicheN) besuche++;
    if (!gleicheZuege || !gleicheN) abweichung.push({stellung: s.stellung, budget: s.budget, seed: s.seed, alt: a.zug, neu: s.zug, gleicheN});
  }
  return {n, zug, besuche, fehlt, abweichung};
}

function priorZeile(rows) {
  let priorSieg = 0, qSieg = 0, qUeberPrior = 0, n = 0, uneinig = 0;
  const leer = [], korr = [];
  for (const gruppe of gruppen(rows).values()) {
    const stimmen = {prior: 0, q: 0, ueber: 0};
    for (const s of gruppe) {
      if (!s.kinderStart.length) continue;
      const topP = s.kinderStart.slice().sort((a, b) => b.P - a.P)[0];
      const besucht = s.kinder.filter(k => k.N > 0 && k.Q != null);
      const topQ = besucht.slice().sort((a, b) => b.Q - a.Q)[0];
      if (s.zug === topP.zug) stimmen.prior++;
      if (topQ && s.zug === topQ.zug) stimmen.q++;
      const gp = (s.kinderStart.find(k => k.zug === s.zug) || {}).P;
      const topKind = s.kinder.find(k => k.zug === topP.zug);
      if (topQ && gp != null && topKind && topKind.Q != null && topQ.Q > topKind.Q && gp < topP.P && s.zug === topQ.zug)
        stimmen.ueber++;
      const N = s.wurzelN || 0;
      leer.push(s.kinder.filter(k => N && k.N / N <= 0.01).length);
      const ps = [], vs = [];
      for (const k of s.kinderStart) {
        const kind = s.kinder.find(x => x.zug === k.zug);
        ps.push(k.P);
        vs.push(N && kind ? kind.N / N : 0);
      }
      const r = pearson(ps, vs);
      if (r != null) korr.push(r);
    }
    n++;
    if (stimmen.prior >= 2) priorSieg++;
    if (stimmen.q >= 2) qSieg++;
    if (stimmen.ueber >= 2) qUeberPrior++;
    if (new Set(gruppe.map(s => s.zug)).size > 1) uneinig++;
  }
  return {n, priorSieg, qSieg, qUeberPrior, uneinig, leer: median(leer), korr: median(korr)};
}

function bericht(ordner) {
  const suchen = lies(ordner);
  const arme = [...new Set(suchen.map(s => s.arm))];
  const zeilen = [];
  zeilen.push('# MCTS-Mechanismusdiagnose, Zählung aus den Rohdaten');
  zeilen.push('');
  zeilen.push('Kein formaler Messlauf. Seeds zählen nicht als zusätzliche Stellungen. Eine Mehrheit liegt nur vor, wenn ein Zug mindestens zwei der drei Seeds gewinnt. Drei verschiedene Züge ergeben keine Mehrheit. Ein Mehrheitswechsel zählt nur, wenn beide Vergleichsarme eine eindeutige Mehrheit haben. Bei Prior und Q zählt ein Stellung-Budget-Paar, wenn mindestens zwei der drei Seeds dasselbe zeigen.');
  zeilen.push('');

  const repro = reproduktion(suchen);
  zeilen.push('## Reproduzierbarkeit des Referenzarms');
  zeilen.push('');
  zeilen.push('Vergleich mit Lauf 2 der Skalierungsdiagnose, für `s29900001-z361` mit Lauf 3. Budgets 500, 2 500 und 10 000. Stellungen der erweiterten Stichprobe haben dort keine Vergleichszeile.');
  zeilen.push('');
  if (!repro.n) zeilen.push('Keine der Suchen dieses Ordners hat eine Vergleichszeile in Lauf 2 oder Lauf 3.');
  else zeilen.push('Verglichene Suchen: ' + repro.n + '. Gleicher Zug: ' + repro.zug + '/' + repro.n + '. Gleiche Besuchszahlen der Wurzelkinder: ' + repro.besuche + '/' + repro.n + '. Ohne Vergleichszeile: ' + repro.fehlt + '.');
  if (repro.abweichung.length) {
    zeilen.push('');
    zeilen.push('| Stellung | Budget | Seed | alt | neu | gleiche Besuche |');
    zeilen.push('|---|---:|---:|---|---|---|');
    for (const a of repro.abweichung) zeilen.push('| ' + a.stellung + ' | ' + a.budget + ' | ' + a.seed + ' | ' + a.alt + ' | ' + a.neu + ' | ' + (a.gleicheN ? 'ja' : 'nein') + ' |');
  }
  zeilen.push('');

  zeilen.push('## Arme');
  zeilen.push('');
  zeilen.push('| Arm | gültige Suchen | anderer Zug als Referenz, Suchen | mindestens zwei Seeds anders | andere Mehrheitszugwahl | gleiche Zugwahl über die Seeds | Median Anteil | Median Tiefe | Median ms/Sim | Summe Sekunden | Median Q-Spanne |');
  zeilen.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const arm of arme) {
    const p = paar(suchen, arm);
    const sek = p.rows.reduce((a, s) => a + (s.ms || 0), 0) / 1000;
    zeilen.push('| ' + arm + ' | ' + p.rows.length + ' | ' + p.anders + '/' + p.n + ' | ' + p.zweiAnders + '/' + p.gruppen + ' | ' +
      p.mehrheitAnders + '/' + p.mehrheitVergleichbar + ' | ' +
      p.stabil + '/' + p.gruppen + ' | ' +
      fmt(median(p.rows.map(s => s.anteil)), 3) + ' | ' +
      fmt(median(p.rows.map(s => s.tiefe)), 1) + ' | ' +
      fmt(median(p.rows.map(s => s.msJeSim)), 3) + ' | ' +
      fmt(sek, 1) + ' | ' +
      fmt(median(p.rows.map(s => qspan(s.kinder))), 6) + ' |');
  }
  zeilen.push('');

  const hatBudgetspanne = arme.some(arm => budgetwechsel(suchen, arm, 2500, 10000).n > 0);
  if (hatBudgetspanne) {
    zeilen.push('## Zugwechsel von 2 500 auf 10 000 Simulationen');
    zeilen.push('');
    zeilen.push('Verglichen wird derselbe Arm, dieselbe Stellung und derselbe Seed. Die Suchebene zählt jede Suche. Der Mehrheitswechsel zählt nur Stellung-Budget-Paare, in denen beide Budgets eine eindeutige Mehrheit haben.');
    zeilen.push('');
    zeilen.push('| Arm | anderer Zug, Suchen | andere Mehrheitszugwahl |');
    zeilen.push('|---|---:|---:|');
    for (const arm of arme) {
      const w = budgetwechsel(suchen, arm, 2500, 10000);
      if (!w.n) continue;
      zeilen.push('| ' + arm + ' | ' + w.anders + '/' + w.n + ' | ' + w.mehrheitAnders + '/' + w.mehrheitVergleichbar + ' |');
    }
    zeilen.push('');
  }

  zeilen.push('## Prior, höchster Prior, höchstes Q, fast unbesuchte Kinder');
  zeilen.push('');
  zeilen.push('Fast unbesucht heißt höchstens 1 Prozent der Wurzelbesuche. Die Korrelation ist der Median der Pearson-Korrelation zwischen Prior und Besuchsanteil der Wurzelkinder.');
  zeilen.push('');
  zeilen.push('| Arm | Budget | höchster Prior gewinnt | höchstes Q gewinnt | höheres Q und kleinerer Prior gewinnt | Median fast unbesucht | Median Korrelation |');
  zeilen.push('|---|---:|---:|---:|---:|---:|---:|');
  for (const arm of arme.filter(a => a === 'referenz' || a.startsWith('prior-'))) {
    for (const budget of [500, 2500, 10000]) {
      const z = priorZeile(suchen.filter(s => s.arm === arm && s.budget === budget));
      if (!z.n) continue;
      zeilen.push('| ' + arm + ' | ' + budget + ' | ' + z.priorSieg + '/' + z.n + ' | ' + z.qSieg + '/' + z.n + ' | ' + z.qUeberPrior + '/' + z.n + ' | ' + fmt(z.leer, 1) + ' | ' + fmt(z.korr, 3) + ' |');
    }
  }
  zeilen.push('');

  zeilen.push('## Endspiel-Netz an der Wurzel');
  zeilen.push('');
  zeilen.push('| Stellung | Suchen mit Netzbeimischung | Median Lambda |');
  zeilen.push('|---|---:|---:|');
  for (const id of [...new Set(suchen.filter(s => s.arm === 'referenz').map(s => s.stellung))]) {
    const rows = suchen.filter(s => s.arm === 'referenz' && s.stellung === id);
    zeilen.push('| ' + id + ' | ' + rows.filter(s => s.netzLambda > 0).length + '/' + rows.length + ' | ' + fmt(median(rows.map(s => s.netzLambda)), 2) + ' |');
  }
  zeilen.push('');

  zeilen.push('## Prior und Besuche, Referenz, `s29900000-z241`');
  zeilen.push('');
  zeilen.push('| Budget | Seed | Zug | M17 N | H11 N | M17 Q | H11 Q | M17 Prior | H11 Prior |');
  zeilen.push('|---:|---:|---|---:|---:|---:|---:|---:|---:|');
  for (const s of suchen.filter(z => z.arm === 'referenz' && z.stellung === 's29900000-z241').sort((a, b) => a.budget - b.budget || a.seed - b.seed)) {
    const m = s.kinder.find(k => k.zug === 'M17') || {};
    const h = s.kinder.find(k => k.zug === 'H11') || {};
    const pm = (s.kinderStart.find(k => k.zug === 'M17') || {}).P;
    const ph = (s.kinderStart.find(k => k.zug === 'H11') || {}).P;
    zeilen.push('| ' + s.budget + ' | ' + s.seed + ' | ' + s.zug + ' | ' + (m.N ?? '—') + ' | ' + (h.N ?? '—') + ' | ' +
      fmt(m.Q, 6) + ' | ' + fmt(h.Q, 6) + ' | ' + fmt(pm, 4) + ' | ' + fmt(ph, 4) + ' |');
  }
  zeilen.push('');

  zeilen.push('## Auswahlrechnung, Referenz, `s29900000-z241`, Seed 1');
  zeilen.push('');
  zeilen.push('Der Schnappschuss hält die Auswahl vor der genannten Wurzelbesuchszahl fest. Gewählt ist der Zug dieser einen Simulation, nicht die spätere Zugwahl.');
  zeilen.push('');
  zeilen.push('| Budget | bei | gewählt | Zug | N | direktes Q | AMAF-Q | Beta | gemischtes Q | Exploration | PUCT | Prior |');
  zeilen.push('|---:|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const s of suchen.filter(z => z.arm === 'referenz' && z.stellung === 's29900000-z241' && z.seed === 1).sort((a, b) => a.budget - b.budget)) {
    for (const snap of s.schnappschuesse || []) {
      for (const name of ['M17', 'H11']) {
        const k = (snap.kinder || []).find(x => x.zug === name);
        if (!k) continue;
        zeilen.push('| ' + s.budget + ' | ' + snap.bei + ' | ' + snap.gewaehlt + ' | ' + name + ' | ' + k.N + ' | ' +
          fmt(k.q, 6) + ' | ' + fmt(k.amafQ, 6) + ' | ' + fmt(k.beta, 4) + ' | ' + fmt(k.blended, 6) + ' | ' +
          fmt(k.explore, 6) + ' | ' + fmt(k.s, 6) + ' | ' + fmt(k.P, 4) + ' |');
      }
    }
  }
  zeilen.push('');

  zeilen.push('## Breite der Wurzel');
  zeilen.push('');
  zeilen.push('GNU-Go-Züge stammen aus Lauf 2 der Skalierungsdiagnose und gelten nicht als bewiesene beste Züge. Die beiden Endspielstellungen hatten dort keinen Steinzug.');
  zeilen.push('');
  zeilen.push('| Arm | Median Wurzelkinder | Median neu gegenüber 16 | Median davon besucht | gewählter Zug war nicht unter den bisherigen 16 | GNU-Go-Zug unter den Wurzelkindern | Median Tiefe | Median ms/Sim |');
  zeilen.push('|---|---:|---:|---:|---:|---:|---:|---:|');
  const ref = referenzKarte(suchen);
  for (const arm of arme.filter(a => a === 'referenz' || a.startsWith('wurzel-'))) {
    const rows = suchen.filter(s => s.arm === arm);
    const neu = [], besucht = [], kinderN = [];
    let ausserhalb = 0, gnuDrin = 0, gnuN = 0, n = 0;
    for (const s of rows) {
      const r = ref.get(schluessel(s));
      if (!r) continue;
      n++;
      kinderN.push(s.kinderStart.length);
      const alt = new Set(r.kinderStart.map(k => k.zug));
      const zusatz = s.kinderStart.filter(k => !alt.has(k.zug));
      neu.push(zusatz.length);
      besucht.push(zusatz.filter(k => (s.kinder.find(x => x.zug === k.zug) || {}).N > 0).length);
      if (!alt.has(s.zug)) ausserhalb++;
      const g = GNUGO[s.stellung];
      if (g) { gnuN++; if (s.kinderStart.some(k => k.zug === g)) gnuDrin++; }
    }
    zeilen.push('| ' + arm + ' | ' + fmt(median(kinderN), 1) + ' | ' + fmt(median(neu), 1) + ' | ' + fmt(median(besucht), 1) + ' | ' +
      ausserhalb + '/' + n + ' | ' + gnuDrin + '/' + gnuN + ' | ' +
      fmt(median(rows.map(s => s.tiefe)), 1) + ' | ' + fmt(median(rows.map(s => s.msJeSim)), 3) + ' |');
  }
  zeilen.push('');
  zeilen.push('Prior der bisherigen 16 Kinder, Median der absoluten Änderung gegenüber dem Referenzarm derselben Suche:');
  zeilen.push('');
  zeilen.push('| Arm | Median absolute Prioränderung |');
  zeilen.push('|---|---:|');
  for (const arm of arme.filter(a => a.startsWith('wurzel-'))) {
    const diffs = [];
    for (const s of suchen.filter(z => z.arm === arm)) {
      const r = ref.get(schluessel(s));
      if (!r) continue;
      const neu = new Map(s.kinderStart.map(k => [k.zug, k.P]));
      for (const k of r.kinderStart) if (neu.has(k.zug)) diffs.push(Math.abs(neu.get(k.zug) - k.P));
    }
    zeilen.push('| ' + arm + ' | ' + fmt(median(diffs), 6) + ' |');
  }
  zeilen.push('');

  zeilen.push('## Breite unterhalb der Wurzel');
  zeilen.push('');
  zeilen.push('Die Rohdaten halten die ausgeschlossenen Folgezüge nicht einzeln fest. Sichtbar sind Zugwahl, Tiefe, Besuchsanteil und Kosten.');
  zeilen.push('');
  zeilen.push('| Arm | anderer Zug als Referenz | Median Tiefe | Median Anteil | Median ms/Sim |');
  zeilen.push('|---|---:|---:|---:|---:|');
  for (const arm of ['referenz', 'kinder-4', 'kinder-12', 'kinder-16', 'kinder-24']) {
    if (!arme.includes(arm)) continue;
    const p = paar(suchen, arm);
    zeilen.push('| ' + arm + ' | ' + p.anders + '/' + p.n + ' | ' + fmt(median(p.rows.map(s => s.tiefe)), 1) + ' | ' +
      fmt(median(p.rows.map(s => s.anteil)), 3) + ' | ' + fmt(median(p.rows.map(s => s.msJeSim)), 3) + ' |');
  }
  zeilen.push('');

  zeilen.push('## Q-Kompression');
  zeilen.push('');
  zeilen.push('Rohwerte sind die Bewertungen vor `tanh`. Die Schwellen gelten für den Betrag nach der Transformation.');
  zeilen.push('');
  zeilen.push('| Arm | Median Roh-Median | Median verschiedene Rohwerte | Median Anteil abs tanh über 0,95 | über 0,99 | über 0,999 | Median Q-Spanne | anderer Zug |');
  zeilen.push('|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const arm of ['referenz', 'skala-100', 'skala-400', 'skala-800', 'skala-1600']) {
    if (!arme.includes(arm)) continue;
    const p = paar(suchen, arm);
    zeilen.push('| ' + arm + ' | ' + fmt(median(p.rows.map(s => s.roh && s.roh.p50)), 2) + ' | ' +
      fmt(median(p.rows.map(s => s.roh && s.roh.verschieden)), 1) + ' | ' +
      fmt(median(p.rows.map(s => s.roh && s.roh.anteilTanh && s.roh.anteilTanh[0.95])), 3) + ' | ' +
      fmt(median(p.rows.map(s => s.roh && s.roh.anteilTanh && s.roh.anteilTanh[0.99])), 3) + ' | ' +
      fmt(median(p.rows.map(s => s.roh && s.roh.anteilTanh && s.roh.anteilTanh[0.999])), 3) + ' | ' +
      fmt(median(p.rows.map(s => qspan(s.kinder))), 6) + ' | ' + p.anders + '/' + p.n + ' |');
  }
  zeilen.push('');
  if (arme.includes('skala-1600')) {
    const s = saettigungWechsel(suchen, 'skala-1600');
    zeilen.push('Von den ' + s.anders + ' Suchen, in denen Skala 1600 einen anderen Zug als die Referenz spielte, hatte die Referenz in ' + s.ohne + ' Suchen keinen transformierten Bewertungswert mit Betrag über 0,99.');
    zeilen.push('');
  }
  zeilen.push('Referenz, getrennt nach Stellung, Budget 10 000, Median über die Seeds:');
  zeilen.push('');
  zeilen.push('| Stellung | Rohspanne p90−p10 | verschiedene Rohwerte | Anteil tanh über 0,99 | Q-Spanne |');
  zeilen.push('|---|---:|---:|---:|---:|');
  for (const id of [...new Set(suchen.filter(s => s.arm === 'referenz').map(s => s.stellung))]) {
    const rows = suchen.filter(s => s.arm === 'referenz' && s.stellung === id && s.budget === 10000);
    zeilen.push('| ' + id + ' | ' + fmt(median(rows.map(s => s.roh && (s.roh.p90 - s.roh.p10))), 2) + ' | ' +
      fmt(median(rows.map(s => s.roh && s.roh.verschieden)), 1) + ' | ' +
      fmt(median(rows.map(s => s.roh && s.roh.anteilTanh && s.roh.anteilTanh[0.99])), 3) + ' | ' +
      fmt(median(rows.map(s => qspan(s.kinder))), 6) + ' |');
  }
  zeilen.push('');

  zeilen.push('## Rollout-Tiefe und Baumtiefe');
  zeilen.push('');
  zeilen.push('| Arm | Median erreichte Rolloutlänge | Median Anteil kurzer Rollouts | Median Baumtiefe | Median ms/Sim | anderer Zug |');
  zeilen.push('|---|---:|---:|---:|---:|---:|');
  for (const arm of ['referenz', 'rollout-0', 'rollout-8', 'rollout-16', 'rollout-48', 'rollout-96']) {
    if (!arme.includes(arm)) continue;
    const p = paar(suchen, arm);
    zeilen.push('| ' + arm + ' | ' + fmt(median(p.rows.map(s => s.rollout && s.rollout.mittel)), 2) + ' | ' +
      fmt(median(p.rows.map(s => s.rollout && s.rollout.n ? s.rollout.kurz / s.rollout.n : null)), 3) + ' | ' +
      fmt(median(p.rows.map(s => s.tiefe)), 1) + ' | ' +
      fmt(median(p.rows.map(s => s.msJeSim)), 3) + ' | ' + p.anders + '/' + p.n + ' |');
  }
  zeilen.push('');

  const text = zeilen.join('\n') + '\n';
  fs.writeFileSync(path.join(ordner, 'bericht.md'), text);
  return text;
}

module.exports = {bericht, lies, paar, median, qspan, reproduktion, priorZeile, mehrheit, budgetwechsel, saettigungWechsel};

if (require.main === module) {
  const ordner = process.argv[2];
  if (!ordner) { console.error('Aufruf: node auswertung/mcts-mechanismus/bericht.js ORDNER'); process.exit(2); }
  process.stdout.write(bericht(ordner));
}
