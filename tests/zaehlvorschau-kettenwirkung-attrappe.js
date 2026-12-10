// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* GTP-Attrappe für GNU Go in den Tests der Kettenwirkung (tests/zaehlvorschau-kettenwirkung.js). Keine Suite.
   Versteht boardsize, clear_board, komi, play, list_stones, final_score (Flächenstand mit dem Zähler aus auswertung/zaehlvorschau-kettenwirkung/zaehler.js)
   und final_status_list dead. Umgebungsvariablen:
     ATTRAPPE_TOT=1     final_status_list dead nennt den ersten schwarzen Stein (GNU Go hielte Steine für tot)
     ATTRAPPE_WEG=1     final_score liegt um 2 höher, wenn der erste play-Befehl Weiß war (Abhängigkeit vom Weg der Belegung)
     ATTRAPPE_VERSATZ=N final_score liegt um N höher (GNU Go zählt anders als der Zähler)
     ATTRAPPE_ABW=N     final_score liegt um N höher, sobald mindestens ein Stein auf dem Brett steht (Zählweise weicht vom Zähler ab)
     ATTRAPPE_BRETT=1   list_stones black lässt einen Stein weg (Brett stimmt nicht)
     ATTRAPPE_FEHLER=1  final_score antwortet mit „?“ */
'use strict';
const readline = require('readline');
const W = require('../auswertung/zaehlvorschau-kettenwirkung/zaehler.js');
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const zuGtp = i => SPALTEN[i % 19] + (19 - Math.floor(i / 19));
const vonGtp = s => (19 - +s.slice(1)) * 19 + SPALTEN.indexOf(s[0].toUpperCase());
const brett = new Uint8Array(361);
let ersterZug = null;
const antwort = (ok, text = '') => process.stdout.write(`${ok ? '=' : '?'} ${text}\n\n`);
const liste = f => { const l = []; for (let i = 0; i < 361; i++) if (brett[i] === f) l.push(zuGtp(i)); return l; };
const rl = readline.createInterface({input: process.stdin});
rl.on('line', zeile => {
  const t = zeile.trim();
  if (!t) return;
  const [c, ...a] = t.split(/\s+/);
  switch (c) {
    case 'boardsize': case 'komi': case 'protocol_version': case 'name': case 'version': return antwort(true);
    case 'clear_board': brett.fill(0); ersterZug = null; return antwort(true);
    case 'play': { if (ersterZug === null) ersterZug = /^w/i.test(a[0]) ? 'w' : 'b'; brett[vonGtp(a[1])] = /^b/i.test(a[0]) ? 1 : 2; return antwort(true); }
    case 'list_stones': {
      const l = liste(/^b/i.test(a[0]) ? 1 : 2);
      if (process.env.ATTRAPPE_BRETT && /^b/i.test(a[0]) && l.length) l.pop();
      return antwort(true, l.join(' '));
    }
    case 'final_score': {
      if (process.env.ATTRAPPE_FEHLER) return antwort(false, 'Fehler');
      let s = W.besitz(brett, new Set(), 7.5).stand;
      if (process.env.ATTRAPPE_WEG && ersterZug === 'w') s += 2;
      if (process.env.ATTRAPPE_VERSATZ) s += +process.env.ATTRAPPE_VERSATZ;
      if (process.env.ATTRAPPE_ABW && brett.some(x => x)) s += +process.env.ATTRAPPE_ABW;
      return antwort(true, s > 0 ? `B+${s}` : s < 0 ? `W+${-s}` : '0');
    }
    case 'final_status_list': return antwort(true, a[0] === 'dead' && process.env.ATTRAPPE_TOT ? liste(1).slice(0, 1).join(' ') : '');
    case 'quit': return process.stdout.write('= \n\n', () => process.exit(0));
    default: return antwort(false, 'unbekannter Befehl');
  }
});
