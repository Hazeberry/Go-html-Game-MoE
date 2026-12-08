// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* KataGo als dritte Engine an den strittigen Regionen (docs/zaehlung-katago-vorabfestlegung.md).

   Stufe A (alle 14 Stellungen des Regelurteils, je zwei Läufe in frischen Prozessen): Aufbau wie im Regelurteil,
   Brettvergleich über showboard, final_status_list dead und seki, Besitzwerte aus genau einer abgeschlossenen Suche
   (kata-search_analyze … rootInfo true ownership true) mit der festgelegten Visitszahl.
   Stufe B (nur 212|337 und 41|312, vier Seeds, je zwei Läufe): Fortsetzung mit genmove bis zwei Pässe oder 150 Halbzüge,
   Tot-Listen am Anfang und am Ende, Zählung nach §4 des Regelurteils.
   Bericht: F1 Status der strittigen Steine (GNU Go, Fuego, KataGo), F2 je Region KataGos Z0 gegen App und Fuego,
   F3 Kategorie nach dem Fuego-Verfahren mit KataGo. Gültigkeit §6; Vergleich der Doppelläufe nach §5 Stufe A Nr. 4.

   Verfahren der Doppelläufe (Nachtrag „Verfahren der Doppelläufe“ der Vorabfestlegung): Beide Läufe eines Seeds laufen
   nacheinander im selben Job, je in einem frischen Prozess; die Maschine (CPU-Modell, Merkmale, glibc, Runner-Abbild, Runner)
   wird je Job protokolliert (maschine-*.json) und steht mit dem Ergebnis. `bericht --verfahren alt` liest Läufe nach dem
   früheren Verfahren (Doppelläufe in getrennten Jobs, keine Maschinendateien), zum Beispiel Lauf 3; Standard ist `neu`.

   Aufruf (nur in GitHub Actions, nach Go):
     node auswertung/zaehlung-katago/lauf.js stufe-a --nr N --daten <verz> --katago <bin> --modell <netz> --aus <verz>
     node auswertung/zaehlung-katago/lauf.js stufe-b --nr N --seed J --durchlauf D --daten … --katago … --modell … --aus … [--frist min]
     node auswertung/zaehlung-katago/lauf.js bericht --roh <verz> --aus <verz> --commit <40-hex>
   Exit 0 gültig, 1 KEIN URTEIL oder technischer Ausfall, 2 Bedienfehler. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), {spawnSync} = require('child_process');
const L = require('../endspiel/passregel-lib.js');
const Z = require('../endspiel/passregel-zaehldiagnose.js');
const P = require('../zaehlung-punkte/lauf.js');
const R = require('../zaehlung-regelurteil/lauf.js');
const N = require('../zaehlung-regelurteil/nachrechnung.js');

const WURZEL = path.join(__dirname, '..', '..');
const KONFIG = path.join(__dirname, 'katago.cfg');
const ERGEBNIS = 'docs/daten/zaehlung-punkte/lauf1/ergebnis.json';
const FUEGO_ROH = 'docs/daten/zaehlung-regelurteil/lauf1/rohdaten.tar.gz';
const EINGABEN = {[ERGEBNIS]: '28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a',
  [FUEGO_ROH]: 'ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2'};
const ARCHIV = {'alte PWA|m1.jsonl.gz': 'docs/daten/pwa-vergleich/lauf1/m1.jsonl.gz'};
const VISITS = 1000, SEEDS = 4, SEED0 = 29300000, ZUGGRENZE = 150, KOMI = 7.5, TOLERANZ = 0.001;
/* strittige Steine (§2 F1), Schlüssel = Ende des Einheitsschlüssels */
const STREIT = {'|212|337': ['S4', 'T4', 'S3', 'T2'], '|41|312': ['A18']};
const SP = 'ABCDEFGHJKLMNOPQRST';
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const nrStufeB = ST => ST.map((s, i) => [s, i]).filter(([s]) => Object.keys(STREIT).some(k => s.schluessel.endsWith(k))).map(([, i]) => i);
const seedName = (nr, j) => `zaehlung-katago-${SEED0 + 4 * nr + j}`;

