// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugrecht-Sensitivität (docs/zugrecht-sensitivitaet-vorabfestlegung.md), nur an künstlichen Stellungen, gegen die GTP-Attrappe
   tests/todeserkennung-attrappe.js, ohne Fuego, ohne KataGo, ohne Rohdaten, ohne Rechenlauf:
     1. Aufbau je Variante: Setzreihenfolge und Zugrecht getrennt (Punktreihenfolge gegen erst Schwarz, dann Weiß; KI oder Gegner am Zug); der angehängte Pass,
        der letzte gesetzte Stein und die Zugfarbe werden protokolliert; ob ein Pass nötig ist, hängt vom letzten Stein ab.
     2. Job je Programm und Stellung: alle vier Varianten nacheinander, feste Seeds, Zugrecht je Variante geprüft.
     3. Kontrolle gegen das Archiv (Kettenurteil entscheidet, zusätzliche Tot-Listen-Unterschiede separat), Stellungen mit fehlender oder abweichender Kontrolle nicht im Nenner.
     4. Statuswechsel je Programm gepaart (Ketten, Stellungen, Richtung, Nenner), Einstufungswechsel je Kette mit denselben Programmen, Wechsel durch fehlende Daten getrennt.
     5. Ausfallschwelle je Programm und Variante: darunter zählen nur Stellungen mit Urteil auf beiden Seiten, darüber entfallen nur die Vergleiche, die diese Kombination brauchen.
     6. Ketten je Vergleich statt Rauschgrenze; keine Regel „unterhalb davon kein Einfluss“.

   Aufruf:  node tests/zugrecht-sensitivitaet.js */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI} = require('./rahmen');
const S = require('../auswertung/zugrecht-sensitivitaet/lauf.js');
const V = require('../auswertung/zaehlvorschau-todeserkennung/lauf.js');
const L = require('../auswertung/endspiel/passregel-lib.js');

