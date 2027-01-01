// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, einzelne Suchen und Zählungen (docs/punkte-bewertung-stufe2-vorabfestlegung.md §2): dauerhaft geladene Prozesse, je Spielstand einer.
   Nie zwei Stände in einem Prozess. Ein Prozess nimmt zeilenweise Aufträge an, die Uhr läuft nur im Spiel selbst.

   Aufruf (nur durch Prozess):  node suche.js --prozess <index.html> */
'use strict';
const {spawn} = require('child_process'), readline = require('readline');
const M = require('../bewertung-messlatte/material.js'), {mulberry32} = require('../endspiel/passregel-lib.js');
const P = require('./plan.js');

/* ── Im Prozess ─────────────────────────────────────────────────────────── */
/* Wie im Harness mit dem Policy-Netz. Seine Anfangsgewichte kommen aus einem festen Strom. */
function lade(html) {
  const echt = Math.random; Math.random = mulberry32(P.VOR.suchStart);
  try { return require('../../tests/rahmen.js').ladeKI({htmlPfad: html}); } finally { Math.random = echt; }
}
/* Spielt die Züge mit den Regeln des Spiels nach: Brett, Geschichte, Ko, Gefangene, letzter Zug, Zugkontext, wie im Harness */
function stelle(E, zuege) {
  const b = new Uint8Array(M.N), h = new E.Stellungsgeschichte(), c = {1: 0, 2: 0}; h.add(E.computeZobrist(b), b);
  let ko = null, letzter = null, pass = false, zk = {gegnerzug: -1, eigenerVorzug: -1};
  zuege.forEach((i, n) => {
    const f = 1 + n % 2; E.endspielNetzMerke(f, i, n);
    if (i >= 0) { b[i] = f; const cap = E.removeDeadGroups(b, 3 - f, i); c[f] += cap; ko = E.koNachZug(b, i, cap); h.add(E.computeZobrist(b), b); letzter = i; } else ko = null;
    pass = i < 0; zk = {gegnerzug: i, eigenerVorzug: zk.gegnerzug};
  });
  return {b, h, c, ko, letzter, pass, zk, mc: zuege.length};
}
/* Eine Suche mit leerem Baum. punkte: zählt Punkte statt evaluateBoard. o.sims setzt eine feste Simulationszahl (nur für rolloutEnden und Tests).
   Rückgabe {messung: [Simulationen, Punktezähler, simStart, simEnd, Abbruchgrund], feld, text}; ohne Suche sind die Simulationen null. */
function suche(E, s, punkte, budget, o = {}) {
  E.neueSuchpartie();
  const z = stelle(E, s.zuege), fest = o.sims || 0, echt = Math.random;
  Object.assign(E.PARAMS, E.PARAMS_DEFAULT, {aiTimeBudget: budget, adaptiveBudgetEnabled: 0, resignKomi: 0, resignVorschau: 0, resignEnabled: 0, mctsFixedSims: fest, punkteBewertungAb: punkte ? P.KONFIG.ab : 0});
  Math.random = mulberry32(s.seed);
  let r; try { r = E.getAIMove(z.b, 1 + z.mc % 2, z.h, {...z.c}, z.mc, 'hard', 1, z.ko, z.letzter, {zugKontext: z.zk, gegnerPasste: z.pass}); } finally { Math.random = echt; }
  const t = E.leseZeitmarken(), m = /^MCTS (\d+)/.exec(r.info || ''), sims = m ? +m[1] : null, da = sims !== null && t.simStart > 0 && t.simEnd >= t.simStart;
  return {messung: [sims, E.lesePunkteSims(), da ? t.simStart : null, da ? t.simEnd : null, !da ? null : fest ? 'fest' : sims >= P.KONFIG.limit ? 'limit' : 'zeit'], feld: r.type === 'stone' ? r.y * 19 + r.x : -1, text: r.info || null};
}
/* Die Bretter, die echte Suchen an punkteStand geben: an jeder Stellung des Satzes sims feste Simulationen mit Zählvorschau. punkteStand ist im globalen
   Scope des Spiels eine Funktion; der Mitschnitt ruft sie unverändert auf. */
