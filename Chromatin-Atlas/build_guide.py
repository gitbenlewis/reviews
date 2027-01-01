"""Typeset the standalone reference guide with internal destinations and source links."""

from collections import Counter
from io import BytesIO
from math import floor, log1p
from pathlib import Path
from zipfile import Path as ZipPath, ZipFile

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from examples.analyze import calculate

W, H, M = 612, 792, 45
WIDTH = W - 2 * M
NAVY, INK, TEAL, GRAY = "#0a2032", "#1b3846", "#026d64", "#536773"
MINT, PAPER, PALE, LINE = "#90e5d2", "#f9faf7", "#e6f3ef", "#d6e3e0"
ORANGE, BLUE, PURPLE = "#a64d19", "#355d9e", "#6c529e"
COLORS = dict(F=TEAL, A=TEAL, H=ORANGE, M=PURPLE, D=BLUE, I=TEAL)
SANS, BOLD, SERIF, ITALIC = "AtlasSans", "AtlasBold", "AtlasSerif", "AtlasItalic"


def register():
    for alias, mac, linux in ((SANS, "Arial", "LiberationSans-Regular"),
                              (BOLD, "Arial Bold", "LiberationSans-Bold"),
                              (SERIF, "Georgia", "LiberationSerif-Regular"),
                              (ITALIC, "Georgia Italic", "LiberationSerif-Italic")):
        f = Path("/System/Library/Fonts/Supplemental", mac + ".ttf")
        if not f.is_file():
            f = Path("/usr/share/fonts/truetype/liberation2", linux + ".ttf")
        pdfmetrics.registerFont(TTFont(alias, str(f)))


def clean(s):
    return str(s).replace("⁶", "6").replace("\u00a0", " ")


def split(s, width, size, font=SANS):
    return simpleSplit(clean(s), font, size, width)


