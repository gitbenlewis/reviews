"""Rebuild the offline GIST reader, clinical evidence, exercises and printable reference."""

import argparse
import base64
import csv
import io
import json
import math
import re
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
GUIDE = "GIST-reference-guide.pdf"
EVIDENCE = "GIST-evidence.zip"
EXAMPLES = "GIST-examples.zip"
EXAMPLE_TABLES = ("cohorts", "subsets", "counts", "sharedKeys", "plasma")
TABLES = {
    "sources": ("Source index", "number id author year title kind url locator"),
    "chapters": ("Reading sections", "number chapter question takeaway section title text refs"),
    "quizzes": ("Knowledge checks", "number quiz question choices correct explanation refs"),
    "sites": ("Anatomical sites", "id name pattern clue comparison limitation refs"),
    "assays": ("Laboratory findings", "id name material observation interpretation limitation refs"),
    "specimens": ("Fictional pathology exercises", "id name presentation findings question choices correct explanation refs"),
    "subtypes": ("Molecular subtypes", "id name gene finding mechanism context assay limitation refs"),
    "variants": ("Protein alterations", "id gene exon region alteration role evidence limitation refs"),
    "pathways": ("Signaling pathways", "id name stimulus steps model evidence limitation refs"),
    "structures": ("Crystallographic models", "id pdb gene accession chain resolution drug component gatekeeper changes missingLigandAtoms traceLength sha256 refs"),
    "measurements": ("Residue and ligand distances", "id pdb gene region position reference observed missingAtoms proteinAtom ligandAtom distance selection alternateProteinAtom alternateLigandAtom alternateDistance refs"),
    "cohorts": ("Study specimen inventories", "id study imported specimens people tumors tumorPeople cellFree bloodPeople panels refs"),
    "subsets": ("KIT and PDGFRA overlap", "id cohortId group tumors people jointlyTested kitOnly pdgfraOnly both neither refs"),
    "counts": ("Gene counts by population", "id subsetId gene entrez tested detected peopleTested peopleDetected paired deepLoss fractional amplification portalLoss pairedDetected overlap refs"),
    "sharedKeys": ("Overlap between the tissue collections", "id specimenKeys patientKeys refs"),
    "risk": ("Fictional surgical examples", "id name site diameter mitoses rupture setting afip rate modifiedNih marker genomic explanation refs"),
    "trials": ("Clinical studies and analyses", "id study registry phase design setting biomarker regimen comparator population assessment endpoint positive total estimate uncertainty cutoff safety limitation refs"),
    "drugs": ("Drug profiles", "id name aliases target mechanism evidence context safety limitation refs"),
    "actions": ("Selected regulatory actions", "id date jurisdiction regimen scope evidence limitation refs"),
    "evolution": ("Fictional lesion timeline", "id name time context liver peritoneum plasma explanation refs"),
    "imaging": ("Fictional scan comparisons", "id name baselineMm followMm baselineHu followHu nodule newLesion matched recist choi explanation refs"),
    "plasma": ("INTRIGUE analysis populations", "id study stage people interpretation refs"),
    "cases": ("Fictional case histories", "id name question stage time observation interpretation conclusion limitation refs"),
    "exercises": ("Python and R lab notes", "id name question method interpretation refs"),
}


def read_text(root, name):
    path = root / name
    if path.resolve() != root.resolve() / name:
        raise ValueError(f"Expected a direct local file at {name}")
    return path.read_text(encoding="utf-8")


def rows(data, table):
    """Expose the cited sections, checks and timed observations as separate records."""
    if table == "sources":
        for n, source in enumerate(data[table], 1):
            yield dict(number=n, **source)
    elif table in ("chapters", "quizzes"):
        for c in data["chapters"]:
            if table == "chapters":
                for n, section in enumerate(c["sections"], 1):
                    yield dict(number=c["number"], chapter=c["title"], question=c["question"],
                               takeaway=c["takeaway"], section=n, **section)
            else:
                for n, check in enumerate(c["quizzes"], 1):
                    yield dict(number=c["number"], quiz=n, **check)
    elif table == "cases":
        for case in data[table]:
            for n, stage in enumerate(case["stages"], 1):
                yield dict(stage=n, **stage, **{k: v for k, v in case.items() if k != "stages"})
    else:
        yield from data[table]


