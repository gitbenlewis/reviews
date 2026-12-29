"""Binomial links, log exposure offsets, and calibration with known counts."""
import numpy as np
from scipy.special import expit, logit, ndtr
import statsmodels.api as sm
from sklearn.metrics import roc_auc_score, log_loss

from common import save


def compute():
    base = np.array([.1,.5])
    X = np.array([[1,0],[1,1],[1,0],[1,1]])
    exposure = np.array([10.,10.,20.,20.])
    observed = np.array([4.,11.,11.,19.])
    count = sm.GLM(observed, X, family=sm.families.Poisson(), offset=np.log(exposure)).fit()
    assert np.allclose(np.exp(count.params), [.5,2])
    eta = np.arange(-4, 4.001, .125)
    links = dict(eta=eta, logit=expit(eta), probit=ndtr(eta), cloglog=-np.expm1(-np.exp(eta)))
    probabilities = np.repeat([.1,.3,.7,.9],10)
    y = np.concatenate([np.r_[np.ones(i),np.zeros(10-i)] for i in [1,3,7,9]])
    calibrated = []
    for scale in [.5,1.,2.]:
        p = expit(scale*logit(probabilities))
        fit = sm.GLM(y,sm.add_constant(logit(p)),family=sm.families.Binomial()).fit()
        calibrated.append(dict(scale=scale, prob=p[::10], brier=((y-p)**2).mean(),
                               logloss=log_loss(y,p),auc=roc_auc_score(y,p),cal=fit.params))
    return dict(links=links,doubled=expit(logit(base)+np.log(2)),exposure=exposure,
                counts=observed,expected=count.fittedvalues,coef=count.params,
                deviance=count.deviance,calibration=calibrated)


if __name__ == "__main__":
    save("links.json",compute())
