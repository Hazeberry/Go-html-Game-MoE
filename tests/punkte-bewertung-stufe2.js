// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punkte zählen in der Suche, Stufe 2 (docs/punkte-bewertung-stufe2-vorabfestlegung.md §8), Teil 1: Plan, Kalibrierung, Zählweise, Wiederanläufe, Sicherung, Belege, Sperre, Workflows.

   Kein Messlauf. Jobs, Runner und Actions sind nachgestellt: Eine Welt hat ein Protokoll im Speicher oder in einem lokalen Git-Repo, ein Start stirbt auf Wunsch an einer
   bestimmten Stelle. Gespielt wird hier nichts. Partien, Gültigkeit und Auswertung prüft tests/punkte-bewertung-stufe2-auswertung.js.

   Aufruf:  node tests/punkte-bewertung-stufe2.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const R = '../auswertung/punkte-bewertung-stufe2/', P = require(`${R}plan.js`), K = require(`${R}kalibrierung.js`), Z = require(`${R}zustand.js`), J = require(`${R}job.js`), G = require(`${R}protokoll.js`), Bl = require(`${R}beleg.js`), L = require(`${R}lauf.js`);
const M = require('../auswertung/bewertung-messlatte/material.js');

const WURZEL = path.join(__dirname, '..'), ordner = []; process.on('exit', () => { for (const d of ordner) fs.rmSync(d, {recursive: true, force: true}); });
const neuerOrdner = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'stufe2-test-')); ordner.push(d); return d; };
const wirft = (f, muster, was) => { let e = null; try { f(); } catch (x) { e = x; } pruefe(e && muster.test(e.message), `${was}: ${e ? e.message : 'kein Fehler'}`); };

/* ── Plan ───────────────────────────────────────────────────────────────── */
test('Spielplan: 150 Teile zu zehn Startwerten, Farbfolge nach Parität, 20 Kontrollpaare zuletzt', () => {
  const plan = P.spielplan(), haupt = plan.filter(p => p.art === 'haupt'), kontr = plan.filter(p => p.art === 'kontrolle');
  pruefeGleich([haupt.length, kontr.length, new Set(plan.map(p => p.id)).size].join(), '1500,20,1520', 'Paare');
  pruefeGleich([haupt[0].seed, haupt.at(-1).seed, kontr[0].seed, kontr.at(-1).seed].join(), '33000001,33001500,33100001,33100020', 'Startwerte');
  for (let t = 0; t < 150; t++) {
    const l = plan.filter(p => p.teil === t);
    pruefe(l.slice(0, 10).every((p, i) => p.seed === 33000001 + 10 * t + i && p.partien.join('') === (p.seed % 2 ? 'SW' : 'WS')), `Teil ${t}: Startwerte und Farbfolge`);
    pruefeGleich(l.slice(10).map(p => `${p.id} ${p.partien}`).join(), t < 20 ? `K${33100001 + t} ${t < 10 ? 'keine,keine' : 'beide,beide'}` : '', `Teil ${t}: Kontrolle`);
  }
  pruefeGleich(P.spec(P.KONFIG, 'haupt', 'S', 'S'), 'mctsFixedSims=120,mctsFixedSims@200=0,resignEnabled=0,punkteBewertungAb=200', 'Seite mit Zählvorschau');
  pruefeGleich(P.spec(P.KONFIG, 'haupt', 'S', 'W'), 'mctsFixedSims=120,mctsFixedSims@200=0,resignEnabled=0,punkteBewertungAb=0', 'heutige Seite');
  pruefeGleich(P.spec(P.KONFIG, 'kontrolle', 'beide', 'W'), 'mctsFixedSims=120,resignEnabled=0,punkteBewertungAb=200', 'Kontrolle ohne Umschalten');
});
test('Suchstellungen: 40 je Abschnitt, 20 je Farbe, je Startwert eine, Prüfsumme fest; Testwerte außerhalb der Messung', () => {
  const s = P.satz(), zelle = (a, f) => s.filter(x => x.abschnitt === a && x.farbe === f);
  pruefeGleich(s.length, 120, 'Stellungen');
  for (const [a, [von, bis]] of P.ABSCHNITTE.entries()) for (const f of 'SW') pruefe(zelle(a, f).length === 20 && zelle(a, f).every(x => x.zug >= von && x.zug <= bis && x.zuege.length === x.zug - 1 && (x.zug % 2 ? 'S' : 'W') === f), `Abschnitt ${a}, ${f}`);
  pruefeGleich(new Set(s.map(x => x.partie.split('-')[0])).size, 120, 'verschiedene Startwerte');
  pruefe(s.every((x, i) => x.seed === P.VOR.suchStart + i && !P.gemessen(x.seed)) && !P.gemessen(P.VOR.brettStart), 'Startwerte der Vorprüfung sind fremd');
  pruefe([33000001, 33001500, 33100001, 33100020, 1.5].every(P.gemessen) && ![33000000, 33001501, 33100000, 33100021].some(P.gemessen), 'Grenzen der gesperrten Startwerte');
  wirft(() => P.geprueft('x', 'a', 'b', 1), /Prüfsumme/, 'fremder Satz');
});

/* ── Kalibrierung: Rechnung ─────────────────────────────────────────────── */
test('M, T und M₂: Median aus den Werten 60 und 61, Rundung, 10 % und 20 % einschließlich', () => {
  pruefeGleich(K.median([...Array(60).fill(10), ...Array(60).fill(13)].reverse()), 11.5, 'Mittel der mittleren Werte');
  pruefeGleich([2559, 2558.5, 1, 5000].map(m => K.budget(m)).join(), [2559, 2558.5, 1, 5000].map(m => Math.round(2232 * 2559 / m)).join(), 'Budget');
  const klein = {...P.KONFIG, startbudget: 5, ziel: 1}; pruefeGleich([2, 2.5, 3].map(m => K.budget(m, klein)).join(), '3,2,2', 'genau auf halb wird aufgerundet: 2,5 → 3');
  const rund = {...P.KONFIG, ziel: 1000}, s = m => K.stufe(m, rund);
  pruefeGleich([1100, 1100.5, 900, 899.5, 1200, 1200.5, 800, 799.5, 1000].map(s).join(), 'ziel,verfehlt,ziel,verfehlt,verfehlt,ueber,verfehlt,ueber,ziel', 'Grenzen');
  pruefeGleich([2303.5, 2303, 2814.5, 2815, 2047.5, 2047, 3070.5, 3071].map(m => K.stufe(m)).join(), 'ziel,verfehlt,ziel,verfehlt,verfehlt,ueber,verfehlt,ueber', 'am Zielwert 2 559');
});
test('Entscheidungstabelle: Versuch 1 bis 5 in allen drei Stufen', () => {
  const soll = {1: 'freigegeben,abgelehnt,abgelehnt', 2: 'freigegeben,abgelehnt,abgelehnt', 3: 'freigegeben,freigegeben,abgelehnt', 4: 'freigegeben,freigegeben,abgelehnt', 5: 'freigegeben,freigegeben,kein-urteil'};
  for (const [n, t] of Object.entries(soll)) pruefeGleich(['ziel', 'verfehlt', 'ueber'].map(s => K.entscheide(+n, s)).join(), t, `Versuch ${n}`);
  for (const n of [0, 6, 1.5]) wirft(() => K.entscheide(n, 'ziel'), /gibt es nicht/, `Versuch ${n}`);
});
test('Künstliche Uhr: T − 1, T, T + 90, T + 91 und der Stopp am Simulationslimit', () => {
  const s = (ms, sims = 50, grund = 'zeit', punkte = 0) => [sims, punkte, 1000, 1000 + ms, grund], f = (x, zaehlt = false) => K.pruefeSuche(x, 500, zaehlt).length, Zeit = require(`${R}zeit.js`);
  pruefeGleich([499, 500, 590, 591].map(ms => f(s(ms))).join(), '1,0,0,0', 'nur der Abbruch vor T ist ein Verstoß');
  pruefeGleich([500, 590, 591].map(ms => Zeit.imFenster({ms, T: 500, grund: 'zeit'})).join(), 'true,true,false', 'Fenster');
  pruefeGleich([f(s(300, 20000, 'limit')), f(s(300, 19999, 'limit')), f(s(600, 20000, 'zeit')), Zeit.imFenster({ms: 550, T: 500, grund: 'limit'})].join(), '0,1,1,false', 'Limit erlaubt den früheren Stopp, liegt aber nie im Fenster');
  pruefeGleich([f(s(500, 50, 'zeit', 50), true), f(s(500, 50, 'zeit', 49), true), f(s(500, 50, 'zeit', 50)), f(s(500, 0)), f(s(500, null)), f([50, 0, null, 1500, 'zeit']), f([50, 0, 1500, 1000, 'zeit']), f(s(500, 50, 'fest'))].map(x => x > 0).join(), 'false,true,true,true,true,true,true,true', 'Zähler, Nullsuche, fehlende Marken');
});
/* Einzelmessungen mit vorgegebenem Median */
const rohKal = (m, m2, n, k = P.KONFIG) => { const d = (sims, t) => Array.from({length: n}, (_, i) => [sims, 0, 1000 * i + 1, 1000 * i + 1 + t, 'zeit']); return {d1: d(m, k.startbudget), d2: d(m2, K.budget(m, k))}; };
test('Ablauf der Kalibrierung: Aufwärmen, zwei Durchgänge, technische Fehler ohne Wiederholung', async () => {
  const k = {...P.KONFIG, startbudget: 100, ziel: 30}, rufe = [], suche = async (i, t) => { rufe.push(`${i}@${t}`); return [t === 100 ? 20 : 29, 0, 1, 1 + t, 'zeit']; }, r = await K.messe(suche, 3, k, 2);
  pruefeGleich(rufe.join(' '), '0@100 1@100 0@100 1@100 2@100 0@150 1@150 2@150', 'Reihenfolge und Budget');
  pruefeGleich([r.M, r.T, r.M2, r.stufe].join(), '20,150,29,ziel', 'Ergebnis');
  for (const [name, f] of Object.entries({'null Simulationen': async () => [0, 0, 1, 101, 'zeit'], 'fehlende Messung': async i => i ? [20, 0, 1, 101, 'zeit'] : [null, 0, null, null, null]})) { let e = null; try { await K.messe(f, 3, k, 0); } catch (x) { e = x; } pruefe(e instanceof K.Technisch, `${name}: ${e && e.message}`); }
  wirft(() => K.rechne({d1: rohKal(20, 30, 3, k).d1, d2: []}, 3, k), /0 statt 3/, 'unvollständiger Durchgang');
});

