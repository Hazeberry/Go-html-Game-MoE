// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3: Punktverlauf der 72 Partien (docs/k3-punktverlauf-vorabfestlegung.md §6). Ohne GNU Go: Attrappe und Attrappen-
   Messwerte. Der Teil mit dem echten GNU Go steht in tests/k3-punktverlauf-gnugo.js. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {test, laufeTests} = require('./rahmen');
const P = require('../auswertung/k3-punktverlauf');
const W = require('../auswertung/k3-wurzeldiagnose');
const ROOT = path.join(__dirname, '..');
const AUSWAHL = require('../docs/daten/k3-wurzeldiagnose/auswahl.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-punktverlauf-test-'));

test('Befehle: Messpunkte 100 bis 300 und Ende, Pass, Ende auf einem Messpunkt nicht doppelt', () => {
  const z = Array.from({length: 320}, (_, k) => k === 5 ? -1 : k);
  const b = P.befehle(z);
  assert.deepEqual(b.mess.map(m => m.zug), [100, 150, 200, 250, 300, 320]);
  assert.deepEqual(b.mess.map(m => m.ende), [false, false, false, false, false, true]);
  assert.equal(b.befehle[3], 'play B A19');
  assert.equal(b.befehle[8], 'play W pass');
  assert.deepEqual(b.befehle.slice(b.mess[0].schwarz, b.mess[0].schaetzung + 1), ['list_stones black', 'list_stones white', 'estimate_score']);
  assert.deepEqual(P.befehle(z.slice(0, 300)).mess.map(m => [m.zug, m.ende]), [[100, false], [150, false], [200, false], [250, false], [300, true]]);
  assert.deepEqual(P.befehle(z.slice(0, 180)).mess.map(m => m.zug), [100, 150, 180]);
});

test('Partien aus den Rohdaten: 72, Präfix plus Zugliste, passend zu Lauf 4', () => {
  const ps = P.partien();
  assert.equal(ps.length, 72);
  for (const p of ps) {
    const e = AUSWAHL.partien[p.partie];
    assert.equal(p.zuege.length, e.lauf4.zuege);
    assert.equal(p.harness.schwarz, e.lauf4.schwarz);
  }
});

test('Messen an der GTP-Attrappe: Brett stimmt an jedem Messpunkt, Schätzung lesbar', async () => {
  const starter = path.join(tmp, 'gnugo-attrappe.sh');
  fs.writeFileSync(starter, '#!/bin/sh\nexec ' + JSON.stringify(process.execPath) + ' '
    + JSON.stringify(path.join(__dirname, 'gtp-attrappe.js')) + ' "$@"\n');
  fs.chmodSync(starter, 0o755);
  const M = await P.messen(starter, undefined, 2, [0, 25]);
  assert.equal(M.partien.length, 2);
  const zuege = new Map(P.partien().map(q => [q.partie, q.zuege]));
  for (const p of M.partien) {
    /* jeder Befehl (auch quit) bekommt genau eine Antwort; weniger heißt: Ausgabe der Attrappe abgeschnitten */
    const erwartet = P.befehle(zuege.get(p.partie)).befehle.length;
    assert.equal(p.antworten, erwartet, 'Partie ' + p.partie + ': ' + p.antworten + ' von ' + erwartet + ' GTP-Antworten angekommen (Ausgabe abgeschnitten?)');
    assert.equal(p.abgelehnt, null);
    assert.ok(p.werte.length >= 2 && p.werte.every(w => w.brettOk && Number.isFinite(w.schwarz)), JSON.stringify(p.werte));
    assert.equal(p.werte[p.werte.length - 1].zug, p.zuege);
  }
});

/* Attrappen-Messwerte: Wert aus Sicht von Schwarz so gesetzt, dass er aus Sicht von 5200 = f(Schicht, Zug) ist */
function messwerte(f, aendern = () => {}) {
  const ps = P.partien();
  const M = {version: P.GNUGO_VERSION, aufruf: P.AUFRUF.join(' '), komi: 7.5, rohdaten: P.ROHDATEN_SHA, partien: ps.map(p => {
    const punkte = [...P.MESSPUNKTE.filter(k => k <= p.zuege.length), ...(P.MESSPUNKTE.includes(p.zuege.length) ? [] : [p.zuege.length])];
    return {partie: p.partie, stellung: p.stellung, t: p.t, schicht: p.schicht, hochSchwarz: p.hochSchwarz, zuege: p.zuege.length,
      harness: p.harness, abgelehnt: null, werte: punkte.map(k => ({zug: k, ende: k === p.zuege.length, brettOk: true,
        schwarz: (p.hochSchwarz ? 1 : -1) * f(p, k), oben: null, unten: null}))};
  })};
  aendern(M);
  return M;
}

