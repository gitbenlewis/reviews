"""Recompute each donor's supported macro-F1 from aggregate class counts."""
import csv
from collections import defaultdict
from pathlib import Path
from statistics import mean


def class_scores(rows):
    groups = defaultdict(dict)
    for r in rows:
        if str(r["supported"]).lower() != "true":
            continue
        observed, called, correct = map(int, (r["n"], r["predicted"], r["tp"]))
        if not 0 <= correct <= min(observed, called) or observed == 0:
            raise ValueError("Inconsistent class counts")
        # 2 TP + FP + FN equals observed + called.
        groups[r["fold"], r["method"]][r["label"]] = 2*correct/(observed+called)
    return groups


def reconstruct(rows):
    return {k: mean(v.values()) for k,v in class_scores(rows).items()}


def contributions(rows, method):
    """Keep the original donor-specific denominator for both sets of labels."""
    rows = list(rows)
    donors = sorted({r["fold"] for r in rows})
    common = set.intersection(*({r["label"] for r in rows if r["fold"] == d} for d in donors))
    groups = class_scores(rows)
    parts = []
    for donor in donors:
        first, reference = groups[donor, method], groups[donor, "pca"]
        if first.keys() != reference.keys() or not common <= first.keys():
            raise ValueError("Comparisons require the same eligible labels per donor")
        n = len(first)
        shared = sum((first[k]-reference[k]) for k in sorted(common))/n
        other = sum((first[k]-reference[k]) for k in sorted(first.keys()-common))/n
        parts.append((donor, n, shared, other))
    return parts


def summarize(rows):
    rows = list(rows)
    scores = reconstruct(rows)
    donors = sorted({d for d,m in scores})
    methods = ["pca", "scvi", "scanvi"]
    by_donor = [[scores[d,m] for m in methods] for d in donors]
    print("Donor       PCA     scVI   scANVI    scANVI-PCA")
    for d,(pc,vi,an) in zip(donors,by_donor):
        print(f"{d:>5}  {pc:8.4f} {vi:8.4f} {an:8.4f}   {an-pc:+.4f}")
    pc,vi,an = map(mean,zip(*by_donor))
    print(f"Mean   {pc:8.4f} {vi:8.4f} {an:8.4f}   {an-pc:+.4f}")
    print("Contributions to mean difference from PCA")
    for method in ("scvi", "scanvi"):
        parts = contributions(rows, method)
        shared = mean(v[2] for v in parts)
        other = mean(v[3] for v in parts)
        print(f"{method:>6} shared {shared:+.4f}   other {other:+.4f}   sum {shared+other:+.4f}")
    return scores


if __name__ == "__main__":
    here = Path(__file__).resolve().parent
    table = here/"label_counts.csv"
    if table.is_file():
        with table.open(encoding="utf-8",newline="") as f:
            summarize(csv.DictReader(f))
    else:
        import json
        data = json.loads((here.parent/"data"/"results.json").read_text(encoding="utf-8"))
        summarize(data["label_counts"])
