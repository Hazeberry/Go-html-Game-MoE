// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugrecht-Sensitivität der Statusurteile (docs/zugrecht-sensitivitaet-vorabfestlegung.md): Die 81 Ketten der 18 V-Stellungen aus der
   Untersuchung der Todeserkennung, je Programm (Fuego, KataGo) und Stellung in einem Job vier Varianten des Aufbaus nacheinander
   (derselbe Runner): Z-KI (Punktreihenfolge, KI am Zug), Z-Gegner (Punktreihenfolge, Gegner am Zug), S-KI (erst Schwarz, dann Weiß, KI am Zug),
   Z-KI-2 (wie Z-KI, zweiter Seed); je Variante zwei Läufe in frischen Prozessen. Verglichen wird gepaart und beschreibend (Statuswechsel je Kette
   und Programm, Einstufungswechsel je Kette mit denselben Programmen auf beiden Seiten, Ketten je Vergleich); Kontrolle gegen das Archiv der Untersuchung.
   Gemessen wird die Empfindlichkeit gegenüber den verglichenen Aufbauverfahren (Befehlsfolgen); ob die Zugfarbe oder die Setzreihenfolge selbst die Ursache ist,
   bleibt offen.

   Läuft nur in GitHub Actions, nach Go (CLAUDE.md). Kein Spiel, keine Änderung an `index.html`.

   Aufruf:
     node auswertung/zugrecht-sensitivitaet/lauf.js stellung --programm fuego|katago --nr N --untersuchung <ergebnis.json> --daten <Stufe-C entpackt>
         --pfad <Programm> [--modell <Netz>] --aus <Verzeichnis>
     node auswertung/zugrecht-sensitivitaet/lauf.js bericht --roh <Verz> --archiv <entpackte Rohdaten der Untersuchung> --aus <Verz> --commit <40 Hex>
         --daten <Stufe-C entpackt> --zip bericht.zip --untersuchung <ergebnis.json> --archiv-tar <rohdaten.tar.gz>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler. */
'use strict';
const G = require('../zaehlung-mechanismus/gemeinsam.js');
const T = require('../todeserkennung-untersuchung/lauf.js');
const K = require('../zaehlung-katago/lauf.js');
const P = require('../zaehlung-punkte/lauf.js');
const V = require('../zaehlvorschau-todeserkennung/lauf.js');
const {fs, path, L, N, brettAus, sha256} = G;

const SEED0_FUEGO = 29400000, SCHWELLE = 5;   /* Seeds der Untersuchung; Fuego Z-KI-2: + 1000 */
const NAME = {fuego: 'Fuego', katago: 'KataGo', gnugo: 'GNU Go'};
const VARIANTEN = [
  {id: 'Z-KI', reihenfolge: 'punkt', zug: 'KI', seed2: false},
  {id: 'Z-Gegner', reihenfolge: 'punkt', zug: 'Gegner', seed2: false},
  {id: 'S-KI', reihenfolge: 'sw', zug: 'KI', seed2: false},
  {id: 'Z-KI-2', reihenfolge: 'punkt', zug: 'KI', seed2: true}
];
const VAR_IDS = VARIANTEN.map(v => v.id);
/* Vergleiche (§3): erste, zweite Variante; 'A' ist das Archiv der Untersuchung; was sich unterscheidet, steht im Bericht */
const VERGLEICHE = [
  {a: 'Z-KI', b: 'Z-Gegner', name: 'Zugrecht-Aufbau', text: 'gleiche gesetzte Steine; genau eine der beiden Varianten hat einen angehängten Pass (Passhistorie und Zugfarbe unterscheiden sich)'},
  {a: 'Z-KI', b: 'S-KI', name: 'Reihenfolge-Aufbau', text: 'andere Setzreihenfolge; ob ein Pass nötig ist, kann sich durch den letzten gesetzten Stein unterscheiden'},
  {a: 'Z-KI', b: 'Z-KI-2', name: 'Seedwechsel', text: 'anderer Seed, sonst gleiche Befehlsfolge'},
  {a: 'A', b: 'Z-KI', name: 'Archiv gegen Z-KI', text: 'gleiche Setzreihenfolge; Z-KI hat nur dort einen Pass, wo die Untersuchung nicht die KI am Zug hatte'},
  {a: 'A', b: 'Z-Gegner', name: 'Archiv gegen Z-Gegner', text: 'gleiche Setzreihenfolge; Z-Gegner hat nur dort einen Pass, wo die Untersuchung nicht den Gegner am Zug hatte'},
  {a: 'A', b: 'S-KI', name: 'Archiv gegen S-KI', text: 'andere Setzreihenfolge; möglicher Passunterschied'},
  {a: 'A', b: 'Z-KI-2', name: 'Archiv gegen Z-KI-2', text: 'gleiche Setzreihenfolge; anderer Seed; Pass nur dort, wo die Untersuchung nicht die KI am Zug hatte'}
];
const EINGABEN = {
  zip: ['Stufe-C-Rohdaten (bericht.zip)', '0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08'],
  untersuchung: ['Ergebnis der Untersuchung der Todeserkennung (ergebnis.json, 81 Ketten)', '6cf9aa8ca093a7fdae7ec9dc8313b6ca4995502458b4e3aee75423a823041012'],
  'archiv-tar': ['Rohdaten der Untersuchung (Referenz A)', 'c4c9484b59269b65d8dff37f40887491e7096d904a38a2afd9f7489b40012c94']
};
const ERWARTET = {einheiten: 18, ketten: 81};
const NB = Array.from({length: N}, (_, i) => {
  const x = i % 19, y = Math.floor(i / 19), n = [];
  if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19);
  return n;
});

