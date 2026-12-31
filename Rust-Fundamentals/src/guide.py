"""Set the reader's text and executable comparisons as a printable reference."""

from html import escape
from io import BytesIO
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

from .cases import CASES, FIXES, RESULTS
from .markup import NUMBERS, RATES, diagnostic_source, program, tokens
from .review import AUTHOR, DATE, OPENING, PAGES, TITLE, TOPICS, VERSION
from .sources import SOURCES, url

W, H = letter
X, RIGHT = 44, W - 44
WIDTH = RIGHT - X
INK, TEAL, RUST = "#16342e", "#07584e", "#9d391d"
GRAY, RULE, WASH, LIGHT = "#446056", "#c6d3c9", "#e8f1eb", "#f0f5f2"
WHITE = "#ffffff"
SANS, BOLD, SERIF, MONO = "Body", "BodyBold", "Display", "Mono"


def register():
    apple = Path("/System/Library/Fonts/Supplemental")
    linux = Path("/usr/share/fonts/truetype/liberation2")
    for face, mac, alt in (
        (SANS, "Arial.ttf", "Sans-Regular"), (BOLD, "Arial Bold.ttf", "Sans-Bold"),
        (SERIF, "Georgia.ttf", "Serif-Regular"), (MONO, "../Menlo.ttc", "Mono-Regular"),
    ):
        p = apple / mac
        if not p.exists():
            p = linux / ("Liberation" + alt + ".ttf")
        pdfmetrics.registerFont(TTFont(face, str(p)))
    pdfmetrics.registerFontFamily(SANS, normal=SANS, bold=BOLD)


def width(s, font, size):
    return pdfmetrics.stringWidth(s, font, size)


def line(c, start, end, y, color=RULE, pen=0.65):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(pen)
    c.line(start, H - y, end, H - y)


def box(c, x, y, w, h, color):
    c.setFillColor(HexColor(color))
    c.rect(x, H - y - h, w, h, stroke=0, fill=1)


def text(c, x, y, s, font=SANS, pt=11, color=INK, align="left"):
    c.setFont(font, pt)
    c.setFillColor(HexColor(color))
    draw = {"left": c.drawString, "center": c.drawCentredString, "right": c.drawRightString}
    draw[align](x, H - y, s)


def para(s, pt=11.5, font=SANS, color=INK, leading=1.39):
    parts = []
    for kind, word in tokens(s):
        if kind == "cite":
            parts.append(f'<link href="{escape(url(word))}" color="{TEAL}"><font name="{BOLD}" size="{min(9, pt*.80)}">[{NUMBERS[word]}]</font></link>')
        elif kind == "code":
            parts.append(f'<font name="{MONO}" size="{pt*.88}" color="{TEAL}">{escape(word)}</font>')
        else:
            parts.append(escape(word))
    style = ParagraphStyle("review", fontName=font, fontSize=pt, leading=pt * leading,
                           textColor=HexColor(color), spaceAfter=0, splitLongWords=True)
    return Paragraph("".join(parts), style)


def write(c, p, x, y, w=WIDTH):
    height = p.wrap(w, H)[1]
    if c:
        p.drawOn(c, x, H - y - height)
    return height


def header(c, title, key, category, number):
    c.bookmarkPage(key)
    c.addOutlineEntry(title, key, 0, False)
    if number > 1:
        text(c, X, 35, TITLE, SERIF, 13, TEAL)
        text(c, RIGHT, 34, category.upper(), BOLD, 9, RUST, "right")
        line(c, X, RIGHT, 46, "#92aca0")
    line(c, X, RIGHT, H - 43)
    text(c, X, H - 25, AUTHOR + "   /   " + DATE, SANS, 9, GRAY)
    if number != 2:
        text(c, RIGHT - 44, H - 25, "Contents", BOLD, 9, TEAL, "right")
        c.linkRect("", "contents", (RIGHT - 90, 20, RIGHT - 41, 37), relative=0, thickness=0)
    text(c, RIGHT, H - 25, f"{number:02d}", MONO, 10, RUST, "right")


