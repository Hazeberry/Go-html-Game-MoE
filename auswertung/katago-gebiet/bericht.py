# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Gepaarte Auswertung und Wiederholungskontrolle für Stufe A."""
import gzip
import json
import math
import os
from pathlib import Path
import random
from statistics import fmean

import messung as m

NAMEN = {'g': 'GNU Go', 'f': 'Fuego'}
PHASEN = list(zip(m.ZEITEN, m.ZEITEN[1:]))
GRUPPEN = ('gegnerisch', 'unsicher', 'eigen')
LAGEN = ('Rand', 'Innenraum')


def laden(partien):
    erwartet = [paar for teil in range(1, 21) for paar in m.plan(teil)]
    soll = {m.datei(*paar) for paar in erwartet}
    ist = set(Path('roh').iterdir())
    m.pruefe(soll == ist, f'Abweichende Dateien {sorted(soll ^ ist)[:10]}')
    spiele = {}
    for block, art in erwartet:
        pfad = m.datei(block, art)
        with gzip.open(pfad) as f:
            daten = json.load(f)
        fragen = m.fragen(partien, block, art)
        m.pruefe(daten['kopf'] == m.kopf(fragen, block, art), f'Herkunft {pfad}')
        werte = m.antworten(fragen, daten['antworten'])
        for g in NAMEN:
            for n in (2*block-1, 2*block):
                farbe = partien[g, n][1]
                spiele[g, n, art] = sicht(werte, f'{art}-{g}{n}', farbe)
    m.pruefe(len(spiele) == 1056, 'Partienzahl')
    return spiele


def sicht(werte, name, farbe):
    faktor = 1 if farbe == 'S' else -1
    score, besitz = {}, {}
    for t in m.ZEITEN:
        a = werte[f'{name}-{t}']
        score[t] = faktor*a['rootInfo']['scoreLead']
        besitz[t] = [faktor*v for v in a['ownership']]
    return score, besitz


def zerlegen(vor, nach):
    result = {k+' '+l: [0, 0.] for k in GRUPPEN for l in LAGEN}
    for i, (x, y) in enumerate(zip(vor, nach, strict=True)):
        r, s = divmod(i, 19)
        lage = LAGEN[0 if min(r, s, 18-r, 18-s) < 3 else 1]
        gruppe = GRUPPEN[0 if x < -0.3 else 2 if x > 0.3 else 1]
        feld = result[gruppe+' '+lage]
        feld[0] += 1
        feld[1] += y-x
    m.pruefe(sum(a for a, _ in result.values()) == 361 and math.isclose(
        sum(b for _, b in result.values()), math.fsum(nach)-math.fsum(vor), abs_tol=1e-9),
        'Besitzsummen')
    return result


def intervall(werte, ziehungen):
    # Gleicher Startwert erzeugt dieselben Farbpaare für jede Spalte.
    rng = random.Random(11260001)
    n = len(werte)
    proben = sorted(sum(rng.choices(werte, k=n))/n for _ in range(ziehungen))

    def quantil(p):
        stelle = (ziehungen-1)*p
        i = int(stelle)
        return proben[i] + (stelle-i)*(proben[i+1]-proben[i])

    lo, hi = quantil(.025), quantil(.975)
    return dict(mittel=fmean(werte), unten=lo, oben=hi,
                richtung='negativ' if hi < 0 else 'positiv' if lo > 0 else 'enthält 0')


def delta(spiel):
    return spiel[0][200]-spiel[0][100]


def ersatz(alt, neu):
    return dict(erst=alt, ersetzt=neu, aenderung=neu-alt,
                instabil=(alt > 0)-(alt < 0) != (neu > 0)-(neu < 0))


