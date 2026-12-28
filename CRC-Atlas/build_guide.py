"""Render the CRC Atlas reference guide from the reader's resolved evidence."""

from io import BytesIO
from math import ceil, cos, hypot, pi, sin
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
BODY, BOLD, SERIF, ITALIC = "CRCSans", "CRCBold", "CRCSerif", "CRCItalic"
PAPER, WHITE = "#FCFAF4", "#FFFFFF"
INK, MUTED, LINE = "#172F3E", "#526272", "#C6D0D3"
BLUE, NAVY, ICE = "#214A78", "#193951", "#E6EFF5"
TEAL, MINT = "#075D57", "#E2F0E9"
RUST, ROSE, OCHRE, SAND = "#9B3F21", "#F9E6DD", "#BE7631", "#FAF0D8"

PARTS = (
    "Anatomy and diagnosis", "How tumors arise", "Tests and study populations",
    "Localized colon cancer", "Rectal cancer", "Advanced disease",
)
# Insert each illustration after the relevant chapter. The opening precedes chapter 1.
PLATES = {
    0: ("opening", "Two tumors, two starting points"),
    1: ("layers", "From the lumen to the outer surface"),
    2: ("screening", "What does a positive test mean?"),
    7: ("wnt", "How APC changes the WNT signal"),
    13: ("stains", "Which nuclei should stain?"),
    15: ("cohorts", "Who enters the analysis?"),
    16: ("mixture", "When the cell mixture changes"),
    17: ("structure", "Two numbers for one EGFR residue"),
    18: ("blood", "A signal before a scan"),
    21: ("colon_trial", "After colon surgery"),
    25: ("pelvis", "The tissue around the rectum"),
    29: ("response", "A response that lasts a year"),
    34: ("targets", "Which alteration and which setting?"),
}
TRANSLATE = str.maketrans("–—‑−₂", "----2")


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


def display(s):
    return str(s).translate(TRANSLATE)


def measure(s, font, size):
    return pdfmetrics.stringWidth(display(s), font, size)


def wrap(s, width, font, size):
    return simpleSplit(display(s), font, size, width)


def record(rows, key):
    return next(row for row in rows if row["id"] == key)


def path(c, points, fill=None, stroke=None, weight=1):
    line = c.beginPath()
    line.moveTo(*points[0])
    for xy in points[1:]:
        if len(xy) == 2:
            line.lineTo(*xy)
        else:
            line.curveTo(*xy)
    if fill:
        line.close()
        c.setFillColor(HexColor(fill))
    if stroke:
        c.setStrokeColor(HexColor(stroke))
        c.setLineWidth(weight)
    c.drawPath(line, fill=int(bool(fill)), stroke=int(bool(stroke)))
    return line


def tube(c, points, width, colors):
    for shade, factor in zip(colors, (1, 0.81, 0.35)):
        path(c, points, stroke=shade, weight=width * factor)


