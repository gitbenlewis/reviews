"""Build and verify the offline RAS atlas from local files."""

import argparse
import base64
import csv
import io
import json
import math
import re
import zipfile
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
REVIEW = date(2026, 12, 22)
DATASETS = {
    "biology": ("timeline", "isoforms", "variants", "assays", "pathways"),
    "therapy": ("drugs", "complexes", "combinations"),
    "clinical": ("trials", "cases", "biomarkers", "resistance", "authorizations"),
    "research": ("cohorts", "frequencies", "comutations", "exercises"),
}
# These positions are public links in the original chapter.
PILOT_SOURCES = (
    "p9690470", "p8332195", "p9219684", "p8413257", "pdb6OIM", "p28630043",
    "p34096690", "p34919824", "p16434492", "p33750196", "p32430388", "p26841430",
)
PILOT_TRIALS = {"lung": 7, "colorectal": 8, "leukemia": 9, "head-neck": 10}
AMINO_ACIDS = dict(zip("ACDEFGHIKLMNPQRSTVWY",
                       "ALA CYS ASP GLU PHE GLY HIS ILE LYS LEU MET ASN PRO GLN ARG SER THR VAL TRP TYR".split()))
GUIDE = "RAS-reference-guide.pdf"
EVIDENCE = "RAS-evidence.zip"
LABS = "RAS-examples.zip"
LAB_FILES = (
    "examples/README.md", "examples/ras_lab.py", "examples/ras_lab.R",
    "data/examples/variants.csv", "data/examples/mixtures.csv", "data/examples/clones.csv",
    "data/examples/dependencies.csv", "data/examples/screen.csv", "data/examples/rna.csv",
    "data/examples/phospho.csv", "data/examples/cells.csv", "data/examples/plasma.csv",
)
TABLES = {
    "sources": ("Source records", "id author year title kind url locator"),
    "chapters": ("Reading sections", "number chapter question takeaway section title text refs"),
    "quizzes": ("Knowledge checks", "number quiz question choices correct explanation refs"),
    "timeline": ("Discovery timeline", "id year title experiment finding limitation refs"),
    "isoforms": ("Protein forms", "id gene name hgnc transcript protein uniprot sequenceVersion length sequence "
                                "tail processing localization limitation refs"),
    "variants": ("RAS variants", "id gene allele residue region isoforms exchange hydrolysis regulation "
                               "effector model limitation refs"),
    "assays": ("Biochemical measurements", "id group gene allele protein condition endpoint value unit lower upper "
                                        "uncertainty method limitation refs"),
    "pathways": ("Signaling experiments", "id gene allele context intervention branch nodes observation "
                                       "interpretation limitation refs"),
    "drugs": ("Interventions", "id name aliases target mechanism state form structure cid formula inchikey sponsor "
                             "potency selectivity pk pd phase status date limitation refs"),
    "complexes": ("Structural models", "id pdb label species resolution gene accession chain variant state ligand "
                                    "construct mapping gaps teaching limitation file refs"),
    "combinations": ("Combinations", "id name rationale model design result limitation refs"),
    "trials": ("Clinical observations", "id study registry sponsor phase status statusDate design disease setting line "
                                      "gene allele regimen comparator assessment population endpoint positive total "
                                      "estimate uncertainty cutoff safety limitation refs"),
    "cases": ("Clinical cases", "id name gene allele disease question trialIds observations interpretation limitation refs"),
    "biomarkers": ("Biomarkers", "id name context model evidence limitation refs"),
    "resistance": ("Resistance", "id name context model evidence limitation refs"),
    "authorizations": ("Regulatory actions", "id date jurisdiction agent regimen disease allele action scope limitation refs"),
    "cohorts": ("Cohorts", "id disease study project version assay unit eligible eligibility limitation url refs"),
    "frequencies": ("Mutation frequencies", "id cohortId gene allele positive eligible refs"),
    "comutations": ("Co-occurrence tables", "id cohortId gene partner both rasOnly partnerOnly neither refs"),
    "exercises": ("Analysis exercises", "id name question method example answer limitation file refs"),
}


