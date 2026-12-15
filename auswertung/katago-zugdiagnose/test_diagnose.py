# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kurze Archivprobe, synthetische Suchdaten und absichtlich beschädigte Blöcke."""
import copy
import gzip
import json
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

import diagnose as d
import auswertung_b as b
import lauf


def spur():
    return dict(legal=[0, 1, 2], vor=[0, 1], nach=[0, 1], netz=True,
                start=[[0, .5, 6, 2], [1, .5, 0, 0]], ende=[[0, 126, 4], [1, 0, 0]])


def antwort(q, zug='B19', wert=2):
    n = len(q['moves'])
    return dict(id=q['id'], turnNumber=n, moveInfos=[dict(order=1, move='D4'), dict(order=0, move=zug)],
                rootInfo=dict(currentPlayer='BW'[n % 2], visits=64, scoreLead=wert))


def attrappe(cmd, fragen):
    return [antwort(q, wert=3 if key.endswith('-K') else 1)
            for key, q in reversed(fragen.items())]


def replay(p, ohne):
    z = p['zuege']
    prot = [[t, v] for t, v in enumerate(z, 1) if t % 2 != p['nr'] % 2]
    messung = {}
    if not ohne:
        for t in p['zeiten']:
            i = d.index(z[t-1])
            brett = list(d.a.nachspielen(z[:t-1], 'Test'))
            messung[str(t)] = dict(brett=brett, legal=[i, 1], vor=[i], nach=[i], netz=True,
                                   start=[[i, 1, 1, 0]], ende=[[i, 121, 4]])
    return dict(stand=d.STAND, sha=d.QUELLEN, zuege=prot, messung=messung)


