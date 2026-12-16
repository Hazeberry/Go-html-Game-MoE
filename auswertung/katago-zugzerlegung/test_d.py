# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe D mit konstruierten Fällen und synthetischen B- und C-Eingaben."""
import copy
import csv
import gzip
import json
import math
import os
from pathlib import Path
import random
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import auftrag as a
import lauf_d
import statistik as stat
import zerlegung as d
from zerlegung import c
import test_rang
import ranglauf


def kandidat(i=0, pos=0, anker=-1, wert=0):
    y, x = divmod(i, 19)
    lin = min(x+1, 19-x, y+1, 19-y, 5)
    dist = max(abs(x-anker % 19), abs(y-anker//19))
    l = 'keiner' if anker < 0 else str(dist) if dist <= 3 else '4-6' if dist <= 6 else 'weit'
    return dict(i=i, platz=pos, mg=200, anker=anker, phase=[0, 0, 1],
                karte=[0, 0, 0], uEnd=0, ende=0, gz=0, mischung=0,
                flaeche=[0, 0, 0], roh=dict(schlag=0, tie=0), muster=wert, score=200*wert,
                musterwerte=[['m:test', True, wert], ['l:'+l, False, 0], [f'z:{lin}', False, 0]])


def krise(u):
    w = .8
    s = (1-w)*(30+u)+w*(120+.75)
    return dict(kandidat(), karte=[80, 0, w], uEnd=2*u, ende=30+u, mischung=s, score=s,
                flaeche=[1, 0, 30], roh=dict(schlag=0, tie=0, fang=0, frei=120, augen=0, nakade=0),
                safety=1, krise=120.75, uKrise=.25)


def einzelzug(kontrolle):
    # Die gespielten Züge des Archivs werden hier nicht geladen.
    code = """
    const {laden} = require('./auswertung/katago-zugdiagnose/replay');
    const {mulberry32} = require('./auswertung/diagnose/wurzel-replay');
    const {beobachter} = require('./auswertung/katago-zugzerlegung/messung');
    const d = beobachter([101], process.argv[1] === 'ja');
    const E = laden(true, d.erweitern);
    Object.assign(E.PARAMS,{mctsFixedSims:120,adaptiveBudgetEnabled:0,vorgabeSteine:0,resignEnabled:0});
    Math.random = d.zufall(mulberry32(123));
    E.neuePartie(); E.wurzel(true);
    const board = new Uint8Array(361);
    for(const i of [0,1,2,3,17]) board[i]=1;
    for(const i of [19,20,21,18]) board[i]=2;
    const spur = globalThis.__spur = {};
    d.vorher(101);
    const r = E.getAIMove(board,1,[E.computeZobrist(board)],{1:0,2:0},100,'hard',1,null,18);
    d.nachher(101);
    console.log(JSON.stringify({spur,zug:[r.x,r.y],folge:d.zufallsfolge,m:d.messung[101]}));
    """
    return json.loads(subprocess.check_output(['node', '-e', code, 'ja' if kontrolle else 'nein']))


def fixture(p, art):
    # Die künstliche Rangfolge der Stufe C an den Umfang aus §2 anpassen.
    daten, faelle = ORIGINAL(p, art)
    for ort, f in faelle.items():
        name, t = ort.split('-')
        s = daten['replay'][name]['messung'][t]
        vor = s['vor']
        j = daten['kopf']['auswahl'][name]['zeiten'].index(int(t))
        n = c.BLOECKE.index(p) + 24*(j + (5 if f['nr'] % 2 == 0 else 0))
        # Die ersten 81 bzw. 83 Fälle sind in der Hauptauswahl nicht "außerhalb".
        # Die Listen bleiben auch bei abweichendem Kontrollvorschlag identisch.
        if n == 0 or (f['g'] == 'g' and n < 195) or (f['g'] == 'f' and n >= 204):
            vor[16], vor[32] = vor[32], vor[16]
        s['nach'] = test_rang.netzliste(vor, 16, [35, 2, 0, 1])
    return daten, faelle


ORIGINAL = test_rang.musterblock


def synthetisch(spiel, kontrolle, replay):
    prot = replay['zuege']
    daten = dict(replay=replay, messung={}, zufallsfolge={str(t): [1, 'a'*64] for t, _ in prot})
    if not kontrolle:
        for t in spiel['zeiten']:
            vor = replay['messung'][str(t)]['vor']
            anker = c.b.index(spiel['zuege'][t-2])
            kandidaten = [kandidat(i, j, anker, -j) for j, i in enumerate(vor)]
            daten['messung'][str(t)] = dict(kandidaten=kandidaten, params=d.PARAMS,
                                           netz=[0, .15, .12, .1]+[i/10000 for i in range(4, 36)]+[.5])
    return daten


class TestD(unittest.TestCase):
    def test_einzelzug(self):
        normal = einzelzug(True)
        mit = einzelzug(False)
        m = mit.pop('m')
        self.assertEqual(normal, mit)
        self.assertTrue(any(x['karte'][2] == .8 for x in m['kandidaten']))
        self.assertTrue(any(x['karte'][2] == 1 for x in m['kandidaten']))
        d.wurzel(m, mit['spur'], 18)

    def test_regression_16_17(self):
        x, y = krise(.03125), krise(.0625)
        v, w = d.zerlegen(x), d.zerlegen(y)
        self.assertEqual([x['score']-v[7], y['score']-w[7]], [102, 102.00000000000001])
        self.assertEqual(d.summieren(v, 7), 102)
        self.assertEqual(d.summieren(w, 7), 102)
        for a1, a2 in [(16, 17), (17, 16)]:
            scores = {i: 200 for i in range(15)}
            scores.update({a1: d.summieren(v, 7), a2: d.summieren(w, 7)})
            self.assertEqual(d.listen(scores, None)[1][15], a1)
            scores[a2] = math.nextafter(102, math.inf)
            self.assertEqual(d.listen(scores, None)[1][15], a2)
        self.assertEqual(d.summieren([1e16, 1, -1e16]), 0)

    def test_terme(self):
        x = krise(.125)
        x.update(karte=[0, 100, 1], safety=.2, krise=24.75, score=24.75, mischung=24.75)
        self.assertEqual(d.zerlegen(x), (0, 0, 0, 24, 0, 0, 0, .75))
        x = kandidat(1, anker=0)
        x['roh'].update(atari=400, gegnerAtari=80, tie=.5)
        x.update(ende=-319.5, gz=80, mischung=-239.5, score=-239.5)
        self.assertEqual(d.zerlegen(x), (0, -320, 80.5, 0, 0, 0, 0, 0))
        for feld in ('ende', 'mischung', 'score', 'muster', 'anker'):
            with self.assertRaises(ValueError):
                d.zerlegen(x | {feld: -1})
        x['musterwerte'][1][2] = 4
        with self.assertRaises(ValueError):
            d.zerlegen(x)

    def test_passanker_und_kurze_liste(self):
        self.assertEqual(a.letzter_stein(['pass']), -1)
        anker = a.letzter_stein(['D4', 'A19', 'pass'])
        self.assertEqual(anker, 0)
        m = dict(kandidaten=[kandidat(1, anker=anker)], params=d.PARAMS, netz=None)
        spur = dict(vor=[1], nach=[1], netz=False)
        root = d.wurzel(m, spur, anker)
        z = dict(K='B19', r=1, grund=None, art='h', klasse='Gleich')
        self.assertIsNone(d.fall(z, root)['B'])
        with self.assertRaisesRegex(ValueError, 'Anker'):
            d.wurzel(m, spur, -1)

    def test_netz(self):
        p = {i: 1 if i in (0, 3, 17, 18, 19) else 0 for i in range(20)}
        self.assertEqual(d.netz(list(range(20)), p)[:16], list(range(14))+[17, 18])
        self.assertEqual(d.netz(list(reversed(range(20))), p)[:16][-1], 3)
        scores = {i: 20-i for i in range(20)}
        self.assertNotIn(16, d.listen(scores, p)[1][:16])
        scores[16] = scores[1]+.5
        self.assertIn(16, d.listen(scores, p)[1][:16])
        scores[19] = 22
        self.assertEqual(d.listen(scores, p)[1][0], 19)

    def test_band(self):
        rng = random.Random(12)
        e = {}
        for g in 'gf':
            bl = {p: {k: rng.random() for k in d.TERME} for p in c.BLOECKE}
            e[g] = dict(bloecke=bl, mittel={k: math.fsum(x[k] for x in bl.values())/24 for k in d.TERME})
        rng.seed(11260001)
        maxima = []
        for _ in range(101):
            idx = rng.choices(c.BLOECKE, k=24)
            werte = []
            for x in e.values():
                abw = {k: math.fsum(x['bloecke'][p][k] for p in idx)/24-x['mittel'][k] for k in d.TERME}
                werte.extend(abw.values())
                werte.extend(abw[i]-abw[j] for i, j in stat.PAARE)
            self.assertEqual(len(werte), 72)
            maxima.append(max(map(abs, werte)))
        self.assertAlmostEqual(stat.halbbreite(e, 101), sorted(maxima)[95])
        m = dict(a=2, b=1)
        self.assertEqual(stat.entscheidung(m, m, .5), 'a')
        for alt, neu, h in [(m, m, 1), (m, dict(a=1,b=1), 0), (m, dict(a=0,b=-2), 0),
                            (dict(a=3,b=3), m, 0), (dict(a=1,b=-2), m, 1)]:
            self.assertEqual(stat.entscheidung(alt, neu, h), 'offen')
        self.assertEqual(set(stat.masse([dict(haupt=False)]*10, 10).values()), {0})


    def test_gesamt(self):
        env = dict(GITHUB_SHA='abc', GITHUB_RUN_ID='1', GITHUB_RUN_ATTEMPT='1',
                   ANALYSE='success', DOWNLOAD='success')
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, env):
            pfad = Path(tmp)
            basis, quelle, ziel = [pfad/k for k in ('b', 'c', 'd')]
            basis.mkdir()
            with patch.object(test_rang, 'musterblock', fixture):
                sha = test_rang.musterarchiv(basis)
            with patch.object(c, 'SHA', sha), patch.object(c, 'QUELLE', basis):
                with patch.dict(os.environ, GITHUB_RUN_ID='49537407061',
                                GITHUB_SHA='c8e637119f2bad7d221fa6fa38bb62758fa9ebde'):
                    self.assertTrue(ranglauf.sichern(basis, quelle), (quelle/'bericht.md').read_text())
                sha_c = {name: c.b.a.sha((quelle/name).read_bytes()) for name in a.SHA}
                with patch.object(a, 'QUELLE', quelle), patch.object(a, 'SHA', sha_c), \
                        patch.object(a, 'ROH', pfad/'roh'):
                    for p in c.BLOECKE:
                        original = a.archivblock(p)['replay']
                        spuren = iter(x for x in original.values() for _ in range(2 if p == 181 else 1))
                        with patch.object(a, 'spielen', lambda s, k: synthetisch(s, k, next(spuren))):
                            a.erheben(p)
                    self.assertTrue(lauf_d.sichern(ziel), (ziel/'bericht.md').read_text())
                    e = json.loads((ziel/'ergebnis.json').read_text())
                    self.assertEqual(e['gemeinsam'], 'Muster')
                    self.assertEqual(e['ziehungen'], 10000)
                    for g, n in [('GNU Go', 114), ('Fuego', 121)]:
                        x = e['gegner'][g]
                        self.assertEqual(len(x['intervalle']), 36)
                        self.assertEqual(x['haupt']['n'], n)
                        self.assertEqual(x['mittel']['Muster'], 3400*n/240)
                        self.assertEqual(x['ersatz']['ein'], 1)
                        self.assertEqual(x['ersatz']['aus'], 2)
                        self.assertEqual(x['varianten']['Muster']['nach'], 0)
                    with (ziel/'faelle.csv').open() as f:
                        self.assertEqual(len(list(csv.DictReader(f))), 540)
                    datei = a.ROH/'181.json.gz'
                    with gzip.open(datei) as f:
                        original = json.load(f)
                    for feld in ('folge', 'summe', 'zug', 'doppelt'):
                        daten = copy.deepcopy(original)
                        spiel = daten['partien']['g361']
                        if feld == 'folge':
                            spiel['zufallsfolge']['2'][0] += 1
                        elif feld == 'zug':
                            spiel['replay']['zuege'][1][1] = 'falsch'
                        else:
                            liste = spiel['messung']['108']['kandidaten']
                            if feld == 'summe':
                                liste[0]['score'] += 1
                            else:
                                liste.append(liste[0])
                        with gzip.open(datei, 'wt') as f:
                            json.dump(daten, f)
                        self.assertFalse(lauf_d.sichern(ziel))
                        self.assertFalse((ziel/'faelle.csv').exists())
                        text = (ziel/'bericht.md').read_text()
                        self.assertIn('KEIN URTEIL', text)
                        self.assertIn('181 g361', text)

    def test_workflow(self):
        wf = Path('.github/workflows/katago-zugzerlegung.yml').read_text()
        self.assertIn(json.dumps(c.BLOECKE, separators=(',', ':')), wf)
        self.assertIn('workflow_dispatch:', wf)
        self.assertNotIn('push:', wf)
        self.assertIn('fetch-depth: 0', wf)
        self.assertEqual(wf.count("github.ref == 'refs/heads/main'"), 2)
        self.assertLess(wf.index('git push'), wf.index('exit 1'))


if __name__ == '__main__':
    unittest.main()
