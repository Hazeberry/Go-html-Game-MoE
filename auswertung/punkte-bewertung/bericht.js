// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche ab Zug 200, Stufe 1 (docs/punkte-bewertung-vorabfestlegung.md): Gültigkeit (§6), Auswertung und Lesarten (§5), Bericht.
   Bei einem Verstoß heißt es KEIN URTEIL mit Gründen, ohne eine einzige Ergebniszahl. Aufgerufen über lauf.js. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const M = require('../bewertung-messlatte/material.js'), T = require('../bewertung-messlatte/statistik.js'), L = require('./lauf.js');

const NENNENSWERT = 2, SICHER = 0.48, ABSTAND = [10, 30], ALPHA = 0.05;   /* §5; ABSTAND nur für die Aufschlüsselung */

/* ── Laden ──────────────────────────────────────────────────────────────── */
function lade(dir, k) {
  const partien = [], koepfe = [], dateien = [];
  for (let t = 0; t < k.teile; t++) {
    for (const [name, lies] of [[`partien-${t}.jsonl.gz`, f => { for (const z of zlib.gunzipSync(fs.readFileSync(f)).toString('utf8').split('\n').filter(Boolean)) partien.push({...JSON.parse(z), teil: t}); }],
      [`kopf-${t}.json`, f => koepfe.push(JSON.parse(fs.readFileSync(f, 'utf8')))]]) {
      try { lies(path.join(dir, name)); } catch (e) { dateien.push(`Nr. 2: ${name} ${e.code === 'ENOENT' ? 'fehlt' : `ist nicht lesbar (${e.message})`}`); }
    }
  }
  return {partien, koepfe, dateien};
}

/* ── Kennung der Einstellungen, unabhängig vom Harness gerechnet (§6 Nr. 1) ─ */
const kanonisch = o => o === null || typeof o !== 'object' ? JSON.stringify(o) : Array.isArray(o) ? `[${o.map(kanonisch).join(',')}]`
  : `{${Object.keys(o).sort().map(s => `${JSON.stringify(s)}:${kanonisch(o[s])}`).join(',')}}`;
function kennung(standard, k, neu) {
  const arm = farbe => {
    const p = {...standard, aiTimeBudget: k.budget, adaptiveBudgetEnabled: 0, resignKomi: 0, resignVorschau: 0, mctsFixedSims: k.sims, resignEnabled: 0, punkteBewertungAb: L.zaehltPunkte(neu, farbe) ? k.ab : 0};
    for (const s of ['musterAnkerPass', 'resignKomi', 'resignVorschau', 'netzTopSchutz', 'punkteBewertungAb']) if (p[s] === 0) delete p[s];
    return p;
  };
  return M.sha256(kanonisch({A: arm('S'), B: arm('W'), budget: k.budget, maxMoves: k.maxZuege, komi: L.KOMI, modus: 'standard', opening: 20}));
}

