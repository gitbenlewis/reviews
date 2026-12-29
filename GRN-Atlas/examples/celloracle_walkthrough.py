"""Fit a mouse blood GRN on the Morris lab's public tutorial data. See README.md.

This is an independent analysis using CellOracle 0.20.0. It does not deserialize
a Links or Oracle object. Only the H5AD, prior and supplementary CSV are inputs.
"""
import argparse
import hashlib
from importlib.metadata import version
import json
from pathlib import Path
import random

import celloracle as co
from celloracle.applications import Gradient_calculator, Oracle_development_module
import numpy as np
import pandas as pd
import scanpy as sc


H5 = "Paul_etal_v202204.h5ad"
PRIOR = "mm9_mouse_atac_atlas_data_TSS_and_cicero_0.9_accum_threshold_10.5_DF_peaks_by_TFs_v202204.parquet"
EXTRA = "TF_data_in_Paul15.csv"
SHA256 = {
    H5: "518e62dc7207fe4ccae29c6cfeffada3f77bd58bd12effc8144abe1aadb28867",
    PRIOR: "adb95f68f3b03c8522eb9cf55a0a4235bc663c991a10dc655902c1f1cd854129",
    EXTRA: "babcb196965a29dea24614bfe04da38cbd9b305447d1b4f8b536085e5b2ee61a",
}
GROUP = "louvain_annot"
TF = "Gata1"


def prepare(folder):
    for filename, expected in SHA256.items():
        if hashlib.sha256((folder / filename).read_bytes()).hexdigest() != expected:
            raise ValueError("Tutorial release mismatch for " + filename)
    adata = sc.read_h5ad(folder / H5)
    adata.X = adata.layers["raw_count"].copy()
    print("Counts", adata.shape, "groups", adata.obs[GROUP].nunique())
    model = co.Oracle()
    model.import_anndata_as_raw_count(adata=adata, cluster_column_name=GROUP, embedding_name="X_draw_graph_fa")
    model.import_TF_data(TF_info_matrix=pd.read_parquet(folder / PRIOR))
    extra = pd.read_csv(folder / EXTRA)
    targets = {row.TF: row.Target_genes.replace(" ", "").split(",") for row in extra.itertuples()}
    model.addTFinfo_dictionary(co.utility.inverse_dictionary(targets))
    print("Base network with additional targets imported")
    model.perform_PCA()
    # The first change in whether the incremental variance exceeds 0.002, as in the notebook.
    gain = np.diff(np.cumsum(model.pca.explained_variance_ratio_))
    pcs = min(int(np.flatnonzero(np.diff(gain > 0.002))[0]), 50)
    k = int(0.025 * adata.n_obs)
    print("Dimensions", pcs, "smoothing neighbors", k)
    model.knn_imputation(n_pca_dims=pcs, k=k, balanced=True, b_sight=k*8, b_maxl=k*4, n_jobs=1)
    return model, pcs, k


def infer(model, folder):
    print("Fitting the cluster networks")
    links = model.get_links(cluster_name_for_GRN_unit=GROUP, alpha=10, bagging_number=20,
                            model_method="bagging_ridge", verbose_level=1, n_jobs=1)
    # Plain tables can be inspected or used to repeat the projection without another fit.
    for name, frame in links.links_dict.items():
        frame.to_csv(folder / (name + ".csv"), index=False)
    return links


def read_fit(model, folder):
    from celloracle.network_analysis.links_object import Links

    labels = sorted(model.adata.obs[GROUP].unique())
    # The fitted coefficients are float32. CSV has no dtype and would otherwise reload as float64.
    frames = {name: pd.read_csv(folder / (name + ".csv"), float_precision="round_trip")
                    .astype({"coef_mean": "float32", "coef_abs": "float32"}) for name in labels}
    return Links(name=GROUP, links_dict=frames)


