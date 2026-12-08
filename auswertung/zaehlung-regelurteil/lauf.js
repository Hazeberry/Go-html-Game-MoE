// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Regelurteil an den 19 strittigen Regionen mit Fuego (docs/zaehlung-regelurteil-vorabfestlegung.md, Nachträge
   „Entscheidungen“ und „Verfahren mit Fuego“).

   Je Stellung (14) und Seed (4): Fuego baut die Stellung auf (Zugfolge aus dem Archiv, für die Endstellung die Belegung),
   nennt seine toten Steine (Ausgangsurteil Z0), spielt für beide Farben bis zu zwei Pässen in Folge oder höchstens 150
   weiteren Halbzügen und nennt am Ende wieder seine toten Steine (Zj). Jeder Lauf zweimal, die Antworten müssen gleich
   sein. Gezählt wird nach §4: tote Steine entfernen, ein Stein zählt für seine Farbe, ein leerer Punkt für die einzige
   Randfarbe seiner leeren Region, sonst für niemanden (auch der Punkt eines entfernten toten Steins).

   KEIN URTEIL für den ganzen Lauf, wenn zwei Läufe mit demselben Seed ungleich antworten oder Fuegos Brett nicht der
   Belegung gleicht (Absatz „Gültigkeit“, strenger als Nr. 3; Nachtrag „Umsetzung“).
   Kategorie je Region (mechanisch): U bei Ausfall, bei uneinigem Ausgangsurteil, wenn eine Fortsetzung die Zuggrenze
   erreicht oder wenn Z1..Z4 nicht gleich sind; sonst A/G/K (fertig: alle Zj = Z0) oder N (alle Zj gleich, ≠ Z0).

   Aufruf:
     node auswertung/zaehlung-regelurteil/lauf.js stellung --nr N --daten <entpacktes bericht.zip> --fuego <pfad> --aus <verz>
     node auswertung/zaehlung-regelurteil/lauf.js bericht --roh <verz mit stellung-*.json> --aus <verz> --commit <sha>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler. Läuft nur in GitHub Actions, nach Go (CLAUDE.md). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const L = require('../endspiel/passregel-lib.js');
const Z = require('../endspiel/passregel-zaehldiagnose.js');
const P = require('../zaehlung-punkte/lauf.js');

const WURZEL = path.join(__dirname, '..', '..');
const ERGEBNIS = 'docs/daten/zaehlung-punkte/lauf1/ergebnis.json';
const SEEDS = 4, SEED0 = 29200000, ZUGGRENZE = 150, SIMS = 10000, KOMI = 7.5;
const ARCHIV = {'alte PWA|m1.jsonl.gz': 'docs/daten/pwa-vergleich/lauf1/m1.jsonl.gz'};
const KATEGORIEN = ['A', 'G', 'N', 'K', 'U'];
const NB = Array.from({length: 361}, (_, i) => {
  const x = i % 19, y = Math.floor(i / 19), n = [];
  if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19);
  return n;
});
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const SP = 'ABCDEFGHJKLMNOPQRST';

/* ── Einheiten (§3): Regionen aus ergebnis.json, Zugfolge für Anfang, Belegung für Ende ── */
function regionen(E) {
  const st = [];
  for (const e of E.stellungen) {
    const w = e.wo === 'anfang' ? e.wege.zugfolge : e.wege.belegung;
    if (!w || !w.regionen.length) continue;
    st.push({schluessel: e.schluessel, wo: e.wo, gnugoTote: w.tote, stellen: w.stellen,
      regionen: w.regionen.map(r => ({punkte: r.punkte, rand: r.rand, klassen: r.klassen}))});
  }
  return st;
}

