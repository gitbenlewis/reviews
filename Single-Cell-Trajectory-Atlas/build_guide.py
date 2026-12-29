"""Draw the printable companion from the reader's lesson text and numeric tables."""
import io
import math
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from build import load, ROOT

W, H = A4
X, R = 42, W-42
WIDTH = R-X
INK, TEAL, MUTED = "#142F33", "#006459", "#475F64"
LINE, MINT, PAPER, ORANGE = "#CEDCD4", "#EAF3EF", "#FAF9F4", "#B84925"
COLORS = ["#258A92","#11775D","#D98C2F","#C95542","#456DB5","#9663A8","#CA5383"]
BASE = "https://gitbenlewis.github.io/reviews/Single-Cell-Trajectory-Atlas/"
DATA = load()
PAN = DATA["pancreas"]
INDEX = PAN["audit"]["roots"][1]
PAGES = []


def setup():
    for key, mac, linux in [("S","Arial","Sans-Regular"), ("B","Arial Bold","Sans-Bold"),
                            ("H","Georgia","Serif-Regular"), ("I","Georgia Italic","Serif-Italic")]:
        path=Path("/System/Library/Fonts/Supplemental")/(mac+".ttf")
        if not path.exists():
            path=Path("/usr/share/fonts/truetype/liberation2")/("Liberation"+linux+".ttf")
        pdfmetrics.registerFont(TTFont(key,str(path)))


def clean(text):
    return (str(text).replace("’","'").replace("–","-").replace("−","-").replace("→","->")
            .replace("ᵢ","i").replace("ⱼ","j").replace("₂","2").replace("‑","-"))


def width(text, font, size):
    return pdfmetrics.stringWidth(clean(text),font,size)


def text(x,y,txt,font="S",size=11,color=INK,align="left",limit=None):
    txt=clean(txt)
    if limit:
        while width(txt,font,size)>limit and size>8:
            size-=.25
    length=width(txt,font,size)
    pos=x-({"left":0,"center":.5,"right":1}[align]*length)
    if pos < -0.1 or pos+length > W+.1 or y<5 or y>H-10 or (limit and length>limit+.1):
        raise ValueError((c.getPageNumber(),txt,round(pos),round(y)))
    c.setFont(font,size)
    c.setFillColor(HexColor(color))
    c.drawString(pos,H-y,txt)


def wrap(txt, w, font, size):
    result=[]
    for word in clean(txt).split():
        if result and width(result[-1]+" "+word,font,size)<=w:
            result[-1]+=" "+word
        else:
            result.append(word)
    return result


def para(x,y,txt,w=WIDTH,size=11.2,lead=16,font="S",color=INK):
    for s in wrap(txt,w,font,size):
        text(x,y,s,font,size,color,limit=w+.5)
        y+=lead
    return y


def line(x1,y1,x2,y2,color=LINE,stroke=.7):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(stroke)
    c.line(x1,H-y1,x2,H-y2)


def box(x,y,w,h,color=MINT,r=9):
    c.setFillColor(HexColor(color))
    c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)


def dot(x,y,r,color):
    c.setFillColor(HexColor(color))
    c.circle(x,H-y,r,fill=1,stroke=0)


def jump(label,x,y,target,sz=10,w=300):
    text(x,y,label,"B",sz,TEAL,limit=w)
    bounds=(x,H-y-4,x+min(width(label,"B",sz)+3,w),H-y+sz+2)
    if target.startswith("https://"):
        c.linkURL(target,bounds,relative=0,thickness=0)
    else:
        c.linkRect("",target,bounds,relative=0,thickness=0)


