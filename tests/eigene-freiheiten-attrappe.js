// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Hilfen für tests/eigene-freiheiten-messung.js (keine Suite). Alles hier ist erfunden: zufällige regelgerechte Partien unter fremden Seeds, dazu Wurzellisten,
   Rollouts und Urteile. Keine Partie aus §3 wird gespielt, das Archiv des Projekts wird nicht gelesen.

   Spielplan, Ausfälle und Lose stehen hier noch einmal, getrennt vom Werkzeug geschrieben. So ist die Attrappe zugleich eine zweite Fassung der Festlegung.

   Als Programm: ein Kindprozess für den kleinen Durchlauf mit der echten Engine, je Prozess ein Stand. */
'use strict';
const fs = require('fs'), path = require('path');
const M = require('../auswertung/bewertung-messlatte/material.js'), X = require('../auswertung/bewertung-messlatte/engine.js'), L = require('../auswertung/bewertung-messlatte/lauf.js');
const {zufall} = require('./zugpaare-attrappe.js'), {katagoAntwort} = require('./bewertung-messlatte-attrappe.js');

const COMMIT = 'a'.repeat(40), WERKZEUG = 'b'.repeat(64), summe = l => l.reduce((a, b) => a + b, 0);
/* 48 Partien, 96 Entscheidungen: klein genug für Sekunden, groß genug für jede Größe */
const KLEIN = {partien: {s: 24, g: 12, f: 12}, seeds: {s: 5000, g: 8, f: 9}, maxZuege: 600, simulationen: 120, paramsHash: 'c'.repeat(64), teile: 4, farbtausch: 10, gegenprobe: 10, wiederholung: 6, reserve: 4, ohneUrteil: 0.05, wiederholungPunkte: 1, abstuerze: 2,
  ziehungen: 400, mindestens: {spaet: 40, frueher: 12, gemeinsam: 8}};

/* ── Zweite Fassung des Spielplans ──────────────────────────────────────── */
function spiele(k = KLEIN) {
  const aus = [];
  for (let i = 0; i < k.partien.s; i++) aus.push({name: `s${k.seeds.s + i}`, q: 's', nr: i + 1, seed: k.seeds.s + i, weiss: i % 2 === 0});
  for (const q of ['g', 'f']) for (let i = 0; i < k.partien[q]; i++) aus.push({name: `${q}${k.seeds[q]}${String(i + 1).padStart(5, '0')}`, q, nr: i + 1, seed: Number(`${k.seeds[q]}${String(i + 1).padStart(5, '0')}`), weiss: i % 2 === 0});
  return aus;
}
/* je Partie zuerst der frühere Zeitpunkt, dann Zug 200 */
/* Teil je Partie, zwei Verteilungen: gespielt je Herkunft in gleich langen Blöcken, gerechnet reihum über alle Partien */
const spielTeil = (p, k) => Math.floor((p.nr - 1) * k.teile / k.partien[p.q]), rechenTeil = (p, k) => spiele(k).findIndex(x => x.name === p.name) % k.teile;
const entscheidungen = k => spiele(k).flatMap(p => [[80, 120, 160][(p.nr - 1) % 3], 200].map(t => ({id: `${p.name}-${p.weiss ? t + 1 : t}`, name: p.name, q: p.q, t, halbzug: p.weiss ? t + 1 : t, amZug: p.weiss ? 2 : 1})));
/* die n Kennungen mit den kleinsten Hashwerten */
const lose = (zweck, ids, n) => ids.map(id => [M.sha256(`eigene-freiheiten/${zweck}/${id}`), id]).sort().slice(0, n).map(x => x[1]);

