// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Punktklassen der 16 Stellungen mit Zählabweichung (docs/zaehlung-punkte-vorabfestlegung.md).

   Je Stellung aus Stufe C des Passregel-Vergleichs (bericht.zip): GNU Gos `final_status_list` Punkt für Punkt gegen die
   Flächenregel der App (L.zaehlbestandteile, Region zählt nur mit genau einer Randfarbe) auf GNU Gos eigener Tot-Liste.
   Aufbau über die gespeicherte Belegung (alle 16), an den Anfangsstellungen zusätzlich über die Zugfolge aus dem Archiv
   (Gegenprobe). Jeder Weg läuft zweimal in frischen GNU-Go-Prozessen mit dem Seed der Ergebniszeile.

   Wert je Punkt, Sicht Schwarz (+1 Schwarz, −1 Weiß, 0 neutral):
     a(p) nach App-Regel (Besitzer aus zaehlbestandteile);
     g(p) aus GNU Gos Klassen: lebender oder Seki-Stein seine Farbe, toter Stein die Gegenfarbe, Schwarz- bzw. Weiß-Gebiet
          Schwarz bzw. Weiß, Dame, leerer Seki-Punkt und nicht klassifiziert 0.
   d_neu = Fläche (App-Regel, neue Tot-Liste) − final_score (neu). Bilanz: Rest r = d_neu − Σ(a − g). r = 0 heißt, die
   abweichenden Punkte erklären den heutigen Wert vollständig; r ≠ 0 heißt, GNU Gos final_score ist nicht die Summe seiner
   eigenen Listen unter dieser Zuordnung. Getrennt davon d_neu − d_archiv (§6.1). Beides sind Ergebnisse.

   Klassen einer abweichenden Stelle (a ≠ g), §6.3: G-N (GNU Gebiet, App neutral), G-F (GNU Gebiet, App andere Farbe),
   S-B (GNU Seki, App anders), D-B (GNU Dame, App eine Farbe), T (Punkt eines toten Steins), U (nicht klassifiziert).

   Aufruf:
     node auswertung/zaehlung-punkte/lauf.js lauf --daten <entpacktes bericht.zip> --zip <bericht.zip> --aus <verz>
          --commit <sha> [--gnugo /usr/games/gnugo] [--paket-version TEXT]
   Exit 0 gültig, 1 ungültig (KEIN URTEIL), 2 Bedienfehler. Läuft nur in GitHub Actions, nach Go (CLAUDE.md). */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const {spawnSync} = require('child_process');
const L = require('../endspiel/passregel-lib.js');
const F = require('../endspiel/passregel-fortsetzung.js');
const Z = require('../endspiel/passregel-zaehldiagnose.js');

const WURZEL = path.join(__dirname, '..', '..');
const KOMI = 7.5;
const ZIP_SHA = '0d9ca865d424251c57a3c9d424cd290e0206a86fe4d6fdd37bd13b8be4720e08';
const ZEILEN = 563;
const GNUGO_VERSION = 'GNU Go 3.8';
const ARCHIV = {'alte PWA|m1.jsonl.gz': 'docs/daten/pwa-vergleich/lauf1/m1.jsonl.gz', 'Fuego 50 Spiele|D.jsonl.gz': 'docs/daten/fuego-siege/lauf1/D.jsonl.gz'};
/* §3, aus docs/daten/zaehlung-mechanismus/zaehl-liste.txt: Schlüssel, Lage, d_archiv (Fläche aus Tot-Liste − final_score) */
const ERWARTET = [
  ['alte PWA|m1.jsonl.gz|26|335', 'anfang', -9], ['alte PWA|m1.jsonl.gz|26|335', 'ende', -1],
  ['alte PWA|m1.jsonl.gz|286|311', 'anfang', 10], ['alte PWA|m1.jsonl.gz|132|301', 'anfang', 1],
  ['alte PWA|m1.jsonl.gz|73|298', 'anfang', 1], ['alte PWA|m1.jsonl.gz|41|312', 'anfang', -29],
  ['alte PWA|m1.jsonl.gz|49|318', 'anfang', 1], ['Fuego 50 Spiele|D.jsonl.gz|212|337', 'ende', 1],
  ['alte PWA|m1.jsonl.gz|142|337', 'anfang', -1], ['alte PWA|m1.jsonl.gz|226|329', 'anfang', 3],
  ['alte PWA|m1.jsonl.gz|144|321', 'anfang', 1], ['alte PWA|m1.jsonl.gz|197|294', 'anfang', 1],
  ['alte PWA|m1.jsonl.gz|243|300', 'anfang', 3], ['alte PWA|m1.jsonl.gz|245|318', 'anfang', -1],
  ['alte PWA|m1.jsonl.gz|206|341', 'anfang', -3], ['alte PWA|m1.jsonl.gz|360|335', 'anfang', -8],
].map(([schluessel, wo, dArchiv]) => ({schluessel, wo, dArchiv}));
const KOPF = ['protocol_version', 'name', 'version', 'boardsize 19', 'clear_board', 'komi ' + KOMI];
const ABFRAGEN = ['list_stones black', 'list_stones white', 'final_score', 'final_status_list alive', 'final_status_list dead',
  'final_status_list seki', 'final_status_list white_territory', 'final_status_list black_territory', 'final_status_list dame', 'showboard'];
