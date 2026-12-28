"""Original frontal lung schematic. Both outputs use the same contours and airway tree."""
import math
import random


def contours():
    # Each lung runs clockwise from the apex, in anterior view.
    return [
        [(195, 51), (226, 41, 239, 65, 239, 106), (239, 143, 254, 163, 252, 215),
         (250, 263, 238, 305, 209, 320), (180, 334, 124, 340, 79, 366),
         (49, 383, 37, 376, 38, 331), (40, 270, 47, 214, 73, 163),
         (96, 115, 143, 68, 195, 51)],
        [(344, 51), (398, 66, 449, 126, 476, 186), (493, 225, 502, 289, 502, 342),
         (502, 381, 489, 383, 455, 363), (420, 343, 392, 339, 363, 330),
         (339, 322, 326, 310, 330, 301), (334, 290, 350, 286, 344, 267),
         (338, 245, 290, 241, 288, 206), (286, 163, 300, 145, 300, 105),
         (299, 65, 312, 41, 344, 51)],
    ]


def airways():
    rng = random.Random(83)
    branches = []

    def branch(x, y, angle, length, width, depth):
        end = angle + rng.uniform(-.23, .23)
        dx, dy = math.cos(end) * length, math.sin(end) * length
        ex, ey = x + dx, y + dy
        segment = [(x, y), (x + math.cos(angle)*length*.4, y + math.sin(angle)*length*.4,
                             x + .67*dx, y + .67*dy, ex, ey)]
        branches.append((segment, width))
        if depth:
            for side in (-1, 1):
                branch(ex, ey, end + side*rng.uniform(.23, .83),
                       length*rng.uniform(.56, .78), width*.63, depth-1)

    paths = [
        ([(270, 128), (242, 151, 204, 166, 182, 205), (163, 238, 139, 271, 125, 300)], 13),
        ([(270, 128), (295, 149, 333, 162, 355, 204), (379, 251, 408, 275, 422, 305)], 13),
        ([(210, 171), (208, 147, 193, 130, 194, 107)], 8),
        ([(329, 171), (327, 148, 344, 125, 349, 106)], 8),
        ([(184, 200), (157, 204, 130, 209, 107, 227)], 7),
        ([(355, 205), (379, 205, 406, 209, 441, 225)], 7)]
    for x, y, deg, size, width in [(194,107,-105,26,4),(194,110,-43,22,3),(202,142,-159,44,5),
                                    (201,153,-104,23,3),(176,129,-133,23,3),(203,177,-177,50,4),
                                    (107,227,161,29,3),(108,227,-131,25,3),(143,210,-163,26,3),
                                    (151,208,132,37,4),(127,300,127,37,4),(123,302,53,19,3),
                                    (147,266,161,42,4),(156,251,85,41,4),(170,225,53,43,4),
                                    (189,194,23,29,4),(201,174,-48,17,3)]:
        branch(x, y, math.radians(deg), size, width, 5)
    return paths, branches


def path_string(path):
    return 'M' + ' C'.join(' '.join(f'{v:.1f}' for v in part) for part in path)


