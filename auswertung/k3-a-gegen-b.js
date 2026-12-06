// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3: A gegen B ab Zug 100 (docs/k3-a-gegen-b-vorabfestlegung.md).
   Je archivierte Stellung zwei Fortsetzungen: t = 0 mit den ursprünglichen Rollen (Seite von B mit 5200, Seite von A
   mit 2600), t = 1 mit getauschten. Engine von 98aa1ad, über ihren SHA-256 gebunden.

   lauf ORDNER GRUPPE HTML      Gruppe 0…614: Stellungen 2·GRUPPE und 2·GRUPPE+1, je t = 0 und 1 (vier Partien)
   kontrolle ORDNER HTML        Block 0, Paar 1 mit 2600 gegen 2600 und den alten Seeds (Kontrolle §6)
   bericht ORDNER [--aus DIR] [--commit SHA] [--kontrolle-alt DATEI] [--fortsetzung-alt DIR]
                                Gültigkeit §6, Endpunkt §4; schreibt bericht.md und ergebnis.json, Exit 1 bei KEIN URTEIL */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const K = require('./k3-zug100');
const {vorzeichenP} = require('./messung-zusatz');
const {clopperPearson, gepaart} = require('./kandidaten-orakel/haupt-bericht');

const ROOT = path.resolve(__dirname, '..');
const KONFIG = Object.freeze({hoch: 5200, niedrig: 2600, limit: 600});
const STELLUNGEN = K.BLOECKE * 10, GRUPPEN = STELLUNGEN / 2, SEED0 = 28120000;
const LIMIT_STELLUNGEN = Math.floor(STELLUNGEN * 0.05);   /* mehr als 61 Stellungen am Zuglimit: ungültig (§6.5) */
const hash = data => createHash('sha256').update(data).digest('hex');
function pruefe(ok, grund) { if (!ok) throw new Error(grund); }

/* §2: Seed je Stellung und t, injektiv, 28120000 bis 28122459 */
function seed(p, t) { return SEED0 + (p.seed - K.ERSTER) * 20 + (p.nr - 1) * 2 + t; }
/* §2: t = 0 gibt der Seite von B das hohe Budget, t = 1 der Seite von A */
function rollen(p, t, konfig = KONFIG) {
  const hochSchwarz = (t === 0) === (p.armSchwarz === 'B');
  return {simsSchwarz: hochSchwarz ? konfig.hoch : konfig.niedrig,
    simsWeiss: hochSchwarz ? konfig.niedrig : konfig.hoch, hochSchwarz};
}
function spiele(p, t, html, tmp, konfig = KONFIG) {
  const r = rollen(p, t, konfig);
  const start = path.join(tmp, 'start.json'), ende = path.join(tmp, 'ende.json');
  fs.writeFileSync(start, JSON.stringify(p));
  fs.rmSync(ende, {force: true});
  const t0 = Date.now();
  execFileSync(process.execPath, [path.join(ROOT, 'ab-harness.js'), '--html', html,
    '--k3-praefix', start, '--k3-rollen', '--games', '1',
    '--A', 'mctsFixedSims=' + r.simsSchwarz + ',resignEnabled=0',
    '--B', 'mctsFixedSims=' + r.simsWeiss + ',resignEnabled=0', '--komi', '7.5',
    '--maxmoves', String(konfig.limit), '--seed', String(seed(p, t)), '--json', ende],
    {stdio: ['ignore', 'ignore', 'inherit']});
  return {t, dauerMs: Date.now() - t0, ergebnis: JSON.parse(fs.readFileSync(ende))};
}
/* §6.1 und §6.4: Zuordnung, Budgets und Endstand; Rückgabe v aus Sicht der Seite mit dem hohen Budget (§3) */
function wert(p, t, r, konfig = KONFIG) {
  const soll = rollen(p, t, konfig);
  pruefe(r && r.seed === p.seed && r.nr === p.nr && r.armSchwarz === p.armSchwarz && r.brett === p.brett
    && r.folgeSeed === seed(p, t), 'Stellung, t oder Seed verwechselt (Seed ' + p.seed + ', Nr. ' + p.nr + ', t ' + t + ')');
  pruefe(r.simsSchwarz === soll.simsSchwarz && r.simsWeiss === soll.simsWeiss && !('sims' in r),
    'Budgetzuordnung (Seed ' + p.seed + ', Nr. ' + p.nr + ', t ' + t + ')');
  pruefe(r.komi === 7.5 && r.zuglimit === konfig.limit && Number.isInteger(r.zuege) && r.zuege > 100
    && r.zuege <= konfig.limit, 'Messkonfiguration oder Zugzahl (Seed ' + p.seed + ', Nr. ' + p.nr + ', t ' + t + ')');
  pruefe(Number.isInteger(r.schwarz) && r.schwarz >= 0 && r.schwarz <= 361 && Number.isInteger(r.weiss - 7.5)
    && r.weiss >= 7.5 && r.schwarz + r.weiss <= 368.5, 'Endstand (Seed ' + p.seed + ', Nr. ' + p.nr + ', t ' + t + ')');
  return (r.schwarz - r.weiss) * (soll.hochSchwarz ? 1 : -1);
}

