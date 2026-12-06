// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* K3-Wurzeldiagnose (docs/k3-wurzeldiagnose-vorabfestlegung.md §3, §7): Sichern und Wiederherstellen des vollständigen
   veränderlichen Engine-Zustands, damit eine Sonde mit anderem Budget aus identischem Such- und Zufallszustand sucht.

   Die Engine wird nicht geändert. Der Harness hängt den Code aus sondeQuelle() hinter die Engine-Skripte in dasselbe
   eval; dort sieht er alle Top-Level-Bindungen. Welche das sind, steht unten fest für die Engine von 98aa1ad (über
   ihren SHA-256 gebunden); tests/k3-wurzeldiagnose.js leitet die Liste mit topLevelNamen() aus dem Quelltext neu ab
   und verlangt Gleichheit. Ob nichts fehlt, prüft am Ende die Pflichtprobe (§3): Die nachgespielte Partie muss Zug für
   Zug dieselbe bleiben, und an jedem Fall muss eine Kontrollsuche mit 5200 aus dem gesicherten Zustand genau die
   Wurzel der echten Suche ergeben. */

const ENGINE_SHA = '573c38831f42c3212dc094cbaaa180e9cb3de8e13787f451db5d0bfa4671c4e0';

/* Top-Level-Bindungen der drei Engine-Skripte (shared-go-logic, worker-ai, policy-net) von 98aa1ad. */
const ZUSTAND = {
  let: [
    '_ffEpoch', '_bnEpoch', '_lastMsPerSim', '_lastMoveIdx', '_hopelessStreak', '_allDeadStreak',
    '_bodenGriff', '_letzterFaktor', '_letztesArgument', '_atariRufe', '_atariGross', '_atariMaxGroesse',
    '_druckRufe', '_druckGross', '_druckMaxGroesse', '_areaEpoch', '_areaCacheValid', '_areaCacheOwn',
    '_areaCacheOpp', '_areaCacheColor', '_infMap', '_infValid', '_tbBilanz', '_tbValid', '_tbStempel',
    '_lebensUrteil', '_raumValid', '_raumKetten', '_augenRufe', '_augenOffen', '_sunkRufe', '_sunkGriff',
    '_sunkMaxDauer', '_deckelRufe', '_deckelGriff', '_evalSeenEpoch', '_trRufe', '_trGruppen',
    '_trSumme', '_trMax', '_trUeber', '_trEigen', '_trFremd', '_trCapAbs', '_trGesamtAbs', '_raumGriff',
    '_mctsNonFinite', '_kandOrakel', '_kandProt', '_mctsSavedRoot', '_wurzelSuchen', '_wurzelWieder',
    '_wurzelUebernommen', '_wurzelVerworfen', '_aufgabeQRufe', '_aufgabeGebietBlock',
    '_aufgabeMaxLuecke', '_enNetz'
  ],
  const: [
    'SIZE', 'BOARD_SIZE', 'COL_LETTERS', 'HOSHI_XY', 'HOSHI_IDX', 'NEIGHBORS', 'ZOBRIST_LO',
    'ZOBRIST_HI', '_ffVisited', '_groupQueue', '_rdgChecked', '_bnChainId', '_bnRegionId',
    '_bnChainMark', '_bnAlive', '_bnDead', '_bnBornDead', '_bnAdjTmp', 'AUGE_GROSS', 'OFFEN_GROSS',
    '_legalScratch', '_evalScratch', '_quickScratch', '_rolloutScratch', '_simScratch',
    '_tsumegoScratch', 'OPEN_LINIE', 'MID_LINIE', '_areaVisited', 'INFLUENCE_DILATE', 'INFLUENCE_ERODE',
    '_infA', '_infB', '_tbA', '_tbB', 'BOUZY_EBENEN', '_tbEbenen', '_tbBrett', '_tbAkt', '_tbListe',
    '_tbWert', '_tbBesucht', '_lsWurzel', '_lsNb', '_lsBasis', '_lsBasisOk', '_geA', '_geB',
    '_gzScratch', 'RAUM_RISIKO', '_raumK3', '_raumBrett', '_raA', '_raB', '_raInKette', '_raGesehen',
    '_raScratch', '_crisisOwn', '_crisisOpp', '_krisenDauer', '_krisenFlag', '_krisenGesehen',
    'PHASE_SPAN', 'GEBIET_FREIHEIT', 'MUSTER_TABELLE', '_MU_ZELLEN', '_MU_SYM', 'STERBE_RAMPE',
    '_evalBoardSeen', '_emptyHashes', '_mctsScratch', 'LESE_TIEFE', 'LESE_BUDGET', '_vzScratch',
    'PASS_UNABWENDBAR_K', '_puBrett', '_puProbe', '_ggScratch', 'ENDSPIEL_NETZ', '_enEigen', '_enPuffer',
    '_zeit'
  ]
};

