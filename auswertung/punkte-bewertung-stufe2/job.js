// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, der Ablauf eines Jobs (docs/punkte-bewertung-stufe2-vorabfestlegung.md §2, §6): Protokoll lesen, frühere Starts klären, dann Schritt für Schritt, was
   zustand.naechstes nennt. Vor jeder Arbeit registrieren, danach sichern. Messen, Spielen und Zählen kommen von außen (o.tu), Tests setzen dort Attrappen ein.

   Rückgabe: 0 fertig, 1 nach Ablehnung oder angehalten neu starten, 3 KEIN URTEIL. Auf der Konsole stehen nur technische Angaben. */
'use strict';
const P = require('./plan.js'), K = require('./kalibrierung.js'), Z = require('./zustand.js');

const prozent = x => `${(100 * x).toFixed(1).replace('.', ',')} %`;
/* o: {protokoll, versuch, name, plan | null, job | null, k, planSumme, rechner: {jobId, runner, cpu, node}, starts(), pruefe(job, fehlstart), tu: {kalibriere, paar, zaehle, vergleiche, zaehlfunktion}, sag} */
async function arbeite(o) {
  const {protokoll: p, versuch, k} = o, kopf = {versuch, ...o.rechner, plan: o.planSumme}, lies = () => Z.spieleNach(p.ereignisse, {plan: o.plan, k, job: o.job, planSumme: o.planSumme});
  const aus = z => { for (const v of z.verstoesse) o.sag(`::error::${o.name}: ${v}`); o.sag(`${o.name}: KEIN URTEIL`); return 3; };
  const {bruch} = await p.lade();
  if (bruch) { o.sag(`::error::${bruch}`); return 3; }
  let z = lies();
  if (z.verstoesse.length) return aus(z);
  if (Z.naechstes(z, versuch).tun === 'fertig') { o.sag(`${o.name}: alles schon gesichert`); return 0; }
  const {nachtragen, unklar, aus: ende} = await Z.gleicheAb(z, await o.starts(), o.pruefe);
  for (const e of nachtragen) { await p.schreibe(e.art, {versuch, fuer: e.fuer, beleg: e.beleg}); o.sag(`${o.name}: Versuch ${e.fuer} als ${e.art} eingetragen: ${e.beleg.grund}`); }
  if (ende.length) {
    for (const e of ende) await p.schreibe(e.art, {versuch, fuer: e.fuer, beleg: e.beleg});
    return aus(lies());
  }
  if (unklar.length) {
    await p.schreibe('angehalten', {versuch, grund: 'nicht belegt', unklar});
    for (const u of unklar) o.sag(`::error::${o.name}: Ende von Versuch ${u.versuch} nicht als Infrastrukturfehler belegt (${u.grund}). Der Teil hält an.`);
    return 1;
  }
  for (;;) {
    z = lies();
    const n = Z.naechstes(z, versuch);
    if (n.tun === 'kein-urteil') return aus(z);
    if (n.tun === 'fertig') { o.sag(`${o.name}: fertig`); return 0; }
    if (n.tun === 'angehalten') { const grund = z.startAbgebrochen ? 'ein Start wurde vor jeder Registrierung abgebrochen' : `${z.fehlstarts} Fehlstarts in Folge`; await p.schreibe('angehalten', {versuch, grund}); o.sag(`::error::${o.name}: angehalten, ${grund}, weiter nur mit Hazeberrys Freigabe`); return 1; }
    if (n.tun === 'abgelehnt') { o.sag(`::error::${o.name}: Kalibrierung abgelehnt, auf einem neuen Runner neu starten`); return 1; }
    try {
      if (n.tun === 'kalibrieren') {
        const kalId = `kal-${o.ordnung}-${n.nummer}-${versuch}`;
        await sichere(() => p.schreibe('kal-registriert', {...kopf, kalId, nummer: n.nummer}));
        const r = await o.tu.kalibriere(), entscheidung = o.plan ? K.entscheide(n.nummer, r.stufe, k) : r.stufe;
        await sichere(() => p.schreibe('kal-gesichert', {versuch, kalId, M: r.M, T: r.T, M2: r.M2, entscheidung}, {name: `${kalId}.json.gz`, wert: r.roh}));
        o.sag(`${kalId}: M ${r.M}, T ${r.T} ms, M2 ${r.M2}, Abweichung ${prozent(r.abweichung)}, ${entscheidung}`);
      } else if (n.tun === 'zaehlfunktion') {
        await sichere(() => p.schreibe('zaehlung-registriert', kopf));
        const wert = await o.tu.zaehlfunktion();
        await sichere(() => p.schreibe('zaehlung-gesichert', {versuch}, {name: 'zaehlung.json.gz', wert}));
      } else if (n.tun === 'vergleich') {
        await sichere(() => p.schreibe('vergleich-registriert', {...kopf, T: n.T}));
        const wert = await o.tu.vergleiche(n.T);
        await sichere(() => p.schreibe('vergleich-gesichert', {versuch}, {name: `vergleich-${versuch}.json.gz`, wert}));
        o.sag(`${o.name}: Vergleich gesichert`);
      } else if (n.tun === 'paar') {
        const id = `${n.paar.id}-${n.paarversuch}`, t0 = Date.now();
        await sichere(() => p.schreibe('paar-registriert', {...kopf, id, paarId: n.paar.id, paarversuch: n.paarversuch, vorgaenger: n.vorgaenger, ...(n.kalId ? {kalId: n.kalId, T: n.T} : {})}));
        const wert = await o.tu.paar(n.paar, n.T || null);
        await sichere(() => p.schreibe('paar-gesichert', {versuch, id, paarId: n.paar.id}, {name: `${id}.json.gz`, wert}));
        o.sag(`${id}: gesichert nach ${Math.round((Date.now() - t0) / 1000)} s`);
      } else {
        const e = p.ereignisse.find(x => x.art === 'paar-gesichert' && x.paarId === n.paarId), wert = await o.tu.zaehle(p.datensatz(e));
        await sichere(() => p.schreibe('paar-gezaehlt', {versuch, paarId: n.paarId}, {name: `${n.paarId}-gnu.json.gz`, wert}));
      }
    } catch (e) {
      if (e.runnerverlust) throw e;   /* nur in Tests: Der Runner ist weg und schreibt nichts mehr */
      if (e.sicherung) { o.sag(`::error::${o.name}: Sicherung gescheitert: ${e.message}`); return 3; }
      await p.schreibe('technisch', {versuch, grund: String(e.message || e).slice(0, 500)}, {name: `fehler-${versuch}.json.gz`, wert: {stapel: String(e.stack || e), ausgabe: e.ausgabe || null}});
    }
  }
}
/* Ein Fehler beim Sichern ist kein Fehler der Arbeit: Er lässt sich nicht ins Protokoll schreiben, das Ende des Jobs braucht dann einen Beleg */
async function sichere(f) { try { return await f(); } catch (e) { if (!e.runnerverlust) e.sicherung = true; throw e; } }

module.exports = {arbeite, prozent};
