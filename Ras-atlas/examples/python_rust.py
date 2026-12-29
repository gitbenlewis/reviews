"""Python selects the synthetic RAS observations. Rust calculates each measurement."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_ras as lab
except ImportError as exc:
    raise SystemExit("Build reviews_ras in your active environment. See README.md under Python + Rust.") from exc

DATA = Path(__file__).resolve().parents[1] / "data" / "examples"


def read(name):
    with (DATA / f"{name}.csv").open(encoding="utf-8", newline="") as handle:
        rows = list(csv.DictReader(handle))
    if not rows or any(r["origin"] != "synthetic" for r in rows):
        raise ValueError(f"Expected synthetic data in {name}")
    return rows


def report(exercise, item, metric, value):
    print(exercise, item, metric, f"{value:.6f}" if isinstance(value, float) else value, sep="\t")


def solve(ids):
    print("synthetic_lab", "item", "metric", "value", sep="\t")
    if "r-ex-variants" in ids:
        for r in read("variants"):
            key = f"{r['transcript']}:c.{r['position']}{r['reference']}>{r['alternate']}"
            protein = lab.annotate(int(r["position"]), r["codon"], r["reference"], r["alternate"])
            report("variants", key, r["gene"], protein)
    if "r-ex-mixtures" in ids:
        for r in read("mixtures"):
            vaf, estimate, flag = lab.mixture(int(r["alternate_reads"]), int(r["total_reads"]),
                                              float(r["purity"]), int(r["tumor_copies"]), int(r["mutant_copies"]))
            report("mixtures", r["scenario"], "vaf", vaf)
            report("mixtures", r["scenario"], "ccf_check" if flag else "ccf", estimate)
    if "r-ex-clones" in ids:
        for r in read("clones"):
            lo, hi = lab.overlap(float(r["fraction_a"]), float(r["fraction_b"]))
            report("clones", r["specimen"], "overlap_min", lo)
            report("clones", r["specimen"], "overlap_max", hi)
    if "r-ex-dependencies" in ids:
        models = [(r["lineage"], r["kras_group"], float(r["kras_gene_effect"])) for r in read("dependencies")]
        for lineage, hot, reference, difference in lab.dependencies(models):
            report("dependencies", lineage, "hotspot_n", hot)
            report("dependencies", lineage, "reference_n", reference)
            report("dependencies", lineage, "mean_difference", difference)
    if "r-ex-screen" in ids:
        rows = read("screen")
        guides = [(r["target"], int(r["start_reads"]), int(r["end_reads"])) for r in rows]
        for r, change in zip(rows, lab.screen(guides), strict=True):
            report("screen", r["guide"], "adjusted_log2_ratio", change)
    if "r-ex-rna" in ids:
        for r in read("rna"):
            change = lab.rna(int(r["before_reads"]), int(r["before_library"]),
                             int(r["after_reads"]), int(r["after_library"]))
            report("rna", r["pair"] + "_" + r["gene"], "log2_ratio", change)
    if "r-ex-phospho" in ids:
        signals = [(r["hour"], float(r["phospho_signal"]), float(r["protein_signal"])) for r in read("phospho")]
        for (hour, _, _), relative in zip(signals, lab.phospho(signals), strict=True):
            report("phospho", hour, "relative_to_baseline", relative)
    if "r-ex-cells" in ids:
        cells = [(r["donor"], int(r["dusp6_counts"]), int(r["total_counts"]))
                 for r in read("cells") if r["cell_type"] == "epithelial"]
        for donor, cpm in lab.donor_rates(cells):
            report("cells", donor, "counts_per_million", cpm)
    if "r-ex-plasma" in ids:
        draws = [(r["draw"], int(r["mutant_molecules"]), int(r["informative_molecules"])) for r in read("plasma")]
        for (name, _, _), (observed, zero) in zip(draws, lab.plasma(draws), strict=True):
            report("plasma", name, "observed_fraction", observed)
            report("plasma", name, "p_zero_if_unchanged", zero)


if __name__ == "__main__":
    exercises = ["r-ex-variants", "r-ex-mixtures", "r-ex-clones", "r-ex-dependencies", "r-ex-screen", "r-ex-rna", "r-ex-phospho", "r-ex-cells", "r-ex-plasma"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="Choose from " + ", ".join(exercises))
    ids = parser.parse_args().exercise
    if any(item not in exercises for item in ids):
        parser.error("Choose from " + ", ".join(exercises))
    solve(ids or exercises)