def reference_pages(sources):
    """Keep locators with titles and balance unused space across the shortest book."""
    entries = []
    for i, row in enumerate(sources, 1):
        name = f"{row['author']} ({row['year']}) · {row['title']}"
        title = wrap(name, WIDTH - 43, BOLD, 9)
        locator = wrap(row["locator"], WIDTH - 43, BODY, 9)
        entries.append((i, row, title, locator, len(title) + len(locator)))
    best = [(0, 0, 0)]
    for end in range(1, len(entries) + 1):
        used = 0
        options = []
        for start in range(end - 1, -1, -1):
            used += entries[start][4] * 11 + 7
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
    """Layout uses points from the upper left. PDF drawing uses the lower left."""

    def __init__(self, data, stream):
        self.d = data
        self.ch = {item["number"]: item for item in data["chapters"]}
        self.source_number = {row["id"]: i for i, row in enumerate(data["sources"], 1)}
        self.refs = reference_pages(data["sources"])
        self.plates = dict(PLATES.values())
        self.layouts = {n: self.chapter_parts(row) for n, row in self.ch.items()}
        self.case_groups = self.plan_cases()
        self.case_pages = {}
        self.pages = {"cover": "Colorectal cancer", "contents": "Chapters",
                      "index": "Figures, cases and sources"}
        for n in [0, *self.ch]:
            if n:
                self.pages[f"ch{n}"] = f"{n:02}   {self.ch[n]['title']}"
                if len(self.layouts[n]) > 1:
                    self.pages[f"ch{n}more"] = f"{n:02}   {self.ch[n]['title']} (continued)"
            if n in PLATES:
                key, label = PLATES[n]
                self.pages[key] = label
        for i, heights, _ in self.case_groups:
            for j in range(i, i + len(heights)):
                self.case_pages[j] = f"cases{i}"
            self.pages[f"cases{i}"] = f"Cases {i+1:02} and {i+2:02}" if len(heights) > 1 else f"Case {i+1:02}"
        for i, entries in enumerate(self.refs):
            self.pages[f"refs{i}"] = f"Sources {entries[0][0]}-{entries[-1][0]}"
        self.folio = {key: n for n, key in enumerate(self.pages, 1)}
        self.pdf = Canvas(stream, pagesize=letter, pageCompression=1, invariant=1,
                          initialFontName=BODY, lang="en-US")
        self.pdf.setTitle("Colorectal cancer | CRC Atlas reference guide")
        self.pdf.setAuthor("CRC Atlas")
        self.pdf.setSubject(f"Adult colorectal adenocarcinoma · Evidence through {DATE}")
        self.pdf.setCreator("CRC Atlas")
        self.pdf.setDateFormatter(lambda *_: "D:20261228120000Z")
        self.pdf.setViewerPreference("DisplayDocTitle", "true")
        self.page_key = ""

    def rect(self, x, y, w, h, fill):
        self.pdf.setFillColor(HexColor(fill))
        self.pdf.rect(x, H - y - h, w, h, fill=1, stroke=0)

    def line(self, x, y, x2, y2, color=LINE, weight=0.7):
        self.pdf.setStrokeColor(HexColor(color))
        self.pdf.setLineWidth(weight)
        self.pdf.line(x, H - y, x2, H - y2)

    def oval(self, x, y, rx, ry, fill, stroke=None, weight=1):
        self.pdf.setFillColor(HexColor(fill))
        if stroke:
            self.pdf.setStrokeColor(HexColor(stroke))
            self.pdf.setLineWidth(weight)
        self.pdf.ellipse(x - rx, H - y - ry, x + rx, H - y + ry, fill=1, stroke=int(bool(stroke)))

    def dot(self, x, y, radius, fill, stroke=None, weight=1):
        self.oval(x, y, radius, radius, fill, stroke, weight)

    def link(self, key, x, y, w, h):
        box = (x, H - y - h, x + w, H - y)
        if key.startswith(("https://", "http://")):
            self.pdf.linkURL(key, box, thickness=0, relative=0)
        else:
            self.pdf.linkRect("", key, Rect=box, thickness=0, relative=0)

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

    def citations(self, x, y, refs, size=8.5, align="left", paint=True):
        labels = [f"[{self.source_number[r]}]" for r in dict.fromkeys(refs)]
        width = sum(measure(t, BOLD, size) + 3 for t in labels) - 3
        if align == "right":
            x -= width
        if paint:
            for t in labels:
                x = self.text(x, y, t, size, BOLD, TEAL, link="ref" + t[1:-1]) + 3
        return width

    def page(self, key, heading="", section=""):
        pdf = self.pdf
        if key != "cover":
            pdf.showPage()
        number = pdf.getPageNumber()
        self.page_key = key
        if number != self.folio[key]:
            raise ValueError(f"Incorrect print order at {key}")
        pdf.bookmarkPage(key)
        pdf.addOutlineEntry(self.pages[key], key)
        if key == "cover":
            return
        self.text(L, 23, "CRC   /   ATLAS", 9.6, BOLD, BLUE, link="cover")
        self.text(L + 92, 23, heading.upper(), 9, BOLD, MUTED)
        self.text(R, 23, section, 9.4, BOLD, RUST, "right")
        self.line(L, 43, R, 43)
        self.line(L, 741, R, 741)
        self.text(L, 753, f"Evidence through {DATE}", 8.8, BODY, MUTED)
        self.text(R - 193, 753, "Chapters", 9.2, BOLD, TEAL, "right", "contents")
        self.text(R - 100, 753, "Figures & cases", 9.2, BOLD, TEAL, "right", "index")
        self.text(R - 45, 753, "Sources", 9.2, BOLD, TEAL, "right", "refs0")
        self.text(R, 749, f"{number:02}", 14, SERIF, BLUE, "right")

    def plate(self, key, intro):
        index = list(self.plates).index(key) + 1
        self.page(key, "Illustrated notes", f"FIGURE   {index:02}")
        self.text(L, 58, self.plates[key], 24.5, SERIF, NAVY)
        return self.paragraph(L, 95, WIDTH, intro, 11.6, 15.5, BODY, MUTED)

    def band(self, y, title, s, refs=(), height=85):
        self.rect(L, y, WIDTH, height, MINT)
        self.rect(L, y, 3, height, TEAL)
        self.text(L + 14, y + 11, title, 11.4, BOLD, TEAL)
        if refs:
            self.citations(R - 14, y + 13, refs, align="right")
        end = self.paragraph(L + 14, y + 30, WIDTH - 28, s, 10.5, 13.5)
        if end > y + height - 2:
            raise ValueError(f"Caption too long on page {self.pdf.getPageNumber()}")

    def subhead(self, y, name, refs):
        self.text(L, y, name, 16.3, SERIF, NAVY)
        self.citations(R, y + 4, refs, align="right")
        self.line(L, y + 26, R, y + 26)

    def figure_link(self, key, x, y, text):
        self.text(x, y, f"{text}   /   p. {self.folio[key]}", 9.8, BOLD, BLUE, link=key)


    def contents(self):
        self.page("contents", "Reading guide", "CONTENTS")
        self.text(L, 59, "Colorectal cancer", 30, SERIF, NAVY)
        self.text(L, 102, "Select a title to read a chapter. Numbered citations open the corresponding source record.",
                  11.3, BODY, MUTED)
        for i, title in enumerate(PARTS):
            x = L if i < 3 else RIGHT
            y = 137 + (i % 3) * 191
            self.line(x, y, x + COL, y, BLUE, 1.2)
            self.text(x, y + 9, f"{i + 1}", 15, SERIF, RUST)
            self.text(x + 23, y + 9, title, 14.4, SERIF, NAVY)
            for j, n in enumerate(range(i * 6 + 1, i * 6 + 7)):
                self.index_row(x, y + 37 + 25 * j, n, self.ch[n]["title"], f"ch{n}")
        self.figure_link("index", L, 718, "Figures, cases and sources")
        self.text(R, 718, "Fictional cases for education", 9.6, BODY, MUTED, "right")

    def index_row(self, x, y, n, name, key, link=None):
        rows = wrap(name, COL - 52, BODY, 10.1)
        self.text(x, y, f"{n:02}", 9.8, BOLD, RUST)
        self.lines(x + 23, y, rows, 10.1, 11.9)
        self.text(x + COL, y, self.folio[key], 10.1, BOLD, BLUE, "right")
        self.link(link or key, x - 1, y - 2, COL + 2, 24)

    def index(self):
        self.page("index", "Reading guide", "FIND A TOPIC")
        self.text(L, 59, "Figures, cases and sources", 28, SERIF, NAVY)
        self.text(L, 100, "Start with the two opening cases or follow a question through the study records.",
                  11.3, BODY, MUTED)
        for x, title in ((L, "Illustrated notes"), (RIGHT, "Fictional case histories")):
            self.line(x, 132, x + COL, 132, BLUE, 1.2)
            self.text(x, 142, title, 15.3, SERIF, NAVY)
        for i, (key, title) in enumerate(self.plates.items()):
            self.index_row(L, 171 + i * 25, i + 1, title, key)
        for i, case in enumerate(self.d["cases"]):
            self.index_row(RIGHT, 171 + i * 25, i + 1, case["name"], self.case_pages[i], f"case{i}")
        self.line(L, 499, R, 499, BLUE, 1.2)
        self.text(L, 511, "Source numbers", 15.3, SERIF, NAVY)
        self.text(R, 514, "Select a range to reach the reference list.", 10.4, BODY, MUTED, "right")
        across = max(3, ceil(len(self.refs) / 6))
        stride = (WIDTH + 21) / across
        rows = ceil(len(self.refs) / across)
        for i, entries in enumerate(self.refs):
            x, y = L + i // rows * stride, 545 + i % rows * 22
            key = f"refs{i}"
            self.line(x, y - 4, x + stride - 21, y - 4)
            self.text(x, y, f"{entries[0][0]}-{entries[-1][0]}", 10.3, BODY)
            self.text(x + stride - 21, y, self.folio[key], 10, BOLD, BLUE, "right")
            self.link(key, x, y - 3, stride - 21, 19)
        self.paragraph(L, 690, WIDTH, "The numbers match the offline atlas. Use its trial records for the precise "
                       "population, comparison, follow-up and safety data. The atlas also contains the quizzes, "
                       "interactive labs and downloadable tables.", 10.6, 14, BODY, MUTED)

    def section(self, row, x, y, size, paint):
        head = wrap(row["title"], COL, BOLD, size + 0.9)
        body = wrap(row["text"], COL, BODY, size)
        lead = size * 1.285
        start = y + len(head) * lead + 4
        end = start + len(body) * lead
        offset = measure(body[-1], BODY, size) + 5
        if offset + self.citations(0, 0, row["refs"], paint=False) > COL:
            end += lead
            offset = 0
        if paint:
            self.lines(x, y, head, size + 0.9, lead, BOLD, BLUE)
            self.lines(x, start, body, size, lead)
            self.citations(x + offset, end - lead + (size - 8.5) * 0.78, row["refs"])
        return end

    def chapter_layout(self, row, sections):
        title_size = max(19.5, min(24, (WIDTH - 63) / measure(row["title"], SERIF, 1)))
        title = wrap(row["title"], WIDTH - 62, SERIF, title_size)
        question = wrap(row["question"], WIDTH - 62, ITALIC, 12.1)
        start = 63 + len(title) * (title_size + 3) + 8
        top = start + len(question) * 15.5 + 21
        summary = wrap(row["takeaway"], WIDTH - 28, BODY, 10.7)
        bottom = 728 - (37 + len(summary) * 13.8)
        for size in (11.4, 11.2, 11, 10.8, 10.6, 10.4, 10.2, 10, 9.8, 9.6):
            heights = [self.section(s, 0, 0, size, False) for s in sections]
            options = []
            for split in range(1, len(sections)):
                left, right = heights[:split], heights[split:]
                used = max(sum(col) + 13 * len(col) for col in (left, right))
                if used <= bottom - top:
                    options.append((used, split))
            if options:
                _, split = min(options)
                return (sections, split, heights, size, title, title_size, question,
                        start, top, bottom, summary)
        return None

    def chapter_parts(self, row):
        """A long chapter can continue without compressing the body into fine print."""
        sections = row["sections"]
        single = self.chapter_layout(row, sections)
        if single:
            return [single]
        split = (len(sections) + 1) // 2
        pages = [self.chapter_layout(row, part) for part in (sections[:split], sections[split:])]
        if not all(pages):
            raise ValueError(f"Reflow chapter {row['number']} before printing")
        return pages

    def reading_check(self, quiz, x, top, width, bottom):
        answer = quiz["choices"][quiz["correct"]].rstrip(".") + ". " + quiz["explanation"]
        question = wrap(quiz["question"], width - 25, BOLD, 10.4)
        body = wrap(answer, width - 25, BODY, 10.4)
        height = 40 + (len(question) + len(body)) * 13.4
        if top + height > bottom:
            return
        self.rect(x, top, width, height, SAND)
        self.text(x + 12, top + 10, "READING CHECK", 8.9, BOLD, RUST)
        self.citations(x + width - 12, top + 10, quiz["refs"], align="right")
        y = self.lines(x + 12, top + 26, question, 10.4, 13.4, BOLD)
        self.lines(x + 12, y + 5, body, 10.4, 13.4)

    def chapter(self, n):
        pages = self.layouts[n]
        for i, layout in enumerate(pages):
            sections, split, heights, size, title, title_size, question, start, top, bottom, summary = layout
            key = f"ch{n}" if i == 0 else f"ch{n}more"
            status = f"CHAPTER   {n:02}"
            if len(pages) > 1:
                status += f"   /   {i + 1} of {len(pages)}"
            self.page(key, PARTS[(n - 1) // 6], status)
            self.text(L, 58, f"{n:02}", 34, SERIF, RUST)
            self.lines(L + 62, 63, title, title_size, title_size + 3, SERIF, NAVY)
            self.lines(L + 62, start, question, 12.1, 15.5, ITALIC, TEAL)
            self.line(L, top - 12, R, top - 12)
            ends = {}
            for x, a, b in ((L, 0, split), (RIGHT, split, len(sections))):
                gap = min(28, (bottom - top - sum(heights[a:b])) / (b - a))
                y = top
                for section in sections[a:b]:
                    y = self.section(section, x, y, size, True) + gap
                ends[x] = y - gap
            if i + 1 < len(pages):
                self.reading_check(self.ch[n]["quizzes"][i], L, max(ends.values()) + 25, WIDTH, 698)
                self.figure_link(f"ch{n}more", L, 714, "Continue reading")
                continue
            if len(sections) % 2:
                x = min(ends, key=ends.get)
                self.reading_check(self.ch[n]["quizzes"][i], x, ends[x] + 25, COL, bottom - 13)
            self.rect(L, bottom, WIDTH, 728 - bottom, MINT)
            self.rect(L, bottom, 3, 728 - bottom, TEAL)
            self.text(L + 14, bottom + 10, "TAKEAWAY", 9, BOLD, TEAL)
            if n in PLATES:
                key, name = PLATES[n]
                self.text(R - 14, bottom + 9, f"{name}   /   p. {self.folio[key]}",
                          9.4, BOLD, TEAL, "right", key)
            self.lines(L + 14, bottom + 27, summary, 10.7, 13.8)

    def case(self, i, y, size, paint):
        row = self.d["cases"][i]
        lead = size * 1.25
        if paint:
            self.pdf.bookmarkHorizontalAbsolute(f"case{i}", H - y + 9)
            self.text(L, y, f"{i + 1:02}", 14.1, SERIF, RUST)
            self.text(L + 27, y, row["name"], 14.1, SERIF, NAVY)
            self.citations(R, y + 4, row["refs"], align="right")
            self.text(L, y + 22, row["question"], 10.3, BOLD, INK)
            self.rect(L, y + 41, WIDTH, 18, ICE)
        cols = [(L + 5, 73, "time", "STAGE"), (L + 89, 205, "observation", "OBSERVATION"),
                (L + 306, 221, "interpretation", "INTERPRETATION")]
        if paint:
            for x, _, _, head in cols:
                self.text(x, y + 46, head, 8.6, BOLD, BLUE)
        y += 59
        for stage in row["stages"]:
            end = y
            for x, w, key, _ in cols:
                font = BOLD if key == "time" else BODY
                color = BLUE if key == "time" else INK
                rows = wrap(stage[key], w, font, size)
                if paint:
                    self.lines(x, y + 5, rows, size, lead, font, color)
                end = max(end, y + len(rows) * lead + 8)
            y = end
            if paint:
                self.line(L, y, R, y)
        y += 7
        for key, title in (("conclusion", "Reading"), ("limitation", "Limit")):
            lines = wrap(row[key], WIDTH - 65, BODY, size)
            if paint:
                self.text(L + 5, y, title, size, BOLD, RUST)
                self.lines(L + 62, y, lines, size, lead)
            y += len(lines) * lead + 4
        return y - 4

    def plan_cases(self):
        groups = []
        i = 0
        while i < len(self.d["cases"]):
            if i + 1 < len(self.d["cases"]):
                for size in (10.2, 10, 9.8, 9.6, 9.4, 9.2):
                    h = [self.case(j, 0, size, False) for j in (i, i + 1)]
                    if sum(h) <= 652:
                        groups.append((i, h, size))
                        break
                if groups and groups[-1][0] == i:
                    i += 2
                    continue
            groups.append((i, [self.case(i, 0, 11.7, False)], 11.7))
            i += 1
        return groups

    def cases(self, i, heights, size):
        label = "CASES" if len(heights) == 2 else "CASE"
        suffix = "   /   ".join(f"{j + 1:02}" for j in range(i, i + len(heights)))
        self.page(f"cases{i}", "Fictional case histories", f"{label}   {suffix}")
        gap = (698 - sum(heights)) / (2 * len(heights))
        y = 43
        for j in range(i, i + len(heights)):
            if j != i:
                self.line(L, y, R, y, BLUE, 1.4)
            y = self.case(j, y + gap, size, True) + gap

    def bibliography(self, i, entries):
        key = f"refs{i}"
        self.page(key, "Reference list", f"SOURCES   /   {i + 1:02}")
        self.text(L, 56, self.pages[key], 19, SERIF, NAVY)
        self.text(R, 63, "Select a title to open its source online", 9.4, BODY, MUTED, "right")
        y = 87
        gap = (644 - sum(row[4] * 11 for row in entries)) / len(entries)
        for n, row, title, locator, _ in entries:
            self.pdf.bookmarkHorizontalAbsolute(f"ref{n}", H - y + 6)
            self.line(L, y, R, y)
            y += gap / 2 + 0.5
            self.text(L, y, f"[{n}]", 9.3, BOLD, BLUE)
            end = self.lines(L + 43, y, title, 9, 11, BOLD, TEAL)
            self.link(row["url"], L + 43, y - 1, WIDTH - 43, end - y + 1)
            y = self.lines(L + 43, end, locator, 9, 11) + gap / 2 - 0.5


    def bowel(self, x, y, scale):
        """Draw the anterior view using the same fold positions as the reader."""
        folds = [
            (164, 367, 33), (162, 331, 34), (155, 303, 31), (158, 267, 30), (154, 236, 31),
            (156, 199, 30), (151, 165, 29), (151, 133, 27), (166, 110, 25), (194, 110, 24),
            (221, 127, 25), (250, 143, 25), (281, 154, 25), (315, 159, 25), (349, 154, 24),
            (379, 143, 24), (408, 125, 24), (427, 98, 23), (449, 76, 23), (475, 75, 22),
            (491, 97, 22), (492, 126, 23), (484, 158, 23), (487, 190, 24), (483, 222, 24),
            (488, 254, 23), (484, 285, 23), (488, 316, 23), (481, 345, 22), (467, 371, 21),
            (445, 383, 20), (421, 375, 20), (400, 355, 20), (377, 340, 19), (350, 340, 19),
            (329, 357, 18), (320, 381, 18), (321, 401, 18),
        ]
        pdf = self.pdf
        pdf.saveState()
        pdf.translate(x, H - y)
        pdf.scale(scale, -scale)
        pdf.setLineJoin(1)
        pdf.setLineCap(1)
        ink, light = "#833740", "#FFDEB1"

        def surface(points, start, end):
            shape = path(pdf, points, "#E18969", ink, 2.75)
            pdf.saveState()
            pdf.clipPath(shape, stroke=0)
            tones = ("#993F43", "#C05C52", "#EE9476", "#FFBE97", "#ED8F70", "#A13841")
            pdf.linearGradient(*start, *end, [HexColor(s) for s in tones], [0, .15, .39, .61, .83, 1])
            pdf.restoreState()

        tube(pdf, [(140, 381), (134, 405, 133, 422, 152, 426), (169, 430, 176, 427, 181, 438)],
             14, (ink, "#BF6355", light))
        path(pdf, [(172, 326), (216, 331, 205, 285, 251, 292), (247, 328),
                   (211, 317, 238, 359, 184, 361)], "#EEAE86", "#883F3F", 2)
        path(pdf, [(251, 292), (268, 294, 261, 330, 247, 328),
                   (231, 325, 233, 291, 251, 292)], "#F9BF98", "#9F5544", 1.7)
        path(pdf, [(250, 298), (258, 299, 254, 322, 247, 321),
                   (239, 320, 241, 297, 250, 298)], "#873639")
        path(pdf, [(198, 333), (215, 329, 217, 311, 231, 305)], stroke=light, weight=4)
        for px, py, angle in (
            (194, 275, -95), (196, 268, -87), (181, 173, -90), (239, 177, -24), (251, 182, 8),
            (270, 191, -6), (341, 183, 3), (347, 182, 15), (378, 177, -12), (416, 153, 3),
            (455, 181, 109), (454, 209, 65), (455, 216, 70), (458, 295, 101), (455, 305, 83),
            (405, 392, -34), (399, 386, 28), (355, 363, -5),
        ):
            pdf.saveState()
            pdf.translate(px, py)
            pdf.rotate(angle)
            path(pdf, [(0, -16), (0, 4, 13, 7, 7, 17), (5, 22, -2, 22, -5, 18),
                       (-14, 18, -13, 8, -10, 5), (-6, -14)], "#F7CD89", "#BA7B3B", 1.3)
            path(pdf, [(-6, 6), (-9, 12, -7, 16, -5, 17)], stroke="#FFF1B9", weight=2)
            pdf.restoreState()
        surface([(300, 463), (305, 477, 306, 481, 303, 493), (321, 500, 329, 497, 336, 493),
                 (332, 459)], (299, 464), (336, 464))
        path(pdf, [(303, 493), (316, 489, 321, 489, 336, 493), (333, 498, 316, 500, 303, 493)], ink)
        surface([(303, 396), (305, 406, 302, 414, 296, 421), (283, 437, 286, 456, 302, 471),
                 (310, 477, 326, 477, 333, 471), (350, 452, 349, 434, 339, 419),
                 (335, 411, 336, 405, 339, 396)], (286, 432), (348, 432))
        path(pdf, [(294, 430), (302, 439, 312, 441, 329, 438), (311, 445, 301, 442, 294, 430)],
             "#BE5C50")
        path(pdf, [(336, 452), (332, 459, 322, 459, 307, 456),
                   (324, 465, 334, 461, 336, 452)], "#AE544C")
        path(pdf, [(321, 409), (317, 416, 314, 420, 311, 430)], stroke=light, weight=4)
        surface([(131, 369), (119, 418, 198, 424, 197, 365)], (129, 370), (198, 370))
        path(pdf, [(168, 367), (165, 382, 155, 385, 151, 390)], stroke=light, weight=4.3)

        def edge(index, side, along=0):
            a = folds[max(0, index - 1)]
            b = folds[min(len(folds) - 1, index + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            length = hypot(dx, dy)
            cx, cy, r = folds[index]
            return (cx + (along * dx - dy * side * r) / length,
                    cy + (along * dy + dx * side * r) / length)

        for i in range(len(folds) - 1):
            j = i + 1
            length = hypot(folds[i][0] - folds[j][0], folds[i][1] - folds[j][1])

            def side_curve(a, b, side):
                start, end = edge(a, side), edge(b, side)
                span = hypot(start[0] - end[0], start[1] - end[1])
                bulge = side * (1 + min(.41, .007 * span + .003 * length) * (.97 + .2 * cos(i * 2 + side)))
                return (*edge(a, bulge, (b - a) * span * .3), *edge(b, bulge, (a - b) * span * .3), *end)

            def fold(n, direction):
                d = 6 + sin(n * 1.6) * 3
                return (*edge(n, -.35 * direction, d * .66), *edge(n, .35 * direction, d * .66),
                        *edge(n, direction))

            def midpoint(side):
                a, b = edge(i, side), edge(j, side)
                return (a[0] + b[0]) / 2, (a[1] + b[1]) / 2

            surface([edge(i, -1), side_curve(i, j, -1), fold(j, 1),
                     side_curve(j, i, 1), fold(i, -1)], midpoint(-1.34), midpoint(1.34))
            for side, shade, weight in ((.12, "#C26855", 5.1), (.07, light, 4.2),
                                        (-.57, "#FFBA92", 1.3), (.77, "#F6B48E", 1.8)):
                path(pdf, [edge(i, side, 3), (*edge(i, side * 1.3, length * .4),
                        *edge(j, side * 1.18, -length * .3), *edge(j, side, 2))],
                     stroke=shade, weight=weight)
            path(pdf, [edge(i, -.61, 6), (*edge(i, -.3, 10), *edge(i, -.09, 8), *edge(i, .28, 6))],
                 stroke="#FFD1AE", weight=1.5)
        pdf.restoreState()

    def cover(self):
        self.page("cover")
        self.rect(0, 0, W, H, PAPER)
        self.line(L, 50, R, 50, BLUE, 1)
        self.text(L, 28, "CRC   /   ATLAS", 11.3, BOLD, BLUE)
        self.text(R, 29, "ILLUSTRATED REFERENCE GUIDE", 9.6, BOLD, MUTED, "right")
        end = self.text(L - 1, 78, "Colorectal", 58, SERIF, NAVY)
        self.text(end + 13, 78, "cancer", 58, ITALIC, RUST)
        self.text(L, 157, "Two tumors have the same repair defect.", 16.2, SERIF, NAVY)
        self.text(L, 180, "What counts as success?", 17, ITALIC, TEAL)
        self.bowel(64, 191, .75)
        self.line(L, 348, 150, 348, BLUE, 1.1)
        self.line(150, 348, 181, 361, BLUE, 1.1)
        self.text(L, 299, "A   /   COLON", 10, BOLD, BLUE)
        self.paragraph(L, 316, 101, "Site of the removed primary tumor", 10.4, 13)
        self.line(304, 519, 429, 515, RUST, 1.1)
        self.line(429, 515, R, 515, RUST, 1.1)
        self.text(R, 484, "B   /   RECTUM", 10, BOLD, RUST, "right")
        self.text(R, 500, "Primary tumor in place", 10.4, BODY, INK, "right")
        for letter, x, y, shade in (("A", 180, 361, BLUE), ("B", 304, 519, RUST)):
            self.dot(x, y, 15.5, WHITE, shade, 1.6)
            self.dot(x, y, 12.6, shade)
            self.text(x, y - 6.7, letter, 15, SERIF, WHITE, "center")
        self.text(L, 583, "Front view   /   Two fictional cases", 9.3, BOLD, MUTED)
        self.citations(R, 584, ["b-anatomy"], align="right")
        self.line(L, 607, R, 607)
        self.figure_link("opening", L, 624, "Begin with cases A and B")
        self.figure_link("contents", 246, 624, "Chapters")
        self.figure_link("index", 370, 624, "Figures, cases and sources")
        self.line(L, 652, R, 652)
        self.text(L, 677, "REFERENCE GUIDE", 10, BOLD, RUST)
        self.text(R, 677, f"Evidence through {DATE}", 10.6, BOLD, TEAL, "right")
        self.paragraph(L, 702, WIDTH, "An educational review of adult colon and rectal adenocarcinoma. "
                       "Trials span multiple countries. Screening and selected regulatory decisions use a US context. "
                       "These examples cannot diagnose a person or choose a treatment.", 11, 15.8, BODY, MUTED)

    def opening(self):
        self.plate("opening", "Both stage III cancers show deficient DNA mismatch repair (dMMR). "
                   "Their primary sites and the timing of surgery change what can be observed.")
        for y, chart, color, case, title, study, labels, note in (
            (150, ICE, BLUE, "e-colon", "A   /   After colon surgery", "ATOMIC",
             [("Surgery", "The ascending colon primary is removed."),
              ("Randomization", "Start measuring disease-free survival."),
              ("Follow-up", "Record recurrence or death, or censor at the last eligible assessment.")],
             "There is no intact primary left to shrink. The comparison concerns time to an event in randomized groups."),
            (393, ROSE, RUST, "e-rectum", "B   /   A rectal tumor remains", "AZUR-1",
             [("Last dose", "The rectal primary was initially in place."),
              ("First qualifying exam", "Start at the first assessment after the last dose that shows a complete clinical response."),
              ("12 months later", "Determine whether the clinical response has persisted for a year.")],
             "A sustained clinical response is a follow-up finding. It cannot establish pathological clearance without a resection specimen."),
        ):
            row = record(self.d["cases"], case)
            self.rect(L, y, WIDTH, 37, chart)
            self.text(L + 11, y + 10, title, 15.2, SERIF, color)
            self.text(R - 12, y + 13, study, 10.4, BOLD, color, "right")
            self.line(L + 17, y + 63, R - 12, y + 63, color, 1.1)
            for i, (head, body) in enumerate(labels):
                x = L + 12 + i * 175
                self.dot(x + 6, y + 63, 5, color, WHITE)
                if i == 1:
                    self.oval(x + 6, y + 63, 8.5, 8.5, WHITE, color, 1.8)
                    self.dot(x + 6, y + 63, 5, color)
                self.text(x, y + 80, head, 11, BOLD, color)
                self.paragraph(x, y + 98, 153, body, 10.4, 13.3)
            self.line(L + 12, y + 171, R - 12, y + 171)
            self.paragraph(L + 12, y + 182, 359, note, 10.3, 13.4, BODY, MUTED)
            self.citations(R - 12, y + 185, row["refs"], align="right")
        self.band(641, "The same question to ask of both studies",
                  "What starts the clock, what counts as an event or response, and who has had enough time to qualify? "
                  "The two timelines are schematic. Comparing their percentages would not compare treatments.", height=86)


    def layers(self):
        self.plate("layers", "A section through a covered segment of colon. Read from the lumen outward. "
                   "The thin muscle at the bottom of the mucosa and the deeper muscular wall have different names.")
        x, w = L + 9, 235
        self.text(x + w / 2, 155, "Lumen", 12, ITALIC, MUTED, "center")
        self.rect(x, 182, w, 101, "#F4D2CA")
        for i in range(7):
            a = x + 16 + i * 34
            c = self.pdf
            c.saveState()
            c.translate(a, H - 182)
            c.scale(1, -1)
            path(c, [(-10, 0), (-10, 75), (-10, 86, 10, 86, 10, 75), (10, 0)],
                 stroke="#AF6160", weight=1.3)
            path(c, [(-4, 0), (-4, 72), (-4, 81, 4, 81, 4, 72), (4, 0)], WHITE, "#C78674", .8)
            c.restoreState()
            for j in range(9):
                for sign in (-1, 1):
                    self.oval(a + sign * 8, 187 + 8 * j, 1.5, 2.7, "#78445B")
                    if j % 2:
                        self.dot(a + sign * 5.5, 190 + j * 8, 2.1, "#FFF5DC")
            self.oval(a - 3, 263, 1.8, 1.1, "#78445B")
            self.oval(a + 3, 263, 1.8, 1.1, "#78445B")
        self.rect(x, 272, w, 9, "#AF5360")
        self.line(x, 276, x + w, 276, "#EC9583", 3.6)
        self.rect(x, 281, w, 60, "#FAE1C8")
        for i in range(8):
            t = H - 285 - 7 * i
            path(self.pdf, [(x, t), (x + 60, t - 14, x + 110, t + 11, x + w, t - 1)],
                 stroke="#DFAB8C", weight=.9)
        for a, radius, shade in ((76, 14, "#B9524A"), (110, 10, "#637A96"), (192, 6, "#B9524A")):
            self.oval(x + a, 309, radius + 1, radius * .68, WHITE, shade, 3)
        self.rect(x, 341, w, 42, "#DE786C")
        for i in range(5):
            self.line(x, 345 + i * 8, x + w, 346 + i * 8, "#F0A08C", 6)
            for j in range(4):
                self.oval(x + 19 + 55 * j + 4 * i, 346 + 8 * i, 7.6, 1.25, "#A05058")
        self.rect(x, 383, w, 27, "#C56961")
        for i in range(14):
            for j in range(2):
                a, b = x + 9 + i * 16.7, 390 + 13 * j
                self.oval(a, b, 7.9, 5.9, "#F4A991")
                self.oval(a + 1, b, 2.3, 1.35, "#8D4249")
        self.rect(x, 410, w, 71, "#F0C16F")
        for i in range(10):
            for j in range(4):
                a, b = x + 12 + i * 23.4, 420 + 17 * j
                self.oval(a, b + sin(i), 11.5, 8.9, "#FCE1A8", "#C88949", .6)
        self.rect(x, 481, w, 8, "#A35A56")
        self.line(x, 485, x + w, 485, "#F5C99C", 3.8)
        self.text(x + w / 2, 503, "Outer surface", 12, ITALIC, MUTED, "center")
        labels = [
            (224, 174, "Mucosa", "Straight glands called crypts sit in supporting tissue. The thin muscularis mucosae forms its lower boundary."),
            (308, 253, "Submucosa", "Colorectal carcinoma that invades this layer has passed beyond the mucosa."),
            (368, 321, "Muscularis propria", "A thicker muscle layer surrounds the bowel and moves its contents."),
            (441, 390, "Pericolic tissue", "Outside the muscle, fat and connective tissue contain vessels and regional lymphatic channels."),
            (486, 465, "Serosa", "This drawing shows a covered surface. Other sites have a surgical plane instead."),
        ]
        for site, top, title, note in labels:
            self.dot(x + w - 7, site, 4, BLUE, WHITE)
            self.line(x + w - 5, site, 306, site, BLUE, 1)
            self.line(306, site, 328, top + 6, BLUE, 1)
            self.text(337, top, title, 11.7, BOLD, BLUE)
            self.paragraph(337, top + 18, R - 337, note, 10.35, 13.2)
        self.line(L, 547, R, 547)
        self.text(L, 561, "Anatomical schematic with expanded layers", 10, BODY, MUTED)
        self.citations(R, 562, ["b-anatomy", "b-wall", "b-cap-8"], align="right")
        self.figure_link("ch5", L, 599, "Recognizing invasion")
        self.figure_link("pelvis", RIGHT, 599, "Compare the rectal envelope")
        self.band(640, "Two different surfaces",
                  "A tumor can approach a surgical margin even where there is no serosa to penetrate. "
                  "Read the surface description and the depth of invasion separately.",
                  ["b-wall", "b-cap-8", "b-pelvis"], height=88)

    def screening(self):
        self.plate("screening", "Use a fictional test with 80% sensitivity and 95% specificity. "
                   "Hold both properties constant. Change only how common the target condition is.")
        rows = [r for r in self.d["screening"] if r["sensitivity"] == 80 and r["specificity"] == 95]
        examples = [record(rows, f"e-screen-{n}-80-95") for n in (100, 1000)]
        for x, row in zip((L, RIGHT), examples):
            count, all_people = row["cancers"], row["population"]
            tp = count * row["sensitivity"] // 100
            tn = (all_people - count) * row["specificity"] // 100
            fp, fn = all_people - count - tn, count - tp
            self.text(x, 154, f"{count:,} cancers in {all_people:,} people", 14.7, SERIF, NAVY)
            self.text(x, 182, f"Cancer frequency   {count / all_people:.1%}", 10.3, BOLD, RUST)
            self.rect(x, 208, COL, 30, ICE)
            self.text(x + 9, 218, "Test result", 9.7, BOLD, BLUE)
            self.text(x + 151, 218, "Cancer", 9.7, BOLD, BLUE, "right")
            self.text(x + COL - 9, 218, "No cancer", 9.7, BOLD, BLUE, "right")
            for i, (name, yes, no) in enumerate((("Positive", tp, fp), ("Negative", fn, tn))):
                y = 251 + 37 * i
                self.text(x + 9, y, name, 11, BOLD)
                self.text(x + 151, y, f"{yes:,}", 11.5, BOLD, TEAL, "right")
                self.text(x + COL - 9, y, f"{no:,}", 11.5, BOLD, RUST, "right")
                self.line(x, y + 24, x + COL, y + 24)
            self.text(x, 340, "Among positive results", 13.6, SERIF, NAVY)
            share = tp / (tp + fp)
            self.rect(x, 369, COL, 23, "#C76B40")
            self.rect(x, 369, COL * share, 23, TEAL)
            self.text(x, 405, f"{tp:,} true", 10.1, BOLD, TEAL)
            self.text(x + COL, 405, f"{fp:,} false", 10.1, BOLD, RUST, "right")
            self.text(x, 440, f"{share:.1%}", 26, SERIF, TEAL)
            self.text(x, 478, f"{tp:,} of {tp + fp:,} positive results identify cancer.", 10.6)
        self.line(L, 513, R, 513)
        self.text(L, 531, "The denominator changes", 15.6, SERIF, NAVY)
        self.paragraph(L, 557, WIDTH, "Sensitivity asks what fraction of cancers the test detects. "
                       "Positive predictive value asks what fraction of positive results identify cancer. "
                       "When many more people are free of cancer, even a low false-positive rate can account for most positive tests.",
                       11.1, 15.2)
        exercise = record(self.d["exercises"], "e-ex-screening")
        self.band(635, "After a positive screen",
                  "Diagnostic follow-up determines what caused the result. These examples assume complete reference assessment "
                  "and a binary cancer endpoint. Their inputs do not describe a commercial assay.", exercise["refs"], height=93)

    def wnt(self):
        self.plate("wnt", "Compare three states of the signaling pool of β-catenin. "
                   "Follow each sequence from receptor input to transcription factor activity in the nucleus.")
        rows = [record(self.d["signaling"], key) for key in ("m-crypt-off", "m-crypt-on", "m-apc-off")]
        for i, (row, color, fill) in enumerate(zip(rows, (BLUE, TEAL, RUST), (ICE, MINT, ROSE))):
            y = 147 + 154 * i
            self.text(L, y, row["context"] + "   /   " + row["condition"], 14.3, SERIF, NAVY)
            self.citations(R, y + 3, row["refs"], align="right")
            for j, step in enumerate(row["steps"]):
                x = L + j * 137
                if j:
                    self.line(x - 16, y + 54, x, y + 54, color, 1.35)
                    self.line(x - 5, y + 50, x, y + 54, color, 1.35)
                    self.line(x - 5, y + 58, x, y + 54, color, 1.35)
                self.rect(x, y + 32, 121, 45, fill)
                lines = wrap(step, 109, BOLD, 10.9)
                for k, label in enumerate(lines):
                    self.text(x + 60.5, y + 55 + (k - len(lines) / 2) * 13, label, 10.9, BOLD, color, "center")
            self.paragraph(L, y + 90, WIDTH, row["interpretation"], 10.9, 14.6)
            self.line(L, y + 136, R, y + 136)
        self.text(L, 608, "The arrows indicate a qualitative sequence. No rates or probabilities are implied.", 10.3, BODY, MUTED)
        self.band(644, "What the model leaves open", rows[-1]["limitation"], rows[-1]["refs"], 84)

    def stain_field(self, x, y, control):
        pdf = self.pdf
        self.dot(x, y, 75, "#F3DDD2", "#96837B", 1)
        pdf.saveState()
        clip = pdf.beginPath()
        clip.circle(x, H - y, 74)
        pdf.clipPath(clip, fill=0, stroke=0)
        for dx, dy, angle in ((-42, -31, 33), (35, -3, -27), (-34, 43, 62)):
            pdf.saveState()
            pdf.translate(x + dx, H - y - dy)
            pdf.rotate(angle)
            pdf.setStrokeColor(HexColor("#AFA1B7"))
            for a, b, color in ((28, 38, "#DED5DE"), (13, 22, "#FFF7E9")):
                pdf.setFillColor(HexColor(color))
                pdf.ellipse(-a, -b, a, b, fill=1, stroke=1)
            pdf.setFillColor(HexColor("#495E8D"))
            for i in range(24):
                t = i * pi / 12
                pdf.saveState()
                pdf.translate(21 * cos(t), 30 * sin(t))
                pdf.rotate(i * 15 + 7 * cos(i))
                pdf.ellipse(-5, -2.3, 5, 2.3, fill=1, stroke=0)
                pdf.restoreState()
            pdf.restoreState()
        for dx, dy in ((-69, 16), (-5, 9), (0, -47), (2, -57), (-14, -11),
                       (29, 51), (6, 47), (-4, 20), (4, -35), (17, 38), (54, -49)):
            self.oval(x + dx, y + dy, 4.8, 2.5, "#85421F" if control else "#495E8D")
        pdf.restoreState()

    def stains(self):
        self.plate("stains", "Two fictional tumor sections lack brown nuclear staining for the protein being tested. "
                   "Read the surrounding noncancerous cells before interpreting either field.")
        for x, control, title, subtitle, note in (
            (L, True, "Control stain retained", "A readable loss pattern",
             "Blue tumor nuclei lack the brown reaction. Brown nuclei in nearby noncancerous cells show that the stain worked in this section."),
            (RIGHT, False, "Control stain absent", "An indeterminate result",
             "Both cell groups show only the blue counterstain. The result cannot establish loss in the tumor. Check the material and obtain a valid assay."),
        ):
            self.text(x + COL / 2, 152, title, 15, SERIF, NAVY, "center")
            self.stain_field(x + COL / 2, 267, control)
            self.line(x, 361, x + COL, 361, BLUE, 1)
            self.text(x, 375, subtitle, 11.7, BOLD, BLUE)
            self.paragraph(x, 397, COL, note, 10.8, 14.6)
        row = record(self.d["cases"], "e-family")
        self.subhead(496, "The opening cases", row["refs"])
        self.paragraph(L, 536, WIDTH, "Both patients have the first pattern for MLH1 and PMS2. Tumor nuclei retain "
                       "MSH2 and MSH6. Loss of MLH1 can destabilize PMS2, so the two missing stains can have a common cause.",
                       11, 15.1)
        self.figure_link("ch12", L, 599, "Inherited susceptibility")
        self.figure_link("ch13", RIGHT, 599, "Resolving discordance")
        self.band(640, "Tumor phenotype and inherited risk",
                  "The pattern supports deficient mismatch repair. It cannot establish Lynch syndrome. "
                  "Tumor MLH1 methylation and other testing can help resolve the explanation.", row["refs"], 88)


    def cohorts(self):
        self.plate("cohorts", "Start with a named release and unit. A case can contribute multiple specimens. "
                   "Counting files, specimens or people can therefore produce different denominators.")
        groups = self.d["cohorts"]
        overlaps = [record(self.d["overlaps"], f"g-tcga-{project}-rna-maf") for project in ("coad", "read")]
        paper = record(groups, "g-tcga")
        sources = [r for row in overlaps + [paper] for r in row["refs"]]
        self.subhead(146, "TCGA   /   Two GDC projects and one publication", sources)
        self.paragraph(L, 184, WIDTH, "Count GDC cases with open RNA-count files, masked somatic mutation "
                       "files or both. The two files can come from different specimens in the same case.", 10.7, 14.1)
        cols = [(139, "Cases", "eligible"), (221, "RNA only", "leftOnly"), (323, "Mutation only", "rightOnly"),
                (418, "Both types", "both"), (521, "Neither", "neither")]
        self.rect(L, 224, WIDTH, 24, ICE)
        self.text(L + 9, 231, "Project", 10, BOLD, BLUE)
        for off, label, _ in cols:
            self.text(L + off, 231, label, 10, BOLD, BLUE, "right")
        for i, row in enumerate(overlaps):
            y = 258 + i * 24
            self.text(L + 9, y, record(groups, row["cohortId"])["study"], 10.2, BOLD)
            for off, _, key in cols:
                self.text(L + off, y, row[key], 10.3, BOLD if key == "both" else BODY,
                          TEAL if key == "both" else INK, "right")
            self.line(L, y + 16, R, y + 16)
        self.paragraph(L, 312, WIDTH, f"The separate 2012 publication collection ({paper['study']}) has "
                       f"{paper['size']:,} specimens. Its tested subsets must be counted within that release.",
                       10.6, 14, BODY, MUTED)
        a, b = [record(groups, k) for k in ("g-msk", "g-age")]
        shared = self.d["shared"]
        self.subhead(367, "MSK   /   Overlap between two studies", a["refs"] + b["refs"])
        self.line(L + 45, 467, R - 45, 467, "#A8BDC4", 1.2)
        for x, row, title in ((L, a, "Clinical sequencing"), (R - 163, b, "Age at diagnosis")):
            self.rect(x, 412, 163, 111, ICE)
            self.text(x + 81.5, 425, title, 11.4, BOLD, BLUE, "center")
            self.text(x + 81.5, 444, row["study"], 9.6, BODY, MUTED, "center")
            self.text(x + 81.5, 470, f"{row['size']:,} specimens", 12.5, SERIF, NAVY, "center")
            self.text(x + 81.5, 492, f"{row['people']:,} people", 12.5, SERIF, NAVY, "center")
        self.rect(L + 185, 412, 162, 111, MINT)
        self.text(W / 2, 425, "Shared identifiers", 11.4, BOLD, TEAL, "center")
        self.text(W / 2, 444, "Counted separately", 9.6, BODY, MUTED, "center")
        for j, (key, label) in enumerate((("specimen", "specimens"), ("person", "people"))):
            n = record(shared, "g-common-" + key)["shared"]
            self.text(W / 2, 470 + 22 * j, f"{n:,} {label}", 12.5, SERIF, TEAL, "center")
        self.paragraph(L, 544, WIDTH, "A person present in both studies can contribute different specimens. "
                       "The overlap in people can therefore exceed the overlap in specimens. Alternate identifiers might "
                       "hide more shared records. Do not add the two study totals.", 10.9, 14.7)
        row = record(self.d["mutations"], "g-msk-all-TCF7L2-any")
        self.band(620, "Panel choice changes the TCF7L2 denominator",
                  f"In the clinical sequencing series, {row['offPanel']:,} specimens were tested on a panel that omitted TCF7L2. "
                  f"Among eligible observations, a call occurs in {row['positive']:,} of {row['eligible']:,} specimens and "
                  f"{row['positivePeople']:,} of {row['people']:,} people. A person counts once if any eligible specimen has a call.",
                  row["refs"], height=108)

    def mixture(self):
        self.plate("mixture", "Keep each fictional cell profile fixed. Vary the share of total RNA from each "
                   "compartment. The bulk result is a weighted average on a linear scale.")
        profiles = self.d["mixture"]
        example = record(self.d["exercises"], "e-ex-mixture")
        self.subhead(148, "Two samples with different RNA contributions", example["refs"])
        groups = [("Epithelial", BLUE), ("Stromal", RUST), ("Immune", TEAL)]
        weights = ((60, 25, 15), (30, 55, 15))
        for i, (label, color) in enumerate(groups):
            self.rect(L + 86 + 144 * i, 190, 11, 11, color)
            self.text(L + 104 + 144 * i, 190, label, 10.2, BOLD)
        for j, mix in enumerate(weights):
            y = 218 + 44 * j
            self.text(L, y + 9, f"Sample {'AB'[j]}", 11, BOLD, BLUE)
            x = L + 86
            for share, (_, color) in zip(mix, groups):
                w = (WIDTH - 86) * share / 100
                self.rect(x, y, w, 29, color)
                self.text(x + w / 2, y + 9, f"{share}%", 11.2, BOLD, WHITE, "center")
                x += w
        self.text(L, 318, "Illustrative RNA units", 15.4, SERIF, NAVY)
        self.rect(L, 348, WIDTH, 24, ICE)
        cols = (207, 282, 360, 436, 520)
        self.text(L + 8, 355, "Profile", 9.9, BOLD, BLUE)
        for offset, name in zip(cols, ("Epithelial", "Stromal", "Immune", "Sample A", "Sample B")):
            self.text(L + offset, 355, name, 9.9, BOLD, BLUE, "right")
        for i, row in enumerate(profiles):
            y = 383 + 23 * i
            values = [row[g.lower()] for g, _ in groups]
            bulk = [sum(q * v for q, v in zip(mix, values)) / 100 for mix in weights]
            self.text(L + 8, y, row["marker"], 10.4, BOLD)
            for j, (offset, value) in enumerate(zip(cols, values + bulk)):
                label = str(value) if j < 3 else f"{value:.2f}"
                self.text(L + offset, y, label, 10.4, BODY if j < 3 else BOLD,
                          INK if j < 3 else TEAL, "right")
            self.line(L, y + 16, R, y + 16)
        self.paragraph(L, 513, WIDTH, "The matrix marker rises as the stromal contribution grows. "
                       "No compartment changed its own marker value. RNA shares need not equal cell fractions. "
                       "The example is independent of the measured data below.", 10.8, 14.8)
        row = record(self.d["expression"], "g-htan-LGR5-Normal-Primary")
        cohort = record(self.d["cohorts"], row["cohortId"])
        self.band(602, "A separate measurement   /   LGR5 in the HTAN subset",
                  f"The public expression subset includes {cohort['size']} specimens from {cohort['people']} people. "
                  f"Among {row['paired']} people with both normal and primary tissue, LGR5 was higher in primary tissue for "
                  f"{row['higher']}, tied for {row['equal']} and lower for {row['lower']}. These pooled profiles use "
                  f"{row['unit']}. They cannot identify which cell compartment explains the difference.",
                  row["refs"], height=126)

    def projection(self, x, y, model, contact):
        """Orient each deposited complex with its antibody to the right. Preserve chain breaks."""
        pdb = model["pdb"]
        center = model["chain"]
        traces = self.d["coordinates"][pdb]["traces"]
        groups = [(ch, [row for row in segment if ch != center or 311 <= row[0] <= 501])
                  for ch, segments in traces.items() for segment in segments]
        positions = {row[0]: row[2:] for ch, group in groups if ch == center for row in group}
        partner = [row[2:] for ch, group in groups if ch != center for row in group]

        def mean(points):
            return [sum(col) / len(col) for col in zip(*points)]

        def unit(v):
            norm = hypot(*v)
            return [n / norm for n in v]

        def diff(a, b):
            return [u - v for u, v in zip(a, b)]

        def project(point, direction):
            return sum(u * v for u, v in zip(point, direction))

        horizontal = unit(diff(mean(partner), mean(positions.values())))
        along = unit(diff(positions[450], positions[320]))
        vertical = unit(diff(along, [project(along, horizontal) * v for v in horizontal]))

        def xy(point):
            return project(point, horizontal), project(point, vertical)

        uv = [xy(p) for p in [*positions.values(), *partner]]
        u, v = zip(*uv)
        scale = min(146 / (max(u) - min(u)), 112 / (max(v) - min(v)))
        m, n = (max(u) + min(u)) / 2, (max(v) + min(v)) / 2

        def coords(point):
            a, b = xy(point)
            return x + scale * (a - m), y + scale * (b - n)

        for ch, rows in groups:
            color = BLUE if ch == center else TEAL if ch == contact["partnerChain"] else "#83A097"
            line = [(a, H - b) for a, b in (coords(r[2:]) for r in rows)]
            if len(line) >= 2:
                path(self.pdf, line, stroke=color, weight=.92)
        a, b = coords(positions[contact["position"]])
        self.dot(a, b, 4.6, RUST, WHITE, 1.15)

    def structure(self):
        self.plate("structure", "The EGFR precursor includes a 24-residue signal peptide. The deposited coordinate "
                   "labels below count from the mature receptor. Translate the label before comparing the sites.")
        models = [next(m for m in self.d["structures"] if m["pdb"] == pdb) for pdb in ("1YY9", "5SX4", "5SX5")]
        self.rect(L, 145, WIDTH, 59, ICE)
        self.text(L + 16, 156, "PROTEIN REPORT   /   P00533", 9.2, BOLD, BLUE)
        self.text(L + 16, 174, "p.Ser492Arg", 17.4, SERIF, NAVY)
        self.text(W / 2, 166, "492 - 24 = 468", 13, BOLD, RUST, "center")
        self.text(R - 16, 156, "COORDINATE LABEL", 9.2, BOLD, BLUE, "right")
        self.text(R - 16, 174, "S468R", 17.4, SERIF, NAVY, "right")
        for i, model in enumerate(models):
            pdb = model["pdb"]
            m = record(self.d["measurements"], f"m-{pdb.lower()}-468")
            x = L + 85 + 181 * i
            self.text(x, 222, f"{pdb} · resolution {model['resolution']:.2f} Å", 11, BOLD, BLUE, "center")
            self.projection(x, 307, model, m)
            self.text(x, 376, model["partner"], 11.6, SERIF, NAVY, "center")
            self.text(x, 397, f"EGFR chain {m['chain']}  ·  {m['residue']}{m['position']}", 10.2, BOLD, RUST, "center")
            self.citations(x - self.citations(0, 0, model["refs"], paint=False) / 2, 419, model["refs"])
        self.paragraph(L, 446, WIDTH, "Blue shows EGFR positions 311-501 within the 1YY9 ectodomain and the "
                       "two domain III constructs. EGFR lacks coordinates for 1 and 615-618 in 1YY9 and 311 in 5SX4. "
                       "Green shows antibody fragments. Alpha-carbon traces stop at gaps. Dots mark 468. Scales vary.",
                       10.4, 13.7, BODY, MUTED)
        self.text(L, 506, "Nearest observed protein atoms at residue 468", 14.9, SERIF, NAVY)
        for i, model in enumerate(models):
            pdb = model["pdb"]
            m = record(self.d["measurements"], f"m-{pdb.lower()}-468")
            y = 538 + 26 * i
            self.line(L, y - 7, R, y - 7)
            self.text(L + 4, y, pdb, 10.2, BOLD, BLUE)
            self.text(L + 85, y, f"{m['chain']}  {m['residue']}468  {m['proteinAtom']}", 10.4, BODY)
            self.text(L + 248, y, f"{m['partnerChain']}  {m['partnerResidue']}{m['partnerPosition']}  {m['partnerAtom']}", 10.4, BODY)
            self.text(R - 6, y, f"{m['distance']:.3f} Å", 10.7, BOLD, TEAL, "right")
        self.band(630, "A structure is one observed complex",
                  "5SX5 contains panitumumab with Arg468. The cetuximab entry contains Ser468. "
                  "The closest modeled heavy-atom separation describes geometry. It cannot establish a binding strength "
                  "or predict a treatment response.", record(self.d["cases"], "e-escape")["refs"], 98)

    def blood(self):
        self.plate("blood", "A circulating tumor DNA result belongs to a particular blood draw. "
                   "Use the sampling schedule and the follow-up window to define what can be compared.")
        cases = [row for row in self.d["visits"] if row["series"] == "signal"]
        self.subhead(146, "One fictional postoperative course", cases[0]["refs"])
        self.line(L + 13, 206, R - 13, 206, BLUE, 1.15)
        for i, row in enumerate(cases):
            x = L + i * 135 + 7
            self.dot(x + 6, 206, 6, BLUE if row["result"] == "Undetected" else RUST, WHITE)
            self.text(x, 225, "Week " + str(row["week"]), 10.4, BOLD, MUTED)
            self.text(x, 246, row["result"], 12.2, BOLD, BLUE if row["result"] == "Undetected" else RUST)
            self.paragraph(x, 271, 118, row["imaging"], 10.2, 13.5)
        self.paragraph(L, 318, WIDTH, cases[-1]["interpretation"], 10.9, 14.7)
        example = record(self.d["exercises"], "e-ex-blood")
        self.subhead(379, "A separate fictional group   /   Two landmarks", example["refs"])
        self.paragraph(L, 420, WIDTH, "At each landmark include people still under observation and free of known recurrence "
                       "who have a valid draw. Count subsequent events through week 52. Treat shorter event-free observation as unknown.",
                       10.5, 13.8)
        self.rect(L, 476, WIDTH, 24, ICE)
        for offset, label in ((8, "Landmark"), (99, "Blood test"), (218, "Eligible"), (303, "Event"),
                              (378, "Event-free"), (471, "Unknown")):
            self.text(L + offset, 483, label, 9.7, BOLD, BLUE)
        for i, week in enumerate((4, 12)):
            for j, value in enumerate(("Detected", "Undetected")):
                rows = [r for r in self.d["landmarks"] if r["observedThrough"] >= week
                        and (r["eventWeek"] is None or r["eventWeek"] > week)
                        and r[f"week{week}"] == value]
                events = sum(r["eventWeek"] is not None and r["eventWeek"] <= 52 for r in rows)
                unknown = sum(r["eventWeek"] is None and r["observedThrough"] < 52 for r in rows)
                y = 511 + (2 * i + j) * 26
                self.text(L + 8, y, f"Week {week}", 10.4, BOLD)
                self.text(L + 99, y, value, 10.4, BODY)
                for offset, count in zip((236, 315, 404, 492), (len(rows), events, len(rows) - events - unknown, unknown)):
                    self.text(L + offset, y, count, 10.5, BOLD, TEAL, "center")
                self.line(L, y + 17, R, y + 17)
        self.band(638, "Why the denominator changes", example["interpretation"], example["refs"], height=90)


    def colon_trial(self):
        self.plate("colon_trial", "ATOMIC enrolled people with stage III colon cancer and deficient mismatch repair "
                   "after complete resection. The trial asked whether adding atezolizumab delayed recurrence or death.")
        trial = record(self.d["trials"], "c-atomic")
        refs = trial["refs"]
        self.subhead(146, f"{trial['registry']}   /   712 randomized", refs)
        self.text(L, 190, "Planned treatment", 10.3, BOLD, MUTED)
        self.text(288, 190, "First 6 months", 10.3, BOLD, MUTED, "center")
        self.text(480, 190, "Next 6 months", 10.3, BOLD, MUTED, "center")
        groups = (("Combination", 355, TEAL, MINT, 86.3, 81.8, 89.8),
                  ("Chemotherapy", 357, BLUE, ICE, 76.2, 70.9, 80.6))
        for i, (label, n, color, bg, _, _, _) in enumerate(groups):
            y = 212 + 48 * i
            self.text(L, y + 4, label, 11.2, BOLD, color)
            self.text(L, y + 22, f"{n} assigned", 10.3, BODY, MUTED)
            self.rect(192, y, 189, 37, bg)
            self.rect(384, y, 188, 37, bg if not i else PAPER)
            self.text(286, y + 13, "mFOLFOX6" if i else "Atezolizumab + mFOLFOX6", 10.6, BOLD, color, "center")
            self.text(478, y + 13, "Observation" if i else "Atezolizumab", 10.6, BOLD, MUTED if i else color, "center")
        self.paragraph(L, 317, WIDTH, "The chemotherapy backbone, mFOLFOX6, combined fluorouracil, leucovorin "
                       "and oxaliplatin. Investigators counted 46 disease-free survival events in the combination group "
                       "and 81 with chemotherapy alone.", 10.5, 14)
        self.subhead(372, "Disease-free at three years", refs)
        self.text(L, 417, "Estimate and 95% confidence interval", 10.1, BOLD, MUTED)
        for pct in (0, 25, 50, 75, 100):
            x = 278 + 2.8 * pct
            self.line(x, 437, x, 519, LINE)
            self.text(x, 418, f"{pct}%", 9.5, BODY, MUTED, "center")
        for i, (label, _, color, _, value, low, high) in enumerate(groups):
            y = 458 + 40 * i
            self.text(L, y - 5, label, 11, BOLD, color)
            self.text(145, y - 5, f"{value:.1f}%  ({low:.1f}-{high:.1f})", 10.7, BODY, INK)
            self.line(278, y, 558, y, LINE)
            self.line(278 + 2.8 * low, y, 278 + 2.8 * high, y, color, 2.6)
            self.dot(278 + 2.8 * value, y, 5.4, color, WHITE, 1.2)
        self.paragraph(L, 538, WIDTH, "The three-year estimates differ by 10.1 percentage points. They account for the timing "
                       "of events and censored follow-up. Dividing total events by those assigned ignores time. "
                       "Median follow-up at the 4 February 2025 cutoff was 40.9 months.", 10.9, 14.6)
        self.band(604, "Treatment received changes the safety denominator",
                  "The hazard ratio for recurrence or death by assigned group was 0.50 (95% confidence interval 0.35-0.73). "
                  "The safety analysis used treatment received. Four of the 350 starters assigned to combination therapy "
                  "received no atezolizumab and joined 330 chemotherapy starters. All-cause grade 3 or 4 adverse events "
                  "occurred in 291/346 (84.1%) with the combination and 240/334 (71.9%) with chemotherapy alone.", refs, 124)


    def pelvis(self):
        self.plate("pelvis", "In a cross-section below the peritoneal reflection, find the muscular wall, "
                   "the fat beyond it and the thin envelope around that fat. Each boundary answers a different question.")
        fascia = record(self.d["sites"], "b-fascia")
        findings = [record(self.d["pelvis"], "e-pelvis-" + k) for k in ("direct", "vein", "irregular", "smooth")]
        self.rect(L, 145, 253, 248, PAPER)
        self.text(166, 156, "ANTERIOR", 9.3, BOLD, MUTED, "center")
        self.text(166, 371, "POSTERIOR", 9.3, BOLD, MUTED, "center")
        pdf = self.pdf
        pdf.saveState()
        pdf.translate(166, H - 267)
        pdf.scale(1, -1)
        path(pdf, [(0, -81), (39, -83, 86, -61, 91, -7), (96, 50, 62, 91, 4, 90),
                   (-53, 94, -94, 53, -91, -2), (-90, -50, -45, -81, 0, -81)], SAND, TEAL, 2.6)
        for a in range(22):
            theta = 2 * pi * a / 22
            x, y = 67 * cos(theta), 64 * sin(theta) + 5
            r = 8 + 2.5 * sin(a * 17.8)
            pdf.setStrokeColor(HexColor("#E6DAB4"))
            pdf.setLineWidth(.7)
            pdf.circle(x, y, r, stroke=1, fill=0)
        for points in ([(0, 82), (-6, 69, -32, 73, -43, 49), (-52, 31, -44, 18, -59, 7)],
                       [(-44, 48), (-53, 36, -63, 42, -70, 23)]):
            tube(pdf, points, 5.5, ("#356191", "#8CAEC7", "#C3D9E4"))
        pdf.restoreState()
        self.oval(163, 243, 45, 47, "#C8806B", RUST, 1.4)
        self.oval(163, 243, 38, 39, SAND)
        self.oval(163, 243, 34, 35, "#EDA999", "#AB5640", 1)
        self.oval(163, 243, 23, 24, WHITE)
        self.text(163, 239, "Lumen", 9.3, BODY, MUTED, "center")
        pdf.saveState()
        pdf.translate(166, H - 267)
        pdf.scale(1, -1)
        path(pdf, [(14, -7), (12, -20, 22, -22, 17, -35), (30, -49, 43, -32, 47, -26),
                   (58, -30, 62, -17, 57, -11), (68, -7, 59, 7, 49, 2), (39, 10, 26, 6, 14, -7)],
             RUST, "#7E3928")
        path(pdf, [(29, 45), (34, 34), (40, 38), (47, 35), (47, 44), (54, 49),
                   (48, 53), (43, 63), (38, 57), (29, 58)], RUST, "#7E3928")
        pdf.restoreState()
        self.oval(121, 308, 7.7, 11, RUST, BLUE, 2.4)
        self.oval(104, 242, 10, 8, ICE, BLUE, 1.8)
        for i, (x, y) in enumerate(((205, 251), (121, 308), (207, 315), (104, 242))):
            self.text(x, y - 4.5, i + 1, 10.1, BOLD, WHITE if i != 3 else BLUE, "center")
        self.text(RIGHT, 152, "A baseline MRI reading", 16.3, SERIF, NAVY)
        self.citations(RIGHT, 181, fascia["refs"])
        for i, (name, color, s) in enumerate((
            ("Rectal wall", RUST, "The outer muscle is the starting point for measuring depth outside the wall."),
            ("Mesorectum", OCHRE, "Fat around the rectum contains vessels, nodes and connective tissue."),
            ("Mesorectal fascia", TEAL, "This outer envelope helps define a surgical plane. Assess the nearest relevant disease."),
        )):
            y = 210 + i * 62
            self.rect(RIGHT, y, 4, 43, color)
            self.text(RIGHT + 13, y, name, 11.3, BOLD, INK)
            self.paragraph(RIGHT + 13, y + 17, COL - 14, s, 10.2, 13.4)
        self.subhead(417, "Four findings   /   Which count at 1 mm or less?", findings[0]["refs"])
        self.paragraph(L, 457, WIDTH, "Read the numbered findings separately. Suppose each is the only structure "
                       "within 1 mm of the fascia. The schematic enlarges the tissue planes for clarity.", 10.7, 14)
        for i, row in enumerate(findings):
            y = 498 + 32 * i
            color = RUST if row["applies"] else BLUE
            self.dot(L + 10, y + 6, 9.3, color)
            self.text(L + 10, y + 2, i + 1, 10.1, BOLD, WHITE, "center")
            self.text(L + 29, y + 1, row["name"], 10.8, BOLD)
            self.text(290, y + 1, "Fascia involved" if row["applies"] else "Fascia clear by this criterion", 10.8, BODY, color)
            self.line(L, y + 22, R, y + 22)
        self.band(638, "After surgery, a different boundary",
                  "A smooth node still needs its own assessment for regional spread. MRI estimates the relationship "
                  "to the fascia before surgery. The pathologist assesses the actual radial margin in the specimen. "
                  "Restaging after treatment requires separate criteria.", fascia["refs"] + findings[0]["refs"], 90)


    def response(self):
        central = record(self.d["response"], "e-response-icr")
        investigator = record(self.d["response"], "e-response-inv")
        trial = record(self.d["trials"], central["trial"])
        treated = central["treated"]
        self.plate("response", f"AZUR-1 treated {treated} people with previously untreated, locally advanced stage II or III "
                   "rectal cancer with MSI-H or dMMR. Everyone entered the same dostarlimab treatment group.")
        self.subhead(144, "When does the cCR12 clock start?", central["refs"])
        self.line(L + 9, 211, R - 10, 211, LINE, 1.35)
        self.line(L + 172, 211, R - 10, 211, TEAL, 2)
        self.text(L + 349, 185, "12 months of sustained response", 10.5, BOLD, TEAL, "center")
        for x, title, label, color in (
            (L, "Last dose", "Treatment ends.", BLUE),
            (L + 162, "First qualifying assessment", "A post-treatment assessment shows a clinical complete response (cCR).", TEAL),
            (R - 142, "12 months later", "Reassess whether cCR has persisted for a year.", TEAL),
        ):
            self.dot(x + 10 if x < R - 142 else R - 10, 211, 6.5, color, WHITE, 1.2)
            self.text(x, 229, title, 11.1, BOLD, color)
            self.paragraph(x, 250, 197 if x == L + 162 else 142, label, 10.4, 13.6)
        self.subhead(308, f"{trial['registry']}   /   {treated} treated in one group", central["refs"])
        self.text(L, 349, "Interim analysis on 20 April 2026", 10.5, BODY, MUTED)
        self.text(R, 349, "cCR12 and 95% confidence interval", 10.5, BODY, MUTED, "right")
        for j, row in enumerate((central, investigator)):
            y = 378 + j * 92
            n, met = row["eligible"], row["positive"]
            self.text(L, y, f"{row['assessor']}   /   {row['role']}", 11.5, BOLD, BLUE)
            self.text(R, y, f"{100 * met/n:.0f}%  ({row['lower']}-{row['upper']}%)", 11.6, BOLD, TEAL, "right")
            x = L
            for value, color, label in ((met, TEAL, "cCR12"), (n - met, BLUE, "other evaluable"),
                                        (treated - n, "#D1DADF", "")):
                w = WIDTH * value / treated
                self.rect(x, y + 21, w, 25, color)
                self.text(x + w / 2, y + 28, f"{value} {label}".strip(), 10.4, BOLD, INK if not label else WHITE, "center")
                x += w
            self.text(L, y + 56, f"{met} responses among {n} evaluable", 10.6, BOLD, TEAL)
            self.text(R, y + 56, f"{treated - n} outside this denominator", 10.3, BODY, MUTED, "right")
        self.text(L, 555, "What if we start with complete responders?", 11.4, BOLD, BLUE)
        self.citations(R, 556, central["refs"], align="right")
        self.paragraph(L, 575, WIDTH, "Among evaluable people who reached cCR, 54/55 by central review and 98/100 by "
                       "investigator review maintained it for a year. Both round to 98%. The bars above use all evaluable "
                       "people. Another 38 central responses had less than a year of follow-up. These totals cannot establish agreement "
                       "for individuals.", 10.7, 14.2)
        self.band(640, "Why two lower limits appear in FDA documents",
                  f"Table 13 gives an exact 95% interval of {central['lower']}-{central['upper']}% for "
                  f"{central['positive']}/{central['eligible']}. The approval notice gives {central['noticeLower']}-{central['upper']}%. "
                  "This figure uses the label table. Safety used all 154 treated people. Serious adverse reactions occurred in 20%.",
                  central["refs"], 88)


    def targets(self):
        self.plate("targets", "Two colorectal tumors can respond to the same upstream signals yet carry different driver "
                   "variants. A laboratory mechanism and a US indication answer different questions.")
        braf = record(self.d["cases"], "e-braf")
        kras = record(self.d["cases"], "e-kras")
        self.subhead(148, "An experimental rationale for combinations", braf["refs"] + kras["refs"])
        nodes = [(L + 52, "EGFR"), (L + 195, "RAS"), (R - 195, "RAF"), (R - 52, "MEK / ERK")]
        for i, (x, label) in enumerate(nodes):
            self.rect(x - 52, 201, 104, 35, ICE if i in (1, 2) else MINT)
            self.text(x, 212, label, 12.1, BOLD, BLUE if i in (1, 2) else TEAL, "center")
            if i:
                xp = nodes[i - 1][0] + 53
                self.line(xp, 218, x - 57, 218, MUTED, 1.1)
                self.line(x - 62, 215, x - 57, 218, MUTED, 1.1)
                self.line(x - 62, 221, x - 57, 218, MUTED, 1.1)
        for (x, _), status in zip(nodes[1:3], ("KRAS G12C", "BRAF V600E")):
            self.line(x, 237, x, 246, RUST)
            self.dot(x, 246, 2.1, RUST)
            self.text(x, 254, status, 10.8, BOLD, RUST, "center")
        self.paragraph(L, 286, WIDTH, "In colorectal models, blocking the mutant protein can permit signaling through "
                       "EGFR to restore pathway output. This observation helped motivate testing combinations with an EGFR "
                       "antibody. Clinical trials evaluate particular drugs, partners and populations.", 10.9, 14.4)
        decisions = self.d["actions"]
        refs = record(decisions, "c-fda-bw")["refs"] + record(decisions, "c-fda-soto")["refs"]
        self.subhead(353, "US decisions in metastatic CRC", refs)
        for y, label, date, title, s in (
            (399, "BRAF V600E", "24 February 2026", "Encorafenib + cetuximab + fluorouracil-based chemotherapy",
             "Traditional approval covers adults with BRAF V600E detected by an FDA-authorized test. BREAKWATER studied "
             "previously untreated metastatic disease. The chemotherapy backbone matters when reading its results."),
            (507, "KRAS G12C", "16 January 2025", "Sotorasib + panitumumab",
             "Adults need a KRAS G12C result from an FDA-approved test and prior chemotherapy with a fluoropyrimidine, "
             "oxaliplatin and irinotecan. A report that only says KRAS mutated cannot resolve this indication."),
        ):
            self.text(L, y, label, 13.2, SERIF, RUST)
            self.text(L, y + 22, date, 9.8, BODY, MUTED)
            self.text(L + 120, y, title, 10.9, BOLD, BLUE)
            self.paragraph(L + 120, y + 24, WIDTH - 120, s, 10.7, 14.3)
            self.line(L, y + 89, R, y + 89)
        self.band(619, "A separate KRAS G12C combination   /   1 September 2026",
                  "The accelerated US indication for adagrasib with cetuximab in previously treated, locally advanced "
                  "or metastatic KRAS G12C colorectal cancer was voluntarily withdrawn. The historical approval notice "
                  "remains online. Check the latest action for the exact regimen, disease and indication.",
                  record(decisions, "c-fda-adag-withdrawal")["refs"], 109)



def build_guide(data: dict) -> bytes:
    register_fonts()
    stream = BytesIO()
    guide = Guide(data, stream)
    guide.cover()
    guide.contents()
    guide.index()
    for n in [0, *guide.ch]:
        if n:
            guide.chapter(n)
        if n in PLATES:
            getattr(guide, PLATES[n][0])()
    for i, heights, size in guide.case_groups:
        guide.cases(i, heights, size)
    for i, entries in enumerate(guide.refs):
        guide.bibliography(i, entries)
    guide.pdf.save()
    return stream.getvalue()


if __name__ == "__main__":
    from build import read_data

    output = Path(__file__).resolve().parent / "output" / "pdf" / "CRC-reference-guide.pdf"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_bytes(build_guide(read_data()))
