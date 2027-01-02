// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche, Stufe 2 (docs/punkte-bewertung-stufe2-vorabfestlegung.md §8), Teil 2: Partien, Zeitkontrolle, Gültigkeit aus §6 mit eingebauten Fehlern, Auswertung
   aus §5, Bericht, Vorprüfung, Lauf 1 im Repo.

   Kein Messlauf: Alle Startwerte sind fremd, die Partien der Auswertung erfunden. Echt sind nur sehr kleine Partien und Suchen mit winzigem Budget, sie prüfen das Werkzeug.
   Der letzte Test rechnet den gesicherten Hauptlauf aus seinen Rohdaten nach und spielt nichts.
   Spiel, Harness und Referenz kommen aus den festen Commits. Zählweise, Wiederanläufe und Sicherung prüft tests/punkte-bewertung-stufe2.js.

   Aufruf:  node tests/punkte-bewertung-stufe2-auswertung.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const {ladeKI, test, pruefe, pruefeGleich, laufeTests, engineOderSkip} = require('./rahmen');
const R = '../auswertung/punkte-bewertung-stufe2/', P = require(`${R}plan.js`), K = require(`${R}kalibrierung.js`), Z = require(`${R}zustand.js`), V = require(`${R}pruefung.js`), S = require(`${R}partien.js`), B = require(`${R}bericht.js`), W = require(`${R}vorpruefung.js`), Zeit = require(`${R}zeit.js`), {Protokoll} = require(`${R}protokoll.js`);
const M = require('../auswertung/bewertung-messlatte/material.js'), {mulberry32} = require('../auswertung/endspiel/passregel-lib.js');

const stand = [P.STAND, P.REFERENZ].map(engineOderSkip).find(e => e.skip) || engineOderSkip(P.STAND), E = stand.skip ? null : ladeKI({htmlPfad: stand.datei, mitNetz: false}), amStand = (name, fn) => test(name, () => stand.skip ? {skip: stand.skip} : fn());
const ordner = []; process.on('exit', () => { for (const d of ordner) fs.rmSync(d, {recursive: true, force: true}); });
const neuerOrdner = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'stufe2-auswertung-')); ordner.push(d); return d; };
let alt_ = null; const alt = () => { if (!alt_) { alt_ = neuerOrdner(); P.vorbereiten(alt_, null); } return alt_; };
const kopie = x => structuredClone(x), zaehle = b => E.zaehlVorschau(b, 0).mitSchaetzung.stand;
const rohKal = (m, m2, k) => { const d = (sims, t) => Array.from({length: k.stellungen}, (_, i) => [sims, 0, 1000 * i + 1, 1000 * i + 1 + t, 'zeit']); return {d1: d(m, k.startbudget), d2: d(m2, K.budget(m, k))}; };

/* Ein Protokoll im Speicher, geschrieben wie vom Job: je Teil eine Kalibrierung, dann die Paare. kaputt: {Teil: Zahl der vorher verworfenen Jobs} */
class Speicher { constructor() { this.da = {}; } async lade(o) { return Object.keys(this.da[o] || {}); } lies(o, n) { return this.da[o][n]; } async sichere(o, d) { Object.assign(this.da[o] = this.da[o] || {}, d); } }
async function protokolliere(k, paarVon, gnuVon, {kaputt = {}, M1 = t => k.ziel + 20 * t, M2 = () => k.ziel} = {}) {
  const sp = new Speicher(), summe = P.planSumme(k), plan = P.spielplan(k);
  for (let t = 0; t < k.teile; t++) {
    let uhr = Date.UTC(2027, 0, 3); const p = new Protokoll(sp, V.teilName(t), () => new Date(uhr += 60000).toISOString()), liste = plan.filter(x => x.teil === t), kopf = v => ({versuch: v, jobId: v, runner: 'r', cpu: 'CPU', node: 'v22', plan: summe}), weg = kaputt[t] || 0;
    const kalibriere = async v => { const roh = rohKal(M1(t), M2(t), k), r = K.rechne(roh, k.stellungen, k), kalId = `kal-${V.teilName(t)}-1-${v}`; await p.schreibe('kal-registriert', {...kopf(v), kalId, nummer: 1}); await p.schreibe('kal-gesichert', {versuch: v, kalId, M: r.M, T: r.T, M2: r.M2, entscheidung: K.entscheide(1, r.stufe, k)}, {name: `${kalId}.json.gz`, wert: roh}); return {kalId, T: r.T}; };
    const melde = (x, v, nr, kal) => p.schreibe('paar-registriert', {...kopf(v), id: `${x.id}-${nr}`, paarId: x.id, paarversuch: nr, vorgaenger: nr > 1 ? `${x.id}-${nr - 1}` : null, ...(x.art === 'haupt' ? kal : {})});
    for (let v = 1; v <= weg; v++) { await melde(liste[0], v, v, await kalibriere(v)); await p.schreibe('abbruch', {versuch: v + 1, fuer: v, beleg: {lage: 'belegt', grund: 'x', zeit: new Date(uhr += 60000).toISOString()}}); }
    const v = weg + 1, kal = await kalibriere(v);
    for (const [i, x] of liste.entries()) {
      const nr = i ? 1 : v, wert = paarVon(x, x.art === 'haupt' ? kal.T : null); await melde(x, v, nr, kal); await p.schreibe('paar-gesichert', {versuch: v, id: `${x.id}-${nr}`, paarId: x.id}, {name: `${x.id}-${nr}.json.gz`, wert});
      if (x.art === 'haupt') await p.schreibe('paar-gezaehlt', {versuch: v, paarId: x.id}, {name: `${x.id}-gnu.json.gz`, wert: gnuVon(x, wert)});
    }
  }
  return sp;
}

/* ── Echte kleine Partien ───────────────────────────────────────────────── */
amStand('Kennung und Ablauf: echte kleine Paare unter Zeitbudget erfüllen jede Regel; Umschalten mit neuem Baum je Farbe', async () => {
  const k = {...P.KONFIG, start: 940001, n: 2, teile: 1, kontrollStart: 941001, kontrolle: 1, ab: 6, sims: 4, maxZuege: 14, gruppenZug: 4, startbudget: 30, ziel: 30, stellungen: 2, ausfall: 2, fair: [0.5, 2]};
  const sp = await protokolliere(k, (x, T) => S.paar(alt(), x, T, k), (x, w) => w.map(r => ({hash: r.brett, versuche: 1, stand: 3.5, brettOk: true, fehler: []}))), daten = await V.lade(sp, k, P.planSumme(k));
  pruefeGleich([daten.gruende.join(' | '), daten.offen.length, daten.paare.length].join(), ',0,3', 'geladen');
  const e = V.pruefe(daten, E.PARAMS_DEFAULT, k); pruefeGleich(e.gruende.join(' | '), '', 'Verstöße'); pruefeGleich(e.ausfaelle.map(a => a.grund).join(), 'Partie erreicht das Zuglimit,Partie erreicht das Zuglimit', 'Ausfälle');
  const [a, b] = daten.paare[0].partien; pruefeGleich([a.neu, b.neu, a.zeit.ab.join(), b.zeit.ab.slice(0, 2).join()].join(' '), `S W ${Array(7).fill('6,0').join()} 0,6`, 'wer Punkte zählt');
  for (const r of [a, b]) { pruefeGleich(r.zeit.wechsel.map(x => x ? 1 : 0).join(''), '00000011000000', 'Umschalten nach genau sechs Zügen'); pruefe(!r.zeit.baum[6] && !r.zeit.baum[7] && r.sims.slice(0, 6).every(s => s === 4) && r.zeit.abbruch.slice(6).every(g => g === 'zeit'), 'neuer Baum, danach die Uhr'); pruefe(r.punkte.every((p, i) => p === (i >= 6 && r.farben[i] === r.neu ? r.sims[i] : 0)), 'Punktezähler'); }
  pruefeGleich(e.suchen.length, 32, 'Suchen in der Zeitkontrolle, ohne Kontrollpaar'); pruefe(e.fairness.wert > 0.5, 'Fairnessquotient berechnet');
  let f = null; try { S.partie(alt(), {art: 'haupt', seed: P.KONFIG.start}, 'S', 30, k); } catch (x) { f = x; } pruefe(f && f.aufruf, 'festgelegter Startwert ist gesperrt');
});

