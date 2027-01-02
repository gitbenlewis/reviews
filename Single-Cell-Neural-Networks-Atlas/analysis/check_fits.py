"""Recalculate accuracy, macro-F1, rejection and panel errors from private prediction matrices."""
from argparse import ArgumentParser
import json
from pathlib import Path
from statistics import mean

import numpy as np

from design import Split, partitions


def verify(folder, summary):
    with np.load(folder/"observations.npz", allow_pickle=False) as f:
        donor,site,y,adt,proteins=(f[k] for k in ("group","site","label","adt","proteins"))
    metrics={(r["kind"],r["fold"],r["method"]):r for r in summary["metrics"]}
    markers={(r["fold"],r["marker"]):r for r in summary["markers"]}
    people=set(donor)
    checked=set()
    seen=set()
    for kind in ("donor","site","cell"):
        for split in partitions(donor,site,kind):
            a,b,t=split.fit,split.calibration,split.test
            assert not (set(a)&set(b) or set(a)&set(t) or set(b)&set(t))
            if kind=="donor":
                assert set(donor[t])=={split.name}
                assert set(donor[a])==people-set(donor[t])-set(donor[b])
            elif kind=="site":
                assert set(site[t])=={split.name}
                assert not set(donor[t])&set(donor[np.r_[a,b]])
            else:
                assert set(donor[t])==set(donor[a])
            split_name=(kind,split.name)
            prefix=folder/"scores"/f"{kind}-{split.name}"
            truth=y[t]
            for mode in (["main","repeat","zinb"] if kind=="donor" else ["main"]):
                suffix={"main":"","repeat":"2","zinb":"z"}[mode]
                with np.load(f"{prefix}-{mode}.npz",allow_pickle=False) as f:
                    assert np.array_equal(f["test"],t)
                    for tag in json.loads(str(f["meta"]))["methods"]:
                        key=split_name+(tag+suffix,)
                        row=metrics[key]
                        choices=f[tag+"_classes"]
                        scores=f[tag+"_scores"]
                        assert set(choices)==set(y[a])
                        assert scores.shape==(len(t),len(choices))
                        assert np.all((scores>=0)&(scores<=1))
                        np.testing.assert_allclose(scores.sum(1),1,atol=1e-10)
                        calls=choices[np.argmax(scores,axis=1)]
                        valid=np.isin(truth,y[a])
                        reject=np.max(scores,axis=1)<row["threshold"]
                        assert (reject & valid).sum()==row["missed"]
                        assert (reject & ~valid).sum()==row["unknown_rejected"]
                        assert np.count_nonzero(truth==calls)==row["hits"]
                        for col,active in (("f1",valid),("reject_f1",valid & ~reject)):
                            per=[]
                            for label in set(truth[valid]):
                                actual=truth==label
                                called=(calls==label)&active
                                per.append(2*(actual & called).sum()/(actual.sum()+called.sum()))
                            np.testing.assert_allclose(row[col],mean(per),atol=1e-13)
                        checked.add(key)
            if kind!="donor":
                continue
            with np.load(f"{prefix}-paired-counts.npz",allow_pickle=False) as f:
                assert np.array_equal(f["test"],t)
                test=adt[t].astype(float)
                for method in ("mean","ridge","total"):
                    expected=np.array([markers[split.name,p][method+"_rmse"] for p in proteins])
                    calculated=np.linalg.norm(f[method]-test,axis=0)/len(t)**.5
                    np.testing.assert_allclose(calculated,expected,rtol=1e-10)
                seen.update((split.name,p) for p in proteins)
    assert checked=={key for key in metrics if key[2]!="majority"}
    assert seen==set(markers)
    # Disjoint cell indices alone must not suffice for grouped evaluation.
    first=next(partitions(donor,site,"donor"))
    bad=Split(first.name,first.kind,np.r_[first.fit,first.test[:1]],first.calibration,first.test[1:])
    try:
        bad.check(donor,site)
    except ValueError as exc:
        assert "Donor crosses" in str(exc)
    else:
        raise AssertionError("A donor was allowed to cross the split")
    print(f"Checked {len(checked)} fitted score matrices, {len(seen)} donor-marker rows and a deliberately invalid split.")


if __name__=="__main__":
    parser=ArgumentParser(description=__doc__)
    parser.add_argument("folder",type=Path)
    parser.add_argument("summary",type=Path)
    args=parser.parse_args()
    verify(args.folder,json.loads(args.summary.read_bytes()))
