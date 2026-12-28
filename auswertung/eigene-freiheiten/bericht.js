// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten (docs/eigene-freiheiten-vorabfestlegung.md §9 und Nachtrag 3): Gültigkeit der Messung, Aufbereitung der Rohdaten und Text.

   auswerten() ist rein und lädt keine Engine: Partien und Rohdaten hinein, Ergebnis heraus. Was sich am Brett nachrechnen lässt, rechnet es selbst nach. Ungültig
   heißt KEIN URTEIL mit Grund, dazu die Abstürze von GNU Go, und ohne eine einzige Ergebniszahl. */
'use strict';
const fs = require('fs'), path = require('path');
const M = require('../bewertung-messlatte/material.js'), X = require('../bewertung-messlatte/engine.js'), K = require('../bewertung-messlatte/katago.js'), L = require('../bewertung-messlatte/lauf.js');
const N = require('../zugpaare/engine.js'), F = require('../zugpaare/fragen.js'), T = require('../zugpaare/statistik.js');
const Z = require('./zugarten.js'), P = require('./plan.js'), Q = require('./fragen.js'), A = require('./lauf.js');

/* Zulässige Abweichungen: Mittel vor dem tanh (Regel 8), Summe der Startgewichte */
const NIVEAU = 1e-9, STARTGEWICHTE = 1e-9;
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b), vz = amZug => amZug === 1 ? 1 : -1;
const zahlen = (l, n) => Array.isArray(l) && l.length === n && l.every(Number.isFinite), reihen = (l, m, n) => Array.isArray(l) && l.length === m && l.every(x => zahlen(x, n));

/* ── Rohdaten prüfen (§9) ───────────────────────────────────────────────── */
/* Genau ein Datensatz je Kennung. regel nennt, wogegen ein fehlender verstößt. */
function ordne(ids, zeilen, was, regel, alle) {
  const soll = new Set(ids), da = new Map();
  for (const z of zeilen) {
    if (!soll.has(z.id)) alle.push(`Vollständigkeit: ${was}: ${z.id} gehört nicht zum Plan`);
    else if (da.has(z.id)) alle.push(`Vollständigkeit: ${was}: ${z.id} ist doppelt`);
    else da.set(z.id, z);
  }
  for (const id of ids) if (!da.has(id)) alle.push(`${regel}: ${was}: ${id} fehlt ohne Grund`);
  return da;
}
/* Die Wurzelliste muss in sich stimmen: jedes Feld einmal und auf dem Brett frei, Startgewichte zusammen 1, der gespielte Zug darunter */
function wurzelFehler(z, st) {
  if (!Array.isArray(z.kinder) || !z.kinder.length || !z.kinder.every(k => Number.isInteger(k[0]) && st.brett[k[0]] === 0 && k[1] >= 0 && Number.isFinite(k[1])) || !Number.isFinite(z.q)) return 'Wurzelliste oder Q fehlt oder ist nicht endlich';
  if (new Set(z.kinder.map(k => k[0])).size !== z.kinder.length) return 'ein Wurzelkind steht doppelt';
  if (!(Math.abs(z.kinder.reduce((s, k) => s + k[1], 0) - 1) <= STARTGEWICHTE)) return 'die Startgewichte ergeben nicht 1';
  return z.kinder.some(k => k[0] === z.zug) ? null : 'der gespielte Zug steht nicht in der Wurzelliste';
}
/* Zweite Zählung der freien Punkte je Farbe, anders gebaut als in fragen.js: vom Stein zum freien Punkt statt umgekehrt */
function freieNachbarn(brett, farbe) { const frei = new Set(); brett.forEach((c, i) => { if (c === farbe) for (const n of M.NACHBARN[i]) if (!brett[n]) frei.add(n); }); return frei.size; }
/* Regel 4 und 9 an den Zahlen eines Kandidaten. nach: das nachgespielte Brett. Rückgabe Liste [Regel, Text]. */
function brettFehler(k, nach, seite) {
  const b = k.nach, r = k.roll, g = 3 - seite;
  if (!b || !Number.isFinite(b.heute) || !zahlen(b.teile, F.TEILE.length) || !zahlen(b.einmal, 2) || !r || !zahlen(r.heute, F.KURZ) || !reihen(r.teile, F.TEILE.length, F.KURZ) || !reihen(r.einmal, 2, F.KURZ)) return [['Regel 9', 'Werte fehlen oder sind nicht endlich']];
  const aus = [], {steine, freiheiten} = N.zaehleKetten(nach.brett), {gefangen} = nach;
  if (!N.summeStimmt(b)) aus.push(['Regel 4', 'die sechs Teile ergeben nicht den Wert des Bretts nach dem Zug']);
  if (r.heute.some((heute, i) => !N.summeStimmt({heute, teile: r.teile.map(t => t[i])}))) aus.push(['Regel 4', 'die sechs Teile ergeben nicht den Wert einer Endstellung']);
  /* Die Bretter der Endstellungen sind nicht gespeichert, nachzählen lässt sich dort nichts. Aber ein freier Punkt grenzt an eine bis vier Ketten einer Farbe. */
  const moeglich = (frei, freiheiten) => Number.isInteger(frei) && frei <= freiheiten && freiheiten <= 4 * frei;
  if (r.heute.some((_, i) => !moeglich(r.einmal[0][i], r.teile[2][i] / 3) || !moeglich(r.einmal[1][i], r.teile[3][i] / -3))) aus.push(['Regel 4', 'freie Punkte und Freiheiten einer Endstellung passen nicht zusammen']);
  if (!gleich(b.teile.slice(0, 4), [20 * (gefangen[seite] - gefangen[g]), 5 * (steine[seite] - steine[g]), 3 * freiheiten[seite], -3 * freiheiten[g]]) || !gleich(b.einmal, [freieNachbarn(nach.brett, seite), freieNachbarn(nach.brett, g)])) aus.push(['Regel 4', 'Steine, Gefangene oder Freiheiten nach dem Zug kommen beim Nachzählen anders heraus']);
  return aus;
}
/* Eine gesuchte Entscheidung. z: Datensatz, original: Datensatz der unveränderten Engine oder undefined. Rückgabe die Eingabe für fragen.js samt Stellung und den
   Zahlen zu KataGo, oder null, wenn etwas nicht stimmt. Eine Entscheidung ohne Suche kommt als {ohneSuche} zurück. */
