# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Verbindlicher Plan, Prüfungen und fallweise Auswertung. Kein Prozessstart."""
import hashlib
import math
from pathlib import Path
import re
import sys

# Dieselben Archiv-, Regel- und Intervallfunktionen wie Stufe A.
HIER = Path(__file__).resolve().parent
sys.path.insert(0, str(HIER.parent/'katago-gebiet'))
import messung as a
from messung import pruefe, zahl
from bericht import intervall

STAND = 'e40d82eb140099701d7fc4f275be275e06c374d6'
QUELLEN = {
    'index.html': '790872377c9107d151d67ba496397599be44c76220de2477a085c9efabaf2cc5',
    'gnugo-duell.js': '51645f9ff2d7571b4bdb14c3afea31bd1771858e863e3d95f3ef08509c3865aa',
}
SPALTEN = 'ABCDEFGHJKLMNOPQRST'
KLASSEN = ('Gleich', 'Partieende', 'Pass', 'Ohne Suche', 'Fehlt', 'Vorhanden')


def los(text):
    return int.from_bytes(hashlib.sha256(text.encode('ascii')).digest(), 'big')


BLOECKE = sorted(range(1, 241), key=lambda p: los(f'gebiet-b/paar/{p}'))[:24]


def zeiten(p, nr):
    return [101+20*j+2*(los(f'gebiet-b/zug/{p}/{j}') % 10)+nr % 2 for j in range(5)]


