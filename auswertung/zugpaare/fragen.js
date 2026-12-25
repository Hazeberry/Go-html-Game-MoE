// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md): die fünf Fragen (§4) und ihre Lesarten (§5). Reine Rechnung, ohne Engine und ohne Dateien.

   Alles steht aus Sicht der Seite, die gezogen hat; nur die Ausgangsstellungen in 1b stehen aus Sicht von Schwarz.
     Entscheidung  {id, gruppe, quelle s|g|f, t (Zeitpunkt), amZug, kandidaten: [{kg, start, rang, besuche, heute, teile[6], roll[512], rollTeile[6][64]}]}
     Lage          {id, gruppe, quelle, t, schicht, kg, heute}
     Vergleich     {gruppe, quelle, t, amZug, menge B|C1, abweichung, unterschied (Zug − Favorit in Punkten, null ohne Urteil von KataGo)} */
'use strict';
const T = require('./statistik.js'), S = require('../bewertung-messlatte/statistik.js');

const PAAR_AB = S.PAAR_AB, MINDESTENS = 100, DUENN = 20, MINDESTWIRKUNG = 0.02, KURZ = 64, LANG = 512;
const KLASSEN = [['2 bis unter 5', 2, 5], ['5 bis unter 10', 5, 10], ['10 bis unter 20', 10, 20], ['ab 20', 20, Infinity], ['ab 10', 10, Infinity]];
const STUFEN = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512], BEREICHE = {'2a': [16, 64], '2b': [128, 512]};
const TEILE = ['Gefangene', 'Steine', 'eigene Freiheiten', 'gegnerische Freiheiten', 'Übertragung', 'Benson'], MESSUNGEN = ['B', 'C3'];
const ZEITEN = [80, 120, 160, 200], GEMEINSAM = [120, 160, 200], NACHAHMER = ['Abstand', 'absolutes Startgewicht', 'Kandidatenrang'];
const JE_ZELLE = 10, ZELLE_MINDESTENS = 8, KLASSE_MINDESTENS = 5;
const istSelbst = f => f.quelle === 's', treffer = d => d > 0 ? 1 : d < 0 ? 0 : 0.5, mittelwert = l => l.reduce((a, b) => a + b, 0) / l.length;
const TEILGRUPPEN = [...ZEITEN.map(t => [`Zeitpunkt ${t}`, f => f.t === t]), ['Selbstspiel', istSelbst], ['gegen GNU Go', f => f.quelle === 'g'], ['gegen Fuego', f => f.quelle === 'f']];

/* ── Vorbereiten ────────────────────────────────────────────────────────── */
/* Paare einer Entscheidung: gut ist nach KataGo der bessere, d der Unterschied in Punkten */
function paareVon(kandidaten) {
  const aus = [];
  for (let i = 0; i < kandidaten.length; i++) for (let j = i + 1; j < kandidaten.length; j++) {
    const d = kandidaten[i].kg - kandidaten[j].kg;
    if (Math.abs(d) >= PAAR_AB) aus.push(d > 0 ? {gut: i, schlecht: j, d} : {gut: j, schlecht: i, d: -d});
  }
  return aus;
}
/* Anteil richtig geordneter Paare, Gleichstand halb */
const quote = (paare, w) => paare.length ? mittelwert(paare.map(p => treffer(w[p.gut] - w[p.schlecht]))) : null;
const tanhMittel = (werte, von, bis) => { let s = 0; for (let i = von; i < bis; i++) s += Math.tanh(werte[i] / S.SKALA); return s / (bis - von); };
/* Rechnet je Entscheidung einmal aus, was mehrere Fragen brauchen. werte[Messung] = {heute, teil[t], ohne[t]}, je Kandidat eine Zahl. */
function bereite(e) {
  const k = e.kandidaten, paare = paareVon(k), je = f => TEILE.map((_, t) => k.map(c => f(c, t)));
  const B = {heute: k.map(c => c.heute), teil: je((c, t) => c.teile[t]), ohne: je((c, t) => c.heute - c.teile[t])};
  const C3 = {heute: k.map(c => tanhMittel(c.roll, 0, KURZ)), teil: je((c, t) => mittelwert(c.rollTeile[t])), ohne: je((c, t) => tanhMittel(c.rollTeile[t].map((v, i) => c.roll[i] - v), 0, KURZ))};
  return {...e, paare, start: k.map(c => c.start), werte: {B, C3}};
}
/* Ein Fall je Entscheidung mit mindestens einem passenden Paar */
const faelle = (liste, w, passt = () => true) => liste.flatMap(e => { const x = quote(e.paare.filter(passt), w(e)); return x === null ? [] : [{gruppe: e.gruppe, x}]; });
const inKlasse = ([, ab, unter]) => p => p.d >= ab && p.d < unter;

