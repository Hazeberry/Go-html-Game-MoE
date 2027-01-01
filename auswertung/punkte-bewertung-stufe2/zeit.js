// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, Zeitdiagnose und Fairnessquotient (docs/punkte-bewertung-stufe2-vorabfestlegung.md §3). Reine Rechnung, für Vorprüfung und Hauptlauf dieselbe.
   Eine Suche ist {job, wer, ms, T, sims, grund}: ms die Suchzeit, T das Budget ihres Jobs, wer der Bewerter. */
'use strict';
const T_ = require('../bewertung-messlatte/statistik.js'), {KONFIG} = require('./plan.js');

const mittel = l => l.length ? l.reduce((s, x) => s + x, 0) / l.length : null;
const sortiert = l => Float64Array.from(l).sort();
const lage = l => { if (!l.length) return null; const s = sortiert(l); return {n: l.length, mittel: mittel(l), median: T_.quantil(s, 0.5), p10: T_.quantil(s, 0.1), p90: T_.quantil(s, 0.9)}; };
/* Suchen am Simulationslimit liegen immer außerhalb des Fensters, zählen aber im Nenner mit */
const imFenster = (s, k = KONFIG) => s.grund !== 'limit' && s.ms >= s.T && s.ms <= s.T + k.fenster;
function diagnose(suchen, k = KONFIG) {
  if (!suchen.length) return null;
  const ueber = sortiert(suchen.map(s => s.ms - s.T)), drin = suchen.filter(s => imFenster(s, k)).length;
  return {n: suchen.length, fenster: drin, anteil: drin / suchen.length, unter99: 100 * drin < 99 * suchen.length, limit: suchen.filter(s => s.grund === 'limit').length, p99: T_.quantil(ueber, 0.99), max: ueber.at(-1), budgetanteil: mittel(suchen.map(s => s.ms / s.T))};
}
/* Quotient der mittleren Budgetanteile, zaehler durch nenner; null bei leerem Nenner */
function quotient(suchen, zaehler, nenner) {
  const [a, b] = [zaehler, nenner].map(w => mittel(suchen.filter(s => s.wer === w).map(s => s.ms / s.T)));
  return a === null || !(b > 0) ? null : a / b;
}
const erlaubt = (q, [u, o]) => q !== null && q >= u && q <= o;
/* Über die Gültigkeit entscheidet nur wert. Die Angaben je Job sind beschreibend und benutzen immer 0,99 bis 1,01. */
function fairness(suchen, zaehler, nenner, grenze) {
  const jobs = new Map(), wert = quotient(suchen, zaehler, nenner);
  for (const s of suchen) { if (!jobs.has(s.job)) jobs.set(s.job, []); jobs.get(s.job).push(s); }
  const jeJob = [...jobs].map(([job, l]) => ({job, wert: quotient(l, zaehler, nenner)})), da = jeJob.filter(j => j.wert !== null), s = sortiert(da.map(j => j.wert));
  return {wert, ok: erlaubt(wert, grenze), grenze, jeJob, median: da.length ? T_.quantil(s, 0.5) : null, min: da.length ? s[0] : null, max: da.length ? s.at(-1) : null, ausserhalb: da.filter(j => !erlaubt(j.wert, [0.99, 1.01])).map(j => j.job), ohneWert: jeJob.length - da.length};
}

module.exports = {mittel, lage, imFenster, diagnose, quotient, erlaubt, fairness};
