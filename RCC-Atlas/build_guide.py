"""Print the RCC Atlas from the reader's resolved records and coordinates."""

import re
from io import BytesIO
from math import cos, log, sin
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


W, H = letter
L, R = 40, W - 40
WIDTH, GAP = R - L, 22
COL = (WIDTH - GAP) / 2
RIGHT = R - COL
DATE = "28 December 2026"
BODY, BOLD, SERIF, ITALIC = "RCCSans", "RCCBold", "RCCSerif", "RCCItalic"
PAPER, WHITE = "#FCFAF6", "#FFFFFF"
INK, MUTED, LINE = "#212D37", "#4D5D65", "#C8D1CE"
PLUM, MAROON, ROSE = "#80263D", "#521F34", "#F8E9E6"
TEAL, MINT = "#07605E", "#E4F2ED"
GOLD, RUST, SAND = "#F1B458", "#93430F", "#F9EDD8"
BLUE, ICE = "#25587C", "#E8EFF6"

ARTERY = ("#9A3933", "#D4443C", "#FF927A")
VEIN = ("#255277", "#467EA3", "#93C6D6")
URINE = ("#AD7041", "#F5C882", "#FFF0BD")

MODULES = (
    "Kidney to specimen", "Clear cell biology", "Beyond clear cell",
    "Inheritance and evolution", "Local and recurrent disease", "Advanced disease",
)
# Placement follows the related text. Both indices use the printed chapter number.
PLATES = {
    0: [("anatomy", "Blood and urine take different routes"),
        ("sampling", "One tumor, three cores")],
    7: [("oxygen", "Oxygen sensing and HIF activity"),
        ("structures", "Two different binding sites")],
    17: [("cohorts", "Which samples enter the analysis?")],
    25: [("surgery", "Two questions after surgery")],
    29: [("rare", "What counts as the same disease?")],
    30: [("comparison", "What did the extra drug change?")],
}
# Choose one worked question on pages with room for a sixth block.
PRINT_CHECKS = {1: 0, 2: 0, 6: 1, 8: 1, 9: 1, 18: 1, 19: 0, 21: 1, 22: 1, 23: 0}
# Longer chapters continue on the corresponding illustrated comparison.
CONTINUATIONS = {24: "surgery", 25: "surgery", 27: "comparison", 28: "comparison",
                 29: "rare", 30: "comparison"}


def register_fonts():
    apple = Path("/System/Library/Fonts/Supplemental")
    linux = Path("/usr/share/fonts/truetype/liberation2")
    for face, mac, alt in (
        (BODY, "Arial", "Sans-Regular"), (BOLD, "Arial Bold", "Sans-Bold"),
        (SERIF, "Georgia", "Serif-Regular"), (ITALIC, "Georgia Italic", "Serif-Italic"),
    ):
        path = apple / f"{mac}.ttf"
        if not path.is_file():
            path = linux / f"Liberation{alt}.ttf"
        pdfmetrics.registerFont(TTFont(face, path))


PRINT_CHARS = str.maketrans("–—₂", "--2")


def display(s):
    return str(s).translate(PRINT_CHARS)


def measure(s, font, size):
    return pdfmetrics.stringWidth(display(s), font, size)


def wrap(s, width, font, size):
    return simpleSplit(display(s), font, size, width)


def path(c, points, fill=None, stroke=None, weight=1):
    line = c.beginPath()
    line.moveTo(*points[0])
    for coords in points[1:]:
        if len(coords) == 2:
            line.lineTo(*coords)
        else:
            line.curveTo(*coords)
    if fill:
        line.close()
        c.setFillColor(HexColor(fill))
    if stroke:
        c.setStrokeColor(HexColor(stroke))
        c.setLineWidth(weight)
    c.drawPath(line, fill=int(bool(fill)), stroke=int(bool(stroke)))
    return line


def tube(c, points, width, colors):
    for shade, factor in zip(colors, (1, 0.83, 0.34)):
        path(c, points, stroke=shade, weight=width * factor)


def record(rows, key):
    return next(row for row in rows if row["id"] == key)


def reference_pages(sources):
    """Keep a complete source on one page and balance the last page with the others."""
    entries = []
    for i, row in enumerate(sources, 1):
        name = f"{row['author']} ({row['year']}) · {row['title']}"
        title = wrap(name, WIDTH - 47, BOLD, 8.9)
        locator = wrap(row["locator"], WIDTH - 47, BODY, 8.9)
        entries.append((i, row, title, locator, len(title) + len(locator)))

    # Dynamic programming minimizes the squared unused space within the fewest pages.
    best = [(0, 0, 0)]
    for end in range(1, len(entries) + 1):
        used = 0
        options = []
        for start in range(end - 1, -1, -1):
            used += entries[start][4] * 10.9 + 7
            if used > 644:
                break
            pages, cost, _ = best[start]
            options.append((pages + 1, cost + (644 - used) ** 2, start))
        best.append(min(options))
    groups, end = [], len(entries)
    while end:
        start = best[end][2]
        groups.append(entries[start:end])
        end = start
    return groups[::-1]


