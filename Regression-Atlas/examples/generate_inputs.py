"""Recreate the shared exercise inputs without downloading data or fitting forecasts."""

import argparse
import csv
from pathlib import Path
from random import Random


def write(folder, name, header, rows):
    with (folder / f"{name}.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(header.split())
        writer.writerows(rows)


def fixed_tables(folder):
    write(folder, "line", "x y", [(1, 2), (2, 2), (3, 5)])
    categories = []
    for label, intercept, slope in [("A", 2, 3), ("B", 4, 4)]:
        for x, error in enumerate([1, -1, -1, 1], 1):
            categories.append(("train", label, x, intercept + slope * x + error))
    categories += [("train", "C", 1, 5), ("train", "D", 4, 11),
                   ("test", "A", 3, 11), ("test", "B", 3, 16), ("test", "E", 3, 9)]
    write(folder, "categories", "split level x y", categories)
    write(folder, "odds", "high x events trials",
          [(0, 0, 1, 10), (0, 1, 2, 11), (1, 0, 5, 10), (1, 1, 6, 9)])
    write(folder, "exposure", "x weeks count", [(0, 10, 4), (1, 10, 11), (0, 20, 11), (1, 20, 19)])
    write(folder, "bias", "draw fixed moderate unstable",
          [(1, 8, 8, 6), (2, 8, 8, 14), (3, 8, 10, 6), (4, 8, 10, 14)])

    visits = [("A", 1, "past", 15)]
    visits += [("B", i, "past", 14 if i % 2 else 16) for i in range(1, 17)]
    visits += [("A", 2, "later", 12), ("A", 3, "later", 14),
               ("A", 4, "later", 12), ("B", 17, "later", 13),
               ("C", 1, "new", 13), ("D", 1, "new", 9)]
    write(folder, "visits", "person visit split y", visits)
    write(folder, "events", "id entry time event x", [
        ("A", 0, 3, 1, 1), ("B", 0, 3, 1, 0), ("C", 0, 3, 0, 0),
        ("D", 0, 5, 1, 1), ("E", 0, 6, 0, 1), ("F", 0, 7, 1, 0),
        ("G", 0, 9, 1, 0), ("H", 0, 10, 0, 1), ("I", 4, 8, 1, 1),
        ("J", 6, 10, 0, 0),
    ])
    scores = []
    for p, east, west in [(0.1, 1, 0), (0.3, 3, 0), (0.7, 3, 4), (0.9, 4, 5)]:
        for site, positives in [("East", east), ("West", west)]:
            for i in range(5):
                scores.append((f"R{len(scores) + 1:02d}", site, p, int(i < positives)))
    write(folder, "probability", "id site p y", scores)


def simulated_tables(folder):
    rng = Random(2905)
    curve = []
    for draw in range(1, 121):
        for i in range(-7, 8):
            x = i / 7
            truth = 2 + x + 3 * x ** 2
            curve.append((draw, x, truth, rng.gauss(truth, 1), rng.gauss(truth, 1)))
    write(folder, "curve", "draw x truth train_y test_y", curve)

    rng = Random(2906)
    components = []
    for split, levels in [("train", [-3, -2, -1, 1, 2, 3]), ("test", [-1.5, 1.5])]:
        for u in levels:
            for v in [-0.2, 0.2]:
                components.append((len(components) + 1, split, u + v, u - v, 10 * v + rng.gauss(0, 0.1)))
    write(folder, "components", "id split x1 x2 y", components)

    rng = Random(2907)
    genes = []
    for i in range(36):
        row = [f"S{i + 1:02d}", i % 4 + 1, rng.gauss(0, 1)]
        for block in range(20):
            common = rng.gauss(0, 1)
            row += [0.8 * common + 0.6 * rng.gauss(0, 1) for _ in range(5)]
        genes.append(row)
    names = " ".join(f"g{i:03d}" for i in range(1, 101))
    write(folder, "genes", f"id fold y {names}", genes)

    rng = Random(2909)
    visits = []
    for i in range(12):
        subject = rng.gauss(0, 1)
        shift = rng.gauss(0, 1)
        for visit in range(1, 4):
            x1 = subject + rng.gauss(0, 0.25)
            x2 = x1 + rng.gauss(0, 0.3)
            x3 = rng.gauss(0, 1)
            y = 5 + 2 * x1 + shift + rng.gauss(0, 0.5)
            visits.append((f"P{i + 1:02d}", visit, i % 4 + 1, (i + visit) % 3 + 1, x1, x2, x3, y))
    write(folder, "folds", "person visit fold row_fold x1 x2 x3 y", visits)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="new folder for generated CSV files")
    parser.add_argument("--bike", type=Path, default=Path(__file__).parent / "inputs" / "bike.csv",
                        help="optional path to the atlas data/predictions/bike.csv")
    args = parser.parse_args()
    fields = "date split actual seasonal ols ridge boost"
    with args.bike.open(encoding="utf-8", newline="") as source:
        rows = [[row[k] for k in fields.split()] for row in csv.DictReader(source)]
    args.folder.mkdir(parents=True)
    write(args.folder, "bike", fields, rows)
    fixed_tables(args.folder)
    simulated_tables(args.folder)
