# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Ausgabe des geprüften Laufs, getrennt von der reinen Zeitprobe."""
import csv
from math import fsum

from plan import b, ROLLEN
from felder import ORTE, MENGEN
from statistik_e import MASSE

NAMEN = {'g': 'GNU Go', 'f': 'Fuego'}


def fmt(x, stellen=2):
    return '–' if x is None else f'{x:.{stellen}f}'.replace('.', ',')


def prozent(q):
    return fmt(q*100)+' %' if q is not None else '–'


def zeiten(e):
    plan = e['plan']
    yield (f"Für den Hauptlauf sind {plan['anfragenHaupt']} Anfragen und "
           f"{plan['anfragenKontrolle']} Kontrollanfragen vorgesehen. "
           f"Kontrollblöcke {', '.join(map(str, plan['kontrollen']))}.")
    yield ''
    yield '### Laufzeiten in Sekunden'
    yield ''
    yield '| Block und Durchgang | Fälle | Einrichtung¹ | Eingaben¹ | Karten | B₁ | K₁ | B₂ | K₂ |'
    yield '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
    for k, zeit in e['zeiten'].items():
        p, art = k.split('-')
        dauer = [zeit['einrichtung'] if art == 'h' else None, zeit['eingaben'] if art == 'h' else None,
                 zeit['karten1']+zeit['karten2'], *[zeit[x] for x in ROLLEN]]
        yield f"| {k} | {plan['proBlock'][p]} | " + ' | '.join(map(fmt, dauer))+' |'
    yield ''
    yield ('¹ Einrichtung von KataGo und Eingabeprüfung je Job einmal. Die vier Anfragezeiten '
           'enthalten die Prozessstarts. h bezeichnet den ersten Durchgang, w die Wiederholung.')
    yield ''
    if e['modus'] == 'zeitprobe':
        yield (f"Block {plan['probe']} einschließlich Wiederholung, {plan['anfragenProbe']} Anfragen. "
               f"Grobe Hochrechnung {fmt(e['jobstunden'])} Jobstunden für die Analysejobs. "
               'Dafür wird die mittlere Zeit je Durchgang des größten Blocks auf alle Durchgänge '
               'übertragen, die Einrichtung und Eingabeprüfung auf 24 Jobs. Checkout, Berichtsjob '
               'und Wartezeiten sind ausgenommen. Die Probe liefert keine inhaltliche Richtung.')


def hochrechnung(zeiten, plan):
    t = list(zeiten.values())
    fix = t[0]['einrichtung']+t[0]['eingaben']
    variabel = fsum(z[k] for z in t for k in ('karten1', 'karten2', *ROLLEN))/len(t)
    return (24*fix+(24+len(plan['kontrollen']))*variabel)/3600


def gegner(g, d):
    yield f"## {NAMEN[g]} · {d['richtung']}"
    yield ''
    lo, hi = d['band']
    r = d['ersatz']
    yield (f"**{d['treffer']} von {d['n']}** ({prozent(d['anteil'])}), gemeinsames 95-%-Band "
           f"[{prozent(lo)} bis {prozent(hi)}]. Mit Ersatz {r['treffer']} von {r['n']} "
           f"({prozent(r['anteil'])}). Ziehungen ohne H-Fall {d['leereZiehungen']}.")
    yield ''
    yield '| D₁ > 0 | E > 0 | P₁ > 0 | Fälle in H | Anteil an H |'
    yield '| --- | --- | --- | ---: | ---: |'
    for k, v in d['kombinationen'].items():
        yield '| '+' | '.join('ja' if i == '1' else 'nein' for i in k)+f" | {v['n']} | {prozent(v['anteil'])} |"
    yield ''
    yield '| Treffer mit Zusatzbedingung | Fälle | Anteil an H |'
    yield '| --- | ---: | ---: |'
    for name, v in zip(('D₂ > 0', 'D₂ = 0', 'D₂ < 0', 'D₂ ≤ 0', 'P₁ ≥ 1', 'P₂ > 0'),
                       d['zusatz'].values(), strict=True):
        yield f"| {name} | {v['n']} | {prozent(v['anteil'])} |"
    yield ''
    yield '### Mittel je Entscheidung'
    yield ''
    yield '| Auswahl | Fälle | Partien | Blöcke | '+' | '.join(MASSE)+' |'
    yield '| --- |'+' ---: |'*(len(MASSE)+3)
    for name, gruppen in d['gruppen'].items():
        for k, t in gruppen.items():
            zahlen = [fmt(t['werte'][m]['mittel']) if t['n'] else '–' for m in MASSE]
            yield f"| {name} · {k} | {t['n']} | {t['partien']} | {t['bloecke']} | "+' | '.join(zahlen)+' |'
    yield ''
    yield '### Gebiet und Sicherung'
    yield ''
    yield ('B und K zeigen die Zahl der nach der Antwort verlorenen neu beanspruchten Felder '
           'jeweils über der Zahl aller neu beanspruchten Felder. Sicherung zählt ursprünglich '
           'eigene Felder nur bei K minus nur bei B nach der Antwort, im Mittel je Entscheidung. '
           'Besitz ist die mittlere Summe der Besitzdifferenzen K minus B nach der Antwort.')
    yield ''
    yield '| Auswahl | Felder | Region | B | K | Sicherung | D₁ | D₂ | E | Besitz |'
    yield '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'
    for name, gruppe in d['raum'].items():
        for menge in MENGEN:
            for ort in ('Brett', *ORTE):
                a = gruppe['felder'][menge][ort]
                s, m = a['summen'], a['jeEntscheidung']
                zahlen = [f"{s.get(x+'verloren',0)}/{s[x+'neu']}" if s.get(x+'neu') else '–' for x in 'BK']
                zahlen += [fmt(m.get(k, 0)) for k in ('Sicherung2', 'D1', 'D2', 'E', 'Besitz2')]
                yield f'| {name} | {menge} | {ort} | '+' | '.join(zahlen)+' |'
    yield ''
    yield '### Wiederholung und Beispiele'
    yield ''
    k = d['kontrolle']
    yield (f"Bei {k['n']} Wiederholungen wechselte die Antwort nach B in {k['antwortB']} "
           f"und nach K in {k['antwortK']} Fällen. Der Trefferstatus wechselte {k['treffer']}-mal.")
    yield ''
    for label, feld in [('Größte P₁ unter den Treffern', 'oben'), ('Kleinste P₁ in H', 'unten')]:
        links = [f'[{ort}](beispiele.md#{ort})' for ort in d[feld]]
        yield label+' — '+(', '.join(links) or 'keine Fälle')
        yield ''


