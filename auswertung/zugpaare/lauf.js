#!/usr/bin/env node
// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Zugpaar-Diagnose (docs/zugpaare-diagnose-vorabfestlegung.md): Ablauf der Rechnung.

   Gerechnet wird nur in GitHub Actions (.github/workflows/zugpaare.yml), einmal und erst nach Hazeberrys Go. Partien werden keine gespielt.

   Aufruf:
     node auswertung/zugpaare/lauf.js vorbereiten --aus <dir> --commit <40 Hex>            Prüfsummen, Zahlen aus §3 und §4, Werkzeug-Kopie der index.html
     node auswertung/zugpaare/lauf.js teil --teil <i> --alt <dir> --aus <dir> --katago <pfad> --katago-bild <pfad> --modell <pfad>
     node auswertung/zugpaare/lauf.js gegenprobe --teil <i> --alt <dir> --aus <dir>        unveränderte Engine an den verschobenen Stellungen, eigener Prozess
     node auswertung/zugpaare/lauf.js bericht --alt <dir> --roh <dir> --commit <40 Hex> --aus <dir>
   Bericht: Exit 0 gültig, 1 KEIN URTEIL, 2 Aufruffehler. Die Konsole nennt nur Dauer und technische Fehler, nie ein Ergebnis. Auch die Zahl der
   Anfragen an KataGo steht dort nicht: Sie hängt daran, wie oft die Suche abweicht (grob schätzen lässt sie sich aus der Dauer trotzdem). */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const {spawnSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js'), X = require('../bewertung-messlatte/engine.js'), K = require('../bewertung-messlatte/katago.js'), L = require('../bewertung-messlatte/lauf.js');
const P = require('./plan.js'), Z = require('./engine.js'), F = require('./fragen.js');

/* Material und Gespeichertes; Tests geben künstliches herein (o.material, o.pruefung2, o.konfig, o.soll) */
function lade(o) {
  const m = o.material || M.baue(M.liesQuellen()), pruefung2 = o.pruefung2 || P.liesPruefung2();
  return {m, pruefung2, plan: P.plane(m, pruefung2.zeilen, o.konfig, o.soll)};
}
function vorbereiten(o) {
  const {plan} = lade(o);
  if (plan.gruende.length) throw new Error(`Material: ${plan.gruende.slice(0, 5).join('; ')}`);
  return L.vorbereiten(o.aus, o.commit);
}

/* ── Arbeit eines Teils ─────────────────────────────────────────────────── */
const kopf = (art, s, st) => ({art, id: s.id, stellung: M.stellungsHash(st.brett, st.gefangen, st.amZug)});
function sucheZeile(E, art, s, st) {
  const r = X.suche(E, s.id, st);
  return r.ohneSuche ? {...kopf(art, s, st), ohneSuche: r.ohneSuche} : {...kopf(art, s, st), zug: r.zug, q: r.q, wurzelkind: r.sims.map(x => x.baum[0][0]), kinder: r.kinder};
}
/* Kennung der Werte aller vier Bewerter an den ersten 64 Rollout-Enden, in der Form, in der Prüfung 2 sie gespeichert hat */
const fingerabdruck = ende => M.sha256(JSON.stringify(ende));
/* B: die gelosten Kandidaten mit 512 Rollouts. heute und teile aus Sicht der ziehenden Seite, teile nur an den ersten 64 Endstellungen. */
function entscheidungsZeile(E, s, st, mitFarbtausch) {
  const zeile = sucheZeile(E, 'B', s, st), bretter = [];
  if (zeile.ohneSuche) return zeile;
  zeile.kandidaten = X.waehleKandidaten(s.id, zeile.kinder).map(([feld, startgewicht]) => {
    const nach = X.nachKandidat(st, feld), roll = X.rollouts(E, s.id, feld, nach, st.amZug, F.LANG), kurz = roll.slice(0, F.KURZ), w = kurz.map(x => X.bewerte(E, x.ende, x.endeCap)), z = kurz.map(x => Z.zerlege(E, x.ende, x.endeCap, st.amZug).teile);
    if (mitFarbtausch) bretter.push([nach.brett, nach.gefangen], ...kurz.map(x => [x.ende, x.endeCap]));
    return {feld, startgewicht, heute: roll.map(x => x.wert), teile: F.TEILE.map((_, t) => z.map(x => x[t])), fingerabdruck: fingerabdruck(X.BEWERTER.map((_, i) => w.map(x => x[i])))};
  });
  if (mitFarbtausch) zeile.farbtausch = {bretter: bretter.length, falsch: bretter.filter(([b, g]) => !Z.farbtausch(E, b, g, st.amZug)).length};
  return zeile;
}
function umgebung(o) {
  const cpu = (() => { try { return /model name\s*:\s*(.+)/.exec(fs.readFileSync('/proc/cpuinfo', 'utf8'))[1].trim(); } catch (e) { if (process.platform !== 'darwin') return null; try { return require('child_process').execFileSync('sysctl', ['-n', 'machdep.cpu.brand_string'], {encoding: 'utf8'}).trim() || null; } catch (e2) { return null; } } })();
  const r = spawnSync(o.katago, ['version'], {encoding: 'utf8', timeout: 60000});
  return {cpu, kerne: os.cpus().length, node: process.version, katago: r.stdout ? r.stdout.trim().split('\n')[0] : null};
}

function teil(o) {
  const t0 = Date.now(), {m, plan} = lade(o), a = P.anteil(plan, o.teil);
  if (plan.gruende.length) throw new Error(`Material: ${plan.gruende.slice(0, 5).join('; ')}`);
  const E = X.ladeEngine(path.join(o.alt, 'index-werkzeug.html')), zeilen = [], offen = [], frage = (zeile, wo, st, feld) => offen.push({zeile, wo, feld, frage: L.frageKandidat(zeile.id, st, feld)});
  fs.mkdirSync(o.aus, {recursive: true});
  for (const s of a.B) {
    const st = M.hole(m, s), zeile = entscheidungsZeile(E, s, st, plan.farbtausch.has(s.id));
    zeilen.push(zeile);
    for (const f of P.fehlendeUrteile(zeile)) frage(zeile, 'neu', st, f);
    if (plan.wiederholung.has(s.id) && !zeile.ohneSuche) frage(zeile, 'wiederholt', st, P.wiederholtesFeld(zeile));
  }
  for (const s of a.zusatz) {
    const st = M.hole(m, s), zeile = sucheZeile(E, 'C1', s, st);
    zeilen.push(zeile);
    for (const f of P.fehlendeUrteile(zeile)) frage(zeile, 'neu', st, f);
  }
  const t1 = Date.now(), sha = f => M.sha256(fs.readFileSync(f));
  if (offen.length) {
    const antworten = K.rechne(offen.map(x => x.frage), {katago: o.katago, modell: o.modell, cfg: path.join(M.WURZEL, M.DATEIEN.cfg[0])});
    for (const {zeile, wo, feld, frage} of offen) (zeile[wo] = zeile[wo] || {})[feld] = {frage, antwort: antworten.get(frage.id)};
  }
  L.schreibeZeilen(path.join(o.aus, `roh-${o.teil}.jsonl.gz`), zeilen);
  const meta = {teil: o.teil, ...JSON.parse(fs.readFileSync(path.join(o.alt, 'meta.json'), 'utf8')), katago: sha(o.katagoBild), netz: sha(o.modell), umgebung: umgebung(o)};
  fs.writeFileSync(path.join(o.aus, `meta-${o.teil}.json`), JSON.stringify(meta) + '\n');
  const s = x => Math.round(x / 1000), text = `Teil ${o.teil}: ${s(Date.now() - t0)} s, davon Suchen und Rollouts ${s(t1 - t0)} s; ${zeilen.length} Datensätze`;
  fs.writeFileSync(path.join(o.aus, `zeit-${o.teil}.txt`), text + '\n');
  console.log(text);
}
/* §6 Nr. 7: Zu den verschobenen Stellungen ist nichts gespeichert. Die unveränderte index.html muss dort denselben Zug und dasselbe Q liefern. */
function gegenprobe(o) {
  const {m, plan} = lade(o), a = P.anteil(plan, o.teil), E = X.ladeEngine(path.join(o.alt, 'index-original.html'));
  const aus = a.gegenprobe.map(s => { const r = X.suche(E, s.id, M.hole(m, s), {mitschreiben: false}); return {art: 'original', id: s.id, ...(r.ohneSuche ? {ohneSuche: r.ohneSuche} : {zug: r.zug, q: r.q})}; });
  fs.mkdirSync(o.aus, {recursive: true});
  L.schreibeZeilen(path.join(o.aus, `original-${o.teil}.jsonl.gz`), aus);
  console.log(`Gegenprobe Teil ${o.teil}: ${aus.length} Stellungen mit der unveränderten Engine`);
}

/* ── Aufruf ─────────────────────────────────────────────────────────────── */
async function main(argv) {
  const [befehl, ...rest] = argv, falsch = text => Object.assign(new Error(text), {aufruf: true}), o = L.optionen(rest);
  const braucht = (...namen) => { for (const n of namen) if (o[n] === undefined) throw falsch(`--${n.replace(/[A-Z]/g, c => '-' + c.toLowerCase())} fehlt`); };
  const commit = () => { braucht('commit'); if (!/^[0-9a-f]{40}$/.test(o.commit)) throw falsch('--commit verlangt 40 Hex-Zeichen'); };
  if (befehl === 'vorbereiten') { braucht('aus'); commit(); vorbereiten(o); return 0; }
  if (befehl === 'teil') { braucht('teil', 'alt', 'aus', 'katago', 'katagoBild', 'modell'); teil(o); return 0; }
  if (befehl === 'gegenprobe') { braucht('teil', 'alt', 'aus'); gegenprobe(o); return 0; }
  if (befehl === 'bericht') { braucht('alt', 'roh', 'aus'); commit(); return require('./bericht.js').schreibe(o); }
  throw falsch('Befehl: vorbereiten | teil | gegenprobe | bericht');
}
module.exports = {lade, vorbereiten, sucheZeile, fingerabdruck, entscheidungsZeile, teil, gegenprobe, main};
if (require.main === module) main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e.aufruf ? `Bedienfehler: ${e.message}` : e.stack || String(e)); process.exitCode = 2; });