/* ── Lesarten (§5) ──────────────────────────────────────────────────────── */
/* ja und nein sind Bedingungen an Intervalle. Fehlt ein Intervall oder sind es zu wenige Fälle, ist die Aussage offen, und der Zusatz sagt warum. */
function lese(entscheidbar, intervalle, ja, nein) {
  const zusatz = [];
  if (entscheidbar < MINDESTENS) zusatz.push(`nur ${entscheidbar} entscheidbare Fälle`);
  if (intervalle.some(ci => !ci)) zusatz.push('kein Intervall');
  if (zusatz.length) return {urteil: 'offen', zusatz, entscheidbar};
  return {urteil: ja(...intervalle) ? 'trifft zu' : nein(...intervalle) ? 'trifft nicht zu' : 'offen', zusatz, entscheidbar};
}
const ci = m => m && m.ci;
/* Zuwachs gegen die Mindestwirkung; der Zusatz steht auch bei „offen“ */
function leseWirkung(entscheidbar, c) {
  const a = lese(entscheidbar, [c], ([u]) => u >= MINDESTWIRKUNG, ([, o]) => o < MINDESTWIRKUNG);
  if (!c) return a;
  const [u, o] = c;
  a.zusatz.push(u >= MINDESTWIRKUNG ? 'Mindestwirkung belegt'
    : o >= MINDESTWIRKUNG ? u > 0 ? 'Zuwachs belegt, Mindestwirkung nicht' : 'weder Zuwachs noch Mindestwirkung belegt'
    : u > 0 ? 'Zuwachs belegt, aber kleiner als die Mindestwirkung' : o < 0 ? 'Quote sinkt' : 'kein Zuwachs belegt, Mindestwirkung ausgeschlossen');
  return a;
}
const leseAnteil = (entscheidbar, c) => lese(entscheidbar, [c], ([u]) => u > 0.5, ([, o]) => o < 0.5);