/* ── Nachgestellte Jobs ─────────────────────────────────────────────────── */
/* Git-Ersatz im Speicher. vor und nach sehen jeden Schreibvorgang und können den Runner sterben lassen. */
class Speicher {
  constructor() { this.da = {}; this.vor = this.nach = () => {}; }
  async lade(o) { return Object.keys(this.da[o] || {}); }
  lies(o, n) { return this.da[o][n]; }
  async sichere(o, dateien) {
    const art = Object.keys(dateien).map(n => /^\d{4}-(.*)\.json$/.exec(n)).find(Boolean)[1]; this.vor(art);
    for (const n of Object.keys(dateien)) if ((this.da[o] || {})[n]) throw new Error(`${n} gibt es schon`);
    Object.assign(this.da[o] = this.da[o] || {}, dateien); this.nach(art);
  }
}
const tot = () => { throw Object.assign(new Error('Runner weg'), {runnerverlust: true}); };
const INFRA = ['The hosted runner lost communication with the server.'];
/* KL: ein Teil mit zwei Hauptpaaren und einem Kontrollpaar. Ziel 1 000, damit Abweichungen lesbar sind. */
const KL = {...P.KONFIG, n: 2, teile: 1, kontrolle: 1, ziel: 1000, stellungen: 2};
class Welt {
  constructor({k = KL, teil = 0, job = null, speicher = new Speicher(), plan = job ? null : P.spielplan(k).filter(p => p.teil === teil)} = {}) { Object.assign(this, {k, job, plan, speicher, ordnung: job === 'zaehlung' ? job : job ? `job-${job}` : `teil-${teil}`, versuch: 0, jobs: [], rufe: [], text: [], summe: 'plan'}); }
  protokoll() { return new G.Protokoll(this.speicher, this.ordnung, () => new Date(Date.UTC(2027, 0, 2) + 60000 * this.versuch).toISOString()); }
  async zustand() { const p = this.protokoll(); await p.lade(); this.ereignisse = p.ereignisse; return Z.spieleNach(p.ereignisse, {plan: this.plan, k: this.k, job: this.job, planSumme: this.summe}); }
  ende(meldungen, conclusion = 'failure', steps = []) { this.jobs.push({versuch: this.versuch, meldungen, job: {id: this.versuch, conclusion, steps, completed_at: new Date(Date.UTC(2027, 0, 2, 1) + 60000 * this.versuch).toISOString(), html_url: 'https://x'}}); }
  fehlstart(meldungen = ['The job was not acquired by Runner of type hosted even after multiple attempts']) { this.versuch++; this.ende(meldungen); return this; }
  /* m2: Median der Bestätigung. stirbt: [Art, 'vor' | 'nach', die wievielte dieser Art]. fehler: Arbeit, die wirft. Rückgabe Exit-Code oder 'tot' */
  async starte({m2 = 1000, stirbt = null, meldungen = INFRA, fehler = null, conclusion = 'failure'} = {}) {
    this.versuch++; let n = 0; const s = this.speicher, punkt = wann => art => { if (stirbt && stirbt[0] === art && stirbt[1] === wann && ++n === (stirbt[2] || 1)) tot(); };
    s.vor = punkt('vor'); s.nach = punkt('nach');
    const arbeit = (name, wert) => async (...a) => { this.rufe.push(`${this.versuch}:${name}${a[0] && a[0].id ? ` ${a[0].id}` : ''}`); if (fehler === name) throw new Error('kaputt'); return typeof wert === 'function' ? wert(...a) : wert; };
    try {
      const code = await J.arbeite({protokoll: this.protokoll(), versuch: this.versuch, name: this.ordnung, ordnung: this.ordnung, plan: this.plan, job: this.job, k: this.k, planSumme: this.summe, rechner: {lauf: '1', jobId: this.versuch, runner: 'r', cpu: 'c', node: 'v22'},
        starts: async () => this.jobs, pruefe: async (job, fs_) => Bl.pruefe(job, this.jobs.find(j => j.job === job).meldungen, fs_), sag: t => this.text.push(t),
        tu: {kalibriere: arbeit('kal', () => { const roh = rohKal(1000, m2, this.k.stellungen, this.k); return {roh, ...K.rechne(roh, this.k.stellungen, this.k)}; }), vergleiche: arbeit('vergleich', []), zaehlfunktion: arbeit('zaehlfunktion', {}), paar: arbeit('paar', p => [{geheim: 'Sieger', seed: p.seed}]), zaehle: arbeit('gnu', [{stand: 12.5}])}});
      if (code) this.ende([], conclusion);
      return code;
    } catch (e) { if (!e.runnerverlust) throw e; this.ende(meldungen, conclusion); return 'tot'; } finally { s.vor = s.nach = () => {}; }
  }
}
const spur = z => z.kalibrierungen.map(y => `${y.nummer}${{abgelehnt: '-', freigegeben: '+', abgebrochen: 'x', offen: '?'}[y.status]}`).join(' ');

