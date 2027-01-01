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
            self.assertNotRegex(ref["venue"], r"\bnull\b")
            self.assertEqual(urlsplit(ref["url"]).scheme, "https")
            for field in ("title", "authors", "year", "venue", "locator", "access", "note"):
                self.assertTrue(str(ref[field]).strip(), ref["id"])
        for row in d["results"]:
            if row["result_id"] in {"dynamic3-rfs", "dynamic3-positive"}:
                self.assertIn("from randomization", row["horizon"])
                self.assertTrue({"dynamic3-sap","dynamic3-reporting"} <= set(row["source_ids"].split("|")))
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
            self.assertTrue(l["method"] and l["lead"])
        for r in d["labs"] + d["glossary"]:
            self.assertIn(r["lesson"], lessons)
        questions = d["cases"]["cases"]
        cap = d["cases"]["capstone"]
        self.index(questions, "id")
        for case in questions:
            for n, _ in case["steps"]:
                self.assertIn(n, labs)
            self.assertTrue(case["finding"] and case["interpretation"])
        for part in cap["parts"]:
            self.assertIn(part["lab"], labs)
            self.assertTrue(part["explain"])
            self.assertTrue(part["finding"])
        for item in d["lessons"] + d["labs"] + questions + [cap]:
            self.assertTrue(item["refs"])
            linked.update(item["refs"])
        for kind in ("studies", "results", "assays"):
            for item in d[kind]:
                linked.update(item["source_ids"].split("|"))
        self.assertEqual(linked, set(sources))
        self.assertEqual(set(d["teaching"]["exampleLabs"]), {int(x["id"]) for x in d["exercises"]})
        self.assertTrue(set(d["teaching"]["quick"]) <= labs.keys())

    def test_worked_interpretations(self):
        for section in self.d["lessons"]:
            self.assertFalse({"check", "options", "answer"} & section.keys())
            self.assertFalse(section["title"].endswith("?"))
        audit = self.d["cases"]["capstone"]
        findings = " ".join(p["finding"] for p in audit["parts"])
        for phrase in ("36.77%", "20 of 875", "no observed result", "60-day observation gap", "random assignment"):
            self.assertIn(phrase, findings)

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
        self.assertEqual(draws["P02", "D30"]["status"], "undetected")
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
                    if r["result_id"] == "dynamic3-exposure" and prefix == "comparator_":
                        # Table 2 gives counts by regimen. The abstract gives the sum of rounded percentages.
                        self.assertEqual((n, total), (166 + 143, 349))
                        self.assertEqual(float(value), round(16600 / total, 1) + round(14300 / total, 1))
                        self.assertEqual(round(n * 100 / total, 1), 88.5)
                    else:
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
        # DYNAMIC-III Fig. 1 separates valid tests from the post-withdrawal RFS analyses.
        d3 = studies["dynamic3"]
        negative, positive = rows["dynamic3-rfs"], rows["dynamic3-positive"]
        assigned = int(d3["randomized"])
        tested = int(d3["assay_evaluable"])
        self.assertEqual(assigned, int(d3["screened"]) - 23 - 15)
        self.assertEqual(tested, assigned - (3 + 7) - (2 + 5) - (11 + 6))
        self.assertEqual(tested, (355 + 351) + (131 + 131))
        for field, expected in (("denominator", (355 - 2, 131 - 2)),
                                ("comparator_denominator", (351 - 2, 131 - 1))):
            self.assertEqual((int(negative[field]), int(positive[field])), expected)
            self.assertEqual(rows["dynamic3-exposure"][field], negative[field])
            self.assertEqual(rows["dynamic3-toxicity"][field], negative[field])
        self.assertEqual(int(d3["analysis_n"]), tested - 4 - 3)
        self.assertEqual(int(d3["analysis_n"]), sum(int(row[k]) for row in (negative, positive)
                                                   for k in ("denominator", "comparator_denominator")))
        # Overall events in Fig. 2d are not two-year event counts.
        self.assertFalse(positive["numerator"] or positive["comparator_numerator"])
        self.assertIn("1.16", positive["estimate"])
        self.assertIn("0.87 to 1.53", positive["interval"])
        self.assertEqual(int(rows["dynamic3-exposure"]["numerator"]), 117 + 6)
        toxicity = rows["dynamic3-toxicity"]
        self.assertEqual((toxicity["numerator"], toxicity["comparator_numerator"]), ("22", "37"))
        self.assertIn("Grade 3 or 4 treatment-related", toxicity["endpoint"])
        self.assertFalse(rows["imvigor011-neg1"]["comparator"])
        self.assertEqual(rows["imvigor011-neg2"]["denominator"], "357")
        self.assertEqual(rows["imvigor011-dfs"]["comparator_denominator"], "83")
        self.assertNotEqual(rows["imvigor011-dfs"]["denominator"], rows["imvigor011-safety"]["denominator"])
        self.assertEqual(studies["tie2016"]["randomized"], "0")

    def test_altair_interval_rounding(self):
        rows = self.index(self.d["results"], "result_id")
        for key in ("altair-dfs", "altair-central"):
            row = rows[key]
            estimate, = map(float, re.findall(r"\d+\.\d+", row["estimate"]))
            lower, upper = map(float, re.findall(r"\d+\.\d+", row["interval"]))
            # Check possible overlap with a log-symmetric interval, allowing printed precision.
            largest = ((lower + 0.005) * (upper + 0.005)) ** 0.5
            smallest = ((lower - 0.005) * (upper - 0.005)) ** 0.5
            overlaps = estimate - 0.005 <= largest and estimate + 0.005 >= smallest
            self.assertEqual(overlaps, key == "altair-dfs")
        self.assertIn("if the interval", rows["altair-central"]["limitation"])

    def test_marker_results_and_time_origins(self):
        rows = self.index(self.d["results"], "result_id")
        serial, lead = rows["tie2016-serial"], rows["tie2016-lead"]
        self.assertEqual(int(serial["denominator"]), 8 + 15 + 3 + 1)
        self.assertEqual(int(serial["numerator"]), 8 + 15)
        self.assertEqual(int(serial["comparator_numerator"]), 8 + 3)
        self.assertEqual(int(lead["denominator"]), 19 + 4)  # S3 and S4 include same-day detections.
        self.assertFalse(lead["comparator_denominator"])
        self.assertIn("tie-supplement", lead["source_ids"].split("|"))
        for key, at_risk in (("imvigor011-neg1", 303), ("imvigor011-neg2", 116)):
            self.assertEqual(rows[key]["denominator"], "357")
            self.assertIn(f"{at_risk} remained at risk", rows[key]["interpretation"])
            self.assertIn("cystectomy", rows[key]["horizon"])
        for key in ("dynamic3-positive", "dynamic3-rfs"):
            self.assertIn("unverified", rows[key]["cutoff"])
            self.assertIn("95%", rows[key]["interval"])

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
