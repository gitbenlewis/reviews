"""Rebuild the offline PDAC reader, clinical evidence, exercises and printable reference."""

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
GUIDE = "PDAC-reference-guide.pdf"
EVIDENCE = "PDAC-evidence.zip"
EXAMPLES = "PDAC-examples.zip"
EXAMPLE_TABLES = (
    "sources", "cohorts", "subsets", "counts", "alleles", "dosage", "contrasts", "purity", "exercises",
)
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
    "structures": ("KRAS crystal structures", "id pdb gene allele chain resolution drug component componentChain changes missingLigandAtoms nucleotide traceLength partnerLength sha256 refs"),
    "measurements": ("Heavy-atom distances in ångströms", "id pdb position region reference observed missingAtoms target proteinAtom ligandAtom distance nucleotide nucleotideProteinAtom nucleotideAtom nucleotideDistance refs"),
    "cohorts": ("Four study populations", "id name study people unit scope basis limitation refs"),
    "subsets": ("MSK specimen and diagnosis groups", "id cohortId name axis specimens people krasGroup otherMapk mapkWt alleleLabeled krasShared flaggedGroupOnly refs"),
    "counts": ("MSK genes and co-occurrence", "id subsetId gene tested detected copyTested deepLoss fractional amplified partner joint both geneOnly partnerOnly neither refs"),
    "alleles": ("MSK sequence calls and variant labels", "id subsetId allele tested calls withLabel labeled shared flaggedLabelOnly unlabeledMultiCall refs"),
    "dosage": ("MSK allele-specific KRAS dosage", "id subsetId genomeDoubled eligible unavailable baselineCopies baseline higherCopies higher wtSelected gainTested gained refs"),
    "contrasts": ("Published analysis populations", "id cohortId measure numerator denominator unit reportedPercent interpretation refs"),
    "trials": ("Clinical studies and analyses", "id study registry phase design setting biomarker regimen comparator population assessment endpoint positive total estimate uncertainty cutoff safety limitation refs"),
    "drugs": ("Therapeutic profiles", "id name aliases target mechanism evidence context safety limitation refs"),
    "actions": ("Selected regulatory actions", "id date jurisdiction regimen scope evidence limitation refs"),
    "cases": ("Fictional case histories", "id name question stage time observation interpretation conclusion limitation refs"),
    "evolution": ("Fictional tumor lineage", "id time name site parent events uncertain question interpretation refs"),
    "purity": ("Fictional DNA mixtures", "id name tumorPct totalCopies mutantCopies carrierPct explanation refs"),
    "expression": ("Illustrative RNA profiles in arbitrary units", "id gene program classical basal background context refs"),
    "spatial": ("Illustrative neighborhoods and schematic counts", "id name malignant fibroblast immune description motif limitation refs"),
    "liquid": ("Fictional marker histories in U/mL, mg/dL and percent", "id series order time ca19 bilirubin plasma variantPct context interpretation refs"),
    "trialReads": ("Clinical comparison questions", "id first second question answer refs"),
    "exercises": ("Python and R exercises", "id name question method interpretation refs"),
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
    for r in groups.values():
        total = r["specimens"]
        if not (total == r["people"] == r["krasGroup"] + r["otherMapk"] + r["mapkWt"]
                and 0 <= r["alleleLabeled"] <= r["krasGroup"]
                and 0 <= r["flaggedGroupOnly"] <= r["krasGroup"] - r["krasShared"]):
            raise ValueError(f"MSK classifications do not reconcile in {r['id']}")
    for r in data["counts"]:
        n = groups[r["subsetId"]]["specimens"]
        if r["gene"] == "KRAS":
            sub = groups[r["subsetId"]]
            if not (0 <= sub["krasShared"] <= r["detected"]
                    and sub["krasGroup"] + r["detected"] - sub["krasShared"] <= n):
                raise ValueError(f"Check overlap between KRAS group and calls in {r['id']}")
        cells = [r[k] for k in ("both", "geneOnly", "partnerOnly", "neither")]
        copy = [r[k] for k in ("deepLoss", "fractional", "amplified")]
        outside = r["detected"] - r["both"] - r["geneOnly"]
        if not (min(cells + copy) >= 0 and sum(cells) == r["joint"] <= r["tested"] <= n
                and 0 <= outside <= r["tested"] - r["joint"] and sum(copy) <= r["copyTested"] <= n):
            raise ValueError(f"Inconsistent assay denominators in {r['id']}")
    for r in data["alleles"]:
        group = groups[r["subsetId"]]
        if not (0 <= r["shared"] <= r["calls"] <= r["tested"] <= group["specimens"]
                and r["shared"] <= r["labeled"] <= r["withLabel"] == group["alleleLabeled"]
                and r["calls"] + r["labeled"] - r["shared"] <= group["specimens"]
                and 0 <= r["flaggedLabelOnly"] <= r["labeled"] - r["shared"]
                and 0 <= r["unlabeledMultiCall"] <= r["calls"] - r["shared"]):
            raise ValueError(f"Inconsistent KRAS overlap in {r['id']}")
    for r in data["dosage"]:
        bins = [r[k] for k in ("baseline", "higher", "unavailable")]
        if (min(bins) < 0 or sum(bins) != r["eligible"] or r["wtSelected"] < 0
                or not 0 <= r["gained"] <= r["gainTested"] <= r["eligible"] - r["wtSelected"]):
            raise ValueError(f"Inconsistent dosage categories in {r['id']}")
    for name, key in (("counts", "gene"), ("alleles", "allele"), ("dosage", "genomeDoubled")):
        pairs = {(r["subsetId"], r[key]) for r in data[name]}
        choices = {r[key] for r in data[name]}
        if (not choices or len(pairs) != len(data[name])
                or pairs != {(sid, choice) for sid in groups for choice in choices}):
            raise ValueError(f"Each MSK selection requires one {name} record")
    for r in data["contrasts"]:
        n, total, pct = r["numerator"], r["denominator"], r["reportedPercent"]
        if n is None or total is None:
            if n is not None or total is not None or pct is None or not 0 <= pct <= 100:
                raise ValueError(f"Check percentage-only finding in {r['id']}")
        elif pct is not None or not (0 <= n <= total and total > 0):
            raise ValueError(f"Check published fraction in {r['id']}")


