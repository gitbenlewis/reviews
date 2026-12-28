"""Read public kidney cancer summaries and compare them with the frozen RCC Atlas tables."""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import itertools
import json
from pathlib import Path
import re
from statistics import median
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile

ROOT = Path(__file__).resolve().parent
GDC = "https://api.gdc.cancer.gov/"
S1 = "https://pmc-oa-opendata.s3.amazonaws.com/PMC6075733.1/NIHMS958988-supplement-2.xlsx"
S4 = "https://pmc-oa-opendata.s3.amazonaws.com/PMC7331093.1/NIHMS1597713-supplement-Table_S4.xlsx"
PROJECTS = ("TCGA-KIRC", "TCGA-KIRP", "TCGA-KICH")
PROJECT_IDS = {code: "g-" + code[-4:].lower() for code in PROJECTS}
GDC_REFS = ["g-status", "g-api"]
KIDNEY_REFS = ["g-s1", "g-ricketts"]
PROTEIN_REFS = ["g-s4", "g-clark"]


def inside(field, *values):
    return {"op": "in", "content": {"field": field, "value": list(values)}}


def group(op, *clauses):
    return {"op": op, "content": list(clauses)}


def open_files(data_type, workflow=None):
    terms = [inside("files.access", "open"), inside("files.data_type", data_type)]
    if workflow:
        terms.append(inside("files.analysis.workflow_type", workflow))
    return group("and", *terms)


# Conditions within one test describe a single file. Separate assays can be on different files.
ASSAYS = {
    "copy": ("Any copy-number data", inside("files.data_category", "Copy Number Variation")),
    "gene": ("Gene-level copy number", inside("files.data_type", "Gene Level Copy Number")),
    "ascat": ("ASCAT2 gene copies", open_files("Gene Level Copy Number", "ASCAT2")),
    "rna": ("STAR RNA counts", open_files("Gene Expression Quantification", "STAR - Counts")),
    "rppa": ("Protein array", open_files("Protein Expression Quantification")),
    "maf": ("Masked somatic calls", open_files("Masked Somatic Mutation")),
    "meth": ("Methylation values", open_files("Methylation Beta Value")),
}


def fetch(address):
    request = urllib.request.Request(address, headers={"User-Agent": "RCC-Atlas aggregate evidence check"})
    with urllib.request.urlopen(request, timeout=45) as response:
        return response.read()


def query(keys):
    terms = [ASSAYS[k][1] for k in keys]
    projects = inside("project.project_id", *PROJECTS)
    if terms:
        condition = terms[0] if len(terms) == 1 else group("or", *terms)
        projects = group("and", projects, condition)
    parameters = {"filters": json.dumps(projects, separators=(",", ":")), "size": 0,
                  "facets": "project.project_id"}
    return GDC + "cases?" + urllib.parse.urlencode(parameters)


def project_counts(payload):
    data = payload["data"]
    if payload.get("warnings") or data["hits"]:
        raise ValueError("Expected a warning-free aggregate response with no individual cases")
    # Facets may include projects outside the selected filter.
    facet = data["aggregations"]["project.project_id"]["buckets"]
    counts = {b["key"]: b["doc_count"] for b in facet if b["key"] in PROJECTS}
    if sum(counts.values()) != data["pagination"]["total"]:
        raise ValueError("Selected project counts do not reconcile with the query total")
    return {p: counts.get(p, 0) for p in PROJECTS}


def overlap(eligible, left, right, union):
    """Case intersection from a union query, without requesting or retaining case IDs."""
    if not 0 <= min(left, right) <= max(left, right) <= union <= min(eligible, left + right):
        raise ValueError("Inconsistent case counts for two assays")
    shared = left + right - union
    return dict(either=union, both=shared, leftOnly=left - shared, rightOnly=right - shared,
                neither=eligible - union)


