# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe C, §§2–3 und 7. Nur die beiden Dateien aus Stufe B lesen."""
import gzip
import hashlib
import io
import json
import sys
import tarfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'katago-zugdiagnose'))
import diagnose as b
from diagnose import BLOECKE, pruefe, zahl

QUELLE = Path('docs/daten/katago-zugdiagnose/lauf2')
SHA = {
    'ergebnis.json': '824055e126ac992784b8294bc96e0ef38eb886dd9de747c707b11f11ff9ba727',
    'rohdaten.tar': 'b056d8bd2f5abe3067b5703af8b68a1b21fe14bb0118a24745d63af2dc7c4aec',
}
HERKUNFT = dict(lauf='49513404365', modus='hauptlauf',
                commit='f471a6053599c79bd36e3f2f1982b8d045fff2f4',
                stand=b.STAND, quellen=b.QUELLEN, sha=b.a.SHA,
                programm=b.a.PROGRAMM, netz=b.a.NETZ)
GEGNER = {'g': 'GNU Go', 'f': 'Fuego'}
KONTROLLEN = BLOECKE[:3]
PLAN = [(p, art) for p in BLOECKE for art in ('hw' if p in KONTROLLEN else 'h')]


def gleich(x, y, ort):
    pruefe(zahl(x) and zahl(y) and abs(x-y) <= 1e-9, f'{ort} {x} statt {y}')


def schluessel(ist, soll, ort):
    diff = set(ist) ^ set(soll)
    pruefe(not diff, f'{ort} abweichende Schlüssel {sorted(diff)}')


def eindeutig(paare):
    obj = {}
    for k, v in paare:
        pruefe(k not in obj, f'Doppelter JSON-Schlüssel {k}')
        obj[k] = v
    return obj


def lesen(daten):
    def unzulaessig(x):
        raise ValueError(f'Keine endliche Zahl {x}')
    def endlich(x):
        wert = float(x)
        return wert if zahl(wert) else unzulaessig(x)
    return json.loads(daten, object_pairs_hook=eindeutig, parse_constant=unzulaessig, parse_float=endlich)


def kopf(vor, kinder, breite):
    # Nur die nachgerückten Kinder hinter der neuen Grenze belegen Plätze.
    n = min(len(vor), breite)
    neu = [i for i in kinder if i not in vor[:n]]
    return vor[:n-len(neu)] + neu


def aufnahme(vor, kinder, i, r):
    pruefe(16 < r <= len(vor) and vor[r-1] == i and i not in kinder, 'Rang oder Kind falsch')
    position = {z: j for j, z in enumerate(vor, 1)}
    ergebnis = {}
    for breite in (24, 32):
        m = sum(position[z] > breite for z in kinder)
        drin = r <= min(breite, len(vor)) - m
        pruefe(drin == (i in kopf(vor, kinder, breite)), f'Breite {breite}')
        ergebnis[f'bei{breite}'] = drin
    return ergebnis


def zuordnung(s, a, k, ort):
    kinder = [x[0] for x in s['start']]
    vor = s['vor']
    pruefe(all(type(z) is int for z in vor + s['nach'] + kinder + [x[0] for x in s['ende']]),
           'Index ist keine ganze Zahl')
    b.wurzel(s, a, ort)
    pruefe(kopf(vor, kinder, 16) == kinder and len(set(kinder)-set(vor[:16])) <= 4,
           'Kopf bei Breite 16')
    i = b.index(k)
    pruefe(i == -1 or i in s['legal'], 'Vorschlag illegal')
    r = vor.index(i)+1 if i in vor else None
    if r is not None:
        pruefe(b.gtp(vor[r-1]) == k, 'Rückwandlung Rang')
    grund = None
    werte = dict(bei24=None, bei32=None)
    if a == k:
        klasse = 'Gleich'
    elif k == 'pass':
        klasse = 'Pass'
    elif i in kinder:
        klasse = 'Vorhanden'
    else:
        klasse = 'Fehlt'
        if r is None:
            grund = 'nicht gelistet'
        elif r <= 16:
            grund = 'durch Netz heraus'
        else:
            grund = 'außerhalb'
            werte = aufnahme(vor, kinder, i, r)
    return dict(klasse=klasse, grund=grund, L=len(vor), r=r, netz=s['netz'], **werte)


def antworten(gruppen, rolle, fragen):
    gruppe = gruppen[rolle]
    schluessel(gruppe['fragen'], fragen, rolle)
    for key, q in fragen.items():
        pruefe(gruppe['fragen'][key] == q, f'Anfrage {key}')
    return b.antworten(fragen, gruppe['roh'])


