"""Generate a fully linked, reproducible A4 companion from the reader records."""
import argparse
import io
import json
import os
from pathlib import Path
import subprocess

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from build import ROOT, content, load

W, H = A4
LEFT, RIGHT = 44, W-44
BODY = RIGHT-LEFT
INK, TEXT, TEAL = "#10353b", "#213c3e", "#00645e"
RUST, LIGHT, MUTED, MINT = "#a24620", "#bfd0c9", "#455f60", "#e3f2ec"
PAPER, CREAM, INDIGO = "#fffefa", "#f6eddf", "#494488"


def fonts():
    runtime = Path.home()/".cache/codex-runtimes/codex-primary-runtime/dependencies/native"
    directories = [Path(os.getenv("BAYES_FONT_DIR", ".")),
                   Path("/usr/share/fonts/truetype/dejavu"),
                   runtime/"libreoffice-headless/libreoffice/LibreOfficeDev.app/Contents/Resources/fonts/truetype"]
    for name, file in (("Text","DejaVuSans"), ("Bold","DejaVuSans-Bold"),
                       ("Title","DejaVuSerif"), ("Italic","DejaVuSerif-Italic")):
        path = next((p/(file+".ttf") for p in directories if (p/(file+".ttf")).exists()), None)
        if not path:
            raise FileNotFoundError(f"Set BAYES_FONT_DIR to DejaVu fonts, missing {file}.ttf")
        pdfmetrics.registerFont(TTFont(name, str(path)))


def models():
    script = """
    const b=require('./src/math.js'),arms=require('./data/inputs/aml.json').arms;
    const update=b.update(), flags=b.flags(), c=b.conflict(), cap=b.capacity(), ex=b.exposure();
    const x=b.range(201).map(i=>i/200), density=(a,b2)=>x.map(b.pdf(a,b2));
    const poisson=[Math.exp(-ex.m)];
    for(let i=1;i<19;i++)poisson.push(poisson[i-1]*ex.m/i);
    const table=[
      [density(update.a,update.b),density(2,2)], [[flags.tp],[flags.fp]],
      [c.mass,c.options[1].mass], [cap.mass,cap.plug], [ex.mass.slice(0,19),poisson],
      b.slope(), b.pooling().estimates, [b.switches().mass,b.switches({conditional:1}).mass],
      require('./data/diagnostics.json').runs.stuck.chains.map(c=>c.draws),
      [b.borrow().path,b.range(5).map(()=>b.borrow().mixture)],
      ['both','fixed'].map(k=>b.trial().curve.map(o=>o[k])),
      ['RESP','CR'].map(endpoint=>b.contrast({endpoint},arms).curve.slice(50,151).map(pair=>pair[1]/100))
    ];
    console.log(JSON.stringify(table));
    """
    return json.loads(subprocess.check_output(["node", "-e", script], cwd=ROOT))


def width(s, f="Text", size=10):
    return pdfmetrics.stringWidth(s, f, size)


def wrap(s, maxwidth, f, size):
    line = ""
    for word in s.split():
        joined = (line + " " + word).strip()
        if line and width(joined, f, size)>maxwidth:
            yield line
            line = ""
        while width(word, f, size)>maxwidth:
            cut = max(i for i in range(1, len(word)) if width(word[:i], f, size)<=maxwidth)
            yield word[:cut]
            word = word[cut:]
        line = (line+" "+word).strip()
    if line:
        yield line


def group(records, n):
    return [records[i:i+n] for i in range(0, len(records), n)]