def start(title,section,key,outline=True):
    c.bookmarkPage(key)
    if outline:
        c.addOutlineEntry(clean(title),key,level=0)
    text(X,39,"TRAJECTORY ATLAS","B",9,TEAL)
    text(R,39,section.upper(),"B",9,MUTED,"right")
    line(X,51,R,51)
    text(X,93,title,"H",29,limit=WIDTH)
    line(X,789,R,789)
    jump("Contents",X,810,"contents",9)
    jump("Interactive atlas",X+78,810,BASE,9)
    text(R,810,str(c.getPageNumber()).zfill(2),"B",10,TEAL,"right")


def paragraph_card(y,title,body,height=91):
    box(X,y,WIDTH,height)
    text(X+15,y+22,title,"B",11,TEAL)
    end=para(X+15,y+42,body,WIDTH-30,10.6,14.5)
    if end>y+height+7:
        raise ValueError(("Card overflow",title,end,y+height))


def points(points,classes,rect,pal=COLORS,selected=None,radius=1.65):
    x,y,w,h=rect
    x0,x1=min(p[0] for p in points),max(p[0] for p in points)
    y0,y1=min(p[1] for p in points),max(p[1] for p in points)
    coords=[(x+w*(u-x0)/(x1-x0),y+h-h*(v-y0)/(y1-y0)) for u,v in points]
    for k,color in enumerate(pal):
        c.setFillColor(HexColor(color))
        path=c.beginPath()
        for i,(u,v) in enumerate(coords):
            if classes[i]==k:
                path.circle(round(u,2),round(H-v,2),radius)
        c.drawPath(path,stroke=0,fill=1,fillMode=1)
    if selected is not None:
        u,v=coords[selected]
        for radius,color in [(7,INK),(5.5,"#FFFFFF"),(3.5,pal[classes[selected]])]:
            dot(u,v,radius,color)


def legend(labels, colors, y, x=X, gap=71):
    for i,(name,col) in enumerate(zip(labels,colors)):
        dot(x+i*gap,y-3,3,col)
        text(x+i*gap+7,y,name,"S",9.3,INK,limit=gap-9)


def cover():
    c.bookmarkPage("cover")
    c.addOutlineEntry("Single-cell trajectory analysis","cover",level=0)
    box(0,0,W,H,PAPER,0)
    text(X,56,"TRAJECTORY ATLAS    /    REFERENCE GUIDE","B",10,TEAL)
    line(X,74,R,74)
    text(X,162,"Single-cell","H",62)
    text(X,228,"trajectories","I",63,TEAL)
    text(X,275,"Pseudotime, RNA velocity and cell fate prediction","S",17,MUTED)
    points(PAN["xy"],PAN["group"],(X+15,326,WIDTH-30,270),selected=INDEX,radius=2.1)
    legend(["Ngn3 low","Ngn3 high","Fev+","Alpha","Beta","Epsilon","Delta"],COLORS,641,X+7,73)
    line(X,665,R,665)
    para(X,693,"The ring marks a single progenitor among 2,531 cells from the embryonic mouse pancreas. Follow the same cell through three models, then ask which outcomes were observed.",WIDTH-12,13,19,"S")
    jump("Open the interactive reader",X,791,BASE,11)
    text(R,791,"DECEMBER 2026","B",9,MUTED,"right")
    c.showPage()


def contents():
    start("A guide to the evidence","Contents","contents")
    para(X,131,"Choose a case, a method or a lesson. The entries below link to sections in this guide. Numbered references lead to the original studies and software.",WIDTH-15,12.3,18)
    y=192
    for target,label,caption in PAGES:
        line(X,y,R,y)
        jump(label,X,y+23,target,11,217)
        text(X+223,y+23,caption,"S",10.2,MUTED,limit=WIDTH-227)
        y+=38
    paragraph_card(668,"First, distinguish the measurements","A sampled transcriptome records a state. A fitted graph gives a relative order. RNA kinetics constrain change. A model estimates possible destinations. Later clonal relatives supply a different form of evidence.",96)
    c.showPage()