const KLASSEN = ['G-N', 'G-F', 'S-B', 'D-B', 'T', 'U'];

const NB = Array.from({length: 361}, (_, i) => {
  const x = i % 19, y = Math.floor(i / 19), n = [];
  if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19);
  return n;
});
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const brettAus = s => Uint8Array.from(s, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));

/* ── Auswahl (§3) ── */
function ladeZeilen(verz) {
  const z = [];
  for (const f of fs.readdirSync(path.join(verz, 'teile')).filter(x => /^teil-\d+\.jsonl$/.test(x)).sort())
    for (const l of fs.readFileSync(path.join(verz, 'teile', f), 'utf8').split('\n').filter(Boolean)) z.push(JSON.parse(l));
  return z;
}
function auswahl(zeilen) {
  const aus = [];
  for (const r of zeilen) for (const wo of ['anfang', 'ende']) {
    const x = r.diagnose && r.diagnose[wo];
    if (x && x.flaecheFinalScore !== x.flaecheAusTotListe) aus.push({schluessel: r.schluessel, wo, r, x, dArchiv: x.flaecheAusTotListe - x.flaecheFinalScore});
  }
  return aus;
}
function pruefeAuswahl(aus) {
  const g = [], ist = aus.map(a => `${a.schluessel}#${a.wo}#${a.dArchiv}`).sort(), soll = ERWARTET.map(e => `${e.schluessel}#${e.wo}#${e.dArchiv}`).sort();
  if (ist.join('\n') !== soll.join('\n')) g.push(`Auswahl: ${aus.length} Stellungen statt der 16 aus §3 (${ist.filter(k => !soll.includes(k)).concat(soll.filter(k => !ist.includes(k)).map(k => 'fehlt ' + k)).slice(0, 4).join('; ')})`);
  return g;
}

/* ── Belegung (§4, §7 Nr. 3) ── */
function brettFehler(s) {
  if (typeof s !== 'string' || s.length !== 361 || /[^.XO]/.test(s)) return 'Belegung hat nicht 361 Zeichen aus .XO';
  const b = brettAus(s), seen = new Uint8Array(361);
  for (let i = 0; i < 361; i++) {
    if (!b[i] || seen[i]) continue;
    const st = [i]; seen[i] = 1; let frei = 0;
    for (let k = 0; k < st.length; k++) for (const n of NB[st[k]]) {
      if (!b[n]) frei++; else if (b[n] === b[i] && !seen[n]) { seen[n] = 1; st.push(n); }
    }
    if (!frei) return `Kette bei ${L.zuGtp(i)} ohne Freiheit`;
  }
  return null;
}
/* Steine der Belegung als play-Befehle: Punkte in fester Reihenfolge 0..360 (zeilenweise von oben) */
const zuegeBelegung = s => [...s].map((c, i) => (c === 'X' ? `play black ${L.zuGtp(i)}` : c === 'O' ? `play white ${L.zuGtp(i)}` : null)).filter(Boolean);
/* Zugfolge aus dem Archiv bis einschließlich Index (wie die Zähldiagnose); Brett nachgespielt */
function zugfolge(rec, index) {
  const b = new Uint8Array(361), befehle = [];
  let f = rec.beginnt === 'S' ? 1 : 2;
  for (const m of rec.zuege.slice(0, index + 1)) {
    befehle.push(`play ${f === 1 ? 'black' : 'white'} ${m}`);
    if (m !== 'pass') {
      const i = L.vonGtp(m); b[i] = f;
      for (const n of NB[i]) if (b[n] === 3 - f) {
        const st = [n], seen = new Set(st); let frei = 0;
        for (let k = 0; k < st.length; k++) for (const q of NB[st[k]]) { if (!b[q]) frei++; else if (b[q] === 3 - f && !seen.has(q)) { seen.add(q); st.push(q); } }
        if (!frei) for (const s of st) b[s] = 0;
      }
    }
    f = 3 - f;
  }
  return {befehle, brett: Array.from(b, c => '.XO'[c]).join('')};
}