def markdown(e):
    text = ['# Stufe E · Bouzy nach einer Antwort', '',
            f"Modus {e['modus']}, Lauf {e['lauf']}, Versuch {e['versuch']}, Commit `{e['commit']}`.", '']
    if not e['gueltig']:
        return '\n'.join(text+['**KEIN URTEIL**', '', e['grund']])+'\n'
    text += ['**Gültig.**', '']
    if e['modus'] == 'hauptlauf':
        text += [f"Gemeinsame Richtung **{e['gemeinsam']}**. Halbbreite "
                 f"{fmt(100*e['halbbreite'])} Prozentpunkte aus 10 000 Blockziehungen.", '',
                 'H umfasst Fälle, in denen der gewichtete Gebietsterm Rang 16 (B) gegenüber '
                 'KataGos Vorschlag (K) begünstigte. A bezeichnet den Archivzug. D₁ und D₂ sind '
                 'die ungewichteten Bouzy-Vorsprünge von B vor und nach der jeweiligen Antwort. '
                 'E = D₁ − D₂. P₁ und P₂ vergleichen KataGos Punktevorsprung nach K mit dem nach B. '
                 'Ein Treffer in H verlangt D₁ > 0, E > 0 und P₁ > 0.', '',
                 'KataGo wählte K schon in der früheren Untersuchung. Ein einzelner Gegenzug '
                 'kann anderswo punkten. Die Auswertung zeigt weder langfristige Sicherheit '
                 'noch die Wirkung einer Gewichtsänderung auf die Spielstärke.', '',
                 'Median, Vorzeichen, Ortskreuztabellen und Feldsummen stehen im '
                 '[JSON](ergebnis.json), Einzelwerte in der [Falltabelle](faelle.csv).', '']
        for g, d in e['gegner'].items():
            text.extend(gegner(g, d))
    text += ['## Zeit und Umfang', '', *zeiten(e)]
    return '\n'.join(text)+'\n'


def beispiel(z, bilder):
    yield '## '+z['ort']
    yield ''
    yield (f"KI {z['farbe']}, Archivzug {z['A']}, B {z['B']} mit Antwort {z['RB']}, "
           f"K {z['K']} mit Antwort {z['RK']}. P₁ {fmt(z['P1'])}, P₂ {fmt(z['P2'])}.")
    yield ''
    yield 'Brett mit X für Schwarz und O für Weiß. Karte mit + für die KI und − für die Gegenseite.'
    yield ''
    for rolle in ('S', *ROLLEN):
        v = bilder[rolle]
        yield rolle+(' · Punktevorsprung '+fmt(z['score'+rolle]) if rolle != 'S' else '')
        yield ''
        yield '```'
        yield '   '+b.SPALTEN+'    '+b.SPALTEN
        for y in range(19):
            s = slice(19*y, 19*y+19)
            yield (f'{19-y:2} '+''.join('.XO'[i] for i in v['brett'][s])+'    '+
                   ''.join('-.+'[i+1] for i in v['z'][s]))
        yield '```'
        yield ''


def tabellen(ziel, e, zeilen, bilder):
    pfad = ziel/'beispiele.md'
    ortsfolge = dict.fromkeys(ort for d in e['gegner'].values() for k in ('oben', 'unten') for ort in d[k])
    h = {z['ort']: z for z in zeilen if z['art'] == 'h'}
    pfad.write_text('\n'.join(l for ort in ortsfolge for l in beispiel(h[ort], bilder[ort])), encoding='utf8')
    with (ziel/'faelle.csv').open('w', encoding='utf8', newline='') as f:
        writer = None
        for z in zeilen:
            row = {k: v for k, v in z.items() if k not in ('zuege', 'felder')}
            for rolle, zug in z['zuege'].items():
                row[rolle+'_geschlagen'] = ' '.join(zug['geschlagen'])
                row[rolle+'_lage'] = zug['lage']
            if writer is None:
                writer = csv.DictWriter(f, fieldnames=list(row), lineterminator='\n')
                writer.writeheader()
            writer.writerow(row)
