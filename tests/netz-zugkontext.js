// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Umsetzung der netzZugKontext-Messung (docs/netz-zugkontext-messung-vorabfestlegung.md §8 Schritt 2):

   Protokoll der Engine (Messmittel)
     1. Mit und ohne Protokoll bitgleiche Züge und Netzeingaben (feste Simulationen, fester Seed).
     2. R5-Fall (Gegner hat gepasst, Zug ≥ 80): Vermerk „verschieden“, bei netzZugKontext 1 wie 0.
        Ohne Pass: „gleich“. Unter Zug 80 kein Eintrag. Ohne zugKontext: zk 0.
     3. Passt die KI vor dem Netz, gibt es keinen Eintrag. Abgeschaltet liefert das Protokoll null.
   Duell gegen die GTP-Attrappe (passt ab ihrem 42. Zug)
     4. D und Z0 spielen bis zum ersten tatsächlichen Eingabeunterschied gleich; der liegt an einer Gelegenheit,
        die Protokolle sind bis dahin gleich. Ohne --netz-protokoll kein Feld im Datensatz.
     4a. Harness: --netz-protokoll schreibt partien[].netzProtokoll, ohne die Option kein Feld.
   Bericht an Attrappen der Rohdaten
     5. Gültiger Lauf: McNemar, Clopper-Pearson, Urteil nach §5 (16 zu 4 gegen GNU Go: „1 ist stärker“).
     6. Ungültig (KEIN URTEIL, Exit 1): fehlender Teil, falscher Commit, Probe verletzt (früherer Unterschied,
        verschiedener Endstand bei gleicher Folge), Unterschied ohne Gelegenheit, mehr als 5 % Ausfall.
     7. Exakter Binomialtest; Workflow und Arme wie festgelegt.

   Aufruf:  node tests/netz-zugkontext.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const {execFileSync, spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, ladeKI, STANDARD_HTML} = require('./rahmen');
const LD = require('../auswertung/lerner-daten.js');
const LP = require('../auswertung/lerner-pruefung.js');
const B = require('../auswertung/netz-zugkontext/bericht.js');

const HTML = process.argv[2] || STANDARD_HTML;
const wurzel = path.join(__dirname, '..');
const K = ladeKI({htmlPfad: HTML, mitNetz: false});
const DEFAULT = JSON.parse(JSON.stringify(K.PARAMS));
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'netz-zugkontext-'));

/* ───── Protokoll der Engine ───── */
const PARTIE = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(wurzel, 'docs', 'daten', 'muster-endspiel-pruef.jsonl.gz'))).toString('utf8').split('\n')[0]);
const STELLUNGEN = LD.stellungen(K, PARTIE, 80, true).filter((_, i) => i % 7 === 0).filter(s => s.vorletzt >= 0).slice(0, 4);

/* Ein KI-Zug mit festem Zufall; die Engine kennt ihren eigenen Vorzug (zwei Züge zurück), wie im Duell. */
function kiZug(s, {lastMove, extra, netzZugKontext = 1, protokoll = false, mc = s.k}) {
  Object.assign(K.PARAMS, DEFAULT, {mctsFixedSims: 30, adaptiveBudgetEnabled: 0, mctsTreeReuse: 0, resignEnabled: 0, netzZugKontext});
  K.neuePartie && K.neuePartie();
  globalThis.endspielNetzMerke(s.c, s.vorletzt, mc - 2); globalThis.endspielNetzMerke(3 - s.c, -1, -10);
  Math.random = LP.mulberry32((s.k * 977 + 13) >>> 0);
  if (protokoll) K.endspielNetzProtokoll(true);
  const r = K.getAIMove(Uint8Array.from(s.b), s.c, new Set(), {1: 0, 2: 0}, mc, 'hard', 1, s.ko >= 0 ? s.ko : null, lastMove, extra);
  const prot = protokoll ? K.endspielNetzProtokoll(false) : null;
  Object.assign(K.PARAMS, DEFAULT);
  return {zug: r.type === 'stone' ? r.y * 19 + r.x : r.type, puffer: Uint8Array.from(K._enPuffer), prot};
}
/* Das Feld s (docs/netz-top-schutz-vorabfestlegung.md §2) prüft tests/netz-top-schutz.js; hier nur mc, f, v, zk */
const ohneS = prot => (prot || []).map(({mc, f, v, zk}) => ({mc, f, v, zk}));
const gleich = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const nachPass = s => ({gegnerPasste: true, wertung: 'flaeche', komi: 7.5, zugKontext: {gegnerzug: -1, eigenerVorzug: s.vorletzt}});
const ohnePass = s => ({zugKontext: {gegnerzug: s.letzt, eigenerVorzug: s.vorletzt}});

