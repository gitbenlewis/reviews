"""Check the twelve worked examples with Python 3.10+ and no additional packages."""
import csv
from itertools import groupby
from math import isclose, log, log2, prod, sqrt
from pathlib import Path
from statistics import mean

HERE = Path(__file__).resolve().parent


def rows(name):
    with (HERE / (name+".csv")).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def ap(ranked, key):
    """Weight precision by increments of recall at distinct score thresholds."""
    hits = total = 0
    area = 0.0
    for _, group in groupby(ranked, key=lambda r: float(r["CellOracle"])):
        chunk = list(group)
        new = sum(int(r[key]) for r in chunk)
        hits += new
        total += len(chunk)
        area += new * hits / total
    return area / hits if hits else None


def calculate():
    obs = {r["id"]: r for r in rows("observations")}

    def percent(key):
        return 100 * float(obs[key]["value"]) / float(obs[key]["denominator"])

    yield f'E01  Motifs inside peaks {percent("motif"):.1f}%'
    yield (f'E02  Cut fractions {percent("WT"):.2f}% and {percent("D3"):.2f}% | '
           f'HbF cells {obs["hbf"]["value"]}% | RNA {obs["hbg"]["value"]}%')
    signs = {"positive": 1, "negative": -1}
    edges = {r["id"]: r for r in rows("circuit")}
    path = [edges[key] for key in ("R2", "R3", "R4", "R5")]
    if not all(a["target"] == b["source"] for a, b in zip(path, path[1:])):
        raise ValueError("Disconnected path")
    yield f'E03  Path sign {prod(signs[r["sign"]] for r in path):+d}'

    kd = {r["gene"]: float(r["kd"]) for r in rows("decay")}
    a, b = kd["CDKN1A"], kd["DDB2"]
    peak = max(rows("timecourse"), key=lambda r: float(r["mean"]))
    yield (f'E04  Half-times {log(.5)/log(1-a):.2f} and {log(.5)/log(1-b):.2f} h | '
           f'at 3 h {100*(1-a)**3:.2f}% and {100*(1-b)**3:.2f}% | CDKN1A peak {peak["hour"]} h')
    stages = rows("stages")
    stage = next(x for x in stages if x["stage"] == "P5")
    yield (f'E05  P5 {stage["profiles"]} profiles from {stage["donors"]} donors | '
           f'{sum(int(x["profiles"]) for x in stages)} profiles overall')

    degrees = {}
    for r in rows("gene_pairs"):
        rho = float(r["cross"]) / sqrt(float(r["ss_gene"]) * float(r["ss_partner"]))
        if r["gene"] == r["partner"] or not isclose(rho, float(r["r"]), abs_tol=1e-7):
            raise ValueError("Check correlation inputs")
        gene = r["gene"]
        degrees[gene] = degrees.get(gene, 0.0) + ((1 + rho)/2)**4
        if gene == "ISG15" and r["partner"] == "IFIT1":
            selected = rho
    hub = max(degrees, key=degrees.get)
    best = max(rows("predictors"), key=lambda r: float(r["importance"]))
    yield (f'E06  r {selected:.6f} | ISG15 k {degrees["ISG15"]:.4f} | hub {hub} {degrees[hub]:.4f} | '
           f'predictor {best["source"]} {float(best["importance"]):.4f}')

    def level(r, prefix):
        return log2(1 + int(r[prefix+"_gene"]) * 1e6 / int(r[prefix+"_library"]))

    diffs = [level(r, "stim") - level(r, "control") for r in rows("donor_pairs")]
    omit = [mean(diffs[:i] + diffs[i+1:]) for i in range(len(diffs))]
    yield (f'E07  Positive {sum(v > 0 for v in diffs)}/{len(diffs)} | mean {mean(diffs):.4f} | '
           f'leave-one-out {min(omit):.4f} to {max(omit):.4f}')
    cover = rows("target_coverage")[0]
    yield (f'E08  SCENIC count ratio {percent("brain"):.2f}% | STAT1 mapped '
           f'{cover["mapped"]}/{cover["eligible"]} | shortlist union {cover["union_size"]}, '
           f'common {cover["intersection_size"]}')

    links = rows("released_edges")
    additional = [r for r in links if int(r["prior_regions"]) == 0 and int(r["extra_prior"]) == 1]
    unique = {(r["source"], r["target"]) for r in additional}
    tf_region, region_gene = True, False
    yield (f'E09  Complete triplet {int(tf_region and region_gene)} | extra-only {len(additional)} '
           f'rows across {len(unique)} pairs')
    ranked = sorted(rows("shared"), key=lambda r: (-float(r["CellOracle"]), r["source"], r["target"]))
    if any(int(r["joint"]) != int(r["binding"])*int(r["perturbation"]) for r in ranked):
        raise ValueError("Inconsistent joint reference")
    first = [sum(int(r[k]) for r in ranked[:25]) for k in ("binding", "perturbation")]
    joint = ap(ranked, "joint")
    joint_label = "undefined" if joint is None else f"{joint:.7f}"
    yield (f'E10  1:10 baseline {100/11:.2f}% | first 25 hits {first[0]} and {first[1]} | '
           f'binding AP {ap(ranked, "binding"):.7f} | joint AP {joint_label}')
    sets = [{r["target"] for r in links if r["source"] == "Gata1" and r["cluster"] == name}
            for name in ("Ery_4", "MEP_0")]
    common, union = len(sets[0] & sets[1]), len(sets[0] | sets[1])
    yield f'E11  Gata1 overlap {common}/{union} = {100*common/union:.2f}%'

    def score(v, axis):
        return sum(float(v[axis+d]) * float(v["g"+d]) for d in "xy")

    vectors = rows("vectors")
    for v in vectors:
        for axis, key in (("d", "score"), ("control_", "control_score")):
            if not isclose(score(v, axis), float(v[key]), abs_tol=1e-7):
                raise ValueError("Check projected vectors")
    point = min(vectors, key=lambda r: float(r["score"]))
    yield (f'E12  Unit opposition {-1*1 + 0*0} | minimum at grid {point["position"]} | '
           f'score {score(point, "d"):.6f} | control {score(point, "control_"):.6f}')


if __name__ == "__main__":
    result = "\n".join(calculate()) + "\n"
    print(result, end="")
    if result != (HERE / "expected.txt").read_text(encoding="utf-8"):
        raise SystemExit("Results differ from expected.txt")
