#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten (docs/eigene-freiheiten-vorabfestlegung.md §8 und Nachtrag 1): die Vorzählung am Archiv.

   Zwei Rechnungen, beide ohne Engine, ohne neue Rollouts und ohne KataGo:
     1. Wie oft kommen Zugarten und Paararten bei Zeitpunkt 200 vor? Daraus folgt der Umfang der Messung.
     2. Zeile C3 aus §1 noch einmal, mit „ersetzt“, „verschoben“ und „weggelassen“ an den gespeicherten Rollouts der Zugpaar-Diagnose.
   Gerechnet wird nur im Workflow .github/workflows/eigene-freiheiten-vorzaehlung.yml, einmal und erst nach Hazeberrys Go. Überall sonst endet der Aufruf mit
   einem Aufruffehler, auch in den Tests der CI.

   Aufruf:  node auswertung/eigene-freiheiten/vorzaehlung.js --commit <40 Hex> --aus <dir>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. Die Konsole nennt nie ein Ergebnis. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const M = require('../bewertung-messlatte/material.js'), K = require('../bewertung-messlatte/katago.js'), L = require('../bewertung-messlatte/lauf.js');
const P = require('../zugpaare/plan.js'), F = require('../zugpaare/fragen.js'), T = require('../zugpaare/statistik.js');
const Z = require('./zugarten.js'), R = require('./bewerter.js');

const DOC = 'docs/eigene-freiheiten-vorabfestlegung.md', LAUF1 = 'docs/daten/zugpaare/lauf1';
const DATEIEN = {
  rohdaten: [`${LAUF1}/rohdaten.jsonl.gz`, '92300fbf920e3787d52dd1f944379a0f00c44c95aebc5c891fa87365ebd6a1f1'],
  ergebnis: [`${LAUF1}/ergebnis.json`, 'fabfa7c8f2c485689b3f5fb69411b63fb452eda684171b329b1c11572bf3559d']
};
/* Je Zeitpunkt die Entscheidungen aus Messung B und davon die mit mindestens einem Paar */
const SOLL = {80: [160, 159], 120: [159, 158], 160: [159, 155], 200: [158, 146]};
const SPAET = 200, PARTIEN = 1200, ZIEHUNGEN = P.KONFIG.ziehungen;
const EIGENE = F.TEILE.indexOf('eigene Freiheiten');
/* Zulässige Abweichungen: veröffentlichte Werte (Regel 6), Summe der Teile und Mittel vor dem tanh (Regel 4 und 7), Rundung bei „über null“ */
const BEKANNT = 1e-12, NIVEAU = 1e-9, UEBER_NULL = 1e-12;

const seite = amZug => amZug === 1 ? 1 : -1, endlich = l => Array.isArray(l) && l.length === F.KURZ && l.every(Number.isFinite);