def availability(queries):
    rows, pairs = [], []
    for project, code in PROJECT_IDS.items():
        eligible = queries[()][project]
        refs = [code + "-source", *GDC_REFS]
        for key, (label, condition) in ASSAYS.items():
            count = queries[(key,)][project]
            rows.append(dict(id=code + "-" + key, cohortId=code, assay=key, label=label,
                             eligible=eligible, available=count, missing=eligible - count,
                             filter=json.dumps(condition, separators=(",", ":")), refs=refs))
        for a, b in itertools.combinations(ASSAYS, 2):
            left, right = queries[(a,)][project], queries[(b,)][project]
            parts = overlap(eligible, left, right, queries[(a, b)][project])
            if (a, b) in (("copy", "gene"), ("copy", "ascat"), ("gene", "ascat")) and parts["rightOnly"]:
                raise ValueError(f"Unexpected copy-number nesting in {project}")
            pairs.append(dict(id=f"{code}-{a}-{b}", cohortId=code, left=a, right=b, eligible=eligible,
                              leftCount=left, rightCount=right, **parts, refs=refs))
    return rows, pairs


def collect_gdc():
    status = json.loads(fetch(GDC + "status"))
    keys = [(), *itertools.combinations(ASSAYS, 1), *itertools.combinations(ASSAYS, 2)]
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(fetch, map(query, keys)))
    counts = {k: project_counts(json.loads(raw)) for k, raw in zip(keys, results)}
    rows, pairs = availability(counts)
    canonical = json.dumps([[key, counts[key]] for key in keys], separators=(",", ":"), sort_keys=True)
    source = dict(id="g-files", name="Genomic Data Commons", release=status["data_release"],
                  query="GET /status and /cases with size=0 and project facets. See query() and availability.filter.",
                  license="Public project metadata. GDC data analysis policies. Credit to the TCGA Research Network.",
                  scope="Selected case counts ordered by query and project, compact JSON with sorted keys",
                  sha256=hashlib.sha256(canonical.encode()).hexdigest(), refs=[*GDC_REFS, "g-terms"])
    return source, rows, pairs


def sheet_rows(raw, name, columns=None):
    """Extract the selected cells in the published worksheets without persisting workbooks."""
    with zipfile.ZipFile(io.BytesIO(raw)) as book:
        sheets = ET.fromstring(book.read("xl/workbook.xml"))
        sheet = sheets.find(f".//{{*}}sheet[@name='{name}']")
        rel = sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
        links = ET.fromstring(book.read("xl/_rels/workbook.xml.rels"))
        path = links.find(f"{{*}}Relationship[@Id='{rel}']").attrib["Target"]
        strings = ["".join(v.itertext()) for v in ET.fromstring(book.read("xl/sharedStrings.xml"))]
        with book.open("xl/" + path) as file:
            for _, row in ET.iterparse(file, events=["end"]):
                if not row.tag.endswith("}row"):
                    continue
                cells = {}
                for cell in row:
                    value = cell.findtext("{*}v")
                    if value is not None:
                        column = cell.get("r").rstrip("0123456789")
                        if columns is not None and column not in columns:
                            continue
                        cells[column] = strings[int(value)] if cell.get("t") == "s" else value
                if cells:
                    yield cells
                row.clear()