/* ── Partien ────────────────────────────────────────────────────────────── */
/* Stellung nach felder, abwechselnd ab Schwarz. Sie darf hier wiederkehren; wem das Werkzeug es erlauben muss, prüft die Suite. */
function nach(felder) { const s = new M.Spiel(null, null, {geschichte: false}); felder.forEach((f, k) => { const grund = s.setze(f, 1 + k % 2); if (grund) throw new Error(grund); }); return s; }
/* Wer hier anfängt, lässt sich am Rand zwei Steine schlagen und holt einen zurück: Sein letzter Zug stellt die Stellung von vor drei Zügen wieder her. */
const WIEDERHOLT = [1, 19, 3, 20, 21, 200, 0, 2, 1];
/* Wer hier anfängt, dem schlägt der Gegner mit dem achten Zug im Ko einen Stein, und er schlägt mit dem neunten sofort zurück: Es steht wieder das Brett nach dem siebten. */
const KO = [1, 2, 19, 22, 39, 40, 21, 20, 21];
/* n regelgerechte Züge, die ersten wie in anfang, danach zwei Pässe. Nach dem Anfang kehrt keine Stellung wieder. */
function zugfolge(R, n, anfang = []) {
  const s = nach(anfang), aus = [...anfang], gesehen = new Set(anfang.map((_, k) => nach(anfang.slice(0, k + 1)).text()));
  while (aus.length < n) {
    const farbe = 1 + aus.length % 2, i = R.ganz(361), t = new M.Spiel(s.brett, s.gefangen, {geschichte: false});
    if (s.brett[i] || t.setze(i, farbe) || gesehen.has(t.text())) continue;
    s.setze(i, farbe); gesehen.add(s.text()); aus.push(i);
  }
  return [...aus, -1, -1];
}
/* n regelgerechte Züge ohne Ende: Jeder elfte ist ein Pass, abwechselnd von beiden Seiten, nie kommen zwei nacheinander. Keine Stellung kehrt wieder. */
function ohneEnde(R, n) {
  const s = nach([]), aus = [], gesehen = new Set([s.text()]);
  const stein = farbe => { for (let v = 0; v < 2000; v++) { const i = R.ganz(361), t = new M.Spiel(s.brett, s.gefangen, {geschichte: false}); if (!s.brett[i] && !t.setze(i, farbe) && !gesehen.has(t.text())) return i; } throw new Error('kein Zug gefunden'); };
  while (aus.length < n) { const farbe = 1 + aus.length % 2, i = aus.length % 11 === 10 ? -1 : stein(farbe); s.setze(i, farbe); gesehen.add(s.text()); aus.push(i); }
  return aus;
}
/* Zweite Fassung der Befehle, die GNU Go in der Partie felder bekommt: [Zahl der Züge davor, Befehl], ohne die vom Start und quit. Die Suite vergleicht sie mit dem echten gnugo-duell.js. */
function befehle(p, felder) {
  const aus = [], ki = p.weiss ? 'W' : 'B';
  felder.forEach((f, n) => {
    const farbe = n % 2 ? 'W' : 'B'; aus.push([n, p.q === 'f' || farbe === ki ? `play ${farbe} ${M.zuGtp(f)}` : `genmove ${farbe}`]);
    if ([40, 80, 120, 200].includes(n + 1)) aus.push([n + 1, 'estimate_score']);
  });
  return [...aus, ...['list_stones black', 'list_stones white', 'final_score'].map(b => [felder.length, b])];
}
/* Zweite Fassung der Zahl der Einträge: jeder zweite Zug davor, Schwarz beginnt, und der Zug, den GNU Go gerade annehmen soll, wenn er von der KI ist */
const eintraege = (p, n, befehl) => (p.weiss ? Math.floor(n / 2) : Math.ceil(n / 2)) + (befehl.startsWith(p.weiss ? 'play W ' : 'play B ') ? 1 : 0);
/* Absturz von GNU Go, wie gnugo-duell.js ihn aufschreibt. versuch: 0 im ersten Prozess, 1 nach dem Neustart. Gegen Fuego ist GNU Go Schiedsrichter und schätzt nach 80 Zügen. */
function absturz(p, versuch = 0, {zuege = p.q === 'f' || p.weiss ? 80 : 81, befehl = p.q === 'f' ? 'estimate_score' : `genmove ${p.weiss ? 'B' : 'W'}`, ursache = 'code null, signal SIGSEGV', rest = ''} = {}) {
  return {seed: p.seed + 7919 * versuch, zuege, meldung: `GNU Go: ${befehl} → ? GNU Go beendet (${ursache}) ${rest}`};
}
/* Zugfolge, aus der eine abgebrochene Partie ohne weitere Angabe besteht */
const anfang = p => zugfolge(zufall(p.seed), 120);
/* Abgebrochene Partie mit den Zügen bis zum ersten Absturz. Nimmt GNU Go einen Zug der KI nicht mehr an (play), hat sie für ihn schon gesucht. Ohne Angabe stürzt GNU Go zweimal
   an derselben Stelle ab. */
