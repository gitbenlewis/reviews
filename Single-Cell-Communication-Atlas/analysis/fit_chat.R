# Rscript analysis/fit_chat.R INPUTS SCRATCH LS|NL|tumor
suppressPackageStartupMessages(library(CellChat))
args <- commandArgs(TRUE)
study <- args[3]
options(future.globals.maxSize = 8 * 1024^3)
future::plan("sequential")
set.seed(1)
load(file.path(args[1], "CellChatDB.human.rda"))
if (study == "tumor") {
  h <- readRDS(file.path(args[2], "matched.rds"))
  x <- h$x
  meta <- h$meta
} else {
  load(file.path(args[1], "skin.rda"))
  m <- data_humanSkin$meta
  stopifnot(identical(rownames(m), colnames(data_humanSkin$data)))
  meta <- droplevels(m[m$condition == study, , drop = FALSE])
  meta$samples <- factor(meta$patient.id)
  x <- data_humanSkin$data[, rownames(meta)]
}
stopifnot(identical(colnames(x), rownames(meta)), !anyDuplicated(rownames(x)),
          all(is.finite(x@x)), all(x@x >= 0), nrow(meta) > 0)
print(table(meta$labels))
cc <- createCellChat(x, meta = meta, group.by = "labels")
cc@DB <- subsetDB(CellChatDB.human, search = "Secreted Signaling", key = "annotation")
cc <- subsetData(cc)
# The stats::wilcox.test branch is explicit. Screen once, before sensitivity runs.
cc <- identifyOverExpressedGenes(cc, do.fast = FALSE)
cc <- identifyOverExpressedInteractions(cc)
saveRDS(cc, file.path(args[2], paste0(study, "-screen.rds")), compress = FALSE)
message("screened ", nrow(cc@LR$LRsig), " rows")
for (setting in c("tri", "trim", "weighted")) {
  message(study, " ", setting)
  fit <- computeCommunProb(cc, type = if (setting == "trim") "truncatedMean" else "triMean",
                           trim = .1, raw.use = TRUE, population.size = setting == "weighted",
                           seed.use = 1, nboot = 100, Kh = .5, n = 1)
  # The pinned function reassigns the net slot. Archive directly before calling it.
  saveRDS(fit@net, file.path(args[2], paste0(study, "-", setting, "-before.rds")))
  fit <- filterCommunication(fit, min.cells = 10)
  fit <- computeCommunProbPathway(fit)
  fit <- aggregateNet(fit)
  saveRDS(fit, file.path(args[2], paste0(study, "-", setting, ".rds")), compress = FALSE)
  print(c(positive = sum(fit@net$prob > 0), retained = sum(fit@net$count)))
}
