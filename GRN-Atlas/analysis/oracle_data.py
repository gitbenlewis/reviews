"""Extract aggregate measurements and published model summaries without loading Python objects."""
import argparse
import collections
import csv
import hashlib
import json
from pathlib import Path
import pickletools
import zlib

import h5py
import numpy as np
import pyarrow.parquet as parquet

INPUTS = {
    "Paul_etal_v202204.h5ad": "518e62dc7207fe4ccae29c6cfeffada3f77bd58bd12effc8144abe1aadb28867",
    "links_louvain_v20260430.celloracle.links": "c56196c75b3f01f1375f98069314025d57083f009bff2e24102ae82182cfc5c0",
    "mm9_mouse_atac_atlas_data_TSS_and_cicero_0.9_accum_threshold_10.5_DF_peaks_by_TFs_v202204.parquet":
        "adb95f68f3b03c8522eb9cf55a0a4235bc663c991a10dc655902c1f1cd854129",
}
FACTORS = ["Gata1", "Cebpa", "Spi1", "Gata2", "Klf1"]


def link_tables(path):
    # This HDF5 uses compressed pickles. Read only literal tokens from the documented snapshot.
    # Never unpickle an external Python object. The layout is specific to this archived file.
    with h5py.File(path) as f:
        def fields(key):
            return [value for op, value, _ in pickletools.genops(zlib.decompress(f["&" + key][:].tobytes()))
                    if op.name in {"SHORT_BINUNICODE", "BINBYTES"}]
        groups = fields("cluster")
        fields_in_order = fields("filtered_links")
        if fields("model_method") != ["bagging_ridge"] or not groups:
            raise ValueError("Unexpected tutorial model")
    names = [x for x in fields_in_order if isinstance(x, str)]
    order = names.index("source")
    if names[order:order + 6] != ["source", "target", "coef_mean", "coef_abs", "p", "-logp"]:
        raise ValueError("Unexpected column order")
    cursor = 0
    for group in groups:
        begin = fields_in_order.index(group, cursor) + 1
        block = next(j for j in range(begin, len(fields_in_order)) if isinstance(fields_in_order[j], bytes))
        weights = np.frombuffer(fields_in_order[block], dtype="<f4").reshape(2, -1)
        n = weights.shape[1]
        start = begin if cursor else fields_in_order.index("|", begin) + 1
        source, target = fields_in_order[start:start + n], fields_in_order[start + n:start + 2*n]
        if (len(target) != n or len(set(zip(source, target))) != n or
                not np.isfinite(weights).all() or not np.allclose(np.abs(weights[0]), weights[1]) or
                (np.diff(weights[1]) > 1e-6).any()):
            raise ValueError("Unsupported link layout or ranking in " + group)
        yield group, list(zip(source, target, weights[0].tolist()))
        cursor = block + 1


def summarize(folder):
    paths = [folder / name for name in INPUTS]
    for path in paths:
        # File identity matters because the non-executing token reader is version specific.
        if hashlib.sha256(path.read_bytes()).hexdigest() != INPUTS[path.name]:
            raise ValueError(f"Review the version and layout of {path.name} before parsing")
    with h5py.File(paths[0]) as f:
        labels = f["obs/__categories/louvain_annot"].asstr()[:].tolist()
        membership = f["obs/louvain_annot"][:]
        time = f["obs/dpt_pseudotime"][:]
        coords = f["obsm/X_draw_graph_fa"][:]
        symbols = f["var/_index"].asstr()[:].tolist()
        counts = {tf: f["layers/raw_count"][:, symbols.index(tf)] for tf in FACTORS}
    # Bin the public force-directed projection, preserving aspect ratio and y-up orientation.
    points = np.rint((coords - coords.min(axis=0)) / np.ptp(coords, axis=0).max() * 160).astype(int)
    peaks = parquet.read_table(paths[2], columns=["peak_id", "gene_short_name", *FACTORS]).to_pandas()
    allowed = {}
    for tf in FACTORS:
        evidence = peaks.loc[peaks[tf] > 0].groupby("gene_short_name").peak_id.nunique()
        allowed[tf] = {k: int(v) for k, v in evidence.items() if k in symbols and k != tf}
    with (folder / "TF_data_in_Paul15.csv").open() as f:
        added = {row["TF"]: set(row["Target_genes"].replace(" ", "").split(","))
                 for row in csv.DictReader(f)}
    links = dict(link_tables(paths[1]))
    if set(labels) != set(links):
        raise ValueError("Mismatched cluster labels")
    result = []
    for i, label in enumerate(labels):
        rows = links[label]
        if {v for a, b, _ in rows for v in (a, b)} - set(symbols):
            raise ValueError(f"Unexpected feature in {label}")
        take = membership == i
        histogram = collections.Counter(map(tuple, points[take].tolist()))
        entry = dict(cluster=label, n=int(take.sum()), time=round(float(np.median(time[take])), 5),
                     retained=len(rows), bins=[[x, y, n] for (x, y), n in sorted(histogram.items())], factors={})
        for tf in FACTORS:
            outgoing = [(rank, b, w) for rank, (a, b, w) in enumerate(rows, 1) if a == tf]
            hit = int(np.count_nonzero(counts[tf][take]))
            targets = [dict(gene=b, weight=round(w, 8), rank=rank, regions=allowed[tf].get(b, 0),
                            extra=b in added.get(tf, set()))
                       for rank, b, w in outgoing]
            entry["factors"][tf] = dict(detected=hit, outgoing=len(outgoing),
                                        incoming=sum(b == tf for _, b, _ in rows),
                                        positive=sum(w > 0 for _, _, w in outgoing), targets=targets)
        # Background context on the cover is an actual two-step neighborhood.
        if label in {"Ery_4", "MEP_0", "GMP_2"}:
            direct = {b for a, b, _ in rows if a == "Gata1"}
            entry["context"] = [[a, b, round(w, 7)] for a, b, w in rows
                                if b in direct and a != "Gata1"]
        result.append(entry)
    return dict(n=len(points), genes=len(symbols), regionRows=len(peaks), factors=FACTORS,
                possible={k: len(v) for k, v in allowed.items()}, groups=result, refs=[18, 19, 20, 21, 22, 23, 83])


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("files", type=Path)
    cli.add_argument("out", type=Path)
    args = cli.parse_args()
    args.out.write_text(json.dumps(summarize(args.files), separators=(",", ":"), allow_nan=False) + "\n")
