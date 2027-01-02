"""Exercise the scientific constraints of the atlas with standard-library arithmetic."""
from collections import defaultdict
import csv
from datetime import date, timedelta
import json
import math
from pathlib import Path
from statistics import mean
import sys
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import build


def records(name):
    with (ROOT/"data"/name).open(newline="", encoding="utf8") as f:
        return list(csv.DictReader(f))


def read(name):
    return json.loads((ROOT/"data"/(name+".json")).read_text(encoding="utf8"))


class Reader(unittest.TestCase):
    def test_worked_examples_and_figures(self):
        d = build.contents()
        labs = {r["id"]:r["lessons"] for r in d["labs"]}
        self.assertEqual(list(labs),list(range(1,21)))
        self.assertEqual([v["id"] for v in d["lessons"]],list(range(1,51)))
        self.assertEqual({n for group in labs.values() for n in group},set(range(1,51)))
        for lesson in d["lessons"]:
            with self.subTest(lesson=lesson["id"]):
                self.assertIn(lesson["id"],labs[lesson["lab"]])
                self.assertTrue(all(lesson.values()))
                self.assertNotIn("quiz",lesson)
                self.assertNotIn("?",lesson["title"]+lesson["lead"])
                self.assertTrue(lesson["worked"] and lesson["caution"])
                figure=lesson["figure"]
                self.assertIn(figure["kind"],{"bar","line"})
                for row in figure["series"]:
                    self.assertEqual(len(row["values"]),len(figure["labels"]))
                    self.assertTrue(all(math.isfinite(v) for v in row["values"]))
        terms=[v["term"].casefold() for v in d["terms"]]
        self.assertEqual(len(terms),len(set(terms)))
        for item in d["lessons"] + d["labs"]:
            self.assertIn(item["primary"],item["refs"])
            self.assertTrue(item["origin"].strip())
        for source in d["sources"]:
            self.assertTrue(source["url"].startswith("https://") and source["locator"])
        for field in ("methods","labs"):
            self.assertTrue(all(all(item.values()) for item in d[field]))
        self.assertEqual(len({m["key"] for m in d["methods"]}),len(d["methods"]))

    def test_theory_and_cases_share_routes(self):
        cases = {row["id"]: row for name in ("linear", "validation") for row in read(name)["lessons"]}
        content = build.contents()
        sources = {s["id"] for s in content["sources"]}
        for method in content["lessons"]:
            with self.subTest(method=method["title"]):
                case = cases[method["id"]]
                self.assertEqual(method["caseLead"], case["lead"])
                self.assertNotEqual(method["lead"], method["caseLead"])
                self.assertEqual(method["figure"], case["figure"])
                self.assertTrue(method["theory"] and method["caseTitle"])
                for section in method["theory"]:
                    for field in ("heading", "argument", "equations", "implication", "refs"):
                        self.assertTrue(section[field], field)
                    self.assertLessEqual(set(section["refs"]), sources)

    def test_residual_location_and_slope_uncertainty(self):
        # Compute HC3 from six actual deletion refits, without the leverage shortcut in the text.
        def fit(rows):
            xbar = mean(x for x, y in rows)
            ybar = mean(y for x, y in rows)
            sxx = sum((x-xbar)**2 for x, y in rows)
            slope = sum((x-xbar)*(y-ybar) for x, y in rows)/sxx
            return ybar-slope*xbar, slope, sxx

        figure = build.contents()["lessons"][10]["figure"]
        x = [1, 1, 2, 2, 3, 3]
        for series, y in zip(figure["series"], ([9,11,18,22,26,34], [9,11,16,24,28,32]), strict=True):
            rows = list(zip(x,y))
            a, b, sxx = fit(rows)
            self.assertEqual((a,b), (0,10))
            residuals = [v-a-b*u for u,v in rows]
            rss = sum(v*v for v in residuals)
            self.assertEqual(rss, 42)
            conventional = rss/((len(rows)-2)*sxx)
            hc3 = sum((fit(rows[:i]+rows[i+1:])[1]-b)**2 for i in range(len(rows)))
            share = sum(v*v for u,v in zip(x,residuals) if u != mean(x))/rss
            self.assertAlmostEqual(hc3/conventional, share/(7/12)**2)
            self.assertEqual(series["values"], [round(math.sqrt(v),2) for v in (conventional,hc3)])

    def test_comparisons_on_shared_inputs(self):
        figures = {v["id"]:[s["values"] for s in v["figure"]["series"]] for v in build.contents()["lessons"]}
        for key, x, y in [(6,[1,2,3],[2,2,5]), (12,[1,2,3,4,10],[1,2,3,4,15])]:
            for i, (u, v) in enumerate(zip(x,y)):
                for excluded in (False, True):
                    pairs = [(a,b) for a,b in zip(x,y) if not excluded or a != u]
                    mx, my = (mean(column) for column in zip(*pairs))
                    slope = sum((a-mx)*(b-my) for a,b in pairs)/sum((a-mx)**2 for a,b in pairs)
                    error = v-my-slope*(u-mx)
                    self.assertAlmostEqual(figures[key][int(excluded)][i], abs(error) if key==12 else error, delta=.005)
        self.assertEqual(figures[7][0], [1.5*(1/3+(x-2)**2/2) for x in (0,1,2,3)])
        for i, (a,b) in enumerate(((4,11),(11,19))):
            self.assertEqual(figures[19][0][i], (a+b)/30)
            self.assertAlmostEqual(figures[19][1][i], mean([a/10,b/20]))
        for j,w in enumerate((1,2,6)):
            self.assertAlmostEqual(figures[27][0][j], (6+8*w+14)/(2+w)-8, delta=.005)
            self.assertEqual(figures[27][1][j], mean([6,14])-8)
        for j,rho in enumerate((0,.9,1)):
            a,b = (values[j] for values in figures[34])
            self.assertAlmostEqual(a+b,2)
            self.assertAlmostEqual(a*b,1-rho*rho)
        for j,errors in enumerate(((2,2,2),(3,0,-3))):
            self.assertEqual(figures[41][0][j],mean(map(abs,errors)))
            self.assertEqual(figures[41][1][j],abs(mean(errors)))
        for series,errors in zip(figures[46],([1,0,3],[1,0,.75]),strict=True):
            self.assertEqual(series,[round(v*100/sum(errors),2) for v in errors])

    def test_delayed_entry_contrast(self):
        # Exit and event histories are identical in both calculations.
        history = [(0,3,1),(0,3,1),(0,3,0),(0,5,1),(0,6,0),
                   (0,7,1),(0,9,1),(0,10,0),(4,8,1),(6,10,0)]
        figure = build.contents()["lessons"][35]["figure"]
        for series, backdate in zip(figure["series"],(False,True),strict=True):
            survival = 1.
            for label, value in zip(figure["labels"],series["values"],strict=True):
                t = int(label)
                events = sum(event for entry,exit_,event in history if t==exit_)
                risk = sum((backdate or entry<t) and t<=exit_ for entry,exit_,_ in history)
                survival *= 1-events/risk
                self.assertAlmostEqual(100*survival,value,delta=.005)


    def test_contrasts_under_recoding_and_ties(self):
        figures = {v["id"]:[s["values"] for s in v["figure"]["series"]] for v in build.contents()["lessons"]}
        # The three first-order conditions determine the unique penalized optimum.
        for ref, fitted in enumerate(figures[13]):
            errors = [f-y for f,y in zip(fitted,(2,4,7),strict=True)]
            self.assertAlmostEqual(sum(errors),0)
            for j,value in enumerate(fitted):
                if j!=ref:
                    self.assertAlmostEqual(errors[j]+value-fitted[ref],0)
        for i,hr in enumerate((.5,1,2)):
            weights = [1]*4+[hr]*4
            for j,pair in enumerate(((1,hr),(hr,hr))):
                breslow = math.prod(pair)/sum(weights)**2
                efron = math.prod(pair)/(sum(weights)*(sum(weights)-sum(pair)/2))
                self.assertEqual(figures[37][j][i],round(efron/breslow,3))
        for i,retirements in enumerate((0,20,40)):
            at_risk = 100-10-retirements
            self.assertEqual(figures[40][0][i],10+at_risk/10)
            self.assertAlmostEqual(figures[40][1][i],100*(1-(1-10/100)*(1-(at_risk/10)/at_risk)))

    def test_isolated_downloads(self):
        bundles = build.packages()
        full = (ROOT/"index.html").read_bytes()
        self.assertEqual(full,build.assemble(build.contents(),bundles))
        for name,body in bundles.items():
            target = ROOT/"output/data"/name
            self.assertEqual(target.read_bytes(),body)
            with ZipFile(target) as z:
                self.assertIsNone(z.testzip())
                self.assertEqual(len(z.namelist()),len(set(z.namelist())))
                for file in z.namelist():
                    parts=Path(file).parts
                    self.assertFalse(any(v.startswith(".") or v in ("agent_files","__pycache__") for v in parts))
                    self.assertFalse(Path(file).is_absolute())
                    self.assertNotIn(Path(file).name,{"voice.csv","growth.csv","lung.csv"} if "splits" not in parts else set())
                    self.assertNotIn(b"/Users/",z.read(file))
                    self.assertNotIn(b"agent_files/",z.read(file))
                if "examples" in name:
                    self.assertTrue({"README.md","exercises.R","exercises.py","expected.csv"}<=set(z.namelist()))
                else:
                    self.assertTrue({"data/dictionary.md","data/theory.json","analysis/forecast.py","methods/reproduce.md"}<=set(z.namelist()))

    def test_cover_contract(self):
        chapter=build.record(ROOT/"chapter.json")
        art=(ROOT.parent/"assets/covers"/chapter["artwork"]).read_bytes()
        self.assertEqual(art[8:12],b"WEBP")
        if art[12:16]==b"VP8X":
            dimensions=[int.from_bytes(art[i:i+3],"little")+1 for i in (24,27)]
        else:
            dimensions=[int.from_bytes(art[i:i+2],"little")&0x3fff for i in (26,28)]
        self.assertEqual(dimensions,[560,560])
        for name in chapter["resources"].values():
            self.assertTrue((ROOT/name).is_file(),name)


