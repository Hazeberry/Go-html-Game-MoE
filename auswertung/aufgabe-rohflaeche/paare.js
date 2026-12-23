// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Paartabelle B(0) gegen W(11) am Hauptlauf zur Rohfläche (docs/aufgabe-rohflaeche-vorabfestlegung.md, Nachtrag 3).

   Rechnet ausschließlich auf den archivierten Fällen von docs/daten/aufgabe-rohflaeche/haupt-lauf2/faelle.json.gz.
   Keine neue Partie, keine Änderung am Spiel, keine neue Grenze: B(0) und W(11) sind in §3 festgelegt und in Nachtrag 2
   berichtet. Neu sind allein die Paarzahlen dieses einen Vergleichs, die vollständige Überschneidung der verhinderten
   Fehlaufgaben und beides je Farbe.

   Die Regelsemantik kommt unverändert aus auswertung/aufgabebremse/lauf.js (ende, masse, vergleich, mcnemar) — demselben
   Code, der die Zahlen in Nachtrag 2 erzeugt hat.

   Die Gültigkeitsschranke sitzt in der Rechnung, nicht im Bericht (§4): Erst läuft die Gegenprobe an Nachtrag 2, und nur
   wenn sie aufgeht, werden Tafel, Überschneidung und Farbaufteilung überhaupt gerechnet. Bei einer Abweichung enthält das
   Ergebnisobjekt diese Felder nicht, und damit kann kein Ausgabeweg eine gemessene Zahl veröffentlichen. Eine Abweichung
   nennt die Prüfung und den Wert, den Nachtrag 2 dafür nennt — nie den gemessenen. Eine unlesbare Eingabe ist ebenfalls
   eine Ungültigkeit mit Bericht, kein Programmabbruch.

   Aufruf (nur nach Go, nur in GitHub Actions):
     node auswertung/aufgabe-rohflaeche/paare.js bericht --commit <40 Hex> --aus <Ordner>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const B = require(path.join(__dirname, '..', 'aufgabebremse', 'lauf.js'));

const WURZEL = path.join(__dirname, '..', '..');
const EINGABE = ['docs/daten/aufgabe-rohflaeche/haupt-lauf2/faelle.json.gz',
                 '02572ccb5181f7087cf62f32ff6619929402c2aa867884294afe9e0179b96835'];
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');

/* Regeln aus §3. B(0) und W(11) sind der Gegenstand, die übrigen dienen nur der Gegenprobe. */
const HEUTE = B.HEUTE, B0 = B.bremse(0), W11 = B.warten(11), R25 = B.bremseRoh(25), W12 = B.warten(12);

/* Soll aus Nachtrag 2. Jede Zahl steht dort gedruckt; mittel und p90 gerundet wie dort. */
const SOLL = {
  faelle: 2137, berechtigte: 1886, falschGegner: 0,
  regeln: {
    'heute':  {falsch: 251, mittel: 0.00,  p90: 0,   lang: 0},
    'B(0)':   {falsch: 191, mittel: 1.50,  p90: 0,   lang: 16},
    'W(11)':  {falsch: 163, mittel: 26.65, p90: 68,  lang: 215},
    'R(25)':  {falsch: 153, mittel: 26.22, p90: 82,  lang: 293},
    'W(12)':  {falsch: 148, mittel: 30.12, p90: 76,  lang: 246}
  },
  paare: {                       /* [nur erste falsch, nur zweite falsch] */
    'R(25)/heute': [0, 98], 'R(25)/W(11)': [35, 45], 'R(25)/W(12)': [46, 41], 'B(0)/R(25)': [56, 18]
  },
  komi: {n: 74, 'R(25)': 36, 'W(11)': 48, 'W(12)': 46}
};

