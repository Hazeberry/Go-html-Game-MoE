// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Legalität der Züge, die gtp-ki.js mit genmove selbst erzeugt (DOKU.md, „Was tatsächlich offen
   bleibt“: im GTP-Adapter prüft niemand die eigenen genmove-Züge; play prüft nur Züge von außen).

   Der Test baut jede Stellung samt Zughistorie über play (und set_free_handicap) im Adapter auf,
   lässt genmove ziehen und prüft den Zug mit einer eigenen Regelprüfung, die nichts aus index.html
   oder gtp-ki.js übernimmt: besetztes Feld, Selbstmord, positionale Wiederholung über die ganze
   Brettbelegung (damit auch Ko). Nach jedem genmove muss list_stones des Adapters mit dem eigenen
   Brett übereinstimmen (Schlagen gleich gezählt). Kein Eingriff in den Adapter; ein Fehlschlag hier
   ist ein konkreter Fehlerfall, aus dem ein Eingriff erst abzuleiten wäre.
   Dazu die Vollständigkeit: Vor jedem genmove muss die Liste der legalen Züge, mit der getAIMove aus den Angaben des
   Adapters anfängt (GTP_KI_DIAG=1), genau die der eigenen Prüfung sein. Was die Engine danach aussortiert, prüft er nicht.

   Stellungen: leeres Brett; Superko-Kontrolle B16 … S7 (Hash-Kollision mit dem leeren Brett); ein
   frisches Ko, bei dem das sofortige Zurückschlagen verboten ist; Züge nach einem Pass und nach zwei
   Zügen derselben Farbe; Archivstellungen aus dem Endspiel-Muster-Prüfarchiv unmittelbar vor den beiden
   Superko-Treffern (Partie 6, Zug 145; Partie 98, Zug 197) und vor drei echten Wiederholungen auf A14
   (Partie 8, 55, 118), dazu ein K3-Präfix nach Zug 100. An jeder Stellung zieht genmove mehrmals
   abwechselnd, jeder Zug wird geprüft. Suche klein (mctsFixedSims 16), Aufgabe aus.

   Aufruf:  node tests/gtp-genmove-legal.js [pfad/zur/index.html] */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const {spawnSync} = require('child_process');
const {test, pruefe, pruefeGleich, laufeTests, STANDARD_HTML} = require('./rahmen');

const HTML = process.argv[2] || STANDARD_HTML;
const wurzel = path.join(__dirname, '..');
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
const ZUEGE_JE_STELLUNG = 6;

/* ───── Eigene Regelprüfung, unabhängig von der Engine ───── */
const nachbarn = i => {
  const x = i % 19, y = Math.floor(i / 19), n = [];
  if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1);
  if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19);
  return n;
};
function gruppe(b, i) {
  const f = b[i], steine = [i], frei = new Set(), gesehen = new Set([i]);
  for (let k = 0; k < steine.length; k++)
    for (const n of nachbarn(steine[k])) {
      if (b[n] === 0) frei.add(n);
      else if (b[n] === f && !gesehen.has(n)) { gesehen.add(n); steine.push(n); }
    }
  return {steine, freiheiten: frei.size};
}
class Brett {
  constructor() { this.b = new Uint8Array(361); this.gewesen = new Set([this.schluessel()]); }
  schluessel() { return this.b.join(''); }
  /* alle legalen Züge der Farbe f, sortiert */
  legale(f) {
    const z = [], b = this.b;
    for (let i = 0; i < 361; i++) if (this.spiele(i, f, true) === null) z.push(zuGtp(i));
    pruefe(this.b === b, 'legale ändert das Brett nicht');
    return z.sort().join(' ');
  }
  /* Rückgabe null, wenn legal (und gesetzt, außer bei nurPruefen), sonst der Grund; bei einem Grund bleibt das Brett unverändert. */
  spiele(i, f, nurPruefen = false) {
    if (i < 0) return null;
    if (this.b[i]) return 'besetzt';
    const neu = Uint8Array.from(this.b);
    neu[i] = f;
    for (const n of nachbarn(i))
      if (neu[n] === 3 - f) { const g = gruppe(neu, n); if (g.freiheiten === 0) for (const s of g.steine) neu[s] = 0; }
    if (gruppe(neu, i).freiheiten === 0) return 'Selbstmord';
    const k = neu.join('');
    if (this.gewesen.has(k)) return 'Stellungswiederholung';
    if (nurPruefen) return null;
    this.b = neu; this.gewesen.add(k);
    return null;
  }
  vorgabe(punkte) { for (const i of punkte) this.b[i] = 1; this.gewesen.add(this.schluessel()); }
  steine(f) { const z = []; for (let i = 0; i < 361; i++) if (this.b[i] === f) z.push(zuGtp(i)); return z.sort().join(' '); }
}
const zuGtp = i => SPALTEN[i % 19] + (19 - Math.floor(i / 19));
const vonGtp = s => /^pass$/i.test(s) ? -1 : (19 - Number(s.slice(1))) * 19 + SPALTEN.indexOf(s[0].toUpperCase());
const farbe = f => (f === 1 ? 'b' : 'w');