/* ── Erfundene Partien ──────────────────────────────────────────────────── */
/* 20 Startwerte, 4 Teile, zwei Kontrollpaare; Umschalten nach 10 Zügen. Zwei Startwerte haben dieselbe Stellung nach Zug 4, gedreht. */
const KL = {...P.KONFIG, start: 942001, n: 20, teile: 4, kontrollStart: 943001, kontrolle: 2, ab: 10, sims: 4, maxZuege: 30, gruppenZug: 4, startbudget: 100, ziel: 100, stellungen: 4, ziehungen: 2000};
function erfinde(x, T, k = KL, o = {}) {
  let uhr = 1e12; const haupt = x.art === 'haupt';
  return x.partien.map((neu, nr) => {
    const gleichAn = x.seed === k.start + 1 ? k.start : x.seed, vorn = mulberry32(gleichAn), hinten = mulberry32(haupt ? 10 * x.seed + nr : x.seed), felder = [], frei = new Set(Array.from({length: 361}, (_, i) => i)), laenge = o.laenge || 20 + 2 * (x.seed % 3);
    for (let i = 0; i < laenge - 2; i++) { const r = i < k.ab ? vorn : hinten; let f; do f = Math.floor(r() * 361); while (!frei.has(f) || f % 2 === 0); frei.delete(f); felder.push(f); }
    if (x.seed === k.start + 1) for (let i = 0; i < felder.length; i++) felder[i] = 360 - felder[i];
    felder.push(-1, o.ohneEnde ? 1 : -1);
    const s = M.nachspielen(felder), r = {neu, konfig: S.konfigSoll(k, x, neu, T), paramsHash: S.kennung(E.PARAMS_DEFAULT, k, x.art, neu, T), aufgabe: null, brett: M.brettHash(s.brett), gefangen: {S: s.gefangen[1], W: s.gefangen[2]}, zuege: felder.map(M.zuGtp).join(' '), farben: 'SW'.repeat(k.maxZuege).slice(0, felder.length), sims: [], punkte: [], q: [], ms: [], zeit: Object.fromEntries(S.ZEITFELDER.map(f => [f, []]))};
    felder.forEach((f, i) => {
      const spaet = haupt && i >= k.ab, zaehlt = P.zaehltPunkte(neu, r.farben[i]), stein = f >= 0, such = spaet ? T + Math.floor(hinten() * 5) : 7, sims = spaet ? 60 + Math.floor(hinten() * 40) : k.sims, a = uhr, sa = a + 3, se = sa + such, e = stein ? se + 2 : a + 1, z = r.zeit; uhr = e;
      r.sims.push(stein ? sims : null); r.punkte.push(stein && i >= k.ab && zaehlt ? sims : 0); r.q.push(stein ? Math.round(100 * (i < k.ab ? vorn() : hinten())) / 100 : null); r.ms.push(e - a);
      const w = haupt && (i === k.ab || i === k.ab + 1); for (const [n, v] of Object.entries({start: a, ende: e, simStart: stein ? sa : null, simEnd: stein ? se : null, budget: haupt ? T : P.KONTROLLBUDGET, fest: spaet ? 0 : k.sims, ab: zaehlt ? k.ab : 0, wechsel: w, baum: stein ? !w && i > 1 : null, abbruch: stein ? spaet ? 'zeit' : 'fest' : null})) z[n].push(v);
    });
    return r;
  });
}
/* Erfundene Endstände: Partie mit Zählvorschau auf Schwarz 20 + seed % 7 − 3,5, auf Weiß −(seed % 5) − 0,5, aus Sicht von Schwarz */
const standVon = (x, neu) => neu === 'S' ? 20 + x.seed % 7 - 3.5 : -(x.seed % 5) - 0.5, gnu = (x, w) => w.map(r => ({hash: r.brett, versuche: 1, stand: standVon(x, r.neu), brettOk: true, fehler: []}));
let basis_ = null; const basis = async () => kopie(basis_ = basis_ || await V.lade(await protokolliere(KL, erfinde, gnu), KL, P.planSumme(KL)));

