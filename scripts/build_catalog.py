"""Build the public library and README from published chapter metadata."""

import argparse
import json
import re
from collections import Counter
from datetime import datetime
from html import escape
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
PAGES = "https://gitbenlewis.github.io/reviews/"
TOPICS = {
    "cancer": "Cancer biology", "blood": "Hematology", "immunity": "Immunology",
    "neuro": "Neuroscience", "genes": "Genetics & genomics", "pharma": "Molecular pharmacology",
    "clinical": "Clinical research", "statistics": "Statistics & ML", "computing": "Scientific computing",
}
# Short card label, download label, icon, allowed release files relative to a chapter.
RESOURCES = {
    "guide": ("PDF", "PDF guide", "page", r"(?:output/pdf/)?[\w.-]+\.pdf"),
    "evidence": ("Data", "Evidence tables", "table", r"output/data/[\w.-]+-evidence\.zip"),
    "examples": ("Code", "Worked examples", "code", r"output/data/[\w.-]+-examples\.zip"),
    "trials": ("Trials", "Trial data", "table", r"[\w.-]+\.csv"),
    "practice": ("Practice", "Practice files", "code", r"data/[\w.-]+\.zip"),
    "offline": ("Offline", "Offline reader", "download", r"[\w.-]+\.(?:html|zip)"),
}
PATHS = [
    ("Cell signaling and targeted therapy",
     "Start at a cell surface receptor. Follow the signal into the cell, then ask where a drug could act.",
     [("RTK-Atlas", "Start with KIT and its ligand."),
      ("Ras-atlas", "Trace the RAS molecular switch."),
      ("FTI-Atlas", "Compare ways to disrupt protein processing."),
      ("GIST-Atlas", "Return to KIT in a tumor that develops resistance.")]),
    ("From chromatin to single cells",
     "Work from a stretch of DNA to a gene network, then compare what individual blood cells reveal.",
     [("Chromatin-Atlas", "Read accessibility and histone tracks at one locus."),
      ("GRN-Atlas", "Test how much evidence supports a regulatory link."),
      ("Single-Cell-Trajectory-Atlas", "Compare predicted cell fates with observed lineages."),
      ("MDS-Atlas", "Change the number of sampled cells and watch a clone appear or disappear.")]),
    ("How to read a clinical trial",
     "Follow a result back to its study population, source records and analysis.",
     [("AML-Atlas", "Compare the groups used to report response."),
      ("clinical_trial_data", "Build an analysis dataset from a fictional trial."),
      ("CRC-Atlas", "Compare endpoints, timing and follow-up across studies.")]),
    ("Where a tumor sample comes from",
     "Explore what changes when a biopsy captures a different cell mixture, tumor region or point in time.",
     [("PDAC-Atlas", "Examine the mixture of tumor and surrounding cells."),
      ("RCC-Atlas", "Compare three regions of the same tumor."),
      ("NSCLC-Atlas", "Trace resistance across sites and time.")]),
]


def has_file(folder, relative):
    # A case-insensitive local filesystem can hide a broken Pages link.
    for part in Path(relative).parts:
        if not folder.is_dir() or not any(item.name == part for item in folder.iterdir()):
            return False
        folder = folder / part
        if folder.is_symlink():
            return False
    return folder.is_file()


def published():
    chapters = []
    for path in sorted(ROOT.glob("*/chapter.json")):
        if path.parent.name == "agent_files" or path.parent.is_symlink() or path.is_symlink():
            continue
        chapter = json.loads(path.read_text(encoding="utf-8"))
        if chapter["status"] != "published":
            continue
        entry = chapter["entry"]
        if not re.fullmatch(r"[^/\\]+\.html", entry):
            raise ValueError(f"{path}: entry must be an HTML filename in the chapter directory")
        if not has_file(path.parent, entry):
            raise ValueError(f"{path}: missing or incorrectly capitalized entry {entry!r}")
        art = chapter["artwork"]
        if not re.fullmatch(r"[\w.-]+\.webp", art) or not has_file(ROOT / "assets/covers", art):
            raise ValueError(f"{path}: missing or incorrectly capitalized cover in assets/covers: {art!r}")
        if not chapter["topics"] or set(chapter["topics"]) - TOPICS.keys():
            raise ValueError(f"{path}: select at least one valid catalog topic")
        for kind, name in chapter.get("resources", {}).items():
            if kind not in RESOURCES or not re.fullmatch(RESOURCES[kind][3], name):
                raise ValueError(f"{path}: invalid {kind} release path {name!r}")
            if not has_file(path.parent, name):
                raise ValueError(f"{path}: missing or incorrectly capitalized download {name!r}")
        languages = chapter.get("exampleLanguages", [])
        has_examples = bool({"examples", "practice"} & chapter.get("resources", {}).keys())
        if (not isinstance(languages, list) or bool(languages) != has_examples
                or any(lang not in ("Python", "R", "Rust", "Python + Rust") for lang in languages)
                or len(set(languages)) != len(languages)):
            raise ValueError(f"{path}: provide unique exampleLanguages only for examples or practice downloads")
        chapter["folder"] = path.parent.name
        chapter["url"] = quote(path.parent.name) + "/" + ("" if entry == "index.html" else quote(entry))
        # Older chapters can be promoted without fabricating missing release dates.
        chapter.setdefault("format", {"Explore the atlas": "atlas", "Open course": "course",
                                      "Open exercise": "exercise"}.get(chapter["action"], "review"))
        chapter.setdefault("resources", {})
        chapter.setdefault("added", "")
        chapter.setdefault("updated", chapter["added"])
        for stamp in ("added", "updated"):
            if chapter[stamp]:
                datetime.strptime(chapter[stamp], "%Y-%m-%dT%H:%M:%SZ")
        if chapter["updated"] < chapter["added"]:
            raise ValueError(f"{path}: updated precedes added")
        chapters.append(chapter)
    chapters.sort(key=lambda chapter: chapter["order"])
    for i, chapter in enumerate(chapters):
        chapter["loading"] = "eager" if i < 2 else "lazy"
    return chapters


