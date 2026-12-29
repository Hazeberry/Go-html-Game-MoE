// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Spielten die PWA-Partien nach den Regeln der App? (docs/zaehlung-mechanismus.md §3, Nachtrag vom 29.12.2026)

   Vor der Korrektur GTP-1 prüfte der Adapter weder Ko noch Wiederholung noch Selbstmord, und GNU Go meldet eine Wiederholung nicht. Hier werden alle Züge der
   archivierten Partien (docs/daten/pwa-vergleich/lauf1) nachgespielt und gegen eine eigene Regelprüfung gehalten, die nichts aus index.html übernimmt: besetztes
   Feld, Selbstmord, Wiederholung einer früheren Stellung (damit auch Ko). Keine Partie, kein GNU Go. Vorweg prüft sich die Prüfung an vier gebauten Folgen selbst.

   Aufruf: node auswertung/pwa-regelpruefung.js   Exit 0: gezählt; 1: die Selbstprüfung schlägt nicht an */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ORDNER = path.join(__dirname, '..', 'docs', 'daten', 'pwa-vergleich', 'lauf1'), SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const vonGtp = s => (/^pass$/i.test(s) ? -1 : (19 - Number(s.slice(1))) * 19 + SPALTEN.indexOf(s[0].toUpperCase()));
const NACHBARN = Array.from({length: 361}, (_, i) => { const x = i % 19, y = (i - x) / 19; return [x > 0 && i - 1, x < 18 && i + 1, y > 0 && i - 19, y < 18 && i + 19].filter(n => n !== false); });

function kette(b, i) {
  const steine = [i], da = new Set(steine); let frei = false;
  for (let k = 0; k < steine.length; k++) for (const n of NACHBARN[steine[k]]) if (!b[n]) frei = true; else if (b[n] === b[i] && !da.has(n)) { da.add(n); steine.push(n); }
  return {steine, frei};
}
/* zuege: [{farbe, zug}]; Rückgabe: Verstöße [{nr (ab 1), farbe, zug, grund}] */
function verstoesse(zuege) {
  let b = Buffer.alloc(361); const gewesen = new Set([b.toString('latin1')]), aus = [];
  zuege.forEach(({farbe, zug}, j) => {
    const i = vonGtp(zug); if (i < 0) return;
    const neu = Buffer.from(b); neu[i] = farbe;
    for (const n of NACHBARN[i]) if (neu[n] === 3 - farbe) { const k = kette(neu, n); if (!k.frei) for (const s of k.steine) neu[s] = 0; }
    const bild = neu.toString('latin1'), grund = b[i] ? 'besetzt' : !kette(neu, i).frei ? 'Selbstmord' : gewesen.has(bild) ? 'Wiederholung' : null;
    if (grund) aus.push({nr: j + 1, farbe, zug, grund});
    gewesen.add(bild); b = neu;
  });
  return aus;
}

const folge = t => t.split(' ').map(x => ({farbe: x[0] === 'b' ? 1 : 2, zug: x.slice(1)}));
const selbst = [['bD4 wD4', 'besetzt'], ['wA2 wB1 bA1', 'Selbstmord'], ['wB2 wA3 wC3 wB4 bA2 bB1 bC2 bB3 wpass bpass wB2', 'Wiederholung'], ['wA2 bQ16 wpass bA1', null]];
for (const [t, soll] of selbst) {
  const v = verstoesse(folge(t)), ist = v.length ? v[v.length - 1].grund : null;
  if (ist !== soll) { console.error(`Selbstprüfung: „${t}“ ergibt ${ist} statt ${soll}`); process.exit(1); }
}
for (const name of ['m1', 'm2', 'k1', 'kontrolle']) {
  const z = {partien: 0, zuege: 0, adapter: 0, engine: 0}, funde = [];
  for (const zeile of zlib.gunzipSync(fs.readFileSync(path.join(ORDNER, `${name}.jsonl.gz`))).toString('utf8').trim().split('\n')) {
    const p = JSON.parse(zeile), zuerst = p.beginnt === 'S' ? 1 : 2, wir = p.wirFarbe === 'S' ? 1 : 2;
    const zuege = p.zuege.map((zug, j) => ({farbe: j % 2 ? 3 - zuerst : zuerst, zug}));
    z.partien++; z.zuege += zuege.length;
    for (const {farbe, zug} of zuege) if (vonGtp(zug) >= 0) z[farbe === wir ? 'engine' : 'adapter']++;
    for (const v of verstoesse(zuege)) funde.push(`Partie ${p.nr}, Zug ${v.nr} ${v.zug} (${v.farbe === wir ? 'Engine' : 'Adapter'}): ${v.grund}`);
  }
  console.log(`${name}: ${z.partien} Partien, ${z.zuege} Züge, Steine vom Adapter ${z.adapter}, von der Engine ${z.engine}, Verstöße ${funde.length}`);
  for (const f of funde) console.log('  ' + f);
}
