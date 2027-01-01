// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, technische Vorprüfung (docs/punkte-bewertung-stufe2-vorabfestlegung.md §2): Zeitbedarf der Zählfunktion, Kalibrierung auf zehn Runnern, Vergleich vollständiger
   Suchen mit A (heute), B (bisherige Zählung) und C (schnellere Zählung). Keine Partien, keine Aussage zur Spielstärke. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const M = require('../bewertung-messlatte/material.js'), A = require('../aufgabe-q/lauf.js'), P = require('./plan.js'), K = require('./kalibrierung.js'), Z = require('./zustand.js'), V = require('./pruefung.js'), Zeit = require('./zeit.js'), B = require('./bericht.js');
const {Prozess} = require('./suche.js'), {Protokoll} = require('./protokoll.js'), T_ = require('../bewertung-messlatte/statistik.js');

const jobName = j => `job-${String(j).padStart(2, '0')}`, PERM = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA'];
const reihenfolge = i => PERM[i % 6];   /* die Stellungen sind schon gelost, jede Reihenfolge kommt bei 120 Stellungen 20-mal vor */

/* ── Messen ─────────────────────────────────────────────────────────────── */
/* Ein Prozess mit A, derselbe Ablauf in Vorprüfung und Hauptlauf */
async function kalibriere(alt, k = P.KONFIG) {
  const p = new Prozess(path.join(alt, 'index.html'));
  try { return await K.messe((nr, budget) => p.frage({was: 'suche', nr, punkte: false, budget}), k.stellungen, k); } finally { p.ende(); }
}
/* Drei Prozesse, immer nur einer rechnet. Alle drei werden aufgewärmt. Rückgabe [{A, B, C}] in der Reihenfolge des Satzes */
async function vergleiche(alt, budget, n = P.KONFIG.stellungen, aufwaermen = P.VOR.aufwaermen) {
  const p = {A: new Prozess(path.join(alt, 'index.html')), B: new Prozess(path.join(alt, 'referenz.html')), C: new Prozess(path.join(alt, 'index.html'))}, suche = (wer, nr) => p[wer].frage({was: 'suche', nr, punkte: wer !== 'A', budget}), aus = [];
  try {
    for (let i = 0; i < aufwaermen; i++) for (const wer of reihenfolge(i)) await suche(wer, i);
    for (let i = 0; i < n; i++) { const m = {}; for (const wer of reihenfolge(i)) m[wer] = await suche(wer, i); aus.push(m); }
    return aus;
  } finally { for (const x of Object.values(p)) x.ende(); }
}
/* Die Zählfunktion: bisher gegen neu auf demselben Runner, in getrennten Prozessen nacheinander */
async function zaehlfunktion(alt) {
  const p = {alt: new Prozess(path.join(alt, 'referenz.html')), neu: new Prozess(path.join(alt, 'index.html'))};
  try {
    const kuenstlich = P.kuenstliche(), enden = (await p.neu.frage({was: 'enden'})).map(t => Uint8Array.from(Buffer.from(t, 'base64'))), alle = [...kuenstlich, ...enden];
    P.geprueft('Testbretter', P.BRETTER_SHA, P.brettSumme(alle), true);
    const bretter = alle.map(b => Buffer.from(b).toString('base64')), durchgaenge = [];
    for (const x of ['alt', 'neu']) await p[x].frage({was: 'bretter', bretter});
    const einer = async (folge, aufwaermen) => { const d = {beginnt: folge[0], aufwaermen}; for (const x of folge) d[x] = await p[x].frage({was: 'zaehle'}); durchgaenge.push(d); };
    for (let i = 0; i < 2; i++) await einer(['alt', 'neu'], true);
    for (let i = 0; i < P.VOR.durchgaenge; i++) await einer(i % 2 ? ['neu', 'alt'] : ['alt', 'neu'], false);
    return {bretter: alle.length, kuenstlich: kuenstlich.length, enden: enden.length, durchgaenge};
  } finally { p.alt.ende(); p.neu.ende(); }
}

