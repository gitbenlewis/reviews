"""Build the standalone RTK Atlas, its reference guide and evidence tables offline."""

import argparse
import base64
import csv
import io
import json
import math
import re
import zipfile
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
REVIEW = date(2026, 12, 29)
GUIDE = "RTK-reference-guide.pdf"
EVIDENCE = "RTK-evidence.zip"
EXAMPLES = "RTK-examples.zip"
DATASETS = {
    "biology": ("pathways", "experiments", "alterations", "tissues"),
    "reference": ("families", "receptors", "features", "assays", "cohorts", "pairs", "investigations"),
    "therapy": ("drugs", "complexes", "resistance", "measurements"),
    "clinical": ("trials", "cases", "authorizations"),
}
TABLES = {
    "sources": ("Source index", "id author year title kind url locator"),
    "chapters": ("Reading sections", "number chapter question takeaway section title text refs"),
    "quizzes": ("Knowledge checks", "number quiz question choices correct explanation refs"),
    "families": ("Receptor families", "id family cue biology contrast refs"),
    "receptors": ("Human proteins", "id gene family name aliases accession entrez release entryVersion sequenceVersion "
                  "length sequence membrane kinaseStart kinaseEnd note refs"),
    "features": ("Protein domains and sites", "id gene accession kind label start end evidence refs"),
    "pathways": ("Signaling routes", "id gene branch stimulus context steps interpretation limitation experimentId refs"),
    "experiments": ("Mechanism studies", "id gene context design comparison readout result interpretation limitation refs"),
    "alterations": ("Molecular alterations", "id gene alteration kind region disease direction model evidence limitation refs"),
    "assays": ("What the test measures", "id gene label method disease question observation interpretation limitation "
               "positive total refs"),
    "cohorts": ("Tumor studies", "id study disease imported sequenced copyProfile shared listed refs"),
    "pairs": ("Sequence and copy number", "id cohortId gene membership eligible mutationOnly both amplificationOnly neither refs"),
    "drugs": ("Interventions", "id gene genes name aliases modality target mechanism state form structure cid formula "
              "inchikey assay selectivity context limitation refs"),
    "complexes": ("Experimental structures", "id pdb label species resolution gene accession chain variant state ligand drugId "
                  "construct mapping gaps teaching limitation file refs"),
    "resistance": ("Resistance evidence", "id gene name route drugId disease model timing observation comparison limitation refs"),
    "trials": ("Clinical analyses", "id study registry phase design disease setting gene genes biomarker regimen comparator "
               "population assessment endpoint positive total estimate uncertainty cutoff safety limitation refs"),
    "cases": ("Cases", "id name disease gene genes question trialIds observations interpretation limitation refs"),
    "authorizations": ("US regulatory history", "id date jurisdiction action disease gene genes biomarker regimen scope limitation refs"),
    "tissues": ("Receptors in context", "id gene tissue sender receiver signal readout interpretation limitation refs"),
    "measurements": ("Pharmacology measurements", "id gene drugId system metric value unit conditions interpretation limitation refs"),
    "investigations": ("Worked investigations", "id chapter title question action example answer limitation refs"),
}


def local_input(root, name):
    path = root.resolve() / name
    if path.resolve() != path or not path.is_file():
        raise ValueError(f"Expected a regular local file at {name}")
    return path


def check_fields(row, allowed, where):
    if row.keys() != set(allowed.split()):
        raise ValueError(f"Check {where} fields {sorted(row.keys() ^ set(allowed.split()))}")


def check_source(source):
    key, url = source["id"], source["url"]
    parts = urlsplit(url)
    if (parts.scheme != "https" or not parts.hostname or parts.username or re.search(r"\s", url)
            or not re.fullmatch(r"\d{4}", source["year"]) or int(source["year"]) > REVIEW.year):
        raise ValueError(f"Check URL or date of {key}")
    if key.startswith("pdb"):
        expected = key[3:]
    elif re.fullmatch(r"p\d+", key) and parts.hostname == "pubmed.ncbi.nlm.nih.gov":
        expected = key[1:]
    elif key.startswith("t-cid-"):
        expected = key[6:]
    elif key.startswith("nct"):
        expected = key.upper()
    elif key.startswith("r-uni-"):
        expected = key[6:]
    else:
        return
    if expected not in parts.path.split("/"):
        raise ValueError(f"Source accession and link disagree for {key}")