/* §4: Wert je Punkt (+1 Schwarz, −1 Weiß, 0 niemand) nach Entfernen der toten Steine */
function zaehle(brett, tot) {
  const b = Uint8Array.from(brett); for (const i of tot) b[i] = 0;
  const w = new Int8Array(361), seen = new Uint8Array(361);
  for (let i = 0; i < 361; i++) {
    if (b[i]) { w[i] = b[i] === 1 ? 1 : -1; continue; }
    if (seen[i]) continue;
    const q = [i]; seen[i] = 1; let rand = 0;
    for (let k = 0; k < q.length; k++) for (const n of NB[q[k]]) { if (!b[n]) { if (!seen[n]) { seen[n] = 1; q.push(n); } } else rand |= b[n]; }
    const v = rand === 1 ? 1 : rand === 2 ? -1 : 0;
    for (const p of q) w[p] = v;
  }
  return w;
}
/* App- und GNU-Go-Zuordnung je Regionspunkt aus der Diagnose: App = Flächenregel auf GNU Gos Tot-Liste; GNU Go = App −
   Beitrag an den abweichenden Punkten */
function zuordnungen(brettStr, gnugoTote, stellen) {
  const app = zaehle(Uint8Array.from(brettStr, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0)), gnugoTote.map(L.vonGtp));
  const gnu = Int8Array.from(app);
  for (const s of stellen) gnu[L.vonGtp(s.punkt)] = app[L.vonGtp(s.punkt)] - s.beitrag;
  return {app, gnu};
}
const vektor = (w, punkte) => punkte.map(p => w[L.vonGtp(p)]);
const gleich = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);

/* Kategorie einer Region aus Z0 (je Seed) und Zj (je Seed) */
function kategorie(r, seeds) {
  const ausfall = seeds.filter(s => s.fehler);
  if (ausfall.length) return {kat: 'U', grund: 'technischer Ausfall: ' + ausfall.map(s => `Seed ${s.seed}: ${s.fehler}`).join('; ')};
  const z0 = seeds.map(s => vektor(s.wert0, r.punkte));
  if (!z0.every(v => gleich(v, z0[0]))) return {kat: 'U', grund: 'Ausgangsurteil uneinig (Tot-Status je Seed verschieden)', z0};
  const grenze = seeds.filter(s => s.zuggrenze);
  if (grenze.length) return {kat: 'U', grund: `Zuggrenze erreicht (Seed ${grenze.map(s => s.seed).join(', ')})`, z0: z0[0]};
  const zj = seeds.map(s => vektor(s.wertEnde, r.punkte));
  if (!zj.every(v => gleich(v, zj[0]))) return {kat: 'U', grund: 'Fortsetzungen uneinig', z0: z0[0], zj};
  const app = vektor(r.app, r.punkte), gnu = vektor(r.gnu, r.punkte);
  if (gleich(zj[0], z0[0])) return {kat: gleich(app, z0[0]) ? 'A' : gleich(gnu, z0[0]) ? 'G' : 'K', z0: z0[0], z1: zj[0]};
  return {kat: 'N', z0: z0[0], z1: zj[0], appGleichZ1: gleich(app, zj[0]), gnuGleichZ1: gleich(gnu, zj[0])};
}

/* ── Fuego ── */
const KOPF = seed => ['boardsize 19', 'clear_board', 'go_rules chinese', 'komi ' + KOMI, 'deterministic_mode', 'uct_param_player ponder 0',
  'uct_param_player resign_threshold 0', 'uct_param_player max_games ' + SIMS, 'set_random_seed ' + seed];
