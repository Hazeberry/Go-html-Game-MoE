// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, Zählweise der Kalibrierungen, Paarversuche, Abbrüche und Fehlstarts (docs/punkte-bewertung-stufe2-vorabfestlegung.md §2 und §6). Reine Rechnung.

   spieleNach liest das Protokoll eines Teils und prüft dabei jede Regel, naechstes nennt daraus den nächsten Schritt. Der laufende Job und der Bericht benutzen
   dieselbe Rechnung: Was ein Job nicht hätte tun dürfen, fällt im Bericht als Verstoß auf.

   Ereignisse: fehlstart, start-abgebrochen, ausgeschlossen, freigabe, angehalten, beleg, zaehlung-registriert, zaehlung-gesichert, kal-registriert, kal-gesichert, paar-registriert, paar-gesichert, paar-gezaehlt, vergleich-registriert,
   vergleich-gesichert, abbruch, technisch. versuch ist der Versuch des Workflow-Laufs (run_attempt): Jeder Neustart eines Jobs hat einen neuen. */
'use strict';
const P = require('./plan.js'), K = require('./kalibrierung.js');

const belegt = b => !!b && b.lage === 'belegt' && typeof b.grund === 'string' && !!b.grund && !!b.zeit;
const ausgeschlossen = b => !!b && b.lage === 'ausgeschlossen' && typeof b.grund === 'string' && !!b.grund && !!b.zeit;
/* Der Job ist angehalten: drei Fehlstarts in Folge oder ein Start, der vor jeder Registrierung abgebrochen wurde. Weiter nur mit Freigabe. */
const gehalten = z => z.fehlstarts >= z.k.fehlstarts || z.startAbgebrochen > 0;
/* plan: die Paare des Teils in fester Reihenfolge; null in der Vorprüfung. job: Nummer des Vorprüfungsjobs oder 'zaehlung' für die Messung der Zählfunktion. */
function neu(plan, k, job) {
  return {plan, k, job, verstoesse: [], fehlstarts: 0, fehlstartsGesamt: 0, fehlstartsImHalt: 0, startAbgebrochen: 0, startAbgebrochenGesamt: 0, nummer: 1, abbrueche: {}, abbruecheGesamt: 0, kalibrierungen: [], kal: null, offen: null, paare: new Map((plan || []).map(p => [p.id, {plan: p, versuche: [], fertig: null, gezaehlt: null}])),
    vergleich: null, zaehlung: null, belege: new Map(), erledigt: new Set(), arbeit: new Map(), letzte: new Map()};
}
function spieleNach(ereignisse, {plan = null, k = P.KONFIG, job = null, planSumme = null} = {}) {
  const z = neu(plan, k, job), g = (x, t) => z.verstoesse.push(`Ereignis ${x.nr} (${x.art}): ${t}`);
  for (const x of ereignisse) {
    const vonHand = !!x.person;   /* schreibt der Technik-Workflow im Namen einer Person, nicht der Job */
    if (!vonHand && (!Number.isInteger(x.versuch) || x.versuch < 1)) { g(x, 'Versuch des Laufs fehlt'); continue; }
    (REGELN[x.art] || ((z, x, g) => g('unbekannte Art')))(z, x, t => g(x, t), planSumme);
    if (vonHand) continue;
    z.letzte.set(x.versuch, x);
    if (/registriert|gesichert|gezaehlt|technisch/.test(x.art)) z.arbeit.set(x.versuch, true);
  }
  return z;
}
/* Jede Arbeit braucht einen freien Job: kein offener Vorgang und kein stiller Wechsel des Jobs */
function beginne(z, x, g, planSumme) {
  if (z.offen) g(`beginnt, obwohl ${z.offen.id} noch offen ist`);
  if (gehalten(z)) g(z.startAbgebrochen ? 'Arbeit nach einem abgebrochenen Start ohne Freigabe' : `Arbeit nach ${z.fehlstarts} Fehlstarts in Folge ohne Freigabe`);
  for (const f of ['jobId', 'runner', 'cpu', 'node']) if (!x[f]) g(`${f} fehlt`);
  if (planSumme && x.plan !== planSumme) g('andere Planprüfsumme');
  z.fehlstarts = z.startAbgebrochen = 0;
}
const REGELN = {
  beleg: (z, x, g) => { if (!belegt(x.beleg) || !x.person) g('Beleg von Hand unvollständig'); z.belege.set(x.fuer, x.beleg); },
  angehalten: () => {},
  technisch: (z, x, g) => { g(`technischer Fehler: ${x.grund}`); z.offen = null; z.kal = null; },
  freigabe: (z, x, g) => { if (!x.person) g('Freigabe ohne Namen'); if (!gehalten(z)) g('Freigabe ohne Anlass'); z.fehlstarts = z.startAbgebrochen = 0; },
  fehlstart: (z, x, g) => {
    if (!belegt(x.beleg)) g('Fehlstart ohne Beleg');
    if (z.erledigt.has(x.fuer) || z.arbeit.has(x.fuer)) g(`Versuch ${x.fuer} ist kein Fehlstart`);
    /* Ist der Job schon angehalten, bleibt er es. Ein weiterer Fehlstart hat nichts gemessen und ist kein Verstoß, er wird getrennt gezählt. */
    z.erledigt.add(x.fuer); z.fehlstartsGesamt++; if (gehalten(z)) z.fehlstartsImHalt++; else z.fehlstarts++;
  },
  /* Zeitüberschreitung oder Abbruch, bevor etwas registriert war: Es gibt keinen Versuch, der ungültig werden könnte. Der Job hält an. */
  'start-abgebrochen': (z, x, g) => {
    if (!ausgeschlossen(x.beleg)) g('abgebrochener Start ohne Nachweis');
    if (z.erledigt.has(x.fuer) || z.arbeit.has(x.fuer)) g(`Versuch ${x.fuer} hatte schon begonnen`);
    z.erledigt.add(x.fuer); z.startAbgebrochen++; z.startAbgebrochenGesamt++;
  },
  /* Dasselbe nach der Registrierung: endgültig KEIN URTEIL */
  ausgeschlossen: (z, x, g) => { g(`Versuch ${x.fuer}: kein Wiederanlauf erlaubt (${(x.beleg || {}).grund})`); z.erledigt.add(x.fuer); },
  'zaehlung-registriert': (z, x, g, planSumme) => {
    beginne(z, x, g, planSumme);
    if (z.job !== 'zaehlung') g('Zählfunktion nur im eigenen Job');
    if (z.zaehlung) g('Zählfunktion ist schon gemessen');
    z.offen = {art: 'zaehlung', id: 'die Messung der Zählfunktion', versuch: x.versuch};
  },
  'zaehlung-gesichert': (z, x, g) => {
    if (!z.offen || z.offen.art !== 'zaehlung' || z.offen.versuch !== x.versuch) return g('Messung der Zählfunktion war nicht offen');
    if (!x.daten) g('Messungen fehlen');
    z.offen = null; z.zaehlung = {daten: x.daten};
  },
  'kal-registriert': (z, x, g, planSumme) => {
    beginne(z, x, g, planSumme);
    if (z.job === 'zaehlung') g('Kalibrierung im Job der Zählfunktion');
    if (z.kal) g(`neue Kalibrierung, obwohl ${z.kal.id} freigegeben ist`);
    if (z.plan && !hauptOffen(z)) g('Kalibrierung ohne offenes Hauptpaar');
    if (x.nummer !== z.nummer) g(`Nummer ${x.nummer} statt ${z.nummer}`);
    if (x.nummer > z.k.versuche) g(`Versuch ${x.nummer}, erlaubt sind ${z.k.versuche}`);
    if (z.kalibrierungen.some(y => y.id === x.kalId)) g(`${x.kalId} gibt es schon`);
    const y = {id: x.kalId, nummer: x.nummer, versuch: x.versuch, status: 'offen', beginn: x.zeit, cpu: x.cpu, node: x.node, runner: x.runner, paare: 0};
    z.kalibrierungen.push(y); z.offen = {art: 'kal', id: x.kalId, versuch: x.versuch, kal: y};
  },
  'kal-gesichert': (z, x, g) => {
    if (!z.offen || z.offen.art !== 'kal' || z.offen.id !== x.kalId || z.offen.versuch !== x.versuch) return g(`${x.kalId} war nicht offen`);
    const y = z.offen.kal; z.offen = null;
    Object.assign(y, {M: x.M, T: x.T, M2: x.M2, abweichung: K.abweichung(x.M2, z.k), stufe: K.stufe(x.M2, z.k), daten: x.daten, ende: x.zeit});
    if (x.T !== K.budget(x.M, z.k)) g(`T ${x.T} folgt nicht aus M ${x.M}`);
    if (!x.daten) g('Einzelmessungen fehlen');
    if (!z.plan) { y.status = y.stufe === 'ziel' ? 'bestätigt' : 'verfehlt'; z.kal = y; return; }   /* Vorprüfung: keine Freigabe, keine zweite Nummer */
    const soll = y.nummer >= 1 && y.nummer <= z.k.versuche ? K.entscheide(y.nummer, y.stufe, z.k) : 'kein-urteil';
    if (x.entscheidung !== soll) g(`Entscheidung ${x.entscheidung} statt ${soll}`);
    y.status = soll === 'kein-urteil' ? 'abgelehnt' : soll;
    if (soll === 'freigegeben') z.kal = y; else if (soll === 'abgelehnt') z.nummer++; else g(`Versuch ${y.nummer} über der Obergrenze`);
  },
  'paar-registriert': (z, x, g, planSumme) => {
    beginne(z, x, g, planSumme);
    const p = z.paare.get(x.paarId), dran = naechstesPaar(z);
    if (!p) return g(`${x.paarId} gehört nicht zu diesem Teil`);
    if (p.fertig) g(`${x.paarId} ist schon vollständig`);
    if (!dran || dran.plan.id !== x.paarId) g(`${x.paarId} ist nicht an der Reihe`);
    const vorher = p.versuche.at(-1), nr = p.versuche.length + 1;
    if (x.paarversuch !== nr || nr > z.k.paarversuche) g(`Paarversuch ${x.paarversuch}, erwartet ${nr} von höchstens ${z.k.paarversuche}`);
    if ((x.vorgaenger || null) !== (vorher ? vorher.id : null)) g('Verweis auf den verworfenen Vorgänger stimmt nicht');
    if (x.id !== `${x.paarId}-${nr}`) g(`Kennung ${x.id}`);
    if (p.plan.art === 'haupt') {
      if (!z.kal || z.kal.versuch !== x.versuch || x.kalId !== z.kal.id || x.T !== z.kal.T) g(`${x.paarId} ohne freigegebene Kalibrierung dieses Jobs`);
      if (z.kal) z.kal.paare++;
    } else if (x.kalId || x.T) g('Kontrollpaar mit Budget');
    p.versuche.push({id: x.id, versuch: x.versuch, status: 'offen', kalId: x.kalId || null, T: x.T || null, beginn: x.zeit});
    z.offen = {art: 'paar', id: x.id, paarId: x.paarId, versuch: x.versuch};
  },
  'paar-gesichert': (z, x, g) => {
    const p = z.paare.get(x.paarId);
    if (!p) return g(`${x.paarId} gehört nicht zu diesem Teil`);
    if (p.fertig) return g(`${x.paarId} ist zweimal abgeschlossen`);
    if (!z.offen || z.offen.id !== x.id || z.offen.versuch !== x.versuch) return g(`${x.id} war nicht offen`);
    if (!x.daten) g('Partien fehlen');
    Object.assign(p.versuche.at(-1), {status: 'vollständig', ende: x.zeit}); p.fertig = {...p.versuche.at(-1), daten: x.daten}; z.offen = null;
  },
  'paar-gezaehlt': (z, x, g) => {
    const p = z.paare.get(x.paarId);
    if (!p || !p.fertig || p.plan.art !== 'haupt') return g(`${x.paarId}: nichts zu zählen`);
    if (p.gezaehlt) return g(`${x.paarId} ist schon gezählt`);
    if (!x.daten) g('Urteil fehlt');
    p.gezaehlt = {daten: x.daten};
  },
  'vergleich-registriert': (z, x, g, planSumme) => {
    beginne(z, x, g, planSumme);
    if (z.plan || !(z.job <= P.VOR.vergleich)) g('Vergleich nur in den ersten Jobs der Vorprüfung');
    if (!z.kal || z.kal.versuch !== x.versuch || z.kal.stufe === 'ueber' || x.T !== z.kal.T) g('Vergleich ohne brauchbare Kalibrierung dieses Jobs');
    if (z.vergleich) g('Vergleich ist schon vollständig');
    z.offen = {art: 'vergleich', id: 'der Vergleich', versuch: x.versuch};
  },
  'vergleich-gesichert': (z, x, g) => {
    if (!z.offen || z.offen.art !== 'vergleich' || z.offen.versuch !== x.versuch) return g('Vergleich war nicht offen');
    if (!x.daten) g('Messungen fehlen');
    z.offen = null; z.vergleich = {daten: x.daten, T: z.kal.T, kalId: z.kal.id};
  },
  abbruch: (z, x, g) => {
    if (!belegt(x.beleg)) g('Abbruch ohne Beleg');
    const o = z.offen && z.offen.versuch === x.fuer ? z.offen : null, kal = z.kal && z.kal.versuch === x.fuer ? z.kal : null;
    if (z.erledigt.has(x.fuer) || !z.arbeit.has(x.fuer)) g(`Versuch ${x.fuer} ist kein Abbruch nach der Registrierung`);
    z.erledigt.add(x.fuer); z.abbruecheGesamt++;
    if (!z.plan) { if (z.abbruecheGesamt > P.VOR.neustarts) g(`${z.abbruecheGesamt}. Infrastrukturabbruch dieses Jobs`); }
    else if (o && o.art === 'paar') { z.paare.get(o.paarId).versuche.at(-1).status = 'verworfen'; if (z.paare.get(o.paarId).versuche.length >= z.k.paarversuche) g(`${o.id}: dritter Paarversuch unterbrochen`); }
    else if ((o && o.art === 'kal') || (kal && !kal.paare)) {   /* zwischen Registrierung und erstem Zug */
      const n = (o ? o.kal : kal).nummer; z.abbrueche[n] = (z.abbrueche[n] || 0) + 1;
      if (z.abbrueche[n] > z.k.abbrueche) g(`${z.abbrueche[n]}. Abbruch unter Nummer ${n} vor dem ersten Zug`);
    }
    if (o && o.art === 'kal') o.kal.status = 'abgebrochen';
    if (o) z.offen = null;
    if (kal) z.kal = null;
  }
};
const hauptOffen = z => [...z.paare.values()].some(p => p.plan.art === 'haupt' && !p.fertig);
const naechstesPaar = z => [...z.paare.values()].find(p => !p.fertig) || null;

