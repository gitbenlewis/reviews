"""Compile the local CLI, pass the teaching CSV on stdin and check its response."""
import csv
import io
import math
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
source = (HERE.parent / "data/teaching.csv").read_text(encoding="utf-8")
with tempfile.TemporaryDirectory(dir=HERE) as work:
    exe = Path(work, "project")
    subprocess.run(["rustc", "--edition=2021", HERE / "project.rs", "-o", exe], check=True)
    answer = subprocess.run([exe], input=source, text=True, capture_output=True, check=True).stdout
rows = list(csv.DictReader(io.StringIO(source)))
result = list(csv.DictReader(io.StringIO(answer)))
for row, obs in zip(rows, result, strict=True):
    if row["id"] != obs["id"]:
        raise ValueError("Sample order changed")
    a, b, c = (float(row[k]) for k in "ABC")
    for k, expected in zip(("score", "pc1", "pc2"), (a-b+2*c, (a-b)/math.sqrt(2), c-4)):
        if not math.isclose(float(obs[k]), expected, abs_tol=1e-10):
            raise ValueError(f"{obs['id']} failed the {k} check")
print(answer, end="")