def resolve_sources(data):
    """One citation per URL, retaining distinct locators supplied by each subject editor."""
    canonical, lookup = {}, {}
    for source in data["sources"]:
        url = source["url"]
        key = source["id"]
        if key in lookup or urlsplit(url).scheme != "https" or not urlsplit(url).hostname:
            raise ValueError(f"Duplicate source ID or invalid URL for {key}")
        target = canonical.setdefault(url, source)
        if source["locator"] not in target["locator"]:
            target["locator"] += " " + source["locator"]
        lookup[key] = target
    ordered = {}
    used = set()

    def visit(row):
        refs = row["refs"]
        if not refs or not isinstance(refs, list) or not set(refs) <= lookup.keys():
            raise ValueError(f"Missing citation in {row.get('id', row.get('title', row.get('question')))}")
        used.update(refs)
        ids = []
        for key in refs:
            s = lookup[key]
            ordered[s["id"]] = s
            if s["id"] not in ids:
                ids.append(s["id"])
        row["refs"] = ids

    for chapter in data["chapters"]:
        for item in chapter["sections"] + chapter["quizzes"]:
            visit(item)
    for table in TABLES:
        if table not in ("sources", "chapters", "quizzes"):
            for item in data[table]:
                visit(item)
    if lookup.keys() - used:
        raise ValueError(f"Uncited records: {sorted(lookup.keys() - used)}")
    data["sources"] = list(ordered.values())


def validate_counts(data):
    groups = {r["id"]: r for r in data["subsets"]}
    cohorts = {r["id"]: r for r in data["cohorts"]}
    for row in cohorts.values():
        if row["tumors"] + row["cellFree"] != row["specimens"] or row["tumorPeople"] > row["people"]:
            raise ValueError(f"Specimen classes do not reconcile in {row['id']}")
    for sub in groups.values():
        cells = [sub[key] for key in ("kitOnly", "pdgfraOnly", "both", "neither")]
        joint = sub["jointlyTested"]
        if min(cells) < 0 or sum(cells) != joint or not joint <= sub["tumors"] <= cohorts[sub["cohortId"]]["tumors"]:
            raise ValueError(f"Joint measurements do not partition {sub['id']}")
    observed = set()
    for row in data["counts"]:
        sub = groups[row["subsetId"]]
        key = row["subsetId"], row["gene"]
        if key in observed:
            raise ValueError(f"Repeated gene in {key}")
        observed.add(key)
        extreme = row["deepLoss"] + row["amplification"]
        if not (0 <= row["peopleDetected"] <= row["peopleTested"] <= sub["people"]
                and row["peopleTested"] <= row["tested"] <= sub["tumors"]
                and row["peopleDetected"] <= row["detected"] <= row["tested"]
                and min(row["deepLoss"], row["amplification"], row["fractional"]) >= 0
                and row["portalLoss"] == row["deepLoss"] + row["fractional"]
                and 0 <= row["overlap"] <= min(extreme, row["pairedDetected"])
                and row["pairedDetected"] <= row["detected"]
                and row["pairedDetected"] + extreme - row["overlap"] <= row["paired"] <= row["tested"]
                and extreme + row["fractional"] <= row["paired"]):
            raise ValueError(f"Incompatible populations or events in {row['id']}")
    genes = {r["gene"] for r in data["counts"]}
    if not genes or observed != {(group, gene) for group in groups for gene in genes}:
        raise ValueError("The gene selector needs one result per group and gene")
    n = [r["people"] for r in data["plasma"]]
    if any(b > a or b < 0 for a, b in zip(n, n[1:])):
        raise ValueError("Check the nested INTRIGUE populations")


def validate_tables(data):
    if [c["number"] for c in data["chapters"]] != list(range(1, 25)):
        raise ValueError("The reader needs chapters numbered 1 through 24")
    for c in data["chapters"]:
        if not c["sections"] or len(c["quizzes"]) != 2:
            raise ValueError(f"Check sections and exercises for chapter {c['number']}")
    for case in data["cases"]:
        if not case["stages"]:
            raise ValueError(f"No observations for {case['id']}")
    for table, (_, columns) in TABLES.items():
        fields = set(columns.split())
        ids = set()
        for row in rows(data, table):
            if fields != row.keys():
                raise ValueError(f"{table} fields differ: {fields ^ row.keys()}")
            if "id" in row:
                key = (row["id"], row.get("stage") if table == "cases" else None)
                if key in ids or not re.fullmatch("[a-z0-9-]+", row["id"]):
                    raise ValueError(f"Duplicate or invalid {table} ID {key}")
                ids.add(key)
            if table in ("quizzes", "specimens"):
                choices = row["choices"]
                if len(choices) != len(set(choices)) or len(choices) < 2 or not 0 <= row["correct"] < len(choices):
                    raise ValueError(f"Check answer key for {row['question']}")
            if table == "trials" and (row["positive"] is not None or row["total"] is not None):
                a, n = row["positive"], row["total"]
                if not (isinstance(a, int) and isinstance(n, int) and 0 <= a <= n and n > 0):
                    raise ValueError(f"Invalid response denominator for {row['id']}")
    validate_counts(data)


