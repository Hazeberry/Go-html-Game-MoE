// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Umsetzung von Stufe 2 der Musteranker-Messung (docs/muster-anker-pass-vorabfestlegung.md, Nachtrag „Festlegung von
   Stufe 2“):

   Duell gegen die GTP-Attrappe (passt ab ihrem 42. Zug)
     1. D und A1 spielen bis zur ersten Musterwertung mit verschiedenen Ankern gleich; jedes „verschieden“ folgt auf
        einen echten Gegnerpass; die Musterprotokolle sind bis zum ersten verschiedenen Zug gleich.
   Bericht an Attrappen der Rohdaten
     2. Gültiger Lauf: McNemar, Clopper-Pearson, Urteil (16 zu 4 für A1 gegen GNU Go, 10 zu 10, 4 zu 16).
     3. Ungültig (KEIN URTEIL, Exit 1): fehlender Teil, falscher Commit, andere Engine-Blöcke, falsche Partienummern
        im Teil, Probe verletzt (früherer Unterschied, Protokolle, Endstand), „verschieden“ ohne Gegnerpass, fehlendes
        Protokoll, mehr als 5 % Ausfall, Selbstspiel und Kontrolle unter Regel 1.
     4. Kontrolle gegen ein Archiv; abgebrochene Partie fällt samt Partner heraus.
     5. Workflow und Arme wie festgelegt.

   Aufruf:  node tests/muster-anker-stufe2.js */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const {execFileSync, spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests} = require('./rahmen');
const B = require('../auswertung/muster-anker-stufe2.js');
const {ersterZug} = require('../auswertung/netz-zugkontext/bericht.js');

const wurzel = path.join(__dirname, '..');
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'muster-anker-stufe2-'));

/* ───── Duell gegen die GTP-Attrappe ───── */
const attrappe = path.join(ordner, 'attrappe');
fs.writeFileSync(attrappe, `#!/bin/sh\nexec "${process.execPath}" "${path.join(__dirname, 'gtp-attrappe.js')}" "$@"\n`, {mode: 0o755});
function duell(ki) {
  const aus = path.join(ordner, `duell-${Math.random().toString(36).slice(2)}.jsonl`);
  execFileSync(process.execPath, [path.join(wurzel, 'gnugo-duell.js'), '--gnugo', attrappe, '--partien', '1', '--seed', '5',
    '--stufe', '1', '--vorgabe', '0', '--maxzuege', '110', '--gnugo-aufgabe', '0', '--ki', ki, '--muster-anker-protokoll',
    '--roh', aus], {env: {...process.env, ATTRAPPE_PASS_AB: '42'}, stdio: 'pipe', timeout: 300000});
  return JSON.parse(fs.readFileSync(aus, 'utf8').trim());
}

test('Duell: D und A1 gleich bis zur ersten Musterwertung mit verschiedenen Ankern, die auf einen Gegnerpass folgt', () => {
  const a = duell('mctsFixedSims=20,resignEnabled=0'), b = duell('mctsFixedSims=20,resignEnabled=0,musterAnkerPass=1');
  pruefe(Array.isArray(a.musterAnkerProtokoll) && a.musterAnkerProtokoll.length > 0, `Protokoll im Datensatz (${(a.musterAnkerProtokoll || []).length} Einträge)`);
  const e = a.musterAnkerProtokoll.find(x => x.v === 1), kz = ersterZug(a, b);
  pruefe(e, 'Vorbedingung: ein „verschieden“ (die Attrappe passt ab ihrem 42. Zug)');
  for (const r of [a, b]) pruefe(r.musterAnkerProtokoll.filter(x => x.v === 1).every(x => B.nachGegnerpass(r, x.mc)), 'jedes „verschieden“ nach einem echten Gegnerpass');
  pruefe(kz === null || kz >= e.mc, `erster verschiedener Zug ${kz} nicht vor dem ersten „verschieden“ ${e.mc}`);
  const bis = kz === null ? Infinity : kz, k = x => `${x.mc}/${x.f}/${x.v}`;
  pruefeGleich(a.musterAnkerProtokoll.filter(x => x.mc <= bis).map(k).join(), b.musterAnkerProtokoll.filter(x => x.mc <= bis).map(k).join(), 'Protokolle bis dahin gleich');
  pruefeGleich(JSON.stringify(a.zuege.slice(0, e.mc)), JSON.stringify(b.zuege.slice(0, e.mc)), 'Zugfolgen bis dahin gleich');
});