test('Bericht: Sicht 5200, Einheit Stellung, laufende Partien, Schluss getrennt', () => {
  const erg = P.bericht(messwerte((p, k) => (p.schicht === 'D' ? -1 : 1) * (k / 100) + (p.t ? 0.5 : -0.5)));
  assert.ok(erg.gueltig, erg.gruende.join('\n'));
  const D = erg.schichten.D;
  const z100 = D.zeilen[0];
  assert.equal(z100.partien, 24);
  assert.equal(z100.stellungen, 12);
  assert.ok(Math.abs(z100.w.mittel - -1) < 1e-9);             /* t = 0 und 1 heben sich je Stellung auf */
  assert.ok(Math.abs(D.zeilen[2].d.mittel - -1) < 1e-9);       /* Zug 200 minus Zug 100 */
  for (const s of W.SCHICHTEN) for (const r of erg.schichten[s].zeilen) {
    const soll = AUSWAHL.partien.filter(e => e.schicht === s && e.lauf4.zuege >= r.zug);
    assert.equal(r.partien, soll.length);
    assert.equal(r.stellungen, new Set(soll.map(e => e.stellung)).size);
  }
  assert.equal(D.schluss.partien, 24);
  assert.match(P.berichtMd(erg), /\| Ende \| 24 \|/);
});