/* §4: Urteil über das Mittel der Blockmittel, Vorzeichentest beschreibend */
function auswerten(blockmittel) {
  const g = gepaart(blockmittel, 0.05);
  let urteil = 'Ein mittlerer Punktunterschied ab Zug 100 ist nicht nachgewiesen.';
  const betrag = fmt(Math.abs(g.mittel), 2) + ' Punkte je Partie [' + fmt(g.lo, 2) + '; ' + fmt(g.hi, 2) + ']';
  if (g.hi < 0) urteil = 'Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel weniger Punkte als die mit 2600, um '
    + betrag + ' (unter dieser Fortsetzung).';
  else if (g.lo > 0) urteil = 'Ab Zug 100 erzielte die Suche mit 5200 Simulationen im Mittel mehr Punkte als die mit 2600, um '
    + betrag + ' (unter dieser Fortsetzung).';
  const pos = blockmittel.filter(x => x > 0).length, neg = blockmittel.filter(x => x < 0).length;
  const pV = vorzeichenP(pos, neg);
  let satz = null;
  if (pV < 0.05 && neg > pos) satz = 'In einer signifikanten Mehrheit der nichtneutralen Seedblöcke erzielte die Suche mit 5200 Simulationen weniger Punkte.';
  else if (pV < 0.05 && pos > neg) satz = 'In einer signifikanten Mehrheit der nichtneutralen Seedblöcke erzielte die Suche mit 5200 Simulationen mehr Punkte.';
  return {bloecke: blockmittel.length, mittel: g.mittel, sd: g.sd, t: g.t, p: g.p, ci95: [g.lo, g.hi], urteil,
    vorzeichen: {pos, neg, gleich: blockmittel.length - pos - neg, p: pV,
      anteilNegativ95: pos + neg ? clopperPearson(neg, pos + neg, 0.05) : null, satz}};
}

function fmt(x, d = 2) { return Number.isFinite(x) ? x.toFixed(d).replace('.', ',').replace(/^-/, '−') : '–'; }
function pz(x) { return x * 100; }
function lies(datei) { return JSON.parse(fs.readFileSync(datei, 'utf8')); }

/* Alte Fortsetzung mit gleichem Budget je Block (Format von auswertung/k3-zug100.js) */
function alteFortsetzung(dir, b) {
  const basis = path.join(dir, 'block-' + b);
  if (fs.existsSync(basis + '.json')) return lies(basis + '.json');
  return Array.from({length: 5}, (_, i) => lies(basis + '-paar-' + (i + 1) + '.json')).flat();
}

