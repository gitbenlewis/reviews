"""Shared paths and deterministic, finite result tables for the atlas analyses."""
from pathlib import Path
import os
import json

BASE = Path(__file__).resolve().parents[1]
DATA = BASE / "data"
INPUT = DATA / "inputs"
SPLIT = DATA / "splits"
PRED = DATA / "predictions"
CACHE = Path(os.environ.get("REGRESSION_CACHE", BASE / ".cache"))


def save(name, data):
    path = DATA / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2,
                               default=lambda x: x.tolist()) + "\n", encoding="utf-8")


def table(path, frame):
    path.parent.mkdir(parents=True, exist_ok=True)
    frame.to_csv(path, index=False, float_format="%.15g", lineterminator="\n")
