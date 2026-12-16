# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe D §§4–6. Unabhängige Nachrechnung und stabile Listenvarianten."""
from math import fsum
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'katago-rangdiagnose'))
import archiv as c
from archiv import gleich, pruefe, zahl

TERME = ('Fläche', 'Endspieltaktik', 'Gebiet', 'Krisentaktik', 'Muster', 'Abstand', 'Linie', 'Zufall')
PARAMS = dict(endgameMoves=80, phaseBlendWidth=8, phaseNormalize=0, endAreaGain=30,
              gebietZug=80, gebietFreiheit=0, endTieBreak=1, tsumegoSunkCost=0,
              localityBonus=0, raumZug=0, influenceInvade=0, influenceOwn=0,
              gegnerWert=0, gegnerGebiet=0, krisenKandidaten=0, leseRettung=0,
              mctsRootChildren=16, endspielNetzTop=4, musterGewicht=200,
              mctsFixedSims=120, adaptiveBudgetEnabled=0, vorgabeSteine=0, resignEnabled=0)
ENDE = {'schlag', 'atari', 'druck', 'gegnerAtari', 'tie'}
KRISE = {'fang', 'angriff', 'rettung', 'frei', 'zwei', 'augen', 'nakade', 'schwaeche'}


def muster(x):
    i, a = x['i'], x['anker']
    y, sp = divmod(i, 19)
    d = 99 if a < 0 else max(abs(sp-a % 19), abs(y-a//19))
    abstand = 'keiner' if d == 99 else str(d) if d <= 3 else '4-6' if d <= 6 else 'weit'
    linie = 1 + min(sp, y, 18-sp, 18-y, 4)
    m, l, z = x['musterwerte']
    pruefe(m[0].startswith('m:') and l[0] == 'l:'+abstand and z[0] == f'z:{linie}', 'Musterschlüssel')
    for key, treffer, v in (m, l, z):
        pruefe(type(treffer) is bool and zahl(v) and (treffer or v == 0), key)
    gleich(x['muster'], m[2]+l[2]+z[2], 'Muster')
    return [200*v[2] for v in (m, l, z)]


def zerlegen(x):
    pruefe(x['phase'] == [0, 0, 1] and x['mg'] == 200, 'Phase oder Mustergewicht')
    eigen, fremd, w = x['karte']
    pruefe(eigen in (0, 50, 80, 100) and fremd in (0, 50, 80, 100)
           and w == max(eigen, fremd)/100, 'Krisenkarte')
    r = x['roh']
    pruefe({'schlag', 'tie'} <= r.keys() <= ENDE | KRISE and all(map(zahl, r.values())), 'Rohterme')
    plus, minus, f = x['flaeche']
    gleich(f, (plus+minus)*30, 'Fläche')
    t = r['schlag'] - r.get('atari', 0) - r.get('druck', 0) + r.get('gegnerAtari', 0)
    pruefe(0 <= x['uEnd'] < 1 and abs(r['tie']) <= 1, 'Endspiel')
    u = x['uEnd']*.5
    gleich(x['ende'], f+t+r['tie']+u, 'Endspielexperte')
    g = r['tie'] + x['gz']
    krise = zufall = 0
    if w:
        pruefe({'fang', 'frei', 'augen', 'nakade'} <= r.keys()
               and x['safety'] in (.2, 1) and 0 <= x['uKrise'] < 1, 'Krisenterme')
        krise = (r['fang'] + r.get('angriff', 0) + r.get('rettung', 0)
                 + r['frei'] - r.get('zwei', 0) + r['augen'] + r['nakade']
                 - r.get('schwaeche', 0))*x['safety']
        zufall = 3*x['uKrise']
        gleich(x['krise'], krise+zufall, 'Krisenexperte')
    else:
        pruefe(not KRISE.intersection(r) and not {'krise', 'safety', 'uKrise'}.intersection(x),
               'Krisenexperte ohne Gewicht')
    v = 1-w
    gleich(x['mischung'], v*(x['ende']+x['gz'])+w*x.get('krise', 0), 'Mischung')
    # Deterministische Terme direkt aus Rohwerten, nie durch Abziehen des Zufalls.
    werte = (v*f, v*t, v*g, w*krise, *muster(x), v*u+w*zufall)
    gleich(x['score'], x['mischung']+200*x['muster'], 'Originalscore')
    gleich(x['score'], fsum(werte), 'Summe der acht Beiträge')
    return werte


def summieren(werte, ohne=None):
    # §6 verlangt binary64 von links nach rechts. Auch Python sum() kann
    # kompensiert addieren und dadurch die Reihenfolge bei Gleichstand ändern.
    s = 0.0
    for j, v in enumerate(werte):
        if j != ohne:
            s += v
    return s


def netz(vor, p):
    if p is None or len(vor) <= 16:
        return vor
    beste = sorted(vor, key=p.__getitem__, reverse=True)[:4]
    fehlt = [i for i in beste if i not in vor[:16]]
    if not fehlt:
        return vor
    rest = sorted(vor[16:], key=p.__getitem__, reverse=True)
    n = 16-len(fehlt)
    return vor[:n]+fehlt+vor[n:16]+[i for i in rest if i not in fehlt]


def listen(scores, p):
    # Das Dict ist in der Reihenfolge von legal.map aufgebaut.
    vor = sorted(scores, key=scores.__getitem__, reverse=True)
    return vor, netz(vor, p)


def wurzel(m, spur, anker):
    for k, v in PARAMS.items():
        pruefe(m['params'][k] == v, f'Parameter {k}')
    werte, scores = {}, {}
    for j, x in enumerate(m['kandidaten']):
        i = x['i']
        try:
            pruefe(x['platz'] == j and i not in werte and x['anker'] == anker, 'Position oder Anker')
            werte[i] = zerlegen(x)
            scores[i] = x['score']
        except Exception as exc:
            raise ValueError(f'Kandidat {i} {exc}') from exc
    pruefe(bool(werte) and set(werte) == set(spur['vor']), 'Kandidatenmenge')
    p = m['netz']
    pruefe((p is not None) == spur['netz'], 'Netzstatus')
    if p is not None:
        pruefe(all(zahl(v) and 0 <= v <= 1 for v in p), 'Netzwahrscheinlichkeiten')
        p = dict(zip(scores, p, strict=True))
    vor, nach = listen(scores, p)
    pruefe(vor == spur['vor'] and nach == spur['nach'], 'Originalreihenfolge')
    varianten = {}
    for j, name in enumerate((*TERME, 'alle')):
        varianten[name] = listen({i: summieren(v, j) for i, v in werte.items()}, p)
    return scores, werte, vor, varianten


def fall(z, daten):
    scores, werte, vor, varianten = daten
    k, grenze = c.b.index(z['K']), vor[15] if len(vor) >= 16 else None
    r = vor.index(k)+1 if k in vor else None
    pruefe(z['r'] == r, 'Rang aus Stufe C')
    f = dict(z, B=c.b.gtp(grenze) if grenze is not None else None, haupt=False, nah=False)
    if z['grund'] == 'außerhalb':
        pruefe(grenze is not None and r is not None and r > 16, 'Rang außerhalb')
        gap = scores[grenze]-scores[k]
        d = [a-b for a, b in zip(werte[grenze], werte[k], strict=True)]
        pruefe(gap >= 0, 'Grenzzug')
        gleich(fsum(d), gap, 'Abstand')
        f.update(haupt=r >= 33, nah=r <= 32, G=gap, d=d, xB=werte[grenze], xK=werte[k],
                 scoreB=scores[grenze], scoreK=scores[k])
    if z['art'] == 'h':
        f['drin'] = z['klasse'] in ('Gleich', 'Vorhanden')
        f['varianten'] = {name: dict(r=v.index(k)+1 if k in v else None,
                                     drin=k in n[:16], anders=v != vor)
                          for name, (v, n) in varianten.items()}
    return f
