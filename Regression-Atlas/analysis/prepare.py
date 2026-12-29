"""Fetch the two licensed UCI inputs and freeze the partitions used by the examples."""
import argparse
import datetime as dt
import hashlib
from io import BytesIO
import ssl
import subprocess
from urllib.request import urlopen
from zipfile import ZipFile

import certifi
import numpy as np
import pandas as pd
from sklearn.model_selection import GroupKFold, KFold, StratifiedKFold

from common import CACHE, INPUT, SPLIT, save, table


def uci(dataset, member, target, refresh):
    if not target.exists() or refresh:
        url = "https://archive.ics.uci.edu/static/public/" + dataset + ".zip"
        with urlopen(url, context=ssl.create_default_context(cafile=certifi.where()), timeout=60) as stream:
            with ZipFile(BytesIO(stream.read())) as z:
                body = z.read(member)
        target.write_bytes(body.replace(b"\r\n", b"\n") if target.parent == INPUT else body)
    print(member, hashlib.sha256(target.read_bytes()).hexdigest())


def assignments(scheme, data, y=None, groups=None):
    labels = np.full(len(data), -1, dtype=int)
    for k, (_, idx) in enumerate(scheme.split(data, y=y, groups=groups), start=1):
        labels[idx] = k
    if min(labels) < 1:
        raise ValueError("An observation has no assessment fold")
    return labels


def main(refresh):
    for directory in (INPUT, CACHE, SPLIT):
        directory.mkdir(exist_ok=True, parents=True)
    uci("275/bike+sharing+dataset", "day.csv", INPUT/"day.csv", refresh)
    uci("189/parkinsons+telemonitoring", "parkinsons_updrs.data", CACHE/"voice.csv", refresh)
    bike = pd.read_csv(INPUT/"day.csv")
    dates = pd.to_datetime(bike.dteday)
    assert dates.diff().iloc[1:].eq(dt.timedelta(days=1)).all()
    assert (bike.casual + bike.registered).equals(bike.cnt)
    boundary = int(np.searchsorted(dates.to_numpy(), np.datetime64("2012-07-01")))
    assert dates[boundary] == pd.Timestamp("2012-07-01")
    split = np.full(len(bike), "history", dtype=object)
    split[7:boundary-270] = "initial"
    for i in range(3):
        split[boundary-270+90*i:boundary-180+90*i] = "window"+str(i+1)
    split[boundary:] = "final"
    table(SPLIT/"bike.csv", pd.DataFrame(dict(date=bike.dteday, role=split)))
    voice = pd.read_csv(CACHE/"voice.csv")
    groups = voice["subject#"]
    assert not voice.isna().any().any()
    vf = pd.DataFrame(dict(row=np.arange(1, len(voice)+1),
                           person_fold=assignments(GroupKFold(6), voice, groups=groups),
                           row_fold=assignments(KFold(6, shuffle=True, random_state=2901), voice)))
    assert vf.person_fold.groupby(groups).nunique().eq(1).all()
    table(SPLIT/"voice.csv", vf)
    subprocess.run(["Rscript", "--vanilla", "-e",
                    """d <- commandArgs(TRUE)[1]
write.csv(survival::lung, file.path(d,"lung.csv"), row.names=FALSE)
write.csv(datasets::ChickWeight,file.path(d,"growth.csv"),row.names=FALSE)""", str(CACHE)], check=True)
    lung = pd.read_csv(CACHE/"lung.csv")
    assert set(lung.status.unique()) == {1, 2}
    study = lung.dropna(subset=["age","sex","time","status"])
    sf = assignments(StratifiedKFold(5, shuffle=True, random_state=2901), study, study.status)
    table(SPLIT/"lung.csv", pd.DataFrame(dict(row=study.index+1, fold=sf)))
    chick = pd.read_csv(CACHE/"growth.csv")
    gf = assignments(GroupKFold(5), chick, groups=chick.Chick)
    assert pd.Series(gf).groupby(chick.Chick).nunique().eq(1).all()
    table(SPLIT/"growth.csv", pd.DataFrame(dict(row=chick.index+1, fold=gf)))
    save("inputs/overview.json", dict(
        days=len(bike), first=bike.dteday.iloc[0], last=bike.dteday.iloc[-1],
        roles=pd.Series(split).value_counts().to_dict(), firstCasual=bike.casual.iloc[0],
        firstRegistered=bike.registered.iloc[0], firstTotal=bike.cnt.iloc[0],
        voiceRows=len(voice), people=groups.nunique(), recordings=[groups.value_counts().min(),groups.value_counts().max()],
        weights=len(chick), chicks=chick.Chick.nunique(), rows=len(lung), eligible=len(study),
        deaths=int((study.status == 2).sum()), censored=int((study.status == 1).sum())))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true", help="Reacquire both UCI tables")
    main(parser.parse_args().refresh)