/* ── Lesen ──────────────────────────────────────────────────────────────── */
/* Sperre: Die Variable VORZAEHLUNG_AM_ARCHIV setzt nur der eigene Workflow, weder ein lokaler Aufruf noch ein Test in der CI */
function verlangeWorkflow() {
  if (process.env.GITHUB_ACTIONS !== 'true' || process.env.VORZAEHLUNG_AM_ARCHIV !== 'ja') throw Object.assign(new Error('am Archiv rechnet die Vorzählung nur in ihrem Workflow in GitHub Actions'), {aufruf: true});
}
/* Nicht exportiert: Sonst käme ein Aufruf von außen an der Sperre vorbei */
function liesLauf1() {
  const lies = ([datei, soll]) => { const b = fs.readFileSync(path.join(M.WURZEL, datei)), ist = M.sha256(b); if (ist !== soll) throw new Error(`Regel 1: Prüfsumme ${datei}: ${ist.slice(0, 12)} statt ${soll.slice(0, 12)}`); return b; };
  return {zeilen: zlib.gunzipSync(lies(DATEIEN.rohdaten)).toString('utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)), ergebnis: JSON.parse(lies(DATEIEN.ergebnis).toString('utf8'))};
}
/* Die drei Quellen am Archiv. In diesem Werkzeug führt kein anderer Weg dorthin, deshalb sitzt die Sperre hier und nicht nur in main. */
function ausArchiv() {
  verlangeWorkflow();
  return {material: M.baue(M.liesQuellen()), pruefung2: P.liesPruefung2(), lauf1: liesLauf1()};
}
/* Regel 3: zu jeder Entscheidung aus B genau ein Datensatz, kein fremder */
function ordne(zeilen, plan, woher, alle) {
  const da = new Map(), ids = new Set(plan.B.map(s => s.id));
  for (const z of zeilen) {
    if (z.art !== 'B') continue;
    if (da.has(z.id)) alle.push(`Regel 3: ${z.id} steht doppelt in ${woher}`);
    if (!ids.has(z.id)) alle.push(`Regel 3: ${z.id} in ${woher} gehört nicht zum Plan`);
    da.set(z.id, z);
  }
  for (const id of ids) if (!da.has(id)) alle.push(`Regel 3: ${id} fehlt in ${woher}`);
  return da;
}

/* ── Eine Entscheidung ──────────────────────────────────────────────────── */
/* s: Eintrag des Plans. alt: Datensatz aus Prüfung 2 (Urteile). neu: Datensatz aus Lauf 1 (Rollouts und Teile). Rückgabe null, wenn etwas nicht stimmt. */
function entscheidung(m, s, alt, neu, alle) {
  const st = M.hole(m, s), v = seite(s.amZug), hash = M.stellungsHash(st.brett, st.gefangen, st.amZug), vorher = alle.length;
  if (alt.stellung !== hash || neu.stellung !== hash) alle.push(`Regel 3: ${s.id}: andere Stellung als in der Partie`);
  if (JSON.stringify(alt.kandidaten.map(k => k.feld)) !== JSON.stringify(neu.kandidaten.map(k => k.feld))) alle.push(`Regel 3: ${s.id}: die Kandidaten beider Rohdaten weichen ab`);
  if (alle.length > vorher) return null;
  const kandidaten = neu.kandidaten.map((k, i) => {
    const wo = `${s.id} nach ${M.zuGtp(k.feld)}`, u = K.urteil((alt.katago || {})[k.feld], L.frageKandidat(s.id, st, k.feld)), x = k.heute.slice(0, F.KURZ), ende = alt.kandidaten[i].ende[0];
    if (st.brett[k.feld]) alle.push(`Regel 3: ${wo}: das Feld ist schon besetzt`);
    if (u.vorsprung === undefined) alle.push(`Regel 3: ${wo}: ${u.falsch || u.fehlt}`);
    if (!endlich(x) || k.teile.length !== F.TEILE.length || !k.teile.every(endlich)) alle.push(`Regel 4: ${wo}: Rollout-Werte fehlen oder sind nicht endlich`);
    else {
      if (x.some((w, j) => w !== v * ende[j])) alle.push(`Regel 4: ${wo}: der Wert eines Rollouts weicht von Prüfung 2 ab`);
      if (x.some((w, j) => !(Math.abs(k.teile.reduce((summe, t) => summe + t[j], 0) - w) <= NIVEAU))) alle.push(`Regel 4: ${wo}: die sechs Teile ergeben nicht den Wert`);
    }
    /* Zugarten werden nur bei Zeitpunkt 200 bestimmt, mehr ist nicht vorgesehen (§8) */
    const ketten = s.t === SPAET ? Z.angrenzendeKetten(st.brett, k.feld, s.amZug) : null;
    if (s.t === SPAET && Z.angrenzendeKettenZweitens(st.brett, k.feld, s.amZug) !== ketten) alle.push(`Regel 5: ${wo}: die zweite Zählung ergibt eine andere Zahl angrenzender Ketten`);
    return {feld: k.feld, kg: v * u.vorsprung, x, L: k.teile[EIGENE], ketten};
  });
  if (alle.length > vorher) return null;
  const w = R.bewerte(kandidaten);
  if (!(Math.abs(w.vorher.ersetzt - w.vorher.heute) <= NIVEAU)) alle.push(`Regel 7: ${s.id}: „ersetzt“ verschiebt das Mittel vor dem tanh`);
  return {id: s.id, gruppe: s.gruppe, t: s.t, kandidaten, paare: F.paareVon(kandidaten), q: w.q};
}

/* ── Teil 1: Häufigkeiten und Umfang (§8) ───────────────────────────────── */
/* n: gemeinsame Entscheidungen, von: Entscheidungen bei Zeitpunkt 200. Verglichen wird ohne Division, die Grenzen liegen so genau bei 53 und 14 von 158. */
function umfang(n, von) {
  const mindestens = grenze => PARTIEN * n >= grenze * von;
  return {erwartet: PARTIEN * n / von, folge: mindestens(400) ? 'bleibt' : mindestens(100) ? 'neu' : 'beschreibend'};
}
const FOLGE_UMFANG = {
  bleibt: 'Der Umfang bleibt bei 1 200.',
  neu: 'Hazeberry entscheidet neu: mehr Partien, oder Frage 3 nur beschreibend.',
  beschreibend: 'Frage 3 ist so nicht zu beantworten und wird nur beschreibend geführt. Ob sich die Messung dann noch lohnt, entscheidet Hazeberry.'
};
function haeufigkeiten(liste) {
  const h = Z.zaehle(liste.map(e => ({arten: e.kandidaten.map(k => Z.zugart(k.ketten)), paare: e.paare.map(p => [Math.min(p.gut, p.schlecht), Math.max(p.gut, p.schlecht)])}))), n = h.entscheidungen;
  return {...h, erwartet: Object.fromEntries(['V und R', 'K_verb', 'K_lose'].map(g => [g, umfang(h.mit[g], n).erwartet])), folge: umfang(h.mit['V und R'], n).folge};
}

/* ── Teil 2: Zeile C3 aus §1 ────────────────────────────────────────────── */
/* Standardabweichung über Entscheidungen, Teiler n − 1 */
const streuung = l => { const m = R.mittelwert(l); return Math.sqrt(l.reduce((s, x) => s + (x - m) ** 2, 0) / (l.length - 1)); };
/* liste: Entscheidungen mit mindestens einem Paar */
function reihe(ziehungen, name, liste) {
  const quoten = Object.fromEntries(Object.keys(R.BEWERTER).map(b => [b, liste.map(e => F.quote(e.paare, e.q[b]))]));
  const masse = Object.fromEntries(Object.entries(quoten).map(([b, l]) => [b, T.mittel(ziehungen, l.map((x, i) => ({gruppe: liste[i].gruppe, x})))])), minus = (a, b) => T.fasse(T.differenz(masse[a], masse[b]));
  return {name, n: liste.length, heute: T.fasse(masse.heute), ersetzt: minus('ersetzt', 'heute'), verschoben: minus('verschoben', 'heute'), weggelassen: minus('weggelassen', 'heute'), rest: minus('weggelassen', 'verschoben'),
          niveau: Object.fromEntries(Object.keys(R.BEWERTER).map(b => [b, R.mittelwert(liste.map(e => R.mittelwert(e.q[b])))])), streuung: streuung(quoten.ersetzt.map((x, i) => x - quoten.heute[i]))};
}
/* Regel aus §13: Liegt der Schätzwert D₂₀₀ mit „ersetzt“ nicht über null, wird nicht gemessen. Eine Null, die nur durch Rundung darüber liegt, zählt als null. */
const folgeC3 = d200 => d200 > UEBER_NULL ? 'bleibt' : 'nicht';
const FOLGE_C3 = {
  bleibt: 'Der Schätzwert liegt über null, der Anlass für die Messung bleibt.',
  nicht: 'Der Schätzwert liegt nicht über null. Es wird nicht gemessen, es sei denn, Hazeberry entscheidet anders.'
};
/* Halbe Intervalle der geplanten Messung (§7), jetzt mit der Streuung von D aus den alten Daten: 1 200 Entscheidungen bei Zeitpunkt 200, je 400 bei den
   früheren, davon der Anteil mit Paar wie bisher. Abhängigkeiten innerhalb der neuen Gruppen sind wie in §7 nicht eingerechnet. */
const Z95 = 1.959964, Z975 = 2.241403, ANGENOMMEN = {frage1: 1.1, frage2: 2.0, sicherheit: 1.0};
function genauigkeit(reihen, alleEntscheidungen) {
  const varianz = Object.fromEntries(F.ZEITEN.map(t => { const r = reihen.find(x => x.name === `Zeitpunkt ${t}`); return [t, r.streuung ** 2 / (PARTIEN * (t === SPAET ? 1 : 1 / 3) * r.n / alleEntscheidungen[t])]; }));
  const frueher = F.ZEITEN.filter(t => t !== SPAET).reduce((s, t) => s + varianz[t], 0);
  return {frage1: Z95 * Math.sqrt(varianz[SPAET]), frage2: Z975 * Math.sqrt(varianz[SPAET] + frueher / 9), sicherheit: Z95 * Math.sqrt(varianz[SPAET] + frueher) / 4};
}
/* Regel 6: „heute“ und „weggelassen“ sind veröffentlicht und müssen samt Fallzahl und Intervall wiederkommen. Der Teil wird im Ergebnis über seinen Namen
   gesucht, nicht über EIGENE: Sonst bestätigte ein falscher Teil sich selbst. */
function pruefeBekannte(reihen, ergebnis, alle) {
  const nah = (a, b) => !!b && a.n === b.n && !!a.ci && !!b.ci && [[a.wert, b.wert], [a.ci[0], b.ci[0]], [a.ci[1], b.ci[1]]].every(([x, y]) => Math.abs(x - y) <= BEKANNT);
  const teil = ergebnis.frage3.C3.findIndex(t => t.teil === 'eigene Freiheiten'), finde = (l, name) => l.find(x => x.name === name).C3;
  for (const r of reihen) {
    const soll = r.name === 'gesamt' ? {heute: ergebnis.gesamt.heute.C3, weggelassen: ergebnis.frage3.C3[teil].differenz} : {heute: finde(ergebnis.aufschluesselung.paare, r.name), weggelassen: finde(ergebnis.aufschluesselung.teile, r.name)[teil]};
    for (const b of ['heute', 'weggelassen']) if (!nah(r[b], soll[b])) alle.push(`Regel 6: ${r.name}: der veröffentlichte Wert zu „${b}“ kommt nicht wieder`);
  }
}

/* ── Auswerten ──────────────────────────────────────────────────────────── */
/* Rein: Material, Prüfung 2 und Lauf 1 hinein, Ergebnis heraus. Ungültig heißt KEIN URTEIL mit Grund und ohne eine einzige Ergebniszahl.
   o: {commit, lauf, ziehungen, soll, sollPlan}; die letzten drei nur für künstliche Daten in den Tests. */
function auswerten(m, pruefung2, lauf1, o) {
  const soll = o.soll || SOLL, plan = P.plane(m, pruefung2.zeilen, P.KONFIG, o.sollPlan), alle = plan.gruende.map(g => `Regel 2: ${g.replace(/^Regel \d+: /, '')}`);
  const kopf = {commit: o.commit, stand: M.STAND, lauf: o.lauf, node: process.version}, ungueltig = () => ({...kopf, gueltig: false, gruende: [...new Set(alle)]});
  const alt = ordne(pruefung2.zeilen, plan, 'Prüfung 2', alle), neu = ordne(lauf1.zeilen, plan, 'Lauf 1', alle);
  if (alle.length) return ungueltig();
  const liste = plan.B.map(s => entscheidung(m, s, alt.get(s.id), neu.get(s.id), alle));
  if (alle.length) return ungueltig();
  const mitPaar = liste.filter(e => e.paare.length), je = (l, t) => l.filter(e => e.t === t);
  for (const t of F.ZEITEN) for (const [was, l, n] of [['Entscheidungen', liste, soll[t][0]], ['Entscheidungen mit Paar', mitPaar, soll[t][1]]]) if (je(l, t).length !== n) alle.push(`Regel 2: ${je(l, t).length} statt ${n} ${was} bei Zeitpunkt ${t}`);
  if (alle.length) return ungueltig();

  const ziehungen = T.ziehe(plan.gruppen, o.ziehungen || ZIEHUNGEN), reihen = [reihe(ziehungen, 'gesamt', mitPaar), ...F.ZEITEN.map(t => reihe(ziehungen, `Zeitpunkt ${t}`, je(mitPaar, t)))];
  pruefeBekannte(reihen, lauf1.ergebnis, alle);
  if (alle.length) return ungueltig();
  const spaet = je(liste, SPAET), d200 = reihen.find(r => r.name === `Zeitpunkt ${SPAET}`).ersetzt.wert;
  return {...kopf, gueltig: true, gruende: [], umfang: {ziehungen: ziehungen.n, gruppen: plan.gruppen.length}, zugarten: haeufigkeiten(spaet), c3: {reihen, folge: folgeC3(d200)}, genauigkeit: genauigkeit(reihen, Object.fromEntries(F.ZEITEN.map(t => [t, je(liste, t).length]))),
          /* je Kandidat bei Zeitpunkt 200 die Zahl angrenzender Ketten, zum Nachsehen auf dem Brett; kommt in eine eigene Datei */
          ketten: spaet.map(e => ({id: e.id, kandidaten: Object.fromEntries(e.kandidaten.map(k => [M.zuGtp(k.feld), k.ketten]))}))};
}

/* ── Text ───────────────────────────────────────────────────────────────── */
const komma = (x, n = 1) => x.toFixed(n).replace('.', ','), tausend = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' '), vorz = (x, n = 1) => (x < 0 ? '−' : '+') + komma(Math.abs(x), n), prozent = (n, von) => von ? `${komma(100 * n / von)} %` : '–';
/* Anteile stehen als Prozent oder Prozentpunkte im Text; ungültige Ziehungen werden genannt, wenn es welche gibt */
const zelle = (m, f = vorz) => `${f(100 * m.wert)} ${m.ci ? `[${f(100 * m.ci[0])}; ${f(100 * m.ci[1])}]` : 'kein Intervall'}${m.ungueltig ? `, ungültig ${m.ungueltig}` : ''}`;
const tabelle = (kopf, zeilen) => [kopf, kopf.map((_, i) => i ? '---:' : '---'), ...zeilen].map(z => `| ${z.join(' | ')} |`).concat('');
function bericht(a) {
  const z = ['<!-- Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE) · SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0 -->', '# Vorzählung zu den eigenen Freiheiten', '',
    `- Vorabfestlegung: \`${DOC}\`, §8 und Nachtrag 1`, `- Commit \`${a.commit}\`, gespeicherte Werte vom Stand \`${a.stand}\``, `- **${a.gueltig ? 'Gültig' : 'KEIN URTEIL'}**`, ''];
  if (!a.gueltig) return [...z, 'Gründe:', '', ...a.gruende.slice(0, 30).map(g => `- ${g}`), ...(a.gruende.length > 30 ? [`- und ${a.gruende.length - 30} weitere`] : [])].join('\n') + '\n';
  const h = a.zugarten, n = h.entscheidungen, r = a.c3.reihen, d200 = r.find(x => x.name === `Zeitpunkt ${SPAET}`).ersetzt, bewerter = Object.keys(R.BEWERTER), summe = o => Object.values(o).reduce((x, y) => x + y, 0);
  z.push('Archivrechnung ohne neue Rollouts und ohne KataGo. Sie klärt, ob und in welchem Umfang gemessen wird. Die drei Fragen der Messung beantwortet sie nicht, und ein Go ist sie auch nicht.', '',
    `- **Anlass (Nachtrag 1):** D₂₀₀ mit „ersetzt“ ist ${zelle(d200)} Prozentpunkte. ${FOLGE_C3[a.c3.folge]}`,
    `- **Umfang (§8), falls gemessen wird:** ${h.mit['V und R']} von ${n} Entscheidungen bei Zeitpunkt ${SPAET} enthalten beide Paararten. Bei ${tausend(PARTIEN)} Partien sind rund ${tausend(h.erwartet['V und R'])} zu erwarten. ${FOLGE_UMFANG[h.folge]}`, '');
  const anteile = (namen, o) => namen.map(x => [x, tausend(o[x]), prozent(o[x], summe(o))]), mit = (name, g) => [name, h.mit[g], prozent(h.mit[g], n), g in h.erwartet ? tausend(h.erwartet[g]) : '–'];
  z.push(`## 1. Zugarten bei Zeitpunkt ${SPAET}`, '', `${n} Entscheidungen, davon ${h.mit.Paar} mit mindestens einem Paar. Wie oft der verbindende Zug nach KataGo der bessere ist, wurde absichtlich nicht gezählt.`, '',
    ...tabelle(['Art des Zugs', 'Kandidaten', 'Anteil'], anteile(Z.ZUGARTEN, h.kandidaten)), ...tabelle(['Art des Paars', 'Paare', 'Anteil'], anteile(Z.PAARARTEN, h.paare)),
    ...tabelle(['Entscheidungen mit mindestens einem Paar', 'Zahl', `Anteil an ${n}`, `erwartet bei ${tausend(PARTIEN)} Partien`], [mit('aus V: genau ein Zug verbindet', 'V'), mit('aus R: alle anderen', 'R'), mit('**aus V und aus R, für Frage 3**', 'V und R'),
      mit('verbindend gegen angeschlossen und gleiche Art, für K_verb', 'K_verb'), mit('angeschlossen gegen lose und gleiche Art, für K_lose', 'K_lose')]),
    'Für K_verb und K_lose gibt es keine eigene Grenze. In der Messung gelten sie ab 100 gemeinsamen Entscheidungen als geprüft (§4).', '',
    '## 2. Zeile C3 aus §1, neu gerechnet', '', `**Keine Bestätigung:** Dieselben Daten haben die Frage aufgeworfen. Differenzen in Prozentpunkten, mit 95-%-Intervall aus ${tausend(a.umfang.ziehungen)} Ziehungen über ${tausend(a.umfang.gruppen)} Gruppen.`, '',
    ...tabelle(['', 'Entscheidungen', 'heute, in %', '**D: ersetzt − heute**', 'verschoben − heute', 'weggelassen − heute, wie in §1', 'weggelassen − verschoben'], r.map(x => [x.name, x.n, zelle(x.heute, komma), `**${zelle(x.ersetzt)}**`, zelle(x.verschoben), zelle(x.weggelassen), zelle(x.rest)])),
    'Mittleres Q als Maß für das Niveau:', '', ...tabelle(['', ...bewerter], r.map(x => [x.name, ...bewerter.map(b => vorz(x.niveau[b], 2))])),
    '## 3. Genauigkeit der geplanten Messung', '', ...tabelle(['', ...r.map(x => x.name)], [['Streuung von D je Entscheidung, Prozentpunkte', ...r.map(x => komma(100 * x.streuung))]]),
    ...tabelle(['halbes Intervall, Prozentpunkte', 'in §7 angenommen', 'mit dieser Streuung'], [['Frage 1', 'frage1'], ['Frage 2, 97,5 %', 'frage2'], ['Sicherheitskriterium', 'sicherheit']].map(([name, g]) => [name, komma(ANGENOMMEN[g]), komma(100 * a.genauigkeit[g])])),
    'Gerechnet wie in §7, ohne Abhängigkeiten innerhalb der neuen Gruppen. Die Streuung für Frage 3 bleibt eine Annahme, weil K hier absichtlich nicht gerechnet wurde.');
  return z.join('\n') + '\n';
}

/* ── Schreiben und Aufruf ───────────────────────────────────────────────── */
/* quellen liefert {material, pruefung2, lauf1} und hat keinen Standard: Ohne Angabe wird an nichts gerechnet */
function schreibe(o, quellen) {
  const lauf = process.env.GITHUB_RUN_ID || null;
  let a;
  try { const q = quellen(); a = auswerten(q.material, q.pruefung2, q.lauf1, {commit: o.commit, lauf, ziehungen: o.ziehungen, soll: o.soll, sollPlan: o.sollPlan}); }
  catch (e) {
    /* falsche Prüfsumme, unlesbare Datei oder nicht endlicher Wert: kein Urteil, der Grund steht im Bericht */
    console.error(e.stack || String(e));
    a = {commit: o.commit, stand: M.STAND, lauf, gueltig: false, gruende: [`Abbruch: ${e.message}`]};
  }
  const {ketten, ...ergebnis} = a;
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(ergebnis, null, 1) + '\n');
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), bericht(a));
  if (a.gueltig) fs.writeFileSync(path.join(o.aus, 'ketten.jsonl'), ketten.map(x => JSON.stringify(x) + '\n').join(''));
  console.log(a.gueltig ? 'Bericht gültig' : 'KEIN URTEIL, Gründe in bericht.md');
  return a.gueltig ? 0 : 1;
}
/* los ist in den Tests ein Ersatz */
function main(argv, los = schreibe) {
  const falsch = text => Object.assign(new Error(text), {aufruf: true}), o = L.optionen(argv);
  for (const k of Object.keys(o)) if (!['commit', 'aus'].includes(k)) throw falsch(`--${k} unbekannt`);
  for (const k of ['commit', 'aus']) if (o[k] === undefined) throw falsch(`--${k} fehlt`);
  if (!/^[0-9a-f]{40}$/.test(o.commit)) throw falsch('--commit verlangt 40 Hex-Zeichen');
  /* schon hier, damit ein gesperrter Aufruf auch nichts schreibt */
  verlangeWorkflow();
  return los(o, ausArchiv);
}

module.exports = {DOC, DATEIEN, SOLL, PARTIEN, ZIEHUNGEN, ANGENOMMEN, FOLGE_UMFANG, FOLGE_C3, umfang, haeufigkeiten, folgeC3, genauigkeit, pruefeBekannte, auswerten, bericht, ausArchiv, schreibe, main};
if (require.main === module) { try { process.exitCode = main(process.argv.slice(2)); } catch (e) { console.error(e.aufruf ? `Bedienfehler: ${e.message}` : e.stack || String(e)); process.exitCode = 2; } }
