"""Print companion to the RTK Atlas. Render from the same ordered, offline evidence as the reader."""

from io import BytesIO
from math import dist, exp, log, sqrt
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
BOTTOM = 736
DATE = "22 December 2026"
UPDATE = "29 December 2026"
INK = HexColor("#152f40")
TEAL = HexColor("#006862")
BLUE = HexColor("#3157a0")
RED = HexColor("#b2432c")
PAPER = HexColor("#f7f7f3")
MINT = HexColor("#e6f2ee")
SKY = HexColor("#ebf0f9")
PEACH = HexColor("#faeee8")
MUTED = HexColor("#435b65")
RULE = HexColor("#bdcdce")
BODY, BOLD, SERIF = "RTKSans", "RTKBold", "RTKSerif"

# A chapter may have two plates. Order also supplies the clickable contents and outline.
PAGES = [
    ("Cover", "Receptor tyrosine kinases"),
    ("Map", "How to use this guide"),
    ("01 / 07", "One receptor, three tests"),
    ("01", "The human receptor families"),
    ("01", "Anatomy of a receptor"),
    ("02", "How partners activate a receptor"),
    ("03", "Several routes from one receptor"),
    ("04", "Where a signal persists"),
    ("05", "Reading a developmental phenotype"),
    ("06", "What an alteration changes"),
    ("07", "When molecular tests disagree"),
    ("08", "Counting overlapping events"),
    ("08", "Which specimens were eligible?"),
    ("09", "A drug and its competitors"),
    ("10", "Two surfaces on HER2"),
    ("11", "A measurement inside the kinase"),
    ("12", "How signaling returns"),
    ("13", "How to read a clinical comparison"),
    ("14", "EGFR and MET in lung cancer"),
    ("15", "HER2 in breast cancer"),
    ("15", "One comparator in two comparisons"),
    ("16", "A fusion travels with its context"),
    ("17", "Which FGFR, which disease?"),
    ("18", "FLT3 in acute myeloid leukemia"),
    ("02 / 19", "KIT from stem cell factor to resistance"),
    ("19", "KIT, PDGFRA and clinical endpoints"),
    ("20", "A blood marker and a vascular target"),
    ("13-20", "Reading a US regulatory decision"),
]
CONTENTS = [
    (3, 10, "Receptors and signaling", TEAL),
    (11, 17, "Measurements and interventions", BLUE),
    (18, len(PAGES), "Clinical evidence", RED),
]

PATHS = [
    ("A", "Biology", "1, 21, 5, 22–24", TEAL),
    ("B", "Molecular biology", "2, 25, 26, 3, 27, 4, 28, 11", BLUE),
    ("C", "Cancer biology", "6, 29, 30, 7, 8, 31, 32, 12", RED),
    ("D", "Pharmacology", "9, 33, 34, 10, 35, 12, 13, 36, 14–20", HexColor("#634881")),
]
WORKBOOK = len(PAGES) + 1


def register_fonts():
    folder = Path("/System/Library/Fonts/Supplemental")
    filenames = ("Arial.ttf", "Arial Bold.ttf", "Georgia.ttf")
    if not folder.is_dir():
        folder = Path("/usr/share/fonts/truetype/liberation2")
        filenames = ("LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf", "LiberationSerif-Regular.ttf")
    for font, filename in zip((BODY, BOLD, SERIF), filenames):
        pdfmetrics.registerFont(TTFont(font, str(folder / filename)))


def span(text, size=11.5, font=BODY):
    return pdfmetrics.stringWidth(str(text), font, size)


def delta(a, b):
    return tuple(x-y for x, y in zip(a, b))


def dot(a, b):
    return sum(x*y for x, y in zip(a, b))


def unit(v):
    length = sqrt(dot(v, v))
    return tuple(x/length for x in v)


def perpendicular(axis, v):
    return unit(delta(v, [x*dot(axis, v) for x in axis]))


def center(points):
    return tuple(sum(c)/len(c) for c in zip(*points))


