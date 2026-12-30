"""Cross-check the results in the offline release without rerunning the R models."""
from collections import Counter
import csv
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


def data(stem):
    return json.loads((ROOT / f"data/{stem}.json").read_text(encoding="utf-8"))


class Results(unittest.TestCase):
    def test_expression_and_cell_matching(self):
        e, info, context = data("expression"), data("nichenet")["info"], data("context")
        self.assertEqual((info["sharedCells"], info["sharedGenes"]), (e["cells"], e["genes"]))
        self.assertLess(info["maxDiff"], 1e-10)
        self.assertEqual(sum(site["n"] for site in e["sites"].values()), e["cells"])
        for site in e["sites"].values():
            self.assertEqual(site["n"], site["noncancer"] + site["ambiguous"] + site["groups"]["Malignant"]["n"])
            for group in site["groups"].values():
                none, a, b, both = group["joint"]
                self.assertEqual(none+a+b+both, group["n"])
                self.assertEqual(a+both, group["stats"]["TGFBR1"]["positive"])
                self.assertEqual(b+both, group["stats"]["TGFBR2"]["positive"])
                for z in group["stats"].values():
                    self.assertEqual(sum(z["bins"]), group["n"])
                    self.assertEqual(sum(z["bins"][1:]), z["positive"])
                    q = z["quartiles"]
                    self.assertAlmostEqual((sum(q)+q[1])/4, z["tri"], delta=0.000002)
        for label in ("CAF", "Malignant"):
            self.assertEqual(sum(s[label]["n"] for s in context["samples"]), info[label.lower()])
            for s in context["samples"]:
                self.assertGreater(s[label]["n"], 0)
                for g in ("TGFBR1", "TGFBR2"):
                    self.assertLessEqual(s[label]["joint"], s[label]["positive"][g])
        self.assertEqual(len(context["samples"]), info["shared"])

    def test_directional_networks(self):
        chat = data("chat")
        for name, r in chat["runs"].items():
            with self.subTest(run=name):
                n = len(r["groups"])
                tested = set(r["tested"])
                self.assertEqual(len(tested), len(r["tested"]))
                self.assertEqual(len(r["samples"]), n)
                links = r.get("links", chat["links"])
                seen, paths, counts, weights = set(), set(), Counter(), Counter()
                for z in r["positives"]:
                    i, j, k, v, p = (z[key] for key in ("i","j","id","value","p"))
                    self.assertIn(k, tested)
                    self.assertNotIn((i,j,k), seen)
                    seen.add((i,j,k))
                    self.assertGreater(v, 0)
                    self.assertTrue(0 <= p <= 1)
                    self.assertGreater(min(sum(r["samples"][i]), sum(r["samples"][j])), 10)
                    if p <= .05:
                        paths.add(links[k]["pathway"])
                    if p < .05:
                        counts[i,j] += 1
                        weights[i,j] += v
                self.assertSetEqual(paths, set(r["pathways"]))
                self.assertEqual(sum(counts.values()), r["total"])
                self.assertEqual(sum(z["p"] == .05 for z in r["positives"]), r["boundary"])
                for i in range(n):
                    for j in range(n):
                        self.assertEqual(counts[i,j], r["count"][i][j])
                        self.assertAlmostEqual(weights[i,j], r["weight"][i][j], places=9)
        for name, stats in chat["comparison"].items():
            saved, fresh = (set(chat["runs"][name+s]["tested"]) for s in ("","-tri"))
            self.assertEqual(len(saved & fresh), stats["common"])
            self.assertSetEqual(saved - fresh, set(stats["savedOnly"]))
            self.assertSetEqual(fresh - saved, set(stats["refitOnly"]))
            self.assertLess(stats["maxAbsDiff"], 1e-10)
        self.assertGreater(chat["sentinel"][0], 0)
        self.assertEqual(chat["runs"]["NL"]["filteredP"], 0)
        self.assertTrue(any(r["boundary"] for r in chat["runs"].values()))

    def test_activity_curves_and_printed_ranks(self):
        n, v = data("nichenet"), data("vignette")
        i = n["info"]
        self.assertEqual(i["targetCount"]+len(i["dropped"]), i["mappedInput"])
        self.assertEqual(i["matchedBackground"]+len(data("context")["outside"]), i["matchedUniverse"])
        self.assertEqual(v["background"]-len(v["repeated"]), i["background"])
        for scores, total, traces in [(v["scores"], v["universe"], v["curves"]),
                                      (n["focused"], i["universe"], n["traces"]),
                                      (n["agnostic"], i["universe"], n["traces"]),
                                      (n["broad"], i["broadUniverse"], n["wider"]),
                                      (n["matched"], i["matchedUniverse"], {})]:
            rows = {x["ligand"]: x for x in scores}
            self.assertEqual(len(rows), len(scores))
            self.assertEqual(sorted(r["rank"] for r in scores), [r["rank"] for r in scores])
            for x in scores:
                self.assertAlmostEqual(x["aupr"]-x["corrected"], i["targetCount"]/total, places=8)
            for ligand, t in traces.items():
                curve = t["curve"]
                self.assertEqual((curve[0][0],curve[-1][0]), (0,1))
                self.assertTrue(all(0 <= x <= 1 and 0 <= y <= 1 for x,y in curve))
                area = sum((b-a)*(p+q)/2 for (a,p),(b,q) in zip(curve, curve[1:]))
                self.assertAlmostEqual(area, rows[ligand]["aupr"], places=8)
        for q in v["reported"]:
            result = v["scores"][q["rank"]-1]
            self.assertEqual(result["ligand"], q["ligand"])
            for field, val in zip(("auroc","aupr","corrected","cor"),q["metrics"], strict=True):
                self.assertAlmostEqual(result[field], float(val), delta=.5*10**(-len(val.split(".")[1]))+1e-9)
        self.assertEqual(set(n["evidence"]), {z["ligand"] for z in n["agnostic"]})
        self.assertEqual({r["ligand"] for r in n["focused"]}, {k for k,x in n["evidence"].items() if x["caf"] is not None and x["caf"]>=15})

    def test_paired_contrast(self):
        p, d = data("paired"), data("contrast")
        n = len(p["labels"])
        self.assertEqual(len(p["sizes"]), n*p["participants"]*2)
        self.assertEqual(len(p["libraries"]), len(p["sizes"]))
        mins = [min(p["sizes"][i+s+j] for s in (0,n) for j in (0,1)) for i in range(0,len(p["sizes"]),2*n)]
        self.assertEqual([q+1 for q,x in enumerate(mins) if x>d["threshold"]], d["pairs"])
        for label in d["types"].values():
            self.assertEqual(label["rank"],len(d["pairs"])+1)
            for v in label["genes"].values():
                if v["status"] == "Tested":
                    self.assertLessEqual(v["p"],v["fdr"])
                    self.assertLessEqual(v["fdr"],1)
                    self.assertEqual(len(v["values"]), 2*len(d["pairs"]))
                    self.assertEqual(len(v["loo"]),len(d["pairs"]))
                else:
                    self.assertNotIn("logFC",v)

    def test_multi(self):
        a, m = data("assay"), data("multi")
        self.assertEqual(a["cells"], a["sameSCT"])
        self.assertEqual(a["cells"], a["featuresSCT"])
        self.assertEqual(a["cells"], a["fullCheck"])
        self.assertLess(a["sameRNA"], a["sameSCT"])
        self.assertEqual(sum(t["cells"] for t in m["support"]), a["cells"])
        by_type = {k["label"]:k for k in m["support"]}
        for t in by_type.values():
            self.assertEqual(t["libraries"]-t["rank"], t["residual"])
            self.assertEqual(t["pairs"]-1, t["residual"])
        effects = {}
        for direction, fit in m["runs"].items():
            self.assertLessEqual(fit["finite"],fit["total"])
            self.assertEqual(fit["rows"][0]["rank"],1)
            for t in fit["rows"]:
                key = t["sender"], t["receiver"], t["ligand"], t["receptor"]
                self.assertLessEqual(t["pairs"], min(by_type[l]["pairs"] for l in key[:2]))
                self.assertTrue(1<=t["rank"]<=fit["finite"])
                terms = [t[k] for k in ("ligandDE","receptorDE","response","ligandRNA","receptorRNA","fraction")]
                self.assertAlmostEqual(t["score"], sum(terms)/len(terms), places=9)
                if key in effects:
                    for k in ("ligandFC","receptorFC"):
                        self.assertAlmostEqual(t[k], -effects[key][k], places=6)
                effects[key] = t

    def test_spatial_geometry_and_mask(self):
        d = data("spatial")
        xy = {(s[0],s[1]):s for s in d["spots"]}
        self.assertEqual(len(xy),len(d["spots"]))
        for radius in (1,2):
            offsets = [(r,c) for r in range(-2*radius,2*radius+1) for c in range(-2*radius,2*radius+1)
                       if 0 < 3*r*r+c*c <= 4*radius**2 and (r+c)%2 == 0]
            for mode, col in [("broad",2),("fine",3)]:
                support = d["support"][mode+str(radius)]
                n = len(d[mode])
                seen = {k:[0]*(n*n) for k in support}
                for (i,j), a in xy.items():
                    for r,c in offsets:
                        b = xy.get((i+r,j+c))
                        if b is None:
                            continue
                        ix = n*a[col]+b[col]
                        seen["adjacent"][ix] += 1
                        for k, name in enumerate(d["genes"][::2]):
                            if a[4] & 1 << (2*k) and b[4] & 1 << (2*k+1):
                                seen[name][ix] += 1
                self.assertEqual(seen.pop("adjacent"),support["adjacent"])
                for name, counts in seen.items():
                    self.assertEqual(counts,[r[0] for r in support[name]])

    def test_source_register(self):
        sources, lib = data("sources"), data("library")
        keys = {s["key"] for s in sources}
        self.assertEqual(len(sources),len(keys))
        self.assertEqual([s["id"] for s in sources],list(range(1,len(sources)+1)))
        for s in sources:
            self.assertTrue(s["url"].startswith("https://") and s["note"] and s["title"])
        cases = {c["key"] for c in lib["cases"]}
        for group in (lib["cases"],lib["methods"],data("lessons"),data("exercises")):
            for row in group:
                self.assertTrue(row["sources"] and set(row["sources"])<=keys)
                if "case" in row:
                    self.assertIn(row["case"],cases)
        for example in data("exercises"):
            self.assertTrue(example["context"] and example["result"] and example["interpretation"])
            self.assertNotIn("options", example)
        for topic in data("lessons"):
            self.assertTrue(topic["note"])
            self.assertNotIn("?", topic["title"])
        with (ROOT/"analysis/inputs.csv").open() as f:
            files = list(csv.DictReader(f))
        self.assertEqual(len(files),len({r["file"] for r in files}))
        for item in files:
            self.assertIn(item["key"],keys)
            self.assertRegex(item["sha256"],r"^[a-f0-9]{64}$")
            self.assertTrue(item["url"].startswith("https://"))
