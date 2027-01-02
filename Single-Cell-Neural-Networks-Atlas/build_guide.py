"""Render a self-contained, linked A4 guide from the reader's analytic records."""
from io import BytesIO
from pathlib import Path
from statistics import mean
from examples.compare import contributions
from examples.likelihood import results as count_cases

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from build import META
from export import ROOT, load

W,H = A4
X = 42
R = W - X
SPAN = R - X
INK, SEA, RUST, GRAY, NAVY = "#16363a", "#046d5b", "#9f401f", "#445f61", "#435f87"
HAIR, MIST, SAND, PAPER = "#c6d6ce", "#eaf3ed", "#f9eee1", "#fcfbf6"
NAMES = {"pca":"PCA","scvi":"scVI","scanvi":"scANVI","majority":"Majority",
         "mean":"Mean","ridge":"Ridge","total":"totalVI"}
METHODS = ("pca","scvi","scanvi")
PANEL = ("mean","ridge","total")
OUTPUT = ROOT/META["resources"]["guide"]


def fonts():
    for tag,mac,linux in (("S","Arial","Sans-Regular"),("B","Arial Bold","Sans-Bold"),
                          ("G","Georgia","Serif-Regular"),("M","Courier New","Mono-Regular")):
        font = Path("/System/Library/Fonts/Supplemental") / (mac+".ttf")
        if not font.is_file():
            font=Path("/usr/share/fonts/truetype/liberation2") / ("Liberation"+linux+".ttf")
        pdfmetrics.registerFont(TTFont(tag,str(font)))


def plain(value):
    return str(value).replace("σ ⊙ ε","elementwise product of σ and ε").replace(" "," ")


def width(s,sz,font):
    return pdfmetrics.stringWidth(plain(s),font,sz)


def wrap(value,room,sz,font="S"):
    line = ""
    for word in plain(value).split():
        if width((line+" "+word).strip(),sz,font) <= room:
            line = (line + " " + word).strip()
            continue
        if line:
            yield line
        while width(word,sz,font)>room:
            limit = max(1,int(len(word)*room/width(word,sz,font)))
            while width(word[:limit],sz,font)>room:
                limit-=1
            yield word[:limit]
            word=word[limit:]
        line=word
    if line:
        yield line


def line(x,y,content,sz=11,font="S",color=INK,room=None,align=0,href=""):
    s=plain(content)
    if room is not None:
        while sz>8.2 and width(s,sz,font)>room:
            sz-=.15
    w=width(s,sz,font)
    x-=w*align
    if x<X-.6 or x+w>R+.6 or y>H-20 or y<17 or room is not None and w>room+.2:
        raise ValueError(("bounds",c.getPageNumber(),x,y,w,sz,room,s))
    missing = {ch for ch in s if ord(ch) not in pdfmetrics.getFont(font).face.charWidths}
    if missing:
        raise ValueError(("glyph",missing,font,s))
    c.setFont(font,sz)
    c.setFillColor(HexColor(color))
    c.drawString(x,H-y,s)
    if href:
        box=(x,H-y-2.5,x+w,H-y+sz)
        if href.startswith("https://"):
            c.linkURL(href,box,relative=0,thickness=0)
        else:
            c.linkRect("",href,box,relative=0,thickness=0)
    return w


def block(y,value,sz=11.3,lead=16.3,font="S",color=INK,x=X,room=SPAN,href=""):
    for part in wrap(value,room,sz,font):
        line(x,y,part,sz,font,color,room,href=href)
        y+=lead
    return y


def rule(y,left=X,right=R,color=HAIR):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(.6)
    c.line(left,H-y,right,H-y)


def box(x,y,w,h,col=MIST):
    c.setFillColor(HexColor(col))
    c.rect(x,H-y-h,w,h,stroke=0,fill=1)


def heading(y,s):
    return block(y+10,s,16.8,20,"G")+6


def callout(y,s,body,tone=SEA):
    lines=list(wrap(body,SPAN-28,10.7))
    h=36+len(lines)*14.5
    box(X,y,SPAN,h,MIST if tone==SEA else SAND)
    box(X,y,2,h,tone)
    line(X+14,y+18,s,10.3,"B",tone)
    block(y+35,body,10.7,14.5,x=X+14,room=SPAN-28)
    return y+h+17


def table(y,heads,rows,weights,step=21,sz=10.3):
    widths=[v/sum(weights)*SPAN for v in weights]
    box(X,y,SPAN,step,MIST)
    for i,row in enumerate([heads]+list(rows)):
        x=X
        for j,(v,w) in enumerate(zip(row,widths,strict=True)):
            line(x+7 if not j else x+w-7,y+(step+sz*.72)/2,v,sz if i else min(sz,9.5),
                 "S" if j and i else "B",INK if i else SEA,w-14,1 if j else 0)
            x+=w
        y+=step
        rule(y)
    return y+20


def page(key,section,title,sub="",*,size=26,level=0):
    pages[key]=c.getPageNumber()
    c.bookmarkPage(key)
    c.addOutlineEntry(title,key,level=level,closed=True)
    line(X,32,"SINGLE-CELL NETWORKS",9.2,"B",SEA,href="cover")
    line(R,32,section.upper().replace("SCVI-TOOLS","scvi-tools").replace("SCVI","scVI"),9,"B",GRAY,310,1)
    rule(43)
    y=block(81,title,size,size*1.14,"G")+1
    if sub:
        y=block(y,sub,12.25,16.5,"S",GRAY)+7
    return y+4


def finish(y):
    if y>794:
        raise ValueError(("page overflow",c.getPageNumber(),y))
    rule(H-47)
    line(X,H-28,"Benjamin Lewis  ·  Methods review  ·  Evidence through 31 Dec 2026",8.65,"S",GRAY)
    line(R-38,H-28,"Contents",9,"B",SEA,align=1,href="index")
    line(R,H-28,c.getPageNumber(),10,"B",INK,align=1)
    c.showPage()


def cites(y,keys):
    return records(y,[src[k] for k in keys],mini=True)


def records(y,rows,mini=False):
    y=max(y+4,0)
    rule(y)
    line(X,y+16,"LINKED SOURCES AND LOCATIONS",8.75,"B",SEA)
    y+=32
    for i,r in enumerate(rows,1):
        label=f"{i:02d}"
        line(X,y,label,8.3,"B",RUST)
        text=r["title"]+"  ·  "+r["locator"]
        if not mini:
            text+="  ·  "+r["status"]
        y=block(y,text,8.9 if mini else 8.65,11.15,"S",SEA,X+20,SPAN-20,r["url"])+3.7
    return y


