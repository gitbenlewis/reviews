"""Compare two feature dictionaries. No expression or model weights are read."""
from argparse import ArgumentParser
from hashlib import sha256
import json
import warnings
from pathlib import Path

import h5py
import numpy as np

from prepare import field

REVISION = "6978d287b08ac777ca7c015e5220f2feec29ad0a"
SOURCE = "https://huggingface.co/scvi-tools/human-lung-cell-atlas-scanvi"


def order_hash(keys):
    return sha256(("\n".join(keys)+"\n").encode("utf-8")).hexdigest()


def align_query(symbols, genes, ids):
    """Exercise the pinned query routine with synthetic values and the actual identifiers."""
    from anndata import AnnData
    from pandas import Index
    from scipy.sparse import csr_matrix
    from scvi.model.base._archesmixin import MIN_VAR_NAME_RATIO, _pad_and_sort_query_anndata

    ref = Index(ids)
    x = AnnData(csr_matrix(np.ones((1,len(genes)),dtype=np.float32)))
    x.var_names = symbols
    try:
        _pad_and_sort_query_anndata(x,ref,inplace=False)
    except ValueError as err:
        if "No reference var names" not in str(err):
            raise
    else:
        raise AssertionError("Unexpected overlap with marrow feature names")
    x.var_names = genes
    with warnings.catch_warnings(record=True) as messages:
        warnings.simplefilter("always")
        out = _pad_and_sort_query_anndata(x,ref,inplace=False)
    assert out.var_names.equals(ref)
    np.testing.assert_array_equal(out.X.toarray().ravel(),ref.isin(genes))
    warned = any("Query data contains less than" in str(v.message) for v in messages)
    return dict(warning_threshold=MIN_VAR_NAME_RATIO, warned=warned,
                padded=int(len(ids)-out.X.nnz))


def audit(marrow, reference):
    var = marrow["var"]
    rna = field(var, "feature_types") == "GEX"
    # Some non-RNA entries have no gene_id. Mask before decoding categorical codes.
    codes = var["gene_id"][:][rna]
    if np.any(codes < 0):
        raise ValueError("Missing Ensembl ID among RNA features")
    symbols = var["_index"].asstr()[:][rna]
    genes = var["__categories"]["gene_id"].asstr()[:][codes]
    ids = reference["var"][reference["var"].attrs["_index"]].asstr()[:]
    if not all(len(keys) == len(set(keys)) for keys in (symbols, genes, ids)):
        raise ValueError("Duplicate RNA identifiers prevent a one-to-one match")
    cells, features = map(int, reference["X"].attrs["shape"])
    shapes = [reference["obsm"]["scanvi_latent_"+name].shape for name in ("qzm","qzv")]
    if shapes[0] != shapes[1] or shapes[0][0] != cells or features != len(ids):
        raise ValueError("Reference matrix and posterior dimensions differ")
    overlap = len(set(genes) & set(ids))
    return dict(revision=REVISION, reference=SOURCE+"/blob/"+REVISION+"/adata.h5ad",
                cells=cells, features=features, latent=shapes[0][1],
                datasets=len(reference["obs/dataset/categories"]),
                label_categories=len(reference["obs/scanvi_label/categories"]),
                minify_type=reference["uns/_scvi_adata_minify_type"][()].decode(),
                x_entries=reference["X/data"].size, layers=list(reference["layers"]),
                marrow_rna=len(genes), symbol_matches=len(set(symbols) & set(ids)),
                ensembl_matches=overlap, missing=features-overlap,
                query=align_query(symbols, genes, ids),
                reference_order_sha256=order_hash(ids), marrow_order_sha256=order_hash(genes))


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("marrow", type=Path)
    parser.add_argument("reference", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with h5py.File(args.marrow,"r") as marrow, h5py.File(args.reference,"r") as reference:
        report = audit(marrow,reference)
    args.output.write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    print(report["ensembl_matches"],"of",report["features"],"by gene_id")
