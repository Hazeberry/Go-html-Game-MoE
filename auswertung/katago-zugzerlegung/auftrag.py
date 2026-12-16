# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Nachspiel pro Block und Kontrolle gegen Stufen B und C."""
import csv
import gzip
import json
import os
from pathlib import Path
import platform
import re
import subprocess
import tarfile

from zerlegung import c, fall, pruefe, wurzel

HIER = Path(__file__).resolve().parent
ROH = Path('roh')
QUELLE = Path('docs/daten/katago-rangdiagnose/lauf1')
SHA = {'faelle.csv': '0455f601f855250f76114294cfae9b0dd85beeed1b0dff95dc57b94419cac639',
       'ergebnis.json': '6f25c6619d027a4e72b08f092825c99455ea8611db67fe83d377c5283f7cd8d8'}


def meta():
    return dict(commit=os.environ['GITHUB_SHA'], lauf=os.environ['GITHUB_RUN_ID'],
                versuch=int(os.environ['GITHUB_RUN_ATTEMPT']), python=platform.python_version(),
                quelleB=c.HERKUNFT, shaB=c.SHA, shaC=SHA, laufC='49537407061')


def eingaben():
    for basis, summen in [(c.QUELLE, c.SHA), (QUELLE, SHA)]:
        for name, sha in summen.items():
            pruefe(c.b.a.sha((basis/name).read_bytes()) == sha, f'Prüfsumme {basis/name}')
    e = c.lesen((QUELLE/'ergebnis.json').read_bytes())
    pruefe(e['lauf'] == '49537407061' and e['commit'] == 'c8e637119f2bad7d221fa6fa38bb62758fa9ebde'
           and e['gueltig'] is True and e['quelle'] == c.HERKUNFT and e['gelesen'] == c.SHA, 'Stufe C')


def auswahl():
    # Stufe C rekonstruiert die Zuordnung nochmals aus den ungerundeten B-Daten.
    zeilen, _ = c.laden(c.QUELLE, {})
    with (QUELLE/'faelle.csv').open(encoding='utf-8', newline='') as f:
        csvdaten = csv.DictReader(f, strict=True)
        pruefe(csvdaten.fieldnames == list(zeilen[0]), 'CSV-Spalten')
        csvzeilen = c.eindeutig(((z['block'], z['art'], z['ort']), z) for z in csvdaten)
    result = {}
    for z in zeilen:
        key = str(z['block']), z['art'], z['ort']
        ist = csvzeilen.pop(key, None)
        pruefe(ist == {k: 'NA' if v is None else str(v) for k, v in z.items()}, f'CSV {key}')
        result[key] = z
    pruefe(not csvzeilen and len(result) == 540, 'CSV-Umfang')
    return result


def archivblock(p):
    with tarfile.open(c.QUELLE/'rohdaten.tar', 'r:') as tar:
        with tar.extractfile(f'roh/{p}-h.json.gz') as f:
            daten = c.lesen(gzip.decompress(f.read()))
    pruefe(len(dict(c.partien(daten, p, 'h'))) == 20, f'Auswahl {p}')
    return daten


def spielen(spiel, kontrolle):
    proc = subprocess.run(['node', HIER/'messung.js'], text=True, capture_output=True,
                          input=json.dumps(dict(spiel, kontrolle=kontrolle)), timeout=600)
    pruefe(proc.returncode == 0, proc.stderr[:1500] or 'Node fehlgeschlagen')
    return c.lesen(proc.stdout)


def abgleich(d, original, kontrolle=None):
    pruefe(d['replay'] == original, 'Nachspiel weicht von Stufe B ab')
    c.schluessel(d['messung'], original['messung'], 'Messstellen')
    c.schluessel(d['zufallsfolge'], [str(t) for t, _ in original['zuege']], 'Zufallsfolge')
    for t, (n, wert) in d['zufallsfolge'].items():
        pruefe(type(n) is int and n >= 0 and re.fullmatch('[0-9a-f]{64}', wert), f'Zufall {t}')
    if kontrolle is not None:
        pruefe(kontrolle['replay'] == original and kontrolle['messung'] == {}, 'Kontrollprotokoll')
        pruefe(d['zufallsfolge'] == kontrolle['zufallsfolge'], 'Zufallsstrom verändert')


def erheben(p):
    pruefe(p in c.BLOECKE, 'Block außerhalb des Plans')
    ROH.mkdir(exist_ok=True)
    roh = dict(**meta(), block=p, partien={}, kontrolle={})
    ort = str(p)
    try:
        eingaben()
        daten = archivblock(p)
        roh['node'] = subprocess.check_output(['node', '--version'], text=True).strip()
        for name, spiel in daten['kopf']['auswahl'].items():
            ort = f'{p} {name}'
            if p == 181:
                roh['kontrolle'][name] = spielen(spiel, True)
            roh['partien'][name] = spielen(spiel, False)
            abgleich(roh['partien'][name], daten['replay'][name], roh['kontrolle'].get(name))
    except Exception as exc:
        roh['fehler'] = f'{ort} {type(exc).__name__} {exc}'
        raise
    finally:
        with gzip.open(ROH/f'{p}.json.gz', 'wt', encoding='utf-8') as f:
            json.dump(roh, f, ensure_ascii=False, allow_nan=False)


def letzter_stein(zuege):
    return next((c.b.index(z) for z in reversed(zuege) if z != 'pass'), -1)


def blockpruefung(p, roh, daten, tabelle):
    if 'fehler' in roh:
        raise ValueError(roh['fehler'])
    for k, v in meta().items():
        if k not in ('python', 'versuch'):
            pruefe(roh[k] == v, f'Herkunft {k}')
    pruefe(roh['block'] == p and roh['node'] and roh['python']
           and 1 <= roh['versuch'] <= meta()['versuch'], 'Blockmetadaten')
    partien = daten['kopf']['auswahl']
    c.schluessel(roh['partien'], partien, 'Partien')
    c.schluessel(roh['kontrolle'], partien if p == 181 else [], 'Kontrollen')
    for name, spiel in partien.items():
        ort = name
        d = roh['partien'][name]
        original = daten['replay'][name]
        try:
            abgleich(d, original, roh['kontrolle'].get(name))
            for t in spiel['zeiten']:
                ort = f'{name}-{t}'
                anker = letzter_stein(spiel['zuege'][:t-1])
                root = wurzel(d['messung'][str(t)], original['messung'][str(t)], anker)
                for art in ('hw' if p in c.KONTROLLEN else 'h'):
                    key = (str(p), art, f'{name}-{t}')
                    ort = f'{art} {name}-{t}'
                    yield fall(tabelle.pop(key), root)
        except Exception as exc:
            raise ValueError(f"{ort} {exc}") from exc


def pruefen():
    eingaben()
    tabelle = auswahl()
    zeilen, versionen = [], {}
    c.schluessel([x.name for x in ROH.iterdir()], [f'{p}.json.gz' for p in c.BLOECKE], 'Rohdateien')
    for p in c.BLOECKE:
        try:
            with gzip.open(ROH/f'{p}.json.gz') as f:
                roh = c.lesen(f.read())
            zeilen.extend(blockpruefung(p, roh, archivblock(p), tabelle))
            versionen[p] = {k: roh[k] for k in ('node', 'python', 'versuch')}
        except Exception as exc:
            raise ValueError(f'Block {p} {exc}') from exc
    pruefe(not tabelle and len(zeilen) == 540, 'Fallumfang')
    pruefe(os.environ.get('ANALYSE') == os.environ.get('DOWNLOAD') == 'success', 'Jobs oder Download')
    return zeilen, versionen