amStand('Gültiger erfundener Lauf: Punkte, Siegquote, Gruppen und Intervalle nachgerechnet; Bericht nach Bezeichnung und Wert', async () => {
  const daten = await basis(), e = B.werteAus(daten, E.PARAMS_DEFAULT, zaehle, KL); pruefeGleich([e.stand, (e.gruende || []).join(' | ')].join(), 'gueltig,', 'Urteil');
  const seeds = Array.from({length: 20}, (_, i) => 942001 + i), pkt = seeds.map(s => (standVon({seed: s}, 'S') - standVon({seed: s}, 'W')) / 2), mw = pkt.reduce((a, b) => a + b) / 20;
  pruefeGleich([e.startwerte, e.gruppen].join(), '20,19', 'gedrehte Eröffnung ist dieselbe Gruppe'); pruefe(Math.abs(e.punkte.wert - mw) < 1e-12 && e.siege.wert === 1, 'Mittelwerte'); pruefeGleich(e.einheiten[0].gruppe, e.einheiten[1].gruppe, 'Gruppe der ersten beiden');
  /* Intervall mit eigener Ziehung über Gruppen, derselbe Zufallsstrom */
  const r = mulberry32(M.seed32(M.LOSE.bootstrap('punkte-bewertung-stufe2'))), gruppen = [pkt.slice(0, 2), ...pkt.slice(2).map(x => [x])], z = Array.from({length: 2000}, () => { let s = 0, n = 0; for (let i = 0; i < 19; i++) for (const x of gruppen[Math.floor(r() * 19)]) { s += x; n++; } return s / n; }).sort((a, b) => a - b), q = p => { const h = 1999 * p, i = Math.floor(h); return z[i] + (h - i) * (z[i + 1] - z[i]); };
  pruefe(Math.abs(q(0.025) - e.punkte.ci[0]) < 1e-9 && Math.abs(q(0.975) - e.punkte.ci[1]) < 1e-9, `Intervall ${e.punkte.ci} gegen ${q(0.025)}, ${q(0.975)}`);
  const t = B.bericht(e, 'Kopf', B.aufwand(daten.teile)), de = x => `${x > 0 ? '+' : ''}${x.toFixed(2)}`.replace('.', ',');
  pruefe(t.includes(`| Punkte je Partie | ${de(mw)} [${e.punkte.ci.map(de).join('; ')}] | **hilft bei gleicher Suchzeit** |`) && t.includes('| Siegquote in Prozent | 100,0 [100,0; 100,0] | Untergrenze über 48 % |') && t.includes('| mindestens +2 Punkte belegt |') && t.includes('**Stufe 3 vorschlagen: ja.**'), t.slice(0, 1500));
  const mS = seeds.reduce((a, s) => a + standVon({seed: s}, 'S'), 0) / 20, mW = -seeds.reduce((a, s) => a + standVon({seed: s}, 'W'), 0) / 20; pruefe(t.includes(`| Zählvorschau spielt Schwarz | 20 | ${de(mS)} [`) && t.includes(`| Zählvorschau spielt Weiß | 20 | ${de(mW)} [`), 'Farben');
  const s = e.zeit, alle = daten.paare.filter(x => x.plan.art === 'haupt').flatMap(x => x.partien.flatMap(p => p.sims.map((n, i) => ({n, neu: p.farben[i] === p.neu, i})).filter(y => y.i >= 10 && y.n !== null))), mittel = l => l.reduce((a, b) => a + b.n, 0) / l.length; pruefe(Math.abs(s.neu.sims.mittel - mittel(alle.filter(x => x.neu))) < 1e-9 && Math.abs(s.heute.sims.mittel - mittel(alle.filter(x => !x.neu))) < 1e-9 && s.neu.n + s.heute.n === alle.length, 'Simulationen je Seite');
  pruefeGleich(e.fairness.jeJob.map(j => j.job).sort().join(), e.jobs.map(j => j.id).sort().join(), 'Fairness je Job'); pruefe(e.jobs.every(j => j.fairness > 0 && j.simsHeute > 0), 'Werte je Job');
  pruefeGleich([e.jobs.length, e.jobs[1].T, e.jobs[1].M, t.includes('4 Kalibrierungen, davon 0 abgelehnt')].join(), `4,${K.budget(120, KL)},120,true`, 'Kalibrierungen im Bericht');
});
amStand('Verworfene Paarversuche und Kalibrierungen ändern kein Ergebnis; offene Arbeit sperrt jede Einsicht', async () => {
  const ohne = B.werteAus(await basis(), E.PARAMS_DEFAULT, zaehle, KL), sp = await protokolliere(KL, erfinde, gnu, {kaputt: {0: 2, 3: 1}}), daten = await V.lade(sp, KL, P.planSumme(KL)), mit = B.werteAus(daten, E.PARAMS_DEFAULT, zaehle, KL), kern = e => JSON.stringify([e.punkte, e.siege, e.fairness.wert, e.zeit, e.einheiten]);
  pruefeGleich(mit.stand, 'gueltig', String(mit.gruende)); pruefe(kern(mit) === kern(ohne), 'Werte und Intervalle gleich'); const st = B.aufwand(daten.teile); pruefeGleich([st.kalibriert, st.abbrueche, st.verworfenePaare, st.verworfen > 0].join(), '7,3,3,true', 'im Aufwand stehen sie');
  const o = V.teilName(2), letzte = Object.keys(sp.da[o]).filter(n => /^\d{4}/.test(n)).sort().at(-1); delete sp.da[o][letzte]; const offen = B.werteAus(await V.lade(sp, KL, P.planSumme(KL)), E.PARAMS_DEFAULT, zaehle, KL), t = B.bericht(offen, 'Kopf');
  pruefeGleich([offen.stand, Object.keys(offen).join('+')].join(), 'offen,stand+offen', 'nur der technische Stand'); pruefe(/Noch nicht abgeschlossen/.test(t) && !/Siegquote|Punkte je Partie|hilft|schadet/.test(t), t);
});
amStand('Gespeicherte Kalibrierung, die sich nicht nachrechnen lässt, und veränderte Daten fallen beim Laden auf', async () => {
  const gut = await protokolliere(KL, erfinde, gnu), {packe, entpacke} = require(`${R}protokoll.js`), lies = async f => { const sp = new Speicher(); sp.da = Object.fromEntries(Object.entries(gut.da).map(([o, d]) => [o, {...d}])); f(sp.da[V.teilName(1)]); return (await V.lade(sp, KL, P.planSumme(KL))).gruende.join(' | '); };
  pruefeGleich(await lies(() => {}), '', 'unverändert'); pruefe(/Prüfsumme/.test(await lies(d => { const n = Object.keys(d).find(x => x.startsWith('kal-')); d[n] = packe({...entpacke(d[n]), d1: []}); })), 'veränderte Messung'); pruefe(/Prüfsumme/.test(await lies(d => { const n = Object.keys(d).find(x => /^H.*-1\.json/.test(x)); d[n] = packe([]); })), 'veränderte Partien');
  const y = {id: 'k', M: 120, T: K.budget(120, KL), M2: 100}; pruefeGleich(V.pruefeKalibrierung(() => rohKal(120, 100, KL), y, 4, KL).join(), '', 'nachgerechnet'); for (const f of ['M', 'T', 'M2']) pruefe(new RegExp(`${f} `).test(V.pruefeKalibrierung(() => rohKal(120, 100, KL), {...y, [f]: y[f] + 1}, 4, KL).join()), `${f} verändert`);
  const fremd = await V.lade(gut, KL, 'anderer Plan'); pruefe(/Planprüfsumme/.test(fremd.gruende.join()), 'anderer Plan');
});

