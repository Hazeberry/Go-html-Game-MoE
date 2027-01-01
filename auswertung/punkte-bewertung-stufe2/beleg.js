// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, Beleg eines Infrastrukturfehlers (docs/punkte-bewertung-stufe2-vorabfestlegung.md §6 Nr. 2): allein aus dem, was Actions zu einem Job meldet.
   Drei Lagen:
     belegt          Actions nennt einen Infrastrukturfehler von der Liste. Wiederanlauf nach den Regeln.
     ungeklärt       weder belegt noch ausgeschlossen. Der Job hält an, ein Beleg von Hand ist möglich.
     ausgeschlossen  Zeitüberschreitung oder Abbruch. §2 und §6 erlauben danach keinen Wiederanlauf begonnener Arbeit, auch nicht mit einem Beleg von Hand. */
'use strict';

const INFRA = [/lost communication with the server/i, /was not acquired by runner/i, /hosted runner encountered an error/i, /runner has received a shutdown signal/i, /internal (server )?error (occurred|was encountered|has occurred)|encountered an internal error/i, /job was not started because .*(no runner|capacity)/i];
/* Keine Infrastruktur, auch wenn zusätzlich ein Text von oben dabeisteht */
const KEINE = [/exceeded the maximum execution time/i, /run was canceled by/i, /higher priority waiting request/i];
/* Schritte vor dem ersten eigenen Programm. Scheitert einer davon, hat noch nichts begonnen: Das zählt nur als Fehlstart. */
const EINRICHTUNG = ['Set up job', 'Checkout', 'Node', 'GNU Go installieren'];

/* job: Antwort der Jobs-API. meldungen: Texte seiner Anmerkungen. fehlstart: Für diesen Start gibt es keine Registrierung.
   Rückgabe {lage, grund, quelle, zeit, abschluss}. Der Abschluss von Actions zählt neben den Texten: timed_out schließt immer aus, cancelled ebenso.
   Meldet Actions zu cancelled zugleich einen Infrastrukturfehler, widersprechen sich die Angaben, das bleibt ungeklärt. */
function pruefe(job, meldungen, fehlstart) {
  const keine = meldungen.find(t => KEINE.some(r => r.test(t))), treffer = meldungen.find(t => INFRA.some(r => r.test(t))), kopf = {quelle: job.html_url || null, zeit: job.completed_at || null, abschluss: job.conclusion || null};
  if (keine) return {lage: 'ausgeschlossen', grund: keine.slice(0, 300), ...kopf};
  if (job.conclusion === 'timed_out') return {lage: 'ausgeschlossen', grund: 'Abschluss timed_out, Zeitüberschreitung', ...kopf};
  if (job.conclusion === 'cancelled') return treffer ? {lage: 'ungeklärt', grund: `Abschluss cancelled, zugleich gemeldet: ${treffer.slice(0, 250)}`, ...kopf} : {lage: 'ausgeschlossen', grund: 'Abschluss cancelled ohne gemeldeten Infrastrukturfehler', ...kopf};
  if (treffer) return {lage: 'belegt', grund: treffer.slice(0, 300), ...kopf};
  const schritt = (job.steps || []).find(s => s.conclusion === 'failure');
  if (fehlstart && schritt && EINRICHTUNG.includes(schritt.name)) return {lage: 'belegt', grund: `Schritt „${schritt.name}“ gescheitert, vor jeder Registrierung`, ...kopf};
  return {lage: 'ungeklärt', grund: schritt ? `Schritt „${schritt.name}“ gescheitert` : `Abschluss ${job.conclusion}, kein Infrastrukturfehler gemeldet`, ...kopf};
}

/* ── Actions-API ────────────────────────────────────────────────────────── */
class Actions {
  constructor({repo = process.env.GITHUB_REPOSITORY, lauf = process.env.GITHUB_RUN_ID, token = process.env.GITHUB_TOKEN, basis = process.env.GITHUB_API_URL || 'https://api.github.com', hole = globalThis.fetch, pausen = [1000, 3000, 10000, 30000]} = {}) { Object.assign(this, {repo, lauf, token, basis, hole, pausen}); }
  async api(pfad) {
    for (let i = 0; ; i++) {
      try { const r = await this.hole(`${this.basis}/repos/${this.repo}/${pfad}`, {headers: {Accept: 'application/vnd.github+json', Authorization: `Bearer ${this.token}`, 'X-GitHub-Api-Version': '2022-11-28'}}); if (!r.ok) throw new Error(`${pfad}: HTTP ${r.status}`); return await r.json(); }
      catch (e) { if (i >= this.pausen.length) throw e; await new Promise(ok => setTimeout(ok, this.pausen[i])); }
    }
  }
  async jobs(versuch) { const aus = []; for (let s = 1; ; s++) { const r = await this.api(`actions/runs/${this.lauf}/attempts/${versuch}/jobs?per_page=100&page=${s}`); aus.push(...r.jobs); if (r.jobs.length < 100) return aus; } }
  async meldungen(job) { return (await this.api(`check-runs/${job.id}/annotations?per_page=100`)).map(a => `${a.title ? `${a.title}: ` : ''}${a.message}`); }
  /* Die Starts eines Jobs in den Versuchen 1 bis bis, ohne die aus einem früheren Versuch nur übernommenen Einträge und ohne übersprungene Jobs, die nie gestartet sind */
  async starts(name, bis) {
    const aus = [], gesehen = new Set();
    for (let v = 1; v <= bis; v++) {
      const j = (this.zwischen = this.zwischen || new Map()).get(v) || await this.jobs(v); this.zwischen.set(v, j);
      for (const x of j.filter(x => x.name === name)) { const k = `${x.started_at}|${x.completed_at}`; if (x.status === 'completed' && x.conclusion !== 'skipped' && !gesehen.has(k)) { gesehen.add(k); aus.push({versuch: v, job: x}); } }
    }
    return aus;
  }
  /* Dauer aller beendeten Jobs bis zu diesem Versuch in Stunden, übernommene Einträge nur einmal */
  async stunden(bis) { const da = new Map(); for (let v = 1; v <= bis; v++) for (const j of await this.jobs(v)) if (j.status === 'completed' && j.runner_name) da.set(`${j.name}|${j.started_at}|${j.completed_at}`, (Date.parse(j.completed_at) - Date.parse(j.started_at)) / 3600000); return [...da.values()].reduce((s, x) => s + x, 0); }
  /* Der laufende Job selbst, für die Registrierung */
  async eigener(name, versuch) { return (await this.jobs(versuch)).find(x => x.name === name && x.status !== 'completed') || null; }
}

module.exports = {INFRA, KEINE, EINRICHTUNG, pruefe, Actions};
