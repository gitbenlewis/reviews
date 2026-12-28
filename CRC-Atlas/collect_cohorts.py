"""Rebuild aggregate CRC study tables. Source records are processed in memory only."""

import argparse
import hashlib
import json
import math
import time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from itertools import combinations
from pathlib import Path
from statistics import median
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

DEST = Path(__file__).resolve().parent / "data" / "cohorts.json"
API = "https://www.cbioportal.org/api/"
GDC = "https://api.gdc.cancer.gov/"
PROJECTS = ("TCGA-COAD", "TCGA-READ")
STUDIES = {
    "tcga": ("coadread_tcga_pub", "TCGA · 2012 collection", "22810696",
             "Primary tumors from the colon and rectum in the publication collection. Some tests cover only part of the series.",
             "The hypermutation flag comes from the original analysis. It cannot stand in for a specific mismatch repair assay."),
    "msk": ("crc_msk_2017", "MSK · clinical sequencing", "29316426",
            "Memorial Sloan Kettering (MSK) clinical sequencing series. Primary and metastatic tissue both contribute. A person can contribute more than one specimen.",
            "Side is the recorded location of the primary, even when tissue came from a metastasis. Specimen type alone does not identify stage at diagnosis."),
    "age": ("crc_eo_2020", "MSK · age at diagnosis", "34405229",
            "MSK comparison of early and average onset. Use the portal’s recorded age groups and analysis inclusion flag. Some specimens lack an informative panel.",
            "An absent age group stays unassigned. Selection for clinical sequencing and overlap with the other MSK series limit comparisons."),
    "htan": ("crc_hta8_htan_2024", "HTAN · paired tissues", "39478232",
             "Human Tumor Atlas Network (HTAN) portal subset. Normal colon, primary tumors and metastases have different coverage. Some people contributed multiple metastases.",
             "The article enrolled 31 people. The public expression subset is narrower. Surgical selection, treatment and tissue handling matter."),
}
GENES = {
    "APC": 324, "KRAS": 3845, "NRAS": 4893, "BRAF": 673, "TP53": 7157, "PIK3CA": 5290,
    "SMAD4": 4089, "CTNNB1": 1499, "RNF43": 54894, "AXIN2": 8313, "TCF7L2": 6934,
    "ERBB2": 2064, "EGFR": 1956, "PTEN": 5728, "FBXW7": 55294, "ARID1A": 8289,
    "GNAS": 2778, "TGFBR2": 7048, "MLH1": 4292, "MSH2": 4436, "MSH6": 2956, "PMS2": 5395,
    "POLE": 5426, "POLD1": 5424, "SOX9": 6662,
}
MARKERS = {
    "LGR5": 8549, "OLFM4": 10562, "TACSTD2": 4070, "KRT5": 3852, "TP63": 8626,
    "KRT20": 54474, "CDX2": 1045, "CLU": 1191, "EPCAM": 4072, "KRT17": 3872,
    "MUC2": 4583, "CEACAM5": 1048,
}
CONSEQUENCES = {
    "Missense_Mutation", "Nonsense_Mutation", "Nonstop_Mutation", "Splice_Site",
    "Frame_Shift_Del", "Frame_Shift_Ins", "In_Frame_Del", "In_Frame_Ins", "Translation_Start_Site",
}
HOTSPOTS = {"KRAS": ["G12C", "G12D", "G12V", "G13D"], "BRAF": ["V600E"],
            "PIK3CA": ["H1047R"], "EGFR": ["S492R"]}
PANELS = ("IMPACT341", "IMPACT410", "IMPACT468")
TISSUES = ("Normal", "Primary", "Metastasis")
PAPERS = {
    "tcga": ("Cancer Genome Atlas Network", "2012", "Nature", "Comprehensive molecular characterization of human colon and rectal cancer", "Study design, genomic analyses and hypermutated group."),
    "msk": ("Yaeger et al.", "2018", "Cancer Cell", "Clinical sequencing defines the genomic landscape of metastatic colorectal cancer", "Abstract and Results, clinical series and primary sidedness."),
    "age": ("Cercek et al.", "2021", "Journal of the National Cancer Institute", "A comprehensive comparison of early-onset and average-onset colorectal cancers", "Methods, ages at diagnosis and clinical and genomic populations."),
    "htan": ("Moorman et al.", "2025", "Nature", "Progressive plasticity during colorectal cancer metastasis", "Fig. 1 and Methods, matched tissues. Published online in 2024. The tables here use portal summaries."),
}


