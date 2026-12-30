"""Relationships, units and scientific invariants in the public extracts."""

import math
import unittest
from collections import Counter
from urllib.parse import urlparse

from build import load_data

DATA = load_data()
FILES = DATA["files"]["files"]
LOCUS = DATA["locus"]
SOURCES = {s["id"]: s for s in DATA["sources"]}


class EvidenceTests(unittest.TestCase):
    def test_public_citations_and_corrections(self):
        for field in ("number", "id", "url"):
            self.assertEqual(len({s[field] for s in DATA["sources"]}), len(DATA["sources"]))
        for number, s in enumerate(DATA["sources"], 1):
            self.assertEqual(s["number"], number)
            url = urlparse(s["url"])
            self.assertEqual(url.scheme, "https")
            self.assertTrue(url.hostname and not url.username)
            self.assertTrue(all(s[k] for k in ("by", "title", "locator", "license", "reviewed")), s["id"])
            if s["related"]:
                other = SOURCES[s["related"]]
                self.assertEqual(other["related"], s["id"])
                self.assertIn("Correction", [other["type"], s["type"]])

    def test_course_connections(self):
        def ids(items, key="id"):
            values = {r[key] for r in items}
            self.assertEqual(len(values), len(items), key)
            return values

        methods = DATA["assays"] + DATA["structure"]
        assays = ids(methods)
        lessons, labs = ids(DATA["lessons"]), ids(DATA["exercises"])
        groups = ids(DATA["guide"]["groups"])
        ids(DATA["cases"], "slug")
        ids(DATA["reported"], "key")
        for records in (methods, DATA["lessons"], DATA["cases"], DATA["exercises"], DATA["formats"],
                        DATA["chemistries"], DATA["histones"]["primers"], DATA["histones"]["extensions"]):
            for r in records:
                self.assertTrue(r["sources"] and set(r["sources"]) <= SOURCES.keys(), r.get("name"))
        for v in methods + DATA["guide"]["chooser"] + DATA["guide"]["terms"] + DATA["formats"]:
            self.assertIn(v["lesson"], lessons)
        for v in DATA["guide"]["chooser"]:
            self.assertTrue({v["first"], v["second"]} <= assays)
        for lesson in DATA["lessons"]:
            self.assertIn(lesson["id"][0], groups)
            self.assertTrue(lesson["lead"] and lesson["risk"])
            self.assertNotIn("checks", lesson)
        self.assertEqual({v["lab"] for v in DATA["lessons"]}, labs)
        self.assertEqual({k for case in DATA["cases"] for k in case["labs"]}, labs)
        for case in DATA["cases"]:
            self.assertTrue(set(case["lessons"]) <= lessons)
            self.assertTrue(case["observations"])
            for note in case["observations"]:
                self.assertTrue(note["heading"] and note["text"])
                self.assertNotIn("choices", note)
        for v in DATA["reported"]:
            exercise = next(lab for lab in DATA["exercises"] if lab["id"] == v["lab"])
            self.assertIn(v["source"], exercise["sources"])
            self.assertTrue(v["locator"] and math.isfinite(v["value"]))

    def test_release_and_assembly(self):
        experiments = DATA["files"]["experiments"]
        self.assertTrue(experiments.keys() <= SOURCES.keys())
        for key, f in FILES.items():
            self.assertIn(key, SOURCES)
            self.assertIn(key, f["url"])
            self.assertEqual(urlparse(f["url"]).hostname, "www.encodeproject.org")
            self.assertEqual(f["status"], "released")
            self.assertIn(f["experiment"], experiments)
            self.assertRegex(f["md5"], r"^[a-f0-9]{32}$")
            self.assertGreater(f["bytes"], 0)
        self.assertNotEqual(FILES["ENCFF001TOL"]["assembly"], LOCUS["assembly"])
        self.assertEqual(LOCUS["assembly"], "GRCh38")
        self.assertEqual(LOCUS["chrom"], "chr11")
        for t in LOCUS["tracks"]:
            peak, signal = FILES[t["id"]], FILES[t["signal"]]
            self.assertEqual(peak["experiment"], signal["experiment"])
            for f in (peak, signal):
                self.assertEqual(f["assembly"], LOCUS["assembly"])
        for key in ("ENCFF534DCE", "ENCFF128WZG", "ENCFF077FBI"):
            self.assertIn(key, FILES[LOCUS["tracks"][0]["id"]]["parents"])

    def test_coordinates_and_signal(self):
        start, end = LOCUS["start"], LOCUS["end"]
        for track in LOCUS["tracks"]:
            self.assertEqual(len(track["values"]) * LOCUS["signalStep"], end - start)
            self.assertTrue(all(math.isfinite(x) and x >= 0 for x in track["values"]))
            for row in track["peaks"]:
                self.assertEqual(len(row), len(LOCUS["peakColumns"]))
                a, b, *_, offset = row
                self.assertLess(max(start, a), min(end, b))
                self.assertTrue(offset == -1 or 0 <= offset < b - a)
        atac = LOCUS["tracks"][0]["peaks"]
        self.assertGreater(len({r[-1] for r in atac if r[:2] == atac[0][:2]}), 1)
        k27me3 = next(t for t in LOCUS["tracks"] if t["title"] == "H3K27me3")
        self.assertFalse(k27me3["peaks"])
        self.assertGreater(max(k27me3["values"]), 0)
        for g in LOCUS["genes"]:
            self.assertLessEqual(g["start"], g["end"])
            self.assertIn(g["strand"], (-1, 1))

    def test_variant_site_and_evidence(self):
        sites, histones = DATA["sites"], DATA["histones"]
        paper = histones["paperByFamily"]
        reported = {r["key"]: r["value"] for r in DATA["reported"] if r["lab"] == "X07"}
        self.assertIn(paper["source"], SOURCES)
        self.assertEqual(set(paper["rows"]), {p["family"] for p in sites["proteins"].values()})
        expected = {"3": "ltp", "2": "htp", "1a": "isd", "1b": "iss"}
        for i, level in enumerate(paper["classes"]):
            self.assertEqual(sum(v[i] for v in paper["rows"].values()), reported[expected[level]])
        addresses, keys = set(), set()
        for acc, aa, seq, site, label, codes, level, cell in sites["rows"]:
            p = sites["proteins"][acc]
            self.assertEqual(len(p["sequence"]), p["length"])
            self.assertGreater(seq, 0)
            self.assertEqual(p["sequence"][seq - 1], aa)
            self.assertEqual(site + 1, seq)
            self.assertIn(label, sites["labels"])
            self.assertIn(level, histones["levels"])
            self.assertTrue(codes and set(codes) <= histones["symbols"].keys())
            key = (p["family"], cell)
            self.assertNotIn(key, addresses)
            addresses.add(key)
            keys.add((acc, aa, site, label))
        self.assertEqual(len(keys), len(sites["rows"]))
        self.assertEqual({x[-1] for x in keys}, set(sites["labels"]))
        for p in histones["primers"]:
            self.assertIn((p["protein"], p["residue"], p["site"], p["label"]), keys)
        self.assertEqual(sites["proteins"]["P68431"]["sequence"][4], "K")
        self.assertNotEqual(histones["aliases"]["meX (K)"], "me3")

    def test_cpg_measurements_and_chemistry(self):
        channels = {entry["id"]: entry["states"] for entry in DATA["chemistries"]}
        for values in channels.values():
            self.assertEqual(len(values), len(("C", "5mC", "5hmC", "5fC", "5caC")))
            self.assertTrue(set(values) <= {"C", "T"})
        self.assertEqual(channels["BS"][1:3], ["C", "C"])
        self.assertEqual(channels["oxBS"][1:3], ["C", "T"])
        self.assertEqual(channels["TAB-seq"][1:3], ["T", "C"])
        for key, rows in DATA["wgbs"].items():
            self.assertEqual(FILES[key]["assembly"], LOCUS["assembly"])
            self.assertEqual(FILES[key]["role"], "reference CpGs")
            pairs = set()
            for a, b, strand, coverage, pct, ref, called in rows:
                self.assertTrue(LOCUS["start"] <= a < b <= LOCUS["end"])
                self.assertEqual(a + 1, b)
                self.assertIn(strand, "+-")
                self.assertNotIn((a, strand), pairs)
                pairs.add((a, strand))
                self.assertEqual(ref, "CG")
                self.assertTrue(called and coverage > 0 and 0 <= pct <= 100)

    def test_contacts_and_parents(self):
        fine, coarse = sorted(DATA["contacts"], key=lambda x: x["binsize"])
        for attr in ("source", "chrom", "start", "end"):
            self.assertEqual(fine[attr], coarse[attr])
        matrix = fine["source"]
        self.assertEqual(fine["chrom"], LOCUS["chrom"])
        for key in ("ENCFF134HIZ", "ENCFF173VDJ"):
            self.assertIn(matrix, FILES[key]["parents"])
        self.assertNotIn(matrix, FILES["ENCFF693XIL"]["parents"])
        q = FILES[matrix]["qc"]
        self.assertEqual(q["hic_contacts"], q["intra_chromosomal"] + q["inter_chromosomal"])
        self.assertLessEqual(q["long_range_greater_than_20kb"], q["intra_chromosomal"])
        for m in (fine, coarse):
            n = len(m["triangle"])
            self.assertEqual(m["end"] - m["start"], n * m["binsize"])
            self.assertEqual(len(m["scale"]), n)
            self.assertTrue(all(x is None or math.isfinite(x) and x > 0 for x in m["scale"]))
            self.assertLessEqual(m["offset"] + m["length"], FILES[matrix]["bytes"])
            self.assertRegex(m["sha256"], r"^[a-f0-9]{64}$")
            for i, row in enumerate(m["triangle"]):
                self.assertEqual(len(row), n - i)
                self.assertTrue(all(isinstance(x, int) and x >= 0 for x in row))
        factor, remainder = divmod(coarse["binsize"], fine["binsize"])
        self.assertEqual(remainder, 0)
        merged = Counter()
        for i, row in enumerate(fine["triangle"]):
            for j, value in enumerate(row, i):
                merged[i // factor, j // factor] += value
        for i, row in enumerate(coarse["triangle"]):
            for j, value in enumerate(row, i):
                self.assertEqual(merged[i, j], value, (i, j))
        for (a, b, c, d), observed in zip(LOCUS["loops"], LOCUS["loopObserved"], strict=True):
            self.assertTrue(a < b and c < d)
            self.assertEqual(b - a, d - c)
            matrix = next(m for m in DATA["contacts"] if m["binsize"] == b - a)
            i, left_offset = divmod(a - matrix["start"], b - a)
            j, right_offset = divmod(c - matrix["start"], b - a)
            self.assertEqual((left_offset, right_offset), (0, 0))
            self.assertEqual(matrix["triangle"][i][j-i], observed)
            self.assertTrue(any(s < LOCUS["end"] and e > LOCUS["start"] for s, e in [(a, b), (c, d)]))
