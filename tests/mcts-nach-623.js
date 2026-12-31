// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Gesicherte Untersuchung nach PR #623: Nenner der Skala, zwölf Nachrücker,
   30 Passentscheidungen der 422-Züge-Partie. Keine neue Suche. */
'use strict';
const fs = require('fs');
const crypto = require('crypto');
const {test, pruefe, pruefeGleich, laufeTests, MESSSTAND, engineOderSkip} = require('./rahmen');
const P = require('../auswertung/mcts-nach-623/pruefung');

test('Engine des Messstands und gesicherte Passfälle der 422-Züge-Partie', () => {
  const e = engineOderSkip(MESSSTAND.mctsDiagnose);
  if (e.skip) return e;
  pruefeGleich(crypto.createHash('sha256').update(fs.readFileSync(e.datei)).digest('hex'),
    '8ea3486d00ca2fc7bb3f21603de534e5a12efb8429b50399ed1974d89f62eeee', 'Engine des Messstands');
  const pass = P.pass422();
  pruefeGleich(pass.faelle.length, 30, '30 Entscheidungen nach einem schwarzen Pass');
  pruefe(pass.faelle.every(f => f.kontrolle.brettGleich && f.kontrolle.lastGleich && f.kontrolle.capsGleich), 'Rekonstruktion');
  pruefe(pass.faelle.every(f => f.entscheidung.handyGleich), 'lokaler Zug trifft den Handy-Zug');
  pruefeGleich(pass.faelle.find(f => f.zug === 404).handyZug, 'H17', 'Zug 404');
  pruefeGleich(pass.faelle.find(f => f.zug === 406).handyZug, 'H16', 'Zug 406');
  pruefeGleich(pass.faelle.find(f => f.zug === 408).handyZug, 'H15', 'Zug 408');
  pruefeGleich(pass.faelle.find(f => f.zug === 420).entscheidung.zug, 'C17', 'Zug 420');
  pruefeGleich(pass.faelle.find(f => f.zug === 422).entscheidung.zug, 'pass', 'Zug 422');
  pruefe(pass.faelle.find(f => f.zug === 422).entscheidung.wantsToPass, 'Passprüfung bei 422');
  pruefe(!pass.faelle.find(f => f.zug === 422).entscheidung.mctsGestartet, 'Suche bei 422 nicht gestartet');
  pruefe(pass.faelle.filter(f => f.zug !== 422).every(f => !f.entscheidung.wantsToPass), 'übrige 29 ohne Passprüfung');
  pruefe(pass.steine.every(s => s.nachher.status === 'geschätzt tot'), 'H17, H16 und H15 danach geschätzt tot');
});

test('Skalenwechsel hängen von puctC ab, und 9/20 zählt ungesättigte Referenzsuchen', () => {
  const erwartet = {
    'skala-200-puct-1.4': [0, 0],
    'skala-200-puct-0.7': [4, 1],
    'skala-200-puct-2.8': [3, 1],
    'skala-800-puct-0.7': [0, 0],
    'skala-800-puct-1.4': [6, 2],
    'skala-800-puct-2.8': [9, 3],
    'skala-1600-puct-0.7': [5, 2],
    'skala-1600-puct-1.4': [10, 3],
    'skala-1600-puct-2.8': [0, 0]
  };
  for (const z of P.budgetwechsel()) {
    const soll = erwartet[z.arm];
    pruefe(!!soll, 'Arm ' + z.arm);
    pruefeGleich(z.n, 30, z.arm + ' Suchpaare');
    pruefeGleich(z.suchwechsel, soll[0], z.arm + ' Zugwechsel');
    pruefeGleich(z.mehrheitAnders, soll[1], z.arm + ' Mehrheitswechsel');
    pruefeGleich(z.mehrheitVergleichbar, 10, z.arm + ' vergleichbare Mehrheiten');
  }
  const sk = P.skala();
  pruefeGleich(sk.referenz2500, 30, 'Referenzsuchen bei 2500');
  pruefeGleich(sk.gesaettigteReferenz2500.length, 10, 'gesättigte Referenzsuchen bei 2500');
  const z = sk.zeilen.find(r => r.arm === 'skala-1600-puct-1.4' && r.budget === 2500);
  pruefeGleich(z.refUngesaettigt, 20, 'ungesättigte Referenz');
  pruefeGleich(z.wechselRefUngesaettigt, 9, 'Wechsel innerhalb ungesättigter Referenz');
  pruefeGleich(z.varUngesaettigt, 30, 'Variante selbst ungesättigt');
  pruefeGleich(z.wechselVarUngesaettigt, 9, 'Wechsel der Variante');
  const spaet = sk.zeilen.find(r => r.arm === 'skala-1600-puct-1.4' && r.budget === 10000);
  pruefeGleich(spaet.refUngesaettigt, 18, 'ungesättigte Referenz bei 10000');
  pruefeGleich(spaet.wechselRefUngesaettigt, 3, 'Wechsel bei ungesättigter Referenz 10000');
  pruefeGleich(spaet.wechselRefGesaettigt, 4, 'Wechsel bei gesättigter Referenz 10000');
  pruefeGleich(spaet.varUngesaettigt, 30, 'Variante bei 10000 ungesättigt');
  pruefeGleich(spaet.wechselVarUngesaettigt, 7, 'Wechsel der Variante bei 10000');
});

test('Nachrücken gewann zwölf Suchen, jeweils mit einem neu aufgenommenen Zug', () => {
  const nz = P.netz();
  pruefeGleich(nz.spaet, 42, 'Paare ab Halbzug 80');
  pruefeGleich(nz.zwoelf.length, 12, 'zwölf gewonnene Nachrücker');
  pruefe(nz.zwoelf.every(r => r.nachgerueckt.includes(r.gewonnen)), 'gewonnener Zug war nachgerückt');
  pruefeGleich(nz.zwoelf.filter(r => r.gewonnen === 'M17').length, 6, 'sechs Mal M17');
  pruefeGleich(nz.zwoelf.filter(r => r.gewonnen === 'E14').length, 6, 'sechs Mal E14');
  const z241 = nz.nachBudget.find(r => r.stellung === 's29900000-z241' && r.budget === 2500);
  pruefeGleich(z241.nachrueckenAnders, 3, 'z241 Nachrücken bei 2500');
  const z81 = nz.nachBudget.find(r => r.stellung === 's29900000-z81' && r.budget === 2500);
  pruefeGleich(z81.nachrueckenAnders, 0, 'z81 unverändert');
});

test('Mehrheit verlangt zwei gleiche Seeds', () => {
  pruefeGleich(P.mehrheit(['M17', 'M17', 'H11']), 'M17', 'zwei gleiche Seeds');
  pruefeGleich(P.mehrheit(['M17', 'H11', 'N19']), null, 'drei verschiedene Züge');
});

laufeTests('MCTS nach #623');
