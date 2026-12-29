# Run after match.R. No ligand-target matrix or cell-level measurements are exported.
suppressPackageStartupMessages(library(nichenetr))
args <- commandArgs(TRUE)
src <- function(name) file.path(args[1], name)
tmp <- function(name) file.path(args[2], name)
audit <- readRDS(tmp("match-audit.rds"))
lr <- unique(as.data.frame(readRDS(src("lr_network_human_21122021.rds"))[, c("from", "to")]))
lt <- readRDS(src("ligand_target_matrix_nsga2r_final.rds"))
sig <- readLines(src("pemt_signature.txt"))
G <- intersect(sig, rownames(lt))
sender <- unique(names(audit$a)[audit$a >= 15])
receiver <- unique(names(audit$b)[audit$b >= 15])
B <- intersect(receiver, rownames(lt))
allB <- intersect(names(audit$b), rownames(lt))
stopifnot(!anyDuplicated(rownames(lt)), !anyDuplicated(colnames(lt)),
          !anyDuplicated(sig), length(G) > 1, length(setdiff(B, G)) > 1)
routes <- lr[lr$to %in% receiver, ]
possible <- intersect(routes$from, colnames(lt))
focused <- intersect(possible, sender)
common <- intersect(possible, names(audit$a)[audit$a >= 15 & !audit$dup])
commonB <- intersect(names(audit$b)[audit$b >= 15 & !audit$dup], rownames(lt))
common <- intersect(common, lr$from[lr$to %in% names(audit$b)[audit$b >= 15 & !audit$dup]])
cat("mapped and eligible", dim(lt), length(sig), length(G), length(B), length(setdiff(G,B)),
    length(focused), length(possible), length(common), length(commonB), "\n")
stopifnot(all(unique(routes$from[routes$from %in% sender]) %in% focused))
ranked <- function(x) {
  x$rank <- rank(-x$aupr_corrected)
  x[order(x$rank, x$test_ligand, method = "radix"), ]
}
fit <- function(background, ligands, tag) {
  result <- predict_ligand_activities(geneset = G, background_expressed_genes = background,
                                    ligand_target_matrix = lt, potential_ligands = ligands)
  result <- ranked(as.data.frame(result))
  stopifnot(setequal(result$test_ligand, ligands),
            max(abs(result$aupr - result$aupr_corrected - length(G)/length(union(background, G)))) < 1e-10)
  print(head(result, 4))
  saveRDS(result, tmp(paste0(tag, ".rds")))
  result
}
main <- fit(B, focused, "focused")
# Single-ligand prediction is independent of other candidates. Fit only new columns.
agnostic <- ranked(rbind(main, fit(B, setdiff(possible, focused), "extra")))
broad <- fit(allB, focused, "broad")
matched <- if (setequal(commonB, B) && setequal(common, focused)) main else fit(commonB, common, "matchedscore")
stats <- function(df) {
  a <- df[, c("rank", "test_ligand", "aupr_corrected", "aupr", "auroc", "pearson")]
  names(a) <- c("rank", "ligand", "corrected", "aupr", "auroc", "cor")
  a
}
expressed <- function(x) {
  # Any passing source row makes the symbol eligible in the vignette.
  tapply(unname(x), names(x), max)
}
s <- expressed(audit$a)
r <- expressed(audit$b)
receptors <- function(l) {
  rec <- intersect(lr$to[lr$from == l], names(r))
  list(caf = unname(s[l]), supported = I(sort(rec[r[rec] >= 15], method = "radix")),
       below = I(sort(rec[r[rec] < 15], method = "radix")), unknown = length(setdiff(lr$to[lr$from == l], rec)))
}
# Retain points on both sides of every increase in recall. This preserves trapezoidal area.
traces <- function(bg, results) {
  U <- union(setdiff(bg, G), G)
  answer <- setNames(vector("list", 4), c("TGFB2", "BMP8A", "INHBA", "CXCL12"))
  for (l in names(answer)) {
    scores <- lt[U, l]
    truth <- as.numeric(U %in% G)
    pred <- ROCR::prediction(scores, truth)
    pr <- ROCR::performance(pred, "prec", "rec")
    precision <- pr@y.values[[1]]
    precision[is.na(precision)] <- 1
    recall <- pr@x.values[[1]]
    hit <- which(diff(recall) > 0)
    keep <- sort(unique(c(1, hit, hit+1, length(precision))))
    auc <- caTools::trapz(recall[keep], precision[keep])
    stopifnot(abs(auc - results$aupr[results$test_ligand == l]) < 1e-9)
    tg <- sort(scores[G], decreasing = TRUE)
    answer[[l]] <- list(curve = cbind(recall[keep], precision[keep]),
                        targets = data.frame(gene = names(tg), weight = unname(tg),
                                             position = unname(rank(-scores, ties.method = "min")[names(tg)]),
                                             tpm = unname(r[names(tg)])))
  }
  answer
}
audit$info$matchedBackground <- length(commonB)
audit$info$matchedUniverse <- length(union(G, commonB))
audit$info$mappedInput <- length(sig)
audit$info$dropped <- I(setdiff(sig, G))
audit$info$dimensions <- dim(lt)
audit$info$lrPairs <- nrow(lr)
audit$info$targetCount <- length(G)
audit$info$eligibleL <- length(intersect(lr$from, sender))
audit$info$eligibleR <- length(intersect(lr$to, receiver))
audit$info$withoutPrior <- length(setdiff(unique(routes$from), possible))
audit$info$background <- length(B)
audit$info$extra <- I(setdiff(G, B))
audit$info$universe <- length(union(G, B))
audit$info$broad <- length(allB)
audit$info$broadUniverse <- length(union(G, allB))
audit$info$ambiguousSymbols <- I(unique(names(audit$a)[audit$dup]))
result <- list(info = audit$info, focused = stats(main), agnostic = stats(agnostic), broad = stats(broad),
               matched = stats(matched), evidence = setNames(lapply(possible, receptors), possible),
               traces = traces(B, main), wider = traces(allB, broad))
jsonlite::write_json(result, "data/nichenet.json", auto_unbox = TRUE, digits = 10, na = "null")
