// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Gleich schwache Gruppen in der Zählung (docs/zaehlung-gleichstand-vorabfestlegung.md §4 und §5).

   Für jede ausgespielte Archivpartie mit GNU Gos Endstand wird die Schlussstellung nachgestellt und nach Fläche gezählt: mit der heutigen Regel in acht
   Lagen, mit der neuen in acht Lagen und vertauschten Farben. Verglichen wird mit GNU Go. Keine Partie, keine Suche, kein GNU Go im Lauf.

   Aufruf (nur im Workflow zaehlung-gleichstand.yml):
     ZAEHLUNG_AM_ARCHIV=ja node auswertung/zaehlung-gleichstand/lauf.js --aus ergebnisse [--prozesse 4] */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), {spawn} = require('child_process');
const WURZEL = path.join(__dirname, '..', '..');
const {ladeKI} = require(path.join(WURZEL, 'tests', 'rahmen.js'));

/* Vorab gezählt, ohne eine Stellung zu bewerten (§4) */
const ERWARTET = {dateien: 186, partien: 43726, verschieden: 39690};
const ZEITPUNKT = 200, N = 361, L = 'ABCDEFGHJKLMNOPQRST';
const vonGtp = s => { s = String(s).toUpperCase(); return s === 'PASS' ? -1 : (19 - +s.slice(1)) * 19 + L.indexOf(s[0]); };

const LAGE = Array.from({length: 8}, (_, k) => Int32Array.from({length: N}, (_, i) => {
  let x = i % 19, y = (i - x) / 19;
  if (k & 1) x = 18 - x;
  if (k & 2) y = 18 - y;
  if (k & 4) [x, y] = [y, x];
  return y * 19 + x;
}));
const drehe = (b, k, tausch = false) => { const r = new Uint8Array(N); for (let i = 0; i < N; i++) r[LAGE[k][i]] = b[i] && tausch ? 3 - b[i] : b[i]; return r; };
const zurueck = (t, k) => { const r = new Uint8Array(N); for (let i = 0; i < N; i++) r[i] = t[LAGE[k][i]]; return r; };
const gleich = (a, b) => a.every((v, i) => v === b[i]);

/* Fläche Schwarz − Fläche Weiß, ohne Komi */
function flaeche(E, board, tot) {
  const b = new Uint8Array(N), f = [0, 0, 0, 0], v = new Uint8Array(N);
  for (let i = 0; i < N; i++) { b[i] = tot[i] ? 0 : board[i]; if (b[i]) f[b[i]]++; }
  for (let i = 0; i < N; i++) {
    if (b[i] || v[i]) continue;
    const q = [i]; v[i] = 1; let r = 0;
    for (let k = 0; k < q.length; k++) for (const n of E.NEIGHBORS[q[k]]) if (!b[n]) { if (!v[n]) { v[n] = 1; q.push(n); } } else r |= b[n];
    if (r === 1 || r === 2) f[r] += q.length;
  }
  return f[1] - f[2];
}

/* Ausgespielt: weder abgebrochen noch aufgegeben, zwei Pässe am Ende, GNU Gos Endstand vorhanden */
const brauchbar = p => !!p && !p.abgebrochen && !p.aufgabe && Array.isArray(p.zuege) && Number.isFinite(p.endstand)
  && p.zuege.length >= 2 && p.zuege.slice(-2).every(z => String(z).toLowerCase() === 'pass');