def read_data(root):
    data = {"sources": [], "chapters": []}
    keys = set()
    for name, tables in DATASETS.items():
        part = json.loads(local_input(root, f"data/{name}.json").read_bytes())
        if part.keys() != {"sources", "chapters", *tables}:
            raise ValueError(f"Unexpected or missing table in {name}.json")
        for table, records in part.items():
            if not isinstance(records, list) or not records:
                raise ValueError(f"Expected {table} records in {name}.json")
            data.setdefault(table, []).extend(records)
            if table == "chapters":
                continue
            for row in records:
                check_fields(row, TABLES[table][1], table)
                key = row["id"]
                if key in keys or not re.fullmatch(r"[a-zA-Z0-9_-]+", key):
                    raise ValueError(f"Duplicate or invalid ID {key}")
                keys.add(key)
                if table == "sources":
                    check_source(row)
    data["chapters"].sort(key=lambda x: x["number"])
    validate(data)
    return data


def validate(data):
    sources = {row["id"]: row for row in data["sources"]}
    cited = {}
    urls = {}
    for key, source in sources.items():
        if not all(isinstance(v, str) and v.strip() for v in source.values()):
            raise ValueError(f"Incomplete source {key}")
        url = source["url"].rstrip("/")
        if url in urls:
            raise ValueError(f"Consolidate duplicate references {urls[url]} and {key}")
        urls[url] = key

    def cite(row):
        refs = row["refs"]
        if not isinstance(refs, list) or not refs or len(refs) != len(set(refs)):
            raise ValueError(f"Missing or repeated citations for {row.get('id', row.get('title'))}")
        for ref in refs:
            if ref not in sources:
                raise ValueError(f"Unknown source {ref}")
            cited[ref] = sources[ref]

    for n, chapter in enumerate(data["chapters"], 1):
        check_fields(chapter, "number title question takeaway sections quizzes", "chapter")
        if chapter["number"] != n or not chapter["sections"] or not chapter["quizzes"]:
            raise ValueError(f"Check chapter order and contents at {n}")
        for section in chapter["sections"]:
            check_fields(section, "title text refs", "section")
            if not section["text"].strip() or not section["title"].strip():
                raise ValueError(f"Empty section in chapter {n}")
            cite(section)
        for quiz in chapter["quizzes"]:
            check_fields(quiz, "question choices correct explanation refs", "quiz")
            choices, answer = quiz["choices"], quiz["correct"]
            if (len(set(choices)) != len(choices) or len(choices) < 2 or type(answer) is not int
                    or not 0 <= answer < len(choices) or not quiz["explanation"].strip()):
                raise ValueError(f"Check quiz in chapter {n}")
            cite(quiz)

    genes = {r["gene"]: r for r in data["receptors"]}
    for tables in DATASETS.values():
        for table in tables:
            for row in data[table]:
                cite(row)
                if "gene" in row and row["gene"] not in genes:
                    raise ValueError(f"Unknown receptor in {row['id']}")
                if "genes" in row and (not row["genes"] or row["genes"][0] != row["gene"]
                                       or set(row["genes"]) - genes.keys()):
                    raise ValueError(f"Check targets in {row['id']}")
    if unused := sources.keys() - cited.keys():
        raise ValueError(f"Uncited sources {sorted(unused)}")
    data["sources"] = list(cited.values())

    # Each reader activity has one matching chapter and one worked plate in the guide.
    chapters = {c["number"] for c in data["chapters"]}
    routes = {f"{path}{i}": 20 + group * 4 + i for group, path in enumerate("ABCD") for i in range(1, 5)}
    for lab in data["investigations"]:
        if lab["chapter"] not in chapters or routes.pop(lab["id"], None) != lab["chapter"]:
            raise ValueError(f"Unknown investigation or chapter for {lab['id']}")
    if routes:
        raise ValueError(f"Missing investigation for {', '.join(routes)}")
    families = {genes[t["gene"]]["family"] for t in data["tissues"]}
    if families != {f["family"] for f in data["families"]}:
        raise ValueError("Each family needs a tissue example or an explicit evidence gap")
    agents = {row["id"]: row["genes"] for row in data["drugs"]}
    for row in data["measurements"]:
        if row["gene"] not in agents.get(row["drugId"], ()):
            raise ValueError(f"Measurement and intervention disagree in {row['id']}")
        if not (type(row["value"]) in (float, int) and math.isfinite(row["value"])
                and row["value"] > 0 and row["unit"].strip() and row["conditions"].strip()):
            raise ValueError(f"Check pharmacology measurement in {row['id']}")
    experiments = {r["id"]: r["gene"] for r in data["experiments"]}
    for row in data["pathways"]:
        if experiments.get(row["experimentId"]) != row["gene"]:
            raise ValueError(f"Pathway and experiment disagree in {row['id']}")
    for row in data["resistance"] + data["complexes"]:
        if row["drugId"] and row["drugId"] not in agents:
            raise ValueError(f"Unknown intervention in {row['id']}")
    trials = {r["id"] for r in data["trials"]}
    for row in data["trials"]:
        if any(registry.lower() not in row["refs"] for registry in row["registry"].split(", ")):
            raise ValueError(f"Check registry links in {row['id']}")
    for row in data["cases"]:
        if not row["trialIds"] or set(row["trialIds"]) - trials:
            raise ValueError(f"Check case links in {row['id']}")
    for row in data["assays"] + data["trials"]:
        positive, total = row["positive"], row["total"]
        if (positive, total) != (None, None) and not (
                type(positive) is type(total) is int and total > 0 and 0 <= positive <= total):
            raise ValueError(f"Check fraction in {row['id']}")
    for row in data["authorizations"]:
        if date.fromisoformat(row["date"]) > REVIEW:
            raise ValueError(f"Regulatory date exceeds review date for {row['id']}")
    cohorts = {r["id"]: r for r in data["cohorts"]}
    for row in data["pairs"]:
        available = {"intersection": "shared", "combined": "listed"}[row["membership"]]
        counts = [row[k] for k in ("mutationOnly", "amplificationOnly", "both", "neither")]
        if (any(type(n) is not int or n < 0 for n in counts) or sum(counts) != row["eligible"]
                or row["eligible"] > cohorts[row["cohortId"]][available]):
            raise ValueError(f"Invalid specimen partition in {row['id']}")