const E = ladeKI({mitNetz: false});
const N = 361, COMMIT = 'd'.repeat(40);
const ATTRAPPE = path.join(__dirname, 'todeserkennung-attrappe.js');
const LAUF = path.join(__dirname, '..', 'auswertung', 'zugrecht-sensitivitaet', 'lauf.js');
const gtp = (x, y) => L.zuGtp(y * 19 + x);
const KETTE = [[1, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
const KETTE_GTP = KETTE.map(([x, y]) => gtp(x, y));
const idx = KETTE.map(([x, y]) => y * 19 + x).sort((a, b) => a - b);
const text = (steine, extra = {}) => { const a = Array(N).fill('.'); for (const [x, y] of steine) a[y * 19 + x] = 'X'; for (const [i, c] of Object.entries(extra)) a[+i] = c; return a.join(''); };
const BRETT_S = text(KETTE);                      /* nur Schwarz: nach dem Aufbau in Punktreihenfolge ist Weiß am Zug */
const BRETT_W = text(KETTE, {360: 'O'});          /* ein weißer Stein am Ende: nach dem Aufbau in Punktreihenfolge ist Schwarz am Zug */
const BRETT_W0 = text(KETTE, {0: 'O'});           /* ein weißer Stein am Anfang: Punktreihenfolge endet schwarz, erst Schwarz dann Weiß endet weiß */
const brett = t => Uint8Array.from(t, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));

function zeile(schluessel, ki, b) {
  const bb = brett(b), ref = V.stand(E, bb, {1: 0, 2: 0}, new Set(KETTE_GTP.map(L.vonGtp)));
  return {schluessel, gruppe: 'Test', datei: 't.jsonl.gz', nr: 1, index: 2, kiFarbe: ki, diagnose: {anfang: {brett: b, gefangen: {1: 0, 2: 0}, tote: KETTE_GTP, flaecheFinalScore: ref}}};
}
const SCH = ['alte PWA|t.jsonl.gz|1|2', 'alte PWA|t.jsonl.gz|2|2'];
const ROWS = [zeile(SCH[0], 1, BRETT_S), zeile(SCH[1], 1, BRETT_W)];   /* KI Schwarz (V): Stellung 0: Gegner am Zug nach der Untersuchung, Stellung 1: KI am Zug */
const mechAus = rows => ({out: rows.map(z => {
  const b = brett(z.diagnose.anfang.brett), app = new Set(), t = E.toteSteineAmEnde(b);
  for (let i = 0; i < N; i++) if (t[i]) app.add(i);
  const r = V.typen(b, E.NEIGHBORS, app, new Set(z.diagnose.anfang.tote.map(L.vonGtp)));
  return {schluessel: z.schluessel, V: true, A: r.A, B: r.B};
})});
const E1 = V.auswerten(E, ROWS, {}, mechAus(ROWS), {commit: 'a'.repeat(40), htmlSha256: 'h'.repeat(64), eingaben: [{name: 'x', soll: 'a', ist: 'a', ok: true}],
  erwartet: {stellungen: 2, V: 2, typA: {ketten: 2, stellungen: 2, inV: 2}, typB: {ketten: 0, stellungen: 0, inV: 0}, gruppenA: 2, gruppenB: 0, D: 0}, zusatz: []});
const EIN_OK = [{name: 'x', soll: 'a', ist: 'a', ok: true}];

/* Rohdaten je Programm und Stellung mit allen Varianten; abweichend: {variante: {tot, fehler, ...}} */
function variante(id, nr, p, x = {}) {
  return {id, seed: S.seedVon(p, nr, S.VARIANTEN.find(v => v.id === id)), reihenfolge: 'punkt', zug: 'KI', letzterStein: {farbe: 1, punkt: 'D4'}, pass: {angehaengt: false, farbe: null}, zugfarbe: {soll: 1, ist: 1, beleg: 'Aufbau'},
    fehler: null, brettAbweichung: false, zugrechtFehlt: false, zugrechtGrund: null, ungleich: false, tot: idx, seki: [], laeufe: [{durchlauf: 1, runner: 'r'}, {durchlauf: 2, runner: 'r'}], ...x};
}
function rohP(p, nr, abw = {}) {
  const b = ROWS[nr].diagnose.anfang.brett, v = {};
  for (const id of S.VARIANTEN.map(x => x.id)) v[id] = variante(id, nr, p, abw[id] || {});
  return {programm: p, nr, schluessel: SCH[nr], brett: b, kiFarbe: 1, varianten: v};
}
const arch = (p, nr, x = {}) => ({programm: p, nr, schluessel: SCH[nr], brett: ROWS[nr].diagnose.anfang.brett, fehler: null, ungleich: false, tot: idx, ...x});
function daten(abw = {}, archAbw = {}) {
  const roh = {fuego: {}, katago: {}, maschine: {}}, archiv = {fuego: {}, katago: {}};
  for (const p of ['fuego', 'katago']) for (const nr of [0, 1]) { roh[p][nr] = rohP(p, nr, (abw[p] || {})[nr] || {}); archiv[p][nr] = arch(p, nr, (archAbw[p] || {})[nr] || {}); }
  return {roh, archiv};
}
const lauf = (d, extra = {}) => S.auswerten(E1, ROWS, d.roh, d.archiv, {commit: COMMIT, eingaben: EIN_OK, erwartet: {einheiten: 2, ketten: 2}, schwelle: 2, ...extra});
const vg = (o, name, p) => o.vergleiche.find(v => v.name === name && v.programm === p);

/* ── 1. Aufbau ───────────────────────────────────────────────────── */
test('Aufbau: Setzreihenfolge und Zugrecht getrennt; der Pass hängt vom letzten gesetzten Stein ab und wird protokolliert', () => {
  const [zki, zg, ski] = ['Z-KI', 'Z-Gegner', 'S-KI'].map(id => S.VARIANTEN.find(v => v.id === id));
  const a = S.aufbauVariante(BRETT_W0, zki, 1), b = S.aufbauVariante(BRETT_W0, zg, 1), c = S.aufbauVariante(BRETT_W0, ski, 1);
  pruefe(a.reihenfolge === 'punkt' && a.letzterStein.farbe === 1 && a.pass && a.passFarbe === 2 && a.soll === 1, 'Z-KI: Punktreihenfolge endet schwarz, Weiß (Gegner) passt, KI Schwarz am Zug');
  pruefeGleich(a.befehle[a.befehle.length - 1], 'play white pass', 'der Pass ist der letzte Befehl');
  pruefe(!b.pass && b.soll === 2 && b.letzterStein.farbe === 1, 'Z-Gegner: nach dem schwarzen letzten Stein ist Weiß (Gegner) schon am Zug, kein Pass');
  pruefe(c.reihenfolge === 'sw' && c.letzterStein.farbe === 2 && !c.pass && c.soll === 1, 'S-KI: erst Schwarz, dann Weiß endet weiß, Schwarz (KI) ist am Zug, kein Pass: der Pass-Unterschied folgt aus dem letzten Stein');
  pruefe(a.befehle.slice(0, -1).join() !== c.befehle.join() && c.befehle.findIndex(x => x.startsWith('play white ')) > c.befehle.findIndex(x => x.startsWith('play black ')), 'andere Setzreihenfolge, erst alle schwarzen Steine');
  const d = S.aufbauVariante(BRETT_S, zg, 1), e = S.aufbauVariante(BRETT_S, zki, 1);
  pruefe(!d.pass && d.soll === 2, 'nur Schwarz, KI Schwarz: Z-Gegner (Weiß am Zug) braucht keinen Pass, nach Schwarz ist Weiß dran');
  pruefe(e.pass && e.passFarbe === 2 && e.soll === 1, 'Z-KI desselben Bretts: Weiß (Gegner) passt, damit die KI am Zug ist');
});

test('Wer nach dem Aufbau der Untersuchung am Zug war, folgt aus dem letzten Stein in Punktreihenfolge; Seeds der Varianten', () => {
  pruefeGleich(S.naechsterNachPunkt(BRETT_S), 2, 'letzter Stein schwarz: Weiß am Zug');
  pruefeGleich(S.naechsterNachPunkt(BRETT_W), 1, 'letzter Stein weiß: Schwarz am Zug');
  pruefeGleich(S.seedVon('fuego', 3, S.VARIANTEN[0]), 29400003, 'Fuego Z-KI: Seed der Untersuchung');
  pruefeGleich(S.seedVon('fuego', 3, S.VARIANTEN[3]), 29401003, 'Fuego Z-KI-2: + 1000');
  pruefeGleich(S.seedVon('katago', 3, S.VARIANTEN[0]), 'todeserkennung-katago-3', 'KataGo Z-KI: Seed der Untersuchung');
  pruefeGleich(S.seedVon('katago', 3, S.VARIANTEN[3]), 'todeserkennung-katago-3-s2', 'KataGo Z-KI-2');
  pruefeGleich(S.seedVon('katago', 3, S.VARIANTEN[1]), S.seedVon('katago', 3, S.VARIANTEN[0]), 'Z-Gegner und S-KI: gleicher Seed wie die Untersuchung');
});

/* ── 2. Job je Programm und Stellung ─────────────────────────────── */
function dateien(zeilen = ROWS) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'zugrecht-s-'));
  fs.mkdirSync(path.join(t, 'daten', 'teile'), {recursive: true});
  fs.writeFileSync(path.join(t, 'daten', 'teile', 'teil-1.jsonl'), zeilen.map(r => JSON.stringify(r)).join('\n') + '\n');
  fs.writeFileSync(path.join(t, 'untersuchung.json'), JSON.stringify(E1));
  return t;
}
const mitEnv = async (env, fn) => {
  const alt = {}; for (const k of Object.keys(env)) { alt[k] = process.env[k]; process.env[k] = env[k]; }
  try { return await fn(); } finally { for (const k of Object.keys(env)) { if (alt[k] === undefined) delete process.env[k]; else process.env[k] = alt[k]; } }
};
const stellung = (t, programm, nr, env) => mitEnv({ATTRAPPE_TOT: KETTE_GTP.join(' '), ...env}, () => S.stellung({programm, nr, untersuchung: path.join(t, 'untersuchung.json'), daten: path.join(t, 'daten'), pfad: ATTRAPPE, modell: 'netz', konfig: 'konfig'}));