function abbruch(p, abstuerze = [absturz(p), absturz(p, 1)], k = KLEIN, felder = anfang(p)) {
  const [{zuege: n, meldung}] = abstuerze, gezogen = felder.slice(0, meldung.startsWith('GNU Go: play') ? n + 1 : n);
  return {partie: p.name, quelle: p.q, nr: p.nr, stufe: 1, ki: {mctsFixedSims: k.simulationen, resignEnabled: 0}, abgebrochen: abstuerze.at(-1).meldung.slice(0, 120), seed: p.seed, wirFarbe: p.weiss ? 'W' : 'S', vorgabe: 0, komi: 7.5, beginnt: 'S', gnugoDarfAufgeben: false,
    ...(p.q === 'f' ? {gegner: {name: 'fuego', spiele: 100, schiedsrichterStufe: 1}} : {}), laufProtokoll: {sims: simsVon(p, gezogen, k), abstuerze}, zuege: felder.slice(0, n).map(M.zuGtp)};
}
/* Simulationen je Zug der KI gegen einen fremden Gegner */
const simsVon = (p, felder, k) => felder.filter((_, i) => i % 2 === (p.weiss ? 1 : 0)).map(f => f < 0 ? null : k.simulationen);
/* Datensatz einer Partie, wie ihn lauf.js aus ab-harness.js oder gnugo-duell.js macht. In g3 und f3 ist GNU Go einmal abgestürzt und hat danach zu Ende gespielt. */
function partie(p, felder, k = KLEIN) {
  const {brett, gefangen} = nach(felder), zuege = felder.map(M.zuGtp), spec = `mctsFixedSims=${k.simulationen},resignEnabled=0`;
  if (p.q === 's') return {partie: p.name, quelle: 's', nr: p.nr, seed: p.seed, paramsHash: k.paramsHash, konfig: {A: spec, B: spec, budgetMs: 250, komi: 7.5, modus: 'standard', abgeschlossen: true}, aufgabe: null, sieger: 'S', brett: M.brettHash(brett), gefangen: {S: gefangen[1], W: gefangen[2]},
    sims: felder.map(f => f < 0 ? null : k.simulationen), zuege};
  return {partie: p.name, quelle: p.q, nr: p.nr, stufe: 1, ki: {mctsFixedSims: k.simulationen, resignEnabled: 0}, seed: p.seed, wirFarbe: p.weiss ? 'W' : 'S', gewonnen: true, sieger: p.weiss ? 'W' : 'S', vorgabe: 0, komi: 7.5, vorgabeSteine: [], beginnt: 'S', aufgabe: null, gnugoDarfAufgeben: false,
    gefangen: {wir: gefangen[p.weiss ? 2 : 1], gegner: gefangen[p.weiss ? 1 : 2]}, zuegeAnzahl: felder.length, simsMittel: k.simulationen, neustarts: p.nr === 3 ? 1 : 0, ...(p.q === 'f' ? {gegner: {name: 'fuego', spiele: 100, schiedsrichterStufe: 1}} : {}),
    laufProtokoll: {sims: simsVon(p, felder, k), abstuerze: p.nr === 3 ? [absturz(p)] : []}, zuege};
}
const spiegle = f => f < 0 ? f : 19 * Math.floor(f / 19) + 18 - f % 19, drehe = f => f < 0 ? f : 19 * (f % 19) + 18 - Math.floor(f / 19);
/* Alle Partien und was an ihnen besonders ist. Nummern ab 1 je Herkunft:
     s2 endet vor Zug 200, s4 genau dort, wo entschieden würde (die zwei Pässe sind Zug 199 und 200)
     s6 beginnt 80 Züge lang wie s5 und bildet mit ihr eine Gruppe
     g3 beginnt wie s7, aber gespiegelt: Das Farbpaar g3 und g4 zählt damit zum Selbstspiel
     f6 beginnt wie f1, aber gedreht: Die Farbpaare f1/f2 und f5/f6 werden eine Gruppe
     g10 ist g8 gedreht und mit zwei vertauschten Zügen: Nach 80 Zügen steht ein anderes Brett, bei Zug 200 dasselbe, nur gedreht. So verbindet allein eine
     benutzte Entscheidung g7/g8 mit g9/g10.
     g5 und f4 beginnen mit einer Wiederholung durch den Gegner: in g5 ist er Schwarz, in f4 Weiß.
   abgebrochen: Namen der Partien, die GNU Go nicht zu Ende spielt */