test('Ein Teil ohne Zwischenfall: registrieren, arbeiten, sichern, zählen; Konsole ohne Ergebnis; ein zweiter Start tut nichts', async () => {
  const w = new Welt(); pruefeGleich(await w.starte(), 0, 'Ende');
  pruefeGleich(w.rufe.join(', '), '1:kal, 1:paar H33000001, 1:gnu, 1:paar H33000002, 1:gnu, 1:paar K33100001', 'Reihenfolge');
  const z = await w.zustand(); pruefeGleich([z.verstoesse.length, Z.naechstes(z, 9).tun].join(), '0,fertig', 'Zustand');
  pruefeGleich(w.ereignisse.map(e => e.art).join(' '), 'kal-registriert kal-gesichert paar-registriert paar-gesichert paar-gezaehlt paar-registriert paar-gesichert paar-gezaehlt paar-registriert paar-gesichert', 'Protokoll');
  pruefe(!/Sieger|12[.,]5|geheim/.test(w.text.join('\n') + w.ereignisse.map(e => JSON.stringify(e)).join('')), 'kein Ergebnis auf der Konsole oder in den Ereignissen');
  const vorher = JSON.stringify(w.speicher.da); pruefeGleich([await w.starte(), w.rufe.length, JSON.stringify(w.speicher.da) === vorher].join(), '0,6,true', 'zweiter Start');
});
test('Ablehnung erhöht die Nummer, Versuch 3 gibt bis 20 % frei, Versuch 5 über 20 % ist KEIN URTEIL', async () => {
  const w = new Welt(); pruefeGleich([await w.starte({m2: 1101}), await w.starte({m2: 1200}), await w.starte({m2: 1200})].join(), '1,1,0', 'Enden');
  pruefeGleich(spur(await w.zustand()), '1- 2- 3+', 'Nummern'); pruefe(!w.rufe.some(r => /^[12]:paar/.test(r)), 'abgelehnte Jobs spielen nicht');
  const v = new Welt(); const enden = []; for (let i = 0; i < 5; i++) enden.push(await v.starte({m2: 1201}));
  pruefeGleich(enden.join(), '1,1,1,1,3', 'fünf Versuche'); pruefeGleich((await v.zustand()).verstoesse.length, 1, 'genau ein Verstoß'); pruefeGleich(await v.starte(), 3, 'kein sechster'); pruefeGleich(v.rufe.length, 5, 'keine weitere Arbeit');
});
test('Beispiel aus §2: Abbruch, 14 %, 8 % mit Partien und Runnerverlust, 12 %, 12 %', async () => {
  const w = new Welt({k: {...KL, n: 6}});
  pruefeGleich([await w.starte({stirbt: ['kal-gesichert', 'vor']}), await w.starte({m2: 1140}), await w.starte({m2: 1080, stirbt: ['paar-gezaehlt', 'nach', 5]}), await w.starte({m2: 1120}), await w.starte({m2: 1120})].join(), 'tot,1,tot,1,0', 'Enden');
  const z = await w.zustand(); pruefeGleich(spur(z), '1x 1- 2+ 2- 3+', 'Nummern und Status'); pruefeGleich(z.verstoesse.join(), '', 'Verstöße');
  pruefeGleich(w.rufe.filter(r => /paar/.test(r)).length, 7, 'kein Paar doppelt'); pruefeGleich(new Set(z.kalibrierungen.map(y => y.id)).size, 5, 'eigene IDs');
});
test('Zählweise: Runnerverlust nach gesicherter Ablehnung, nach Freigabe, nach fertigen Paaren', async () => {
  const a = new Welt(); await a.starte({m2: 1150, stirbt: ['kal-gesichert', 'nach']}); pruefeGleich(await a.starte(), 0, 'nach Ablehnung');
  let z = await a.zustand(); pruefeGleich([spur(z), z.abbruecheGesamt].join(), '1- 2+,0', 'die Ablehnung bleibt, der Ausfall zählt nicht');
  const b = new Welt(); await b.starte({stirbt: ['kal-gesichert', 'nach']}); await b.starte({stirbt: ['kal-registriert', 'nach']}); pruefeGleich(await b.starte(), 0, 'zwei Abbrüche, vor und nach der Freigabe');
  z = await b.zustand(); pruefeGleich([spur(z), z.abbrueche[1]].join(), '1+ 1x 1+,2', 'Nummer bleibt');
  const c = new Welt(); for (const wo of ['registriert', 'gesichert', 'registriert']) await c.starte({stirbt: [`kal-${wo}`, 'nach']}); pruefeGleich(await c.starte(), 3, 'der dritte Abbruch ist KEIN URTEIL'); pruefe(/3\. Abbruch unter Nummer 1/.test((await c.zustand()).verstoesse.join()), 'Grund');
  const d = new Welt({k: {...KL, n: 4}}); for (let i = 1; i <= 3; i++) await d.starte({stirbt: ['paar-gezaehlt', 'nach']}); pruefeGleich(await d.starte(), 0, 'nach fertigen Paaren zählt der Ausfall nicht gegen die Nummer'); pruefeGleich(spur(await d.zustand()), '1+ 1+ 1+ 1+', 'vier Kalibrierungen unter Nummer 1');
});
test('Technischer Fehler, Zeitüberschreitung, manueller Abbruch: kein neuer Versuch', async () => {
  for (const fehler of ['kal', 'paar', 'gnu']) { const w = new Welt(); pruefeGleich([await w.starte({fehler}), await w.starte()].join(), '3,3', fehler); pruefe(w.rufe.every(r => r.startsWith('1:')), `${fehler}: danach keine Arbeit`); }
  for (const t of ['The operation was canceled.', 'Process completed with exit code 1.']) {
    const w = new Welt(); await w.starte({stirbt: ['paar-registriert', 'nach'], meldungen: [t]}); pruefeGleich(await w.starte(), 1, t); const z = await w.zustand();
    pruefe(w.ereignisse.at(-1).art === 'angehalten' && z.offen && w.rufe.every(r => r.startsWith('1:')), `${t}: hält an, kein erneutes Spiel`);
  }
});
/* Jedes Ende, das §2 und §6 ausschließen: [Meldungen, Abschluss in Actions] */
const AUS = {'Zeitüberschreitung, Text': [['The job running on runner X has exceeded the maximum execution time of 350 minutes.']], 'Zeitüberschreitung, Text neben Infrastruktur': [['The job has exceeded the maximum execution time of 6h0m0s', ...INFRA]], 'Zeitüberschreitung, nur Abschluss': [[], 'timed_out'], 'Zeitüberschreitung, Abschluss neben Infrastruktur': [INFRA, 'timed_out'],
  'Abbruch von Hand, Text': [['The run was canceled by @x.']], 'Abbruch von Hand, Text neben Infrastruktur': [['The run was canceled by @x.', ...INFRA]], 'Abbruch von Hand, nur Abschluss': [['The operation was canceled.'], 'cancelled']};
