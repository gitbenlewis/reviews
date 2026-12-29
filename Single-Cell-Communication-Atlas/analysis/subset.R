# Export temporary audit keys and sparse counts for an exact link to GEO.
suppressPackageStartupMessages(library(SingleCellExperiment))
args <- commandArgs(TRUE)
x <- readRDS(file.path(args[1], "sce_subset_scc.rds"))
m <- as.data.frame(colData(x))
raw <- counts(x)
stopifnot(identical(rownames(m), colnames(raw)), !anyDuplicated(colnames(raw)),
          !anyDuplicated(rownames(raw)), all(raw@x >= 0), all(raw@x == trunc(raw@x)))
print(dim(x))
print(summary(m$nCount_RNA - Matrix::colSums(raw)))
print(summary(m$nCount_SCT - Matrix::colSums(raw)))
print(summary(m$nFeature_SCT - Matrix::colSums(raw > 0)))
print(table(m$celltype_alt, m$level1_celltype))
print(table(m$tum.norm, m$celltype_alt))
write.table(data.frame(key=colnames(raw), m[, c("cell","nCount_RNA","nFeature_RNA","nCount_SCT","nFeature_SCT","patient","tum.norm","celltype_alt")]),
            file.path(args[2], "audit-cells.tsv"), sep = "\t", row.names = FALSE, quote = FALSE)
writeLines(rownames(raw), file.path(args[2], "audit-genes.txt"))
raw <- as(raw, "dgCMatrix")
for (name in c("x", "p")) {
  writeBin(as.integer(slot(raw, name)), file.path(args[2], paste0(name, ".i32")), size = 4, endian = "little")
}
