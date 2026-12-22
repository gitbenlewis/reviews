"""Retrieve public TCGA PanCancer Atlas counts. This optional network step never updates the atlas."""

import argparse
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from urllib.request import Request, urlopen

API = "https://www.cbioportal.org/api/"
SUFFIX = "_tcga_pan_can_atlas_2018"
GENES = {3845: "KRAS", 4893: "NRAS", 3265: "HRAS"}
PARTNERS = {
    7157: "TP53", 6794: "STK11", 9817: "KEAP1", 4763: "NF1", 673: "BRAF",
    1956: "EGFR", 5290: "PIK3CA", 1029: "CDKN2A", 4089: "SMAD4", 324: "APC",
    4869: "NPM1", 2322: "FLT3",
}
HOTSPOT = re.compile(r"(G12|G13|Q61|K117|A146)[ACDEFGHIKLMNPQRSTVWY]")
PARTNER_CLASSES = {
    "Missense_Mutation", "Nonsense_Mutation", "Nonstop_Mutation", "Splice_Site",
    "Frame_Shift_Del", "Frame_Shift_Ins", "In_Frame_Del", "In_Frame_Ins", "Translation_Start_Site",
}
# Use project-level labels for cohorts that include more than one histologic subtype.
LABELS = {
    "cesc": "Cervical squamous cell carcinoma and endocervical adenocarcinoma",
    "esca": "Esophageal carcinoma", "skcm": "Cutaneous melanoma",
    "lgg": "Diffuse lower-grade glioma", "laml": "Acute myeloid leukemia",
    "kirp": "Papillary renal cell carcinoma", "kirc": "Clear cell renal cell carcinoma",
    "kich": "Chromophobe renal cell carcinoma", "lihc": "Hepatocellular carcinoma",
    "uvm": "Uveal melanoma", "dlbc": "Diffuse large B-cell lymphoma",
    "brca": "Invasive breast carcinoma", "coadread": "Colorectal adenocarcinoma",
    "pcpg": "Pheochromocytoma and paraganglioma",
}


def request(path, payload=None):
    body = None if payload is None else json.dumps(payload).encode()
    req = Request(API + path, data=body, headers={"Accept": "application/json", "Content-Type": "application/json"})
    with urlopen(req, timeout=60) as stream:
        return json.load(stream)


def aggregate(study, samples, mutations):
    """Count a specimen once per set. A double RAS mutant can belong to two sets."""
    sid = study["studyId"]
    code = sid.removesuffix(SUFFIX)
    key = "r-tcga-" + code
    ref = [key + "-source"]
    tested = set(samples["sampleIds"])
    if (not tested or len(tested) != samples["sampleCount"] or samples["studyId"] != sid
            or samples["sampleListId"] != sid + "_sequenced"):
        raise ValueError(f"Inconsistent sequenced sample list for {sid}")
    hits = defaultdict(set)
    partners = defaultdict(set)
    for row in mutations:
        marker = row["entrezGeneId"]
        sample = row["sampleId"]
        if sample not in tested or row["studyId"] != sid or row["molecularProfileId"] != sid + "_mutations":
            raise ValueError(f"Outside the specified study or sequenced sample list for {sid}")
        if (row.get("mutationStatus") or "").casefold() == "germline":
            continue
        if marker in GENES:
            change = row.get("proteinChange") or ""
            if row["mutationType"] == "Missense_Mutation" and HOTSPOT.fullmatch(change) and change[0] != change[-1]:
                hits[GENES[marker], change].add(sample)
                hits[GENES[marker], "Any hotspot"].add(sample)
        elif marker in PARTNERS and row["mutationType"] in PARTNER_CLASSES:
            partners[PARTNERS[marker]].add(sample)
    disease = LABELS.get(code, study["name"].split(" (TCGA")[0].capitalize())
    cohort = dict(id=key, disease=disease, study=sid, project="TCGA PanCancer Atlas",
                  version="cBioPortal import " + study["importDate"][:10],
                  assay="Mutation profile, five RAS codons", unit="Specimens", eligible=len(tested),
                  eligibility="The study’s sequenced sample list. Missense calls at 12, 13, 61, 117 or 146.",
                  limitation="Profile membership does not guarantee coverage of each base. Samples can differ in histology and stage.",
                  url="https://www.cbioportal.org/study/summary?id=" + sid, refs=ref)
    source = dict(id=ref[0], author="The Cancer Genome Atlas via cBioPortal", year=study["importDate"][:4],
                  title=study["name"] + " · mutation profile", kind="Cohort snapshot", url=cohort["url"],
                  locator=f"{sid}_sequenced and {sid}_mutations, {cohort['version']}. "
                          "Count distinct sample IDs per gene and substitution. See the atlas methods for partner classes.")
    counts = {(gene, change): len(ids) for (gene, change), ids in hits.items()}
    pairs = []
    for gene in GENES.values():
        ras = hits[gene, "Any hotspot"]
        for partner in PARTNERS.values():
            other = partners[partner]
            pairs.append(dict(id=f"{key}-{gene}-{partner}".lower(), cohortId=key, gene=gene, partner=partner,
                              both=len(ras & other), rasOnly=len(ras - other), partnerOnly=len(other - ras),
                              neither=len(tested - (ras | other)), refs=ref))
    return cohort, counts, pairs, source


def download():
    studies = sorted((s for s in request("studies?projection=SUMMARY") if s["studyId"].endswith(SUFFIX)),
                     key=lambda s: s["studyId"])
    if not studies:
        raise ValueError("No TCGA PanCancer Atlas studies returned")
    data = {"cohorts": [], "frequencies": [], "comutations": [], "sources": []}
    mutations = {}
    changes = {"Any hotspot"}
    for study in studies:
        sid = study["studyId"]
        samples = request("sample-lists/" + sid + "_sequenced")
        records = request(f"molecular-profiles/{sid}_mutations/mutations/fetch?projection=SUMMARY",
                          {"entrezGeneIds": list(GENES) + list(PARTNERS), "sampleListId": samples["sampleListId"]})
        cohort, counts, pairs, source = aggregate(study, samples, records)
        data["cohorts"].append(cohort)
        data["sources"].append(source)
        mutations[cohort["id"]] = counts
        data["comutations"].extend(pairs)
        changes.update(allele for gene, allele in counts)
        print(f"{sid} · {cohort['eligible']} profiled specimens", file=sys.stderr)
    for cohort in data["cohorts"]:
        key = cohort["id"]
        for gene in GENES.values():
            for allele in sorted(changes, key=lambda s: (0, "") if s == "Any hotspot" else (int(s[1:-1]), s)):
                tag = allele.replace(" ", "-").lower()
                data["frequencies"].append(dict(id=f"{key}-{gene.lower()}-{tag}", cohortId=key, gene=gene,
                                                allele=allele, positive=mutations[key].get((gene, allele), 0),
                                                eligible=cohort["eligible"], refs=cohort["refs"]))
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare the live portal with the reviewed snapshot")
    args = parser.parse_args()
    current = download()
    if not args.check:
        json.dump(current, sys.stdout, ensure_ascii=False, indent=2)
        print()
        return
    saved = json.loads((Path(__file__).parent / "data/research.json").read_text(encoding="utf-8"))
    for table, rows in current.items():
        expected = [row for row in saved[table] if row["id"].startswith("r-tcga-")]
        if expected != rows:
            raise SystemExit(f"Live {table} differ. Review the dated snapshot before making changes.")
    print("Live aggregate counts and portal metadata match the snapshot.")


if __name__ == "__main__":
    main()
