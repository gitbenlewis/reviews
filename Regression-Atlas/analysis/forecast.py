"""Reproduce the one-day-ahead comparison. Select on past windows, then assess once."""
import argparse
import json

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from common import DATA, INPUT, SPLIT, PRED, save, table

LOCK = DATA / "selection.json"
NAMES = ("seasonal", "ols", "ridge", "boost")


def scores(actual, pred):
    d = pred - actual
    den = np.sum((actual - actual.mean()) ** 2)
    return dict(mae=float(np.mean(abs(d))), rmse=float(np.sqrt(np.mean(d*d))),
                bias=float(np.mean(d)), r2=None if den == 0 else float(1 - np.sum(d*d)/den))


def design(frame):
    dates = pd.to_datetime(frame.dteday)
    t = (dates-dates.iloc[0]).dt.days.to_numpy()
    annual = 2*np.pi*t/365.25
    y = frame.cnt
    return np.column_stack([t, np.eye(7)[frame.weekday][:, 1:], frame.holiday, np.sin(annual),
                            np.cos(annual), y.shift(7), y.shift(1)])


def predict(spec, x, y, tr, te):
    name, extra, param = spec
    if name == "seasonal":
        return x[te, 10]
    if name == "ols":
        model = LinearRegression()
    elif name == "ridge":
        model = Ridge(alpha=param)
    else:
        model = GradientBoostingRegressor(n_estimators=80, learning_rate=.05,
                                          max_depth=param, random_state=2901)
    pipeline = make_pipeline(StandardScaler(), model)
    return pipeline.fit(x[tr, :10+extra], y[tr]).predict(x[te, :10+extra])


def windows(labels):
    for k in (1, 2, 3):
        test = np.flatnonzero(labels == "window"+str(k))
        train = np.arange(7, test.min())
        yield train, test


def select(frame, labels):
    x, y = design(frame), frame.cnt.to_numpy()
    candidates = []
    paths = []
    for name, params in zip(NAMES, [[0], [0], [1000, 100, 1], [1, 2, 3]]):
        for extra in ([0] if name == "seasonal" else [0, 1, 2]):
            for param in params:
                spec = [name, extra, param]
                preds, train, vals = [], [], []
                for tr, te in windows(labels):
                    yh = predict(spec, x, y, tr, te)
                    preds.extend(yh)
                    train.append(scores(y[tr], predict(spec, x, y, tr, tr))["mae"])
                    vals.append(scores(y[te], yh)["mae"])
                metrics = scores(y[np.char.startswith(labels.astype(str), "window")], np.asarray(preds))
                candidates.append(dict(spec=spec, windows=vals, train=train, **metrics))
                paths.append(preds)
    def rank(c):
        name, extra, param = c["spec"]
        return c["mae"], (1 if name=="seasonal" else 10+extra), NAMES.index(name), (-param if name=="ridge" else param)
    order = sorted(candidates, key=rank)
    selected = {k: next(c["spec"] for c in order if c["spec"][0]==k) for k in NAMES}
    return dict(selected=selected, winner=order[0]["spec"][0], candidates=candidates), paths


def block_interval(d, seed=2901):
    # Paired change in MAE, retaining within-week dependence inside each block.
    rng = np.random.default_rng(seed)
    starts = rng.integers(0, len(d)-6, size=(2000, (len(d)+6)//7))
    idx = (starts[:, :, None] + np.arange(7)).reshape(2000, -1)[:, :len(d)]
    return np.quantile(d[idx].mean(axis=1), [.025, .975])


def assess(frame, labels, locked):
    x, y = design(frame), frame.cnt.to_numpy()
    final = np.flatnonzero(labels == "final")
    folds = list(windows(labels)) + [(np.arange(7, final.min()), final)]
    rows, intervals = [], {}
    for i, (tr, te) in enumerate(folds):
        preds = {k:predict(spec, x, y, tr, te) for k,spec in locked["selected"].items()}
        rows.append(pd.DataFrame(dict(date=frame.dteday.iloc[te],
                    split="final" if i==3 else "development", actual=y[te], **preds,
                    fold="final" if i==3 else str(i+1), through=frame.dteday.iloc[tr[-1]],
                    lag1=x[te,11], weekday=frame.weekday.iloc[te], holiday=frame.holiday.iloc[te])))
        if i==3:
            for name in NAMES[1:]:
                d = abs(preds[name]-y[te])-abs(preds["seasonal"]-y[te])
                intervals[name] = dict(change=d.mean(), bounds=block_interval(d))
    results = pd.concat(rows)
    table(PRED/"bike.csv", results)
    outcome = {split:{k:scores(g.actual.to_numpy(),g[k].to_numpy()) for k in NAMES}
               for split,g in results.groupby("split")}
    save("forecast.json", dict(scores=outcome, intervals=intervals))
    print(outcome["final"])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--select", action="store_true", help="Record choices without evaluating the final dates")
    args = parser.parse_args()
    frame = pd.read_csv(INPUT/"day.csv")
    split = pd.read_csv(SPLIT/"bike.csv")
    assert (frame.dteday == split.date).all()
    dev = split.role != "final"
    lock, paths = select(frame.loc[dev], split.role[dev].to_numpy())
    if args.select:
        save("selection.json", lock)
        save("practice.json", paths)
        print(lock["winner"], lock["selected"])
        for c in lock["candidates"]:
            if c["spec"] in lock["selected"].values():
                print(c["spec"], c["windows"], c["mae"])
        return
    saved = json.loads(LOCK.read_text())
    if saved["selected"] != lock["selected"] or saved["winner"] != lock["winner"]:
        raise ValueError("Development choices disagree with the locked models")
    if [c["spec"] for c in lock["candidates"]] != [c["spec"] for c in saved["candidates"]]:
        raise ValueError("Candidate order differs from the frozen practice table")
    for a,b in zip(lock["candidates"], saved["candidates"]):
        np.testing.assert_allclose(a["windows"],b["windows"],rtol=1e-8)
    save("practice.json", paths)
    assess(frame, split.role.to_numpy(), saved)


if __name__ == "__main__":
    main()
