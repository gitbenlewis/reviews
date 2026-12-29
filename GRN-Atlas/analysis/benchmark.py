"""Calculate reference agreement on K562 lists from Zenodo record 20704929."""
import argparse
import csv
import io
import json
import math
from pathlib import Path
import zipfile

INPUTS = {"CellOracle": "K562_human_filtered_out_E7.5_rep1_final_GRN.csv",
          "SCENIC+": "scenic_plus_inferred_grn_K562_K562_human_filtered.tsv"}


def read_predictions(path, method):
    names = ("source", "target", "coef_mean") if method == "CellOracle" else ("Source", "Target", "Score")
    ranks = {}
    rows, loops = 0, 0
    with path.open() as f:
        for rec in csv.DictReader(f, delimiter="," if method == "CellOracle" else "\t"):
            a, b, raw = (rec[k] for k in names)
            rows += 1
            score = abs(float(raw))
            if not a or not b or not math.isfinite(score):
                raise ValueError("Invalid candidate")
            if a == b:
                loops += 1
                continue
            ranks[a, b] = max(ranks.get((a, b), 0.0), score)
    return ranks, dict(rows=rows, loops=loops, duplicates=rows - loops - len(ranks), unique=len(ranks))


def reference(path):
    with zipfile.ZipFile(path) as z:
        member = next(k for k in z.namelist() if k.endswith("/filtered_RN117_K562.tsv"))
        rows = csv.DictReader(io.TextIOWrapper(z.open(member)), delimiter="\t")
        return {(r["Source"], r["Target"]) for r in rows if r["Source"] != r["Target"]}


def summarize(scores, refs, subset):
    pairs = sorted(subset, key=lambda k: (-scores[k], k))
    hits, area, group = [0] * len(refs), [0.0] * len(refs), [0] * len(refs)
    head = []
    for i, pair in enumerate(pairs, 1):
        present = [int(pair in r) for r in refs]
        for j, flag in enumerate(present):
            hits[j] += flag
            group[j] += flag
        if i == len(pairs) or scores[pair] != scores[pairs[i]]:
            for j, new in enumerate(group):
                area[j] += hits[j] / i * new
                group[j] = 0
        if i <= 100:
            head.append([*pair, scores[pair], *present])
    return dict(n=len(pairs), hits=hits,
                ap=[round(a/n, 7) if n else None for a, n in zip(area, hits)], head=head)


def extract(folder):
    refs = [reference(folder / (s+".zip")) for s in
            ("GROUND.TRUTHS", "GROUND.TRUTHS.KO", "GROUND.TRUTHS.INETRSECTION")]
    if refs[0] & refs[1] != refs[2]:
        raise ValueError("Review reference intersection")
    methods, scores = {}, {}
    for m, file in INPUTS.items():
        scores[m], methods[m] = read_predictions(folder / file, m)
    common = scores["CellOracle"].keys() & scores["SCENIC+"].keys()
    for method, s in scores.items():
        methods[method].update(full=summarize(s, refs, s), shared=summarize(s, refs, common))
    # Keep both scores in the same order to support re-ranking and auditing the restricted comparison.
    paired = [[*k, scores["CellOracle"][k], scores["SCENIC+"][k], *[int(k in r) for r in refs]]
              for k in sorted(common)]
    return dict(referenceSizes=[len(r) for r in refs], methods=methods, paired=paired, refs=[24, 25, 26])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path)
    parser.add_argument("out", type=Path)
    args = parser.parse_args()
    args.out.write_text(json.dumps(extract(args.files), separators=(",", ":"), allow_nan=False) + "\n")
