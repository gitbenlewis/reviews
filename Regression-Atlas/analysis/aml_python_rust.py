"""Read fictional participant rows in Python. Fit the models inside a Rust library."""
import argparse
import csv
import ctypes as ct
from math import exp
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "data/inputs/aml/models.csv"
LIB = {"darwin": "libaml_models.dylib", "win32": "aml_models.dll"}.get(sys.platform, "libaml_models.so")
TARGET = Path(os.environ.get("CARGO_TARGET_DIR", ROOT / "analysis/aml_rust/target"))


class Estimate(ct.Structure):
    # Field order and alignment match #[repr(C)] in aml_rust/src/lib.rs.
    _fields_ = [("status", ct.c_int32), ("age_beta", ct.c_double), ("age_se", ct.c_double),
                ("arm_beta", ct.c_double), ("arm_se", ct.c_double)]


def fit(library, records, endpoint):
    binary = endpoint in ("RESP", "CR")
    fields = [endpoint] if binary else [endpoint + "_days", endpoint + "_event"]
    columns = ["age", "experimental", *fields]
    row = ct.c_double * len(columns)
    matrix = (row * len(records))(*(row(*(float(r[key]) for key in columns)) for r in records))
    # The array owns all the doubles until the call returns. Rust only borrows them.
    function = library.aml_logistic if binary else library.aml_cox
    function.argtypes = (ct.POINTER(row), ct.c_size_t)
    function.restype = Estimate
    value = function(matrix, len(matrix))
    if value.status:
        raise ValueError(f"Check {endpoint} values, variation and convergence")
    return value


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path, nargs="?", default=INPUT)
    parser.add_argument("--library", type=Path, default=TARGET / "debug" / LIB)
    args = parser.parse_args()
    if not args.library.is_file():
        parser.error("First run cargo build --offline --locked --manifest-path analysis/aml_rust/Cargo.toml")
    library = ct.CDLL(str(args.library.resolve()))
    with args.input.open(encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames != "id age experimental RESP CR OS_days OS_event EFS_days EFS_event".split():
            raise ValueError("Expected the compact LUMEN-301 column order")
        records = list(reader)
    if any(None in r or None in r.values() for r in records):
        raise ValueError("Expected one ID and eight numeric fields")
    if any(not r["id"] for r in records) or len({r["id"] for r in records}) != len(records):
        raise ValueError("Missing or repeated participant ID")
    results = {code: fit(library, records, code) for code in ("RESP", "CR", "OS", "EFS")}
    writer = csv.writer(sys.stdout, lineterminator="\n")
    writer.writerow(["endpoint", "term", "beta", "se", "ratio", "lower", "upper"])
    for code, value in results.items():
        for term, b, se in (("age10", value.age_beta, value.age_se),
                            ("experimental", value.arm_beta, value.arm_se)):
            half = 1.95996398454 * se
            values = [b, se, exp(b), exp(b - half), exp(b + half)]
            writer.writerow([code, term, *(f"{v:.9f}" for v in values)])


if __name__ == "__main__":
    main()
