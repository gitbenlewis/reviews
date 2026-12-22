"""Read public protein annotations and TCGA aggregates. Never write patient or specimen records."""

import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

# Gene symbols for the historical groups in Lemmon & Schlessinger, Cell 2010, Fig. 1.
FAMILIES = {
    "ERBB": "EGFR ERBB2 ERBB3 ERBB4",
    "Insulin": "INSR IGF1R INSRR",
    "PDGFR": "PDGFRA PDGFRB CSF1R KIT FLT3",
    "VEGFR": "FLT1 KDR FLT4",
    "FGFR": "FGFR1 FGFR2 FGFR3 FGFR4",
    "PTK7": "PTK7",
    "TRK": "NTRK1 NTRK2 NTRK3",
    "ROR": "ROR1 ROR2",
    "MuSK": "MUSK",
    "MET": "MET MST1R",
    "TAM": "TYRO3 AXL MERTK",
    "TIE": "TIE1 TEK",
    "Eph": "EPHA1 EPHA2 EPHA3 EPHA4 EPHA5 EPHA6 EPHA7 EPHA8 EPHA10 EPHB1 EPHB2 EPHB3 EPHB4 EPHB6",
    "RET": "RET",
    "RYK": "RYK",
    "DDR": "DDR1 DDR2",
    "ROS": "ROS1",
    "LMR": "AATK LMTK2 LMTK3",
    "ALK": "ALK LTK",
    "STYK1": "STYK1",
}
GENES = {gene: family for family, group in FAMILIES.items() for gene in group.split()}
PORTAL = "https://www.cbioportal.org/api/"
STUDIES = {
    "brca": "Invasive breast carcinoma",
    "luad": "Lung adenocarcinoma",
    "stad": "Stomach adenocarcinoma",
    "coadread": "Colorectal adenocarcinoma",
    "blca": "Bladder urothelial carcinoma",
    "gbm": "Glioblastoma",
    "hnsc": "Head and neck squamous cell carcinoma",
    "laml": "Acute myeloid leukemia",
}
VARIANT_TYPES = {
    "Missense_Mutation", "Nonsense_Mutation", "Nonstop_Mutation", "Splice_Site",
    "Frame_Shift_Del", "Frame_Shift_Ins", "In_Frame_Del", "In_Frame_Ins", "Translation_Start_Site",
}
# Short labels from the Evidence & Conclusion Ontology (ECO). Preserve the codes as well.
EVIDENCE = {
    "ECO:0000255": "Sequence model",
    "ECO:0000269": "Experiment",
    "ECO:0007744": "Computation and experiment",
    "ECO:0000305": "Curator inference",
    "ECO:0000250": "Sequence similarity",
}


def proteins():
    query = "organism_id:9606 AND reviewed:true AND (" + " OR ".join("gene_exact:" + g for g in GENES) + ")"
    params = {"query": query, "format": "json", "size": 150,
              "fields": "accession,gene_primary,gene_synonym,protein_name,sequence,length,ft_transmem,ft_domain,"
                        "ft_signal,ft_topo_dom,ft_act_site,ft_binding,ft_mod_res,version,sequence_version,xref_geneid"}
    with urlopen("https://rest.uniprot.org/uniprotkb/search?" + urlencode(params), timeout=60) as stream:
        release = stream.headers["X-UniProt-Release"]
        records = json.load(stream)["results"]
    return annotate(records, release)


def feature_rows(gene, accession, features):
    for feature in features:
        kind = feature["type"]
        label = feature["description"].replace("; ", " · ")
        if kind == "Modified residue" and not label.startswith("Phosphotyrosine"):
            continue
        ligand = feature.get("ligand", {})
        if ligand:
            label = ligand["name"] + (" " + ligand["label"] if "label" in ligand else "")
        start, end = (feature["location"][k]["value"] for k in ("start", "end"))
        codes = sorted({e["evidenceCode"] for e in feature.get("evidences", [])})
        evidence = ", ".join(f"{EVIDENCE.get(c, 'Other')} ({c})" for c in codes)
        key = f"r-site-{gene}-{kind}-{start}-{end}" + ("-" + ligand["label"] if "label" in ligand else "")
        yield dict(id=key.lower().replace(" ", "-"), gene=gene, accession=accession, kind=kind,
                   label=label or "Signal peptide", start=start, end=end,
                   evidence=evidence or "No feature-level code listed", refs=["r-uni-" + accession])


