// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, Auswertung und Bericht des Hauptlaufs (docs/punkte-bewertung-stufe2-vorabfestlegung.md §5). Bei einem Verstoß gegen §6 KEIN URTEIL mit Gründen, ohne eine
   einzige Ergebniszahl. Solange ein Wiederanlauf offen ist, nur der technische Stand. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const T = require('../bewertung-messlatte/statistik.js'), P = require('./plan.js'), V = require('./pruefung.js'), Zeit = require('./zeit.js');
const {gruppiere} = require('../punkte-bewertung/bericht.js');

const MARKE = 2, SICHER = 0.48, ABSTAND = [10, 30], ALPHA = 0.05, QUELLE = 'punkte-bewertung-stufe2';

/* ── Auswertung ─────────────────────────────────────────────────────────── */
/* zaehle: Brett → Fläche Schwarz − Weiß nach der Zählung des Spiels, ohne Komi. Punkte immer aus Sicht der Zählvorschau. */
function einheiten(paare, zaehle, k) {
  const gruppen = gruppiere(paare, k), sieg = x => x > 0 ? 1 : 0;
  return paare.map(({seed, S, W}, i) => {
    const s = S.r.gnu.stand, w = W.r.gnu.stand, eigenS = zaehle(S.brett) - P.KOMI, eigenW = zaehle(W.brett) - P.KOMI;
    const passNach = (x, farbe) => { const j = x.felder.findIndex((z, n) => n >= k.ab && z < 0 && x.r.farben[n] === farbe); return j < 0 ? null : j + 1; };
    return {seed, gruppe: gruppen[i], merk: {abstand: Math.abs(zaehle(S.stellungen.get(k.ab).brett) - P.KOMI)}, standS: s, standW: w, zuege: [S.felder.length, W.felder.length],
      w: {punkte: (s - w) / 2, siege: (sieg(s) + sieg(-w)) / 2, punkteS: s, punkteW: -w, siegeS: sieg(s), siegeW: sieg(-w), eigen: (eigenS - eigenW) / 2},
      andererSieger: sieg(s) !== sieg(eigenS) || sieg(w) !== sieg(eigenW), pass: {neu: [passNach(S, 'S'), passNach(W, 'W')], heute: [passNach(S, 'W'), passNach(W, 'S')]}};
  });
}
const richtung = ([l, u]) => l > 0 ? 'hilft bei gleicher Suchzeit' : u < 0 ? 'schadet' : 'Richtung offen';
const marke = ([l, u]) => l >= MARKE ? 'mindestens +2 Punkte belegt' : u < MARKE ? '+2 Punkte ausgeschlossen' : 'praktische Relevanz offen';
/* Entscheidung allein aus den ungerundeten Untergrenzen */
const urteil = (ciPunkte, ciSiege) => ({richtung: richtung(ciPunkte), marke: marke(ciPunkte), stufe3: ciPunkte[0] > 0 && ciSiege[0] > SICHER});
function rechne({paare, suchen}, zaehle, k) {
  const e = einheiten(paare, zaehle, k), Z = T.ziehungen([{name: QUELLE, gruppen: [...new Set(e.map(x => x.gruppe))]}], k.ziehungen), alle = [{name: 'alle', hat: () => true}];
  const fasse = (name, teile = alle) => Object.fromEntries(Object.entries(T.mittel(e, name, teile, Z)).map(([t, m]) => [t, {wert: m.mittel, n: m.n, ci: m.n ? T.intervall(m.ziehung, ALPHA) : null}]));
  const [a, b] = ABSTAND, abstaende = [{name: `bis ${a} Punkte`, hat: m => m.abstand <= a}, {name: `über ${a} bis ${b} Punkte`, hat: m => m.abstand > a && m.abstand <= b}, {name: `über ${b} Punkte`, hat: m => m.abstand > b}];
  const punkte = fasse('punkte').alle, siege = fasse('siege').alle, y = e.map(x => x.w.punkte), jeAbstand = [fasse('punkte', abstaende), fasse('siege', abstaende)], pass = wer => Zeit.mittel(e.flatMap(x => x.pass[wer]).filter(x => x !== null));
  const seite = wer => { const l = suchen.filter(s => s.wer === wer); return {...Zeit.diagnose(l, k), suchzeit: Zeit.lage(l.map(s => s.ms)), zugzeit: Zeit.lage(l.map(s => s.zug)), sims: Zeit.lage(l.map(s => s.sims))}; };
  return {startwerte: e.length, gruppen: Z.breite, punkte, siege, streuung: Math.sqrt(y.reduce((s, x) => s + (x - punkte.wert) ** 2, 0) / (y.length - 1)), urteil: punkte.ci && siege.ci ? urteil(punkte.ci, siege.ci) : null,
    vorzeichen: {besser: y.filter(x => x > 0).length, schlechter: y.filter(x => x < 0).length, gleich: y.filter(x => x === 0).length},
    farben: [['Schwarz', 'S'], ['Weiß', 'W']].map(([name, f]) => ({name, punkte: fasse(`punkte${f}`).alle, siege: fasse(`siege${f}`).alle})),
    abstaende: abstaende.map(({name}) => ({name, punkte: jeAbstand[0][name], siege: jeAbstand[1][name]})), eigen: {punkte: fasse('eigen').alle, andererSieger: e.filter(x => x.andererSieger).length},
    zuege: {neuSchwarz: Zeit.mittel(e.map(x => x.zuege[0])), neuWeiss: Zeit.mittel(e.map(x => x.zuege[1]))}, ersterPass: {neu: pass('neu'), heute: pass('heute')}, zeit: {neu: seite('neu'), heute: seite('heute')}, einheiten: e};
}
/* daten: Rückgabe von pruefung.lade. Rückgabe {stand: 'offen' | 'kein-urteil' | 'gueltig', …} */
function werteAus(daten, standard, zaehle, k) {
  if (daten.offen.length && !daten.gruende.length) return {stand: 'offen', offen: daten.offen};
  const x = V.pruefe(daten, standard, k), gruende = [...x.gruende];
  if (!gruende.length && new Set(gruppiere(x.paare, k)).size < 2) gruende.push('Nr. 5: weniger als zwei Gruppen übrig');
  if (gruende.length) return {stand: 'kein-urteil', gruende};
  const r = rechne(x, zaehle, k);
  if (!r.urteil || ![r.punkte.wert, r.siege.wert, ...r.punkte.ci, ...r.siege.ci].every(Number.isFinite)) return {stand: 'kein-urteil', gruende: ['Nr. 5: ein für die Entscheidung nötiger Wert ist nicht endlich']};
  const sims = job => { const l = x.suchen.filter(s => s.job === job && s.wer === 'heute').map(s => s.sims); return l.length ? Zeit.lage(l).median : null; }, jeJob = new Map(x.fairness.jeJob.map(j => [j.job, j.wert]));
  return {stand: 'gueltig', ausfaelle: x.ausfaelle, fairness: x.fairness, ...r, jobs: daten.kalibrierungen.map(y => ({teil: y.teil, id: y.id, nummer: y.nummer, status: y.status, cpu: y.cpu, M: y.M ?? null, T: y.T ?? null, M2: y.M2 ?? null, abweichung: y.abweichung ?? null, paare: y.paare, simsHeute: sims(y.id), fairness: jeJob.get(y.id) ?? null}))};
}
/* Verbrauchte Zeit aus dem Protokoll, jede Arbeit genau einmal: Kalibrierungen, fertige und verworfene Paare, in Stunden */
function aufwand(teile) {
  const st = {kalibrierungen: 0, paare: 0, verworfen: 0, kalibriert: 0, abbrueche: 0, fehlstarts: 0, imHalt: 0, abgebrocheneStarts: 0, verworfenePaare: 0}, h = (a, b) => Math.max(0, (Date.parse(b) - Date.parse(a)) / 3600000);
  for (const {zustand: z, ereignisse} of teile) {
    const ausfall = v => { const x = ereignisse.find(e => e.art === 'abbruch' && e.fuer === v); return x ? x.beleg.zeit : null; };
    for (const y of z.kalibrierungen) { st.kalibriert++; const e = y.ende || ausfall(y.versuch); if (e) st[y.ende ? 'kalibrierungen' : 'verworfen'] += h(y.beginn, e); }
    for (const p of z.paare.values()) for (const v of p.versuche) { const weg = v.status === 'verworfen', e = weg ? ausfall(v.versuch) : v.ende; if (weg) st.verworfenePaare++; if (e) st[weg ? 'verworfen' : 'paare'] += h(v.beginn, e); }
    st.abbrueche += z.abbruecheGesamt; st.fehlstarts += z.fehlstartsGesamt; st.imHalt += z.fehlstartsImHalt; st.abgebrocheneStarts += z.startAbgebrochenGesamt;
  }
  return st;
}

