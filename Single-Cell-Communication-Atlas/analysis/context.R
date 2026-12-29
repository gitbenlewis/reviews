# Continue in the vignette.R session so the v2 prior only needs to be loaded once.
h <- readRDS(file.path(args[2], "matched.rds"))
library(Matrix)
genes <- c("TGFB1","TGFB2","TGFB3","TGFBR1","TGFBR2","TGFBI","CXCL12","CXCR4","ACKR3","SERPINE1","BMP8A","INHBA")
stopifnot(all(genes %in% rownames(h$x)))
samples <- lapply(levels(h$meta$samples), function(s) {
  by_label <- lapply(levels(h$meta$labels), function(k) {
    y <- as.matrix(h$x[genes, h$meta$samples == s & h$meta$labels == k, drop = FALSE])
    list(n = ncol(y), positive = as.list(rowSums(y > 0)), tpm = as.list(rowMeans(10 * expm1(y))),
         joint = sum(y["TGFBR1",] > 0 & y["TGFBR2",] > 0))
  })
  setNames(by_label, levels(h$meta$labels))
})
stopifnot(sum(vapply(samples, function(t) t$CAF$n, integer(1))) == d$info$caf)
only <- function(x) names(x)[x >= 15 & !d$dup]
s <- only(d$a)
r <- only(d$b)
rec <- lr[lr$to %in% r & lr$from %in% s & lr$from %in% colnames(lt), ]
supported <- lapply(split(rec$to, rec$from), function(x) I(sort(unique(x), method = "radix")))
uniqueB <- unique(B)
observed <- tapply(unname(d$b), names(d$b), max)[uniqueB]
# Match each program gene's expression decile, keeping its stratum count fixed.
strata <- split(seq_along(uniqueB), ceiling(10 * rank(observed, ties.method = "first")/length(uniqueB)))
set.seed(29)
selected <- uniqueB %in% G
stopifnot(sum(selected) == length(G))
labels <- replicate(199, {
  z <- logical(length(selected))
  for (ix in strata) z[sample(ix, sum(selected[ix]))] <- TRUE
  z
})
areas <- lapply(names(curves), function(l) {
  v <- lt[uniqueB,l]
  o <- order(v, decreasing = TRUE)
  ix <- c(which(diff(v[o]) != 0), length(o))
  auc <- function(y) {
    tp <- cumsum(y[o])[ix]
    pr <- c(1, tp/ix)
    sum(diff(c(0, tp/sum(y))) * (head(pr, -1) + tail(pr, -1)) / 2) - mean(y)
  }
  ctrl <- apply(labels, 2, auc)
  list(observed = auc(selected), median = median(ctrl), range = unname(quantile(ctrl, c(.025,.975))))
})
names(areas) <- names(curves)
rm(lt, h, labels)
gc()
prior <- readRDS(src("weighted_networks_nsga2r_final.rds"))
edge <- function(tab, from, to) {
  w <- tab$weight[tab$from == from & tab$to == to]
  stopifnot(length(w) == 1, w > 0)
  list(from = from, to = to, weight = w)
}
path <- list(edge(prior$lr_sig, "TGFB2", "TGFBR1"), edge(prior$lr_sig, "TGFBR1", "SMAD3"),
             edge(prior$gr, "SMAD3", "SERPINE1"))
jsonlite::write_json(list(samples = samples, matched = supported, controls = areas, path = path,
                          outside = I(setdiff(G, r))), "data/context.json", digits = 10, auto_unbox = TRUE)