def annotate(records, release):
    selected = {}
    for record in records:
        names = record["genes"][0]
        gene = names["geneName"]["value"]
        if gene not in GENES:  # For example, MET is also a synonym of SLTM.
            continue
        if gene in selected:
            raise ValueError(f"Ambiguous primary symbol {gene}")
        accession = record["primaryAccession"]
        aliases = [name["value"] for name in names.get("synonyms", [])]
        entrez, = [int(ref["id"]) for ref in record["uniProtKBCrossReferences"] if ref["database"] == "GeneID"]
        features = record["features"]
        kinase, = [f["location"] for f in features if f["type"] == "Domain" and "kinase" in f["description"].lower()]
        spans = [f["location"] for f in features if f["type"] == "Transmembrane"]
        membrane = [f"{s['start']['value']}-{s['end']['value']}" for s in spans]
        name = record["proteinDescription"]["recommendedName"]["fullName"]["value"]
        version = record["entryAudit"]["entryVersion"]
        seq_version = record["entryAudit"]["sequenceVersion"]
        source = dict(id="r-uni-" + accession, author="The UniProt Consortium", year=release[:4],
                      title=f"{gene} · {name} ({accession})", kind="Reviewed protein record",
                      url=f"https://www.uniprot.org/uniprotkb/{accession}/entry",
                      locator=f"UniProtKB {release}, entry {version}, canonical sequence {seq_version}. "
                              "Function, names, topology, processing, domains, active and binding sites, modified residues.")
        if gene == "EGFR":
            source["locator"] += " Signal peptide 1–24 and phosphotyrosines 1069, 1092, 1110 and 1172."
        elif gene == "INSR":
            source["locator"] += " Signal peptide 1–27 and natural variant Arg1201Gln."
        receptor = dict(id="r-" + gene.lower(), gene=gene, family=GENES[gene], name=name, aliases=", ".join(aliases),
                        accession=accession, entrez=entrez, release=release, entryVersion=version, sequenceVersion=seq_version,
                        length=record["sequence"]["length"], sequence=record["sequence"]["value"], membrane=membrane,
                        kinaseStart=kinase["start"]["value"], kinaseEnd=kinase["end"]["value"],
                        refs=[source["id"], "p20602996"])
        selected[gene] = receptor, source, list(feature_rows(gene, accession, features))
    if GENES.keys() - selected.keys():
        raise ValueError(f"Missing primary symbols {sorted(GENES.keys() - selected.keys())}")
    ordered = [selected[g] for g in GENES]
    return [r for r, _, _ in ordered], [s for _, s, _ in ordered], [f for _, _, rows in ordered for f in rows]


def request(path, payload=None):
    req = Request(PORTAL + path, data=None if payload is None else json.dumps(payload).encode(),
                  headers={"Content-Type": "application/json", "Accept": "application/json"})
    with urlopen(req, timeout=90) as stream:
        return json.load(stream)


def sample_set(sid, suffix):
    key = sid + "_" + suffix
    record = request("sample-lists/" + key)
    samples = set(record["sampleIds"])
    if (record["studyId"] != sid or record["sampleListId"] != key
            or not samples or len(samples) != record["sampleCount"]):
        raise ValueError(f"Check membership of {key}")
    return samples


def cross_tabulate(sid, seq, cna, listed, genes, variants, copies):
    """One specimen per cell and gene. Missing copy calls do not count as negatives."""
    if not listed.issubset(seq & cna):
        raise ValueError(f"Combined list includes specimens outside the two source lists for {sid}")
    hits = defaultdict(set)
    calls = defaultdict(dict)
    for item in variants:
        sample = item["sampleId"]
        gene = genes[item["entrezGeneId"]]
        if sample not in seq or item["studyId"] != sid or item["molecularProfileId"] != sid + "_mutations":
            raise ValueError(f"Mutation outside profile for {sid}")
        if (item.get("mutationStatus") or "").casefold() != "germline" and item["mutationType"] in VARIANT_TYPES:
            hits[gene].add(sample)
    for row in copies:
        sample = row["sampleId"]
        gene = genes[row["entrezGeneId"]]
        if sample not in cna or row["studyId"] != sid or row["molecularProfileId"] != sid + "_gistic":
            raise ValueError(f"Copy number outside profile for {sid}")
        value = row.get("value")
        if value is None:
            continue
        if sample in calls[gene] or value not in {-2, -1, 0, 1, 2}:
            raise ValueError(f"Duplicate or unexpected discrete value for {sid} {gene}")
        calls[gene][sample] = value
    key = "r-tcga-" + sid.split("_")[0]
    rows = []
    for gene in genes.values():
        measured = seq.intersection(calls[gene])
        if not measured:
            raise ValueError(f"No paired measurements for {sid} {gene}")
        for membership, eligible in (("intersection", measured), ("combined", measured & listed)):
            mutation = hits[gene] & eligible
            amp = {s for s in eligible if calls[gene][s] == 2}
            rows.append(dict(id=f"{key}-{gene.lower()}-{membership}", cohortId=key, gene=gene, membership=membership,
                             eligible=len(eligible), mutationOnly=len(mutation - amp), both=len(mutation & amp),
                             amplificationOnly=len(amp - mutation), neither=len(eligible - (amp | mutation)),
                             refs=[key + "-source", "r-cbio"]))
    return rows