/* ───── Bericht an Attrappen der Rohdaten ───── */
const COMMIT = 'a'.repeat(40), BLOECKE = {'shared-go-logic': 'x', 'worker-ai': 'y', 'policy-net': 'z'};
/* Eine Partie: KI-Farbe nach Nummer, 100 Züge; der Gegner passt ab Zug 89 an jedem seiner Züge. Das Musterprotokoll
   hat einen Eintrag je KI-Zug, „verschieden“ nach einem Gegnerpass. */
function partie(arm, nr, {gewonnen = false, endstand = -5, abweichungAb = null, seed = B.SEED} = {}) {
  const wir = nr % 2 === 0 ? 'S' : 'W', zuege = [];
  for (let mc = 0; mc < 100; mc++) {
    const amZug = mc % 2 === 0 ? 'S' : 'W';
    zuege.push(amZug !== wir && mc >= 89 ? 'pass' : `P${mc}`);
  }
  /* A1 weicht am ersten eigenen Zug ab abweichungAb ab */
  if (abweichungAb !== null && arm === 'A1') { let k = abweichungAb; if ((k % 2 === 0 ? 'S' : 'W') !== wir) k++; zuege[k] = 'X' + k; }
  const f = wir === 'S' ? 1 : 2, prot = [];
  for (let mc = 0; mc < 100; mc++) if ((mc % 2 === 0 ? 'S' : 'W') === wir) prot.push({mc, f, v: mc >= 1 && zuege[mc - 1] === 'pass' ? 1 : 0});
  return {nr, seed: seed * 100000 + nr, ki: B.KI[arm], wirFarbe: wir, beginnt: 'S', vorgabe: 0, komi: 7.5, gewonnen, endstand,
          zuegeAnzahl: 100, musterAnkerProtokoll: prot, zuege};
}
/* Partie am Zuglimit, wie gnugo-duell.js sie schreibt: 600 Züge, gewonnen null */
const amLimit = r => { while (r.zuege.length < 600) r.zuege.push(`Q${r.zuege.length}`); r.zuegeAnzahl = 600; r.gewonnen = null; };
const fuego = r => ({...r, gegner: {name: 'fuego', spiele: 100, schiedsrichterStufe: 1}});
/* d1 Paare, in denen A1 gewinnt und D verliert, d0 umgekehrt, gegen GNU Go; sonst gleiche Partien. */
function lauf(name, {d1 = 0, d0 = 0, aendern = () => {}} = {}) {
  const d = path.join(ordner, name); fs.mkdirSync(d);
  for (const o of Object.keys(B.GEGNER)) for (const arm of B.ARME) {
    const {teile, je} = B.GEGNER[o];
    for (let k = 0; k < teile; k++) {
      const von = 1 + k * je, zeilen = [];
      for (let nr = von; nr < von + je; nr++) {
        let opt = {};
        if (o === 'g' && nr <= d1) opt = {gewonnen: arm === 'A1', endstand: arm === 'A1' ? 3 : -3, abweichungAb: 90};
        else if (o === 'g' && nr <= d1 + d0) opt = {gewonnen: arm === 'D', endstand: arm === 'D' ? 3 : -3, abweichungAb: 90};
        const p = partie(arm, nr, opt);
        zeilen.push(o === 'f' ? fuego(p) : p);
      }
      aendern(o, arm, zeilen);
      fs.writeFileSync(path.join(d, `${o}-${arm}-${von}.jsonl`), zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
      fs.writeFileSync(path.join(d, `meta-${o}-${arm}-${von}.json`), JSON.stringify({teil: `${o}-${arm}-${von}`, commit: COMMIT, bloecke: BLOECKE}));
    }
  }
  for (let t = 1; t <= 12; t++) {
    const partien = Array.from({length: 30}, (_, i) => ({partie: i + 1, sieger: i % 2 ? 'A' : 'B'}));
    const konfig = {A: B.SELBST_A, B: B.SELBST_B, komi: 7.5, seed: B.SEED_M2 + t - 1, modus: 'standard', commit: COMMIT, abgeschlossen: true};
    fs.writeFileSync(path.join(d, `m2-A1-${t}.json`), JSON.stringify({partien, konfig}));
    fs.writeFileSync(path.join(d, `meta-m2-A1-${t}.json`), JSON.stringify({teil: `m2-A1-${t}`, commit: COMMIT, bloecke: BLOECKE}));
  }
  const kontrolle = Array.from({length: 20}, (_, i) => partie('D', i + 1, {seed: B.SEED_KONTROLLE}));
  fs.writeFileSync(path.join(d, 'kontrolle-g.jsonl'), kontrolle.map(z => JSON.stringify(z)).join('\n') + '\n');
  fs.writeFileSync(path.join(d, 'meta-kontrolle-g.json'), JSON.stringify({teil: 'kontrolle-g', commit: COMMIT, bloecke: BLOECKE}));
  return d;
}
const bericht = (d, archiv = null) => B.bewerte(d, COMMIT, archiv);

test('Bericht, gültig: 16 zu 4 für A1 gegen GNU Go belegt, 10 zu 10 keine Wirkung, 4 zu 16 kostet', () => {
  const e = bericht(lauf('gueltig', {d1: 16, d0: 4}));
  pruefeGleich(e.gruende.join(' | '), '', 'keine Gründe');
  pruefe(e.gueltig, 'gültig');
  pruefeGleich(`${e.je.g.d1}/${e.je.g.d0}/${e.je.g.paare}`, '16/4/480', 'diskordante Paare gegen GNU Go');
  pruefe(Math.abs(e.je.g.mcnemar.p - 0.011818) < 1e-5, `p ${e.je.g.mcnemar.p}`);
  pruefe(e.je.g.mcnemar.ci[0] > 0.5 && e.je.g.mcnemar.ci[1] < 1, `Intervall ${e.je.g.mcnemar.ci}`);
  pruefe(/stärker“ gegen GNU Go belegt/.test(e.urteil), 'Urteil: ' + e.urteil);
  pruefeGleich(`${e.je.g.mitGegnerpass}/${e.je.g.mitVerschieden}/${e.je.g.mitZug}`, '480/480/20', 'erste Unterschiede');
  pruefe(e.je.g.endstand.mittel > 0, 'Endstand A1 − D positiv');
  let x = bericht(lauf('neutral', {d1: 10, d0: 10}));
  pruefe(x.gueltig && /Keine Wirkung nachgewiesen/.test(x.urteil), 'Urteil: ' + x.urteil);
  x = bericht(lauf('kostet', {d1: 4, d0: 16}));
  pruefe(x.gueltig && /kostet Spielstärke“ \(gegen GNU Go\)\. Der Default bleibt 0/.test(x.urteil), 'Urteil: ' + x.urteil);
  const s = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/muster-anker-stufe2.js'), path.join(ordner, 'gueltig'), '--commit', COMMIT,
    '--aus', path.join(ordner, 'gueltig-aus')], {encoding: 'utf8'});
  pruefeGleich(s.status, 0, 'Exit 0');
  pruefe(/## Urteil/.test(s.stdout) && fs.existsSync(path.join(ordner, 'gueltig-aus', 'ergebnis.json')), 'Bericht und ergebnis.json');
});

