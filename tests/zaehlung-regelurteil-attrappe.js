#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Fuego-Attrappe für tests/zaehlung-regelurteil.js: spielt Steine mit Schlagen, beantwortet Fuegos Einstellbefehle leer
   und genmove nach einer festen Regel. Keine Suite, kein Teil von ALLE.

   Verhalten über Umgebungsvariablen:
     ATTRAPPE_MODUS=pass      genmove passt immer (Stellung bleibt, Zj = Z0)
     ATTRAPPE_MODUS=fuellen   genmove setzt den ersten leeren Punkt aus ATTRAPPE_FUELLEN (Liste), dann Pass
     ATTRAPPE_MODUS=endlos    genmove setzt immer den ersten freien legalen Punkt von oben (erreicht die Zuggrenze)
     ATTRAPPE_SEED_FUELLEN=1  wie fuellen, aber nur bei geradem Seed (Fortsetzungen uneinig)
     ATTRAPPE_TOT             tote Steine (Liste), gilt am Anfang und am Ende
     ATTRAPPE_UNRUHIG=<datei> die zweite Antwort auf final_status_list wechselt mit jedem Prozessstart (Zähler in <datei>),
                              zwei aufeinanderfolgende Läufe sind also immer ungleich */
'use strict';
const SP = 'ABCDEFGHJKLMNOPQRST';
const zu = i => SP[i % 19] + (19 - Math.floor(i / 19));
const von = s => (19 - Number(s.slice(1))) * 19 + SP.indexOf(s[0].toUpperCase());
const NB = i => { const x = i % 19, y = Math.floor(i / 19), n = []; if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19); return n; };
let b = new Uint8Array(361), seed = 0, fsl = 0, ungerade = false;
if (process.env.ATTRAPPE_UNRUHIG) {
  const f = process.env.ATTRAPPE_UNRUHIG, fs = require('fs');
  const n = fs.existsSync(f) ? Number(fs.readFileSync(f, 'utf8')) || 0 : 0;
  fs.writeFileSync(f, String(n + 1)); ungerade = n % 2 === 1;
}
const kette = i => { const c = b[i], s = [i], seen = new Set(s); let f = 0; for (let k = 0; k < s.length; k++) for (const n of NB(s[k])) { if (!b[n]) f++; else if (b[n] === c && !seen.has(n)) { seen.add(n); s.push(n); } } return {s, f}; };
function setze(i, f) { b[i] = f; for (const n of NB(i)) if (b[n] === 3 - f) { const k = kette(n); if (!k.f) for (const x of k.s) b[x] = 0; } }
function legal(i, f) { if (b[i]) return false; const alt = Uint8Array.from(b); setze(i, f); const ok = kette(i).f > 0; b = alt; return ok; }
const liste = f => [...b.keys()].filter(i => b[i] === f).map(zu).join(' ');
const out = s => process.stdout.write(s + '\n\n');
require('readline').createInterface({input: process.stdin}).on('line', l => {
  const t = l.trim().split(/\s+/);
  switch (t[0]) {
    case 'boardsize': case 'komi': case 'go_rules': case 'deterministic_mode': case 'uct_param_player': return out('=');
    case 'set_random_seed': seed = +t[1]; return out('=');
    case 'clear_board': b = new Uint8Array(361); return out('=');
    case 'play': { if (!/^pass$/i.test(t[2])) { const i = von(t[2]); if (b[i]) return out('? illegal move'); setze(i, /^b/i.test(t[1]) ? 1 : 2); } return out('='); }
    case 'list_stones': return out('= ' + liste(/^b/i.test(t[1]) ? 1 : 2));
    case 'final_status_list': {
      fsl++;
      const tot = (process.env.ATTRAPPE_TOT || '').split(/\s+/).filter(Boolean).filter(s => b[von(s)]);
      if (ungerade && fsl === 2) tot.push(zu([...b.keys()].find(i => b[i])));
      return out('= ' + tot.join(' '));
    }
    case 'genmove': {
      const f = /^b/i.test(t[1]) ? 1 : 2, m = process.env.ATTRAPPE_MODUS || 'pass';
      const fuellen = m === 'fuellen' || (process.env.ATTRAPPE_SEED_FUELLEN === '1' && seed % 2 === 0);
      if (fuellen) for (const s of (process.env.ATTRAPPE_FUELLEN || '').split(/\s+/).filter(Boolean)) { const i = von(s); if (legal(i, f)) { setze(i, f); return out('= ' + s); } }
      if (m === 'endlos') for (let i = 0; i < 361; i++) if (legal(i, f)) { setze(i, f); return out('= ' + zu(i)); }
      return out('= PASS');
    }
    case 'quit': out('='); return process.exit(0);
    default: return out('? unknown command');
  }
});
