"""Typeset the offline reference from the same public tables as the browser."""
from io import BytesIO
from pathlib import Path
from math import cos, sin, pi

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

W, H, X = 612, 792, 46
WIDTH = W - 2 * X
INK, BODY, TEAL, AMBER = "#132f3b", "#304851", "#09645c", "#994323"
MUTED, RULE, MINT, WARM, PAPER = "#486268", "#c6d8d2", "#e7f2ee", "#faede1", "#fbfaf6"
SANS, BOLD, SERIF = "DeeSans", "DeeBold", "DeeSerif"


def install_fonts():
    for name, mac, fallback in ((SANS, "Arial", "LiberationSans-Regular"),
                                (BOLD, "Arial Bold", "LiberationSans-Bold"),
                                (SERIF, "Georgia", "LiberationSerif-Regular")):
        path = Path("/System/Library/Fonts/Supplemental", mac + ".ttf")
        if not path.is_file():
            path = Path("/usr/share/fonts/truetype/liberation2", fallback + ".ttf")
        pdfmetrics.registerFont(TTFont(name, str(path)))


def lines(text, font, size, width):
    return simpleSplit(text.replace("–", "-").replace("—", "-"), font, size, width)


class Book:
    def __init__(self, data):
        install_fonts()
        self.data = data
        self.out = BytesIO()
        self.c = Canvas(self.out, pagesize=(W, H), invariant=1, pageCompression=1)
        self.c.setTitle("Developmental and epileptic encephalopathies | DEE Atlas")
        self.c.setAuthor("Benjamin Lewis")
        self.c.setSubject("Clinical evidence, KCNT1, public studies and worked calculations")
        self.ref = {s["id"]: i for i, s in enumerate(data["sources"], 1)}
        self.n = 0
        self.y = 0
        self.key = ""

    def box(self, x, y, w, h, shade, radius=0):
        self.c.setFillColor(HexColor(shade))
        self.c.roundRect(x, H-y-h, w, h, radius, fill=1, stroke=0)

    def put(self, text, x, y, size=11, font=SANS, color=BODY, target=None):
        self.c.setFillColor(HexColor(color))
        self.c.setFont(font, size)
        self.c.drawString(x, H-y-size, text)
        width = pdfmetrics.stringWidth(text, font, size)
        if x + width > W - X + 1:
            raise ValueError(f"Wide text on {self.key}: {text}")
        if target:
            rect = (x, H-y-size*1.3, x+width, H-y+1)
            if target.startswith("https://"):
                self.c.linkURL(target, rect, relative=0, thickness=0)
            else:
                self.c.linkRect("", target, rect, relative=0, thickness=0)

    def flow(self, text, size=11.5, font=SANS, color=BODY, gap=9, inset=0, leading=1.38):
        for line in lines(text, font, size, WIDTH - inset*2):
            self.put(line, X+inset, self.y, size, font, color)
            self.y += size*leading
        self.y += gap

    def page(self, key, label, title="", section=False):
        if self.n:
            if self.y > 740:
                raise ValueError(f"Overflow on {self.key}: {self.y:.0f}")
            self.c.showPage()
        self.n += 1
        self.key = key
        self.c.bookmarkPage(key)
        if section:
            self.c.addOutlineEntry(title or label, key, level=0)
        self.box(0, 0, W, H, PAPER)
        self.put("DEE   /   ATLAS", X, 24, 10, BOLD, TEAL, "contents")
        self.put(label.upper(), 168, 24, 9, BOLD, MUTED)
        self.box(X, 47, WIDTH, 1, RULE)
        self.box(X, 745, WIDTH, 1, RULE)
        self.put("Contents", X, 757, 9, BOLD, TEAL, "contents")
        self.put("Analyses", X+80, 757, 9, BOLD, TEAL, "practice")
        self.put("References", X+178, 757, 9, BOLD, TEAL, "sources")
        self.put("28 DEC 2026", W-X-119, 757, 8.5, BOLD, MUTED)
        self.put(str(self.n).zfill(2), W-X-20, 753, 12, SERIF, TEAL)
        self.y = 66
        if title:
            self.flow(title, 26 if len(title) < 44 else 22, SERIF, INK, gap=16, leading=1.14)

    def mark(self, text, shade=TEAL):
        self.flow(text.upper(), 9, BOLD, shade, 6)

    def panel(self, label, body, warm=False, size=11):
        height = len(lines(body, SANS, size, WIDTH-32))*size*1.36 + 44
        top = self.y
        self.box(X, top, WIDTH, height, WARM if warm else MINT, 9)
        self.put(label, X+16, top+10, 10, BOLD, AMBER if warm else TEAL)
        self.y += 29
        self.flow(body, size, inset=16, gap=0, leading=1.36)
        self.y = top+height+12

    def cite(self, refs, gap=9):
        self.put("SOURCES", X, self.y, 9, BOLD, MUTED)
        at = X + 60
        for n in sorted({self.ref[k] for k in refs.split()}):
            self.put(f"[{n}]", at, self.y, 10, BOLD, TEAL, f"ref{n}")
            at += 29
        self.y += 14+gap

    def next_link(self, label, target):
        self.put(label, X, self.y, 10, BOLD, TEAL, target)
        self.y += 16

    def index_item(self, name, target, key):
        self.put(key, X, self.y+5, 9.5, BOLD, TEAL)
        self.put(name, X+53, self.y+4, 11.4, SANS, INK, target)
        self.box(X, self.y+23, WIDTH, .55, RULE)
        self.y += 22

    def intro(self):
        self.page("cover", "Clinical neurology  /  Reference edition", section=True)
        self.y += 29
        self.mark("Development, seizures and family priorities", AMBER)
        for line, color in [("Developmental and", INK), ("epileptic", TEAL), ("encephalopathies", INK)]:
            self.flow(line, 44, SERIF, color, gap=0, leading=1.07)
        self.y += 18
        self.flow("Including KCNT1-related epilepsy", 18, SERIF, TEAL)
        # Conceptual arbor. The geometry represents no EEG trace or measured cell.
        self.box(X, 318, WIDTH, 239, MINT, 12)
        self.c.setLineCap(1)

        def stem(x, y, angle, size, depth, color):
            endx, endy = x + cos(angle)*size, y + sin(angle)*size*.65
            self.c.setStrokeColor(HexColor(color))
            self.c.setLineWidth(.8 + .65*depth)
            self.c.bezier(x, H-y, x+size*.5*cos(angle+.12), H-y-size*.32*sin(angle+.12),
                          endx-5, H-endy, endx, H-endy)
            if depth:
                for offset, factor in ((.54, .65), (-.38, .78)):
                    stem(endx, endy, angle+offset, size*factor, depth-1, color)
            else:
                self.c.setFillColor(HexColor("#b45e32"))
                self.c.circle(endx, H-endy, 1.4, stroke=0, fill=1)

        for i in range(10):
            stem(258, 435, i*pi/5+.29, 51, 4, TEAL if i%2 else "#397985")
        self.c.setStrokeColor(HexColor("#c36035"))
        self.c.setLineWidth(5)
        self.c.bezier(258, H-435, 356, H-416, 367, H-505, 480, H-469)
        stem(480, 469, -.25, 22, 3, AMBER)
        for r, color in [(20, TEAL), (11, "#f6d18d"), (6, INK)]:
            self.c.setFillColor(HexColor(color))
            self.c.circle(258, H-435, r, stroke=0, fill=1)
        self.y = 568
        self.flow("Neuron schematic. Branching dendrites receive signals and the axon carries signals away.",
                  10, SANS, MUTED, 5)
        self.cite("neuron")
        self.put("Benjamin Lewis", X, self.y, 11, BOLD, INK)
        self.put("Scientific reviews", X+112, self.y, 10, BOLD, TEAL, "https://gitbenlewis.github.io/reviews/")
        self.put("Methods & sources", X+242, self.y, 10, BOLD, TEAL, "https://gitbenlewis.github.io/reviews/#methodology")
        self.y += 24
        self.flow("Clinical narrative review   /   28 December 2026", 13, BOLD, INK, 8)
        self.flow("For education. Personal decisions require an individual clinical assessment.", 11.5)
        self.next_link("Start with the contents", "contents")

        self.page("contents", "Reader map", "Clinical features and development", True)
        self.flow("For a gene-first route, start with KCNT1.", 11, gap=7)
        self.next_link("KCNT1, comparisons and studies", "kcIndex")
        self.next_link("Methods and clinical boundaries", "methods")
        self.y += 3
        for row in self.data["lessons"]:
            if row["id"].startswith("G"):
                self.index_item(row["title"], row["id"], row["id"])
        self.page("kcIndex", "Reader map", "KCNT1 and evidence", True)
        for row in self.data["lessons"]:
            if row["id"].startswith("K"):
                self.index_item(row["title"], row["id"], row["id"])
        self.y += 11
        entries = [("Syndromes and EEG comparisons", "patterns"), ("Migration in one seizure", "events"),
                   ("ICISS observation timeline", "tracks"), ("KCNT1 channel and cell models", "channel"),
                   ("KYRON study reports", "kyronGuide"), ("Clinical study records", "studies"),
                   ("Cases and calculations", "practice"), ("Glossary", "glossary"),
                   ("Numbered sources", "sources")]
        self.y += 10
        self.mark("Look up a topic", AMBER)
        for i, (t, link) in enumerate(entries, 1):
            self.index_item(t, link, f"{i:02}")
        self.page("practice", "Reader map", "Cases and worked calculations", True)
        self.mark("Eight evidence cases")
        for i, row in enumerate(self.data["cases"], 1):
            self.index_item(row["title"], "case-"+row["id"], f"C{i:02}")
        self.y += 28
        self.mark("Twelve analyses")
        for row in self.data["labs"]:
            self.index_item(row["title"], row["id"], row["id"])
        self.y += 18
        self.flow("In the interactive edition, open Library for the data dictionary, CSV tables and examples in Python, R, Rust and Python + Rust. No entry of patient information is required.", 11)
        self.page("methods", "Methods", "Scope and limitations", True)
        self.panel("Scope and date", "Selected public evidence reviewed through 28 December 2026. This educational review is not a clinical assessment, a systematic review or a treatment recommendation. It contains no patient-level records or simulated observations.")
        self.flow("The clinical review considers causes and development as well as the seizures. The separate KCNT1 section includes epilepsy presentations outside DEE. Current syndrome classifications and older study names are preserved side by side.")
        self.cite("ilae types infant child gene")
        self.mark("From a report to a claim")
        self.flow("Each observation belongs to a defined group, unit, time window and method. Read a table by asking who entered, who contributed and what was counted. Several reports can concern the same people. A missing observation remains unknown.")
        self.flow("Peer-reviewed reports, open abstracts, guidelines, variant records, meeting abstracts and sponsor statements serve different purposes. This guide uses reported estimates and simple arithmetic. It does not reconstruct participant histories or estimate unreported uncertainty.")
        self.panel("Emergency resources", "For immediate danger, contact local emergency services. The US CDC provides first-aid guidance. UK NICE guidance calls for specialist advice and urgent referral within 24 hours for suspected infantile spasms in children under two.", True)
        self.cite("cdc niceUrgent")
        self.flow("Registry status and labeling can change.")
        self.next_link("Definition of DEE", "G01")

    def lessons(self):
        names = {l["id"]: l["title"] for l in self.data["lessons"]}
        for l in self.data["lessons"]:
            key = l["id"]
            self.page(key, "Clinical features" if key[0] == "G" else "KCNT1", l["title"], key in ("G01","K01"))
            self.flow(l["lead"], 16, SERIF, TEAL, 22)
            self.mark(l["head"])
            self.flow(l["body"], 13, gap=12)
            self.cite(l["refs"], 15)
            self.panel(l["example"], l["interpretation"], size=12.5)
            self.cite(l["exampleRefs"], 15)
            if key == "K01":
                values = {item["id"]: item["value"] for item in self.data["facts"]}
                self.mark("Study populations")
                entries = {s["id"]: s["url"] for s in self.data["sources"]}
                for label, case, population in [
                        ("KCNT1 among all EIMFS cases", "ek", "eim"),
                        ("KCNT1 among genetically explained EIMFS", "ek", "solved"),
                        ("EIMFS among KCNT1-related disorders", "ke", "kAll")]:
                    n, total = values[case], values[population]
                    self.put(label, X, self.y, 11, SANS, TEAL, entries["bonardi" if case == "ke" else "burgess"])
                    self.put(f"{n}/{total}    {100*n/total:.1f}%", X+WIDTH-112, self.y, 11, BOLD, TEAL)
                    self.y += 21
                self.flow("Burgess, PMID 31618474 · KCNT1 subgroup. Bonardi, PMID 34114611 · Figure 1.", 9, SANS, MUTED, gap=6)
                self.next_link("Full results and calculations", "X08")
            self.mark("Related evidence", AMBER)
            self.next_link(names[l["next"]], l["next"])
            for case in self.data["cases"]:
                if case["chapter"] == key:
                    self.next_link(case["title"], "case-"+case["id"])

    def patterns(self):
        for i, row in enumerate(self.data["patterns"]):
            if not i % 2:
                self.page("patterns" if not i else f"pair{i}", "Clinical patterns  /  "+str(i//2+1),
                          "Syndromes in context", not i)
                self.flow("These are selected features. Age ranges have different meanings across syndromes. Review the full criteria, alerts and exclusions in the linked sources.", 10.8, color=MUTED, gap=15)
            self.mark(row["label"]+"   /   "+row["age"], AMBER)
            self.flow(row["title"], 18, SERIF, INK)
            for label, field in (("Events", "seizures"), ("EEG", "eeg"), ("Development", "development"),
                                 ("Context", "caution")):
                self.flow(label+". "+row[field], 11, gap=4)
            self.cite(row["refs"])
            self.next_link("Related topic   /   "+row["lesson"], row["lesson"])
            self.y += 21

        self.page("events", "EEG concepts", "Migration within a seizure", True)
        self.flow("Compare the event boundary with the spatial pattern. These relationships describe concepts, without reconstructing an EEG or assigning times to a patient.", 12)
        for i, t in enumerate(self.data["events"], 1):
            self.y += 12
            self.mark(f"0{i}   /   {t['scale']}", AMBER)
            self.flow(t["label"], 17, SERIF, INK)
            self.flow(t["pattern"]+" "+t["interpretation"], 11)
            self.cite(t["refs"])
        self.next_link("EIMFS evidence case", "case-migration")
        self.page("tracks", "ICISS  /  Observation windows", "One trial, two clocks", True)
        self.flow("Time since trial entry defines the first endpoint. Age defines the later visit. Read combination treatment first, then hormonal treatment alone.", 12)
        for t in self.data["tracks"]:
            self.y += 10
            self.flow(t["label"]+"   /   "+t["clock"], 17, SERIF, TEAL)
            for k in ["seizures","eeg","development","treatment"]:
                self.flow(("EEG" if k=="eeg" else k.title())+". "+t[k], 11, gap=5)
            self.cite(t["refs"])
        self.next_link("Check the randomized comparison", "X06")

        self.page("channel", "Sodium activation  /  Potassium conductance", "Reading the KCNT1 channel", True)
        self.flow("The sodium ion that helps regulate opening and the potassium ion that passes through the channel have different roles.", 13)
        self.box(X, 207, WIDTH, 42, "#cce5df")
        for cx in (X+7+i*14 for i in range(37)):
            self.c.setStrokeColor(HexColor("#7aa9a0"))
            self.c.line(cx, H-212,cx,H-244)
            for yy in (212,244):
                self.c.setFillColor(HexColor("#7aa9a0"))
                self.c.circle(cx,H-yy,4,stroke=0,fill=1)
        self.box(235, 178, 142, 105, PAPER)
        for dx in [238,323]:
            self.box(dx, 187, 51, 85, TEAL, 15)
            self.box(dx-12, 254, 75, 42, "#24877d", 16)
        self.c.setStrokeColor(HexColor(AMBER))
        self.c.setLineWidth(2)
        self.c.line(306, H-166, 306, H-266)
        for dx in (-5,5):
            self.c.line(306, H-166, 306+dx, H-174)
        for x, y, text in [(306,225,"K+"),(261,298,"Na+"),(350,298,"Na+")]:
            self.c.setFillColor(HexColor("#f6d18d"))
            self.c.circle(x, H-y, 14, stroke=0, fill=1)
            self.put(text,x-8,y-6,9,BOLD,INK)
        self.put("Outside", X+14, 181, 11, BOLD, MUTED)
        self.put("Inside", X+14, 267, 11, BOLD, MUTED)
        self.put("Potassium pore", 394, 181, 11, BOLD, TEAL)
        self.put("Sodium sensing", 394, 284, 11, BOLD, TEAL)
        self.y = 334
        self.flow("Schematic cross-section. The arrow depicts outward potassium movement under suitable conditions. No structural scale is implied.", 10.3, color=MUTED)
        self.cite("structure current")
        for label, body, source in [
            ("Channel", "KNa1.1, Slack and Slo2.2 are aliases. A gain of function may involve current size, voltage dependence or sodium sensitivity.", "current structure"),
            ("Neuron", "An increase in firing in a human neuron model and impaired repetitive firing in mouse inhibitory cells can both affect a circuit. They are different observations.", "human mouse"),
            ("Person", "Neither cellular observation establishes that changing a current will improve seizures or development in an individual. A controlled clinical comparison asks a different question.", "mullen clingen")]:
            self.mark(label)
            self.flow(body, 11, gap=5)
            self.cite(source)
        self.next_link("Molecular and clinical evidence", "K07")

        self.page("kyronGuide", "KCNT1  /  Investigational treatment", "KYRON through four measures", True)
        self.flow("The 4 December 2026 sponsor report concerned the first 11 participants in open-label Part 1. Four completed 12 weeks, four had at least six weeks and three had at least three weeks. Participants also took other antiseizure medications. The 17 November abstract described the first four. Its model compared 28 baseline days with six treatment weeks. The reports may overlap. Avoid adding their participant counts.", 11.7)
        self.cite("jazz aes NCT07600736")
        for label, text in [
            ("Frequency", "A 96.9% pooled reduction (95% CI 93.9 to 98.4) was reported. A frequency contrast is distinct from the number of people who passed a response threshold."),
            ("People", "11 of 11 had at least a 50% reduction. Two had no countable seizures during available follow-up. Unequal periods limit interpretation of durability."),
            ("Days", "The reported seizure-free day proportion rose from 15% to 89%. The 74 percentage point difference uses rounded values and does not reveal event dates."),
            ("Safety", "There were 22 treatment-emergent events among nine participants. One mild somnolence event was judged related. Larger, longer studies are needed to understand risk.")]:
            self.panel(label, text, label=="Safety")
        self.flow("These preliminary observations do not establish controlled efficacy. Part 2 addresses the randomized comparison and Part 3 extends safety observation. No registry results were posted at review.", 11)
        self.cite("jazz NCT07600736")
        self.next_link("Reconcile the three groups", "X12")

    def studies(self):
        self.page("studies", "Evidence index", "Study designs and reports", True)
        self.flow("One row can link several reports from one study. Dates refer to the report or public record. Compare treatment assignment, analysis set, duration and outcome definition before comparing numbers.", 12)
        for i, row in enumerate(self.data["studies"], 1):
            self.index_item(row["title"], "study-"+row["id"], f"S{i:02}")
        self.y += 20
        self.panel("US regulatory scope", "The US Epidiolex label, revised May 2026, covers seizures associated with Dravet syndrome, Lennox-Gastaut syndrome or tuberous sclerosis complex from age one. Warnings include liver injury and sedation. The indication is not established by KCNT1 status alone.")
        self.cite("label")
        self.flow("For trial status and eligibility consult the current registry. A registration target does not represent the analyzed population. Study records with no registry results may have related public reports.", 11)
        for i, row in enumerate(self.data["studies"], 1):
            self.page("study-"+row["id"], f"Evidence   /   S{i:02}   /   {row['group']}", row["title"])
            self.mark(row["design"], AMBER)
            self.flow(row["code"]+"   /   "+row["date"], 12, BOLD, TEAL, 22)
            for key, label in [("population", "Study population"), ("endpoint", "Endpoint and time window")]:
                self.flow(label, 18, SERIF, INK)
                self.flow(row[key], 12, gap=18)
            self.panel("Findings", row["result"], size=11.5)
            self.panel("Safety", row["safety"], True, size=11.5)
            self.mark("Limitations")
            self.flow(row["caution"], 11.5)
            self.cite(row["refs"])
            self.next_link("Back to the study index", "studies")

    def cases(self):
        for i, case in enumerate(self.data["cases"], 1):
            self.page("case-"+case["id"], f"Evidence cases   /   C{i:02}", case["title"], i==1)
            self.mark(case["origin"], AMBER)
            self.y += 8
            for s in self.data["steps"]:
                if s["caseId"] != case["id"]:
                    continue
                self.flow(s["heading"], 13, BOLD, INK, 4)
                self.flow(s["context"], 12, gap=6)
                self.flow(s["interpretation"], 11.5, SANS, TEAL, 5)
                self.cite(s["refs"], 14)
            self.next_link("Related chapter   /   "+case["chapter"], case["chapter"])
            self.next_link("Calculation   /   "+case["lab"], case["lab"])

    def labs(self):
        by_id = {f["id"]: f["value"] for f in self.data["facts"]}
        for i, row in enumerate(self.data["labs"]):
            self.page(row["id"], "Calculations  /  "+row["id"], row["title"], i==0)
            self.mark(row["tag"], AMBER)
            self.flow(row["intro"], 11.5)
            self.cite(row["refs"], 12)
            for j, m in enumerate([c for c in self.data["calculations"] if c["lab"] == row["id"]], 1):
                self.flow(f"{j}. {m['prompt']}", 11, BOLD, INK, 3)
                keys = [by_id[k] for k in m["keys"].split()]
                value = m["expected"]
                unit = m["unit"]
                display = f"{value:.1f}%" if unit == "%" else f"{value:g} {unit}"
                if "points" in unit:
                    display = f"{value:.1f} {unit}"
                self.flow(f"{formula(m['op'], keys)}   =   {display}", 12, BOLD, TEAL, 3, 12)
                self.flow(m["explanation"], 10.6, SANS, BODY, 12, 12)
            self.panel("Interpretation", row["caution"], size=10.8)
            self.next_link("Related topic   /   "+row["lesson"], row["lesson"])

    def glossary(self):
        self.page("glossary", "Reader reference", "Glossary", True)
        for r in self.data["glossary"]:
            height = len(lines(r["meaning"], SANS, 11, WIDTH))*15.2 + len(lines(r["term"], SERIF, 15, WIDTH))*21+39
            if self.y+height > 738:
                self.page("terms-"+r["id"], "Reader reference", "Glossary")
            self.flow(r["term"], 15, SERIF, INK, 4)
            self.flow(r["meaning"], 11, gap=4)
            self.cite(r["refs"], 12)

    def references(self):
        self.page("sources", "Public records", "References", True)
        self.flow("Article years follow the indexed citation. Site and registry dates are recorded at review.", 11, gap=15)
        for i, r in enumerate(self.data["sources"], 1):
            title = lines(r["title"], BOLD, 10.7, WIDTH-36)
            info = f"{r['author']} ({r['year']}). {r['venue']}. {r['locator']}."
            if r["correction"]:
                info += f" See correction [{self.ref[r['correction']]}]."
            if r["pmid"]:
                info += " PMID "+r["pmid"]+"."
            detail = lines(info, SANS, 10, WIDTH-36)
            height = 14*len(title) + 13*len(detail) + 19
            if self.y + height > 735:
                self.page("source-page-"+str(i), "Public records", "References")
            self.c.bookmarkHorizontalAbsolute("ref"+str(i), H-self.y+14, left=0)
            self.put(f"[{i}]", X, self.y, 10.5, BOLD, AMBER)
            for line in title:
                self.put(line, X+36, self.y, 10.7, BOLD, TEAL, r["url"])
                self.y += 14
            self.y += 3
            for line in detail:
                self.put(line, X+36, self.y, 10, SANS, BODY)
                self.y += 13
            self.box(X, self.y+6, WIDTH, .6, RULE)
            self.y += 16


def formula(op, numbers):
    items = [str(n) for n in numbers]
    a, b = items[:2]
    if op == "sum":
        return " + ".join(items)
    if op == "share":
        return f"100 × {a} / ({' + '.join(items)})"
    if op == "diff":
        return f"{a} - {b}"
    if op == "change":
        return f"100 × ({a} - {b}) / {a}"
    if op == "pct":
        return f"100 × {a} / {b}"
    c = items[2]
    if op == "both":
        return f"{b}/{a} with benefit and {c}/{a} with the safety finding. Overlap"
    if op == "remaining":
        return f"{a} - ({b} + {c})"
    d = items[3]
    if op == "coverage":
        return f"({a} + {b}) - ({c} + {d})"
    if op == "gap":
        return f"100 × ({a}/{b} - {c}/{d})"
    raise ValueError(op)


def guide(data):
    book = Book(data)
    book.intro()
    book.lessons()
    book.patterns()
    book.studies()
    book.cases()
    book.labs()
    book.glossary()
    book.references()
    book.c.save()
    return book.out.getvalue()