def read_coordinates(root, data):
    models = {}
    for record in data["structures"]:
        pdb = record["pdb"]
        if not re.fullmatch("[0-9][A-Z0-9]{3}", pdb) or pdb in models:
            raise ValueError(f"Invalid or repeated structure identifier {pdb}")
        model = json.loads(read_text(root, f"data/structures/{pdb}.json"))
        if set(model) != {"pdb", "segments", "sites", "ligand"} or model["pdb"] != pdb:
            raise ValueError(f"Check coordinate fields for {pdb}")
        if sum(map(len, model["segments"])) != record["traceLength"]:
            raise ValueError(f"Unmatched trace for {pdb}")
        if (model["ligand"] or {}).get("unit", "") != record["component"]:
            raise ValueError(f"Check ligand identity for {pdb}")
        trace = {atom[0]: atom[1] for segment in model["segments"] for atom in segment}
        anchors = (623, 670, 810) if record["gene"] == "KIT" else (627, 674, 836)
        if not all(pos in trace for pos in anchors):
            raise ValueError(f"Missing orientation landmark in {pdb}")
        bundles = [model["ligand"]]
        for position, site in model["sites"].items():
            if trace.get(int(position)) != site["unit"]:
                raise ValueError(f"Site does not match backbone in {pdb} at {position}")
            bundles.extend([site, site.get("alternate")])
        for bundle in bundles:
            if bundle and any(min(a, b) < 0 or max(a, b) >= len(bundle["atoms"]) for a, b in bundle["bonds"]):
                raise ValueError(f"Bond refers to an absent atom in {pdb}")
        models[pdb] = model
    for m in data["measurements"]:
        model = models[m["pdb"]]
        site = model["sites"].get(str(m["position"]))
        if bool(m["observed"]) != bool(site):
            raise ValueError(f"Coordinate presence differs for {m['id']}")
        alternate = bool(site and "alternate" in site)
        if alternate != bool(m["selection"]) or alternate != (m["alternateDistance"] is not None):
            raise ValueError(f"Check alternate coordinates for {m['id']}")
        if not site or not model["ligand"]:
            if m["distance"] is not None or m["proteinAtom"] or m["ligandAtom"] or alternate:
                raise ValueError(f"Unmeasurable distance reported for {m['id']}")
            continue
        for bundle, fields in ((site, ("distance", "proteinAtom", "ligandAtom")),
                               (site.get("alternate"), ("alternateDistance", "alternateProteinAtom", "alternateLigandAtom"))):
            if bundle:
                distance, a, b = min((math.dist(x[3:], y[3:]), x, y)
                                     for x in bundle["atoms"] for y in model["ligand"]["atoms"])
                if (round(distance, 3), a[1], b[1]) != tuple(m[k] for k in fields):
                    raise ValueError(f"Check nearest modeled atoms for {m['id']}")
    return models


def read_data(root=ROOT):
    data = {}
    for name in ("biology", "clinical", "models", "cohorts", "teaching"):
        content = json.loads(read_text(root, "data/" + name + ".json"))
        for key, items in content.items():
            if key not in TABLES or key == "quizzes" or not isinstance(items, list):
                raise ValueError(f"Unexpected table {key} in {name}")
            data.setdefault(key, []).extend(items)
    data["chapters"].sort(key=lambda c: c["number"])
    validate_tables(data)
    resolve_sources(data)
    data["coordinates"] = read_coordinates(root, data)
    return data


def evidence_csv(data, name):
    sources = {s["id"]: s for s in data["sources"]}
    header = TABLES[name][1].split()
    if name != "sources":
        header += ["locators", "urls"]
    stream = io.StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=header)
    writer.writeheader()
    for record in rows(data, name):
        row = {k: "\n".join(v) if isinstance(v, list) else v for k, v in record.items()}
        if "refs" in record:
            for field in ("locator", "url"):
                row[field + "s"] = "\n".join(sources[key][field] for key in record["refs"])
        for field, value in row.items():
            if isinstance(value, str) and re.match(r"^\s*[=+@-]", value):
                raise ValueError(f"Unsafe spreadsheet prefix in {name}.{field}")
        writer.writerow(row)
    return stream.getvalue().encode("utf-8-sig")


