import collections
from itertools import groupby
import math
from statistics import mean
import unittest

import build
import export


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d = build.load()

    def test_links_and_learning_paths(self):
        d = self.d
        build.check(d)
        cases = {c["slug"] for c in d["cases"]}
        sections = {s["id"] for s in d["sections"]}
        self.assertEqual(sections, {r["id"][0] for r in d["lessons"]})
        self.assertEqual({e["id"] for e in d["exercises"]}, {r["exercise"] for r in d["lessons"]})
        for s in d["sections"]:
            self.assertIn(s["example"], cases)
        for r in d["methods"]:
            self.assertTrue(r["url"].startswith("https://"))
            self.assertTrue(r["status"])
        self.assertIn("celloracle", cases)
        topics = [x["route"] for x in d["lessons"] if x["id"].startswith("O")]
        self.assertIn("case/celloracle/network", topics)
        self.assertIn("case/celloracle/score", topics)
        self.assertIn("case/benchmark", topics)

    def test_assay_denominators_and_decay(self):
        obs = {r["id"]: r for r in self.d["evidence"]}
        frac = lambda k: obs[k]["value"] / obs[k]["denominator"]
        self.assertGreater(frac("D3"), frac("WT"))
        self.assertNotEqual(obs["hbg"]["unit"], obs["hbf"]["unit"])
        rna = self.d["p53"]
        for row in rna:
            self.assertAlmostEqual(row["mean"], mean([row["rep1"], row["rep2"]]), places=5)
        for r in self.d["decay"]:
            self.assertIn(r["gene"], {g["gene"] for g in rna})
            decay = 1-r["kd"]
            self.assertTrue(0 < decay < 1)
            half = math.log(.5) / math.log(decay)
            self.assertAlmostEqual(decay**half, .5)
        self.assertTrue(any(r["profiles"] > r["donors"] for r in self.d["erythroid"]))

    def test_binding_and_rna_time_alignment(self):
        pulse = {(r["gene"], r["hour"]) for r in self.d["p53"]}
        fitted = {r["gene"]: r for r in self.d["decay"]}
        chip = collections.defaultdict(list)
        for r in self.d["binding"]:
            chip[r["row"]].append(r)
            self.assertGreaterEqual(r["chip"], 0)
            self.assertLess(r["start"], r["end"])
            self.assertIn(r["gene"], fitted)
        for sites in chip.values():
            hours = [r["hour"] for r in sites]
            self.assertEqual(hours, sorted(set(hours)))
            self.assertTrue(all(r["gene"] == sites[0]["gene"] for r in sites))
            self.assertTrue(any(r["control"] is None for r in sites))
        # A drawn line across a half-hour must not silently create another RNA sample.
        for r in self.d["binding"]:
            if not float(r["hour"]).is_integer():
                self.assertNotIn((r["gene"],r["hour"]), pulse)
        sustained = self.d["sustained"]
        self.assertEqual(set(fitted), {r["gene"] for r in sustained})
        self.assertEqual(len(sustained), len({(r["gene"],r["hour"]) for r in sustained}))
        for r in sustained:
            self.assertIn((r["gene"],r["hour"]), pulse)
            self.assertEqual(r["cluster"], fitted[r["gene"]]["cluster"])
            self.assertGreaterEqual(r["fpkm"], 0)

    def test_bulk_calculation(self):
        b = self.d["bulk"]
        genes = [r["symbol"] for r in b["panel"]]
        eligible = {r["symbol"] for r in b["panel"] if r["candidate"]}
        for target, scores in b["scores"].items():
            self.assertNotIn(target, eligible)
            self.assertEqual(set(scores), eligible)
            self.assertAlmostEqual(sum(scores.values()), 1, places=6)
        for i, name in enumerate(genes):
            within = []
            for j, other in enumerate(genes):
                if i == j:
                    continue
                self.assertEqual(b["stability"][i][j], b["stability"][j][i])
                r = b["cross"][i][j] / math.sqrt(b["cross"][i][i]*b["cross"][j][j])
                self.assertAlmostEqual(b["corr"][i][j], r, places=7, msg=f"{name} / {other}")
                if b["panel"][i]["module"] == b["panel"][j]["module"]:
                    within.append(((1+r)/2)**4)
            self.assertAlmostEqual(sum(within), b["panel"][i]["within"], places=5)

    def test_anonymous_pairs_and_library_totals(self):
        data = self.d["interferon"]
        for i, key in enumerate(("input", "singlets", "labeled"), 1):
            self.assertEqual(sum(v[i] for v in data["attrition"]), data["flow"][key])
        for gene in {a["gene"] for a in data["results"]}:
            rows = [r for r in data["results"] if r["gene"]==gene]
            mix = next(r for r in rows if r["group"]=="Mixture")
            for condition in ("control","stimulated"):
                for key in ("n","library","count","detected"):
                    total = sum(r[condition][key] for r in rows if r!=mix)
                    self.assertEqual(mix[condition][key], total)
            for r in rows:
                self.assertEqual(len(r["rawPairs"]),r["pairs"])
                for idx, k in enumerate(("n", "count", "library")):
                    self.assertEqual(r["control"][k], sum(x[idx] for x in r["rawPairs"]))
                    self.assertEqual(r["stimulated"][k], sum(x[idx+3] for x in r["rawPairs"]))
                values = [math.log2(1+u*1e6/v) - math.log2(1+a*1e6/b) for _,a,b,_,u,v in r["rawPairs"]]
                self.assertEqual([round(n,5) for n in values], r["differences"])
                self.assertAlmostEqual(mean(values), r["meanChange"], delta=.0000051)
                leave_out = [(sum(values)-v)/(len(values)-1) for v in values]
                self.assertEqual([round(fn(leave_out),5) for fn in (min,max)], [r["low"],r["high"]])
        for p in data["programs"]:
            self.assertTrue(0 < p["detected"] <= p["mapped"] <= p["total"])
            self.assertAlmostEqual(mean(p["changes"]),p["means"][1]-p["means"][0],delta=.000016)
        for f in data["folds"]:
            self.assertLessEqual(f["common"],10)
            self.assertGreaterEqual(f["used"],10)

    def test_released_links(self):
        d = self.d["oracle"]
        self.assertEqual(sum(g["n"] for g in d["groups"]), d["n"])
        for g in d["groups"]:
            self.assertEqual(sum(pt[2] for pt in g["bins"]), g["n"])
            for tf, r in g["factors"].items():
                self.assertLessEqual(r["detected"], g["n"])
                self.assertEqual(r["outgoing"],len({t["gene"] for t in r["targets"]}))
                self.assertEqual(r["positive"],sum(t["weight"]>0 for t in r["targets"]))
                for t in r["targets"]:
                    self.assertNotEqual(tf,t["gene"])
                    self.assertTrue(t["extra"] or t["regions"]>0)
                    self.assertTrue(1<=t["rank"]<=g["retained"])
        links = export.network(self.d)[1]
        self.assertTrue(any(t["source"]=="Cebpa" and t["target"]=="Hp" and t["extra_prior"]
                            and t["prior_regions"]==0 for t in links))

    def test_local_projection_and_link_selection(self):
        sim = self.d["simulation"]
        grid = [x[0] for x in sim["grid"]]
        self.assertEqual(len(grid), len(set(grid)))
        self.assertTrue(all(0<=p<sim["size"]**2 for p in grid))
        self.assertLess(len(grid),sim["size"]**2)
        self.assertEqual({(r["cap"],r["steps"]) for r in sim["runs"]},{(10000,3),(2000,3),(10000,1)})
        for r in export.projection(self.d):
            for prefix, field in (("d","score"),("control_","control_score")):
                model = r["gx"]*r[prefix+"x"]+r["gy"]*r[prefix+"y"]
                self.assertAlmostEqual(model,r[field],delta=1e-7)
        caps = sorted(map(int,sim["networks"]))
        groups = {g["cluster"] for g in self.d["oracle"]["groups"]}
        prior = {}
        for limit in caps:
            self.assertEqual(groups,{g["cluster"] for g in sim["networks"][str(limit)]})
            for g in sim["networks"][str(limit)]:
                targets = {v["gene"] for v in g["targets"]}
                self.assertLessEqual(g["retained"],limit)
                self.assertTrue(prior.get(g["cluster"], set()) <= targets)
                prior[g["cluster"]] = targets

    def test_common_universe_and_grouped_thresholds(self):
        d = self.d["benchmark"]
        paired = d["paired"]
        self.assertEqual(len(paired),len({tuple(r[:2]) for r in paired}))
        for a,b,u,v,i,j,k in paired:
            self.assertNotEqual(a,b)
            self.assertEqual(k, i*j)
            self.assertGreaterEqual(min(u,v),0)
        for method,col in (("CellOracle",2),("SCENIC+",3)):
            obj = d["methods"][method]
            self.assertEqual(obj["full"]["n"],obj["rows"]-obj["duplicates"]-obj["loops"])
            s = obj["shared"]
            self.assertEqual(len(paired),s["n"])
            ordered = sorted(paired,key=lambda r:(-r[col],r[0],r[1]))
            for j, expected in enumerate(s["ap"]):
                grouped = collections.Counter()
                for _, block in groupby(ordered, key=lambda r:r[col]):
                    vals = [r[4+j] for r in block]
                    grouped["hits"] += sum(vals)
                    grouped["total"] += len(vals)
                    grouped["area"] += (sum(vals)*grouped["hits"]/grouped["total"])
                self.assertEqual(grouped["hits"],s["hits"][j])
                if grouped["hits"]:
                    self.assertAlmostEqual(grouped["area"]/grouped["hits"],expected,delta=5.1e-8)
                else:
                    self.assertIsNone(expected)
            self.assertEqual([row[:2] for row in s["head"]],[r[:2] for r in ordered[:len(s["head"])]])