def fetch(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={"User-Agent": "CRC-Atlas aggregate review"}), timeout=60) as r:
                return json.load(r)
        except HTTPError as error:
            if error.code not in (429, 500, 502, 503, 504) or attempt == 2:
                raise
        except URLError:
            if attempt == 2:
                raise
        time.sleep(2 ** (1 + attempt))


def portal(endpoint, **params):
    return fetch(API + endpoint + ("?" + urlencode(params) if params else ""))


def digest(values):
    return hashlib.sha256(json.dumps(values, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def source(key, author, year, title, kind, url, locator):
    return dict(id="g-" + key, author=author, year=year, title=title, kind=kind, url=url, locator=locator)


def inside(field, *values):
    return dict(op="in", content=dict(field=field, value=list(values)))


def group(op, *clauses):
    return dict(op=op, content=list(clauses))


def files(kind, workflow=None):
    terms = [inside("files.access", "open"), inside("files.data_type", kind)]
    if workflow:
        terms.append(inside("files.analysis.workflow_type", workflow))
    return group("and", *terms)


GDC_ASSAYS = {
    "rna": ("RNA counts", files("Gene Expression Quantification", "STAR - Counts")),
    "maf": ("Masked somatic mutations", files("Masked Somatic Mutation")),
    "copy": ("Gene copy number", files("Gene Level Copy Number", "ASCAT2")),
    "meth": ("Methylation beta values", files("Methylation Beta Value")),
    "protein": ("Protein expression", files("Protein Expression Quantification")),
}


def gdc_query(keys):
    projects = inside("project.project_id", *PROJECTS)
    clauses = [GDC_ASSAYS[key][1] for key in keys]
    if clauses:
        projects = group("and", projects, clauses[0] if len(clauses) == 1 else group("or", *clauses))
    query = urlencode(dict(filters=json.dumps(projects, separators=(",", ":")), size=0,
                           facets="project.project_id"))
    return GDC + "cases?" + query


def gdc_counts(keys):
    payload = fetch(gdc_query(keys))
    data = payload["data"]
    buckets = data["aggregations"]["project.project_id"]["buckets"]
    counts = {b["key"]: b["doc_count"] for b in buckets if b["key"] in PROJECTS}
    if (payload.get("warnings") or data["hits"] or
            sum(counts.values()) != data["pagination"]["total"]):
        raise ValueError("Review GDC aggregate response and project selection")
    return {project: counts.get(project, 0) for project in PROJECTS}


def overlap(eligible, left, right, either):
    both = left + right - either
    cells = dict(both=both, leftOnly=left - both, rightOnly=right - both, neither=eligible - either)
    if min(cells.values()) < 0 or sum(cells.values()) != eligible:
        raise ValueError("Inconsistent union or eligibility count")
    return dict(eligible=eligible, leftCount=left, rightCount=right, either=either, **cells)


def assays(out, cohort, definitions, counts, refs):
    for key, (label, rule) in definitions.items():
        n = counts[key,]
        out["availability"].append(dict(
            id=f"{cohort}-{key}", cohortId=cohort, assay=key, label=label,
            eligible=counts[()], available=n, missing=counts[()] - n,
            filter=rule if isinstance(rule, str) else json.dumps(rule, separators=(",", ":")), refs=refs))
    for a, b in combinations(definitions, 2):
        out["overlaps"].append(dict(
            id=f"{cohort}-{a}-{b}", cohortId=cohort, left=a, right=b,
            **overlap(counts[()], counts[a,], counts[b,], counts[a, b]), refs=refs))


def gdc(out, date):
    status = fetch(GDC + "status")
    keys = [(), *((k,) for k in GDC_ASSAYS), *combinations(GDC_ASSAYS, 2)]
    with ThreadPoolExecutor(max_workers=2) as pool:
        result = dict(zip(keys, pool.map(gdc_counts, keys)))
    out["sources"].append(source("api", "National Cancer Institute", date[:4], "Querying GDC data",
                                 "GDC API", "https://docs.gdc.cancer.gov/API/Users_Guide/Search_and_Retrieval/",
                                 "Cases endpoint, filters and facets. Count distinct cases satisfying a file filter."))
    for project, name in zip(PROJECTS, ("colon", "rectum")):
        key = project.lower()
        cohort = "g-" + key
        counts = {k: d[project] for k, d in result.items()}
        refs = [cohort, "g-api"]
        label = f"GDC · {project} ({name})"
        out["sources"].append(source(key, "National Cancer Institute", date[:4], project,
                                     "Genomic Data Commons", "https://portal.gdc.cancer.gov/projects/" + project,
                                     f"Project overview. Open file availability via /cases on {date}."))
        out["cohorts"].append(dict(
            id=cohort, name=label, study=project, people=None, unit="GDC cases", size=counts[()],
            scope=f"All {project} cases in the Genomic Data Commons (GDC). Each case counts once per file query.",
            basis="Open files of the stated type and workflow. Two assays may come from different samples in a case.",
            limitation="A file is evidence of availability. It does not confirm a successful test, a specific mutation or a paired aliquot. The 2012 TCGA paper used a distinct selection.", refs=refs))
        out["inputs"].append(dict(
            id="g-input-" + key, name=label, release=status["data_release"], query=gdc_query(()),
            license="NCI GDC open aggregate metadata. Credit the TCGA Research Network.",
            scope="Project case count, single assays and pairwise unions from /cases. Hash covers ordered key-count pairs.",
            sha256=digest(list(counts.items())), refs=refs, retrieved=date))
        assays(out, cohort, GDC_ASSAYS, counts, refs)
    if fetch(GDC + "status")["data_release"] != status["data_release"]:
        raise ValueError("GDC data release changed during collection")

# Keep source-defined groups intact. Rectal primaries belong to different site categories across studies.
STRATA = {
    "tcga": [
        ("right", "Right colon", "PRIMARY_SITE", "1 - right colon"),
        ("left", "Left colon", "PRIMARY_SITE", "3 - left colon"),
        ("transverse", "Transverse colon", "PRIMARY_SITE", "2 - transverse colon"),
        ("rectum", "Rectum", "PRIMARY_SITE", "4 - rectum"),
        ("hyper", "Hypermutated", "HYPERMUTATED", "1"),
        ("nonhyper", "Non-hypermutated", "HYPERMUTATED", "0"),
        ("high", "MSI-high", "MSI_STATUS", "MSI-H"),
        ("stable", "Microsatellite stable", "MSI_STATUS", "MSS"),
        ("low", "MSI-low", "MSI_STATUS", "MSI-L"),
    ],
    "msk": [
        ("left", "Left, as coded", "PRIMARY_TUMOR_LOCATION", "Left"),
        ("right", "Right, as coded", "PRIMARY_TUMOR_LOCATION", "Right"),
        ("rectum", "Rectum", "PRIMARY_SITE", "Rectum"),
        ("primary", "Primary specimen", "SAMPLE_TYPE", "Primary"),
        ("met", "Metastatic specimen", "SAMPLE_TYPE", "Metastasis"),
        ("stable", "Recorded MSS", "MSI_STATUS", "MSS"),
        ("msi", "Recorded MSI", "MSI_STATUS", "MSI"),
    ],
    "age": [
        ("young", "Early onset", "AGE_GROUPS", "EO"),
        ("older", "Average onset", "AGE_GROUPS", "AO"),
        ("left", "Left, as coded", "PRIMARY_TUMOR_LOCATION", "Left"),
        ("right", "Right, as coded", "PRIMARY_TUMOR_LOCATION", "Right"),
        ("rectum", "Rectum", "PRIMARY_TUMOR_LOCATION", "Rectum"),
        ("mss", "Included in MSS genomic analysis", "USED_IN_GENOMIC_MSS_ANALYSIS", "1"),
    ],
    "htan": [],
}


def attribute(sid, field, patients):
    by_person = field == "AGE_GROUPS"
    scope, code = ("PATIENT", "patientId") if by_person else ("SAMPLE", "sampleId")
    rows = portal("studies/" + sid + "/clinical-data", attributeId=field, clinicalDataType=scope, pageSize=20000)
    values = {r[code]: r["value"] for r in rows}
    if len(values) != len(rows) or any(r["clinicalAttributeId"] != field for r in rows):
        raise ValueError(f"Expected one {field} per reported unit")
    if by_person:
        return {s: values[p] for s, p in patients.items() if p in values}
    if not values.keys() <= patients.keys():
        raise ValueError(f"Unknown sample for {field}")
    return values


def group_map(key, patients, attrs):
    result = [("all", "All specimens", "Study sample list", set(patients))]
    for code, title, field, value in STRATA[key]:
        subset = {s for s, term in attrs[field].items() if term == value}
        if not subset:
            raise ValueError(f"Missing definition for {field} = {value}")
        result.append((code, title, f"{field} = {value}", subset))
    if key == "age":
        for group, name in [("EO", "Early"), ("AO", "Average")]:
            subset = {s for s, a in attrs["AGE_GROUPS"].items() if a == group and
                      attrs["USED_IN_GENOMIC_MSS_ANALYSIS"].get(s) == "1"}
            result.append((group.lower() + "-mss", name + " onset · MSS analysis",
                           f"AGE_GROUPS = {group} and USED_IN_GENOMIC_MSS_ANALYSIS = 1", subset))
    return result


def molecular(sid, profile, group_id, gid):
    route = "mutations" if profile == "mutations" else "molecular-data"
    # Keep going if the service returns a full page.
    hits = []
    page = 0
    while True:
        rows = portal(f"molecular-profiles/{sid}_{profile}/{route}", sampleListId=sid + "_" + group_id,
                      entrezGeneId=gid, projection="SUMMARY", pageSize=10000, pageNumber=page)
        if any(r["entrezGeneId"] != gid or r["molecularProfileId"] != sid + "_" + profile for r in rows):
            raise ValueError("Unexpected gene or assay")
        hits.extend(rows)
        if len(rows) < 10000:
            return hits
        page += 1


def reported(records):
    return {(r["sampleId"], r.get("proteinChange") or "", (r.get("mutationStatus") or "").upper())
            for r in records if r["mutationType"] in CONSEQUENCES and
            (r.get("mutationStatus") or "").upper() != "GERMLINE"}


def mutation_summary(people, members, profiled, gene_assayed, reported_hits, unspecified):
    qualified = members & profiled & gene_assayed
    positive = qualified & reported_hits
    return dict(eligible=len(qualified), positive=len(positive),
                people=len({people[s] for s in qualified}), positivePeople=len({people[s] for s in positive}),
                noSequence=len(members - profiled), offPanel=len((members & profiled) - gene_assayed),
                originUnspecified=len(positive & unspecified))


def genetics(out, key, patients, attrs, seq, panels, refs):
    sid = STUDIES[key][0]
    if key == "tcga":
        profiled = seq
        if seq != {s for s, status in attrs["SEQUENCED"].items() if status == "1"}:
            raise ValueError("TCGA sequencing flag and mutation sample list differ")
    else:
        codes = attrs["GENE_PANEL"]
        if set(codes.values()) - panels.keys() - {"Failed Sequencing"}:
            raise ValueError("Review unrecognized panel name")
        profiled = {s for s in seq if codes.get(s) in panels}
    groups = group_map(key, patients, attrs)
    for code, title, rule, members in groups:
        out["strata"].append(dict(
            id=f"g-{key}-{code}", cohortId=f"g-{key}", name=title, definition=rule,
            samples=len(members), people=len({patients[s] for s in members}),
            profiled=len(profiled & members), refs=refs))
    with ThreadPoolExecutor(max_workers=2) as pool:
        rows = pool.map(lambda gid: molecular(sid, "mutations", "sequenced", gid), GENES.values())
        for (gene, gid), records in zip(GENES.items(), rows):
            if any(r["sampleId"] not in seq or r["patientId"] != patients[r["sampleId"]] for r in records):
                raise ValueError(f"Check {gene} sample membership")
            assayed = profiled if key == "tcga" else {s for s in profiled if gid in panels[codes[s]]}
            calls = reported(records)
            if {s for s, _, _ in calls} - assayed:
                raise ValueError(f"Reported {gene} outside the assumed {key} panel")
            for change in ["any", *HOTSPOTS.get(gene, [])]:
                selected = [(s, origin) for s, protein, origin in calls if change == "any" or protein == change]
                positive = {s for s, _ in selected}
                unspecified = {s for s, origin in selected if origin != "SOMATIC"}
                for code, _, _, members in groups:
                    counts = mutation_summary(patients, members, profiled, assayed, positive, unspecified)
                    out["mutations"].append(dict(
                        id=f"g-{key}-{code}-{gene}-{change}", groupId=f"g-{key}-{code}",
                        gene=gene, entrez=gid, variant=change, **counts, refs=refs))


def expression_pairs(values, patients, tissue):
    """One value per person and tissue before pairing. Zero is a measured value."""
    def middle(items):
        return round(median(items), 6) if items else None

    grouped = defaultdict(list)
    for s, x in values.items():
        if not math.isfinite(x) or x < 0 or tissue[s] not in TISSUES:
            raise ValueError("Check tissue or log1p CPM")
        # Identical zeroes can arrive as integers or floats. Tied medians must serialize identically.
        grouped[patients[s], tissue[s]].append(float(x))
    by_type = {t: {p: median(xs) for (p, kind), xs in grouped.items() if kind == t} for t in TISSUES}
    for first, second in combinations(TISSUES, 2):
        a, b = by_type[first], by_type[second]
        pair = a.keys() & b.keys()
        differences = [round(b[p] - a[p], 9) for p in pair]
        yield dict(first=first, second=second, firstSamples=sum(tissue[s] == first for s in values),
                   secondSamples=sum(tissue[s] == second for s in values),
                   firstPeople=len(a), secondPeople=len(b), paired=len(pair),
                   firstMedian=middle(a.values()), secondMedian=middle(b.values()),
                   pairedFirst=middle([a[p] for p in pair]), pairedSecond=middle([b[p] for p in pair]),
                   difference=middle(differences), higher=sum(d > 0 for d in differences),
                   equal=sum(d == 0 for d in differences), lower=sum(d < 0 for d in differences))


def htan(out, patients, attrs, lists, refs):
    sid = STUDIES["htan"][0]
    for t in TISSUES:
        members = {s for s, tissue in attrs["SAMPLE_TYPE"].items() if tissue == t}
        out["strata"].append(dict(
            id=f"g-htan-{t.lower()}", cohortId="g-htan", name=t, definition=f"SAMPLE_TYPE = {t}",
            samples=len(members), people=len({patients[s] for s in members}),
            profiled=len(members & lists["rna"]), refs=refs))
    for gene, gid in MARKERS.items():
        rows = molecular(sid, "mrna_seq_cpm", "rna_seq_mrna", gid)
        values = {r["sampleId"]: r["value"] for r in rows if r["value"] is not None}
        if (len({r["sampleId"] for r in rows}) != len(rows) or not values.keys() <= lists["rna"] or
                any(r["patientId"] != patients[r["sampleId"]] for r in rows)):
            raise ValueError("Check expression measurement keys")
        for counts in expression_pairs(values, patients, attrs["SAMPLE_TYPE"]):
            out["expression"].append(dict(
                id=f'g-htan-{gene}-{counts["first"]}-{counts["second"]}', cohortId="g-htan",
                gene=gene, entrez=gid, unit="log1p CPM", **counts, refs=refs))


def portal_study(out, key, panels, date):
    sid, name, pmid, scope, limitation = STUDIES[key]
    details = portal("studies/" + sid, projection="DETAILED")
    if str(details.get("pmid")) != pmid:
        raise ValueError(f"Review linked article of {sid}")
    samples = portal("studies/" + sid + "/samples", projection="SUMMARY", pageSize=20000)
    patients = {r["sampleId"]: r["patientId"] for r in samples}
    if len(patients) != len(samples) or len(patients) != details["allSampleCount"] or not all(patients.values()):
        raise ValueError("Study and sample list must reconcile")
    fields = {item[2] for item in STRATA[key]} | {"SAMPLE_TYPE"}
    fields.add("SEQUENCED" if key == "tcga" else "GENE_PANEL" if key != "htan" else "SAMPLE_CLASS")
    attrs = {a: attribute(sid, a, patients) for a in sorted(fields)}
    definitions = {"seq": ("Mutation list", "sequenced"), "copy": ("Copy-number list", "cna")}
    if key in ("tcga", "htan"):
        definitions["rna"] = ("RNA sequencing", "rna_seq_mrna")
    if key == "tcga":
        definitions.update(array=("Expression array", "mrna"), methyl=("Methylation array", "methylation_hm27"))
    lists = {}
    for assay, (_, suffix) in definitions.items():
        ids = portal(f"sample-lists/{sid}_{suffix}")["sampleIds"]
        if len(ids) != len(set(ids)) or not set(ids) <= patients.keys():
            raise ValueError(f"Duplicate or unexpected {assay} specimen")
        lists[assay] = set(ids)
    refs = [f"g-{key}-portal", f"g-{key}-paper", "g-portal-api"]
    out["sources"].append(source(
        key + "-portal", "cBioPortal", date[:4], details["name"], "Study data",
        "https://www.cbioportal.org/study/summary?id=" + sid,
        f"Study {sid}. Sample lists, clinical attributes and molecular profiles. Import {details['importDate'][:10]}."))
    author, year, journal, title, locator = PAPERS[key]
    out["sources"].append(source(
        key + "-paper", author, year, title, journal, f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/", locator))
    cohort = "g-" + key
    basis = {
        "tcga": "The sequenced list gives the exome denominator. Individual locus callability is unavailable.",
        "msk": "Require sequence list membership and panel inclusion. Missing origin annotations remain unspecified.",
        "age": "Require a sequenced sample on a known panel that included the gene. Exclude failed sequencing.",
        "htan": "Use reported log1p counts per million from pooled single-cell counts by specimen. Pair tissue types within people.",
    }[key]
    out["cohorts"].append(dict(id=cohort, name=name, study=sid, people=len(set(patients.values())),
                               size=len(patients), unit="specimens", scope=scope, basis=basis, limitation=limitation, refs=refs))
    counts = {(): len(patients)}
    for a in lists:
        counts[a,] = len(lists[a])
    for a, b in combinations(lists, 2):
        counts[a, b] = len(lists[a] | lists[b])
    assays(out, cohort, {a: (lab, sid + "_" + suffix) for a, (lab, suffix) in definitions.items()}, counts, refs)
    if key == "htan":
        htan(out, patients, attrs, lists, refs)
    else:
        genetics(out, key, patients, attrs, lists["seq"], panels, refs)
    selected = [r for tab in ("cohorts", "availability", "overlaps", "strata", "mutations", "expression")
                for r in out[tab] if r["refs"] == refs]
    out["inputs"].append(dict(
        id="g-input-" + key, name=name, release=details["importDate"][:10],
        query=API + "studies/" + sid + "?projection=DETAILED",
        license="cBioPortal ODbL default, subject to study terms. Cite the study and cBioPortal.",
        scope="Hash of ordered derived study, availability, overlap, strata, mutation and expression rows before source merging.",
        sha256=digest(selected), refs=refs + ["g-terms"], retrieved=date))
    return patients


def collect(date):
    out = defaultdict(list)
    gdc(out, date)
    out["sources"].extend([
        source("portal-api", "cBioPortal", date[:4], "Public data service", "API", "https://www.cbioportal.org/webAPI",
               "Study, sample, gene panel, clinical attribute, mutation and molecular data endpoints. See the input inventory for versions."),
        source("terms", "Kumari P, cBioPortal", "2023", "License of cBioPortal Data", "Data use clarification",
               "https://groups.google.com/g/cbioportal/c/j6TJOsUmdS8",
               "Reply of 2 February on DataHub, the Open Database License and attribution. Check individual study terms."),
    ])
    panels = {p: {g["entrezGeneId"] for g in portal("gene-panels/" + p)["genes"]} for p in PANELS}
    maps = {key: portal_study(out, key, panels, date) for key in STUDIES}
    # Study-local keys are compared only for series from the same center that share their key namespace.
    first, second = maps["msk"], maps["age"]
    shared = first.keys() & second.keys()
    if any(first[s] != second[s] for s in shared):
        raise ValueError("Inconsistent person keys for shared specimen keys")
    for unit, n in (("specimen", len(shared)), ("person", len(set(first.values()) & set(second.values())))):
        out["shared"].append(dict(
            id="g-common-" + unit, first="g-msk", second="g-age", unit=unit, shared=n,
            interpretation="Exact matching portal keys. Alternate keys could conceal additional overlap. Do not pool these groups.",
            refs=["g-msk-portal", "g-age-portal"]))
    return dict(out)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true", help="compare current aggregate results with the snapshot")
    mode.add_argument("--snapshot", metavar="YYYY-MM-DD", help="replace the local aggregate snapshot with a dated collection")
    args = parser.parse_args()
    if args.check:
        current = json.loads(DEST.read_text())
        result = collect(current["inputs"][0]["retrieved"])
        if current != result:
            changed = sorted(k for k in set(current) | set(result) if current.get(k) != result.get(k))
            raise SystemExit("Review changed data or provenance: " + ", ".join(changed))
    else:
        from datetime import date
        result = collect(date.fromisoformat(args.snapshot).isoformat())
        DEST.parent.mkdir(parents=True, exist_ok=True)
        DEST.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    print(", ".join(f"{len(rows)} {name}" for name, rows in result.items()))


if __name__ == "__main__":
    main()
