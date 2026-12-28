// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten (docs/eigene-freiheiten-vorabfestlegung.md §3, §5 und Nachtrag 3): welche Partien gespielt werden, welche Entscheidungen daraus kommen, was
   wegfällt und welche Partien eine Gruppe bilden. Ohne Engine, gleich für Ablauf und Bericht.

     Partie        {partie, quelle s|g|f, nr, seed, zuege: [GTP], dazu die Bedingungen}; partie ist Quelle und Seed, etwa s29900000 oder g24400001
     Entscheidung  {id, partie, quelle, t (Zeitpunkt), halbzug, amZug, teil}; id ist <partie>-<halbzug> */
'use strict';
const M = require('../bewertung-messlatte/material.js'), X = require('../bewertung-messlatte/engine.js');

const DOC = 'docs/eigene-freiheiten-vorabfestlegung.md';
const SPAET = 200, FRUEHER = [80, 120, 160], ZEITEN = [...FRUEHER, SPAET], GRUPPEN_HALBZUG = 80;
/* Reihenfolge wie in §3: Eine Gruppe aus zwei Herkünften zählt zu der, die zuerst steht */
const HERKUNFT = {s: 'Selbstspiel', g: 'gegen GNU Go', f: 'gegen Fuego'}, QUELLEN = Object.keys(HERKUNFT);

/* ── Festgelegt (§3, §5, §9) ────────────────────────────────────────────── */
const KONFIG = {
  partien: {s: 600, g: 300, f: 300}, seeds: {s: 29900000, g: 244, f: 245}, maxZuege: 600, simulationen: X.SIMULATIONEN,
  /* Kennung aller Parameter einer Selbstspielpartie, wie sie ab-harness.js schreibt; tests/eigene-freiheiten-messung.js rechnet sie getrennt nach */
  paramsHash: 'c037da61863ee0099fec8f1c41783ce0a31e759fb5f2233a201f2143b77513cb',
  teile: 20, farbtausch: 100, gegenprobe: 100, wiederholung: 20, reserve: 10, ohneUrteil: 0.05, wiederholungPunkte: 1, abstuerze: 2,
  ziehungen: 10000, mindestens: {spaet: 1000, frueher: 300, gemeinsam: 100}
};
/* Die Zeichenketten hinter allem, was hier neu gelost wird. Suche, Kandidaten und Rollouts lost die Messlatte mit derselben Kennung (material.js, LOSE). */
const LOSE = {farbtausch: id => `eigene-freiheiten/farbtausch/${id}`, gegenprobe: id => `eigene-freiheiten/gegenprobe/${id}`, wiederholung: id => `eigene-freiheiten/wiederholung/${id}`};
const ZIEHUNG = {s: 'eigene-freiheiten/selbstspiel', g: 'eigene-freiheiten/gnugo', f: 'eigene-freiheiten/fuego'};

/* ── Spielplan (§3) ─────────────────────────────────────────────────────── */
/* ki: Farbe, deren Züge gemessen werden. Mit i = nr − 1 ist das bei geradem i Weiß, gnugo-duell.js verteilt die Farben genauso. */
function spielplan(konfig = KONFIG) {
  return QUELLEN.flatMap(quelle => Array.from({length: konfig.partien[quelle]}, (_, i) => {
    const nr = i + 1, seed = quelle === 's' ? konfig.seeds.s + i : konfig.seeds[quelle] * 100000 + nr;
    return {partie: `${quelle}${seed}`, quelle, nr, seed, ki: i % 2 ? 1 : 2};
  }));
}
/* Zwei Entscheidungen je Partie: ein früherer Zeitpunkt, reihum, und Zug 200. Ist Weiß am Zug, liegt die Stellung einen Halbzug später. */
const entscheidungenVon = p => [FRUEHER[(p.nr - 1) % FRUEHER.length], SPAET].map(t => { const halbzug = t + (p.ki === 2 ? 1 : 0); return {id: `${p.partie}-${halbzug}`, partie: p.partie, quelle: p.quelle, t, halbzug, amZug: p.ki}; });
/* Partien eines Jobs: je Herkunft ein zusammenhängender Block, spielen.sh nimmt Beginn und Anzahl */
function partienTeil(teil, konfig = KONFIG) {
  const plan = spielplan(konfig);
  return Object.fromEntries(QUELLEN.map(q => { const l = plan.filter(p => p.quelle === q), ab = i => Math.floor(i * l.length / konfig.teile); return [q, l.slice(ab(teil), ab(teil + 1))]; }));
}
/* Map Partie → Teil, zwei verschiedene Verteilungen: Gespielt wird in Blöcken (partienTeil), gerechnet reihum über den ganzen Spielplan */
const spielTeile = (konfig = KONFIG) => new Map(Array.from({length: konfig.teile}, (_, t) => Object.values(partienTeil(t, konfig)).flat().map(p => [p.partie, t])).flat());
const rechenTeile = (konfig = KONFIG) => new Map(spielplan(konfig).map((p, i) => [p.partie, i % konfig.teile]));