/* ── Frage 1: Größe des Unterschieds ────────────────────────────────────── */
function frage1(Z, liste, lagen) {
  const aus = {aussagen: {}};
  for (const m of MESSUNGEN) {
    const roh = {};
    aus[m] = KLASSEN.map(k => {
      const passt = inKlasse(k), heute = roh[k[0]] = T.mittel(Z, faelle(liste, e => e.werte[m].heute, passt));
      return {klasse: k[0], paare: liste.reduce((s, e) => s + e.paare.filter(passt).length, 0), entscheidungen: heute.n, heute: T.fasse(heute), start: T.fasse(T.mittel(Z, faelle(liste, e => e.start, passt)))};
    });
    const gross = roh['ab 10'], klein = roh['2 bis unter 5'], d = T.fasse(T.differenz(gross, klein));
    aus[`${m} Differenz`] = d;
    aus.aussagen[`1a ${m}`] = lese(Math.min(gross.n, klein.n), [ci(T.fasse(gross)), ci(d)], (g, x) => g[0] > 0.5 && x[0] > 0, (g, x) => x[1] < 0 || g[1] < 0.5);
  }
  const s = frage1b(Z, liste, lagen);
  return {...aus, stellungen: s.klassen, aussagen: {...aus.aussagen, '1b B': s.aussage}};
}
/* Paare aus zwei Ausgangsstellungen derselben Schicht und verschiedener Gruppen */
function stellungspaare(lagen) {
  const nach = new Map(), aus = [];
  for (const l of lagen) { if (!nach.has(l.schicht)) nach.set(l.schicht, []); nach.get(l.schicht).push(l); }
  for (const s of nach.values()) for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) {
    const d = s[i].kg - s[j].kg;
    if (s[i].gruppe === s[j].gruppe || !(Math.abs(d) >= PAAR_AB)) continue;
    aus.push({a: s[i].gruppe, b: s[j].gruppe, ids: [s[i].id, s[j].id], d: Math.abs(d), t: s[i].t, selbst: istSelbst(s[i]), x: treffer(Math.sign(d) * (s[i].heute - s[j].heute))});
  }
  return aus;
}
/* Zugpaare gegen Stellungspaare: sechs Teilwerte (Zeitpunkt × Herkunft), auf beiden Seiten gleich gewichtet */
function frage1b(Z, liste, lagen) {
  const paare = stellungspaare(lagen.filter(l => GEMEINSAM.includes(l.t)));
  const klassen = KLASSEN.map(k => {
    const passt = inKlasse(k), zellen = [true, false].flatMap(selbst => GEMEINSAM.map(t => {
      const e = liste.filter(x => istSelbst(x) === selbst && x.t === t), p = paare.filter(x => x.selbst === selbst && x.t === t && passt(x)), zug = T.mittel(Z, faelle(e, x => x.werte.B.heute, passt)), stellung = T.paarMittel(Z, p);
      const abstand = e.flatMap(x => { const l = x.paare.filter(passt); return l.length ? [mittelwert(l.map(y => y.d))] : []; });
      return {name: `${selbst ? 'Selbstspiel' : 'Archiv'} ${t}`, zug, stellung, entscheidungen: zug.n, stellungen: new Set(p.flatMap(x => x.ids)).size, abstandZug: abstand.length ? mittelwert(abstand) : null, abstandStellung: p.length ? mittelwert(p.map(x => x.d)) : null};
    }));
    const genug = zellen.every(z => z.entscheidungen >= DUENN && z.stellungen >= DUENN), zug = genug ? T.gleichesMittel(zellen.map(z => z.zug)) : null, stellung = genug ? T.gleichesMittel(zellen.map(z => z.stellung)) : null;
    return {klasse: k[0], genug, entscheidungen: zellen.reduce((s, z) => s + z.entscheidungen, 0), zug: T.fasse(zug), stellung: T.fasse(stellung), differenz: genug ? T.fasse(T.differenz(zug, stellung)) : null,
            abstandZug: genug ? mittelwert(zellen.map(z => z.abstandZug)) : null, abstandStellung: genug ? mittelwert(zellen.map(z => z.abstandStellung)) : null, zellen: zellen.map(z => ({...z, zug: T.fasse(z.zug), stellung: T.fasse(z.stellung)}))};
  });
  const k = klassen.find(x => x.klasse === '10 bis unter 20'), aussage = lese(k.entscheidungen, [ci(k.differenz)], d => d[1] < 0, d => d[0] > 0);
  if (!k.genug) aussage.zusatz.push('ein Teilwert ist zu dünn besetzt');
  return {klassen, aussage};
}

/* ── Frage 2: Zahl der Rollouts ─────────────────────────────────────────── */
/* Werte eines Kandidaten in getrennten Blöcken zu je n Rollouts */
const bloecke = (roll, n) => Array.from({length: LANG / n}, (_, b) => tanhMittel(roll, b * n, (b + 1) * n));
/* Eine Entscheidung mit Paar: je Stufe die Quote im Mittel der Blöcke, dazu die Gleichheit zweier Hälften */
function kurveVon(e) {
  const aus = {}, je = n => e.kandidaten.map(k => bloecke(k.roll, n));
  for (const n of STUFEN) { const w = je(n); aus[n] = mittelwert(w[0].map((_, b) => quote(e.paare, w.map(x => x[b])))); }
  const [h, zwei] = [0, 1].map(b => je(LANG / 2).map(x => x[b]));
  aus.gleich = mittelwert(e.paare.map(p => { const x = Math.sign(h[p.gut] - h[p.schlecht]), y = Math.sign(zwei[p.gut] - zwei[p.schlecht]); return x === 0 || y === 0 ? 0.5 : x === y ? 1 : 0; }));
  return aus;
}
function frage2(Z, liste) {
  const k = liste.map(e => ({gruppe: e.gruppe, w: e.kurve})), q = Object.fromEntries(STUFEN.map(n => [n, T.mittel(Z, k.map(f => ({gruppe: f.gruppe, x: f.w[n]})))]));
  const aus = {kurve: STUFEN.map(n => ({rollouts: n, ...T.fasse(q[n])})), gleichheit: T.fasse(T.mittel(Z, k.map(f => ({gruppe: f.gruppe, x: f.w.gleich})))), zuwachs: {}, aussagen: {}};
  for (const [name, [von, bis]] of Object.entries(BEREICHE)) {
    const d = aus.zuwachs[name] = {von, bis, ...T.fasse(T.differenz(q[bis], q[von]))};
    aus.aussagen[`${name} C3`] = leseWirkung(k.length, d.ci);
  }
  return aus;
}