def archive(entries):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w") as bundle:
        for name, content in entries.items():
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, content)
    return stream.getvalue()


def add_downloads(root, data, guide):
    tables = {name + ".csv": evidence_csv(data, name) for name in TABLES}
    examples = {k: read_text(root, "examples/" + k).encode() for k in ("README.md", "gist_lab.py", "gist_lab.R")}
    examples.update({k + ".csv": tables[k + ".csv"] for k in EXAMPLE_TABLES})
    examples.update(atlas_examples.files(root))
    files = {f"output/pdf/{GUIDE}": guide, f"output/data/{EVIDENCE}": archive(tables),
             f"output/data/{EXAMPLES}": archive(examples)}
    files.update({"output/data/" + name: payload for name, payload in tables.items()})
    labels = {GUIDE: "Illustrated reference guide", EVIDENCE: "All evidence tables", EXAMPLES: "Exercises with data · Python, R, Rust and Python + Rust"}
    labels.update({name + ".csv": label for name, (label, _) in TABLES.items()})
    data["downloads"] = []
    for path, payload in files.items():
        name = Path(path).name
        mime = {".zip": "application/zip", ".pdf": "application/pdf", ".csv": "text/csv;charset=utf-8"}[Path(name).suffix]
        uri = "data:" + mime + ";base64," + base64.b64encode(payload).decode("ascii")
        data["downloads"].append(dict(name=name, label=labels[name], uri=uri))
    return files


def references(sources):
    lines = ["# Sources for the GIST Atlas", "",
             "Selected evidence reviewed through 22 December 2026. Citation numbers follow the first use in "
             "the chapters, followed by the remaining cited records. Source IDs connect the [atlas](index.html), "
             "[reference guide](output/pdf/GIST-reference-guide.pdf) and [source table](output/data/sources.csv). "
             "A study may contribute more than one report. Database years can denote a dated snapshot.", "",
             "See the [methods and limitations](VALIDATION_REPORT.md) for data selection, calculations, "
             "evidence types and verification. The cohort aggregates use [cBioPortal Datahub](https://github.com/cBioPortal/datahub) "
             "under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).", ""]
    for i, source in enumerate(sources, 1):
        title = re.sub(r"([\\\[\]])", r"\\\1", source["title"]).replace("<", "&lt;")
        lines.extend([f"{i}. {source['author']} ({source['year']}). [{title}](<{source['url']}>). "
                      f"{source['kind']} · `{source['id']}`. {source['locator']}", ""])
    return ("\n".join(lines).rstrip() + "\n").encode()


def standalone(root, data):
    def scripts(names):
        return "\n".join(read_text(root, "src/" + name) for name in names)
    template = read_text(root, "src/index.html")
    tokens = {
        "/*STYLE*/": scripts(("style.css", "biology.css", "labs.css")),
        "/*APP*/": scripts(("biology.js", "labs.js", "app.js")),
        "/*DATA*/": "const D=" + json.dumps(data, ensure_ascii=False, separators=(",", ":"),
                                             allow_nan=False).replace("<", r"\u003c") + ";",
    }
    if any(template.count(key) != 1 for key in tokens):
        raise ValueError("Missing or repeated reader template marker")
    return re.sub("|".join(map(re.escape, tokens)), lambda m: tokens[m.group()], template).encode()


def outputs(root=ROOT):
    from build_guide import build_guide
    data = read_data(root)
    files = add_downloads(root, data, build_guide(data))
    files["REFERENCES.md"] = references(data["sources"])
    files["index.html"] = atlas_examples.embed(standalone(root, data), root)
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare the generated files without writing")
    args = parser.parse_args()
    files = outputs()
    stale = []
    for name, payload in files.items():
        path = ROOT / name
        if path.resolve() != path:
            raise ValueError(f"Expected a direct output path for {name}")
        if args.check:
            if not path.is_file() or path.read_bytes() != payload:
                stale.append(name)
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(payload)
    if stale:
        raise SystemExit("Missing or changed GIST outputs: " + ", ".join(stale))
    print(f"GIST Atlas, {len(TABLES)} tables, printable guide, examples and sources verified.")


if __name__ == "__main__":
    main()