def icon(name):
    return f'<svg class="icon" aria-hidden="true"><use href="#i-{name}"/></svg>'


def download_link(c, kind, compact=False):
    short, long, graphic, _ = RESOURCES[kind]
    name = c["resources"][kind]
    path = Path(name)
    url = quote(c["folder"]) + "/" + quote(name)
    filename = c["folder"] + ".html" if path.name == "index.html" else path.name
    ext = path.suffix[1:].upper()
    languages = c["exampleLanguages"] if kind in ("practice", "examples") else []
    if languages:
        long += " · " + ", ".join(languages)
    detail = f"{long} ({ext})" if kind != "guide" else long
    caption = escape(short if compact else long)
    if not compact:
        size = (ROOT / c["folder"] / name).stat().st_size
        human = f"{size / 1_000_000:.1f} MB" if size >= 1_000_000 else f"{max(1, round(size / 1_000))} kB"
        caption += f'<small>{ext} · {human}</small>'
    if compact and short.casefold() not in detail.casefold():
        detail = f"{short} · {detail}"
    label = escape(f'Download {detail} for {c["title"]}')
    tags = " ".join(languages)
    if "Python + Rust" in languages:
        tags += " PyO3"
    metadata = f' data-languages="{escape(tags)}"' if tags else ""
    return (f'<a class="file" data-kind="{kind}"{metadata} href="{url}" download="{escape(filename)}" '
            f'aria-label="{label}" title="{label}">{icon(graphic)}<span>{caption}</span></a>')


def card(chapter):
    c = chapter
    kinds = [k for k in c["resources"] if k != "offline"] or list(c["resources"])
    files = "\n     ".join(download_link(c, k, compact=True) for k in kinds)
    if "activity" in c:
        label, fragment = c["activity"]
        if not re.fullmatch(r"[a-z0-9-]+", fragment):
            raise ValueError(f"Invalid activity link for {c['folder']}")
        files += (f'\n     <a class="file activity" href="{c["url"]}#{fragment}" '
                  f'aria-label="{escape(label)} in {escape(c["title"])}">{icon("exercise")}{escape(label)}</a>')
    if c["folder"] == "clinical_trial_data":
        files += ('\n     <a class="file" href="https://github.com/gitbenlewis/reviews/tree/main/clinical_trial_data#start-here" '
                  'aria-label="Clinical trial data course notes on GitHub">' + icon("book") + 'Notes</a>')
    return f'''  <article data-topics="{" ".join(c["topics"])}" data-terms="{escape(c["keywords"])}" data-format="{c["format"]}" data-added="{c["added"]}" data-updated="{c["updated"]}">
   <img class="art" src="assets/covers/{quote(c["artwork"])}" alt="" width="560" height="560" loading="{c["loading"]}">
   <div class="kind">{escape(c["category"])}<time hidden datetime="{c["added"]}"></time></div>
   <h2><a href="{c["url"]}">{escape(c["title"])}</a></h2>
   <p>{escape(c["summary"])}</p>
   <div class="actions">
    <span class="cta" aria-hidden="true">{escape(c["action"])} {icon("arrow")}</span>
    <div class="files">
     {files}
    </div>
   </div>
  </article>'''


def download_row(c):
    files = "\n    ".join(download_link(c, k) for k in c["resources"])
    return f'''  <div class="release">
   <h3><a href="{c["url"]}">{escape(c["title"])}</a></h3>
   <div class="files">
    {files}
   </div>
  </div>'''


def reading_paths(chapters):
    published_by_folder = {c["folder"]: c for c in chapters}
    for title, intro, steps in PATHS:
        if not all(folder in published_by_folder for folder, _ in steps):
            continue
        rows = []
        for folder, note in steps:
            c = published_by_folder[folder]
            rows.append(f'    <li><a href="{c["url"]}">{escape(c["title"])}</a> <span>{escape(note)}</span></li>')
        src = quote(published_by_folder[steps[0][0]]["artwork"])
        yield (f'  <section class="path">\n   <img width="92" height="92" src="assets/covers/{src}" alt="" loading="lazy">\n'
               f'   <h3>{escape(title)}</h3>\n   <p>{escape(intro)}</p>\n   <ol>\n' +
               "\n".join(rows) + '\n   </ol>\n  </section>')


