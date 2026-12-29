"""Derive public teaching summaries from GEO files and a published supplement (no network calls)."""
import argparse
import csv
import gzip
import json
import math
from pathlib import Path
import re
from statistics import mean
import tarfile
import xml.etree.ElementTree as ET
import zipfile


def p53(folder):
    time = re.compile(r"MCF7, t=(\d+) h(?:, IR 10Gy)?, rep([12])$")
    result = []
    with gzip.open(folder / "GSE100099_RNASeqGEO.tsv.gz", "rt") as f:
        reader = csv.reader(f, delimiter="\t")
        header = next(reader)
        samples = [(i, *map(int, m.groups())) for i, name in enumerate(header)
                   if (m := time.fullmatch(name))]
        for row in reader:
            if row[0] not in {"CDKN1A", "MDM2", "TP53", "DDB2", "BTG2"}:
                continue
            for hour in sorted({t for _, t, _ in samples}):
                vals = {rep: float(row[i]) for i, t, rep in samples if t == hour}
                result.append(dict(gene=row[0], hour=hour, rep1=vals[1], rep2=vals[2],
                                   mean=round(mean(vals.values()), 6), unit="FPKM", refs=[6, 7]))
    return result


RESPONSE_GENES = {"MDM2", "CDKN1A", "BTG2", "DDB2"}


