"""Draw the communication field guide from the same reviewed data as the reader."""
import math
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from build import load, ROOT

W, H = A4
L, R = 42, W - 42
SPAN = R - L
INK, TEAL, VIOLET, RUST = "#143637", "#086C64", "#614785", "#AC4620"
GRAY, LINE, MINT, SAND, PLUM = "#446061", "#CDDBD4", "#E6F2EB", "#FCF0E5", "#EEE8F4"
BASE = "https://gitbenlewis.github.io/reviews/Single-Cell-Communication-Atlas/"
OUT = ROOT / "output/pdf/Communication-reference-guide.pdf"


def fonts():
    for name, mac, linux in (("Sans", "Arial", "Sans-Regular"), ("Bold", "Arial Bold", "Sans-Bold"),
                             ("Serif", "Georgia", "Serif-Regular"), ("Italic", "Georgia Italic", "Serif-Italic")):
        path = Path("/System/Library/Fonts/Supplemental") / f"{mac}.ttf"
        if not path.exists():
            path = Path("/usr/share/fonts/truetype/liberation2") / f"Liberation{linux}.ttf"
        pdfmetrics.registerFont(TTFont(name, str(path)))


def clean(s):
    return str(s).translate(str.maketrans({"₂": "2", "₁": "1", "ᵢ": "i", "ⱼ": "j", "‑": "-", "→": " → ",
                                         " ": " ", " ": " ", "⁻": "-", "⁺": "+", "⁴": "^4"})).strip()


def length(s, size, font):
    return pdfmetrics.stringWidth(s, font, size)


def wrap(s, span, size, font):
    lines = []
    for word in clean(s).split():
        if lines and length(lines[-1] + " " + word, size, font) <= span:
            lines[-1] += " " + word
        else:
            lines.append(word)
    return lines


def text(x, y, s, size=11, font="Sans", color=INK, span=None, align=0):
    s = clean(s)
    if span:
        while length(s, size, font) > span and size > 8.25:
            size -= .25
    width = length(s, size, font)
    x -= align * width
    if x < 0 or x + width > W or y < size*.6 or y > H - 5 or (span and width > span + .2):
        raise ValueError((c.getPageNumber(), s, round(x), round(y), span, round(width)))
    missing = {ch for ch in s if ord(ch) not in pdfmetrics.getFont(font).face.charWidths}
    if missing:
        raise ValueError((font, s, missing))
    c.setFont(font, size)
    c.setFillColor(HexColor(color))
    c.drawString(x, H - y, s)
    return width


def para(x, y, s, span=SPAN, size=11.25, lead=16.5, font="Sans", color=INK):
    for line in wrap(s, span, size, font):
        text(x, y, line, size, font, color, span)
        y += lead
    return y


def box(x, y, w, h, color, radius=0):
    c.setFillColor(HexColor(color))
    c.roundRect(x, H-y-h, w, h, radius, stroke=0, fill=1)


def dot(x, y, r, color):
    c.setFillColor(HexColor(color))
    c.circle(x, H-y, r, stroke=0, fill=1)


def line(x, y, x2, y2, color=LINE, width=.7):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(width)
    c.line(x, H-y, x2, H-y2)


def link(x, y, w, h, target):
    area = x, H-y-h, x+w, H-y
    if target.startswith("https:"):
        c.linkURL(target, area, relative=0, thickness=0)
    else:
        c.linkRect("", target, area, relative=0, thickness=0)


def begin(key, tag, title, description, route=""):
    c.bookmarkPage(key)
    c.addOutlineEntry(title, key)
    text(L, 38, "SINGLE-CELL COMMUNICATION     /     FIELD GUIDE", 9, "Bold", TEAL)
    text(R, 38, "Contents", 10, "Bold", TEAL, align=1)
    link(R-55, 23, 55, 20, "contents")
    line(L, 51, R, 51)
    text(L, 82, tag.upper(), 10.2, "Bold", RUST, SPAN)
    text(L, 121, title, 28.5, "Serif", INK, SPAN)
    start = para(L, 150, description, size=12.5, lead=18, color=GRAY)
    line(L, 787, R, 787)
    text(L, 807, "Online atlas" if not route else "Online chapter", 9.5, "Bold", TEAL)
    link(L, 789, 90, 23, BASE + route)
    text(R, 807, f"{c.getPageNumber():02d}", 10, "Bold", INK, align=1)
    return start + 10


def end(y, refs=()):
    if y > (753 if refs else 783):
        raise ValueError(("Page needs more space", c.getPageNumber(), y))
    if refs:
        text(L, 770, "Sources", 9.5, "Bold", GRAY)
        x = L + 49
        for i in refs:
            w = text(x, 770, f"[{i}]", 9.5, "Bold", TEAL)
            link(x, 758, w, 16, f"ref{i}")
            x += w + 9
    c.showPage()


def section(y, heading, body):
    text(L, y+10, heading, 16, "Serif", TEAL, SPAN)
    return para(L, y+31, body) + 6


def note(y, label, body, warm=False):
    color = RUST if warm else TEAL
    h = len(wrap(body, SPAN-36, 11.25, "Sans"))*16.5 + 49
    box(L, y, SPAN, h, SAND if warm else MINT, 9)
    text(L+18, y+23, label, 10.5, "Bold", color, SPAN-36)
    para(L+18, y+44, body, SPAN-36)
    return y + h + 10