def panel_summary(rows):
    header = next(rows)
    names = {"ccRCC": ("clear", "Clear cell"), "ChRCC": ("chromo", "Chromophobe"),
             "PRCC T1": ("t1", "Papillary type 1"), "PRCC T2": ("t2", "Papillary type 2"),
             "PRCC Unc": ("unc", "Papillary unclassified"), "KIRP CIMP": ("cimp", "CIMP-RCC")}
    if header["C"] != "PanKidney Pathology" or not all(header[k].startswith(prefix) for k, prefix in
            zip("MNOP", ["PanKidney MAF", "Copy Number Data", "PanKidney mRNA", "PanKidney miRNA"])):
        raise ValueError("Unexpected pathology or inclusion columns in S1")
    genes = {k: v.removesuffix(" Mutation") for k, v in header.items() if v.endswith(" Mutation")}
    if not genes:
        raise ValueError("No gene annotation fields in S1")
    # Keep the study's original papillary labels nested within its combined analysis.
    counts = {group: Counter() for group in [("pap", "Papillary combined"), *names.values()]}
    for row in rows:
        if "C" not in row and not row.keys() & set("MNOP"):
            continue  # The sheet ends with a footnote in AP.
        kind = names[row["C"]]
        groups = [kind] if kind[0] in ("clear", "chromo") else [("pap", "Papillary combined"), kind]
        if any(row[k] not in ("0", "1") for k in "MNOP"):
            raise ValueError("Unrecognized S1 assay inclusion flag")
        flags = {k: int(row[k]) for k in "MNOP"}
        if any((row.get(k) == "n/a") == bool(flags["M"]) for k in genes):
            raise ValueError("S1 annotation missingness does not match mutation inclusion")
        for group in groups:
            totals = counts[group]
            totals["eligible"] += 1
            totals.update(flags)
            totals["reassigned"] += int(kind[0] == "chromo" and row["T"] == "KIRC")
            if flags["M"]:
                for selection in ["maf", "joint"] if flags["N"] and flags["O"] else ["maf"]:
                    totals[selection] += 1
                    for column, gene in genes.items():
                        if row.get(column):
                            totals[selection, gene] += 1
    histology, mutations = [], []
    for (short, name), totals in counts.items():
        if not totals:
            continue
        code = "g-hist-" + short
        n = totals["eligible"]
        histology.append(dict(id=code, histology=name, eligible=n, maf=totals["M"],
                               copy=totals["N"], rna=totals["O"], mirna=totals["P"],
                               joint=totals["joint"], movedFromKirc=totals["reassigned"],
                               refs=KIDNEY_REFS))
        for selection in ("maf", "joint"):
            measured = totals[selection]
            for gene in genes.values():
                positive = totals[selection, gene]
                mutations.append(dict(id=f"{code}-{selection}-{gene.lower()}", groupId=code, gene=gene,
                                      selection=selection, eligible=n, included=measured, annotated=positive,
                                      unlisted=measured - positive, excluded=n - measured, refs=KIDNEY_REFS))
    return histology, mutations


def collect_pan_kidney():
    raw = fetch(S1)
    columns = {"C", "M", "N", "O", "P", "T", *("A" + k for k in "ABCDEFGHIJKLMNOP")}
    histology, mutations = panel_summary(sheet_rows(raw, "Table S1 Clinical-Genetic Data", columns))
    source = dict(id="g-panel", name="TCGA integrated renal cancers", query=S1,
                  license="CC BY 4.0. Adapted from Ricketts CJ et al. (2018).",
                  release="Ricketts et al. 2018, Table S1, PMC6075733.1",
                  scope="Complete S1 workbook bytes. Aggregated C, M–P, T, AA–AP by study histology. No identifiers exported.",
                  sha256=hashlib.sha256(raw).hexdigest(), refs=KIDNEY_REFS)
    return source, histology, mutations


def paired_genes(rows):
    header = next(rows)
    for col, name in (("D", "protein log2 Fold change"), ("E", "RNA log2 Fold change"),
                      ("L", "Tumor Spearman Correlation"), ("N", "NAT Spearman Correlation")):
        if header[col] != name:
            raise ValueError(f"Unexpected S4 column {col}: {header[col]}")
    groups = {key: name for key, name in header.items() if len(key) > 1 or key >= "P"}
    pairs = []
    for fields in rows:
        if any(fields[k] not in ("0", "1") for k in groups):
            raise ValueError(f"Unexpected program membership for {fields['A']}")
        symbol = fields["A"]
        key = re.sub("[^a-z0-9]+", "-", symbol.lower()).strip("-")
        pairs.append(dict(id="g-pair-" + key, symbol=symbol,
                          rnaLog2FC=float(fields["E"]), proteinLog2FC=float(fields["D"]),
                          tumorRho=float(fields["L"]), normalRho=float(fields["N"]),
                          programs=[name for k, name in groups.items() if fields[k] == "1"],
                          refs=PROTEIN_REFS))
    validate_pairs(pairs)
    return pairs, summarize(pairs, list(groups.values()))