/* ── GTP (§5): jeder Befehl muss mit „=“ beantwortet werden ── */
async function ablauf(gnugo, seed, plays) {
  const prog = Z.gtpRoh(gnugo, F.gnugoArgumente(seed)), log = [], fehler = [];
  try {
    for (const b of [...KOPF, ...plays, ...ABFRAGEN]) {
      const a = await prog.frage(b); log.push({befehl: b, antwort: a.roh});
      if (!a.ok) { fehler.push(`„${b}“: ${a.roh.slice(0, 160)}`); break; }
    }
  } finally { prog.ende(); }
  return {log, fehler};
}
const antwort = (log, b) => { const x = log.find(e => e.befehl === b); return x ? x.antwort : null; };

/* ── Auswertung einer Stellung (rein) ── */
function auswerte(brettStr, log, dArchiv, archiv) {
  const gruende = [], b = brettAus(brettStr);
  const m = {alive: Z.punkte(antwort(log, 'final_status_list alive')), dead: Z.punkte(antwort(log, 'final_status_list dead')),
    seki: Z.punkte(antwort(log, 'final_status_list seki')), wt: Z.punkte(antwort(log, 'final_status_list white_territory')),
    bt: Z.punkte(antwort(log, 'final_status_list black_territory')), dame: Z.punkte(antwort(log, 'final_status_list dame'))};
  for (let p = 0; p < 361; p++) {
    const in_ = Object.entries(m).filter(([, s]) => s.has(p)).map(([k]) => k);
    if (in_.length > 1) { gruende.push(`${L.zuGtp(p)} in mehreren Listen (${in_.join(', ')})`); break; }
  }
  for (const [farbe, f] of [['black', 1], ['white', 2]]) {
    const bei = Z.punkte(antwort(log, `list_stones ${farbe}`));
    for (let p = 0; p < 361; p++) if ((b[p] === f) !== bei.has(p)) { gruende.push(`list_stones ${farbe} weicht bei ${L.zuGtp(p)} ab`); break; }
  }
  const finalRoh = Z.ohneKopf(antwort(log, 'final_score')).trim(), stand = L.standAusFinalScore(finalRoh);
  if (!Number.isFinite(stand)) gruende.push('final_score nicht endlich');
  const zb = L.zaehlbestandteile(b, {1: 0, 2: 0}, m.dead, KOMI, NB);
  const wert = f => (f === 1 ? 1 : f === 2 ? -1 : 0);
  const stellen = [], je = Object.fromEntries(KLASSEN.map(k => [k, 0]));
  let summe = 0;
  for (let p = 0; p < 361; p++) {
    let g, gk;
    if (m.alive.has(p)) { g = wert(b[p]); gk = 'lebend'; }
    else if (m.dead.has(p)) { g = -wert(b[p]); gk = 'tot'; }
    else if (m.seki.has(p)) { g = wert(b[p]); gk = b[p] ? 'seki-Stein' : 'seki-Punkt'; }
    else if (m.bt.has(p)) { g = 1; gk = 'gebiet-S'; }
    else if (m.wt.has(p)) { g = -1; gk = 'gebiet-W'; }
    else if (m.dame.has(p)) { g = 0; gk = 'dame'; }
    else { g = 0; gk = b[p] ? 'unklassifiziert-Stein' : 'unklassifiziert-leer'; }
    const a = wert(zb.besitzer[p]);
    if (a === g) continue;
    const klasse = gk === 'tot' ? 'T' : gk.startsWith('gebiet') ? (a === 0 ? 'G-N' : 'G-F') : gk.startsWith('seki') ? 'S-B'
      : gk === 'dame' ? 'D-B' : gk.startsWith('unklassifiziert') ? 'U' : 'lebend';
    if (klasse === 'lebend') gruende.push(`lebender Stein ${L.zuGtp(p)} von der App anders gezählt`);
    je[klasse] = (je[klasse] || 0) + 1; summe += a - g;
    stellen.push({punkt: L.zuGtp(p), gnugo: gk, app: a === 1 ? 'S' : a === -1 ? 'W' : 'neutral', klasse, beitrag: a - g});
  }
  const dNeu = zb.flaeche.stand - stand, rest = dNeu - summe;
  const abwPunkte = new Set(stellen.map(s => s.punkt));
  const regionen = zb.regionen.filter(r => r.punkte.some(p => abwPunkte.has(L.zuGtp(p))))
    .map(r => ({groesse: r.groesse, rand: r.rand, punkte: r.punkte.map(L.zuGtp), klassen: [...new Set(stellen.filter(s => r.punkte.map(L.zuGtp).includes(s.punkt)).map(s => s.klasse))]}));
  const totNeu = [...m.dead].map(L.zuGtp).sort(), totArchiv = archiv && archiv.tote ? [...archiv.tote].sort() : null;
  return {gruende, finalScore: finalRoh, stand, flaecheApp: zb.flaeche.stand, dNeu, summe, rest, bilanzGehtAuf: Math.abs(rest) < 1e-9,
    dArchiv, wiedergabe: {dNeuMinusDArchiv: dNeu - dArchiv, finalScoreGleich: archiv ? finalRoh === archiv.finalScore : null,
      totListeGleich: totArchiv ? totNeu.join(' ') === totArchiv.join(' ') : null},
    klassen: je, stellen, regionen, listenGroesse: Object.fromEntries(Object.entries(m).map(([k, s]) => [k, s.size])), tote: totNeu};
}

