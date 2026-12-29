"""Opt-in audit of public aggregate fields. A discrepancy requires review, never an automatic edit."""
from collections import Counter
from datetime import date
from hashlib import sha256
from io import BytesIO
import json
from math import floor
from pathlib import Path
import re
import unittest
from urllib.request import urlopen
from xml.etree import ElementTree as ET
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DATA = {p.stem: json.loads(p.read_text()) for p in (ROOT / "data").rglob("*.json")}
GEO = ("https://ftp.ncbi.nlm.nih.gov/geo/series/GSE202nnn/GSE202375/suppl/"
       "GSE202375_Synovial_tissue_T_cells_meta_and_UMAP_coordinates.xlsx")


class PublicRecords(unittest.TestCase):
    def test_clinical_trials(self):
        for key in ("tr1", "tr2", "tnreg", "proreg", "basket", "adaptreg"):
            ref = DATA["sources"][key]
            nct = re.search(r"NCT\d+", ref["url"])[0]
            with self.subTest(study=nct):
                with urlopen("https://clinicaltrials.gov/api/v2/studies/" + nct, timeout=30) as handle:
                    study = json.load(handle)
                protocol = study["protocolSection"]
                self.assertEqual(protocol["identificationModule"]["nctId"], nct)
                stamp = protocol["statusModule"]["lastUpdatePostDateStruct"]["date"]
                print(nct, ref["title"], "last update", stamp)
                self.assertEqual(date.fromisoformat(stamp).strftime("%d %b %Y").lstrip("0"), ref["date"])
                if key == "basket":
                    primary = protocol["outcomesModule"]["primaryOutcomes"]
                    self.assertTrue(any("safety" in x["measure"] and "28" in x["timeFrame"] for x in primary))
                    continue
                results = study["resultsSection"]
                events = results["adverseEventsModule"]["eventGroups"]
                by_arm = {e["title"]: (e["seriousNumAffected"], e["seriousNumAtRisk"]) for e in events}
                for harm in DATA["harms"]:
                    if key in harm["refs"]:
                        arm = harm["arm"]
                        if key == "tnreg" and arm == "Placebo":
                            arm = "Placebo Infusion"
                        if arm == "Efgartigimod":
                            arm = "ARGX-113"
                        self.assertEqual(by_arm[arm], (harm["affected"], harm["exposed"]))

                outcomes = results["outcomeMeasuresModule"]["outcomeMeasures"]
                measure = next(m for m in outcomes if m["type"] == "PRIMARY")
                ids = {g["title"]: g["id"] for g in measure["groups"]}
                den = {r["groupId"]: int(r["value"]) for r in measure["denoms"][0]["counts"]}
                values = {r["groupId"]: float(r["value"])
                          for r in measure["classes"][0]["categories"][0]["measurements"]}
                placebo = ids["Placebo Infusion" if key == "tnreg" else "Placebo"]
                if key in ("tr1", "tr2"):
                    row = next(r for r in DATA["tulip"] if key in r["refs"] and r["role"] == "Primary")
                    active = ids["Anifrolumab 300 mg"]
                    self.assertEqual((den[active], den[placebo]), (row["total"], row["placebo"]))
                    self.assertEqual((values[active], values[placebo]), (row["active"], row["control"]))
                    estimate = row["difference"]
                elif key in ("tnreg", "proreg"):
                    row = next(r for r in DATA["diabetes"] if key in r["refs"])
                    active = ids["Teplizumab"]
                    self.assertEqual((den[active], den[placebo]), (row["activeTotal"], row["controlTotal"]))
                    self.assertEqual((values[active], values[placebo]), (row["active"], row["control"]))
                    if key == "tnreg":
                        self.assertIn("per 100 participant years", measure["unitOfMeasure"])
                        print("TN-10 unit discrepancy still present. Do not use as a calculated rate.")
                        continue
                    estimate = row["effect"]
                else:
                    row = next(r["result"] for r in DATA["panels"] if key in r["refs"])
                    active = ids["ARGX-113"]
                    for name, arm in (("active", active), ("control", placebo)):
                        self.assertEqual(den[arm], row[name + "Total"])
                        self.assertEqual(values[arm], round(100 * row[name] / den[arm], 1))
                    estimate = row["odds"]
                candidates = [a for a in measure["analyses"] if set(a["groupIds"]) == {active, placebo}]
                observed = [tuple(round(float(a[k]), 2 if key == "adaptreg" else 4)
                                  for k in ("paramValue", "ciLowerLimit", "ciUpperLimit")) for a in candidates]
                self.assertIn((estimate, row["low"], row["high"]), observed)

    def test_synovium(self):
        # Read the public workbook in memory. Ignore the cell identifier column.
        with urlopen(GEO, timeout=30) as handle:
            workbook = handle.read()
        expected = DATA["synovium"]
        self.assertEqual(sha256(workbook).hexdigest(), expected["sha256"])
        grid, origins = Counter(), Counter()
        with ZipFile(BytesIO(workbook)) as archive:
            strings = ["".join(t.itertext()) for t in ET.fromstring(archive.read("xl/sharedStrings.xml"))]
            rows = iter(ET.fromstring(archive.read("xl/worksheets/sheet1.xml")).find("{*}sheetData"))
            self.assertEqual([strings[int(c.findtext("{*}v"))] for c in next(rows)][1:],
                             ["dataset", "UMAP1_v2", "UMAP2_v2"])
            for row in rows:
                origin, x, y = [c.findtext("{*}v") for c in row[1:]]
                origins["Reused AMP" if strings[int(origin)] == "amp" else "New collections"] += 1
                grid[floor(float(x)), floor(float(y))] += 1
        self.assertEqual(origins, expected["sources"])
        self.assertEqual(grid, {(x, y): cells for x, y, cells in expected["grid"]})
        print("GSE202375", sum(grid.values()), "cells in", len(grid), "occupied bins")


if __name__ == "__main__":
    unittest.main(verbosity=2)
