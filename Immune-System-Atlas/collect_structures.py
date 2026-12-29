"""Refresh or verify the two educational backbone traces, separately from the offline build."""

import argparse
import json
import math
from pathlib import Path
from urllib.request import urlopen

OUT = Path(__file__).parent / "data" / "structures.json"
CHAINS = {
    "1FDL": {"L": "Fab light chain", "H": "Fab heavy chain", "Y": "Lysozyme"},
    "1AO7": {"A": "HLA-A2 heavy chain", "B": "Beta-2 microglobulin",
             "C": "Displayed peptide", "D": "T receptor alpha", "E": "T receptor beta"},
}


def collect(code, labels):
    url = f"https://files.rcsb.org/download/{code}.pdb"
    with urlopen(url, timeout=30) as response:
        lines = response.read().decode("ascii").splitlines()
    resolution = next(float(s.split()[3]) for s in lines if s.startswith("REMARK   2 RESOLUTION."))
    chains = []
    for key, label in labels.items():
        missing = [s[21:27].strip() for s in lines
                   if s.startswith("REMARK 465 ") and s[19:20] == key and s[21:26].strip().isdigit()]
        segments = []
        seen = set()
        for s in lines:
            if not (s.startswith("ATOM  ") and s[12:16].strip() == "CA" and s[21] == key):
                continue
            identity = s[22:27].strip()
            if identity in seen or s[16] not in " A":
                continue
            seen.add(identity)
            point = [round(float(s[i:i+8]), 2) for i in (30, 38, 46)]
            # Break traces at gaps in the model, even across consecutive author numbers.
            if not segments or math.dist(segments[-1]["points"][-1], point) > 4.5:
                segments.append({"first": identity, "points": []})
            segments[-1]["points"].append(point)
            segments[-1]["last"] = identity
        if not seen:
            raise ValueError(f"Missing coordinate chain {code} {key}")
        chains.append({"key": key, "label": label, "count": len(seen),
                       "missing": missing, "segments": segments})
    return {"code": code, "resolution": resolution, "url": url, "chains": chains}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    data = [collect(code, labels) for code, labels in CHAINS.items()]
    for record in data:
        print(record["code"], [(c["key"], c["count"], len(c["missing"])) for c in record["chains"]])
    if args.check:
        if data != json.loads(OUT.read_text(encoding="utf-8")):
            raise SystemExit("The deposited traces have changed. Inspect before refreshing.")
    else:
        OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