function entscheidung(plan, s, z, original, alle) {
  const st = P.stellungVon(plan.spiel.get(s.partie).zuege, s), seite = s.amZug, vorher = alle.length, nenne = (regel, text) => alle.push(`${regel}: ${s.id}: ${text}`), gelost = name => plan[name].includes(s.id), hash = M.stellungsHash(st.brett, st.gefangen, st.amZug);
  if (z.stellung !== hash) { nenne('Vollständigkeit', 'gerechnet auf einer anderen Stellung'); return null; }
  if (gelost('gegenprobe') && original.stellung !== hash) nenne('Regel 6', 'Gegenprobe auf einer anderen Stellung');
  /* Jeder Datensatz hat nur die Angaben, die zu ihm gehören. Ein Ausfall mit Rest einer Suche ist ein Widerspruch: Er nähme eine gerechnete Entscheidung aus der Stichprobe. */
  const nur = (regel, wer, x, ...angaben) => { const weitere = Object.keys(x).filter(k => !['id', 'stellung', ...angaben].includes(k)); if (weitere.length) nenne(regel, `${wer} nennt auch ${weitere.join(', ')}`); }, wennGelost = name => gelost(name) ? [name] : [];
  const farbtausch = bretter => { if (gelost('farbtausch') && !gleich(z.farbtausch, {bretter, falsch: 0})) nenne('Regel 4', 'der Farbtausch fehlt oder ergibt nicht das Erwartete'); };
  if (z.ohneSuche !== undefined) {
    if (typeof z.ohneSuche !== 'string' || !z.ohneSuche.trim()) nenne('Regel 3', 'Ausfall ohne Grund');
    nur('Regel 3', 'der Ausfall', z, 'ohneSuche', ...wennGelost('farbtausch'));
    farbtausch(1);
    if (gelost('gegenprobe') && original.ohneSuche !== z.ohneSuche) nenne('Regel 6', 'die unveränderte Engine sucht hier');
    else if (gelost('gegenprobe')) nur('Regel 6', 'der Ausfall in der Gegenprobe', original, 'ohneSuche');
    return alle.length > vorher ? null : {ohneSuche: z.ohneSuche};
  }
  const wurzel = wurzelFehler(z, st);
  if (wurzel) { nenne('Vollständigkeit', wurzel); return null; }
  if (!Array.isArray(z.kandidaten) || !gleich(z.kandidaten.map(k => [k.feld, k.startgewicht]), X.waehleKandidaten(s.id, z.kinder))) { nenne('Vollständigkeit', 'nicht die gelosten Kandidaten'); return null; }
  nur('Vollständigkeit', 'der Datensatz', z, 'zug', 'q', 'kinder', 'kandidaten', 'katago', ...['farbtausch', 'wiederholung'].flatMap(wennGelost).map(x => x === 'wiederholung' ? 'wiederholt' : x));
  farbtausch(z.kandidaten.length * (1 + F.KURZ));
  if (gelost('gegenprobe')) {
    nur('Regel 6', 'die Gegenprobe', original, 'zug', 'q', 'kinder', 'roll');
    if (!gleich([original.zug, original.q, original.kinder], [z.zug, z.q, z.kinder])) nenne('Regel 6', 'Zug, Q oder Wurzelliste der unveränderten Engine weicht ab');
    if (!gleich(original.roll, Object.fromEntries(z.kandidaten.map(k => [k.feld, k.roll && k.roll.heute])))) nenne('Regel 6', 'ein wiederholter Rollout hat einen anderen Wert');
  }
  if (!z.katago || Object.keys(z.katago).length !== z.kandidaten.length) nenne('Regel 7', 'nicht zu jedem Kandidaten genau eine Antwort von KataGo');
  /* Vorsprung aus Sicht der ziehenden Seite, NaN bei einer Absage */
  const urteil = (antworten, feld) => { const frage = L.frageKandidat(s.id, st, feld), u = K.urteil({frage, antwort: (antworten || {})[feld]}, frage); if (u.falsch) nenne('Regel 7', `${M.zuGtp(feld)}: ${u.falsch}`); return u.vorsprung === undefined ? NaN : vz(seite) * u.vorsprung; };
  const kandidaten = z.kandidaten.map(k => {
    const fehler = brettFehler(k, X.nachKandidat(st, k.feld), seite), ketten = s.t === P.SPAET ? Z.angrenzendeKetten(st.brett, k.feld, seite) : null;
    for (const [regel, text] of fehler) nenne(regel, `${M.zuGtp(k.feld)}: ${text}`);
    if (s.t === P.SPAET && Z.angrenzendeKettenZweitens(st.brett, k.feld, seite) !== ketten) nenne('Regel 5', `${M.zuGtp(k.feld)}: die zweite Zählung ergibt eine andere Zahl angrenzender Ketten`);
    return {feld: k.feld, kg: urteil(z.katago, k.feld), ketten, nach: k.nach, roll: k.roll};
  });
  /* Betrag, um den KataGo sich beim ersten Kandidaten selbst widerspricht; undefined ohne zwei Urteile */
  let wiederholt;
  if (Object.keys(z.wiederholt || {}).some(feld => feld !== String(kandidaten[0].feld))) nenne('Regel 7', 'eine wiederholte Antwort gehört nicht zum ersten Kandidaten');
  if (gelost('wiederholung')) { const d = Math.abs(urteil(z.wiederholt, kandidaten[0].feld) - kandidaten[0].kg); if (!Number.isNaN(d)) wiederholt = d; }
  return alle.length > vorher ? null : {st, kandidaten, wiederholt};
}

