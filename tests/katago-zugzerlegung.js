// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
const {spawnSync} = require('child_process');
const {test, pruefe, laufeTests} = require('./rahmen');

test('Zerlegung mit historischer Einzelstellung und künstlichen Archiven', () => {
  const p = spawnSync('python3', ['-B', 'auswertung/katago-zugzerlegung/test_d.py'], {
    cwd: require('path').join(__dirname, '..'), encoding: 'utf8'
  });
  pruefe(p.status === 0, String(p.error || p.stderr || p.stdout));
});
laufeTests('KataGo-Zugzerlegung').then(ok => process.exit(ok ? 0 : 1));