class TestDiagnose(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.material = d.archiv()

    def test_plan(self):
        self.assertEqual(d.BLOECKE, [181,155,98,130,90,30,170,224,144,133,140,39,
                                    76,105,139,157,218,199,80,63,128,78,231,230])
        self.assertEqual(d.zeiten(181, 362), [107, 139, 157, 175, 193])
        self.assertEqual(lauf.plan('zeitprobe'), [181])
        self.assertEqual(sum(len(lauf.arten(p)) for p in d.BLOECKE), 27)
        wf = Path('.github/workflows/katago-zugdiagnose.yml').read_text()
        self.assertIn(json.dumps(d.BLOECKE, separators=(',', ':')), wf)
        self.assertIn("== 'zeitprobe' && '[181]'", wf)
        self.assertIn('default: zeitprobe', wf)
        self.assertIn('fetch-depth: 0', wf)
        self.assertIn("if: inputs.auftrag == 'hauptlauf'", wf)
        self.assertNotIn('push:', wf)
        for p in d.BLOECKE:
            for spiel in d.auswahl(self.material, p).values():
                for j, t in enumerate(spiel['zeiten']):
                    self.assertTrue(101+20*j <= t <= 120+20*j)
                    self.assertEqual(t % 2, int(spiel['wirFarbe'] == 'S'))

    def test_historischer_einzelzug(self):
        p = dict(self.material['g', 2], zuege=['C3'], zeiten=[1])
        r = lauf.replay(p, False)
        stellen = d.replay_pruefen({'g2': p}, {'g2': r})
        self.assertEqual(len(stellen['g2-1']['kinder']), 16)
        ohne = lauf.replay(p, True)
        self.assertEqual(ohne['zuege'], r['zuege'])
        self.assertFalse(ohne['messung'])
        self.assertEqual(r['zuege'], [[1, 'C3']])
        r['zuege'][0][1] = 'D4'
        with self.assertRaises(ValueError):
            d.replay_pruefen({'g2': p}, {'g2': r})

    def test_passregel_waechter(self):
        p = dict(self.material['g', 2], zuege=['C3'], zeiten=[1])
        p['ki'] = dict(p['ki'], passNachGegnerpass=1)
        for ohne in (False, True):
            with self.subTest(ohne=ohne):
                with self.assertRaisesRegex(ValueError, 'passNachGegnerpass muss'):
                    lauf.replay(p, ohne)

    def test_wurzel(self):
        kinder = d.wurzel(spur(), 'A19', 'ok')
        self.assertEqual(kinder['A19']['neu'], 120)
        self.assertAlmostEqual(kinder['A19']['Q'], 4/126)
        self.assertIsNone(kinder['B19']['Q'])
        self.assertEqual(kinder['B19']['rang'], 2)
        for feld, pos, wert in [('start', 1, .3), ('start', 1, float('nan')), ('start', 2, -1),
                                ('ende', 1, 120), ('ende', 0, 1), ('ende', 2, float('inf'))]:
            x = spur()
            x[feld][0][pos] = wert
            with self.assertRaises(ValueError):
                d.wurzel(x, 'A19', 'kaputt')
        with self.assertRaises(ValueError):
            d.wurzel(spur(), 'B19', 'falscher Zug')
        with self.assertRaises(ValueError):
            d.wurzel(dict(spur(), grund='Benson'), 'pass', 'falsche Rückgabe')
        self.assertFalse(d.wurzel(dict(legal=[], grund='Kein legaler Zug', brett=[]), 'pass', 'ok'))

    def test_protokoll(self):
        q = d.anfrage('id', ['pass'])
        ok = antwort(q)
        for daten in [[], [ok, ok], [dict(ok, turnNumber=2)], [dict(ok, warning='x')],
                      [dict(ok, id='alt')], [dict(ok, isDuringSearch=True)]]:
            with self.assertRaises(ValueError):
                d.antworten({'id': q}, daten)
        for fehler in [dict(currentPlayer='B'), dict(visits=63), dict(scoreLead=float('nan'))]:
            with self.assertRaises(ValueError):
                d.antworten({'id': q}, [dict(ok, rootInfo=dict(ok['rootInfo'], **fehler))])

    def test_prozess(self):
        # JSONL-Weg über stdin/stdout eines Kindprozesses.
        cmd = [sys.executable, '-c',
               'import sys,json; print(json.dumps({"id": json.loads(sys.stdin.readline())["id"]}))']
        self.assertEqual(lauf.katago(cmd, {'x': d.anfrage('x', ['D4'])}), [{'id': 'x'}])
        self.assertEqual(lauf.katago([], {}), [])

    def test_kata(self):
        s = dict(g='g', nr=1, farbe='W', t=2, A='A19', prefix=['D4'], spur=spur(),
                 kinder=d.wurzel(spur(), 'A19', 'ok'))
        def frage(k):
            prozess = []
            def analyse(rolle, fragen):
                prozess.append([q['moves'] for q in fragen.values()])
                return [antwort(q, k, 4 if rolle == 'K' else 1) for q in fragen.values()]
            return d.vergleichen({'x': s}, '181-h', analyse)['x'], prozess
        def doppelt(rolle, fragen):
            x = attrappe([], fragen)
            x[0]['moveInfos'][0]['order'] = 0
            return x
        with self.assertRaisesRegex(ValueError, 'Vorschlag'):
            d.vergleichen({'x': s}, '181-h', doppelt)
        f, prozess = frage('B19')
        self.assertEqual(f['delta'], -3)
        self.assertEqual(f['klasse'], 'Vorhanden')
        self.assertEqual(prozess, [[[['B','D4']]], [[['B','D4'],['W','B19']]], [[['B','D4'],['W','A19']]]])
        self.assertEqual(frage('C19')[0]['grund'], 'nicht gelistet')
        s['spur']['vor'] = [2, 0, 1]
        self.assertEqual(frage('C19')[0]['grund'], 'durch Netz heraus')
        s['spur']['vor'] = list(range(3, 19))+[2]
        self.assertEqual(frage('C19')[0]['grund'], 'außerhalb')
        self.assertEqual(frage('pass')[0]['klasse'], 'Pass')
        self.assertEqual(frage('A19')[0]['delta'], 0)
        self.assertEqual(frage('A19')[1][1:], [[], []])
        with self.assertRaises(ValueError):
            frage('T1')
        s['prefix'] = ['pass']
        self.assertIsNone(frage('pass')[0]['delta'])
        self.assertEqual(frage('pass')[1][1:], [[], []])
        self.assertEqual(d.klasse(dict(s, kinder={}), 'C19'), 'Ohne Suche')
        self.assertEqual([d.lage(z) for z in ('C3','D4','Q16','T19','pass')],
                         ['Rand','Innenraum','Innenraum','Rand','Pass'])

    def test_beitraege(self):
        zeilen = [dict(klasse=k, delta=x) for k, x in
                  [('Fehlt', 5), ('Fehlt', -1), ('Vorhanden', 2), ('Partieende', None), ('Gleich', 0)]]
        self.assertEqual(b.beitraege(zeilen), dict(Fehlt=.8, Vorhanden=.4, Differenz=.4))
        self.assertIsNone(b.statistik([])['Fehlt']['beitrag'])
        alt = b.beitraege(zeilen)
        ki = {k: d.intervall([x]*24, 50) for k, x in alt.items()}
        self.assertEqual(b.entscheidung(ki, alt, alt), ('Kandidatenaufnahme', False))
        for feld in ('Differenz', 'Fehlt'):
            self.assertEqual(b.entscheidung(ki, alt, dict(alt, **{feld: 0})), ('offen', True))
            self.assertEqual(b.entscheidung(dict(ki, **{feld: dict(unten=0, oben=1)}), alt, alt)[0], 'offen')
        alt = dict(Fehlt=0, Vorhanden=2, Differenz=-2)
        ki = {k: d.intervall([x]*24, 50) for k, x in alt.items()}
        self.assertEqual(b.entscheidung(ki, alt, alt)[0], 'Auswahl in der Suche')

    def test_gesamtablauf(self):
        # Zwei getrennte Gebiete auf dem Testbrett, B19 bleibt ein legaler Vorschlag.
        zuege = [d.gtp(i) for j in range(100) for i in (38+j, 360-j)]
        material = {k: dict(v, zuege=zuege) for k, v in self.material.items()}
        env = dict(GITHUB_RUN_ID='1', GITHUB_SHA='abc', ANALYSE='success', DOWNLOAD='success',
                   RUNNER_NAME='Test', GITHUB_JOB='analyse', GITHUB_RUN_ATTEMPT='1')
        with patch.dict(os.environ, env), patch.object(d, 'archiv', return_value=material), \
                patch.object(lauf, 'replay', replay), patch.object(lauf, 'katago', attrappe), \
                patch('builtins.print'), tempfile.TemporaryDirectory() as tmp:
            for modus in ('zeitprobe', 'hauptlauf'):
                os.environ['MODUS'] = modus
                ziel = Path(tmp)/modus
                with patch.object(lauf, 'ROH', ziel):
                    for p in lauf.plan(modus):
                        lauf.erheben(p, material, [])
                    e = lauf.bericht()
                    if modus == 'zeitprobe':
                        self.assertNotIn('gegner', e)
                        self.assertNotIn('Fehlt', b.markdown(e))
                        self.assertEqual(len(e['zeiten']), 2)
                        continue
                    self.assertIn('Lage A / K', b.markdown(e))
                    self.assertEqual(len(e['faelle']), 27)
                    for g in e['gegner'].values():
                        self.assertEqual(g['klassen']['Fehlt']['n'], 240)
                        self.assertEqual(g['kontrolle']['bewertbar'], 30)
                        self.assertEqual(g['intervalle']['Fehlt']['oben'], 0)
                        self.assertEqual(g['gruppen']['Farbe S']['klassen']['Fehlt']['beitrag'], 2)
                        self.assertEqual(g['gruppen']['Farbe W']['klassen']['Fehlt']['beitrag'], -2)
                    pfad = ziel/'181-w.json.gz'
                    with gzip.open(pfad) as f:
                        original = json.load(f)
                    for feld in ('replay','kopf','gruppen','vertauscht'):
                        x = copy.deepcopy(original)
                        if feld == 'replay':
                            x['replay']['g361']['messung']['108']['start'][0][3] = 0.1
                        if feld == 'kopf':
                            x['kopf']['lauf'] = 'falsch'
                        if feld == 'gruppen':
                            x['gruppen']['K']['roh'].pop()
                        if feld == 'vertauscht':
                            x['gruppen']['K']['roh'] = x['gruppen']['A']['roh']
                        lauf.schreiben(pfad, x)
                        with self.assertRaisesRegex(ValueError, '181-w'):
                            lauf.bericht()
                    pfad.unlink()
                    self.assertFalse(lauf.sichern(Path(tmp)/'bericht'))
                    self.assertIn('KEIN URTEIL', (Path(tmp)/'bericht/bericht.md').read_text())


if __name__ == '__main__':
    unittest.main()