def lung_svg():
    right, left = (path_string(c) for c in contours())
    paths, branches = airways()
    def stroke(path, width):
        return f'<path d="{path_string(path)}" stroke-width="{width:.2f}"/>'
    twigs = ''.join(stroke(p, w) for p, w in branches)
    trunks = ''.join(stroke(p, w) for p, w in paths)
    rings = ''.join(f'<path d="M257 {y}q13 3 26 0"/>' for y in range(16, 126, 10))
    return f"""<svg viewBox="0 0 540 402" class="lung" role="img" aria-label="Anterior view of both lungs. Airways branch from the trachea into the lobes. An orange ring marks a fictional peripheral lesion in the right lung." xmlns="http://www.w3.org/2000/svg">
<defs>
  <linearGradient id="lobe" x1="0" y1="0" x2=".9" y2="1">
    <stop stop-color="#eef4df"/><stop offset=".42" stop-color="#a2cfc0"/><stop offset="1" stop-color="#508e8c"/>
  </linearGradient>
  <linearGradient id="air"><stop stop-color="#8cb8ae"/><stop offset=".5" stop-color="#eff6e4"/><stop offset="1" stop-color="#639c96"/></linearGradient>
  <pattern id="stipple" width="6" height="6" patternUnits="userSpaceOnUse">
    <circle cx="1" cy="3" r=".74" fill="#174b47"/><circle cx="4" cy="1" r=".56" fill="#f9fae7"/>
  </pattern>
  <clipPath id="mask"><path d="{right}"/><path d="{left}"/></clipPath>
  <g id="twigs">{twigs}</g>
  <g id="trunks">{trunks}</g>
</defs>
<g fill="none" stroke="#80a69a" stroke-width=".7" opacity=".65">
 <circle cx="270" cy="209" r="187" stroke-dasharray="2 6"/><circle cx="270" cy="209" r="156"/>
 <path d="M12 209H528M270 0V398" stroke-dasharray="5 5"/>
 <path d="M17 202v14m506-14v14M68 47h14m-7-7v14M461 47h14m-7-7v14"/>
</g>
<g stroke="#205d5a" stroke-width="1.6" fill="url(#lobe)"><path d="{right}"/><path d="{left}"/></g>
<g clip-path="url(#mask)" stroke-linecap="round" fill="none">
 <path fill="url(#stipple)" opacity=".47" d="M0 0H540V402H0Z"/>
 <path d="M34 230 Q116 221 188 230 Q224 233 246 244 M34 299 Q115 291 183 232 Q219 200 251 151 M286 153 Q330 238 402 268 Q445 293 520 289" stroke="#2c7972" stroke-width="2"/>
 <path d="M34 232 Q116 223 188 232 Q224 235 246 246 M34 301 Q115 293 183 234 Q219 202 251 153 M286 155 Q330 240 402 270 Q445 295 520 291" stroke="#eef8dd" stroke-width="1.1"/>
 <g stroke="#fdfbea" opacity=".9" transform="translate(4 3)"><use href="#twigs"/><use href="#twigs" transform="translate(540 0) scale(-1 1)"/></g>
 <g stroke="#164f52"><use href="#twigs"/><use href="#twigs" transform="translate(540 0) scale(-1 1)"/></g>
</g>
<g fill="none" stroke-linecap="round">
 <path d="M270 14V130" stroke="#165557" stroke-width="30"/>
 <path d="M270 14V130" stroke="url(#air)" stroke-width="26"/>
 <rect x="257" y="10" width="26" height="118" rx="7" fill="url(#air)"/>
 <g stroke="#29625e" stroke-width="1.6">{rings}</g>
 <use href="#trunks" stroke="#103f45"/>
 {''.join(stroke(p,w*.54).replace('<path ', '<path stroke="#c5e4cf" ') for p,w in paths)}
</g>
<g class="coremark" transform="translate(121 157)">
 <circle r="30" fill="#fff3d2" fill-opacity=".54" stroke="#ad421f" stroke-dasharray="2 4" stroke-width="1.6"/>
 <circle r="21" fill="#fff5dc" stroke="#a53e22" stroke-width="1.5"/>
 <path d="M-13 -5Q-8 -15 -2 -12Q6 -18 10 -10Q18 -7 12 2Q15 9 6 10Q1 18 -6 12Q-13 12 -11 5Q-18 2 -13 -5" fill="#e0683d" stroke="#983419"/>
 <g fill="#973c1f"><circle r="2" cx="-5" cy="-6"/><circle r="3" cx="4" cy="-1"/><circle r="1.6" cx="-4" cy="5"/></g>
</g>
<g font-family="Arial,sans-serif" font-size="11" fill="#325957" letter-spacing="1.6">
 <text x="36" y="94">R</text><text x="495" y="94">L</text>
</g></svg>"""
