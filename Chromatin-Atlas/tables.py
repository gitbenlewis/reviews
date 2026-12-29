"""Flat, documented representations of the local public data."""

import csv
import io


def csv_bytes(header, rows):
    stream = io.StringIO(newline="")
    w = csv.writer(stream, lineterminator="\n")
    w.writerow(header)
    w.writerows(rows)
    return stream.getvalue().encode("utf-8")


def data_tables(data):
    locus = data["locus"]
    chrom = locus["chrom"]
    metadata = data["files"]
    sites = data["sites"]
    files = metadata["files"]
    tables = {}

    def table(name, columns, rows):
        tables[name + ".csv"] = csv_bytes(columns, rows)

    def records(name, entries):
        header = list(entries[0])
        table(name, header, ([row[k] for k in header] for row in entries))

    def cell(value):
        if isinstance(value, list):
            return " | ".join(cell(v) for v in value)
        return str(value) if value is not None else ""

    def manifest(name, entries, fields):
        table(name, ["id", *fields], ([k, *(cell(item[f]) for f in fields)] for k, item in entries.items()))

    records("region", [{k: locus[k] for k in ("assembly", "chrom", "start", "end", "annotation")}])
    manifest("files", files, [k for k in next(iter(files.values())) if k != "qc"])
    manifest("experiments", metadata["experiments"],
             ["description", "biosample_summary", "lab", "award", "date_released", "controls"])
    table("libraries", ["experiment", "biological", "technical", "library"],
          ([k, *r] for k, v in metadata["experiments"].items() for r in v["libraries"]))
    table("qc", ["file", "field", "value"],
          ([key, field, v] for key, f in files.items() for field, v in f["qc"].items()))
    records("reported", data["reported"])
    records("transcripts", [{"chrom": chrom, **row} for row in locus["genes"]])
    table("peaks", ["file", "track", "chrom", *locus["peakColumns"]],
          ([t["id"], t["title"], chrom, *r] for t in locus["tracks"] for r in t["peaks"]))
    table("loops", ["file", "chrom1", "start1", "end1", "chrom2", "start2", "end2", "observed"],
          (["ENCFF134HIZ", chrom, x, y, chrom, u, v, observed]
           for (x, y, u, v), observed in zip(locus["loops"], locus["loopObserved"], strict=True)))
    table("domains", ["file", "chrom", "start", "end"],
          (["ENCFF173VDJ", chrom, *r] for r in locus["domains"]))
    table("wgbs", ["file", "chrom", "start", "end", "strand", "coverage", "percent", "reference", "called"],
          ([k, chrom, *r] for k, v in data["wgbs"].items() for r in v))
    manifest("proteins", sites["proteins"], ["family", "entry", "name", "gene", "length", "sequence"])
    table("sites", sites["columns"], sites["rows"])
    paper = data["histones"]["paperByFamily"]
    table("published-histones", ["family", *("CL" + k for k in paper["classes"]), "source", "locator"],
          ([f, *counts, paper["source"], paper["locator"]] for f, counts in paper["rows"].items()))
    table("modifications", ["label", "name"], sites["labels"].items())
    step = locus["signalStep"]
    table("signal", ["file", "track", "chrom", "start", "end", "meanFoldOverControl"],
          ([t["signal"], t["title"], chrom, locus["start"] + i * step, locus["start"] + (i + 1) * step, x]
           for t in locus["tracks"] for i, x in enumerate(t["values"])))
    table("contacts", ["file", "chrom", "binSize", "start1", "start2", "raw"],
          ([m["source"], m["chrom"], m["binsize"], m["start"] + i * m["binsize"],
            m["start"] + (i + j) * m["binsize"], x] for m in data["contacts"]
           for i, row in enumerate(m["triangle"]) for j, x in enumerate(row)))
    table("scale", ["file", "chrom", "binSize", "start", "SCALE"],
          ([m["source"], m["chrom"], m["binsize"], m["start"] + i * m["binsize"], value]
           for m in data["contacts"] for i, value in enumerate(m["scale"])))
    return tables


def reference_tables(data):
    def joined(value):
        return " | ".join(value) if isinstance(value, list) else value

    def export(records, fields):
        return csv_bytes(fields, ([joined(row.get(k)) for k in fields] for row in records))

    chem_cols = ["C", "5mC", "5hmC", "5fC", "5caC"]
    chem = [dict(c, **dict(zip(chem_cols, c["states"], strict=True))) for c in data["chemistries"]]
    return {
        "blocks.csv": export(data["contacts"], ["source", "chrom", "binsize", "block", "offset", "length", "sha256"]),
        "assays.csv": export(data["assays"] + data["structure"],
                             ["id", "name", "alias", "group", "unit", "measure", "check", "analysis", "limit",
                              "lesson", "survey", "sources"]),
        "chemistry.csv": export(chem, ["id", "name", *chem_cols, "channel", "control", "sources"]),
        "mark-guide.csv": export(data["histones"]["primers"],
                                 ["name", "protein", "residue", "site", "label", "meaning", "note", "sources"]),
        "extensions.csv": export(data["histones"]["extensions"], ["name", "context", "note", "sources"]),
        "formats.csv": export(data["formats"], ["id", "name", "unit", "can", "need", "lesson", "sources"]),
        "glossary.csv": export(data["guide"]["terms"], ["name", "definition", "lesson"]),
        "lessons.csv": export(data["lessons"], ["id", "title", "question", "read", "decide", "risk", "lab", "sources"]),
        "cases.csv": export(data["cases"], ["id", "slug", "title", "opening", "lessons", "labs", "sources"]),
    }
