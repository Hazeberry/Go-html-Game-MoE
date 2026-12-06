// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Nachrechnung des Regelurteils nach Ebenen (docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md).

   Nur Rohdaten von Lauf 1, kein Fuego, keine Engine:
     F1 Gebietserkennung: App und GNU Go je Region gegen Fuegos Ausgangszählung Z0 (alle 19 Regionen).
     F2 taktische Klärung: Fortsetzungen nachspielen; je Seed alle zutreffenden Merkmale M-S (Schlagen), M-W
        (Statuswechsel), M-G (Grenze geschlossen), M-D (neutraler Punkt gefüllt), dazu eine Hauptkategorie N-T vor N-G
        vor N-D, sonst N-X (8 N-Regionen; die U-Region beschreibend ohne Hauptkategorie der Region).
     F3 Tot-Status an der Region: Steine angrenzender Ketten, die Fuego (tot0, erster Seed) und GNU Go verschieden
        einstufen.
   Gültigkeit §6: Prüfsummen der Eingaben, 14 Stellungen / 19 Regionen / vier Seeds ohne Fehler und Zuggrenze, Reproduktion
   von wert0, wertEnde (alle 361 Punkte) und der Kategorien aus urteile.json, legales Nachspielen, Z0 je Region einig,
   vollständige Merkmale.

   Aufruf (nur in GitHub Actions, nach Go):
     node auswertung/zaehlung-regelurteil/nachrechnung.js --aus <verz> --commit <40-hex>
   Exit 0 gültig, 1 KEIN URTEIL, 2 Bedienfehler. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), {spawnSync} = require('child_process');
const L = require('../endspiel/passregel-lib.js');
const R = require('./lauf.js');

const WURZEL = path.join(__dirname, '..', '..');
const EINGABEN = {
  roh: ['docs/daten/zaehlung-regelurteil/lauf1/rohdaten.tar.gz', 'ca62c915a5e80c244080983f1f47f66198e29c8ca793ccb42535ffda21e768f2'],
  urteile: ['docs/daten/zaehlung-regelurteil/lauf1/urteile.json', 'f7d3564eab5412f6612decd3ee4da005f5485dac613682d52c6bb6b70d8e871b'],
  ergebnis: ['docs/daten/zaehlung-punkte/lauf1/ergebnis.json', '28a0c43b45597bac04bd37512a7e9a8ba134265d5408533d1edfa3bc271d7b8a'],
};
const SOLL = {stellungen: 14, regionen: 19, seeds: 4};
const MERKMALE = ['M-S', 'M-W', 'M-G', 'M-D'];
const HAUPT = ['N-T', 'N-G', 'N-D', 'N-X'];
const NB = Array.from({length: 361}, (_, i) => {
  const x = i % 19, y = Math.floor(i / 19), n = [];
  if (x > 0) n.push(i - 1); if (x < 18) n.push(i + 1); if (y > 0) n.push(i - 19); if (y < 18) n.push(i + 19);
  return n;
});
const sha256 = b => crypto.createHash('sha256').update(b).digest('hex');
const brettAus = s => Uint8Array.from(s, c => (c === 'X' ? 1 : c === 'O' ? 2 : 0));
const gleichArr = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);

function kette(b, i) {
  const c = b[i], s = [i], seen = new Set(s); let frei = 0;
  for (let k = 0; k < s.length; k++) for (const n of NB[s[k]]) { if (!b[n]) frei++; else if (b[n] === c && !seen.has(n)) { seen.add(n); s.push(n); } }
  return {steine: s, frei};
}
/* Fortsetzung nachspielen; Rückgabe: Endbrett und geschlagene Steine mit Halbzug. Wirft bei Zug auf besetztes Feld,
   unlesbarem Zug oder Selbstmord. */
