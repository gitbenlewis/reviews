"""Build the offline farnesyltransferase atlas and its downloads from local sources."""

import argparse
import base64
import csv
import io
import json
import math
import re
import zipfile
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image

ROOT = Path(__file__).resolve().parent
DATASETS = {
    "biology": ("proteins", "pathways"),
    "drugs": ("drugs", "complexes", "timeline"),
    "clinical": ("trials", "biomarkers", "resistance", "combinations"),
}
EVIDENCE = "id name context evidence limitation refs"
TABLES = {
    "proteins": ("Proteins", "id symbol name pathway role alternate modification bypass inhibited "
                             "effect model evidence limitation refs"),
    "pathways": ("Pathways", "id name nodes explanation limitation refs"),
    "drugs": ("Compound profiles", "id name aliases structure cid formula inchikey form scaffold mechanism "
                                   "binding selectivity pk pd development limitations refs"),
    "complexes": ("Experimental structures", "id pdb label species resolution ligand teaching file refs"),
    "timeline": ("Historical milestones", "id year title text refs"),
    "trials": ("Clinical studies", "id disease agent study phase design population denominator endpoint "
                                   "result cutoff limitation refs"),
    "biomarkers": ("Biomarkers", EVIDENCE),
    "resistance": ("Resistance", EVIDENCE),
    "combinations": ("Combinations", EVIDENCE),
    "sources": ("Source records", "id title author year url locator kind"),
}
GUIDE = "FTI-reference-guide.pdf"
ARCHIVE = "FTI-evidence.zip"


def fields(record, names, *, nested=()):
    expected = set(names.split())
    if set(record) != expected:
        raise ValueError(f"Check fields {sorted(set(record) ^ expected)} in {record.get('id', names)}")
    for name in expected.difference(nested):
        value = record[name]
        if not isinstance(value, str) or not value.strip():
            raise ValueError(f"Missing text for {name} in {record.get('id', names)}")


def text_list(values, label):
    if not isinstance(values, list) or not values or any(not isinstance(v, str) or not v.strip() for v in values):
        raise ValueError(f"Expected nonempty list of text in {label}")


def read_data(root):
    data = {"sources": [], "chapters": []}
    ids = set()
    for category, names in DATASETS.items():
        part = json.loads((root / "data" / (category + ".json")).read_text(encoding="utf-8"))
        if set(part) != {"sources", "chapters", *names}:
            raise ValueError(f"Unexpected or missing datasets in {category}.json")
        for name in ("sources", "chapters", *names):
            rows = part[name]
            if not isinstance(rows, list) or not rows:
                raise ValueError(f"Expected records for {name} in {category}.json")
            data.setdefault(name, []).extend(rows)
            if name == "chapters":
                continue
            for row in rows:
                fields(row, TABLES[name][1], nested=("refs", "nodes"))
                key = row["id"]
                if not re.fullmatch(category[0] + r"[a-z0-9-]+", key) or key in ids:
                    raise ValueError(f"Invalid or duplicate record ID {key}")
                ids.add(key)

    sources = {s["id"]: s for s in data["sources"]}
    urls = set()
    for source in sources.values():
        url = source["url"]
        parts = urlsplit(url)
        if (parts.scheme != "https" or not parts.hostname or parts.username or re.search(r"\s", url)
                or url in urls or not re.fullmatch(r"\d{4}", source["year"])):
            raise ValueError(f"Check URL, duplicate or year for {source['id']}")
        urls.add(url)

    cited = set()

    def check_refs(row):
        refs = row["refs"]
        text_list(refs, "refs")
        if len(refs) != len(set(refs)) or set(refs) - sources.keys():
            raise ValueError(f"Unknown or repeated source in {refs}")
        cited.update(refs)

    for name in TABLES:
        if name != "sources":
            for row in data[name]:
                check_refs(row)
    data["chapters"].sort(key=lambda c: c["number"])
    if [c["number"] for c in data["chapters"]] != list(range(1, 19)):
        raise ValueError("Expected one chapter for each number from 1 through 18")
    for chapter in data["chapters"]:
        fields(chapter, "number title question takeaway sections quiz", nested=("number", "sections", "quiz"))
        if type(chapter["number"]) is not int or not chapter["sections"]:
            raise ValueError(f"Check number or sections for {chapter['title']}")
        for section in chapter["sections"]:
            fields(section, "title text refs", nested=("refs",))
            check_refs(section)
        quiz = chapter["quiz"]
        fields(quiz, "question choices correct explanation refs", nested=("choices", "correct", "refs"))
        check_refs(quiz)
        choices, answer = quiz["choices"], quiz["correct"]
        text_list(choices, "choices")
        if (len(set(choices)) != len(choices) or len(choices) < 2
                or type(answer) is not int or not 0 <= answer < len(choices)):
            raise ValueError(f"Invalid quiz choices or answer in chapter {chapter['number']}")
    if unused := sources.keys() - cited:
        raise ValueError(f"Uncited sources {sorted(unused)}")

    pathways = {row["name"] for row in data["pathways"]}
    for pathway in data["pathways"]:
        text_list(pathway["nodes"], "nodes")
    for protein in data["proteins"]:
        role, route = protein["role"], protein["alternate"]
        if role not in {"substrate", "downstream", "processing-enzyme", "control"} or protein["pathway"] not in pathways:
            raise ValueError(f"Unknown protein role or pathway for {protein['id']}")
        allowed = {"demonstrated", "not-observed", "uncertain"} if role == "substrate" else {"not-applicable"}
        if route not in allowed:
            raise ValueError(f"Invalid alternative prenylation evidence for {protein['id']}")
        if protein["symbol"] in {"HDJ2", "HDJ-2"}:
            raise ValueError("Use DNAJA1 as the gene symbol for HDJ-2")
    drug_names = {row["name"] for row in data["drugs"]}
    for trial in data["trials"]:
        if trial["agent"].split(" (")[0] not in drug_names:
            raise ValueError(f"Unknown compound in {trial['id']}")
    return data


