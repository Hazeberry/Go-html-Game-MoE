# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Stufe G – Schützt KataGos Vorschlag schwache eigene Ketten? (docs/katago-gruppenstaerke-vorabfestlegung.md)

Reine Archivrechnung auf den Daten von Stufe E (Commit 0f7de7b, Lauf 49767529483). Keine KataGo-Anfrage, keine Partie.
Hauptgröße regelbasiert: Freiheiten der in S schwachen KI-Ketten (höchstens 2 Freiheiten) nach der Antwort, gekappt bei 4,
geschlagen = 0; D = L(K2) − L(B2). Test auf Partieebene (exakter Vorzeichentest, P = 0 außerhalb des Tests).

Aufruf:  python3 -B auswertung/katago-gruppenstaerke/gruppen.py [ziel]   (Standard: ergebnisse/)
Nur Python-Standardbibliothek. Exit 0 = gültig, 1 = ungültig (KEIN URTEIL, Bericht nennt den Grund)."""

import csv
import gzip
import hashlib
import io
import json
import math
import random
import subprocess
import sys
import tarfile
import traceback
from pathlib import Path

STAND = "0f7de7b28cfe66cf20ef8ad2548fa37e31866ca4"
LAUF = "49767529483"
QUELLE = "docs/daten/katago-bouzy/lauf2/"
N_HAUPT, N_WDH = 235, 28
SCHWACH, KAPPE = 2, 4
ZIEHUNGEN, SEED = 10000, 12160001
SPALTEN = "ABCDEFGHJKLMNOPQRST"
GEGNER = {"g": "GNU Go", "f": "Fuego"}


class Ungueltig(Exception):
    """Gültigkeitsverstoß: KEIN URTEIL"""


# ── Brett und Regeln ──────────────────────────────────────────────────────
def idx(gtp):
    """GTP-Koordinate -> Index (Zeile 19 oben = Index 0); 'pass' -> -1"""
    t = gtp.strip().upper()
    if t == "PASS":
        return -1
    x, r = SPALTEN.index(t[0]), int(t[1:])
    if not 1 <= r <= 19:
        raise ValueError(gtp)
    return (19 - r) * 19 + x


def nachbarn(i):
    x, y = i % 19, i // 19
    if x > 0:
        yield i - 1
    if x < 18:
        yield i + 1
    if y > 0:
        yield i - 19
    if y < 18:
        yield i + 19


def kette(brett, i):
    """Kette und ihre Freiheiten (Mengen von Indizes)"""
    farbe, steine, frei, offen = brett[i], {i}, set(), [i]
    while offen:
        p = offen.pop()
        for n in nachbarn(p):
            if brett[n] == 0:
                frei.add(n)
            elif brett[n] == farbe and n not in steine:
                steine.add(n)
                offen.append(n)
    return steine, frei


def setze(brett, i, farbe):
    """Zug nach den Regeln (Schlagen); Pass (-1) lässt das Brett gleich. Selbstmord und besetzt sind Fehler."""
    b = list(brett)
    if i < 0:
        return b
    if b[i] != 0:
        raise Ungueltig(f"Punkt {i} besetzt")
    b[i] = farbe
    for n in nachbarn(i):
        if b[n] == 3 - farbe:
            st, fr = kette(b, n)
            if not fr:
                for s in st:
                    b[s] = 0
    if not kette(b, i)[1]:
        raise Ungueltig(f"Selbstmord auf {i}")
    return b


def ketten(brett, farbe):
    """Alle Ketten einer Farbe als Liste (steine, freiheiten)"""
    gesehen, aus = set(), []
    for i in range(361):
        if brett[i] == farbe and i not in gesehen:
            st, fr = kette(brett, i)
            gesehen |= st
            aus.append((st, fr))
    return aus


def schwache(brett, farbe, schwelle=SCHWACH):
    return [st for st, fr in ketten(brett, farbe) if len(fr) <= schwelle]


def freiheiten_nach(brett, steine, farbe):
    """Gekappte Freiheiten einer verfolgten Kette in einem späteren Brett; geschlagen -> (0, True)"""
    if any(brett[s] != farbe for s in steine):
        return 0, True
    return min(len(kette(brett, next(iter(steine)))[1]), KAPPE), False


def summe(brett, schwach, farbe):
    werte = [freiheiten_nach(brett, st, farbe) for st in schwach]
    return sum(w for w, _ in werte), sum(len(st) for st, (w, g) in zip(schwach, werte) if g), sum(1 for w, g in werte if w == 1)


# ── Statistik (Standardbibliothek) ────────────────────────────────────────
def binom_cdf(k, n):
    return sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n


def vorzeichentest(pos, neg):
    n = pos + neg
    return 1.0 if n == 0 else min(1.0, 2 * binom_cdf(min(pos, neg), n))


def _cdf(k, n, p):
    return sum(math.comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k + 1))


def clopper_pearson(k, n, alpha=0.05):
    if n == 0:
        return None
    unten, oben = 0.0, 1.0
    if k > 0:
        lo, hi = 0.0, k / n
        for _ in range(100):
            m = (lo + hi) / 2
            if 1 - _cdf(k - 1, n, m) > alpha / 2:
                hi = m
            else:
                lo = m
        unten = (lo + hi) / 2
    if k < n:
        lo, hi = k / n, 1.0
        for _ in range(100):
            m = (lo + hi) / 2
            if _cdf(k, n, m) > alpha / 2:
                lo = m
            else:
                hi = m
        oben = (lo + hi) / 2
    return {"k": k, "n": n, "anteil": k / n, "unten": unten, "oben": oben}


def median(a):
    s = sorted(a)
    n = len(s)
    return None if n == 0 else (s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2)


def raenge(a):
    ordnung = sorted(range(len(a)), key=lambda i: a[i])
    r = [0.0] * len(a)
    i = 0
    while i < len(a):
        j = i
        while j + 1 < len(a) and a[ordnung[j + 1]] == a[ordnung[i]]:
            j += 1
        for k in range(i, j + 1):
            r[ordnung[k]] = (i + j) / 2 + 1
        i = j + 1
    return r


def spearman(x, y):
    if len(x) < 3:
        return None
    rx, ry = raenge(x), raenge(y)
    mx, my = sum(rx) / len(rx), sum(ry) / len(ry)
    sxy = sum((a - mx) * (b - my) for a, b in zip(rx, ry))
    sxx = sum((a - mx) ** 2 for a in rx)
    syy = sum((b - my) ** 2 for b in ry)
    return None if sxx == 0 or syy == 0 else sxy / math.sqrt(sxx * syy)


def partietest(faelle, feld="D"):
    """Je Partie P = #(feld > 0) − #(feld < 0) über Fälle mit schwacher Kette; P = 0 außerhalb des Tests"""
    je = {}
    for f in faelle:
        if f["nSchwach"] == 0:
            continue
        d = f[feld]
        je.setdefault(f["partie"], 0)
        je[f["partie"]] += (d > 0) - (d < 0)
    pos = sum(1 for p in je.values() if p > 0)
    neg = sum(1 for p in je.values() if p < 0)
    nul = sum(1 for p in je.values() if p == 0)
    p = vorzeichentest(pos, neg)
    if p < 0.05:
        urteil = "K stärkt schwache eigene Ketten häufiger als B" if pos > neg else "B stärkt schwache eigene Ketten häufiger als K"
    else:
        urteil = "kein nachgewiesener Unterschied"
    return {"partien": len(je), "positiv": pos, "negativ": neg, "null": nul, "p": p, "ci": clopper_pearson(pos, pos + neg), "urteil": urteil}


