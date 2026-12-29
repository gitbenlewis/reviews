"""Assess new people and new chicks separately from conditional, in-sample fits."""
import warnings
import numpy as np
import pandas as pd
import statsmodels.api as sm
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from common import CACHE, SPLIT, save


def errors(y, prediction, group):
    diff = pd.Series(np.abs(prediction-y))
    averages = diff.groupby(group).mean().to_numpy()
    return dict(row=diff.mean(), macro=averages.mean(), groups=len(averages),
                distribution=np.quantile(averages,[0,.25,.5,.75,1]))


def voice():
    d = pd.read_csv(CACHE/"voice.csv")
    x = d.iloc[:, 6:].to_numpy()
    y = d.motor_UPDRS.to_numpy()
    group = d["subject#"].to_numpy()
    split = pd.read_csv(SPLIT/"voice.csv")
    assert np.array_equal(split.row, d.index+1)
    result = {}
    for scheme in ("row", "person"):
        assignments = split[scheme+"_fold"].to_numpy()
        score = np.full_like(y, np.nan)
        ref = np.full_like(y, np.nan)
        folds = []
        for f in np.unique(assignments):
            te = assignments == f
            tr = ~te
            overlap = len(set(group[te]) & set(group[tr]))
            if scheme == "person":
                assert overlap == 0
            fit = make_pipeline(StandardScaler(), Ridge(alpha=100)).fit(x[tr],y[tr])
            score[te] = fit.predict(x[te])
            ref[te] = y[tr].mean()
            folds.append(dict(fold=f, training=int(tr.sum()), assessment=int(te.sum()), overlap=overlap,
                              ridge=errors(y[te],score[te],group[te]), mean=errors(y[te],ref[te],group[te])))
        result[scheme] = dict(folds=folds,ridge=errors(y,score,group),mean=errors(y,ref,group))
    return result


def fit_model(y, x, groups, k, reml=False):
    if k == 0:
        return sm.OLS(y,x).fit(), []
    model = sm.MixedLM(y,x,groups,exog_re=x[:,:k])
    with warnings.catch_warnings(record=True) as w:
        warnings.simplefilter("always")
        fit = model.fit(reml=reml,method=["bfgs","lbfgs"],maxiter=1000)
    if not fit.converged or np.min(np.linalg.eigvalsh(fit.cov_re)) <= 0:
        raise ArithmeticError("Check convergence or a variance boundary before reporting this fit")
    return fit, sorted({str(t.message) for t in w})


def growth():
    d = pd.read_csv(CACHE/"growth.csv")
    groups = d.Chick.to_numpy()
    t = d.Time.to_numpy() / 7
    y = d.weight.to_numpy()
    x = np.c_[np.ones(len(t)), t, t*t]
    split = pd.read_csv(SPLIT/"growth.csv")
    assert np.array_equal(split.row,d.index+1)
    days = np.unique(d.Time)
    counts = [{"diet":diet, "n":len(set(d.Chick[d.Diet==diet])),
               "at":[int(((d.Time==i) & (d.Diet==diet)).sum()) for i in days]}
              for diet in sorted(d.Diet.unique())]
    variants = []
    for k, j in [(0,2),(1,2),(2,2),(2,3)]:
        X = x[:,:j]
        fit, notes = fit_model(y,X,groups,k)
        b = fit.fe_params if k else fit.params
        resid = np.array(fit.resid)
        assessment = np.full(len(t),np.nan)
        per_fold = []
        for fold in sorted(split.fold.unique()):
            test = (split.fold==fold).to_numpy()
            assert not (set(groups[test]) & set(groups[~test]))
            sub, msg = fit_model(y[~test],X[~test],groups[~test],k)
            assessment[test] = sub.predict(X[test])  # population curve, no test random effects
            per_fold.append(dict(fold=fold,notes=msg,n=test.sum(),**errors(y[test],assessment[test],groups[test])))
        variants.append(dict(re=k,degree=j-1,coefficients=b,logLik=fit.llf,
                             aic=fit.aic if k else fit.aic+2, notes=notes,
                             meanResidual=[resid[d.Time==i].mean() for i in days],
                             folds=per_fold, **errors(y,assessment,groups)))
    fit, notes = fit_model(y,x,groups,2,reml=True)
    G = fit.cov_re
    # Covariance at two times is z(t)' G z(s). Different times need not share an ICC.
    z = np.c_[np.ones(len(days)),days/7]
    var = np.diag(z @ G @ z.T)
    fixed = np.c_[z,(days/7)**2] @ fit.fe_params
    examples = []
    for diet in sorted(d.Diet.unique()):
        sample = d.loc[d.Diet==diet,"Chick"].iloc[0]
        b = fit.random_effects[sample].to_numpy()
        examples.append(dict(diet=diet,offset=b,conditional=fixed + z @ b,
                             lastDay=d.Time[d.Chick==sample].max()))
    return dict(days=days,counts=counts,variants=variants,examples=examples,population=fixed,
                reml=dict(fe=fit.fe_params,se=fit.bse_fe,scale=fit.scale,cov=G,
                          icc=var/(var+fit.scale),eigenvalues=np.linalg.eigvalsh(G),notes=notes))


if __name__ == "__main__":
    save("mixed.json",dict(voice=voice(),growth=growth()))
