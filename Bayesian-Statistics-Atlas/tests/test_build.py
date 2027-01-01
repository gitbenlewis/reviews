"""Structural, provenance and package tests. No external packages or writes needed."""
import base64
import csv
from io import StringIO
import json
from pathlib import Path
import re
import sys
import unittest
from zipfile import ZipFile

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import build
from analysis import derive


class ReviewData(unittest.TestCase):
    def setUp(self):
        self.data=build.content()

    def test_links_and_interpretations(self):
        data=self.data
        self.assertEqual([l["id"] for l in data["lessons"]],list(range(1,37)))
        self.assertEqual([l["id"] for l in data["labs"]],list(range(1,13)))
        self.assertEqual(set(map(str,range(1,13))),{r["id"] for r in data["exercises"]})
        for row in data["exercises"]:
            for label in ("question", "try"):
                self.assertTrue(row[label].strip())
                self.assertNotIn("?",row[label])
        self.assertEqual({n for c in data["cases"] for n,_ in c["steps"]},set(range(1,13)))
        self.assertEqual(len({t["term"].casefold() for t in data["terms"]}),len(data["terms"]))
        self.assertTrue(all(1<=t["lesson"]<=36 and t["definition"].strip() for t in data["terms"]))
        sources={s["id"] for s in data["sources"]}
        self.assertEqual([r["lab"] for r in data["figures"]],[l["id"] for l in data["labs"]])
        seen=set()
        for s in data["sources"]:
            for c in s["claims"]:
                self.assertNotIn(c["id"],seen)
                seen.add(c["id"])
                self.assertTrue(c["url"].startswith("https://"))
                self.assertNotIn("`",c["locator"])
                self.assertTrue(all(c[k].strip() for k in ("claim","locator","ref","year","kind")))
        for l in data["lessons"]+data["labs"]:
            self.assertTrue(l["refs"] and set(l["refs"])<=sources)
        for topic in data["lessons"]:
            self.assertTrue(topic["formula"] and topic["terms"] and topic["worked"] and topic["pitfall"])
            self.assertNotIn("quiz",topic)
            self.assertNotIn("?",topic["title"]+topic["intro"])
        for row in data["cases"]+data["labs"]:
            self.assertTrue(row["heading"].strip())
            self.assertNotIn("?",row["heading"])

    def test_rebuild_and_embedded_downloads(self):
        meta=build.load("chapter.json")
        for rel,body in build.outputs().items():
            self.assertTrue((ROOT/rel).read_bytes()==body,f"Stale output {rel}")
        content=(ROOT/meta["entry"]).read_text()
        raw=re.search(r"<script>const DATA=(.+?);</script>",content).group(1)
        data=json.loads(raw)
        downloads=data.pop("downloads")
        self.assertTrue(data==self.data)
        self.assertEqual(set(downloads),{"guide","evidence","examples"})
        for k,d in downloads.items():
            path=ROOT/meta["resources"][k]
            self.assertEqual(d["name"],path.name)
            self.assertEqual(d["size"],path.stat().st_size)
            self.assertTrue(base64.b64decode(d["data"],validate=True)==path.read_bytes())
        canonical = '<link rel="canonical" href="https://gitbenlewis.github.io/reviews/Bayesian-Statistics-Atlas/">'
        self.assertEqual(content.count(canonical), 1)
        self.assertNotRegex(content.replace(canonical, ''),r'(?i)<(?:link|script|img)\b[^>]+(?:src|href)=["\x27]https?://')
        self.assertNotRegex(content,"agent_files/|/Users/|\\.PLAN\\.md|127\\.0\\.0\\.1")

    def test_zip_allowlists(self):
        meta=build.load("chapter.json")
        evidence=set(build.EVIDENCE)|{f"data/{k}.json" for k in build.DATA}
        evidence.remove("methods/README.md")
        evidence.add("README.md")
        evidence|={f"tables/{k}.csv" for k in ("units","terms","labs","figures","cases","exercises","claims",
                                               "lessons","arms","diagnostics","checkpoints")}
        examples={"examples/"+k for k in (*build.atlas_examples.NATIVE,*build.EXTRAS)}|{"data/exercises.json"}
        for kind,allow in (("examples",examples),("evidence",evidence)):
            with ZipFile(ROOT/meta["resources"][kind]) as z:
                self.assertIsNone(z.testzip())
                self.assertEqual(set(z.namelist()),allow)
                self.assertEqual(len(z.namelist()),len(allow))
                for name in z.namelist():
                    body=z.read(name)
                    self.assertFalse(any(s in body for s in (b"/Users/",b"agent_files/",b".PLAN.md",b"LUMEN-301-001,")),name)
                    if name.startswith("tables/"):
                        records=list(csv.DictReader(StringIO(body.decode("utf-8"))))
                        self.assertTrue(records and all(None not in r and None not in r.values() for r in records))
                    else:
                        ref="methods/README.md" if name=="README.md" else name
                        self.assertTrue((ROOT/ref).read_bytes()==body,name)

    def test_aml_aggregate_and_example_alignment(self):
        aggregate=derive.aggregate(ROOT.parent)
        self.assertEqual(aggregate,self.data["aml"])
        with (ROOT/"examples/inputs.csv").open() as f:
            params={r["parameter"]:r["values"] for r in csv.DictReader(f) if r["exercise"]=="12"}
        for arm,counts in aggregate["arms"].items():
            for code in ("RESP","CR"):
                self.assertEqual(params[f"{code}_{arm}".lower()],f"{counts[code]} {counts['n']}")
            self.assertLessEqual(counts["CR"],counts["RESP"])

    def test_missing_duplicate_inconsistent_and_invalid(self):
        files=[derive.rows(ROOT.parent/name) for name in derive.SOURCES]
        people,flags,projection=files
        positives=[row for row in flags if row["PARAMCD"]=="RESP" and row["ANL01FL"]=="Y" and row["AVALC"]=="Y"]
        row=next(r for r in positives if any(t["USUBJID"]==r["USUBJID"] and t["PARAMCD"]=="CR"
                                         and t["ANL01FL"]=="Y" and t["AVALC"]=="Y" for t in flags))
        rest=[r for r in flags if r is not row]
        for replacement in ([],[row,row],[dict(row,AVALC="unknown")],[dict(row,TRT01P="other")],
                            [dict(row,ANL01FL="")],[dict(row,AVALC="N")],[dict(row,ADY="61")],
                            [dict(row,USUBJID="")],[dict(row,ITTFL="N")]):
            with self.assertRaises(ValueError):
                derive.reconcile(people,rest+replacement,projection)
        with self.assertRaises(ValueError):
            derive.reconcile(people+[people[0]],flags,projection)
        with self.assertRaises(ValueError):
            derive.reconcile(people,flags,projection[1:])
        with self.assertRaises(ValueError):
            derive.reconcile(people,flags,[dict(projection[0],CR="invalid"),*projection[1:]])


if __name__=="__main__":
    unittest.main()
