# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Eingaben, Regelprüfung und KataGo-Prozesse für die Gebietsdiagnose."""
import gzip
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import sys
import time

ZEITEN = (80, 100, 120, 160, 200)
CFG = Path('auswertung/k3-katago.cfg')
SHA = {
    'g': '07513291511199d98b2574496c9ace176321cc5ff928b69545dcad8b4b19157b',
    'f': 'aa988bd338b792b805c8998439e2c204e60541a6557f1b1dad1b63ba214d44df',
    'pg': '15e972a42c7dfcbf018b07445f6b530aed56b001d06d8f2a7e4032562b75bb29',
    'pf': '4b0fe23c761f059714679583927a07c4ed0e1f0aa51a3c1cc235562d48845ba6',
    'cfg': '9c7c925bec4314408ec924527a0554bea30509f1753a12c043542ce7cfb37b22',
}
NETZ = '9d7a6afed8ff5b74894727e156f04f0cd36060a24824892008fbb6e0cba51f1d'
PROGRAMM = '05c3450274bb8008e57e3011a7c80eb6e370ea395d29ab49c400bda9473766b1'


def pruefe(ok, grund):
    if not ok:
        raise ValueError(grund)


def zahl(x):
    return type(x) in (float, int) and math.isfinite(x)


def sha(daten):
    return hashlib.sha256(daten).hexdigest()


def lesen(pfad, kennung):
    daten = pfad.read_bytes()
    pruefe(sha(daten) == SHA[kennung], f'Prüfsumme {pfad}')
    zeilen = [json.loads(z) for z in gzip.decompress(daten).splitlines()]
    pruefe([p['nr'] for p in zeilen] == list(range(1, 481)), f'Nummern {pfad}')
    return zeilen


def archiv():
    basis = Path('docs/daten')
    pruefe(sha(CFG.read_bytes()) == SHA['cfg'], 'Konfiguration')
    partien = {}
    for g in 'gf':
        name = f'muster-ohne-vorgabe-{g}-D'
        spiele = lesen(basis/f'muster-ohne-vorgabe/lauf1/{g}-D.jsonl.gz', g)
        p1 = lesen(basis/f'diagnose-p1p2/rohdaten/{name}/p1.jsonl.gz', 'p'+g)
        for p, q in zip(spiele, p1):
            n = p['nr']
            b = q['buchung']
            pruefe(q['archiv'] == name and q['nr'] == n and zahl(b['summe'])
                   and b['summe'] == b['delta'] == b['zaehlung200'] - b['zaehlung100'],
                   f'P1 {g}{n}')
            pruefe(p['seed'] == 22600000+n and p['wirFarbe'] == ('W' if n % 2 else 'S')
                   and p['beginnt'] == 'S' and p['komi'] == 7.5 and p['vorgabe'] == 0
                   and not p['vorgabeSteine'] and p['aufgabe'] is None
                   and p['ki']['mctsFixedSims'] == 120 and p['ki']['resignEnabled'] == 0
                   and len(p['zuege']) >= 200, f'Archiv {g}{n}')
            partien[g, n] = (p['zuege'][:200], p['wirFarbe'], b['summe'])
    return partien