def fields(row, names, nontext=(), optional=()):
    expected = set(names.split())
    if not isinstance(row, dict) or row.keys() != expected:
        raise ValueError(f"Expected fields {names}")
    for key in expected.difference(nontext):
        value = row[key]
        if not isinstance(value, str) or (not value.strip() and key not in optional):
            raise ValueError(f"Missing text for {key} in {row.get('id', names)}")


def text_list(items, name):
    if (not isinstance(items, list) or not items
            or any(not isinstance(x, str) or not x.strip() or "\n" in x for x in items)
            or len(set(items)) != len(items)):
        raise ValueError(f"Expected distinct, nonempty text entries in {name}")


def local_input(root, name):
    # Files are explicitly selected. Never follow a symlink to private working material.
    path = root / name
    if path.resolve() != root.resolve() / name:
        raise ValueError(f"Unexpected input path {name}")
    return path


def read_data(root):
    data = {"sources": [], "chapters": []}
    ids = set()
    for category, tables in DATASETS.items():
        part = json.loads(local_input(root, f"data/{category}.json").read_bytes())
        if part.keys() != {"sources", "chapters", *tables}:
            raise ValueError(f"Unexpected or missing tables in {category}.json")
        for table, rows in part.items():
            if not isinstance(rows, list) or not rows:
                raise ValueError(f"Expected records for {table} in {category}.json")
            data.setdefault(table, []).extend(rows)
            if table == "chapters":
                continue
            for row in rows:
                fields(row, TABLES[table][1],
                       ("refs", "nodes", "isoforms", "trialIds", "length", "residue", "value", "lower", "upper",
                        "positive", "total", "eligible", "both", "rasOnly", "partnerOnly", "neither"),
                       ("structure", "cid", "inchikey", "formula") if table == "drugs" else ())
                key = row["id"]
                pattern = category[0] + r"-[a-z0-9-]+"
                if table == "sources":
                    pattern += r"|p[0-9]+|pdb[A-Z0-9]{4}|nct[0-9]{8}"
                if not re.fullmatch(pattern, key) or key in ids:
                    raise ValueError(f"Invalid or duplicate record ID {key}")
                ids.add(key)

    sources = {r["id"]: r for r in data["sources"]}
    urls = set()
    for key, row in sources.items():
        url = row["url"]
        parts = urlsplit(url)
        if (parts.scheme != "https" or not parts.hostname or parts.username is not None
                or re.search(r"\s", url) or url in urls):
            raise ValueError(f"Invalid or duplicate source URL for {key}")
        if ((parts.hostname == "pubmed.ncbi.nlm.nih.gov" and parts.path.strip("/") != key[1:])
                or (key.startswith("t-pc") and parts.path != "/compound/" + key[4:])
                or (key.startswith("pdb") and parts.path != "/structure/" + key[3:])):
            raise ValueError(f"Source identifier disagrees with URL for {key}")
        if not re.fullmatch(r"[0-9]{4}", row["year"]) or int(row["year"]) > REVIEW.year:
            raise ValueError(f"Invalid publication year for {key}")
        urls.add(url)
    if missing := set(PILOT_SOURCES) - sources.keys():
        raise ValueError(f"Missing original source links {sorted(missing)}")
    data["sources"] = [sources[k] for k in PILOT_SOURCES] + [r for k, r in sources.items() if k not in PILOT_SOURCES]
    cited = set()

    def check_refs(row):
        text_list(row["refs"], "refs")
        if unknown := set(row["refs"]) - sources.keys():
            raise ValueError(f"Unknown source IDs {sorted(unknown)}")
        cited.update(row["refs"])

    for name in data.keys() - {"sources", "chapters"}:
        for row in data[name]:
            check_refs(row)
    for ch in data["chapters"]:
        fields(ch, "number title question takeaway sections quizzes", ("number", "sections", "quizzes"))
        if type(ch["number"]) is not int or not ch["sections"] or len(ch["quizzes"]) != 2:
            raise ValueError(f"Invalid chapter number, sections or knowledge checks in {ch['title']}")
        for section in ch["sections"]:
            fields(section, "title text refs", ("refs",))
            check_refs(section)
        for quiz in ch["quizzes"]:
            fields(quiz, "question choices correct explanation refs", ("choices", "correct", "refs"))
            check_refs(quiz)
            text_list(quiz["choices"], "choices")
            if (len(quiz["choices"]) < 2 or type(quiz["correct"]) is not int
                    or not 0 <= quiz["correct"] < len(quiz["choices"])):
                raise ValueError(f"Invalid quiz answer in chapter {ch['number']}")
    data["chapters"].sort(key=lambda c: c["number"])
    if [ch["number"] for ch in data["chapters"]] != list(range(1, 23)):
        raise ValueError("Chapter numbering must cover the curriculum from 1 to 22")
    if unused := sources.keys() - cited:
        raise ValueError(f"Uncited sources {sorted(unused)}")
    check_biology(data)
    check_clinical(root, data, sources)
    check_cohorts(data, sources)
    data["examples"] = read_examples(root, data["exercises"])
    return data


