// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* T-1, ohne Engine: Ein Kindprozess gibt 1 MB aus und beendet sich. Alte Bauart (console.log, dann process.exit) gegen die neue
   (process.exit erst im Rückruf von write), je 20-mal über spawn und über eine Shell-Pipe. Aufruf: node t1-1mb.js */
'use strict';
const {spawnSync} = require('child_process'), N = 1 << 20;
if (process.argv[2] === 'alt') { console.log('x'.repeat(N - 1)); process.exit(0); }
if (process.argv[2] === 'neu') { process.stdout.write('x'.repeat(N - 1) + '\n', () => process.exit(0)); return; }
const byte = (art, pipe) => pipe ? +spawnSync('sh', ['-c', `"${process.execPath}" "${__filename}" ${art} | wc -c`], {encoding: 'utf8'}).stdout : spawnSync(process.execPath, [__filename, art], {maxBuffer: 1 << 24}).stdout.length;
console.log(`${process.version}, ${process.platform} ${process.arch}, ausgegeben werden ${N} Byte`);
for (const art of ['alt', 'neu']) for (const pipe of [false, true]) {
  const w = Array.from({length: 20}, () => byte(art, pipe));
  console.log(`${art}, ${pipe ? 'Shell-Pipe' : 'spawn'}: ${w.filter(x => x === N).length} von 20 vollständig, ${Math.min(...w)} bis ${Math.max(...w)} Byte`);
}
