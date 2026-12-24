// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung (docs/bewertung-messlatte-vorabfestlegung.md): Maße, Intervalle und Urteile (§5, §6). Reine Rechnung.

   Einheit für die AUC:       {gruppe, schicht, merk, vorn, w}  vorn > 0: Schwarz liegt nach dem Maßstab vorn, < 0: Weiß, 0: in keinem Paar
   Einheit für Mittelwerte:   {gruppe, merk, w}
   w ist {Bewerter: Zahl}, bei der AUC aus Sicht von Schwarz. merk = {quelle, zeit, amZug, ki} dient der Aufschlüsselung. */
'use strict';
const M = require('./material.js');
const {mulberry32} = require('../endspiel/passregel-lib.js');

const ZIEHUNGEN = 10000, MINDESTENS = 0.02, PAAR_AB = 2, SKALA = 200, DOSEN = [2, 5, 10, 20, 40];
/* §6: Bonferroni je Einsatzort. A, B und C1 über drei Vergleiche (98,33 %), C2 und C3 zusammen über sechs (99,17 %). */
const ALPHA = {A: 0.05 / 3, B: 0.05 / 3, C1: 0.05 / 3, C2: 0.05 / 6, C3: 0.05 / 6}, ALPHA_95 = 0.05;

/* ── Ziehungen und Quantile ─────────────────────────────────────────────── */
/* quellen: [{name, gruppen: [Kennung, …]}]. Je Ziehung werden aus jeder Quelle so viele Gruppen mit Zurücklegen gezogen, wie sie hat. Alle Bewerter bekommen
   dieselben Ziehungen. Rückgabe {n, breite, spalte: Map Gruppe → Spalte, zahl: Uint16Array(n · breite)}. */
function ziehungen(quellen, n = ZIEHUNGEN) {
  const spalte = new Map();
  for (const q of quellen) for (const g of q.gruppen) { if (spalte.has(g)) throw new Error(`Gruppe ${g} doppelt`); spalte.set(g, spalte.size); }
  const breite = spalte.size, zahl = new Uint16Array(n * breite);
  let ab = 0;
  for (const q of quellen) {
    const k = q.gruppen.length, zufall = mulberry32(M.seed32(M.LOSE.bootstrap(q.name)));
    for (let z = 0; z < n; z++) for (let i = 0; i < k; i++) zahl[z * breite + ab + Math.floor(zufall() * k)]++;
    ab += k;
  }
  return {n, breite, spalte, zahl};
}
const gruppenVon = einheiten => [...new Set(einheiten.map(e => e.gruppe))].sort();
/* interpoliertes Quantil einer aufsteigend sortierten Liste */
function quantil(s, q) { const h = (s.length - 1) * q, i = Math.floor(h); return i + 1 < s.length ? s[i] + (h - i) * (s[i + 1] - s[i]) : s[i]; }
/* Intervall mit Irrtum alpha; null, wenn eine Ziehung keinen Wert hat (Untergruppe ohne Paar) */
function intervall(werte, alpha) {
  if (!werte.length || werte.some(v => !Number.isFinite(v))) return null;
  const s = Float64Array.from(werte).sort();
  return [quantil(s, alpha / 2), quantil(s, 1 - alpha / 2)];
}
const differenz = (a, b) => a.map((v, i) => v - b[i]);