/* ── Antworten lesen ── */
/* showboard: Zeilen „19 X2. . …“, je Punkt zwei Zeichen, das erste ist X, O oder . */
function brettAusShowboard(roh) {
  const b = new Uint8Array(361); let zeilen = 0;
  for (const z of Z.ohneKopf(roh).split('\n')) {
    const m = /^\s?(\d{1,2}) (.*)$/.exec(z);
    if (!m || +m[1] < 1 || +m[1] > 19) continue;
    const y = 19 - +m[1];
    for (let x = 0; x < 19; x++) {
      const c = m[2][2 * x];
      if (c === 'X') b[y * 19 + x] = 1; else if (c === 'O') b[y * 19 + x] = 2;
      else if (c !== '.') throw new Error('showboard unlesbar: ' + JSON.stringify(z.slice(0, 50)));
    }
    zeilen++;
  }
  if (zeilen !== 19) throw new Error(`showboard: ${zeilen} Brettzeilen statt 19`);
  return b;
}
/* kata-search_analyze … rootInfo true ownership true: genau eine Ausgabe; Besitz aus Sicht der gesuchten Farbe,
   umgerechnet auf Schwarz positiv */
function analyseAus(roh, farbe) {
  const t = Z.ohneKopf(roh);
  const v = /rootInfo visits (\d+)/.exec(t), o = /ownership((?: -?[0-9.]+(?:e-?\d+)?){361})(?:\s|$)/.exec(t);
  if (!v) throw new Error('Analyse ohne rootInfo visits');
  if (!o) throw new Error('Analyse ohne 361 Besitzwerte');
  const s = farbe === 1 ? 1 : -1;
  return {visits: +v[1], besitz: o[1].trim().split(/\s+/).map(x => s * Number(x))};
}

/* ── Stellung aufbauen (wie das Regelurteil) ── */
function aufbau(nr, daten) {
  const E = JSON.parse(fs.readFileSync(path.join(WURZEL, ERGEBNIS), 'utf8'));
  const st = R.regionen(E)[nr];
  if (!st) throw new Error('Stellung ' + nr + ' gibt es nicht');
  const a = P.auswahl(P.ladeZeilen(daten)).find(x => x.schluessel === st.schluessel && x.wo === st.wo);
  let befehle, amZug;
  if (st.wo === 'anfang') {
    const rec = L.leseJsonl(path.join(WURZEL, ARCHIV[`${a.r.gruppe}|${a.r.datei}`])).find(q => q.nr === a.r.nr);
    const zf = P.zugfolge(rec, a.r.index);
    if (zf.brett !== a.x.brett) throw new Error('Zugfolge ergibt nicht die Belegung');
    befehle = zf.befehle;
    amZug = (a.r.index + 1) % 2 === 0 ? (rec.beginnt === 'S' ? 1 : 2) : (rec.beginnt === 'S' ? 2 : 1);
  } else { befehle = P.zuegeBelegung(a.x.brett); amZug = 1; }
  return {st, brett: a.x.brett, befehle, amZug};
}

const NB = Array.from({length: 361}, (_, i) => {
  const x = i % 19, y = Math.floor(i / 19), n = [];
  if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19);
  return n;
});
function setze(b, i, f) {
  b[i] = f;
  for (const n of NB[i]) if (b[n] === 3 - f) {
    const s = [n], seen = new Set(s); let frei = 0;
    for (let k = 0; k < s.length; k++) for (const q of NB[s[k]]) { if (!b[q]) frei++; else if (b[q] === 3 - f && !seen.has(q)) { seen.add(q); s.push(q); } }
    if (!frei) for (const x of s) b[x] = 0;
  }
}

