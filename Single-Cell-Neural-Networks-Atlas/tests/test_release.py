"""Verify the reader, offline computations, reference guide and downloadable evidence."""
import base64
import csv
import io
import json
from pathlib import Path
from statistics import mean
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from build import META, build
from export import REPRODUCE, SCRIPTS, citations, load


class ReleaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.d=load()
        cls.files=META["resources"]

    def test_reader_and_rebuild(self):
        for rel,expected in build(self.d).items():
            path=ROOT/rel
            self.assertTrue(path.read_bytes()==expected,f"Stale file {rel}")
        text=(ROOT/"index.html").read_text(encoding="utf-8")
        raw=text.split('<script id="records" type="application/json">')[1].split("</script>")[0]
        parsed=json.loads(raw)
        downloads=parsed.pop("downloads")
        self.assertTrue(parsed==self.d)
        self.assertEqual({r["key"] for r in downloads},set(self.files)-{"offline"})
        for f in downloads:
            path=ROOT/self.files[f["key"]]
            self.assertEqual(path.name,f["file"])
            self.assertEqual(f["size"],path.stat().st_size)
            self.assertTrue(base64.b64decode(f["data"],validate=True)==path.read_bytes(),f["key"])
        self.assertNotIn(str(ROOT),text)
        self.assertNotRegex(text,r'(?:src|href)="(?:file:|/Users/)|<script[^>]+src=')

    def test_aggregates_and_provenance(self):
        with ZipFile(ROOT/self.files["evidence"]) as z:
            def rows(name):
                return list(csv.DictReader(io.StringIO(z.read(name+".csv").decode())))
            self.assertIsNone(z.testzip())
            plain={"README.md","methods.md","cohort.json","runtime.json","reference.json"}
            tables={"models","comparisons","sources","notes","calculations","packages","metrics","contrasts",
                    "label_counts","checks","markers","costs","common_labels","bins"}
            self.assertCountEqual(z.namelist(),plain|{t+".csv" for t in tables})
            self.assertEqual(rows("sources"),citations(self.d))
            for k in ("cohort","runtime","reference"):
                self.assertEqual(json.loads(z.read(k+".json")),self.d[k])
            for k in ("models","comparisons","notes","calculations","packages"):
                self.assertEqual([r.get("id",r.get("name")) for r in rows(k)],
                                 [r.get("id",r.get("name")) for r in self.d[k]])
            for k in ("metrics","contrasts","label_counts","checks","markers","costs"):
                for actual,expected in zip(rows(k),self.d["results"][k],strict=True):
                    self.assertEqual({x:v for x,v in actual.items() if v},
                                     {x:str(v) for x,v in expected.items() if x!="bins" and v is not None})
            for r in rows("bins"):
                self.assertLessEqual(int(r["correct"]),int(r["cells"]))
                self.assertLess(float(r["low"]),float(r["high"]))
            self.assertEqual(sum(int(r["cells"]) for r in rows("bins")),
                             sum(r["known"] for r in self.d["results"]["metrics"]))
            self.assertEqual([r["label"] for r in rows("common_labels")],self.d["results"]["common"])
            for name in z.namelist():
                self.assertNotIn(str(ROOT),z.read(name).decode())

    def test_extracted_scripts_offline(self):
        files={"README.md","expected.txt","examples/label_counts.csv","examples/markers.csv"}
        files.update("examples/"+r for r in SCRIPTS)
        files.update("analysis/"+r for r in REPRODUCE)
        with TemporaryDirectory() as name, ZipFile(ROOT/self.files["examples"]) as z:
            self.assertIsNone(z.testzip())
            self.assertCountEqual(z.namelist(),files)
            z.extractall(name)
            with ZipFile(ROOT/self.files["evidence"]) as evidence:
                for k in ("label_counts.csv","markers.csv"):
                    self.assertTrue(z.read("examples/"+k)==evidence.read(k))
            for f in files:
                self.assertNotIn(str(ROOT),z.read(f).decode())
            for f in REPRODUCE:
                self.assertEqual(z.read("analysis/"+f),(ROOT/"analysis"/f).read_bytes())
            # Run from elsewhere with site packages disabled and fail on any socket operation.
            launch="""import runpy,sys
def local(event,args):
    if event.startswith('socket.'):
        raise RuntimeError(event)
sys.addaudithook(local)
runpy.run_path(sys.argv[1],run_name='__main__')
"""
            actual=b"".join(subprocess.check_output(
                [sys.executable,"-I","-S","-B","-c",launch,str(Path(name)/"examples"/k)],cwd=name)
                for k in SCRIPTS)
            self.assertEqual(z.read("expected.txt"),actual)
            self.assertEqual(actual,(ROOT/"examples/expected.txt").read_bytes())

    def test_guide_links_and_results(self):
        from pypdf import PdfReader
        pdf=PdfReader(ROOT/self.files["guide"])
        text=[p.extract_text() for p in pdf.pages]
        self.assertEqual(pdf.metadata.author,"Benjamin Lewis")
        self.assertTrue(all("Benjamin Lewis" in t and "31 Dec 2026" in t for t in text))
        self.assertNotRegex("\n".join(text),r"\x00|�|/Users/|file:///")
        for m in self.d["models"]:
            self.assertTrue(any(all(name in t for name in m["classes"]) for t in text),m["name"])
        def destinations(entries):
            for item in entries:
                if isinstance(item,list):
                    yield from destinations(item)
                else:
                    yield pdf.get_destination_page_number(item)
        self.assertEqual(list(destinations(pdf.outline)),list(range(len(text))))
        uris=set()
        targets={p.indirect_reference.idnum for p in pdf.pages}
        for page in pdf.pages:
            for annot in page.get("/Annots",[]):
                link=annot.get_object()
                x1,y1,x2,y2=link["/Rect"]
                self.assertTrue(0<=x1<x2<=page.mediabox.width and 0<=y1<y2<=page.mediabox.height)
                if "/A" in link:
                    uris.add(str(link["/A"]["/URI"]))
                else:
                    self.assertIn(link["/Dest"][0].idnum,targets)
        expected={r["url"] for r in citations(self.d)+self.d["packages"]}
        expected.update(r["metadata"] for r in self.d["packages"])
        self.assertEqual(uris,expected)
        for method in ("pca","scvi","scanvi","majority"):
            score=mean(q["f1"] for q in self.d["results"]["metrics"]
                       if q["kind"]=="donor" and q["method"]==method)
            self.assertIn(f"{score:.4f}",text[0])
        def content(heading):
            return next(page for page in text if heading in page)
        coverage=content("Why the label set reverses a result")
        for method in ("scvi","scanvi"):
            rows=[q for q in self.d["results"]["metrics"] if q["kind"]=="donor"]
            by={(r["fold"],r["method"]):r for r in rows}
            a,b=[],[]
            for r in rows:
                if r["method"]!=method:
                    continue
                ref=by[r["fold"],"pca"]
                shared=(r["common_f1"]-ref["common_f1"])*r["common_n"]/r["classes"]
                a.append(shared)
                b.append(r["f1"]-ref["f1"]-shared)
            for contribution in (mean(a),mean(b)):
                self.assertIn(f"{contribution:+.4f}",coverage)
        for method in ("total","mean","ridge"):
            markers=self.d["results"]["markers"]
            self.assertIn(f"{mean(v[method] for v in markers):.4f}",content("Predicting a hidden antibody panel"))
            pooled=(sum(v[method+"_rmse"]**2*v["n"] for v in markers)/sum(v["n"] for v in markers))**.5
            self.assertIn(f"{pooled:.3f}",content("CD71 changes the pooled result"))
        for r in self.d["runtime"]["probabilities"]:
            if r["x"]==0:
                self.assertIn(f"{r['probability']:.5f}",content("The cost of a zero"))