function partien(k = KLEIN, saat = 5, abgebrochen = []) {
  const R = zufall(saat), folge = new Map(), nr = (q, n) => spiele(k).find(p => p.q === q && p.nr === n).name;
  for (const p of spiele(k)) {
    const wie = (q, n, f = x => x) => folge.get(nr(q, n)).slice(0, 80).map(f), ANFANG = {s6: () => wie('s', 5), g3: () => wie('s', 7, spiegle), f6: () => wie('f', 1, drehe)}, LAENGE = {s2: 150, s4: 198}, kurz = p.q + p.nr;
    folge.set(p.name, zugfolge(R, LAENGE[kurz] || (p.q === 's' ? 205 : 203 + p.nr % 4), ANFANG[kurz] ? ANFANG[kurz]() : []));
  }
  /* Der 79. und der 81. Zug sind beide schwarz. Vertauscht wird an der ersten Partie g8, bei der das nichts anderes ändert. */
  const text = (l, n) => M.brettHash(M.nachspielen(l.slice(0, n)).brett);
  for (let versuch = 0; ; versuch++) {
    const a = zugfolge(R, 207), b = [...a]; [b[78], b[80]] = [a[80], a[78]];
    if (!M.nachspielen(b).fehler && text(a, 80) !== text(b, 80) && text(a, 81) === text(b, 81)) { folge.set(nr('g', 8), a); folge.set(nr('g', 10), b.map(drehe)); break; }
    if (versuch > 200) throw new Error('kein Tausch gefunden');
  }
  folge.set(nr('g', 5), zugfolge(R, 206, WIEDERHOLT)); folge.set(nr('f', 4), zugfolge(R, 206, [202, ...WIEDERHOLT]));
  return {liste: spiele(k).map(p => abgebrochen.includes(p.name) ? abbruch(p, undefined, k, folge.get(p.name)) : partie(p, folge.get(p.name), k)), folge};
}

