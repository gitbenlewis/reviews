"""Lay out the printable companion using the reader's reviewed tables and original figures."""
import io
import math
from statistics import median
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

W, H = A4
LEFT, RIGHT = 47, W-47
WIDTH = RIGHT - LEFT
INK, GREEN, MUTED = "#123534", "#006e60", "#415e5c"
ORANGE, BLUE, PAPER, FOG, LINE = "#ab421f", "#375e9a", "#f8f7f0", "#e8f1e9", "#cadbd2"
WHITE = "#ffffff"
FONT = "AtlasSans"
BOLD = "AtlasBold"
SERIF = "AtlasSerif"
ITALIC = "AtlasItalic"
MONO = "AtlasCode"


def fonts():
    base = Path("/System/Library/Fonts/Supplemental")
    other = Path("/usr/share/fonts/truetype/liberation2")
    for name, mac, linux in [(FONT, "Arial", "Sans-Regular"), (BOLD, "Arial Bold", "Sans-Bold"),
                             (SERIF, "Georgia", "Serif-Regular"), (ITALIC, "Georgia Italic", "Serif-Italic"),
                             (MONO, "Courier New", "Mono-Regular")]:
        path = base / (mac + ".ttf")
        if not path.exists():
            path = other / ("Liberation" + linux + ".ttf")
        pdfmetrics.registerFont(TTFont(name, str(path)))


def clean(value):
    return (str(value).replace("ₚ", "_p").replace("₋", "-").replace("₂", "2").replace("₁", "1")
            .replace("⁶", "^6").replace("⁴", "^4").replace("ⁿ", "^n").replace("⁺", "+")
            .replace("₀", "0").replace("‑", "-").replace("‖", "||").replace("−", "-")
            .replace("↔", "<->").replace("→", "->").replace("⊣", "-|").replace("∑", "sum")
            .replace("←", "<-"))


def measure(txt, face, size):
    return pdfmetrics.stringWidth(clean(txt), face, size)


def wrap(txt, face, size, width):
    lines = []
    for para in clean(txt).splitlines():
        row = ""
        for word in para.split():
            trial = (row + " " + word).strip()
            if row and measure(trial, face, size) > width:
                lines.append(row)
                row = ""
            while measure(word, face, size) > width:
                count = min(len(word)-1, int(width/size))
                while measure(word[:count+1], face, size) <= width:
                    count += 1
                while measure(word[:count], face, size) > width:
                    count -= 1
                lines.append(word[:count])
                word = word[count:]
            row = (row + " " + word).strip()
        lines.append(row)
    return lines


