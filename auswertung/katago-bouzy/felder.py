# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Feldgleiche Auswertung der Karten und Besitzwerte nach §6."""
from collections import Counter
from math import fsum

from plan import b, pruefe


def region(i):
    y, x = divmod(i, 19)
    return ('Innenraum', 'Rand', 'Ecke')[(min(x, 18-x) < 3) + (min(y, 18-y) < 3)]


ORTE = ('Ecke', 'Rand', 'Innenraum')
LAGE = [region(i) for i in range(361)]
MENGEN = ('alle', 'leer')


def feldwerte(z, bilder, leer):
    gesamt = Counter()
    regionen = {ort: Counter() for ort in ORTE}
    karten = {k: v['z'] for k, v in bilder.items()}
    for i, lage in enumerate(LAGE):
        if leer and any(v['brett'][i] for v in bilder.values()):
            continue
        a = regionen[lage]
        a['Felder'] += 1
        s = karten['S'][i]
        a['eigen'] += s == 1
        for t in '12':
            bv, kv = karten['B'+t][i], karten['K'+t][i]
            a['D'+t] += bv-kv
            diff = z['besitzK'+t][i]-z['besitzB'+t][i]
            a['Besitz'+t] += diff
            k = ('keiner', 'nurB', 'nurK', 'beide')[(bv == 1)+2*(kv == 1)]
            for name in ('keiner', 'nurB', 'nurK', 'beide'):
                a[name+t] += s == 1 and name == k
            a['Sicherung'+t] += (kv == 1)-(bv == 1) if s == 1 else 0
            a['eigenDiff'+t] += diff if s == 1 else 0
        for x in 'BK':
            neu = s <= 0 and karten[x+'1'][i] == 1
            a[x+'neu'] += neu
            for alt, quelle in [(0, 'neutral'), (-1, 'fremd')]:
                kommt = neu and s == alt
                a[x+quelle] += kommt
                for nach, ziel in [(1, 'Eigen'), (0, 'Neutral'), (-1, 'Fremd')]:
                    a[x+quelle+ziel] += kommt and karten[x+'2'][i] == nach
            a[x+'verloren'] += neu and karten[x+'2'][i] != 1
            for t in '12':
                o = z['besitz'+x+t][i]
                a[x+'neuBesitz'+t] += o if neu else 0
                a[x+'eigenBesitz'+t] += o if s == 1 else 0
    for a in regionen.values():
        a['E'] = a['D1']-a['D2']
        gesamt.update(a)  # Counter-Addition würde negative Summen verwerfen.
    for a in [gesamt, *regionen.values()]:
        for t in '12':
            pruefe(sum(a[n+t] for n in ('keiner', 'nurB', 'nurK', 'beide')) == a['eigen']
                   and a['Sicherung'+t] == a['nurK'+t]-a['nurB'+t]
                   and abs(a['KeigenBesitz'+t]-a['BeigenBesitz'+t]-a['eigenDiff'+t]) <= 1e-9,
                   'Sicherung')
        for x in 'BK':
            pruefe(a[x+'neu'] == a[x+'neutral']+a[x+'fremd']
                   and a[x+'verloren'] == a[x+'neu']-a[x+'neutralEigen']-a[x+'fremdEigen'], 'Ausweitung')
            for q in ('neutral', 'fremd'):
                pruefe(a[x+q] == sum(a[x+q+y] for y in ('Eigen', 'Neutral', 'Fremd')), 'Herkunft')
    idx = [i for i in range(361) if not leer or all(v['brett'][i] == 0 for v in bilder.values())]
    pruefe(gesamt['Felder'] == len(idx), 'Feldzahl')
    for t in '12':
        d = sum(karten['B'+t][i]-karten['K'+t][i] for i in idx)
        besitz = fsum(z['besitzK'+t][i]-z['besitzB'+t][i] for i in idx)
        pruefe(d == gesamt['D'+t] and abs(besitz-gesamt['Besitz'+t]) <= 1e-9, 'Regionalbilanz')
    return dict(Brett=gesamt, **regionen)


def zusammen(daten):
    if not daten:
        return None
    aus = {}
    for menge in MENGEN:
        aus[menge] = {}
        for ort in ('Brett', *ORTE):
            a = Counter()
            for f in daten:
                a.update(f['felder'][menge][ort])
            werte = {}
            for x in 'BK':
                for typ, n in [('neu', a[x+'neu']), ('eigen', a['eigen'])]:
                    for t in '12':
                        k = x+typ+'Besitz'+t
                        werte[k] = dict(n=n, mittel=a[k]/n if n else None)
                n = a[x+'neu']
                werte[x+'Verlustanteil'] = dict(n=n, anteil=a[x+'verloren']/n if n else None)
            aus[menge][ort] = dict(summen=dict(a), jeEntscheidung={k: v/len(daten) for k, v in a.items()},
                                    jeFeld=werte)
        for k, v in aus[menge]['Brett']['summen'].items():
            pruefe(abs(fsum(aus[menge][o]['summen'].get(k, 0) for o in ORTE)-v) <= 1e-7, 'Region '+k)
    return aus


def zugdaten(z, bilder):
    aus = {}
    for rolle in ('B1', 'K1', 'B2', 'K2'):
        vor = bilder['S' if rolle[1] == '1' else rolle[0]+'1']['brett']
        nach = bilder[rolle]['brett']
        zug = z[rolle[0] if rolle[1] == '1' else 'R'+rolle[0]]
        aus[rolle] = dict(zug=zug, lage=region(b.index(zug)) if zug != 'pass' else 'Pass',
                          geschlagen=[b.gtp(i) for i in range(361) if vor[i] and not nach[i]])
    return aus
