"""Print a linked column dictionary with one complete CSV record per table."""
from xml.sax.saxutils import escape

from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.platypus import Paragraph

from columns import column_guide

guide = column_guide()
tables, fields = guide["tables"], guide["fields"]
pages = {t: i for i, t in enumerate(tables, 5)}
navy, ink, muted, teal = "#14334A", "#173249", "#455E73", "#006E65"
rule, mist, wash = "#D4E0E7", "#F3F7FA", "#E6F5F0"
layers = {
    "sdtm": ("SDTM", "Study Data Tabulation Model", "#215698", "#E9F1FB"),
    "adam": ("ADaM", "Analysis Data Model", "#5E4695", "#F1EEFC"),
    "raw": ("Source", "Original study transfers", "#815019", "#FCF2E1"),
}
links = [
    ("SDTMIG 3.4", "https://www.cdisc.org/standards/foundational/sdtmig/sdtmig-v3-4"),
    ("ADaMIG 1.3", "https://www.cdisc.org/standards/foundational/adam/adamig-v1-3"),
    ("Genomics", "https://www.cdisc.org/standards/foundational/genomics"),
    ("FLT3", "https://www.ncbi.nlm.nih.gov/gene/2322"),
    ("NPM1", "https://www.ncbi.nlm.nih.gov/gene/4869"),
]


def rect(pdf, x, top, width, height, color):
    pdf.setFillColor(HexColor(color))
    pdf.rect(x, 792 - top - height, width, height, fill=1, stroke=0)


def text(pdf, x, top, s, size=10, color=ink, font="Body", right=False, width=None):
    if width:
        assert pdfmetrics.stringWidth(s, font, size) <= width, (s, width)
    pdf.setFillColor(HexColor(color))
    pdf.setFont(font, size)
    (pdf.drawRightString if right else pdf.drawString)(x, 792 - top, s)


def wrap(s, width, size, font="Body", color=ink, leading=1.18):
    st = ParagraphStyle("field", fontName=font, fontSize=size, leading=size*leading,
                        textColor=HexColor(color), splitLongWords=False, spaceShrinkage=0)
    p = Paragraph(s, st)
    height = p.wrap(width, 792)[1]
    return p, height


def draw(pdf, p, x, top):
    p.drawOn(pdf, x, 792 - top - p.height)


def jump(pdf, code, x, top, w, height):
    pdf.linkRect("", code, (x, 792-top-height, x+w, 792-top), relative=0, thickness=0)


def header(pdf, code, title, group, color):
    pdf.bookmarkPage(code)
    pdf.addOutlineEntry(title, code, level=0 if code == "index" else 1)
    rect(pdf, 0, 0, 612, 6, color)
    text(pdf, 30, 31, "CDISC     /     COLUMN GUIDE", 9, color, "Bold")
    text(pdf, 217, 31, group.upper().replace("ADAM ", "ADaM "), 9, color, "Bold", width=295)
    text(pdf, 582, 31, f"{pdf.getPageNumber():02}   /   {len(pages)+4}", 9.5, color, "Bold", True)
    text(pdf, 30, 62, title, 21.5 if len(title) < 42 else 19.5, navy, "Bold", width=552)