const technik = async (w, o) => { const text = [], p = w.protokoll(); let code; try { code = await L.technik({phase: w.plan ? 'hauptlauf' : 'vorpruefung', nr: w.job || 0, lauf: '1', ...o}, {protokoll: p, k: w.k, person: 'Hazeberry', sag: t => text.push(t), api: {api: async () => ({status: w.laeuft ? 'in_progress' : 'completed', run_attempt: w.versuch}), starts: async () => w.jobs, meldungen: async j => w.jobs.find(x => x.job === j).meldungen}}); } catch (e) { code = e.message; } return {code, text: text.join('\n')}; };
const mitSumme = o => { const w = new Welt(o); w.summe = P.planSumme(w.k); return w; }, HANDBELEG = {aktion: 'beleg', versuch: '1', grund: 'Ausfall', quelle: 'https://www.githubstatus.com/x'};
/* R635-01: Arbeit, die begonnen hat und so endet, ist endgültig verloren, in Hauptlauf und Vorprüfung */
test('Zeitüberschreitung und Abbruch begonnener Arbeit: KEIN URTEIL, auch ein Beleg von Hand hilft nicht', async () => {
  for (const [wo, o, art] of [['Kalibrierung', {}, 'kal-registriert'], ['Paar', {}, 'paar-registriert'], ['zwischen zwei Paaren', {}, 'paar-gezaehlt'], ['Kalibrierung der Vorprüfung', {job: 5}, 'kal-registriert'], ['Vergleich', {job: 1}, 'vergleich-registriert'], ['Zählfunktion', {job: 'zaehlung'}, 'zaehlung-registriert']]) for (const [name, [meldungen, conclusion]] of Object.entries(AUS)) {
    const w = mitSumme(o), t = `${wo}, ${name}`; await w.starte({stirbt: [art, 'nach'], meldungen, conclusion});
    const vorher = JSON.stringify(w.speicher.da), b = await technik(w, HANDBELEG), f = await technik(w, {aktion: 'freigabe'}), s = await technik(w, {aktion: 'status'});
    pruefe(/lässt keinen Wiederanlauf zu/.test(b.code) && /lässt keinen Wiederanlauf zu/.test(f.code) && /KEIN URTEIL/.test(s.text) && JSON.stringify(w.speicher.da) === vorher, `${t}: Technik lehnt ab und schreibt nichts: ${b.code} | ${f.code}`);
    pruefeGleich([await w.starte(), await w.starte()].join(), '3,3', t); pruefe(w.rufe.every(r => r.startsWith('1:')) && (await w.zustand()).verstoesse.length === 1, `${t}: keine Arbeit, im Protokoll festgehalten`);
  }
  /* ein schon eingetragener Beleg hebt nicht auf, was Actions ausschließt */
  const w = mitSumme(); await w.starte({stirbt: ['paar-registriert', 'nach'], meldungen: ['etwas Neues']}); pruefeGleich((await technik(w, HANDBELEG)).code, 0, 'Beleg für ein ungeklärtes Ende'); w.jobs[0].meldungen = ['The run was canceled by @x.']; pruefeGleich(await w.starte(), 3, 'Actions geht vor');
  /* widersprüchlich: Abbruch und Infrastruktur zugleich */
  const u = mitSumme(); await u.starte({stirbt: ['paar-registriert', 'nach'], conclusion: 'cancelled'}); pruefeGleich(await u.starte(), 1, 'ungeklärt, hält an'); pruefeGleich([(await technik(u, HANDBELEG)).code, await u.starte()].join(), '0,0', 'mit Beleg weiter');
  /* nach gesicherter Ablehnung oder vollständiger Arbeit ist nichts mehr zu verlieren */
  const a = new Welt(); await a.starte({m2: 1150, stirbt: ['kal-gesichert', 'nach'], conclusion: 'cancelled', meldungen: []}); pruefeGleich(await a.starte(), 0, 'nach gesicherter Ablehnung'); const c = new Welt({job: 5}); await c.starte({stirbt: ['kal-gesichert', 'nach'], conclusion: 'timed_out'}); pruefeGleich([await c.starte(), c.rufe.join()].join(), '0,1:kal', 'alles gesichert');
});
test('Zeitüberschreitung oder Abbruch vor jeder Registrierung: kein Verstoß, der Job hält bis zur Freigabe an', async () => {
  for (const o of [{}, {job: 5}, {job: 'zaehlung'}]) for (const [name, [meldungen, conclusion]] of Object.entries(AUS)) {
    const w = mitSumme(o); w.versuch++; w.ende(meldungen, conclusion); pruefeGleich([await w.starte(), await w.starte(), w.rufe.length].join(), '1,1,0', `${name}: hält an`); let z = await w.zustand(); pruefeGleich([z.verstoesse.length, z.fehlstarts, Z.naechstes(z, 9).tun].join(), '0,0,angehalten', name);
    pruefe(typeof (await technik(w, HANDBELEG)).code === 'string', `${name}: kein Beleg von Hand`); pruefeGleich([(await technik(w, {aktion: 'freigabe'})).code, await w.starte()].join(), '0,0', `${name}: nach der Freigabe`); z = await w.zustand(); pruefeGleich([z.verstoesse.join(), z.startAbgebrochenGesamt].join(), ',1', name);
  }
  const d = mitSumme(); d.versuch++; d.ende([], 'cancelled'); pruefeGleich([(await technik(d, {aktion: 'freigabe'})).code, await d.starte()].join(), '0,0', 'Freigabe ohne Zwischenstart');
});
/* R635-02 */
test('Weitere Fehlstarts nach dem dritten: der Job bleibt angehalten, kein Verstoß, erst die Freigabe lässt wieder messen', async () => {
  for (const o of [{}, {job: 5}, {job: 'zaehlung'}]) {
    const w = mitSumme(o), t = w.ordnung; for (let i = 0; i < 4; i++) w.fehlstart(); pruefeGleich([await w.starte(), w.rufe.length].join(), '1,0', `${t}: hält an statt KEIN URTEIL`); w.fehlstart(); pruefeGleich([await w.starte(), w.rufe.length].join(), '1,0', `${t}: auch nach dem fünften`);
    let z = await w.zustand(); pruefeGleich([z.verstoesse.length, z.fehlstarts, z.fehlstartsImHalt, z.fehlstartsGesamt, Z.naechstes(z, 9).tun].join(), '0,3,2,5,angehalten', `${t}: getrennt gezählt`);
    w.fehlstart(); pruefeGleich((await technik(w, {aktion: 'freigabe'})).code, 0, `${t}: Freigabe trägt den letzten nach`); w.fehlstart().fehlstart(); pruefeGleich(await w.starte(), 0, `${t}: danach zählen Fehlstarts wieder ab eins`);
    z = await w.zustand(); pruefeGleich([z.verstoesse.join(), z.fehlstartsImHalt, z.fehlstartsGesamt].join(), ',3,8', `${t}: Stand`);
  }
  const g = mitSumme(); for (let i = 0; i < 5; i++) g.fehlstart(); pruefeGleich([(await technik(g, {aktion: 'freigabe'})).code, await g.starte()].join(), '0,0', 'Freigabe ohne Zwischenstart trägt alle fünf nach');
});
/* R635-03 */
test('Zählfunktion: dieselben Regeln wie die Kalibrierjobs, eine gesicherte Messung wird nie ersetzt', async () => {
  const a = new Welt({job: 'zaehlung'}); pruefeGleich([await a.starte({stirbt: ['zaehlung-registriert', 'nach']}), await a.starte({stirbt: ['zaehlung-gesichert', 'vor']}), await a.starte(), await a.starte()].join(), 'tot,tot,0,0', 'zwei Neustarts'); let z = await a.zustand(); pruefeGleich([z.abbruecheGesamt, z.verstoesse.join(), a.rufe.join()].join('|'), '2||2:zaehlfunktion,3:zaehlfunktion', 'Stand');
  const b = new Welt({job: 'zaehlung'}); for (let i = 0; i < 3; i++) await b.starte({stirbt: ['zaehlung-registriert', 'nach']}); pruefeGleich(await b.starte(), 3, 'dritter Abbruch');
  const c = new Welt({job: 'zaehlung'}); pruefeGleich([await c.starte({stirbt: ['zaehlung-gesichert', 'nach'], conclusion: 'cancelled'}), await c.starte(), c.rufe.join()].join(), 'tot,0,1:zaehlfunktion', 'gesichert bleibt');
  const d = new Welt({job: 'zaehlung'}); pruefeGleich([await d.starte({fehler: 'zaehlfunktion'}), await d.starte(), d.rufe.length].join(), '3,3,1', 'technischer Fehler'); const e = new Welt({job: 'zaehlung'}); await e.starte({stirbt: ['zaehlung-registriert', 'nach'], meldungen: []}); pruefeGleich([await e.starte(), e.rufe.length].join(), '1,0', 'ungeklärt hält an');
  await a.zustand(); const lauf = (e, job) => Z.spieleNach(e.map((x, i) => ({...x, nr: i + 1})), {job, planSumme: 'plan'}).verstoesse.join('\n'), gut = a.ereignisse; pruefeGleich(lauf(gut, 'zaehlung'), '', 'unverändert'); pruefe(/nur im eigenen Job/.test(lauf(gut, 5)) && /schon gemessen/.test(lauf([...gut, gut.at(-2), gut.at(-1)], 'zaehlung')) && /war nicht offen/.test(lauf([...gut, gut.at(-1)], 'zaehlung')), 'fremder Job, zweite Messung, doppelter Abschluss');
  const k = new Welt({job: 5}); await k.starte(); await k.zustand(); pruefe(/im Job der Zählfunktion/.test(lauf(k.ereignisse, 'zaehlung')), 'Kalibrierung im falschen Job'); pruefeGleich([L.NAMEN.vorpruefung('zaehlung'), L.ORDNER.vorpruefung('zaehlung'), L.ORDNER.vorpruefung(3)].join(), 'Zählfunktion,zaehlung,job-03', 'Namen');
});
test('Paare: Runnerverlust vor, zwischen und nach der Sicherung, drei Unterbrechungen, nur der Paarversuch steigt', async () => {
  const a = new Welt(); await a.starte({stirbt: ['paar-gesichert', 'vor']}); pruefeGleich(await a.starte(), 0, 'angebrochenes Paar neu');
  let z = await a.zustand(), v = z.paare.get('H33000001').versuche; pruefeGleich([v.map(x => `${x.id} ${x.status}`).join(', '), spur(z), z.verstoesse.length].join(' | '), 'H33000001-1 verworfen, H33000001-2 vollständig | 1+ 1+ | 0', 'Versuche'); pruefe(v[0].kalId !== v[1].kalId, 'neue Kalibrierung');
  pruefeGleich(a.ereignisse.find(e => e.id === 'H33000001-2').vorgaenger, 'H33000001-1', 'Verweis auf den Vorgänger');
  const b = new Welt(); await b.starte({stirbt: ['paar-gesichert', 'nach']}); const fertig = JSON.stringify(b.speicher.da['teil-0']['H33000001-1.json.gz']); pruefeGleich(await b.starte(), 0, 'nach der Sicherung');
  pruefeGleich(b.rufe.filter(r => /^2/.test(r)).slice(0, 3).join(), '2:gnu,2:kal,2:paar H33000002', 'nur die Zählung wird nachgeholt'); pruefe(JSON.stringify(b.speicher.da['teil-0']['H33000001-1.json.gz']) === fertig, 'fertiges Paar unverändert');
  const c = new Welt(); for (let i = 0; i < 3; i++) await c.starte({stirbt: ['paar-registriert', 'nach']}); pruefeGleich(await c.starte(), 3, 'dritte Unterbrechung'); z = await c.zustand(); pruefe(/dritter Paarversuch/.test(z.verstoesse.join()) && z.nummer === 1 && !z.abbrueche[1], 'Grund, Kalibrierungsnummer unberührt');
  const d = new Welt(); await d.starte({stirbt: ['paar-registriert', 'nach', 3]}); pruefeGleich(await d.starte(), 0, 'nur das Kontrollpaar offen'); pruefe(d.rufe.filter(r => /^2/.test(r)).join() === '2:paar K33100001', `keine Kalibrierung: ${d.rufe}`);
});
test('Fehlstarts: zwei erlauben den nächsten Start, der dritte hält nur diesen Job an; Registrierung und Freigabe setzen zurück', async () => {
  const a = new Welt(); a.fehlstart().fehlstart(); pruefeGleich(await a.starte({stirbt: ['paar-gezaehlt', 'nach']}), 'tot', 'dritter Start läuft'); a.fehlstart().fehlstart(); pruefeGleich(await a.starte(), 0, 'nach der Registrierung wieder zwei');
  let z = await a.zustand(); pruefeGleich([z.fehlstartsGesamt, z.fehlstarts, spur(z), z.verstoesse.length].join(), '4,0,1+ 1+,0', 'Nummer gleich, kein Abbruch gezählt');
  const s = new Speicher(), k2 = {...KL, n: 4, teile: 2}, b = new Welt({k: k2, speicher: s}), c = new Welt({k: k2, teil: 1, speicher: s}); b.fehlstart().fehlstart().fehlstart();
  pruefeGleich([await b.starte(), await b.starte(), b.rufe.length, await c.starte()].join(), '1,1,0,0', 'hält an, der andere Teil läuft'); z = await b.zustand(); pruefeGleich([z.fehlstarts, z.verstoesse.length, Z.naechstes(z, 9).tun].join(), '3,0,angehalten', 'noch kein KEIN URTEIL');
  const p = b.protokoll(); await p.lade(); await p.schreibe('freigabe', {person: 'H'}); b.fehlstart(); pruefeGleich(await b.starte(), 0, 'nach der Freigabe zählt ein Fehlstart wieder als erster'); z = await b.zustand(); pruefeGleich([z.fehlstartsGesamt, spur(z), z.verstoesse.length].join(), '4,1+,0', 'Stand');
});
test('Vorprüfung: zwei Neustarts erlaubt, der dritte ungültig; Fehlstarts getrennt; der Vergleich beginnt neu; fertige Arbeit bleibt', async () => {
  const a = new Welt({job: 1}); pruefeGleich([await a.starte({m2: 1150, stirbt: ['vergleich-registriert', 'nach']}), await a.starte({stirbt: ['kal-registriert', 'nach']}), await a.starte()].join(), 'tot,tot,0', 'zwei Neustarts');
  let z = await a.zustand(); pruefeGleich(z.kalibrierungen.map(y => `${y.nummer} ${y.status}`).join(), '1 verfehlt,1 abgebrochen,1 bestätigt', 'beide abgeschlossenen zählen, immer Versuch 1'); pruefeGleich(a.rufe.join(), '1:kal,1:vergleich,3:kal,3:vergleich'.replace('1:kal,1:vergleich', '1:kal'), 'Arbeit'); 
  const b = new Welt({job: 5}); for (let i = 0; i < 3; i++) await b.starte({stirbt: ['kal-registriert', 'nach']}); pruefeGleich(await b.starte(), 3, 'dritter Abbruch'); pruefe(/3\. Infrastrukturabbruch/.test((await b.zustand()).verstoesse.join()), 'Grund');
  const c = new Welt({job: 5}); pruefeGleich([await c.starte({stirbt: ['kal-gesichert', 'nach']}), await c.starte(), c.rufe.join()].join(), 'tot,0,1:kal', 'vollständig gesichert, kein Neustart');
  const d = new Welt({job: 5}); await d.starte({stirbt: ['kal-registriert', 'nach']}); d.fehlstart().fehlstart().fehlstart(); pruefeGleich([await d.starte(), (await d.zustand()).abbruecheGesamt, (await d.zustand()).fehlstarts].join(), '1,1,3', 'Fehlstarts zählen nicht als Neustart, der Job hält an');
  const e = new Welt({job: 2}); pruefeGleich([await e.starte({m2: 1300}), e.rufe.join()].join(), '0,1:kal', 'über der Obergrenze kein Vergleich, keine Wiederholung'); const f = new Welt({job: 4}); await f.starte(); pruefeGleich(f.rufe.join(), '1:kal', 'ab Job 4 kein Vergleich');
});

