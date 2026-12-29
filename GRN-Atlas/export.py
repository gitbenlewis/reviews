"""Flatten the exact public summaries in the reader, including explicit evidence types."""


def network(d):
    groups, edges = [], []
    for g in d["oracle"]["groups"]:
        for tf, a in g["factors"].items():
            groups.append(dict(cluster=g["cluster"], cells=g["n"], median_dpt=g["time"],
                               retained_all=g["retained"], factor=tf, detected=a["detected"],
                               incoming=a["incoming"], outgoing=a["outgoing"], positive=a["positive"],
                               prior_targets=d["oracle"]["possible"][tf]))
            for t in a["targets"]:
                edges.append(dict(cluster=g["cluster"], source=tf, target=t["gene"], coefficient=t["weight"],
                                  rank=t["rank"], prior_regions=t["regions"], extra_prior=int(t["extra"]),
                                  relation="fitted coefficient", refs=d["oracle"]["refs"]))
    return groups, edges


def projection(d):
    sim = d["simulation"]
    rows = []
    for trial in sim["runs"]:
        for pos, est in zip(sim["grid"], trial["vectors"], strict=True):
            idx, x, y, pseudotime, gx, gy = pos
            dx, dy, cx, cy, score, control = est
            rows.append(dict(factor=sim["tf"], cap=trial["cap"], steps=trial["steps"], position=int(idx),
                             x=x, y=y, order_fit=pseudotime, gx=gx, gy=gy, dx=dx, dy=dy, control_x=cx,
                             control_y=cy, score=score, control_score=control, refs=sim["refs"]))
    return rows


def shared_ranking(d):
    return [dict(source=a, target=b, CellOracle=u, SCENICplus=v, binding=i, perturbation=j, joint=k)
            for a, b, u, v, i, j, k in d["benchmark"]["paired"]]


def bulk_pairs(d):
    z = d["bulk"]
    genes = [r["symbol"] for r in z["panel"]]
    return [dict(gene=a, partner=b, r=z["corr"][i][j], cross=z["cross"][i][j],
                 ss_gene=z["cross"][i][i], ss_partner=z["cross"][j][j],
                 overlap=z["overlap"][i][j], together=z["stability"][i][j])
            for i, a in enumerate(genes) for j, b in enumerate(genes) if a != b]


def pairs(d):
    rows = []
    for a in d["interferon"]["results"]:
        for i, row in enumerate(a["rawPairs"]):
            nc, gc, lc, ns, gs, ls = row
            rows.append(dict(group=a["group"], gene=a["gene"], rank=i+1, control_cells=nc,
                             control_gene=gc, control_library=lc, stim_cells=ns, stim_gene=gs,
                             stim_library=ls, change=a["differences"][i]))
    return rows


def trees(d):
    return [dict(target=target, source=tf, importance=score) for target, factors in d["bulk"]["scores"].items()
            for tf, score in factors.items()]


def exercise_inputs(d):
    pop = "CD14+ Monocytes"
    assay = d["interferon"]
    p = next(r for r in assay["programs"] if r["group"] == pop and r["factor"] == "STAT1")
    f = next(r for r in assay["folds"] if r["group"] == pop)
    return {
        "observations": d["evidence"],
        "circuit": d["edges"],
        "decay": d["decay"],
        "timecourse": [r for r in d["p53"] if r["gene"] == "CDKN1A"],
        "stages": [r for r in d["erythroid"] if r["gene"] == "BCL11A"],
        "gene_pairs": bulk_pairs(d),
        "predictors": [r for r in trees(d) if r["target"] == "ISG15"],
        "donor_pairs": [r for r in pairs(d) if r["gene"] == "ISG15" and r["group"] == pop],
        "target_coverage": [dict(factor=p["factor"], group=pop, eligible=p["total"], mapped=p["mapped"],
                                 union_size=f["used"], intersection_size=f["common"])],
        "shared": shared_ranking(d),
        "released_edges": network(d)[1],
        "vectors": [r for r in projection(d) if r["cap"] == 10000 and r["steps"] == 3],
    }


def tables(d):
    files = {k: d[k] for k in ("sources", "datasets", "runs", "methods", "nodes", "edges", "evidence",
                              "p53", "decay", "binding", "sustained", "erythroid", "glossary", "workflows", "walkthrough")}
    files["released_groups"], files["released_edges"] = network(d)
    files["map_bins"] = [dict(cluster=g["cluster"], x=x, y=y, cells=n)
                         for g in d["oracle"]["groups"] for x, y, n in g["bins"]]
    sim = d["simulation"]
    files["refit_edges"] = [dict(cap=cap, cluster=g["cluster"], retained_all=g["retained"],
                                  source=sim["tf"], target=row["gene"], coefficient=row["weight"],
                                  rank=row["rank"], relation="local fitted coefficient", refs=sim["refs"])
                            for cap, groups in sim["networks"].items() for g in groups for row in g["targets"]]
    files["projections"] = projection(d)
    z = d["bulk"]
    files.update(gene_pairs=bulk_pairs(d), bulk_genes=z["panel"], predictors=trees(d),
                 bulk_programs=z["programs"], bulk_structure=z["diagnostics"]["groups"])
    assay = d["interferon"]
    files.update(donor_pairs=pairs(d), programs=assay["programs"], selection=assay["folds"],
                 cell_flow=[assay["flow"]])
    files["retention"] = [dict(condition=c, input=n, singlets=s, labeled=l) for c, n, s, l in assay["attrition"]]
    files["populations"] = [dict(group=r["group"], gene=r["gene"], pairs=r["pairs"], mean=r["meanChange"],
                                 positive=r["positive"], low=r["low"], high=r["high"], condition=key, **r[key])
                            for r in assay["results"] for key in ("control", "stimulated")]
    b = d["benchmark"]
    files["shared"] = shared_ranking(d)
    files["rankings"], files["first100"] = [], []
    for method, obj in b["methods"].items():
        for pool in ("full", "shared"):
            m = obj[pool]
            for i, label in enumerate(("binding", "perturbation", "joint")):
                files["rankings"].append(dict(method=method, pool=pool, rows=obj["rows"], loops=obj["loops"],
                                              duplicates=obj["duplicates"], eligible=m["n"], reference=label,
                                              reference_size=b["referenceSizes"][i], hits=m["hits"][i],
                                              ap=m["ap"][i], refs=b["refs"]))
            for j, (tf, tg, score, x, y, xy) in enumerate(m["head"], 1):
                files["first100"].append(dict(method=method, pool=pool, rank=j, source=tf, target=tg,
                                               weight=score, binding=x, perturbation=y, joint=xy))
    return files