test('Job: alle vier Varianten nacheinander, Zugrecht je Variante belegt, Pass und letzter Stein protokolliert, feste Seeds', async () => {
  const t = dateien(), f = await stellung(t, 'fuego', 0, {}), k = await stellung(t, 'katago', 1, {});
  pruefeGleich(Object.keys(f.varianten).join(), 'Z-KI,Z-Gegner,S-KI,Z-KI-2', 'vier Varianten');
  for (const v of Object.values(f.varianten)) pruefe(!v.fehler && !v.zugrechtFehlt && !v.ungleich && v.tot.join() === idx.join() && v.laeufe.length === 2 && v.zugfarbe.ist === v.zugfarbe.soll, `${v.id}: Urteil, zwei Läufe, Zugrecht belegt`);
  pruefeGleich(f.varianten['Z-KI'].pass.angehaengt, true, 'Stellung 0 (nur Schwarz, KI Schwarz): Z-KI braucht den Pass des Gegners');
  pruefeGleich(f.varianten['Z-Gegner'].pass.angehaengt, false, 'Z-Gegner braucht keinen');
  pruefeGleich(f.varianten['Z-Gegner'].zugfarbe.soll, 2, 'Soll bei Z-Gegner: Weiß');
  pruefeGleich(f.varianten['Z-KI'].seed, 29400000, 'Seed Z-KI Stellung 0'); pruefeGleich(f.varianten['Z-KI-2'].seed, 29401000, 'Seed Z-KI-2');
  pruefeGleich(k.varianten['Z-KI'].pass.angehaengt, false, 'Stellung 1 (weißer Stein am Ende, KI Schwarz): Schwarz ist nach dem Aufbau am Zug, Z-KI ohne Pass');
  pruefeGleich(k.varianten['Z-Gegner'].pass.angehaengt, true, 'Z-Gegner braucht hier den Pass der KI');
  pruefeGleich(k.varianten['Z-KI-2'].seed, 'todeserkennung-katago-1-s2', 'Seed KataGo Z-KI-2');
  pruefe(f.varianten['Z-KI'].letzterStein.farbe === 1 && k.varianten['Z-KI'].letzterStein.farbe === 2, 'letzter gesetzter Stein je Stellung');
});