/* Zwei Läufe je Weg, identische Rohantworten (§7 Nr. 6) */
async function wegMessen(gnugo, seed, plays, brettStr, dArchiv, archiv) {
  const l1 = await ablauf(gnugo, seed, plays), l2 = await ablauf(gnugo, seed, plays), gruende = [];
  for (const [k, l] of [l1, l2].entries()) for (const f of l.fehler) gruende.push(`Lauf ${k + 1}: ${f}`);
  const gleich = l1.log.length === l2.log.length && l1.log.every((e, k) => e.antwort === l2.log[k].antwort);
  if (!gleich) gruende.push('zwei Läufe mit demselben Seed nicht identisch');
  let a = null;
  if (!gruende.length) { try { a = auswerte(brettStr, l1.log, dArchiv, archiv); gruende.push(...a.gruende); } catch (e) { gruende.push('Auswertung: ' + e.message.slice(0, 160)); } }
  return {gruende, auswertung: a, log: l1.log};
}

async function lauf(opt) {
  const gruende = [], kopf = {};
  const zipSha = sha256(fs.readFileSync(opt.zip));
  if (zipSha !== ZIP_SHA) gruende.push(`SHA-256 von bericht.zip ${zipSha} statt ${ZIP_SHA}`);
  const zeilen = ladeZeilen(opt.daten);
  if (zeilen.length !== ZEILEN) gruende.push(`${zeilen.length} Ergebniszeilen statt ${ZEILEN}`);
  const aus = auswahl(zeilen);
  gruende.push(...pruefeAuswahl(aus));
  const v = spawnSync(opt.gnugo, ['--version'], {encoding: 'utf8'});
  kopf.gnugoVersion = ((v.stdout || '') + (v.stderr || '')).trim().split('\n')[0];
  if (kopf.gnugoVersion !== GNUGO_VERSION) gruende.push(`GNU-Go-Version „${kopf.gnugoVersion}“ statt „${GNUGO_VERSION}“`);
  Object.assign(kopf, {paket: opt.paket || null, node: process.version, image: process.env.ImageVersion || null, commit: opt.commit,
    zipSha, argumenteOhneSeed: F.gnugoArgumente('<seed>').join(' ')});
  const archive = {};
  const stellungen = [];
  for (const s of aus) {
    const e = {schluessel: s.schluessel, wo: s.wo, seed: s.r.seed, dArchiv: s.dArchiv, gruende: [], wege: {}};
    const bf = brettFehler(s.x.brett); if (bf) e.gruende.push(bf);
    if (!bf) {
      const w = await wegMessen(opt.gnugo, s.r.seed, zuegeBelegung(s.x.brett), s.x.brett, s.dArchiv, s.x);
      e.wege.belegung = w.auswertung; e.gruende.push(...w.gruende.map(g => 'Belegung: ' + g)); e.logBelegung = w.log;
      if (s.wo === 'anfang') {
        const k = `${s.r.gruppe}|${s.r.datei}`;
        archive[k] = archive[k] || L.leseJsonl(path.join(WURZEL, ARCHIV[k]));
        const rec = archive[k].find(q => q.nr === s.r.nr);
        const zf = zugfolge(rec, s.r.index);
        if (zf.brett !== s.x.brett) e.gruende.push('Zugfolge: nachgespielte Stellung ungleich der gespeicherten Belegung');
        else {
          const w2 = await wegMessen(opt.gnugo, s.r.seed, zf.befehle, s.x.brett, s.dArchiv, s.x);
          e.wege.zugfolge = w2.auswertung; e.gruende.push(...w2.gruende.map(g => 'Zugfolge: ' + g));
          if (w2.auswertung && e.wege.belegung) {
            const A = e.wege.belegung, B = w2.auswertung;
            e.gegenprobe = {finalScoreGleich: A.finalScore === B.finalScore, listenGleich: JSON.stringify(A.listenGroesse) === JSON.stringify(B.listenGroesse) && A.tote.join(' ') === B.tote.join(' ') && JSON.stringify(A.stellen) === JSON.stringify(B.stellen)};
          }
        }
      }
    }
    stellungen.push(e);
  }
  for (const e of stellungen) for (const g of e.gruende) gruende.push(`${e.schluessel} ${e.wo}: ${g}`);
  return {version: 1, gueltig: gruende.length === 0, gruende, kopf, stellungen};
}

