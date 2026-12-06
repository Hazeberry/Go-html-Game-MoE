// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 1 aus docs/muster-anker-pass-vorabfestlegung.md.
   Aufruf nach Freigabe:
     node auswertung/muster-anker-pass.js <entpacktes stand/> --aus <verzeichnis>               (alles in einem Lauf)
   In GitHub Actions aufgeteilt (Workflow muster-anker-stufe1.yml):
     node auswertung/muster-anker-pass.js <stand/> --teil <g|f>-<von> --commit <sha> --aus <dir>  (ein Teil, teil-<g>-<von>.json)
     node auswertung/muster-anker-pass.js --zusammen <dir> --commit <sha> --aus <dir>             (alle Teile, Bericht)
   Die Wiederholungsprobe nimmt je Teil jede zehnte Stellung; so rechnen beide Wege dieselben Stellungen doppelt. */
'use strict';
const fs = require('fs'), path = require('path');
const {ladeKI} = require('../tests/rahmen');
const {cpIntervall, leseJsonl, mulberry32, vonGtp} = require('./endspiel/passregel-lib');
const {SEED, N, GEGNER, KI} = require('./netz-zugkontext/bericht');
const {bloecke} = require('./netz-zugkontext/meta');

const vonListe = g => Array.from({length: GEGNER[g].teile}, (_, k) => 1 + k * GEGNER[g].je);
const TEILE = Object.keys(GEGNER).flatMap(g => vonListe(g).map(von => `${g}-${von}`));

function leseTeil(ordner, gegner, von) {
  const {je} = GEGNER[gegner], datei = `${gegner}-D-${von}.jsonl`;
  const zeilen = leseJsonl(path.join(ordner, datei));
  const nummern = zeilen.map(p => p.nr).sort((a, b) => a - b);
  if (nummern.length !== je || nummern.some((nr, i) => nr !== von + i))
    throw new Error(`${datei}: Partien ${von} bis ${von + je - 1} fehlen oder sind doppelt/falsch zugeordnet`);
  return zeilen.sort((a, b) => a.nr - b.nr);
}

function lesePartien(ordner, gegner) {
  return vonListe(gegner).flatMap(von => leseTeil(ordner, gegner, von)).sort((a, b) => a.nr - b.nr);
}

function pruefeArmD(p, gegner) {
  const ki = Object.entries(p.ki || {}).sort();
  if (JSON.stringify(ki) !== JSON.stringify(Object.entries(KI.D).sort())) throw new Error('anderer Arm als D');
  const abbruchErwartet = gegner === 'g' && p.nr === 391;
  if (!!p.abgebrochen !== abbruchErwartet) throw new Error('Abbruchstatus weicht vom Archiv ab');
  if (abbruchErwartet) return;
  if (p.seed !== SEED * 100000 + p.nr || p.wirFarbe !== (p.nr % 2 === 0 ? 'S' : 'W')
      || p.beginnt !== 'S' || p.vorgabe !== 0 || p.komi !== 7.5 || p.stufe !== 1)
    throw new Error('Seed, Farben oder Spielbedingungen weichen von Arm D ab');
  if (gegner === 'f' ? p.gegner?.name !== 'fuego' || p.gegner.spiele !== 100 : p.gegner)
    throw new Error('falscher Gegner');
}

function punkt(zug) {
  if (zug === 'pass') return -1;
  if (typeof zug !== 'string' || !/^[A-HJ-T]([1-9]|1[0-9])$/i.test(zug)) throw new Error(`ungültiger Zug: ${zug}`);
  return vonGtp(zug);
}

