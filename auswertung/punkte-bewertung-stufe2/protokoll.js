// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
/* Stufe 2, dauerhafte Sicherung außerhalb des Runners (docs/punkte-bewertung-stufe2-vorabfestlegung.md §6): ein Branch je Workflow-Lauf, nur zum Anfügen.

   Je Teil ein Ordner mit nummerierten Ereignissen, jedes mit der Prüfsumme seines Vorgängers. Ein Datensatz und seine Abschlussmarke stehen im selben Commit:
   Entweder ist beides da oder nichts. Vorhandene Dateien werden nie geändert. Gearbeitet wird mit einem eigenen Index, die Arbeitskopie bleibt unberührt. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), {spawnSync} = require('child_process');
const M = require('../bewertung-messlatte/material.js');

const warte = ms => new Promise(ok => setTimeout(ok, ms));
class Speicher {
  /* repo: Git-Ordner mit Zugang zu fern. pausen: Wartezeiten zwischen den Versuchen in ms */
  constructor({repo, zweig, fern = 'origin', pausen = [1000, 2000, 5000, 10000, 20000, 40000, 60000]}) { Object.assign(this, {repo, zweig, fern, pausen, spitze: null}); }
  git(argv, {input, env, darf = [0]} = {}) {
    const r = spawnSync('git', argv, {cwd: this.repo, input, maxBuffer: 1 << 30, env: {...process.env, GIT_TERMINAL_PROMPT: '0', GIT_AUTHOR_NAME: 'github-actions[bot]', GIT_AUTHOR_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com', GIT_COMMITTER_NAME: 'github-actions[bot]', GIT_COMMITTER_EMAIL: '41898282+github-actions[bot]@users.noreply.github.com', ...env}});
    if (r.error || !darf.includes(r.status)) throw new Error(`git ${argv[0]}: ${r.error ? r.error.message : `Exit ${r.status}: ${String(r.stderr).slice(0, 300)}`}`);
    return r;
  }
  async wiederhole(f) { for (let i = 0; ; i++) { try { return await f(); } catch (e) { if (e.endgueltig || i >= this.pausen.length) throw e; await warte(this.pausen[i] * (0.5 + Math.random())); } } }
  hole(alles = false) {
    const r = this.git(['ls-remote', '--exit-code', '--heads', this.fern, this.zweig], {darf: [0, 2]}), ref = `refs/stufe2/${this.zweig}`;
    if (r.status === 2) { this.spitze = null; return; }
    this.git(['fetch', '-q', '--no-tags', '--depth=1', ...(alles ? [] : ['--filter=blob:none']), this.fern, `+refs/heads/${this.zweig}:${ref}`]);
    this.spitze = String(this.git(['rev-parse', ref]).stdout).trim();
  }
  liste(ordner) {
    if (!this.spitze) return [];
    return String(this.git(['ls-tree', '-r', '-z', this.spitze, '--', `${ordner}/`]).stdout).split('\0').filter(Boolean).map(z => { const [kopf, pfad] = z.split('\t'); return {blob: kopf.split(' ')[2], name: pfad.slice(ordner.length + 1)}; });
  }
  lies(ordner, name) { return this.git(['cat-file', 'blob', `${this.spitze}:${ordner}/${name}`]).stdout; }
  lade(ordner) { return this.wiederhole(() => { this.hole(); return this.liste(ordner).map(d => d.name); }); }
  /* Alle Ordner auf einmal in ein Verzeichnis, für den Bericht */
  allesNach(ziel) { return this.wiederhole(() => { this.hole(true); fs.mkdirSync(ziel, {recursive: true}); if (!this.spitze) return; const tar = this.git(['archive', '--format=tar', this.spitze]).stdout, r = spawnSync('tar', ['-x', '-C', ziel], {input: tar}); if (r.status !== 0) throw new Error(`tar: ${String(r.stderr).slice(0, 200)}`); }); }
  /* dateien: {Name: Buffer}. Ein Commit. Steht eine Datei schon mit gleichem Inhalt da, war ein früherer Push angekommen; anderer Inhalt ist ein Konflikt. */
  sichere(ordner, dateien, nachricht) {
    return this.wiederhole(() => {
      this.hole();
      const blobs = Object.entries(dateien).map(([name, inhalt]) => ({name, blob: String(this.git(['hash-object', '-w', '--stdin'], {input: inhalt}).stdout).trim()})), da = new Map(this.liste(ordner).map(d => [d.name, d.blob])), schon = blobs.filter(b => da.has(b.name));
      if (schon.some(b => da.get(b.name) !== b.blob) || (schon.length && schon.length < blobs.length)) throw Object.assign(new Error(`${ordner}: ${schon.map(b => b.name).join(', ')} gibt es schon mit anderem Inhalt`), {endgueltig: true});
      if (schon.length) return;
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stufe2-index-')), env = {GIT_INDEX_FILE: path.join(dir, 'index')};
      try {
        if (this.spitze) this.git(['read-tree', this.spitze], {env});
        for (const b of blobs) this.git(['update-index', '--add', '--cacheinfo', `100644,${b.blob},${ordner}/${b.name}`], {env});
        const baum = String(this.git(['write-tree', '--missing-ok'], {env}).stdout).trim(), commit = String(this.git(['commit-tree', baum, ...(this.spitze ? ['-p', this.spitze] : []), '-m', nachricht]).stdout).trim();
        this.git(['push', '-q', this.fern, `${commit}:refs/heads/${this.zweig}`]);   /* ohne force: Wer zuerst kommt, gewinnt, der andere holt neu */
        this.spitze = commit;
      } finally { fs.rmSync(dir, {recursive: true, force: true}); }
    });
  }
}

/* Dieselbe Schnittstelle über einem entpackten Ordner, nur zum Lesen */
class Ordnerspeicher {
  constructor(wurzel) { this.wurzel = wurzel; }
  async lade(ordner) { const d = path.join(this.wurzel, ordner); return fs.existsSync(d) ? fs.readdirSync(d) : []; }
  lies(ordner, name) { return fs.readFileSync(path.join(this.wurzel, ordner, name)); }
}

/* ── Ereignisse eines Teils ─────────────────────────────────────────────── */
const packe = x => zlib.gzipSync(JSON.stringify(x)), entpacke = b => JSON.parse(zlib.gunzipSync(b).toString('utf8'));
class Protokoll {
  constructor(speicher, ordner, jetzt = () => new Date().toISOString()) { Object.assign(this, {speicher, ordner, jetzt, ereignisse: [], namen: [], vor: null}); }
  /* Prüft Nummern und Kette. Ein Bruch darin ist endgültig: {bruch: Grund} */
  async lade() {
    const namen = await this.speicher.lade(this.ordner), e = namen.filter(n => /^\d{4}-[a-z-]+\.json$/.test(n)).sort(); let bruch = null;
    this.ereignisse = []; this.vor = null; this.namen = namen;
    for (const [i, name] of e.entries()) {
      const text = this.speicher.lies(this.ordner, name), x = JSON.parse(text);
      if (x.nr !== i + 1 || name !== this.name(x)) bruch = bruch || `${this.ordner}/${name}: Nummer passt nicht, erwartet ${i + 1}`;
      else if (x.vor !== this.vor) bruch = bruch || `${this.ordner}/${name}: Kette gebrochen`;
      if (x.daten && !namen.includes(x.daten.name)) bruch = bruch || `${this.ordner}/${name}: ${x.daten.name} fehlt`;
      this.ereignisse.push(x); this.vor = M.sha256(text);
    }
    return {bruch};
  }
  name(x) { return `${String(x.nr).padStart(4, '0')}-${x.art}.json`; }
  /* daten: {name, wert}, landet im selben Commit mit Prüfsumme im Ereignis */
  async schreibe(art, felder = {}, daten = null) {
    const x = {nr: this.ereignisse.length + 1, art, zeit: this.jetzt(), vor: this.vor, ...felder}, dateien = {};
    if (daten) { const b = packe(daten.wert); dateien[daten.name] = b; x.daten = {name: daten.name, sha256: M.sha256(b)}; }
    const text = JSON.stringify(x) + '\n'; dateien[this.name(x)] = Buffer.from(text);
    await this.speicher.sichere(this.ordner, dateien, `${this.ordner}: ${x.nr} ${art}`);
    this.ereignisse.push(x); this.namen.push(...Object.keys(dateien)); this.vor = M.sha256(text);
    return x;
  }
  datensatz(x) { const b = this.speicher.lies(this.ordner, x.daten.name); if (M.sha256(b) !== x.daten.sha256) throw new Error(`${this.ordner}/${x.daten.name}: Prüfsumme weicht ab`); return entpacke(b); }
}

module.exports = {Speicher, Ordnerspeicher, Protokoll, packe, entpacke};