/* ── Rohdaten ───────────────────────────────────────────────────────────── */
/* Angrenzende eigene Ketten, Steine und Freiheiten: eigene, schlichte Zählungen über benannte Ketten */
const neben = i => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [i % 19 + dx, Math.floor(i / 19) + dy]).filter(([x, y]) => x >= 0 && x < 19 && y >= 0 && y < 19).map(([x, y]) => 19 * y + x);
const kette = (brett, i) => { const da = new Set([i]); for (const f of da) for (const n of neben(f)) if (brett[n] === brett[i]) da.add(n); return da; };
const kettenNeben = (brett, feld, farbe) => new Set(neben(feld).filter(n => brett[n] === farbe).map(n => Math.min(...kette(brett, n)))).size;
function zaehle(brett, farbe) {
  const da = new Set(), frei = new Set(); let steine = 0, freiheiten = 0;
  brett.forEach((c, i) => { if (c !== farbe) return; steine++; neben(i).forEach(n => { if (!brett[n]) frei.add(n); }); if (da.has(i)) return; const k = kette(brett, i), luft = new Set(); for (const f of k) { da.add(f); for (const n of neben(f)) if (!brett[n]) luft.add(n); } freiheiten += luft.size; });
  return {steine, freiheiten, einmal: frei.size};
}
/* Direkt nach dem Zug: Was sich zählen lässt, stimmt mit dem Brett überein. Übertragung und Benson sind erfunden. */
function nachDemZug(R, brett, gefangen, seite) {
  const a = zaehle(brett, seite), b = zaehle(brett, 3 - seite), teile = [20 * (gefangen[seite] - gefangen[3 - seite]), 5 * (a.steine - b.steine), 3 * a.freiheiten, -3 * b.freiheiten, 10 * (R.ganz(9) - 4), R.ganz(41) - 20];
  return {heute: summe(teile), teile, einmal: [a.einmal, b.einmal]};
}
/* Welten: wie Wert und eigener Freiheitsteil eines Rollouts mit KataGo zusammenhängen. e: {t, kg, ketten}, Rückgabe {rest: Wert ohne den Teil, L, streuung}.
     zufall      nichts hängt zusammen
     gleich      L ist überall 180, D muss genau 0 sein. Die Rollouts streuen je Zug verschieden breit, deshalb ändert „verschoben“ dort die Reihenfolge
     verbinden   der Wert folgt KataGo, bei Zug 200 zieht L verbindenden Zügen viel ab
     lose        bei Zug 200 bekommen lose Züge viel dazu
     anders      bei Zug 200 stört L alle Züge gleich stark, bei früheren hilft er: Die Wirkung sitzt nicht in den Verbindungen */
const WELTEN = {
  zufall: (e, R) => ({rest: 40 * R.normal(), L: 90 + 3 * R.ganz(20)}),
  gleich: (e, R) => ({rest: 40 * R.normal() - 180, L: 180, streuung: 10 + 20 * R.ganz(10)}),
  verbinden: e => ({rest: 14 * e.kg, L: e.t === 200 && e.ketten > 1 ? 30 : 150}),
  lose: e => ({rest: 14 * e.kg, L: e.t === 200 && e.ketten === 0 ? 240 : 90}),
  anders: (e, R) => e.t === 200 ? {rest: 14 * e.kg, L: 120 + 3 * R.ganz(80)} : {rest: 40 * R.normal(), L: 150 + 12 * Math.max(-10, Math.min(10, Math.round(e.kg)))}
};
/* Zahl freier Punkte zu einer Summe von Freiheiten: Jeder grenzt an eine bis vier Ketten */
const freiePunkte = (R, freiheiten) => Math.max(Math.ceil(freiheiten / 4), freiheiten - R.ganz(12));
/* Rollouts eines Kandidaten: 64 ganze Werte und ihre sechs Teile, dazu die Zahl freier Punkte */
function rollouts(R, grund) {
  const heute = [], teile = Array.from({length: 6}, () => []), einmal = [[], []];
  for (let j = 0; j < 64; j++) {
    const L0 = Math.max(0, grund.L + (grund.fest ? 0 : 3 * (R.ganz(5) - 2))), x = Math.round(grund.rest + L0 + (grund.streuung || 25) * R.normal()), t = [20 * (R.ganz(5) - 2), 5 * (R.ganz(9) - 4), L0, -3 * R.ganz(60), 10 * (R.ganz(7) - 3)];
    heute.push(x); [...t, x - summe(t)].forEach((v, i) => teile[i].push(v)); einmal[0].push(freiePunkte(R, L0 / 3)); einmal[1].push(freiePunkte(R, -t[3] / 3));
  }
  return {heute, teile, einmal};
}
/* Vollständige, in sich stimmige Rohdaten. Besonders sind, von vorn gezählt unter den benutzten Entscheidungen bei Zug 200: die dritte ist ohne Suche, die fünfte hat
   kein Paar, in der siebten lehnt KataGo einen Kandidaten ab. Dazu ist die Stellung bei Zug 200 aus s9 schon bekannt, in gedrehter Lage.
   Rückgabe {partien, koepfe, zeilen, original, metas, bekannt, plan} */
