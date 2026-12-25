// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md): Bootstrap-Regeln aus §4. Reine Rechnung.

   Eine Größe (Mass) ist {n, wert, ziehung}: n Fälle, wert an den Originaldaten (null ohne Fall), ziehung je Ziehung ein Wert. NaN in ziehung heißt genau eines:
   Diese Ziehung ist für diese Größe ungültig, weil ihr die Fälle fehlen. Jeder andere nicht endliche Wert ist ein WerkzeugFehler und macht den Lauf ungültig. */
'use strict';
const S = require('../bewertung-messlatte/statistik.js');

class WerkzeugFehler extends Error {}
const endlich = (v, wo) => { if (!Number.isFinite(v)) throw new WerkzeugFehler(`Regel 10: ${wo} ist nicht endlich`); return v; };

/* Alle Größen aller Fragen benutzen dieselben Ziehungen: ganze Gruppen, Selbstspiel und Archiv getrennt, je so viele, wie es gibt */
function ziehe(gruppen, n) {
  const l = [...new Set(gruppen)].sort();
  return S.ziehungen([['zugpaare/selbstspiel', 's'], ['zugpaare/archiv', 'a']].map(([name, a]) => ({name, gruppen: l.filter(g => g[0] === a)})).filter(q => q.gruppen.length), n);
}
function spalte(Z, gruppe) { const s = Z.spalte.get(gruppe); if (s === undefined) throw new WerkzeugFehler(`Regel 10: Gruppe ${gruppe} ist nicht in den Ziehungen`); return s; }

/* Σ zaehler / Σ nenner, jeder Fall so oft, wie seine Gruppe gezogen ist. faelle: [{gruppe, zaehler, nenner}] */
function verhaeltnis(Z, faelle) {
  const a = new Float64Array(Z.breite), b = new Float64Array(Z.breite), ziehung = new Float64Array(Z.n);
  let A = 0, B = 0;
  for (const f of faelle) { const s = spalte(Z, f.gruppe); a[s] += endlich(f.zaehler, 'Zähler'); b[s] += endlich(f.nenner, 'Nenner'); A += f.zaehler; B += f.nenner; }
  const belegt = Int32Array.from([...b.keys()].filter(s => b[s] > 0));
  for (let z = 0, ab = 0; z < Z.n; z++, ab += Z.breite) {
    let x = 0, y = 0;
    for (const s of belegt) { const g = Z.zahl[ab + s]; x += g * a[s]; y += g * b[s]; }
    ziehung[z] = y > 0 ? endlich(x / y, 'Quote einer Ziehung') : NaN;
  }
  return {n: faelle.length, wert: B > 0 ? A / B : null, ziehung};
}
/* Mittel über Fälle [{gruppe, x}], jeder Fall gleich viel */
const mittel = (Z, faelle) => verhaeltnis(Z, faelle.map(f => ({gruppe: f.gruppe, zaehler: f.x, nenner: 1})));
/* Mittel über Paare aus zwei Gruppen [{a, b, x}]; ein Paar zählt so oft, wie beide Seiten zusammen gezogen sind */
function paarMittel(Z, paare) {
  const n = paare.length, a = Int32Array.from(paare, p => spalte(Z, p.a)), b = Int32Array.from(paare, p => spalte(Z, p.b)), x = Float64Array.from(paare, p => endlich(p.x, 'Paarwert')), ziehung = new Float64Array(Z.n);
  for (let z = 0, ab = 0; z < Z.n; z++, ab += Z.breite) {
    let s = 0, m = 0;
    for (let i = 0; i < n; i++) { const g = Z.zahl[ab + a[i]] * Z.zahl[ab + b[i]]; s += g * x[i]; m += g; }
    ziehung[z] = m > 0 ? endlich(s / m, 'Paarquote einer Ziehung') : NaN;
  }
  return {n, wert: n ? x.reduce((p, q) => p + q, 0) / n : null, ziehung};
}
/* Median über Fälle [{gruppe, x}], in der Ziehung über die mehrfach gezählten Fälle */
function median(Z, faelle) {
  const l = [...faelle].sort((p, q) => endlich(p.x, 'Wert') - endlich(q.x, 'Wert')), s = Int32Array.from(l, f => spalte(Z, f.gruppe)), ziehung = new Float64Array(Z.n);
  const mitte = gewicht => {
    let n = 0; for (let i = 0; i < l.length; i++) n += gewicht(i);
    if (!n) return NaN;
    let bis = 0, unten = null;
    for (let i = 0; i < l.length; i++) {
      bis += gewicht(i);
      if (unten === null && bis >= Math.floor((n + 1) / 2)) unten = l[i].x;
      if (bis >= Math.floor(n / 2) + 1) return (unten + l[i].x) / 2;
    }
    throw new WerkzeugFehler('Regel 10: Median nicht bestimmbar');
  };
  for (let z = 0; z < Z.n; z++) ziehung[z] = mitte(i => Z.zahl[z * Z.breite + s[i]]);
  return {n: l.length, wert: l.length ? mitte(() => 1) : null, ziehung};
}
/* Verrechnet mehrere Größen je Ziehung. Fehlt eine, ist die Ziehung ungültig. */
function verrechne(masse, f, n = Math.min(...masse.map(m => m.n))) {
  const ziehung = new Float64Array(masse[0].ziehung.length), w = new Array(masse.length);
  for (let z = 0; z < ziehung.length; z++) {
    let da = true;
    for (let i = 0; i < w.length; i++) { w[i] = masse[i].ziehung[z]; if (Number.isNaN(w[i])) da = false; }
    ziehung[z] = da ? endlich(f(...w), 'verrechnete Größe') : NaN;
  }
  return {n, wert: masse.some(m => m.wert === null) ? null : endlich(f(...masse.map(m => m.wert)), 'verrechnete Größe'), ziehung};
}
const differenz = (a, b) => verrechne([a, b], (x, y) => x - y);
const gleichesMittel = masse => verrechne(masse, (...w) => w.reduce((a, b) => a + b, 0) / w.length, masse.reduce((s, m) => s + m.n, 0));

