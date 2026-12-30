# Communication atlas · release checks

Reviewed on 29 December 2026 UTC. This is an educational analysis of public material. The source register identifies the exact studies and software revisions. The analysis directory contains the calculation scripts and input fingerprints.

## Scientific checks

| Analysis | Result | Limit |
|---|---|---|
| GSE103322 | Compared all 5,902 cells and 23,686 features across GEO and the NicheNet release. Maximum absolute expression difference was zero. In primary tumors, 218 of 1,112 exact-label fibroblasts had positive TGFB2. The TGFBR1/TGFBR2 joint counts were 576 neither, 521 first only, 117 second only and 213 both. | RNA detection cannot establish receptor assembly or secretion. The ten-tumor CAF screen uses a narrower population. |
| CellChat | Read both saved skin objects. Fit three settings per skin condition and three in the matched tumor cells. Reconstructed all stored counts, weights and pathway sums. Repeated the six skin fits from the final script and confirmed identical scores, permutation values, counts, weights and pathway results. | The initial skin runs saved the outputs before a script-reading error. The clean repeat resolved it. The author objects have distinct candidate lists. The pooled networks provide descriptive comparisons. |
| Skin audit | Exact shared IDs numbered 687 for LS and 492 for NL. Maximum absolute score difference was below 3 × 10⁻¹⁷. The LS aggregate retained 365 positive entries and the pathway rule retained 367. A separate prefilter replay recovered a score of 0.075055 for the one-cell receiver example. | A masked score and its stored zero permutation field cannot support a positive call. |
| NicheNet | Recovered all ten printed ligand ranks and all four printed metrics per rank within their displayed rounding. Reintegrated the exported curves. TGFB2 corrected area was 0.104654559 in the literal replay versus 0.104652159 with unique symbols. | Positive ANXA8L1 collapses to one entry. Negative RPS17 occurs twice in the literal evaluation. Rankings depend on the candidate set. |
| Matched methods | Both fits use 404 CAFs and 1,388 malignant cells with common tumor labels. The TGFB2 route to TGFBR1 and TGFBR2 scores zero by trimean. A 10% trimmed mean gives 0.000230 and shuffle p = 0.26. The matched ligand still ranks first. | A response score and an assembly-specific edge have different units. The reported SCC9 perturbation used TGF-β3. |
| Paired carcinoma | All 48,164 GSE144236 RNA library sizes and detected-feature counts agreed with metadata over 32,738 genes. Strict cell thresholds above 0, 5, 10 and 20 retained 9, 7, 5 and 1 complete pairs for the broad labels. Ran robust edgeR fits and leave-one-pair-out refits. | The fixed model uses only the five pairs passing the threshold above ten. Changing the support explorer does not refit the model. |
| MultiNicheNet | All 9,916 tutorial cell keys matched the original RNA data. The supplied count totals matched the SCT metadata for all cells and the RNA metadata for 15. Fitted the original RNA counts with the tutorial’s four labels. The cell types support 4, 6, 7 and 10 complete pairs. Both contrasts returned 9,852 finite group routes. Reconstructed the six-component priority for all 89 displayed routes in each direction. | This is a custom refit. For normal minus tumor, 1,382 of 11,302 tested KC_other genes pass the upward screen before intersecting the prior. At 12.2% this is above the suggested 10% upper range. The thresholds remain fixed. |
| Spatial geometry | Reconstructed the ordered neighbors and paired-detection totals for every label pair, each candidate, both resolutions and both radii. There are 6,112 nearest-neighbor and 17,812 two-pitch ordered pairs. | One mouse section, mixed capture spots, relative distances and a tile-dependent comparison. No claim of physical contact. |

## Inputs and runtime notes

The 17 public files in `analysis/inputs.csv` have SHA-256 fingerprints. Seven Zenodo files also matched the repository’s MD5 values. Public article, software and data links were cross-checked against source records, code snapshots or publication metadata. Some publisher pages use browser verification, redirection or rate limits. The reader, figures and example calculations load without external requests.

The three installed package snapshots’ R source, namespace and description files agreed with their upstream archives. The environment reported an import-name conflict involving `element` and a glmmTMB build against TMB 1.9.25 with 1.9.27 loaded. Neither the graphical helper nor a glmmTMB fit is used for inference. The paired fits use edgeR. Use compatible compiled packages for new work.

MultiNicheNet warns about absent sample groups in expression summaries. The code removes zero libraries before normalization and screens cell counts per group. It drops incomplete activity entries for constant predictions. The single-worker activity step required the operating system’s CPU count to be available. The retry used the same parameters.

## Delivery checks

1. Built the PDF and confirmed byte-identical re-rendering on the same machine. Rendered all 32 pages, inspected their layouts and checked text, internal destinations, numerical examples and all 55 source URLs.
2. Verified reproducible archive members, embedded files, export schemas, and consistency of JSON and CSV values. The evidence ZIP has 26 members and the examples ZIP has nine. The standalone page contains all three files.
3. Ran the Python test suite and checked the extracted Python and R examples against `expected.txt` byte for byte. Also exercised conflicting aliases and mismatched keys.
4. Used Chrome with Playwright to check 131 routes, internal links, worked examples, controls, search and saved-reader reopening. Inspected representative layouts on desktop and phone. Checked page width at 320, 375, 450, 800, 951, 1,111 and 1,440 pixels. Verified all three browser downloads against the shipped bytes and reopened the saved reader offline.
5. Built the catalog from a clean release copy and tested catalog consistency, publication isolation and case-sensitive paths. The repository browser suite opened the new chapter from the public listing and exercised touch, keyboard and download behavior.
6. The release contains derived summaries, analysis scripts, local display codes and source links. The original cell identifiers, matrices, serialized objects, temporary libraries and planning notes stay outside the public files.

The reader runs on precomputed results. No interactive control launches a new model. The comparisons with CellPhoneDB, LIANA+, Tensor-cell2cell, OmniPath and spatial packages describe their scope. These methods were not independently refitted for this chapter.
