"""Recompute the educational GIST summaries from public cBioPortal data in memory."""

import argparse
import csv
import hashlib
import json
from collections import defaultdict
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

API = "https://www.cbioportal.org/api/"
HUB = "d5f07cdbc33a25089222f91c6ec07a972da783a4"
ROOT = Path(__file__).resolve().parent
GENES = {
    "KIT": 3815, "PDGFRA": 5156, "NF1": 4763, "BRAF": 673, "KRAS": 3845, "NRAS": 4893,
    "HRAS": 3265, "SDHA": 6389, "SDHB": 6390, "SDHC": 6391, "SDHD": 6392, "MAX": 4149,
    "RB1": 5925, "CDKN2A": 1029, "TP53": 7157, "MDM2": 4193, "CDK4": 1019,
    "SETD2": 29072, "PTEN": 5728, "PIK3CA": 5290, "CCND1": 595, "FGF4": 2249,
}
CONSEQUENCES = {
    "Missense_Mutation", "Nonsense_Mutation", "Nonstop_Mutation", "Splice_Site",
    "Frame_Shift_Del", "Frame_Shift_Ins", "In_Frame_Del", "In_Frame_Ins", "Translation_Start_Site",
}
STUDIES = {
    "gist_msk_2023": ("cna", "Dermawan et al.", "37477937",
                      "Novel Genomic Risk Stratification Model for Primary Gastrointestinal Stromal Tumors (GIST) in the Adjuvant Therapy Era",
                      "Abstract and Methods, selection of primary gastric and small bowel cases for the recurrence model."),
    "gist_msk_2025": ("gistic", "Kelly et al.", "40694085",
                      "ctDNA as a Molecular Biomarker in the Phase II Trial of Imatinib plus Binimetinib in Patients with Advanced Gastrointestinal Stromal Tumor",
                      "Abstract, Methods and Results. The paper analyzes 31 participants. The portal is a separate specimen collection."),
}


def request(path, payload=None):
    query = Request(API + path, data=None if payload is None else json.dumps(payload).encode(),
                    headers={"Accept": "application/json", "Content-Type": "application/json"})
    with urlopen(query, timeout=90) as stream:
        return json.load(stream)


def membership(sid, suffix):
    key = sid + "_" + suffix
    listing = request("sample-lists/" + key)
    ids = set(listing["sampleIds"])
    if listing["studyId"] != sid or listing["sampleListId"] != key or len(ids) != listing["sampleCount"]:
        raise ValueError(f"Check {key} membership")
    return ids


def keyed(rows, field):
    result = {row["sampleId"]: row[field] for row in rows}
    if len(result) != len(rows):
        raise ValueError(f"Multiple {field} records for the same specimen")
    return result


def datahub(path):
    """Resolve ordinary files and Git LFS pointers at the same immutable revision."""
    key = f"cbioportal-curation-gene-update/datahub/{HUB}/{path}.txt"
    with urlopen("https://raw.githubusercontent.com/" + key, timeout=90) as stream:
        content = stream.read()
    if content.startswith(b"version https://git-lfs.github.com/"):
        checksum = content.split(b"oid sha256:")[1].split()[0].decode()
        with urlopen("https://media.githubusercontent.com/media/" + key, timeout=90) as stream:
            content = stream.read()
        if hashlib.sha256(content).hexdigest() != checksum:
            raise ValueError(f"Datahub pointer and file differ for {path}")
    return content.decode("utf-8-sig").splitlines()


def datahub_rows(sid, name):
    lines = datahub(f"public/{sid}/data_{name}")
    return csv.DictReader((line for line in lines if not line.startswith("#")), delimiter="\t")


def matrix(sid, tumors):
    """Preserve fractional codes that the public discrete API returns as integers."""
    raw = {}
    for row in datahub_rows(sid, "cna"):
        gene = row["Hugo_Symbol"]
        if gene not in GENES:
            continue
        if gene in raw:
            raise ValueError(f"Multiple source copy rows for {gene}")
        raw[gene] = {s: float(row[s]) for s in tumors if row.get(s) not in (None, "", "NA")}
    return raw


