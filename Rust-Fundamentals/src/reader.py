"""Assemble a navigable reader with embedded, offline resources."""

from base64 import b64encode
from html import escape
from pathlib import Path
import json
import re

from .plate import octets
from .cases import CASES, FIXES, RESULTS
from .markup import NUMBERS, RATES, diagnostic_source, program, tokens
from .review import AUTHOR, DATE, OPENING, PAGES, ROOT, TITLE, TOPICS, VERSION
from .sources import SOURCES, url
from .verify import DIAGNOSTICS

SRC = ROOT / "src"
ICONS = {
    "find": '<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>',
    "file": '<path d="M5 2.5h9l5 5v14H5zM14 3v5h5M8.5 12h7m-7 4h5"/>',
    "download": '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    "close": '<path d="M5 5l14 14M19 5 5 19"/>',
    "menu": '<path d="M4 5h16M4 12h16M4 19h16"/>',
    "link": '<path d="m9 15 6-6M7 9l-2.8 2.8a5.65 5.65 0 0 0 8 8L15 17M9 7l2.8-2.8a5.65 5.65 0 0 1 8 8L17 15"/>',
    "copy": '<rect x="8" y="8" width="12.5" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
    "enter": '<path d="m5 5h14v14m0-14L5 19"/>',
    "down": '<path d="m6 9 6 6 6-6"/>',
    "arrow": '<path d="M3 12h18m-7-7 7 7-7 7"/>',
    "ok": '<path d="m4 12 5 5 11-11"/>',
}


def icon(key):
    return ('<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" '
            'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
            + ICONS[key] + '</svg>')


def external(href, text, attrs=""):
    return f'<a href="{escape(href)}" target="_blank" rel="noopener noreferrer"{attrs}>{text}</a>'


def inline(text):
    parts = []
    for kind, word in tokens(text):
        if kind == "text":
            parts.append(escape(word))
        elif kind == "code":
            parts.append(f'<code>{escape(word)}</code>')
        else:
            label = escape(SOURCES[word][0])
            num = NUMBERS[word]
            attrs = f' class="cite" title="{label}" aria-label="Source {num}. {label}"'
            parts.append(external(url(word), f'[{num}]', attrs))
    return "".join(parts)


SYNTAX = re.compile(
    r'(?P<str>"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])\')'
    r'|(?P<comment>//.*$)'
    r'|(?P<kw>\b(?:let|mut|fn|pub|super|impl|struct|enum|if|else|return|for|in|use|as|match|move|loop|break|continue|type|mod|dyn|self)\b)'
    r'|(?P<ty>\b(?:[A-Z]\w*|u8|u64|str|usize|f64)\b)'
    r'|(?P<num>\b\d[\d_]*(?:u64)?\b)'
    r'|(?P<call>\b[a-z_]\w*(?=!?[(]))'
)


def highlighted(src):
    result, prev = [], 0
    for m in SYNTAX.finditer(src):
        result.append(escape(src[prev:m.start()]))
        result.append(f'<span class="s-{m.lastgroup}">{escape(m[0])}</span>')
        prev = m.end()
    return "".join(result) + escape(src[prev:])


def snippet(file, source, first=1, last=None, marker=None):
    label = file + (f" · {first}–{last}" if last else "")
    lines = []
    for n, line in enumerate(source.splitlines(), first):
        cls = ' class="marked"' if marker == n else ""
        lines.append(f'<span data-line="{n}"{cls}>{highlighted(line)}</span>')
    return (f'<figure class="codebox"><figcaption><span>{escape(label)}</span>'
            f'<button type="button" data-copy aria-label="Copy code from {escape(file)}">{icon("copy")}<span>Copy</span></button>'
            f'</figcaption><pre tabindex="0" aria-label="Rust excerpt from {escape(file)}"><code>'
            + "\n".join(lines) + '</code></pre></figure>')


def table(headers, rows):
    head = "".join(f'<th scope="col">{inline(c)}</th>' for c in headers)
    body = []
    for row in rows:
        cells = [f'<th scope="row">{inline(row[0])}</th>']
        cells.extend(f'<td data-caption="{escape(h)}"><span>{inline(v)}</span></td>' for h, v in zip(headers[1:], row[1:], strict=True))
        body.append('<tr>' + ''.join(cells) + '</tr>')
    return f'<div class="matrix"><table><thead><tr>{head}</tr></thead><tbody>{"".join(body)}</tbody></table></div>'


