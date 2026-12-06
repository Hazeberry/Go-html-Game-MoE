#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* GTP-Attrappe für tests/zaehlung-punkte.js: spielt Steine mit Schlagen und beantwortet final_status_list und
   final_score nach einer festen, durchschaubaren Regel. Keine Suite, kein Teil von ALLE.

   Klassen: tote Steine aus ATTRAPPE_TOT (Koordinaten), sonst lebend; leere Regionen nach Entfernen der toten Steine mit
   einer Randfarbe sind Gebiet dieser Farbe, gemischte sind Dame. ATTRAPPE_GEBIET_S nennt Punkte, die stattdessen
   Schwarz-Gebiet sind. final_score = Summe der Klassen (lebend eigene Farbe, tot Gegenfarbe, Gebiet, Dame 0) − 7,5,
   dazu ATTRAPPE_FINAL_PLUS. ATTRAPPE_UNRUHIG=1 hängt die Prozessnummer an showboard (zwei Läufe ungleich),
   ATTRAPPE_DOPPELT=1 nennt einen lebenden Stein zusätzlich als Dame, ATTRAPPE_VERSION ersetzt die Versionszeile. */
'use strict';
const SP = 'ABCDEFGHJKLMNOPQRST';
const zu = i => SP[i % 19] + (19 - Math.floor(i / 19));
const von = s => (19 - Number(s.slice(1))) * 19 + SP.indexOf(s[0].toUpperCase());
if (process.argv.includes('--version')) { console.log((process.env.ATTRAPPE_VERSION || 'GNU Go 3.8') + '\nAttrappe'); process.exit(0); }
const NB = i => { const x = i % 19, y = Math.floor(i / 19), n = []; if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19); return n; };
let b = new Uint8Array(361);
const kette = (bb, i) => { const c = bb[i], s = [i], seen = new Set(s); let frei = 0;
  for (let k = 0; k < s.length; k++) for (const n of NB(s[k])) { if (!bb[n]) frei++; else if (bb[n] === c && !seen.has(n)) { seen.add(n); s.push(n); } }
  return {s, frei}; };
const liste = set => [...set].sort((x, y) => x - y).map(zu).join(' ');
function klassen() {
  const tot = new Set((process.env.ATTRAPPE_TOT || '').split(/\s+/).filter(Boolean).map(von).filter(i => b[i]));
  const r = Uint8Array.from(b); for (const i of tot) r[i] = 0;
  const alive = new Set(), bt = new Set(), wt = new Set(), dame = new Set(), seen = new Uint8Array(361);
  for (let i = 0; i < 361; i++) if (r[i]) alive.add(i);
  for (let i = 0; i < 361; i++) {
    if (r[i] || seen[i]) continue;
    const q = [i]; seen[i] = 1; let rand = 0;
    for (let k = 0; k < q.length; k++) for (const n of NB(q[k])) { if (!r[n]) { if (!seen[n]) { seen[n] = 1; q.push(n); } } else rand |= r[n]; }
    for (const p of q) if (tot.has(p)) continue; else (rand === 1 ? bt : rand === 2 ? wt : dame).add(p);
  }
  for (const s of (process.env.ATTRAPPE_GEBIET_S || '').split(/\s+/).filter(Boolean)) { const p = von(s); dame.delete(p); wt.delete(p); bt.add(p); }
  if (process.env.ATTRAPPE_DOPPELT === '1') { const p = [...alive][0]; if (p !== undefined) dame.add(p); }
  let sum = 0;
  for (const p of alive) sum += b[p] === 1 ? 1 : -1;
  for (const p of tot) sum += b[p] === 1 ? -1 : 1;
  sum += bt.size - wt.size;
  return {alive, dead: tot, bt, wt, dame, seki: new Set(), stand: sum - 7.5 + Number(process.env.ATTRAPPE_FINAL_PLUS || 0)};
}
const out = s => process.stdout.write(s + '\n\n');
require('readline').createInterface({input: process.stdin}).on('line', l => {
  const t = l.trim().split(/\s+/);
  switch (t[0]) {
    case 'protocol_version': return out('= 2');
    case 'name': return out('= GNU Go');
    case 'version': return out('= 3.8');
    case 'boardsize': case 'komi': return out('=');
    case 'clear_board': b = new Uint8Array(361); return out('=');
    case 'play': {
      if (/^pass$/i.test(t[2])) return out('=');
      const f = /^b/i.test(t[1]) ? 1 : 2, i = von(t[2]);
      if (b[i]) return out('? illegal move');
      b[i] = f;
      for (const n of NB(i)) if (b[n] === 3 - f) { const k = kette(b, n); if (!k.frei) for (const s of k.s) b[s] = 0; }
      return out('=');
    }
    case 'list_stones': { const f = /^b/i.test(t[1]) ? 1 : 2; return out('= ' + liste(new Set([...b.keys()].filter(i => b[i] === f)))); }
    case 'final_score': { const s = klassen().stand; return out('= ' + (s > 0 ? 'B+' + s : s < 0 ? 'W+' + (-s) : '0')); }
    case 'final_status_list': { const k = klassen(), m = {alive: k.alive, dead: k.dead, seki: k.seki, white_territory: k.wt, black_territory: k.bt, dame: k.dame}[t[1]]; return out('= ' + liste(m)); }
    case 'showboard': return out('= Brett' + (process.env.ATTRAPPE_UNRUHIG === '1' ? ' ' + process.pid : ''));
    case 'quit': out('='); return process.exit(0);
    default: return out('? unknown command');
  }
});