def partien(daten, p, art):
    auswahl = daten['kopf']['auswahl']
    pruefe(daten['kopf'] == dict(**HERKUNFT, block=p, art=art, auswahl=auswahl), 'Herkunft')
    namen = [f'{g}{n}' for g in GEGNER for n in (2*p-1, 2*p)]
    schluessel(auswahl, namen, 'Auswahl')
    schluessel(daten['replay'], namen, 'Replay')
    for name in namen:
        spiel, spur = auswahl[name], daten['replay'][name]
        n, zuege = int(name[1:]), spiel['zuege']
        farbe = 'W' if n % 2 else 'S'
        zeiten = b.zeiten(p, n)
        pruefe(spiel['nr'] == n and spiel['wirFarbe'] == farbe and spiel['zeiten'] == zeiten
               and len(zuege) == 200 and spiel['seed'] == 22600000+n
               and spiel['ki'] == dict(mctsFixedSims=120, resignEnabled=0), f'Auswahl {name}')
        pruefe(spur['stand'] == b.STAND and spur['sha'] == b.QUELLEN and
               spur['zuege'] == [[t, z] for t, z in enumerate(zuege, 1) if t % 2 != n % 2],
               f'Archivzüge {name}')
        schluessel(spur['messung'], map(str, zeiten), name)
        for t in zeiten:
            yield f'{name}-{t}', (name[0], n, t, farbe, zuege[:t], spur['messung'][str(t)])


def block(daten, faelle, p, art):
    stellen = dict(partien(daten, p, art))
    schluessel(faelle, stellen, 'Fälle')
    gruppen = daten['gruppen']
    schluessel(gruppen, ('v', 'K', 'A'), 'Rollen')
    fragen = {}
    for ort, (_, _, _, _, zuege, _) in stellen.items():
        key = f'{p}-{art}-{ort}-v'
        fragen[key] = b.anfrage(key, zuege[:-1])
    v = antworten(gruppen, 'v', fragen)
    folgen = {'K': {}, 'A': {}}
    zeilen = []
    for ort, (g, n, t, farbe, zuege, spur) in stellen.items():
        key = f'{p}-{art}-{ort}'
        try:
            a = zuege[-1]
            top = [x['move'] for x in v[key+'-v']['moveInfos']
                   if type(x['order']) is int and x['order'] == 0]
            pruefe(len(top) == 1, 'Kein eindeutiger Vorschlag')
            k = 'pass' if top[0].lower() == 'pass' else top[0].upper()
            f = faelle[ort]
            z = zuordnung(spur, a, k, key)
            for feld, wert in dict(g=g, nr=n, t=t, farbe=farbe, A=a, K=k,
                                   klasse=z['klasse'], grund=z['grund']).items():
                pruefe(f.get(feld) == wert, f'{feld} weicht ab')
            if a == k:
                pruefe('wertK' not in f and 'wertA' not in f and f['delta'] == 0, 'Werte bei Gleich')
            else:
                for rolle, zug in [('K', k), ('A', a)]:
                    frage = key+'-'+rolle
                    folgen[rolle][frage] = b.anfrage(frage, zuege[:-1]+[zug])
            zeilen.append(dict(block=p, art=art, ort=ort, g=g, nr=n, t=t, farbe=farbe,
                               A=a, K=k, delta=f['delta'], **z))
        except Exception as exc:
            raise ValueError(f'{ort} {exc}') from exc
    werte = {rolle: antworten(gruppen, rolle, q) for rolle, q in folgen.items()}
    for z in zeilen:
        ort = z['ort']
        delta = 0
        if z['K'] != z['A']:
            sign = 1 if z['farbe'] == 'S' else -1
            for rolle in ('K', 'A'):
                key = f'{p}-{art}-{ort}-{rolle}'
                wert = sign * werte[rolle][key]['rootInfo']['scoreLead']
                gleich(faelle[ort].get('wert'+rolle), wert, key)
                delta += wert if rolle == 'K' else -wert
        gleich(z['delta'], delta, f'{ort} Δ')
    return zeilen


def laden(pfad, summen):
    dateien = {name: (pfad/name).read_bytes() for name in SHA}
    for name, daten in dateien.items():
        summen[name] = hashlib.sha256(daten).hexdigest()
    for name in SHA:
        pruefe(summen[name] == SHA[name], f'Prüfsumme {name}')
    e = lesen(dateien['ergebnis.json'])
    pruefe(e['gueltig'] is True and all(e[k] == v for k, v in HERKUNFT.items()), 'Herkunft JSON')
    schluessel(e['gegner'], GEGNER.values(), 'Gegner')
    schluessel(e['faelle'], [f'{p}-{art}' for p, art in PLAN], 'Blöcke')
    zeilen = []
    with tarfile.open(fileobj=io.BytesIO(dateien['rohdaten.tar']), mode='r:') as tar:
        namen = set()
        for m in tar:
            pruefe(m.name not in namen and (m.isdir() if m.name == 'roh' else m.isfile()),
                   f'Doppelter oder unzulässiger Archiveintrag {m.name}')
            namen.add(m.name)
        schluessel(namen - {'roh'}, [f'roh/{k}.json.gz' for k in e['faelle']], 'Roharchiv')
        for p, art in PLAN:
            key = f'{p}-{art}'
            try:
                with tar.extractfile(f'roh/{key}.json.gz') as f:
                    daten = lesen(gzip.decompress(f.read()))
                if art == 'h':
                    original = daten
                else:
                    pruefe(daten['kopf']['auswahl'] == original['kopf']['auswahl'], 'Wiederholung Auswahl')
                    for name, spur in original['replay'].items():
                        pruefe(spur == daten['replay'].get(name), f'Wiederholung Spur {name}')
                zeilen.extend(block(daten, e['faelle'][key], p, art))
            except Exception as exc:
                raise ValueError(f'{key} {exc}') from exc
    return zeilen, e['gegner']
