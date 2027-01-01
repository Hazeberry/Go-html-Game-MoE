# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""GitHub Actions – Block erheben oder ausschließlich gespeicherte Daten prüfen."""
import gzip
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import time

import diagnose as d
from diagnose import a, pruefe
from auswertung_b import auswerten, markdown

ROH = Path('roh')


def meta():
    modus = os.environ['MODUS']
    pruefe(modus in ('zeitprobe', 'hauptlauf'), 'Auftrag')
    return dict(commit=os.environ['GITHUB_SHA'], lauf=os.environ['GITHUB_RUN_ID'], modus=modus,
                sha=a.SHA, programm=a.PROGRAMM, netz=a.NETZ, stand=d.STAND, quellen=d.QUELLEN)


def plan(modus):
    return d.BLOECKE[:1] if modus == 'zeitprobe' else d.BLOECKE


def arten(p):
    return 'hw' if p in d.BLOECKE[:3] else 'h'


def schreiben(pfad, daten):
    with gzip.open(pfad, 'wt', encoding='utf8') as f:
        json.dump(daten, f, ensure_ascii=False, allow_nan=False)


def befehl():
    tmp = Path(os.environ['RUNNER_TEMP'])
    modell = tmp/'netz'/os.environ['NETZ_DATEI']
    pruefe(a.sha(modell.read_bytes()) == a.NETZ and a.sha((tmp/'katago/katago').read_bytes()) == a.PROGRAMM,
           'Prüfsumme Netz/KataGo')
    return [tmp/'katago/squashfs-root/AppRun', 'analysis', '-model', modell, '-config', a.CFG]


def replay(p, ohne):
    proc = subprocess.run(['node', d.HIER/'replay.js'], input=json.dumps(dict(p, ohne=ohne)),
                          text=True, capture_output=True, timeout=900)
    pruefe(proc.returncode == 0, f'Historisches Nachspiel {p["nr"]} {proc.stderr[-1200:]}')
    return json.loads(proc.stdout)


def katago(cmd, fragen):
    if not fragen:
        return []
    daten = ''.join(json.dumps(q)+'\n' for q in fragen.values())
    proc = subprocess.run(cmd, input=daten, text=True, capture_output=True, timeout=1200)
    pruefe(proc.returncode == 0, f'KataGo {next(iter(fragen))} {proc.stderr[-1200:]}')
    return [json.loads(z) for z in proc.stdout.splitlines()]


def blockdaten(p, art, partien):
    return dict(**meta(), block=p, art=art, auswahl=partien)


def cpu_modell():
    cpuinfo = Path('/proc/cpuinfo')
    if cpuinfo.exists():
        return next(l.split(':', 1)[1].strip() for l in cpuinfo.read_text().splitlines()
                    if l.startswith('model name'))
    if sys.platform == 'darwin':
        return subprocess.check_output(['sysctl', '-n', 'machdep.cpu.brand_string'], text=True).strip()
    modell = platform.processor()
    pruefe(modell, 'CPU-Modell weder in /proc/cpuinfo noch über sysctl lesbar')
    return modell


def umgebung():
    cpu = cpu_modell()
    return dict(cpu=cpu, python=platform.python_version(),
                node=subprocess.check_output(['node', '--version'], text=True).strip(),
                katago='1.18.1', versuch=os.environ['GITHUB_RUN_ATTEMPT'], job=os.environ['GITHUB_JOB'],
                runner=os.environ['RUNNER_NAME'])


def erheben(p, material, cmd):
    pruefe(p in plan(meta()['modus']), f'Block {p}')
    partien = d.auswahl(material, p)
    env = umgebung()
    ROH.mkdir(exist_ok=True)
    for art in arten(p):
        key = f'{p}-{art}'
        zeiten = {}
        daten = dict(kopf=blockdaten(p, art, partien), umgebung=env, zeit=zeiten, gruppen={})
        try:
            for feld in (['replay', 'ohne'] if meta()['modus'] == 'zeitprobe' else ['replay']):
                start = time.monotonic()
                daten[feld] = {}
                for name, partie in partien.items():
                    try:
                        daten[feld][name] = replay(partie, feld == 'ohne')
                    except Exception as fehler:
                        raise ValueError(f'{name} {feld} {fehler}') from fehler
                zeiten[feld] = time.monotonic()-start
            stellen = d.replay_pruefen(partien, daten['replay'])
            if 'ohne' in daten:
                d.replay_pruefen(partien, daten['ohne'], True)

            def analysieren(rolle, fragen):
                start = time.monotonic()
                roh = katago(cmd, fragen)
                zeiten[rolle] = time.monotonic()-start
                daten['gruppen'][rolle] = dict(fragen=fragen, roh=roh)
                return roh

            d.vergleichen(stellen, key, analysieren)
            print(key, 'Sekunden', zeiten)
        except Exception as fehler:
            daten['fehler'] = str(fehler)
            raise
        finally:
            schreiben(ROH/f'{key}.json.gz', daten)


