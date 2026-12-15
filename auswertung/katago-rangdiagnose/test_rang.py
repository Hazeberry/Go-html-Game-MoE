# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Ausschließlich künstliche Eingaben, einschließlich eines Archivs aus 27 Blöcken."""
import copy
import csv
import gzip
import io
import json
import os
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

import archiv as a
import auswertung_c as c
import ranglauf as lauf
from archiv import b
import auswertung_b


def netzliste(vor, breite, top):
    # Direkte Listenregel von e40d82e mit bekannter Netzreihenfolge.
    kopf = vor[:breite]
    fehlt = [i for i in top if i not in kopf]
    if not fehlt:
        return list(vor)
    rest = [i for i in reversed(vor[breite:]) if i not in fehlt]
    return kopf[:-len(fehlt)]+fehlt+kopf[-len(fehlt):]+rest


def spur(i):
    vor = [i]+list(range(36))
    nach = netzliste(vor, 16, [35, 2, 0, 1])
    return dict(legal=vor+[36], vor=vor, nach=nach, netz=True,
                start=[[x, 1/16, 0, 0] for x in nach[:16]],
                ende=[[x, 120 if x == i else 0, 0] for x in nach[:16]])


def musterblock(p, art):
    # Zwei getrennte Gebiete, die ersten 37 Punkte bleiben frei.
    zuege = [b.gtp(i) for j in range(100) for i in (38+j, 360-j)]
    auswahl, replay, stellen, vorschlag, gruppen = {}, {}, {}, {}, {}
    key = f'{p}-{art}'
    for g in 'gf':
        # Auswahlgrund unabhängig vom Werkzeug fest vorgeben.
        typen = ([0]*15+[1]*55+[36]*8+[14]*3+[15]*159 if g == 'g' else
                 [0]*25+[1]*48+[36]*6+[14]*4+[31]*157)
        for nr in (2*p-1, 2*p):
            name = g+str(nr)
            farbe = 'W' if nr % 2 else 'S'
            zeiten = b.zeiten(p, nr)
            auswahl[name] = dict(nr=nr, seed=22600000+nr, wirFarbe=farbe, zuege=zuege,
                                 ki=dict(mctsFixedSims=120, resignEnabled=0), zeiten=zeiten)
            prot = [[t, z] for t, z in enumerate(zuege, 1) if t % 2 != nr % 2]
            messung = {}
            replay[name] = dict(stand=b.STAND, sha=b.QUELLEN, zuege=prot, messung=messung)
            for j, t in enumerate(zeiten):
                ort = f'{name}-{t}'
                zug = zuege[t-1]
                s = messung[str(t)] = spur(b.index(zug))
                stellen[ort] = dict(g=g, nr=nr, t=t, farbe=farbe, A=zug, prefix=zuege[:t-1],
                                     spur=s, kinder=b.wurzel(s, zug, ort))
                nummer = b.BLOECKE.index(p) + 24*(j + (5 if nr % 2 == 0 else 0))
                i = typen[nummer]
                if art == 'w' and p == 181:
                    i = {0: 15, 96: 1, 120: 31 if g == 'g' else 15}.get(nummer, i)
                vorschlag[f'{key}-{ort}-v'] = b.gtp(i) if i else zug

    def analyse(rolle, fragen):
        roh = []
        for id_, q in reversed(fragen.items()):
            n = len(q['moves'])
            wert = (3 if n % 2 else -3) if rolle == 'K' else 0
            info = dict(currentPlayer='BW'[n % 2], visits=64, scoreLead=wert)
            roh.append(dict(id=id_, turnNumber=n, rootInfo=info,
                            moveInfos=[dict(order=1, move='D4'), dict(order=0, move=vorschlag.get(id_, 'pass'))]))
        gruppen[rolle] = dict(fragen=fragen, roh=roh)
        return roh

    faelle = b.vergleichen(stellen, key, analyse)
    kopf = dict(**a.HERKUNFT, block=p, art=art, auswahl=auswahl)
    return dict(kopf=kopf, replay=replay, gruppen=gruppen), faelle


def musterarchiv(pfad):
    bloecke = {}
    with tarfile.open(pfad/'rohdaten.tar', 'w') as tar:
        for p, art in a.PLAN:
            daten, bloecke[p, art] = musterblock(p, art)
            raw = gzip.compress(json.dumps(daten).encode(), compresslevel=1)
            info = tarfile.TarInfo(f'roh/{p}-{art}.json.gz')
            info.size = len(raw)
            tar.addfile(info, io.BytesIO(raw))
    e = dict(**a.HERKUNFT, gueltig=True,
             gegner={name: auswertung_b.auswerten(bloecke, g, 30) for g, name in a.GEGNER.items()},
             faelle={f'{p}-{art}': v for (p, art), v in bloecke.items()})
    (pfad/'ergebnis.json').write_text(json.dumps(e))
    return {name: b.a.sha((pfad/name).read_bytes()) for name in a.SHA}


