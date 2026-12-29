"""Write reproducible archives only from explicit public files."""
import csv
import io
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parent
EXAMPLES = ("README.md", "explore.py", "explore.R", "expected.txt")


def table(header, rows):
    out = io.StringIO(newline="")
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(header.split())
    writer.writerows(rows)
    return out.getvalue().encode()


def archive(files):
    out = io.BytesIO()
    # Store without compression so release bytes are independent of the zlib version.
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_STORED) as z:
        for key, data in sorted(files.items()):
            info = zipfile.ZipInfo(key, (2026, 12, 29, 0, 0, 0))
            info.external_attr = 0o100644 << 16
            info.create_system = 3
            z.writestr(info, data)
    return out.getvalue()


def edges(d, names):
    for name in names:
        r = d["chat"]["runs"][name]
        links = r.get("links", d["chat"]["links"])
        for v in r["positives"]:
            yield (name, r["groups"][v["i"]], r["groups"][v["j"]], v["id"],
                   links[v["id"]]["pathway"], v["value"], v["p"])


def examples(d):
    groups = d["expression"]["sites"]["Primary tumor"]["groups"]
    p = d["paired"]
    n = len(p["labels"])
    a = p["sizes"]
    assert p["labels"][:2] == ["Fibroblast", "Epithelial"]
    files = {k: (ROOT / "examples" / k).read_bytes() for k in EXAMPLES}
    files["primary.csv"] = table("group cells TGFB2 TGFBR1 TGFBR2 both", [
        [k, groups[k]["n"], *(groups[k]["stats"][g]["positive"] for g in ("TGFB2", "TGFBR1", "TGFBR2")),
         groups[k]["joint"][3]] for k in ("Fibroblast", "Malignant")])
    files["skin.csv"] = table("run sender receiver interaction pathway score p", edges(d, ("LS", "NL")))
    files["tgfb2.csv"] = table("recall precision", d["vignette"]["curves"]["TGFB2"]["curve"])
    files["pairs.csv"] = table("fib_normal fib_tumor epi_normal epi_tumor", [
        [a[i], a[i+n], a[i+1], a[i+n+1]] for i in range(0, len(a), 2*n)])
    files["sources.csv"] = table("number type credit title locator url",
                                 [[s[k] for k in ("id", "kind", "author", "title", "note", "url")] for s in d["sources"]])
    return files


def archives(d):
    from build import DATA
    e = examples(d)
    docs = {f"tables/{stem}.json": (ROOT / "data" / f"{stem}.json").read_bytes() for stem in DATA}
    docs.update({k: e[k] for k in ("primary.csv", "pairs.csv", "sources.csv", "tgfb2.csv")})
    docs["README.md"] = (ROOT / "data" / "README.md").read_bytes()
    docs["analysis.md"] = (ROOT / "analysis" / "README.md").read_bytes()
    docs["inputs.csv"] = (ROOT / "analysis" / "inputs.csv").read_bytes()
    docs["versions.csv"] = (ROOT / "analysis" / "versions.csv").read_bytes()
    docs["interactions.csv"] = table("run sender receiver interaction pathway score p", edges(d, d["chat"]["runs"]))
    ranks = {"literal": d["vignette"]["scores"], **{k: d["nichenet"][k] for k in ("focused","agnostic","broad","matched")}}
    docs["activities.csv"] = table("run rank ligand aupr corrected auroc pearson", [
        [k, r["rank"], r["ligand"], r["aupr"], r["corrected"], r["auroc"], r["cor"]]
        for k, rows in ranks.items() for r in rows])
    docs["contrasts.csv"] = table("label gene status log2FC p BH", [
        [k, g, row["status"], row.get("logFC"), row.get("p"), row.get("fdr")]
        for k, t in d["contrast"]["types"].items() for g, row in t["genes"].items()])
    fields = ("rank within sender receiver ligand receptor score pairs activity ligandFC ligandP ligandAdj "
              "receptorFC receptorP receptorAdj ligandDE receptorDE response ligandRNA receptorRNA fraction")
    docs["priorities.csv"] = table("contrast " + fields, [
        [contrast, *(row[k] for k in fields.split())]
        for contrast, run in d["multi"]["runs"].items() for row in run["rows"]])
    return [("Communication-evidence.zip", archive(docs)), ("Communication-examples.zip", archive(e))]