def grid(y, head, rows, widths, height=29, size=10.6):
    widths = [w * SPAN / sum(widths) for w in widths]
    for j, row in enumerate([head, *rows]):
        if j == 0 or j % 2 == 0:
            box(L, y, SPAN, height, MINT if not j else "#F4F6F3")
        x = L
        for i, (s, width) in enumerate(zip(row, widths, strict=True)):
            text(x+7, y+height/2+3.7, s, 9.7 if not j else size, "Bold" if not j or not i else "Sans",
                 TEAL if not j else INK, width-14)
            x += width
        y += height
    line(L, y, R, y)
    return y+16


def cover():
    c.bookmarkPage("cover")
    c.addOutlineEntry("Single-cell communication analysis", "cover")
    box(0, 0, W, H, "#F8F8F1")
    text(L, 59, "SYSTEMS BIOLOGY      /      ILLUSTRATED FIELD GUIDE", 10, "Bold", TEAL)
    line(L, 77, R, 77)
    text(L, 148, "Single-cell", 45, "Serif")
    text(L, 206, "communication", 50, "Italic", TEAL)
    text(L, 258, "analysis", 45, "Serif")
    text(L, 289, "Benjamin Lewis    /    Selected methods review", 11, "Bold", TEAL)
    para(L, 320, "TGFB2 ranked first among 212 ligands for a tumor cell response. On the same cells, CellChat retained one of four receptor assemblies with a 10% trimmed mean and none with a trimean.",
         span=481, size=13.3, lead=19)
    # An illustrative membrane cross-section, separate from the measured examples.
    c.saveState()
    path = c.beginPath()
    path.roundRect(L, H-655, SPAN, 260, 18)
    c.clipPath(path, stroke=0, fill=0)
    box(L, 395, SPAN, 260, "#EFF2E9")
    for x, fill, tint, edge, direction in ((42, "#ABDCCB", "#D9F1E7", TEAL, 1),
                                             (553, "#CDBEE4", "#EFE9F9", VIOLET, -1)):
        for k in range(3):
            dot(x, 525, 180-k*5, [edge, tint, fill][k])
        for r in range(15):
            for j in range(7):
                a = (j-3)*.17 + .03*math.sin(r)
                rad = r*10 + 17
                dot(x+direction*math.cos(a)*rad, 525+math.sin(a)*rad, 1.45 if r%3 else 2, tint)
        dot(x+direction*37, 525, 66, tint)
        dot(x+direction*37, 525, 63, edge)
        dot(x+direction*48, 516, 18, fill)
        for j in range(20):
            dot(x+direction*37+44*math.cos(j*math.pi/10), 525+44*math.sin(j*math.pi/10), 1.6, tint)
    for x, y in ((248,521), (282,490), (293,545), (330,523)):
        for a in (0, 2.094, 4.188):
            dot(x+math.cos(a)*4.6, y+math.sin(a)*4.6, 6, "#DC6D38")
    for y, col in ((514, VIOLET), (534, "#46296B")):
        line(351, y, 401, y, col, 7)
        for sign in (-1, 1):
            line(354, y, 344, y+sign*7, col, 6)
    for i in range(6):
        dot(409+i*7, 525+i*3, 1.9, VIOLET)
    for x, s, col in ((120,"FIBROBLAST",TEAL),(295,"LIGAND",RUST),(477,"TUMOR CELL",VIOLET)):
        text(x, 624, s, 10, "Bold", col, align=.5)
    c.restoreState()
    text(L, 685, "A possible route in head and neck tumors", 17.5, "Serif")
    para(L, 710, "404 cancer-associated fibroblasts and 1,388 malignant cells from ten tumor labels. Only ACVR1 + TGFBR1 + TGFBR2 passed the unadjusted cutoff. Neither that score nor NicheNet’s ligand rank proves receptor assembly.", size=10.6, lead=14, color=GRAY)
    text(L, 767, "Matched data · GSE103322", 9.6, "Bold", TEAL)
    link(L, 751, 160, 19, "https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE103322")
    text(R, 767, "Two models on the same cells    /    E", 9.6, "Bold", TEAL, align=1)
    link(R-215, 751, 215, 19, "compare")
    line(L, 776, R, 776)
    text(L, 801, "Contents", 9, "Bold", TEAL)
    link(L, 781, 57, 26, "contents")
    text(L+66, 801, "Scientific reviews", 9, "Bold", TEAL)
    link(L+66, 781, 91, 26, "https://gitbenlewis.github.io/reviews/")
    text(L+171, 801, "Methods & sources", 9, "Bold", TEAL)
    link(L+171, 781, 100, 26, "https://gitbenlewis.github.io/reviews/#methodology")
    text(R, 801, "Evidence through 29 Dec 2026", 9, "Bold", GRAY, align=1)
    c.showPage()


def contents():
    y = begin("contents", "", "Contents", "")
    rows = [
        ("A", "expression", "Detection", "Ligand and receptor transcripts"),
        ("B", "receptors", "Complexes", "Subunits and receptor assemblies"),
        ("C", "cellchat", "CellChat", "Build and audit a skin network"),
        ("D", "nichenet", "NicheNet", "Prioritize ligands for a tumor program"),
        ("E", "compare", "Matched cells", "Separate a route from a response"),
        ("F", "pairs", "Paired samples", "Count participants, then model the difference"),
        ("F", "multi", "MultiNicheNet", "Inspect a custom four-group analysis"),
        ("G", "space", "Spatial support", "Compare one and two spot spacings"),
        ("H", "validation", "Validation", "TGF-β isoforms in the SCC9 experiment"),
        ("+", "methods", "Methods", "Methods and measurement units"),
        ("+", "glossary", "Glossary", "Look up technical terms"),
        ("+", "examples", "Worked examples", "Cells, receptor detection and network scores"),
        ("+", "examples3", "Comparisons", "Gene backgrounds and study design"),
        ("+", "sources", "References", "Follow a result to the public source")]
    for code, target, name, hint in rows:
        text(L+3, y+13, code, 11, "Bold", RUST)
        text(L+36, y+13, name, 12, "Bold", TEAL)
        text(L+184, y+13, hint, 10.8, "Sans", INK, SPAN-188)
        link(L, y-3, SPAN, 28, target)
        line(L, y+24, R, y+24)
        y += 31
    y = note(y+12, "Units of analysis", "Counts of cells, receptor assemblies, ligands, tissue spots and participants use different denominators.")
    end(y)


