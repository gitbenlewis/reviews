"""Verify protein prediction errors from paired donor-marker summaries."""
from collections import defaultdict
import csv
import json
from pathlib import Path
from statistics import mean



def pooled(rows, method):
    total = sum(int(r["n"])*float(r[method+"_rmse"])**2 for r in rows)
    return (total / sum(int(r["n"]) for r in rows))**.5


def weighting(rows):
    """Post hoc, leave one high-influence marker out without changing the primary analysis."""
    without = [r for r in rows if r["marker"]!="CD71"]
    print("Count scale    mean RMSE    pooled RMSE    pooled w/o CD71    CD71 SSE share")
    for k in ("mean","ridge","total"):
        avg = mean(float(r[k+"_rmse"]) for r in rows)
        full, reduced = pooled(rows,k), pooled(without,k)
        share = 1 - (reduced / full)**2 * sum(int(r["n"]) for r in without) / sum(int(r["n"]) for r in rows)
        print(f"{k:10} {avg:12.4f} {full:14.4f} {reduced:18.4f} {share:16.2%}")


def compare(rows):
    rows = list(rows)
    by_marker = defaultdict(list)
    for r in rows:
        single = {}
        for m in ("mean","ridge","total"):
            single[m] = float(r[m+"_rmse"])/float(r["ref_sd"])
        by_marker[r["marker"]].append(single)
    scores = {marker:[mean(row[m] for row in values) for m in ("mean","ridge","total")]
              for marker,values in by_marker.items()}
    print("Marker         Mean    Ridge  totalVI")
    for marker in ("CD3","CD4","CD14","CD45RA","CD71","CD146"):
        if marker in scores:
            a,b,c = scores[marker]
            print(f"{marker:<11} {a:7.4f}  {b:7.4f}  {c:7.4f}")
    a,b,c = map(mean,zip(*scores.values()))
    print(f"All markers {a:7.4f}  {b:7.4f}  {c:7.4f}")
    print(f"Lower error with totalVI than ridge: {sum(t<r for a,r,t in scores.values())}/{len(scores)}")
    weighting(rows)
    return scores


if __name__ == "__main__":
    here = Path(__file__).resolve().parent
    path = here/"markers.csv"
    if path.exists():
        with path.open(encoding="utf-8",newline="") as f:
            compare(csv.DictReader(f))
    else:
        compare(json.loads((here.parent/"data"/"results.json").read_text())["markers"])
