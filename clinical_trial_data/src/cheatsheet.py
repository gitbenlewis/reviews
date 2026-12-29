"""Render the companion sheet in print and browser form, using original content."""
from html import escape
from pathlib import Path
import os
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import Paragraph
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from column_pdf import append_guide, guide, pages

BASE = Path(__file__).resolve().parent.parent
FONTS = Path("/System/Library/Fonts/Supplemental")
for alias, name in [("Body", "Arial"), ("Bold", "Arial Bold"), ("Mono", "Courier New Bold")]:
    pdfmetrics.registerFont(TTFont(alias, str(FONTS / (name + ".ttf"))))
pdfmetrics.registerFontFamily("Body", normal="Body", bold="Bold", italic="Body", boldItalic="Bold")
out = BASE / "output/pdf"
out.mkdir(parents=True, exist_ok=True)
os.environ['SOURCE_DATE_EPOCH']='1797897600'
pdf = Canvas(str(out / "CDISC_Cheat_Sheet.pdf"), pagesize=(612,792), invariant=1)
pdf.setTitle("CDISC, SDTM and ADaM | Field guide and example rows")
pdf.setCreator('CDISC Interactive Masterclass')
pdf.setSubject('A practical guide to clinical data standards using a fictional leukemia trial')
pdf.setAuthor("CDISC Interactive Masterclass")
navy, ink, muted, teal, pale, blue, violet = "#14334A","#173249","#475F73","#006E65","#E6F5F0","#255E9F","#5E4695"
html = ["""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>CDISC • Three-page summary and links to complete records</title>
<style>body{background:#edf1f5;margin:0;font:16px/1.42 Arial,sans-serif;color:#173249}article{background:white;padding:3em;max-width:880px;margin:1.5em auto}small,a,h2{color:#006e65}h1{font-size:1.75em;margin:.25em 0}h2{font-size:1.15em;margin:1em 0 .35em}p{margin:.4em 0}table{width:100%;border-collapse:collapse;font-size:.94em}td,th{vertical-align:top;text-align:left;padding:.4em .6em;border-bottom:1px solid #dde6ed}th{background:#edf4f7}td:first-child{font-weight:600}aside{background:#e6f5f0;border-left:4px solid #006e65;padding:.65em 1em;margin:.7em 0}pre{padding:1em;background:#14334a;color:white;overflow:auto;font-size:.9em}footer{border-top:1px solid #aebfcb;padding-top:1em;margin-top:1.4em;font-size:.85em}footer a{margin-right:1em}@media(max-width:720px){article{padding:1em}table{font-size:.8em}td,th{padding:.25em;overflow-wrap:anywhere}}@media print{body{font-size:10pt;line-height:1.25;background:white}article{break-after:page;margin:0;padding:0}article:last-child{break-after:auto}tr{break-inside:avoid}pre{background:white;color:#14334a;white-space:pre-wrap;padding:.4em}h2{margin:.7em 0 .15em}@page{size:letter;margin:.48in}}</style></head><body>"""]
def rect(x,top,w,height,color):
    pdf.setFillColor(HexColor(color))
    pdf.rect(x,792-top-height,w,height,fill=1,stroke=0)

def line(x,top,text,size=10,color=ink,font="Body",right=False):
    pdf.setFillColor(HexColor(color))
    pdf.setFont(font,size)
    (pdf.drawRightString if right else pdf.drawString)(x,792-top,text)

def block(s,width=540,size=10.4,color=ink,bold=False):
    st=ParagraphStyle("text",fontName="Bold" if bold else "Body",fontSize=size,leading=size*1.29,textColor=HexColor(color))
    p=Paragraph(s, st)
    return p,p.wrap(width,792)[1]

def start(i,topic,title,sub):
    global y
    pdf.bookmarkPage(f"sheet{i}")
    pdf.addOutlineEntry(title, f"sheet{i}")
    rect(0,0,612,6,teal)
    line(36,33,"CDISC     /     FIELD GUIDE                                      "+topic.upper(),9,teal,"Bold")
    line(576,33,f"0{i}   /   {len(pages)+4}",10,teal,"Bold",True)
    line(36,66,title,23,navy,"Bold")
    html.append(f"<article><small>CDISC FIELD GUIDE &nbsp; / &nbsp; {i} OF 3 &nbsp; / &nbsp; {topic.upper()}</small><h1>{title}</h1>")
    y=75
    para(sub,11,muted)

