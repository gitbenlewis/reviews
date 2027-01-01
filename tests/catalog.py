"""Check published URLs and exercise draft promotion without editing the working tree."""

import json
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES = "https://gitbenlewis.github.io/reviews/"


def check_links(folder):
    html = (folder / "index.html").read_text(encoding="utf-8")
    cards = re.findall(r'<h2><a href="([^"]+)">', html)
    covers = re.findall(r'<img class="art" src="([^"]+)"', html)
    assert len(cards) == len(covers) == len(set(covers)), "Each review needs a distinct cover"
    headings = re.findall(r"^### \[.*\]\((.+)\)$", (folder / "README.md").read_text(encoding="utf-8"), re.M)
    assert headings == [PAGES + url for url in cards]
    schema = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)[1])
    listing = schema["mainEntity"]
    assert listing["numberOfItems"] == len(cards)
    assert [entry["url"] for entry in listing["itemListElement"]] == headings
    paths = html.split('<!-- BEGIN GENERATED PATHS -->')[1].split('<!-- END GENERATED PATHS -->')[0]
    assert set(re.findall(r'<li><a href="([^"]+)"', paths)) <= set(cards)
    shortcuts = re.findall(r'<a href="([^"]+?)#[^"]+">', html.split('<!-- BEGIN GENERATED COMPARISONS -->')[1]
                           .split('<!-- END GENERATED COMPARISONS -->')[0])
    assert set(shortcuts) <= set(cards)
    library = html.split('<!-- BEGIN GENERATED DOWNLOADS -->')[1].split('<!-- END GENERATED DOWNLOADS -->')[0]
    downloads = re.findall(r'href="([^"]+)" download=', library)
    published = [path for path in folder.glob("*/chapter.json") if json.loads(path.read_text())["status"] == "published"]
    expected = [p.parent.name + "/" + name for p in published
                for name in json.loads(p.read_text()).get("resources", {}).values()]
    assert sorted(downloads) == sorted(expected)
    assert not re.search(r'agent_files|\.PLAN\.md|/Users/|localhost|127\.0\.0\.1', html)
    for source in re.findall(r'href="([^"]+)" download=', html):
        assert source in downloads and (folder / source).is_file()
    for url in ("AML-Atlas/", "MDS-Atlas/", "p53-atlas/", "clinical_trial_data/CDISC_Interactive_Masterclass.html",
                "Ras-atlas/", "FTI-Atlas/"):
        assert url in cards, f"Missing published chapter URL: {url}"
    return cards