def nachbarn(i):
    for j in (i-19, i+19, i-1, i+1):
        if 0 <= j < 361 and (abs(i-j) == 19 or i//19 == j//19):
            yield j


NACHBARN = [tuple(nachbarn(i)) for i in range(361)]


def gefangen(brett, start):
    kette = {start}
    offen = [start]
    while offen:
        for j in NACHBARN[offen.pop()]:
            if not brett[j]:
                return set()
            if brett[j] == brett[start] and j not in kette:
                kette.add(j)
                offen.append(j)
    return kette


def nachspielen(zuege, name):
    brett = bytearray(361)
    gesehen = {bytes(brett)}
    for i, z in enumerate(zuege):
        ort = f'{name} Halbzug {i+1} {z}'
        if z == 'pass':
            pruefe(not i or zuege[i-1] != 'pass' or i == len(zuege)-1, f'Partieende {ort}')
            continue
        pruefe(re.fullmatch(r'[A-HJ-T]([1-9]|1[0-9])', z), ort)
        punkt = 'ABCDEFGHJKLMNOPQRST'.index(z[0]) + 19*(19-int(z[1:]))
        pruefe(not brett[punkt], f'Besetzt {ort}')
        farbe = 1 + i % 2
        brett[punkt] = farbe
        for j in NACHBARN[punkt]:
            if brett[j] == 3-farbe:
                for stein in gefangen(brett, j):
                    brett[stein] = 0
        pruefe(not gefangen(brett, punkt), f'Selbstmord {ort}')
        pruefe(bytes(brett) not in gesehen, f'Superko {ort}')
        gesehen.add(bytes(brett))
    return brett


def plan(teil):
    pruefe(1 <= teil <= 20, 'Teil außerhalb 1–20')
    for block in range(teil*12-11, teil*12+1):
        yield block, 'h'
        if block % 10 == 0:
            yield block, 'w'


def fragen(partien, block, art):
    aus = {}
    for g in 'gf':
        for n in (2*block-1, 2*block):
            zuege = partien[g, n][0]
            nachspielen(zuege, f'{g}{n}')
            for t in ZEITEN:
                moves = [['BW'[i % 2], z] for i, z in enumerate(zuege[:t])]
                key = f'{art}-{g}{n}-{t}'
                aus[key] = dict(id=key, moves=moves, rules='chinese', komi=7.5,
                                boardXSize=19, boardYSize=19, analyzeTurns=[t],
                                includeOwnership=True, maxVisits=64)
    return aus


def antworten(anfragen, zeilen):
    werte = {}
    for a in zeilen:
        k = a.get('id')
        pruefe(k in anfragen and k not in werte and not a.get('isDuringSearch')
               and 'error' not in a and 'warning' not in a, f'Antwort {str(a)[:180]}')
        r, o = a['rootInfo'], a['ownership']
        pruefe(a['turnNumber'] == len(anfragen[k]['moves']) and r['currentPlayer'] == 'B'
               and type(r['visits']) is int and r['visits'] >= 64 and zahl(r['scoreLead'])
               and isinstance(o, list) and len(o) == 361 and all(zahl(v) and -1 <= v <= 1 for v in o),
               f'Ungültige Werte {k}')
        werte[k] = dict(id=k, turnNumber=a['turnNumber'], ownership=o,
                        rootInfo={f: r[f] for f in ('currentPlayer', 'visits', 'scoreLead')})
    pruefe(anfragen.keys() == werte.keys(), f'Fehlt {sorted(anfragen.keys()-werte.keys())}')
    return werte


def kopf(anfragen, block, art):
    return dict(commit=os.environ['GITHUB_SHA'], lauf=os.environ['GITHUB_RUN_ID'],
                block=block, art=art, sha=SHA, netz=NETZ, programm=PROGRAMM,
                anfragen=sha(json.dumps(anfragen, sort_keys=True).encode()))


def datei(block, art):
    return Path('roh')/f'{block:03}-{art}.json.gz'


def messen(teil):
    tmp = Path(os.environ['RUNNER_TEMP'])
    modell = tmp/'netz'/os.environ['NETZ_DATEI']
    pruefe(sha(modell.read_bytes()) == NETZ and sha((tmp/'katago/katago').read_bytes()) == PROGRAMM,
           'Netz oder KataGo abweichend')
    cmd = [tmp/'katago/squashfs-root/AppRun', 'analysis', '-model', modell, '-config', CFG]
    partien = archiv()
    Path('roh').mkdir(exist_ok=True)
    for block, art in plan(teil):
        anfragen = fragen(partien, block, art)
        start = time.monotonic()
        p = subprocess.run(cmd, input=''.join(json.dumps(q)+'\n' for q in anfragen.values()),
                           text=True, stdout=subprocess.PIPE, check=True, timeout=900)
        werte = antworten(anfragen, map(json.loads, p.stdout.splitlines()))
        daten = dict(kopf=kopf(anfragen, block, art), sekunden=time.monotonic()-start,
                     versuch=os.environ['GITHUB_RUN_ATTEMPT'], antworten=list(werte.values()))
        with gzip.open(datei(block, art), 'xt') as f:
            json.dump(daten, f, allow_nan=False)
        print(block, art, daten['sekunden'])


if __name__ == '__main__':
    messen(int(sys.argv[1]))
