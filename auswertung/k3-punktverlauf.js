// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3: Punktverlauf der 72 Partien aus Sicht eines Bewerters (docs/k3-punktverlauf-vorabfestlegung.md). Beschreibend.

   messen GNUGO [ROHDATEN.TAR.GZ] [AUSGABE.json]   GNU Go spielt jede Partie nach und schätzt nach Zug 100, 150, 200, 250,
                                                    300 und am Ende (estimate_score, chinesische Regeln, Komi 7,5)
   bericht MESSWERTE.json [--aus DIR]               §4, §5: Kurven je Schicht, Formulierung, Schluss; Exit 1 bei KEIN URTEIL

   Partien: docs/daten/k3-wurzeldiagnose/auswahl.json; Züge 1–100 aus den Präfixen, ab Zug 101 die Zuglisten von
   Durchgang 1 der Wurzeldiagnose, Lauf 2. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync, spawn, spawnSync} = require('node:child_process');
const K = require('./k3-zug100');
const W = require('./k3-wurzeldiagnose');
const {schaetzungAus, zuGtp} = require('./k3-diagnose');
const {gepaart} = require('./kandidaten-orakel/haupt-bericht');

const ROOT = path.resolve(__dirname, '..');
const ROHDATEN = path.join(ROOT, 'docs/daten/k3-wurzeldiagnose/lauf2/rohdaten.tar.gz');
const ROHDATEN_SHA = '94cca59da45d2d2a458aed5926f3bd2cb7f2a2060aa1cad4aa1d89846a3fb573';
const AUSWAHL = path.join(ROOT, 'docs/daten/k3-wurzeldiagnose/auswahl.json');
/* Festgehalten vor der Rechnung (Nachtrag zur Umsetzung): GNU Go 3.8 aus Ubuntu 24.04, Aufruf
   `gnugo --mode gtp --chinese-rules`, Standardstufe, Komi 7,5 per GTP */
const GNUGO_VERSION = 'GNU Go 3.8';
const AUFRUF = ['--mode', 'gtp', '--chinese-rules'];
const KOMI = 7.5;
const MESSPUNKTE = Object.freeze([100, 150, 200, 250, 300]);
const SCHICHTEN = W.SCHICHTEN;
const sha = d => createHash('sha256').update(d).digest('hex');
function pruefe(ok, grund) { if (!ok) throw new Error(grund); }