/* ── Aufbau: Setzreihenfolge und Zugrecht getrennt (seit #477 sind sie in `aufbauBefehle` gekoppelt) ──────────────── */
/* Befehle: Belegung in Punktreihenfolge oder erst Schwarz, dann Weiß; Zugfarbe soll = KI oder Gegner; hinterlässt der Aufbau nicht die Sollfarbe am Zug,
   passt die Farbe, die nach dem letzten gesetzten Stein am Zug wäre. Das Protokoll hält den letzten Stein, den angehängten Pass und die Sollfarbe fest. */
function aufbauVariante(brettText, v, kiFarbe) {
  let befehle = P.zuegeBelegung(brettText);
  if (v.reihenfolge === 'sw') befehle = befehle.filter(b => b.startsWith('play black ')).concat(befehle.filter(b => b.startsWith('play white ')));
  const letzter = befehle.length ? befehle[befehle.length - 1] : null;
  const letzteFarbe = letzter ? (letzter.startsWith('play black ') ? 1 : 2) : null, naechster = letzteFarbe ? 3 - letzteFarbe : 1;
  const soll = v.zug === 'KI' ? kiFarbe : 3 - kiFarbe, pass = naechster !== soll;
  const out = befehle.slice();
  if (pass) out.push(`play ${naechster === 1 ? 'black' : 'white'} pass`);
  return {befehle: out, soll, pass, passFarbe: pass ? naechster : null, reihenfolge: v.reihenfolge,
          letzterStein: letzter ? {farbe: letzteFarbe, punkt: letzter.split(' ')[2]} : null, naechsterNachAufbau: naechster};
}
/* Wer nach dem Aufbau der Untersuchung (Punktreihenfolge, kein Pass) am Zug war */
const naechsterNachPunkt = brettText => { for (let i = brettText.length - 1; i >= 0; i--) if (brettText[i] !== '.') return brettText[i] === 'X' ? 2 : 1; return 1; };
const seedVon = (programm, nr, v) => (programm === 'fuego' ? SEED0_FUEGO + nr + (v.seed2 ? 1000 : 0) : `todeserkennung-katago-${nr}${v.seed2 ? '-s2' : ''}`);

/* Die Stellungen der Untersuchung in der Reihenfolge ihres ersten Auftretens in `ketten` (so wie in der Untersuchung nummeriert); das `ergebnis.json` der
   Untersuchung hat kein Feld `auswahl`. Brett, Tot-Liste von GNU Go und KI-Farbe kommen aus den Stufe-C-Zeilen. */
function einheitenAus(E1, zeilen) {
  const je = new Map(zeilen.map(r => [r.schluessel, r])), namen = [];
  for (const k of ((E1 && E1.ketten) || [])) if (!namen.includes(k.einheit)) namen.push(k.einheit);
  return namen.map((schluessel, nr) => {
    const r = je.get(schluessel), da = r && r.diagnose && r.diagnose.anfang;
    return {nr, schluessel, gruppe: r ? r.gruppe : null, kiFarbe: r ? r.kiFarbe : null, brett: da ? da.brett : null, gnugoTote: da && Array.isArray(da.tote) ? da.tote : null, gefangen: da ? da.gefangen : null};
  });
}

/* ── Job: ein Programm, eine Stellung, alle vier Varianten (derselbe Runner) ──────────────────────────────────────── */
async function stellung(opt) {
  const E1 = JSON.parse(fs.readFileSync(opt.untersuchung, 'utf8')), e = einheitenAus(E1, G.ladeZeilen(opt.daten))[opt.nr];
  if (!e || !e.brett) throw new Error('Stellung ' + opt.nr + ' gibt es nicht');
  const varianten = {};
  for (const v of VARIANTEN) {
    const vorgabe = aufbauVariante(e.brett, v, e.kiFarbe), seed = seedVon(opt.programm, opt.nr, v), laeufe = [];
    for (let d = 1; d <= 2; d++) {
      const l = opt.programm === 'fuego' ? await T.fuegoLauf(opt.pfad, seed, e.brett, null, vorgabe) : await T.kataLauf(opt.pfad, opt.modell, opt.konfig || K.KONFIG, seed, e.brett, null, vorgabe);
      laeufe.push({durchlauf: d, runner: process.env.RUNNER_NAME || null, ...l});
    }
    const [a, b] = laeufe, fehler = a.fehler || b.fehler || null;
    const zugrechtFehlt = !fehler && laeufe.some(l => l.zugrechtFehlt);
    const zugrechtGrund = zugrechtFehlt ? laeufe.filter(l => l.zugrechtFehlt).map(l => `Lauf ${l.durchlauf}: Zugrecht ${l.zugrecht.ist === null ? 'nicht belegt' : l.zugrecht.ist === 1 ? 'Schwarz' : 'Weiß'} statt ${l.zugrecht.soll === 1 ? 'Schwarz' : 'Weiß'} (${l.zugrecht.beleg})`).join('; ') : null;
    const gleich = !fehler && !zugrechtFehlt && a.tot.join() === b.tot.join() && (opt.programm !== 'katago' || a.seki.join() === b.seki.join());
    varianten[v.id] = {id: v.id, seed, reihenfolge: v.reihenfolge, zug: v.zug, letzterStein: vorgabe.letzterStein, pass: {angehaengt: vorgabe.pass, farbe: vorgabe.passFarbe},
      zugfarbe: {soll: vorgabe.soll, ist: a.zugrecht ? a.zugrecht.ist : null, beleg: a.zugrecht ? a.zugrecht.beleg : null}, fehler, brettAbweichung: !!(a.brettAbweichung || b.brettAbweichung),
      zugrechtFehlt, zugrechtGrund, ungleich: !fehler && !zugrechtFehlt && !gleich, tot: gleich ? a.tot : null, seki: gleich && a.seki ? a.seki : null,
      laeufe: laeufe.map(l => ({durchlauf: l.durchlauf, runner: l.runner, tot: l.tot || null, seki: l.seki || null, fehler: l.fehler || null, zugrecht: l.zugrecht || null}))};
  }
  return {programm: opt.programm, nr: opt.nr, schluessel: e.schluessel, brett: e.brett, kiFarbe: e.kiFarbe, varianten};
}