def get(key,kind="donor"):
    return [r for r in results["metrics"] if r["kind"]==kind and r["method"]==key]


def value(key,col="f1",kind="donor"):
    return mean(r[col] for r in get(key,kind))


def contrast(a,b):
    return next(r for r in results["contrasts"] if (r["first"],r["second"])==(a,b))


def marker(key,tag=None):
    return mean(r[key] for r in results["markers"] if tag in (None,r["marker"]))


def cover():
    page("cover","Python   /   Computational biology","Neural networks for single-cell analysis",size=26.8)
    line(X,113,"Benjamin Lewis",13,"B",INK)
    line(R,113,"Methods review  ·  scvi-tools 1.5.3",11,"S",GRAY,align=1)
    y=block(159,"The same RNA counts can support a label, a posterior over states or a prediction for an unmeasured assay. The evidence for one target does not establish the others.",16,22,"G")
    y+=20
    rule(y)
    line(X,y+24,"BONE MARROW   /   NINE HELD-OUT DONORS",9.7,"B",RUST)
    line(X,y+54,"Agreement with reference annotations",20,"G")
    line(X,y+76,"Average supported macro-F1. Each donor receives equal weight.",11,"S",GRAY)
    for k,col in zip((*METHODS,"majority"),(NAVY,SEA,RUST,"#686071")):
        y+=32 if k!="pca" else 104
        line(X,y,NAMES[k],11.5,"B")
        box(X+84,y-11,SPAN-155,13,"#e4ebe6")
        box(X+84,y-11,(SPAN-155)*value(k),13,col)
        line(R,y,f"{value(k):.4f}",11.5,"B",col,align=1)
    line(X+84,y+21,"0",9,"S",GRAY)
    line(R-71,y+21,"1",9,"S",GRAY,align=1)
    a,b=contrast("scvi","pca"),contrast("scanvi","pca")
    y=block(y+50,f"With the same logistic classifier, changing from PCA to scVI altered mean macro-F1 by {a['mean']:+.4f}. scVI scored higher for {a['wins']} of {a['n']} donors. With label supervision inside the model, scANVI scored {b['mean']:+.4f} relative to PCA.",12,17)+13
    y=callout(y,"What was held out",f"New analysis of {cohort['draw']:,} sampled cells in GSE194122. Each test donor contributed 1,536 cells. No cells from that donor entered feature selection, fitting or calibration. The reference is the deposited annotation. Another assay or cohort would require separate validation.")
    y=block(y,"The review covers 32 model guides and 34 Python classes. Only scVI, scANVI and totalVI were fitted here. The other entries distinguish evidence from primary studies, implementations and comparisons.",11,15.5)+16
    rule(y)
    for j,(text,key) in enumerate([("Analysis design","design"),("Inside scVI","trace"),("Model index","models"),("Comparisons","comparisons")]):
        line(X+j*130,y+24,text,10.8,"B",SEA,href=key)
    block(y+50,"Source dataset  ·  Open Problems consortium, GSE194122. Luecken et al., NeurIPS Datasets and Benchmarks (2021), pp. 5–7.",9.3,12,"S",GRAY,href=src["design"]["url"])
    finish(y+75)


def contents():
    y=page("index","Navigation","Contents and evidence status",
           "Green titles link to sections and sources. Page footers return to this index.")
    for key,label,why in (
        ("design","Marrow cohort","Reconciling sample, donor and assay counts"),
        ("protocol","Matched evaluation","Exposure, features, held-out units and scoring"),
        ("donors","Transfer by donor","Paired scores and donor-weighted differences"),
        ("label-coverage","Label coverage","Decomposing the difference from PCA"),
        ("sensitivity","Sensitivity","Observation law, seed, labels and split design"),
        ("calibration","Confidence and zeros","Coverage, calibration and posterior checks"),
        ("panel","Hidden proteins","Masked inference and raw count errors"),
        ("weighting","Weighting errors","How CD71 changes the pooled count result"),
        ("trace","Inside scVI","Posterior, likelihood and Python outputs"),
        ("loss","Count likelihoods","A zero, a positive count and a loss function"),
        ("implementation","Registration and fit","Layers, mappings and validation"),
        ("outputs","Python returns","Shape conventions and differential summaries"),
        ("terms","Worked calculations","Labels, paired measurements and coverage"),
        ("states","Encoder and decoder","Training, observation and predictive scales"),
        ("limits","Integration and replication","Batch mixing, transfer and donor effects"),
        ("models","32 model entries","Measurements, objectives and interpretation"),
        ("comparisons",f"{len(d['comparisons'])} comparisons","Baselines, exposure and architecture"),
        ("lung-file","Reference files","A feature join and a missing count matrix"),
        ("software","Python distributions","Imports, versions and companion packages"),
        ("constraints","Version constraints","Direct requirements that conflict with the analysis"),
        ("references","Evidence record","Source links, access and scope")):
        rule(y)
        line(X,y+14,label,10.9,"B",SEA,165,href=key)
        line(X+171,y+14,why,10.3,"S",GRAY,SPAN-212)
        line(R,y+14,pages.get(key,""),10.7,"B",SEA,align=1,href=key)
        y+=19.0
    y=heading(y+14,"Scope of the evidence")
    y=block(y,"The literature window ends 31 December 2026. This critical methods review uses the tagged scvi-tools guide as its inventory. The comparisons focus on changes in assay, target or validation unit.")+10
    y=block(y,"Searches traced aliases, methods papers, evaluations and corrections through PubMed, Europe PMC, proceedings, preprint records and tagged repositories. A parent method or a package import alone cannot establish performance for an extension.")+14
    y=callout(y,"Reproduction files","The companion tables give the full claim record, access limits, results and software versions. The Python files include small offline calculations and separate refitting scripts. Package and input checks and the original analyses date to January 2027.")
    finish(y)


