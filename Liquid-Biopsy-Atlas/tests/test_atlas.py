"""Exercise the scientific joins, report boundaries and offline artifacts."""
import base64
import csv
import io
import json
from pathlib import Path
import re
import sys
import unittest
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import build


class AtlasTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = build.data()
        cls.meta = json.loads(build.read("chapter.json"))

    def index(self, records, key):
        keyed = {}
        for r in records:
            self.assertTrue(r[key])
            self.assertNotIn(r[key], keyed)
            keyed[r[key]] = r
            self.assertNotIn(None, r)
            self.assertNotIn(None, r.values())
        return keyed

    def test_links_and_checks(self):
        d = self.d
        sources = self.index(d["sources"], "id")
        for ref in sources.values():
            self.assertEqual(urlsplit(ref["url"]).scheme, "https")
            for field in ("title", "authors", "year", "venue", "locator", "access", "note"):
                self.assertTrue(str(ref[field]).strip(), ref["id"])
        linked = set()
        units = self.index(d["units"], "id")
        labs = self.index(d["labs"], "id")
        lessons = self.index(d["lessons"], "id")
        for ordered in (units, lessons, labs):
            self.assertEqual(list(ordered), list(range(1, len(ordered) + 1)))
        self.index(d["glossary"], "term")
        self.index(d["assays"], "id")
        for u in units.values():
            self.assertIn(u["lab"], labs)
        for l in lessons.values():
            self.assertIn(l["unit"], units)
            self.assertTrue(l["method"] and l["why"])
        for r in d["labs"] + d["glossary"]:
            self.assertIn(r["lesson"], lessons)
        questions = d["cases"]["cases"]
        cap = d["cases"]["capstone"]
        self.index(questions, "id")
        for case in questions:
            for n, _ in case["steps"]:
                self.assertIn(n, labs)
            self.assertEqual(len(case["feedback"]), len(case["options"]))
        for part in cap["parts"]:
            self.assertIn(part["lab"], labs)
            self.assertTrue(part["explain"])
        for q in d["lessons"] + questions + cap["parts"]:
            self.assertIn(q["answer"], range(len(q["options"])))
            self.assertEqual(len(set(q["options"])), len(q["options"]))
        for item in d["lessons"] + d["labs"] + questions + [cap]:
            self.assertTrue(item["refs"])
            linked.update(item["refs"])
        for kind in ("studies", "results", "assays"):
            for item in d[kind]:
                linked.update(item["source_ids"].split("|"))
        self.assertEqual(linked, set(sources))
        self.assertEqual(set(d["teaching"]["exampleLabs"]), {int(x["id"]) for x in d["exercises"]})
        self.assertTrue(set(d["teaching"]["quick"]) <= labs.keys())

    def test_marking_matches_the_reviewed_interpretation(self):
        # An in-range key can still point to the distractor after options move.
        lessons = self.index(self.d["lessons"], "id")
        expected = {
            1: "clinical setting and intended use", 2: "could have stayed constant",
            3: "blood-cell source is plausible", 4: "actual collection date",
            5: "separate requirements", 6: "Calibration against that outcome",
            7: "more independent templates", 8: "evidence about quantity differ",
            9: "P02’s valid day 30", 10: "100 people with the reference event",
            11: "more people without an event", 12: "known one-year outcomes",
            13: "free of the defining events", 14: "earliest observed detection",
            15: "earlier scheduled visit", 16: "event on day 120",
            17: "two reports under a single study", 18: "did not establish improved",
            19: "differ from the randomized population", 20: "each study’s own eligible population",
            21: "within an untreated population", 22: "met selection and entered randomization",
            23: "−4.1 points is above", 24: "165 receiving atezolizumab",
            25: "consecutive negative visits", 26: "explicit rule for people who die",
            27: "Link the new report to its parent", 28: "tied to a specific indication",
        }
        for key, phrase in expected.items():
            question = lessons[key]
            self.assertIn(phrase, question["options"][question["answer"]], key)
        for question, phrase in zip(self.d["cases"]["capstone"]["parts"], (
            "Day 30 plasma was undetected", "36.77%", "20 of 875",
            "no observed result", "60-day observation gap", "random assignment"
        ), strict=True):
            self.assertIn(phrase, question["options"][question["answer"]])

    def test_timeline_and_evaluability(self):
        events = self.index(self.d["events"], "fictional_id")
        draws = {}
        for d in self.d["draws"]:
            person = d["fictional_id"]
            key = person, d["visit_id"]
            self.assertNotIn(key, draws)
            draws[key] = d
            end = int(events[person]["last_day"])
            self.assertLessEqual(int(d["planned_day"]), end)
            self.assertEqual(d["status"] == "not_collected", not d["actual_day"])
            if d["actual_day"]:
                self.assertLessEqual(int(d["actual_day"]), end)
            self.assertEqual(d["evaluable"] == "1", d["status"] in {
                "detected", "quantified", "below_quantification", "undetected"})
        self.assertEqual(set(events), {key[0] for key in draws})
        for e in events.values():
            scans = list(map(int, e["scan_days"].split("|")))
            self.assertEqual(scans, sorted(set(scans)))
            self.assertLessEqual(scans[-1], int(e["last_day"]))
            if e["recurrence_day"]:
                self.assertIn(int(e["recurrence_day"]), scans)
            if e["death_day"]:
                self.assertEqual(e["last_day"], e["death_day"])
        self.assertEqual(draws["P01", "D90"]["status"], "not_collected")
        self.assertEqual(draws["P04", "D30"]["status"], "failed")
        self.assertEqual(draws["P01", "D150"]["status"], "detected")
        self.assertEqual(int(events["P01"]["recurrence_day"]) - int(draws["P01", "D150"]["actual_day"]), 60)
        self.assertLess(int(events["P02"]["last_day"]), 365)
        self.assertEqual(events["P02"]["censor_reason"], "lost_to_follow_up")

    def test_horizon_tables(self):
        populations = self.index(self.d["teaching"]["populations"], "id")
        for p in populations.values():
            self.assertEqual(p["total"], sum(p[k] for k in (
                "tp", "fn", "fp", "tn", "unknownNegative", "unknownPositive")))
        for key in ("base", "low"):
            p = populations[key]
            self.assertEqual(p["tp"] / (p["tp"] + p["fn"]), 0.8)
            self.assertEqual(p["tn"] / (p["tn"] + p["fp"]), 0.95)
        full, partial = populations["base"], populations["partial"]
        self.assertEqual(partial["tn"] + partial["unknownNegative"], full["tn"])
        self.assertEqual(partial["fn"], full["fn"])
        self.assertGreater(partial["unknownNegative"], 0)
        self.assertEqual(round(100 * full["fn"] / (full["fn"] + full["tn"]), 2), 2.29)

    def test_reports_populations_and_contrasts(self):
        studies = self.index(self.d["studies"], "study_id")
        rows = self.index(self.d["results"], "result_id")
        reports, populations = {}, {}
        for r in rows.values():
            key = r["study_id"]
            self.assertIn(key, studies)
            self.assertIn(r["report_id"], r["source_ids"].split("|"))
            for field in ("endpoint", "horizon", "cutoff", "follow_up", "locator", "interval",
                          "arm", "value", "interpretation", "limitation", "population"):
                self.assertTrue(r[field].strip(), (r["result_id"], field))
            for index, field, label in ((reports, "report_id", "report"),
                                        (populations, "population_id", "population")):
                self.assertEqual(index.setdefault(r[field], (key, r[label])), (key, r[label]))
            for prefix in ("", "comparator_"):
                if r[prefix + "numerator"]:
                    n, total = (int(r[prefix + k]) for k in ("numerator", "denominator"))
                    self.assertTrue(0 <= n <= total and total > 0)
                    value = r[prefix + "value"].removesuffix("%")
                    precision = len(value.split(".")[1]) if "." in value else 0
                    self.assertAlmostEqual(n * 100 / total, float(value), delta=0.5 * 10 ** -precision)
            if not r["comparator"]:
                self.assertFalse(any(r[k] for k in r if k.startswith("comparator_")))
            if r["margin"]:
                lower = float(re.search(r"interval ([-−+\d.]+) to", r["interval"])[1].replace("−", "-"))
                margin = float(r["margin"].split()[0].replace("−", "-"))
                self.assertEqual(lower > margin, r["result_id"] == "dynamic2-rfs")
        self.assertEqual({s[0] for s in reports.values()}, set(studies))
        early, late = rows["dynamic2-rfs"], rows["dynamic2-rfs5"]
        self.assertEqual(early["population_id"], late["population_id"])
        self.assertLess(early["cutoff"], late["cutoff"])
        self.assertFalse(late["margin"])
        for k in ("dynamic2-rfs", "dynamic2-rfs5", "imvigor011-dfs", "altair-dfs"):
            r = rows[k]
            self.assertEqual(int(r["denominator"]) + int(r["comparator_denominator"]),
                             int(studies[r["study_id"]]["analysis_n"]))
        self.assertFalse(rows["dynamic3-positive"]["denominator"])
        self.assertFalse(rows["imvigor011-neg1"]["comparator"])
        self.assertEqual(rows["imvigor011-neg2"]["denominator"], "357")
        self.assertEqual(rows["imvigor011-dfs"]["comparator_denominator"], "83")
        self.assertNotEqual(rows["imvigor011-dfs"]["denominator"], rows["imvigor011-safety"]["denominator"])
        self.assertEqual(studies["tie2016"]["randomized"], "0")

    def test_offline_files_and_export_boundaries(self):
        reader = build.read(self.meta["entry"])
        raw = re.search(r'<script type="application/json" id="downloads-data">(.*?)</script>', reader)[1]
        packaged = json.loads(raw)
        self.assertEqual(set(packaged), {"examples", "evidence", "guide"})
        for key, encoded in packaged.items():
            self.assertEqual(base64.b64decode(encoded, validate=True),
                             (ROOT / self.meta["resources"][key]).read_bytes())
        self.assertNotIn("agent_files/", reader)
        self.assertNotIn("/Users/", reader)
        for key in ("examples", "evidence"):
            with ZipFile(ROOT / self.meta["resources"][key]) as z:
                self.assertIsNone(z.testzip())
                self.assertEqual(len(z.namelist()), len(set(z.namelist())))
                for name in z.namelist():
                    self.assertFalse(Path(name).is_absolute())
                    self.assertTrue(set(Path(name).parts).isdisjoint(
                        {"..", "agent_files", ".git", "target", "__pycache__", ".venv"}))
                    self.assertNotIn(b"/Users/", z.read(name))
                if key == "evidence":
                    self.assertEqual(set(z.namelist()), set(build.ARCHIVE_FILES))
                    results = list(csv.DictReader(io.StringIO(z.read("data/results.csv").decode())))
                    self.assertEqual(results, self.d["results"])
                else:
                    for name in ("draws.csv", "events.csv"):
                        self.assertEqual(z.read(name), (ROOT / "data" / name).read_bytes())
                    self.assertNotIn("studies.csv", z.namelist())


if __name__ == "__main__":
    unittest.main()
