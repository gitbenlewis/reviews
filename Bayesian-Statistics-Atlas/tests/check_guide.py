"""Audit page destinations, source links, chart keys and worked examples."""
import json
from pathlib import Path
from pypdf import PdfReader

root=Path(__file__).resolve().parents[1]


def load(name):
    return json.loads((root/name).read_text())


def compact(s):
    return "".join(s.split())


def main():
    doc=PdfReader(root/load("chapter.json")["resources"]["guide"])
    page_no={page.indirect_reference.idnum:i for i,page in enumerate(doc.pages,1)}
    targets={}
    urls=set()
    links=0
    text={}
    for i,page in enumerate(doc.pages,1):
        text[i]=compact(page.extract_text())
        assert text[i] and "\ufffd" not in text[i] and "\x00" not in text[i],i
        assert abs(page.mediabox.width-595.28)<.1 and abs(page.mediabox.height-841.89)<.1
        targets[i]=set()
        for link in page.get("/Annots",[]):
            a=link.get_object()
            x,y,r,t=a["/Rect"]
            assert 0<=x<r<=page.mediabox.width and 0<=y<t<=page.mediabox.height,(i,a)
            if "/Dest" in a:
                dest=page_no[a["/Dest"][0].idnum]
                targets[i].add(dest)
                links+=1
            else:
                urls.add(a["/A"]["/URI"])
    claims={c["url"] for s in load("data/sources.json") for c in s["claims"]}
    credit={"https://gitbenlewis.github.io/reviews/","https://gitbenlewis.github.io/reviews/#methodology"}
    assert urls==claims|credit,(claims-urls,urls-claims-credit)
    cover={a.get_object()["/A"]["/URI"] for a in doc.pages[0]["/Annots"] if "/A" in a.get_object()}
    assert credit <= cover and "BenjaminLewis" in text[1] and "8.8888%" in text[1]
    for l in load("data/lessons.json"):
        i=l["id"]-1
        src=4+i+i//3
        eq=57+i//9
        lab=7+4*(i//3)
        assert lab in targets[src] and src in targets[eq] and src in targets[lab],src
        assert compact(l["title"]) in text[src],l["id"]
        assert compact(l["formula"]) in text[eq] and compact(l["formula"]) in text[src],src
        for k in ("intro","worked","pitfall"):
            assert compact(l[k]) in text[src],(src,k)
    for i,c in enumerate(load("data/cases.json"),52):
        assert compact(c["heading"]) in text[i] and compact(c["reading"]) in text[i],i
    for name,content in load("data/audit.json"):
        assert compact(content) in text[56],name
    for f in load("data/figures.json"):
        p=3+4*f["lab"]
        assert all(compact(f[k]) in text[p] for k in ("title","xlabel","ylabel","first","second","reading")),p
    glossary="".join(text[i] for i in range(61,75))
    for term in load("data/terms.json"):
        assert compact(term["term"]) in glossary and compact(term["definition"]) in glossary,term
    assert all(2 in targets[i] for i in targets if i!=1)
    assert all(dest in targets[2] for dest in (3,4,12,20,28,36,44,52,56,57,61,75))
    print(f"{len(doc.pages)} A4 pages, {links} internal links, {len(claims)} source URLs plus attribution, worked examples, cases and definitions matched")


if __name__=="__main__":
    main()