/* Nur archivierte Züge setzen. Der Callback sieht die Stellung unmittelbar vor der Antwort der KI. */
function passStellungen(E, p, besuche) {
  if (!Array.isArray(p.zuege) || !p.zuege.length || p.zuege.length !== p.zuegeAnzahl || p.zuege.length > 600)
    throw new Error('fehlende oder unvollständige Zugfolge');
  const board = new Uint8Array(E.BOARD_SIZE), caps = {1: 0, 2: 0};
  const hist = new E.Stellungsgeschichte().add(E.computeZobrist(board), board);
  const kiFarbe = p.wirFarbe === 'S' ? 1 : 2;
  let ko = null, lastMove = null, vorher = -1, vorvorher = -1, paesse = 0;
  for (const [mc, zug] of p.zuege.entries()) {
    if (paesse === 2) throw new Error(`Zug ${mc} nach dem Ende durch zwei Pässe`);
    const farbe = mc % 2 + 1, i = punkt(zug);
    if (farbe === kiFarbe && paesse === 1)
      besuche({board, caps, hist, mc, ko, lastMove, farbe, vorher, vorvorher, archivZug: i});
    if (i < 0) {
      paesse++;
      ko = null;
    } else {
      /* Wie gnugo-duell.js in Lauf 1: Ein Gegnerzug wird nur auf ein besetztes Feld geprüft und sonst übernommen,
         auch wenn er eine frühere Stellung wiederholt (Fuego 301/407/425, GNU Go 186). Ko, Selbstmord und Superko
         gelten nur für die Züge der KI, die sie selbst einhält. */
      const ki = farbe === kiFarbe;
      if (board[i] || (ki && i === ko)) throw new Error(`Zug ${mc} auf besetztem Feld oder Ko-Punkt`);
      board[i] = farbe;
      const cap = E.removeDeadGroups(board, 3 - farbe, i);
      const {group, liberties} = E.floodFill(board, i);
      if (ki && (!liberties.length || hist.enthaelt(board))) throw new Error(`Zug ${mc} der KI verletzt Selbstmord oder Superko`);
      hist.add(E.computeZobrist(board), board);
      caps[farbe] += cap;
      ko = cap === 1 && group.length === 1 && liberties.length === 1 ? liberties[0] : null;
      lastMove = i;
      paesse = 0;
    }
    vorvorher = vorher;
    vorher = i;
  }
  if (caps[kiFarbe] !== p.gefangen?.wir || caps[3 - kiFarbe] !== p.gefangen?.gegner)
    throw new Error('Gefangene stimmen am Ende nicht mit dem Datensatz überein');
}

function befrage(E, s, seed, schalter, gegnerPasste) {
  const diagnose = {};
  const zufall = Math.random;
  E.neueSuchpartie();
  E.endspielNetzMerke(s.farbe, s.vorvorher, s.mc - 2);
  E.endspielNetzMerke(3 - s.farbe, s.vorher, s.mc - 1);
  E.PARAMS.musterAnkerPass = schalter;
  Math.random = mulberry32(seed);
  E.musterAnkerProtokoll(true);
  let antwort, protokoll;
  try {
    antwort = E.getAIMove(Uint8Array.from(s.board), s.farbe, s.hist, {...s.caps}, s.mc, 'hard', 1, s.ko, s.lastMove, {
      gegnerPasste, wertung: 'flaeche', komi: 7.5, musterAnkerDiagnose: diagnose,
      zugKontext: {gegnerzug: s.vorher, eigenerVorzug: s.vorvorher},
    });
  } finally {
    protokoll = E.musterAnkerProtokoll(false);
    Math.random = zufall;
  }
  if (antwort.type !== 'stone' && antwort.type !== 'pass') throw new Error(`unerwartete Antwort: ${antwort.type}`);
  const entscheidung = antwort.type === 'pass' ? -1 : E.idx(antwort.x, antwort.y);
  return {entscheidung, diagnose, protokoll};
}

function vergleiche(E, s, seed, wiederholen) {
  const vorher = befrage(E, s, seed, 0, true), nachher = befrage(E, s, seed, 1, true);
  if (befrage(E, s, seed, 0, false).entscheidung !== vorher.entscheidung)
    throw new Error('Schalter 0 reagiert auf gegnerPasste');
  if (wiederholen && (befrage(E, s, seed, 0, true).entscheidung !== vorher.entscheidung
      || befrage(E, s, seed, 1, true).entscheidung !== nachher.entscheidung))
    throw new Error('Wiederholung mit gleichem Seed ergibt einen anderen Zug');
  const rang0 = vorher.diagnose.rangliste, rang1 = nachher.diagnose.rangliste;
  const alterBester = rang0?.[0]?.i, rang = rang1?.findIndex(k => k.i === alterBester) ?? -1;
  const auszug = ({entscheidung, diagnose, protokoll}) => ({
    entscheidung,
    wurzel: diagnose.wurzel || [],
    besterScore: diagnose.rangliste?.[0]?.score ?? null,
    passpruefung: diagnose.passpruefung ?? null,
    musterwertung: protokoll.length > 0,
  });
  return {mc: s.mc, seed, archivZug: s.archivZug, rangAlterBester: rang < 0 ? null : rang + 1,
          D: auszug(vorher), A1: auszug(nachher)};
}