/* Top-Level-Deklarationen (let/var/const) eines Skripts mit ihrer Art. Ein kleiner Lexer: Strings, Template-Literale,
   Kommentare und reguläre Ausdrücke werden übersprungen, Kommas zählen nur auf Klammertiefe 0. Nur für den Test der
   festen Liste oben gedacht, kein allgemeiner JS-Parser. */
function topLevelNamen(src) {
  const out = [];
  let i = 0, tiefe = 0, zeilenStart = true;
  const n = src.length;
  const ident = /[A-Za-z_$][\w$]*/y;
  function ueberspringeString(q) { i++; while (i < n && src[i] !== q) { if (src[i] === '\\') i++; i++; } i++; }
  function ueberspringeTemplate() { i++; let t = 0; while (i < n) { const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`' && t === 0) { i++; return; }
      if (c === '$' && src[i+1] === '{') { t++; i += 2; continue; }
      if (c === '}' && t > 0) { t--; i++; continue; }
      i++; } }
  function regexMoeglich() { let j = i - 1; while (j >= 0 && /\s/.test(src[j])) j--; return j < 0 || /[(,=:[!&|?{};+\-*%<>~^]/.test(src[j]) || /\b(return|typeof|case|in|of)$/.test(src.slice(Math.max(0,j-6), j+1)); }
  function ueberspringeRegex() { i++; let klasse = false; while (i < n) { const c = src[i];
      if (c === '\\') { i += 2; continue; } if (c === '[') klasse = true; else if (c === ']') klasse = false;
      else if (c === '/' && !klasse) { i++; while (/[a-z]/.test(src[i])) i++; return; } else if (c === '\n') return; i++; } }
  function deklaration(art) {
    // i steht hinter dem Schlüsselwort; Deklaratoren bis ';' auf Tiefe 0 (oder Zeilenende ohne offene Klammer)
    let erwarteName = true, d = 0;
    while (i < n) {
      const c = src[i];
      if (erwarteName && d === 0) {
        if (/\s/.test(c)) { i++; continue; }
        ident.lastIndex = i; const m = ident.exec(src);
        if (m) { out.push({name: m[0], art});  i += m[0].length; erwarteName = false; continue; }
      }
      if (c === '"' || c === "'") { ueberspringeString(c); continue; }
      if (c === '`') { ueberspringeTemplate(); continue; }
      if (c === '/' && src[i+1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i+1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '/' && regexMoeglich()) { ueberspringeRegex(); continue; }
      if ('([{'.includes(c)) d++;
      else if (')]}'.includes(c)) d--;
      else if (c === ',' && d === 0) erwarteName = true;
      else if (c === ';' && d === 0) { i++; return; }
      else if (c === '\n' && d === 0) { let j = i + 1; while (j < n && /[ \t]/.test(src[j])) j++; if (src[j] !== ',' && !/[=+\-*/?:.&|]/.test(src[j] || '')) { return; } }
      i++;
    }
  }
  while (i < n) {
    const c = src[i];
    if (zeilenStart && tiefe === 0) {
      const m = /^(let|var|const)\s/.exec(src.slice(i, i + 6));
      if (m) { i += m[1].length; deklaration(m[1] === "const" ? "const" : "let"); zeilenStart = false; continue; }
    }
    if (c === '\n') { zeilenStart = true; i++; continue; }
    if (!/\s/.test(c)) zeilenStart = false;
    if (c === '"' || c === "'") { ueberspringeString(c); continue; }
    if (c === '`') { ueberspringeTemplate(); continue; }
    if (c === '/' && src[i+1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i+1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
    if (c === '/' && regexMoeglich()) { ueberspringeRegex(); continue; }
    if ('([{'.includes(c)) tiefe++; else if (')]}'.includes(c)) tiefe--;
    i++;
  }
  return out;
}

/* Quelltext, der hinter die Engine-Skripte ins selbe eval kommt. Er definiert globalThis.__k3Sonde:
     sichern()            → Schnappschuss (let-Werte tief kopiert, const-Objekte inhaltlich, PARAMS, policyNet-Felder)
     zurueck(s)           → Zustand aus dem Schnappschuss herstellen (mehrfach verwendbar)
     vorSuche() / nachSuche(res) → Wurzel und Suchzug der letzten Suche erfassen (über Hüllen um _mctsWurzelKinder
                                    und mctsPUCT; die Hüllen rufen das Original und geben dessen Wert unverändert zurück)
   Der Zufallsstrom liegt im Harness und wird dort gesichert. */
function sondeQuelle() {
  const lets = ZUSTAND.let, consts = ZUSTAND.const;
  return `
;(function __k3SondeAufbau() {
  function kl(v) {
    if (v === null || typeof v !== 'object') return v;
    if (ArrayBuffer.isView(v)) return v.slice();
    if (Array.isArray(v)) return v.map(kl);
    if (v instanceof Set) return new Set(Array.from(v, kl));
    if (v instanceof Map) return new Map(Array.from(v, ([k, x]) => [k, kl(x)]));
    const p = Object.getPrototypeOf(v);
    if (p !== Object.prototype && p !== null) throw new Error('K3-Sonde: nicht kopierbares Objekt');
    const o = {};
    for (const k of Object.keys(v)) o[k] = kl(v[k]);
    return o;
  }
  function hinein(t, s) {
    if (ArrayBuffer.isView(t)) { t.set(s); return; }
    if (t instanceof Set) { t.clear(); for (const x of s) t.add(kl(x)); return; }
    if (t instanceof Map) { t.clear(); for (const [k, x] of s) t.set(k, kl(x)); return; }
    if (Object.isFrozen(t)) return;
    if (Array.isArray(t)) t.length = s.length;
    else for (const k of Object.keys(t)) if (!(k in s)) delete t[k];
    for (const k of Object.keys(s)) {
      const a = t[k], b = s[k];
      if (a && b && typeof a === 'object' && typeof b === 'object' && !Object.isFrozen(a)
          && Object.getPrototypeOf(a) === Object.getPrototypeOf(b)
          && (!ArrayBuffer.isView(a) || a.length === b.length)) hinein(a, b);
      else t[k] = kl(b);
    }
  }
  const CONST = {${consts.map(n => `${n}: () => ${n}`).join(', ')}};
  const VERWEIS = new Map();
  for (const n of Object.keys(CONST)) { const v = CONST[n](); if (v && typeof v === 'object') VERWEIS.set(v, n); }
  const LIES = {${lets.map(n => `${n}: () => ${n}`).join(', ')}};
  const SETZE = {${lets.map(n => `${n}: v => { ${n} = v; }`).join(', ')}};
  /* Ein let, das auf ein const-Objekt zeigt (z. B. _infMap auf _infA oder _infB), bleibt ein Verweis: die Engine
     vergleicht solche Puffer über ihre Identität. */
  function sichern() {
    const l = {}, c = {};
    for (const n of Object.keys(LIES)) {
      const v = LIES[n]();
      l[n] = (v && typeof v === 'object' && VERWEIS.has(v)) ? {verweis: VERWEIS.get(v)} : {wert: kl(v)};
    }
    for (const n of Object.keys(CONST)) {
      const v = CONST[n]();
      if (v && typeof v === 'object' && !Object.isFrozen(v)) c[n] = kl(v);
    }
    const pn = {};
    if (globalThis.policyNet) for (const k of Object.keys(policyNet)) pn[k] = policyNet[k];
    return {l, c, params: {...PARAMS}, pn};
  }
  function zurueck(s) {
    for (const n of Object.keys(s.c)) hinein(CONST[n](), s.c[n]);
    for (const n of Object.keys(s.l)) {
      const e = s.l[n];
      SETZE[n]('verweis' in e ? CONST[e.verweis]() : kl(e.wert));
    }
    for (const k of Object.keys(PARAMS)) if (!(k in s.params)) delete PARAMS[k];
    Object.assign(PARAMS, s.params);
    if (globalThis.policyNet) {
      for (const k of Object.keys(policyNet)) if (!(k in s.pn)) delete policyNet[k];
      Object.assign(policyNet, s.pn);
    }
  }
  let wurzel = null, suchzug = null;
  const _wk = _mctsWurzelKinder;
  _mctsWurzelKinder = function (list) { const k = _wk(list); wurzel = k; return k; };
  const _mp = mctsPUCT;
  mctsPUCT = function () { const r = _mp.apply(this, arguments); suchzug = r && r.m ? r.m.idx : null; return r; };
  globalThis.__k3Sonde = {
    sichern, zurueck,
    vorSuche() { wurzel = null; suchzug = null; },
    nachSuche() {
      return {wurzel: wurzel ? wurzel.map(k => [k.idx, k.N, k.W]) : null, suchzug};
    }
  };
})();
`;
}

module.exports = {ENGINE_SHA, ZUSTAND, topLevelNamen, sondeQuelle};