function bericht(ordner, opt = {}) {
  const alle = K.praefixe();
  const gruende = [], werte = [];   /* werte[i] = {v: [v0, v1], zuege: [..], dauer: [..], hochSchwarz: [..]} */
  const commits = new Set();
  for (let g = 0; g < GRUPPEN; g++) {
    const datei = path.join(ordner, 'gruppe-' + g + '.json');
    try {
      pruefe(fs.existsSync(datei), 'Gruppe ' + g + ' fehlt');
      const daten = lies(datei);
      pruefe(Array.isArray(daten) && daten.length === 4, 'Gruppe ' + g + ': nicht genau vier Partien');
      for (let k = 0; k < 4; k++) {
        const i = 2 * g + (k >> 1), t = k & 1, d = daten[k], p = alle[i];
        pruefe(d && d.stellung === i && d.t === t, 'Gruppe ' + g + ': Reihenfolge oder Zuordnung');
        pruefe(d.engine === (opt.engine || K.ENGINE), 'Gruppe ' + g + ': falsche Engine-Datei');   /* opt.engine: k3-wiederholung */
        commits.add(String(d.commit));
        /* Der Workflow bindet die drei Teil-Läufe an den Commit des Berichts; jede Partie muss ihn tragen */
        pruefe(!opt.commit || d.commit === opt.commit, 'Gruppe ' + g + ': Commit ' + d.commit + ' statt ' + opt.commit);
        const v = wert(p, t, d.ergebnis);
        const w = werte[i] || (werte[i] = {v: [], zuege: [], dauer: [], hochSchwarz: []});
        w.v[t] = v; w.zuege[t] = d.ergebnis.zuege; w.dauer[t] = d.dauerMs;
        w.hochSchwarz[t] = rollen(p, t).hochSchwarz;
      }
    } catch (e) { gruende.push(e.message); }
  }
  /* Vom Workflow beim Einsammeln: Gruppen, die in mehr als einem Lauf vorkommen (§6.1), und die Läufe selbst */
  const doppelt = path.join(ordner, 'doppelt.txt');
  if (fs.existsSync(doppelt))
    fs.readFileSync(doppelt, 'utf8').split('\n').filter(Boolean).forEach(n => gruende.push(n + ' doppelt (mehr als ein Lauf)'));
  const laeufeDatei = path.join(ordner, 'laeufe.tsv');
  const laeufe = fs.existsSync(laeufeDatei) ? fs.readFileSync(laeufeDatei, 'utf8').split('\n').filter(Boolean)
    .map(z => { const [id, versuch, titel] = z.split('\t'); return {id, versuch: Number(versuch), titel}; }) : [];
  const amLimit = werte.filter(w => w && w.zuege.some(z => z === KONFIG.limit)).length;
  if (amLimit > LIMIT_STELLUNGEN)
    gruende.push(amLimit + ' Stellungen mit einer Partie am Zuglimit, erlaubt sind höchstens ' + LIMIT_STELLUNGEN);
  const erg = {gueltig: gruende.length === 0, gruende, stellungen: STELLUNGEN, partien: 2 * STELLUNGEN,
    commits: [...commits].sort(), engine: opt.engine || K.ENGINE, laeufe};

  /* Kontrolle (beschreibend): heutiger Harness gegen die frühere Fortsetzung, Block 0, Paar 1 */
  const kDatei = path.join(ordner, 'kontrolle.json');
  if (fs.existsSync(kDatei) && opt.kontrolleAlt && fs.existsSync(opt.kontrolleAlt)) {
    const neu = lies(kDatei), alt = lies(opt.kontrolleAlt), abweichend = [];
    for (let j = 0; j < Math.max(neu.length, alt.length); j++)
      if (JSON.stringify(neu[j]) !== JSON.stringify(alt[j])) abweichend.push({j, neu: neu[j] || null, alt: alt[j] || null});
    erg.kontrolle = {partien: alt.length, gleich: alt.length - abweichend.length, abweichend};
  } else erg.kontrolle = null;

  if (!erg.gueltig) return erg;

  const e = werte.map(w => (w.v[0] + w.v[1]) / 2);
  const blockmittel = Array.from({length: K.BLOECKE}, (_, b) => e.slice(b * 10, b * 10 + 10).reduce((x, y) => x + y, 0) / 10);
  Object.assign(erg, auswerten(blockmittel));

  /* Beschreibend */
  const v = werte.flatMap(w => [0, 1].map(t => ({v: w.v[t], t, schwarz: w.hochSchwarz[t], zuege: w.zuege[t], dauer: w.dauer[t]})));
  const siege = arr => { const k = arr.filter(x => x.v > 0).length; return {siege: k, partien: arr.length,
    anteil: k / arr.length, ci95: clopperPearson(k, arr.length, 0.05)}; };
  const mittel = arr => arr.reduce((x, y) => x + y, 0) / arr.length;
  let beide = 0, keine = 0;
  werte.forEach(w => { const s = w.v.filter(x => x > 0).length; if (s === 2) beide++; else if (s === 0) keine++; });
  erg.siege = {gesamt: siege(v), hochSchwarz: siege(v.filter(x => x.schwarz)), hochWeiss: siege(v.filter(x => !x.schwarz)),
    t0: siege(v.filter(x => x.t === 0)), t1: siege(v.filter(x => x.t === 1)),
    paare: {beide, keine, geteilt: STELLUNGEN - beide - keine, mcnemarP: vorzeichenP(beide, keine)}};
  erg.punkteJeFarbe = {hochSchwarz: mittel(v.filter(x => x.schwarz).map(x => x.v)),
    hochWeiss: mittel(v.filter(x => !x.schwarz).map(x => x.v))};
  erg.laenge = {mittel: mittel(v.map(x => x.zuege)), amLimitPartien: v.filter(x => x.zuege === KONFIG.limit).length,
    amLimitStellungen: amLimit, dauerMinuten: mittel(v.map(x => x.dauer)) / 60000};

  /* Anschluss an die Fortsetzung mit gleichem Budget (beschreibend): t = 0 aus Sicht der Seite von B gegen den alten Wert */
  if (opt.fortsetzungAlt && fs.existsSync(opt.fortsetzungAlt)) {
    try {
      const diffB = [];
      for (let b = 0; b < K.BLOECKE; b++) {
        const alt = alteFortsetzung(opt.fortsetzungAlt, b);
        pruefe(Array.isArray(alt) && alt.length === 10, 'alte Fortsetzung, Block ' + b);
        let s = 0;
        for (let j = 0; j < 10; j++) s += werte[b * 10 + j].v[0] - K.wert(alle[b * 10 + j], alt[j]);
        diffB.push(s / 10);
      }
      const g = gepaart(diffB, 0.05);
      erg.anschluss = {bloecke: diffB.length, mittel: g.mittel, ci95: [g.lo, g.hi], p: g.p};
    } catch (err) { erg.anschluss = {fehler: err.message}; }
  } else erg.anschluss = null;
  return erg;
}

