// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Eigene Freiheiten (docs/eigene-freiheiten-vorabfestlegung.md §4): die Bewerter an den Rollouts einer Entscheidung. Reine Rechnung.

   x ist der heutige Wert einer Endstellung, L der eigene Freiheitsteil darin, beides aus Sicht der ziehenden Seite. c ist das Mittel von L über alle gelosten
   Kandidaten und alle ihre Rollouts, je Entscheidung eine einzige Zahl. Verändert wird immer der Wert VOR dem tanh. */
'use strict';
const F = require('../zugpaare/fragen.js');

/* „Einmal gezählt“ fehlt hier: Dafür braucht man die Endstellungen, gespeichert sind nur die Teile. */
const BEWERTER = {
  heute: x => x,
  /* erst x − L, dann + c: So bleiben zwei Endstellungen mit gleichem x − L auch gerundet genau gleich */
  ersetzt: (x, L, c) => (x - L) + c,
  verschoben: (x, L, c) => x - c,
  weggelassen: (x, L) => x - L
};
const mittelwert = l => l.reduce((a, b) => a + b, 0) / l.length;

/* kandidaten: alle gelosten, je {x: [Wert je Rollout], L: [eigener Freiheitsteil je Rollout]}. Rückgabe je Bewerter Q je Kandidat (q) und das Mittel aller Werte
   vor dem tanh (vorher), dazu c. */
function bewerte(kandidaten) {
  const c = mittelwert(kandidaten.flatMap(k => k.L)), aus = {c, q: {}, vorher: {}};
  for (const [name, f] of Object.entries(BEWERTER)) {
    const werte = kandidaten.map(k => k.x.map((x, i) => f(x, k.L[i], c)));
    aus.q[name] = werte.map(w => F.tanhMittel(w, 0, w.length));
    aus.vorher[name] = mittelwert(werte.flat());
  }
  return aus;
}

module.exports = {BEWERTER, mittelwert, bewerte};