function nachspielen(brett0, zuege, amZug) {
  const b = Uint8Array.from(brett0), geschlagen = []; let f = amZug;
  zuege.forEach((z, h) => {
    if (!/^pass$/i.test(z)) {
      if (!/^[A-HJ-T]([1-9]|1[0-9])$/i.test(z)) throw new Error('Zug unlesbar: ' + z);
      const i = L.vonGtp(z);
      if (b[i]) throw new Error(`Halbzug ${h + 1}: ${z} auf besetztem Feld`);
      b[i] = f;
      for (const n of NB[i]) if (b[n] === 3 - f) {
        const k = kette(b, n);
        if (!k.frei) for (const s of k.steine) { geschlagen.push({punkt: L.zuGtp(s), farbe: b[s] === 1 ? 'S' : 'W', halbzug: h + 1}); b[s] = 0; }
      }
      if (!kette(b, i).frei) throw new Error(`Halbzug ${h + 1}: ${z} ist Selbstmord`);
    }
    f = 3 - f;
  });
  return {b, geschlagen};
}
/* Steine der Ketten (Ausgangsbelegung), die einen Regionspunkt enthalten oder orthogonal an einen grenzen */
function angrenzend(b0, punkte) {
  const menge = new Set();
  for (const p of punkte) {
    const i = L.vonGtp(p);
    for (const q of [i, ...NB[i]]) if (b0[q] && !menge.has(q)) for (const s of kette(b0, q).steine) menge.add(s);
  }
  return menge;
}
/* Merkmale und Hauptkategorie eines Seeds an einer Region (§4.2) */
function merkmale(b0, punkte, seed, amZug) {
  const {b, geschlagen} = nachspielen(b0, seed.zuege, amZug);
  const idx = punkte.map(L.vonGtp), inRegion = new Set(idx), nah = angrenzend(b0, punkte);
  const z0 = R.zaehle(b0, seed.tot0), zE = R.zaehle(b, seed.totEnde);
  const t0 = new Set(seed.tot0), tE = new Set(seed.totEnde), weg = new Set(geschlagen.map(g => L.vonGtp(g.punkt)));
  const ms = geschlagen.filter(g => { const i = L.vonGtp(g.punkt); return inRegion.has(i) || nah.has(i); });
  const mw = [...nah].filter(i => b0[i] && b0[i] === b[i] && !weg.has(i) && t0.has(i) !== tE.has(i))
    .map(i => ({punkt: L.zuGtp(i), richtung: t0.has(i) ? 'tot → lebend' : 'lebend → tot'}));
  const mg = idx.filter(i => !b[i] && zE[i] !== 0 && zE[i] !== z0[i]).map(L.zuGtp);
  const md = idx.filter(i => z0[i] === 0 && b[i]).map(i => ({punkt: L.zuGtp(i), farbe: b[i] === 1 ? 'S' : 'W'}));
  const geaendert = idx.filter(i => z0[i] !== zE[i]);
  const m = {'M-S': ms.length > 0, 'M-W': mw.length > 0, 'M-G': mg.length > 0, 'M-D': md.length > 0};
  const haupt = m['M-S'] || m['M-W'] ? 'N-T' : m['M-G'] ? 'N-G' : !geaendert.length ? 'unverändert' : geaendert.every(i => b[i] && z0[i] === 0) ? 'N-D' : 'N-X';
  /* „unverändert“: kein Punkt ändert seinen Wert und weder M-S, M-W noch M-G (Nachtrag „Umsetzung“ Nr. 8) */
  return {seed: seed.seed, merkmale: m, belege: {'M-S': ms, 'M-W': mw, 'M-G': mg, 'M-D': md}, haupt,
    geaendert: geaendert.map(L.zuGtp), zj: idx.map(i => zE[i])};
}