/* ── Text ───────────────────────────────────────────────────────────────── */
const zahl = (x, stellen = 0, plus = false) => x === null || x === undefined ? '–' : `${plus && x > 0 ? '+' : ''}${x.toFixed(stellen)}`.replace('.', ',').replace('-', '−');
const mitCi = (m, f) => !m.n ? 'kein Fall' : `${f(m.wert)}${m.ci ? ` [${m.ci.map(f).join('; ')}]` : ' (kein Intervall)'}`, pkt = x => zahl(x, 2, true), proz = x => zahl(100 * x, 1);
const tabelle = (kopf, z) => [`| ${kopf.join(' | ')} |`, `|---|${kopf.slice(1).map(() => '---:').join('|')}|`, ...z.map(r => `| ${r.join(' | ')} |`)];
const zeitZeile = (name, d) => [name, d.n, zahl(100 * d.anteil, 2), d.limit, zahl(d.p99), zahl(d.max), zahl(d.budgetanteil, 4)], ZEITKOPF = ['Bewerter', 'Suchen', 'T bis T + 90 ms in %', 'am Simulationslimit', 'P99 Überziehung ms', 'Maximum ms', 'Suchzeit / T'];
const lageText = (l, s = 0) => `${zahl(l.mittel, s)} / ${zahl(l.median, s)} / ${zahl(l.p10, s)} / ${zahl(l.p90, s)}`;
function bericht(e, kopf, st = null) {
  const t = ['# Punkte zählen in der Suche, Stufe 2: gleiches Zeitbudget', '', kopf, ''];
  if (e.stand === 'offen') return [...t, `**Noch nicht abgeschlossen.** In ${e.offen.length} Teilen ist Arbeit offen. Ergebnisse bleiben gesperrt, bis alle Wiederanläufe fertig sind.`, '', ...tabelle(['Teil', 'fertige Paare', 'Kalibrierung Nr.', 'Fehlstarts in Folge', 'Stand'], e.offen.map(o => [o.teil, `${o.fertig} von ${o.paare}`, o.nummer, o.fehlstarts, o.angehalten ? 'angehalten' : o.offen ? `${o.offen} ohne Abschluss` : 'neu zu starten'])), ''].join('\n');
  if (e.stand === 'kein-urteil') return [...t, `**KEIN URTEIL.** Verstöße gegen §6: ${e.gruende.length}`, '', ...e.gruende.slice(0, 40).map(g => `- ${g}`), ...(e.gruende.length > 40 ? [`- … und ${e.gruende.length - 40} weitere`] : []), ''].join('\n');
  const u = e.urteil, v = e.vorzeichen, f = e.fairness, mitBudget = e.jobs.filter(j => j.T !== null);
  t.push(`**Gültig.** ${e.startwerte} Startwerte mit je zwei Partien in ${e.gruppen} Gruppen, weggefallen ${e.ausfaelle.length}${e.ausfaelle.length ? ` (${e.ausfaelle.map(a => `${a.seed}: ${a.grund}`).join('; ')})` : ''}. Alles aus Sicht der Seite mit Zählvorschau, 95-%-Intervalle.`, '',
    ...tabelle(['Frage', 'Wert', 'Lesart'], [['Punkte je Partie', mitCi(e.punkte, pkt), `**${u.richtung}**`], ['Siegquote in Prozent', mitCi(e.siege, proz), e.siege.ci[0] > SICHER ? 'Untergrenze über 48 %' : 'Untergrenze nicht über 48 %'], ['Vergleich mit +2 Punkten (nur zur Einordnung)', mitCi(e.punkte, pkt), u.marke]]), '',
    `**Stufe 3 vorschlagen: ${u.stufe3 ? 'ja' : 'nein'}.** ${u.stufe3 ? 'Ein Vorschlag ist keine Freigabe.' : 'Der Versuch endet in dieser Form, ohne weitere Partien.'} Der Schalter bleibt aus. Entschieden wird vor dem Runden.`, '',
    '## Zeit', '', `Fairnessquotient ${zahl(f.wert, 5)}, zulässig ${f.grenze.map(x => zahl(x, 3)).join(' bis ')}. Je Job Median ${zahl(f.median, 4)}, kleinster ${zahl(f.min, 4)}, größter ${zahl(f.max, 4)}, außerhalb von 0,99 bis 1,01: ${f.ausserhalb.length} von ${f.jeJob.length}${f.ausserhalb.length ? ` (${f.ausserhalb.join(', ')})` : ''}.`, '',
    ...tabelle(ZEITKOPF, [zeitZeile('Zählvorschau', e.zeit.neu), zeitZeile('heute', e.zeit.heute)]), '', ...(e.zeit.neu.unter99 || e.zeit.heute.unter99 ? ['Der Anteil im Fenster liegt bei mindestens einer Seite unter 99 %. Das macht den Lauf nicht ungültig.', ''] : []),
    ...tabelle(['Gesuchte Steine ab Zug 201: Mittel / Median / P10 / P90', 'Suchzeit ms', 'ganzer Zug ms', 'Simulationen'], [['Zählvorschau', lageText(e.zeit.neu.suchzeit), lageText(e.zeit.neu.zugzeit), lageText(e.zeit.neu.sims)], ['heute', lageText(e.zeit.heute.suchzeit), lageText(e.zeit.heute.zugzeit), lageText(e.zeit.heute.sims)]]), '',
    `Zum Vergleich: auf dem Handy waren es ${P.KONFIG.ziel} Simulationen in ${P.KONFIG.startbudget} ms.`, '',
    '## Beschreibend, ohne Lesart', '', `- Startwerte mit mehr Punkten ${v.besser}, mit weniger ${v.schlechter}, gleich ${v.gleich}. Streuung je Startwert ${zahl(e.streuung, 1)} Punkte.`,
    `- Schlusszählung des Spiels statt GNU Go: ${mitCi(e.eigen.punkte, pkt)} Punkte je Partie. In ${e.eigen.andererSieger} Startwerten nennt sie in mindestens einer Partie einen anderen Sieger.`,
    `- Länge der Partien: ${zahl(e.zuege.neuSchwarz, 1)} Züge mit Zählvorschau auf Schwarz, ${zahl(e.zuege.neuWeiss, 1)} auf Weiß.`, `- Erster Pass ab Zug 201 im Mittel bei Zug ${zahl(e.ersterPass.neu, 1)} mit Zählvorschau, ${zahl(e.ersterPass.heute, 1)} ohne.`, '',
    ...tabelle(['Aufschlüsselung', 'Startwerte', 'Punkte je Partie', 'Siegquote in Prozent'], [...e.farben.map(x => [`Zählvorschau spielt ${x.name}`, x.punkte.n, mitCi(x.punkte, pkt), mitCi(x.siege, proz)]), ...e.abstaende.map(a => [`Abstand nach Zug 200: ${a.name}`, a.punkte.n, mitCi(a.punkte, pkt), mitCi(a.siege, proz)])]), '',
    'Bei den Farben sind Komi und Farbvorteil enthalten, erst das Mittel beider Partien hebt sie auf.', '',
    '## Kalibrierungen', '', `${e.jobs.length} Kalibrierungen, davon ${e.jobs.filter(j => j.status === 'abgelehnt').length} abgelehnt, ${e.jobs.filter(j => j.status === 'abgebrochen').length} abgebrochen, ${e.jobs.filter(j => j.status === 'freigegeben' && 100 * j.abweichung > P.KONFIG.zielProzent).length} mit mehr als 10 % Abweichung freigegeben. T von ${zahl(Math.min(...mitBudget.map(j => j.T)))} bis ${zahl(Math.max(...mitBudget.map(j => j.T)))} ms.`, '',
    ...tabelle(['Teil', 'ID', 'Nr.', 'Status', 'CPU', 'M', 'T ms', 'M₂', 'Abweichung %', 'Paare', 'Median Sims heute, Partien', 'Fairness'], e.jobs.map(j => [j.teil, j.id, j.nummer, j.status, j.cpu, zahl(j.M, 1), zahl(j.T), zahl(j.M2, 1), j.abweichung === null ? '–' : zahl(100 * j.abweichung, 1), j.paare, zahl(j.simsHeute, 1), zahl(j.fairness, 4)])), '', 'In den Partien wird der Baum übernommen, in der Kalibrierung nicht. Die Mediane können deshalb voneinander abweichen.', '');
  if (st) t.push('## Aufwand', '', `Kalibrierungen ${zahl(st.kalibrierungen, 2)} h, fertige Paare ${zahl(st.paare, 2)} h, verworfene Arbeit ${zahl(st.verworfen, 2)} h. Abbrüche ${st.abbrueche}, Fehlstarts ${st.fehlstarts} (davon nach dem Anhalten ${st.imHalt}), vor der Registrierung abgebrochene Starts ${st.abgebrocheneStarts}, verworfene Paarversuche ${st.verworfenePaare}.${Number.isFinite(st.jobs) ? ` Alle Jobs zusammen laut Actions ${zahl(st.jobs, 2)} h.` : ''}`, '');
  return t.join('\n');
}