test('Zugrecht je Variante: bei falscher Farbe fehlt das Urteil dieser Variante, bei Fuego genügt der Nachweis über den Aufbau', async () => {
  const t = dateien();
  const falsch = await stellung(t, 'katago', 0, {ATTRAPPE_NEXT: 'falsch'});
  pruefe(Object.values(falsch.varianten).every(v => v.zugrechtFehlt && v.tot === null && !v.ungleich && !v.fehler), 'KataGo: „Next player“ weicht ab, alle Varianten ohne Urteil');
  const fuego = await stellung(t, 'fuego', 0, {ATTRAPPE_NEXT: 'aus'});
  pruefe(Object.values(fuego.varianten).every(v => !v.zugrechtFehlt && v.zugfarbe.beleg === 'Aufbau' && v.tot), 'Fuego ohne Abfrage: Nachweis über den Aufbau');
});

/* ── 3. Kontrolle und Vergleiche ─────────────────────────────────── */
test('Ohne Abweichung: Kontrolle bestanden, kein Statuswechsel, alle Teile gültig', () => {
  const o = lauf(daten());
  pruefeGleich(o.gueltig, true, 'gültig');
  pruefe(['fuego', 'katago'].every(p => o.kontrolle[p].every(x => x.zustand === 'bestanden')), 'Kontrolle in allen Stellungen bestanden');
  pruefeGleich(o.kontrolle.fuego[0].variante, 'Z-Gegner', 'Stellung 0: Z-Gegner hat die Befehlsfolge der Untersuchung (Weiß war am Zug)');
  pruefeGleich(o.kontrolle.fuego[1].variante, 'Z-KI', 'Stellung 1: Z-KI (Schwarz war am Zug)');
  pruefe(o.vergleiche.length === 14 && o.vergleiche.every(v => v.zustand === 'gültig' && v.wechsel.ketten === 0 && v.nenner.ketten === 2 && v.nenner.stellungen === 2), 'sieben Vergleiche je Programm, Nenner 2 von 2, keine Wechsel');
  pruefe(o.vergleiche.every(v => v.unterschied && v.name), 'je Vergleich steht, was sich unterscheidet');
});

test('Statuswechsel je Programm gepaart: Ketten, Stellungen, Richtung, Nenner; die Wechsel stehen je Vergleich, nicht zusammengeworfen', () => {
  const o = lauf(daten({fuego: {0: {'S-KI': {tot: []}}}}));   /* Fuego hält die Kette in S-KI für lebend, sonst tot */
  const r = vg(o, 'Reihenfolge-Aufbau', 'fuego');
  pruefe(r.wechsel.ketten === 1 && r.wechsel.stellungen === 1 && r.wechsel.totLebend === 1 && r.wechsel.lebendTot === 0 && r.nenner.ketten === 2, 'Z-KI gegen S-KI: eine Kette, eine Stellung, tot → lebend, Nenner 2');
  pruefeGleich(r.wechsel.liste[0].von + '>' + r.wechsel.liste[0].nach, 'tot>lebend', 'Richtung');
  pruefe(vg(o, 'Zugrecht-Aufbau', 'fuego').wechsel.ketten === 0 && vg(o, 'Seedwechsel', 'fuego').wechsel.ketten === 0, 'die anderen Faktorvergleiche zeigen keinen Wechsel');
  pruefeGleich(vg(o, 'Reihenfolge-Aufbau', 'katago').wechsel.ketten, 0, 'KataGo wird unabhängig beurteilt');
  pruefeGleich(vg(o, 'Archiv gegen S-KI', 'fuego').wechsel.ketten, 1, 'auch gegen das Archiv');
  const k = o.kettenJeVergleich.fuego;
  pruefe(k.jeKombination['Reihenfolge-Aufbau'] === 1 && k.jeKombination.keiner === 1, 'Ketten je Vergleich: eine wechselt nur beim Reihenfolge-Aufbau, eine in keinem');
  pruefe(r.steinunterschiede.some(s => s.nr === 0 && s.anzahl === idx.length), 'Steinunterschied der Tot-Liste je Stellung');
});

test('Zwei Ketten in derselben Stellung zählen als zwei Ketten und eine Stellung; Seed- und Aufbauwechsel stehen getrennt und gemeinsam', () => {
  const o = lauf(daten({katago: {1: {'Z-KI-2': {tot: []}, 'S-KI': {tot: []}}}}));
  pruefe(vg(o, 'Seedwechsel', 'katago').wechsel.ketten === 1 && vg(o, 'Reihenfolge-Aufbau', 'katago').wechsel.ketten === 1, 'jeweils eine Kette');
  pruefe(o.kettenJeVergleich.katago.jeKombination['Reihenfolge-Aufbau + Seedwechsel'] === 1, 'dieselbe Kette wechselt bei Aufbau- und Seedwechsel, das steht als Kombination');
});

