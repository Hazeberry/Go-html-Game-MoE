// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Ordnet die Zählvorschau späte Züge besser als der heutige Bewerter? (docs/zaehlvorschau-spaet-vorabfestlegung.md)

   Archivrechnung an den 1 200 Partien der Freiheiten-Messung (docs/daten/eigene-freiheiten/messung-lauf1). Keine Partie, keine Suche, kein KataGo: Die Rollouts werden
   mit demselben Zufall wiederholt, jede Endstellung muss den gespeicherten Wert ergeben, und an ihr rechnet zusätzlich die Zählvorschau. Kandidaten und KataGo-Urteile
   kommen aus dem Archiv.

     ZAEHLVORSCHAU_AM_ARCHIV=ja node auswertung/zaehlvorschau-spaet/lauf.js --aus ergebnisse [--prozesse 4]      alles, nur im Workflow
     node auswertung/zaehlvorschau-spaet/lauf.js --probe <Kennung>      eine Entscheidung nachrechnen; nennt nur, ob sie aufgeht, und keine Zählvorschau
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), {spawn, execFileSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js'), X = require('../bewertung-messlatte/engine.js'), K = require('../bewertung-messlatte/katago.js'), L = require('../bewertung-messlatte/lauf.js'), S = require('../bewertung-messlatte/statistik.js');
const F = require('../zugpaare/fragen.js'), T = require('../zugpaare/statistik.js'), P = require('../eigene-freiheiten/plan.js'), Q = require('../eigene-freiheiten/fragen.js');

const WURZEL = path.join(__dirname, '..', '..'), ARCHIV = 'docs/daten/eigene-freiheiten/messung-lauf1', FESTLEGUNG = 'docs/daten/bewertung-messlatte/festlegung.json';
/* §3: Eingaben mit SHA-256 */
const EINGABEN = {
  [`${ARCHIV}/partien.jsonl.gz`]: '9adc68a5021b0f5057c9632a8d1aa7aee44269633aa325a96e8f585e708eafa2',
  [`${ARCHIV}/rohdaten.jsonl.gz`]: '1dbef2630767a917101ae04f483ee98b5598948e492934615624d4a821a0b99b',
  [`${ARCHIV}/ergebnis.json`]: 'd75c751590df889e0afc9d6b4548a9a292a79b0e832143f2ce087d23e7f63148',
  [FESTLEGUNG]: '7097fcd6cfc9b64f2d27cd7e5ea1764581f96f259055a27bce5be6b428076aa6'
};
const ENTSCHEIDUNGEN = 2398, MESSUNGEN = ['C3', 'B'], NIVEAU = 97.5, BEWERTER = ['heute', 'ersetzt', 'zaehl'];
/* §5: ab hier gilt eine Wirkung als nennenswert */
const WIRKUNG = 0.02, EPS = 1e-12;

const lies = d => { const b = fs.readFileSync(path.join(WURZEL, d)); return (d.endsWith('.gz') ? zlib.gunzipSync(b) : b).toString('utf8'); };
const zeilen = t => t.split('\n').filter(Boolean).map(z => JSON.parse(z)), vz = seite => seite === 1 ? 1 : -1;
/* Alles aus dem Archiv, was Rechnung und Auswertung brauchen. Rückgabe {gruende, plan, da: Map Kennung → Datensatz, soll: gespeichertes Ergebnis, teiler} */
function ladeArchiv() {
  const gruende = Object.entries(EINGABEN).filter(([d, sha]) => M.sha256(fs.readFileSync(path.join(WURZEL, d))) !== sha).map(([d]) => `Regel 1: ${d} hat eine andere Prüfsumme`);
  if (gruende.length) return {gruende};
  const plan = P.plane(zeilen(lies(`${ARCHIV}/partien.jsonl.gz`)), new Set()), da = new Map(zeilen(lies(`${ARCHIV}/rohdaten.jsonl.gz`)).map(z => [z.id, z]));
  return {gruende: plan.gruende, plan: {spiel: plan.spiel, entscheidungen: plan.entscheidungen.filter(s => da.has(s.id))}, da, soll: JSON.parse(lies(`${ARCHIV}/ergebnis.json`)), teiler: JSON.parse(lies(FESTLEGUNG)).teiler.zaehl};
}

/* ── Rechnung (§3) ──────────────────────────────────────────────────────── */
/* Stand aus Sicht der Seite, die gezogen hat, ohne Komi. Gefangene gehen bei Fläche nicht ein. */
const zaehle = (E, brett, seite) => vz(seite) * E.zaehlVorschau(brett, 0).mitSchaetzung.stand;
/* Eine Entscheidung: {id, falsch: [Text], kandidaten: [{feld, nach, roll[64]}]}. falsch nennt jede Abweichung vom Archiv. */
function rechne(E, plan, s, z) {
  const st = P.stellungVon(plan.spiel.get(s.partie).zuege, s), seite = s.amZug, falsch = [];
  if (M.stellungsHash(st.brett, st.gefangen, st.amZug) !== z.stellung) return {id: s.id, falsch: ['andere Stellung als im Archiv'], kandidaten: []};
  const kandidaten = z.kandidaten.map(k => {
    const nach = X.nachKandidat(st, k.feld), roll = X.rollouts(E, s.id, k.feld, nach, seite, F.KURZ), zahl = zaehle(E, nach.brett, seite);
    if (E.evaluateBoard(nach.brett, seite, nach.gefangen) !== k.nach.heute) falsch.push(`${M.zuGtp(k.feld)}: heutiger Wert nach dem Zug`);
    const n = roll.filter((r, i) => r.wert !== k.roll.heute[i]).length;
    if (n || roll.length !== k.roll.heute.length) falsch.push(`${M.zuGtp(k.feld)}: ${n} von ${roll.length} Rollouts mit anderem Wert`);
    /* Mit vertauschten Farben muss die Zählvorschau genau das Negative liefern */
    if (zaehle(E, nach.brett.map(c => c ? 3 - c : 0), seite) !== -zahl) falsch.push(`${M.zuGtp(k.feld)}: Farbtausch der Zählvorschau`);
    return {feld: k.feld, nach: zahl, roll: roll.map(r => zaehle(E, r.ende, seite))};
  });
  return {id: s.id, falsch, kandidaten};
}
function ladeMessstand() {
  const html = execFileSync('git', ['show', `${M.STAND}:index.html`], {cwd: WURZEL, maxBuffer: 1 << 26});
  if (M.sha256(html) !== M.SHA_INDEX) throw new Error('index.html des Messstands hat eine andere Prüfsumme');
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'zaehlvorschau-spaet-')), datei = path.join(ordner, 'werkzeug.html');
  try { fs.writeFileSync(datei, X.werkzeugKopie(html.toString('utf8'))); return X.ladeEngine(datei); } finally { fs.rmSync(ordner, {recursive: true, force: true}); }
}

