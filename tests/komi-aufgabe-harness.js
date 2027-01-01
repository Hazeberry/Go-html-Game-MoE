// Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
'use strict';
/* Integrationsprobe der Komi-Aufgabe (docs/komi-aufgabe-vorabfestlegung.md §11): Der echte A/B-Harness (ab-harness.js, Standardmodus, `--games 1 --seed`) schreibt
   seine Dateien, das Werkzeug liest sie; mit dem echten GNU Go. Ein Funktionstest, keine Messung: Die Partien sind winzig (1 Simulation, wenige Züge) und sagen nichts
   über Häufigkeit oder Laufzeit; die Laufzeit mit den vorgesehenen 120 Simulationen prüft die Zeitprobe (.github/workflows/komi-aufgabe-zeitprobe.yml).
     1. Eine Partie ohne Aufgabe: die vom Harness erzeugten Dateien lesen, bis zum Bericht verarbeiten; eine Wiederholung mit demselben Seed gleicht der Partie.
     2. Eine Partie mit Aufgabe (erzwungen über die Q-Aufgabe: resignMinMoves, resignStreak, resignQ): nachspielen, Hash gleich, Zuordnung stimmig, beide
        GNU-Go-Bewertungen (Komi 7,5 und 0) am echten GNU Go.
   Gehört zur GNU-Go-Gruppe von tests/run.js (CI-Job „GNU Go“, REQUIRE_GNUGO=1). */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {execFileSync} = require('node:child_process');
const {test, pruefe, pruefeGleich, laufeTests, braucht, ladeKI, STANDARD_HTML} = require('./rahmen');
const K = require('../auswertung/komi-aufgabe/lauf.js');

const ECHT = require('../auswertung/gnugo-pfad.js').gnugoPfad(), HARNESS = path.join(__dirname, '..', 'ab-harness.js');
const COMMIT = 'd'.repeat(40), HTMLSHA = 'b'.repeat(64);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'komi-aufgabe-harness-'));
const E = ladeKI({mitNetz: false});
const SPEZ = 'mctsFixedSims=1', SPEZ_AUFGABE = 'mctsFixedSims=1,resignMinMoves=6,resignStreak=1,resignQ=-1';

/* Eine Partie im Standardmodus in einem frischen Prozess, so wie der Workflow sie startet (nur kleiner) */
function harness(seed, spez, maxmoves, pre = '') {
  const a = path.join(tmp, `ab${pre}-${seed}.json`), r = path.join(tmp, `roh${pre}-${seed}.jsonl`);
  execFileSync(process.execPath, [HARNESS, '--html', STANDARD_HTML, '--games', '1', '--seed', String(seed), '--budget', '20', '--maxmoves', String(maxmoves), '--A', spez, '--B', spez, '--json', a, '--roh', r],
    {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000});
  return {a, r};
}
const opt = (spez, seed, wdh) => ({commit: COMMIT, htmlSha256: HTMLSHA, seeds: [seed], erwartet: {...K.ERWARTET, spec: spez, budgetMs: 20, partien: 1, wiederholungen: wdh}});

