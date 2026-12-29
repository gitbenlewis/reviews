"""Independent Cox refits, prediction checks and controlled validation experiments."""
import json
import numpy as np
import pandas as pd
from scipy.stats import t as student
from sklearn.model_selection import (GroupKFold, KFold, LeaveOneGroupOut, LeaveOneOut,
                                     StratifiedGroupKFold, StratifiedKFold, TimeSeriesSplit)
from statsmodels.duration.hazard_regression import PHReg

from common import CACHE, SPLIT, PRED, table, save


def reverse_km(times, died):
    cuts = np.unique(times[~died])
    # Deaths at a tied time leave before counting censorings.
    factors = [1 - np.sum((times==u) & ~died) /
               (np.sum(times>=u) - np.sum((times==u) & died)) for u in cuts]
    survival = np.cumprod(np.r_[1.,factors])

    def estimate(t, before=False):
        return survival[np.searchsorted(cuts,t, side="left" if before else "right")]

    return estimate


def efron_reference(t, e, lp, h):
    total = 0.
    for time in np.unique(t[e & (t<=h)]):
        deaths = (t==time) & e
        risk = np.exp(lp[t>=time]).sum()
        drop = np.exp(lp[deaths]).sum()
        total += sum(1/(risk-j*drop/deaths.sum()) for j in range(int(deaths.sum())))
    return total


def assess_survival():
    d = json.loads((CACHE/"survival-fit.json").read_text())
    a = pd.read_csv(CACHE/"lung.csv")
    foldmap = pd.read_csv(SPLIT/"lung.csv")
    a = a.iloc[foldmap.row-1]
    time, event = a.time.to_numpy(), (a.status==2).to_numpy()
    x = np.c_[(a.age-60)/10,a.sex==2]
    res = PHReg(time,x,status=event,ties="efron").fit()
    np.testing.assert_allclose([r["beta"] for r in d["estimates"]],res.params,atol=2e-8,rtol=0)
    np.testing.assert_allclose([r["se"] for r in d["estimates"]],res.bse,atol=2e-8,rtol=0)
    d["python"] = dict(beta=res.params,se=res.bse)
    pairs = correct = 0
    evals = []
    for f in d["folds"]:
        te = foldmap.fold.to_numpy() == f["fold"]
        tr = ~te
        model = PHReg(time[tr],x[tr],status=event[tr],ties="efron").fit()
        np.testing.assert_allclose(model.params,f["coefficients"],atol=2e-8,rtol=0)
        lp = x @ model.params
        t, e, s = time[te], event[te], lp[te]
        earlier = e[:,None] & (t[:,None] < t)
        agrees = (s[:,None] > s) + .5*(s[:,None] == s)
        f["pairs"] = earlier.sum()
        f["correct"] = agrees[earlier].sum()
        pairs += f["pairs"]
        correct += f["correct"]
        G = reverse_km(time[tr],event[tr])
        for h, H in zip(d["horizons"],f["H0"]):
            check = efron_reference(time[tr],event[tr],lp[tr],h)
            np.testing.assert_allclose(check,H,atol=2e-8,rtol=0)
            case, ctrl = e & (t<=h), t>h
            if G(h)<=0 or not (case.any() and ctrl.any()) or h>time[tr].max():
                raise ValueError("No usable case, control or censoring support at this horizon")
            weight = np.zeros(len(t))
            weight[case] = 1/G(t[case],before=True)
            weight[ctrl] = 1/G(h)
            risk = -np.expm1(-H*np.exp(s))
            comparisons = weight[case].sum()*ctrl.sum()
            aucHits = (agrees[case][:,ctrl] * weight[case,None]).sum()
            errors = (case-risk)**2 * weight
            evals.append(dict(fold=f["fold"],day=h,n=len(t),deaths=case.sum(),controls=ctrl.sum(),
                              omitted=(~(case|ctrl)).sum(),G=G(h),maxWeight=weight.max(),
                              area=aucHits/comparisons,hits=aucHits,comparisons=comparisons,
                              brier=np.mean(errors),meanRisk=risk.mean(),observed=weight[case].sum()/len(t)))
    metrics = []
    for h in d["horizons"]:
        rows = [r for r in evals if r["day"]==h]
        metrics.append(dict(day=h,area=sum(r["hits"] for r in rows)/sum(r["comparisons"] for r in rows),
                            brier=sum(r["brier"]*r["n"] for r in rows)/len(a),
                            observed=sum(r["observed"]*r["n"] for r in rows)/len(a),
                            predicted=sum(r["meanRisk"]*r["n"] for r in rows)/len(a),
                            cases=sum(r["deaths"] for r in rows),controls=sum(r["controls"] for r in rows),
                            minG=min(r["G"] for r in rows)))
    d.update(concordance=correct/pairs,pairs=pairs,evaluations=evals,summary=metrics)
    return d


