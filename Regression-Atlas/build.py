"""Assemble a standalone reader and two deterministic, allow-listed downloads."""
import argparse
import base64
import csv
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
OUT = ROOT / "output/data"
RECORDS = ("diagnostics", "links", "features", "simulation", "mixed", "survival", "evaluation",
           "selection", "forecast", "practice", "methods", "labs", "sources", "aml")
SCRIPTS = ("common.py", "prepare.py", "forecast.py", "linear.py", "glm.py", "simulate.py",
           "features.py", "mixed.py", "survival.R", "evaluate.py", "aml.py", "aml.R")


def record(path):
    return json.loads(path.read_text(encoding="utf8"))


def rows(path, text_fields):
    with path.open(encoding="utf8", newline="") as f:
        return [{k: v if k in text_fields else float(v) for k,v in r.items()} for r in csv.DictReader(f)]


def archive(paths, top, case=()):
    buffer = BytesIO()
    with ZipFile(buffer, "w") as z:
        entries = [(p.relative_to(top), p) for p in paths]
        entries.extend((Path("aml") / p.relative_to(ROOT), p) for p in case)
        for rel, p in sorted(entries):
            if "agent_files" in rel.parts or p.is_symlink() or p.resolve() != p:
                raise ValueError(f"Excluded path {rel}")
            entry = ZipInfo(rel.as_posix(), date_time=(2026,12,29,0,0,0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry,p.read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=9)
    return buffer.getvalue()


def packages():
    example = ROOT / "examples"
    inputs = ["bias","bike","categories","components","curve","events","exposure","folds","genes",
              "line","odds","probability","visits"]
    exercise = [example/f for f in ("README.md","exercises.py","exercises.R","expected.csv","generate_inputs.py")]
    exercise += [example/f for f in (*atlas_examples.NATIVE, "rust/src/fit.rs")]
    exercise += [example/"inputs"/(k+".csv") for k in inputs]
    evidence = [DATA/"dictionary.md",DATA/"inputs/day.csv",DATA/"inputs/overview.json",ROOT/"methods/tasks.md",
                ROOT/"methods/reproduce.md"] + [ROOT/"analysis"/s for s in SCRIPTS]
    evidence += [DATA/(f+".json") for f in (*RECORDS,"linear","validation","theory")]
    case = [DATA/"inputs/aml"/(s+".csv") for s in ("ADSL","ADRS","ADLB","ADTTE","models")]
    case += [ROOT/"analysis"/s for s in ("aml_python_rust.py","aml_rust/Cargo.toml","aml_rust/Cargo.lock",
                                       "aml_rust/src/lib.rs","aml_rust/src/main.rs")]
    case += [ROOT/"methods/aml.md"]
    evidence += case
    case += [ROOT/"analysis"/s for s in ("common.py","aml.py","aml.R")]
    evidence += [DATA/"splits"/(s+".csv") for s in ("bike","voice","lung","growth","paths","genes","aml")]
    evidence += [DATA/"predictions"/(s+".csv") for s in ("bike","genes","search","aml","aml_neut")]
    return {"Regression-examples.zip": archive(exercise,example,case),
            "Regression-evidence.zip": archive(evidence,ROOT)}


def contents():
    data = {k:record(DATA/(k+".json")) for k in RECORDS}
    data["overview"] = record(DATA/"inputs/overview.json")
    data["amlCode"] = {name:(ROOT/"analysis"/name).read_text(encoding="utf8")
                       for name in ("aml_rust/src/main.rs","aml_rust/src/lib.rs","aml_python_rust.py","aml.py","aml.R")}
    data["bike"] = rows(DATA/"predictions/bike.csv", {"date","split","fold","through"})
    data["inner"] = rows(DATA/"splits/genes.csv", {"role"})
    for key, fields in (("visits",{"person","split"}),("events",{"id"}),("categories",{"split","level"}),
                        ("probability",{"id","site"})):
        data[key] = rows(ROOT/"examples/inputs"/(key+".csv"),fields)
    data.update(lessons=[],terms=[])
    for key in ("linear","validation"):
        part = record(DATA/(key+".json"))
        for kind in ("lessons","sources","terms"):
            data[kind].extend(part[kind])
    data["terms"].sort(key=lambda t:t["term"].casefold())
    theory = record(DATA/"theory.json")
    data["sources"].extend(theory["sources"])
    sources = {s["id"] for s in data["sources"]}
    # Keep the numerical cases independent of the analytical review and join by stable route ID.
    reviews = {item["id"]:item for item in theory["methods"]}
    if len(reviews) != len(theory["methods"]) or reviews.keys() != {l["id"] for l in data["lessons"]}:
        raise ValueError("Each method needs a unique theory entry with a matching case")
    for lesson in data["lessons"]:
        entry = reviews[lesson["id"]]
        for block in entry["sections"]:
            if not set(block["refs"]) <= sources:
                raise ValueError(f"Unresolved theory citation in {entry['title']}")
        lesson.update(caseLead=lesson["lead"], caseTitle=entry["caseTitle"], title=entry["title"],
                      lead=entry["lead"], theory=entry["sections"])
    lesson_ids = {s["id"] for s in data["lessons"]}
    lab_ids = {s["id"] for s in data["labs"]}
    if len(sources)!=len(data["sources"]):
        raise ValueError("Duplicate reference identifier")
    for item in data["lessons"] + data["labs"]:
        if not set(item["refs"]) <= sources:
            raise ValueError(f"Unresolved citation in {item['title']}")
        if "lab" in item and item["lab"] not in lab_ids:
            raise ValueError(f"Unresolved lab in {item['title']}")
    for item in data["methods"] + data["terms"]:
        if item["lesson"] not in lesson_ids:
            raise ValueError(f"Missing lesson {item['lesson']}")
    return data


def assemble(data, downloads):
    packed = json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(",",":")).replace("<",r"\u003c")
    scripts = "\n".join((ROOT/"src"/f).read_text(encoding="utf8")
                        for f in ("charts.js","labs.js","aml.js","reader.js"))
    template = (ROOT/"src/shell.html").read_text(encoding="utf8")
    links = {name:base64.b64encode(body).decode("ascii") for name,body in downloads.items()}
    for token,body in {"CSS":(ROOT/"src/atlas.css").read_text(encoding="utf8"), "RECORDS":packed,
                       "DOWNLOADS":json.dumps(links,separators=(",",":")), "PROGRAM":scripts}.items():
        template = template.replace("{{"+token+"}}",body)
    return atlas_examples.embed(template.encode("utf8"), ROOT)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    check=parser.parse_args().check
    data=contents()
    downloads=packages()
    targets={OUT/name:body for name,body in downloads.items()}
    targets[ROOT/"index.html"] = assemble(data,downloads)
    for path,body in targets.items():
        if check:
            if not path.exists() or path.read_bytes()!=body:
                raise SystemExit(f"Regenerate {path.relative_to(ROOT)} with python3 -B build.py")
        else:
            path.parent.mkdir(exist_ok=True,parents=True)
            path.write_bytes(body)
        print(path.relative_to(ROOT),len(body),"bytes")


if __name__ == "__main__":
    main()
