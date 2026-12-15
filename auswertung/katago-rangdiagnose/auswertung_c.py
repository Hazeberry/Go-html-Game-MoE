# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe C, §§4–7. Beiträge je Entscheidung und gepaarte Blockintervalle."""
from collections import Counter
from math import fsum
from statistics import median

from archiv import BLOECKE, GEGNER, KONTROLLEN, gleich, pruefe
from diagnose import intervall

NAH, FERN = '17–32', 'ab 33'
GRENZEN = {'17–24': (17, 24), '25–32': (25, 32), '33–64': (33, 64),
           '65–128': (65, 128), 'ab 129': (129, 361)}
SOLL = {'g': (15, 55, 8, 3, 159), 'f': (25, 48, 6, 4, 157)}
GRUENDE = ('nicht gelistet', 'durch Netz heraus', 'außerhalb')


def gruppe(z):
    if z['grund'] == 'außerhalb':
        return NAH if z['r'] <= 32 else FERN
    return None


def beitrag(zeilen):
    return fsum(z['delta'] for z in zeilen)/240


def statistik(teil, n):
    d = [z['delta'] for z in teil]
    return dict(n=len(d), anteil=len(d)/n, partien=len({z['nr'] for z in teil}),
                bloecke=len({z['block'] for z in teil}), positiv=sum(x > 0 for x in d),
                null=d.count(0), negativ=sum(x < 0 for x in d),
                mittel=fsum(d)/len(d) if d else None, median=median(d) if d else None,
                beitrag=beitrag(teil))


def quartile(werte):
    x = sorted(werte)
    def q(p):
        t = p*(len(x)-1)
        j = int(t)
        return x[j] + (t-j)*(x[min(j+1, len(x)-1)]-x[j])
    return [q(p) for p in (.25, .5, .75)]


def verteilung(auswahl):
    n = len(auswahl)
    gruppen = {k: statistik([z for z in auswahl if lo <= z['r'] <= hi], n)
               for k, (lo, hi) in GRENZEN.items()}
    pruefe(sum(v['n'] for v in gruppen.values()) == n, 'Ranggruppensumme')
    kumulativ, breiten = {}, {}
    for b in (24, 32, 64):
        teil = [z for z in auswahl if z['r'] <= b]
        kumulativ[f'bis {b}'] = statistik(teil, n)
        if b in (24, 32):
            drin = [z for z in auswahl if z[f'bei{b}']]
            draussen = sum(not z[f'bei{b}'] for z in teil)
            pruefe(len(drin)+draussen == len(teil), f'Breite {b} Anzahl')
            breiten[str(b)] = dict(n=len(drin), anteil=len(drin)/n, beitrag=beitrag(drin),
                                   trotzRangDraussen=draussen)
    quantile = dict(r=quartile(z['r'] for z in auswahl), L=quartile(z['L'] for z in auswahl),
                    relativ=quartile((z['r']-16)/(z['L']-16) for z in auswahl))
    return dict(gruppen=gruppen, kumulativ=kumulativ, quartile=quantile, breiten=breiten)


def vergleich(zeilen, nenner):
    pruefe(len(zeilen) == nenner, f'Nenner {nenner}')
    nah, fern = [fsum(z['delta'] for z in zeilen if gruppe(z) == k)/nenner for k in (NAH, FERN)]
    return {NAH: nah, FERN: fern, 'D': nah-fern}


def gegenprobe(zeilen, ref, art):
    for k in ('Fehlt', 'Vorhanden'):
        gleich(beitrag(z for z in zeilen if z['klasse'] == k), ref['kontrolle'][art][k],
               f'Stufe B {art} {k}')