/* Ein KataGo-Prozess: Aufbau, Brettvergleich, dann der Ablauf der Stufe */
async function sitzung(opt, seed, fn) {
  const prog = Z.gtpRoh(opt.katago, ['gtp', '-model', opt.modell, '-config', opt.konfig || KONFIG, '-override-config', `nnRandSeed=${seed},searchRandSeed=${seed}`]);
  const log = [];
  const q = async b => { const a = await prog.frage(b); log.push({befehl: b, antwort: a.roh}); if (!a.ok) throw new Error(`„${b}“: ${String(a.roh).slice(0, 120)}`); return a.roh; };
  const erg = {seed};
  try {
    const A = aufbau(opt.nr, opt.daten);
    for (const b of ['boardsize 19', 'clear_board', 'komi ' + KOMI, ...A.befehle]) await q(b);
    const soll = Uint8Array.from(A.brett, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));
    const ist = brettAusShowboard(await q('showboard'));
    for (let i = 0; i < 361; i++) if (ist[i] !== soll[i]) { erg.brettAbweichung = true; throw new Error(`Brett nach dem Aufbau weicht bei ${L.zuGtp(i)} ab`); }
    await fn({q, A, b: soll, erg});
  } catch (e) { erg.fehler = e.message.slice(0, 300); } finally { prog.ende(); }
  erg.log = log;
  return erg;
}
const liste = async (q, art) => [...Z.punkte(await q('final_status_list ' + art))].sort((a, b) => a - b);

async function stufeA(opt) {
  return sitzung(opt, 'zaehlung-katago-a', async ({q, A, erg}) => {
    erg.tot = await liste(q, 'dead');
    erg.seki = await liste(q, 'seki');
    const an = analyseAus(await q(`kata-search_analyze ${A.amZug === 1 ? 'b' : 'w'} rootInfo true ownership true`), A.amZug);
    erg.visits = an.visits; erg.besitz = an.besitz;
    if (an.visits !== (opt.visits || VISITS)) throw new Error(`Suche mit ${an.visits} statt ${opt.visits || VISITS} Visits`);
  });
}
async function stufeB(opt) {
  return sitzung(opt, seedName(opt.nr, opt.seed), async ({q, A, b, erg}) => {
    erg.tot0 = await liste(q, 'dead');
    erg.wert0 = Array.from(R.zaehle(b, erg.tot0));
    let f = A.amZug, paesse = 0, n = 0; erg.zuege = [];
    const ende = opt.fristMin ? Date.now() + opt.fristMin * 60000 : Infinity;
    while (paesse < 2 && n < ZUGGRENZE) {
      if (Date.now() > ende) throw new Error(`Zeitgrenze des Jobs erreicht (${opt.fristMin} min, nach ${n} Halbzügen)`);
      const z = Z.ohneKopf(await q('genmove ' + (f === 1 ? 'b' : 'w'))).trim().toUpperCase();
      if (z === 'PASS') paesse++;
      else {
        if (!/^[A-HJ-T]([1-9]|1[0-9])$/.test(z)) throw new Error('genmove unlesbar: ' + z);
        const i = L.vonGtp(z); if (b[i]) throw new Error('genmove auf besetztes Feld ' + z);
        setze(b, i, f); paesse = 0;
      }
      erg.zuege.push(z); n++; f = 3 - f;
    }
    erg.zuggrenze = paesse < 2;
    const ist = brettAusShowboard(await q('showboard'));
    for (let i = 0; i < 361; i++) if (ist[i] !== b[i]) { erg.brettAbweichung = true; throw new Error(`Brett nach der Fortsetzung weicht bei ${L.zuGtp(i)} ab`); }
    erg.totEnde = await liste(q, 'dead');
    erg.wertEnde = Array.from(R.zaehle(b, erg.totEnde));
  });
}