/* ── Auswerten ──────────────────────────────────────────────────────────── */
function werteZaehlungAus(r) {
  const gruende = [], g = t => gruende.push(`Zählfunktion: ${t}`);
  if (!r) return {gruende: ['Zählfunktion: Messung fehlt']};
  const d = r.durchgaenge, echte = d.filter(x => !x.aufwaermen), werte = new Set(d.flatMap(x => [x.alt.werte, x.neu.werte]));
  if (!(r.bretter >= 1000) || d.some(x => x.alt.n !== r.bretter || x.neu.n !== r.bretter)) g('nicht jeder Durchgang umfasst alle Bretter');
  if (d.length - echte.length !== 2 || echte.length !== P.VOR.durchgaenge || echte.filter(x => x.beginnt === 'alt').length !== P.VOR.durchgaenge / 2) g('Zahl oder Reihenfolge der Durchgänge stimmt nicht');
  if (werte.size !== 1) g('die Punktzahlen stimmen nicht überein');
  if (d.some(x => !x.alt.unveraendert || !x.neu.unveraendert)) g('ein Brett wurde verändert');
  if (d.some(x => !(x.alt.ms > 0 && x.neu.ms > 0))) g('Zeiten fehlen');
  const quotienten = echte.map(x => x.neu.ms / x.alt.ms), median = quotienten.length ? K.median(quotienten) : null;
  return {gruende, bretter: r.bretter, kuenstlich: r.kuenstlich, enden: r.enden, quotienten, median, ersparnis: median === null ? null : 100 * (1 - median), usAlt: K.median(echte.map(x => 1000 * x.alt.ms / r.bretter)), usNeu: K.median(echte.map(x => 1000 * x.neu.ms / r.bretter))};
}
/* Ein Vergleich eines Runners: Verstöße und die Suchen für zeit.js */
function werteVergleichAus(job, T, liste, n = P.KONFIG.stellungen) {
  const gruende = [], suchen = [];
  if (!Array.isArray(liste) || liste.length !== n) return {gruende: [`${jobName(job)}: Vergleich mit ${Array.isArray(liste) ? liste.length : 0} statt ${n} Stellungen`], suchen};
  liste.forEach((m, i) => { for (const wer of 'ABC') { const f = Array.isArray(m[wer]) ? K.pruefeSuche(m[wer], T, wer !== 'A') : ['Messung fehlt']; if (f.length) gruende.push(`${jobName(job)}: Stellung ${i}, Variante ${wer}: ${f.join(', ')}`); else suchen.push({job, wer, nr: i, ms: m[wer][3] - m[wer][2], T, sims: m[wer][0], grund: m[wer][4]}); } });
  return {gruende, suchen};
}
function simsUebersicht(suchen) {
  const nach = new Map(suchen.map(s => [`${s.job}|${s.nr}|${s.wer}`, s.sims])), q = (a, b) => suchen.filter(s => s.wer === a).map(s => s.sims / nach.get(`${s.job}|${s.nr}|${b}`));
  return {...Object.fromEntries([...'ABC'].map(w => [w, Zeit.lage(suchen.filter(s => s.wer === w).map(s => s.sims))])), 'C/B': Zeit.lage(q('C', 'B')), 'C/A': Zeit.lage(q('C', 'A'))};
}
/* Ausfälle je Job, damit auch der lesbare Bericht sie nennt. Auf das Urteil wirken sie nur über zustand.js. */
const ausfaelle = (name, z) => ({name, abbrueche: z.abbruecheGesamt, fehlstarts: z.fehlstartsGesamt, imHalt: z.fehlstartsImHalt, abgebrocheneStarts: z.startAbgebrochenGesamt, angehalten: !z.verstoesse.length && Z.naechstes(z, Infinity).tun === 'angehalten'});
/* jobs: [{job, zustand, pruefung: Gründe aus dem Nachrechnen, vergleich: Liste | null}]. Rückgabe {stand: 'bestanden' | 'nicht bestanden' | 'ungültig' | 'offen', gruende, …}.
   'nicht bestanden' und 'ungültig' heißen beide: kein Hauptlauf in dieser Fassung. */
