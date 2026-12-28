// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Messlatte für die Stellungsbewertung (docs/bewertung-messlatte-vorabfestlegung.md): Anfragen an KataGo und Prüfung der Antworten (§5, §7).

   B fragt nach der Zugfolge der Partie plus Kandidat, wie Stufe A. C1 fragt nach der reinen Stellung mit der Seite am Zug, ohne Vorgeschichte und Ko-Verbot.
   Jede Anfrage trägt die Kennung ihrer Stellung im Namen. Der Bericht baut sie aus seiner eigenen Nachrechnung neu und vergleicht sie im Ganzen, ein Urteil
   von einer anderen Stellung fällt deshalb auf. Die Konfiguration nennt Gewinnchancen und Vorsprung aus Sicht von Schwarz (reportAnalysisWinratesAs). */
'use strict';
const {spawnSync} = require('child_process');
const M = require('./material.js');

const BESUCHE = 64, BESUCHE_KONTROLLE = 512, JE_PROZESS = 40, FRIST_MS = 40 * 60000;
const farbe = f => f === 1 ? 'B' : 'W';
const GEMEINSAM = {rules: 'chinese', komi: 7.5, boardXSize: 19, boardYSize: 19};

/* Nach der Zugfolge zuege (Felder, abwechselnd ab Schwarz) */
function frageZuege(zweck, zuege) {
  const moves = zuege.map((z, k) => [farbe(1 + k % 2), M.zuGtp(z)]);
  return {id: `${zweck}#${M.sha256(JSON.stringify(moves)).slice(0, 16)}`, moves, ...GEMEINSAM, analyzeTurns: [moves.length], maxVisits: BESUCHE};
}
/* Reine Stellung mit Seite am Zug */
function frageStellung(zweck, brett, amZug, besuche = BESUCHE) {
  const initialStones = [];
  brett.forEach((c, i) => { if (c) initialStones.push([farbe(c), M.zuGtp(i)]); });
  return {id: `${zweck}#${M.sha256(M.brettText(brett) + amZug).slice(0, 16)}`, initialStones, initialPlayer: farbe(amZug), moves: [], ...GEMEINSAM, analyzeTurns: [0], maxVisits: besuche};
}
const amZugNach = frage => frage.initialPlayer || farbe(1 + frage.moves.length % 2);

/* Eine Zeile von KataGo, geprüft, bevor Felder wegfallen. v1.18.1 (cpp/command/analysis.cpp) schreibt eine Ablehnung als {id, field, error}, nie mit einem Ergebnis.
   Eine Warnung ist eine eigene Zeile {id, field, warning}, und das Ergebnis folgt trotzdem. Sie heißt, dass KataGo ein Feld oder die Regeln der Anfrage nicht übernommen hat:
   Dann ist nicht gerechnet, was gefragt war, und weder die Warnung noch das Ergebnis danach zählt. */
function ausZeile(a) {
  if (a.warning !== undefined) throw new Error(`KataGo warnt bei ${a.id}: ${JSON.stringify(a).slice(0, 300)}`);
  if (a.error !== undefined) {
    const rest = Object.keys(a).filter(k => !['id', 'field', 'error'].includes(k));
    if (typeof a.error !== 'string' || !a.error.trim() || rest.length) throw new Error(`KataGo: widersprüchliche Ablehnung von ${a.id}${rest.length ? `, dazu ${rest.join(', ')}` : ', ohne Grund'}`);
    return {id: a.id, fehler: a.error.trim().slice(0, 200)};
  }
  const w = a.rootInfo || {};
  return {id: a.id, turnNumber: a.turnNumber, currentPlayer: w.currentPlayer, visits: w.visits, scoreLead: w.scoreLead};
}
/* Rechnet alle Fragen in Portionen, je Portion ein Prozess. Rückgabe Map id → {id, turnNumber, currentPlayer, visits, scoreLead} oder {id, fehler}.
   Fehlt eine Antwort oder stürzt KataGo ab, wirft die Funktion; der Job ist dann gescheitert. */
function rechne(fragen, {katago, modell, cfg, fristMs = FRIST_MS, jeProzess = JE_PROZESS}) {
  const aus = new Map(), ids = new Set(fragen.map(f => f.id));
  if (ids.size !== fragen.length) throw new Error('KataGo: doppelte Anfrage');
  for (let ab = 0; ab < fragen.length; ab += jeProzess) {
    const teil = fragen.slice(ab, ab + jeProzess);
    const r = spawnSync(katago, ['analysis', '-config', cfg, '-model', modell], {input: teil.map(f => JSON.stringify(f) + '\n').join(''), encoding: 'utf8', timeout: fristMs, maxBuffer: 512 << 20});
    if (r.error || r.status !== 0) throw new Error(`KataGo ab Anfrage ${ab + 1}: ${r.error ? r.error.message : `Exit ${r.status}`} ${String(r.stderr || '').slice(-600)}`);
    for (const z of r.stdout.split('\n')) {
      if (!z.trim()) continue;
      const a = JSON.parse(z);
      if (a.isDuringSearch === true && a.error === undefined && a.warning === undefined) continue;
      if (!teil.some(f => f.id === a.id) || aus.has(a.id)) throw new Error(`KataGo: unerwartete oder doppelte Antwort ${String(z).slice(0, 200)}`);
      aus.set(a.id, ausZeile(a));
    }
    for (const f of teil) if (!aus.has(f.id)) throw new Error(`KataGo: keine Antwort auf ${f.id}`);
  }
  return aus;
}
/* Prüft ein gespeichertes Paar {frage, antwort} gegen die erwartete Anfrage.
   Rückgabe {vorsprung} (Punkte, > 0 = Schwarz vorn), {fehlt: Grund} (KataGo hat abgelehnt) oder {falsch: Grund} (gehört nicht zusammen). */
function urteil(paar, erwartet) {
  if (!paar || !paar.frage || !paar.antwort) return {falsch: 'Urteil fehlt'};
  if (JSON.stringify(paar.frage) !== JSON.stringify(erwartet)) return {falsch: 'Urteil gehört zu einer anderen Stellung'};
  const a = paar.antwort;
  if (a.id !== erwartet.id) return {falsch: 'Antwort gehört zu einer anderen Anfrage'};
  /* ausZeile() schreibt entweder eine Ablehnung oder ein Ergebnis. Steht beides da, ist die Antwort verändert und zählt weder als das eine noch als das andere. */
  if (a.fehler !== undefined) {
    const rest = Object.keys(a).filter(k => k !== 'id' && k !== 'fehler');
    if (typeof a.fehler !== 'string' || !a.fehler.trim()) return {falsch: 'Ablehnung ohne Grund'};
    return rest.length ? {falsch: `Ablehnung nennt auch ${rest.join(', ')}`} : {fehlt: `KataGo: ${a.fehler}`};
  }
  if (a.turnNumber !== erwartet.analyzeTurns[0] || a.currentPlayer !== amZugNach(erwartet)) return {falsch: 'Halbzug oder Seite am Zug der Antwort weicht ab'};
  if (!Number.isInteger(a.visits)) return {falsch: 'Zahl der Besuche ist keine ganze Zahl'};
  if (!(a.visits >= erwartet.maxVisits)) return {falsch: `${a.visits} Besuche statt ${erwartet.maxVisits}`};
  if (!Number.isFinite(a.scoreLead)) return {falsch: 'Vorsprung nicht endlich'};
  return {vorsprung: a.scoreLead};
}

module.exports = {BESUCHE, BESUCHE_KONTROLLE, JE_PROZESS, frageZuege, frageStellung, rechne, urteil};