/* ── Auswertung ──────────────────────────────────────────────────────── */
const ketteAm = (board, ecke) => { const von = new Int32Array(N).fill(-1), g = [ecke]; von[ecke] = 0; for (let k = 0; k < g.length; k++) for (const n of NB[g[k]]) if (board[n] === board[ecke] && von[n] < 0) { von[n] = 0; g.push(n); } return g; };
const verteile = (a, f) => a.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});

function auswerten(E1, zeilen, roh, archiv, opt = {}) {
  const out = {kopf: {commit: opt.commit, eingaben: opt.eingaben || []}};
  const nr1 = {ok: true, gruende: []}, bad = t => { nr1.ok = false; nr1.gruende.push(t); };
  for (const e of (opt.eingaben || [])) if (!e.ok) bad(`Eingabe ${e.name}: SHA-256 ${e.ist || 'fehlt'} ≠ ${e.soll}`);
  if (!/^[0-9a-f]{40}$/.test(opt.commit || '')) bad('Commit ist keine volle 40-stellige SHA');
  const ERW = opt.erwartet || ERWARTET, schwelle = opt.schwelle || SCHWELLE;
  if (!E1 || !E1.gueltig) bad('Ergebnis der Untersuchung ist nicht gültig');
  const ein = einheitenAus(E1, zeilen), ketten1 = (E1 && E1.ketten) || [];
  if (ein.length !== ERW.einheiten) bad(`${ein.length} Stellungen der Untersuchung statt ${ERW.einheiten}`);
  if (ketten1.length !== ERW.ketten) bad(`${ketten1.length} Ketten der Untersuchung statt ${ERW.ketten}`);
  for (const e of ein) if (!e.brett || !e.gnugoTote) bad(`${e.schluessel}: Stufe-C-Zeile mit Brett und Tot-Liste von GNU Go fehlt`);

  /* Ketten am Brett wiederfinden */
  const ketten = [];
  for (const k of ketten1) {
    const e = ein.find(x => x.schluessel === k.einheit);
    if (!e || !e.brett) continue;
    const board = brettAus(e.brett), idx = L.vonGtp(k.ecke), g = board[idx] ? ketteAm(board, idx) : [];
    if (!g.length || board[idx] !== (k.farbe === 'S' ? 1 : 2) || g.length !== k.steine) { bad(`${k.einheit} ${k.ecke}: Kette der Untersuchung nicht gefunden`); continue; }
    ketten.push({...k, nr: e.nr, g});
  }

  /* Rohdaten der vier Varianten und Referenz A: Zustand je Programm, Variante und Stellung */
  const PROG = ['fuego', 'katago'], zustand = {}, tot = {};
  for (const p of PROG) {
    zustand[p] = {}; tot[p] = {};
    for (const vid of [...VAR_IDS, 'A']) {
      zustand[p][vid] = []; tot[p][vid] = [];
      for (const e of ein) {
        let z = 'fehlt', grund = 'keine Ergebnisdatei', t = null;
        if (vid === 'A') {
          const r = (archiv[p] || {})[e.nr];
          if (r && r.schluessel === e.schluessel) {
            if (r.brett !== e.brett) bad(`Archiv ${NAME[p]} ${e.schluessel}: Brett ungleich der Stufe-C-Belegung`);
            if (r.fehler) { z = 'ausfall'; grund = 'technischer Ausfall: ' + r.fehler; } else if (r.ungleich) { z = 'ungleich'; grund = 'Doppelläufe ungleich'; } else if (r.tot) { z = 'ok'; grund = null; t = new Set(r.tot); }
          }
        } else {
          const r = (roh[p] || {})[e.nr], x = r && r.varianten && r.varianten[vid];
          if (r && r.schluessel !== e.schluessel) bad(`${NAME[p]} Stellung ${e.nr}: falsche Einheit`);
          if (x) {
            if (r.brett !== e.brett || x.brettAbweichung) bad(`${NAME[p]} ${e.schluessel} (${vid}): Brett ungleich der Stufe-C-Belegung`);
            if (x.fehler) { z = 'ausfall'; grund = 'technischer Ausfall: ' + x.fehler; } else if (x.zugrechtFehlt) { z = 'zugrecht'; grund = 'Zugrecht nicht verlässlich hergestellt oder belegt: ' + (x.zugrechtGrund || 'ohne Angabe'); }
            else if (x.ungleich) { z = 'ungleich'; grund = 'Doppelläufe liefern nicht dieselbe Tot-Liste'; } else if (x.tot) { z = 'ok'; grund = null; t = new Set(x.tot); }
          }
        }
        zustand[p][vid].push({nr: e.nr, schluessel: e.schluessel, z, grund}); tot[p][vid].push(t);
      }
    }
  }
  const fehlend = (p, vid) => zustand[p][vid].filter(x => x.z !== 'ok'), entfaellt = (p, vid) => fehlend(p, vid).length >= schwelle;
  const ok = (p, vid, nr) => zustand[p][vid][nr].z === 'ok' && !entfaellt(p, vid);
  out.urteile = {};
  for (const p of PROG) { out.urteile[p] = {}; for (const vid of [...VAR_IDS, 'A']) out.urteile[p][vid] = {belegt: ein.length - fehlend(p, vid).length, stellungen: ein.length, entfaellt: entfaellt(p, vid), fehlend: fehlend(p, vid).map(x => ({nr: x.nr, schluessel: x.schluessel, zustand: x.z, grund: x.grund}))}; }
  const stat = (p, vid, nr, k) => (tot[p][vid][nr] ? V.urteilVon(k.g, tot[p][vid][nr]) : null);

  /* Protokoll je Variante und Stellung */
  out.protokoll = [];
  for (const p of PROG) for (const e of ein) {
    const r = (roh[p] || {})[e.nr];
    for (const vid of VAR_IDS) { const x = r && r.varianten && r.varianten[vid]; if (!x) continue;
      out.protokoll.push({programm: p, nr: e.nr, variante: vid, letzterStein: x.letzterStein, pass: x.pass, zugfarbe: x.zugfarbe, seed: x.seed, runner: [...new Set((x.laeufe || []).map(l => l.runner))].join(',') || null}); }
  }

  /* Kontrolle: je Programm und Stellung die Variante mit der Befehlsfolge der Untersuchung gegen das Archiv (Kettenurteil entscheidet) */
  const kontrolle = {fuego: [], katago: []}, zaehlbar = {fuego: [], katago: []};
  for (const p of PROG) for (const e of ein) {
    const coin = naechsterNachPunkt(e.brett) === e.kiFarbe ? 'Z-KI' : 'Z-Gegner', mine = ketten.filter(k => k.nr === e.nr);
    const tA = tot[p].A[e.nr], tV = tot[p][coin][e.nr], eintrag = {nr: e.nr, schluessel: e.schluessel, variante: coin};
    if (!tA || !tV) { eintrag.zustand = 'fehlt'; eintrag.grund = !tA ? 'kein Urteil im Archiv: ' + zustand[p].A[e.nr].grund : `kein Urteil in ${coin}: ${zustand[p][coin][e.nr].grund}`; }
    else {
      const diff = mine.filter(k => V.urteilVon(k.g, tA) !== V.urteilVon(k.g, tV));
      const verschieden = [...new Set([...tA, ...tV])].filter(i => tA.has(i) !== tV.has(i)), inKetten = new Set(mine.flatMap(k => k.g));
      eintrag.steineVerschieden = verschieden.length; eintrag.davonAusserhalbDerKetten = verschieden.filter(i => !inKetten.has(i)).length;
      eintrag.zustand = diff.length ? 'abweichend' : 'bestanden'; eintrag.abweichendeKetten = diff.map(k => `${k.einheit} ${k.ecke}`);
    }
    kontrolle[p].push(eintrag); zaehlbar[p].push(eintrag.zustand === 'bestanden');
  }
  out.kontrolle = kontrolle;

  /* Vergleiche: Statuswechsel je Programm */
  const tabelle = (vid, p) => ({tot: (nr) => (vid === 'A' ? tot[p].A[nr] : tot[p][vid][nr]), ok: (nr) => (vid === 'A' ? zustand[p].A[nr].z === 'ok' && !entfaellt(p, 'A') : ok(p, vid, nr))});
  out.vergleiche = [];
  for (const vg of VERGLEICHE) for (const p of PROG) {
    const r = {vergleich: `${vg.a} gegen ${vg.b}`, name: vg.name, unterschied: vg.text, programm: p};
    const aus = [vg.a, vg.b].filter(v => entfaellt(p, v));
    if (aus.length) { r.zustand = 'KEIN URTEIL'; r.grund = `${NAME[p]} ${aus.join(' und ')} entfällt (ab ${schwelle} von ${ein.length} Stellungen ohne belegtes Urteil)`; out.vergleiche.push(r); continue; }
    const A = tabelle(vg.a, p), B = tabelle(vg.b, p), inkl = [], ausg = [];
    for (const e of ein) {
      if (!A.ok(e.nr) || !B.ok(e.nr)) ausg.push({nr: e.nr, schluessel: e.schluessel, grund: `kein belegtes Urteil (${!A.ok(e.nr) ? vg.a : vg.b})`});
      else if (!zaehlbar[p][e.nr]) ausg.push({nr: e.nr, schluessel: e.schluessel, grund: `Kontrolle ${kontrolle[p][e.nr].zustand}: nicht einem Faktor zuschreibbar`});
      else inkl.push(e.nr);
    }
    const ks = ketten.filter(k => inkl.includes(k.nr)), wechsel = [];
    for (const k of ks) { const s1 = V.urteilVon(k.g, A.tot(k.nr)), s2 = V.urteilVon(k.g, B.tot(k.nr)); if (s1 !== s2) wechsel.push({nr: k.nr, einheit: k.einheit, ecke: k.ecke, von: s1, nach: s2}); }
    const steine = inkl.map(nr => { const a = A.tot(nr), b = B.tot(nr); return {nr, anzahl: [...new Set([...a, ...b])].filter(i => a.has(i) !== b.has(i)).length}; });
    Object.assign(r, {zustand: 'gültig', nenner: {ketten: ks.length, stellungen: inkl.length}, ausgeschlossen: ausg,
      wechsel: {ketten: wechsel.length, stellungen: new Set(wechsel.map(w => w.nr)).size, totLebend: wechsel.filter(w => w.von === 'tot').length, lebendTot: wechsel.filter(w => w.von === 'lebend').length, liste: wechsel}, steinunterschiede: steine});
    out.vergleiche.push(r);
  }

  /* Einstufung: je Variante wie vorgesehen; Wechsel je Kette mit denselben Programmen auf beiden Seiten */
  const katVar = (vid, k, programme) => {
    const u = {gnugo: k.gnugo, fuego: null, katago: null};
    for (const p of programme) u[p] = stat(p, vid, k.nr, k);
    return T.kategorie(k.app, u);
  };
  out.einstufung = {jeVariante: {}, wechsel: []};
  for (const vid of [...VAR_IDS, 'A']) { out.einstufung.jeVariante[vid] = {}; for (const typ of ['A', 'B']) out.einstufung.jeVariante[vid][typ] = verteile(ketten.filter(k => k.typ === typ), k => katVar(vid, k, PROG.filter(p => (vid === 'A' ? zustand[p].A[k.nr].z === 'ok' : ok(p, vid, k.nr)))).kat); }
  for (const vg of VERGLEICHE) {
    const geaendert = [], kontrollAbw = [], fehlende = [];
    for (const k of ketten) {
      const belegt = (v, p) => (v === 'A' ? zustand[p].A[k.nr].z === 'ok' : ok(p, v, k.nr));
      const beide = PROG.filter(p => belegt(vg.a, p) && belegt(vg.b, p));            /* Urteil auf beiden Seiten vorhanden */
      const gemeinsam = beide.filter(p => zaehlbar[p][k.nr]);                          /* und Kontrolle bestanden */
      const eigen = v => PROG.filter(p => belegt(v, p));
      const k1 = katVar(vg.a, k, gemeinsam).kat, k2 = katVar(vg.b, k, gemeinsam).kat;
      const b1 = katVar(vg.a, k, beide).kat, b2 = katVar(vg.b, k, beide).kat;
      const o1 = katVar(vg.a, k, eigen(vg.a)).kat, o2 = katVar(vg.b, k, eigen(vg.b)).kat;
      const kopf = {nr: k.nr, einheit: k.einheit, ecke: k.ecke};
      if (k1 !== k2) geaendert.push({...kopf, von: k1, nach: k2, programme: ['gnugo', ...gemeinsam]});
      else if (b1 !== b2) kontrollAbw.push({...kopf, von: b1, nach: b2, programmeMitKontrollabweichung: beide.filter(p => !zaehlbar[p][k.nr])});   /* beide Urteile liegen vor; nur Programme mit nicht bestandener Kontrolle ändern die Kategorie */
      else if (o1 !== o2) fehlende.push({...kopf, von: o1, nach: o2, programmeNurEinseitig: PROG.filter(p => belegt(vg.a, p) !== belegt(vg.b, p))});   /* ein Einzelurteil fehlt in einer der beiden Varianten */
    }
    out.einstufung.wechsel.push({vergleich: `${vg.a} gegen ${vg.b}`, name: vg.name, einstufungswechsel: geaendert, wechselDurchKontrollabweichung: kontrollAbw, wechselDurchFehlendeDaten: fehlende});
  }

  /* Ketten je Vergleich (statt Rauschgrenze): in welchen Faktorvergleichen wechselt eine Kette? */
  out.kettenJeVergleich = {};
  for (const p of PROG) {
    const drei = ['Zugrecht-Aufbau', 'Reihenfolge-Aufbau', 'Seedwechsel'].map(n => out.vergleiche.find(v => v.name === n && v.programm === p));
    const mapen = {}, gemein = [];
    if (drei.every(v => v.zustand === 'gültig')) {
      const stellungen = ein.map(e => e.nr).filter(nr => drei.every(v => v.nenner && !v.ausgeschlossen.some(a => a.nr === nr)));
      for (const k of ketten.filter(k => stellungen.includes(k.nr))) {
        const l = drei.map((v, i) => (v.wechsel.liste.some(w => w.einheit === k.einheit && w.ecke === k.ecke) ? ['Zugrecht-Aufbau', 'Reihenfolge-Aufbau', 'Seedwechsel'][i] : null)).filter(Boolean);
        const schluessel = l.length ? l.join(' + ') : 'keiner'; mapen[schluessel] = (mapen[schluessel] || 0) + 1;
        gemein.push({einheit: k.einheit, ecke: k.ecke, wechselt: l});
      }
      out.kettenJeVergleich[p] = {zustand: 'gültig', stellungen: stellungen.length, ketten: gemein.length, jeKombination: mapen, liste: gemein.filter(x => x.wechselt.length)};
    } else out.kettenJeVergleich[p] = {zustand: 'KEIN URTEIL', grund: 'mindestens einer der drei Faktorvergleiche entfällt'};
  }

  /* Gültigkeit je Teil */
  const teil = (okk, gruende) => ({gueltig: okk, gruende: okk ? [] : gruende});
  const n1 = nr1.ok ? null : nr1.gruende;
  out.teile = {'Eingaben und Bretter': teil(nr1.ok, nr1.gruende)};
  for (const p of PROG) {
    const aus = VAR_IDS.filter(v => entfaellt(p, v)).map(v => `${v} entfällt (${fehlend(p, v).length} von ${ein.length} Stellungen ohne belegtes Urteil)`);
    out.teile[`Urteile ${NAME[p]}`] = teil(!n1 && !aus.length, [...(n1 || []), ...aus]);
  }
  out.maschinen = Object.values(roh.maschine || {}).map(m => ({nr: m.nr, programm: m.programm, modell: m.modell, runner: m.runner}));
  out.auswahl = {stellungen: ein.length, ketten: ketten.length, schwelle};
  out.ketten = ketten.map(({g, ...k}) => k);
  out.ungueltigeTeile = Object.entries(out.teile).filter(([, v]) => !v.gueltig).map(([k]) => k);
  out.gueltig = out.ungueltigeTeile.length === 0;
  return out;
}