/* ── Frage 3: die sechs Teile ───────────────────────────────────────────── */
function teilGroessen(Z, liste, m, t) {
  const heute = T.mittel(Z, faelle(liste, e => e.werte[m].heute)), ohne = T.mittel(Z, faelle(liste, e => e.werte[m].ohne[t])), verschieden = e => e.paare.filter(p => e.werte[m].teil[t][p.gut] !== e.werte[m].teil[t][p.schlecht]).length;
  return {paare: liste.reduce((s, e) => s + verschieden(e), 0), entscheidbar: liste.filter(verschieden).length, allein: T.mittel(Z, faelle(liste, e => e.werte[m].teil[t])), ohne, differenz: T.differenz(ohne, heute)};
}
function frage3(Z, liste) {
  const aus = {aussagen: {}};
  for (const m of MESSUNGEN) aus[m] = TEILE.map((teil, t) => {
    const g = teilGroessen(Z, liste, m, t), r = {teil, paare: g.paare, entscheidbar: g.entscheidbar, allein: T.fasse(g.allein), ohne: T.fasse(g.ohne), differenz: T.fasse(g.differenz)};
    aus.aussagen[`3 ${m} ${teil}`] = lese(g.entscheidbar, [ci(r.differenz), ci(r.allein)], (d, a) => d[0] > 0 && a[1] < 0.5, d => d[1] < 0);
    return r;
  });
  return aus;
}

/* ── Frage 4: eigenes Wissen? ───────────────────────────────────────────── */
/* Paare mit verschiedenem Startgewicht. richtig: Das Startgewicht ordnet wie KataGo. folgt: 1, wenn der Bewerter ordnet wie das Startgewicht, Gleichstand 0,5.
   gewicht: jede Entscheidung zählt gleich. zelle: Zeitpunkt × Selbstspiel oder Archiv. */