/* ───── Lauf im Adapter ───── */
/* aufbau: [{f, z}] in Spielfolge, vorgabe: GTP-Punkte für set_free_handicap, ziehe: Farben für genmove. */
function pruefeStellung({vorgabe = [], aufbau, ziehe}) {
  const befehle = ['boardsize 19', 'clear_board', 'komi 7.5', 'set_random_seed 7'];
  if (vorgabe.length) befehle.push('set_free_handicap ' + vorgabe.join(' '));
  for (const {f, z} of aufbau) befehle.push(`play ${farbe(f)} ${z}`);
  const start = befehle.length;
  for (const f of ziehe) befehle.push(`genmove ${farbe(f)}`, 'list_stones black', 'list_stones white');
  const p = spawnSync(process.execPath, [path.join(wurzel, 'gtp-ki.js'), '--html', HTML, '--ki', 'mctsFixedSims=16,resignEnabled=0'],
    {input: [...befehle, 'quit'].join('\n') + '\n', encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 24, env: {...process.env, GTP_KI_DIAG: '1'}});
  pruefeGleich(p.status, 0, 'gtp-ki.js endet mit 0' + (p.status ? ` (${p.stderr.slice(-300)})` : ''));
  const kandidaten = p.stderr.split('\n').filter(z => z.startsWith('legal ')).map(z => z.slice(6).split(' ').filter(Boolean).sort().join(' '));
  pruefeGleich(kandidaten.length, ziehe.length, 'je genmove eine Liste der legalen Züge');
  const antworten = p.stdout.split(/\n\n/).filter(s => s.trim()).map(s => s.trim());
  pruefeGleich(antworten.length, befehle.length + 1, 'eine Antwort je Befehl');
  antworten.slice(0, start).forEach((a, k) => pruefe(a.startsWith('='), `Aufbau angenommen: ${befehle[k]} → ${a}`));

  /* Eigenes Brett mit derselben Folge aufbauen; jeder Aufbauzug muss auch hier legal sein. */
  const brett = new Brett();
  brett.vorgabe(vorgabe.map(vonGtp));
  for (const {f, z} of aufbau) pruefeGleich(brett.spiele(vonGtp(z), f), null, `Aufbau legal nach eigener Prüfung: ${farbe(f)} ${z}`);

  const gezogen = [];
  ziehe.forEach((f, n) => {
    const [zug, schwarz, weiss] = antworten.slice(start + 3 * n, start + 3 * n + 3);
    pruefe(zug.startsWith('= '), `genmove ${farbe(f)} beantwortet: ${zug}`);
    const z = zug.slice(2).trim();
    pruefe(z !== 'resign', `genmove ${farbe(f)}: resign trotz resignEnabled=0`);
    pruefe(/^(pass|[A-HJ-T](1[0-9]|[1-9]))$/i.test(z), `genmove ${farbe(f)}: Koordinate lesbar (${z})`);
    pruefeGleich(kandidaten[n], brett.legale(f), `vor ${z}: Die Zugwahl beginnt mit allen legalen Zügen und keinem anderen`);
    const grund = brett.spiele(vonGtp(z), f);
    pruefeGleich(grund, null, `genmove ${farbe(f)} ${z} legal nach eigener Prüfung`);
    pruefeGleich(schwarz.slice(1).trim().split(/\s+/).filter(Boolean).sort().join(' '), brett.steine(1), `nach ${z}: schwarze Steine gleich`);
    pruefeGleich(weiss.slice(1).trim().split(/\s+/).filter(Boolean).sort().join(' '), brett.steine(2), `nach ${z}: weiße Steine gleich`);
    gezogen.push(z);
  });
  return {brett, gezogen};
}
const abwechselnd = (erste, n = ZUEGE_JE_STELLUNG) => Array.from({length: n}, (_, k) => (k % 2 ? 3 - erste : erste));

/* Archivpartie bis vor Zug n (1-basiert) als Aufbau */
const ARCHIV = zlib.gunzipSync(fs.readFileSync(path.join(wurzel, 'docs/daten/muster-endspiel-pruef.jsonl.gz')), {})
  .toString('utf8').trim().split('\n').map(JSON.parse);
function archivBisVor(nr, zug) {
  const p = ARCHIV.find(q => q.nr === nr);
  let f = p.beginnt === 'W' ? 2 : 1;
  const aufbau = [];
  for (const z of p.zuege.slice(0, zug - 1)) { aufbau.push({f, z}); f = 3 - f; }
  return {vorgabe: p.vorgabeSteine, aufbau, amZug: f, naechster: p.zuege[zug - 1]};
}

