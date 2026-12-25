// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten (docs/eigene-freiheiten-vorabfestlegung.md §4, §5): die drei Fragen, das Sicherheitskriterium, die Folgen und alles Beschreibende. Reine
   Rechnung, ohne Engine und ohne Dateien.

   Alles steht aus Sicht der Seite, die zieht.
     Entscheidung  {id, gruppe, quelle s|g|f, t (Zeitpunkt), amZug, kandidaten: [{kg, ketten, nach, roll}]}
     kg            Vorsprung nach KataGo in Punkten, NaN ohne Urteil; ketten: angrenzende eigene Ketten VOR dem Zug, nur bei Zug 200
     nach          das Brett direkt nach dem Zug (Messung B): {heute, teile[6], einmal[2]}
     roll          die 64 Endstellungen (Messung C3): {heute[64], teile[6][64], einmal[2][64]}
   heute ist der Wert vor dem tanh, teile sind seine sechs Summanden. einmal zählt die verschiedenen freien Punkte neben eigenen und neben gegnerischen Steinen. */
'use strict';
const M = require('../bewertung-messlatte/material.js'), S = require('../bewertung-messlatte/statistik.js');
const F = require('../zugpaare/fragen.js'), T = require('../zugpaare/statistik.js');
const Z = require('./zugarten.js'), R = require('./bewerter.js'), P = require('./plan.js');

const MESSUNGEN = ['C3', 'B'], EIGENE = F.TEILE.indexOf('eigene Freiheiten'), GEGNERISCHE = F.TEILE.indexOf('gegnerische Freiheiten');
/* Punkte je Freiheit in evaluateBoard */
const GEWICHT = 3, BEWERTER = [...Object.keys(R.BEWERTER), 'einmal'];

/* ── „Einmal gezählt“ (§4, §6) ──────────────────────────────────────────── */
function freiePunkte(brett, farbe) {
  let n = 0;
  for (let i = 0; i < M.N; i++) if (!brett[i] && M.NACHBARN[i].some(j => brett[j] === farbe)) n++;
  return n;
}
const einmal = (brett, seite) => [freiePunkte(brett, seite), freiePunkte(brett, 3 - seite)];
/* Ersetzt werden nur die beiden Freiheitsteile. Übertragung und Benson bleiben wie heute, das Niveau wird nicht ausgeglichen. */
const einmalWert = (x, eigene, gegnerische, frei, freiGegner) => x - eigene - gegnerische + GEWICHT * (frei - freiGegner);

/* ── Eine Entscheidung vorbereiten ──────────────────────────────────────── */
/* saetze: je Kandidat {heute[], teile[6][], einmal[2][]}. Rückgabe {vorher: Mittel vor dem tanh, q: je Bewerter ein Q je Kandidat, ordnung: wonach die Paare
   geordnet werden}. In B sind das die Werte selbst: Der tanh ändert an der Ordnung nichts, könnte aber gerundet zwei große Werte gleich machen. */
function werte(saetze, messung) {
  const w = R.bewerte(saetze.map(s => ({x: s.heute, L: s.teile[EIGENE]}))), vorTanh = b => saetze.map(s => s.heute.map((x, i) => b === 'einmal' ? einmalWert(x, s.teile[EIGENE][i], s.teile[GEGNERISCHE][i], s.einmal[0][i], s.einmal[1][i]) : R.BEWERTER[b](x, s.teile[EIGENE][i], w.c)));
  const q = {...w.q, einmal: vorTanh('einmal').map(v => F.tanhMittel(v, 0, v.length))}, ordnung = messung === 'B' ? Object.fromEntries(BEWERTER.map(b => [b, vorTanh(b).map(v => v[0])])) : q;
  return {vorher: w.vorher, q, ordnung: {...ordnung, teil: saetze.map(s => R.mittelwert(s.teile[EIGENE]))}};
}
/* Dazu die Paare nach KataGo. Zugarten gibt es nur bei Zug 200 (§4 Frage 3): art nennt dort die Arten eines Paars, bessererVerbindet sagt, ob der nach KataGo
   bessere Zug verbindet. */
