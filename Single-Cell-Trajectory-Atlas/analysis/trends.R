# Count-supported trajectory tests on tradeSeq's Paul et al. example, separate from the human cohort.
suppressPackageStartupMessages({library(slingshot); library(tradeSeq)})
data(countMatrix,package="tradeSeq")
data(crv,package="tradeSeq")
pt <- slingPseudotime(crv, na=FALSE)
weights <- slingCurveWeights(crv)
stopifnot(identical(colnames(countMatrix),rownames(pt)),
          identical(rownames(weights),rownames(pt)),all(colSums(countMatrix)>0))
set.seed(711)
fit <- fitGAM(counts=countMatrix, pseudotime=pt, cellWeights=weights,
              nknots=6, verbose=FALSE, parallel=FALSE)
ok <- rowData(fit)$tradeSeq$converged
contrasts <- list(position=associationTest(fit), endpoints=diffEndTest(fit), pattern=patternTest(fit))
results <- data.frame(gene=rownames(fit), converged=ok)
for (name in names(contrasts)) {
    contrast <- contrasts[[name]]
    stopifnot(identical(rownames(fit),rownames(contrast)))
    p <- contrast$pvalue
    p[!ok | !is.finite(p)] <- NA
    results[[paste0(name,"P")]] <- signif(p,6)
    results[[paste0(name,"Q")]] <- signif(p.adjust(p, "BH", n=nrow(fit)),6)
}
panel <- intersect(c("Mpo","Elane","Car1","Klf1","Ctsg","Prtn3","Actb","Apoe"),results$gene[ok])
grid <- as.data.frame(predictSmooth(fit, gene=panel, nPoints=40, tidy=TRUE))
curves <- lapply(split(grid,grid$gene), function(g) {
    unname(lapply(split(g,g$lineage),function(d)round(d$yhat[order(d$time)],5)))
})
print(results[results$gene %in% panel,])
out <- list(n=ncol(countMatrix), tested=nrow(countMatrix), converged=sum(ok),
            table=results, curves=curves)
jsonlite::write_json(out, commandArgs(trailingOnly=TRUE)[1], auto_unbox=TRUE, digits=NA, na="null")