function werteAus(jobs, zaehlung, k = P.KONFIG, zaehlungFehler = [], zaehlungZustand = null) {
  const ungueltig = [], durchgefallen = [], offen = [], kal = [], suchen = [], z = werteZaehlungAus(zaehlung);
  ungueltig.push(...zaehlungFehler.map(v => `Zählfunktion: ${v}`));
  if (zaehlung) ungueltig.push(...z.gruende); else if (!zaehlungFehler.length) offen.push('Messung der Zählfunktion');
  for (let j = 1; j <= P.VOR.jobs; j++) {
    const x = jobs.find(y => y.job === j);
    if (!x) { ungueltig.push(`${jobName(j)}: Protokoll fehlt oder ist nicht lesbar`); continue; }
    ungueltig.push(...x.zustand.verstoesse.map(v => `${jobName(j)}: ${v}`), ...x.pruefung.map(v => `${jobName(j)}: ${v}`));
    const fertig = x.zustand.kalibrierungen.filter(y => y.status === 'bestätigt' || y.status === 'verfehlt');
    kal.push(...fertig.map(y => ({job: j, ...y})));
    if (!x.zustand.verstoesse.length && (x.zustand.offen || Z.naechstes(x.zustand, Infinity).tun !== 'fertig')) offen.push(jobName(j));
    if (x.zustand.vergleich) { const v = werteVergleichAus(j, x.zustand.vergleich.T, x.vergleich, k.stellungen); ungueltig.push(...v.gruende); suchen.push(...v.suchen); }
  }
  const verfehlt = kal.filter(y => y.stufe !== 'ziel').length, ueber = kal.filter(y => y.stufe === 'ueber').length, fairness = suchen.length ? Zeit.fairness(suchen, 'C', 'A', k.fair) : null;
  if (verfehlt > P.VOR.verfehlt) durchgefallen.push(`${verfehlt} Kalibrierungen verfehlen das Ziel, erlaubt ist ${P.VOR.verfehlt}`);
  if (ueber) durchgefallen.push(`${ueber} Kalibrierungen liegen über ${k.oberProzent} %`);
  if (fairness && !fairness.ok) durchgefallen.push(`Fairnessquotient ${fairness.wert === null ? 'nicht berechenbar' : fairness.wert.toFixed(5)} außerhalb von ${k.fair.join(' bis ')}`);
  if (!ungueltig.length && !offen.length && !ueber && !(fairness && new Set(suchen.map(s => s.job)).size === P.VOR.vergleich)) ungueltig.push(`Vergleich A/B/C fehlt auf einem der Jobs 1 bis ${P.VOR.vergleich}`);
  const gruende = [...ungueltig, ...durchgefallen];
  return {stand: ungueltig.length ? 'ungültig' : offen.length ? 'offen' : durchgefallen.length ? 'nicht bestanden' : 'bestanden', gruende, offen, zaehlung: z, kalibrierungen: kal, verfehlt, ueber, fairness, suchen, ausfaelle: [...(zaehlungZustand ? [ausfaelle('Zählfunktion', zaehlungZustand)] : []), ...jobs.map(x => ausfaelle(`Job ${x.job}`, x.zustand))], alle: jobs.flatMap(x => x.zustand.kalibrierungen.map(y => ({job: x.job, ...y})))};
}
/* §7 mit den gemessenen T: Stunden für die späten Suchen, Minuten je Teil im ungünstigen Fall mit 400 späten Suchen in jeder der 20 Partien */
function kosten(kal) {
  if (!kal.length) return null;
  const t = kal.map(y => y.T), h = x => 440347 * x / 3600000, zeile = x => ({T: x, stunden: h(x), teil: 60 * h(x) / 150, langerTeil: 20 * 400 * x / 60000, kalibrierung: 120 * (P.KONFIG.startbudget + x) / 60000});
  return {kleinstes: zeile(Math.min(...t)), mittel: zeile(Zeit.mittel(t)), groesstes: zeile(Math.max(...t))};
}