def barplot(labels,values,colors,scale=1,percent=True):
    dy=157/len(labels)
    for k,(label,v,color) in enumerate(zip(labels,values,colors)):
        y=235+k*dy
        text(X+21,y+5,label,"B",10.5,limit=120)
        box(X+150,y-7,260,14,"#DDE7E0",2)
        if v>0:
            box(X+150,y-7,260*v/scale,14,color,1)
        text(R-22,y+5,f"{v:.2%}" if percent else f"{v:.3f}","B",11,INK,"right")


def illustration(key):
    box(X,165,WIDTH,267,"#F4F6F1")
    if key=="pancreas":
        text(X+16,188,"Cell 1154  /  Relative position across orderings","B",11,TEAL)
        barplot(["Ngn3 low root","Ngn3 high root","Beta root","More cells, same root","Ductal root","Supplied Palantir"],
                PAN["times"][INDEX],[TEAL,TEAL,ORANGE,"#577AB0","#577AB0","#855F97"],percent=False)
        text(X+16,415,"Each row uses its own reference or graph. The horizontal scale runs from 0 to 1.","S",10,MUTED)
    elif key=="velocity":
        g=DATA["genes"][0]
        text(X+16,188,"Cpe  /  Neighborhood moments","B",11,TEAL)
        xy=list(zip(g["ms"],g["mu"]))
        points(xy,[int(s<0) for s in g["v"]],(X+43,209,WIDTH-77,172),[ORANGE,TEAL],INDEX,1.2)
        line(X+41,383,R-20,383,MUTED)
        line(X+41,383,X+41,204,MUTED)
        text(X+44,203,"Unspliced","S",9,MUTED)
        text(R-22,398,"Spliced","S",9,MUTED,"right")
        legend(["Nonnegative derivative","Negative derivative"],[ORANGE,TEAL],414,X+22,154)
    elif key=="fates":
        text(X+16,188,"Cell 1154  /  First arrival under the velocity kernel","B",11,TEAL)
        barplot(PAN["ends"],PAN["runs"]["velocity4"]["p"][INDEX],COLORS[3:])
        text(X+16,414,"Four specified stopping sets, 30 representatives in each. Full bar length is 100%.","S",10,MUTED)
    elif key=="marrow":
        m=DATA["marrow"]
        text(X+16,188,"Human marrow  /  Leading modeled fate on UMAP","B",11,TEAL)
        p=[v[1:4] for v in m["main"]]
        cols=[TEAL,COLORS[4],COLORS[3]]
        points(m["xy"],[r.index(max(r)) for r in p],(X+55,206,WIDTH-110,180),cols,m["roots"][0],1.25)
        legend(["Dendritic","Monocyte","Erythroid"],cols,414,X+22,130)
    elif key=="erythroid":
        text(X+16,188,"A kinetic shift  /  Conceptual schematic","B",11,TEAL)
        line(X+54,382,X+54,213,MUTED);line(X+54,382,R-37,382,MUTED)
        line(X+56,372,R-41,252,"#75938F",2)
        pts=[(X+86,363),(X+151,345),(X+218,325),(X+283,306),(X+324,270),(R-128,217)]
        for (x,y),(u,v) in zip(pts[2:],pts[3:]):
            line(x,y,u,v,ORANGE,2)
        for j,(x,y) in enumerate(pts):
            dot(x,y,4,TEAL if j<3 else ORANGE)
        text(X+63,224,"Unspliced","S",9,MUTED)
        text(R-39,400,"Spliced","S",9,MUTED,"right")
        text(X+16,415,"A steeper late relation can change an inferred direction. No measured points shown.","S",10,MUTED)
    elif key=="transport":
        text(X+16,188,"Day 17.5  /  Total variation from the observed distribution","B",11,TEAL)
        vals=[r["tv"] for r in DATA["transport"]["runs"].values()]
        barplot(["Flanking mixture","Balanced","Diffuse","Growth weighted"], vals,[TEAL,"#426F98","#6C6C9B",ORANGE],.35,False)
        text(X+16,415,"Shorter is closer. Full bar length represents 0.35. Growth weighting is exploratory.","S",10,MUTED)
    elif key=="clones":
        text(X+16,188,"Recovered families  /  Mean squared composition error","B",11,TEAL)
        barplot(["Expression neighbors","Starting group","Pooled baseline"],DATA["clones"]["scores"],[TEAL,ORANGE,"#897698"],.65,False)
        text(X+16,415,"Each of 1,243 families has one vote. Full bar length represents 0.65. Lower is better.","S",10,MUTED)
    elif key=="cycle":
        text(X+16,188,"Held-out cell lines  /  Phase in turns","B",11,TEAL)
        for i,(real,pred,_) in enumerate(DATA["cycle"]["pairs"]):
            for f,r,color in [(real,91,TEAL),(pred,64,ORANGE)]:
                dot(W/2+math.sin(2*math.pi*f)*r,299-math.cos(2*math.pi*f)*r,1.2,color)
        legend(["Imaging reference","RNA estimate"],[TEAL,ORANGE],416,X+22,140)
