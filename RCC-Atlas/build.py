"""Rebuild the offline RCC reader, clinical evidence, exercises and printable reference."""

import argparse
import base64
import csv
import io
import json
from datetime import date
from itertools import combinations, product
import re
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

import collect_cohorts as cohorts
from data.structures.geometry import read_model

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent
GUIDE = "RCC-reference-guide.pdf"
EVIDENCE = "RCC-evidence.zip"
EXAMPLES = "RCC-examples.zip"
EXAMPLE_TABLES = ("mutations", "observations", "sampling", "pairs", "trials", "exercises", "sources")
TABLES = {
    "sources": ("Numbered sources and locators", "number id author year title kind url locator"),
    "chapters": ("Reading sections", "number chapter question takeaway section title text refs"),
    "quizzes": ("Questions and explanations", "number quiz question choices correct explanation refs"),
    "sites": ("Kidney and nephron anatomy", "id name pattern clue comparison limitation refs"),
    "assays": ("Tests, stains and interpretation", "id name material observation interpretation limitation refs"),
    "subtypes": ("Renal tumor types and differential diagnoses", "id name gene finding mechanism context assay limitation refs"),
    "variants": ("Protein and transcript examples", "id gene exon region alteration role evidence limitation refs"),
    "pathways": ("Signaling and metabolism", "id name stimulus steps model evidence limitation refs"),
    "specimens": ("Fictional pathology exercises", "id name presentation findings question choices correct explanation refs"),
    "structures": ("Structures and coordinate provenance", "id pdb gene chain name species method resolution assembly drug component componentChain componentNumber componentAtoms target defaultPosition highlights overview limitation url sha256 retrieved license refs"),
    "chains": ("Chains, modeled segments and missing atoms", "id pdb chain name accession start end refs modeled segments missing incomplete"),
    "measurements": ("Nearest heavy atoms by position (Å)", "id pdb chain position residue state missingAtoms proteinAtom target targetAtom distance unit refs"),
    "oxygen": ("Qualitative oxygen sensing model", "id oxygen vhl inhibition hydroxylation turnover stabilized hif1Active hif2Active explanation refs"),
    "cohorts": ("Study populations and counting units", "id name study people unit scope basis limitation refs"),
    "inputs": ("Input versions, rights and digests", "id name release query license scope sha256 refs retrieved"),
    "availability": ("GDC file availability by case", "id cohortId assay label eligible available missing filter refs"),
    "overlaps": ("GDC file intersections by case", "id cohortId left right eligible leftCount rightCount either both leftOnly rightOnly neither refs"),
    "histology": ("Reviewed TCGA histologies and assay flags", "id histology eligible maf copy rna mirna joint movedFromKirc refs"),
    "mutations": ("TCGA listed events by inclusion rule", "id groupId gene selection eligible included annotated unlisted excluded refs"),
    "observations": ("Reported groups, measurements and denominators", "id cohortId measurement population count eligible unit interpretation refs"),
    "programs": ("CPTAC gene set medians", "id name genes tumorMedian normalMedian refs"),
    "pairs": ("CPTAC gene-wise RNA and protein summaries", "id symbol rnaLog2FC proteinLog2FC tumorRho normalRho programs refs"),
    "trials": ("Trial analyses and evidence limits", "id study registry phase design setting biomarker regimen comparator population assessment endpoint positive total estimate uncertainty cutoff safety limitation refs"),
    "drugs": ("Therapy profiles", "id name aliases target mechanism evidence context safety limitation refs"),
    "actions": ("Selected US regulatory actions", "id date jurisdiction regimen scope evidence limitation refs"),
    "cases": ("Fictional case histories", "stage time observation interpretation id name question conclusion limitation refs"),
    "labs": ("Interactive labs and assumptions", "id name summary limitation refs"),
    "sampling": ("Fictional regional tests and simulated truth", "id region feature event call status truth branch reason refs"),
    "diagnosticSteps": ("Fictional specimen context", "id specimenId history morphology refs"),
    "mixture": ("Fictional expression profiles", "id marker assay tumor vascular immune unit refs"),
    "scenarios": ("Fictional tumor extent (cm)", "id sizeCm extent category explanation refs"),
    "contexts": ("Staging and prognostic questions", "id name metastasis model features caution refs"),
    "visits": ("Fictional courses, eGFR and hemoglobin", "id series name month time imaging egfr hemoglobin symptom interpretation refs"),
    "trialReads": ("Worked comparisons", "id first second question answer refs"),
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


def read_coordinates(root, data):
    inputs, chains, measures, models = data["chains"], [], [], {}
    for model in data["structures"]:
        pdb = model["pdb"]
        if not re.fullmatch("[0-9A-Z]{4}", pdb) or pdb in models:
            raise ValueError(f"Invalid or repeated PDB accession {pdb}")
        path = root / "data/structures" / f"{pdb}.pdb"
        if path.resolve() != path:
            raise ValueError(f"Expected a local coordinate file for {pdb}")
        selected = [row for row in inputs if row["pdb"] == pdb]
        models[pdb], summaries, positions = read_model(path.read_bytes(), model, selected)
        if not set([model["defaultPosition"], *model["highlights"]]) <= {p["position"] for p in positions}:
            raise ValueError(f"Position outside the deposited construct for {pdb}")
        chains.extend(summaries)
        measures.extend(positions)
    if len(chains) != len(inputs):
        raise ValueError("Unmatched structure chain")
    data.update(chains=chains, measurements=measures, coordinates=models)


def validate_cohorts(data):
    populations = {r["id"]: r["people"] for r in data["cohorts"]}
    for r in data["observations"]:
        count, eligible = r["count"], r["eligible"]
        if (r["cohortId"] not in populations or count < 0
                or eligible is not None and not 0 <= count <= eligible):
            raise ValueError(f"Invalid study count in {r['id']}")

    # Recreate the assay grid from the marginal and union counts, including comparisons
    # of nested file types. These are counts of cases, not individual assay results.
    projects = cohorts.PROJECT_IDS
    single = {(r["cohortId"], r["assay"]): r["available"] for r in data["availability"]}
    pairs = {(r["cohortId"], r["left"], r["right"]): r["either"] for r in data["overlaps"]}
    queries = {(): {p: populations[g] for p, g in projects.items()}}
    for a in cohorts.ASSAYS:
        queries[(a,)] = {p: single[g, a] for p, g in projects.items()}
    for a, b in combinations(cohorts.ASSAYS, 2):
        queries[(a, b)] = {p: pairs[g, a, b] for p, g in projects.items()}
    expected, overlaps = cohorts.availability(queries)
    if expected != data["availability"] or overlaps != data["overlaps"]:
        raise ValueError("Review GDC file filters, counts and assay intersections")

    groups = {r["id"]: r for r in data["histology"]}
    main = {"g-hist-clear", "g-hist-pap", "g-hist-chromo"}
    if sum(groups[k]["eligible"] for k in main) != populations["g-integrated"]:
        raise ValueError("Reviewed histology counts do not partition the integrated population")
    for field in ("eligible", "maf", "copy", "rna", "mirna", "joint"):
        if sum(groups[k][field] for k in groups.keys() - main) != groups["g-hist-pap"][field]:
            raise ValueError(f"Nested papillary groups disagree for {field}")
    for r in groups.values():
        if not (0 < r["joint"] <= min(r["maf"], r["copy"], r["rna"])
                and max(r["maf"], r["copy"], r["rna"], r["mirna"]) <= r["eligible"]):
            raise ValueError(f"Incompatible assay groups for {r['id']}")
    mutations = {(r["groupId"], r["gene"], r["selection"]): r for r in data["mutations"]}
    genes = {r["gene"] for r in data["mutations"]}
    if len(mutations) != len(data["mutations"]) or set(mutations) != set(product(groups, genes, ("maf", "joint"))):
        raise ValueError("Every selectable histology and gene needs both assay selections")
    for (group, gene, selection), r in mutations.items():
        total, n, listed = r["eligible"], r["included"], r["annotated"]
        if (total != groups[group]["eligible"] or n != groups[group][selection]
                or not 0 <= listed <= n or listed + r["unlisted"] != n or n + r["excluded"] != total):
            raise ValueError(f"Check mutation denominator for {r['id']}")
        if selection == "joint":
            base = mutations[group, gene, "maf"]
            if listed > base["annotated"] or r["unlisted"] > base["unlisted"]:
                raise ValueError(f"Joint assay must be a subset of MAF inclusions for {r['id']}")
    cohorts.validate_pairs(data["pairs"])
    names = [r["name"] for r in data["programs"][1:]]
    if (set(names) != {key for pair in data["pairs"] for key in pair["programs"]}
            or cohorts.summarize(data["pairs"], names) != data["programs"]):
        raise ValueError("CPTAC membership or median differs from the gene table")


def validate_labs(data):
    # Both visual states and the exported simulation must retain unmeasured calls.
    tests = set()
    for row in data["sampling"]:
        key = row["feature"], row["region"]
        call = row["call"]
        labels = {None: "Failed", 0: "Assessed absent", 1: "Detected"}
        if (key in tests or labels.get(call) != row["status"] or row["truth"] not in (0, 1)
                or call is not None and row["truth"] != call):
            raise ValueError(f"Check call, status and simulated truth for {row['id']}")
        tests.add(key)
    if tests != set(product({feature for feature, _ in tests}, "ABC")):
        raise ValueError("Missing regional test. Keep a failed test as a row with a null call.")
    cases = [r["specimenId"] for r in data["diagnosticSteps"]]
    if sorted(cases) != sorted(r["id"] for r in data["specimens"]):
        raise ValueError("Each diagnostic file requires a single specimen")
    for r in data["oxygen"]:
        oxygen = r["oxygen"] == "Available"
        vhl, blocked = r["vhl"] == "Functional", r["inhibition"] == "On"
        stable = not (oxygen and vhl)
        flags = [r[k] for k in ("hydroxylation", "turnover", "stabilized", "hif1Active", "hif2Active")]
        if (r["id"] != f"m-oxygen-{int(oxygen)}{int(vhl)}{int(blocked)}"
                or flags != [oxygen, not stable, stable, stable, stable and not blocked]):
            raise ValueError(f"Inconsistent oxygen state {r['id']}")
    if {r["id"][-3:] for r in data["oxygen"]} != {"".join(p) for p in product("01", repeat=3)}:
        raise ValueError("Every combination of oxygen, VHL and inhibition needs a reading")
    for series in {r["series"] for r in data["visits"]}:
        visits = [r for r in data["visits"] if r["series"] == series]
        months = [r["month"] for r in visits]
        if len(months) < 2 or months[0] != 0 or sorted(set(months)) != months:
            raise ValueError(f"Check visit order for {series}")
        for r in visits:
            if any((r[k] is None) != (r["imaging"] == "Visit missed") for k in ("egfr", "hemoglobin")):
                raise ValueError(f"Check missing visit data for {r['id']}")
    trials = {r["id"] for r in data["trials"]}
    pairs = set()
    for r in data["trialReads"]:
        pair = frozenset([r["first"], r["second"]])
        if len(pair) != 2 or not pair <= trials or pair in pairs:
            raise ValueError(f"Check trial comparison {r['id']}")
        pairs.add(pair)

def validate(data):
    ids = set()
    for table, (_, cols) in TABLES.items():
        expected = set(cols.split())
        if table != "quizzes" and not data.get(table):
            raise ValueError(f"No rows for {table}")
        for row in rows(data, table):
            if row.keys() != expected:
                raise ValueError(f"Review {table} fields: {sorted(row.keys() ^ expected)}")
            if "id" in row and table != "cases":
                key = row["id"]
                if not re.fullmatch("[a-z0-9-]+", key) or key in ids:
                    raise ValueError(f"Repeated or invalid ID {key}")
                ids.add(key)
            if "correct" in row:
                choices = row["choices"]
                if (len(set(choices)) < 2 or not 0 <= row["correct"] < len(choices)
                        or not row["explanation"].strip()):
                    raise ValueError(f"Check answer for {row['question']}")
    if [r["number"] for r in data["chapters"]] != list(range(1, 31)):
        raise ValueError("The six reading groups need chapters 1 through 30 in order")
    for r in data["chapters"]:
        if not r["sections"] or not r["quizzes"] or not r["question"]:
            raise ValueError(f"Incomplete chapter {r['number']}")
    for r in data["cases"]:
        if (r["id"] in ids or len(r["stages"]) < 3 or not r["question"]
                or not all(s["observation"] and s["interpretation"] for s in r["stages"])):
            raise ValueError(f"Check stages and case ID for {r['id']}")
        ids.add(r["id"])
    for r in data["actions"]:
        date.fromisoformat(r["date"])
    for r in data["trials"]:
        n, total = r["positive"], r["total"]
        if n is None and total is None:
            continue
        if (type(n) is not int or type(total) is not int or not 0 <= n <= total or total == 0
                or "response" not in r["endpoint"].lower() or "protocol only" in r["design"].lower()):
            raise ValueError(f"Check explicit response counts for {r['id']}")
    validate_cohorts(data)
    validate_labs(data)


def read_data(root=ROOT):
    data = {}
    for name in ("biology", "clinical", "models", "cohorts", "teaching"):
        content = json.loads(read_text(root, "data/" + name + ".json"))
        for key, items in content.items():
            if key not in TABLES or key in ("quizzes", "measurements") or not isinstance(items, list):
                raise ValueError(f"Unexpected table {key} in {name}")
            data.setdefault(key, []).extend(items)
    data["chapters"].sort(key=lambda chapter: chapter["number"])
    read_coordinates(root, data)
    validate(data)
    resolve_sources(data)
    return data


def evidence_csv(data, name):
    fields = TABLES[name][1].split()
    stream = io.StringIO(newline="")
    writer = csv.DictWriter(stream, fieldnames=fields)
    writer.writeheader()
    for record in rows(data, name):
        row = {}
        for key, value in record.items():
            if isinstance(value, list):
                value = " | ".join(map(str, value))
            if isinstance(value, str) and re.match(r"^\s*[=+@-]", value):
                raise ValueError(f"Unsafe spreadsheet prefix in {name}.{key}")
            row[key] = value
        writer.writerow(row)
    return stream.getvalue().encode("utf-8-sig")

def archive(entries):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w") as bundle:
        for name, content in entries.items():
            info = zipfile.ZipInfo(name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            bundle.writestr(info, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()


def table_guide():
    guide = """# Renal cell carcinoma · Evidence tables

Evidence through 28 December 2026 · Educational use

Read `sources.csv` first. Its `number` matches the guide and reader. Join the IDs in `refs` to `sources.id` for exact URLs and locations. A reference identifies evidence for the topic or assumption, including when a case or model is fictional.

Each UTF-8 CSV has a header and a byte-order mark. Import text identifiers and gene names as text. List fields use ` | ` between values. A blank numeric value is unavailable or inapplicable. Preserve an explicit zero. The row key is `id` except for chapter sections (`number` and `section`), quizzes (`number` and `quiz`) and case stages (`id` and `stage`). A quiz or specimen `correct` index starts at zero.

## How to read the measurements

1. `inputs` records provenance, retrieval dates, licenses and hashes. The GDC records describe cases with files in a category or filter. `overlaps` uses set unions to count cases with both. Join `cohortId` to `cohorts.id`. Populations may overlap.
2. `mutations.groupId` refers to `histology.id`. The annotation file inclusion flag is `maf`. The `joint` selection also requires copy number and messenger RNA. Use `annotated / included` for the fraction with an entry. A blank gene field in the article workbook does not guarantee a negative test. The Methods mention 804 exomes while histology rows and flags support 803. Papillary subgroups are nested.
3. `pairs` holds gene-wise Spearman correlations and log₂ changes for tumor relative to adjacent tissue. `normalRho` refers to adjacent kidney. The 7,026 names in Table S4 agree with the Methods. Results mention 7,027 pairs. Program membership can overlap.
4. In `measurements` use the accession, chain and author residue number together. The shortest distance in ångströms is computed from deposited heavy atoms. An unknown position has a blank distance. A partial position can lack a closer atom. The binary oxygen states model possible protein pairing.
5. Trial IDs identify reports or analyses. Registry numbers can recur for follow-up, subgroups or different endpoints. `positive` and `total` are explicit arm or group response counts only where the source supports both. Do not impute events from rounded rates, pool overlapping analyses or rank regimens across trials. US regulatory actions have a distinct date and scope.
6. Diagnostic examples, cases, sampling, mixture profiles, extent scenarios and visits are fictional. In `sampling`, 1 means detected, 0 means assessed absent and a blank call means a failed assay. `truth` is the simulated state even when the test failed. Mixture values are linear arbitrary units within each assay. Visit month is relative to baseline. Estimated filtration is in mL/min/1.73 m² and hemoglobin in g/dL. Blank visits are gaps.
7. `trialReads.first` and `trialReads.second` identify trial rows. `diagnosticSteps.specimenId` identifies a specimen. The clinical examples and models support interpretation only. No personal treatment recommendation is implied.

## Data credits

The TCGA Research Network contributed the project data. Histology and event summaries adapt Ricketts et al. Table S1. Gene summaries and program medians adapt Clark et al. Table S4. Both workbooks are used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Other published counts are factual summaries. No participant-level data or article files are included. Original coordinates for 1LM8 and 7W80 are from the wwPDB archive under CC0. The coordinates and rights statements are linked in the source index.

## Table directory

"""
    return (guide + "".join(f"{i}. [{key}.csv]({key}.csv) · {label}\n"
                            for i, (key, (label, _)) in enumerate(TABLES.items(), 1))).encode()


def add_downloads(root, data, guide):
    tables = {name + ".csv": evidence_csv(data, name) for name in TABLES}
    examples = {"examples/" + k: read_text(root, "examples/" + k).encode()
                for k in ("README.md", "rcc_lab.py", "rcc_lab.R")}
    examples.update({"output/data/" + k + ".csv": tables[k + ".csv"] for k in EXAMPLE_TABLES})
    examples.update(atlas_examples.files(root, "examples/"))
    files = {f"output/pdf/{GUIDE}": guide,
             f"output/data/{EVIDENCE}": archive({"README.md": table_guide(), **tables}),
             f"output/data/{EXAMPLES}": archive(examples)}
    files.update({"output/data/" + name: payload for name, payload in tables.items()})
    labels = {GUIDE: "Illustrated reference guide", EVIDENCE: "All evidence tables and data notes",
              EXAMPLES: "Exercises with data · Python, R, Rust and Python + Rust"}
    labels.update({name + ".csv": label for name, (label, _) in TABLES.items()})
    data["downloads"] = []
    for path, payload in files.items():
        name = Path(path).name
        mime = {".zip": "application/zip", ".pdf": "application/pdf",
                ".csv": "text/csv;charset=utf-8"}[Path(name).suffix]
        uri = "data:" + mime + ";base64," + base64.b64encode(payload).decode("ascii")
        data["downloads"].append(dict(name=name, label=labels[name], uri=uri))
    return files


def references(sources):
    lines = ["# Renal cell carcinoma · Reference index", "",
             "Evidence through 28 December 2026. "
             "The [reader](https://gitbenlewis.github.io/reviews/RCC-Atlas/), [illustrated guide](https://gitbenlewis.github.io/reviews/RCC-Atlas/output/pdf/RCC-reference-guide.pdf) and "
             "[source table](output/data/sources.csv) use the same numbers. "
             "See the [validation report](VALIDATION_REPORT.md) for evidence boundaries and source checks. "
             "Multiple analyses, including different follow-up reports, may concern the same participants.", ""]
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
        raise SystemExit("Missing or changed RCC outputs: " + ", ".join(stale))
    print(f"RCC Atlas, {len(TABLES)} tables, printable guide, examples and sources verified.")


if __name__ == "__main__":
    main()
