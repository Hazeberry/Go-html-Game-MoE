# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe E §§5–7. Paarweise Fallmaße, Ersatz und gemeinsames Band."""
from collections import Counter
import random
from statistics import median, fmean

import felder
from plan import BLOECKE, pruefe, zahl

MASSE = ('gB1', 'gB2', 'gK1', 'gK2', 'D1', 'D2', 'E', 'P1', 'P2')


def bedingungen(f):
    code = ''.join('1' if f[k] > 0 else '0' for k in ('D1', 'E', 'P1'))
    return dict(code=code, treffer=f['H'] and code == '111')


def fall(z, bilder):
    f = {k: v for k, v in z.items() if not k.startswith('besitz') and k != 'prefix'}
    s = {k: sum(v['z']) for k, v in bilder.items()}
    for t in '12':
        for x in 'BK':
            f['g'+x+t] = s[x+t]-s['S']
        f['D'+t] = f['gB'+t]-f['gK'+t]
        f['P'+t] = f['scoreK'+t]-f['scoreB'+t]
    f['E'] = f['D1']-f['D2']
    diff = {}
    for x in 'BK':
        diff[x] = sum(v-u for u, v in zip(bilder[x+'1']['z'], bilder[x+'2']['z'], strict=True))
        pruefe(f['g'+x+'2']-f['g'+x+'1'] == diff[x], 'Antwort '+x)
    pruefe(f['E'] == diff['K']-diff['B'] and all(zahl(f[k]) for k in MASSE), 'Bilanz')
    f.update(bedingungen(f))
    f['zuege'] = felder.zugdaten(z, bilder)
    f['felder'] = {m: felder.feldwerte(z, bilder, m == 'leer') for m in felder.MENGEN}
    a = f['felder']['alle']['Brett']
    pruefe(all(f[k] == a[k] for k in ('D1', 'D2', 'E')), 'Brett')
    return f


def beschreibung(zeilen):
    werte = {}
    if zeilen:
        for k in MASSE:
            x = [z[k] for z in zeilen]
            werte[k] = dict(mittel=fmean(x), median=median(x), positiv=sum(v > 0 for v in x),
                            negativ=sum(v < 0 for v in x), null=x.count(0))
    return dict(n=len(zeilen), partien=len({z['nr'] for z in zeilen}),
                bloecke=len({z['block'] for z in zeilen}), werte=werte or None)


def kontrolle(paare):
    def wechsel(k):
        return sum(a[k] != b[k] for a, b in paare)
    def abweichung(k):
        x = [abs(a[k]-b[k]) for a, b in paare]
        return dict(mittel=fmean(x), maximum=max(x)) if x else None
    return dict(n=len(paare), antwortB=wechsel('RB'), antwortK=wechsel('RK'),
                bedingungen={k: sum((a[k] > 0) != (b[k] > 0) for a, b in paare)
                             for k in ('D1', 'E', 'P1')},
                treffer=wechsel('treffer'), abweichung={k: abweichung(k) for k in ('P1', 'P2', 'E')})


def zaehlen(daten):
    return dict(n=sum(z['H'] for z in daten), treffer=sum(z['treffer'] for z in daten))


