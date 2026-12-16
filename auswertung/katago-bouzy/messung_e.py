# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Vier getrennte Prozesse je Durchgang. Der Bericht rekonstruiert alle Anfragen."""
import json
import subprocess
import time

import plan
from plan import b, c, pruefe, zahl, ROLLEN


def katago(cmd, fragen, gruppe):
    eingabe = ''.join(json.dumps(q)+'\n' for q in fragen.values())
    proc = subprocess.run(cmd, input=eingabe, text=True, capture_output=True, timeout=1200)
    gruppe['stderr'] = proc.stderr
    pruefe(proc.returncode == 0, f'KataGo {proc.returncode} {proc.stderr[-1200:]}')
    return [c.lesen(z) for z in proc.stdout.splitlines()]


def fragen(stellen, key, rolle):
    x = rolle[0]
    aus = {}
    for z in sorted(stellen.values(), key=lambda s: ('gf'.index(s['g']), s['nr'], s['t'])):
        folge = z['prefix']+[z[x]]
        if rolle[1] == '2':
            folge.append(z['R'+x])
        id_ = f"{key}-{z['ort']}-{rolle}"
        aus[id_] = b.anfrage(id_, folge) | dict(includeOwnership=True)
    return aus


def antworten(stellen, key, rolle, anfragen, roh):
    werte = b.antworten(anfragen, roh)
    for ort, z in stellen.items():
        id_ = f'{key}-{ort}-{rolle}'
        v = werte[id_]
        pruefe(v.get('isDuringSearch', False) is False and type(v['turnNumber']) is int
               and isinstance(v['ownership'], list) and len(v['ownership']) == 361
               and all(zahl(q) and -1 <= q <= 1 for q in v['ownership']), f'{id_} Besitzwerte')
        if rolle[1] == '1':
            top = [m['move'] for m in v['moveInfos'] if type(m['order']) is int and m['order'] == 0]
            pruefe(len(top) == 1, f'{id_} keine eindeutige Antwort')
            zug = 'pass' if top[0].lower() == 'pass' else top[0].upper()
            b.a.nachspielen(z['prefix']+[z[rolle[0]], zug], id_)
            z['R'+rolle[0]] = zug
        f = 1 if z['farbe'] == 'S' else -1
        z['score'+rolle] = f*v['rootInfo']['scoreLead']
        z['besitz'+rolle] = [f*q for q in v['ownership']]


def durchgang(daten, roh, cmd=None):
    """Ohne Befehl nur die Protokolle prüfen, einschließlich der unabhängigen Karten."""
    lesen = cmd is None
    stellen = {ort: z.copy() for ort, z in daten.items()}
    key = roh['key']
    gruppen, zeit = roh['gruppen'], roh['zeit']
    if lesen:
        c.schluessel(gruppen, ROLLEN, 'Rollen')
        c.schluessel(zeit, [*ROLLEN, 'karten1', 'karten2'], 'Zeitmessung')
        pruefe(all(zahl(t) and t >= 0 for t in zeit.values()), 'Prozesszeiten')

    # Im Bericht stehen nur die endgültigen fünf Bilder je Stellung.
    # Die Zweitrechnung erfolgt, sobald beide Antworten rekonstruiert sind.
    for stufe in '12':
        start = time.monotonic()
        if not lesen:
            bilder = plan.historisch(stellen)
            if stufe == '2':
                for ort, erste in roh['karten'].items():
                    pruefe(all(bilder[ort][k] == v for k, v in erste.items()), f'{ort} erste Karten')
            roh['karten'] = bilder
        if not lesen or stufe == '2':
            c.schluessel(roh['karten'], stellen, 'Karten')
            for ort, z in stellen.items():
                try:
                    plan.kartenpruefung(z, roh['karten'][ort], lesen)
                except Exception as exc:
                    raise ValueError(f'{ort} {exc}') from exc
        if not lesen:
            zeit['karten'+stufe] = time.monotonic()-start
        for x in 'BK':
            rolle = x+stufe
            soll = fragen(stellen, key, rolle)
            if lesen:
                gruppe = gruppen[rolle]
                pruefe(list(gruppe['fragen'].items()) == list(soll.items()), f'{key} Anfragen {rolle}')
            else:
                gruppe = gruppen[rolle] = dict(fragen=soll)
                start = time.monotonic()
                gruppe['roh'] = katago(cmd, soll, gruppe)
                zeit[rolle] = time.monotonic()-start
            antworten(stellen, key, rolle, soll, gruppe['roh'])
    return stellen