/* ── Text ───────────────────────────────────────────────────────────────── */
function bericht(e, kopf) {
  const {zahl, tabelle} = B, t = ['# Punkte zählen in der Suche, Stufe 2: technische Vorprüfung', '', kopf, ''], z = e.zaehlung, cp = A.clopperPearson(e.verfehlt, e.kalibrierungen.length), ko = kosten(e.kalibrierungen);
  t.push({bestanden: '**Bestanden.** Der Hauptlauf braucht trotzdem den datierten Nachtrag und ein eigenes Go.', offen: `**Noch nicht abgeschlossen:** ${e.offen.join(', ')}.`, 'nicht bestanden': '**Nicht bestanden.** Kein Hauptlauf in dieser Fassung.', 'ungültig': '**Ungültig.** Kein Hauptlauf in dieser Fassung.'}[e.stand], '', ...e.gruende.slice(0, 40).map(g => `- ${g}`), ...(e.gruende.length ? [''] : []));
  const weg = e.ausfaelle.filter(x => x.abbrueche || x.fehlstarts || x.abgebrocheneStarts);
  t.push('## Ausfälle und Fehlstarts', '', ...(weg.length ? tabelle(['Job', 'Abbrüche', 'Fehlstarts', 'davon nach dem Anhalten', 'vor der Registrierung abgebrochene Starts', 'Stand'], weg.map(x => [x.name, x.abbrueche, x.fehlstarts, x.imHalt, x.abgebrocheneStarts, x.angehalten ? 'angehalten' : '–'])) : ['Keine protokolliert.']), '');
  if (z.quotienten) t.push('## Zählfunktion', '', `${z.bretter} Bretter (${z.kuenstlich} künstliche, ${z.enden} Rollout-Enden). Median der Quotienten neu durch bisher ${zahl(z.median, 4)}, Zeitersparnis ${zahl(z.ersparnis, 1)} %. Je Brett bisher ${zahl(z.usAlt, 1)} µs, neu ${zahl(z.usNeu, 1)} µs.`, '', `Einzelne Quotienten: ${z.quotienten.map(q => zahl(q, 4)).join(' / ')}. Eine Mindestersparnis gibt es nicht.`, '');
  t.push('## Kalibrierung', '', `${e.kalibrierungen.length} abgeschlossen, ${e.verfehlt} verfehlen das Ziel${cp ? ` (95-%-Intervall für den Anteil ${zahl(100 * cp.unten)} bis ${zahl(100 * cp.oben)} %)` : ''}, ${e.ueber} über der Obergrenze.`, '',
    ...tabelle(['Job', 'ID', 'Status', 'CPU', 'Node', 'M', 'T ms', 'M₂', 'Abweichung %'], e.alle.map(y => [y.job, y.id, y.status, y.cpu, y.node, zahl(y.M, 1), zahl(y.T), zahl(y.M2, 1), y.abweichung === undefined ? '–' : zahl(100 * y.abweichung, 1)])), '');
  if (e.suchen.length && e.stand === 'ungültig') t.push('## Vergleich vollständiger Suchen', '', 'Nicht ausgewertet, weil die Vorprüfung ungültig ist. Die Messungen stehen in `suchen.jsonl.gz`.', '');
  else if (e.suchen.length) {
    const jobs = [...new Set(e.suchen.map(s => s.job))], teile = [...jobs.map(j => [`Job ${j}`, e.suchen.filter(s => s.job === j)]), ['alle', e.suchen]], f = e.fairness;
    t.push('## Vergleich vollständiger Suchen', '', 'A: heute. B: bisherige Zählung. C: schnellere Zählung. Alle mit dem T ihres Runners.', '', `Fairnessquotient C durch A ${zahl(f.wert, 5)}, zulässig ${f.grenze.map(x => zahl(x, 2)).join(' bis ')} (vorläufig). Je Job ${f.jeJob.map(j => `${j.job}: ${zahl(j.wert, 5)}`).join(', ')}.`, '',
      ...tabelle(B.ZEITKOPF, teile.flatMap(([n, l]) => [...'ABC'].map(w => B.zeitZeile(`${n}, ${w}`, Zeit.diagnose(l.filter(s => s.wer === w)))))), '',
      ...tabelle(['Simulationen: Median / P10 / P90', 'A', 'B', 'C', 'C/B', 'C/A'], teile.map(([n, l]) => { const u = simsUebersicht(l), x = (k, s) => `${zahl(u[k].median, s)} / ${zahl(u[k].p10, s)} / ${zahl(u[k].p90, s)}`; return [n, x('A', 0), x('B', 0), x('C', 0), x('C/B', 3), x('C/A', 3)]; })), '',
      `Median der A-Suchen neben M₂: ${jobs.map(j => { const y = e.kalibrierungen.filter(k => k.job === j).at(-1); return `Job ${j} ${zahl(simsUebersicht(e.suchen.filter(s => s.job === j)).A.median, 1)} neben ${y ? zahl(y.M2, 1) : '–'}`; }).join(', ')}.`, '');
  }
  if (ko) t.push('## Kosten des Hauptlaufs nach §7, neu gerechnet', '', ...tabelle(['', 'T ms', 'späte Suchen h', 'mittlerer Teil min', 'Teil mit 400 späten Suchen je Partie min', 'Kalibrierung je Job min'], [['kleinstes T', ko.kleinstes], ['mittleres T', ko.mittel], ['größtes T', ko.groesstes]].map(([n, x]) => [n, zahl(x.T), zahl(x.stunden, 1), zahl(x.teil, 1), zahl(x.langerTeil, 1), zahl(x.kalibrierung, 1)])), '', 'Einrichtung, Eröffnungen, GNU Go und Wiederanläufe kommen hinzu. Ein Job hat höchstens 350 Minuten.', '');
  return t.join('\n');
}
async function lade(speicher, k = P.KONFIG) {
  const jobs = [], summe = P.planSumme(k); let zaehlung = null;
  for (let job = 1; job <= P.VOR.jobs; job++) {
    const p = new Protokoll(speicher, jobName(job)), {bruch} = await p.lade(), zustand = Z.spieleNach(p.ereignisse, {k, job, planSumme: summe}), pruefung = bruch ? [bruch] : [];
    for (const y of zustand.kalibrierungen) if (y.daten) pruefung.push(...V.pruefeKalibrierung(() => p.datensatz(y), y, k.stellungen, k));
    let vergleich = null; try { if (zustand.vergleich) vergleich = p.datensatz(zustand.vergleich); } catch (e) { pruefung.push(e.message); }
    jobs.push({job, zustand, pruefung, vergleich, ereignisse: p.ereignisse});
  }
  const p = new Protokoll(speicher, 'zaehlung'), {bruch} = await p.lade(), z = Z.spieleNach(p.ereignisse, {k, job: 'zaehlung', planSumme: summe}), zaehlungFehler = [...(bruch ? [bruch] : []), ...z.verstoesse];
  try { if (z.zaehlung) zaehlung = p.datensatz(z.zaehlung); } catch (e) { zaehlungFehler.push(e.message); }
  return {jobs, zaehlung, zaehlungFehler, zaehlungZustand: z, zaehlungEreignisse: p.ereignisse};
}
async function schreibe(o, k = P.KONFIG) {
  const {jobs, zaehlung, zaehlungFehler, zaehlungZustand, zaehlungEreignisse} = await lade(o.speicher, k), e = werteAus(jobs, zaehlung, k, zaehlungFehler, zaehlungZustand), f = n => path.join(o.aus, n);
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(f('bericht.md'), bericht(e, `Lauf ${o.lauf}, Werkzeug bei \`${o.commit}\`, Engine bei \`${P.STAND}\`, Referenz \`${P.REFERENZ}\`, Runner \`ubuntu-24.04\`.`));
  if (e.stand !== 'offen') {
    const {suchen, ...rest} = e;
    fs.writeFileSync(f('ergebnis.json'), JSON.stringify({lauf: o.lauf, commit: o.commit, standEngine: P.STAND, referenz: P.REFERENZ, sha: P.SHA, plan: P.planSumme(k), ...rest}, null, 1) + '\n');
    fs.writeFileSync(f('suchen.jsonl.gz'), zlib.gzipSync(suchen.map(s => JSON.stringify(s) + '\n').join('')));
    fs.writeFileSync(f('protokoll.jsonl.gz'), zlib.gzipSync([...jobs, {job: 'zaehlung', ereignisse: zaehlungEreignisse}].map(j => JSON.stringify({job: j.job, ereignisse: j.ereignisse}) + '\n').join('')));
  }
  console.log(`Vorprüfung: ${e.stand}`);
  return e.stand === 'bestanden' ? 0 : e.stand === 'offen' ? 4 : 1;
}

module.exports = {jobName, PERM, reihenfolge, kalibriere, vergleiche, zaehlfunktion, werteZaehlungAus, werteVergleichAus, simsUebersicht, werteAus, kosten, bericht, lade, schreibe};