/* ── Messen ─────────────────────────────────────────────────────────────────────────────────── */
/* Befehle einer Partie: nachspielen; an jedem Messpunkt (und am Ende) Steine beider Farben und Schätzung */
function befehle(zuege) {
  const b = ['boardsize 19', 'clear_board', 'komi ' + KOMI], mess = [];
  const punkte = [...MESSPUNKTE.filter(k => k <= zuege.length)];
  if (!punkte.includes(zuege.length)) punkte.push(zuege.length);
  zuege.forEach((m, j) => {
    b.push('play ' + (j % 2 ? 'W' : 'B') + ' ' + (m === -1 ? 'pass' : zuGtp(m)));
    if (punkte.includes(j + 1)) {
      mess.push({zug: j + 1, ende: j + 1 === zuege.length, schwarz: b.length, weiss: b.length + 1, schaetzung: b.length + 2});
      b.push('list_stones black', 'list_stones white', 'estimate_score');
    }
  });
  b.push('quit');
  return {befehle: b, mess};
}
const SPALTEN = 'ABCDEFGHJKLMNOPQRST';
function brettAusListen(schwarz, weiss) {
  const b = Buffer.alloc(361);
  for (const [f, l] of [[1, schwarz], [2, weiss]]) for (const s of l.split(/\s+/).filter(Boolean)) {
    const x = SPALTEN.indexOf(s[0].toUpperCase()), r = Number(s.slice(1));
    if (x < 0 || !(r >= 1 && r <= 19)) return null;
    b[(19 - r) * 19 + x] = f;
  }
  return b;
}
/* Antworten einer Sitzung auswerten: abgelehnte Befehle, Brettvergleich, Schätzungen */
function auswerten(stdout, b, zuege) {
  const antw = String(stdout || '').split('\n').filter(z => z.startsWith('=') || z.startsWith('?'));
  const abgelehnt = antw.slice(0, b.befehle.length - 1).findIndex(a => a.startsWith('?'));
  const text = a => (a || '').replace(/^=\s?/, '').trim();
  return {
    antworten: antw.length, abgelehnt: abgelehnt < 0 ? null : {befehl: b.befehle[abgelehnt], antwort: antw[abgelehnt]},
    werte: b.mess.map(m => {
      const brett = brettAusListen(text(antw[m.schwarz]), text(antw[m.weiss]));
      const soll = W.brettNach(zuege.slice(0, m.zug));
      const s = schaetzungAus(antw[m.schaetzung]);
      return {zug: m.zug, ende: m.ende, brettOk: !!brett && sha(brett) === sha(soll),
        schwarz: s ? s.wert : null, oben: s ? s.oben : null, unten: s ? s.unten : null};
    })
  };
}
function sitzung(gnugo, eingabe) {
  return new Promise(res => {
    let out = '';
    const p = spawn(gnugo, AUFRUF, {stdio: ['pipe', 'pipe', 'ignore']});
    p.stdout.on('data', d => { out += d; });
    p.on('error', () => res(null));
    p.on('close', () => res(out));
    p.stdin.on('error', () => {});
    p.stdin.end(eingabe);
  });
}
/* Partien aus Auswahl und Rohdaten: Präfix + Zugliste, Harness-Endstand */
function partien(rohTgz = ROHDATEN) {
  const roh = fs.readFileSync(rohTgz);
  pruefe(sha(roh) === ROHDATEN_SHA, 'Rohdaten der Wurzeldiagnose: falsche Prüfsumme');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'k3-punktverlauf-'));
  try {
    execFileSync('tar', ['-xzf', rohTgz, '-C', tmp]);
    const A = JSON.parse(fs.readFileSync(AUSWAHL, 'utf8')), alle = K.praefixe();
    return A.partien.map(e => {
      const d = JSON.parse(fs.readFileSync(path.join(tmp, 'daten', 'partie-' + e.partie + '.json'), 'utf8'));
      const p = alle[e.stellung];
      pruefe(d.partie === e.partie && d.stellung === e.stellung && d.t === e.t, 'Partie ' + e.partie + ': Zuordnung');
      pruefe(d.d1.zugliste.length === d.d1.zuege - 100 && d.d1.zuege === e.lauf4.zuege
        && d.d1.schwarz === e.lauf4.schwarz && d.d1.weiss === e.lauf4.weiss, 'Partie ' + e.partie + ': Zugliste passt nicht zu Lauf 4');
      return {partie: e.partie, stellung: e.stellung, t: e.t, schicht: e.schicht, hochSchwarz: e.hochSchwarz,
        zuege: [...p.zuege, ...d.d1.zugliste], harness: {schwarz: d.d1.schwarz, weiss: d.d1.weiss}};
    });
  } finally { fs.rmSync(tmp, {recursive: true, force: true}); }
}
function gnugoVersion(gnugo) {
  const r = spawnSync(gnugo, ['--version'], {encoding: 'utf8'});
  return r.status === 0 ? String(r.stdout).split('\n')[0].trim() : null;
}
async function messen(gnugo, rohTgz = ROHDATEN, parallel = Math.max(1, os.cpus().length), nur = null) {
  const ps = partien(rohTgz).filter(p => !nur || nur.includes(p.partie)), aus = new Array(ps.length);
  let naechste = 0;
  async function arbeiter() {
    while (naechste < ps.length) {
      const i = naechste++, p = ps[i], b = befehle(p.zuege);
      const out = await sitzung(gnugo, b.befehle.join('\n') + '\n');
      aus[i] = Object.assign({partie: p.partie, stellung: p.stellung, t: p.t, schicht: p.schicht, hochSchwarz: p.hochSchwarz,
        zuege: p.zuege.length, harness: p.harness}, auswerten(out, b, p.zuege));
    }
  }
  await Promise.all(Array.from({length: Math.min(parallel, ps.length)}, arbeiter));
  return {version: gnugoVersion(gnugo), aufruf: AUFRUF.join(' '), komi: KOMI, rohdaten: ROHDATEN_SHA, partien: aus};
}