function* dateien(ordner) {
  for (const d of fs.readdirSync(ordner, {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const p = path.join(ordner, d.name);
    if (d.isDirectory()) yield* dateien(p); else if (d.name.endsWith('.jsonl.gz')) yield p;
  }
}
function lesePartien(ordner) {
  const partien = [], da = new Set(), zahl = {dateien: 0, partien: 0, verschieden: 0};
  for (const f of dateien(ordner)) {
    let hat = false;
    for (const z of zlib.gunzipSync(fs.readFileSync(f)).toString('utf8').split('\n')) {
      if (!z.includes('"endstand"') || !z.includes('"zuege"')) { if (z) break; continue; }
      const p = JSON.parse(z);
      if (!brauchbar(p)) continue;
      hat = true; zahl.partien++;
      const key = JSON.stringify([p.beginnt, p.vorgabeSteine || [], p.zuege]);
      if (da.has(key)) continue;
      da.add(key); partien.push({...p, datei: path.relative(ordner, f)});
    }
    if (hat) zahl.dateien++;
  }
  zahl.verschieden = partien.length;
  return {partien, zahl};
}

function stellung(E, p, bis = Infinity) {
  const b = new Uint8Array(N), zuerst = p.beginnt === 'S' ? 1 : 2;
  for (const v of p.vorgabeSteine || []) b[vonGtp(v)] = 1;
  for (let j = 0; j < p.zuege.length && j < bis; j++) {
    const i = vonGtp(p.zuege[j]), f = j % 2 ? 3 - zuerst : zuerst;
    if (i < 0) continue;
    if (!(i < N) || b[i]) throw new Error(`Zug ${j + 1} (${p.zuege[j]}) passt nicht`);
    b[i] = f; E.removeDeadGroups(b, 3 - f, i);
  }
  return b;
}
const alt = (E, b) => E.toteSteineAmEnde(b), neu = (E, b) => E.toteSteineAmEnde(b, undefined, undefined, false, true);

/* Eine Stellung in allen Lagen. abzug = Komi und Ausgleich, gnu = GNU Gos Stand aus Sicht von Schwarz */
function beurteile(E, b, abzug, gnu) {
  const tAlt = [], sAlt = [], n0 = neu(E, b), sNeu = flaeche(E, b, n0) - abzug;
  let neuFest = true;
  for (let k = 0; k < 8; k++) {
    const t = zurueck(alt(E, drehe(b, k)), k);
    tAlt.push(t); sAlt.push(flaeche(E, b, t) - abzug);
    for (const tausch of [false, true]) if (!gleich(zurueck(neu(E, drehe(b, k, tausch)), k), n0)) neuFest = false;
  }
  return {gnu, alt: sAlt, neu: sNeu, neuFest, totAbhaengig: tAlt.some(t => !gleich(t, tAlt[0])), totAnders: !gleich(tAlt[0], n0)};
}
function rechne(E, p) {
  const s = p.wirFarbe === 'S' ? 1 : -1, abzug = p.komi + (p.vorgabe >= 2 ? p.vorgabe : 0);
  const r = {datei: p.datei, nr: p.nr, seed: p.seed, ...beurteile(E, stellung(E, p), abzug, s * p.endstand)};
  if (p.zuege.length > ZEITPUNKT) {
    const b = stellung(E, p, ZEITPUNKT), st = LAGE.map((_, k) => flaeche(E, b, zurueck(alt(E, drehe(b, k)), k)));
    r.mitte = Math.max(...st) - Math.min(...st);
  }
  return r;
}

const summe = a => a.reduce((x, y) => x + y, 0), mittel = a => (a.length ? summe(a) / a.length : null);
const nachher = r => mittel(r.alt.map(x => Math.abs(x - r.gnu))) - Math.abs(r.neu - r.gnu);   /* G > 0: neu näher an GNU Go */
const EPS = 1e-9;

/* §5: gültig oder kein Urteil, dann übernehmen oder nicht */
function werteAus(zeilen, zahl, fehler = [], erwartet = ERWARTET) {
  const gruende = [...fehler];
  for (const k of Object.keys(erwartet)) if (zahl[k] !== erwartet[k]) gruende.push(`${k}: ${zahl[k]} statt ${erwartet[k]}`);
  if (zeilen.length !== zahl.verschieden) gruende.push(`${zeilen.length} Ergebnisse für ${zahl.verschieden} Partien`);
  if (zeilen.some(r => !Number.isFinite(r.neu) || r.alt.length !== 8 || !r.alt.every(Number.isFinite) || !Number.isFinite(r.gnu))) gruende.push('Stand fehlt oder ist keine Zahl');
  const genauAlt = mittel(zeilen.map(r => mittel(r.alt.map(x => +(x === r.gnu)))));
  if (!(genauAlt >= 0.5)) gruende.push('Die heutige Regel trifft GNU Gos Stand in weniger als der Hälfte der Partien, vermutlich falsch gelesen');
  if (gruende.length) return {gueltig: false, gruende, entscheidung: 'KEIN URTEIL'};
  const spanne = r => Math.max(...r.alt) - Math.min(...r.alt), sieger = (x, r) => +(Math.sign(x) === Math.sign(r.gnu));
  const betroffen = zeilen.filter(r => r.alt.some(x => x !== r.neu)), g = betroffen.map(nachher), abh = zeilen.filter(r => spanne(r) > 0), mitte = zeilen.filter(r => r.mitte !== undefined);
  const e = {
    gueltig: true, gruende, partien: zeilen.length,
    heute: {totMengeLageabhaengig: zeilen.filter(r => r.totAbhaengig).length, standLageabhaengig: abh.length, siegerLageabhaengig: zeilen.filter(r => new Set(r.alt.map(Math.sign)).size > 1).length,
      spannen: abh.map(spanne).sort((x, y) => x - y)},
    zug200: {stellungen: mitte.length, standLageabhaengig: mitte.filter(r => r.mitte > 0).length},
    neuLageabhaengig: zeilen.filter(r => !r.neuFest).length,
    genauWieGnuGo: {heute: genauAlt, neu: mittel(zeilen.map(r => +(r.neu === r.gnu)))},
    siegerWieGnuGo: {heute: mittel(zeilen.map(r => mittel(r.alt.map(x => sieger(x, r))))), neu: mittel(zeilen.map(r => sieger(r.neu, r)))},
    abweichung: {heute: mittel(zeilen.map(r => mittel(r.alt.map(x => Math.abs(x - r.gnu))))), neu: mittel(zeilen.map(r => Math.abs(r.neu - r.gnu)))},
    betroffen: {partien: betroffen.length, besser: g.filter(x => x > EPS).length, schlechter: g.filter(x => x < -EPS).length, gleich: g.filter(x => Math.abs(x) <= EPS).length, summe: summe(g)},
  };
  const gut = {fest: e.neuLageabhaengig === 0, haeufiger: e.betroffen.besser >= e.betroffen.schlechter, summe: e.betroffen.summe >= -EPS};
  return {...e, bedingungen: gut, entscheidung: gut.fest && gut.haeufiger && gut.summe ? 'übernehmen' : 'nicht übernehmen'};
}

const zahlDe = (x, n = 1) => x.toFixed(n).replace('.', ',').replace('-', '−'), pz = x => `${zahlDe(100 * x, 2)} %`;
function bericht(e, kopf) {
  const t = ['# Gleich schwache Gruppen in der Zählung: Archivrechnung', '', kopf, ''];
  if (!e.gueltig) return [...t, '**KEIN URTEIL.**', '', ...e.gruende.map(g => `- ${g}`), ''].join('\n');
  const h = e.heute, b = e.betroffen, sp = h.spannen, med = sp.length ? sp[Math.floor((sp.length - 1) / 2)] : 0;
  return [...t, `**Gültig. Entscheidung nach §5: ${e.entscheidung}.**`, '',
    '## Wie oft hängt der Stand heute von der Lage ab?', '', '| Schlussstellungen | Zahl | Anteil |', '|---|---:|---:|',
    `| alle | ${e.partien} | |`, `| Tot-Menge hängt von der Lage ab | ${h.totMengeLageabhaengig} | ${pz(h.totMengeLageabhaengig / e.partien)} |`,
    `| Stand hängt von der Lage ab | ${h.standLageabhaengig} | ${pz(h.standLageabhaengig / e.partien)} |`, `| Sieger hängt von der Lage ab | ${h.siegerLageabhaengig} | ${pz(h.siegerLageabhaengig / e.partien)} |`, '',
    sp.length ? `Spanne zwischen den acht Lagen, wo der Stand abhängt: Median ${zahlDe(med, 0)}, größte ${zahlDe(sp[sp.length - 1], 0)} Punkte.` : 'Keine Spanne.', '',
    `Nach Zug ${ZEITPUNKT} (beschreibend): ${e.zug200.standLageabhaengig} von ${e.zug200.stellungen} Stellungen.`, '',
    '## Neue Regel', '', '| | heute (Mittel der acht Lagen) | neu |', '|---|---:|---:|',
    `| Stand genau wie GNU Go | ${pz(e.genauWieGnuGo.heute)} | ${pz(e.genauWieGnuGo.neu)} |`, `| Sieger wie GNU Go | ${pz(e.siegerWieGnuGo.heute)} | ${pz(e.siegerWieGnuGo.neu)} |`,
    `| Abweichung im Mittel | ${zahlDe(e.abweichung.heute, 3)} | ${zahlDe(e.abweichung.neu, 3)} |`, '',
    '| Bedingung | Ergebnis | erfüllt |', '|---|---|---|',
    `| Tot-Menge in allen 16 Varianten gleich | ${e.neuLageabhaengig} Ausnahmen | ${e.bedingungen.fest ? 'ja' : 'nein'} |`,
    `| besser mindestens so oft wie schlechter | ${b.besser} besser, ${b.schlechter} schlechter, ${b.gleich} gleich (${b.partien} betroffen) | ${e.bedingungen.haeufiger ? 'ja' : 'nein'} |`,
    `| Summe der Verbesserungen nicht negativ | ${zahlDe(b.summe, 1)} Punkte | ${e.bedingungen.summe ? 'ja' : 'nein'} |`, ''].join('\n');
}

function optionen(argv) {
  const o = {prozesse: 1};
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i].replace(/^--/, '');
    if (!['aus', 'prozesse', 'teil'].includes(k) || argv[i + 1] === undefined) throw new Error(`Unbekannte oder unvollständige Option ${argv[i]}`);
    o[k] = argv[i + 1];
  }
  if (!o.aus) throw new Error('--aus fehlt');
  return o;
}
async function main(argv) {
  const o = optionen(argv);
  if (process.env.ZAEHLUNG_AM_ARCHIV !== 'ja') throw new Error('Die Archivrechnung läuft nur im Workflow zaehlung-gleichstand.yml');
  const ordner = path.join(WURZEL, 'docs', 'daten'), {partien, zahl} = lesePartien(ordner);
  if (o.teil !== undefined) {
    const [i, n] = o.teil.split('/').map(Number), E = ladeKI({mitNetz: false}), aus = [];
    partien.forEach((p, k) => { if (k % n !== i) return; try { aus.push({k, ...rechne(E, p)}); } catch (e) { aus.push({k, fehler: `${p.datei} Nr. ${p.nr}: ${e.message}`}); } });
    fs.writeFileSync(o.aus, aus.map(z => JSON.stringify(z)).join('\n') + '\n');
    return 0;
  }
  const n = +o.prozesse, fehler = []; fs.mkdirSync(o.aus, {recursive: true});
  const teile = Array.from({length: n}, (_, i) => path.join(o.aus, `teil-${i}.jsonl`));
  await Promise.all(teile.map((t, i) => new Promise(fertig => spawn(process.execPath, [__filename, '--aus', t, '--teil', `${i}/${n}`], {stdio: 'inherit'})
    .on('close', c => { if (c !== 0) fehler.push(`Teil ${i} endete mit Exit ${c}`); fertig(); }))));
  const alle = teile.flatMap(t => (fs.existsSync(t) ? fs.readFileSync(t, 'utf8').split('\n').filter(Boolean).map(z => JSON.parse(z)) : [])).sort((a, b) => a.k - b.k);
  teile.forEach(t => fs.rmSync(t, {force: true}));
  fehler.push(...alle.filter(z => z.fehler).map(z => z.fehler));
  const zeilen = alle.filter(z => !z.fehler), e = werteAus(zeilen, zahl, fehler);
  const kopf = `Lauf ${process.env.GITHUB_RUN_ID || 'ohne Kennung'}, Commit \`${process.env.GITHUB_SHA || 'unbekannt'}\`. Gelesen: ${zahl.dateien} Dateien, ${zahl.partien} Partien, ${zahl.verschieden} verschiedene. Festlegung: \`docs/zaehlung-gleichstand-vorabfestlegung.md\`.`;
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), bericht(e, kopf));
  fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify({zahl, ...e}, null, 1) + '\n');
  const auffaellig = zeilen.filter(r => r.totAbhaengig || r.totAnders || !r.neuFest || r.alt.some(x => x !== r.neu));
  fs.writeFileSync(path.join(o.aus, 'betroffene.jsonl.gz'), zlib.gzipSync(auffaellig.map(z => JSON.stringify(z)).join('\n') + '\n'));
  console.log(e.gueltig ? 'gültig' : 'KEIN URTEIL');
  return e.gueltig ? 0 : 1;
}

module.exports = {ERWARTET, LAGE, drehe, zurueck, gleich, flaeche, brauchbar, stellung, beurteile, rechne, werteAus, bericht, lesePartien, optionen};
if (require.main === module) main(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(e.message); process.exit(2); });