function bereite(e) {
  const k = e.kandidaten, arten = e.t === P.SPAET ? k.map(c => Z.zugart(c.ketten)) : null;
  const paare = F.paareVon(k).map(p => arten ? {...p, art: Z.paarart(arten[p.gut], arten[p.schlecht]), bessererVerbindet: arten[p.gut] === 'verbindend'} : p);
  const B = k.map(c => ({heute: [c.nach.heute], teile: c.nach.teile.map(x => [x]), einmal: c.nach.einmal.map(x => [x])}));
  return {id: e.id, partie: e.partie, gruppe: e.gruppe, quelle: e.quelle, t: e.t, amZug: e.amZug, arten, paare, werte: {C3: werte(k.map(c => c.roll), 'C3'), B: werte(B, 'B')}};
}
const treffer = (w, p) => { const d = w[p.gut] - w[p.schlecht]; return d > 0 ? 1 : d < 0 ? 0 : 0.5; };
/* Treffer mit a minus Treffer mit b, summiert über Paare. Das sind halbe Zahlen, die Summe ist deshalb genau. */
const summe = (w, paare, a, b = 'heute') => paare.reduce((s, p) => s + treffer(w[a], p) - treffer(w[b], p), 0);

/* ── Intervalle (§5) ────────────────────────────────────────────────────── */
/* Ungültige Ziehungen zählen gegen jede Aussage: unten als kleinster, oben als größter Wert. Ab 1/40 davon (bei 97,5 % ab 1/80) gibt es kein Intervall. */
const TEILER = {95: 40, 97.5: 80};
function intervall(ziehung, niveau) {
  const teiler = TEILER[niveau], reihe = ersatz => Float64Array.from(ziehung, v => Number.isNaN(v) ? ersatz : v).sort();
  let ungueltig = 0;
  for (const v of ziehung) if (Number.isNaN(v)) ungueltig++; else T.endlich(v, 'Ziehung');
  return {ci: ungueltig * teiler >= ziehung.length ? null : [S.quantil(reihe(-Infinity), 1 / teiler), S.quantil(reihe(Infinity), 1 - 1 / teiler)], ungueltig};
}
const fasse = (m, niveau = 95) => ({n: m.n, wert: m.wert, niveau, ...(m.wert === null ? {ci: null, ungueltig: m.ziehung.length} : intervall(m.ziehung, niveau))});

