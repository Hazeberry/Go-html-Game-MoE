# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Bericht und maschinenlesbare Ausgabe für den manuellen Actions-Lauf."""
import csv
import json
import os
from pathlib import Path
import platform
import sys

import archiv
from auswertung_c import auswerten


def fmt(x):
    return '–' if x is None else f'{x:.4f}'.replace('.', ',')


def zeilen(name, e):
    k = e['kontrolle']
    yield f"## {name} · {e['n']} Vorschläge · Priorität {e['prioritaet']}"
    yield ''
    yield '| Vergleich | Punkte | 95-%-Intervall | Mit Ersatz |'
    yield '| --- | ---: | --- | ---: |'
    for feld, x in e['intervalle'].items():
        grenze = fmt(x['unten'])+' bis '+fmt(x['oben'])
        yield f"| {feld} | {fmt(x['mittel'])} | {grenze} | {fmt(k['werte'][feld])} |"
    yield ''
    yield (f"Kontrolle in 30 Fällen mit {k['eintritte']} Eintritten, {k['austritte']} Austritten "
           f"und {k['wechsel']} Wechseln zwischen den beiden Ranggruppen. "
           f"Mit Ersatz bleiben {k['n']} Fälle in der Auswahl. "
           f"Richtung bestätigt {'ja' if e['richtungBestaetigt'] else 'nein'}.")
    yield ''
    yield '| Rang | n | Anteil | Partien | Blöcke | Δ > 0 | Δ = 0 | Δ < 0 | Mittel Δ | Median Δ | Beitrag |'
    yield '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
    for feld, x in (e['gruppen'] | e['kumulativ']).items():
        yield (f"| {feld} | {x['n']} | {fmt(x['anteil'])} | {x['partien']} | {x['bloecke']} | "
               f"{x['positiv']} | {x['null']} | {x['negativ']} | {fmt(x['mittel'])} | "
               f"{fmt(x['median'])} | {fmt(x['beitrag'])} |")
    yield ''
    yield '| Kennzahl | Q1 | Median | Q3 |'
    yield '| --- | ---: | ---: | ---: |'
    for feld, werte in e['quartile'].items():
        yield '| '+feld+' | '+' | '.join(map(fmt, werte))+' |'
    yield ''
    yield '| Breite | Aufgenommen | Anteil | Beitrag | Trotz passendem Rang draußen |'
    yield '| --- | ---: | ---: | ---: |'
    for b, x in e['breiten'].items():
        yield (f"| {b} | {x['n']} | {fmt(x['anteil'])} | {fmt(x['beitrag'])} | "
               f"{x['trotzRangDraussen']} |")
    yield ''


def markdown(e):
    text = ['# KataGo-Rangdiagnose', '',
            f"Commit `{e['commit']}`, Lauf {e['lauf']}, Versuch {e['versuch']}, Python {e['python']}.",
            f"Quelle ist Stufe B, Lauf {e['quelle']['lauf']}. Prüfsummen stehen in ergebnis.json.", '']
    if not e['gueltig']:
        return '\n'.join(text+['**KEIN URTEIL**', '', e['grund']])+'\n'
    text += [f"Gültig. Gemeinsame Priorität für die weitere Untersuchung **{e['gemeinsam']}**.",
             '', '17–32 bezeichnet die Auswahl an der Grenze, ab 33 die Bewertung weiter hinten.',
             'D ist der Beitrag von 17–32 minus dem ab 33, jeweils in Punkten je Entscheidung '
             'über alle 240 Fälle je Gegner. Positive Δ begünstigen KataGos Vorschlag. '
             'Die Intervalle beruhen auf 10 000 Ziehungen über die 24 vollständigen Blöcke.',
             '', 'Anteile beziehen sich auf die Auswahl des jeweiligen Gegners und liegen zwischen 0 und 1. '
             'Die Zeilen „bis“ sind kumulativ. r ist der Rang vor dem Netz, L die Listenlänge, '
             'relativ steht für (r − 16) / (L − 16). Ein Strich bezeichnet fehlende Werte.',
             '', 'Die statische Aufnahme bei Breite 24 oder 32 sagt nichts über Besuche, '
             'Zugwahl oder Spielstärke aus. Die Punktbeiträge sind keine Partieverluste.', '']
    for name, gegner in e['gegner'].items():
        text.extend(zeilen(name, gegner))
    return '\n'.join(text)


def sichern(quelle, ziel):
    ziel.mkdir(parents=True, exist_ok=True)
    tabelle = ziel/'faelle.csv'
    tabelle.unlink(missing_ok=True)
    meta = dict(commit=os.environ['GITHUB_SHA'], lauf=os.environ['GITHUB_RUN_ID'],
                versuch=os.environ['GITHUB_RUN_ATTEMPT'], python=platform.python_version(),
                quelle=archiv.HERKUNFT, pfad=str(archiv.QUELLE), soll=archiv.SHA, gelesen={})
    try:
        daten, referenz = archiv.laden(quelle, meta['gelesen'])
        e = dict(**meta, gueltig=True, **auswerten(daten, referenz))
        text = markdown(e)
        ausgabe = json.dumps(e, ensure_ascii=False, allow_nan=False, indent=2)
        with tabelle.open('w', encoding='utf-8', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=list(daten[0]), lineterminator='\n')
            writer.writeheader()
            for zeile in daten:
                writer.writerow({k: 'NA' if v is None else v for k, v in zeile.items()})
    except Exception as exc:
        tabelle.unlink(missing_ok=True)
        e = dict(**meta, gueltig=False, grund=f'{type(exc).__name__} {exc}')
        text = markdown(e)
        ausgabe = json.dumps(e, ensure_ascii=False, indent=2)
    (ziel/'ergebnis.json').write_text(ausgabe+'\n', encoding='utf-8')
    (ziel/'bericht.md').write_text(text, encoding='utf-8')
    return e['gueltig']


if __name__ == '__main__':
    sys.exit(0 if sichern(archiv.QUELLE, Path('ergebnisse')) else 1)
