"""Create the printable, cross-linked SGC reference guide from the reader tables."""
from io import BytesIO
from pathlib import Path
from xml.etree import ElementTree

from reportlab.graphics.svgpath import SvgPath
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

from illustration import plate

W, H, X = 612, 792, 46
L = W - 2 * X
INK, GREEN, RUST, GRAY = '#163c36', '#076958', '#a33c23', '#3c5853'
PAPER, PALE, WARM, LINE = '#fcfbf6', '#edf4eb', '#faeee6', '#cadbd0'
BODY, BOLD, SERIF, ITALIC = 'SGCBody', 'SGCBold', 'SGCTitle', 'SGCItalic'


def fonts():
    mac = Path('/System/Library/Fonts/Supplemental')
    linux = Path('/usr/share/fonts/truetype/liberation2')
    for key, name, alt in [(BODY, 'Arial', 'LiberationSans-Regular'),
                           (BOLD, 'Arial Bold', 'LiberationSans-Bold'),
                           (SERIF, 'Georgia', 'LiberationSerif-Regular'),
                           (ITALIC, 'Georgia Italic', 'LiberationSerif-Italic')]:
        path = mac / (name + '.ttf')
        if not path.exists():
            path = linux / (alt + '.ttf')
        pdfmetrics.registerFont(TTFont(key, str(path)))


def anatomy(canvas, x, top, width):
    """Render the reader's original paths as print vectors with flat paper fills."""
    root = ElementTree.fromstring(plate())
    profile = root.find(".//*[@id='profile']").get('d')
    fills = {'url(#skin)': '#f7eddc', 'url(#jaw)': '#fff9ed',
             'url(#hatch)': '#e2dac6', 'url(#speck)': 'none', 'white': '#ffffff'}

    def shape(d):
        path = canvas.beginPath()
        drawing = SvgPath(d)
        it = iter(drawing.points)
        for op in drawing.operators:
            n = (2, 2, 6, 0)[op]
            (path.moveTo, path.lineTo, path.curveTo, path.close)[op](*(next(it) for _ in range(n)))
        return path

    def draw(node, attrs):
        tag = node.tag.split('}')[-1]
        if tag in ('title', 'desc', 'defs', 'rect'):
            return
        canvas.saveState()
        attrs = {**attrs, **node.attrib}
        if node.get('clip-path'):
            canvas.clipPath(shape(profile), stroke=0, fill=0)
        fill = fills.get(attrs.get('fill'), attrs.get('fill', 'none'))
        stroke = fills.get(attrs.get('stroke'), attrs.get('stroke', 'none'))
        opacity = float(attrs.get('opacity', 1))
        if fill != 'none':
            canvas.setFillColor(HexColor(fill), alpha=opacity)
        if stroke != 'none':
            canvas.setStrokeColor(HexColor(stroke), alpha=opacity)
            canvas.setLineWidth(float(attrs.get('stroke-width', 1)))
        flags = dict(fill=int(fill != 'none'), stroke=int(stroke != 'none'))
        if tag in ('path', 'use'):
            canvas.drawPath(shape(profile if tag == 'use' else attrs['d']), **flags)
        elif tag in ('circle', 'ellipse'):
            cx, cy = float(attrs['cx']), float(attrs['cy'])
            rx = float(attrs.get('rx', attrs.get('r')))
            ry = float(attrs.get('ry', attrs.get('r')))
            canvas.ellipse(cx-rx, cy-ry, cx+rx, cy+ry, **flags)
        elif tag == 'text':
            canvas.translate(float(attrs['x']), float(attrs['y']))
            canvas.scale(1, -1)
            canvas.setFont(BOLD, 18)
            canvas.drawString(0, 0, node.text)
        else:
            for child in node:
                draw(child, attrs)
        canvas.restoreState()

    canvas.saveState()
    canvas.translate(x, H-top)
    canvas.scale(width/640, -width/640)
    canvas.setLineCap(1)
    canvas.setLineJoin(1)
    draw(root, {})
    canvas.restoreState()