def cohort_page():
    y=page("design","Original analysis   /   GSE194122","Twelve samples from nine donors",
           "One of the nine people in the paired CITE-seq matrix contributed samples at all four collection sites. A library-level split can put that individual on both sides.")
    y=table(y,["Deposited sample records","Records","Donors","Sites"],[
        ["CITE-seq RNA + antibody tags",12,9,4],["Multiome RNA",13,10,4],["Multiome accessibility",13,10,4]],[52,16,16,16])
    y=block(y,"The series summary reports 12 donors. Counting identifiers across 38 sample records yields ten people, consistent with the paper. The 11 shared site–donor pairs establish overlap only at the sample level. All analyses here use only the paired CITE-seq measurements.")+9
    y=heading(y,"Processed marrow and the evaluation sample")
    y=table(y,["Donor","Processed","Sites","Sampled","Labels in draw"],
        [[r["fold"],f"{r['cells']:,}",r["sites"],f"{r['sampled']:,}",r["labels"]] for r in cohort["flow"]]+
        [["Total",f"{cohort['cells']:,}",cohort["sites"],f"{cohort['draw']:,}",cohort["labels_in_draw"]]],
        [18,21,14,20,27],18)
    y=block(y,"Letters follow a seeded permutation. Draw 1,536 cells per person uniformly without replacement from the processed file at seed 194122. Totals count distinct sites and labels. No further biological filtering or relabeling. The new partitions replace the original competition split.")+8
    y=block(y,"The sparse count layer contains 13,953 RNA and 134 antibody features. Thirty-six names are shared across blocks. Modality and column order distinguish them. Median totals were 3,917 RNA and 1,371 ADT counts. Unique row keys link both modalities. Donors and sites match GEO.",10.7,14.6)+9
    finish(cites(y,["design","geo","samples","terms"]))


def protocol():
    y=page("protocol","Original analysis   /   Design","A matched RNA comparison",
        "The target is agreement with supplied cell-type annotations on another donor. Marker-informed annotation can use information unavailable to RNA-only classifiers.")
    y=table(y,["Partition","People","Cells","Use"],[
        ["Fitting",7,"10,752","Features, representation and classifier"],
        ["Calibration",1,"1,536","Probe, temperature and rejection"],
        ["Test",1,"1,536","One person, all their sites"]],[22,10,12,56])
    for title,desc in [
        ("Freeze the representation before transfer",
         "Take each person as test donor once. Reserve the next person in cyclic order for calibration. Rank genes by training variance of log(1 + counts per 10,000) at full RNA depth. Retain 768 in file order and recompute selected depth. PCA uses the log-normalized matrix. scVI uses the matching raw counts and observed depth. Neither sees donor or site indicators."),
        ("Match the classifier where possible",
         "Use 16 PCA coordinates or 16 scVI posterior means. Standardize on fitting cells and tune a multinomial L2 probe with C = 0.01, 0.1 or 1. Keep the first maximum calibration macro-F1. scANVI starts from the NB scVI weights and adapts with supervision. This changes the representation and the classifier together."),
        ("Keep training independent of the query",
         "Train scVI for 40 epochs and adapt scANVI for 20, with 128 hidden units and batches of 256. KL warm-up lasts ten and one epochs respectively. Freeze model state and preprocessing. No query labels, early stopping, graph built on all cells or target-domain fine-tuning enters the comparison."),
        ("Denominators define the score",
         "Exclude unsupported truths for macro-F1. For each class present in both training and test, compute 2TP / (observed + predicted) among supported truths. Average classes within a donor, then donors equally. A prediction into a training-only class costs a false negative. Accuracy includes unsupported truths.")]:
        y=heading(y+4,title)
        y=block(y,desc,10.95,15.1)+10
    finish(cites(y,["matrix","model","scanvi","predict"]))


def donors():
    d=get("pca")
    u=sum(r["unknown"] for r in d)
    cal=sum(r["cal_only"] for r in d)
    y=page("donors","Original analysis   /   Label transfer","Agreement by held-out donor",
        f"Of {cohort['draw']:,} sampled test cells, {u} lack a label represented in fitting. Of those, {cal} have a label found in calibration. The remaining {u-cal} lack a match in both sets.")
    rows=[]
    for j,t in enumerate(d):
        a,b,v=[get(k)[j]["f1"] for k in METHODS]
        rows.append([t["fold"],t["known"],t["classes"],f"{a:.4f}",f"{b:.4f}",f"{v:.4f}",f"{v-a:+.4f}"])
    rows.append(["Mean","–","–",*[f"{value(k):.4f}" for k in METHODS],f"{value('scanvi')-value('pca'):+.4f}"])
    y=table(y,["Donor","Supported","Classes","PCA","scVI","scANVI","scANVI − PCA"],rows,[12,15,13,12,12,13,23])
    y=block(y,f"Each row uses 1,536 test cells and shows supported macro-F1. The training-set majority rule averages {value('majority'):.4f} macro-F1 and {value('majority','accuracy'):.1%} all-cell accuracy. The rule predicts a single class.",10.6,14.8)+15
    y=heading(y,"Paired changes in macro-F1")
    y=table(y,["Difference","Mean","2.5th","97.5th","Wins"],
        [[NAMES[v["first"]]+" − "+NAMES[v["second"]],*[f"{v[k]:+.4f}" for k in ("mean","low","high")],f"{v['wins']} / {v['n']}"] for v in results["contrasts"][:3]],
        [36,16,16,16,16])
    y=block(y,"Percentiles use 20,000 resamples of the nine donor differences with replacement and seed 194122. The models are held fixed. The training sets overlap, and nine people provide limited resolution in the tails. The interval describes sensitivity to donor weighting.")+13
    y=callout(y,"Separating label coverage from discrimination",
        f"The {len(results['common'])} shared labels give mean F1 of {value('pca','common_f1'):.4f} for PCA, {value('scvi','common_f1'):.4f} for scVI and {value('scanvi','common_f1'):.4f} for scANVI. False positives from other supported classes still count. The scVI–PCA difference reverses here and also with the second scVI seed against unchanged PCA.",RUST)
    finish(y)


