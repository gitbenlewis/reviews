# Run with Rscript --vanilla ras_lab.R. See README.md for assumptions.
args <- commandArgs(trailingOnly = FALSE)
script <- sub("^--file=", "", grep("^--file=", args, value = TRUE))
# Rscript can encode spaces in the --file argument on Unix.
if (!file.exists(script)) script <- gsub("~+~", " ", script, fixed = TRUE)
data_dir <- file.path(dirname(dirname(normalizePath(script))), "data", "examples")

read_example <- function(name) {
    x <- read.csv(file.path(data_dir, paste0(name, ".csv")), stringsAsFactors = FALSE)
    stopifnot(nrow(x) > 0, all(x$origin == "synthetic"), "origin" %in% names(x))
    x
}

report <- function(lab, item, metric, value) {
    if (is.double(value)) value <- sprintf("%.6f", value)
    cat(paste(lab, item, metric, value, sep = "\t"), sep = "\n")
}

report("synthetic_lab", "item", "metric", "value")

# The codon dictionary covers this exercise only.
x <- read_example("variants")
code <- c(GGT = "Gly", TGT = "Cys", GAT = "Asp", CAA = "Gln",
          CAG = "Gln", CGA = "Arg", CGG = "Arg")
pos <- (x$position - 1) %/% 3 + 1
offset <- (x$position - 1) %% 3 + 1
stopifnot(all(substr(x$codon, offset, offset) == x$reference))
changed <- x$codon
substr(changed, offset, offset) <- x$alternate
stopifnot(all(c(x$codon, changed) %in% names(code)))
key <- paste0(x$transcript, ":c.", x$position, x$reference, ">", x$alternate)
predicted <- paste0("p.(", code[x$codon], pos, code[changed], ")")
report("variants", key, x$gene, predicted)

x <- read_example("mixtures")
vaf <- x$alternate_reads / x$total_reads
copies <- x$purity * x$tumor_copies + 2 * (1 - x$purity)
ccf <- vaf * copies / (x$purity * x$mutant_copies)
for (i in seq_len(nrow(x))) {
    report("mixtures", x$scenario[i], "vaf", vaf[i])
    report("mixtures", x$scenario[i], if (ccf[i] > 1) "ccf_check" else "ccf", ccf[i])
}

x <- read_example("clones")
for (i in seq_len(nrow(x))) {
    a <- x$fraction_a[i]
    b <- x$fraction_b[i]
    report("clones", x$specimen[i], "overlap_min", max(0, a + b - 1))
    report("clones", x$specimen[i], "overlap_max", min(a, b))
}

x <- read_example("dependencies")
for (tissue in c("pooled", sort(unique(x$lineage)))) {
    group <- x[tissue == "pooled" | x$lineage == tissue, ]
    by_group <- split(group$kras_gene_effect, group$kras_group)
    report("dependencies", tissue, "hotspot_n", length(by_group$hotspot))
    report("dependencies", tissue, "reference_n", length(by_group$reference))
    effect <- mean(by_group$hotspot) - mean(by_group$reference)
    report("dependencies", tissue, "mean_difference", effect)
}

# One model and positive counts at both times.
x <- read_example("screen")
fold <- log2(x$end_reads / x$start_reads)
center <- median(fold[x$target == "control"])
report("screen", x$guide, "adjusted_log2_ratio", fold - center)

x <- read_example("rna")
before <- x$before_reads / x$before_library
after <- x$after_reads / x$after_library
report("rna", paste(x$pair, x$gene, sep = "_"), "log2_ratio", log2(after / before))

x <- read_example("phospho")
ratios <- x$phospho_signal / x$protein_signal
report("phospho", x$hour, "relative_to_baseline", ratios / ratios[x$hour == 0])

x <- read_example("cells")
cells <- x[x$cell_type == "epithelial", ]
cpm <- function(rows) 1e6 * sum(rows$dusp6_counts) / sum(rows$total_counts)
per_donor <- vapply(split(cells, cells$donor), cpm, numeric(1))
report("cells", names(per_donor), "counts_per_million", per_donor)
report("cells", "pooled", "counts_per_million", cpm(cells))
report("cells", "equal_donor_weight", "counts_per_million", mean(per_donor))

x <- read_example("plasma")
fraction <- x$mutant_molecules / x$informative_molecules
p_zero <- (1 - fraction[x$draw == "baseline"]) ^ x$informative_molecules
for (i in seq_len(nrow(x))) {
    report("plasma", x$draw[i], "observed_fraction", fraction[i])
    report("plasma", x$draw[i], "p_zero_if_unchanged", p_zero[i])
}