test('Bericht, ungültig: Teile, Nummern, Probe, Gegnerpass, Protokoll, Ausfall, Selbstspiel, Kontrolle', () => {
  const faelle = [
    ['fehlt', {}, d => fs.unlinkSync(path.join(d, 'g-A1-31.jsonl')), /Regel 1: Teil g-A1-31 fehlt/],
    ['commit', {}, d => fs.writeFileSync(path.join(d, 'meta-f-D-1.json'), JSON.stringify({teil: 'f-D-1', commit: 'b'.repeat(40), bloecke: BLOECKE})), /Regel 1: Teil f-D-1 trägt Commit/],
    ['bloecke', {}, d => fs.writeFileSync(path.join(d, 'meta-f-D-61.json'), JSON.stringify({teil: 'f-D-61', commit: COMMIT, bloecke: {...BLOECKE, 'worker-ai': 'q'}})), /andere Engine-Blöcke/],
    ['meta-teil', {}, d => fs.writeFileSync(path.join(d, 'meta-g-D-1.json'), JSON.stringify({teil: 'g-D-31', commit: COMMIT, bloecke: BLOECKE})), /meta-g-D-1\.json nennt Teil g-D-31/],
    /* Gegenprobe aus Stufe 1: eine zweite Kopie von Partie 1 ersetzt Partie 2 */
    ['kopie', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D' && z[0].nr === 1) z[1] = {...z[0]}; }}, null, /Regel 1: Teil g-D-1: Partien nicht genau 1 bis 30/],
    ['seed', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'A1' && z[0].nr === 1) z[3].seed = 24100004; }}, null, /Partie 4: Seed 24100004 statt 24200004/],
    ['ki', {aendern: (o, arm, z) => { if (o === 'f' && arm === 'A1' && z[0].nr === 1) z[0].ki = B.KI.D; }}, null, /Fuego Arm A1 Partie 1: --ki/],
    ['gegner', {aendern: (o, arm, z) => { if (o === 'f' && arm === 'D' && z[0].nr === 61) delete z[0].gegner; }}, null, /Fuego Arm D Partie 61: falscher Gegner/],
    ['probe', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'A1' && z[0].nr === 1) z[2].zuege[84] = 'X84'; }}, null, /Regel 2: GNU Go Partie 3: Zugfolgen unterscheiden sich ab Zug 84/],
    ['endstand', {aendern: (o, arm, z) => { if (o === 'f' && arm === 'A1' && z[0].nr === 61) z[0].endstand = 7; }}, null, /Regel 2: Fuego Partie 61: gleiche Zugfolge, verschiedener Endstand/],
    ['prot', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'A1' && z[0].nr === 1) z[4].musterAnkerProtokoll[3].v = 1; }}, null, /Regel 2: GNU Go Partie 5: Musterprotokolle/],
    ['ohne-pass', {aendern: (o, arm, z) => { if (o === 'g' && z[0].nr === 1) z[1].musterAnkerProtokoll[5].v = 1; }}, null, /Regel 2: GNU Go Partie 2 Arm D: „verschieden“ bei Zug 10 ohne echten Gegnerpass/],
    ['ohne-protokoll', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'A1' && z[0].nr === 31) delete z[0].musterAnkerProtokoll; }}, null, /kein Musterprotokoll/],
    ['limit', {aendern: (o, arm, z) => { if (o === 'g') for (const r of z) if (r.nr <= 25) amLimit(r); }}, null, /Regel 3: GNU Go: 25 von 480/],
    /* Hinweis von Hazeberry: fehlendes gewonnen in Arm D bei zwei gleichen Gewinnpartien zählte als Sieg für A1 */
    ['gewonnen', {d1: 0, aendern: (o, arm, z) => { if (o === 'g' && z[0].nr === 1) { for (const r of z.slice(0, 2)) { r.gewonnen = true; r.endstand = 4; } if (arm === 'D') delete z[1].gewonnen; } }}, null, /Regel 1: GNU Go Arm D Partie 2: gewonnen undefined passt nicht zu Endstand 4/],
    ['gewonnen-falsch', {aendern: (o, arm, z) => { if (o === 'f' && arm === 'A1' && z[0].nr === 1) z[0].gewonnen = true; }}, null, /Regel 1: Fuego Arm A1 Partie 1: gewonnen true passt nicht zu Endstand -5/],
    ['endstand-fehlt', {aendern: (o, arm, z) => { if (o === 'g' && z[0].nr === 61) delete z[0].endstand; }}, null, /Regel 1: GNU Go Arm D Partie 61: kein Endstand/],
    ['zuegeanzahl', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'A1' && z[0].nr === 91) z[0].zuegeAnzahl = 600; }}, null, /Regel 1: GNU Go Arm A1 Partie 91: zuegeAnzahl 600 passt nicht zur Zugfolge \(100\)/],
    ['aufgabe', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'D' && z[0].nr === 121) z[0].aufgabe = 'W'; }}, null, /Regel 1: GNU Go Arm D Partie 121: Aufgabe W/],
  ];
  for (const [name, opt, kaputt, muster] of faelle) {
    const d = lauf('u-' + name, opt); if (kaputt) kaputt(d);
    const e = bericht(d);
    pruefe(!e.gueltig && e.gruende.some(g => muster.test(g)), `${name}: ${e.gruende[0] || 'gültig'}`);
    pruefe(e.urteil === null, `${name}: kein Urteil`);
  }
  const l24 = bericht(lauf('limit24', {aendern: (o, arm, z) => { if (o === 'g') for (const r of z) if (r.nr <= 24) amLimit(r); }}));
  pruefe(l24.gueltig && l24.je.g.ausgefallen === 24 && l24.je.g.paare === 456, '24 Paare am Zuglimit: gültig, ' + (l24.gruende[0] || ''));
  const selbst = (name, aendern) => { const d = lauf(name); const f = path.join(d, 'm2-A1-5.json'); const j = JSON.parse(fs.readFileSync(f, 'utf8')); aendern(j); fs.writeFileSync(f, JSON.stringify(j)); return bericht(d); };
  for (const [name, aendern, muster] of [
    ['s-seed', j => { j.konfig.seed = 20262801; }, /Regel 1: Selbstspiel Teil 5: Seed 20262801 statt 20262905/],
    ['s-arm', j => { j.konfig.B = 'mctsFixedSims=120,resignEnabled=0'; }, /Regel 1: Selbstspiel Teil 5: B /],
    ['s-commit', j => { j.konfig.commit = 'c'.repeat(40); }, /Regel 1: Selbstspiel Teil 5 trägt Commit/],
    ['s-offen', j => { j.konfig.abgeschlossen = false; }, /Regel 1: Selbstspiel Teil 5: nicht abgeschlossen/],
    ['s-partien', j => { j.partien.pop(); }, /Regel 1: Selbstspiel Teil 5: Partien nicht genau/],
  ]) { const x = selbst(name, aendern); pruefe(!x.gueltig && x.gruende.some(g => muster.test(g)), `${name}: ${x.gruende[0] || 'gültig'}`); }
  const dk = lauf('k-seed'), fk = path.join(dk, 'kontrolle-g.jsonl');
  fs.writeFileSync(fk, fs.readFileSync(fk, 'utf8').replace('"seed":24100003', '"seed":24200003'));
  let e = bericht(dk);
  pruefe(!e.gueltig && e.gruende.some(g => /Regel 1: Kontrolle Partie 3: Seed 24200003 statt 24100003/.test(g)), 'Kontrolle: falscher Seed');
  const s = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/muster-anker-stufe2.js'), path.join(ordner, 'u-fehlt'), '--commit', COMMIT], {encoding: 'utf8'});
  pruefeGleich(s.status, 1, 'Exit 1 bei KEIN URTEIL');
  pruefe(/## KEIN URTEIL/.test(s.stdout), 'Bericht sagt KEIN URTEIL');
  const ohne = spawnSync(process.execPath, [path.join(wurzel, 'auswertung/muster-anker-stufe2.js'), path.join(ordner, 'gueltig')], {encoding: 'utf8'});
  pruefeGleich(ohne.status, 2, 'ohne --commit: Aufruffehler');
});