def data_table(c, y, headers, rows, scale, widths=None, size=10.5):
    sizes = widths or ([.34, .66] if len(headers) == 2 else [.29, .31, .40])
    widths = [fraction * WIDTH for fraction in sizes]
    pt = size * scale
    for idx, row in enumerate([headers, *rows]):
        x = X
        cells = [para(val, pt if idx else pt * .96, BOLD if not idx else SANS,
                      TEAL if not idx or not n else INK, 1.27) for n, val in enumerate(row)]
        heights = [p.wrap(w - 16, H)[1] for w, p in zip(widths, cells, strict=True)]
        h = max(heights) + 13 * scale
        if c:
            if not idx:
                box(c, X, y, WIDTH, h, WASH)
            for w, cell in zip(widths, cells):
                write(c, cell, x + 8, y + 6 * scale, w - 16)
                x += w
            line(c, X, RIGHT, y + h)
        y += h
    return y


def code_block(c, y, b, scale):
    _, file, start, end, raw = b
    rows = raw.splitlines()
    pt = min(10 * scale, (WIDTH - 52) / max(width(s, MONO, 1) for s in rows))
    if pt < 8.25:
        raise ValueError(f"Code needs wrapping: {file} {start}")
    pitch = pt * 1.39
    h = 36 + len(rows) * pitch
    if c:
        box(c, X, y, WIDTH, h, LIGHT)
        box(c, X, y, 2.5, h, TEAL)
        text(c, X + 13, y + 15, f"{file}   /   {start}-{end}", MONO, 8.7, GRAY)
        line(c, X + 13, RIGHT - 13, y + 22)
        for j, s in enumerate(rows):
            base = y + 27 + pitch * (j + .8)
            text(c, X + 32, base, str(start + j), MONO, 8.5, GRAY, "right")
            text(c, X + 41, base, s, MONO, pt, INK)
    return y + h


def diagram(c, y, name, scale):
    if name == "owner":
        if c:
            text(c, X, y + 11, "Vec<u8>", MONO, 11, TEAL)
            text(c, RIGHT, y + 11, "length 9    /    capacity 12", MONO, 10, GRAY, "right")
            step = (WIDTH + 3) / 12
            for j, value in enumerate(("S", "0", "1", "09", "2", "4", "20", "m", "b", "", "", "")):
                x = X + j * step
                box(c, x, y + 22, step - 3, 31, (RUST if j in (3, 6) else TEAL) if value else WASH)
                text(c, x + (step - 3) / 2, y + 42, value, MONO, 11, WHITE, "center")
            text(c, X, y + 68, "9 initialized bytes", BOLD, 10, INK)
            text(c, RIGHT, y + 68, "Spare capacity", SANS, 10, GRAY, "right")
        p = para("One possible allocation for `S01\\t24 mb`. Hexadecimal 09 is the tab and 20 the space.", 10, SANS, GRAY)
        return y + 77 + write(c, p, X, y + 77)
    if name == "borrow":
        labels = ("Read ID after clear", "Read ID before clear")
        return data_table(c, y, labels, [
            ("`let id = &line[..3];`", "`let id = &line[..3];`"),
            ("`line.clear();`", "`println!(\"{id}\");`"),
            ("`println!(\"{id}\");`", "`line.clear();`"),
            ("E0502 at the mutable borrow", "Accepted. The output is S01."),
        ], scale, [.5, .5])
    if name == "rates":
        if c:
            for j, (label, expression, value) in enumerate(RATES):
                base = y + 16 + 28 * j
                text(c, X, base, label, BOLD if j >= 2 else SANS, 11)
                text(c, X + 100, base, expression, MONO, 10, GRAY)
                box(c, X + 240, base - 10, 215, 11, WASH)
                box(c, X + 240, base - 10, 215 * value, 11, TEAL if j < 2 else RUST)
                text(c, RIGHT, base, f"{value*100:.2f}%", MONO, 11, INK, "right")
            text(c, X, y + 126, "Synthetic counts. Each bar uses the range 0 to 100%.", SANS, 10, GRAY)
        return y + 129
    if name == "errors":
        return data_table(c, y, ("Case", "Constraint", "Corrected output"),
                          [(key if key != "edition" else "Rust 2024", title, "`" + result + "`")
                           for key, (title, _, _, result) in FIXES.items()], scale, [.18, .50, .32])
    raise ValueError(name)


