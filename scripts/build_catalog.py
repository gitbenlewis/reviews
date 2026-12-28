"""Regenerate the homepage and README chapter lists from published chapter.json files."""

import argparse
import json
import re
from html import escape
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
PAGES = "https://gitbenlewis.github.io/reviews/"
START = "<!-- BEGIN GENERATED CHAPTERS -->"
END = "<!-- END GENERATED CHAPTERS -->"


def published():
    chapters = []
    covers = {f.name for f in (ROOT / "assets/covers").glob("*.webp") if f.is_file()}
    for path in sorted(ROOT.glob("*/chapter.json")):
        chapter = json.loads(path.read_text(encoding="utf-8"))
        if chapter["status"] != "published":
            continue
        entry = chapter["entry"]
        if not re.fullmatch(r"[^/\\]+\.html", entry):
            raise ValueError(f"{path}: entry must be an HTML filename in the chapter directory")
        # A case-insensitive local filesystem can hide a broken Pages link.
        if not any(file.name == entry and file.is_file() for file in path.parent.iterdir()):
            raise ValueError(f"{path}: missing or incorrectly capitalized entry {entry!r}")
        if chapter["artwork"] not in covers:
            raise ValueError(f"{path}: missing or incorrectly capitalized cover in assets/covers: {chapter['artwork']!r}")
        chapter["url"] = quote(path.parent.name) + "/" + ("" if entry == "index.html" else quote(entry))
        chapters.append(chapter)
    chapters.sort(key=lambda chapter: chapter["order"])
    for i, chapter in enumerate(chapters):
        chapter["loading"] = "eager" if i < 2 else "lazy"
    return chapters


def card(chapter):
    return f'''  <article data-topics="{escape(" ".join(chapter["topics"]))}" data-terms="{escape(chapter["keywords"])}">
   <img class="art" src="assets/covers/{quote(chapter["artwork"])}" alt="" width="560" height="560" loading="{chapter['loading']}">
   <div class="copy">
    <span class="kind">{escape(chapter["category"])}</span>
    <h2><a href="{chapter["url"]}">{escape(chapter["title"])}</a></h2>
    <p>{escape(chapter["summary"])}</p>
    <span class="cta" aria-hidden="true">{escape(chapter["action"])} →</span>
   </div>
  </article>'''


def markdown(text):
    return re.sub(r"([\\`*_\[\]])", r"\\\1", escape(text, quote=False))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail on stale entries without writing")
    args = parser.parse_args()
    chapters = published()
    cards = "\n".join(card(chapter) for chapter in chapters)
    links = "\n\n".join(
        f'### [{markdown(c["title"])}]({PAGES}{c["url"]})\n\n{markdown(c["summary"])}'
        for c in chapters
    )
    updates = {}
    for name, content in (("index.html", cards), ("README.md", "\n" + links + "\n")):
        path = ROOT / name
        original = path.read_text(encoding="utf-8")
        if original.count(START) != 1 or original.count(END) != 1 or original.index(END) < original.index(START):
            raise ValueError(f"Check generated chapter markers in {name}")
        replacement = original.split(START)[0] + START + "\n" + content + "\n" + END + original.split(END)[1]
        if original != replacement:
            updates[path] = replacement
    if args.check and updates:
        raise SystemExit("Stale chapter lists in " + ", ".join(p.name for p in updates) + ". Run python scripts/build_catalog.py")
    for path, text in updates.items():
        path.write_text(text, encoding="utf-8")
    print(f"Catalog verified for {len(chapters)} published chapters.")


if __name__ == "__main__":
    main()