function berichtMd(erg) {
  const z = [];
  z.push('# K3: A gegen B ab Zug 100', '',
    'Vorabfestlegung: docs/k3-a-gegen-b-vorabfestlegung.md. Engine `' + erg.engine.slice(0, 12) + '…` (98aa1ad). '
    + 'Harness-Commits: ' + erg.commits.map(c => '`' + c + '`').join(', ') + '.', '');
  if (!erg.gueltig) {
    z.push('## KEIN URTEIL', '', ...erg.gruende.slice(0, 50).map(g => '- ' + g));
    if (erg.gruende.length > 50) z.push('- … und ' + (erg.gruende.length - 50) + ' weitere');
  } else {
    z.push('## Urteil', '', erg.urteil, '',
      '## Hauptwert: Mittel der Blockmittel (95-%-t-Intervall, zweiseitig)', '',
      '| Blöcke | Mittel (Punkte je Partie, Sicht 5200) | 95-%-Intervall | SD der Blockmittel | t | p |',
      '|---:|---:|---|---:|---:|---:|',
      '| ' + erg.bloecke + ' | ' + fmt(erg.mittel) + ' | [' + fmt(erg.ci95[0]) + '; ' + fmt(erg.ci95[1]) + '] | '
      + fmt(erg.sd) + ' | ' + fmt(erg.t) + ' | ' + fmt(erg.p, 4) + ' |', '',
      '## Beschreibend', '',
      '**Vorzeichen der Blöcke:** ' + erg.vorzeichen.neg + ' negativ, ' + erg.vorzeichen.pos + ' positiv, '
      + erg.vorzeichen.gleich + ' null; exakter Vorzeichentest p ' + fmt(erg.vorzeichen.p, 4)
      /* Anteil der negativen unter den nichtneutralen Blöcken, dahinter sein 95-%-Intervall (Clopper-Pearson) */
      + (erg.vorzeichen.anteilNegativ95 ? ', Anteil negativ ' + fmt(pz(erg.vorzeichen.neg / (erg.vorzeichen.neg + erg.vorzeichen.pos)), 1)
        + ' % [' + fmt(pz(erg.vorzeichen.anteilNegativ95[0]), 1) + ' %; '
        + fmt(pz(erg.vorzeichen.anteilNegativ95[1]), 1) + ' %] (95 %)' : '') + '.'
      + (erg.vorzeichen.satz ? ' ' + erg.vorzeichen.satz : '') + ' Kein Urteil über das Mittel.', '',
      '| Siege von 5200 | Siege | Partien | Anteil (95 %) |', '|---|---:|---:|---|');
    for (const [name, s] of [['gesamt', erg.siege.gesamt], ['5200 Schwarz', erg.siege.hochSchwarz],
      ['5200 Weiß', erg.siege.hochWeiss], ['t = 0 (Seite von B mit 5200)', erg.siege.t0], ['t = 1 (Seite von A mit 5200)', erg.siege.t1]])
      z.push('| ' + name + ' | ' + s.siege + ' | ' + s.partien + ' | ' + fmt(pz(s.anteil), 1) + ' % ['
        + fmt(pz(s.ci95[0]), 1) + ' %; ' + fmt(pz(s.ci95[1]), 1) + ' %] |');
    const pa = erg.siege.paare;
    z.push('', '**Paare je Stellung:** 5200 gewinnt beide ' + pa.beide + ', 2600 gewinnt beide ' + pa.keine + ', geteilt '
      + pa.geteilt + '; exakter McNemar p ' + fmt(pa.mcnemarP, 4) + ' (nur beschreibend, Stellungen eines Blocks gelten nicht als unabhängig).', '',
      '**Punkte je Farbe (Sicht 5200):** als Schwarz ' + fmt(erg.punkteJeFarbe.hochSchwarz) + ', als Weiß '
      + fmt(erg.punkteJeFarbe.hochWeiss) + '.', '',
      '**Länge und Dauer:** im Mittel ' + fmt(erg.laenge.mittel, 1) + ' Züge, ' + erg.laenge.amLimitPartien
      + ' Partien in ' + erg.laenge.amLimitStellungen + ' Stellungen am Zuglimit, ' + fmt(erg.laenge.dauerMinuten, 2)
      + ' Minuten je Partie.', '');
    if (erg.anschluss && !erg.anschluss.fehler)
      z.push('**Anschluss an die Fortsetzung mit gleichem Budget:** Seite von B mit 5200 statt 2600 (t = 0 gegen '
        + 'docs/daten/k3-fortsetzung), Mittel der Blockmittel ' + fmt(erg.anschluss.mittel) + ' Punkte ['
        + fmt(erg.anschluss.ci95[0]) + '; ' + fmt(erg.anschluss.ci95[1]) + '] (95 %, t), andere Seeds und anderer Harness-Stand.', '');
    else z.push('**Anschluss an die Fortsetzung mit gleichem Budget:** ' + (erg.anschluss ? 'nicht berechnet: ' + erg.anschluss.fehler : 'nicht berechnet') + '.', '');
  }
  if (erg.laeufe && erg.laeufe.length)
    z.push('## Läufe', '', ...erg.laeufe.map(l => '- ' + l.id + (l.titel ? ' (' + l.titel + ')' : '')
      + (l.versuch > 1 ? ', Versuch ' + l.versuch + ' (wiederholt)' : '')), '');
  z.push('## Kontrolle (beschreibend)', '');
  if (!erg.kontrolle) z.push('Nicht gelaufen oder Vergleichsdatei fehlt.');
  else z.push('Block 0, Paar 1 mit 2600 gegen 2600 und den alten Seeds: ' + erg.kontrolle.gleich + ' von '
    + erg.kontrolle.partien + ' Fortsetzungen gleich mit `docs/daten/k3-fortsetzung` (`daten/block-0-paar-1.json`).'
    + (erg.kontrolle.abweichend.length ? ' Abweichend: ' + JSON.stringify(erg.kontrolle.abweichend) : ''));
  return z.join('\n') + '\n';
}