/* Was der Job mit diesem versuch als Nächstes tut: {tun: kein-urteil | angehalten | zaehlfunktion | zaehlen | kalibrieren | paar | vergleich | abgelehnt | fertig, …} */
function naechstes(z, versuch) {
  if (z.verstoesse.length) return {tun: 'kein-urteil'};
  const meine = z.kal && z.kal.versuch === versuch ? z.kal : null;
  if (z.job === 'zaehlung') return {tun: z.zaehlung ? 'fertig' : gehalten(z) ? 'angehalten' : 'zaehlfunktion'};
  if (!z.plan) {
    const da = z.kalibrierungen.filter(y => y.status === 'bestätigt' || y.status === 'verfehlt');
    const genug = da.length && (z.job > P.VOR.vergleich || z.vergleich || da.some(y => y.stufe === 'ueber'));
    if (genug && !z.offen) return {tun: 'fertig'};
    if (gehalten(z)) return {tun: 'angehalten'};
    return meine ? {tun: 'vergleich', T: meine.T} : {tun: 'kalibrieren', nummer: 1};
  }
  const zaehlen = [...z.paare.values()].find(p => p.plan.art === 'haupt' && p.fertig && !p.gezaehlt), paar = naechstesPaar(z);
  if (!zaehlen && !paar) return {tun: 'fertig'};
  if (gehalten(z)) return {tun: 'angehalten'};
  if (zaehlen) return {tun: 'zaehlen', paarId: zaehlen.plan.id};
  if (hauptOffen(z) && !meine) return z.letzte.get(versuch) && z.letzte.get(versuch).art === 'kal-gesichert' ? {tun: 'abgelehnt'} : {tun: 'kalibrieren', nummer: z.nummer};
  const vorher = paar.versuche.at(-1);
  return {tun: 'paar', paar: paar.plan, paarversuch: paar.versuche.length + 1, vorgaenger: vorher ? vorher.id : null, ...(paar.plan.art === 'haupt' ? {kalId: meine.id, T: meine.T} : {})};
}