class Book:
    def __init__(self, data, results):
        register()
        self.d = data
        self.results = results
        self.refs = {r["id"]: r["number"] for r in data["sources"]}
        self.buffer = BytesIO()
        self.c = Canvas(self.buffer, pagesize=(W, H), invariant=1, pageCompression=1)
        self.c.setTitle("Chromatin and epigenomics | Chromatin Atlas")
        self.c.setAuthor("Benjamin Lewis")
        self.c.setSubject("Public NGS measurements, quality control and interpretation")
        self.n = 0
        self.y = 0
        self.color = TEAL
        self.key = ""

    def box(self, x, top, width, height, color, radius=0):
        self.c.setFillColor(HexColor(color))
        self.c.roundRect(x, H-top-height, width, height, radius, stroke=0, fill=1)

    def text(self, value, x, y, size=11, font=SANS, color=INK, dest=None, url=None, max_width=None):
        s = clean(value)
        width = pdfmetrics.stringWidth(s, font, size)
        if width > (max_width if max_width is not None else W-M-x) + .8 or y > H-20:
            raise ValueError(f"Guide overflow on {self.key}, y={y} w={width:.1f}: {s}")
        self.c.setFillColor(HexColor(color))
        self.c.setFont(font, size)
        self.c.drawString(x, H-y, s)
        rect = (x, H-y-3, x+width, H-y+size)
        if dest:
            self.c.linkRect("", dest, rect, relative=0, thickness=0)
        if url:
            self.c.linkURL(url, rect, relative=0, thickness=0)
        return x + width

    def para(self, s, size=11.3, width=WIDTH, x=M, step=16, color=INK, font=SANS, **kw):
        for line in split(s, width, size, font):
            self.text(line, x, self.y, size, font, color, max_width=width, **kw)
            self.y += step

    def anchor(self, name):
        self.c.bookmarkPage(name)

    def page(self, key, heading, section, color=TEAL, outline=False):
        if self.n:
            if self.y > 749:
                raise ValueError(f"Vertical overflow on {self.key}: {self.y}")
            self.c.showPage()
        self.n += 1
        self.key = key
        self.color = color
        self.anchor(key)
        if outline:
            self.c.addOutlineEntry(heading, key)
        self.box(0, 0, W, H, PAPER)
        self.box(0, 0, W, 5, color)
        self.text("CHROMATIN    /    ATLAS", M, 37, 9, BOLD, NAVY, "contents")
        self.text(section.upper(), 327, 37, 8.5, BOLD, color)
        self.box(M, 51, WIDTH, 1, LINE)
        self.box(M, 747, WIDTH, 1, LINE)
        self.text("Contents", M, 767, 9, BOLD, color, "contents")
        self.text("Sources", M+65, 767, 9, BOLD, color, "sources")
        self.text("Reviewed    /    28 December 2026", 236, 767, 9, SANS, GRAY)
        self.text(f"{self.n:03}", 548, 767, 10, BOLD, color)
        self.y = 96
        self.para(heading, 25, step=30, font=SERIF, color=NAVY)
        self.y += 4

    def label(self, s):
        self.text(s.upper(), M, self.y, 9.5, BOLD, self.color)
        self.y += 21

    def refs_line(self, ids, y=721, x=M):
        x = self.text("Sources  ", x, y, 9.5, BOLD, GRAY)
        for k in dict.fromkeys(ids):
            n = self.refs[k]
            x = self.text(f"[{n}]", x+5, y, 10, BOLD, self.color, f"src-{n}")

    def grid(self, header, rows, widths, size=10.5, height=26):
        for i, row in enumerate([header, *rows]):
            self.box(M, self.y-15, sum(widths), height, NAVY if not i else "#eef3f1" if i % 2 else "#ffffff")
            x = M+8
            for value, width in zip(row, widths, strict=True):
                self.text(value, x, self.y+1, size, BOLD if i == 0 else SANS,
                          "#ffffff" if not i else INK, max_width=width-13)
                x += width
            self.y += height
        self.y += 12

    def cover(self, art):
        self.c.bookmarkPage("cover")
        self.n = 1
        self.box(0, 0, W, H, NAVY)
        self.text("CHROMATIN   /   ATLAS", M, 59, 11, BOLD, MINT)
        self.text("REFERENCE GUIDE     01", 434, 59, 10, BOLD, MINT)
        self.box(M, 76, WIDTH, 1, "#385567")
        self.text("Chromatin &", M, 166, 60, SERIF, "#faf8ef")
        self.text("epigenomics", M, 230, 60, ITALIC, MINT)
        self.y = 274
        self.para("Benjamin Lewis    /    Selected methods review", 11.5, color=MINT, font=BOLD)
        self.y = 316
        self.para("In the K562 β-globin region, two ATAC-seq intervals overlap the HBG1 transcript. Only one summit falls inside it.", 14, width=440, step=19, color="#e3edef")
        self.text("The boundary at HBG1    >", M, 368, 11.5, BOLD, MINT, "locus")
        self.c.drawImage(ImageReader(BytesIO(art)), 227, 119, 338, 338, mask="auto")
        for i, (title, target) in enumerate([("Chromatin accessibility", "A01"), ("Histone modifications", "H01"),
                                            ("DNA methylation", "M01"), ("3D genome structure", "D01")]):
            self.text(f"0{i+1}", M, 401+i*43, 10, BOLD, MINT, target)
            self.text(title, M+26, 401+i*43, 13.2, SANS, "#ffffff", target)
        self.text("PDB 1KX5  /  Illustrative colors", 357, 690, 9, SANS, MINT, f'src-{self.refs["pdb"]}')
        self.box(M, 714, WIDTH, 1, "#385567")
        self.text("Evidence through 28 Dec 2026", M, 750, 9, BOLD, "#c8dcdc")
        self.text("Scientific reviews", 226, 750, 9, BOLD, MINT, url="https://gitbenlewis.github.io/reviews/")
        self.text("Methods & sources", 337, 750, 9, BOLD, MINT, url="https://gitbenlewis.github.io/reviews/#methodology")
        self.text("Open contents   >", 475, 750, 10, BOLD, MINT, "contents")
        self.y = 0

    def contents(self):
        self.page("contents", "How to use this guide", "Reference map", outline=True)
        self.y += 22
        parts = [("01", "A close look at K562", "locus", "Measurements in one region")]
        for i, group in enumerate(self.d["guide"]["groups"], 2):
            first = group["id"] + "01"
            ids = [x["id"] for x in self.d["lessons"] if x["id"][0] == group["id"]]
            parts.append((f"{i:02}", group["title"], first, f"{first} – {ids[-1]}"))
        parts.extend([("08", "Case studies", "C01", "C01 – C12"),
                      ("09", "Worked calculations", "X01", "X01 – X20"),
                      ("10", "Assay index", "methods", "Method, observable and caveat"),
                      ("11", "Mark guide", "marks", "Selected states by protein"),
                      ("12", "Glossary", "glossary", "Terms and topic links"),
                      ("13", "Sources", "sources", "Numbered public references")])
        for number, title, dest, hint in parts:
            self.text(number, M, self.y, 10, BOLD, TEAL, dest)
            self.text(title, M+37, self.y, 13, BOLD, NAVY, dest)
            self.text(hint, M+316, self.y, 10.2, SANS, GRAY, dest)
            self.box(M, self.y+10, WIDTH, .7, LINE)
            self.y += 31
        self.y += 15
        self.label("Reading boundary")
        self.para("The examples compare public cell-line files and aggregate results. Replicate-level reanalysis is outside the scope of the guide. The HTML reader provides the full residue lookup, filters and coverage tables. Its ZIP downloads include the original field definitions, attributions and runnable examples.", size=10.8, color=GRAY)

    def dashboards(self):
        self.page("locus", "Five signals in the β-globin region", "K562    /    Locus", outline=True)
        locus = self.d["locus"]
        self.para("GRCh38, chr11:5,230,001–5,310,000. The BED interval [5,230,000, 5,310,000) covers the same 80 kb. Cell composition and handling can differ across K562 experiments.")
        self.y += 12
        self.label("Fold change over control  /  100 bp means, separate scales")
        palette = [TEAL, ORANGE, BLUE, PURPLE, "#55742b"]
        for t, shade in zip(locus["tracks"], palette, strict=True):
            values = t["values"]
            ymax = floor(max(values))+1
            self.text(t["title"], M, self.y+17, 11.2, BOLD, shade)
            self.text(f"0–{ymax}×", M, self.y+33, 9, SANS, GRAY)
            left = M+90
            width = (WIDTH-90) / len(values)
            for j, value in enumerate(values):
                h = 41 * value / ymax
                self.box(left+j*width, self.y+42-h, width+.04, h, shade)
            self.box(left, self.y+42, WIDTH-90, .5, LINE)
            self.y += 57
        self.text("5,230,001 bp", M+90, self.y, 9, SANS, GRAY)
        self.text("5,270,000", 327, self.y, 9, SANS, GRAY)
        self.text("5,310,000", 523, self.y, 9, SANS, GRAY)
        self.y += 41
        self.label("Overlap among call sets")
        x = self.results["X20"]
        self.para(f"ATAC and H3K27ac share {x[1]:,} of {x[0]:,} ATAC-covered bases ({x[2]:.2f}%). "
                  f"Adding H3K4me3 leaves {x[3]:,} bases. This establishes overlap of the chosen maps. "
                  "Cell-level co-occurrence and regulatory effects need additional evidence.")
        self.y += 8
        self.para("H3K27me3 has measurable signal here despite the absence of overlapping peak calls.", size=10.6)
        self.y += 6
        self.label("Two intervals, one summit inside HBG1")
        self.para("The reverse-strand transcript ENST00000330597.5 spans [5,248,268, 5,249,857) in BED coordinates. Peak_9228 starts at 5,249,508 and spans the transcription start. Its summit at 5,249,958 lies 102 bp upstream. The other summit at 5,249,272 lies inside the transcript.", size=10.3, step=14)
        self.text("ENCFF333TAT   /   K562 ATAC-seq", M, 701, 10, BOLD, TEAL, url="https://www.encodeproject.org/files/ENCFF333TAT/")
        self.text("Reproduce the intersection   >   X20", M+266, 701, 10, BOLD, TEAL, "X20")
        self.refs_line(["ens"]+[k for t in locus["tracks"] for k in (t["id"], t["signal"])], y=727)

        self.page("atac", "Quality across ATAC-seq libraries", "K562    /    ATAC-seq")
        self.para("These three biological replicate alignments share a pooled pseudoreplicated peak file. "
                  "Read each quality score with its own unit and denominator.")
        self.y += 21
        files = self.d["files"]["files"]
        bams = ["ENCFF534DCE", "ENCFF128WZG", "ENCFF077FBI"]
        rows = []
        for j, key in enumerate(bams):
            v = files[key]["qc"]
            rows.append([key, f'{v["mito_reads"]:,}', f'{v["non_mito_reads"]:,}',
                         f'{self.results["X03"][5+j]:.2f}%', f'{v["tss_enrichment"]:.2f}'])
        self.grid(["File with QC", "Mito reads", "Non-mito", "Mito fraction", "TSS"], rows,
                  [117, 113, 113, 103, 76])
        self.para("Replicate 2 has the highest mitochondrial fraction and the highest transcription start "
                  "site enrichment. Inspect library complexity, insert sizes, usable nuclear fragments and "
                  "replicate concordance before ranking samples.")
        self.y += 25
        self.label("One interval, three summits")
        s, e = locus["tracks"][0]["peaks"][0][:2]
        self.box(M, self.y+23, WIDTH, 12, "#b8e4da", 4)
        for position in self.results["X02"]:
            x = M+WIDTH*(position-s)/(e-s)
            self.box(x-1.4, self.y+11, 2.8, 34, TEAL)
            self.text(f"+{position-s}", x-13, self.y+5, 10, BOLD, TEAL)
            self.text(f"{position:,}", x-24, self.y+60, 10, SANS, NAVY)
        self.y += 96
        self.para(f"The zero-based interval [{s:,}, {e:,}) has three peak calls. Add the summit offset "
                  "to the start for a local maximum. When measuring base coverage, include each base once.")
        self.y += 20
        self.label("Three denominators")
        x = self.results["X03"]
        self.para(f"The window has {x[0]} rows and {x[1]} distinct spans. The union covers {x[3]:.2f}% "
                  f"of 80 kb. The pooled file reports {x[4]:.2f}% FRiP among eligible read observations. "
                  "ENCODE combines two alignment passes. Replicate 2 has 38,392,399 mitochondrial reads among 259,578,195 mapped reads before final filtering.")
        self.text("Summits and shared intervals   >   C02", M, 685, 10.5, BOLD, TEAL, "C02")
        self.refs_line(["ENCSR868FGK", "ENCFF333TAT", *bams, "eAT", "frip", "encode-mito"])

        self.page("levels", "Two levels of histone evidence", "K562    /    Histones", ORANGE)
        self.para("Protein-level records annotate a chemical state at a residue. To place that state on "
                  "chromatin, look for a suitable sample, reagent, genomic measurement and processing record.")
        self.y += 12
        self.label("Human H3.1    /    P68431")
        p = self.d["sites"]["proteins"]["P68431"]
        for i, letter in enumerate(p["sequence"][:32]):
            left = M+i*16.2
            mark = i in (4, 9, 27)
            self.box(left, self.y-8, 15.5, 22, ORANGE if mark else "#f1e7de", 2)
            self.text(letter, left+4, self.y+7, 9.5, BOLD, "#ffffff" if mark else INK)
            self.text(i, left+3, self.y+26, 7, SANS, GRAY)
        self.y += 56
        self.para("Site row shown. The initiator methionine is labeled 0 in this workbook. "
                  "K4 is sequence K5 and K27 is sequence K28. A meX entry leaves the methyl state unresolved.")
        self.y += 23
        self.label("CHHM inventory    /    article and workbook")
        p = {r["key"]: r["value"] for r in self.d["reported"]}
        q = Counter(row[6] for row in self.d["sites"]["rows"])
        group = [("3", "Low-throughput support", "ltp"), ("2", "High-throughput only", "htp"),
                 ("1a", "Database inference", "isd"), ("1b", "Additional author inference", "iss")]
        rows = [["CL"+level, desc, f"{p[k]:,}", f"{q[level]:,}"] for level, desc, k in group]
        rows.append(["Total", "Two counting conventions", f'{self.results["X07"][2]:,}', f'{sum(q.values()):,}'])
        self.grid(["Class", "Evidence", "Paper entries", "Labeled cells"], rows, [72, 238, 107, 105])
        x = self.results["X07"]
        self.para(f"Omitting {x[5]:,} broad methyl labels gives {x[6]:,} entries but misses seven class counts. "
                  "At 16 sites the broad label has stronger evidence than every narrower label. Keeping it "
                  "and omitting the sole narrower CL1a inference there matches all 20 counts in Table 2. "
                  "This post hoc check cannot identify the authors’ rule or confirm a chemical subtype.")
        self.y += 16
        self.para("CHHM adapted from Ma, Ding, Xu and Poon (2024) under CC BY 4.0. Transcribed "
                  "workbook labels, sequences and style codes. The K562 example is an independent comparison.",
                  size=10.3, color=GRAY, url="https://creativecommons.org/licenses/by/4.0/")
        self.text("Find the source numbering   >   X06", M, 686, 10.5, BOLD, ORANGE, "X06")
        self.text("Compare the totals   >   X07", 350, 686, 10.5, BOLD, ORANGE, "X07")
        self.refs_line(["chhm", "manual", "chwb", "ab", "ENCFF038DDS"])

        self.page("chemistry", "Cytosines with shared readouts", "K562    /    DNA methylation", PURPLE)
        self.para("Expected sequence letters on the original cytosine-bearing strand under ideal conversion. "
                  "Actual efficiency, protection and the contribution of rare oxidized bases require controls.")
        self.y += 22
        ch = self.d["chemistries"]
        self.grid(["Assay", "C", "5mC", "5hmC", "5fC", "5caC"], [[v["id"], *v["states"]] for v in ch],
                  [133, 70, 75, 88, 78, 78], height=22)
        self.para("Conventional bisulfite (BS) retains 5mC and 5hmC as C. In TAPS those states typically "
                  "read as T. Compare matched BS and oxBS to estimate 5hmC. Preserve the uncertainty in "
                  "subtraction. MAB-seq assumes eligible, efficiently labeled CpGs.")
        self.y += 19
        self.label("K562  /  keep both strands separate")
        for n, count in zip((1, 5, 10), self.results["X12"], strict=True):
            self.text(f"At least {n}×", M, self.y, 10.5, BOLD, INK)
            self.box(M+88, self.y-10, 329, 10, "#e8e2f6")
            self.box(M+88, self.y-10, 329*count/self.results["X12"][0], 10, PURPLE)
            self.text(f"{count:,} keys", 480, self.y, 10.5, SANS, PURPLE)
            self.y += 20
        self.y += 7
        self.para("Minimum coverage is applied in both WGBS files. Reference CG is required. "
                  "Changing the threshold changes the set being averaged. The source stores integer percentages.")
        self.refs_line(list(dict.fromkeys(k for v in ch for k in v["sources"]))[:10], 695)
        self.refs_line(["ENCFF750NZN", "ENCFF610YDF", "mab", "redbs", "mchem", "ace"])

        self.page("matrix", "View the same contact three ways", "K562    /    Genome structure", BLUE)
        self.para("GRCh38 chr11:5,000,001–5,500,000. Rows and columns increase from 5.0 to 5.5 Mb. "
                  "Each pixel spans two 5 kb bins. Symmetry mirrors the upper triangle.")
        self.y += 17
        self.maps(self.d["contacts"][0])
        self.para("Raw and balanced maps use independent logarithmic color scales. Local observed/expected "
                  "uses blue below one, white at one and red at or above two. Gray marks an undefined ratio. The square selects the midpoint bins of loop 1.")
        self.y += 18
        self.label("Follow the transformations")
        self.para("For each pair, divide the raw count by the product of the two published SCALE factors. "
                  "Divide the balanced value by the mean at the same genomic separation in this window, "
                  "including recorded zeroes. Distant diagonals have few observations.")
        self.y += 22
        self.label("Change the resolution")
        totals = [sum(map(sum, m["triangle"])) for m in self.d["contacts"]]
        self.para(f"At 5 kb the upper triangle contains {totals[0]:,} contacts. At 10 kb it contains "
                  f"{totals[1]:,}. Count each unordered pair once. The diagonal includes events whose two ends "
                  f"fall in one bin. Loop 1 has {self.d['locus']['loopObserved'][0]} contacts at its reported "
                  "10 kb anchor width. Each 5 kb midpoint bin covers only half an anchor.")
        self.text("Overlap of loop anchors   >   C10", M, 685, 10.5, BOLD, BLUE, "C10")
        self.refs_line(["ENCFF080DPJ", "ENCFF134HIZ", "ENCFF173VDJ", "cool"])

    def maps(self, m):
        n = len(m["triangle"])
        weights = m["scale"]
        bal = [[v / (weights[i]*weights[i+j]) for j, v in enumerate(row)] for i, row in enumerate(m["triangle"])]
        expected = [sum(bal[i][j] for i in range(n-j))/(n-j) for j in range(n)]
        ratio = [[v/expected[j] if expected[j] else None for j, v in enumerate(row)] for row in bal]
        names = ("Counts", "Balanced", "Local ratio")
        # Use a one-pixel cell per bin to preserve matrix values in a compact raster.
        from PIL import Image
        for idx, values in enumerate([m["triangle"], bal, ratio]):
            left = M + 179*idx
            self.text(names[idx], left, self.y, 10.5, BOLD, INK)
            mx = max(x for row in values for x in row if x is not None)
            palette = ([(45,92,164), (248,248,235), (170,44,62)] if idx == 2 else
                       [(250,246,232), (238,126,75), (79,24,61)])
            rgb = []
            for i in range(n):
                for j in range(n):
                    value = values[min(i,j)][abs(j-i)]
                    if value is None:
                        rgb.append((130,134,145))
                        continue
                    t = min(2, value) if idx == 2 else log1p(value)/log1p(mx)*2
                    a = min(1, floor(t))
                    rgb.append(tuple(round(x+(t-a)*(y-x)) for x, y in zip(palette[a], palette[a+1])))
            im = Image.new("RGB", (n,n))
            im.putdata(rgb)
            self.c.drawImage(ImageReader(im), left, H-self.y-173, 164, 164)
            s, e, t, u = self.d["locus"]["loops"][0]
            row = ((s+e)//2 - m["start"])//m["binsize"]
            col = ((t+u)//2 - m["start"])//m["binsize"]
            self.c.setStrokeColor(HexColor(NAVY))
            self.c.rect(left+(col+.5)*164/n-3, H-self.y-9-(row+.5)*164/n-3, 6, 6)
        self.y += 199

    def result_line(self, lab):
        return "   ·   ".join(
            field["label"] + " " + format(value, f',.{field["decimals"]}f') + field["unit"]
            for field, value in zip(lab["fields"], self.results[lab["id"]], strict=True)
        )

    def lessons(self):
        groups = {g["id"]: g["name"] for g in self.d["guide"]["groups"]}
        labs = {l["id"]: l for l in self.d["exercises"]}
        for row in self.d["lessons"]:
            key = row["id"]
            label = groups[key[0]]
            self.page(key, row["title"], f"{label}   /   {key}", COLORS[key[0]])
            if key.endswith("01"):
                self.c.addOutlineEntry(label, key)
            self.c.addOutlineEntry(f"{key}   {row['title']}", key, level=1)
            self.para(row["lead"], 14.5, step=19, font=ITALIC, color=self.color)
            self.y += 16
            for field, title in [("read", "Measurement"), ("decide", "Analysis"), ("risk", "Limits")]:
                self.label(title)
                self.para(row[field], size=11.3, step=16)
                self.y += 13
            lab = labs[row["lab"]]
            self.y += 4
            self.box(M, self.y-13, WIDTH, 1, LINE)
            self.label("Related calculation")
            self.para(lab["lead"], 11.3, step=16)
            self.y += 6
            self.para(self.result_line(lab), 10.6, step=15, font=BOLD, color=TEAL)
            if self.y > 636:
                raise ValueError(f"Topic too long on {key}: {self.y}")
            self.box(M, 646, WIDTH, 47, PALE, 5)
            self.text("METHOD AND RESULTS    /    "+lab["id"], M+13, 665, 8.5, BOLD, TEAL, lab["id"])
            self.text(lab["title"]+"   >", M+13, 682, 11, BOLD, NAVY, lab["id"])
            self.refs_line(row["sources"])

    def cases(self):
        for i, case in enumerate(self.d["cases"]):
            self.page(case["id"], case["title"], "Case study    /    "+case["id"], ORANGE)
            if i == 0:
                self.c.addOutlineEntry("Case studies", case["id"])
            self.c.addOutlineEntry(case["title"], case["id"], level=1)
            self.para(case["opening"], 12, step=17)
            self.y += 21
            for note in case["observations"]:
                self.para(note["heading"], 14, step=19, font=BOLD, color=NAVY)
                self.y += 6
                self.para(note["text"], 12, step=17)
                self.y += 21
            self.label("Worked calculations")
            for lab in self.d["exercises"]:
                if lab["id"] in case["labs"]:
                    self.text(lab["title"]+"   >", M, self.y, 11.5, BOLD, self.color, lab["id"])
                    self.y += 20
                    self.para(self.result_line(lab), 10.6, step=15.2)
                    self.y += 8
            if self.y > 670:
                raise ValueError(f"Case too long on {self.key}: {self.y}")
            self.refs_line(case["sources"])

    def exercises(self):
        for j, lab in enumerate(self.d["exercises"]):
            key = lab["id"]
            self.page(key, lab["title"], "Calculation    /    "+key, BLUE)
            if j == 0:
                self.c.addOutlineEntry("Worked calculations", key)
            self.c.addOutlineEntry(f"{key}   {lab['title']}", key, level=1)
            self.para(lab["lead"], 14, step=19, font=ITALIC, color=BLUE)
            self.y += 14
            self.label("Method")
            self.para(lab["method"])
            self.y += 20
            rows = []
            for field, value in zip(lab["fields"], self.results[key], strict=True):
                shown = format(value, f',.{field["decimals"]}f')+field["unit"]
                rows.append([field["label"], shown])
            self.grid(["Quantity", "Result"], rows, [343, 179], height=22)
            self.label("Interpretation")
            self.para(lab["read"])
            self.y += 11
            reported = [r for r in self.d["reported"] if r["lab"] == key]
            if reported:
                self.para(reported[0]["locator"], 10, color=GRAY, step=14)
                self.para("   ·   ".join(f'{r["label"]} {r["value"]:,}' for r in reported), 10, color=GRAY, step=14)
            if self.y > 628:
                raise ValueError(f"Exercise too long on {key}: {self.y}")
            self.box(M, 633, WIDTH, 62, "#e8eff7", 5)
            self.text("Extract the ZIP. Follow README.md for Rust setup, then choose one command.", M+11, 650, 10, SANS, INK)
            self.text(f"python3 analyze.py {key}", M+11, 667, 10, BOLD, BLUE)
            self.text(f"Rscript --vanilla analyze.R {key}", M+324, 667, 10, BOLD, BLUE)
            self.text(f"cargo run --locked --manifest-path rust/Cargo.toml -- {key}", M+11, 684, 10, BOLD, BLUE, max_width=301)
            self.text(f"python3 -B python_rust.py {key}", M+324, 684, 10, BOLD, BLUE)
            self.refs_line(lab["sources"])

    def directory(self, name, heading, group, records, color):
        part = 0
        for title, desc, source_ids, key in records:
            heading_lines = split(title, WIDTH, 12, BOLD)
            body_lines = split(desc, WIDTH, 10.5)
            height = len(heading_lines)*16+len(body_lines)*14+19+(19 if source_ids else 0)
            if not part or self.y+height > 740:
                part += 1
                self.page(name if part == 1 else f"{name}-{part}", heading, group+f"    /    {part:02}",
                          color, outline=part == 1)
                self.y += 7
            self.para(title, 12, font=BOLD, step=16, color=color, dest=key or None)
            self.para(desc, 10.5, step=14)
            if source_ids:
                self.refs_line(source_ids, self.y+1)
                self.y += 19
            self.box(M, self.y-5, WIDTH, .6, LINE)
            self.y += 19

    def catalogs(self):
        for key, section, label, color in [("assays", "methods", "Assay index", TEAL),
                                           ("structure", "structure", "Contacts and spatial methods", BLUE)]:
            rows = [(r["name"]+"    /    "+r["group"], r["alias"]+". "+r["measure"]+" "+r["check"],
                     r["sources"], r["lesson"]) for r in self.d[key]]
            self.directory(section, label, "Methods", rows, color)
        rows = [(r["name"]+"    /    "+r["protein"]+"    /    "+r["meaning"], r["note"], r["sources"], "H02")
                for r in self.d["histones"]["primers"]]
        rows += [(r["name"], r["context"]+". "+r["note"], r["sources"], "H07")
                 for r in self.d["histones"]["extensions"]]
        self.directory("marks", "Mark guide", "Selected states", rows, ORANGE)
        terms = [(r["name"]+"    /    "+r["lesson"], r["definition"], [], r["lesson"]) for r in self.d["guide"]["terms"]]
        self.directory("glossary", "Glossary", "Definitions", terms, TEAL)

    def sources(self):
        part = 0
        for s in self.d["sources"]:
            key = "src-"+str(s["number"])
            title = f'[{s["number"]}]    {s["title"]}'
            meta = "  ·  ".join(filter(None, [s["by"], s["venue"], s["year"]]))
            if s["doi"]:
                meta += "   /   doi:"+s["doi"]
            if s["related"]:
                meta += f'   /   See [{self.refs[s["related"]]}]'
            height = (len(split(title, WIDTH, 10.7, BOLD))*14+len(split(meta, WIDTH, 9.5))*13+
                      len(split(s["locator"], WIDTH, 9.5))*13+23)
            if not part or self.y+height > 746:
                part += 1
                self.page("sources" if part == 1 else "sources-"+str(part), "Sources and records",
                          f"References   /   {part:02}", TEAL, outline=part == 1)
            self.c.bookmarkHorizontalAbsolute(key, H-self.y+15)
            self.para(title, 10.7, font=BOLD, color=TEAL, step=14, url=s["url"])
            self.para(meta, 9.5, step=13, color=NAVY)
            self.para(s["locator"], 9.5, step=13, color=GRAY)
            self.box(M, self.y+1, WIDTH, .6, LINE)
            self.y += 23

    def finish(self):
        self.c.showPage()
        self.c.save()
        return self.buffer.getvalue()


def make_guide(data, art, examples):
    with ZipFile(BytesIO(examples)) as archive:
        results = calculate(ZipPath(archive, "data/"))
    book = Book(data, results)
    book.cover(art)
    book.contents()
    book.dashboards()
    book.lessons()
    book.cases()
    book.exercises()
    book.catalogs()
    book.sources()
    return book.finish()