def quantil(s, q):
    """Quantil einer sortierten Liste mit linearer Interpolation (wie np.quantile, Standard, und Stufe F)"""
    h = (len(s) - 1) * q
    lo = math.floor(h)
    hi = min(lo + 1, len(s) - 1)
    return s[lo] + (s[hi] - s[lo]) * (h - lo)


def band(faelle, bloecke, wert, rng_seed=SEED):
    """Blockband (2,5/97,5 %) des Mittelwerts über Fälle; dieselben Ziehungen für alle Größen (fester Seed)"""
    je = {}
    for f in faelle:
        v = wert(f)
        if v is not None:
            je.setdefault(f["block"], []).append(v)
    rng = random.Random(rng_seed)
    mittel = []
    for _ in range(ZIEHUNGEN):
        werte = [v for b in rng.choices(bloecke, k=len(bloecke)) for v in je.get(b, [])]
        if werte:
            mittel.append(sum(werte) / len(werte))
    mittel.sort()
    alle = [v for vs in je.values() for v in vs]
    if not alle or not mittel:
        return None
    return {"n": len(alle), "mittel": sum(alle) / len(alle), "unten": quantil(mittel, 0.025), "oben": quantil(mittel, 0.975)}


# ── Eingaben ──────────────────────────────────────────────────────────────
def lies(name, stand=STAND):
    return subprocess.check_output(["git", "show", f"{stand}:{QUELLE}{name}"])


