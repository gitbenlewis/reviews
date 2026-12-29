suppressPackageStartupMessages(library(Matrix))
args <- commandArgs(TRUE)
load(file.path(args[1], "cortex.RData"))
v <- attributes(visium.brain)
stopifnot(length(v$images) == 1, length(unique(v$meta.data$slice)) == 1)
coord <- attributes(v$images[[1]])$coordinates
rna <- attributes(v$assays$Spatial)$counts
stopifnot(identical(rownames(coord), rownames(v$meta.data)),
          identical(names(v$active.ident), colnames(rna)), identical(colnames(rna), rownames(coord)),
          all(coord$tissue == 1), !anyDuplicated(coord[, c("row", "col")]))
panel <- c("Ptn", "Ptprz1", "Cx3cl1", "Cx3cr1", "Dll1", "Notch1")
out <- data.frame(coord[, c("row", "col")], broad = v$active.ident,
                  fine = v$meta.data$cellchat_clusters, region = v$meta.data$region,
                  t(as.matrix(rna[panel, ] > 0)) * 1)
write.table(out, file.path(args[2], "spots.tsv"), sep = "\t", row.names = FALSE, quote = FALSE)