function rohsatz(welt, k = KLEIN, saat = 7, abgebrochen = []) {
  const {liste, folge} = partien(k, undefined, abgebrochen), R = zufall(saat), stelle = e => { const zuege = folge.get(e.name).slice(0, e.halbzug), {brett, gefangen} = nach(zuege); return {brett, gefangen, zuege, amZug: e.amZug}; };
  const alle = entscheidungen(k), s9 = alle.find(e => e.name === `s${k.seeds.s + 8}` && e.t === 200), gedreht = new Uint8Array(361); stelle(s9).brett.forEach((c, i) => { gedreht[drehe(i)] = c; });
  const bekannt = new Set([M.normalform(gedreht), 'fremd']), ausfaelle = [], uebrig = alle.filter(e => { const grund = abgebrochen.includes(e.name) ? 'GNU Go stürzt zweimal an derselben Stelle ab' : folge.get(e.name).length <= e.halbzug ? 'Partie endet vorher' : e === s9 ? 'Stellung kam schon in B oder C1 vor' : null; if (grund) ausfaelle.push({id: e.id, grund}); return !grund; });
  const ids = uebrig.map(e => e.id), plan = {uebrig, ausfaelle, farbtausch: lose('farbtausch', ids, k.farbtausch), gegenprobe: lose('gegenprobe', ids, k.gegenprobe), wiederholung: lose('wiederholung', ids, k.wiederholung + k.reserve)};
  const spaet = uebrig.filter(e => e.t === 200), ohneSuche = spaet[2].id, ohnePaar = spaet[4].id, absage = spaet[6].id, zeilen = [], original = [];
  for (const e of uebrig) {
    const st = stelle(e), kopf = {id: e.id, stellung: M.stellungsHash(st.brett, st.gefangen, st.amZug)}, gibt = zweck => plan[zweck].includes(e.id);
    if (e.id === ohneSuche) {
      zeilen.push({...kopf, ohneSuche: 'Pass vor der Suche', ...(gibt('farbtausch') ? {farbtausch: {bretter: 1, falsch: 0}} : {})});
      if (gibt('gegenprobe')) original.push({...kopf, ohneSuche: 'Pass vor der Suche'});
      continue;
    }
    /* Wurzelliste: 14 erlaubte Felder in zufälliger Folge mit zufälligen Startgewichten */
    const felder = new Set(); while (felder.size < 14) { const f = R.ganz(361); if (!st.brett[f] && !new M.Spiel(st.brett, st.gefangen, {geschichte: false}).setze(f, st.amZug)) felder.add(f); }
    const g = [...felder].map(() => Math.exp(R.normal())), kinder = [...felder].map((f, i) => [f, g[i] / summe(g)]), zug = kinder[R.ganz(14)][0], zeile = {...kopf, zug, q: R.normal() / 3, kinder, kandidaten: [], katago: {}};
    for (const [feld, startgewicht] of X.waehleKandidaten(e.id, kinder)) {
      const nach = X.nachKandidat(st, feld), kg = e.id === ohnePaar ? R.z() : 5 * R.normal(), antwort = {...katagoAntwort(L.frageKandidat(e.id, st, feld)), scoreLead: e.amZug === 1 ? kg : -kg}, grund = {...WELTEN[welt]({t: e.t, kg, ketten: kettenNeben(st.brett, feld, e.amZug)}, R), fest: welt === 'gleich'};
      zeile.kandidaten.push({feld, startgewicht, nach: nachDemZug(R, nach.brett, nach.gefangen, e.amZug), roll: rollouts(R, grund)});
      zeile.katago[feld] = e.id === absage && zeile.kandidaten.length === 2 ? {id: antwort.id, fehler: 'Illegal move'} : antwort;
    }
    if (gibt('farbtausch')) zeile.farbtausch = {bretter: 65 * zeile.kandidaten.length, falsch: 0};
    if (gibt('wiederholung')) { const f = zeile.kandidaten[0].feld, a = zeile.katago[f]; zeile.wiederholt = {[f]: a.fehler ? a : {...a, scoreLead: a.scoreLead + 0.25}}; }
    if (gibt('gegenprobe')) original.push({...kopf, zug, q: zeile.q, kinder: structuredClone(kinder), roll: Object.fromEntries(zeile.kandidaten.map(c => [c.feld, [...c.roll.heute]]))});
    zeilen.push(zeile);
  }
  const meta = {commit: COMMIT, stand: M.STAND, index: M.SHA_INDEX, werkzeug: WERKZEUG}, teile = f => Array.from({length: k.teile}, (_, teil) => ({teil, ...meta, ...f}));
  return {partien: liste, koepfe: teile({duell: M.SHA_INDEX, umgebung: {node: 'v22', gnugo: 'GNU Go 3.8'}}), zeilen, original, metas: teile({katago: M.KATAGO_SHA, netz: M.NETZ_SHA, konfiguration: M.DATEIEN.cfg[1], umgebung: {node: 'v22', katago: 'KataGo v1'}}), partienDateien: [], rohDateien: [], bekannt, plan, stelle, folge};
}

