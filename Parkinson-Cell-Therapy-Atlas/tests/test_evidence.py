import sys
import unittest
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from build import load_data, validate


class Evidence(unittest.TestCase):
    def setUp(self):
        self.data = load_data()
        self.studies = {s["id"]: s for s in self.data["studies"]}
        self.obs = {r["id"]: r for r in self.data["outcomes"]}

    def test_public_locators_and_cross_references(self):
        validate(self.data)
        sources = self.data["sources"]
        links = {s["url"] for s in sources}
        self.assertTrue({
            "https://aspenneuroscience.com/", "https://www.bluerocktx.com/", "https://stem-pd.org/",
            "https://www.apdaparkinson.org/article/japan-approves-first-stem-cell-therapy-for-parkinsons-disease/",
        } <= links)
        for s in sources:
            self.assertTrue(all(s.values()), s["id"])
            u = urlsplit(s["url"])
            self.assertEqual(u.scheme, "https")
            self.assertTrue(u.hostname and not u.username)
            if s["id"].startswith("NCT"):
                self.assertEqual(u.path, "/study/" + s["id"])
                study = next(t for t in self.studies.values() if t["registry"] == s["id"])
                self.assertEqual(study["version"], s["date"])
        used = {ref for k, rows in self.data.items() if k != "sources" for r in rows for ref in r["refs"]}
        self.assertEqual(used, {s["id"] for s in sources})

    def test_kyoto_analysis_groups(self):
        safety = self.obs["ky_graft"]["value"]
        assessed = self.obs["ky_eval"]["value"]
        self.assertEqual((safety, assessed), (7, 6))
        for key, pct in (("ky_off", "66.7%"), ("ky_on", "83.3%")):
            m = self.obs[key]
            self.assertEqual(m["denominator"], assessed)
            self.assertEqual(f"{m['value']/assessed:.1%}", pct)
        self.assertEqual(self.obs["ky_safe"]["denominator"], safety)
        self.assertEqual(self.obs["ky_serious"]["value"], 0)
        self.assertGreater(self.obs["ky_safe"]["value"], safety)

    def test_different_scales_and_estimands(self):
        o = self.obs
        for key in ("ky_off_pts", "ky_on_pts"):
            self.assertLess(o[key]["value"], 0)
            self.assertEqual(o[key]["unit"], "points")
        self.assertEqual(o["ky_pet"]["unit"], "%")
        group = (o["ky_ki1"]["value"] / o["ky_ki0"]["value"] - 1) * 100
        self.assertAlmostEqual(group, 34.375)
        self.assertEqual(o["ky_pet"]["value"], 44.7)

    def test_diary_and_extension(self):
        o = self.obs
        self.assertEqual(self.studies["extension"]["cohort"], self.studies["expdite"]["cohort"])
        self.assertNotEqual(self.studies["expdite2"]["cohort"], self.studies["expdite"]["cohort"])
        self.assertEqual(o["br_ext"]["value"], o["br_graft"]["value"])
        self.assertIsNone(o["br_48lo"]["denominator"])
        self.assertIsNone(o["br_48hi"]["denominator"])
        self.assertEqual((o["br_dhi"]["denominator"], o["br_offhi"]["denominator"]), (7, 6))
        self.assertAlmostEqual(o["br_thi"]["value"] - o["br_thi0"]["value"], o["br_dhi"]["value"])
        self.assertEqual(o["br_dlo"]["value"], .2)
        self.assertNotAlmostEqual(o["br_tlo"]["value"] - o["br_tlo0"]["value"], o["br_dlo"]["value"])

    def test_safety_and_observation_time(self):
        o = self.obs
        self.assertEqual((o["asp_sae"]["value"], o["asp_people"]["value"]), (2, 1))
        self.assertEqual(o["st_graft"]["value"], o["st_end"]["value"] + o["st_death"]["value"])
        self.assertEqual(o["st_cell"]["denominator"], o["st_graft"]["value"])
        self.assertEqual(o["st_cell"]["value"], 0)
        self.assertEqual(o["st_death"]["visit"], "Week 10")

    def test_reported_subsets_and_ranges(self):
        o = self.obs
        aspiro = self.studies["aspiro"]
        self.assertEqual(aspiro["countType"], "Estimated")
        self.assertLess(o["asp_graft"]["value"], aspiro["n"])
        for measure in ("exam", "diary"):
            groups = [o[f"asp_{group}_{measure}"] for group in ("low", "high")]
            self.assertEqual(sum(g["denominator"] for g in groups), 8)
            self.assertTrue(all(g["visit"] == "Month 12" and g["role"] == "Sponsor report" for g in groups))
        medians = [o["st_offlo"], o["st_offhi"]]
        self.assertEqual(sum(m["denominator"] for m in medians), o["st_end"]["value"])
        for m, reported in zip(medians, [(-7, -3, 8), (-3, 9, 16)]):
            self.assertEqual(m["stat"], "Median change")
            self.assertIsNone(m["sd"])
            self.assertEqual((m["rangeLow"], m["value"], m["rangeHigh"]), reported)

    def test_preclinical_units_and_donor_relationships(self):
        p = {r["id"]: (r["origin"], r["donor"]) for r in self.data["programs"]}
        self.assertEqual(p["kyoto"][0], p["aspen"][0])
        self.assertNotEqual(p["kyoto"][1], p["aspen"][1])
        self.assertEqual(p["blue"], p["stem"])
        self.assertGreater(self.obs["qc_lines"]["value"], self.obs["qc_donors"]["value"])
        self.assertEqual(self.obs["qc_donors"]["study"], "quality")

    def test_decision_and_trial_clocks(self):
        jp = next(d for d in self.data["decisions"] if d["id"] == "japan")
        self.assertEqual((jp["date"], jp["term"]), ("2026-03-06", "7 years"))
        for key in ("kyotopilot", "japanpm"):
            self.assertEqual(self.studies[key]["masking"], "Open label")
            self.assertIn("single arm", self.studies[key]["design"].lower())
        indexed = next(r for r in self.data["sources"] if r["id"] == "jpost")
        self.assertEqual(self.studies["japanpm"]["version"], indexed["date"])
        for key, window in (("inspire","Month 18 in Part B"), ("expdite2","Week 78"), ("japanpm","Week 96")):
            study = self.studies[key]
            self.assertEqual(study["window"], window)
            self.assertEqual(study["countType"], "Estimated")
            self.assertNotIn(key, {m["study"] for m in self.obs.values()})

    def test_unknown_sources_and_invalid_denominators_fail(self):
        self.data["lessons"][0]["refs"] = []
        with self.assertRaisesRegex(ValueError, "citation"):
            validate(self.data)
        data = load_data()
        next(m for m in data["outcomes"] if m["id"] == "ky_off")["denominator"] = None
        with self.assertRaisesRegex(ValueError, "participant count"):
            validate(data)


if __name__ == "__main__":
    unittest.main()
