"""Selection rules for the study summaries, using fictional specimen and gene calls."""

import hashlib
import io
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from collect_cohorts import GENES, datahub, describe, keyed, matrix


class Study(unittest.TestCase):
    def setUp(self):
        self.sid = "gist_msk_2025"
        self.patients = {"a": "first", "b": "first", "c": "second", "d": "third", "liquid": "first"}
        self.classes = {s: "cfDNA" if s == "liquid" else "Tumor" for s in self.patients}
        self.sites = {s: "Primary" for s in self.patients}
        self.panels = {"a": "full", "b": "full", "c": "limited", "d": "full"}
        self.genes = {"full": set(GENES), "limited": set(GENES) - {"MAX"}}
        self.mutations = []
        self.copies = []
        self.raw = {g: {} for g in GENES}

    def call(self, s, gene, kind="Missense_Mutation", status="SOMATIC"):
        self.mutations.append(dict(studyId=self.sid, molecularProfileId=self.sid + "_mutations",
                                   sampleId=s, entrezGeneId=GENES[gene], mutationType=kind, mutationStatus=status))

    def copy(self, s, value, original):
        self.copies.append(dict(studyId=self.sid, molecularProfileId=self.sid + "_gistic",
                                sampleId=s, entrezGeneId=GENES["KIT"], value=value))
        self.raw["KIT"][s] = original

    def read(self):
        series, groups, counts = describe(self.sid, self.patients, self.classes, self.sites,
                                          self.panels, self.genes, set(self.patients),
                                          self.mutations, self.copies, self.raw)
        return series, groups[0], {r["gene"]: r for r in counts}

    def test_same_gene_multiple_variants_and_repeated_people(self):
        self.call("a", "KIT")
        self.call("a", "KIT", "In_Frame_Del")
        self.call("b", "KIT", status="NA")
        self.call("b", "PDGFRA")
        self.call("c", "PDGFRA")
        self.call("c", "KIT", status="GERMLINE")
        self.call("d", "KIT", "Silent")
        study, group, hits = self.read()
        self.assertEqual((study["cellFree"], study["tumors"], study["tumorPeople"]), (1, 4, 3))
        self.assertEqual((hits["KIT"]["detected"], hits["KIT"]["peopleDetected"]), (2, 1))
        self.assertEqual([group[k] for k in ("kitOnly", "pdgfraOnly", "both", "neither")], [1, 1, 1, 1])

    def test_panel_coverage_and_no_copy_call(self):
        _, _, hits = self.read()
        self.assertEqual((hits["MAX"]["tested"], hits["MAX"]["peopleTested"]), (3, 2))
        self.assertEqual(hits["MAX"]["paired"], 0)
        self.call("c", "MAX")
        with self.assertRaisesRegex(ValueError, "outside its reported panel"):
            self.read()

    def test_distinct_source_codes_and_overlap(self):
        self.copy("a", -2, -2)
        self.copy("b", -2, -1.5)
        self.copy("c", 2, 2)
        self.copy("d", 0, 0)
        for sample in "abc":
            self.call(sample, "KIT")
        row = self.read()[2]["KIT"]
        self.assertEqual([row[k] for k in ("paired", "deepLoss", "fractional", "portalLoss",
                                          "amplification", "overlap")], [4, 1, 1, 2, 1, 2])

    def test_missing_is_not_neutral(self):
        self.copy("a", 0, 0)
        self.copy("b", None, None)
        self.call("b", "KIT")
        row = self.read()[2]["KIT"]
        self.assertEqual((row["tested"], row["detected"], row["paired"], row["pairedDetected"]), (4, 1, 1, 0))

    def test_conflicting_profiles_need_review(self):
        self.copy("a", -2, 0)
        with self.assertRaisesRegex(ValueError, "source and portal"):
            self.read()
        self.raw["KIT"]["a"] = -2
        self.copy("a", -2, -2)
        with self.assertRaisesRegex(ValueError, "duplicate"):
            self.read()

    def test_ineligible_specimen_cannot_contribute(self):
        self.call("liquid", "KIT")
        with self.assertRaisesRegex(ValueError, "outside the tumor"):
            self.read()
        with self.assertRaisesRegex(ValueError, "Multiple"):
            keyed([{"sampleId": "a", "value": 0}, {"sampleId": "a", "value": 1}], "value")