/* ── Alle Größen einer Messung ──────────────────────────────────────────── */
const istV = p => Z.istV(p.art), istR = p => !istV(p), hatArt = art => p => p.art === art, alle = () => true;
/* Frage 3 und ihre zwei Gegenproben: erste Gruppe gegen Gegenstück */
const VERGLEICHE = {K: [istV, istR], K_verb: [hatArt('verbindend gegen angeschlossen'), hatArt('gleiche Art')], K_lose: [hatArt('angeschlossen gegen lose'), hatArt('gleiche Art')]};
const TEILGRUPPEN = [...P.QUELLEN.map(q => [P.HERKUNFT[q], e => e.quelle === q]), ['Schwarz am Zug', e => e.amZug === 1], ['Weiß am Zug', e => e.amZug === 2]];
const BEITRAG = 1e-12;
/* liste: vorbereitete Entscheidungen. ziehungen: für alle Größen dieselben. */
function groessen(liste, messung, ziehungen) {
  const mitPaar = liste.filter(e => e.paare.length), je = t => mitPaar.filter(e => e.t === t), spaet = je(P.SPAET), w = e => e.werte[messung].ordnung;
  const mittel = (l, f) => T.mittel(ziehungen, l.map(e => ({gruppe: e.gruppe, x: f(e)})));
  /* D über die passenden Paare, je Entscheidung erst der Anteil, dann das Mittel über Entscheidungen mit mindestens einem solchen Paar */
  const anteil = (e, b, passt) => { const l = e.paare.filter(passt); return summe(w(e), l, b) / l.length; }, D = (l, b, passt = alle) => mittel(l.filter(e => e.paare.some(passt)), e => anteil(e, b, passt));
  const zeiten = P.ZEITEN.map(t => {
    const l = je(t), d = Object.fromEntries(BEWERTER.filter(b => b !== 'heute').map(b => [b, D(l, b)])), quote = b => fasse(mittel(l, e => F.quote(e.paare, w(e)[b])));
    return {masse: d, zeile: {t, entscheidungen: l.length, paare: l.reduce((s, e) => s + e.paare.length, 0), heute: quote('heute'), teil: quote('teil'), ...Object.fromEntries(Object.entries(d).map(([b, m]) => [b, fasse(m)])), rest: fasse(T.differenz(d.weggelassen, d.verschoben)),
                             niveau: Object.fromEntries(BEWERTER.map(b => [b, l.length ? R.mittelwert(l.map(e => R.mittelwert(e.werte[messung].q[b]))) : null]))}};
  });
  const d = t => zeiten[P.ZEITEN.indexOf(t)].masse.ersetzt, d200 = d(P.SPAET), frueher = P.FRUEHER.map(d);
  /* K und D der ersten Gruppe an denselben gemeinsamen Entscheidungen, also denen mit mindestens einem Paar aus jeder der beiden Gruppen */
  const vergleiche = b => Object.fromEntries(Object.entries(VERGLEICHE).map(([name, [erste, gegen]]) => {
    const l = spaet.filter(e => e.paare.some(erste) && e.paare.some(gegen));
    return [name, {K: fasse(mittel(l, e => anteil(e, b, erste) - anteil(e, b, gegen)), 97.5), D: fasse(D(l, b, erste), 97.5)}];
  }));
  const beitraege = Z.PAARARTEN.map(art => ({art, m: mittel(spaet, e => summe(w(e), e.paare.filter(hatArt(art)), 'ersetzt') / e.paare.length)}));
  if (spaet.length && !(Math.abs(beitraege.reduce((s, b) => s + b.m.wert, 0) - d200.wert) <= BEITRAG)) throw new T.WerkzeugFehler(`Regel 9: die vier Beiträge ergeben in ${messung} nicht D bei Zug ${P.SPAET}`);
  const teile = {V: istV, R: istR, 'V⁺': p => istV(p) && p.bessererVerbindet, 'V⁻': p => istV(p) && !p.bessererVerbindet};
  return {zeiten: zeiten.map(z => z.zeile), frage2: fasse(T.verrechne([d200, ...frueher], (x, a, b, c) => x - (a + b + c) / 3), 97.5), gesamt: fasse(T.gleichesMittel([...frueher, d200])), vergleiche: vergleiche('ersetzt'), einmal: vergleiche('einmal').K,
          beitraege: beitraege.map(({art, m}) => ({art, ...fasse(m)})), teile: Object.fromEntries(Object.entries(teile).map(([name, passt]) => [name, fasse(D(spaet, 'ersetzt', passt))])),
          teilgruppen: P.ZEITEN.flatMap(t => TEILGRUPPEN.map(([name, passt]) => ({t, name, ...fasse(D(je(t).filter(passt), 'ersetzt'))})))};
}
/* Häufigkeiten bei Zug 200, dazu: Wie oft ist in einem Paar aus V der verbindende Zug nach KataGo der bessere? */
function zugarten(liste) {
  const spaet = liste.filter(e => e.t === P.SPAET), v = spaet.flatMap(e => e.paare.filter(istV));
  return {...Z.zaehle(spaet.map(e => ({arten: e.arten, paare: e.paare.map(p => [p.gut, p.schlecht])}))), verbindenderBesser: {paare: v.length, besser: v.filter(p => p.bessererVerbindet).length}};
}

