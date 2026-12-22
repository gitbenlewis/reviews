"""Create the offline, print-sized companion from the validated PDAC Atlas tables."""

from io import BytesIO
from math import cos, dist, log, pi, sin
from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


W, H = letter
L, R = 43, W - 43
WIDTH, BOTTOM = R - L, 738
DATE = "22 December 2026"
BODY, BOLD, SERIF = "PDAArial", "PDAArialBold", "PDAGeorgia"
INK = HexColor("#102e40")
PAPER = HexColor("#f7f8f5")
MUTED = HexColor("#49616c")
RULE = HexColor("#c9d8d8")
SEA = HexColor("#114f62")
BLUE = HexColor("#295890")
TEAL = HexColor("#00685e")
COPPER = HexColor("#99441d")
MINT = HexColor("#e3f3eb")
ICE = HexColor("#e6f0f3")
SAND = HexColor("#faeadc")
SKY = HexColor("#eaf0fa")
GOLD = HexColor("#eab070")
CORAL = HexColor("#da8352")

# A chapter may have multiple pages. Groups and page numbers also define the linked contents.
PAGES = [
    ("", "Pancreatic ductal adenocarcinoma"),
    ("", "Contents and reading routes"),
    ("01", "The pancreas and its outlets"),
    ("02", "A cell can change its appearance"),
    ("03", "Three precursor lesions"),
    ("04", "What a biopsy preserves"),
    ("05", "KRAS alleles and copy number"),
    ("05", "Two ways to bind KRAS"),
    ("06", "Losing a safeguard"),
    ("07", "When the KRAS result is negative"),
    ("08", "Signals that return"),
    ("09", "Growth, stress and metabolism"),
    ("10", "Between the glands"),
    ("11", "Classical and basal-like states"),
    ("12", "Cells, samples and neighborhoods"),
    ("13", "Inherited risk and DNA repair"),
    ("14", "Tissue, plasma and RNA"),
    ("15", "Stage and surgical anatomy"),
    ("16", "After a successful resection"),
    ("17", "Treatment before surgery"),
    ("18", "Local control and electric fields"),
    ("19", "First-line chemotherapy"),
    ("19", "Later lines and patient experience"),
    ("20", "The maintenance clock"),
    ("21", "A fusion and three response rates"),
    ("21", "Which immune marker qualifies?"),
    ("22", "Reading RASolute 302"),
    ("22", "A later date and a broader label"),
    ("23", "Detecting recurrence earlier"),
    ("24", "Eating, symptoms and daily life"),
    ("25", "How a cancer changes over time"),
    ("26", "From recognition to clinical benefit"),
    ("27", "Choosing a cohort"),
    ("27", "Counting KRAS calls"),
    ("27", "What counts as a copy gain?"),
    ("28", "Study comparisons / Who entered?"),
    ("28", "Study comparisons / What changed?"),
    ("", "Case rounds / First evidence"),
    ("", "Case rounds / Over time"),
    ("", "Methods, credits and reuse"),
]
GROUPS = [(3, 10, "Tissue and genes", SEA), (11, 17, "Signals and assays", TEAL),
          (18, 25, "Clinical comparisons", COPPER), (26, 32, "Evidence over time", BLUE),
          (33, 40, "Practice and methods", TEAL)]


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