function zusammenfassen(partien, abbrueche) {
  const zeilen = partien.flatMap(p => p.stellungen);
  const geaendert = p => p.D.entscheidung !== p.A1.entscheidung;
  const geaendertePartien = partien.filter(p => p.stellungen.some(geaendert)).length;
  const wurzelGeaendert = p => p.D.wurzel.length !== p.A1.wurzel.length || p.D.wurzel.some(i => !p.A1.wurzel.includes(i));
  const anders = zeilen.filter(geaendert);
  return {
    nenner: partien.length, geaendertePartien, intervall: cpIntervall(geaendertePartien, partien.length),
    stellungen: zeilen.length, geaenderteEntscheidungen: anders.length,
    passZuStein: anders.filter(p => p.D.entscheidung === -1).length,
    steinZuPass: anders.filter(p => p.A1.entscheidung === -1).length,
    andererStein: anders.filter(p => p.D.entscheidung >= 0 && p.A1.entscheidung >= 0).length,
    rangGeaendert: zeilen.filter(p => p.rangAlterBester !== null && p.rangAlterBester > 1).length,
    wurzelGeaendert: zeilen.filter(wurzelGeaendert).length,
    ohneMusterwertung: zeilen.filter(p => !p.D.musterwertung).length,
    archivTreffer: zeilen.filter(p => p.D.entscheidung === p.archivZug).length,
    abbrueche,
  };
}

/* Ein Teil (eine Datei <g>-D-<von>.jsonl): prüfen, nachspielen, vergleichen. Wirft bei jedem Verstoß gegen §4. */
function teilAuswerten(E, ordner, g, von) {
  const partien = leseTeil(ordner, g, von);
  for (const p of partien) {
    try { pruefeArmD(p, g); } catch (e) { throw new Error(`${GEGNER[g].name}, Partie ${p.nr}: ${e.message}`); }
  }
  Object.assign(E.PARAMS, KI.D, {adaptiveBudgetEnabled: 0, vorgabeSteine: 0});
  const ausgewertet = [], abbrueche = [];
  let stellung = 0;
  for (const p of partien) {
    if (p.abgebrochen) { abbrueche.push({nr: p.nr, grund: p.abgebrochen}); continue; }
    const stellungen = [];
    try {
      passStellungen(E, p, s => {
        const seed = p.nr * 1000 + s.mc + (g === 'f' ? 1000000 : 0);
        try { stellungen.push(vergleiche(E, s, seed, ++stellung % 10 === 0)); }
        catch (e) { throw new Error(`Zug ${s.mc}: ${e.message}`); }
      });
    } catch (e) { throw new Error(`${GEGNER[g].name}, Partie ${p.nr}: ${e.message}`); }
    ausgewertet.push({nr: p.nr, stellungen});
  }
  return {gegner: g, von, partien: ausgewertet, abbrueche};
}