/* ── Bericht ────────────────────────────────────────────────────────────────────────────────── */
function gueltigkeit(M) {
  const g = [];
  if (M.version !== GNUGO_VERSION) g.push('GNU-Go-Version ' + M.version + ' statt ' + GNUGO_VERSION);
  if (M.aufruf !== AUFRUF.join(' ') || M.komi !== KOMI) g.push('Aufruf oder Komi weicht ab');
  if (M.rohdaten !== ROHDATEN_SHA) g.push('Rohdaten: falsche Prüfsumme');
  const A = JSON.parse(fs.readFileSync(AUSWAHL, 'utf8'));
  /* Die gelieferten Partien müssen genau die 72 ausgewählten sein: keine fremde ID, keine zusätzliche */
  const ids = new Set(A.partien.map(e => e.partie));
  for (const p of M.partien || []) if (!p || !ids.has(p.partie)) g.push('Partie ' + (p && p.partie) + ': nicht in der Auswahl');
  for (const e of A.partien) {
    const ps = (M.partien || []).filter(p => p && p.partie === e.partie);
    const wo = 'Partie ' + e.partie + ': ';
    if (ps.length !== 1) { g.push(wo + (ps.length ? 'doppelt' : 'fehlt')); continue; }
    const p = ps[0];
    if (p.stellung !== e.stellung || p.t !== e.t || p.schicht !== e.schicht || p.hochSchwarz !== e.hochSchwarz
      || p.zuege !== e.lauf4.zuege) { g.push(wo + 'Zuordnung'); continue; }
    if (p.abgelehnt) g.push(wo + 'GNU Go lehnt ' + p.abgelehnt.befehl + ' ab');
    const soll = [...MESSPUNKTE.filter(k => k <= p.zuege), ...(MESSPUNKTE.includes(p.zuege) ? [] : [p.zuege])];
    if (!Array.isArray(p.werte) || JSON.stringify(p.werte.map(w => w.zug)) !== JSON.stringify(soll)) { g.push(wo + 'Messpunkte'); continue; }
    /* Genau ein Endkennzeichen, und zwar am letzten Messpunkt = letzter Zug der Partie */
    if (!p.werte.every((w, i) => w.ende === (i === p.werte.length - 1)) || p.werte[p.werte.length - 1].zug !== p.zuege)
      g.push(wo + 'Endkennzeichen nicht eindeutig am letzten Zug');
    for (const w of p.werte) {
      if (!w.brettOk) g.push(wo + 'Brett nach Zug ' + w.zug + ' weicht ab');
      if (!Number.isFinite(w.schwarz)) g.push(wo + 'Schätzung nach Zug ' + w.zug + ' fehlt');
    }
  }
  return g;
}
const intervall = werte => {
  if (werte.length < 2) return {n: werte.length, mittel: werte.length ? werte[0] : null, lo: null, hi: null};
  const r = gepaart(werte, 0.05);
  return {n: werte.length, mittel: r.mittel, lo: r.lo, hi: r.hi};
};
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : null; };
/* Lage eines Intervalls: 'unter' (ganz unter 0), 'ueber' (ganz über 0), 'null' (enthält 0), null (nicht bestimmbar) */
const lage = i => i.lo === null ? null : i.hi < 0 ? 'unter' : i.lo > 0 ? 'ueber' : 'null';

