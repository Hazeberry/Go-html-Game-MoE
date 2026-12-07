#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* KataGo-Attrappe für tests/zaehlung-katago.js (keine Suite): versteht die Befehle, die auswertung/zaehlung-katago/lauf.js
   schickt, spielt Steine mit Schlagen und antwortet in KataGos Formaten (showboard, kata-search_analyze mit rootInfo und
   ownership aus Sicht der gesuchten Farbe). Aufrufargumente wie KataGo (gtp -model … -config … -override-config …).
   Steuerung über Umgebungsvariablen:
     ATTRAPPE_TOT, ATTRAPPE_SEKI  Punktlisten für final_status_list dead / seki (nur besetzte Punkte)
     ATTRAPPE_MODUS               pass (Standard) | fuellen | endlos
     ATTRAPPE_FUELLEN             Punkte, die genmove der Reihe nach besetzt, solange legal
     ATTRAPPE_SEED_FUELLEN=1      füllen nur, wenn der Seed (letzte Zahl in -override-config) gerade ist
     ATTRAPPE_VISITS              gemeldete Visits (Standard 1000)
     ATTRAPPE_UNRUHIG=<datei>     Besitzwerte wechseln mit jedem Prozessstart um 0,01 (Zähler in <datei>) */
'use strict';
const SP = 'ABCDEFGHJKLMNOPQRST';
const zu = i => SP[i % 19] + (19 - Math.floor(i / 19));
const von = s => (19 - Number(s.slice(1))) * 19 + SP.indexOf(s[0].toUpperCase());
const NB = i => { const x = i % 19, y = Math.floor(i / 19), n = []; if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19); return n; };
let b = new Uint8Array(361), zuege = 0, versatz = 0;
const ov = process.argv[process.argv.indexOf('-override-config') + 1] || '';
const seedZahl = Number((/(\d+)\D*$/.exec(ov) || [0, 0])[1]);
if (process.env.ATTRAPPE_UNRUHIG) {
  const f = process.env.ATTRAPPE_UNRUHIG, fs = require('fs');
  const n = fs.existsSync(f) ? Number(fs.readFileSync(f, 'utf8')) || 0 : 0;
  fs.writeFileSync(f, String(n + 1)); versatz = n % 2 === 1 ? 0.01 : 0;
}
const kette = i => { const c = b[i], s = [i], seen = new Set(s); let f = 0; for (let k = 0; k < s.length; k++) for (const n of NB(s[k])) { if (!b[n]) f++; else if (b[n] === c && !seen.has(n)) { seen.add(n); s.push(n); } } return {s, f}; };
function setze(i, f) { b[i] = f; for (const n of NB(i)) if (b[n] === 3 - f) { const k = kette(n); if (!k.f) for (const x of k.s) b[x] = 0; } }
function legal(i, f) { if (b[i]) return false; const alt = Uint8Array.from(b); setze(i, f); const ok = kette(i).f > 0; b = alt; return ok; }
const liste = v => (process.env[v] || '').split(/\s+/).filter(Boolean).filter(s => b[von(s)]).join(' ');
const out = s => process.stdout.write(s + '\n\n');
function showboard() {
  const z = [`MoveNum: ${zuege} HASH: 0`, '   ' + SP.split('').join(' ')];
  for (let y = 0; y < 19; y++) z.push(String(19 - y).padStart(2) + ' ' + Array.from({length: 19}, (_, x) => '.XO'[b[y * 19 + x]] + ' ').join(''));
  z.push('Next player: Black');
  return z.join('\n');
}
require('readline').createInterface({input: process.stdin}).on('line', l => {
  const t = l.trim().split(/\s+/);
  switch (t[0]) {
    case 'boardsize': case 'komi': return out('=');
    case 'clear_board': b = new Uint8Array(361); zuege = 0; return out('=');
    case 'play': { if (!/^pass$/i.test(t[2])) { const i = von(t[2]); if (b[i]) return out('? illegal move'); setze(i, /^b/i.test(t[1]) ? 1 : 2); } zuege++; return out('='); }
    case 'showboard': return out('= ' + showboard());
    case 'final_status_list': return out('= ' + (t[1] === 'dead' ? liste('ATTRAPPE_TOT') : t[1] === 'seki' ? liste('ATTRAPPE_SEKI') : ''));
    case 'kata-search_analyze': {
      const s = /^b/i.test(t[1]) ? 1 : -1;
      const own = Array.from(b, f => (s * (f === 1 ? 1 : f === 2 ? -1 : 0) + versatz).toFixed(6)).join(' ');
      return out(`=\ninfo move PASS visits 1 utility 0 order 0 pv PASS rootInfo visits ${process.env.ATTRAPPE_VISITS || 1000} utility 0 winrate 0.5 ownership ${own}\nplay pass`);
    }
    case 'genmove': {
      const f = /^b/i.test(t[1]) ? 1 : 2, m = process.env.ATTRAPPE_MODUS || 'pass';
      const fuellen = m === 'fuellen' || (process.env.ATTRAPPE_SEED_FUELLEN === '1' && seedZahl % 2 === 0);
      if (fuellen) for (const p of (process.env.ATTRAPPE_FUELLEN || '').split(/\s+/).filter(Boolean)) { const i = von(p); if (legal(i, f)) { setze(i, f); zuege++; return out('= ' + p); } }
      if (m === 'endlos') for (let i = 0; i < 361; i++) if (legal(i, f)) { setze(i, f); zuege++; return out('= ' + zu(i)); }
      zuege++; return out('= pass');
    }
    case 'quit': out('='); return process.exit(0);
    default: return out('? unknown command');
  }
});