/* ── Verstöße im Protokoll ──────────────────────────────────────────────── */
test('Ein verändertes Protokoll fällt auf: jede Regel der Zählweise mit eingebautem Fehler', async () => {
  const w = new Welt(); await w.starte({m2: 1150}); await w.starte({stirbt: ['paar-registriert', 'nach']}); pruefeGleich(await w.starte(), 0, 'Ausgangslage'); await w.zustand(); const gut = w.ereignisse, lauf = e => Z.spieleNach(e.map((x, i) => ({...x, nr: i + 1})), {plan: w.plan, k: w.k, planSumme: w.summe}).verstoesse.join('\n');
  pruefeGleich(lauf(gut), '', 'unverändert');
  const mit = f => { const e = JSON.parse(JSON.stringify(gut)); return f(e) || e; }, von = (e, art, n = 1) => e.filter(x => x.art === art)[n - 1], ohne = (e, x) => e.filter(y => y !== x), fs1 = v => ({art: 'fehlstart', versuch: 9, fuer: v, beleg: {lage: 'belegt', grund: 'x', zeit: 'z'}}), sa = v => ({...fs1(v), art: 'start-abgebrochen', beleg: {lage: 'ausgeschlossen', grund: 'x', zeit: 'z'}});
  for (const [name, muster, f] of [
    ['übersprungene Nummer', /Nummer 3 statt 2/, e => { von(e, 'kal-registriert', 2).nummer = 3; }],
    ['nach einem Abbruch erhöhte Nummer', /Nummer 3 statt 2/, e => { von(e, 'kal-registriert', 3).nummer = 3; }],
    ['Versuch 6', /erlaubt sind 5/, e => { von(e, 'kal-registriert', 3).nummer = 6; }],
    ['Abbruch ohne Beleg', /ohne Beleg/, e => { von(e, 'abbruch').beleg = null; }],
    ['Beleg ohne Zeitpunkt', /ohne Beleg/, e => { delete von(e, 'abbruch').beleg.zeit; }],
    ['fehlender Abbruch', /noch offen/, e => ohne(e, von(e, 'abbruch'))],
    ['ersetzte Ablehnung', /Entscheidung freigegeben statt abgelehnt/, e => { von(e, 'kal-gesichert').entscheidung = 'freigegeben'; }],
    ['zweite Messung derselben Kalibrierung', /war nicht offen/, e => { const i = e.indexOf(von(e, 'kal-gesichert')); return [...e.slice(0, i + 1), {...e[i], M2: 1000, entscheidung: 'freigegeben'}, ...e.slice(i + 1)]; }],
    ['T folgt nicht aus M', /T 2000 folgt nicht/, e => { von(e, 'kal-gesichert', 2).T = 2000; }],
    ['Hauptpaar ohne Kalibrierung', /ohne freigegebene Kalibrierung/, e => { von(e, 'paar-registriert', 2).kalId = null; }],
    ['Hauptpaar mit fremdem T', /ohne freigegebene Kalibrierung/, e => { von(e, 'paar-registriert', 2).T += 1; }],
    ['Kontrollpaar mit Budget', /Kontrollpaar mit Budget/, e => { von(e, 'paar-registriert', 4).T = 1; }],
    ['Doppelabschluss', /zweimal abgeschlossen/, e => [...e, {...von(e, 'paar-gesichert')}]],
    ['doppelt gezählt', /schon gezählt/, e => [...e, {...von(e, 'paar-gezaehlt')}]],
    ['falsche Reihenfolge der Paare', /nicht an der Reihe/, e => { von(e, 'paar-registriert').paarId = 'H33000002'; }],
    ['Paarversuch übersprungen', /Paarversuch 3, erwartet 2/, e => { von(e, 'paar-registriert', 2).paarversuch = 3; }],
    ['Vorgänger fehlt', /Vorgänger/, e => { von(e, 'paar-registriert', 2).vorgaenger = null; }],
    ['fremdes Paar', /gehört nicht/, e => { von(e, 'paar-registriert', 4).paarId = 'H1'; }],
    ['andere Planprüfsumme', /Planprüfsumme/, e => { von(e, 'kal-registriert').plan = 'x'; }],
    ['Runner fehlt', /runner fehlt/, e => { delete von(e, 'paar-registriert').runner; }],
    ['vierter Start ohne Freigabe', /ohne Freigabe/, e => [fs1(11), fs1(12), fs1(13), ...e]],
    ['Arbeit nach viertem Fehlstart ohne Freigabe', /ohne Freigabe/, e => [fs1(11), fs1(12), fs1(13), fs1(14), ...e]],
    ['Arbeit nach abgebrochenem Start ohne Freigabe', /abgebrochenen Start ohne Freigabe/, e => [sa(11), ...e]],
    ['abgebrochener Start ohne Nachweis', /ohne Nachweis/, e => [{...sa(11), beleg: fs1(11).beleg}, {art: 'freigabe', person: 'H'}, ...e]],
    ['begonnene Arbeit als abgebrochener Start', /hatte schon begonnen/, e => [...e, sa(1)]],
    ['ausgeschlossener Grund als Abbruch', /Abbruch ohne Beleg/, e => { von(e, 'abbruch').beleg.lage = 'ausgeschlossen'; }],
    ['Fehlstart ohne Beleg', /Fehlstart ohne Beleg/, e => [{...fs1(11), beleg: {lage: 'ungeklärt', grund: 'x', zeit: 'z'}}, ...e]],
    ['Freigabe ohne Anlass', /ohne Anlass/, e => [{art: 'freigabe', person: 'H'}, ...e]],
    ['Abbruch als Fehlstart verbucht', /kein Fehlstart/, e => [...e, fs1(1)]],
    ['unbekannte Art', /unbekannte Art/, e => [...e, {art: 'x', versuch: 1}]]
  ]) pruefe(muster.test(lauf(mit(f))), `${name}: ${lauf(mit(f)) || 'nicht erkannt'}`);
  pruefeGleich(lauf([fs1(11), fs1(12), fs1(13), {art: 'freigabe', person: 'H'}, fs1(14), ...gut]), '', 'mit Freigabe erlaubt');
});