def archiv():
    pruefe(a.sha(a.CFG.read_bytes()) == a.SHA['cfg'], 'Konfiguration')
    material = {}
    for g in 'gf':
        pfad = Path(f'docs/daten/muster-ohne-vorgabe/lauf1/{g}-D.jsonl.gz')
        for s in a.lesen(pfad, g):
            n = s['nr']
            pruefe(s['seed'] == 22600000+n and s['wirFarbe'] == ('W' if n % 2 else 'S')
                   and s['beginnt'] == 'S' and s['komi'] == 7.5 and s['vorgabe'] == 0
                   and not s['vorgabeSteine'] and len(s['zuege']) >= 200
                   and s['ki'] == dict(mctsFixedSims=120, resignEnabled=0), f'Archiv {g}{n}')
            material[g, n] = dict(nr=n, seed=s['seed'], wirFarbe=s['wirFarbe'], ki=s['ki'],
                                  zuege=s['zuege'][:200], zeiten=zeiten((n+1)//2, n))
    return material


def auswahl(material, p):
    return {f'{g}{n}': material[g, n] for g in 'gf' for n in (2*p-1, 2*p)}


def index(z):
    if z == 'pass':
        return -1
    pruefe(re.fullmatch(r'[A-HJ-T]([1-9]|1[0-9])', z), f'Koordinate {z}')
    return 19*(19-int(z[1:]))+SPALTEN.index(z[0])


def gtp(i):
    return SPALTEN[i % 19]+str(19-i//19)


def lage(z):
    if z == 'pass':
        return 'Pass'
    y, x = divmod(index(z), 19)
    return 'Rand' if min(x, y, 18-x, 18-y) < 3 else 'Innenraum'


def wurzel(s, zug, ort):
    legal = s['legal']
    pruefe(len(legal) == len(set(legal)) and all(type(i) is int and 0 <= i < 361 for i in legal),
           f'{ort} legale Liste')
    if 'grund' in s:
        pruefe(zug == 'pass' and s['grund'] in ('Passprüfung', 'Benson', 'Augenschutz', 'Kein legaler Zug')
               and set(s) == {'grund', 'legal', 'brett'}, f'{ort} Rückgabe ohne Suche')
        return {}
    vor, nach, start, ende = s['vor'], s['nach'], s['start'], s['ende']
    ids = [k[0] for k in start]
    pruefe(1 <= len(ids) <= 16 and ids == nach[:16] == [k[0] for k in ende]
           and len(set(vor)) == len(vor) and sorted(vor) == sorted(nach)
           and set(vor) <= set(legal) and type(s['netz']) is bool
           and (s['netz'] or vor == nach), f'{ort} Kandidaten')
    kinder = {}
    for (i, prior, n0, w0), (_, n1, w1) in zip(start, ende, strict=True):
        pruefe(zahl(prior) and prior >= 0 and zahl(w0) and zahl(w1)
               and type(n0) is int and type(n1) is int and 0 <= n0 <= n1, f'{ort} Kind {i}')
        kinder[gtp(i)] = dict(P=prior, N0=n0, W0=w0, neu=n1-n0, N1=n1, W1=w1,
                              Q=w1/n1 if n1 else None)
    pruefe(abs(sum(k['P'] for k in kinder.values())-1) <= 1e-6
           and sum(k['neu'] for k in kinder.values()) == 120
           and max(kinder, key=lambda z: kinder[z]['N1']) == zug, f'{ort} Prior/Besuche/Wahl')
    for r, z in enumerate(sorted(kinder, key=lambda z: -kinder[z]['P']), 1):
        kinder[z]['rang'] = r
    return kinder


def replay_pruefen(partien, daten, ohne=False):
    pruefe(partien.keys() == daten.keys(), 'Partien im Replay')
    stellen = {}
    for name, p in partien.items():
        z, r = p['zuege'], daten[name]
        a.nachspielen(z, name)
        soll = [[t, v] for t, v in enumerate(z, 1) if t % 2 != p['nr'] % 2]
        pruefe(r['stand'] == STAND and r['sha'] == QUELLEN and r['zuege'] == soll
               and set(r['messung']) == (set() if ohne else set(map(str, p['zeiten']))),
               f'{name} Nachspiel oder Messpunkte')
        if ohne:
            continue
        for t in p['zeiten']:
            ort = f'{name}-{t}'
            s = r['messung'][str(t)]
            prefix = z[:t-1]
            pruefe(list(a.nachspielen(prefix, ort)) == s['brett'], f'{ort} Brett')
            kinder = wurzel(s, z[t-1], ort)
            for k in kinder:
                a.nachspielen(prefix + [k], ort)
            stellen[ort] = dict(g=name[0], nr=p['nr'], farbe=p['wirFarbe'], t=t, prefix=prefix,
                                A=z[t-1], spur=s, kinder=kinder)
    return stellen


def anfrage(key, zuege):
    return dict(id=key, moves=[['BW'[i % 2], z] for i, z in enumerate(zuege)],
                rules='chinese', komi=7.5, boardXSize=19, boardYSize=19,
                analyzeTurns=[len(zuege)], maxVisits=64)


def antworten(fragen, roh):
    werte = {}
    for x in roh:
        key = x.get('id')
        pruefe(key in fragen and key not in werte and not x.get('isDuringSearch')
               and 'warning' not in x and 'error' not in x, f'Antwort {str(x)[:200]}')
        n = len(fragen[key]['moves'])
        r = x['rootInfo']
        pruefe(x['turnNumber'] == n and r['currentPlayer'] == 'BW'[n % 2]
               and type(r['visits']) is int and r['visits'] >= 64 and zahl(r['scoreLead']),
               f'{key} Zugzahl, Farbe, Besuche oder Wert')
        werte[key] = x
    pruefe(werte.keys() == fragen.keys(), f'fehlende Antworten {sorted(fragen.keys()-werte.keys())}')
    return werte


def klasse(s, k):
    if k == s['A']:
        return 'Gleich'
    if 'pass' in (k, s['A']):
        return 'Partieende' if s['prefix'][-1] == 'pass' else 'Pass'
    if not s['kinder']:
        return 'Ohne Suche'
    return 'Vorhanden' if k in s['kinder'] else 'Fehlt'


def vergleichen(stellen, block_id, analyse):
    """Erst K wählen, dann K und A in getrennten Prozessen gleich tief bewerten."""
    def gruppe(rolle, folgen):
        ids = {ort: f'{block_id}-{ort}-{rolle}' for ort in folgen}
        fragen = {ids[ort]: anfrage(ids[ort], z) for ort, z in folgen.items()}
        antwort = antworten(fragen, analyse(rolle, fragen))
        return {ort: antwort[key] for ort, key in ids.items()}

    start = gruppe('v', {ort: s['prefix'] for ort, s in stellen.items()})
    faelle, varianten = {}, {'K': {}, 'A': {}}
    for ort, s in stellen.items():
        top = [v for v in start[ort]['moveInfos'] if type(v['order']) is int and v['order'] == 0]
        pruefe(len(top) == 1, f'{ort} kein eindeutiger Vorschlag')
        k = top[0]['move']
        k = 'pass' if k.lower() == 'pass' else k.upper()
        i = index(k)
        pruefe(i == -1 or i in s['spur']['legal'], f'{ort} K historisch illegal {k}')
        a.nachspielen(s['prefix']+[k], ort)
        typ = klasse(s, k)
        kids = s['kinder']
        f = {feld: s[feld] for feld in ('g', 'nr', 't', 'farbe', 'A')}
        f.update(K=k, klasse=typ, delta=0 if typ == 'Gleich' else None,
                 kindK=kids.get(k), kindA=kids.get(s['A']),
                 uebernahme=any(v['N0'] > 0 for v in kids.values()))
        if typ == 'Fehlt':
            vor = s['spur']['vor']
            f['grund'] = ('nicht gelistet' if i not in vor else
                          'außerhalb' if i not in vor[:16] else 'durch Netz heraus')
        if typ not in ('Gleich', 'Partieende'):
            for rolle in varianten:
                varianten[rolle][ort] = s['prefix']+[f[rolle]]
        faelle[ort] = f

    for rolle, folgen in varianten.items():
        for ort, x in gruppe(rolle, folgen).items():
            f = faelle[ort]
            f['wert'+rolle] = (1 if f['farbe'] == 'S' else -1)*x['rootInfo']['scoreLead']
    for ort in varianten['K']:
        f = faelle[ort]
        f['delta'] = f['wertK'] - f['wertA']
        pruefe(zahl(f['delta']), f'{ort} Differenz')
    return faelle