/* ── Gültigkeit (§6) ────────────────────────────────────────────────────── */
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* Prüft eine Partie für sich. Rückgabe {gruende, felder, ende, brett, hash, punkte}; ende: regulaer | zuglimit | abgeschnitten */
function pruefePartie(r, p, k, hashSoll, commit) {
  const gruende = [], g = (n, t) => gruende.push(`Nr. ${n}: ${p.name}: ${t}`);
  if (r.teil !== p.teil) g(2, `steht in Teil ${r.teil} statt ${p.teil}`);
  if (!gleich(r.konfig, L.konfigSoll(k, p, commit))) g(1, `Einstellungen weichen ab: ${JSON.stringify(r.konfig)}`);
  if (r.paramsHash !== hashSoll) g(1, `Kennung der Parameter ${String(r.paramsHash).slice(0, 12)} statt ${hashSoll.slice(0, 12)}`);
  if (r.aufgabe !== null) g(1, `Aufgabe (${r.aufgabe}), obwohl sie aus ist`);
  let felder; try { felder = String(r.zuege).split(' ').map(M.vonGtp); } catch (e) { g(2, `Zugfolge unlesbar (${e.message})`); return {gruende}; }
  const n = felder.length, doppelpass = felder.findIndex((z, i) => i > 0 && z < 0 && felder[i - 1] < 0);
  if (n > k.maxZuege || [r.sims, r.punkte, r.q].some(l => !Array.isArray(l) || l.length !== n) || r.farben !== 'SW'.repeat(n).slice(0, n)) { g(2, 'Zugfolge, Farben und Angaben je Zug passen nicht zusammen'); return {gruende}; }
  const ende = doppelpass === n - 1 ? 'regulaer' : doppelpass >= 0 ? 'abgeschnitten' : n === k.maxZuege ? 'zuglimit' : 'abgeschnitten';
  if (ende === 'abgeschnitten') g(2, `endet nach ${n} Zügen weder mit zwei Pässen noch am Zuglimit`);
  const s = M.nachspielen(felder, [k.gruppenZug, k.ab]);
  if (s.fehler) { g(2, s.fehler); return {gruende}; }
  const hash = M.brettHash(s.brett);
  if (hash !== r.brett || !r.gefangen || r.gefangen.S !== s.gefangen[1] || r.gefangen.W !== s.gefangen[2]) g(2, 'Endstellung passt nicht zur Zugfolge');
  const falschSims = felder.findIndex((z, i) => r.sims[i] !== (z < 0 ? null : k.sims));
  if (falschSims >= 0) g(3, `Zug ${falschSims + 1} hat ${r.sims[falschSims]} Simulationen`);
  /* Zug i + 1 wird gesucht, wenn i Züge gespielt sind */
  const falschPunkte = felder.findIndex((z, i) => r.punkte[i] !== (z >= 0 && i >= k.ab && L.zaehltPunkte(p.neu, r.farben[i]) ? k.sims : 0));
  if (falschPunkte >= 0) g(4, `Zug ${falschPunkte + 1}: ${r.punkte[falschPunkte]} Simulationen mit der Zählvorschau bewertet`);
  return {gruende, felder, ende, brett: s.brett, hash, stellungen: s.punkte};
}
/* Warum ein Startwert wegfällt (Nr. 6 und 7), sonst null */
function ausfallGrund(teile, k) {
  if (teile.some(x => x.felder.length <= k.ab)) return `Partie endet vor Zug ${k.ab + 1}`;
  if (teile.some(x => x.ende === 'zuglimit')) return 'Partie erreicht das Zuglimit';
  return teile.some(x => !L.gnuOk(x.r.gnu)) ? 'GNU Go nennt auch nach einem Neustart keinen Endstand' : null;
}
/* soll: {commit, standard: PARAMS_DEFAULT des Stands}. Rückgabe {gruende, paare: [{seed, S, W}], ausfaelle: [{seed, grund}]} */
function pruefe({partien, koepfe, dateien}, soll, k = L.KONFIG) {
  const gruende = [...dateien], plan = L.spielplan(k), nach = new Map(plan.map(p => [p.name, p])), da = new Map(), hashes = new Map(['S', 'W', 'keine', 'beide'].map(n => [n, kennung(soll.standard, k, n)]));
  for (let t = 0; t < k.teile; t++) {
    const l = koepfe.filter(x => x.teil === t);
    if (l.length !== 1) { gruende.push(`Nr. 1: Teil ${t} hat ${l.length} Kopfdateien statt einer`); continue; }
    for (const [f, w] of Object.entries({commit: soll.commit, stand: L.STAND, index: L.SHA.index, harness: L.SHA.harness, gnugo: L.GNUGO})) if (l[0][f] !== w) gruende.push(`Nr. 1: Teil ${t}: ${f} ist ${String(l[0][f]).slice(0, 12)} statt ${w.slice(0, 12)}`);
  }
  for (const r of partien) {
    const p = nach.get(r.name);
    if (!p) { gruende.push(`Nr. 2: ${r.name} steht nicht im Spielplan`); continue; }
    if (da.has(r.name)) { gruende.push(`Nr. 2: ${r.name} ist doppelt`); continue; }
    const x = pruefePartie(r, p, k, hashes.get(p.neu), soll.commit);
    gruende.push(...x.gruende);
    da.set(r.name, {...x, r});
  }
  const fehlt = plan.filter(p => !da.has(p.name));
  if (fehlt.length) gruende.push(`Nr. 2: ${fehlt.length} Partien fehlen, zuerst ${fehlt.slice(0, 5).map(p => p.name).join(', ')}`);
  const paare = [], ausfaelle = [], bis = (r, n) => [r.zuege.split(' ').slice(0, n), r.sims.slice(0, n), r.punkte.slice(0, n), r.q.slice(0, n)];
  for (let i = 0; i < k.n; i++) {
    const seed = k.start + i, [S, W, K1, K2] = ['S', 'W', 'K1', 'K2'].map(e => da.get(`${seed}-${e}`));
    if (i < k.kontrolle && K1 && K2 && K1.felder && K2.felder && !(gleich(bis(K1.r), bis(K2.r)) && K1.r.brett === K2.r.brett)) gruende.push(`Nr. 5: Kontrolle ${seed}: die beiden Partien unterscheiden sich`);
    if (!S || !W || !S.felder || !W.felder) continue;
    if (!gleich(bis(S.r, k.ab), bis(W.r, k.ab))) { gruende.push(`Nr. 2: ${seed}: die Partien des Paars sind bis Zug ${k.ab} nicht gleich`); continue; }
    for (const x of [S, W]) {
      const u = x.r.gnu;
      if (!u) gruende.push(`Nr. 6: ${x.r.name}: Urteil von GNU Go fehlt`);
      else if (u.hash !== x.hash) gruende.push(`Nr. 6: ${x.r.name}: GNU Go bewertete eine andere Endstellung`);
      else if (!L.gnuOk(u) && u.versuche !== 2) gruende.push(`Nr. 6: ${x.r.name}: gescheitert ohne Neustart`);
    }
    const grund = ausfallGrund([S, W], k);
    if (grund) ausfaelle.push({seed, grund}); else paare.push({seed, S, W});
  }
  if (ausfaelle.length > k.ausfall) gruende.push(`Nr. 7: ${ausfaelle.length} Startwerte fallen weg, erlaubt sind ${k.ausfall}`);
  return {gruende, paare, ausfaelle};
}