test('Kontrolle: das Kettenurteil entscheidet; Tot-Listen-Unterschiede außerhalb der Ketten werden separat gezählt; abweichende Stellungen bleiben nicht im Nenner', () => {
  const aussen = lauf(daten({}, {fuego: {1: {tot: [...idx, 200]}}}));   /* Archiv nennt zusätzlich einen Stein außerhalb der Kette */
  pruefeGleich(aussen.kontrolle.fuego[1].zustand, 'bestanden', 'Kettenurteil gleich: Kontrolle bestanden');
  pruefe(aussen.kontrolle.fuego[1].steineVerschieden === 1 && aussen.kontrolle.fuego[1].davonAusserhalbDerKetten === 1, 'der zusätzliche Stein wird separat gezählt');
  const abw = lauf(daten({}, {fuego: {0: {tot: []}}}));              /* Archiv hält die Kette in Stellung 0 für lebend: Kettenurteil weicht ab */
  pruefeGleich(abw.kontrolle.fuego[0].zustand, 'abweichend', 'abweichend');
  pruefe(abw.kontrolle.fuego[0].abweichendeKetten.length === 1 && abw.kontrolle.fuego[0].steineVerschieden === idx.length, 'mit Ketten und Steinzahl');
  const r = vg(abw, 'Zugrecht-Aufbau', 'fuego');
  pruefe(r.nenner.stellungen === 1 && r.nenner.ketten === 1 && r.ausgeschlossen.length === 1 && /Kontrolle abweichend/.test(r.ausgeschlossen[0].grund), 'Stellung 0 bleibt für Fuego nicht im Nenner, mit Grund');
  pruefeGleich(vg(abw, 'Zugrecht-Aufbau', 'katago').nenner.stellungen, 2, 'KataGo unabhängig: beide Stellungen im Nenner');
  pruefeGleich(abw.gueltig, true, 'die Kontrolle ist ein Befund, keine Ungültigkeit');
  const fehlt = lauf(daten({}, {katago: {1: {tot: null, fehler: 'x'}}}));
  pruefe(fehlt.kontrolle.katago[1].zustand === 'fehlt' && vg(fehlt, 'Zugrecht-Aufbau', 'katago').ausgeschlossen.length === 1, 'fehlende Referenz: Kontrolle „fehlt“, Stellung nicht im Nenner');
  const b = S.bericht(abw);
  pruefe(b.indexOf('Kontrolle zuerst') > 0 && b.indexOf('Kontrolle zuerst') < b.indexOf('Statuswechsel je Programm'), 'der Bericht nennt die Kontrolle vor den Vergleichen');
});

/* ── 4. Ausfallschwelle ─────────────────────────────────────────── */
test('Ausfallschwelle: darunter zählen nur Stellungen mit Urteil auf beiden Seiten, ab der Schwelle entfallen nur die Vergleiche mit dieser Kombination', () => {
  const eins = lauf(daten({fuego: {0: {'S-KI': {tot: null, fehler: 'Attrappe'}}}}));
  const r = vg(eins, 'Reihenfolge-Aufbau', 'fuego');
  pruefe(r.zustand === 'gültig' && r.nenner.stellungen === 1 && r.ausgeschlossen.length === 1 && /kein belegtes Urteil/.test(r.ausgeschlossen[0].grund), 'eine Stellung ohne Urteil: gültig, Nenner 1, die Stellung steht als ausgeschlossen');
  pruefeGleich(eins.teile['Urteile Fuego'].gueltig, true, 'unterhalb der Schwelle bleibt der Teil gültig');
  const zwei = lauf(daten({fuego: {0: {'S-KI': {tot: null, fehler: 'x'}}, 1: {'S-KI': {tot: null, ungleich: true}}}}));
  pruefe(zwei.urteile.fuego['S-KI'].entfaellt === true, 'ab der Schwelle entfällt Fuego S-KI');
  pruefe(vg(zwei, 'Reihenfolge-Aufbau', 'fuego').zustand === 'KEIN URTEIL' && vg(zwei, 'Archiv gegen S-KI', 'fuego').zustand === 'KEIN URTEIL', 'die Vergleiche mit S-KI erhalten für Fuego KEIN URTEIL');
  pruefe(vg(zwei, 'Zugrecht-Aufbau', 'fuego').zustand === 'gültig' && vg(zwei, 'Seedwechsel', 'fuego').zustand === 'gültig' && vg(zwei, 'Reihenfolge-Aufbau', 'katago').zustand === 'gültig', 'die übrigen Vergleiche bleiben gültig');
  pruefe(!zwei.teile['Urteile Fuego'].gueltig && zwei.teile['Urteile KataGo'].gueltig && zwei.gueltig === false, 'Teil „Urteile Fuego“ ungültig, der Lauf rot, KataGo unberührt');
  pruefe(zwei.kettenJeVergleich.fuego.zustand === 'KEIN URTEIL', 'Ketten je Vergleich brauchen alle drei Faktorvergleiche');
  const zg = lauf(daten({fuego: {0: {'Z-Gegner': {tot: null, zugrechtFehlt: true, zugrechtGrund: 'Lauf 1: Zugrecht Weiß statt Schwarz (Aufbau)'}}}}));
  pruefe(zg.urteile.fuego['Z-Gegner'].fehlend[0].zustand === 'zugrecht', 'ein nicht verlässliches Zugrecht zählt als fehlendes Urteil');
});