def validate_labs(data):
    for row in data["purity"]:
        if not (0 < row["mutantCopies"] <= row["totalCopies"]
                and all(0 <= row[x] <= 100 for x in ("tumorPct", "carrierPct"))):
            raise ValueError(f"Invalid mixture in {row['id']}")
    for row in data["liquid"]:
        value = row["variantPct"]
        if (value is not None) != (row["plasma"] == "Detected") or (value is not None and not 0 < value <= 100):
            raise ValueError(f"Check missing and detected plasma values in {row['id']}")
    trials = {t["id"] for t in data["trials"]}
    for row in data["trialReads"]:
        if row["first"] == row["second"] or not {row["first"], row["second"]} <= trials:
            raise ValueError(f"Invalid trial comparison {row['id']}")
    earlier = set()
    for row in data["evolution"]:
        if row["parent"] and row["parent"] not in earlier:
            raise ValueError(f"Check ancestor in {row['id']}")
        earlier.add(row["id"])


def validate_tables(data):
    if [c["number"] for c in data["chapters"]] != list(range(1, 29)):
        raise ValueError("The reader needs chapters numbered 1 through 28")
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
    validate_labs(data)


def read_coordinates(root, data):
    """Check both drug and nucleotide readings against the bundled heavy-atom coordinates."""
    models = {}
    pairs = set()
    for r in data["structures"]:
        pdb = r["pdb"]
        if not re.fullmatch("[0-9][A-Z0-9]{3}", pdb) or pdb in models:
            raise ValueError(f"Invalid or repeated structure identifier {pdb}")
        model = json.loads(read_text(root, f"data/structures/{pdb}.json"))
        trace = {a[0]: a[1] for part in model["segments"] for a in part}
        targets = (model["ligand"] or model["nucleotide"], model["nucleotide"])
        if (model["pdb"] != pdb or len(trace) != r["traceLength"] or not {12, 16, 35, 117} <= trace.keys()
                or sum(map(len, model["partner"])) != r["partnerLength"]
                or [t["unit"] for t in targets] != [r["component"], r["nucleotide"]]):
            raise ValueError(f"Check structure and ligand mapping in {pdb}")
        for bundle in [*model["sites"].values(), *targets]:
            atoms = bundle["atoms"]
            if not atoms or any(not 0 <= i < len(atoms) for bond in bundle["bonds"] for i in bond):
                raise ValueError(f"Check coordinates or bonds in {pdb}")
        for m in (x for x in data["measurements"] if x["pdb"] == pdb):
            pos = m["position"]
            pairs.add((pdb, pos))
            site = model["sites"].get(str(pos))
            if (trace.get(pos, "") != m["observed"] or (site or {}).get("unit", "") != m["observed"]
                    or m["target"] != r["component"] or m["nucleotide"] != r["nucleotide"]):
                raise ValueError(f"Check site {m['id']}")
            for bundle, keys in zip(targets, (("distance", "proteinAtom", "ligandAtom"),
                                              ("nucleotideDistance", "nucleotideProteinAtom", "nucleotideAtom"))):
                expected = (None, "", "")
                if site:
                    dist, a, b = min((math.dist(a[3:], b[3:]), a, b)
                                     for a in site["atoms"] for b in bundle["atoms"])
                    expected = (round(dist, 3), a[1], b[1])
                if expected != tuple(m[k] for k in keys):
                    raise ValueError(f"Check nearest modeled atoms for {m['id']}")
        models[pdb] = model
    positions = {m["position"] for m in data["measurements"]}
    if (12 not in positions or len(pairs) != len(data["measurements"])
            or pairs != {(pdb, p) for pdb in models for p in positions}):
        raise ValueError("The structure comparison needs one reading per entry and position")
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
    examples = {k: read_text(root, "examples/" + k).encode() for k in ("README.md", "pdac_lab.py", "pdac_lab.R")}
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
    lines = ["# Sources for the PDAC Atlas", "",
             "Selected evidence reviewed through 22 December 2026. Citation numbers follow the first use in "
             "the chapters, followed by the remaining cited records. Source IDs connect the [atlas](index.html), "
             "[reference guide](output/pdf/PDAC-reference-guide.pdf) and [source table](output/data/sources.csv). "
             "A study may contribute more than one report. Database years can denote a dated snapshot.", "",
             "See the [methods and limitations](VALIDATION_REPORT.md) for data selection, calculations, "
             "evidence types and verification. The MSK aggregate tables adapt [cBioPortal Datahub](https://github.com/cBioPortal/datahub) "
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
        raise SystemExit("Missing or changed PDAC outputs: " + ", ".join(stale))
    print(f"PDAC Atlas, {len(TABLES)} tables, printable guide, examples and sources verified.")


if __name__ == "__main__":
    main()
