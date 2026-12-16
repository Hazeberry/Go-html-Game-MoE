// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
// Nur Regeln und Einflusskarte. Kein Aufruf der Suche.
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {ladeKI} = require('../../tests/rahmen');

function historisch() {
  const html = execFileSync('git', ['show', 'e40d82eb140099701d7fc4f275be275e06c374d6:index.html'],
                            {maxBuffer: 8 << 20});
  if (createHash('sha256').update(html).digest('hex') !==
      '790872377c9107d151d67ba496397599be44c76220de2477a085c9efabaf2cc5')
    throw Error('Prüfsumme der historischen index.html');
  const dir = fs.mkdtempSync(join(tmpdir(), 'bouzy-'));
  try {
    const htmlPfad = join(dir, 'index.html');
    fs.writeFileSync(htmlPfad, html);
    return ladeKI({htmlPfad, mitNetz: false});
  } finally { fs.rmSync(dir, {recursive: true}); }
}

const E = historisch();
function setzen(s, zug, kandidat) {
  const c = s.farbe, b = s.brett;
  s.farbe = 3-c;
  if (zug === 'pass') {
    s.ko = null;
    return;
  }
  if (!/^[A-HJ-T]([1-9]|1[0-9])$/.test(zug)) throw Error('Koordinate ' + zug);
  const i = 'ABCDEFGHJKLMNOPQRST'.indexOf(zug[0]) + 19*(19-Number(zug.slice(1)));
  if (b[i] || s.ko === i || (kandidat && !E.getLegalMoves(b,c,s.hist,s.ko).some(m => m.idx === i)))
    throw Error('Illegal ' + zug);
  b[i] = c;
  const cap = E.removeDeadGroups(b, 3-c, i);
  const hash = E.computeZobrist(b);
  if (!E.countLiberties(b,i,1) || s.hist.has(hash)) throw Error('Selbstmord oder Superko ' + zug);
  s.hist.add(hash);
  s.ko = E.koNachZug(b,i,cap);
}

function bild(s, f) {
  const b = s.brett;
  const z = E.bouzyKarte(b, new Int32Array(361), new Int32Array(361));
  return {brett:Array.from(b), z:Array.from(z, x => Math.sign(x)*f)};
}

function karten({prefix, B, K, RB, RK}) {
  const brett = new Uint8Array(361);
  const s = {brett, hist:new Set([E.computeZobrist(brett)]), ko:null, farbe:1};
  for (const z of prefix) setzen(s,z,false);
  const f = s.farbe === 1 ? 1 : -1;
  const aus = {S:bild(s,f)};
  for (const [rolle,zug,antwort] of [['B',B,RB],['K',K,RK]]) {
    const x = {...s, brett:brett.slice(), hist:new Set(s.hist)};
    setzen(x,zug,true);
    aus[rolle+'1'] = bild(x,f);
    if (antwort !== undefined) {
      setzen(x,antwort,true);
      aus[rolle+'2'] = bild(x,f);
    }
  }
  return aus;
}

const daten = JSON.parse(fs.readFileSync(0,'utf8'));
const aus = {};
for (const [ort,fall] of Object.entries(daten)) {
  try { aus[ort] = karten(fall); }
  catch (e) { throw Error(ort + ' ' + e.message); }
}
process.stdout.write(JSON.stringify(aus));
