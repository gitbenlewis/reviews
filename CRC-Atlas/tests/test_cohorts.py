"""Exercise eligibility and pairing using invented specimens."""

import json
import sys
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import collect_cohorts as cc


class CaseOverlap(unittest.TestCase):
    def test_union_of_separate_constrained_files(self):
        params = parse_qs(urlsplit(cc.gdc_query(("rna", "maf"))).query)
        self.assertEqual(params["size"], ["0"])
        filters = json.loads(params["filters"][0])
        queries = filters["content"][1]
        self.assertEqual(queries["op"], "or")
        self.assertEqual([item["op"] for item in queries["content"]], ["and", "and"])
        self.assertIn("STAR - Counts", json.dumps(queries["content"][0]))
        self.assertNotIn("STAR - Counts", json.dumps(queries["content"][1]))

    def test_inclusion_exclusion(self):
        r = cc.overlap(12, 5, 9, 11)
        self.assertEqual((r["both"], r["leftOnly"], r["rightOnly"], r["neither"]), (3, 2, 6, 1))
        self.assertEqual(cc.overlap(3, 2, 1, 3)["both"], 0)
        for n in (7, 13):
            with self.assertRaises(ValueError):
                cc.overlap(12, 5, 9, n)


class TumorAndPerson(unittest.TestCase):
    def test_repeated_biopsies_failed_assays_and_panel_membership(self):
        patients = dict(zip("abcde", "AABCD"))
        r = cc.mutation_summary(patients, set(patients), set("abce"), set("abcd"), set("ab"), {"b"})
        self.assertEqual(r, dict(eligible=3, positive=2, people=2, positivePeople=1,
                                 noSequence=1, offPanel=1, originUnspecified=1))
        single = cc.mutation_summary(patients, {"b"}, {"b"}, {"b"}, {"b"}, set())
        self.assertEqual(single["positivePeople"], 1)

    def test_keep_unknown_origin_exclude_germline_and_silent(self):
        row = dict(sampleId="a", mutationType="Missense_Mutation", mutationStatus="NA", proteinChange="G12C")
        calls = cc.reported([row, row, dict(row, mutationStatus="Germline"),
                             dict(row, sampleId="b", mutationType="Silent")])
        self.assertEqual(calls, {("a", "G12C", "NA")})

    def test_missing_age_is_not_average_onset(self):
        group = {"AGE_GROUPS": {"a": "EO", "b": "AO"}, "USED_IN_GENOMIC_MSS_ANALYSIS": dict.fromkeys("abc", "1"),
                 "PRIMARY_TUMOR_LOCATION": dict(zip("abc", ("Right", "Left", "Rectum")))}
        sets = {k: samples for k, _, _, samples in cc.group_map("age", dict(zip("abc", "ABC")), group)}
        self.assertEqual(sets["all"] - (sets["young"] | sets["older"]), {"c"})
        self.assertEqual(sets["ao-mss"], {"b"})


class Expression(unittest.TestCase):
    def test_median_within_tissue_then_pair_then_difference(self):
        # A has two metastases, B has a measured zero, and C has no metastasis.
        patients = dict(zip("abcdef", "AAABBC"))
        tissues = dict(zip("abcdef", ["Primary", "Metastasis", "Metastasis", "Primary", "Metastasis", "Primary"]))
        rows = list(cc.expression_pairs(dict(zip("abcdef", [6, 2, 4, 0, 1, 50])), patients, tissues))
        r = next(z for z in rows if z["first"] == "Primary")
        self.assertEqual((r["firstPeople"], r["secondPeople"], r["paired"]), (3, 2, 2))
        self.assertEqual((r["firstMedian"], r["pairedFirst"], r["pairedSecond"]), (6, 3, 2))
        self.assertEqual(r["difference"], -1)
        self.assertEqual((r["higher"], r["lower"]), (1, 1))

    def test_absent_profile_differs_from_measured_zero(self):
        missing = list(cc.expression_pairs({}, {}, {}))[0]
        self.assertEqual(missing["paired"], 0)
        self.assertIsNone(missing["difference"])
        values = {"a": 0, "b": 0}
        ties = next(cc.expression_pairs(values, dict.fromkeys(values, "one"), {"a": "Normal", "b": "Primary"}))
        self.assertEqual((ties["difference"], ties["equal"]), (0, 1))
        floats = next(cc.expression_pairs({"a": 0.0, "b": 0.0}, dict.fromkeys(values, "one"),
                                          {"a": "Normal", "b": "Primary"}))
        self.assertEqual(cc.digest(ties), cc.digest(floats))


if __name__ == "__main__":
    unittest.main()
