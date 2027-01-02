"""Reduce held-out per-cell predictions to reproducible aggregate evidence."""
from argparse import ArgumentParser
import json
from pathlib import Path

import numpy as np
from sklearn.metrics import f1_score

from design import SEED, partitions, select_genes, supported_f1
from scipy import sparse


def mean(x):
    return float(np.mean(x)) if len(x) else None


def evaluate(y, classes, p, common, settings):
    """All calls are forced for the main analysis. Rejection is a separate sensitivity."""
    if len(y) != len(p) or not np.isfinite(p).all() or not np.allclose(p.sum(1),1):
        raise ValueError("Invalid score matrix")
    pred = classes[p.argmax(1)]
    known = np.isin(y,classes)
    labels = np.unique(y[known])
    truth, call = y[known], pred[known]
    ok, conf = truth == call, p[known].max(1)
    top = p.max(1)
    cutoff = settings.get("threshold",0.)
    bins = np.minimum((conf*10).astype(int),9)
    calibration = []
    for i in range(10):
        keep = bins == i
        calibration.append([int(keep.sum()),int(ok[keep].sum()),float(conf[keep].sum())])
    f1 = f1_score(truth,call,labels=labels,average=None,zero_division=0)
    common_mask = np.isin(labels,common)
    reject_call = np.where(conf < cutoff,"<abstain>",call)
    items = []
    for label in np.unique(y):
        ref = label in classes
        positive = (truth == label)
        predicted = (call == label)
        truth_count = int((y==label).sum())
        correct = int((positive & predicted).sum())
        items.append([str(label),truth_count, int(predicted.sum()), correct,ref])
    assert np.isclose(f1.mean(),supported_f1(y,pred,classes))
    assert np.isclose(f1.mean(),mean([2*t/(n+k) for name,n,k,t,ref in items if ref]))
    return dict(**settings,n=len(y),known=len(truth),classes=len(labels),unknown=int((~known).sum()),
                hits=int(ok.sum()),f1=float(f1.mean()),common_f1=mean(f1[common_mask]),
                common_n=int(common_mask.sum()),accuracy=mean(y==pred),known_accuracy=mean(ok),
                confidence=mean(conf),ece=sum(abs(nc-np_) for n,nc,np_ in calibration)/len(ok),
                bins=calibration,missed=int((conf<cutoff).sum()),retained=mean(conf>=cutoff),
                reject_f1=supported_f1(truth,reject_call,classes),
                unknown_rejected=int((top[~known]<cutoff).sum()),
                reference_only_calls=int((~np.isin(call,labels)).sum())), items


def residuals(f, group, name, y, sites):
    obs, draws = f["actual_zeros"], f["sim_zeros"]
    # Test depth only stratifies the diagnostic AFTER predictions are frozen.
    order = np.argsort(f["depth"],kind="stable")
    strata = [("depth",f"Q{i}",a) for i,a in enumerate(np.array_split(order,4),1)]
    for label, values in (("label",y),("site",sites)):
        for value in np.unique(values):
            idx = np.flatnonzero(values==value)
            if len(idx) >= 20:
                strata.append((label,str(value),idx))
    return [dict(fold=group,likelihood=name,stratum=t,level=k,n=len(i),observed=mean(obs[i]),
                 predicted=mean(draws[i])) for t,k,i in strata]


def marker_errors(f, obs, split):
    measured = obs["adt"][split.test].astype(float)
    summary = []
    for i,marker in enumerate(obs["proteins"]):
        row = dict(fold=split.name,marker=str(marker),n=len(measured),
                   ref_mean=float(f["mean"][i]),ref_sd=float(f["sd"][i]),
                   observed=float(measured[:,i].mean()))
        for method in ("mean","ridge","total"):
            estimate = f[method][i] if method=="mean" else f[method][:,i]
            rmse = float(np.sqrt(np.mean((measured[:,i]-estimate)**2)))
            row[method] = rmse/row["ref_sd"]
            row[method+"_rmse"] = rmse
            row[method+"_expected"] = float(np.mean(estimate))
        summary.append(row)
    return summary


def paired_delta(records, first, second):
    lookup = {m:{r["fold"]:r["f1"] for r in records if r["method"]==m and r["kind"]=="donor"}
              for m in (first,second)}
    a,b = lookup[first],lookup[second]
    assert a.keys() == b.keys()
    diff = np.array([a[k]-b[k] for k in sorted(a)])
    sims = np.random.default_rng(SEED).choice(diff,size=(20000,len(diff))).mean(axis=1)
    lower,upper = np.quantile(sims,[.025,.975])
    return dict(first=first,second=second,n=len(diff),wins=int((diff>0).sum()),
                mean=mean(diff),low=float(lower),high=float(upper))


