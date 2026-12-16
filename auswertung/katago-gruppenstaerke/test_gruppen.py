# Required Notice: Copyright (c) 2026 Hazeberry (https://github.com/Hazeberry/Go-html-Game-MoE)
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
"""Tests für Stufe G an gebauten Brettern und einem künstlichen Archiv. Keine Rechnung auf den echten Entscheidungen."""

import csv
import gzip
import io
import json
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import gruppen as G  # noqa: E402


def i(x, y):
    return y * 19 + x


def gtp(index):
    return "pass" if index < 0 else G.SPALTEN[index % 19] + str(19 - index // 19)


class Regeln(unittest.TestCase):
    def test_koordinaten(self):
        self.assertEqual(G.idx("P8"), 223)
        self.assertEqual(G.idx("A19"), 0)
        self.assertEqual(G.idx("T1"), 360)
        self.assertEqual(G.idx("pass"), -1)
        for k in (0, 17, 223, 360):
            self.assertEqual(G.idx(gtp(k)), k)

    def test_kette_und_schlagen(self):
        b = [0] * 361
        b[i(1, 1)] = 2
        for p in (i(0, 1), i(1, 0), i(2, 1)):
            b[p] = 1
        st, fr = G.kette(b, i(1, 1))
        self.assertEqual((st, fr), ({i(1, 1)}, {i(1, 2)}))
        nach = G.setze(b, i(1, 2), 1)
        self.assertEqual(nach[i(1, 1)], 0, "Weiß im Atari wird geschlagen")
        with self.assertRaises(G.Ungueltig):
            G.setze(b, i(1, 1), 1)                      # besetzt
        s = [0] * 361
        for p in (i(0, 1), i(1, 0)):
            s[p] = 2
        with self.assertRaises(G.Ungueltig):
            G.setze(s, i(0, 0), 1)                      # Selbstmord

    def test_schwache_ketten_verfolgung_kappung(self):
        b = [0] * 361
        b[i(0, 0)] = 1                                  # Ecke: 2 Freiheiten -> schwach
        b[i(9, 9)] = 1                                  # Mitte: 4 Freiheiten -> nicht schwach
        sw = G.schwache(b, 1)
        self.assertEqual(sw, [{i(0, 0)}])
        self.assertEqual(len(G.schwache(b, 1, 3)), 1)
        verlaengert = G.setze(b, i(1, 0), 1)            # Kette aus 2 Steinen am Rand: 3 Freiheiten
        self.assertEqual(G.freiheiten_nach(verlaengert, sw[0], 1), (3, False))
        gross = list(verlaengert)
        for x in range(2, 8):
            gross[i(x, 0)] = 1                          # Verschmelzung mit langer Kette: gekappt bei 4
        self.assertEqual(G.freiheiten_nach(gross, sw[0], 1), (4, False))
        tot = list(b)
        tot[i(0, 0)] = 0
        tot[i(1, 0)] = 2
        tot[i(0, 1)] = 2                                # Stein geschlagen
        self.assertEqual(G.freiheiten_nach(tot, sw[0], 1), (0, True))
        self.assertEqual(G.summe(tot, sw, 1), (0, 1, 0))


class Statistik(unittest.TestCase):
    def test_vorzeichen_und_intervall(self):
        self.assertAlmostEqual(G.vorzeichentest(9, 0), 2 * 0.5 ** 9)
        self.assertEqual(G.vorzeichentest(0, 0), 1.0)
        c = G.clopper_pearson(9, 9)
        self.assertEqual(c["oben"], 1.0)
        self.assertAlmostEqual(c["unten"], 0.025 ** (1 / 9), places=6)

    def test_quantil_linear_wie_numpy(self):
        # Bughunt Stufe G, Befund 4: Werte von np.quantile (Standard 'linear'), von Hand nachgerechnet
        s = [0.0, 1.0, 2.0, 3.0, 4.0]
        self.assertAlmostEqual(G.quantil(s, 0.025), 0.1)
        self.assertAlmostEqual(G.quantil(s, 0.975), 3.9)
        self.assertEqual((G.quantil(s, 0.0), G.quantil(s, 1.0), G.quantil([7.0], 0.975)), (0.0, 4.0, 7.0))
        self.assertAlmostEqual(G.quantil([1.0, 10.0], 0.5), 5.5)

    def test_partietest_null_ausserhalb(self):
        f = lambda partie, d, n=1: {"partie": partie, "D": d, "nSchwach": n}
        faelle = [f("g1", 1), f("g2", 2), f("g3", 1), f("g3", -1), f("g4", -1), f("g5", 5, 0)]
        t = G.partietest(faelle)
        self.assertEqual((t["positiv"], t["negativ"], t["null"], t["partien"]), (2, 1, 1, 4), "g3 ist P = 0, g5 ohne schwache Kette")
        self.assertEqual((t["ci"]["k"], t["ci"]["n"]), (2, 3), "Intervall nur über P ≠ 0")
        self.assertAlmostEqual(G.spearman([1, 2, 3, 4], [10, 20, 30, 40]), 1.0)
        self.assertIsNone(G.spearman([1, 1, 1], [1, 2, 3]))


# ── künstliches Archiv ────────────────────────────────────────────────────
def baue_archiv(faelle, kaputt=False, lauf=None, ohne=()):
    """faelle: Liste (block, art, ort, partie, farbe, S, B, K, aB, aK). Liefert lies_fn wie G.lies.
    lauf: abweichender kopf.lauf im ersten Block; ohne: Blockschlüssel, die im Archiv fehlen."""
    zeilen, bloecke = [], {}
    for blk, art, ort, partie, farbe, S, B, K, aB, aK in faelle:
        ki = {"S": 1, "W": 2}[farbe]
        B1, K1 = G.setze(S, B, ki), G.setze(S, K, ki)
        B2, K2 = G.setze(B1, aB, 3 - ki), G.setze(K1, aK, 3 - ki)
        if kaputt:
            B2 = list(B2)
            B2[i(18, 18)] = 3 - ki                      # gebaute Abweichung
        t = 3
        vor = [["B", "A1"], ["W", "B1"]]
        zug = lambda z: ["B" if ki == 1 else "W", gtp(z)]   # wie KataGo: B/W, nicht S/W
        antw = lambda z: ["B" if ki == 2 else "W", gtp(z)]
        key = f"{blk}-{art}"
        d = bloecke.setdefault(key, {"key": key, "kopf": {"lauf": G.LAUF}, "karten": {}, "gruppen": {r: {"fragen": {}, "roh": []} for r in ("B1", "K1", "B2", "K2")}})
        d["karten"][ort] = {r: {"brett": b, "z": [1 if v == ki else 0 for v in S]} for r, b in (("S", S), ("B1", B1), ("K1", K1), ("B2", B2), ("K2", K2))}
        for r, z1, z2 in (("B1", B, None), ("K1", K, None), ("B2", B, aB), ("K2", K, aK)):
            fid = f"{key}-{ort}-{r}"
            moves = vor + [zug(z1)] + ([antw(z2)] if z2 is not None else [])
            d["gruppen"][r]["fragen"][fid] = {"id": fid, "moves": moves}
            d["gruppen"][r]["roh"].append({"id": fid, "ownership": [0.5 if r == "K2" else 0.0] * 361, "rootInfo": {"scoreLead": 0}})
        zeilen.append({"block": blk, "ort": ort, "g": partie[0], "nr": partie[1:], "t": t, "farbe": farbe, "A": gtp(B), "B": gtp(B), "K": gtp(K), "art": art, "P1": "1.5"})
    if lauf is not None:
        next(iter(bloecke.values()))["kopf"]["lauf"] = lauf
    puffer = io.BytesIO()
    with tarfile.open(fileobj=puffer, mode="w") as tar:
        for key, d in bloecke.items():
            if key in ohne:
                continue
            inhalt = gzip.compress(json.dumps(d).encode())
            info = tarfile.TarInfo(f"roh/{key}.json.gz")
            info.size = len(inhalt)
            tar.addfile(info, io.BytesIO(inhalt))
    csvpuffer = io.StringIO()
    w = csv.DictWriter(csvpuffer, fieldnames=list(zeilen[0].keys()))
    w.writeheader()
    w.writerows(zeilen)
    ergebnis = {"gueltig": True, "lauf": G.LAUF, "plan": {"proBlock": {"1": 1, "2": 1}}}
    dateien = {"ergebnis.json": json.dumps(ergebnis).encode(), "faelle.csv": csvpuffer.getvalue().encode(), "rohdaten.tar": puffer.getvalue()}
    return lambda name: dateien[name]


def eckfall(blk, art, nr, gegner="g", rettet=True):
    """Schwarzer Stein A19 (2 Freiheiten). K rettet (B19), B spielt weit weg; Weiß antwortet nach B auf A18 (Atari), nach K auf Q4."""
    S = [0] * 361
    S[i(0, 0)] = 1
    S[i(9, 9)] = 2
    B, K = i(15, 15), (i(1, 0) if rettet else i(14, 14))
    aK = i(15, 3) if rettet else i(0, 1)              # ohne Rettung: dieselbe Antwort A18 in beiden Zweigen, also D = 0
    return (blk, art, f"{gegner}{nr}-100", f"{gegner}{nr}", "S", S, B, K, i(0, 1), aK)


class Archiv(unittest.TestCase):
    def setUp(self):
        self.alt = (G.N_HAUPT, G.N_WDH, G.ZIEHUNGEN)
        G.N_HAUPT, G.N_WDH, G.ZIEHUNGEN = 6, 1, 200

    def tearDown(self):
        G.N_HAUPT, G.N_WDH, G.ZIEHUNGEN = self.alt

    def test_gueltiger_lauf(self):
        faelle = [eckfall("1", "h", n, "g") for n in (1, 2, 3)] + [eckfall("2", "h", n, "f") for n in (4, 5, 6)] + [eckfall("1", "w", 1, "g", rettet=False)]
        lies = baue_archiv(faelle)
        aus, alle = G.auswerten(*G.lade(lies))
        g = aus["gegner"]["g"]
        self.assertEqual((g["primaer"]["positiv"], g["primaer"]["negativ"]), (3, 0), "K rettet: in jeder Partie D > 0")
        self.assertEqual(g["D"]["positiv"], 3)
        self.assertEqual(g["nah"], {"B": 0, "K": 3})
        self.assertEqual(g["mitErsatz"]["positiv"], 2, "Ersatz durch die Wiederholung (rettet nicht)")
        self.assertAlmostEqual(g["besitz"]["besitzSchwach"]["mittel"], 0.5)
        with tempfile.TemporaryDirectory() as d:
            G.schreibe(Path(d), aus, alle)
            text = (Path(d) / "bericht.md").read_text(encoding="utf-8")
            self.assertIn("**Gültig.**", text)
            self.assertTrue((Path(d) / "faelle.csv").exists())

    def test_regelverstoss_ist_ungueltig(self):
        faelle = [eckfall("1", "h", n) for n in range(1, 7)] + [eckfall("1", "w", 1)]
        with self.assertRaises(G.Ungueltig):
            G.auswerten(*G.lade(baue_archiv(faelle, kaputt=True)))

    def test_falsche_anzahl_ist_ungueltig(self):
        faelle = [eckfall("1", "h", n) for n in range(1, 4)] + [eckfall("1", "w", 1)]
        with self.assertRaises(G.Ungueltig):
            G.auswerten(*G.lade(baue_archiv(faelle)))

    def test_farbe_der_kataGo_zuege(self):
        # Lauf 49893490338: KataGo schreibt B/W, faelle.csv S/W; die Prüfung darf beide nicht direkt vergleichen
        S = [0] * 361
        S[i(0, 0)] = 1
        weiss = ("1", "h", "g7-100", "g7", "W", [2 if v == 1 else v for v in S], i(15, 15), i(1, 0), i(0, 1), i(15, 3))
        faelle = [eckfall("1", "h", n) for n in range(1, 6)] + [weiss, eckfall("1", "w", 1)]
        aus, _ = G.auswerten(*G.lade(baue_archiv(faelle)))
        self.assertEqual(aus["gegner"]["g"]["faelle"], 6, "Schwarz und Weiß bestehen die Zugprüfung")

    def test_block_aus_anderem_lauf_ist_ungueltig(self):
        faelle = [eckfall("1", "h", n) for n in range(1, 7)] + [eckfall("1", "w", 1)]
        with self.assertRaisesRegex(G.Ungueltig, "stammt aus Lauf 123"):
            G.lade(baue_archiv(faelle, lauf="123"))

    def test_fehlender_block_ist_ungueltig(self):
        faelle = [eckfall("1", "h", n) for n in range(1, 7)] + [eckfall("1", "w", 1)]
        with self.assertRaisesRegex(G.Ungueltig, "Block fehlt im Archiv: 1-w"):
            G.auswerten(*G.lade(baue_archiv(faelle, ohne=("1-w",))))

    def test_main_gueltig_und_ungueltig(self):
        faelle = [eckfall("1", "h", n, "g") for n in (1, 2, 3)] + [eckfall("2", "h", n, "f") for n in (4, 5, 6)] + [eckfall("1", "w", 1, "g")]
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(G.main(["x", d], baue_archiv(faelle)), 0)
            self.assertTrue(json.loads((Path(d) / "ergebnis.json").read_text())["gueltig"])
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(G.main(["x", d], baue_archiv(faelle, kaputt=True)), 1)
            self.assertIn("KEIN URTEIL", (Path(d) / "bericht.md").read_text(encoding="utf-8"))

    def test_werkzeugfehler_wird_kein_urteil_mit_bericht(self):
        # Bughunt Stufe G, Befund 2: ein anderer Fehler als Ungueltig darf bericht.md nicht verhindern
        def kaputt(name):
            return b"{kein json" if name == "ergebnis.json" else b""
        with tempfile.TemporaryDirectory() as d:
            self.assertEqual(G.main(["x", d], kaputt), 1)
            text = (Path(d) / "bericht.md").read_text(encoding="utf-8")
            self.assertIn("KEIN URTEIL", text)
            self.assertIn("Werkzeugfehler JSONDecodeError", text)
            e = json.loads((Path(d) / "ergebnis.json").read_text())
            self.assertFalse(e["gueltig"])

    def test_kein_urteil_im_bericht(self):
        self.assertIn("KEIN URTEIL", G.bericht({}, "Brett B2 folgt nicht den Regeln"))


if __name__ == "__main__":
    unittest.main(verbosity=1)
