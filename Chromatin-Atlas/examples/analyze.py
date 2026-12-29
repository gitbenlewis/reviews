"""Reproduce the atlas exercises from the accompanying CSVs. Python 3.10+, standard library."""

import csv
import json
import sys
from pathlib import Path
from statistics import mean


def calculate(directory):
    def read(name):
        with (directory / f"{name}.csv").open(encoding="utf-8", newline="") as f:
            return list(csv.DictReader(f))

    region = read("region")[0]
    start, end = int(region["start"]), int(region["end"])
    size = end - start
    build = {r["id"]: r["assembly"] for r in read("files")}
    peaks = read("peaks")
    atac = [r for r in peaks if r["track"] == "ATAC-seq"]
    first = [int(r["start"]) + int(r["offset"]) for r in atac
             if (r["start"], r["end"]) == (atac[0]["start"], atac[0]["end"]) and int(r["offset"]) >= 0]

    # Explicit base sets are convenient for this small 80 kb window only.
    def covered(track):
        return {p for row in peaks if row["track"] == track
                for p in range(max(start, int(row["start"])), min(end, int(row["end"])))}

    a, b, c, d = map(covered, ("ATAC-seq", "H3K27ac", "H3K4me3", "H3K27me3"))
    qc = {(r["file"], r["field"]): float(r["value"]) for r in read("qc")}
    bam = ["ENCFF534DCE", "ENCFF128WZG", "ENCFF077FBI"]
    mito = [100 * qc[f, "mito_reads"] / (qc[f, "mito_reads"] + qc[f, "non_mito_reads"]) for f in bam]
    tss = [qc[f, "tss_enrichment"] for f in bam]
    r = {x["key"]: int(x["value"]) for x in read("reported")}
    nulls = sorted([r["wilcox"], r["lrClusters"], r["lrPeaks"]])
    proteins, cells = read("proteins"), read("sites")
    k4 = next(x for x in cells if x["accession"] == "P68431" and x["site"] == "4" and x["label"] == "me3")
    families = [sum(x["family"] == f for x in proteins) for f in ("H1", "H2A", "H2B", "H3", "H4")]
    direct = r["ltp"] + r["htp"]
    retrieved = direct + r["isd"]
    article = retrieved + r["iss"]
    # Sensitivity check only. CL1b marks additional inferences in the paper.
    narrower = {
        "meX (K)": {"me (K)", "me2", "me3"},
        "meX (R)": {"Nω-me", "sym/asym me2", "sym me2", "asym me2"},
        "sym/asym me2": {"sym me2", "asym me2"},
    }
    labels = {}
    for x in cells:
        if x["level"] != "1b":
            labels.setdefault((x["accession"], x["sequencePosition"]), set()).add(x["label"])
    flagged = sum(1 for states in labels.values() for label in states & narrower.keys()
                  if states & narrower[label])
    optimal, conservative = (qc["ENCFF843VHC", k] for k in ("N_optimal", "N_conservative"))

    # The key keeps the two cytosines of a CpG dyad distinct.
    calls = read("wgbs")

    def cg(file, depth=1, exact=False):
        return {(x["chrom"], x["start"], x["strand"]): (int(x["coverage"]), int(x["percent"]))
                for x in calls if x["file"] == file and x["reference"] == "CG"
                and int(x["coverage"]) >= depth and (not exact or x["called"] == "CG")}

    def join(depth=1, exact=False):
        return cg("ENCFF750NZN", depth, exact), cg("ENCFF610YDF", depth, exact)

    left, right = join()
    common = left.keys() & right.keys()

    def count_shared(depth=1, exact=False):
        x, y = join(depth, exact)
        return len(x.keys() & y.keys())

    def weighted(x):
        return sum(x[k][0] * x[k][1] for k in common) / sum(x[k][0] for k in common)

    h = {key: v for (file, key), v in qc.items() if file == "ENCFF080DPJ"}
    cis, trans = h["intra_chromosomal"], h["inter_chromosomal"]
    pairs, unique, contacts = h["sequenced_read_pairs"], h["total_unique"], h["hic_contacts"]
    long_cis = h["long_range_greater_than_20kb"]

    def overlaps(row, suffix=""):
        return (row["chrom" + suffix] == region["chrom"] and int(row["start" + suffix]) < end
                and int(row["end" + suffix]) > start)

    flags = [[overlaps(x, "1"), overlaps(x, "2")] for x in read("loops")]
    return {
        "X01": [size, start + 1, end, int(build["ENCFF333TAT"] == build["ENCFF001TOL"])],
        "X02": sorted(first),
        "X03": [len(atac), len({(x["start"], x["end"]) for x in atac}), len(a), 100 * len(a) / size,
                100 * qc["ENCFF333TAT", "frip"], *mito, tss.index(max(tss)) + 1, max(tss)],
        "X04": [100 * r["v2In"] / r["v2All"], 100 * r["multiIn"] / r["multiAll"]],
        "X05": [*nulls, max(nulls) - min(nulls), r["pseudo"]],
        "X06": [int(k4["site"]), int(k4["sequencePosition"]), *families, sum(families)],
        "X07": [direct, retrieved, article, len(cells), len(cells) - article, flagged, len(cells) - flagged],
        "X08": [100 * qc[f, "nreads_in_peaks"] / qc[f, "nreads"] for f in ("ENCFF038DDS", "ENCFF909PMV")],
        "X09": [optimal, conservative, optimal - conservative],
        "X10": [100 * len(x) / size for x in (b, c, d)],
        "X11": [len(left), len(right), len(common), len(left.keys() | right.keys()), count_shared(exact=True)],
        "X12": [count_shared(x) for x in (1, 5, 10)],
        "X13": [mean(x[k][1] for k in common) for x in (left, right)] + [weighted(left), weighted(right)],
        "X14": [100 * r["discordant"] / r["tested"], 100 * r["selected"] / r["subset"]],
        "X15": [pairs, unique, contacts, 100 * contacts / pairs, 100 * contacts / unique],
        "X16": [cis, trans, cis + trans, 100 * cis / contacts, long_cis, 100 * long_cis / cis],
        "X17": [sum(map(any, flags)), sum(map(all, flags)), sum(overlaps(x) for x in read("domains"))],
        "X18": [k * (k - 1) // 2 for k in range(2, 6)] + [5 - 1],
        "X19": [2 * r["h1Loops"] / r["h1Anchors"], 2 * r["hffLoops"] / r["hffAnchors"]],
        "X20": [len(a), len(a & b), 100 * len(a & b) / len(a), len(a & b & c)],
    }


if __name__ == "__main__":
    results = calculate(Path(__file__).resolve().parent / "data")
    if len(sys.argv) > 1:
        results = {name: results[name] for name in sys.argv[1:]}
    print(json.dumps(results, indent=2, allow_nan=False))