def expression(d):
    s = d["expression"]["sites"]["Primary tumor"]
    f = s["groups"]["Fibroblast"]
    m = s["groups"]["Malignant"]
    y = begin("expression", "A   /   Human head and neck tumors", "Ligand and receptor RNA in tumors",
              "Start with the observed RNA in GSE103322. Use the primary tumors, keep the original group labels and call an entry detected only if its expression is above zero.", "#case/signal")
    g = f["stats"]["TGFB2"]
    a, b, h, both = m["joint"]
    y = section(y, "Define the populations", f"Of {s['n']:,} primary-site cells, {m['n']:,} have only the cancer flag and {s['noncancer']:,} have only the non-cancer flag. Set the other {s['ambiguous']} aside. Among non-cancer cells, use the exact Fibroblast label.")
    for label, n, total, color in [("TGFB2 in fibroblasts", g["positive"], f["n"], TEAL),
                                   ("TGFBR1 in malignant cells", b+both, m["n"], VIOLET),
                                   ("TGFBR2 in malignant cells", h+both, m["n"], VIOLET),
                                   ("Both in the same cell", both, m["n"], RUST)]:
        text(L, y+12, label, 10.6, "Bold")
        box(L+162, y+2, 218, 11, "#E9EDEA", 3)
        box(L+162, y+2, 218*n/total, 11, color, 3)
        text(R, y+12, f"{n:,} / {total:,}   ·   {n/total:.1%}", 10.8, "Bold", color, align=1)
        y += 30
    y = grid(y+10, ["Malignant cells", "TGFBR2 undetected", "TGFBR2 detected", "Total"],
             [["TGFBR1 undetected", a, h, a+h], ["TGFBR1 detected", b, both, b+both], ["Total", a+b, h+both, m["n"]]],
             [32, 25, 25, 18])
    y = section(y, "Count intersections directly", f"Adding the two marginal counts double-counts {both} cells. Multiplying the two detection rates assumes independence. With paired gene observations in each cell, simply count the joint positives. A missing transcript may still reflect limited detection.")
    y = note(y, "Why a robust expression summary can be zero", f"The recorded values are log2(1 + TPM / 10). For fibroblast TGFB2, all three quartiles are zero. The trimean (Q1 + 2 × median + Q3) / 4 is zero even though the arithmetic mean is {g['mean']:.4f}.")
    end(y, (1, 3, 5, 18))


def receptors(d):
    y = begin("receptors", "B   /   Human CellChatDB", "Receptor complexes and subunits",
              "A database may link a ligand to an assembly of required subunits, to several separate receptors or to additional modifiers. Read the membership of each entry.", "#case/receptors")
    y = grid(y, ["Ligand", "Receiver entry", "Interpretation"],
             [["TGFB2", "TGFBR1 + TGFBR2", "Both members belong to one entry."],
              ["CXCL12", "CXCR4", "One candidate receptor."],
              ["CXCL12", "ACKR3", "Another candidate receptor."]],
             [18, 32, 50], 29)
    y = section(y, "Expand an assembly", "For an illustrative two-member complex, take the square root of the product of its group summaries. Values 4 and 9 give 6. A measured zero takes that result to zero. An unmeasured gene leaves a gap that you should report before scoring.")
    y = grid(y, ["Toy cell", "Member X", "Member Y", "Joint detection"],
             [["First", 8, 0, "No"], ["Second", 0, 18, "No"], ["Mean", 4, 9, "Separate summaries"]],
             [21, 20, 20, 39])
    y = section(y, "Resolve names before ranking", "A search for ACKR3 in the original expression matrix misses the CXCR7 row. That row is positive in 909 primary malignant cells. Keep the original identifier, document the conversion and flag duplicate destinations before pooling counts.")
    old = d["chat"]["runs"]["LS"]["links"]["IL2_IL2RA_IL2RB_IL2RG"]["receive"]
    new = d["chat"]["links"]["IL2_IL2RA_IL2RB"]["receive"]
    y = note(y, "A real database discrepancy", f"The stored skin IL2 entry expands to {', '.join(old)}. The pinned human database gives {', '.join(new)}. These are the supplied annotations. Check the original biology before interpreting the older row.", True)
    end(y, (3, 4, 5, 22, 28))