amStand('Jede Regel aus §6: ein eingebauter Fehler ergibt KEIN URTEIL mit dem richtigen Grund und ohne Ergebniszahl', async () => {
  const H = d => d.paare.find(x => x.plan.art === 'haupt'), C = d => d.paare.find(x => x.plan.art === 'kontrolle'), p0 = d => H(d).partien[0], spaet = (r, zaehlt) => r.sims.findIndex((s, i) => i >= 12 && s !== null && (r.farben[i] === r.neu) === zaehlt);
  const neueFolge = (r, f) => { const z = r.zuege.split(' '); f(z); r.zuege = z.join(' '); };
  const faelle = [
    ['Paar fehlt', /Nr\. 1: 1 Paare fehlen/, d => { d.paare.shift(); }], ['Paar doppelt', /Nr\. 1: .*doppelt/, d => { d.paare.push(d.paare[0]); }], ['nur eine Partie', /nicht genau zwei Partien/, d => { H(d).partien.pop(); }],
    ['ohne freigegebene Kalibrierung', /ohne freigegebene/, d => { H(d).kal.status = 'abgelehnt'; }], ['ungleiche Budgets im Paar', /Nr\. 1: .*Einstellungen/, d => { p0(d).konfig.budgetMs++; }], ['fremdes T', /Einstellungen/, d => { H(d).kal = {...H(d).kal, T: H(d).kal.T + 1}; }],
    ['vertauschte Farben', /Zählvorschau auf W statt S/, d => { H(d).partien.reverse(); }], ['Parameter', /Kennung der Parameter/, d => { p0(d).paramsHash = 'x'; }], ['Aufgabe', /Aufgabe/, d => { p0(d).aufgabe = 'S'; }], ['Reihenfolge der Partien', /nicht nacheinander/, d => { const z = H(d).partien[1].zeit; for (const f of ['start', 'ende', 'simStart', 'simEnd']) z[f] = z[f].map(x => x === null ? null : x - 1e8); }],
    ['illegaler Zug', /Nr\. 2/, d => { neueFolge(p0(d), z => { z[5] = z[4]; }); }], ['anderes Endbrett', /Endstellung/, d => { p0(d).brett = 'x'; }], ['Gefangene', /Endstellung/, d => { p0(d).gefangen.S++; }], ['abgeschnitten', /weder mit zwei Pässen/, d => { const r = p0(d); neueFolge(r, z => z.pop()); r.farben = r.farben.slice(0, -1); for (const l of [r.sims, r.punkte, r.q, r.ms, ...Object.values(r.zeit)]) l.pop(); }],
    ['Farbfolge', /passen nicht zusammen/, d => { p0(d).farben = `W${p0(d).farben.slice(1)}`; }], ['Protokoll zu kurz', /passen nicht zusammen/, d => { p0(d).zeit.simEnd.pop(); }], ['Anfang verschieden', /Nr\. 2: .*bis Zug 10 nicht gleich/, d => { p0(d).q[3] += 0.5; }], ['Kontrolle verschieden', /Nr\. 2: .*Kontrollpartien/, d => { C(d).partien[1].q[12] += 0.5; }],
    ['Kontrolle mit Zeitbudget', /Nr\. 3: .*feste Simulationszahl/, d => { C(d).partien[0].zeit.fest[12] = 0; }], ['Kontrolle mit anderer Zahl', /statt 4 Simulationen/, d => { for (const r of C(d).partien) { r.sims[3] = 5; } }],
    ['null Simulationen', /Nr\. 3: .*0 Simulationen/, d => { const r = p0(d), i = spaet(r, false); r.sims[i] = 0; }], ['Q fehlt', /Q fehlt/, d => { const r = p0(d); r.q[spaet(r, true)] = null; }], ['Pass mit Suche', /Pass mit Suche/, d => { const r = p0(d); r.sims[r.sims.length - 1] = 5; }], ['fehlende Zeitmarke', /Zeitmarken fehlen/, d => { const r = p0(d); r.zeit.simEnd[spaet(r, true)] = null; }],
    ['Zähler falsch', /Punktebewertungen bei/, d => { const r = p0(d); r.punkte[spaet(r, true)]--; }], ['Zählen auf der falschen Seite', /Punktebewertungen bei/, d => { const r = p0(d), i = spaet(r, false); r.punkte[i] = r.sims[i]; }], ['Zählen vor dem Umschalten', /4 Punktebewertungen/, d => { for (const r of H(d).partien) r.punkte[2] = 4; }], ['Schalter auf der falschen Seite', /falschen Seite/, d => { p0(d).zeit.ab[1] = 10; }],
    ['falsches Budget eines Zugs', /Budget 7 statt/, d => { p0(d).zeit.budget[15] = 7; }], ['Phasenwechsel zu spät', /Phasenwechsel/, d => { const w = p0(d).zeit.wechsel; w[10] = false; w[12] = true; }], ['alter Baum', /Baum über den Phasenwechsel/, d => { p0(d).zeit.baum[10] = true; }], ['Abbruch vor T', /Zeitabbruch nach/, d => { const r = p0(d), i = spaet(r, true); r.zeit.simEnd[i] = r.zeit.simStart[i] + H(d).kal.T - 1; }],
    ['Limit behauptet', /Abbruchgrund limit/, d => { const r = p0(d); r.zeit.abbruch[spaet(r, true)] = 'limit'; }], ['Suche länger als der Zug', /nicht im Zug/, d => { const r = p0(d), i = spaet(r, true); r.zeit.simEnd[i] = r.zeit.ende[i] + 1; }], ['Zugdauer', /Zugzeiten/, d => { p0(d).ms[3]++; }],
    ['GNU-Go-Urteil fehlt', /Nr\. 4: .*fehlt/, d => { H(d).urteile = null; }], ['anderes Brett bewertet', /andere Endstellung/, d => { H(d).urteile[0].hash = 'x'; }], ['ohne Neustart', /ohne Neustart/, d => { Object.assign(H(d).urteile[0], {stand: null, fehler: ['x']}); }], ['Stand 0', /ohne Neustart/, d => { H(d).urteile[0].stand = 0; }], ['Grund aus dem Protokoll', /Kette/, d => { d.gruende.push('Nr. 1: Kette'); }]
  ];
  for (const [name, muster, f] of faelle) { const d = await basis(); f(d); const e = B.werteAus(d, E.PARAMS_DEFAULT, zaehle, KL), t = B.bericht(e, 'Kopf'); pruefe(e.stand === 'kein-urteil' && e.gruende.some(g => muster.test(g)), `${name}: ${(e.gruende || ['nicht erkannt']).slice(0, 3).join(' | ')}`); pruefe(Object.keys(e).join() === 'stand,gruende' && !/Siegquote|Punkte je Partie|hilft|schadet/.test(t), `${name}: Ergebnis im Bericht`); }
});
amStand('15 Ausfälle sind erlaubt, 16 nicht; Gründe; weniger als zwei Gruppen', async () => {
  const aus = async (n, k = KL) => { const d = await basis(); d.paare.filter(x => x.plan.art === 'haupt').slice(0, n).forEach(x => { x.urteile[1] = {...x.urteile[1], stand: null, versuche: 2, fehler: ['x']}; }); return B.werteAus(d, E.PARAMS_DEFAULT, zaehle, k); };
  const a = await aus(15), b = await aus(16); pruefeGleich([a.stand, a.startwerte, a.ausfaelle.length, /zweimal|Neustart/.test(a.ausfaelle[0].grund)].join(), 'gueltig,5,15,true', '15'); pruefeGleich(a.zeit.neu.n, (await aus(0)).zeit.neu.n, 'ihre Suchen bleiben in der Zeitkontrolle'); pruefe(b.stand === 'kein-urteil' && /16 Startwerte/.test(b.gruende.join()), '16');
  const e = await aus(19, {...KL, ausfall: 20}); pruefe(e.stand === 'kein-urteil' && /zwei Gruppen/.test(e.gruende.join()), 'eine Gruppe');
  for (const [grund, o, k] of [['Partie endet vor Zug 11', {laenge: 10}, KL], ['Partie erreicht das Zuglimit', {laenge: 30, ohneEnde: true}, KL]]) { const d = await basis(), x = d.paare.find(y => y.plan.art === 'haupt'); x.partien = erfinde(x.plan, x.kal.T, k, o); if (o.laenge === 10) x.partien[1] = {...kopie(x.partien[0]), neu: x.partien[1].neu, konfig: x.partien[1].konfig, paramsHash: x.partien[1].paramsHash, zeit: {...x.partien[1].zeit}}; x.urteile = gnu(x.plan, x.partien); const e2 = B.werteAus(d, E.PARAMS_DEFAULT, zaehle, k); pruefeGleich([e2.stand, (e2.gruende || []).join(' | '), e2.ausfaelle && e2.ausfaelle.map(a => a.grund).join()].join(), `gueltig,,${grund}`, grund); }
});

