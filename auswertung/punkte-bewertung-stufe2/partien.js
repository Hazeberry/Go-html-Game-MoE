// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, eine Partie mit dem Harness spielen und festhalten (docs/punkte-bewertung-stufe2-vorabfestlegung.md §3, §4). Je Partie ein frischer Prozess. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), {spawnSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js'), P = require('./plan.js'), {Technisch} = require('./kalibrierung.js');
const {zaehlen, gnuOk} = require('../punkte-bewertung/lauf.js');

const ZEITFELDER = ['start', 'ende', 'simStart', 'simEnd', 'budget', 'fest', 'ab', 'wechsel', 'baum', 'abbruch'];
/* neu: welche Farbe Punkte zählt (S, W, keine, beide). T: Budget des Jobs, bei Kontrollen wirkungslos. alt: Ordner von plan.vorbereiten. */
function partie(alt, {art, seed}, neu, T, k = P.KONFIG) {
  if (P.gemessen(seed)) P.verlangeWorkflow('hauptlauf');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stufe2-partie-')), f = n => path.join(dir, n), budget = art === 'haupt' ? T : P.KONTROLLBUDGET;
  try {
    const r = spawnSync(process.execPath, [path.join(alt, 'ab-harness.js'), '--html', path.join(alt, 'index.html'), '--games', '1', '--seed', String(seed), '--budget', String(budget), '--maxmoves', String(k.maxZuege), '--komi', String(P.KOMI),
      '--A', P.spec(k, art, neu, 'S'), '--B', P.spec(k, art, neu, 'W'), '--json', f('k.json'), '--roh', f('roh.jsonl'), '--zeitprotokoll'], {encoding: 'utf8', maxBuffer: 64 << 20, timeout: P.PARTIE_GRENZE});
    /* Die Ausgabe des Harness nennt den Sieger. Sie geht nur mit dem technischen Fehler ins Protokoll, nie auf die Konsole. */
    if (r.error || r.status !== 0) throw Object.assign(new Technisch(`Harness: ${r.error ? r.error.message : `Exit ${r.status}`}`), {ausgabe: `${r.stdout || ''}${r.stderr || ''}`.slice(-20000)});
    const {konfig: c} = JSON.parse(fs.readFileSync(f('k.json'), 'utf8')), zeilen = fs.readFileSync(f('roh.jsonl'), 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z));
    if (zeilen.length !== 1) throw new Technisch(`${zeilen.length} Partien im Rohdump statt einer`);
    const [z] = zeilen, e = z.ereignisse;
    return {neu, konfig: {A: c.A, B: c.B, budgetMs: c.budgetMs, komi: c.komi, seed: c.seed, modus: c.modus, abgeschlossen: c.abgeschlossen}, paramsHash: z.params_hash, aufgabe: z.aufgabe, brett: z.final_board_hash, gefangen: z.gefangene,
      zuege: e.map(x => M.zuGtp(x.idx)).join(' '), farben: e.map(x => x.farbe).join(''), sims: e.map(x => x.sims), punkte: e.map(x => x.punkte), q: e.map(x => x.q), ms: e.map(x => x.ms), zeit: Object.fromEntries(ZEITFELDER.map(n => [n, e.map(x => x.zeit[n])]))};
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
}
const paar = (alt, p, T, k = P.KONFIG) => p.partien.map(neu => partie(alt, p, neu, T, k));
/* Endstand beider Partien eines Hauptpaars nach GNU Go; die Wiederholung nach einem Fehler steckt in zaehlen (§4) */
async function zaehlePaar(partien, gnugo, sitzung) { const aus = []; for (const r of partien) aus.push(await zaehlen(r, gnugo, sitzung)); return aus; }
/* Kennung der wirksamen Einstellungen, unabhängig vom Harness gerechnet */
function kennung(standard, k, art, neu, T) {
  const budget = art === 'haupt' ? T : P.KONTROLLBUDGET, arm = farbe => {
    const p = {...standard, aiTimeBudget: budget, adaptiveBudgetEnabled: 0, resignKomi: 0, resignVorschau: 0, mctsFixedSims: k.sims, resignEnabled: 0, punkteBewertungAb: P.zaehltPunkte(neu, farbe) ? k.ab : 0};
    for (const s of ['musterAnkerPass', 'resignKomi', 'resignVorschau', 'netzTopSchutz', 'punkteBewertungAb']) if (p[s] === 0) delete p[s];
    return p;
  }, wechsel = {mctsFixedSims: [[k.ab, 0]]};
  return M.sha256(P.kanonisch({A: arm('S'), B: arm('W'), budget, maxMoves: k.maxZuege, komi: P.KOMI, modus: 'standard', opening: 20, ...(art === 'haupt' ? {steps: {A: wechsel, B: wechsel}} : {})}));
}
const konfigSoll = (k, {art, seed}, neu, T) => ({A: P.spec(k, art, neu, 'S'), B: P.spec(k, art, neu, 'W'), budgetMs: art === 'haupt' ? T : P.KONTROLLBUDGET, komi: P.KOMI, seed, modus: 'standard', abgeschlossen: true});

module.exports = {ZEITFELDER, partie, paar, zaehlePaar, gnuOk, kennung, konfigSoll};
