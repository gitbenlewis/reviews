# Reproduce descriptive counts and a fictional mixture model in base R.
args <- commandArgs(trailingOnly = FALSE)
script <- sub("^--file=", "", grep("^--file=", args, value = TRUE))
if (!file.exists(script)) script <- gsub("~+~", " ", script, fixed = TRUE)
here <- dirname(normalizePath(script))
folder <- if (file.exists(file.path(here, "counts.csv"))) here else file.path(dirname(here), "output", "data")

read_table <- function(name) {
    read.csv(file.path(folder, paste0(name, ".csv")), fileEncoding = "UTF-8-BOM",
             stringsAsFactors = FALSE, colClasses = "character")
}

report <- function(id, measure, n, total) {
    stopifnot(n >= 0, n <= total)
    percent <- if (total > 0) sprintf("%.4f", 100 * n / total) else "NA"
    cat(paste(id, measure, as.integer(n), as.integer(total), percent, sep = "\t"), "\n", sep = "")
}

cat("record\tmeasure\tnumerator\tdenominator\tpercent\n")
alleles <- read_table("alleles")
for (i in seq_len(nrow(alleles))) {
    r <- alleles[i, ]
    a <- as.integer(r$calls)
    b <- as.integer(r$labeled)
    both <- as.integer(r$shared)
    report(r$id, "call", a, as.integer(r$tested))
    report(r$id, "annotation", b, as.integer(r$withLabel))
    report(r$id, "call_only_among_calls", a - both, a)
    report(r$id, "label_only_among_labeled", b - both, b)
    report(r$id, "flagged_among_label_only", as.integer(r$flaggedLabelOnly), b - both)
    report(r$id, "multiple_unlabeled_among_call_only", as.integer(r$unlabeledMultiCall), a - both)
}

counts <- read_table("counts")
for (i in seq_len(nrow(counts))) {
    r <- counts[i, ]
    both <- as.integer(r$both)
    gene_positive <- as.integer(r$geneOnly) + both
    joint <- as.integer(r$joint)
    stopifnot(gene_positive + as.integer(r$partnerOnly) + as.integer(r$neither) == joint)
    report(r$id, "sequence", as.integer(r$detected), as.integer(r$tested))
    report(r$id, "joint", both, joint)
    report(r$id, "partner_given_gene", both, gene_positive)
}

dosage <- read_table("dosage")
for (i in seq_len(nrow(dosage))) {
    r <- dosage[i, ]
    known <- as.integer(r$eligible) - as.integer(r$unavailable)
    stopifnot(as.integer(r$baseline) + as.integer(r$higher) == known)
    report(r$id, "higher_dosage", as.integer(r$higher), known)
    report(r$id, "gain_after_selection", as.integer(r$gained), as.integer(r$gainTested))
}

contrasts <- read_table("contrasts")
for (i in seq_len(nrow(contrasts))) {
    r <- contrasts[i, ]
    if (r$numerator == "") {
        cat(r$id, "\treported_percent_only\tNA\tNA\tNA\n", sep = "")
    } else {
        report(r$id, "published_fraction", as.integer(r$numerator), as.integer(r$denominator))
    }
}

# Scale the mixture to 10,000 cells before counting copies.
purity <- read_table("purity")
for (i in seq_len(nrow(purity))) {
    r <- purity[i, ]
    tumor_cells <- 100 * as.integer(r$tumorPct)
    mutant <- tumor_cells * as.integer(r$carrierPct) / 100 * as.integer(r$mutantCopies)
    total <- tumor_cells * as.integer(r$totalCopies) + (10000 - tumor_cells) * 2
    report(r$id, "expected_variant_fraction", mutant, total)
}