def para(s,size=10.4,color=ink):
    global y
    p,height=block(s,540,size,color)
    p.drawOn(pdf,36,792-y-height)
    y+=height+5
    html.append("<p>"+s+"</p>")

def section(num,title):
    global y
    y+=9
    line(36,y+10,num,10,teal,"Bold")
    line(59,y+10,title,13,navy,"Bold")
    y+=18
    html.append("<h2>"+num+" &nbsp; "+title+"</h2>")

def table(widths,rows,size=10.35):
    global y
    assert sum(widths)==540
    html.append("<table>")
    for i,row in enumerate(rows):
        cols=[block(t,w-14,size if i else 9.2,teal if not i else ink,i==0 or j==0) for j,(w,t) in enumerate(zip(widths,row))]
        pad = {1: 2.8, 2: 3}.get(pdf.getPageNumber(), 4)
        height=max(c[1] for c in cols)+2*pad
        if not i or i%2==0: rect(36,y,540,height,"#E9F1F5" if i==0 else "#F6F8FA")
        pos=36
        for w,(p,h) in zip(widths,cols):
            p.drawOn(pdf,pos+7,792-y-h-pad)
            pos+=w
        if pdf.getPageNumber() == 1 and i:
            t = row[0].split("</b>")[0].removeprefix("<b>")
            pdf.linkRect("", t, (36, 792-y-height, 576, 792-y), relative=0, thickness=0)
            row = (f'<a href="../output/pdf/CDISC_Cheat_Sheet.pdf#page={pages[t]}">{row[0]}</a>', *row[1:])
        rect(36,y+height-.5,540,.5,"#D4E0E7")
        y+=height
        tag="th" if not i else "td"
        html.append("<tr>"+"".join(f"<{tag}>{v}</{tag}>" for v in row)+"</tr>")
    html.append("</table>")
    y+=4

def callout(s):
    global y
    y+=5
    p,height=block(s,516,10.2)
    rect(36,y,540,height+16,pale)
    rect(36,y,3,height+16,teal)
    p.drawOn(pdf,48,792-y-height-8)
    y+=height+19
    html.append("<aside>"+s+"</aside>")

def code(s):
    global y
    lines=s.splitlines()
    rect(36,y,540,12.1*len(lines)+14,navy)
    for i,t in enumerate(lines):
        assert pdfmetrics.stringWidth(t,"Mono",9.45)<520
        line(46,y+15+12.1*i,t,9.45,"#DBFFF4" if t.startswith("#") else "#FFFFFF","Mono")
    y+=12.1*len(lines)+20
    html.append("<pre>"+escape(s)+"</pre>")

def finish(sources):
    print("Page",pdf.getPageNumber(),"body ends at",round(y,1),"of 735 pt")
    assert y < 735, 'Body overlaps reserved source area'
    rect(36,739,540,.8,"#CEDBE3")
    line(36,755,"READ MORE",8,muted,"Bold")
    x=100
    html.append("<footer>")
    for label,url in sources:
        w=pdfmetrics.stringWidth(label,"Bold",8.5)
        line(x,755,label,8.5,teal,"Bold")
        pdf.linkURL(url,(x,34,x+w,46),relative=0,thickness=0)
        html.append(f'<a href="{url}">{label}</a>')
        x+=w+15
    assert x < 504
    line(576,755,"Column index   /   p. 4",8.5,teal,"Bold",True)
    pdf.linkRect("", "index", (483, 34, 576, 46), relative=0, thickness=0)
    html.append('<a href="../output/pdf/CDISC_Cheat_Sheet.pdf#page=4">Column index and complete records</a>')
    foot="Fictional data only. No real patient records. Simulated estimates cannot establish treatment effects.     •     22 Dec 2026"
    line(36,773,foot,8.4,muted)
    html.append("<p>"+foot+"</p></footer></article>")
    pdf.showPage()