def vector():
    cells = "".join(f'<span class="{cls}">{text}</span>' for cls, text in
                    [("init", x) for x in ("S", "0", "1", "09", "2", "4", "20", "m", "b")] + [("spare", "")]*3)
    return f'''<figure class="vector">
    <div class="vector-head"><code>Vec&lt;u8&gt;</code><span>length <b>9</b></span><span>capacity <b>12</b></span></div>
    <div class="cells" aria-hidden="true">{cells}</div><div class="braces" aria-hidden="true">
    <span>9 initialized bytes</span><span>Spare</span></div>
    <figcaption>One possible allocation for <code>S01\\t24 mb</code>. The cells marked <code>09</code> and <code>20</code> contain a tab and a space in hexadecimal. The last three slots hold no initialized elements.</figcaption>
    </figure>'''


def rates():
    bars = []
    for name, expr, value in RATES:
        bars.append(f'<div><span>{name}</span><code>{expr}</code><i><b style="width:{value*100:.4f}%"></b></i>'
                    f'<strong>{value*100:.2f}%</strong></div>')
    return '<figure class="rates">' + "".join(bars) + '<figcaption>Synthetic donor counts. The bars span 0 to 100%. All four percentages use the same two records.</figcaption></figure>'


def borrow():
    sides = []
    for side, marker in (("before", 4), ("after", 4)):
        code = snippet(f'E0502/{side}.rs', program('E0502', side), marker=marker)
        label = "Conflict at clear" if side == "before" else "Borrow ends after print"
        detail = ("Line 5 still needs the slice. Line 4 cannot clear its backing string."
                  if side == "before" else "Line 4 is the last use of the slice. Line 5 can clear the string.")
        sides.append(f'<div class="borrow-state {side}" data-state="{side}">{code}'
                     f'<p><b>{label}</b> {detail}</p></div>')
    return f'''<div class="borrow" id="last-use"><div class="switch-group" role="group" aria-label="Last use of the ID">
        <button type="button" data-order="before" aria-pressed="true">Clear before print</button>
        <button type="button" data-order="after" aria-pressed="false">Print before clear</button></div>
        <div aria-live="polite">{"".join(sides)}</div></div>'''


def fixes():
    options, cards = [], []
    for key, (title, cause, fix, stdout) in FIXES.items():
        label = key if key != "edition" else "2024"
        options.append(f'<option value="{key}">{label} · {title}</option>')
        source = external(diagnostic_source(key), f'{label} {icon("enter")}')
        before = snippet(f'{key}/before.rs', program(key, "before"), marker=DIAGNOSTICS[key][0])
        after = snippet(f'{key}/after.rs', program(key, "after"))
        cards.append(f'''<div data-fix="{key}" class="fix">
        <div class="fix-title"><h3>{title}</h3>{source}</div>
        <p><strong>Rejected under Rust 2024.</strong> {cause}</p>{before}
        <p><strong>Accepted in both editions.</strong> {fix}</p>{after}
        <div class="stdout">Output <code>{stdout}</code></div></div>''')
    return f'''<div class="compiler"><label for="diagnostic">Compiler comparison</label>
    <select id="diagnostic">{"".join(options)}</select>
    <div id="fix-result" aria-live="polite">{"".join(cards)}</div>
    <p class="detail">Paired files in <code>rust/diagnostics/</code>. Captured with {VERSION}. The reader displays tested source and a summary of each diagnostic.</p></div>'''


def block(b):
    if isinstance(b, str):
        return '<p>' + inline(b) + '</p>'
    if b[0] == "code":
        _, file, first, last, source = b
        return snippet(file, source, first, last)
    if b[0] == "table":
        return table(b[1], b[2])
    if b[0] == "note":
        return f'<aside class="note"><h3>{escape(b[1])}</h3><p>{inline(b[2])}</p></aside>'
    if b[0] == "figure":
        return {"owner": vector, "borrow": borrow, "errors": fixes, "rates": rates}[b[1]]()
    raise ValueError(b[0])

def comma(s):
    return f"{int(s):,}"


