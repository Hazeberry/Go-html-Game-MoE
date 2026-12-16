# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe E §§2–4. Auswahl und unabhängige Prüfung der Karten."""
import csv
import gzip
import json
from pathlib import Path
import subprocess
import sys
import tarfile

HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parent/'katago-rangdiagnose'))
import archiv as c
from archiv import b, BLOECKE, pruefe, zahl, gleich
import lauf as stufe_b

QUELLE = Path('docs/daten/katago-zugzerlegung/lauf1')
SHA = {'faelle.csv': '46215a36fb54a576b68944ca84c70d9e6ffb2414f643ed0a446e0004f4986396',
       'ergebnis.json': '932fd8afe4ef645c5694856a591f9e0fe02e5b6c94d9190399833a818b42a884',
       'rohdaten.tar': '50773cca46dac039a210038bdb677686d4f739d9bc67bd78c6e46beaa5199303'}
LAUF_D = dict(commit='d5fefa82be859552e8f1435c9511da68cd4d5ea3', lauf='49738074111', versuch=1)
ROLLEN = ('B1', 'K1', 'B2', 'K2')


def dateien():
    for name, sha in SHA.items():
        pruefe(b.a.sha((QUELLE/name).read_bytes()) == sha, f'Prüfsumme {name}')
    e = c.lesen((QUELLE/'ergebnis.json').read_bytes())
    pruefe(e['gueltig'] is True and e['quelleB']['stand'] == b.STAND
           and all(e[k] == v for k, v in LAUF_D.items()), 'Herkunft Stufe D')
    with (QUELLE/'faelle.csv').open(encoding='utf8', newline='') as f:
        zeilen = csv.DictReader(f, strict=True)
        return c.eindeutig(((int(z['block']), z['art'], z['ort']), z) for z in zeilen)


def auswahl(tabelle, material):
    plan = {p: {} for p in BLOECKE}
    for p in BLOECKE:
        for name, spiel in b.auswahl(material, p).items():
            for t in spiel['zeiten']:
                ort = f'{name}-{t}'
                for art in ('hw' if p in c.KONTROLLEN else 'h'):
                    key = (p, art, ort)
                    z = tabelle.pop(key, None)
                    pruefe(z and z['g'] == name[0] and int(z['nr']) == spiel['nr'] and int(z['t']) == t
                           and z['farbe'] == spiel['wirFarbe'] and z['A'] == spiel['zuege'][t-1], f'CSV {key}')
                    haupt = z['grund'] == 'außerhalb' and int(z['r']) >= 33
                    pruefe(str(haupt) == z['haupt'], f'Auswahl {key}')
                    if art != 'h' or not haupt:
                        continue
                    d = float(z['d_Gebiet'])
                    pruefe(zahl(d) and z['B'] != z['K'] and 'pass' not in (z['B'], z['K']), f'Züge {key}')
                    plan[p][ort] = dict(block=p, ort=ort, g=name[0], nr=spiel['nr'], t=t, farbe=z['farbe'],
                                        prefix=spiel['zuege'][:t-1], A=z['A'], B=z['B'], K=z['K'], r=int(z['r']),
                                        H=d > 0, d=d, xB=float(z['xB_Gebiet']), xK=float(z['xK_Gebiet']))
    pruefe(not tabelle, f'Überzählige Schlüssel {list(tabelle)[:5]}')
    for g, soll in [('g', (65, 24, 25)), ('f', (90, 6, 25))]:
        d = [z['d'] for block in plan.values() for z in block.values() if z['g'] == g]
        pruefe((sum(v > 0 for v in d), d.count(0), sum(v < 0 for v in d)) == soll, f'Umfang {g}')
    return plan


def laden():
    tabelle = dateien()
    return auswahl(tabelle, b.archiv())


def aufteilung(plan):
    kontrollen = set()
    for g in 'gf':
        mit_h = [p for p in BLOECKE if any(z['H'] and z['g'] == g for z in plan[p].values())]
        pruefe(len(mit_h) >= 3, f'Kontrollblöcke {g}')
        kontrollen.update(mit_h[:3])
    probe = max(BLOECKE, key=lambda p: len(plan[p]))
    return dict(probe=probe, kontrollen=[p for p in BLOECKE if p in kontrollen],
                proBlock={str(p): len(plan[p]) for p in BLOECKE},
                anfragenProbe=8*len(plan[probe]), anfragenHaupt=4*sum(map(len, plan.values())),
                anfragenKontrolle=4*sum(len(plan[p]) for p in kontrollen))