/* ── Vergleich der Doppelläufe (§5 Stufe A Nr. 4) ── */
function vergleicheA(l1, l2) {
  const g = [];
  if (l1.fehler || l2.fehler) return [`technischer Ausfall: ${l1.fehler || l2.fehler}`];
  if (l1.tot.join() !== l2.tot.join()) g.push('Tot-Listen ungleich');
  if (l1.seki.join() !== l2.seki.join()) g.push('Seki-Listen ungleich');
  if (l1.visits !== l2.visits) g.push('Visits ungleich');
  const d = Math.max(...l1.besitz.map((x, i) => Math.abs(x - l2.besitz[i])));
  if (!(d <= TOLERANZ)) g.push(`Besitzwert weicht um ${d.toFixed(4)} ab`);
  return g;
}
/* Ein technischer Ausfall in einem der beiden Läufe ist U für F3 (§6, letzter Absatz), kein Vergleichsfehler */
function vergleicheB(l1, l2) {
  const g = [];
  if (l1.fehler || l2.fehler) return g;
  if (l1.zuege.join() !== l2.zuege.join()) g.push('Zugfolgen ungleich');
  if (l1.tot0.join() !== l2.tot0.join() || l1.totEnde.join() !== l2.totEnde.join()) g.push('Tot-Listen ungleich');
  return g;
}

/* Fuegos Tot-Listen und Zählungen aus den Rohdaten des Regelurteils (erster Seed) */
function fuegoDaten() {
  const v = fs.mkdtempSync(path.join(os.tmpdir(), 'katago-fuego-'));
  if (spawnSync('tar', ['-xzf', path.join(WURZEL, FUEGO_ROH), '-C', v]).status !== 0) throw new Error('Fuego-Rohdaten nicht entpackbar');
  const r = {};
  for (const f of fs.readdirSync(path.join(v, 'roh'))) { const s = JSON.parse(fs.readFileSync(path.join(v, 'roh', f), 'utf8')); r[s.nr] = s.seeds[0]; }
  return r;
}

/* ── Bericht ── */
/* Maschinenprüfung (Verfahren neu): je Job eine Maschinendatei mit CPU-Modell und Abbild; beide Läufe eines Paares nennen denselben
   Runner wie diese Datei (belegt „im selben Job“) */