/* ── Auswertung (§5) ────────────────────────────────────────────────────── */
const mittelwert = l => l.length ? l.reduce((s, x) => s + x, 0) / l.length : null;
/* Startwerte mit gleicher Stellung nach 80 Zügen, auch gedreht oder gespiegelt, sind eine Gruppe. Sie heißt nach dem ersten Startwert. */
function gruppiere(paare, k) {
  const erste = new Map();
  return paare.map(p => { const n = M.normalform(p.S.stellungen.get(k.gruppenZug).brett); if (!erste.has(n)) erste.set(n, `g${p.seed}`); return erste.get(n); });
}
/* zaehle: Brett → Fläche Schwarz − Weiß nach der Zählung des Spiels, ohne Komi. Punkte immer aus Sicht der Seite mit Zählvorschau. */
function einheiten(paare, zaehle, k) {
  const gruppen = gruppiere(paare, k);
  return paare.map(({seed, S, W}, i) => {
    const s = S.r.gnu.stand, w = W.r.gnu.stand, sieg = x => x > 0 ? 1 : 0, eigenS = zaehle(S.brett) - L.KOMI, eigenW = zaehle(W.brett) - L.KOMI;
    const passNach = (x, farbe) => { const j = x.felder.findIndex((z, n) => n >= k.ab && z < 0 && x.r.farben[n] === farbe); return j < 0 ? null : j + 1; };
    return {seed, gruppe: gruppen[i], merk: {abstand: Math.abs(zaehle(S.stellungen.get(k.ab).brett) - L.KOMI)}, standS: s, standW: w, zuege: [S.felder.length, W.felder.length],
      w: {punkte: (s - w) / 2, siege: (sieg(s) + sieg(-w)) / 2, punkteS: s, punkteW: -w, siegeS: sieg(s), siegeW: sieg(-w), eigen: (eigenS - eigenW) / 2},
      andererSieger: sieg(s) !== sieg(eigenS) || sieg(w) !== sieg(eigenW), pass: {neu: [passNach(S, 'S'), passNach(W, 'W')], heute: [passNach(S, 'W'), passNach(W, 'S')]},
      zeit: {neu: [S.r.zeit.S.nach, W.r.zeit.W.nach], heute: [S.r.zeit.W.nach, W.r.zeit.S.nach]}};
  });
}
function lesart(ci) {
  if (ci[0] > 0) return 'hilft';
  if (ci[1] < 0) return 'schadet';
  return ci[1] < NENNENSWERT ? 'hilft nicht nennenswert' : 'offen';
}
const FOLGEN = {
  weiter: 'Stufe 2 wird festgelegt: gleiche Zeit, schnellere Zählung, nahe am Handy. Der Schalter bleibt aus.',
  unsicher: 'Keine Stufe 2, denn mehr Punkte ohne gesicherte Siege reichen nicht. Der Schalter bleibt aus.',
  ende: 'Der Schalter bleibt aus. Die Idee wird in dieser Form nicht weiterverfolgt und nicht mit weiteren Partien nachgelegt. Das gilt für 120 Simulationen.'
};
function urteil(ciPunkte, ciSiege) {
  const frage1 = lesart(ciPunkte), sicher = ciSiege[0] > SICHER;
  return {frage1, sicherheit: sicher ? 'erfüllt' : 'nicht erfüllt', folge: FOLGEN[frage1 !== 'hilft' ? 'ende' : sicher ? 'weiter' : 'unsicher']};
}
function rechne(paare, zaehle, k = L.KONFIG) {
  const e = einheiten(paare, zaehle, k), Z = T.ziehungen([{name: 'punkte-bewertung', gruppen: [...new Set(e.map(x => x.gruppe))]}], k.ziehungen), alle = [{name: 'alle', hat: () => true}];
  const fasse = (name, teile = alle) => Object.fromEntries(Object.entries(T.mittel(e, name, teile, Z)).map(([t, m]) => [t, {wert: m.mittel, n: m.n, ci: m.n ? T.intervall(m.ziehung, ALPHA) : null}]));
  const [a, b] = ABSTAND, abstaende = [{name: `bis ${a} Punkte`, hat: m => m.abstand <= a}, {name: `über ${a} bis ${b} Punkte`, hat: m => m.abstand > a && m.abstand <= b}, {name: `über ${b} Punkte`, hat: m => m.abstand > b}];
  const punkte = fasse('punkte').alle, siege = fasse('siege').alle, mw = punkte.wert, y = e.map(x => x.w.punkte), jeAbstand = [fasse('punkte', abstaende), fasse('siege', abstaende)];
  const zeit = wer => { const l = e.flatMap(x => x.zeit[wer]); return l.reduce((s, x) => s + x[0], 0) / l.reduce((s, x) => s + x[1], 0); }, pass = wer => mittelwert(e.flatMap(x => x.pass[wer]).filter(x => x !== null));
  return {
    startwerte: e.length, gruppen: Z.breite, punkte, siege, streuung: Math.sqrt(y.reduce((s, x) => s + (x - mw) ** 2, 0) / (y.length - 1)), urteil: urteil(punkte.ci, siege.ci),
    vorzeichen: {besser: y.filter(x => x > 0).length, schlechter: y.filter(x => x < 0).length, gleich: y.filter(x => x === 0).length},
    farben: [['Schwarz', 'S'], ['Weiß', 'W']].map(([name, f]) => ({name, punkte: fasse(`punkte${f}`).alle, siege: fasse(`siege${f}`).alle})),
    abstaende: abstaende.map(({name}) => ({name, punkte: jeAbstand[0][name], siege: jeAbstand[1][name]})),
    eigen: {punkte: fasse('eigen').alle, andererSieger: e.filter(x => x.andererSieger).length}, zuege: {neuSchwarz: mittelwert(e.map(x => x.zuege[0])), neuWeiss: mittelwert(e.map(x => x.zuege[1]))},
    ersterPass: {neu: pass('neu'), heute: pass('heute')}, msJeZug: {neu: zeit('neu'), heute: zeit('heute')}, einheiten: e
  };
}
function werteAus(daten, soll, zaehle, k = L.KONFIG) {
  const {gruende, paare, ausfaelle} = pruefe(daten, soll, k);
  if (!gruende.length && paare.length < 2) gruende.push('Nr. 2: weniger als zwei Startwerte übrig');
  return gruende.length ? {gueltig: false, gruende} : {gueltig: true, gruende, ausfaelle, ...rechne(paare, zaehle, k)};
}