/* ── Bericht ── */
function berichtMd(E) {
  const z = [], f = x => (x > 0 ? '+' : '') + x;
  z.push('# Zählung: Punktklassen der 16 Stellungen', '', 'Vorabfestlegung: docs/zaehlung-punkte-vorabfestlegung.md. Beschreibend, kein Test.',
    `GNU Go: ${E.kopf.gnugoVersion}; Paket ${E.kopf.paket || '–'}; Argumente ${E.kopf.argumenteOhneSeed}; Commit ${E.kopf.commit}.`, '',
    E.gueltig ? '**Gültig.**' : `**KEIN URTEIL.** ${E.gruende.slice(0, 20).join(' | ')}`, '');
  z.push('## Je Stellung (Weg Belegung)', '',
    '- **Rest der Punktbilanz** r = d_neu − Σ(a−g): wie viel der neu gemessenen Zähldifferenz nach der Zuordnung der einzelnen Brettpunkte offenbleibt.',
    '- **Abweichung vom Archiv** d_neu − d_archiv: ob die frühere Zähldifferenz wiederkehrt. Zusätzlich sind `final_score` und Tot-Liste einzeln mit dem Archiv verglichen; so bleibt sichtbar, wenn dieselbe Differenz trotz veränderter Einzelwerte entsteht.', '',
    '| Einheit | Lage | final_score neu | final_score wie Archiv | Fläche App | d_neu | Σ(a−g) | Rest r | d_archiv | d_neu − d_archiv | Tot-Liste wie Archiv | G-N | G-F | S-B | D-B | T | U | Gegenprobe Zugfolge |',
    '|---|---|---|---|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|---:|---|');
  for (const e of E.stellungen) {
    const a = e.wege.belegung;
    if (!a) { z.push(`| ${e.schluessel.replace(/\|/g, '\\|')} | ${e.wo} | – | | | | | | ${f(e.dArchiv)} | | | | | | | | | ${e.gruende[0] || ''} |`); continue; }
    const gp = e.wo === 'ende' ? '–' : e.gegenprobe ? (e.gegenprobe.finalScoreGleich && e.gegenprobe.listenGleich ? 'gleich' : 'verschieden') : 'fehlt';
    z.push(`| ${e.schluessel.replace(/\|/g, '\\|')} | ${e.wo} | ${a.finalScore} | ${a.wiedergabe.finalScoreGleich ? 'ja' : 'nein'} | ${a.flaecheApp} | ${f(a.dNeu)} | ${f(a.summe)} | ${f(a.rest)} | ${f(e.dArchiv)} | ${f(a.wiedergabe.dNeuMinusDArchiv)} | ${a.wiedergabe.totListeGleich ? 'ja' : 'nein'} | ${KLASSEN.map(k => a.klassen[k]).join(' | ')} | ${gp} |`);
  }
  const alle = E.stellungen.map(e => e.wege.belegung).filter(Boolean);
  z.push('', '## Zusammenfassung', '',
    `- Stellungen ausgewertet: ${alle.length} von ${E.stellungen.length}; Bilanz geht auf (r = 0): ${alle.filter(a => a.bilanzGehtAuf).length}; wiedergegeben (d_neu = d_archiv): ${alle.filter(a => a.wiedergabe.dNeuMinusDArchiv === 0).length}.`,
    `- Punkte je Klasse über alle: ${KLASSEN.map(k => `${k} ${alle.reduce((s, a) => s + a.klassen[k], 0)}`).join(', ')}; Stellungen mit der Klasse: ${KLASSEN.map(k => `${k} ${alle.filter(a => a.klassen[k] > 0).length}`).join(', ')}.`,
    '- Lesart (§6): H1 (G-N), H2 (S-B), H3 (D-B) gelten als gestützt, wenn die Klasse in mindestens einer Stellung zur Differenz beiträgt; das ist keine Ursache und keine Aussage, welches Verfahren richtig zählt.', '');
  z.push('## Abweichende Punkte und Regionen', '');
  for (const e of E.stellungen) {
    const a = e.wege.belegung; if (!a) continue;
    z.push(`### ${e.schluessel} (${e.wo})`, '', a.stellen.length ? a.stellen.map(s => `- ${s.punkt}: GNU Go ${s.gnugo}, App ${s.app}, Klasse ${s.klasse}, Beitrag ${f(s.beitrag)}`).join('\n') : '- keine', '');
    for (const r of a.regionen) z.push(`- Region ${r.groesse} Punkte, Rand ${r.rand}, Klassen ${r.klassen.join('/')}: ${r.punkte.join(' ')}`);
    z.push('');
  }
  return z.join('\n') + '\n';
}

