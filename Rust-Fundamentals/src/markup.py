"""Shared inline text, source order and figure data."""

from collections.abc import Iterator
import re

from .review import PAGES, RUST
from .sources import SOURCES

TOKEN = re.compile(r"`([^`]+)`|\[([a-z]+)\]")


def tokens(text: str) -> Iterator[tuple[str, str]]:
    last = 0
    for match in TOKEN.finditer(text):
        if last < match.start():
            yield "text", text[last:match.start()]
        if match[1]:
            yield "code", match[1]
        else:
            yield "cite", match[2]
        last = match.end()
    if last < len(text):
        yield "text", text[last:]


def passages(sheet):
    yield sheet["lead"]
    for b in sheet["blocks"]:
        if isinstance(b, str):
            yield b
        elif b[0] == "note":
            yield b[2]
        elif b[0] == "table":
            for row in (b[1], *b[2]):
                yield from row


def source_index():
    keys = {"book": 1}
    for sheet in PAGES:
        for passage in passages(sheet):
            for kind, key in tokens(passage):
                if kind == "cite":
                    if key not in SOURCES:
                        raise ValueError(f"Unknown reference {key}")
                    keys.setdefault(key, len(keys) + 1)
    return keys


NUMBERS = source_index()
RATES = [
    ("Donor A", "1 / 2", 0.5),
    ("Donor B", "9 / 90", 0.1),
    ("Pooled", "10 / 92", 10 / 92),
    ("Donor mean", "(0.5 + 0.1) / 2", (0.5 + 0.1) / 2),
]


def program(key, side):
    return (RUST / "diagnostics" / key / (side + ".rs")).read_text().rstrip()


def diagnostic_source(key):
    if key == "edition":
        return "https://doc.rust-lang.org/edition-guide/rust-2024/match-ergonomics.html"
    return f"https://doc.rust-lang.org/error_codes/{key}.html"