def structure_file(root, name, expected):
    folder = root / "data" / "structures"
    if name != expected or not re.fullmatch(r"[a-zA-Z0-9-]+\.(png|json)", name) or (folder / name).is_symlink():
        raise ValueError(f"Invalid structure filename {name}")
    return folder / name


def checked_model(root, row):
    pdb = row["pdb"]
    path = structure_file(root, row["file"], pdb + ".json")
    model = json.loads(path.read_text(encoding="utf-8"))
    fields(model, "id refs source sha256 units species method resolution ligand donor notes atoms bonds contacts trace",
           nested=("refs", "atoms", "bonds", "contacts", "trace"))
    if (model["id"] != pdb or model["units"] != "Å" or model["source"] != f"https://files.rcsb.org/download/{pdb}.pdb"
            or "dpdb" + pdb.lower() not in model["refs"] or set(model["refs"]) - set(row["refs"])
            or any(model[k] != row[k] for k in ("species", "resolution", "ligand"))):
        raise ValueError(f"Structure metadata mismatch for {pdb}")
    atoms = model["atoms"]
    for atom in atoms:
        fields(atom, "serial chain residue number atom element xyz group", nested=("serial", "number", "xyz"))
        if len(atom["xyz"]) != 3 or not all(map(math.isfinite, atom["xyz"])):
            raise ValueError(f"Invalid atom coordinates in {pdb}")
    groups = {atom["group"] for atom in atoms}
    if not {"protein", "metal", "donor"} <= groups or not groups & {"ligand", "peptide"}:
        raise ValueError(f"Incomplete active site in {pdb}")
    if set(model["trace"]) != {"A", "B"} or not model["contacts"] or not model["bonds"]:
        raise ValueError(f"Incomplete trace or active-site geometry in {pdb}")
    for chain in model["trace"].values():
        if not chain or any(len(x) != 4 or not all(map(math.isfinite, x)) for x in chain):
            raise ValueError(f"Invalid backbone coordinates in {pdb}")
    pairs = [(contact["a"], contact["b"]) for contact in model["contacts"]]
    for a, b in model["bonds"] + pairs:
        if a == b or any(type(i) is not int or not 0 <= i < len(atoms) for i in (a, b)):
            raise ValueError(f"Invalid atom index in {pdb}")
    for contact in model["contacts"]:
        fields(contact, "a b distance type", nested=("a", "b", "distance"))
        a, b = atoms[contact["a"]], atoms[contact["b"]]
        # Extracted contact distances are rounded to the nearest 0.001 Å.
        if not math.isclose(math.dist(a["xyz"], b["xyz"]), contact["distance"], abs_tol=0.0005):
            raise ValueError(f"Contact distance disagrees with coordinates in {pdb}")
    return model


def data_url(mime, payload):
    return f"data:{mime};base64," + base64.b64encode(payload).decode("ascii")


