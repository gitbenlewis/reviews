# Run with Rscript --vanilla explore.R in the extracted directory. Base R only.
read_local <- function(name) read.csv(name, check.names = FALSE, stringsAsFactors = FALSE)
align <- function(keys, meta) {
  stopifnot(!anyDuplicated(keys), !anyDuplicated(meta$group), setequal(meta$group, keys))
  meta[match(keys, meta$group), ]
}
harmonize <- function(symbols) {
  symbols[symbols == "CXCR7"] <- "ACKR3"
  stopifnot(!anyDuplicated(symbols))
  symbols
}
rna <- read_local("primary.csv")
x <- align(c("Fibroblast", "Malignant"), rna[rev(seq_len(nrow(rna))), ])
cat(sprintf("TGFB2 detection %.2f%%\n", 100 * x$TGFB2[1] / x$cells[1]))
cat(sprintf("Exactly one receptor %d\n", x$TGFBR1[2] + x$TGFBR2[2] - 2*x$both[2]))
cat(sprintf("Alias %s\n", harmonize("CXCR7")))
# Illustrative inputs only
cat(sprintf("Geometric mean %.1f\n", sqrt(4*9)))
cat(sprintf("Hill term %.6f\n", .25 / (.25 + .5)))
skin <- read_local("skin.csv")
for (cond in c("LS", "NL")) {
  pos <- subset(skin, run == cond & score > 0)
  strict <- subset(pos, p < .05)
  edge <- subset(strict, sender == "APOE+ FIB" & receiver == "LC")
  cat(sprintf("%s retained %d inclusive %d route %d weight %.7f\n",
              cond, nrow(strict), sum(pos$p <= .05), nrow(edge), sum(edge$score)))
}
pr <- read_local("tgfb2.csv")
aupr <- sum(diff(pr$recall) * (head(pr$precision, -1) + tail(pr$precision, -1))/2)
# At the final threshold every evaluation row is selected.
prevalence <- tail(pr$precision, 1)
cat(sprintf("TGFB2 AUPR %.6f corrected %.6f\n", aupr, aupr - prevalence))
mins <- apply(read_local("pairs.csv"), 1, min)
eligible <- sapply(c(0,5,10,20), function(k) sum(mins > k))
cat(sprintf("Pairs above 0 5 10 20 %s\n", paste(eligible, collapse = " ")))