sdtm=("SDTMIG 3.4","https://www.cdisc.org/standards/foundational/sdtmig/sdtmig-v3-4")
adam=("ADaM guides","https://www.cdisc.org/standards/foundational/adam")
catalog=("FDA Catalog","https://www.fda.gov/regulatory-information/search-fda-guidance-documents/data-standards-catalog")
tcg=("FDA technical guide","https://www.fda.gov/regulatory-information/search-fda-guidance-documents/study-data-technical-conformance-guide-technical-specifications-document")
eln=("ELN 2022, Tables 8 and 9","https://www.leukemia-net.org/sites/leukemia-net/content/e58/e480/e481/e11514/Doehner_H.etal_Blood2022.DiagnosisandmanagementofAMLinadults-2022recommendationsfromaninternationalexpertpanelonbehalfoftheELN.pdf")


def example_row(t, grain, fields):
    data = guide["tables"][t]
    items = []
    for k, label in fields:
        v = data["dates"].get(k, data["values"][k])
        items.append(f"<b>{k}</b> {label} = {escape(v)}")
    cut = {"DM": 2, "EX": 2, "DS": 1, "AE": 1, "LB": 2, "RS": 1,
           "ADSL": 2, "ADAE": 1, "ADLB": 2, "ADTTE": 2}[t]
    two_lines = ". ".join(items[:cut]) + ".<br/>" + ". ".join(items[cut:]) + "."
    return (f"<b>{t}</b> · {data['name']}", grain, two_lines)


start(1,"Data architecture","CDISC, SDTM and ADaM at a glance",
      "The <b>Study Data Tabulation Model (SDTM)</b> standardizes observations. The <b>Analysis Data Model (ADaM)</b> organizes them for the statistical analysis plan (SAP).")
section("01","One patient across ten tables, one example row per table")
para("<b>USUBJID</b> (unique subject identifier) = <b>" + guide["person"] + "</b> in every row. Read <b>EXSTDTC</b> as <b>EX</b> (exposure) + <b>ST</b> (start) + <b>DTC</b> (date/time stored as text). Numeric analysis dates are shown as calendar dates.",9.7)
table([138,103,299],[
    ("SDTM table","One row represents","Selected columns and values for participant 001"),
    example_row("DM","One participant",[("AGE","age in years"),("ARM","planned arm"),("ACTARM","actual arm")]),
    example_row("EX","One treatment interval",[("EXTRT","treatment"),("EXDOSE","dose in tablets"),("EXSTDTC","start"),("EXENDTC","end")]),
    example_row("DS","One milestone or outcome",[("DSDECOD","standardized event"),("DSSTDTC","event date")]),
    example_row("AE","One event or segment",[("AETERM","reported symptom"),("AESEV","severity"),("AESER","serious")]),
    example_row("LB","One test per sample and time",[("LBTESTCD","test code"),("LBORRES","original result"),("LBSTRESN","standardized count in billions/L")]),
    example_row("RS","One assessment by one evaluator",[("RSDTC","assessment date"),("RSSTRESC","standardized response")])],size=9.6)
table([138,103,299],[
    ("ADaM table","One row represents","Selected columns and values for participant 001"),
    example_row("ADSL","One participant, here in period 1",[("TRT01P","planned"),("TRT01A","actual"),("ITTFL","intent-to-treat"),("SAFFL","safety flag")]),
    example_row("ADAE","One event or segment",[("AESEQ","source sequence"),("TRTEMFL","treatment-emergent flag")]),
    example_row("ADLB","One parameter per assessment",[("AVAL","analysis value"),("BASE","baseline"),("CHG","change"),("ANL01FL","selected for analysis")]),
    example_row("ADTTE","One participant per eligible endpoint",[("PARAMCD","endpoint"),("STARTDT","origin"),("ADT","end"),("AVAL","days"),("CNSR","censor flag")])],size=9.6)
para("<b>Read the values</b> &nbsp; Y means yes and N means no. NEUT means neutrophils. CRh means complete remission with partial blood count recovery. OS means overall survival. CNSR = 0 means the event occurred.",9.6)
para("<b>Each arrow means “helps build.”</b> &nbsp; DM + EX + DS → ADSL. AE + ADSL → ADAE. LB + ADSL → ADLB. DM + DS + ADSL → overall survival in ADTTE. Add RS for relapse-free survival. Match records within participant.",9.75)
para("<b>AD</b> means analysis data. Basic Data Structure (BDS) holds parameters. Occurrence Data Structure (OCCDS) holds events.",9.6)
para("<b>SDTM core</b> &nbsp; Required variables need a value in each row. Expected variables need a column even if blank. Include permissible items if they were part of the study.",9.6)