function rolloutEnden(E, satz, sims = 10) {
  const aus = [], werte = [], echt = globalThis.punkteStand;
  if (typeof echt !== 'function') throw new Error('punkteStand ist nicht erreichbar');
  globalThis.punkteStand = b => { aus.push(Uint8Array.from(b)); const w = echt(b); werte.push(w); return w; };
  try { for (const s of satz) suche(E, s, true, 1000, {sims}); } finally { globalThis.punkteStand = echt; }
  return {bretter: aus, werte};
}
/* Ein Durchgang über alle Testbretter: nur die Zählung liegt in der Zeit */
function zaehle(E, bretter) {
  const werte = new Array(bretter.length), vorher = P.brettSumme(bretter), t = process.hrtime.bigint();
  for (let i = 0; i < bretter.length; i++) werte[i] = E.punkteStand(bretter[i]);
  const ns = Number(process.hrtime.bigint() - t);
  return {ms: ns / 1e6, werte: M.sha256(JSON.stringify(werte)), n: werte.length, unveraendert: P.brettSumme(bretter) === vorher};
}
function bediene(html) {
  console.log = (...a) => console.error(...a);   /* auf stdout stehen nur Antworten */
  const E = lade(html); let satz = null, bretter = null;
  const los = {
    suche: a => { satz = satz || P.satz(); return suche(E, satz[a.nr], a.punkte, a.budget).messung; },
    enden: () => rolloutEnden(E, P.satz()).bretter.map(b => Buffer.from(b).toString('base64')),
    bretter: a => { bretter = a.bretter.map(t => Uint8Array.from(Buffer.from(t, 'base64'))); return bretter.length; },
    zaehle: () => zaehle(E, bretter)
  };
  readline.createInterface({input: process.stdin}).on('line', z => {
    let w; try { const a = JSON.parse(z); w = {ok: los[a.was](a)}; } catch (e) { w = {fehler: String(e.stack || e)}; }
    process.stdout.write(JSON.stringify(w) + '\n');
  }).on('close', () => process.exit(0));
}

/* ── Von außen ──────────────────────────────────────────────────────────── */
class Prozess {
  constructor(html) {
    this.kind = spawn(process.execPath, [__filename, '--prozess', html], {stdio: ['pipe', 'pipe', 'pipe']}); this.wartet = null; this.err = ''; this.tot = null;
    this.kind.stderr.on('data', d => { this.err = (this.err + d).slice(-2000); });
    this.kind.stdin.on('error', () => {});
    readline.createInterface({input: this.kind.stdout}).on('line', z => {
      const w = this.wartet; this.wartet = null; if (!w) return;
      try { const a = JSON.parse(z); if ('ok' in a) w[0](a.ok); else w[1](new Error(a.fehler)); } catch (e) { w[1](new Error(`unlesbare Antwort: ${z.slice(0, 200)}`)); }
    });
    this.kind.on('close', c => { this.tot = `Suchprozess beendet (Exit ${c}): ${this.err}`; if (this.wartet) { this.wartet[1](new Error(this.tot)); this.wartet = null; } });
  }
  frage(auftrag) {
    if (this.tot) return Promise.reject(new Error(this.tot));
    if (this.wartet) return Promise.reject(new Error('der Suchprozess ist noch beschäftigt'));
    return new Promise((ok, fehler) => { this.wartet = [ok, fehler]; this.kind.stdin.write(JSON.stringify(auftrag) + '\n'); });
  }
  ende() { this.kind.stdin.end(); }
}

module.exports = {lade, stelle, suche, rolloutEnden, zaehle, Prozess};
if (require.main === module) { if (process.argv[2] === '--prozess') bediene(process.argv[3]); else { console.error('Bedienfehler: suche.js wird nur von lauf.js gestartet'); process.exitCode = 2; } }
