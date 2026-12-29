"""Worked example from the synthetic LUMEN-301 course. Operate on a read-only snapshot."""
import argparse
import csv
import sys
from datetime import date
import json
from pathlib import Path
import subprocess
import numpy as np
import pandas as pd
from scipy.optimize import minimize_scalar
from sklearn.metrics import roc_auc_score, log_loss
from sklearn.model_selection import StratifiedKFold
import statsmodels.api as sm
from statsmodels.duration.hazard_regression import PHReg

from common import BASE, INPUT, PRED, SPLIT, save, table

FOLDER=INPUT/"aml"
KEY=["STUDYID","USUBJID"]
ARMS=["Control","Experimental"]
CUTOFF=(date(2026,6,30)-date(1960,1,1)).days
COLUMNS={
    "ADSL": "AGE SEX RANDDT TRT01P TRT01A ITTFL SAFFL DTHDT",
    "ADRS": "PARAMCD PARAM AVALC ANL01FL",
    "ADTTE": "PARAMCD PARAM STARTDT ADT AVAL CNSR EVNTDESC",
    "ADLB": "PARAMCD PARAM ADT ADY AVISIT AVISITN ANL01FL ABLFL AVAL SAFFL",
}


def extract(source):
    FOLDER.mkdir(parents=True,exist_ok=True)
    for name,fields in COLUMNS.items():
        data=pd.read_csv(source/(name+".csv"))
        if not data.STUDYID.eq("LUMEN-301").all():
            raise ValueError("Require the original fictional LUMEN-301 export")
        if name=="ADRS":
            data=data[data.PARAMCD.isin(["RESP","CR"])]
        elif name=="ADLB":
            data=data[data.PARAMCD=="NEUT"]
        table(FOLDER/(name+".csv"),data[KEY+fields.split()])


def prepare():
    people,resp,time,lab=(pd.read_csv(FOLDER/(name+".csv")) for name in COLUMNS)
    if people.duplicated(KEY).any() or people[KEY].isna().any().any():
        raise ValueError("Ambiguous participant key in ADSL")
    p=people.loc[people.ITTFL=="Y"].reset_index(drop=True)
    if p[["AGE","RANDDT"]].isna().any().any() or not p.TRT01P.isin(ARMS).all():
        raise ValueError("Missing baseline data or unsupported assignment")
    p["fold"]=0
    for i,(_,te) in enumerate(StratifiedKFold(5,shuffle=True,random_state=301).split(p,p.TRT01P),1):
        p.loc[te,"fold"]=i
    for code in ("RESP","CR"):
        r=resp[(resp.PARAMCD==code)&(resp.ANL01FL=="Y")]
        p=p.merge(r[KEY+["AVALC"]].rename(columns={"AVALC":code}),how="left",on=KEY,validate="one_to_one")
        if not p[code].isin(["Y","N"]).all():
            raise ValueError("A missing response flag cannot be treated as nonresponse")
    for code in ("OS","EFS"):
        cols=["STARTDT","ADT","AVAL","CNSR","EVNTDESC"]
        sel=time.loc[time.PARAMCD==code,KEY+cols].rename(columns={k:code+k for k in cols})
        p=p.merge(sel,how="left",on=KEY,validate="one_to_one")
        if not (p[code+"STARTDT"]==p.RANDDT).all() or not (p[code+"ADT"]-p.RANDDT+1==p[code+"AVAL"]).all():
            raise ValueError("Check endpoint origin and inclusive duration")
        if (p[code+"ADT"]>CUTOFF).any():
            raise ValueError("Endpoint date after the analysis cutoff")
        if not p[code+"CNSR"].isin([0,1]).all() or not (p[code+"AVAL"]>0).all():
            raise ValueError("Unexpected analysis time or censoring code")
    deaths=p.DTHDT.between(p.RANDDT,CUTOFF)
    if not ((p.OSCNSR==0)==deaths).all() or not (p.OSADT[deaths]==p.DTHDT[deaths]).all():
        raise ValueError("Check death timing relative to the 30 June 2026 analysis cutoff")
    visits=lab[(lab.PARAMCD=="NEUT") & (lab.ANL01FL=="Y") & (lab.SAFFL=="Y")].copy()
    visits=visits.merge(p[KEY+["TRT01A","fold","SAFFL"]],on=KEY,how="left",validate="many_to_one",
                        suffixes=("","_ADSL"))
    if visits.duplicated(KEY+["AVISITN"]).any() or visits[["AVISIT","AVISITN","AVAL","ADY"]].isna().any().any():
        raise ValueError("Incomplete or duplicate selected visit")
    if not visits.SAFFL_ADSL.eq("Y").all() or not visits.TRT01A.isin(ARMS).all():
        raise ValueError("Check safety flags and actual treatment")
    return p, visits, time, lab


