"""Work through the exported public summaries using only Python's standard library."""
import csv
import math
from pathlib import Path

DIR = Path(__file__).resolve().parent


def read(name):
    with (DIR / name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def align(keys, metadata):
    index = {row["group"]: row for row in metadata}
    if len(index) != len(metadata) or len(set(keys)) != len(keys) or set(keys) != set(index):
        raise ValueError("Resolve missing or duplicate labels")
    return [index[k] for k in keys]


def harmonize(names):
    out = ["ACKR3" if k == "CXCR7" else k for k in names]
    if len(set(out)) != len(out):
        raise ValueError("Resolve overlapping gene names before counting")
    return out


def main():
    # E02–E04. Reverse the metadata order, realign, then use disjoint categories.
    sender, target = align(["Fibroblast", "Malignant"], read("primary.csv")[::-1])
    print("TGFB2 detection %.2f%%" % (100 * int(sender["TGFB2"]) / int(sender["cells"])))
    both = int(target["both"])
    just_one = int(target["TGFBR1"]) + int(target["TGFBR2"]) - 2 * both
    print("Exactly one receptor", just_one)
    print("Alias", harmonize(["CXCR7"])[0])

    # E05 and E07. These constants illustrate arithmetic, not a package fit.
    print("Geometric mean %.1f" % math.sqrt(4 * 9))
    print("Hill term %.6f" % (.25 / (.25 + .5)))

    # E08–E10. The table contains only positive stored scores in the saved objects.
    skin = read("skin.csv")
    for condition in ("LS", "NL"):
        positive = [r for r in skin if r["run"] == condition and float(r["score"]) > 0]
        strict = [r for r in positive if float(r["p"]) < .05]
        inclusive = sum(float(r["p"]) <= .05 for r in positive)
        edge = [r for r in strict if r["sender"] == "APOE+ FIB" and r["receiver"] == "LC"]
        print("%s retained %d inclusive %d route %d weight %.7f" %
              (condition, len(strict), inclusive, len(edge), sum(float(r["score"]) for r in edge)))

    # E11–E14. Reintegrate the stored precision-recall turning points.
    curve = read("tgfb2.csv")
    aupr = sum((float(b["recall"]) - float(a["recall"])) *
               (float(a["precision"]) + float(b["precision"])) / 2 for a, b in zip(curve, curve[1:]))
    # At the final threshold every evaluation row is selected.
    prevalence = float(curve[-1]["precision"])
    print("TGFB2 AUPR %.6f corrected %.6f" % (aupr, aupr - prevalence))

    # E15. Eligibility must hold in both cell groups and both tissues.
    minima = [min(int(v) for v in row.values()) for row in read("pairs.csv")]
    print("Pairs above 0 5 10 20", *(sum(m > k for m in minima) for k in (0, 5, 10, 20)))


if __name__ == "__main__":
    main()