/* Kern (§4, §6), rein: Eingaben als Objekte, soll = erwartete Anzahlen */
function rechne({E, stellungen, urteile}, soll = SOLL) {
  const gruende = [], regionenSoll = R.regionen(E), out = [];
  if (regionenSoll.length !== soll.stellungen) gruende.push(`${regionenSoll.length} Stellungen mit Region statt ${soll.stellungen}`);
  const nReg = regionenSoll.reduce((s, x) => s + x.regionen.length, 0);
  if (nReg !== soll.regionen) gruende.push(`${nReg} Regionen statt ${soll.regionen}`);
  if (stellungen.length !== soll.stellungen) gruende.push(`${stellungen.length} Stellungsdateien statt ${soll.stellungen}`);
  if (urteile.length !== soll.regionen) gruende.push(`${urteile.length} Urteile statt ${soll.regionen}`);
  let k = 0;
  for (let nr = 0; nr < regionenSoll.length; nr++) {
    const st = stellungen.find(x => x.nr === nr), sr = regionenSoll[nr];
    if (!st) { gruende.push(`Stellung ${nr} fehlt`); k += sr.regionen.length; continue; }
    if (st.schluessel !== sr.schluessel || st.wo !== sr.wo) { gruende.push(`Stellung ${nr}: falsche Einheit`); k += sr.regionen.length; continue; }
    if (st.seeds.length !== soll.seeds) gruende.push(`Stellung ${nr}: ${st.seeds.length} Seeds statt ${soll.seeds}`);
    const b0 = brettAus(st.brett);
    for (const s of st.seeds) {
      if (s.fehler) gruende.push(`Stellung ${nr}, Seed ${s.seed}: Fehler ${s.fehler}`);
      if (s.zuggrenze) gruende.push(`Stellung ${nr}, Seed ${s.seed}: Zuggrenze`);
      if (s.fehler || !s.wert0 || !s.wertEnde || !s.zuege) continue;
      if (!gleichArr(Array.from(R.zaehle(b0, s.tot0)), s.wert0)) gruende.push(`Stellung ${nr}, Seed ${s.seed}: wert0 nicht reproduziert`);
      try {
        const {b} = nachspielen(b0, s.zuege, st.amZug);
        if (!gleichArr(Array.from(R.zaehle(b, s.totEnde)), s.wertEnde)) gruende.push(`Stellung ${nr}, Seed ${s.seed}: wertEnde nicht reproduziert`);
      } catch (e) { gruende.push(`Stellung ${nr}, Seed ${s.seed}: ${e.message}`); }
    }
    const zu = R.zuordnungen(st.brett, st.gnugoTote, st.stellen);
    const gnuTot = new Set(st.gnugoTote.map(L.vonGtp));
    for (const reg of sr.regionen) {
      const u = urteile[k++], kat = R.kategorie({...reg, app: zu.app, gnu: zu.gnu}, st.seeds);
      if (!u || u.schluessel !== st.schluessel || u.wo !== st.wo || !gleichArr(u.punkte, reg.punkte)) { gruende.push(`Region ${k}: Einheit passt nicht zu urteile.json`); continue; }
      if (u.kat !== kat.kat) gruende.push(`Region ${k} (${st.schluessel.split('|').slice(2).join('|')}): Kategorie ${kat.kat} statt ${u.kat}`);
      const idx = reg.punkte.map(L.vonGtp), ok = st.seeds.every(s => s.wert0);
      const z0s = ok ? st.seeds.map(s => idx.map(i => s.wert0[i])) : [];
      if (ok && !z0s.every(v => gleichArr(v, z0s[0]))) gruende.push(`Region ${k}: Z0 über die Seeds uneinig`);
      const z0 = z0s[0] || [], app = idx.map(i => zu.app[i]), gnu = idx.map(i => zu.gnu[i]);
      const f1 = {appGleichZ0: gleichArr(app, z0), gnuGleichZ0: gleichArr(gnu, z0),
        appAbweichend: idx.filter((_, j) => app[j] !== z0[j]).length, gnuAbweichend: idx.filter((_, j) => gnu[j] !== z0[j]).length};
      const tot0 = new Set(st.seeds[0] && st.seeds[0].tot0 || []);
      const f3 = [...angrenzend(b0, reg.punkte)].filter(i => tot0.has(i) !== gnuTot.has(i)).sort((a, b) => a - b)
        .map(i => ({punkt: L.zuGtp(i), fuego: tot0.has(i) ? 'tot' : 'lebend', gnugo: gnuTot.has(i) ? 'tot' : 'lebend'}));
      const eintrag = {nr, schluessel: st.schluessel, wo: st.wo, punkte: reg.punkte, rand: reg.rand, kat: u.kat, z0, app, gnu, f1, f3};
      if (u.kat === 'N' || u.kat === 'U') {
        try {
          const je = st.seeds.map(s => merkmale(b0, reg.punkte, s, st.amZug));
          const anzahl = Object.fromEntries(MERKMALE.map(m => [m, je.filter(x => x.merkmale[m]).length]));
          const hs = je.map(x => x.haupt);
          eintrag.f2 = {seeds: je, anzahl, haupt: u.kat === 'U' ? null : hs.every(h => h === hs[0]) ? hs[0] : 'uneinig', hauptJeSeed: hs};
          if (u.kat === 'N' && hs.includes('unverändert')) gruende.push(`Region ${k}: N, aber ein Seed ohne geänderten Punkt`);
          if (u.kat === 'N' && (je.length !== soll.seeds || !je.every(x => MERKMALE.every(m => typeof x.merkmale[m] === 'boolean')))) gruende.push(`Region ${k}: Merkmale unvollständig`);
        } catch (e) { gruende.push(`Region ${k}: ${e.message}`); }
      }
      out.push(eintrag);
    }
  }
  return {gueltig: gruende.length === 0, gruende, regionen: out};
}

