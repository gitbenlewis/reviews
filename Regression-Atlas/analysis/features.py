"""Matched penalty paths, a low-variance signal, and a deliberate leakage control."""
import numpy as np
import pandas as pd
from sklearn.cross_decomposition import PLSRegression
from sklearn.decomposition import PCA
from sklearn.feature_selection import SelectKBest, f_regression
from sklearn.linear_model import Ridge, ElasticNet, LinearRegression
from sklearn.model_selection import KFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from common import SPLIT, PRED, save, table

LAMBDA = [.002, .01, .04, .12, .3, .6, 1., 2.]


def regressor(alpha, strength, n):
    if alpha == 0:
        return Ridge(alpha=n*strength)
    return ElasticNet(alpha=strength, l1_ratio=alpha, tol=1e-9, max_iter=50000)


def path_sample():
    rng = np.random.default_rng(6509)
    raw = rng.standard_normal((100,7))
    y = 2*raw[:,0] - 1.1*raw[:,2] + .8*raw[:,6]
    designs = {}
    for rho in [.1, .98]:
        x = raw[:,:6].copy()
        x[:,1] = rho*x[:,0] + np.sqrt(1-rho**2)*x[:,1]
        designs[rho] = x
    return designs, y


def path_moments():
    """Full-sample products for reconstructing the objective, separate from fold errors."""
    designs, y = path_sample()
    centered = y - y.mean()
    n = len(y)
    moments = []
    for rho, x in designs.items():
        z = StandardScaler().fit_transform(x)
        moments.append(dict(rho=rho, n=n, intercept=y.mean(), yy=centered@centered/n,
                            xy=z.T@centered/n, gram=z.T@z/n))
    return moments


def paths():
    designs, y = path_sample()
    folds = list(KFold(5, shuffle=True, random_state=81).split(y))
    ids = np.zeros(len(y),int)
    for k,(_,held) in enumerate(folds,1):
        ids[held]=k
    table(SPLIT/"paths.csv",pd.DataFrame(dict(row=np.arange(len(y))+1,fold=ids)))
    results = []
    for rho, x in designs.items():
        for alpha in [0., .5, 1.]:
            rows = []
            for lam in LAMBDA:
                loss, active, insample = [], [], []
                for tr,te in folds:
                    scale = StandardScaler().fit(x[tr])
                    X = scale.transform(x[tr])
                    fit = regressor(alpha, lam, len(tr)).fit(X,y[tr])
                    pred = fit.predict(scale.transform(x[te]))
                    loss.append(((pred-y[te])**2).mean())
                    insample.append(((fit.predict(X)-y[tr])**2).mean())
                    active.append(abs(fit.coef_)>1e-7)
                standardized = StandardScaler().fit_transform(x)
                full = regressor(alpha,lam,len(x)).fit(standardized,y)
                support = abs(full.coef_)>1e-7
                design = standardized[:,support]
                sv = np.linalg.svd(design,compute_uv=False)
                # Local smoother trace, conditional on the active set. Include the intercept.
                complexity = 1+np.sum(sv**2/(sv**2+len(x)*lam*(1-alpha)))
                rows.append(dict(lam=lam, coef=full.coef_, mse=np.mean(loss), train=np.mean(insample), df=complexity,
                                 folds=loss, se=np.std(loss,ddof=1)/np.sqrt(len(folds)),
                                 active=np.mean(active,axis=0)))
            best = min(rows, key=lambda row: row["mse"])
            one = max(r["lam"] for r in rows if r["mse"] <= best["mse"]+best["se"])
            results.append(dict(mix=alpha, rho=rho, corr=np.corrcoef(x.T)[0,1],
                                best=best["lam"], one=one, rows=rows))
    return results


def component_samples():
    # Random orthogonal directions with known, very different training variances.
    rng = np.random.default_rng(67)
    a = rng.normal(size=(160,2))
    q = np.linalg.qr(a[:80]-a[:80].mean(axis=0))[0]
    a[:80] = q*np.sqrt(80)
    x = a * [5,.4]
    for axis in [0,1]:
        yield axis, x, 2*a[:,axis]+rng.normal(0,.25,len(a))