def embed_structures(root, data):
    for drug in data["drugs"]:
        path = structure_file(root, drug["structure"], drug["id"][1:] + ".png")
        if not re.fullmatch("[A-Z]{14}-[A-Z]{10}-[A-Z]", drug["inchikey"]) or "dpc" + drug["cid"] not in drug["refs"]:
            raise ValueError(f"Check chemical identifiers for {drug['id']}")
        payload = path.read_bytes()
        with Image.open(io.BytesIO(payload), formats=["PNG"]) as image:
            image.verify()
        drug["image"] = data_url("image/png", payload)
    for row in data["complexes"]:
        row["model"] = checked_model(root, row)


def evidence_csv(name, rows, sources):
    output = io.StringIO(newline="")
    columns = TABLES[name][1].split()
    if name != "sources":
        columns.extend(["locators", "urls"])
    writer = csv.DictWriter(output, fieldnames=columns)
    writer.writeheader()
    for record in rows:
        row = record.copy()
        if "nodes" in row:
            row["nodes"] = "\n".join(row["nodes"])
        if "refs" in row:
            refs = row["refs"]
            row["refs"] = "\n".join(refs)
            row["locators"] = "\n".join(sources[key]["locator"] for key in refs)
            row["urls"] = "\n".join(sources[key]["url"] for key in refs)
        writer.writerow(row)
    return output.getvalue().encode("utf-8-sig")


def evidence_zip(tables):
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as bundle:
        for name in TABLES:
            # Fixed metadata and stored members keep bytes stable across zlib versions.
            entry = zipfile.ZipInfo(name + ".csv")
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, tables[entry.filename])
    return output.getvalue()


def references(sources):
    lines = [
        "# Farnesyltransferase inhibitors",
        "",
        "Use the source IDs to follow citations across the review, guide and evidence tables. "
        "In each CSV, the lines in the refs, locators and urls columns correspond in order.",
    ]
    sections = {"b": "Biology", "d": "Discovery, compounds and structures", "c": "Translational and clinical evidence"}
    for prefix, heading in sections.items():
        lines.extend(["", "## " + heading, ""])
        for source in sources:
            if not source["id"].startswith(prefix):
                continue
            title = re.sub(r"([\\*_\[\]])", r"\\\1", escape(source["title"], quote=False))
            lines.append(
                f"1. **{source['id']}** · {source['author']} ({source['year']}). "
                f"[{title}](<{source['url']}>) · {source['kind']}. {source['locator'].rstrip('.')}."
            )
    return ("\n".join(lines) + "\n").encode("utf-8")


def standalone(root, data):
    src = root / "src"
    template = (src / "index.html").read_text(encoding="utf-8")
    tokens = {
        "/*STYLE*/": (src / "style.css").read_text(encoding="utf-8"),
        "/*APP*/": (src / "app.js").read_text(encoding="utf-8"),
        "/*DATA*/": json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace("<", r"\u003c"),
    }
    for token in tokens:
        if template.count(token) != 1:
            raise ValueError(f"Expected a single template marker {token}")
    pattern = "|".join(map(re.escape, tokens))
    return re.sub(pattern, lambda match: tokens[match.group()], template).encode("utf-8")


def outputs(root):
    from build_guide import build_guide

    data = read_data(root)
    sources = {row["id"]: row for row in data["sources"]}
    tables = {name + ".csv": evidence_csv(name, data[name], sources) for name in TABLES}
    files = {"output/data/" + name: content for name, content in tables.items()}
    files["output/data/" + ARCHIVE] = evidence_zip(tables)
    files["output/pdf/" + GUIDE] = build_guide(data)
    embed_structures(root, data)
    downloads = {name + ".csv": (label, "text/csv;charset=utf-8") for name, (label, _) in TABLES.items()}
    downloads[ARCHIVE] = ("All evidence tables", "application/zip")
    downloads[GUIDE] = ("Printable reference guide", "application/pdf")
    data["downloads"] = []
    for path, content in files.items():
        name = Path(path).name
        label, mime = downloads[name]
        data["downloads"].append({"name": name, "label": label, "href": data_url(mime, content)})
    files["REFERENCES.md"] = references(data["sources"])
    files["index.html"] = standalone(root, data)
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
        raise SystemExit("Stale or missing files " + ", ".join(stale) + ". Run python build.py")
    print(f"Offline review, {len(TABLES)} evidence tables, archive, guide and references verified.")


if __name__ == "__main__":
    main()