def lade(lies_fn=lies):
    roh = {n: lies_fn(n) for n in ("ergebnis.json", "faelle.csv", "rohdaten.tar")}
    sha = {n: hashlib.sha256(b).hexdigest() for n, b in roh.items()}
    e = json.loads(roh["ergebnis.json"])
    if not (e.get("gueltig") is True and str(e.get("lauf")) == LAUF):
        raise Ungueltig("ergebnis.json von Stufe E nicht gültig oder anderer Lauf")
    zeilen = list(csv.DictReader(io.StringIO(roh["faelle.csv"].decode())))
    daten = {}
    with tarfile.open(fileobj=io.BytesIO(roh["rohdaten.tar"])) as tar:
        for m in tar:
            if m.isfile():
                o = json.loads(gzip.decompress(tar.extractfile(m).read()))
                if o["key"] in daten:
                    raise Ungueltig("doppelter Block " + o["key"])
                if str(o.get("kopf", {}).get("lauf")) != LAUF:
                    raise Ungueltig(f"Block {o['key']} stammt aus Lauf {o.get('kopf', {}).get('lauf')} statt {LAUF}")
                for g in o["gruppen"].values():
                    g["map"] = {a["id"]: a for a in g["roh"]}
                daten[o["key"]] = o
    return e, zeilen, daten, sha


def antwort(d, key, ort, rolle, t, ki):
    """Antwortzug aus der gespeicherten Anfrage (Zug an Position t) mit Farbprüfung"""
    frage = d["gruppen"][rolle]["fragen"][f"{key}-{ort}-{rolle}"]
    farbe, zug = frage["moves"][t]
    if farbe != ("B" if ki == 2 else "W"):
        raise Ungueltig(f"{key} {ort} {rolle}: Antwort hat die Farbe {farbe}")
    return idx(zug)