function paareMitStart(liste, w) {
  const paare = [];
  let gleich = 0;
  for (const e of liste) {
    const l = [];
    for (const p of e.paare) {
      if (e.start[p.gut] === e.start[p.schlecht]) { gleich++; continue; }
      const richtig = e.start[p.gut] > e.start[p.schlecht], [hoch, tief] = richtig ? [p.gut, p.schlecht] : [p.schlecht, p.gut], v = w(e);
      l.push({e, gruppe: e.gruppe, richtig, folgt: treffer(v[hoch] - v[tief]), hoch: e.start[hoch], tief: e.start[tief], raenge: `${e.kandidaten[hoch].rang}/${e.kandidaten[tief].rang}`, zelle: 2 * ZEITEN.indexOf(e.t) + (istSelbst(e) ? 0 : 1)});
    }
    for (const x of l) { x.gewicht = 1 / l.length; paare.push(x); }
  }
  return {paare, gleich};
}
/* Setzt je Paar die Klasse (0 bis 79) und die Folgequoten der drei Nachahmer, beides fest an den Originaldaten */
function ordneEin(paare) {
  const verhaeltnis = p => p.hoch / p.tief, folgen = felder => {
    const s = new Map();
    paare.forEach((p, i) => { const f = s.get(felder[i]) || [0, 0]; f[0] += p.gewicht * p.folgt; f[1] += p.gewicht; s.set(felder[i], f); });
    return paare.map((_, i) => { const f = s.get(felder[i]); return f[0] / f[1]; });
  };
  for (const z of new Set(paare.map(p => p.zelle))) { const l = paare.filter(p => p.zelle === z), k = T.klassen(l.map(verhaeltnis), JE_ZELLE); l.forEach((p, i) => { p.klasse = z * JE_ZELLE + k[i]; }); }
  const abstand = T.klassen(paare.map(verhaeltnis), 100), hoch = T.klassen(paare.map(p => p.hoch), 10), tief = T.klassen(paare.map(p => p.tief), 10);
  const n = [folgen(abstand), folgen(hoch.map((h, i) => 10 * h + tief[i])), folgen(paare.map(p => p.raenge))];
  paare.forEach((p, i) => { p.nachahmer = n.map(l => l[i]); });
}
/* Besetzt ist eine Klasse mit mindestens 5 Entscheidungen je Seite */
function besetzteKlassen(paare) {
  const s = new Map();
  for (const p of paare) { if (!s.has(p.klasse)) s.set(p.klasse, [new Set(), new Set()]); s.get(p.klasse)[p.richtig ? 0 : 1].add(p.e.id); }
  return [...s].filter(([, [r, f]]) => r.size >= KLASSE_MINDESTENS && f.size >= KLASSE_MINDESTENS).map(([k]) => k).sort((a, b) => a - b);
}
/* Verlangt sind je Zelle 8 von 10 Klassen und zusammen 90 %, bei allen 80 also 72 */
const reicht = (jeZelle, zellen) => zellen.every(z => jeZelle[z] >= ZELLE_MINDESTENS) && 10 * zellen.reduce((s, z) => s + jeZelle[z], 0) >= 9 * JE_ZELLE * zellen.length;
/* J als Mittel der besetzten Klassen für den Bewerter und die Nachahmer, mit denselben Paaren, Klassen und Ziehungen. zellen: die verlangten Zellen. */
function jotInKlassen(Z, paare, zellen, mitNachahmern = true) {
  const besetzt = besetzteKlassen(paare), drin = new Set(besetzt), folgen = p => mitNachahmern ? [p.folgt, ...p.nachahmer] : [p.folgt], breite = mitNachahmern ? 1 + NACHAHMER.length : 1;
  /* je Klasse und Gruppe: Gewicht und gewichtetes Folgen, getrennt nach richtigem und falschem Startgewicht */
  const klassen = new Map(besetzt.map(k => [k, new Map()]));
  for (const p of paare) {
    if (!drin.has(p.klasse)) continue;
    const m = klassen.get(p.klasse), s = Z.spalte.get(p.gruppe);
    if (s === undefined) throw new T.WerkzeugFehler(`Regel 10: Gruppe ${p.gruppe} ist nicht in den Ziehungen`);
    if (!m.has(s)) m.set(s, new Float64Array(2 * (breite + 1)));
    const l = m.get(s), ab = p.richtig ? 0 : breite + 1;
    l[ab] += p.gewicht; folgen(p).forEach((h, i) => { l[ab + 1 + i] += p.gewicht * T.endlich(h, 'Folgequote'); });
  }
  const flach = besetzt.map(k => { const m = [...klassen.get(k)]; return {zelle: Math.floor(k / JE_ZELLE), spalten: Int32Array.from(m, x => x[0]), werte: Float64Array.from(m.flatMap(x => [...x[1]]))}; });
  const einmal = (gewicht, aus) => {
    const jeZelle = {}, summe = new Float64Array(breite), a = new Float64Array(2 * (breite + 1));
    let n = 0;
    for (const z of zellen) jeZelle[z] = 0;
    for (const k of flach) {
      a.fill(0);
      for (let i = 0; i < k.spalten.length; i++) { const g = gewicht(k.spalten[i]); if (g) for (let j = 0; j < a.length; j++) a[j] += g * k.werte[i * a.length + j]; }
      if (!(a[0] > 0 && a[breite + 1] > 0)) continue;
      n++; jeZelle[k.zelle]++;
      for (let b = 0; b < breite; b++) summe[b] += a[1 + b] / a[0] - a[breite + 2 + b] / a[breite + 1];
    }
    const ok = reicht(jeZelle, zellen);
    for (let b = 0; b < breite; b++) aus(b, n ? summe[b] / n : null, ok);
    return ok;
  };
  const masse = Array.from({length: breite}, () => ({n: paare.length, wert: null, ziehung: new Float64Array(Z.n)})), genug = einmal(() => 1, (b, v) => { masse[b].wert = v; });
  for (let z = 0; z < Z.n; z++) { const ab = z * Z.breite; einmal(s => Z.zahl[ab + s], (b, v, ok) => { masse[b].ziehung[z] = ok ? T.endlich(v, 'J einer Ziehung') : NaN; }); }
  return {masse, besetzt, genug, unbesetzt: zellen.flatMap(z => Array.from({length: JE_ZELLE}, (_, i) => z * JE_ZELLE + i)).filter(k => !drin.has(k))};
}
const ALLE_ZELLEN = Array.from({length: 2 * ZEITEN.length}, (_, i) => i);
const nameKlasse = k => `Zeitpunkt ${ZEITEN[Math.floor(k / JE_ZELLE / 2)]} ${Math.floor(k / JE_ZELLE) % 2 ? 'Archiv' : 'Selbstspiel'}, Klasse ${k % JE_ZELLE + 1}`;
function lese4(genug, plus, minus) {
  if (!genug) return {urteil: 'offen', zusatz: ['zu viele Klassen unbesetzt']};
  if (!plus || !minus) return {urteil: 'offen', zusatz: ['kein Intervall']};
  return plus[0] > 0 ? {urteil: 'trifft zu', zusatz: ['gleichgerichtet']} : minus[1] < 0 ? {urteil: 'trifft zu', zusatz: ['umgekehrt']} : {urteil: 'offen', zusatz: []};
}
function frage4(Z, liste) {
  const aus = {aussagen: {}};
  for (const m of MESSUNGEN) {
    const {paare, gleich} = paareMitStart(liste, e => e.werte[m].heute);
    ordneEin(paare);
    const j = jotInKlassen(Z, paare, ALLE_ZELLEN), [selbst, ...nach] = j.masse;
    /* der größte und der kleinste Nachahmer werden in jeder Ziehung neu bestimmt */
    const plus = T.fasse(T.verrechne(j.masse, (x, ...n) => x - Math.max(0, ...n))), minus = T.fasse(T.verrechne(j.masse, (x, ...n) => x - Math.min(0, ...n)));
    const seite = richtig => T.verhaeltnis(Z, paare.filter(p => p.richtig === richtig).map(p => ({gruppe: p.gruppe, zaehler: p.gewicht * (richtig ? p.folgt : 1 - p.folgt), nenner: p.gewicht}))), r = seite(true), w = seite(false);
    aus[m] = {paare: paare.length, gleichesStartgewicht: gleich, r: T.fasse(r), w: T.fasse(w), ohneKlassen: T.fasse(T.verrechne([r, w], (x, y) => x + y - 1)), J: T.fasse(selbst), nachahmer: nach.map((n, i) => ({name: NACHAHMER[i], ...T.fasse(n)})), plus, minus,
              klassen: j.besetzt.length, unbesetzt: j.unbesetzt.map(nameKlasse), genug: j.genug};
    aus.aussagen[`4 ${m}`] = lese4(j.genug, plus.ci, minus.ci);
    aus[m].paarliste = paare;       /* für die Aufschlüsselung, kommt nicht ins Ergebnis */
  }
  return aus;
}

