"""Audit the public CITE-seq release in bounded blocks and draw equal donor samples."""
from argparse import ArgumentParser
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

import h5py
import numpy as np
from scipy import sparse

SOURCE = "https://ftp.ncbi.nlm.nih.gov/geo/series/GSE194nnn/GSE194122/suppl/GSE194122_openproblems_neurips2021_cite_BMMC_processed.h5ad.gz"
ARCHIVE_SHA = "b9b50fade9349719cba23c97c6515d3501a32ee3735fe95fe51221d2e8a5f361"
RELEASE_SHA = "a0d193bb30f01a280c219c3ac40fd4b0a46b7c3bcb89223a1053f0f9a4cef434"
GEO = "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE194122&targ=gsm&form=text&view=brief"
SEED = 194122
PER_DONOR = 1536


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def sample_records(path):
    records = {}
    for sample in path.read_text().split("^SAMPLE = ")[1:]:
        site, number, assay = re.search(r"!Sample_title = Site (\d+) Donor (\d+) (.*)", sample).groups()
        donor = re.search(r"!Sample_characteristics_ch1 = donor id: (\d+)", sample)[1]
        records.setdefault(assay.strip(), {})[f"s{site}d{number}"] = int(donor)
    cite, gex, atac = (records[k] for k in ("Cite (GEX & ADT)", "Multiome (GEX)", "Multiome (ATAC)"))
    if gex != atac:
        raise ValueError("Multiome sample pairing changed")
    report = {k:dict(records=len(d), donors=len(set(d.values()))) for k,d in records.items()}
    report["shared_site_donor"] = len(set(cite.items()) & set(gex.items()))
    report["unique_donors"] = len(set(cite.values()) | set(gex.values()))
    return cite, report


def field(group, key):
    codes = group[key][:]
    if key not in group["__categories"]:
        return codes
    if np.any(codes < 0):
        raise ValueError(f"Missing {key} in sample key")
    return group["__categories"][key].asstr()[:][codes]


def read_data(f, lookup):
    obs, var = f["obs"], f["var"]
    batch, label, donor, site = (field(obs, col) for col in ("batch","cell_type","DonorID","Site"))
    barcode = obs["_index"].asstr()[:]
    assert len(set(barcode)) == len(batch)
    assert all(bc.endswith("-" + b) for bc, b in zip(barcode, batch))
    assert set(batch) == set(lookup)
    assert all(lookup[b] == d and b.startswith("s" + s[4:] + "d") for b,d,s in zip(batch,donor,site))
    features = var["_index"].asstr()[:]
    types = field(var, "feature_types")
    rna, adt = types == "GEX", types == "ADT"
    assert (rna | adt).all()
    assert all(np.unique(features[mask]).size == mask.sum() for mask in (rna,adt))
    d = f["layers/counts"]
    assert d.attrs["encoding-type"] == "csr_matrix" and tuple(d.attrs["shape"]) == (len(batch),len(features))
    row = d["indptr"][:]
    if row[0] != 0 or np.any(np.diff(row) < 0) or row[-1] != len(d["data"]):
        raise ValueError("Invalid count offsets")
    rng = np.random.default_rng(SEED)
    keys = rng.permutation(sorted(set(donor)))
    codes = np.array([chr(65+i) for i in range(len(keys))])
    group = np.empty(len(batch),dtype="U1")
    selected = np.zeros(len(batch), bool)
    for code, person in zip(codes, keys):
        indices = np.flatnonzero(donor == person)
        group[indices] = code
        selected[rng.choice(indices, size=PER_DONOR, replace=False)] = True
    gex, proteins, depths = [], [], []
    for start in range(0,len(batch),1536):
        stop = min(start+1536,len(batch))
        block = slice(row[start],row[stop])
        values = d["data"][block]
        cols = d["indices"][block]
        if not np.all(np.isfinite(values) & (values >= 0) & (values == np.floor(values))):
            raise ValueError("Invalid count value")
        mat = sparse.csr_matrix((values,cols,row[start:stop+1]-row[start]),shape=(stop-start,len(features)))
        mat.check_format(full_check=True)
        mat.sum_duplicates()
        ind = selected[start:stop]
        g, p = mat[:,rna], mat[:,adt]
        depths.append(np.column_stack([g.sum(axis=1).A1,p.sum(axis=1).A1]))
        gex.append(g[ind])
        proteins.append(p[ind].toarray())
    depths = np.vstack(depths)
    if np.any(depths <= 0):
        raise ValueError("Empty modality in an eligible record")
    flow = []
    for code in codes:
        use = group == code
        sub = use & selected
        flow.append(dict(fold=code, cells=int(use.sum()), batches=len(set(batch[use])),
                         sampled=int(sub.sum()), sites=len(set(site[use])), labels=len(set(label[sub]))))
    audit = dict(cells=len(label), genes=int(rna.sum()), proteins=int(adt.sum()),
                 shared_names=len(set(features[rna]) & set(features[adt])),
                 median_counts=np.median(depths,axis=0).tolist(),
                 labels=len(set(label)), labels_in_draw=len(set(label[selected])),
                 sites=len(set(site)), batches=len(set(batch)), donors=len(keys),
                 row_key_unique=True, batch_match=True, count_layer="layers/counts",
                 sample_seed=SEED, per_donor=PER_DONOR, draw=int(selected.sum()), flow=flow,
                 original_split={str(k):int(v) for k,v in Counter(field(obs,"is_train")).items()})
    arrays = dict(group=group[selected], site=site[selected].astype(str), label=label[selected].astype(str),
                  genes=features[rna].astype(str), proteins=features[adt].astype(str), adt=np.vstack(proteins))
    return sparse.vstack(gex, format="csr"), arrays, audit


def main():
    parser = ArgumentParser()
    parser.add_argument("folder", type=Path, help="Inputs cite.h5ad and geo.txt, also holds intermediate matrices")
    parser.add_argument("output", type=Path, help="Aggregate audit JSON")
    args = parser.parse_args()
    root = args.folder
    source = root/"cite.h5ad"
    if digest(source) != RELEASE_SHA:
        raise ValueError("Different input file. Verify the release before comparing reported scores.")
    if (root/"cite.h5ad.gz").exists() and digest(root/"cite.h5ad.gz") != ARCHIVE_SHA:
        raise ValueError("Archive digest differs from the documented deposit")
    lookup, geo = sample_records(root/"geo.txt")
    with h5py.File(source, "r") as f:
        x, arrays, report = read_data(f, lookup)
    report.update(source=SOURCE, compressed_sha256=ARCHIVE_SHA, h5ad_sha256=RELEASE_SHA,
                  sample_records=GEO, metadata=geo)
    sparse.save_npz(root/"rna.npz", x, compressed=False)
    np.savez(root/"observations.npz", **arrays)
    args.output.write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
    print(report["draw"], "paired cells from", report["donors"], "donors")


if __name__ == "__main__":
    main()