def trace_table(case):
    rows = []
    for n, step in enumerate(case["trace"], 1):
        raw = step["line"]
        if step.get("skipped"):
            operation, subtotal, style = "Not read", "—", "muted"
        elif "error" in step:
            operation, subtotal, style = step["error"].split(": ", 1)[1].capitalize(), "—", "failure"
        elif not raw.strip():
            operation, subtotal, style = "Skipped blank", comma(step["bytes"]), "muted"
        else:
            operation = "+" + comma(step["amount"])
            subtotal, style = comma(step["bytes"]), ""
        text = escape(raw).replace("\t", '<span class="tab" aria-label="tab">⇥</span>') or "␣"
        if raw == "\\xff":
            text = '<span class="bad-byte">0xFF</span>'
        rows.append(f'<tr class="{style}"><th scope="row">{n}</th><td>{text}</td><td><span>{operation}</span></td><td><span>{subtotal}</span></td></tr>')
    return f'''<div class="readout{' wide-values' if any(len(s['line']) > 18 for s in case['trace']) else ''}"><table><thead><tr><th scope="col">Line</th><th scope="col">Input</th>
    <th scope="col">Row bytes</th><th scope="col">Subtotal (B)</th></tr></thead>
    <tbody>{"".join(rows)}</tbody></table></div>'''


def outcome(o):
    if "error" in o:
        pos, reason = o["error"].split(": ", 1)
        return (f'<strong>{reason.capitalize()}</strong>'
                f'<span class="explain">{pos.capitalize()} · no summary</span>')
    count = o["rows"]
    return (f'<strong>{comma(o["bytes"])} <span>B</span></strong>'
            f'<span class="explain">{count} {"row" if count == 1 else "rows"} returned</span>')


def comparison():
    options, rows = [], []
    for key, (name, detail) in CASES.items():
        case = RESULTS[key]
        options.append(f'<option value="{key}">{name}</option>')
        hidden = ' hidden' if key != 'damaged' else ''
        rows.append(f'''<div data-case="{key}"{hidden}>
        {trace_table(case)}
        <div class="branches">
        <div class="branch"><h3><span class="wire"></span>Checked loop <span>or</span> try_fold</h3>{outcome(case["loop"])}</div>
        <div class="branch lossy"><h3><span class="wire"></span>map_while(Result::ok)</h3>{outcome(case["map_while"])}</div>
        </div><p class="meaning">{detail}</p>
        </div>''')
    return f'''<figure class="experiment" id="stream">
    <div class="experiment-top"><label for="input-case">Manifest</label>
    <div class="input-choice"><select id="input-case" aria-label="Manifest input">{"".join(options)}</select>{icon("down")}</div>
    <button id="counter" type="button">Compare intact file {icon("arrow")}</button></div>
    <div id="outputs" aria-live="polite">{"".join(rows)}</div>
    <figcaption>Rust output from synthetic inputs. Each subtotal comes from a separate run ending at that line. The strict report prints only a final result. <a href="#reproduce">Reproduce</a></figcaption>
    </figure>'''


def sections():
    result, current = [], "stream"
    for sheet in PAGES:
        key = sheet["key"]
        if key in TOPICS:
            current = key
        topic = f'<div class="eyebrow">{escape(TOPICS[key])}</div>' if key in TOPICS else ""
        result.append(f'''<section id="{key if key != "stream" else "prefix"}" class="sheet" data-topic="{current}">
        {topic}<h2><a href="#{key if key != "stream" else "prefix"}">{escape(sheet["title"])} {icon("link")}</a></h2>
        <p class="lead">{inline(sheet["lead"])}</p>{"".join(block(b) for b in sheet["blocks"])}</section>''')
    return "".join(result)


def sources():
    references = []
    for key, n in NUMBERS.items():
        references.append(f'<li id="ref-{n}"><span>[{n}]</span>{external(url(key), escape(SOURCES[key][0]))}</li>')
    return f'''<section class="sheet sources" id="sources" data-topic="sources">
        <div class="eyebrow">Reproducibility</div><h2>Sources and files</h2>
        <p class="lead">The examples use the Rust 2024 edition. The same compiler checked the core package under Rust 2021. Edition compatibility alone cannot establish the oldest supported compiler. {inline("[book]")}</p>
        <div id="reproduce"><h3>Run the comparison</h3>
        <p>Extract the Rust ZIP and open the <code>rust</code> directory. The first command in a Unix shell reads two intact records. The last command sends an actual invalid byte to the replay program.</p>
        <pre class="command" tabindex="0"><code>cargo run --offline --locked -q &lt; fixtures/samples.tsv
cargo test --offline --locked --all-targets
cargo test --offline --locked --doc
printf 'S01\\t24 mb\\n\\377\\n' | cargo run -q --offline --locked --example compare</code></pre>
        <p>The comparison records are precomputed. The browser runs no compiler. The PDF and source archive are embedded in this file. External documentation links require a connection.</p></div>
        <div class="delivery"><button data-file="pdf">{icon("file")} Reference guide <span>PDF</span></button>
        <button data-file="zip">{icon("download")} Rust examples <span>ZIP</span></button></div>
        <h3>Evidence and scope</h3>
        <p>Benjamin Lewis · Technical review · {DATE}. The Rust Project’s documentation defines language and library behavior. The manifest grammar, decimal units and failure policy are choices in this example. Outputs were checked with {VERSION} on Apple silicon macOS. This is a functional comparison. No timings or memory benchmarks were collected.</p>
        <p>The examples use synthetic records. The donor illustration links to the original NSCLC Atlas implementations. Code excerpts come from the Rust archive. AI tools assisted with drafting, code and verification. This review has not undergone external peer review.</p>
        <details id="source-list"><summary>Reference index <small>{len(NUMBERS)} links</small></summary>
        <ol class="references">{"".join(references)}</ol></details></section>'''