def cellchat(d):
    r = d["chat"]["runs"]
    y = begin("cellchat", "C   /   CellChat   ·   skin", "From a matrix to a network",
              "A directed score refers to one sender, one receiver and one ligand–receptor record. Start with the supplied lesional skin fit and inspect one sender–receiver pair.", "#case/cellchat")
    a, b = r["LS"], r["NL"]
    i, j = a["groups"].index("APOE+ FIB"), a["groups"].index("LC")
    pairs = {z["id"]: z for z in a["positives"] if z["i"] == i and z["j"] == j and z["p"] < .05}
    y = section(y, "From APOE+ fibroblasts to Langerhans cells", "For each retained entry, CellChat stores a model score and a permutation statistic. A value of zero for that statistic means no exceedance was recorded. The finite permutations limit its resolution.")
    y = grid(y, ["Interaction", "Pathway", "Score", "Shuffle p"],
             [[k, a["links"].get(k, d["chat"]["links"].get(k))["pathway"], f"{z['value']:.6f}", f"{z['p']:.2f}"]
              for k, z in pairs.items()], [42, 22, 19, 17], 25)
    mif = sum(v["value"] for k, v in pairs.items() if k.startswith("MIF_"))
    y = section(y, "Reconstruct the edge", f"The count is {len(pairs)}. Summing the displayed records before rounding gives a weight of {a['weight'][i][j]:.6f}. The two MIF records contribute {mif:.6f}. Sum weights over destinations to get outgoing strength and over sources to get incoming strength.")
    z = next(z for z in b["positives"] if z["i"] == i and z["j"] == j and z["id"] == "CXCL12_CXCR4")
    y = note(y, "Compare the same direction in non-lesional skin", f"The count falls to {b['count'][i][j]} and total weight to {b['weight'][i][j]:.6f}, even as the CXCL12–CXCR4 score rises to {z['value']:.6f}. These are pooled summaries. A claim about condition differences needs sample-level inference.", True)
    end(y, (18, 19, 24, 25, 27, 28, 29))

    y = begin("cellchat2", "C   /   Run audit", "Sensitivity to model settings",
              "Use normalized, nonnegative RNA, aligned labels and the human secreted-signaling database. Reuse one overexpression screen within each tissue when changing the summary or the abundance term.", "#case/cellchat?model=tri")
    y = grid(y, ["Study and setting", "Screened", "Positive", "p < .05", "p = .05"],
             [[name, len(r[k]["tested"]), len(r[k]["positives"]), r[k]["total"], r[k]["boundary"]]
              for k, name in (("LS", "Lesion · deposit"), ("LS-tri", "Lesion · trimean"),
                              ("LS-trim", "Lesion · 10% trimmed"), ("LS-weighted", "Lesion · weighted"),
                              ("NL", "Non-lesion · deposit"), ("NL-tri", "Non-lesion · trimean"),
                              ("NL-trim", "Non-lesion · 10% trimmed"), ("NL-weighted", "Non-lesion · weighted"))],
             [38, 16, 16, 15, 15], 25)
    y = section(y, "Inspect the threshold twice", f"The lesional count uses p < 0.05. The pathway calculation drops p > 0.05. Its {a['total']+a['boundary']} positive contributions include both entries on the boundary. Among {d['chat']['comparison']['LS']['common']} shared lesional interaction IDs, the refit’s largest absolute score difference is below 0.000001. The candidate lists still differ.")
    y = section(y, "Follow the score", "The core mass-action term is x to the power n divided by (Kh to the power n + x to the power n), where x is a ligand–receptor product. With x = 0.25, Kh = 0.5 and n = 1, it is 1/3 before modifiers. Group proportions can further scale the score. The local fits use 100 label permutations.")
    y = note(y, "A masked value is not evidence of absence", f"For CCL19–CCR7 from inflammatory fibroblasts to inflammatory dendritic cells, the local non-lesional score is {d['chat']['sentinel'][0]:.6f} before filtering. There is only one receiver cell. With min.cells = 10 the package masks the result.", True)
    end(y, (20, 21, 22, 23, 24, 26, 28, 29))


def nichenet(d):
    n, v = d["nichenet"], d["vignette"]
    u = n["info"]
    y = begin("nichenet", "D   /   NicheNet   ·   head and neck tumors", "Ligands associated with the response",
              "A receiver program is a set of genes of interest. Here it represents partial epithelial–mesenchymal transition (p-EMT). Ask whether a ligand’s prior target weights put those genes near the top.", "#case/nichenet")
    y = section(y, "Reconstruct the tutorial", f"Keep the authors’ {u['caf']} cancer-associated fibroblasts (CAFs) and {u['malignant']:,} malignant cells across {u['samples']} tumor labels. Require log2(mean TPM + 1) ≥ 4 in the relevant group. This means at least 15 transcripts per million on average. Retain a ligand if at least one linked receptor passes and a prior column exists.")
    y = grid(y, ["Rank", "Ligand", "AUPR", "Corrected AUPR", "AUROC"],
             [[k["rank"], k["ligand"], f"{k['aupr']:.6f}", f"{k['corrected']:.6f}", f"{k['auroc']:.6f}"]
              for k in v["scores"][:6]], [13, 21, 20, 26, 20], 25)
    y = section(y, "Define the background", f"The prior stores targets in rows and ligands in columns. The signature contributes {u['targetCount']} of {u['mappedInput']} original names. The supplied background has {v['background']:,} entries including two repeated names. Positive ANXA8L1 enters once, while negative RPS17 appears twice. The evaluation therefore uses {v['universe']:,} rows.")
    y = note(y, "A reproducible rank", f"The local nichenetr replay recovers all {len(v['reported'])} printed ranks and their metrics to the precision shown by the authors. TGFB2 ranks first among {len(v['scores'])} sender-compatible ligands. That is a ranking against this program and this candidate set.")
    end(y, (6, 7, 8, 9, 10, 12, 13, 14))

    y = begin("precision", "D   /   Inside the score", "Read the precision–recall curve",
              "Sort the genes by predicted regulatory potential. At each cutoff, precision is the fraction selected that belong to the program. Recall is the fraction of the program recovered.", "#case/nichenet?gene=TGFB2")
    x, width, height = L+44, SPAN-65, 158
    row = v["scores"][0]
    baseline = u["targetCount"] / v["universe"]
    for tick in (0, .25, .5, .75, 1):
        h = y+height*(1-tick)
        line(x, h, x+width, h)
        text(x-10, h+3, f"{tick:g}", 9, "Sans", GRAY, align=1)
        text(x+width*tick, y+height+17, f"{tick:g}", 9, "Sans", GRAY, align=.5)
    line(x, y+height*(1-baseline), x+width, y+height*(1-baseline), RUST, 1.35)
    points = v["curves"]["TGFB2"]["curve"]
    for (a,b), (j,k) in zip(points, points[1:]):
        line(x+a*width, y+(1-b)*height, x+j*width, y+(1-k)*height, TEAL, 1.65)
    text(x+39, y+14, "Precision", 10, "Bold", GRAY)
    text(x+width, y+height+33, "Recall", 10, "Bold", GRAY, align=1)
    text(x+137, y+14, "TGFB2", 10, "Bold", TEAL)
    text(x+240, y+14, "Program prevalence", 10, "Bold", RUST)
    y += height+52
    y = section(y, "Subtract prevalence once", f"Integrate the stored precision–recall points with trapezoids. TGFB2 gives {row['aupr']:.9f}. Subtract {u['targetCount']} / {v['universe']:,} = {baseline:.9f} to obtain {row['corrected']:.9f}. This corrected area measures performance above prevalence. It can be negative.")
    y = grid(y, ["Screen", "Candidates", "TGFB2 rank", "Corrected AUPR"],
             [[name, len(rows), z["rank"], f"{z['corrected']:.6f}"]
              for rows, name in ((v["scores"], "Literal replay"), (n["focused"], "Distinct symbols"),
                                 (n["agnostic"], "Any sender"), (n["broad"], "All mapped features"))
              for z in [next(t for t in rows if t["ligand"] == "TGFB2")]], [36, 20, 20, 24], 25)
    y = note(y, "Contributions to the change in rank", "Starting from distinct symbols, allowing any sender adds TGFB1 above TGFB2 without changing the TGFB2 score. Expanding the background changes the classification task itself. A larger score in a different universe needs a fresh interpretation.", True)
    end(y, (7, 9, 10, 13, 14, 15, 16))


