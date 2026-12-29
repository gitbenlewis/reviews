"""Rebuild the offline CRC reader, clinical evidence, exercises and printable reference."""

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
GUIDE = "CRC-reference-guide.pdf"
EVIDENCE = "CRC-evidence.zip"
EXAMPLES = "CRC-examples.zip"
EXAMPLE_TABLES = ("screening", "cohorts", "availability", "overlaps", "strata", "mutations",
                  "mixture", "landmarks", "response", "exercises", "sources")
TABLES = {
    "sources": ("Numbered sources and locators", "number id author year title kind url locator"),
    "chapters": ("Reading sections", "number chapter question takeaway section title text refs"),
    "quizzes": ("Questions and explanations", "number quiz question choices correct explanation refs"),
    "sites": ("Bowel anatomy and rectal landmarks", "id name pattern clue comparison limitation refs"),
    "assays": ("Tests, stains and interpretation", "id name material observation interpretation limitation refs"),
    "subtypes": ("Colorectal lesions and histology", "id name gene finding mechanism context assay limitation refs"),
    "variants": ("Protein numbering and transcripts", "id gene exon region alteration role evidence limitation refs"),
    "pathways": ("Regulatory pathways", "id name stimulus steps model evidence limitation refs"),
    "specimens": ("Fictional pathology exercises", "id name presentation findings question choices correct explanation refs"),
    "structures": ("Deposited protein complexes", "id pdb gene chain name species method resolution assembly subject partner defaultPosition highlights overview limitation url sha256 retrieved license refs"),
    "chains": ("Protein chains and unmodeled residues", "id pdb chain name accession start end refStart modeled segments missing incomplete refs"),
    "measurements": ("Nearest observed heavy atoms by residue", "id pdb chain position reference residue state missingAtoms proteinAtom partnerChain partnerPosition partnerResidue partnerMissing partnerAtom distance unit refs"),
    "signaling": ("Qualitative pathway and binding models", "id pathway context condition steps state interpretation limitation refs"),
    "cohorts": ("Study populations and counting units", "id name study size people unit scope basis limitation refs"),
    "inputs": ("Data provenance, versions and digests", "id name release query license scope sha256 refs retrieved"),
    "availability": ("Assays by project or study", "id cohortId assay label eligible available missing filter refs"),
    "overlaps": ("Pairwise assay intersections", "id cohortId left right eligible leftCount rightCount either both leftOnly rightOnly neither refs"),
    "strata": ("Selection rules and sample counts", "id cohortId name definition samples people profiled refs"),
    "mutations": ("Gene and variant counts by eligible unit", "id groupId gene entrez variant eligible positive people positivePeople noSequence offPanel originUnspecified refs"),
    "expression": ("Matched pseudobulk RNA summaries", "id cohortId gene entrez first second firstSamples secondSamples firstPeople secondPeople paired firstMedian secondMedian pairedFirst pairedSecond difference higher equal lower unit refs"),
    "shared": ("Overlapping MSK study keys", "id first second unit shared interpretation refs"),
    "trials": ("Trial analyses and outcome definitions", "id study registry phase design setting biomarker regimen comparator population assessment endpoint positive total estimate uncertainty cutoff safety limitation refs"),
    "drugs": ("Therapies and limitations", "id name aliases target mechanism evidence context safety limitation refs"),
    "actions": ("Selected US regulatory actions", "id date jurisdiction regimen scope evidence limitation refs"),
    "cases": ("Fictional case histories", "stage time observation interpretation id name question conclusion limitation refs"),
    "labs": ("Interactive labs and assumptions", "id name summary limitation refs"),
    "screening": ("Fictional screening populations", "id population cancers sensitivity specificity assumption refs"),
    "mixture": ("Fictional linear RNA profiles", "id marker epithelial stromal immune unit refs"),
    "pelvis": ("Teaching cases for the mesorectal fascia", "id name observation meaning applies cutoffMm refs"),
    "response": ("AZUR-1 sustained clinical response", "id trial assessor role positive eligible treated lower upper noticeLower cutoff note refs"),
    "visits": ("Fictional plasma histories", "id series name caseId week result imaging interpretation refs"),
    "landmarks": ("Fictional postoperative study", "id code week4 week12 eventWeek observedThrough refs"),
    "trialReads": ("Worked trial comparisons", "id first second question answer refs"),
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
    studies = {r["id"]: r for r in data["cohorts"]}
    tests = {}
    for r in data["availability"]:
        if (r["eligible"] != studies[r["cohortId"]]["size"] or
                r["available"] + r["missing"] != r["eligible"] or min(r["available"], r["missing"]) < 0):
            raise ValueError(f"Review test coverage in {r['id']}")
        tests[r["cohortId"], r["assay"]] = r["available"]
    for r in data["overlaps"]:
        group = r["cohortId"]
        expected = cohorts.overlap(studies[group]["size"], tests[group, r["left"]],
                                   tests[group, r["right"]], r["either"])
        if any(r[k] != v for k, v in expected.items()):
            raise ValueError(f"Assay intersection differs in {r['id']}")
    for k, study in studies.items():
        filters = [a for group, a in tests if group == k]
        pairs = [frozenset([r["left"], r["right"]]) for r in data["overlaps"] if r["cohortId"] == k]
        if len(pairs) != len(set(pairs)) or set(pairs) != set(map(frozenset, combinations(filters, 2))):
            raise ValueError(f"Assay choices and intersections disagree in {k}")
    groups = {g["id"]: g for g in data["strata"]}
    for g in groups.values():
        study = studies[g["cohortId"]]
        if not (0 < g["people"] <= g["samples"] <= study["size"] and 0 <= g["profiled"] <= g["samples"]):
            raise ValueError(f"Check membership of {g['id']}")
    for r in data["mutations"]:
        group = groups[r["groupId"]]
        if not (group["samples"] - r["noSequence"] == group["profiled"] == r["eligible"] + r["offPanel"]
                and 0 <= r["originUnspecified"] <= r["positive"] <= r["eligible"] <= group["profiled"]
                and 0 <= r["positivePeople"] <= r["people"] <= min(group["people"], r["eligible"])
                and r["positivePeople"] <= r["positive"]
                and r["positive"] - r["positivePeople"] <= r["eligible"] - r["people"]):
            raise ValueError(f"Check mutation denominator for {r['id']}")
    for r in data["expression"]:
        if not (0 <= r["paired"] <= min(r["firstPeople"], r["secondPeople"])
                and r["firstPeople"] <= r["firstSamples"] and r["secondPeople"] <= r["secondSamples"]
                and r["higher"] + r["equal"] + r["lower"] == r["paired"]):
            raise ValueError(f"Review tissue pairing for {r['id']}")
        for key, denom in [("firstMedian", "firstPeople"), ("secondMedian", "secondPeople"),
                           ("pairedFirst", "paired"), ("pairedSecond", "paired"), ("difference", "paired")]:
            if (r[key] is None) != (r[denom] == 0):
                raise ValueError(f"Distinguish zero and missing values for {r['id']}")


def validate_labs(data):
    trials = {r["id"]: r for r in data["trials"]}
    for row in data["trialReads"]:
        a, b = trials[row["first"]], trials[row["second"]]
        if a is b:
            raise ValueError(f"Repeated analysis in {row['id']}")
        row["refs"] = list(dict.fromkeys(a["refs"] + b["refs"]))
    for r in data["response"]:
        t = trials[r["trial"]]
        if ((r["positive"], r["eligible"]) != (t["positive"], t["total"]) or
                not 0 <= r["positive"] <= r["eligible"] <= r["treated"] or
                not r["lower"] <= 100 * r["positive"] / r["eligible"] <= r["upper"]):
            raise ValueError(f"Review AZUR-1 numerator and eligibility in {r['id']}")
    cases = {r["id"] for r in data["cases"]}
    for r in data["visits"]:
        if r["caseId"] not in cases:
            raise ValueError(f"Unlinked visit {r['id']}")
    for v in data["landmarks"]:
        if v["eventWeek"] is not None and v["eventWeek"] > v["observedThrough"]:
            raise ValueError(f"Recurrence outside follow-up for {v['id']}")
        for week in (4, 12):
            result = v[f"week{week}"]
            if (result not in (None, "Detected", "Undetected") or
                    (result is not None and (v["observedThrough"] < week or
                                              v["eventWeek"] is not None and v["eventWeek"] <= week))):
                raise ValueError(f"Review blood result at week {week} for {v['id']}")
    fields = ("cancers", "sensitivity", "specificity")
    choices = [{row[key] for row in data["screening"]} for key in fields]
    selections = set()
    for row in data["screening"]:
        cases, n = row["cancers"], row["population"]
        if (not 0 < cases < n or any(not 0 <= row[k] <= 100 for k in ("sensitivity", "specificity"))
                or cases * row["sensitivity"] % 100 or (n - cases) * row["specificity"] % 100):
            raise ValueError("The screening example requires whole people and valid test rates")
        selections.add((cases, row["sensitivity"], row["specificity"]))
    # Each control can change independently, so every selection needs exactly one row.
    if len(selections) != len(data["screening"]) or selections != set(product(*choices)):
        raise ValueError("Missing or duplicate screening combination")


def validate(data):
    validate_labs(data)
    for table, (_, cols) in TABLES.items():
        ids = set()
        expected = set(cols.split())
        if table != "quizzes" and not data.get(table):
            raise ValueError(f"No rows for {table}")
        for row in rows(data, table):
            if row.keys() != expected:
                raise ValueError(f"Review {table} fields: {sorted(row.keys() ^ expected)}")
            if table in ("trials", "drugs", "actions", "sources"):
                for field, value in row.items():
                    if field not in ("positive", "total") and (value is None or not str(value).strip()):
                        raise ValueError(f"Missing {field} in {row['id']}")
            if "id" in row and table != "cases":
                key = row["id"]
                if not re.fullmatch("[a-zA-Z0-9-]+", key) or key in ids:
                    raise ValueError(f"Repeated or invalid ID {key}")
                ids.add(key)
            if "correct" in row:
                choices = row["choices"]
                if (len(set(choices)) < 2 or not 0 <= row["correct"] < len(choices)
                        or not row["explanation"].strip()):
                    raise ValueError(f"Check answer for {row['question']}")
    if [r["number"] for r in data["chapters"]] != list(range(1, 37)):
        raise ValueError("The six reading groups need chapters 1 through 36 in order")
    for r in data["chapters"]:
        if not r["sections"] or not r["quizzes"] or not r["question"]:
            raise ValueError(f"Incomplete chapter {r['number']}")
    ids = set()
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
    guide = """# Colorectal cancer · Evidence tables

Evidence through 28 December 2026 · Educational use

Start with `sources.csv`. Its `number` matches the reader and guide. Join entries in `refs` to `sources.id` for URLs and locations. Sources for a fictional case or a qualitative model document its assumptions.

The CSV files are UTF-8 with a byte-order mark and a header row. Import gene symbols, dates and identifiers as text. Lists use ` | ` between elements. Preserve explicit zeroes. A blank numeric cell denotes missing or inapplicable data. Keys are `id` except for chapter sections (`number` and `section`), quizzes (`number` and `quiz`) and case stages (`id` and `stage`). Correct answer indices start at zero.

## What each denominator measures

1. Join `cohortId` to `cohorts.id`. The two GDC projects count cases with open files that meet the specified filters. The four cBioPortal studies count specimens and identify people separately. In `overlaps`, add the two counts and subtract the union (`either`) to calculate `both`. Column labels `left` and `right` identify assay codes. For an assay pair, look up both codes in `availability` within the same cohort.
2. Join `mutations.groupId` to `strata.id`. Remove `noSequence` and `offPanel` from the specimen count. Divide `positive` by `eligible` for specimens, or `positivePeople` by `people` for people with any eligible positive specimen. `variant` is a protein string or `any` for qualifying changes. Exclude germline records, keep unknown origins and count qualifying specimens once per gene or variant. `originUnspecified` counts positive specimens with a qualifying call having unspecified origin. An unlisted change does not establish complete coverage or clinical wild-type status.
3. The `shared` table counts matching keys across the MSK studies. Do not add totals. Subsets can overlap. The early-onset collection includes failed sequencing and an unassigned age group. Its MSS genomic flag gives a separate selection. In `strata`, `profiled` counts successful panel or exome eligibility before gene restriction for the DNA series and RNA list membership for HTAN.
4. In `expression`, compute a median across specimens per person and tissue on the portal’s log1p CPM scale. `firstMedian` and `secondMedian` use all available people per tissue. `pairedFirst` and `pairedSecond` restrict both tissues to people with both measurements. `difference` is the median of individual second-minus-first differences among matched people. `higher`, `equal` and `lower` use that same group. Missing MUC2 measurements stay blank.
5. In `measurements` use PDB, chain and author position together. `reference` is the aligned reference position. The shortest observed heavy-atom distance is in ångströms. A partial residue could have an unobserved closer atom. Gaps carry no distance. Files cover one selected assembly per experiment, with expression tags, solvent and glycans excluded.
6. `trialReads.first` and `trialReads.second` link to `trials.id`. A trial can contribute several analyses. `positive` and `total` are explicit response counts when available. Avoid imputing counts from rounded percentages. In `response`, the 95% confidence limits are whole percentages, `noticeLower` preserves a reported discrepancy and `trial` identifies the corresponding trial result. Each assessment has its own evaluable group within the same 154 treated people.
7. Cases, specimens, screening rates, mixture profiles, pelvic findings, visits and landmark rows are fictional. The pathway states are qualitative. Screening rates are percentages. Mixture values are linear arbitrary units. The pelvic cutoff in millimetres applies to the named imaging consensus. `visits.caseId` refers to a case. Visit weeks follow surgery or, for `escape`, treatment start. Landmark weeks follow surgery. No event with observation ending before week 52 means subsequent status is unknown.

## Data credits

The TCGA Research Network contributed the underlying GDC data. The cBioPortal summaries credit TCGA, Yaeger, Cercek and Moorman and colleagues. Consult [cBioPortal’s licensing clarification](https://groups.google.com/g/cbioportal/c/j6TJOsUmdS8) and the source studies for use conditions. The portal database is generally available under [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). The derived cohort database is offered under that license where applicable. No underlying participant-level files are distributed. The [wwPDB archive](https://www.rcsb.org/pages/usage-policy) supplies the structural coordinates under CC0. See `inputs`, `structures` and `sources` for provenance.

## Table directory

"""
    return (guide + "".join(f"{i}. [{key}.csv]({key}.csv) · {label}\n"
                            for i, (key, (label, _)) in enumerate(TABLES.items(), 1))).encode()


def add_downloads(root, data, guide):
    tables = {name + ".csv": evidence_csv(data, name) for name in TABLES}
    examples = {"examples/" + k: read_text(root, "examples/" + k).encode()
                for k in ("README.md", "crc_lab.py", "crc_lab.R")}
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
    lines = ["# Colorectal cancer · Reference index", "",
             "Evidence through 28 December 2026. "
             "The [reader](https://gitbenlewis.github.io/reviews/CRC-Atlas/), [illustrated guide](output/pdf/CRC-reference-guide.pdf) and "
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
        raise SystemExit("Missing or changed CRC outputs: " + ", ".join(stale))
    print(f"CRC Atlas, {len(TABLES)} tables, printable guide, examples and sources verified.")


if __name__ == "__main__":
    main()