/* §4: Formulierung je Schicht und Größe. punkte: [{zug, lage}] aufsteigend bis Zug 300 */
function formulierung(punkte, was = 'Rückstand') {
  const unter = punkte.filter(p => p.lage === 'unter').map(p => p.zug);
  const ueber = punkte.filter(p => p.lage === 'ueber').map(p => p.zug);
  const mitDaten = punkte.filter(p => p.lage !== null);
  const saetze = [];
  if (!unter.length) saetze.push('An keinem Messpunkt bis Zug 300 sah GNU Go im Mittel ' + (was === 'Rückstand' ? 'einen Rückstand' : 'eine Verschlechterung') + '.');
  else {
    saetze.push('Erstmals war ' + (was === 'Rückstand' ? 'der Rückstand' : 'die Verschlechterung') + ' bei Zug ' + unter[0] + ' erkennbar'
      + (unter.length > 1 ? '; auch bei Zug ' + unter.slice(1).join(', ') : '') + '.');
    /* durchgängige Serie rückwärts ab dem letzten Messpunkt mit Daten (Zug 300, sonst früher) */
    const letzter = mitDaten.length ? mitDaten[mitDaten.length - 1].zug : null;
    let beginn = null;
    for (let i = mitDaten.length - 1; i >= 0 && mitDaten[i].lage === 'unter'; i--) beginn = mitDaten[i].zug;
    const bis = letzter === 300 ? 'Zug 300' : 'Zug ' + letzter + ' (letzter Messpunkt mit Daten; Zug 300 erreicht keine Stellung)';
    if (beginn !== null) saetze.push('Ab Zug ' + beginn + ' war ' + (was === 'Rückstand' ? 'er' : 'sie') + ' an jedem verbleibenden Messpunkt bis ' + bis + ' erkennbar.');
    else {
      const unterbrochen = mitDaten.filter(p => p.lage !== 'unter' && p.zug > unter[0]).map(p => p.zug);
      saetze.push('Ein bis ' + bis + ' durchgängiger ' + (was === 'Rückstand' ? 'Rückstand' : 'Verlauf') + ' ist nicht erkennbar (Unterbrechung bei Zug '
        + (unterbrochen.length ? unterbrochen.join(', ') : letzter) + ').');
    }
  }
  if (ueber.length) saetze.push('Intervall ganz über 0 bei Zug ' + ueber.join(', ') + '.');
  return saetze.join(' ');
}

function bericht(M) {
  const gruende = gueltigkeit(M);
  const erg = {gueltig: gruende.length === 0, gruende, version: M.version, aufruf: M.aufruf};
  if (!erg.gueltig) return erg;
  const sicht = p => v => (p.hochSchwarz ? 1 : -1) * v;
  erg.schichten = {};
  for (const s of SCHICHTEN) {
    const ps = M.partien.filter(p => p.schicht === s);
    const zeilen = [];
    for (const k of MESSPUNKTE) {
      const laufend = ps.filter(p => p.zuege >= k);
      const jeStellung = (f) => {
        const m = new Map();
        for (const p of laufend) { const v = f(p); (m.get(p.stellung) || m.set(p.stellung, []).get(p.stellung)).push(v); }
        return [...m.values()].map(a => a.reduce((x, y) => x + y, 0) / a.length);
      };
      const wert = p => sicht(p)(p.werte.find(w => w.zug === k).schwarz);
      const w100 = p => sicht(p)(p.werte.find(w => w.zug === 100).schwarz);
      const einzel = laufend.map(wert), delta = laufend.map(p => wert(p) - w100(p));
      zeilen.push({zug: k, partien: laufend.length, stellungen: new Set(laufend.map(p => p.stellung)).size,
        w: intervall(jeStellung(wert)), d: k === 100 ? null : intervall(jeStellung(p => wert(p) - w100(p))),
        wMedian: median(einzel), wMin: einzel.length ? Math.min(...einzel) : null, wMax: einzel.length ? Math.max(...einzel) : null,
        dMedian: k === 100 ? null : median(delta)});
    }
    /* Schluss: alle Partien mit ihrem tatsächlichen Ende */
    const schlussJe = (f) => { const m = new Map(); for (const p of ps) (m.get(p.stellung) || m.set(p.stellung, []).get(p.stellung)).push(f(p));
      return [...m.values()].map(a => a.reduce((x, y) => x + y, 0) / a.length); };
    const schaetzung = p => sicht(p)(p.werte.find(w => w.ende).schwarz);
    const endstand = p => sicht(p)(p.harness.schwarz - p.harness.weiss);
    erg.schichten[s] = {zeilen,
      schluss: {partien: ps.length, schaetzung: intervall(schlussJe(schaetzung)), endstand: intervall(schlussJe(endstand)),
        differenz: intervall(schlussJe(p => schaetzung(p) - endstand(p)))},
      satzW: formulierung(zeilen.map(z => ({zug: z.zug, lage: lage(z.w)})), 'Rückstand'),
      satzD: formulierung(zeilen.filter(z => z.d).map(z => ({zug: z.zug, lage: lage(z.d)})), 'Verschlechterung')};
  }
  return erg;
}