def describe(sid, patients, classes, sites, panel_for, genes_by_panel, sequenced, mutation_rows, copy_rows, raw):
    """Retain only tumor specimens for frequencies. Keep missing copy results out of denominators."""
    tumors = {s for s, kind in classes.items() if kind == "Tumor"}
    liquids = {s for s, kind in classes.items() if kind == "cfDNA"}
    if not tumors or tumors | liquids != patients.keys() or not tumors <= sites.keys():
        raise ValueError(f"Check sample classes and sample types for {sid}")
    sequenced_tumors = tumors & sequenced
    if not sequenced_tumors <= panel_for.keys() or not all(panel_for[s] in genes_by_panel for s in sequenced_tumors):
        raise ValueError(f"Missing tumor sequencing panel for {sid}")
    symbols = {v: k for k, v in GENES.items()}
    covered = {gene: {s for s in sequenced_tumors if gene in genes_by_panel[panel_for[s]]} for gene in GENES}
    hits = defaultdict(set)
    copy = defaultdict(dict)
    for r in mutation_rows:
        s, gene = r["sampleId"], symbols[r["entrezGeneId"]]
        if s not in sequenced_tumors or r["studyId"] != sid or r["molecularProfileId"] != sid + "_mutations":
            raise ValueError(f"Mutation outside the tumor sequencing selection in {sid}")
        if r["mutationType"] in CONSEQUENCES and (r.get("mutationStatus") or "").upper() != "GERMLINE":
            if s not in covered[gene]:
                raise ValueError(f"{gene} event outside its reported panel in {sid}")
            hits[gene].add(s)
    for r in copy_rows:
        s, gene = r["sampleId"], symbols[r["entrezGeneId"]]
        if s not in tumors or r["studyId"] != sid or r["molecularProfileId"] != sid + "_" + STUDIES[sid][0]:
            raise ValueError(f"Copy call outside the tumor selection in {sid}")
        value = r.get("value")
        if value is None:
            continue
        if value not in {-2, -1, 0, 1, 2} or s in copy[gene]:
            raise ValueError(f"Check duplicate or invalid {gene} copy calls for {sid}")
        if s in covered[gene]:
            original = raw[gene].get(s)
            if original != value and (original, value) != (-1.5, -2):
                raise ValueError(f"Check source and portal copy codes for {sid} {gene}")
            copy[gene][s] = original

    groups = {"all": tumors}
    if sid == "gist_msk_2023":
        for key in ("Primary", "Metastasis"):
            groups[key.lower()] = {s for s in tumors if sites[s] == key}
    tag = "g-msk" + sid[-2:]
    refs = [tag, tag + "-paper", tag + "-matrix", "g-port", "g-datahub", "g-format"]
    series = dict(id=tag, study=sid, specimens=len(patients), people=len(set(patients.values())),
                  tumors=len(tumors), tumorPeople=len({patients[s] for s in tumors}), cellFree=len(liquids),
                  bloodPeople=len({patients[s] for s in liquids}), panels=sorted({panel_for[s] for s in sequenced_tumors}),
                  refs=refs)
    subsets, counts = [], []
    for key, group in groups.items():
        if not group:
            raise ValueError(f"Missing {key} group in {sid}")
        code = tag + "-" + key
        shared = group & covered["KIT"] & covered["PDGFRA"]
        kit, pdgfra = shared & hits["KIT"], shared & hits["PDGFRA"]
        subsets.append(dict(id=code, cohortId=tag, group=key, tumors=len(group),
                            people=len({patients[s] for s in group}), jointlyTested=len(shared),
                            kitOnly=len(kit - pdgfra), pdgfraOnly=len(pdgfra - kit), both=len(kit & pdgfra),
                            neither=len(shared - kit - pdgfra), refs=refs))
        for gene in GENES:
            eligible = covered[gene] & group
            positive = hits[gene] & eligible
            paired = eligible & copy[gene].keys()
            deep = {s for s in paired if copy[gene][s] == -2}
            fractional = {s for s in paired if copy[gene][s] == -1.5}
            amplified = {s for s in paired if copy[gene][s] == 2}
            counts.append(dict(id=code + "-" + gene.lower(), subsetId=code, gene=gene, entrez=GENES[gene],
                               tested=len(eligible), detected=len(positive),
                               peopleTested=len({patients[s] for s in eligible}),
                               peopleDetected=len({patients[s] for s in positive}),
                               paired=len(paired), deepLoss=len(deep), fractional=len(fractional),
                               amplification=len(amplified), portalLoss=len(deep | fractional),
                               pairedDetected=len(positive & paired), overlap=len(positive & (deep | amplified)),
                               refs=refs))
    return series, subsets, counts


def datahub_fields(path):
    result = {}
    for line in datahub(path):
        key, sep, value = line.partition(":")
        if sep:
            result[key.strip()] = value.strip()
    return result


def verify_summary(record, **observations):
    differences = [field for field, value in observations.items() if record[field] != value]
    if differences:
        raise ValueError(f"Datahub differs for {record['id']} in {', '.join(differences)}")