def check_biology(data):
    forms = {r["id"]: r for r in data["isoforms"]}
    genes = {f["gene"] for f in forms.values()}
    for form in forms.values():
        seq = form["sequence"]
        if (type(form["length"]) is not int or form["length"] != len(seq) or form["tail"] != seq[166:]
                or not re.fullmatch("[ACDEFGHIKLMNPQRSTVWY]+", seq)):
            raise ValueError(f"Inconsistent sequence or tail in {form['id']}")
    variants = set()
    for row in data["variants"]:
        text_list(row["isoforms"], "isoforms")
        position, allele, gene = row["residue"], row["allele"], row["gene"]
        if (type(position) is not int or not re.fullmatch(r"[A-Z][1-9][0-9]*[A-Z]", allele) or allele[-1] not in AMINO_ACIDS
                or int(allele[1:-1]) != position or allele[0] == allele[-1] or (gene, allele) in variants):
            raise ValueError(f"Invalid residue or duplicate variant {row['id']}")
        for key in row["isoforms"]:
            form = forms.get(key)
            if (not form or form["gene"] != gene or position > form["length"]
                    or form["sequence"][position - 1] != allele[0]):
                raise ValueError(f"Variant does not match isoform {key} at {position}")
        variants.add((gene, allele))
    units = {}
    observations = set()
    for row in data["assays"]:
        key, group = row["id"], row["group"]
        if row["gene"] not in genes or (row["allele"] != "WT" and (row["gene"], row["allele"]) not in variants):
            raise ValueError(f"Unknown assay protein or variant in {key}")
        observation = group, row["gene"], row["allele"], row["condition"]
        if observation in observations:
            raise ValueError(f"Duplicate assay condition in {key}")
        observations.add(observation)
        if units.setdefault(group, row["unit"]) != row["unit"]:
            raise ValueError(f"Inconsistent units in assay group {group}")
        value, lo, hi = row["value"], row["lower"], row["upper"]
        for v in (value, lo, hi):
            if v is not None and (type(v) not in (int, float) or not math.isfinite(v) or v < 0):
                raise ValueError(f"Invalid assay rate in {key}")
        if (value is None) != ("below" in row["limitation"].lower() and "detection" in row["limitation"].lower()):
            raise ValueError(f"Check below-detection rate in {key}")
        if (lo, hi) != (None, None) and (None in (lo, hi, value) or not lo <= value <= hi):
            raise ValueError(f"Check rate interval in {key}")
        if group == "johnson-2017" and (lo is None or "68%" not in row["uncertainty"] or row["unit"] != "10⁻³ min⁻¹"):
            raise ValueError(f"Missing 68% limits or original units in {key}")
    for row in data["pathways"]:
        text_list(row["nodes"], "pathway nodes")
    for row in data["complexes"]:
        accession = row["accession"]
        if (not any(f["gene"] == row["gene"] and accession in (f["uniprot"], f["uniprot"].split("-")[0])
                    for f in forms.values())
                or (row["variant"] != "WT" and (row["gene"], row["variant"]) not in variants)):
            raise ValueError(f"Check linked accession or variant for {row['pdb']}")