module.exports = {COMMIT, WERKZEUG, KLEIN, WELTEN, zufall, katagoAntwort, spiele, spielTeil, rechenTeil, entscheidungen, lose, WIEDERHOLT, KO, zugfolge, ohneEnde, befehle, eintraege, absturz, anfang, abbruch, partie, partien, spiegle, drehe, kettenNeben, zaehle, rohsatz};
/* Kindprozess: node tests/eigene-freiheiten-attrappe.js <auftrag.json> <befehl> [teil]. Der Auftrag nennt die Ordner, die künstlichen Angaben und die Programme. */
if (require.main === module) {
  const [auftrag, befehl, teil] = process.argv.slice(2), o = JSON.parse(fs.readFileSync(auftrag, 'utf8')), A = require('../auswertung/eigene-freiheiten/lauf.js'), P = require('../auswertung/eigene-freiheiten/plan.js');
  const alle = {...o, bekannt: new Set(), teil: teil === undefined ? undefined : Number(teil)};
  if (befehl === 'fremde') { const [q, nr] = [teil[0], Number(teil.slice(1))]; process.stdout.write(JSON.stringify(A.fremde({teil: nr, aus: o.partien}, q, P.spielplan(o.konfig).filter(p => p.quelle === q && p.nr === nr), o.konfig))); }
  else if (befehl === 'selbstspiel') process.stdout.write(JSON.stringify(A.selbstspiel({alt: o.alt, aus: o.partien}, P.spielplan(o.konfig)[0], o.konfig)));
  else process.exitCode = {planen: () => A.planen({...alle, aus: o.plan}), teil: () => { A.teil({...alle, aus: o.roh}); return 0; }, gegenprobe: () => { A.gegenprobe({...alle, aus: o.roh}); return 0; }}[befehl]();
}