function main() {
  const [modus, ordner, ...rest] = process.argv.slice(2);
  if (modus === 'lauf' || modus === 'kontrolle') {
    const html = modus === 'lauf' ? rest[1] : rest[0];
    pruefe(hash(fs.readFileSync(html)) === K.ENGINE, 'Falsche Engine-Datei');
    const alle = K.praefixe();
    fs.mkdirSync(ordner, {recursive: true});
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-a-gegen-b-'));
    const commit = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8'}).trim();
    try {
      if (modus === 'kontrolle') {
        const spiele = [0, 1].map(i => K.fortsetzung(alle[i], html, tmp, KONFIG.niedrig, KONFIG.limit));
        fs.writeFileSync(path.join(ordner, 'kontrolle.json'), JSON.stringify(spiele) + '\n');
        return;
      }
      const g = Number(rest[0]);
      pruefe(/^(0|[1-9][0-9]*)$/.test(rest[0]) && g < GRUPPEN, 'Gruppennummer');
      const daten = [];
      for (const i of [2 * g, 2 * g + 1]) for (const t of [0, 1]) {
        const d = spiele(alle[i], t, html, tmp);
        wert(alle[i], t, d.ergebnis);
        daten.push({stellung: i, t, engine: K.ENGINE, commit, dauerMs: d.dauerMs, ergebnis: d.ergebnis});
      }
      fs.writeFileSync(path.join(ordner, 'gruppe-' + g + '.json'), JSON.stringify(daten) + '\n');
    } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
  } else if (modus === 'bericht') {
    const opt = {};
    for (let i = 0; i < rest.length; i += 2) {
      if (rest[i] === '--aus') opt.aus = rest[i + 1];
      else if (rest[i] === '--kontrolle-alt') opt.kontrolleAlt = rest[i + 1];
      else if (rest[i] === '--commit') opt.commit = rest[i + 1];
      else if (rest[i] === '--fortsetzung-alt') opt.fortsetzungAlt = rest[i + 1];
      else throw new Error('Unbekannte Option ' + rest[i]);
    }
    const erg = bericht(ordner, opt), aus = opt.aus || ordner;
    fs.mkdirSync(aus, {recursive: true});
    fs.writeFileSync(path.join(aus, 'ergebnis.json'), JSON.stringify(erg, null, 1) + '\n');
    const md = berichtMd(erg);
    fs.writeFileSync(path.join(aus, 'bericht.md'), md);
    process.stdout.write(md);
    if (!erg.gueltig) process.exitCode = 1;
  } else throw new Error('lauf ORDNER GRUPPE HTML · kontrolle ORDNER HTML · bericht ORDNER [--aus DIR] [--commit SHA] [--kontrolle-alt DATEI] [--fortsetzung-alt DIR]');
}
if (require.main === module) {
  try { main(); } catch (e) { console.error('KEIN URTEIL: ' + e.message); process.exitCode = 1; }
}
module.exports = {seed, rollen, spiele, wert, auswerten, bericht, berichtMd, KONFIG, GRUPPEN, LIMIT_STELLUNGEN};