def component_moments():
    moments = []
    for axis, x, y in component_samples():
        design = x[:80] - x[:80].mean(axis=0)
        u = y[:80] - y[:80].mean()
        moments.append(dict(axis=axis, intercept=y[:80].mean(), yy=u@u,
                            xy=design.T@u, gram=design.T@design))
    return moments


def pcr():
    out = []
    for axis, x, y in component_samples():
        for k in [1,2]:
            p = make_pipeline(PCA(n_components=k), LinearRegression()).fit(x[:80], y[:80])
            pls = PLSRegression(n_components=k, scale=False).fit(x[:80], y[:80])
            item = dict(axis=axis,k=k,explained=p[0].explained_variance_ratio_.sum(),
                        truth=y[80:], x=x[80:])
            raw = LinearRegression().fit(x[:80],y[:80])
            ridge = Ridge(alpha=1).fit(x[:80],y[:80])
            screen = make_pipeline(SelectKBest(f_regression,k=1),LinearRegression()).fit(x[:80],y[:80])
            for label,model in [("pcr",p), ("pls",pls), ("ols",raw), ("ridge",ridge), ("screen",screen)]:
                pred = model.predict(x[80:]).ravel()
                item[label]=pred
                item[label+"MSE"]=np.mean((y[80:]-pred)**2)
            out.append(item)
    return out


def screening():
    # p exceeds n. Keep a deliberately contaminated control outside model selection.
    rng = np.random.default_rng(684)
    latent = rng.normal(size=(120,50))
    x = .85*np.repeat(latent,10,axis=1) + np.sqrt(1-.85**2)*rng.normal(size=(120,500))
    true_y = x[:,0] - x[:,10] + .6*x[:,20] + rng.normal(size=120)
    tasks = {"signal":true_y, "permutation":rng.permutation(true_y)}
    schemes = list(KFold(5, shuffle=True, random_state=91).split(x))
    candidates = [3,10,40,100]
    results, predictions, assignments = [], [], []
    for kind,y in tasks.items():
        leaky = SelectKBest(f_regression, k=10).fit_transform(x, y)
        for i,(tr,te) in enumerate(schemes,1):
            loss = {k:[] for k in candidates}
            for j,(u,v) in enumerate(KFold(4, shuffle=True, random_state=200+i).split(tr),1):
                a,b = tr[u],tr[v]
                assert not set(te).intersection(a) and not set(te).intersection(b)
                if kind=="signal":
                    assignments.extend((int(r+1), i, j, "inner validation") for r in b)
                for k in candidates:
                    fit = make_pipeline(SelectKBest(f_regression,k=k), StandardScaler(), Ridge(alpha=20))
                    pred = fit.fit(x[a],y[a]).predict(x[b])
                    loss[k].append(np.mean((pred-y[b])**2))
            win = min(candidates,key=lambda k:np.mean(loss[k]))
            if kind=="signal":
                assignments.extend((int(r+1),i,0,"outer assessment") for r in te)
            selected = {}
            for name,k in [("nested",win),("fixed",10),("leaked",None)]:
                if k is None:
                    X = leaky
                else:
                    screen = SelectKBest(f_regression,k=k).fit(x[tr], y[tr])
                    X = screen.transform(x)
                    selected[name] = (screen.get_support(indices=True)+1).tolist()
                model = make_pipeline(StandardScaler(),Ridge(alpha=20))
                yh = model.fit(X[tr],y[tr]).predict(X[te])
                predictions.extend((kind,i,name,int(r+1),y[r],p) for r,p in zip(te,yh))
            results.append(dict(kind=kind,fold=i,validation=[np.mean(loss[k]) for k in candidates],
                                k=win,selected=selected, test=(te+1)))
    pred = pd.DataFrame(predictions,columns=["task","fold","method","row","observed","predicted"])
    table(SPLIT/"genes.csv",pd.DataFrame(assignments,columns=["row","outer","inner","role"]))
    table(PRED/"genes.csv",pred)
    scores = []
    for (kind,method),z in pred.groupby(["task","method"]):
        assert z.row.is_unique and set(z.row)==set(range(1,len(x)+1))
        scores.append(dict(kind=kind,method=method,mse=np.mean((z.observed-z.predicted)**2)))
    return dict(candidates=candidates,folds=results,scores=scores)


if __name__ == "__main__":
    save("features.json",dict(paths=paths(), moments=path_moments(), components=pcr(),
                              componentMoments=component_moments(), genes=screening()))