/* ── Bericht ──────────────────────────────────────────────────────────── */
const zl = a => '| ' + a.join(' | ') + ' |';
const tab = (kopf, zeilen) => [zl(kopf), zl(kopf.map(() => '---')), ...zeilen.map(zl)].join('\n');
const esc = s => String(s).replace(/\|/g, '\\|');
const KAT = T.KATEGORIEN;
function bericht(o) {
  const t = [];
  t.push('# Todeserkennung: Zugrecht-Sensitivität der Statusurteile', '');
  t.push('Vorabfestlegung: `docs/zugrecht-sensitivitaet-vorabfestlegung.md`. Gemessen wird die **Empfindlichkeit gegenüber den verglichenen Aufbauverfahren** (Befehlsfolgen); ob die Zugfarbe oder die Setzreihenfolge selbst die Ursache ist, bleibt offen. Keine Rauschgrenze, kein Test.');
  t.push(`Commit \`${o.kopf.commit}\`. ${o.auswahl.ketten} Ketten in ${o.auswahl.stellungen} Stellungen; Ausfallschwelle je Programm und Variante: ab ${o.auswahl.schwelle} Stellungen ohne belegtes Urteil.`, '');
  t.push('## Gültigkeit je Teil', '');
  t.push(tab(['Teil', 'Zustand', 'Grund'], Object.entries(o.teile).map(([k, v]) => [k, v.gueltig ? 'gültig' : 'KEIN URTEIL', v.gueltig ? '' : esc(v.gruende.join(' | '))])), '');
  t.push(o.gueltig ? 'Alle Teile gültig.' : `**KEIN URTEIL für:** ${o.ungueltigeTeile.join(', ')}. Der Lauf endet mit Exit 1.`, '');
  t.push('### Eingaben', '');
  t.push(tab(['Eingabe', 'SHA-256 (ist)', 'gleich dem festgelegten'], (o.kopf.eingaben || []).map(e => [e.name, '`' + (e.ist || 'fehlt') + '`', e.ok ? 'ja' : 'NEIN'])), '');
  t.push('## Urteile', '');
  t.push(tab(['Programm', 'Variante', 'belegt', 'fehlend', 'Zustand'], Object.entries(o.urteile).flatMap(([p, vs]) => Object.entries(vs).map(([v, u]) => [NAME[p], v === 'A' ? 'A (Archiv)' : v, `${u.belegt} von ${u.stellungen}`, u.fehlend.length, u.entfaellt ? '**entfällt**' : 'gültig']))), '');
  for (const [p, vs] of Object.entries(o.urteile)) for (const [v, u] of Object.entries(vs)) for (const f of u.fehlend) t.push(`- ${NAME[p]}, ${v === 'A' ? 'Archiv' : v}, Stellung ${f.nr} (${f.schluessel}): ${f.zustand}, ${f.grund}`);
  t.push('', '### Protokoll je Variante und Stellung (letzter gesetzter Stein, angehängter Pass, Zugfarbe mit Beleg, Seed, Runner)', '');
  const fb = f => (f === 1 ? 'Schwarz' : f === 2 ? 'Weiß' : '–');
  t.push(tab(['Programm', 'Stellung', 'Variante', 'letzter Stein', 'Pass', 'Zugfarbe soll / ist (Beleg)', 'Seed', 'Runner'],
    o.protokoll.map(x => [NAME[x.programm], x.nr, x.variante, x.letzterStein ? `${fb(x.letzterStein.farbe)} ${x.letzterStein.punkt}` : '–', x.pass.angehaengt ? `ja (${fb(x.pass.farbe)})` : 'nein', `${fb(x.zugfarbe.soll)} / ${fb(x.zugfarbe.ist)} (${x.zugfarbe.beleg || '–'})`, x.seed, x.runner || '–'])), '');
  if (o.maschinen.length) t.push(`Jobs mit Maschinenprotokoll: ${o.maschinen.length} (${[...new Set(o.maschinen.map(m => NAME[m.programm]))].join(', ')}); CPU-Modelle: ${[...new Set(o.maschinen.map(m => m.modell))].join('; ')}.`, '');
  t.push('## Kontrolle zuerst: Reproduktion der ursprünglichen Variante', '');
  t.push('Je Programm und Stellung hat genau eine der Varianten Z-KI oder Z-Gegner die Befehlsfolge der Untersuchung. Dort muss das **Kettenurteil** gleich dem Archiv sein; zusätzliche Unterschiede der Tot-Listen stehen separat. Stellungen mit fehlender oder abweichender Kontrolle bleiben nicht im Nenner der Vergleiche.', '');
  t.push(tab(['Programm', 'Stellung', 'Variante', 'Kontrolle', 'abweichende Ketten', 'Steine in der Tot-Liste verschieden (davon außerhalb der Ketten)'],
    Object.entries(o.kontrolle).flatMap(([p, l]) => l.map(x => [NAME[p], x.nr, x.variante, x.zustand + (x.grund ? ` (${esc(x.grund)})` : ''), (x.abweichendeKetten || []).map(esc).join('; ') || '–', x.steineVerschieden === undefined ? '–' : `${x.steineVerschieden} (${x.davonAusserhalbDerKetten})`]))), '');
  t.push('## Statuswechsel je Programm (gepaart, je Vergleich)', '');
  t.push(tab(['Programm', 'Vergleich', 'Was sich unterscheidet', 'Zustand', 'Nenner (Ketten / Stellungen)', 'Wechsel Ketten', 'Wechsel Stellungen', 'tot → lebend', 'lebend → tot', 'ausgeschlossen (Stellungen)'],
    o.vergleiche.map(v => [NAME[v.programm], `${v.vergleich} (${v.name})`, esc(v.unterschied), v.zustand === 'gültig' ? 'gültig' : 'KEIN URTEIL: ' + esc(v.grund), v.nenner ? `${v.nenner.ketten} / ${v.nenner.stellungen}` : '–', v.wechsel ? v.wechsel.ketten : '–', v.wechsel ? v.wechsel.stellungen : '–', v.wechsel ? v.wechsel.totLebend : '–', v.wechsel ? v.wechsel.lebendTot : '–', v.ausgeschlossen ? v.ausgeschlossen.length : '–'])), '');
  for (const v of o.vergleiche.filter(x => x.wechsel && x.wechsel.liste.length)) {
    t.push(`**${NAME[v.programm]}, ${v.vergleich}:** ` + v.wechsel.liste.map(w => `${esc(w.einheit)} ${w.ecke} (${w.von} → ${w.nach})`).join('; '));
  }
  for (const v of o.vergleiche.filter(x => x.ausgeschlossen && x.ausgeschlossen.length)) t.push(`- Ausgeschlossen bei ${NAME[v.programm]}, ${v.vergleich}: ` + v.ausgeschlossen.map(a => `Stellung ${a.nr} (${a.grund})`).join('; '));
  t.push('', '### Steinunterschiede der Tot-Listen je Vergleich (nur Stellungen im Nenner)', '');
  t.push(tab(['Programm', 'Vergleich', 'Stellungen mit Unterschied', 'Steine verschieden (Summe)'], o.vergleiche.filter(v => v.steinunterschiede).map(v => [NAME[v.programm], v.vergleich, v.steinunterschiede.filter(s => s.anzahl).length, v.steinunterschiede.reduce((a, s) => a + s.anzahl, 0)])), '');
  t.push('## Einstufung', '');
  t.push('Je Variante wie vorgesehen (mit den belegten Programmen der Variante):', '');
  t.push(tab(['Variante', 'Typ', ...KAT], Object.entries(o.einstufung.jeVariante).flatMap(([v, ts]) => Object.entries(ts).map(([typ, m]) => [v === 'A' ? 'A (Archiv)' : v, typ, ...KAT.map(k => m[k] || 0)]))), '');
  t.push('**Einstufungswechsel** je Kette (mit denselben Programmen auf beiden Seiten, Urteil vorhanden und Kontrolle bestanden); **Wechsel durch Kontrollabweichung** (beide Urteile liegen vor, aber die Kategorie ändert sich nur durch ein Programm, dessen Archivkontrolle nicht bestanden ist) und **Wechsel durch fehlende Einzelurteile** (ein Urteil fehlt in einer der beiden Varianten) werden getrennt ausgewiesen:', '');
  t.push(tab(['Vergleich', 'Einstufungswechsel (Ketten)', 'Wechsel durch Kontrollabweichung (Ketten)', 'Wechsel durch fehlende Einzelurteile (Ketten)'], o.einstufung.wechsel.map(w => [w.vergleich, w.einstufungswechsel.length, w.wechselDurchKontrollabweichung.length, w.wechselDurchFehlendeDaten.length])), '');
  for (const w of o.einstufung.wechsel) { if (w.einstufungswechsel.length) t.push(`- ${w.vergleich}: ` + w.einstufungswechsel.map(x => `${esc(x.einheit)} ${x.ecke} (${x.von} → ${x.nach})`).join('; ')); if (w.wechselDurchKontrollabweichung.length) t.push(`- ${w.vergleich}, durch Kontrollabweichung (${w.wechselDurchKontrollabweichung[0].programmeMitKontrollabweichung.map(p => NAME[p]).join(', ')}): ` + w.wechselDurchKontrollabweichung.map(x => `${esc(x.einheit)} ${x.ecke} (${x.von} → ${x.nach})`).join('; ')); if (w.wechselDurchFehlendeDaten.length) t.push(`- ${w.vergleich}, durch fehlende Einzelurteile: ` + w.wechselDurchFehlendeDaten.map(x => `${esc(x.einheit)} ${x.ecke} (${x.von} → ${x.nach})`).join('; ')); }
  t.push('', '## Ketten je Vergleich (statt Rauschgrenze)', '');
  for (const [p, d] of Object.entries(o.kettenJeVergleich)) t.push(d.zustand === 'gültig' ? `- ${NAME[p]}: ${d.ketten} Ketten in ${d.stellungen} Stellungen, die in allen drei Faktorvergleichen auswertbar sind; je Kombination der Vergleiche, in denen die Kette wechselt: ${JSON.stringify(d.jeKombination)}.` : `- ${NAME[p]}: KEIN URTEIL, ${d.grund}.`);
  t.push('', '## Lesart', '');
  t.push('Ein Wechsel zeigt, dass das Ausgangsurteil eines Programms zwischen den verglichenen Aufbauverfahren variiert; ob die Zugfarbe oder die Setzreihenfolge selbst die Ursache ist, bleibt offen. Es gibt keine Rauschgrenze und keine Regel „unterhalb davon kein Einfluss“; fehlende Wechsel sind bei 18 Stellungen und einem Seed kein Beleg für fehlenden Einfluss. Ein Wechsel sagt nicht, welcher Aufbau „richtig“ ist, und nichts über das Spiel; ob er das Regelurteil berührt, ist nicht Gegenstand.', '');
  return t.join('\n');
}

