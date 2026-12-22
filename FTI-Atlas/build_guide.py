"""Render the printable FTI Atlas companion from the merged atlas records."""

from io import BytesIO
from math import ceil
from pathlib import Path
from urllib.parse import urlsplit

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


W, H = letter
LEFT, RIGHT = 44, W - 44
WIDTH = RIGHT - LEFT
PINE = HexColor("#103f39")
INK = HexColor("#1b3433")
GRAY = HexColor("#455f5b")
TEAL = HexColor("#12665b")
RUST = HexColor("#9e4625")
MINT = HexColor("#e3f0e9")
CREAM = HexColor("#faf6eb")
HAIR = HexColor("#b5c9c0")
BODY, BOLD, SERIF = "AtlasSans", "AtlasBold", "AtlasSerif"
DATE = "22 December 2026"

# Page titles double as the clickable contents and the PDF outline.
PAGES = [
    ("Contents", "Farnesyltransferase inhibitors"),
    ("Chapters 1–4", "From mevalonate to a protein tail"),
    ("Chapters 5–6", "Which lipid remains?"),
    ("Chapters 7–8", "Signaling and the nuclear envelope"),
    ("Chapters 9–11", "Division, protein folding and death"),
    ("Chapters 12, 14, 17", "Where resistance begins"),
    ("Chapter 13", "Seven inhibitors and their assays"),
    ("Chapters 15, 18", "From a marker to a prediction"),
    ("Case 1   /   Chapter 16", "Acute myeloid leukemia"),
    ("Case 2   /   Chapter 16", "Head and neck squamous cell carcinoma"),
    ("Case 3   /   Chapter 16", "Hutchinson-Gilford progeria syndrome"),
    ("Reference index", "Sources and study locations"),
]


def register_fonts():
    root = Path("/System/Library/Fonts/Supplemental")
    if root.is_dir():
        files = ("Arial.ttf", "Arial Bold.ttf", "Georgia.ttf")
    else:
        root = Path("/usr/share/fonts/truetype/liberation2")
        files = ("LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf", "LiberationSerif-Regular.ttf")
    for family, file in zip((BODY, BOLD, SERIF), files):
        pdfmetrics.registerFont(TTFont(family, str(root / file)))