/* Liest die Eingabe, ohne zu werfen. fehler ist gesetzt, wenn sie nicht lesbar ist; die Meldung trägt keine Zahl. */
function liesFaelle(pfad = path.join(WURZEL, EINGABE[0])) {
  let roh;
  try { roh = fs.readFileSync(pfad); } catch (e) { return {faelle: null, sha: null, sollSha: EINGABE[1], fehler: 'Eingabe nicht lesbar'}; }
  const sha = sha256(roh);
  let text;
  try { text = zlib.gunzipSync(roh).toString('utf8'); } catch (e) { return {faelle: null, sha, sollSha: EINGABE[1], fehler: 'Eingabe nicht entpackbar'}; }
  let faelle;
  try { faelle = JSON.parse(text); } catch (e) { return {faelle: null, sha, sollSha: EINGABE[1], fehler: 'Eingabe kein gültiges JSON'}; }
  return {faelle, sha, sollSha: EINGABE[1], fehler: null};
}

const r2 = v => v === null ? null : Math.round(v * 100) / 100;

/* Vier-Felder-Tafel zweier Regeln über „falsches Ende ja/nein“, gepaart je Fall. */
function tafel(paareA, paareB) {
  const t = {beide: 0, nurA: 0, nurB: 0, keine: 0};
  paareA.forEach((x, i) => {
    const y = paareB[i];
    if (x.partie !== y.partie) throw new Error('Paarung verletzt');
    if (x.e.falsch && y.e.falsch) t.beide++;
    else if (x.e.falsch) t.nurA++;
    else if (y.e.falsch) t.nurB++;
    else t.keine++;
  });
  return {...t, p: B.mcnemar(t.nurA, t.nurB)};
}

/* Überschneidung der verhinderten Fehlaufgaben: Welche der heutigen falschen Enden verhindert welche Regel?
   Beide Mengen sind nach Nachtrag 2 Teilmengen der heutigen (kein falsches Ende entsteht neu); geprüft wird das. */
function verhindert(paareHeute, paareA, paareB) {
  const v = {heuteFalsch: 0, beide: 0, nurA: 0, nurB: 0, keine: 0, neuA: 0, neuB: 0};
  paareHeute.forEach((h, i) => {
    const a = paareA[i], b = paareB[i];
    if (!h.e.falsch) { if (a.e.falsch) v.neuA++; if (b.e.falsch) v.neuB++; return; }
    v.heuteFalsch++;
    const wegA = !a.e.falsch, wegB = !b.e.falsch;
    if (wegA && wegB) v.beide++; else if (wegA) v.nurA++; else if (wegB) v.nurB++; else v.keine++;
  });
  return v;
}

const REGELN = {'heute': HEUTE, 'B(0)': B0, 'W(11)': W11, 'R(25)': R25, 'W(12)': W12};

/* Rechnet Tafel, Überschneidung und Farbaufteilung. Nur aus auswerten heraus, nachdem die Gegenprobe aufgegangen ist. */
function neueZahlen(faelle, paare, masse) {
  const t = tafel(paare['B(0)'], paare['W(11)']);
  const v = verhindert(paare['heute'], paare['B(0)'], paare['W(11)']);
  const farben = {};
  for (const [kurz, lang] of [['S', 'Schwarz gibt auf'], ['W', 'Weiß gibt auf']]) {
    const teil = faelle.filter(p => p.farbe === kurz);
    const pT = Object.fromEntries(Object.entries(REGELN).map(([n, r]) => [n, B.unter(teil, r)]));
    farben[kurz] = {name: lang, farbe: kurz, n: teil.length,
      masse: Object.fromEntries(Object.entries(pT).map(([n, p]) => [n, B.masse(p)])),
      tafel: tafel(pT['B(0)'], pT['W(11)']),
      verhindert: verhindert(pT['heute'], pT['B(0)'], pT['W(11)'])};
  }
  /* Stimmigkeit der neuen Tafel; eine Verletzung macht den Lauf ungültig und die Zahlen werden verworfen. */
  const stimmt = [];
  if (v.neuA || v.neuB) stimmt.push('keine neu entstandenen falschen Enden');
  if (t.nurA + t.beide !== masse['B(0)'].falsch || t.nurB + t.beide !== masse['W(11)'].falsch)
    stimmt.push('Randsummen der neuen Tafel');
  if (t.beide + t.nurA + t.nurB + t.keine !== faelle.length) stimmt.push('Summe über alle Felder der neuen Tafel');
  if (farben.S.n + farben.W.n !== faelle.length) stimmt.push('Summe beider Farben');
  for (const k of ['S', 'W'])
    if (farben[k].masse['heute'].falsch + farben[k === 'S' ? 'W' : 'S'].masse['heute'].falsch !== masse['heute'].falsch)
      stimmt.push('Summe der falschen Enden über beide Farben');
  return {tafel: t, verhindert: v, farben, stimmt};
}