def rohblock(p):
    with tarfile.open(QUELLE/'rohdaten.tar', 'r:') as tar:
        with tar.extractfile(f'roh/{p}.json.gz') as f:
            daten = c.lesen(gzip.decompress(f.read()))
    pruefe(daten['block'] == p and all(daten[k] == v for k, v in LAUF_D.items()), f'Herkunft Block {p}')
    return daten['partien']


def verbinden(z, spiel):
    t = str(z['t'])
    spur = spiel['replay']['messung'][t]
    m = spiel['messung'][t]
    vor = spur['vor']
    i, j = b.index(z['B']), b.index(z['K'])
    pruefe(vor[15] == i and vor.index(j)+1 == z['r'] and j not in spur['nach'][:16]
           and {i, j} <= set(spur['legal']), 'Ränge')
    pruefe(list(b.a.nachspielen(z['prefix'], z['ort'])) == spur['brett'], 'Ausgangsbrett')
    kandidaten = c.eindeutig((x['i'], x) for x in m['kandidaten'])
    pruefe(sorted(kandidaten, key=lambda k: kandidaten[k]['score'], reverse=True) == vor, 'Reihenfolge')
    for x, idx in [('B', i), ('K', j)]:
        k = kandidaten[idx]
        eigen, fremd, w = k['karte']
        pruefe(w == max(eigen, fremd)/100 and 0 <= w <= 1, 'Krisengewicht')
        z['w'+x], z['gz'+x], z['tie'+x] = w, k['gz'], k['roh']['tie']
    gleich(z['xB']-z['xK'], z['d'], 'Gebietsdifferenz')


def block(plan, p):
    roh = rohblock(p)
    daten = {}
    for ort, fall in plan[p].items():
        z = fall.copy()
        try:
            verbinden(z, roh[ort.split('-')[0]])
        except Exception as exc:
            raise ValueError(f'{p} {ort} {exc}') from exc
        daten[ort] = z
    return daten


def historisch(stellen):
    proc = subprocess.run(['node', HIER/'karten.js'], text=True, capture_output=True,
                          input=json.dumps(stellen), timeout=180)
    pruefe(proc.returncode == 0, proc.stderr[:1500] or 'Kartenprozess fehlgeschlagen')
    return c.lesen(proc.stdout)


def bouzy(brett, faktor):
    # §8. Vollständige Neuberechnung, nur aus der jeweils vorigen Ebene.
    v = [(0, 128, -128)[stein] for stein in brett]
    for k in range(26):
        neu = []
        for i, wert in enumerate(v):
            pos = neg = 0
            nb = b.a.NACHBARN[i]
            for j in nb:
                pos += v[j] > 0
                neg += v[j] < 0
            if k < 5:
                if wert >= 0 and not neg:
                    wert += pos
                elif wert <= 0 and not pos:
                    wert -= neg
            elif wert > 0:
                wert = max(0, wert - (len(nb)-pos))
            elif wert < 0:
                wert = min(0, wert + (len(nb)-neg))
            neu.append(wert)
        if v == neu and k >= 5:
            break
        v = neu
    return [faktor*((x > 0)-(x < 0)) for x in v]


def kartenpruefung(z, bilder, gegenprobe):
    f = 1 if z['farbe'] == 'S' else -1
    soll = {'S': z['prefix']}
    for x in 'BK':
        soll[x+'1'] = z['prefix']+[z[x]]
        if 'R'+x in z:
            soll[x+'2'] = soll[x+'1']+[z['R'+x]]
    c.schluessel(bilder, soll, 'Bilder')
    for rolle, zuege in soll.items():
        brett = b.a.nachspielen(zuege, z['ort']+' '+rolle)
        bild = bilder[rolle]
        pruefe(bild['brett'] == list(brett) and len(bild['z']) == 361
               and all(type(v) is int and v in (-1, 0, 1) for v in bild['z']), f'Brett oder Karte {rolle}')
        if gegenprobe:
            pruefe(bild['z'] == bouzy(brett, f), f'Bouzy {rolle}')
    for x in 'BK':
        g = sum(bilder[x+'1']['z'])-sum(bilder['S']['z'])
        gleich(80*g, z['gz'+x], 'gz '+x)
        gleich(max(-1, min(1, g/20)), z['tie'+x], 'tie '+x)
        gleich((1-z['w'+x])*(80*g+z['tie'+x]), z['x'+x], 'Gebiet '+x)
