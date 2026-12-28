"""Typeset the offline field guide and draw its explanatory plates from atlas records."""
from io import BytesIO
from math import cos, sin
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from illustration import airways, contours

W, H, X = 612, 828, 43
L = W - 2 * X
DARK, INK, GREEN, LIGHT = '#103E42', '#142F34', '#00685D', '#E4F1EB'
PAPER, WHITE, GRAY, LINE = '#F8F8F2', '#FFFFFF', '#456367', '#C7D8CF'
RUST, GOLD, PEACH = '#A33D20', '#FFBC86', '#FBE6D5'
BODY, BOLD, SERIF = 'AtlasBody', 'AtlasBold', 'AtlasSerif'
SECTIONS = ['The specimen', 'Molecular drivers', 'Tumor ecology', 'Treatment studies', 'Progression and evidence']


def fonts():
    mac = Path('/System/Library/Fonts/Supplemental')
    linux = Path('/usr/share/fonts/truetype/liberation2')
    for key, name, alt in [(BODY, 'Arial', 'LiberationSans-Regular'),
                           (BOLD, 'Arial Bold', 'LiberationSans-Bold'),
                           (SERIF, 'Georgia', 'LiberationSerif-Regular')]:
        f = mac / (name + '.ttf')
        if not f.exists():
            f = linux / (alt + '.ttf')
        pdfmetrics.registerFont(TTFont(key, str(f)))


def chunks(rows, size):
    return [rows[k:k+size] for k in range(0, len(rows), size)]


def clean(s):
    return str(s).replace('–', '-').replace('—', '-').replace('‑', '-').replace('−', '-').replace('→', ' to ')