/* ── Nachspielen ────────────────────────────────────────────────────────── */
/* Wie M.nachspielen, nur darf die Farbe gast eine frühere Stellung wiederherstellen (Superko): So nimmt gnugo-duell.js die Züge von GNU Go und Fuego an, und in
   früheren Partien kam es vor (docs/muster-anker-pass-vorabfestlegung.md, Stufe 1, Lauf 1). Die KI hält Superko ein, im Selbstspiel also beide Farben.
   Das einfache Ko bleibt allen verboten: Steht nach einem Stein wieder das Brett von vor zwei Halbzügen, hat er sofort zurückgeschlagen.
   Rückgabe {fehler} oder {bretter, gefangen}; bretter[n] ist das Brett nach n Halbzügen, gefangen der Stand am Ende. */
const gastVon = (quelle, ki) => quelle === 's' ? null : 3 - ki;
function nachspielen(felder, gast) {
  /* zuletzt: Stellung → Zahl der Halbzüge, nach denen sie zuletzt stand */
  const s = new M.Spiel(null, null, {geschichte: false}), zuletzt = new Map(), bretter = [Uint8Array.from(s.brett)];
  for (const [k, feld] of felder.entries()) {
    const farbe = 1 + k % 2, falsch = s.setze(feld, farbe), stand = feld === -1 ? undefined : zuletzt.get(s.text());
    const grund = falsch || (stand === k - 1 ? `${M.zuGtp(feld)} schlägt im Ko sofort zurück` : stand !== undefined && farbe !== gast ? `${M.zuGtp(feld)} wiederholt eine Stellung` : null);
    if (grund) return {fehler: `Halbzug ${k + 1}: ${grund}`};
    zuletzt.set(s.text(), k + 1);
    bretter.push(Uint8Array.from(s.brett));
  }
  return {bretter, gefangen: s.gefangen};
}
/* Die Stellung einer Entscheidung aus der Zugfolge der Partie, in derselben Form wie M.hole */
function stellungVon(zuege, e) {
  const bis = zuege.slice(0, e.halbzug), r = nachspielen(bis, gastVon(e.quelle, e.amZug));
  if (r.fehler) throw new Error(`${e.id}: ${r.fehler}`);
  return {brett: r.bretter.at(-1), gefangen: r.gefangen, zuege: bis, amZug: e.amZug};
}

/* ── Eine Partie prüfen (§9 Nr. 2) ──────────────────────────────────────── */
/* Eine Zahl wie 1e400 liest JSON.parse als Infinity, und JSON.stringify macht daraus null. Hier bleibt sie von null verschieden. */
const text = x => JSON.stringify(x, (_, w) => typeof w === 'number' && !Number.isFinite(w) ? String(w) : w), gleich = (a, b) => text(a) === text(b), spec = konfig => `mctsFixedSims=${konfig.simulationen},resignEnabled=0`;
const fremd = (p, k) => ({quelle: p.quelle, nr: p.nr, seed: p.seed, stufe: 1, ki: {mctsFixedSims: k.simulationen, resignEnabled: 0}, wirFarbe: p.ki === 1 ? 'S' : 'W', vorgabe: 0, vorgabeSteine: [], komi: X.KOMI, beginnt: 'S', aufgabe: null, gnugoDarfAufgeben: false, simsMittel: k.simulationen,
  /* Zusätze von gnugo-duell.js, mit denen nicht mehr allein die KI mit festen Einstellungen zieht. Ihr Feld steht nur im Datensatz, wenn sie an sind. */
  kiStufen: undefined, orakel: undefined, orakelZug: undefined, kandidatenOrakel: undefined});