def compare(d):
    y = begin("compare", "E   /   Matched head and neck cells", "Two models on the same cells",
              "404 cancer-associated fibroblasts (CAFs) and 1,388 malignant cells share ten tumor labels. The full GEO sample includes other cell groups.", "#case/compare")
    n = d["nichenet"]
    u = n["info"]
    y = section(y, "Identical expression, different inputs", f"The two releases agree on {u['sharedCells']:,} cells and {u['sharedGenes']:,} features. Conversion renamed {u['renamed']:,} genes and excluded {u['ambiguous']} rows with ambiguous symbols. CellChat uses ln(1 + TPM / 10). NicheNet screens on mean TPM.")
    y = grid(y, ["TGFB2 receptor genes", "Trimean", "10% trim", "Shuffle p (trim)"],
             [["ACVR1 + TGFBR1 + TGFBR2", "0", "0.000886", "0.00"],
              ["TGFBR1 + TGFBR2", "0", "0.000230", "0.26"],
              ["ACVR1B + TGFBR2", "0", "0.000056", "0.08"],
              ["ACVR1C + TGFBR2", "0", "0", "1.00"]], [42, 15, 20, 23], 24)
    y = section(y, "Only the three-subunit prediction passes", "With 10% trimming, none of 100 shuffled scores exceeded the first score. CellChat assigns p = 1 to zero scores. A cutoff of unadjusted p < 0.05 per assembly leaves uncertainty. Shuffling cell labels cannot establish replication across tumors.")
    y = section(y, "One rank for the ligand", f"NicheNet ranks TGFB2 first of 212 ligands for a partial epithelial-to-mesenchymal transition program. Its corrected area under the precision–recall curve is {n['matched'][0]['corrected']:.6f} on {u['matchedUniverse']:,} evaluation rows. Only TGFBR1 passes the receptor screen. A path in the prior does not identify the physical assembly.")
    for i, gene in enumerate(["TGFB2", "TGFBR1", "SMAD3", "SERPINE1"]):
        x = L+13+i*133
        box(x, y, 86, 33, MINT if i < 2 else PLUM, 6)
        text(x+43, y+21, gene, 10, "Bold", TEAL if i < 2 else VIOLET, align=.5)
        if i < 3:
            line(x+86, y+16, x+133, y+16, GRAY)
            line(x+128, y+12, x+133, y+16, GRAY)
            line(x+128, y+20, x+133, y+16, GRAY)
    y = note(y+49, "A different ligand in SCC9 cells", "Figure 4G–I of Puram et al. [1] reports a response to TGF-β3. An ACVR1-dependent response to TGF-β2 would help distinguish the two leading predictions.", True)
    end(y, (1, 3, 6, 9, 10, 14, 22, 24))