/* ── Zeitkontrolle ──────────────────────────────────────────────────────── */
const such = (job, wer, T, ms, n = 1) => Array.from({length: n}, () => ({job, wer, T, ms, sims: 9, grund: 'zeit'}));
test('Fairnessquotient: verschiedene T und ungleich viele Suchen ergeben 1; gegenläufige Jobs fallen im Bericht auf; Randwerte gelten', () => {
  const a = Zeit.fairness([...such('a', 'neu', 1000, 1010, 3), ...such('a', 'heute', 1000, 1010, 9), ...such('b', 'neu', 2000, 2020, 8), ...such('b', 'heute', 2000, 2020, 2)], 'neu', 'heute', [0.99, 1.01]); pruefe(Math.abs(a.wert - 1) < 1e-12 && a.ok, `gleicher Anteil: ${a.wert}`);
  const b = Zeit.fairness([...such('a', 'neu', 1000, 1030), ...such('a', 'heute', 1000, 1000), ...such('b', 'neu', 1000, 1000), ...such('b', 'heute', 1000, 1030)], 'neu', 'heute', [0.99, 1.01]); pruefeGleich([b.wert, b.ok, b.ausserhalb.join('+'), b.max].join(), '1,true,a+b,1.03', 'gegenläufig');
  for (const [q, ok] of [[0.99, true], [1.01, true], [0.98999, false], [1.01001, false], [null, false]]) pruefeGleich(Zeit.erlaubt(q, [0.99, 1.01]), ok, `Quotient ${q}`); pruefeGleich(Zeit.fairness(such('a', 'neu', 10, 10), 'neu', 'heute', [0.99, 1.01]).wert, null, 'leerer Nenner');
  const d = Zeit.diagnose([...such('a', 'neu', 100, 100, 97), ...such('a', 'neu', 100, 190), ...such('a', 'neu', 100, 191), {...such('a', 'neu', 100, 150)[0], grund: 'limit'}]); pruefeGleich([d.fenster, d.n, d.unter99, d.limit, d.max].join(), '98,100,true,1,91', 'Diagnose'); pruefeGleich(Zeit.diagnose([...such('a', 'neu', 100, 100, 99), ...such('a', 'neu', 100, 300)]).unter99, false, 'genau 99 %');
});
amStand('Unter 99 % im Fenster bleibt der Lauf gültig; ein unzulässiger Quotient bei 100 % im Fenster nicht', async () => {
  const dehne = (d, wer, ms) => { for (const x of d.paare) if (x.plan.art === 'haupt') for (const r of x.partien) { let plus = 0; const z = r.zeit; r.sims.forEach((s, i) => { const um = s !== null && i >= 10 && (wer === 'alle' || (r.farben[i] === r.neu) === (wer === 'neu')) ? ms : 0; z.start[i] += plus; if (s !== null) { z.simStart[i] += plus; z.simEnd[i] += plus + um; } plus += um; z.ende[i] += plus; r.ms[i] = z.ende[i] - z.start[i]; }); if (r === x.partien[0]) { const v = plus, y = x.partien[1].zeit; for (const f of ['start', 'ende', 'simStart', 'simEnd']) y[f] = y[f].map(t => t === null ? null : t + v); } } };
  const a = await basis(); dehne(a, 'alle', 95); const e = B.werteAus(a, E.PARAMS_DEFAULT, zaehle, KL); pruefeGleich([e.stand, e.zeit && e.zeit.neu.unter99, e.zeit && e.zeit.neu.fenster].join(), 'gueltig,true,0', String(e.gruende)); pruefe(/unter 99 %/.test(B.bericht(e, 'x')), 'Hinweis im Bericht');
  const b = await basis(); dehne(b, 'neu', 20); const f = B.werteAus(b, E.PARAMS_DEFAULT, zaehle, KL); pruefe(f.stand === 'kein-urteil' && f.gruende.length === 1 && /Fairnessquotient/.test(f.gruende[0]), String(f.gruende)); pruefe(V.pruefe(b, E.PARAMS_DEFAULT, KL).suchen.every(s => Zeit.imFenster(s)), 'dabei 100 % im Fenster');
});
test('§5: die Beispiele der Tabelle, +2 als Obergrenze, 48 % als Untergrenze, entschieden vor dem Runden', () => {
  const u = (p, s) => { const x = B.urteil(p, [s, 0.6]); return [x.richtung.split(' ')[0], x.marke.split(' ').at(-1), x.stufe3].join(); };
  for (const [p, s, soll] of [[[0.1, 0.7], 0.49, 'hilft,ausgeschlossen,true'], [[1.1, 2.7], 0.49, 'hilft,offen,true'], [[0, 4], 0.49, 'Richtung,offen,false'], [[1.2, 2.8], 0.48, 'hilft,offen,false'], [[2, 3.6], 0.4801, 'hilft,belegt,true'], [[0.5, 2], 0.5, 'hilft,offen,true'], [[-3, -0.001], 0.5, 'schadet,ausgeschlossen,false'], [[-3, 0], 0.5, 'Richtung,ausgeschlossen,false'], [[0.0001, 1.9999], 0.480001, 'hilft,ausgeschlossen,true'], [[1.9999, 3], 0.479999, 'hilft,offen,false']]) pruefeGleich(u(p, s), soll, JSON.stringify([p, s]));
});