function berichtMd(B, kopf) {
  const kurz = s => s.split('|').slice(2).join('|'), gruppe = r => (r.rand === 'SW' ? 'beide Randfarben' : 'eine Randfarbe');
  const z = ['# Nachrechnung des Regelurteils nach Ebenen (Lauf 1)', '',
    'Vorabfestlegung: docs/zaehlung-regelurteil-nachrechnung-vorabfestlegung.md. Rechnung auf den Rohdaten von Lauf 1, kein Fuego.',
    `Commit ${kopf.commit}.`, '', B.gueltig ? '**Gültig.**' : `**KEIN URTEIL.** ${B.gruende.join(' | ')}`, '',
    '## F1 Gebietserkennung und F3 Tot-Status', '',
    '| Einheit | Lage | Punkte | Rand | Lauf 1 | App = Z0 | GNU Go = Z0 | abweichend App / GNU Go | Tot-Status verschieden (Fuego / GNU Go) |',
    '|---|---|---:|---|---|---|---|---|---|'];
  for (const r of B.regionen) z.push(`| ${kurz(r.schluessel).replace(/\|/g, '\\|')} | ${r.wo} | ${r.punkte.length} | ${r.rand} | ${r.kat} | ${r.f1.appGleichZ0 ? 'ja' : 'nein'} | ${r.f1.gnuGleichZ0 ? 'ja' : 'nein'} | ${r.f1.appAbweichend} / ${r.f1.gnuAbweichend} | ${r.f3.length ? r.f3.map(x => `${x.punkt} ${x.fuego}/${x.gnugo}`).join(', ') : '–'} |`);
  z.push('', '## F2 Merkmale der Klärung (N-Regionen und U-Region)', '',
    '| Einheit | Punkte | Lauf 1 | M-S | M-W | M-G | M-D | Hauptkategorie je Seed | Hauptkategorie |', '|---|---:|---|---:|---:|---:|---:|---|---|');
  for (const r of B.regionen.filter(x => x.f2)) z.push(`| ${kurz(r.schluessel).replace(/\|/g, '\\|')} | ${r.punkte.length} | ${r.kat} | ${MERKMALE.map(m => r.f2.anzahl[m] + '/4').join(' | ')} | ${r.f2.hauptJeSeed.join(', ')} | ${r.f2.haupt || '– (U, beschreibend)'} |`);
  z.push('', '## Zusammenfassung je Gruppe', '');
  for (const g of ['beide Randfarben', 'eine Randfarbe']) {
    const rs = B.regionen.filter(x => gruppe(x) === g), n = rs.filter(x => x.kat === 'N');
    z.push(`- ${g}: ${rs.length} Regionen; App = Z0 in ${rs.filter(x => x.f1.appGleichZ0).length}, GNU Go = Z0 in ${rs.filter(x => x.f1.gnuGleichZ0).length}; Tot-Status an der Region verschieden in ${rs.filter(x => x.f3.length).length}`);
    if (n.length) {
      z.push(`  - N-Regionen ${n.length}; Hauptkategorie: ${[...HAUPT, 'uneinig'].map(h => `${h} ${n.filter(x => x.f2 && x.f2.haupt === h).length}`).join(', ')}`);
      z.push(`  - je Merkmal (mindestens ein Seed / alle vier): ${MERKMALE.map(m => `${m} ${n.filter(x => x.f2 && x.f2.anzahl[m] > 0).length}/${n.filter(x => x.f2 && x.f2.anzahl[m] === 4).length}`).join(', ')}`);
    }
  }
  z.push('', 'M-S Schlagen, M-W Statuswechsel, M-G Grenze geschlossen, M-D neutraler Punkt gefüllt; Zahlen = Seeds, in denen das Merkmal zutrifft.');
  return z.join('\n') + '\n';
}

