"""Compare the JS actually used by the reader to independent numerical references."""
import itertools
import json
from math import comb, fsum, sqrt
from pathlib import Path
import subprocess
import sys
import unittest

import numpy as np
from scipy.stats import beta, betabinom, binom, nbinom

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "analysis"))
import reference as ref


def reader(script):
    setup = """
    const B=require('./src/math.js'), arms=require('./data/inputs/aml.json').arms;
    const emit=x=>console.log(JSON.stringify(x));
    """
    text = subprocess.check_output(["node", "-e", setup+script], text=True, cwd=ROOT)
    return [json.loads(line) for line in text.splitlines()]


def match(x, y, tol=1e-10):
    np.testing.assert_allclose(x, y, rtol=0, atol=tol)


class NumericalTests(unittest.TestCase):
    def test_first_crossing_audit(self):
        # Under p=1/2, every complete ordered 20-bit sequence has the same mass.
        audit = " ".join(t for _, t in json.loads((ROOT / "data/audit.json").read_text()))
        for shape in (1, 5):
            def boundary(n):
                return next(k for k in range(n+1) if beta.sf(.5, shape+k, shape+n-k) >= .95)

            early, final = boundary(10), boundary(20)
            first = sum(comb(10, j) for j in range(early, 11))*2**10
            later = sum(comb(10, j)*comb(10, k) for j in range(early)
                        for k in range(11) if j+k >= final)
            fixed = sum(comb(20, j) for j in range(final, 21))
            self.assertIn(f"{beta.sf(.5, shape+8, shape+2):.6f}", audit)
            for raw in (fixed, first+later):
                self.assertIn(f"{raw/2**20:.4%}", audit)
            if shape == 1:
                for raw in (fixed, first, later, first+later):
                    self.assertIn(f"{raw:,}", audit)
                self.assertIn(f"{20-10*first/2**20:.6f}", audit)
        r, = reader("emit(B.trial({truth:.5}))")
        self.assertIn(f"{r['mc']:.2%}", audit)
        self.assertIn(f"{r['se']*100:.2f} percentage points", audit)

    def test_prefixes_and_permutations(self):
        data = reader("""
        for(let bits=0;bits<32;bits++)for(const concentration of [2,4,10,40])for(let n=0;n<=5;n++) {
          const seq=bits.toString(2).padStart(5,'0');
          const r=B.update({bits:seq,n,concentration,simulate:1});
          emit(r);
        }
        """)
        for r in data:
            h, n = r["h"], r["n"]
            y = r["bits"][:n].count("1")
            self.assertEqual(r["rate"], y/n if n else None)
            a, b = h+y, h+n-y
            self.assertEqual((r["a"], r["b"]), (a, b))
            self.assertEqual(r["path"][-1], a/(a+b))
            match([r["m"], r["tail"], r["majority"]],
                  [a/(a+b), beta.sf(.5, a, b), betabinom.sf(5, 10, a, b)])
            match(r["band"], beta.ppf([.05, .95], a, b))
            match(sum(r["mass"]), 1)
            self.assertLess(abs(r["mc"]-r["m"]), 5*sqrt(beta.var(a, b)/4096))
        self.assertEqual(reader("emit(B.update().tail)")[0], 163/256)

    def test_all_flag_states(self):
        data = reader("""
        for(const base of [1,5,10,20]) for(let hit=0;hit<=100;hit+=5) for(let falseFlag=0;falseFlag<=100;falseFlag+=5){
          let u={base,hit,falseFlag}; let r=B.flags(u);
          if(JSON.stringify(r)!==JSON.stringify(B.flags({...u,reports:'duplicate'})))throw Error('double counted');
          for(const reports of ['one','independent']) {
            const v=B.flags({...u,reports});
            emit([base,hit,falseFlag,reports,v.posterior,v.tp+v.fp+v.tn+v.fn]);
          }
        }""")
        for prior, hit, false, rule, result, total in data:
            self.assertAlmostEqual(total, 10000)
            power = 1 if rule == "one" else 2
            t, f = prior*hit**power, (100-prior)*false**power
            if t+f:
                self.assertAlmostEqual(result, t/(t+f), places=12)
            else:
                self.assertIsNone(result)

    def test_predictive_checks(self):
        rows = reader("""
        for(const prior of [0,1,2])for(const level of [50,80,90,95])for(let y=0;y<=10;y++){
          const r=B.conflict({prior,y,level});emit([r.a,r.b,y,level,r.priorTail,r.mass,r.m,r.band]);
        }""")
        for a, b, y, level, tail, mass, m, band in rows:
            match(tail, betabinom.sf(7,10,a,b))
            match(mass, betabinom.pmf(np.arange(11),10,a,b))
            match(m, (a+y)/(a+b+10))
            match(band, beta.ppf([.5-level/200,.5+level/200], a+y,b+10-y))
        for r in reader("for(const size of [1,5,10,20])for(const loss of ['4:1','1:1','1:4'])emit(B.capacity({size,loss}));"):
            n = r["size"]
            k = np.arange(n+1)
            delta = k[None,:]-k[:,None]
            mass = betabinom.pmf(k,n,5,4)
            risk = np.maximum(delta*r["shortage"],-delta*r["surplus"])@mass
            match(r["risk"],risk)
            match(r["mass"],mass)
            match(r["plug"],binom.pmf(k,n,5/9))
            match(r["factor"],35/24)
            self.assertEqual(r["optimal"], np.flatnonzero(risk<=risk.min()+1e-12)[0])
            if n==1:
                match(r["mass"], r["plug"])

    def test_time_and_response_units(self):
        data = reader("""
        for(let events=0;events<=20;events++)for(const hours of [0,1,2,3,6])for(const future of [1,2,4]) {
          const v={events,hours,future};emit([v,B.exposure(v),B.exposure({...v,unit:'minutes'})]);
        }""")
        for u, r, other in data:
            if not u["hours"] and u["events"]:
                self.assertTrue(r["invalid"] and other["invalid"])
                continue
            a,b,h = 2+u["events"],1+u["hours"],u["future"]
            match([r["m"],r["v"]], nbinom.stats(a,b/(b+h),moments="mv"))
            match(r["lambda"],60*other["lambda"])
            match(r["mass"],other["mass"])
            match(fsum(r["mass"]),1)
        for sd,x,o in reader("for(const sd of [.25,.5,1,5])for(let x=-3;x<=3;x++)emit([sd,x,B.slope({sd,x})]);"):
            inputs = np.arange(-2,3)
            joint = np.eye(5)+sd**2*np.outer(inputs,inputs)
            w = np.linalg.solve(joint,sd**2*inputs)
            v = sd**2*(1-inputs@w)
            match([o["m"],o["v"],o["mv"],o["pv"],o["logit"]],[w@[-1,0,0,1,2],v,x*x*v,1+x*x*v,2**x/(1+2**x)])

    def test_excluding_each_site(self):
        a,b = np.array(ref.SHAPES).T
        full = ref.site_weights()
        for hold, (y,n) in enumerate(ref.SITES):
            data = reader("const hold="+str(hold)+";for(let count=0;count<=B.sites[hold][1];count++)emit(B.pooling({hold,count}));")
            w = ref.site_weights(hold)
            expected = [w@betabinom.pmf(i,n,a,b) for i in range(n+1)]
            match(sum(expected),1)
            for count,r in enumerate(data):
                match(r["reduced"],w)
                match(r["full"],full)
                match(r["models"][0],expected)
                match(r["scores"][0]["log"],np.log(expected[count]))
                self.assertEqual(r["replicated"],data[0]["replicated"])
                for mass in r["models"]:
                    match(fsum(mass),1)
            for estimate,(successes,size) in zip(data[0]["estimates"],ref.SITES):
                match(estimate["m"],full@((a+successes)/(a+b+size)))
                for x,q in zip(estimate["band"],(.05,.95)):
                    match(full@beta.cdf(x,a+successes,b+size-successes),q)
            self.assertTrue(all(p>0 for p in expected))
        defaults = reader("emit(B.pooling())")[0]
        match([defaults["pooled"],defaults["estimates"][0]["fixed"]],[66/107,.6])

    def test_switch_recursion(self):
        laws = ref.switch_masses()
        for i,order,r in reader("for(const order of ['blocks','alternate'])for(let conditional=0;conditional<=1;conditional++)emit([conditional,order,B.switches({order,conditional})]);"):
            match(r["mass"],laws[i])
            self.assertEqual(sum(r["exact"]),comb(12,6))
            tail = sum(laws[i][:2]) if order=="blocks" else laws[i][-1]
            match(r["tail"],tail)
            self.assertLess(abs(r["mc"]-tail), 5*sqrt(tail*(1-tail)/r["retained"]))

    def test_history_reweighting(self):
        for y,d,r in reader("for(const current of [3,7])for(const delta of [0,.25,.5,.75,1])emit([current,delta,B.borrow({current,delta})]);"):
            likelihood = betabinom.pmf(y,10,15,7)
            w = likelihood/(likelihood+1/11)
            match([r["m"],r["w"][0],r["mixture"]],[(y+1+14*d)/(12+20*d),w,w*(15+y)/32+(1-w)*(1+y)/12])
            match(sum(r["w"]),1)

    def test_first_crossing(self):
        data = reader("""
        for(const threshold of [.9,.95,.975,.99])for(const schedule of ['fixed','both'])for(let i=0;i<=20;i++){
          const truth=i/20,r=B.trial({threshold,schedule,truth});if(i)delete r.curve;
          emit([threshold,schedule,truth,r]);
        }""")
        for threshold,schedule,p,r in data:
            self.assertEqual((r["early"],r["final"]), (ref.first_hit(threshold,10),ref.first_hit(threshold,20)))
            fixed,both,n=ref.design(threshold,p)
            match([r["chosen"]["fixed"],r["chosen"]["both"],r["chosen"]["expected"]],[fixed,both,n])
            target = both if schedule=="both" else fixed
            self.assertLessEqual(abs(r["mc"]-target), 5*sqrt(target*(1-target)/r["runs"])+1/r["runs"])
            if "curve" in r:
                self.assertTrue(np.all(np.diff([o[schedule] for o in r["curve"]])>=-1e-12))
                for o in r["curve"]:
                    match([o["fixed"],o["both"],o["expected"]],ref.design(threshold,o["p"]))

    def test_arm_reversal_intervals_and_draws(self):
        arms=json.loads((ROOT/"data/inputs/aml.json").read_text())["arms"]
        for endpoint,prior in itertools.product(("RESP","CR"),(1,2)):
            a,b=ref.arm_shapes(arms,endpoint,prior)
            tail,band=ref.difference(a,b)
            data=reader(f"const pair={json.dumps([a,b])};"+"""
            const forward=B.difference(...pair), reverse=B.difference(pair[1],pair[0],B.nodes(96));
            emit([forward.band,reverse.band]);
            for(let j=0;j<=20;j++)emit([forward.tail(j/100),reverse.tail(-j/100)]);
            """)
            match(data[0][0],band,1e-9)
            match(data[0][0],[-x for x in reversed(data[0][1])],1e-10)
            for j,(p,q) in enumerate(data[1:]):
                match(p+q,1)
                match(p,tail(j/100),1e-9)
            for margin,p,mc,se in reader("const v="+json.dumps(dict(endpoint=endpoint,prior=prior))+
                    ";for(const margin of [0,5,10,20]){const r=B.contrast({...v,margin},arms);emit([margin,r.pr,r.mc,r.se]);}"):
                match(p,tail(margin/100),1e-9)
                self.assertLess(abs(mc-p),5*se)


if __name__ == "__main__":
    unittest.main()