def interval(coef,se):
    return dict(beta=coef,se=se,ratio=np.exp(coef),low=np.exp(coef-1.95996398454*se),
                high=np.exp(coef+1.95996398454*se))


def binary_scores(y,p,fold):
    # A constant-in-fold baseline may look discriminative when comparing different fits.
    pairs=hits=0.
    for k in np.unique(fold):
        test=fold==k
        n=y[test].sum()*(test.sum()-y[test].sum())
        if n:
            pairs+=n
            hits+=n*roc_auc_score(y[test],p[test])
    return dict(brier=np.mean((y-p)**2),auc=hits/pairs if pairs else None,pairs=int(pairs),
                logLoss=log_loss(y,p))


def remission(p,X,code):
    x=sm.add_constant(X)
    y=p[code].eq("Y").to_numpy(dtype=int)
    pred=np.empty(len(y))
    ref=np.empty(len(y))
    def logistic(a,b):
        fit=sm.GLM(b,a,family=sm.families.Binomial()).fit(tol=1e-12)
        if not fit.converged or not np.isfinite(fit.params).all():
            raise ValueError("Inspect logistic fit and outcome support")
        return fit
    full=logistic(x,y)
    for k in sorted(p.fold.unique()):
        te=(p.fold==k).to_numpy()
        fit=logistic(x[~te],y[~te])
        pred[te]=fit.predict(x[te])
        ref[te]=y[~te].mean()
    p[code+"_prob"]=pred
    p[code+"_ref"]=ref
    return dict(effects=interval(full.params,full.bse),successes=y.sum(),
                byArm=[dict(n=int((p.TRT01P==arm).sum()),yes=y[p.TRT01P==arm].sum()) for arm in ARMS],
                model=binary_scores(y,pred,p.fold.to_numpy()),reference=binary_scores(y,ref,p.fold.to_numpy()),
                ageRange=[int(p.AGE.min()),int(p.AGE.max())])


def km(t,e):
    survival=1.
    values=[]
    for day in np.unique(t):
        risk=np.sum(t>=day)
        deaths=np.sum((t==day)&e)
        survival*=1-deaths/risk
        values.append(dict(day=day,n=risk,d=deaths,c=np.sum(t==day)-deaths,s=survival))
    return values


def survival(p,X,code):
    y=p[code+"AVAL"].to_numpy()
    event=(p[code+"CNSR"]==0).to_numpy()
    fit=PHReg(y,X,status=event,ties="efron").fit()
    arms=[]
    for a in ARMS:
        mask=(p.TRT01P==a).to_numpy()
        steps=km(y[mask],event[mask])
        arms.append(dict(n=int(mask.sum()),events=int(event[mask].sum()),steps=steps))
    return dict(effects=interval(fit.params,fit.bse),events=event.sum(),arms=arms,
                reasons=p.groupby([code+"CNSR",code+"EVNTDESC"]).size().reset_index(name="n").values.tolist())