function setze(b, i, f) {
  b[i] = f;
  for (const n of NB[i]) if (b[n] === 3 - f) {
    const s = [n], seen = new Set(s); let frei = 0;
    for (let k = 0; k < s.length; k++) for (const q of NB[s[k]]) { if (!b[q]) frei++; else if (b[q] === 3 - f && !seen.has(q)) { seen.add(q); s.push(q); } }
    if (!frei) for (const x of s) b[x] = 0;
  }
}
const steineAus = roh => Z.punkte(roh);
async function fortsetzung(fuego, seed, aufbau, brettStr, amZug) {
  const prog = Z.gtpRoh(fuego, ['--nobook', '--quiet']), log = [];
  const q = async b => { const a = await prog.frage(b); log.push({befehl: b, antwort: a.roh}); if (!a.ok) throw new Error(`„${b}“: ${a.roh.slice(0, 120)}`); return a.roh; };   /* Rohantwort; Nutzdaten nur über Z.punkte / Z.ohneKopf */
  const erg = {seed, log};
  try {
    for (const b of [...KOPF(seed), ...aufbau]) await q(b);
    const b = Uint8Array.from(brettStr, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));
    for (const [farbe, f] of [['black', 1], ['white', 2]]) {
      const bei = steineAus(await q('list_stones ' + farbe));
      for (let i = 0; i < 361; i++) if ((b[i] === f) !== bei.has(i)) { erg.brettAbweichung = true; throw new Error(`Brett nach dem Aufbau weicht bei ${L.zuGtp(i)} ab`); }
    }
    erg.tot0 = [...steineAus(await q('final_status_list dead'))];
    erg.wert0 = Array.from(zaehle(b, erg.tot0));
    let f = amZug, paesse = 0, n = 0; erg.zuege = [];
    while (paesse < 2 && n < ZUGGRENZE) {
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
    for (const [farbe, fb] of [['black', 1], ['white', 2]]) {
      const bei = steineAus(await q('list_stones ' + farbe));
      for (let i = 0; i < 361; i++) if ((b[i] === fb) !== bei.has(i)) { erg.brettAbweichung = true; throw new Error(`Brett nach der Fortsetzung weicht bei ${L.zuGtp(i)} ab`); }
    }
    erg.totEnde = [...steineAus(await q('final_status_list dead'))];
    erg.wertEnde = Array.from(zaehle(b, erg.totEnde));
  } catch (e) { erg.fehler = e.message.slice(0, 200); } finally { prog.ende(); }
  return erg;
}

/* Eine Stellung: vier Seeds, je zweimal */
async function stellung(opt) {
  const E = JSON.parse(fs.readFileSync(path.join(WURZEL, ERGEBNIS), 'utf8'));
  const st = regionen(E)[opt.nr];
  if (!st) throw new Error('Stellung ' + opt.nr + ' gibt es nicht');
  const a = P.auswahl(P.ladeZeilen(opt.daten)).find(x => x.schluessel === st.schluessel && x.wo === st.wo);
  let aufbau, amZug;
  if (st.wo === 'anfang') {
    const rec = L.leseJsonl(path.join(WURZEL, ARCHIV[`${a.r.gruppe}|${a.r.datei}`])).find(q => q.nr === a.r.nr);
    const zf = P.zugfolge(rec, a.r.index);
    if (zf.brett !== a.x.brett) throw new Error('Zugfolge ergibt nicht die Belegung');
    aufbau = zf.befehle;
    amZug = (a.r.index + 1) % 2 === 0 ? (rec.beginnt === 'S' ? 1 : 2) : (rec.beginnt === 'S' ? 2 : 1);
  } else {
    aufbau = P.zuegeBelegung(a.x.brett);
    amZug = 1;   /* Endstellung: keine Zugfolge gespeichert; Schwarz beginnt (festgelegt im Nachtrag „Umsetzung“) */
  }
  const seeds = [];
  for (let j = 0; j < SEEDS; j++) {
    const seed = SEED0 + 4 * opt.nr + j;
    const l1 = await fortsetzung(opt.fuego, seed, aufbau, a.x.brett, amZug), l2 = await fortsetzung(opt.fuego, seed, aufbau, a.x.brett, amZug);
    const gleichLauf = l1.log.length === l2.log.length && l1.log.every((e, k) => e.antwort === l2.log[k].antwort);
    if (!gleichLauf) { l1.ungleich = true; if (!l1.fehler) l1.fehler = 'zwei Läufe mit demselben Seed ungleich'; }
    seeds.push(l1);
  }
  return {nr: opt.nr, schluessel: st.schluessel, wo: st.wo, brett: a.x.brett, amZug, gnugoTote: st.gnugoTote, stellen: st.stellen,
    regionen: st.regionen, seeds: seeds.map(({log, ...s}) => s), logSeed1: seeds[0].log};
}

