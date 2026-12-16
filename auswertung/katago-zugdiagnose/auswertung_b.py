# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Klassensummen, gepaarte Intervalle und Ersatz der Kontrollen."""
from statistics import fmean, median
import math
from diagnose import BLOECKE, KLASSEN, lage, intervall, pruefe

LAGEN = ('Rand', 'Innenraum', 'Pass')
HAUPT = ('Fehlt', 'Vorhanden', 'Differenz')


def statistik(faelle):
    n = len(faelle)
    ergebnis = {}
    for typ in KLASSEN:
        gruppe = [f for f in faelle if f['klasse'] == typ]
        delta = [f['delta'] for f in gruppe if f['delta'] is not None]
        pruefe(len(delta) == (0 if typ == 'Partieende' else len(gruppe)), f'Nenner {typ}')
        ergebnis[typ] = dict(n=len(gruppe), anteil=len(gruppe)/n if n else None,
                             bewertbar=len(delta), mittel=fmean(delta) if delta else None,
                             median=median(delta) if delta else None)
        if typ in HAUPT:
            ergebnis[typ]['beitrag'] = math.fsum(delta)/n if n else None
    pruefe(sum(v['n'] for v in ergebnis.values()) == n, 'Klassensumme')
    return ergebnis


def beitraege(werte):
    s = statistik(werte)
    x, y = (s[k]['beitrag'] for k in HAUPT[:2])
    return {'Fehlt': x, 'Vorhanden': y, 'Differenz': x-y}


def vertiefen(faelle):
    gruppen = {}
    for feld, werte, funktion in [
        ('Farbe', ('S', 'W'), lambda f: f['farbe']),
        ('Phase', ('101–120', '121–160', '161–200'),
         lambda f: '101–120' if f['t'] <= 120 else '121–160' if f['t'] <= 160 else '161–200'),
        ('K', LAGEN, lambda f: lage(f['K']))
    ]:
        for wert in werte:
            gruppe = [f for f in faelle if funktion(f) == wert]
            gruppen[feld+' '+wert] = dict(n=len(gruppe), klassen=statistik(gruppe))
    kreuz = {x: {y: sum(lage(f['A']) == x and lage(f['K']) == y for f in faelle)
                 for y in LAGEN} for x in LAGEN}
    pruefe(sum(sum(z.values()) for z in kreuz.values()) == len(faelle), 'Kreuztabelle')
    vorhanden = [f for f in faelle if f['klasse'] == 'Vorhanden']
    raenge = {}
    for lo, hi in [(1, 1), (2, 4), (5, 8), (9, 16)]:
        teil = [f for f in vorhanden if lo <= f['kindK']['rang'] <= hi]
        neu = [f['kindK']['neu'] for f in teil]
        raenge[str(lo) if lo == hi else f'{lo}–{hi}'] = dict(
            n=len(teil), mittel=fmean(f['delta'] for f in teil) if teil else None,
            medianNeu=median(neu) if neu else None, ohneNeu=neu.count(0)/len(neu) if neu else None,
            uebernahme=sum(f['uebernahme'] for f in teil))
    fehlt = {g: sum(f.get('grund') == g for f in faelle)
             for g in ('nicht gelistet', 'außerhalb', 'durch Netz heraus')}
    pruefe(sum(fehlt.values()) == sum(f['klasse'] == 'Fehlt' for f in faelle)
           and sum(x['n'] for x in raenge.values()) == len(vorhanden), 'Untergruppen')
    beispiele = sorted((f for f in faelle if (f['delta'] or 0) > 0),
                       key=lambda f: (-f['delta'], f['nr'], f['t']))[:10]
    return dict(gruppen=gruppen, kreuz=kreuz, raenge=raenge, fehlt=fehlt, beispiele=beispiele,
                uebernahme=sum(f['uebernahme'] for f in faelle))


def wechsel(x, y):
    return (x > 0)-(x < 0) != (y > 0)-(y < 0)


def entscheidung(ki, alt, neu):
    vorne = 'Fehlt' if alt['Differenz'] > 0 else 'Vorhanden'
    instabil = any(wechsel(alt[k], neu[k]) for k in ('Differenz', vorne))
    if instabil or ki['Differenz']['unten'] <= 0 <= ki['Differenz']['oben'] or ki[vorne]['unten'] <= 0:
        return 'offen', instabil
    return ('Kandidatenaufnahme' if vorne == 'Fehlt' else 'Auswahl in der Suche'), False


def auswerten(bloecke, g, ziehungen=10000):
    alle, ersetzt, paare, blockwerte = [], [], [], []
    for p in BLOECKE:
        h = bloecke[p, 'h']
        w = bloecke[p, 'w'] if p in BLOECKE[:3] else h
        pruefe(h.keys() == w.keys(), f'Kontrollschlüssel {p}')
        teil = []
        for key, f in h.items():
            if f['g'] != g:
                continue
            teil.append(f)
            ersetzt.append(w[key])
            if p in BLOECKE[:3]:
                paare.append((f, w[key]))
        pruefe(len(teil) == 10, f'Block {p} {g}')
        blockwerte.append(beitraege(teil))
        alle.extend(teil)
    pruefe(len(alle) == 240 and len(paare) == 30, f'Umfang {g}')
    ki = {k: intervall([v[k] for v in blockwerte], ziehungen) for k in HAUPT}
    alt, neu = beitraege(alle), beitraege(ersetzt)
    pruefe(all(math.isclose(ki[k]['mittel'], alt[k], abs_tol=1e-10) for k in HAUPT), 'Beiträge')
    prioritaet, instabil = entscheidung(ki, alt, neu)
    diff = [abs(x['delta']-y['delta']) for x, y in paare if None not in (x['delta'], y['delta'])]
    kontrolle = dict(n=len(paare), zugwechsel=sum(x['K'] != y['K'] for x, y in paare),
                     klassenwechsel=sum(x['klasse'] != y['klasse'] for x, y in paare),
                     bewertbar=len(diff), absolut=fmean(diff) if diff else None,
                     maximum=max(diff, default=None), erst=alt, ersetzt=neu, instabil=instabil)
    return dict(n=len(alle), klassen=statistik(alle), intervalle=ki, prioritaet=prioritaet,
                kontrolle=kontrolle, **vertiefen(alle))