/* ── Text ───────────────────────────────────────────────────────────────── */
const zahl = (x, stellen, plus) => x === null ? '–' : `${plus && x > 0 ? '+' : ''}${x.toFixed(stellen)}`.replace('.', ',').replace('-', '−');
const mitCi = (m, f) => !m.n ? 'kein Fall' : `${f(m.wert)}${m.ci ? ` [${m.ci.map(f).join('; ')}]` : ' (kein Intervall)'}`, pkt = x => zahl(x, 2, true), proz = x => zahl(100 * x, 1);
const tabelle = (kopf, z) => [`| ${kopf.join(' | ')} |`, `|---|${kopf.slice(1).map(() => '---:').join('|')}|`, ...z.map(r => `| ${r.join(' | ')} |`)];
function bericht(e, kopf) {
  const t = ['# Punkte zählen in der Suche ab Zug 200: Stufe 1', '', kopf, ''];
  if (!e.gueltig) return [...t, `**KEIN URTEIL.** Verstöße gegen §6: ${e.gruende.length}`, '', ...e.gruende.slice(0, 40).map(g => `- ${g}`), ...(e.gruende.length > 40 ? [`- … und ${e.gruende.length - 40} weitere`] : []), ''].join('\n');
  const u = e.urteil, v = e.vorzeichen;
  t.push(`**Gültig.** ${e.startwerte} Startwerte mit je zwei Partien in ${e.gruppen} Gruppen, weggefallen ${e.ausfaelle.length}${e.ausfaelle.length ? ` (${e.ausfaelle.map(a => `${a.seed}: ${a.grund}`).join('; ')})` : ''}. Alles aus Sicht der Seite mit Zählvorschau, 95-%-Intervalle.`, '',
    ...tabelle(['Frage', 'Wert', 'Lesart'], [['1: Punkte je Partie', mitCi(e.punkte, pkt), `**${u.frage1}**`], ['2: Siegquote in Prozent (Sicherheit)', mitCi(e.siege, proz), `**${u.sicherheit}**`]]), '', `**Folge nach §5:** ${u.folge}`, '',
    '## Beschreibend, ohne Lesart', '', `- Startwerte mit mehr Punkten ${v.besser}, mit weniger ${v.schlechter}, gleich ${v.gleich}. Streuung je Startwert ${zahl(e.streuung, 1)} Punkte.`,
    `- Schlusszählung des Spiels statt GNU Go: ${mitCi(e.eigen.punkte, pkt)} Punkte je Partie. In ${e.eigen.andererSieger} Startwerten nennt sie in mindestens einer Partie einen anderen Sieger.`,
    `- Länge der Partien: ${zahl(e.zuege.neuSchwarz, 1)} Züge mit Zählvorschau auf Schwarz, ${zahl(e.zuege.neuWeiss, 1)} auf Weiß.`,
    `- Erster Pass ab Zug 201 im Mittel bei Zug ${zahl(e.ersterPass.neu, 1)} mit Zählvorschau, ${zahl(e.ersterPass.heute, 1)} ohne.`, `- Rechenzeit je Zug ab Zug 201: ${zahl(e.msJeZug.neu, 0)} ms mit Zählvorschau, ${zahl(e.msJeZug.heute, 0)} ms ohne.`, '',
    ...tabelle(['Aufschlüsselung', 'Startwerte', 'Punkte je Partie', 'Siegquote in Prozent'], [...e.farben.map(f => [`Zählvorschau spielt ${f.name}`, f.punkte.n, mitCi(f.punkte, pkt), mitCi(f.siege, proz)]), ...e.abstaende.map(a => [`Abstand nach Zug 200: ${a.name}`, a.punkte.n, mitCi(a.punkte, pkt), mitCi(a.siege, proz)])]), '',
    'Bei den Farben sind Komi und Farbvorteil enthalten, erst das Mittel beider Partien hebt sie auf. Den Abstand nennt die Zählvorschau mit Komi, er ist für beide Partien eines Startwerts derselbe.', '');
  return t.join('\n');
}

