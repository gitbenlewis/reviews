"""Build the two reproducible ZIP downloads. Resolve only explicit, reviewed inputs."""
import csv
import io
import json
import zipfile
from pathlib import Path

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import atlas_examples

ROOT = Path(__file__).resolve().parent


def csv_bytes(header, rows):
    stream = io.StringIO(newline="")
    out = csv.writer(stream,lineterminator="\n")
    out.writerow(header)
    out.writerows(rows)
    return stream.getvalue().encode()


def zip_bytes(items):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer,"w") as zf:
        for name,content in sorted(items.items()):
            entry = zipfile.ZipInfo(name, (2026, 12, 28, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            zf.writestr(entry,content,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    return buffer.getvalue()


def tables(d):
    a,m,l,t,y = [d[k] for k in ("pancreas","marrow","clones","transport","cycle")]
    counts = a["audit"]["totals"]
    out = {}
    def add(name, fields, values):
        out[name+".csv"] = csv_bytes(fields.split(), values)
    add("cohorts","annotation full shared",a["audit"]["cohort"])
    add("molecules","release spliced unspliced",([c,counts["spliced"][i],counts["unspliced"][i]] for i,c in enumerate(["full","shared"])))
    add("pancreas","cell group umap1 umap2 dpt_low dpt_high dpt_beta dpt_full dpt_ductal palantir neighbor_retention boundary",
        ([i+1,a["groups"][a["group"][i]],*xy,*a["times"][i],a["keep"][i],
          "" if a["boundary"][i]<0 else a["ends"][a["boundary"][i]]] for i,xy in enumerate(a["xy"])))
    add("velocity_genes","gene mask likelihood slope",([g["name"],g["status"],g["fit"],g.get("slope")] for g in d["genes"]))
    add("gene_measurements","cell gene spliced unspliced Ms Mu deposited steady refit",
        ([i+1,g["name"],*[g[k][i] if k in g else None for k in ("s","u","ms","mu","v","steady","refit")]]
         for g in d["genes"] for i in range(len(g["s"]))))
    add("transitions","cell next_cell mass",([i+1,a["indices"][j]+1,a["mass"][j]]
        for i in range(len(a["xy"])) for j in range(a["ptr"][i],a["ptr"][i+1])))
    add("absorption","cell model Alpha Beta Epsilon Delta steps",([i+1,key,*row,*([None] if len(row)==3 else []),run["steps"][i]]
        for key,run in a["runs"].items() for i,row in enumerate(run["p"])))
    out["memberships.csv"] = csv_bytes(["cell"]+a["names"],([i+1,*p] for i,p in enumerate(a["macro"])))
    add("marrow","cell cluster x y time DC Mono Ery entropy alternate_time alt_DC alt_Mono alt_Ery alt_entropy t_DC t_Mono t_Ery w_DC w_Mono w_Ery "+" ".join(m["genes"]),
        ([i+1,m["clusters"][i],*xy,*m["main"][i],*m["alternate"][i],*m["sling"][i],*m["markers"][i]]
         for i,xy in enumerate(m["xy"])))
    add("gene_tests","gene converged positionP positionQ endpointsP endpointsQ patternP patternQ",
        (list(row.values()) for row in d["trends"]["table"]))
    add("gene_curves","gene position curve_1 curve_2",([key,j+1,x,series[1][j]] for key,series in d["trends"]["curves"].items() for j,x in enumerate(series[0])))
    add("transport","state annotation n17 n175 n18 mixture balanced diffuse growth",([i+1,name,*[row[i] for row in t["counts"]],
        *[t["runs"][k]["distribution"][i] for k in ("mixture","balanced","diffuse","growth")]] for i,name in enumerate(t["labels"])))
    add("couplings","model from_state to_state mass midpoint_states",([key,i+1,j+1,v," ".join(str(x+1) for x in t["bins"][i*len(r)+j])]
        for key,runs in t["runs"].items() if "mass" in runs for i,r in enumerate(runs["mass"]) for j,v in enumerate(r)))
    add("clones","family fold origin early_count mixed later_M later_N later_O later_U pred_M pred_N pred_O pred_U base_M base_N base_O base_U pool_M pool_N pool_O pool_U",
        ([i+1,*r] for i,r in enumerate(l["rows"])))
    aud = l["audit"]
    add("recovery","metric value",[[key,aud[key]] for key in ("cells","assigned","clones","earlyClones","both","mature","myeloid","mixed")]+
        [["earlyCells",aud["days"][0][1]],["assignedEarly",aud["days"][0][2]]])
    add("cycle","pair reference prediction baseline",([i+1,*p] for i,p in enumerate(y["pairs"])))
    add("sources","id type title note url",([s[k] for k in ("id","kind","title","note","url")] for s in d["sources"]))
    return out


def archives(d):
    tables_by_name = tables(d)
    practice = {"data/"+name:content for name, content in tables_by_name.items()
                if name.split(".")[0] in {"cohorts","molecules","velocity_genes","transport","recovery","clones","cycle","pancreas","gene_tests"}}
    a = d["pancreas"]
    practice["data/first_row.csv"] = csv_bytes(["next_cell","mass"],
        ([i+1,w] for i,w in zip(a["indices"][:a["ptr"][1]],a["mass"][:a["ptr"][1]])))
    practice["data/coupling_row.csv"] = csv_bytes(["next_state","mass"],
        enumerate(d["transport"]["runs"]["balanced"]["mass"][0],1))
    for name in ("README.md","check.py","check.R","expected.txt"):
        practice[name] = (ROOT/"examples"/name).read_bytes()
    practice.update(atlas_examples.files(ROOT))
    practice["exercises.md"] = "\n\n".join(
        f'## {r["id"]} · {r["title"]}\n\n{r["context"]}\n\n{r["result"]}\n\n{r["interpretation"]}' for r in d["labs"])+"\n"
    tables_by_name["README.md"] = (ROOT/"data"/"README.md").read_bytes()
    tables_by_name["inputs.csv"] = (ROOT/"analysis"/"inputs.csv").read_bytes()
    tables_by_name["metadata.json"] = json.dumps({
        "pancreas":a["audit"],"coarse_order":a["names"],"coarse":a["coarse"],
        "automatic":a["automatic"],"lineage":d["clones"]["audit"],
        "curves":d["marrow"]["curves"],"cycle_features":d["cycle"]["panel"]
    },indent=2,ensure_ascii=False)+"\n"
    yield "Trajectory-evidence.zip",zip_bytes(tables_by_name)
    yield "Trajectory-examples.zip",zip_bytes(practice)