CASES = {
"pancreas":("The cell under the ring","The starting example is cell 1154, the observed Ngn3-high progenitor nearest its group center in the local 30-component representation. The Ngn3-low origin gives it diffusion pseudotime 0.515. Make the selected cell the reference and its own distance becomes zero.",
"Change one assumption","Moving the start to a mature Beta cell reverses much of the rank order (Spearman correlation -0.855). Rebuilding the graph on 3,696 cells with the original matched root gives 0.980 on shared cells. These are comparisons of ranks within one collection day."),
"velocity":("A zero need not settle the question","The selected cell has zero observed spliced and unspliced counts for Cpe. Its neighborhood means are 0.286 and 0.153. The deposited dynamical estimate is +0.309 in model units. Neighbors supply information that was absent from this cell's raw measurement.",
"Read the phase portrait","The sign follows incoming splicing minus loss in a simple rate model. A dynamical estimate can incorporate additional smoothing and phase information. Compare the fitted and masked gene lists before treating a named marker as directional evidence."),
"fates":("Local and eventual change","The strongest modeled destination is Beta, with 75.08% of the four-endpoint mass. The same cell has only 34.89% Beta probability under the DPT kernel on a rebuilt graph. Both the input graph and the directional rule differ in this comparison.",
"Change one boundary","The automatic selection found Alpha, Beta and Epsilon. Adding Delta imposes another stopping rule. Dropping Delta means solving the model again. First arrival is a conditional prediction. No descendants of this particular cell were followed."),
"marrow":("Two orderings on 4,142 cells","Palantir uses a CD34-informed start and three specified endpoints. Slingshot found four paths, including one without a tutorial endpoint. The matched paths contain 1,733 dendritic, 2,535 monocyte and 1,635 erythroid assignments. Cells may belong to multiple paths.",
"Read a trend with its denominator","Within the three shared supports, rank agreement is about 0.907, 0.969 and 0.913. Shared input and prior choices limit independence. For formal gene contrasts the reader switches to a separate mouse count matrix distributed with tradeSeq."),
"erythroid":("When direction looks wrong","Barile and colleagues found a velocity field that conflicted with mouse erythroid maturation. Their Figure 3 follows changing kinetic relations, including Smim1 and Hba-x. The authors identified 89 genes with multiple rate kinetics.",
"Check the selection rule","The field changed after exclusion. Expected developmental order helped define the gene set, so the revised direction needs an independent check. Look for external observations that were reserved before choosing genes."),
"transport":("Withhold the middle day","The serum samples contain 3,678 cells on day 17, 4,068 on day 17.5 and 3,799 on day 18. Fit 32 states using only the flanks. Map pairwise midpoints into this representation and compare the predicted distribution with the held-out one.",
"A simple comparison matters","An equal mixture of flanking distributions scores 0.186, slightly closer than the balanced transport estimate at 0.192. These results belong to this compact local analysis. The original Waddington-OT study uses a richer model."),
"clones":("Define the observation","Day 2 has 28,249 cells, of which 4,638 carry a clone assignment. Of 2,672 early clones, 1,243 also have day-6 members. A destructive measurement at the early collection permits later observations of relatives. The early cell itself is gone.",
"Prevent leakage","Hold out whole clones. Predict the distribution of four day-6 annotation groups from a day-2 profile using 30 training neighbors. Score per family. The result describes recoverable relatives in this experiment and cannot establish a single cell's eventual fate."),
"cycle":("A phase has no privileged origin","Fluorescent reporters give an imaging-derived reference for 888 cells in six lines. A separate ridge model of 12 endogenous markers predicts sine and cosine, holding out one line at a time. The outer and inner rings show the two phase distributions.",
"Use a circular error","For a gap g measured in turns, use the shorter of g and 1 - g. The mean angular error is 0.147 turns for the RNA model and 0.238 for the training mean. This is a local comparison, separate from the published peco analysis.")}


