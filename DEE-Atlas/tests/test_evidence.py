"""Check study populations, links, units and the admissible calculations."""
from copy import deepcopy
from pathlib import Path
import sys
import unittest
from urllib.parse import urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import build


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build.load()
        cls.by_id = {name: {r["id"]: r for r in rows} for name, rows in cls.data.items()}
        cls.v = {k: r["value"] for k, r in cls.by_id["facts"].items()}

    def test_sources_and_corrections(self):
        records = self.by_id["sources"]
        for s in records.values():
            with self.subTest(source=s["id"]):
                self.assertTrue(all(s[k].strip() for k in ("title", "author", "kind", "locator", "year", "venue")))
                self.assertTrue(urlparse(s["url"]).hostname)
                if s["pmid"]:
                    pmc = {"31054119": "PMC6694367", "24591078": "PMC4158617",
                           "34293636": "PMC10164279"}.get(s["pmid"])
                    expected = (f"https://pmc.ncbi.nlm.nih.gov/articles/{pmc}/" if pmc else
                                f"https://pubmed.ncbi.nlm.nih.gov/{s['pmid']}/")
                    self.assertEqual(s["url"], expected)
                if s["correction"]:
                    self.assertNotEqual(s["id"], s["correction"])
                    self.assertFalse(records[s["correction"]]["correction"])
        for s in ("burgess", "review", "resist", "sudep", "spasmDiary"):
            self.assertTrue(records[s]["correction"])

    def test_topic_and_case_links(self):
        self.assertNotIn("questions", self.data)
        for topic in self.data["lessons"]:
            self.assertIn(topic["next"], self.by_id["lessons"])
            self.assertTrue(topic["interpretation"].strip())
        for row in self.data["steps"]:
            self.assertTrue(row["context"].strip() and row["interpretation"].strip())
        self.assertEqual({r["caseId"] for r in self.data["steps"]}, self.by_id["cases"].keys())
        for task in self.data["calculations"]:
            for key in task["keys"].split():
                self.assertLessEqual(set(self.by_id["facts"][key]["refs"].split()), set(task["refs"].split()))

    def test_iciss_populations_and_contrasts(self):
        v = self.v
        self.assertEqual(v["icA"] + v["icB"], v["icAll"])
        for group in ("A", "B"):
            self.assertLessEqual(v["yes"+group], v["e"+group])
            self.assertLessEqual(v["e"+group], v["dev"+group])
            self.assertLessEqual(v["dev"+group], v["ic"+group])
        gap = 100 * (v["stopA"] / v["icA"] - v["stopB"] / v["icB"])
        self.assertAlmostEqual(gap, 15.0, places=1)
        self.assertAlmostEqual(v["scoreB"] - v["scoreA"], -1.2)
        self.assertEqual(v["devA"] + v["devB"] - v["eA"] - v["eB"], 4)

    def test_kcnt1_populations_and_follow_up(self):
        v = self.v
        self.assertLessEqual(v["ek"] + v["escn"], v["solved"])
        self.assertLessEqual(v["solved"], v["eim"])
        self.assertEqual(v["kAll"], v["ke"] + v["kOther"] + v["kShe"] + v["kElse"])
        self.assertEqual(v["kAll"], v["kNew"] + v["kPrior"])
        self.assertLessEqual(v["kNewE"], min(v["kNew"], v["ke"]))
        self.assertNotEqual(self.by_id["facts"]["ek"]["refs"], self.by_id["facts"]["ke"]["refs"])
        self.assertEqual(v["ky12"] + v["ky6"] + v["ky3"], v["kyN"])
        self.assertLessEqual(v["kyFull"], v["kyResp"])
        self.assertLessEqual(v["kyAff"], v["kyN"])
        self.assertGreaterEqual(v["kyEv"], v["kyAff"])
        self.assertEqual(self.by_id["facts"]["kyEv"]["unit"], "events")
        self.assertEqual(self.by_id["facts"]["kyAff"]["unit"], "participants")
        self.assertTrue(all("kyFirst" not in m["keys"].split() for m in self.data["calculations"]))
        for name in ("natural", "kandle", "kyron", "healthy", "dravet", "lgs"):
            s = self.by_id["studies"][name]
            self.assertIn(s["code"], s["refs"].split())
            self.assertIn(s["code"], self.by_id["sources"][s["code"]]["url"])

    def test_reject_invalid_evidence(self):
        for table, key, field, value in [
            ("facts", "icA", "value", 0), ("facts", "scoreB", "value", float("nan")),
            ("facts", "asoH", "value", 1), ("facts", "drRep", "unit", "recordings"),
            ("facts", "kyN", "value", -1), ("facts", "qUsed", "value", None),
            ("lessons", "G01", "refs", "unresolved"), ("sources", "review", "correction", "missing"),
            ("calculations", "M22", "keys", "ek kAll"),
        ]:
            with self.subTest(key=key, value=value):
                data = deepcopy(self.data)
                next(r for r in data[table] if r["id"] == key)[field] = value
                with self.assertRaises(ValueError):
                    build.validate(data)


if __name__ == "__main__":
    unittest.main()
