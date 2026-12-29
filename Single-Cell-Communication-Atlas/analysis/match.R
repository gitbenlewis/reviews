# Compare both releases in bounded gene blocks. Never infer tumor IDs from barcodes.
suppressPackageStartupMessages({library(nichenetr); library(Matrix)})
args <- commandArgs(TRUE)
input <- args[1]
work <- args[2]
h <- readRDS(file.path(input, "hnscc_expression.rds"))
m <- h$sample_info
id <- read.delim(file.path(work, "key.tsv"), check.names = FALSE)
g <- readLines(file.path(work, "genes.txt"))
x <- h$expression
stopifnot(identical(m$cell, rownames(x)), identical(id$cell, m$cell), identical(colnames(x), g),
          all(id$node == m[["Lymph node"]]), all(id$malignant == m[["classified  as cancer cell"]]))
con <- file(file.path(work, "primary.f64"), "rb")
delta <- 0
for (i in seq(1, ncol(x), 256)) {
  ix <- i:min(i + 255, ncol(x))
  from_geo <- readBin(con, "double", n = nrow(x) * length(ix), size = 8, endian = "little")
  stopifnot(length(from_geo) == nrow(x) * length(ix))
  delta <- max(delta, abs(x[, ix] - from_geo))
}
close(con)
print(delta)
stopifnot(delta < 1e-10)
tutorial <- readLines(file.path(input, "nichenet.md"), warn = FALSE)
rule <- grep("^tumors_remove <- c\\(", tutorial, value = TRUE)
stopifnot(length(rule) == 1)
exclude <- regmatches(rule, gregexpr('(?<=")[[:alnum:]]+(?=")', rule, perl = TRUE))[[1]]
stopifnot(length(exclude) > 0, !anyDuplicated(exclude))
keep <- id$node == 0 & !m$tumor %in% exclude
sender <- which(keep & m[["non-cancer cell type"]] == "CAF")
receiver <- which(keep & id$malignant == 1)
stopifnot(!length(intersect(sender, receiver)), all(id$label[sender] == "Fibroblast"))
symbol <- unname(convert_alias_to_symbols(g, "human", verbose = FALSE))
dup <- duplicated(symbol) | duplicated(symbol, fromLast = TRUE)
print(c(sender = length(sender), receiver = length(receiver), changed = sum(symbol != g),
        ambiguous = sum(dup), duplicate = sum(duplicated(symbol))))
print(head(data.frame(original = g[dup], mapped = symbol[dup]), 14))
stopifnot(!anyNA(symbol))
average <- function(rows) {
  ans <- colMeans(10 * (2^x[rows, , drop = FALSE] - 1))
  names(ans) <- symbol
  ans
}
a <- average(sender)
b <- average(receiver)
print(c(sum(a >= 15), sum(b >= 15)))
both <- c(sender, receiver)
meta <- data.frame(labels = factor(rep(c("CAF", "Malignant"), c(length(sender), length(receiver)))),
                   samples = factor(m$tumor[both]), row.names = m$cell[both])
print(table(table(meta$samples, meta$labels)[, 1] > 0, table(meta$samples, meta$labels)[, 2] > 0))
info <- list(caf = length(sender), malignant = length(receiver), samples = nlevels(meta$samples),
             shared = sum(rowSums(table(meta$samples, meta$labels) > 0) == 2),
             maxDiff = delta, renamed = sum(g != symbol), ambiguous = sum(dup),
             sharedCells = nrow(x), sharedGenes = ncol(x),
             sources = sum(a >= 15), receivers = sum(b >= 15),
             originalCAF = sum(m[["non-cancer cell type"]] == "CAF" & id$node == 0, na.rm = TRUE),
             exclusions = length(exclude))
# Reproduce the original source-level screen first, keeping gene symbols as a set.
saveRDS(list(a = a, b = b, g = g, dup = dup, info = info), file.path(work, "match-audit.rds"))
# For the common matrix, exclude all rows in an unresolved many-to-one mapping.
# Convert to natural log(1 + TPM/10) to match the CellChat log-normalized input convention.
y <- as(t(x[both, !dup, drop = FALSE]) * log(2), "dgCMatrix")
rownames(y) <- symbol[!dup]
stopifnot(identical(colnames(y), rownames(meta)), !anyDuplicated(rownames(y)))
saveRDS(list(x = y, meta = meta), file.path(work, "matched.rds"), compress = FALSE)