/* Alle Teile zusammenführen: jeder Teil genau einmal, Nenner, Schwelle. */
function ausTeilen(teile) {
  const namen = teile.map(t => `${t.gegner}-${t.von}`);
  const fehlt = TEILE.filter(n => !namen.includes(n)), doppelt = namen.filter((n, i) => namen.indexOf(n) !== i);
  const fremd = namen.filter(n => !TEILE.includes(n));
  if (fehlt.length || doppelt.length || fremd.length)
    throw new Error(`Teile: ${fehlt.length} fehlen (${fehlt.join(', ')}), doppelt ${doppelt.join(', ') || '–'}, fremd ${fremd.join(', ') || '–'}`);
  /* Je Teil genau die erwarteten Partienummern, jede einmal; abgebrochen nur GNU-Go-Partie 391 (§4). Der Nenner allein
     erkennt eine doppelte Partie an Stelle einer fehlenden nicht. */
  for (const t of teile) {
    const {je} = GEGNER[t.gegner], name = `${t.gegner}-${t.von}`;
    const nummern = [...(t.partien || []).map(p => p.nr), ...(t.abbrueche || []).map(a => a.nr)].sort((x, y) => x - y);
    if (nummern.length !== je || nummern.some((nr, i) => nr !== t.von + i))
      throw new Error(`Teil ${name}: Partien ${t.von} bis ${t.von + je - 1} fehlen oder sind doppelt/falsch zugeordnet`);
    const erwartet = t.gegner === 'g' && t.von <= 391 && 391 < t.von + je ? [391] : [];
    if (JSON.stringify((t.abbrueche || []).map(a => a.nr)) !== JSON.stringify(erwartet))
      throw new Error(`Teil ${name}: Abbrüche weichen vom Archiv ab`);
  }
  const gegner = {};
  for (const g of Object.keys(GEGNER)) {
    const eigene = teile.filter(t => t.gegner === g).sort((a, b) => a.von - b.von);
    const ausgewertet = eigene.flatMap(t => t.partien), abbrueche = eigene.flatMap(t => t.abbrueche);
    const summe = zusammenfassen(ausgewertet, abbrueche);
    if (summe.nenner !== N - (g === 'g' ? 1 : 0)) throw new Error(`falscher Nenner für ${GEGNER[g].name}`);
    gegner[g] = {summe, partien: ausgewertet};
  }
  const schwelleErreicht = Object.values(gegner).some(({summe: s}) => 10 * s.geaendertePartien >= s.nenner);
  return {gueltig: true, schwelleErreicht, gegner};
}

function auswerten(E, ordner) {
  return ausTeilen(TEILE.map(n => { const [g, von] = n.split('-'); return teilAuswerten(E, ordner, g, +von); }));
}

/* Teil-Ergebnisse aus <ordner>/teil-*.json zusammenführen; jeder Teil gültig, mit dem verlangten Commit und denselben
   Engine-Blöcken. */
function zusammen(ordner, commit) {
  const dateien = fs.readdirSync(ordner).filter(d => /^teil-[gf]-\d+\.json$/.test(d)).sort();
  const teile = dateien.map(d => JSON.parse(fs.readFileSync(path.join(ordner, d), 'utf8')));
  const schlecht = teile.filter(t => !t.gueltig);
  if (schlecht.length) throw new Error(schlecht.map(t => `Teil ${t.teil}: ${t.grund}`).join('; '));
  const andererCommit = teile.filter(t => t.commit !== commit);
  if (andererCommit.length) throw new Error(`Teil ${andererCommit.map(t => t.teil).join(', ')} trägt einen anderen Commit als ${commit}`);
  const b = new Set(teile.map(t => JSON.stringify(t.bloecke)));
  if (b.size > 1) throw new Error('Teile mit verschiedenen Engine-Blöcken');
  const falsch = teile.filter(t => t.ergebnis && `teil-${t.teil}.json` !== `teil-${t.ergebnis.gegner}-${t.ergebnis.von}.json`);
  if (falsch.length) throw new Error(`Teil ${falsch.map(t => t.teil).join(', ')}: Name und Inhalt passen nicht zusammen`);
  const e = ausTeilen(teile.map(t => t.ergebnis));
  return {...e, commit, bloecke: teile.length ? teile[0].bloecke : null};
}