def fall(zeile, d):
    """Ein Fall: Bretter prüfen, Größen rechnen"""
    key, ort, t = zeile["block"] + "-" + zeile["art"], zeile["ort"], int(zeile["t"])
    ki = {"S": 1, "W": 2}[zeile["farbe"]]
    m = d["karten"][ort]
    S, B1, K1, B2, K2 = (m[r]["brett"] for r in ("S", "B1", "K1", "B2", "K2"))
    for rolle in ("B1", "K1", "B2", "K2"):
        z = d["gruppen"][rolle]["fragen"][f"{key}-{ort}-{rolle}"]["moves"][t - 1]
        if z[1].upper() != zeile[rolle[0]].upper() or z[0] != ("B" if ki == 1 else "W"):   # KataGo: B/W, faelle.csv: S/W
            raise Ungueltig(f"{key} {ort} {rolle}: Zug {z} passt nicht zu faelle.csv ({zeile[rolle[0]]}, {zeile['farbe']})")
    aB, aK = antwort(d, key, ort, "B2", t, ki), antwort(d, key, ort, "K2", t, ki)
    for name, soll, ist in (("B1", setze(S, idx(zeile["B"]), ki), B1), ("K1", setze(S, idx(zeile["K"]), ki), K1),
                            ("B2", setze(B1, aB, 3 - ki), B2), ("K2", setze(K1, aK, 3 - ki), K2)):
        if list(soll) != list(ist):
            raise Ungueltig(f"{key} {ort}: Brett {name} folgt nicht den Regeln")
    schwach = schwache(S, ki)
    lB2, gB2, atB2 = summe(B2, schwach, ki)
    lK2, gK2, atK2 = summe(K2, schwach, ki)
    lB1, _, _ = summe(B1, schwach, ki)
    lK1, _, _ = summe(K1, schwach, ki)
    schwach3 = schwache(S, ki, 3)
    steine = set().union(*schwach) if schwach else set()
    nah = lambda z: z >= 0 and any(n in steine for n in nachbarn(z))
    # KataGo, zirkulär: Besitz aus KI-Sicht nach der Antwort, K − B
    vz = 1 if ki == 1 else -1
    own = [vz * v for v in d["gruppen"]["K2"]["map"][f"{key}-{ort}-K2"]["ownership"]]
    obn = [vz * v for v in d["gruppen"]["B2"]["map"][f"{key}-{ort}-B2"]["ownership"]]
    diff = [a - b for a, b in zip(own, obn)]
    uebrig = {s for st, fr in ketten(S, ki) if len(fr) > SCHWACH for s in st}
    eigen = [z == 1 for z in m["S"]["z"]]
    leer = [all(m[r]["brett"][i] == 0 for r in m) for i in range(361)]
    mittel = lambda menge: (sum(diff[i] for i in menge) / len(menge)) if menge else None
    bs, bu = mittel(steine), mittel(uebrig)
    return {
        "block": zeile["block"], "art": zeile["art"], "ort": ort, "gegner": zeile["g"], "partie": zeile["g"] + zeile["nr"], "farbe": zeile["farbe"],
        "t": t, "B": zeile["B"], "K": zeile["K"], "nSchwach": len(schwach), "steineSchwach": len(steine),
        "LB1": lB1, "LK1": lK1, "LB2": lB2, "LK2": lK2, "D1": lK1 - lB1, "D": lK2 - lB2,
        "geschlagenB2": gB2, "geschlagenK2": gK2, "atariB2": atB2, "atariK2": atK2, "nahB": nah(idx(zeile["B"])), "nahK": nah(idx(zeile["K"])),
        "nSchwach3": len(schwach3), "D3": summe(K2, schwach3, ki)[0] - summe(B2, schwach3, ki)[0],
        "besitzSchwach": bs, "besitzUebrig": bu, "besitzLeerEigen": mittel([i for i in range(361) if eigen[i] and leer[i]]),
        "besitzSchwachMinusUebrig": (bs - bu) if bs is not None and bu is not None else None, "P1": float(zeile["P1"]),
    }