def landscape(receptors):
    ids = {row["entrez"]: row["gene"] for row in receptors}
    cohorts, pairs, sources = [], [], []
    for code, disease in STUDIES.items():
        sid = code + "_tcga_pan_can_atlas_2018"
        study = request("studies/" + sid)
        seq = sample_set(sid, "sequenced")
        cna = sample_set(sid, "cna")
        listed = sample_set(sid, "cnaseq")
        key = "r-tcga-" + code
        imported = study["importDate"][:10]
        url = "https://www.cbioportal.org/study/summary?id=" + sid
        source = dict(id=key + "-source", author="The Cancer Genome Atlas via cBioPortal",
                      year=imported[:4], title=study["name"], kind="Cohort snapshot", url=url,
                      locator=f"{sid} · import {imported}. Compare _sequenced ∩ _cna against _cnaseq. "
                              "Use _mutations and discrete _gistic profiles, counted by shared specimen ID.")
        sources.append(source)
        cohorts.append(dict(id=key, study=sid, disease=disease, imported=imported, sequenced=len(seq),
                            copyProfile=len(cna), shared=len(seq & cna), listed=len(listed), refs=[source["id"], "r-cbio"]))
        profile = "molecular-profiles/" + sid
        mutations = request(profile + "_mutations/mutations/fetch?projection=SUMMARY",
                            {"sampleListId": sid + "_sequenced", "entrezGeneIds": list(ids)})
        # Bound the response size for copy profiles, which have one entry per gene and specimen.
        for start in range(0, len(ids), 8):
            batch = {i: ids[i] for i in list(ids)[start:start + 8]}
            copies = request(profile + "_gistic/molecular-data/fetch?projection=SUMMARY",
                             {"sampleListId": sid + "_cna", "entrezGeneIds": list(batch)})
            variants = (m for m in mutations if m["entrezGeneId"] in batch)
            pairs.extend(cross_tabulate(sid, seq, cna, listed, batch, variants, copies))
        print(f"{disease} · {len(seq & cna)} shared specimens, {len(listed)} on the combined list", file=sys.stderr)
    return cohorts, pairs, sources


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare with the published local snapshot")
    args = parser.parse_args()
    receptors, protein_sources, features = proteins()
    cohorts, pairs, study_sources = landscape(receptors)
    snapshot = dict(receptors=receptors, features=features, cohorts=cohorts, pairs=pairs, sources=protein_sources + study_sources)
    if args.check:
        saved = json.loads((Path(__file__).parent / "data/reference.json").read_text(encoding="utf-8"))
        for table, rows in snapshot.items():
            expected = {row["id"]: row for row in saved[table]}
            if table != "sources" and expected.keys() != {row["id"] for row in rows}:
                raise SystemExit(f"Review changed public identifiers in {table}")
            for row in rows:
                current = expected.get(row["id"], {})
                # Editorial notes can cite additional papers alongside the imported record.
                if any((not set(v).issubset(current.get(k, ())) if k == "refs" else current.get(k) != v)
                       for k, v in row.items()):
                    raise SystemExit(f"Review changed public data in {table} for {row['id']}")
        print("Public receptor and cohort records match the reviewed snapshot.")
    else:
        json.dump(snapshot, sys.stdout, indent=2, ensure_ascii=False)
        print()


if __name__ == "__main__":
    main()