class Rang(unittest.TestCase):
    def test_breite(self):
        for laenge in [17, 24, 25, 32, 33, 99]:
            vor = list(range(laenge))
            for top in ([], [3, 5, 6, 8], [laenge-1, 1, 16, 3], list(reversed(vor[-4:]))):
                kinder = netzliste(vor, 16, top)[:16]
                for breite in (16, 24, 32):
                    direkt = netzliste(vor, breite, top)[:breite]
                    self.assertEqual(a.kopf(vor, kinder, breite), direkt)
                    for i in vor[16:]:
                        if i not in kinder and breite != 16:
                            self.assertEqual(a.aufnahme(vor, kinder, i, i+1)[f'bei{breite}'], i in direkt)
        with self.assertRaisesRegex(ValueError, 'Rang'):
            a.aufnahme(vor, kinder, 27, 27)

    def test_index_und_auswahl(self):
        self.assertEqual([b.index(z) for z in ('H19', 'J19', 'T1')], [7, 8, 360])
        with self.assertRaises(ValueError):
            b.index('I19')
        s = spur(80)
        for i, grund in [(14, 'durch Netz heraus'), (15, 'außerhalb'), (36, 'nicht gelistet'), (35, None)]:
            x = a.zuordnung(s, b.gtp(80), b.gtp(i), 'Test')
            self.assertEqual(x['grund'], grund)
        for feld in ('vor', 'nach', 'legal', 'start', 'ende'):
            defekt = copy.deepcopy(s)
            defekt[feld][1] = defekt[feld][0]
            with self.assertRaises(ValueError):
                a.zuordnung(defekt, b.gtp(80), 'H19', 'Test')
        with self.assertRaises(ValueError):
            a.zuordnung(dict(s, netz=False), b.gtp(80), 'H19', 'Test')
        falsch = copy.deepcopy(s)
        falsch['vor'][0:2] = falsch['vor'][1::-1]
        with self.assertRaisesRegex(ValueError, 'Kopf'):
            a.zuordnung(falsch, b.gtp(80), 'H19', 'Test')

    def test_grenzen(self):
        raenge = [17, 24, 25, 32, 33, 64, 65, 128, 129]
        daten = [dict(block=1, nr=1, r=r, L=129, bei24=r < 24, bei32=r < 32, delta=d,
                      grund='außerhalb') for r, d in zip(raenge, [0, -4, 1, 1, 2, 3, 4, 5, 6])]
        x = c.verteilung(daten)
        self.assertEqual([g['n'] for g in x['gruppen'].values()], [2, 2, 2, 2, 1])
        self.assertEqual([g['n'] for g in x['kumulativ'].values()], [2, 4, 6])
        self.assertEqual(x['quartile']['r'], [25, 33, 65])
        self.assertEqual(c.quartile([2, 6]), [3, 4, 5])
        self.assertEqual(x['breiten']['32']['trotzRangDraussen'], 1)
        self.assertEqual(x['gruppen']['17–24']['beitrag'], -4/240)
        self.assertEqual(x['gruppen']['17–24']['null'], 1)
        self.assertEqual(x['gruppen']['17–24']['negativ'], 1)
        leer = c.statistik([], 159)
        self.assertIsNone(leer['mittel'])
        self.assertIsNone(leer['median'])
        self.assertEqual(leer['beitrag'], 0)
        self.assertEqual(c.vergleich([dict(grund=None)]*10, 10)['D'], 0)
        with self.assertRaisesRegex(ValueError, 'Nenner'):
            c.vergleich(daten, 240)

    def test_prioritaet(self):
        for x, y, soll in [(3, 2, c.NAH), (1, 3, c.FERN), (0, 0, 'offen'), (-1, -3, 'offen')]:
            werte = {c.NAH: x, c.FERN: y, 'D': x-y}
            ki = {k: dict(unten=v, oben=v) for k, v in werte.items()}
            self.assertEqual(c.prioritaet(ki, werte, werte)[0], soll)
            for feld in ('D', c.NAH if x > y else c.FERN):
                neu = werte | {feld: 0}
                self.assertEqual(c.prioritaet(ki, werte, neu)[0], 'offen')
                grenze = ki | {feld: dict(unten=0, oben=0)}
                self.assertEqual(c.prioritaet(grenze, werte, werte)[0], 'offen')

    def test_beschaedigt(self):
        with self.assertRaisesRegex(ValueError, 'Doppelter'):
            a.lesen('{"x":{"a":1,"a":1}}')
        for wert in ['NaN', 'Infinity', '1e1000']:
            with self.assertRaisesRegex(ValueError, 'endliche Zahl'):
                a.lesen(wert)
        block, faelle = musterblock(181, 'h')
        for feld in ('delta', 'farbe', 'grund', 'klasse', 'A', 'K', 'nr', 't'):
            x = copy.deepcopy(faelle)
            f = next(z for z in x.values() if z['farbe'] == 'W' and z.get('grund') == 'außerhalb')
            f[feld] = -f[feld] if feld == 'delta' else 'falsch'
            with self.assertRaises(ValueError):
                a.block(block, x, 181, 'h')
        for fehler in ('fehlt', 'doppelt', 'order', 'frage', 'wert', 'herkunft'):
            x = copy.deepcopy(block)
            roh = x['gruppen']['v']['roh']
            if fehler == 'fehlt':
                roh.pop()
            elif fehler == 'doppelt':
                roh.append(roh[0])
            elif fehler == 'order':
                roh[0]['moveInfos'][0]['order'] = 0
            elif fehler == 'frage':
                x['gruppen']['A']['fragen'].popitem()
            elif fehler == 'wert':
                x['gruppen']['K']['roh'][0]['rootInfo']['scoreLead'] *= -1
            else:
                x['kopf']['lauf'] = 'falsch'
            with self.assertRaises(ValueError, msg=fehler):
                a.block(x, faelle, 181, 'h')

    def test_gesamt(self):
        env = dict(GITHUB_SHA='abc', GITHUB_RUN_ID='1', GITHUB_RUN_ATTEMPT='2')
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ, env):
            pfad = Path(tmp)
            ziel = pfad/'ausgabe'
            with patch.object(a, 'SHA', musterarchiv(pfad)):
                ok = lauf.sichern(pfad, ziel)
                e = json.loads((ziel/'ergebnis.json').read_text())
                self.assertTrue(ok, e.get('grund'))
                self.assertEqual(e['gemeinsam'], 'offen')
                for name, n, vorrang in [('GNU Go', 159, c.NAH), ('Fuego', 157, c.FERN)]:
                    g = e['gegner'][name]
                    self.assertEqual(g['n'], n)
                    self.assertEqual(g['prioritaet'], vorrang)
                    self.assertAlmostEqual(g['intervalle'][vorrang]['mittel'], 3*n/240)
                    k = g['kontrolle']
                    self.assertEqual((k['eintritte'], k['austritte'], k['wechsel']), (1, 1, 1))
                    self.assertAlmostEqual(k['werte'][vorrang], 3*(n-(1 if name == 'GNU Go' else 2))/240)
                with (ziel/'faelle.csv').open() as f:
                    daten = list(csv.DictReader(f))
                self.assertEqual(len(daten), 540)
                self.assertEqual(sum(z['art'] == 'w' for z in daten), 60)
                self.assertEqual(sum(z['art'] == 'h' and z['grund'] == 'außerhalb' for z in daten), 316)
                self.assertIn('Trotz passendem Rang', (ziel/'bericht.md').read_text())
                (pfad/'rohdaten.tar').write_bytes(b'kaputt')
                self.assertFalse(lauf.sichern(pfad, ziel))
                self.assertFalse((ziel/'faelle.csv').exists())
                self.assertIn('KEIN URTEIL', (ziel/'bericht.md').read_text())
                self.assertIn('Prüfsumme', json.loads((ziel/'ergebnis.json').read_text())['grund'])

    def test_fehler_im_archiv(self):
        with tempfile.TemporaryDirectory() as tmp:
            pfad = Path(tmp)
            summen = musterarchiv(pfad)
            with patch.object(a, 'SHA', summen):
                quelle = pfad/'ergebnis.json'
                original = json.loads(quelle.read_text())
                for feld in ['n', 'delta', 'schluessel']:
                    e = copy.deepcopy(original)
                    if feld == 'n':
                        e['gegner']['GNU Go']['n'] += 1
                    elif feld == 'delta':
                        e['gegner']['Fuego']['kontrolle']['ersetzt']['Fehlt'] += .1
                    else:
                        del e['faelle']['181-h']
                    quelle.write_text(json.dumps(e))
                    summen[quelle.name] = b.a.sha(quelle.read_bytes())
                    with self.assertRaisesRegex(ValueError, 'Nenner|ersetzt|181-h'):
                        c.auswerten(*a.laden(pfad, {}))
                quelle.write_text(json.dumps(original))
                summen[quelle.name] = b.a.sha(quelle.read_bytes())
                roh = pfad/'rohdaten.tar'
                with tarfile.open(roh, 'a') as tar:
                    tar.addfile(tarfile.TarInfo('roh/181-w.json.gz'))
                summen[roh.name] = b.a.sha(roh.read_bytes())
                with self.assertRaisesRegex(ValueError, 'Doppelter'):
                    a.laden(pfad, {})

    def test_workflow(self):
        wf = Path('.github/workflows/katago-rangdiagnose.yml').read_text()
        self.assertIn('workflow_dispatch:', wf)
        self.assertIn("github.ref == 'refs/heads/main'", wf)
        self.assertNotIn('push:', wf)
        self.assertIn('|| status=$?', wf)
        self.assertLess(wf.index('git push'), wf.index('exit 1'))
        self.assertIn('-versuch$GITHUB_RUN_ATTEMPT', wf)


if __name__ == '__main__':
    unittest.main()
