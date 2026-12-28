"""Denominators, assay overlap and missing data in small synthetic inputs."""

import json
from pathlib import Path
import sys
import unittest
from urllib.parse import parse_qs, urlparse

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import collect_cohorts as cc


class ProjectAvailability(unittest.TestCase):
    def test_pair_query_uses_union_of_two_file_conditions(self):
        parameters = parse_qs(urlparse(cc.query(("ascat", "rna"))).query)
        self.assertEqual(parameters["size"], ["0"])
        criteria = json.loads(parameters["filters"][0])
        self.assertEqual(criteria["op"], "and")
        files = criteria["content"][1]
        self.assertEqual(files["op"], "or")
        self.assertEqual([item["op"] for item in files["content"]], ["and", "and"])
        self.assertEqual(cc.overlap(10, 6, 4, 8),
                         dict(either=8, both=2, leftOnly=4, rightOnly=2, neither=2))
        with self.assertRaises(ValueError):
            cc.overlap(10, 6, 4, 3)

    def test_project_facet_can_include_other_projects(self):
        buckets = [{"key": "TCGA-KICH", "doc_count": 9}, {"key": "elsewhere", "doc_count": 3}]
        result = {"data": {"hits": [], "pagination": {"total": 9},
                           "aggregations": {"project.project_id": {"buckets": buckets}}}}
        self.assertEqual(cc.project_counts(result), {"TCGA-KIRC": 0, "TCGA-KIRP": 0, "TCGA-KICH": 9})
        result["data"]["pagination"]["total"] = 10
        with self.assertRaises(ValueError):
            cc.project_counts(result)


class PublishedTables(unittest.TestCase):
    def test_count_tumors_once_and_distinguish_untested(self):
        head = dict(C="PanKidney Pathology", M="PanKidney MAF", N="Copy Number Data",
                    O="PanKidney mRNA", P="PanKidney miRNA", AA="VHL Mutation")
        tests = dict(C="PRCC T1", M="1", N="1", O="1", P="0", T="KIRP")
        histology, events = cc.panel_summary(iter([head, tests, dict(tests, AA="Missense x2", N="0"),
                                                   dict(tests, M="0", AA="n/a"), {"AP": "footer"}]))
        self.assertEqual({r["id"] for r in histology}, {"g-hist-pap", "g-hist-t1"})
        for r in events:
            self.assertEqual(r["eligible"], 3)
            self.assertEqual(r["unlisted"], 1)
            self.assertEqual(r["annotated"], int(r["selection"] == "maf"))
            self.assertEqual(r["excluded"], 3 - r["included"])
        with self.assertRaisesRegex(ValueError, "missingness"):
            cc.panel_summary(iter([head, dict(tests, AA="n/a")]))

    def test_paired_median_uses_same_genes_and_annotated_groups_overlap(self):
        header = dict(D="protein log2 Fold change", E="RNA log2 Fold change",
                      L="Tumor Spearman Correlation", N="NAT Spearman Correlation", P="X", Q="Y")
        gene = dict(A="A", D="-1.2", E="1.1", L="0", N="0.6", P="1", Q="1")
        pairs, groups = cc.paired_genes(iter([header, gene, dict(gene, A="B", L="-0.3", Q="0")]))
        self.assertEqual(pairs[0]["programs"], ["X", "Y"])
        self.assertEqual([r["tumorMedian"] for r in groups], [-0.15, -0.15, 0])
        self.assertEqual([r["genes"] for r in groups], [2, 2, 1])
        with self.assertRaisesRegex(ValueError, "duplicated"):
            cc.paired_genes(iter([header, gene, gene]))
        with self.assertRaisesRegex(ValueError, "Correlation"):
            cc.paired_genes(iter([header, dict(gene, L="1.2")]))

    def test_disagreement_exposes_changed_key_and_leaves_snapshot_intact(self):
        saved = {"programs": [{"id": "group-a", "tumorMedian": 0.5}]}
        with self.assertRaisesRegex(SystemExit, "group-a"):
            cc.check(saved, {"programs": [{"id": "group-a", "tumorMedian": 0.2}]})
        self.assertEqual(saved["programs"][0]["tumorMedian"], 0.5)


if __name__ == "__main__":
    unittest.main()
