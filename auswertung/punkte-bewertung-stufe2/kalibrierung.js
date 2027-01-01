// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, Kalibrierung je Job (docs/punkte-bewertung-stufe2-vorabfestlegung.md §2). Erst die Rechnung, am Ende der Ablauf.
   Eine Messung ist [Simulationen, Punktezähler, simStart, simEnd, Abbruchgrund]. */
'use strict';
const {KONFIG, VOR} = require('./plan.js');

class Technisch extends Error {}   /* technischer Fehler: kein zweiter Versuch, KEIN URTEIL */

const median = l => { const s = [...l].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
/* T = Startbudget × Ziel / M, auf ganze ms, bei Gleichstand auf. M kann auf ,5 enden: deshalb mit 2M in ganzen Zahlen gerechnet. */
function budget(m, k = KONFIG) { const a = 2 * k.startbudget * k.ziel, b = 2 * m; return Math.floor((2 * a + b) / (2 * b)); }
/* 'ziel' bis einschließlich zielProzent, 'verfehlt' bis einschließlich oberProzent, sonst 'ueber'. Vor jeder Rundung verglichen. */
function stufe(m2, k = KONFIG) { const d = 100 * Math.abs(2 * m2 - 2 * k.ziel), g = 2 * k.ziel; return d <= k.zielProzent * g ? 'ziel' : d <= k.oberProzent * g ? 'verfehlt' : 'ueber'; }
const abweichung = (m2, k = KONFIG) => Math.abs(m2 / k.ziel - 1);
/* Entscheidungstabelle für Versuch 1 bis 5 */
function entscheide(nummer, s, k = KONFIG) {
  if (!(Number.isInteger(nummer) && nummer >= 1 && nummer <= k.versuche)) throw new Error(`Kalibrierungsversuch ${nummer} gibt es nicht`);
  if (s === 'ziel' || (s === 'verfehlt' && nummer > k.strengBis)) return 'freigegeben';
  return s === 'ueber' && nummer === k.versuche ? 'kein-urteil' : 'abgelehnt';
}
/* Verstöße einer einzelnen Suche gegen §3, sonst leer. punkteSoll: zählt diese Seite Punkte? */
function pruefeSuche([sims, punkte, a, e, grund], t, punkteSoll, limit = KONFIG.limit) {
  const f = [];
  if (!(Number.isInteger(sims) && sims > 0)) f.push(`${sims} Simulationen`);
  if (punkte !== (punkteSoll ? sims : 0)) f.push(`${punkte} Punktebewertungen bei ${sims} Simulationen`);
  if (!(Number.isFinite(a) && Number.isFinite(e) && a > 0 && e >= a)) f.push('Zeitmarken fehlen oder sind unplausibel');
  else if (grund === 'zeit') { if (e - a < t) f.push(`Zeitabbruch nach ${e - a} von ${t} ms`); if (sims >= limit) f.push('Zeitabbruch trotz erreichtem Limit'); }
  else if (grund !== 'limit' || sims !== limit) f.push(`Abbruchgrund ${grund} bei ${sims} Simulationen`);
  return f;
}
/* Aus den Einzelmessungen beider Durchgänge: {M, T, M2, abweichung, stufe}. Wirft Technisch, wenn eine fehlt oder gegen §3 verstößt. */
function rechne({d1, d2}, n, k = KONFIG) {
  const pruefe = (name, d, t) => {
    if (!Array.isArray(d) || d.length !== n) throw new Technisch(`${name}: ${Array.isArray(d) ? d.length : 0} statt ${n} Messungen`);
    d.forEach((m, i) => { const f = Array.isArray(m) ? pruefeSuche(m, t, false, k.limit) : ['Messung fehlt']; if (f.length) throw new Technisch(`${name}, Stellung ${i}: ${f.join(', ')}`); });
    return median(d.map(m => m[0]));
  };
  const m = pruefe('Kalibrierung', d1, k.startbudget), t = budget(m, k), m2 = pruefe('Bestätigung', d2, t);
  return {M: m, T: t, M2: m2, abweichung: abweichung(m2, k), stufe: stufe(m2, k)};
}
/* Aufwärmen, Durchgang mit Startbudget, Durchgang mit T, alles mit Variante A in einem Prozess. suche(i, budget) liefert eine Messung. */
async function messe(suche, n, k = KONFIG, aufwaermen = VOR.aufwaermen) {
  const durchgang = async t => { const d = []; for (let i = 0; i < n; i++) d.push(await suche(i, t)); return d; };
  for (let i = 0; i < Math.min(aufwaermen, n); i++) await suche(i, k.startbudget);
  const d1 = await durchgang(k.startbudget);
  const m = median(d1.map(x => x[0]));
  if (!(m > 0)) throw new Technisch('Kalibrierung: Median der Simulationen ist nicht positiv');
  const roh = {d1, d2: await durchgang(budget(m, k))};
  return {roh, ...rechne(roh, n, k)};
}

module.exports = {Technisch, median, budget, stufe, abweichung, entscheide, pruefeSuche, rechne, messe};
