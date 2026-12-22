"""Offline checks for receptor coordinates and paired public profiles."""

import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from collect_receptors import GENES, annotate, cross_tabulate


class ReferenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((ROOT / "data/reference.json").read_text(encoding="utf-8"))

    def test_reviewed_coordinates(self):
        rows = self.data["receptors"]
        self.assertCountEqual([r["gene"] for r in rows], list(GENES))
        self.assertCountEqual([r["family"] for r in self.data["families"]], list(set(GENES.values())))
        for key in ("accession", "entrez"):
            self.assertEqual(len({r[key] for r in rows}), len(rows))
        for r in rows:
            with self.subTest(gene=r["gene"]):
                self.assertEqual(r["family"], GENES[r["gene"]])
                self.assertRegex(r["sequence"], "^[ACDEFGHIKLMNPQRSTVWY]+$")
                self.assertEqual(len(r["sequence"]), r["length"])
                self.assertTrue(1 <= r["kinaseStart"] < r["kinaseEnd"] <= r["length"])
                self.assertTrue(r["membrane"])
                last = 0
                for span in r["membrane"]:
                    start, end = map(int, span.split("-"))
                    self.assertTrue(last < start < end < r["kinaseStart"])
                    last = end
                self.assertIn("r-uni-" + r["accession"], r["refs"])

    def test_primary_symbol(self):
        alias_only = {"genes": [{"geneName": {"value": "SLTM"}, "synonyms": [{"value": "MET"}]}]}
        with self.assertRaisesRegex(ValueError, "Missing primary symbols.*'MET'"):
            annotate([alias_only], "test")

    def test_feature_positions(self):
        proteins = {r["gene"]: r for r in self.data["receptors"]}
        for feature in self.data["features"]:
            protein = proteins[feature["gene"]]
            self.assertEqual(feature["accession"], protein["accession"])
            self.assertIn("r-uni-" + protein["accession"], feature["refs"])
            self.assertTrue(1 <= feature["start"] <= feature["end"] <= protein["length"])
            if feature["label"].startswith("Phosphotyrosine"):
                self.assertEqual(protein["sequence"][feature["start"] - 1:feature["end"]], "Y")

    def test_partitions(self):
        cohorts = {r["id"]: r for r in self.data["cohorts"]}
        cells = ("mutationOnly", "both", "amplificationOnly", "neither")
        by_group = {}
        for row in self.data["pairs"]:
            key = row["cohortId"], row["gene"], row["membership"]
            self.assertNotIn(key, by_group)
            by_group[key] = row
            self.assertIn(row["cohortId"] + "-source", row["refs"])
            denom = {"intersection": "shared", "combined": "listed"}[row["membership"]]
            self.assertLessEqual(row["eligible"], cohorts[row["cohortId"]][denom])
            self.assertTrue(all(type(row[k]) is int and row[k] >= 0 for k in cells))
            self.assertEqual(sum(row[k] for k in cells), row["eligible"])
        for cohort, counts in cohorts.items():
            self.assertTrue(0 < counts["listed"] <= counts["shared"] <= min(counts["sequenced"], counts["copyProfile"]))
            for gene in GENES:
                listed = by_group[cohort, gene, "combined"]
                overlap = by_group[cohort, gene, "intersection"]
                for cell in cells:
                    self.assertLessEqual(listed[cell], overlap[cell])

    def test_missing_copy_and_duplicate_mutations(self):
        def row(sample, profile, **values):
            return dict(studyId="demo", sampleId=sample, entrezGeneId=1, molecularProfileId="demo_" + profile, **values)

        variants = [row(s, "mutations", mutationType="Missense_Mutation") for s in "aabd"]
        variants += [row("c", "mutations", mutationType="Missense_Mutation", mutationStatus="Germline"),
                     row("e", "mutations", mutationType="Silent")]
        copies = [row(k, "gistic", value=v) for k, v in zip("abcdef", (2, 1, 2, None, 0, 2))]
        # d has no numeric measurement, f has no sequencing, a has two qualifying calls.
        args = "demo", set("abcde"), set("abcdef"), set("bde"), {1: "ERBB2"}, variants
        overlap, listed = cross_tabulate(*args, copies)
        keys = ("eligible", "mutationOnly", "both", "amplificationOnly", "neither")
        self.assertEqual([overlap[k] for k in keys], [4, 1, 1, 1, 1])
        self.assertEqual([listed[k] for k in keys], [2, 1, 0, 0, 1])
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            cross_tabulate(*args, copies + [copies[0]])
        with self.assertRaisesRegex(ValueError, "outside the two source lists"):
            cross_tabulate("demo", set("a"), set("ab"), set("b"), {1: "ERBB2"}, [], [])


if __name__ == "__main__":
    unittest.main()