/* 95-%-Intervall aus allen Ziehungen. Ungültige zählen gegen jede Aussage: unten als kleinster, oben als größter Wert. Sind es 2,5 % oder mehr, gibt es keines. */
function intervall(ziehung) {
  let ungueltig = 0;
  for (const v of ziehung) if (Number.isNaN(v)) ungueltig++; else endlich(v, 'Ziehung');
  if (ungueltig * 40 >= ziehung.length) return {ci: null, ungueltig};
  const reihe = ersatz => Float64Array.from(ziehung, v => Number.isNaN(v) ? ersatz : v).sort();
  return {ci: [S.quantil(reihe(-Infinity), 0.025), S.quantil(reihe(Infinity), 0.975)], ungueltig};
}
/* Größe für Ergebnis und Bericht, ohne die Ziehungen */
const fasse = m => m === null ? null : {n: m.n, wert: m.wert, ...(m.wert === null ? {ci: null, ungueltig: m.ziehung.length} : intervall(m.ziehung))};

/* Klasse 0 bis k − 1 nach dem Anteil der kleineren Werte: gleich große Klassen, gleiche Werte immer in derselben */
function klassen(werte, k) {
  const n = werte.length, ordnung = Array.from({length: n}, (_, i) => i).sort((a, b) => werte[a] - werte[b]), aus = new Int32Array(n);
  let erster = 0;
  ordnung.forEach((i, r) => { if (r && werte[i] !== werte[ordnung[r - 1]]) erster = r; aus[i] = Math.floor(k * erster / n); });
  return aus;
}

module.exports = {WerkzeugFehler, endlich, ziehe, verhaeltnis, mittel, paarMittel, median, verrechne, differenz, gleichesMittel, intervall, fasse, klassen};
