"""Optionally compare archived specimen counts with HCA's public summary API."""

import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

PROJECT = "04e4292c-f62f-4098-ae9b-fd69ae002a90"
CATALOG = "dcp60"


def summary(organ):
    filters = {"projectId": {"is": [PROJECT]}}
    if organ:
        filters["organ"] = {"is": [organ]}
    query = urlencode({"catalog": CATALOG, "filters": json.dumps(filters)})
    url = "https://service.azul.data.humancellatlas.org/index/summary?" + query
    with urlopen(url, timeout=30) as response:
        result = json.load(response)
    if result["projectCount"] != 1:
        raise ValueError(f"Expected one project for {organ or 'all sites'}. Check the catalog.")
    return result["donorCount"], result["specimenCount"]


if __name__ == "__main__":
    data = json.loads(Path(__file__).with_name("studies.json").read_text(encoding="utf-8"))
    study = next(s for s in data["studies"] if s["id"] == "tissue")
    values = {row["id"]: row["value"] for row in study["rows"]}
    different = False
    print("site\tdonors\tspecimens\tcomparison")
    for organ, key in [(None, "all"), ("blood", "blood"), ("lung", "lung"), ("lymph node", "node")]:
        donors, specimens = summary(organ)
        donor_id = f"hca-{key}-donors" if organ else "tissue-donors"
        expected = values[donor_id], values[f"hca-{key}-specimens"]
        match = (donors, specimens) == expected
        print(organ or "all sites", donors, specimens, "match" if match else "changed", sep="\t")
        different |= not match
    if different:
        raise SystemExit("Review the archive release and filters before changing the atlas.")
