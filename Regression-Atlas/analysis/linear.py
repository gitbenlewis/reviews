"""Small, fully visible OLS checks and controlled influence examples."""
import numpy as np
from scipy import stats
import statsmodels.api as sm

from common import save


def diagnose(x, y):
    design = sm.add_constant(x)
    result = sm.OLS(y, design).fit()
    influence = result.get_influence()
    predictions = result.get_prediction(design).summary_frame()
    at = np.array([[1., 5.]])
    return dict(x=x, y=y, fit=result.fittedvalues, coef=result.params, residual=result.resid,
                leverage=influence.hat_matrix_diag, cook=influence.cooks_distance[0],
                theoretical=stats.probplot(result.resid, fit=False)[0],
                se=result.bse, hc3=result.get_robustcov_results(cov_type="HC3").bse,
                band=predictions.values,
                atFive=result.get_prediction(at).summary_frame().values[0])


def compute():
    x = np.arange(1., 4.)
    y = np.array([2., 2., 5.])
    a = sm.add_constant(x)
    fit = sm.OLS(y, a).fit()
    redundant = np.column_stack([a, 2*x])
    assert np.linalg.matrix_rank(redundant) == 2
    assert np.allclose(redundant @ np.linalg.lstsq(redundant, y, rcond=None)[0], fit.fittedvalues)
    assert np.allclose(fit.params, [0, 1.5]) and np.isclose(fit.ssr, 1.5)
    base = np.arange(1., 11.)
    clean = np.array([4., 5., 6., 11., 12., 11., 14., 19., 19., 22.])
    examples = dict(ordinary=diagnose(base, clean),
                    unusual=diagnose(np.r_[base, 16.], np.r_[clean, 5.]),
                    fan=diagnose(base, 2*base+1+np.array([.1,-.2,.5,-.6,1,-1,2,-3,5,-4])),
                    curve=diagnose(base, (base-5)**2/2+clean))
    # Relevel an interaction, preserving its intercept, main terms and product.
    g = np.repeat([0., 1.], 4)
    t = np.tile(np.arange(4.), 2)
    target = 2 + 3*t + 2*g + t*g
    levels = []
    for z in [g,1-g]:
        model = sm.OLS(target, np.column_stack([np.ones(len(t)),t,z,t*z])).fit()
        assert np.allclose(model.fittedvalues, target)
        levels.append(model.params)
    return dict(examples=examples, relevel=levels,
                rank=int(np.linalg.matrix_rank(redundant)), toy=fit.params, rss=fit.ssr)


if __name__ == "__main__":
    save("diagnostics.json",compute())
