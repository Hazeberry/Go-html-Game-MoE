// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* `gh api` mit Rückfall für Antworten mit Terminal-Steuerzeichen (auswertung/zaehlung-katago/gh.js), gegen einen
   nachgebildeten Aufruf: neuere gh-Versionen verweigern Joblogs ohne --allow-escape-sequences (so geschehen im ersten
   Sicherungslauf: alle Joblogs fehlten), ältere kennen das Flag nicht.
     1. Ohne Verweigerung: ein Aufruf, ohne Flag.
     2. Verweigerung: genau ein zweiter Aufruf mit dem Flag vor den übrigen Argumenten.
     3. Anderer Fehler (404, Netz): wird weitergereicht, kein zweiter Aufruf.
     4. Auch der zweite Aufruf scheitert: Fehler wird weitergereicht.

   Aufruf:  node tests/zaehlung-katago-gh.js */
'use strict';
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const {ghApi} = require('../auswertung/zaehlung-katago/gh.js');

const fehler = text => Object.assign(new Error('Command failed: gh api x'), {stderr: Buffer.from(text)});
const nachbau = antworten => { const a = []; const f = (cmd, args) => { a.push(args); const r = antworten[a.length - 1]; if (r instanceof Error) throw r; return r; }; f.aufrufe = a; return f; };

test('Ohne Verweigerung: ein Aufruf ohne Flag', () => {
  const f = nachbau(['log']);
  pruefeGleich(ghApi(['repos/x/actions/jobs/1/logs'], 'utf8', f), 'log', 'Antwort');
  pruefeGleich(JSON.stringify(f.aufrufe), JSON.stringify([['api', 'repos/x/actions/jobs/1/logs']]), 'ein Aufruf');
});
test('Verweigerung wegen Steuerzeichen: zweiter Aufruf mit --allow-escape-sequences', () => {
  const f = nachbau([fehler('the response contains terminal escape sequences; pass --allow-escape-sequences to output it anyway'), 'log mit Farbcodes']);
  pruefeGleich(ghApi(['repos/x/actions/jobs/1/logs'], 'utf8', f), 'log mit Farbcodes', 'Antwort des zweiten Aufrufs');
  pruefeGleich(JSON.stringify(f.aufrufe), JSON.stringify([['api', 'repos/x/actions/jobs/1/logs'], ['api', '--allow-escape-sequences', 'repos/x/actions/jobs/1/logs']]), 'Flag vor den übrigen Argumenten');
});
test('Anderer Fehler: weitergereicht, kein zweiter Aufruf', () => {
  const f = nachbau([fehler('gh: HTTP 404'), 'nie']);
  let e = null; try { ghApi(['p'], 'utf8', f); } catch (x) { e = x; }
  pruefe(e && /404/.test(String(e.stderr)) && f.aufrufe.length === 1, 'HTTP 404 ohne Wiederholung');
});
test('Auch der zweite Aufruf scheitert: Fehler wird weitergereicht', () => {
  const f = nachbau([fehler('terminal escape sequences'), fehler('gh: HTTP 500')]);
  let e = null; try { ghApi(['p'], 'utf8', f); } catch (x) { e = x; }
  pruefe(e && /500/.test(String(e.stderr)) && f.aufrufe.length === 2, 'Fehler des zweiten Aufrufs');
});

laufeTests('Zählung: KataGo, gh api mit Steuerzeichen').then(ok => process.exit(ok ? 0 : 1));