const BEDINGUNGEN = {
  s: (p, k) => ({quelle: 's', nr: p.nr, seed: p.seed, paramsHash: k.paramsHash, konfig: {A: spec(k), B: spec(k), budgetMs: 250, komi: X.KOMI, modus: 'standard', abgeschlossen: true}, aufgabe: null}),
  g: (p, k) => ({...fremd(p, k), gegner: undefined}),
  f: (p, k) => ({...fremd(p, k), gegner: {name: 'fuego', spiele: 100, schiedsrichterStufe: 1}})
};
/* Was ein Datensatz außer den Bedingungen nennen darf. Jede weitere Angabe ist ein Verstoß: Sie passt nicht zu dem, was hier gespielt wird. */
const ANGABEN = {selbstspiel: ['partie', 'sieger', 'brett', 'gefangen', 'sims', 'zuege'], abgebrochen: ['partie', 'abgebrochen', 'laufProtokoll', 'zuege'],
  fremd: ['partie', 'gewonnen', 'sieger', 'gnugoStand', 'endstand', 'unsereZaehlung', 'gefangen', 'zuegeAnzahl', 'neustarts', 'schaetzung', 'wurzel', 'laufProtokoll', 'zuege']};
/* Bedingungen, die gnugo-duell.js erst bei einer fertigen Partie nennt */
const AM_ENDE = ['vorgabeSteine', 'aufgabe', 'simsMittel'];
/* Abstürze von GNU Go (§16). gnugo-duell.js startet es nach dem ersten einmal neu, mit einem um NEUSTART höheren Seed, und spielt die Züge nach. Nach dem zweiten bricht
   es die Partie ab. Gegen Fuego läuft GNU Go als Schiedsrichter mit und kann dort ebenso abstürzen.
   Rückgabe [{seed, zuege, befehl, ursache}] in der Folge der Prozesse, oder null, wenn die Angaben fehlen oder nicht zur Partie gehören. */
const NEUSTART = 7919, SPEICHERFEHLER = 'code null, signal SIGSEGV', ABSTURZ = 'GNU Go stürzt zweimal an derselben Stelle ab', UNPASSEND = 'Absturz von GNU Go passt nicht zur Zugfolge';
const liesMeldung = meldung => (/^GNU Go: (.+?) → \? GNU Go beendet \((.+?)\)/.exec(meldung) || []).slice(1);
function abstuerzeVon(p, soll) {
  const l = p.laufProtokoll && p.laufProtokoll.abstuerze;
  if (!Array.isArray(l)) return null;
  const aus = l.map(({seed, zuege, meldung}, i) => { const [befehl, ursache] = liesMeldung(meldung); return befehl && seed === soll.seed + NEUSTART * i && Number.isInteger(zuege) ? {seed, zuege, befehl, ursache} : null; });
  return aus.includes(null) ? null : aus;
}
/* Nachgewiesen wiederholt heißt: Beide Prozesse enden nach gleich vielen Zügen beim selben Befehl mit einem Speicherfehler, und das Ende des zweiten hat die Partie
   abgebrochen. Im Selbstspiel läuft GNU Go nicht mit. Rückgabe der erste Absturz oder null. */
function wiederholterAbsturz(p, soll) {
  const l = abstuerzeVon(p, soll) || [], stellen = l.map(a => [a.zuege, a.befehl, a.ursache]);
  return soll.quelle !== 's' && l.length === 2 && gleich(...stellen) && l[0].ursache === SPEICHERFEHLER && p.abgebrochen === p.laufProtokoll.abstuerze[1].meldung.slice(0, 120) ? l[0] : null;
}
/* Für einen ungültigen Lauf: jeder aufgezeichnete Absturz in der Folge des Spielplans, ungeprüft und auch aus Partien, die gegen eine Regel verstoßen. Ein Ergebnis steht
   nicht darin. Rückgabe wie abstuerze aus plane(), was fehlt oder unlesbar ist, als null, dazu
     abgebrochen     die Partie wurde nicht zu Ende gespielt
     weitere         spätere Abstürze derselben Partie, [{seed, zuege, befehl, ursache}]; leer, wenn der zweite nur den ersten wiederholt
   neustart ist null, wenn nichts einen Neustart belegt: Nach nur einem Absturz kann die Partie schon beim Start oder erst nach dem Neustart abgebrochen sein. */
