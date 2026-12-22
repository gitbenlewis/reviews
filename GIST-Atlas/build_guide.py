"""Print the GIST Atlas from the same validated, ordered evidence as the offline reader."""

from io import BytesIO
from math import cos, dist, log10, radians, sin, sqrt
from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


W, H = letter
L, R = 43, W - 43
WIDTH = R - L
BOTTOM = 738
DATE = "22 December 2026"
INK = HexColor("#222b3f")
PAPER = HexColor("#fbf9f5")
PLUM = HexColor("#733652")
RUST = HexColor("#ac442f")
TEAL = HexColor("#08675e")
BLUE = HexColor("#38578b")
MUTED = HexColor("#4c586b")
RULE = HexColor("#cbcbd1")
BLUSH = HexColor("#f5e7ec")
MINT = HexColor("#e1f1eb")
SKY = HexColor("#e9eff9")
PEACH = HexColor("#f8e7dc")
BODY, BOLD, SERIF = "GistSans", "GistBold", "GistSerif"

# The first value is the chapter in the reader. Several chapters span two plates.
PAGES = [
    ("", "Gastrointestinal stromal tumors"),
    ("", "Contents and reading routes"),
    ("01", "Where the tumor begins"),
    ("02", "Reading the biopsy"),
    ("03", "What the stain can establish"),
    ("04", "KIT across the membrane"),
    ("05", "A single residue in PDGFRA"),
    ("06", "When mitochondria lose a function"),
    ("07", "Beyond KIT and PDGFRA"),
    ("08", "How a lineage signal persists"),
    ("09", "Two views of the KIT pocket"),
    ("09", "Which protein is in the crystal?"),
    ("10", "Counting specimens and people"),
    ("11", "Site, size and risk after surgery"),
    ("12", "Margins, rupture and resection"),
    ("13", "What adjuvant trials measured"),
    ("13", "Starting a new clock at year three"),
    ("14", "Imatinib in advanced disease"),
    ("15", "Who entered the response count?"),
    ("16", "Comparisons after imatinib"),
    ("17", "The added effect in PEAK"),
    ("18", "Who enters a safety analysis?"),
    ("18", "Reading a US approval"),
    ("19", "From early signals to trial designs"),
    ("20", "Resistance across lesions"),
    ("21", "Diameter, density and new growth"),
    ("22", "Following the plasma denominator"),
    ("23", "Reproducing a genomic count"),
    ("24", "Case rounds / At diagnosis"),
    ("24", "Case rounds / Across time"),
    ("", "How to audit a result"),
]
GROUPS = [(3, 10, "Pathology and biology", PLUM), (11, 15, "Structures, cohorts and risk", TEAL),
          (16, 24, "Clinical evidence", RUST), (25, 31, "Progression and case rounds", BLUE)]


def register_fonts():
    folder = Path("/System/Library/Fonts/Supplemental")
    files = ("Arial.ttf", "Arial Bold.ttf", "Georgia.ttf")
    if not folder.exists():
        folder = Path("/usr/share/fonts/truetype/liberation2")
        files = ("LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf", "LiberationSerif-Regular.ttf")
    for name, filename in zip((BODY, BOLD, SERIF), files):
        pdfmetrics.registerFont(TTFont(name, str(folder / filename)))


def span(value, size=11.5, font=BODY):
    return pdfmetrics.stringWidth(str(value), font, size)


def difference(a, b):
    return tuple(x-y for x, y in zip(a, b))


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def unit(v):
    length = sqrt(dot(v, v))
    return tuple(x/length for x in v)


