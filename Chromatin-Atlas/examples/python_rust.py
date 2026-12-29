"""Python reads the teaching tables and calls the compiled reviews_chromatin functions."""
import argparse
import csv
import json
from pathlib import Path

try:
    import reviews_chromatin as lab
except ImportError as exc:
    raise SystemExit("Build reviews_chromatin in your active environment. See README.md under Python + Rust.") from exc

ROOT = Path(__file__).resolve().parent

IDS = [f"X{i:02}" for i in range(1, 21)]


def rows(name):
    with (ROOT / "data" / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def span(row, suffix=""):
    return row["chrom" + suffix], int(row["start" + suffix]), int(row["end" + suffix])


def calculate(selected):
    region = span(rows("region")[0])
    interval = region[1:]
    peaks = rows("peaks")

    def track(name):
        return [span(r)[1:] for r in peaks if r["track"] == name]

    q = {(r["file"], r["field"]): float(r["value"]) for r in rows("qc")}
    hic = {k: v for (file, k), v in q.items() if file == "ENCFF080DPJ"}
    r = {row["key"]: int(row["value"]) for row in rows("reported")}
    if {"X11", "X12", "X13"}.intersection(selected):
        wgbs = rows("wgbs")

        def calls(file):
            return [(row["chrom"], int(row["start"]), row["strand"], int(row["coverage"]),
                     int(row["percent"]), row["called"] == "CG")
                    for row in wgbs if row["file"] == file and row["reference"] == "CG"]

        left, right = calls("ENCFF750NZN"), calls("ENCFF610YDF")

    results = {}
    for key in selected:
        if key == "X01":
            builds = {row["id"]: row["assembly"] for row in rows("files")}
            values = lab.coordinates(interval, builds["ENCFF333TAT"], builds["ENCFF001TOL"])
        elif key == "X02":
            atac = [(*span(row)[1:], int(row["offset"])) for row in peaks if row["track"] == "ATAC-seq"]
            values = lab.summits(atac)
        elif key == "X03":
            replicates = [(q[f, "mito_reads"], q[f, "non_mito_reads"], q[f, "tss_enrichment"])
                          for f in ("ENCFF534DCE", "ENCFF128WZG", "ENCFF077FBI")]
            values = lab.accessibility(interval, track("ATAC-seq"), q["ENCFF333TAT", "frip"], replicates)
        elif key == "X04":
            values = lab.percentages([(r["v2In"], r["v2All"]), (r["multiIn"], r["multiAll"])])
        elif key == "X05":
            values = lab.null_contrasts([r["wilcox"], r["lrClusters"], r["lrPeaks"]], r["pseudo"])
        elif key == "X06":
            k4 = next(x for x in rows("sites") if x["accession"] == "P68431"
                      and x["site"] == "4" and x["label"] == "me3")
            values = lab.histone_families(int(k4["site"]), int(k4["sequencePosition"]),
                                          [row["family"] for row in rows("proteins")])
        elif key == "X07":
            sites = [(x["accession"], x["sequencePosition"], x["label"], x["level"]) for x in rows("sites")]
            values = lab.evidence_levels([r["ltp"], r["htp"], r["isd"], r["iss"]], sites)
        elif key == "X08":
            values = lab.percentages([(q[f, "nreads_in_peaks"], q[f, "nreads"])
                                      for f in ("ENCFF038DDS", "ENCFF909PMV")])
        elif key == "X09":
            values = lab.cutoffs(q["ENCFF843VHC", "N_optimal"], q["ENCFF843VHC", "N_conservative"])
        elif key == "X10":
            values = lab.track_coverage(interval, [track(name) for name in ("H3K27ac", "H3K4me3", "H3K27me3")])
        elif key == "X11":
            values = lab.strand_join(left, right)
        elif key == "X12":
            values = lab.depth_counts(left, right, [1, 5, 10])
        elif key == "X13":
            values = lab.methylation(left, right)
        elif key == "X14":
            values = lab.percentages([(r["discordant"], r["tested"]), (r["selected"], r["subset"])])
        elif key == "X15":
            values = lab.contact_yields(hic["sequenced_read_pairs"], hic["total_unique"], hic["hic_contacts"])
        elif key == "X16":
            values = lab.contact_classes(hic["intra_chromosomal"], hic["inter_chromosomal"],
                                         hic["hic_contacts"], hic["long_range_greater_than_20kb"])
        elif key == "X17":
            loops = [(span(x, "1"), span(x, "2")) for x in rows("loops")]
            values = lab.loop_overlaps(region, loops, [span(x) for x in rows("domains")])
        elif key == "X18":
            values = lab.multiway(5)
        elif key == "X19":
            values = lab.ends_per_anchor([(r["h1Loops"], r["h1Anchors"]), (r["hffLoops"], r["hffAnchors"])])
        elif key == "X20":
            values = lab.three_layers(interval, track("ATAC-seq"), track("H3K27ac"), track("H3K4me3"))
        results[key] = values
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="X01 through X20")
    ids = parser.parse_args().exercise
    if any(key not in IDS for key in ids):
        parser.error("Use exercise IDs X01 through X20")
    print(json.dumps(calculate(ids or IDS), indent=2, allow_nan=False))
