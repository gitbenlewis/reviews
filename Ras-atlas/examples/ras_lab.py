"""Nine small numerical examples, all synthetic. See README.md for assumptions."""

import csv
from math import log2
from pathlib import Path
from statistics import mean, median

DATA = Path(__file__).resolve().parents[1] / "data" / "examples"


def read(table):
    with (DATA / f"{table}.csv").open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f))
    if not rows or any(row["origin"] != "synthetic" for row in rows):
        raise ValueError(f"Expected synthetic data in {table}")
    return rows


def report(lab, item, metric, value):
    print(lab, item, metric, f"{value:.6f}" if isinstance(value, float) else value, sep="\t")


def annotate(row):
    # This lookup is deliberately limited to the codons in the example.
    code = {"GGT": "Gly", "TGT": "Cys", "GAT": "Asp",
            "CAA": "Gln", "CAG": "Gln", "CGA": "Arg", "CGG": "Arg"}
    codon = row["codon"]
    index, offset = divmod(int(row["position"]) - 1, 3)
    if codon[offset] != row["reference"]:
        raise ValueError("Coding base disagrees with the supplied reference codon")
    changed = codon[:offset] + row["alternate"] + codon[offset + 1:]
    return f"p.({code[codon]}{index + 1}{code[changed]})"


def cell_fraction(vaf, purity, tumor_copies, mutant_copies):
    # Uniform copy state, diploid normal cells, mutant copies per carrier cell.
    average_copies = purity * tumor_copies + 2 * (1 - purity)
    return vaf * average_copies / (purity * mutant_copies)


def main():
    print("synthetic_lab", "item", "metric", "value", sep="\t")
    for r in read("variants"):
        key = f"{r['transcript']}:c.{r['position']}{r['reference']}>{r['alternate']}"
        report("variants", key, r["gene"], annotate(r))

    for r in read("mixtures"):
        vaf = int(r["alternate_reads"]) / int(r["total_reads"])
        estimate = cell_fraction(vaf, float(r["purity"]), int(r["tumor_copies"]), int(r["mutant_copies"]))
        report("mixtures", r["scenario"], "vaf", vaf)
        report("mixtures", r["scenario"], "ccf_check" if estimate > 1 else "ccf", estimate)

    for r in read("clones"):
        a, b = float(r["fraction_a"]), float(r["fraction_b"])
        report("clones", r["specimen"], "overlap_min", max(0., a + b - 1))
        report("clones", r["specimen"], "overlap_max", min(a, b))

    models = read("dependencies")
    for lineage in ["pooled", *sorted({r["lineage"] for r in models})]:
        group = [r for r in models if lineage == "pooled" or r["lineage"] == lineage]
        effects = {}
        for label in ("hotspot", "reference"):
            values = [float(r["kras_gene_effect"]) for r in group if r["kras_group"] == label]
            report("dependencies", lineage, label + "_n", len(values))
            effects[label] = mean(values)
        report("dependencies", lineage, "mean_difference", effects["hotspot"] - effects["reference"])

    # The screen uses one model with positive counts at both times.
    guides = read("screen")
    fold = [log2(int(r["end_reads"]) / int(r["start_reads"])) for r in guides]
    center = median(x for r, x in zip(guides, fold) if r["target"] == "control")
    for r, x in zip(guides, fold):
        report("screen", r["guide"], "adjusted_log2_ratio", x - center)

    for r in read("rna"):
        before = int(r["before_reads"]) / int(r["before_library"])
        after = int(r["after_reads"]) / int(r["after_library"])
        report("rna", r["pair"] + "_" + r["gene"], "log2_ratio", log2(after / before))

    signals = read("phospho")
    ratios = {r["hour"]: float(r["phospho_signal"]) / float(r["protein_signal"]) for r in signals}
    for hour, ratio in ratios.items():
        report("phospho", hour, "relative_to_baseline", ratio / ratios["0"])

    cells = [r for r in read("cells") if r["cell_type"] == "epithelial"]
    per_donor = []
    for donor in [*sorted({r["donor"] for r in cells}), "pooled"]:
        subset = [r for r in cells if donor == "pooled" or r["donor"] == donor]
        cpm = 1e6 * sum(int(r["dusp6_counts"]) for r in subset) / sum(int(r["total_counts"]) for r in subset)
        report("cells", donor, "counts_per_million", cpm)
        if donor != "pooled":
            per_donor.append(cpm)
    report("cells", "equal_donor_weight", "counts_per_million", mean(per_donor))

    draws = read("plasma")
    fractions = {r["draw"]: int(r["mutant_molecules"]) / int(r["informative_molecules"]) for r in draws}
    for r in draws:
        report("plasma", r["draw"], "observed_fraction", fractions[r["draw"]])
        # Hold the underlying fraction at the baseline estimate for this thought experiment.
        p_zero = (1 - fractions["baseline"]) ** int(r["informative_molecules"])
        report("plasma", r["draw"], "p_zero_if_unchanged", p_zero)


if __name__ == "__main__":
    main()