function abstuerzeUngeprueft(partien, konfig = KONFIG) {
  const platz = new Map(spielplan(konfig).map((p, i) => [p.partie, i])), ort = x => platz.has(x.partie) ? platz.get(x.partie) : platz.size, ganz = n => Number.isInteger(n) ? n : null, aus = [];
  for (const p of partien) {
    const {abstuerze: l} = p.laufProtokoll || {};
    if (!Array.isArray(l) || !l.length) continue;
    const [erster, ...weitere] = l.map(a => { const {seed, zuege, meldung} = a || {}, [befehl = null, ursache = null] = liesMeldung(meldung); return {seed: ganz(seed), zuege: ganz(zuege), befehl, ursache}; });
    const abgebrochen = p.abgebrochen !== undefined, wiederholt = abgebrochen && weitere.length === 1 && erster.befehl !== null && gleich({...weitere[0], seed: 0}, {...erster, seed: 0});
    aus.push({partie: p.partie, nr: p.nr, ...erster, neustart: weitere.length ? weitere[0].seed : abgebrochen || erster.seed === null ? null : erster.seed + NEUSTART, wiederholt, abgebrochen, weitere: wiederholt ? [] : weitere});
  }
  return aus.sort((a, b) => ort(a) - ort(b));
}
/* Zahl der Züge, mit der eine Partie zu Ende ist: das erste Paar von Pässen, spätestens das Zuglimit */
const endeNach = (felder, konfig) => Math.min(konfig.maxZuege, ...felder.flatMap((f, k) => f === -1 && felder[k - 1] === -1 ? [k + 1] : []));
/* Kann GNU Go nach n Zügen bei diesem Befehl abgestürzt sein? Nur, wenn gnugo-duell.js ihn dort auch schickt:
     genmove          solange die Partie läuft und GNU Go als Gegner dran ist
     play             jeder andere Zug, also der KI und von Fuego
     estimate_score   nach so vielen Zügen wie in SCHAETZUNG, auch wenn die Partie damit gerade endet
     AUSZAEHLEN       erst am Ende
   ende: Zahl der Züge, mit der die Partie zu Ende ist. Beim Start gibt es noch keinen Neustart, ein Absturz dort bricht die Partie schon beim ersten Mal ab. */