def check_date(value, key):
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value) or date.fromisoformat(value) > REVIEW:
        raise ValueError(f"Invalid date or later than evidence cutoff in {key}")


def count_pair(row, denominator):
    n, total = row["positive"], row[denominator]
    if type(n) is not int or type(total) is not int or total <= 0 or not 0 <= n <= total:
        raise ValueError(f"Invalid numerator or denominator for {row['id']}")


def check_clinical(root, data, sources):
    trials = {r["id"]: r for r in data["trials"]}
    for key, trial in trials.items():
        registry, stamp = trial["registry"], trial["statusDate"]
        if registry.startswith("NCT"):
            ref = registry.lower()
            if (not re.fullmatch(r"NCT[0-9]{8}", registry) or ref not in trial["refs"]
                    or not sources[ref]["url"].endswith(registry)
                    or "Record verified " + stamp not in sources[ref]["locator"]):
                raise ValueError(f"Check registry and verification month for {key}")
            check_date(stamp + "-01", key)
        elif not ((registry == "No verified trial ID for this analysis" and stamp == "Not applicable")
                  or (re.fullmatch(r"ChiCTR[0-9]+", registry) and stamp == "Unavailable")):
            raise ValueError(f"Unrecognized registry or verification date for {key}")
        ratio = re.match(r"([0-9]+)/([0-9]+)\b(?: \(([0-9]+(?:\.[0-9]+)?)%\))?",
                         trial["estimate"].replace(",", ""))
        if ratio or trial["positive"] is not None or trial["total"] is not None:
            count_pair(trial, "total")
            if not ratio or (int(ratio[1]), int(ratio[2])) != (trial["positive"], trial["total"]):
                raise ValueError(f"Reported estimate differs from counts in {key}")
            if ratio[3]:
                # Only compare the leading fraction when its own rounded percentage is reported.
                precision = len(ratio[3].partition(".")[2])
                actual = trial["positive"] * 100 / trial["total"]
                if abs(actual - float(ratio[3])) > 0.5 * 10 ** -precision:
                    raise ValueError(f"Reported percentage differs from counts in {key}")
    for case in data["cases"]:
        text_list(case["trialIds"], "trialIds")
        if set(case["trialIds"]) - trials.keys():
            raise ValueError(f"Unknown trial in {case['id']}")
    for row in data["authorizations"] + data["drugs"]:
        check_date(row["date"], row["id"])
    for drug in data["drugs"]:
        registries = [sources[k] for k in drug["refs"] if k.startswith("nct")]
        if registries and not any(drug["date"] in r["locator"] for r in registries):
            raise ValueError(f"Study update date differs from registry in {drug['id']}")

    with local_input(root, "data/evidence.csv").open(encoding="utf-8", newline="") as file:
        original = list(csv.DictReader(file))
    if set(PILOT_TRIALS) != {r["id"] for r in original} or len(original) != len(PILOT_TRIALS):
        raise ValueError("Missing or duplicate pilot comparison")
    for row in original:
        key = row["id"]
        trial = trials.get("c-" + key)
        number = PILOT_TRIALS[key]
        interval = f"95% CI {row['low']}–{row['high']}%"
        if (not trial or row["source"] != str(number) or PILOT_SOURCES[number - 1] not in trial["refs"]
                or any(row[k] != str(trial[k]) for k in ("gene", "disease", "endpoint", "positive", "total"))
                or not trial["cutoff"].startswith(row["cutoff"])
                or (row["low"] or row["high"]) and interval not in trial["uncertainty"]):
            raise ValueError(f"Mismatch with pilot observation {key}")