# ── Auswertung und Bericht ────────────────────────────────────────────────
def auswerten(e, zeilen, daten, sha):
    haupt = [z for z in zeilen if z["art"] == "h"]
    wdh = [z for z in zeilen if z["art"] == "w"]
    if len(haupt) != N_HAUPT or len(wdh) != N_WDH:
        raise Ungueltig(f"{len(haupt)} Haupt- und {len(wdh)} Wiederholungsfälle statt {N_HAUPT} und {N_WDH}")
    fehlend = sorted({z["block"] + "-" + z["art"] for z in haupt + wdh} - set(daten))
    if fehlend:
        raise Ungueltig("Block fehlt im Archiv: " + ", ".join(fehlend))
    faelle = [fall(z, daten[z["block"] + "-h"]) for z in haupt]
    wfaelle = [fall(z, daten[z["block"] + "-w"]) for z in wdh]
    ersatz = {(f["block"], f["ort"]): f for f in wfaelle}
    mit_ersatz = [ersatz.get((f["block"], f["ort"]), f) for f in faelle]
    bloecke = list(map(str, e["plan"]["proBlock"]))
    aus = {"stand": STAND, "lauf": LAUF, "sha256": sha, "schwelle": SCHWACH, "kappe": KAPPE, "ziehungen": ZIEHUNGEN, "seed": SEED, "gegner": {}}
    for g in ("g", "f"):
        F = [f for f in faelle if f["gegner"] == g]
        FE = [f for f in mit_ersatz if f["gegner"] == g]
        mit = [f for f in F if f["nSchwach"] > 0]
        r = {"faelle": len(F), "mitSchwacherKette": len(mit), "ohneSchwacheKette": len(F) - len(mit),
             "primaer": partietest(F), "mitErsatz": partietest(FE),
             "D": {"positiv": sum(f["D"] > 0 for f in mit), "null": sum(f["D"] == 0 for f in mit), "negativ": sum(f["D"] < 0 for f in mit),
                   "median": median([f["D"] for f in mit]), "band": band(mit, bloecke, lambda f: f["D"])},
             "D1": {"positiv": sum(f["D1"] > 0 for f in mit), "null": sum(f["D1"] == 0 for f in mit), "negativ": sum(f["D1"] < 0 for f in mit)},
             "geschlagen": {"B2": sum(f["geschlagenB2"] for f in mit), "K2": sum(f["geschlagenK2"] for f in mit)},
             "atariFaelle": {"B2": sum(f["atariB2"] > 0 for f in mit), "K2": sum(f["atariK2"] > 0 for f in mit)},
             "nah": {"B": sum(f["nahB"] for f in mit), "K": sum(f["nahK"] for f in mit)},
             "schwelle3": partietest([dict(f, nSchwach=f["nSchwach3"], D=f["D3"]) for f in F]),
             "besitz": {k: band(mit, bloecke, (lambda f, k=k: f[k])) for k in ("besitzSchwach", "besitzUebrig", "besitzLeerEigen", "besitzSchwachMinusUebrig")},
             "spearmanDP1": spearman([f["D"] for f in mit], [f["P1"] for f in mit]),
             "nachFarbe": {fa: partietest([f for f in F if f["farbe"] == fa]) for fa in ("S", "W")}}
        aus["gegner"][g] = r
    return aus, faelle + wfaelle


def zahl(x, n=3):
    if x is None:
        return "–"
    if isinstance(x, bool):
        return "ja" if x else "nein"
    if isinstance(x, int):
        return str(x)
    if x != 0 and abs(x) < 1e-4:
        m, ex = f"{x:.1e}".split("e")
        return m.replace(".", ",") + " · 10^" + str(int(ex))
    return f"{x:.{n}f}".replace(".", ",")


def ci(c):
    return "–" if not c else f"{zahl(c['anteil'])} [{zahl(c['unten'])}; {zahl(c['oben'])}]"