def coverage():
    labels=results["label_counts"]
    shared=len(results["common"])
    vi=contributions(labels,"scvi")
    an=contributions(labels,"scanvi")
    part=[mean(v[i] for v in comparison) for comparison in (vi,an) for i in (2,3)]
    y=page("label-coverage","Original analysis   /   Label coverage","Why the label set reverses a result",
        f"For scVI versus PCA the {shared} labels present in all nine sampled donors contribute {part[0]:+.4f} to mean macro-F1 difference. The other eligible labels contribute {part[1]:+.4f}, giving {part[0]+part[1]:+.4f} overall.",size=24)
    rows=[]
    for (donor,k,a,b),(_,_,u,v) in zip(vi,an,strict=True):
        rows.append([donor,k,*[f"{t:+.4f}" for t in (a,b,a+b,u,v,u+v)]])
    a,b,u,v=part
    rows.append(["Mean","–",*[f"{t:+.4f}" for t in (a,b,a+b,u,v,u+v)]])
    y=block(y,"Differences from PCA   /   Shared, other and total contributions",10.7,18,"B",SEA)
    y=table(y,["Donor","K","VI shared","VI other","VI sum","AN shared","AN other","AN sum"],rows,[11,6,14,14,13,15,14,13],step=19.5,sz=9.6)
    y=block(y,"VI denotes scVI and AN denotes scANVI. The rows use the first seed and all fitting labels. The sums use unrounded values. K counts labels supported in fitting and present in test truths.",10.6,14.5)+11
    d,k,a,b=next(r for r in vi if r[0]=="E")
    y=heading(y,"Two denominators for the same fitted predictions")
    y=block(y,f"For each donor, calculate the F1 difference per class. Sum these differences within each group and divide both sums by K. Donor E gives {a:+.5f} for shared labels and {b:+.5f} for other eligible labels. Their sum is {a+b:+.5f} across {k} classes.")+8
    y=block(y,f"The shared-label sensitivity instead divides the first sum by {shared} and omits the second. For donor E this multiplies the first contribution by {k}/{shared}. It retains false positives from other supported classes. The mean of these rescaled differences is {value('scvi','common_f1')-value('pca','common_f1'):+.4f}.")+13
    gap=max((r for r in labels if not r["supported"] and r["method"]=="pca"),key=lambda r:r["n"])
    small=sum(r["method"]=="pca" and r["supported"] and r["n"]<=2 for r in labels)
    y=callout(y,"Support depends on sampling",f"Donor {gap['fold']} has {gap['n']} cells labeled {gap['label']} with no fitting example. They count against accuracy and fall outside both F1 calculations. Across donors, {small} eligible donor–label pairs have just one or two test cells. Absence in the sample cannot establish absence in tissue.",RUST)
    finish(y)


def sensitivity():
    y=page("sensitivity","Original analysis   /   Sensitivity","What the comparison holds fixed",
        "A donor split tests transfer within this collection. A random cell split also rewards the ability to interpolate among people already represented in training.")
    rows=[]
    for kind,label in (("donor","Held-out person"),("cell","Random cells"),("site","Held-out site")):
        rows.append([label,len(get("pca",kind)),*[f"{value(k,kind=kind):.4f}" for k in METHODS]])
    y=table(y,["Mean macro-F1","Splits","PCA","scVI","scANVI"],rows,[35,16,16,16,17])
    y=block(y,"Cell blocks keep the donor design’s partition sizes. Each site split withholds all cells at a site and removes the other samples of its donors from the reference. One remaining donor is used for calibration. Each site has equal weight. Donor G sends distinct cells to all four site tests, making them dependent.")+12
    y=heading(y,"Alternative fits on the same donor rotations")
    rows=[]
    for k,ref,name in (("scviz","scvi","scVI · ZINB"),("scvi2","scvi","scVI · second seed"),
            ("scanvi2","scanvi","scANVI · second seed"),("pca25","pca","PCA · quarter labels"),
            ("scvi25","scvi","scVI · quarter labels"),("scanvi25","scanvi","scANVI · quarter labels")):
        r=contrast(k,ref)
        rows.append([name,f"{value(k):.4f}",f"{r['mean']:+.4f}",f"{r['wins']}/{r['n']}",f"{value(k,'accuracy'):.2%}"])
    y=table(y,["Change","F1","Mean Δ","Wins","Accuracy"],rows,[40,13,16,12,19])
    y=block(y,"Differences pair the alternative with its own full-label, original-seed comparator. ZINB adds an extra-zero probability to the scVI observation law. The seed sensitivity uses 194123 in place of 194122. Two seeds give little information about training variability.")+10
    y=block(y,"The quarter-label analysis selects about one quarter of fitting cells in each class, always retaining at least one. Calibration labels remain available. This favorable design assumes that the taxonomy is already known.")+16
    y=callout(y,"Exposure matters","Using a fixed reference with a frozen classifier tests a different deployment from adapting the model to query cells. Model weights were checked before and after inference. The external transfer comparisons distinguish these settings.")
    finish(y)


def calibration():
    y=page("calibration","Original analysis   /   Uncertainty","Confidence is a separate outcome",
           "Maximal class probabilities are temperature-scaled on a separate donor. Fit temperature by supported log loss over 0.5, 0.75, 1, 1.5, 2 and 3.")
    rows=[]
    for k in METHODS:
        cells=get(k)
        n=sum(r["known"] for r in cells)
        u=sum(r["unknown"] for r in cells)
        rows.append([NAMES[k],f"{value(k,'ece'):.4f}",f"{value(k,'reject_f1'):.4f}",
              f"{sum(r['missed'] for r in cells):,} / {n:,}",f"{sum(r['unknown_rejected'] for r in cells)} / {u}"])
    y=table(y,["Model","ECE","F1, reject","Rejected supported","Rejected unseen"],rows,[17,12,16,29,26])
    y=block(y,"Expected calibration error (ECE) weights the absolute mean confidence–accuracy gap in ten equal-width bins by each bin’s share of supported cells. The table averages ECE over people. Empty bins contribute zero.")+10
    y=block(y,"The secondary rejection cutoff is the empirical lower tenth percentile of supported calibration confidence. On test, a rejected supported cell costs a miss. The rejection columns count cells pooled across donors. Donor E contributes 45 of the 55 unsupported cells.")+15
    y=heading(y,"Testing sparsity conditional on observed RNA")
    rows=[]
    for q in ("Q1","Q2","Q3","Q4"):
        def avg(law,metric):
            return mean(r[metric] for r in results["checks"] if r["stratum"]=="depth" and r["likelihood"]==law and r["level"]==q)
        rows.append([q,f"{avg('nb','observed'):.2%}",f"{avg('nb','predicted'):.2%}",f"{avg('zinb','predicted'):.2%}"])
    y=table(y,["Depth quartile","Observed zeros","NB draw","ZINB draw"],rows,[27,25,23,25])
    y=block(y,"Each quartile contains 384 test cells per person, ranked by their selected-gene count depth. Q1 is shallowest. Each model receives the measured RNA and depth before drawing one new count vector per cell. The result estimates a conditional reconstruction property.")+12
    y=callout(y,"What the zero fraction misses","A correct zero fraction can coexist with poor positive-count calibration, incorrect correlations or loss of uncommon states. The supplied tables stratify the check by site and cell label where a stratum contains at least 20 sampled cells in a donor.",RUST)
    finish(cites(y,["posterior","predict"]))