def kontrolle(h, w):
    def key(z):
        return z['block'], z['ort']
    alt = {key(z): z for z in h if z['block'] in KONTROLLEN}
    neu = {key(z): z for z in w}
    pruefe(len(w) == len(neu) == len(alt) == 30 and alt.keys() == neu.keys(), 'Kontrollschlüssel')
    ersatz = [neu.get(key(z), z) for z in h]
    paare = [(gruppe(alt[k]), gruppe(neu[k])) for k in alt]
    rein = sum(a is None and b is not None for a, b in paare)
    raus = sum(a is not None and b is None for a, b in paare)
    wechsel = sum(a is not None and b is not None and a != b for a, b in paare)
    n = sum(gruppe(z) is not None for z in ersatz)
    pruefe(n == sum(gruppe(z) is not None for z in h)+rein-raus, 'Ersatzumfang')
    return ersatz, dict(eintritte=rein, austritte=raus, wechsel=wechsel, n=n,
                        werte=vergleich(ersatz, 240))


def prioritaet(ki, erst, neu):
    vorne = NAH if erst['D'] > 0 else FERN
    stabil = ((erst['D'] > 0 and neu['D'] > 0) or (erst['D'] < 0 and neu['D'] < 0))
    stabil = stabil and erst[vorne] > 0 and neu[vorne] > 0
    eindeutig = ki['D']['unten'] > 0 if vorne == NAH else ki['D']['oben'] < 0
    if stabil and eindeutig and ki[vorne]['unten'] > 0:
        return vorne, stabil
    return 'offen', stabil


def gegner(zeilen, g, ref):
    h = [z for z in zeilen if z['g'] == g and z['art'] == 'h']
    w = [z for z in zeilen if z['g'] == g and z['art'] == 'w']
    pruefe(len(h) == ref['n'] == 240 and ref['kontrolle']['n'] == 30, 'Nenner')
    pruefe(set(ref['klassen']) == {'Gleich', 'Partieende', 'Pass', 'Ohne Suche', 'Fehlt', 'Vorhanden'},
           'Klassen unvollständig')
    klassen = Counter(z['klasse'] for z in h)
    gruende = Counter(z['grund'] for z in h if z['klasse'] == 'Fehlt')
    pruefe((klassen['Gleich'], klassen['Vorhanden'], *(gruende[k] for k in GRUENDE)) == SOLL[g],
           'Auswahl nach §3')
    pruefe(klassen == Counter({k: x['n'] for k, x in ref['klassen'].items()})
           and gruende == ref['fehlt'], 'Klassen oder Fehlgründe')
    auswahl = [z for z in h if gruppe(z)]
    werte = verteilung(auswahl)
    rest = {k: beitrag(z for z in h if z['grund'] == k) for k in GRUENDE[:2]}
    gesamt = fsum(x['beitrag'] for x in werte['gruppen'].values()) + fsum(rest.values())
    gleich(gesamt, ref['klassen']['Fehlt']['beitrag'], 'Summe Fehlt')
    for k in ('Fehlt', 'Vorhanden'):
        wert = beitrag(z for z in h if z['klasse'] == k)
        gleich(wert, ref['intervalle'][k]['mittel'], k)
        gleich(wert, ref['klassen'][k]['beitrag'], f'Klassenbeitrag {k}')
    ersatz, kontrolldaten = kontrolle(h, w)
    gegenprobe(h, ref, 'erst')
    gegenprobe(ersatz, ref, 'ersetzt')
    erst = vergleich(h, 240)
    bloecke = {p: vergleich([z for z in h if z['block'] == p], 10) for p in BLOECKE}
    ki = {k: intervall([x[k] for x in bloecke.values()], 10000) for k in erst}
    for k in erst:
        gleich(ki[k]['mittel'], erst[k], f'Blockmittel {k}')
    vorrang, stabil = prioritaet(ki, erst, kontrolldaten['werte'])
    return dict(n=len(auswahl), intervalle=ki, blockwerte=bloecke, kontrolle=kontrolldaten,
                richtungBestaetigt=stabil, prioritaet=vorrang, weitereFehlbeitraege=rest, **werte)


def auswerten(zeilen, referenz):
    ergebnis = {}
    for g, name in GEGNER.items():
        try:
            ergebnis[name] = gegner(zeilen, g, referenz[name])
        except Exception as exc:
            raise ValueError(f'{name} {exc}') from exc
    a, b = [v['prioritaet'] for v in ergebnis.values()]
    return dict(gegner=ergebnis, gemeinsam=a if a == b else 'offen')
