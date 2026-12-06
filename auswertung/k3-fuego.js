// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const {praefixe, folgeSeed, wert} = require('./k3-zug100');
const {gepaart} = require('./kandidaten-orakel/haupt-bericht');

const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const id = p => p.seed + '/' + p.nr;
const vorzeichen = p => p.armSchwarz === 'B' ? 1 : -1;
const positionen = praefixe();

function schaetzen(fuego, p) {
  const zuege = p.zuege.map((m, i) => {
    const feld = m === -1 ? 'pass' : SPALTEN[m % 19] + (19 - Math.floor(m / 19));
    return 'play ' + (i % 2 ? 'W' : 'B') + ' ' + feld;
  });
  const befehle = ['boardsize 19', 'clear_board', 'go_rules chinese', 'komi 7.5',
    'deterministic_mode', 'set_random_seed ' + folgeSeed(p), ...zuege,
    'list_stones black', 'list_stones white', 'final_score', 'uct_stat_territory', 'quit'];
  const input = befehle.map((befehl, i) => (i + 1) + ' ' + befehl).join('\n') + '\n';
  const roh = execFileSync(fuego, ['--nobook', '--quiet'], {input, encoding: 'utf8', timeout: 120000});
  const antworten = roh.trim().split(/\n\s*\n/);
  assert.equal(antworten.length, befehle.length, id(p));
  const werte = antworten.map((antwort, i) => {
    if (befehle[i] === 'final_score' && antwort.trim() === '?' + (i + 1) + ' cannot score') return '';
    const match = /^=(\d+)(?:\s+([\s\S]*))?$/.exec(antwort.trim());
    assert.equal(Number(match?.[1]), i + 1, befehle[i] + ': ' + antwort);
    return match[2] ?? '';
  });
  const [schwarz, weiss, , gebiet] = werte.slice(-5);
  const brett = Buffer.alloc(361);
  for (const [farbe, steine] of [[1, schwarz], [2, weiss]]) {
    for (const stein of steine.split(/\s+/).filter(Boolean)) {
      assert.match(stein, /^[A-HJ-T](?:[1-9]|1[0-9])$/);
      brett[(19 - Number(stein.slice(1))) * 19 + SPALTEN.indexOf(stein[0])] = farbe;
    }
  }
  assert.equal(createHash('sha256').update(brett).digest('hex'), p.brett, id(p));
  const felder = gebiet.trim().split(/\s+/).map(Number);
  assert.equal(felder.length, 361, 'Fuego-Gebietsraster');
  assert.ok(felder.every(x => Number.isFinite(x) && Math.abs(x) <= 1), 'Ungültiges Fuego-Gebiet');
  const vorsprung = felder.reduce((summe, x) => summe + x, 0) - 7.5;
  return {id: id(p), brett: p.brett, schwarz: vorsprung};
}

function bericht(dateien, fortsetzungen) {
  const werte = dateien.flatMap(datei => fs.readFileSync(datei, 'utf8').trimEnd().split('\n').map(JSON.parse));
  assert.equal(werte.length, positionen.length, 'Unvollständige Fuego-Daten');
  const fuegoMittel = [], differenzen = [];
  for (let block = 0; block < positionen.length / 10; block++) {
    let fuego = 0, fortsetzung = 0;
    for (let paar = 1; paar <= 5; paar++) {
      const datei = fortsetzungen + '/block-' + block + '-paar-' + paar + '.json';
      const spiele = JSON.parse(fs.readFileSync(datei, 'utf8'));
      assert.equal(spiele.length, 2, datei);
      for (let j = 0; j < 2; j++) {
        const index = block * 10 + (paar - 1) * 2 + j;
        const p = positionen[index], r = werte[index];
        assert.ok(r.id === id(p) && r.brett === p.brett && Number.isFinite(r.schwarz), id(p));
        fuego += vorzeichen(p) * r.schwarz / 10;
        fortsetzung += wert(p, spiele[j]) / 10;
      }
    }
    fuegoMittel.push(fuego);
    differenzen.push(fuego - fortsetzung);
  }
  console.log(JSON.stringify({stellungen: werte.length, seedbloecke: fuegoMittel.length,
    fuegoAusSichtB: gepaart(fuegoMittel, 0.05),
    fuegoMinusFortsetzung: gepaart(differenzen, 0.05)}, null, 2));
}

const [modus, ...args] = process.argv.slice(2);
if (modus === 'messen') {
  const [fuego, von, bis] = args;
  assert.ok(fuego && /^\d+$/.test(von) && /^\d+$/.test(bis));
  assert.ok(Number(von) <= Number(bis) && Number(bis) < positionen.length / 10);
  for (const p of positionen.slice(Number(von) * 10, (Number(bis) + 1) * 10)) {
    console.log(JSON.stringify(schaetzen(fuego, p)));
  }
} else if (modus === 'bericht') {
  assert.ok(args.length >= 2, 'bericht FORTSETZUNGEN FUEGO.JSONL [FUEGO.JSONL …]');
  bericht(args.slice(1), args[0]);
} else {
  throw Error('messen FUEGO ERSTER_BLOCK LETZTER_BLOCK oder bericht FORTSETZUNGEN FUEGO.JSONL');
}