/* ── Dauerhafte Sicherung ───────────────────────────────────────────────── */
const git = (cwd, ...a) => { const r = spawnSync('git', a, {cwd, encoding: 'utf8'}); if (r.status !== 0) throw new Error(`git ${a[0]}: ${r.stderr}`); return r.stdout; };
/* Ein fernes Repo mit zwei Klonen, wie zwei Runner */
function repos() {
  const d = neuerOrdner(), fern = path.join(d, 'fern.git'), a = path.join(d, 'a'), b = path.join(d, 'b');
  git(d, 'init', '-q', '--bare', '-b', 'main', fern); git(fern, 'config', 'uploadpack.allowFilter', 'true'); git(d, 'clone', '-q', `file://${fern}`, a);
  fs.writeFileSync(path.join(a, 'x'), 'x'); git(a, 'add', 'x'); git(a, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'x'); git(a, 'push', '-q', 'origin', 'HEAD:main'); git(d, 'clone', '-q', `file://${fern}`, b);
  return {d, fern, a, b};
}
test('Protokollbranch: zwei Runner schreiben gleichzeitig, nichts geht verloren, Arbeitskopie und main bleiben unberührt', async () => {
  const {d, fern, a, b} = repos(), zweig = 'protokoll/t', neu = repo => new G.Speicher({repo, zweig, pausen: Array(30).fill(20)}), [pa, pb] = [new G.Protokoll(neu(a), 'teil-0'), new G.Protokoll(neu(b), 'teil-1')];
  const schreibe = async (p, n) => { await p.lade(); for (let i = 0; i < n; i++) await p.schreibe('x', {versuch: 1, i}, {name: `d${i}.json.gz`, wert: {i}}); };
  await Promise.all([schreibe(pa, 4), schreibe(pb, 4)]);
  for (const [repo, o] of [[b, 'teil-0'], [a, 'teil-1']]) { const p = new G.Protokoll(neu(repo), o), {bruch} = await p.lade(); pruefe(!bruch, String(bruch)); pruefeGleich(p.ereignisse.map(e => p.datensatz(e).i).join(), '0,1,2,3', `${o} vom anderen Runner gelesen`); }
  pruefeGleich(git(fern, 'rev-list', '--count', zweig).trim(), '8', 'ein Commit je Ereignis, samt Datensatz'); pruefeGleich(git(fern, 'rev-list', '--count', 'main').trim(), '1', 'main'); pruefeGleich(git(a, 'status', '--porcelain'), '', 'Arbeitskopie');
  await neu(a).allesNach(path.join(d, 'alles')); const o = new G.Protokoll(new G.Ordnerspeicher(path.join(d, 'alles')), 'teil-1'); pruefeGleich([(await o.lade()).bruch, o.ereignisse.length].join(), ',4', 'für den Bericht entpackt');
});
test('Sicherung: ein angekommener Push wird nicht doppelt geschrieben, ein Konflikt ist endgültig, eine gebrochene Kette fällt auf', async () => {
  const {a, b} = repos(), s = new G.Speicher({repo: a, zweig: 'p', pausen: [5]}), t = new G.Speicher({repo: b, zweig: 'p', pausen: [5]});
  await s.sichere('o', {'0001-x.json': Buffer.from('1')}, 'x'); await t.sichere('o', {'0001-x.json': Buffer.from('1')}, 'x'); await t.lade('o'); pruefeGleich(git(b, 'rev-list', '--count', t.spitze).trim(), '1', 'kein zweiter Commit');
  let e = null; try { await t.sichere('o', {'0001-x.json': Buffer.from('2')}, 'x'); } catch (x) { e = x; } pruefe(e && e.endgueltig, 'anderer Inhalt wird abgelehnt'); pruefeGleich(String(t.lies('o', '0001-x.json')), '1', 'das Alte bleibt');
  const w = new Welt(); await w.starte(); const da = w.speicher.da['teil-0'], namen = Object.keys(da), bruch = async f => { const sp = new Speicher(); sp.da['teil-0'] = {...da}; f(sp.da['teil-0']); return (await new G.Protokoll(sp, 'teil-0').lade()).bruch; };
  pruefeGleich(await bruch(() => {}), null, 'unverändert'); const erste = namen.find(n => n.startsWith('0001')), zweite = namen.find(n => n.startsWith('0002'));
  pruefe(/Kette/.test(await bruch(x => { x[erste] = Buffer.from(String(x[erste]).replace('"c"', '"d"')); })), 'geändertes Ereignis'); pruefe(/Nummer/.test(await bruch(x => { delete x[zweite]; })), 'gelöschtes Ereignis'); pruefe(/fehlt/.test(await bruch(x => { delete x['H33000001-1.json.gz']; })), 'gelöschter Datensatz');
  const sp = new Speicher(); sp.da['teil-0'] = {...da, 'H33000001-1.json.gz': G.packe([1])}; const p = new G.Protokoll(sp, 'teil-0'); await p.lade(); wirft(() => p.datensatz(p.ereignisse.find(x => x.art === 'paar-gesichert')), /Prüfsumme/, 'veränderter Datensatz');
});