/* ── Auswerten ──────────────────────────────────────────────────────────── */
/* Was auch ein ungültiger Lauf nennt: wie viele Partien gelesen sind und jeden Absturz darin, ungeprüft. Kein Ergebnis, nur Technik. */
const technik = (partien, konfig) => ({gelesenePartien: partien.length, abstuerze: P.abstuerzeUngeprueft(partien, konfig)});
/* daten: {partien, koepfe, zeilen, original, metas, partienDateien, rohDateien}, die letzten beiden sind Verstöße an den Dateien. bekannt: Normalformen aus B und C1. o: {commit, werkzeug, konfig, lauf} */
function auswerten(daten, bekannt, o) {
  const {konfig} = o, meta = {commit: o.commit, werkzeug: o.werkzeug}, plan = A.pruefePlan(daten, bekannt, meta, konfig), alle = plan.gruende;
  const maschinen = l => l.map(x => ({teil: x.teil, ...x.umgebung})), kopf = {commit: o.commit, stand: M.STAND, lauf: o.lauf, umgebung: {partien: maschinen(daten.koepfe), rechnen: maschinen(daten.metas)}}, ungueltig = () => ({...kopf, gueltig: false, gruende: [...new Set(alle)], ...technik(daten.partien, konfig)});
  if (alle.length) return ungueltig();
  alle.push(...daten.rohDateien, ...A.pruefeKoepfe('Rechnung', daten.metas, konfig.teile, {...A.kopfSoll(meta), katago: M.KATAGO_SHA, netz: M.NETZ_SHA, konfiguration: M.DATEIEN.cfg[1]}));
  const da = ordne(plan.entscheidungen.map(e => e.id), daten.zeilen, 'Rohdaten', 'Regel 3', alle), original = ordne(plan.gegenprobe, daten.original, 'Gegenprobe', 'Regel 6', alle);
  if (alle.length) return ungueltig();

  const liste = [], ausfaelle = [...plan.ausfaelle], benutzt = [], abgelehnt = [], wiederholt = new Map();
  let urteile = 0;
  for (const s of plan.entscheidungen) {
    const e = entscheidung(plan, s, da.get(s.id), original.get(s.id), alle);
    if (!e) continue;
    if (e.ohneSuche) { ausfaelle.push({id: s.id, grund: `ohne Suche: ${e.ohneSuche}`}); continue; }
    urteile += e.kandidaten.length;
    abgelehnt.push(...e.kandidaten.filter(k => Number.isNaN(k.kg)).map(k => `${s.id} ${M.zuGtp(k.feld)}`));
    if (e.wiederholt !== undefined) wiederholt.set(s.id, e.wiederholt);
    const b = Q.bereite({...s, kandidaten: e.kandidaten});
    for (const m of Q.MESSUNGEN) if (!(Math.abs(b.werte[m].vorher.ersetzt - b.werte[m].vorher.heute) <= NIVEAU)) alle.push(`Regel 8: ${s.id}: „ersetzt“ verschiebt in ${m} das Mittel vor dem tanh`);
    liste.push(b);
    benutzt.push({partie: s.partie, brett: M.normalform(e.st.brett)});
  }
  if (alle.length) return ungueltig();
  if (abgelehnt.length > konfig.ohneUrteil * urteile) alle.push(`Regel 7: KataGo lehnt ${abgelehnt.length} von ${urteile} Urteilen ab`);
  /* Gelost sind mehr als nötig, weil eine Entscheidung ohne Suche oder ohne Urteil nichts zum Wiederholen hat. Es zählen die ersten in der Reihenfolge des Loses. */
  const betraege = plan.wiederholung.filter(id => wiederholt.has(id)).slice(0, konfig.wiederholung).map(id => wiederholt.get(id)), betrag = betraege.reduce((a, b) => a + b, 0) / betraege.length;
  if (betraege.length < konfig.wiederholung) alle.push(`Regel 7: nur ${betraege.length} statt ${konfig.wiederholung} wiederholte Urteile`);
  else if (!(betrag <= konfig.wiederholungPunkte)) alle.push(`Regel 7: ${konfig.wiederholung} wiederholte Urteile weichen im Mittel um mehr als ${konfig.wiederholungPunkte} Punkt ab`);
  if (alle.length) return ungueltig();

  const {gruppe, quellen} = P.gruppiere(plan.spiel, benutzt, konfig);
  for (const e of liste) e.gruppe = gruppe.get(e.partie);
  let ergebnis;
  /* statistik.js der Zugpaar-Diagnose nennt einen nicht endlichen Wert „Regel 10“, hier ist das Regel 9 */
  try { ergebnis = Q.ergebnis(liste, quellen, konfig); } catch (e) { if (!(e instanceof T.WerkzeugFehler)) throw e; alle.push(e.message.replace(/^Regel \d+/, 'Regel 9')); return ungueltig(); }
  /* Gelost wird vor der Suche. An wie vielen gelosten Stellungen die Engine dann wirklich gesucht hat, nennt der Bericht. */
  const geprueft = name => ({gelost: plan[name].length, mitSuche: plan[name].filter(id => da.get(id).ohneSuche === undefined).length});
  return {...kopf, gueltig: true, gruende: [], umfang: {partien: konfig.partien, geplant: plan.entscheidungen.length + plan.ausfaelle.length, benutzt: liste.length, mitPaar: liste.filter(e => e.paare.length).length, urteile, ziehungen: konfig.ziehungen, gruppen: Object.fromEntries(quellen.map(q => [q.name.split('/')[1], q.gruppen.length])), geduldeteAbstuerze: konfig.abstuerze, gegenprobe: geprueft('gegenprobe'), farbtausch: geprueft('farbtausch')},
          ausfaelle, abstuerze: plan.abstuerze, abgelehnt, wiederholung: {n: betraege.length, betrag}, ...ergebnis};
}