def gegner(alle, wieder, g):
    daten = [z for z in alle if z['g'] == g]
    h = [z for z in daten if z['H']]
    n = len(h)
    pruefe((len(daten), n) == ((114, 65) if g == 'g' else (121, 90)), 'Nenner '+g)
    w = {z['ort']: z for z in wieder if z['g'] == g}
    paare = [(z, w[z['ort']]) for z in daten if z['ort'] in w]
    pruefe(len(paare) == len(w) and all(all(a[k] == b[k] for k in ('block', 'H', 'B', 'K', 'gB1', 'gK1'))
                                      for a, b in paare), 'Wiederholung '+g)
    ersatz = [w.get(z['ort'], z) for z in daten]
    neu = zaehlen(ersatz)
    treffer = [z for z in h if z['treffer']]
    bloecke = {str(p): zaehlen([z for z in daten if z['block'] == p]) for p in BLOECKE}
    pruefe(neu['n'] == sum(x['n'] for x in bloecke.values()) == n
           and sum(x['treffer'] for x in bloecke.values()) == len(treffer), 'Blockzahlen')
    muster = Counter(z['code'] for z in h)
    kombi = {f'{i:03b}': dict(n=muster[f'{i:03b}'], anteil=muster[f'{i:03b}']/n) for i in range(8)}
    pruefe(sum(v['n'] for v in kombi.values()) == n and kombi['111']['n'] == len(treffer), 'Kombinationen')
    zusatz = dict(D2positiv=sum(z['D2'] > 0 for z in treffer), D2null=sum(z['D2'] == 0 for z in treffer),
                  D2negativ=sum(z['D2'] < 0 for z in treffer), D2ohneVorsprung=sum(z['D2'] <= 0 for z in treffer),
                  P1abEins=sum(z['P1'] >= 1 for z in treffer), P2positiv=sum(z['P2'] > 0 for z in treffer))
    gruppen, raum = {}, {}
    for name, gruppe in [('alle', daten), ('H', h), ('gleich', [z for z in daten if z['d'] == 0]),
                         ('Vorteil K', [z for z in daten if z['d'] < 0])]:
        gruppen[name] = {k: beschreibung(v) for k, v in [
            ('gesamt', gruppe), ('B=A', [z for z in gruppe if z['B'] == z['A']]),
            ('B≠A', [z for z in gruppe if z['B'] != z['A']])]}
        if name in ('alle', 'H'):
            kreuz = Counter((z['zuege']['B1']['lage'], z['zuege']['K1']['lage']) for z in gruppe)
            raum[name] = dict(felder=felder.zusammen(gruppe),
                              zugorte={i: {j: kreuz[i, j] for j in felder.ORTE} for i in felder.ORTE})

    def beispiele(liste, faktor):
        return [z['ort'] for z in sorted(liste, key=lambda a: (faktor*a['P1'], a['nr'], a['t']))[:5]]
    return dict(n=n, treffer=len(treffer), anteil=len(treffer)/n, ersatz=neu | dict(anteil=neu['treffer']/n),
                bloecke=bloecke, kombinationen=kombi, gruppen=gruppen, raum=raum,
                zusatz={k: dict(n=v, anteil=v/n) for k, v in zusatz.items()},
                kontrolle=kontrolle(paare), kontrolleH=kontrolle([(a,b) for a,b in paare if a['H']]),
                oben=beispiele(treffer, -1), unten=beispiele(h, 1))


def band(werte, ziehungen=10000):
    rng = random.Random(11260001)
    maxima = []
    for e in werte:
        e['leereZiehungen'] = 0
    for _ in range(ziehungen):
        idx = rng.choices(BLOECKE, k=24)
        maximum = 0
        for e in werte:
            teile = [e['bloecke'][str(p)] for p in idx]
            n = sum(t['n'] for t in teile)
            q = e['anteil']
            if n:
                d = abs(sum(t['treffer'] for t in teile)/n-q)
            else:
                e['leereZiehungen'] += 1
                d = max(q, 1-q)
            maximum = max(maximum, d)
        maxima.append(maximum)
    maxima.sort()
    t = .95*(ziehungen-1)
    j = int(t)
    return maxima[j]+(t-j)*(maxima[j+1]-maxima[j])


def urteil(lo, hi, ersatz):
    if lo > .5 and ersatz > .5:
        return 'überwiegend'
    if hi < .5 and ersatz < .5:
        return 'in der Minderheit'
    return 'offen'


def auswerten(alle, wieder):
    gegnerwerte = {g: gegner(alle, wieder, g) for g in 'gf'}
    h = band(gegnerwerte.values())
    for e in gegnerwerte.values():
        e['band'] = [max(0, e['anteil']-h), min(1, e['anteil']+h)]
        e['richtung'] = urteil(*e['band'], e['ersatz']['anteil'])
    a, b = [v['richtung'] for v in gegnerwerte.values()]
    return dict(gegner=gegnerwerte, gemeinsam=a if a == b else 'offen', halbbreite=h,
                ziehungen=10000, seed=11260001)
