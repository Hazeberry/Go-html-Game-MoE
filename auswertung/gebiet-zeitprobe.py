# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Zeitprobe gemäß docs/katago-gebiet-vorabfestlegung.md §6."""
import gzip
import hashlib
import json
import math
import os
from pathlib import Path
import statistics
import subprocess
import time

HASH = {
    'g': '07513291511199d98b2574496c9ace176321cc5ff928b69545dcad8b4b19157b',
    'f': 'aa988bd338b792b805c8998439e2c204e60541a6557f1b1dad1b63ba214d44df',
}


def pruefe(ok, grund):
    if not ok:
        raise ValueError(grund)


def eingaben():
    fragen = {}
    for gegner, sha in HASH.items():
        datei = Path(f'docs/daten/muster-ohne-vorgabe/lauf1/{gegner}-D.jsonl.gz')
        pruefe(hashlib.sha256(datei.read_bytes()).hexdigest() == sha, datei)
        with gzip.open(datei) as f:
            for nr, farbe in enumerate('WS', 1):
                p = json.loads(next(f))
                pruefe((p['nr'], p['wirFarbe'], p['beginnt'], p['komi'], p['vorgabe'])
                       == (nr, farbe, 'S', 7.5, 0), (gegner, nr))
                for t in (80, 100, 120, 160, 200):
                    moves = [['BW'[i % 2], z] for i, z in enumerate(p['zuege'][:t])]
                    pruefe(len(moves) == t, (gegner, nr, t))
                    key = f'{gegner}{nr}-{t}'
                    fragen[key] = dict(id=key, moves=moves, rules='chinese', komi=7.5,
                                       boardXSize=19, boardYSize=19, analyzeTurns=[t],
                                       includeOwnership=True)
    return fragen


def lauf(fragen, budget, befehl):
    daten = ''.join(json.dumps(dict(q, maxVisits=budget)) + '\n' for q in fragen.values())
    start = time.monotonic()
    p = subprocess.run(befehl, input=daten, text=True, stdout=subprocess.PIPE, check=True)
    sek = time.monotonic() - start
    werte = {}
    for zeile in p.stdout.splitlines():
        a = json.loads(zeile)
        k = a.get('id')
        pruefe(k in fragen and k not in werte and not any(
            x in a for x in ('warning', 'error')) and not a.get('isDuringSearch'), zeile[:250])
        r = a['rootInfo']
        pruefe(a['turnNumber'] == len(fragen[k]['moves']) and r['currentPlayer'] == 'B'
               and r['visits'] >= budget, (k, r))
        o = a['ownership']
        pruefe(len(o) == 361 and all(-1 <= v <= 1 for v in o)
               and math.isfinite(r['scoreLead']), k)
        werte[k] = r['scoreLead'] * (-1 if k[1] == '1' else 1)
    pruefe(werte.keys() == fragen.keys(), 'Antworten unvollständig')
    print(f'{budget} Besuche | {sek:.2f} s | {sek / 15:.3f} Jobstunden für 240 Blöcke')
    return [werte[k+'-200'] - werte[k+'-100'] for k in ('g1', 'g2', 'f1', 'f2')]


if __name__ == '__main__':
    tmp = Path(os.environ['RUNNER_TEMP'])
    cmd = [tmp/'katago/squashfs-root/AppRun', 'analysis', '-model',
           tmp/'netz'/os.environ['NETZ_DATEI'], '-config', 'auswertung/k3-katago.cfg']
    fragen = eingaben()
    a, b, c, d = [lauf(fragen, n, cmd) for n in (16, 64, 64, 128)]
    for name, x, y in [('16/64', a, b), ('64/64', b, c), ('64/128', b, d)]:
        diff = [abs(i-j) for i, j in zip(x, y)]
        print(f'{name} | absolute Differenz d | Mittel {statistics.mean(diff):.3f} | Max {max(diff):.3f}')
