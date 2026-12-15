# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Kein KataGo-Aufruf. Die Schätzungen und Karten sind künstlich."""
import json
import os
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

import bericht as b
import messung as m


def antwort(q):
    return dict(id=q['id'], turnNumber=len(q['moves']), ownership=[0.1]*361,
                rootInfo=dict(currentPlayer='B', visits=64, scoreLead=2))


class TestGebiet(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.partien = m.archiv()
        cls.fragen = m.fragen(cls.partien, 1, 'h')

    def test_archiv(self):
        self.assertEqual(len(self.partien), 960)
        self.assertEqual(len(self.fragen), 20)
        for t in (80, 100, 120, 160, 200):
            q = self.fragen[f'h-g1-{t}']
            self.assertEqual(q['moves'][0], ['B', 'R16'])
            self.assertEqual(q['moves'][-1][0], 'W')
            self.assertEqual([x[1] for x in q['moves']], self.partien['g', 1][0][:t])
            self.assertEqual((q['analyzeTurns'], q['maxVisits'], q['rules'], q['komi']),
                             ([t], 64, 'chinese', 7.5))
        with patch.dict(m.SHA, pf='falsch'):
            with self.assertRaisesRegex(ValueError, 'Prüfsumme'):
                m.archiv()

    def test_plan(self):
        plaene = [list(m.plan(i)) for i in range(1, 21)]
        self.assertEqual([k for p in plaene for k, a in p if a == 'h'], list(range(1, 241)))
        self.assertEqual([k for p in plaene for k, a in p if a == 'w'], list(range(10, 241, 10)))
        self.assertEqual(max(map(len, plaene)), 14)

    def test_regeln(self):
        self.assertEqual(m.nachspielen(['B1', 'A1', 'A2'], 'Fang')[323], 1)
        self.assertEqual(m.nachspielen(['B1', 'A1', 'A2'], 'Fang')[342], 0)
        for zuege, grund in [(['B1', 'B1'], 'Besetzt'), (['B1', 'pass', 'A2', 'A1'], 'Selbstmord'),
                             (['pass', 'pass', 'D4'], 'Partieende'),
                             (['C4', 'B2', 'B3', 'D2', 'D3', 'C1', 'pass', 'C3', 'C2', 'C3'], 'Superko')]:
            with self.assertRaisesRegex(ValueError, grund):
                m.nachspielen(zuege, 'Test')

    def test_antworten(self):
        zeilen = [antwort(q) for q in self.fragen.values()]
        a = m.antworten(self.fragen, reversed(zeilen))
        self.assertEqual(b.sicht(a, 'h-g1', 'W')[0][100], -2)
        self.assertEqual(b.sicht(a, 'h-g1', 'W')[1][100][0], -0.1)
        self.assertEqual(b.sicht(a, 'h-g2', 'S')[1][100][0], 0.1)
        for falsch in [zeilen[:-1], zeilen+zeilen[:1]]:
            with self.assertRaises(ValueError):
                m.antworten(self.fragen, falsch)
        for fehler in [dict(id='w-g1-80'), dict(turnNumber=81), dict(warning='Regeln'),
                       dict(ownership=[0]*360), dict(ownership=[1.01]*361), dict(isDuringSearch=True),
                       *[dict(rootInfo=dict(zeilen[0]['rootInfo'], **x)) for x in
                         [dict(currentPlayer='W'), dict(scoreLead=float('nan')), dict(visits=63)]]]:
            with self.assertRaises(ValueError):
                m.antworten(self.fragen, [dict(zeilen[0], **fehler)]+zeilen[1:])

    def test_besitz(self):
        vor = [0.]*361
        vor[0], vor[2*19+2], vor[3*19+3], vor[-1] = -0.3, 0.3, 0.4, -0.4
        teile = b.zerlegen(vor, [0.]*361)
        self.assertEqual(teile['eigen Innenraum'], [1, -0.4])
        self.assertEqual(teile['gegnerisch Rand'], [1, 0.4])
        self.assertEqual(teile['unsicher Rand'], [191, 0.])
        self.assertEqual(teile['unsicher Innenraum'], [168, 0.])

    def test_paarung_ersatz(self):
        partien, spiele = {}, {}
        for g in 'gf':
            for n in range(1, 21):
                partien[g, n] = ([], 'W' if n % 2 else 'S', 3)
                d = (1 if g == 'g' else 2) + (10 if n % 2 else -10)
                score = {t: d if t == 200 else 0 for t in m.ZEITEN}
                spiele[g, n, 'h'] = score, {t: [0]*361 for t in m.ZEITEN}
                if n >= 19:
                    neu = score.copy()
                    neu[200] += 20 if g == 'g' else 0
                    spiele[g, n, 'w'] = neu, {t: [0.5]*361 for t in m.ZEITEN}
        e = b.auswerten(partien, spiele, 10, 100)
        h = e['haupt']
        self.assertEqual(h['GNU Go alle d']['unten'], 1)
        self.assertEqual(h['GNU Go W d']['mittel'], 11)
        self.assertEqual(h['GNU Go S d − P1']['mittel'], -12)
        self.assertEqual(h['GNU Go alle 160–200 je 10']['mittel'], 0.25)
        self.assertEqual(h['Kontrast']['oben'], -1)
        self.assertEqual(e['kontrolle']['Kontrast'], b.ersatz(-1, 1))
        self.assertTrue(e['kontrolle']['Kontrast']['instabil'])
        self.assertEqual(e['kontrolle']['GNU Go']['besitz'][80], 0.5)
        del spiele['g', 19, 'w']
        with self.assertRaises(KeyError):
            b.auswerten(partien, spiele, 10, 100)

    def test_bericht(self):
        # Echte Zugpräfixe, künstliche Programme und Antworten. Der Dateivertrag
        # und der Aufruf je Block bleiben derselbe wie in Actions.
        aufrufe = []

        def prozess(cmd, **optionen):
            self.assertEqual(cmd[1], 'analysis')
            fragen = [json.loads(z) for z in optionen['input'].splitlines()]
            self.assertEqual(len(fragen), 20)
            aufrufe.append(fragen[0]['id'])
            return SimpleNamespace(stdout='\n'.join(json.dumps(antwort(q)) for q in reversed(fragen)))

        env = dict(GITHUB_SHA='abc', GITHUB_RUN_ID='1', GITHUB_RUN_ATTEMPT='1',
                   ANALYSE='success', DOWNLOAD='success', NETZ_DATEI='modell')
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, env, RUNNER_TEMP=tmp), \
                patch.object(m, 'archiv', return_value=self.partien), patch.object(m, 'NETZ', m.sha(b'N')), \
                patch.object(m, 'PROGRAMM', m.sha(b'P')), patch.object(m.subprocess, 'run', new=prozess):
            alt = Path.cwd()
            try:
                os.chdir(tmp)
                ziel = Path('aus')
                Path('netz').mkdir()
                Path('katago').mkdir()
                Path('netz/modell').write_bytes(b'N')
                Path('katago/katago').write_bytes(b'P')
                with patch('builtins.print'):
                    for teil in range(1, 21):
                        m.messen(teil)
                self.assertEqual(len(set(aufrufe)), 264)
                intervall = b.intervall
                with patch.object(b, 'intervall', side_effect=lambda x, n: intervall(x, 10)):
                    self.assertTrue(b.erstellen(ziel))
                e = json.loads((ziel/'ergebnis.json').read_text())
                self.assertEqual(e['kontrolle']['Fuego']['anzahl'], 48)
                self.assertIn('enthält 0', (ziel/'bericht.md').read_text())
                with patch.dict(os.environ, GITHUB_SHA='anders'):
                    self.assertFalse(b.erstellen(ziel))
                    self.assertIn('Herkunft', (ziel/'bericht.md').read_text())
                m.datei(10, 'w').unlink()
                self.assertFalse(b.erstellen(ziel))
                self.assertIn('010-w', (ziel/'bericht.md').read_text())
                self.assertNotIn('haupt', json.loads((ziel/'ergebnis.json').read_text()))
            finally:
                os.chdir(alt)



if __name__ == '__main__':
    unittest.main()