/* ── Belege aus Actions ─────────────────────────────────────────────────── */
test('Belege: nur die feste Liste zählt; Zeitüberschreitung und Abbruch von Hand nie; Einrichtung nur als Fehlstart', () => {
  const job = (name, c = 'failure') => ({conclusion: c, completed_at: 'z', html_url: 'u', steps: name ? [{name: 'Set up job', conclusion: 'success'}, {name, conclusion: 'failure'}] : []}), lage = (m, f = false, j = job()) => Bl.pruefe(j, m, f).lage, i = (...a) => lage(...a) === 'belegt';
  for (const t of ['The self-hosted runner: X lost communication with the server.', 'The job was not acquired by Runner of type hosted even after multiple attempts', 'GitHub Actions has encountered an internal error when running your job.', 'The hosted runner encountered an error while running your job. (Error Type: Disconnect).']) pruefe(i([t]) && i([t], true), t);
  for (const t of ['The run was canceled by @x.', 'Canceling since a higher priority waiting request exists', 'has exceeded the maximum execution time of 350 minutes']) pruefeGleich([lage([t]), lage([t, INFRA[0]]), lage([t], true)].join(), 'ausgeschlossen,ausgeschlossen,ausgeschlossen', t);
  pruefeGleich([lage([], false, job(null, 'timed_out')), lage(INFRA, false, job(null, 'timed_out')), lage([], false, job(null, 'cancelled')), lage(INFRA, false, job(null, 'cancelled')), lage([], true, job('Checkout', 'cancelled'))].join(), 'ausgeschlossen,ausgeschlossen,ausgeschlossen,ungeklärt,ausgeschlossen', 'Abschluss von Actions');
  pruefeGleich([lage([]), lage(['Process completed with exit code 2.']), lage([], true)].join(), 'ungeklärt,ungeklärt,ungeklärt', 'ohne Meldung kein Beleg');
  for (const s of Bl.EINRICHTUNG) pruefe(i([], true, job(s)) && !i([], false, job(s)), s); pruefe(!i([], true, job('Messstand')), 'eigenes Programm ist keine Einrichtung');
});
test('Actions-API: übernommene Jobs früherer Versuche zählen einmal, laufende nicht, Seiten werden geholt', async () => {
  const j = (id, name, a, c, status = 'completed') => ({id, name, started_at: a, completed_at: c, status, runner_name: 'r'}), A_ = '2027-01-02T10:00:00Z', B_ = '2027-01-02T11:00:00Z', C_ = '2027-01-02T12:00:00Z', fuell = Array.from({length: 99}, (_, i) => j(100 + i, `x${i}`, A_, A_));
  const antwort = {1: [...fuell, j(1, 'Teil 0', A_, B_), j(2, 'Teil 1', A_, B_)], 2: [j(3, 'Teil 0', B_, C_), j(4, 'Teil 1', A_, B_)], 3: [j(5, 'Teil 0', C_, null, 'in_progress'), j(6, 'Teil 1', A_, B_)]}, pfade = [];
  const api = new Bl.Actions({repo: 'o/r', lauf: '7', token: 't', basis: 'https://api', pausen: [1], hole: async u => { pfade.push(u); if (pfade.length === 1) return {ok: false, status: 502}; const [, v, s] = /attempts\/(\d+)\/jobs\?per_page=100&page=(\d+)/.exec(u); return {ok: true, json: async () => ({jobs: antwort[v].slice(100 * (s - 1), 100 * s)})}; }});
  pruefeGleich((await api.starts('Teil 0', 3)).map(x => `${x.versuch}:${x.job.id}`).join(), '1:1,2:3', 'Starts'); pruefeGleich((await api.starts('Teil 1', 3)).map(x => `${x.versuch}:${x.job.id}`).join(), '1:2', 'übernommen'); pruefeGleich((await api.eigener('Teil 0', 3)).id, 5, 'laufender Job'); pruefeGleich(await api.stunden(3), 3, 'Stunden');
  const weg = new Bl.Actions({repo: 'o/r', lauf: '7', token: 't', hole: async () => ({ok: true, json: async () => ({jobs: [{...j(1, 'Zählfunktion', A_, A_), conclusion: 'skipped'}]})})}); pruefeGleich((await weg.starts('Zählfunktion', 1)).length, 0, 'ein übersprungener Job ist kein Start');
});