test('Protokoll an oder aus: Züge und Netzeingaben bitgleich', () => {
  pruefe(STELLUNGEN.length >= 3, `${STELLUNGEN.length} Stellungen ab Zug 80`);
  for (const s of STELLUNGEN) for (const [lastMove, extra] of [[s.vorletzt, nachPass(s)], [s.letzt, ohnePass(s)]]) for (const nzk of [0, 1]) {
    const aus = kiZug(s, {lastMove, extra, netzZugKontext: nzk}), an = kiZug(s, {lastMove, extra, netzZugKontext: nzk, protokoll: true});
    pruefeGleich(an.zug, aus.zug, `Zug ${s.k}, netzZugKontext ${nzk}: gleicher Zug`);
    pruefe(gleich(an.puffer, aus.puffer), `Zug ${s.k}, netzZugKontext ${nzk}: gleiche Netzeingabe`);
  }
});

test('R5-Fall „verschieden“ unabhängig vom Schalter, ohne Pass „gleich“, unter Zug 80 und ohne Kontext', () => {
  for (const s of STELLUNGEN) {
    for (const nzk of [0, 1]) {
      const r = kiZug(s, {lastMove: s.vorletzt, extra: nachPass(s), netzZugKontext: nzk, protokoll: true});
      pruefeGleich(JSON.stringify(ohneS(r.prot)), JSON.stringify([{mc: s.k, f: s.c, v: 1, zk: 1}]), `Zug ${s.k}, netzZugKontext ${nzk}: verschieden`);
    }
    const g = kiZug(s, {lastMove: s.letzt, extra: ohnePass(s), protokoll: true});
    pruefeGleich(JSON.stringify(ohneS(g.prot)), JSON.stringify([{mc: s.k, f: s.c, v: 0, zk: 1}]), `Zug ${s.k}: ohne Pass gleich`);
    const o = kiZug(s, {lastMove: s.letzt, extra: undefined, protokoll: true});
    pruefeGleich(JSON.stringify(ohneS(o.prot)), JSON.stringify([{mc: s.k, f: s.c, v: 0, zk: 0}]), `Zug ${s.k}: ohne zugKontext zk 0`);
  }
  const s = STELLUNGEN[0];
  const frueh = kiZug(s, {lastMove: s.vorletzt, extra: nachPass(s), protokoll: true, mc: 60});
  pruefeGleich(frueh.prot.length, 0, 'unter Zug 80 rechnet das Netz nicht: kein Eintrag');
});

test('Passt die KI vor dem Netz, kein Eintrag; abgeschaltet null', () => {
  /* Weiß besitzt das ganze Brett mit zwei Augen: jeder Zug füllte ein eigenes Auge (Augenschutz), die KI passt. */
  const b = new Uint8Array(361).fill(2); b[0] = 0; b[360] = 0;
  const s = {b, c: 2, k: 200, ko: -1, letzt: -1, vorletzt: 21};
  const r = kiZug(s, {lastMove: 21, extra: {gegnerPasste: true, wertung: 'flaeche', komi: 7.5, zugKontext: {gegnerzug: -1, eigenerVorzug: 21}}, protokoll: true});
  pruefeGleich(r.zug, 'pass', 'die KI passt');
  pruefeGleich(r.prot.length, 0, 'kein Netzaufruf, kein Eintrag');
  pruefeGleich(K.endspielNetzProtokoll(false), null, 'abgeschaltet: null');
});

/* ───── Duell gegen die GTP-Attrappe ───── */
const attrappe = path.join(ordner, 'attrappe');
fs.writeFileSync(attrappe, `#!/bin/sh\nexec "${process.execPath}" "${path.join(__dirname, 'gtp-attrappe.js')}" "$@"\n`, {mode: 0o755});
function duell(ki, protokoll = true) {
  const aus = path.join(ordner, `duell-${Math.random().toString(36).slice(2)}.jsonl`);
  execFileSync(process.execPath, [path.join(wurzel, 'gnugo-duell.js'), '--gnugo', attrappe, '--partien', '1', '--seed', '5',
    '--stufe', '1', '--vorgabe', '0', '--maxzuege', '110', '--gnugo-aufgabe', '0', '--ki', ki, ...(protokoll ? ['--netz-protokoll'] : []),
    '--roh', aus], {env: {...process.env, ATTRAPPE_PASS_AB: '42'}, stdio: 'pipe', timeout: 300000});
  return JSON.parse(fs.readFileSync(aus, 'utf8').trim());
}