test('Abbruch fällt samt Partner heraus; Kontrolle gegen das Archiv nennt Abweichungen', () => {
  const ab = (arm, nr) => ({nr, stufe: 1, ki: B.KI[arm], abgebrochen: 'GNU Go: genmove B → ? GNU Go beendet (code null, signal SIGSEGV) '});
  let e = bericht(lauf('abbruch', {aendern: (o, arm, z) => { if (o === 'g' && arm === 'A1' && z[0].nr === 391) z[0] = ab(arm, 391); }}));
  pruefe(e.gueltig, 'gültig: ' + (e.gruende[0] || ''));
  pruefeGleich(`${e.je.g.ausgefallen}/${e.je.g.abgebrochen}/${e.je.g.paare}`, '1/1/479', 'ein Paar ausgefallen, 479 ausgewertet');
  pruefe(/Abgebrochen gegen GNU Go/.test(B.bericht(e)), 'der Bericht nennt den Abbruch');
  const d = lauf('kontrolle'), zeilen = fs.readFileSync(path.join(d, 'kontrolle-g.jsonl'), 'utf8').trim().split('\n').map(z => JSON.parse(z));
  const archiv = path.join(ordner, 'archiv-g-D-1.jsonl');
  zeilen[4].zuege[50] = 'Y50';
  fs.writeFileSync(archiv, zeilen.map(z => JSON.stringify(z)).join('\n') + '\n');
  e = bericht(d, archiv);
  pruefe(e.gueltig, 'die Kontrolle ist beschreibend: gültig');
  pruefeGleich(`${e.kontrolle.gleich}/${e.kontrolle.partien}`, '19/20', '19 von 20 gleich');
  pruefe(/Nr\. 5 ab Zug 50/.test(B.bericht(e)), 'der Bericht nennt die Abweichung');
});