class Guide:
    """Coordinates run down from the top of a letter page. Prose and tables wrap by font metrics."""

    def __init__(self, data, stream):
        self.pdf = Canvas(stream, pagesize=letter, invariant=1, pageCompression=1, initialFontName=BODY, lang="en-US")
        self.pdf.setTitle("PDAC Atlas | Pancreatic ductal adenocarcinoma")
        self.pdf.setCreator("PDAC Atlas")
        self.pdf.setAuthor("PDAC Atlas")
        self.pdf.setSubject("Educational review, evidence through " + DATE)
        self.pdf.setDateFormatter(lambda *_: "D:20261222120000Z")
        self.data = data
        self.sources = {s["id"]: i for i, s in enumerate(data["sources"], 1)}
        self.cited = {}
        self.page = 0
        self.register = self.source_pages()
        self.total = len(PAGES) + len(self.register)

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
        for n in sorted({self.sources[key] for key in keys}, reverse=True):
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

    def frame(self, title, label, color, group=None):
        self.page += 1
        n = self.page
        dest = f"page-{n}"
        self.pdf.bookmarkPage(dest)
        if group:
            section = f"group-{n}"
            self.pdf.bookmarkPage(section)
            self.pdf.addOutlineEntry(group, section, closed=True)
        self.pdf.addOutlineEntry(f"{n:02d}   {title}", dest, level=1 if n >= 3 else 0)
        self.pdf.setLineCap(1)
        self.pdf.setLineJoin(1)
        self.line(L, 35, L+13, 35, color, 2.5)
        self.line(L+8, 35, L+15, 29, color, 1.7)
        self.dot(L+15, 29, 2.4, color)
        self.dot(L+14, 35, 2.9, color)
        self.text(L+24, 38, "PDAC ATLAS", 10, BOLD)
        self.link("page-2", L, 24, 91, 20)
        self.text(L+109, 38, label.upper(), 9.6, BOLD, color)
        self.text(R, 38, "22 DEC 2026", 9.8, BOLD, MUTED, "right")
        self.line(L, 50, R, 50)
        self.line(L, 749, R, 749)
        for x, name, target in ((L, "Contents", 2), (L+65, "Sources", len(PAGES)+1),
                                (R-118, "Previous", n-1), (R-61, "Next", n+1)):
            if 1 <= target <= self.total:
                self.text(x, 767, name, 9.8, BOLD, BLUE)
                self.link(f"page-{target}", x-2, 754, span(name, 10, BOLD)+6, 17)
        self.text(W/2, 767, "For education only", 9.7, BODY, MUTED, "center")
        self.text(R, 768, f"{n:02d}", 13.8, BOLD, INK, "right")

    def begin(self, intro):
        number, title = PAGES[self.page]
        first, _, group, color = next(g for g in GROUPS if g[0] <= self.page+1 <= g[1])
        self.frame(title, f"Chapter {number}   /   {group}" if number else group, color,
                   group if self.page+1 == first else None)
        self.text(L, 89, title, 27, SERIF)
        return self.para(L, 101, intro, size=12.6, step=16.7, color=MUTED)+16

    def end(self, bottom):
        if bottom > BOTTOM:
            raise ValueError(f"Content reaches footer on page {self.page}: {bottom:.1f}")
        self.pdf.showPage()


    def section(self, y, title, text, refs):
        self.heading(y+13, title, refs)
        return self.para(L, y+22, text, size=12, step=16.3)+18

    def note(self, y, title, text, refs, tint=ICE, color=SEA):
        height = len(simpleSplit(text, BODY, 11.6, WIDTH-32))*15.8 + 49
        self.box(L, y, WIDTH, height, tint)
        self.box(L, y, 3, height, color)
        self.heading(y+21, title, refs, L+16, WIDTH-32, 12.5, color)
        self.para(L+16, y+29, text, WIDTH-32, 11.6, 15.8)
        return y+height

    def figure(self, y, height, title, refs, fill=PAPER):
        self.box(L, y, WIDTH, height, fill)
        self.heading(y+23, title, refs, L+15, WIDTH-30, 12.4)
        return y+height+18

    def table(self, y, headers, rows, widths, size=11.2, step=14.7, pad=7.4):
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
            self.node(x, y, w, label, (TEAL, BLUE, SEA, COPPER)[i])
            x += w+gap

    def source_pages(self):
        """Keep complete titles and stable IDs in reader order. Measure before placing navigation."""
        pages = [[]]
        y = 109
        for n, s in enumerate(self.data["sources"], 1):
            line = f"{s['author']} ({s['year']}). {s['title'].rstrip('.')}  ·  {s['kind']}  ·  {s['id']}"
            line = line.replace("\u2011", "-").replace("\u2013", "-").replace("\u00ad", "").replace("\u2009", " ")
            h = max(2, len(simpleSplit(line, BODY, 9.9, WIDTH-41))) * 12.1 + 8
            if y+h > BOTTOM:
                pages.append([])
                y = 109
            pages[-1].append((n, line, s["url"], h))
            y += h
        return pages

    def bibliography(self):
        for i, sheet in enumerate(self.register):
            title = f"Sources   /   {sheet[0][0]} to {sheet[-1][0]}"
            self.frame(title, "Complete atlas bibliography", SEA, "Source register" if i == 0 else None)
            self.text(L, 79, title, 23, SERIF)
            self.text(L, 97, "Open the entry for the original. A page number links to its first citation in this guide.", 10.7, BODY, MUTED)
            y = 109
            for n, line, url, h in sheet:
                self.line(L, y-3, R, y-3)
                self.pdf.bookmarkPage(f"ref-{n}", fit="FitH", top=H-y+10)
                self.text(L, y+10, f"[{n}]", 10.5, BOLD, TEAL)
                if n in self.cited:
                    page = self.cited[n]
                    self.text(L, y+23, f"p. {page}", 9.7, BOLD, BLUE)
                    self.link(f"page-{page}", L, y+12, 32, 14)
                self.para(L+41, y, line, WIDTH-41, 9.9, 12.1, BLUE)
                self.link(url, L+41, y-1, WIDTH-41, h-4)
                y += h
            if i == len(self.register)-1 and y < 450:
                self.finder()
                y = 727
            self.end(y)

    def finder(self):
        """Make the final page a usable index when the register leaves room for one."""
        self.box(L, 453, WIDTH, 275, ICE)
        self.text(L+16, 484, "Selected topics and studies", 20, SERIF)
        self.text(L+16, 503, "Open a topic to return to the discussion in the guide.", 11, BODY, MUTED)
        items = [
            ("AMPLIFY-7P", 32), ("Bile duct", 3), ("BRCA and PALB2", 16), ("CA19-9", 29),
            ("CASSANDRA", 20), ("Circulating tumor DNA", 17), ("DIPLOMA", 19),
            ("eNRGy", 25), ("KRAS copy gain", 35), ("Microsatellite instability", 26),
            ("NAPOLI 3", 22), ("PANOVA-3", 21), ("PASS-01", 33), ("POLO", 24),
            ("PREOPANC", 20), ("PRODIGE 24", 19), ("RASolute 302", 27), ("Supportive care", 30),
        ]
        for i, (title, page) in enumerate(items):
            x, y = L+16+(i//9)*259, 532+(i%9)*22
            self.line(x, y-14, x+234, y-14)
            self.text(x, y, title, 11, BOLD, SEA)
            self.text(x+233, y, page, 11, BOLD, BLUE, "right")
            self.link(f"page-{page}", x, y-13, 234, 19)

    def path(self, commands, fill, stroke=None, width=1):
        """A compact vector outline with cubic curves, in page coordinates."""
        p = self.pdf.beginPath()
        p.moveTo(*commands[0])
        for points in commands[1:]:
            if len(points) == 2:
                p.lineTo(*points)
            else:
                p.curveTo(*points)
        if fill is not None:
            p.close()
            self.pdf.setFillColor(fill)
        if stroke:
            self.pdf.setLineWidth(width)
            self.pdf.setStrokeColor(stroke)
        self.pdf.drawPath(p, stroke=bool(stroke), fill=fill is not None)

    def anatomy(self, x, y, scale=1):
        """Anterior schematic showing the two outlets and the C-shaped duodenum."""
        c = self.pdf
        c.saveState()
        c.translate(x, H-y)
        c.scale(scale, -scale)
        c.setLineJoin(1)
        c.setLineCap(1)
        # Spleen, bowel, then an undulating silhouette of the lobulated exocrine pancreas.
        self.path([(409, 44), (436, 23, 467, 32, 461, 64), (459, 87, 440, 109, 426, 118),
                   (399, 132, 385, 101, 397, 87), (411, 73, 391, 63, 409, 44)],
                  HexColor("#bf7662"), COPPER, 1.5)
        self.path([(411, 48), (446, 27, 455, 54, 438, 79),
                   (453, 40, 425, 46, 411, 57)], HexColor("#db9983"))
        intestine = [(111, 49), (73, 39, 31, 54, 32, 104), (22, 205, 64, 210, 116, 207),
                     (168, 200, 201, 169, 215, 211)]
        self.path(intestine, None, HexColor("#6f9797"), 39)
        self.path(intestine, None, HexColor("#d1e5df"), 36)
        self.path(intestine, None, HexColor("#e9f4ed"), 14)
        edge = [(56, 115), (58, 90, 67, 77, 83, 79), (85, 68, 106, 63, 116, 78),
                (138, 68, 154, 91, 175, 82), (179, 72, 201, 73, 208, 74),
                (221, 60, 238, 63, 248, 68), (268, 60, 283, 55, 301, 58),
                (314, 46, 334, 41, 342, 46), (356, 31, 374, 31, 383, 36),
                (392, 27, 409, 44, 405, 54), (407, 68, 389, 74, 382, 78),
                (378, 86, 368, 82, 359, 88), (350, 100, 342, 97, 327, 96),
                (314, 108, 299, 112, 284, 110), (271, 123, 255, 120, 244, 116),
                (223, 125, 208, 132, 193, 124), (168, 130, 149, 111, 140, 138),
                (141, 165, 177, 142, 163, 170), (153, 178, 142, 179, 126, 170),
                (114, 187, 100, 177, 96, 176), (79, 185, 64, 176, 65, 162),
                (49, 150, 57, 123, 56, 115)]
        self.path(edge, HexColor("#f2bf87"), COPPER, 1.55)
        # Curved boundaries separate groups of lobules without implying histological scale.
        for a, b, w, h in [(83, 102, 21, 19), (103, 90, 14, 14), (123, 104, 23, 18),
                           (152, 101, 20, 14), (74, 126, 14, 19), (99, 129, 21, 23),
                           (128, 133, 12, 17), (88, 159, 21, 15), (116, 159, 16, 13),
                           (142, 166, 15, 8), (194, 91, 21, 12), (179, 110, 20, 11),
                           (216, 110, 21, 11), (233, 83, 23, 16), (261, 86, 17, 18),
                           (262, 105, 17, 10), (288, 72, 17, 11), (299, 91, 22, 16),
                           (329, 66, 24, 19), (338, 84, 17, 10), (363, 52, 16, 14),
                           (367, 71, 16, 9), (388, 50, 12, 12)]:
            self.path([(a-w, b), (a-w, b-h*.94, a+w*.63, b-h*1.47, a+w, b),
                       (a+w, b+h, a-w*.82, b+h*1.5, a-w, b)],
                      HexColor("#efac73"), HexColor("#d88d53"), .7)
            self.path([(a-w*.82, b), (a-w*.75, b-h*.9, a+w*.5, b-h*.9, a+w*.76, b-h*.24)],
                      None, HexColor("#facb98"), 2)
        trunk = [(389, 53), (346, 75, 313, 74, 272, 88), (226, 100, 188, 98, 156, 103),
                 (121, 105, 105, 115, 95, 126), (80, 145, 77, 132, 48, 135)]
        for pts in [[(105, 155), (91, 144, 85, 153, 82, 135)], [(142, 159), (130, 148, 127, 128, 103, 118)],
                    [(118, 85), (126, 92, 131, 103, 135, 105)], [(180, 111), (181, 108, 185, 99, 189, 99)],
                    [(227, 76), (231, 88, 237, 89, 241, 95)], [(276, 105), (275, 93, 285, 88, 287, 83)],
                    [(325, 55), (321, 69, 314, 66, 313, 77)], [(338, 86), (336, 77, 345, 72, 344, 71)]]:
            self.path(pts, None, SEA, 2.25)
        self.path(trunk, None, white, 6.9)
        self.path(trunk, None, SEA, 3.6)
        bile = [(81, 16), (79, 49, 72, 77, 77, 98), (81, 130, 71, 130, 48, 135)]
        self.path(bile, None, white, 9)
        self.path(bile, None, TEAL, 5.6)
        self.path([(58, 4), (69, 4, 81, 15, 81, 27), (82, 17, 92, 7, 105, 3)], None, TEAL, 4.2)
        c.setFillColor(INK)
        c.circle(48, 135, 4, stroke=0, fill=1)
        c.restoreState()

    def cover(self):
        self.frame(PAGES[0][1], "Illustrated field guide", SEA)
        self.text(L, 113, "Pancreatic ductal", 47, SERIF)
        self.text(L, 165, "adenocarcinoma", 47, SERIF)
        self.text(L+404, 163, "PDAC", 21, BOLD, TEAL)
        self.text(L, 200, "A guide to the tissue, the evidence and the people behind the numbers", 14, BODY, SEA)
        self.box(L, 232, WIDTH, 297, PAPER)
        self.anatomy(L+14, 255, 1.06)
        self.text(L+17, 510, "Anterior view    /    The head lies inside the curve of the duodenum.", 11.2, BOLD, SEA)
        self.cite("b-anatomy b-vascular", R-14, 510)
        self.text(L, 582, "How to use this guide", 23, SERIF)
        self.para(L, 599, "Read from the organ to the clinic, or start with a question on the next page. "
                  "Worked examples follow a molecular signal through a specimen, an assay and a study. "
                  "Each step can change what a number means.", size=12.6, step=17.5)
        self.line(L, 677, R, 677)
        self.text(L, 700, "Evidence through 22 December 2026", 11.5, BOLD, COPPER)
        self.text(L, 720, "For education only. The comparisons do not provide individual medical advice.", 11.3, BODY, MUTED)
        self.end(728)

    def contents(self):
        self.frame(PAGES[1][1], "Navigation", SEA)
        self.text(L, 89, PAGES[1][1], 27, SERIF)
        self.text(L, 112, "The small number at the left identifies the reader chapter. Select a title to open the page.", 11.5, BODY, MUTED)
        for column, left in enumerate((L, L+272)):
            for j in range(19):
                n = 3 + column*19 + j
                ch, title = PAGES[n-1]
                y = 149 + j*22
                _, _, _, color = next(g for g in GROUPS if g[0] <= n <= g[1])
                self.line(left, y-14.5, left+254, y-14.5)
                self.text(left, y, ch or "•", 10.2, BOLD, color)
                if span(title, 10.55) > 212:
                    raise ValueError(f"Contents line too long: {title}")
                self.text(left+21, y, title, 10.55)
                self.text(left+253, y, n, 10.8, BOLD, BLUE, "right")
                self.link(f"page-{n}", left, y-14, 254, 21)
        self.box(L, 573, WIDTH, 81, ICE)
        self.text(L+14, 594, "Three starting points", 12.7, BOLD, SEA)
        for i, (prompt, route) in enumerate([("Read a biopsy", "6, 17, 38"), ("Evaluate a trial", "21, 27, 36"),
                                             ("Rebuild a denominator", "7, 33, 35")]):
            x = L+14+i*166
            self.text(x, 615, prompt, 11.5, BOLD)
            self.text(x, 634, "Pages", 11.2, BODY, MUTED)
            for j, target in enumerate(route.split(", ")):
                tx = x+41+j*27
                self.text(tx, 634, target, 11.2, BOLD, BLUE)
                self.link("page-"+target, tx-3, 620, 23, 19)
        first = len(PAGES)+1
        self.text(L, 681, f"Complete source register   /   pp. {first}-{self.total}", 13.4, BOLD, BLUE)
        self.link(f"page-{first}", L, 665, 282, 20)
        y = self.para(L, 691, "Bracketed numbers match the offline reader. They lead to the original reports in the "
                      "register. Following an external source requires an internet connection.", size=11.3, step=15.3)
        self.end(y)

    def first_look(self):
        y = self.begin("The head sits beside the small intestine. A mass here can affect bile flow as well as the delivery of digestive enzymes.")
        y0 = y
        y = self.figure(y, 266, "Two ducts converge near one outlet", "b-anatomy b-vascular")
        self.anatomy(L+43, y0+38, .83)
        for x, dy, label, target, side, color in [
            (L+19, 62, "Bile duct", (79, 36), "left", TEAL),
            (L+187, 66, "Main pancreatic duct", (258, 92), "left", SEA),
            (R-23, 62, "Spleen", (435, 58), "right", COPPER),
            (L+14, 241, "Duodenum", (43, 177), "left", SEA),
            (L+148, 241, "Head", (124, 158), "left", COPPER),
            (L+241, 199, "Body", (244, 109), "left", COPPER),
            (R-121, 177, "Tail", (367, 71), "right", COPPER),
        ]:
            self.text(x, y0+dy, label, 11.3, BOLD, color, side)
            tx, ty = L+43+target[0]*.83, y0+38+target[1]*.83
            center = x+span(label, 11.3, BOLD)*(.5 if side == "left" else -.5)
            if label == "Bile duct":
                center = x+span(label, 11.3, BOLD)+6
            start = y0+dy+(5 if ty > y0+dy else -14)
            self.line(center, start, tx, ty, INK, .85)
            self.dot(tx, ty, 2, INK)
        y = self.section(y, "Follow the secretion",
                         "Clusters of acinar cells make digestive enzymes. Ducts add bicarbonate and water and deliver this fluid to the duodenum. Hormones from islets instead enter the blood. A blocked bile duct can cause jaundice. If both ducts widen upstream, the location is informative, but inflammation can also cause obstruction.",
                         "b-anatomy b-p17486053 b-p32335790")
        y = self.section(y, "Read the population label",
                         "The US estimate of 67,530 new pancreatic cancers in 2026 covers more than one tumor type. Most are pancreatic ductal adenocarcinomas (PDAC). The number of deaths in the same year includes people diagnosed in earlier years, so dividing the two totals cannot estimate survival.",
                         "b-seer b-p27267993")
        y = self.note(y, "Who was under surveillance?",
                      "A high-risk surveillance cohort had 10 stage I cancers among 26 people with PDAC, compared with 155 among 1,504 matched cases. Those are fractions of diagnosed cancers. They cannot estimate the yield of screening an unselected population.",
                      "b-p38959011 b-uspstf b-p31672839")
        self.end(y)

    def gland(self, x, y, size, count, atypical=False):
        """Abstraction of polarized cells around a lumen, drawn independently of slide images."""
        c = self.pdf
        self.dot(x, y, size*1.28, SAND if atypical else ICE)
        for i in range(count):
            a = 2*pi*i/count
            r = size*(.73+.15*sin(3*a) if atypical else .73)
            c.saveState()
            c.translate(x+r*cos(a), H-y+r*sin(a))
            c.rotate(a*180/pi+(22*sin(5*a) if atypical else 0))
            c.setFillColor(HexColor("#e4a87e") if atypical else HexColor("#8fc9bc"))
            c.ellipse(-size*.43, -size*.26, size*.43, size*.26, fill=1, stroke=0)
            c.setFillColor(COPPER if atypical else SEA)
            q = size*.1*(1+.7*cos(a*2) if atypical else 1)
            c.ellipse(size*.18-q*1.4, -q, size*.18+q*1.4, q, fill=1, stroke=0)
            c.restoreState()
        self.dot(x, y, size*(.20 if atypical else .31), white)

    def histology(self):
        y = self.begin("A duct-like cell could have started in a duct. A cell that once made digestive enzymes can acquire many of the same features after injury.")
        y0 = y
        y = self.figure(y, 179, "A lineage label follows the descendants in a mouse model", "b-p23201164 b-p20071774")
        centers = (L+87, L+255, L+423)
        for j, (cx, title) in enumerate(zip(centers, ("Acinar origin", "Duct-like state", "Precursor lesion"))):
            self.gland(cx, y0+91, (23, 31, 35)[j], (8, 12, 14)[j], j == 2)
            self.dot(cx+(.65, .56, .45)[j]*(23, 31, 35)[j], y0+92, 4.5, BLUE)
            self.text(cx, y0+151, title, 11, BOLD, INK, "center")
            if j:
                self.arrow(cx-113, y0+91, cx-56, y0+91)
        self.text(L+16, y0+44, "Blue dots stand for an inherited label. Arrows show one possible course.", 10.4, BODY, MUTED)
        y = self.section(y, "Repair can take different paths",
                         "After inflammation, some acinar cells reduce their enzyme-producing program and take on a duct-like form. This is acinar-to-ductal metaplasia. The change can resolve. In mice, an activating Kras mutation favored persistence and precursor formation. Chromatin, the packaging of DNA, can retain signs of previous injury after tissue looks recovered.",
                         "b-p20071774 b-p38056453")
        y = self.section(y, "The model changes the answer",
                         "In one tracing experiment, labeled acinar cells readily produced duct-like lesions. Duct cells were relatively resistant under those conditions. A different model combined altered Kras with loss or mutation of Trp53. Both lineages could then produce cancer. A model’s starting population and genetic background are part of its result.",
                         "b-p23201164 b-p34009137")
        y = self.note(y, "Shared DNA cannot show the direction of travel",
                      "In human tissue, 12 of 19 metaplastic foci near a precursor shared its KRAS mutation. None of 12 isolated foci carried a detectable mutation. A precursor extending into nearby tissue is also compatible with a shared mutation.",
                      "b-p19208745", MINT, TEAL)
        self.end(y)

        y = self.begin("A precursor changes the lining of a duct or cyst. Invasion means that neoplastic cells have grown beyond their original boundary into surrounding tissue.")
        y = self.table(y, ["Lesion", "Location or architecture", "A finding to interpret", "Refs"], [
            ("PanIN", "Pancreatic intraepithelial neoplasia is a microscopic duct lesion.",
             "High grade describes the abnormal lining. Invasive cancer extending back into a duct can mimic it.", "b-p26559377"),
            ("IPMN", "Intraductal papillary mucinous neoplasm involves a main or branch duct.",
             "Mucin and papillary growth can expand the duct. Different regions may contain distinct clones.", "b-p31175866"),
            ("MCN", "Mucinous cystic neoplasm has ovarian-type supporting tissue.",
             "A surgical series required this feature and no main duct connection. Nineteen of 163 contained invasion.", "b-p18362619"),
        ], [70, 192, 212, 52])
        y = self.section(y, "What is one lesion?",
                         "A winding duct may appear several times on slices through the pancreas. Three-dimensional reconstruction of 46 large samples gave an average of 13 PanINs per cubic centimeter. This reconstruction estimates burden. It cannot tell us what fraction of lesions will become invasive.",
                         "b-p38693266")
        y = self.section(y, "Who had a tissue diagnosis?",
                         "A study collected 626 cyst-fluid samples from 595 people. Of 102 people with surgical follow-up, all 56 with IPMN and three of ten with MCN had detectable KRAS or GNAS changes. The meaning of a negative result differed by lesion type. Only the subgroup reaching surgery had this tissue comparison.",
                         "b-p28970292")
        y = self.note(y, "Two findings in the same organ",
                      "Among 61 pairs of IPMN and ductal cancer, 51% appeared related and 18% independent. Some pairs remained unresolved. A common KRAS allele can recur in separate clones.",
                      "b-p29500184")
        self.end(y)

        y = self.begin("An aspirate can show striking individual cells. A core can also show how glands sit in the surrounding tissue. Both kinds of samples can miss a focal process.")
        y0 = y
        y = self.figure(y, 162, "Two patterns to compare in context", "b-p16273946 b-p27267993 b-p32767288")
        for j in range(4):
            self.gland(L+44+j*53, y0+75, 18, 10)
        for dx, dy, radius in [(297, 87, 17), (349, 59, 15), (401, 82, 22), (472, 66, 13), (456, 99, 8)]:
            self.gland(L+dx, y0+dy, radius, 11, True)
        self.line(W/2, y0+36, W/2, y0+146)
        self.text(L+17, y0+122, "Preserved organization", 11.4, BOLD, TEAL)
        self.text(L+17, y0+140, "Evenly spaced, smooth contours", 10.9, BODY, MUTED)
        self.text(W/2+17, y0+122, "Suspicious for invasion", 11.4, BOLD, COPPER)
        self.text(W/2+17, y0+140, "Irregular glands, haphazard spacing", 10.9, BODY, MUTED)
        y = self.section(y, "A scar can resemble cancer",
                         "Chronic pancreatitis can leave small ducts within fibrosis. In PDAC, invasive glands can provoke a fibrous reaction called desmoplasia. Both appearances require context. In type 1 autoimmune pancreatitis, whorled fibrosis, inflamed veins and a particular plasma-cell infiltrate can form a mass. A small core may show only part of the pattern.",
                         "b-p16273946 b-p38184420 b-p27267993")
        y = self.section(y, "Use the rule that was evaluated",
                         "A cell-block study defined abnormal S100P or IMP3 as moderate or strong staining in over 10% of ductal cells. Complete loss of nuclear SMAD4 counted as the third abnormal finding. At least two abnormalities gave about 92% sensitivity and 100% specificity. The latter estimate came from just 30 benign or reactive controls.",
                         "b-p31043302")
        y = self.note(y, "A separate question for sequencing",
                      "A pathologist may see unmistakable invasion in a few glands surrounded by many normal cells. The DNA from those glands may still make up too little of the sample to yield a reliable sequence call. Page 7 works through the arithmetic.",
                      "b-p28810144 b-p32767288", SAND, COPPER)
        self.end(y)

    def structure(self, pdb, x, y, w, h):
        """Project each assembly independently. Fit the protein axis across the frame."""
        d = self.data["coordinates"][pdb]
        chain = [row[-3:] for seg in d["segments"] for row in seg]
        partner = [row[-3:] for seg in d["partner"] for row in seg]
        drug = [row[-3:] for row in d["ligand"]["atoms"]]
        nucleotide = [row[-3:] for row in d["nucleotide"]["atoms"]]

        def center(points):
            return [sum(q)/len(q) for q in zip(*points)]

        def unit(v):
            return [x/sum(y*y for y in v)**.5 for x in v]

        def cross(a, b):
            return [a[i-2]*b[i-1]-a[i-1]*b[i-2] for i in range(3)]

        origin = center(chain)
        ex = unit([u-v for u, v in zip(center(partner or drug), origin)])
        ez = unit(cross(ex, [u-v for u, v in zip(center(nucleotide), origin)]))
        ey = cross(ez, ex)

        def rotated(point):
            return [sum((u-v)*k for u, v, k in zip(point, origin, axis)) for axis in (ex, ey, ez)]

        a, b, _ = zip(*(rotated(p) for p in chain + partner + drug + nucleotide))
        factor = min(w/(max(a)-min(a)), h/(max(b)-min(b)))

        def project(point):
            u, v, depth = rotated(point)
            return (x+w/2+(u-(max(a)+min(a))/2)*factor,
                    y+h/2+(v-(max(b)+min(b))/2)*factor, depth)

        sticks = []
        for key, color in (("segments", TEAL), ("partner", BLUE)):
            for seg in d[key]:
                for p, q in zip(seg, seg[1:]):
                    i, j = project(p[-3:]), project(q[-3:])
                    sticks.append(((i[2]+j[2])/2, i[:2], j[:2], color))
        for _, i, j, color in sorted(sticks):
            self.pdf.setLineCap(0)
            self.line(*i, *j, white, 3.25)
            self.pdf.setLineCap(1)
            self.line(*i, *j, color, 2.05)
        for key, points, color in (("nucleotide", nucleotide, INK), ("ligand", drug, COPPER)):
            atoms = [project(p)[:2] for p in points]
            for size, paint in ((3.5, white), (1.35, color)):
                for i, j in d[key]["bonds"]:
                    self.line(*atoms[i], *atoms[j], paint, size)
            for atom in atoms:
                self.dot(*atom, 1, color)

    def drivers(self):
        y = self.begin("A KRAS report can name an amino acid change, a fraction of reads or the number of altered copies per tumor cell. These quantities answer different questions.")
        y = self.table(y, ["Codon 12", "Change", "New residue", "Reported count", "Refs"], [
            ("GAT", "G12D", "Aspartate", "390 of 949", "b-seq-kras b-p41712870"),
            ("GTT", "G12V", "Valine", "305 of 949", "b-seq-kras b-p41712870"),
            ("CGT", "G12R", "Arginine", "149 of 949", "b-seq-kras b-p41712870"),
            ("TGT", "G12C", "Cysteine", "Separate example", "b-seq-kras b-p26739882"),
        ], [90, 80, 120, 167, 69])
        y = self.section(y, "Name the reference and the denominator",
                         "Codon 12 is GGT in KRAS transcript NM_004985.5. It normally encodes glycine. In a GENIE Biopharma Consortium analysis, 949 of 1,032 eligible people with PDAC had a KRAS mutation. G12D made up about 41% of mutant cases and 38% of all eligible cases. Neither proportion describes the fraction of DNA molecules carrying the mutation.",
                         "b-seq-kras b-p41712870")
        y = self.section(y, "Two routes to a 6% variant fraction",
                         "Imagine 100 diploid cells, each with two copies of the gene. Twelve are tumor cells, each with one mutant copy. Under equal sampling, 12 of 200 copies are mutant. A different sample contains 60 tumor cells, but just one fifth carry the change. That also gives 12 of 200. Low tumor content and a small subclone can look alike.",
                         "e-absolute e-vaf b-p28810144")
        y = self.section(y, "A single residue changes the chemistry",
                         "The G12C substitution introduces a cysteine with a sulfur-containing side chain. That can provide a site for covalent attachment. The adjacent page compares a structure that uses this feature with one that recruits a second protein.",
                         "b-p26739882 m-6oim m-9bg6")
        y = self.note(y, "What if the other allele disappears?",
                      "One mutant copy and no wild-type copy in a pure tumor give a 100% mutant fraction. Doubling that mutant copy leaves the fraction at 100%. To resolve the two situations, ask for local copy number and the identity of the gained or lost copy.",
                      "b-p39753968 b-p29364867", MINT, TEAL)
        self.end(y)

        y = self.begin("A protein structure captures a particular allele, nucleotide and binding partner. The examples below have different chemical contexts and are scaled separately.")
        y0 = y
        y = self.figure(y, 254, "Protein Data Bank structures in two dimensions", "m-6oim m-9bg6 m-cyp")
        for i, (pdb, label, detail) in enumerate([
            ("6OIM", "6OIM   /   G12C and GDP", "Sotorasib   ·   resolution 1.65 Å"),
            ("9BG6", "9BG6   /   G12V and GNP", "Daraxonrasib   ·   resolution 1.66 Å"),
        ]):
            x = L+12+258*i
            self.text(x+120, y0+48, label, 11.7, BOLD, SEA, "center")
            self.structure(pdb, x+8, y0+61, 224, 132)
            self.text(x+120, y0+211, detail, 10.8, BODY, INK, "center")
        self.line(W/2, y0+39, W/2, y0+217)
        for x, label, color in ((L+15, "KRAS", TEAL), (L+108, "Cyclophilin A", BLUE),
                                (L+250, "Nucleotide", INK), (L+382, "Inhibitor", COPPER)):
            self.line(x, y0+234, x+15, y0+234, color, 3)
            self.text(x+22, y0+238, label, 10.7, BOLD, color)
        y = self.section(y, "Two binding mechanisms",
                         "Sotorasib forms a covalent bond to the cysteine at position 12 in the GDP-bound example. The other structure contains GNP, a GTP mimic. Daraxonrasib sits at the interface between KRAS and cyclophilin A. Formation of that three-part complex restricts access by proteins that would carry the signal onward.",
                         "m-p31666701 m-p40056080 c-dar-label")
        m = {r["id"]: r for r in self.data["measurements"]}
        y = self.table(y, ["Structure", "Residue and closest atom", "Inhibitor atom", "Distance", "Refs"], [
            (pdb, f"{r['observed'].title()}12   {r['proteinAtom']}", r["ligandAtom"], f"{r['distance']:.3f} Å", r["refs"][0])
            for pdb in ("6OIM", "9BG6") for r in (m[f"m-{pdb.lower()}-12"],)
        ], [91, 175, 107, 93, 60])
        y = self.note(y, "Read distance in three dimensions",
                      "Distances use the nearest modeled nonhydrogen atoms between residue 12 and the inhibitor. A distance in ångströms describes geometry. It cannot rank binding strength or clinical activity. The lines above trace protein alpha carbons and selected ligand bonds.",
                      "m-6oim m-9bg6")
        self.end(y)

        y = self.begin("An apparently intact DNA sequence can coexist with loss of protein function. The mechanism and the method used to look for it both matter.")
        y = self.table(y, ["Gene", "Normal contribution", "What can complicate the readout?", "Refs"], [
            ("CDKN2A", "Its p16 product restrains the cell cycle through CDK4 and CDK6.",
             "Loss of the gene, a disrupted sequence or silencing can all affect p16.", "b-p11325039 b-p9242437"),
            ("TP53", "The p53 protein can arrest proliferation after stress.",
             "A mutant protein can retain activities absent when the protein is lost.", "b-p20018721 b-p35439056"),
            ("SMAD4", "Carries signals from transforming growth factor beta into the nucleus.",
             "Tumor glands can lose staining even as neighboring cells retain it.", "b-p10623651 b-p26898331"),
            ("ARID1A", "Participates in remodeling the way DNA is packaged.",
             "In mice, loss impaired recovery after injury and changed lesions with mutant Kras.", "b-p30228219"),
        ], [74, 171, 217, 64])
        y = self.section(y, "A coding test can miss silencing",
                         "A study examined 18 pancreatic carcinomas for methylation at the p16 locus. Seven showed hypermethylation. All seven retained the usual coding sequence. Chemical marks near a gene can reduce expression while leaving the instructions that encode the protein unchanged.",
                         "b-p11325039 b-p9242437")
        y = self.section(y, "Name the allele and the model",
                         "In a mouse model with mutant Kras, both loss of p53 and the R172H substitution allowed cells to escape growth arrest. The mutant had additional effects on invasion and spread. Human p53 substitutions have their own residue numbers and can differ in their molecular partners.",
                         "b-p20018721 b-p35439056")
        y = self.note(y, "A control on the same tissue section",
                      "Complete loss of nuclear SMAD4 is more convincing when nearby nonmalignant cells still stain. A retained signal establishes recognition by the antibody. It cannot verify every downstream response.",
                      "b-p10623651 b-p31043302")
        self.end(y)

        y = self.begin("Read the scope and quality of a negative test first. In adequately profiled tumors, the absence of a detected KRAS mutation can bring other growth signals into view.")
        y = self.section(y, "Three meanings of a negative result",
                         "The biopsy may contain too little cancer DNA. The assay may leave a region unexamined. Or a well-covered tumor may lack a detectable mutation there. In a series of 2,483 profiled cancers, 266 were classified as KRAS wild type. Investigators found a range of alternative changes, including alterations of BRAF and receptor signaling.",
                         "b-p34725361 b-p28810144 b-p35302596")
        y = self.table(y, ["Finding", "What to compare", "Why it matters", "Refs"], [
            ("BRAF deletion", "NM_004333.6, c.1457_1471del removes the amino acids NVTAP.",
             "One paper says exon 11. On this transcript the deletion lies in exon 12.", "b-p34476331 b-seq-braf"),
            ("NTRK3 fusion", "DNA can suggest that two genes have become neighbors.",
             "RNA can identify a transcribed junction that preserves the reading frame.", "b-p34583947"),
            ("NRG1 fusion", "The fusion can retain a region that engages HER3.",
             "The partner can change ligand signaling through a HER3 and HER2 pair.", "b-p33824166 b-p35135829"),
        ], [97, 167, 194, 68])
        y = self.section(y, "An exception to a useful pattern",
                         "In 400 people with PDAC, three tumors carried NTRK3 fusions. Two EML4-NTRK3 cancers had no KRAS mutation. A KANK1-NTRK3 cancer had a KRAS mutation in a subpopulation. The same study reported six false positives from DNA predictions alone. An expressed junction adds evidence about what the cell actually makes.",
                         "b-p34583947")
        y = self.note(y, "The smallest denominator",
                      "In another series, all three KRAS wild-type cancers among 47 advanced cases had NRG1 fusions. That observation helps identify a mechanism worth looking for. Three selected tumors cannot establish the frequency in every KRAS wild-type cancer.",
                      "b-p31068372 b-p35302596", SAND, COPPER)
        self.end(y)

    def signaling(self):
        y = self.begin("KRAS carries signals in its GTP-bound state. Following a pathway across time can reveal a second source of signaling after a mutant protein is inhibited.")
        y0 = y
        y = self.figure(y, 174, "Routes to extracellular signal-regulated kinase (ERK)", "b-p28666118 b-p37378556 b-p42095550")
        self.flow(y0+43, ["Active RAS", "RAF", "MEK", "ERK"], [110, 80, 80, 80])
        self.node(L+17, y0+110, 110, "Wild-type RAS", SEA)
        self.node(L+187, y0+110, 135, "SHP2 and SOS1", BLUE)
        self.node(R-139, y0+110, 121, "Receptor input", TEAL)
        self.arrow(R-144, y0+123, L+328, y0+123, MUTED)
        self.arrow(L+181, y0+123, L+134, y0+123, MUTED)
        self.arrow(L+72, y0+104, L+72, y0+75)
        self.text(L+15, y0+158, "Arrows trace signal flow. The lower path can restore input from a different RAS pool.", 10.5, BODY, MUTED)
        y = self.section(y, "Follow the time course",
                         "An experimental KRAS G12D inhibitor reduced an input to the RAF pathway in pancreatic cancer models. Signals through the receptors EGFR and HER2 increased after treatment. A separate study found a route through lipid signaling, the adaptor GAB1, SHP2 and the exchange factor SOS1. Activating wild-type RAS can restore output even when the original mutant remains inhibited.",
                         "b-p37378556 b-p42095550")
        y = self.section(y, "The unit can be a site, a protein or a cell",
                         "Investigators identified 4,666 phosphorylation sites on 2,123 proteins whose modification depended on ERK activity. One protein can carry several sites. An effect that disappears after blocking ERK may also require an intermediate enzyme. A map of dependent sites is therefore broader than a list of direct ERK substrates.",
                         "b-p38843329")
        y = self.note(y, "Another route to a preserved function",
                      "G12R engaged the p110 alpha component of PI3K poorly in biochemical tests. Yet some G12R pancreatic cancer cells could still engulf extracellular fluid and nutrients. PI3K gamma helped sustain that uptake in the tested cells.",
                      "b-p31649109", MINT, TEAL)
        self.end(y)

        y = self.begin("A signal’s effect depends on which proteins are available to receive it, which cell receives it and what resources surround that cell.")
        y = self.section(y, "One transcription factor, two consequences",
                         "In sensitive pancreatic cancer models, transforming growth factor beta (TGF-beta) increased SOX4. With KLF5 as a partner, SOX4 helped maintain a progenitor state. A SMAD4-dependent transition could reduce KLF5. In that context, SOX4 promoted cell death. Measuring SOX4 alone would miss the altered partnership.",
                         "b-p26898331")
        y = self.table(y, ["Signal", "Observation in models", "Limit on the inference", "Refs"], [
            ("WNT", "RNF43 helps remove Frizzled receptors from the cell surface.",
             "Loss can favor WNT responses. Some sequence changes preserve activity.", "b-p23847203 b-p33067269"),
            ("Hippo", "The pathway can hold YAP1 outside the nucleus. Some relapsed mouse tumors gained Yap1 copies.",
             "The escape mechanism depended on the model. Abundance and location are separate readouts.", "b-p30142336 b-p24954535"),
            ("Glutamine", "The GOT1 pathway used glutamine-derived aspartate to help manage oxidative stress.",
             "Nutrient supply in a tumor can differ from the conditions in a dish.", "b-p23535601 b-p25644265"),
        ], [90, 193, 179, 64])
        y = self.section(y, "Recycling inside the cell",
                         "Autophagy moves cellular material toward lysosomes for breakdown. In pancreatic models, inhibiting ERK increased this flow and made cells more sensitive to interruption of the recycling process. A trial that adds an autophagy inhibitor to chemotherapy asks about a different partner.",
                         "b-p30833752 b-p31120501")
        y = self.note(y, "Read the primary endpoint",
                      "In 112 people with advanced disease, adding hydroxychloroquine to gemcitabine and nab-paclitaxel increased response from 21.1% to 38.2%. Survival at 12 months, the primary outcome, was 41% with the addition and 49% without it.",
                      "b-p31120501", SAND, COPPER)
        self.end(y)

        y = self.begin("The stroma includes fibroblasts, immune cells and a matrix of proteins and sugars. Cells in this space can receive competing signals from nearby glands.")
        y0 = y
        y = self.figure(y, 167, "Fibroblast states in organoid and mouse studies", "b-p28232471 b-p30366930")
        for i, (left, center, right, color) in enumerate([
            ("Interleukin 1", "LIF, JAK and STAT", "Inflammatory state", TEAL),
            ("TGF-beta", "Less IL-1 receptor", "Contractile state", BLUE),
        ]):
            dy = y0+43+44*i
            self.node(L+16, dy, 117, left, color)
            self.node(L+172, dy, 147, center, color)
            self.node(L+358, dy, 152, right, color)
            self.arrow(L+139, dy+13, L+166, dy+13, color)
            self.arrow(L+325, dy+13, L+352, dy+13, color)
        self.text(L+16, y0+139, "Interleukin 1 (IL-1) stimulates production of leukemia inhibitory factor (LIF).", 10.9, BODY, MUTED)
        self.text(L+16, y0+154, "JAK enzymes and STAT transcription factors carry a signal into the cell.", 10.9, BODY, MUTED)
        y = self.section(y, "Who is displaying the antigen?",
                         "Some fibroblasts express class II major histocompatibility complex (MHC) proteins without the usual companion signals for stimulating T cells. Cancer cells face a different problem. Class I MHC displays material for recognition by CD8 T cells. In pancreatic models, NBR1 helped send class I MHC to lysosomes for destruction, reducing that display.",
                         "b-p31197017 b-p35523176 b-p32376951")
        y = self.section(y, "A component can have several functions",
                         "Removing a group of matrix-producing cells from a mouse tumor can change its immune environment as well as its architecture. Depleting particular myofibroblasts or removing their type I collagen accelerated disease in separate model systems. The direction of the result cautions against treating all fibrous tissue as a single target.",
                         "b-p24856586 b-p33667385")
        y = self.note(y, "The clinical test in HALO 109-301",
                      "Among 492 analyzed after 494 randomizations, adding a matrix-degrading enzyme increased response from 36% to 47% in hyaluronan-high metastatic disease. Median survival was 11.2 versus 11.5 months. The death hazard ratio was 1.00 (95% confidence interval 0.80 to 1.27).",
                      "b-p32706635", MINT, TEAL)
        self.end(y)

    def ecosystem(self):
        y = self.begin("A bulk RNA measurement averages signals from many cells. A middle value can arise from a mixture of distinct cells or from a shared state within each cell.")
        rows = []
        for r in self.data["expression"]:
            a, b = r["classical"], r["basal"]
            rows.append((r["gene"], str(a), str(b), f"{(a+b)/2:g}", r["refs"][2]))
        y = self.table(y, ["Marker", "Classical cells", "Basal-like cells", "Equal mixture", "Refs"], rows,
                       [96, 123, 129, 120, 58])
        y = self.section(y, "A fictional mixing experiment",
                         "The table uses arbitrary units from the expression lab. The equal mixture averages the two profiles. If half the RNA now comes from a fictional stromal source with zero signal for all four genes, every value in the mixed column falls from 5 to 2.5. Nothing about the original cancer cells changed.",
                         "b-p26343385 b-p36459568")
        y = self.section(y, "Mixed cells versus mixed tumors",
                         "Investigators examined 775,632 tumor cells across 289 resections. Of the 399,224 cells with at least one marker, 14.1% had markers of both programs in the same cell. But 266 of 289 tumors contained at least one such cell. A finding can be uncommon among cells yet widespread among tumors.",
                         "b-p36459568")
        y = self.section(y, "The culture can select a state",
                         "Cells from a biopsy can shift their expression after transfer into an organoid model. A comparison between tissue and culture therefore tests both the original composition and what survived or grew under the new conditions.",
                         "b-p34890551 b-p42632864")
        y = self.note(y, "Prediction requires a treatment comparison",
                      "In COMPASS, 195 people had enough tissue for RNA analysis and 157 had response data. Reported response was 10% among 29 basal-like cases and 33% among 128 classical cases. To show that subtype guides a choice, compare treatment effects across subtypes.",
                      "b-p32156747 b-p40929627 e-interact")
        self.end(y)

        y = self.begin("A tissue map retains position. Sequencing individual nuclei reveals programs in separate cells. Joint analysis requires knowing which samples contributed both kinds of information.")
        y0 = y
        y = self.figure(y, 182, "Three fictional neighborhoods, 36 cells in each", "b-p35902743 b-p36459568")
        for i, (label, r) in enumerate(zip(("Classical", "Squamoid / basaloid", "Treatment-enriched"), self.data["spatial"])):
            x = L+87+174*i
            cells = [TEAL]*r["malignant"] + [COPPER]*r["fibroblast"] + [BLUE]*r["immune"]
            for j, color in enumerate(cells):
                k = (j*13+5) % len(cells)
                self.dot(x-34+(k%6)*13.6, y0+41+(k//6)*13, 4.4, color)
            self.text(x, y0+127, label, 10.8, BOLD, INK, "center")
            self.text(x, y0+143, f"{r['malignant']}   /   {r['fibroblast']}   /   {r['immune']}", 11, BODY, MUTED, "center")
        for x, label, color in ((L+73, "Malignant", TEAL), (L+217, "Fibroblast", COPPER), (L+365, "Immune", BLUE)):
            self.dot(x, y0+163, 4.5, color)
            self.text(x+11, y0+167, label, 10.9, BOLD, color)
        y = self.section(y, "Two groups of eighteen",
                         "Hwang and colleagues retained 224,988 nuclear RNA profiles from 43 primary tumors. Eighteen were untreated and 25 had received treatment before surgery. A spatial analysis covered 21 tumors. Eighteen of those had matching nuclear data. One count of 18 marks treatment history. The other identifies a pairing across assays.",
                         "b-p35902743")
        y = self.section(y, "The choices behind a map",
                         "A region enriched for one cell type can still contain several kinds of cells. In the illustration, each count follows the legend order. Locations and proportions are invented. In a tissue study, nearby immune cells may share a compartment with cancer cells without recognizing or attacking them. Treatment history can also affect which regions are available to sample.",
                         "b-p31932730 b-p35902743")
        y = self.note(y, "What is the independent observation?",
                      "A person contributing 10,000 cells can dominate an average compared with someone contributing 100. For a question about people, preserve the donor and sample structure. One starting point is to summarize each cell population within each person.",
                      "b-p34584091 b-p43186768", MINT, TEAL)
        self.end(y)

    def bars(self, y, title, refs, rows, caption):
        """All bars use a zero baseline and an explicitly labeled percentage scale."""
        h = 101 + 27*len(rows)
        after = self.figure(y, h, title, refs)
        a, b = L+165, R-72
        for tick in (0, 25, 50, 75, 100):
            x = a+(b-a)*tick/100
            self.line(x, y+52, x, y+h-35)
            self.text(x, y+45, f"{tick}%", 9.6, BODY, MUTED, "center")
        for j, (label, v, color) in enumerate(rows):
            t = y+57+j*27
            self.text(L+15, t+11.5, label, 11.1, BOLD, INK)
            self.box(a, t, (b-a)*v/100, 14, color)
            self.text(R-16, t+11.5, f"{v:g}%", 11.2, BOLD, color, "right")
        self.text(L+15, y+h-14, caption, 10.4, BODY, MUTED)
        return after

    def inheritance(self):
        y = self.begin("A germline variant is present in constitutional DNA and can matter to relatives. A change found in a tumor can be inherited or acquired. Origin is only the first question.")
        y0 = y
        y = self.figure(y, 143, "Family history in a surgical series", "c-28767289 c-30457921")
        for i, (n, lines) in enumerate([("854", "Resected PDACs in an apparently sporadic series"),
                                        ("33", "People with a damaging germline variant"),
                                        ("3", "Carriers reporting pancreatic cancer in a relative")]):
            x = L+16+168*i
            self.text(x, y0+66, n, 29, SERIF, (SEA, TEAL, COPPER)[i])
            self.para(x, y0+78, lines, 144, 11.4, 14.8)
            if i:
                self.arrow(x-59, y0+56, x-13, y0+56, MUTED)
        y = self.section(y, "Family history is an imperfect filter",
                         "Only three carriers reported this particular family history. The study sequenced a 32-gene panel in normal tissue from people who had surgery. The fraction 33/854 describes the yield in that selected series. It does not predict the lifetime cancer risk of relatives or the yield in everyone diagnosed with PDAC.",
                         "c-28767289 c-29922827")
        y = self.section(y, "Find the second copy",
                         "BRCA2 and PALB2 help cells repair DNA using a matching template. If a person inherits one impaired gene copy, a tumor can also lose the functioning copy. In a study of 289 resected cancers, 28 people carried pathogenic or likely pathogenic germline variants across several genes. Tumor testing detected a second hit in 12 of 27 successfully examined cancers.",
                         "c-20729832 c-20871616 c-29961768")
        y = self.note(y, "A gene name alone cannot classify a result",
                      "A variant of uncertain significance lacks enough evidence to classify it as harmful or benign. Even a pathogenic variant may leave a functional copy in the tumor. Eligibility for a particular study also depends on which gene, specimen and disease setting the study specified.",
                      "c-25741868 c-29961768 c-31157963")
        self.end(y)

        y = self.begin("A result depends on what the specimen contained and what the assay could capture. Check the material, method and region covered before interpreting an apparent absence.")
        y = self.bars(y, "Circulating tumor DNA detected in plasma", "b-p40511613", [
            ("Stage I or II", 34, BLUE), ("Stage III", 38, SEA), ("Stage IV", 75, TEAL),
        ], "Series of 414 people with PDAC. Each percentage uses its own stage group.")
        y = self.section(y, "A blood sample depends on shedding",
                         "Only a fraction of the DNA circulating in plasma comes from the cancer. In this series, detection also varied with liver involvement. A negative result in localized disease could reflect little tumor DNA in the blood, even if a tissue specimen contains a readily detectable alteration.",
                         "b-p40511613 c-35809752")
        y = self.section(y, "The missing region in a DNA panel",
                         "A fusion can join two genes within long introns, the regions spliced out as RNA matures. In ten pancreatic cancers selected for pathogenic NRG1 fusions, paired testing found all ten by RNA and none by the DNA panel. That panel omitted the NRG1 introns. The selection and the panel design explain why this is a poor estimate of general test sensitivity.",
                         "b-p41390931")
        y = self.note(y, "A mismatch repair variant leaves several questions",
                      "In a selected series of 32 people with Lynch syndrome, 17 pancreatic tumors showed high microsatellite instability, 12 were stable and three were unresolved. Ten of 23 patients with only somatic repair variants also had highly unstable tumors. Tumor instability alone cannot establish an inherited syndrome.",
                      "b-p39235819 b-p29367431", MINT, TEAL)
        self.end(y)

    def surgery(self):
        y = self.begin("Stage describes the extent of disease. Resectability also asks whether an operation can remove it safely, given the vascular anatomy and the patient’s condition.")
        y = self.section(y, "Read the vessel by name",
                         "A contrast-enhanced scan shows how a lesion meets adjacent arteries and veins. The 2017 international consensus includes contact with less than half the circumference of the superior mesenteric artery, without distortion or narrowing, as one borderline pattern. Venous involvement has separate criteria. A report saying only “vessel contact” leaves out the information needed to apply that definition.",
                         "c-24354378 c-29191513 c-41067164")
        y = self.table(y, ["Fictional resection", "Anatomic finding", "Stage group", "Refs"], [
            ("T2 N1 M0", "A 3 cm tumor without major arterial involvement, two positive regional nodes, no distant spread.", "IIB", "c-pdq"),
            ("T2 N2 M0", "Same primary and distant assessment, four regional nodes involved instead of two.", "III", "c-pdq"),
            ("Any T, any N, M1", "Distant metastasis, irrespective of primary tumor size and regional nodes.", "IV", "c-pdq"),
        ], [123, 250, 101, 52])
        y = self.section(y, "Size has exceptions",
                         "In the eighth edition of the American Joint Committee on Cancer system, T describes the primary tumor, N the regional lymph nodes and M distant spread. Involvement of the celiac axis, superior mesenteric artery or common hepatic artery qualifies as T4 regardless of size.",
                         "c-pdq")
        y = self.note(y, "Counting overlap at staging laparoscopy",
                      "Among 1,004 selected patients, 140 had visible spread and 96 had positive cytology. The report counted 180 with either finding. The overlap is 140 + 96 - 180 = 56. These counts cannot establish the yield if everyone underwent laparoscopy.",
                      "c-37026837", SAND, COPPER)
        self.end(y)

        y = self.begin("The operation depends on location. A pancreatic head cancer may require removal of the head and duodenum. A tumor in the body or tail can lead to a distal resection.")
        y = self.section(y, "A margin needs a definition",
                         "A microscopically involved margin can remain after all visible tumor has been removed. In DIPLOMA, the clearance endpoint required at least 1 mm at the transection and posterior margins. Among assessable distal resections, 83 of 114 minimally invasive and 76 of 110 open procedures met this definition.",
                         "c-pdq c-37457332")
        y0 = y
        y = self.figure(y, 138, "DIPLOMA   /   Clearance difference in percentage points", "c-37457332")
        axis = lambda v: L+40+(v+10)*(WIDTH-80)/26
        self.line(axis(-10), y0+81, axis(16), y0+81, MUTED)
        for value in [-10, -7, 0, 5, 10, 16]:
            px = axis(value)
            self.line(px, y0+38 if value in (-7, 0) else y0+78, px, y0+84,
                      COPPER if value == -7 else RULE, 1.3)
            self.text(px, y0+97, value, 10.7, BODY, INK, "center")
        self.line(axis(-6.2), y0+61, axis(13.6), y0+61, SEA, 2)
        for v in (-6.2, 13.6):
            self.line(axis(v), y0+56, axis(v), y0+66, SEA, 1.7)
        self.dot(axis(3.7), y0+61, 4.8, TEAL)
        self.text(axis(3.7), y0+47, "+3.7", 11, BOLD, TEAL, "center")
        self.text(L+16, y0+122, "Minimally invasive minus open. The 90% interval (-6.2 to 13.6) clears the -7 point limit.", 10.7, BODY, MUTED)
        y = self.section(y, "What the interval establishes",
                         "The lower bound exceeded the prespecified noninferiority limit. This result concerns a margin endpoint in people with evaluable pathology. The later survival hazard ratio was 1.02 with a 95% confidence interval of 0.72 to 1.44. There is still uncertainty about survival.",
                         "c-37457332 c-41060640")
        y = self.section(y, "The chemotherapy comparison also changed",
                         "ESPAC-4 studied a different question after complete visible resection. Among 732 people in the updated comparison, median survival was 31.6 months with gemcitabine plus capecitabine and 28.4 months with gemcitabine alone (death hazard ratio 0.83, 95% confidence interval 0.71 to 0.98).",
                         "c-28129987 c-39637340")
        y = self.note(y, "Adjuvant therapy starts after recovery",
                      "PRODIGE 24 randomized 493 people with good function after resection. Five-year survival was 43.2% with modified FOLFIRINOX versus 31.4% with gemcitabine. The death hazard ratio was 0.68 (95% confidence interval 0.54 to 0.85). Earlier analyses recorded grade 3 or 4 adverse events in 75.9% versus 52.9%.",
                      "c-30575490 c-36048453")
        self.end(y)

        y = self.begin("A trial that begins before surgery can include people who never reach an operation. Restricting the analysis to those who undergo resection can change the comparison.")
        y = self.section(y, "Where does each group start?",
                         "PREOPANC compared a preoperative chemoradiation strategy with surgery first in 246 eligible patients. The first survival comparison was uncertain. After a median follow-up of 59 months, the hazard ratio for death was 0.73 (95% confidence interval 0.56 to 0.96). Median survival differed by 1.4 months, but five-year estimates were 20.5% versus 6.5%.",
                         "c-32105518 c-35084987")
        y = self.table(y, ["Study", "Comparison and analysis set", "Survival finding", "Refs"], [
            ("PREOPANC-2", "Both groups started before surgery. FOLFIRINOX versus a chemoradiation strategy, 369 analyzed.",
             "Median 21.9 vs 21.3 months. Death hazard ratio 0.88 (95% CI 0.69 to 1.13).", "c-40945523"),
            ("NORPACT-1", "FOLFIRINOX before surgery versus surgery first in 140 resectable head cancers.",
             "At 18 months, 60% vs 73% alive. Only 61 of 77 assigned preoperative therapy received it.", "c-38237621"),
            ("Prep-02 / JSAP05", "Gemcitabine and S-1 before surgery versus surgery first in Japan. Analyzed 361 of 364.",
             "Median 37.0 vs 26.6 months. Death hazard ratio 0.73 (95% CI 0.56 to 0.95).", "c-40235447"),
        ], [108, 195, 170, 53])
        y = self.section(y, "Adding treatment and moving treatment",
                         "Both arms in Prep-02 planned postoperative S-1. The trial added preoperative treatment. A design that moves a portion of a fixed course to the preoperative period addresses timing at a different total exposure.",
                         "c-umin000009634 c-40235447 c-37550634")
        y = self.note(y, "A second allocation changes the population",
                      "CASSANDRA first compared drug combinations in 260 people. The timing comparison included 165 able to continue after initial therapy. Its event-free survival hazard ratio was 0.98 (95% CI 0.68 to 1.41). CI means confidence interval.",
                      "c-41275879 c-42733563", SAND, COPPER)
        self.end(y)

        y = self.begin("Local progression, distant spread, survival and the burden of wearing a device can move differently. The control group determines which effect a trial can isolate.")
        y = self.section(y, "Radiation after initial chemotherapy",
                         "In LAP07, local progression occurred in 32% after chemoradiation and 46% after continuing chemotherapy. Median survival was 15.2 versus 16.5 months, without a clear difference. The comparison started after initial treatment selected people whose disease remained controlled.",
                         "c-27139057")
        y = self.section(y, "An electric field is a different intervention",
                         "PANOVA-3 randomized 571 previously untreated people with locally advanced unresectable pancreatic adenocarcinoma. Both groups received gemcitabine and albumin-bound paclitaxel. One also wore abdominal arrays delivering alternating electric fields intended to disrupt cell division. There was no sham device.",
                         "c-40448572 c-pax")
        y = self.table(y, ["Outcome", "Fields plus drugs vs drugs", "Hazard ratio (95% CI)", "Refs"], [
            ("Overall survival", "16.2 vs 14.2 months", "0.82 (0.68 to 0.99)", "c-40448572"),
            ("Progression or death", "10.6 vs 9.3 months", "0.85 (0.68 to 1.05)", "c-40448572"),
            ("Persistent global health decline or death", "7.1 vs 5.7 months", "0.77 (0.61 to 0.97)", "c-43024239"),
        ], [155, 167, 152, 52])
        y = self.section(y, "When did global health deteriorate?",
                         "The table gives medians for 285 versus 286 assigned. The global health endpoint counted a fall of at least 10 questionnaire points without a subsequent recovery of 10 points, or death. The open design can affect reporting. A stable group average can hide deterioration in individuals.",
                         "c-43024239 c-pax")
        y = self.note(y, "Device burden and regulatory scope",
                      "Among 274 treated with fields, 76.3% had device-related skin toxicity and 23 stopped device use after device-related events. The 11 February 2026 US approval covers adults with locally advanced pancreatic cancer receiving this drug pair. The public announcement followed a day later.",
                      "c-pax c-pax-announcement c-43024239")
        self.end(y)

    def therapy(self):
        y = self.begin("Three randomized trials in metastatic disease show what can be learned from a shared control drug and what requires a direct comparison.")
        y = self.section(y, "Unpack each combination",
                         "FOLFIRINOX contains folinic acid, fluorouracil, irinotecan and oxaliplatin. NALIRIFOX uses a liposomal form of irinotecan. Each regimen has its own schedule and supporting trials. The doublet GnP contains gemcitabine and albumin-bound paclitaxel. The latter interferes with microtubules that help dividing cells separate their chromosomes.",
                         "c-21561347 c-37708904 c-nab-label")
        y = self.table(y, ["Trial and size", "First arm vs control", "Overall survival", "Refs"], [
            ("PRODIGE 4\n342 assigned", "FOLFIRINOX vs gemcitabine",
             "11.1 vs 6.8 months\nHR 0.57 (0.45 to 0.73)", "c-21561347"),
            ("MPACT\n861 assigned", "GnP vs gemcitabine",
             "8.5 vs 6.7 months\nHR 0.72 (0.62 to 0.83)", "c-24131140"),
            ("NAPOLI 3\n770 assigned", "NALIRIFOX vs GnP",
             "11.1 vs 9.2 months\nHR 0.83 (0.70 to 0.99)", "c-37708904"),
        ], [125, 168, 180, 53])
        y = self.section(y, "What a hazard ratio compares",
                         "The table pairs median survival with a hazard ratio (HR) for death and a 95% confidence interval. The HR compares death rates over follow-up among those still at risk. It cannot tell us the number of months any person gained. The two 11.1-month medians come from different trials with different control groups and entry criteria.",
                         "e-haz c-21561347 c-37708904")
        y = self.note(y, "Two summaries of NAPOLI 3",
                      "The publication reports a death HR of 0.83. The US Food and Drug Administration (FDA) notice reports 0.84 (95% CI 0.71 to 0.99). Both summarize the same trial. It did not directly compare NALIRIFOX with conventional FOLFIRINOX.",
                      "c-37708904 c-irino-first", SAND, COPPER)
        self.end(y)

        y = self.begin("A regimen’s role depends on what came before it. The people who answer a questionnaire, receive another line or enter a new comparison can differ from those first randomized.")
        y = self.section(y, "Track people across outcomes",
                         "In NAPOLI 3, 383 and 387 people were assigned to NALIRIFOX or gemcitabine plus nab-paclitaxel. Grade 3 or worse events occurred in 322 of 370 and 326 of 379 treated. Only 245 and 232 completed baseline and follow-up questionnaires. The hazard ratio for definitive deterioration in global health was 0.74 (95% CI 0.53 to 1.04). People who stop answering can differ from those who remain.",
                         "c-37708904 c-40763412")
        y = self.section(y, "Use controls from the same time period",
                         "NAPOLI-1 enrolled 417 after gemcitabine-based therapy. A protocol amendment added liposomal irinotecan with fluorouracil and folinic acid. The concurrent comparison involved 117 assigned that combination and 119 assigned fluorouracil with folinic acid. Median survival was 6.1 versus 4.2 months. The publication reported a death HR of 0.67 (95% CI 0.49 to 0.92).",
                         "c-26615328 c-irino-label")
        y = self.table(y, ["Oxaliplatin trial", "Population and schedule", "Reported comparison", "Refs"], [
            ("CONKO-003", "160 analyzed after gemcitabine. Oxaliplatin added on the OFF schedule.",
             "Median survival 5.9 vs 3.3 months. Death HR 0.66 (95% CI 0.48 to 0.91).", "c-24982456"),
            ("PANCREOX", "108 assigned after gemcitabine-based therapy. Modified FOLFOX6 schedule.",
             "Median progression-free survival 3.1 vs 2.9 months. Median survival 6.1 vs 9.9 months.", "c-27621395"),
        ], [110, 175, 189, 52])
        y = self.note(y, "What changed between the studies?",
                      "Both controls used fluorouracil and folinic acid. Schedules differed. In PANCREOX, grade 3 or 4 events were more frequent with oxaliplatin, 63% versus 11%. More people on the control arm received treatment after progression.",
                      "c-24982456 c-27621395")
        self.end(y)

        y = self.begin("POLO studied maintenance after control of metastatic pancreatic adenocarcinoma on platinum. Randomization started a new clock after a selected group reached that point.")
        y0 = y
        y = self.figure(y, 136, "From screening to the POLO comparison", "c-31157963 c-ola-label")
        self.flow(y0+42, ["3,315 screened", "247 germline BRCA carriers", "154 randomized"], [119, 183, 124])
        self.para(L+17, y0+82, "Randomization required at least 16 weeks of first-line platinum without progression. "
                  "The study assigned 92 people to olaparib and 62 to placebo.", WIDTH-35, 11.5, 15.1)
        y = self.section(y, "Why the DNA repair context matters",
                         "Olaparib inhibits poly(ADP-ribose) polymerase, or PARP, and can trap protein on DNA. Defective repair using a homologous DNA template can make unresolved damage especially consequential. The trial required a qualifying inherited BRCA1 or BRCA2 variant. A tumor-only sequence change does not establish that origin.",
                         "c-ola-label c-20871616 c-31157963")
        y = self.table(y, ["Outcome and date", "Olaparib vs placebo", "HR (95% CI)", "Refs"], [
            ("Progression or death\n15 January 2019", "7.4 vs 3.8 months", "0.53 (0.35 to 0.82)", "c-31157963"),
            ("Death from any cause\n21 July 2020", "19.0 vs 19.2 months", "0.83 (0.56 to 1.22)", "c-35834777"),
        ], [177, 159, 138, 52])
        y = self.section(y, "Different events, different conclusions",
                         "The medians show a delay in progression or death by central review. Overall survival remained uncertain. Placebo cannot answer the question of continued chemotherapy. Grade 3 or worse events occurred in 40% versus 23% at the initial analysis.",
                         "c-31157963 c-35834777")
        y = self.note(y, "A restricted US indication",
                      "US approval in 2019 specified a deleterious or suspected deleterious germline BRCA variant, an approved companion test and this platinum history. A PALB2 subset in a rucaparib study cannot extend those criteria.",
                      "c-ola-letter c-ola-label c-33970687", MINT, TEAL)
        self.end(y)

    def subsets(self):
        y = self.begin("A fusion involving NRG1 can drive signaling through the receptor pair HER3 and HER2. Zenocutuzumab binds both receptors. Counting responses requires an assessor and a population.")
        y = self.section(y, "Reconstruct the eNRGy cohort",
                         "The published study included 204 treated people with several types of cancer. Of 158 in the measurable primary analysis, 36 had pancreatic ductal adenocarcinoma. All 36 had KRAS wild-type tumors, and 35 had prior systemic treatment. This was a single-arm study selected for the NRG1 fusion.",
                         "c-39908431 b-p33824166 c-zen-label")
        y = self.table(y, ["Response assessment", "Pancreatic group", "Rate (95% CI)", "Refs"], [
            ("Investigators, article", "15 of 36", "42% (25% to 59%)", "c-39908431"),
            ("Independent, article", "16 of 36", "44% (28% to 62%)", "c-39908431"),
            ("Independent, FDA set", "30 evaluated", "40% (23% to 59%)", "c-zen-label"),
        ], [177, 145, 152, 52])
        y = self.section(y, "The FDA set has a different boundary",
                         "Table 11 of the May 2026 US label gives the result for 30 people. Section 14.2 reports zero to five prior systemic therapies, with a median of two. In this set 27 had RNA-based detection, possibly with DNA testing, and three had DNA-based detection. The December 2024 accelerated approval covers adults with NRG1 fusion-positive advanced, unresectable or metastatic pancreatic adenocarcinoma progressing on or after prior systemic treatment.",
                         "c-zen-action c-zen-label")
        y = self.note(y, "Other targets require other evidence",
                      "The July 2026 selpercatinib label reports nine responses in 18 pancreatic adenocarcinomas with RET fusions (50%, 95% CI 26% to 74%). A pancreatic neuroendocrine tumor appears separately. The tumor-agnostic trastuzumab deruxtecan criterion instead requires HER2 protein staining scored 3+ by immunohistochemistry.",
                      "c-ret-label c-ret-action c-her2-action")
        self.end(y)

        y = self.begin("Mismatch repair, microsatellite instability and tumor mutational burden are related, but a test for one cannot automatically substitute for a test for another.")
        y = self.table(y, ["Measure", "What the assay asks", "Interpretive caution", "Refs"], [
            ("Mismatch repair", "Are repair proteins retained in the tumor cells?",
             "A lost stain needs internal controls. A germline conclusion needs separate evidence.", "b-p29367431"),
            ("Microsatellite instability", "Have repeated DNA segments changed length?",
             "High instability can arise with inherited or acquired repair defects.", "b-p39235819"),
            ("Mutational burden", "How many mutations are counted per megabase of DNA assessed?",
             "A cutoff on one platform does not validate every panel or sample type.", "c-pembro-label"),
        ], [120, 162, 192, 52])
        y = self.section(y, "Attach the criterion to the tissue",
                         "The US pembrolizumab label specifies tumor specimens for these indications across tumor types. In KEYNOTE-158 cohort K, 104 tumors meeting a local repair or instability criterion had central microsatellite testing. Fifty-nine had high instability on the central platform. The fraction 59/104 compares different criteria and cannot measure universal assay sensitivity.",
                         "c-pembro-label b-p39235819")
        y = self.section(y, "Count outcomes in the selected organ",
                         "In the original KEYNOTE-158 noncolorectal analysis, four of 22 pancreatic cancers responded (18%, 95% CI 5% to 40%). The estimate of 34.3% across 233 participants described a broader group. This comparison concerns high microsatellite instability or deficient repair.",
                         "c-31682550 c-pembro-label")
        y = self.note(y, "A threshold changed on 16 October 2026",
                      "The US mutational burden indication moved from 10 to at least 13 mutations per megabase. Efficacy at 10 to below 13 remained unconfirmed. It requires an authorized test, unresectable or metastatic disease, progression after prior therapy and no satisfactory alternative. The mismatch repair indication is separate.",
                      "c-tmb-action c-tmb-correction c-pembro-label", SAND, COPPER)
        self.end(y)

    def ras(self):
        y = self.begin("RASolute 302 compared daraxonrasib with physician-selected chemotherapy in metastatic pancreatic adenocarcinoma after progression on one prior systemic line.")
        y = self.section(y, "Two primary endpoints in a nested group",
                         "Of 500 randomized participants, 459 had a RAS mutation at codon 12. The primary tests were overall survival and progression-free survival in that G12 group. The same endpoints in all 500 were key secondary comparisons. Central reviewers assessed progression without knowing treatment assignment.",
                         "c-42223072 c-dar-label c-ras-asco")
        y0 = y
        y = self.figure(y, 212, "10 February 2026   /   Daraxonrasib versus chemotherapy", "c-dar-label c-ras-asco")
        self.text(L+15, y0+44, "Group and event", 10.6, BOLD, MUTED)
        self.text(R-16, y0+44, "HR (95% CI)", 10.6, BOLD, MUTED, "right")
        axis = lambda v: L+194+198*log(v/.25)/log(4)
        for tick in (.25, .50, 1.0):
            self.line(axis(tick), y0+52, axis(tick), y0+161, MUTED if tick == 1 else RULE)
            self.text(axis(tick), y0+175, f"{tick:.2f}", 10.3, BODY, MUTED, "center")
        for j, (label, hr, lo, hi) in enumerate([
            ("G12   /   Death", .40, .30, .54), ("G12   /   Progression or death", .45, .34, .59),
            ("All   /   Death", .40, .30, .53), ("All   /   Progression or death", .49, .38, .64),
        ]):
            dy = y0+65+j*26+(8 if j >= 2 else 0)
            color = TEAL if j < 2 else BLUE
            self.text(L+15, dy+3, label, 10.85, BOLD, color)
            self.line(axis(lo), dy, axis(hi), dy, color, 2.1)
            for v in (lo, hi):
                self.line(axis(v), dy-4, axis(v), dy+4, color, 1.5)
            self.dot(axis(hr), dy, 4.5, color)
            self.text(R-16, dy+3, f"{hr:.2f} ({lo:.2f} to {hi:.2f})", 10.8, BODY, INK, "right")
        self.text(L+15, y0+197, "Logarithmic HR scale. Values below 1 favor daraxonrasib. Rows share participants.", 10.7, BODY, MUTED)
        y = self.table(y, ["Group", "Assigned", "Median survival", "Progression-free median", "Refs"], [
            ("G12", "228 vs 231", "13.2 vs 6.6 months", "7.3 vs 3.5 months", "c-42223072"),
            ("All", "248 vs 252", "13.2 vs 6.7 months", "7.2 vs 3.6 months", "c-dar-label"),
        ], [54, 88, 134, 196, 54])
        y = self.note(y, "The safety group starts with treatment",
                      "Of those assigned, 241 and 214 started treatment. Events of grade 3 or higher occurred in 61.8% and 69.6% of treated participants, regardless of attribution. Events attributed to treatment led to discontinuation in 1.2% and 11.2%, respectively.",
                      "c-42223072 c-ras-asco c-dar-label", MINT, TEAL)
        self.end(y)

        y = self.begin("A second look at the same participants can change the event count and the estimate. A regulatory indication can also cover people who did not enter the pivotal trial.")
        y = self.table(y, ["Cutoff in 2026", "Deaths observed", "Median survival and death HR", "Refs"], [
            ("10 February\nKey secondary", "79/248 vs 141/252", "13.2 vs 6.7 months\n0.40 (95% CI 0.30 to 0.53)", "c-dar-label"),
            ("15 June\nExploratory", "124/248 vs 169/252", "12.4 vs 6.7 months\n0.49 (95% CI 0.39 to 0.62)", "c-ras-eu"),
        ], [120, 143, 208, 55])
        y = self.section(y, "Keep the two cutoffs together",
                         "The full population comparison had 220 deaths at the first cutoff and 293 at the second. The June figures agree in European product information Table 4 and assessment report Table 53. Some bounds in the report’s summary on pages 143 and 195 differ. Page 195 also gives a different event total and control median. The table above uses the concordant tables.",
                         "c-ras-eu c-ras-ema")
        y = self.section(y, "A change in the response denominator",
                         "Central review found measurable baseline disease in 237 of 248 assigned daraxonrasib and 241 of 252 assigned chemotherapy. In those groups 75 and 27 responded, or 31.6% and 11.2%. US label Table 6 reports 30% and 11% over all randomized participants. Both use the February cutoff.",
                         "c-ras-ema c-ras-eu c-dar-label")
        y = self.section(y, "New protocols ask about other populations",
                         "RASolute 303 studies first-line treatment in metastatic disease. RASolute 304 studies people after resection. RASolute 305 and 309 test distinct zoldonrasib combinations. None of these registry designs supplies a result for the additional populations.",
                         "c-nct07491445 c-nct07252232 c-nct07621718 c-nct07805954")
        y = self.note(y, "US approval on 26 August 2026",
                      "The indication covers adults with metastatic pancreatic adenocarcinoma after at least one prior systemic therapy or those who are not candidates for multiagent systemic therapy. A RAS mutation is not required. No randomized estimate was obtained in untreated people unable to receive multiagent therapy. Few participants lacked a detected RAS mutation.",
                      "c-dar-action c-dar-label c-42223072", SAND, COPPER)
        self.end(y)

    def monitoring(self):
        y = self.begin("The accuracy of a marker, the timing of a signal and the benefit of acting on that signal are three different questions.")
        y = self.section(y, "Interpret a marker in context",
                         "Carbohydrate antigen 19-9 (CA19-9) can rise with bile duct obstruction. In one study, 61% of 41 benign obstructions exceeded 37 U/mL. Some people produce very little marker. In a selected postoperative study, 208 of 271 had recurrence. The study’s 2.6-fold rise rule had 58% sensitivity. Its 95% positive predictive value depends on the high event rate in that cohort.",
                         "c-19375064 c-30131287 c-37389896")
        y = self.table(y, ["Serial KRAS plasma test", "Recurrence", "No recurrence", "People", "Refs"], [
            ("Detected at least once", "27", "2", "29", "c-31142500"),
            ("Never detected", "3", "14", "17", "c-31142500"),
            ("Total followed", "30", "16", "46", "c-31142500"),
        ], [180, 106, 114, 74, 52])
        y = self.section(y, "A person can contribute many samples",
                         "The table describes 277 blood draws from 46 people, with median follow-up of 15 months. Sensitivity was 27/30 or 90% (95% CI 74% to 98%). Specificity was 14/16 or 88% (62% to 98%). Detection preceded imaging in 22 of the 27 detected recurrences. Repeated testing and one postoperative sample have different performance.",
                         "c-31142500 c-43081694")
        y = self.section(y, "A fixed time point changes the eligible set",
                         "A 2026 study enrolled 61 people and built 50 tumor-informed assays. Its main comparison used 43 resected participants with results four to six weeks after surgery, before postoperative therapy. Persistent positivity requires additional samples and was an exploratory analysis.",
                         "c-43081694")
        y = self.note(y, "A fictional lead-time example",
                      "Detection in month seven and death in month eighteen gives eleven months from detection. If imaging first detects the same cancer in month ten, the interval is eight months. Survival from surgery stays at eighteen months. RADAR-PANC uses survival from surgery to compare surveillance policies. Its protocol provides no estimate of benefit.",
                      "c-lead-time c-38902836 c-nct04875325")
        self.end(y)

        y = self.begin("Eating, glucose control, pain and the ability to live independently are outcomes in their own right. A scan cannot measure all of them.")
        y = self.section(y, "Food can arrive without enough digestive enzymes",
                         "A blocked pancreatic duct can reduce enzyme delivery. Surgery may remove functioning tissue or alter mixing with a meal. Weight loss, oily stools and nutritional deficiencies can follow. After surgery for several indications, a trial of enzyme replacement in 304 people found no clear weight difference by assignment. The 164 who completed the protocol gave a different result. Completion selects people after randomization.",
                         "c-39639485 c-31520730")
        y = self.table(y, ["Question", "What the comparison showed", "What remains open", "Refs"], [
            ("Glucose control", "Across 22 studies with 1,121 people, 16% developed diabetes after pancreaticoduodenectomy (95% CI 12% to 20%).",
             "The operations had different indications. This is a pooled surgical estimate.", "c-29779868"),
            ("Pain relief", "Among 100 people with unresectable disease, 14% vs 40% reported pain of at least 5/10 over six weeks after a nerve block vs sham.",
             "Both groups could receive opioids. Opioid use did not clearly differ.", "c-14996778"),
            ("Venous clots", "With enoxaparin vs observation, 2/160 vs 15/152 had symptomatic clots in three months of chemotherapy.",
             "Major bleeding in 7/160 vs 5/152. The estimate is imprecise.", "c-25987694"),
        ], [109, 201, 164, 52])
        y = self.note(y, "Which outcome did the study prioritize?",
                      "A trial of 207 outpatients found less decline in quality of life with systematic early palliative care than with access on request. A separate pilot of community health worker visits enrolled 60 patients and 59 caregivers. Distress and caregiver preparedness improved. The primary symptom estimate remained uncertain at 5.79 points (95% CI -0.65 to 12.21).",
                      "c-27472648 c-43188849", MINT, TEAL)
        self.end(y)

    def evolution(self):
        y = self.begin("Shared mutations can connect distant lesions. Their order of detection cannot establish the dates on which cells left the primary tumor.")
        y0 = y
        y = self.figure(y, 215, "A possible history   /   Fictional lineage lab", "e-yach e-notta e-forest")
        self.node(L+16, y0+45, 124, "Duct lesion", SEA)
        self.node(L+185, y0+45, 137, "Invasive core", SEA)
        self.node(L+380, y0+45, 130, "Liver, month 9", COPPER)
        self.node(L+185, y0+126, 137, "Lung, month 11", BLUE)
        self.node(L+380, y0+126, 130, "Liver, month 16", COPPER)
        self.arrow(L+145, y0+58, L+179, y0+58)
        self.arrow(L+329, y0+58, L+374, y0+58)
        self.arrow(L+254, y0+96, L+254, y0+120)
        self.arrow(L+445, y0+96, L+445, y0+120)
        for x, dy, label in [(78, 87, "G12D and marker A"), (253, 87, "TP53 and CDKN2A"),
                             (445, 87, "Branch marker B"), (253, 168, "Branch marker C"),
                             (445, 168, "B plus KRAS gain")]:
            self.text(L+x, y0+dy, label, 10.4, BODY, MUTED, "center")
        self.para(L+17, y0+111, "Labels show selected findings. Arrows are a hypothesis about ancestry.", 138, 10.6, 13)
        self.text(L+16, y0+198, "Separate month 16 blood draw    /    Both B and C detected, origin unresolved", 11.2, BOLD, SEA)
        y = self.section(y, "One sample can hide two branches",
                         "The fictional liver and lung samples share early findings but carry different branch markers. Both markers later appear in the same plasma tube. DNA from several lesions can enter the circulation. The mixed plasma result cannot establish that one cell carries both markers or locate the lesion that shed each molecule.",
                         "e-mak b-p40511613 e-vaf")
        y = self.section(y, "An event can precede its first detection",
                         "A rare clone carrying extra mutant KRAS copies may be absent from an earlier biopsy. Detecting the gain later cannot prove it arose during treatment. Complex rearrangements can also change several genes together, making a single stepwise order difficult to reconstruct.",
                         "e-notta e-forest b-p39753968")
        y = self.note(y, "What was observed in a clinical cohort?",
                      "Among 44 previously treated people with paired plasma samples in an early daraxonrasib trial, 26 had emerging RAS-network alterations and 16 had mutant KRAS amplification. Categories could overlap. These paired samples came from a selected subgroup.",
                      "b-p42581230")
        self.end(y)

        y = self.begin("An immune response can show that a treatment engaged its target. A trial still has to establish whether recurrence, symptoms or survival changed.")
        y = self.section(y, "Recognition depends on context",
                         "A T cell receptor recognizes a fragment of a protein presented by a compatible human leukocyte antigen molecule. The T cell must also reach the target. In a small study of recurrent pancreatic cancer targeting KRAS G12V, one of five participants had a complete response lasting 5.5 months. There was no comparison arm.",
                         "e-case c-41814655 b-p35902743")
        y = self.section(y, "An immune responder group forms after treatment",
                         "Eight of 16 people receiving an individualized vaccine after surgery had a measured vaccine-induced T cell response. The study also included atezolizumab, and 15 of 16 received chemotherapy. Persistence of expanded T cell clones is evidence about immune durability. A survival comparison between immune responders and others would lack random assignment to response.",
                         "c-37165196 c-39972124")
        y = self.table(y, ["AMPLIFY-7P", "What was measured", "Result", "Refs"], [
            ("Randomized", "Disease-free survival with camupepimut vs observation, 96 vs 48 assigned.",
             "42 vs 26 events. Median 23.8 vs 21.2 months. HR 0.85, P = 0.5329.", "c-42919966"),
            ("Post hoc", "A model adjusted for baseline factors after examination of the data.",
             "Adjusted HR 0.47, P = 0.0086. A different analysis of the same trial.", "c-42919966"),
        ], [107, 177, 191, 51])
        y = self.note(y, "Retain the original decision",
                      "AMPLIFY-7P enrolled 144 people with stage I to III KRAS-mutated pancreatic cancer without recurrence after standard treatment. At the 20 April 2026 cutoff the prespecified primary test did not meet its goal. Adjusted analyses and favorable subgroups can inform a future trial. They do not overturn that result.",
                      "c-42919966 e-interact", SAND, COPPER)
        self.end(y)

    def cohort(self):
        y = self.begin("A cohort can begin with diagnosis, a successful resection, assignment to treatment or tissue available for a particular assay. The choice changes which questions it can answer.")
        y = self.table(y, ["Collection", "Who entered?", "What can be counted?", "Refs"], [
            ("Memorial Sloan Kettering (MSK)", "2,336 people across disease stages. One profiled tumor from each.",
             "Sequence calls, study groups and selected copy states. Each measure has a distinct rule.", "b-p39753968 g-msk-hub"),
            ("The Cancer Genome Atlas", "150 resected primary ductal adenocarcinomas.",
             "Complementary assays found KRAS mutations in 140. Five carried several KRAS mutations.", "b-p28810144"),
            ("PASS-01", "160 randomized for newly diagnosed metastatic disease. 140 started treatment.",
             "Reported RNA yield was 74%. Exact counts cannot be recovered from a rounded percentage.", "b-p40929627"),
            ("Hwang et al.", "48 people in a study of resected primary tumors.",
             "43 contributed nuclear profiles. Of 21 spatial tumors, 18 had matching nuclear data.", "b-p35902743"),
        ], [109, 165, 186, 66])
        y = self.section(y, "A specimen site and a disease stage are different fields",
                         "In the MSK snapshot, 1,424 tumors came from primary sites and 912 from metastases. Stage at diagnosis divided the same 2,336 people into 731 with resectable disease, 581 with borderline resectable or locally advanced disease and 1,024 with metastatic disease. Adding the two partitions would count everyone twice.",
                         "g-msk-hub b-p39753968")
        y = self.note(y, "A study-specific purity threshold",
                      "The Cancer Genome Atlas split its series at an estimated tumor fraction of 33%. CDKN2A alterations were reported in 42 of 76 higher-purity tumors and 23 of 74 lower-purity tumors. Lower sensitivity could contribute. The split does not define a general threshold for calling a clinical test adequate.",
                      "b-p28810144")
        self.end(y)

        y = self.begin("Start with the fixed public MSK release, one tumor per person. A gene call, a single variant label and a study-defined oncogenic group count different observations.")
        y = self.section(y, "Why the totals differ",
                         "The study classified 2,209 people in its oncogenic KRAS group. A single variant label appears on 2,194 records. The atlas filter finds 2,187 tumors with qualifying somatic coding, splice or translation-start changes. The filter and the study group share 2,185 tumors, leaving 24 study-only and two filter-only records.",
                         "b-p39753968 g-msk-hub g-panels")
        r = next(r for r in self.data["counts"] if r["id"] == "g-msk-all-kras")
        a, b, c, d = (r[key] for key in ("both", "geneOnly", "partnerOnly", "neither"))
        y = self.table(y, ["Sequence calls", "TP53 present", "No TP53 call", "Total", "Refs"], [
            ("KRAS present", f"{a:,}", f"{b:,}", f"{a+b:,}", "g-msk-hub"),
            ("No KRAS call", f"{c:,}", f"{d:,}", f"{c+d:,}", "g-msk-hub"),
            ("Both genes covered", f"{a+c:,}", f"{b+d:,}", f"{r['joint']:,}", "g-msk-hub"),
        ], [157, 122, 115, 81, 51])
        y = self.section(y, "Condition on the first gene",
                         f"Both genes were on the panel for {r['joint']:,} tumors. The fraction with both calls was {a:,}/{r['joint']:,} "
                         f"({100*a/r['joint']:.1f}%). Among tumors with a KRAS call, the fraction also carrying a TP53 call was "
                         f"{a:,}/{a+b:,} ({100*a/(a+b):.1f}%). The numerator stayed the same. For a different gene, ZNRF3, only 345 tumors were eligible. Zero calls there leaves 1,991 tumors outside the denominator.",
                         "g-msk-hub g-panels")
        y = self.note(y, "Cross-check G12D in alleles.csv",
                      "There were 889 tumors with a qualifying G12D sequence call and 892 with the G12D label. Their overlap was 883. All nine label-only records carried a flag for low-level evidence. All six call-only records had multiple KRAS changes and a blank single label. Those patterns cannot recover an individual curator’s reasoning.",
                      "g-msk-hub b-p39753968", MINT, TEAL)
        self.end(y)

        y = self.begin("Whole-genome doubling can turn a single mutant copy into two without a selective gain. The baseline used to define an extra copy depends on the tumor’s genome.")
        y = self.section(y, "Start each calculation from the copy fits",
                         "Of 2,209 people in the study’s KRAS group, 1,157 tumors had an integer copy state. Among them 934 had no whole-genome doubling and 223 showed doubling. The public fields KRAS_MUT_DOSAGE and KRAS_MUT_GAINED record a dosage category and a gain call, respectively. Missing values and selection rules differ.",
                         "b-p39753968 g-msk-hub")
        rows = []
        for d in self.data["dosage"]:
            if d["subsetId"] != "g-msk-all":
                continue
            group = "Doubled" if d["genomeDoubled"] == "true" else "Not doubled"
            n = d["eligible"] - d["unavailable"]
            for rule, v, total in [(f"Dosage category of {d['higherCopies']} copies", d["higher"], n),
                                   ("Gain after allele selection", d["gained"], d["gainTested"])]:
                rows.append((group, rule, f"{v}/{total}", f"{100*v/total:.1f}%", "g-msk-hub"))
        y = self.table(y, ["Genome", "Public data rule", "Fraction", "Derived", "Refs"], rows,
                       [100, 209, 92, 72, 53])
        y = self.section(y, "Reconstruct the two denominators",
                         "For the dosage category, exclude blanks. All 934 non-doubled tumors have a value, while eight of 223 doubled tumors lack one. For the gain analysis, begin again with all 934 and 223. Exclude the 21 and 11 marked for wild-type allele selection, respectively. This leaves 913 and 212 evaluated for gain.",
                         "g-msk-hub b-p39753968")
        y = self.note(y, "Keep the published percentages visible",
                      "Varghese and colleagues report 20% without doubling and 43% with doubling in Figure 3d. The public gain-field calculation gives 90/212, or 42.5% to one decimal place, in the doubled group. Preserve both figures. The survival analysis in Figure 3e used a further selection of 865 non-doubled tumors.",
                      "b-p39753968 g-msk-hub", SAND, COPPER)
        self.end(y)

    def trial_reads(self):
        """Use the same ten comparisons and canonical citations as the reader's study lab."""
        reads = {r["id"]: r for r in self.data["trialReads"]}
        sets = [
            ("Check who entered before comparing outcomes. Each exercise follows a comparison from the study lab. The page link beside the question opens the worked example.", [
                ("adjuvant", "PRODIGE 24 and PREOPANC-2", 19,
                 "PRODIGE 24 randomized after recovery from resection. PREOPANC-2 enrolled before surgery and compared two preoperative strategies. Excluding people who never reached surgery would remove a possible consequence of assignment."),
                ("clock", "POLO and NAPOLI 3", 24,
                 "POLO required disease control on platinum and an inherited BRCA variant. NAPOLI 3 began with first-line treatment for metastatic disease. The maintenance median cannot be added to an assumed duration of earlier therapy."),
                ("nested", "RASolute 302 and its G12 group", 27,
                 "The 459 people in the primary group are part of the 500 in the overall comparison. Adding 459 to 500 would count many people twice. The full population also cannot tell us the treatment effect in the small remaining group."),
                ("device", "PANOVA-3 and NAPOLI 3", 21,
                 "Both included gemcitabine plus nab-paclitaxel. PANOVA-3 tested a device added to those drugs in locally advanced disease. NAPOLI 3 compared drug regimens in metastatic disease. The same drug pair serves different purposes."),
                ("subgroup", "PASS-01 and NAPOLI 3", 14,
                 "PASS-01 obtained RNA profiles in a subset and explored outcome differences by subtype. The studies used different drug combinations. Evidence that a subtype selects one regimen would require a credible interaction between subtype and treatment."),
            ]),
            ("Keep the analysis date, assessor and event next to every estimate. A different answer may reflect a different question even when the study name stays the same.", [
                ("basket", "eNRGy and RASolute 302", 25,
                 "A response rate is a fraction of people who meet a tumor response rule. A survival hazard ratio compares event rates over time. A single-arm response percentage cannot be compared numerically with a randomized survival hazard ratio."),
                ("review", "Two eNRGy summaries", 25,
                 "The journal’s pancreatic analysis covered 36 participants with both investigator and independent assessments. The FDA efficacy set had 30. Averaging these rates would combine potentially overlapping groups and obscure who read the scans."),
                ("maturity", "Two RASolute 302 cutoffs", 28,
                 "The same 500 people contributed 220 observed deaths in February and 293 in June. The later exploratory update changed both the median and the hazard ratio. Preserve the order and the analysis status when citing either estimate."),
                ("endpoints", "Two POLO outcomes", 24,
                 "The initial progression-free analysis counted progression or death. Final overall survival counted death from any cause. It showed no statistically significant survival advantage. Neither a benefit nor equivalence in survival follows from the earlier result."),
                ("vaccine", "AMPLIFY-7P and RASolute 302", 32,
                 "The vaccine study asked whether recurrence could be delayed after standard treatment of KRAS-mutated disease. The inhibitor trial enrolled people with active metastatic disease after prior therapy. The two trials begin at different points and measure different events."),
            ]),
        ]
        for start, (intro, group) in enumerate(sets):
            y = self.begin(intro)
            for i, (key, label, page, answer) in enumerate(group, 1+5*start):
                row = reads["e-read-"+key]
                self.heading(y+13, f"{i:02d}    {label}", row["refs"], size=12.8, color=TEAL)
                q = row["question"]
                self.text(L, y+34, q, 11.3, BOLD)
                self.text(R, y+34, f"p. {page}", 10.9, BOLD, BLUE, "right")
                self.link(f"page-{page}", R-36, y+22, 36, 16)
                y = self.para(L, y+41, answer, size=11.55, step=15.35)
                self.line(L, y+9, R, y+9)
                y += 20
            self.end(y-9)

    def cases(self):
        stories = {r["id"]: r for r in self.data["cases"]}
        groups = [
            ("Four fictional histories place a result beside the evidence that could change its meaning. Read the question first, then follow the observation and interpretation.", [
                ("head", "Before drainage, bilirubin is 7.8 mg/dL and CA19-9 is 840 U/mL. Two weeks later they are 1.1 mg/dL and 136 U/mL. The mass looks unchanged.",
                 "The marker fell after obstruction improved, before systemic therapy. Biopsy and vascular anatomy address separate questions."),
                ("cyst", "Small cysts in the uncinate process remain stable. A new solid mass in the pancreatic body interrupts the main duct. The resection shows invasive cancer without a sampled transition.",
                 "Record both sites. Their order on scans does not establish a shared lineage."),
                ("purity", "A core with 12% cancer cells yields no qualifying KRAS call. A second specimen with 60% cancer cells shows G12D in 29% of reads.",
                 "One mutant copy in each diploid tumor cell predicts 6% and 30% in these mixtures. The first assay’s ability to detect a small fraction matters."),
                ("fusion", "An adequate tumor biopsy has no reported KRAS driver. A subsequent RNA assay identifies an expressed NRG1 fusion classified as oncogenic.",
                 "The fusion supports a mechanism. The history still omits whether disease progressed after systemic therapy, a condition of the US pancreatic indication."),
            ]),
            ("These fictional timelines separate a patient observation from a group estimate. The patient outcomes and decisions in each example remain deliberately unresolved.", [
                ("brca", "A tumor BRCA2 result is confirmed as germline. Imaging after 18 weeks of first-line platinum shows disease control in metastatic pancreatic adenocarcinoma.",
                 "POLO measured time from maintenance randomization. Adding a fixed number of months to both medians cannot recover survival from diagnosis."),
                ("fields", "A team considers the evidence for a patient with locally advanced unresectable disease and no distant metastases. PANOVA-3 assigned a device in one group.",
                 "Both groups received the same chemotherapy. The comparison isolates the offer of added fields. It cannot establish device-only activity."),
                ("ras", "Two liver lesions initially shrink. One then grows and plasma testing detects a KRAS copy gain. Neither lesion has a new biopsy.",
                 "The growing lesion is a plausible source. Blood can contain DNA from both lesions. Emergence of an alteration and proof of a cause of resistance are separate findings."),
                ("relapse", "After surgery a tumor-informed blood assay becomes positive. Imaging first documents recurrence three months later. CA19-9 stays low.",
                 "The interval measures how early one method detected a signal. To measure survival benefit, compare strategies with a shared time origin and count outcomes in both groups."),
            ]),
        ]
        for offset, (intro, group) in enumerate(groups):
            y = self.begin(intro)
            for i, (key, observation, meaning) in enumerate(group, 1+4*offset):
                case = stories["e-"+key]
                self.heading(y+13, f"{i:02d}    {case['name']}", case["refs"], size=13.3, color=COPPER)
                y = self.para(L, y+22, case["question"], size=11.65, step=15.5, font=BOLD)
                y = self.para(L, y+4, observation, size=11.55, step=15.5)
                height = len(simpleSplit(meaning, BODY, 11.55, WIDTH-12))*15.5
                self.box(L, y+7, 3, height-3, TEAL)
                y = self.para(L+12, y+5, meaning, WIDTH-12, 11.55, 15.5, SEA)
                self.line(L, y+10, R, y+10)
                y += 23
            self.end(y-8)

    def methods(self):
        y = self.begin("The guide is a selective educational companion to the offline PDAC Atlas. It covers evidence available through 22 December 2026. Study protocols describe intended comparisons.")
        y = self.section(y, "Reproduce a worked example",
                         "The example archive contains pdac_lab.py and pdac_lab.R. The two versions use the same aggregate tables. Compare the KRAS and TP53 overlap in counts.csv, the G12D labels in alleles.csv and the two gain definitions in dosage.csv. In contrasts.csv, leave exact counts blank when the investigators reported only a rounded yield. The mixture exercise in purity.csv uses invented values.",
                         "g-msk-hub g-panels b-p40929627 e-absolute")
        y = self.section(y, "Read the register and the study record together",
                         "The following pages list every source in the reader. Entries include the stable source ID used in sources.csv, where the exact locations appear. The linked title opens the original online. A page number returns to the first place this guide cites the source. Entries without a page number support the wider reader. A publication date, registry update and analysis cutoff can differ.",
                         "c-ras-ema c-ras-eu c-nct06625320")
        y = self.section(y, "Illustrations, clinical scope and uncertainty",
                         "The anatomy, tissue diagrams, worked comparisons and fictional cases are educational illustrations. Page 8 projects Protein Data Bank coordinates, entries 6OIM and 9BG6 (CC0 1.0). Protein identities follow the UniProt Consortium’s UniProtKB records P01116-2 and P62937 (CC BY 4.0). Study results describe selected groups. US indications refer to dated regulatory actions. Comparisons in this guide do not specify treatment for an individual.",
                         "b-anatomy m-6oim m-9bg6 m-4b m-cyp")
        y = self.note(y, "Study and database credit",
                      "MSK aggregates adapt Varghese and colleagues’ pancreatic adenocarcinoma study in cBioPortal Datahub, pdac_msk_2024, revision 407d7340aeee of 13 May 2026. The adapted aggregate tables are available under the Open Database License 1.0 (ODbL). Published comparisons credit The Cancer Genome Atlas, PASS-01 and Hwang and colleagues separately.",
                      "g-msk-hub g-license b-p39753968 b-p28810144 b-p40929627 b-p35902743", MINT, TEAL)
        url = "https://opendatacommons.org/licenses/odbl/1-0/"
        self.text(L, y+18, url, 10.8, BODY, BLUE)
        self.link(url, L, y+5, span(url, 10.8), 17)
        license_url = "https://creativecommons.org/licenses/by/4.0/"
        self.text(L, y+37, license_url, 10.8, BODY, BLUE)
        self.link(license_url, L, y+24, span(license_url, 10.8), 17)
        self.end(y+41)



def build_guide(data: dict) -> bytes:
    """Build an invariant US Letter PDF in memory, preserving the reader's source order."""
    register_fonts()
    stream = BytesIO()
    guide = Guide(data, stream)
    guide.cover()
    guide.contents()
    guide.first_look()
    guide.histology()
    guide.drivers()
    guide.signaling()
    guide.ecosystem()
    guide.inheritance()
    guide.surgery()
    guide.therapy()
    guide.subsets()
    guide.ras()
    guide.monitoring()
    guide.evolution()
    guide.cohort()
    guide.trial_reads()
    guide.cases()
    guide.methods()
    guide.bibliography()
    guide.pdf.save()
    return stream.getvalue()


if __name__ == "__main__":
    from build import GUIDE, ROOT, read_data

    output = ROOT / "output" / "pdf" / GUIDE
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(build_guide(read_data()))
