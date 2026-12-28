# X08 | Simulated | Read a variant allele fraction
# Change the tissue context and the sequencing depth. Can equal read fractions determine tumor purity or clonality?
source("common.R")
x <- read_table("reads")
n <- as.integer(x$variant)
d <- as.integer(x$depth)
stopifnot(all(0 <= n & n <= d))
cat(paste(mapply(pct, n, d), collapse = " / "), "\n", sep = "")