def fmt(x):
    return '–' if x is None else f'{x:.4f}'.replace('.', ',')


def kind(k):
    if not k:
        return '–'
    return f"{fmt(k['P'])} / {k['rang']} / {k['N0']} / {k['neu']} / {k['N1']} / {fmt(k['Q'])}"


def markdown(e):
    z = ['# KataGo-Zugdiagnose', '', f"Commit `{e['commit']}`, Lauf {e['lauf']}", '']
    if not e['gueltig']:
        return '\n'.join(z+['KEIN URTEIL', '', e['grund']])
    if e['modus'] == 'zeitprobe':
        return '\n'.join(z+['Zeitprobe gültig. Nur Laufzeiten in Sekunden, keine Rangfolge.', '',
                            '| Block | Replay | Ohne Anker | Vorschlag | Nach K | Nach A |',
                            '|---|---:|---:|---:|---:|---:|'] +
                         [f"| {k} | " + ' | '.join(fmt(v[r]) for r in ('replay','ohne','v','K','A'))+' |'
                          for k, v in e['zeiten'].items()])+'\n'
    z += ['Gültig. Positive Δ begünstigen KataGos Vorschlag K gegenüber dem Archivzug A.',
          'Die Beiträge gelten pro ausgewählter Entscheidung der historischen KI.',
          'Eine Priorität bezeichnet eine weitere Prüffrage. Ein Stärkegewinn ist damit nicht belegt.',
          'Alle Einzelfälle und Untergruppen stehen in ergebnis.json.', '']
    for name, r in e['gegner'].items():
        z += [f"## {name} – Priorität {r['prioritaet']}", '',
              '| Beitrag | Punkte | 95-%-Intervall | Mit Ersatz |', '|---|---:|---|---:|']
        c = r['kontrolle']
        for k, v in r['intervalle'].items():
            z.append(f"| {k} | {fmt(v['mittel'])} | {fmt(v['unten'])} bis {fmt(v['oben'])} | {fmt(c['ersetzt'][k])} |")
        z += ['', f"Kontrolle in {c['n']} Fällen mit {c['zugwechsel']} Zug- und {c['klassenwechsel']} Klassenwechseln.",
              f"Beiderseits bewertbar {c['bewertbar']}, absolute Δ-Abweichung im Mittel {fmt(c['absolut'])}, "
              f"maximal {fmt(c['maximum'])}. Instabil nach §7 {'ja' if c['instabil'] else 'nein'}.", '',
              '| Klasse | n | Anteil | Δ vorhanden | Mittel Δ | Median Δ |', '|---|---:|---:|---:|---:|---:|']
        for k, v in r['klassen'].items():
            z.append(f"| {k} | {v['n']} | {fmt(v['anteil'])} | {v['bewertbar']} | {fmt(v['mittel'])} | {fmt(v['median'])} |")
        z += ['', f"Wurzeln mit übernommenen Besuchen {r['uebernahme']}. Fehlende Vorschläge nach Grund "
              + ', '.join(f'{k} {v}' for k, v in r['fehlt'].items())+'.', '',
              '| Rang K | n | Mittel Δ | Median neue Besuche K | Anteil ohne neue | Übernahme |',
              '|---|---:|---:|---:|---:|---:|']
        for k, v in r['raenge'].items():
            z.append(f"| {k} | {v['n']} | {fmt(v['mittel'])} | {fmt(v['medianNeu'])} | {fmt(v['ohneNeu'])} | {v['uebernahme']} |")
        z += ['', '| Teilgruppe | n | Fehlt | Vorhanden |', '|---|---:|---:|---:|']
        for k, v in r['gruppen'].items():
            z.append(f"| {k} | {v['n']} | {fmt(v['klassen']['Fehlt']['beitrag'])} | {fmt(v['klassen']['Vorhanden']['beitrag'])} |")
        z += ['', '| Lage A / K | Rand | Innenraum | Pass |', '|---|---:|---:|---:|']
        for k, v in r['kreuz'].items():
            z.append(f"| {k} | " + ' | '.join(str(v[x]) for x in LAGEN)+' |')
        z += ['', '### Größte positive Differenzen', '',
              'Je Kind P / Rang / N₀ / neue Besuche / N₁ / Q. Ein Strich steht für einen fehlenden Wert.', '',
              '| Nr. | Zug | KI | K | A | Wert K | Wert A | Δ | Kind K | Kind A |',
              '|---|---|---|---|---|---:|---:|---:|---|---|']
        for f in r['beispiele']:
            z.append(f"| {f['nr']} | {f['t']} | {f['farbe']} | {f['K']} | {f['A']} | "
                     f"{fmt(f['wertK'])} | {fmt(f['wertA'])} | {fmt(f['delta'])} | "
                     f"{kind(f['kindK'])} | {kind(f['kindA'])} |")
        z.append('')
    return '\n'.join(z)+'\n'