def check_datahub(saved):
    """Recount source events independently of the portal, without claiming a fresh API result."""
    panels = {}
    for code in ("impact341", "impact410", "impact468", "impact505", "heme400"):
        meta = datahub_fields("reference_data/gene_panels/data_gene_panel_" + code)
        panels[meta["stable_id"]] = set(meta["gene_list"].split())
    counts = {(c["subsetId"], c["gene"]): c for c in saved["counts"]}
    shared = []
    for cohort in saved["cohorts"]:
        sid = cohort["study"]
        info = {r["SAMPLE_ID"]: r for r in datahub_rows(sid, "clinical_sample")}
        tissue = {s for s in info if info[s]["SAMPLE_CLASS"] == "Tumor"}
        liquid = {s for s in info if info[s]["SAMPLE_CLASS"] == "cfDNA"}
        patients = {s: r["PATIENT_ID"] for s, r in info.items()}
        covered = {r["SAMPLE_ID"]: r["mutations"] for r in datahub_rows(sid, "gene_panel_matrix")}
        sequenced = datahub_fields(f"public/{sid}/case_lists/cases_sequenced")
        eligible = tissue & set(sequenced["case_list_ids"].split())
        copy_list = datahub_fields(f"public/{sid}/case_lists/cases_cna")
        copy = matrix(sid, tissue & set(copy_list["case_list_ids"].split()))
        people = {patients[s] for s in tissue}
        shared.append((tissue, people))
        verify_summary(cohort, specimens=len(info), people=len(set(patients.values())),
                       tumors=len(tissue), tumorPeople=len(people), cellFree=len(liquid),
                       bloodPeople=len({patients[s] for s in liquid}), panels=sorted({covered[s] for s in eligible}))
        positive = defaultdict(set)
        for row in datahub_rows(sid, "mutations"):
            if row["Variant_Classification"] in CONSEQUENCES and row["Mutation_Status"].upper() != "GERMLINE":
                positive[row["Hugo_Symbol"]].add(row["Tumor_Sample_Barcode"])

        for sub in saved["subsets"]:
            if sub["cohortId"] != cohort["id"]:
                continue
            group = {s for s in tissue if sub["group"] == "all" or info[s]["SAMPLE_TYPE"].lower() == sub["group"]}
            tested = {g: {s for s in group & eligible if g in panels[covered[s]]} for g in GENES}
            both = tested["KIT"] & tested["PDGFRA"]
            kit, pdgfra = both & positive["KIT"], both & positive["PDGFRA"]
            verify_summary(sub, tumors=len(group), people=len({patients[s] for s in group}),
                           jointlyTested=len(both), kitOnly=len(kit - pdgfra), pdgfraOnly=len(pdgfra - kit),
                           both=len(kit & pdgfra), neither=len(both - kit - pdgfra))
            for gene, tested_set in tested.items():
                hits = tested_set & positive[gene]
                paired = tested_set & copy[gene].keys()
                values = [copy[gene][s] for s in paired]
                verify_summary(counts[sub["id"], gene], tested=len(tested_set), detected=len(hits),
                               peopleTested=len({patients[s] for s in tested_set}),
                               peopleDetected=len({patients[s] for s in hits}), paired=len(paired),
                               deepLoss=values.count(-2), fractional=values.count(-1.5),
                               amplification=values.count(2), pairedDetected=len(hits & paired),
                               overlap=sum(abs(copy[gene][s]) == 2 for s in hits & paired))
    left, right = shared
    verify_summary(saved["sharedKeys"][0], specimenKeys=len(left[0] & right[0]), patientKeys=len(left[1] & right[1]))


