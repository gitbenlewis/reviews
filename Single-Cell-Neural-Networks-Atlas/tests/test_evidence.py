"""Reconcile the review with the tagged imports and independent scalar calculations."""
from math import comb, isclose, log, exp, prod
from pathlib import Path
from urllib.parse import urlsplit
import re
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from examples import likelihood
from export import TAGS, citations, load


class Evidence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d=load({})
        cls.runtime=cls.d["runtime"]

    def test_index_and_imports(self):
        models=self.d["models"]
        self.assertCountEqual(list(TAGS),[m["id"] for m in models])
        actual=[name for m in models for name in m["classes"]]
        self.assertCountEqual(list(self.runtime["imports"]),actual)
        for m in models:
            for field in ("name","family","task","inputs","mechanism","objective","outputs",
                          "limitation","comparison","implementation"):
                self.assertTrue(m[field].strip(),(m["id"],field))
            self.assertTrue(any("scverse/scvi-tools/blob/1.5.3/" in s["url"] for s in m["sources"]))
            self.assertTrue(any("software" not in s["status"].lower() for s in m["sources"]))
            self.assertEqual(len(m["classes"]),2 if m["id"] in ("destvi","stereoscope") else 1)
        for r in self.d["comparisons"]:
            self.assertGreater(len(r["packages"]),1)
            for k in ("contrast","evidence","test","limit","python","sources"):
                self.assertTrue(r[k],(r["id"],k))

    def test_release_versions(self):
        self.assertEqual(self.runtime["packages"]["scvi-tools"],"1.5.3")
        versions=dict(line.split("==",1) for line in
            (ROOT/"analysis/requirements-macos-arm64.txt").read_text().splitlines() if "==" in line)
        for name,v in self.runtime["packages"].items():
            self.assertEqual(versions[name],v)
        for r in self.d["packages"]:
            self.assertIn(r["version"],r["url"])
            self.assertEqual(r["metadata"],f"https://pypi.org/pypi/{r['name']}/{r['version']}/json")
            self.assertTrue(all(r[k] for k in ("entry","api","backend","related","resource","maturity")))
            for spec in r["conflicts"]:
                self.assertIn(spec,["Python "+r["requires"],*r["declared"]])
            for rows,route in (("models","model/"),("comparisons","comparison/")):
                if r["related"].startswith(route):
                    self.assertIn(r["related"][len(route):],{m["id"] for m in self.d[rows]})
            if r["environment"]:
                self.assertEqual(r["environment"],versions[r["name"]])

    def test_source_anchors(self):
        rows=citations(self.d)
        ids=[r["id"] for r in rows]
        self.assertEqual(len(ids),len(set(ids)))
        keys={s["id"] for s in self.d["sources"]}
        for n in self.d["notes"]:
            self.assertTrue(n["refs"] and set(n["refs"])<=keys,n["id"])
        for r in rows:
            self.assertTrue(all(r[k].strip() for k in ("locator","support","status","title")),r)
            u=urlsplit(r["url"])
            self.assertEqual(u.scheme,"https")
            self.assertIsNotNone(u.hostname)
            self.assertNotRegex(r["url"],r"[\s<>]")
            if u.hostname=="github.com" and u.fragment.startswith("L"):
                self.assertRegex(u.fragment,r"^L\d+(?:-L\d+)?$")
                if u.path.endswith(".md"):
                    self.assertEqual(u.query,"plain=1")
                self.assertNotRegex(u.path,r"/blob/(?:master|main)/")
                if "-L" in u.fragment:
                    a,b=map(int,re.findall(r"\d+",u.fragment))
                    self.assertLessEqual(a,b,r["url"])

    def test_reference_dictionary(self):
        r=self.d["reference"]
        records={s["id"]:s["url"] for s in self.d["sources"]}
        self.assertEqual(records["lungfile"],r["reference"])
        self.assertIn(r["revision"],records["lungcard"])
        self.assertEqual(r["marrow_rna"],self.d["cohort"]["genes"])
        self.assertLess(r["symbol_matches"],r["ensembl_matches"])
        self.assertEqual(r["features"],r["ensembl_matches"]+r["missing"])
        self.assertEqual(r["query"]["padded"],r["missing"])
        self.assertEqual(r["query"]["warned"],0<r["ensembl_matches"]/r["features"]<r["query"]["warning_threshold"])
        self.assertEqual((r["minify_type"],r["x_entries"],r["layers"]),("latent_posterior_parameters",0,[]))
        for k in ("reference_order_sha256","marrow_order_sha256"):
            self.assertRegex(r[k],r"^[0-9a-f]{64}$")

    def test_count_likelihoods(self):
        # A negative binomial with integer dispersion also has a combinatorial PMF.
        for row in self.runtime["probabilities"]:
            x,mu,gate=(row[k] for k in ("x","mu","gate"))
            p=2/(2+mu)
            expected=(1-gate)*comb(x+1,x)*p**2*(1-p)**x+gate*int(x==0)
            self.assertAlmostEqual(expected,likelihood.mixture(x,mu,2,gate),places=13)
            self.assertTrue(isclose(expected,row["probability"],abs_tol=1e-7))
        for case,p in zip(likelihood.results(),(1/9,1/3,37/121),strict=True):
            self.assertAlmostEqual(case["zero"],p)
            self.assertAlmostEqual(case["cost"],-log(p))
        for x in (1,2,4,10):
            self.assertAlmostEqual(likelihood.mixture(x,4,2,.25),.75*exp(likelihood.nb_log_prob(x,4,2)))
        self.assertEqual(self.runtime["kl"],likelihood.kl_normal(1,1))
        self.assertEqual(likelihood.kl_normal(0,1),0)
        self.assertAlmostEqual(.8**20,.01152921504606847)

    def test_untrained_trace(self):
        t=self.runtime["trace"]
        for i,counts in enumerate(t["counts"]):
            self.assertAlmostEqual(sum(t["fractions"][i]),1,places=6)
            self.assertEqual(len(t["variance"][i]),len(t["location"][i]))
            self.assertTrue(all(x>0 for x in t["variance"][i]))
            for j in range(len(counts)):
                mu=t["mu"][i][j]
                pi=t["pi"][i][j]
                self.assertAlmostEqual(mu,t["fractions"][i][j]*sum(counts),places=5)
                self.assertAlmostEqual(mu*(1-pi),t["marginal"][i][j],places=6)
                self.assertGreater(t["theta"][i][j],0)
                self.assertTrue(0<=pi<1)

    def test_measured_loss_components(self):
        values=self.runtime["law_examples"]
        self.assertTrue({r["id"] for r in self.d["calculations"]}<=set(TAGS))
        self.assertEqual(values["multivi_mean"],[3,1])
        self.assertAlmostEqual(values["multivi_penalty"][0],(2-0)**2/(4**.5))
        self.assertEqual(values["multivi_penalty"][1],0)
        self.assertAlmostEqual(values["peakvi_loss"],-4*log(.8*.5*.5)+1,places=6)
        self.assertAlmostEqual(values["beta_binomial_variance"],20*.2*.8*(1+19*.1))
        self.assertAlmostEqual(values["beta_binomial_p0"],prod((7.2+j)/(9+j) for j in range(20)))