class Guide:
    """All drawing positions use points measured from the upper left corner."""

    def __init__(self, data, stream):
        self.d = data
        self.ch = {item["number"]: item for item in data["chapters"]}
        self.source_number = {row["id"]: i for i, row in enumerate(data["sources"], 1)}
        self.refs = reference_pages(data["sources"])
        self.plates = dict(pair for rows in PLATES.values() for pair in rows)
        self.pages = {"cover": "Renal cell carcinoma", "contents": "Contents",
                      "index": "Cases and sources"}
        for number in [0, *self.ch]:
            if number:
                self.pages[f"ch{number}"] = f"{number:02}   {self.ch[number]['title']}"
            self.pages.update(PLATES.get(number, ()))
        for i in range(0, len(data["cases"]), 2):
            self.pages[f"cases{i}"] = f"Cases {i + 1:02} and {i + 2:02}"
        for i, entries in enumerate(self.refs):
            self.pages[f"refs{i}"] = f"Sources {entries[0][0]}-{entries[-1][0]}"
        self.folio = {key: n for n, key in enumerate(self.pages, 1)}
        self.pdf = Canvas(stream, pagesize=letter, pageCompression=1, invariant=1,
                          initialFontName=BODY, lang="en-US")
        self.pdf.setTitle("Renal cell carcinoma | RCC Atlas reference guide")
        self.pdf.setAuthor("RCC Atlas")
        self.pdf.setSubject(f"Adult renal cell carcinoma · Evidence through {DATE}")
        self.pdf.setCreator("RCC Atlas")
        self.pdf.setDateFormatter(lambda *_: "D:20261228120000Z")
        self.pdf.setViewerPreference("DisplayDocTitle", "true")

    def rect(self, x, y, w, h, fill):
        self.pdf.setFillColor(HexColor(fill))
        self.pdf.rect(x, H - y - h, w, h, fill=1, stroke=0)

    def line(self, x, y, x2, y2, color=LINE, weight=0.7):
        self.pdf.setStrokeColor(HexColor(color))
        self.pdf.setLineWidth(weight)
        self.pdf.line(x, H - y, x2, H - y2)

    def dot(self, x, y, r, fill, stroke=None, weight=1):
        self.pdf.setFillColor(HexColor(fill))
        if stroke:
            self.pdf.setStrokeColor(HexColor(stroke))
            self.pdf.setLineWidth(weight)
        self.pdf.circle(x, H - y, r, fill=1, stroke=int(bool(stroke)))

    def link(self, key, x, y, w, h):
        rect = (x, H - y - h, x + w, H - y)
        if key.startswith("https://"):
            self.pdf.linkURL(key, rect, thickness=0, relative=0)
        else:
            self.pdf.linkRect("", key, Rect=rect, thickness=0, relative=0)

    def text(self, x, y, s, size=10.5, font=BODY, color=INK, align="left", link=None):
        w = measure(s, font, size)
        if align == "right":
            x -= w
        elif align == "center":
            x -= w / 2
        self.pdf.setFillColor(HexColor(color))
        self.pdf.setFont(font, size)
        self.pdf.drawString(x, H - y - size * 0.78, display(s))
        if link:
            self.link(link, x - 1, y - 2, w + 2, size + 5)
        return x + w

    def lines(self, x, y, rows, size, lead, font=BODY, color=INK):
        for row in rows:
            self.text(x, y, row, size, font, color)
            y += lead
        return y

    def paragraph(self, x, y, w, s, size=10.5, lead=13.5, font=BODY, color=INK):
        return self.lines(x, y, wrap(s, w, font, size), size, lead, font, color)

    def citations(self, x, y, refs, size=8.4, align="left", paint=True):
        labels = [f"[{self.source_number[r]}]" for r in dict.fromkeys(refs)]
        width = sum(measure(t, BOLD, size) + 3 for t in labels) - 3
        if align == "right":
            x -= width
        if paint:
            for t in labels:
                x = self.text(x, y, t, size, BOLD, TEAL, link="ref" + t[1:-1]) + 3
        return width

    def page(self, key, heading="", section="", cover=False):
        pdf = self.pdf
        if key != "cover":
            pdf.showPage()
        page = pdf.getPageNumber()
        if page != self.folio[key]:
            raise ValueError(f"Incorrect print order at {key}")
        pdf.bookmarkPage(key)
        pdf.addOutlineEntry(self.pages[key], key)
        self.rect(0, 0, W, H, PAPER if cover else WHITE)
        if cover:
            return
        self.text(L, 23, "RCC   /   ATLAS", 9.5, BOLD, PLUM, link="cover")
        self.text(L + 94, 23, heading.upper(), 9, BOLD, MUTED)
        self.text(R, 23, section, 9.4, BOLD, TEAL, "right")
        self.line(L, 43, R, 43)
        self.line(L, 741, R, 741)
        self.text(L, 753, f"Evidence through {DATE}", 9, BODY, MUTED)
        self.text(R - 147, 753, "Contents", 9.2, BOLD, TEAL, "right", "contents")
        self.text(R - 53, 753, "Cases & sources", 9.2, BOLD, TEAL, "right", "index")
        self.text(R, 749, f"{page:02}", 14, SERIF, PLUM, "right")

    def plate(self, key, intro):
        index = list(self.plates).index(key) + 1
        self.page(key, "Illustrated notes", f"PLATE   {index:02}")
        self.text(L, 58, self.plates[key], 24, SERIF, MAROON)
        return self.paragraph(L, 95, WIDTH, intro, 11.6, 15.5, BODY, MUTED)

    def band(self, y, title, s, refs=(), height=85):
        self.rect(L, y, WIDTH, height, MINT)
        self.rect(L, y, 3, height, TEAL)
        self.text(L + 14, y + 11, title, 11.5, BOLD, TEAL)
        if refs:
            self.citations(R - 14, y + 13, refs, align="right")
        end = self.paragraph(L + 14, y + 30, WIDTH - 28, s, 10.5, 13.5)
        if end > y + height - 2:
            raise ValueError(f"Caption too long on page {self.pdf.getPageNumber()}")

    def kidney(self, x, y, scale, markers=True):
        """The same section plane and specimen sites as the atlas cutaway."""
        c = self.pdf
        c.saveState()
        c.translate(x, H - y)
        c.scale(scale, -scale)
        c.translate(-110, -10)
        c.setLineCap(1)
        c.setLineJoin(1)
        capsule = [
            (315, 25), (407, 7, 486, 68, 486, 147), (486, 185, 460, 202, 432, 212),
            (395, 225, 375, 239, 375, 270), (375, 309, 417, 319, 438, 341),
            (472, 377, 461, 434, 420, 477), (365, 533, 266, 548, 198, 489),
            (140, 438, 120, 355, 126, 264), (132, 163, 204, 46, 315, 25),
        ]
        mass = [
            (148, 93), (156, 71, 172, 64, 191, 58), (203, 30, 232, 25, 257, 36),
            (283, 26, 313, 43, 319, 70), (344, 85, 351, 121, 331, 145),
            (336, 173, 315, 194, 292, 199), (274, 222, 241, 227, 213, 211),
            (185, 215, 160, 196, 157, 172), (128, 153, 127, 119, 148, 93),
        ]
        c.saveState()
        c.translate(5, 7)
        path(c, capsule, "#843143", "#722A3B", 9)
        c.restoreState()
        shell = path(c, capsule, "#E9957D", "#9B4150", 6)
        path(c, capsule, stroke="#FFE0B8", weight=2.4)
        c.saveState()
        c.clipPath(shell, stroke=0)
        # Small marks give the cortex a different texture from the radial striae.
        for i in range(1, 1201):
            a, b = 300 + 195 * cos(i * 1.54) * (i / 1200) ** 0.5, 270 + 272 * sin(i * 1.54) * (i / 1200) ** 0.5
            c.setFillColor(HexColor(("#E28878", "#F7B193", "#F4A58D")[i % 3]))
            c.circle(a, b, 0.8 + i % 4 * 0.33, fill=1, stroke=0)
        path(c, [(350, 137), (399, 144, 416, 180, 415, 184), (429, 206, 368, 234, 378, 279),
                 (389, 309, 394, 315, 396, 335), (388, 367, 347, 391, 314, 375),
                 (220, 345, 196, 171, 350, 137)], "#F9D6A1", "#D77A56", 2)
        c.restoreState()
        for pts in (
            [(407, 299), (450, 312, 471, 331, 479, 372), (487, 413, 486, 460, 507, 511)],
            [(333, 248), (328, 200, 348, 189, 339, 158)],
            [(338, 201), (354, 199, 376, 185, 383, 172)],
            [(331, 219), (312, 216, 301, 200, 296, 194)],
            [(341, 271), (304, 295, 314, 331, 336, 370)],
            [(317, 317), (306, 337, 304, 343, 300, 354)],
            [(322, 331), (342, 332, 359, 342, 374, 350)],
            [(315, 307), (289, 305, 278, 315, 270, 319)],
            [(333, 252), (309, 254, 291, 250, 268, 241)],
            [(323, 263), (292, 268, 270, 278, 261, 281)],
        ):
            tube(c, pts, 27 if pts[0][0] == 407 else 22, URINE)
        path(c, [(326, 218), (340, 226), (353, 223), (365, 234, 365, 243, 387, 258),
                 (398, 265, 419, 282, 436, 296), (425, 320), (412, 310, 388, 307, 359, 312),
                 (345, 318, 341, 322, 330, 330), (313, 320), (313, 266)], URINE[1])
        path(c, [(331, 262), (372, 270, 383, 297, 428, 305)], stroke=URINE[2], weight=7)
        for a, b, theta, length, width in (
            (383, 172, 31, 86, 68), (339, 157, -7, 98, 75), (296, 194, -42, 106, 75),
            (268, 241, -78, 101, 74), (261, 281, -102, 98, 68), (270, 319, -126, 97, 76),
            (300, 354, -146, 109, 76), (336, 370, -174, 115, 83), (374, 350, 154, 91, 62),
        ):
            c.saveState()
            c.translate(a, b)
            c.rotate(theta)
            path(c, [(-18, -15), (-26, 1, -12, 8, -8, 20), (8, 20), (12, 8, 26, 1, 18, -15),
                     (6, -4, -6, -4, -18, -15)], URINE[1], URINE[0], 1.5)
            c.scale(width / 70, length / 100)
            path(c, [(-9, 1), (-2, 6, 4, 6, 9, 1), (14, -19, 27, -48, 34, -75),
                     (43, -110, -43, -110, -34, -73), (-27, -48, -13, -20, -9, 1)],
                 "#AD4852", "#96394A", 1.8)
            for i in range(-8, 9):
                dx = i * 3.6
                path(c, [(dx, -94 + abs(i) * 1.6), (dx * 0.57, -58, dx * 0.39, -22, dx * 0.21, -3)],
                     stroke=("#ED9983" if i % 2 == 0 else "#822C41"), weight=1.4)
            c.restoreState()
        for shift, colors in ((0, ARTERY), (5, VEIN)):
            c.saveState()
            c.translate(shift, shift)
            for pts in (
                [(379, 224), (355, 197, 386, 138, 374, 102), (366, 73, 359, 73, 344, 59)],
                [(375, 98), (379, 82, 385, 75, 402, 75)],
                [(331, 246), (277, 263, 247, 257, 226, 257), (182, 254, 173, 264, 157, 237)],
                [(210, 257), (171, 258, 168, 270, 163, 285)],
                [(321, 277), (263, 298, 270, 300, 224, 319), (177, 339, 171, 324, 167, 313)],
                [(202, 329), (169, 344, 177, 351, 185, 369)],
                [(332, 293), (327, 318, 273, 336, 258, 365), (228, 417, 208, 403, 194, 389)],
                [(232, 399), (211, 405, 214, 422, 218, 432)],
                [(344, 303), (314, 322, 313, 334, 310, 365), (302, 407, 300, 416, 278, 450),
                 (271, 467, 268, 463, 251, 459)],
                [(278, 450), (282, 485, 295, 489, 304, 490)],
                [(369, 302), (351, 336, 364, 359, 369, 395), (386, 450, 373, 452, 361, 469)],
                [(376, 425), (379, 455, 399, 453, 408, 449)],
            ):
                tube(c, pts, 4.8, colors)
            tube(c, [(360, 222), (317, 264), (332, 292), (366, 304)], 9, colors)
            c.restoreState()
        tube(c, [(440, 213), (395, 217, 380, 196, 377, 191)], 16, ARTERY)
        tube(c, [(400, 216), (349, 227, 325, 217, 301, 241)], 16, ARTERY)
        tube(c, [(397, 249), (361, 249, 347, 279, 335, 294)], 18, VEIN)
        tube(c, [(381, 243), (357, 230, 340, 235, 331, 239)], 18, VEIN)
        for pts, width, colors, angle in (
            ([(554, 198), (514, 191, 465, 221, 414, 218), (375, 214, 363, 224, 354, 227)], 36, ARTERY, -10),
            ([(558, 260), (486, 245, 451, 251, 438, 252), (391, 260, 371, 244, 365, 242)], 40, VEIN, 10),
            ([(507, 511)], 24, URINE, 68),
        ):
            if len(pts) > 1:
                tube(c, pts, width, colors)
            c.saveState()
            c.translate(*pts[0])
            c.rotate(angle)
            for f, shade in ((0.5, colors[0]), (0.46, colors[2]), (0.34, colors[0])):
                t = width * f
                c.setFillColor(HexColor(shade))
                c.ellipse(-t * 0.65, -t, t * 0.65, t, stroke=0, fill=1)
            c.restoreState()
        lesion = path(c, mass, GOLD, "#924C22", 6)
        c.clipPath(lesion, stroke=0)
        for a, b, radius in ((178, 101, 51), (220, 78, 46), (275, 68, 47), (309, 114, 42),
                             (201, 166, 54), (170, 142, 43), (297, 156, 42), (244, 178, 48), (248, 117, 46)):
            for i, fill in enumerate(("#DB853C", "#E89948", "#F5B45A", "#FBC76E", "#FCD687")):
                c.setFillColor(HexColor(fill))
                c.circle(a - i, b - i * 2, radius * (1 - i * 0.15), stroke=0, fill=1)
        for pts in (
            [(191, 58), (177, 105, 242, 91, 219, 122), (208, 139, 172, 126, 157, 171)],
            [(213, 212), (210, 170, 241, 165, 242, 148), (251, 113, 265, 89, 316, 72)],
            [(241, 149), (275, 122, 298, 145, 330, 141)],
            [(276, 95), (262, 72, 252, 64, 255, 32)],
        ):
            path(c, pts, stroke="#FFE5A3", weight=4)
        path(c, mass, stroke="#FFE7B7", weight=6)
        c.restoreState()
        if markers:
            for label, a, b in (("A", 190, 110), ("B", 279, 90), ("C", 247, 174)):
                u, v = x + (a - 110) * scale, y + (b - 10) * scale
                radius = max(9, 18 * scale)
                self.dot(u, v, radius, MAROON, WHITE, 1.5)
                self.text(u, v - radius * 0.39, label, radius * 1.05, BOLD, WHITE, "center")
                self.link("sampling", u - radius, v - radius, 2 * radius, 2 * radius)

    def cover(self):
        self.page("cover", cover=True)
        self.rect(L, 37, 29, 4, PLUM)
        self.text(L + 41, 32, "RCC   /   ATLAS", 11.5, BOLD, PLUM)
        self.text(R, 32, "ILLUSTRATED REFERENCE GUIDE", 10, BOLD, TEAL, "right")
        self.line(L, 58, R, 58)
        self.text(L - 3, 81, "Renal cell", 53, SERIF, MAROON)
        self.text(L - 3, 141, "carcinoma", 53, ITALIC, PLUM)
        self.dot(381, 389, 185, ROSE)
        self.kidney(202, 190, 0.77)
        self.text(L, 286, "ONE MASS", 10, BOLD, TEAL)
        self.text(L, 302, "THREE SITES", 10, BOLD, TEAL)
        self.paragraph(L, 335, 147, "How much of a kidney tumor can one biopsy describe?",
                       17, 22, SERIF, INK)
        self.line(L, 476, L + 119, 476, PLUM, 1.3)
        self.paragraph(L, 492, 135, "A, B and C mark samples from one fictional tumor.", 10.5, 14, BODY, MUTED)
        self.citations(L, 550, ["b-anatomy", "b-p29656894", "b-p25837535"])
        self.rect(0, 606, W, 186, MAROON)
        self.text(L, 632, "Start with the specimen", 21, SERIF, WHITE, link="anatomy")
        self.paragraph(L, 668, WIDTH, "Follow a renal mass from imaging to pathology, trace a molecular mechanism "
                       "or examine the comparison behind a clinical trial.", 12, 16.4, BODY, WHITE)
        self.text(L, 721, "Contents    /    02", 11, BOLD, GOLD, link="contents")
        self.text(L + 145, 721, "Cases & sources    /    03", 11, BOLD, GOLD, link="index")
        self.text(L, 757, f"Evidence through {DATE}", 9.8, BODY, WHITE)
        self.text(R, 757, "Adult disease   /   US regulatory context", 9.8, BODY, WHITE, "right")

    def contents(self):
        self.page("contents", "Reference guide", "NAVIGATION   /   01")
        self.text(L, 58, "Contents", 26, SERIF, MAROON)
        self.text(R, 68, "Cases & sources    /    03", 10, BOLD, TEAL, "right", "index")
        self.paragraph(L, 98, WIDTH, "Choose a chapter or plate. Numbers in brackets lead to source entries. "
                       "Use the footer to return here.", 10.5, 14, BODY, MUTED)
        for i, title in enumerate(MODULES):
            x, y = (RIGHT if i % 2 else L), 132 + (i // 2) * 151
            self.line(x, y, x + COL, y, PLUM if not i % 2 else TEAL, 1.4)
            self.text(x, y + 10, title, 14, SERIF, MAROON)
            pos = y + 34
            for number in range(i * 5 + 1, i * 5 + 6):
                key = f"ch{number}"
                self.text(x, pos, f"{number:02}", 9, BOLD, PLUM)
                end = self.paragraph(x + 22, pos, COL - 43, self.ch[number]["title"], 10, 11.7)
                self.text(x + COL, pos, self.folio[key], 9.5, BOLD, TEAL, "right")
                self.link(key, x, pos - 2, COL, end - pos + 4)
                pos = end + 4.2
        self.line(L, 589, R, 589, TEAL, 1.4)
        self.text(L, 601, "Illustrated notes", 15, SERIF, MAROON)
        for i, (key, title) in enumerate(self.plates.items()):
            x, y = (L if i < 4 else RIGHT), 633 + (i % 4) * 23
            self.text(x, y, f"{i + 1:02}", 9, BOLD, PLUM)
            self.text(x + 22, y, title, 10, BODY)
            self.text(x + COL, y, self.folio[key], 9.5, BOLD, TEAL, "right")
            self.link(key, x, y - 3, COL, 17)

    def index(self):
        self.page("index", "Reference guide", "NAVIGATION   /   02")
        self.text(L, 58, "Cases and sources", 26, SERIF, MAROON)
        self.text(R, 68, "Chapters & plates    /    02", 10, BOLD, TEAL, "right", "contents")
        self.paragraph(L, 102, WIDTH, "These cases are fictional. Read each observation before looking across "
                       "to its interpretation. The guide supports study of adult disease. It cannot determine "
                       "care for an individual.", 11, 15, BODY, MUTED)
        self.text(L, 154, "Ten case histories", 15, SERIF, MAROON)
        for i, case in enumerate(self.d["cases"]):
            x, y = (L if i < 5 else RIGHT), 187 + (i % 5) * 30
            self.line(x, y - 6, x + COL, y - 6)
            self.text(x, y, f"{i + 1:02}", 9, BOLD, PLUM)
            self.paragraph(x + 22, y, COL - 43, case["name"], 10.1, 11.8)
            self.text(x + COL, y, self.folio[f"cases{i - i % 2}"], 9.5, BOLD, TEAL, "right")
            self.link(f"case{i}", x, y - 2, COL, 26)
        self.text(L, 345, "Source ranges", 15, SERIF, MAROON)
        self.paragraph(L, 372, WIDTH, "Find a reference by its number below. Each title in the source list opens "
                       "the original online. The full index includes material used only in the offline reader and its "
                       "evidence tables.", 10.5, 14, BODY, MUTED)
        for i, entries in enumerate(self.refs):
            x, y = L + (i % 3) * 181, 418 + (i // 3) * 22.2
            self.rect(x, y, 170, 19, MINT)
            self.text(x + 8, y + 6, f"[{entries[0][0]}-{entries[-1][0]}]", 9.5, BOLD, TEAL)
            self.text(x + 162, y + 6, f"p. {self.folio[f'refs{i}']}", 9.5, BODY, INK, "right")
            self.link(f"refs{i}", x, y, 170, 19)
        self.line(L, 585, R, 585, TEAL, 1.4)
        self.text(L, 599, "How to read the evidence", 15, SERIF, MAROON)
        self.paragraph(L, 630, COL, "Regulatory decisions refer to the United States. Guidelines, approvals and trial "
                       "eligibility address different questions. Keep the treatment setting, comparator and cutoff "
                       "with each result. Repeated reports can describe the same people.", 10.5, 14)
        self.paragraph(RIGHT, 630, COL, "All chapters appear here. The longer clinical chapters continue on the "
                       "linked plates. The companion reader adds interactive labs, knowledge checks, evidence tables "
                       "and code exercises. No part of a fictional case describes a real patient.", 10.5, 14)

    def section(self, row, x, y, size, paint=True):
        head = wrap(row["title"], COL, BOLD, size + 0.9)
        body = wrap(row["text"], COL, BODY, size)
        lead = size * 1.27
        start = y + len(head) * lead + 4
        end = start + len(body) * lead
        offset = measure(body[-1], BODY, size) + 5
        if offset + self.citations(0, 0, row["refs"], paint=False) > COL:
            end += lead
            offset = 0
        if paint:
            self.lines(x, y, head, size + 0.9, lead, BOLD, PLUM)
            self.lines(x, start, body, size, lead)
            self.citations(x + offset, end - lead + (size - 8.4) * 0.78, row["refs"])
        return end

    def quiz(self, quiz, y, size, paint=True):
        head = wrap(quiz["question"], COL - 24, BOLD, size)
        answer = quiz["choices"][quiz["correct"]].rstrip(".") + ". " + quiz["explanation"]
        lines = wrap(answer, COL - 24, BODY, size)
        lead = 1.25 * size
        height = 40 + (len(head) + len(lines)) * lead
        if paint:
            self.rect(RIGHT, y, COL, height, SAND)
            self.text(RIGHT + 12, y + 10, "CHECK YOUR READING", 8.5, BOLD, RUST)
            self.citations(R - 12, y + 10, quiz["refs"], align="right")
            pos = self.lines(RIGHT + 12, y + 26, head, size, lead, BOLD)
            self.lines(RIGHT + 12, pos + 5, lines, size, lead)
        return y + height

    def chapter(self, n):
        row = self.ch[n]
        self.page(f"ch{n}", MODULES[(n - 1) // 5], f"CHAPTER   {n:02}")
        title_size = min(23.5, (WIDTH - 1) / measure(row["title"], SERIF, 1))
        top = self.paragraph(L, 58, WIDTH, row["title"], title_size, 26.8, SERIF, MAROON)
        top = self.paragraph(L, top + 8, WIDTH, row["question"], 12.2, 15.8, ITALIC, TEAL)
        self.line(L, top + 10, R, top + 10)
        top += 23
        summary = wrap(row["takeaway"], WIDTH - 28, BODY, 10.8)
        bottom = 728 - (39 + len(summary) * 13.8)
        sections = row["sections"]
        quiz = row["quizzes"][PRINT_CHECKS[n]] if n in PRINT_CHECKS else None
        # Keep headings, paragraphs and citations together. Scale both columns equally.
        for size in (10.8, 10.6, 10.4, 10.2, 10.0, 9.8, 9.6, 9.4):
            left = [self.section(s, L, 0, size, False) for s in sections[:3]]
            right = [self.section(s, RIGHT, 0, size, False) for s in sections[3:6]]
            if quiz:
                right.append(self.quiz(quiz, 0, size - 0.3, False))
            space = bottom - top - max(sum(left), sum(right))
            if space >= 29:
                break
        else:
            raise ValueError(f"Chapter {n} needs another page")
        for column, offset in ((L, 0), (RIGHT, 3)):
            heights = left if column == L else right
            gap = min(29, (bottom - top - sum(heights)) / 3)
            y = top
            for section in sections[offset:offset + 3]:
                y = self.section(section, column, y, size) + gap
            if column == RIGHT and quiz:
                self.quiz(quiz, y, size - 0.3)
        self.rect(L, bottom, WIDTH, 728 - bottom, MINT)
        self.rect(L, bottom, 3, 728 - bottom, TEAL)
        self.text(L + 14, bottom + 10, "TAKEAWAY", 9, BOLD, TEAL)
        if n in CONTINUATIONS:
            key = CONTINUATIONS[n]
            self.text(R - 14, bottom + 9, f"Continue on p. {self.folio[key]}   /   {self.plates[key]}",
                      9.2, BOLD, TEAL, "right", key)
        self.lines(L + 14, bottom + 28, summary, 10.8, 13.8)

    def case(self, i, y, size, paint=True):
        row = self.d["cases"][i]
        lead = size * 1.245
        if paint:
            self.pdf.bookmarkHorizontalAbsolute(f"case{i}", H - y + 10)
            self.text(L, y, f"{i + 1:02}", 14, SERIF, TEAL)
            self.text(L + 26, y, row["name"], 14, SERIF, MAROON)
            self.citations(R, y + 4, row["refs"], align="right")
            self.text(L, y + 23, row["question"], 10.3, BOLD, INK)
            self.rect(L, y + 41, WIDTH, 18, MINT)
        cols = [(L + 5, 73, "time", "POINT IN TIME"),
                (L + 89, 204, "observation", "OBSERVATION"),
                (L + 306, 221, "interpretation", "INTERPRETATION")]
        if paint:
            for x, _, _, head in cols:
                self.text(x, y + 46, head, 8.5, BOLD, TEAL)
        y += 59
        for stage in row["stages"]:
            end = y
            for x, w, key, _ in cols:
                font = BOLD if key == "time" else BODY
                color = PLUM if key == "time" else INK
                rows = wrap(stage[key], w, font, size)
                if paint:
                    self.lines(x, y + 5, rows, size, lead, font, color)
                end = max(end, y + len(rows) * lead + 8)
            y = end
            if paint:
                self.line(L, y, R, y)
        y += 7
        for key, title in (("conclusion", "Reading"), ("limitation", "Limit")):
            lines = wrap(row[key], WIDTH - 63, BODY, size)
            if paint:
                self.text(L + 5, y, title, size, BOLD, RUST)
                self.lines(L + 62, y, lines, size, lead)
            y += len(lines) * lead + 4
        return y - 4

    def cases(self, i):
        self.page(f"cases{i}", "Fictional case histories", f"CASES   {i + 1:02}   /   {i + 2:02}")
        for size in (10.1, 9.9, 9.7, 9.5, 9.3, 9.1, 8.9):
            first = self.case(i, 0, size, False)
            second = self.case(i + 1, 0, size, False)
            if first + second <= 650:
                break
        else:
            raise ValueError(f"Case pair starting at {i + 1} needs another page")
        margin = (698 - first - second) / 4
        y = self.case(i, 43 + margin, size)
        self.line(L, y + margin, R, y + margin, PLUM, 1.5)
        self.case(i + 1, y + 2 * margin, size)

    def bibliography(self, i, entries):
        key = f"refs{i}"
        self.page(key, "Reference list", f"SOURCES   /   {i + 1:02}")
        self.text(L, 56, self.pages[key], 19, SERIF, MAROON)
        self.text(R, 63, "Select a title to open its source online", 9.4, BODY, MUTED, "right")
        y = 87
        gap = (644 - sum(row[4] * 10.9 for row in entries)) / len(entries)
        for n, row, title, locator, _ in entries:
            self.pdf.bookmarkHorizontalAbsolute(f"ref{n}", H - y + 6)
            self.line(L, y, R, y)
            y += gap / 2 + 0.5
            self.text(L, y, f"[{n}]", 9.3, BOLD, PLUM)
            end = self.lines(L + 43, y, title, 8.9, 10.9, BOLD, TEAL)
            self.link(row["url"], L + 43, y - 1, WIDTH - 43, end - y + 1)
            y = self.lines(L + 43, end, locator, 8.9, 10.9) + gap / 2 - 0.5

    def nephron(self, x, y):
        self.rect(x, y, COL, 133, ROSE)
        self.rect(x, y + 133, COL, 105, ICE)
        self.text(x + 9, y + 117, "CORTEX", 8.5, BOLD, PLUM)
        self.text(x + 9, y + 142, "MEDULLA", 8.5, BOLD, BLUE)
        c = self.pdf
        c.saveState()
        c.translate(x, H - y)
        c.scale(1, -1)
        c.setLineCap(1)
        c.setLineJoin(1)
        collecting = ("#265673", "#5997AF", "#9ECDD9")
        distal = ("#286054", "#419283", "#8DC6A4")
        for pts in (
            [(189, 93), (189, 105, 200, 98, 201, 116)],
            [(223, 43), (222, 67, 200, 59, 201, 84)],
            [(201, 34), (201, 222)],
        ):
            tube(c, pts, 11, collecting)
        tube(c, [(139, 119), (139, 190), (139, 222, 109, 222, 109, 190),
                 (109, 139), (109, 112, 66, 121, 59, 91)], 8, URINE)
        tube(c, [(59, 91), (48, 49, 38, 22, 69, 26), (107, 40, 86, 3, 129, 19),
                 (150, 27, 158, 13, 177, 33), (185, 44, 190, 45, 201, 48)], 10, distal)
        tube(c, [(104, 78), (135, 83, 124, 62, 119, 54), (107, 31, 142, 25, 146, 47),
                 (152, 72, 163, 57, 170, 53), (191, 43, 177, 109, 157, 86),
                 (145, 72, 139, 103, 139, 120)], 12, URINE)
        for color, radius in ((URINE[0], 26), (URINE[1], 24), ("#FFF1CE", 20)):
            c.setFillColor(HexColor(color))
            c.circle(83, 75, radius, stroke=0, fill=1)
        tube(c, [(23, 61), (54, 57, 53, 70, 72, 69)], 9, ARTERY)
        tube(c, [(70, 80), (48, 88, 38, 79, 23, 82)], 6.5, ARTERY)
        tube(c, [(72, 69), (70, 53, 90, 56, 87, 68), (85, 83, 75, 68, 84, 63),
                 (96, 54, 105, 75, 95, 74), (85, 74, 102, 79, 93, 86),
                 (81, 97, 73, 78, 86, 77), (93, 75, 80, 94, 71, 83),
                 (61, 75, 79, 64, 77, 76), (76, 81, 72, 82, 70, 80)], 5.6, ARTERY)
        for a, b, angle in ((139, 153, 0), (109, 158, 180), (201, 129, 0), (201, 206, 0),
                            (127, 19, -66)):
            c.saveState()
            c.translate(a, b)
            c.rotate(angle)
            path(c, [(-3.2, -2), (0, 2), (3.2, -2)], stroke=INK, weight=1.5)
            c.restoreState()
        c.restoreState()

    def anatomy(self):
        self.plate("anatomy", "Trace the blood vessels at left. Then follow filtered fluid through a nephron, "
                   "the kidney’s microscopic filtering unit. The diagrams use different scales.")
        self.text(L, 144, "Kidney in section", 14, SERIF, MAROON)
        self.text(RIGHT, 144, "Nephron and collecting duct", 14, SERIF, MAROON)
        self.rect(L, 170, COL, 238, PAPER)
        self.kidney(74, 182, 0.406, False)
        self.nephron(RIGHT, 170)
        for i, (a, b, u, v) in enumerate((
            (56, 292, 90, 292), (56, 354, 119, 330), (279, 322, 186, 297),
            (279, 248, 241, 261), (279, 281, 241, 281), (279, 366, 228, 358),
            (334, 273, 397, 246), (556, 248, 490, 247), (334, 352, 426, 342),
            (334, 198, 394, 200), (556, 353, 518, 351),
        ), 1):
            self.line(a, b, u, v, INK, 0.9)
            self.dot(u, v, 1.9, INK, WHITE, 0.6)
            self.dot(a, b, 9, PLUM if i < 7 else TEAL)
            self.text(a, b - 3.6, i, 9, BOLD, WHITE, "center")
        labels = (
            ("b-cortex", "Glomeruli and coiled tubules lie under the capsule."),
            ("b-medulla", "Pyramids point into small cups called calyces."),
            ("b-pelvis", "Urine drains from the calyces into this funnel."),
            ("b-artery", "Blood enters from the aorta."),
            ("b-vein", "Blood returns to the inferior vena cava."),
            ("b-ureter", "Urine travels to the bladder."),
            ("b-glomerulus", "Water enters the capsule from a capillary tuft. Blood cells stay in the vessels."),
            ("b-proximal", "Much filtered water and many useful solutes return to blood here."),
            ("b-loop", "Fluid descends into the medulla and returns toward the cortex."),
            ("b-distal", "The segment adjusts the salt content of the fluid."),
            ("b-collecting", "Connecting segments from many nephrons feed these ducts."),
        )
        for i, (key, description) in enumerate(labels, 1):
            x, color = (L, PLUM) if i <= 6 else (RIGHT, TEAL)
            y = 424 + (i - 1) * 36.5 if i <= 6 else 424 + (i - 7) * 43
            self.text(x, y, i, 10, BOLD, color)
            name = record(self.d["sites"], key)["name"]
            self.text(x + 20, y, name, 10.3, BOLD, color)
            self.paragraph(x + 20, y + 12.5, COL - 20, description, 9.6, 11.5)
        self.band(649, "Where did the mass begin?", "A mass reaching the central pelvis could have grown inward "
                  "from the cortex. Its current position alone cannot identify the cells of origin. The gold mass "
                  "at left is fictional.", ["b-anatomy", "b-nephron", "b-transport", "b-eau-dx", "b-pdq"], 79)

    def sampling(self):
        self.plate("sampling", "In the fictional mass on the cover, start with column A. Predict which calls "
                   "a second sample might change. Read B and C before uncovering the proposed tree below.")
        lab = record(self.d["labs"], "e-lab-sampling")
        self.text(L, 150, "What the samples show", 15, SERIF, MAROON)
        self.citations(R, 153, lab["refs"], align="right")
        rows = self.d["sampling"]
        events = list(dict.fromkeys((s["feature"], s["event"]) for s in rows))
        lookup = {(s["feature"], s["event"], s["region"]): s for s in rows}
        self.rect(L, 182, WIDTH, 29, MAROON)
        for x, title in ((L + 10, "Feature"), (L + 113, "Event")):
            self.text(x, 191, title, 10.5, BOLD, WHITE)
        columns = ((330, "A"), (425, "B"), (520, "C"))
        for x, label in columns:
            self.text(x, 191, f"Core {label}", 10.5, BOLD, WHITE, "center")
        states = {1: ("Detected", TEAL, MINT), 0: ("Absent", MUTED, "#F0F3F4"),
                  None: ("Unknown", RUST, SAND)}
        for i, (feature, event) in enumerate(events):
            y = 211 + i * 30
            self.text(L + 10, y + 10, feature, 10.3, BOLD, INK)
            self.text(L + 113, y + 10, event, 10.3, BODY, MUTED)
            for x, label in columns:
                result = lookup[feature, event, label]
                value, color, fill = states[result["call"]]
                self.rect(x - 46.5, y + 1, 93, 28, fill)
                self.text(x, y + 10, value, 10, BOLD, color, "center")
            self.line(L, y + 30, 280, y + 30)
        self.paragraph(L, 376, WIDTH, "Absent means the assay assessed the event and did not detect it. "
                       "The PBRM1 measurement failed in C. A failed test supplies no negative evidence.", 10.6, 14)
        self.line(L, 421, R, 421, TEAL, 1.4)
        self.text(L, 438, "A possible family tree", 16, SERIF, MAROON)
        self.text(RIGHT, 442, "SIMULATED ANSWER", 9.6, BOLD, TEAL)
        for a, b, u, v in ((58, 545, 128, 545), (128, 491, 128, 573), (128, 491, 270, 491),
                           (128, 573, 197, 573), (197, 541, 197, 605), (197, 541, 270, 541),
                           (197, 605, 270, 605)):
            self.line(a, b, u, v, TEAL, 2.6)
        for a, b in ((128, 545), (197, 573)):
            self.dot(a, b, 4, TEAL)
        for y, region in ((491, "A"), (541, "B"), (605, "C")):
            self.dot(270, y, 11, MAROON)
            self.text(270, y - 4, region, 10.4, BOLD, WHITE, "center")
        self.text(58, 510, "3p loss", 10, BOLD, PLUM)
        self.text(58, 524, "VHL", 10, BOLD, PLUM)
        self.text(135, 553, "PBRM1", 10, BOLD, PLUM)
        self.text(209, 522, "MTOR", 10, BOLD, PLUM)
        self.text(204, 586, "SETD2", 10, BOLD, PLUM)
        y = self.paragraph(RIGHT, 468, COL, "The simulation places 3p loss and the VHL variant on a shared "
                           "trunk. A then separates. B and C share a PBRM1 change before each gains a distinct "
                           "alteration.", 10.7, 14.5)
        self.paragraph(RIGHT, y + 12, COL, "The observed matrix also fits a PBRM1 variant confined to B. "
                       "Another valid measurement in C could distinguish these explanations. Branch lengths "
                       "do not represent time.", 10.7, 14.5)
        self.band(644, "What the tree assumes", lab["limitation"], lab["refs"], 84)

    def oxygen(self):
        self.plate("oxygen", "Stabilizing an alpha subunit and assembling an active transcription factor are "
                   "separate events. Follow both steps before predicting a change in gene expression.")
        lab = record(self.d["labs"], "e-lab-oxygen")
        self.text(L, 147, "When oxygen and pVHL are available", 14.5, SERIF, MAROON)
        self.citations(R, 150, lab["refs"], align="right")
        for i, (name, caption) in enumerate((
            ("Mark", "Oxygen permits addition of a hydroxyl group to HIF-α."),
            ("Recognize", "The VHL protein, pVHL, recognizes the marked site."),
            ("Remove", "Ubiquitin tags direct HIF-α to the proteasome for disposal."),
        )):
            x = L + 184 * i
            self.rect(x, 180, 164, 101, (ICE, MINT, ROSE)[i])
            self.text(x + 12, 194, f"{i + 1}   {name}", 12, BOLD, (BLUE, TEAL, PLUM)[i])
            self.paragraph(x + 12, 221, 140, caption, 10.4, 13.7)
            if i:
                self.line(x - 17, 229, x - 4, 229, PLUM, 1.4)
                self.line(x - 9, 224, x - 4, 229, PLUM, 1.4)
                self.line(x - 9, 234, x - 4, 229, PLUM, 1.4)
        self.text(L, 304, "Change one input at a time", 14.5, SERIF, MAROON)
        self.paragraph(L, 332, WIDTH, "The block prevents HIF-2α from pairing with ARNT, a transcription partner. "
                       "In the final two columns, Yes means the model permits pairing. Look for rows where the "
                       "protein has a mark but escapes disposal.", 10.7, 14.2)
        self.rect(L, 376, WIDTH, 27, MAROON)
        fields = ((L + 43, "Oxygen", "oxygen"), (L + 126, "pVHL", "vhl"),
                  (L + 209, "HIF-2 block", "inhibition"), (L + 289, "Mark", "hydroxylation"),
                  (L + 357, "Disposal", "turnover"), (L + 427, "HIF-1", "hif1Active"),
                  (L + 497, "HIF-2", "hif2Active"))
        for x, name, _ in fields:
            self.text(x, 385, name, 10, BOLD, WHITE, "center")
        for i, row in enumerate(self.d["oxygen"]):
            y = 403 + i * 24
            if i % 4 < 2:
                self.rect(L, y, WIDTH, 24, PAPER)
            for x, _, field in fields:
                active = field in ("hif1Active", "hif2Active")
                val = row[field]
                if active:
                    self.rect(x - 34, y + 1, 68, 22, MINT if val else "#EEF1F3")
                if isinstance(val, bool):
                    val = "Yes" if val else "No"
                self.text(x, y + 7, val, 10.3, BOLD if active else BODY,
                          TEAL if active and val == "Yes" else INK, "center")
            if i % 2:
                self.line(L, y + 24, R, y + 24)
        self.paragraph(L, 609, WIDTH, "With oxygen available and pVHL absent, switching on the block leaves "
                       "HIF-1 pairing possible. The block cannot restore pVHL.", 10.5, 13.7, BODY, PLUM)
        self.band(649, "Model assumptions", "Both α proteins are synthesized. ARNT and cofactors are available. "
                  "The selected block completely prevents HIF-2 assembly. Pairing is assumed. The model omits "
                  "feedback, residual pVHL and other disposal routes. It predicts neither RNA levels nor drug doses.",
                  lab["refs"], 79)

    def projection(self, x, y, model, positions, axes):
        """Use fixed orthogonal views for legibility. Distances come from 3D measurements."""
        pdb = model["pdb"]
        coords = self.d["coordinates"][pdb]
        rows = [record(self.d["measurements"], f"m-{pdb.lower()}-{n}") for n in positions]
        contacts = [next(a for a in coords["protein"][str(r["position"])] if a[0] == r["proteinAtom"])
                    for r in rows]
        points = coords["target"] + contacts
        u, v = [[sum(a * b for a, b in zip(atom[-3:], axis)) for atom in points] for axis in axes]
        scale = min(207 / (max(u) - min(u)), 148 / (max(v) - min(v)))
        du = x + COL / 2 - (min(u) + max(u)) * scale / 2
        dv = y + 96 - (min(v) + max(v)) * scale / 2
        xy = [(du + a * scale, dv + b * scale) for a, b in zip(u, v)]
        target = {atom[0]: p for atom, p in zip(coords["target"], xy)}
        dots = xy[len(target):]
        self.rect(x, y, COL, 192, PAPER)
        for a, b in coords["bonds"]:
            self.line(*target[a], *target[b], MUTED, 2)
        self.pdf.setDash(3, 2)
        for center, r in zip(dots, rows):
            self.line(*center, *target[r["targetAtom"]], PLUM, 1.3)
        self.pdf.setDash()
        elements = {"C": INK, "N": "#274A9B", "O": "#C33F33", "F": TEAL, "S": RUST}
        radius = 8.0 if pdb == "1LM8" else 5.55
        for name, element, *_ in coords["target"]:
            a, b = target[name]
            self.dot(a, b, radius, elements[element])
            self.text(a, b - 3.2, element, 8.3, BOLD, WHITE, "center")
        for i, (a, b) in enumerate(dots, 1):
            self.dot(a, b, 9.2, PLUM)
            self.text(a, b - 3.9, i, 10, BOLD, WHITE, "center")
        for i, r in enumerate(rows):
            top = y + 207 + i * 20
            self.text(x + 4, top, i + 1, 10, BOLD, PLUM)
            self.text(x + 20, top, f"{r['residue']}{r['position']} {r['proteinAtom']}", 10, BOLD)
            self.text(x + 103, top, f"to {r['target']} {r['targetAtom']}", 10, BODY, MUTED)
            self.text(x + COL - 4, top, f"{r['distance']:.3f} Å", 10, BOLD, TEAL, "right")
            self.line(x, top + 15, x + COL, top + 15)

    def structures(self):
        self.plate("structures", "Letters show atoms of each target. Numbers mark the nearest protein "
                   "atom for three selected residues. Dashed lines connect the pairs measured in three dimensions.")
        panels = (
            (L, "m-1lm8", (98, 111, 115), ((-0.491068, -0.862497, 0.122276),
                                          (-0.869173, 0.475737, -0.134950)),
             "VHL and hydroxyproline",
             "VHL chain V recognizes hydroxyproline 564 (HYP) on a short HIF-1α peptide, chain H. "
             "Tyr98 lies closest to its backbone O. Ser111 and His115 approach its side-chain OD1. "
             "Other peptide residues also contact VHL."),
            (RIGHT, "m-7w80", (252, 248, 293), ((0.193060, -0.326293, 0.925344),
                                               (0.286433, 0.920748, 0.264912)),
             "HIF-2α and belzutifan",
             "The inhibitor belzutifan (72Q) occupies a pocket in the PAS-B domain of HIF-2α, chain B. "
             "Met252 helps explain a change in interaction with ARNT. The mouse structure contains protein "
             "fragments. It cannot establish a human variant effect."),
        )
        for x, key, positions, axes, title, desc in panels:
            m = record(self.d["structures"], key)
            self.text(x, 149, title, 14.2, SERIF, MAROON)
            self.text(x, 176, f"{m['pdb']}   /   {m['species']}   /   {m['resolution']:.2f} Å resolution",
                      10.4, BOLD, TEAL)
            self.projection(x, 201, m, positions, axes)
            self.paragraph(x, 484, COL, desc, 10.6, 14)
            self.citations(x, 584, m["refs"])
        self.paragraph(L, 611, WIDTH, "Original projections from the wwPDB archive (CC0 1.0). The two drawings "
                       "use different scales. The tables use deposited numbering and atom names. Å denotes angstroms.",
                       10.2, 13.4, BODY, MUTED)
        self.band(650, "What was measured?", "Each value is the shortest distance between modeled heavy atoms "
                  "in one conformer. Partial residues may miss closer atoms. Connectivity omits bond orders. "
                  "Rounding to 0.001 Å describes the calculation. Proximity alone cannot prove a bond or affinity.",
                  ["m-coords-1lm8", "m-coords-7w80", "m-rights"], 78)

    def cohorts(self):
        self.plate("cohorts", "A project case, a tumor assigned to a histologic group and a gene with both "
                   "measurements represent different units. Begin with the question each table can answer.")
        self.text(L, 148, "TCGA   /   Tumors with assay flags", 15, SERIF, MAROON)
        self.citations(R, 152, ["g-ricketts", "g-s1", "g-terms"], align="right")
        groups = [record(self.d["histology"], f"g-hist-{key}") for key in ("clear", "pap", "chromo")]
        cols = ((231, "Reviewed", "eligible"), (316, "MAF", "maf"), (389, "Copy", "copy"),
                (459, "RNA", "rna"), (535, "All three", "joint"))
        self.rect(L, 181, WIDTH, 22, MAROON)
        self.text(L + 9, 187, "Histology", 10, BOLD, WHITE)
        for x, label, _ in cols:
            self.text(x, 187, label, 10, BOLD, WHITE, "center")
        for i, group in enumerate(groups):
            y = 203 + i * 23
            self.text(L + 9, y + 6, group["histology"], 10.5, BOLD, INK)
            for x, _, key in cols:
                self.text(x, y + 6, group[key], 10.5, BODY, INK, "center")
            self.line(L, y + 23, R, y + 23)
        self.paragraph(L, 285, WIDTH, "The Methods report 804 exomes. The mutation annotation file (MAF) "
                       "inclusion flags in Table S1 total 803. Requiring copy number and messenger RNA narrows the "
                       "set further. Papillary subgroups are already included. A file flag cannot prove coverage "
                       "at a specific gene.", 10.5, 13.7)
        self.text(L, 348, "CPTAC   /   Genes with RNA and protein data", 15, SERIF, MAROON)
        self.citations(R, 351, ["b-p31675502", "g-s4"], align="right")
        self.paragraph(L, 375, WIDTH, "The main protein comparison includes 103 tumors and 80 adjacent tissues. "
                       "The correlation analysis uses 103 tumors and 72 adjacent tissues. The Results mention 7,027 "
                       "pairs. The Methods and the named genes in Table S4 give 7,026.", 10.5, 13.7)
        self.text(L, 436, "Gene set", 10, BOLD, INK)
        self.text(243, 436, "Genes", 10, BOLD, INK, "right")
        self.text(363, 436, "Median correlation", 10, BOLD, MUTED, "center")
        self.text(477, 436, "Tumor", 10, BOLD, TEAL, "center")
        self.text(541, 436, "Adjacent", 10, BOLD, PLUM, "center")
        for j in range(-1, 5):
            x = 308 + j * 33
            self.line(x, 453, x, 562, MUTED if not j else LINE)
            self.text(x, 571, f"{j * 0.2:.1f}", 9, BODY, MUTED, "center")
        for i, suffix in enumerate(("all-genes", "oxidative-phosphorylation", "glycolysis", "ribosome")):
            row = record(self.d["programs"], "g-set-" + suffix)
            y = 464 + i * 29
            self.text(L, y - 4, row["name"], 10.3)
            self.text(243, y - 4, f"{row['genes']:,}", 10.3, BODY, INK, "right")
            a, b = row["tumorMedian"], row["normalMedian"]
            self.line(308 + a * 165, y, 308 + b * 165, y, MUTED, 1.2)
            self.dot(308 + a * 165, y, 4.5, TEAL)
            self.dot(308 + b * 165, y, 4.1, WHITE, PLUM, 2)
            self.text(477, y - 4, f"{a:.2f}", 10.3, BOLD, TEAL, "center")
            self.text(541, y - 4, f"{b:.2f}", 10.3, BOLD, PLUM, "center")
        self.paragraph(L, 599, WIDTH, "For each gene, Spearman’s correlation compares how specimens rank "
                       "by RNA and protein. The filled point shows the median in tumors and the open point in "
                       "adjacent kidney. These cross-sectional data cannot show a change over time. Gene sets can overlap.",
                       10.5, 13.7)
        self.line(L, 666, R, 666, TEAL, 1.2)
        self.paragraph(L, 678, WIDTH, "Data from the TCGA Research Network and CPTAC. Counts and medians derived "
                       "from Ricketts et al. (2018), Table S1, and Clark et al. (2019), Table S4. Both tables carry "
                       "the Creative Commons Attribution 4.0 license.", 9.6, 12.7, BODY, MUTED)
        self.text(L, 715, "CC BY 4.0", 9.6, BOLD, TEAL, link="https://creativecommons.org/licenses/by/4.0/")

    def continuation(self, n, x, y, which=6):
        self.text(x, y, f"CHAPTER  {n}   /   P. {self.folio[f'ch{n}']}", 8.9, BOLD, TEAL, link=f"ch{n}")
        return self.section(self.ch[n]["sections"][which], x, y + 19, 10.6)

    def hazard_plot(self, top, rows):
        """Use a shared log scale within one trial. Plot its reported estimates and limits."""
        def position(ratio):
            return 248 + 190 * log(ratio / 0.4) / log(4)

        self.text(L, top, "Comparison", 10, BOLD, INK)
        self.text(343, top, "Hazard ratio  /  log scale", 10, BOLD, TEAL, "center")
        self.text(R, top, "HR  (95% CI)", 10, BOLD, INK, "right")
        for value in (0.4, 0.6, 1, 1.6):
            x = position(value)
            self.line(x, top + 18, x, top + 79, PLUM if value == 1 else LINE, 1)
            self.text(x, top + 86, f"{value:.1f}", 9, BODY, MUTED, "center")
        for i, (trial, label) in enumerate(rows):
            row = record(self.d["trials"], trial)
            interval = re.search(r"HR ([\d.]+) \(95% CI ([\d.]+)-([\d.]+)\)", display(row["uncertainty"]))
            est, lo, hi = interval.groups()
            dot, start, end = map(lambda value: position(float(value)), (est, lo, hi))
            y = top + 32 + i * 32
            self.text(L, y - 5, label, 10.6)
            self.line(start, y, end, y, TEAL, 2)
            for x in (start, end):
                self.line(x, y - 4, x, y + 4, TEAL, 1.5)
            self.dot(dot, y, 4.7, TEAL, WHITE, 0.7)
            self.text(R, y - 5, f"{est} ({lo}-{hi})", 10.2, BOLD, INK, "right")

    def surgery(self):
        self.plate("surgery", "A follow-up schedule describes how to look for recurrence. An adjuvant trial "
                   "tests whether assigning treatment after resection changes an outcome.")
        self.continuation(24, L, 153)
        self.continuation(25, RIGHT, 153)
        self.line(L, 392, R, 392, TEAL, 1.2)
        self.text(L, 407, "RAMPART   /   One shared monitoring group", 15, SERIF, MAROON)
        self.citations(R, 411, record(self.d["trials"], "c-rampart-combo")["refs"], align="right")
        self.paragraph(L, 436, WIDTH, "Each disease-free survival comparison uses the same 340 participants "
                       "assigned to monitoring. Each active group included 225 participants.", 10.5, 13.7)
        self.hazard_plot(482, [("c-rampart-combo", "Durvalumab + tremelimumab"),
                               ("c-rampart-mono", "Durvalumab alone")])
        self.paragraph(L, 595, WIDTH, "The protocol counts local recurrence, a new primary RCC, distant metastasis or death. "
                       "Bars mark 95% confidence intervals. A ratio of 1 represents equal hazards.",
                       10.5, 13.5, BODY, MUTED)
        final = record(self.d["trials"], "c-kn564-final-os")
        self.band(648, "A separate study   /   KEYNOTE-564", "The seven-year overall survival estimates for "
                  "pembrolizumab versus placebo were 82.3% and 76.6%. The complete ESMO 2026 abstract was "
                  "restricted. Detailed rates and intervals rely on meeting coverage. An investigator confirmed "
                  "the hazard ratios.", final["refs"], 80)

    def rare(self):
        self.plate("rare", "What can the same treatment across two disease cohorts reveal? What about different "
                   "treatments in separate single-arm studies? Neither design randomizes the comparison.")
        self.continuation(29, L, 149)
        self.continuation(29, RIGHT, 149, 7)
        self.line(L, 390, R, 390, TEAL, 1.2)
        self.text(L, 405, "NCI   /   Two cohorts receiving the same drugs", 15, SERIF, MAROON)
        self.citations(R, 409, record(self.d["trials"], "c-hlrcc")["refs"], align="right")
        self.paragraph(L, 437, WIDTH, "Each dot represents one participant. Filled dots count confirmed complete "
                       "or partial responses to bevacizumab plus erlotinib. Open dots count the rest of that cohort.",
                       10.5, 13.7)
        for x, key, name in ((L, "c-hlrcc", "HLRCC-associated papillary RCC"),
                             (RIGHT, "c-sporadic", "Sporadic papillary RCC")):
            row = record(self.d["trials"], key)
            self.rect(x, 481, COL, 135, PAPER)
            self.text(x + 12, 495, name, 11.2, BOLD, PLUM)
            for j in range(row["total"]):
                self.dot(x + 19 + j % 15 * 15.5, 529 + j // 15 * 16.5, 4.9,
                         TEAL if j < row["positive"] else WHITE, TEAL, 1)
            self.text(x + 12, 587, f"{row['positive']} / {row['total']}", 13, BOLD, TEAL)
            self.text(x + COL - 12, 589, row["uncertainty"].rstrip("."), 10, BOLD, MUTED, "right")
        self.band(642, "Whose safety data?", "Across both groups, 43 of 83 participants had a treatment-related "
                  "adverse event of grade 3 or higher. This count combines the two cohorts. The response counts "
                  "above keep their study-defined populations separate.", ["c-40532152", "c-fh-reg"], 86)

    def comparison(self):
        self.plate("comparison", "Keep the background treatment, prior exposure and endpoint attached to each "
                   "estimate. A change in any one of them may change the question.")
        self.continuation(27, L, 150)
        self.continuation(28, RIGHT, 150)
        self.line(L, 384, R, 384, TEAL, 1.2)
        self.text(L, 399, "LITESPARK-012   /   The first-line comparison", 15, SERIF, MAROON)
        self.citations(R, 403, record(self.d["trials"], "c-ls012")["refs"], align="right")
        self.paragraph(L, 428, WIDTH, "The trial assigned 560 participants to add belzutifan, 562 to add quavonlimab and "
                       "566 to the control doublet. The plot compares adding belzutifan with the doublet alone at the "
                       "4 February 2026 cutoff.", 10.5, 13.7)
        self.hazard_plot(468, [("c-ls012", "Progression-free survival"),
                               ("c-ls012-os", "Overall survival")])
        self.paragraph(L, 577, WIDTH, "Both 95% confidence intervals include 1. These results leave uncertainty "
                       "about the size and direction of an effect. They do not establish equivalent outcomes.",
                       10.4, 13.4, BODY, MUTED)
        section = self.ch[30]["sections"][6]
        self.rect(L, 614, WIDTH, 114, MINT)
        self.text(L + 12, 623, "30   /   " + section["title"], 10.5, BOLD, TEAL, link="ch30")
        self.citations(R - 12, 625, section["refs"], align="right")
        self.paragraph(L + 12, 642, WIDTH - 24, section["text"], 10.2, 12.7)


def build_guide(data: dict) -> bytes:
    register_fonts()
    stream = BytesIO()
    guide = Guide(data, stream)
    guide.cover()
    guide.contents()
    guide.index()
    for number in [0, *guide.ch]:
        if number:
            guide.chapter(number)
        for key, _ in PLATES.get(number, ()):
            getattr(guide, key)()
    for i in range(0, len(data["cases"]), 2):
        guide.cases(i)
    for i, entries in enumerate(guide.refs):
        guide.bibliography(i, entries)
    guide.pdf.save()
    return stream.getvalue()


if __name__ == "__main__":
    from build import read_data

    output = Path(__file__).resolve().parent / "output" / "pdf" / "RCC-reference-guide.pdf"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(build_guide(read_data()))