def supplement(path, expected):
    # The first worksheet in each Hafner workbook uses shared strings and dense rows.
    with zipfile.ZipFile(path) as workbook:
        strings = ["".join(n.itertext()) for n in ET.fromstring(workbook.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(workbook.read("xl/worksheets/sheet1.xml"))
    for row in sheet.findall(".//{*}row"):
        fields = [strings[int(c.findtext("{*}v"))] if c.get("t") == "s" else c.findtext("{*}v")
                  for c in row.findall("{*}c")]
        index = int(row.get("r"))
        if index == 1:
            if fields != expected:
                raise ValueError(f"Unexpected columns in {path.name}")
        else:
            yield index, fields


def decay(folder):
    header = ["gene", "cluster", "kp", "kd", "r2"]
    return [dict(gene=gene, cluster=int(cluster), kp=float(kp), kd=float(kd),
                 r2=float(r2), row=i, refs=[6, 91])
            for i, (gene, cluster, kp, kd, r2) in supplement(folder / "p53-fit.xlsx", header)
            if gene in RESPONSE_GENES]


def binding(folder):
    times = [0, 1, 2.5, 4, 5, 7.5]
    controls = [0, 2.5, 5, 7.5]
    header = ["Chr", "Start", "End", "Summit", "ClosestGene", "DisttoTSS"]
    for assay, hours in [("p53", times), ("input", controls)]:
        header.extend(f"NormReads_{assay}_t{h}".replace(".", "_") for h in hours)
    result = []
    for i, fields in supplement(folder / "NIHMS904239-supplement-3.xlsx", header):
        chrom, start, end, _, gene, distance, *values = fields
        if gene in RESPONSE_GENES:
            inputs = dict(zip(controls, map(float, values[len(times):]), strict=True))
            for h, signal in zip(times, values[:len(times)], strict=True):
                result.append(dict(gene=gene, row=i, chrom=chrom, start=int(start), end=int(end),
                                   distance=int(distance), hour=h, chip=float(signal),
                                   control=inputs.get(h), refs=[6, 92]))
    return result


def sustained(folder):
    hours = range(13)
    header = ["gene", "cluster", *[f"FPKM, T={t}h" for t in hours], "r2"]
    result = []
    for i, row in supplement(folder / "NIHMS904239-supplement-5.xlsx", header):
        gene, cluster, *values, r2 = row
        if gene in RESPONSE_GENES:
            for h, fpkm in zip(hours, values, strict=True):
                result.append(dict(gene=gene, row=i, cluster=int(cluster), hour=h, fpkm=float(fpkm),
                                   r2=float(r2), refs=[6, 93]))
    return result


def erythroid(folder):
    genes = "BCL11A GATA1 KLF1 TAL1 HBG1 HBG2 HBB AHSP ALAS2 GATA2".split()
    with gzip.open(folder / "GSE115678_RNAseq_rawGeneCounts.txt.gz", "rt") as f:
        reader = csv.reader(f, delimiter="\t")
        *samples, label = next(reader)
        if label != "genes" or len(samples) != len(set(samples)):
            raise ValueError("Expected unique RNA-seq columns followed by genes")
        libs, panel = [0] * len(samples), {}
        for row in reader:
            if len(row) != len(samples) + 1:
                raise ValueError("Inconsistent matrix width")
            counts = list(map(int, row[:-1]))
            libs = [x + y for x, y in zip(libs, counts)]
            if row[-1] in genes:
                if row[-1] in panel:
                    raise ValueError("Ambiguous gene identifier")
                panel[row[-1]] = counts
    groups = {}
    for i, s in enumerate(samples):
        person, stage, _ = s.split("_")
        groups.setdefault(stage, {}).setdefault(person, []).append(i)
    result = []
    for stage, donors in sorted(groups.items()):
        for gene in genes:
            # Give each donor equal weight after averaging repeat libraries on the log scale.
            avg = [mean(math.log2(1 + panel[gene][i] * 1e6 / libs[i]) for i in idx)
                   for idx in donors.values()]
            result.append(dict(stage=stage, gene=gene, donors=len(donors),
                               profiles=sum(map(len, donors.values())), logCPM=round(mean(avg), 5),
                               refs=[3, 4]))
    return result


def interferon(folder):
    import numpy as np
    import pandas as pd
    from scipy.io import mmread
    from activity import program_panels, paired_programs

    targets = "ISG15 STAT1 STAT2 IRF9 IFIT1 IFIT3 MX1 LYZ".split()
    base = "GSE96583_batch2."
    meta = pd.read_csv(folder / (base + "total.tsne.df.tsv.gz"), sep="\t", index_col=0)
    names = pd.read_csv(folder / (base + "genes.tsv.gz"), sep="\t", header=None)[1].tolist()
    if any(names.count(g) != 1 for g in targets):
        raise ValueError("Missing or ambiguous symbol")
    panels, members = program_panels(folder, names)
    features = sorted(set(targets) | set(members))
    take = [names.index(g) for g in features]
    batches = []
    with tarfile.open(folder / "GSE96583_RAW.tar", "r:") as arc:
        for condition, stem in [("ctrl", "GSM2560248"), ("stim", "GSM2560249")]:
            groups = meta.loc[meta.stim == condition].copy()
            with gzip.open(arc.extractfile(stem + "_barcodes.tsv.gz"), "rt") as f:
                ids = [x.strip()[:16] for x in f]
            # Some names have suffixes assigned on merging libraries. Compare within library.
            if ids != list(groups.index.str[:16]) or len(ids) != len(set(ids)):
                raise ValueError("Count columns do not match unique within-library barcodes")
            mtx = next(x for x in arc.getnames() if x.startswith(stem) and x.endswith(".mtx.gz"))
            with gzip.open(arc.extractfile(mtx), "rb") as f:
                counts = mmread(f).tocsr()
            if counts.shape != (len(names), len(ids)) or (counts.data < 0).any() or (
                    counts.data % 1 != 0).any():
                raise ValueError("Expected nonnegative integer counts by feature and cell")
            groups["library"] = counts.sum(axis=0).A1.astype("int64")
            panel = pd.DataFrame(counts[take].T.toarray().astype("int64"), index=groups.index, columns=features)
            groups = pd.concat([groups, panel], axis=1)
            groups["cells"] = 1
            batches.append(groups)
    cells = pd.concat(batches, ignore_index=True)
    kept = cells.loc[(cells.multiplets == "singlet") & cells.cell.notna() & cells.ind.notna()]
    stages = dict(input=len(cells), singlets=int((cells.multiplets == "singlet").sum()),
                  labeled=len(kept), donors=int(kept.ind.nunique()))
    rows = []
    measures = ["cells", "library"] + targets
    for name in ["Mixture"] + sorted(kept.cell.unique()):
        pop = kept if name == "Mixture" else kept.loc[kept.cell == name]
        pb = pop.groupby(["ind", "stim"])[measures].sum().unstack()
        before, after = (pb.xs(x, axis=1, level="stim").dropna() for x in ("ctrl", "stim"))
        both = before.index.intersection(after.index)
        if len(both) < 2:
            continue
        before, after = before.loc[both], after.loc[both]
        for gene in targets:
            log = [np.log2(1 + frame[gene] * 1e6 / frame.library) for frame in (before, after)]
            delta = log[1] - log[0]
            leave_one_out = (delta.sum() - delta) / (len(delta) - 1)
            record = dict(group=name, gene=gene, pairs=len(both), meanChange=round(delta.mean(), 5),
                          positive=int((delta > 0).sum()), low=round(leave_one_out.min(), 5),
                          high=round(leave_one_out.max(), 5), differences=sorted(delta.round(5).tolist()),
                          refs=[13, 14, 15])
            # No donor keys or cell barcodes leave the analysis. Position is local to this view.
            record["rawPairs"] = [[int(t.loc[j, key]) for t in (before, after) for key in ("cells", gene, "library")]
                                  for j in delta.sort_values().index]
            for s, frame in [("control", before), ("stimulated", after)]:
                subset = pop[(pop.ind.isin(both)) & (pop.stim == ("ctrl" if s == "control" else "stim"))]
                record[s] = dict(n=int(frame.cells.sum()), library=int(frame.library.sum()),
                                 count=int(frame[gene].sum()), detected=int((subset[gene] > 0).sum()))
            rows.append(record)
    attrition = []
    for (person, label), sub in cells.dropna(subset=["ind"]).groupby(["ind", "stim"]):
        singlet = sub.multiplets == "singlet"
        attrition.append([label, len(sub), int(singlet.sum()), int((singlet & sub.cell.notna()).sum())])
    programs, folds = paired_programs(kept, panels, members)
    return dict(flow=stages, results=rows, programs=programs, folds=folds,
                attrition=sorted(attrition), refs=[13, 14, 15, 44, 45, 90])


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("files", type=Path, help="Folder containing the inputs listed in inputs.csv")
    cli.add_argument("out", type=Path, help="Folder for the derived data")
    args = cli.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    for fun in [p53, decay, binding, sustained, erythroid, interferon]:
        records = fun(args.files)
        (args.out / (fun.__name__ + ".json")).write_text(json.dumps(records, indent=2, allow_nan=False) + "\n")
