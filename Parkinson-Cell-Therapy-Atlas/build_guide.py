"""Linked, reproducible print edition of the offline atlas."""
from io import BytesIO
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from illustration import AQUA, DARK, GOLD, MINT, brain_paths

W, H = 612, 792
X, R = 44, W - 44
WIDTH = R - X
PAPER, INK, MUTED = "#faf9f5", "#14333b", "#435e60"
GREEN, PALE, WARM, LINE = "#07645c", "#e3f0ea", "#fbebdb", "#bfd4ca"


def fonts():
    mac = Path("/System/Library/Fonts/Supplemental")
    linux = Path("/usr/share/fonts/truetype")
    for key, name, alt in [("Body", "Arial", "Sans-Regular"), ("Bold", "Arial Bold", "Sans-Bold"),
                           ("Title", "Georgia", "Serif-Regular"), ("Italic", "Georgia Italic", "Serif-Italic")]:
        paths = [mac / f"{name}.ttf"] + [linux / d / f"Liberation{alt}.ttf" for d in ("liberation2", "liberation")]
        path = next((p for p in paths if p.is_file()), None)
        if path is None:
            raise FileNotFoundError(f"Need {name} or Liberation{alt} to build the reference guide.")
        pdfmetrics.registerFont(TTFont(key, str(path)))


def wrap(text, font, size, width):
    lines, current = [], ""
    for word in text.split():
        trial = (current + " " + word).strip()
        if current and pdfmetrics.stringWidth(trial, font, size) > width:
            lines.append(current)
            current = word
        else:
            current = trial
    if current:
        lines.append(current)
    return lines


def plate(c, x, y, width):
    c.saveState()
    c.translate(x, H - y)
    scale = width / 638
    c.scale(scale, -scale)
    c.setLineCap(1)
    c.setLineJoin(1)
    for d, fill, line, weight, opacity in brain_paths():
        c.setStrokeColor(HexColor(line))
        c.setLineWidth(weight)
        c.setStrokeAlpha(opacity)
        if fill:
            c.setFillColor(HexColor(fill))
        path = c.beginPath()
        parts = iter(d.split())
        for verb in parts:
            if verb == "Z":
                path.close()
            else:
                op = {"M": path.moveTo, "L": path.lineTo, "C": path.curveTo}[verb]
                op(*[float(next(parts)) for _ in range(6 if verb == "C" else 2)])
        c.drawPath(path, stroke=1, fill=int(bool(fill)))
    c.restoreState()


