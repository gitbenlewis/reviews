"""Recount the MSK study in memory at a fixed public Datahub revision."""

import argparse
import csv
import hashlib
import json
from collections import defaultdict
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent
REVISION = "407d7340aeee1bee00eeab729c9df411348cc424"
STUDY = "pdac_msk_2024"
GENES = (
    "KRAS", "TP53", "CDKN2A", "SMAD4", "GNAS", "RNF43", "ARID1A", "KDM6A", "KMT2D",
    "TGFBR2", "BRCA1", "BRCA2", "PALB2", "ATM", "POLD1", "BRAF", "PIK3CA", "ERBB2",
    "MYC", "CTNNB1", "ZNRF3",
)
CLASSES = {
    "Missense_Mutation", "Nonsense_Mutation", "Nonstop_Mutation", "Splice_Site",
    "Frame_Shift_Del", "Frame_Shift_Ins", "In_Frame_Del", "In_Frame_Ins", "Translation_Start_Site",
}
ALLELES = ("G12D", "G12V", "G12R", "G12C", "Q61H", "Q61R")
GROUPS = (
    ("all", "All participants", "Study", ""),
    ("primary", "Primary tumor", "Specimen", "Primary"),
    ("metastasis", "Metastasis", "Specimen", "Metastasis"),
    ("resectable", "Resectable", "At diagnosis", "Resectable"),
    ("local", "Borderline resectable or locally advanced", "At diagnosis", "Borderline Resectable/Locally Advanced"),
    ("distant", "Metastatic", "At diagnosis", "Metastatic"),
)
REFS = ["g-varghese", "g-msk-hub", "g-panels"]


def datahub(path):
    remote = f"cbioportal-curation-gene-update/datahub/{REVISION}/{path}.txt"
    with urlopen("https://raw.githubusercontent.com/" + remote, timeout=60) as response:
        raw = response.read()
    if raw.startswith(b"version https://git-lfs.github.com/"):
        pointer = dict(line.split(" ", 1) for line in raw.decode().splitlines())
        with urlopen("https://media.githubusercontent.com/media/" + remote, timeout=90) as response:
            raw = response.read()
        if ("sha256:" + hashlib.sha256(raw).hexdigest() != pointer["oid"]
                or len(raw) != int(pointer["size"])):
            raise ValueError(f"Datahub object differs from the pointer for {path}")
    return raw.decode("utf-8-sig").splitlines()


def study_rows(name):
    lines = datahub(f"public/{STUDY}/data_{name}")
    return csv.DictReader((line for line in lines if not line.startswith("#")), delimiter="\t")


def metadata(path):
    fields = {}
    for line in datahub(path):
        key, sep, value = line.partition(":")
        if sep:
            fields[key.strip()] = value.strip()
    return fields


def keyed(rows, key):
    result = {}
    for row in rows:
        if not row[key] or row[key] in result:
            raise ValueError(f"Missing or nonunique {key}")
        result[row[key]] = row
    return result


def collect():
    samples = keyed(study_rows("clinical_sample"), "SAMPLE_ID")
    patients = keyed(study_rows("clinical_patient"), "PATIENT_ID")
    matrix = keyed(study_rows("gene_panel_matrix"), "SAMPLE_ID")
    panel_genes = {}
    for code in {p["mutations"] for p in matrix.values()} | {p["cna"] for p in matrix.values()}:
        panel = metadata("reference_data/gene_panels/data_gene_panel_" + code.lower())
        panel_genes[panel["stable_id"]] = set(panel["gene_list"].split())
    lists = {}
    for kind in ("all", "sequenced", "cna"):
        group = metadata(f"public/{STUDY}/case_lists/cases_{kind}")
        lists[kind] = set(group["case_list_ids"].split())
    if samples.keys() != lists["all"] or matrix.keys() != samples.keys():
        raise ValueError("MSK study membership and panel matrix differ")
    if any(matrix[s]["mutations"] != row["GENE_PANEL"] for s, row in samples.items()):
        raise ValueError("Panel matrix and clinical annotation disagree")
    copy = {}
    for r in study_rows("cna"):
        gene = r["Hugo_Symbol"]
        if gene in GENES:
            if gene in copy:
                raise ValueError(f"Repeated copy row for {gene}")
            copy[gene] = {s: float(r[s]) for s in lists["cna"] if r[s] not in ("", "NA")}
    return summarize(samples, patients, matrix, panel_genes, lists["sequenced"], study_rows("mutations"), copy)