/* ── Ablauf ─────────────────────────────────────────────────────────────── */
/* o: {alt, aus, commit, speicher, lauf, jobStunden}. Rückgabe 0 gültig, 1 KEIN URTEIL, 4 noch offen */
async function schreibe(o, k) {
  const {ladeKI} = require('../../tests/rahmen.js'), E = ladeKI({htmlPfad: path.join(o.alt, 'index.html'), mitNetz: false}), daten = await V.lade(o.speicher, k, P.planSumme(k));
  const e = werteAus(daten, E.PARAMS_DEFAULT, b => E.zaehlVorschau(b, 0).mitSchaetzung.stand, k), {einheiten: liste = [], ...rest} = e, st = {...aufwand(daten.teile), jobs: o.jobStunden}, f = n => path.join(o.aus, n);
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(f('bericht.md'), bericht(e, `Lauf ${o.lauf}, Werkzeug bei \`${o.commit}\`, Engine und Harness bei \`${P.STAND}\`, Node ${process.version}.`, st));
  if (e.stand !== 'offen') {
    fs.writeFileSync(f('ergebnis.json'), JSON.stringify({lauf: o.lauf, commit: o.commit, standEngine: P.STAND, sha: P.SHA, plan: P.planSumme(k), node: process.version, ...rest, aufwand: st}, null, 1) + '\n');
    fs.writeFileSync(f('protokoll.jsonl.gz'), zlib.gzipSync(daten.teile.map(t => JSON.stringify({teil: t.teil, ereignisse: t.ereignisse}) + '\n').join('')));
    fs.writeFileSync(f('partien.jsonl.gz'), zlib.gzipSync(daten.paare.map(x => JSON.stringify({id: x.plan.id, teil: x.plan.teil, kalId: x.kal && x.kal.id, T: x.kal && x.kal.T, partien: x.partien, urteile: x.urteile}) + '\n').join('')));
  }
  if (liste.length) fs.writeFileSync(f('startwerte.csv'), ['seed,gruppe,stand_neu_schwarz,stand_neu_weiss,punkte,siege,abstand_200,zuege_neu_schwarz,zuege_neu_weiss', ...liste.map(x => [x.seed, x.gruppe, x.standS, x.standW, x.w.punkte, x.w.siege, x.merk.abstand, ...x.zuege].join(','))].join('\n') + '\n');
  console.log({gueltig: 'Bericht gültig', offen: `noch offen: ${daten.offen.length} Teile`, 'kein-urteil': 'KEIN URTEIL, Gründe in bericht.md'}[e.stand]);
  return {gueltig: 0, 'kein-urteil': 1, offen: 4}[e.stand];
}

module.exports = {MARKE, SICHER, QUELLE, einheiten, richtung, marke, urteil, rechne, werteAus, aufwand, zahl, tabelle, zeitZeile, ZEITKOPF, lageText, bericht, schreibe};