def check_cohorts(data, sources):
    cohorts = {r["id"]: r for r in data["cohorts"]}
    genes = {r["gene"] for r in data["isoforms"]}
    for key, cohort in cohorts.items():
        if (type(cohort["eligible"]) is not int or cohort["eligible"] <= 0
                or cohort["unit"] not in ("Specimens", "Patients")
                or cohort["url"] not in {sources[k]["url"] for k in cohort["refs"]}):
            raise ValueError(f"Check cohort denominator, unit or source for {key}")
    counts = {}
    pairs = set()
    partner_totals = {}
    for r in data["frequencies"]:
        count_pair(r, "eligible")
        key = (r["cohortId"], r["gene"], r["allele"])
        cohort = cohorts.get(key[0])
        if (key in counts or r["gene"] not in genes or not cohort or r["eligible"] != cohort["eligible"]
                or r["refs"] != cohort["refs"]):
            raise ValueError(f"Duplicate frequency or inconsistent cohort for {r['id']}")
        counts[key] = r["positive"]
    for r in data["comutations"]:
        key = (r["cohortId"], r["gene"], r["partner"])
        cohort = cohorts.get(key[0])
        cells = [r[k] for k in ("both", "rasOnly", "partnerOnly", "neither")]
        if (key in pairs or not cohort or cohort["unit"] != "Specimens" or r["refs"] != cohort["refs"]
                or any(type(n) is not int or n < 0 for n in cells) or sum(cells) != cohort["eligible"]
                or sum(cells[:2]) != counts.get((key[0], key[1], "Any hotspot"))):
            raise ValueError(f"Duplicate or inconsistent co-occurrence table for {r['id']}")
        total = r["both"] + r["partnerOnly"]
        if partner_totals.setdefault((r["cohortId"], r["partner"]), total) != total:
            raise ValueError(f"Inconsistent partner total across RAS genes for {r['id']}")
        pairs.add(key)
    # Independent selectors offer every combination of the available choices.
    cohorts_with_pairs, ras_genes, partners = map(set, zip(*pairs))
    for cohort in cohorts_with_pairs:
        for gene in ras_genes:
            for partner in partners:
                if (cohort, gene, partner) not in pairs:
                    raise ValueError(f"Missing co-occurrence table for {cohort} {gene} and {partner}")


def read_examples(root, exercises):
    tables = {name for name in LAB_FILES if name.endswith(".csv")}
    names = [row["file"] for row in exercises]
    if len(names) != len(set(names)) or set(names) != tables:
        raise ValueError("Exercise files and allowlisted examples differ")
    examples = {}
    for name in names:
        with local_input(root, name).open(encoding="utf-8", newline="") as file:
            rows = list(csv.DictReader(file))
        if not rows or any(row.get("origin") != "synthetic" or None in row or None in row.values() for row in rows):
            raise ValueError(f"Expected complete synthetic records in {name}")
        examples[name] = rows
    return examples


def data_url(mime, payload):
    return f"data:{mime};base64," + base64.b64encode(payload).decode("ascii")