test('Workflow und Arme wie festgelegt', () => {
  const arme = fs.readFileSync(path.join(wurzel, 'auswertung/komponenten/arme-ma.sh'), 'utf8');
  pruefe(/ARM_REIHE=\(D A1\)/.test(arme) && /\[D\]=""/.test(arme) && /\[A1\]="musterAnkerPass=1"/.test(arme), 'arme-ma.sh: D und A1');
  pruefeGleich(execFileSync('bash', [path.join(wurzel, 'auswertung/komponenten/spielen.sh'), '--ki', 'A1'], {env: {...process.env, ARME: path.join(wurzel, 'auswertung/komponenten/arme-ma.sh')}, encoding: 'utf8'}).trim(),
    'mctsFixedSims=120,resignEnabled=0,musterAnkerPass=1', 'spielen.sh --ki A1');
  const w = fs.readFileSync(path.join(wurzel, '.github/workflows/muster-anker-stufe2.yml'), 'utf8');
  pruefe(/SEED: '242'/.test(w) && /SEED_KONTROLLE: '241'/.test(w) && /SEED_M2: '20262901'/.test(w) && /VORGABE: '0'/.test(w), 'Seeds und Vorgabe');
  pruefe(/ARME: auswertung\/komponenten\/arme-ma\.sh/.test(w) && /ARME_DATEI: auswertung\/komponenten\/arme-ma\.sh/.test(w), 'Arme im Duell und im Selbstspiel');
  pruefe(/DUELL_ZUSATZ: '--muster-anker-protokoll'/.test(w), 'Musterprotokoll im Duell');
  pruefe(/arm: \[D, A1\]/.test(w) && /von: \[1, 31, 61, 91, 121, 151, 181, 211, 241, 271, 301, 331, 361, 391, 421, 451\]/.test(w) && /von: \[1, 61, 121, 181, 241, 301, 361, 421\]/.test(w), 'Teile je Gegner');
  pruefe(/spielen\.sh g D 1 20 "\$SEED_KONTROLLE"/.test(w), 'Kontrolle: D, Partien 1 bis 20');
  const archiv = path.join(wurzel, 'docs/daten/netz-zugkontext/lauf1/rohdaten.tar.gz');
  pruefeGleich((/ARCHIV_SHA256: ([0-9a-f]{64})/.exec(w) || [])[1], crypto.createHash('sha256').update(fs.readFileSync(archiv)).digest('hex'), 'SHA-256 des Archivs stimmt');
  pruefe(/sha256sum -c -/.test(w) && /--archiv "\$RUNNER_TEMP\/archiv\/stand\/g-D-1\.jsonl"/.test(w), 'Archiv geprüft und an den Bericht übergeben');
  pruefe(/muster-anker-stufe2\.js stand --commit "\$GITHUB_SHA"/.test(w) && /\|\| status=\$\?/.test(w), 'Bericht mit Commit, Exit abgefangen');
  pruefe(/workflow_dispatch:/.test(w) && !/ubuntu-latest/.test(w) && !/Z0|netz-protokoll/.test(w), 'nur manuell, Runner gepinnt, nichts von netzZugKontext übrig');
  pruefeGleich((w.match(/node auswertung\/netz-zugkontext\/meta\.js/g) || []).length, 4, 'Kennung in allen vier Spieljobs');
  pruefe(/ergebnisse\/muster-anker-stufe2-lauf/.test(w) && /docs\/daten\/muster-anker-pass\/stufe2-lauf/.test(w), 'Ergebnisbranch und Ziel');
});

laufeTests('Musteranker Stufe 2: Duell, Bericht, Workflow').then(ok => process.exit(ok ? 0 : 1));