def render_sheet(c, item, scale):
    y = 63
    y += write(c, para(item["title"], 27.5 * scale, SERIF, INK, 1.12), X, y) + 14 * scale
    y += write(c, para(item["lead"], 14.4 * scale, SERIF, GRAY, 1.30), X, y)
    for block in item["blocks"]:
        y += 16 * scale
        if isinstance(block, str):
            y += write(c, para(block, 11.7 * scale), X, y)
        elif block[0] == "code":
            y = code_block(c, y, block, scale)
        elif block[0] == "table":
            y = data_table(c, y, block[1], block[2], scale)
        elif block[0] == "figure":
            y = diagram(c, y, block[1], scale)
        elif block[0] == "note":
            p = para(block[2], 11 * scale, SANS, INK, 1.36)
            h = 20 + p.wrap(WIDTH - 17, H)[1]
            if c:
                box(c, X, y, 2, h, RUST)
                text(c, X + 13, y + 10, block[1], BOLD, 11.3 * scale, RUST)
                write(c, p, X + 13, y + 18, WIDTH - 17)
            y += h
        else:
            raise ValueError(block[0])
    return y


def cover(c):
    header(c, TITLE, "cover", "", 1)
    text(c, X, 55, "SCIENTIFIC COMPUTING     /     RUST 2024", BOLD, 10, RUST)
    text(c, RIGHT, 55, VERSION, MONO, 10, GRAY, "right")
    line(c, X, RIGHT, 67, TEAL)
    text(c, X - 2, 134, TITLE, SERIF, 53, INK)
    text(c, X, 165, AUTHOR + "     /     Technical review     /     " + DATE, SANS, 11, GRAY)
    write(c, para(OPENING, 20, SERIF, TEAL, 1.29), X, 196, WIDTH - 7)
    box(c, X, 305, WIDTH, 110, INK)
    for j, (label, value) in enumerate([("PHYSICAL LINE", "INPUT BYTES"), ("01", r"S01\t24 mb"), ("02", "0xFF")]):
        font = MONO if j else BOLD
        color = "#ffbe9c" if j == 2 else (WHITE if j else "#b9dbca")
        text(c, X + 17, 330 + j * 31, label, font, 12 if j else 9, color)
        text(c, X + 158, 330 + j * 31, value, font, 12 if j else 9, color)
    line(c, X + 17, RIGHT - 17, 340, "#69867c")
    for j, (label, result, detail) in enumerate([
        ("Checked loop or try_fold", "Read error", "Line 2. No summary."),
        ("map_while(Result::ok)", "24,000,000 B", "Only the first row survived.")]):
        x = X + (WIDTH / 2) * j
        box(c, x, 415, WIDTH / 2, 109, "#f8ede6" if j else WASH)
        color = RUST if j else TEAL
        text(c, x + 16, 439, label, MONO, 10, color)
        text(c, x + 16, 476, result, SERIF, 24, color)
        text(c, x + 16, 502, detail, SANS, 11, INK)
    write(c, para("Synthetic input. `\\t` denotes a tab. The second line contains one invalid byte. The checked reader preserves the failure. The other loop loses it before the parser runs. [lines] [while]", 11.5), X, 542)
    line(c, X, RIGHT, 629)
    write(c, para("The guide connects ownership, borrowing, integer limits, trait dispatch and concurrency to one streaming program. The accompanying archive contains runnable Rust, input fixtures, tests and paired compiler diagnostics.", 14.6, SERIF, TEAL, 1.35), X, 650)
    c.showPage()


def contents(c, appendices):
    header(c, "Contents", "contents", "Reference guide", 2)
    text(c, X, 86, "Contents", SERIF, 29)
    items = [(p["key"], p["title"]) for p in PAGES] + list(appendices.items())
    y = 114
    pitch = 613 / len(items)
    for number, (key, title) in enumerate(items, 3):
        if key in TOPICS or key == "cases":
            line(c, X, RIGHT, y - 12, RULE, .5)
        title = title if key not in TOPICS else TOPICS[key] + "   /   " + title
        pt = min(10.55, (WIDTH - 30) / width(title, SANS, 1))
        text(c, X, y, title, SANS, pt, TEAL if key in TOPICS else INK)
        text(c, RIGHT, y, str(number), MONO, 9.7, RUST, "right")
        c.linkRect("", key, (X, H - y - 4, RIGHT, H - y + 12), relative=0, thickness=0)
        y += pitch
    c.showPage()