/* ── Technik, Sperre, Workflows ─────────────────────────────────────────── */
test('Technik: Freigabe nur nach drei belegten Fehlstarts, Beleg von Hand nur für ein ungeklärtes Ende; zeigt kein Ergebnis', async () => {
  const tech = technik;
  const welt = mitSumme;
  const a = welt(); a.fehlstart().fehlstart(); pruefe(/keine 3 Fehlstarts/.test((await tech(a, {aktion: 'freigabe'})).code), 'zu früh'); a.fehlstart(); a.laeuft = true; pruefe(/noch nicht beendet/.test((await tech(a, {aktion: 'freigabe'})).code), 'laufender Lauf'); a.laeuft = false;
  pruefeGleich((await tech(a, {aktion: 'freigabe'})).code, 0, 'Freigabe'); pruefeGleich(await a.starte(), 0, 'vierter Start läuft'); pruefeGleich((await a.zustand()).verstoesse.join(), '', 'ohne Verstoß');
  const b = welt(); await b.starte({stirbt: ['paar-registriert', 'nach', 2], meldungen: ['etwas Neues']}); pruefeGleich(await b.starte(), 1, 'ungeklärt'); const s = await tech(b, {aktion: 'status'}); pruefe(s.code === 0 && /nicht belegt/.test(s.text) && !/Sieger|12[.,]5/.test(s.text), s.text);
  const beleg = {aktion: 'beleg', grund: 'Ausfall', quelle: 'https://www.githubstatus.com/x'}; pruefe(/braucht --versuch/.test((await tech(b, beleg)).code) && /nicht ungeklärt/.test((await tech(b, {...beleg, versuch: '2'})).code) && /gibt es nicht/.test((await tech(b, {...beleg, versuch: '7'})).code), 'falsche Angaben');
  pruefeGleich((await tech(b, {...beleg, versuch: '1'})).code, 0, 'Beleg'); pruefeGleich(await b.starte(), 0, 'danach geht es weiter'); const z = await b.zustand(); pruefeGleich([z.verstoesse.join(), z.paare.get('H33000002').versuche.length].join(), ',2', 'Stand');
});
test('Sperre: ohne den eigenen Workflow geht nichts, der Hauptlauf ist ohne Nachtrag zu', async () => {
  const sauber = {...process.env}; for (const n of ['GITHUB_ACTIONS', 'MESSUNG_PUNKTE_STUFE2']) delete sauber[n];
  /* Aufrufe des Hauptlaufs gehen an eine Kopie ohne Eintrag in festlegung.json: Im Repo steht er, dort käme ein Aufruf weiter */
  const kopie = neuerOrdner(), rufe = (wurzel, env, a) => { const r = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/punkte-bewertung-stufe2/lauf.js'), ...a], {encoding: 'utf8', cwd: neuerOrdner(), env: {...sauber, ...env}}); return `${r.status} ${r.stderr}`; };
  fs.cpSync(path.join(WURZEL, 'auswertung'), path.join(kopie, 'auswertung'), {recursive: true}); fs.writeFileSync(path.join(kopie, 'auswertung/punkte-bewertung-stufe2/festlegung.json'), '{"hauptlauf": null}');
  const ruf = (env, ...a) => rufe(WURZEL, env, a), act = m => ({GITHUB_ACTIONS: 'true', MESSUNG_PUNKTE_STUFE2: m});
  const alle = [['vorbereiten', '--aus', 'x'], ['einmalig', '--phase', 'vorpruefung'], ['vorpruefung-zaehlung', '--alt', 'x'], ['vorpruefung', '--job', '1', '--alt', 'x'], ['teil', '--teil', '0', '--alt', 'x'], ['bericht', '--phase', 'hauptlauf', '--alt', 'x', '--aus', 'y'], ['technik', '--aktion', 'status', '--phase', 'vorpruefung', '--lauf', '1', '--ordner', '1']];
  pruefeGleich(alle.map(a => a[0]).sort().join(), Object.keys(L.BEFEHLE).sort().join(), 'alle Befehle geprüft');
  for (const a of alle) pruefe(/^2 Bedienfehler: das läuft nur in GitHub Actions/.test(ruf({}, ...a)), a.join(' '));
  for (const [m, a] of [['vorpruefung', alle[4]], ['hauptlauf', alle[3]], ['vorpruefung', alle[5]], ['technik', alle[4]], ['hauptlauf', alle[6]], ['ja', alle[0]]]) pruefe(/^2 Bedienfehler: das läuft nur/.test(ruf(act(m), ...a)), `${m}: ${a[0]}`);
  for (const a of [alle[4], alle[5], ['einmalig', '--phase', 'hauptlauf']]) pruefe(/^2 Bedienfehler: Hauptlauf gesperrt: der Nachtrag/.test(rufe(kopie, act('hauptlauf'), a)), a.join(' '));
  pruefe(/verlangt eine Zahl/.test(ruf(act('hauptlauf'), 'teil', '--teil', '150', '--alt', 'x')), 'Teil 150');
  const te = (phase, o) => ruf(act('technik'), 'technik', '--aktion', 'status', '--phase', phase, '--lauf', '1', '--ordner', o); pruefe(!/verlangt eine Zahl/.test(te('vorpruefung', 'zaehlung')) && /verlangt eine Zahl/.test(te('hauptlauf', 'zaehlung')) && /verlangt eine Zahl/.test(te('vorpruefung', '11')), 'Technik für die Zählfunktion nur in der Vorprüfung');
  const d = path.join(neuerOrdner(), 'f.json'), gut = {datum: '2027-01-05', vorpruefungLauf: 1, vorpruefungCommit: 'a'.repeat(40), nachtrag: 'x', stand: P.STAND, index: P.SHA.index, harness: P.SHA.harness, zielProzent: 10, oberProzent: 15, fair: [0.99, 1.01]}, lies = h => { fs.writeFileSync(d, JSON.stringify({hauptlauf: h})); return P.hauptfestlegung(d); };
  pruefeGleich([lies(gut).oberProzent, lies(gut).zielProzent].join(), '15,10', 'engere Grenze gilt');
  for (const [n, f] of Object.entries({'weitere Zielgrenze': {zielProzent: 11}, 'weitere Obergrenze': {oberProzent: 21}, 'anderer Stand': {stand: 'b'.repeat(40)}, 'ohne Datum': {datum: 'x'}, 'ohne Fairness': {fair: null}, 'ohne Nachtrag': {nachtrag: ''}})) wirft(() => lies({...gut, ...f}), /gesperrt/, n);
  wirft(() => lies(null), /gesperrt: der Nachtrag/, 'leerer Eintrag');
  /* Der Eintrag im Repo: gültig, Grenzen wie vorab festgelegt, und er gehört zur bestandenen Vorprüfung in docs/daten */
  const h = JSON.parse(fs.readFileSync(path.join(WURZEL, 'auswertung/punkte-bewertung-stufe2/festlegung.json'), 'utf8')).hauptlauf, v = JSON.parse(fs.readFileSync(path.join(WURZEL, 'docs/daten/punkte-bewertung-stufe2/vorpruefung-lauf1/ergebnis.json'), 'utf8'));
  pruefeGleich(P.planSumme(P.hauptfestlegung()), P.planSumme(), 'Plan und Grenzen unverändert');
  pruefeGleich([v.stand, v.lauf, v.commit, v.standEngine, v.sha.index, v.sha.harness, v.plan].join(), ['bestanden', h.vorpruefungLauf, h.vorpruefungCommit, h.stand, h.index, h.harness, P.planSumme()].join(), 'Eintrag und Vorprüfung passen zusammen');
});
test('Workflows: nur von Hand, nur von main, Sperrvariable, Jobnamen und Schritte passen zum Werkzeug', () => {
  for (const [phase, datei] of Object.entries(P.WORKFLOWS)) {
    const y = fs.readFileSync(path.join(WURZEL, '.github/workflows', datei), 'utf8').replace(/^\s*#.*$/gm, ''), ausloeser = /^on:\n([\s\S]*?)^\S/m.exec(y)[1];
    pruefeGleich(ausloeser.match(/^ {2}\w+/gm).join().trim(), 'workflow_dispatch', `${phase}: Auslöser`); pruefe(y.includes(`MESSUNG_PUNKTE_STUFE2: ${phase}\n`) && y.includes("github.ref == 'refs/heads/main'"), `${phase}: Sperre und main`);
    pruefe(!/runs-on: (?!ubuntu-24\.04$)/m.test(y) && /^ {2}contents: read$/m.test(y) && !/cancel-in-progress: true/.test(y), `${phase}: Runner und Rechte`); pruefe(!/run:[^\n]*\$\{\{/.test(y) && !/\n {10}[^\n]*\$\{\{ inputs/.test(y.replace(/^ {10}[A-Z]+: \$\{\{ inputs\.\w+ \}\}$/gm, '')), `${phase}: keine Eingabe im Shelltext`);
    if (phase === 'technik') { pruefe(y.includes('github.actor == github.repository_owner'), 'nur der Eigentümer'); continue; }
    const name = phase === 'hauptlauf' ? 'Teil ${{ matrix.teil }}' : 'Vorprüfung, Job ${{ matrix.job }}'; pruefe(y.includes(`name: ${name}\n`) && L.NAMEN[phase](7) === name.replace(/\$\{\{.*\}\}/, '7'), `${phase}: Jobname`);
    const job = y.split(`name: ${name}\n`)[1].split(/^ {2}\w/m)[0], schritte = job.match(/^ {6}- name: .*$/gm).map(s => s.slice(14)); pruefe(Bl.EINRICHTUNG.slice(1, phase === 'hauptlauf' ? 4 : 3).every((s, i) => schritte[i] === s) && /actions: read/.test(job) && /checks: read/.test(job) && /fetch-depth: 0/.test(job), `${phase}: Einrichtungsschritte ${schritte}`);
  }
  const v = fs.readFileSync(path.join(WURZEL, '.github/workflows', P.WORKFLOWS.vorpruefung), 'utf8'), zf = v.split(`name: ${L.NAMEN.vorpruefung('zaehlung')}\n`)[1].split(/^ {2}\w/m)[0]; pruefe(/actions: read/.test(zf) && /checks: read/.test(zf) && /GITHUB_TOKEN: \$\{\{ github\.token \}\}/.test(zf) && Bl.EINRICHTUNG.slice(1, 3).every((s, i) => zf.match(/^ {6}- name: .*$/gm)[i].slice(14) === s), 'Zählfunktion: Jobname, Rechte, Token, Einrichtungsschritte');
  const andere = fs.readdirSync(path.join(WURZEL, '.github/workflows')).filter(f => !Object.values(P.WORKFLOWS).includes(f) && fs.readFileSync(path.join(WURZEL, '.github/workflows', f), 'utf8').includes('MESSUNG_PUNKTE_STUFE2')); pruefeGleich(andere.join(), '', 'kein anderer Workflow setzt die Variable');
});
laufeTests('Punkte zählen in der Suche, Stufe 2: Plan, Kalibrierung, Zählweise, Sicherung').then(ok => process.exit(ok ? 0 : 1));