/* ── 5. Einstufung ─────────────────────────────────────────────── */
test('Einstufungswechsel je Kette mit denselben Programmen; Wechsel durch fehlende Daten werden getrennt ausgewiesen', () => {
  /* Fuego hält die Kette in Z-KI für lebend (wie die App): GNU Go und KataGo tot, Fuego lebend ergibt K3 */
  const fehlt = lauf(daten({fuego: {0: {'Z-KI': {tot: []}, 'Z-KI-2': {tot: null, fehler: 'Attrappe'}}}}));
  const w = fehlt.einstufung.wechsel.find(x => x.name === 'Seedwechsel');
  pruefe(w.einstufungswechsel.length === 0, 'kein Einstufungswechsel: mit denselben Programmen auf beiden Seiten (GNU Go, KataGo) gleich');
  pruefe(w.wechselDurchFehlendeDaten.length === 1 && w.wechselDurchFehlendeDaten[0].von === 'K3' && w.wechselDurchFehlendeDaten[0].nach === 'K2b', 'K3 gegen K2b nur wegen der fehlenden Datei: Wechsel durch fehlende Daten');
  const echt = lauf(daten({fuego: {0: {'Z-KI': {tot: []}}}}));
  const e = echt.einstufung.wechsel.find(x => x.name === 'Seedwechsel');
  pruefe(e.einstufungswechsel.length === 1 && e.einstufungswechsel[0].von === 'K3' && e.einstufungswechsel[0].nach === 'K2b' && e.wechselDurchFehlendeDaten.length === 0, 'beide Urteile da: ein tatsächlicher Einstufungswechsel K3 → K2b');
  pruefe(vg(echt, 'Seedwechsel', 'fuego').wechsel.ketten === 1, 'und derselbe Fall ist beim Statuswechsel von Fuego sichtbar');
  pruefeGleich(echt.einstufung.jeVariante['Z-KI'].A.K3, 1, 'Einstufung je Variante wie vorgesehen');
});

test('Regression: Eine Kontrollabweichung wird nicht als „fehlende Daten“ ausgewiesen, auch wenn beide Fuego-Urteile vorliegen', () => {
  /* Fuego urteilt in Z-KI „lebend“ und in Z-KI-2 „tot“, beide Urteile liegen vor. Seine Archivkontrolle scheitert in Stellung 0 (das Archiv nennt die Kette lebend, Z-Gegner tot).
     GNU Go und KataGo sagen überall „tot“: Mit Fuego ist die Kette in Z-KI K3, in Z-KI-2 K2b; nur Fuegos Stimme ändert die Kategorie. */
  const o = lauf(daten({fuego: {0: {'Z-KI': {tot: []}}}}, {fuego: {0: {tot: []}}}));
  pruefe(o.urteile.fuego['Z-KI'].fehlend.length === 0 && o.urteile.fuego['Z-KI-2'].fehlend.length === 0, 'beide Fuego-Urteile (Z-KI und Z-KI-2) liegen vor');
  pruefeGleich(o.kontrolle.fuego[0].zustand, 'abweichend', 'Fuegos Archivkontrolle scheitert in Stellung 0');
  const w = o.einstufung.wechsel.find(x => x.name === 'Seedwechsel');
  pruefeGleich(w.einstufungswechsel.length, 0, 'kein Einstufungswechsel (mit den Programmen, deren Kontrolle bestanden ist)');
  pruefeGleich(w.wechselDurchFehlendeDaten.length, 0, 'und nicht „durch fehlende Daten“, denn kein Urteil fehlt');
  pruefe(w.wechselDurchKontrollabweichung.length === 1 && w.wechselDurchKontrollabweichung[0].von === 'K3' && w.wechselDurchKontrollabweichung[0].nach === 'K2b'
    && w.wechselDurchKontrollabweichung[0].programmeMitKontrollabweichung.join() === 'fuego', 'sondern als Wechsel durch Kontrollabweichung (K3 → K2b), mit dem Programm genannt');
  const b = S.bericht(o);
  pruefe(/durch Kontrollabweichung: .*Kontrolle abweichend: Fuego\)/.test(b) && !/durch fehlende Einzelurteile: /.test(b), 'der Bericht nennt den richtigen Grund');
  const echt = lauf(daten({fuego: {0: {'Z-KI': {tot: []}, 'Z-KI-2': {tot: null, fehler: 'Attrappe'}}}}));
  const f = echt.einstufung.wechsel.find(x => x.name === 'Seedwechsel');
  pruefe(f.wechselDurchFehlendeDaten.length === 1 && f.wechselDurchKontrollabweichung.length === 0 && f.wechselDurchFehlendeDaten[0].programmeNurEinseitig.join() === 'fuego', 'fehlt dagegen ein Einzelurteil wirklich, bleibt es „fehlende Einzelurteile“');
});

