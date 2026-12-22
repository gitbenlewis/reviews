"""Print companion to the RAS atlas, rendered from the same reviewed records."""

from io import BytesIO
from math import dist, log2, sqrt
from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas


W, H = letter
L, R = 42, W - 42
WIDTH = R - L
DATE = "22 December 2026"
PINE = HexColor("#133c32")
TEAL = HexColor("#286554")
CLAY = HexColor("#a24226")
SKY = HexColor("#225a7c")
PAPER = HexColor("#f8f6ef")
MIST = HexColor("#edf4ee")
SAGE = HexColor("#dfebdf")
GOLD = HexColor("#e9c967")
INK = HexColor("#193631")
MUTED = HexColor("#435f57")
RULE = HexColor("#b1c5ba")
BODY, BOLD, SERIF = "RasSans", "RasBold", "RasSerif"

# Order supplies both the printed contents and the PDF outline.
PAGES = [
    ("Reference guide", "RAS Atlas"),
    ("Reader’s map", "Contents"),
    ("01", "From a tumor virus to a switch"),
    ("02", "Three genes, four protein forms"),
    ("03", "Reading a structure"),
    ("04", "Exchange and hydrolysis"),
    ("05", "Membrane targeting"),
    ("06", "Branches and feedback"),
    ("07", "What changes at one residue?"),
    ("08", "How common is a variant?"),
    ("09", "Co-mutation and dependency"),
    ("10", "Blood cancers and clonal change"),
    ("11", "Nutrients, stroma and immunity"),
    ("12", "Finding a drug-binding pocket"),
    ("13", "G12C across the nucleotide cycle"),
    ("14", "Different chemistry at G12D and G12V"),
    ("15", "How broad is broad inhibition?"),
    ("16", "Indirect inhibition and synthetic lethality"),
    ("17", "Protein removal and immune recognition"),
    ("18", "When signaling returns"),
    ("19", "What a combination trial can show"),
    ("20", "Clinical evidence and US regulation"),
    ("21", "What a biomarker can tell you"),
    ("22", "From read counts to clones"),
    ("22", "From measurements to comparisons"),
    ("Case 1", "Non-small cell lung cancer"),
    ("Case 2", "Colorectal cancer"),
    ("Case 3", "Pancreatic ductal adenocarcinoma"),
    ("Case 4", "Acute myeloid leukemia"),
    ("Case 5", "Melanoma"),
    ("Case 6", "Head and neck squamous cell carcinoma"),
    ("Source index", "References and study locations"),
]


def register_fonts():
    folder = Path("/System/Library/Fonts/Supplemental")
    if folder.is_dir():
        names = ("Arial.ttf", "Arial Bold.ttf", "Georgia.ttf")
    else:
        folder = Path("/usr/share/fonts/truetype/liberation2")
        names = ("LiberationSans-Regular.ttf", "LiberationSans-Bold.ttf", "LiberationSerif-Regular.ttf")
    for family, name in zip((BODY, BOLD, SERIF), names):
        pdfmetrics.registerFont(TTFont(family, str(folder / name)))


def span(text, font=BODY, size=11.5):
    return pdfmetrics.stringWidth(text, font, size)