def bericht(aus, grund=None):
    z = ["# Stufe G · Schwache eigene Ketten nach einer Antwort", "",
         f"Quelle: Stufe E, Lauf {LAUF}, Commit `{STAND}`. Prüfsummen in ergebnis.json.", ""]
    if grund:
        return "\n".join(z + [f"**KEIN URTEIL.** Grund: {grund}", ""])
    z += ["**Gültig.**", "",
          f"Schwach heißt höchstens {SCHWACH} Freiheiten in S. Freiheiten nach der Antwort gekappt bei {KAPPE}, geschlagen = 0. "
          "D = Summe für K minus Summe für B. Test auf Partieebene; Partien mit P = 0 außerhalb des Tests. "
          "Freiheiten sind ein grobes Maß für Stärke; gemessen nach einer Antwort.", ""]
    for g, r in aus["gegner"].items():
        p, d = r["primaer"], r["D"]
        z += [f"## {GEGNER[g]}", "",
              f"Fälle {r['faelle']}, davon mit schwacher Kette {r['mitSchwacherKette']}, ohne {r['ohneSchwacheKette']}.", "",
              f"**Primär:** Partien {p['partien']}; P > 0: {p['positiv']}, P < 0: {p['negativ']}, P = 0 (außerhalb des Tests): {p['null']}. "
              f"Exakter Vorzeichentest p = {zahl(p['p'], 4)}; Anteil P > 0 unter P ≠ 0: {ci(p['ci'])}. **Lesart: {p['urteil']}.**", "",
              f"Mit Ersatz durch die Wiederholungen: P > 0 {r['mitErsatz']['positiv']}, P < 0 {r['mitErsatz']['negativ']}, p = {zahl(r['mitErsatz']['p'], 4)}, Lesart: {r['mitErsatz']['urteil']}.", "",
              "| Beschreibend | Wert |", "|---|---|",
              f"| D > 0 / = 0 / < 0 (Fälle) | {d['positiv']} / {d['null']} / {d['negativ']} |",
              f"| Mittel D [Blockband] · Median | {ci(None) if not d['band'] else zahl(d['band']['mittel']) + ' [' + zahl(d['band']['unten']) + '; ' + zahl(d['band']['oben']) + ']'} · {zahl(d['median'])} |",
              f"| D₁ vor der Antwort > 0 / = 0 / < 0 | {r['D1']['positiv']} / {r['D1']['null']} / {r['D1']['negativ']} |",
              f"| Geschlagene Steine schwacher Ketten B2 / K2 | {r['geschlagen']['B2']} / {r['geschlagen']['K2']} |",
              f"| Fälle mit Atari einer schwachen Kette B2 / K2 | {r['atariFaelle']['B2']} / {r['atariFaelle']['K2']} |",
              f"| Zug grenzt an schwache Kette B / K | {r['nah']['B']} / {r['nah']['K']} |",
              f"| Schwelle 3: P > 0 / P < 0 / p | {r['schwelle3']['positiv']} / {r['schwelle3']['negativ']} / {zahl(r['schwelle3']['p'], 4)} |",
              f"| Spearman D gegen P₁ | {zahl(r['spearmanDP1'])} |"]
        for k, name in (("besitzSchwach", "Steine schwacher Ketten"), ("besitzUebrig", "Steine übriger Ketten"),
                        ("besitzLeerEigen", "leere eigene Felder"), ("besitzSchwachMinusUebrig", "schwach minus übrig")):
            b = r["besitz"][k]
            z.append(f"| KataGo-Besitz K − B, {name} (zirkulär) | {'–' if not b else zahl(b['mittel'], 4) + ' [' + zahl(b['unten'], 4) + '; ' + zahl(b['oben'], 4) + ']'} |")
        for fa, t in r["nachFarbe"].items():
            z.append(f"| KI {'Schwarz' if fa == 'S' else 'Weiß'}: P > 0 / P < 0 / p | {t['positiv']} / {t['negativ']} / {zahl(t['p'], 4)} |")
        z.append("")
    z += ["Die Hypothese stammt aus denselben Entscheidungen (gezielte Nachprüfung, keine unabhängige Bestätigung). "
          "Keine Aussage über `gebietZug` oder Spielstärke (docs/katago-gruppenstaerke-vorabfestlegung.md §8).", ""]
    return "\n".join(z)


def schreibe(ziel, aus, faelle, grund=None):
    ziel.mkdir(parents=True, exist_ok=True)
    (ziel / "bericht.md").write_text(bericht(aus, grund), encoding="utf-8")
    (ziel / "ergebnis.json").write_text(json.dumps(dict(aus or {}, gueltig=grund is None, grund=grund), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    if faelle:
        felder = [k for k in faelle[0].keys()]
        with open(ziel / "faelle.csv", "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=felder)
            w.writeheader()
            w.writerows(faelle)


def main(argv, lies_fn=lies):
    """Jeder Abbruch wird zu KEIN URTEIL mit Bericht; sonst fehlte bericht.md und der Workflow scheiterte ohne Grund."""
    ziel = Path(argv[1] if len(argv) > 1 else "ergebnisse")
    aus, faelle, grund = {"stand": STAND, "lauf": LAUF}, [], None
    try:
        e, zeilen, daten, sha = lade(lies_fn)
        aus["sha256"] = sha
        aus, faelle = auswerten(e, zeilen, daten, sha)
    except Ungueltig as x:
        grund = str(x)
    except Exception as x:   # Werkzeug- oder Formatfehler: ungültig, nicht stumm
        traceback.print_exc()
        aus, faelle, grund = {"stand": STAND, "lauf": LAUF}, [], f"Werkzeugfehler {type(x).__name__}: {x}"
    schreibe(ziel, aus, faelle, grund)
    print(bericht(aus, grund))
    return 0 if grund is None else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
