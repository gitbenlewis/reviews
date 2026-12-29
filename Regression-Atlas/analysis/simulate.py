"""An exact four-fit example and a repeated-sampling experiment on a common grid."""
import numpy as np
from numpy.polynomial.legendre import legvander

from common import save


def exact():
    rules = np.array([[8,8,8,8],[8,8,10,10],[6,14,6,14]])
    out = []
    for rule in rules:
        errors = (rule[:, None] - np.array([8,12]))**2
        b2 = (np.mean(rule)-10)**2
        v = np.var(rule)
        assert b2 + v + 4 == errors.mean()
        out.append(dict(values=rule, bias2=b2, variance=v, noise=4, mse=errors.mean()))
    return out


def mean_response(x):
    return np.sin(3*x)+.4*x*x


def experiment():
    rng = np.random.default_rng(9741)
    grid = np.linspace(-1,1,41)
    basis = legvander(grid, 12)
    truth = mean_response(grid)
    trials = []
    draws = 320
    for n in [20,40,80,160]:
        # A fixed training grid isolates response noise. The test grid also samples between inputs.
        x = np.linspace(-1,1,n)
        train = legvander(x,12)
        common = rng.standard_normal((n,draws))
        independent = rng.standard_normal((len(grid), draws, 40))
        for sd in [.25, .8]:
            y = mean_response(x)[:,None] + sd*common
            test = truth[:,None,None] + sd*independent
            for degree in [1,3,6,12]:
                mat = train[:, :degree+1]
                coefs = np.linalg.lstsq(mat, y, rcond=None)[0]
                preds = basis[:,:degree+1] @ coefs
                avg = preds.mean(axis=1)
                point_b = (truth-avg)**2
                point_v = preds.var(axis=1)
                summed = point_b.mean()+point_v.mean()+sd*sd
                errors = (test - preds[:,:,None])**2
                by_draw = errors.mean(axis=(0,2))
                mcse = by_draw.std(ddof=1)/np.sqrt(draws)
                assert np.isclose(((preds-truth[:,None])**2).mean()+sd**2, summed)
                paired = by_draw-((preds-truth[:,None])**2).mean(axis=0)-sd**2
                paired_se = paired.std(ddof=1)/np.sqrt(draws)
                assert abs(by_draw.mean()-summed)<4*paired_se
                trials.append(dict(n=n, sd=sd, degree=degree,
                    train=((mat@coefs-y)**2).mean(), bias2=point_b.mean(),
                    variance=point_v.mean(), noise=sd**2, expected=summed,
                    measured=by_draw.mean(), se=mcse, pairedSE=paired_se,
                    heldOut=dict(x=grid[32],y=test[32,0,0]), pointBias=point_b.round(7),
                    pointVar=point_v.round(7), fitted=avg.round(7),
                    curves=preds[:,:9].T.round(6), x=x.round(6), y=y[:,0].round(6)))
    return dict(grid=grid.round(6), truth=truth.round(7), exact=exact(),
                trials=trials, draws=draws, fresh=independent.shape[2])


if __name__ == "__main__":
    save("simulation.json",experiment())