test('Bericht: das Programm mit der Kontrollabweichung steht je Kette, nicht einmal vor der ganzen Liste', () => {
  /* Stellung 0: Fuegos Archivkontrolle scheitert, Fuego urteilt in Z-KI „lebend“, in Z-KI-2 „tot“.
     Stellung 1: Die Kontrollvariante ist dort Z-KI selbst; KataGos Z-KI weicht vom Archiv ab, KataGo urteilt in Z-KI-2 „tot“. Die jeweils anderen Programme bleiben gleich und kontrolliert. */
  const o = lauf(daten({fuego: {0: {'Z-KI': {tot: []}}}, katago: {1: {'Z-KI': {tot: []}}}}, {fuego: {0: {tot: []}}}));
  pruefeGleich(o.kontrolle.fuego[0].zustand + '|' + o.kontrolle.katago[1].zustand, 'abweichend|abweichend', 'beide Kontrollen scheitern, je in einer anderen Stellung');
  const w = o.einstufung.wechsel.find(x => x.name === 'Seedwechsel');
  pruefeGleich(w.wechselDurchKontrollabweichung.map(x => x.programmeMitKontrollabweichung.join()).join('|'), 'fuego|katago', 'zwei Ketten, je ein anderes Programm betroffen');
  pruefeGleich(w.wechselDurchFehlendeDaten.length + w.einstufungswechsel.length, 0, 'sonst kein Wechsel');
  const zeilen = S.bericht(o).split('\n').filter(l => /^- Z-KI gegen Z-KI-2, durch Kontrollabweichung:/.test(l));
  pruefeGleich(zeilen.length, 1, 'eine Berichtszeile');
  const teile = zeilen[0].split('; ');
  pruefe(teile.length === 2 && /Kontrolle abweichend: Fuego\)$/.test(teile[0]) && /Kontrolle abweichend: KataGo\)$/.test(teile[1]), 'Fuego steht bei der ersten, KataGo bei der zweiten Kette');
  pruefe(!/Kontrollabweichung \(/.test(zeilen[0]) && !/Fuego.*Fuego/.test(zeilen[0]), 'keine Sammelbeschriftung vor der Liste');
});

test('Maschinenübersicht: die Stellungsnummer bleibt erhalten (kein NaN, nicht null im ergebnis.json)', () => {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'zugrecht-m-'));
  fs.writeFileSync(path.join(t, 'maschine-katago-3.json'), JSON.stringify({modell: 'CPU X', abbild: 'a1', runner: 'r1'}));
  fs.writeFileSync(path.join(t, 'maschine-fuego-12.json'), JSON.stringify({modell: 'CPU Y', runner: 'r2'}));
  const r = S.ladeRoh(t);
  pruefe(r.maschine['katago-3'].nr === 3 && r.maschine['katago-3'].programm === 'katago' && r.maschine['fuego-12'].nr === 12, 'beim Einlesen erkannt und gespeichert');
  const d = daten(); d.roh.maschine = r.maschine;
  const o = JSON.parse(JSON.stringify(lauf(d)));
  const k = o.maschinen.find(m => m.programm === 'katago');
  pruefe(k && k.nr === 3 && k.modell === 'CPU X' && k.runner === 'r1', 'im gespeicherten Ergebnis steht nr: 3');
  pruefe(o.maschinen.every(m => Number.isInteger(m.nr)), 'keine Nummer ist null');
  const b = S.bericht(lauf(d));
  pruefe(/Jobs mit Maschinenprotokoll: 2/.test(b) && /CPU-Modelle: [^\n]*CPU X/.test(b) && /CPU-Modelle: [^\n]*CPU Y/.test(b), 'die Übersicht steht im Bericht');
});

test('Bericht: Empfindlichkeit statt Wirkung, keine Rauschgrenze, was sich unterscheidet steht je Vergleich', () => {
  const b = S.bericht(lauf(daten({fuego: {0: {'S-KI': {tot: []}}}})));
  pruefe(/Empfindlichkeit gegenüber den verglichenen Aufbauverfahren/.test(b) && /ob die Zugfarbe oder die Setzreihenfolge selbst die Ursache ist, bleibt offen/.test(b), 'Lesart');
  pruefe(!/Rauschniveau/.test(b) && /Es gibt keine Rauschgrenze/.test(b), 'keine Rauschgrenze');
  pruefe(/Pass/.test(b) && /Protokoll je Variante und Stellung/.test(b) && /Ketten je Vergleich/.test(b) && /Wechsel durch fehlende Einzelurteile/.test(b) && /Wechsel durch Kontrollabweichung/.test(b), 'Protokoll, Ketten je Vergleich, fehlende Einzelurteile und Kontrollabweichung stehen im Bericht');
  pruefe(/Zugrecht-Aufbau/.test(b) && /Reihenfolge-Aufbau/.test(b) && /Seedwechsel/.test(b), 'Vergleiche benannt');
});