/* ── Lesarten (§5) ──────────────────────────────────────────────────────── */
/* RUNDUNG: Eine Grenze, die nur durch Gleitkommarechnung neben 0 oder 2 Prozentpunkten liegt, zählt als 0 oder 2 */
const WIRKUNG = 0.02, RUNDUNG = 1e-12;
const LESART = {belegt: 'trifft zu, mindestens 2 Prozentpunkte belegt', groesse: 'trifft zu, Größe offen', klein: 'trifft zu, aber kleiner als 2 Prozentpunkte', nicht: 'trifft nicht zu', offen: 'offen'};
function lesart([unten, oben]) {
  const klein = oben < WIRKUNG - RUNDUNG;
  if (unten >= WIRKUNG - RUNDUNG) return LESART.belegt;
  if (unten > RUNDUNG) return klein ? LESART.klein : LESART.groesse;
  return klein ? LESART.nicht : LESART.offen;
}
const trifftZu = a => !!a && a.lesart.startsWith('trifft zu'), ueberNull = m => m.ci[0] > RUNDUNG;
const zuWenige = (n, mindestens, was) => n < mindestens ? [`nur ${n} statt mindestens ${mindestens} ${was}`] : [];
/* gruende: was die Aussage schon vorher offen lässt */
const lese = (m, gruende) => { const g = [...gruende, ...(m.ci ? [] : ['zu viele ungültige Ziehungen, kein Intervall'])]; return {lesart: g.length ? LESART.offen : lesart(m.ci), gruende: g}; };
/* K_verb und K_lose: belegt, nicht belegt oder nicht geprüft */
const belegt = ({K, D}, mindestens) => K.n < mindestens || !K.ci || !D.ci ? 'nicht geprüft' : ueberNull(K) && ueberNull(D) ? 'belegt' : 'nicht belegt';
const ZUSATZ = {verbinden: 'Verbinden ist nicht von losen Steinen getrennt', lose: 'Auch lose Steine tragen bei', loseUngeprueft: 'Ob auch lose Steine beitragen, ist nicht geprüft'};

/* Sicherheitskriterium (§4): zu wenige Fälle heißt offen, dann entscheidet jedes vorhandene Intervall über „verletzt“, zuletzt die Untergrenze von D_ges */
function sicherheit(g, gruende) {
  const alle4 = [['D_ges', g.gesamt], ...g.zeiten.filter(z => z.t !== P.SPAET).map(z => [`D bei Zug ${z.t}`, z.ersetzt])];
  if (gruende.length) return {lesart: 'offen', gruende};
  const unter = alle4.filter(([, m]) => m.ci && m.ci[1] < -RUNDUNG), ohne = alle4.filter(([, m]) => !m.ci);
  if (unter.length) return {lesart: 'verletzt', gruende: unter.map(([name]) => `${name} liegt mit dem ganzen Intervall unter null`)};
  if (ohne.length) return {lesart: 'offen', gruende: ohne.map(([name]) => `${name}: zu viele ungültige Ziehungen, kein Intervall`)};
  return g.gesamt.ci[0] > RUNDUNG - WIRKUNG ? {lesart: 'erfüllt', gruende: []} : {lesart: 'offen', gruende: ['die Untergrenze von D_ges liegt nicht über −2']};
}
/* g: Größen in C3. Frage 2 und 3 werden nur beurteilt, wenn Frage 1 zutrifft, sonst steht dort null. */
function urteile(g, mindestens = P.KONFIG.mindestens) {
  const mitPaar = t => g.zeiten.find(z => z.t === t), an = (t, n) => zuWenige(mitPaar(t).entscheidungen, n, `Entscheidungen mit Paar bei Zug ${t}`), spaet = an(P.SPAET, mindestens.spaet), vier = [...P.FRUEHER.flatMap(t => an(t, mindestens.frueher)), ...spaet];
  const frage1 = lese(mitPaar(P.SPAET).ersetzt, spaet), aus = {frage1, frage2: null, frage3: null, zusaetze: [], sicherheit: sicherheit(g, vier)};
  if (!trifftZu(frage1)) return {...aus, folgen: folgen(aus)};
  const {K, K_verb, K_lose} = g.vergleiche;
  aus.frage2 = lese(g.frage2, vier);
  aus.frage3 = lese(K.K, zuWenige(K.K.n, mindestens.gemeinsam, 'gemeinsame Entscheidungen'));
  if (trifftZu(aus.frage3) && !(K.D.ci && ueberNull(K.D))) aus.frage3 = {lesart: LESART.offen, gruende: ['D_V liegt an den gemeinsamen Entscheidungen nicht mit dem ganzen Intervall über null']};
  if (trifftZu(aus.frage3)) {
    const [verbinden, lose] = [K_verb, K_lose].map(x => belegt(x, mindestens.gemeinsam));
    aus.gegenprobe = {verbinden, lose};
    aus.zusaetze = [...(verbinden === 'belegt' ? [] : [ZUSATZ.verbinden]), ...(lose === 'belegt' ? [ZUSATZ.lose] : lose === 'nicht geprüft' ? [ZUSATZ.loseUngeprueft] : [])];
  }
  return {...aus, folgen: folgen(aus)};
}

