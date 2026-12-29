"""Python reads the teaching tables and calls the compiled reviews_trajectory functions."""
import argparse
import csv
from pathlib import Path

try:
    import reviews_trajectory as lab
except ImportError as exc:
    raise SystemExit("Build reviews_trajectory in your active environment. See README.md under Python + Rust.") from exc

ROOT = Path(__file__).resolve().parent

IDS = [f"E{i:02}" for i in range(1, 17)]


def rows(name):
    with (ROOT / "data" / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
        return list(csv.DictReader(stream))


def emit(name, *values):
    print(name, *(f"{v:.6f}" for v in values))


def solve(selected):
    for key in IDS:
        if selected and key not in selected:
            continue
        if key in ("E01", "E02"):
            counts = [(r["annotation"], int(r["full"]), int(r["shared"])) for r in rows("cohorts")]
            removed, full, shared = lab.cohort_change(counts)
            if key == "E01":
                emit("E01_removed", removed)
            else:
                emit("E02_delta", full, shared)
                counts = [(int(r["spliced"]), int(r["unspliced"])) for r in rows("molecules")]
                emit("E02_unspliced", *lab.unspliced_fraction(counts))
        elif key == "E03":
            cells = [(int(r["cell"]), float(r["dpt_low"]), float(r["dpt_beta"])) for r in rows("pancreas")]
            emit("E03_roots", *lab.root_cells(cells))
        elif key in ("E04", "E11"):
            if selected:
                print(lab.discussion(key, (ROOT / "exercises.md").read_text(encoding="utf-8")))
        elif key == "E05":
            emit("E05_derivative", lab.derivative(4, 6, 2, 1))
        elif key == "E06":
            lab.check_masks({r["gene"]: r["mask"] for r in rows("velocity_genes")})
        elif key == "E07":
            emit("E07_row", *lab.transition_row([float(r["mass"]) for r in rows("first_row")]))
        elif key == "E08":
            a, b, c, d = lab.stopping_rules(0.6, 0.4, 0.5)
            emit("E08_continue", a, b)
            emit("E08_rescale", c, d)
        elif key == "E09":
            emit("E09_entropy", *lab.entropy([0.25] * 4))
        elif key == "E10":
            tests = [float(r["positionP"]) if r["positionP"] else None for r in rows("gene_tests")]
            emit("E10_missing_tests", lab.missing_tests(tests))
        elif key == "E12":
            emit("E12_conditional", lab.largest_conditional([float(r["mass"]) for r in rows("coupling_row")]))
        elif key == "E13":
            series = rows("transport")
            for model in ("mixture", "balanced", "diffuse", "growth"):
                states = [(int(r["n175"]), float(r[model])) for r in series]
                emit("E13_" + model, lab.total_variation(states))
        elif key == "E14":
            audit = {r["metric"]: int(r["value"]) for r in rows("recovery")}
            emit("E14_recovery", *lab.recovery(audit["assignedEarly"], audit["earlyCells"],
                                               audit["both"], audit["earlyClones"]))
        elif key == "E15":
            clones = rows("clones")
            for model in ("pred", "base", "pool"):
                families = [([int(r["later_" + g]) for g in "MNOU"],
                             [float(r[model + "_" + g]) for g in "MNOU"]) for r in clones]
                emit("E15_" + model, lab.family_loss(families))
        elif key == "E16":
            cycle = rows("cycle")
            for field in ("prediction", "baseline"):
                pairs = [(float(r["reference"]), float(r[field])) for r in cycle]
                emit("E16_" + field, lab.circular_error(pairs))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("exercise", nargs="*", help="E01 through E16")
    ids = parser.parse_args().exercise
    if any(key not in IDS for key in ids):
        parser.error("Use exercise IDs E01 through E16")
    solve(ids)