def auswerten(partien, spiele, paare=240, ziehungen=10000):
    haupt, besitz, kontrolle, kontrast = {}, {}, {}, {}
    for g, name in NAMEN.items():
        nummern = range(1, 2*paare+1)
        h = {n: spiele[g, n, 'h'] for n in nummern}
        w = {n: spiele[g, n, 'w'] for n in nummern if ((n+1)//2) % 10 == 0}
        d = {n: delta(h[n]) for n in nummern}
        diff = [delta(w[n])-d[n] for n in w]
        kontrolle[name] = dict(anzahl=len(w), mittel=fmean(diff), absolut=fmean(map(abs, diff)),
                                maximum=max(map(abs, diff)), besitz={
            t: fmean(abs(x-y) for n in w for x, y in zip(h[n][1][t], w[n][1][t]))
            for t in m.ZEITEN}, ersatz={})
        for farbe in ('alle', 'S', 'W'):
            gruppen = [[n for n in (2*i+1, 2*i+2) if farbe in ('alle', partien[g, n][1])]
                       for i in range(paare)]
            spalten = {'d': d, 'P1': {n: partien[g, n][2] for n in nummern},
                       'd − P1': {n: d[n]-partien[g, n][2] for n in nummern}}
            if farbe == 'alle':
                for a, b in PHASEN:
                    spalten[f'{a}–{b} je 10'] = {
                        n: (h[n][0][b]-h[n][0][a])*10/(b-a) for n in nummern}
            for titel, werte in spalten.items():
                gruppiert = [fmean(werte[n] for n in gruppe) for gruppe in gruppen]
                haupt[f'{name} {farbe} {titel}'] = intervall(gruppiert, ziehungen)
                if titel == 'd' and farbe == 'alle':
                    kontrast[g] = gruppiert
            neu = fmean(delta(w.get(n, h[n])) for gruppe in gruppen for n in gruppe)
            kontrolle[name]['ersatz'][farbe] = ersatz(haupt[f'{name} {farbe} d']['mittel'], neu)

        teile = [zerlegen(o[100], o[200]) for _, o in h.values()]
        besitz[name] = {k: dict(felder=sum(z[k][0] for z in teile),
                                summe=math.fsum(z[k][1] for z in teile),
                                jePartie=fmean(z[k][1] for z in teile)) for k in teile[0]}
    haupt['Kontrast'] = intervall([x-y for x, y in zip(kontrast['g'], kontrast['f'])], ziehungen)
    neu = [kontrolle[k]['ersatz']['alle']['ersetzt'] for k in NAMEN.values()]
    kontrolle['Kontrast'] = ersatz(haupt['Kontrast']['mittel'], neu[0]-neu[1])
    return dict(gueltig=True, paare=paare, ziehungen=ziehungen, haupt=haupt,
                besitz=besitz, kontrolle=kontrolle)


def fmt(x):
    return f'{x:.4f}'.replace('.', ',')


def markdown(e):
    zeilen = ['# Gebietsdiagnose mit KataGo', '', f"Commit `{e['commit']}`, Lauf {e['lauf']}", '']
    if not e['gueltig']:
        return '\n'.join(zeilen + ['KEIN URTEIL', '', e['grund']])
    zeilen += ['Gültig. Je Gegner 480 Partien, davon 240 je KI-Farbe. 64 Besuche.',
               'Alle Vorzeichen aus KI-Sicht. d misst die Änderung des Vorsprungs von 100 bis 200.',
               'Kontrast = d gegen GNU Go minus d gegen Fuego. P1 verwendet GNU Gos Zählung.',
               'Die Verläufe enthalten die Züge beider Seiten. Eine Ursache folgt daraus nicht.',
               '', '| Vergleich | Punkte | 95-%-Intervall | Richtung |', '|---|---:|---|---|']
    for k, v in e['haupt'].items():
        zeilen.append(f"| {k} | {fmt(v['mittel'])} | [{fmt(v['unten'])}, {fmt(v['oben'])}] | {v['richtung']} |")
    zeilen += ['', '## Besitzänderung 100 bis 200', '',
               'Besitzwerte sind keine Punkte. Die Klasse richtet sich nach dem Wert bei 100.', '',
               '| Gegner | Klasse und Lage | Felder gesamt | Summe | Je Partie |', '|---|---|---:|---:|---:|']
    for name, gruppen in e['besitz'].items():
        for k, v in gruppen.items():
            zeilen.append(f"| {name} | {k} | {v['felder']} | {fmt(v['summe'])} | {fmt(v['jePartie'])} |")
    zeilen += ['', '## Kontrolle', '', 'Differenzen als Wiederholung minus Erstwert.']
    for name in NAMEN.values():
        v = e['kontrolle'][name]
        zeilen += ['', f"### {name}, {v['anzahl']} wiederholte Partien", '',
                   f"Δd im Mittel {fmt(v['mittel'])}, absolut im Mittel {fmt(v['absolut'])}, "
                   f"absolutes Maximum {fmt(v['maximum'])}.", '',
                   'Mittlere absolute Abweichung je Feld nach Halbzug ' +
                   ', '.join(f'{t} ({fmt(x)})' for t, x in v['besitz'].items())]
    zeilen += ['', '### Ersatz durch Wiederholungen', '',
               '| Vergleich | Erstwert | Mit Ersatz | Änderung | Richtung gewechselt |', '|---|---:|---:|---:|---|']
    reihen = [(name+' '+k, v) for name in NAMEN.values()
               for k, v in e['kontrolle'][name]['ersatz'].items()]
    for k, v in reihen + [('Kontrast', e['kontrolle']['Kontrast'])]:
        zeilen.append(f"| {k} | {fmt(v['erst'])} | {fmt(v['ersetzt'])} | {fmt(v['aenderung'])} | "
                      f"{'instabil' if v['instabil'] else 'nein'} |")
    return '\n'.join(zeilen)+'\n'


def erstellen(ziel):
    ziel.mkdir(exist_ok=True)
    meta = dict(commit=os.environ['GITHUB_SHA'], lauf=os.environ['GITHUB_RUN_ID'])
    try:
        for schritt in ("ANALYSE", "DOWNLOAD"):
            m.pruefe(os.environ.get(schritt) == "success", f"{schritt} fehlgeschlagen, siehe Actions-Protokoll")
        partien = m.archiv()
        e = dict(auswerten(partien, laden(partien)), **meta)
        json.dumps(e, allow_nan=False)
    except Exception as fehler:
        e = dict(gueltig=False, grund=f'{type(fehler).__name__} {fehler}', **meta)
    (ziel/'ergebnis.json').write_text(json.dumps(e, ensure_ascii=False, indent=2, allow_nan=False))
    (ziel/'bericht.md').write_text(markdown(e))
    return e['gueltig']


if __name__ == '__main__':
    raise SystemExit(0 if erstellen(Path('ergebnisse')) else 1)