def checked_model(root, row, receptor):
    pdb = row["pdb"]
    if not re.fullmatch(r"[A-Z0-9]{4}", pdb) or row["file"] != pdb + ".json":
        raise ValueError(f"Invalid structure file for {pdb}")
    model = json.loads(local_input(root, "data/structures/" + row["file"]).read_bytes())
    check_fields(model, "id refs source sha256 units species method resolution ligand nucleotide chain notes "
                 "atoms bonds contacts trace residues chainNames", "model")
    chain = row["chain"]
    if (model["id"] != pdb or model["refs"] != ["pdb" + pdb] or "pdb" + pdb not in row["refs"] or model["units"] != "Å"
            or model["chain"] != chain or model["chainNames"][chain] != receptor["gene"]
            or row["accession"] != receptor["accession"] or model["resolution"] != float(row["resolution"])
            or model["source"] != f"https://files.rcsb.org/download/{pdb}.cif"):
        raise ValueError(f"Model and source disagree for {pdb}")
    if not model["trace"].get(chain) or model["trace"].keys() != model["residues"].keys() or (
            model["trace"].keys() != model["chainNames"].keys()):
        raise ValueError(f"Missing or unmatched chain trace in {pdb}")
    for label, points in model["trace"].items():
        mapping = model["residues"][label]
        last = 0
        for point, (number, _, position) in zip(points, mapping, strict=True):
            # Author residue numbers may include insertion codes in antibody chains.
            if point[0] != number or len(point) != 4 or not all(map(math.isfinite, point[1:])):
                raise ValueError(f"Check trace coordinates or numbering in {pdb} {label}")
            if label == chain:
                if type(position) is not int or not last < position <= receptor["length"]:
                    raise ValueError(f"Invalid reference mapping in {pdb} {label}")
                last = position
    atoms = model["atoms"]
    if not atoms or not model["contacts"]:
        raise ValueError(f"Empty contact view in {pdb}")
    for atom in atoms:
        check_fields(atom, "serial chain residue number atom element xyz group", "atom")
    for a, b in model["bonds"] + [[r["a"], r["b"]] for r in model["contacts"]]:
        if a == b or not 0 <= min(a, b) <= max(a, b) < len(atoms):
            raise ValueError(f"Bad atom index in {pdb}")
    for row in model["contacts"]:
        check_fields(row, "a b distance type", "contact")
        distance = math.dist(atoms[row["a"]]["xyz"], atoms[row["b"]]["xyz"])
        if not math.isclose(distance, row["distance"], abs_tol=0.0005):
            raise ValueError(f"Contact distance differs from coordinates in {pdb}")
    return model