/* ───── Fälle ───── */
test('Eigene Regelprüfung: Ko, Selbstmord, Superko-Kontrolle (Gegenprobe der Prüfung selbst)', () => {
  const b = new Brett();
  for (const [f, z] of [[1, 'C4'], [1, 'D5'], [1, 'D3'], [2, 'E5'], [2, 'F4'], [2, 'E3'], [2, 'D4']]) b.spiele(vonGtp(z), f);
  pruefeGleich(b.spiele(vonGtp('E4'), 1), null, 'Schwarz E4 schlägt D4');
  pruefeGleich(b.steine(2).split(' ').includes('D4'), false, 'D4 ist geschlagen');
  pruefeGleich(b.spiele(vonGtp('D4'), 2), 'Stellungswiederholung', 'sofortiges Zurückschlagen verboten');
  const c = new Brett();
  for (const [f, z] of [[2, 'A2'], [2, 'B1']]) c.spiele(vonGtp(z), f);
  pruefeGleich(c.spiele(vonGtp('A1'), 1), 'Selbstmord', 'A1 ist Selbstmord für Schwarz');
  const d = new Brett();
  ['B16', 'Q5', 'E18', 'M5', 'N19'].forEach((z, k) => d.spiele(vonGtp(z), k % 2 ? 2 : 1));
  pruefeGleich(d.spiele(vonGtp('S7'), 2), null, 'S7 legal (Belegung entscheidet, kein Hash)');
});

test('Leeres Brett: genmove legal', () => {
  pruefeStellung({aufbau: [], ziehe: abwechselnd(1)});
});

test('Superko-Kontrolle B16 … N19: genmove w und folgende legal', () => {
  const aufbau = ['B16', 'Q5', 'E18', 'M5', 'N19'].map((z, k) => ({f: k % 2 ? 2 : 1, z}));
  pruefeStellung({aufbau, ziehe: abwechselnd(2)});
});

test('Frisches Ko: Weiß am Zug, Zurückschlagen auf D4 verboten; genmove legal', () => {
  const aufbau = [[1, 'C4'], [1, 'D5'], [1, 'D3'], [2, 'E5'], [2, 'F4'], [2, 'E3'], [2, 'D4'], [1, 'E4']].map(([f, z]) => ({f, z}));
  const {gezogen} = pruefeStellung({aufbau, ziehe: abwechselnd(2)});
  pruefe(gezogen[0].toUpperCase() !== 'D4', 'erster Zug von Weiß ist nicht das Zurückschlagen');
});

test('Nach einem Pass und nach zwei Zügen derselben Farbe: genmove legal', () => {
  pruefeStellung({aufbau: [{f: 1, z: 'R5'}, {f: 2, z: 'pass'}], ziehe: abwechselnd(1)});
  pruefeStellung({aufbau: [{f: 1, z: 'R5'}], ziehe: abwechselnd(1)});
  pruefeStellung({aufbau: [{f: 1, z: 'R5'}, {f: 1, z: 'Q5'}], ziehe: abwechselnd(2)});
});

test('Selbstmordpunkt in der Ecke (A1 für Schwarz): genmove legal', () => {
  pruefeStellung({aufbau: [{f: 2, z: 'A2'}, {f: 2, z: 'B1'}], ziehe: abwechselnd(1)});
});

test('Archiv: vor den Superko-Treffern (Partie 6 Zug 145, Partie 98 Zug 197)', () => {
  for (const [nr, zug] of [[6, 145], [98, 197]]) {
    const s = archivBisVor(nr, zug);
    pruefeGleich(s.amZug, 2, `Partie ${nr}, Zug ${zug}: Weiß am Zug`);
    pruefeStellung({vorgabe: s.vorgabe, aufbau: s.aufbau, ziehe: abwechselnd(s.amZug)});
  }
});

test('Archiv: vor echten Wiederholungen auf A14 (Partie 8 Zug 185, 55 Zug 183, 118 Zug 179)', () => {
  for (const [nr, zug] of [[8, 185], [55, 183], [118, 179]]) {
    const s = archivBisVor(nr, zug);
    pruefeGleich(s.naechster, 'A14', `Partie ${nr}: Archivzug ${zug} ist A14`);
    /* Gegenprobe: Der Archivzug wäre nach eigener Prüfung tatsächlich eine Wiederholung. */
    const b = new Brett();
    b.vorgabe(s.vorgabe.map(vonGtp));
    for (const {f, z} of s.aufbau) b.spiele(vonGtp(z), f);
    pruefeGleich(b.spiele(vonGtp('A14'), s.amZug), 'Stellungswiederholung', `Partie ${nr}: A14 ist eine Wiederholung`);
    const {gezogen} = pruefeStellung({vorgabe: s.vorgabe, aufbau: s.aufbau, ziehe: abwechselnd(s.amZug)});
    pruefe(gezogen[0].toUpperCase() !== 'A14', `Partie ${nr}: genmove wählt nicht die Wiederholung A14`);
  }
});

test('K3-Präfix nach Zug 100: genmove legal', () => {
  const p = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(wurzel, 'docs/daten/k3-zug100/praefixe.jsonl.gz')))
    .toString('utf8').split('\n')[0]);
  pruefeGleich(p.zuege.length, 100, 'Präfix hat 100 Züge');
  const aufbau = p.zuege.map((i, k) => ({f: k % 2 ? 2 : 1, z: i < 0 ? 'pass' : zuGtp(i)}));
  pruefeStellung({aufbau, ziehe: abwechselnd(1)});
});

laufeTests('GTP-Adapter: Legalität der eigenen genmove-Züge').then(ok => process.exit(ok ? 0 : 1));