/* ── AUC ────────────────────────────────────────────────────────────────── */
/* Je Schicht nach Wert sortiert, mit Blöcken gleicher Werte */
function tafeln(einheiten, name) {
  const s = new Map();
  for (const e of einheiten) {
    if (e.vorn === 0) continue;
    if (!Number.isFinite(e.w[name])) throw new Error(`${name}: kein endlicher Wert`);
    if (!s.has(e.schicht)) s.set(e.schicht, []);
    s.get(e.schicht).push(e);
  }
  return new Map([...s].map(([k, l]) => { l.sort((a, b) => a.w[name] - b.w[name]); return [k, {merk: l[0].merk, liste: l}]; }));
}
/* Paare einer Schicht: doppelte Zahl der richtig geordneten (Gleichstand zählt 1) und Zahl aller Paare, mit Gewicht je Einheit */
function paare(tafel, name, gewicht) {
  let doppelt = 0, schwarz = 0, weissDavor = 0;
  const l = tafel.liste;
  for (let i = 0; i < l.length;) {
    const v = l[i].w[name];
    let s = 0, w = 0;
    for (; i < l.length && l[i].w[name] === v; i++) if (l[i].vorn > 0) s += gewicht(l[i]); else w += gewicht(l[i]);
    doppelt += s * (2 * weissDavor + w); schwarz += s; weissDavor += w;
  }
  return [doppelt, schwarz * weissDavor];
}
/* Geschichtete AUC, jedes Paar mit gleichem Gewicht. teile: [{name, hat(merk)}]. Rückgabe {name des Teils: {auc, doppelt, paare, ziehung}} */
function auc(einheiten, name, teile, Z = null) {
  const T = [...tafeln(einheiten, name).values()], drin = teile.map(t => T.map((x, i) => t.hat(x.merk) ? i : -1).filter(i => i >= 0));
  const rechne = gewicht => { const p = T.map(x => paare(x, name, gewicht)); return drin.map(d => { let a = 0, b = 0; for (const i of d) { a += p[i][0]; b += p[i][1]; } return [a, b]; }); };
  const aus = {};
  rechne(() => 1).forEach(([d, n], i) => { aus[teile[i].name] = {auc: n ? d / (2 * n) : null, doppelt: d, paare: n, ziehung: Z ? new Float64Array(Z.n) : null}; });
  if (Z) {
    /* dieselbe Rechnung wie in paare(), auf Zahlenfeldern: 10 000-mal gebraucht */
    for (const e of einheiten) if (e.vorn !== 0 && !Z.spalte.has(e.gruppe)) throw new Error('Einheit ohne gezogene Gruppe');
    const flach = T.map(({liste}) => ({spalte: Int32Array.from(liste, e => Z.spalte.get(e.gruppe)), schwarz: Uint8Array.from(liste, e => e.vorn > 0 ? 1 : 0),
      neu: Uint8Array.from(liste, (e, i) => i === 0 || e.w[name] !== liste[i - 1].w[name] ? 1 : 0)}));
    const a = new Float64Array(T.length), b = new Float64Array(T.length);
    for (let z = 0; z < Z.n; z++) {
      const ab = z * Z.breite, zahl = Z.zahl;
      for (let t = 0; t < flach.length; t++) {
        const {spalte, schwarz, neu} = flach[t];
        let doppelt = 0, S = 0, W = 0, s = 0, w = 0;
        for (let i = 0; i < spalte.length; i++) {
          if (neu[i]) { doppelt += s * (2 * W + w); S += s; W += w; s = 0; w = 0; }
          const g = zahl[ab + spalte[i]];
          if (schwarz[i]) s += g; else w += g;
        }
        doppelt += s * (2 * W + w); S += s; W += w;
        a[t] = doppelt; b[t] = S * W;
      }
      drin.forEach((d, i) => { let x = 0, y = 0; for (const t of d) { x += a[t]; y += b[t]; } aus[teile[i].name].ziehung[z] = y ? x / (2 * y) : NaN; });
    }
  }
  return aus;
}

/* ── Mittelwerte: Vorzeichen-Trefferquote, Paar-Trefferquote ────────────── */
function mittel(einheiten, name, teile, Z = null) {
  const aus = {};
  for (const t of teile) {
    const l = einheiten.filter(e => t.hat(e.merk)), wert = l.map(e => e.w[name]);
    if (wert.some(v => !Number.isFinite(v))) throw new Error(`${name}: kein endlicher Wert`);
    const r = aus[t.name] = {mittel: l.length ? wert.reduce((s, v) => s + v, 0) / l.length : null, n: l.length, ziehung: null};
    if (!Z) continue;
    const summe = new Float64Array(Z.breite), anzahl = new Float64Array(Z.breite);
    l.forEach((e, i) => { const s = Z.spalte.get(e.gruppe); if (!(s >= 0)) throw new Error('Einheit ohne gezogene Gruppe'); summe[s] += wert[i]; anzahl[s]++; });
    const belegt = [...anzahl.keys()].filter(s => anzahl[s]);
    r.ziehung = new Float64Array(Z.n);
    for (let z = 0; z < Z.n; z++) { let a = 0, n = 0; for (const s of belegt) { const g = Z.zahl[z * Z.breite + s]; a += g * summe[s]; n += g * anzahl[s]; } r.ziehung[z] = n ? a / n : NaN; }
  }
  return aus;
}
/* Treffer einer Stellung: 1 richtige Seite, 0 falsche, genau auf dem Nullpunkt halb */
const treffer = (wert, nullpunkt, vorn) => wert === nullpunkt ? 0.5 : (wert > nullpunkt) === (vorn > 0) ? 1 : 0;
/* Anteil richtig geordneter Zugpaare einer Entscheidung. kandidaten: [{kg, w}], beide aus Sicht der Seite am Zug. null ohne Paar. */
function paarquote(kandidaten, name) {
  let n = 0, richtig = 0;
  for (let i = 0; i < kandidaten.length; i++) for (let j = i + 1; j < kandidaten.length; j++) {
    const d = kandidaten[i].kg - kandidaten[j].kg;
    if (!(Math.abs(d) >= PAAR_AB)) continue;
    const e = kandidaten[i].w[name] - kandidaten[j].w[name];
    n++; richtig += e === 0 ? 0.5 : (e > 0) === (d > 0) ? 1 : 0;
  }
  return n ? richtig / n : null;
}