def random_intercept(x,y,groups):
    # REML profile in r = group variance / residual variance, including r = 0.
    # For V = I + r ZZ', V^{-1} acts by subtracting a multiple of each group sum.
    _,g,n=np.unique(groups,return_inverse=True,return_counts=True)
    block=np.column_stack([x,y])
    totals=np.zeros((len(n),block.shape[1]))
    np.add.at(totals,g,block)
    dof=len(y)-x.shape[1]
    def evaluate(r,output=False):
        weight=r/(1+r*n)
        gram=block.T@block - totals.T@(weight[:,None]*totals)
        info=gram[:-1,:-1]
        b=np.linalg.solve(info,gram[:-1,-1])
        sigma2=(gram[-1,-1]-b@gram[:-1,-1])/dof
        if output:
            return b,sigma2
        return np.log1p(r*n).sum()+np.linalg.slogdet(info)[1]+dof*np.log(sigma2)
    # log(1+r) keeps the nonnegative boundary and large ratios on one scale.
    opt=minimize_scalar(lambda q:evaluate(np.expm1(q)),bounds=(0,16),method="bounded",options={"xatol":1e-10})
    if not opt.success or opt.x>15.999:
        raise ArithmeticError("Inspect the mixed-model variance profile")
    ratio=0. if evaluate(0)<=opt.fun+1e-10 else np.expm1(opt.x)
    b,sigma2=evaluate(ratio,True)
    return dict(beta=b,group=ratio*sigma2,residual=sigma2,icc=ratio/(1+ratio))