para("The <b>Clinical Data Interchange Standards Consortium (CDISC)</b> defines data standards. This course uses SDTM 2.0 / SDTMIG 3.4 and ADaM 2.1 / ADaMIG 1.3. Check the FDA Catalog for applicability.",9.75)
para("<b>Review package</b> &nbsp; XPT carries data. Define-XML describes variables and origins. The annotated case report form maps fields. Reviewer guides explain analysis decisions.",9.6)
callout("<b>Select a table above</b> to see the full row for 001. Page 4 links to all 32 tables and their columns.")
finish([sdtm,adam,catalog,tcg])
start(2,"Worked example","From an assay to a reported result",
      "LUMEN-301 is a <b>fictional</b> randomized Phase III acute myeloid leukemia trial with 120 adults. Follow participant 001 from a lab vendor transfer into the day-29 analysis.")
section("01","Resolve the lab record and define baseline")
table([100,197,243],[
    ("Stage","Participant 001","Implementation rule in this trial"),
    ("Source","Absolute neutrophil count (ANC), S001-03, revision 2. Result 1,320 cells/µL.","Group by subject, accession and analyte. Keep the final revision. Resolve conflicting ties."),
    ("SDTM LB","Sequence LBSEQ = 5. Code LBTESTCD = NEUT. Standard result LBSTRESN = 1.32 in 10<super>9</super>/L.","Keep the original result (LBORRES) and unit (LBORRESU). Divide cells/µL by 1,000 to get the standard count."),
    ("ADaM ADLB","Baseline BASE = 1.32. Baseline flag ABLFL = Y.","Use the latest eligible nonmissing measurement. Day 1 needs an explicit pre-dose marker."),
    ("Visit selection","Days 28 and 30 tie for day 29. Day 28 wins. AVAL = 0.80.","Choose the closest day within ±3, then earlier day, then sequence. Set analysis flag ANL01FL = Y."),
    ("Result","Change CHG = 0.80 − 1.32 = −0.52. Percent change PCHG = −39.39%.","Use 100 × CHG / BASE. Leave PCHG missing when BASE is zero or missing.")],size=9.95)
callout("<b>Two clocks</b> &nbsp; Randomization on 1 Jan is dose day −1. First dose on 2 Jan is day 1. Add 1 only to nonnegative differences. A partial date such as 2025-01 gives no exact day without imputation.")
section("02","Reproduce day-29 change in Python, Rust or Python + Rust")
code("""import pandas as pd
x = pd.read_csv("data/adam/ADLB.csv")
q = x.query("PARAMCD == 'NEUT' and AVISITN == 29 and ANL01FL == 'Y' and SAFFL == 'Y'")
assert not q.duplicated(["STUDYID", "USUBJID"]).any()
assert (q.CHG - (q.AVAL - q.BASE)).abs().dropna().lt(1e-10).all()
print(q.groupby("TRT01A").CHG.agg(["count", "mean"]))
# Rust: cargo run --locked --manifest-path examples/rust/Cargo.toml -- day29
# Python + Rust: python3 -B examples/python_rust.py day29""")
para("<b>Check the mean</b> &nbsp; Actual control −0.0041 (54 measured), experimental +0.0478 (55 measured), in 10<super>9</super>/L. Run the commands from the extracted folder after setup in examples/README.md. In R, use the same filter and <b>tapply(q$CHG, q$TRT01A, mean, na.rm=TRUE)</b>.",9.8)
section("03","Trace a baseline biomarker into survival analysis")
para("<b>Assay → GF → ADSL → ADTTE.</b> A Genomics Findings (GF) row pairs one test with one specimen. In BM-001, GFSYM = FLT3 and GFSTRESC = POSITIVE record an internal tandem duplication detected before randomization. ADSL.FLT3 defines the survival subgroup.")
para("<b>Check the denominator.</b> Of 120 people, 39 were positive, 77 negative and 4 unknown. Keep assay failures separate. Check specimen, date, assay scope and pipeline version. Different subgroup p-values cannot establish an interaction.")
para("<b>Subgroup check</b> &nbsp; Join ADTTE to ADSL by study and person. For overall survival, 23 positive participants were assigned experimental treatment and 16 control.")
finish([("CDISC genomics","https://www.cdisc.org/standards/foundational/genomics"),sdtm,adam,("pandas joins","https://pandas.pydata.org/docs/reference/api/pandas.merge.html"),
        ("Day 29 code","https://gitbenlewis.github.io/reviews/clinical_trial_data/CDISC_Interactive_Masterclass.html#code/day29")])