class Forecast(unittest.TestCase):
    def setUp(self):
        self.rows=records("predictions/bike.csv")
        self.selection=read("selection")

    def test_illustrations_from_recorded_dates(self):
        figures = {v["id"]:[s["values"] for s in v["figure"]["series"]] for v in build.contents()["lessons"]}
        day = [int(r["cnt"]) for r in records("inputs/day.csv")]
        week = day[:7]
        self.assertAlmostEqual(sum(v*v for v in week)/sum(week) - mean(week),67.25,delta=.005)
        for i,count in enumerate((min(week),max(week))):
            self.assertEqual(figures[2][0][i],round(100/len(week),2))
            self.assertEqual(figures[2][1][i],round(100*count/sum(week),2))
        for i in range(7,10):
            self.assertEqual(figures[3][0][i-7],abs(day[i]-day[i-7]))
            self.assertEqual(figures[3][1][i-7],round(abs(day[i]-mean(day[i-7:i])),2))

        def loss(row,model):
            return abs(float(row[model])-float(row["actual"]))

        final = [r for r in self.rows if r["split"]=="final"]
        first = date.fromisoformat(final[0]["date"])
        self.assertEqual(figures[1][0], [0]+[round(mean(loss(r,k) for r in final),2) for k in ("seasonal","ridge")])
        self.assertEqual(figures[43][0], [len(final)]*2)
        for i,lag in enumerate((1,7)):
            self.assertEqual(figures[43][1][i],sum(date.fromisoformat(r["date"])-timedelta(days=lag)<first for r in final))
        for key,rows,group,ref in [(5,[r for r in self.rows if r["split"]=="development"],"fold","ols"),
                                    (50,final,"date","seasonal")]:
            gaps = defaultdict(list)
            for row in rows:
                gaps[row[group][:7]].append(loss(row,"ridge")-loss(row,ref))
            self.assertEqual(figures[key][0],[round(mean(v),2) for v in gaps.values()])
            if key==50:
                self.assertEqual(round(mean(map(mean,gaps.values())),2),-252.70)
                self.assertEqual(round(100*sum(gaps["2012-11"])/sum(map(sum,gaps.values()))),59)

    def test_time_and_clock(self):
        source=records("inputs/day.csv")
        history={date.fromisoformat(v["dteday"]):int(v["cnt"]) for v in source}
        self.assertEqual(len(source),len(history))
        for v in source:
            self.assertEqual(int(v["casual"])+int(v["registered"]),int(v["cnt"]))
        splits={v["date"]:v["role"] for v in records("splits/bike.csv")}
        self.assertEqual([r["date"] for r in self.rows],[d for d,s in splits.items() if s not in ("initial","history")])
        cut=date(2012,7,1)
        for v in self.rows:
            t=date.fromisoformat(v["date"])
            self.assertLess(date.fromisoformat(v["through"]),t)
            self.assertEqual(t>=cut,v["split"]=="final")
            if t>=cut:
                self.assertEqual(v["through"],"2012-06-30")
            self.assertEqual(int(v["actual"]),history[t])
            self.assertEqual(float(v["seasonal"]),history[t-timedelta(days=7)])
            self.assertEqual(float(v["lag1"]),history[t-timedelta(days=1)])

    def test_selection_lock_and_practice(self):
        self.assertEqual(self.selection["winner"],"ridge")
        self.assertEqual(self.selection["selected"]["ridge"],["ridge",2,1])
        dev=[v for v in self.rows if v["split"]=="development"]
        for candidate,pred in zip(self.selection["candidates"],read("practice"),strict=True):
            loss=defaultdict(list)
            for r,p in zip(dev,pred,strict=True):
                loss[r["fold"]].append(abs(float(r["actual"])-p))
                family=candidate["spec"][0]
                if candidate["spec"]==self.selection["selected"][family]:
                    self.assertAlmostEqual(p,float(r[family]),places=8)
            for window,mae in enumerate(candidate["windows"],1):
                self.assertAlmostEqual(mean(loss[str(window)]),mae,places=8)
            self.assertAlmostEqual(mean(sum(loss.values(),[])),candidate["mae"],places=8)
        self.assertEqual(min(self.selection["candidates"],key=lambda c:c["mae"])["spec"],
                         self.selection["selected"]["ridge"])

    def test_paired_scores(self):
        z=read("forecast")
        for split,models in z["scores"].items():
            rows=[r for r in self.rows if r["split"]==split]
            mu=mean(int(r["actual"]) for r in rows)
            for family,result in models.items():
                errors=[float(r[family])-int(r["actual"]) for r in rows]
                ss=sum(v*v for v in errors)
                self.assertAlmostEqual(mean(map(abs,errors)),result["mae"],places=8)
                self.assertAlmostEqual(math.sqrt(ss/len(rows)),result["rmse"],places=8)
                self.assertAlmostEqual(mean(errors),result["bias"],places=8)
                self.assertAlmostEqual(1-ss/sum((int(r["actual"])-mu)**2 for r in rows),result["r2"],places=10)
                if split=="final" and family!="seasonal":
                    self.assertAlmostEqual(result["mae"]-models["seasonal"]["mae"],z["intervals"][family]["change"],places=8)


