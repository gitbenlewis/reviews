"""Vector drawing of two byte sequences, with a single detached octet."""


def octets():
    marks = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 198" fill="none" aria-hidden="true">',
             '<defs><pattern id="grid" width="28" height="16" patternUnits="userSpaceOnUse">'
             '<path d="M0 0L28 16M0 16L28 0" stroke="#1b514a" opacity=".17" stroke-width=".65"/>'
             '</pattern><linearGradient id="wash"><stop stop-color="white" stop-opacity="0"/>'
             '<stop offset=".23" stop-color="white"/><stop offset=".78" stop-color="white"/>'
             '<stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>'
             '<mask id="fade"><rect x="0" y="8" width="320" height="177" fill="url(#wash)"/></mask></defs>',
             '<path fill="url(#grid)" mask="url(#fade)" d="M0 73L150 0L320 80V130L172 198L0 117Z"/>']
    for x, y in [(22, 95), (211, 49), (275, 119), (106, 162), (133, 27)]:
        marks.append(f'<path d="M{x-3} {y}h6m-3 -3v6" stroke="#3c685b" stroke-width="1"/>')

    def block(x, y, colors, value):
        top, left, right, stroke = colors
        marks.extend([
            f'<g transform="translate({x} {y})" stroke="{stroke}" stroke-linejoin="round" stroke-width="1.1">',
            f'<path fill="{left}" d="M0 10L20 21V38L0 27Z"/>',
            f'<path fill="{right}" d="M20 21L40 10V27L20 38Z"/>',
            f'<path fill="{top}" d="M0 10L20 -1L40 10L20 21Z"/>',
            '<path d="M4 14l12 7m-12 -3l12 7m-12 -3l12 7" stroke-width=".8" opacity=".6"/>',
            f'<text transform="matrix(.87 .47 -.7 .43 20 13)" font-family="Menlo,monospace" '
            f'font-size="13" text-anchor="middle" fill="{stroke}" stroke="none">{value}</text></g>'
        ])

    dark = ("#7cb6a3", "#438775", "#135b50", "#113e35")
    light = ("#e9efe1", "#bdcfbf", "#86aa99", "#204e43")
    ink = ("#c2e2cf", "#93bdaa", "#5a9585", "#0b4a41")
    orange = ("#ffb47b", "#ed7547", "#ba4822", "#8c3016")
    for y, x in [(0, 0), (28, -50)]:
        marks.append(f'<path transform="translate({x} {y})" d="M78 50l152 84 46 -25 -152 -84z" fill="#17493f" opacity=".09"/>')
    for r, prefix in enumerate((b"S01\t24 ", b"S02\t750")):
        for i, byte in enumerate(prefix):
            x, y = 103 + 22*i - 49*r, 20 + 12*i + r*28
            if r == 1 and i == 4:
                marks.append(f'<path d="M{x} {y+27}l20 11 20 -11 -20 -11z" stroke="#9b381e" stroke-dasharray="3 3"/>')
                continue
            block(x, y, [dark, ink, light][(i//2 + r) % 3], f"{byte:02X}")
    marks.append('<path d="M142 104v36m40 -36v36" stroke="#a33a1c" stroke-dasharray="2.5 2.5"/>')
    block(142, 50, orange, "FF")
    marks.extend(['<path d="M162 46V23L184 11H217" stroke="#963711" stroke-width="1.1"/>',
                  '<circle cx="162" cy="46" r="2" fill="#963711"/>',
                  '<text x="222" y="15" font-size="13" font-family="Menlo,monospace" fill="#963711">0xFF</text></svg>'])
    return "".join(marks)