/* ── Text ───────────────────────────────────────────────────────────────── */
const komma = (x, n = 1) => x.toFixed(n).replace('.', ','), tausend = n => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), vorz = (x, n = 1) => (x < 0 ? '−' : '+') + komma(Math.abs(x), n);
const anteil = (n, von) => von ? `${komma(100 * n / von)} %` : '–', tabelle = (kopf, zeilen, links = 1) => [kopf, kopf.map((_, i) => i < links ? '---' : '---:'), ...zeilen].map(z => `| ${z.join(' | ')} |`).concat('');
/* Wert und Intervall in Prozent oder Prozentpunkten; ungültige Ziehungen werden genannt, wenn es welche gibt */
const zelle = (m, f = vorz) => m.wert === null ? '–' : `${f(100 * m.wert)} ${m.ci ? `[${f(100 * m.ci[0])}; ${f(100 * m.ci[1])}]` : 'kein Intervall'}${m.ungueltig ? ` (ungültige Ziehungen: ${tausend(m.ungueltig)})` : ''}`;
const liste = (l, n = 30) => l.slice(0, n).join(', ') + (l.length > n ? ` und ${l.length - n} weitere` : '');
/* Ende eines Programms, wie Node es meldet: Exit-Code und Signal, eines davon ist null */
const ende = ursache => ursache.replace(/^code null, signal /, 'Signal ').replace(/^code (\d+), signal null$/, 'Exit $1');
const NAMEN = {heute: 'heute', ersetzt: 'ersetzt', verschoben: 'verschoben', weggelassen: 'weggelassen', einmal: 'einmal gezählt'};