class Book:
    def __init__(self, data):
        fonts()
        self.stream = BytesIO()
        self.c = Canvas(self.stream, pagesize=(W, H), invariant=True, pageCompression=1)
        self.c.setTitle("Stem cell therapies for Parkinson’s disease")
        self.c.setAuthor("Benjamin Lewis")
        self.c.setSubject("A guide to public evidence, 28 December 2026")
        self.d = data
        self.refs = {s["id"]: s for s in data["sources"]}
        self.obs = {o["id"]: o for o in data["outcomes"]}
        self.studies = {s["id"]: s for s in data["studies"]}
        self.pages = []
        self.dest = {}
        self.current = ""

    def register(self, key, title, method, *args, extra=()):
        self.pages.append((key, title, method, args))
        for target in (key, *extra):
            self.dest[target] = len(self.pages)

    def box(self, x, y, width, height, color, radius=0):
        self.c.setFillColor(HexColor(color))
        self.c.roundRect(x, H - y - height, width, height, radius, stroke=0, fill=1)

    def line(self, x, y, end=R):
        self.box(x, y, end-x, .7, LINE)

    def text(self, x, y, text, font="Body", size=12, color=INK, dest=None, url=None, right=False, bound=R):
        text = str(text)
        width = pdfmetrics.stringWidth(text, font, size)
        if right:
            x -= width
        if x + width > bound + .4 or x < 0 or y > H-12:
            raise ValueError(f"{self.current} text overflow at {x+width:.1f}/{bound}, {y}: {text}")
        self.c.setFont(font, size)
        self.c.setFillColor(HexColor(color))
        self.c.drawString(x, H-y, text)
        rect = (x, H-y-3, x+width, H-y+size)
        if dest:
            self.c.linkRect("", dest, rect, relative=0, thickness=0)
        if url:
            self.c.linkURL(url, rect, relative=0, thickness=0)
        return x+width

    def para(self, text, y, x=X, width=WIDTH, font="Body", size=12, leading=17, color=INK, **kw):
        for line in wrap(text, font, size, width):
            self.text(x, y, line, font, size, color, bound=x+width, **kw)
            y += leading
        return y

    def label(self, text, y, x=X):
        self.text(x, y, text.upper(), "Bold", 9.4, GREEN)

    def cite(self, ids, y, x=X):
        x = self.text(x, y, "Sources", "Bold", 10, MUTED)+8
        for key in ids:
            x = self.text(x, y, f"[{self.refs[key]['number']}]", "Bold", 11, GREEN, dest="ref-"+key)+9

    def heading(self, label, title):
        self.label(label, 83)
        return self.para(title, 123, font="Title", size=29, leading=34)+8

    def strip(self, pairs, y):
        cell = WIDTH/len(pairs)
        self.box(X, y, WIDTH, 82, PALE, 9)
        for i, (name, value) in enumerate(pairs):
            x = X + cell*i + 12
            if i:
                self.box(x-12, y+12, .75, 58, LINE)
            end = self.para(name, y+21, x, cell-22, "Body", 10, 12, MUTED)
            end = self.para(value, end+7, x, cell-22, "Title", 14, 16, GREEN)
            if end > y+94:
                raise ValueError(f"Flow cell overflow on {self.current}: {value}")
        return y+112

    def frame(self, n, title):
        self.box(0, 0, W, H, PAPER)
        self.text(X, 39, "CELL THERAPY ATLAS    /    PARKINSON’S DISEASE", "Bold", 9, GREEN)
        self.text(R, 39, "CONTENTS  /  02", "Bold", 9, GREEN, dest="contents", right=True)
        self.line(X, 54)
        self.line(X, 744)
        self.text(X, 764, "EVIDENCE REVIEW     /     REVIEWED 28 DEC 2026", "Bold", 8.8, MUTED)
        self.text(R, 764, f"{n:02}   /   {len(self.pages):02}", "Bold", 10, GREEN, right=True)

    def cover(self):
        self.box(0, 0, W, H, DARK)
        self.box(X, 52, 34, 2, GOLD)
        self.text(90, 56, "CELL THERAPY ATLAS     /     REFERENCE GUIDE", "Bold", 10, AQUA)
        self.text(X, 130, "Stem cell therapies", "Title", 49, PAPER)
        self.text(X, 190, "for Parkinson’s disease", "Italic", 45, AQUA)
        self.para("Dopamine cell grafts, movement and daily life", 233, width=505,
                  size=15, leading=21, color=PAPER)
        plate(self.c, 37, 262, 537)
        self.text(X, 639, "The dopamine pathway", "Title", 19, GOLD)
        self.para("The putamen is at upper left and the substantia nigra at lower right.", 664,
                  size=11.5, leading=16, color=AQUA)
        for key,x in [("ninds",X), ("kyoto",X+38)]:
            self.text(x, 706, f"[{self.refs[key]['number']}]", "Bold", 11, GOLD, dest="ref-"+key)
        self.text(X, 731, "Benjamin Lewis", "Bold", 11, PAPER)
        self.text(X+110, 731, "Scientific reviews", "Bold", 10, GOLD, url="https://gitbenlewis.github.io/reviews/")
        self.text(X+230, 731, "Methods & sources", "Bold", 10, GOLD, url="https://gitbenlewis.github.io/reviews/#methodology")
        self.text(X, 751, "NARRATIVE REVIEW   /   28 DECEMBER 2026", "Bold", 9.5, AQUA)
        self.text(R, 751, "OPEN CONTENTS   >", "Bold", 10, GOLD, dest="contents", right=True)

    def contents(self):
        y = self.heading("Reference guide", "Contents")
        y = self.para("Use the links below. Every numbered citation opens a reference page. Select its title to visit the public source online. Return here from any page.", y, color=MUTED)
        rows = [("family", "One-page guide for families"), ("case1","The Kyoto case"), ("case2","The home diary"),
                ("aspen","Four program profiles"), ("P01","Review topics"), ("trials-0","Clinical study designs"),
                ("numbers-0","Reported observations"), ("E01","Worked analyses"),
                ("gloss-0","Glossary"), ("sources-0","Source register")]
        for i, (dest,title) in enumerate(rows):
            x, top = X+(i%2)*270, y+23+28*(i//2)
            self.text(x, top, f"{self.dest[dest]:02}", "Bold", 10, GREEN, dest=dest)
            self.text(x+28, top, title, "Body", 12, INK, dest=dest)
        y += 171
        self.line(X,y)
        self.label("Topics",y+24)
        for i, lesson in enumerate(self.d["lessons"]):
            x = X + (i//14)*270
            top = y+47+(i%14)*22
            self.text(x, top, f"{self.dest[lesson['id']]:02}", "Bold", 9.5, GREEN, dest=lesson["id"])
            size = min(10.35, 227*10/pdfmetrics.stringWidth(lesson["title"],"Body",10))
            self.text(x+22,top,lesson["title"],"Body",size,INK,dest=lesson["id"],bound=x+251)
        return y+348

    def family(self):
        y = self.heading("Take this page to a visit", "A visit with a study team")
        y = self.para("A cell graft aims to restore a source of dopamine. It is reasonable to ask what people could do more easily, what the treatment involved and what remains uncertain.",y,font="Title",size=17,leading=23)+15
        for title,body in [
            ("The product and its oversight", "Ask for the cell source, donor relationship, exact product, study identifier and oversight body. Confirm the study site independently."),
            ("Results for participants", "Ask how many received a graft, how many were measured and whether a comparison group existed. A scan, a clinic visit and a diary answer different questions."),
            ("Risks and practical support", "Ask about surgery, infection, immune treatment, delayed effects, time away, caregiver needs, costs and who will provide follow-up care."),
            ("The scope of approval", "Japan’s conditional authorization of AMCHEPRY applies to a specific indication. Check the current regulator in your country. Trial registration alone cannot show access or benefit.")]:
            self.text(X,y,title,"Bold",13.5,GREEN)
            y = self.para(body,y+21)+17
        self.line(X,y)
        self.para("This selected educational guide cannot advise on a personal treatment decision. Ask a movement disorders clinician about individual circumstances.",y+26,size=11.5,color=MUTED)
        self.cite(["ninds","pmda","handbook","care","consent"],703)
        return 715

    def kyoto(self):
        y=self.heading("Kyoto University","Movement after grafting in Kyoto")
        y=self.para("Two years after grafting, four of six people improved on an exam after more than 12 hours off medication. The open-label study had no control group.",y)+5
        self.cite(["kyoto","apda"],y)
        self.text(R, y, "Sawamoto et al. · Figures 1–3 · PMC12095070", "Bold", 10, GREEN, right=True, url=self.refs["kyoto"]["url"]+"#Fig1")
        y += 35
        for i,(label,key) in enumerate([("Recipients in safety follow-up","ky_graft"),("Assessed for movement","ky_eval"),("Improved on the OFF exam","ky_off")]):
            n=self.obs[key]["value"]
            self.text(X,y,label,"Body",12)
            self.c.setFillColor(HexColor([DARK,GREEN,"#b4512c"][i]))
            for j in range(n):
                self.c.circle(322+30*j,H-y+4,9,fill=1,stroke=0)
            self.text(R,y,n,"Bold",14,GREEN,right=True)
            y+=34
        y=self.para("The first recipient had two surgeries eight months apart. The other six had one bilateral procedure. OFF scores changed by −11, −5, −32, +5, +3 and −17 points from second registration. Lower is better. Five of the same six improved ON medication.",y)+8
        y=self.strip([("OFF exam","−9.5 points"),("ON exam","−4.3 points"),("Fluorodopa PET","+44.7%")],y)
        y=self.para("Exam values are mean changes. PET shows the average of six percentage changes in tracer uptake. The diaries and quality-of-life scores showed no clear average gain. Investigators reported 72 mild events, one moderate dyskinesia and no serious events (Supplementary Table 2). Dyskinesia scores rose in six of seven recipients.",y)+16
        self.text(X,y,"A decision and a new study","Title",20,GREEN)
        y=self.para("Japan granted conditional, time-limited authorization for AMCHEPRY on 6 March 2026. Seven years is the term of authorization. The new postmarketing study targets 35 participants, with an OFF exam outcome at week 96. Both are distinct from the original Kyoto cohort.",y+25)
        self.cite(["kyoto","pmda","list","jpost"],y+8)
        return y+20

    def diary(self):
        y=self.heading("BlueRock, exPDite","Useful ON time at home")
        y=self.para("The adjusted diary adds ON time free of dyskinesia and ON time with non-troublesome movements. The chart shows reported averages in the higher-dose group, with seven diary contributors.",y)+17
        self.label("Mean hours per day with good ON time",y)
        y+=25
        for key in ("br_thi0","br_thi6","br_thi12","br_thi"):
            m=self.obs[key]
            self.text(X,y,m["visit"],size=11)
            self.box(X+78,y-11,310,13,PALE,3)
            self.box(X+78,y-11,310*m["value"]/16,13,GREEN,3)
            self.text(R,y,f"{m['value']:.1f} h    SD {m['sd']:.1f}", "Bold",11,INK,right=True)
            y+=29
        y=self.para("Bars start at zero and end on a scale of 16 hours. SD is the standard deviation. The month 18 mean minus the baseline mean gives +2.7 hours. The groups were small and knew they had received treatment.",y)+4
        self.cite(["tabar","diary"],y)
        y+=28
        self.text(X,y,"Two trials with separate control groups","Title",21)
        for key in ["inspire","expdite2"]:
            s=self.studies[key]
            self.text(X,y+34,s["name"]+"   /   "+s["window"],"Bold",13,GREEN)
            y=self.para(s["primary"]+" "+s["note"],y+54)
        y=self.para("Neither registry had posted results. The studies do not compare products head to head.",y+9,color=MUTED)
        self.cite(["NCT08001721","NCT06944522"],y+7)
        return y+20

    def program(self, p):
        y=self.heading("Program    /    "+p["region"],p["name"])
        self.text(X,y,p["product"]+"    /    "+p["origin"]+"    /    "+p["donor"],"Bold",14,GREEN)
        y=self.para(p["aliases"],y+21,size=11,color=MUTED)+10
        for label,copy in (("Product and immune treatment",p["context"]+" "+p["immune"]),
                           ("Evidence",p["signal"]),("Interpretation",p["limit"])):
            self.label(label,y)
            y=self.para(copy,y+21)+15
        self.label("Clinical records",y)
        for k in p["studies"]:
            s=self.studies[k]
            self.text(X,y+23,s["name"]+"     /     "+s["registry"],"Bold",11,GREEN,dest="study-"+k)
            y+=23
        y=self.para(p["followup"],y+36,font="Italic",size=15,leading=20)+6
        self.cite(p["refs"],y)
        return y+12

    def lesson(self, l):
        y=self.heading(l["section"],l["title"])
        y=self.para(l["lead"],y,font="Title",size=16.2,leading=21,color=GREEN)+13
        y=self.para(l["body"],y,size=12.2,leading=17.5)+8
        y=self.strip(l["visual"],y)
        y=self.para(l["evidence"],y+6)+12
        self.label("Limit of the evidence",y)
        y=self.para(l["limit"],y+20)+16
        if y>684:
            raise ValueError(f"Lesson {l['id']} reaches {y}")
        self.line(X,687)
        self.cite(l["refs"],710)
        if l["lab"]:
            self.text(R,710,"Analysis "+l["lab"]+"  >","Bold",10.5,GREEN,dest=l["lab"],right=True)
        return 720

    def trials(self, rows):
        y=self.heading("Registry notes    /    Dated study records","Clinical study designs")
        for i,s in enumerate(rows):
            y=151+i*287
            self.line(X,y)
            self.text(X,y+26,s["name"],"Title",19)
            self.text(R,y+26,s["registry"],"Bold",10.5,GREEN,right=True)
            y=self.para(f"{s['version']}   /   {s['status']}   /   {s['countType']} {s['n']}",y+48,size=10.5,color=MUTED)
            y=self.para(s["design"]+" "+s["primary"]+" "+s["window"]+".",y+5)+6
            y=self.para(s["note"],y,color=MUTED)
            y=self.para(s["sponsor"]+"   /   "+s["masking"],y+4,size=10.5,leading=15)
            self.cite(s["refs"],y+4)
            if y>151+i*287+267:
                raise ValueError(f"Study text overflow on {s['id']}")
        return y+15

    def outcomes(self, rows):
        self.heading("Evidence tables    /    Selected public results","Reported observations")
        y=self.para("SD is standard deviation. n counts people contributing to the specified group or visit. A blank SD in the data archive means this summary supplies no SD.",155,size=10.8,leading=15,color=MUTED)
        for i,m in enumerate(rows):
            y=195+i*89
            self.line(X,y)
            name="Preclinical pilot" if m["study"]=="quality" else self.studies[m["study"]]["name"]
            n="n = "+str(m["denominator"]) if m["denominator"] else ("no clinical n" if m["study"]=="quality" else "visit n unresolved")
            self.text(X,y+16,name+"    /    "+m["visit"]+"    /    "+n,"Bold",10,GREEN)
            self.cite(m["refs"],y+16,412)
            val=m["value"]
            sign="+" if val>0 and "change" in m["stat"].lower() else ""
            v=f"{val:.1f}" if m["unit"] in ("hours/day","points") else str(val)
            value=sign+v+("" if m["unit"]=="%" else " ")+m["unit"]
            if m["unit"] == "Ki":
                value = f"Ki = {v}"
            if m["rangeLow"] is not None:
                value += f"  (range {m['rangeLow']} to {m['rangeHigh']})"
            if m["sd"] is not None:
                value+=f"  (SD {m['sd']:.1f})"
            self.text(X,y+37,value,"Bold",12,INK)
            self.text(R,y+37,m["stat"]+"   /   "+m["role"],"Body",10.2,MUTED,right=True)
            t=self.para(m["metric"]+" · "+m["state"]+". "+m["population"]+". "+m["locator"]+".",y+55,size=10.5,leading=13)
            if t>y+90:
                raise ValueError(f"Observation text too long for {m['id']}")
        return t

    def lab(self, rows):
        self.heading("Public data","Worked analyses")
        for i,l in enumerate(rows):
            y=146+i*287
            self.line(X,y)
            self.text(X,y+26,l["title"],"Title",18.5)
            self.text(R,y+26,"Related topic","Bold",10,GREEN,dest=l["lesson"],right=True)
            top=self.para(l["prompt"],y+53,font="Bold",size=12,leading=16)+5
            top=self.para(l["result"],top,font="Title",size=14.3,leading=19,color=GREEN)+5
            top=self.para(l["reason"],top,size=11.5,leading=16)+4
            top=self.para(l["limit"],top,size=11.5,leading=15,color=MUTED)
            self.cite(l["refs"],top+6)
            if top>y+261:
                raise ValueError(f"Exercise too long for {l['id']}")
        return top+12

    def glossary(self, rows):
        self.heading("Definitions","Glossary")
        for i,g in enumerate(rows):
            y=146+i*82
            self.line(X,y)
            self.text(X,y+20,g["term"],"Bold",12.5,GREEN)
            self.text(R,y+20,"Related topic","Bold",10,GREEN,dest=g["lesson"],right=True)
            self.cite(g["refs"],y+19,380)
            t=self.para(g["definition"],y+39,size=11.2,leading=14)
            if t>y+83:
                raise ValueError("Term overflow "+g["term"])
        return t

    def sources(self,rows):
        self.heading("Source register","References")
        for i,s in enumerate(rows):
            y=144+i*117
            self.line(X,y)
            self.text(X,y+22,f"[{s['number']}]","Bold",12,GREEN)
            x=X+41
            width=R-x
            top=self.para(s["title"],y+22,x,width,"Bold",11.5,14,GREEN,url=s["url"])
            top=self.para(s["by"]+"   /   "+s["date"]+"   /   "+s["kind"],top+2,x,width,"Body",10,13,MUTED)
            top=self.para(s["locator"]+". "+s["note"],top+2,x,width,"Body",10.6,13.3)
            if top>y+119:
                raise ValueError(f"Reference {s['id']} reaches {top-y:.1f}")
        return top

    def finish(self):
        for i, (key, title, method, args) in enumerate(self.pages,1):
            self.current = key
            for target, number in self.dest.items():
                if number==i:
                    self.c.bookmarkPage(target)
            self.c.addOutlineEntry(title,key)
            if key!="cover":
                self.frame(i,title)
            bottom=method(*args)
            if bottom and bottom>742:
                raise ValueError(f"Page {i} ({key}) content reaches {bottom}")
            self.c.showPage()
        self.c.save()
        return self.stream.getvalue()


def guide(data: dict) -> bytes:
    book = Book(data)
    for key, title, method in (("cover","Cover",book.cover),("contents","Contents",book.contents),
                               ("family","Take to a visit",book.family),("case1","The Kyoto case",book.kyoto),
                               ("case2","The home diary",book.diary)):
        book.register(key,title,method)
    for p in data["programs"]:
        book.register(p["id"],p["name"],book.program,p)
    for l in data["lessons"]:
        book.register(l["id"],l["title"],book.lesson,l)
    for table, slug, label, count, draw, prefix in (
        ("studies","trials","Study records",2,book.trials,"study-"),
        ("outcomes","numbers","Observations",6,book.outcomes,None),
        ("exercises","labs","Analyses",2,book.lab,""),
        ("glossary","gloss","Glossary",7,book.glossary,None),
        ("sources","sources","References",5,book.sources,"ref-"),
    ):
        for i in range(0,len(data[table]),count):
            rows=data[table][i:i+count]
            links=[] if prefix is None else [prefix+r["id"] for r in rows]
            book.register(f"{slug}-{i}",f"{label} · {i+1}–{i+len(rows)}",draw,rows,extra=links)
    return book.finish()