test('Duell: D und Z0 gleich bis zum ersten Eingabeunterschied an einer Gelegenheit', () => {
  const a = duell('mctsFixedSims=20,resignEnabled=0'), b = duell('mctsFixedSims=20,resignEnabled=0,netzZugKontext=0');
  pruefe(Array.isArray(a.netzProtokoll) && a.netzProtokoll.length > 0, `Protokoll im Datensatz (${(a.netzProtokoll || []).length} Einträge)`);
  const e = a.netzProtokoll.find(x => x.v === 1), kz = B.ersterZug(a, b);
  pruefe(e, 'Vorbedingung: ein tatsächlicher Eingabeunterschied (die Attrappe passt ab ihrem 42. Zug)');
  pruefe(a.netzProtokoll.filter(x => x.v === 1).every(x => B.gelegenheit(a, x.mc)), 'jeder Unterschied liegt an einer Gelegenheit');
  pruefe(a.netzProtokoll.every(x => x.zk === 1), 'jeder Eintrag mit zugKontext');
  pruefe(kz === null || kz >= e.mc, `erster verschiedener Zug ${kz} nicht vor dem ersten Eingabeunterschied ${e.mc}`);
  const bis = kz === null ? Infinity : kz, k = x => `${x.mc}/${x.f}/${x.v}/${x.zk}`;
  pruefeGleich(a.netzProtokoll.filter(x => x.mc <= bis).map(k).join(), b.netzProtokoll.filter(x => x.mc <= bis).map(k).join(), 'Protokolle bis dahin gleich');
  pruefeGleich(JSON.stringify(a.zuege.slice(0, e.mc)), JSON.stringify(b.zuege.slice(0, e.mc)), 'Zugfolgen bis dahin gleich');
  const ohne = duell('mctsFixedSims=20,resignEnabled=0', false);
  pruefe(!('netzProtokoll' in ohne), 'ohne --netz-protokoll kein Feld');
  pruefeGleich(JSON.stringify(ohne.zuege), JSON.stringify(a.zuege), 'und dieselbe Partie');
});

test('Harness: --netz-protokoll schreibt das Protokoll je Partie, ohne die Option kein Feld', () => {
  const lauf = zusatz => {
    const aus = path.join(ordner, `harness-${zusatz.length}.json`);
    execFileSync(process.execPath, [path.join(wurzel, 'ab-harness.js'), '--html', HTML, '--games', '1', '--seed', '3', '--maxmoves', '60',
      '--A', 'mctsFixedSims=6,resignEnabled=0,endspielNetzAb=20', '--B', 'mctsFixedSims=6,resignEnabled=0,endspielNetzAb=20,netzZugKontext=0',
      '--json', aus, ...zusatz], {stdio: 'pipe', timeout: 300000});
    return JSON.parse(fs.readFileSync(aus, 'utf8')).partien[0];
  };
  const mit = lauf(['--netz-protokoll']), ohne = lauf([]);
  pruefe(Array.isArray(mit.netzProtokoll) && mit.netzProtokoll.length > 0, `Protokoll (${(mit.netzProtokoll || []).length} Einträge)`);
  pruefe(mit.netzProtokoll.every(x => (x.f === 'S' || x.f === 'W') && x.mc >= 20 && x.zk === 1), 'Farbe S/W, ab Zug 20, mit zugKontext');
  pruefe(!('netzProtokoll' in ohne), 'ohne die Option kein Feld');
  pruefeGleich(mit.stand, ohne.stand, 'dieselbe Partie');
});