function main() {
  const a = process.argv.slice(2), o = {};
  for (let i = 0; i < a.length; i += 2) {
    if (!/^--(aus|commit)$/.test(a[i]) || a[i + 1] === undefined) { console.error('Unbekannte oder unvollständige Option ' + a[i]); process.exit(2); }
    o[a[i].slice(2)] = a[i + 1];
  }
  if (!o.aus || !/^[0-9a-f]{40}$/.test(o.commit || '')) { console.error('Aufruf: --aus verz --commit <40-hex>'); process.exit(2); }
  const vorab = [], daten = {};
  for (const [name, [datei, soll]] of Object.entries(EINGABEN)) {
    const roh = fs.readFileSync(path.join(WURZEL, datei)), ist = sha256(roh);
    if (ist !== soll) vorab.push(`${datei}: SHA-256 ${ist} statt ${soll}`);
    daten[name] = roh;
  }
  const verz = fs.mkdtempSync(path.join(os.tmpdir(), 'nachrechnung-'));
  const t = spawnSync('tar', ['-xzf', path.join(WURZEL, EINGABEN.roh[0]), '-C', verz]);
  if (t.status !== 0) vorab.push('rohdaten.tar.gz nicht entpackbar');
  const rv = path.join(verz, 'roh'), stellungen = fs.existsSync(rv)
    ? fs.readdirSync(rv).filter(f => /^stellung-\d+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(rv, f), 'utf8'))) : [];
  const B = rechne({E: JSON.parse(daten.ergebnis), stellungen, urteile: JSON.parse(daten.urteile).urteile});
  B.gruende.unshift(...vorab); B.gueltig = B.gruende.length === 0;
  fs.mkdirSync(o.aus, {recursive: true});
  fs.writeFileSync(path.join(o.aus, 'nachrechnung.json'), JSON.stringify({commit: o.commit, eingaben: Object.fromEntries(Object.entries(EINGABEN).map(([k, [d, s]]) => [k, {datei: d, sha256: s}])), ...B}, null, 1) + '\n');
  const md = berichtMd(B, {commit: o.commit});
  fs.writeFileSync(path.join(o.aus, 'bericht.md'), md); console.log(md);
  process.exit(B.gueltig ? 0 : 1);
}

if (require.main === module) main();
module.exports = {nachspielen, angrenzend, merkmale, rechne, berichtMd, MERKMALE, HAUPT, EINGABEN, SOLL};
