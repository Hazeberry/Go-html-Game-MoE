# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Explorative Analyse aus einem Checkout mit PR #525. Python, NumPy, SciPy."""

import argparse
import csv
import gzip
import io
import json
import random
import subprocess
import tarfile
from pathlib import Path

import numpy as np
from scipy.stats import rankdata, spearmanr

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("ziel", type=Path, help="Neues Verzeichnis für die Falltabelle")
out = parser.parse_args().ziel
if not __debug__:
    raise RuntimeError("Die Eingabeprüfungen benötigen Python ohne -O.")
stand = "0f7de7b28cfe66cf20ef8ad2548fa37e31866ca4"


def read(name):
    data = subprocess.check_output(
        ["git", "show", stand + ":docs/daten/katago-bouzy/lauf2/" + name]
    )
    return data


e = json.loads(read("ergebnis.json"))
assert e["gueltig"] and e["lauf"] == "49767529483"
rows = list(csv.DictReader(read("faelle.csv").decode().splitlines()))
blocks = list(map(int, e["plan"]["proBlock"]))
assert len(blocks) == 24
data = {}
with tarfile.open(fileobj=io.BytesIO(read("rohdaten.tar"))) as tar:
    for member in tar:
        if member.isfile():
            obj = json.loads(gzip.decompress(tar.extractfile(member).read()))
            key = obj["key"]
            assert key not in data and obj["kopf"]["lauf"] == e["lauf"]
            for group in obj["gruppen"].values():
                group["map"] = {a["id"]: a for a in group["roh"]}
                assert len(group["map"]) == len(group["roh"]) == len(group["fragen"])
            data[key] = obj
assert len(data) == 27
v = np.arange(19)
edge = (np.minimum(v, 18 - v) < 3).astype(int)
region = (edge[:, None] + edge).ravel()
result = []
for r in rows:
    key = r["block"] + "-" + r["art"]
    d = data[key]
    ort = r["ort"]
    maps = d["karten"][ort]
    sign = {"S": 1, "W": -1}[r["farbe"]]
    own = np.array(maps["S"]["z"]) == 1
    empty = np.all([np.array(m["brett"]) == 0 for m in maps.values()], axis=0)
    a = {k: r[k] for k in ("g", "ort", "block", "art", "farbe", "B", "K", "A", "H")}
    for t in "12":
        values = []
        for x in "BK":
            role = x + t
            id_ = key + "-" + ort + "-" + role
            g = d["gruppen"][role]
            raw = g["map"][id_]
            assert raw["turnNumber"] == int(r["t"]) + int(t) - 1
            assert g["fragen"][id_]["moves"][int(r["t"]) - 1][1] == r[x]
            assert sign * raw["rootInfo"]["scoreLead"] == float(r["score" + role])
            values.append(sign * np.array(raw["ownership"]))
        diff = values[1] - values[0]
        a["P" + t] = float(r["P" + t])
        assert a["P" + t] == float(r["scoreK" + t]) - float(r["scoreB" + t])
        for name, mask in [
            ("alle", own),
            ("leer", own & empty),
            ("rest", ~own),
            ("restLeer", ~own & empty),
        ]:
            assert mask.any()
            a[name + t] = diff[mask].mean()
            a[name + "N"] = int(mask.sum())
            for x, arr in zip("BK", values):
                a[name + x + t] = arr[mask].sum()
        a["relativ" + t] = a["alle" + t] - a["rest" + t]
        a["relativLeer" + t] = a["leer" + t] - a["restLeer" + t]
        for k, name in enumerate(["Innen", "Rand", "Ecke"]):
            mask = own & (region == k)
            a[name + t] = diff[mask].sum() / own.sum()
            a[name + "N"] = int(mask.sum())
        assert abs(sum(a[n + t] for n in ("Ecke", "Rand", "Innen")) - a["alle" + t]) < 1e-10
    result.append(a)