def paired(d):
    p, ct = d["paired"], d["contrast"]
    y = begin("pairs", "F   /   Human cutaneous squamous cell carcinoma", "Eligible tissue pairs",
              "In GSE144236, ten people contributed tumor and normal skin. Count cells by specimen and label before comparing fibroblasts and epithelial cells. Treat each person as one replicate.", "#case/paired")
    n, a = len(p["labels"]), p["sizes"]
    rows = []
    limits = (0, 5, 10, 20)
    for q in range(p["participants"]):
        i = q * 2*n
        v = [a[i], a[i+n], a[i+1], a[i+n+1]]
        rows.append([f"J{q+1:02d}", *v, min(v), "Yes" if min(v)>10 else "No"])
    y = grid(y, ["Pair", "Fib N", "Fib T", "Epi N", "Epi T", "Minimum", "Use at >10"],
             rows, [11, 13, 13, 14, 13, 17, 19], 23.5)
    y = para(L, y-3, "N = normal. T = tumor. J codes are local pair labels. Each row needs all four cell groups.",
             size=10, color=GRAY) + 17
    text(L, y, "How the threshold changes support", 16, "Serif", TEAL)
    for k in limits:
        y += 27
        count = sum(row[-2] > k for row in rows)
        text(L, y, f"More than {k} cells", 10.8, "Bold")
        for j in range(p["participants"]):
            box(L+132+j*28, y-11, 22, 12, TEAL if j<count else LINE, 3)
        text(R, y, f"{count} pairs", 11, "Bold", align=1)
    y = note(y+29, "Choose the comparison before looking at the result", "At a cutoff above 20 cells, only one complete pair remains. Many cells from one participant cannot estimate variation between people. A shift in epithelial subtype composition can also change a pooled expression estimate.", True)
    end(y, (30, 31, 32, 33, 34))

    y = begin("effects", "F   /   Fixed participant contrast", "A gene-level difference",
              "Keep the five complete pairs above ten cells. Sum original integer counts separately for each participant, cell type and tissue. These sums form pseudobulk libraries.", "#case/paired?analysis=effect")
    r = ct["types"]["Fibroblast"]
    gene = r["genes"]["CXCL12"]
    v = gene["values"]
    low, high = math.floor(min(v)), math.ceil(max(v))
    dy = lambda value: y+161-(value-low)/(high-low)*145
    for t in range(low, high+1, 2):
        text(L+16, dy(t)+4, t, 9.5, "Sans", GRAY, align=1)
        line(L+28, dy(t), L+249, dy(t))
    for i in range(0, len(v), 2):
        line(L+61, dy(v[i]), L+214, dy(v[i+1]), GRAY, 1.2)
        dot(L+61, dy(v[i]), 3.3, TEAL)
        dot(L+214, dy(v[i+1]), 3.3, VIOLET)
    text(L+61, y+181, "Normal", 10, "Bold", TEAL, align=.5)
    text(L+214, y+181, "Tumor", 10, "Bold", VIOLET, align=.5)
    text(L+285, y+24, "Fibroblast CXCL12", 15, "Serif")
    para(L+285, y+50, "Each line connects two samples from one participant. All five have lower normalized expression in tumor. The vertical axis gives log2 counts per million, using TMM normalization and a prior count of two.", SPAN-285, 10.9, 16.5)
    y = grid(y+208, ["Effect", "Raw p", "BH-adjusted p", "Omit-one-pair range"],
             [[f"{gene['logFC']:.4f}", f"{gene['p']:.7f}", f"{gene['fdr']:.6f}",
               f"{min(gene['loo']):.3f} to {max(gene['loo']):.3f}"]], [19, 21, 24, 36], 31)
    y = section(y, "Read the coefficient", f"Fit an edgeR quasi-likelihood model with a participant term and a tumor indicator. The coefficient is the tumor-minus-normal log2 fold change. The Benjamini–Hochberg adjustment covers {r['tested']:,} tested fibroblast genes. The model accounts for library size and composition.")
    y = note(y, "Interpretation", "Refitting after omitting each participant measures sensitivity. That range is distinct from a confidence interval. The analysis tests fibroblast CXCL12 expression. It cannot establish a difference in the transfer of a signal.")
    end(y, (30, 32, 33, 34))