async function main() {
  const a = process.argv.slice(2), befehl = a.shift(), opt = {gnugo: '/usr/games/gnugo'};
  for (let i = 0; i < a.length; i += 2) {
    const k = a[i], v = a[i + 1];
    if (!/^--(daten|zip|aus|commit|gnugo|paket-version)$/.test(k) || v === undefined) { console.error('Unbekannte oder unvollständige Option ' + k); process.exit(2); }
    opt[k === '--paket-version' ? 'paket' : k.slice(2)] = v;
  }
  if (befehl !== 'lauf' || !opt.daten || !opt.zip || !opt.aus || !/^[0-9a-f]{40}$/.test(opt.commit || '')) {
    console.error('Aufruf: lauf --daten verz --zip bericht.zip --aus verz --commit <40-hex> [--gnugo pfad] [--paket-version t]'); process.exit(2);
  }
  fs.mkdirSync(opt.aus, {recursive: true});
  const E = await lauf(opt);
  const ohneLog = {...E, stellungen: E.stellungen.map(({logBelegung, ...r}) => r)};
  fs.writeFileSync(path.join(opt.aus, 'ergebnis.json'), JSON.stringify(ohneLog, null, 1) + '\n');
  fs.writeFileSync(path.join(opt.aus, 'gtp-belegung.json'), JSON.stringify(E.stellungen.map(e => ({schluessel: e.schluessel, wo: e.wo, log: e.logBelegung || null}))) + '\n');
  const md = berichtMd(E);
  fs.writeFileSync(path.join(opt.aus, 'bericht.md'), md);
  console.log(md);
  process.exit(E.gueltig ? 0 : 1);
}

if (require.main === module) main().catch(e => { console.error(e.stack || e.message); process.exit(1); });
module.exports = {ERWARTET, KLASSEN, ZIP_SHA, GNUGO_VERSION, auswahl, pruefeAuswahl, brettFehler, zuegeBelegung, zugfolge, auswerte, ablauf, wegMessen, lauf, berichtMd, ladeZeilen};