function pruefeMaschine(m, paar, wo, gruende) {
  if (!m) { gruende.push(`${wo}: Maschine nicht protokolliert`); return; }
  if (!m.modell || !m.abbild) gruende.push(`${wo}: Maschinenprotokoll ohne CPU-Modell oder Abbild`);
  for (const l of paar) if (!l.runner || l.runner !== m.runner) gruende.push(`${wo}: Durchlauf ${l.durchlauf} nicht auf dem Runner des Maschinenprotokolls (${l.runner} statt ${m.runner})`);
  if (paar.length === 2 && paar[0].runner !== paar[1].runner) gruende.push(`${wo}: Durchläufe nicht im selben Job (${paar[0].runner} und ${paar[1].runner})`);
}
function bericht(roh, E, fuego, verfahren = 'neu') {
  const gruende = [], ST = R.regionen(E), nrB = nrStufeB(ST), neu = verfahren === 'neu', masch = roh.maschine || {a: {}, b: {}}, maschinen = [];
  if (verfahren !== 'neu' && verfahren !== 'alt') gruende.push(`unbekanntes Verfahren ${verfahren}`);
  for (const [datei, soll] of Object.entries(EINGABEN)) { const ist = sha256(fs.readFileSync(path.join(WURZEL, datei))); if (ist !== soll) gruende.push(`${datei}: SHA-256 ${ist}`); }
  if (ST.length !== 14) gruende.push(`${ST.length} Stellungen statt 14`);
  if (ST.reduce((s, x) => s + x.regionen.length, 0) !== 19) gruende.push('nicht 19 Regionen');
  if (nrB.length !== 2) gruende.push('Stellungen der Stufe B nicht eindeutig');
  const f1 = [], f2 = [], f3 = [];
  for (let nr = 0; nr < ST.length; nr++) {
    const st = ST[nr], a = roh.a[nr];
    if (!a || a.length !== 2) { gruende.push(`Stufe A, Stellung ${nr}: ${a ? a.length : 0} Läufe statt 2`); continue; }
    for (const l of a) if (l.brettAbweichung) gruende.push(`Stufe A, Stellung ${nr}: ${l.fehler}`);
    const v = vergleicheA(a[0], a[1]);
    if (v.length) { gruende.push(`Stufe A, Stellung ${nr}: ${v.join('; ')}`); continue; }
    if (neu) { pruefeMaschine(masch.a[nr], a, `Stufe A, Stellung ${nr}`, gruende); if (masch.a[nr]) maschinen.push({job: `Stufe A, Stellung ${nr}`, ...masch.a[nr]}); }
    const k = a[0];
    const brettStr = roh.brett[nr], bb = Uint8Array.from(brettStr, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));
    const zu = R.zuordnungen(brettStr, st.gnugoTote, st.stellen), zk = R.zaehle(bb, k.tot);
    const fu = fuego[nr]; if (!fu || !fu.wert0) { gruende.push(`Fuego-Daten zu Stellung ${nr} fehlen`); continue; }
    const totK = new Set(k.tot), sekiK = new Set(k.seki), totG = new Set(st.gnugoTote.map(L.vonGtp)), totF = new Set(fu.tot0);
    for (const [suffix, steine] of Object.entries(STREIT)) if (st.schluessel.endsWith(suffix)) for (const s of steine) {
      const i = L.vonGtp(s);
      if (!bb[i]) { gruende.push(`strittiger Stein ${s} steht nicht auf dem Brett`); continue; }
      const kat = totK.has(i) ? 'tot' : sekiK.has(i) ? 'Seki' : 'lebend', katL = kat === 'tot' ? 'tot' : 'lebend';
      const gnu = totG.has(i) ? 'tot' : 'lebend', fue = totF.has(i) ? 'tot' : 'lebend';
      f1.push({einheit: st.schluessel, stein: s, farbe: bb[i] === 1 ? 'S' : 'W', gnugo: gnu, fuego: fue, katago: kat,
        besitzSchwarz: +k.besitz[i].toFixed(4), vermerk: katL === gnu && katL === fue ? 'wie beide' : katL === gnu ? 'wie GNU Go' : katL === fue ? 'wie Fuego' : 'wie keiner'});
    }
    for (const reg of st.regionen) {
      const idx = reg.punkte.map(L.vonGtp), z0 = idx.map(i => zk[i]), app = idx.map(i => zu.app[i]), zf = idx.map(i => fu.wert0[i]);
      const nah = [...N.angrenzend(bb, reg.punkte)];
      f2.push({einheit: st.schluessel, wo: st.wo, punkte: reg.punkte, rand: reg.rand, z0, appGleich: app.join() === z0.join(), fuegoGleich: zf.join() === z0.join(),
        besitz: idx.map(i => +k.besitz[i].toFixed(3)),
        abweichendGnu: nah.filter(i => totK.has(i) !== totG.has(i)).map(L.zuGtp), abweichendFuego: nah.filter(i => totK.has(i) !== totF.has(i)).map(L.zuGtp)});
      if (nrB.includes(nr)) {
        const seeds = [];
        for (let j = 0; j < SEEDS; j++) {
          const b = (roh.b[nr] || {})[j] || [];
          if (b.length !== 2) { gruende.push(`Stufe B, Stellung ${nr}, Seed ${j}: ${b.length} Läufe statt 2`); continue; }
          for (const l of b) if (l.brettAbweichung) gruende.push(`Stufe B, Stellung ${nr}, Seed ${j}: ${l.fehler}`);
          const vb = vergleicheB(b[0], b[1]);
          if (vb.length) gruende.push(`Stufe B, Stellung ${nr}, Seed ${j}: ${vb.join('; ')}`);
          if (neu) pruefeMaschine((masch.b[nr] || {})[j], b, `Stufe B, Stellung ${nr}, Seed ${j}`, gruende);
          if (neu && ((masch.b[nr] || {})[j]) && !maschinen.some(m => m.job === `Stufe B, Stellung ${nr}, Seed ${j}`)) maschinen.push({job: `Stufe B, Stellung ${nr}, Seed ${j}`, ...masch.b[nr][j]});
          seeds.push(b[0].fehler ? b[0] : b[1].fehler ? b[1] : b[0]);
          seeds[seeds.length - 1].maschine = (masch.b[nr] || {})[j] ? {modell: masch.b[nr][j].modell, abbild: masch.b[nr][j].abbild} : null;
        }
        if (seeds.length === SEEDS) {
          const kat = R.kategorie({...reg, app: zu.app, gnu: zu.gnu}, seeds);
          const zfE = idx.map(i => (fu.wertEnde || fu.wert0)[i]), erg = kat.z1 || kat.z0;
          f3.push({einheit: st.schluessel, punkte: reg.punkte, ...kat, wieFuego: erg ? erg.join() === zfE.join() : null,
            fortsetzungen: seeds.map(s => ({seed: s.seed, halbzuege: s.zuege ? s.zuege.length : null, zuggrenze: !!s.zuggrenze, fehler: s.fehler || null, maschine: s.maschine || null}))});
        }
      }
    }
  }
  if (f2.length !== 19) gruende.push(`${f2.length} Regionen in F2 statt 19`);
  if (f1.length !== 5) gruende.push(`${f1.length} strittige Steine statt 5`);
  if (neu && maschinen.length !== 14 + 2 * SEEDS) gruende.push(`${maschinen.length} Maschinenprotokolle statt ${14 + 2 * SEEDS}`);
  return {gueltig: gruende.length === 0, gruende: [...new Set(gruende)], verfahren, f1, f2, f3, maschinen};
}
function berichtMd(B, kopf) {
  const k = s => s.split('|').slice(2).join('|').replace(/\|/g, '\\|'), z = [];
  z.push('# KataGo als dritte Engine an den strittigen Regionen', '', 'Vorabfestlegung: docs/zaehlung-katago-vorabfestlegung.md. Drei Programmurteile nebeneinander, keine Mehrheitsentscheidung.',
    `Commit ${kopf.commit}. ${kopf.netz ? 'Netz ' + kopf.netz + '.' : ''} Verfahren der Doppelläufe: ${B.verfahren === 'neu' ? 'beide Läufe eines Seeds nacheinander im selben Job (je frischer Prozess), Maschine je Job protokolliert' : 'alt (Doppelläufe in getrennten Jobs, keine Maschinenprotokolle)'}.`, '', B.gueltig ? '**Gültig.**' : `**KEIN URTEIL.** ${B.gruende.join(' | ')}`, '',
    '## F1 Status der strittigen Steine', '', '| Einheit | Stein | Farbe | GNU Go | Fuego | KataGo | Besitz (Schwarz +) | Vermerk |', '|---|---|---|---|---|---|---:|---|');
  for (const r of B.f1) z.push(`| ${k(r.einheit)} | ${r.stein} | ${r.farbe} | ${r.gnugo} | ${r.fuego} | ${r.katago} | ${r.besitzSchwarz} | ${r.vermerk} |`);
  z.push('', '## F2 Zählung nach §4 mit KataGos Tot-Liste', '', '| Einheit | Lage | Punkte | Rand | KataGo = App | KataGo = Fuego | Tot-Status anders als GNU Go | anders als Fuego |', '|---|---|---:|---|---|---|---|---|');
  for (const r of B.f2) z.push(`| ${k(r.einheit)} | ${r.wo} | ${r.punkte.length} | ${r.rand} | ${r.appGleich ? 'ja' : 'nein'} | ${r.fuegoGleich ? 'ja' : 'nein'} | ${r.abweichendGnu.join(' ') || '–'} | ${r.abweichendFuego.join(' ') || '–'} |`);
  for (const g of ['SW', 'eine']) {
    const rs = B.f2.filter(r => (g === 'SW') === (r.rand === 'SW'));
    z.push('', `- ${g === 'SW' ? 'beide Randfarben' : 'eine Randfarbe'}: ${rs.length} Regionen; KataGo = App in ${rs.filter(r => r.appGleich).length}, KataGo = Fuego in ${rs.filter(r => r.fuegoGleich).length}`);
  }
  z.push('', '## F3 Fortsetzung (Stufe B)', '', '| Einheit | Punkte | Kategorie | Grund / Vermerk | wie Fuego | Halbzüge je Seed |', '|---|---:|---|---|---|---|');
  for (const r of B.f3) z.push(`| ${k(r.einheit)} | ${r.punkte.length} | ${r.kat} | ${r.grund || (r.kat === 'N' ? `App ${r.appGleichZ1 ? 'gleich' : 'ungleich'}, GNU Go ${r.gnuGleichZ1 ? 'gleich' : 'ungleich'}` : '')} | ${r.wieFuego === null ? '–' : r.wieFuego ? 'ja' : 'nein'} | ${r.fortsetzungen.map(f => `${f.halbzuege ?? '–'}${f.zuggrenze ? '!' : ''}`).join(', ')} |`);
  z.push('', '„!“ = Zuggrenze erreicht. Seki zählt in F1 gegenüber den Tot-Listen von GNU Go und Fuego als lebend.');
  if (B.maschinen && B.maschinen.length) {
    z.push('', '## Maschinen (je Job)', '', 'Die Reproduzierbarkeit der Doppelläufe gilt für die hier protokollierte Maschine. Bei 41|312, Seed 2, trat je beobachteter Runner-Variante genau eine Zugfolge auf. Welches Merkmal der Variante den Unterschied verursachte, bleibt offen. Ergebnisse von Jobs mit verschiedenen CPU-Modellen sind nicht gleichzusetzen.', '',
      '| Job | CPU | FMA | AVX2 | AVX-512 | glibc | Abbild | Runner |', '|---|---|---|---|---|---|---|---|');
    for (const m of B.maschinen) z.push(`| ${m.job} | ${m.modell} | ${m.merkmale && m.merkmale.fma ? 'ja' : 'nein'} | ${m.merkmale && m.merkmale.avx2 ? 'ja' : 'nein'} | ${m.merkmale && m.merkmale.avx512f ? 'ja' : 'nein'} | ${m.glibc} | ${m.abbild} | ${m.runner} |`);
    const modelle = [...new Set(B.maschinen.filter(m => /^Stufe B/.test(m.job)).map(m => m.modell))];
    z.push('', `CPU-Modelle in Stufe B (F3): ${modelle.length ? modelle.join('; ') : '–'}.`);
  }
  return z.join('\n') + '\n';
}
function ladeRoh(verz) {
  const roh = {a: {}, b: {}, brett: {}, maschine: {a: {}, b: {}}};
  for (const f of fs.readdirSync(verz)) {
    let m;
    if ((m = /^stufe-a-(\d+)-(\d)\.json$/.exec(f))) { const r = JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8')); (roh.a[+m[1]] = roh.a[+m[1]] || [])[+m[2] - 1] = r; roh.brett[+m[1]] = r.brett; }
    else if ((m = /^maschine-a-(\d+)\.json$/.exec(f))) roh.maschine.a[+m[1]] = JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8'));
    else if ((m = /^maschine-b-(\d+)-(\d)\.json$/.exec(f))) { const n = +m[1]; roh.maschine.b[n] = roh.maschine.b[n] || {}; roh.maschine.b[n][+m[2]] = JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8')); }
    else if ((m = /^stufe-b-(\d+)-(\d)-(\d)\.json$/.exec(f))) { const r = JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8')); const n = +m[1], j = +m[2]; roh.b[n] = roh.b[n] || {}; (roh.b[n][j] = roh.b[n][j] || [])[+m[3] - 1] = r; }
  }
  for (const n of Object.keys(roh.a)) roh.a[n] = roh.a[n].filter(Boolean);
  for (const n of Object.keys(roh.b)) for (const j of Object.keys(roh.b[n])) roh.b[n][j] = roh.b[n][j].filter(Boolean);
  return roh;
}

async function main() {
  const a = process.argv.slice(2), befehl = a.shift(), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(nr|seed|durchlauf|daten|katago|modell|konfig|aus|roh|commit|netz|frist|verfahren)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (befehl === 'stufe-a' || befehl === 'stufe-b') {
    if (!/^\d+$/.test(o.nr || '') || !o.daten || !o.katago || !o.modell || !o.aus || (befehl === 'stufe-b' && (!/^[0-3]$/.test(o.seed || '') || !/^[12]$/.test(o.durchlauf || '')))) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    const opt = {nr: +o.nr, seed: +o.seed, daten: o.daten, katago: o.katago, modell: o.modell, konfig: o.konfig, fristMin: o.frist ? +o.frist : 0};
    const A = aufbau(opt.nr, opt.daten);
    fs.mkdirSync(o.aus, {recursive: true});
    const laeufe = befehl === 'stufe-a' ? [1, 2] : [+o.durchlauf];
    let ok = true;
    for (const d of laeufe) {
      const r = befehl === 'stufe-a' ? await stufeA(opt) : await stufeB(opt);
      r.nr = opt.nr; r.schluessel = A.st.schluessel; r.wo = A.st.wo; r.brett = A.brett; r.amZug = A.amZug; r.durchlauf = d; r.runner = process.env.RUNNER_NAME || null;
      const datei = befehl === 'stufe-a' ? `stufe-a-${opt.nr}-${d}.json` : `stufe-b-${opt.nr}-${opt.seed}-${d}.json`;
      fs.writeFileSync(path.join(o.aus, datei), JSON.stringify(r) + '\n');
      console.log(`${datei}: ${r.fehler ? 'Fehler ' + r.fehler : 'ok'}${r.zuege ? `, ${r.zuege.length} Halbzüge${r.zuggrenze ? ' (Zuggrenze)' : ''}` : ''}`);
      if (r.fehler && befehl === 'stufe-a') ok = false;
    }
    process.exit(ok ? 0 : 1);
  }
  if (befehl === 'bericht') {
    if (!o.roh || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf: bericht --roh verz --aus verz --commit <40-hex>'); process.exit(2); }
    const E = JSON.parse(fs.readFileSync(path.join(WURZEL, ERGEBNIS), 'utf8'));
    const B = bericht(ladeRoh(o.roh), E, fuegoDaten(), o.verfahren || 'neu');
    fs.mkdirSync(o.aus, {recursive: true});
    fs.writeFileSync(path.join(o.aus, 'katago.json'), JSON.stringify({commit: o.commit, netz: o.netz || null, ...B}, null, 1) + '\n');
    const md = berichtMd(B, {commit: o.commit, netz: o.netz});
    fs.writeFileSync(path.join(o.aus, 'bericht.md'), md); console.log(md);
    process.exit(B.gueltig ? 0 : 1);
  }
  console.error('Befehl: stufe-a, stufe-b oder bericht'); process.exit(2);
}

if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
module.exports = {brettAusShowboard, analyseAus, aufbau, stufeA, stufeB, vergleicheA, vergleicheB, bericht, berichtMd, ladeRoh, fuegoDaten, nrStufeB, seedName,
  STREIT, VISITS, SEEDS, SEED0, ZUGGRENZE, TOLERANZ, KONFIG, EINGABEN};