def html(pdf: bytes, archive: bytes) -> str:
    meta = json.loads((ROOT / "chapter.json").read_text())
    links = "".join(f'<a href="#{k}">{escape(v)}</a>' for k, v in TOPICS.items())
    assets = {key: {"name": Path(meta["resources"][name]).name, "data": b64encode(blob).decode("ascii")}
              for key, name, blob in [("pdf", "guide", pdf), ("zip", "examples", archive)]}
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rust fundamentals · Ownership, borrowing and streaming I/O | {AUTHOR}</title>
<meta name="author" content="{AUTHOR}">
<meta name="description" content="{escape(meta['summary'])}">
<meta property="og:title" content="Rust fundamentals · {AUTHOR}">
<meta property="og:type" content="article">
<meta property="og:description" content="{escape(meta['summary'])}">
<meta name="theme-color" content="#f8f7f1">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="data:,">
<style>{(SRC / 'reader.css').read_text()}</style>
</head>
<body>
<a class="skip" href="#main">Skip to review</a>
<header class="mast"><div class="wrap mast-inner">
<button type="button" id="contents" aria-expanded="false" aria-controls="nav" aria-label="Contents">{icon("menu")}</button>
<a class="brand" href="https://gitbenlewis.github.io/reviews/" aria-label="Benjamin Lewis · Scientific reviews">
<svg width="27" height="30" viewBox="0 0 28 32" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
<g transform="rotate(18 14 16)"><path d="M6 0c0 15 16 17 16 32M22 0C22 15 6 17 6 32M6.5 4h15M8 9h12M8 23h12M6.5 28h15"/></g></svg>{AUTHOR}</a>
<span class="mast-title">Scientific reviews</span>
<div class="tools"><button id="search-open" aria-label="Search this review">{icon("find")}<span>Search</span><kbd>/</kbd></button>
<button data-file="pdf" aria-label="Download PDF guide">{icon("file")}<span>PDF</span></button>
<button data-file="zip" aria-label="Download Rust examples ZIP">{icon("download")}<span>Rust ZIP</span></button>
</div></div></header>
<div class="wrap view">
<nav id="nav" aria-label="In this review"><div class="nav-head"><a href="#top">Rust fundamentals</a></div>{links}</nav>
<main id="main">
<div id="top" class="hero">
<div class="intro"><div class="eyebrow">{escape(meta["category"])} <i></i> Rust 2024</div>
<h1>{TITLE}</h1><p class="opening">{OPENING}</p>
<div class="signature">Technical review <span>·</span> {DATE} <span>·</span> {VERSION}</div></div>
{octets()}</div>
{comparison()}
<div class="article">{sections()}{sources()}</div>
<footer>© 2026 {AUTHOR}<a href="#top">Back to top ↑</a></footer>
</main></div>
<dialog id="finder" aria-labelledby="find-label">
<div class="dialog-title"><label id="find-label" for="query">Search Rust fundamentals</label>
<button id="dismiss" aria-label="Close search">{icon("close")}</button></div>
<input id="query" type="search" placeholder="Borrowing, overflow, E0502…" autocomplete="off">
<div id="match-count" aria-live="polite"></div><div id="matches"></div></dialog>
<div id="toast" role="status"></div>
<script id="downloads" type="application/json">{json.dumps(assets, separators=(',', ':'))}</script>
<script>{(SRC / 'reader.js').read_text()}</script>
</body>
</html>
'''