def trajectories(v):
    visits=v.sort_values("AVISITN").AVISIT.unique().tolist()
    x=np.column_stack([np.ones(len(v)), v.TRT01A.eq("Experimental"),
                       *(v.AVISIT.eq(a) for a in visits[1:])])
    y=v.AVAL.to_numpy()
    g=v.USUBJID.to_numpy()
    model=random_intercept(x,y,g)
    pred=np.empty(len(v))
    ref=np.empty(len(v))
    folds=[]
    for k in sorted(v.fold.unique()):
        te=(v.fold==k).to_numpy()
        if set(g[te])&set(g[~te]):
            raise ValueError("Participant overlap")
        sub=random_intercept(x[~te],y[~te],g[~te])
        pred[te]=x[te]@sub["beta"]
        ref[te]=v.loc[te,"AVISIT"].map(v[~te].groupby("AVISIT").AVAL.mean())
        folds.append(dict(fold=k,visits=te.sum(),people=v.loc[te,"USUBJID"].nunique(),
                          group=sub["group"],residual=sub["residual"]))
    def metrics(p):
        a=pd.Series(abs(y-p))
        return dict(row=a.mean(),person=a.groupby(g).mean().mean())
    out=v[KEY+["fold","AVISIT","AVISITN","ADY","TRT01A","AVAL"]].copy()
    out["population"]=pred
    out["reference"]=ref
    table(PRED/"aml_neut.csv",out)
    rows=[]
    for j,name in enumerate(visits):
        z=v[v.AVISIT==name]
        center=model["beta"][0]+(model["beta"][j+1] if j else 0.)
        rows.append(dict(visit=name,n=len(z),avg=z.AVAL.mean(),sd=z.AVAL.std(),fit=[center,center+model["beta"][1]],
                         days=[z.ADY.min(),z.ADY.max()],byArm=[dict(n=len(z[z.TRT01A==a]),
                         mean=z.loc[z.TRT01A==a,"AVAL"].mean()) for a in ARMS]))
    return dict(**model,n=len(v),people=len(np.unique(g)),folds=folds,visits=rows,
                error=metrics(pred),reference=metrics(ref))


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--source",type=str,help="Refresh teaching inputs from the course's data/adam folder")
    parser.add_argument("--contrasts",action="store_true",help="Print four model contrasts in Python without calling R")
    args=parser.parse_args()
    if args.source:
        extract(Path(args.source))
    p,v,time,lab=prepare()
    x=np.c_[(p.AGE-60)/10.,p.TRT01P.eq("Experimental")]
    if args.contrasts:
        writer=csv.writer(sys.stdout,lineterminator="\n")
        writer.writerow(["endpoint","term","beta","se","ratio","lower","upper"])
        for code in ("RESP","CR","OS","EFS"):
            model=remission if code in ("RESP","CR") else survival
            result=model(p,x,code)["effects"]
            for i,var in enumerate(("age10","experimental"),start=-2):
                writer.writerow([code,var]+[f"{result[k][i]:.9f}" for k in ("beta","se","ratio","low","high")])
        return
    table(SPLIT/"aml.csv",p[KEY+["fold"]])
    compact=pd.DataFrame(dict(id=p.USUBJID,age=p.AGE,experimental=p.TRT01P.eq("Experimental").astype(int),
        RESP=p.RESP.eq("Y").astype(int),CR=p.CR.eq("Y").astype(int),OS_days=p.OSAVAL,OS_event=1-p.OSCNSR,
        EFS_days=p.EFSAVAL,EFS_event=1-p.EFSCNSR))
    table(FOLDER/"models.csv",compact)
    out=dict(n=len(p),completeDeaths=p.DTHDT.notna().sum(),afterCutoff=(p.DTHDT>CUTOFF).sum(),safety=p.SAFFL.eq("Y").sum(),labRaw=len(lab),endpointRows=len(time),arms=ARMS,
             crossover=int((p.TRT01P.ne(p.TRT01A)&p.SAFFL.eq("Y")).sum()),
             endpoints=time.groupby("PARAMCD").size().to_dict(),
             folds=p.groupby("fold").size().to_dict(),lab=trajectories(v))
    for code in ("RESP","CR"):
        out[code]=remission(p,x,code)
    for code in ("OS","EFS"):
        out[code]=survival(p,x,code)
    table(PRED/"aml.csv",p[KEY+["fold","AGE","TRT01P","RESP","RESP_prob","RESP_ref","CR","CR_prob","CR_ref"]])
    p["afterCutoff"]=p.DTHDT>CUTOFF
    for vname in ("RANDDT","OSADT","EFSADT","DTHDT"):
        p[vname]=pd.to_datetime(p[vname],unit="D",origin="1960-01-01").dt.strftime("%Y-%m-%d").fillna("")
    fields=["USUBJID","afterCutoff","RANDDT","OSADT","EFSADT","DTHDT","AGE","TRT01P","TRT01A","SAFFL","fold","RESP","CR","RESP_prob","CR_prob",
            "OSAVAL","OSCNSR","OSEVNTDESC","EFSAVAL","EFSCNSR","EFSEVNTDESC"]
    traces=[]
    for r in p[fields].fillna("Untreated").to_dict("records"):
        z=v.loc[v.USUBJID==r["USUBJID"],["AVISIT","AVAL","ADY"]]
        r["visits"]=z.values.tolist()
        traces.append(r)
    out["people"]=traces
    check=subprocess.run(["Rscript","--vanilla","analysis/aml.R"],capture_output=True,text=True,cwd=BASE)
    if check.returncode!=0 or check.stderr:
        raise ArithmeticError(check.stderr)
    other=json.loads(check.stdout)
    for code in ("RESP","CR","OS","EFS"):
        for term in ("beta","se"):
            np.testing.assert_allclose(out[code]["effects"][term],other[code][term],atol=2e-6,rtol=0)
        if code in ("OS","EFS"):
            out[code]["ph"]=other[code]["ph"]
            for i,arm in enumerate(out[code]["arms"]):
                np.testing.assert_allclose([v["s"] for v in arm["steps"]],other[code]["km"][i],atol=1e-8)
    save("aml.json",out)
    print("Synthetic LUMEN-301 · R checks passed · participants",len(p),"lab rows",len(v))


if __name__=="__main__":
    main()