class Simulation(unittest.TestCase):
    def test_penalized_minima(self):
        x, y = [-1, -1, 1, 1], [6, 8, 12, 14]
        def objective(b, lam, mix):
            rss = sum((v-mean(y)-b*u)**2 for u,v in zip(x,y))
            return rss/(2*len(x)) + lam*((1-mix)*b*b/2 + mix*abs(b))
        ridge = build.contents()["lessons"][21]
        for label,b in zip(ridge["figure"]["labels"],ridge["figure"]["series"][0]["values"]):
            lam = float(label)
            self.assertAlmostEqual(b*(1+lam), 3)
            for delta in (-.5, .5):
                self.assertAlmostEqual(objective(b+delta,lam,0)-objective(b,lam,0),
                                       (1+lam)*delta**2/2)
        for mix,b,lam,loss in [(0,1.5,1,2.75), (.5,5/3,1,35/12), (1,2,1,3), (1,0,3,5)]:
            self.assertAlmostEqual(objective(b,lam,mix),loss)
            for delta in (-.01,.01):
                self.assertGreater(objective(b+delta,lam,mix),loss)

    def test_component_ridge_predictions(self):
        features = read("features")
        products = {m["axis"]:m for m in features["componentMoments"]}
        for row in features["components"]:
            m = products[row["axis"]]
            self.assertAlmostEqual(m["gram"][0][1],0)
            slopes = [v/(m["gram"][j][j]+1) for j,v in enumerate(m["xy"])]
            for x,expected in zip(row["x"],row["ridge"]):
                self.assertAlmostEqual(m["intercept"]+sum(t*b for t,b in zip(x,slopes)),expected)
            rss = m["yy"]-2*sum(b*v for b,v in zip(slopes,m["xy"]))
            rss += sum(b*b*m["gram"][j][j] for j,b in enumerate(slopes))
            self.assertGreaterEqual(rss,0)

    def test_path_optimality(self):
        features = read("features")
        moments = {m["rho"]:m for m in features["moments"]}
        for path in features["paths"]:
            m = moments[path["rho"]]
            self.assertEqual(m["n"],len(records("splits/paths.csv")))
            for row in path["rows"]:
                b, lam, mix = row["coef"], row["lam"], path["mix"]
                self.assertEqual(len(b),len(m["xy"]))
                # For nonzero slopes the derivative vanishes. At zero use the full L1 interval.
                for j,v in enumerate(b):
                    g = m["gram"][j]
                    self.assertAlmostEqual(g[j],1)
                    grad = sum(u*w for u,w in zip(g,b))-m["xy"][j]+lam*(1-mix)*v
                    if v:
                        self.assertAlmostEqual(grad,-math.copysign(lam*mix,v))
                    else:
                        self.assertLessEqual(abs(grad),lam*mix+1e-8)

    def test_error_decomposition(self):
        d=read("simulation")
        for r in d["exact"]:
            estimates=r["values"]
            self.assertEqual(mean((v-u)**2 for v in estimates for u in (8,12)),r["mse"])
            self.assertEqual(r["bias2"]+r["variance"]+r["noise"],r["mse"])
        for v in d["trials"]:
            self.assertAlmostEqual(v["bias2"]+v["variance"]+v["noise"],v["expected"])
            self.assertAlmostEqual(mean(v["pointVar"]),v["variance"],places=6)
            self.assertAlmostEqual(mean(v["pointBias"]),v["bias2"],places=6)
            self.assertLess(abs(v["measured"]-v["expected"]),4*v["pairedSE"])

    def test_nested_boundaries_and_selection(self):
        d=read("features")["genes"]
        assignments=records("splits/genes.csv")
        predictions=records("predictions/genes.csv")
        all_ids={int(v["row"]) for v in assignments}
        for r in d["folds"]:
            split=[v for v in assignments if int(v["outer"])==r["fold"]]
            self.assertEqual(sorted(int(v["row"]) for v in split),sorted(all_ids))
            self.assertEqual({int(v["row"]) for v in split if v["role"]=="outer assessment"},set(r["test"]))
            self.assertEqual({int(v["row"]) for v in split if v["inner"]!="0"},all_ids-set(r["test"]))
            self.assertEqual(r["k"],d["candidates"][r["validation"].index(min(r["validation"]))])
            self.assertEqual(len(r["selected"]["nested"]),r["k"])
        for result in d["scores"]:
            rows=[v for v in predictions if v["task"]==result["kind"] and v["method"]==result["method"]]
            self.assertEqual(sorted(int(v["row"]) for v in rows),sorted(all_ids))
            self.assertAlmostEqual(mean((float(v["predicted"])-float(v["observed"]))**2 for v in rows),result["mse"],places=10)

    def test_resampling_invariants(self):
        d=read("evaluation")
        g=d["design"]["group"]
        for item in d["design"]["maps"]:
            for fold in item["folds"]:
                tr,te=fold["train"],fold["test"]
                self.assertFalse(set(tr)&set(te))
                if item["key"] in ("person","balanced","leavePerson"):
                    self.assertFalse({g[v-1] for v in tr}&{g[v-1] for v in te})
                if item["key"] in ("forward","gap"):
                    self.assertLess(max(tr)+(2 if item["key"]=="gap" else 0),min(te))
        by_draw=defaultdict(list)
        for r in records("predictions/search.csv"):
            by_draw[r["draw"]].append(float(r["validation"]))
        for values in by_draw.values():
            self.assertEqual(values,sorted(values,reverse=True))
        for p in read("features")["paths"]:
            best=min(p["rows"],key=lambda v:v["mse"])
            self.assertEqual(best["lam"],p["best"])
            self.assertEqual(max(v["lam"] for v in p["rows"] if v["mse"]<=best["mse"]+best["se"]),p["one"])

    def test_grouped_averages_and_survival(self):
        m=read("mixed")
        for fold in m["voice"]["person"]["folds"]:
            self.assertEqual(fold["overlap"],0)
        for scheme in ["person","row"]:
            r=m["voice"][scheme]
            self.assertAlmostEqual(sum(t["ridge"]["row"]*t["assessment"] for t in r["folds"])/
                                   sum(t["assessment"] for t in r["folds"]),r["ridge"]["row"])
        z=m["growth"]["reml"]
        self.assertGreater(min(z["eigenvalues"]),0)
        self.assertAlmostEqual(z["icc"][0],z["cov"][0][0]/(z["cov"][0][0]+z["scale"]))
        d=read("survival")
        self.assertAlmostEqual(d["yearHR"]**10,d["estimates"][0]["hr"])
        for i,r in enumerate(d["estimates"]):
            self.assertAlmostEqual(r["beta"],d["python"]["beta"][i],places=7)
            self.assertAlmostEqual(r["se"],d["python"]["se"][i],places=7)
        self.assertAlmostEqual(sum(r["correct"] for r in d["folds"])/sum(r["pairs"] for r in d["folds"]),d["concordance"])
        for m in d["summary"]:
            rows=[r for r in d["evaluations"] if r["day"]==m["day"]]
            self.assertEqual(sum(r["n"] for r in rows),d["n"])
            for v in rows:
                self.assertEqual(v["n"],v["deaths"]+v["omitted"]+v["controls"])
                self.assertGreater(min(v["G"],v["deaths"],v["controls"]),0)
            self.assertAlmostEqual(sum(v["hits"] for v in rows)/sum(v["comparisons"] for v in rows),m["area"])
            self.assertAlmostEqual(sum(v["brier"]*v["n"] for v in rows)/d["n"],m["brier"])


if __name__=="__main__":
    unittest.main()
