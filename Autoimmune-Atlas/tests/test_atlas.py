"""Check public record links, units, arithmetic and the actual offline deliverables."""
import csv
import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from urllib.parse import urlsplit
import zipfile

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
STUDIES = ROOT / "data/studies"
DATA = {p.stem: json.loads(p.read_text()) for p in (ROOT / "data").rglob("*.json")}
SOURCES = DATA["sources"]


class Evidence(unittest.TestCase):
    def test_references(self):
        seen = set()
        for key, ref in SOURCES.items():
            for field in ("title", "by", "kind", "where", "url", "date"):
                self.assertTrue(ref[field], (key, field))
            for field in ("url", "correction"):
                if field in ref:
                    u = urlsplit(ref[field])
                    self.assertEqual(u.scheme, "https")
                    self.assertTrue(u.hostname)
            self.assertNotIn(ref["url"], seen)
            seen.add(ref["url"])

        def check(value):
            if isinstance(value, dict):
                if "refs" in value:
                    self.assertTrue(value["refs"])
                    self.assertFalse(set(value["refs"]) - SOURCES.keys())
                for child in value.values():
                    check(child)
            elif isinstance(value, list):
                for child in value:
                    check(child)

        check(DATA)
        for p in STUDIES.glob("*.json"):
            if p.stem != "synovium":
                for row in DATA[p.stem]:
                    self.assertTrue(row["refs"])
        for name in ["exercises", "panels", "labs", "profiles"] + [p.stem for p in STUDIES.glob("*.json")]:
            if isinstance(DATA[name], list):
                for row in DATA[name]:
                    for ref in row["refs"]:
                        self.assertNotEqual(SOURCES[ref]["kind"], "Retraction", name)

    def test_relationships(self):
        for name in ("lessons", "profiles", "exercises"):
            ids = [row["id"] for row in DATA[name]]
            self.assertEqual(ids, list(range(1, len(ids) + 1)), name)
        profiles = {p["id"]: p for p in DATA["profiles"]}
        labs = {l["id"] for l in DATA["labs"]}
        self.assertEqual(len(labs), len(DATA["labs"]))
        for item in DATA["profiles"] + DATA["lessons"] + DATA["exercises"]:
            self.assertIn(item["lab"], labs | {"ana"})
        for p in profiles.values():
            self.assertIn(p["peer"], profiles)
            self.assertNotEqual(p["id"], p["peer"])
            for field in ("name", "organs", "mechanism", "life", "biology", "target", "readout",
                          "evidence", "outcome", "limit", "refs"):
                self.assertTrue(p[field], (p["name"], field))
            self.assertIn(p["id"], DATA["lessons"][p["lesson"] - 1]["profiles"])
        for l in DATA["lessons"] + DATA["labs"]:
            self.assertFalse(set(l["profiles"]) - profiles.keys())
            if l.get("exercise"):
                self.assertIn(DATA["exercises"][l["exercise"] - 1]["lab"], (l["id"], "ana"))
        for l in DATA["lessons"]:
            self.assertTrue(l["body"] and l["example"] and l["limit"] and l["steps"] and l["refs"])
            self.assertNotIn("qs", l)
        for a in DATA["antibody"]:
            for contrast in ([a, a["contrast"]] if "contrast" in a else [a]):
                self.assertTrue(contrast["interpretation"] and contrast["limit"] and contrast["refs"])
        for lab in DATA["labs"]:
            self.assertTrue(lab["intro"] and lab["refs"])
            self.assertNotIn("check", lab)
        for g in DATA["glossary"]:
            self.assertIn(g["lesson"], {l["id"] for l in DATA["lessons"]})

        directory = DATA["portfolio"]
        terms = directory["terms"]
        self.assertEqual({t["group"] for t in terms}, set(range(1, len(directory["groups"]) + 1)))
        self.assertEqual(len({(t["group"], t["term"]) for t in terms}), len(terms))
        for term in terms + DATA["boundaries"]:
            self.assertTrue(term.get("profile") or term.get("note"), term)
            if term.get("profile"):
                self.assertIn(term["profile"], profiles)
            if term.get("note"):
                self.assertTrue(term["refs"] and term["category"])

    def test_adapt_analysis_sets(self):
        panel = next(row for row in DATA["panels"] if row.get("result", {}).get("study") == "ADAPT")
        efficacy = panel["result"]
        self.assertEqual((efficacy["active"], efficacy["activeTotal"]), (44, 65))
        self.assertEqual((efficacy["control"], efficacy["controlTotal"]), (19, 64))
        harms = [row for row in DATA["harms"] if row["study"] == "ADAPT"]
        self.assertEqual({r["arm"]: (r["affected"], r["exposed"]) for r in harms},
                         {"Efgartigimod": (4, 84), "Placebo": (7, 83)})
        self.assertTrue(all("adaptFDA" in r["refs"] for r in [panel, *harms]))

    def test_denominators(self):
        for name, numerator, total in (("nhanes", "positive", "tested"), ("cells", "met", "eligible"),
                                       ("tulip", "active", "total"), ("tulip", "control", "placebo"),
                                       ("harms", "affected", "exposed")):
            for row in DATA[name]:
                self.assertGreater(row[total], 0)
                self.assertTrue(0 <= row[numerator] <= row[total], row)
        for name, measure in (("nhanes", "weighted"), ("tulip", "difference"), ("cooccurrence", "ratio"),
                              ("diabetes", "effect"), ("genetics", "odds")):
            for r in DATA[name]:
                if r[measure] is not None:
                    self.assertTrue(r["low"] <= r[measure] <= r["high"], r)
        for r in DATA["harms"]:
            self.assertTrue(r["window"] and r["event"] and r["arm"])
        for study in {r["study"] for r in DATA["cells"]}:
            rows = [r for r in DATA["cells"] if r["study"] == study]
            self.assertEqual(len({r["disease"] for r in rows}), len(rows))
            safety = {r["exposed"] for r in DATA["harms"] if r["study"] == study}
            self.assertEqual({sum(r["eligible"] for r in rows)}, safety)
            if study == "CASTLE":
                self.assertTrue(all(r["role"] == "Secondary" and r["followUp"] == "24 weeks" for r in rows))

    def test_adjustment_and_time(self):
        survey = DATA["nhanes"][0]
        self.assertEqual(round(100 * survey["positive"] / survey["tested"], 1), 14.1)
        self.assertEqual(survey["weighted"], 13.8)
        primary = [(r["trial"], r["measure"]) for r in DATA["tulip"] if r["role"] == "Primary"]
        self.assertCountEqual(primary, [("TULIP-1", "SRI-4"), ("TULIP-2", "BICLA")])
        r = next(r for r in DATA["tulip"] if r["trial"] == "TULIP-2")
        control = 100 * r["control"] / r["placebo"]
        self.assertEqual((round(control, 1), r["adjustedControl"]), (31.3, 31.5))
        crude = 100 * r["active"] / r["total"] - control
        self.assertEqual((round(crude, 1), r["difference"]), (16.5, 16.3))
        event, median, rate, registry, protect = DATA["diabetes"]
        self.assertEqual(event["unit"], "people")
        self.assertEqual(median["unit"], "months")
        self.assertEqual(rate["unit"], "% per year")
        self.assertIn("Disputed unit", registry["effectType"])
        for arm in ("active", "control"):
            observed = 100 * event[arm] / event[arm + "Total"]
            self.assertEqual(round(observed), registry[arm])
            self.assertNotEqual(round(observed, 1), rate[arm])
        self.assertIn("ln(", protect["measure"])
        self.assertAlmostEqual(protect["active"] - protect["control"], protect["effect"])

    def test_observation_units(self):
        lupus, comparison, repeats = DATA["arrays"]
        self.assertGreater(lupus["arrays"], lupus["people"])
        self.assertIsNone(comparison["people"])
        self.assertIsNone(repeats["people"])
        syn = DATA["synovium"]
        self.assertEqual(sum(n for x, y, n in syn["grid"]), sum(syn["sources"].values()))
        self.assertEqual(len({(x, y) for x, y, _ in syn["grid"]}), len(syn["grid"]))
        self.assertTrue(all(isinstance(n, int) and n > 0 for _, _, n in syn["grid"]))
        self.assertEqual(set(syn["sources"]), {"Reused AMP", "New collections"})