function pruefeEingaben(opt) {
  return Object.entries(EINGABEN).map(([k, [name, soll]]) => {
    const p = opt[k];
    if (!p || !fs.existsSync(p)) return {name, soll, ist: null, ok: false};
    const ist = sha256(fs.readFileSync(p));
    return {name, soll, ist, ok: ist === soll};
  });
}
function ladeRoh(verz) {
  const roh = {fuego: {}, katago: {}, maschine: {}};
  if (!fs.existsSync(verz)) return roh;
  for (const f of fs.readdirSync(verz)) {
    let m;
    if ((m = /^(fuego|katago)-(\d+)\.json$/.exec(f))) roh[m[1]][+m[2]] = JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8'));
    else if ((m = /^maschine-(fuego|katago)-(\d+)\.json$/.exec(f))) roh.maschine[m[1] + '-' + m[2]] = {...JSON.parse(fs.readFileSync(path.join(verz, f), 'utf8')), programm: m[1], nr: +m[2]};   /* Stellungsnummer aus dem Dateinamen */
  }
  return roh;
}

async function main() {
  const a = process.argv.slice(2), befehl = a.shift(), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(programm|nr|untersuchung|daten|pfad|modell|konfig|aus|roh|archiv|archiv-tar|commit|zip)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (befehl === 'stellung') {
    if (!/^(fuego|katago)$/.test(o.programm || '') || !/^\d+$/.test(o.nr || '') || !o.untersuchung || !o.daten || !o.pfad || !o.aus || (o.programm === 'katago' && !o.modell)) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const r = await stellung({programm: o.programm, nr: +o.nr, untersuchung: o.untersuchung, daten: o.daten, pfad: o.pfad, modell: o.modell, konfig: o.konfig});
    fs.writeFileSync(path.join(o.aus, `${o.programm}-${o.nr}.json`), JSON.stringify(r) + '\n');
    console.log(`${o.programm}-${o.nr}.json: ` + VAR_IDS.map(v => { const x = r.varianten[v]; return `${v} ${x.fehler ? 'Fehler' : x.zugrechtFehlt ? 'Zugrecht fehlt' : x.ungleich ? 'ungleich' : 'ok'}`; }).join(', '));
    return;
  }
  if (befehl === 'bericht') {
    if (!o.roh || !o.archiv || !o.aus || !o.daten || !o.zip || !o.untersuchung || !o['archiv-tar'] || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf siehe Kopf'); process.exit(2); }
    fs.mkdirSync(o.aus, {recursive: true});
    const eingaben = pruefeEingaben({zip: o.zip, untersuchung: o.untersuchung, 'archiv-tar': o['archiv-tar']});
    const E1 = fs.existsSync(o.untersuchung) ? JSON.parse(fs.readFileSync(o.untersuchung, 'utf8')) : null;
    const out = auswerten(E1, G.ladeZeilen(o.daten), ladeRoh(o.roh), T.ladeRoh(o.archiv), {commit: o.commit, eingaben});
    fs.writeFileSync(path.join(o.aus, 'ergebnis.json'), JSON.stringify(out, null, 1) + '\n');
    const md = bericht(out);
    fs.writeFileSync(path.join(o.aus, 'bericht.md'), md); console.log(md);
    process.exit(out.gueltig ? 0 : 1);
  }
  console.error('Befehl: stellung oder bericht'); process.exit(2);
}
if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
module.exports = {einheitenAus, VARIANTEN, VERGLEICHE, aufbauVariante, naechsterNachPunkt, seedVon, stellung, auswerten, bericht, pruefeEingaben, ladeRoh, EINGABEN, SCHWELLE, SEED0_FUEGO};