def summarize(samples, patients, matrix, panel_genes, sequenced, mutations, copy):
    """Count distinct specimens in each assay, and preserve separate clinical classifications."""
    people = {s: row["PATIENT_ID"] for s, row in samples.items()}
    if set(people.values()) != patients.keys() or len(people) != len(patients):
        raise ValueError("Expected one linked specimen per participant for this study")
    tested = {g: {s for s in sequenced if g in panel_genes[matrix[s]["mutations"]]} for g in GENES}
    hits, alleles, proteins = defaultdict(set), defaultdict(set), defaultdict(set)
    for row in mutations:
        gene = row["Hugo_Symbol"]
        if gene not in tested or row["Variant_Classification"] not in CLASSES or row["Mutation_Status"] != "SOMATIC":
            continue
        s = row["Tumor_Sample_Barcode"]
        if s not in tested[gene]:
            raise ValueError(f"Sequence call outside panel membership for {gene}")
        hits[gene].add(s)
        if gene == "KRAS":
            protein = row["HGVSp_Short"].removeprefix("p.")
            alleles[protein].add(s)
            if protein:
                proteins[s].add(protein)

    flagged = {s for s in samples if samples[s]["KRAS_MUTANT"] == "TRUE"}
    multiple = {s for s, changes in proteins.items() if len(changes) > 1}

    result = {"subsets": [], "counts": [], "alleles": [], "dosage": []}
    for key, name, axis, label in GROUPS:
        members = {s for s, r in samples.items()
                   if axis == "Study" or (axis == "Specimen" and r["SAMPLE_TYPE"] == label)
                   or (axis == "At diagnosis" and patients[people[s]]["STAGE"] == label)}
        kind = {s: patients[people[s]]["GENOMIC_GROUP"] for s in members}
        mutant = {s for s in members if kind[s] == "KRAS-MUT"}
        other = {s for s in members if kind[s] == "Other-MAPK-MUT"}
        wild = {s for s in members if kind[s] == "MAPK-WT"}
        labels = {s for s in members if samples[s]["KRAS_VARIANT"]}
        code = "g-msk-" + key
        result["subsets"].append(dict(
            id=code, cohortId="g-msk", name=name, axis=axis, specimens=len(members),
            people=len({people[s] for s in members}), krasGroup=len(mutant), otherMapk=len(other),
            mapkWt=len(wild), alleleLabeled=len(labels), krasShared=len(mutant & hits["KRAS"]),
            flaggedGroupOnly=len((mutant - hits["KRAS"]) & flagged), refs=REFS))
        for gene in GENES:
            eligible = members & tested[gene]
            positive = eligible & hits[gene]
            partner = "TP53" if gene == "KRAS" else "KRAS"
            joint = eligible & tested[partner]
            first, second = joint & positive, joint & hits[partner]
            values = [v for s, v in copy[gene].items()
                      if s in members and gene in panel_genes[matrix[s]["cna"]]]
            result["counts"].append(dict(
                id=code + "-" + gene.lower(), subsetId=code, gene=gene, tested=len(eligible),
                detected=len(positive), copyTested=len(values), deepLoss=values.count(-2),
                fractional=values.count(-1.5), amplified=values.count(2), partner=partner,
                joint=len(joint), both=len(first & second), geneOnly=len(first - second),
                partnerOnly=len(second - first), neither=len(joint - first - second), refs=REFS))
        for allele in ALLELES:
            called = members & alleles[allele]
            annotated = {s for s in labels if samples[s]["KRAS_VARIANT"] == allele}
            result["alleles"].append(dict(
                id=code + "-" + allele.lower(), subsetId=code, allele=allele,
                tested=len(members & tested["KRAS"]), calls=len(called), withLabel=len(labels),
                labeled=len(annotated), shared=len(called & annotated),
                flaggedLabelOnly=len((annotated - called) & flagged),
                unlabeledMultiCall=len((called - labels) & multiple), refs=REFS))
        # Mutation dosage has separate categories for tumors with and without genome doubling.
        for genome, base, higher in [("False", "1", "2+"), ("True", "2", "3+")]:
            group = {s for s in mutant if patients[people[s]]["WGD"] == genome}
            bins = [samples[s]["KRAS_MUT_DOSAGE"] for s in group]
            if set(bins) - {"", base, higher}:
                raise ValueError("Unexpected KRAS dosage class for doubling status")
            # Fig. 3d asks about gains after excluding selection for the wild-type allele.
            wt = {s for s in group if samples[s]["ALLELE_SELECTION"] == "Selection for WT allele"}
            gains = [samples[s]["KRAS_MUT_GAINED"] for s in group - wt if samples[s]["KRAS_MUT_GAINED"]]
            result["dosage"].append(dict(
                id=code + ("-wgd" if genome == "True" else "-nonwgd"), subsetId=code,
                genomeDoubled=genome.lower(), eligible=len(group), unavailable=bins.count(""),
                baselineCopies=base, baseline=bins.count(base), higherCopies=higher,
                higher=bins.count(higher), wtSelected=len(wt), gainTested=len(gains),
                gained=sum(int(v.removesuffix("+")) > 0 for v in gains), refs=REFS))
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", required=True, help="compare frozen MSK aggregates without writing")
    parser.parse_args()
    saved = json.loads((ROOT / "data/cohorts.json").read_text(encoding="utf-8"))
    for table, results in collect().items():
        if saved[table] != results:
            raise SystemExit(f"Review {table}. Public aggregates differ from the saved edition.")
        print(f"{table}: {len(results)} summaries match {REVISION[:12]}")


if __name__ == "__main__":
    main()