/* ── Bericht ── */
function bericht(roh, E) {
  const gruende = [], soll = regionen(E);
  if (soll.length !== 14) gruende.push(`${soll.length} Stellungen mit Region statt 14`);
  if (soll.reduce((s, x) => s + x.regionen.length, 0) !== 19) gruende.push('nicht 19 Regionen');
  const urteile = [];
  for (let nr = 0; nr < soll.length; nr++) {
    const r = roh.find(x => x.nr === nr);
    if (!r) { gruende.push(`Stellung ${nr} fehlt`); continue; }
    if (r.schluessel !== soll[nr].schluessel || r.wo !== soll[nr].wo) { gruende.push(`Stellung ${nr}: falsche Einheit`); continue; }
    if (r.seeds.length !== SEEDS) gruende.push(`Stellung ${nr}: ${r.seeds.length} Seeds`);
    /* Gültigkeit (Nachtrag „Verfahren mit Fuego“): ungleiche Doppelläufe oder ein Brett, das nicht der Belegung gleicht,
       machen den ganzen Lauf ungültig, nicht nur die Region (Nachtrag „Umsetzung“ Nr. 1) */
    for (const s of r.seeds) {
      if (s.ungleich) gruende.push(`Stellung ${nr}, Seed ${s.seed}: zwei Läufe ungleich`);
      if (s.brettAbweichung) gruende.push(`Stellung ${nr}, Seed ${s.seed}: ${s.fehler}`);
    }
    const zu = zuordnungen(r.brett, r.gnugoTote, r.stellen);
    for (const reg of soll[nr].regionen) {
      const k = kategorie({...reg, app: zu.app, gnu: zu.gnu}, r.seeds);
      const totFuego = r.seeds[0].tot0 ? r.seeds[0].tot0.map(L.zuGtp).sort() : null;
      const totAbweichung = totFuego ? totFuego.join(' ') !== [...r.gnugoTote].sort().join(' ') : null;
      urteile.push({schluessel: r.schluessel, wo: r.wo, punkte: reg.punkte, rand: reg.rand, klassen: reg.klassen, ...k,
        totStatusWieGnuGo: totAbweichung === null ? null : !totAbweichung,
        fortsetzungen: r.seeds.map(s => ({seed: s.seed, zuege: s.zuege ? s.zuege.length : null, zuggrenze: !!s.zuggrenze, fehler: s.fehler || null}))});
    }
  }
  if (urteile.length !== 19) gruende.push(`${urteile.length} Urteile statt 19`);
  for (const u of urteile) if (!KATEGORIEN.includes(u.kat)) gruende.push('unbekannte Kategorie ' + u.kat);
  return {gueltig: gruende.length === 0, gruende, urteile};
}
function berichtMd(B, kopf) {
  const z = [], gruppe = u => (u.rand === 'SW' ? 'beide Randfarben' : 'eine Randfarbe');
  z.push('# Regelurteil an den strittigen Regionen (Fuego)', '', 'Vorabfestlegung: docs/zaehlung-regelurteil-vorabfestlegung.md. Urteil eines Programms (Fuego, 10 000 Simulationen je Zug), kein menschliches Regelurteil.',
    `Commit ${kopf.commit}.`, '', B.gueltig ? '**Gültig.**' : `**KEIN URTEIL.** ${B.gruende.join(' | ')}`, '',
    '| Einheit | Lage | Region (Punkte) | Rand | Klassen | Kategorie | Grund / Vermerk | Tot-Status wie GNU Go | Fortsetzungen (Halbzüge, Zuggrenze) |',
    '|---|---|---|---|---|---|---|---|---|');
  for (const u of B.urteile) {
    const verm = u.grund || (u.kat === 'N' ? `nach Ausspielen: App ${u.appGleichZ1 ? 'gleich' : 'ungleich'}, GNU Go ${u.gnuGleichZ1 ? 'gleich' : 'ungleich'}` : '');
    z.push(`| ${u.schluessel.replace(/\|/g, '\\|')} | ${u.wo} | ${u.punkte.length}: ${u.punkte.slice(0, 6).join(' ')}${u.punkte.length > 6 ? ' …' : ''} | ${u.rand} | ${u.klassen.join('/')} | ${u.kat} | ${verm} | ${u.totStatusWieGnuGo === null ? '–' : u.totStatusWieGnuGo ? 'ja' : 'nein'} | ${u.fortsetzungen.map(f => `${f.zuege ?? '–'}${f.zuggrenze ? '!' : ''}`).join(', ')} |`);
  }
  z.push('', '## Je Gruppe', '');
  for (const g of ['beide Randfarben', 'eine Randfarbe']) {
    const u = B.urteile.filter(x => gruppe(x) === g);
    z.push(`- ${g}: ${u.length} Regionen; unfertig (N) ${u.filter(x => x.kat === 'N').length}; App entspricht der Flächenregel (A) ${u.filter(x => x.kat === 'A').length}; ` +
      `GNU Go (G) ${u.filter(x => x.kat === 'G').length}; keine (K) ${u.filter(x => x.kat === 'K').length}; kein Urteil (U) ${u.filter(x => x.kat === 'U').length}`);
  }
  z.push('', '„!“ = Zuggrenze erreicht.');
  return z.join('\n') + '\n';
}