def validate_pairs(pairs):
    for field in ("symbol", "id"):
        if any(not key or n != 1 for key, n in Counter(p[field] for p in pairs).items()):
            raise ValueError(f"Empty or duplicated gene {field}")
    for pair in pairs:
        if not all(-1 <= pair[k] <= 1 for k in ("tumorRho", "normalRho")):
            raise ValueError(f"Correlation outside [-1, 1] for {pair['symbol']}")


def summarize(pairs, names):
    output = []
    for name in ["All genes", *names]:
        selected = [p for p in pairs if name == "All genes" or name in p["programs"]]
        code = re.sub("[^a-z0-9]+", "-", name.lower())
        output.append(dict(id="g-set-" + code, name=name, genes=len(selected),
                           tumorMedian=round(median(p["tumorRho"] for p in selected), 6),
                           normalMedian=round(median(p["normalRho"] for p in selected), 6),
                           refs=PROTEIN_REFS))
    return output


def collect_cptac():
    raw = fetch(S4)
    pairs, programs = paired_genes(sheet_rows(raw, "gene_wise"))
    source = dict(id="g-book", name="CPTAC clear cell renal cell carcinoma", query=S4,
                  license="CC BY 4.0. Adapted from Clark DJ et al. (2019).",
                  release="Clark et al. 2019, Table S4, PMC7331093.1",
                  scope="Complete S4 workbook bytes. Only aggregate gene_wise columns A, D, E, L, N and P–AD extracted.",
                  sha256=hashlib.sha256(raw).hexdigest(), refs=PROTEIN_REFS)
    return source, pairs, programs


def article_hash(record):
    version = record["release"]
    url = f"https://pmc-oa-opendata.s3.amazonaws.com/{version}/{version}.xml"
    return {**record, "query": url, "sha256": hashlib.sha256(fetch(url)).hexdigest()}


def check(snapshot, current):
    differences = []
    for name, rows in current.items():
        old = {r["id"]: r for r in snapshot[name]}
        new = {r["id"]: r for r in rows}
        changed = [key for key in sorted(old.keys() | new.keys()) if old.get(key) != new.get(key)]
        if changed:
            differences.append(f"{name}: {len(changed)} changed keys including {', '.join(changed[:5])}")
        else:
            print(f"{name}: {len(rows)} matched")
    if differences:
        raise SystemExit("\n".join(differences) + "\nReview the sources. No file was updated.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", required=True,
                        help="Check GDC, S1, S4 and article digests online without writing any files")
    parser.parse_args()
    snapshot = json.loads((ROOT / "data/cohorts.json").read_text(encoding="utf-8"))
    gdc, assays, overlaps = collect_gdc()
    panel, histology, mutations = collect_pan_kidney()
    book, pairs, programs = collect_cptac()
    # A retrieval date describes the frozen snapshot, not today's comparison.
    for row in (gdc, panel, book):
        row["retrieved"] = next(s["retrieved"] for s in snapshot["inputs"] if s["id"] == row["id"])
    articles = [article_hash(s) for s in snapshot["inputs"] if s["id"].startswith("g-paper-")]
    check(snapshot, dict(inputs=[gdc, panel, book, *articles], availability=assays, overlaps=overlaps,
                         histology=histology, mutations=mutations,
                         pairs=pairs, programs=programs))
    print("Published narrative study counts require a separate manual source review.")


if __name__ == "__main__":
    main()