def data_url(mime, payload):
    return "data:" + mime + ";base64," + base64.b64encode(payload).decode("ascii")


def embed_structures(root, data):
    genes = {r["gene"]: r for r in data["receptors"]}
    data["structures"] = {row["pdb"]: checked_model(root, row, genes[row["gene"]]) for row in data["complexes"]}
    data["images"] = {}
    for drug in data["drugs"]:
        name = drug["structure"]
        if not name:
            continue
        if (not re.fullmatch(r"[a-zA-Z0-9_-]+\.png", name) or not drug["cid"].isdigit()
                or "t-cid-" + drug["cid"] not in drug["refs"]
                or not re.fullmatch(r"[A-Z]{14}-[A-Z]{10}-[A-Z]", drug["inchikey"])):
            raise ValueError(f"Check chemical identity or filename for {drug['id']}")
        payload = local_input(root, "data/structures/" + name).read_bytes()
        with Image.open(io.BytesIO(payload), formats=["PNG"]) as image:
            image.verify()
        data["images"][name] = data_url("image/png", payload)


def standalone(root, data):
    template = local_input(root, "src/index.html").read_text(encoding="utf-8")
    tokens = {
        "/*STYLE*/": "\n".join(local_input(root, "src/" + name).read_text(encoding="utf-8")
                               for name in ("style.css", "opening.css", "kit.css", "biology.css",
                                            "pharmacology.css", "learning.css")),
        "/*APP*/": "\n".join(local_input(root, "src/" + name).read_text(encoding="utf-8")
                             for name in ("opening.js", "kit.js", "biology.js", "pharmacology.js",
                                          "learning.js", "app.js")),
        "/*DATA*/": json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("<", r"\u003c"),
    }
    for token in tokens:
        if template.count(token) != 1:
            raise ValueError(f"Expected a single template marker {token}")
    pattern = "|".join(map(re.escape, tokens))
    return re.sub(pattern, lambda match: tokens[match.group()], template).encode("utf-8")