function bericht(e) {
  if (!e.gueltig) return `# Musteranker nach Gegnerpass\n\n## KEIN URTEIL\n\n${e.grund}\n`;
  const prozent = (k, n) => n ? (100 * k / n).toFixed(1).replace('.', ',') + ' %' : '–';
  const zeilen = ['# Musteranker nach Gegnerpass · Stufe 1', '', 'Gültig.' + (e.commit ? ` Commit \`${e.commit}\`.` : ''),
    '', '| Gegner | Partien mit Änderung | Anteil (95 %-Intervall) | Geänderte Entscheidungen | Pass → Stein | Stein → Pass | Anderer Stein | Alter Bester rangiert tiefer | MCTS-Wurzelmenge geändert | Ohne Musterwertung (D) | Treffer gegen Archiv (D) |',
    '|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|'];
  for (const [g, {summe: s}] of Object.entries(e.gegner)) {
    const ci = s.intervall;
    zeilen.push(`| ${GEGNER[g].name} | ${s.geaendertePartien}/${s.nenner} | ${prozent(s.geaendertePartien, s.nenner)} [${prozent(ci.unten, 1)}, ${prozent(ci.oben, 1)}] | ${s.geaenderteEntscheidungen}/${s.stellungen} (${prozent(s.geaenderteEntscheidungen, s.stellungen)}) | ${s.passZuStein} | ${s.steinZuPass} | ${s.andererStein} | ${s.rangGeaendert} | ${s.wurzelGeaendert} | ${s.ohneMusterwertung} | ${s.archivTreffer}/${s.stellungen} |`);
  }
  for (const [g, {summe: s}] of Object.entries(e.gegner)) for (const a of s.abbrueche)
    zeilen.push('', `${GEGNER[g].name}, Partie ${a.nr} ausgenommen (${a.grund}).`);
  zeilen.push('', e.schwelleErreicht ? 'Die 10-%-Schwelle für den Vorschlag einer Spielmessung ist erreicht.'
    : 'Die 10-%-Schwelle für den Vorschlag einer Spielmessung ist bei keinem Gegner erreicht.');
  return zeilen.join('\n') + '\n';
}

if (require.main === module) {
  const a = process.argv.slice(2), opt = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--aus' || a[i] === '--teil' || a[i] === '--commit' || a[i] === '--zusammen') opt[a[i].slice(2)] = a[++i];
    else if (!opt.stand) opt.stand = a[i];
    else opt.fehler = a[i];
  }
  const nutzung = () => {
    console.error('Aufruf: node auswertung/muster-anker-pass.js <stand/> --aus <dir>\n'
      + '        node auswertung/muster-anker-pass.js <stand/> --teil <g|f>-<von> --commit <sha> --aus <dir>\n'
      + '        node auswertung/muster-anker-pass.js --zusammen <dir> --commit <sha> --aus <dir>');
    process.exit(2);
  };
  if (opt.fehler || !opt.aus || (opt.zusammen ? opt.stand || opt.teil : !opt.stand)) nutzung();
  if ((opt.teil || opt.zusammen) && !/^[0-9a-f]{40}$/.test(opt.commit || '')) nutzung();
  if (opt.teil && !TEILE.includes(opt.teil)) { console.error(`--teil: unbekannt ${opt.teil} (${TEILE.join(', ')})`); process.exit(2); }
  fs.mkdirSync(opt.aus, {recursive: true});
  if (opt.teil) {
    const [g, von] = opt.teil.split('-');
    const teil = {teil: opt.teil, commit: opt.commit, bloecke: bloecke(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'))};
    try { Object.assign(teil, {gueltig: true, ergebnis: teilAuswerten(ladeKI({mitNetz: false}), opt.stand, g, +von)}); }
    catch (fehler) { Object.assign(teil, {gueltig: false, grund: fehler.message}); }
    fs.writeFileSync(path.join(opt.aus, `teil-${opt.teil}.json`), JSON.stringify(teil) + '\n');
    console.log(teil.gueltig ? `Teil ${opt.teil}: ${teil.ergebnis.partien.length} Partien` : `Teil ${opt.teil}: KEIN URTEIL, ${teil.grund}`);
    process.exit(teil.gueltig ? 0 : 1);
  }
  const aus = opt.aus;
  let e;
  try { e = opt.zusammen ? zusammen(opt.zusammen, opt.commit) : auswerten(ladeKI({mitNetz: false}), opt.stand); }
  catch (fehler) { e = {gueltig: false, grund: fehler.message}; }
  fs.mkdirSync(aus, {recursive: true});
  fs.writeFileSync(path.join(aus, 'ergebnis.json'), JSON.stringify(e) + '\n');
  const text = bericht(e);
  fs.writeFileSync(path.join(aus, 'bericht.md'), text);
  process.stdout.write(text);
  process.exitCode = e.gueltig ? 0 : 1;
}

module.exports = {lesePartien, passStellungen, befrage, vergleiche, zusammenfassen, teilAuswerten, ausTeilen, zusammen, TEILE};