def checked_model(root, row):
    pdb = row["pdb"]
    if (not re.fullmatch("[A-Z0-9]{4}", pdb) or row["file"] != pdb + ".json"
            or row["id"] != "t-structure-" + pdb.lower()):
        raise ValueError(f"Invalid structure filename for {pdb}")
    model = json.loads(local_input(root, "data/structures/" + row["file"]).read_bytes())
    fields(model, "id refs source sha256 units species method resolution ligand nucleotide chain notes "
                  "atoms bonds contacts trace residues chainNames",
           ("refs", "atoms", "bonds", "contacts", "trace", "residues", "chainNames"))
    if (model["id"] != pdb or model["units"] != "Å" or model["source"] != f"https://files.rcsb.org/download/{pdb}.cif"
            or not re.fullmatch("[0-9a-f]{64}", model["sha256"]) or model["refs"] != ["pdb" + pdb]
            or not set(model["refs"]) <= set(row["refs"]) or row["ligand"].split()[0] != model["ligand"]
            or any(model[k] != row[k] for k in ("species", "resolution", "chain"))
            or model["chainNames"].get(row["chain"]) != row["gene"]):
        raise ValueError(f"Structure metadata mismatch for {pdb}")
    trace, residues = model["trace"], model["residues"]
    if trace.keys() != residues.keys() or trace.keys() != model["chainNames"].keys():
        raise ValueError(f"Missing chain mapping for {pdb}")
    for chain, points in trace.items():
        mapping = residues[chain]
        if (not points or len(points) != len(mapping) or any(len(p) != 4 or not all(map(math.isfinite, p)) for p in points)
                or any(len(r) != 3 or type(r[2]) is not int or r[2] <= 0 or r[0] != p[0] for p, r in zip(points, mapping))
                or len({r[2] for r in mapping}) != len(points)):
            raise ValueError(f"Invalid residue mapping or backbone coordinates for {pdb} chain {chain}")
    if row["variant"] != "WT":
        variant = row["variant"]
        position = int(variant[1:-1])
        mapped = {n: code for _, code, n in residues[row["chain"]]}
        if position in mapped and mapped[position] != AMINO_ACIDS[variant[-1]]:
            raise ValueError(f"Substitution disagrees with coordinates in {pdb}")

    atoms = model["atoms"]
    for atom in atoms:
        fields(atom, "serial chain residue number atom element xyz group", ("serial", "number", "xyz"))
        if len(atom["xyz"]) != 3 or not all(map(math.isfinite, atom["xyz"])):
            raise ValueError(f"Invalid atom coordinates in {pdb}")
    groups = {atom["group"] for atom in atoms}
    if ("protein" not in groups or not groups & {"partner", "nucleotide", "ligand"}
            or not model["bonds"] or not model["contacts"]):
        raise ValueError(f"Incomplete active site in {pdb}")
    for contact in model["contacts"]:
        fields(contact, "a b distance type", ("a", "b", "distance"))
    for a, b in model["bonds"] + [[c["a"], c["b"]] for c in model["contacts"]]:
        if a == b or any(type(i) is not int or not 0 <= i < len(atoms) for i in (a, b)):
            raise ValueError(f"Invalid atom index in {pdb}")
    for contact in model["contacts"]:
        a, b = atoms[contact["a"]], atoms[contact["b"]]
        # Source distances were rounded to the nearest 0.001 Å.
        if not math.isclose(math.dist(a["xyz"], b["xyz"]), contact["distance"], abs_tol=0.0005):
            raise ValueError(f"Contact distance disagrees with coordinates in {pdb}")
    return model


def embed_structures(root, data):
    data["structures"] = {row["pdb"]: checked_model(root, row) for row in data["complexes"]}
    data["images"] = {}
    for row in data["drugs"]:
        cid, key, formula, name = (row[k] for k in ("cid", "inchikey", "formula", "structure"))
        if any((cid, key, formula, name)) and (not cid.isdigit() or "t-pc" + cid not in row["refs"]
                or not formula or not re.fullmatch("[A-Z]{14}-[A-Z]{10}-[A-Z]", key)):
            raise ValueError(f"Check chemical identifiers in {row['id']}")
        if not name:
            continue
        if not re.fullmatch(r"[a-z0-9-]+\.png", name) or name != row["id"].removeprefix("t-drug-") + ".png":
            raise ValueError(f"Invalid drawing filename {name}")
        payload = local_input(root, "data/structures/" + name).read_bytes()
        with Image.open(io.BytesIO(payload), formats=["PNG"]) as image:
            image.verify()
        data["images"][name] = data_url("image/png", payload)


