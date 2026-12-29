# Replay just the sentinel and a control when an object lacks pre-filter values.
suppressPackageStartupMessages(library(CellChat))
args <- commandArgs(TRUE)
tmp <- function(name) file.path(args[2], paste0("NL-", name, ".rds"))
x <- readRDS(tmp("screen"))
check <- readRDS(tmp("tri"))
focus <- c("CCL19_CCR7", "CXCL12_CXCR4")
stopifnot(all(focus %in% rownames(x@LR$LRsig)))
y <- computeCommunProb(x, type = "triMean", trim = .1, raw.use = TRUE, population.size = FALSE,
                       seed.use = 1, nboot = 100, LR.use = x@LR$LRsig[focus, , drop = FALSE])
z <- filterCommunication(y, min.cells = 10)
stopifnot(isTRUE(all.equal(z@net$prob, check@net$prob[, , focus])),
          isTRUE(all.equal(z@net$pval, check@net$pval[, , focus])))
i <- c("Inflam. FIB", "Inflam. DC", focus[1])
print(y@net$prob[i[1], i[2], i[3]])
saveRDS(y@net, tmp("sentinel"))