test('Formulierung (§4): erster Messpunkt, Serie rückwärts, Unterbrechung auch über 0', () => {
  const pk = lagen => [100, 150, 200, 250, 300].map((zug, i) => ({zug, lage: lagen[i]}));
  assert.equal(P.formulierung(pk(['null', 'unter', 'null', 'unter', 'unter'])),
    'Erstmals war der Rückstand bei Zug 150 erkennbar; auch bei Zug 250, 300. Ab Zug 250 war er an jedem verbleibenden Messpunkt bis Zug 300 erkennbar.');
  assert.equal(P.formulierung(pk(['null', 'null', 'unter', 'unter', 'null'])),
    'Erstmals war der Rückstand bei Zug 200 erkennbar; auch bei Zug 250. Ein bis Zug 300 durchgängiger Rückstand ist nicht erkennbar (Unterbrechung bei Zug 300).');
  assert.match(P.formulierung(pk(['unter', 'ueber', 'unter', 'unter', 'unter'])), /Ab Zug 200 .*Intervall ganz über 0 bei Zug 150\./);
  assert.equal(P.formulierung(pk(['null', 'null', 'null', 'null', 'null'])), 'An keinem Messpunkt bis Zug 300 sah GNU Go im Mittel einen Rückstand.');
  assert.match(P.formulierung([{zug: 100, lage: 'unter'}, {zug: 150, lage: 'unter'}, {zug: 200, lage: 'unter'}, {zug: 250, lage: null}, {zug: 300, lage: null}]),
    /bis Zug 200 \(letzter Messpunkt mit Daten/);
  assert.equal(P.lage({lo: -2, hi: -1}), 'unter');
  assert.equal(P.lage({lo: 1, hi: 2}), 'ueber');
  assert.equal(P.lage({lo: -1, hi: 1}), 'null');
});

test('Jede Ungültigkeitsregel (§5) führt zu KEIN URTEIL', () => {
  const fall = (aendern, muster) => {
    const erg = P.bericht(messwerte(() => 0, aendern));
    assert.equal(erg.gueltig, false);
    assert.ok(erg.gruende.some(g => muster.test(g)), erg.gruende.join('\n'));
    assert.match(P.berichtMd(erg), /KEIN URTEIL/);
  };
  fall(M => { M.version = 'GNU Go 3.7.12'; }, /GNU-Go-Version/);
  fall(M => { M.aufruf = '--mode gtp'; }, /Aufruf/);
  fall(M => { M.rohdaten = 'x'; }, /Rohdaten/);
  fall(M => { M.partien.pop(); }, /Partie 71: fehlt/);
  fall(M => { M.partien.push(M.partien[3]); }, /Partie 3: doppelt/);
  fall(M => { M.partien[4].t = 1 - M.partien[4].t; }, /Partie 4: Zuordnung/);
  fall(M => { M.partien[5].abgelehnt = {befehl: 'play B A1', antwort: '? illegal move'}; }, /lehnt play B A1 ab/);
  fall(M => { M.partien[6].werte[1].brettOk = false; }, /Brett nach Zug 150/);
  fall(M => { M.partien[7].werte[0].schwarz = null; }, /Schätzung nach Zug 100 fehlt/);
  fall(M => { M.partien[8].werte.splice(1, 1); }, /Messpunkte/);
  /* Gegenproben von Hazeberry: fremde zusätzliche Partie; zweites Endkennzeichen bei Zug 100 */
  fall(M => { M.partien.push(Object.assign(JSON.parse(JSON.stringify(M.partien[0])), {partie: 999})); }, /Partie 999: nicht in der Auswahl/);
  fall(M => { M.partien[9].werte[0].ende = true; }, /Partie 9: Endkennzeichen nicht eindeutig/);
  fall(M => { M.partien[10].werte[M.partien[10].werte.length - 1].ende = false; }, /Partie 10: Endkennzeichen nicht eindeutig/);
});

test('Workflow: GNU Go, Bericht, Ergebnisbranch', () => {
  const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/k3-punktverlauf.yml'), 'utf8');
  assert.match(yml, /runs-on: ubuntu-24\.04/);
  assert.match(yml, /apt-get install -y -qq gnugo/);
  assert.match(yml, /node auswertung\/k3-punktverlauf\.js messen \/usr\/games\/gnugo/);
  assert.match(yml, /node auswertung\/k3-punktverlauf\.js bericht/);
  assert.match(yml, /ergebnisse\/k3-punktverlauf-lauf\$\{LAUF\}/);
});

test('Attrappe: bei quit ist die Ausgabe vollständig geschrieben, auch wenn der Leser spät liest; fehlende Antworten fallen auf', async () => {
  const {spawnSync} = require('node:child_process');
  /* Die Ausgabe muss deutlich größer sein als der Pipe-Puffer (Linux: 64 KiB), sonst passt sie vollständig hinein und der Test würde auch eine Attrappe
     bestehen, die bei quit Ausgabe verliert. Darum ein Brett mit 181 Steinen (list_stones liefert je Aufruf rund 0,4 KB) und 3000 Abfragen, rund 1 MB. */
  const befehle = ['boardsize 19', 'clear_board'];
  for (let y = 0; y < 19; y++) for (let x = 0; x < 19; x++) {
    const punkt = 'ABCDEFGHJKLMNOPQRST'[x] + (19 - y);
    if (x % 2 === 0 && y % 2 === 0) befehle.push('play B ' + punkt); else if (x % 2 === 1 && y % 2 === 1) befehle.push('play W ' + punkt);
  }
  for (let i = 0; i < 1500; i++) befehle.push('list_stones black', 'list_stones white');
  befehle.push('quit');
  /* langsamer Leser an einer echten Pipe: die Attrappe schreibt in die Pipe, `cat` liest erst nach 0,4 s; die Ausgabe wird dabei größer als der Puffer */
  const eingabe = path.join(tmp, 'attrappe-eingabe.txt');
  fs.writeFileSync(eingabe, befehle.join('\n') + '\n');
  const r = spawnSync('sh', ['-c', '"$0" "$1" < "$2" | (sleep 0.4; cat)', process.execPath, path.join(__dirname, 'gtp-attrappe.js'), eingabe], {encoding: 'utf8', maxBuffer: 1 << 24});
  const out = String(r.stdout);
  const antworten = out.split('\n').filter(z => z.startsWith('=') || z.startsWith('?')).length;
  assert.ok(out.length > 256 * 1024, 'Ausgabe größer als der Pipe-Puffer (' + out.length + ' Bytes)');
  assert.equal(antworten, befehle.length, antworten + ' von ' + befehle.length + ' Antworten');
  /* und die Auswertung zählt abgeschnittene Ausgabe sichtbar mit weniger Antworten */
  const z = Array.from({length: 120}, (_, k) => k), b = P.befehle(z);
  const gekuerzt = out.split('\n').slice(0, 40).join('\n');
  assert.ok(P.auswerten(gekuerzt, b, z).antworten < b.befehle.length, 'abgeschnittene Ausgabe liefert weniger Antworten als Befehle');
});

laufeTests('K3 – Punktverlauf').then(ok => { fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