def standalone(root, data):
    template = local_input(root, "src/index.html").read_text(encoding="utf-8")
    tokens = {
        "/*STYLE*/": local_input(root, "src/style.css").read_text(encoding="utf-8"),
        "/*APP*/": local_input(root, "src/app.js").read_text(encoding="utf-8"),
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


def evidence_files(root, data):
    tables = {name + ".csv": evidence_csv(name, data) for name in TABLES}
    files = {"output/data/" + name: content for name, content in tables.items()}
    files["output/data/" + EVIDENCE] = archive(tables.items())
    files["output/data/" + LABS] = archive(
        (name, local_input(root, name).read_bytes())
        for name in (*LAB_FILES, *("examples/" + n for n in atlas_examples.NATIVE))
    )
    return files


def downloads(root, data, guide):
    files = evidence_files(root, data)
    files["output/pdf/" + GUIDE] = guide
    labels = {k + ".csv": (v[0], "text/csv;charset=utf-8") for k, v in TABLES.items()}
    labels[EVIDENCE] = ("All evidence tables", "application/zip")
    labels[LABS] = ("Synthetic exercises in Python, R, Rust and Python + Rust", "application/zip")
    labels[GUIDE] = ("Printable reference guide", "application/pdf")
    data["downloads"] = []
    for path, payload in files.items():
        name = Path(path).name
        label, mime = labels[name]
        data["downloads"].append({"name": name, "label": label, "uri": data_url(mime, payload)})
    return files


def references(sources):
    lines = [
        "# RAS atlas sources and methods",
        "",
        "This educational narrative review includes selected evidence available by **22 December 2026**. "
        "It connects molecular experiments, cancer cohorts, clinical observations and computational examples. "
        "Selection was purposive. The review cannot establish comparative effectiveness or guide an individual treatment decision.",
        "",
        "## Search and selection",
        "",
        "1. **Discovery and mechanism.** Searches paired Harvey, Kirsten and neuroblastoma with the original RAS reports. "
        "Further searches combined KRAS, NRAS or HRAS with SOS, GAP, NF1, RAF, hydrolysis, splice forms, "
        "palmitoylation, nanoclusters, PI3K, RAC1, YAP, metabolism and immune signaling. "
        "PubMed, Europe PMC and primary journal records supplied identifiers, abstracts and available full texts. "
        "The locators indicate when the evidence is limited to an abstract. Separate assays retain their original units, "
        "constructs and controls, including conflicting results on KRAS G13D and NF1.",
        "2. **Structures and interventions.** Searches combined compounds, aliases and alleles with GDP, GTP, "
        "switch II, cyclophilin, RAF, dual-state inhibition, kinase activity, synthetic lethality, degradation, peptides, "
        "resistance, pharmacokinetics, FAK and combinations. We selected experimental structures spanning nucleotide "
        "states, proteins and binding modes. Primary pharmacology and mechanism reports took priority. "
        "Selected sponsor presentations supplement incomplete publications. Negative outcomes and the conflicting "
        "STK33 results are retained. A compound date refers to the study update, paper or label review as applicable.",
        "3. **Clinical studies.** Starting with the original observations and six cases, searches combined gene, "
        "allele, disease, drug and trial names with response, resistance, biomarker, cutoff and survival. There was no "
        "lower publication-year limit. PubMed and Europe PMC records, investigator conference tables, ClinicalTrials.gov "
        "v2 study records, FDA notices, letters, reviews, withdrawals and prescribing information were checked. The "
        "study-wide status can differ from the status of a particular arm. For ChiCTR2200059986 the identifier comes "
        "from ASCO abstract 8520 and live recruitment remains unverified. Overlapping updates, null results and "
        "different analysis populations are labeled. Rounded percentages alone do not supply response counts.",
        "4. **Recent evidence.** A PubMed update used dates of entry from 1 November through 22 December 2026 "
        "and searched titles for KRAS, NRAS, HRAS, RAS or selected inhibitor names. Primary records were checked "
        "for the measured population and endpoint. Publication and indexing dates can differ. The study cutoff, "
        "registry verification month and date of a regulatory action answer separate questions.",
        "5. **Original comparisons.** The first twelve entries retain the [original source numbers](index.html#source-1). "
        "The wild-type rates use Johnson and colleagues, Table 1, with the authors’ 68% confidence limits. "
        "The [four original observations](data/evidence.csv) retain the two March 2021 CodeBreaK 100 cohorts, "
        "the diagnostic leukemia series and the selected tipifarnib population. The two disease cohorts were enrolled separately.",
        "",
        "## Cohort methods and credits",
        "",
        "1. **The Cancer Genome Atlas.** Results are based in part on data from the "
        "[TCGA Research Network](https://www.cancer.gov/tcga) accessed via [cBioPortal](https://www.cbioportal.org/) "
        "on 22 December 2026. The PanCancer Atlas 2018 project records retain each portal import date. "
        "The [optional extraction script](collect_landscape.py) uses each study’s sequenced sample list and mutation "
        "profile. It excludes explicit germline calls and retains calls with unspecified status. The denominator is "
        "the number of profiled specimens. List membership does not guarantee coverage at each base.",
        "2. **Call definitions.** For KRAS, NRAS and HRAS, count a reported missense substitution at residue 12, 13, "
        "61, 117 or 146 once per specimen. The combined count uses the union across the five positions for each gene. "
        "The partner definition accepts missense, nonsense, nonstop, splice-site, translation-start, frameshift and "
        "in-frame insertions or deletions. It excludes isolated splice-region calls, copy changes and rearrangements. "
        "Each two-by-two table describes specimens. Two calls can belong to different cells.",
        "3. **AACR Project GENIE.** We acknowledge the American Association for Cancer Research and the institutions "
        "contributing to [Project GENIE](https://aacrprojectgenie.org/). "
        "Only published aggregates from the Raji, Pilco-Janeta and Ganatra studies are reproduced. No individual "
        "GENIE records are included. Clinical panels, patient eligibility and mutation definitions vary. "
        "Patients in different reports can overlap. The pancreatic series omits the inconsistent Other category. "
        "A missing comparison indicates unavailable evidence. A measured zero means that no qualifying event was counted.",
        "",
        "## Reading and reusing the evidence",
        "",
        "1. **Sequences.** HGNC identifies genes. Human UniProtKB sequences are reproduced unchanged under "
        "[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with attribution to the UniProt Consortium. "
        "Tail excerpts start at residue 167. Versioned RefSeq identifiers distinguish coding sequences. "
        "The selected proteins do not exhaust the annotated transcripts.",
        "2. **Coordinates.** The [RCSB Protein Data Bank](https://www.rcsb.org/) provides experimental coordinate "
        "data under CC0. See [Berman et al.](https://doi.org/10.1093/nar/28.1.235). The coordinate extracts keep selected atoms, mapped residues, bonds and distances. "
        "Distances describe geometry and cannot specify binding energy. Consult each accession for the full model, "
        "construct differences, alternative conformations and missing positions.",
        "3. **Chemical drawings.** PubChem images correspond to the cited compound identifiers. The darlifarnib "
        "diagram is adapted from [EMBL-EBI ChEMBL](https://www.ebi.ac.uk/chembl/) record CHEMBL6164353, "
        "converted from an RDKit SVG to PNG and shared under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). "
        "No drawing is assigned to an unresolved stereoisomer or to a profile without a defined small-molecule structure.",
        "4. **Downloads.** In the [evidence archive](output/data/RAS-evidence.zip), rows link to this bibliography "
        "by source ID. In each CSV the lines within refs, locators and urls correspond in order. "
        "Chapter sections and quiz questions are numbered from one. Quiz answers use a zero-based index into "
        "line-separated choices. Empty numeric cells indicate a quantity that was unavailable or inapplicable. "
        "Use the accompanying uncertainty and limitation fields. The [analysis exercises](output/data/RAS-examples.zip) "
        "use synthetic observations. See their [instructions](examples/README.md) for assumptions.",
        "",
        "## Numbered bibliography",
        "",
    ]
    for number, source in enumerate(sources, 1):
        title = re.sub(r"([\\*_\[\]])", r"\\\1", escape(source["title"], quote=False))
        locator = escape(source["locator"].rstrip("."), quote=False)
        lines.append(f"{number}. **{source['id']}** · {source['author']} ({source['year']}). "
                     f"[{title}](<{source['url']}>) · {source['kind']}. {locator}.")
    return ("\n".join(lines) + "\n").encode("utf-8")


def outputs(root):
    from build_guide import build_guide

    data = read_data(root)
    embed_structures(root, data)
    files = downloads(root, data, build_guide(data))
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
    print(f"Offline RAS atlas, {len(TABLES)} CSV tables, both archives, guide and references verified.")


if __name__ == "__main__":
    main()