def multi(d):
    y = begin("multi", "F   /   MultiNicheNet", "From RNA to a priority list",
              "This custom analysis uses original GEO counts for the cells labeled in the four-group tutorial. It fits each cell type with a participant term and keeps the two contrast directions separate.", "#case/paired?analysis=multi")
    a = d["assay"]
    y = section(y, "Original counts and sample identity", f"The supplied count totals match the SCT metadata for {a['sameSCT']:,} cells but the RNA totals for only {a['sameRNA']}. An exact join to the raw release recovers all {a['fullCheck']:,} RNA library totals and detected gene counts. The refit starts with {a['rawGenes']:,} original genes.")
    m = d["multi"]
    y = grid(y, ["Label", "Cells", "Libraries", "Pairs", "Rank", "Residual df"],
             [[k["label"], f"{k['cells']:,}", k["libraries"], k["pairs"], k["rank"], k["residual"]]
              for k in m["support"]], [24, 13, 16, 13, 14, 20], 26)
    y = section(y, "Follow the unit of analysis", "Eligibility requires at least five cells per library for the relevant cell type. A participant with one usable tissue contributes a library but no paired contrast. The rank counts independent model columns. Residual degrees of freedom measure the remaining information for estimating variation.")
    y = section(y, "Rank with an explicit response screen", "The receiver screen uses a log2 fold change of at least 0.75 and an unadjusted p value at most 0.05. The regular scenario combines expression, prevalence, differential expression and the ligand’s fit to upregulated targets. Keep these components visible when interpreting a high rank.")
    y = note(y, "A priority is a hypothesis", "The composite score ranks candidate routes within a specified analysis. It supplies neither a calibrated probability nor a test of an interaction difference. Check the underlying RNA estimates and the participants supporting both ends.", True)
    end(y, (30, 32, 33, 35, 36, 37, 38, 39, 40))


    y = begin("priority", "F   /   Worked MultiNicheNet result", "Rebuild a priority score",
              "Select the leading route across all finite group-level results in the tumor-minus-normal analysis. Keep the contrast and cell labels with every number.", "#case/paired?analysis=multi")
    tumor, normal = (m["runs"][key] for key in ("Tumor-Normal", "Normal-Tumor"))
    z = tumor["rows"][0]
    route = ("sender","receiver","ligand","receptor")
    other = next((r for r in normal["rows"] if all(r[k] == z[k] for k in route)), None)
    y = section(y, f"{z['sender']} · {z['ligand']} to {z['receiver']} · {z['receptor']}",
                f"This route ranks {z['rank']:,} of {tumor['finite']:,}. Both labels have usable paired tissue in {z['pairs']} participants. The ligand and receptor log2 fold changes are {z['ligandFC']:.3f} and {z['receptorFC']:.3f}. The receiver program gives corrected AUPR {z['activity']:.4f} before scaling.")
    for key, title in (("ligandDE", "Ligand change"), ("receptorDE", "Receptor change"),
                       ("response", "Receiver response"), ("ligandRNA", "Ligand expression"),
                       ("receptorRNA", "Receptor expression"), ("fraction", "Expression fractions")):
        col = VIOLET if key == "response" else TEAL
        text(L, y+10, title, 10.5, "Bold")
        box(L+141, y, 295, 11, "#EBF0ED", 2)
        box(L+141, y, 295*z[key]/1.001, 11, col, 2)
        text(R, y+10, f"{z[key]:.5f}", 10.5, "Bold", col, align=1)
        y += 25
    other_note = (f"For normal minus tumor, this same route ranks {other['rank']:,} with priority {other['score']:.5f}."
                  if other else "The other direction has no finite score for this route.")
    y = section(y+12, "Average the six components",
                f"The package adds 0.001 after quantile scaling, so some terms can exceed one. The mean of the six unrounded terms is {z['score']:.5f}. {other_note}")
    broad = max(normal["programs"], key=lambda t:t["up"]/t["tested"])
    y = note(y, "Check how broad the response is", f"In the normal-minus-tumor analysis, {broad['receiver']} has {broad['up']:,} upregulated genes among {broad['tested']:,} tested ({broad['up']/broad['tested']:.1%}). This exceeds the tutorial’s suggested 10% upper range before matching targets to the prior. The thresholds stay fixed. Interpret these ranks cautiously.", True)
    end(y, (35, 36, 37, 38, 39, 40, 55))


def spatial(d):
    s = d["spatial"]
    y = begin("space", "G   /   Mouse cortex   ·   Visium", "Spatial opportunity in cortex",
              "A separate public tutorial supplies one anterior section. Use this example to reason about distance in spot spacings. It cannot establish the location of the human tumor cells.", "#case/spatial")
    points = [(col, math.sqrt(3)*row, kind, mask) for row, col, kind, _, mask in s["spots"]]
    xmin, xmax = min(p[0] for p in points), max(p[0] for p in points)
    ymin, ymax = min(p[1] for p in points), max(p[1] for p in points)
    scale = min(245/(xmax-xmin), 212/(ymax-ymin))
    for x, h, label, bits in points:
        color = (TEAL, VIOLET)[label] if label < 2 and bits & (1 << label) else "#CED9D1"
        dot(L+3+(x-xmin)*scale, y+4+(h-ymin)*scale, scale*.77, color)
    for j, (label, color) in enumerate([("Ptn in Astro spots", TEAL), ("Ptprz1 in L2/3 IT spots", VIOLET), ("Other spots", GRAY)]):
        dot(L+285, y+21+24*j, 4, color)
        text(L+297, y+25+24*j, label, 11, "Bold", color)
    para(L+279, y+103, f"Plot all {len(points):,} capture spots on the staggered grid. Require positive counts in the indicated label. A spot can contain several cells. Its label is a summary.", SPAN-279, 10.75, 15.5, color=GRAY)
    y = grid(y+230, ["Spacing", "All directed", "Astro to L2/3 IT", "Positive", "Shuffle range"],
             [[f"{i} pitch" if i == 1 else "2 pitches", f"{sum(k['adjacent']):,}", k['adjacent'][1],
               int(k["Ptn"][1][0]), f"{k['Ptn'][1][2]:.0f}–{k['Ptn'][1][3]:.0f}"]
              for i in (1,2) for k in [s["support"]["broad"+str(i)]]], [18, 19, 24, 16, 23])
    y = section(y, "Count eligible neighbors", "For each pair of distinct spots, add three times the squared row difference to the squared column difference. Keep values up to four times the squared radius. Count each direction separately. Physical distances would require a matched scale.")
    y = section(y, "Check the neighborhood assumption", f"For each of {s['permutations']} layouts, move spot labels together with their detection profiles within {s['tiles']} local tiles. The table gives the central 95% of shuffled counts. The one-pitch result falls below this range. At two pitches it lies inside. This comparison depends on the chosen tiles and resolution.")
    end(y, (41, 42, 43, 44, 45, 46))