def evidence_csv(table, data):
    if table == "chapters":
        rows = (dict(number=ch["number"], chapter=ch["title"], question=ch["question"],
                     takeaway=ch["takeaway"], section=i, **section)
                for ch in data["chapters"] for i, section in enumerate(ch["sections"], 1))
    elif table == "quizzes":
        rows = (dict(number=ch["number"], quiz=i, **quiz)
                for ch in data["chapters"] for i, quiz in enumerate(ch["quizzes"], 1))
    else:
        rows = data[table]
    sources = {r["id"]: r for r in data["sources"]}
    columns = TABLES[table][1].split()
    if table != "sources":
        columns.extend(["locators", "urls"])
    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=columns)
    writer.writeheader()
    for record in rows:
        row = {k: "\n".join(v) if isinstance(v, list) else v for k, v in record.items()}
        if "refs" in record:
            for field in ("locator", "url"):
                row[field + "s"] = "\n".join(sources[key][field] for key in record["refs"])
        writer.writerow(row)
    return output.getvalue().encode("utf-8-sig")


def archive(entries):
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as bundle:
        for name, content in entries:
            # Explicit names, DOS epoch and stored members give stable bytes across zlib versions.
            entry = zipfile.ZipInfo(name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, content)
    return output.getvalue()


def evidence_files(data):
    tables = {name + ".csv": evidence_csv(name, data) for name in TABLES}
    files = {"output/data/" + name: content for name, content in tables.items()}
    files["output/data/" + EVIDENCE] = archive(tables.items())
    return files


def downloads(data, guide, root=ROOT):
    files = evidence_files(data)
    examples = atlas_examples.files(root, extra=("README.md", "compare.py"))
    examples["pairs.csv"] = files["output/data/pairs.csv"]
    files["output/data/" + EXAMPLES] = archive(examples.items())
    files["output/pdf/" + GUIDE] = guide
    labels = {k + ".csv": (v[0], "text/csv;charset=utf-8") for k, v in TABLES.items()}
    labels[EVIDENCE] = ("All evidence tables", "application/zip")
    labels[EXAMPLES] = ("ERBB2 · Python, Rust and Python + Rust", "application/zip")
    labels[GUIDE] = ("Printable reference guide", "application/pdf")
    data["downloads"] = []
    for path, payload in files.items():
        name = Path(path).name
        label, mime = labels[name]
        data["downloads"].append({"name": name, "label": label, "uri": data_url(mime, payload)})
    return files


def references(sources):
    lines = [
        "# RTK Atlas sources",
        "",
        "Original review through 22 December 2026. Focused update on 29 December 2026. Reference numbers follow the first citation "
        "in the chapters, then the remaining entries in the evidence tables. Use each stable source ID to "
        "match the [interactive atlas](index.html), [print guide](output/pdf/RTK-reference-guide.pdf) and "
        "[source table](output/data/sources.csv).",
        "",
        "The year on a registry, database or portal record may identify a snapshot. Clinical analysis cutoffs and "
        "US regulatory actions have their own dates. The [methods and checks](VALIDATION_REPORT.md) describe "
        "how the receptor annotations, specimen counts and coordinate extracts were reviewed.",
        "",
    ]
    for index, source in enumerate(sources, 1):
        title = re.sub(r"([\\\[\]])", r"\\\1", source["title"]).replace("<", "&lt;")
        lines.extend([
            f"{index}. {source['author']} ({source['year']}). [{title}](<{source['url']}>). "
            f"{source['kind']} · `{source['id']}`. {source['locator']}",
            "",
        ])
    return ("\n".join(lines).rstrip() + "\n").encode()


def outputs(root):
    from build_guide import build_guide

    data = read_data(root)
    embed_structures(root, data)
    files = downloads(data, build_guide(data), root)
    files["REFERENCES.md"] = references(data["sources"])
    files["index.html"] = atlas_examples.embed(standalone(root, data), root)
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="report stale or missing files without writing")
    args = parser.parse_args()
    files = outputs(ROOT)
    stale = []
    for name, content in files.items():
        path = ROOT / name
        if path.is_file() and path.read_bytes() == content:
            continue
        if args.check:
            stale.append(name)
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
    if stale:
        raise SystemExit("Stale or missing files " + ", ".join(stale) + ". Run python -B build.py")
    print(f"Offline RTK atlas, {len(TABLES)} CSV tables, archive, guide and sources verified.")


if __name__ == "__main__":
    main()