def main():
    original = check_links(ROOT)
    for chapter in ROOT.glob("*/chapter.json"):
        meta = json.loads(chapter.read_text())
        if meta["status"] != "published":
            continue
        if meta.get("format") == "atlas" or chapter.parent.name in {"AML-Atlas", "MDS-Atlas", "p53-atlas"}:
            url = PAGES + chapter.parent.name + "/"
            title = escape(meta["title"]) + " · Benjamin Lewis"
            with (chapter.parent / meta["entry"]).open(encoding="utf-8") as page:
                head = page.read(8192).split("</head>")[0]
            assert f"<title>{title}</title>" in head
            assert f'<link rel="canonical" href="{url}">' in head
            assert '<meta name="author" content="Benjamin Lewis">' in head
            assert f'<meta name="description" content="{escape(meta["summary"])}">' in head
            for prop, value in {"title": title, "description": escape(meta["summary"]), "url": url,
                                "image": PAGES + "assets/covers/" + meta["artwork"]}.items():
                assert f'<meta property="og:{prop}" content="{value}">' in head, (chapter, prop)
            assert re.search(r'<meta property="og:image:alt" content="[^"]+">', head)
        for kind, name in meta.get("resources", {}).items():
            asset = chapter.parent / name
            if asset.suffix == ".zip":
                with zipfile.ZipFile(asset) as archive:
                    assert archive.testzip() is None, name
                    if kind in ("examples", "practice"):
                        members = archive.namelist()
                        languages = set()
                        if any(n.endswith(".py") and not n.endswith("python_rust.py") for n in members):
                            languages.add("Python")
                        if any(n.endswith(".R") for n in members):
                            languages.add("R")
                        if any(n.endswith("rust/src/main.rs") for n in members):
                            languages.add("Rust")
                        if any(n.endswith("python_rust.py") for n in members):
                            assert any(n.endswith("rust/bindings/src/lib.rs") for n in members), name
                            languages.add("Python + Rust")
                        assert languages == set(meta["exampleLanguages"]), (name, languages)

                    assert not any("agent_files" in n or n.endswith(".PLAN.md") for n in archive.namelist())
            elif asset.suffix == ".pdf":
                with asset.open("rb") as reader:
                    assert reader.read(5) == b"%PDF-", name
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root / "scripts").mkdir()
        shutil.copyfile(ROOT / "scripts/build_catalog.py", root / "scripts/build_catalog.py")
        covers = root / "assets/covers"
        shutil.copytree(ROOT / "assets/covers", covers)
        outputs = (root / "index.html", root / "README.md")
        for path in outputs:
            shutil.copyfile(ROOT / path.name, path)
        for path in ROOT.glob("*/chapter.json"):
            data = json.loads(path.read_text(encoding="utf-8"))
            if data["status"] == "published":
                target = root / path.parent.name
                target.mkdir()
                shutil.copyfile(path, target / path.name)
                (target / Path(data["entry"]).name).touch()
                for name in data.get("resources", {}).values():
                    asset = target / name
                    asset.parent.mkdir(parents=True, exist_ok=True)
                    # The library lists release sizes. No file contents are needed in this fixture.
                    with asset.open("wb") as out:
                        out.truncate((path.parent / name).stat().st_size)

        def build(*args, failure=""):
            result = subprocess.run([sys.executable, "-B", "scripts/build_catalog.py", *args],
                                    cwd=root, capture_output=True, text=True)
            if failure:
                assert result.returncode and failure in result.stderr, result.stderr
            else:
                assert result.returncode == 0, result.stderr

        baseline = [path.read_bytes() for path in outputs]
        folder = root / "Example-Review"
        shutil.copytree(ROOT / "templates/chapter", folder)
        build("--check")
        build()
        assert [path.read_bytes() for path in outputs] == baseline, "Draft changed the catalog"

        metadata = folder / "chapter.json"
        data = json.loads(metadata.read_text(encoding="utf-8"))
        data.update(status="published", title="Review [A] & <B>", order=-1)
        metadata.write_text(json.dumps(data), encoding="utf-8")
        build("--check", failure="missing or incorrectly capitalized cover")
        misnamed = covers / data["artwork"].capitalize()
        misnamed.touch()
        build("--check", failure="missing or incorrectly capitalized cover")
        misnamed.rename(covers / data["artwork"])
        build("--check", failure="Stale chapter lists")
        assert [path.read_bytes() for path in outputs] == baseline, "--check modified the catalog"
        build()
        assert check_links(root) == ["Example-Review/", *original]
        assert "Review [A] &amp; &lt;B&gt;" in outputs[0].read_text(encoding="utf-8")
        assert r"Review \[A\] &amp; &lt;B&gt;" in outputs[1].read_text(encoding="utf-8")
        build("--check")
        data["resources"] = {"guide": "agent_files/private.pdf"}
        metadata.write_text(json.dumps(data), encoding="utf-8")
        build(failure="invalid guide release path")
        data["resources"] = {"guide": "Study.pdf"}
        metadata.write_text(json.dumps(data), encoding="utf-8")
        (folder / "study.pdf").touch()
        build(failure="incorrectly capitalized download")
        (folder / "study.pdf").rename(folder / "Study.pdf")
        build()
        assert "Example-Review/Study.pdf" in outputs[0].read_text(encoding="utf-8")
        data["exampleLanguages"] = ["Rust"]
        metadata.write_text(json.dumps(data), encoding="utf-8")
        build(failure="exampleLanguages")
        data["status"] = "draft"
        metadata.write_text(json.dumps(data), encoding="utf-8")
        build()
        assert [path.read_bytes() for path in outputs] == baseline, "Draft left a published download or schema entry"
        data["status"] = "published"
        data["entry"] = "Index.html"
        metadata.write_text(json.dumps(data), encoding="utf-8")
        build(failure="incorrectly capitalized entry")
        for entry in ("../index.html", "chapter.json"):
            data["entry"] = entry
            metadata.write_text(json.dumps(data), encoding="utf-8")
            build(failure="entry must be an HTML filename")
    print("Catalog URLs, draft isolation, publication, escaping, ordering and filename case verified.")


if __name__ == "__main__":
    main()