def cases():
    for j,case in enumerate(DATA["cases"],1):
        key=case["id"]
        start(case["name"],f"Case {j:02} / "+case["tag"],key)
        para(X,124,case["intro"],WIDTH,12.4,17,color=MUTED)
        illustration(key)
        first,a,second,b=CASES[key]
        text(X,471,first,"H",19)
        end=para(X,495,a)
        if end>584:
            raise ValueError(("Case text",key,end))
        paragraph_card(596,second,b,114)
        jump("Open the investigation",X,743,BASE+"#case/"+key)
        jump("Read lesson "+case["lesson"],X+183,743,case["lesson"])
        text(X,766,"Sources","B",9.5,MUTED)
        for n,item in enumerate(case["refs"]):
            jump(str(item),X+51+n*27,766,"ref"+str(item),9.5)
        c.showPage()


def lesson_card(item,top):
    c.bookmarkPage(item["id"])
    text(X,top,item["id"],"B",11,TEAL)
    text(X+39,top,item["title"],"H",17.5,limit=WIDTH-39)
    y=top+24
    for body in [item["idea"],item["detail"]]:
        y=para(X,y,body,WIDTH,10.9,15)+8
    if y>top+179:
        raise ValueError(("Lesson overflow",item["id"],y-top))
    paragraph_card(top+186,"Try it",item["task"],76)
    jump("Open the case",X,top+281,BASE+"#case/"+item["example"],9.5)
    text(X+151,top+281,"Sources","B",9.5,MUTED)
    for j,s in enumerate(item["refs"]):
        jump(str(s),X+202+28*j,top+281,"ref"+str(s),9.5)


def lessons():
    for n,path in enumerate(DATA["paths"],1):
        items=[l for l in DATA["lessons"] if l["id"][0]==path["id"]]
        for k in range(0,len(items),2):
            start(path["name"],f"Learning path {n:02}",path["id"]+"path"+str(k),k==0)
            lesson_card(items[k],136)
            line(X,447,R,447)
            if k+1 < len(items):
                lesson_card(items[k+1],481)
            else:
                text(X,487,"Apply this path","H",21,TEAL)
                para(X,517,path["intro"],WIDTH-10,12.5,18)
                if path["id"]=="F":
                    text(X,589,"What information is missing?","B",12)
                    para(X,615,"For a single expression snapshot, identify an observation that could support direction, a measurement that could establish elapsed time and evidence that would support an outcome. Each answers a different question.")
                    jump("Compare all eight investigations",X,735,BASE+"#cases")
                else:
                    text(X,589,"Use a matched comparison","B",12)
                    para(X,615,"On the human marrow map choose a common lineage. Compare Palantir order and Slingshot time for cells assigned to that curve. Document the input features, starting evidence and omitted cells before interpreting the rank correlation.")
                    jump("Compare marrow branches",X,735,BASE+"#case/marrow")
            c.showPage()