/* Ergebnis. Bei einer Abweichung fehlen masse, tafel, verhindert und farben ganz — nicht nur im Bericht. */
function auswerten(ein, opt = {}) {
  const abweichungen = [];
  /* pruefung trägt nie eine Ziffer; erwartet ist stets ein Wert aus SOLL, nie ein gemessener. */
  const add = (pruefung, erwartet = null, regel = null) => abweichungen.push({regel, pruefung, erwartet});
  const basis = () => ({commit: opt.commit || null, eingabe: {datei: EINGABE[0], sha: ein.sha || null},
                        abweichungen, gueltig: false});

  if (ein.sha !== ein.sollSha) add('Prüfsumme der Eingabe');
  if (ein.fehler) { add(ein.fehler); return basis(); }
  const faelle = ein.faelle;
  if (!Array.isArray(faelle) || !faelle.length) { add('Eingabe ist keine nichtleere Liste von Fällen'); return basis(); }
  if (faelle.length !== SOLL.faelle) add('Fallzahl', SOLL.faelle);

  let paare, masse;
  try {
    paare = Object.fromEntries(Object.entries(REGELN).map(([n, r]) => [n, B.unter(faelle, r)]));
    masse = Object.fromEntries(Object.entries(paare).map(([n, p]) => [n, B.masse(p)]));
  } catch (e) { add('Fälle nach den Regeln auswertbar'); return basis(); }

  for (const [n, s] of Object.entries(SOLL.regeln)) {
    const m = masse[n];
    if (m.falsch !== s.falsch) add('falsche Enden', s.falsch, n);
    if (r2(m.mittel) !== s.mittel) add('Aufwand im Mittel', s.mittel, n);
    if (m.p90 !== s.p90) add('neunzigstes Perzentil des Aufwands', s.p90, n);
    if (m.lang !== s.lang) add('lange Fälle', s.lang, n);
    if (m.berechtigte !== SOLL.berechtigte) add('berechtigte Aufgaben', SOLL.berechtigte, n);
    if (m.falschGegner !== SOLL.falschGegner) add('falsche Enden durch Aufgabe des Gegners', SOLL.falschGegner, n);
  }
  for (const [schl, soll] of Object.entries(SOLL.paare)) {
    const [erste, zweite] = schl.split('/'), v = B.vergleich(paare[erste], paare[zweite]);
    if (v.nurA !== soll[0]) add('diskordante Paare, nur die erste Regel falsch', soll[0], schl);
    if (v.nurB !== soll[1]) add('diskordante Paare, nur die zweite Regel falsch', soll[1], schl);
  }
  const komiFaelle = faelle.filter(p => p.nurDurchKomi);
  if (komiFaelle.length !== SOLL.komi.n) add('nur durch Komi gewonnene Fälle', SOLL.komi.n);
  if (komiFaelle.some(p => p.farbe !== p.gewinner)) add('nur durch Komi gewonnene Fälle, heute alle falsch');
  for (const n of ['R(25)', 'W(11)', 'W(12)'])
    if (B.unter(komiFaelle, REGELN[n]).filter(x => x.e.falsch).length !== SOLL.komi[n])
      add('nur durch Komi gewonnene Fälle, falsche Enden', SOLL.komi[n], n);

  /* Erst hier, und nur hier, entstehen die neuen Zahlen. Vorher wird abgebrochen und nichts davon gerechnet. */
  if (abweichungen.length) return basis();
  let neu;
  try { neu = neueZahlen(faelle, paare, masse); }
  catch (e) { add('die neuen Zahlen berechenbar'); return basis(); }
  if (neu.stimmt.length) { neu.stimmt.forEach(s => add(s)); return basis(); }

  return {commit: opt.commit || null, eingabe: {datei: EINGABE[0], sha: ein.sha}, n: faelle.length,
          masse, tafel: neu.tafel, verhindert: neu.verhindert, farben: neu.farben, abweichungen: [], gueltig: true};
}

