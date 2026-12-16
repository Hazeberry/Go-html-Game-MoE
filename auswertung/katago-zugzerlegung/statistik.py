# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe D §§5–7. Blockweise Vergleiche mit gemeinsamer Halbbreite."""
from itertools import combinations
from math import fsum
import random
from statistics import median, fmean

from zerlegung import TERME, c, gleich, pruefe

PAARE = list(combinations(TERME, 2))


def beschreibung(teil):
    werte = {}
    for j, k in enumerate(TERME):
        d = [z['d'][j] for z in teil]
        werte[k] = dict(B=fmean(z['xB'][j] for z in teil), K=fmean(z['xK'][j] for z in teil),
                        mittel=fmean(d), median=median(d), positiv=sum(v > 0 for v in d),
                        null=d.count(0), negativ=sum(v < 0 for v in d))
    g = [z['G'] for z in teil]
    gleich(fsum(x['mittel'] for x in werte.values()), fmean(g), 'Mittlerer Abstand')
    return dict(n=len(teil), mittel=fmean(g), median=median(g), terme=werte,
                partien=len({z['nr'] for z in teil}), bloecke=len({z['block'] for z in teil}))


def masse(daten, n):
    pruefe(len(daten) == n, f'Nenner {n}')
    teil = [z for z in daten if z['haupt']]
    summen = [fsum(z['d'][j] for z in teil) for j in range(len(TERME))]
    pruefe(abs(fsum(summen)-fsum(z['G'] for z in teil)) <= 1e-7, 'Abstandssumme')
    return {k: v/n for k, v in zip(TERME, summen, strict=True)}


def aufnahmen(h, teil):
    def wechsel(name, basis):
        rein, raus = [], []
        for z in h:
            vorher = z['drin'] if basis is None else z['varianten'][basis]['drin']
            if z['varianten'][name]['drin'] != vorher:
                (raus if vorher else rein).append(z['ort'])
        return dict(rein=rein, raus=raus)
    kontrolle = dict(liste=sum(z['varianten']['alle']['anders'] for z in h),
                     rang=sum(z['varianten']['alle']['r'] != z['r'] for z in h),
                     **wechsel('alle', None))
    result = {}
    for k in TERME:
        diff = [z['r']-z['varianten'][k]['r'] for z in teil]
        delta = [z['delta'] for z in teil if z['varianten'][k]['drin']]
        result[k] = dict(median=median(diff), steigt=sum(d > 0 for d in diff),
                         gleich=diff.count(0), faellt=sum(d < 0 for d in diff),
                         vor=sum(z['varianten'][k]['r'] <= 16 for z in teil), nach=len(delta),
                         deltaMittel=fmean(delta) if delta else None, deltaBeitrag=fsum(delta)/240,
                         original=wechsel(k, None), alle=wechsel(k, 'alle'))
    return kontrolle, result


def gegner(zeilen, g):
    h = [z for z in zeilen if z['g'] == g and z['art'] == 'h']
    w = {z['ort']: z for z in zeilen if z['g'] == g and z['art'] == 'w'}
    teil = [z for z in h if z['haupt']]
    nah = [z for z in h if z['nah']]
    pruefe((len(teil), len(nah)) == ((114, 45) if g == 'g' else (121, 36)), f'{g} Auswahl')
    pruefe(len(w) == 30 and w.keys() == {z['ort'] for z in h if z['block'] in c.KONTROLLEN},
           f'{g} Kontrollumfang')
    ersatz = [w.get(z['ort'], z) for z in h]
    paare = [(z['haupt'], w[z['ort']]['haupt']) for z in h if z['ort'] in w]
    neu = dict(ein=sum(b and not a for a, b in paare), aus=sum(a and not b for a, b in paare),
               n=sum(z['haupt'] for z in ersatz), mittel=masse(ersatz, 240))
    pruefe(neu['n'] == len(teil)+neu['ein']-neu['aus'], 'Ersatzumfang')
    bloecke = {p: masse([z for z in h if z['block'] == p], 10) for p in c.BLOECKE}
    mittel = masse(h, 240)
    for k in TERME:
        gleich(mittel[k], fmean(b[k] for b in bloecke.values()), f'Blockmittel {g} {k}')
    acht, varianten = aufnahmen(h, teil)
    return dict(haupt=beschreibung(teil), nah=beschreibung(nah), bloecke=bloecke,
                mittel=mittel, ersatz=neu, acht=acht, varianten=varianten)


def halbbreite(gegner, ziehungen):
    # Die 28 Abweichungen der Differenzen sind Differenzen der Abweichungen.
    # Ihr größter Betrag ist max(d) - min(d). Null einbeziehen für die 8 Mittel.
    rng = random.Random(11260001)
    spalten = [[([e['bloecke'][p][k] for p in c.BLOECKE], e['mittel'][k])
                for k in TERME] for e in gegner.values()]
    maxima = []
    for _ in range(ziehungen):
        idx = rng.choices(range(24), k=24)
        maximum = 0.
        for gruppe in spalten:
            d = [0.] + [fsum(x[i] for i in idx)/24-m for x, m in gruppe]
            maximum = max(maximum, max(d)-min(d))
        maxima.append(maximum)
    maxima.sort()
    t = .95*(ziehungen-1)
    j = int(t)
    return maxima[j]+(t-j)*(maxima[j+1]-maxima[j])


def entscheidung(m, neu, h):
    k = max(m, key=m.get)
    if m[k] > h and neu[k] > 0 and all(m[k]-m[j] > h and neu[k] > neu[j] for j in m if j != k):
        return k
    return 'offen'


def auswerten(zeilen, ziehungen=10000):
    ergebnis = {name: gegner(zeilen, g) for g, name in c.GEGNER.items()}
    h = halbbreite(ergebnis, ziehungen)
    for e in ergebnis.values():
        m = e['mittel']
        e['prioritaet'] = entscheidung(m, e['ersatz']['mittel'], h)
        werte = m | {a+' − '+b: m[a]-m[b] for a, b in PAARE}
        e['intervalle'] = {k: [v-h, v+h] for k, v in werte.items()}
    a, b = [v['prioritaet'] for v in ergebnis.values()]
    return dict(gegner=ergebnis, gemeinsam=a if a == b else 'offen',
                halbbreite=h, ziehungen=ziehungen, seed=11260001)