/* ── Frage 5: die Suche ─────────────────────────────────────────────────── */
/* Fälle aus 5a: nur Abweichungen mit Urteil. Entscheidbar sind besser und schlechter. */
const besser = f => f.unterschied >= PAAR_AB, schlechter = f => f.unterschied <= -PAAR_AB, mitUrteil = f => f.abweichung && f.unterschied !== null;
const entscheidbare = l => l.filter(f => mitUrteil(f) && (besser(f) || schlechter(f)));
const anteilBesser = (Z, l) => T.mittel(Z, entscheidbare(l).map(f => ({gruppe: f.gruppe, x: besser(f) ? 1 : 0})));
function auswertung5a(Z, l) {
  const u = l.filter(mitUrteil), punkte = u.map(f => ({gruppe: f.gruppe, x: f.unterschied})), anteil = T.fasse(anteilBesser(Z, l)), mittel = T.fasse(T.mittel(Z, punkte)), n = f => u.filter(f).length;
  return {entscheidungen: l.length, abweichungen: l.filter(f => f.abweichung).length, ohneUrteil: l.filter(f => f.abweichung && f.unterschied === null).length, besser: n(besser), schlechter: n(schlechter), aehnlich: n(f => !besser(f) && !schlechter(f)),
          entscheidbar: anteil.n, anteil, mittel, median: T.fasse(T.median(Z, punkte)), gegenlaeufig: anteil.wert !== null && (anteil.wert - 0.5) * mittel.wert < 0};
}
const SPLITS = [['B', f => f.menge === 'B', 'zusätzliches C1', f => f.menge === 'C1'], ['Selbstspiel', istSelbst, 'Archiv', f => !istSelbst(f)], ['Schwarz am Zug', f => f.amZug === 1, 'Weiß am Zug', f => f.amZug === 2], ['bis Zeitpunkt 200', f => f.t <= 200, 'ab Zeitpunkt 240', f => f.t >= 240]];
/* Wirkung eines Teils auf Aussage 5a (Tabelle in §4). Ein fehlendes Intervall ist nie eine Zustimmung. */
function einwand(n, teil, gesamt) {
  if (n < DUENN) return 'nicht geprüft';
  if (!teil) return 'nicht prüfbar';
  const gegen = gesamt && (gesamt[0] > 0.5 && teil[1] < 0.5 || gesamt[1] < 0.5 && teil[0] > 0.5);
  return gegen ? 'uneinheitlich' : 'kein Einwand';
}
function lese5a(gesamt, teile) {
  const a = leseAnteil(gesamt.entscheidbar, gesamt.anteil.ci);
  for (const veto of ['uneinheitlich', 'nicht prüfbar']) {
    const l = teile.filter(t => t.einwand === veto);
    if (l.length) { a.urteil = 'offen'; a.zusatz.push(`${veto}: ${l.map(t => t.name + (veto === 'nicht prüfbar' ? ` (${t.anteil.ungueltig} ungültige Ziehungen)` : '')).join(', ')}`); }
  }
  const ohne = teile.filter(t => t.einwand === 'nicht geprüft');
  if (ohne.length) a.zusatz.push(`nicht geprüft: ${ohne.map(t => `${t.name} (${t.entscheidbar})`).join(', ')}`);
  return a;
}
/* Anteil an den gemeinsamen Zeitpunkten, Selbstspiel und Archiv gleich gewichtet; null, wenn ein Teil zu dünn ist */
function anGemeinsamen(Z, l) {
  const teile = [l.filter(f => istSelbst(f) && GEMEINSAM.includes(f.t)), l.filter(f => !istSelbst(f) && ZEITEN.includes(f.t))].map(x => anteilBesser(Z, x));
  return {n: teile.map(t => t.n), mass: teile.every(t => t.n >= DUENN) ? T.gleichesMittel(teile) : null};
}
function frage5a(Z, vergleiche) {
  const menge = m => vergleiche.filter(f => f.menge === m), auswertungen = {B: auswertung5a(Z, menge('B')), 'zusätzliches C1': auswertung5a(Z, menge('C1')), gesamt: auswertung5a(Z, vergleiche)}, gesamt = auswertungen.gesamt, teile = [], unterschiede = [];
  for (const [a, inA, b, inB] of SPLITS) {
    const masse = [[a, inA], [b, inB]].map(([name, f]) => { const m = anteilBesser(Z, vergleiche.filter(f)), anteil = T.fasse(m); teile.push({name, entscheidbar: m.n, anteil, einwand: einwand(m.n, anteil.ci, gesamt.anteil.ci)}); return m; });
    unterschiede.push({name: `${a} − ${b}`, n: masse.map(m => m.n), differenz: masse.every(m => m.n >= DUENN) ? T.fasse(T.differenz(...masse)) : null});
  }
  const g = ['B', 'C1'].map(m => anGemeinsamen(Z, menge(m))), da = g.every(x => x.mass);
  return {auswertungen, teile, unterschiede, gemeinsam: {n: g.map(x => x.n), B: da ? T.fasse(g[0].mass) : null, C1: da ? T.fasse(g[1].mass) : null, differenz: da ? T.fasse(T.differenz(g[0].mass, g[1].mass)) : null}, aussagen: {'5a': lese5a(gesamt, teile)}};
}
/* 5b: Paare unter den gelosten Kandidaten, in denen der mit dem kleineren Startgewicht mehr Besuche hat */
const umgedreht = e => e.paare.filter(p => { const [a, b] = [e.kandidaten[p.gut], e.kandidaten[p.schlecht]]; return (a.start - b.start) * (a.besuche - b.besuche) < 0; });
const faelle5b = liste => liste.flatMap(e => { const l = umgedreht(e); return l.length ? [{gruppe: e.gruppe, x: mittelwert(l.map(p => e.kandidaten[p.gut].besuche > e.kandidaten[p.schlecht].besuche ? 1 : 0))}] : []; });
function frage5b(Z, liste) {
  const m = T.mittel(Z, faelle5b(liste)), anteil = T.fasse(m);
  return {paare: liste.reduce((s, e) => s + umgedreht(e).length, 0), entscheidungen: m.n, anteil, aussagen: {'5b': leseAnteil(m.n, anteil.ci)}};
}

