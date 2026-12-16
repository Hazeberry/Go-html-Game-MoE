# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe D. Manueller Actions-Lauf und Ergebnisdateien."""
import csv
import json
from pathlib import Path
import sys

import auftrag
from statistik import TERME, auswerten


def fmt(x):
    return '–' if x is None else f'{x:.4f}'.replace('.', ',')


def tabelle(f):
    z = {k: v for k, v in f.items() if k not in ('varianten', 'd', 'xB', 'xK')}
    for k in ('G', 'scoreB', 'scoreK', 'drin'):
        z[k] = f.get(k)
    for j, k in enumerate(TERME):
        for feld in ('d', 'xB', 'xK'):
            z[feld+'_'+k] = f[feld][j] if feld in f else None
    for k in (*TERME, 'alle'):
        for feld in ('r', 'drin', 'anders'):
            z[k+'_'+feld] = f.get('varianten', {}).get(k, {}).get(feld)
    return {k: v if v is not None else 'NA' for k, v in z.items()}


def wechsel(w):
    return f"{len(w['rein'])} / {len(w['raus'])}"


def gegner(name, e):
    yield f"## {name} · Priorität {e['prioritaet']}"
    yield ''
    k = e['ersatz']
    yield (f"Bei Ersatz der 30 Kontrollen umfasst die Auswahl {k['n']} Fälle "
           f"(Eintritte {k['ein']}, Austritte {k['aus']}).")
    yield ''
    yield '| Bestandteil | Hauptmaß | 95-%-Band | Mit Ersatz |'
    yield '| --- | ---: | ---: | ---: |'
    for j in TERME:
        lo, hi = e['intervalle'][j]
        yield f"| {j} | {fmt(e['mittel'][j])} | {fmt(lo)} bis {fmt(hi)} | {fmt(k['mittel'][j])} |"
    for feld, label in [('haupt', 'Ab Rang 33'), ('nah', 'Ränge 17–32')]:
        x = e[feld]
        yield ''
        yield f"### {label} · {x['n']} Fälle, {x['partien']} Partien, {x['bloecke']} Blöcke"
        yield ''
        yield f"Abstand G im Mittel {fmt(x['mittel'])}, Median {fmt(x['median'])}."
        yield ''
        yield '| Bestandteil | Mittel B | Mittel K | Mittel d | Median d | d > 0 | d = 0 | d < 0 |'
        yield '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
        for j, d in x['terme'].items():
            yield (f"| {j} | {fmt(d['B'])} | {fmt(d['K'])} | {fmt(d['mittel'])} | {fmt(d['median'])} "
                   f"| {d['positiv']} | {d['null']} | {d['negativ']} |")
    a = e['acht']
    yield ''
    yield '### Statische Listenvarianten'
    yield ''
    yield (f"Mit allen acht neu summierten Beiträgen ändern sich vor dem Netz {a['liste']} Listen "
           f"und {a['rang']} Ränge von K. Aufnahmewechsel nach dem Netz (rein / raus) {wechsel(a)}.")
    for feld in ('rein', 'raus'):
        if a[feld]:
            yield f"- {feld} " + ', '.join(a[feld])
    yield ''
    yield ('| Ohne | Plätze (Median) | steigt / gleich / fällt | Top 16 vor / nach Netz | '
           'Mittel Δ | Summe Δ / 240 | rein / raus ggü. Original | rein / raus ggü. acht |')
    yield '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
    for j, v in e['varianten'].items():
        yield (f"| {j} | {fmt(v['median'])} | {v['steigt']} / {v['gleich']} / {v['faellt']} | "
               f"{v['vor']} / {v['nach']} | {fmt(v['deltaMittel'])} | {fmt(v['deltaBeitrag'])} | "
               f"{wechsel(v['original'])} | {wechsel(v['alle'])} |")
    yield ''
    yield ('Rang und Top 16 beziehen sich auf die Auswahl ab Rang 33. Δ gilt für die nach dem Netz '
           'neu aufgenommenen Vorschläge daraus. Die letzten zwei Spalten umfassen alle 240 Entscheidungen.')
    for j, v in e['varianten'].items():
        if not v['nach'] and e['mittel'][j] > 0:
            yield ''
            yield f"**{j}** trägt positiv zum Abstand bei. Das Weglassen führt zu keiner Aufnahme in der Hauptauswahl."
    yield ''


def markdown(e):
    text = ['# KataGo · Zerlegung der Zugbewertung', '',
            f"Commit `{e['commit']}`, Lauf {e['lauf']}, Versuch {e['versuch']}, Python {e['python']}.", '']
    if not e['gueltig']:
        return '\n'.join(text+['**KEIN URTEIL**', '', e['grund']])+'\n'
    text += [f"Gültig. Gemeinsame Priorität **{e['gemeinsam']}**.", '',
             'B ist der Zug auf Platz 16 vor dem Netz, K der Vorschlag von KataGo. '
             'Positive Beiträge begünstigen B. Das Hauptmaß teilt die Summe ab Rang 33 '
             'durch 240 Entscheidungen je Gegner. Abstände und Beiträge sind interne Bewertungseinheiten.',
             '', f"Gemeinsame Halbbreite {fmt(e['halbbreite'])} aus {e['ziehungen']} Ziehungen "
             'über 24 Blöcke. Die 28 paarweisen Differenzen je Gegner stehen im JSON.', '',
             'Δ ist der archivierte Punktevorteil von K gegenüber dem gespielten Zug. '
             'Die statische Listenrechnung erlaubt keine Aussage über einen Spielstärkegewinn. '
             'Ein Strich bezeichnet einen fehlenden Wert.', '']
    for name, result in e['gegner'].items():
        text.extend(gegner(name, result))
    return '\n'.join(text)


def sichern(ziel):
    ziel.mkdir(exist_ok=True)
    datei = ziel/'faelle.csv'
    try:
        zeilen, versionen = auftrag.pruefen()
        e = dict(**auftrag.meta(), gueltig=True, versionen=versionen, **auswerten(zeilen))
        text = markdown(e)
        daten = json.dumps(e, indent=2, ensure_ascii=False, allow_nan=False)
        with datei.open('w', encoding='utf-8', newline='') as f:
            writer = csv.DictWriter(f, fieldnames=list(tabelle(zeilen[0])), lineterminator='\n')
            writer.writeheader()
            writer.writerows(map(tabelle, zeilen))
    except Exception as exc:
        datei.unlink(missing_ok=True)
        e = dict(**auftrag.meta(), gueltig=False, grund=f'{type(exc).__name__} {exc}')
        text = markdown(e)
        daten = json.dumps(e, indent=2, ensure_ascii=False)
    (ziel/'bericht.md').write_text(text, encoding='utf-8')
    (ziel/'ergebnis.json').write_text(daten+'\n', encoding='utf-8')
    return e['gueltig']


if __name__ == '__main__':
    if sys.argv[1:] == ['bericht']:
        sys.exit(0 if sichern(Path('ergebnisse')) else 1)
    if len(sys.argv) != 3 or sys.argv[1] != 'block':
        sys.exit('Aufruf: lauf_d.py block <Paar> oder lauf_d.py bericht')
    auftrag.erheben(int(sys.argv[2]))