class Guide:
    def __init__(self, data, coords):
        self.d = data
        self.coords = coords
        self.stream = BytesIO()
        self.c = Canvas(self.stream, pagesize=(W, H), invariant=1, pageCompression=1)
        self.c.setTitle('Non-small cell lung cancer | NSCLC Atlas field guide')
        self.c.setAuthor('Scientific reviews')
        self.sources = {s['id']: i for i, s in enumerate(data['sources'], 1)}
        self.page = 0
        self.positions = {}
        self.pages = []
        self.add('cover', 'Field guide', self.cover)
        self.add('contents', 'Reading routes', self.contents)
        for k, group in enumerate(chunks(data['chapters'], 16)):
            self.add('index'+str(k), 'Chapter index '+str(k+1), self.chapter_index, group)
        for key, name, fn in [
            ('flow', 'The RNA sequencing denominator', self.flow),
            ('landscape', 'Two definitions of a mutation', self.landscape),
            ('structure', 'What can a structure tell us?', self.structure),
            ('post', 'A postoperative landmark', self.post),
            ('curve', 'Risk sets and censoring', self.curve)]:
            self.add(key, name, fn)
        for r in data['chapters']:
            self.add('ch'+r['id'], r['id']+'  '+r['title'], self.chapter, r)
        self.add('measures', 'How to read the measures', self.measures)
        for table, count, title, fn in [
            ('trials', 2, 'Study reports', self.trials),
            ('burden', 3, 'Beyond the primary endpoint', self.burden),
            ('actions', 3, 'US regulatory decisions', self.actions),
            ('targets', 4, 'Target index', self.targets),
            ('exercises', 2, 'Reproducible exercises', self.exercises),
            ('sources', 6, 'Source directory', self.directory)]:
            for k, group in enumerate(chunks(data[table], count)):
                self.add(table+str(k), title+' · '+str(k+1), fn, group)

    def add(self, key, title, fn, *args):
        self.pages.append((key, title, fn, args))
        self.positions[key] = len(self.pages)

    def rect(self, x, y, w, h, fill, radius=0):
        self.c.setFillColor(HexColor(fill))
        self.c.roundRect(x, H-y-h, w, h, radius, fill=1, stroke=0)

    def line(self, x, y, x2, y2, color=LINE, width=.8):
        self.c.setStrokeColor(HexColor(color))
        self.c.setLineWidth(width)
        self.c.line(x, H-y, x2, H-y2)

    def label(self, x, y, text, font=BODY, size=11, color=INK, align='left'):
        text = clean(text)
        width = pdfmetrics.stringWidth(text, font, size)
        start = x if align == 'left' else x-width
        if start < 0 or start+width > W+.1 or y > H-8:
            raise ValueError((self.page, x, y, text))
        self.c.setFillColor(HexColor(color))
        self.c.setFont(font, size)
        self.c.drawString(start, H-y, text)
        return start+width

    def text(self, y, text, font=BODY, size=11, leading=15, color=INK, x=X, w=L):
        for line in simpleSplit(clean(text), font, size, w):
            if pdfmetrics.stringWidth(line, font, size) > w+.1:
                raise ValueError((self.page, line))
            self.label(x, y, line, font, size, color)
            y += leading
        return y

    def jump(self, key, x, y, w, h):
        self.c.linkRect('', key, Rect=(x, H-y-h, x+w, H-y), thickness=0)

    def cites(self, sources, y, x=X):
        x = self.label(x, y, 'Sources   ', BOLD, 9.4, GRAY)
        for key in sources.split():
            n = self.sources[key]
            end = self.label(x, y, f'[{n}]', BOLD, 10, GREEN)
            self.jump('ref'+str(n), x-2, y-12, end-x+4, 16)
            x = end+8

    def check(self, at, bottom=762):
        if at > bottom:
            raise ValueError(f'Page {self.page} would overflow by {at-bottom:.1f} points')

    def start(self, title, group):
        self.label(X, 82, group.upper(), BOLD, 9.5, RUST)
        return self.text(119, title, SERIF, 27, 32)

    def make(self):
        for number, (key, title, fn, args) in enumerate(self.pages, 1):
            self.page = number
            self.c.bookmarkPage(key)
            self.c.addOutlineEntry(clean(title), key)
            if number > 1:
                self.label(X, 35, 'NSCLC  /  ATLAS', BOLD, 10, GREEN)
                self.label(W-X, 35, 'NON-SMALL CELL LUNG CANCER', BOLD, 9, GRAY, 'right')
                self.line(X, 47, W-X, 47)
                self.line(X, 778, W-X, 778)
                self.label(X, 800, 'Contents', BOLD, 9, GREEN)
                self.jump('contents', X-2, 785, 50, 20)
                self.label(X+72, 800, '28 December 2026   /   Educational use', BODY, 9, GRAY)
                self.label(W-X, 800, f'{number:02d}   /   {len(self.pages)}', BOLD, 9, GRAY, 'right')
            fn(*args)
            self.c.showPage()
        self.c.save()
        return self.stream.getvalue()

    def cover(self):
        self.rect(0, 0, W, H, PAPER)
        self.label(X, 54, 'THORACIC ONCOLOGY     /     FIELD GUIDE', BOLD, 11, GREEN)
        self.line(X, 70, W-X, 70)
        self.label(X, 145, 'Non-small cell', SERIF, 57)
        self.label(X, 205, 'lung cancer', SERIF, 57)
        self.text(244, 'From the site of a biopsy to the population in a clinical trial', BODY, 15, 20, GRAY)
        self.lungs()
        self.rect(0, 666, W, 162, DARK)
        self.label(X, 703, '32 CHAPTERS     /     10 EXERCISES     /     SOURCE DIRECTORY', BOLD, 10, GOLD)
        self.label(X, 745, 'Start with a question. Check who was measured.', SERIF, 21, WHITE)
        self.label(X, 791, '28 December 2026    ·    Educational use only', BODY, 11, WHITE)
        self.jump('contents', 0, 666, W, 162)

    def lungs(self):
        c = self.c
        c.saveState()
        c.translate(51, H-265)
        c.scale(.94, -.94)
        c.setLineCap(1)
        def path(points):
            p = c.beginPath()
            p.moveTo(*points[0])
            for part in points[1:]:
                p.curveTo(*part)
            return p
        c.setFillColor(HexColor('#ABD3C4'))
        c.setStrokeColor(HexColor(GREEN))
        c.setLineWidth(1.5)
        for pts in contours():
            c.drawPath(path(pts), fill=1, stroke=1)
        trunks, branches = airways()
        for pts, mirror in zip(contours(), [False, True]):
            c.saveState()
            c.clipPath(path(pts), stroke=0)
            if mirror:
                c.translate(540, 0)
                c.scale(-1, 1)
            for points, width in branches:
                c.setLineWidth(max(width, .36))
                c.drawPath(path(points))
            c.restoreState()
        c.setStrokeColor(HexColor(DARK))
        c.setLineWidth(27)
        c.line(270, 24, 270, 130)
        c.setStrokeColor(HexColor(LIGHT))
        c.setLineWidth(20)
        c.line(270, 24, 270, 130)
        c.setLineWidth(1.5)
        c.setStrokeColor(HexColor(GREEN))
        for y in range(25, 122, 10):
            c.line(259, y, 281, y)
        for color, ratio in [(DARK, 1), (LIGHT, .53)]:
            c.setStrokeColor(HexColor(color))
            for pts, w in trunks:
                c.setLineWidth(w*ratio)
                c.drawPath(path(pts))
        c.setStrokeColor(HexColor(RUST))
        c.setFillColor(HexColor(PEACH))
        c.setLineWidth(1.5)
        c.circle(121, 157, 19, fill=1)
        c.setFillColor(HexColor('#DA693A'))
        c.circle(121, 157, 12, fill=1)
        c.restoreState()

    def contents(self):
        self.start('Read by question', 'Navigation')
        self.text(157, 'Choose a route below. Blue-green page links and bracketed reference numbers work inside this guide. Original papers and registry records require an internet connection.', size=12, leading=17)
        entries = [
            ('index0','Chapters 01–16','From lung structure to molecular drivers'),
            ('index1','Chapters 17–32','From tumor ecology to trial interpretation'),
            ('flow','Worked figures','Sample loss, tumor series, kinase contacts, relapse and censoring'),
            ('measures','Study reports','Definitions, populations, comparators, outcomes and uncertainty'),
            ('burden0','Treatment burden','Who contributed to surgery, safety and questionnaire results?'),
            ('actions0','Dated US actions','What did the regulator consider on that date?'),
            ('targets0','Molecular targets','Which assay and alteration does a claim require?'),
            ('exercises0','Python and R exercises','Reproduce the calculations in the separate exercise download'),
            ('sources0','Evidence directory','Find a study and follow the link to its source')]
        for i, (key, title, desc) in enumerate(entries):
            y = 216+i*49
            self.line(X, y, W-X, y)
            self.label(X, y+20, title, BOLD, 12, GREEN)
            self.label(X, y+36, desc, BODY, 10, GRAY)
            self.label(W-X, y+24, str(self.positions[key]), SERIF, 16, GREEN, 'right')
            self.jump(key, X, y, L, 48)
        self.rect(X, 679, L, 80, LIGHT, 8)
        self.text(700, 'Scope and limits', BOLD, 11, 15, GREEN, X+14)
        self.text(719, 'Selected reports reviewed on 28 December 2026. Cases and individual profiles are fictional. This guide does not provide clinical recommendations or a complete current list of treatments. Compare findings only within their stated populations.', BODY, 10.5, 14, INK, X+14, L-28)

    def chapter_index(self, group):
        self.start('Chapters '+group[0]['id']+' to '+group[-1]['id'], 'Course directory')
        for i, ch in enumerate(group):
            y=144+i*37.5
            self.line(X,y,W-X,y)
            self.label(X,y+24,ch['id'],BOLD,10,RUST)
            self.label(X+32,y+24,ch['title'],BODY,12,INK)
            self.label(W-X,y+24,str(self.positions['ch'+ch['id']]),BOLD,11,GREEN,'right')
            self.jump('ch'+ch['id'],X,y,L,36)

    def chapter(self, ch):
        n = int(ch['id'])
        group = SECTIONS[sum(n > i for i in (8,17,20,27))]
        y = self.start(ch['title'], f"Chapter {n:02d}   /   {group}")
        y = self.text(y, ch['lead'], SERIF, 15, 19, GREEN)+7
        for k in ('body','detail'):
            y = self.text(y, ch[k], size=11.3, leading=15.4)+8
        self.rect(X,y-4,L,1,LINE)
        y += 16
        for label,k in [('Consider','prompt'), ('Interpret','interpretation'), ('Limit','limit')]:
            self.label(X,y,label,BOLD,10.5,RUST if k=='limit' else GREEN)
            y = self.text(y, ch[k], BODY, 10.8, 14.5, INK, X+69,L-69)+7
        self.cites(ch['sources'],y)
        y += 23
        self.check(y,565)
        y = max(y,508)
        self.rect(X,y,L,764-y,LIGHT,10)
        self.label(X+15,y+24,'CHECK YOUR REASONING',BOLD,9.5,GREEN)
        y += 48
        for q in [r for r in self.d['questions'] if r['chapter']==ch['id']]:
            y=self.text(y,q['prompt'],BOLD,10.5,13.3,INK,X+15,L-30)
            y=self.text(y+2,q['right']+'. '+q['why'],BODY,10.2,13.1,INK,X+15,L-30)
            self.cites(q['sources'],y+1,X+15)
            y+=23
        self.check(y-20,758)

    def flow(self):
        self.start('The RNA sequencing denominator','Figure 01   /   Reported counts')
        y=self.text(154,'Which samples could yield an additional finding after a DNA panel detected no driver?',SERIF,15,19,GREEN)
        n={r['id']:r['count'] for r in self.d['flow']}
        for i,row in enumerate(self.d['flow']):
            y=213+62*i
            self.label(X,y,row['label'],BOLD,11.5)
            self.label(W-X,y,f"{row['count']:,}",BOLD,12,GREEN,'right')
            self.rect(X,y+7,L,5,LIGHT)
            self.rect(X,y+7,L*row['count']/n['initial'],5,RUST if i>=3 else GREEN)
            self.text(y+27,row['meaning'],BODY,10,13,GRAY)
        for i,k in enumerate(('attempted','successful')):
            x=X+i*269
            self.rect(x,598,257,97,DARK,8)
            self.label(x+14,623,'All attempts' if not i else 'Successful tests',BOLD,10,WHITE)
            self.label(x+14,668,f"{n['positive']} / {n[k]}    {100*n['positive']/n[k]:.1f}%",SERIF,23,GOLD)
        self.text(721,'Both fractions use the same 36 findings. The 22 coverage failures remain in the first denominator. Neither fraction estimates sensitivity without a reference for true positives.',size=11,leading=14)
        self.cites('rna',761)

    def landscape(self):
        self.start('Two definitions of a mutation','Figure 02   /   Lung adenocarcinoma')
        self.text(153,'The Cancer Genome Atlas reported a broader mutation set and a narrower set of cancer-associated mutations in the same 230 resected tumors.',size=12,leading=17)
        data=self.d['landscape']
        for i, name in enumerate(('KRAS','EGFR','BRAF')):
            a,b=[v for v in data if v['feature']==name]
            y=221+i*120
            self.label(X,y,name,BOLD,13)
            for j,(v,label,color) in enumerate([(b['reported_percent'],'Broader set',GREEN),(100*a['positive']/a['cohort_size'],'Driver set',RUST)]):
                yy=y+30+j*30
                self.label(X,yy,label,BODY,10,GRAY)
                self.rect(X+88,yy-9,310,10,LIGHT)
                self.rect(X+88,yy-9,310*v/40,10,color)
                s=str(v)+'%' if j==0 else f"{a['positive']}/230  ({v:.1f}%)"
                self.label(W-X,yy,s,BOLD,10.5,color,'right')
        self.text(565,'Scale from 0% to 40%. Broader percentages are rounded as reported. The driver percentages are calculated from exact counts. Neither should be combined with the other.',BODY,10.5,14,GRAY)
        self.rect(X,630,L,100,LIGHT,8)
        self.label(X+14,654,'Why there is no squamous overlay',BOLD,12,GREEN)
        self.text(678,'The squamous series includes 178 tumors. Some published summaries combine several genes and types of alteration. A pathway union belongs in a separate view from an individual gene count. Use landscape.csv to inspect the definitions.',BODY,11,15,INK,X+14,L-28)
        self.cites('luad lusc',754)

    def structure(self):
        self.start('What can a structure tell us?','Figure 03   /   EGFR kinase domain')
        self.text(157,'The same inhibitor appears in three experimental structures. Compare the nearest modeled heavy atoms at two positions in chain A.',size=12,leading=17)
        self.rect(X,200,L,268,DARK,10)
        coords=self.coords['2ITZ']
        def pos(pt):
            _,x,y,z=pt
            return x*cos(.5)-z*sin(.5),y*cos(-.2)-(x*sin(.5)+z*cos(.5))*sin(-.2)
        trace=coords['trace']
        xs,ys=zip(*map(pos,trace))
        scale=min(275/(max(xs)-min(xs)),226/(max(ys)-min(ys)))
        def project(a):
            x,y=pos(a)
            return X+158+scale*(x-(max(xs)+min(xs))/2),334-scale*(y-(max(ys)+min(ys))/2)
        for a,b in zip(trace,trace[1:]):
            if b[0]==a[0]+1:
                self.line(*project(a),*project(b),'#8BC9BA',1.2)
        for i,j in coords['bonds']:
            self.line(*project(coords['ligand'][i]),*project(coords['ligand'][j]),GOLD,1.6)
        for a in coords['side']['858']:
            x,y=project(a)
            self.rect(x-1.5,y-1.5,3,3,'#FFF58A')
        for i,(text,color) in enumerate([('2ITZ  /  L858R',WHITE),('Alpha carbon trace','#A9E2CE'),('Gefitinib',GOLD),('Arginine 858','#FFF58A')]):
            self.label(X+325,273+i*32,text,BOLD,12,color)
        for j,t in enumerate(['Model','Variant','Resolution','Position 793','Position 858']):
            self.label(X+102*j,506,t,BOLD,10,GREEN)
        for i,m in enumerate(self.d['models']):
            row=[m['id'],m['variant'],f"{m['resolution']:.2f} Å"]
            for n in [793,858]:
                site=next(r for r in self.d['contacts'] if r['pdb']==m['id'] and r['residue']==n)
                row.append(f"{site['angstrom']:.2f} Å")
            self.line(X,517+i*30,W-X,517+i*30)
            for j,t in enumerate(row):
                self.label(X+102*j,536+i*30,t,BODY,11)
        self.text(643,'Each distance is the minimum over modeled non-hydrogen atom pairs between the residue and gefitinib. Gaps mark missing coordinates. The crystal structures represent engineered kinase domains. Geometric proximity alone cannot establish binding strength or clinical benefit.',BODY,11.5,16)
        self.text(727,'Coordinates from the worldwide Protein Data Bank, CC0 1.0. Original illustration.',BODY,10,14,GRAY)
        self.cites('tk 2ITY 2ITZ 2ITO cc',754)

    def post(self):
        self.start('A postoperative landmark','Figure 04   /   Circulating tumor DNA')
        self.text(158,'An eligible plasma sample came within 120 days after surgery and before adjuvant treatment or relapse. Of 131 people with postoperative samples, 108 met this definition.',size=12,leading=17)
        data={r['id']:r for r in self.d['landmark']}
        n=data['eligible']['numerator']
        a,b,c=[data[k]['numerator'] for k in ('detected','relapse','ppv')]
        rows=[['Plasma','Relapse','No relapse','Total'],['Detected',c,a-c,a],
              ['Undetected',b-c,n-a-b+c,n-a],['Total',b,n-b,n]]
        for i,row in enumerate(rows):
            y=230+i*54
            for j,v in enumerate(row):
                x=X+j*132
                self.rect(x,y,129,51,PEACH if i==j==1 else LIGHT if not i or not j else PAPER)
                self.label(x+12,y+31,v,BOLD if not i or not j else SERIF,11 if not i or not j else 17)
        for i,k in enumerate(('ppv','sensitivity')):
            row=data[k]
            y=494+i*84
            self.label(X,y,row['measure'],BOLD,12,GREEN)
            self.label(X,y+36,f"{c} / {row['denominator']}   =   {100*c/row['denominator']:.1f}%",SERIF,22)
        self.text(667,'These are derived conditional fractions. Both start from the same overlap. The study counted four incompletely resected cases detected during follow-up among the 51 relapses. An association with recurrence alone cannot establish the value of acting on a test.',size=11.5,leading=16)
        self.cites('mrd plasma',754)

    def curve(self):
        self.start('Risk sets and censoring','Figure 05   /   Synthetic exercise 8')
        self.text(158,'Follow six fictional participants. At each death, multiply survival by one minus the number of deaths divided by the number of people at risk just before that time.',size=12,leading=17)
        rows=[(int(r['a']),int(r['b'])) for r in self.d['observations'] if r['lab']=='8']
        pos=lambda t,p:(X+42+t*49,411-p*176)
        for p in [0,.5,1]:
            self.line(*pos(0,p),*pos(9,p))
            self.label(X,415-p*176,str(p),BODY,10,GRAY)
        surv,last=1,0
        for j,head in enumerate(['Day','At risk','Deaths','Censored','Survival']):
            self.label(X+j*104,480,head,BOLD,10,GREEN)
        for i,t in enumerate(sorted(set(t for t,_ in rows))):
            risk=sum(day>=t for day,_ in rows)
            d=rows.count((t,1))
            cens=rows.count((t,0))
            self.line(*pos(last,surv),*pos(t,surv),GREEN,2.5)
            new=surv*(1-d/risk)
            self.line(*pos(t,surv),*pos(t,new),GREEN,2.5)
            x,y=pos(t,new)
            if cens:
                self.line(x-5,y,x+5,y,RUST,2)
                self.line(x,y-5,x,y+5,RUST,2)
            self.label(x-2,433,str(t),BODY,10,GRAY)
            last,surv=t,new
            self.line(X,492+i*27,W-X,492+i*27)
            for j,cell in enumerate([t,risk,d,cens,f'{surv:.4f}']):
                self.label(X+j*104,509+i*27,cell,BODY,11)
        self.text(663,'Horizontal axis in days. Vertical axis shows the fraction surviving. A cross marks a censored observation. On day 2 both the death and the person censored that day count in the initial risk set. Two people remain at risk just before day 7.',size=11.5,leading=16)
        self.cites('km',754)

    def measures(self):
        self.start('How to read the measures', 'Clinical evidence   /   Before comparing reports')
        y=148
        for m in self.d['measures']:
            self.line(X,y,W-X,y)
            self.label(X,y+19,m['term'],BOLD,11.5,GREEN)
            self.cites(m['sources'],y+19,W-X-124)
            end=self.text(y+36,m['definition'],BODY,10.5,13.5)
            self.check(end-9,y+63)
            y+=65
        self.label(X,755,'Continue to the study reports',BOLD,11,GREEN)
        self.jump('trials0',X,740,L,22)

    def trials(self, group):
        self.start('Study reports','Clinical evidence   /   Read group A first   /   Select an NCT number for the registry')
        self.label(W-X,114,'Definitions',BOLD,10,GREEN,'right')
        self.jump('measures',W-X-70,98,70,24)
        for i,t in enumerate(group):
            y=147+i*313
            self.rect(X,y,L,33,LIGHT,6)
            self.label(X+10,y+22,t['study'],BOLD,13,GREEN)
            self.label(W-X-10,y+22,t['cutoff'],BOLD,10,GRAY,'right')
            y+=52
            x=X
            for key in t['registry'].split():
                study=next(r for r in self.d['registries'] if r['id']==key)
                end=self.label(x,y,key,BOLD,9.8,RUST)
                self.c.linkURL(study['url'],(x,H-y-3,end,H-y+11),relative=0,thickness=0)
                x=end+7
            self.label(x,y,' /    '+t['marker'],BOLD,9.8,RUST)
            y=self.text(y+17,t['eligibility'],size=10.3,leading=13)
            for head,body in [
                ('A',t['intervention']+f" (n = {t['n1']})"),
                ('B' if t['n2'] else 'Design',t['control']+(f" (n = {t['n2']})" if t['n2'] else '')),
                ('Measure',t['endpoint']+'. '+t['assessment']),
                ('Result',t['result']+'. '+t['uncertainty']),
                ('Context',t['followup']),
                ('Limit',t['interpretation'])]:
                self.label(X,y+4,head,BOLD,10,GREEN)
                y=self.text(y+4,body,BOLD if head=='Result' else BODY,10.3,13,INK,X+56,L-56)
            self.cites(t['sources'],y+6)
            self.check(y+6,446+i*313)

    def burden(self, group):
        self.start('Beyond the primary endpoint','Surgery, adverse events and patient experience')
        for i,r in enumerate(group):
            t=next(t for t in self.d['trials'] if t['id']==r['trial'])
            y=151+i*200
            context = 'Companion analysis' if r['id']=='knq' else 'Linked report cutoff '+t['cutoff']
            self.label(X,y,t['study']+'   /   '+context,BOLD,10,RUST)
            y=self.text(y+25,r['measure'],SERIF,16,20)
            y=self.text(y+2,r['population'],size=10.5,leading=14)
            y=self.text(y+4,r['value'],BOLD,11,14,GREEN)
            y=self.text(y+4,r['interpretation'],size=10.5,leading=14)
            self.cites(r['sources'],y+2)
            self.check(y+2,333+i*200)
            self.line(X,339+i*200,W-X,339+i*200)

    def actions(self, group):
        self.start('Dated US decisions','Historical actions   /   Selected lung indications only')
        for i,r in enumerate(group):
            y=151+i*183
            self.label(X,y,r['date']+'   /   '+r['category'],BOLD,10,RUST)
            y=self.text(y+24,r['drug'],SERIF,15,18)
            y=self.text(y+3,r['scope'],size=10.5,leading=14)
            y=self.text(y+4,r['detail'],BODY,10.5,14,GRAY)
            self.cites(r['sources'],y+2)
            self.check(y+2,315+i*183)
            self.line(X,323+i*183,W-X,323+i*183)
        self.text(720,'Check the current label and later FDA actions before relying on an indication. A dated notice cannot establish the status of an accelerated approval today.',BOLD,10.5,14,GREEN)

    def targets(self, group):
        self.start('Molecular targets','Reference   /   What the assay measures')
        for i,r in enumerate(group):
            y=145+i*155
            self.line(X,y,W-X,y)
            self.label(X,y+24,r['name'],SERIF,16,GREEN)
            self.label(W-X,y+24,'Chapter '+r['chapter'],BOLD,10,RUST,'right')
            self.jump('ch'+r['chapter'],W-X-80,y+6,80,25)
            y=self.text(y+43,r['role'],BODY,10.6,13)
            for label,key in [('Test','test'),('Setting','context'),('Limit','limit')]:
                self.label(X,y+3,label,BOLD,10,GRAY)
                v=r[key]+(' · '+r['evidence'] if key=='context' else '')
                y=self.text(y+3,v,BODY,10.4,13,INK,X+51,L-51)
            self.cites(r['sources'],y+4)
            self.check(y+4,291+i*155)

    def exercises(self, group):
        self.start('Reproduce a calculation','Companion exercises   /   Python and R')
        for i,r in enumerate(group):
            y=144+i*306
            self.rect(X,y,L,33,LIGHT,6)
            self.label(X+12,y+22,r['id']+'   /   '+r['title'],BOLD,12,GREEN)
            self.label(X,y+55,r['input'],BOLD,10,RUST)
            y+=78
            for label,key in [('Try','task'),('Check','answer'),('Limit','caveat')]:
                self.label(X,y,label,BOLD,10,GRAY)
                y=self.text(y,r[key],BODY,11,15,INK,X+53,L-53)+8
            self.cites(r['sources'],y)
            self.check(y,430+i*306)
        self.label(X,759,'Run solve.py or solve.R in the extracted examples folder. See README.md for definitions.',BODY,10,GRAY)

    def directory(self, group):
        self.start('Evidence directory','References   /   Select a title to open the original')
        for i,s in enumerate(group):
            y=137+i*104
            n=self.sources[s['id']]
            self.c.bookmarkHorizontalAbsolute('ref'+str(n),H-y+14)
            self.line(X,y,W-X,y)
            self.label(X,y+20,f'[{n}]',BOLD,11,RUST)
            pos=self.text(y+19,s['title'],BOLD,10.3,12.8,GREEN,X+37,L-37)
            self.c.linkURL(s['url'],(X+37,H-pos+5,W-X,H-y-5),relative=0,thickness=0)
            by=s['author']+(' · '+s['venue'] if s['author']!=s['venue'] else '')
            pos=self.text(pos+1,by+' · '+s['year'],BODY,9.7,12,INK,X+37,L-37)
            pos=self.text(pos+1,s['locator'],BODY,9.4,11.5,GRAY,X+37,L-37)
            self.check(pos-9,y+100)


def guide(data, coords, observations):
    fonts()
    return Guide(dict(data, observations=observations), coords).make()