assert len(result) == len({(r["ort"], r["art"]) for r in result}) == 263
rng = random.Random(11260001)
draws = np.array([rng.choices(range(24), k=24) for i in range(10000)])
counts = np.array([np.bincount(d, minlength=24) for d in draws])


def analyze(h, w):
    for name in ["alle", "leer"]:
        for t in "12":
            for x in "BK":
                ref = e["gegner"][h[0]["g"]]["raum"]["H"]["felder"][name]["Brett"]["jeFeld"][
                    x + "eigenBesitz" + t
                ]
                subset = [z for z in h if z["H"] == "True"]
                n = sum(z[name + "N"] for z in subset)
                assert (
                    n == ref["n"]
                    and abs(sum(z[name + x + t] for z in subset) / n - ref["mittel"]) < 1e-9
                )
    for group in ("gesamt", "H"):
        a = [z for z in h if group == "gesamt" or z["H"] == "True"]
        b = [w.get(z["ort"], z) for z in a]
        idx = [blocks.index(int(z["block"])) for z in a]
        weights = counts[:, idx].astype(float)
        assert weights.sum(1).min() > 0
        print(a[0]["g"], group, len(a), len(set(idx)))

        def col(key, z=a):
            return np.array([v[key] for v in z])

        def ci(arr):
            return np.quantile(arr, [0.025, 0.975])

        for k in [
            "alle1",
            "alle2",
            "leer2",
            "rest2",
            "relativ2",
            "relativLeer2",
            "Ecke2",
            "Rand2",
            "Innen2",
        ]:
            x = col(k)
            lo, hi = ci((weights * x).sum(1) / weights.sum(1))
            print(k, *np.round([x.mean(), lo, hi, col(k, b).mean(), np.median(x)], 5), sum(x > 0))
        # Spearman mit neu berechneten mittleren Rängen pro Blockziehung
        for k in ["alle2", "leer2"]:

            def rho(z):
                return np.corrcoef(rankdata(col(k, z)), rankdata(col("P1", z)))[0, 1]

            def ranks(x):
                # Gewichte entsprechen der Zahl der Kopien der Stellung.
                # Kumulierte Häufigkeit minus halbe Gruppengröße ergibt
                # nach Zentrierung den mittleren Rang bei Bindungen.
                _, inv = np.unique(x, return_inverse=True)
                m = np.zeros((len(weights), inv.max() + 1))
                for i, j in enumerate(inv):
                    m[:, j] += weights[:, i]
                return (m.cumsum(1) - m * 0.5)[:, inv] - weights.sum(1)[:, None] * 0.5

            u, v = ranks(col(k)), ranks(col("P1"))
            corr = (weights * u * v).sum(1) / np.sqrt(
                (weights * u * u).sum(1) * (weights * v * v).sum(1)
            )
            for i in range(10):
                assert (
                    abs(
                        corr[i]
                        - spearmanr(
                            np.repeat(col(k), weights[i].astype(int)),
                            np.repeat(col("P1"), weights[i].astype(int)),
                        ).statistic
                    )
                    < 1e-10
                )
            print("rho", k, *np.round([rho(a), *ci(corr), rho(b)], 4))


print("Mittel, Untergrenze, Obergrenze, Mittel mit Ersatz, Median, Anzahl positiv")
print("rho: Spearman, Untergrenze, Obergrenze, Spearman mit Ersatz")
for g in "gf":
    h = [z for z in result if z["g"] == g and z["art"] == "h"]
    w = {z["ort"]: z for z in result if z["g"] == g and z["art"] == "w"}
    assert len(set(z["ort"] for z in h)) == len(h) and set(w) <= {z["ort"] for z in h}
    assert (len(h), len(w)) == {"g": (114, 13), "f": (121, 15)}[g]
    for row in h:
        if row["ort"] in w:
            assert all(row[k] == w[row["ort"]][k] for k in ("block", "farbe", "A", "B", "K", "H"))
    analyze(h, w)

out.mkdir(parents=True, exist_ok=False)
with (out / "faelle.csv").open("w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(result[0]), lineterminator="\n")
    w.writeheader()
    w.writerows(result)