const SCHAETZUNG = [40, 80, 120, 200], AUSZAEHLEN = ['list_stones black', 'list_stones white', 'final_score'];
function stelleStimmt({zuege: n, befehl}, zuege, ende, soll) {
  if (befehl === 'estimate_score') return SCHAETZUNG.includes(n) && n <= ende;
  if (AUSZAEHLEN.includes(befehl)) return n === ende;
  const farbe = 'BW'[n % 2];
  return n >= 0 && n < ende && befehl === (soll.quelle === 'g' && 1 + n % 2 !== soll.ki ? `genmove ${farbe}` : `play ${farbe} ${zuege[n]}`);
}
function abweichungen(p, soll, angaben) {
  const weitere = Object.keys(p).filter(was => !(was in soll) && !angaben.includes(was));
  return [...Object.entries(soll).filter(([was, w]) => !gleich(p[was], w)).map(([was, w]) => `${was} ist ${text(p[was])} statt ${text(w)}`), ...(weitere.length ? [`nicht vorgesehen: ${weitere.join(', ')}`] : [])];
}
/* Zugfolge lesen und nachspielen, mehr: Züge dahinter. Rückgabe {fehler} oder {zuege, felder, bretter, gefangen} */
function liesZuege(zuege, gast, mehr = []) {
  if (!Array.isArray(zuege) || !zuege.every(z => typeof z === 'string')) return {fehler: 'Zugfolge fehlt'};
  const alle = [...zuege, ...mehr]; let felder;
  try { felder = alle.map(M.vonGtp); } catch (e) { return {fehler: e.message}; }
  return {zuege: alle, felder, ...nachspielen(felder, gast)};
}
/* Die KI sucht vor jedem Stein und passt nur ohne Suche. Im Selbstspiel zieht sie für beide Farben. ab-harness.js verlangt bei K3 dasselbe. */
function simsFehler(sims, felder, soll, konfig) {
  const eigene = soll.quelle === 's' ? felder : felder.filter((_, k) => 1 + k % 2 === soll.ki);
  return gleich(sims, eigene.map(f => f === -1 ? null : konfig.simulationen)) ? [] : [`nicht jeder Stein der KI hat ${konfig.simulationen} Simulationen und jeder Pass keine`];
}
/* Geduldet ist eine abgebrochene Partie nur nach einem wiederholten Absturz. Bis dahin muss sie zu §3 passen wie jede andere. */
function pruefeAbbruch(p, soll, konfig) {
  const absturz = wiederholterAbsturz(p, soll);
  if (!absturz) return {fehler: [`abgebrochen (${p.abgebrochen}), kein nachgewiesen wiederholter Absturz von GNU Go`]};
  const fehler = abweichungen(p, Object.fromEntries(Object.entries(BEDINGUNGEN[soll.quelle](soll, konfig)).filter(([was]) => !AM_ENDE.includes(was))), ANGABEN.abgebrochen);
  /* Einen Zug, den GNU Go nicht mehr annahm, nennt nur der Befehl. Ist er von der KI, hat sie für ihn schon gesucht. */
  const [was, , zug] = absturz.befehl.split(' '), r = liesZuege(p.zuege, gastVon(soll.quelle, soll.ki), was === 'play' ? [zug] : []);
  if (r.fehler) return {fehler: [...fehler, r.fehler]};
  if (p.zuege.length !== absturz.zuege || !stelleStimmt(absturz, r.zuege, endeNach(r.felder, konfig), soll)) return {fehler: [...fehler, UNPASSEND]};
  fehler.push(...simsFehler(p.laufProtokoll.sims, r.felder, soll, konfig));
  return fehler.length ? {fehler} : {fehler, absturz};
}
/* p: Datensatz, soll: Eintrag des Spielplans. Rückgabe {fehler}, {fehler: [], felder, bretter, absturz} oder bei einem wiederholten Absturz {fehler: [], absturz} */
function pruefePartie(p, soll, konfig) {
  if (p.abgebrochen !== undefined) return pruefeAbbruch(p, soll, konfig);
  const fehler = [], abstuerze = soll.quelle === 's' ? [] : abstuerzeVon(p, soll);
  if (soll.quelle !== 's' && !(abstuerze && abstuerze.length <= 1 && p.neustarts === abstuerze.length)) fehler.push('Abstürze und Neustarts von GNU Go passen nicht zusammen');
  fehler.push(...abweichungen(p, BEDINGUNGEN[soll.quelle](soll, konfig), soll.quelle === 's' ? ANGABEN.selbstspiel : ANGABEN.fremd));
  const r = liesZuege(p.zuege, gastVon(soll.quelle, soll.ki));
  if (r.fehler) return {fehler: [...fehler, r.fehler]};
  const {felder} = r, n = felder.length, ende = endeNach(felder, konfig);
  if (abstuerze && abstuerze.length && !stelleStimmt(abstuerze[0], p.zuege, ende, soll)) fehler.push(UNPASSEND);
  if (n !== ende) fehler.push(`endet nach ${n} Zügen weder mit dem ersten Paar von Pässen noch am Zuglimit`);
  const gefangen = soll.quelle === 's' ? p.gefangen : p.gefangen && {S: p.gefangen[soll.ki === 1 ? 'wir' : 'gegner'], W: p.gefangen[soll.ki === 1 ? 'gegner' : 'wir']};
  if (!gleich(gefangen, {S: r.gefangen[1], W: r.gefangen[2]})) fehler.push('Gefangene am Ende passen nicht zur Zugfolge');
  fehler.push(...simsFehler(soll.quelle === 's' ? p.sims : p.laufProtokoll && p.laufProtokoll.sims, felder, soll, konfig));
  if (soll.quelle === 's' && p.brett !== M.brettHash(r.bretter.at(-1))) fehler.push('Endbrett passt nicht zur Zugfolge');
  if (soll.quelle !== 's' && p.zuegeAnzahl !== n) fehler.push(`${n} Züge statt ${p.zuegeAnzahl}`);
  return fehler.length ? {fehler} : {fehler, felder, bretter: r.bretter, absturz: abstuerze[0]};
}