function berichtMd(erg) {
  const f = (x, d = 2) => Number.isFinite(x) ? (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(d).replace('.', ',') : '–';
  const iv = i => i.lo === null ? f(i.mittel) + ' (n = ' + i.n + ')' : f(i.mittel) + ' [' + f(i.lo) + '; ' + f(i.hi) + ']';
  const z = ['# K3: Punktverlauf der 72 Partien', '',
    'Vorabfestlegung: docs/k3-punktverlauf-vorabfestlegung.md. Beschreibend, kein Test. Bewerter: ' + erg.version + ', `gnugo '
    + erg.aufruf + '`, Komi 7,5. Werte aus Sicht der Seite mit 5200; Einheit Stellung, 95-%-t-Intervall über die Stellungen.', '',
    'Die Schichten sind nach dem späteren Ergebnis gebildet: Die Kurven zeigen, wann GNU Go den späteren Ausgang sieht, nicht, wann oder warum er entsteht.', ''];
  if (!erg.gueltig) {
    z.push('## KEIN URTEIL', '', ...erg.gruende.slice(0, 50).map(g => '- ' + g));
    return z.join('\n') + '\n';
  }
  const name = {D: 'D (beide verloren)', G: 'G (geteilt)', S: 'S (beide gewonnen)'};
  for (const s of SCHICHTEN) {
    const S = erg.schichten[s];
    z.push('## ' + name[s], '', '- Wert: ' + S.satzW, '- Änderung seit Zug 100: ' + S.satzD, '',
      '| Zug | Partien | Stellungen | Wert (Mittel [95 %]) | Median, Spannweite je Partie | Änderung seit Zug 100 | Median der Änderung |',
      '|---:|---:|---:|---|---|---|---|');
    for (const r of S.zeilen)
      z.push('| ' + r.zug + ' | ' + r.partien + ' | ' + r.stellungen + ' | ' + iv(r.w) + ' | ' + f(r.wMedian) + ' (' + f(r.wMin) + ' bis '
        + f(r.wMax) + ') | ' + (r.d ? iv(r.d) : '–') + ' | ' + f(r.dMedian) + ' |');
    z.push('| Ende | ' + S.schluss.partien + ' | | Schätzung ' + iv(S.schluss.schaetzung) + '; Harness-Endstand ' + iv(S.schluss.endstand)
      + '; Differenz ' + iv(S.schluss.differenz) + ' | | | |', '');
  }
  return z.join('\n') + '\n';
}

async function main() {
  const [modus, ...rest] = process.argv.slice(2);
  if (modus === 'messen') {
    const [gnugo, roh, aus] = rest;
    pruefe(gnugo, 'messen GNUGO [ROHDATEN] [AUSGABE]');
    const M = await messen(gnugo, roh || ROHDATEN);
    fs.writeFileSync(aus || 'messwerte.json', JSON.stringify(M) + '\n');
  } else if (modus === 'bericht') {
    const [datei, ...o] = rest, opt = {};
    for (let i = 0; i < o.length; i += 2) { if (o[i] === '--aus') opt.aus = o[i + 1]; else throw new Error('Unbekannte Option ' + o[i]); }
    const erg = bericht(JSON.parse(fs.readFileSync(datei, 'utf8'))), aus = opt.aus || path.dirname(datei);
    fs.mkdirSync(aus, {recursive: true});
    fs.writeFileSync(path.join(aus, 'ergebnis.json'), JSON.stringify(erg, null, 1) + '\n');
    const md = berichtMd(erg);
    fs.writeFileSync(path.join(aus, 'bericht.md'), md);
    process.stdout.write(md);
    if (!erg.gueltig) process.exitCode = 1;
  } else throw new Error('messen GNUGO [ROHDATEN] [AUSGABE] · bericht MESSWERTE.json [--aus DIR]');
}
if (require.main === module) main().catch(e => { console.error('KEIN URTEIL: ' + e.message); process.exitCode = 1; });
module.exports = {MESSPUNKTE, GNUGO_VERSION, AUFRUF, ROHDATEN_SHA, befehle, brettAusListen, auswerten, partien, messen,
  gueltigkeit, formulierung, lage, bericht, berichtMd};
