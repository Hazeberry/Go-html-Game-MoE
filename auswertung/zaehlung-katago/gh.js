// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* `gh api` mit Rückfall für Antworten mit Terminal-Steuerzeichen (Joblogs enthalten Farbcodes).
   Neuere gh-Versionen (auf den Actions-Runnern) verweigern solche Antworten ohne --allow-escape-sequences, ältere (lokal)
   kennen das Flag nicht. Deshalb: erst ohne Flag; nur wenn gh genau diese Verweigerung meldet, noch einmal mit Flag. */
'use strict';
const {execFileSync} = require('child_process');

const VERWEIGERT = /terminal escape sequences/i;
/* args: Argumente nach „gh api“; enc: 'utf8' für Text, sonst Buffer; ausfuehren: für Tests austauschbar */
function ghApi(args, enc, ausfuehren = execFileSync) {
  const lauf = zusatz => ausfuehren('gh', ['api', ...zusatz, ...args], {maxBuffer: 512 * 1024 * 1024, encoding: enc || null, stdio: ['ignore', 'pipe', 'pipe']});
  try { return lauf([]); } catch (e) {
    const fehler = String((e && e.stderr) || '') + String((e && e.message) || '');
    if (!VERWEIGERT.test(fehler)) throw e;
    return lauf(['--allow-escape-sequences']);
  }
}
module.exports = {ghApi, VERWEIGERT};