class Snapshot(unittest.TestCase):
    def test_source_copy_matrix_preserves_codes_and_missingness(self):
        data = b"Hugo_Symbol\ta\tb\tc\td\rRB1\t-1.5\t-2\tNA\t0\r"
        pointer = ("version https://git-lfs.github.com/spec/v1\noid sha256:"
                   + hashlib.sha256(data).hexdigest() + f"\nsize {len(data)}\n").encode()
        with patch("collect_cohorts.urlopen", side_effect=[io.BytesIO(pointer), io.BytesIO(data)]):
            self.assertEqual(matrix("example", {"a", "b", "c", "d"}), {"RB1": {"a": -1.5, "b": -2, "d": 0}})
        with patch("collect_cohorts.urlopen", side_effect=[io.BytesIO(pointer), io.BytesIO(data + b"x")]):
            with self.assertRaisesRegex(ValueError, "pointer and file differ"):
                datahub("example")

    def test_recount_includes_only_profiled_tumors(self):
        import collect_cohorts as collector

        # Repeated biopsies, a liquid specimen and a panel without MAX.
        samples = ["SAMPLE_ID\tPATIENT_ID\tSAMPLE_CLASS\tSAMPLE_TYPE",
                   "a\tp1\tTumor\tPrimary", "b\tp1\tTumor\tMetastasis",
                   "c\tp2\tTumor\tPrimary", "d\tp2\tcfDNA\tTumor"]
        values = ["Hugo_Symbol\ta\tb\tc\td", "KIT\t-1.5\t2\t0\t-2",
                  "PDGFRA\t0\t0\t0\t0", "MAX\t0\tNA\tNA\t0"]
        mutations = ["Hugo_Symbol\tTumor_Sample_Barcode\tVariant_Classification\tMutation_Status",
                     "KIT\ta\tMissense_Mutation\tNA", "KIT\tb\tIn_Frame_Del\tSOMATIC",
                     "KIT\tc\tSilent\tSOMATIC", "KIT\td\tMissense_Mutation\tNA",
                     "PDGFRA\ta\tMissense_Mutation\tGERMLINE"]

        def fixture(key):
            if key.startswith("reference_data/"):
                if key.endswith("heme400"):
                    return ["stable_id: limited", "gene_list: KIT PDGFRA"]
                return ["stable_id: complete", "gene_list: KIT PDGFRA MAX"]
            return {"data_clinical_sample": samples, "data_cna": values, "data_mutations": mutations,
                    "data_gene_panel_matrix": ["SAMPLE_ID\tmutations", "a\tcomplete", "b\tcomplete", "c\tlimited"],
                    "cases_sequenced": ["case_list_ids: a b c d"], "cases_cna": ["case_list_ids: a b c d"]
                    }[key.split("/")[-1]]

        saved = dict(cohorts=[], subsets=[], counts=[], sharedKeys=[dict(id="intersection", specimenKeys=3, patientKeys=2)])
        for key in ("first", "second"):
            saved["cohorts"].append(dict(id=key, study=key, specimens=4, people=2, tumors=3, tumorPeople=2,
                                         cellFree=1, bloodPeople=1, panels=["complete", "limited"]))
            saved["subsets"].append(dict(id=key, cohortId=key, group="all", tumors=3, people=2, jointlyTested=3,
                                         kitOnly=2, pdgfraOnly=0, both=0, neither=1))
            for gene in ("KIT", "PDGFRA", "MAX"):
                affected = int(gene == "KIT")
                saved["counts"].append(dict(id=key + gene, subsetId=key, gene=gene, tested=2 if gene == "MAX" else 3,
                                            peopleTested=1 if gene == "MAX" else 2, paired=1 if gene == "MAX" else 3,
                                            detected=2 * affected, peopleDetected=affected, deepLoss=0,
                                            fractional=affected, amplification=affected, pairedDetected=2 * affected,
                                            overlap=affected))
        selection = {name: GENES[name] for name in ("KIT", "PDGFRA", "MAX")}
        with patch.object(collector, "datahub", side_effect=fixture), patch.object(collector, "GENES", selection):
            collector.check_datahub(saved)
            saved["counts"][0]["peopleDetected"] = 2
            with self.assertRaisesRegex(ValueError, "peopleDetected"):
                collector.check_datahub(saved)


if __name__ == "__main__":
    unittest.main()
