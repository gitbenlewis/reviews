# Adapted data extract, 2026-12-29. Michael Love, airway 1.34.0, LGPL.
# Run from the unmodified package source directory with one output directory.
suppressPackageStartupMessages(library(SummarizedExperiment))
out <- commandArgs(trailingOnly = TRUE)[1]
stopifnot(read.dcf("DESCRIPTION")[1, "Version"] == "1.34.0")
load("data/airway.RData")
counts <- assay(airway)
meta <- as.data.frame(colData(airway))
stopifnot(identical(colnames(counts), rownames(meta)), identical(meta$Run |> as.character(), colnames(counts)),
          !anyDuplicated(colnames(counts)), !anyDuplicated(rownames(counts)),
          all(is.finite(counts)), all(counts >= 0), all(counts == floor(counts)))

# Independently read the GEO annotation and map to runs through SRA.
ext <- "inst/extdata"
series <- readLines(file.path(ext, "GSE52778_series_matrix.txt"), warn = FALSE)
fields <- function(key) {
    row <- series[startsWith(series, paste0("!Sample_", key, "\t"))]
    stopifnot(length(row) == 1)
    gsub('"', "", strsplit(row, "\t", fixed = TRUE)[[1]][-1], fixed = TRUE)
}
titles <- fields("title")
gsm <- fields("geo_accession")
stopifnot(!anyDuplicated(gsm), !anyDuplicated(titles))
sra <- read.csv(file.path(ext, "SraRunInfo_SRP033351.csv"))
sheet <- read.csv(file.path(ext, "sample_table.csv"), row.names = 1)
stopifnot(!anyDuplicated(sra$Run), !anyDuplicated(sra$SampleName), !anyDuplicated(sheet$Run))
take <- match(colnames(counts), sra$Run)
ids <- sra$SampleName[take]
geo <- titles[match(ids, gsm)]
sheet <- sheet[match(colnames(counts), sheet$Run), ]
dex <- as.character(meta$dex)
cell <- as.character(meta$cell)
stopifnot(setequal(gsm[grepl("^N[0-9]+_(untreated|Dex)$", titles)], ids),
          all(ids == meta$SampleName), all(sheet$SampleName == ids),
          all(sra$Experiment[take] == meta$Experiment), all(sheet$cell == cell),
          all(sheet$dex == dex), all(sheet$albut == "untrt"), all(meta$albut == "untrt"),
          all(geo == paste0(cell, ifelse(dex == "trt", "_Dex", "_untreated"))),
          setequal(dex, c("untrt", "trt")), all(table(cell, dex) == 1))
info <- data.frame(run = colnames(counts), gsm = ids, cell, dex, albut = meta$albut,
                   assigned = colSums(counts), split = ifelse(cell == "N061011", "test", "train"))
# Preserve raw values and package order. No screening on responses or held-out variance.
panel <- counts[seq_len(32), , drop = FALSE]
write.csv(info[order(info$run, decreasing = TRUE), ], file.path(out, "airway_samples.csv"),
          row.names = FALSE, quote = FALSE)
write.csv(data.frame(gene = rownames(panel), panel), file.path(out, "airway_counts.csv"),
          row.names = FALSE, quote = FALSE)
print(dim(counts))
print(info)