/* ── Aufschlüsselung (§4), nur beschreibend ─────────────────────────────── */
/* Unter 20 entscheidbaren Fällen steht nur die Anzahl da */
const knapp = (n, f) => n < DUENN ? {n, zuWenige: true} : f();
function aufschluesselung(Z, liste, vergleiche, f4) {
  const aus = {paare: [], teile: [], fuenfA: []};
  for (const [name, hat] of TEILGRUPPEN) {
    const l = liste.filter(hat), z = {name};
    for (const m of MESSUNGEN) {
      z[m] = knapp(l.length, () => T.fasse(T.mittel(Z, faelle(l, e => e.werte[m].heute))));
      const p = f4[m].paarliste.filter(x => hat(x.e)), n = new Set(p.map(x => x.e.id)).size;
      z[`J ${m}`] = knapp(n, () => { const j = jotInKlassen(Z, p, [...new Set(p.map(x => x.zelle))].sort((a, b) => a - b), false); return j.genug ? {...T.fasse(j.masse[0]), klassen: j.besetzt.length} : {n, zuDuenn: true, klassen: j.besetzt.length}; });
    }
    z.start = knapp(l.length, () => T.fasse(T.mittel(Z, faelle(l, e => e.start))));
    z.gleichheit = knapp(l.length, () => T.fasse(T.mittel(Z, l.map(e => ({gruppe: e.gruppe, x: e.kurve.gleich})))));
    const b = faelle5b(l); z['5b'] = knapp(b.length, () => T.fasse(T.mittel(Z, b)));
    aus.paare.push(z);
    aus.teile.push({name, ...Object.fromEntries(MESSUNGEN.map(m => [m, TEILE.map((_, t) => { const g = teilGroessen(Z, l, m, t); return knapp(g.entscheidbar, () => T.fasse(g.differenz)); })]))});
  }
  const fuenf = [...[80, 100, 120, 160, 200, 240, 280].map(t => [`Zeitpunkt ${t}`, f => f.t === t]), ...TEILGRUPPEN.slice(ZEITEN.length), ['Schwarz am Zug', f => f.amZug === 1], ['Weiß am Zug', f => f.amZug === 2]];
  for (const [name, hat] of fuenf) { const l = vergleiche.filter(hat), n = entscheidbare(l).length; aus.fuenfA.push({name, entscheidungen: l.length, abweichungen: l.filter(f => f.abweichung).length, ...knapp(n, () => T.fasse(anteilBesser(Z, l)))}); }
  return aus;
}