/* ───── Bericht an Attrappen der Rohdaten ───── */
const COMMIT = 'a'.repeat(40), BLOECKE = {'shared-go-logic': 'x', 'worker-ai': 'y', 'policy-net': 'z'};
/* Eine Partie: KI-Farbe nach Nummer, 100 Züge; der Gegner passt ab Zug 89 an jedem seiner Züge (Gelegenheiten). */
function partie(arm, nr, {gewonnen = false, endstand = -5, abweichungAb = null, unterschied = true} = {}) {
  const wir = nr % 2 === 0 ? 'S' : 'W', zuege = [];
  for (let mc = 0; mc < 100; mc++) {
    const amZug = mc % 2 === 0 ? 'S' : 'W';
    zuege.push(amZug !== wir && mc >= 89 ? 'pass' : `P${mc}`);
  }
  /* Z0 weicht am ersten eigenen Zug ab abweichungAb ab (KI Schwarz: gerade, Weiß: ungerade Züge) */
  if (abweichungAb !== null && arm === 'Z0') { let k = abweichungAb; if ((k % 2 === 0 ? 'S' : 'W') !== wir) k++; zuege[k] = 'X' + k; }
  const f = wir === 'S' ? 1 : 2, prot = [];
  for (let mc = 80; mc < 100; mc++) if ((mc % 2 === 0 ? 'S' : 'W') === wir) prot.push({mc, f, v: unterschied && mc >= 90 ? 1 : 0, zk: 1});
  return {nr, seed: B.SEED * 100000 + nr, ki: B.KI[arm], wirFarbe: wir, beginnt: 'S', gewonnen, endstand, zuegeAnzahl: 100,
          netzProtokoll: prot, zuege};
}
/* d1 Paare, in denen D gewinnt und Z0 verliert, d0 umgekehrt, gegen GNU Go; sonst gleiche Partien. */
function lauf(name, {d1 = 0, d0 = 0, aendern = () => {}} = {}) {
  const d = path.join(ordner, name); fs.mkdirSync(d);
  for (const o of Object.keys(B.GEGNER)) for (const arm of B.ARME) {
    const {teile, je} = B.GEGNER[o];
    for (let k = 0; k < teile; k++) {
      const von = 1 + k * je, zeilen = [];
      for (let nr = von; nr < von + je; nr++) {
        let opt = {};
        if (o === 'g' && nr <= d1) opt = {gewonnen: arm === 'D', endstand: arm === 'D' ? 3 : -3, abweichungAb: 90};
        else if (o === 'g' && nr <= d1 + d0) opt = {gewonnen: arm === 'Z0', endstand: arm === 'Z0' ? 3 : -3, abweichungAb: 90};
        zeilen.push(partie(arm, nr, opt));
      }
      aendern(o, arm, zeilen);
      fs.writeFileSync(path.join(d, `${o}-${arm}-${von}.jsonl`), zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
      fs.writeFileSync(path.join(d, `meta-${o}-${arm}-${von}.json`), JSON.stringify({teil: `${o}-${arm}-${von}`, commit: COMMIT, bloecke: BLOECKE}));
    }
  }
  for (let t = 1; t <= 12; t++) {
    const partien = Array.from({length: 30}, (_, i) => ({partie: i + 1, sieger: i % 2 ? 'A' : 'B', netzProtokoll: []}));
    /* wie ab-harness.js: B mit sortierten Schlüsseln */
    const konfig = {A: 'mctsFixedSims=120,resignEnabled=0', B: 'mctsFixedSims=120,netzZugKontext=0,resignEnabled=0', komi: 7.5,
                    seed: B.SEED_M2 + t - 1, modus: 'standard', commit: COMMIT, abgeschlossen: true};
    fs.writeFileSync(path.join(d, `m2-Z0-${t}.json`), JSON.stringify({partien, konfig}));
    fs.writeFileSync(path.join(d, `meta-m2-Z0-${t}.json`), JSON.stringify({teil: `m2-Z0-${t}`, commit: COMMIT, bloecke: BLOECKE}));
  }
  const kontrolle = Array.from({length: 20}, (_, i) => ({...partie('Z0', i + 1), seed: 226 * 100000 + i + 1}));
  fs.writeFileSync(path.join(d, 'kontrolle-g.jsonl'), kontrolle.map(z => JSON.stringify(z)).join('\n') + '\n');
  fs.writeFileSync(path.join(d, 'meta-kontrolle-g.json'), JSON.stringify({teil: 'kontrolle-g', commit: COMMIT, bloecke: BLOECKE}));
  return d;
}

test('Bericht, gültig: 16 zu 4 gegen GNU Go ergibt „1 ist stärker“ gegen GNU Go', () => {
  const e = B.bewerte(lauf('gueltig', {d1: 16, d0: 4}), COMMIT, null);
  pruefeGleich(e.gruende.join(' | '), '', 'keine Gründe');
  pruefe(e.gueltig, 'gültig');
  pruefeGleich(`${e.je.g.d1}/${e.je.g.d0}/${e.je.g.paare}`, '16/4/480', 'diskordante Paare gegen GNU Go');
  pruefe(Math.abs(e.je.g.mcnemar.p - 0.011818) < 1e-5, `p ${e.je.g.mcnemar.p}`);
  pruefe(e.je.g.mcnemar.ci[0] > 0.5 && e.je.g.mcnemar.ci[1] < 1, `Intervall ${e.je.g.mcnemar.ci}`);
  pruefeGleich(e.je.f.mcnemar.nd, 0, 'gegen Fuego keine diskordanten Paare');
  pruefe(/stärker“ gegen GNU Go/.test(e.urteil), 'Urteil: ' + e.urteil);
  pruefeGleich(e.je.g.mitEingabe, 480, 'alle Paare mit Eingabeunterschied');
  pruefeGleich(e.je.g.mitZug, 20, '20 Paare mit verschiedenem Zug');
  const s = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/netz-zugkontext/bericht.js'), path.join(ordner, 'gueltig'), '--commit', COMMIT], {encoding: 'utf8'});
  pruefeGleich(s.status, 0, 'Exit 0');
  pruefe(/## Urteil/.test(s.stdout), 'Bericht mit Urteil');
});

test('Bericht, ohne Wirkung: 10 zu 10 ergibt „keine Wirkung nachgewiesen“', () => {
  const e = B.bewerte(lauf('neutral', {d1: 10, d0: 10}), COMMIT, null);
  pruefe(e.gueltig, 'gültig');
  pruefe(/Keine Wirkung nachgewiesen/.test(e.urteil), 'Urteil: ' + e.urteil);
});

test('Bericht, ungültig: fehlender Teil, falscher Commit, Probe, Unterschied ohne Gelegenheit, Ausfall', () => {
  const faelle = [
    ['fehlt', d => fs.unlinkSync(path.join(d, 'g-Z0-31.jsonl')), /Regel 1: Teil g-Z0-31 fehlt/],
    ['commit', d => fs.writeFileSync(path.join(d, 'meta-f-D-1.json'), JSON.stringify({teil: 'f-D-1', commit: 'b'.repeat(40), bloecke: BLOECKE})), /Regel 1: Teil f-D-1 trägt Commit/],
    ['bloecke', d => fs.writeFileSync(path.join(d, 'meta-f-D-61.json'), JSON.stringify({teil: 'f-D-61', commit: COMMIT, bloecke: {...BLOECKE, 'worker-ai': 'q'}})), /andere Engine-Blöcke/],
  ];
  for (const [name, kaputt, muster] of faelle) {
    const d = lauf('u-' + name); kaputt(d);
    const e = B.bewerte(d, COMMIT, null);
    pruefe(!e.gueltig && e.gruende.some(g => muster.test(g)), `${name}: ${e.gruende[0] || 'gültig'}`);
    pruefe(e.urteil === null, `${name}: kein Urteil`);
  }
  /* Probe: Z0 weicht bei Zug 85 ab, vor dem ersten Eingabeunterschied (90) */
  let e = B.bewerte(lauf('u-probe', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'Z0' && z[0].nr === 1) z[2].zuege[85] = 'X85'; }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 2: GNU Go Partie 3: Zugfolgen unterscheiden sich ab Zug 85/.test(g)), 'Probe: früher Unterschied');
  /* Probe: gleiche Zugfolge, verschiedener Endstand */
  e = B.bewerte(lauf('u-endstand', {aendern: (o, arm, z) => { if (o === 'f' && arm === 'Z0' && z[0].nr === 61) z[0].endstand = 7; }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 2: Fuego Partie 61: gleiche Zugfolge, verschiedener Endstand/.test(g)), 'Probe: Endstand');
  /* Probe: Protokolle verschieden vor dem ersten verschiedenen Zug */
  e = B.bewerte(lauf('u-prot', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'Z0' && z[0].nr === 1) z[4].netzProtokoll[0].v = 1; }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 2: GNU Go Partie 5: Protokolle/.test(g)), 'Probe: Protokolle');
  /* Regel 3: Unterschied bei Zug 80 ohne Gelegenheit (der Gegner hat bei 79 nicht gepasst) */
  e = B.bewerte(lauf('u-gel', {aendern: (o, arm, z) => { if (o === 'g' && z[0].nr === 1) z[1].netzProtokoll[0].v = 1; }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 3: GNU Go Partie 2 Arm D: Eingabeunterschied bei Zug 80 ohne Gelegenheit/.test(g)), 'Regel 3');
  /* Regel 1: Protokoll ohne zugKontext */
  e = B.bewerte(lauf('u-zk', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D' && z[0].nr === 1) z[0].netzProtokoll[0].zk = 0; }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /ohne zugKontext/.test(g)), 'Regel 1: zk 0');
  /* Regel 4: 25 Paare am Zuglimit (mehr als 5 % von 480) */
  e = B.bewerte(lauf('u-limit', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D') for (const r of z) if (r.nr <= 25) r.zuegeAnzahl = 600; }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 4: GNU Go: 25 von 480/.test(g)), 'Regel 4');
  /* 24 Paare sind noch erlaubt */
  e = B.bewerte(lauf('u-limit24', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D') for (const r of z) if (r.nr <= 24) r.zuegeAnzahl = 600; }}), COMMIT, null);
  pruefe(e.gueltig, '24 Paare am Zuglimit: gültig, ' + (e.gruende[0] || ''));
  /* Selbstspiel und Kontrolle unter Regel 1 (Hinweis von Hazeberry: Seed-Prüfung im Selbstspiel fehlte) */
  const selbst = (name, aendern) => { const d = lauf(name); const f = path.join(d, 'm2-Z0-5.json'); const j = JSON.parse(fs.readFileSync(f, 'utf8')); aendern(j); fs.writeFileSync(f, JSON.stringify(j)); return B.bewerte(d, COMMIT, null); };
  for (const [name, aendern, muster] of [
    ['s-seed', j => { j.konfig.seed = 20262801; }, /Regel 1: Selbstspiel Teil 5: Seed 20262801 statt 20262805/],
    ['s-arm', j => { j.konfig.B = 'mctsFixedSims=120,resignEnabled=0'; }, /Regel 1: Selbstspiel Teil 5: B /],
    ['s-commit', j => { j.konfig.commit = 'c'.repeat(40); }, /Regel 1: Selbstspiel Teil 5 trägt Commit/],
    ['s-offen', j => { j.konfig.abgeschlossen = false; }, /Regel 1: Selbstspiel Teil 5: nicht abgeschlossen/],
    ['s-partien', j => { j.partien.pop(); }, /Regel 1: Selbstspiel Teil 5: Partien nicht genau/],
  ]) { const x = selbst(name, aendern); pruefe(!x.gueltig && x.gruende.some(g => muster.test(g)), `${name}: ${x.gruende[0] || 'gültig'}`); }
  const dk = lauf('k-seed'), fk = path.join(dk, 'kontrolle-g.jsonl');
  fs.writeFileSync(fk, fs.readFileSync(fk, 'utf8').replace('"seed":22600003', '"seed":24100003'));
  e = B.bewerte(dk, COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 1: Kontrolle Partie 3: Seed 24100003 statt 22600003/.test(g)), 'Kontrolle: falscher Seed');
  const dk2 = lauf('k-fehlt'); fs.unlinkSync(path.join(dk2, 'kontrolle-g.jsonl'));
  e = B.bewerte(dk2, COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Teil kontrolle-g fehlt/.test(g)), 'Kontrolle fehlt');
  const s = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/netz-zugkontext/bericht.js'), path.join(ordner, 'u-fehlt'), '--commit', COMMIT], {encoding: 'utf8'});
  pruefeGleich(s.status, 1, 'Exit 1 bei KEIN URTEIL');
  pruefe(/## KEIN URTEIL/.test(s.stdout), 'Bericht sagt KEIN URTEIL');
  const ohne = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/netz-zugkontext/bericht.js'), path.join(ordner, 'gueltig')], {encoding: 'utf8'});
  pruefeGleich(ohne.status, 2, 'ohne --commit: Aufruffehler');
});

test('Abgebrochene Partie (Absturz von GNU Go): fällt samt Partner heraus, Lauf gültig (Regel 4, Lauf 1)', () => {
  /* So schreibt gnugo-duell.js eine abgebrochene Partie; in Lauf 1 traf es Partie 391 gegen GNU Go in beiden Armen. */
  const ab = arm => ({nr: 391, stufe: 1, ki: B.KI[arm], abgebrochen: 'GNU Go: genmove B → ? GNU Go beendet (code null, signal SIGSEGV) '});
  let e = B.bewerte(lauf('abbruch', {aendern: (o, arm, z) => { if (o === 'g' && z[0].nr === 391) z[0] = ab(arm); }}), COMMIT, null);
  pruefe(e.gueltig, 'gültig: ' + (e.gruende[0] || ''));
  pruefeGleich(`${e.je.g.ausgefallen}/${e.je.g.abgebrochen}/${e.je.g.paare}`, '1/1/479', 'ein Paar ausgefallen, 479 ausgewertet');
  pruefeGleich(e.je.g.abbrueche.length, 2, 'beide Abbrüche genannt');
  pruefe(/Abgebrochen gegen GNU Go/.test(B.bericht(e)), 'der Bericht nennt sie');
  /* nur ein Arm abgebrochen: Partner fällt mit heraus */
  e = B.bewerte(lauf('abbruch1', {aendern: (o, arm, z) => { if (o === 'f' && arm === 'Z0' && z[0].nr === 61) z[0] = {...ab(arm), nr: 61}; }}), COMMIT, null);
  pruefe(e.gueltig && e.je.f.ausgefallen === 1 && e.je.f.paare === 479, 'ein Arm abgebrochen: Paar fällt heraus');
  /* abgebrochen mit falschem Arm bleibt Regel 1 */
  e = B.bewerte(lauf('abbruch-arm', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D' && z[0].nr === 391) z[0] = ab('Z0'); }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 1: GNU Go Arm D Partie 391: --ki/.test(g)), 'abgebrochen mit fremdem --ki: Regel 1');
  /* 25 Abbrüche: mehr als 5 % */
  e = B.bewerte(lauf('abbruch25', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D') z.forEach((r, i) => { if (r.nr <= 25) z[i] = {...ab(arm), nr: r.nr}; }); }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 4: GNU Go: 25 von 480/.test(g)), '25 Abbrüche: Regel 4');
});

test('Fehlende Zugfolgen fallen nicht still heraus; Abbruch in der Kontrolle bricht den Bericht nicht (Hinweise von Hazeberry)', () => {
  /* 25 reguläre Datensätze ohne zuege: vorher 455 Paare, 0 Ausfälle und trotzdem gültig */
  let e = B.bewerte(lauf('ohne-zuege', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D') for (const r of z) if (r.nr <= 25) delete r.zuege; }}), COMMIT, null);
  pruefe(!e.gueltig, 'ungültig');
  pruefe(e.gruende.some(g => /Regel 1: GNU Go Arm D Partie 1: keine Zugfolge/.test(g)), 'je Partie gemeldet');
  pruefe(e.gruende.some(g => /Regel 1: GNU Go: 25 Paare ohne Zugfolge oder Protokoll nicht geprüft/.test(g)), 'und als nicht geprüfte Paare');
  /* Zugfolge da, Netzprotokoll fehlt (nach #416 rief der Bericht dort .some() auf undefined; Hinweis von Hazeberry) */
  for (const [name, aendern] of [
    ['ohne-protokoll', (o, arm, z) => { if (o === 'g' && arm === 'Z0' && z[0].nr === 31) delete z[0].netzProtokoll; }],
    ['ohne-beides', (o, arm, z) => { if (o === 'f' && arm === 'D' && z[0].nr === 61) { delete z[0].netzProtokoll; delete z[0].zuege; } }],
  ]) {
    let x = null, f = null;
    try { x = B.bewerte(lauf(name, {aendern}), COMMIT, null); } catch (err) { f = err.message; }
    pruefeGleich(f, null, `${name}: kein Absturz`);
    pruefe(x && !x.gueltig && x.gruende.some(g => /kein Netzprotokoll/.test(g)), `${name}: Regel 1 kein Netzprotokoll`);
    pruefe(x && x.gruende.some(g => /nicht geprüft/.test(g)), `${name}: das Paar gilt als nicht geprüft`);
  }
  e = B.bewerte(lauf('ohne-zuege1', {aendern: (o, arm, z) => { if (o === 'f' && arm === 'Z0' && z[0].nr === 1) delete z[0].zuege; }}), COMMIT, null);
  pruefe(!e.gueltig && e.gruende.some(g => /Fuego Arm Z0 Partie 1: keine Zugfolge/.test(g)), 'auch ein einzelner Datensatz');
  /* Kontrolle mit abgebrochener Partie und Archiv: kein Absturz, die Abweichung wird mit Grund genannt */
  const d = lauf('kontrolle-abbruch'), fk = path.join(d, 'kontrolle-g.jsonl');
  const zeilen = fs.readFileSync(fk, 'utf8').trim().split('\n').map(z => JSON.parse(z));
  const archiv = path.join(ordner, 'archiv-kontrolle.jsonl');
  fs.writeFileSync(archiv, zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
  zeilen[6] = {nr: 7, stufe: 1, ki: B.KI.Z0, abgebrochen: 'GNU Go: genmove B → ? GNU Go beendet (code null, signal SIGSEGV) '};
  fs.writeFileSync(fk, zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
  let fehler = null;
  try { e = B.bewerte(d, COMMIT, archiv); } catch (x) { fehler = x.message; }
  pruefeGleich(fehler, null, 'kein Absturz');
  pruefe(e.gueltig, 'die Kontrolle ist beschreibend: gültig');
  pruefeGleich(`${e.kontrolle.gleich}/${e.kontrolle.partien}`, '19/20', '19 von 20 gleich');
  pruefe(/Nr\. 7 \(abgebrochen/.test(B.bericht(e)), 'der Bericht nennt den Abbruch');
});

test('Exakter Binomialtest, Workflow und Arme wie festgelegt', () => {
  pruefe(Math.abs(B.binomZweiseitig(16, 20) - 0.011818) < 1e-5, '16 von 20');
  pruefe(Math.abs(B.binomZweiseitig(28, 40) - 0.016595) < 1e-5, '28 von 40');
  pruefeGleich(B.binomZweiseitig(0, 0), 1, 'ohne Paare p = 1');
  const arme = fs.readFileSync(path.join(wurzel, 'auswertung/komponenten/arme-z.sh'), 'utf8');
  pruefe(/ARM_REIHE=\(D Z0\)/.test(arme) && /\[D\]=""/.test(arme) && /\[Z0\]="netzZugKontext=0"/.test(arme), 'arme-z.sh: D und Z0');
  pruefeGleich(execFileSync('bash', [path.join(wurzel, 'auswertung/komponenten/spielen.sh'), '--ki', 'Z0'], {env: {...process.env, ARME: path.join(wurzel, 'auswertung/komponenten/arme-z.sh')}, encoding: 'utf8'}).trim(),
    'mctsFixedSims=120,resignEnabled=0,netzZugKontext=0', 'spielen.sh --ki Z0');
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/netz-zugkontext.yml'), 'utf8');
  pruefe(/SEED: '241'/.test(w) && /SEED_KONTROLLE: '226'/.test(w) && /SEED_M2: '20262801'/.test(w) && /VORGABE: '0'/.test(w), 'Seeds und Vorgabe');
  pruefe(/DUELL_ZUSATZ: '--netz-protokoll'/.test(w) && /HARNESS_ZUSATZ: '--netz-protokoll'/.test(w), 'Protokoll an im Duell und im Selbstspiel');
  pruefe(/arm: \[D, Z0\]/.test(w) && /von: \[1, 31, 61, 91, 121, 151, 181, 211, 241, 271, 301, 331, 361, 391, 421, 451\]/.test(w) && /von: \[1, 61, 121, 181, 241, 301, 361, 421\]/.test(w), 'Teile je Gegner');
  pruefe(/bericht\.js stand --commit "\$GITHUB_SHA"/.test(w) && /\|\| status=\$\?/.test(w), 'Bericht mit Commit, Exit abgefangen');
  pruefe(!/ubuntu-latest/.test(w), 'Runner gepinnt');
  pruefeGleich((w.match(/node auswertung\/netz-zugkontext\/meta\.js/g) || []).length, 4, 'Kennung in allen vier Spieljobs');
});

laufeTests('netzZugKontext-Messung: Protokoll, Duell, Bericht').then(ok => process.exit(ok ? 0 : 1));