class Guide:
    def __init__(self, stream):
        self.c = Canvas(stream, pagesize=A4, invariant=1, pageCompression=1)
        self.c.setTitle("Bayesian statistics • A field guide to updating, prediction and decisions")
        self.c.setAuthor("Benjamin Lewis")
        self.c.setSubject("A self-contained teaching companion with fictional examples")
        self.data, self.results = content(), models()
        self.figures = load("data/figures.json")
        self.pages, self.targets = [], {}
        self.p = 0
        self.page = ""
        self.y = 0
        self.samples = []

    def line(self,x,y,x1,y1,color=LIGHT,w=.7,dash=False):
        c=self.c
        c.setStrokeColor(HexColor(color))
        c.setLineWidth(w)
        c.setDash([5,3] if dash else [])
        c.line(x,H-y,x1,H-y1)
        c.setDash([])

    def box(self,x,y,w,h,color):
        self.c.setFillColor(HexColor(color))
        self.c.rect(x,H-y-h,w,h,stroke=0,fill=1)

    def dot(self,x,y,r,color):
        self.c.setFillColor(HexColor(color))
        self.c.circle(x,H-y,r,fill=1,stroke=0)

    def text(self,x,y,s,size=10,f="Text",color=TEXT,align="left",target=None):
        s=str(s)
        # Avoid .notdef squares on technical symbols in headings.
        if any(ord(k) not in pdfmetrics.getFont(f).face.charWidths for k in s):
            f="Text"
        if any(ord(k) not in pdfmetrics.getFont(f).face.charWidths for k in s):
            raise ValueError(("Unsupported character",s))
        w=width(s,f,size)
        x -= w*{"left":0,"right":1,"center":.5}[align]
        if x < 12 or x+w>W-12 or y>H-12:
            raise ValueError(("Page margin",self.page,x,y,s))
        self.c.setFillColor(HexColor(color))
        self.c.setFont(f,size)
        self.c.drawString(x,H-y,s)
        if target:
            rect=(x,H-y-2,x+w,H-y+size)
            if target.startswith("https://"):
                self.c.linkURL(target,rect,relative=0,thickness=0)
            else:
                self.c.linkRect("",target,rect,relative=0,thickness=0)
        return w

    def para(self,s,size=10.6,leading=None,x=LEFT,w=BODY,f="Text",color=TEXT,gap=9,target=None):
        for row in wrap(s,w,f,size):
            self.text(x,self.y,row,size,f,color,target=target)
            self.y+=leading or size*1.43
        self.y+=gap

    def label(self,s,color=TEAL):
        self.text(LEFT,self.y,s.upper(),8.3,"Bold",color)
        self.y+=17

    def title(self,s,size=23):
        lines = list(wrap(s, BODY, "Title", size))
        if len(lines) == 2:
            words = s.split()
            pairs = [(" ".join(words[:i]), " ".join(words[i:])) for i in range(1,len(words))]
            lines = min(pairs, key=lambda pair: max(width(line,"Title",size) for line in pair))
        for line in lines:
            self.text(LEFT,self.y,line,size,"Title",INK)
            self.y+=size*1.18
        self.y+=3

    def band(self,label):
        size=11
        while width(label,"Text",size)>BODY-24:
            size-=.25
        self.box(LEFT,self.y-10,BODY,30,MINT)
        self.text(LEFT+10,self.y+9,label,size,"Text",INK)
        self.y+=38

    def links(self, pairs):
        x=LEFT
        for name,target in pairs:
            w=width(name,"Bold",8.6)
            if x+w>RIGHT:
                self.y+=16
                x=LEFT
            self.text(x,self.y,name,8.6,"Bold",TEAL,target=target)
            self.line(x,self.y+2,x+w,self.y+2,TEAL,.45)
            x+=w+19
        self.y+=20

    def begin(self,key,title,section,bookmark=False):
        self.page=key
        self.p+=1
        c=self.c
        c.bookmarkPage(key)
        if bookmark:
            c.addOutlineEntry(title,key,0)
        self.box(0,0,W,H,PAPER)
        if key=="cover":
            return
        self.text(LEFT,33,"BAYESIAN STATISTICS",8.5,"Bold",TEAL,target="toc")
        self.text(RIGHT,33,section,8.5,"Text",MUTED,"right")
        self.line(LEFT,45,RIGHT,45)
        self.line(LEFT,H-44,RIGHT,H-44)
        self.text(LEFT,H-25,"CONTENTS",8,"Bold",TEAL,target="toc")
        self.text(LEFT+78,H-25,"GLOSSARY",8,"Bold",TEAL,target="terms1")
        self.text(LEFT+154,H-25,"EQUATIONS",8,"Bold",TEAL,target="eq1")
        self.text(LEFT+239,H-25,"SOURCES",8,"Bold",TEAL,target="refs1")
        self.text(RIGHT,H-25,str(self.p).zfill(2),9,"Bold",INK,"right")
        self.y=75

    def end(self):
        if self.page!="cover" and self.y>H-32:
            raise ValueError(("Too tall",self.page,round(self.y,1)))
        self.samples.append((self.y,self.page))
        self.c.showPage()

    def cover(self):
        self.box(0,0,W,H,"#f6f4e9")
        self.box(0,0,13,H,TEAL)
        self.text(LEFT,65,"SCIENTIFIC REVIEWS     /     REFERENCE GUIDE",9,"Bold",TEAL)
        self.line(LEFT,82,RIGHT,82,TEAL)
        self.text(LEFT,157,"Bayesian",48,"Title",INK)
        self.text(LEFT,212,"statistics",48,"Italic",TEAL)
        self.text(LEFT,254,"Updating, prediction and decisions",18,"Title",INK)
        self.y=291
        self.draw_plot(1,245)
        self.y=590
        self.para("Three passes in five inspections. What comes next?",18,24,f="Title",color=INK)
        self.para("Follow the same observation from a first belief to a prediction. Then change the assumptions and audit the decision.",12.3,18,w=450)
        self.y=709
        self.links([("36 lessons","lesson1"),("12 labs","lab1"),("Four cases","case1"),("One audit","audit")])
        self.line(LEFT,748,RIGHT,748,TEAL)
        self.text(LEFT,772,"Benjamin Lewis",11,"Bold",INK)
        self.text(RIGHT,772,"Methods review · 29 December 2026",9,"Text",MUTED,"right")
        self.text(LEFT,795,"Fictional data throughout. For learning and independent reproduction.",9,"Text",MUTED)

    def draw_plot(self,n,height=182):
        info=self.figures[n-1]
        result=self.results[n-1]
        x0,x1=LEFT+44,RIGHT-13
        top=self.y+31
        bottom=self.y+height-32
        xmin,xmax=0,1
        ymin,ymax=0,1
        colors=[TEAL,RUST]
        grouped=n in (2,3,4,5,8)
        if n==1:
            ymax=2.5
        elif n==2:
            ymax=500
        elif grouped:
            ymax=max(max(row) for row in result)*1.1
        elif n==6:
            xmin,xmax,ymin,ymax=-3,3,-5,5
        elif n==9:
            xmin,xmax=1,1024
        elif n==10:
            ymax=.65
        elif n==12:
            xmin,xmax,ymax=-50,50,.047
        if grouped:
            xmin=-.5
            xmax=len(result[0])-.5

        def X(x):
            return x0+(x-xmin)*(x1-x0)/(xmax-xmin)

        def Y(y):
            return bottom-(y-ymin)*(bottom-top)/(ymax-ymin)

        def line_series(pairs,color=TEAL,style=0,fill=False):
            path=self.c.beginPath()
            for i,(x,y) in enumerate(pairs):
                (path.lineTo if i else path.moveTo)(X(x),H-Y(y))
            if fill:
                path.close()
            self.c.setStrokeColor(HexColor(color))
            self.c.setFillColor(HexColor(color))
            self.c.setLineWidth(.48 if n==9 else 1.7)
            self.c.setDash([5,3] if style else [])
            self.c.drawPath(path,stroke=int(not fill),fill=int(fill))
            self.c.setDash([])

        self.text(LEFT,self.y+5,info["title"],11,"Bold",INK)
        self.text(LEFT,self.y+20,info["ylabel"],8,"Text",MUTED)
        xl=RIGHT
        for i,name in reversed(list(enumerate((info["first"],info["second"])))):
            xl-=width(name,"Text",8.2)
            self.text(xl,self.y+20,name,8.2,"Text",TEXT)
            if grouped:
                self.box(xl-17,self.y+13,12,7,colors[i])
            elif n==7:
                self.dot(xl-12,self.y+17,3.2,colors[i])
            else:
                self.line(xl-22,self.y+17,xl-5,self.y+17,colors[i],1.7,i==1 and n!=9)
            xl-=39
        if n!=7:
            for j in range(5):
                y=ymin+(ymax-ymin)*j/4
                self.line(x0,Y(y),x1,Y(y),LIGHT,.45)
                if n in (3,4,5,8,10,11):
                    label=f"{100*y:.1f}%"
                elif n==12:
                    label=f"{y:.3f}"
                else:
                    label=f"{y:.3g}"
                self.text(x0-6,Y(y)+3,label,7.5,"Text",MUTED,"right")
        if grouped:
            for k,series in enumerate(result):
                w=min((x1-x0)/len(series)/2.5,85)
                for pos,val in enumerate(series):
                    self.box(X(pos)+(k-1)*w+.4,Y(val),w-.8,bottom-Y(val),colors[k])
            xticks=list(range(len(result[0])))
        elif n==6:
            z=1.6448536269514722
            for j,color in [(3,"#e3e7f7"),(2,"#a0dece")]:
                rows=result["band"]
                line_series([(r[0],r[1]-z*r[j]) for r in rows]+
                            [(r[0],r[1]+z*r[j]) for r in reversed(rows)],color,fill=True)
            for j,slope in enumerate([result["m"],result["ols"]]):
                line_series([(-3,-3*slope),(3,3*slope)],colors[j],j)
            for x,y in zip(result["xs"],result["ys"]):
                self.dot(X(x),Y(y),2.7,INK)
            xticks=list(range(-3,4))
        elif n==7:
            xticks=[0,.25,.5,.75,1]
            for x in xticks:
                self.line(X(x),top,X(x),bottom,LIGHT,.55)
            for j,row in enumerate(result):
                y=top+(j+.5)*(bottom-top)/6
                self.text(x0-6,y+2,f"{'ABCDEF'[j]} {row['y']}/{row['n']}",7.2,"Text",INK,"right")
                self.line(X(row["band"][0]),y,X(row["band"][1]),y,TEAL,1.2)
                self.dot(X(row["m"]),y,3,TEAL)
                self.dot(X(row["raw"]),y-3,2.5,RUST)
        else:
            xticks={9:[1,256,512,768,1024],12:[-50,-25,0,25,50]}.get(n,[0,.25,.5,.75,1])
            for j,series in enumerate(result):
                rows=[(xmin+(xmax-xmin)*i/(len(series)-1),v) for i,v in enumerate(series)]
                if n==1 and not j:
                    line_series([(0,0)]+rows+[(1,0)],"#b6e2d5",fill=True)
                line_series(rows,colors[j%2],j if n!=9 else 0)
                if n==10 and not j:
                    for x,y in rows:
                        self.dot(X(x),Y(y),2.5,TEAL)
            if n==12:
                self.line(X(5),top,X(5),bottom,INDIGO,1,True)
        self.line(x0,bottom,x1,bottom,MUTED,.55)
        for x in xticks:
            self.text(X(x),bottom+12,"All flags" if n==2 else str(x),8.2,"Text",MUTED,"center")
        self.text((x0+x1)/2,bottom+27,info["xlabel"],8,"Bold",MUTED,"center")
        self.y+=height+13

    def toc(self):
        self.title("In this guide",29)
        self.para("Choose a row to jump to a chapter. Every page links back to this index.",11.3,gap=14)
        entries=[("intro","Before you begin","How to follow a result through the atlas")]
        for u in self.data["units"]:
            i=u["id"]-1
            entries.append((f"lesson{6*i+1}",f"{i+1:02}    {u['title']}",f"Lessons {i*6+1:02}–{i*6+6:02}    /    Labs {2*i+1:02}–{2*i+2:02}"))
        entries += [("case1","Four investigations","Inspection, transfer, computation and trial decisions"),
                    ("audit","The 95% claim","A worked and annotated audit"),
                    ("answers1","Answer key","Feedback for every option"),
                    ("eq1","Equation index","Return from each expression to its lesson"),
                    ("terms1","Glossary",f"{len(self.data['terms'])} definitions with lesson links"),
                    ("refs1","Sources","Claims, locators, access and limitations")]
        for key,title,sub in entries:
            self.line(LEFT,self.y-12,RIGHT,self.y-12)
            self.text(LEFT,self.y+4,title,11.5,"Bold",TEAL,target=key)
            self.text(RIGHT,self.y+4,f"{self.targets[key]:02}",11,"Bold",TEAL,"right",key)
            self.text(LEFT,self.y+19,sub,9,"Text",MUTED)
            self.y+=47

    def intro(self):
        self.title("What are you trying to predict?",24)
        self.para("Start with five inspections. A check means the item passed. Decide what you would expect from the sixth before examining the calculations.",12)
        for j,passed in enumerate([1,0,1,1,0]):
            x=LEFT+26+55*j
            self.dot(x,self.y+15,20,TEAL if passed else CREAM)
            self.text(x,self.y+21,"✓" if passed else "×",18,"Text",PAPER if passed else RUST,"center")
        self.y+=65
        self.label("Three questions, three denominators")
        for sub,text in [
                ("One more item","Three successes in five trials make a fraction of 3/5. Combining this sample with a Beta(2, 2) starting belief gives a probability of 5/9 for the next item."),
                ("An underlying rate","The posterior chance that the unknown probability exceeds one half is 163/256. This compares plausible rates for the same process."),
                ("A future batch","The chance of at least six passes in the next ten is about 52%. That forecast allows the rate to be uncertain and the future items to vary.")]:
            self.text(LEFT,self.y,sub,13,"Title",INK)
            self.y+=18
            self.para(text,gap=13)
        self.label("First 15 minutes")
        self.para("Use labs 1, 4 and 8. Then work through the six units in order or start with an investigation. Write down your prediction before reading a figure. Each question has a separate explanation for all three choices.")
        self.links([("Lab 1 · Update","lab1"),("Lab 4 · Predict","lab4"),("Lab 8 · Challenge","lab8")])
        self.y+=9
        self.label("What counts as evidence?")
        self.para("This is a selected methods review. All data are invented for teaching. The only participant projection uses the fictional LUMEN-301 study. No clinical evidence cutoff applies. The US guidance cited in the final unit was a draft at the review date.")
        self.para("The reader includes calculation files and code. Use the evidence archive to inspect data definitions, reference computations and search limits. The 12 examples run in Python, R, Rust and Python calling Rust. Seeds and generators are recorded separately for the examples and reader.")
        self.links([("Definitions","terms1"),("References","refs1"),("Worked audit","audit")])

    def lesson(self,l):
        i=l["id"]
        self.label(f"Lesson {i:02}     /     Lab {(i+2)//3:02}")
        self.y+=6
        self.title(l["title"],20)
        self.para(l["intro"])
        self.label("Worked example")
        self.para(l["worked"])
        self.band(l["formula"])
        for symbol,detail in l["terms"]:
            self.para(symbol+"   ·   "+detail,9.6,13.4,gap=4)
        self.y+=8
        self.label("What could go wrong?",RUST)
        self.para(l["pitfall"],9.6,13.4)
        self.line(LEFT,self.y-3,RIGHT,self.y-3)
        self.y+=14
        self.label("Check your understanding")
        for j,q in enumerate(l["quiz"]):
            self.para(str(j+1)+". "+q["q"],9.6,12.7,f="Bold",color=INK,gap=3)
            for pos,choice in enumerate(q["choices"]):
                self.para("ABC"[pos]+"   "+choice,9.7,12.9,x=LEFT+11,w=BODY-11,gap=1)
            self.y+=8
        self.links([("Answers",f"answers{(i+1)//2}"),("Open lab",f"lab{(i+2)//3}")]+[(s,s) for s in l["refs"]])

    def lab(self,l):
        n=l["id"]
        self.label(f"Lab {n:02}    /    {l['title']}")
        self.y+=7
        self.title(l["question"],21)
        self.para(l["intro"],10.4)
        self.draw_plot(n,222)
        self.para(self.figures[n-1]["reading"],10.4)
        self.band(l["equation"])
        self.para(l["derive"],9.9)
        self.label("Assumption to check",RUST)
        self.para(l["limit"],10.2)
        self.label("Try it")
        self.para(l["reflect"],10)
        self.links([("Lesson "+str(j),f"lesson{j}") for j in range(3*n-2,3*n+1)]+[(s,s) for s in l["refs"]])

    def investigation(self,n,c):
        self.label("Investigation "+'ABCD'[n]+"    /    "+c["title"])
        self.y+=8
        self.title(c["question"])
        self.para(c["story"],11.2,gap=19)
        for lab,task in c["steps"]:
            self.links([(f"LAB {lab:02}  /  "+self.data["labs"][lab-1]["title"],f"lab{lab}")])
            self.para(task,10.3,gap=17)
        self.label("Take your own position")
        self.para(c["prompt"])
        for _ in range(5):
            self.line(LEFT,self.y+4,RIGHT,self.y+4)
            self.y+=22
        self.y+=9
        self.label("Compare your answer",RUST)
        self.para(c["reading"])
        self.links([("Audit a claim","audit")])

    def audit(self):
        self.title("An audit of the 95% claim",25)
        self.y+=10
        for j,(heading,body) in enumerate(self.data["audit"]):
            self.label(heading,RUST if j in [0,3] else TEAL)
            self.para(body,10.5,14.9,gap=17)
        self.links([("Derive the rule","lesson31"),("Test the design","lab11"),("Reporting","lesson36"),("S12","S12")])

    def answers(self,lessons):
        self.title(f"Answers   /   {lessons[0]['id']:02} and {lessons[1]['id']:02}")
        for l in lessons:
            self.y+=6
            self.links([(f"Lesson {l['id']:02}    ·    "+l["title"],f"lesson{l['id']}")])
            for i,q in enumerate(l["quiz"]):
                self.para(str(i+1)+". "+q["q"],10.1,13.7,f="Bold",color=INK,gap=6)
                for j,why in enumerate(q["why"]):
                    correct=j==q["answer"]
                    self.text(LEFT+3,self.y,"ABC"[j]+("   ✓" if correct else ""),9.6,"Text",TEAL if correct else MUTED)
                    self.para(("Correct. " if correct else "")+why,10.25,14.4,x=LEFT+34,w=BODY-34,
                              color=TEAL if correct else TEXT,gap=6)
                self.y+=9
            self.line(LEFT,self.y,RIGHT,self.y)
            self.y+=22

    def equations(self,records):
        self.title("Equation index")
        self.para("Follow a lesson number for the assumptions and definitions of its symbols.",9.8)
        self.y+=5
        for l in records:
            self.links([(f"{l['id']:02}    ·    "+l["title"],f"lesson{l['id']}")])
            self.band(l["formula"])
            self.y+=12

    def terms(self,records):
        self.title("Glossary")
        self.para("The number beside each definition links to a lesson using the term.",9.8)
        for row in records:
            self.line(LEFT,self.y-6,RIGHT,self.y-6)
            self.y+=10
            self.text(LEFT,self.y,row["term"],10.5,"Bold",TEAL)
            self.text(RIGHT,self.y,f"Lesson {row['lesson']:02}",8.6,"Bold",TEAL,"right",f"lesson{row['lesson']}")
            self.y+=15
            self.para(row["definition"],9.4,12.5,gap=11)

    def refs(self,groups):
        self.title("Sources and limits")
        self.para("Follow a linked citation for the source. Online resources checked 29 December 2026.",9.6)
        for source in groups:
            self.c.bookmarkPage(source["id"])
            self.para(source["id"]+"    /    "+source["title"],13,17,f="Title",color=TEAL,gap=2)
            self.para("Lessons "+source["lessons"]+". "+source["limit"],9.3,12.6,color=MUTED,gap=10)
            for rec in source["claims"]:
                self.para(rec["id"]+"    "+rec["claim"],9.7,12.6,f="Bold",color=INK,gap=2)
                self.para(rec["ref"]+" ("+rec["year"]+"). "+rec["locator"]+". "+rec["kind"]+".",
                          9.3,11.8,gap=2)
                self.para(rec["url"],7.7,10.3,color=TEAL,gap=12,target=rec["url"])
            self.y+=9

    def put(self,key,title,section,render,*args,mark=False):
        self.targets[key]=len(self.pages)+1
        self.pages.append((key,title,section,render,args,mark))

    def build(self):
        self.put("cover","Bayesian statistics","",self.cover,mark=True)
        self.put("toc","Contents","Navigation",self.toc,mark=True)
        self.put("intro","Before you begin","How to use this guide",self.intro,mark=True)
        for l in self.data["lessons"]:
            i=l["id"]
            u=self.data["units"][(i-1)//6]
            name=f"Unit {u['id']:02}   /   {u['title']}"
            self.put(f"lesson{i}",name,name,self.lesson,l,mark=(i-1)%6==0)
            if i%3==0:
                lab=self.data["labs"][i//3-1]
                self.put(f"lab{i//3}",lab["title"],name,self.lab,lab)
        for i,case in enumerate(self.data["cases"]):
            self.put(f"case{i+1}","Investigations","Apply the methods",self.investigation,i,case,mark=i==0)
        self.put("audit","A worked audit","Capstone",self.audit,mark=True)
        for name,kind,func,groups in (
                ("answers","Answer key",self.answers,group(self.data["lessons"],2)),
                ("eq","Equation index",self.equations,group(self.data["lessons"],9)),
                ("terms","Glossary",self.terms,group(sorted(self.data["terms"], key=lambda x:x["term"].casefold()),10)),
                ("refs","Sources",self.refs,[[self.data["sources"][j-1] for j in ids]
                        for ids in [(1,),(2,3),(4,),(5,6),(7,),(8,),(9,10),(11,12),(13,)]])):
            for i,rows in enumerate(groups):
                self.put(f"{name}{i+1}",kind,f"{kind}    /    {i+1} of {len(groups)}",func,rows,mark=i==0)
        for key,title,section,render,args,mark in self.pages:
            self.begin(key,title,section,mark)
            render(*args)
            self.end()
        self.c.save()
        print(len(self.pages),"pages, longest blocks",[(k,round(v)) for v,k in sorted(self.samples,reverse=True)[:4]])


def build():
    fonts()
    stream=io.BytesIO()
    Guide(stream).build()
    return stream.getvalue()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true")
    dest=ROOT/load("chapter.json")["resources"]["guide"]
    body=build()
    if parser.parse_args().check:
        if dest.read_bytes()!=body:
            raise SystemExit("Guide is stale. Rebuild in the reference environment.")
    else:
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_bytes(body)
    print(dest.name,len(body),"bytes")