async function main() {
  const a = process.argv.slice(2), befehl = a.shift(), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(nr|daten|fuego|aus|roh|commit)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (befehl === 'stellung') {
    if (!/^\d+$/.test(o.nr || '') || !o.daten || !o.fuego || !o.aus) { console.error('Aufruf: stellung --nr N --daten verz --fuego pfad --aus verz'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const r = await stellung({nr: +o.nr, daten: o.daten, fuego: o.fuego});
    fs.writeFileSync(path.join(o.aus, `stellung-${o.nr}.json`), JSON.stringify(r) + '\n');
    console.log(`${r.schluessel} ${r.wo}: ${r.seeds.map(s => s.fehler ? 'Fehler ' + s.fehler : `${s.zuege.length} Halbzüge${s.zuggrenze ? ' (Zuggrenze)' : ''}`).join('; ')}`);
    return;
  }
  if (befehl === 'bericht') {
    if (!o.roh || !o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf: bericht --roh verz --aus verz --commit <40-hex>'); process.exit(2); }
    const roh = fs.readdirSync(o.roh).filter(f => /^stellung-\d+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(o.roh, f), 'utf8')));
    const E = JSON.parse(fs.readFileSync(path.join(WURZEL, ERGEBNIS), 'utf8'));
    const B = bericht(roh, E);
    fs.mkdirSync(o.aus, {recursive: true});
    fs.writeFileSync(path.join(o.aus, 'urteile.json'), JSON.stringify({commit: o.commit, ergebnisSha256: sha256(fs.readFileSync(path.join(WURZEL, ERGEBNIS))), ...B}, null, 1) + '\n');
    const md = berichtMd(B, {commit: o.commit});
    fs.writeFileSync(path.join(o.aus, 'bericht.md'), md); console.log(md);
    process.exit(B.gueltig ? 0 : 1);
  }
  console.error('Befehl: stellung oder bericht'); process.exit(2);
}

if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
module.exports = {regionen, zaehle, zuordnungen, kategorie, fortsetzung, stellung, bericht, berichtMd, KOPF, SIMS, SEEDS, SEED0, ZUGGRENZE, KATEGORIEN};