/* ── Auswertung (§4, §5), ohne Engine ───────────────────────────────────── */
const mittelTanh = (l, teiler) => l.reduce((s, x) => s + Math.tanh(x / teiler), 0) / l.length;
const zuWenig = (liste, was) => liste.length ? [`${was}: ${liste.length}, zuerst ${liste.slice(0, 3).join('; ')}`] : [];
/* archiv: aus ladeArchiv, neu: Zeilen aus rechne. Rückgabe {gueltig, gruende} und nur bei gültig auch Zahlen. */
function werteAus(archiv, neu, konfig = P.KONFIG) {
  const gruende = [...archiv.gruende], ende = () => ({gueltig: false, gruende});
  if (gruende.length) return ende();
  const {plan, da, soll, teiler} = archiv, je = new Map(neu.map(z => [z.id, z])), endlich = k => Number.isFinite(k.nach) && Array.isArray(k.roll) && k.roll.length === F.KURZ && k.roll.every(Number.isFinite);
  if (plan.entscheidungen.length !== ENTSCHEIDUNGEN || da.size !== ENTSCHEIDUNGEN) gruende.push(`Regel 1: ${plan.entscheidungen.length} Entscheidungen statt ${ENTSCHEIDUNGEN}`);
  gruende.push(...zuWenig(plan.entscheidungen.filter(s => !je.has(s.id)).map(s => s.id), 'Regel 2: fehlende Entscheidungen'));
  if (neu.length !== je.size || neu.some(z => !da.has(z.id))) gruende.push('Regel 2: eine Entscheidung ist doppelt oder gehört nicht zum Archiv');
  gruende.push(...zuWenig(neu.flatMap(z => z.falsch.map(f => `${z.id} ${f}`)), 'Regel 3: Abweichungen vom Archiv'));
  gruende.push(...zuWenig(neu.filter(z => da.has(z.id) && !(JSON.stringify(z.kandidaten.map(k => k.feld)) === JSON.stringify(da.get(z.id).kandidaten.map(k => k.feld)) && z.kandidaten.every(endlich))).map(z => z.id), 'Regel 4: Zählvorschau fehlt oder ist nicht endlich'));
  if (gruende.length) return ende();

  const benutzt = [], liste = plan.entscheidungen.map(s => {
    const st = P.stellungVon(plan.spiel.get(s.partie).zuege, s), z = da.get(s.id), neuK = je.get(s.id).kandidaten;
    benutzt.push({partie: s.partie, brett: M.normalform(st.brett)});
    const kandidaten = z.kandidaten.map(k => {
      const frage = L.frageKandidat(s.id, st, k.feld), u = K.urteil({frage, antwort: z.katago[k.feld]}, frage);
      if (u.falsch) gruende.push(`Regel 3: ${s.id} ${M.zuGtp(k.feld)}: ${u.falsch}`);
      return {feld: k.feld, kg: u.vorsprung === undefined ? NaN : vz(s.amZug) * u.vorsprung, ketten: 0, nach: k.nach, roll: k.roll};
    });
    const b = Q.bereite({...s, kandidaten});
    const zusatz = {B: neuK.map(k => k.nach), C3: neuK.map(k => mittelTanh(k.roll, teiler))};
    return {...b, wert: Object.fromEntries(MESSUNGEN.map(m => [m, {heute: b.werte[m].ordnung.heute, ersetzt: b.werte[m].ordnung.ersetzt, zaehl: zusatz[m], start: z.kandidaten.map(k => k.startgewicht)}]))};
  });
  if (gruende.length) return ende();
  const {gruppe, quellen} = P.gruppiere(plan.spiel, benutzt, konfig), Z = S.ziehungen(quellen, konfig.ziehungen), mitPaar = liste.filter(e => e.paare.length);
  for (const e of mitPaar) e.gruppe = gruppe.get(e.partie);
  const quote = (l, m, b) => T.mittel(Z, l.map(e => ({gruppe: e.gruppe, x: F.quote(e.paare, e.wert[m][b])}))), alle = {};
  for (const m of MESSUNGEN) {
    const zeiten = P.ZEITEN.map(t => { const l = mitPaar.filter(e => e.t === t); return {t, l, q: Object.fromEntries([...BEWERTER, 'start'].map(b => [b, quote(l, m, b)]))}; });
    /* Regel 5: Trefferquote „heute“ und D „ersetzt“ müssen samt Intervall genau die gespeicherten sein */
    zeiten.forEach(({t, q}, i) => { const s = soll[m].zeiten[i]; for (const [name, a, b] of [['heute', Q.fasse(q.heute), s.heute], ['ersetzt', Q.fasse(T.differenz(q.ersetzt, q.heute)), s.ersetzt]]) if (!nahe(a, b)) gruende.push(`Regel 5: ${m}, Zug ${t}, „${name}“ trifft das gespeicherte Ergebnis nicht`); });
    const D = zeiten.map(z => T.differenz(z.q.zaehl, z.q.heute)), spaet = zeiten.at(-1), [a, b, c, d] = D;
    alle[m] = {
      Z200: Q.fasse(spaet.q.zaehl, NIVEAU), D200: Q.fasse(d, NIVEAU), spaeter: Q.fasse(T.verrechne([d, a, b, c], (x, ...r) => x - (r[0] + r[1] + r[2]) / 3), NIVEAU),
      zeiten: zeiten.map((z, i) => ({t: z.t, entscheidungen: z.l.length, paare: z.l.reduce((s, e) => s + e.paare.length, 0), ...Object.fromEntries(Object.entries(z.q).map(([n, w]) => [n, Q.fasse(w)])), D: Q.fasse(D[i]),
        gegenErsetzt: Q.fasse(T.differenz(z.q.zaehl, z.q.ersetzt)), gleichstand: z.l.reduce((s, e) => s + e.paare.filter(p => e.wert[m].zaehl[p.gut] === e.wert[m].zaehl[p.schlecht]).length / e.paare.length, 0) / z.l.length})),
      teilgruppen: [...P.QUELLEN.map(q => [P.HERKUNFT[q], e => e.quelle === q]), ['Schwarz am Zug', e => e.amZug === 1], ['Weiß am Zug', e => e.amZug === 2]].map(([name, passt]) => {
        const l = spaet.l.filter(passt), z = quote(l, m, 'zaehl'), h = quote(l, m, 'heute'); return {name, n: l.length, zaehl: Q.fasse(z), heute: Q.fasse(h), D: Q.fasse(T.differenz(z, h))}; })
    };
  }
  if (gruende.length) return ende();
  return {gueltig: true, gruende, entscheidungen: liste.length, mitPaar: mitPaar.length, ...alle, urteile: urteile(alle)};
}
const nahe = (a, b) => !!a && !!b && a.n === b.n && Math.abs(a.wert - b.wert) <= 1e-9 && a.ci.every((x, i) => Math.abs(x - b.ci[i]) <= 1e-9);