def summarize(folder):
    with np.load(folder/"observations.npz",allow_pickle=False) as f:
        obs = dict(f)
    x = sparse.load_npz(folder/"rna.npz")
    groups = obs["group"]
    labels = obs["label"]
    common = sorted(set.intersection(*(set(labels[groups==g]) for g in np.unique(groups))))
    rows, byclass, counts, panels, costs = [],[],[],[],[]
    for kind in ("donor","cell","site"):
        tests = []
        for split in partitions(groups,obs["site"],kind):
            tests.extend(split.test)
            train = labels[split.fit]
            y = labels[split.test]
            prefix = dict(kind=kind,fold=split.name)
            genes = select_genes(x[split.fit])
            for mode in (["main","repeat","zinb","paired"] if kind=="donor" else ["main"]):
                suffix = "paired-counts" if mode=="paired" else mode
                path = folder/"scores"/f"{kind}-{split.name}-{suffix}.npz"
                if not path.exists():
                    raise FileNotFoundError(path.name)
                with np.load(path,allow_pickle=False) as archive:
                    f = dict(archive)
                meta = json.loads(str(f["meta"]))
                assert not meta["pilot"] and meta["frozen"] and meta["mode"]==mode
                assert meta["seed"] == SEED + int(mode=="repeat") and meta["epochs"]==40
                assert meta["kind"]==kind and meta["fold"]==split.name
                assert np.array_equal(f["test"],split.test) and np.array_equal(f["genes"],genes)
                for k,v in meta["cost"].items():
                    costs.append(dict(kind=kind,fold=split.name,analysis=mode,method=k,**v))
                if mode=="paired":
                    assert meta["include_protein_efficiency"] and meta["include_protein_background"]
                    panels.extend(marker_errors(f,obs,split))
                    continue
                if kind=="donor" and mode!="repeat":
                    counts.extend(residuals(f,split.name,"nb" if mode=="main" else "zinb",y,obs["site"][split.test]))
                if mode=="main":
                    classes = np.unique(train)
                    majority = np.zeros((len(y),len(classes)))
                    majority[:,classes==meta["majority"]] = 1
                    metrics,_ = evaluate(y,classes,majority,common,{"labeled":len(train)})
                    gaps = ~np.isin(y,classes)
                    prefix["cal_only"] = int((gaps & np.isin(y,labels[split.calibration])).sum())
                    rows.append({**prefix,"method":"majority",**metrics})
                for k,params in meta["methods"].items():
                    classes = f[k+"_classes"]
                    assert set(classes)==set(train)
                    m,l = evaluate(y,classes,f[k+"_scores"],common,params)
                    prefix["cal_only"] = int((~np.isin(y,classes) & np.isin(y,labels[split.calibration])).sum())
                    method = k+({"main":"","repeat":"2","zinb":"z"}[mode])
                    rows.append({**prefix,"method":method,**m})
                    if kind=="donor" and method in ("pca","scvi","scanvi"):
                        for label,n,called,hits,supported in l:
                            byclass.append(dict(fold=split.name,method=method,label=label,n=n,
                                                predicted=called,tp=hits,supported=bool(supported),
                                                n_train=int((train==label).sum())))
        assert np.array_equal(np.sort(tests),np.arange(len(groups)))
    contrasts = [paired_delta(rows,*pair) for pair in (
        ("scvi","pca"),("scanvi","pca"),("scanvi","scvi"),("scviz","scvi"),
        ("scvi2","scvi"),("scanvi2","scanvi"),("pca25","pca"),
        ("scvi25","scvi"),("scanvi25","scanvi"))]
    return dict(metrics=rows,contrasts=contrasts,label_counts=byclass,common=common,
                checks=counts,markers=panels,costs=costs)


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("folder",type=Path)
    parser.add_argument("output",type=Path)
    args = parser.parse_args()
    data = summarize(args.folder)
    args.output.write_text(json.dumps(data,ensure_ascii=False,allow_nan=False,indent=1)+"\n")
    for r in data["contrasts"]:
        print(r["first"],r["second"],round(r["mean"],5),r["wins"])
