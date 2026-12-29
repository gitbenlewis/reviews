# Reproduce the public analyses

The [reader](https://gitbenlewis.github.io/reviews/GRN-Atlas/), [guide](../output/pdf/GRN-reference-guide.pdf) and [exercise answers](../examples/README.md) already include the summaries they use. The procedure below starts from upstream files. The HTML build has no download or model-fitting step.

## Inputs

1. Start in `GRN-Atlas/`. Set `INPUT` to a directory for public source files outside the published content. Set `OUT` to a fresh scratch directory. The following examples use paths under the current user's home directory.

```sh
INPUT="$HOME/grn-reproduction/inputs"
OUT="$HOME/grn-reproduction/derived"
mkdir -p "$INPUT" "$OUT"
```

2. Use [inputs.csv](inputs.csv) to obtain each file under its `name`. Consult the [source register](../REFERENCES.md) for terms, papers and dataset versions. Keep compressed files compressed. If `member` is filled, extract just that member, save it under `name` and hash the extracted bytes. The two prediction files come from the same large Zenodo archive. Preserve the source spellings `INETRSECTION` and `E7.5`. Keep the original filenames for NIH supplements 3 and 5. For supplement 4, save the attachment `NIHMS904239-supplement-4.xlsx` as `p53-fit.xlsx`. A page asking for download confirmation is not the workbook.
3. Check all input identities before running the scripts. A changing service such as OmniPath can return different content for the same URL. If a digest differs, examine the upstream version and its effect on the analysis before comparing results.

```sh
python3 - "$INPUT" <<'PY'
import csv
import hashlib
from pathlib import Path
import sys

with open("analysis/inputs.csv", newline="", encoding="utf-8") as file:
    for row in csv.DictReader(file):
        path = Path(sys.argv[1]) / row["name"]
        digest = hashlib.sha256()
        with path.open("rb") as source:
            for block in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(block)
        if digest.hexdigest() != row["sha256"]:
            raise SystemExit(f"Review changed input {path.name}")
        print("Verified", path.name)
PY
```

## Summaries

4. The reference analysis used Python 3.10.20 with NumPy 2.2.6, pandas 2.3.3, SciPy 1.15.2, scikit-learn 1.7.2, h5py 3.16.0 and PyArrow 21.0.0. Use a compatible scientific environment for this step. The separate CellOracle environment uses older versions.
5. Run the following commands and compare the files with the saved summaries. A matching `cmp` prints nothing. Numeric libraries, float formatting and dependency changes can affect byte comparisons. Investigate differences before replacing any records.

```sh
export OPENBLAS_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 OMP_NUM_THREADS=1
python3 -B analysis/expression.py "$INPUT" "$OUT"
python3 -B analysis/bulk.py "$INPUT" "$OUT/bulk.json"
python3 -B analysis/oracle_data.py "$INPUT" "$OUT/oracle.json"
python3 -B analysis/benchmark.py "$INPUT" "$OUT/benchmark.json"
for name in p53 decay binding sustained erythroid interferon bulk oracle benchmark
do
    cmp "data/$name.json" "$OUT/$name.json" || exit 1
done
```

| Script | Inputs and decisions | Interpretation |
| --- | --- | --- |
| [expression.py](expression.py) | GSE100099 MCF7 profiles and the published p53 binding, parameter and RNA workbooks, GSE115678 sorted erythroid counts and GSE96583 batch 2. Match barcodes within each library. Count the entire library before subsetting genes. | Average the two complete pulsed RNA series at each sampled time. Preserve the authors’ normalized binding counts and the sustained RNA measurements on their original time grids. Use the reported decay parameters for the separate zero-input calculation. Average erythroid profiles within donors first. Compare paired donors within cell type for interferon. |
| [activity.py](activity.py) | Both expression analyses use the directed, explicitly signed human CollecTRI records in the captured OmniPath response. Drop self-links, ambiguous signs and conflicting records. Count uniquely mapped symbols. | Signed target averages have different gene coverage and scales in the two datasets. For the selection exercise, learn each shortlist from the training donors’ control samples only. Apply that list to both held-out conditions. |
| [bulk.py](bulk.py) | Link the GD462 expression columns to distinct people in the E-GEUV-1 manifest. Use GSE96583 gene IDs for symbol lookup. Retain 14 candidate factors and 14 responses. Use the released scale, signed power four, weighted topological overlap, average linkage and a three-group cut. | The fixed cut leaves two singleton groups. Orient the first component toward the mean standardized profile. Bootstrap people 100 times. Each response has a separate 256-tree Extra Trees regressor with seed 91. Importance has no sign. |
| [oracle_data.py](oracle_data.py) | Read raw counts, supplied labels, diffusion pseudotime and binned force-directed coordinates. Match mouse mm9 region assignments and the supplementary target list. Read literal text and array tokens from the checksum-specific archived link layout without unpickling Python objects. | Inspect the retained lists for Gata1, Cebpa, Spi1, Gata2 and Klf1. An unlisted edge has no available coefficient at that cutoff. This extraction is separate from fitting the model. |
| [benchmark.py](benchmark.py) | Use the K562 subdirectories and reference files in [BEAR-GRN](https://doi.org/10.5281/zenodo.20704929). Remove self-links and collapse duplicate directed pairs by maximum absolute score. Recompute results for full and shared lists. | For average precision use one threshold for each tied group. A nonmember can be untested. With no reference positives in a pool, recall and average precision are undefined. The K562 directory and the authors’ code identify the CellOracle file despite its E7.5 tag. |

## Independent CellOracle fit

6. Follow the [CellOracle instructions](../examples/README.md) in a separate environment. The [Python walkthrough](../examples/celloracle_walkthrough.py) uses only the three files in [celloracle-inputs.csv](../examples/celloracle-inputs.csv). These are a subset of the inputs above. The public filtered network is excluded from the fit. The script checks the file hashes before analysis.
7. Compare the resulting `simulation.json` with [the saved output](../data/simulation.json). In the target lists, match by cluster and target symbol. For the fields, match by link cap, propagation count and grid position. Inspect the common density mask before comparing any directions. Local refitting, replay from fitted CSVs and checking the published network answer different questions.

## Evidence and reuse

8. The [field dictionary](../data/dictionary.md) defines units and keys. The [run register](../data/runs.json) distinguishes analyses from literature summaries. Published molecular measurements and narrative interpretations are curated from the cited figures and tables. The scripts do not derive those claims from raw sequence reads.
9. The K562 summaries are filtered, deduplicated and recalculated derivatives of BEAR-GRN by Karamveer K and colleagues, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Respect each source's own terms. The atlas includes neither full expression matrices nor executable serialized models.

## Check the exported results

Open the [CellOracle walkthrough](../index.html#case/celloracle/python). For each step O1–O9, compare the original package call with the corresponding [Rust check](../examples/rust/src/oracle.rs). [E11](../index.html#lab/E11) covers the deposited network and [E12](../index.html#lab/E12) covers projected scores. The [examples README](../examples/README.md#rust-and-python--rust) gives both command lines. These calculations use exported summaries. Run the separate Python workflow above for input verification and model fitting.