/* ── Was daraus folgt (§5) ──────────────────────────────────────────────── */
/* Ergebnis und Folge im Wortlaut der Tabelle. Es können mehrere Zeilen zutreffen, sie stehen dann in dieser Reihenfolge im Bericht. */
const FOLGEN = [
  ['1 trifft nicht zu', u => u.frage1.lesart === LESART.nicht, 'Die Beobachtung bei Zug 200 hat sich nicht bestätigt. Der Ansatz wird nicht weiterverfolgt.'],
  ['1 offen', u => u.frage1.lesart === LESART.offen, 'Weder bestätigt noch widerlegt. Kein Nachlegen mit weiteren Partien.'],
  ['1 trifft zu, aber kleiner als 2', u => u.frage1.lesart === LESART.klein, 'Die Wirkung ist belegt, aber klein. Ob sich eine Korrektur lohnt, entscheidet Hazeberry, auch wenn 3 zutrifft.'],
  ['1 trifft zu, 3 nicht oder offen', u => trifftZu(u.frage1) && !trifftZu(u.frage3), 'Es gibt eine Wirkung bei Zug 200, aber die Erklärung über Verbindungen ist nicht belegt. Eine Korrektur wird damit nicht begründet.'],
  ['1 und 3 treffen zu, Verbinden nicht von losen Steinen getrennt', u => trifftZu(u.frage3) && u.zusaetze.includes(ZUSATZ.verbinden), 'Gestützt ist nur, dass die Zählung in Paaren mit Verbindungszügen schadet. Ob Verbinden zu wenig oder ein loser Stein zu viel bekommt, bleibt offen und wäre vor einer Korrektur zu klären.'],
  ['1 und 3 treffen zu, ohne diesen Zusatz', u => trifftZu(u.frage3) && !u.zusaetze.includes(ZUSATZ.verbinden), 'Die Hypothese ist gestützt. Als Nächstes käme eine Vorabfestlegung zu einer **symmetrischen** Korrektur der Freiheitszählung (§6).'],
  ['2 trifft nicht zu oder ist offen', u => !!u.frage2 && !trifftZu(u.frage2), 'Es heißt nicht mehr „im späteren Spiel“, nur „bei Zug 200“.'],
  ['Sicherheitskriterium verletzt oder offen', u => u.sicherheit.lesart !== 'erfüllt', 'Eine spätere Korrektur muss die früheren Phasen eigens prüfen, bevor sie gespielt wird.']
];
const IMMER = '**In keinem Fall** folgt daraus, die eigenen Freiheiten im Spiel abzuschalten.';
const folgen = u => FOLGEN.filter(([, passt]) => passt(u)).map(([ergebnis, , folge]) => ({ergebnis, folge}));

/* liste: vorbereitete Entscheidungen, quellen: Gruppen je Herkunft aus plan.js */
function ergebnis(liste, quellen, konfig = P.KONFIG) {
  const ziehungen = S.ziehungen(quellen, konfig.ziehungen), aus = Object.fromEntries(MESSUNGEN.map(m => [m, groessen(liste, m, ziehungen)]));
  return {...aus, zugarten: zugarten(liste), urteile: urteile(aus.C3, konfig.mindestens)};
}

module.exports = {MESSUNGEN, BEWERTER, EIGENE, GEGNERISCHE, GEWICHT, TEILER, WIRKUNG, RUNDUNG, LESART, ZUSATZ, FOLGEN, IMMER, freiePunkte, einmal, einmalWert, werte, bereite, intervall, fasse, groessen, zugarten, lesart, belegt, sicherheit, urteile, folgen, ergebnis};