class Guide:
    """Page coordinates use points measured down from the upper left."""

    def __init__(self, data, stream):
        self.pdf = Canvas(stream, pagesize=letter, invariant=1, pageCompression=1, initialFontName=BODY)
        self.pdf.setTitle("RAS Atlas | A field guide to KRAS, NRAS and HRAS")
        self.pdf.setCreator("RAS Atlas")
        self.pdf.setAuthor("RAS Atlas")
        self.pdf.setSubject("Research and clinical evidence reviewed through " + DATE)
        self.pdf.setDateFormatter(lambda *_: "D:20261222120000Z")
        self.data = data
        self.sources = {s["id"]: s for s in data["sources"]}
        self.trials = {r["id"]: r for r in data["trials"]}
        self.figures = data["structures"]
        self.citations = {}
        self.page = 0

    def text(self, x, y, value, size=11.5, font=BODY, color=INK, align="left"):
        self.pdf.setFont(font, size)
        self.pdf.setFillColor(color)
        write = {"left": self.pdf.drawString, "right": self.pdf.drawRightString,
                 "center": self.pdf.drawCentredString}[align]
        write(x, H - y, str(value))

    def para(self, x, y, text, width=WIDTH, size=11.5, step=15.4, color=INK, font=BODY):
        for part in simpleSplit(text, font, size, width):
            self.text(x, y + size, part, size, font, color)
            y += step
        return y

    def box(self, x, y, width, height, color):
        self.pdf.setFillColor(color)
        self.pdf.rect(x, H - y - height, width, height, stroke=0, fill=1)

    def dot(self, x, y, radius, color):
        self.pdf.setFillColor(color)
        self.pdf.circle(x, H - y, radius, stroke=0, fill=1)

    def line(self, x, y, end_x, end_y, color=RULE, weight=0.6):
        self.pdf.setStrokeColor(color)
        self.pdf.setLineWidth(weight)
        self.pdf.line(x, H - y, end_x, H - end_y)

    def arrow(self, x, y, end_x, end_y, color=TEAL, weight=1.55):
        self.line(x, y, end_x, end_y, color, weight)
        length = dist((x, y), (end_x, end_y))
        dx, dy = (end_x - x) / length, (end_y - y) / length
        for side in (-1, 1):
            self.line(end_x, end_y, end_x - 5*dx + side*3*dy, end_y - 5*dy - side*3*dx, color, weight)

    def link(self, target, x, y, width, height):
        rect = (x, H - y - height, x + width, H - y)
        if target.startswith("https:"):
            self.pdf.linkURL(target, rect, relative=0, thickness=0)
        else:
            self.pdf.linkRect("", target, Rect=rect, relative=0, thickness=0)

    def cite(self, keys, x, y, color=TEAL, *, left=False):
        """Compact first-use numbers link to entries with the full atlas source IDs."""
        keys = keys.split() if isinstance(keys, str) else keys
        ids = [(k, self.citations.setdefault(k, (len(self.citations) + 1, self.page))) for k in keys]
        if left:
            x += sum(span(f"[{num}]", BOLD, 9.3) + 5 for _, (num, _) in ids) - 5
        for key, (num, _) in reversed(ids):
            label = f"[{num}]"
            width = span(label, BOLD, 9.3)
            self.text(x, y, label, 9.3, BOLD, color, "right")
            self.link(key, x - width - 1, y - 10, width + 2, 13)
            x -= width + 5

    def brand(self, y, dark=False):
        c = white if dark else PINE
        self.line(L+3, y-4, L+25, y-4, c, 1.4)
        for i in range(3):
            self.dot(L+3+11*i, y-4, 4.2, c if i < 2 else GOLD if dark else CLAY)
        self.text(L+39, y, "RAS ATLAS", 10.8, BOLD, c)

    def frame(self):
        self.page += 1
        n = self.page
        section, title = PAGES[min(n, len(PAGES)) - 1]
        self.pdf.bookmarkPage(f"page-{n}")
        if n <= len(PAGES):
            self.pdf.addOutlineEntry(title, f"page-{n}")
        if n == 1:
            return
        self.brand(30)
        self.text(L+119, 30, "FIELD GUIDE", 9.1, BOLD, MUTED)
        self.text(R, 30, "EVIDENCE THROUGH " + DATE.upper(), 8.9, BOLD, MUTED, "right")
        self.line(L, 43, R, 43)
        self.line(L, 748, R, 748)
        for x, label, p in [(L, "Contents", 2), (L+64, "Cases", 26), (L+113, "Sources", len(PAGES))]:
            self.text(x, 768, label, 9.5, BOLD, TEAL)
            self.link(f"page-{p}", x-1, 756, span(label, BOLD, 9.5)+2, 15)
        self.text(R-39, 768, "For education only. This guide does not provide medical advice.",
                  8.85, BODY, MUTED, "right")
        self.text(R, 769, f"{n:02}", 12.5, BOLD, PINE, "right")

    def begin(self, theme, intro):
        self.frame()
        section, title = PAGES[self.page - 1]
        tag = "Chapter " + section if section.isdigit() else section
        self.text(L, 69, tag.upper(), 10.3, BOLD, CLAY)
        self.text(R, 69, theme.upper(), 9.35, BOLD, MUTED, "right")
        size = min(29.5, WIDTH / span(title, SERIF, 1))
        self.text(L, 108, title, size, SERIF, PINE)
        y = self.para(L, 121, intro, WIDTH, 12.3, 16.5, MUTED)
        return y + 16

    def end(self, y):
        if y > 738:
            raise ValueError(f"Page {self.page} would overlap the footer at {y:.1f} pt")
        self.pdf.showPage()

    def section(self, y, title, body, refs):
        self.line(L, y, R, y)
        self.text(L, y+22, title, 16, SERIF, PINE)
        self.cite(refs, R, y+21)
        return self.para(L, y+30, body) + 16

    def note(self, y, title, body, refs=""):
        lines = simpleSplit(body, BODY, 11.25, WIDTH - 30)
        height = 40 + 15 * len(lines)
        self.box(L, y, WIDTH, height, PAPER)
        self.box(L, y, 3, height, CLAY)
        self.text(L+14, y+19, title.upper(), 9.4, BOLD, CLAY)
        self.cite(refs, R-14, y+19)
        self.para(L+14, y+26, body, WIDTH - 30, 11.25, 15)
        return y+height

    def fig(self, y, title, refs, height, color=MIST):
        self.box(L, y, WIDTH, height, color)
        self.text(L+14, y+20, title.upper(), 9.45, BOLD, TEAL)
        self.cite(refs, R-14, y+20)
        return y + height + 18

    def table(self, y, heads, rows, widths, size=10.85, step=14.25):
        """Each final cell is a source ID list, set beneath the row label."""
        self.box(L, y, WIDTH, 26, PINE)
        x = L
        for header, width in zip(heads, widths):
            self.text(x+9, y+17.2, header, 9.75, BOLD, white)
            x += width
        y += 26
        for i, row in enumerate(rows):
            refs = row[-1]
            heights = [len(simpleSplit(value, BOLD if j == 0 else BODY, size, widths[j]-18))*step
                       for j, value in enumerate(row[:-1])]
            if refs:
                heights[0] += 13
            height = max(heights) + 15
            if i % 2 == 0:
                self.box(L, y, WIDTH, height, MIST)
            x = L
            for j, (value, width) in enumerate(zip(row[:-1], widths)):
                bottom = self.para(x+9, y+6.5, value, width-18, size, step, PINE if j==0 else INK, BOLD if j==0 else BODY)
                if j == 0 and refs:
                    self.cite(refs, x+9, bottom+10.5, left=True)
                x += width
            y += height
            self.line(L, y, R, y)
        return y + 17


    def molecule(self, code, x, y, width, height, *, dark=False, pocket=False):
        """Orthographic C-alpha traces and atom centers from the deposited model."""
        model = self.figures[code]
        chain = model["chain"]
        atoms = model["atoms"]
        ca = {p[0]: p[1:] for p in model["trace"][chain]}

        def mean(points):
            return [sum(axis)/len(axis) for axis in zip(*points)]

        def diff(a, b):
            return [v-w for v, w in zip(a, b)]

        def normal(a):
            length = sqrt(sum(v*v for v in a))
            return [v/length for v in a]

        def cross(a, b):
            return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]

        protein = mean(ca.values())
        nt = mean(a["xyz"] for a in atoms if a["group"] == "nucleotide")
        lig = mean(a["xyz"] for a in atoms if a["group"] == "ligand")
        if len(model["trace"]) > 1 and not pocket:
            partner = mean(p[1:] for p in model["trace"]["D"])
            axis, guide = diff(partner, protein), diff(lig, nt)
        elif lig:
            axis, guide = diff(lig, nt), diff(protein, nt)
            if pocket:
                # Keep the residue–ligand contact in the projection plane.
                contact = model["contacts"][0]
                guide = diff(atoms[contact["a"]]["xyz"], atoms[contact["b"]]["xyz"])
        else:
            # Both reference HRAS models use the same three backbone landmarks.
            axis, guide = diff(ca[117], ca[12]), diff(ca[85], ca[12])
        right = normal(axis)
        depth = normal(cross(right, guide))
        down = cross(depth, right)

        def project(v):
            return tuple(sum(a*b for a, b in zip(v, unit)) for unit in (right, down, depth))

        show = {i for i, a in enumerate(atoms) if a["group"] in {"ligand", "nucleotide"}
                or pocket and a["group"]=="protein" and a["number"]==12}
        coords = {i: project(atoms[i]["xyz"]) for i in show}
        lines = []
        if not pocket:
            for name, points in model["trace"].items():
                for a, b in zip(points, points[1:]):
                    if a[0] + 1 == b[0]:
                        lines.append((name, b[0], project(a[1:]), project(b[1:])))
        bounds = list(coords.values()) + [p for _, _, a, b in lines for p in (a,b)]
        xs, ys, zs = zip(*bounds)
        scale = min((width-10)/(max(xs)-min(xs)), (height-10)/(max(ys)-min(ys)))
        dx = x + width/2 - scale*(max(xs)+min(xs))/2
        dy = y + height/2 - scale*(max(ys)+min(ys))/2

        def pos(p):
            return dx + p[0]*scale, dy + p[1]*scale

        self.pdf.saveState()
        self.pdf.setLineCap(1)
        for name, number, a, b in sorted(lines, key=lambda t: t[2][2]+t[3][2]):
            front = (a[2]+b[2])/2 > (min(zs)+max(zs))/2
            if dark:
                color = HexColor("#95cbb5" if front else "#4e8776")
            elif name != chain:
                color = HexColor("#45799a" if front else "#96b7c9")
            else:
                color = HexColor("#367764" if front else "#85ae99")
            if not lig and (30 <= number <= 38 or 60 <= number <= 76):
                color = CLAY
            thickness = min(5.4, scale*(0.70 if front else 0.54))
            self.line(*pos(a), *pos(b), color, thickness)
        # Ligands are drawn last to expose their footprint, ignoring occlusion.
        def atom_color(i):
            if atoms[i]["group"] == "nucleotide":
                return white if dark else SKY if pocket or len(model["trace"]) == 1 else PINE
            if atoms[i]["group"] == "protein":
                return TEAL
            return GOLD if dark else CLAY

        bond_width = max(1.2, min(2.8, scale * 0.27))
        for a, b in model["bonds"]:
            if a in show and b in show:
                self.line(*pos(coords[a]), *pos(coords[b]), atom_color(a), bond_width)
        if pocket:
            for contact in model["contacts"]:
                if contact["type"] == "covalent":
                    self.line(*pos(coords[contact["a"]]), *pos(coords[contact["b"]]), PINE, 3)
        for i in sorted(show):
            self.dot(*pos(coords[i]), bond_width*0.78, atom_color(i))
        self.pdf.restoreState()


    def cover(self):
        self.frame()
        self.box(0, 0, W, H, PAPER)
        self.box(0, 0, W, 493, PINE)
        self.brand(42, dark=True)
        self.text(R, 42, "FIELD GUIDE     /     2026", 10, BOLD, white, "right")
        self.line(L, 61, R, 61, HexColor("#749387"))
        self.text(L-4, 170, "RAS", 90, SERIF, white)
        self.text(L, 210, "KRAS, NRAS", 25.5, SERIF, SAGE)
        self.text(L, 244, "and HRAS", 25.5, SERIF, SAGE)
        self.para(L, 281, "From a single amino acid to a clinical comparison", 178, 14.5, 21, white)
        self.molecule("6OIM", 233, 84, 348, 344, dark=True)
        self.text(L, 456, "6OIM", 10.5, BOLD, GOLD)
        self.text(L+42, 456, "KRAS G12C backbone in green, GDP in white and bound sotorasib in gold.", 10.6, BODY, white)
        self.cite("pdb6OIM", R, 456, white)
        self.text(L, 549, "How to read an experiment", 25, SERIF, PINE)
        self.para(L, 570, "Start with the molecular state. Identify what was measured, in which model and against which comparator. Carry that distinction into six clinical cases and two worked analysis pages.", WIDTH, 12.4, 17)
        for i, (label, page) in enumerate([("Contents",2), ("Clinical cases",26), ("Sources",len(PAGES))]):
            x = L + i*181
            self.line(x, 652, x+166, 652, RULE)
            self.text(x, 674, label, 11.5, BOLD, TEAL)
            self.text(x+165, 674, f"{page:02}", 11.5, BOLD, CLAY, "right")
            self.link(f"page-{page}", x, 653, 166, 29)
        self.text(L, 730, "Evidence reviewed through " + DATE, 10.8, BOLD, PINE)
        self.text(L, 751, "Selected research and US regulatory actions. Educational use only.", 10, BODY, MUTED)
        self.end(0)

    def contents(self):
        self.frame()
        self.text(L, 91, "Contents", 30, SERIF, PINE)
        self.text(R, 89, "22 CHAPTERS    /    SIX CASES", 9.5, BOLD, CLAY, "right")
        for x, title, first, stop in [(L, "Mechanism and disease", 3, 14), (316, "Intervention and analysis", 14, 26)]:
            self.box(x, 114, 254, 26, PINE)
            self.text(x+9, 131, title, 10.5, BOLD, white)
            y = 147
            pages = list(range(first, stop))
            if first == 3:
                pages.append(len(PAGES))
            for n in pages:
                t = PAGES[n-1][1]
                size = min(10.85, 222 / span(t, BODY, 1))
                self.text(x+1, y+13.5, t, size)
                self.text(x+249, y+13.5, f"{n:02}", 10, BOLD, TEAL, "right")
                self.link(f"page-{n}", x, y, 253, 21)
                y += 22.3
                self.line(x, y-1, x+254, y-1)
        self.box(L, 433, WIDTH, 26, PINE)
        self.text(L+9, 450, "Six clinical cases", 10.5, BOLD, white)
        for i, n in enumerate(range(26,32)):
            x, y = (L if i < 3 else 316), 466+(i%3)*24
            self.text(x+1, y+14, PAGES[n-1][1], 10.6)
            self.text(x+249, y+14, f"{n:02}", 10, BOLD, TEAL, "right")
            self.link(f"page-{n}", x, y, 253, 22)
            self.line(x, y+22, x+254, y+22)
        y = self.section(558, "Follow a claim to its source",
            "Select a page title above, a bracketed reference or a footer link. References are numbered in first-use order. The source index gives the atlas identifier, study location and first page of use. Only external source links need a connection.", "")
        y = self.note(y, "Scope",
            "The guide selects examples through 22 December 2026. Assays, specimen frequencies and clinical responses use different denominators. Study status can change. Laboratory findings and synthetic teaching data cannot guide individual treatment.")
        self.end(y)


    def foundations(self):
        y = self.begin("Discovery", "The name RAS links animal tumor viruses to a family of cellular genes. Three kinds of evidence connected the name to a mechanism.")
        y = self.table(y, ("Year", "Observation", "What the experiment resolved"), [
            ("1964", "Harvey described a virus associated with rapid tumor formation in mice.", "A transmissible phenotype gave investigators a starting point. The human gene was still unknown.", "p14243400"),
            ("1981", "Probes from Harvey and Kirsten viral genes detected different families of related host sequences.", "The genome of an uninfected cell could contain sequences related to a viral oncogene.", "p6265801"),
            ("1982", "An activating change in T24 bladder carcinoma DNA replaced glycine with valine at position 12 of H-Ras.", "A single substitution could change transforming activity. Higher expression was unnecessary in the comparison.", "p7133135 p6290897"),
            ("1984", "Purified T24 protein hydrolyzed GTP roughly ten times more slowly than its normal counterpart.", "A defect in a defined chemical reaction provided a mechanism for longer signaling.", "p6148703"),
            ("1987", "A cytoplasmic activity accelerated hydrolysis by normal N-Ras far more than by G12D or G12V.", "A measurement on isolated RAS leaves out regulators that can magnify differences between alleles.", "p2821624"),
        ], (73, 216, 239))
        y = self.section(y, "Why the reaction matters",
            "RAS binds guanosine triphosphate (GTP) or guanosine diphosphate (GDP). Hydrolysis removes the terminal phosphate of GTP. The resulting change in the protein surface weakens binding to many signaling partners. A longer lifetime of RAS-GTP gives effectors more opportunity to bind.", "p2406906 p28630043")
        y = self.note(y, "A question to carry forward",
            "A transforming mutation can change the chemistry of the switch, the action of a regulator or both. To distinguish those explanations, compare the same purified proteins with and without that regulator.", "p6148703 p2821624")
        self.end(y)

        y = self.begin("Identity", "KRAS, NRAS and HRAS are separate human genes. Alternative terminal coding exons give KRAS two major protein forms, KRAS4A and KRAS4B.")
        forms = self.data["isoforms"]
        rows = [(r["name"], r["transcript"], r["protein"], r["uniprot"], str(r["length"]), "") for r in forms]
        y = self.table(y, ("Protein", "RefSeq RNA", "RefSeq protein", "UniProt", "Residues"),
                       rows, (86, 121, 122, 111, 88))
        end = self.fig(y, "Residue numbers on the human precursor", "b-uniprot-kras b-uniprot-nras b-uniprot-hras", 134)
        x = lambda i: L+22+(i-1)*2.55
        self.box(x(1), y+66, x(87)-x(1), 14, TEAL)
        self.box(x(87), y+66, x(167)-x(87), 14, HexColor("#91b6a5"))
        self.box(x(167), y+66, x(189)-x(167), 14, CLAY)
        for a,t in [(12,"12 / 13"),(61,"61"),(117,"117"),(146,"146"),(167,"167")]:
            self.line(x(a), y+52, x(a), y+65, PINE, 1)
            self.text(x(a), y+47, t, 10, BOLD, PINE, "center")
        self.text(x(1), y+99, "1–86  Identical in all four", 10, BOLD, TEAL)
        self.line(x(151), y+66, x(151), y+89, PINE, 1.2)
        self.text(x(151), y+99, "KRAS4A and 4B first differ at 151", 10, BOLD, PINE, "right")
        self.text(x(189), y+99, "Tail", 10, BOLD, CLAY, "right")
        self.text(x(1), y+120, "The final segment ends at residue 188 or 189. Position 1 is the initial methionine.", 10, BODY, MUTED)
        y = self.section(end, "What a variant call leaves open",
            "G12D denotes a change from glycine to aspartate at position 12. The shared KRAS sequence places it in both protein forms. Resolving the splice form requires information from sequence that distinguishes the two, such as the terminal coding exon. Residue 151 is arginine in 4A and glycine in 4B.", "p25561545 b-uniprot-kras")
        y = self.note(y, "Worked example   /   synthetic variant calls",
            "The coding substitution c.182A>G changes CAA to CGA in the NRAS transcript above and CAG to CGG in HRAS. Both predict Q61R. Keep the gene and transcript version with the protein label to resolve which experiment applies.", "r-ref-nras r-ref-hras")
        self.end(y)

        y = self.begin("Structural biology", "Two HRAS crystals show how the nucleotide changes the surface presented to a binding partner. The coordinates capture individual conformations.")
        end = self.fig(y, "HRAS   /   backbone and bound nucleotide", "pdb4Q21 pdb5P21 p2406906", 240)
        for code, x0, label in [("4Q21", L+13, "4Q21   /   GDP   ·   2.00 Å"), ("5P21", L+275, "5P21   /   GTP analogue   ·   1.35 Å")]:
            self.molecule(code, x0, y+30, 238, 155)
            self.text(x0+119, y+201, label, 10.8, BOLD, PINE, "center")
        self.text(L+14, y+226, "Switches in rust, nucleotide in blue. Original projections from RCSB PDB coordinates (CC0).", 10.1, BODY, MUTED)
        y = self.section(end, "Read the phosphate end first",
            "The phosphate-binding loop spans residues 10–17. Switch I (30–38) and switch II (60–76) move near the terminal phosphate. Thr35 and Gly60 help position contacts in the triphosphate geometry. Loss of the phosphate rearranges the surface that recognizes effectors.", "p2406906 p2196171")
        y = self.section(y, "One nucleotide, several conformations",
            "Solution nuclear magnetic resonance revealed exchange between two GTP-bound states with different effector affinities. An assay that measures GTP loading alone cannot establish how much protein presents a high-affinity surface for RAF.", "p20937837")
        y = self.note(y, "Check the model",
            "The views use the same landmark residues. 5P21 contains the analogue GNP. In 4Q21 the alpha-carbon trace ends at residue 168. These views omit unresolved positions and show no membrane. The apparent tail length in a crystal can be misleading.", "pdb4Q21 pdb5P21")
        self.end(y)


        y = self.begin("Nucleotide cycling", "An increase in RAS-GTP could reflect faster entry into the active pool, slower exit or a change in both rates.")
        end = self.fig(y, "Two directions of the cycle", "p9690470 p9219684", 132)
        for x0, state in [(L+16, "RAS-GDP"), (R-118, "RAS-GTP")]:
            self.box(x0, y+53, 102, 40, PINE)
            self.text(x0+51, y+78, state, 13.4, BOLD, white, "center")
        mid = W/2
        self.text(mid, y+47, "SOS promotes exchange", 11.3, BOLD, TEAL, "center")
        self.arrow(L+131, y+59, R-131, y+59)
        self.text(mid, y+77, "GDP leaves, GTP can bind", 10.15, BODY, MUTED, "center")
        self.arrow(R-131, y+90, L+131, y+90, CLAY)
        self.text(mid, y+108, "A GAP accelerates GTP hydrolysis", 11.1, BOLD, CLAY, "center")
        y = self.section(end, "The exchange factor and the catalytic partner",
            "SOS opens the nucleotide site and promotes release. On the return path, a GTPase-activating protein (GAP) helps position the chemistry of hydrolysis. In a transition-state mimic, p120GAP supplies Arg789 near Gly12 and Gln61 of H-Ras.", "p9690470 p9219684")
        end = self.fig(y, "Single-turnover GTP hydrolysis at 37 °C", "p28630043", 206)
        xs = lambda v: L+175+v*10
        for k in range(0,21,5):
            x = xs(k)
            self.line(x, y+37, x, y+156)
            self.text(x, y+170, k, 9.6, BODY, MUTED, "center")
        rows = [r for r in self.data["assays"] if r["group"]=="johnson-2017"]
        for j, row in enumerate(rows):
            yy = y+45+j*19.8
            a,b,v = row["lower"],row["upper"],row["value"]
            free = row["condition"]=="alone"
            c = TEAL if free else CLAY
            self.text(L+14, yy+3, row["gene"] + ("4B" if row["gene"]=="KRAS" else ""), 10.4, BOLD, c)
            self.text(L+78, yy+3, "Alone" if free else "+ RAF RBD", 10.0, BODY, c)
            self.line(xs(a), yy, xs(b), yy, c, 2.1)
            self.dot(xs(v), yy, 3.5, c)
            self.text(R-17, yy+3, f"{v}   ({a}–{b})", 10.6, BOLD, c, "right")
        self.text(L+14, y+191, "Fitted rate in thousandths per minute. Lines show asymmetric 68% confidence intervals.", 10.3, BODY, MUTED)
        y = self.note(end, "One turnover, one question",
            "Johnson and colleagues compared purified wild-type domains with or without the RAF RAS-binding domain (RBD). The KRAS4B estimate rose from 6 to 11. The NRAS estimate remained 6. A hydrolysis fit cannot tell us how much active RAF a cell produces.", "p28630043")
        self.end(y)

        y = self.begin("Localization", "The catalytic domains resemble one another. The amino acids at the other end determine which lipids and membrane interactions become available.")
        end = self.fig(y, "Last residues of the unprocessed proteins", "b-uniprot-kras b-uniprot-nras b-uniprot-hras b-up-license", 177)
        for j, form in enumerate(forms):
            tail = form["tail"]
            yy = y+50+j*25
            self.text(L+14, yy, form["name"], 11.4, BOLD, PINE)
            self.text(L+91, yy, str(form["length"]-len(tail)+1), 10.4, BODY, MUTED)
            for i,a in enumerate(tail):
                xx=R-54-(len(tail)-1-i)*14.55
                last = i>=len(tail)-4
                if last:
                    self.box(xx-7, yy-13, 14.55, 18, CLAY)
                self.text(xx, yy, a, 11.2, BOLD, white if last else TEAL if a=="C" else INK, "center")
            self.text(R-12, yy, str(form["length"]), 10.4, BODY, MUTED, "right")
        self.text(L+14, y+150, "Rust marks the CaaX motif. Numbers give first and last displayed residues.", 10.2, BODY, MUTED)
        self.text(L+14, y+165, "Sequence excerpts from the UniProt Consortium, CC BY 4.0. Rows aligned by the final residue.", 10, BODY, MUTED)
        y = self.section(end, "Prepare the anchor",
            "A newly made RAS protein ends in a four-residue CaaX signal. Farnesyltransferase attaches a lipid to the cysteine. RCE1 removes the three following residues. ICMT methylates the exposed carboxyl group of the modified cysteine.", "p15659645 p25561545")
        y = self.section(y, "A second signal selects the membrane",
            "KRAS4B uses a lysine-rich basic segment. NRAS can carry palmitate at Cys181, and HRAS at Cys181 and Cys184. Reversible palmitoylation permits trafficking through the Golgi. KRAS4A combines Cys180 palmitoylation with two short basic segments.", "p25561545 p15705808 p16024806")
        y = self.note(y, "A processing bypass",
            "In COS cells exposed to farnesyltransferase inhibitors, both KRAS forms and NRAS could acquire a geranylgeranyl group and retain membrane association. HRAS was sensitive. Retention in a membrane fraction alone does not establish normal nanoscale organization.", "p9162087 p12527752")
        self.end(y)

        y = self.begin("Signal transduction", "A network diagram names possible routes. A perturbation and a time course reveal which routes carry the signal in a particular system.")
        end = self.fig(y, "Selected signaling relationships   /   schematic", "p8490966 p33608534 p17540175 p8663585", 190)
        for j, label in enumerate(["Receptor", "GRB2 and SOS", "RAS-GTP"]):
            x0 = L+16+j*173
            self.box(x0, y+36, 150, 30, PINE)
            self.text(x0+75, y+56, label, 11, BOLD, white, "center")
            if j<2:
                self.arrow(x0+152, y+51, x0+170, y+51)
        self.line(R-91,y+66,R-91,y+87,TEAL,1.5)
        self.line(L+91,y+87,R-91,y+87,TEAL,1.5)
        for j,(label,sub) in enumerate([("RAF", "MEK and ERK"), ("PI3K", "AKT signaling"), ("RalGDS", "Ral activation")]):
            x0=L+91+j*173
            self.arrow(x0, y+87, x0, y+104)
            self.text(x0, y+121, label, 12.5, BOLD, PINE, "center")
            self.text(x0, y+139, sub, 10.7, BODY, INK, "center")
        self.text(L+14,y+172,"Arrows summarize information flow. An arrow can include unshown steps and required partners.",10.1,BODY,MUTED)
        y = self.section(end, "Recruitment can precede activation",
            "A growth-factor receptor can recruit the adaptor GRB2 and the exchange factor SOS. GTP-bound RAS recognizes the RAS-binding domain of RAF. A second RAF contact and the membrane environment matter. In a structural study, KRAS bound an intact BRAF complex that remained inhibited.", "p8490966 p33608534 p37516774")
        y = self.section(y, "Branches have their own inputs",
            "In KRAS-mutant lung cancer models, maintaining PI3K and AKT signaling also required input from the insulin-like growth factor 1 receptor. In a fibroblast assay, RalGDS cooperated with activated RAF without a corresponding increase in MAP kinase output.", "p23454899 p8663585")
        y = self.note(y, "Test the direction of feedback",
            "In stimulated cells, SOS phosphorylation and separation from GRB2 accompanied declining RAS activity. Blocking MEK prevented both changes and prolonged RAS activation. A lower downstream signal can therefore coincide with more upstream activity.", "p7592690")
        self.end(y)


        y = self.begin("Matched assays", "G12C and G12V both replace glycine at codon 12. The residual ability to hydrolyze GTP differs sharply under matched conditions.")
        end = self.fig(y, "Intrinsic GTP hydrolysis   /   recombinant KRAS", "p26037647", 282)
        rows = [r for r in self.data["assays"] if r["group"]=="hunter-2015" and r["condition"]=="alone"]
        xx = lambda v: L+99+v*3.9
        for tick in range(0,81,20):
            self.line(xx(tick), y+35, xx(tick), y+230)
            self.text(xx(tick),y+244,tick,9.5,BODY,MUTED,"center")
        for j,row in enumerate(rows):
            yy = y+46+j*21.5
            v = row["value"]
            err = float(row["uncertainty"].split()[0].lstrip("±"))
            c = CLAY if row["allele"] in ("G12C","G12V") else TEAL
            self.text(L+16, yy+4, row["allele"], 11, BOLD, c)
            self.line(xx(0), yy, xx(v), yy, c, 4.5)
            self.line(xx(v-err), yy, xx(v+err), yy, INK, 1.3)
            for point in (v-err, v+err):
                self.line(xx(point), yy-4, xx(point), yy+4, INK, 0.8)
            self.text(R-16, yy+4, f"{v} ± {err:g}", 10.7, BOLD, c, "right")
        self.text(L+14, y+267, "Rate in units of 0.00001 per second. Whiskers show ±1 standard error from three replicates.",10.2,BODY,MUTED)
        y = self.section(end, "What the rate represents",
            "The assay followed phosphate release without added GAP. Wild type (WT) gave 68, G12C gave 49 and G12V gave 4.2 in the units above. A separate p120GAP condition yielded much lower activity for these mutants relative to wild type. Keep the conditions separate.", "p26037647")
        y = self.section(y, "Retain a disagreement",
            "Two studies of neurofibromin reported markedly different effects on KRAS G13D. Relative to each study’s own wild-type rate, one measured roughly 69% with large uncertainty, the other about 0.4%. Pooling across protocols would hide the disagreement.", "p31611389 p33153459")
        y = self.note(y, "An assay floor",
            "HRAS Q61L with a larger RAF fragment was below a detection limit of about 0.0002 per minute in a separate experiment. Preserve the limit. A zero would assert more than the measurement supports.", "p21098031")
        self.end(y)


    def cohort(self):
        y = self.begin("Tumor landscape", "The numerator depends on which variants qualify. The denominator depends on the collection, the assay and the unit counted.")
        codes = ["luad", "coadread", "paad", "skcm", "hnsc"]
        cohorts = {r["id"]: r for r in self.data["cohorts"]}
        frequencies = {r["id"]: r for r in self.data["frequencies"]}
        end = self.fig(y, "TCGA PanCancer Atlas   /   five-codon screen",
                       [f"r-tcga-{c}-source" for c in codes], 289)
        self.text(L+14,y+47,"Sequenced specimens",10.1,BOLD,MUTED)
        self.text(L+183,y+47,"Eligible",10.1,BOLD,MUTED,"right")
        for j, gene in enumerate(["KRAS", "NRAS", "HRAS"]):
            self.text(L+202+108*j,y+47,gene,10.5,BOLD,PINE)
        for i, code in enumerate(codes):
            k = "r-tcga-"+code
            s = cohorts[k]
            yy = y+56+i*39
            self.line(L+14, yy, R-14, yy)
            self.para(L+14, yy+5, s["disease"], 138, 10.4, 12.7, INK, BOLD)
            self.text(L+183,yy+20,s["eligible"],10.6,BOLD,PINE,"right")
            for j, gene in enumerate(["kras", "nras", "hras"]):
                r = frequencies[f"{k}-{gene}-any-hotspot"]
                x = L+202+j*108
                p = r["positive"]/r["eligible"]
                self.text(x, yy+15, f"{r['positive']}   ({p:.1%})", 10.5)
                self.box(x, yy+23, 90, 4, RULE)
                if p:
                    self.box(x, yy+23, 90*p, 4, TEAL)
        self.text(L+14, y+273, "Cell labels give counts and percentages. Each bar spans 0–100% of its row denominator.", 10.1, BODY, MUTED)
        total = frequencies["r-tcga-luad-kras-any-hotspot"]["eligible"]
        kras = frequencies["r-tcga-luad-kras-any-hotspot"]["positive"]
        g12c = frequencies["r-tcga-luad-kras-g12c"]["positive"]
        y = self.section(end, "One lung numerator, two questions",
            f"In lung adenocarcinoma, {g12c}/{total} specimens ({g12c/total:.1%}) carried KRAS G12C. Restrict the denominator to specimens with a KRAS hotspot and the result becomes {g12c}/{kras} ({g12c/kras:.1%}). The first estimates screening yield in this collection. The second describes the mixture of KRAS variants.", "r-tcga-luad-source")
        y = self.note(y, "Reconstruct the screen",
            "Count a specimen once per gene for a missense call at codon 12, 13, 61, 117 or 146. The denominator is the study’s sequenced sample list. Membership does not guarantee callable bases at every position. A zero means no qualifying call in the profile. Gene columns can overlap.", "r-cbio-api")
        self.end(y)

        y = self.begin("Co-mutation", "A tumor with KRAS and STK11 calls raises three questions. How often do they occur together? Are both alterations in the same cells? Does either change a functional dependency?")
        entry = next(r for r in self.data["comutations"] if r["cohortId"]=="r-tcga-luad"
                     and r["gene"]=="KRAS" and r["partner"]=="STK11")
        a, b, c, d = (entry[k] for k in ("both", "rasOnly", "partnerOnly", "neither"))
        end = self.fig(y, "Lung adenocarcinoma   /   TCGA specimens", entry["refs"], 139)
        for j,title in enumerate(["", "STK11 call", "No STK11 call", "STK11 proportion"]):
            self.text([L+16,L+192,L+297,L+400][j], y+48, title, 10.4, BOLD, MUTED)
        for j,(label,p,q) in enumerate([("KRAS hotspot",a,b),("No KRAS hotspot",c,d)]):
            yy = y+71+j*27
            self.text(L+16,yy,label,11.25,BOLD,PINE)
            self.text(L+192,yy,p,11.25,BOLD,TEAL)
            self.text(L+297,yy,q,11.25)
            self.text(L+400,yy,f"{p}/{p+q} ({p/(p+q):.1%})",11.25,BOLD,TEAL)
        self.text(L+16,y+123,"The partner filter includes coding substitutions, indels and splice-site calls. Copy loss is excluded.",10,BODY,MUTED)
        y = self.section(end,"What a bulk specimen leaves unresolved",
            "The STK11 call proportion is higher in the KRAS hotspot group here. A cross-tabulation does not locate the variants in the same cell. To test a dependency, compare a controlled perturbation in matched models and ask whether restoring the target rescues viability.", "r-tcga-luad-source p19477428")
        ex = self.data["examples"]["data/examples/dependencies.csv"]
        rows = []
        for label in ("pancreas","lung","pooled"):
            group = [r for r in ex if label=="pooled" or r["lineage"]==label]
            values = [[float(r["kras_gene_effect"]) for r in group if r["kras_group"]==g]
                      for g in ("hotspot","reference")]
            means = [sum(v)/len(v) for v in values]
            rows.append((label.title(), *(f"{m:.3f} (n = {len(v)})" for m,v in zip(means,values)),
                         f"{means[0]-means[1]:+.2f}", ""))
        self.text(L, y+9, "SYNTHETIC KRAS GENE EFFECT   /   EIGHT MODELS", 9.5, BOLD, CLAY)
        self.cite("p34930405 r-chronos-units", R, y+9)
        y = self.table(y+20, ("Lineage", "Hotspot mean", "Reference mean", "Difference"), rows, (120,143,144,121))
        y = self.note(y, "Why the sign reverses",
            "More negative scores indicate greater dependence. The difference is hotspot minus reference in synthetic gene-effect units. Pancreatic models dominate the hotspot group. Both lineage-specific differences are +0.20, while pooling gives −0.35. The mixture changes the answer.", "p34930405")
        self.end(y)


        y = self.begin("Hematologic malignancies", "A mutation screen, a clonal trajectory and a hematologic response use different counting units. Start by reconstructing what entered each analysis.")
        y = self.table(y, ("Disease", "Selected observation", "Interpretation"), [
            ("Myelodysplastic syndromes", "43/1,067 had RAS mutations in a historical diagnostic series.", "The classification included 80 patients with chronic myelomonocytic leukemia.", "p23512829"),
            ("Chronic myelomonocytic leukemia", "A later two-center study found 461 qualifying pathway mutations among 342 of 814 patients.", "A person could contribute several mutations. Coverage of genes beyond KRAS and NRAS varied.", "p40644618"),
            ("Juvenile myelomonocytic leukemia", "5/10 children with advanced disease responded clinically to trametinib.", "Variant fractions did not fall significantly during treatment, even in responders.", "p38867349"),
            ("B-lineage acute lymphoblastic leukemia", "76/206 children tested at relapse had a KRAS, NRAS, FLT3 or PTPN11 alteration.", "More sensitive tests identified small diagnostic populations in some matched samples.", "p25253770"),
        ], (151, 178, 199))
        y = self.section(y,"Multiple myeloma   /   response definition matters",
            "In a relapsed myeloma analysis, 1/15 bortezomib recipients with mutant NRAS responded, versus 31/59 with wild-type NRAS. The authors gave 95% confidence intervals of 0–19% and 40–65%, respectively. Minimal responses counted. The same association was absent for KRAS.", "p24335104")
        y = self.note(y, "A denominator to audit",
            "A trametinib cohort with 10/50 hematologic responses contained 40 patients with acute myeloid leukemia and ten with high-risk myelodysplastic syndromes. Four achieved complete remission with platelet recovery. The composite included additional response categories.", "p26990290")
        self.end(y)

        y = self.begin("Microenvironment", "RAS-driven tumors can change which nutrients they use and what their neighbors supply. A culture dish may remove a source that matters in intact tissue.")
        end = self.fig(y, "Carbon transfer in pancreatic cancer models", "p27509858", 151)
        for i, (title, lines) in enumerate([
            ("Stellate cell", "Autophagy releases amino acids"),
            ("Shared medium", "Alanine becomes available"),
            ("Tumor cell", "Carbon enters the tricarboxylic acid cycle"),
        ]):
            x = L+14+173*i
            self.box(x, y+36, 153, 76, white)
            self.text(x+10,y+56,title,11,BOLD,PINE)
            self.para(x+10, y+62, lines, 137, 10.4, 13.2)
            if i<2:
                self.arrow(x+154,y+74,x+170,y+74,CLAY)
        self.text(L+14,y+137,"The supply route depends on cell type and context. Arrow widths carry no flux information.",10.2,BODY,MUTED)
        y = self.section(end,"Carbon for synthesis, reducing power for redox balance",
            "In a mouse model with inducible Kras G12D, glucose supplied ribose for nucleotide synthesis. A separate study in pancreatic cancer models identified a glutamine-dependent route through aspartate and GOT1 that helped maintain NADPH. Measuring glucose uptake alone would miss both destinations.", "p22541435 p23535601")
        y = self.section(y,"Signals sent to immune cells",
            "Pancreatic ductal cells expressing Kras G12D produced more GM-CSF in a mouse study. This secreted factor recruited myeloid cells. Manipulating the source of GM-CSF helped identify a connection between oncogenic signaling and local immune control.", "p22698407")
        y = self.note(y,"Immune memory can outlast drug exposure",
            "After clearing G12C tumors on AMG 510, some mice rejected related G12D tumors. Shared tumor antigens offer one explanation. Rejection does not establish direct binding of a Cys12-targeted drug to Asp12.", "p31666701")
        self.end(y)


    def therapeutics(self):
        y = self.begin("Drug discovery", "A cell contains abundant GDP and GTP. Both bind RAS tightly. Can a drug engage the protein while the nucleotide is still present?")
        end = self.fig(y, "A neighboring site   /   KRAS G12C with GDP and sotorasib", "pdb6OIM", 180)
        self.molecule("6OIM", L+9, y+34, 254, 126, pocket=True)
        self.text(L+281, y+52, "6OIM   /   Chain A", 13.2, BOLD, PINE)
        self.para(L+281, y+65,
            "GDP appears in blue, residue 12 in green and the inhibitor in rust. The dark segment joins Cys12 sulfur to inhibitor carbon C25.", 228, 11.1, 14.5)
        contact = self.figures["6OIM"]["contacts"][0]
        self.text(L+281, y+144, f"SG to C25     {contact['distance']:.3f} Å", 11, BOLD, TEAL)
        self.text(L+281, y+161, "Distance in three dimensions.", 10.4, BODY, MUTED)
        y = self.section(end, "What the nucleotide competes against",
            "Rapid mixing experiments resolved an initial encounter followed by much tighter binding, with final affinity in the picomolar range. A covalent compound, SML-8-73-1, could compete with millimolar nucleotides in a biochemical test. Reaching a tumor is a separate challenge.", "p2200519 p24889603")
        y = self.section(y, "A sulfur atom reveals a pocket",
            "G12C replaces glycine with cysteine and supplies a reactive thiol. Fragments tethered to this sulfur revealed a pocket under switch II. A ligand there can alter nucleotide preference or effector binding without filling the nucleotide site. In 6OIM the two molecules coexist.", "p24256730 pdb6OIM")
        y = self.section(y, "Binding comes before chemical attachment",
            "In a low-temperature fluorescence experiment, ARS-853 gave a fast signal attributed to binding, then a slower pH-sensitive change attributed to attachment. The final crystal model alone cannot recover the order or rates of those steps.", "p35753348")
        y = self.note(y,"Read a coordinate model",
            "One ångström (Å) is one tenth of a nanometer. These drawings project atom positions onto paper. Distances measured with a ruler on the page would omit depth.")
        self.end(y)

        y = self.begin("Direct inhibition", "A G12C protein can still hydrolyze GTP. Each return to GDP gives an inhibitor that favors the inactive protein another opportunity to bind.")
        y = self.table(y, ("Compound", "GDP-loaded", "GTP-loaded", "Structural evidence"), [
            ("Sotorasib", "11,000", "Undetected", "6OIM shows the Cys12 adduct with GDP.", "pdb6OIM"),
            ("Adagrasib", "180,000", "Undetected", "6UT0 places a different scaffold at the same cysteine.", "pdb6UT0"),
            ("BBO-8520", "2,743,000", "20,000", "8V3A and 8V39 show binding with GDP and a GTP analogue.", "pdb8V3A pdb8V39"),
        ], (106, 93, 94, 235))
        y = self.section(y, "How to read the numbers",
            "These are apparent inactivation efficiencies (kinact/KI), in inverse molar per second, measured by mass spectrometry with purified KRAS G12C. Larger values indicate faster inactivation per unit concentration in the low-concentration limit. Undetected activity depends on the assay’s sensitivity.", "p39642212 p35753348")
        y = self.section(y, "Exchange competes with trapping",
            "GDP can leave before a drug captures the protein. Increasing nucleotide exchange can therefore reduce the time available for capture. The fraction of protein in each state, exposure and tissue context all influence cellular activity. The table cannot rank clinical treatments.", "p26841430")
        y = self.section(y, "A second route to the active state",
            "BBO-8520 reacts directly in both states. Elironrasib uses cyclophilin A to form a three-part complex with active KRAS G12C. In 9BFX a GTP analogue occupies the nucleotide site. Distinguish the analogue in the crystal from GTP in the reaction assay.", "p39642212 pdb9BFX p39993169")
        y = self.note(y,"A bypass remains possible",
            "In lung cancer models exposed to BBO-8520, wild-type RAS helped restore MAP kinase signaling while PI3K–AKT output stayed suppressed longer. Following one downstream marker would miss the difference.", "p43131093")
        self.end(y)


        y = self.begin("Residue chemistry", "Cysteine supplies a thiol. Aspartate has a charged carboxylate, and valine has a branched hydrocarbon. Each replacement at residue 12 changes what a compound can recognize.")
        end = self.fig(y,"Aspartate 12   /   two different contacts", "pdb7RPZ pdb9CTB", 218)
        for j, (pdb, ligand, detail) in enumerate([
            ("7RPZ", "MRTX1133", "Noncovalent contact"),
            ("9CTB", "Zoldonrasib", "Deposited covalent link"),
        ]):
            x = L + j * WIDTH/2
            model = self.figures[pdb]
            near = model["contacts"][0]
            a, b = [model["atoms"][near[k]]["atom"] for k in ("a", "b")]
            self.text(x+14, y+44, f"{pdb}   /   {ligand}", 11.4, BOLD, PINE)
            self.molecule(pdb, x+14, y+51, 236, 95, pocket=True)
            self.text(x+14, y+165, f"{a} to {b}     {near['distance']:.3f} Å", 11, BOLD, PINE)
            self.text(x+14, y+180, detail, 10.6, BODY, MUTED)
        self.line(W/2, y+35, W/2, y+183)
        self.text(L+14, y+205, "Drugs in rust, Asp12 in green and nucleotides in blue. GDP at left and a GTP analogue at right.", 10.4, BODY, INK)
        y = self.section(end,"A short distance leaves questions open",
            "In 7RPZ, one Asp12 oxygen sits near a ligand nitrogen. The geometry is consistent with favorable polar contacts. Protonation and binding energy remain unresolved. The residue map accounts for the deposited numbering, where Thr1 corresponds to Thr2 in the reference sequence.", "pdb7RPZ p34889605")
        y = self.section(y,"An extra protein changes reactivity",
            "Zoldonrasib creates an interface between active KRAS G12D and cyclophilin A. Experiments support a reaction accelerated by that interface. The dark link in 9CTB shows the resulting adduct. The drawings omit the surrounding proteins and use independent scales.", "p40705880 pdb9CTB")
        y = self.note(y,"Valine changes the design problem",
            "The investigational G12V compound RMC-5127 uses a reversible interface with cyclophilin. A sponsor assay reported preferential disruption of G12V binding to RAF. The G12V structure on the next page contains a different drug.", "t-5127 pdb9BG6")
        self.end(y)

        y = self.begin("Target breadth", "Ask which gene products, which substitutions and which nucleotide states a compound can engage. The word “pan” usually answers only one of those questions.")
        end = self.fig(y, "A three-part interface   /   9BG6", "pdb9BG6 p40056080", 215)
        self.molecule("9BG6", L+10, y+32, 298, 167)
        for i, (color, label) in enumerate([
            (TEAL,"KRAS G12V"), (SKY,"Cyclophilin A"),
            (CLAY,"Daraxonrasib"), (PINE,"GTP analogue"),
        ]):
            self.dot(L+327, y+49+i*21, 4.3, color)
            self.text(L+341, y+53+i*21, label, 11.2, BOLD, color)
        self.para(L+321, y+134, "The drug bridges the two proteins. Atoms of both small molecules appear in front of the backbone for clarity.", 188, 10.5, 13.7, MUTED)
        y = self.section(end,"Many alleles of one gene",
            "BI-2865 binds a GDP-state pocket and slows exchange. In the same activation assay, the concentrations for half-maximal inhibition fell below 10 nM for both KRAS splice forms, but between 5 and 10 micromolar for HRAS and NRAS. A common pocket can still distinguish related proteins.", "p37258666")
        y = self.section(y,"Several members of the family",
            "The research compound RMC-7977 binds cyclophilin A. Together they form a surface that limits access of effectors to active RAS. Both mutant and wild-type proteins were susceptible in biochemical studies. The effect on growth varied across models.", "p38589574")
        y = self.note(y,"Choose the right structural control",
            "Daraxonrasib fits KRAS with Val12 in 9BG6 and Gly12 in 9BG9. The latter lacks an oncogenic hotspot substitution but differs from the reference at five other positions. These two structures show accommodation. Selectivity requires matched measurements.", "pdb9BG6 pdb9BG9 p40056080")
        self.end(y)


        y = self.begin("Indirect strategies", "A growth defect after blocking a nearby protein has several explanations. Rescue by a resistant form of that protein helps connect an intervention to its intended target.")
        y = self.table(y, ("Intervention", "What changed in a model", "A question to ask next"), [
            ("SOS1", "BI-3406 interfered with SOS1–KRAS contact. Resistant SOS1 variants reduced the effect on ERK phosphorylation and growth.", "Which alternative exchange factors remain available in the cell?", "p32816843"),
            ("SHP2", "After G12C inhibition, signals from receptors can travel through SHP2 to activate wild-type RAS again.", "Which RAS family member recovers GTP loading when ERK rebounds?", "p31776128"),
            ("Farnesyltransferase", "Blocking the enzyme can redirect KRAS and NRAS to an alternative lipid, a geranylgeranyl group.", "Does full-length protein still reach a membrane even when a peptide assay shows inhibition?", "p9162087"),
            ("RAF", "An ATP-site inhibitor occupying one member of a RAF dimer can activate its partner in RAS-active cells with wild-type BRAF.", "Does ERK output rise at exposures where the isolated kinase appears inhibited?", "p20179705"),
        ], (122, 216, 190))
        y = self.section(y, "Synthetic lethality requires an interaction",
            "Consider two matched cell populations, one carrying an activating KRAS allele. Perturb a candidate gene in each and compare survival with each group’s own control. A lethal effect specific to the mutant background would support an interaction. Lower counts in untreated mutant cells could otherwise create a misleading difference.", "p19490892 p21742770")
        y = self.note(y, "A disputed dependency",
            "An initial study linked loss of STK33 to death in KRAS-dependent cells. A second group could not reproduce the requirement with multiple perturbations. Loss of a protein and inhibition of its catalytic activity also test different functions.", "p19490892 p21742770")
        self.end(y)

        y = self.begin("Beyond occupancy", "A drug can reduce protein abundance, a nucleic acid can reduce production and a T cell can recognize a displayed fragment. These strategies need different readouts.")
        y = self.section(y,"Recruiting a ubiquitin ligase",
            "Setidegrasib (ASP3082) brings KRAS G12D together with the VHL ubiquitin ligase complex. A ternary complex makes selective degradation possible. To demonstrate the effect, measure protein loss over time alongside binding. An RNA-directed approach such as AZD4785 can lower messenger RNA before protein falls.", "p40849515 p28615361")
        y = self.table(y, ("Phase 1 setidegrasib", "Population", "Readout"), [
            ("Dose selection", "203 enrolled. Of these, 76 received 600 mg intravenously each week.", "42% of the 76 had grade 3 or higher events on treatment, across diseases.", "p41879829"),
            ("Non-small cell lung cancer", "45 previously treated patients at this dose.", "Median progression-free survival 8.3 months (95% CI 4.1 to not estimable).", "p41879829"),
            ("Pancreatic ductal adenocarcinoma", "21 in the second or third line for metastatic disease at this dose.", "Median progression-free survival 3.0 months (95% CI 1.4–6.9).", "p41879829"),
        ], (135, 180, 213))
        y = self.para(L, y-5, "The trial focused on safety and dose selection. The subgroups have no concurrent control. CI means confidence interval. The abstract does not give the analysis date.", WIDTH, 10.6, 14, MUTED) + 16
        y = self.section(y,"Presenting a mutant peptide",
            "A T-cell receptor recognizes a peptide with a specific human leukocyte antigen (HLA). In one colorectal cancer case, a metastasis that escaped transferred T cells had lost a region encoding the relevant HLA. The mutant target can persist while the route to recognition disappears.", "p27959684")
        y = self.note(y, "Recognition and killing",
            "T cells engineered with an HLA-A*11:01-restricted receptor for G12V recognized five of five compatible pancreatic tumor organoids. They killed cells in only two under the reported conditions. Peptide recognition alone would overstate the effect.", "p39846249")
        self.end(y)


    def translation(self):
        y = self.begin("Adaptive and acquired resistance", "ERK activity can recover in hours. Progression after a clinical response takes a different kind of evidence. Time the measurement and identify the protein or clone carrying the signal.")
        end = self.fig(y, "Two possible routes to ERK rebound in G12C models", "p31776128 p31915379", 152)
        for i, (start, middle) in enumerate([
            ("Receptor input via SHP2", "Wild-type RAS regains GTP"),
            ("New KRAS G12C protein", "Active mutant evades trapping"),
        ]):
            u = y+36+i*40
            for x,w,value in [(L+14,149,start), (L+188,183,middle), (L+396,118,"ERK reactivates")]:
                self.box(x, u, w, 29, white)
                self.text(x+w/2, u+18, value, 10.6, BOLD, PINE, "center")
            for dx in (164, 372):
                self.arrow(L+dx, u+14.5, L+dx+21, u+14.5, CLAY)
        self.para(L+14, y+113, "An ERK measurement sums both possibilities. Measure GTP-bound proteins by isoform and allele to distinguish them. These mechanisms came from separate experiments.", WIDTH-28, 10.5, 13.2, MUTED)
        y = self.section(end, "What a second substitution can tell us",
            "In engineered cells, R68S or Y96C on a G12C protein reduced sensitivity to both adagrasib and sotorasib. Changes at H95 had drug-specific effects. Finding two variants in plasma does not show that they occur on the same allele, in the same cell or in the same lesion.", "p34161704")
        y = self.section(y, "Reconstruct the selected population",
            "A series of 38 patients progressing after an objective response or at least 12 weeks of stable disease on adagrasib excluded primary progression. Investigators identified candidate mechanisms in 17, with multiple candidates in seven. Two of nine patients with paired lung adenocarcinoma biopsies showed squamous histology at progression.", "p34161704")
        y = self.note(y, "What a falling signal leaves unresolved",
            "After combined KRAS G12C and EGFR inhibition in colorectal cancer, a plasma amplification signal sometimes declined when treatment stopped. In experimental models, withdrawal induced senescence and re-exposure remained ineffective. Signal loss alone cannot establish renewed sensitivity.", "p36355783")
        self.end(y)

        y = self.begin("Combination therapy", "If two drugs interrupt a feedback loop, the first question is whether suppression lasts longer. A clinical comparison then asks whether the regimen improves a patient outcome.")
        y = self.table(y, ("Evidence", "What it supports", "What remains open"), [
            ("Colorectal cancer models", "EGFR signaling restored ERK activity after KRAS G12C inhibition. Blocking the receptor improved suppression.", "A mechanistic experiment cannot estimate clinical benefit or toxicity.", "p32430388"),
            ("CodeBreaK 300", "Sotorasib plus panitumumab prolonged progression-free survival versus the active control in refractory metastatic colorectal cancer.", "There was no sotorasib-alone arm. Overall survival differences remained uncertain. See case 2.", "p37870968 p40215429"),
            ("KRYSTAL-10", "In second-line metastatic colorectal cancer, more patients responded to adagrasib plus cetuximab than to chemotherapy.", "The conference report did not show superiority on either primary endpoint, progression-free or overall survival.", "c-krystal10"),
            ("RAMP 201", "After initial randomization, investigators expanded a selected combination in recurrent low-grade serous ovarian cancer.", "The US response analysis used a selected combination cohort. A later update follows the same program.", "p40644648 p42748602"),
        ], (119, 216, 193))
        y = self.section(y, "Could patients tolerate enough of both drugs?",
            "In the phase 1 SHERPA study of SHP2 and ERK inhibition, 24 patients received treatment and 19 were evaluable for dose-limiting toxicity. Phosphorylated S6 fell, but toxicity limited exposure and no radiological responses occurred. This tests the achievable regimen as well as the underlying hypothesis.", "p42114409")
        y = self.note(y,"Which control answers the question?",
            "To isolate an antibody’s contribution, compare a fixed inhibitor regimen with and without the antibody in comparable randomized groups. To choose between complete regimens, compare the combination with the relevant alternative. Those designs estimate different effects.", "p37870968")
        self.end(y)


        y = self.begin("US Food and Drug Administration", "Track the combination, disease, test and prior treatment behind each action. These selected US actions concern adults. Dates refer to FDA actions, separate from trial analysis dates.")
        actions = {a["id"]: a for a in self.data["authorizations"]}
        rows = []
        for key, action, scope, refs in [
            ("sot-lung", "Accelerated", "Non-small cell lung cancer, locally advanced or metastatic, after at least one systemic therapy. KRAS G12C.", "c-fda-sotorasib-lung"),
            ("ada-lung", "Accelerated", "Same disease, stage, prior treatment and KRAS G12C requirement as above.", "c-fda-adagrasib-lung"),
            ("ada-crc", "Accelerated", "Locally advanced or metastatic KRAS G12C colorectal cancer after fluoropyrimidine, oxaliplatin and irinotecan. Later withdrawn.", "c-fda-adagrasib-crc"),
            ("sot-crc", "Approval", "Metastatic KRAS G12C colorectal cancer after the same three chemotherapy agents.", "c-fda-sotorasib-crc"),
            ("ramp", "Accelerated", "Recurrent KRAS-mutated low-grade serous ovarian cancer after systemic therapy.", "c-fda-avutometinib"),
            ("dar", "Approval", "Metastatic pancreatic adenocarcinoma after at least one systemic therapy or if unsuitable for multiagent therapy. No RAS test required.", "c-fda-daraxonrasib c-fda-daraxonrasib-label"),
            ("ada-crc-withdrawn", "Withdrawal", "Only the colorectal combination. Adagrasib monotherapy for lung cancer was unaffected.", "c-fda-adagrasib-withdrawal c-fda-adagrasib-letter"),
        ]:
            a = actions["c-action-" + key]
            rows.append((a["date"], a["regimen"] + " · " + action, scope, refs))
        y = self.table(y, ("Action date", "Regimen and action", "Population or limit"), rows, (91, 150, 287), 10.5, 13.5)
        y = self.section(y, "What supported the ovarian cancer action?",
            "At the 30 June 2024 cutoff, blinded central review in RAMP 201 showed 25/57 confirmed responses (43.9%, 95% CI 30.7–57.6%) in measurable disease after treatment including platinum. Few duration events limited precision. Adverse reactions included visual impairment.", "c-fda-ramp-review c-fda-avutometinib")
        y = self.note(y,"Dating the colorectal withdrawal",
            "FDA’s original notice gives 21 June 2024 for approval. The withdrawal list prints 1 June 2024. This table uses the original notice for approval and the subsequent register for withdrawal. All four G12C indications above required an FDA-approved test.", "c-fda-adagrasib-crc c-fda-adagrasib-withdrawal")
        self.end(y)

        y = self.begin("Biomarkers", "Start with the clinical question. Agreement between two tests, prognosis, relative benefit from treatment and a change after dosing require different comparisons.")
        end = self.fig(y, "KRAS G12C   /   189 paired tests in non-small cell lung cancer", "p34838325", 173)
        for row, values in enumerate([
            ("Comparator", "Plasma +", "Plasma −", "Total"),
            ("Tissue +", 82, 34, 116),
            ("Tissue −", 0, 73, 73),
            ("Total", 82, 107, 189),
        ]):
            for col, value in enumerate(values):
                x = L+14 + (0 if col == 0 else 91+(col-1)*64)
                w = 91 if col == 0 else 64
                accent = row == 1 and col == 2
                fill = PINE if row == 0 else CLAY if accent else white if row < 3 else SAGE
                self.box(x, y+36+row*29, w-1, 28, fill)
                self.text(x+w/2, y+54+row*29, value, 10.7, BOLD, white if row == 0 or accent else PINE, "center")
        self.text(L+315, y+49, "Condition on the tissue result", 11.2, BOLD, PINE)
        self.para(L+315,y+58,"Plasma detected 82 of 116 tissue positives (70.7%).", 195, 10.9, 14)
        self.text(L+315, y+108, "Condition on the plasma result", 11.2, BOLD, PINE)
        self.para(L+315,y+117,"Of 107 negative plasma tests, 34 paired tissue tests were positive.", 195, 10.9, 14)
        y = self.section(end,"Explain a discordant pair",
            "Tissue serves as the comparator. Low tumor DNA shedding, collection time or the assay’s detection limit can affect a negative plasma result. Blood-cell clones can also contribute variants. Matched white blood cell sequencing helped identify this source in a study of solid tumors.", "p34838325 p31768066")
        y = self.section(y,"Distinguish prognosis from prediction",
            "A marker can identify patients with poor outcomes in both arms. Prediction requires evidence that the treatment effect differs by marker group. A colorectal cancer trial comparing cetuximab plus supportive care with supportive care alone tested that interaction for overall survival. KRAS exon 2 results were available for 394/572 participants.", "p18946061")
        y = self.note(y, "Define the clock for an on-treatment marker",
            "In CodeBreaK 200, undetectable circulating KRAS G12C on day 8 was associated with longer progression-free survival on sotorasib. Clearance requires detectable baseline disease. A landmark analysis must account for patients lost before the second sample.", "p40437272")
        self.end(y)


    def analysis(self):
        examples = self.data["examples"]
        y = self.begin("Synthetic data   /   DNA", "A tumor sample has 24 alternate reads among 100 reads at KRAS G12D. Hold this variant allele fraction at 0.24. What fraction of cancer cells carries the change?")
        end = self.fig(y, "A simple mixture   /   normal cells carry two copies", "p22544022 p34416171", 104)
        self.text(L+14, y+49, "Cancer cell fraction  =  0.24 × [2 × (1 − p) + p × C] / (p × m)", 14.4, BOLD, PINE)
        self.para(L+14, y+61, "Purity p is the fraction of cells that are tumor cells. Each tumor cell has C copies at this position. Each carrier has m mutant copies. The bracket gives average copies per cell across the entire sample.", WIDTH-28, 10.95, 14.3)
        rows = []
        for item in examples["data/examples/mixtures.csv"]:
            v = int(item["alternate_reads"]) / int(item["total_reads"])
            p = float(item["purity"])
            c, m = int(item["tumor_copies"]), int(item["mutant_copies"])
            copies = 2 * (1-p) + p * c
            fraction = v * copies / (p*m)
            rows.append((f"{p:.0%}", str(c), str(m), f"{copies:.2f}", f"{fraction:.2f}", ""))
        y = self.table(end, ("Purity p", "Tumor copies C", "Mutant copies m", "Mean copies", "Cell fraction"),
                       rows, (82,122,117,106,101))
        y = self.section(y, "Why keep a value above one?",
            "The 1.04 estimate signals a conflict between the assumptions and the observed fraction. Check purity, copy number, mutant multiplicity and sampling noise before interpreting it. Rounding the estimate down to one would hide the conflict. Even an exact value of one cannot prove clonality.", "p22544022 p34416171")
        y = self.section(y, "How many cells could carry both markers?",
            "For two exact cancer cell fractions a and b, the overlap ranges from the larger of 0 and a + b − 1 to the smaller of a and b. The two marrows below are separate synthetic samples. These bounds alone cannot establish mutation order.", "p33398189 p34416171")
        rows = []
        for sample in examples["data/examples/clones.csv"]:
            a, b = float(sample["fraction_a"]), float(sample["fraction_b"])
            rows.append((sample["specimen"].replace("_"," ").title(), f"{a:.0%}", f"{b:.0%}",
                         f"{max(0, a+b-1):.0%} to {min(a,b):.0%}", ""))
        y = self.table(y, ("Sample", "NRAS Q61R", "NPM1", "Both markers"), rows, (122, 126, 102, 178))
        self.end(y)

        y = self.begin("Synthetic data   /   protein and RNA", "Has ERK phosphorylation recovered at 24 hours? Two ways of summarizing the same readings give different answers. Choose the denominator before interpreting the result.")
        end = self.fig(y, "Signal relative to baseline   /   fold change", "p21551504", 216)
        self.box(L+14, y+37, 11, 9, CLAY)
        self.text(L+31, y+46, "Phosphosignal alone", 10.6, BOLD, INK)
        self.box(L+184, y+37, 11, 9, TEAL)
        self.text(L+201, y+46, "Phosphosignal divided by total protein", 10.6, BOLD, INK)
        x0, bar = L+142, 302
        for i in range(5):
            x = x0 + i*bar/4
            self.line(x, y+68, x, y+174)
            self.text(x, y+186, f"{i/4:.2f}", 9.6, BODY, MUTED, "center")
        for i,sample in enumerate(examples["data/examples/phospho.csv"]):
            p, t = int(sample["phospho_signal"]), int(sample["protein_signal"])
            if i == 0:
                p0, t0 = p, t
            u = y+72+i*36
            self.text(L+14, u+15, f"{sample['hour']} h", 11.25, BOLD, PINE)
            self.text(L+66, u+15, f"{p} / {t}", 10.7, BODY, MUTED)
            for j,(value,color) in enumerate([(p/p0, CLAY), ((p/t)/(p0/t0), TEAL)]):
                self.box(x0, u+13*j, value*bar, 10, color)
                self.text(x0+bar+18, u+9+13*j, f"{value:.2f}", 10.4, BOLD, color)
        self.text(L+14, y+204, "Left of each pair, phosphosignal / total ERK in arbitrary units. Both ratios use their own baseline.", 10.2, BODY, MUTED)


        y = self.section(end,"What recovered?",
            "At 24 hours the phosphosignal is 20, half its starting value. Total ERK also fell by half, so the ratio of the two signals returns to baseline. That ratio cannot establish the absolute fraction of modified protein, the route of feedback or whether cells survived.", "p21551504")
        y = self.section(y,"A transcript can fall without losing reads",
            "Pair A in rna.csv has 160 DUSP6 reads both before and after treatment. The libraries contain one million and two million reads, respectively. That gives 160 and 80 reads per million. The relative abundance halved. A change in library composition could affect this comparison.", "p25516281")
        counts = {}
        for r in examples["data/examples/cells.csv"]:
            if r["cell_type"] == "epithelial":
                donor = counts.setdefault(r["donor"], [0, 0])
                donor[0] += int(r["dusp6_counts"])
                donor[1] += int(r["total_counts"])
        cpm = {k: 1_000_000*reads/total for k,(reads,total) in counts.items()}
        pooled = 1_000_000 * sum(c[0] for c in counts.values()) / sum(c[1] for c in counts.values())
        y = self.note(y, "Why the donor matters",
            f"Keep epithelial cells in cells.csv and sum DUSP6 and total counts by donor. A contributes three cells ({cpm['A']:,.0f} per million) and B one ({cpm['B']:,.0f} per million). Equal donor weighting gives {sum(cpm.values())/len(cpm):,.0f}. Pooling all epithelial counts gives {pooled:,.0f} because A contributes more data. Both estimates use just two independent donors.", "p34584091 p25516281")
        self.end(y)


    def cases(self):
        cases = {c["id"]: c for c in self.data["cases"]}
        y = self.begin("KRAS G12C   /   measurable disease", cases["c-case-lung"]["question"] +
            " The answer depends on whether the endpoint is a tumor response or a treatment-related event.")
        lung = self.trials["c-lung"]
        end = self.fig(y, f"CodeBreaK 100   /   phase 2   /   {lung['registry']}", "p34096690", 129)
        self.text(L+14, y+51, f"{lung['positive']}/{lung['total']} ({lung['positive']/lung['total']:.1%})", 20.2, SERIF, PINE)
        self.text(L+14, y+70, lung["uncertainty"], 11, BOLD, TEAL)
        self.text(L+14, y+94, "15 March 2021 cutoff", 10.4, BODY, MUTED)
        self.text(L+14, y+110, "15.3 months median follow-up", 10.4, BODY, MUTED)
        self.para(L+202, y+34, "Independent reviewers found measurable disease in 124 of 126 previously treated patients with advanced disease. Sotorasib produced four complete and 42 partial responses. Safety used all 126, with grade 3 treatment-related events in 25 and grade 4 in one.", 309, 11.1, 14.4)
        y = self.section(end,"What changed with randomization?",
            "Two phase 3 trials tested a direct inhibitor against docetaxel after platinum and PD-1 or PD-L1 blockade. Each used blinded central review of progression-free survival. Medians below are in months, inhibitor first. A hazard ratio (HR) below one favors the inhibitor for progression or death.", "p36764316 p40783289")
        y = self.table(y, ("Trial", "Randomized", "Median and HR (95% CI)", "Follow-up"), [
            ("CodeBreaK 200", "Sotorasib 171 vs docetaxel 174", "5.6 vs 4.5 months. HR 0.66 (0.51–0.86).", "Median 17.7 months to 2 August 2022.", "p36764316"),
            ("KRYSTAL-12", "Adagrasib 301 vs docetaxel 152", "5.5 vs 3.8 months. HR 0.58 (0.45–0.76).", "Median 7.2 months. No abstract cutoff date.", "p40783289"),
        ], (107,126,156,139))
        y = self.section(y, "What central review cannot fix",
            "FDA reviewers identified unequal treatment initiation and withdrawal of consent in CodeBreaK 200. Scan interpretation cannot recover missing follow-up. A common control across trials also cannot establish which inhibitor works better.", "c-fda-cb200")
        y = self.note(y, "ADEPPT   /   December 2026",
            "In separate nonrandomized adagrasib cohorts, 10/32 aged at least 70 with ECOG performance status 0–1 and 6/34 adults with performance status 2 had confirmed responses by week 12. Only the first cohort reached the ten-response target. One treatment-related death occurred in the second.", "p43186728")
        self.end(y)

        y = self.begin("KRAS G12C   /   endpoint hierarchy", cases["c-case-colorectal"]["question"] +
            " Separate the single-arm finding, the randomized comparator and the primary tests.")
        crc = self.trials["c-colorectal"]
        y = self.section(y, "CodeBreaK 100   /   " + crc["registry"],
            "A separate cohort of the same phase 2 trial received sotorasib after fluoropyrimidine, oxaliplatin and irinotecan. At the 1 March 2021 cutoff, blinded central review found 6/62 responses, all partial (9.7%, 95% CI 3.6–19.9%), in adults with measurable refractory disease. The lung cohort had different entry criteria. Disease groups were never randomized against each other.", "p34919824 p34096690")
        y = self.section(y, "CodeBreaK 300   /   two outcomes, one trial",
            "After the same classes of chemotherapy for metastatic disease, 160 patients entered three arms. At the 19 June 2023 cutoff, blinded central review found median progression-free survival of 5.6 months on 960 mg sotorasib plus panitumumab (53 patients) versus 2.2 on trifluridine–tipiracil or regorafenib (54). The HR was 0.49 (95% CI 0.30–0.80). FDA reports 5.6 vs 2.0 and HR 0.48. Later overall survival was uncertain, HR 0.70 (95% CI 0.41–1.18), with limited power and crossover allowed.", "p37870968 c-fda-sotorasib-crc p40215429")
        y = self.section(y,"KRYSTAL-10   /   2026 conference report",
            "After a first-line doublet, 231 patients with metastatic disease were assigned to adagrasib plus cetuximab and 230 to chemotherapy with optional vascular pathway inhibition. Data locks were 15 April 2025 for blinded central progression and response review and 23 February 2026 for survival.", "c-krystal10")
        y = self.table(y, ("Endpoint", "Combination", "Control", "Estimate and 95% CI"), [
            ("Progression-free survival", "7.5 months", "8.1 months", "HR 0.89 (0.71–1.13)", ""),
            ("Overall survival", "21.6 months", "21.7 months", "HR 0.83 (0.67–1.03)", ""),
            ("Response, secondary", "108/231 (47%)", "36/230 (16%)", "40–53% vs 11–21%", ""),
        ], (154,111,106,157))
        y = self.note(y, "Read the primary endpoints first",
            "Neither survival test demonstrated superiority. The secondary response difference cannot substitute for either. The US withdrawal covered the later-line colorectal combination only. See the dated actions on page 22.", "c-krystal10 c-fda-adagrasib-withdrawal")
        self.end(y)


        y = self.begin("RAS G12   /   overlapping populations", cases["c-case-pancreas"]["question"] +
            " The primary and secondary tests in RASolute 302 used overlapping populations.")
        y = self.section(y,"Randomized phase 3   /   " + self.trials["c-rasolute-g12"]["registry"],
            "After progression on one prior line for metastatic disease, patients with ECOG performance status 0 or 1 received daraxonrasib or investigator-selected chemotherapy. Of 500 randomized patients (248 vs 252), 459 had RAS G12 mutations (228 vs 231). An independent blinded review assessed progression.", "p42223072 c-rasolute-report")
        end = self.fig(y, "Time to event   /   medians in months", "p42223072 c-fda-daraxonrasib-label", 235)
        self.text(L+14, y+43, "Endpoint", 10.4, BOLD, PINE)
        self.text(L+156, y+43, "Drug vs control", 10.4, BOLD, PINE)
        self.text(L+388, y+43, "HR (95% CI)", 10.4, BOLD, PINE)

        def hazard_x(value):
            return L+253+60*log2(value/0.25)

        for ratio in (0.25, 0.5, 1):
            x = hazard_x(ratio)
            self.line(x, y+51, x, y+183, RULE if ratio != 1 else INK, .8)
            self.text(x,y+197,f"{ratio:g}",9.6,BODY,MUTED,"center")
        for i, (name, meds, hr, low, high) in enumerate([
            ("G12  ·  overall", "13.2 vs 6.6", 0.40, 0.30, 0.54),
            ("G12  ·  progression-free", "7.3 vs 3.5", 0.45, 0.34, 0.59),
            ("All  ·  overall", "13.2 vs 6.7", 0.40, 0.30, 0.53),
            ("All  ·  progression-free", "7.2 vs 3.6", 0.49, 0.38, 0.64),
        ]):
            y0 = y+64+i*35
            color = TEAL if i < 2 else CLAY
            self.text(L+14, y0+4, name, 10.7, BOLD, color)
            self.text(L+156, y0+4, meds, 10.9)
            self.line(hazard_x(low), y0, hazard_x(high), y0, color, 1.9)
            self.dot(hazard_x(hr), y0, 4, color)
            self.text(L+388, y0+4, f"{hr:.2f} ({low:.2f}–{high:.2f})", 10.6, BOLD, color)
        self.line(L+14,y+116,L+236,y+116)
        self.text(L+14,y+218, "Hazard ratios on a log scale. Whiskers show 95% intervals. Values below one favor daraxonrasib.", 10.25, BODY, MUTED)
        y = self.section(end,"Whose outcomes are represented?",
            "The dual primary endpoints were overall and progression-free survival in the G12 subset. Key secondary analyses included everyone. Median follow-up was 8.5 months at the 10 February 2026 cutoff. Grade 3 or higher events after treatment began occurred in 61.8% versus 69.6%, regardless of attribution.", "p42223072 c-fda-daraxonrasib-label")
        y = self.note(y, "The US indication is broader",
            "On 26 August 2026 FDA approved daraxonrasib for adults with metastatic pancreatic adenocarcinoma after at least one systemic therapy or if multiagent treatment is unsuitable. No RAS mutation is required. The trial cannot estimate a separate effect in untreated patients unsuitable for multiagent therapy.", "c-fda-daraxonrasib c-fda-daraxonrasib-label")
        self.end(y)


        y = self.begin("NRAS and KRAS   /   clones", cases["c-case-leukemia"]["question"] +
            " First separate two diagnostic cohorts. Then look for change in repeated measurements from the same patients.")
        y = self.table(y, ("Diagnostic cohort", "Who counted as positive?", "Observed frequency"), [
            ("NRAS hotspot screen", "Patients with an NRAS alteration around one of three codons.", self.trials["c-leukemia"]["estimate"], "p16434492"),
            ("Central profiling", "Patients with an NRAS or KRAS alteration. Count people with both only once.", "1,775/8,553 (21%)", "p42886676"),
        ], (138, 232, 158))
        end = self.fig(y, "The 1,775 patients with either gene altered", "p42886676", 113)
        x = L+14
        groups = [("NRAS alone", 1103, TEAL), ("Both", 227, CLAY), ("KRAS alone", 445, SKY)]
        for name, n, color in groups:
            w = (WIDTH-28) * n / sum(g[1] for g in groups)
            self.box(x, y+34, w, 27, color)
            self.text(x+w/2, y+52, f"{n:,}", 11.2, BOLD, white, "center")
            self.text(x+w/2, y+78, name, 10.2, BOLD, color, "center")
            x += w
        self.text(L+14, y+100, "Bar width represents patient count. These categories do not establish which cells carry both changes.", 10, BODY, MUTED)
        y = self.section(end, "Follow a clone rather than comparing frequencies",
            "A substudy used 35 serial specimens from 12 patients with relapsed or refractory FLT3-mutated leukemia receiving venetoclax and gilteritinib. Five had detectable NRAS- or KRAS-mutant clones before treatment. Nine pre-existing clones expanded in four of those five people. A clone, a patient and a specimen are three distinct counting units.", "p42224378")
        y = self.section(y, "Why a negative baseline can mislead",
            "Bulk testing missed RAS alterations in two of the five. Single-cell assays can resolve small populations, but sampling still matters. RAS-associated transcription can also increase without an identifiable new mutation. These selected cases cannot quantify resistance risk for newly diagnosed patients.", "p42224378")
        y = self.note(y, "Which evidence addresses treatment?",
            "Experiments with RMC-7977 in resistant cells and mouse xenografts support a mechanistic hypothesis. They leave the clinical benefit of that compound in leukemia unmeasured. The diagnostic cohorts also provide no randomized evidence about treatment benefit.", "p41144772")
        self.end(y)

        y = self.begin("NRAS Q61   /   immune contribution", cases["c-case-melanoma"]["question"] +
            " A randomized clinical comparison, a biomarker subgroup and a mouse experiment each address a different question.")
        y = self.section(y, "NEMO   /   " + self.trials["c-nemo"]["registry"],
            "This phase 3 trial enrolled 402 people with centrally confirmed NRAS Q61 and unresectable stage IIIC or stage IV cutaneous melanoma or melanoma of unknown primary. Participants were untreated or had progressed on or after immunotherapy. The trial excluded uveal and mucosal disease.", "p28284557 nct01763164")
        y = self.table(y, ("Analysis", "Binimetinib", "Dacarbazine", "Interpretation"), [
            ("Blinded central review", "269 assigned. Median 2.8 months.", "133 assigned. Median 1.5 months.", "Progression-free survival HR 0.62 (95% CI 0.47–0.80).", "p28284557"),
            ("Safety", "52/269", "0/114", "Grade 3–4 creatine phosphokinase elevation. Safety denominators differ.", "p28284557"),
        ], (113, 116, 115, 184))
        y = self.para(L, y-4,"Median follow-up was 1.7 months as reported. The comparator cannot establish relative efficacy against immune checkpoint blockade.", WIDTH, 10.7, 14, MUTED) + 17
        y = self.section(y, "Why 80 profiles for a 41-person expansion?",
            "Investigators reported 8/41 objective responses (19.5%, 95% CI 8.8–34.9%) in a phase 2 expansion of binimetinib plus ribociclib. Of the 41, 35 had prior immunotherapy. A post hoc analysis across phases included 80 profiled people. By 21 May 2018, 13/40 with a CDKN2A, CDK4 or CCND1 alteration responded (32.5%, 95% CI 20.1–48.0%) versus 4/40 without one (10%, 95% CI 4.0–23.1%). Everyone received the combination, so the added value of ribociclib remains unresolved.", "p35294522")
        y = self.note(y, "The experiment that changed immune function",
            "Removing CD4 and CD8 T cells in melanoma models limited regression and durability during RMC-7977 treatment. The same report described responses in two people with NRAS Q61R melanoma receiving the related drug daraxonrasib. Those observations cannot estimate a clinical response rate.", "p41186497")
        self.end(y)


        y = self.begin("HRAS   /   selection and review", cases["c-case-head-neck"]["question"] +
            " Both studies tested tipifarnib in recurrent or metastatic disease.")
        end = self.fig(y, "KO-TIP-001   /   " + self.trials["c-head-neck"]["registry"], "p33750196 nct02383927", 140)
        for i, (n, desc) in enumerate([(31, "Treated"), (22, "Selected"), (20, "Evaluable"), (11, "Responses")]):
            x = L+57+i*135
            self.text(x, y+58, n, 26, SERIF, PINE, "center")
            self.text(x, y+78, desc, 11, BOLD, TEAL, "center")
            if i != 3:
                self.arrow(x+42, y+50, x+92, y+50, CLAY)
        self.para(L+14,y+92,"After 16 patients, investigators refined eligibility. Tumor HRAS variant allele frequency had to reach 20%. From 20% to below 35%, serum albumin also had to reach 3.5 g/dL.", WIDTH-28, 10.8, 14)
        y = self.section(end,"Three ways to read the initial report",
            "By the 10 April 2020 cutoff, investigators confirmed 11/20 responses among evaluable patients (55%, 95% CI 31.5–76.9%). Using all 22 selected patients gives 11/22 (50%). Excluding one expanded-access responder gives 10/19 evaluable trial participants. The registry wording says above 20%. The graphic follows the publication.", "p33750196 nct02383927")
        y = self.section(y,"AIM-HN   /   " + self.trials["c-aim-independent"]["registry"],
            "All 50 high-frequency patients among 59 treated after platinum contributed to both assessments. Grade 3 or higher treatment-related events affected 33/59. The 2023 meeting report gives rounded intervals and no calendar cutoff.", "c-aim-hn nct03719690")
        y = self.table(y, ("Objective response", "Responders", "95% CI", "Role"), [
            ("Independent facility", "10/50 (20%)", "10–34%", "Primary assessment", "c-aim-hn"),
            ("Investigators", "15/50 (30%)", "18–45%", "Same 50 participants", "c-aim-hn"),
        ], (160, 107, 89, 172))
        y = self.note(y, "Do not add the two response counts",
            "AIM-HN assessed one group twice. Selection differed in the earlier study. Neither study randomized patients to test whether the frequency threshold predicts more benefit from tipifarnib.", "p33750196 c-aim-hn")
        self.end(y)


    def bibliography(self):
        # Keep each reference with its locator. The row height follows the cited record.
        rows = []
        x, step = L+35, 10.6
        for key, (number, page) in self.citations.items():
            s = self.sources[key]
            title = f"{s['author']} ({s['year']}). {s['title']}"
            loc = s["locator"].replace("10⁻⁵ s⁻¹", "10^−5 per second")
            if key.startswith("pdb"):
                loc = loc.partition(" See atom_site")[0]
            elif key.startswith("r-tcga-"):
                loc = loc.partition(" Count distinct")[0]
            elif key == "nct02383927":
                loc = "Eligibility Criteria, strict threshold for the head and neck cohort. Participant Flow and Primary Outcome Measures by cohort. Record updated 11 July 2024."
            elif key == "nct01763164":
                loc = "Eligibility Criteria, central NRAS Q61 confirmation and exclusion of uveal and mucosal melanoma. Record updated 22 March 2021."
            elif key == "p24335104":
                loc = "Results paragraph preceding Table 2 for bortezomib response intervals by NRAS status. Table 2 and notes for counts, endpoint and adjusted P value."
            lines = simpleSplit(title, BODY, 9.35, R-x)
            locator = simpleSplit(f"{key}   /   {loc}", BODY, 9.1, R-x)
            height = (len(lines) + len(locator)) * step
            rows.append((number, key, page, lines, locator, height))

        panels = []
        panel, used = [], 0
        for row in rows:
            if used + row[-1] + 6.5 > 633:
                panels.append(panel)
                panel, used = [], 0
            panel.append(row)
            used += row[-1] + 6.5
        panels.append(panel)
        for group in panels:
            self.frame()
            self.text(L, 74, "References and study locations", 20.5, SERIF, PINE)
            self.text(R, 73, f"SOURCES    {group[0][0]:03}–{group[-1][0]:03}", 10.35, BOLD, CLAY, "right")
            self.text(L, 92, "Select a title to open its source online. Page numbers return to first use. Each locator starts with the atlas ID.", 10.1, BODY, MUTED)
            y = 104
            pad = min(10, (633 - sum(r[-1] for r in group)) / len(group))
            for number, key, page, lines, locator, height in group:
                self.line(L, y, R, y)
                self.pdf.bookmarkHorizontalAbsolute(key, H-y+4)
                y += pad/2
                self.text(L, y+9.4, f"[{number}]", 9.5, BOLD, CLAY)
                self.text(L, y+20.2, f"p. {page}", 9.1, BOLD, TEAL)
                self.link(f"page-{page}", L-1, y+10, 32, 12)
                self.link(self.sources[key]["url"], x, y, R-x, len(lines)*step)
                for label, size, color in [(lines, 9.35, TEAL), (locator, 9.1, MUTED)]:
                    for line in label:
                        self.text(x, y+size, line, size, BODY, color)
                        y += step
                y += pad/2
            self.end(y)


def build_guide(data: dict) -> bytes:
    register_fonts()
    stream = BytesIO()
    guide = Guide(data, stream)
    guide.cover()
    guide.contents()
    guide.foundations()
    guide.cohort()
    guide.therapeutics()
    guide.translation()
    guide.analysis()
    guide.cases()
    guide.bibliography()
    guide.pdf.save()
    return stream.getvalue()