def panel():
    tags=sorted(set(r["marker"] for r in results["markers"]))
    wins=sum(marker("total",t)<marker("ridge",t) for t in tags)
    pairs=sum(r["total"]<r["ridge"] for r in results["markers"])
    y=page("panel","Original analysis   /   Paired assay","Predicting a hidden antibody panel",
        f"totalVI gave lower standardized error than ridge for {wins} of {len(tags)} markers averaged over donors. It had lower error for {pairs:,} of {len(results['markers']):,} individual donor–marker pairs.")
    rows=[[tag,*[f"{marker(k,tag):.4f}" for k in PANEL]] for tag in ("CD3","CD4","CD14","CD45RA","CD146")]
    rows.append(["All markers",*[f"{marker(k):.4f}" for k in PANEL]])
    y=table(y,["Mean scaled RMSE","Fitting mean","Ridge","totalVI"],rows,[33,25,21,21])
    y=block(y,"Ridge had lower average error for CD146, CD42b, CD49a and TCRVd2. Within each donor and marker, divide raw count RMSE by the population SD in paired fitting cells. Lower is better. Full results include each mean, SD, predicted mean and count error.")+8
    y=heading(y,"Mask before encoding")
    y=block(y,"Expose 8,064 paired training rows and hide the panel on the remaining 2,688. Encode the 1,536 test cells using only their RNA in the missing-panel batch. The calibration donor is excluded. No test antibody depth enters the model. A whole missing panel contributes no protein likelihood. A zero in an assayed protein does.")+9
    y=block(y,"Decode into the paired batch, averaging 16 posterior draws with both background and antibody efficiency included. Compare with paired means and nonnegative-clipped ridge predictions using 16 standardized RNA PCs and α = 1. totalVI uses 40 epochs with ten epochs of warm-up and adversarial batch alignment.")+12
    a=next(r for r in results["markers"] if r["marker"]=="CD14" and r["fold"]=="A")
    y=callout(y,"CD14 · donor A",f"The measured mean is {a['observed']:.3f} counts and the totalVI mean is {a['total_expected']:.3f}. Its raw RMSE is {a['total_rmse']:.4f} counts. Dividing by the reference SD of {a['ref_sd']:.4f} gives {a['total']:.4f}. Errors combine background, depth shifts and biological discordance.")
    finish(cites(y,["protein","mask","design"]))



def weighting():
    rows=results["markers"]
    without=[r for r in rows if r["marker"]!="CD71"]
    def estimate(r,k):
        return (sum(a["n"]*a[k+"_rmse"]**2 for a in r)/sum(a["n"] for a in r))**.5
    def share(k):
        total=sum(r["n"]*r[k+"_rmse"]**2 for r in rows)
        return sum(r["n"]*r[k+"_rmse"]**2 for r in rows if r["marker"]=="CD71")/total
    y=page("weighting","Post hoc analysis   /   Error weighting","CD71 changes the pooled result",
        "When one large error costs more than many small ones, averaging errors after the square root and taking the root after pooling can select different models.")
    y=table(y,["Score","Mean model","Ridge","totalVI"],[
        ["Mean scaled RMSE",*[f"{marker(k):.4f}" for k in PANEL]],
        ["Mean raw RMSE",*[f"{marker(k+'_rmse'):.3f}" for k in PANEL]],
        ["Pooled raw RMSE",*[f"{estimate(rows,k):.3f}" for k in PANEL]],
        ["Pooled without CD71",*[f"{estimate(without,k):.3f}" for k in PANEL]],
        ["Share of SSE from CD71",*[f"{share(k):.1%}" for k in PANEL]]],[41,21,19,19],24)
    y=block(y,"The first row divides each donor–marker RMSE by its own paired training standard deviation. The next three rows are in counts. The final row is the fraction of pooled squared error attributable to one antibody. The same fitted outputs underlie all five rows.")+15
    y=heading(y,"When a pooled count loss favors ridge")
    y=block(y,f"CD71 has the largest test mean at {marker('observed','CD71'):.1f} counts. It contributes {share('ridge'):.1%} of ridge’s sum of squared errors (SSE) and {share('total'):.1%} of totalVI’s SSE. The pooled score gives this marker much more influence than the typical donor–marker error.")+12
    y=callout(y,"Recover the pooled error from the per-marker table",
        f"Each of the {len(rows):,} rows supplies an RMSE e and a test size n. Within a row the sum of squared errors is n × e². Across {sum(r['n'] for r in rows):,} cell–marker observations, pooled RMSE = √(Σ n e² / Σ n). For ridge this is √{estimate(rows,'ridge')**2:,.2f} = {estimate(rows,'ridge'):.3f} counts after rounding.")
    y=block(y,"Omitting CD71 changes the ordering again. This is an influence check selected after inspecting the squared losses. All measured proteins remain in the original comparison. The choice of score depends on whether errors across markers should have comparable weight or costly mistakes in raw counts should dominate.")+13
    y=block(y,"The aggregate calculation is reproduced by examples/marker.py from markers.csv. It requires no cell identifiers or model libraries.",10.5,14.8,"S",GRAY)
    finish(y)


