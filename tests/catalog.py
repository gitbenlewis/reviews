"""Check published URLs and exercise draft promotion without editing the working tree."""

import json
import re
import shutil
import subprocess
import sys
import tempfile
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
    for url in ("AML-Atlas/", "MDS-Atlas/", "p53-atlas/", "clinical_trial_data/CDISC_Interactive_Masterclass.html",
                "Ras-atlas/", "FTI-Atlas/"):
        assert url in cards, f"Missing published chapter URL: {url}"
    return cards


def main():
    original = check_links(ROOT)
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