/* ── Ablauf ─────────────────────────────────────────────────────────────── */
function schreibe(o, k = L.KONFIG) {
  const {ladeKI} = require('../../tests/rahmen.js'), E = ladeKI({htmlPfad: path.join(o.alt, 'index.html'), mitNetz: false}), daten = lade(o.roh, k);
  const e = werteAus(daten, {commit: o.commit, standard: E.PARAMS_DEFAULT}, b => E.zaehlVorschau(b, 0).mitSchaetzung.stand, k), {einheiten: liste = [], ...rest} = e;
  const text = bericht(e, `Werkzeug bei \`${o.commit}\`, Engine und Harness bei \`${L.STAND}\`, Node ${process.version}.`), f = n => path.join(o.aus, n);
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(f('bericht.md'), text);
  fs.writeFileSync(f('ergebnis.json'), JSON.stringify({commit: o.commit, stand: L.STAND, sha: L.SHA, node: process.version, ...rest, koepfe: daten.koepfe}, null, 1) + '\n');
  if (liste.length) fs.writeFileSync(f('startwerte.csv'), ['seed,gruppe,stand_neu_schwarz,stand_neu_weiss,punkte,siege,abstand_200,zuege_neu_schwarz,zuege_neu_weiss', ...liste.map(x => [x.seed, x.gruppe, x.standS, x.standW, x.w.punkte, x.w.siege, x.merk.abstand, ...x.zuege].join(','))].join('\n') + '\n');
  fs.writeFileSync(f('partien.jsonl.gz'), zlib.gzipSync(daten.partien.map(z => JSON.stringify(z) + '\n').join('')));
  /* Das Protokoll nennt kein Ergebnis, der Bericht steht auf dem Ergebnisbranch und in der Zusammenfassung des Laufs */
  console.log(e.gueltig ? 'Bericht gültig' : 'KEIN URTEIL, Gründe in bericht.md');
  return e.gueltig ? 0 : 1;
}

module.exports = {NENNENSWERT, SICHER, ABSTAND, FOLGEN, lade, kennung, pruefePartie, pruefe, gruppiere, einheiten, lesart, urteil, rechne, werteAus, bericht, schreibe};