/* ── Plan ───────────────────────────────────────────────────────────────── */
/* Ausfall vor der Suche (§3). Endet die Partie genau an dieser Stelle, gibt es dort nichts mehr zu entscheiden. */
const ausfall = (r, e, bekannt) => r.felder.length <= e.halbzug ? 'Partie endet vorher' : bekannt.has(M.normalform(r.bretter[e.halbzug])) ? 'Stellung kam schon in B oder C1 vor' : null;
/* partien: Datensätze aller Partien. bekannt: Normalformen der Stellungen aus B und C1. Rückgabe:
     gruende         Verstöße gegen Regel 2; mit einem davon gibt es nichts weiter zu rechnen
     spiel           Map Partie → {zuege: [Feld], nach80: Normalform nach 80 Halbzügen oder null}
     entscheidungen  was gesucht wird, ausfaelle: [{id, grund}] was schon hier wegfällt
     abstuerze       jede Partie, in der GNU Go neu gestartet wurde: {partie, nr, seed, zuege, befehl, ursache, neustart (Seed), wiederholt}
     farbtausch, gegenprobe, wiederholung: geloste Kennungen */
function plane(partien, bekannt, konfig = KONFIG) {
  const soll = spielplan(konfig), teile = rechenTeile(konfig), namen = new Set(soll.map(p => p.partie)), da = new Map(), gruende = [], spiel = new Map(), entscheidungen = [], ausfaelle = [], abstuerze = [];
  for (const p of partien) {
    if (!namen.has(p.partie)) gruende.push(`Regel 2: Partie ${p.partie} gehört nicht zum Spielplan`);
    else if (da.has(p.partie)) gruende.push(`Regel 2: Partie ${p.partie} ist doppelt`);
    else da.set(p.partie, p);
  }
  soll.forEach(s => {
    if (!da.has(s.partie)) { gruende.push(`Regel 2: Partie ${s.partie} fehlt`); return; }
    const r = pruefePartie(da.get(s.partie), s, konfig);
    if (r.fehler.length) { gruende.push(...r.fehler.map(f => `Regel 2: Partie ${s.partie}: ${f}`)); return; }
    if (r.absturz) abstuerze.push({partie: s.partie, nr: s.nr, ...r.absturz, neustart: s.seed + NEUSTART, wiederholt: !r.felder});
    /* Geduldet wird der wiederholte Absturz, ersetzt wird die Partie nicht: Beide Entscheidungen fallen weg */
    if (!r.felder) { ausfaelle.push(...entscheidungenVon(s).map(e => ({id: e.id, grund: ABSTURZ}))); return; }
    const nach80 = r.bretter[GRUPPEN_HALBZUG];
    spiel.set(s.partie, {zuege: r.felder, nach80: nach80 ? M.normalform(nach80) : null});
    for (const e of entscheidungenVon(s)) { const grund = ausfall(r, e, bekannt); if (grund) ausfaelle.push({id: e.id, grund}); else entscheidungen.push({...e, teil: teile.get(s.partie)}); }
  });
  const zweimal = abstuerze.filter(a => a.wiederholt).map(a => a.partie);
  if (zweimal.length > konfig.abstuerze) gruende.push(`Regel 2: ${ABSTURZ}, in ${zweimal.length} Partien statt höchstens ${konfig.abstuerze}: ${zweimal.join(', ')}`);
  const lose = (text, n) => M.gelost(entscheidungen, e => text(e.id)).slice(0, n).map(e => e.id);
  return {gruende, spiel, entscheidungen, ausfaelle, abstuerze, farbtausch: lose(LOSE.farbtausch, konfig.farbtausch), gegenprobe: lose(LOSE.gegenprobe, konfig.gegenprobe), wiederholung: lose(LOSE.wiederholung, konfig.wiederholung + konfig.reserve)};
}
/* §9 Nr. 3, absichtlich getrennt vom Spielplan gezählt und nur aus den Kennungen: Je Herkunft jede Partie einmal bei Zug 200 und je ein Drittel bei 80, 120 und
   160, überall zur Hälfte Weiß am Zug (ungerader Halbzug). ids: alle Entscheidungen, auch die ausgefallenen. */