start(3,"Clinical interpretation","Survival, safety and interview checks",
      "Always specify the population, time origin, event and censoring rule. These study-specific examples use European LeukemiaNet (ELN) 2022 response categories and a 30 June 2026 cutoff.")
section("01","Four clocks for the same participant")
table([101,147,213,79],[
    ("Endpoint","Origin for 001","First qualifying event","Days"),
    ("Overall survival","Randomization, 1 Jan 2025","Death, 5 Feb 2026. Otherwise censor at last known alive.","401"),
    ("Event-free survival","Randomization, 1 Jan 2025","Relapse, 10 Sep 2025. Also count induction failure or death.","253"),
    ("Relapse-free survival","First qualifying remission, 29 Jan 2025","Relapse or death. Here relapse occurs first.","225"),
    ("Duration of response","First strict complete remission, 26 Feb 2025","Relapse or death. Here relapse occurs first.","197")])
para("<b>ADTTE</b> &nbsp; AVAL = ADT − STARTDT + 1 for inclusive days. CNSR = 0 for an event and 1 for censoring. Keep the event description (EVNTDESC) and input records. Continue follow-up after transplantation and subsequent therapy in the primary example. Censoring at either intervention can select who remains under observation.")
para("<b>Remission</b> &nbsp; CR means complete remission. CRh and CRi indicate partial or incomplete count recovery. In this example, evaluable failure to attain any of the three by day 60 is an event assigned to day 1. Death before remission by day 60 also counts as a day-1 failure. If alive at the landmark with no evaluable assessment, censor at day 1 for this endpoint.")
section("02","Read the Kaplan-Meier curve backward")
para("<b>At each event time</b>, multiply the previous survival probability by (1 − d/n). With 20 at risk, 2 deaths and 1 same-time censor, multiply by 0.90. Then 17 remain. Censoring removes a person from later risk sets without an event step. The median is unreached if the curve stays above 0.50.")
para("<b>Fictional output</b> &nbsp; Among 60 per planned arm, day-365 survival is 68.0% experimental and 61.4% control. Cox hazard ratio 0.75 (95% CI 0.44 to 1.28), experimental versus control, Breslow ties. Check proportional hazards and uncertainty. The hazard ratio compares instantaneous rates among participants still at risk.")
section("03","Count people and events separately")
para("<b>Safety</b> &nbsp; 117 received treatment. The study counts new events or qualifying worsening from first dose through last dose + 30 days. It flags 226 event rows in 95 people. Count a person once per summary category. Grade measures intensity. Seriousness depends on criteria such as hospitalization.")
para("<b>Debug in order</b> &nbsp; Check the SAP, keys and population. Inspect source dates, units and partial dates. Rebuild the denominator. Reconcile conflicting death dates with data management. Document decisions and rerun downstream checks.")
callout("<b>Interview wording</b> &nbsp; “My background is reproducible computational biology. I can walk through a synthetic analysis from an assay to an endpoint and show how I checked it. I distinguish that practice from ownership of a regulated submission.” Adapt this to the work you have actually done.")
finish([eln,("FDA AML guidance","https://www.fda.gov/media/162362/download"),("R survival","https://stat.ethz.ch/R-manual/R-devel/library/survival/html/survfit.formula.html"),adam])
append_guide(pdf)
pdf.save()
(BASE/"src/cheatsheet.html").write_text("\n".join(html).replace('super>', 'sup>')+"\n</body></html>\n",encoding="utf-8")