class Guide:
    """Draw with a top-left origin. Flow prose and tables around fixed-height teaching figures."""

    def __init__(self, data, stream):
        self.pdf = Canvas(stream, pagesize=letter, invariant=1, pageCompression=1, initialFontName=BODY)
        self.pdf.setTitle("RTK Atlas | Receptor tyrosine kinases")
        self.pdf.setCreator("RTK Atlas")
        self.pdf.setAuthor("RTK Atlas")
        self.pdf.setSubject(f"Educational review through {DATE}. Focused update on {UPDATE}.")
        self.pdf.setDateFormatter(lambda *_: "D:20261229120000Z")
        self.data = data
        self.records = {r["id"]: r for table in ("receptors", "assays", "pairs", "complexes", "trials", "pathways")
                        for r in data[table]}
        self.sources = {s["id"]: (i, s) for i, s in enumerate(data["sources"], 1)}
        self.cited = {}
        self.labs = sorted(data["investigations"], key=lambda row: row["id"])
        self.answers = WORKBOOK + len(self.labs) + 1
        self.index = self.answers + len(PATHS)
        self.page = 0

    def text(self, x, y, value, size=11.5, font=BODY, color=INK, align="left"):
        width = span(value, size, font)
        if align == "right":
            x -= width
        elif align == "center":
            x -= width / 2
        self.pdf.setFont(font, size)
        self.pdf.setFillColor(color)
        self.pdf.drawString(x, H - y, str(value))

    def para(self, x, y, text, width=WIDTH, size=11.5, step=15.3, color=INK, font=BODY):
        for part in simpleSplit(text, font, size, width):
            if span(part, size, font) > width + 0.1:
                raise ValueError(f"Line too long on page {self.page}: {part}")
            self.text(x, y + size, part, size, font, color)
            y += step
        return y

    def box(self, x, y, w, h, fill, radius=0):
        self.pdf.setFillColor(fill)
        self.pdf.roundRect(x, H - y - h, w, h, radius, fill=1, stroke=0)

    def dot(self, x, y, radius, color):
        self.pdf.setFillColor(color)
        self.pdf.circle(x, H - y, radius, stroke=0, fill=1)

    def line(self, x, y, a, b, color=RULE, weight=.7):
        self.pdf.setLineWidth(weight)
        self.pdf.setStrokeColor(color)
        self.pdf.line(x, H - y, a, H - b)

    def arrow(self, x, y, a, b, color=TEAL, weight=1.5):
        self.line(x, y, a, b, color, weight)
        length = dist((x, y), (a, b))
        dx, dy = (a-x)/length, (b-y)/length
        for side in (-1, 1):
            self.line(a, b, a-5*dx+side*3*dy, b-5*dy-side*3*dx, color, weight)

    def link(self, target, x, y, width, height):
        rect = (x, H - y - height, x + width, H - y)
        if target.startswith("https:"):
            self.pdf.linkURL(target, rect, relative=0, thickness=0)
        else:
            self.pdf.linkRect("", target, Rect=rect, relative=0, thickness=0)

    def cite(self, keys, x, y):
        """Use the atlas's master numbers, even when earlier sources are omitted here."""
        keys = keys.split() if isinstance(keys, str) else keys
        for key in reversed(keys):
            number, _ = self.sources[key]
            self.cited.setdefault(number, (key, self.page))
            label = f"[{number}]"
            width = span(label, 9, BOLD)
            self.text(x, y, label, 9, BOLD, BLUE, "right")
            self.link(f"ref-{number}", x-width-1, y-9, width+2, 12)
            x -= width + 5
        return x

    def heading(self, y, label, refs, x=L, width=WIDTH, size=13.2, color=INK):
        left = self.cite(refs, x+width, y)
        if x + span(label, size, BOLD) > left:
            raise ValueError(f"Heading and citations collide on page {self.page}: {label}")
        self.text(x, y, label, size, BOLD, color)

    def frame(self, title, group, color):
        self.page += 1
        key = f"page-{self.page}"
        self.pdf.bookmarkPage(key)
        self.pdf.addOutlineEntry(f"{self.page:02d}   {title}", key)
        self.pdf.setLineCap(1)
        self.box(L, 30, 6, 12, color)
        self.text(L+13, 40, "RTK ATLAS", 10, BOLD, INK)
        self.text(L+86, 40, group.upper(), 9.4, BOLD, color)
        self.text(R, 40, "FOCUSED UPDATE   /   29 DEC 2026", 9.4, BOLD, MUTED, "right")
        self.line(L, 51, R, 51)
        self.line(L, 748, R, 748)
        for x, name, destination in [(L, "Contents", 2), (L+62, "Activities", WORKBOOK), (L+125, "Sources", self.index)]:
            self.text(x, 766, name, 9.5, BOLD, BLUE)
            self.link(f"page-{destination}", x, 754, 54, 17)
        self.text(W/2, 766, "Educational reference only", 9.3, BODY, MUTED, "center")
        self.text(R, 767, f"{self.page:02d}", 14, BOLD, INK, "right")
        self.link("page-2", R-24, 754, 24, 18)
        self.link("page-2", L, 28, 75, 16)

    def begin(self, intro):
        number, title = PAGES[self.page]
        _, _, _, color = next(item for item in CONTENTS if item[0] <= self.page+1 <= item[1])
        self.frame(title, f"CHAPTER {number}", color)
        self.text(L, 89, title, 27, SERIF)
        return self.para(L, 101, intro, size=12.5, step=16.6, color=MUTED) + 17

    def end(self, bottom):
        if bottom > BOTTOM:
            raise ValueError(f"Content reaches footer on page {self.page}: {bottom:.1f}")
        self.pdf.showPage()

    def section(self, y, title, text, refs):
        self.heading(y+13, title, refs)
        return self.para(L, y+21, text) + 16

    def note(self, y, title, text, refs):
        height = len(simpleSplit(text, BODY, 11.3, WIDTH-32))*15.2 + 47
        self.box(L, y, WIDTH, height, PEACH)
        self.box(L, y, 3, height, RED)
        self.heading(y+21, title, refs, L+16, WIDTH-32, 12.5, RED)
        self.para(L+16, y+29, text, WIDTH-32, 11.3, 15.2)
        return y+height

    def figure(self, y, height, title, refs, fill=PAPER):
        self.box(L, y, WIDTH, height, fill)
        self.heading(y+23, title, refs, L+15, WIDTH-30, 12.4)
        return y+height+18

    def table(self, y, headers, rows, widths, size=10.9, step=14.1, pad=6.7):
        """The last item of each row supplies the citation list in the last cell."""
        self.box(L, y, WIDTH, 25, INK)
        x = L
        for label, w in zip(headers, widths, strict=True):
            self.text(x+8, y+17, label, 10.4, BOLD, white)
            x += w
        y += 25
        for i, row in enumerate(rows):
            parts = [simpleSplit(str(v), BOLD if not j else BODY, size, w-16)
                     for j, (v, w) in enumerate(zip(row[:-1], widths[:-1], strict=True))]
            height = max(map(len, parts))*step + 2*pad
            if i % 2 == 0:
                self.box(L, y, WIDTH, height, PAPER)
            x = L
            for j, lines in enumerate(parts):
                for n, part in enumerate(lines):
                    self.text(x+8, y+pad+size+n*step, part, size, BOLD if not j else BODY,
                              TEAL if not j else INK)
                x += widths[j]
            if self.cite(row[-1], R-7, y+pad+size) < x-2:
                raise ValueError(f"Citation column too narrow on page {self.page}: {row[-1]}")
            y += height
            self.line(L, y, R, y)
        return y+17

    def node(self, x, y, w, title, color=TEAL, size=10.5):
        self.box(x, y, w, 26, color, 4)
        self.text(x+w/2, y+17, title, size, BOLD, white, "center")

    def flow(self, y, labels, widths):
        gap = (WIDTH-32-sum(widths))/(len(labels)-1)
        x = L+16
        for i, (label, w) in enumerate(zip(labels, widths, strict=True)):
            if i:
                self.arrow(x-gap+5, y+13, x-5, y+13, MUTED)
            self.node(x, y, w, label, (TEAL, BLUE, INK, RED)[i])
            x += w+gap


    def cover(self):
        self.page = 1
        self.pdf.bookmarkPage("page-1")
        self.pdf.addOutlineEntry("01   Receptor tyrosine kinases", "page-1")
        self.box(0, 0, W, H, PAPER)
        self.text(L, 51, "RTK ATLAS    /    PRINT COMPANION", 11, BOLD, TEAL)
        self.text(R, 51, "EDUCATIONAL REVIEW", 11, BOLD, MUTED, "right")
        self.line(L, 67, R, 67, TEAL, 1.2)
        self.text(L, 132, "Receptor tyrosine", 51, SERIF)
        self.text(L, 190, "kinases", 51, SERIF)
        self.text(L, 229, "Reading a signal from the membrane to the clinical study", 16, BODY, MUTED)
        self.box(L, 259, WIDTH, 320, INK, 5)
        # An original conceptual diagram. Occupancy, pairing and docking are distinct.
        self.pdf.setLineCap(1)
        for i in range(33):
            x = L+20+15.2*i
            if 228 < x < 257 or 300 < x < 329:
                continue
            for y, dy in [(395, 12), (425, -12)]:
                self.dot(x, y, 3.9, MINT)
                for dx in (-1.5, 1.5):
                    self.line(x+dx, y, x+dx, y+dy, MINT, 1.3)
        green, blue, orange = map(HexColor, ("#65d0bb", "#99bbff", "#ffaa82"))
        for x, side, color in [(242, -1, green), (314, 1, blue)]:
            self.line(x, 367, x, 469, color, 13)
            points = [(x, 377), (x+25*side, 351), (x+20*side, 330), (x+50*side, 302)]
            for start, stop in zip(points, points[1:]):
                self.line(*start, *stop, color, 18)
            for px, py in points[1:]:
                self.dot(px, py, 17, color)
            self.line(x, 355, x-side*33, 351, color, 13)
            self.line(x, 465, x+side*34, 498, color, 4)
            self.line(x+side*34, 498, x+side*85, 518, color, 4)
            self.line(x+side*85, 518, x+side*102, 512, color, 4)
            self.box(x-26, 441, 52, 31, color, 14)
            self.box(x-18, 457, 36, 24, color, 11)
            for dx, py in [(36, 499), (70, 512)]:
                self.dot(x+side*dx, py, 6.5, orange)
                self.dot(x+side*dx, py, 2, INK)
        self.line(186, 330, 141, 330, MINT)
        self.text(67, 333, "Recognition", 11.3, BOLD, white)
        self.line(338, 457, 421, 457, MINT)
        self.text(431, 461, "Kinase domains", 11.3, BOLD, white)
        self.line(392, 512, 421, 512, MINT)
        self.text(431, 516, "Docking sites", 11.3, BOLD, white)
        self.text(L+23, 561, "A paired receptor at the cell membrane   /   Concept sketch, schematic scale", 10, BODY, MINT)
        self.text(L, 619, "Start with the measurement", 21, SERIF)
        self.cite("p20602996", R, 618)
        self.para(L, 633, "A receptor can bind a partner, activate a kinase and recruit signaling proteins. "
                  "The evidence for each step comes from a different experiment. Follow those distinctions through human receptor families, disease models and clinical comparisons.", size=12, step=16)
        self.line(L, 708, R, 708)
        self.text(L, 731, "Review through " + DATE + "   /   Focused update " + UPDATE, 10.4, BOLD, INK)
        self.text(L, 753, "Educational use only. No clinical recommendations.", 10.5, BODY, MUTED)
        self.text(R, 732, "Contents    02", 11, BOLD, BLUE, "right")
        self.text(R, 753, f"Activities    {WORKBOOK}", 11, BOLD, BLUE, "right")
        self.link(f"page-{WORKBOOK}", R-98, 739, 98, 19)
        self.link("page-2", R-98, 716, 98, 22)
        self.pdf.showPage()

    def contents(self):
        self.frame(PAGES[1][1], "READER’S MAP", TEAL)
        self.text(L, 87, PAGES[1][1], 27, SERIF)
        y = self.para(L, 99, "Open a title to visit a page. Chapter numbers refer to the interactive atlas. "
                      "Bracketed numbers jump to the matching entries in the source index.", size=12.1, step=16) + 15
        for first, last, heading, color in CONTENTS:
            self.box(L, y, WIDTH, 22, color)
            self.text(L+10, y+15, heading, 11, BOLD, white)
            self.text(R-78, y+15, "CHAPTER", 9, BOLD, white, "center")
            self.text(R-10, y+15, "PAGE", 9, BOLD, white, "right")
            y += 25
            for n in range(first, last+1):
                chapter, label = PAGES[n-1]
                self.text(L+10, y+12, label, 11, BODY, INK)
                self.text(R-78, y+12, chapter, 10, BODY, MUTED, "center")
                self.text(R-10, y+12, f"{n:02d}", 11, BOLD, color, "right")
                self.link(f"page-{n}", L, y, WIDTH, 16.4)
                y += 16.4
            y += 10
        self.line(L, y, R, y, BLUE)
        for label, page in [("Four learning paths and 16 investigations", WORKBOOK),
                            ("Worked answers", self.answers), ("Source index and study locations", self.index)]:
            self.text(L+10, y+15, label, 11, BOLD, BLUE)
            self.text(R-10, y+15, page, 11, BOLD, BLUE, "right")
            self.link(f"page-{page}", L, y, WIDTH, 19)
            y += 19
        self.end(y)

    def testing(self):
        top = self.begin("ERBB2 is the gene. HER2 is its receptor protein. Begin by naming what the laboratory actually measured in a specimen.")
        y = self.figure(top, 218, "Three views of HER2 in a lung adenocarcinoma study", "p26723242")
        for i, (key, label, description, color) in enumerate([
            ("sequence", "Sequence", "Exon 20 insertion", TEAL),
            ("copy", "Copy number", "Amplification by FISH", BLUE),
            ("stain", "Protein", "IHC score 2+ or 3+", RED),
        ]):
            a = self.records["r-test-her2-"+key]
            x = L+WIDTH*(i+.5)/3
            if i:
                self.line(x-WIDTH/6, top+40, x-WIDTH/6, top+200)
            self.text(x, top+55, label, 13.2, BOLD, color, "center")
            cy = top+93
            if i == 0:
                for sign in (-1, 1):
                    self.line(x-51, cy+sign*14, x+51, cy+sign*14, color, 2)
                for j in range(-5, 6):
                    self.line(x+9*j, cy-10, x+9*j, cy+10, RED if -1 <= j <= 1 else color, 4)
            elif i == 1:
                self.dot(x, cy, 24, SKY)
                for dx, dy in [(-11,-8),(-9,6),(1,-15),(4,1),(7,13),(14,-6)]:
                    self.dot(x+dx, cy+dy, 3.3, BLUE)
                for dx, dy in [(-3,12),(12,4)]:
                    self.dot(x+dx, cy+dy, 2.8, RED)
            else:
                for j in (-1, 0, 1):
                    self.dot(x+32*j, cy, 17.5, RED)
                    self.dot(x+32*j, cy, 14, white)
                    self.dot(x+32*j, cy, 6.4, SKY)
            self.text(x, top+138, description, 10.7, BODY, INK, "center")
            self.text(x, top+171, f"{a['positive']} / {a['total']}", 24, SERIF, color, "center")
            self.text(x, top+193, "positive / tested", 10.5, BODY, MUTED, "center")
        y = self.section(y, "Read the tests from left to right",
                         "Sequencing identified a specific insertion. Fluorescence in situ hybridization (FISH) compared ERBB2 signals with a chromosome 17 reference. This study used a ratio of at least 2.0 for amplification. Immunohistochemistry (IHC) showed the distribution and intensity of protein staining in tissue.",
                         "p26723242 p35149428")
        y = self.section(y, "Why the three denominators differ",
                         "Only 25 specimens had tissue available for staining. Zero is a result for those 25. A specimen with no stain remains unclassified. None of the four tumors with an insertion met the amplification criterion, but the incomplete testing prevents a three-way classification of the entire series.",
                         "p26723242")
        self.end(self.note(y, "What would a positive result mean in another tissue?",
                           "In a small series of 15 micropapillary urothelial carcinomas, six had ERBB2 mutations. All six lacked both amplification and protein overexpression. Each assay can carry information the others miss. The icons above illustrate the assays.", "p24192927"))


    def receptors(self):
        top = self.begin("Use this historical classification to find a human receptor by gene symbol. Family membership can survive a change in what we know about its chemistry.")
        proteins = self.data["receptors"]
        families = self.data["families"]
        self.heading(top+12, f"{len(proteins)} proteins in {len(families)} families", "p20602996 p38077251")
        y = top + 23
        for i, f in enumerate(families):
            names = [r["gene"] for r in proteins if r["family"] == f["family"]]
            lines = simpleSplit("   ".join(names), BODY, 10.6, WIDTH-131)
            height = 21 + 13*(len(lines)-1)
            if i % 2 == 0:
                self.box(L, y, WIDTH, height, PAPER)
            self.text(L+9, y+14.3, f["family"], 10.6, BOLD, TEAL)
            for j, part in enumerate(lines):
                self.text(L+87, y+14.3+13*j, part, 10.6)
            self.text(R-10, y+14.3, len(names), 10.6, BOLD, MUTED, "right")
            y += height
        self.line(L, y, R, y)
        self.end(self.note(y+17, "Why the list includes an atypical group",
                           "The LMR family stays in the historical map. UniProt classifies LMTK2 as a serine/threonine kinase and annotates two membrane spans. Its two ends face the cytoplasm in a topology experiment. Check the individual protein before inferring a single membrane crossing or a tyrosine-specific reaction.",
                           "r-uni-Q8IWU2 p23114966"))

        top = self.begin("A typical receptor tyrosine kinase (RTK) links an external recognition region to an internal enzyme through one membrane span. The enzyme transfers phosphate from ATP to tyrosines in target proteins.")
        y = self.section(top, "How the two activities became one protein",
                         "Epidermal growth factor (EGF) binding and stimulated kinase activity traveled together during protein purification. A second protein could have accompanied the first. The EGFR precursor sequence linked the external domain, membrane span and kinase-related region in one chain.",
                         "p20602996 p6276390 p6328312")
        items = [self.records["r-"+key] for key in ("egfr", "erbb2", "erbb3", "styk1", "lmtk2")]
        refs = ["r-uni-"+r["accession"] for r in items]
        top = y
        y = self.figure(top, 250, "Protein features on a common sequence scale", refs)
        x0 = L+92
        scale = (WIDTH-176)/1600
        for pos in (0, 400, 800, 1200, 1600):
            x = x0+scale*pos
            self.text(x, top+49, f"{pos:,}", 9.6, BODY, MUTED, "center")
            self.line(x, top+56, x, top+200)
        self.text(R-14, top+49, "Residues", 9.6, BOLD, MUTED, "right")
        for i, rec in enumerate(items):
            h = top+72+i*29
            self.text(L+15, h+4, rec["gene"], 11, BOLD, INK)
            self.box(x0, h-2, scale*rec["length"], 4, MUTED)
            for interval in rec["membrane"]:
                a, b = map(int, interval.split("-"))
                self.box(x0+scale*(a-1), h-8, scale*(b-a+1), 16, RED)
            a, b = rec["kinaseStart"], rec["kinaseEnd"]
            self.box(x0+scale*(a-1), h-6, scale*(b-a+1), 12, TEAL)
            self.text(R-15, h+4, f"{rec['length']:,}", 11, BODY, INK, "right")
        self.box(L+16, top+220, 5, 12, RED)
        self.text(L+29, top+230, "Transmembrane", 10.4)
        self.box(L+145, top+221, 15, 10, TEAL)
        self.text(L+168, top+230, "Kinase region", 10.4)
        self.box(L+283, top+224, 14, 4, MUTED)
        self.text(L+306, top+230, "Remaining sequence", 10.4)
        y = self.section(y, "Index the precursor before naming a residue",
                         "Human EGFR (P00533) spans 1,210 residues. The annotated membrane segment covers positions 646-668 and the kinase region 712-979. The chart uses full precursor numbering. A deposited fragment may start later or use a different origin. Page 16 walks through the conversion.",
                         "r-uni-P00533 pdb1M17")
        self.end(self.note(y, "A domain annotation leaves a functional question",
                           "STYK1 has little sequence before its membrane span. HER3 has a recognizable kinase region, can bind ATP and has low catalytic activity in the reported assays. Domain length alone cannot predict the rate of phosphate transfer.",
                           "r-uni-Q6J9G0 p20351256"))

        top = self.begin("Ligand recognition, receptor pairing and catalytic activation can involve different surfaces. A structure that captures one contact may omit another.")
        y = self.figure(top, 204, "EGFR uses two distinct interfaces", "p12297050 p16777603", MINT)
        for x, direction, color in [(L+108, 1, TEAL), (L+182, -1, BLUE)]:
            self.line(x, top+76, x, top+(138 if direction == 1 else 162), color, 7)
            self.line(x, top+80, x+direction*33, top+84, color, 9)
            self.dot(x, top+58, 13, color)
            self.dot(x, top+81, 14, color)
            self.dot(x-direction*13, top+69, 7, RED)
        for offset in (105, 111):
            self.line(L+25, top+offset, L+256, top+offset, MUTED, 1)
        self.node(L+64, top+131, 88, "Activator", TEAL)
        self.node(L+139, top+157, 88, "Receiver", BLUE)
        self.text(L+280, top+58, "Extracellular contact", 11.6, BOLD, INK)
        self.para(L+280, top+64, "Each EGF molecule (red) engages one receptor. A receptor arm reaches across to the partner.", 227, 10.8, 13.6)
        self.text(L+280, top+128, "Cytoplasmic contact", 11.6, BOLD, INK)
        self.para(L+280, top+134, "One kinase lobe contacts the other kinase and favors an active shape. The two positions have different roles.", 227, 10.8, 13.6)
        y = self.section(y, "What changes when partners are already paired?",
                         "In an insulin receptor preparation, the chains were linked before insulin arrived. Binding changed the arrangement of the extracellular regions and brought the membrane spans closer. The observation to seek in this model is a shift in geometry. A count of pairs alone could stay constant.",
                         "p29453311")
        y = self.section(y, "HER3 can supply a docking surface",
                         "Neuregulin binds HER3 in a HER2-HER3 assembly. The HER2 substitution S310F stabilized an arm of HER3 at their interface. In separate experiments, phosphorylated sites on the HER3 tail recruited the p85 regulatory subunit of phosphoinositide 3-kinase (PI3K). The partner can contribute both recognition and recruitment.",
                         "p34759323 p35132240 p9677338")
        self.figure(y, 166, "KIT and stem cell factor   /   2E9W", "pdb2E9W p17662946")
        self.extracellular("2E9W", L+104, y+97, 156, 120)
        self.para(L+200, y+42, "The ligand dimer (red) sits between the two KIT extracellular regions (teal and blue). The chains approach one another toward the membrane end, shown below.", WIDTH-217, 11, 14.5)
        self.para(L+200, y+106, "Both KIT chains have engineered N130S and N145S changes. The 3.5 Å structure omits the membrane and kinases. See the kinase structures on page 25.", WIDTH-217, 10.4, 13.5, MUTED)
        self.link("page-25", L+200, y+106, WIDTH-217, 48)
        self.end(y+166)


    def signals(self):
        top = self.begin("Phosphorylated tyrosines can recruit different partners. The output that disappears after a site changes tells us which function depended on that site.")
        y = self.figure(top, 179, "PDGFRβ separates movement from growth", "p8290276 p7774014", MINT)
        x = L+17
        self.node(x, top+74, 148, "Alter Tyr740 + Tyr751", INK)
        for i, (label, result, color) in enumerate([
            ("Ruffling and migration", "Lost", RED),
            ("Mitogenic activity", "Retained", TEAL),
            ("AKT activation", "Requires both sites", RED),
        ]):
            row = top+38+36*i
            self.line(x+149, top+87, x+170, top+87)
            self.line(x+170, top+87, x+170, row+13, MUTED)
            self.arrow(x+170, row+13, x+195, row+13, MUTED)
            self.text(x+203, row+17, label, 11.2, BOLD, INK)
            self.text(R-17, row+17, result, 11.2, BOLD, color, "right")
        self.text(L+17, top+161, "First two readouts in endothelial cells. AKT measured in separate fibroblast experiments.", 10.4, BODY, MUTED)
        y = self.section(y, "Follow the docking protein",
                         "The p85 subunit of PI3K recognizes phosphorylated motifs. The HER3 tail can provide these sites directly. Insulin receptor substrate 1 (IRS1) can provide them on a separate protein. At PDGFRβ, changing two sites impaired directed cell movement while cells retained a growth response. A growth-only experiment would have missed that separation.",
                         "p9677338 p8384986 p8290276")
        y = self.section(y, "More than one route can reach a kinase readout",
                         "GRB2 couples EGFR to SOS, which promotes nucleotide exchange on RAS. A separate endothelial model implicated a phospholipase. Changing Tyr1175 on vascular endothelial growth factor receptor 2 (VEGFR2) removed the observed phospholipase Cγ phosphorylation response and diminished MAP kinase phosphorylation and DNA synthesis.",
                         "p8490966 p11387210")
        self.end(self.note(y, "What if the receptor still has kinase activity?",
                           "In a model of FLT3 with an internal tandem duplication, replacing Tyr589 and Tyr591 left kinase activity intact. STAT5 activation and the original disease phenotype in mice were lost. This establishes a requirement for the sites in that model. A direct physical contact with STAT5 remains a separate hypothesis.",
                           "p16627759"))

        top = self.begin("A signal can change as a receptor moves. Distinguish the compartment containing the receptor from the place where a downstream response is measured.")
        y = self.figure(top, 186, "A mutant receptor in transit", "p34811450 p19854140")
        self.flow(top+48, ["Endoplasmic reticulum", "Golgi", "Cell surface"], [153, 122, 115])
        left, mid = L+16+76.5, L+16+153+52+61
        for x, name in [(left, "STAT5"), (mid, "AKT and ERK")]:
            self.arrow(x, top+81, x, top+104, MUTED)
            self.text(x, top+123, name, 12.3, BOLD, BLUE, "center")
        self.text(R-73, top+99, "Later destination", 10, BODY, MUTED, "center")
        self.text(R-73, top+115, "in this model", 10, BODY, MUTED, "center")
        self.para(L+17, top+142, "Acute myeloid leukemia cells with a FLT3 internal tandem duplication. Arrows below the compartments indicate observed signaling preferences. Other sites may contribute.", WIDTH-34, 10.5, 13.5, MUTED)
        y = self.section(y, "Each compartment changes the question",
                         "In these cells, mutant FLT3 could activate STAT5 before reaching the plasma membrane. Interfering with trafficking helped separate this response from Golgi-associated AKT and ERK activation. These experiments leave room for effects of altered trafficking on other proteins and for differences between cell lines.",
                         "p34811450 p19854140")
        y = self.section(y, "Entry and degradation are separate steps",
                         "In an EGFR sorting experiment, changing a CBL docking tyrosine reduced ubiquitination and degradation. Internalization still occurred, and more receptor returned to the cell surface. An assay that counts internalized receptors at one time point could miss a major change in how long the receptors last.",
                         "p15475003")
        self.end(self.note(y, "A transport experiment in neurons",
                           "Nerve growth factor applied to distal axons supported sympathetic neuron survival. TRKA activity was required at the distal end and cell body. Blocking the kinase in an intervening segment had little effect. The regional comparison supports transport of a signaling complex along the axon.",
                           "p12848932"))

        top = self.begin("Compare exactly what was altered in each model. Removing an entire receptor can remove ligand binding and structural functions along with kinase activity.")
        y = self.table(top, ["Model", "Change", "Observed phenotype", "Study"], [
            ("Mouse Flk1", "Loss of the mouse counterpart of KDR", "Yolk-sac blood islands and organized vessels failed to form.", "p7596435"),
            ("Mouse Flt1", "Removal of the kinase domain with ligand binding retained", "Vessels developed. Macrophage migration toward the growth factor was impaired.", "p9689083"),
            ("Human FLT4", "Inherited missense changes in the lymphatic receptor VEGFR3", "Impaired signaling in studies of families with primary lymphedema.", "p10835628"),
        ], [97, 168, 207, 54])
        y = self.section(y, "Can ligand capture have a function by itself?",
                         "The Flt1 comparison supports a developmental contribution from ligand binding even when the receptor lacks its kinase domain. The migration result shows that the same perturbation can still matter for a different phenotype. Comparing Flt1 with loss of Flk1 changes both the receptor and the perturbation.",
                         "p9689083 p7596435")
        top = y
        y = self.figure(top, 126, "Assembly at the nerve-muscle junction", "p18957220 p8653786", MINT)
        self.flow(top+40, ["Neuronal agrin", "LRP4", "MuSK", "Receptor clusters"], [110, 78, 78, 135])
        self.para(L+16, top+79, "Reducing the coreceptor LRP4 impaired MuSK phosphorylation and acetylcholine receptor clustering in muscle cells. Mice lacking MuSK failed to form normal neuromuscular synapses.",
                  WIDTH-32, 10.6, 13.8, MUTED)
        self.end(self.note(y, "A normal activity measurement can hide protein loss",
                           "In congenital myasthenic syndrome, the MUSK variant V790M occurred alongside a frameshift on the other allele. The missense protein retained activity in a kinase assay but had reduced stability and abundance. Normalizing to equal protein can conceal the shortage at a synapse.",
                           "p15496425"))

        top = self.begin("A variant changes a particular part of a receptor. State a testable consequence before assigning a general label such as activating or resistant.")
        y = self.table(top, ["Alteration", "Model observation", "Question left open", "Study"], [
            ("HER2 L755S", "Breast cancer models showed lapatinib resistance without meeting the study’s activation criteria.", "Which drug and activation assay were used?", "p23220880"),
            ("FGFR2 S252W", "The FGFR2c splice form responded to FGF7 and FGF10 in experiments on Apert syndrome.", "Which ligand can meet this splice form in the tissue?", "p11121055"),
            ("MET exon 14 skipping", "Loss of a regulatory segment removes Tyr1003. Replacing that residue reproduced several effects in models.", "How does the change affect receptor turnover?", "p37468447"),
            ("ETV6-NTRK3", "A self-association region from ETV6 joins the NTRK3 kinase in congenital fibrosarcoma.", "Is the in-frame fusion transcript expressed?", "p10702799"),
        ], [107, 211, 151, 57])
        y = self.section(y, "Two branches can matter in one fusion model",
                         "In fibroblasts expressing ETV6-NTRK3, interfering with either the RAS-ERK route or the PI3K-AKT route reduced colony formation. This supports dependence on both routes in that assay. It cannot establish how often the fusion occurs or which drug would improve a clinical outcome.",
                         "p11751416")
        self.end(self.note(y, "A mechanism revised in 2026",
                           "Early work localized active RAS to visible EML4-ALK granules in cells. Later work detected output from smaller assemblies without visible condensates. A change that disperses granules may also disrupt those smaller assemblies. Separating assembly size from activity changes what the imaging result can establish.",
                           "p33848463 p43026276"))


    def assays(self):
        top = self.begin("Before treating a negative result as evidence against a mechanism, check target coverage, specimen quality and the molecular form that was measured.")
        y = self.figure(top, 185, "MET exon 14 skipping changes the RNA junction", "p30639620 p37468447", SKY)
        for i, label in enumerate(("Exon retained", "Exon skipped")):
            h = top + 46 + 46*i
            self.text(L+17, h+17, label, 11.4, BOLD, INK)
            self.node(L+160, h, 85, "Exon 13")
            self.node(L+407, h, 85, "Exon 15")
            if i == 0:
                self.node(L+283.5, h, 85, "Exon 14", RED)
                self.line(L+245, h+13, L+283.5, h+13, MUTED, 1.3)
                self.line(L+368.5, h+13, L+407, h+13, MUTED, 1.3)
            else:
                self.line(L+245, h+13, L+407, h+13, BLUE, 2)
                self.dot(L+326, h+13, 4, BLUE)
        self.para(L+17, top+140, "The exon numbers identify portions of the transcript. Different DNA alterations can produce the same 13-to-15 junction. Exon lengths are schematic.", WIDTH-34, 10.6, 13.6, MUTED)
        y = self.section(y, "Which specimens could the two assays classify?",
                         "In 286 paired specimens, an RNA assay detected ten MET exon 14 skipping events. Six of the ten had escaped detection by the DNA assay. Two DNA-positive specimens yielded poor-quality RNA. Keeping an uninterpretable category prevents an assay failure from turning into a negative result. Ten detections in the tested series describe yield. Sensitivity needs an independent reference set.",
                         "p30639620")
        y = self.section(y, "A negative DNA panel can select the next study group",
                         "In a lung adenocarcinoma series, 275 tumors without a driver identified by a DNA panel had tissue available. Of those, 254 had sufficient material for further testing. RNA analysis identified 36 previously undetected alterations across multiple genes. Tissue availability and prior DNA screening both shaped this group.",
                         "p31028088")
        self.end(self.note(y, "What would a TRK stain leave unresolved?",
                           "A stain can detect protein without identifying its fusion partner. For an NTRK rearrangement, ask about coverage of the breakpoint, the expressed junction, reading frame and retention of the kinase region. Staining performance in one series varied with both tissue and gene.",
                           "p31375766"))

        top = self.begin("Invasive breast carcinoma in The Cancer Genome Atlas. Count each specimen once, even if the same gene has several qualifying sequence calls.")
        rec = self.records["r-tcga-brca-erbb2-intersection"]
        a, b, c, e = [rec[k] for k in ("both", "mutationOnly", "amplificationOnly", "neither")]
        n = rec["eligible"]
        y = self.figure(top, 226, "ERBB2 in specimens with both profiles", rec["refs"])
        x = L+171
        self.text(x+106, top+49, "High-level amplification", 11.3, BOLD, INK, "center")
        self.line(x, top+57, x+214, top+57, BLUE, 1)
        for j, label in enumerate(("Yes", "No", "Total")):
            self.text(x+53+108*j, top+74, label, 11.2, BOLD, BLUE, "center")
        for i, (label, values) in enumerate([("Sequence call", (a, b, a+b)),
                                            ("No qualifying call", (c, e, c+e)),
                                            ("Total", (a+c, b+e, n))]):
            h = top+82+41*i
            self.text(L+17, h+24, label, 11.4, BOLD, INK)
            for j, value in enumerate(values):
                fill = TEAL if not (i or j) else SKY if i < 2 and j < 2 else white
                self.box(x+108*j, h, 106, 39, fill)
                self.text(x+53+108*j, h+26, f"{value:,}", 17, BOLD, white if fill == TEAL else INK, "center")
        y = self.section(y, "Define both events before counting",
                         "A sequence event includes qualifying amino acid changes, splice-site or translation-start alterations and frameshift or in-frame insertions or deletions. Calls flagged as germline are excluded. An absent flag can leave origin uncertain. Amplification means the discrete GISTIC +2 category. A +1 gain remains outside this definition.",
                         "r-cbio p21527027 r-tcga-brca-source")
        y = self.section(y, "Subtract the overlap once",
                         f"The margins give {a+b} specimens with a sequence event and {a+c} with amplification. Adding them counts the {a} in the upper-left cell twice. The number with either event is {a+b} + {a+c} - {a} = {a+b+c}. The remaining {e} had neither qualifying event.",
                         "r-tcga-brca-source")
        self.end(self.note(y, "Reverse the condition and the percentage changes",
                           f"Among specimens with a sequence event, {a} of {a+b} ({a/(a+b):.1%}) also had amplification. Among amplified specimens, {a} of {a+c} ({a/(a+c):.1%}) also had a sequence event. The numerator stays fixed. A conditional fraction with an empty denominator is undefined.",
                           "r-tcga-brca-source"))

        top = self.begin("Repeat the breast carcinoma calculation with two cBioPortal sample definitions. The label on a list cannot guarantee which specimens it contains.")
        breast = next(row for row in self.data["cohorts"] if row["id"] == "r-tcga-brca")
        combined = self.records["r-tcga-brca-erbb2-combined"]
        y = self.figure(top, 178, "Breast carcinoma sample lists", breast["refs"], MINT)
        self.node(L+17, top+42, 140, f"Sequence   {breast['sequenced']:,}")
        self.node(L+17, top+84, 140, f"Copy   {breast['copyProfile']:,}", BLUE)
        for dy in (55, 97):
            self.arrow(L+162, top+dy, L+198, top+76, MUTED)
        self.node(L+205, top+63, 146, f"Shared   {breast['shared']:,}", INK)
        self.text(R-81, top+56, "Combined list", 10.8, BOLD, RED, "center")
        self.text(R-81, top+87, f"{breast['listed']:,}", 23, SERIF, RED, "center")
        self.text(R-81, top+105, "_cnaseq", 10, BODY, MUTED, "center")
        self.para(L+17, top+132, "Shared means membership in both _sequenced and _cna. The portal also supplies _cnaseq. Each analysis then requires a numeric copy-number call for the gene.", WIDTH-34, 10.5, 13.5, MUTED)
        rows = []
        for label, r in (("Shared", rec), ("Combined", combined)):
            rows.append([label, f"{r['eligible']:,}", r["mutationOnly"], r["both"], r["amplificationOnly"], r["neither"], r["refs"][0]])
        y = self.table(y, ["ERBB2", "Eligible", "Sequence only", "Both", "Amp. only", "Neither", "Study"],
                       rows, [99, 73, 99, 55, 78, 68, 54])
        y = self.section(y, "One stable cell can hide membership changes",
                         f"The overlap remains {a} but the amplified count changes from {a+c} to {combined['both']+combined['amplificationOnly']}. In this snapshot the combined list is a subset of the intersection. The labels do not explain the missing specimens. Record the study, profile names and sample rule before reproducing a percentage.",
                         "r-cbio r-tcga-brca-source")
        lung = self.records["r-tcga-luad-erbb2-intersection"]
        brain = self.records["r-tcga-gbm-egfr-intersection"]
        self.end(self.note(y, "A zero belongs to a particular search",
                           f"In lung adenocarcinoma, none of {lung['eligible']} shared specimens had both ERBB2 events. That does not prove mutual exclusion. In glioblastoma, {brain['both']} of {brain['eligible']} had both EGFR events. A bulk specimen cannot establish that both events occurred in the same cell or on the same DNA copy.",
                           "r-tcga-luad-source r-tcga-gbm-source"))


    def extracellular(self, code, x, y, width, height):
        """Orthographic projection of C-alpha traces, leaving gaps where coordinates are missing."""
        model = self.data["structures"][code]
        chain = model["chain"]
        traces = {k: [row[1:] for row in values] for k, values in model["trace"].items()}
        receptor = traces[chain]
        partners = [p for k, trace in traces.items() if k != chain for p in trace]
        if code == "2E9W":
            pair = traces["B"]
            vertical = unit(delta(center(receptor[-40:]+pair[-40:]), center(receptor[:40]+pair[:40])))
            horizontal = perpendicular(vertical, delta(center(pair), center(receptor)))
            colors = {"A": TEAL, "B": BLUE, "C": RED, "D": RED}
        else:
            vertical = unit(delta(center(receptor[-40:]), center(receptor[:40])))
            horizontal = perpendicular(vertical, delta(center(partners), center(receptor)))
            colors = {k: BLUE if "light" in v else RED for k, v in model["chainNames"].items()}
            colors[chain] = TEAL
        def project(p):
            return dot(horizontal, p), dot(vertical, p)
        xs, ys = zip(*(project(p) for p in receptor+partners))
        scale = min(width/(max(xs)-min(xs)), height/(max(ys)-min(ys)))
        mx, my = (min(xs)+max(xs))/2, (min(ys)+max(ys))/2
        def place(p):
            u, v = project(p)
            return x+(u-mx)*scale, y+(v-my)*scale
        for k, trace in traces.items():
            color = colors[k]
            for a, b in zip(trace, trace[1:]):
                if dist(a, b) < 4.4:
                    self.line(*place(a), *place(b), color, 1.16)

    def contact(self, code, x, y):
        """Orient the Lys-Glu atom pair in the page plane, with a shared scale in points per Å."""
        model = self.data["structures"][code]
        atoms = model["atoms"]
        pair = next(r for r in model["contacts"] if r["type"] == "Lys745 to αC Glu762")
        a, b = atoms[pair["a"]], atoms[pair["b"]]
        sides = {i: r for i, r in enumerate(atoms) if r["chain"] == model["chain"]
                 and r["number"] in (a["number"], b["number"]) and r["atom"] not in ("C", "O", "N")}
        ca = [r["xyz"] for r in sides.values() if r["atom"] == "CA"]
        horizontal = unit(delta(b["xyz"], a["xyz"]))
        vertical = perpendicular(horizontal, delta(ca[0], ca[1]))
        locs = {i: (dot(r["xyz"], horizontal), dot(r["xyz"], vertical)) for i, r in sides.items()}
        u, v = zip(*locs.values())
        mx, my = (min(u)+max(u))/2, (min(v)+max(v))/2
        pts = {i: (x+10*(a-mx), y+10*(b-my)) for i, (a, b) in locs.items()}
        for i, j in model["bonds"]:
            if i in pts and j in pts:
                self.line(*pts[i], *pts[j], MUTED, 2.6)
        self.pdf.setDash(3, 3)
        self.line(*pts[pair["a"]], *pts[pair["b"]], INK, 1.4)
        self.pdf.setDash()
        for i, r in sides.items():
            color = {"C": TEAL, "N": BLUE, "O": RED}[r["element"]]
            self.dot(*pts[i], 4.5 if r["element"] == "C" else 5.4, color)
        return pair["distance"]

    def interventions(self):
        top = self.begin("ATP supplies phosphate to the kinase reaction. A drug can retain strong binding to a mutant protein yet face greater competition from ATP in a catalytic assay.")
        y = self.figure(top, 172, "ATP in a purified EGFR kinase assay", "p18227510")
        x0, length = L+175, 230
        for i, (label, km, error, color) in enumerate([
            ("L858R", 148, 4, TEAL), ("L858R + T790M", 8.4, .3, BLUE),
        ]):
            h = top+56+i*36
            self.text(L+17, h+4, label, 11.5, BOLD, INK)
            self.box(x0, h-7, length*km/160, 14, color)
            self.text(R-16, h+4, f"{km} ± {error} µM", 11.2, BOLD, color, "right")
        self.line(x0, top+113, x0+length, top+113)
        for tick in (0, 40, 80, 120, 160):
            x = x0+length*tick/160
            self.line(x, top+113, x, top+118, MUTED)
            self.text(x, top+130, tick, 9, BODY, MUTED, "center")
        self.text(L+17, top+153, "Apparent Michaelis constant for ATP (µM). Bars show point estimates. Values include reported error.", 10.25, BODY, MUTED)
        y = self.section(y, "What changed in the double mutant?",
                         "The apparent ATP Michaelis constant fell from 148 to 8.4 micromolar. Under the assay conditions, ATP became a stronger competitor. Direct binding of gefitinib to T790M-containing protein remained in the low nanomolar range. A proposed clash in the pocket would miss the difference between the two measurements.",
                         "p18227510")
        y = self.table(y, ["Quantity", "What it measures", "Context to preserve", "Source"], [
            ("Kd", "Equilibrium dissociation constant", "Binding partners and conditions", "t-binding-manual"),
            ("Km", "Substrate concentration at half-maximal reaction velocity", "Kinetic model and substrate", "t-enzyme-manual"),
            ("IC50", "Concentration halving the measured activity", "Assay endpoint, ATP and exposure time", "t-enzyme-manual"),
        ], [74, 204, 188, 60], size=10.6, step=13.7, pad=6)
        self.end(self.note(y, "Persistence can have more than one explanation",
                           "Lapatinib dissociated slowly from purified EGFR and HER2 domains in a comparison with erlotinib and gefitinib. Osimertinib can form a covalent bond to EGFR Cys797, visible in structure 6JXT. A single inhibition value at a fixed time cannot distinguish those mechanisms.",
                           "p15374980 p32672461 pdb6JXT"))

        top = self.begin("An antibody fragment captures the part of the molecule that recognizes an antigen. Compare two binding regions on the extracellular portion of HER2.")
        y = self.figure(top, 272, "Antigen-binding fragments on HER2", "pdb1N8Z pdb1S78")
        self.line(W/2, top+38, W/2, top+228)
        for i, (code, label) in enumerate([("1N8Z", "Trastuzumab"), ("1S78", "Pertuzumab")]):
            rec = self.records["t-pdb-"+code.lower()]
            x = L+WIDTH*(i+.5)/2
            self.text(x, top+51, label, 12, BOLD, INK, "center")
            self.extracellular(code, x, top+133, 218, 140)
            self.text(x, top+222, f"{code}   /   {rec['resolution']} Å resolution", 10.5, BOLD, MUTED, "center")
        for x, name, color in [(L+30, "HER2", TEAL), (L+151, "Light chain", BLUE), (L+326, "Heavy chain", RED)]:
            self.line(x, top+249, x+15, top+249, color, 3)
            self.text(x+22, top+253, name, 10.4, BODY, INK)
        y = self.section(y, "Place the two contacts",
                         "Trastuzumab contacts domain IV near the membrane end of HER2. Pertuzumab approaches domain II near the receptor-pairing surface. Each drawing projects the deposited alpha-carbon traces separately, with the receptor’s C-terminal end pointing down. The crystals omit the membrane, antibody Fc region and immune cells.",
                         "p12610629 p15093539")
        y = self.section(y, "A conjugate adds a delivery question",
                         "Trastuzumab emtansine carries a microtubule-directed agent. Trastuzumab deruxtecan releases a more permeable topoisomerase I inhibitor. In mixed-cell models, the latter also affected neighboring HER2-negative cells. A distant negative implant failed to show the same effect.",
                         "p19010901 p27166974")
        self.end(self.note(y, "A spatial limitation",
                           "A 2026 study of metastatic breast cancer examined HER2, blood vessels and linker-cleaving enzymes in tissue. Local payload concentrations were model estimates. A stain alone cannot tell us how much active drug reached a given cell.",
                           "p43063936"))

        top = self.begin("Use the same atom pair in two experimental EGFR structures. A distance anchored to named atoms can be checked even when the full proteins face different directions.")
        y = self.figure(top, 228, "Lys745 to Glu762 in the EGFR kinase", "pdb1M17 pdb1XKK r-uni-P00533")
        self.line(W/2, top+42, W/2, top+175)
        for i, (code, label) in enumerate([("1M17", "Erlotinib"), ("1XKK", "Lapatinib")]):
            rec = self.records["t-pdb-"+code.lower()]
            x = L+WIDTH*(i+.5)/2
            self.text(x, top+51, f"{label}   /   {code}", 11.8, BOLD, INK, "center")
            value = self.contact(code, x, top+95)
            self.text(x, top+148, f"{value:.2f} Å", 18, SERIF, TEAL, "center")
            self.text(x, top+168, f"Resolution {rec['resolution']} Å", 10.2, BODY, MUTED, "center")
        for x, name, color in [(L+21, "Carbon", TEAL), (L+131, "Nitrogen", BLUE), (L+247, "Oxygen", RED)]:
            self.dot(x, top+196, 4, color)
            self.text(x+10, top+200, name, 10.6)
        self.line(R-141, top+196, R-91, top+196, INK, 1.6)
        self.text(R-81, top+200, "5 Å", 10.6, BOLD, INK)
        y = self.section(y, "Check the numbering first",
                         "In 1M17, chain A uses author numbering. Add 24 to convert Lys721 and Glu738 to Lys745 and Glu762 in human EGFR (P00533). In the corresponding region of 1XKK the author and precursor numbers already agree. A blanket offset would misidentify the second pair.",
                         "r-uni-P00533 pdb1M17 pdb1XKK")
        y = self.section(y, "Read the dashed segment",
                         "The drawings show the side chains from the alpha carbons outward. Each view places the line between the terminal nitrogen of lysine and the nearer carboxyl oxygen of glutamate in the page plane. The scale is common. Glu762 moves with the αC helix. A larger separation accompanies the lapatinib-bound arrangement.",
                         "p12196540 p15374980")
        self.end(self.note(y, "What the structure leaves open",
                           "The 1M17 loop looks active even though a drug occupies the nucleotide pocket. Neither static model measures catalytic turnover or a drug’s dissociation rate. The latter required a separate time-dependent experiment.",
                           "p12196540 p15374980"))


        top = self.begin("A resistance sample can contain an altered drug target, a bypass pathway or several different clones. The result depends on which cells enter the sample.")
        y = self.figure(top, 180, "Two EGFR changes, two possible allele arrangements", "p25964297", SKY)
        for i, (name, detail) in enumerate([("Cis", "Same DNA copy"), ("Trans", "Separate copies")]):
            x = L+32+259*i
            self.text(x, top+53, name, 12, BOLD, BLUE)
            self.text(x+47, top+53, detail, 10.7, BODY, MUTED)
            for dy in (99, 127):
                self.line(x, top+dy, x+201, top+dy, MUTED, 2)
            for dx, dy, label, color in [(49, 99, "T790M", TEAL), (152, 99+28*i, "C797S", RED)]:
                self.dot(x+dx, top+dy, 6, color)
                self.text(x+dx, top+dy-12 if dy==99 else top+dy+21, label, 10.5, BOLD, color, "center")
        self.line(W/2, top+42, W/2, top+151)
        self.text(L+16, top+166, "One cell per diagram. Each line represents one DNA copy. The activating variant is omitted.", 10.4, BODY, MUTED)
        y = self.section(y, "What a model can resolve",
                         "In engineered EGFR models, a first- and a third-generation inhibitor together suppressed signaling more effectively when T790M and C797S occurred in trans than in cis. Two unphased plasma calls could also come from separate clones. This experiment supplies a reason to establish phase, without quantifying clinical benefit.",
                         "p25964297 p25939061")
        y = self.section(y, "Keep the baseline clone visible",
                         "An early osimertinib analysis followed 15 people with non-small cell lung cancer and detectable EGFR T790M before treatment. Six developed detectable C797S, five retained T790M without C797S, and four lost detectable T790M while the activating alteration remained. A newly detected variant could have been below the earlier detection limit.",
                         "p25939061")
        self.end(self.note(y, "A bypass hypothesis needs a separate test",
                           "In gefitinib-resistant cells, amplified MET maintained ERBB3-dependent PI3K signaling. The study also found MET amplification in four of 18 resistant tumor specimens. The model tests mechanism. The specimens document occurrence. A randomized trial is needed to estimate a treatment effect after a different prior therapy.",
                           "p17463250"))

    def hazard_plot(self, y, title, rows, legend, refs):
        """One study per plot. Rows are published point estimates and 95% confidence limits."""
        height = 139+33*len(rows)
        below = self.figure(y, height, title, refs)
        x0, width = L+183, 179
        def axis(hr):
            return x0+width*log(hr/.25)/log(16)
        self.text(L+16, y+48, "Analysis population", 10.4, BOLD, MUTED)
        self.text(R-15, y+48, "Hazard ratio (95% CI)", 10.4, BOLD, MUTED, "right")
        end = y+58+33*len(rows)
        for t in (.25, .5, 1, 2, 4):
            x = axis(t)
            self.line(x, y+57, x, end, INK if t == 1 else RULE, 1 if t == 1 else .6)
            self.text(x, end+14, t, 9.5, BODY, MUTED, "center")
        for i, (label, point, low, high, color) in enumerate(rows):
            h = y+73+33*i
            self.text(L+16, h+4, label, 11.1, BOLD, INK)
            self.line(axis(low), h, axis(high), h, color, 2)
            for t in (low, high):
                self.line(axis(t), h-4, axis(t), h+4, color, 1.4)
            self.dot(axis(point), h, 4.1, color)
            self.text(R-15, h+4, f"{point:.2f}  ({low:.2f} to {high:.2f})", 10.7, BOLD, color, "right")
        self.para(L+16, end+25, legend+" The vertical line at 1 marks equal hazards. Logarithmic scale.",
                  WIDTH-32, 10.5, 13.8, MUTED)
        return below

    def outcomes(self):
        top = self.begin("Preserve the starting population, comparator and endpoint. Then check the uncertainty against the original statistical plan.")
        y = self.section(top, "Start at randomization",
                         "In HER2CLIMB-05, 654 people with advanced HER2-positive breast cancer reached maintenance randomization without progression after induction. The comparison added tucatinib or placebo to trastuzumab and pertuzumab. Median progression-free survival was 24.9 versus 16.3 months from randomization. People progressing during induction never entered that comparison.",
                         "p41369677")
        top = y
        y = self.figure(top, 182, "LEAP-002 tested two primary endpoints", "p38039993", SKY)
        for i, (label, cutoff, p, boundary) in enumerate([
            ("Overall survival", "21 June 2022", .023, .019),
            ("Progression-free survival", "5 April 2021", .047, .002),
        ]):
            h = top+55+42*i
            self.text(L+16, h, label, 11, BOLD, INK)
            self.text(L+16, h+15, cutoff, 10.4, BODY, MUTED)
            x0, x1 = L+192, R-96
            self.line(x0, h+3, x1, h+3, MUTED, 1)
            stop = x0+(x1-x0)*boundary/.05
            self.line(x0, h+3, stop, h+3, TEAL, 4)
            self.line(stop, h-4, stop, h+10, TEAL, 2)
            self.dot(x0+(x1-x0)*p/.05, h+3, 4.3, RED)
            self.text(R-16, h+7, f"P = {p:.3f}", 10.8, BOLD, RED, "right")
        self.text(x0, top+127, "0", 9.4, BODY, MUTED, "center")
        self.text(x1, top+127, "0.05", 9.4, BODY, MUTED, "center")
        self.para(L+16, top+138, "One-sided P values on a linear scale. The green segments end at the planned significance thresholds, 0.019 for survival and 0.002 for progression-free survival. Dots show the results.",
                  WIDTH-32, 10.4, 13.8, MUTED)
        y = self.section(y, "Two P values below 0.05, two missed tests",
                         "In 794 people with unresectable hepatocellular carcinoma, LEAP-002 compared adding pembrolizumab or placebo to lenvatinib. Neither result met the tighter threshold set for that endpoint. Median overall survival was 21.2 versus 19.0 months. A difference between medians cannot replace the planned test.",
                         "p38039993")
        self.end(self.note(y, "A negative test can leave substantial uncertainty",
                           "In METLung, adding onartuzumab to erlotinib yielded a death hazard ratio of 1.27 (95% confidence interval 0.98 to 1.65). The interval crosses one and extends toward harm. The comparison failed to show longer survival. Establishing equivalence would require a specified margin and sufficiently precise evidence.",
                           "p27937096"))

        top = self.begin("Clinical features can enrich a study population while leaving substantial genetic heterogeneity. A second test after progression asks a different question.")
        y = self.hazard_plot(top, "IPASS   /   Gefitinib versus carboplatin and paclitaxel", [
            ("All randomized · 1,217", .74, .65, .85, INK),
            ("EGFR mutation · 261", .48, .36, .64, TEAL),
            ("No EGFR mutation · 176", 2.85, 2.05, 3.98, RED),
        ], "Hazard of progression or death. Values below 1 favor gefitinib. Dots show estimates and bars show 95% confidence intervals (CI).", "p19692680 p21670455")
        y = self.section(y, "What the average hides",
                         "In this East Asian lung adenocarcinoma study, only 437 of 1,217 participants had an evaluable EGFR mutation result. The subgroup estimates point in opposite directions. Overall survival differed little by initial assignment. Among mutation-positive controls, 64.3% later received an EGFR inhibitor, complicating attribution to the initial therapy.",
                         "p19692680 p21670455")
        y = self.section(y, "After osimertinib, reconstruct the MET criterion",
                         "In SAFFRON, advanced EGFR-mutated non-small cell lung cancer had progressed during osimertinib. MET staining of 3+ in at least 90% of tumor cells, at least ten copies by fluorescence in situ hybridization, or both could qualify. Of 1,746 screened, 338 entered randomization. Osimertinib with savolitinib versus chemotherapy yielded a progression or death hazard ratio of 0.55 (95% CI 0.42 to 0.72).",
                         "p42929693")
        self.end(self.note(y, "Two MET entry rules",
                           "SACHI enrolled 211 patients in China with MET amplification after an EGFR inhibitor. Its first test involved 137 with no prior third-generation inhibitor. Those 137 were part of the 211. SACHI and SAFFRON differ in prior therapy and assay criteria, even though both tested the same drug pair.",
                           "p41544643 p42929693"))


        top = self.begin("In hormone receptor-positive metastatic disease, the HER2 expression category determines which progression estimate to read. Early HER2-positive disease has separate endpoints.")
        y = self.hazard_plot(top, "DESTINY-Breast06   /   Trastuzumab deruxtecan versus chemotherapy", [
            ("Low · 713", .62, .52, .75, TEAL),
            ("Ultralow · 153", .76, .49, 1.17, BLUE),
        ], "Hazard of progression or death by central review. Dots and bars show estimates and 95% confidence intervals. Values below 1 favor the conjugate.", "p39282896 c-fda-tdxd-low")
        y = self.section(y, "Identify the primary population",
                         "Among 866 randomized after endocrine therapy and before chemotherapy for advanced disease, the primary group had IHC 1+ or IHC 2+ with negative in situ hybridization. Median progression-free survival was 13.2 versus 8.1 months. The ultralow group had IHC 0 with membrane staining. Its exploratory confidence interval crosses one, even though the US indication includes that category.",
                         "p39282896 c-fda-tdxd-low")
        y = self.table(y, ["Early disease", "What the trial compared", "Primary result", "Study"], [
            ("Before surgery", "DESTINY-Breast11 compared a sequence starting with the conjugate against one starting with chemotherapy.", "Complete pathological response in 216/321 versus 180/320 at surgery.", "p41130363"),
            ("Residual disease", "DESTINY-Breast05 compared trastuzumab deruxtecan with trastuzumab emtansine after surgery.", "Invasive disease-free survival at three years, 92.4% versus 83.7% in 1,635 randomized.", "p41370739"),
        ], [101, 193, 177, 55], 10.5, 13.6, 6)
        self.end(self.note(y, "Keep safety with the regimen and population",
                           "DESTINY-Breast05 enrolled patients at high risk with residual invasive disease. Adjudicated drug-related interstitial lung disease occurred in 9.6% versus 1.6%. Two patients in the deruxtecan group died from this toxicity.",
                           "p41370739 c-fda-tdxd-early"))

        top = self.begin("HERIZON-GEA-01 studied first-line treatment of advanced HER2-positive gastric, gastroesophageal junction or esophageal adenocarcinoma.")
        y = self.figure(top, 197, "One randomization   /   914 participants", "p42202319", SKY)
        self.node(L+17, top+81, 109, "Randomize", INK)
        for i, (name, count, color) in enumerate([
            ("Zanidatamab with tislelizumab", 302, TEAL),
            ("Trastuzumab control", 308, BLUE),
            ("Zanidatamab", 304, TEAL),
        ]):
            h = top+41+40*i
            self.arrow(L+133, top+94, L+191, h+13, color)
            self.node(L+201, h, 236, name, color, 11)
            self.text(R-23, h+18, count, 13.2, BOLD, color, "right")
        self.text(L+17, top+179, "All three groups received platinum and fluoropyrimidine chemotherapy.", 10.7, BODY, MUTED)
        y = self.table(y, ["Against trastuzumab", "Progression or death", "Death at interim", "Study"], [
            ("With tislelizumab", "0.63 (0.51 to 0.78)", "0.72 (0.57 to 0.90)", "p42202319"),
            ("Without tislelizumab", "0.65 (0.52 to 0.81)", "0.80 (0.64 to 1.01)", "p42202319"),
        ], [168, 161, 141, 56])
        y = self.section(y, "Hazard ratios and 95% confidence intervals",
                         "At median follow-up of 25.9 months, both comparisons favored the zanidatamab regimens for progression-free survival. Only the regimen with tislelizumab met the interim overall survival test. Adding 610 and 612 would count 308 controls twice. Comparing the two ratios cannot isolate the effect of adding tislelizumab.",
                         "p42202319")
        self.end(self.note(y, "The same day brought two testing rules",
                           "On 25 August 2026, FDA approved the regimen with tislelizumab for IHC 3+ or IHC 2+ with positive in situ hybridization. For zanidatamab and chemotherapy without tislelizumab, the US indication specifies IHC 3+. Both require the appropriate first-line disease setting.",
                           "c-fda-zanidatamab"))

        top = self.begin("A fusion and a sequence substitution can involve the same gene. Keep the molecular event, disease and previous inhibitor exposure beside the result.")
        y = self.section(top, "RET in two randomized trials",
                         "LIBRETTO-431 enrolled advanced RET fusion-positive non-small cell lung cancer. In 212 of 261 participants whose planned control included pembrolizumab, median progression-free survival was 24.8 months with selpercatinib versus 11.2 with chemotherapy and pembrolizumab. LIBRETTO-531 instead enrolled 291 people with progressive RET-mutant medullary thyroid cancer and used cabozantinib or vandetanib as control.",
                         "p37870973 p37870969")
        y = self.table(y, ["Study", "Which patients?", "What was measured?", "Source"], [
            ("CROWN", "296 with previously untreated advanced ALK-positive non-small cell lung cancer.", "At five years, investigator-assessed progression-free survival was 60% with lorlatinib versus 8% with crizotinib.", "p38819031"),
            ("TRIDENT-1", "ROS1 fusion-positive non-small cell lung cancer. Prior kinase inhibitor exposure defined the groups.", "Central response to repotrectinib in 56/71 without prior ROS1 inhibition and 21/56 after one such drug and no chemotherapy.", "p38197815"),
            ("Pooled TRK studies", "55 people with TRK fusion-positive tumors across three prospective protocols.", "Larotrectinib response was 75% by independent review and 80% by investigator review in the same people.", "p29466156"),
        ], [94, 172, 205, 55], 10.7, 14.1, 6.5)
        y = self.section(y, "Where the safety rate comes from",
                         "TRIDENT-1 reported treatment-related dizziness in 58% of 426 people receiving the phase 2 dose across cohorts. Neither ROS1 response denominator describes that entire safety group.",
                         "p38197815")
        self.end(self.note(y, "How far does a cross-tissue indication reach?",
                           "The July 2026 US traditional approval of selpercatinib for RET fusion-positive advanced solid tumors reaches patients aged two years and older under specified prior-treatment or alternative-therapy conditions. A RET substitution alone leaves the fusion requirement unmet.",
                           "c-fda-selpercatinib-fusion"))


        top = self.begin("Separate the receptor gene and treatment history in urothelial carcinoma from the rearrangement and response criteria in blood cancers.")
        y = self.table(top, ["THOR cohort", "Prior treatment and control", "Overall survival", "Source"], [
            ("1 · initial", "After checkpoint inhibition. Erdafitinib versus docetaxel or vinflunine. 266 assigned.", "12.1 vs 7.8 months. HR 0.64 (0.47 to 0.88).", "p37870920"),
            ("1 · update", "Same comparison with 12 additional participants and longer follow-up. 278 assigned.", "12.1 vs 8.7 months. HR 0.65 (0.48 to 0.86).", "p42815410"),
            ("2", "Without prior checkpoint inhibition. Erdafitinib versus pembrolizumab. 351 assigned.", "10.9 vs 11.1 months. HR 1.18 (0.92 to 1.51).", "p37871702"),
        ], [97, 219, 150, 60])
        y = self.para(L, y-6, "Medians for erdafitinib and control. HR = hazard ratio for death with 95% confidence interval.", size=10.6, step=13.8, color=MUTED)+18
        y = self.section(y, "The comparator changes the interpretation",
                         "In cohort 2, response was more frequent with erdafitinib (40.0% versus 21.6%), while median duration among responders was shorter (4.3 versus 14.4 months). The survival test missed significance. Cohort 1 allowed selected FGFR3 changes or FGFR2 fusions. The January 2024 US indication specifies susceptible FGFR3 alterations.",
                         "p37871702 p42815410 c-fda-erdafitinib")
        y = self.section(y, "An FGFR2-specific question in another tissue",
                         "FOENIX-CCA2 studied previously treated intrahepatic cholangiocarcinoma with an FGFR2 fusion or rearrangement. Independent review found 43 responses in 103 people treated with futibatinib (42%, 95% confidence interval 32% to 52%). The phase 2 cohort excluded prior FGFR inhibition and lacked a concurrent comparator.",
                         "p36652354 nct02052778")
        self.end(self.note(y, "Three denominators for FGFR1 rearrangement",
                           "FIGHT-203 counted all 47 pemigatinib recipients for safety. Of 45 with confirmed rearrangements, 42 had chronic or blast phase myeloid or lymphoid neoplasms. Complete response was 31/42. Three with a rearrangement alone also entered the cytogenetic analysis, yielding 33/45 complete cytogenetic responses.",
                           "p40856555"))

        top = self.begin("Initial treatment, relapse and post-transplant maintenance use different starting points. A treatment sequence cannot isolate the effect of one late phase.")
        y = self.table(top, ["Setting", "Population and comparison", "Death hazard ratio", "Source"], [
            ("Diagnosis", "RATIFY. 717 with an internal tandem duplication or kinase-domain mutation. Midostaurin with chemotherapy versus placebo with chemotherapy.", "0.78 (0.63 to 0.96). Ages 18-59.", "p28644114"),
            ("Diagnosis", "QuANTUM-First. 539 with internal tandem duplication. Quizartinib versus placebo with intensive chemotherapy and continuation.", "0.78 (0.62 to 0.98). Ages 18-75.", "p37116523"),
            ("Relapsed or refractory", "ADMIRAL. 371 with a FLT3 mutation. Gilteritinib versus salvage chemotherapy.", "0.64 (0.49 to 0.83). Median survival 9.3 vs 5.6 months.", "p31665578"),
        ], [96, 239, 131, 60], 10.5, 13.7, 6)
        y = self.para(L, y-6, "Each comparison has its own control. Parentheses give 95% confidence intervals.", size=10.5, step=13.5, color=MUTED)+15
        y = self.section(y, "Randomize after transplantation to test maintenance",
                         "MORPHO enrolled people in first remission with a FLT3 internal tandem duplication. Of 488 registered, 356 were randomized after allogeneic transplantation. For gilteritinib versus placebo the relapse or death hazard ratio was 0.679 (95% CI 0.459 to 1.005, P = 0.0518). The overall primary test missed significance.",
                         "p38471061")
        top = y
        y = self.figure(top, 123, "Detectable residual disease around transplant", "p38471061", MINT)
        self.text(L+16, top+54, "164 before    +    16 only afterward    =    180 / 356", 16, SERIF, TEAL)
        self.para(L+16, top+68, "Both sampling windows preceded randomization. Of 71 positive after transplant, 55 had already tested positive. The count gives 50.6% in the Results. The abstract reports 50.5%.",
                  WIDTH-32, 10.8, 14, MUTED)
        self.end(self.note(y, "What the subgroup adds",
                           "With detectable disease the hazard ratio was 0.515 (95% CI 0.316 to 0.838). The prespecified subgroup tests lacked multiplicity adjustment. This signal leaves the overall primary result unchanged.",
                           "p38471061"))

        self.kit_plate()
        top = self.begin("Studies in advanced gastrointestinal stromal tumor compared outcomes by observed genotype or randomly assigned treatment. In mastocytosis, patients rated symptoms.")
        y = self.section(top, "S0033 randomized imatinib dose",
                         "Of 428 genotyped participants, 397 entered the main analysis. Median time to progression was 24.7 months for 283 with KIT exon 11 changes and 16.7 months for 32 with exon 9 changes. Both groups received imatinib. The untreated course is unknown.", "p18955451")
        y = self.section(y, "Gastrointestinal stromal tumor with PDGFRA D842V",
                         "NAVIGATOR recorded 51 responses among 56 avapritinib recipients with PDGFRA D842V (91%, 95% CI 80% to 97%). The US indication includes PDGFRA exon 18 mutations. The D842V cohort represents a narrower population.",
                         "p33465704 c-fda-avapritinib")
        y = self.section(y, "KIT as a treatment target and a stratification factor",
                         "PEAK assigned 413 people after imatinib to bezuclastinib with sunitinib (204) or sunitinib (209), stratifying by KIT exon 9 status. Median progression-free survival was 16.5 versus 9.2 months, hazard ratio 0.50 (95% CI 0.39 to 0.65). Overall survival was immature. The US label has a boxed liver warning and no KIT mutation requirement.",
                         "c-fda-bezuclastinib c-fda-bezuclastinib-label")
        top = y
        y = self.figure(top, 180, "PIONEER   /   Indolent systemic mastocytosis", "p38320129")
        self.text(L+16, top+45, "Mean fall in patient-reported symptom score at week 24, points", 10.6, BODY, MUTED)
        for i, (arm, n, change, color) in enumerate([("Avapritinib", 141, 15.6, TEAL), ("Placebo", 71, 9.2, BLUE)]):
            h = top+70+32*i
            self.text(L+16, h+4, f"{arm} · {n}", 11.1, BOLD, INK)
            self.box(L+162, h-7, 266*change/20, 14, color)
            self.text(R-16, h+4, f"{change} points", 10.8, BOLD, color, "right")
        self.line(L+162, top+120, L+428, top+120)
        for t in (0, 5, 10, 15, 20):
            self.text(L+162+266*t/20, top+135, t, 9.4, BODY, MUTED, "center")
        self.text(L+16, top+161, "Both arms received supportive care. Larger falls indicate greater symptom improvement.", 10.5, BODY, MUTED)
        self.end(self.note(y, "The symptom score and laboratory response",
                           "Patients rated 11 symptoms over 14 days on an aggregate 0-110 scale. Serum tryptase fell by at least half in 76/141 versus 0/71. KIT D816V allele burden was another secondary measure. Neither laboratory result substitutes for symptom relief.",
                           "p38320129"))


        top = self.begin("A blood test can define who entered a vascular therapy trial even when the drug acts on a receptor encoded by an entirely different gene.")
        y = self.section(top, "Name the target and selection marker separately",
                         "Ramucirumab targets vascular endothelial growth factor receptor 2 (VEGFR2), encoded by KDR. Serum alpha-fetoprotein was the selection marker in REACH-2. Both REACH studies compared ramucirumab with placebo after sorafenib in advanced hepatocellular carcinoma with Child-Pugh class A liver function and good performance status.",
                         "c-fda-ramucirumab-label p26095784 p30665869")
        y = self.table(y, ["Study", "Alpha-fetoprotein", "Survival medians", "Death HR (95% CI)", "Source"], [
            ("REACH", "No minimum", "9.2 vs 7.6 months", "0.87 (0.72 to 1.05)", "p26095784"),
            ("REACH-2", "At least 400 ng/mL", "8.5 vs 7.3 months", "0.710 (0.531 to 0.949)", "p30665869"),
        ], [85, 131, 122, 132, 56], size=10.6)
        y = self.section(y, "What an enriched trial can establish",
                         "REACH enrolled 565 patients and missed its primary survival endpoint. REACH-2 randomized 292 at or above the specified threshold and demonstrated longer survival. The first number in each pair of medians refers to ramucirumab. The second trial estimates an effect within the selected group. It lacks an internal comparison below the threshold to test whether benefit varies across it.",
                         "p26095784 p30665869")
        y = self.section(y, "Two multikinase regimens in advanced renal cell carcinoma",
                         "LITESPARK-011 enrolled 747 patients with a clear cell component after PD-1 or PD-L1 inhibition. Median progression-free survival was 14.6 months with belzutifan and lenvatinib versus 10.6 with cabozantinib, hazard ratio 0.74 (95% CI 0.61 to 0.89). The final death hazard ratio was 0.85 (0.70 to 1.03). Only the progression comparison reached significance among these two endpoints.",
                         "c-fda-belzutifan")
        self.end(self.note(y, "Why the safety denominator is smaller",
                           "All 371 versus 376 randomized participants contributed to efficacy. The safety comparison used the 370 versus 371 who received treatment. Grade 3-4 anemia occurred in 20% versus 7%. Both kinase inhibitors act on several receptors. A two-regimen comparison cannot identify the contribution of one kinase.",
                           "c-fda-lenvatinib-label c-fda-cabozantinib-label"))

        top = self.begin("A decision has a date, a jurisdiction and a population. Read all three before transferring a result to another disease or another line of therapy.")
        y = self.table(top, ["FDA date", "Disease and regimen", "Boundary of the decision", "Source"], [
            ("15 May 2026", "Early HER2-positive breast cancer. Trastuzumab deruxtecan.", "Two indications, before surgery in stage II or III and after surgery for specified residual invasive disease.", "c-fda-tdxd-early"),
            ("9 Sep 2026", "Advanced non-squamous non-small cell lung cancer. Sevabertinib.", "Expanded accelerated approval. An activating ERBB2 kinase-domain mutation qualifies. Protein staining alone is insufficient.", "c-fda-sevabertinib"),
            ("5 Nov 2026", "Recurrent or metastatic head and neck squamous cell carcinoma. Amivantamab and hyaluronidase-lpuj.", "Accelerated approval after progression on or after platinum and a PD-1 or PD-L1 antibody. Excludes human papillomavirus-associated oropharyngeal carcinoma.", "c-fda-amivantamab-head-neck"),
            ("24 Nov 2026", "Advanced gastrointestinal stromal tumor. Bezuclastinib with sunitinib.", "Previous imatinib required. The indication applies to the combination and includes no KIT mutation criterion.", "c-fda-bezuclastinib"),
        ], [87, 164, 219, 56], 10.8, 14, 7)
        y = self.section(y, "Keep a withdrawal beside the original indication",
                         "Infigratinib received accelerated approval in May 2021 for previously treated advanced cholangiocarcinoma with an FGFR2 fusion or rearrangement. In May 2024 FDA announced final withdrawal. The sponsor cited difficulty enrolling the required first-line confirmatory study and commercial feasibility. A withdrawal under those circumstances supplies no randomized estimate of efficacy.",
                         "c-fda-infigratinib")
        self.end(self.note(y, "Scope and illustration credits",
                           "Review through "+DATE+" with a focused update on "+UPDATE+". Consult current prescribing information. Original diagrams use the cited observations. Protein tracks use UniProt Consortium data (CC BY 4.0). Structural projections use wwPDB coordinates (CC0 1.0). The source index gives the accessions and study locations.",
                           "r-uni-P10721 pdb1M17"))

    def kit_trace(self, code, x, y):
        model = self.data["structures"][code]
        coords = {r[0]: r[1:] for r in model["trace"]["A"]}
        origin = center((coords[654], coords[670]))
        vertical = unit(delta(coords[816], origin))
        lateral = unit(delta(coords[670], coords[654]))
        # Project perpendicular to the 654/670/816 plane and along its Asp816 axis.
        horizontal = unit([lateral[(i+1)%3]*vertical[(i+2)%3] - lateral[(i+2)%3]*vertical[(i+1)%3]
                           for i in range(3)])
        def project(point):
            v = delta(point, origin)
            return x + 3.15*dot(v, horizontal), y + 3.15*dot(v, vertical)
        for n, p in coords.items():
            q = coords.get(n+1)
            if q is None or dist(p, q) > 4.4:
                continue
            self.line(*project(p), *project(q), RULE, 1.15)
        for start, stop, color in [(546, 588, TEAL), (810, 820, BLUE)]:
            for n in range(start, stop):
                if n in coords and n+1 in coords and dist(coords[n], coords[n+1]) < 4.4:
                    self.line(*project(coords[n]), *project(coords[n+1]), color, 2.3)
        atoms = model["atoms"]
        for i, j in model["bonds"]:
            if atoms[i]["group"] == atoms[j]["group"] == "ligand":
                self.line(*project(atoms[i]["xyz"]), *project(atoms[j]["xyz"]), RED, 2)
        a, b = project(coords[816])
        self.line(a-63, b, a, b, INK)
        self.dot(a, b, 4, BLUE)
        self.box(a-96, b-15, 45, 14, white, 2)
        self.text(a-73, b-5, "Asp816", 9.7, BOLD, INK, "center")

    def kit_plate(self):
        top = self.begin("KIT is a receptor for stem cell factor. It supports blood formation, mast cell development and pigment cell biology. The same receptor can lose control at more than one site.")
        y = self.section(top, "Outside the cell, ligand brings receptors together",
                         "Stem cell factor supported growth of human intestinal mast cells in culture. A ligand dimer binds the first three domains of each KIT receptor (page 6). Their fourth domains meet and their fifth domains contact asymmetrically. Disrupting those contacts impaired phosphorylation in cells.",
                         "r-uni-P10721 p10224352 p17662946 p36943885")
        top = y
        y = self.figure(top, 253, "Human KIT kinase fragments   /   1.6 Å X-ray structures", "pdb1T46 pdb3G0E")
        self.line(W/2, top+36, W/2, top+212)
        for i, (code, name) in enumerate([("1T46", "Imatinib"), ("3G0E", "Sunitinib")]):
            x = L+WIDTH*(i+.5)/2
            self.text(x, top+49, f"{name}   /   {code}", 11.4, BOLD, INK, "center")
            self.kit_trace(code, x, top+108)
        for x, label, color in [(L+20, "Residues 546-588", TEAL), (L+211, "Loop segment · 810-820", BLUE), (L+412, "Drug", RED)]:
            self.line(x, top+231, x+14, top+231, color, 3)
            self.text(x+21, top+235, label, 10, BODY, INK)
        y = self.section(y, "Inside the cell, two routes around restraint",
                         "The juxtamembrane segment between membrane and kinase restrains KIT in 3G0E. In 1T46 the mapped chain starts at 565. Changes in this region can allow ligand-independent activity. Both structures retain Asp816 in the activation loop. Separate assays found reduced imatinib sensitivity with Asp816 substitutions and growth without stem cell factor in a D816V mast cell model.",
                         "p15123710 p19164557 p9438854 p16397263 p24677542")
        self.end(self.note(y, "Acquired resistance can vary across lesions",
                           "In a surgical series of gastrointestinal stromal tumors, seven of 15 patients with acquired imatinib resistance had a secondary KIT change. Models showed different inhibitor sensitivity for ATP-pocket and activation-loop changes. A single lesion may miss another resistant clone.",
                           "p15930355 p30792533"))


    def workbook(self):
        """Each investigation has a standalone plate and a two-way link to its worked answer."""
        self.frame("Four learning paths", "INVESTIGATIONS", TEAL)
        self.text(L, 87, "Four learning paths", 27, SERIF)
        self.para(L, 101, "A cell stains for KIT. What else would you need to see before calling it a drug target? "
                  "Pick a path. The chapter sequence refers to the reader. Each activity links to a printed example.",
                  size=12, step=16, color=MUTED)
        for i, (letter, name, route, color) in enumerate(PATHS):
            y = 160 + i*143
            self.box(L, y, WIDTH, 25, color)
            self.text(L+10, y+17, letter+"   /   "+name, 11.2, BOLD, white)
            self.text(R-10, y+17, "Chapters   "+route, 10.2, BODY, white, "right")
            for j, lab in enumerate(self.labs[4*i:4*i+4]):
                top = y+29+20*j
                page = WORKBOOK+1+4*i+j
                self.text(L+10, top+13, lab["id"], 10.7, BOLD, color)
                self.text(L+47, top+13, lab["title"], 11.3)
                self.text(R-100, top+13, f'Chapter {lab["chapter"]}', 10, BODY, MUTED, "right")
                self.text(R-10, top+13, f"p. {page}", 10.6, BOLD, BLUE, "right")
                self.link(f"page-{page}", L, top, WIDTH, 19)
            self.text(L+10, y+124, "Worked answers", 10.6, BOLD, BLUE)
            self.text(R-10, y+124, f"p. {self.answers+i}", 10.6, BOLD, BLUE, "right")
            self.link(f"page-{self.answers+i}", L, y+109, WIDTH, 20)
        self.end(724)

        # Each exercise has a companion reading from the corresponding chapter.
        reading = {"A1": 3, "A2": 4, "A3": 4, "A4": 2,
                   "B1": 5, "B2": 2, "B3": 4, "B4": 2,
                   "C1": 5, "C2": 3, "C3": 4, "C4": 5,
                   "D1": 6, "D2": 6, "D3": 3, "D4": 6}
        for n, lab in enumerate(self.labs):
            chapter = self.data["chapters"][lab["chapter"]-1]
            letter, name, _, color = PATHS[n//4]
            key = lab["id"]
            self.frame(key+"   /   "+lab["title"], f'{letter}   /   {name}   /   CH. {lab["chapter"]}', color)
            self.text(L, 88, key+"   /   "+lab["title"], 24, SERIF)
            y = self.para(L, 101, lab["question"], size=12.5, step=16.6, color=MUTED) + 18
            y = self.activity_figure(key, y)
            y = self.section(y, "Try this comparison", lab["example"], lab["refs"])
            section = chapter["sections"][reading[key]-1]
            y = self.section(y, section["title"], section["text"], section["refs"])
            y = self.note(y, "Before checking the answer", lab["action"], [])
            if y > 654:
                raise ValueError(f"Activity {key} reaches its response area at {y:.1f}")
            answer = self.answers+n//4
            self.text(L, 682, "Your interpretation", 10.3, BOLD, MUTED)
            self.line(L+106, 685, R, 685, RULE)
            self.text(L, 717, "Back to paths   /   p. "+str(WORKBOOK), 10.8, BOLD, BLUE)
            self.link(f"page-{WORKBOOK}", L, 699, 130, 25)
            self.text(R, 717, f"Check {key}   /   p. {answer}", 10.8, BOLD, BLUE, "right")
            self.link(f"page-{answer}", R-130, 699, 130, 25)
            self.end(721)

        for i, (letter, name, _, color) in enumerate(PATHS):
            self.frame(f"{letter}   /   Worked answers", "ANSWER KEY", color)
            self.text(L, 87, name+"   /   Worked answers", 25, SERIF)
            self.text(L, 112, "Compare the observation with the limit below it. Select a title to return to its activity.", 11.6, BODY, MUTED)
            y = 133
            for j, lab in enumerate(self.labs[i*4:i*4+4]):
                page = WORKBOOK+1+i*4+j
                self.box(L, y, WIDTH, 26, PAPER)
                self.box(L, y, 4, 26, color)
                self.text(L+12, y+17, lab["id"]+"   /   "+lab["title"], 11.5, BOLD, color)
                self.text(R-10, y+17, f"p. {page}", 10.5, BOLD, BLUE, "right")
                self.link(f"page-{page}", L, y, WIDTH, 26)
                top = self.para(L, y+33, lab["answer"], size=11.2, step=14.8)
                top = self.para(L, top+5, lab["limitation"], size=10.7, step=14.1, color=MUTED)
                self.cite(lab["refs"], R, top+12)
                y = top+26
            self.end(y-12)

    def activity_figure(self, key, y):
        """Readings and diagrams from the cited example. The plotted curves are labeled simulations."""
        if key == "A1":
            items = {t["id"]: t for t in self.data["tissues"]}
            rows = []
            for suffix in ("mast", "marrow", "gut", "pigment", "germ"):
                t = items["b-site-"+suffix]
                rows.append((t["tissue"], t["sender"], t["receiver"], t["refs"][:2]))
            return self.table(y, ["Mouse tissue", "Candidate SCF source", "KIT-bearing cell", "Sources"],
                              rows, [105, 209, 145, 67], size=10.4, step=13, pad=6)
        if key == "A2":
            return self.table(y, ["Receptor", "How the signal arrives", "What the picture needs", "Source"], [
                ("INSR", "Insulin reaches a distant tissue.", "Circulation and a receptive cell", "p29453311"),
                ("KIT", "A local cell presents SCF.", "Contact in the skin model", "p27619074"),
                ("Eph", "An adjoining surface carries ephrin.", "Two facing cell membranes", "p10518221"),
                ("DDR", "An extracellular matrix component acts as ligand.", "Collagen in its assembled context", self.records["b-path-ddr-collagen"]["refs"][:1]),
                ("RET", "GDNF is presented to RET.", "A ligand and GFRα1 together", "p25242331"),
            ], [78, 204, 188, 56], size=10.5, step=13.2, pad=6)
        if key == "A3":
            end = self.figure(y, 195, "Mouse Flt1   /   Compare what remains", "p7596436 p9689083", SKY)
            for i, (name, desc) in enumerate([("Reference", "External region and kinase"),
                                              ("Kinase deletion", "External region retained"),
                                              ("Receptor loss", "Both regions absent")]):
                x = L+88+175*i
                self.text(x, y+47, name, 11.1, BOLD, INK, "center")
                for dy in (90, 99):
                    self.line(x-64, y+dy, x+64, y+dy, MUTED)
                if i < 2:
                    self.line(x, y+69, x, y+109, TEAL, 4)
                    self.box(x-19, y+56, 38, 24, TEAL, 10)
                if i == 0:
                    self.box(x-16, y+108, 32, 25, BLUE, 9)
                else:
                    self.line(x-10, y+111, x+10, y+131, RED, 2)
                    self.line(x-10, y+131, x+10, y+111, RED, 2)
                self.text(x, y+152, desc, 10.4, BODY, INK, "center")
            self.text(L+15, y+179, "Schematic. Compare vessel formation and migration as separate outcomes.", 10.4, BODY, MUTED)
            return end
        if key == "A4":
            end = self.figure(y, 196, "Two windows on normal tissue", "p24742461 p42777963 p17403932", MINT)
            self.text(L+16, y+46, "Adult mouse brain   /   CSF1R inhibition", 10.8, BOLD, TEAL)
            self.flow(y+57, ["Before exposure", "Microglia depleted", "Recovery after withdrawal"], [117, 144, 175])
            self.text(L+16, y+109, "Mouse tissue after injury   /   readouts from separate experiments", 10.8, BOLD, TEAL)
            self.node(L+16, y+120, 233, "Myeloid MERTK   /   clearance", BLUE)
            self.node(L+265, y+120, 245, "Skin MET   /   wound closure", INK)
            self.para(L+16, y+157, "The sequence above is qualitative. The two injury models below it have their own observation windows and cell populations.", WIDTH-32, 10.5, 13, MUTED)
            return end
        if key == "B1":
            end = self.figure(y, 206, "KIT   /   A sequence spans more than one structure", "r-uni-P10721 pdb2E9W pdb1T46 pdb3G0E", SKY)
            origin, width = L+94, WIDTH-116
            def x(pos):
                return origin+(pos-1)*width/975
            for i, (name, ranges, color) in enumerate([
                ("P10721", [(1, 976)], INK), ("2E9W A", [(26, 514)], TEAL),
                ("1T46", [(565, 693), (754, 935)], BLUE), ("3G0E", [(544, 693), (754, 935)], RED)
            ]):
                top = y+55+25*i
                self.text(L+16, top+4, name, 10.3, BOLD, color)
                self.line(origin, top, origin+width, top)
                for lo, hi in ranges:
                    self.box(x(lo), top-4, x(hi)-x(lo), 8, color)
            for n in (1, 381, 446, 530, 816, 976):
                self.line(x(n), y+45, x(n), y+144, MUTED, .5)
                self.text(x(n), y+156, n, 9.3, BOLD, INK, "center")
            self.dot(x(381), y+80, 4, INK)
            self.dot(x(446), y+80, 4.7, RED)
            self.dot(x(446), y+80, 3.3, white)
            for sign in (-1, 1):
                self.line(x(530)-3.5, y+80+sign*3.5, x(530)+3.5, y+80-sign*3.5, RED, 1.7)
            self.para(L+16, y+169, "Bars show construct regions on the human precursor. On chain A of 2E9W the solid dot is a modeled site, the open circle is unresolved and the cross lies outside the construct.", WIDTH-32, 10.5, 13, MUTED)
            return end
        if key == "B2":
            return self.table(y, ["Deposit", "Observed partner", "What to inspect", "Source"], [
                ("2E9W", "Stem cell factor", "External modules and the interface between neighboring KIT chains", "pdb2E9W"),
                ("1T46", "Imatinib", "The ATP pocket and nearby residues of the intracellular kinase", "pdb1T46"),
                ("3G0E", "Sunitinib", "The inhibitory configuration of the segment next to the membrane", "pdb3G0E"),
            ], [79, 139, 252, 56], size=11, step=14.5, pad=10)
        if key == "B3":
            return self.table(y, ["Compare", "Change tested", "Readouts to separate", "Source"], [
                ("FLT3", "Tyr589 and Tyr591 in a duplication model", "Receptor activity, STAT5 and disease phenotype in mice", "p16627759"),
                ("VEGFR2", "Tyr1175 to phenylalanine", "PLCγ domain binding in a pull-down, phosphorylation and DNA synthesis", "p11387210"),
                ("PDGFRβ", "Tyr740 and Tyr751", "Ruffling, chemotaxis and a separate mitogenic response", "p8290276"),
            ], [85, 150, 235, 56], size=10.9, step=14.4, pad=10)
        if key in ("B4", "D1"):
            pulse = key == "B4"
            title = "Synthetic response   /   Two time courses" if pulse else "Synthetic binding   /   Washout at time zero"
            end = self.figure(y, 222, title, [], SKY)
            ticks = [0, 5, 10, 15] if pulse else [0, 10, 20, 30]
            values = [[0, 1, 0, 0], [0, 1, 1, 1]] if pulse else [[50*exp(-k*t) for t in ticks] for k in (.1, .01)]
            names = ["Pulse", "Sustained"] if pulse else ["Fast off", "Slow off"]
            peak = 1 if pulse else 50
            x = lambda t: L+52+232*t/ticks[-1]
            z = lambda v: y+159-97*v/peak
            for p in (0, .5, 1):
                self.line(x(0), z(p*peak), x(ticks[-1]), z(p*peak), RULE)
                self.text(x(0)-8, z(p*peak)+4, f"{p*peak:g}", 10, BODY, INK, "right")
            for t in ticks:
                self.text(x(t), y+175, str(t), 9.7, BODY, INK, "center")
            self.text(L+50, y+47, "Activity (arbitrary units)" if pulse else "Sites occupied (%)", 10, BOLD, INK)
            self.text(L+164, y+192, "Time (minutes)", 10.2, BODY, MUTED, "center")
            for j, color in enumerate((TEAL, RED)):
                trace = list(zip(ticks, values[j])) if pulse else [(t, 50*exp(-(.1, .01)[j]*t)) for t in range(31)]
                if j:
                    self.pdf.setDash([4, 3])
                for (t0, a), (t1, b) in zip(trace, trace[1:]):
                    self.line(x(t0), z(a), x(t1), z(b), color, 2)
                self.pdf.setDash()
                for t, v in zip(ticks, values[j]):
                    if j:
                        self.box(x(t)-2.4, z(v)-2.4, 4.8, 4.8, color)
                    else:
                        self.dot(x(t), z(v), 4, color)
            for x0, title, shade in [(L+329, "min", INK), (L+394, names[0], TEAL), (L+475, names[1], RED)]:
                self.text(x0, y+64, title, 10.1, BOLD, shade, "center")
            for i, t in enumerate(ticks):
                top = y+87+i*21
                self.text(L+329, top, t, 10.6, BODY, INK, "center")
                for j in range(2):
                    value = values[j][i]
                    self.text(L+394+j*81, top, f"{value:g}" if pulse else f"{value:.2f}%", 10.5, BODY, INK, "center")
            self.text(L+16, y+211, f"Circles show {names[0].lower()} and squares show {names[1].lower()}. Both traces coincide at the start.", 9.8, BODY, MUTED)
            return end
        if key == "C1":
            end = self.figure(y, 192, "Selected domains in three candidate products", "p37468447 p26286086 p17625570", MINT)
            for i, (gene, labels, note) in enumerate([
                ("MET", ["Outside", "TM", "Kinase"], "Exon 14 skipped"),
                ("EGFR", ["Outside", "TM", "Kinase", "Kinase"], "Kinase repeated"),
                ("ALK", ["EML4", "Kinase"], "New fusion partner"),
            ]):
                top = y+42+37*i
                self.text(L+16, top+15, gene, 10.9, BOLD, INK)
                dx = L+77
                for segment in labels:
                    width = 39 if segment == "TM" else 72
                    color = {"TM": MUTED, "EML4": RED, "Kinase": BLUE}.get(segment, TEAL)
                    self.node(dx, top-2, width, segment, color)
                    dx += width+5
                self.text(R-16, top+15, note, 10.5, BODY, INK, "right")
            self.text(L+16, y+174, "TM marks the membrane helix. Blocks are schematic and other regions are omitted.", 10.3, BODY, MUTED)
            return end
        if key == "C2":
            end = self.figure(y, 186, "Separate totals   /   Historical GIST series", "p14606094", SKY)
            for i, (code, label) in enumerate([("protein", "KIT staining"), ("exon11", "KIT exon 11")]):
                row = self.records["r-test-kit-"+code]
                top = y+50 + i*43
                self.text(L+15, top+13, label, 11, BOLD, INK)
                self.box(L+126, top, 285, 18, white)
                self.box(L+126, top, 285*row["positive"]/row["total"], 18, (TEAL, BLUE)[i])
                self.text(R-22, top+13, f'{row["positive"]} / {row["total"]}', 11, BOLD, INK, "right")
            self.para(L+15, y+133, "The bars show two marginal counts. There is no patient-by-patient alignment here. "
                      "Try the greatest possible overlap, then the smallest.", WIDTH-30, 11, 14, MUTED)
            return end
        if key == "C3":
            rows = []
            for gene, group in (("erbb2", "intersection"), ("erbb2", "combined"), ("epha8", "intersection")):
                p = self.records[f"r-tcga-brca-{gene}-{group}"]
                rows.append((gene.upper()+" / "+group, p["mutationOnly"], p["both"], p["amplificationOnly"],
                             p["neither"], p["eligible"], "r-tcga-brca-source"))
            y = self.table(y, ["Breast specimen set", "Seq only", "Both", "Amp only", "Neither", "Total", "Source"],
                           rows, [148, 67, 54, 77, 69, 56, 55], size=10.3, step=14.2, pad=8)
            return self.para(L, y, "Seq denotes a qualifying sequence event. Amp denotes GISTIC +2. "
                             "Every row uses specimens with a numeric copy-number call. Lists overlap.", size=10.9, color=MUTED)+17
        if key == "C4":
            y = self.table(y, ["Fictional GIST", "Before therapy", "During control", "At progression", "Context"], [
                ("Lesion A", "Exon 11. Secondary sites tested negative.", "Imaging only", "Exon 11 and an ATP-pocket change", "p18623623"),
                ("Lesion B", "No sample", "No sample", "Exon 11 and an activation-segment change", "p30792533"),
            ], [94, 134, 97, 138, 63], size=10.7, step=14, pad=9)
            return self.para(L, y, "The fictional timeline illustrates a sampling problem. Citations point to separate studies of resistance, not to an individual represented here.", size=10.7, color=MUTED)+17
        if key == "D2":
            return self.table(y, ["Intervention", "Required contact", "Another step to verify", "Source"], [
                ("Gefitinib", "ATP site of the kinase", "Competition with intracellular ATP", "p18227510"),
                ("Cetuximab", "External EGFR epitope", "Effects on ligand access or pairing", "pdb1YY9"),
                ("Amivantamab", "EGFR and MET surfaces", "Receptor removal by immune cells", "p32747419"),
                ("Aflibercept", "Soluble ligand", "Reduced free ligand availability", "p12177445"),
                ("Trastuzumab deruxtecan", "External HER2 epitope", "Internalization, release and payload sensitivity", "p27166974"),
            ], [118, 152, 200, 56], size=10.6, step=13.3, pad=6)
        if key == "D3":
            end = self.figure(y, 211, "Synthetic profiles   /   A matched two-hour sample", [], MINT)
            for i, (label, data, units) in enumerate([
                ("Free plasma drug", (10, 2), "nM"), ("Peripheral suppression", (60, 20), "%"),
                ("Functional response", (12, 5), "AU")
            ]):
                x = L+16+168*i
                self.text(x, y+53, label, 10.7, BOLD, INK)
                for j, value in enumerate(data):
                    top = y+74+j*42
                    self.text(x, top+9, "AB"[j], 10.4, BOLD, (TEAL, BLUE)[j])
                    self.box(x+16, top, 78, 10, white)
                    self.box(x+16, top, 78*value/max(data), 10, (TEAL, BLUE)[j])
                    self.text(x+99, top+9, f"{value} {units}", 10.2, BODY, INK)
            self.para(L+16, y+154, "Compare A and B within each panel. Panels use different scales. AU means arbitrary units. "
                      "Both total plasma concentrations are 100 nM. The brain concentration was not measured.",
                      WIDTH-32, 10.8, 14.2, MUTED)
            return end
        if key == "D4":
            rows = []
            for code in ("s0033", "peak", "pioneer", "metlung"):
                t = self.records["c-"+code]
                rows.append((t["study"].split(" · ")[0], t["comparator"], t["endpoint"], t["refs"][:1]))
            return self.table(y, ["Study", "Reference group", "Outcome", "Source"], rows, [112, 185, 173, 56],
                              size=10.7, step=14, pad=8)
        raise ValueError(f"Missing print comparison for {key}")

    def bibliography(self):
        """Keep each source in one block. Named destinations target that block on the page."""
        x, width = L+46, WIDTH-46
        entries = []
        for number, (key, first_page) in sorted(self.cited.items()):
            ref = self.sources[key][1]
            name = f"{ref['author']} ({ref['year']})   /   {key}"
            title = ref["title"]
            locator = ref["locator"]
            height = (len(simpleSplit(name, BOLD, 9.3, width))*11.7
                      + len(simpleSplit(title, BODY, 9.6, width))*11.9
                      + len(simpleSplit(locator, BODY, 9.1, width))*11.3 + 8)
            entries.append((number, first_page, name, title, locator, ref["url"], height))
        pages = [[]]
        room = BOTTOM-117
        for entry in entries:
            if entry[-1] > room:
                pages.append([])
                room = BOTTOM-117
            pages[-1].append(entry)
            room -= entry[-1]
        for page in pages:
            label = f"Sources   /   {page[0][0]} to {page[-1][0]}"
            self.frame(label, "SOURCE INDEX", BLUE)
            self.text(L, 83, label, 23, SERIF)
            self.text(L, 104, "Numbers match the atlas. Open a title for the source or a page number for its first use here.",
                      10.6, BODY, MUTED)
            y = 117
            for number, first_page, name, title, locator, url, height in page:
                self.pdf.bookmarkPage(f"ref-{number}", fit="FitH", top=H-y+15)
                self.line(L, y-3, R, y-3)
                self.text(L, y+10, f"[{number}]", 10.7, BOLD, TEAL)
                self.text(L, y+25, f"p. {first_page}", 9.5, BOLD, BLUE)
                self.link(f"page-{first_page}", L, y, 40, 29)
                h = self.para(x, y, name, width, 9.3, 11.7, INK, BOLD)
                link_top = h
                h = self.para(x, h, title, width, 9.6, 11.9, BLUE)
                self.link(url, x, link_top, width, h-link_top)
                self.para(x, h, locator, width, 9.1, 11.3, MUTED)
                y += height
            self.end(y)


def build_guide(data: dict) -> bytes:
    """Return the printable companion for the ordered dataset with embedded structures."""
    register_fonts()
    stream = BytesIO()
    guide = Guide(data, stream)
    guide.cover()
    guide.contents()
    guide.testing()
    guide.receptors()
    guide.signals()
    guide.assays()
    guide.interventions()
    guide.outcomes()
    guide.workbook()
    guide.bibliography()
    guide.pdf.save()
    return stream.getvalue()


if __name__ == "__main__":
    from build import GUIDE, ROOT, embed_structures, read_data

    records = read_data(ROOT)
    embed_structures(ROOT, records)
    output = ROOT / "output" / "pdf" / GUIDE
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(build_guide(records))