def trace():
    tr=d["runtime"]["trace"]
    y=page("trace","Architecture   /   scVI","From a measurement to a distribution",
        "This untrained forward pass uses two artificial cells, five genes, eight hidden units and two latent dimensions. The count decoder is evaluated at the posterior location.")
    coords=(X+67,(X+R)/2,R-87)
    top=y+40
    box(X,y,SPAN,203,MIST)
    for x,name in zip(coords,("Observed counts","Posterior location","Gated means")):
        line(x,y+21,name,10.4,"B",SEA,align=.5)
    for i in range(5):
        h=top+i*33
        for j in range(2):
            dest=top+33+j*66
            c.setStrokeColor(HexColor("#86a9a7"))
            c.setLineWidth(.85)
            c.bezier(coords[0]+26,H-h,coords[0]+90,H-h,coords[1]-100,H-dest,coords[1]-37,H-dest)
            c.bezier(coords[1]+37,H-dest,coords[1]+100,H-dest,coords[2]-100,H-h,coords[2]-26,H-h)
        line(coords[0]-27,h+4,"ABCDE"[i],11,"B",NAVY)
        line(coords[0]+14,h+4,int(tr["counts"][0][i]),11,"B",NAVY,align=1)
        box(coords[2]-24,h-6,tr["mu"][0][i]*22,12,"#afd4c5")
        box(coords[2]-24,h-6,tr["marginal"][0][i]*22,12,SEA)
        line(coords[2]+65,h+4,f"{tr['marginal'][0][i]:.3f}",10.7,"B",SEA,align=1)
    for j,m in enumerate(tr["location"][0]):
        h=top+33+j*66
        box(coords[1]-36,h-12,72,24,SAND)
        line(coords[1],h+4,f"z{j+1}  {m:.3f}",10,"B",RUST,align=.5)
    y=block(y+222,"Cell 1 at seed 912. Connections show dependencies only. Pale bars show negative binomial component means. Dark bars include the extra-zero gate. Values are in expected molecules.",10,14,"S",GRAY)+10
    y=table(y,["Gene","Count","Fraction ρ","Mean μ","Gate π","Inv. disp. θ","E[X | z]"],
        [[k,int(tr["counts"][0][i]),*[f"{tr[field][0][i]:.4f}" for field in ("fractions","mu","pi","theta","marginal")]] for i,k in enumerate("ABCDE")],
        [12,12,16,14,14,18,14],20)
    t=tr["marginal"][0][2]
    y=block(y,f"Gene C has no observed molecules. Given the posterior location and library total of 8, its component mean μ is approximately 8 × {tr['fractions'][0][2]:.6f}. The expected count after gating is (1 − {tr['pi'][0][2]:.4f}) × {tr['mu'][0][2]:.4f} = {t:.4f} after rounding. This value cannot establish whether a molecule went undetected.")+10
    y=block(y,"A batch of two rows maps to two 2 × 2 arrays, the posterior locations and variances. The generative call produces 2 × 5 component means. The complete illustration and version-specific imports are in runtime.json.",10.7,14.6)+10
    finish(cites(y,["encoder","decoder","model"]))


def likelihood_page():
    y=page("loss","Architecture   /   Loss","The cost of a zero",
        "A gate can change both the zero probability and the expectation. The choice of which mean to hold fixed changes the numerical comparison.")
    y=table(y,["Law","μ","π","E[X]","P(0)","P(1)","−log P(0)"],
            [[label,mu,f"{r['gate']:g}",f"{r['mean']:g}",f"{r['zero']:.5f}",f"{r['one']:.5f}",f"{r['cost']:.5f}"]
             for label,mu,r in zip(("NB","ZINB · same μ","ZINB · same E[X]"),("4","4","16/3"),count_cases())],
             [26,10,10,11,14,14,15])
    y=block(y,"With inverse dispersion θ = 2, Var(X) = μ + μ²/θ = 12 at μ = 4 for the NB component. Its zero probability is [θ/(θ + μ)] raised to θ, or (2/6)² = 1/9. Adding a gate π = 1/4 gives P(0) = 1/4 + (3/4)(1/9) = 1/3. All positive counts now cost an extra −log(3/4) = 0.28768 nats.")+10
    y=block(y,"Keep the marginal mean at 4 instead. The component mean becomes 4 / (3/4) = 16/3. Then P(0) = 1/4 + (3/4)(3/11)² = 37/121. For one positive count multiply the component zero mass by θμ/(θ + μ), then multiply by the open-gate probability of 3/4.")+12
    y=heading(y,"Minimizing the per-cell loss")
    y=callout(y,"Observed RNA depth L, latent state z, measured covariates c",
        "Loss = E under q(z | x) of [−Σ over genes log p(xg | z, L, c)] + β KL[q(z | x) ‖ p(z)]. Sum across genes before adding the cell’s divergence penalty. At β = 1 this is the negative evidence lower bound.")
    y=block(y,"For q = N(1, 1) and p = N(0, 1), KL = (1² + 1 − 1 − log 1)/2 = 0.5 nats. At one sampled state the displayed zero and penalty subtotal is log 9 + 0.5 for NB or log 3 + 0.5 for the same-μ mixture. Other genes and the expectation over states are still required. Warm-up changes β. A latent library adds a library divergence term.")+8
    y=heading(y,"Absence, depth and a measured zero")
    y=block(y,"With binomial probability 0.2, zero methylated reads at zero coverage contribute a likelihood of one. At 20 reads they contribute 0.8 raised to 20, about 0.01153. A missing panel instead excludes the measurement term. Technical droplet controls and heterogeneous cell populations differ in their expected sparsity.")+10
    finish(cites(y,["loss","zero","count","corr"]))


def note_page(key,title,sub,topics,refs):
    y=page(key,"Architecture   /   Interpretation",title,sub)
    for tag in topics:
        n=notes[tag]
        y=heading(y+1,n["title"])
        y=block(y,n["body"],10.8,14.65)+5
        y=block(y,n["detail"],10.8,14.65)+13
    finish(cites(y,refs))



def outputs():
    y=page("outputs","Architecture   /   Python","Fitted quantities and aggregation",
        "N cells, G features, d latent coordinates, K classes and S > 1 draws. Shapes assume all features and cells are retained. Unit library size is the normalized-expression default.")
    y=table(y,["Method","Typical shape","Quantity"],
        [["get_latent_representation","N × d","State means for Gaussian q"],
         ["get_normalized_expression","N × G","Fractions, default one draw"],
         ["Same, return_mean=False","S × N × G","Retained draws"],
         ["posterior_predictive_sample","N × G × S","Counts, last axis drops for S = 1"],
         ["scANVI.predict(soft=True)","N × K","Fitted classes only"],
         ["differential_expression","Genes by contrast","Posterior summaries"]],[41,22,37],21.5,10.2)
    y=block(y,"A standard marrow fitting batch contains up to 256 × 768 input counts. Each row gives one log library size, 16 Gaussian locations and 16 variances. The decoder operates at each cell’s registered depth. The sampling axis differs between expression and count methods.")+8
    for tag in ("diff","mlx"):
        n=notes[tag]
        y=heading(y,n["title"])
        y=block(y,n["body"]+" "+n["detail"],10.6,14.6)+8
    finish(cites(y,["latent","normalize","posterior","de","diff","mlx"]))