test('Nr. 1 (ganzer Lauf): falsche Prüfsumme, andere Kettenzahlen, falsches Brett', () => {
  const o1 = lauf(daten(), {eingaben: [{name: 'Archiv', soll: 'a', ist: 'b', ok: false}]});
  pruefe(Object.values(o1.teile).every(t => !t.gueltig) && o1.teile['Eingaben und Bretter'].gruende.join().includes('Archiv'), 'Prüfsumme: alle Teile ungültig');
  pruefe(!lauf(daten(), {erwartet: {einheiten: 18, ketten: 81}}).teile['Eingaben und Bretter'].gueltig, 'nicht 18 Stellungen und 81 Ketten');
  const d = daten(); d.roh.katago[0].brett = BRETT_S.replace('X', '.');
  pruefe(!lauf(d).teile['Eingaben und Bretter'].gueltig, 'Brett ungleich der Stufe-C-Belegung');
  pruefe(!lauf(daten(), {commit: 'abc'}).teile['Eingaben und Bretter'].gueltig, 'verkürzter Commit');
});

/* ── 6. Aufruf ───────────────────────────────────────────────────── */
test('Aufruf: stellung schreibt eine Datei mit allen Varianten, bericht endet bei falscher Prüfsumme mit Exit 1 und schreibt den Bericht, Bedienfehler Exit 2', () => {
  const t = dateien(), aus = path.join(t, 'roh'), env = {...process.env, ATTRAPPE_TOT: KETTE_GTP.join(' ')};
  const s = spawnSync(process.execPath, [LAUF, 'stellung', '--programm', 'fuego', '--nr', '0', '--untersuchung', path.join(t, 'untersuchung.json'), '--daten', path.join(t, 'daten'), '--pfad', ATTRAPPE, '--aus', aus], {encoding: 'utf8', env});
  pruefeGleich(s.status, 0, 'stellung Exit 0');
  const r = JSON.parse(fs.readFileSync(path.join(aus, 'fuego-0.json'), 'utf8'));
  pruefe(Object.keys(r.varianten).length === 4 && r.varianten['Z-KI'].zugfarbe.ok === undefined && r.schluessel === SCH[0], 'vier Varianten in einer Datei');
  const archiv = path.join(t, 'archiv', 'roh'); fs.mkdirSync(archiv, {recursive: true});
  fs.writeFileSync(path.join(t, 'zip'), 'unecht'); fs.writeFileSync(path.join(t, 'tar'), 'unecht');
  const b = spawnSync(process.execPath, [LAUF, 'bericht', '--roh', aus, '--archiv', path.join(t, 'archiv', 'roh'), '--aus', path.join(t, 'bericht'), '--commit', COMMIT, '--daten', path.join(t, 'daten'),
    '--zip', path.join(t, 'zip'), '--untersuchung', path.join(t, 'untersuchung.json'), '--archiv-tar', path.join(t, 'tar')], {encoding: 'utf8'});
  pruefeGleich(b.status, 1, 'bericht Exit 1');
  pruefe(fs.existsSync(path.join(t, 'bericht', 'bericht.md')) && fs.existsSync(path.join(t, 'bericht', 'ergebnis.json')), 'Bericht und ergebnis.json entstehen trotzdem');
  pruefeGleich(spawnSync(process.execPath, [LAUF, 'stellung', '--programm', 'fuego'], {encoding: 'utf8'}).status, 2, 'Bedienfehler: Exit 2');
});

test('Die festgelegten Eingabe-Prüfsummen stimmen mit den Dateien im Repository überein', () => {
  const w = path.join(__dirname, '..');
  const r = S.pruefeEingaben({zip: path.join(w, 'docs/daten/passregel-vergleich/stufe-c-42331033107/bericht.zip'), untersuchung: path.join(w, 'docs/daten/todeserkennung-untersuchung/lauf1/ergebnis.json'),
    'archiv-tar': path.join(w, 'docs/daten/todeserkennung-untersuchung/lauf1/rohdaten.tar.gz')});
  pruefeGleich(r.length, 3, 'drei Eingaben');
  for (const e of r) pruefe(e.ok, `${e.name}: ${e.ist} ≠ ${e.soll}`);
});

laufeTests('Todeserkennung: Zugrecht-Sensitivität der Statusurteile').then(ok => process.exit(ok ? 0 : 1));