def index(pdf):
    header(pdf, "index", "One participant across 32 tables", "How to read a clinical record", teal)
    p, _ = wrap("Follow <b>LUMEN-301-001</b>, a fictional participant in an acute myeloid leukemia trial. "
                "Each table page highlights selected values at the top and explains every column in that row below. "
                "Select a table below or use the PDF bookmarks.", 552, 11, leading=1.3)
    draw(pdf, p, 30, 74)
    rect(pdf, 30, 120, 552, 101, wash)
    text(pdf, 40, 137, "READ THE PARTS", 9, teal, "Bold")
    text(pdf, 191, 137, "PLAIN MEANING", 9, teal, "Bold")
    text(pdf, 407, 137, "VALUE FOR 001", 9, teal, "Bold")
    for i, (t, k) in enumerate([("DM", "USUBJID"), ("DM", "ACTARM"), ("EX", "EXTRT"), ("EX", "EXSTDTC")]):
        y = 156 + 18*i
        text(pdf, 40, y, fields[k][0], 10.5, navy, "Mono")
        text(pdf, 191, y, fields[k][1], 10.3)
        text(pdf, 407, y, tables[t]["values"][k], 10.3, navy, "Bold")
        jump(pdf, t, 30, y-12, 552, 17)
    hints = [
        ("EX + ST + DTC", "Exposure + start + date/time stored as text. The CSV header is EXSTDTC. "
         "Dots help you read the parts. In LBSTRESN, ST means standardized."),
        ("Dates and days", "DTC stores a date or time as text. ADaM date fields here count days since 1960-01-01. "
         "The number 23743 means 2025-01-02. DY usually indicates a day relative to a reference date."),
        ("Reading results", "CD marks a code, FL a flag and SEQ a sequence number. In the result fields below, "
         "ORRES is original, STRES is standardized, C is text, N is numeric and U is unit."),
        ("Linking records", "The source ID becomes USUBJID. Match the study and person, then the relevant record. "
         "For example, ADLB points to LB sequence 11 through SRCDOM and SRCSEQ."),
    ]
    for i, (label, body) in enumerate(hints):
        y = 234 + 33*i
        text(pdf, 30, y+9, label, 10, teal, "Bold")
        p, height = wrap(body, 441, 9.7, leading=1.23)
        assert height <= 30, label
        draw(pdf, p, 141, y)
    text(pdf, 30, 381, "Find a table", 14, navy, "Bold")
    text(pdf, 582, 380, "Select any row to open its page", 9.5, muted, right=True)

    def group(layer, x, y):
        tag, label, color, pale = layers[layer]
        rect(pdf, x, y, 269, 18, pale)
        text(pdf, x+6, y+12.5, f"{tag}   /   {label}", 9.1, color, "Bold")
        y += 18
        for code, spec in tables.items():
            if spec["layer"] != layer:
                continue
            p, h = wrap(escape(spec["name"]), 185, 9.1)
            height = max(16, h+4)
            text(pdf, x+6, y+10.8, code, 9, color, "Mono", width=55)
            draw(pdf, p, x+62, y+2.5)
            text(pdf, x+263, y+10.8, str(pages[code]), 9, muted, "Bold", True)
            jump(pdf, code, x, y, 269, height)
            rect(pdf, x, y+height-0.45, 269, 0.45, rule)
            y += height
        return y

    y = group("sdtm", 30, 391)
    p, h = wrap("<b>Try one path.</b> Read the dose log on page " + str(pages["RAWDOSE"]) +
                ", then EC, EX and ADEX. Follow the dose of two tablets and see how the start and end dates give nine days of exposure.",
                252, 9.7, leading=1.28)
    rect(pdf, 30, y+12, 269, h+16, mist)
    draw(pdf, p, 38, y+20)
    jump(pdf, "RAWDOSE", 30, y+12, 269, h+16)
    assert y+h+28 < 742
    y = group("adam", 313, 391)
    y = group("raw", 313, y+6)
    assert y < 742, y
    rect(pdf, 30, 745, 552, .7, rule)
    text(pdf, 30, 759, "Plain-language explanations for this teaching study. Source labels, local flags and analysis rules vary by study.", 9, muted)
    text(pdf, 582, 776, "Summary   /   p. 1", 9, teal, "Bold", True)
    jump(pdf, "sheet1", 492, 763, 90, 17)
    text(pdf, 30, 776, "REFERENCE LINKS", 8.4, muted, "Bold")
    x = 134
    for label, url in links:
        width = pdfmetrics.stringWidth(label, "Bold", 9)
        text(pdf, x, 776, label, 9, teal, "Bold")
        pdf.linkURL(url, (x, 14, x+width, 27), relative=0, thickness=0)
        x += width+21
    pdf.showPage()

def preview(pdf, spec, y, color, pale):
    values = []
    for code in spec["featured"]:
        v = spec["dates"].get(code, spec["values"][code])
        if len(v) > 12 and code in ("CHG", "PCHG"):
            v = f"{float(v):.2f}"
        values.append((code, v))
    widths = [max(pdfmetrics.stringWidth(k, "Mono", 9.5), pdfmetrics.stringWidth(v, "Body", 10))
              for k, v in values]
    extra = (552-sum(widths))/len(widths)
    assert extra >= 10, values
    rect(pdf, 30, y, 552, 37, pale)
    x = 30
    for (code, v), width in zip(values, widths):
        if x > 30:
            rect(pdf, x, y+5, 0.6, 27, "#CBD7E2")
        text(pdf, x+8, y+13, code, 9.5, color, "Mono")
        text(pdf, x+8, y+28, v, 10, navy)
        x += width+extra
    return y+37