/* ── Lesarten (§5) ──────────────────────────────────────────────────────── */
/* D: Zählvorschau minus heute, Z: Trefferquote der Zählvorschau */
function lesart(D, Zq) {
  if (!D.ci || !Zq.ci) return 'offen';
  if (D.ci[0] > EPS && Zq.ci[0] > 0.5 + EPS) return 'trifft zu';
  return D.ci[1] < WIRKUNG - EPS || Zq.ci[1] < 0.5 + WIRKUNG - EPS ? 'trifft nicht zu' : 'offen';
}
const lesartSpaeter = m => !m.ci ? 'offen' : m.ci[0] > EPS ? 'trifft zu' : m.ci[1] < WIRKUNG - EPS ? 'trifft nicht zu' : 'offen';
const FOLGEN = {
  beide: 'Punkte zählen hilft beim Ordnen später Züge, auf dem Brett und nach den Rollouts. Dass dem heutigen Bewerter spät genau das fehlt, ist damit gestützt. Als Nächstes käme eine eigene Vorabfestlegung für einen Bewerter, der spät Punkte zählt, mit einem Vergleich im Spiel.',
  nurC3: 'Nach den Rollouts ordnet die Zählvorschau besser, direkt auf dem Brett ist das nicht belegt. Eine eigene Vorabfestlegung für einen späten Bewerter ist begründet, die Erklärung bleibt schwächer.',
  nurB: 'Auf dem Brett direkt nach dem Zug ordnet die Zählvorschau besser, nach den Rollouts ist das nicht belegt. Ein anderer Bewerter am Ende der Rollouts ist damit nicht begründet. Die offene Frage verschiebt sich zu den Rollouts.',
  keine: 'Die Vermutung „spät stark“ hat sich nicht bestätigt. Sie wird nicht weiterverfolgt und nicht mit weiteren Partien nachgelegt.'
};
function urteile({C3, B}) {
  const frage1 = lesart(C3.D200, C3.Z200), frage2 = lesart(B.D200, B.Z200), ja = l => l === 'trifft zu';
  return {frage1, frage2, frage3: ja(frage1) ? lesartSpaeter(C3.spaeter) : 'nicht beurteilt', folge: FOLGEN[ja(frage1) ? (ja(frage2) ? 'beide' : 'nurC3') : ja(frage2) ? 'nurB' : 'keine']};
}

