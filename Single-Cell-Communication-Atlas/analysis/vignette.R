# Literal published background, separate from the unique-symbol sensitivity runs.
suppressPackageStartupMessages(library(nichenetr))
args <- commandArgs(TRUE)
src <- function(name) file.path(args[1], name)
d <- readRDS(file.path(args[2], "match-audit.rds"))
lt <- readRDS(src("ligand_target_matrix_nsga2r_final.rds"))
lr <- readRDS(src("lr_network_human_21122021.rds"))
G <- intersect(readLines(src("pemt_signature.txt"), warn = FALSE), rownames(lt))
a <- names(d$a)[d$a >= 15]
b <- names(d$b)[d$b >= 15]
B <- b[b %in% rownames(lt)]
potential <- unique(lr$from[lr$from %in% a & lr$to %in% b])
U <- c(B[!B %in% G], G)
repeat_rows <- unique(B[duplicated(B)])
print(repeat_rows)
scores <- predict_ligand_activities(geneset = G, background_expressed_genes = B,
                                   ligand_target_matrix = lt, potential_ligands = potential)
scores$rank <- rank(-scores$aupr_corrected)
scores <- as.data.frame(scores[order(scores$rank, scores$test_ligand, method = "radix"), ])
names(scores) <- c("ligand", "auroc", "aupr", "corrected", "cor", "rank")
print(head(scores))
stopifnot(max(abs(scores$aupr - scores$corrected - length(G)/length(U))) < 1e-10)
curves <- list()
for (l in c("TGFB2", "BMP8A", "INHBA", "CXCL12")) {
  p <- ROCR::prediction(lt[U,l], as.numeric(U %in% G))
  pr <- ROCR::performance(p, "prec", "rec")
  precision <- pr@y.values[[1]]
  precision[is.na(precision)] <- 1
  recall <- pr@x.values[[1]]
  change <- which(diff(recall) > 0)
  ix <- sort(unique(c(1, change, change + 1, length(precision))))
  stopifnot(abs(caTools::trapz(recall[ix], precision[ix]) - scores$aupr[scores$ligand == l]) < 1e-9)
  curves[[l]] <- list(curve = cbind(recall[ix], precision[ix]),
                      position = as.list(rank(-lt[U, l], ties.method = "min")[G]))
}
# Compare to the printed, rounded results, not to assumed full-precision values.
reported <- readLines(src("nichenet.md"), warn = FALSE)
rows <- grep("^## +[0-9]+ +[A-Z0-9]+ +0[.].* [0-9]+ *$", reported, value = TRUE)
read_rows <- strsplit(trimws(sub("^##", "", rows)), "[[:space:]]+")
records <- lapply(read_rows, function(x) {
  if (length(x) != 7 || !x[2] %in% scores$ligand || x[1] != x[7]) return(NULL)
  ref <- as.numeric(x[3:6])
  current <- scores[scores$ligand == x[2], ]
  if (anyNA(ref)) return(NULL)
  stopifnot(current$rank == as.numeric(x[7]),
            all(abs(ref - unlist(current[2:5])) <= .5 * 10^-nchar(sub(".*[.]", "", x[3:6])) + 1e-10))
  list(ligand=x[2], metrics=I(x[3:6]), rank=as.numeric(x[7]))
})
records <- Filter(Negate(is.null), records)
stopifnot(all(names(curves) %in% vapply(records, function(r) r$ligand, character(1))))
jsonlite::write_json(list(background = length(B), universe = length(U), repeated = I(repeat_rows),
                          curves = curves, scores = scores, reported = records),
                     "data/vignette.json", digits = 10, auto_unbox = TRUE)
source("analysis/context.R")