def tuning():
    # Each candidate is a different random predictor, independent of the response.
    # Two independent datasets: one for selection, another to assess its consequence.
    rng = np.random.default_rng(9104)
    steps = [1,5,20,100,500]
    all_scores = []
    for i in range(320):
        y = rng.normal(size=100)
        x = rng.normal(size=(500,len(y)))
        loss = (x-y)**2
        val, test = loss[:,:20].mean(axis=1), loss[:,20:].mean(axis=1)
        for k in steps:
            win = np.argmin(val[:k])
            all_scores.append((i+1,k,win+1,val[win],test[win]))
    data = pd.DataFrame(all_scores,columns=["draw","candidates","winner","validation","new"])
    table(PRED/"search.csv",data)
    return [dict(k=k, val=v.validation.mean(),test=v.new.mean(),se=v.new.sem(),
                 first=v.iloc[0][["winner","validation","new"]].to_list())
            for k,v in data.groupby("candidates")]


def interval_coverage():
    # Confidence interval vs new response at x=0, then split-conformal width by stratum.
    rng = np.random.default_rng(5129)
    n = 30
    x = np.linspace(-1,1,n)
    y = 1+2*x+rng.normal(size=(5000,n))
    mean = y.mean(axis=1)
    residual = y - mean[:,None] - (y @ x / (x @ x))[:,None]*x
    s = np.sqrt((residual**2).sum(axis=1)/(n-2))
    critical = student.ppf(.975,n-2)
    fresh = 1+rng.normal(size=len(y))
    half = s*critical/np.sqrt(n)
    pred = s*critical*np.sqrt(1+1/n)
    result = dict(draws=len(y),meanCoverage=np.mean(abs(mean-1)<=half),
                  wrongCoverage=np.mean(abs(mean-fresh)<=half),predCoverage=np.mean(abs(mean-fresh)<=pred),
                  meanWidth=2*half.mean(),predWidth=2*pred.mean())
    # Original training data and calibration data share a distribution. Shift only the assessment mix.
    m = 99
    k = int(np.ceil((m+1)*.9))
    def draw(size, share):
        g = rng.random(size) < share
        a = rng.normal(size=size)
        return g,a,1+2*a+rng.normal(size=size)*np.where(g,3.,.5)
    _,a,y = draw(200,.2)
    coef = np.polyfit(a,y,1)
    _,v,yv = draw(m,.2)
    q = np.sort(abs(yv-np.polyval(coef,v)))[k-1]
    sets = []
    for rate in [.2,.7]:
        g,b,yb = draw(4000,rate)
        hit = abs(yb-np.polyval(coef,b))<=q
        sets.append(dict(rate=rate, n=len(g), high=g.sum(), coverage=hit.mean(), quiet=hit[~g].mean(),
                         noisy=hit[g].mean(), width=2*q))
    result.update(rank=k,calibration=m,sets=sets)
    return result


def fold_maps():
    idx = np.arange(30)
    groups = idx%10
    y = np.isin(idx,[2,5,8,10,11,15,17,21,26,29]).astype(int)
    all_maps = []
    schemes = [
        ("holdout",[(idx[:21],idx[21:])]), ("five",KFold(5,shuffle=True,random_state=10)),
        ("ten",KFold(10,shuffle=True,random_state=10)), ("repeat",KFold(5,shuffle=True,random_state=21)),
        ("strata",StratifiedKFold(5,shuffle=True,random_state=10)), ("person",GroupKFold(5)),
        ("balanced",StratifiedGroupKFold(5,shuffle=True,random_state=21)),
        ("leavePerson",LeaveOneGroupOut()),("loo",LeaveOneOut()),
        ("forward",TimeSeriesSplit(n_splits=4,test_size=5)),
        ("gap",TimeSeriesSplit(n_splits=4,test_size=5,gap=2,max_train_size=9))]
    for name,s in schemes:
        if name=="holdout":
            splits=s
        elif name in {"person","balanced","leavePerson"}:
            splits=s.split(idx,y,groups)
        else:
            splits=s.split(idx,y)
        folds = []
        for tr,te in splits:
            assert not (set(tr)&set(te))
            if name in {"person","balanced","leavePerson"}:
                assert not (set(groups[tr]) & set(groups[te]))
            if name in {"forward","gap"}:
                assert max(tr)<min(te)-(2 if name=="gap" else 0)
            folds.append(dict(train=tr+1,test=te+1))
        all_maps.append(dict(key=name,folds=folds))
    return dict(group=groups+1,y=y,maps=all_maps)


if __name__ == "__main__":
    save("survival.json",assess_survival())
    save("evaluation.json",dict(tuning=tuning(),intervals=interval_coverage(),design=fold_maps()))
