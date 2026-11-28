# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Erste 100 Entscheidungen aus den gegen das K3-Laufverzeichnis geprüften ZIPs."""
import csv
import gzip
import hashlib
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATEN = ROOT / "docs/daten/skalierung-heute/stufe-2-20261126"
NACHBARN = [[j for j in (i-19, i+19, i-1, i+1) if 0 <= j < 361
             and abs(j//19-i//19) + abs(j%19-i%19) == 1] for i in range(361)]


def pruefe(ok, grund):
    if not ok:
        raise ValueError(grund)


def gruppe(brett, i):
    offen, steine = [i], {i}
    frei = False
    while offen:
        for j in NACHBARN[offen.pop()]:
            if brett[j] == 0:
                frei = True
            elif brett[j] == brett[i] and j not in steine:
                offen.append(j)
                steine.add(j)
    return steine, frei


def praefix(g, seed, nr):
    brett = bytearray(361)
    folge = []
    schwarz = "A" if nr % 2 else "B"
    pruefe((g["seed"], g["nr"], g["armSchwarz"], g["armWeiss"]) ==
           (seed, nr, schwarz, "B" if schwarz == "A" else "A"), "Farbzuordnung")
    for zug, e in enumerate(g["ereignisse"][:100], 1):
        i = e["idx"]
        farbe = 1 if zug % 2 else 2
        pruefe(e["zug"] == zug and e["farbe"] == ("S" if farbe == 1 else "W")
               and e["frei"] == brett.count(0), "Zugfolge")
        pruefe(type(i) is int and -1 <= i < 361, "Feld")
        geschlagen = 0
        if i >= 0:
            pruefe(brett[i] == 0, "belegt")
            brett[i] = farbe
            for j in NACHBARN[i]:
                if brett[j] == 3-farbe:
                    steine, frei = gruppe(brett, j)
                    if not frei:
                        geschlagen += len(steine)
                        for k in steine:
                            brett[k] = 0
            pruefe(gruppe(brett, i)[1], "Selbstmord")
        pruefe(e["geschlagen"] == geschlagen, "Gefangene")
        folge.append(i)
    pruefe(len(folge) == 100, "zu kurze Partie")
    return dict(seed=seed, nr=nr, armSchwarz=schwarz, zuege=folge,
                brett=hashlib.sha256(brett).hexdigest())


def extrahiere(quelle):
    zeilen = []
    with (DATEN / "laeufe.csv").open() as f, ZipFile(quelle) as archiv:
        for row in csv.DictReader(f):
            if not row["Seed"].isdigit():
                continue
            seed = int(row["Seed"])
            pruefe(seed == 11260001 + len(zeilen)//10, "Seedfolge")
            raw = archiv.read(f"K3/{seed}-Lauf-{row['Lauf-ID']}.zip")
            pruefe(hashlib.sha256(raw).hexdigest() == row["SHA256"], "Archiv-Prüfsumme")
            with ZipFile(io.BytesIO(raw)) as z:
                name, = [n for n in z.namelist() if n.endswith(".jsonl")]
                spiele = z.read(name).splitlines()
                pruefe(len(spiele) == 10, "Partienzahl")
                for nr, line in enumerate(spiele, 1):
                    p = praefix(json.loads(line), seed, nr)
                    zeilen.append(json.dumps(p, separators=(",", ":")) + "\n")
    pruefe(len(zeilen) == 1230, "Umfang")
    return "".join(zeilen).encode()


if __name__ == "__main__":
    daten = extrahiere(sys.argv[1])
    with open(sys.argv[2], "wb") as f, gzip.GzipFile(filename="", fileobj=f, mode="wb", mtime=0) as gz:
        gz.write(daten)