/* Vor jeder Arbeit: Was ist mit den früheren Starts dieses Jobs? starts: [{versuch, job}] aus der Actions-API, pruefe(job, fehlstart) liefert den Beleg.
   Rückgabe {nachtragen: [Ereignis], unklar: [{versuch, grund}], aus: [Ereignis]}. aus: begonnene Arbeit, deren Ende einen Wiederanlauf ausschließt. Was Actions
   ausschließt, hebt kein Beleg von Hand auf, auch kein schon eingetragener. Ein sauber beendeter Start (Ablehnung, angehalten) braucht keinen Beleg. */
async function gleicheAb(z, starts, pruefe) {
  const nachtragen = [], unklar = [], aus = [];
  for (const {versuch, job} of starts) {
    const l = z.letzte.get(versuch);
    if (z.erledigt.has(versuch)) continue;
    if (l && (l.art === 'angehalten' || l.art === 'technisch' || (l.art === 'kal-gesichert' && z.kalibrierungen.some(y => y.versuch === versuch && y.status === 'abgelehnt')))) continue;
    const fehlstart = !z.arbeit.has(versuch), actions = await pruefe(job, fehlstart), beleg = actions.lage === 'ungeklärt' ? z.belege.get(versuch) || actions : actions;
    if (ausgeschlossen(beleg)) (fehlstart ? nachtragen : aus).push({art: fehlstart ? 'start-abgebrochen' : 'ausgeschlossen', fuer: versuch, beleg});
    else if (belegt(beleg)) nachtragen.push({art: fehlstart ? 'fehlstart' : 'abbruch', fuer: versuch, beleg}); else unklar.push({versuch, grund: beleg.grund});
  }
  return {nachtragen, unklar, aus};
}

module.exports = {belegt, gehalten, spieleNach, naechstes, gleicheAb, hauptOffen};