test('Echter Harness: eine Partie ohne Aufgabe (Zug-Limit) und ihre Wiederholung werden gelesen und bis zum Bericht verarbeitet', () => {
  const seed = 29699001;
  harness(seed, SPEZ, 12); harness(seed, SPEZ, 12, '-w');
  const p = K.ladePartie(tmp, seed, false), w = K.ladePartie(tmp, seed, true);
  pruefe(!p.fehler && !w.fehler, 'beide Partien lesbar: ' + (p.fehler || w.fehler || ''));
  pruefe(p.konfig.A === SPEZ && p.konfig.B === SPEZ && p.konfig.modus === 'standard' && p.konfig.komi === 7.5 && p.konfig.seed === seed && p.konfig.abgeschlossen === true && p.rohSeed === seed && p.nr === 1, 'Konfiguration, Modus, Seed und Abschluss wie erwartet');
  pruefe(Number.isInteger(p.zuege) && p.zuege >= 1 && /^[0-9a-f]{64}$/.test(p.hash) && p.paramsHash && p.aufgabe === null && p.grund === null && p.gefangene && typeof p.passBenson.S === 'number', 'Zugzahl, Hash, params_hash, keine Aufgabe, Gefangene, Benson-Pässe');
  pruefe(K.zugfolgeAus(p.zugfolge).length === p.zuege, 'ohne Aufgabe hat die Zugfolge so viele Einträge wie Züge (' + p.zuege + ')');
  pruefe(['zuege', 'aufgabe', 'grund', 'hash', 'zugfolge', 'sieger', 'paramsHash'].every(f => JSON.stringify(p[f]) === JSON.stringify(w[f])), 'dieselbe Partie in einem frischen Prozess mit demselben Seed');
  const o = K.auswerten(E, {partien: [p], wiederholungen: [w]}, {...opt(SPEZ, seed, 1), gnu: {}});
  pruefe(o.gueltig && o.haeufigkeitErlaubt && o.klassenErlaubt, 'alle Teile gültig: ' + o.ungueltigeTeile.join() + ' ' + JSON.stringify(Object.values(o.teile).flatMap(t => t.gruende)));
  pruefe(o.jeFarbe.S.partien === 1 && o.jeFarbe.S.n === 0 && o.quoten.S.nN.k === 0 && o.quoten.S['K-A/n'].entfaellt === true, 'N = 1, n = 0: K-A / n entfällt');
  const b = K.bericht(o);
  pruefe(/Alle Teile gültig/.test(b) && /Kontrolle: 20 Wiederholungen/.test(b) && /entfällt/.test(b), 'der Bericht entsteht');
});

test('Echter Harness mit Aufgabe: Rekonstruktion der Aufgabestellung und beide Bewertungen am echten GNU Go', async () => {
  if (!braucht('GNUGO', fs.existsSync(ECHT), `${ECHT} fehlt`)) return {skip: `GNU Go nicht installiert (${ECHT})`};
  const seed = 29699002;
  harness(seed, SPEZ_AUFGABE, 40);
  const p = K.ladePartie(tmp, seed, false);
  pruefe(!p.fehler, 'lesbar: ' + (p.fehler || ''));
  pruefe(p.aufgabe === 'S' || p.aufgabe === 'W', 'die Partie endet mit einer Aufgabe: ' + p.aufgabe + ' (Begründung: ' + p.grund + ')');
  pruefe(p.grund && !K.strukturell(p.grund), 'erzwungen über Q, also nicht strukturell: ' + p.grund);
  pruefe(p.letzteFarbe === p.aufgabe && p.letzterIdx === -1 && K.zugfolgeAus(p.zugfolge).length === p.zuege, 'das letzte Ereignis ist die Aufgabe; die Zugfolge ohne sie hat so viele Einträge, wie der Harness Züge zählt (' + p.zuege + ')');
  const o = K.auswerten(E, {partien: [p], wiederholungen: []}, {...opt(SPEZ_AUFGABE, seed, 0), gnu: {}});
  pruefe(teil(o, 'Eingaben und Stand') && teil(o, 'Zuordnung'), 'Zuordnung gültig (Nachspielen, Hash, Gefangene, Text gegen Stellung): ' + JSON.stringify(o.teile.Zuordnung.gruende));
  const a = o.aufgaben[0];
  pruefe(a.brettGleich === true && a.textStrukturell === false && a.stellungAllTot === false && a.app && Number.isFinite(a.app.mitKomi.mit), 'Brett gleich dem Hash des Harness, nicht strukturell, nicht alle Züge todgeboren, Zählvorschau liefert Zahlen');
  const r = await K.gnuBewerte(ECHT, p, E);
  pruefe(r.fehler.length === 0 && r.brettOk && Number.isFinite(r.mit) && Number.isFinite(r.ohne), 'GNU Go: Befehle angenommen, Brett gleich, zwei Zahlen: mit ' + r.mit + ', ohne ' + r.ohne + ' ' + r.fehler.join());
  pruefe(Math.abs((r.ohne - r.mit) - 7.5) < 1e-9, 'dieselbe Zählung in beiden Sitzungen: der Unterschied ist das Komi (' + r.ohne + ' − ' + r.mit + ')');
  pruefe(['K-A', 'K-G', 'K-B', 'K-C', null].includes(K.klasse(p.aufgabe, r.mit, r.ohne)), 'die Klasse ist bestimmbar');
});
const teil = (o, n) => o.teile[n].gueltig;

laufeTests('Komi-Aufgabe: echter Harness und GNU Go').then(ok => { fs.rmSync(tmp, {recursive: true, force: true}); process.exit(ok ? 0 : 1); });