def topic_controls(chapters):
    used = {key for c in chapters for key in c["topics"]}
    topics = {"": "All topics", **{k: v for k, v in TOPICS.items() if k in used}}
    buttons = "\n    ".join(
        f'<button type="button" aria-pressed="{str(not key).lower()}" data-topic="{key}">{escape(label)}</button>'
        for key, label in topics.items())
    compact = {"pharma": "Pharmacology", "genes": "Genomics"}
    options = "".join(f'<option value="{key}">{escape(compact.get(key, label))}</option>'
                      for key, label in topics.items())
    return (f'   <div class="topics" role="group" aria-label="Filter by topic">\n    {buttons}\n   </div>\n'
            f'   <label class="choice mobile-topic">{icon("filter")}<select id="topic" aria-label="Filter by topic">'
            f'{options}</select>{icon("chevron")}</label>')


def stats(chapters):
    names = {"atlas": "interactive atlas", "review": "standalone review", "course": "practical course",
             "exercise": "exercise"}
    counts = Counter(c["format"] for c in chapters)
    if counts.keys() - names.keys():
        raise ValueError("Unknown chapter format")
    phrases = []
    for key, label in names.items():
        n = counts[key]
        if n:
            suffix = "" if n == 1 else ("es" if key == "atlas" else "s")
            adjective, _, noun = label.rpartition(" ")
            modifier = f'<span class="descriptor">{adjective} </span>' if adjective else ""
            phrases.append(f'<span>{n} {modifier}{noun}{suffix}</span>')
    return '  <p class="subtitle">' + " ".join(phrases) + '</p>'


def structured_data(chapters):
    entries = [{"@type": "ListItem", "position": pos, "name": c["title"], "url": PAGES + c["url"],
                "image": PAGES + "assets/covers/" + quote(c["artwork"])}
               for pos, c in enumerate(chapters, 1)]
    schema = {"@context": "https://schema.org", "@type": "CollectionPage",
              "name": "Scientific reviews", "url": PAGES, "inLanguage": "en",
              "author": {"@type": "Person", "name": "Benjamin Lewis"},
              "mainEntity": {"@type": "ItemList", "numberOfItems": len(entries), "itemListElement": entries}}
    data = json.dumps(schema, ensure_ascii=False, indent=2).replace("<", "\\u003c")
    return '<script type="application/ld+json">\n' + data + '\n</script>'


def markdown(text):
    return re.sub(r"([\\`*_\[\]])", r"\\\1", escape(text, quote=False))


def replace_block(source, name, block, filename):
    start = f"<!-- BEGIN GENERATED {name} -->"
    end = f"<!-- END GENERATED {name} -->"
    if source.count(start) != 1 or source.count(end) != 1 or source.index(end) < source.index(start):
        raise ValueError(f"Check generated {name.lower()} markers in {filename}")
    return source.split(start)[0] + start + "\n" + block + "\n" + end + source.split(end)[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="fail on stale entries without writing")
    args = parser.parse_args()
    chapters = published()
    releases = sorted((c for c in chapters if c["resources"]), key=lambda c: c["title"].casefold())
    count = sum(len(c["resources"]) for c in releases)
    latest = max((c["updated"] for c in chapters), default="")[:10]
    updated = ""
    if latest:
        month = datetime.fromisoformat(latest).strftime("%B %Y")
        updated = f'  <span>Last updated <time datetime="{latest}">{month}</time></span>'
    blocks = {
        "SCHEMA": structured_data(chapters),
        "STATS": stats(chapters),
        "TOPICS": topic_controls(chapters),
        "CHAPTERS": "\n".join(card(c) for c in chapters),
        "PATHS": "\n".join(reading_paths(chapters)),
        "DOWNLOADS": "\n".join(download_row(c) for c in releases),
        "UPDATED": updated,
    }
    links = "\n\n".join(f'### [{markdown(c["title"])}]({PAGES}{c["url"]})\n\n{markdown(c["summary"])}'
                        for c in chapters)
    updates = {}
    for name, fields in (("index.html", blocks), ("README.md", {"CHAPTERS": "\n" + links + "\n"})):
        path = ROOT / name
        original = replacement = path.read_text(encoding="utf-8")
        for key, body in fields.items():
            replacement = replace_block(replacement, key, body, name)
        if original != replacement:
            updates[path] = replacement
    if args.check and updates:
        raise SystemExit("Stale chapter lists in " + ", ".join(p.name for p in updates) + ". Run python scripts/build_catalog.py")
    for path, text in updates.items():
        path.write_text(text, encoding="utf-8")
    print(f"Catalog verified for {len(chapters)} published chapters and {count} downloads.")


if __name__ == "__main__":
    main()