/* ── Vorprüfung ─────────────────────────────────────────────────────────── */
const KV = {...P.KONFIG, stellungen: 12}, zaehlung = (o = {}) => ({bretter: 2200, kuenstlich: 1000, enden: 1200, durchgaenge: [0, 0, ...Array(10).keys()].map((i, n) => ({beginnt: n < 2 || i % 2 === 0 ? 'alt' : 'neu', aufwaermen: n < 2, alt: {ms: 100, werte: 'w', n: 2200, unveraendert: true}, neu: {ms: n < 2 ? 900 : 20 + i, werte: 'w', n: 2200, unveraendert: true, ...o}}))});
/* abw: M₂ je Job (oder mehrere bei Neustarts). ms: Suchzeit je Variante über T */
const vorJobs = (abw = {}, ms = {A: 1, B: 1, C: 1}, o = {}) => Array.from({length: 10}, (_, i) => {
  const job = i + 1, kopf = v => ({versuch: v, jobId: v, runner: 'r', cpu: 'c', node: 'n'}), T = K.budget(2559), l = abw[job] || [2559], e = [];
  l.forEach((m2, j) => { const v = j + 1, kalId = `k${job}-${v}`; if (j) e.push({art: 'abbruch', versuch: v, fuer: j, beleg: {lage: 'belegt', grund: 'x', zeit: 'z'}}); e.push({art: 'kal-registriert', ...kopf(v), kalId, nummer: 1}, {art: 'kal-gesichert', versuch: v, kalId, M: 2559, T, M2: m2, daten: {name: 'x'}}); if (job <= 3 && K.stufe(m2) !== 'ueber') { e.push({art: 'vergleich-registriert', ...kopf(v), T}); if (j === l.length - 1) e.push({art: 'vergleich-gesichert', versuch: v, daten: {name: 'y'}}); } });
  const mess = (wer, n) => [({A: 2400, B: 1200, C: 2000})[wer] + n, wer === 'A' ? 0 : ({B: 1200, C: 2000})[wer] + n, 1, 1 + T + ms[wer], 'zeit'];
  return {job, zustand: Z.spieleNach(e.map((x, n) => ({nr: n + 1, ...x})), {k: KV, job}), pruefung: [], vergleich: job <= 3 ? Array.from({length: 12}, (_, n) => ({A: mess('A', n), B: mess('B', n), C: mess('C', n)})) : null, ...o[job]};
});
test('Vorprüfung: die Messung der Zählfunktion kommt mit ihrem Protokoll in den Bericht', async () => {
  const summe = P.planSumme(KV), lies = async f => { const sp = new Speicher(), p = new Protokoll(sp, 'zaehlung'); await p.lade(); await f(p, {versuch: 1, lauf: '1', jobId: 1, runner: 'r', cpu: 'c', node: 'v22', plan: summe}, sp); const l = await W.lade(sp, KV), e = W.werteAus(vorJobs(), l.zaehlung, KV, l.zaehlungFehler); return [e.stand, e.gruende.length, e.offen.join()].join(); };
  const ok = (p, k) => p.schreibe('zaehlung-registriert', k).then(() => p.schreibe('zaehlung-gesichert', {versuch: 1}, {name: 'zaehlung.json.gz', wert: zaehlung()}));
  pruefeGleich(await lies(ok), 'bestanden,0,', 'vollständig'); pruefeGleich(await lies(async () => {}), 'offen,0,Messung der Zählfunktion', 'nie gestartet'); pruefeGleich(await lies((p, k) => p.schreibe('zaehlung-registriert', k)), 'offen,0,Messung der Zählfunktion', 'ohne Abschluss');
  pruefeGleich(await lies((p, k) => ok(p, {...k, plan: 'x'})), 'ungültig,1,', 'andere Planprüfsumme'); pruefeGleich(await lies(p => p.schreibe('zaehlung-gesichert', {versuch: 1}, {name: 'zaehlung.json.gz', wert: zaehlung()})), 'ungültig,1,', 'ohne Registrierung');
  pruefeGleich(await lies(async (p, k) => { await p.schreibe('zaehlung-registriert', k); await p.schreibe('ausgeschlossen', {versuch: 2, fuer: 1, beleg: {lage: 'ausgeschlossen', grund: 'x', zeit: 'z'}}); }), 'ungültig,1,', 'Abbruch von Hand'); pruefe(/^ungültig/.test(await lies(async (p, k, sp) => { await ok(p, k); sp.da.zaehlung['zaehlung.json.gz'] = Buffer.from('x'); })), 'veränderter Datensatz');
});
test('Vorprüfung: der Bericht nennt Abbrüche, Fehlstarts auch nach dem Anhalten und abgebrochene Starts je Job', () => {
  const b = lage => ({lage, grund: 'x', zeit: 'z'}), e = (...l) => l.map((x, i) => ({nr: i + 1, ...x})), fs_ = v => ({art: 'fehlstart', versuch: 9, fuer: v, beleg: b('belegt')}), sa = {art: 'start-abgebrochen', versuch: 9, fuer: 1, beleg: b('ausgeschlossen')}, lies = (l, job) => Z.spieleNach(l, {k: KV, job});
  const text = (o, z = lies([], 'zaehlung'), zl = zaehlung()) => { const a = W.werteAus(vorJobs({}, undefined, o), zl, KV, [], z); return [a.stand, W.bericht(a, 'Kopf')]; };
  const [s0, t0] = text({}); pruefe(s0 === 'bestanden' && /## Ausfälle und Fehlstarts\n\nKeine protokolliert\./.test(t0), 'ohne Ausfall');
  const [s1, t1] = text({4: {zustand: lies(e(fs_(1), fs_(2), fs_(3), fs_(4), fs_(5)), 4)}}, lies(e(sa), 'zaehlung'), null); pruefeGleich(s1, 'offen', 'angehalten ist noch offen');
  pruefe(t1.includes('| Zählfunktion | 0 | 0 | 0 | 1 | angehalten |') && t1.includes('| Job 4 | 0 | 5 | 2 | 0 | angehalten |') && !/\| Job 5 \| 0/.test(t1), t1);
  const [s2, t2] = text({}, lies(e(fs_(1), {art: 'zaehlung-registriert', versuch: 2, jobId: 1, runner: 'r', cpu: 'c', node: 'v'}, {art: 'abbruch', versuch: 3, fuer: 2, beleg: b('belegt')}), 'zaehlung')); pruefe(s2 === 'bestanden' && t2.includes('| Zählfunktion | 1 | 1 | 0 | 0 | – |'), 'ändert das Urteil nicht');
});
test('Vorprüfung: null, eine und zwei Zielverfehlungen, über 20 %, Neustart nach fertiger Kalibrierung, offene Jobs', () => {
  const st = (...a) => W.werteAus(vorJobs(...a), zaehlung(), KV); const gut = st(); pruefeGleich([gut.stand, gut.gruende.join(' | '), gut.kalibrierungen.length, gut.verfehlt].join(), 'bestanden,,10,0', 'ohne Verfehlung');
  pruefeGleich([st({5: [2900]}).stand, st({5: [2900], 7: [2250]}).stand, st({5: [3100]}).stand, st({2: [3100]}).stand].join(), 'bestanden,nicht bestanden,nicht bestanden,nicht bestanden', 'eine, zwei, über der Grenze');
  const n = st({1: [2900, 2559]}); pruefeGleich([n.stand, n.kalibrierungen.length, n.verfehlt].join(), 'bestanden,11,1', 'beide Kalibrierungen zählen'); pruefeGleich(st({1: [2900, 2559], 6: [2900]}).stand, 'nicht bestanden', 'zusammen zwei'); pruefeGleich(st({1: [2559, 2559, 2559, 2559]}).stand, 'ungültig', 'dritter Abbruch');
  const offen = W.werteAus(vorJobs({}, undefined, {4: {zustand: Z.spieleNach([], {k: KV, job: 4})}}), zaehlung(), KV); pruefeGleich([offen.stand, offen.offen.join()].join(), 'offen,job-04', 'angehaltener Job schließt nicht ab'); pruefeGleich(W.werteAus(vorJobs(), null, KV).stand, 'offen', 'Zählung fehlt noch');
  pruefeGleich(W.werteAus(vorJobs({}, undefined, {4: {pruefung: ['M falsch']}}), zaehlung(), KV).stand, 'ungültig', 'nicht nachrechenbar');
  pruefeGleich(Array.from({length: 120}, (_, i) => W.reihenfolge(i)).reduce((m, r) => { m[r] = (m[r] || 0) + 1; return m; }, {}).BCA, 20, 'jede Reihenfolge 20-mal'); pruefeGleich(new Set(W.PERM).size, 6, 'sechs Reihenfolgen');
});
test('Vorprüfung: Vergleich A/B/C, Fairness, Zählfunktion, Bericht', () => {
  const T = K.budget(2559), st = ms => W.werteAus(vorJobs({}, ms), zaehlung(), KV), e = st({A: 0, B: 0, C: 10}), u = W.simsUebersicht(e.suchen); pruefeGleich([e.stand, e.suchen.length].join(), 'bestanden,108', 'Suchen'); pruefe(Math.abs(e.fairness.wert - (T + 10) / T) < 1e-12, 'C durch A'); pruefeGleich([u.A.median, u['C/A'].n].join(), '2405.5,36', 'Simulationen'); pruefe(Math.abs(u['C/B'].p90 - 2000 / 1200) < 0.01 && u['C/A'].median < 1, 'Quotienten');
  pruefe(st({A: 0, B: 0, C: 30}).stand === 'nicht bestanden' && /Fairnessquotient/.test(st({A: 0, B: 0, C: 30}).gruende.join()), 'unfair'); pruefeGleich(st({A: 0, B: 500, C: 0}).stand, 'bestanden', 'B geht nicht in die Fairness ein'); pruefe(st({A: -1, B: 0, C: 0}).stand === 'ungültig', 'Abbruch vor T');
  const null_ = vorJobs(); null_[0].vergleich[3].B[0] = 0; pruefeGleich(W.werteAus(null_, zaehlung(), KV).stand, 'ungültig', 'null Simulationen'); const kurz = vorJobs(); kurz[1].vergleich.pop(); pruefeGleich(W.werteAus(kurz, zaehlung(), KV).stand, 'ungültig', 'fehlende Stellung');
  const z = W.werteZaehlungAus(zaehlung()); pruefe(!z.gruende.length && Math.abs(z.median - 0.245) < 1e-12 && Math.abs(z.ersparnis - 75.5) < 1e-9, `Median ohne Aufwärmen: ${z.median}`); pruefeGleich(W.werteAus(vorJobs(), zaehlung({ms: 130}), KV).stand, 'bestanden', 'langsamer, aber wertgleich: bestanden');
  for (const [n, o] of Object.entries({'andere Punktzahl': {werte: 'x'}, 'verändertes Brett': {unveraendert: false}, 'zu wenige Bretter': {n: 999}})) pruefeGleich(W.werteAus(vorJobs(), zaehlung(o), KV).stand, 'ungültig', n); const schief = zaehlung(); schief.durchgaenge[3].beginnt = 'alt'; pruefe(W.werteZaehlungAus(schief).gruende.length === 1, 'Reihenfolge');
  const t = W.bericht(e, 'Kopf'); pruefe(t.includes('**Bestanden.**') && t.includes('Zeitersparnis 75,5 %') && t.includes('10 abgeschlossen, 0 verfehlen das Ziel (95-%-Intervall für den Anteil 0 bis 31 %)') && t.includes('| mittleres T | 2232 | 273,0 | 109,2 | 297,6 | 8,9 |'), t); pruefe(/Ungültig/.test(W.bericht(st({A: -1, B: 0, C: 0}), 'x')), 'ungültig im Bericht');
});
amStand('Echte Suchprozesse: Kalibrierung und Vergleich mit winzigem Budget, Testbretter mit fester Prüfsumme, Bewertungen echter Suchen gleich der Referenz', async () => {
  const {Prozess} = require(`${R}suche.js`), k = {...P.KONFIG, startbudget: 40, ziel: 40, stellungen: 4}, kal = async () => { const r = await W.kalibriere(alt(), k); pruefeGleich(r.roh.d1.length + r.roh.d2.length, 8, 'Messungen'); pruefe(r.M > 0 && r.T === K.budget(r.M, k) && r.roh.d2.every(m => m[3] - m[2] >= r.T), 'Budget eingehalten'); };
  const vgl = async () => { const l = await W.vergleiche(alt(), 40, 3, 1), v = W.werteVergleichAus(1, 40, l, 3); pruefeGleich([v.gruende.join(), v.suchen.length].join(), ',9', 'Vergleich'); };
  /* Dieselben Bretter in beiden Ständen, je ein Prozess; die Rollout-Enden kommen aus echten Suchen mit Zählvorschau */
  const bretter = async () => { const p = [new Prozess(path.join(alt(), 'referenz.html')), new Prozess(path.join(alt(), 'index.html'))]; try { const enden = await p[1].frage({was: 'enden'}), alle = [...P.kuenstliche().map(b => Buffer.from(b).toString('base64')), ...enden]; pruefeGleich(P.brettSumme(alle.map(t => Buffer.from(t, 'base64'))), P.BRETTER_SHA, 'Prüfsumme der 2 200 Testbretter'); const r = await Promise.all(p.map(async x => { await x.frage({was: 'bretter', bretter: alle}); return x.frage({was: 'zaehle'}); })); pruefe(r[0].werte === r[1].werte && r.every(x => x.n === 2200 && x.unveraendert && x.ms > 0), 'gleiche Punktzahlen'); } finally { for (const x of p) x.ende(); } };
  await Promise.all([kal(), vgl(), bretter()]);
  const p = new Prozess(path.join(alt(), 'index.html')); let f = null; try { await p.frage({was: 'unsinn'}); } catch (e) { f = e; } p.ende(); pruefe(f, 'ein Fehler im Prozess kommt an');
});
/* ── Lauf 1 im Repo ─────────────────────────────────────────────────────── */
/* Jede Zahl im Nachtrag gehört zu einer bestimmten Bezeichnung (§8). Tabellenzeilen stehen wörtlich so im Bericht, alles andere wird hier aus den Werten gebildet. */
function fehlerImNachtrag(doc, e, bericht, st, stufe1) {
  const fehler = [], zeilen = doc.split('\n'), r = Math.round, tsd = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), z = B.zahl, pkt = x => z(x, 2, true), proz = x => z(100 * x, 1), elo = p => r(400 * Math.log10(p / (1 - p)));
  const ci = (m, f = pkt) => `[${m.ci.map(f).join('; ')}]`, je = new Map(), laengen = e.einheiten.flatMap(x => x.zuege), f = e.fairness, T = e.jobs.map(j => j.T), halb = (e.punkte.ci[1] - e.punkte.ci[0]) / 2;
  const zeile = (anfang, wert) => { const t = zeilen.filter(x => x.startsWith(anfang)); if (t.length !== 1 || !t[0].startsWith(anfang + wert)) fehler.push(anfang + wert); };
  for (const x of e.einheiten) je.set(x.gruppe, (je.get(x.gruppe) || 0) + 1);
  const ausBericht = bericht.split('\n').filter(x => /^\| (Punkte je Partie|Siegquote|Vergleich mit|Zählvorschau|heute|Abstand nach) /.test(x) && !/ \/ /.test(x));
  if (ausBericht.length !== 10) fehler.push(`${ausBericht.length} Tabellenzeilen im Bericht`);
  for (const x of ausBericht) zeile(x.slice(0, x.indexOf(' | ') + 3), x.slice(x.indexOf(' | ') + 3));
  zeile('**Status: ', `gültig.** Alle ${tsd(P.KONFIG.n + P.KONFIG.kontrolle)} Paare sind da, die ${P.KONFIG.kontrolle} Kontrollpaare sind vollständig gleich, ${e.ausfaelle.length} Startwerte fielen weg.`);
  zeile('**Stufe 3 vorschlagen: ', `${e.urteil.stufe3 ? 'ja' : 'nein'}.**`);
  zeile('- **Je Startwert:** ', `${tsd(e.vorzeichen.besser)} mit mehr Punkten für die Zählvorschau, ${e.vorzeichen.schlechter} mit weniger, ${e.vorzeichen.gleich} gleich. Streuung ${z(e.streuung, 1)} Punkte.`);
  zeile('- **Simulationen:** ', `im Median ${tsd(e.zeit.neu.sims.median)} mit Zählvorschau, ${tsd(e.zeit.heute.sims.median)} mit dem heutigen Bewerter, also das ${z(e.zeit.neu.sims.median / e.zeit.heute.sims.median, 2)}-Fache.`);
  zeile('- **Schlusszählung des Spiels** statt GNU Go: ', `${pkt(e.eigen.punkte.wert)} ${ci(e.eigen.punkte)}. In ${e.eigen.andererSieger} Startwerten `);
  zeile('- **Länge:** ', `im Mittel ${r(laengen.reduce((a, b) => a + b, 0) / laengen.length)} Züge, höchstens ${Math.max(...laengen)}.`);
  zeile('- **Erster Pass ab Zug 201:** ', `mit Zählvorschau im Mittel bei Zug ${r(e.ersterPass.neu)}, mit dem heutigen Bewerter bei Zug ${r(e.ersterPass.heute)}. In Stufe 1 lagen beide fast gleichauf (${r(stufe1.ersterPass.neu)} und ${r(stufe1.ersterPass.heute)}).`);
  zeile('- **In Elo umgerechnet** ', `sind ${proz(e.siege.wert)} % Siege rund ${elo(e.siege.wert)} Elo (${e.siege.ci.map(elo).join(' bis ')}).`);
  zeile('- **Gleiche Eröffnungen:** ', `Die ${tsd(e.startwerte)} Startwerte führen nach 80 Zügen zu ${tsd(e.gruppen)} verschiedenen Stellungen, die häufigste kommt ${Math.max(...je.values())}-mal vor.`);
  zeile('- **Mehr Suche verstärkt den Unterschied der Bewerter.** ', `In Stufe 1 waren es mit 120 Simulationen ${pkt(stufe1.punkte.wert)} Punkte ${ci(stufe1.punkte)}, hier rund ${['', '', '', '', 'vier', 'fünf', 'sechs'][r(e.punkte.wert / stufe1.punkte.wert)]}mal so viel.`);
  zeile('- **Fairnessquotient:** ', `${z(f.wert, 5)}, zulässig ${f.grenze.map(x => z(x, 2)).join(' bis ')}. Je Job ${z(f.min, 4)} bis ${z(f.max, 4)}, ${f.ausserhalb.length} von ${f.jeJob.length} außerhalb.`);
  zeile('- **Kalibrierungen:** ', `${e.jobs.length}, ${e.jobs.every(j => j.nummer === 1 && j.status === 'freigegeben') ? 'alle im ersten Versuch freigegeben' : 'nicht alle im ersten Versuch'}. T von ${tsd(Math.min(...T))} bis ${tsd(Math.max(...T))} ms, größte Abweichung vom Zielwert ${proz(Math.max(...e.jobs.map(j => j.abweichung)))} %.`);
  zeile('| Runner-Stunden, alle Jobs | 210 bis 230 | ', `${z(st.jobs, 1)} |`); zeile('| Streuung je Startwert | ', `${z(stufe1.streuung, 1)} Punkte | ${z(e.streuung, 1)} Punkte |`); zeile('| Halbe Breite des Punkteintervalls | 0,80 Punkte | ', `${z(halb, 2)} Punkte |`);
  zeile('Von den ', `${z(st.jobs, 1)} Stunden entfielen ${z(st.kalibrierungen, 1)} auf Kalibrierungen und ${z(st.paare, 1)} auf Partien. ${st.verworfen === 0 ? 'Verworfene Arbeit gab es nicht.' : ''}`);
  const n = [...doc.matchAll(/[+−]?\d+,\d+ \[[^\]]+\]/g)].length; if (n !== 14) fehler.push(`${n} statt 14 Werte mit Intervall`);
  return fehler;
}
amStand('Lauf 1 im Repo: Aus den Rohdaten entsteht Zeichen für Zeichen derselbe Bericht, der Nachtrag nennt jede Zahl bei der richtigen Bezeichnung', () => {
  const lies = (d, o = 'punkte-bewertung-stufe2') => fs.readFileSync(path.join(__dirname, '../docs/daten', o, 'lauf1', d)), zeilen = d => zlib.gunzipSync(lies(d)).toString('utf8').split('\n').filter(Boolean).map(x => JSON.parse(x));
  const k = P.hauptfestlegung(), summe = P.planSumme(k), plan = P.spielplan(k), jeId = new Map(plan.map(x => [x.id, x])), text = lies('bericht.md').toString('utf8'), fertig = JSON.parse(lies('ergebnis.json')), daten = {gruende: [], offen: [], teile: [], paare: [], kalibrierungen: []};
  for (const {teil, ereignisse} of zeilen('protokoll.jsonl.gz')) { const z = Z.spieleNach(ereignisse, {plan: plan.filter(x => x.teil === teil), k, planSumme: summe}); daten.gruende.push(...z.verstoesse); daten.teile.push({teil, zustand: z, ereignisse}); for (const y of z.kalibrierungen) daten.kalibrierungen.push({teil, ...y}); }
  /* M, T und M₂ jeder Kalibrierung aus ihren Einzelmessungen */
  const roh = new Map(zeilen('kalibrierungen.jsonl.gz').map(x => [x.id, x])); pruefeGleich([roh.size, daten.kalibrierungen.length, daten.teile.length].join(), '150,150,150', 'Kalibrierungen und Teile');
  for (const y of daten.kalibrierungen) daten.gruende.push(...V.pruefeKalibrierung(() => roh.get(y.id), y, k.stellungen, k));
  const kal = new Map(daten.kalibrierungen.map(y => [y.id, y])); for (const x of zeilen('partien.jsonl.gz')) daten.paare.push({plan: jeId.get(x.id), kal: x.kalId && kal.get(x.kalId), partien: x.partien, urteile: x.urteile});
  const e = B.werteAus(daten, E.PARAMS_DEFAULT, zaehle, k); pruefeGleich([e.stand, ...(e.gruende || []).slice(0, 5)].join(' | '), 'gueltig', 'Urteil');
  const {einheiten, ...rest} = e, st = {...B.aufwand(daten.teile), jobs: fertig.aufwand.jobs};
  pruefeGleich(B.bericht(e, `Lauf ${fertig.lauf}, Werkzeug bei \`${fertig.commit}\`, Engine und Harness bei \`${P.STAND}\`, Node ${fertig.node}.`, st), text, 'Bericht');
  pruefe(JSON.stringify({lauf: fertig.lauf, commit: fertig.commit, standEngine: P.STAND, sha: P.SHA, plan: summe, node: fertig.node, ...rest, aufwand: st}) === JSON.stringify(fertig), 'ergebnis.json weicht ab');
  const tabelle = lies('startwerte.csv').toString('utf8').trim().split('\n').slice(1), anders = einheiten.filter((x, i) => [x.seed, x.gruppe, x.standS, x.standW, x.w.punkte, x.w.siege, x.merk.abstand, ...x.zuege].join() !== tabelle[i]); pruefe(tabelle.length === einheiten.length && !anders.length, `Tabelle je Startwert: ${tabelle.length} Zeilen, ${anders.length} anders`);
  const doc = fs.readFileSync(path.join(__dirname, '../docs/punkte-bewertung-stufe2-vorabfestlegung.md'), 'utf8').split('\n## Nachtrag 02.01.2027: Ergebnis des Hauptlaufs\n')[1].split('\n## ')[0], stufe1 = JSON.parse(lies('ergebnis.json', 'punkte-bewertung')), fehler = d => fehlerImNachtrag(d, e, text, st, stufe1);
  pruefe(doc.includes(`Lauf-ID ${fertig.lauf}, `) && doc.includes(`\`${fertig.commit}\``) && doc.includes(`\`${P.STAND}\``) && doc.includes(`\`${summe.slice(0, 8)}…\``), 'Lauf-ID, Commits und Planprüfsumme'); pruefeGleich(fehler(doc).join('\n'), '', 'Nachtrag weicht ab, erwartet');
  /* Gegenproben: Dieselben Zahlen an der falschen Stelle müssen auffallen. */
  for (const [feld, muster, ersatz] of [
    ['| Zählvorschau spielt Schwarz', /(spielt Schwarz \| 1500 )(.+)(\n\| Zählvorschau spielt Weiß \| 1500 )(.+)/, '$1$4$3$2'], ['| Siegquote', /(Siegquote in Prozent \| )60,2 \[58,7; 61,6\]/, '$159,4 [57,2; 61,7]'], ['| Punkte je Partie', /hilft bei gleicher Suchzeit/, 'Richtung offen'], ['| Vergleich mit', /mindestens \+2 Punkte belegt/, 'praktische Relevanz offen'],
    ['**Stufe 3', /vorschlagen: ja/, 'vorschlagen: nein'], ['- **Simulationen', /2 324 mit Zählvorschau, 2 638/, '2 638 mit Zählvorschau, 2 324'], ['- **Erster Pass', /Zug 344, mit dem heutigen Bewerter bei Zug 324/, 'Zug 324, mit dem heutigen Bewerter bei Zug 344'], ['- **Je Startwert', /1 020 mit mehr (.+), 444 mit weniger/, '444 mit mehr $1, 1 020 mit weniger'],
    ['| Streuung', /15,9 Punkte \| 19,0/, '19,0 Punkte | 15,9'], ['Von den', /19,8 auf Kalibrierungen und 188,4/, '188,4 auf Kalibrierungen und 19,8']
  ]) { const falsch = doc.replace(muster, ersatz); pruefe(falsch !== doc && fehler(falsch).some(x => x.startsWith(feld)), `Nachtrag: Vertauschung übersehen bei ${feld}`); }
});
laufeTests('Punkte zählen in der Suche, Stufe 2: Partien, Gültigkeit, Auswertung, Vorprüfung, Lauf 1').then(ok => process.exit(ok ? 0 : 1));
