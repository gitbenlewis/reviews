"""Run from the extracted exercise archive. Only the Python standard library is needed."""
import csv
import math
from pathlib import Path
from statistics import mean

root = Path(__file__).resolve().parent


def rows(name):
    with (root/"data"/(name+".csv")).open() as f:
        return list(csv.DictReader(f))


def emit(label, *values):
    print(label, *(f"{v:.6f}" for v in values))


cohorts = rows("cohorts")
full, shared = [sum(int(x[k]) for x in cohorts) for k in ("full","shared")]
delta = next(x for x in cohorts if x["annotation"]=="Delta")
emit("E01_removed", full-shared)
emit("E02_delta",int(delta["full"])/full,int(delta["shared"])/shared)
emit("E02_unspliced", *(int(x["unspliced"])/(int(x["spliced"])+int(x["unspliced"])) for x in rows("molecules")))
cells = rows("pancreas")
roots = [min(cells,key=lambda x:float(x[key])) for key in ["dpt_low","dpt_beta"]]
assert float(roots[0]["dpt_beta"]) > float(roots[1]["dpt_beta"])
emit("E03_roots", *(int(x["cell"]) for x in roots))
emit("E05_derivative",2*4-1*6)
mask = {x["gene"]:x["mask"] for x in rows("velocity_genes")}
assert [mask[k] for k in ("Cpe","Gcg","Sst","Mki67")]==["included","excluded","unfitted","outside"]
weights = [float(x["mass"]) for x in rows("first_row")]
emit("E07_row", len(weights), sum(weights))
a, b, d = .6*.5, .4, .6*.5
emit("E08_continue",a,b+d)
emit("E08_rescale",a/(a+b),b/(a+b))
h = -sum(p*math.log(p) for p in [.25]*4)
emit("E09_entropy", h, math.exp(h))
tests = rows("gene_tests")
emit("E10_missing_tests",sum(not row["positionP"] for row in tests))
mass = [float(x["mass"]) for x in rows("coupling_row")]
emit("E12_conditional",max(mass)/sum(mass))
series = rows("transport")
tot = sum(int(x["n175"]) for x in series)
for model in ["mixture","balanced","diffuse","growth"]:
    emit("E13_"+model, sum(abs(float(x[model])-int(x["n175"])/tot) for x in series)/2)
audit = {x["metric"]:int(x["value"]) for x in rows("recovery")}
emit("E14_recovery",audit["assignedEarly"]/audit["earlyCells"],audit["both"]/audit["earlyClones"])
clones = rows("clones")
for model in ["pred","base","pool"]:
    def loss(x):
        total = sum(int(x["later_"+g]) for g in "MNOU")
        return sum((float(x[model+"_"+g])-int(x["later_"+g])/total)**2 for g in "MNOU")
    emit("E15_"+model,mean(map(loss,clones)))
for field in ["prediction","baseline"]:
    gaps = [abs(float(x["reference"])-float(x[field])) for x in rows("cycle")]
    emit("E16_"+field,mean(min(g,1-g) for g in gaps))
