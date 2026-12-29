# Independent broad-label contrast on the GEO matrix. Keep joint eligibility fixed.
suppressPackageStartupMessages(library(edgeR))
args <- commandArgs(TRUE)
d <- jsonlite::read_json("data/paired.json", simplifyVector = TRUE)
sums <- as.matrix(read.delim(file.path(args[2], "pseudobulk.tsv"), row.names = 1, check.names = FALSE))
stopifnot(all(colSums(sums) == d$libraries), all(sums >= 0))
design <- expand.grid(type = d$labels, tissue = c("Normal", "Tumor"), person = seq_len(d$participants))
groups <- c("Fibroblast", "Epithelial")
use <- design$type %in% groups
mins <- tapply(d$sizes[use], design$person[use], min)
paired <- which(mins > 10)
fit <- function(type, participants) {
  cols <- which(design$type == type & design$person %in% participants)
  samples <- design[cols, ]
  mm <- model.matrix(~ factor(person) + tissue, samples)
  stopifnot(qr(mm)$rank == ncol(mm), nrow(mm) > ncol(mm),
            all(table(samples$person, samples$tissue) == 1))
  y <- DGEList(sums[,cols])
  keep <- filterByExpr(y, design = mm)
  y <- calcNormFactors(y[keep, , keep.lib.sizes = FALSE], method = "TMM")
  y <- estimateDisp(y, mm, robust = TRUE)
  q <- glmQLFit(y, mm, robust = TRUE)
  test <- glmQLFTest(q, coef = "tissueTumor")
  table <- topTags(test, n = Inf, sort.by = "none", adjust.method = "BH")$table
  print(c(type, length(participants), nrow(table), qr(mm)$rank))
  list(table = table, rank = qr(mm)$rank, logCPM = cpm(y, log = TRUE, prior.count = 2))
}
feature <- function(type) {
  full <- fit(type, paired)
  omitted <- lapply(paired, function(i) fit(type, setdiff(paired, i))$table)
  panel <- names(d$panel)
  est <- lapply(panel, function(g) {
    if (!g %in% rownames(full$table)) return(list(status = "Below expression filter"))
    x <- full$table[g, ]
    list(status = "Tested", logFC = x$logFC, p = x$PValue, fdr = x$FDR,
         values = unname(full$logCPM[g, ]),
         loo = unname(vapply(omitted, function(tab) tab[g, "logFC"], numeric(1))))
  })
  list(rank = full$rank, tested = nrow(full$table), genes = setNames(est, panel))
}
result <- list(pairs = I(unname(paired)), threshold = 10, types = setNames(lapply(groups, feature), groups))
jsonlite::write_json(result, "data/contrast.json", auto_unbox = TRUE, digits = 10, na = "null")