def select(links, cap):
    links.filter_links(p=0.001, weight="coef_abs", threshold_number=cap)
    groups = []
    for label, frame in sorted(links.filtered_links.items()):
        rows = frame.reset_index(drop=True)
        edges = rows.loc[rows.source == TF]
        groups.append(dict(cluster=label, retained=len(rows),
                           targets=[dict(gene=row.target, weight=round(float(row.coef_mean), 8),
                                         rank=int(row.Index)+1) for row in edges.itertuples()]))
    return groups


def gradient(model):
    # This H5AD calls its ordering dpt_pseudotime. The other demo object uses Pseudotime.
    grad = Gradient_calculator(oracle_object=model, pseudotime_key="dpt_pseudotime")
    grad.calculate_p_mass(smooth=0.8, n_grid=40, n_neighbors=200, n_jobs=1)
    grad.calculate_mass_filter(min_mass=0.01, plot=False)
    grad.transfer_data_into_grid(args={"method": "polynomial", "n_poly": 3}, plot=False)
    grad.calculate_gradient()
    return grad


def project(model, grad, steps):
    model.simulate_shift(perturb_condition={TF: 0.0}, n_propagation=steps)
    model.estimate_transition_prob(n_neighbors=200, knn_random=True, sampled_fraction=1,
                                   n_jobs=1, threads=1, calculate_randomized=True, random_seed=15071990)
    model.calculate_embedding_shift(sigma_corr=0.05)
    dev = Oracle_development_module()
    dev.load_differentiation_reference_data(gradient_object=grad)
    dev.load_perturb_simulation_data(oracle_object=model)
    dev.calculate_inner_product()
    keep = ~(dev.mass_filter_simulation | dev.mass_filter_reference)
    fields = np.column_stack((dev.flow, dev.flow_rndm, dev.inner_product, dev.inner_product_random))
    if not np.isfinite(fields[keep]).all():
        raise ValueError("Nonfinite grid estimates")
    return keep, fields


def run(args):
    random.seed(123)
    np.random.seed(123)
    model, pcs, k = prepare(args.inputs)
    if args.replay_fit:
        links = read_fit(model, args.output)
    else:
        args.output.mkdir(parents=True, exist_ok=False)
        links = infer(model, args.output)
    grad = gradient(model)
    xy = grad.gridpoints_coordinates
    descriptors = np.column_stack((np.arange(len(xy)), xy, grad.pseudotime_on_grid, grad.ref_flow))
    results = dict(version=version("celloracle"), pcs=pcs, k=k, tf=TF, size=40,
                   refs=[18, 19, 20, 21, 22, 23, 27, 28, 83], networks={}, runs=[])
    shared = None
    for cap, steps in ((10000, [3, 1]), (2000, [3])):
        results["networks"][cap] = select(links, cap)
        model.get_cluster_specific_TFdict_from_Links(links_object=links)
        model.fit_GRN_for_simulation(alpha=10, use_cluster_specific_TFdict=True, verbose_level=0)
        for count in steps:
            print(f"Projection with link cap {cap} and propagation length {count}")
            keep, fields = project(model, grad, count)
            if shared is None:
                shared = keep
                results["grid"] = descriptors[keep].round(9).tolist()
            elif not np.array_equal(shared, keep):
                raise ValueError("Compare projections only on matched grid positions")
            print("Retained", int(keep.sum()), "positions, negative scores", int((fields[keep, 4] < 0).sum()))
            results["runs"].append(dict(cap=cap, steps=count, vectors=fields[keep].round(9).tolist()))
    path = args.output / "simulation.json"
    path.write_text(json.dumps(results, allow_nan=False, separators=(",", ":")) + "\n")
    print("Saved", path.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("inputs", type=Path, help="Folder with the three public input files")
    parser.add_argument("output", type=Path, help="New directory for fitted tables and summary")
    parser.add_argument("--replay-fit", action="store_true", help="Reuse your own fitted CSVs in output")
    run(parser.parse_args())