class Delivery(unittest.TestCase):
    def test_reader_and_archives(self):
        subprocess.run([sys.executable, "-B", "build.py", "--check"], cwd=ROOT, check=True)
        with (zipfile.ZipFile(ROOT / "output/data/Autoimmune-evidence.zip") as data,
              zipfile.ZipFile(ROOT / "output/data/Autoimmune-examples.zip") as examples):
            for archive in (data, examples):
                self.assertIsNone(archive.testzip())
                for name in archive.namelist():
                    self.assertFalse(Path(name).is_absolute() or ".." in Path(name).parts)
                    self.assertNotRegex(name, r"agent_files|\.PLAN\.md|\.xlsx")
                    if name.endswith(".csv"):
                        rows = csv.DictReader(io.StringIO(archive.read(name).decode()))
                        self.assertEqual(len(rows.fieldnames), len(set(rows.fieldnames)))
                        self.assertTrue(all(None not in r and None not in r.values() for r in rows))
            for name in examples.namelist():
                if name.startswith("inputs/"):
                    self.assertEqual(examples.read(name), data.read(Path(name).name))
            citations = csv.DictReader(io.StringIO(data.read("sources.csv").decode()))
            self.assertEqual([(int(r["number"]), r["key"]) for r in citations], list(enumerate(SOURCES, 1)))

    def test_extracted_examples(self):
        with tempfile.TemporaryDirectory() as directory:
            with zipfile.ZipFile(ROOT / "output/data/Autoimmune-examples.zip") as z:
                z.extractall(directory)
            for e in DATA["exercises"]:
                stem = f'E{e["id"]:02}'
                expected = (Path(directory) / (stem + ".txt")).read_text()
                for command in ([sys.executable, "-B", stem + ".py"], ["Rscript", "--vanilla", stem + ".R"]):
                    with self.subTest(program=command[-1]):
                        actual = subprocess.check_output(command, cwd=directory, text=True)
                        self.assertEqual(actual, expected)

    def test_pdf_destinations(self):
        pdf = PdfReader(ROOT / "output/pdf/Autoimmune-reference-guide.pdf")
        dest = pdf.named_destinations
        links = set()
        for page in pdf.pages:
            for tag in page.get("/Annots", []):
                link = tag.get_object()
                if "/Dest" in link:
                    self.assertIn(link["/Dest"], dest)
                if "/A" in link:
                    url = link["/A"]["/URI"]
                    self.assertTrue(url.startswith("https://") and "guide.invalid" not in url)
                    links.add(url)
        self.assertIn("Benjamin Lewis", pdf.pages[0].extract_text())
        self.assertTrue({"https://gitbenlewis.github.io/reviews/", "https://gitbenlewis.github.io/reviews/#methodology"} <= links)
        self.assertIn("20550534", pdf.pages[0].extract_text())
        for ref in SOURCES.values():
            self.assertIn(ref["url"], links)
            if ref.get("correction"):
                self.assertIn(ref["correction"], links)
        for key, stem in (("lessons", "lesson"), ("profiles", "profile"), ("exercises", "exercise")):
            for row in DATA[key]:
                self.assertIn(f'/{stem}/{row["id"]}', dest)


if __name__ == "__main__":
    unittest.main()
