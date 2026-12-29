"""Python reads the teaching tables and calls the compiled reviews_grn functions."""
import argparse
import csv
import json
from pathlib import Path

try:
    import reviews_grn as lab
except ImportError as exc:
    raise SystemExit("Build reviews_grn in your active environment. See README.md under Python + Rust.") from exc

ROOT = Path(__file__).resolve().parent

EXERCISES = [f"E{i:02}" for i in range(1, 13)]
CHECKS = [f"O{i}" for i in range(1, 10)]


def rows(name):
    with (ROOT / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def flag(code):
    if code not in ("0", "1"):
        raise ValueError("Expected a binary flag")
    return code == "1"


def released_edges():
    return [(r["cluster"], r["source"], r["target"], int(r["prior_regions"]), flag(r["extra_prior"]))
            for r in rows("released_edges")]


def exercise(key):
    if key in ("E01", "E02", "E08"):
        obs = {r["id"]: r for r in rows("observations")}

        def fraction(name):
            return lab.percent(float(obs[name]["value"]), float(obs[name]["denominator"]))

        if key == "E01":
            return f'Motifs inside peaks {fraction("motif"):.1f}%'
        if key == "E02":
            return (f'Cut fractions {fraction("WT"):.2f}% and {fraction("D3"):.2f}% | '
                    f'HbF cells {obs["hbf"]["value"]}% | RNA {obs["hbg"]["value"]}%')
        c = rows("target_coverage")[0]
        return (f'SCENIC count ratio {fraction("brain"):.2f}% | STAT1 mapped {c["mapped"]}/{c["eligible"]} | '
                f'shortlist union {c["union_size"]}, common {c["intersection_size"]}')
    if key == "E03":
        edges = {r["id"]: (r["source"], r["target"], r["sign"]) for r in rows("circuit")}
        sign = lab.path_sign([edges[k] for k in ("R2", "R3", "R4", "R5")])
        return f"Path sign {sign:+d}"
    if key == "E04":
        kd = {r["gene"]: float(r["kd"]) for r in rows("decay")}
        a, x = lab.decay(kd["CDKN1A"], 3)
        b, y = lab.decay(kd["DDB2"], 3)
        peak = lab.peak_hour([(float(r["hour"]), float(r["mean"])) for r in rows("timecourse")])
        return (f"Half-times {a:.2f} and {b:.2f} h | at 3 h {x:.2f}% and {y:.2f}% | "
                f"CDKN1A peak {peak:g} h")
    if key == "E05":
        stages = [(r["stage"], int(r["profiles"]), int(r["donors"])) for r in rows("stages")]
        n, donors, total = lab.stage_counts(stages, "P5")
        return f"P5 {n} profiles from {donors} donors | {total} profiles overall"
    if key == "E06":
        pairs = [(r["gene"], r["partner"], float(r["cross"]), float(r["ss_gene"]),
                  float(r["ss_partner"]), float(r["r"])) for r in rows("gene_pairs")]
        predictors = [(r["source"], float(r["importance"])) for r in rows("predictors")]
        r, k, hub, degree, best, importance = lab.connectivity(pairs, predictors)
        return f"r {r:.6f} | ISG15 k {k:.4f} | hub {hub} {degree:.4f} | predictor {best} {importance:.4f}"
    if key == "E07":
        donors = [(int(r["control_gene"]), int(r["control_library"]), int(r["stim_gene"]),
                   int(r["stim_library"])) for r in rows("donor_pairs")]
        positive, n, mean, low, high = lab.paired_effect(donors)
        return f"Positive {positive}/{n} | mean {mean:.4f} | leave-one-out {low:.4f} to {high:.4f}"
    if key == "E09":
        triplet, n, pairs = lab.extra_only(released_edges(), True, False)
        return f"Complete triplet {triplet} | extra-only {n} rows across {pairs} pairs"
    if key == "E10":
        shared = [(r["source"], r["target"], float(r["CellOracle"]), flag(r["binding"]),
                   flag(r["perturbation"]), flag(r["joint"])) for r in rows("shared")]
        a, b, binding, joint = lab.benchmark(shared)

        def ap(value):
            return "undefined" if value is None else f"{value:.7f}"

        return (f"1:10 baseline {lab.percent(1, 11):.2f}% | first 25 hits {a} and {b} | "
                f"binding AP {ap(binding)} | joint AP {ap(joint)}")
    if key == "E11":
        common, total, p = lab.target_overlap(released_edges(), "Gata1", "Ery_4", "MEP_0")
        return f"Gata1 overlap {common}/{total} = {p:.2f}%"
    if key == "E12":
        positions = [(int(r["position"]), [float(r["gx"]), float(r["gy"])],
                      [float(r[k]) for k in ("dx", "dy", "control_x", "control_y", "score", "control_score")])
                     for r in rows("vectors")]
        position, score, control = lab.minimum_projection(positions)
        opposition = lab.dot([-1, 0], [1, 0])
        return (f"Unit opposition {opposition:g} | minimum at grid {position} | "
                f"score {score:.6f} | control {control:.6f}")


def walkthrough(key, source, sim):
    """Check the existing exports. The separate CellOracle workflow performs the fits."""
    def network(cap):
        return [(g["cluster"], g["retained"], [(t["gene"], t["rank"], t["weight"]) for t in g["targets"]])
                for g in sim["networks"][str(cap)]]

    if key == "O1":
        versions = (ROOT / "celloracle-versions.txt").read_text(encoding="utf-8").splitlines()
        installed = next(v.split("==")[1] for v in versions if v.startswith("celloracle=="))
        entries = [(r["name"], r["sha256"]) for r in rows("celloracle-inputs")]
        n = lab.release_manifest(sim["version"], installed, entries)
        return f"CellOracle {installed} | {n} recorded input digests"
    if key == "O2":
        groups = [(g["cluster"], g["n"], [b[2] for b in g["bins"]]) for g in source["groups"]]
        cells, genes, n = lab.count_layer(source["n"], source["genes"], groups)
        return f"{cells} cells | {genes} genes | {n} groups"
    if key == "O3":
        total, regions, extra = lab.prior_support(released_edges(), "Cebpa", "Hp")
        return f"Cebpa to Hp | {total} released links | {regions} region-supported | {extra} extra-only"
    if key == "O4":
        pcs, k, sight, maximum = lab.neighborhood(source["n"], sim["pcs"], sim["k"])
        return f"{pcs} recorded PCs | k {k} | b_sight {sight} | b_maxl {maximum}"
    if key == "O5":
        total, positive, negative = lab.ranked_targets(2000, network(2000))
        return f'{sim["tf"]} at cap 2000 | {total} links | {positive} positive | {negative} negative'
    if key == "O6":
        large = network(10000)
        common, extra = lab.cap_sensitivity(2000, network(2000), large)
        return f"Cap 2000 to 10000 | {common} targets retained | {extra} additional cluster-target pairs"
    n, total, low, high = lab.retained_grid(sim["size"], sim["grid"])
    if key == "O8":
        return f"{n}/{total} retained positions | fitted order {low:.6f} to {high:.6f}"
    lab.projection_runs(n, [len(run["vectors"]) for run in sim["runs"]])
    reports = []
    for run in sim["runs"]:
        label = f'cap {run["cap"]} steps {run["steps"]}'
        if key == "O7":
            x, y = lab.projected_lengths(run["vectors"])
            reports.append(f"{label} mean lengths {x:.6f}/{y:.6f}")
        else:
            x, y = lab.signed_grid(sim["grid"], run["vectors"])
            reports.append(f"{label} negative {x}/{y}")
    return "Model/control | " + " | ".join(reports)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="E01 through E12 or exported checks O1 through O9")
    parser.add_argument("--explore", action="store_true", help="Skip comparison with expected.txt")
    args = parser.parse_args()
    ids = args.exercise or EXERCISES
    if any(key not in EXERCISES + CHECKS for key in ids):
        parser.error("Use E01 through E12 or O1 through O9")
    if any(key in CHECKS for key in ids):
        source = json.loads((ROOT / "data/oracle.json").read_text(encoding="utf-8"))
        sim = json.loads((ROOT / "data/simulation.json").read_text(encoding="utf-8"))
    if not args.explore and any(key in EXERCISES for key in ids):
        expected = (ROOT / "expected.txt").read_text(encoding="utf-8").splitlines()
    for key in ids:
        if key in CHECKS:
            print(key, walkthrough(key, source, sim), sep="  ")
        else:
            line = key + "  " + exercise(key)
            print(line)
            if not args.explore and line not in expected:
                raise SystemExit("Results differ from expected.txt. Use --explore for changed inputs.")
