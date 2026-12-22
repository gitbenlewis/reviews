"""Synthetic MSK-shaped data exercise denominator and classification decisions."""

import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import collect_cohorts as cohorts


def variant(sample, gene="KRAS", allele="p.G12V", status="SOMATIC", kind="Missense_Mutation"):
    return {"Tumor_Sample_Barcode": sample, "Hugo_Symbol": gene, "HGVSp_Short": allele,
            "Mutation_Status": status, "Variant_Classification": kind}


class Counts(unittest.TestCase):
    def setUp(self):
        self.samples = {
            "a": dict(PATIENT_ID="one", SAMPLE_TYPE="Primary", KRAS_VARIANT="G12D", KRAS_MUT_DOSAGE="2+"),
            "b": dict(PATIENT_ID="two", SAMPLE_TYPE="Metastasis", KRAS_VARIANT="G12V", KRAS_MUT_DOSAGE=""),
            "c": dict(PATIENT_ID="three", SAMPLE_TYPE="Primary", KRAS_VARIANT="", KRAS_MUT_DOSAGE=""),
        }
        for sample in self.samples.values():
            sample.update(KRAS_MUTANT="", ALLELE_SELECTION="", KRAS_MUT_GAINED="")
        self.people = {
            "one": dict(GENOMIC_GROUP="KRAS-MUT", STAGE="Metastatic", WGD="False"),
            "two": dict(GENOMIC_GROUP="KRAS-MUT", STAGE="Resectable", WGD="True"),
            "three": dict(GENOMIC_GROUP="Other-MAPK-MUT", STAGE="Resectable", WGD=""),
        }
        self.matrix = {s: dict(mutations="short" if s == "c" else "full", cna="full") for s in self.samples}
        self.panels = {"full": {"KRAS", "TP53"}, "short": {"KRAS"}}
        self.mutations = [variant("a"), variant("a"), variant("b"), variant("a", "TP53", "p.R175H")]
        self.copy = {"KRAS": {"a": 2, "c": 0}, "TP53": {"a": -1.5, "b": 0, "c": -2}}

    def count(self):
        with patch.object(cohorts, "GENES", ("KRAS", "TP53")):
            data = cohorts.summarize(self.samples, self.people, self.matrix, self.panels,
                                     set(self.samples), self.mutations, self.copy)
        return {row["id"]: row for table in data.values() for row in table}

    def test_repeated_events_and_joint_assays(self):
        self.mutations.append(variant("a", allele="p.G12D"))
        output = self.count()
        r = output["g-msk-all-kras"]
        self.assertEqual((r["tested"], r["detected"], r["joint"]), (3, 2, 2))
        self.assertEqual((r["both"], r["geneOnly"], r["partnerOnly"], r["neither"]), (1, 1, 0, 0))
        self.assertEqual(output["g-msk-all-g12d"]["calls"], 1)
        self.assertEqual(output["g-msk-all-g12v"]["calls"], 2)

    def test_classification_is_separate_from_events(self):
        self.mutations.extend([variant("c", status="UNKNOWN"), variant("c", status="GERMLINE"),
                               variant("c", kind="Silent")])
        output = self.count()
        self.assertEqual(output["g-msk-all-kras"]["detected"], 2)
        r = output["g-msk-all-g12v"]
        self.assertEqual((r["calls"], r["labeled"], r["shared"]), (2, 1, 1))
        self.assertEqual(output["g-msk-all-g12d"]["calls"], 0)
        self.assertEqual(output["g-msk-all-g12d"]["labeled"], 1)

    def test_label_disagreement_requires_separate_evidence(self):
        self.samples["a"]["KRAS_MUTANT"] = "TRUE"
        self.samples["b"]["KRAS_VARIANT"] = ""
        self.mutations = [variant("b"), variant("b"), variant("b", allele="p.G12D")]
        result = self.count()
        group = result["g-msk-all"]
        self.assertEqual((group["krasShared"], group["flaggedGroupOnly"]), (1, 1))
        row = result["g-msk-all-g12d"]
        self.assertEqual((row["flaggedLabelOnly"], row["unlabeledMultiCall"]), (1, 1))
        self.mutations.pop()
        self.assertEqual(self.count()["g-msk-all-g12v"]["unlabeledMultiCall"], 0)

    def test_gains_and_dosage_condition_on_different_records(self):
        self.samples["a"].update(KRAS_MUT_GAINED="5+", ALLELE_SELECTION="Selection for WT allele")
        self.samples["b"]["KRAS_MUT_GAINED"] = "0"
        result = self.count()
        first, second = result["g-msk-all-nonwgd"], result["g-msk-all-wgd"]
        self.assertEqual((first["higher"], first["wtSelected"], first["gainTested"]), (1, 1, 0))
        self.assertEqual((second["unavailable"], second["gainTested"], second["gained"]), (1, 1, 0))
        self.samples["a"]["ALLELE_SELECTION"] = "Selection for Mutant Allele"
        self.assertEqual(self.count()["g-msk-all-nonwgd"]["gained"], 1)

    def test_diagnosis_and_specimen_are_different_axes(self):
        output = self.count()
        self.assertEqual(output["g-msk-primary"]["people"], 2)
        self.assertEqual(output["g-msk-metastasis-tp53"]["detected"], 0)
        self.assertEqual(output["g-msk-distant-tp53"]["detected"], 1)

    def test_separate_copy_panel_missing_calls_and_fractional_codes(self):
        output = self.count()
        tp = output["g-msk-all-tp53"]
        self.assertEqual((tp["tested"], tp["copyTested"], tp["fractional"], tp["deepLoss"]), (2, 3, 1, 1))
        kr = output["g-msk-all-kras"]
        self.assertEqual((kr["copyTested"], kr["amplified"]), (2, 1))

    def test_missing_dosage_is_not_baseline(self):
        output = self.count()
        d = output["g-msk-all-wgd"]
        self.assertEqual((d["eligible"], d["unavailable"], d["baseline"], d["higher"]), (1, 1, 0, 0))
        self.assertEqual(output["g-msk-all-nonwgd"]["higher"], 1)
        self.samples["b"]["KRAS_MUT_DOSAGE"] = "2+"
        with self.assertRaisesRegex(ValueError, "dosage class"):
            self.count()

    def test_off_panel_event_requires_review(self):
        self.mutations.append(variant("c", "TP53"))
        with self.assertRaisesRegex(ValueError, "outside panel"):
            self.count()

    def test_repeated_person_cannot_be_reported_as_independent(self):
        self.samples["b"]["PATIENT_ID"] = "one"
        with self.assertRaisesRegex(ValueError, "one linked specimen"):
            self.count()


if __name__ == "__main__":
    unittest.main()