function textErgebnis(a) {
  const u = a.urteile, g = a.C3, {K: k} = g.vergleiche, d200 = g.zeiten.find(x => x.t === P.SPAET), lies = x => x ? `**${x.lesart}**${x.gruende.length ? ` (${x.gruende.join('; ')})` : ''}` : 'nicht beurteilt, weil Frage 1 nicht zutrifft';
  return ['## Ergebnis', '', 'D ist die Trefferquote mit „ersetzt“ minus die mit „heute“, in Prozentpunkten und in C3 (64 Rollouts).', '',
    ...tabelle(['Frage', 'Größe', 'Entscheidungen', 'Wert und Intervall', 'Lesart'], [
      ['1: Ordnet der Bewerter bei Zug 200 besser, wenn eigene Freiheiten nichts mehr unterscheiden?', 'D₂₀₀', tausend(d200.entscheidungen), `${zelle(d200.ersetzt)}, 95 %`, lies(u.frage1)],
      ['2: Ist das bei Zug 200 anders als früher?', 'D₂₀₀ minus Mittel aus D₈₀, D₁₂₀, D₁₆₀', g.zeiten.map(x => tausend(x.entscheidungen)).join(' / '), `${zelle(g.frage2)}, 97,5 %`, lies(u.frage2)],
      ['3: Liegt es an Verbindungszügen?', 'K', tausend(k.K.n), `${zelle(k.K)}, 97,5 %`, lies(u.frage3)],
      ['3, Zusatzbedingung', 'D_V an denselben Entscheidungen', tausend(k.D.n), `${zelle(k.D)}, 97,5 %`, 'muss für „trifft zu“ über null liegen'],
      ['Sicherheitskriterium', 'D_ges', g.zeiten.map(x => tausend(x.entscheidungen)).join(' / '), `${zelle(g.gesamt)}, 95 %`, lies(u.sicherheit)]], 5),
    ...(u.gegenprobe ? [`Gegenproben zu Frage 3: K_verb ist ${u.gegenprobe.verbinden}, K_lose ist ${u.gegenprobe.lose}.`, '', ...u.zusaetze.map(x => `- **„${x}“**`), ''] : []),
    /* „diesen Zusatz“ meint in §5 die Zeile darüber, die hier fehlt */
    '**Was daraus folgt (§5):**', '', ...tabelle(['Ergebnis', 'Folge'], u.folgen.map(f => [f.ergebnis.replace('ohne diesen Zusatz', `ohne den Zusatz „${Q.ZUSATZ.verbinden}“`), f.folge]), 2), Q.IMMER, ''];
}
function textMessung(g, m) {
  const zeiten = g.zeiten, reihe = (name, f) => [name, ...zeiten.map(f)], stark = s => `**${s}**`, prozent = x => zelle(x, komma);
  const vergleich = (name, x) => [name, tausend(x.K.n), zelle(x.K), zelle(x.D)];
  return [`## ${m === 'C3' ? 'C3: nach 64 Rollouts' : 'B: direkt nach dem Zug, nur beschreibend'}`, '', ...(m === 'B' ? ['Hier ordnen „ersetzt“ und „weggelassen“ gleich, ebenso „verschoben“ und „heute“.', ''] : []),
    ...tabelle(['Zeitpunkt', ...zeiten.map(x => x.t)], [reihe('Entscheidungen mit Paar', x => tausend(x.entscheidungen)), reihe('Paare', x => tausend(x.paare)), reihe('Trefferquote heute, in %', x => prozent(x.heute)), reihe('**D: ersetzt − heute**', x => stark(zelle(x.ersetzt))),
      reihe('verschoben − heute', x => zelle(x.verschoben)), reihe('weggelassen − heute', x => zelle(x.weggelassen)), reihe('weggelassen − verschoben', x => zelle(x.rest)), reihe('einmal gezählt − heute', x => zelle(x.einmal)), reihe('eigene Freiheiten allein, in %', x => prozent(x.teil))]),
    'Mittleres Q als Maß für das Niveau:', '', ...tabelle(['Zeitpunkt', ...zeiten.map(x => x.t)], Q.BEWERTER.map(b => reihe(NAMEN[b], x => x.niveau[b] === null ? '–' : vorz(x.niveau[b], 3)))),
    `D₂₀₀ minus Mittel der drei früheren: ${zelle(g.frage2)} (97,5 %). D_ges: ${zelle(g.gesamt)} (95 %).`, '',
    '**Innerhalb derselben Entscheidung, Zug 200** (97,5 %)', '', ...tabelle(['Vergleich', 'gemeinsame Entscheidungen', 'Unterschied', 'D der ersten Gruppe'], [vergleich('K: verbindend (V) gegen Rest (R)', g.vergleiche.K), vergleich('K_verb: verbindend gegen angeschlossen, Gegenstück gleiche Art', g.vergleiche.K_verb), vergleich('K_lose: angeschlossen gegen lose, Gegenstück gleiche Art', g.vergleiche.K_lose), vergleich('K mit „einmal gezählt“', g.einmal)]),
    '**Woraus D₂₀₀ besteht:** Beiträge über alle Paare der Entscheidung, sie ergeben zusammen D₂₀₀', '', ...tabelle(['Art des Paars', 'Beitrag'], g.beitraege.map(b => [b.art, zelle(b)])),
    '**D über alle Entscheidungen mit einem solchen Paar, Zug 200**', '', ...tabelle(['Paare', 'Entscheidungen', 'D'], [['V: genau ein Zug verbindet', g.teile.V], ['R: alle anderen', g.teile.R], ['V⁺: der verbindende Zug ist nach KataGo der bessere', g.teile['V⁺']], ['V⁻: er ist der schlechtere', g.teile['V⁻']]].map(([name, x]) => [name, tausend(x.n), zelle(x)])),
    'Ein Plus bei V⁺ ist kein Beleg: „ersetzt“ hebt verbindende Züge meist an, die guten wie die schlechten (§4).', '',
    '**D nach Herkunft und Farbe**', '', ...tabelle(['', ...P.ZEITEN], [...new Set(g.teilgruppen.map(x => x.name))].map(name => [name, ...P.ZEITEN.map(t => { const x = g.teilgruppen.find(y => y.name === name && y.t === t); return `${zelle(x)}, ${tausend(x.n)} Fälle`; })]))];
}
function textUmfang(a) {
  const u = a.umfang, h = a.zugarten, summe = o => Object.values(o).reduce((x, y) => x + y, 0), gruende = new Map();
  /* Ohne Suche lässt sich an einer gelosten Stellung weniger prüfen. Das steht dabei. */
  const gelost = (l, mit, ohne) => `an ${tausend(l.mitSuche)} von ${tausend(l.gelost)} gelosten Stellungen ${mit}` + (l.mitSuche < l.gelost ? `, an ${tausend(l.gelost - l.mitSuche)} ohne Suche ${ohne}` : '');
  for (const x of a.ausfaelle) gruende.set(x.grund, [...(gruende.get(x.grund) || []), x.id]);
  return ['## Zugarten bei Zug 200', '', ...tabelle(['Art des Zugs', 'Kandidaten', 'Anteil'], Z.ZUGARTEN.map(x => [x, tausend(h.kandidaten[x]), anteil(h.kandidaten[x], summe(h.kandidaten))])), ...tabelle(['Art des Paars', 'Paare', 'Anteil'], Z.PAARARTEN.map(x => [x, tausend(h.paare[x]), anteil(h.paare[x], summe(h.paare))])),
    ...tabelle(['Entscheidungen mit mindestens einem Paar', 'Zahl', `Anteil an ${tausend(h.entscheidungen)}`], [['aus V', 'V'], ['aus R', 'R'], ['aus V und aus R, für Frage 3', 'V und R'], ['aus beiden Gruppen für K_verb', 'K_verb'], ['aus beiden Gruppen für K_lose', 'K_lose']].map(([name, k]) => [name, tausend(h.mit[k]), anteil(h.mit[k], h.entscheidungen)])),
    `In ${tausend(h.verbindenderBesser.besser)} von ${tausend(h.verbindenderBesser.paare)} Paaren aus V ist der verbindende Zug nach KataGo der bessere (${anteil(h.verbindenderBesser.besser, h.verbindenderBesser.paare)}).`, '',
    '## Umfang und Ausfälle', '', `- ${P.QUELLEN.map(q => `${tausend(u.partien[q])} Partien ${P.HERKUNFT[q]}`).join(', ')}. GNU Go wurde ${tausend(a.abstuerze.length)}-mal nach einem Absturz neu gestartet und stürzte ${a.abstuerze.filter(x => x.wiederholt).length}-mal an derselben Stelle wieder ab, geduldet sind höchstens ${u.geduldeteAbstuerze}.`,
    ...a.abstuerze.map(x => `- Absturz in Partie ${x.partie} (Nr. ${x.nr}, Seed ${x.seed}): nach ${x.zuege} Zügen bei \`${x.befehl}\`, ${ende(x.ursache)}. Neustart mit Seed ${x.neustart}: ${x.wiederholt ? 'Absturz an derselben Stelle, die Partie fällt weg' : 'Partie zu Ende gespielt'}.`),
    `- ${tausend(u.geplant)} Entscheidungen geplant, ${tausend(a.ausfaelle.length)} ausgefallen, ${tausend(u.benutzt)} benutzt, davon ${tausend(u.mitPaar)} mit mindestens einem Paar.`, ...[...gruende].map(([grund, ids]) => `- Ausgefallen, ${grund}: ${ids.length} (${liste(ids)})`),
    `- ${tausend(u.urteile)} Urteile von KataGo, ${tausend(a.abgelehnt.length)} abgelehnt${a.abgelehnt.length ? ` (${liste(a.abgelehnt)})` : ''}. ${a.wiederholung.n} wiederholte Urteile weichen im Mittel um ${komma(a.wiederholung.betrag, 2)} Punkte ab.`,
    `- Gegenprobe mit der unveränderten Engine: ${gelost(u.gegenprobe, 'Zug, Q, Wurzelliste und alle Rollouts gleich', 'nur der Grund gleich')}. Farbtausch: ${gelost(u.farbtausch, 'alle Bretter geprüft', 'nur das Ausgangsbrett')}.`,
    `- ${tausend(u.ziehungen)} Ziehungen über ganze Gruppen: ${Object.entries(u.gruppen).map(([name, n]) => `${tausend(n)} ${{selbstspiel: 'Selbstspiel', gnugo: 'GNU Go', fuego: 'Fuego'}[name]}`).join(', ')}.`];
}
/* Absturz ohne Prüfung, für einen ungültigen Lauf. Was nicht aufgezeichnet ist, steht als „unbekannt“ da. */
function textAbsturz(x) {
  const wert = w => w === null || w === undefined ? 'unbekannt' : w, stelle = y => `nach ${wert(y.zuege)} Zügen bei ${y.befehl === null ? 'unbekanntem Befehl' : `\`${y.befehl}\``}, ${y.ursache === null ? 'Ursache unbekannt' : ende(y.ursache)}`;
  const danach = [...(x.wiederholt ? ['Absturz an derselben Stelle'] : x.weitere.map(y => `erneuter Absturz ${stelle(y)}`)), x.abgebrochen ? 'Partie abgebrochen' : 'Partie zu Ende gespielt'].join(', ');
  return `- Absturz in Partie ${wert(x.partie)} (Nr. ${wert(x.nr)}, Seed ${wert(x.seed)}): ${stelle(x)}. ${x.neustart === null ? 'Seed des Neustarts unbekannt' : `Neustart mit Seed ${x.neustart}`}: ${danach}.`;
}
function bericht(a) {
  const z = ['<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->', '# Messung zu den eigenen Freiheiten', '',
    `- Vorabfestlegung: \`${P.DOC}\``, `- Commit \`${a.commit}\`, Engine vom Stand \`${a.stand}\``, `- **${a.gueltig ? 'Gültig' : 'KEIN URTEIL'}**`, ''];
  if (!a.gueltig) return [...z, 'Gründe:', '', ...a.gruende.slice(0, 30).map(g => `- ${g}`), ...(a.gruende.length > 30 ? [`- und ${a.gruende.length - 30} weitere`] : []), '',
    `Abstürze von GNU Go, wie aufgezeichnet und nicht geprüft: in ${tausend(a.abstuerze.length)} von ${tausend(a.gelesenePartien)} gelesenen Partien.`, '', ...a.abstuerze.map(textAbsturz)].join('\n').trimEnd() + '\n';
  return [...z, ...textErgebnis(a), ...textMessung(a.C3, 'C3'), ...textMessung(a.B, 'B'), ...textUmfang(a)].join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