def component_examples():
    for part,title in enumerate(("Labels, background and paired axes","Detection, depth and coverage")):
        y=page("terms" if not part else "coverage","Worked calculations   /   1.5.3",title,
               "The numbers isolate selected terms. These are illustrations and synthetic component checks. Each linked model entry contains the underlying code and evidence.")
        for calc in d["calculations"][3*part:3*part+3]:
            m=next(r for r in d["models"] if r["id"]==calc["id"])
            rule(y)
            line(X,y+21,m["name"],11.5,"B",SEA,href="m-"+m["id"])
            line(R,y+21,calc["status"],9.4,"B",RUST,align=1)
            y=heading(y+36,calc["title"])
            y=block(y,calc["body"],11.1,15.6)+6
            y=block(y,calc["detail"],11.1,15.6)+16
        finish(y)


def model_list():
    y=page("models","scvi-tools 1.5.3   /   Index","Models by assay and target",
        "The guide entries below span two Python namespaces. DestVI and Stereoscope each have two stages. All 34 class paths were imported. Only the three marked entries were fitted.")
    for i,m in enumerate(d["models"]):
        y+=2 if i==0 else 0
        gap=(SPAN-21)/2
        col=i//16
        if i==16:
            y=top
        if i==0:
            top=y
        x=X+col*(gap+21)
        dest="m-"+m["id"]
        rule(y,x,x+gap)
        line(x,y+15,m["name"],11,"B",SEA,gap-48,href=dest)
        if m["id"] in ("scvi","scanvi","totalvi"):
            line(x+gap-28,y+15,"Fit",8.7,"B",RUST,align=1)
        line(x+gap,y+15,pages.get(dest,""),9.5,"B",GRAY,align=1,href=dest)
        line(x,y+29,m["category"]+"  ·  "+m["classes"][0].split(".")[-1],8.85,"S",GRAY,gap)
        y+=38
    finish(y)


def profile(m,comparison=False):
    if comparison:
        key="c-"+m["id"]
        title=m["title"]
        sub="  ·  ".join(m["packages"])
        fields=[("Contrast","contrast"),("Evidence","evidence"),("Critical check","test"),
                ("Limit","limit"),("Python","python")]
        section=m["family"]
    else:
        key="m-"+m["id"]
        title=m["name"]
        sub=m["family"]+"  ·  "+m["task"]
        section=m["category"]+"   /   scvi-tools 1.5.3"
        fields=[("Measurements","inputs"),("Architecture","mechanism"),("Objective","objective"),
                ("Output","outputs"),("Limit","limitation"),("Comparison","comparison"),("Python","implementation")]
    y=page(key,section,title,sub,size=22.8 if comparison else 27,level=1)
    if not comparison:
        box(X,y-4,SPAN,28,MIST)
        line(X+10,y+14,"   ·   ".join(m["classes"]),10.6,"M",SEA,SPAN-20)
        y+=38
    # Use the available page depth, keeping the source locations beside the interpretation.
    def size_estimate(sz):
        n=sum(len(list(wrap(m[k],SPAN-99,sz))) for _,k in fields)
        links=sum(len(list(wrap(r["title"]+"  ·  "+r["locator"]+"  ·  "+r["status"],SPAN-20,8.65))) for r in m["sources"])
        return y+n*sz*1.33+len(fields)*18+36+links*11.15+len(m["sources"])*3.7
    size=11.85
    while size>9.75 and size_estimate(size)>775:
        size-=.1
    for title,k in fields:
        rule(y)
        line(X,y+17,title,10.1,"B",RUST if k in ("limit","limitation") else SEA,95)
        y=block(y+17,m[k],size,size*1.33,x=X+99,room=SPAN-99)+1
    y=records(y,m["sources"])
    line(X,781,"Comparison index" if comparison else "Model index",9.2,"B",SEA,href="comparisons" if comparison else "models")
    if y>777:
        raise ValueError(("source block",m["id"],y))
    finish(y)


def comparison_list():
    y=page("comparisons","Evidence   /   Cross-method","Architecture comparisons",
        "These studies use different tasks, exposures and benchmarks. The findings come from the cited reports. The external methods below enter through published evidence.")
    for m in d["comparisons"]:
        dest="c-"+m["id"]
        rule(y)
        line(X,y+19,m["family"],12,"B",SEA,SPAN-38,href=dest)
        line(R,y+19,pages.get(dest,""),10.4,"B",GRAY,align=1,href=dest)
        line(X,y+35,m["title"],10.7,"S",INK,SPAN,href=dest)
        y+=44
    y=block(y+11,"Published comparisons can share a test set or a pretraining corpus. When the overlap is unknown, a transfer score cannot establish performance on a previously unseen population.",10.6,15,"S",GRAY)
    finish(y)


def lung_file():
    r=d["reference"]
    n=r["features"]
    y=page("lung-file","Transfer   /   Reference file","Matching a reference feature set",
       f"The Human Lung Cell Atlas scANVI file uses {n:,} Ensembl IDs. A literal join to the {r['marrow_rna']:,} RNA feature names in the marrow deposit gives no matches. Using the gene_id field recovers {r['ensembl_matches']/n:.1%} of the reference.")
    rows=[]
    for key,label in (("symbol_matches","Marrow feature name"),("ensembl_matches","Marrow gene_id")):
        hits=r[key]
        rows.append([label,f"{hits:,}",f"{n-hits:,}",f"{hits/n:.1%}","Stop" if not hits else "Pad and reorder"])
    y=table(y,["Exact join","Matched","Missing","Coverage","Query behavior"],rows,[33,14,13,16,24])+4
    y=block(y,f"Both lists are unique within the RNA assay. Zero overlap stops query preparation in scvi-tools 1.5.3. On a synthetic row, the identifier join triggers the {r['query']['warning_threshold']:.0%} warning and inserts {r['query']['padded']} zeros to align columns. A padding zero cannot establish that a gene was silent. No alias conversion or variable gene selection was applied.")+11
    y=block(y,"This comparison concerns feature identifiers only. No weights were loaded and no marrow observations were mapped into the lung atlas. Marrow fits use 768 genes per split.")+14
    y=heading(y,"The model card and the H5AD disagree")
    y=block(y,f"Sikkema et al. report 584,444 lung cells from 107 people across 14 datasets. Card revision {r['revision'][:8]} and the companion file give {r['cells']:,} rows. The difference of 500 is unresolved. The card lists CC BY 4.0, scvi-tools 1.4.2, an NB likelihood and gene-specific dispersion.")+9
    y=block(y,f"The card reports “Data is Minified” as False but lists use_minified = true in setup. In the file, sparse X has zero stored entries, layers is empty and the minification flag is {r['minify_type']}. Two arrays in obsm hold mean and variance, each {r['cells']:,} × {r['latent']}. They cannot recover the original measured counts.")+14
    y=callout(y,"Reproducing the comparison","The evidence archive contains reference.json with the ordered feature hashes. Run analysis/audit_reference.py on the two specified H5AD files. Rights to the underlying data are separate from the model card license.")
    y=cites(y,["hlca","lungcard","lungfile","pad","minify","geo"])
    finish(y)