def record_rows(spec, width, size, padding, color):
    rows = []
    for code, value in spec["values"].items():
        parts, label, note = fields[code]
        note = spec["notes"].get(code, note)
        cell = escape(value) if value else "Blank"
        if code in spec["dates"]:
            cell = f"<b>{spec['dates'][code]}</b><br/>Stored {value}"
        key = escape(code)
        if " · " in parts:
            key += f'<br/><font name="Body" size="{size-1.15}" color="{muted}">{parts}</font>'
        lead = 1.08 if size <= 9.2 else 1.18
        cells = [
            wrap(key, width[0]-10, size, "Mono", color, min(1.1, lead)),
            wrap(escape(label), width[1]-10, size, "Body", ink, lead),
            wrap(cell, width[2]-10, min(9.3, size) if len(value)>15 and code in ("CHG","PCHG") else size, "Body", navy if value else muted, lead),
            wrap(escape(note), width[3]-10, size, "Body", ink, lead),
        ]
        for p, _ in cells:
            for ln in p.blPara.lines:
                spare = ln.extraSpace if hasattr(ln, "extraSpace") else ln[0]
                assert spare >= -0.1, (code, value, spare)
        rows.append(([p for p, _ in cells], max(h for _, h in cells)+2*padding))
    return rows


def record(pdf, code, spec):
    stage, model, color, pale = layers[spec["layer"]]
    header(pdf, code, code+"   /   "+spec["name"], stage+"   /   "+model, color)
    text(pdf, 30, 82, guide["person"]+"     /     FICTIONAL PARTICIPANT", 9, muted, "Bold")
    text(pdf, 582, 82, f"data/{spec['layer']}/{code}.csv", 9.6, muted, "Mono", True)
    p, height = wrap(escape(spec["story"]), 552, 10.65, leading=1.25)
    draw(pdf, p, 30, 94)
    y = preview(pdf, spec, 103+height, color, pale)
    y += 19
    text(pdf, 30, y, f"Complete row   /   {len(spec['values'])} columns", 11.1, navy, "Bold")
    msg = "Dates show the calendar day and stored day count." if spec["dates"] else "Blank means the CSV field is empty."
    text(pdf, 582, y, msg, 9, muted, right=True)
    y += 7
    widths = [91, 126, 105, 230]
    rect(pdf, 30, y, 552, 18, navy)
    x = 30
    for label, width in zip(("Column", "Plain meaning", "Value for 001", "How to read this record"), widths):
        text(pdf, x+5, y+12.3, label, 9.2, "#FFFFFF", "Bold")
        x += width
    y += 18
    for size, padding in [(10.0,4.4), (9.8,3.5), (9.5,3.2), (9.3,2.6), (9.2,2.1), (9.1,1.7), (9,1.3), (8.9,1.1)]:
        rows = record_rows(spec, widths, size, padding, color)
        if y+sum(h for _,h in rows) <= 735:
            break
    else:
        raise ValueError((code, y, sum(h for _,h in rows)))
    for i, (items, height) in enumerate(rows):
        if i%2:
            rect(pdf, 30, y, 552, height, mist)
        x = 30
        for paragraph, w in zip(items, widths):
            draw(pdf, paragraph, x+5, y+padding)
            x += w
        rect(pdf, 30, y+height-.45, 552, .45, rule)
        y += height
    print(code, "size", size, "body ends at", round(y, 1))
    show_more = y+40+len(spec["related"])*23 < 735
    if show_more:
        y += 23
        text(pdf, 30, y, "Related rows for the same participant", 11.6, navy, "Bold")
        y += 8
        for other in spec["related"]:
            r = tables[other]
            text(pdf, 35, y+14, other, 10, layers[r["layer"]][2], "Mono")
            text(pdf, 99, y+14, r["name"], 9.4, ink, width=201)
            sample = "     ".join(k+" = "+r["dates"].get(k, r["values"][k]) for k in r["featured"][:2])
            if pdfmetrics.stringWidth(sample, "Body", 9.2) > 224:
                sample = sample.split("     ")[0]
            text(pdf, 303, y+14, sample, 9.2, muted, width=224)
            text(pdf, 577, y+14, "p. "+str(pages[other]), 9, teal, "Bold", True)
            jump(pdf, other, 30, y, 552, 23)
            rect(pdf, 30, y+22, 552, .45, rule)
            y += 23
    else:
        x = 158
        text(pdf, x, 765, "Related", 9.5, navy, "Bold")
        x += 48
        for other in spec["related"]:
            label = f"{other}  ·  p. {pages[other]}"
            text(pdf, x, 765, label, 9.5, teal, "Bold")
            width = pdfmetrics.stringWidth(label, "Bold", 9.5)
            jump(pdf, other, x, 753, width, 17)
            x += width+19
        assert x <= 600
    assert y < 740
    rect(pdf, 30, 746, 552, .7, rule)
    text(pdf, 30, 765, "Back to table index", 9.5, teal, "Bold")
    jump(pdf, "index", 30, 750, 112, 20)
    if show_more:
        text(pdf, 582, 765, "LUMEN-301   /   Synthetic data   /   Original study settings", 9, muted, right=True)
    pdf.showPage()


def append_guide(pdf):
    index(pdf)
    for table, example in tables.items():
        record(pdf, table, example)
