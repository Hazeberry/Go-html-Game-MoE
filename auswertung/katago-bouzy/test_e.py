# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Künstliche Daten und kurze Regelbeispiele ohne Archivlauf oder KataGo."""
from collections import Counter
import copy
import csv
import gzip
import io
import tarfile
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import felder
import lauf_e
import messung_e as mess
import plan
import statistik_e as stat
from plan import b, BLOECKE, ROLLEN

KO = ['A18', 'B18', 'B19', 'A17', 'C18', 'B16', 'T1', 'C17']


def fall(prefix, B, K, ort='g2-1'):
    return dict(block=1, ort=ort, g=ort[0], nr=2, t=len(prefix)+1,
                farbe='SW'[len(prefix) % 2], prefix=prefix, B=B, K=K, A=B)


def gewichte(z, karten, wb=0, wk=0):
    for x, w in [('B', wb), ('K', wk)]:
        g = sum(karten[x+'1']['z'])-sum(karten['S']['z'])
        z['w'+x] = w
        z['gz'+x] = 80*g
        z['tie'+x] = max(-1, min(1, g/20))
        z['x'+x] = (1-w)*(z['gz'+x]+z['tie'+x])
    z['d'] = z['xB']-z['xK']
    z['H'] = z['d'] > 0


def simuliert(cmd, fragen, gruppe):
    result = []
    for key, q in fragen.items():
        n = len(q['moves'])
        s = 2 if key.split('-')[-1].startswith('K') else 1
        zug = 'pass' if s == 1 else 'D4'
        result.append(dict(id=key, turnNumber=n, isDuringSearch=False, ownership=[s*.1]*361,
                           rootInfo=dict(currentPlayer='BW'[n % 2], visits=64, scoreLead=s),
                           moveInfos=[dict(order=1, move='A2'), dict(order=0, move=zug)]))
    return result[::-1]


def leer(key):
    return dict(key=key, gruppen={}, zeit={})


def tabelle():
    material, csvdaten = {}, {}
    for i, p in enumerate(BLOECKE):
        for g in 'gf':
            for n in (2*p-1, 2*p):
                f = 'W' if n % 2 else 'S'
                zeiten = b.zeiten(p, n)
                material[g, n] = dict(nr=n, wirFarbe=f, zeiten=zeiten, zuege=['D5']*200)
                for j, t in enumerate(zeiten):
                    index = i+24*(j+5*(n % 2))
                    ort = f'{g}{n}-{t}'
                    h, plus, null = (114,65,24) if g == 'g' else (121,90,6)
                    d = 1 if index < plus else 0 if index < plus+null else -1
                    for art in ('hw' if i < 3 else 'h'):
                        csvdaten[p,art,ort] = dict(g=g, nr=n, t=t, farbe=f, A='D5', ort=ort,
                            grund='außerhalb', r=33 if index < h else 32, haupt=str(index < h),
                            B='A19', K='T1', xB_Gebiet=d, xK_Gebiet=0, d_Gebiet=d)
    return csvdaten, material