class Book:
    def __init__(self, data):
        self.d = data
        self.out = io.BytesIO()
        self.c = Canvas(self.out, pagesize=A4, pageCompression=1, invariant=1, lang="en")
        self.c.setTitle("Gene regulatory networks | GRN Atlas")
        self.c.setCreator("GRN Atlas")
        self.c.setDateFormatter(lambda *args: "D:20261228000000Z")
        self.c.setAuthor("Benjamin Lewis")
        self.c.setSubject("Molecular and systems biology, CellOracle and analysis of public data")
        self.n = 0
        self.y = 0
        self.key = ""
        self.destinations = set()

    def text(self, x, y, s, size=10, face=FONT, color=INK, align="left"):
        c = self.c
        c.setFillColor(HexColor(color))
        c.setFont(face, size)
        length = measure(s, face, size)
        if align == "right":
            x -= length
        elif align == "center":
            x -= length/2
        if x < 14 or x+length > W-14 or not 17 <= y <= H-17:
            raise ValueError(f"Outside page {self.key} at {x},{y}: {s}")
        c.drawString(x, y, clean(s))

    def line(self, x, y, x2, y2, color=LINE, size=.65):
        self.c.setLineWidth(size)
        self.c.setStrokeColor(HexColor(color))
        self.c.line(x, y, x2, y2)

    def box(self, x, top, width, height, bg=FOG, radius=7):
        self.c.setFillColor(HexColor(bg))
        self.c.roundRect(x, top-height, width, height, radius, fill=1, stroke=0)

    def dot(self, x, y, radius, color):
        self.c.setFillColor(HexColor(color))
        self.c.circle(x, y, radius, stroke=0, fill=1)

    def anchor(self, key):
        if key not in self.destinations:
            self.c.bookmarkPage(key)
            self.destinations.add(key)

    def link(self, target, x, top, w, h):
        rect = (x, top-h, x+w, top)
        if target.startswith("https://"):
            self.c.linkURL(target, rect, relative=0, thickness=0)
        else:
            self.c.linkRect("", target, rect, relative=0, thickness=0)

    def finish(self):
        if self.y < 42:
            raise ValueError(f"Content reached {self.y:.1f} pt on {self.key}")
        if self.n > 1:
            self.line(LEFT, 45, RIGHT, 45)
            self.text(LEFT, 27, "GRN ATLAS     /     28 DEC 2026", 8, BOLD, MUTED)
            self.text(RIGHT-52, 27, "Contents", 9, BOLD, GREEN, "right")
            self.link("contents", RIGHT-110, 39, 66, 19)
            self.text(RIGHT, 27, f"{self.n:02d}", 10, SERIF, INK, "right")
        self.c.showPage()

    def page(self, key, topic, title="", mark=True):
        if self.n:
            self.finish()
        self.n += 1
        self.key = key
        self.anchor(key)
        if mark:
            self.c.addOutlineEntry(title or topic, key, level=0)
        self.y = H-76
        if self.n == 1:
            return
        self.text(LEFT, H-35, "GENE REGULATORY NETWORKS", 8.4, BOLD, GREEN)
        self.text(RIGHT, H-35, topic.upper(), 8.4, BOLD, MUTED, "right")
        self.line(LEFT, H-48, RIGHT, H-48)
        if title:
            self.para(title, 25, SERIF, INK, gap=14, leading=30)

    def para(self, s, size=10.8, face=FONT, color=INK, gap=11, leading=None, x=LEFT, width=WIDTH):
        lh = leading or size*1.34
        for row in wrap(s, face, size, width):
            self.text(x, self.y-size, row, size, face, color)
            self.y -= lh
        self.y -= gap

    def heading(self, s):
        self.para(s, 15.8, SERIF, gap=7, leading=20)

    def label(self, s, color=GREEN):
        self.para(s.upper(), 8.7, BOLD, color, gap=6)

    def divider(self, after=16):
        self.y -= 5
        self.line(LEFT, self.y, RIGHT, self.y)
        self.y -= after

    def refs(self, ids, jump=None):
        self.text(LEFT, self.y-9, "SOURCES", 8, BOLD, MUTED)
        x = LEFT+52
        for k in dict.fromkeys(ids):
            label = f"[{k}]"
            self.text(x, self.y-9, label, 9.2, BOLD, GREEN)
            self.link("src"+str(k), x-2, self.y+3, 22, 16)
            x += 24
        if jump:
            label, key = jump
            self.text(RIGHT, self.y-9, label, 9.2, BOLD, GREEN, "right")
            self.link(key, RIGHT-measure(label, BOLD, 9.2)-4, self.y+4, measure(label, BOLD, 9.2)+8, 17)
        self.y -= 23

    def note(self, title, body):
        lines = wrap(body, FONT, 10.5, WIDTH-32)
        self.box(LEFT, self.y, WIDTH, 39+len(lines)*14)
        self.text(LEFT+16, self.y-18, title.upper(), 8.6, BOLD, GREEN)
        self.y -= 24
        self.para(body, 10.5, leading=14, gap=26, x=LEFT+16, width=WIDTH-32)

    def table(self, headings, rows, widths):
        widths = [WIDTH*n/sum(widths) for n in widths]
        for i, row in enumerate([headings, *rows]):
            face = FONT if i else BOLD
            lines = [wrap(t, face, 9.6, w-16) for t, w in zip(row, widths, strict=True)]
            h = 12 + 12.4 * max(map(len, lines))
            self.box(LEFT, self.y, WIDTH, h, (PAPER if i%2 else WHITE) if i else INK, 0)
            x = LEFT
            for cells, w in zip(lines, widths):
                for j, cell in enumerate(cells):
                    self.text(x+8, self.y-15-j*12.4, cell, 9.6, face, INK if i else WHITE)
                x += w
            self.y -= h
        self.y -= 15

    def code(self, text):
        wrapped = []
        for line in text.splitlines():
            if measure(line, MONO, 9.2) <= WIDTH - 30:
                wrapped.append(line)
            else:
                wrapped.extend(wrap(line, MONO, 9.2, WIDTH-34))
        self.box(LEFT, self.y, WIDTH, len(wrapped)*12+20, INK)
        self.y -= 8
        for row in wrapped:
            self.text(LEFT+14, self.y-9, row, 9.2, MONO, WHITE)
            self.y -= 12
        self.y -= 23

    def cover(self):
        self.page("cover", "GRN Atlas")
        self.box(0, H, W, H, PAPER, 0)
        self.text(LEFT, H-66, "GRN ATLAS      /      ILLUSTRATED REFERENCE", 10, BOLD, GREEN)
        self.line(LEFT, H-82, RIGHT, H-82)
        self.text(LEFT-2, H-158, "Gene regulatory", 55, SERIF)
        self.text(LEFT-2, H-217, "networks", 57, ITALIC, GREEN)
        self.text(LEFT, H-249, "Benjamin Lewis    /    Selected methods review", 12, BOLD, GREEN)
        row = next(r for r in self.d["interferon"]["results"]
                   if r["group"] == "CD14+ Monocytes" and r["gene"] == "ISG15")
        self.box(LEFT, 548, WIDTH, 303, "#103b39", 12)
        self.text(LEFT+22, 513, "ISG15 in CD14+ monocytes", 22, SERIF, WHITE)
        self.text(LEFT+22, 488, "Interferon-beta minus control in log2(1 + counts per million)", 10, FONT, "#def1e8")
        self.line(LEFT+24, 301, RIGHT-24, 301, "#b1d8ca")
        mean_y = 301 + row["meanChange"]*16
        self.line(LEFT+24, mean_y, RIGHT-24, mean_y, "#ffbb92", 1.1)
        for j, value in enumerate(row["differences"]):
            x = LEFT + 48 + 58*j
            y = 301 + 16*value
            self.line(x, 301, x, y, "#9fd4bc", 2.3)
            self.dot(x, y, 4.8, "#9fd4bc")
            self.text(x, 460, f"{value:+.2f}", 9.5, BOLD, WHITE, "center")
        self.text(LEFT+22, 267, "Eight paired changes, sorted from lowest to highest", 9.4, FONT, "#def1e8")
        self.text(RIGHT-23, 267, f"Mean {row['meanChange']:+.2f}", 10, BOLD, "#ffbb92", "right")
        self.y = 222
        self.para("ISG15 RNA increased in all eight donors after six hours of interferon-beta exposure. Pooling all 5,385 cells by condition changes the donor weights and puts the log transform after pooling (+6.59). One library per condition leaves a possible shared technical effect.", 11.5, FONT, INK)
        self.text(LEFT, 126, "Local analysis of GSE96583, batch 2   [14]", 10, BOLD, GREEN)
        self.link(self.d["sources"][13]["url"], LEFT, 140, 215, 21)
        self.text(RIGHT, 126, "Kang et al.   /   Figure 3   [13]", 10, BOLD, GREEN, "right")
        self.link("https://pmc.ncbi.nlm.nih.gov/articles/PMC5784859/#F3", RIGHT-171, 140, 171, 21)
        self.line(LEFT, 84, RIGHT, 84)
        self.text(LEFT, 61, "Scientific reviews", 9.5, BOLD, GREEN)
        self.link("https://gitbenlewis.github.io/reviews/", LEFT, 74, 96, 19)
        self.text(LEFT+106, 61, "Methods & sources", 9.5, BOLD, GREEN)
        self.link("https://gitbenlewis.github.io/reviews/#methodology", LEFT+106, 74, 120, 19)
        self.text(RIGHT, 61, "Evidence through 28 Dec 2026", 9.5, FONT, MUTED, "right")

    def contents(self):
        self.page("contents", "", "Contents")
        self.para("A line on a network can mean shared expression, a model’s prediction, protein occupancy or a measured response. Start by naming the measurement and the population. Then ask what would distinguish competing explanations.", 13.3, SERIF, MUTED, 15)
        items = [("chooser", "Decision guide", "Methods by objective and input data."),
                 ("featured", "CellOracle", "Read the map, fitted links, local run and Python example."),
                 ("caseA", "Five more cases", "Follow the evidence from a promoter to a shared benchmark."),
                 ("lessonM01", "Scientific review", "Molecular, systems and computational principles."),
                 ("flowB1", "Analysis walkthroughs", "Follow the bulk and single-cell calculations."),
                 ("toolcelloracle", "Tool directory", "Check input orientation, outputs, caveats and software terms."),
                 ("labE01", "Worked examples", "Twelve calculations with code and input data."),
                 ("glossary", "Glossary", "Definitions and related topics."),
                 ("references", "Source register", "Open original papers, datasets and software references.")]
        for i, (key, title, line) in enumerate(items, 1):
            self.line(LEFT, self.y, RIGHT, self.y)
            self.text(LEFT+3, self.y-23, f"{i:02d}", 10, BOLD, GREEN)
            self.text(LEFT+34, self.y-23, title, 12, SERIF)
            self.text(LEFT+197, self.y-22, line, 9.6, FONT, MUTED)
            self.link(key, LEFT, self.y, WIDTH, 38)
            self.y -= 39
        self.y -= 14
        self.note("Offline files", "The companion reader includes the tables in the evidence ZIP and Python and R code in the examples ZIP.")
        self.para("Scope", 12, BOLD, GREEN, 5)
        self.para("This educational review uses public material available through 28 December 2026. It separates published observations, independent calculations and fitted predictions. It is not a systematic review. Check source-specific use terms before reusing third-party resources.", 10.5, FONT, MUTED)

    def chooser(self):
        self.page("chooser", "Decision guide", "Analytical objectives and data requirements")
        self.para("Choose the output before choosing a package. Read a row only if its inputs and independent units match your study.", 12.6, SERIF, MUTED)
        self.table(["Objective", "Data requirements", "Methods"], [
            ["Co-expression modules", "Comparable profiles across biological units", "WGCNA, PyWGCNA"],
            ["Regulator ranking", "Expression and an eligible TF list", "GENIE3, GRNBoost2, Extra Trees, ARACNe-AP"],
            ["Prior-guided networks", "Expression with aligned regulator or interaction evidence", "Inferelator, PANDA"],
            ["Target-set scores", "Expression or a contrast plus a compatible, signed network", "decoupler, decoupleR, VIPER"],
            ["Paired donor contrasts", "Cell counts and donor, condition and cell-type keys", "Scanpy, Seurat, then a paired design for DESeq2"],
            ["Cellular programs", "Expression, cell identities and an aggregation or motif strategy", "hdWGCNA, SCENIC, pySCENIC"],
            ["Motif accessibility", "Peak counts, motifs and genome information", "chromVAR"],
            ["Factor–enhancer–gene links", "Joint RNA and ATAC, or matched populations with genome annotations", "SCENIC+, Pando, GRaNIE"],
            ["Predicted cell-state shifts", "Single-cell RNA, base network, cell groups and a reference ordering", "CellOracle"],
            ["Time-dependent regulation", "Ordered trajectories with measured intervals", "dynGENIE3"]], [29, 39, 32])
        self.note("When to stop", "If one donor supplied every cell, you can describe those cells. You cannot estimate donor variation from them. If one batch contains each condition, check whether technical and biological effects can be separated.")
        self.refs([18, 29, 30, 31, 35, 38, 44, 47, 59], ("Open the directory", "toolcelloracle"))

    def feature(self):
        self.page("featured", "Case F   /   CellOracle", "Predicted shifts in blood cells")
        self.para("Kenji Kamimoto, Samantha Morris and colleagues developed CellOracle to connect a regulatory prior with single-cell expression and explore a modeled change. Begin with the cells that were actually observed.", 12.4, SERIF, MUTED)
        y = self.y
        self.box(LEFT, y, WIDTH, 245, PAPER)
        colors = {"Ery": GREEN, "MEP": ORANGE, "GMP": BLUE}
        for g in self.d["oracle"]["groups"]:
            for x, v, count in g["bins"]:
                self.dot(LEFT+21+x*1.31, y-228+v*1.31, .95+math.sqrt(count)*.47,
                         colors.get(g["cluster"].split("_")[0], "#a4aaa2"))
        self.text(LEFT+256, y-40, "The tutorial map", 17.6, SERIF)
        for i, (name, color) in enumerate([("Ery  /  erythroid", GREEN), ("MEP  /  progenitors", ORANGE),
                                          ("GMP  /  progenitors", BLUE), ("Other annotations", "#959c94")]):
            self.dot(LEFT+261, y-69-i*23, 3.6, color)
            self.text(LEFT+274, y-73-i*23, name, 10.8, FONT)
        self.y = y-163
        self.para("2,671 cells   /   1,999 features   /   24 groups", 10, BOLD, GREEN, 5, x=LEFT+256, width=225)
        self.para("Binned force-directed coordinates. Marker size increases with the number of cells in a bin.", 9.5, FONT, MUTED, x=LEFT+256, width=225)
        self.y = y-263
        self.heading("A factor, a context and a target")
        self.para("In Ery_4, 146 of 162 cells have nonzero Gata1 counts. The lab’s filtered model contains 55 outgoing Gata1 links. Ube2c is the highest-ranked one. Its coefficient is +0.12269, third among all retained links for that group.")
        self.para("A separate mm9 accessibility table limits which relationships the model can consider. The tutorial adds a Paul target dictionary. Among the five explored factors, 46 retained group-specific entries rely on that extra list alone, covering 15 distinct pairs.")
        self.note("Keep the denominator visible", "The article shows 2,730 cells in one graph. The processed tutorial file contains 2,671. The coordinate map describes observed states. A projected change needs an additional model and a comparison direction.")
        self.refs([18, 19, 20, 21, 23, 83], ("Check the overlap in E11", "labE11"))

    def simulation(self):
        sim = self.d["simulation"]
        self.page("projection", "Case F   /   Independent run", "A change and a control")
        self.para("The model sets Gata1 to zero and propagates changes for three steps after a 10,000-link cap. The control shuffles changes and flips signs within rows.", 12.2, SERIF, MUTED)
        run = sim["runs"][0]
        for j, label in enumerate(("Projected change", "Randomized comparison")):
            x = LEFT + j*(WIDTH/2 + 6)
            self.box(x, self.y, WIDTH/2-6, 252, PAPER)
            self.text(x+15, self.y-23, label, 13.5, SERIF)
            for g, v in zip(sim["grid"], run["vectors"], strict=True):
                idx = int(g[0])
                x0 = x+19 + idx%sim["size"]*5.25
                y0 = self.y-236 + idx//sim["size"]*5.25
                dx, dy = v[2*j:2*j+2]
                size = math.hypot(dx, dy)
                color = ORANGE if v[4+j]<0 else GREEN if v[4+j]>0 else MUTED
                if size:
                    u, w = dx/size, dy/size
                    self.line(x0-2*u, y0-2*w, x0+2*u, y0+2*w, color, .8)
                    for q in (-1, 1):
                        self.line(x0+2*u, y0+2*w, x0+.45*u + q*w, y0+.45*w - q*u, color, .65)
        self.y -= 265
        self.para("Equal lengths show direction. Orange opposes the fitted pseudotime gradient. Green aligns with it. Blank locations failed the grid density mask. Counts use the same positions.", 9.8, FONT, MUTED, 14)
        self.table(["Link cap", "Steps", "Retained positions", "Opposing", "Control opposing"],
                   [[f"{trial['cap']:,}", trial["steps"], len(sim["grid"]), sum(v[4]<0 for v in trial["vectors"]),
                     sum(v[5]<0 for v in trial["vectors"])] for trial in sim["runs"]], [15, 12, 27, 19, 27])
        magnitudes = [median(abs(v[j]) for v in run["vectors"]) for j in (4, 5)]
        self.para(f"Median absolute score in the first run is {magnitudes[0]:.6f}, compared with {magnitudes[1]:.6f} after randomization.", 10)
        self.note("Negative alignment", "Multiply the projected change by the gradient component by component and sum. A negative result indicates local opposition to the chosen ordering. The grid locations share cells. They do not provide independent replication.")
        self.para("The local gradient uses diffusion pseudotime. The paper’s network randomization is a different control. Neither calculation tracks individual cells.", 10.5)
        self.refs([18, 21, 22, 23, 28, 81], ("Try E12", "labE12"))

    def python(self):
        self.page("cointerpret", "Case F   /   Checks", "Reading a CellOracle result")
        self.heading("Changes between releases")
        self.para("The archived links and the independent fit use the same mouse context. Feature order, software and numerical choices can change network membership. Read the row counts below before comparing any one coefficient.")
        self.table(["Cell group", "Lab list", "Local 2,000", "Shared", "Local 10,000"],
                   [self.compare(group) for group in ("Ery_4", "MEP_0", "GMP_2")], [21, 18, 21, 17, 23])
        self.para("Entries count outgoing Gata1 targets. Shared is the size of the intersection between the release and the 2,000-cap refit. The larger filter permits more candidate links before the simulation refit.", 10, FONT, MUTED)
        self.heading("Validation across cellular contexts")
        self.para("The paper describes a predicted erythroid block and an early granulocyte effect in the mouse data. Its human comparison retained the erythroid prediction without the same granulocyte signal. The authors discuss how cell-state coverage could contribute to the difference.")
        self.note("Two controls in the paper", "Randomizing network structure asks whether the network matters. Changing Gata1 alone without propagating a downstream response asks what propagation adds. Neither control constitutes a measured cell fate. A single propagation step is a third, different condition.")
        self.heading("Complementary assays and predictions")
        self.table(["Evidence", "Approach", "Readout"], [
            ["Joint expression", "SCENIC", "Per-cell enrichment"],
            ["Candidate regions", "SCENIC+ or Pando", "Candidate triplet"],
            ["Model predictions", "CellOracle", "Model and projection"],
            ["Expression response", "Perturb-seq", "Observed contrast"]], [41, 27, 32])
        self.refs([18, 21, 22, 23, 29, 30, 31, 57])
        for i in range(0, len(self.d["walkthrough"]), 2):
            self.page("py"+str(i), "Case F   /   Python", "Follow the Python workflow" if not i else "From code to evidence", not i)
            for j, row in enumerate(self.d["walkthrough"][i:i+2], i+1):
                self.label(f"{j:02d}   /   {row['title']}")
                self.para(row["explain"], 10.7)
                self.code(row["code"])
                self.para(row["check"], 10.5, FONT, MUTED)
                self.refs(row["refs"])
                if j % 2 == 1:
                    self.divider()
            if i+2 >= len(self.d["walkthrough"]):
                self.note("Where to run this", "In the examples ZIP, celloracle_walkthrough.py checks three inputs and fits with CellOracle 0.20.0 in Python 3.10. Use O1–O9 in Rust or Python + Rust to check the exported results without fitting.")
                self.heading("Before reusing the example")
                self.para("The Morris lab publishes specific terms for noncommercial academic use. Confirm the intended use with the rights holder if needed. The example archive contains original scripts and summary data. Obtain third-party software and databases separately.")
                self.refs([21, 22, 23, 27, 28, 83], ("CellOracle topics", "lessonO01"))

    def compare(self, name):
        published = next(g for g in self.d["oracle"]["groups"] if g["cluster"] == name)
        old = {r["gene"] for r in published["factors"]["Gata1"]["targets"]}
        new = []
        for cap in ("2000", "10000"):
            group = next(g for g in self.d["simulation"]["networks"][cap] if g["cluster"] == name)
            new.append({e["gene"] for e in group["targets"]})
        return [name, len(old), len(new[0]), len(old & new[0]), len(new[1])]

    def p53_binding(self):
        self.page("p53binding", "Case B   /   Measurement", "Binding and RNA on a common clock")
        self.para("Follow a p53 peak near CDKN1A in MCF7 cells. Compare the timing of enrichment with RNA measured under two p53 inputs.", 12, SERIF, MUTED)
        site = [r for r in self.d["binding"] if r["row"] == 3205]
        pulse = [r for r in self.d["p53"] if r["gene"] == "CDKN1A" and r["hour"] <= 12]
        other = [r for r in self.d["sustained"] if r["gene"] == "CDKN1A"]
        plots = [("Normalized reads", 500, [(site, "chip", "p53 ChIP", GREEN), (site, "control", "Input", BLUE)]),
                 ("RNA in FPKM", 2700, [(pulse, "mean", "Pulsed", GREEN), (other, "fpkm", "Sustained", ORANGE)])]
        left, width = LEFT+42, WIDTH-48
        for title, high, lines in plots:
            y = self.y-126
            self.text(LEFT, self.y-10, title, 10, BOLD, MUTED)
            for j in range(3):
                self.line(left, y+50*j, RIGHT-6, y+50*j)
                self.text(left-8, y+50*j-3, high*j//2, 9, FONT, MUTED, "right")
            for t in range(0, 13, 2):
                self.text(left+width*t/12, y-14, t, 9, FONT, MUTED, "center")
            for j, (rows, key, name, color) in enumerate(lines):
                self.text(RIGHT-152+84*j, self.y-10, name, 10, BOLD, color)
                points = [(left+width*r["hour"]/12, y+100*r[key]/high) for r in rows if r[key] is not None]
                for a, b in zip(points, points[1:]):
                    self.line(*a, *b, color, 1.6)
                for x1, y1 in points:
                    self.dot(x1, y1, 2.7, color)
            self.y = y-29
        self.text(RIGHT, self.y, "Hours from exposure", 9, FONT, MUTED, "right")
        self.y -= 14
        self.para("Dots mark samples. Binding measurements end at 7.5 h and cover the pulsed condition only. Pulsed RNA averages two series. The sustained condition includes Nutlin.", 10, FONT, MUTED)
        self.table(["Signal", "Series", "Measurement", "Model R²"],
                   [["DNA enrichment", "Pulsed p53", "ChIP peak, row 3205", "Not applicable"],
                    ["CDKN1A RNA", "Pulsed p53", "Mean FPKM", f"{next(r['r2'] for r in self.d['decay'] if r['gene']=='CDKN1A'):.3f} (fit)"],
                    ["CDKN1A RNA", "Sustained p53", "Reported FPKM", f"{other[0]['r2']:.3f} (prediction)"]],
                   [25, 23, 28, 24])
        self.note("Response to a different input", "The authors applied the parameters learned under pulses to a different protein input. R² compares the model with RNA in each condition. In a separate live-cell study, transcription followed p53 pulses while p21 protein accumulated in steps.")

    def cases(self):
        for case in self.d["cases"]:
            key = case["id"]
            if key == "F":
                continue
            self.page("case"+key, "Case "+key, case["title"])
            self.para(case["heading"], 17.4, SERIF, GREEN)
            self.para(case["detail"], 11.6, FONT, MUTED, 18)
            extra = []
            if key == "A":
                self.heading("Two loci, different jobs")
                self.para("An erythroid enhancer supports BCL11A expression. BCL11A protein acts in trans at the gamma-globin promoters, repressing transcription. An enhancer allele and a promoter change affect different parts of the circuit.")
                self.code("BCL11A enhancer -> BCL11A RNA -> protein\nBCL11A protein -| gamma-globin promoter -> RNA")
                self.table(["Readout", "Numerator", "Denominator", "Fraction"],
                           [["Sites within peaks", "12", "35 motifs", "34.3%"], ["WT cuts", "2", "412 in window", "0.49%"],
                            ["D3 cuts", "89", "840 in window", "10.60%"]], [33, 21, 27, 19])
                self.note("Regional signal and local binding", "A broad CUT&RUN peak can grow while more cuts enter the exact motif. Local protection decreased in the D3 clone. The regional signal also reflects surrounding chromatin and assay accessibility.")
                self.para("In D3, 97% of cells were HbF-positive. Gamma-globin made up 77% of beta-like globin RNA. These denominators cannot be subtracted to give a treatment effect. A separate erythroid series contributes 28 paired profiles across eight populations.")
                extra = [1, 2, 3, 4]
            elif key == "B":
                self.heading("RNA after irradiation in MCF7")
                top = self.y
                x, y = LEFT+36, top-172
                for n in (0, 150, 300, 450, 600):
                    self.line(x, y+n/4, RIGHT-6, y+n/4)
                    self.text(x-7, y+n/4-3, n, 8.5, FONT, MUTED, "right")
                for hour in (0, 3, 6, 9, 12, 18, 24):
                    self.text(x+hour*(WIDTH-42)/24, y-15, hour, 8.5, FONT, MUTED, "center")
                for j, gene in enumerate(("CDKN1A", "MDM2")):
                    points = [(x+r["hour"]*(WIDTH-42)/24, y+r["mean"]/4) for r in self.d["p53"] if r["gene"] == gene]
                    color = [GREEN, ORANGE][j]
                    self.text(x+200+j*86, top-7, gene, 9.5, BOLD, color)
                    for a, b in zip(points, points[1:]):
                        self.line(*a, *b, color, 1.5)
                    for px, py in points:
                        self.dot(px, py, 2.6, color)
                self.text(LEFT, top-7, "Mean FPKM", 9, BOLD, MUTED)
                self.text(RIGHT, y-31, "Hours from exposure", 9, FONT, MUTED, "right")
                self.y = y-43
                self.para("Points show means of two replicate series. Lines connect sampled times, including the gap from 12 to 24 hours. The model in the paper uses protein as its input. TP53 RNA is a different readout.", 10, FONT, MUTED)
                self.table(["Gene", "Production term", "Loss term", "Fit R²", "After 3 h"],
                           [[r["gene"], f"{r['kp']:.4f}", f"{r['kd']:.5f}", f"{r['r2']:.3f}",
                             f"{100*(1-r['kd'])**3:.2f}%"] for r in self.d["decay"]], [22, 25, 20, 13, 20])
                self.note("Two time courses", "The final column is a calculated zero-input scenario using the fitted hourly loss term. For comparison, the observed CDKN1A mean reaches its maximum at 3 hours after irradiation. New production can continue in the observed experiment.")
                self.refs([6, 7, 91], ("Compare binding and RNA", "p53binding"))
                self.p53_binding()
            elif key == "C":
                self.heading("The GEUVADIS panel")
                self.para("The 462 GD462 profiles match individual keys in the source manifest. The panel contains 14 candidate factors and 14 responses. It illustrates a fixed network and a separate prediction task across these same profiles.")
                z = self.d["bulk"]
                scores = z["scores"]["ISG15"]
                names = [g["symbol"] for g in z["panel"]]
                use = ["ISG15", "IFIT1", "IFI44L", "IRF7", "STAT1", "STAT2"]
                self.table(["Gene", "Module", "Connectivity", "Membership", "Predicts ISG15"],
                           [[n, z["panel"][names.index(n)]["module"],
                             f"{sum(((v+1)/2)**4 for i,v in enumerate(z['corr'][names.index(n)]) if i!=names.index(n)):.3f}",
                             f"{z['panel'][names.index(n)]['kME']:.3f}",
                             f"{scores[n]:.4f}" if n in scores else "Ineligible"] for n in use], [18, 16, 21, 21, 24])
                self.para("Signed connectivity sums edge weights at power 4. Membership correlates a gene with its oriented module component. The last column is a fitted share of predictor importance, calculated separately.")
                self.note("Name the disagreement", "IFI44L is a whole-panel hub but was ineligible as a TF predictor. IRF7 leads the tree ranking for ISG15. Neither observation identifies a direct molecular mechanism.")
                self.para("A third view uses a fixed STAT1 prior. Eight of 269 eligible targets occur in the response panel. The correlation of their signed standardized mean with STAT1 RNA is 0.627. This is a limited target subset.")
                extra = [35, 37, 44, 75, 90]
            elif key == "D":
                pop = "CD14+ Monocytes"
                assay = self.d["interferon"]
                row = next(r for r in assay["results"] if r["group"] == pop and r["gene"] == "ISG15")
                self.heading("ISG15 in CD14+ monocytes")
                self.para("In batch 2 of GSE96583, 24,673 cells have a singlet call, cell label and donor label. Combine raw counts within each donor, condition and population. Sum before normalizing by each resulting library size.")
                self.table(["Sorted pair", "Control counts", "Stimulated counts", "Change"],
                           [[i+1, f"{a[1]:,} / {a[2]:,}", f"{a[4]:,} / {a[5]:,}", f"{v:+.4f}"]
                            for i, (a, v) in enumerate(zip(row["rawPairs"], row["differences"], strict=True))],
                           [18, 28, 32, 22])
                self.para("Each count is gene / library. All eight log2(1 + CPM) changes are positive. The mean is +7.2572. Omitting one donor at a time gives +7.0207 to +7.5856. This range measures sensitivity to individual donors.")
                self.note("A separate target-based score", "Of 269 eligible STAT1 targets, 249 map uniquely. The mean paired score increases by 0.6481. Compare this descriptive result with the RNA readout above. A target program is an indirect readout of regulation.")
                self.para("The two conditions are tied to two libraries. Pairing donors does not separate technical effects from a shared stimulation effect.", 10, FONT, MUTED)
                extra = [13, 14, 44, 45, 59, 90]
            else:
                self.heading("Candidate pairs and denominators")
                self.para("In the BEAR-GRN K562 archive, take the largest absolute score per ordered pair after removing self-links. Compare the methods on pairs both rank. Binding and response to perturbation define different references.")
                entries = []
                for name, r in self.d["benchmark"]["methods"].items():
                    for pool in ("full", "shared"):
                        obj = r[pool]
                        entries.append([name, pool, f"{obj['n']:,}", *["Undefined" if a is None else f"{a:.5f}" for a in obj["ap"]]])
                self.table(["Method", "Pool", "Pairs", "Binding", "Perturb.", "Joint"], entries, [21, 13, 16, 17, 16, 17])
                self.para("The last three columns show average precision. At each distinct score threshold, multiply precision by the increment in recall and add those contributions. The shared list has 409 binding matches, 25 perturbation matches and zero pairs matching both.")
                self.note("Empty reference sets", "If no joint positives are eligible, recall has a zero denominator. Assigning zero to average precision would invent a comparison. The archive supplies positive references, so nonmatches do not prove biological absence.")
                self.para("The CellOracle filename contains an E7.5 label under K562. The analysis follows the authors’ file mapping. This shared-set calculation differs from the paper’s sampled design and cannot establish which tool is generally best.")
                extra = [24, 25, 26, 77]
            self.refs(case["refs"]+extra, ("Example "+case["lab"], "lab"+case["lab"]))

    def lessons(self):
        for sec in self.d["sections"]:
            rows = [r for r in self.d["lessons"] if r["id"][0] == sec["id"]]
            for start in range(0, len(rows), 2):
                block = rows[start:start+2]
                self.page("lesson"+block[0]["id"], "Network biology", sec["title"], start==0)
                for i, r in enumerate(block):
                    self.anchor("lesson"+r["id"])
                    if i:
                        self.divider()
                    self.heading(r["title"])
                    self.para(r["point"], 11, BOLD, GREEN, 7)
                    self.para(r["body"], 10.5, gap=8)
                    self.para(r["example"], 10.5, gap=8)
                    self.para(r["limit"], 10.2, FONT, MUTED, 8)
                    self.refs(r["refs"], ("Example "+r["exercise"], "lab"+r["exercise"]))
                    if r["id"] == "M04":
                        top = self.y - 4
                        self.box(LEFT, top, WIDTH, 118)
                        self.text(W/2, top-17, "Chromosome 2   /   Erythroid DNA", 10, BOLD, GREEN, "center")
                        for x, name, color in [(W/2-64, "GATA1", GREEN), (W/2+64, "TAL1", ORANGE)]:
                            self.box(x-36, top-27, 72, 22, color, 11)
                            self.text(x, top-42, name, 11, BOLD, WHITE, "center")
                            self.line(x, top-49, x, top-64, color, 1.3)
                        for offset in (68, 74):
                            self.line(LEFT+38, top-offset, RIGHT-38, top-offset, GREEN, 1.2)
                        self.box(W/2-111, top-62, 222, 18, "#f2ce91", 3)
                        self.text(W/2, top-75, "BCL11A enhancer", 10, BOLD, INK, "center")
                        self.text(W/2, top-101, "Spacing is schematic. Simultaneous binding is unresolved.", 10, FONT, MUTED, "center")
                        self.y = top-127

    def workflows(self):
        for label, name in [("B", "From profiles to a network"), ("C", "From cells to a paired comparison")]:
            rows = [a for a in self.d["workflows"] if a["id"].startswith(label)]
            for i in range(0, len(rows), 3):
                self.page("flow"+rows[i]["id"], "Walkthrough   /   "+label, name, not i)
                for j, row in enumerate(rows[i:i+3]):
                    if j:
                        self.divider()
                    self.label("Step "+row["id"])
                    self.heading(row["title"])
                    self.para(row["step"])
                    self.para(row["check"], 10.4, FONT, MUTED)
                    self.refs(row["refs"])

    def methods(self):
        methods = self.d["methods"]
        for i in range(0, len(methods), 2):
            self.page("tool"+methods[i]["id"], "Analysis   /   Directory", "Methods and interpretation", not i)
            for j, m in enumerate(methods[i:i+2]):
                if j:
                    self.divider()
                self.anchor("tool"+m["id"])
                self.label(m["language"]+"   /   "+("Moderate workload" if m["load"]=="moderate" else "Potentially substantial workload"))
                self.heading(m["name"])
                self.para(m["goal"], 11.1, BOLD, GREEN, 7)
                for text in (m["input"]+" "+m["choices"], "Output. "+m["output"], m["risk"]):
                    self.para(text, 10.35, gap=7)
                self.para("Example. "+m["example"], 10.35, gap=7)
                self.para(m["status"].rstrip(".")+". "+m["license"], 9.7, FONT, MUTED, 7)
                self.refs(m["refs"], ("Project and documentation", m["url"]))

        self.divider()
        self.note("Compare like with like", "Put a motif score beside a region–gene score to explain their different roles. To compare predicted links numerically, evaluate both rankings with the same candidate universe, thresholds and labeling convention.")
        self.heading("A useful negative result")
        self.para("A method selector may leave you without a match. For example, a single biological sample cannot estimate between-donor variability, and an expression-only study lacks direct chromatin measurements. The next step is to identify the missing evidence.")
        self.refs([24, 30, 31, 59, 77], ("Return to the decision guide", "chooser"))

    def labs(self):
        rows = self.d["exercises"]
        for i in range(0, len(rows), 2):
            self.page("lab"+rows[i]["id"], "Reproducible analyses", "Worked examples", not i)
            for j, r in enumerate(rows[i:i+2]):
                if j:
                    self.divider()
                self.anchor("lab"+r["id"])
                self.label(r["id"]+"   /   "+r["title"])
                self.heading(r["result"])
                self.para("   ·   ".join(f"{label} = {value}" for label, value in r["rows"]), 10.1, FONT, MUTED)
                self.note("Calculation", r["solution"])
                self.para(r["trap"], 10.6)
                self.refs(r["refs"], ("Related topic", "lesson"+r["lesson"]))

    def glossary(self):
        self.page("glossary", "Reference   /   Terms", "Glossary")
        for r in self.d["glossary"]:
            height = 40 + len(wrap(r["meaning"], FONT, 10.4, WIDTH))*14
            if self.y-height<49:
                self.page("glossary"+r["id"], "Reference   /   Terms", "Glossary", False)
            self.text(RIGHT, self.y-12, "Related topic", 9.4, BOLD, GREEN, "right")
            self.link("lesson"+r["lesson"], RIGHT-80, self.y, 80, 18)
            self.para(r["name"], 12.6, SERIF, gap=4)
            self.para(r["meaning"], 10.4, FONT, MUTED, 4, leading=14)
            self.divider(10)

    def references(self):
        self.page("references", "Reference   /   Sources", "Source register")
        self.para("Reanalysis of a public file is a new calculation on the same underlying observations.", 11.4, SERIF, MUTED)
        for r in self.d["sources"]:
            title = f"[{r['id']}]   {r['title']}"
            meta = f"{r['author']}  ·  {r['venue']}  ·  {r['year']}"
            if r["doi"]:
                meta += "  ·  DOI "+r["doi"]
            content = [(title, 10.7, BOLD, GREEN), (meta, 9.35, FONT, MUTED),
                       (r["locator"]+". "+r["note"], 9.6, FONT, INK)]
            height = 24+sum(size*1.29*len(wrap(txt, face, size, WIDTH)) for txt, size, face, _ in content)
            if self.y-height < 48:
                self.page("refs"+str(r["id"]), "Reference   /   Sources", "Source register", False)
            self.anchor("src"+str(r["id"]))
            top = self.y
            for text, size, face, color in content:
                self.para(text, size, face, color, gap=4, leading=size*1.29)
                if face == BOLD:
                    self.link(r["url"], LEFT, top+2, WIDTH, top-self.y+2)
            self.line(LEFT, self.y-2, RIGHT, self.y-2)
            self.y -= 12
        if self.y < 318:
            self.page("scope", "Reference   /   Methods", "How to audit a result")
        else:
            self.divider()
            self.heading("How to audit a result")
        self.para("To trace an observation, match the source number to its paper or deposit. The evidence tables use the same IDs. The input manifest identifies the files actually examined, including archived members and checksums.")
        self.note("Check the calculation", "See the examples README for Python, R, Rust or Python + Rust. Compare output with expected.txt. E11 uses the released network. E12 recalculates the independent projection scores. Fitting the original model is a separate Python workflow.")
        self.para("The BEAR-GRN summaries adapt data credited to Karamveer K and colleagues, Zenodo 20704929, CC BY 4.0. They change the candidate universe, deduplicate links and recompute reference agreement. Other data and software keep their own terms.", 10.5, FONT, MUTED)
        self.refs([23, 24, 25, 26, 27], ("Return to contents", "contents"))


def guide(data):
    fonts()
    book = Book(data)
    book.cover()
    book.contents()
    book.chooser()
    book.feature()
    book.simulation()
    book.python()
    book.cases()
    book.lessons()
    book.workflows()
    book.methods()
    book.labs()
    book.glossary()
    book.references()
    book.finish()
    book.c.save()
    return book.out.getvalue()
