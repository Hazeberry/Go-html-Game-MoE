// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* GTP-Attrappe für GNU Go in den Tests der Komi-Aufgabe (tests/komi-aufgabe.js). Keine Suite.
   Versteht boardsize, clear_board, komi, play, list_stones und estimate_score. Der Stand von estimate_score (Sicht Schwarz, mit dem Komi der Sitzung) kommt aus
   einer Tabelle: ATTRAPPE_TABELLE zeigt auf eine JSON-Datei {"<Zahl der play-Befehle>": {"mit": x, "ohne": y}}; „mit“ gilt bei Komi 7,5, „ohne“ bei Komi 0.
     ATTRAPPE_BRETT=1   list_stones black lässt einen Stein weg (Brett stimmt nicht)
     ATTRAPPE_FEHLER=1  estimate_score antwortet mit „?“
     ATTRAPPE_PLAY=1    der erste play-Befehl wird abgelehnt */
'use strict';
const fs = require('fs');
const readline = require('readline');
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const zuGtp = i => SPALTEN[i % 19] + (19 - Math.floor(i / 19));
const vonGtp = s => (19 - +s.slice(1)) * 19 + SPALTEN.indexOf(s[0].toUpperCase());
const brett = new Uint8Array(361);
let zuege = 0, komi = 7.5, abgelehnt = false;
const tabelle = process.env.ATTRAPPE_TABELLE ? JSON.parse(fs.readFileSync(process.env.ATTRAPPE_TABELLE, 'utf8')) : {};
const antwort = (ok, text = '') => process.stdout.write(`${ok ? '=' : '?'} ${text}\n\n`);
const liste = f => { const l = []; for (let i = 0; i < 361; i++) if (brett[i] === f) l.push(zuGtp(i)); return l; };
const rl = readline.createInterface({input: process.stdin});
rl.on('line', zeile => {
  const t = zeile.trim();
  if (!t) return;
  const [c, ...a] = t.split(/\s+/);
  switch (c) {
    case 'boardsize': case 'protocol_version': case 'name': case 'version': return antwort(true);
    case 'komi': komi = +a[0]; return antwort(true);
    case 'clear_board': brett.fill(0); zuege = 0; return antwort(true);
    case 'play': {
      if (process.env.ATTRAPPE_PLAY && !abgelehnt) { abgelehnt = true; return antwort(false, 'illegal move'); }
      zuege++;
      if (!/^pass$/i.test(a[1])) brett[vonGtp(a[1])] = /^b/i.test(a[0]) ? 1 : 2;
      return antwort(true);
    }
    case 'list_stones': {
      const l = liste(/^b/i.test(a[0]) ? 1 : 2);
      if (process.env.ATTRAPPE_BRETT && /^b/i.test(a[0]) && l.length) l.pop();
      return antwort(true, l.join(' '));
    }
    case 'estimate_score': {
      if (process.env.ATTRAPPE_FEHLER) return antwort(false, 'Fehler');
      const z = tabelle[String(zuege)];
      if (!z) return antwort(false, 'keine Tabelle für ' + zuege);
      const s = komi === 0 ? z.ohne : z.mit;
      return antwort(true, s > 0 ? `B+${s}` : s < 0 ? `W+${-s}` : '0');
    }
    case 'quit': return process.stdout.write('= \n\n', () => process.exit(0));
    default: return antwort(false, 'unbekannter Befehl');
  }
});