def fixture_page(c):
    text(c, X, 89, "The same bytes under three policies", SERIF, 26)
    def outcome(data):
        if "error" in data:
            return data["error"]
        rows = data["rows"]
        return f"{rows} {'rows' if rows != 1 else 'row'}, {int(data['bytes']):,} B"
    entries = []
    for key in ("samples", "damaged", "blank", "range", "convert", "total", "repeated", "rounded", "zero"):
        entry = RESULTS[key]
        entries.append((CASES[key][0], outcome(entry["loop"]), outcome(entry["map_while"])))
    y = 125 + write(c, para("The loop and `try_fold` agree on every input. Only the invalid byte makes `map_while(Result::ok)` return a different result. [while] [fold]", 14, SERIF, GRAY), X, 105)
    y = data_table(c, y, ("Synthetic input", "Checked loop or try_fold", "map_while(Result::ok)"),
                   entries, 1, [.30, .35, .35], 10.2)
    y += 24
    for label, msg in [
        ("Physical line numbers", "In the unknown-unit case, line 2 is blank. The first error is on line 3, before a fourth line that has no tab. The invalid-UTF-8 case puts byte FF on line 2."),
        ("Range and order", "Conversion fails for 18,446,744,073,709,552 kilobytes. In the total-overflow case the first row is 18,446,744,073,709,551,615 bytes. Adding the next byte fails."),
        ("Reproduction", "The ZIP includes eight TSV files and a raw byte example in `examples/compare.rs`. Prefix traces replay each prefix separately. An unsuccessful summary never returns an accumulator."),
    ]:
        text(c, X, y, label, BOLD, 11, RUST)
        y += 8
        y += write(c, para(msg, 11.1), X, y) + 25
    return y - 25


def pairs_page(c, keys):
    text(c, X, 87, "Rejected and corrected forms", SERIF, 26)
    y = 110
    for key in keys:
        title, cause, fix, stdout = FIXES[key]
        name = key if key != "edition" else "2024"
        text(c, X, y + 14, name, MONO, 13, RUST)
        c.linkURL(diagnostic_source(key), (X, H - y - 20, X + 55, H - y), relative=0)
        text(c, X + 63, y + 14, title, SERIF, 16)
        y += 26
        y += write(c, para(cause + " " + fix, 10.9), X, y)
        y += 10
        for i, side in enumerate(("before", "after")):
            source = program(key, side).splitlines()
            start, end = {
                "E0502": (2, 5), "E0382": (2, 4), "E0594": (1, 3), "E0384": (2, 4),
                "E0308": (1, 3), "E0004": (4, 6 + i), "E0603": (1, 3),
                "E0432": (5, 5), "edition": (3, 4),
            }[key]
            x = X + i * (WIDTH/2 + 5)
            col = WIDTH / 2 - 5
            excerpt = source[start-1:end]
            indent = min(len(s) - len(s.lstrip()) for s in excerpt)
            excerpt = [s[indent:] for s in excerpt]
            pt = min(9.3, (col - 20) / max(width(s, MONO, 1) for s in excerpt))
            if pt < 8.2:
                raise ValueError((key, side, pt))
            box(c, x, y, col, 83, WASH if i else "#f8eee8")
            text(c, x + 9, y + 15, f"{side}.rs   /   {start}-{end}", MONO, 8.7, TEAL if i else RUST)
            for j, s in enumerate(excerpt):
                text(c, x + 9, y + 31 + j*13, s, MONO, pt)
        y += 99
        text(c, X, y, "Output    " + stdout, MONO, 9.5, TEAL)
        text(c, RIGHT, y, "diagnostics/" + key + "/", MONO, 9, GRAY, "right")
        y += 15
        line(c, X, RIGHT, y)
        y += 17
    return y - 27