/* ── Text ───────────────────────────────────────────────────────────────── */
const zahl = (x, plus) => (plus && x >= 0 ? '+' : '') + (100 * x).toFixed(1).replace('.', ',').replace('-', '−'), mitCi = (m, plus) => m.wert === null ? 'kein Fall' : `${zahl(m.wert, plus)} ${m.ci ? `[${m.ci.map(x => zahl(x, plus)).join('; ')}]` : '(kein Intervall)'}`;
const tabelle = (kopf, z) => [`| ${kopf.join(' | ')} |`, `|---|${kopf.slice(1).map(() => '---:').join('|')}|`, ...z.map(r => `| ${r.join(' | ')} |`)];
function bericht(e, kopf) {
  const t = ['# Zählvorschau an späten Zügen: Archivrechnung', '', kopf, ''];
  if (!e.gueltig) return [...t, '**KEIN URTEIL.**', '', ...e.gruende.map(g => `- ${g}`), ''].join('\n');
  const ORT = {C3: 'Nach den Rollouts (C3)', B: 'Direkt nach dem Zug (B)'}, u = e.urteile;
  t.push(`**Gültig.** ${e.entscheidungen} Entscheidungen, ${e.mitPaar} mit Paar. Trefferquoten in Prozent, Differenzen in Prozentpunkten.`, '', ...tabelle(['Frage', 'Zählvorschau', 'minus heute', 'Lesart'], [
    ['1: nach den Rollouts, Zug 200', mitCi(e.C3.Z200), mitCi(e.C3.D200, true), `**${u.frage1}**`], ['2: direkt nach dem Zug, Zug 200', mitCi(e.B.Z200), mitCi(e.B.D200, true), `**${u.frage2}**`],
    ['3: ist das später anders als früher? (C3)', '', mitCi(e.C3.spaeter, true), `**${u.frage3}**`]]), '', 'Intervalle in dieser Tabelle 97,5 %, darunter 95 %.', '', `**Folge nach §5:** ${u.folge}`, '');
  for (const m of MESSUNGEN) t.push(`## ${ORT[m]}`, '', ...tabelle(['Zeitpunkt', ...e[m].zeiten.map(z => z.t)], [['Entscheidungen mit Paar', ...e[m].zeiten.map(z => z.entscheidungen)], ['heute', ...e[m].zeiten.map(z => mitCi(z.heute))], ['Zählvorschau', ...e[m].zeiten.map(z => mitCi(z.zaehl))],
    ['**minus heute**', ...e[m].zeiten.map(z => `**${mitCi(z.D, true)}**`)], ['minus „ersetzt“', ...e[m].zeiten.map(z => mitCi(z.gegenErsetzt, true))], ['Startgewicht', ...e[m].zeiten.map(z => mitCi(z.start))], ['gleicher Stand, Anteil der Paare', ...e[m].zeiten.map(z => zahl(z.gleichstand))]]), '',
    ...tabelle(['Zug 200, beschreibend', 'Fälle', 'heute', 'Zählvorschau', 'Differenz'], e[m].teilgruppen.map(g => [g.name, g.n, mitCi(g.heute), mitCi(g.zaehl), mitCi(g.D, true)])), '');
  return t.join('\n');
}