def laden(material, p, art):
    key = f'{p}-{art}'
    with gzip.open(ROH/f'{key}.json.gz') as f:
        daten = json.load(f)
    if 'fehler' in daten:
        raise ValueError(daten['fehler'])
    partien = d.auswahl(material, p)
    pruefe(daten['kopf'] == blockdaten(p, art, partien), 'Herkunft oder Auswahl')
    env = daten['umgebung']
    pruefe(all(env[k] for k in ('cpu', 'node', 'python', 'job', 'runner', 'versuch'))
           and env['katago'] == '1.18.1', 'Umgebung')
    stellen = d.replay_pruefen(partien, daten['replay'])
    probe = meta()['modus'] == 'zeitprobe'
    if probe:
        d.replay_pruefen(partien, daten['ohne'], True)
    pruefe(set(daten['zeit']) == ({'replay', 'v', 'K', 'A'} | ({'ohne'} if probe else set()))
           and all(d.zahl(v) and v >= 0 for v in daten['zeit'].values()), 'Zeiten')
    pruefe(set(daten['gruppen']) == {'v', 'K', 'A'}, 'Anfragegruppen')

    def lesen(rolle, fragen):
        gruppe = daten['gruppen'][rolle]
        pruefe(list(gruppe['fragen'].items()) == list(fragen.items()), f'Anfragen {rolle}')
        return gruppe['roh']

    return daten, d.vergleichen(stellen, key, lesen)


def bericht():
    kopf = meta()
    material = d.archiv()
    bloecke, zeiten, systeme = {}, {}, {}
    erwartet = {(p, art) for p in plan(kopf['modus']) for art in arten(p)}
    soll = {ROH/f'{p}-{art}.json.gz' for p, art in erwartet}
    ist = set(ROH.iterdir())
    if soll != ist:
        # Nach einem Abbruch kann auch der folgende Kontrollblock fehlen.
        # Die konkrete Ursache des Abbruchs hat Vorrang.
        for pfad in sorted(soll & ist):
            with gzip.open(pfad) as f:
                daten = json.load(f)
            if 'fehler' in daten:
                raise ValueError(f"{pfad.name} {daten['fehler']}")
        raise ValueError(f'Abweichende Dateien {sorted(soll ^ ist)}')
    for p in plan(kopf['modus']):
        for art in arten(p):
            key = f'{p}-{art}'
            try:
                daten, faelle = laden(material, p, art)
                if art == 'h':
                    original = daten
                else:
                    pruefe(daten['umgebung'] == original['umgebung'], 'anderer Job oder Runner')
                    for name, r in daten['replay'].items():
                        pruefe(original['replay'][name] == r, f'Wiederholung des Nachspiels {name}')
                pruefe(len(faelle) == 20, 'Entscheidungszahl')
                bloecke[p, art] = faelle
                zeiten[key] = daten['zeit']
                systeme[key] = daten['umgebung']
            except Exception as fehler:
                raise ValueError(f'{key} {fehler}') from fehler
    for schritt in ('ANALYSE', 'DOWNLOAD'):
        pruefe(os.environ.get(schritt) == 'success', f'{schritt} fehlgeschlagen')
    e = dict(**kopf, gueltig=True, zeiten=zeiten, systeme=systeme)
    if kopf['modus'] == 'hauptlauf':
        e['gegner'] = {name: auswerten(bloecke, g) for g, name in [('g', 'GNU Go'), ('f', 'Fuego')]}
        e['faelle'] = {f'{p}-{art}': v for (p, art), v in bloecke.items()}
    return e


def sichern(ziel):
    ziel.mkdir(exist_ok=True)
    try:
        ergebnis = bericht()
        text = markdown(ergebnis)
        daten = json.dumps(ergebnis, indent=2, allow_nan=False, ensure_ascii=False)
    except Exception as fehler:
        ergebnis = dict(**meta(), gueltig=False, grund=f'{type(fehler).__name__} {fehler}')
        text = markdown(ergebnis)
        daten = json.dumps(ergebnis, indent=2, ensure_ascii=False)
    (ziel/'ergebnis.json').write_text(daten)
    (ziel/'bericht.md').write_text(text)
    return ergebnis['gueltig']


if __name__ == '__main__':
    if sys.argv[1:] == ['bericht']:
        sys.exit(0 if sichern(Path('ergebnisse')) else 1)
    if len(sys.argv) != 3 or sys.argv[1] != 'block':
        sys.exit('Aufruf: lauf.py block <Paar> oder lauf.py bericht')
    erheben(int(sys.argv[2]), d.archiv(), befehl())