def reproduce(c):
    text(c, X, 87, "Running the examples", SERIF, 27)
    y = 105
    for label, description, cmds in [
        ("An intact file and a failed read",
         "Extract the companion ZIP. These Unix shell commands read the complete file and replay the corrupted second line under each policy. The program uses only the Rust standard library. An installed toolchain is required.",
         ["cd rust", "cargo run -q --locked --offline < fixtures/samples.tsv",
          r"printf 'S01\t24 mb\n\377\n' | cargo run -q --offline --locked --example compare"]),
        ("Read one path or format a single size",
         "The text reader normalizes line endings. It can echo successful lines before a failure. The formatter accepts one argument. Quote sizes containing whitespace.",
         ["cargo run -q --locked --offline --example file-reader -- fixtures/samples.tsv",
          'cargo run -q --locked --offline --example size-formatter -- "750 kb"']),
        ("Public tests and documentation",
         "Run the same tests with `--release`. The default package uses Rust 2024. Compatibility was checked by changing only the edition to 2021 in an extracted copy. The separate diagnostic fixtures use explicit editions.",
         ["cargo test --locked --offline --all-targets", "cargo test --locked --offline --doc",
          "mkdir -p target", "rustc --edition=2024 diagnostics/E0502/after.rs -o target/borrow",
          "target/borrow"]),
    ]:
        text(c, X, y+15, label, BOLD, 12, RUST)
        y += 24
        y += write(c, para(description, 11.2), X, y) + 10
        box(c, X, y, WIDTH, 19+len(cmds)*14, LIGHT)
        for i, cmd in enumerate(cmds):
            text(c, X + 9, y + 16 + i*14, cmd, MONO, 9.6)
        y += 31 + len(cmds)*14
    y += 12
    line(c, X, RIGHT, y)
    y += 16
    p = para("All manifest inputs are synthetic. The Rust Book, Reference and library documentation support the language claims. [book] The grammar and error policy belong to this example. Checked on Apple silicon macOS with rustc and Cargo 1.101.0. The comparisons establish functional behavior on this toolchain. They provide no benchmark or minimum-version guarantee.", 10.9)
    y += write(c, p, X, y) + 11
    y += write(c, para("AI tools assisted with drafting, code and verification. This technical review has not undergone external peer review.", 10.6, SANS, GRAY), X, y)
    return y


def references(c, start, stop):
    labels = list(NUMBERS)[start:stop]
    text(c, X, 86, "Primary references", SERIF, 26)
    text(c, X, 112, "Reference numbers and titles link to the cited documentation or source lines.", SANS, 10, GRAY)
    y = 143
    for key in labels:
        n = NUMBERS[key]
        title = SOURCES[key][0]
        text(c, X, y, f"[{n}]", MONO, 9.5, RUST)
        text(c, X + 37, y, title, SANS, 10.7, TEAL)
        c.linkURL(url(key), (X, H - y - 4, RIGHT, H - y + 12), relative=0)
        line(c, X + 37, RIGHT, y + 6, RULE, 0.4)
        y += 20.5
    return y - 14


def guide(report=False):
    register()
    stream = BytesIO()
    c = Canvas(stream, pagesize=letter, invariant=1, pageCompression=1)
    c.setTitle(TITLE + " | Ownership, borrowing and streaming I/O")
    c.setAuthor(AUTHOR)
    c.setSubject("Technical review · Rust 2024 · " + DATE)
    c.setCreator("Scientific reviews")
    c.setDateFormatter(lambda *_: "D:20261231000000Z")
    keys = list(FIXES)
    appendices = {"cases": "All manifest outcomes"}
    groups = [keys[i:i + 3] for i in range(0, len(keys), 3)]
    appendices.update({f"pair{i}": "Compiler pairs · " + ", ".join(group)
                       for i, group in enumerate(groups)})
    appendices["run"] = "Running the examples"
    appendices.update({f"ref{k}": f"Primary references {k+1}-{min(k+29,len(NUMBERS))}"
                       for k in range(0, len(NUMBERS), 29)})
    cover(c)
    contents(c, appendices)
    topic = ""
    for number, sheet in enumerate(PAGES, 3):
        key = sheet["key"]
        topic = TOPICS.get(key, topic)
        header(c, sheet["title"], key, topic, number)
        for s in (1.055, 1.025, 1, .975, .95, .925, .9, .88):
            if render_sheet(None, sheet, s) <= H - 61:
                break
        end = render_sheet(c, sheet, s)
        if report:
            print(number, key, s, round(end))
        if end > H - 56:
            raise ValueError(f"{key}: content ends at {end}")
        c.showPage()
    for n, (key, title) in enumerate(appendices.items(), len(PAGES)+3):
        header(c, title, key, "Supporting material", n)
        if key == "cases":
            end = fixture_page(c)
        elif key == "run":
            end = reproduce(c)
        elif key.startswith("pair"):
            end = pairs_page(c, groups[int(key[4:])])
        else:
            start = int(key[3:])
            end = references(c, start, start + 29)
        if report:
            print(n, key, round(end))
        if end > H - 56:
            raise ValueError(f"{key}: content ends at {end}")
        c.showPage()
    c.save()
    return stream.getvalue()