class Guide:
    """Coordinates run down from the top of a letter page. Prose and tables wrap by font metrics."""

    def __init__(self, data, stream):
        self.pdf = Canvas(stream, pagesize=letter, invariant=1, pageCompression=1, initialFontName=BODY, lang="en-US")
        self.pdf.setTitle("GIST Atlas | Gastrointestinal stromal tumors")
        self.pdf.setCreator("GIST Atlas")
        self.pdf.setAuthor("GIST Atlas")
        self.pdf.setSubject("Educational review of evidence through " + DATE)
        self.pdf.setDateFormatter(lambda *_: "D:20261222120000Z")
        self.data = data
        self.sources = {s["id"]: i for i, s in enumerate(data["sources"], 1)}
        self.cited = {}
        self.page = 0

    def text(self, x, y, value, size=11.5, font=BODY, color=INK, align="left"):
        width = span(value, size, font)
        if align == "right":
            x -= width
        elif align == "center":
            x -= width / 2
        if x < L-1 or x + width > R+1:
            raise ValueError(f"Outside text area on page {self.page}: {value}")
        self.pdf.setFont(font, size)
        self.pdf.setFillColor(color)
        self.pdf.drawString(x, H-y, str(value))

    def para(self, x, y, text, width=WIDTH, size=11.5, step=15.4, color=INK, font=BODY):
        for part in simpleSplit(text, font, size, width):
            if span(part, size, font) > width + .1:
                raise ValueError(f"Line too long on page {self.page}: {part}")
            self.text(x, y+size, part, size, font, color)
            y += step
        return y

    def box(self, x, y, w, h, fill, radius=0):
        self.pdf.setFillColor(fill)
        self.pdf.roundRect(x, H-y-h, w, h, radius, fill=1, stroke=0)

    def dot(self, x, y, r, color):
        self.pdf.setFillColor(color)
        self.pdf.circle(x, H-y, r, stroke=0, fill=1)

    def line(self, x, y, a, b, color=RULE, weight=.7):
        self.pdf.setLineWidth(weight)
        self.pdf.setStrokeColor(color)
        self.pdf.line(x, H-y, a, H-b)

    def arrow(self, x, y, a, b, color=TEAL, weight=1.5):
        self.line(x, y, a, b, color, weight)
        length = dist((x, y), (a, b))
        dx, dy = (a-x)/length, (b-y)/length
        for side in (-1, 1):
            self.line(a, b, a-5*dx+side*3*dy, b-5*dy-side*3*dx, color, weight)

    def link(self, target, x, y, width, height):
        rect = (x, H-y-height, x+width, H-y)
        if target.startswith("https:"):
            self.pdf.linkURL(target, rect, relative=0, thickness=0)
        else:
            self.pdf.linkRect("", target, Rect=rect, relative=0, thickness=0)

    def cite(self, keys, x, y):
        keys = keys.split() if isinstance(keys, str) else keys
        for key in reversed(keys):
            n = self.sources[key]
            self.cited.setdefault(n, self.page)
            label = f"[{n}]"
            width = span(label, 9.3, BOLD)
            self.text(x, y, label, 9.3, BOLD, BLUE, "right")
            self.link(f"ref-{n}", x-width-1, y-9, width+2, 12)
            x -= width+5
        return x

    def heading(self, y, label, refs, x=L, width=WIDTH, size=13.2, color=INK):
        left = self.cite(refs, x+width, y)
        if x + span(label, size, BOLD) > left:
            raise ValueError(f"Title and sources overlap on page {self.page}: {label}")
        self.text(x, y, label, size, BOLD, color)

    def frame(self, title, group, color):
        self.page += 1
        dest = f"page-{self.page}"
        self.pdf.bookmarkPage(dest)
        self.pdf.addOutlineEntry(f"{self.page:02d}   {title}", dest)
        self.pdf.setLineCap(1)
        self.pdf.setLineJoin(1)
        self.dot(L+6, 35, 5.6, color)
        self.dot(L+6, 35, 2.2, white)
        self.text(L+19, 39, "GIST ATLAS", 10.3, BOLD)
        self.text(L+95, 39, group.upper(), 9.6, BOLD, color)
        self.text(R, 39, "EVIDENCE   /   22 DEC 2026", 9.5, BOLD, MUTED, "right")
        self.line(L, 51, R, 51)
        self.line(L, 749, R, 749)
        for x, name, dest in [(L, "Contents", 2), (L+68, "Source index", len(PAGES)+1)]:
            self.text(x, 767, name, 9.7, BOLD, BLUE)
            self.link(f"page-{dest}", x, 754, span(name, 10, BOLD)+5, 17)
        self.text(W/2, 767, "Educational use only", 9.4, BODY, MUTED, "center")
        self.text(R-45, 767, "Previous", 9.7, BOLD, BLUE, "right")
        self.link(f"page-{self.page-1}", R-90, 754, 47, 17)
        self.text(R, 768, f"{self.page:02d}", 14, BOLD, INK, "right")
        self.link("page-2", L, 25, 80, 20)

    def begin(self, intro):
        number, title = PAGES[self.page]
        _, _, group, color = next(g for g in GROUPS if g[0] <= self.page+1 <= g[1])
        self.frame(title, f"Chapter {number}    /    {group}" if number else "Methods and credits", color)
        self.text(L, 89, title, 27, SERIF)
        return self.para(L, 101, intro, size=12.5, step=16.6, color=MUTED)+17

    def end(self, bottom):
        if bottom > BOTTOM:
            raise ValueError(f"Content reaches footer on page {self.page}: {bottom:.1f}")
        self.pdf.showPage()

    def section(self, y, title, text, refs):
        self.heading(y+13, title, refs)
        return self.para(L, y+21, text)+16

    def note(self, y, title, text, refs, tint=BLUSH, color=PLUM):
        height = len(simpleSplit(text, BODY, 11.3, WIDTH-32))*15.1 + 46
        self.box(L, y, WIDTH, height, tint)
        self.box(L, y, 3, height, color)
        self.heading(y+21, title, refs, L+16, WIDTH-32, 12.5, color)
        self.para(L+16, y+29, text, WIDTH-32, 11.3, 15.1)
        return y+height

    def figure(self, y, height, title, refs, fill=PAPER):
        self.box(L, y, WIDTH, height, fill)
        self.heading(y+23, title, refs, L+15, WIDTH-30, 12.4)
        return y+height+18

    def table(self, y, headers, rows, widths, size=10.9, step=14.2, pad=6.8):
        """Citations occupy the rightmost column."""
        if sum(widths) != WIDTH:
            raise ValueError(f"Check table width on page {self.page}")
        self.box(L, y, WIDTH, 25, INK)
        x = L
        for label, w in zip(headers, widths, strict=True):
            if span(label, 10.2, BOLD) > w-12:
                raise ValueError(f"Header too long on page {self.page}: {label}")
            self.text(x+7, y+17, label, 10.2, BOLD, white)
            x += w
        y += 25
        for i, row in enumerate(rows):
            parts = [simpleSplit(str(v), BOLD if not j else BODY, size, w-14)
                     for j, (v, w) in enumerate(zip(row[:-1], widths[:-1], strict=True))]
            height = max(map(len, parts))*step + 2*pad
            if i % 2 == 0:
                self.box(L, y, WIDTH, height, PAPER)
            x = L
            for j, lines in enumerate(parts):
                font = BOLD if not j else BODY
                for n, part in enumerate(lines):
                    if span(part, size, font) > widths[j]-13.9:
                        raise ValueError(f"Table overflow on page {self.page}: {part}")
                    self.text(x+7, y+pad+size+n*step, part, size, font, TEAL if not j else INK)
                x += widths[j]
            if self.cite(row[-1], R-7, y+pad+size) < x-2:
                raise ValueError(f"Citation column too narrow on page {self.page}: {row[-1]}")
            y += height
            self.line(L, y, R, y)
        return y+17

    def node(self, x, y, w, title, color=TEAL, size=10.8):
        self.box(x, y, w, 26, color, 4)
        self.text(x+w/2, y+17, title, size, BOLD, white, "center")

    def flow(self, y, labels, widths):
        gap = (WIDTH-32-sum(widths))/(len(labels)-1)
        x = L+16
        for i, (label, w) in enumerate(zip(labels, widths, strict=True)):
            if i:
                self.arrow(x-gap+5, y+13, x-5, y+13, MUTED)
            self.node(x, y, w, label, (TEAL, BLUE, PLUM, RUST)[i])
            x += w+gap

    def spindle(self, x, y, angle, scale=1, fill=BLUSH):
        c = self.pdf
        c.saveState()
        c.translate(x, H-y)
        c.rotate(angle)
        c.scale(scale, scale)
        p = c.beginPath()
        p.moveTo(-27, 0)
        p.curveTo(-8, 2, -5, 15, 27, 0)
        p.curveTo(8, -2, 5, -15, -27, 0)
        c.setFillColor(fill)
        c.drawPath(p, stroke=0, fill=1)
        c.setFillColor(PLUM)
        c.ellipse(-9, -2.8, 9, 2.8, stroke=0, fill=1)
        c.restoreState()

    def stomach(self):
        """An anterior schematic. The right-hand inset is drawn separately from the organ."""
        c = self.pdf
        c.saveState()
        c.translate(L+10, H-225)
        c.scale(1.12, -1.12)
        p = c.beginPath()
        p.moveTo(144, 10)
        p.lineTo(169, 10)
        p.curveTo(170, 56, 171, 66, 189, 50)
        p.curveTo(233, 12, 294, 55, 283, 129)
        p.curveTo(274, 196, 222, 238, 158, 227)
        p.curveTo(113, 219, 92, 180, 63, 186)
        p.curveTo(37, 188, 37, 226, 65, 233)
        p.lineTo(60, 258)
        p.curveTo(1, 246, 1, 168, 54, 156)
        p.curveTo(87, 146, 113, 170, 136, 146)
        p.curveTo(163, 118, 143, 74, 144, 10)
        c.setFillColor(HexColor("#de9b89"))
        c.setStrokeColor(RUST)
        c.setLineWidth(1.5)
        c.drawPath(p, fill=1, stroke=1)
        p = c.beginPath()
        p.moveTo(151, 10)
        p.lineTo(162, 10)
        p.curveTo(163, 82, 182, 76, 205, 58)
        p.curveTo(240, 35, 283, 81, 264, 140)
        p.curveTo(245, 203, 181, 232, 124, 195)
        p.curveTo(69, 151, 25, 176, 34, 216)
        p.curveTo(49, 125, 155, 228, 164, 129)
        p.curveTo(167, 102, 151, 82, 151, 10)
        c.setFillColor(HexColor("#fae4d6"))
        c.drawPath(p, fill=1, stroke=0)
        c.setStrokeColor(HexColor("#bc6555"))
        for i in range(5):
            p = c.beginPath()
            x = 186+i*15
            p.moveTo(x, 94-4*i)
            p.curveTo(x+20, 100+i*4, x+4, 127+i*12, x-20, 151+i*7)
            p.curveTo(x-46, 180+i*7, 137, 163+i*8, 107, 171+i*2)
            c.setLineWidth(1.65)
            c.drawPath(p)
        c.restoreState()
        x, y = 330, 411
        self.dot(x, y, 43, PLUM)
        for dx, dy, a in [(-10, -18, 20), (9, 1, 27), (-14, 13, 17), (12, 20, 36)]:
            self.spindle(x+dx, y+dy, a, .78)
        self.line(x+40, y-15, 427, 361, PLUM, 1.3)
        self.line(x+43, y+6, 451, 425, PLUM, 1.3)
        self.dot(476, 364, 78, PLUM)
        self.dot(476, 364, 76, white)
        self.dot(476, 364, 72, BLUSH)
        for col, row, a in [(-1, -2, 24), (1, -2, 20), (-2, -1, 40), (0, -1, 16), (2, -1, 28),
                            (-2, 0, 32), (0, 0, 26), (2, 0, 45), (-2, 1, 23), (0, 1, 19),
                            (2, 1, 27), (-1, 2, 32), (1, 2, 29)]:
            self.spindle(476+col*21, 364+row*22, a, .92, HexColor("#db9cb4"))
        self.text(476, 462, "Spindle cells", 12, BOLD, PLUM, "center")
        self.text(476, 479, "Illustrative detail", 10.8, BODY, MUTED, "center")
        self.line(319, 454, 319, 512, PLUM, 1)
        self.dot(319, 454, 2, PLUM)
        self.text(319, 531, "Wall mass", 12, BOLD, PLUM, "center")
        self.text(84, 297, "Stomach", 12, BOLD)
        self.line(138, 294, 211, 316, INK, 1)
        self.dot(211, 316, 2.4, INK)

    def cover(self):
        self.page = 1
        self.pdf.bookmarkPage("page-1")
        self.pdf.addOutlineEntry("01   " + PAGES[0][1], "page-1")
        self.pdf.setLineCap(1)
        self.box(0, 0, W, H, PAPER)
        self.text(L, 52, "GIST ATLAS    /    PRINT COMPANION", 11, BOLD, PLUM)
        self.text(R, 52, "2026 EDITION", 10, BOLD, MUTED, "right")
        self.line(L, 65, R, 65, PLUM, 1.1)
        self.text(L, 124, "Gastrointestinal", 48, SERIF)
        self.text(L, 179, "stromal tumors", 48, SERIF, PLUM)
        self.stomach()
        self.line(L, 555, R, 555)
        self.text(L, 578, "A gastric tumor and one cell pattern it can show", 11, BOLD, MUTED)
        self.cite("b-p37655207 b-p15613856", R, 578)
        self.para(L, 607, "Follow a mass in the gut wall from the first tissue sample to its molecular drivers, treatment evidence and evolution across lesions.", WIDTH, 16.5, 22, INK, SERIF)
        self.text(L, 698, "Evidence reviewed through " + DATE, 11.3, BOLD, TEAL)
        self.text(L, 720, "For education only. This guide provides no personal medical advice.", 10.6, BODY, MUTED)
        self.box(R-109, 680, 109, 31, PLUM, 4)
        self.text(R-55, 700, "Contents   >", 11.3, BOLD, white, "center")
        self.link("page-2", R-109, 680, 109, 31)
        self.end(728)

    def contents(self):
        self.frame(PAGES[1][1], "Reader map", PLUM)
        self.text(L, 90, "Contents and reading routes", 27, SERIF)
        self.para(L, 105, "Chapter numbers on the left match the reader. Page numbers are on the right. Select a row or a PDF bookmark to open a topic. Brackets link to sources.", size=12, step=16, color=MUTED)
        for i, (start, stop, label, color) in enumerate(GROUPS):
            x = L+(i%2)*(WIDTH+18)/2
            w = (WIDTH-18)/2
            y = 170 if i < 2 else 412
            self.text(x, y, label, 13.4, BOLD, color)
            self.line(x, y+9, x+w, y+9, color, 1.4)
            for n in range(start, stop+1):
                num, title = PAGES[n-1]
                row = y+30+23.5*(n-start)
                self.text(x, row, num or "·", 10.1, BOLD, color)
                self.text(x+21, row, title, 10.65)
                self.text(x+w, row, f"{n:02d}", 10.6, BOLD, BLUE, "right")
                self.line(x, row+7.5, x+w, row+7.5)
                self.link(f"page-{n}", x, row-14, w, 22)
        self.box(L, 658, WIDTH, 71, MINT)
        self.text(L+14, 681, "Full source index", 12.6, BOLD, TEAL)
        self.text(R-15, 681, str(len(PAGES)+1), 12, BOLD, BLUE, "right")
        self.link(f"page-{len(PAGES)+1}", L, 658, WIDTH, 29)
        self.para(L+14, 689, "Titles link to the original reports, which need an internet connection. The text, drawings, examples and study locators are all available offline.", WIDTH-28, 10.9, 14)
        self.end(729)

    def tissue(self):
        top = self.begin("A gastrointestinal stromal tumor (GIST) grows from the supporting tissues of the digestive tract. A large mass in the wall can leave surprisingly little to see from inside the gut.")
        y = self.figure(top, 185, "A section through the wall   /   schematic", "b-p37655207 b-anatomy b-p7530333")
        for i, (name, fill, depth) in enumerate([("Lining", PEACH, 18), ("Supporting tissue", SKY, 19),
                                                ("Inner muscle", BLUSH, 25), ("Outer muscle", BLUSH, 25)]):
            a = top+[60, 78, 97, 136][i]
            self.box(L+15, a, 310, depth, fill)
            if i >= 2:
                for j in range(10):
                    self.spindle(L+32+j*30, a+12, 12 if i == 2 else -12, .5, white)
            self.text(L+350, a+depth/2+4, name, 10.8)
            self.line(L+326, a+depth/2, L+342, a+depth/2, MUTED)
        self.text(L+16, top+49, "Gut lumen", 10.5, BOLD, MUTED)
        self.line(L+15, top+129, L+325, top+129, TEAL, 1.4)
        for i in range(8):
            self.dot(L+30+40*i, top+129, 3.4, TEAL)
        self.text(L+350, top+133, "Cajal cell network", 10.8, BOLD, TEAL)
        self.line(L+326, top+129, L+342, top+129, TEAL)
        self.dot(L+193, top+116, 57, PLUM)
        self.dot(L+193, top+116, 50, HexColor("#9f5674"))
        self.text(L+193, top+120, "Wall mass", 12, BOLD, white, "center")
        y = self.section(y, "Why look at a pacemaker cell?",
                         "Interstitial cells of Cajal coordinate rhythmic electrical activity between muscle layers. Mice with impaired Kit signaling lost a network of these cells and normal pacemaker activity. Recordings from individual cells revealed a rhythmic inward current. In human tissue, investigators recognized similarities between GIST and Cajal cells, including the KIT receptor. Mouse models also implicate earlier progenitor cells. The first cell to acquire a driver in a particular tumor remains uncertain.",
                         "b-p7530333 b-p9662380 b-p9588894 b-p20621681")
        y = self.section(y, "A site distribution and a population rate",
                         "The stomach accounts for roughly 55% of GISTs and the small intestine about 31% in one guideline summary. In western Sweden, a review covering 1983 to 2000 found 288 primary cases and estimated 14.5 new diagnoses per million people per year. Ten percent of cases were identified at autopsy. More intensive searches can change the observed rate.",
                         "b-p37655207 b-p15648083 b-p41780155")
        self.end(self.note(y, "How many tumors are in 35 stomachs?",
                           "Pathologists examined 100 stomachs removed for gastric cancer. They found 50 microscopic GISTs in 35 stomachs. Only 35 of the 100 specimens were affected, and the study could not follow these tiny lesions to see which would grow.",
                           "b-p16996566"))

        top = self.begin("Cell shape narrows the possibilities. The tissue around a lesion and the particular cells that stain can change the diagnosis.")
        y = self.figure(top, 154, "Three patterns in a historical jejunum and ileum series", "b-p16625094 b-p15613856")
        for k, (name, pct) in enumerate([("Spindle", 86), ("Epithelioid", 5), ("Mixed", 9)]):
            x = L+WIDTH*(k+.5)/3
            for row in range(3):
                for col in range(3):
                    a = x+(col-1)*37+(row%2)*5
                    b = top+76+(row-1)*21
                    if k == 0 or (k == 2 and col+row <= 2):
                        self.spindle(a, b, 13+7*row, .74, HexColor("#d6a7ba"))
                    else:
                        self.dot(a, b, 10, HexColor("#dcad99"))
                        self.dot(a+1, b, 4.3, PLUM)
            self.text(x, top+133, f"{name}   {pct}%", 11.4, BOLD, PLUM, "center")
        y = self.table(y, ["Alternative", "Clue", "What could mislead", "Ref."], [
            ("Gastric schwannoma", "S100 staining with a rim of immune cells in a nerve sheath tumor.", "A central core can miss the rim. Some GISTs also stain for S100.", "b-p22137423 b-p37655207"),
            ("Esophageal leiomyoma", "A benign smooth muscle lesion can contain KIT-positive mast cells and Cajal cells.", "A few stained cells may be bystanders rather than the cells forming the mass.", "b-p10680889 b-p25487836"),
            ("Inflammatory fibroid polyp", "33 of 60 benign small intestinal polyps carried PDGFRA variants.", "Even D842V can occur here. The tissue pattern still matters.", "b-p19448595 b-p15928335"),
        ], [104, 191, 172, 59])
        y = self.section(y, "A mitotic count needs an area",
                         "In 39 paired gastric tumors, mean counts of dividing cells were 0.38 per 5 mm² in needle aspirate cell blocks and 5.92 per 5 mm² in resections. A small sample can miss the most active region. There is no reliable multiplier to convert one result into the other.",
                         "b-p34390589 b-p37655207")
        self.end(self.note(y, "If a familiar marker disappears",
                           "Eight selected tumors contained adjacent conventional and markedly altered areas. KIT staining disappeared in the altered area while KIT mutation status matched across both. Comparison with earlier tissue can recover a relationship the new appearance obscures.",
                           "b-p23348204"))

        y = self.begin("Immunohistochemistry locates proteins in a tissue section. Sequencing asks which genetic changes the assay can detect. The same lesion can yield apparently discordant answers.")
        y = self.table(y, ["Observation", "Evidence", "Remaining question", "Ref."], [
            ("KIT or DOG1", "In 1,168 known GISTs, sensitivity was 94.7% for KIT (CD117) and 94.4% for DOG1, a chloride channel.", "The overlap was incomplete. Sensitivity alone cannot predict whether an unknown mass is a GIST.", "b-p19606013"),
            ("Absent KIT stain", "A selected series of 25 KIT-negative tumors contained 18 PDGFRA-mutant and four KIT-mutant tumors.", "Was the molecular assay able to detect the relevant variant classes?", "b-p15223958"),
            ("SDHB absent", "Loss of granular staining in tumor cells with retained staining in nearby vessels supports loss of succinate dehydrogenase function.", "If vessels are also blank, the section lacks an internal positive control.", "b-p20890271 b-p23282968"),
            ("Exon boundary", "In 19 tumors a DNA deletion crossed from KIT intron 10 into exon 11. Four had RNA evidence of altered processing.", "A test confined to coding bases may miss where a deletion begins.", "b-p15507676"),
        ], [98, 211, 158, 59], 10.8, 13.8, 6)
        y = self.section(y, "What became of 162 primary tumors?",
                         "Expanded testing recovered seven difficult KIT exon 11 changes missed initially. In the final classification, 149 tumors had KIT or PDGFRA alterations and eight had other candidate drivers. Two remained unexplained despite testing. Three failed analysis. Treating all five as biologically negative would erase an important technical distinction.",
                         "b-p33258138")
        y = self.section(y, "Which material answers the next question?",
                         "An RNA assay can show expression of a fusion transcript such as TRIM4::BRAF. Poor RNA quality can leave this question unanswered. Inherited risk calls for a different comparison. In a study of 499 paired tumor and normal samples, 103 consenting patients formed a clinical germline subset. A tumor finding alone cannot establish inheritance.",
                         "b-p33258138 b-p35238118 b-p36593350")
        self.end(self.note(y, "A check on joint positivity",
                           "In a 2026 report, 334 of 347 biopsies stained for both KIT and DOG1. Subtracting leaves 13 with one or both markers absent. That subtraction cannot tell us how many lacked both markers.",
                           "b-p42379847"))

    def drivers(self):
        top = self.begin("KIT is a receptor tyrosine kinase. It binds stem cell factor outside the cell and transfers phosphate groups to proteins inside. An estimated 75% to 80% of GISTs carry a primary KIT mutation.")
        y = self.figure(top, 246, "How normal KIT pairs   /   domain positions are schematic",
                        "b-p17662946 b-p36943885 b-p37655207 b-uni-kit")
        self.box(L+16, top+137, 212, 14, MINT)
        for d in [-1, 1]:
            x = L+122
            offsets = [30, 36, 29, 10, 10]
            for i, (u, v) in enumerate(zip(offsets, offsets[1:])):
                self.line(x+d*u, top+47+19*i, x+d*v, top+66+19*i, INK, 3)
            self.line(x+d*9, top+69, x+d*34, top+65, RUST, 4)
            for i, dx in enumerate(offsets):
                ax = x+d*dx
                self.dot(ax, top+47+19*i, 9.6, PLUM if i < 3 else BLUE)
                self.text(ax, top+50+19*i, str(i+1), 9.3, BOLD, white, "center")
            self.box(x+(d*11)-10, top+58, 20, 22, RUST, 8)
            self.line(x+d*10, top+133, x+d*10, top+157, INK, 3.5)
            self.line(x+d*10, top+157, x+d*37, top+173, TEAL, 3.5)
            self.box(x+d*37-29, top+172, 58, 49, PLUM, 19)
            self.line(x+d*37-18, top+193, x+d*37+18, top+193, white, 3)
        for row, title, caption in [
            (43, "Domains 1 to 3", "Two stem cell factor molecules, shown in rust, hold the receptor pair together."),
            (94, "Domains 4 and 5", "Contacts help position the receptors. KIT exon 9 duplication affects domain 5."),
            (153, "Just inside the membrane", "The juxtamembrane region can restrain the enzyme. Exon 11 changes can release it."),
            (205, "Kinase", "The pocket and activation loop regulate activity.")]:
            self.text(L+244, top+row, title, 11.4, BOLD, PLUM)
            self.para(L+244, top+row+4, caption, WIDTH-259, 10.8, 13.5)
        self.text(L+20, top+148, "Membrane", 9.8, BOLD, TEAL)
        y = self.section(y, "What does an exon label leave out?",
                         "Exons are sequence segments retained in processed RNA. A502_Y503dup in KIT exon 9 adds two residues in the fifth outer domain. W557_K558del removes two residues near the inner face of the membrane. V560D replaces a valine with aspartate in the same exon 11 region. Early experiments found mutant receptors from five GISTs active even without stem cell factor.",
                         "b-p10702394 b-p36943885 b-p15685537 b-p9438854")
        y = self.section(y, "An exon can appear at two stages",
                         "A pre-imatinib collection identified 33 primary KIT exon 13 and 21 primary exon 17 tumors. The most frequent respective variants were K642E and N822K. N822K has also appeared as a secondary change after treatment. The exon number alone cannot date a mutation.",
                         "b-p18246046 b-p42905366 b-p22932406")
        self.end(self.note(y, "What can establish a later change?",
                           "A baseline specimen and a progressing lesion permit comparison of the precise variants. In a surgical series, additional KIT mutations were detectable in seven of 15 patients with acquired imatinib resistance. A sampled lesion may miss resistance elsewhere.",
                           "b-p15930355 b-p30792533"))

        top = self.begin("PDGFRA encodes another receptor kinase. Its regulatory region includes exon 12 and its activation loop includes exon 18. An exon 18 result still leaves the amino acid change open.")
        y = self.figure(top, 188, "Half-maximal inhibition of receptor phosphorylation",
                        "b-p42275235 b-uni-pdgfra")
        self.text(L+16, top+44, "Imatinib in a matched mouse cell model   /   nmol per liter, logarithmic scale", 10.7, BODY, MUTED)
        axis = L+165
        for power in range(4):
            x = axis+power*105
            self.line(x, top+62, x, top+137)
            self.text(x, top+153, str(10**power), 10.4, BODY, MUTED, "center")
        for i, (variant, nm, color) in enumerate([("I843_D846del", 10, TEAL), ("D842V", 505, PLUM)]):
            h = top+79+39*i
            x = axis+105*log10(nm)
            self.text(L+16, h+4, variant, 11.7, BOLD, color)
            self.line(axis, h, x, h, color, 2)
            self.dot(x, h, 5, color)
            self.text(x+10, h+4, str(nm), 11, BOLD, color)
        self.text(L+16, top+176, "Farther right means a higher concentration was needed for this assay endpoint.", 10.7)
        y = self.section(y, "A deletion can leave Asp842 intact",
                         "I843_D846del removes four residues immediately after aspartate 842. D842V replaces that aspartate with valine. Asp842 stabilizes an inactive arrangement that imatinib favors. The substitution can shift the kinase toward an active form and increase its affinity for ATP, the phosphate donor. Both variants showed inhibition with avapritinib in the experiment. These concentrations describe molecular effects in cells.",
                         "b-p27349873 b-p42275235 b-uni-pdgfra")
        y = self.section(y, "A different endpoint in 116 people",
                         "In a retrospective first-line imatinib series, median time alive without progression was 3.02 months for 74 people with D842V, 29.5 months for 36 with other variants predicted sensitive and 12 months for six predicted resistant. Everyone received imatinib. The comparison cannot separate prognosis from a genotype-specific treatment effect.",
                         "b-p42275235")
        self.end(self.note(y, "The two D842Y reports disagree",
                           "A 2005 study described D842Y as an exception to resistance at position 842. The 2026 study described resistance in vitro. Expression systems and sensitivity assessments differed. The available evidence does not isolate why the results disagree.",
                           "b-p15928335 b-p42275235"))

        top = self.begin("Succinate dehydrogenase (SDH) connects a metabolic cycle to mitochondrial electron transfer. Loss of complex function creates a distinct biological route to GIST.")
        y = self.figure(top, 162, "Complex II in the inner mitochondrial membrane", "b-p37098072 b-p28070496 b-p20890271")
        self.box(L+15, top+98, WIDTH-30, 22, SKY)
        self.node(L+30, top+56, 92, "SDHA")
        self.node(L+179, top+56, 92, "SDHB", BLUE)
        self.node(L+321, top+84, 56, "SDHC", PLUM)
        self.node(L+382, top+84, 56, "SDHD", PLUM)
        self.arrow(L+127, top+69, L+173, top+69)
        self.arrow(L+277, top+69, L+315, top+93)
        self.arrow(L+443, top+98, R-27, top+98)
        self.text(L+30, top+44, "Succinate to fumarate", 10.6, BOLD)
        self.text(L+180, top+44, "Electron relay", 10.6, BOLD)
        self.text(L+321, top+65, "Membrane anchors", 10.6, BOLD)
        self.text(L+30, top+143, "The arrows trace electron transfer toward ubiquinone in the membrane.", 10.7)
        y = self.section(y, "From succinate to methylation",
                         "Accumulated succinate can inhibit TET enzymes that help remove DNA methylation marks. In one comparison, 24 SDH-deficient GISTs had extensive excess methylation relative to 39 kinase-pathway tumors. Among 95 clinic patients without a detected KIT or PDGFRA mutation, 84 had SDH deficiency. Of these, 63 had an SDH gene mutation and 21 showed SDHC promoter methylation.",
                         "b-p26703470 b-p23550148 b-p27011036 b-p25540324")
        y = self.section(y, "Why coding sequence can be silent about the cause",
                         "A promoter controls gene expression. Methylation can silence SDHC without changing its protein sequence. A separate study found promoter methylation in 15 of 16 deficient tumors without an identified SDH gene mutation.",
                         "b-p25540324")
        y = self.section(y, "Gastric disease in children and adults",
                         "Multinodular gastric tumors can express KIT and DOG1 despite losing SDHB staining. Nodes can be involved even with few mitoses. Carney-Stratakis syndrome links GIST and paraganglioma in families. Carney triad also includes pulmonary chondroma and has been associated with SDHC promoter methylation. A stain alone cannot establish which, if either, applies.",
                         "b-p21997692 b-p11857563 b-p19723753 b-p25540324")
        self.end(self.note(y, "One hospital, two frequencies",
                           "In a December 2026 report from South India, all three tumors with SDHB loss were gastric. That gives 3/150 overall (2%) and 3/60 among stomach tumors (5%). All 150 had staining. Only 109 had molecular analyses, a separate denominator.",
                           "b-p43152732", MINT, TEAL))

    def signaling(self):
        y = self.begin("A report of wild-type disease might mean only that an assay found no KIT or PDGFRA mutation. In one profiling study, 24 of 186 tumors lacked a canonical alteration in those genes or the RAS pathway.")
        y = self.section(y, "Which classes were actually tested?",
                         "Of those 24 tumors, 12 had no identified SDH alteration and 12 had unknown SDH status. A report that names the genes, covered regions, quality checks and type of SDH assessment keeps these groups separate. A 2026 study still found diverse mutations and fusions after exclusion of four major driver classes.",
                         "b-p27974047 b-p25239601 b-p41342592")
        y = self.table(y, ["Finding", "What the study showed", "Interpretive limit", "Ref."], [
            ("NF1", "In neurofibromatosis type 1, 28 of 45 patients in one series had multiple GISTs.", "Several bowel nodules can be separate primaries. In another study, five of 98 tested patients had KIT or PDGFRA variants.", "b-p16330947 b-p40043354"),
            ("BRAF V600E", "Three of 61 patients without KIT or PDGFRA mutations in an untreated series had this change. All three tumors stained for KIT.", "In a mouse Cajal-lineage model, tumors arose largely near the gastric outlet. The human cases were in the small bowel.", "b-p18615679 b-p41697759"),
            ("KRAS", "Activated RAS signaling persisted despite KIT inhibition in a model. A different series found no KRAS mutation in 514 GISTs.", "A possible route around inhibition in cells gives no estimate of its prevalence in people.", "b-p22282465 b-p23702733"),
        ], [92, 192, 183, 59], 10.8, 13.8, 6.5)
        y = self.section(y, "Two copies can carry the same information",
                         "Neurofibromin, encoded by NF1, helps RAS turn off. In one tumor both copies of NF1 remained but the normal sequence was undetectable. This copy-neutral loss of heterozygosity can escape an analysis that measures copy number alone.",
                         "b-p2121370 b-p17209131 b-p16461335")
        self.end(self.note(y, "A fusion can change the diagnosis",
                           "One gastric spindle cell tumor with an LMNA::NTRK1 fusion lacked KIT and DOG1, expressed S100 and CD34 and had distinctive material around vessels. The authors classified it as a different spindle cell neoplasm. Other reported fusions occur in well-supported GISTs.",
                           "b-p39992648 b-p42923622 b-p27974047"))

        top = self.begin("The same signaling circuit can affect the lifetime of a protein and the amount of a gene’s message. Sampling only RNA misses one half of that relationship.")
        y = self.figure(top, 157, "KIT and ETV1   /   feedback in experimental models", "b-p20927104 b-p25572173")
        self.flow(top+48, ["Active KIT", "MEK and ERK", "Stable ETV1", "KIT RNA"], [93, 110, 102, 88])
        self.line(R-60, top+76, R-60, top+98, PLUM, 1.6)
        self.line(R-60, top+98, L+63, top+98, PLUM, 1.6)
        self.arrow(L+63, top+98, L+63, top+78, PLUM, 1.6)
        self.box(L+158, top+87, 205, 22, PAPER)
        self.text(W/2, top+101, "New receptor protein can signal", 10.7, BOLD, PLUM, "center")
        self.text(L+16, top+136, "Arrows summarize directions of influence. Several molecular steps are omitted.", 10.9)
        y = self.section(y, "Protein falls while message persists",
                         "ETV1 is a transcription factor that helps maintain features of the Cajal lineage. In GIST882 cells, inhibiting KIT or MEK rapidly reduced ETV1 protein with little early change in its RNA. Experiments implicated faster protein breakdown. In the reverse direction, ETV1 bound regulatory elements of KIT in human cells. Lower ETV1 reduced Kit expression in mouse tumors.",
                         "b-p20927104 b-p25572173")
        y = self.section(y, "Where a receptor signals can matter",
                         "Mutant KIT accumulated in the Golgi apparatus, a compartment involved in processing proteins. Blocking its arrival there reduced AKT, STAT5 and ERK signaling in cells. In mice with an activating Kit deletion, removing a docking site at mouse tyrosine 719 interrupted a growth signal through phosphoinositide 3-kinase and prevented tumor development. Cajal cells still developed.",
                         "b-p28192400 b-p28923937")
        self.end(self.note(y, "How much did adding a MEK inhibitor contribute?",
                           "With imatinib plus binimetinib, 29 of 42 evaluable adults with untreated advanced disease had a confirmed partial response by RECIST 1.1. The estimated response rate was 69.0% (95% confidence interval 52.9% to 82.4%). A single arm cannot isolate binimetinib’s added benefit or harm.",
                           "b-p35041493", MINT, TEAL))

    def pocket(self, pdb, cx, cy):
        """Orthographic heavy-atom projection with the shortest contact in the drawing plane."""
        m = next(r for r in self.data["measurements"] if r["pdb"] == pdb and r["position"] == 670)
        model = self.data["coordinates"][pdb]
        residue, ligand = model["sites"]["670"], model["ligand"]
        start = next(a[-3:] for a in residue["atoms"] if a[1] == m["proteinAtom"])
        end = next(a[-3:] for a in ligand["atoms"] if a[1] == m["ligandAtom"])
        vertical = unit(difference(end, start))
        vectors = [difference(a[-3:], start) for a in ligand["atoms"]]
        transverse = [difference(v, [z*dot(v, vertical) for z in vertical]) for v in vectors]
        # Rotate about the measured contact to reduce visual overlap between projected rings.
        face = unit(max(transverse, key=lambda v: dot(v, v)))
        side = tuple(face[(i+1) % 3]*vertical[(i+2) % 3] - face[(i+2) % 3]*vertical[(i+1) % 3]
                     for i in range(3))
        angle = radians({"1T46": -42, "3G0E": 9}[pdb])
        horizontal = [a*cos(angle)+b*sin(angle) for a, b in zip(face, side)]

        def xy(coord):
            v = difference(coord, start)
            return dot(v, horizontal), dot(v, vertical)

        points = [xy(atom[-3:]) for bundle in (residue, ligand) for atom in bundle["atoms"]]
        xs, ys = zip(*points)
        midx = (min(xs)+max(xs))/2
        midy = (min(ys)+max(ys))/2

        def project(coord):
            x, y = xy(coord)
            return cx+10.5*(x-midx), cy+10.5*(y-midy)

        for bundle, color in [(ligand, RUST), (residue, TEAL)]:
            positions = [project(a[-3:]) for a in bundle["atoms"]]
            for i, j in bundle["bonds"]:
                self.line(*positions[i], *positions[j], color, 2.1)
            for x, y in positions:
                self.dot(x, y, 2.7, color)
        self.pdf.setDash(2, 2.5)
        self.line(*project(start), *project(end), INK, 1.5)
        self.pdf.setDash()
        for v in [start, end]:
            self.dot(*project(v), 4, INK)
            self.dot(*project(v), 2, white)
        label = f"{m['proteinAtom']} to {m['ligandAtom']}    /    {m['distance']:.3f} Å"
        self.text(cx, cy+102, label, 11.4, BOLD, INK, "center")

    def structure(self):
        top = self.begin("In KIT, threonine 670 sits beside an entrance to the drug-binding pocket. This gatekeeper residue has different neighbors when two inhibitors occupy the pocket.")
        y = self.figure(top, 316, "KIT chain A   /   X-ray structures at 1.6 Å resolution", "m-1t46 m-3g0e m-p19164557")
        self.line(W/2, top+35, W/2, top+267)
        for i, (pdb, name) in enumerate([("1T46", "Imatinib"), ("3G0E", "Sunitinib")]):
            x = L+WIDTH*(i+.5)/2
            self.text(x, top+53, f"{pdb}   /   {name}", 12, BOLD, PLUM, "center")
            self.pocket(pdb, x, top+151)
        for x, label, color in [(L+17, "Thr670", TEAL), (L+112, "Inhibitor", RUST), (L+222, "Nearest atom pair", INK)]:
            self.dot(x, top+289, 3.6, color)
            self.text(x+10, top+293, label, 10.8)
        self.line(R-93, top+289, R-40.5, top+289, INK, 1.3)
        for a in (R-93, R-40.5):
            self.line(a, top+285, a, top+293, INK, 1.3)
        self.text(R-66, top+280, "5 Å", 10.5, BOLD, INK, "center")
        y = self.section(y, "Reading the dashed segment",
                         "Each view shows one residue and one bound molecule at the same scale. The dash connects the closest modeled non-hydrogen atoms, rotated into the page. One ångström (Å) is one ten-billionth of a meter. Other distances can appear shorter in projection. Seven heavy atoms in the sunitinib tail lack coordinates. A minimum distance says little about relative drug potency.",
                         "m-1t46 m-3g0e m-p19164557")
        self.end(self.note(y, "The blank at Trp557",
                           "In the inhibitor-free KIT structure 1T45, tryptophan 557 is visible in the regulatory segment. In 1T46 the deposited chain starts farther along. The missing coordinate tells us which part of this construct can be examined. It gives no evidence for a tumor deletion.",
                           "m-1t45 m-1t46 b-p15123710", MINT, TEAL))

        y = self.begin("Before interpreting a model, read the deposited protein sequence and the compound identity. An inhibitor’s clinical target can differ from the protein used in crystallography.")
        rows = []
        for s in self.data["structures"]:
            code = s["pdb"]
            residue = 670 if s["gene"] == "KIT" else 674
            m = next(m for m in self.data["measurements"] if m["pdb"] == code and m["position"] == residue)
            pair = f"{m['proteinAtom']} to {m['ligandAtom']}, {m['distance']:.3f} Å" if m["distance"] is not None else "No ligand distance"
            rows.append((code, f"{s['gene']} {m['observed']}{residue}", s["drug"], pair, s["refs"][0]))
        y = self.table(y, ["PDB", "Gatekeeper", "Inhibitor", "Nearest heavy atoms", "Ref."],
                       rows, [63, 121, 107, 181, 54], size=10.7, step=14, pad=6.2)
        y = self.section(y, "Which two atoms are now closest?",
                         "With avapritinib bound, the KIT structures 8PQ9 and 8PQG carry threonine (T) and isoleucine (I) at 670, respectively. Other engineered changes are present in both. The nearest pair changes from oxygen and carbon to carbon and nitrogen. Comparing these distances alone cannot establish a change in binding energy.",
                         "m-8pq9 m-8pqg m-p38167404")
        y = self.section(y, "Look beyond the PDGFRA gatekeeper",
                         "PDGFRA has threonine 674 in 5K5X. Both 8PQK and 8PQH have the engineered T674I change. All three show aspartate at 842. Even in the avapritinib complex 8PQH, three side-chain atoms of that aspartate are missing.",
                         "m-5k5x m-8pqk m-8pqh m-p38167404")
        self.end(self.note(y, "Does 8PQH show drug binding to D842V?",
                           "The modeled residue is Asp842, whereas D842V means valine at this position. Evidence of antitumor activity in people with the substitution comes from NAVIGATOR on page 19. PDB refers to the Protein Data Bank.",
                           "m-8pqh b-p33465704"))

    def cohorts(self):
        top = self.begin("Two public cBioPortal collections from Memorial Sloan Kettering (MSK) Cancer Center address different questions. The 2025 study examined circulating tumor DNA during treatment. The 2023 study investigated genomic predictors of recurrence after surgery.")
        y = self.figure(top, 185, "MSK 2025   /   gist_msk_2025   /   tissue versus cell-free DNA",
                        "g-msk25 g-msk25-matrix g-msk25-paper")
        c = next(r for r in self.data["cohorts"] if r["id"] == "g-msk25")
        k = next(r for r in self.data["counts"] if r["id"] == "g-msk25-all-kit")
        x = L+16
        w = WIDTH-32
        cut = w*c["tumors"]/c["specimens"]
        self.text(x, top+48, f"{c['specimens']} records across {c['people']} people", 11.6, BOLD)
        self.box(x, top+60, cut, 30, TEAL)
        self.box(x+cut, top+60, w-cut, 30, BLUE)
        self.text(x+cut/2, top+79, f"{c['tumors']} tumors", 11, BOLD, white, "center")
        self.text(x+(w+cut)/2, top+79, f"{c['cellFree']} cell-free DNA specimens", 11, BOLD, white, "center")
        self.arrow(x+cut/2, top+94, x+cut/2, top+112)
        self.text(x+cut/2, top+133, f"{k['detected']} / {k['tested']}", 18, BOLD, TEAL, "center")
        self.text(x+cut/2, top+152, "KIT sequence", 10.9, BOLD, TEAL, "center")
        self.text(x+cut/2, top+166, "call detected", 10.9, BODY, TEAL, "center")
        self.para(x+cut+22, top+105, f"{k['peopleDetected']} of {k['peopleTested']} people with tissue had a qualifying KIT call in at least one tumor. Multiple samples give more opportunities to detect a call. The paper’s 31-person plasma analysis used its own eligibility rules.", w-cut-25, 11, 14.6)
        y = self.section(y, "Eligibility is gene specific",
                         "One tumor was assayed on a panel that omitted MAX. The tissue denominator for MAX therefore falls from 42 to 41. Presence on the panel says that testing was possible. It cannot guarantee uniform sensitivity across a gene. A sample with multiple qualifying changes in one gene still contributes only one positive result to a specimen count.",
                         "g-msk25 g-msk25-matrix g-port")
        y = self.section(y, "MSK 2023   /   gist_msk_2023   /   469 tumor specimens",
                         "The 469 specimens include 351 primary tumors, 113 metastases and five local recurrences. The recurrence models used only selected primary tumors. Fifteen specimen keys and 19 patient keys are shared across the two collections. Keep the collections separate. Pooling would mix sampling strategies and could count the same material twice. Page 28 gives a two-gene example.",
                         "g-msk23 g-msk23-matrix g-msk23-paper g-msk25 g-msk25-matrix")
        self.end(self.note(y, "Another denominator to audit",
                           "A separate DNA and RNA study attempted paired work in 24 cases and obtained usable RNA sequencing in 21. The investigators used 579 DNA-tested cases for another question. Neither 24 nor 579 is the denominator for an analysis requiring usable paired results.",
                           "e-42235209", MINT, TEAL))

        top = self.begin("Consider two fictional, untreated primary tumors, each 7 cm with three mitoses per 5 mm² and no rupture. One arose in the stomach, the other in the jejunum. Location changes both classifications below.")
        y = self.figure(top, 146, "Historical groups   /   metastasis or tumor-related death",
                        "e-afip e-37129716")
        for i, r in enumerate(self.data["risk"][:2]):
            h = top+52+31*i
            self.text(L+16, h+4, r["site"], 11.4, BOLD)
            self.box(L+124, h-8, 312, 15, white)
            self.box(L+124, h-8, 312*r["rate"]/25, 15, (TEAL, PLUM)[i])
            self.text(R-15, h+4, f"{r['rate']}%", 12, BOLD, INK, "right")
        for pct in range(0, 26, 5):
            x = L+124+312*pct/25
            self.line(x, top+103, x, top+108, MUTED)
            self.text(x, top+123, f"{pct}%", 10.5, BODY, MUTED, "center")
        y = self.section(y, "Two systems use different categories",
                         "The Armed Forces Institute of Pathology (AFIP) table uses site, size and mitoses. Its percentages describe historical groups with no individualized time horizon. The modified National Institutes of Health (NIH) scheme also considers rupture and uses different boundaries. All five fictional examples below have three mitoses per 5 mm². Only the last has rupture. Counts reported per 50 microscope fields require an area calibration.",
                         "b-p37655207 e-afip e-18774375 e-37129716")
        y = self.table(y, ["Fictional resection", "AFIP", "Modified NIH", "Ref."], [
            ("7 cm stomach", "Low, 3.6%", "Intermediate", "e-afip e-18774375"),
            ("7 cm jejunum", "Moderate, 24%", "High", "e-afip e-18774375"),
            ("7 cm rectum", "Insufficient data", "High", "e-afip e-18774375"),
            ("4 cm stomach, no rupture", "Very low, 1.9%", "Low", "e-afip e-18774375"),
            ("4 cm stomach, spillage", "Rupture omitted", "High", "c-30868512 e-18774375"),
        ], [187, 136, 132, 71], 10.9, 14, 5.3)
        self.end(self.note(y, "Where does a genomic risk model belong?",
                           "A retrospective study built separate rules for 152 localized gastric and 80 localized small bowel tumors. Loss of chromosome arm 1p entered different branches by site. Applying the rules across all 469 portal tumors would include metastases and recurrences outside the derivation setting.",
                           "g-msk23-paper g-msk23"))

    def surgery(self):
        top = self.begin("Treatment before surgery can change the size and mitotic activity of a mass. The original scan, a representative biopsy, the operative record and the final specimen answer different questions.")
        y = self.figure(top, 187, "Two findings that can occur separately   /   fictional sections", "c-30868512 b-p37655207")
        self.line(W/2, top+38, W/2, top+169)
        for j in range(2):
            x = L+WIDTH*(j+.5)/2
            self.box(x-98, top+48, 196, 75, PEACH, 9)
            self.line(x-98, top+48, x-98, top+123, INK, 3)
            self.text(x-98, top+139, "Cut edge", 9.6, BOLD, MUTED)
            if j == 0:
                self.dot(x-63, top+86, 35, PLUM)
                self.text(x, top+87, "Intact", 11.2, BOLD, PLUM)
            else:
                self.dot(x-21, top+86, 34, PLUM)
                self.line(x-31, top+118, x-6, top+54, PEACH, 6.3)
                for dx, dy in [(37, 61), (59, 51), (82, 42), (106, 52)]:
                    self.dot(x+dx, top+dy, 4.5, PLUM)
                self.text(x+18, top+95, "Spillage", 11.2, BOLD, PLUM)
            self.text(x, top+168, ("Microscopic margin involved", "Clear margin with rupture")[j], 11.2, BOLD, INK, "center")
        y = self.section(y, "Cut edge and operative event",
                         "R0 means a microscopically clear margin. With R1, tumor reaches a margin microscopically after removal of all visible disease. R2 means visible tumor remains. In an Oslo series of 410 people, 47 had an R1 resection and 52 had rupture. The groups overlapped. Rupture retained an association with recurrence after adjustment. The study could not establish equivalence between operations.",
                         "c-30868512 c-30507040")
        y = self.section(y, "What counted as success before surgery?",
                         "RTOG 0132 planned 8 to 12 weeks of imatinib. In the primary disease group, two of 30 had a partial size response, 25 had stable disease and three had unknown response. In a separate Japan-Korea study of gastric tumors at least 10 cm, planned treatment lasted six to nine months. Of 53 treated patients, 48 had R0 surgery and 42 of those retained at least half the stomach.",
                         "c-18942073 c-28535156 c-37351703")
        self.end(self.note(y, "Which size belongs in an untreated risk model?",
                           "A 12 cm tumor may measure 7 cm after treatment. Its pretreatment size describes a different biological state. Neither preoperative study randomized the time of surgery. A resection rate cannot be compared directly with an imaging response rate.",
                           "b-p37655207 c-18942073 c-28535156"))

    def adjuvant(self):
        y = self.begin("Adjuvant therapy follows resection. The trial question changes when the control is observation, placebo or another duration of active treatment. So does the meaning of a failure.")
        y = self.section(y, "ACOSOG Z9001   /   one year versus placebo",
                         "After complete gross removal of a KIT-staining primary tumor at least 3 cm across, 359 people were assigned imatinib and 354 placebo. Estimated one-year recurrence-free survival was 98% versus 83%. The hazard ratio for recurrence or death was 0.35 (95% confidence interval 0.22 to 0.53). The 30 versus 70 observed events accrued over different lengths of follow-up. Dividing by arm sizes would answer a different question.",
                         "c-19303137 c-label-imatinib")
        top = y
        y = self.figure(top, 179, "SSGXVIII/AIO   /   ten-year survival estimates in high-risk disease",
                        "c-32469385 c-22453568")
        for row, (name, a, b) in enumerate([("Recurrence-free", 52.5, 41.8), ("Overall survival", 79.0, 65.3)]):
            h = top+69+48*row
            self.text(L+15, h+2, name, 11, BOLD)
            for i, (value, color) in enumerate([(a, TEAL), (b, PLUM)]):
                x = L+147
                z = h-16+17*i
                self.box(x, z, 307, 13, white)
                self.box(x, z, 3.07*value, 13, color)
                self.text(R-15, z+11, f"{value:.1f}%", 11.1, BOLD, color, "right")
        self.text(L+147, top+46, "0%", 9.8, BODY, MUTED)
        self.text(L+454, top+46, "100%", 9.8, BODY, MUTED, "right")
        for x, name, color in [(L+16, "Upper bar   /   three years, n = 198", TEAL),
                               (L+274, "Lower bar   /   one year, n = 199", PLUM)]:
            self.box(x, top+152, 13, 8, color)
            self.text(x+20, top+160, name, 10.4, BOLD)
        y = self.section(y, "A longer course after resection",
                         "Of 400 enrolled, 397 entered the analysis by assignment. At the 31 December 2018 cutoff, the primary recurrence-free survival hazard ratio was 0.66 (95% confidence interval 0.49 to 0.87). The corresponding ratio for death was 0.55 (0.37 to 0.83). These are relative event rates over follow-up. The bars show survival at one time point.",
                         "c-32469385 c-22453568")
        self.end(self.note(y, "EORTC 62024   /   when relapse and drug failure differ",
                           "This trial randomized 908 people to two years of imatinib or observation. After amendment, the primary endpoint counted new systemic treatment or death. Its hazard ratio was 0.87 (95.7% confidence interval 0.65 to 1.15). The interval accounts for interim looks. Relapse-free survival, a secondary endpoint, favored imatinib.",
                           "c-33482247 c-26573069"))

        top = self.begin("Extension trials enroll people who reached a later decision point without early relapse. Years since surgery and years since randomization can differ.")
        y = self.figure(top, 165, "IMADGIST   /   treatment history and assigned strategy", "c-39241959 c-nct02260505")
        self.node(L+15, top+70, 145, "Three years completed", BLUE)
        self.arrow(L+165, top+83, L+193, top+83)
        self.node(L+198, top+70, 106, "136 assigned", INK)
        self.arrow(L+310, top+83, L+351, top+57)
        self.arrow(L+310, top+83, L+351, top+109)
        self.node(L+356, top+43, 152, "71 continue to year six", TEAL)
        self.node(L+356, top+96, 152, "65 stop at year three", PLUM)
        self.text(L+16, top+145, "Relapse or death was counted from assignment after three years of adjuvant imatinib.", 10.9)
        y = self.section(y, "The same point estimate, three reported intervals",
                         "Adults with localized tumors resected R0 or R1 had an estimated recurrence risk of at least 35% under the trial’s criteria. At 55 months of median follow-up from assignment, the disease-free survival hazard ratio was 0.40 favoring continuation. Overall survival was immature. Muscle spasms were more frequent with continued therapy.",
                         "c-39241959 c-nct02260505")
        y = self.table(y, ["Location in the paper", "Reported interval", "P value", "Ref."], [
            ("Abstract", "0.20 to 0.69", "0.0008", "c-39241959"),
            ("Results at Figure 2A", "0.19 to 0.80", "0.008, log-rank", "c-39241959"),
            ("Discussion", "0.20 to 0.81", "See Results", "c-39241959"),
        ], [173, 153, 151, 49], 10.9, 14, 5.5)
        y = self.section(y, "How many people completed five years?",
                         "In the single-arm PERSIST-5 study, 46 of 91 completed five years and estimated five-year recurrence-free survival was 90% (95% confidence interval 80% to 95%). Discontinuation alone was not a recurrence. Six of seven recurrences occurred after stopping.",
                         "c-30383140")
        self.end(self.note(y, "Three years versus five years",
                           "SSG XXII registered this duration comparison. The 12 March 2025 update lists 255 participants and closed recruitment. No comparative result was verified by the review date.",
                           "c-nct02413736 c-39241959"))

    def advanced(self):
        y = self.begin("In B2222, 147 people with unresectable or metastatic KIT-positive tumors were assigned one of two imatinib doses. The same participants contributed to two early response estimates.")
        y = self.section(y, "Which cutoff supplied the numerator?",
                         "At the initial US regulatory assessment, 56 of 147 had a confirmed response (38%, 95% confidence interval 30% to 46%). In the published analysis through 15 October 2001, 79 of 147 had a partial response (53.7%, 45.3% to 62.0%). Seven unevaluable patients remained in the denominator. Both arms received imatinib.",
                         "c-12374669 c-12181401 c-fda-imatinib-dates")
        y = self.table(y, ["Dose trial", "800 versus 400 mg per day at assignment", "Ref."], [
            ("S0033", "746 enrolled. Median overall survival was 51 versus 55 months. Median progression-free survival was 20 versus 18 months. Neither difference reached significance.", "c-18235122"),
            ("EORTC 62005", "946 randomized. The initial hazard ratio for progression or death was 0.82 (95% confidence interval 0.69 to 0.98). At longer follow-up it was 0.91 (P = 0.18).", "c-15451219 c-28362562"),
            ("MetaGIST", "1,640 analyzed from both trials. Progression-free survival hazard ratio 0.89 (95% confidence interval 0.79 to 1.00, Wald P = 0.0412). Overall survival hazard ratio 1.00 (0.86 to 1.15).", "c-20124181"),
        ], [112, 345, 69])
        y = self.section(y, "Is the starting-dose effect different by genotype?",
                         "Of 772 people with mutation data in MetaGIST, those with KIT exon 9 mutations had an estimated 42% lower hazard of progression or death with the higher dose. The interaction test across genotypes gave P = 0.012. One trial largely drove this finding. In EORTC 62005, 282 of 472 versus 77 of 470 needed dose reductions.",
                         "c-20124181 c-15451219")
        self.end(self.note(y, "Three years in advanced disease",
                           "BFR14 assigned 25 people with controlled advanced disease to continue imatinib and 25 to interrupt after three years. Median progression-free survival from that point was 67 versus 7 months. The hazard ratio was 0.15 (95% confidence interval 0.07 to 0.32). This differs from the postsurgical question on page 17.",
                           "c-39127063 c-20864406"))

        y = self.begin("NAVIGATOR tested avapritinib in advanced disease without a concurrent control. To reconcile its response figures, track three details together. Which mutation, which starting doses and which date?")
        y = self.table(y, ["Population", "Dose and cutoff", "Response (95% interval)", "Ref."], [
            ("PDGFRA D842V", "All doses, 16 Nov 2018", "49/56, 88% (76% to 95%)", "c-32615108"),
            ("Exon 18", "300 or 400 mg, 16 Nov 2018", "36/43, 84% (69% to 93%)", "c-fda-navigator"),
            ("D842V within 43", "Same regulatory analysis", "34/38, 89% (75% to 97%)", "c-label-avapritinib"),
            ("PDGFRA D842V", "All doses, 9 Mar 2020", "51/56, 91% (80% to 97%)", "b-p33465704"),
        ], [117, 166, 192, 51])
        y = self.section(y, "Only five in the regulatory group had other exon 18 variants",
                         "The 38 with D842V sit inside the 43. The all-dose analyses follow the same 56 people twice. In the later report median response duration was 27.6 months among responders. Median progression-free survival was 34.0 months across the D842V group. Thirty-two of 56 experienced cognitive effects. The duration estimate conditions on an earlier response.",
                         "c-fda-navigator b-p33465704 c-32615108")
        y = self.section(y, "What makes a molecular cohort?",
                         "The all-dose D842V group included 20 people from dose escalation and 36 from expansion. Eleven of the 56 had no prior tyrosine kinase inhibitor exposure. The initial safety analysis comprised 82 patients across disease genotypes. A toxicity count in that group needs its own denominator.",
                         "c-32615108 b-p33465704")
        y = self.section(y, "VOYAGER asked about a broader population",
                         "After two or three inhibitors, 240 patients were assigned avapritinib and 236 regorafenib. Only 13 had D842V detected in plasma. Median progression-free survival was 4.2 versus 5.6 months, hazard ratio 1.25 (95% confidence interval 0.99 to 1.57, P = 0.055). The trial did not demonstrate superiority. The secondary response rates of 17.1% versus 7.2% do not change that conclusion.",
                         "c-34343033")
        self.end(self.note(y, "Can an observed zero rule out all activity?",
                           "On imatinib, one series found no objective response among 31 evaluable patients with D842V. A separate series using Choi criteria reported two partial responses among 16 with measurable disease. Selection and assessment differ. Neither series was a randomized comparison with avapritinib.",
                           "c-22718859 c-28284172 c-17470865"))

    def comparison(self):
        y = self.begin("These trials enrolled people with advanced GIST at different points in their treatment history. Each row shows median times and a hazard ratio with its 95% confidence interval. The first comparison uses weeks. The others use months.")
        y = self.table(y, ["Comparison", "Assigned groups", "Primary result", "Ref."], [
            ("Sunitinib Study 1", "After imatinib, 207 assigned sunitinib and 105 placebo at the interim analysis.", "Time to progression, 27.3 vs 6.4 weeks. Hazard ratio 0.33 (95% interval 0.23 to 0.47).", "c-17046465 c-label-sunitinib"),
            ("GRID", "After imatinib and sunitinib, 133 assigned regorafenib and 66 placebo.", "Progression-free survival, 4.8 vs 0.9 months. Hazard ratio 0.27 (0.19 to 0.39).", "c-23177515"),
            ("INVICTUS", "After at least three inhibitors, 85 assigned ripretinib and 44 placebo.", "Progression-free survival, 6.3 vs 1.0 months. Hazard ratio 0.15 (0.09 to 0.25).", "c-32511981 c-36485007"),
        ], [92, 177, 187, 70], 10.8, 14, 6)
        y = self.section(y, "What happened to deaths and switches?",
                         "The sunitinib trial’s separate progression-free endpoint counted deaths and yielded 24.1 versus 6.0 weeks. By the longer analysis, 361 people had entered and 103 of 118 assigned placebo received open-label sunitinib. Median survival by assignment was 72.7 versus 64.9 weeks. The modeled placebo median of 39 weeks assumes no switching and depends on assumptions about treatment effects.",
                         "c-label-sunitinib c-22661587")
        y = self.section(y, "An earlier line required a new randomized test",
                         "INTRIGUE assigned ripretinib or sunitinib after imatinib. Among 327 with a primary KIT exon 11 mutation, median progression-free survival was 8.3 versus 7.0 months (hazard ratio 0.88, 95% interval 0.66 to 1.16). Superiority was not established. Across all 453 randomized, medians were 8.0 versus 8.3 months (hazard ratio 1.05, 0.82 to 1.33).",
                         "c-35947817 c-40408605")
        self.end(self.note(y, "A testing sequence can close",
                           "In INVICTUS the response comparison missed its prespecified significance boundary. The planned sequence therefore precluded formal testing of overall survival. Later survival observations must retain that limitation.",
                           "c-32511981 c-36485007"))

        y = self.begin("Sunitinib and bezuclastinib cover different KIT alterations in laboratory studies. In PEAK part 2, the randomized question was whether adding bezuclastinib improved outcomes on continuous sunitinib.")
        y = self.section(y, "Who entered the primary comparison?",
                         "After progression on or intolerance to imatinib, 204 people were assigned the combination and 209 sunitinib alone. Known platelet-derived growth factor receptor drivers and known SDH deficiency were excluded. Blinded independent review assessed progression or death. A first-line exon 9 substudy has different eligibility. The earlier PLX9486 (bezuclastinib) combination cohort had 15 efficacy-evaluable patients without a randomized control.",
                         "c-nct05208047 c-asco-11500 c-label-bezuclastinib c-34236401 b-p30792533")
        top = y
        y = self.figure(top, 180, "Progression or death   /   hazard ratios and 95% confidence intervals",
                        "c-fda-bezuclastinib c-ctos-peak")
        def axis(v):
            return L+164+212*log10(v/.2)/log10(1.5/.2)
        for tick in (.25, .5, 1, 1.5):
            x = axis(tick)
            self.line(x, top+41, x, top+116, INK if tick == 1 else RULE, 1)
            self.text(x, top+132, f"{tick:g}", 10, BODY, MUTED, "center")
        for i, (name, a, b, c, color) in enumerate([
            ("All randomized, 413", .39, .50, .65, TEAL),
            ("Any KIT exon 9, 66", .29, .60, 1.23, PLUM),
        ]):
            h = top+60+39*i
            self.text(L+15, h+4, name, 10.8, BOLD)
            self.line(axis(a), h, axis(c), h, color, 2.2)
            self.dot(axis(b), h, 5, color)
            self.text(R-15, h+4, f"{b:.2f} ({a:.2f} to {c:.2f})", 11, BOLD, color, "right")
        self.text(W/2, top+160, "Below 1 favors the combination. The axis is logarithmic. Data cutoff 30 September 2025.", 10.6, BODY, MUTED, "center")
        y = self.section(y, "What did the combination add?",
                         "Median progression-free survival was 16.5 versus 9.2 months. Response rates were 46% versus 26%. The 7.3-month difference between group medians is not an individual gain. Overall survival was immature. Without a bezuclastinib-only arm, the trial cannot establish synergy. The November 2026 conference subgroup above included 32 versus 34 people. Its interval crosses 1 and cannot establish a different effect by exon status.",
                         "c-fda-bezuclastinib c-asco-11500 c-ctos-peak")
        self.end(self.note(y, "Why did 9.2 months become 5.7?",
                           "Only 128 of 209 controls switched to the combination. Among these 128, median progression-free survival was 5.7 months before switching and 7.4 months after. Those with prolonged initial control could remain on sunitinib. The switch was not randomized.",
                           "c-ctos-peak c-label-bezuclastinib"))

    def safety(self):
        top = self.begin("A randomized denominator answers a question about assignment. A safety denominator usually requires exposure. A label may combine treatment periods that the randomized analysis keeps separate.")
        y = self.figure(top, 175, "PEAK   /   three populations", "c-label-bezuclastinib c-ctos-peak")
        for i, (group, a, b, total) in enumerate([
            ("Assigned", "204 combination", "209 sunitinib alone", 413),
            ("Exposed", "204 combination", "208 sunitinib alone", 412),
            ("Liver safety pool", "204 initially assigned", "128 switched + 55 other", 387),
        ]):
            z = top+39+35*i
            self.text(L+15, z+17, group, 10.9, BOLD)
            self.node(L+126, z, 142, a, TEAL, 10.3)
            self.text(L+280, z+17, "+", 12.5, BOLD, INK, "center")
            self.node(L+293, z, 158, b, BLUE if i < 2 else TEAL, 10.3)
            self.text(R-15, z+17, f"= {total}", 11.7, BOLD, INK, "right")
        self.text(L+15, top+157, "The 387 include combination recipients in other parts of PEAK. They have no parallel control pool.", 10.5)
        y = self.section(y, "A boxed warning about liver injury",
                         "Among the 387 receiving the combination, 43% had increased liver transaminases, including 8% with grade 3 increases. In the separate randomized safety comparison, the conference analysis recorded grade 3 or worse treatment-related events of any kind in 146 of 204 versus 109 of 208 people. These are different endpoints.",
                         "c-label-bezuclastinib c-asco-11500 c-ctos-peak")
        y = self.table(y, ["INTRIGUE grade 3 or 4 events", "Ripretinib", "Sunitinib", "Ref."], [
            ("During treatment, 1 Sep 2021", "92 of 223", "145 of 221", "c-35947817"),
            ("Attributed to drug, same cutoff", "59 of 223", "122 of 221", "c-35947817"),
            ("During treatment, 15 Mar 2023", "96 of 223", "149 of 221", "c-40408605"),
        ], [228, 126, 124, 48])
        self.end(self.note(y, "The timing of a questionnaire matters too",
                           "In INTRIGUE, 199 participants per arm completed a baseline quality-of-life questionnaire. Day 29 followed four weeks of sunitinib dosing. Most scales favored continuous ripretinib. By the next cycle, after two weeks off sunitinib, scores were similar. Missing forms can change who is represented.",
                           "c-37598656 c-35947817"))

        y = self.begin("These selected US Food and Drug Administration (FDA) actions concern gastrointestinal stromal tumors. An approval date, a label revision date and a trial cutoff can be years apart.")
        indications = {
            "c-imatinib-2002": "Accelerated. Unresectable or metastatic KIT (CD117)-positive disease.",
            "c-sunitinib-2006": "Regular. Progression on or intolerance to imatinib.",
            "c-imatinib-2008": "Regular. Unresectable or metastatic CD117-positive disease.",
            "c-imatinib-adjuvant-2008": "Accelerated. Adults after grossly complete resection of CD117-positive disease.",
            "c-imatinib-adjuvant-2012": "Regular. Adults after grossly complete resection of CD117-positive disease.",
            "c-regorafenib-2013": "Locally advanced, unresectable or metastatic disease after imatinib and sunitinib.",
            "c-avapritinib-2020": "Adults with unresectable or metastatic disease and a PDGFRA exon 18 mutation, including D842V.",
            "c-ripretinib-2020": "Adults with advanced disease after three or more kinase inhibitors including imatinib.",
            "c-bezuclastinib-2026": "Adults with advanced disease previously treated with imatinib.",
        }
        rows = [(r["date"], r["regimen"], indications[r["id"]], r["refs"][0]) for r in self.data["actions"]]
        y = self.table(y, ["Action date", "Agent", "US indication and action", "Ref."],
                       rows, [80, 109, 292, 45], 10.5, 13.2, 5.2)
        y = self.section(y, "Trial rules and approved indications",
                         "The November 2026 combination indication requires no particular KIT genotype. INVICTUS specified prior imatinib, sunitinib and regorafenib. The ripretinib label names only imatinib within its requirement for three or more prior kinase inhibitors.",
                         "c-fda-bezuclastinib c-label-ripretinib c-32511981")
        self.end(self.note(y, "What the table leaves out",
                           "The full labels address additional risks, including liver toxicity with sunitinib and regorafenib, cognitive effects and intracranial bleeding with avapritinib, and cardiac dysfunction and new skin cancers with ripretinib.",
                           "c-su-current c-label-regorafenib c-label-avapritinib c-label-ripretinib"))

    def pipeline(self):
        y = self.begin("An early activity estimate, a randomized protocol and an established clinical comparison belong to different stages of evidence. The following studies illustrate what each design leaves open.")
        y = self.section(y, "Velzatinib   /   StrateGIST 1 conference results",
                         "At the 15 December 2025 analysis, 11 of 18 evaluable first-line participants had an unconfirmed response (61%, 95% interval 35.7% to 82.7%). At the selected second-line exposure, the table showed 16 of 46 responses (35%). A separate abstract gave 33% confirmed. These are 2026 American Society of Clinical Oncology reports. The later November meeting program identifies an update but supplies no verifiable outcome table.",
                         "c-asco-11501 c-asco-tps11588 c-ctos-program")
        y = self.table(y, ["Phase 3 protocol", "Design and estimated enrollment", "Registry update", "Ref."], [
            ("StrateGIST 3", "450 after progression on or intolerance to imatinib. Velzatinib vs sunitinib.", "Recruiting, 5 Oct 2026", "c-nct07218926"),
            ("StrateGIST Frontline", "800 with no prior systemic treatment for their advanced disease. Velzatinib vs imatinib.", "Recruiting, 8 Dec 2026", "c-nct07585266"),
            ("INSIGHT", "54 after imatinib progression. Plasma-selected KIT disease. Ripretinib vs sunitinib. See page 27.", "Active, recruitment closed, 17 Dec 2026", "c-nct05734105"),
        ], [110, 238, 129, 49], 10.9, 14, 6)
        y = self.section(y, "An alternative target in SDH-deficient disease",
                         "Methylation can alter how regulatory regions contact the fibroblast growth factor gene FGF4. In a model from one patient’s tumor, blocking fibroblast growth factor receptors slowed growth. A phase 2 study reported in 2026 tested rogaratinib in adults with advanced disease and loss of SDHB staining. At 1 August 2024, 10 of 24 had a confirmed partial response.",
                         "b-p31666694 c-42191879 c-nct04595747")
        self.end(self.note(y, "A change on treatment can have another explanation",
                           "Serum phosphate increased with rogaratinib exposure without correlating with response. Fifteen of 24 needed dose reductions. The study had a single arm. A biological effect of exposure cannot tell us who benefits more than they would on another treatment.",
                           "c-42191879 c-30807645"))

    def resistance(self):
        top = self.begin("A resistant population can expand under treatment. The first time a test detects a mutation may be much later than the first time a cell carried it. The illustration is a fictional course.")
        y = self.figure(top, 211, "Two lesions   /   a shared KIT deletion and different additional variants",
                        "e-18623623 b-p15930355 b-p30792533")
        self.node(L+16, top+75, 105, "Exon 11 deletion", INK)
        self.arrow(L+128, top+88, L+170, top+58)
        self.arrow(L+128, top+88, L+170, top+122)
        self.node(L+175, top+44, 120, "Liver", TEAL)
        self.node(L+175, top+108, 120, "Peritoneum", PLUM)
        self.arrow(L+300, top+57, L+341, top+57)
        self.arrow(L+300, top+121, L+341, top+121)
        self.node(L+346, top+44, 161, "Deletion + V654A", TEAL)
        self.node(L+346, top+108, 161, "Deletion + N822K", PLUM)
        self.text(L+426, top+86, "Month 15   /   ATP pocket", 10.6, BOLD, TEAL, "center")
        self.text(L+426, top+150, "Month 21   /   activation loop", 10.6, BOLD, PLUM, "center")
        self.para(L+16, top+166, "At month 21 plasma contains all three alterations. Tissue localizes the new findings. The branches describe the biopsies and do not establish exactly when each variant arose.", WIDTH-32, 10.8, 14.1)
        y = self.section(y, "How much diversity can one sample miss?",
                         "Among 14 selected patients operated on after progression, 11 had primary KIT mutations. Nine of those 11 had secondary mutations. Six of the nine had different secondary changes across metastases. Three had two secondary mutations within a metastasis. This surgical sample demonstrates heterogeneity without estimating its prevalence in all advanced disease.",
                         "e-18623623")
        y = self.section(y, "Different mechanisms can preserve ancestry",
                         "In a progressing gastric tumor reported in 2026, the original KIT exon 11 DNA change persisted but KIT staining disappeared. RNA revealed an EML4::NTRK3 fusion. A cell experiment supported a change in growth dependence. The patient did not receive a TRK inhibitor. The case cannot establish a clinical response to one.",
                         "b-p41559406")
        self.end(self.note(y, "Follow PDGFRA on its own terms",
                           "A small series after avapritinib or imatinib found secondary PDGFRA changes in six of seven patients. These included positions Val658 and Gly680. The clinical observations and the engineered T674I crystal structure on page 12 address different questions.",
                           "b-p32972961 m-p38167404", SKY, BLUE))

        top = self.begin("Contrast-enhanced computed tomography (CT) shows a lesion’s dimensions and its attenuation in Hounsfield units (HU). An outer contour can remain nearly unchanged as the tissue inside it changes.")
        y = self.figure(top, 191, "Fictional first follow-up   /   same contrast phase", "e-39136705 c-17470865 e-19097774")
        for i, (name, d, hu, color) in enumerate([("Baseline", 60, 80, MUTED), ("First scan", 57, 56, INK)]):
            x = L+88+145*i
            self.text(x, top+50, name, 11, BOLD, INK, "center")
            self.dot(x, top+101, d*.65, color)
            self.line(x-d*.65, top+101, x+d*.65, top+101, white, 1.7)
            self.text(x, top+162, f"{d} mm   /   {hu} HU", 11.2, BOLD, INK, "center")
        self.line(L+309, top+43, L+309, top+163)
        self.text(L+328, top+66, "Diameter falls 5%", 11.5, BOLD, PLUM)
        self.text(L+328, top+84, "3 mm divided by 60 mm", 11)
        self.text(L+328, top+116, "Attenuation falls 30%", 11.5, BOLD, TEAL)
        self.text(L+328, top+134, "24 HU divided by 80 HU", 11)
        self.text(L+328, top+165, "Schematic, one target", 10.3, BODY, MUTED)
        y = self.section(y, "A stable diameter under RECIST 1.1",
                         "The Response Evaluation Criteria in Solid Tumors use the sum of target measurements. Partial response requires at least a 30% decrease from baseline. Target progression requires at least a 20% increase from the smallest sum observed, including baseline, and an absolute increase of at least 5 mm. A new metastasis can change the overall result.",
                         "e-19097774 e-39136705")
        y = self.section(y, "A partial response under Choi criteria",
                         "Without progression elsewhere, a drop of at least 10% in size or 15% in density can qualify under the cited Choi table. The attenuation change above meets that condition. Contrast timing and region placement must be comparable. A new enhancing nodule inside the mass can indicate progression even as the average attenuation falls.",
                         "e-39136705 c-17470865")
        self.end(self.note(y, "Why compare attenuation at all?",
                           "The original imatinib study compared CT with metabolic imaging in 40 people with 172 lesions. Another analysis examined two-month response and subsequent progression in 58 people. Substituting a new response rule in another trial would change what that trial measured.",
                           "c-17470865 e-17470866", SKY, BLUE))

    def sampling(self):
        top = self.begin("Circulating tumor DNA (ctDNA) is the tumor-derived fraction of cell-free DNA in blood. A negative plasma result can reflect low shedding or limited detection. Missing plasma is a separate observation.")
        y = self.figure(top, 189, "INTRIGUE   /   nested baseline populations", "c-38182785 c-35947817")
        plasma = self.data["plasma"]
        for i, row in enumerate(plasma):
            h = top+45+29*i
            self.text(L+15, h+9, row["stage"], 10.7, BOLD)
            self.box(L+215, h-3, 230, 16, white)
            self.box(L+215, h-3, 230*row["people"]/plasma[0]["people"], 16, (INK, BLUE, PLUM, TEAL)[i])
            self.text(R-18, h+9, row["people"], 11.5, BOLD, INK, "right")
        self.text(L+15, top+171, "Each bar counts people, once per stage. A person may contribute several mutations.", 10.8)
        y = self.section(y, "Does 213 mean 59% or 47%?",
                         "Among 362 people with an analyzed baseline sample, 213 had a KIT call (59%). Of all 453 randomized, 213 had a documented KIT call here (47%). Molecular status is unknown for 91 people outside the plasma analysis. In a separate 31-person combination study, 12 had the primary driver detected at baseline. Sixteen had already received imatinib.",
                         "c-38182785 g-msk25-paper")
        y = self.table(y, ["Exploratory KIT profile", "Ripretinib", "Sunitinib", "Ref."], [
            ("Exon 11 plus 13 or 14 only", "4.0 months, n = 21", "15.0 months, n = 20", "c-38182785"),
            ("Exon 11 plus 17 or 18 only", "14.2 months, n = 27", "1.5 months, n = 25", "c-38182785"),
        ], [181, 147, 146, 52])
        y = self.para(L, y-6, "The table shows median progression-free survival. The groups were small, excluded mixed profiles and came from a trial whose primary comparison did not establish superiority.")+15
        self.end(self.note(y, "INSIGHT makes molecular selection prospective",
                           "Entry requires progression on imatinib and plasma KIT exon 11 plus 17 or 18. A history of exon 9 or a plasma exon 9, 13 or 14 mutation excludes entry. The registry update of 17 December 2026 had no posted results. The earlier subgroup findings remain exploratory.",
                           "c-nct05734105 c-39229786 c-38182785", SKY, BLUE))

        top = self.begin("Use one tumor specimen as the unit. A qualifying call changes protein sequence or a splice site. Calls marked germline are excluded. An unspecified origin remains unresolved. Count each eligible tumor once.")
        y = self.figure(top, 207, "MSK 2023   /   469 tumors with both genes on panel",
                        "g-msk23 g-msk23-matrix g-port g-datahub")
        group = next(r for r in self.data["subsets"] if r["id"] == "g-msk23-all")
        a, b, c, d = (group[k] for k in ("both", "kitOnly", "pdgfraOnly", "neither"))
        for i, label in enumerate(("PDGFRA call", "No PDGFRA call", "Total")):
            self.text(L+202+120*i, top+52, label, 10.8, BOLD, MUTED, "center")
        for i, (name, values) in enumerate([("KIT call", (a, b, a+b)), ("No KIT call", (c, d, c+d)), ("Total", (a+c, b+d, a+b+c+d))]):
            h = top+61+34*i
            self.text(L+18, h+21, name, 11, BOLD)
            for j, n in enumerate(values):
                x = L+202+120*j
                color = (BLUSH if i == j == 0 else MINT) if i < 2 and j < 2 else SKY
                self.box(x-58, h, 116, 31, color)
                self.text(x, h+21, n, 13, BOLD, INK, "center")
        self.text(W/2, top+188, f"Either call   /   {b} + {c} + {a} = {a+b+c}     or     {a+b+c+d} minus {d} = {a+b+c}", 12, BOLD, TEAL, "center")
        y = self.section(y, "Counting across two assays",
                         "Adding 353 to 52 would count the two shared tumors twice. Apply the same logic to a second assay. Among 469 tumors, KIT had 353 qualifying sequence calls at the specimen level and 15 copy codes of +2. Fourteen specimens had both. That leaves 353 + 15 minus 14 = 354 tumors with a sequence call or an extreme copy code. None had an exact KIT code of -2.",
                         "g-msk23 g-msk23-matrix g-format")
        y = self.section(y, "A zero depends on the assay",
                         "No selected CDKN2A sequence call passed these filters, but 99 tumors had a CDKN2A copy code of -2. For RB1, nine source values were -2 and six were -1.5. The portal groups all 15 as -2. The atlas keeps the fractional values separate. These category codes cannot specify the true number of copies in each tumor cell.",
                         "g-msk23-matrix g-msk23 g-format")
        self.end(self.note(y, "Reproduce with the atlas examples",
                           "In the extracted examples folder, run python3 -B gist_lab.py or Rscript --vanilla gist_lab.R. In the tab-separated output, compare g-msk23-all against subsets.csv. Shared keys and repeated specimens limit the inference even when both languages agree.",
                           "g-msk23 g-msk25 g-datahub", SKY, BLUE))

    def cases(self):
        groups = [
            ("Three fictional referrals illustrate why the original specimen matters. Read the first observation, pause to name what is missing, then compare your answer with the next finding.", [
                ("e-operative", "A gastric spindle cell tumor stains for KIT and DOG1. After surgery it measures 4 cm with three mitoses in 5 mm². A microscopic margin is involved. What could change the risk category?",
                 "The operative note describes fracture with spillage. Margin involvement alone would not supply that information. The modified NIH scheme places rupture in its high-risk category. Three recurrence-free years later, an extension trial has its own eligibility rules."),
                ("e-sdh", "Gastric nodules have rounded cells and no detected KIT or PDGFRA change. SDHB is absent in the tumor and present in adjacent normal cells. What could sequencing have missed?",
                 "The tumor shows SDHC promoter methylation. The stain and the methylation result support a functional explanation. They do not establish a familial syndrome. A response rate from adults with advanced disease cannot forecast this person’s course."),
                ("e-nf1", "A person with neurofibromatosis type 1 has three small bowel nodules. The sampled nodules contain KIT-positive spindle cells with retained SDHB. Are all three metastases?",
                 "Separate primaries are possible. Two nodules had no qualifying KIT or PDGFRA alteration. The third was untested. Shared morphology cannot establish common ancestry. A proposed risk score from a retrospective cohort also needs independent validation."),
            ]),
            ("Three more fictional histories follow findings across an imaging study, a structural model and a later blood sample. A change of material can alter the question even when the gene stays the same.", [
                ("e-bowel", "A jejunal tumor carries a KIT exon 9 duplication. Liver metastases are confirmed. A 60 mm target becomes 57 mm and drops from 80 to 56 HU on matched scans. Which evidence travels with the variant?",
                 "The density drop meets the illustrated Choi criterion without a size response by RECIST. The MetaGIST interaction concerned starting dose in advanced disease. A second referral after complete resection raises a separate adjuvant question."),
                ("e-loop", "An unresectable gastric tumor has a PDGFRA exon 18 mutation. The laboratory clarifies p.Asp842Val. A colleague opens 8PQH. Does the crystal depict that substitution?",
                 "The crystal contains Asp842. NAVIGATOR supplies D842V clinical data. After response, progression samples show an additional V658A call. A prior specimen and its assay coverage help evaluate timing. A small series cannot identify an optimal subsequent treatment."),
                ("e-branches", "Two metastases share a KIT exon 11 deletion. At progression one carries V654A and the other N822K. Both later appear in plasma. Does one of the two INTRIGUE subgroup results apply?",
                 "Both groups on page 27 excluded mixed secondary classes. The tissue samples localize the findings. Plasma alone cannot assign a mutation to a lesion or place both changes on the same DNA molecule."),
            ]),
        ]
        records = {c["id"]: c for c in self.data["cases"]}
        routes = {
            "e-operative": [(14, "Risk groups"), (15, "Rupture"), (17, "Extension trials")],
            "e-sdh": [(5, "Stains"), (8, "SDH biology"), (24, "Rogaratinib study")],
            "e-nf1": [(9, "NF1"), (14, "Risk models")],
            "e-bowel": [(18, "MetaGIST"), (26, "Measurement")],
            "e-loop": [(7, "Asp842"), (12, "Constructs"), (19, "NAVIGATOR")],
            "e-branches": [(25, "Lesions"), (27, "INTRIGUE")],
        }
        for i, (intro, cases) in enumerate(groups):
            y = self.begin(intro)
            for j, (key, question, answer) in enumerate(cases):
                r = records[key]
                self.heading(y+14, f"{i*3+j+1:02d}   /   {r['name']}", r["refs"], color=PLUM)
                y = self.para(L, y+22, question)+9
                height = len(simpleSplit(answer, BODY, 11.3, WIDTH-32))*15.2+21
                self.box(L, y, WIDTH, height, PAPER)
                self.box(L, y, 3, height, TEAL)
                self.para(L+16, y+9, answer, WIDTH-32, 11.3, 15.2)
                y += height+19
                x = L+16
                self.text(x, y, "Revisit", 10.4, BOLD, MUTED)
                x += 53
                for page, label in routes[key]:
                    text = f"{label}  /  {page}"
                    self.text(x, y, text, 10.5, BOLD, BLUE)
                    self.link(f"page-{page}", x, y-11, span(text, 10.5, BOLD)+4, 15)
                    x += span(text, 10.5, BOLD)+23
                y += 28
            self.end(y-28)

    def audit(self):
        y = self.begin("This is a selective educational review of evidence available through 22 December 2026. Its examples show how to check an interpretation. They cannot provide personal treatment advice.")
        y = self.table(y, ["Question", "A worked check", "Page", "Ref."], [
            ("What was tested?", "KIT staining identifies protein in particular cells. DNA and RNA tests have different coverage and failure modes.", "5", "b-p19606013 b-p33258138"),
            ("Which denominator?", "The same D842V response cohort was reported twice. The FDA exon 18 group uses a different dose restriction.", "19", "c-fda-navigator b-p33465704"),
            ("What was assigned?", "The PEAK crossover cohort was selected after initial assignment. A treatment switch starts a new clock.", "21", "c-ctos-peak"),
            ("What was measured?", "A size-only comparison can overlook a large attenuation change in a treated lesion.", "26", "e-39136705"),
            ("Which records overlap?", "The two MSK studies share specimen and patient keys. Tissue and plasma answer different questions.", "13", "g-msk23 g-msk25"),
        ], [131, 281, 45, 69], 10.9, 14, 6)
        y = self.section(y, "Study dates and sources",
                         "The linked index covers the complete atlas, including background reading. Numbers match the offline reader. Source IDs also appear in sources.csv. A registry date records an update. A paper can use an earlier data cutoff, and a later label can revise safety information. Abstract-only reports can omit details. The IMADGIST example on page 17 preserves conflicting precision estimates from a single paper.",
                         "c-39241959 c-nct02260505 c-label-bezuclastinib")
        y = self.section(y, "Illustration and sequence credits",
                         "Figures and case histories are original educational illustrations. The pocket views project Protein Data Bank coordinates from RCSB PDB. KIT and PDGFRA residue numbers use the human precursor sequences in UniProtKB, P10721 and P16234, credited to the UniProt Consortium.",
                         "m-1t46 m-3g0e b-uni-kit b-uni-pdgfra")
        y = self.note(y, "Public data credit",
                      "Cohort, subset, count and overlap tables are adapted aggregates from cBioPortal Datahub. They are available under the Open Database License 1.0 (ODbL).",
                      "g-datahub g-msk23-matrix g-msk25-matrix", MINT, TEAL)
        url = "https://opendatacommons.org/licenses/odbl/1-0/"
        self.text(L, y+17, url, 10.5, BODY, BLUE)
        self.link(url, L, y+6, span(url, 10.5), 14)
        self.end(y+20)

    def bibliography(self):
        """Keep sources in reader order, with one external link and a named destination per entry."""
        x, width = L+42, WIDTH-42
        pages = [[]]
        top = 112
        y = top
        for n, source in enumerate(self.data["sources"], 1):
            header = f"{source['author']} ({source['year']})   /   {source['id']}   /   {source['title']}"
            locator = source["locator"]
            height = (len(simpleSplit(header, BODY, 9.5, width))*11.3
                      + len(simpleSplit(locator, BODY, 9.2, width))*11.1 + 8)
            if y+height > BOTTOM:
                pages.append([])
                y = top
            pages[-1].append((n, header, locator, source["url"], height))
            y += height
        for page in pages:
            title = f"Sources   /   {page[0][0]} to {page[-1][0]}"
            self.frame(title, "Full atlas source index", BLUE)
            self.text(L, 80, title, 23, SERIF)
            self.text(L, 99, "Open a blue title for the source. A page link returns to its first citation in this guide.", 10.8, BODY, MUTED)
            y = top
            for n, header, locator, url, h in page:
                self.pdf.bookmarkPage(f"ref-{n}", fit="FitH", top=H-y+15)
                self.line(L, y-3, R, y-3)
                self.text(L, y+10, f"[{n}]", 10.6, BOLD, TEAL)
                if n in self.cited:
                    dest = self.cited[n]
                    self.text(L, y+24, f"p. {dest}", 9.7, BOLD, BLUE)
                    self.link(f"page-{dest}", L, y+12, 33, 14)
                after = self.para(x, y, header, width, 9.5, 11.3, BLUE)
                self.link(url, x, y, width, after-y)
                self.para(x, after, locator, width, 9.2, 11.1, MUTED)
                y += h
            if page is pages[-1] and y <= 417:
                self.study_finder()
            self.end(y)

    def study_finder(self):
        """Use the space below the final entries for an alphabetical index of selected studies."""
        rows = [
            ("ACOSOG Z9001", 16), ("B2222", 18), ("BFR14", 18), ("EORTC 62005", 18),
            ("EORTC 62024", 16), ("GRID", 20), ("IMADGIST", 17), ("INSIGHT", 27),
            ("INTRIGUE", 20), ("INVICTUS", 20), ("MetaGIST", 18), ("NAVIGATOR", 19),
            ("PEAK", 21), ("PERSIST-5", 17), ("RTOG 0132", 15), ("S0033", 18),
            ("SSGXVIII/AIO", 16), ("SSG XXII", 17), ("StrateGIST 1", 24),
            ("StrateGIST 3", 24), ("StrateGIST Frontline", 24), ("VOYAGER", 19),
        ]
        self.box(L, 426, WIDTH, 305, PAPER)
        self.text(L+16, 457, "Clinical study finder", 21, SERIF)
        self.text(L+16, 478, "Select a study to return to its main discussion. Numbers below are guide pages.", 11, BODY, MUTED)
        for i, (label, page) in enumerate(rows):
            x = L+16+257*(i//11)
            y = 504+20.5*(i%11)
            self.line(x, y-13.6, x+236, y-13.6)
            self.text(x, y, label, 10.9, BOLD, TEAL)
            self.text(x+236, y, page, 10.9, BOLD, BLUE, "right")
            self.link(f"page-{page}", x, y-12, 236, 18)


def build_guide(data: dict) -> bytes:
    """Return a deterministic guide without changing the reader data or writing files."""
    register_fonts()
    stream = BytesIO()
    guide = Guide(data, stream)
    guide.cover()
    guide.contents()
    guide.tissue()
    guide.drivers()
    guide.signaling()
    guide.structure()
    guide.cohorts()
    guide.surgery()
    guide.adjuvant()
    guide.advanced()
    guide.comparison()
    guide.safety()
    guide.pipeline()
    guide.resistance()
    guide.sampling()
    guide.cases()
    guide.audit()
    guide.bibliography()
    guide.pdf.save()
    return stream.getvalue()


if __name__ == "__main__":
    from build import GUIDE, ROOT, read_data

    output = ROOT / "output" / "pdf" / GUIDE
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(build_guide(read_data()))