/* ── Schreiben ──────────────────────────────────────────────────────────── */
function ladeRoh(dir, konfig) {
  const teile = P.rechenTeile(konfig), zuTeil = z => teile.get(String(z.id).split('-')[0]), {daten, gruende} = A.ladeTeile(dir, 'Rechnung', konfig, {zeilen: ['roh', 'jsonl.gz', A.leseZeilen, zuTeil], original: ['original', 'jsonl.gz', A.leseZeilen, zuTeil], metas: A.kopfdatei('meta')});
  return {...daten, rohDateien: gruende};
}
function schreibe(o) {
  const konfig = A.konfigVon(o), lauf = process.env.GITHUB_RUN_ID || null;
  /* Was ein früherer Aufruf hier geschrieben hat, darf nicht neben dem neuen Bericht liegen bleiben, erst recht keine Rohdaten neben KEIN URTEIL */
  for (const datei of ['ergebnis.json', 'bericht.md', 'partien.jsonl.gz', 'rohdaten.jsonl.gz', 'gegenprobe.jsonl.gz']) fs.rmSync(path.join(o.aus, datei), {force: true});
  const daten = {...A.ladePartien(o.partien, konfig), ...ladeRoh(o.roh, konfig)};
  let a;
  try {
    a = auswerten(daten, o.bekannt || A.ausArchiv(), {commit: o.commit, werkzeug: A.leseJson(path.join(o.alt, 'meta.json')).werkzeug, konfig, lauf});
  } catch (e) {
    /* Messstand fehlt, Archiv passt nicht oder ein Datensatz bringt die Prüfung zum Absturz: kein Urteil, der Grund steht im Bericht */
    console.error(e.stack || String(e));
    a = {commit: o.commit, stand: M.STAND, lauf, gueltig: false, gruende: [`Abbruch: ${e.message}`, ...daten.partienDateien, ...daten.rohDateien], ...technik(daten.partien, konfig)};
  }
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(a, null, 1) + '\n');
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), bericht(a));
  /* Rohdaten nur zu einem gültigen Lauf: Auch aus ihnen ließe sich ein Ergebnis ablesen */
  if (a.gueltig) {
    L.schreibeZeilen(path.join(o.aus, 'partien.jsonl.gz'), daten.partien);
    L.schreibeZeilen(path.join(o.aus, 'rohdaten.jsonl.gz'), daten.zeilen);
    L.schreibeZeilen(path.join(o.aus, 'gegenprobe.jsonl.gz'), daten.original);
  }
  console.log(a.gueltig ? 'Bericht gültig' : 'KEIN URTEIL, Gründe in bericht.md');
  return a.gueltig ? 0 : 1;
}

module.exports = {ordne, wurzelFehler, brettFehler, entscheidung, auswerten, bericht, ladeRoh, schreibe};