def collect():
    data = {"sources": [
        dict(id="g-port", author="cBioPortal for Cancer Genomics", year="2026",
             title="cBioPortal REST API", kind="Profile definitions",
             url="https://www.cbioportal.org/api/swagger-ui/index.html",
             locator="Studies, samples, clinical data, sample lists, gene panels, mutations and molecular data. Selected tumor specimens only for gene summaries."),
        dict(id="g-datahub", author="cBioPortal", year="2026",
             title="cBioPortal Datahub", kind="Data attribution",
             url="https://github.com/cBioPortal/datahub",
             locator="License, ODC Open Database License (ODbL 1.0). The cohort, subset and count tables are adapted aggregates."),
        dict(id="g-format", author="cBioPortal", year="2026", title="File formats",
             kind="Copy-number conventions", url="https://docs.cbioportal.org/file-formats/",
             locator="Discrete copy number data, five standard integer codes. The atlas reports a fractional source value separately."),
    ], "cohorts": [], "subsets": [], "counts": [], "sharedKeys": []}
    by_panel = {}
    tissue_keys = []
    for sid, (suffix, author, pmid, title, locator) in STUDIES.items():
        study = request("studies/" + sid)
        if not study["publicStudy"] or study["studyId"] != sid or study["cancerTypeId"] != "gist":
            raise ValueError(f"Check the public study definition for {sid}")
        samples = request(f"studies/{sid}/samples?projection=DETAILED")
        patients = keyed(samples, "patientId")
        if patients.keys() != membership(sid, "all") or not all(patients.values()):
            raise ValueError(f"Incomplete specimen linkage for {sid}")
        attrs = f"studies/{sid}/clinical-data?clinicalDataType=SAMPLE&attributeId="
        classes = keyed(request(attrs + "SAMPLE_CLASS"), "value")
        sites = keyed(request(attrs + "SAMPLE_TYPE"), "value")
        seq = membership(sid, "sequenced")
        cna = membership(sid, "cna")
        tumors = {s for s, v in classes.items() if v == "Tumor"}
        tissue_keys.append((tumors, {patients[s] for s in tumors}))
        profiles = "molecular-profiles/" + sid + "_"
        panel_rows = request(profiles + "mutations/gene-panel-data/fetch", {"sampleListId": sid + "_sequenced"})
        panel_for = keyed([r for r in panel_rows if r["sampleId"] in tumors and r["profiled"]], "genePanelId")
        for name in sorted(set(panel_for.values()) - by_panel.keys()):
            panel = request("gene-panels/" + name)
            by_panel[name] = {gene["hugoGeneSymbol"] for gene in panel["genes"]
                              if GENES.get(gene["hugoGeneSymbol"]) == gene["entrezGeneId"]}
        payload = {"sampleIds": sorted(seq & tumors), "entrezGeneIds": list(GENES.values())}
        mutations = request(profiles + "mutations/mutations/fetch?projection=SUMMARY", payload)
        copies = []
        genes = list(GENES.values())
        for start in range(0, len(genes), 8):
            batch = {"sampleIds": sorted(cna & tumors), "entrezGeneIds": genes[start:start+8]}
            copies.extend(request(profiles + suffix + "/molecular-data/fetch?projection=SUMMARY", batch))
        series, subsets, counts = describe(sid, patients, classes, sites, panel_for, by_panel, seq,
                                           mutations, copies, matrix(sid, tumors))
        series["imported"] = study["importDate"][:10]
        tag = series["id"]
        data["sources"].extend([
            dict(id=tag, author="Memorial Sloan Kettering Cancer Center via cBioPortal", year=series["imported"][:4],
                 title=study["name"], kind="Public cohort",
                 url="https://www.cbioportal.org/study/summary?id=" + sid,
                 locator=f"{sid}, import {series['imported']}. SAMPLE_CLASS, SAMPLE_TYPE, sequencing panels, _mutations and _{suffix} for tumor specimens. Selection in collect_cohorts.py."),
            dict(id=tag + "-paper", author=author, year=sid[-4:], title=title, kind="Cohort report",
                 url="https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/", locator=locator),
            dict(id=tag + "-matrix", author="cBioPortal Datahub", year="2026",
                 title=sid + " original study matrices", kind="Profile data",
                 url=f"https://github.com/cbioportal-curation-gene-update/datahub/tree/{HUB}/public/{sid}",
                 locator="Archived Datahub commit d5f07cdbc33a in the cBioPortal curation fork. data_cna.txt, gene rows and tumor columns. See also data_clinical_sample.txt and data_mutations.txt."),
        ])
        data["cohorts"].append(series)
        data["subsets"].extend(subsets)
        data["counts"].extend(counts)
    left, right = tissue_keys
    data["sharedKeys"].append(dict(id="g-overlap", specimenKeys=len(left[0] & right[0]),
                                   patientKeys=len(left[1] & right[1]),
                                   refs=["g-msk23-matrix", "g-msk25-matrix", "g-datahub"]))
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="compare the live portal profiles with the saved summary")
    mode.add_argument("--check-datahub", action="store_true", help="recount aggregates from the pinned Datahub files")
    args = parser.parse_args()
    if args.check or args.check_datahub:
        saved = json.loads((ROOT / "data/cohorts.json").read_text(encoding="utf-8"))
    try:
        if args.check_datahub:
            check_datahub(saved)
            print("Datahub specimen and person counts, panel coverage, sequence calls, source copy codes and overlap match.")
        elif args.check:
            if collect() != saved:
                raise SystemExit("The public profiles or summary changed. Review the study imports, panel definitions and aggregate counts.")
            print("Public study selection, panel membership and aggregate counts match the saved data.")
        else:
            print(json.dumps(collect(), ensure_ascii=False, indent=2))
    except (URLError, TimeoutError) as error:
        if args.check_datahub:
            raise SystemExit(f"Could not retrieve the pinned Datahub files ({error}). No comparison completed.") from error
        raise SystemExit(f"Could not finish the live comparison ({error}). "
                         "Use --check-datahub to verify the saved counts against the pinned study files.") from error