/* ── Festlegungen aus der Auswahl (§3, §5) ──────────────────────────────── */
/* Mitte zwischen dem n-ten und dem (n+1)-ten Wert der absteigenden Liste; n = Stellungen mit Schwarz vorn nach dem Maßstab */
function nullpunkt(werte, vorn) {
  const n = vorn.filter(v => v > 0).length, s = [...werte].sort((a, b) => b - a);
  if (!s.every(Number.isFinite) || n < 1 || n >= s.length) throw new Error(`Nullpunkt nicht bestimmbar (${n} von ${s.length} mit Schwarz vorn)`);
  return (s[n - 1] + s[n]) / 2;
}
/* Die Dosis mit der höchsten AUC, bei Gleichstand die kleinere. ergebnisse: [{g, doppelt}] bei gleicher Paarzahl, also ganzzahlig verglichen */
const waehleDosis = ergebnisse => [...ergebnisse].sort((a, b) => b.doppelt - a.doppelt || a.g - b.g)[0].g;
/* Mittlerer Betrag des tanh über ein Histogramm {Betrag: Anzahl} */
function mittlererBetrag(hist, teiler) {
  let s = 0, n = 0;
  for (const [v, k] of [...hist].sort((a, b) => a[0] - b[0])) { s += k * Math.tanh(v / teiler); n += k; }
  return s / n;
}
/* Teiler, bei dem der mittlere Betrag dem Ziel gleicht, auf vier Nachkommastellen gerundet */
function teiler(hist, ziel) {
  let lo = 1e-6, hi = 1e6;
  if (!(mittlererBetrag(hist, lo) > ziel && mittlererBetrag(hist, hi) < ziel)) throw new Error('Teiler nicht bestimmbar');
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (mittlererBetrag(hist, m) > ziel) lo = m; else hi = m; }
  return Number(((lo + hi) / 2).toFixed(4));
}
function histogramm(ziel, werte) { for (const v of werte) { const b = Math.abs(v); ziel.set(b, (ziel.get(b) || 0) + 1); } return ziel; }

/* ── Urteil (§6) ────────────────────────────────────────────────────────── */
/* diff und ci: Hauptmaß Kandidat minus heute. zweiter: 95-%-Intervall am zweiten Maßstab (A und C2) oder null. unter: [{name, ci95}] */
function urteil(diff, ci, zweiter = null, unter = []) {
  let u = ci[0] > 0 && diff >= MINDESTENS - 1e-12 ? 'bestanden' : ci[1] < 0 ? 'schlechter' : 'nicht bestanden';
  const widerspruch = !!zweiter && zweiter[1] < 0;
  if (u === 'bestanden' && widerspruch) u = 'widersprüchlich';
  const gemischt = unter.filter(x => x.ci95 && x.ci95[1] < 0).map(x => x.name);
  return {urteil: u, gemischt, widerspruch};
}
/* Kontrolle mit bekanntem Ausgang: heute minus ohne Übertragung in C3 */
const kontrolle = ci95 => ci95[0] > 0 ? 'heute klar besser' : ci95[1] < 0 ? 'ohne Übertragung klar besser' : 'nicht zu unterscheiden';
/* Einsatzorte eines Kandidaten. teile: {A, B, C1, C2, C3} mit dem Urteil oder null (ungültig oder noch nicht gerechnet) */
function einsatzorte(teile, kontrolleC3) {
  const u = k => teile[k] && teile[k].urteil, offen = null, c3 = u('C3') === 'bestanden' && kontrolleC3 !== 'ohne Übertragung klar besser';
  const ausschluss = ['C1', 'C2', 'C3'].some(k => ['schlechter', 'widersprüchlich'].includes(u(k)));
  const alleC = ['C1', 'C2', 'C3'].every(u);
  return {aufgabe: u('A') ? u('A') === 'bestanden' : offen, zugbewertung: u('B') ? u('B') === 'bestanden' : offen,
          rolloutEnde: ausschluss ? false : alleC ? u('C2') === 'bestanden' || c3 : offen};
}

module.exports = {ZIEHUNGEN, MINDESTENS, PAAR_AB, SKALA, DOSEN, ALPHA, ALPHA_95, ziehungen, gruppenVon, quantil, intervall, differenz, auc, mittel, treffer, paarquote, nullpunkt, waehleDosis,
                 mittlererBetrag, teiler, histogramm, urteil, kontrolle, einsatzorte};