def methods():
    for k in range(0,len(DATA["tools"]),5):
        start("Which method fits?","Methods / "+str(k//5+1),"tools"+str(k),True if k==0 else False)
        for i,m in enumerate(DATA["tools"][k:k+5]):
            y=138+i*128
            text(X,y,m["name"],"H",18,limit=346)
            text(R,y,m["goal"].upper(),"B",9.5,TEAL,"right")
            text(X,y+22,m["output"],"B",10.6)
            para(X,y+42,m["tip"],WIDTH-2,10.7,14)
            text(X,y+83,m["method"],"S",10,MUTED,limit=305)
            jump("Lesson "+m["lesson"],X+324,y+83,m["lesson"],9.5)
            jump("Source "+str(m["link"]),R-71,y+83,"ref"+str(m["link"]),9.5)
            line(X,y+105,R,y+105)
        c.showPage()


def exercises():
    for k in range(0,len(DATA["labs"]),2):
        start("Practice and answer key","Exercises / "+str(k//2+1),"labs"+str(k),k==0)
        for j,e in enumerate(DATA["labs"][k:k+2]):
            y=135+j*330
            text(X,y,e["id"]+"   "+e["title"],"H",18.5)
            end=para(X,y+25,e["prompt"],WIDTH,11.5,16)
            for a,option in enumerate(e["choices"]):
                text(X+12,end+4+18*a,chr(a+65)+"   "+option,"S",11)
            paragraph_card(y+150,"Answer "+chr(65+e["correct"]),e["answer"],103)
            jump("Review "+e["lesson"],X,y+278,e["lesson"])
            jump("Try the online exercise",X+157,y+278,BASE+"#lab/"+e["id"])
        c.showPage()


def bibliography():
    for k in range(0,len(DATA["sources"]),10):
        start("Source register","References / "+str(k//10+1),"sources"+str(k),k==0)
        text(X,119,"Select a title to open the original source when connected.","S",10,MUTED)
        for j,s in enumerate(DATA["sources"][k:k+10]):
            y=152+j*63
            c.bookmarkPage("ref"+str(s["id"]))
            text(X,y,str(s["id"]).zfill(2),"B",10,MUTED)
            jump(s["title"],X+30,y,s["url"],11,WIDTH-31)
            para(X+30,y+17,s["note"],WIDTH-34,10.25,13.4,color=MUTED)
            line(X,y+44,R,y+44)
        c.showPage()


def build_pdf():
    global c
    setup()
    PAGES.clear()
    PAGES.append(("pancreas","Eight investigations","Follow the selected cell, then challenge the inference."))
    for i,entry in enumerate(DATA["paths"],1):
        items=[l for l in DATA["lessons"] if l["id"][0]==entry["id"]]
        PAGES.append((entry["id"]+"path0",str(i)+".  "+entry["name"],items[0]["id"]+" to "+items[-1]["id"]+"   /   "+str(len(items))+" lessons"))
    PAGES.extend([("tools0","Method chooser","Inputs, outputs and common traps"),
                  ("labs0","Exercises","Sixteen problems with answers"),
                  ("sources0","Source register","Studies, data and software links")])
    out=io.BytesIO()
    c=Canvas(out,pagesize=A4,pageCompression=1,invariant=1)
    c.setTitle("Single-cell trajectories | Reference guide")
    c.setAuthor("Trajectory Atlas")
    cover()
    contents()
    cases()
    lessons()
    methods()
    exercises()
    bibliography()
    c.save()
    return out.getvalue()


if __name__=="__main__":
    target=ROOT/"output/pdf/Trajectory-reference-guide.pdf"
    target.parent.mkdir(exist_ok=True,parents=True)
    target.write_bytes(build_pdf())
    print(target.name,target.stat().st_size,"bytes")
