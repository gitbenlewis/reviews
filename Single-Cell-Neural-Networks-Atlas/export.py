"""Create the two self-contained, reproducible ZIP downloads from explicit inputs."""
import csv
import io
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
PREFIX = "Single-cell-networks"
SCRIPTS = ("likelihood.py", "compare.py", "marker.py")
REPRODUCE = ("README.md","audit_reference.py","verify_runtime.py","prepare.py","design.py","fit.py",
             "summarize.py","check_fits.py","requirements-macos-arm64.txt")
CATEGORIES = {
    "RNA states": "scvi linearscvi autozi amortizedlda drvi jointembeddingscvi sysvi decipher",
    "Labels and samples": "scanvi cellassign solo scar contrastivevi mrvi vivs velovi",
    "Multiple assays": "totalvi totalanvi cytovi multivi diagvi",
    "Chromatin": "peakvi poissonvi scbasset methylvi methylanvi",
    "Spatial": "destvi gimvi resolvi scviva stereoscope tangram"
}
TAGS = {m:c for c,values in CATEGORIES.items() for m in values.split()}


def read(stem):
    return json.loads((ROOT/"data"/f"{stem}.json").read_text(encoding="utf-8"))


def load(results=None):
    d = {k:read(k) for k in ("cohort","runtime","reference","sources","notes","calculations","comparisons","packages")}
    d["models"] = [dict(row,category=TAGS[row["id"]]) for row in read("rna")+read("modal")]
    d["results"] = read("results") if results is None else results
    d["examples"] = {name:(ROOT/"examples"/name).read_text(encoding="utf-8") for name in SCRIPTS}
    return d


def citations(d):
    entries = [dict(owner="review",section=r["id"],**r) for r in d["sources"]]
    for key,owner in (("models","model"), ("comparisons","comparison")):
        for row in d[key]:
            entries += [dict(owner=owner,section=row["id"],id=f"{row['id']}-{j}",**s)
                        for j,s in enumerate(row["sources"],1)]
    return entries


def table(rows, exclude=()):
    names = [k for row in rows for k in row if k not in exclude]
    keys = list(dict.fromkeys(names))
    stream = io.StringIO(newline="")
    out = csv.writer(stream,lineterminator="\n")
    out.writerow(keys)
    for row in rows:
        out.writerow([" | ".join(row[k]) if isinstance(row.get(k),list) else row.get(k) for k in keys])
    return stream.getvalue().encode("utf-8")


def zipped(files):
    stream = io.BytesIO()
    with ZipFile(stream,"w",compression=ZIP_DEFLATED) as z:
        for name, content in sorted(files.items()):
            info = ZipInfo(name,date_time=(2027,1,1,0,0,0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info,content,compress_type=ZIP_DEFLATED,compresslevel=9)
    return stream.getvalue()


def archives(d,expected):
    evidence = {"README.md":(ROOT/"data/README.md").read_bytes(),
                "methods.md":(ROOT/"analysis/README.md").read_bytes(),
                "sources.csv":table(citations(d)),
                "models.csv":table(d["models"],["sources"]),
                "comparisons.csv":table(d["comparisons"],["sources"]),
                "notes.csv":table(d["notes"]),"calculations.csv":table(d["calculations"]),"packages.csv":table(d["packages"])}
    for stem in ("runtime","cohort","reference"):
        evidence[f"{stem}.json"] = (ROOT/"data"/f"{stem}.json").read_bytes()
    r = d["results"]
    for k in ("metrics","contrasts","label_counts","checks","markers","costs"):
        evidence[k+".csv"] = table(r[k],["bins"])
    evidence["common_labels.csv"] = table([dict(label=s) for s in r["common"]])
    evidence["bins.csv"] = table([dict(kind=row["kind"],fold=row["fold"],method=row["method"],
                                      low=i/10,high=(i+1)/10,cells=count,correct=hits,confidence_sum=total)
                                   for row in r["metrics"] for i,(count,hits,total) in enumerate(row["bins"])])
    examples = {"README.md":(ROOT/"examples/README.md").read_bytes(), "expected.txt":expected}
    examples.update({f"examples/{k}":code.encode("utf-8") for k,code in d["examples"].items()})
    examples.update({f"examples/{name}.csv":evidence[name+".csv"] for name in ("label_counts","markers")})
    examples.update({f"analysis/{name}":(ROOT/"analysis"/name).read_bytes() for name in REPRODUCE})
    return {f"output/data/{PREFIX}-evidence.zip":zipped(evidence),
            f"output/data/{PREFIX}-examples.zip":zipped(examples)}
