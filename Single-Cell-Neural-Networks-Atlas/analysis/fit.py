"""Run grouped RNA comparisons and paired-panel prediction. No network access required."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from time import perf_counter
import gc
import json
import logging
import resource
import sys

import anndata
import numpy as np
import pandas as pd
import scvi
import torch
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler

from design import DIM, SEED, calibrate, label_subset, load, partitions, probe, representations

UNLABELED = "unassigned"
BATCH = 256


def state(model):
    h = sha256()
    for name, t in model.module.state_dict().items():
        h.update(name.encode())
        h.update(t.detach().cpu().contiguous().numpy().tobytes())
    return h.hexdigest()


def new_data(array, names):
    a = anndata.AnnData(X=array.copy())
    a.var_names = names
    return a


def settings(epochs):
    return dict(max_epochs=epochs, batch_size=BATCH, train_size=1.0, accelerator="cpu",
                devices=1, enable_progress_bar=False, enable_model_summary=False,
                logger=False, enable_checkpointing=False)


def footprint(model, start):
    # getrusage returns bytes on macOS and kibibytes on Linux.
    scale = 2**20 if sys.platform=="darwin" else 2**10
    return dict(parameters=sum(t.numel() for t in model.module.parameters() if t.requires_grad),
                seconds=round(perf_counter()-start,3),
                process_peak_mib=round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/scale,1))


def train_rna(raw, genes, likelihood, seed, epochs):
    scvi.settings.seed = seed
    start = perf_counter()
    train = new_data(raw[0],genes)
    scvi.model.SCVI.setup_anndata(train)
    model = scvi.model.SCVI(train, gene_likelihood=likelihood, n_hidden=128, n_latent=DIM,
                            n_layers=1, use_observed_lib_size=True)
    model.train(**settings(epochs), early_stopping=False, plan_kwargs=dict(n_epochs_kl_warmup=10))
    info = footprint(model,start)
    digest = state(model)
    arrays = [train, new_data(raw[1],genes), new_data(raw[2],genes)]
    z = [model.get_latent_representation(adata=a, give_mean=True, batch_size=BATCH) for a in arrays]
    draw = model.posterior_predictive_sample(adata=arrays[2], n_samples=1, batch_size=BATCH)
    if hasattr(draw,"todense"):
        draw = draw.todense()
    draw = np.asarray(draw).reshape(raw[2].shape)
    assert np.isfinite(draw).all() and (draw >= 0).all()
    assert digest == state(model)
    return model, z, info, (draw==0).mean(1)


def train_scanvi(base, raw, names, labels, keep, seed, epochs):
    scvi.settings.seed = seed
    start = perf_counter()
    a = new_data(raw[0],names)
    a.obs["label"] = pd.Categorical(np.where(keep,labels,UNLABELED))
    model = scvi.model.SCANVI.from_scvi_model(base, labels_key="label", adata=a,
                                               unlabeled_category=UNLABELED)
    model.train(**settings(epochs), early_stopping=False, plan_kwargs=dict(n_epochs_kl_warmup=1))
    info = footprint(model,start)
    digest = state(model)
    matrices = []
    for data in raw[1:]:
        query = new_data(data,names)
        query.obs["label"] = pd.Categorical([UNLABELED]*len(data))
        scores = model.predict(query, soft=True, use_posterior_mean=True, batch_size=BATCH)
        matrices.append(scores)
    assert digest == state(model)
    assert matrices[0].columns.equals(matrices[1].columns)
    classes = matrices[0].columns.to_numpy().astype(str)
    assert set(classes) == set(labels[keep])
    return classes, [s.to_numpy() for s in matrices], info


def protein_mask(training_count,seed):
    paired = np.ones(training_count,dtype=bool)
    paired[np.random.default_rng(seed).permutation(training_count)[:training_count//4]] = False
    return paired


def panel_data(x, names, proteins, counts=None, paired=None):
    a = new_data(x,names)
    p = np.zeros((len(x), len(proteins)),np.float32)
    if counts is None:
        paired = np.zeros(len(x),bool)
    else:
        p[paired] = counts
    a.obs["design"] = pd.Categorical(np.where(paired,"paired","rna"),categories=["paired","rna"])
    a.obsm["adt"] = p
    a.uns["adt_names"] = proteins.copy()
    return a


def train_total(raw, genes, proteins, observed, paired, seed, epochs):
    scvi.settings.seed = seed
    start = perf_counter()
    a = panel_data(raw[0],genes,proteins,observed,paired)
    scvi.model.TOTALVI.setup_anndata(a, protein_expression_obsm_key="adt",
                                      protein_names_uns_key="adt_names",batch_key="design")
    model = scvi.model.TOTALVI(a,n_latent=DIM,n_hidden=128,empirical_protein_background_prior=False)
    mask = model.protein_state_registry.protein_batch_mask
    categories = list(model.adata_manager.get_state_registry("batch").categorical_mapping)
    m = {categories[int(k)]: np.asarray(v,dtype=bool) for k,v in mask.items()}
    assert np.array_equal(model.protein_state_registry.column_names, proteins)
    assert m["paired"].all() and not m["rna"].any()
    model.train(**settings(epochs), early_stopping=False, reduce_lr_on_plateau=False,
                n_epochs_kl_warmup=10, adversarial_classifier=True)
    info = footprint(model,start)
    digest = state(model)
    query = panel_data(raw[2],genes,proteins)
    assert (query.obsm["adt"] == 0).all()
    options = dict(transform_batch=["paired"], include_protein_background=True,
                   scale_protein=False, sample_protein_mixing=False, n_samples=16,
                   batch_size=128, return_numpy=True)
    # Reuse posterior draws to check the measured-count scale for every protein.
    with torch.random.fork_rng(devices=[]):
        _, no_efficiency = model.get_normalized_expression(
            query, include_protein_efficiency=False, **options)
    _, expected = model.get_normalized_expression(
        query, include_protein_efficiency=True, **options)
    efficiency = model.module.log_per_batch_efficiency[:,categories.index("paired")].detach().exp().numpy()
    np.testing.assert_allclose(expected, no_efficiency * efficiency, rtol=2e-5, atol=1e-5)
    info.update(efficiency_min=float(efficiency.min()),efficiency_max=float(efficiency.max()))
    assert digest == state(model)
    assert np.isfinite(expected).all() and (expected >= 0).all()
    assert expected.shape == (len(raw[2]), len(proteins))
    return expected, info


def predict_proteins(raw, genes, proteins, paired_counts, paired, z, seed, epochs):
    # The function never receives the measured antibody counts of any test or calibration cell.
    standard = StandardScaler().fit(z[0])
    base = Ridge(alpha=1.).fit(standard.transform(z[0])[paired],paired_counts)
    ridge = np.maximum(0,base.predict(standard.transform(z[2])))
    mean, sd = paired_counts.mean(0,dtype=float), paired_counts.std(0,dtype=float)
    assert (sd > 0).all()
    expected, cost = train_total(raw,genes,proteins,paired_counts,paired,seed,epochs)
    return dict(mean=mean, sd=sd, ridge=ridge, total=expected), cost


def run(split, x, obs, mode, pilot):
    seed = SEED+1 if mode == "repeat" else SEED
    epochs = 1 if pilot else 40
    genes, raw, z = representations(x,split,seed)
    names = obs["genes"][genes]
    output = dict(test=split.test, genes=genes)
    meta = dict(kind=split.kind,fold=split.name,seed=seed, mode=mode, pilot=pilot,
                fit=len(split.fit), calibration=len(split.calibration), test=len(split.test),
                epochs=epochs, frozen=True, methods={}, cost={})
    if mode == "paired":
        paired = protein_mask(len(split.fit),seed)
        counts = obs["adt"][split.fit[paired]]
        estimates,cost = predict_proteins(raw,names,obs["proteins"],counts,paired,z,seed,epochs)
        meta.update(paired=int(paired.sum()),cost={"total":cost},
                    include_protein_efficiency=True,include_protein_background=True)
        return output | estimates,meta
    y, ycal = obs["label"][split.fit], obs["label"][split.calibration]
    masks = {"":np.ones(len(y),bool)}
    if mode == "main" and split.kind == "donor":
        masks["25"] = label_subset(y,seed)
    def save_model(key, classes, p, details, keep):
        assert np.isfinite(p).all() and np.allclose(p.sum(1),1)
        output[key+"_classes"] = classes.astype(str)
        output[key+"_scores"] = p
        meta["methods"][key] = dict(details,labeled=int(keep.sum()))

    if mode == "main":
        labs,n = np.unique(y,return_counts=True)
        meta["majority"] = str(labs[n.argmax()])
        for suffix,keep in masks.items():
            save_model("pca"+suffix,*probe(z,y,ycal,keep),keep)
    likelihood = "zinb" if mode=="zinb" else "nb"
    base, latent, cost, zeros = train_rna(raw,names,likelihood,seed,epochs)
    meta["cost"]["scvi"] = cost
    output.update(sim_zeros=zeros, actual_zeros=(raw[2]==0).mean(1),depth=raw[2].sum(1))
    for suffix,keep in masks.items():
        save_model("scvi"+suffix,*probe(latent,y,ycal,keep),keep)
        if mode == "zinb":
            continue
        classes, (pcal,ptest), cost = train_scanvi(base,raw,names,y,keep,seed,max(1,epochs//2))
        meta["cost"]["scanvi"+suffix] = cost
        probs, details = calibrate(pcal,ycal,classes,ptest)
        save_model("scanvi"+suffix,classes,probs,details,keep)
    return output,meta


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--kind",choices=["donor","cell","site"],default="donor")
    parser.add_argument("--mode", nargs="+",choices=["main","repeat","zinb","paired"],default=["main"])
    parser.add_argument("--fold", nargs="+")
    parser.add_argument("--pilot",action="store_true",help="One epoch on the first fold, kept apart from final fits")
    args = parser.parse_args()
    if args.kind != "donor" and args.mode != ["main"]:
        parser.error("Sensitivity splits only apply to the primary comparison")
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    logging.getLogger("lightning.pytorch").setLevel(logging.WARNING)
    scvi.settings.dl_num_workers = 0
    scvi.settings.logging_dir = str(args.folder/"logs")
    root = args.folder/("pilot" if args.pilot else "scores")
    root.mkdir(parents=True,exist_ok=True)
    x,obs = load(args.folder)
    for split in partitions(obs["group"],obs["site"],args.kind):
        if args.fold and split.name not in args.fold:
            continue
        for mode in args.mode:
            suffix = "paired-counts" if mode=="paired" else mode
            path = root/f"{args.kind}-{split.name}-{suffix}.npz"
            if path.exists():
                print("Already present",path.name,flush=True)
                continue
            print("Starting",path.name,flush=True)
            scores,meta = run(split,x,obs,mode,args.pilot)
            tmp = path.with_suffix(".partial.npz")
            np.savez(tmp,meta=json.dumps(meta),**scores)
            tmp.replace(path)
            print("Finished",path.name,meta["cost"],flush=True)
            del scores
            gc.collect()
        if args.pilot:
            break


if __name__ == "__main__":
    main()
