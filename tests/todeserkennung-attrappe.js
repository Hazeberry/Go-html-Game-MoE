#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* GTP-Attrappe für tests/todeserkennung-untersuchung.js (keine Suite, kein Teil von ALLE): antwortet wie Fuego und wie KataGo
   auf die Befehle, die auswertung/todeserkennung-untersuchung/lauf.js schickt (Einstellbefehle leer, play, list_stones,
   showboard, final_status_list dead/seki). Aufrufargumente beliebig (Fuego: --nobook --quiet; KataGo: gtp -model … -config …).
   Steuerung über Umgebungsvariablen:
     ATTRAPPE_TOT              tote Steine (Liste von Koordinaten), nur besetzte Punkte
     ATTRAPPE_SEKI             Seki-Steine (nur KataGo-Abfrage)
     ATTRAPPE_UNRUHIG=<datei>  jeder zweite Prozessstart (Zähler in <datei>) nennt zusätzlich den ersten besetzten Punkt als tot
     ATTRAPPE_FEHLER=1         final_status_list dead wird mit „?“ beantwortet
     ATTRAPPE_BRETT_FALSCH=1   der erste play-Befehl wird verschluckt (Brett weicht ab)
     ATTRAPPE_NEXT=falsch      showboard nennt den falschen nächsten Spieler
     ATTRAPPE_NEXT=aus         showboard wird nicht verstanden („?“), wie bei einem Fuego ohne diesen Befehl
     ohne ATTRAPPE_NEXT: showboard nennt als nächsten Spieler die Gegenfarbe des letzten play-Befehls (Schwarz, wenn noch keiner kam) */
'use strict';
const SP = 'ABCDEFGHJKLMNOPQRST';
const zu = i => SP[i % 19] + (19 - Math.floor(i / 19));
const von = s => (19 - Number(s.slice(1))) * 19 + SP.indexOf(s[0].toUpperCase());
const NB = i => { const x = i % 19, y = Math.floor(i / 19), n = []; if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19); return n; };
let b = new Uint8Array(361), ungerade = false, plays = 0, letzter = 0;
if (process.env.ATTRAPPE_UNRUHIG) {
  const f = process.env.ATTRAPPE_UNRUHIG, fs = require('fs');
  const n = fs.existsSync(f) ? Number(fs.readFileSync(f, 'utf8')) || 0 : 0;
  fs.writeFileSync(f, String(n + 1)); ungerade = n % 2 === 1;
}
const kette = i => { const c = b[i], s = [i], seen = new Set(s); let f = 0; for (let k = 0; k < s.length; k++) for (const n of NB(s[k])) { if (!b[n]) f++; else if (b[n] === c && !seen.has(n)) { seen.add(n); s.push(n); } } return {s, f}; };
function setze(i, f) { b[i] = f; for (const n of NB(i)) if (b[n] === 3 - f) { const k = kette(n); if (!k.f) for (const x of k.s) b[x] = 0; } }
const liste = v => (process.env[v] || '').split(/\s+/).filter(Boolean).filter(s => b[von(s)]);
const out = s => process.stdout.write(s + '\n\n');
const listeF = f => [...b.keys()].filter(i => b[i] === f).map(zu).join(' ');
function showboard() {
  const z = ['MoveNum: 0 HASH: 0', '   ' + SP.split('').join(' ')];
  for (let y = 0; y < 19; y++) z.push(String(19 - y).padStart(2) + ' ' + Array.from({length: 19}, (_, x) => '.XO'[b[y * 19 + x]] + ' ').join(''));
  const richtig = letzter === 1 ? 'White' : 'Black', falsch = richtig === 'Black' ? 'White' : 'Black';
  z.push('Next player: ' + (process.env.ATTRAPPE_NEXT === 'falsch' ? falsch : richtig));
  return z.join('\n');
}
require('readline').createInterface({input: process.stdin}).on('line', l => {
  const t = l.trim().split(/\s+/);
  switch (t[0]) {
    case 'clear_board': b = new Uint8Array(361); letzter = 0; return out('=');
    case 'play': {
      plays++;
      letzter = /^b/i.test(t[1]) ? 1 : 2;
      if (process.env.ATTRAPPE_BRETT_FALSCH === '1' && plays === 1) return out('=');
      if (!/^pass$/i.test(t[2])) { const i = von(t[2]); if (b[i]) return out('? illegal move'); setze(i, /^b/i.test(t[1]) ? 1 : 2); }
      return out('=');
    }
    case 'list_stones': return out('= ' + listeF(/^b/i.test(t[1]) ? 1 : 2));
    case 'showboard': return process.env.ATTRAPPE_NEXT === 'aus' ? out('? unknown command') : out('= ' + showboard());
    case 'final_status_list': {
      if (t[1] === 'seki') return out('= ' + liste('ATTRAPPE_SEKI').join(' '));
      if (process.env.ATTRAPPE_FEHLER === '1') return out('? Attrappe: Fehler');
      const tot = liste('ATTRAPPE_TOT');
      if (ungerade) { const e = [...b.keys()].find(i => b[i]); if (e !== undefined && !tot.includes(zu(e))) tot.push(zu(e)); }
      return out('= ' + tot.join(' '));
    }
    case 'quit': out('='); return process.exit(0);
    default: return out('=');
  }
});
