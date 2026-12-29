"""Build the offline atlas and its two deterministic, allowlisted downloads."""
import argparse
from base64 import b64encode
import csv
from io import BytesIO, StringIO
import json
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent / "scripts"))
import atlas_examples

DATA = ("units", "lessons", "cases", "labs", "audit", "sources", "terms", "exercises", "diagnostics", "figures")
EXTRAS = ("inputs.csv", "inputs.py", "expected.tsv", "reader.json", "README.md", "exercises.R", "exercises.py")
EVIDENCE = (
    "methods/README.md", "methods/diagnostics.md", "methods/search.md", "analysis/derive.py",
    "analysis/diagnostics.py", "analysis/verify_diagnostics.R", "analysis/reference.py",
    "data/inputs/aml.json", "data/results/checkpoints.json", "src/math.js",
    "tests/test_diagnostics.py", "tests/test_models.py",
)


def load(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def content():
    data = {key: load(f"data/{key}.json") for key in DATA}
    data["aml"] = load("data/inputs/aml.json")
    return data


def csv_bytes(records):
    f = StringIO(newline="")
    writer = csv.DictWriter(f, fieldnames=list(records[0]), lineterminator="\n")
    writer.writeheader()
    for record in records:
        writer.writerow({k: json.dumps(v, ensure_ascii=False) if isinstance(v, (list, dict)) else v
                         for k, v in record.items()})
    return f.getvalue().encode("utf-8")


def archive(files):
    result = BytesIO()
    with ZipFile(result, "w") as z:
        for name, body in sorted(files.items()):
            info = ZipInfo(name, (2026, 12, 29, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, body, compress_type=ZIP_DEFLATED, compresslevel=9)
    return result.getvalue()


def examples():
    files = atlas_examples.files(ROOT, prefix="examples/", extra=EXTRAS)
    files["data/exercises.json"] = (ROOT / "data/exercises.json").read_bytes()
    return archive(files)


def evidence(data):
    files = {path: (ROOT / path).read_bytes() for path in (*EVIDENCE, *(f"data/{k}.json" for k in DATA))}
    files["README.md"] = files.pop("methods/README.md")
    for key in ("units", "terms", "labs", "figures", "cases", "exercises"):
        files[f"tables/{key}.csv"] = csv_bytes(data[key])
    files["tables/claims.csv"] = csv_bytes([
        {**c, "source": s["id"], "lessons": s["lessons"], "limit": s["limit"], "reviewed": s["reviewed"]}
        for s in data["sources"] for c in s["claims"]])
    files["tables/lessons.csv"] = csv_bytes([
        {k: v for k, v in l.items() if k != "quiz"} for l in data["lessons"]])
    files["tables/answers.csv"] = csv_bytes([
        dict(lesson=l["id"], question=i, prompt=q["q"], option="ABC"[j], text=option,
             correct=j == q["answer"], explanation=q["why"][j])
        for l in data["lessons"] for i, q in enumerate(l["quiz"], 1)
        for j, option in enumerate(q["choices"])])
    files["tables/arms.csv"] = csv_bytes([dict(arm=k, **v) for k, v in data["aml"]["arms"].items()])
    files["tables/diagnostics.csv"] = csv_bytes([
        {k: v for k, v in r.items() if k not in {"chains", "index"}} for r in data["diagnostics"]["runs"].values()])
    files["tables/checkpoints.csv"] = csv_bytes(load("data/results/checkpoints.json"))
    return archive(files)


def reader(data, downloads):
    def read(file):
        return (ROOT / "src" / file).read_text(encoding="utf-8")
    draft = load("chapter.json")["status"] == "draft"
    payload = json.dumps({**data, "downloads": downloads}, separators=(",", ":"),
                         ensure_ascii=False, allow_nan=False).replace("<", r"\u003c")
    scripts = "\n".join(read(f + ".js") for f in ("figures", "labs", "pages", "app"))
    page = (read("page.html").replace("/*STYLE*/", read("style.css"))
            .replace("/*STATUS*/", "Local draft · " if draft else "")
            .replace("/*DATA*/", payload).replace("/*MATH*/", read("math.js"))
            .replace("/*READER*/", scripts))
    return atlas_examples.embed(page, ROOT).encode("utf-8")


def references(data):
    lines = ["# Bayesian statistics sources", "",
             "Selected methods review checked 29 December 2026. The numerical examples are original. "
             "See the [search record](methods/search.md) for scope and access limits.", ""]
    for s in data["sources"]:
        lines += [f'## {s["id"]} · {s["title"]}', "", f'Lessons {s["lessons"]}. {s["limit"]}', ""]
        for i, c in enumerate(s["claims"], 1):
            lines += [f'{i}. **{c["id"]}** {c["claim"]} [{c["ref"]}]({c["url"]}) '
                      f'({c["year"]}). {c["locator"]}. {c["kind"]}.']
        lines.append("")
    return "\n".join(lines).encode("utf-8")


def outputs():
    data = content()
    resources = load("chapter.json")["resources"]
    archives = {"evidence": evidence(data), "examples": examples()}
    files = {resources[k]: v for k, v in archives.items()}
    downloads = {}
    for key, body in {**archives, "guide": (ROOT / resources["guide"]).read_bytes()}.items():
        downloads[key] = dict(name=Path(resources[key]).name, size=len(body), data=b64encode(body).decode("ascii"))
    files["REFERENCES.md"] = references(data)
    files["index.html"] = reader(data, downloads)
    return files


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for name, body in outputs().items():
        path = ROOT / name
        if args.check:
            if not path.exists() or path.read_bytes() != body:
                raise SystemExit(f"Stale output {name}")
        else:
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(body)
        print(f"{name} · {len(body):,} bytes")