def software():
    items=d["packages"]
    for j in range(0,len(items),9):
        y=page("software" if not j else f"software-{j}","Python   /   Distributions",
              "Package releases and imports" if not j else "Related Python distributions",
              "PyPI file uploads checked 1 January 2027. Environment versions refer to the marrow analysis. Links lead to the inspected releases. Dataset and checkpoint terms are separate.")
        for p in items[j:j+9]:
            rule(y)
            y+=16
            line(X,y,p["name"]+" "+p["version"],10.6,"B",SEA,SPAN*.5,href=p["url"])
            line(R,y,p["entry"]+"  ·  "+p["release"],9.5,"M",INK,SPAN*.48,1)
            y=block(y+15,p["note"],10,13.3)
            line(X,y,"Python "+p["requires"]+"   /   "+p["status"]+
                 (" "+p["environment"] if p["environment"] else "")+"   /   "+p["license"],8.8,"S",SEA,SPAN,href=p["metadata"])
            y+=13
        if j+9>=len(items):
            y+=12
            y=callout(y,"Reference weights and compatibility",
                "A package release does not date the data in an older checkpoint. Record model revision, reference population, labels, feature order, rights and query access. The supplied training code uses no pretrained external reference.")
        finish(y)


def pins():
    rows=[p for p in d["packages"] if p["conflicts"]]
    runtime=d["runtime"]
    y=page("constraints","Python   /   Dependencies","Conflicts with the pinned versions",
           f"{len(rows)} of the {len(d['packages'])} releases declare at least one incompatible requirement. Links open versioned PyPI metadata. The comparison uses the recorded macOS arm64 environment without optional extras.",size=23.5)
    measured=["Python "+runtime["python"]]+[k+" "+runtime["packages"][k] for k in ("scvi-tools","torch","anndata","scanpy","numpy")]
    y=callout(y,"Versions used for the marrow analysis","   ·   ".join(measured))
    for p in rows:
        rule(y)
        line(X,y+16,p["name"]+" "+p["version"],11.1,"B",SEA,SPAN*.5,href=p["metadata"])
        version="Analysis version "+p["environment"] if p["environment"] else "Outside the analysis environment"
        line(R,y+16,version,9.4,"S",GRAY,SPAN*.48,1)
        y=block(y+33,"   ·   ".join(p["conflicts"]),9.9,14.5,"M")+7
    y=heading(y+6,"Interpreting the screen")
    y=block(y,"For example, the scGPT distribution requires scvi-tools below 1.0. Replacing the fitted version to accommodate it would change the software underlying the comparison. Use separate environments and carry across the count scale, feature identities and held-out donor assignments explicitly.")+10
    y=block(y,"This screen checks direct constraints against the six versions above. Other dependencies or binary interfaces can still fail. PyPI maturity is an uploader classification and cannot establish active maintenance.")
    finish(y)


def source_pages():
    groups=[
        ("references","Data and model inventory","design geo samples terms tag index core external"),
        ("ecosystem","Software and transfer","ecosystem release spatial hub map matrix model encoder"),
        ("decoding","Decoding, training and labels","decoder loss normalize posterior de scanvi predict protein"),
        ("network","Network and fitting code","dense configuration registration latent opt pyro diff mlx"),
        ("checks","Validation and inference","mask scib silhouette replication vae zero count corr")]
    for key,title,ids in groups:
        y=page(key,"Evidence   /   Sources",title,
            "The link on each title opens its paper, data record or implementation. Additional model-specific sources appear with the model and comparison entries.")
        for ident in ids.split():
            s=src[ident]
            rule(y)
            y=block(y+16,s["title"],10.7,13.5,"B",SEA,href=s["url"])
            y=block(y+1,s["status"]+"  ·  "+s["locator"],9.1,11.7,"S",GRAY)+2
            y=block(y,s["support"],10.15,13.35)+4
        finish(y)


def make_guide(data):
    global c,pages,d,src,cohort,notes,results
    fonts()
    d=data
    src={v["id"]:v for v in d["sources"]}
    cohort=d["cohort"]
    notes={v["id"]:v for v in d["notes"]}
    results=d["results"]
    pages={}
    # The first pass resolves the page references for the linked indexes.
    for _ in range(2):
        out=BytesIO()
        c=Canvas(out,pagesize=A4,pageCompression=1,invariant=1)
        c.setAuthor("Benjamin Lewis")
        c.setTitle(META["title"]+" · Reference guide")
        c.setSubject("Methods review · Evidence through 31 December 2026")
        c.setCreator("Benjamin Lewis")
        cover()
        contents()
        cohort_page()
        protocol()
        donors()
        coverage()
        sensitivity()
        calibration()
        panel()
        weighting()
        trace()
        likelihood_page()
        note_page("implementation","From AnnData to the optimizer",
                  "The input registry, neural module and training plan have different responsibilities. Exposing a query during any fitted step changes the comparison.",
                  ["register","settings","loop"],["registration","model","dense","configuration","opt","pyro"])
        outputs()
        component_examples()
        note_page("states","Decoder outputs and training",
                  "A posterior over states, a conditional expression estimate and a count draw have different sampling distributions.",
                  ["encoder","decoder","training"],["vae","model","decoder","loss","mask"])
        note_page("limits","Transfer, mixing and replication",
                  "A well-mixed representation can lose discrimination. Examine the sampling unit, batch structure and support before drawing biological conclusions.",
                  ["mapping","geometry","replication"],["map","scib","silhouette","de","replication"])
        model_list()
        for m in d["models"]:
            profile(m)
        comparison_list()
        for m in d["comparisons"]:
            profile(m,comparison=True)
        lung_file()
        software()
        pins()
        source_pages()
        if len(pages)!=c.getPageNumber()-1:
            raise ValueError("A reference page has a duplicate or missing navigation key")
        c.save()
    return out.getvalue()


if __name__=="__main__":
    result=make_guide(load())
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    if not OUTPUT.exists() or OUTPUT.read_bytes()!=result:
        OUTPUT.write_bytes(result)
    print(f"{len(pages)} pages · {OUTPUT.name} · {len(result):,} bytes")
