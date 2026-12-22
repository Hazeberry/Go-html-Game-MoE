# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Manueller Actions-Auftrag für Stufe E."""
import gzip
import json
import os
from pathlib import Path
import sys
import time

import bericht_e
import messung_e
import plan
import statistik_e
from plan import b, c, pruefe, stufe_b

ROH = Path('roh')


def meta():
    modus = os.environ['MODUS']
    pruefe(modus in ('zeitprobe', 'hauptlauf'), 'Modus')
    return dict(modus=modus, commit=os.environ['GITHUB_SHA'], lauf=os.environ['GITHUB_RUN_ID'],
                stand=b.STAND, html=b.QUELLEN['index.html'], quelleD=plan.LAUF_D, shaD=plan.SHA,
                archiv={k: b.a.SHA[k] for k in ('g', 'f', 'cfg')}, programm=b.a.PROGRAMM, netz=b.a.NETZ)


def jobs(modus, teilung):
    if modus == 'zeitprobe':
        return {teilung['probe']: 'hw'}
    return {p: 'hw' if p in teilung['kontrollen'] else 'h' for p in plan.BLOECKE}


def erheben(auftrag):
    start = time.monotonic()
    kopf = meta()
    ROH.mkdir(exist_ok=True)
    env = stufe_b.umgebung()
    cmd = stufe_b.befehl()
    material = plan.laden()
    teilung = plan.aufteilung(material)
    p = teilung['probe'] if auftrag == 'probe' else int(auftrag)
    auftraege = jobs(kopf['modus'], teilung)
    pruefe(p in auftraege and (auftrag == 'probe') == (kopf['modus'] == 'zeitprobe'), 'Block oder Modus')
    daten = plan.block(material, p)
    eingaben = time.monotonic()-start
    for art in auftraege[p]:
        key = f'{p}-{art}'
        roh = dict(kopf=kopf, key=key, umgebung=env, zeit={}, plan=teilung, gruppen={},
                   eingaben=eingaben, einrichtung=float(os.environ['EINRICHTUNG']))
        try:
            messung_e.durchgang(daten, roh, cmd)
            print(key, len(daten), 'Fälle', roh['zeit'])
        except Exception as exc:
            roh['fehler'] = f'{type(exc).__name__} {exc}'
            raise
        finally:
            stufe_b.schreiben(ROH/f'{key}.json.gz', roh)


def lesen(pfad):
    with gzip.open(pfad) as f:
        return c.lesen(f.read())


def bericht():
    kopf = meta()
    versuch = int(os.environ['GITHUB_RUN_ATTEMPT'])
    material = plan.laden()
    teilung = plan.aufteilung(material)
    auftraege = jobs(kopf['modus'], teilung)
    soll = {ROH/f'{p}-{art}.json.gz' for p, arten in auftraege.items() for art in arten}
    ist = set(ROH.iterdir())
    if ist != soll:
        for pfad in sorted(ist):
            if not pfad.name.endswith('.json.gz'):
                continue
            roh = lesen(pfad)
            if 'fehler' in roh:
                raise ValueError(f"{pfad.name} {roh['fehler']}")
        raise ValueError(f'Abweichende Dateien {sorted(soll ^ ist)}')
    zeilen, bilder, zeiten, systeme = [], {}, {}, {}
    for p, arten in auftraege.items():
        daten = plan.block(material, p)
        for art in arten:
            key = f'{p}-{art}'
            try:
                roh = lesen(ROH/f'{key}.json.gz')
                if 'fehler' in roh:
                    raise ValueError(roh['fehler'])
                pruefe(roh['kopf'] == kopf and roh['key'] == key and roh['plan'] == teilung, 'Herkunft')
                env = roh['umgebung']
                pruefe(all(env[k] for k in ('cpu', 'python', 'node', 'job', 'runner'))
                       and env['katago'] == '1.18.1' and 1 <= int(env['versuch']) <= versuch, 'Umgebung')
                if art == 'w':
                    pruefe(env == systeme[f'{p}-h'], 'anderer Job oder Runner')
                systeme[key] = env
                stellen = messung_e.durchgang(daten, roh)
                pruefe(all(plan.zahl(roh[k]) and roh[k] >= 0 for k in ('eingaben', 'einrichtung')), 'Zeiten')
                zeiten[key] = roh['zeit'] | dict(eingaben=roh['eingaben'], einrichtung=roh['einrichtung'])
                for ort, z in stellen.items():
                    karten = roh['karten'][ort]
                    if art == 'h':
                        bilder[ort] = karten
                    else:
                        pruefe(all(karten[k] == bilder[ort][k] for k in ('S','B1','K1')), f'{ort} Wiederholung')
                    if kopf['modus'] == 'hauptlauf':
                        zeilen.append(statistik_e.fall(z, karten) | dict(art=art))
            except Exception as exc:
                raise ValueError(f'{key} {exc}') from exc
    for schritt in ('ANALYSE', 'DOWNLOAD'):
        pruefe(os.environ.get(schritt) == 'success', schritt+' fehlgeschlagen')
    e = dict(**kopf, versuch=versuch, gueltig=True, plan=teilung, zeiten=zeiten, systeme=systeme)
    if kopf['modus'] == 'zeitprobe':
        e['jobstunden'] = bericht_e.hochrechnung(zeiten, teilung)
    else:
        e.update(statistik_e.auswerten([z for z in zeilen if z['art'] == 'h'],
                                      [z for z in zeilen if z['art'] == 'w']))
    return e, zeilen, bilder


def sichern(ziel):
    ziel.mkdir(exist_ok=True)
    for name in ('faelle.csv', 'beispiele.md'):
        (ziel/name).unlink(missing_ok=True)
    try:
        e, zeilen, bilder = bericht()
        text = bericht_e.markdown(e)
        daten = json.dumps(e, indent=2, allow_nan=False, ensure_ascii=False)
        if e['modus'] == 'hauptlauf':
            bericht_e.tabellen(ziel, e, zeilen, bilder)
    except Exception as exc:
        for name in ('faelle.csv', 'beispiele.md'):
            (ziel/name).unlink(missing_ok=True)
        e = dict(**meta(), versuch=int(os.environ['GITHUB_RUN_ATTEMPT']), gueltig=False,
                 grund=f'{type(exc).__name__} {exc}')
        text = bericht_e.markdown(e)
        daten = json.dumps(e, indent=2, ensure_ascii=False)
    (ziel/'bericht.md').write_text(text, encoding='utf8')
    (ziel/'ergebnis.json').write_text(daten+'\n', encoding='utf8')
    return e['gueltig']


if __name__ == '__main__':
    if sys.argv[1:] == ['bericht']:
        sys.exit(0 if sichern(Path('ergebnisse')) else 1)
    if len(sys.argv) != 3 or sys.argv[1] != 'block':
        sys.exit('Aufruf: lauf_e.py block <probe|Paar> oder lauf_e.py bericht')
    erheben(sys.argv[2])