/* ── Alles zusammen ─────────────────────────────────────────────────────── */
/* entscheidungen: die mit mindestens einem Paar. gruppen: alle, aus denen gezogen wird (§4). */
function werteAus({entscheidungen, lagen, vergleiche, gruppen}, ziehungen) {
  const Z = T.ziehe(gruppen, ziehungen), liste = entscheidungen.map(e => { const b = bereite(e); return {...b, kurve: kurveVon(b)}; });
  if (liste.some(e => !e.paare.length)) throw new Error('Entscheidung ohne Paar');
  const f = {frage1: frage1(Z, liste, lagen), frage2: frage2(Z, liste), frage3: frage3(Z, liste), frage4: frage4(Z, liste), frage5a: frage5a(Z, vergleiche), frage5b: frage5b(Z, liste)};
  const gesamt = {heute: Object.fromEntries(MESSUNGEN.map(m => [m, T.fasse(T.mittel(Z, faelle(liste, e => e.werte[m].heute)))])), start: T.fasse(T.mittel(Z, faelle(liste, e => e.start)))};
  const auf = aufschluesselung(Z, liste, vergleiche, f.frage4), aussagen = Object.assign({}, ...Object.values(f).map(x => x.aussagen));
  for (const m of MESSUNGEN) delete f.frage4[m].paarliste;
  for (const x of Object.values(f)) delete x.aussagen;
  return {aussagen, gesamt, ...f, aufschluesselung: auf};
}

module.exports = {PAAR_AB, MINDESTENS, DUENN, MINDESTWIRKUNG, KURZ, LANG, KLASSEN, STUFEN, BEREICHE, TEILE, MESSUNGEN, ZEITEN, NACHAHMER, TEILGRUPPEN, SPLITS, paareVon, quote, tanhMittel, bereite, stellungspaare, bloecke, kurveVon, lese, leseWirkung,
                 leseAnteil, lese4, einwand, lese5a, paareMitStart, ordneEin, besetzteKlassen, jotInKlassen, umgedreht, frage1, frage2, frage3, frage4, frage5a, frage5b, werteAus};