/* ── Ablauf ─────────────────────────────────────────────────────────────── */
async function main(argv) {
  const o = {}; for (let i = 0; i < argv.length; i += 2) { if (!['--aus', '--prozesse', '--probe', '--teil'].includes(argv[i]) || argv[i + 1] === undefined) { console.error(`Bedienfehler: ${argv[i]}`); return 2; } o[argv[i].slice(2)] = argv[i + 1]; }
  if (o.probe) {
    const a = ladeArchiv(), s = a.plan && a.plan.entscheidungen.find(x => x.id === o.probe);
    if (!s) { console.error('Kennung nicht im Archiv'); return 2; }
    const E = ladeMessstand(), t = Date.now(), r = rechne(E, a.plan, s, a.da.get(s.id));
    console.log(`${s.id}: ${r.falsch.length ? r.falsch.join('; ') : `${r.kandidaten.length} Kandidaten mit je ${F.KURZ} Rollouts gehen auf`}, ${Date.now() - t} ms`);
    return r.falsch.length ? 1 : 0;
  }
  if (process.env.ZAEHLVORSCHAU_AM_ARCHIV !== 'ja') { console.error('Gerechnet wird nur im Workflow zaehlvorschau-spaet.yml (ZAEHLVORSCHAU_AM_ARCHIV=ja).'); return 2; }
  if (!o.aus) { console.error('Bedienfehler: --aus fehlt'); return 2; }
  const a = ladeArchiv(); fs.mkdirSync(o.aus, {recursive: true});
  if (o.teil) {
    const [k, n] = o.teil.split('/').map(Number), E = ladeMessstand();
    const z = a.gruende.length ? [] : a.plan.entscheidungen.filter((_, i) => i % n === k).map(s => rechne(E, a.plan, s, a.da.get(s.id)));
    fs.writeFileSync(path.join(o.aus, `teil-${k}.jsonl`), z.map(x => JSON.stringify(x)).join('\n') + '\n');
    return 0;
  }
  const n = Number(o.prozesse || 4), codes = await Promise.all(Array.from({length: n}, (_, k) => new Promise(f => spawn(process.execPath, [__filename, '--aus', o.aus, '--teil', `${k}/${n}`], {stdio: 'inherit'}).on('close', f))));
  const neu = [], dateien = codes.map((_, k) => path.join(o.aus, `teil-${k}.jsonl`));
  for (const d of dateien) if (fs.existsSync(d)) { neu.push(...zeilen(fs.readFileSync(d, 'utf8'))); fs.rmSync(d); }
  codes.forEach((c, k) => { if (c !== 0) a.gruende.push(`Technik: Teil ${k} endete mit Exit ${c}`); });
  const e = werteAus(a, neu), commit = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: WURZEL, encoding: 'utf8'}).trim(), text = bericht(e, `Werkzeug bei \`${commit}\`, Engine bei \`${M.STAND}\`, Node ${process.version}.`);
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), text + '\n'); fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify({commit, stand: M.STAND, node: process.version, ...e}, null, 1) + '\n');
  fs.writeFileSync(path.join(o.aus, 'zaehlvorschau.jsonl.gz'), zlib.gzipSync(neu.sort((x, y) => x.id < y.id ? -1 : 1).map(x => JSON.stringify(x)).join('\n') + '\n'));
  console.log(text);
  return e.gueltig ? 0 : 1;
}

module.exports = {ENTSCHEIDUNGEN, EINGABEN, WIRKUNG, FOLGEN, ladeArchiv, ladeMessstand, rechne, werteAus, lesart, lesartSpaeter, urteile, bericht, main};
if (require.main === module) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e.message); process.exitCode = 1; });