def tissue(canvas, cx, y, emc):
    """Draw an original cross-section of an ordered or crowded duct."""
    canvas.saveState()
    canvas.translate(cx, H-y)
    canvas.setFillColor(HexColor('#fffef5'))
    canvas.setStrokeColor(HexColor('#90677a'))
    canvas.circle(0, 0, 68, fill=1)
    layers = ([(19, 52, 13, '#faf3dc'), (14, 31, 10, '#efb8b3')] if emc else
              [(15, 52, 16, '#e9a29b'), (9, 27, 13, '#eeaaa0'), (6, 8, 5, '#c98174')])
    for n, radius, size, color in layers:
        for i in range(n):
            canvas.saveState()
            canvas.rotate(i*360/n)
            canvas.translate(radius, 0)
            canvas.setFillColor(HexColor(color))
            canvas.setLineWidth(.65)
            canvas.ellipse(-size, -.75*size, size, .75*size, fill=1)
            canvas.setFillColor(HexColor('#66465f'))
            canvas.ellipse(-.35*size, -.31*size, .5*size, .31*size, fill=1, stroke=0)
            canvas.restoreState()
    canvas.restoreState()


class Guide:
    def __init__(self, data):
        self.data = data
        self.out = BytesIO()
        self.c = Canvas(self.out, pagesize=(W, H), invariant=1, pageCompression=1)
        self.c.setTitle('Salivary gland cancer atlas | Reference guide')
        self.c.setAuthor('SGC Atlas')
        self.c.setSubject('Salivary gland cancers and HRAS-mutant disease, reviewed 28 December 2026')
        self.refs = {r['id']: i for i, r in enumerate(data['sources'], 1)}
        self.n = 0

    def box(self, x, top, width, height, color, radius=0):
        self.c.setFillColor(HexColor(color))
        self.c.roundRect(x, H-top-height, width, height, radius, fill=1, stroke=0)

    def line(self, top, x=X, width=L):
        self.box(x, top, width, .75, LINE)

    def text(self, x, top, value, size=11, font=BODY, color=INK, target=None):
        value = str(value).replace('*', '')
        width = pdfmetrics.stringWidth(value, font, size)
        if x+width > W-X+1:
            raise ValueError(f'Wide line on {self.n} at {x+width:.2f} pt: {value}')
        self.c.setFillColor(HexColor(color))
        self.c.setFont(font, size)
        self.c.drawString(x, H-top-size, value)
        if target:
            bounds = x, H-top-size-3, x+width, H-top+1
            if target.startswith('https://'):
                self.c.linkURL(target, bounds, relative=0, thickness=0)
            else:
                self.c.linkRect('', target, bounds, relative=0, thickness=0)
        return x+width

    def para(self, top, value, size=11.5, font=BODY, color=INK, x=X, width=L, spacing=1.36,
             target=None):
        for line in simpleSplit(value.replace('*', ''), font, size, width):
            self.text(x, top, line, size, font, color, target)
            top += size*spacing
        return top

    def cites(self, top, ids, x=X):
        x = self.text(x, top, 'SOURCES', 8.8, BOLD, GRAY)+9
        for key in dict.fromkeys(ids.split()):
            x = self.text(x, top-1, f'[{self.refs[key]}]', 10, BOLD, GREEN, 'ref-'+key)+7
        return top+14

    def page(self, key, label, title='', lead=''):
        if self.n:
            self.c.showPage()
        self.n += 1
        self.c.bookmarkPage(key)
        self.c.addOutlineEntry((title or label).replace('*', ''), key)
        self.box(0, 0, W, H, PAPER)
        if self.n == 1:
            return
        self.text(X, 22, 'SGC  /  ATLAS', 9.5, BOLD, GREEN, 'cover')
        self.text(X+102, 22, label.upper(), 9, BOLD, GRAY)
        self.text(W-X-68, 22, '28 DEC 2026', 9, BOLD, GRAY)
        self.line(43)
        self.line(742)
        self.text(X, 754, 'Contents', 9.5, BOLD, GREEN, 'contents')
        self.text(X+67, 754, 'Tools', 9.5, BOLD, GREEN, 'tools')
        self.text(X+115, 754, 'Glossary', 9.5, BOLD, GREEN, 'glossary')
        self.text(X+180, 754, 'Sources', 9.5, BOLD, GREEN, 'bibliography')
        self.text(X+256, 754, 'Research education only', 9.5, BODY, GRAY)
        self.text(W-X-23, 751, f'{self.n:02}', 12, SERIF, INK)
        y = self.para(60, title, 26, SERIF, INK, spacing=1.13)+10
        if lead:
            y = self.para(y, lead, 12.6, BODY, GRAY)+13
        return y

    def check(self, bottom):
        if bottom > 737:
            raise ValueError(f'Page {self.n} ends too low at {bottom:.1f}')

    def panel(self, y, label, value, color=PALE, size=11.1):
        h = 38 + len(simpleSplit(value.replace('*', ''), BODY, size, L-32))*size*1.34
        self.box(X, y, L, h, color, 8)
        self.text(X+16, y+10, label.upper(), 9, BOLD, RUST if color == WARM else GREEN)
        self.para(y+25, value, size, BODY, INK, X+16, L-32, 1.34)
        return y+h

    def cover(self):
        self.page('cover', 'Salivary gland cancer atlas')
        self.box(X, 47, 28, 2.2, RUST)
        self.text(X+39, 42, 'HEAD AND NECK ONCOLOGY', 10, BOLD, GREEN)
        self.text(X+387, 42, 'REFERENCE GUIDE', 10, BOLD, GREEN)
        self.text(X, 79, 'Salivary gland', 52, SERIF)
        self.text(X, 133, 'cancer atlas', 52, ITALIC, GREEN)
        self.para(213, 'From the site of a tumor to its tissue pattern and molecular evidence, with a dedicated section on HRAS-mutant disease.', 14, BODY, GRAY, width=L-28)
        anatomy(self.c, X+10, 258, L-20)
        self.text(X, 637, 'FIG. 01', 9, BOLD, RUST)
        self.text(X+52, 634, 'Major salivary glands and selected minor glands. Original schematic.', 10.6, BODY, GRAY)
        self.cites(655, 'site image anat', X+52)
        self.line(685)
        self.text(X, 703, 'Read the chapters', 13, BOLD, GREEN, 'contents')
        self.text(X+175, 703, 'HRAS focus', 13, BOLD, GREEN, 'H01')
        self.text(X+314, 703, 'Cases and exercises', 13, BOLD, GREEN, 'tools')
        self.text(X, 744, 'Selected evidence reviewed 28 December 2026     /     For research education only', 10, BODY, GRAY)

    def contents(self):
        self.page('contents', 'Reading guide', 'Chapters',
                  'Choose a title or use the PDF bookmarks. Each chapter ends with worked answers. Numbered citations link to the sources.')
        for i, r in enumerate(self.data['chapters']):
            col, row = divmod(i, 16)
            left, top = X+col*268, 141+row*35.8
            if i >= 24:
                self.box(left-5, top-2, 253, 35.8, PALE)
            self.line(top-2, left, 248)
            self.text(left, top+4, r['id'], 10.2, BOLD, RUST if i >= 24 else GREEN, r['id'])
            self.para(top+3, r['title'], 11.2, BODY, INK, left+32, 213, 1.18, r['id'])
        self.text(X, 718, 'G   General disease', 9, BOLD, GREEN)
        self.text(X+268, 718, 'H   HRAS-mutant disease', 9, BOLD, RUST)

    def tools(self):
        y = self.page('tools', 'Using this guide', 'Find a question',
                      'Start with an observation. Keep its source, unit and limitations alongside each conclusion.')
        items = [
            ('tissue', 'One allele, two patterns', 'Compare the ductal structures of two fictional tumors.'),
            ('profiles', 'Tumor profiles', 'Check a differential diagnosis, a molecular clue or a caveat.'),
            ('assays', 'Testing methods', 'Separate staining, hybridization and sequencing evidence.'),
            ('cases', 'Case walkthroughs', 'Work through short reports and identify the inference to withhold.'),
            ('reports', 'Study summaries', 'Inspect eligibility, outcome definitions, safety and follow-up.'),
            ('timeline', 'HRAS evidence timeline', 'Distinguish a clinical series, a poster and a development plan.'),
            ('actions', 'Dated US decisions', 'Read biomarker and population restrictions with the source label.'),
            ('exercises', 'Worked exercises', 'Reproduce the calculations with the companion Python and R scripts.'),
            ('glossary', 'Glossary', 'Look up the language of pathology, assays and study outcomes.'),
            ('bibliography', 'Sources', 'Follow a publication title to the original item when online.')]
        for key, name, desc in items:
            self.line(y)
            self.text(X, y+10, name, 13, BOLD, GREEN, key)
            self.text(X, y+29, desc, 11, BODY, GRAY)
            y += 51
        y = self.panel(y+8, 'Scope', 'An adult-focused review of primary epithelial salivary cancers. It includes selected mixed studies and simulated teaching cases. It cannot diagnose a tumor, stage a person or recommend treatment.', WARM)
        self.check(y)

    def tissue_page(self):
        self.page('tissue', 'Fictional reports', 'One HRAS variant, two patterns',
                  'Both reports say p.Q61R. Read the architecture and cellular appearance before interpreting the gene finding.')
        for i, (name, title, observation, interpretation, key) in enumerate([
            ('Report A', 'Two cell layers', 'The inner cells form a small duct. The outer cells look clear and stain for p63.',
             'The biphasic pattern supports epithelial–myoepithelial carcinoma (EMC). A stain for one alteration cannot detect every HRAS allele.', 'H02'),
            ('Report B', 'A crowded duct', 'Large cells show pink granular cytoplasm and prominent nuclei. Androgen receptor staining is strong.',
             'Apocrine features support salivary duct carcinoma (SDC). A concurrent PIK3CA alteration would raise a co-occurrence question.', 'H03')
        ]):
            x = X+i*268
            self.box(x, 155, 250, 178, PALE, 8)
            tissue(self.c, x+125, 243, i == 0)
            self.text(x, 355, name.upper(), 9.3, BOLD, RUST)
            self.text(x, 375, title, 19.5, SERIF, INK)
            top = self.para(409, observation, 11.7, BODY, GRAY, x, 246)
            self.para(top+13, interpretation, 11.7, BODY, INK, x, 246)
            self.text(x, 585, 'Read '+key, 11, BOLD, GREEN, key)
        self.line(619)
        self.para(638, 'Original schematics. Purple marks nuclei. The white center represents a lumen. The illustrations emphasize architecture and cannot substitute for histopathology.', 11.3, BODY, GRAY)
        self.cites(700, 'who emc urano sdc origin')

    def chapter(self, r):
        key = r['id']
        y = self.page(key, key + ('   /   HRAS focus' if key.startswith('H') else '   /   General disease'),
                      r['title'], r['lead'])
        for field in ('body', 'detail'):
            y = self.para(y, r[field], 11.65)+10
        y = self.panel(y+2, 'Worked interpretation', r['example'])+8
        y = self.panel(y, 'Keep in mind', r['caution'], WARM)+20
        self.text(X, y, 'CHECK YOUR UNDERSTANDING', 9.3, BOLD, GREEN)
        y += 19
        for n, q in enumerate([q for q in self.data['questions'] if q['chapter'] == key], 1):
            self.text(X, y, f'{n:02}', 11.4, BOLD, RUST)
            y = self.para(y, q['ask'], 11.4, BOLD, INK, X+28, L-28, 1.27)+3
            solution = q[q['answer']].rstrip('.')
            y = self.para(y, solution+'. '+q['explain'], 10.85, BODY, GRAY, X+28, L-28, 1.29)+11
        self.check(y+75)
        section, _, item = r['next'].partition('/')
        other = {'glands': ('cover', 'Gland map'), 'types': ('profiles', 'Tumor profiles'),
                 'glossary': ('glossary', 'Glossary'), 'studies': ('reports', 'Study reports'),
                 'hras': ('tissue', 'Paired tissue reports') if item in ('emc', 'sdc') else
                         ('timeline', 'HRAS evidence timeline')}
        if section == 'cases':
            target = 'case-'+item
            name = next(c['name'] for c in self.data['cases'] if c['id'] == item)
        elif section in ('chapter', 'labs'):
            target = item
            name = item+'   '+r['link']
        else:
            target, name = other[section]
        self.text(X, 654, 'EXPLORE NEXT', 9.2, BOLD, RUST)
        self.text(X+95, 651, name, 11.7, BOLD, GREEN, target)
        self.line(695)
        self.cites(710, r['sources'])

    def profiles(self):
        profiles = self.data['histology']
        for i in range(0, len(profiles), 3):
            part = profiles[i:i+3]
            y = self.page('profiles' if i == 0 else f'profiles-{i}', 'Diagnostic reference',
                          'Tumor profiles  /  '+str(i//3+1))
            for r in part:
                self.text(X, y+4, r['short'], 10, BOLD, RUST)
                y = self.para(y, r['name'], 16, SERIF, INK, X+55, L-55, 1.15)+4
                line = r['sites'].rstrip('.')+'. '+r['pattern']+' '+r['context']
                y = self.para(y, line, 10.9, BODY, INK, spacing=1.28)+5
                y = self.para(y, r['tests']+' '+r['caveat']+' '+r['course'], 10.9, BODY, GRAY, spacing=1.28)+7
                self.cites(y, r['sources'])
                self.text(W-X-65, y-1, 'Read '+r['chapter'], 10, BOLD, GREEN, r['chapter'])
                self.line(y+24)
                y += 40
            if i+3 >= len(profiles):
                self.c.bookmarkPage('assays')
                y = self.para(y, 'Testing methods', 20, SERIF)+6
                for row in self.data['assays']:
                    self.text(X, y, row['name'], 11.3, BOLD, GREEN)
                    self.cites(y, row['sources'], X+305)
                    y = self.para(y+17, row['observation']+'. '+row['limit'], 10.9, BODY, GRAY)+12
            self.check(y-10)

    def case(self, r, number):
        key = 'case-'+r['id']
        y = self.page(key, f"Case {number}   /   {r['origin']}", r['name'], r['lead'])
        if number == 1:
            self.c.bookmarkPage('cases')
        for step in [s for s in self.data['steps'] if s['caseId'] == r['id']]:
            self.line(y)
            self.text(X, y+11, f"{step['step']:02}", 11.2, BOLD, RUST)
            self.text(X+28, y+7, step['title'], 15.3, SERIF)
            self.cites(y+11, step['sources'], X+295)
            y = self.para(y+31, step['story'], 11.4, BODY, GRAY, X+28, L-28, 1.3)+6
            y = self.para(y, step['ask'], 11.2, BOLD, INK, X+28, L-28, 1.3)+3
            solution = step[step['answer']].rstrip('.')+'. '+step['explain']
            y = self.para(y, solution, 11.1, BODY, INK, X+28, L-28, 1.3)+14
        y = self.panel(y+1, 'Conclusion and limit', r['takeaway']+' '+r['limit'])+11
        ref = next(c for c in self.data['chapters'] if c['id'] == r['chapter'])
        y = self.para(y, ref['id']+'    '+ref['title'], 11.5, BOLD, GREEN, target=ref['id'])
        self.check(y)

    def reports(self):
        records = self.data['studies']
        for i in range(0, len(records), 2):
            y = self.page('reports' if not i else 'reports-'+str(i), 'Clinical evidence',
                          'Study reports  /  '+str(1+i//2),
                          'Read each report independently. Populations, study designs and endpoints differ. No relative treatment effect can be estimated across these reports.')
            for r in records[i:i+2]:
                self.line(y)
                y = self.para(y+10, r['name'], 16.6, SERIF)+3
                y = self.para(y, r['registry'], 9.8, BOLD, GREEN)+7
                for title, value in [('Study', r['design']+' '+r['population']),
                                     ('Selection', r['selection']), ('Endpoint', r['assessment']),
                                     ('Result', r['result']), ('Safety', r['safety']),
                                     ('Time', r['time']), ('Limit', r['limit'])]:
                    self.text(X, y, title, 10.4, BOLD, RUST if title == 'Limit' else INK)
                    y = self.para(y, value, 10.55, BODY, GRAY, X+62, L-62, 1.22)+3.2
                y = self.cites(y+3, r['sources'])+9
            self.check(y-8)

    def timeline(self):
        y = self.page('timeline', 'Evidence history', 'Four different kinds of evidence',
                      'Keep the disease, date and evidence type visible. The timeline includes a different disease for context only.')
        for r in self.data['evidence']:
            self.box(X+5, y, 1, 123, LINE)
            self.box(X, y, 11, 11, RUST if r['id'] == 'plan' else GREEN, 5.5)
            self.text(X+27, y-2, r['date']+'    /    '+r['kind'].upper(), 9.6, BOLD, GREEN)
            self.text(X+27, y+15, r['name'], 16.5, SERIF)
            y = self.para(y+42, r['detail']+' '+r['limit'], 11.1, BODY, GRAY, X+27, L-27)+7
            y = self.cites(y, r['sources'], X+27)+22
        self.check(y)
        y = self.page('actions', 'Regulatory history', 'Dated US decisions',
                      'These examples concern tumor-agnostic indications in defined populations. They are historical summaries. Consult current official product information for full safety and indication details.')
        for r in self.data['actions']:
            self.line(y)
            self.text(X, y+14, r['date']+'    /    '+r['type'].upper(), 9.9, BOLD, GREEN)
            y = self.para(y+33, r['drug'], 18.5, SERIF)+6
            y = self.para(y, r['target'], 12.1, BOLD, INK)+5
            y = self.para(y, r['population']+' '+r['limit'], 11.6, BODY, GRAY)+10
            y = self.cites(y, r['sources'])+20
        self.check(self.panel(y, 'Evidence boundary', 'Keep regulatory decisions separate from activity reported in a single-arm cohort or a forecast of a future study. These examples do not establish an HRAS-directed indication.', WARM))

    def exercises(self):
        c = {r['id']: r['value'] for r in self.data['cohorts']}
        work = {
            'X01': f"Divide {c['mec']} first by {c['all']:,} and then by {c['malignant']:,}. Multiply each result by 100. The study’s whole-percent figure uses the malignant series.",
            'X02': 'Group by person before and after adding the recurrence biopsy. Count distinct known primary sites. Keep an explicit unknown category even when a sampling site is available.',
            'X03': 'Count positive and negative RNA calls as conclusive. Exclude a failed sample, an untested sample and an unresolved partner. A successful repeat in T1 adds one confirmed result.',
            'X04': 'At 18 months, the last documented distant examination was negative at month 12. Extend follow-up to the positive scan at month 24. Keep months 9 and 18 as gaps.',
            'X05': 'Read the two six-month time-to-event estimates. Then read the axitinib objective response rate separately. The 60 randomized participants and 54 assessed for response are different sets.',
            'X06': (f"All HRAS variants {c['mut']}/{c['emc']}. Q61R in mutant and all tumors "
                    f"{c['q61r']}/{c['mut']} and {c['q61r']}/{c['emc']}. Mutant de novo and ex PA "
                    f"{c['denovom']}/{c['denovo']} and {c['expam']}/{c['expa']}. Finally, try an empty selection."),
            'X07': 'Published denominator first, HRAS-mutant samples. In the simulated table count joint positives, then divide by HRAS-positive samples and by PIK3CA-positive samples separately.',
            'X08': 'Compare 24/120 reads in a diploid context and 12/60 reads with three local copies. Both examples assume one variant copy per tumor cell. The third specimen has zero depth.',
            'X09': (f"Access routes {c['protocol']} + {c['access']} = {c['tip']}. Evaluable + unevaluable "
                    f"{c['eval']} + {c['ne']} = {c['tip']}. PR + SD + PD "
                    f"{c['pr']} + {c['sd']} + {c['pd']} = {c['eval']}. Use the evaluable denominator."),
            'X10': (f"Read treated and evaluable pairs as counts. The selected salivary rows contain "
                    f"{c['fitpr']} partial response and {c['fitsd']} stable disease observations. "
                    'Keep the sponsor forecast outside this count.')
        }
        exercises = self.data['exercises']
        for i in range(0, len(exercises), 2):
            y = self.page('exercises' if not i else 'exercise-'+str(i), 'Reproducible labs',
                          'Worked exercises  /  '+str(1+i//2))
            for r in exercises[i:i+2]:
                self.c.bookmarkPage(r['id'])
                self.line(y)
                self.text(X, y+13, r['id']+'    /    '+r['origin'].upper(), 9.6, BOLD, RUST)
                self.text(X+386, y+13, r['id']+'.py     '+r['id']+'.R', 10, BOLD, GREEN)
                y = self.para(y+30, r['title'], 17.7, SERIF)+5
                y = self.para(y, r['prompt'], 11.3, BOLD, INK)+6
                y = self.para(y, work[r['id']], 11.1, BODY, GRAY)+8
                y = self.panel(y, 'Expected output', r['expected'], size=11.2)+9
                y = self.para(y, r['interpretation'], 11.1, BODY, INK)+8
                self.text(X+447, y, 'Read '+r['chapter'], 10.1, BOLD, GREEN, r['chapter'])
                y = self.cites(y, r['sources'])+17
            self.check(y-12)

    def glossary(self):
        y = H
        for i, r in enumerate(self.data['terms']):
            desc = r['meaning']
            h = 36+len(simpleSplit(desc, BODY, 11, L))*14.3
            if y+h > 735:
                y = self.page('glossary' if not i else f'glossary-{i}', 'Quick reference', 'Glossary  /  '+r['term'][0])
            self.line(y)
            self.text(X, y+7, r['term'], 12, BOLD)
            self.cites(y+9, r['sources'], X+292)
            self.para(y+26, desc, 11, BODY, GRAY, spacing=1.3)
            y += h
        self.check(y)

    def bibliography(self):
        y = H
        for i, r in enumerate(self.data['sources']):
            meta = f"{r['author']}   /   {r['venue']}   /   {r['year']}"
            ids = '     '.join(label+v for label, v in [('PMID ', r['pmid']), ('DOI ', r['doi'])] if v)
            lines = [(r['title'], 11.05, BOLD, GREEN, r['url']),
                     (meta, 10, BODY, GRAY, None), (r['locator'], 10.3, BODY, INK, None)]
            if ids:
                lines.append((ids, 9.5, BODY, GRAY, r['url']))
            if r['update']:
                lines.append((f"Published correction [{self.refs[r['update']]}]", 9.6, BOLD, RUST, 'ref-'+r['update']))
            h = 19 + sum(len(simpleSplit(s, font, size, L-39))*size*1.25 + 2
                         for s, size, font, _, _ in lines)
            if y+h > 736:
                y = self.page('bibliography' if not i else f'sources-{i}', 'Bibliography',
                              f'Sources  /  {i+1:02} onward',
                              'Select a title to open the original item online. Numbers match the reader.')
            self.c.bookmarkHorizontalAbsolute('ref-'+r['id'], H-y)
            self.line(y)
            self.text(X, y+7, f'[{i+1}]', 11.2, BOLD, RUST)
            top = y+7
            for s, size, font, color, url in lines:
                top = self.para(top, s, size, font, color, X+39, L-39, 1.25, url)+2
            y += h
        self.check(y)
        if y < 530:
            y = self.panel(y+10, 'How to trace a claim', 'Match the citation number to the title and location above. In the evidence archive, use the same row number in sources.csv, excluding the header. Follow its ID to the study or cohort row and check the reported unit, population and cutoff.')
            self.panel(y+12, 'Scope of review', 'This selective review includes published studies, dated government records and reports from study sponsors. Poster and sponsor statements are identified separately. No new clinical data were collected or independently adjudicated.', WARM)


def guide(data):
    fonts()
    book = Guide(data)
    book.cover()
    book.contents()
    book.tools()
    book.tissue_page()
    for chapter in data['chapters']:
        book.chapter(chapter)
    book.profiles()
    for i, case in enumerate(data['cases'], 1):
        book.case(case, i)
    book.reports()
    book.timeline()
    book.exercises()
    book.glossary()
    book.bibliography()
    book.c.save()
    return book.out.getvalue()