class Guide:
    """Positions are in points measured from the top left throughout."""

    def __init__(self, data, stream):
        self.pdf = Canvas(stream, pagesize=letter, invariant=1, pageCompression=1, initialFontName=BODY)
        self.pdf.setTitle("Farnesyltransferase inhibitors | FTI Atlas reference guide")
        self.pdf.setAuthor("FTI Atlas")
        self.pdf.setCreator("FTI Atlas")
        # Noon UTC keeps the reviewed date in both UTC and US local time.
        self.pdf.setDateFormatter(lambda *_: "D:20261222120000Z")
        self.pdf.setSubject(f"Educational review • Evidence reviewed {DATE}")
        self.sources = {s["id"]: s for s in data["sources"]}
        self.trials = {t["id"]: t for t in data["trials"]}
        self.drugs = data["drugs"]
        self.citations = {}
        self.page = 0

    def text(self, x, top, value, size=11, font=BODY, color=INK, align="left"):
        self.pdf.setFont(font, size)
        self.pdf.setFillColor(color)
        draw = {"left": self.pdf.drawString, "right": self.pdf.drawRightString,
                "center": self.pdf.drawCentredString}[align]
        draw(x, H - top, value)

    def paragraph(self, x, y, value, width=WIDTH, size=11.6, leading=15.6, color=INK, font=BODY):
        for line in simpleSplit(value, font, size, width):
            self.text(x, y + size, line, size, font, color)
            y += leading
        return y

    def box(self, x, y, width, height, color):
        self.pdf.setFillColor(color)
        self.pdf.rect(x, H - y - height, width, height, stroke=0, fill=1)

    def line(self, x1, y1, x2, y2, color=HAIR, width=0.65):
        self.pdf.setStrokeColor(color)
        self.pdf.setLineWidth(width)
        self.pdf.line(x1, H - y1, x2, H - y2)

    def dot(self, x, y, r=3, color=TEAL):
        self.pdf.setFillColor(color)
        self.pdf.circle(x, H - y, r, stroke=0, fill=1)

    def link(self, dest, x, y, width, height):
        self.pdf.linkRect("", dest, Rect=(x, H - y - height, x + width, H - y),
                          relative=0, thickness=0)

    def refs(self, keys, y, right=RIGHT):
        """Link each number to the location of that source in the printed index."""
        keys = keys.split() if isinstance(keys, str) else keys
        numbers = [(key, self.citations.setdefault(key, len(self.citations) + 1)) for key in keys]
        for key, number in reversed(numbers):
            label = f"[{number}]"
            width = pdfmetrics.stringWidth(label, BOLD, 9.2)
            self.text(right, y, label, 9.2, BOLD, TEAL, "right")
            self.link(key, right - width - 1, y - 10, width + 2, 13)
            right -= width + 5

    def begin(self, theme=""):
        self.page += 1
        number = self.page
        chapter, name = PAGES[min(number, len(PAGES)) - 1]
        self.pdf.bookmarkPage(f"p{number}")
        if number <= len(PAGES):
            self.pdf.addOutlineEntry(name, f"p{number}")
        self.box(0, 0, W, 5, PINE)
        self.text(LEFT, 33, "FTI  /  ATLAS", 11, BOLD, PINE)
        self.text(LEFT + 88, 33, "Reference guide", 10.4, BODY, GRAY)
        self.text(RIGHT, 33, "EDUCATIONAL REVIEW     /     " + DATE.upper(), 8.7, BOLD, GRAY, "right")
        self.line(LEFT, 47, RIGHT, 47)
        self.line(LEFT, 747, RIGHT, 747)
        self.text(LEFT, 767, "Contents", 9.2, BOLD, TEAL)
        self.link("p1", LEFT, 755, 48, 15)
        self.text(LEFT + 64, 767, "Sources", 9.2, BOLD, TEAL)
        self.link(f"p{len(PAGES)}", LEFT + 64, 755, 45, 15)
        self.text(W / 2, 767, "For education. This guide does not provide medical advice.",
                  8.8, BODY, GRAY, "center")
        self.text(RIGHT, 768, f"{number:02}", 12, BOLD, PINE, "right")
        if number == 1:
            return
        if number >= len(PAGES):
            return
        self.text(LEFT, 75, chapter.upper(), 9.2, BOLD, RUST)
        self.text(RIGHT, 75, theme.upper(), 9.2, BOLD, GRAY, "right")
        size = min(30, WIDTH / pdfmetrics.stringWidth(name, SERIF, 1))
        self.text(LEFT, 115, name, size, SERIF, PINE)

    def end(self, y):
        if y > 737:
            raise ValueError(f"Content overlaps footer on page {self.page}: {y:.1f}")
        self.pdf.showPage()

    def section(self, y, heading, body, refs):
        self.line(LEFT, y, RIGHT, y)
        self.text(LEFT, y + 21, heading, 15.5, SERIF, PINE)
        self.refs(refs, y + 20)
        return self.paragraph(LEFT, y + 29, body, size=11.25, leading=14.6) + 14

    def note(self, y, heading, body, refs):
        lines = simpleSplit(body, BODY, 11.4, WIDTH - 30)
        height = 42 + 15 * len(lines)
        self.box(LEFT, y, WIDTH, height, CREAM)
        self.box(LEFT, y, 3, height, RUST)
        self.text(LEFT + 15, y + 19, heading.upper(), 9.2, BOLD, RUST)
        self.refs(refs, y + 19, RIGHT - 14)
        self.paragraph(LEFT + 15, y + 27, body, WIDTH - 30, 11.4, 15)
        return y + height

    def table(self, y, headers, rows, widths):
        """Two or three text columns. The last item per row contains its sources."""
        self.box(LEFT, y, WIDTH, 26, PINE)
        x = LEFT
        for head, width in zip(headers, widths):
            self.text(x + 9, y + 17, head, 9.8, BOLD, white)
            x += width
        y += 26
        for i, row in enumerate(rows):
            cells = row[:-1]
            heights = [len(simpleSplit(s, BOLD if j == 0 else BODY, 10.9, widths[j] - 18))
                       for j, s in enumerate(cells)]
            heights[0] += 1
            height = max(heights) * 14 + 14
            if i % 2 == 0:
                self.box(LEFT, y, WIDTH, height, MINT)
            x = LEFT
            for j, (s, width) in enumerate(zip(cells, widths)):
                self.paragraph(x + 9, y + 7, s, width - 18, 10.9, 14,
                               PINE if j == 0 else INK, BOLD if j == 0 else BODY)
                x += width
            self.refs(row[-1], y + height - 10, LEFT + widths[0] - 11)
            y += height
        self.line(LEFT, y, RIGHT, y)
        return y + 20

    def cover(self):
        self.begin()
        self.text(LEFT, 86, "MOLECULAR PHARMACOLOGY    /    18 CHAPTERS", 10, BOLD, RUST)
        self.text(LEFT - 2, 148, "Farnesyltransferase", 47, SERIF, PINE)
        self.text(LEFT - 2, 198, "inhibitors", 47, SERIF, PINE)
        self.paragraph(LEFT, 222, "How a change at one cysteine can redirect a protein, alter a cell’s "
                       "behavior and shape a clinical experiment.", WIDTH - 12, 16, 21, GRAY, SERIF)
        self.box(LEFT, 296, WIDTH, 94, MINT)
        for i, (heading, question) in enumerate([
            ("The substrate", "Which protein loses its lipid?"),
            ("The response", "What changes in that cell?"),
            ("The evidence", "What did the study measure?"),
        ]):
            x = LEFT + 16 + 174 * i
            self.text(x, 322, f"0{i+1}   /   {heading.upper()}", 9.4, BOLD, TEAL)
            self.paragraph(x, 334, question, 143, 13.8, 17.4, PINE, SERIF)
            if i:
                self.line(x - 16, 311, x - 16, 375)
        self.text(LEFT, 430, "Inside the guide", 19, SERIF, PINE)
        self.text(RIGHT, 428, "SELECT A TITLE TO OPEN A PAGE", 8.2, BOLD, GRAY, "right")
        for i, (_, title) in enumerate(PAGES[1:]):
            col = i >= 6
            x = LEFT + (269 if col else 0)
            y = 449 + 31 * (i % 6)
            self.line(x, y, x + 254, y)
            self.text(x, y + 20, f"{i + 2:02}", 10, BOLD, RUST)
            self.text(x + 24, y + 20, title, 11.1, BODY, PINE)
            self.link(f"p{i + 2}", x, y, 254, 30)
        self.line(LEFT, 657, RIGHT, 657)
        self.text(LEFT, 680, "Scope and citations", 12, BOLD, PINE)
        y = self.paragraph(LEFT, 689, "Selected evidence reviewed on 22 December 2026. Study cutoffs vary. "
                           "Numbers in brackets link to the reference index. External articles require a connection. "
                           "The companion atlas contains the full evidence tables and study limitations.",
                           WIDTH, 10.6, 14.3, GRAY)
        self.end(y)

    def chemistry(self):
        self.begin("Lipid donors and enzyme chemistry")
        y = self.section(133, "A clue from yeast", "A farnesyl group on a yeast mating signal was identified in "
                         "1988. A related modification on RAS proteins connected this chemistry to cancer. "
                         "Farnesyltransferase (FTase) became a way to test how a lipid affects protein function.",
                         "d3056940 d2682646")
        self.box(LEFT, y, WIDTH, 204, MINT)
        self.text(LEFT + 14, y + 21, "THE MEVALONATE BRANCH POINT", 9.5, BOLD, TEAL)
        self.refs("b-iso b-fdps b-ggpp b-ggt b-ft", y + 21, RIGHT - 14)
        self.text(LEFT + 15, y + 47, "Mevalonate supplies five-carbon building blocks.", 11, BODY, INK)
        self.box(LEFT + 15, y + 71, 112, 69, PINE)
        self.text(LEFT + 71, y + 101, "FPP", 20, SERIF, white, "center")
        self.text(LEFT + 71, y + 122, "15 carbons", 10.4, BODY, white, "center")
        for i, (label, endpoint) in enumerate([
            ("FTase", "Farnesylated protein"),
            ("Add IPP to make GGPP", "GGTase-I adds a 20-carbon lipid"),
            ("Squalene pathway", "Sterols"),
        ]):
            top = y + 67 + i * 40
            self.line(LEFT + 127, y + 106, LEFT + 153, y + 106, TEAL, 1.2)
            self.line(LEFT + 153, y + 106, LEFT + 153, top, TEAL, 1.2)
            self.line(LEFT + 153, top, LEFT + 173, top, TEAL, 1.2)
            self.dot(LEFT + 173, top, 2.7)
            self.text(LEFT + 185, top + 4, label, 10.3, BOLD, PINE)
            self.line(LEFT + (225 if i == 0 else 312), top, LEFT + 332, top, TEAL)
            self.text(LEFT + 340, top + 4, endpoint, 10.6)
        self.line(LEFT + 276, y + 67, LEFT + 276, y + 53, RUST, 1.8)
        self.line(LEFT + 270, y + 67, LEFT + 282, y + 67, RUST, 2)
        self.text(LEFT + 285, y + 56, "FTase inhibitor", 9.5, BOLD, RUST)
        self.paragraph(LEFT + 15, y + 168,
                       "FPP = farnesyl diphosphate. IPP = isopentenyl diphosphate. GGPP = geranylgeranyl "
                       "diphosphate. GGTase-I = geranylgeranyltransferase type I.", WIDTH - 30, 9.7, 12.4, GRAY)
        y = self.section(y + 224, "Recognize the acceptor", "FTase pairs FNTA with FNTB. GGTase-I shares "
                         "FNTA but uses PGGT1B. A common recognition signal is a C-terminal CaaX motif, with "
                         "cysteine followed by two often aliphatic residues and a final residue. A motif alone "
                         "does not establish that an enzyme modifies the protein in cells.", "b-ft b-ggt b-longtail")
        y = self.section(y, "Follow the cysteine", "The cysteine sulfur binds zinc and forms a thioether "
                         "bond to the farnesyl group. In canonical RAS processing, RCE1 removes the last three "
                         "residues and ICMT methylates the newly exposed carboxyl group. An additional signal "
                         "such as palmitoylation or a basic region helps direct the protein to the plasma membrane.",
                         "b-zinc b-cycle b-caax b-anchor")
        self.end(self.note(y, "Why the branch matters", "Statins act upstream at HMG-CoA reductase. "
                           "Restoring FPP can feed several branches. Rescue with FPP alone cannot identify "
                           "the protein or even the particular lipid responsible for a phenotype.", "b-hmg b-iso"))

    def lipid(self):
        self.begin("Prenylation and bypass")
        self.paragraph(LEFT, 133, "Prenylation attaches a lipid to a protein. After FTase inhibition, a newly "
                       "made protein may remain unmodified or accept a different lipid. Measure both routes.")
        y = self.table(182, ["Protein", "Observation", "Limit of the inference"], [
            ("HRAS", "In cells expressing individual isoforms, inhibition disrupted HRAS prenylation "
             "and membrane association.", "Loss of membrane binding still requires a separate test of "
             "tumor dependence.", "b-ras"),
            ("KRAS", "KRAS4A and KRAS4B incorporated geranylgeranyl groups and remained membrane-associated.",
             "Gene-level measurements can conceal different targeting signals in the two splice forms.",
             "b-ras b-splice"),
            ("NRAS", "NRAS could use an alternative lipid. In a lung cancer panel it redistributed only in NCI-H1975.",
             "An available alternative enzyme does not guarantee preserved localization in every cell.",
             "b-ras b-lung"),
            ("RhoB", "FTase blockade shifted the balance from farnesylated to geranylgeranylated RhoB.",
             "The lipid switch can change where the protein acts and how receptors move through endosomes.",
             "b-rholipid b-trafficking"),
        ], [89, 225, 210])
        y = self.section(y, "What did the proteomic study count?",
                         "In one human cell line, EA.hy926, dual probes identified 80 high-confidence "
                         "prenylated proteins across both lipid classes. Investigators mapped 26 distinct "
                         "modified peptides to 18 proteins. Different processing states of a single tail can "
                         "generate multiple peptides.", "b-probes")
        y = self.section(y, "Location answers a separate question",
                         "Across four lung cancer lines, 116 proteins met the enrichment and sequence filters. "
                         "Twelve met additional redistribution criteria after tipifarnib. A change in fraction "
                         "can reflect altered trafficking or assembly with other proteins.", "b-lung")
        self.end(self.note(y, "Evidence for switching", "Look for a fall in farnesyl labeling accompanied "
                           "by increased geranylgeranyl labeling on the same protein. Account for total protein "
                           "abundance and check localization and signaling independently.", "b-probes b-lung"))

    def signaling(self):
        self.begin("Mechanisms beyond RAS")
        y = self.section(133, "RHEB activates a membrane-associated kinase",
                         "Nutrient signals help position mechanistic target of rapamycin complex 1 (mTORC1) "
                         "on lysosomal membranes. GTP-bound RHEB changes the shape of mTOR and stimulates its "
                         "kinase activity. RHEB can act through transient membrane contacts that are difficult "
                         "to see in a steady-state image.", "b-allostery b-membrane b-transient")
        y = self.table(y, ["Experiment", "Finding", "Interpretation"], [
            ("Rescue", "Lonafarnib reduced S6 phosphorylation. An engineered RHEB tail that accepted a "
             "geranylgeranyl group preserved the signal.", "The rescue implicates RHEB lipidation. It "
             "cannot establish natural bypass by the native protein.", "b-rheb"),
            ("Location", "In stimulated NIH3T3 fibroblasts, FTI-277 reduced a cytosolic mTORC1 response "
             "while nuclear activity persisted.", "Nuclear activity still required RHEB. A whole-cell "
             "average can conceal a compartment-specific effect.", "b-nuclear"),
        ], [92, 226, 206])
        y = self.section(y, "The lamin A tail is normally temporary",
                         "Prelamin A gains a farnesyl group at its CSIM tail. After trimming and methylation, "
                         "ZMPSTE24 cleaves off 15 residues including the modified cysteine. In classic "
                         "Hutchinson-Gilford progeria syndrome, altered LMNA splicing removes 50 amino acids, "
                         "including the site of that final cut.", "b-lamin b-foo b-fibro")
        self.box(LEFT, y, WIDTH, 94, MINT)
        for i, (precursor, action, result) in enumerate([
            ("Prelamin A", "Final cleavage", "Mature lamin A lacks the lipid"),
            ("Progerin", "Cleavage site absent", "The modified tail persists"),
        ]):
            top = y + 29 + 40 * i
            self.text(LEFT + 15, top, precursor, 12, BOLD, PINE)
            self.line(LEFT + 112, top - 4, LEFT + 139, top - 4, TEAL, 1.2)
            self.dot(LEFT + 139, top - 4, 2.3)
            self.text(LEFT + 151, top, action, 11.2, BODY, INK)
            self.text(LEFT + 306, top, result, 11.2, BOLD, RUST if i else PINE)
        self.line(LEFT + 15, y + 47, RIGHT - 15, y + 47)
        y = self.section(y + 107, "Production and clearance are distinct",
                         "In an inducible fibroblast model, FTI-277 slowed accumulation during progerin "
                         "production. It did not speed removal of an already farnesylated pool. A change in "
                         "nuclear shape in culture cannot determine the effect on survival.", "b-foo b-fibro")
        self.end(self.note(y, "Clinical connection", "Case 3 on page 11 examines lonafarnib and survival in a matched "
                           "natural history comparison.", "c-label"))

    def cell_fates(self):
        self.begin("Mechanisms beyond RAS")
        y = self.section(133, "At the kinetochore",
                         "The kinetochore links a chromosome to spindle microtubules. Changing cysteine 602 "
                         "of Spindly prevented farnesyl labeling, reduced motor recruitment and delayed chromosome "
                         "alignment. The CENP-E tail also supports the outer layer independently of its motor.", "b-spindly b-corona")
        y = self.section(y, "A chaperone and its client",
                         "DNAJA1, also called HDJ-2, changes migration on a gel when farnesylation is blocked. "
                         "In pancreatic cancer cells expressing p53 R175H, normal DNAJA1 restored mutant p53 "
                         "abundance after chaperone depletion. Replacing its acceptor cysteine with serine "
                         "prevented rescue. Other p53 variants had different responses.", "b-hdj b-shift b-chaperone")
        y = self.section(y, "RhoB can redirect a receptor",
                         "FTase inhibition increased endosomal geranylgeranylated RhoB. More epidermal growth "
                         "factor receptors returned to the surface. In transformed mouse fibroblasts lacking RhoB, "
                         "apoptosis fell despite sustained inhibition of HRAS processing.",
                         "b-trafficking b-rhonull")
        y = self.table(y, ["Model", "What changed after tipifarnib?", "What remains uncertain?"], [
            ("Lymphoid cells", "Reduced RAF, MEK and ERK signaling increased BIM, a protein that favors cell death.",
             "BCL2 overexpression protected cells. Patient selection by this pathway remains unproven.", "b-lymphoid"),
            ("Myeloid cells", "Impaired RHEB signaling accompanied stabilization of BAX and PUMA. Depleting "
             "death mediators reduced killing.", "The same drug can reach the cell-death machinery through "
             "different upstream signals.", "b-myeloid"),
            ("Lung cancer cells", "Two tested lines showed increased lipid peroxidation. Responses to a "
             "GPX4 inhibitor combination varied by line.", "Lipid damage raises the possibility of ferroptosis. "
             "A viability assay alone cannot identify a mode of death.", "b-lung"),
        ], [103, 215, 206])
        self.end(self.note(y, "Interpret the readout", "In multiple myeloma, the HDJ-2 processing change did not "
                           "correlate with disease stabilization. A clinical outcome needs its own evidence.",
                           "c-myeloma"))

    def resistance(self):
        self.begin("Host response and combinations")
        y = self.section(133, "First locate the source of the response",
                         "In a mouse model of human papillomavirus-positive, HRAS-mutant head and neck "
                         "cancer, removing CD8 T cells weakened tipifarnib activity. Immune dependence was "
                         "less pronounced in the virus-negative model. The models differed in several ways, "
                         "so this comparison cannot establish viral status as a treatment marker.", "c-immune")
        y = self.section(y, "Cells can exchange more than soluble signals",
                         "Small vesicles from neuroblastoma cells impaired natural killer cell function in "
                         "preclinical work. Tipifarnib improved tumor growth control with the GD2 antibody "
                         "dinutuximab in mice. The effect could involve both host and tumor cells. Vesicle "
                         "number, contents and recipient-cell function require separate measurements.", "c-vesicles")
        y = self.table(y, ["Escape route", "Observed in the model", "Evidence needed"], [
            ("Early feedback", "In Hras-driven thyroid tumors, MAPK activity could recover. Adding a MEK "
             "inhibitor improved outcomes in mice.", "Compare early and late pathway activity during sustained "
             "target inhibition.", "c-thyroid"),
            ("Genetic change", "Distinct resistant thyroid tumors carried a truncating Nf1 variant or an "
             "activating Gnas variant.", "Pair pretreatment and progression samples. Test whether the change "
             "reproduces resistance.", "c-thyroid"),
            ("Cell survival", "In the resistant leukemia line K562/RR, HDJ-2 processing still changed, "
             "but activation of caspases was weak.", "Check where the signal stops between altered processing "
             "and execution of cell death.", "c-escape"),
        ], [105, 221, 198])
        y = self.section(y, "Why add a second drug?",
                         "In selected head and neck tumor models, adding tipifarnib to the PI3Kα inhibitor "
                         "alpelisib suppressed the return of mTOR signaling. Depleting HRAS and RHEB reproduced "
                         "key changes. That supports a mechanism to test with a clinical comparator.", "c-pi3k")
        self.end(self.note(y, "KURRENT-HN  /  Phase 1", "Among 45 treated for head and neck squamous cell "
                           "carcinoma, four of 14 with PIK3CA alterations at one dose level responded. The "
                           "14 March 2025 data do not isolate either agent’s effect or establish clinical synergy.",
                           "c-kurrent"))

    def compounds(self):
        self.begin("Chemical form and selectivity")
        self.paragraph(LEFT, 137, "Read across each row. An enzyme assay, protein processing in a cell and "
                       "a patient outcome measure different steps. The entries do not support a potency ranking.")
        profiles = {
            "Tipifarnib": ("Competes with protein acceptors while the lipid donor can remain bound.",
                           "Changing the peptide from lamin B to KRAS4B changed the concentration needed "
                           "to halve enzyme activity.", "d15170324 d11196150"),
            "Lonafarnib": ("A tricyclic inhibitor that contacts the isoprenoid part of the donor.",
                           "The labeled use in progeria addresses abnormal protein processing. See the "
                           "survival analysis on page 11.", "d10377218 c-label"),
            "Darlifarnib": ("KO-2806. Experimental systems link FTase blockade to RHEB-dependent mTORC1 activity.",
                            "Its proposed role in combinations includes suppression of growth signals "
                            "that persist during RAS inhibition.", "d41661652"),
            "BMS-214662": ("Occupies the protein-binding region of FTase with the lipid donor present.",
                           "In one dose cohort blood enzyme activity recovered within 24 hours. "
                           "When a sample is collected matters.", "d15170324 d15073096"),
            "L-778,123": ("A dual inhibitor of FTase and GGTase-I with different binding modes.",
                          "HDJ-2 and RAP1A processing changed in blood cells, but inhibition of KRAS "
                          "processing was not detected there.", "d15248757 d12479371"),
            "FTI-277": ("Methyl ester used in cells. The related acid FTI-276 was tested on purified enzyme.",
                        "Unprocessed HRAS could bind RAF in the cytoplasm without activating its kinase.",
                        "d7592920"),
            "FTI-2153": ("Methyl ester of FTI-2148, a compound that mimics a protein recognition sequence.",
                         "Cellular processing assays used the ester. The reported A549 lung cancer mouse "
                         "xenograft study used the acid.", "d10519405"),
        }
        y = self.table(187, ["Compound", "Mechanism or form", "How to read the experiment"],
                       [(d["name"], *profiles[d["name"]]) for d in self.drugs], [103, 202, 219])
        self.end(self.note(y, "FIT-001  /  Early combination results",
                           "With darlifarnib plus adagrasib in KRAS G12C solid tumors, 25 of 30 treated patients "
                           "had a post-baseline scan in the ASCO report. Activity included unconfirmed responses. "
                           "Grade 3 or worse neutropenia occurred in 30% of treated patients. There was no "
                           "adagrasib-only comparator.", "c-adagrasib"))

    def prediction(self):
        self.begin("Computational translation")
        y = self.section(133, "State the question before opening a dataset",
                         "A pharmacodynamic marker reports a change after drug exposure. A prognostic marker "
                         "describes differences in outcome regardless of treatment. A predictive marker identifies "
                         "a difference in treatment effect. For prediction of benefit, compare treatments within "
                         "both marker groups and test the interaction.", "c-prognosis c-myeloma")
        self.box(LEFT, y, WIDTH, 151, MINT)
        self.text(LEFT + 14, y + 21, "HYPOTHETICAL MODEL    /    LUNG CANCER LINE L07", 9.5, BOLD, TEAL)
        self.refs("c-ceres c-chronos b-lung", y + 21, RIGHT - 13)
        for i, (measure, value) in enumerate([
            ("Mutation", "NRAS variant"), ("Baseline RNA", "Low PGGT1B"),
            ("Gene dependency", "Strong FNTB effect"), ("Tipifarnib", "Little inhibition"),
        ]):
            x = LEFT + 14 + 126 * i
            self.text(x, y + 47, measure, 10, BOLD, GRAY)
            self.text(x, y + 67, value, 11.4, BOLD, PINE)
        self.line(LEFT + 14, y + 79, RIGHT - 14, y + 79)
        self.paragraph(LEFT + 14, y + 88, "Join measurements by stable model ID. A knockout can impair fitness "
                       "more than partial enzyme inhibition. Use copy-number-corrected gene effects and compare "
                       "prediction of measured drug response with a lineage-only baseline. Hold out whole cell lines "
                       "within each lineage, keeping replicates together.", WIDTH - 28, 10.8, 13.8)
        y = self.section(y + 168, "Separate baseline from consequence",
                         "After 72 hours of tipifarnib, T-cell lines showed lower expression of cell-cycle "
                         "and metabolic programs. A post-treatment expression signature may describe growth arrest. "
                         "Keep those measurements out of a pretreatment classifier.", "c-rna")
        y = self.section(y, "Pair phosphoproteomics with protein abundance",
                         "A declining phosphopeptide signal can reflect less parent protein. Compare the two "
                         "measurements and record the sampling time. Measure lipid incorporation and localization "
                         "separately to distinguish substrate processing from downstream signaling.",
                         "c-phospho b-probes b-lung")
        y = self.section(y, "Preserve the independent biological replicate",
                         "Single-cell profiles from a patient-derived bladder cancer xenograft separated residual "
                         "human tumor cells from supporting mouse cells. To generalize, collect paired samples from "
                         "independent donors. Sum counts within donor, cell type and time point for a pseudobulk "
                         "analysis. Evaluate cell proportions separately.", "c-bladder c-singlecell")
        self.end(self.note(y, "Before interpreting a model",
                           "Specify the outcome, freeze the model and evaluate held-out data. A successful cell-line "
                           "prediction still needs a treatment comparison in patients to establish clinical value.",
                           "c-prognosis"))

    def leukemia(self):
        self.begin("Randomized comparison")
        trial = self.trials["ct-aml"]
        y = self.section(133, "Can a remission signal predict longer survival?",
                         f"{trial['study']}. {trial['design']} {trial['population']} {trial['denominator']} "
                         f"{trial['cutoff']}", trial["refs"])
        self.box(LEFT, y, WIDTH, 155, MINT)
        self.text(LEFT + 15, y + 21, "PRIMARY ENDPOINT    /    MEDIAN OVERALL SURVIVAL", 9.5, BOLD, TEAL)
        self.refs(trial["refs"], y + 21, RIGHT - 14)
        for i, (label, days, color) in enumerate([
            ("Tipifarnib", 107, PINE), ("Best supportive care", 109, RUST),
        ]):
            top = y + 40 + 32 * i
            self.text(LEFT + 15, top + 13, label, 11.4, BOLD, INK)
            self.box(191, top, days * 2.55, 16, color)
            self.text(484, top + 13, f"{days} days", 11.5, BOLD, color)
        self.line(191, y + 36, 191, y + 93, GRAY)
        self.paragraph(LEFT + 15, y + 104, "Hazard ratio 1.02 for tipifarnib versus supportive care. "
                       "Stratified log-rank P = 0.843. The study did not demonstrate longer survival.",
                       WIDTH - 30, 11.2, 14.5)
        y = self.section(y + 176, "Read safety alongside activity",
                         "Complete responses occurred in 8% on tipifarnib. Grade 3–4 infections affected 39% "
                         "versus 33% and febrile neutropenia affected 16% versus 10%, respectively, on tipifarnib "
                         "and supportive care. The comparator reflects historical practice.", "c-aml")
        y = self.section(y, "Could a marrow expression ratio enrich for responders?",
                         "In 58 independent relapsed or refractory samples, the RASGRP1/APTX classifier had "
                         "92% negative and 28% positive predictive value. These values depend on response frequency "
                         "and can change in another population.", "c-ratio")
        other = self.trials["ct-prospective"]
        y = self.section(y, "A prospective test of selection",
                         f"{other['study']}. Of 62 who consented, 21 had a marrow RASGRP1/APTX ratio of "
                         "at least 5. After three early replacements, two of 18 evaluable patients achieved "
                         "complete remission (11%). The trial stopped early.", other["refs"])
        self.end(self.note(y, "What the comparison resolves",
                           "Remission frequency in a selected single arm cannot establish how a marker "
                           "modifies survival benefit compared with a control.", "c-prognosis c-ratio-registry"))

    def head_neck(self):
        self.begin("Selection and independent review")
        initial, later = self.trials["ct-ho"], self.trials["ct-aim"]
        y = self.section(133, "How did the first cohort narrow?",
                         f"{initial['study']}. {initial['population']} Researchers introduced these criteria "
                         "after examining early results. The cutoff was 10 April 2020.", initial["refs"])
        self.box(LEFT, y, WIDTH, 137, MINT)
        self.text(LEFT + 15, y + 22, "KO-TIP-001    /    INVESTIGATOR ASSESSMENT", 9.5, BOLD, TEAL)
        self.refs(initial["refs"], y + 22, RIGHT - 14)
        for i, (number, label) in enumerate([
            (31, "Treated"), (22, "Selected"), (20, "Evaluable"), (11, "Partial responses"),
        ]):
            x = LEFT + 66 + 130 * i
            self.text(x, y + 60, str(number), 27, SERIF, RUST if i == 3 else PINE, "center")
            self.text(x, y + 81, label, 10.5, BOLD, PINE, "center")
            if i < 3:
                self.line(x + 32, y + 51, x + 96, y + 51, TEAL, 1.2)
                self.dot(x + 96, y + 51, 2.6)
        self.paragraph(LEFT + 15, y + 95, "Thirty patients were on trial and one received expanded access. "
                       "One selected patient withdrew consent and one deteriorated before assessment.",
                       WIDTH - 30, 10.9, 14)
        y = self.table(y + 151, ["Analysis", "Confirmed response by RECIST 1.1", "Interpretation"], [
            ("Initial study", "11/20 evaluable patients (55%, 95% confidence interval 31.5–76.9%).",
             "Results were 11/22 (50%) among all selected and 10/19 among evaluable trial participants alone.",
             initial["refs"]),
            ("AIM-HN", "Independent review found 10/50 responses (20%, 95% confidence interval 10–34%).",
             "Investigators reported 15/50 (30%) in the same group. The independent review was primary.",
             later["refs"]),
        ], [105, 203, 216])
        y = self.section(y + 5, "Who entered the later analysis?",
                         "AIM-HN treated 59 patients after a platinum-containing regimen. The primary analysis "
                         "included all 50 who received at least one dose and had HRAS variant frequency of "
                         f"at least 20%. {later['cutoff']}",
                         later["refs"])
        self.end(self.note(y + 5, "Why the percentages differ", "The 55% and 20% estimates differ in selection, "
                           "reviewer and analysis set. Neither trial included a randomized treatment comparator. "
                           "Tumor purity and copy number can also change the fraction of variant reads.",
                           "c-ho c-aim c-purity"))

    def progeria(self):
        self.begin("Regulatory evidence")
        trial = self.trials["ct-hgps"]
        y = self.section(133, "What use does the US label support?",
                         "Lonafarnib is indicated to reduce mortality risk in Hutchinson-Gilford progeria "
                         "syndrome from 12 months of age with body surface area at least 0.39 m². It inhibits "
                         "farnesylation of progerin and its accumulation at the inner nuclear membrane. Separate "
                         "criteria cover certain processing-deficient progeroid laminopathies.", trial["refs"])
        y = self.section(y, "Who was compared?",
                         f"{trial['denominator']} Follow-up for each pair began at the age when the treated "
                         "patient started lonafarnib. Matching accounted for mutation category, sex and "
                         "continent of residence.", trial["refs"])
        self.box(LEFT, y, WIDTH, 204, MINT)
        self.text(LEFT + 14, y + 22, "DIFFERENCE IN MEAN SURVIVAL    /    YEARS", 9.6, BOLD, TEAL)
        self.refs(trial["refs"], y + 22, RIGHT - 14)
        self.text(LEFT + 14, y + 42, "Treated minus untreated. Lines show 95% confidence intervals.",
                  10.8, BODY, GRAY)
        origin, scale = 208, 47
        self.line(origin, y + 59, origin, y + 144, GRAY, 0.85)
        for i, (label, estimate, low, high, report) in enumerate([
            ("Through 3 years", 0.24, -0.03, 0.50, "0.24 (−0.03 to 0.50)"),
            ("Through 11 years", 2.5, 0.8, 4.1, "2.5 (0.8 to 4.1)"),
        ]):
            top = y + 79 + 43 * i
            self.text(LEFT + 14, top + 4, label, 11.2, BOLD, PINE)
            a, b = origin + low * scale, origin + high * scale
            self.line(a, top, b, top, TEAL, 2.0)
            for x in (a, b):
                self.line(x, top - 5, x, top + 5, TEAL, 1.4)
            self.dot(origin + estimate * scale, top, 4.2, RUST)
            self.text(RIGHT - 15, top + 4, report, 11.1, BOLD, INK, "right")
        self.line(origin - 10, y + 144, origin + 4.4 * scale, y + 144, GRAY)
        for tick in range(5):
            x = origin + tick * scale
            self.line(x, y + 144, x, y + 148, GRAY)
            self.text(x, y + 161, str(tick), 9, BODY, GRAY, "center")
        self.text(LEFT + 14, y + 187, "US prescribing information, November 2026 revision, section 14, Table 8.",
                  10.5, BODY, GRAY)
        y = self.section(y + 226, "Read the time horizon",
                         "The estimate compares areas under the two survival curves up to each stated horizon. "
                         "The three-year interval includes zero. The 11-year estimate describes additional mean "
                         "survival during that follow-up and cannot predict an individual’s lifetime.", "c-label")
        self.end(self.note(y, "Limits of the evidence", trial["limitation"], trial["refs"]))

    def reference_pages(self):
        rows = []
        for key, number in self.citations.items():
            source = self.sources[key]
            parts = urlsplit(source["url"])
            host, code = parts.netloc, parts.path.strip("/").split("/")[-1]
            if host == "pubmed.ncbi.nlm.nih.gov":
                code = "PMID " + code
            elif host == "doi.org":
                code = "doi " + parts.path[1:]
            elif host != "pmc.ncbi.nlm.nih.gov" and host != "clinicaltrials.gov":
                code = source["kind"]
            title = source["title"]
            location = source["locator"].replace("IC₅₀", "IC50")
            height = (28 + 11.9 * len(simpleSplit(title, BODY, 10.3, WIDTH - 36))
                      + 11.6 * len(simpleSplit(location, BODY, 10.0, WIDTH - 36)))
            rows.append((key, number, source, code, title, location, height))
        remaining = sum(r[-1] for r in rows)
        # Balance the bibliography so a final page never holds a single leftover citation.
        while rows:
            self.begin()
            planned = ceil(remaining / 590)
            target = remaining / planned
            self.text(LEFT, 84, PAGES[-1][1], 23.5, SERIF, PINE)
            self.text(LEFT, 106, "Select a study to open it online. Use the ID after the year to match the atlas and evidence tables.",
                      10.5, BODY, GRAY)
            y = 124
            while rows:
                key, number, source, code, title, location, height = rows[0]
                if y + height > 736 or (y > 124 and y - 124 + height / 2 > target):
                    break
                rows.pop(0)
                remaining -= height
                self.pdf.bookmarkHorizontalAbsolute(key, H - y + 3)
                self.pdf.linkURL(source["url"], (LEFT, H - y - height, RIGHT, H - y),
                                 relative=0, thickness=0)
                self.line(LEFT, y, RIGHT, y)
                self.text(LEFT, y + 15, f"{number:02}", 10, BOLD, RUST)
                self.text(LEFT + 36, y + 15, f"{source['author']}   /   {source['year']}   /   {key}", 10.3, BOLD, PINE)
                self.text(RIGHT, y + 15, code, 9.4, BOLD, TEAL, "right")
                t = self.paragraph(LEFT + 36, y + 18, title, WIDTH - 36, 10.3, 11.9)
                self.paragraph(LEFT + 36, t + 2, location, WIDTH - 36, 10.0, 11.6, GRAY)
                y += height
            self.end(y)


def build_guide(data: dict) -> bytes:
    """Return the same guide for the standalone PDF and the offline HTML download."""
    register_fonts()
    stream = BytesIO()
    guide = Guide(data, stream)
    guide.cover()
    guide.chemistry()
    guide.lipid()
    guide.signaling()
    guide.cell_fates()
    guide.resistance()
    guide.compounds()
    guide.prediction()
    guide.leukemia()
    guide.head_neck()
    guide.progeria()
    guide.reference_pages()
    guide.pdf.save()
    return stream.getvalue()