function pruefeZahlen(ids, konfig = KONFIG) {
  const zahl = new Map(), gruende = [], soll = new Map();
  for (const id of ids) {
    const [, q, h] = /^([sgf])\d+-(\d+)$/.exec(id) || [], weiss = Number(h) % 2, k = `${q} bei ${Number(h) - weiss}, ${weiss ? 'Weiß' : 'Schwarz'} am Zug`;
    zahl.set(k, (zahl.get(k) || 0) + 1);
  }
  for (const q of ['s', 'g', 'f']) for (const [t, von] of [[80, 6], [120, 6], [160, 6], [200, 2]]) for (const farbe of ['Schwarz', 'Weiß']) if (konfig.partien[q]) soll.set(`${q} bei ${t}, ${farbe} am Zug`, konfig.partien[q] / von);
  for (const k of new Set([...soll.keys(), ...zahl.keys()])) if ((zahl.get(k) || 0) !== (soll.get(k) || 0)) gruende.push(`Regel 3: ${zahl.get(k) || 0} statt ${soll.get(k) || 0} Entscheidungen, ${k}`);
  if (new Set(ids).size !== ids.length) gruende.push('Regel 3: eine Entscheidung steht doppelt im Plan');
  return gruende;
}

/* ── Gruppen für die Ziehungen (§5) ─────────────────────────────────────── */
/* Ausgang ist eine Partie im Selbstspiel und ein Farbpaar (Nr. 1 und 2, 3 und 4, …) gegen fremde Gegner. Haben zwei davon nach 80 Halbzügen oder in einer benutzten
   Entscheidung dieselbe Stellung, werden sie eine Gruppe; verglichen wird alles mit allem. Die Gruppe heißt nach ihrer ersten Partie und zählt zu deren Herkunft.
   spiel: Map aus plane(). benutzt: [{partie, brett}], brett als Normalform. Jede Partie bekommt eine Gruppe, auch eine ohne benutzte Entscheidung.
   Rückgabe {gruppe: Map Partie → Name, quellen: Eingabe für die Ziehungen}. */
function gruppiere(spiel, benutzt, konfig = KONFIG) {
  const soll = spielplan(konfig), rang = new Map(soll.map((p, i) => [p.partie, i])), anfang = new Map(soll.map((p, i) => [p.partie, p.quelle !== 's' && p.nr % 2 === 0 ? soll[i - 1].partie : p.partie]));
  const eltern = new Map([...anfang.values()].map(a => [a, a])), wurzel = x => { while (eltern.get(x) !== x) x = eltern.get(x); return x; }, zuerst = new Map();
  for (const [partie, brett] of [...[...spiel].map(([name, s]) => [name, s.nach80]), ...benutzt.map(b => [b.partie, b.brett])]) {
    if (brett === null) continue;
    if (!zuerst.has(brett)) { zuerst.set(brett, partie); continue; }
    const [a, b] = [zuerst.get(brett), partie].map(p => wurzel(anfang.get(p))).sort((x, y) => rang.get(x) - rang.get(y));
    eltern.set(b, a);
  }
  const gruppe = new Map(soll.map(p => [p.partie, wurzel(anfang.get(p.partie))])), namen = [...new Set(gruppe.values())];
  return {gruppe, quellen: QUELLEN.map(q => ({name: ZIEHUNG[q], gruppen: namen.filter(g => g[0] === q)})).filter(q => q.gruppen.length)};
}

module.exports = {DOC, SCHAETZUNG, SPAET, FRUEHER, ZEITEN, GRUPPEN_HALBZUG, HERKUNFT, QUELLEN, KONFIG, LOSE, ZIEHUNG, spielplan, entscheidungenVon, partienTeil, spielTeile, rechenTeile, spec, stellungVon, pruefePartie, abstuerzeUngeprueft, plane, pruefeZahlen, gruppiere};
