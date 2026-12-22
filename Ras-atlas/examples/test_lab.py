"""Focused checks of the synthetic lessons and TCGA specimen counting, all offline."""

import csv
import json
import shutil
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "examples"))

import collect_landscape as landscape
import ras_lab


class Lessons(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.output = subprocess.check_output([sys.executable, "-B", str(ROOT / "examples/ras_lab.py")], cwd=ROOT.parent)
        rows = csv.DictReader(cls.output.decode("utf-8").splitlines(), delimiter="\t")
        cls.results = {(r["synthetic_lab"], r["item"], r["metric"]): r["value"] for r in rows}

    def test_versioned_codons(self):
        self.assertEqual(self.results["variants", "NM_004985.5:c.34G>T", "KRAS"], "p.(Gly12Cys)")
        self.assertEqual(self.results["variants", "NM_002524.5:c.182A>G", "NRAS"], "p.(Gln61Arg)")
        self.assertEqual(self.results["variants", "NM_005343.4:c.182A>G", "HRAS"], "p.(Gln61Arg)")
        with self.assertRaisesRegex(ValueError, "reference codon"):
            ras_lab.annotate(dict(position="34", codon="GGT", reference="C", alternate="T"))

    def test_fraction_checks_and_overlap(self):
        self.assertEqual(float(self.results["mixtures", "gain_one_mutant", "ccf_check"]), 1.04)
        self.assertEqual(float(self.results["mixtures", "gain_two_mutant", "ccf"]), .52)
        self.assertEqual(float(self.results["clones", "marrow_A", "overlap_min"]), .30)
        self.assertEqual(float(self.results["clones", "marrow_B", "overlap_min"]), 0.)

    def test_conditioning_and_readouts(self):
        self.assertLess(float(self.results["dependencies", "pooled", "mean_difference"]), 0)
        for tissue in ("pancreas", "lung"):
            self.assertGreater(float(self.results["dependencies", tissue, "mean_difference"]), 0)
        self.assertEqual(float(self.results["screen", "k1", "adjusted_log2_ratio"]), -2)
        self.assertEqual(float(self.results["screen", "k2", "adjusted_log2_ratio"]), 0)
        self.assertEqual(float(self.results["rna", "A_DUSP6", "log2_ratio"]), -1)
        self.assertEqual(float(self.results["phospho", "24", "relative_to_baseline"]), 1)
        self.assertEqual(float(self.results["cells", "pooled", "counts_per_million"]), 9500)
        self.assertEqual(float(self.results["cells", "equal_donor_weight", "counts_per_million"]), 7000)
        self.assertAlmostEqual(float(self.results["plasma", "followup", "p_zero_if_unchanged"]), .99**100, places=6)

    @unittest.skipUnless(shutil.which("Rscript"), "Rscript unavailable")
    def test_base_r_reproduces_python(self):
        with TemporaryDirectory() as tmp:
            unpacked = Path(tmp) / "RAS examples"
            (unpacked / "examples").mkdir(parents=True)
            script = shutil.copyfile(ROOT / "examples/ras_lab.R", unpacked / "examples/ras_lab.R")
            shutil.copytree(ROOT / "data/examples", unpacked / "data/examples")
            actual = subprocess.check_output(["Rscript", "--vanilla", str(script)], cwd=tmp)
        self.assertEqual(actual.splitlines(), self.output.splitlines())


class CohortCounting(unittest.TestCase):
    def setUp(self):
        sid = "demo" + landscape.SUFFIX
        self.study = dict(studyId=sid, name="Demo", importDate="2026-12-01")
        self.samples = dict(studyId=sid, sampleListId=sid + "_sequenced", sampleIds=["A", "B", "C"], sampleCount=3)
        self.call = dict(studyId=sid, molecularProfileId=sid + "_mutations", sampleId="A",
                         entrezGeneId=3845, proteinChange="G12C", mutationType="Missense_Mutation")

    def test_union_and_partner_classes(self):
        events = [self.call, self.call, dict(self.call, proteinChange="G13D"),
                  dict(self.call, sampleId="B", proteinChange="K117N", mutationStatus="Germline"),
                  dict(self.call, sampleId="C", proteinChange="G12G"),
                  dict(self.call, sampleId="C", proteinChange="K16E"),
                  dict(self.call, entrezGeneId=6794, mutationType="Frame_Shift_Del"),
                  dict(self.call, sampleId="C", entrezGeneId=6794, mutationType="Splice_Region")]
        _, hits, pairs, _ = landscape.aggregate(self.study, self.samples, events)
        self.assertEqual(hits, {("KRAS", "Any hotspot"): 1, ("KRAS", "G12C"): 1, ("KRAS", "G13D"): 1})
        pair = next(r for r in pairs if r["gene"] == "KRAS" and r["partner"] == "STK11")
        self.assertEqual([pair[k] for k in ("both", "rasOnly", "partnerOnly", "neither")], [1, 0, 0, 2])

    def test_off_list_specimen(self):
        with self.assertRaisesRegex(ValueError, "Outside"):
            landscape.aggregate(self.study, self.samples, [dict(self.call, sampleId="other")])

    def test_pair_margins_and_missing_combinations(self):
        data = json.loads((ROOT / "data/research.json").read_text(encoding="utf-8"))
        frequency = {(r["cohortId"], r["gene"], r["allele"]): r for r in data["frequencies"]}
        for r in data["comutations"]:
            margin = frequency[r["cohortId"], r["gene"], "Any hotspot"]
            self.assertEqual(r["both"] + r["rasOnly"], margin["positive"])
            self.assertEqual(sum(r[k] for k in ("both", "rasOnly", "partnerOnly", "neither")), margin["eligible"])
        self.assertNotIn(("r-genie-pancreas", "KRAS", "G12C"), frequency)
        self.assertEqual(frequency["r-tcga-laml", "KRAS", "G12C"]["positive"], 0)


if __name__ == "__main__":
    unittest.main()
