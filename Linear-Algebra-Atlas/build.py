"""Build the offline reader and its two deterministic source archives."""
import argparse
import base64
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo

import numpy as np

from examples import atlas

ROOT = Path(__file__).resolve().parent


def jsonable(item):
    if isinstance(item, (list, tuple, np.ndarray)):
        return [jsonable(x) for x in item]
    if isinstance(item, dict):
        return {k: jsonable(x) for k, x in item.items()}
    if isinstance(item, (float, np.floating)):
        return float(f"{item:.10g}")
    if isinstance(item, np.integer):
        return int(item)
    return item


def answers():
    return jsonable(dict(opening=atlas.opening(), signal=atlas.signal(), wine=atlas.wine(),
                         airway=atlas.airway(), exercises=dict(atlas.exercises())))


def encode(data, *, pretty=False):
    return json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2 if pretty else None,
                      separators=None if pretty else (",", ":"))


def deliver(name, body, check):
    path = ROOT / name
    content = body.encode("utf-8") if isinstance(body, str) else body
    if check:
        if not path.is_file() or path.read_bytes() != content:
            raise SystemExit(f"Rebuild {name} with python3 -B build.py")
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
    print(f"{'Verified' if check else 'Built'} {name} ({len(content):,} bytes)")


MODULES = ("core", "projection", "geometry", "fitting", "applications", "labs", "cases", "reader", "app")
RECORDS = ("lessons", "labs", "exercises", "reference", "sources", "manifest")
FIXTURES = ("teaching", "labels", "vectors", "signal", "cells", "fit", "airway_counts")


def data_for_reader(results):
    chapter = json.loads((ROOT / "chapter.json").read_text(encoding="utf-8"))
    data = {name: json.loads((ROOT / "data" / (name + ".json")).read_text(encoding="utf-8"))
            for name in RECORDS}
    for name in FIXTURES:
        data[name] = [{key: float(v) if v.removeprefix("-").replace(".", "", 1).isdigit() else v
                       for key, v in row.items()} for row in atlas.read(name)]
    data["vectors"] = jsonable(atlas.vectors())
    code = {}
    for lang, source in [("python", "atlas.py"), ("r", "atlas.R")]:
        path = ROOT / "examples" / source
        code[lang] = path.read_text(encoding="utf-8")
    data.update(results=results, title=chapter["title"], files=chapter["resources"], code=code)
    return data


def html(data, files):
    source = ROOT / "src"
    scripts = "\n".join((source / (name + ".js")).read_text(encoding="utf-8") for name in MODULES)
    shell = (source / "shell.html").read_text(encoding="utf-8")
    return (shell.replace("__CSS__", (source / "atlas.css").read_text(encoding="utf-8"))
            .replace("__JS__", scripts).replace("__FILES__", encode(files))
            .replace("__DATA__", encode(data).replace("<", "\\u003c")))


def validate(data):
    lessons = [l for part in data["lessons"] for l in part["lessons"]]
    groups = {"lessons": lessons, "labs": data["labs"], "exercises": data["exercises"],
              "sources": data["sources"]}
    ids = {name: {item["id"] for item in items} for name, items in groups.items()}
    for name, items in groups.items():
        if not items or len(ids[name]) != len(items):
            raise ValueError(f"Missing or duplicate {name}")
    for lesson in lessons:
        if lesson["lab"] not in ids["labs"] or not lesson["refs"]:
            raise ValueError(f"Missing investigation or citation in lesson {lesson['id']}")
        if any(ref[0] not in ids["sources"] or not ref[1] for ref in lesson["refs"]):
            raise ValueError(f"Broken source link in lesson {lesson['id']}")
        for check in lesson["checks"]:
            if (not check["why"] or check["answer"] not in range(len(check["options"]))
                    or len(set(check["options"])) != len(check["options"])):
                raise ValueError(f"Invalid check in lesson {lesson['id']}")
    for item in data["labs"] + data["reference"]:
        if item["lesson"] not in ids["lessons"]:
            raise ValueError(f"Missing lesson for {item}")
    for exercise in data["exercises"]:
        if f"E{exercise['id']:02}" not in data["results"]["exercises"]:
            raise ValueError(f"No results for {exercise['title']}")


def archive(names):
    buffer = BytesIO()
    with ZipFile(buffer, "w") as z:
        for name in sorted(names):
            path = ROOT / name
            if path.is_symlink() or ROOT not in path.resolve().parents:
                raise ValueError(f"Expected a chapter file for {name}")
            entry = ZipInfo(name, (2026, 12, 29, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, path.read_bytes(), compress_type=ZIP_STORED)
    return buffer.getvalue()


def build(check):
    results = answers()
    deliver("data/results.json", encode(results) + "\n", check)
    data = data_for_reader(results)
    validate(data)
    expected = "".join(f"{key}.{name}\t{value:.10g}\n" for key, row in results["exercises"].items()
                       for name, value in row.items())
    deliver("examples/expected.tsv", expected, check)
    common = [f"data/{name}.csv" for name in (*FIXTURES, "airway_samples", "wine")]
    common += ["data/" + file for file in ("README.md", "LGPL-2.1.txt", "extract_airway.R",
                                         "retrieve.py", "manifest.json", "sources.json", "exercises.json")]
    tables = common + [f"data/{name}.json" for name in ("lessons", "labs", "reference", "results")]
    examples = common + ["examples/" + name for name in ("README.md", "AUDIT.md", "atlas.py", "atlas.R",
                                                        "expected.tsv", "check.py", "project.rs", "call_rust.py")]
    files = {}
    for key, members in [("evidence", tables), ("examples", examples)]:
        content = archive(members)
        deliver(data["files"][key], content, check)
        files[key] = base64.b64encode(content).decode("ascii")
    guide = ROOT / data["files"]["guide"]
    if guide.is_file():
        files["guide"] = base64.b64encode(guide.read_bytes()).decode("ascii")
    elif check:
        raise SystemExit("Build the PDF guide with node build_guide.cjs")
    # A file: URL pointing at the open document navigates instead of downloading in
    # Chrome. Embed a short copy without bundles, then splice them in at save time.
    files["offline"] = base64.b64encode(html(data, {}).encode("utf-8")).decode("ascii")
    deliver("index.html", html(data, files), check)
    lessons = [l for part in data["lessons"] for l in part["lessons"]]
    print(f"{len(data['lessons'])} parts, {len(lessons)} lessons, {sum(len(l['checks']) for l in lessons)} checks, "
          f"{len(data['labs'])} labs, {len(data['exercises'])} paired exercises")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    build(parser.parse_args().check)
