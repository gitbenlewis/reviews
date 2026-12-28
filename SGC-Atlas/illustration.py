"""Build the lobules and accessible landmarks of the lateral anatomy plate."""
from math import cos, sin, pi
from pathlib import Path

# Display coordinates in the hand-drawn 640 x 466 schematic.
GLANDS = [
    ("parotid", "Parotid", "#b65134", "#ef936b", 169, (305, 233), [
        (278,218,21,21),(263,239,22,23),(279,243,26,27),(270,268,24,22),
        (294,263,22,27),(305,280,15,19),(287,292,17,20),(298,230,11,21)]),
    ("minor", "Minor glands", "#81446a", "#cc89ac", 247, (195, 270), [
        (151,273,4,4),(162,269,5,4),(173,268,4,4),(183,268,4,5),(194,270,5,4),(204,272,4,5)]),
    ("sublingual", "Sublingual", "#9b651e", "#ecc05f", 316, (180, 316), [
        (152,311,9,6),(163,311,10,7),(175,312,10,7),(187,313,9,6),(199,314,7,5)]),
    ("submandibular", "Submandibular", "#11645e", "#53ad9b", 385, (221, 349), [
        (201,345,14,10),(219,339,16,12),(234,335,13,10),(212,352,15,12),(231,348,12,12)])]


def plate():
    svg = Path(__file__).with_name('src').joinpath('anatomy.svg').read_text(encoding='utf-8')
    lobes, labels = [], []
    for ident, name, ink, fill, y, (anchor, base), parts in GLANDS:
        lobes.append(f'<g stroke="{ink}" fill="{fill}" stroke-width="1.15">')
        for j, (x, top, w, h) in enumerate(parts):
            lobes.append(f'<ellipse cx="{x}" cy="{top}" rx="{w}" ry="{h}"/>')
            for k in range(7):
                a = 2*pi*k/7 + j
                u, v = x + .68*w*cos(a), top + .67*h*sin(a)
                lobes.append(f'<circle cx="{u:.1f}" cy="{v:.1f}" r="{w*.295:.1f}" stroke-width=".7"/>')
                lobes.append(f'<circle cx="{u-1:.1f}" cy="{v-1:.1f}" r="{w*.17:.1f}" fill="#fff6d5" opacity=".32" stroke="none"/>')
            lobes.append(f'<path d="M{x-w*.36:.1f} {top}q{w*.31:.1f} {-h*.6:.1f} {w*.73:.1f} 0" fill="none" opacity=".58"/>')
        lobes.append('</g>')
        elbow = anchor + 45
        path = f'M{anchor} {base}H{elbow}L{elbow+abs(base-y)} {y}H453'
        labels.append(f'''<a href="#glands/{ident}" class="maplink" aria-label="Explore {name.lower()}" style="--mark:{ink}">
        <path d="{path}" stroke="#fffaf1" stroke-width="3" fill="none"/>
        <path d="{path}" stroke="{ink}" stroke-width="1.45" fill="none"/>
        <circle cx="{anchor}" cy="{base}" r="5.5" fill="{ink}" stroke="white" stroke-width="2.5"/>
        <rect x="447" y="{y-20}" width="190" height="40" rx="20" stroke="none" fill="transparent"/>
        <circle cx="463" cy="{y}" r="6" fill="{ink}"/>
        <text x="479" y="{y+6}" font-size="18" font-family="Arial,sans-serif" font-weight="bold" fill="#163e3c">{name}</text>
        </a>''')
    return svg.replace('<!--GLANDS-->', ''.join(lobes)).replace('<!--LABELS-->', ''.join(labels))