class TestE(unittest.TestCase):
    def test_historie(self):
        z = fall(KO, 'B17', 'D5')
        bilder = plan.historisch({'ko':z | dict(RB='pass', RK='C3')})['ko']
        gewichte(z, bilder, .8, 1)
        plan.kartenpruefung(z | dict(RB='pass', RK='C3'), bilder, True)
        self.assertEqual(bilder['B1'], bilder['B2'])
        self.assertEqual(felder.zugdaten(z | dict(RB='pass', RK='C3'), bilder)['B1']['geschlagen'], ['B18'])
        with self.assertRaisesRegex(ValueError, 'Illegal'):
            plan.historisch({'ko':z | dict(RB='B18')})
        with self.assertRaisesRegex(ValueError, 'Superko'):
            b.a.nachspielen(KO+['B17','B18'], 'ko')
        with self.assertRaisesRegex(ValueError, 'gz'):
            plan.kartenpruefung(z | dict(RB='pass', RK='C3', gzK=123.4), bilder, True)

    def test_anfragen(self):
        daten = {'f1-2':fall(['D16'], 'A19', 'T1', 'f1-2'), 'g2-1':fall([], 'A19', 'T1')}
        for ort, bilder in plan.historisch(daten).items():
            gewichte(daten[ort], bilder)
        roh = leer('1-h')
        with patch.object(mess, 'katago', simuliert):
            x = mess.durchgang(daten, roh, ['test'])
        self.assertEqual(list(roh['gruppen']), list(ROLLEN))
        self.assertEqual(x, mess.durchgang(daten, roh))
        self.assertEqual(x['f1-2']['scoreB2'], -1)
        self.assertEqual(x['f1-2']['besitzK1'][0], -.2)
        self.assertEqual(x['g2-1']['scoreK1'], 2)
        for rolle, zug in [('B2', 'pass'), ('K2', 'D4')]:
            qs = list(roh['gruppen'][rolle]['fragen'].values())
            self.assertEqual(qs[0]['moves'][-1], ['W',zug])
            self.assertEqual(qs[1]['moves'][-1], ['B',zug])
            self.assertTrue(qs[0]['includeOwnership'])
            self.assertEqual(qs[0]['maxVisits'], 64)
        for feld, wert in [('turnNumber', 999), ('id', 'fremd'), ('ownership', [0]*360),
                           ('ownership', [float('nan')]*361), ('warning', 'test'), ('isDuringSearch', True),
                           ('moveInfos', [dict(order=0, move='A1')]*2)]:
            kaputt = copy.deepcopy(roh)
            kaputt['gruppen']['B1']['roh'][0][feld] = wert
            with self.assertRaises(ValueError, msg=feld):
                mess.durchgang(daten, kaputt)
        for weg in (True,False):
            kaputt = copy.deepcopy(roh)
            liste = kaputt['gruppen']['B1']['roh']
            if weg:
                liste.pop()
            else:
                liste.append(liste[0])
            with self.assertRaises(ValueError):
                mess.durchgang(daten, kaputt)
        kopie = copy.deepcopy(roh)
        next(iter(kopie['gruppen']['K2']['fragen'].values()))['moves'][-1][1] = 'pass'
        with self.assertRaisesRegex(ValueError, 'Anfragen'):
            mess.durchgang(daten, kopie)
        roh['karten']['g2-1']['B2']['z'][0] = -1
        with self.assertRaisesRegex(ValueError, 'Bouzy'):
            mess.durchgang(daten, roh)

    def test_gebiet(self):
        self.assertEqual(Counter(felder.LAGE), dict(Ecke=36, Rand=156, Innenraum=169))
        self.assertEqual([b.index(x) for x in ('A19','T19','A1','T1')], [0,18,342,360])
        z = {'besitz'+r: [0]*361 for r in ROLLEN}
        bilder = {r:dict(brett=[0]*361, z=[0]*361) for r in ('S',*ROLLEN)}
        bilder['S']['z'][0:3] = [1,1,-1]
        bilder['B1']['z'][0:4] = [1,1,1,1]
        bilder['B2']['z'][0:4] = [0,1,-1,1]
        bilder['K2']['z'][0:2] = [1,1]
        bilder['B1']['brett'][2] = 1
        z['besitzK2'][1] = .75
        a = felder.feldwerte(z, bilder, False)
        self.assertEqual(a['Ecke']['BfremdFremd'],1)
        self.assertEqual(a['Brett']['Bneu'],2)
        self.assertEqual(a['Brett']['Bverloren'],1)
        self.assertEqual(a['Brett']['Sicherung2'],1)
        self.assertEqual(a['Brett']['eigenDiff2'],.75)
        self.assertEqual(felder.feldwerte(z, bilder, True)['Brett']['Bverloren'],0)
        t = felder.zusammen([dict(felder=dict(alle=a, leer=a))])
        self.assertEqual(t['alle']['Brett']['jeFeld']['BVerlustanteil']['anteil'],.5)
        self.assertIsNone(t['alle']['Brett']['jeFeld']['KVerlustanteil']['anteil'])

    def test_regel(self):
        f = dict(H=True, D1=8, E=5, P1=2.5)
        self.assertTrue(stat.bedingungen(f)['treffer'])
        for k in f:
            self.assertFalse(stat.bedingungen(f | {k:0})['treffer'])
        for args in [(.5,.7,.7),(.1,.5,.1),(.6,.9,.5),(.1,.3,.8)]:
            self.assertEqual(stat.urteil(*args),'offen')
        self.assertEqual(stat.urteil(.51,1,.6),'überwiegend')
        self.assertEqual(stat.urteil(0,.49,.3),'in der Minderheit')
        e = dict(anteil=1, bloecke={str(p):dict(n=int(i==0),treffer=int(i==0))
                                   for i,p in enumerate(BLOECKE)})
        self.assertEqual(stat.band([e],100),1)
        self.assertGreater(e['leereZiehungen'],0)

    def test_auswahl(self):
        csvdaten, material = tabelle()
        self.assertEqual(len(csvdaten),540)
        daten = plan.auswahl(csvdaten.copy(), material)
        selbst = plan.aufteilung(daten)
        self.assertEqual(selbst['probe'],BLOECKE[0])
        self.assertEqual(selbst['kontrollen'],BLOECKE[:3])
        self.assertEqual(selbst['anfragenHaupt'],940)
        p = BLOECKE[0]
        for z in daten[p].values():
            if z['g']=='g':
                z['H']=False
        self.assertEqual(plan.aufteilung(daten)['kontrollen'],BLOECKE[:4])
        del csvdaten[next(k for k in csvdaten if k[1]=='w')]
        with self.assertRaisesRegex(ValueError,'CSV'):
            plan.auswahl(csvdaten, material)

    def test_verbindung(self):
        z = fall([], 'Q19', 'B1')
        vor = list(range(32))+[b.index(z['K'])]
        z['r'] = 33
        spur = dict(vor=vor, nach=vor, legal=vor, brett=[0]*361)
        ks = [dict(i=i, score=-i, karte=[0,0,0], gz=80, roh=dict(tie=.05)) for i in vor]
        spiel = dict(replay=dict(messung={'1':spur}), messung={'1':dict(kandidaten=ks)})
        z.update(xB=80.05, xK=80.05, d=0)
        plan.verbinden(z, spiel)
        self.assertEqual(z['gzK'],80)
        with self.assertRaisesRegex(ValueError, 'Ränge'):
            plan.verbinden(z | dict(B='A19'), spiel)

    def test_dateiformate(self):
        # Stufe D schreibt eine CSV mit booleschen Werten und gepackte JSON-Blöcke.
        csvdaten, material = tabelle()
        with tempfile.TemporaryDirectory() as tmp, patch.object(plan, 'QUELLE', Path(tmp)):
            basis = Path(tmp)
            meta = dict(plan.LAUF_D, gueltig=True, quelleB=dict(stand=b.STAND))
            (basis/'ergebnis.json').write_text(json.dumps(meta))
            with (basis/'faelle.csv').open('w', encoding='utf8', newline='') as f:
                keys = ['block', 'art', *next(iter(csvdaten.values()))]
                w = csv.DictWriter(f, fieldnames=keys)
                w.writeheader()
                for (p, art, _), v in csvdaten.items():
                    w.writerow(dict(v, block=p, art=art))
            p = BLOECKE[0]
            raw = dict(plan.LAUF_D, block=p, partien={'g361': {}})
            with tarfile.open(basis/'rohdaten.tar', 'w') as tar:
                buf = gzip.compress(json.dumps(raw).encode())
                info = tarfile.TarInfo(f'roh/{p}.json.gz')
                info.size = len(buf)
                tar.addfile(info, io.BytesIO(buf))
            sha = {k: b.a.sha((basis/k).read_bytes()) for k in plan.SHA}
            with patch.object(plan, 'SHA', sha), patch.object(b, 'archiv', return_value=material):
                self.assertEqual(len(plan.laden()), 24)
                self.assertEqual(plan.rohblock(p), raw['partien'])
                (basis/'faelle.csv').write_text('kaputt')
                with self.assertRaisesRegex(ValueError, 'Prüfsumme'):
                    plan.laden()

    def test_ersatz(self):
        daten = plan.auswahl(*tabelle())
        original, wieder = [], []
        for p, block in daten.items():
            for z in block.values():
                z.update(RB='pass', RK='pass', D1=8, D2=3, E=5, P1=2.5, P2=2,
                         gB1=8, gK1=0, gB2=3, gK2=0, felder={m: {} for m in felder.MENGEN},
                         zuege={'B1': dict(lage='Ecke'), 'K1': dict(lage='Rand')})
                z.update(stat.bedingungen(z))
                original.append(z)
                if p in BLOECKE[:3]:
                    w = z | dict(RB='D4', P1=0)
                    wieder.append(w | stat.bedingungen(w))
        with patch.object(felder, 'zusammen', return_value={}):
            e = stat.gegner(original, wieder, 'g')
        self.assertEqual(e['treffer'],65)
        self.assertEqual(e['kombinationen']['111']['n'],65)
        self.assertEqual(e['ersatz']['n'],65)
        self.assertEqual(e['ersatz']['treffer'],65-e['kontrolleH']['n'])
        self.assertEqual(e['kontrolleH']['treffer'], e['kontrolleH']['n'])
        self.assertEqual(e['kontrolle']['antwortB'],e['kontrolle']['n'])
        self.assertEqual(e['kontrolle']['abweichung']['P1']['mittel'],2.5)

    def test_gesamt(self):
        # Künstlicher Bestand mit den festgelegten Zählwerten, kurze Brettfolgen.
        daten = plan.auswahl(*tabelle())
        teilung = plan.aufteilung(daten)
        for block in daten.values():
            for z in block.values():
                z['prefix'] = [] if z['farbe'] == 'S' else ['K10']
                z['t'] = len(z['prefix'])+1
        einzel = {str(i): fall(prefix,'A19','T1') | dict(RB='pass', RK='D4')
                  for i,prefix in enumerate(([],['K10']))}
        basis = plan.historisch(einzel)

        def karten(stellen):
            return {k: {r: v for r,v in basis[str(len(z['prefix']))].items()
                        if not r.endswith('2') or 'RB' in z} for k,z in stellen.items()}

        for block in daten.values():
            for ort, z in block.items():
                gewichte(z, karten(block)[ort], int(z['d'] < 0), int(z['H']))

        env = dict(GITHUB_RUN_ID='1', GITHUB_RUN_ATTEMPT='1', GITHUB_SHA='abc', GITHUB_JOB='analyse',
                   RUNNER_NAME='test', EINRICHTUNG='8', ANALYSE='success', DOWNLOAD='success')
        with tempfile.TemporaryDirectory() as tmp, patch.dict(os.environ,env), \
                patch.object(plan,'laden',return_value=daten), patch.object(plan,'block',lambda d,p:d[p]), \
                patch.object(plan,'historisch',karten), patch.object(mess,'katago',simuliert), \
                patch.object(plan.stufe_b,'befehl',return_value=['test']):
            ziel = Path(tmp)/'ergebnisse'
            for modus in ('zeitprobe','hauptlauf'):
                os.environ['MODUS'] = modus
                with patch.object(lauf_e,'ROH',Path(tmp)/modus):
                    for p in lauf_e.jobs(modus,teilung):
                        lauf_e.erheben('probe' if modus=='zeitprobe' else str(p))
                    self.assertTrue(lauf_e.sichern(ziel), (ziel/'bericht.md').read_text())
                    e = json.loads((ziel/'ergebnis.json').read_text())
                    if modus == 'zeitprobe':
                        self.assertNotIn('gegner',e)
                        self.assertNotIn('treffer',json.dumps(e))
                        self.assertGreater(e['jobstunden'],0)
                        self.assertFalse((ziel/'faelle.csv').exists())
                        continue
                    self.assertEqual(e['gegner']['g']['n'],65)
                    self.assertEqual(e['gegner']['f']['n'],90)
                    self.assertEqual(e['ziehungen'],10000)
                    self.assertEqual(e['gemeinsam'],'in der Minderheit')
                    self.assertEqual(e['gegner']['g']['ersatz']['n'],65)
                    self.assertIn('## g', (ziel/'beispiele.md').read_text())
                    with (ziel/'faelle.csv').open() as f:
                        zeilen = list(csv.DictReader(f))
                    self.assertEqual(sum(z['art']=='h' for z in zeilen),235)
                    self.assertEqual(sum(z['art']=='w' for z in zeilen)*4,teilung['anfragenKontrolle'])
                    pfad = lauf_e.ROH/f'{BLOECKE[0]}-w.json.gz'
                    roh = lauf_e.lesen(pfad)
                    roh['umgebung']['runner'] = 'falsch'
                    plan.stufe_b.schreiben(pfad,roh)
                    self.assertFalse(lauf_e.sichern(ziel))
                    self.assertIn('anderer Job', (ziel/'bericht.md').read_text())
                    pfad.unlink()
                    self.assertFalse(lauf_e.sichern(ziel))
                    self.assertIn('KEIN URTEIL',(ziel/'bericht.md').read_text())
                    self.assertFalse((ziel/'faelle.csv').exists())

    def test_workflow(self):
        wf = Path('.github/workflows/katago-bouzy.yml').read_text()
        self.assertIn('workflow_dispatch:',wf)
        self.assertNotIn('push:',wf)
        self.assertEqual(wf.count("github.ref == 'refs/heads/main'"),2)
        self.assertIn('default: zeitprobe',wf)
        self.assertIn(json.dumps(BLOECKE,separators=(',',':')),wf)
        self.assertIn('fetch-depth: 0',wf)
        self.assertLess(wf.index('git push'),wf.index('exit 1'))
        self.assertIn(plan.b.a.PROGRAMM,wf)
        self.assertIn(plan.b.a.NETZ,wf)


if __name__ == '__main__':
    unittest.main()