def validation(d):
    y = begin("validation", "H   /   Biological interpretation", "The TGF-β3 response in SCC9",
              "Return to head and neck cancer. A model nominates TGFB2. The published SCC9 experiment tested TGF-β3. Distinguishing the two changes the claim.", "#case/validation")
    for i, (title, body) in enumerate([
        ("Group expression", "Some primary fibroblasts have TGFB2 RNA. Some malignant cells have transcripts for both receptor subunits. Protein abundance, activation and surface binding remain unknown."),
        ("Response model", "The tumor gene program is compatible with several ligands. In the ten-tumor CAF analysis, TGFB2 ranks first. Selection of the response from the same study limits its independence."),
        ("Tissue context", "The study connects the p-EMT program with the invasive front and nearby fibroblasts. Other signals and local environmental effects can also explain the association."),
        ("Perturbation", "In SCC9 cells, TGF-β3 exposure increased the p-EMT score and pathway inhibition reduced it relative to vehicle. Figure 4G–I also examines invasion. A cell line and an endogenous human tumor answer different questions.")]):
        if i < 3:
            line(L+13, y+9, L+13, y+106, LINE, 1.2)
        dot(L+13, y+8, 12, TEAL if i < 3 else VIOLET)
        text(L+13, y+12, i+1, 10.5, "Bold", "#FFFFFF", align=.5)
        text(L+43, y+12, title, 15, "Serif")
        y = para(L+43, y+35, body, SPAN-43) + 21
    y = note(y, "A defensible conclusion", "The evidence supports a hypothesis about TGF-β signaling. Establishing a specific CAF-to-tumor route would require independent evidence for the active ligand isoform, its source and a receptor-dependent response in the relevant tissue.", True)
    end(y, (1, 2, 3, 5, 7, 9, 24))


def methods(d):
    items = d["library"]["methods"]
    for k in range(0, len(items), 5):
        y = begin("methods" if not k else "methods"+str(k), "Reference   /   Method chooser",
                  "Choose a method" if not k else "Resources and spatial tools",
                  "Each method links an analysis goal to the required inputs and its output. Comparative entries describe published methods. Only the named worked examples are local fits.", "#methods")
        for item in items[k:k+5]:
            text(L, y+9, item["name"], 13.5, "Bold", TEAL, 158)
            y = para(L+170, y+9, item["goal"], SPAN-170, 12.4, 16, "Serif") + 4
            for label, field in (("Input", "input"), ("Output", "output"), ("Check", "stop")):
                text(L, y, label, 10, "Bold", GRAY)
                y = para(L+53, y, item[field], SPAN-53, 10.4, 13.4)
            line(L, y+1, R, y+1)
            y += 15
        end(y, sorted({index[key] for item in items[k:k+5] for key in item["sources"]}))


def glossary(d):
    words = d["library"]["glossary"]
    for start in range(0, len(words), 13):
        block = words[start:start+13]
        y = begin("glossary" if not start else "glossary"+str(start), "Reference   /   Terminology",
                  f"{block[0][0]} to {block[-1][0]}", "Definitions refer to the examples in this guide. For the exact meaning of a model field, consult its versioned source.", "#glossary")
        for label, definition in block:
            text(L, y+11, label, 11.1, "Bold", TEAL, 125)
            y = para(L+139, y+11, definition, SPAN-139, 10.65, 14.2) + 4
            line(L, y-1, R, y-1)
        end(y)


def worked_examples(d):
    items = d["exercises"]
    groups = ["Cells and receptor detection", "Aliases and expression summaries",
              "Saturation and filtering", "Aggregation and gene backgrounds",
              "Scores and sample support", "Limits of the evidence"]
    for k, heading in enumerate(groups):
        block = items[3*k:3*k+3]
        section = "examples" if not k else f"examples{k}"
        y = begin(section, "Worked examples", heading, "", "#exercises")
        for v in block:
            text(L, y+12, v["id"], 11, "Bold", TEAL)
            link(L, y-6, 38, 24, BASE+"#exercise/"+v["id"])
            y = para(L+43, y+12, v["title"], SPAN-43, 15.5, 20, "Serif") + 6
            y = para(L+43, y, v["context"], SPAN-43, 11.2, 16) + 7
            y = para(L+43, y, v["result"], SPAN-43, 11.2, 16, "Bold") + 7
            y = para(L+43, y, v["interpretation"], SPAN-43, 11.2, 16)
            line(L, y+3, R, y+3)
            y += 20
        end(y, sorted({index[key] for v in block for key in v["sources"]}))


def sources(d):
    items = d["sources"]
    for k in range(0, len(items), 8):
        block = items[k:k+8]
        y = begin("sources" if not k else "sources"+str(k), "Reference   /   Public evidence",
                  f"Sources {block[0]['id']}–{block[-1]['id']}", "The evidence archive includes URLs, source notes, input fingerprints and package versions." if not k else "", "#sources")
        for row in block:
            c.bookmarkHorizontalAbsolute("ref"+str(row["id"]), H-y+30)
            text(L, y+10, f"[{row['id']}]", 11, "Bold", TEAL)
            z = para(L+36, y+10, row["title"], SPAN-36, 11.1, 14, "Bold", TEAL)
            link(L+36, y-3, SPAN-36, z-y, row["url"])
            z = para(L+36, z+1, row["author"] + "  ·  " + row["kind"], SPAN-36, 9.8, 13.4, "Sans", GRAY)
            y = para(L+36, z, row["note"], SPAN-36, 9.75, 12.7) + 8
            line(L, y-4, R, y-4)
        end(y)


def draw(d):
    global c, index
    fonts()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    c = Canvas(str(OUT), pagesize=A4, invariant=1, pageCompression=1)
    c.setTitle("Single-cell communication analysis · Illustrated field guide")
    c.setAuthor("Benjamin Lewis")
    c.setSubject("Ligand and receptor analysis, CellChat, NicheNet and MultiNicheNet")
    index = {s["key"]: s["id"] for s in d["sources"]}
    cover()
    contents()
    for part in (expression, receptors, cellchat, nichenet, compare, paired, multi, spatial, validation, methods, glossary):
        part(d)
    worked_examples(d)
    sources(d)
    c.save()
    print(f"Rendered {c.getPageNumber()-1} pages in {OUT.name}")


if __name__ == "__main__":
    draw(load())