const pz = (x, n) => n ? `${(100 * x / n).toFixed(1)} %` : '–';
const pw = p => p >= 0.001 ? p.toFixed(4) : p.toExponential(1).replace('e', ' · 10^').replace('+', '');
const zeigeAbw = x => `${x.regel ? x.regel + ', ' : ''}${x.pruefung}: weicht ab`
  + (x.erwartet === null ? '' : ` (Nachtrag 2 nennt ${String(x.erwartet).replace('.', ',')})`);

function bericht(a) {
  const z = ['# Paartabelle B(0) gegen W(11) (Nachtrag 3)', ''];
  if (!a.gueltig) {
    z.push('## KEIN URTEIL', '',
           'Die Gegenprobe an Nachtrag 2 ist nicht aufgegangen. Tafel, Überschneidung und Farbaufteilung wurden darum',
           'gar nicht erst gerechnet: Weder dieser Bericht noch `ergebnis.json` enthält eine gemessene Zahl (§4). Genannt',
           'sind nur die Prüfungen, die abweichen, und der Wert, den Nachtrag 2 dafür nennt.', '',
           `Eingabe: \`${a.eingabe.datei}\`${a.eingabe.sha ? ` (SHA-256 \`${a.eingabe.sha}\`)` : ''}.`, '');
    a.abweichungen.forEach(x => z.push(`- ${zeigeAbw(x)}`));
    return z.join('\n') + '\n';
  }
  const m = a.masse, t = a.tafel, v = a.verhindert;
  z.push(`Gültig. ${a.n} Fälle aus \`${a.eingabe.datei}\` (SHA-256 \`${a.eingabe.sha}\`).`,
         a.commit ? `Gerechnet auf Commit \`${a.commit}\`.` : '', '',
         'Die Gegenprobe an Nachtrag 2 ist vollständig aufgegangen: falsche Enden, Aufwand, 90. Perzentil, lange Fälle und alle vier',
         'dort gedruckten Paarzahlen stimmen, ebenso die 74 nur durch Komi gewonnenen Fälle.', '');

  z.push('## Vier-Felder-Tafel B(0) gegen W(11)', '',
         '| | W(11) falsch | W(11) richtig | Summe |', '|---|---:|---:|---:|',
         `| **B(0) falsch** | ${t.beide} | ${t.nurA} | ${m['B(0)'].falsch} |`,
         `| **B(0) richtig** | ${t.nurB} | ${t.keine} | ${a.n - m['B(0)'].falsch} |`,
         `| **Summe** | ${m['W(11)'].falsch} | ${a.n - m['W(11)'].falsch} | ${a.n} |`, '',
         `Diskordant: nur B(0) falsch ${t.nurA}, nur W(11) falsch ${t.nurB}. Exakter McNemar-Test, zweiseitig: p = ${pw(t.p)}.`, '');

  z.push('## Überschneidung der verhinderten Fehlaufgaben', '',
         `Von den ${v.heuteFalsch} heute falschen Enden verhindern:`, '',
         '| | Anzahl | Anteil |', '|---|---:|---:|',
         `| beide Regeln | ${v.beide} | ${pz(v.beide, v.heuteFalsch)} |`,
         `| nur B(0) | ${v.nurA} | ${pz(v.nurA, v.heuteFalsch)} |`,
         `| nur W(11) | ${v.nurB} | ${pz(v.nurB, v.heuteFalsch)} |`,
         `| keine von beiden | ${v.keine} | ${pz(v.keine, v.heuteFalsch)} |`, '',
         `Neue falsche Enden: B(0) ${v.neuA}, W(11) ${v.neuB}. Keine Regel macht ein richtiges Ende falsch.`, '');

  z.push('## Je Farbe des heute Aufgebenden', '',
         '| | Fälle | heute falsch | B(0) falsch | W(11) falsch | nur B(0) falsch | nur W(11) falsch | p |',
         '|---|---:|---:|---:|---:|---:|---:|---:|');
  for (const k of ['S', 'W']) {
    const f = a.farben[k], fm = f.masse, ft = f.tafel;
    z.push(`| ${f.name} | ${f.n} | ${fm['heute'].falsch} | ${fm['B(0)'].falsch} | ${fm['W(11)'].falsch} | ${ft.nurA} | ${ft.nurB} | ${pw(ft.p)} |`);
  }
  z.push('', '| | berechtigte | Aufwand B(0) | Aufwand W(11) | > 60 Halbzüge B(0) | > 60 Halbzüge W(11) |',
         '|---|---:|---:|---:|---:|---:|');
  for (const k of ['S', 'W']) {
    const fm = a.farben[k].masse;
    z.push(`| ${a.farben[k].name} | ${fm['heute'].berechtigte} | ${r2(fm['B(0)'].mittel)} | ${r2(fm['W(11)'].mittel)} | ${fm['B(0)'].lang} | ${fm['W(11)'].lang} |`);
  }
  z.push('', '| | verhindert beide | nur B(0) | nur W(11) | keine |', '|---|---:|---:|---:|---:|');
  for (const k of ['S', 'W']) {
    const fv = a.farben[k].verhindert;
    z.push(`| ${a.farben[k].name} | ${fv.beide} | ${fv.nurA} | ${fv.nurB} | ${fv.keine} |`);
  }
  z.push('', '## Grenzen', '',
         '- Die Rechnung nimmt die archivierten Fälle, wie sie sind. Sie prüft die Serie nicht unabhängig nach (Nachtrag 2, „Nachgerechnet“)',
         '  und die Zählvorschau hinter B(0) ebenso wenig: beide stammen aus demselben Lauf.',
         '- Der Vergleich B(0) gegen W(11) war **nicht** vorab als Test festgelegt. Der p-Wert ist nachträglich und beschreibend.',
         '- Die Aufteilung je Farbe war in §5 nur für die falschen Enden vorgesehen; Aufwand und lange Fälle je Farbe sind beschreibend.',
         '- Nichts hieran sagt etwas über die Spielstärke oder darüber, wie ein Mensch längere Partien erlebt.', '');
  return z.join('\n') + '\n';
}

module.exports = {EINGABE, SOLL, REGELN, HEUTE, B0, W11, R25, W12, liesFaelle, tafel, verhindert, neueZahlen, auswerten, bericht, zeigeAbw};

if (require.main === module) {
  const [cmd, ...rest] = process.argv.slice(2), o = {};
  for (let i = 0; i < rest.length; i += 2) o[String(rest[i]).replace(/^--/, '')] = rest[i + 1];
  if (cmd !== 'bericht' || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) {
    console.error('Aufruf: bericht --commit <40 Hex> --aus <Ordner>'); process.exit(2);
  }
  /* Der Ordner entsteht vor dem Lesen, damit auch eine unlesbare Eingabe einen Bericht hinterlässt. */
  fs.mkdirSync(o.aus, {recursive: true});
  const a = auswerten(liesFaelle(), {commit: o.commit});
  const md = bericht(a);
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), md);
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(a, null, 1) + '\n');
  process.stdout.write(md);
  process.exit(a.gueltig ? 0 : 1);
}
